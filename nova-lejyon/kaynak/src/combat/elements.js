// NOVA LEJYON v2 — elements, status effects and elemental reactions (CONTRACT_V2.md §4). Owner: elements.
//
// Pure logic: no three.js import, no DOM. Everything visual/gameplay goes through the battle ctx with optional chaining:
//   ctx.damage(src, target, mult, opts)  ctx.stun(u, s)  ctx.slow(u, f, s)  ctx.addBuff(u, b)  ctx.fx?.status/text/byKey/ring/lightning/burst
//   ctx.inRadius(center, r, side)  ctx.units  ctx.time  ctx.random?()  ctx.audio?.play  ctx.onReaction?(info)
//
// Storage: unit.statuses = Map(id → entry {id, stacks, time, max, src, srcAtk, el, value, tickT, stop, ...}).
// statusMods(u) is ALREADY applied to the battle through ctx.slow / ctx.addBuff / ctx.stun (so v1/v2 battle works unchanged).
// If battle.js prefers to read statusMods() itself, set ctx.statusModsManual = true and this module stops routing slow/buffs
// (stun/freeze/knockup are always routed through ctx.stun because battle uses unit.stunUntil).
// Silence: unit.silenced (bool) is kept up to date; battle/ai must skip skills while it is true (or check statusMods(u).silenced).
// Damage ticks call ctx.damage(..., {kind:'status', noHitstop:true, silent:true, element}); reaction damage uses kind:'reaction'.
// Battle must NOT call applyElement for kind 'status'/'reaction' damage (also guarded here against re-entry).

// ---------------------------------------------------------------- elements
export const ELEMENT_IDS = ['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time', 'crystal', 'physical', 'chaos', 'poison'];

// status: primary status applied on hit; chance: base chance at power 1; stacks: stacks added per hit; time: status duration override
export const ELEMENTS = {
  fire:      { id: 'fire',      name: 'Ateş',      color: '#ff6a2a', icon: '🔥', status: 'burn',       chance: 0.9,  stacks: 1, desc: 'Yakar: yığılan yanık hasarı.' },
  ice:       { id: 'ice',       name: 'Buz',       color: '#8fe3ff', icon: '❄', status: 'chill',      chance: 1.0,  stacks: 1, desc: 'Üşütür: 5 yığında dondurur.' },
  lightning: { id: 'lightning', name: 'Şimşek',    color: '#ffe14a', icon: '⚡', status: 'shock',      chance: 0.85, stacks: 1, desc: 'Şok: kısa sersemletme, ıslak düşmanlara sıçrar.' },
  water:     { id: 'water',     name: 'Su',        color: '#3aa8ff', icon: '💧', status: 'wet',        chance: 1.0,  stacks: 1, desc: 'Islatır: şimşek ve buz tepkimelerini açar.' },
  nature:    { id: 'nature',    name: 'Doğa',      color: '#5fd35a', icon: '🌿', status: 'slow',       chance: 0.6,  stacks: 1, value: 0.7, time: 2.5, desc: 'Sarmaşıklar yavaşlatır.' },
  void:      { id: 'void',      name: 'Boşluk',    color: '#8a4dff', icon: '◉', status: 'armorbreak', chance: 0.6,  stacks: 1, desc: 'Zırhı eritir.' },
  light:     { id: 'light',     name: 'Işık',      color: '#fff2b0', icon: '✦', status: 'mark',       chance: 0.5,  stacks: 1, desc: 'İşaretler: alınan hasar artar.' },
  shadow:    { id: 'shadow',    name: 'Gölge',     color: '#6b5a8e', icon: '☾', status: 'weaken',     chance: 0.6,  stacks: 1, desc: 'Zayıflatır: saldırı düşer.' },
  cosmic:    { id: 'cosmic',    name: 'Kozmik',    color: '#c77dff', icon: '✺', status: 'knockup',    chance: 0.18, stacks: 1, desc: 'Yerçekimini bozar: havaya fırlatır.' },
  tech:      { id: 'tech',      name: 'Teknoloji', color: '#4dffd2', icon: '⚙', status: 'silence',    chance: 0.22, stacks: 1, time: 2, desc: 'EMP: yetenekleri susturur.' },
  sound:     { id: 'sound',     name: 'Ses',       color: '#ff9ad5', icon: '♪', status: 'stun',       chance: 0.2,  stacks: 1, time: 0.45, desc: 'Ses dalgası kısa süre sersemletir.' },
  time:      { id: 'time',      name: 'Zaman',     color: '#ffd27a', icon: '⧗', status: 'slow',       chance: 0.8,  stacks: 1, value: 0.6, time: 3, desc: 'Zamanı yavaşlatır.' },
  crystal:   { id: 'crystal',   name: 'Kristal',   color: '#9ff5ff', icon: '◆', status: 'bleed',      chance: 0.55, stacks: 1, desc: 'Kristal kıymıkları: hareket ettikçe kanatır.' },
  physical:  { id: 'physical',  name: 'Fiziksel',  color: '#e8e2d6', icon: '✊', status: 'bleed',      chance: 0.15, stacks: 1, desc: 'Ağır darbeler kanatır.' },
  chaos:     { id: 'chaos',     name: 'Kaos',      color: '#ff3b6b', icon: '✷', status: null,         chance: 0.7,  stacks: 1, desc: 'Rastgele bir durum etkisi uygular.' },
  poison:    { id: 'poison',    name: 'Zehir',     color: '#9be84a', icon: '☠', status: 'poison',     chance: 1.0,  stacks: 1, desc: 'Zehirler: yığılan zaman hasarı.' },
};

/** FxKey (CONTRACT.md) and a few common aliases → Element id */
export const ELEMENT_OF_FX = {
  lightning: 'lightning', fire: 'fire', ice: 'ice', energy: 'light', shadow: 'shadow', cosmic: 'cosmic', nature: 'nature', tech: 'tech',
  water: 'water', sound: 'sound', light: 'light', void: 'void', time: 'time', crystal: 'crystal', rope: 'physical', chaos: 'chaos',
  physical: 'physical', poison: 'poison',
  electric: 'lightning', thunder: 'lightning', frost: 'ice', dark: 'shadow', holy: 'light', acid: 'poison', toxic: 'poison', blood: 'physical',
  plasma: 'cosmic', gravity: 'cosmic', psychic: 'void', earth: 'physical', wind: 'sound', metal: 'tech',
};
export function elementOfFx(key) { return ELEMENT_OF_FX[key] || (ELEMENTS[key] ? key : null); }
export function elementColor(el) { return ELEMENTS[el]?.color || '#ffffff'; }
export function elementName(el) { return ELEMENTS[el]?.name || ''; }

// ---------------------------------------------------------------- statuses
// time: default duration (s), max: stack cap, tint: fallback tint (used when fx.status is missing; freeze always tints)
export const STATUSES = {
  burn:       { id: 'burn',       name: 'Yanık',          color: '#ff6a2a', time: 4,   max: 5, tick: 0.5, mult: 0.045, tint: '#ff5a1a', prio: 6, el: 'fire' },
  chill:      { id: 'chill',      name: 'Üşüme',          color: '#8fe3ff', time: 4,   max: 5, per: 0.08, tint: '#6fc8ff', prio: 4, el: 'ice' },
  freeze:     { id: 'freeze',     name: 'Donma',          color: '#bff4ff', time: 2,   max: 1, tint: '#9fe8ff', prio: 10, el: 'ice', immune: 3 },
  shock:      { id: 'shock',      name: 'Şok',            color: '#ffe14a', time: 4,   max: 3, tick: 1.2, mult: 0.06, micro: 0.15, chain: 4.5, tint: '#ffe766', prio: 7, el: 'lightning' },
  wet:        { id: 'wet',        name: 'Islak',          color: '#3aa8ff', time: 6,   max: 1, spd: 0.92, tint: '#3a8cff', prio: 2, el: 'water' },
  poison:     { id: 'poison',     name: 'Zehir',          color: '#9be84a', time: 6,   max: 8, tick: 1, mult: 0.03, tint: '#7fd23a', prio: 5, el: 'poison' },
  bleed:      { id: 'bleed',      name: 'Kanama',         color: '#e0263a', time: 5,   max: 5, step: 1, mult: 0.035, tint: '#c0182a', prio: 5, el: 'physical' },
  mark:       { id: 'mark',       name: 'İşaret',         color: '#fff2b0', time: 6,   max: 1, dmgTaken: 0.15, tint: '#fff0a0', prio: 1, el: 'light' },
  weaken:     { id: 'weaken',     name: 'Zayıflık',       color: '#8a7ab0', time: 5,   max: 3, atk: -0.1, tint: '#6b5a8e', prio: 1, el: 'shadow' },
  armorbreak: { id: 'armorbreak', name: 'Zırh Kırığı',    color: '#b77dff', time: 5,   max: 3, def: -0.15, tint: '#8a4dff', prio: 1, el: 'void' },
  slow:       { id: 'slow',       name: 'Yavaşlama',      color: '#9ab0ff', time: 3,   max: 1, value: 0.6, tint: '#8090ff', prio: 3, el: 'time' },
  stun:       { id: 'stun',       name: 'Sersemleme',     color: '#ffd23a', time: 1,   max: 1, tint: '#ffd23a', prio: 8, el: 'sound' },
  knockup:    { id: 'knockup',    name: 'Havaya Fırlatma', color: '#c77dff', time: 0.9, max: 1, height: 2.4, tint: '#c77dff', prio: 8, el: 'cosmic' },
  silence:    { id: 'silence',    name: 'Susturma',       color: '#4dffd2', time: 3,   max: 1, tint: '#4dffd2', prio: 3, el: 'tech' },
};
export const STATUS_IDS = Object.keys(STATUSES);
const CC_STATUSES = ['stun', 'freeze', 'knockup', 'silence'];

// ---------------------------------------------------------------- helpers
const GRAV = 26;
const fin = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const now = (ctx) => fin(ctx?.time, 0);
const rand = (ctx) => { const r = ctx?.random?.(); return typeof r === 'number' && Number.isFinite(r) ? r : Math.random(); };
let _busy = 0; // re-entry guard: status/reaction damage must not trigger further applyElement chains

function vec(ctx, x, y, z) {
  const V = ctx?.THREE?.Vector3;
  if (V) return new V(x, y, z);
  return { x, y, z, clone() { return vec(null, this.x, this.y, this.z); }, setY(v) { this.y = v; return this; } };
}
function headPos(ctx, u, extra = 0.5) {
  const p = u.pos || { x: 0, y: 0, z: 0 };
  return vec(ctx, fin(p.x), fin(p.y) + fin(u.headY, fin(u.rig?.height, 1.8)) + extra, fin(p.z));
}
function chestPos(ctx, u) {
  const p = u.pos || { x: 0, y: 0, z: 0 };
  return vec(ctx, fin(p.x), fin(p.y) + fin(u.rig?.height, 1.8) * 0.55, fin(p.z));
}
function distXZ(a, b) { const dx = fin(a?.x) - fin(b?.x), dz = fin(a?.z) - fin(b?.z); return Math.sqrt(dx * dx + dz * dz); }
function safe(fn) { try { return fn(); } catch (e) { return undefined; } }

function unitsNear(ctx, center, r, side, exclude) {
  let list = null;
  if (typeof ctx?.inRadius === 'function') list = safe(() => ctx.inRadius(center, r, side));
  if (!Array.isArray(list)) {
    list = [];
    const us = ctx?.units || [];
    for (let i = 0; i < us.length; i++) {
      const u = us[i];
      if (!u || u.alive === false || u.benched || (side && u.side !== side)) continue;
      if (distXZ(u.pos, center) <= r + fin(u.radius, 0.5)) list.push(u);
    }
  }
  return exclude ? list.filter(u => u !== exclude) : list;
}

function dealDamage(ctx, src, target, mult, element, kind = 'status', atk) {
  if (!target || target.alive === false || !(mult > 0) || typeof ctx?.damage !== 'function') return 0;
  _busy++;
  try {
    const opts = { kind, noHitstop: true, element, silent: kind === 'status', fx: null };
    if (!src) opts.atk = fin(atk, 100);
    return fin(ctx.damage(src || null, target, mult, opts), 0);
  } catch (e) { return 0; }
  finally { _busy--; }
}

function statusMap(u) {
  if (!u.statuses || typeof u.statuses.get !== 'function') u.statuses = new Map();
  return u.statuses;
}

// ---------------------------------------------------------------- visuals (fx.status or fallback tint)
function startVisual(ctx, u, e) {
  if (e.stop) return;
  const r = safe(() => ctx?.fx?.status?.(u, e.id));
  if (typeof r === 'function') e.stop = r;
  else if (r && typeof r.stop === 'function') e.stop = () => r.stop();
  else if (r && typeof r.remove === 'function') e.stop = () => r.remove();
  e.hasFx = !!e.stop;
}
function stopVisual(e) { if (e.stop) { const s = e.stop; e.stop = null; safe(s); } }

function refreshTint(ctx, u) {
  const m = u.statuses;
  let best = null, bp = -1;
  if (m && m.size) {
    m.forEach((e) => {
      const d = STATUSES[e.id];
      if (!d || !d.tint) return;
      if (e.hasFx && e.id !== 'freeze') return; // fx.status already shows it; freeze always tints
      if (d.prio > bp) { bp = d.prio; best = d.tint; }
    });
  }
  if (best) {
    if (!u._stTinted) { u._stBaseTint = u.tint ?? null; u._stTinted = true; }
    if (u.tint !== best) { u.tint = best; safe(() => u.rig?.setTint?.(best)); }
  } else if (u._stTinted) {
    u._stTinted = false;
    u.tint = u._stBaseTint ?? null;
    if (!(u._tintUntil > now(ctx))) safe(() => u.rig?.setTint?.(u.tint));
  }
}

function popText(ctx, u, text, color) {
  const t = now(ctx);
  if (u._stTextAt != null && t - u._stTextAt < 0.35) return;
  u._stTextAt = t;
  safe(() => ctx?.fx?.text?.(headPos(ctx, u, 0.7), text, color));
}

// ---------------------------------------------------------------- mods (cached per unit)
function modsObj(u) {
  if (!u._stMods) u._stMods = { dmgTaken: 0, spd: 1, atk: 0, def: 0, silenced: false, stunned: false };
  return u._stMods;
}
function recomputeMods(ctx, u) {
  const o = modsObj(u);
  o.dmgTaken = 0; o.spd = 1; o.atk = 0; o.def = 0; o.silenced = false; o.stunned = false;
  const m = u.statuses;
  if (m && m.size) {
    m.forEach((e) => {
      const d = STATUSES[e.id]; if (!d) return;
      switch (e.id) {
        case 'chill': o.spd *= 1 - d.per * e.stacks; break;
        case 'wet': o.spd *= d.spd; break;
        case 'slow': o.spd *= clamp(fin(e.value, d.value), 0.1, 1); break;
        case 'mark': o.dmgTaken += d.dmgTaken * e.stacks; break;
        case 'weaken': o.atk += d.atk * e.stacks; break;
        case 'armorbreak': o.def += d.def * e.stacks; break;
        case 'freeze': o.stunned = true; o.dmgTaken += 0.1; break;
        case 'stun': case 'knockup': o.stunned = true; break;
        case 'silence': o.silenced = true; break;
      }
    });
  }
  o.spd = clamp(o.spd, 0.2, 1);
  if (o.stunned) o.silenced = true;
  u.silenced = o.silenced;
  u._stDirty = false;
  return o;
}

function routeBuff(ctx, u, id) {
  if (ctx?.statusModsManual || typeof ctx?.addBuff !== 'function') return;
  const d = STATUSES[id]; const e = u.statuses?.get(id);
  const stat = id === 'weaken' ? 'atk' : id === 'armorbreak' ? 'def' : 'dmgTaken';
  const per = id === 'weaken' ? d.atk : id === 'armorbreak' ? d.def : d.dmgTaken;
  if (e) safe(() => ctx.addBuff(u, { id: 'st_' + id, stat, value: per * e.stacks, time: Math.max(0.05, e.time) }));
  else if (u.alive !== false) safe(() => ctx.addBuff(u, { id: 'st_' + id, stat, value: 0, time: 0.001 }));
}

// ---------------------------------------------------------------- core API
/**
 * addStatus(ctx, target, id, {time, stacks=1, src, value, power, height}) → entry | null
 * Refreshes duration, adds stacks up to the cap. chill at cap → freeze. CC is routed via ctx.stun.
 */
export function addStatus(ctx, target, id, o = {}) {
  const d = STATUSES[id];
  if (!d || !target || target.alive === false) return null;
  if (target.statusImmune === true || target.statusImmune?.has?.(id) || target.statusImmune?.[id]) return null;
  const t = now(ctx);
  const m = statusMap(target);
  const boss = target.kind === 'boss';
  let time = fin(o.time, d.time);
  if (boss && CC_STATUSES.includes(id)) time *= 0.5;
  if (!(time > 0)) return null;
  const add = Math.max(1, Math.round(fin(o.stacks, 1)));
  const src = o.src || null;

  if (id === 'freeze' && fin(target._freezeImmuneUntil) > t) {
    // recently frozen: fall back to a strong chill instead of a perma-freeze lock
    return addStatus(ctx, target, 'slow', { time: 1.5, value: 0.5, src });
  }

  let e = m.get(id);
  const fresh = !e;
  if (fresh) {
    e = { id, stacks: 0, time: 0, max: d.max, src, srcAtk: fin(src?.atk, 100), el: o.el || d.el, value: d.value, tickT: fin(d.tick, 0), acc: 0, lx: fin(target.pos?.x), lz: fin(target.pos?.z), stop: null, hasFx: false, at: t, baseY: null, vy: 0, lift: false };
    m.set(id, e);
  }
  if (src) { e.src = src; e.srcAtk = fin(src.atk, e.srcAtk); }
  if (o.el) e.el = o.el;
  e.stacks = Math.min(d.max, e.stacks + add);
  e.time = Math.max(e.time, time);
  if (o.value != null && id === 'slow') e.value = fresh ? fin(o.value, d.value) : Math.min(fin(e.value, 1), fin(o.value, d.value));
  target._stDirty = true;

  // chill at cap → freeze
  if (id === 'chill' && e.stacks >= d.max) {
    if (fin(target._freezeImmuneUntil) > t) { e.stacks = d.max - 1; }
    else {
      removeStatus(ctx, target, 'chill');
      return addStatus(ctx, target, 'freeze', { src, time: o.freezeTime });
    }
  }

  if (fresh) {
    startVisual(ctx, target, e);
    popText(ctx, target, d.name, d.color);
  }
  // immediate effects
  switch (id) {
    case 'freeze':
      stunUnit(ctx, target, e.time);
      if (target.vel?.set) target.vel.set(0, 0, 0);
      safe(() => ctx?.fx?.burst?.(chestPos(ctx, target), { color: d.color, count: 14, speed: 3, size: 0.18, life: 0.5, kind: 'shard' }));
      break;
    case 'stun': stunUnit(ctx, target, e.time); break;
    case 'knockup': {
      stunUnit(ctx, target, e.time);
      if (fresh && !boss) launchUnit(ctx, target, e, fin(o.height, d.height));
      break;
    }
    case 'weaken': case 'armorbreak': case 'mark': routeBuff(ctx, target, id); break;
    case 'wet':
      // water douses fire
      if (target.statuses.has('burn')) removeStatus(ctx, target, 'burn');
      break;
  }
  if (id === 'chill' || id === 'slow' || id === 'wet') routeSlow(ctx, target, true);
  if (target._stDirty) recomputeMods(ctx, target);
  refreshTint(ctx, target);
  return e;
}

function stunUnit(ctx, u, sec) {
  if (typeof ctx?.stun === 'function') { safe(() => ctx.stun(u, sec)); return; }
  u.stunUntil = Math.max(fin(u.stunUntil), now(ctx) + sec);
  u.busyUntil = Math.max(fin(u.busyUntil), u.stunUntil);
  u.state = 'stun';
}

function launchUnit(ctx, u, e, h) {
  // 1) per-unit mover (movement.js createMover → unit.mover.launch(height))
  const mover = u.mover || safe(() => ctx?.moverOf?.(u)) || null;
  if (mover && typeof mover.launch === 'function') { safe(() => mover.launch(h)); return; }
  // 2) shared manager ctx.mover.launch(unit, height) (skipped if ctx.mover is some other unit's own mover)
  if (ctx?.mover && typeof ctx.mover.launch === 'function' && (!ctx.mover.unit || ctx.mover.unit === u)) {
    safe(() => (ctx.mover.unit === u ? ctx.mover.launch(h) : ctx.mover.launch(u, h))); return;
  }
  // 3) fallback: set unit.vy and run our own ballistic arc on pos.y while knocked up
  const v = Math.sqrt(2 * GRAV * Math.max(0.2, h));
  u.vy = v;
  if (u.pos) { e.lift = true; e.baseY = fin(u.pos.y); e.vy = v; }
}

/** remove one status (stops visuals, clears routed buffs) */
export function removeStatus(ctx, u, id) {
  const m = u?.statuses; if (!m || !m.has(id)) return false;
  const e = m.get(id);
  m.delete(id);
  stopVisual(e);
  if (id === 'freeze') u._freezeImmuneUntil = now(ctx) + STATUSES.freeze.immune;
  if (id === 'knockup' && e.lift && u.pos) { u.pos.y = fin(e.baseY, 0); u.vy = 0; }
  if (id === 'weaken' || id === 'armorbreak' || id === 'mark') routeBuff(ctx, u, id);
  u._stDirty = true;
  recomputeMods(ctx, u);
  refreshTint(ctx, u);
  return true;
}

export function hasStatus(u, id) { return !!u?.statuses?.has?.(id); }
export function statusStacks(u, id) { return u?.statuses?.get?.(id)?.stacks || 0; }
/** list of active statuses for HUD: [{id, name, color, stacks, time}] (allocates; call at UI rate, not per unit per frame) */
export function listStatuses(u) {
  const out = []; const m = u?.statuses; if (!m) return out;
  m.forEach((e) => { const d = STATUSES[e.id]; out.push({ id: e.id, name: d?.name || e.id, color: d?.color || '#fff', stacks: e.stacks, time: e.time }); });
  return out;
}

const ZERO_MODS = Object.freeze({ dmgTaken: 0, spd: 1, atk: 0, def: 0, silenced: false, stunned: false });
/** statusMods(u) → {dmgTaken (+frac), spd (×), atk (+frac), def (+frac), silenced, stunned}. Cached object: read, don't mutate. */
export function statusMods(u) {
  if (!u) return ZERO_MODS;
  if (u._stMods && u._stDirty === false) return u._stMods;
  if (!u.statuses || !u.statuses.size) return u._stMods ? recomputeMods(null, u) : ZERO_MODS;
  return recomputeMods(null, u);
}

export function clearStatuses(u, ctx = null) {
  const m = u?.statuses; if (!m) return;
  if (m.size) {
    const ids = []; m.forEach((e, k) => ids.push(k));
    for (const k of ids) removeStatus(ctx, u, k);
  }
  m.clear();
  u.silenced = false;
  if (u._stMods) recomputeMods(ctx, u);
}

function routeSlow(ctx, u, force) {
  if (ctx?.statusModsManual) return;
  const mods = u._stDirty === false && u._stMods ? u._stMods : recomputeMods(ctx, u);
  if (mods.spd >= 0.999) return;
  if (!force && fin(u._stSlowAt, -9) > now(ctx) - 0.2) return;
  u._stSlowAt = now(ctx);
  if (typeof ctx?.slow === 'function') safe(() => ctx.slow(u, mods.spd, 0.3));
  else { u.slowFactor = mods.spd; u.slowUntil = now(ctx) + 0.3; }
}

// ---------------------------------------------------------------- per-frame update
let _ctx = null, _u = null, _dt = 0;
const _expired = [];
function tickEntry(e) {
  const ctx = _ctx, u = _u, dt = _dt, d = STATUSES[e.id];
  e.time -= dt;
  if (d.tick) {
    e.tickT -= dt;
    if (e.tickT <= 0) {
      e.tickT += d.tick;
      if (e.id === 'shock') shockTick(ctx, u, e, d);
      else dealDamage(ctx, e.src, u, d.mult * e.stacks, d.el, 'status', e.srcAtk);
    }
  }
  if (e.id === 'bleed' && u.pos) {
    const dx = u.pos.x - e.lx, dz = u.pos.z - e.lz;
    e.lx = u.pos.x; e.lz = u.pos.z;
    const moved = Math.sqrt(dx * dx + dz * dz);
    if (moved < 5) e.acc += moved; // ignore teleports
    if (e.acc >= d.step) {
      e.acc -= d.step;
      dealDamage(ctx, e.src, u, d.mult * e.stacks, 'physical', 'status', e.srcAtk);
      if (ctx?.fx?.burst) safe(() => ctx.fx.burst(chestPos(ctx, u), { color: d.color, count: 4, speed: 1.5, size: 0.1, life: 0.4, gravity: 6, kind: 'spark' }));
    }
  }
  if (e.lift && u.pos) {
    e.vy -= GRAV * dt;
    u.pos.y += e.vy * dt; u.vy = e.vy;
    if (u.pos.y <= e.baseY && e.vy < 0) { u.pos.y = e.baseY; e.lift = false; u.vy = 0; }
  }
  if (e.time <= 0 || u.alive === false) _expired.push(e.id);
}

function shockTick(ctx, u, e, d) {
  dealDamage(ctx, e.src, u, d.mult * e.stacks, 'lightning', 'status', e.srcAtk);
  if (u.kind !== 'boss') stunUnit(ctx, u, d.micro);
  // chain to a nearby wet unit that isn't shocked yet
  let best = null, bd = d.chain;
  const us = ctx?.units || [];
  for (let i = 0; i < us.length; i++) {
    const o = us[i];
    if (o === u || !o || o.alive === false || o.benched || o.side !== u.side || !o.statuses || !o.statuses.has('wet') || o.statuses.has('shock')) continue;
    const dd = distXZ(o.pos, u.pos);
    if (dd < bd) { bd = dd; best = o; }
  }
  if (best) {
    safe(() => ctx?.fx?.lightning?.(chestPos(ctx, u), chestPos(ctx, best), { color: d.color, branches: 2 }));
    addStatus(ctx, best, 'shock', { src: e.src, stacks: 1 });
    dealDamage(ctx, e.src, best, 0.12, 'lightning', 'status', e.srcAtk);
  }
}

/** updateStatuses(ctx, dt): ticks every unit in ctx.units (or ctx.allUnits). Allocation-free when nothing fires. */
export function updateStatuses(ctx, dt) {
  const us = ctx?.units; if (!us || !(dt > 0)) return;
  _ctx = ctx; _dt = dt;
  for (let i = 0; i < us.length; i++) {
    const u = us[i];
    const m = u?.statuses;
    if (!m || !m.size) continue;
    if (u.alive === false) { clearStatuses(u, ctx); continue; }
    _u = u;
    _expired.length = 0;
    m.forEach(tickEntry);
    for (let k = 0; k < _expired.length; k++) removeStatus(ctx, u, _expired[k]);
    if (u.alive !== false && m.size && (m.has('chill') || m.has('slow') || m.has('wet'))) routeSlow(ctx, u, false);
    if (u.alive !== false && m.has('silence')) u.silenced = true;
  }
  _ctx = null; _u = null;
}

// ---------------------------------------------------------------- reactions
export const reactionLog = [];
export function clearReactionLog() { reactionLog.length = 0; }
const AURA_TIME = 4;

function auraEl(ctx, u) { return u._elAura && u._elAura.until > now(ctx) ? u._elAura.el : null; }
function has(u, id) { return !!u.statuses?.has(id); }
function hasAny(u, ids) { for (const id of ids) if (has(u, id)) return true; return false; }

function aoe(ctx, src, center, r, side, mult, element, extra) {
  const list = unitsNear(ctx, center, r, side, null);
  for (const u of list) {
    if (mult > 0) dealDamage(ctx, src, u, mult, element, 'reaction');
    if (extra && u.alive !== false) extra(u);
  }
  return list.length;
}

// each reaction: {id, name, color, fx (FxKey), test(ctx, target, el, power, aura) → bool, run(ctx, src, target, power, el), absorb}
export const REACTIONS = [
  { id: 'elektrosok', name: 'Elektroşok', color: '#7fd8ff', fx: 'lightning', desc: 'Islak hedefe şimşek: alan sersemletmesi.',
    test: (c, t, el) => (el === 'lightning' && has(t, 'wet')) || (el === 'water' && has(t, 'shock')),
    run(c, s, t, p) { removeStatus(c, t, 'wet'); removeStatus(c, t, 'shock');
      aoe(c, s, t.pos, 4, t.side, 0.6 * p, 'lightning', (u) => addStatus(c, u, 'stun', { time: 1.2, src: s })); } },
  { id: 'parcalanma', name: 'Parçalanma', color: '#d8f6ff', fx: 'crystal', desc: 'Donmuş/üşümüş hedefe ağır fiziksel darbe: büyük hasar.',
    test: (c, t, el, p) => hasAny(t, ['freeze', 'chill']) && ((el === 'physical' && p >= 1.5) || el === 'crystal'),
    run(c, s, t, p) { const fr = has(t, 'freeze'); const st = statusStacks(t, 'chill'); removeStatus(c, t, 'freeze'); removeStatus(c, t, 'chill');
      dealDamage(c, s, t, (fr ? 2.2 : 0.8 + 0.2 * st) * p, 'ice', 'reaction');
      safe(() => c?.fx?.burst?.(chestPos(c, t), { color: '#d8f6ff', count: 24, speed: 6, size: 0.22, life: 0.7, gravity: 9, kind: 'shard' })); } },
  { id: 'buhar', name: 'Buhar Patlaması', color: '#f0f0f0', fx: 'water', desc: 'Ateş ve buz buluşur: alan patlaması.',
    test: (c, t, el) => (el === 'fire' && hasAny(t, ['chill', 'freeze'])) || (el === 'ice' && has(t, 'burn')),
    run(c, s, t, p) { removeStatus(c, t, 'chill'); removeStatus(c, t, 'freeze'); removeStatus(c, t, 'burn');
      aoe(c, s, t.pos, 3.2, t.side, 0.85 * p, 'fire');
      safe(() => c?.fx?.burst?.(chestPos(c, t), { color: '#ffffff', count: 26, speed: 3, size: 0.6, life: 1.1, gravity: -2, kind: 'smoke' })); } },
  { id: 'orman_yangini', name: 'Orman Yangını', color: '#ff8a2a', fx: 'fire', absorb: false, desc: 'Doğa + ateş: yanık çevreye yayılır.',
    test: (c, t, el, p, a) => (el === 'fire' && a === 'nature') || (el === 'nature' && has(t, 'burn')),
    run(c, s, t, p) { const list = unitsNear(c, t.pos, 5, t.side, null);
      for (const u of list) { addStatus(c, u, 'burn', { stacks: 2, src: s }); dealDamage(c, s, u, 0.35 * p, 'fire', 'reaction'); } } },
  { id: 'yokolus', name: 'Yokoluş', color: '#f4e9ff', fx: 'void', desc: 'Boşluk ve ışık çarpışır: devasa tekil hasar.',
    test: (c, t, el, p, a) => (el === 'void' && (a === 'light' || has(t, 'mark'))) || (el === 'light' && a === 'void'),
    run(c, s, t, p) { removeStatus(c, t, 'mark'); dealDamage(c, s, t, 1.8 * p, 'void', 'reaction'); c?.shake?.(0.3); } },
  { id: 'zehir_alevi', name: 'Zehir Alevi', color: '#c8ff3a', fx: 'poison', desc: 'Zehir tutuşur: yığınlar alan hasarına dönüşür.',
    test: (c, t, el) => (el === 'fire' && has(t, 'poison')) || (el === 'poison' && has(t, 'burn')),
    run(c, s, t, p) { const st = Math.max(1, statusStacks(t, 'poison')); removeStatus(c, t, 'poison');
      aoe(c, s, t.pos, 3, t.side, (0.3 + 0.18 * st) * p, 'poison', (u) => addStatus(c, u, 'burn', { stacks: 2, src: s })); } },
  { id: 'asiri_yuk', name: 'Aşırı Yük', color: '#4dffd2', fx: 'tech', desc: 'Şoklu hedefe teknoloji: patlama ve susturma.',
    test: (c, t, el) => (el === 'tech' && has(t, 'shock')) || (el === 'lightning' && has(t, 'silence')),
    run(c, s, t, p) { removeStatus(c, t, 'shock');
      aoe(c, s, t.pos, 3.5, t.side, 1.0 * p, 'tech', (u) => { addStatus(c, u, 'stun', { time: 0.6, src: s }); addStatus(c, u, 'silence', { time: 2, src: s }); }); } },
  { id: 'kara_yildiz', name: 'Kara Yıldız', color: '#5a2aff', fx: 'cosmic', desc: 'Kozmik + boşluk: düşmanları merkeze çeker, zırhı kırar.',
    test: (c, t, el, p, a) => (el === 'cosmic' && a === 'void') || (el === 'void' && a === 'cosmic'),
    run(c, s, t, p) { const list = unitsNear(c, t.pos, 6, t.side, null);
      for (const u of list) {
        if (u !== t && u.pos && u.kind !== 'boss') { const dx = t.pos.x - u.pos.x, dz = t.pos.z - u.pos.z, l = Math.sqrt(dx * dx + dz * dz) || 1, k = Math.min(2, Math.max(0, l - 1)) / l; u.pos.x += dx * k; u.pos.z += dz * k; }
        dealDamage(c, s, u, 1.1 * p, 'cosmic', 'reaction'); addStatus(c, u, 'armorbreak', { stacks: 2, src: s });
      }
      c?.shake?.(0.35); } },
  { id: 'rezonans', name: 'Rezonans', color: '#ffb8f0', fx: 'sound', desc: 'Ses kristali titreştirir: alan sersemletmesi ve zırh kırığı.',
    test: (c, t, el, p, a) => (el === 'sound' && (a === 'crystal' || t.statuses?.get('bleed')?.el === 'crystal')) || (el === 'crystal' && a === 'sound'),
    run(c, s, t, p) { aoe(c, s, t.pos, 4, t.side, 0.7 * p, 'sound', (u) => { addStatus(c, u, 'stun', { time: 0.8, src: s }); addStatus(c, u, 'armorbreak', { stacks: 2, src: s }); }); } },
  { id: 'super_iletken', name: 'Süper İletken', color: '#b0e8ff', fx: 'lightning', desc: 'Buz + şimşek: zırh tamamen çöker.',
    test: (c, t, el) => (el === 'lightning' && hasAny(t, ['chill', 'freeze'])) || (el === 'ice' && has(t, 'shock')),
    run(c, s, t, p) { removeStatus(c, t, 'chill'); removeStatus(c, t, 'shock');
      aoe(c, s, t.pos, 3, t.side, 0.5 * p, 'lightning', (u) => addStatus(c, u, 'armorbreak', { stacks: 3, src: s })); } },
  { id: 'anlik_donma', name: 'Anlık Donma', color: '#bff4ff', fx: 'ice', desc: 'Islak hedef buzla anında donar.',
    test: (c, t, el) => (el === 'ice' && has(t, 'wet')) || (el === 'water' && has(t, 'chill')),
    run(c, s, t, p) { removeStatus(c, t, 'wet'); removeStatus(c, t, 'chill'); addStatus(c, t, 'freeze', { time: 2.5, src: s }); dealDamage(c, s, t, 0.3 * p, 'ice', 'reaction'); } },
  { id: 'tutulma', name: 'Gölge Tutulması', color: '#3a2a5a', fx: 'shadow', desc: 'Gölge ışığı yutar: susturur ve zayıflatır.',
    test: (c, t, el, p, a) => (el === 'shadow' && (a === 'light' || has(t, 'mark'))) || (el === 'light' && (a === 'shadow' || has(t, 'weaken'))),
    run(c, s, t, p) { removeStatus(c, t, 'mark'); addStatus(c, t, 'silence', { time: 2.5, src: s }); addStatus(c, t, 'weaken', { stacks: 2, src: s }); dealDamage(c, s, t, 0.6 * p, 'shadow', 'reaction'); } },
  { id: 'gunes_patlamasi', name: 'Güneş Patlaması', color: '#ffe080', fx: 'light', desc: 'Işık + ateş: kör edici alan patlaması, işaretler.',
    test: (c, t, el, p, a) => (el === 'fire' && (a === 'light' || has(t, 'mark'))) || (el === 'light' && has(t, 'burn')),
    run(c, s, t, p) { aoe(c, s, t.pos, 3.5, t.side, 0.9 * p, 'light', (u) => addStatus(c, u, 'mark', { src: s })); safe(() => c?.fx?.flash?.('#fff2b0', 0.25)); } },
  { id: 'toksik_bataklik', name: 'Toksik Bataklık', color: '#6fbf3a', fx: 'poison', absorb: false, desc: 'Zehir suya karışır: çevredeki herkes zehirlenir.',
    test: (c, t, el) => (el === 'poison' && has(t, 'wet')) || (el === 'water' && has(t, 'poison')),
    run(c, s, t, p) { removeStatus(c, t, 'wet'); const list = unitsNear(c, t.pos, 4, t.side, null);
      for (const u of list) { addStatus(c, u, 'poison', { stacks: 3, src: s }); addStatus(c, u, 'slow', { time: 2, value: 0.7, src: s }); } } },
  { id: 'zaman_kirigi', name: 'Zaman Kırığı', color: '#ffd27a', fx: 'time', absorb: false, desc: 'Zaman başka bir elementle kırılır: ağır yavaşlatma, durumlar uzar.',
    test: (c, t, el, p, a) => (el === 'time' && a && a !== 'time') || (el !== 'time' && a === 'time'),
    run(c, s, t, p) {
      t.statuses?.forEach((e) => { if (e.id !== 'freeze' && e.id !== 'stun' && e.id !== 'knockup') e.time += 2; });
      addStatus(c, t, 'slow', { time: 4, value: 0.4, src: s }); dealDamage(c, s, t, 0.5 * p, 'time', 'reaction'); } },
  { id: 'kaos_dalgasi', name: 'Kaos Dalgası', color: '#ff3b6b', fx: 'chaos', desc: 'Kaos mevcut durumları çalkalar: patlama ve rastgele etki.',
    test: (c, t, el) => el === 'chaos' && t.statuses && t.statuses.size > 0,
    run(c, s, t, p) { const pool = ['burn', 'chill', 'shock', 'poison', 'weaken', 'armorbreak', 'slow', 'bleed'];
      aoe(c, s, t.pos, 3, t.side, 0.8 * p, 'chaos', (u) => addStatus(c, u, pool[Math.floor(rand(c) * pool.length) % pool.length], { stacks: 2, src: s })); } },
];
export const REACTION_IDS = REACTIONS.map(r => r.id);
export const REACTION_BY_ID = Object.fromEntries(REACTIONS.map(r => [r.id, r]));

function triggerReaction(ctx, rx, src, target, power, el) {
  const t = now(ctx);
  const pos = chestPos(ctx, target);
  _busy++;
  try { rx.run(ctx, src, target, power, el); } catch (e) { /* never break combat */ } finally { _busy--; }
  safe(() => ctx?.fx?.byKey?.(rx.fx, pos, { color: rx.color, big: true, radius: 3 }));
  if (!ctx?.fx?.byKey) safe(() => ctx?.fx?.burst?.(pos, { color: rx.color, count: 30, speed: 5, size: 0.25, life: 0.7, kind: 'star' }));
  safe(() => ctx?.fx?.ring?.(vec(ctx, fin(target.pos?.x), fin(target.pos?.y) + 0.1, fin(target.pos?.z)), { color: rx.color, radius: 3.5, life: 0.5 }));
  safe(() => ctx?.fx?.text?.(headPos(ctx, target, 1.0), rx.name + '!', rx.color));
  safe(() => ctx?.audio?.play?.('reaction', { vol: 0.7 }));
  if (src === ctx?.player || target === ctx?.player) safe(() => ctx?.shake?.(0.25));
  const info = { id: rx.id, name: rx.name, el, time: t, src: src?.uid ?? src?.id ?? null, target: target?.uid ?? target?.id ?? null, srcUnit: src || null, targetUnit: target };
  reactionLog.push(info);
  if (reactionLog.length > 60) reactionLog.shift();
  safe(() => ctx?.onReaction?.(info));
  safe(() => ctx?.events?.emit?.('reaction', info));
  return info;
}

/**
 * applyElement(ctx, src, target, element, power=1) → {reaction: id|null, status: id|null}
 * 1) checks reactions against the target's statuses and element aura (one reaction per hit, 0.4 s per-target cooldown)
 * 2) applies the element's status (chance scales with power) unless the reaction absorbed it
 */
export function applyElement(ctx, src, target, element, power = 1) {
  const res = { reaction: null, status: null };
  if (_busy > 0 || !target || target.alive === false) return res;
  const el = ELEMENTS[element] ? element : elementOfFx(element);
  if (!el || !ELEMENTS[el]) return res;
  const p = clamp(fin(power, 1), 0.1, 4);
  const t = now(ctx);
  statusMap(target);
  const aura = auraEl(ctx, target);

  let absorbed = false;
  if (!(fin(target._rxCdUntil, -1) > t)) {
    for (let i = 0; i < REACTIONS.length; i++) {
      const rx = REACTIONS[i];
      let ok = false;
      try { ok = rx.test(ctx, target, el, p, aura); } catch (e) { ok = false; }
      if (!ok) continue;
      target._rxCdUntil = t + 0.4;
      triggerReaction(ctx, rx, src, target, p, el);
      res.reaction = rx.id;
      absorbed = rx.absorb !== false;
      if (absorbed) target._elAura = null;
      break;
    }
  }
  if (target.alive === false) return res;
  if (!absorbed) {
    const E = ELEMENTS[el];
    let sid = E.status;
    if (el === 'chaos') { const pool = ['burn', 'chill', 'shock', 'wet', 'poison', 'weaken', 'armorbreak', 'slow', 'bleed', 'mark']; sid = pool[Math.floor(rand(ctx) * pool.length) % pool.length]; }
    const chance = clamp(E.chance * (0.5 + 0.5 * Math.min(p, 2)), 0, 1);
    if (sid && rand(ctx) < chance) {
      const d = STATUSES[sid];
      const time = fin(E.time, d.time) * (0.8 + 0.2 * Math.min(p, 2));
      const e = addStatus(ctx, target, sid, { src, time, stacks: E.stacks + (p >= 2 ? 1 : 0), value: E.value, el });
      if (e) res.status = sid;
    }
    target._elAura = target._elAura || { el, until: 0 };
    target._elAura.el = el; target._elAura.until = t + AURA_TIME;
  }
  return res;
}

/** convenience for skills: apply a skill's element/status block. skill.status = {id, chance, time} */
export function applySkillStatus(ctx, src, target, skill, power = 1) {
  if (!skill || !target) return null;
  let r = null;
  if (skill.element && skill.element !== '{hero}') r = applyElement(ctx, src, target, skill.element, power);
  const st = skill.status;
  if (st && STATUSES[st.id] && rand(ctx) < fin(st.chance, 1)) addStatus(ctx, target, st.id, { time: st.time, src });
  return r;
}
