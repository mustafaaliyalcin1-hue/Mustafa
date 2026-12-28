// NOVA LEJYON v2 — traits 31-60 (agent: traits-b). Merged into TRAITS by src/combat/traits.js (agent traits-a).
//
// export const TRAITS2 = { [traitId]: { id, name, desc, color, hooks:{ onHit, onCrit, onKill, onDodge, onBlock, onParry,
//                                        onSkill, onUlt, onDamaged, onLowHp, onSwitchIn, tick } } }
// export const TRAIT_IDS2 = [...]  (the last 30 ids of CONTRACT_V2 §5 TRAIT_IDS, in order)
//
// Hook signatures (called by traits.js fireTrait(ctx, unit, hook, ...args)):
//   onHit(ctx,u,target,info) onCrit(ctx,u,target,info) onKill(ctx,u,dead) onDodge(ctx,u,info) onBlock(ctx,u,src,info)
//   onParry(ctx,u,src,info) onSkill(ctx,u,skill) onUlt(ctx,u,skill) onDamaged(ctx,u,src,info) onLowHp(ctx,u)
//   onSwitchIn(ctx,u) tick(ctx,u,dt)
// info (best effort, every field optional): { dmg|amount, crit, kind:'basic'|'heavy'|'air'|'skill'|'trait', mult, heavy, trait }
//
// Conventions:
//  - State lives on unit.traitState[id]; internal cooldowns are compared against ctx.time.
//  - Damage dealt by these traits goes through ctx.damage with opts {kind:'trait', trait:true}; a module-level depth
//    guard stops trait damage from re-triggering proc traits (no infinite chains).
//  - Every ctx/fx/audio/elements call is guarded: a missing collaborator degrades to "no visual", never to a throw.
//  - tick() is allocation-light: trails use fixed ring buffers, timers are plain objects reused from a small pool.
import * as THREE from 'three';
import * as E from './elements.js';

// ------------------------------------------------------------------ helpers
let DEPTH = 0;                      // > 0 while a trait is dealing damage (blocks proc chains)
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const now = (ctx) => fin(ctx?.time, 0);
const foeSide = (u) => (u?.side === 'hero' ? 'enemy' : 'hero');
const alive = (u) => !!u && u.alive !== false && !(u.hp <= 0);
const active = (u) => alive(u) && !u.benched && !u.hidden;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const posOf = (u, dy = 0) => V(fin(u?.pos?.x), fin(u?.pos?.y) + dy, fin(u?.pos?.z));
const dist2 = (a, b) => Math.hypot(fin(a?.x) - fin(b?.x), fin(a?.z) - fin(b?.z));

function stateOf(u, id) {
  if (!u) return {};
  if (!u.traitState || typeof u.traitState !== 'object') u.traitState = {};
  return u.traitState[id] || (u.traitState[id] = {});
}
/** internal cooldown: true (and arms it) if `key` is ready */
function icd(ctx, st, key, sec) {
  const t = now(ctx);
  const k = '_cd_' + key;
  if (st[k] !== undefined && t < st[k]) return false;
  st[k] = t + sec;
  return true;
}
function isTraitInfo(info) { return DEPTH > 0 || !!(info && (info.trait || info.kind === 'trait')); }
function isBasic(info) { return !info || !info.kind || info.kind === 'basic' || info.kind === 'heavy' || info.kind === 'air' || info.kind === 'combo'; }
function isHeavy(info) { return !!info && (info.heavy === true || info.kind === 'heavy' || info.charged === true || fin(info.mult) >= 2.2); }
const amountOf = (info) => fin(info?.dmg ?? info?.amount ?? info?.damage ?? info?.hpDmg, 0);

function call(obj, fn, ...a) { try { const f = obj?.[fn]; return typeof f === 'function' ? f.apply(obj, a) : undefined; } catch (e) { return undefined; } }
const fx = (ctx, name, ...a) => call(ctx?.fx, name, ...a);
const sfx = (ctx, name, opts) => call(ctx?.audio, 'play', name, opts);
const status = (ctx, src, t, id, time, stacks = 1) => { try { E.addStatus?.(ctx, t, id, { time, stacks, src }); } catch (e) { /* elements missing */ } };
const element = (ctx, src, t, el, power = 1) => { try { E.applyElement?.(ctx, src, t, el, power); } catch (e) { /* elements missing */ } };

function dmg(ctx, src, t, mult, opts = {}) {
  if (!alive(t) || typeof ctx?.damage !== 'function') return 0;
  DEPTH++;
  try { return fin(ctx.damage(src, t, mult, { kind: 'trait', trait: true, noHitstop: true, ...opts }), 0); }
  catch (e) { return 0; }
  finally { DEPTH--; }
}
function heal(ctx, u, amount) { try { return fin(ctx?.heal?.(u, amount), 0); } catch (e) { return 0; } }
function buff(ctx, u, b) { try { return ctx?.addBuff?.(u, b) ?? null; } catch (e) { return null; } }
function slow(ctx, u, f, sec) { try { ctx?.slow?.(u, f, sec); } catch (e) { /* noop */ } }
function stun(ctx, u, sec) { try { ctx?.stun?.(u, sec); } catch (e) { /* noop */ } }

function near(ctx, center, r, side) {
  let out = null;
  try { out = ctx?.inRadius?.(center, r, side); } catch (e) { out = null; }
  if (Array.isArray(out)) return out;
  out = [];
  for (const x of ctx?.units || []) if (active(x) && (!side || x.side === side) && dist2(x.pos, center) <= r + fin(x.radius, 0.5)) out.push(x);
  return out;
}
const foesNear = (ctx, u, center, r) => near(ctx, center, r, foeSide(u));
const alliesNear = (ctx, u, center, r) => near(ctx, center, r, u.side);
function nearestFoe(ctx, u, maxD = 12) {
  let n = null;
  try { n = ctx?.nearest?.(u, maxD); } catch (e) { n = null; }
  if (n !== undefined && n !== null) return n;
  let best = null, bd = maxD;
  for (const x of ctx?.units || []) { if (x.side === u.side || !active(x)) continue; const d = dist2(x.pos, u.pos); if (d <= bd) { bd = d; best = x; } }
  return best;
}
function reduceCds(u, skillSec, ultSec = skillSec) {
  if (!Array.isArray(u?.cds)) return;
  for (let i = 0; i < u.cds.length; i++) { const s = i === 3 ? ultSec : skillSec; if (u.cds[i] > 0) u.cds[i] = Math.max(0, u.cds[i] - s); }
}
const color = (u, d) => u?.fxColor || d || u?.color || '#66e0ff';
/** run fn after sec: ctx.after when battle provides it, else a queue drained by the trait's own tick */
function later(ctx, st, sec, fn) {
  if (typeof ctx?.after === 'function') { try { ctx.after(sec, fn); return; } catch (e) { /* fall through */ } }
  (st._q || (st._q = [])).push({ at: now(ctx) + sec, fn });
}
function drain(ctx, st) {
  const q = st._q; if (!q || !q.length) return;
  const t = now(ctx);
  for (let i = q.length - 1; i >= 0; i--) if (t >= q[i].at) { const f = q[i].fn; q.splice(i, 1); try { f(); } catch (e) { /* noop */ } }
}
/** move target up to `amount` m toward center, keeping it outside `minGap` */
function pullToward(t, center, amount, minGap) {
  if (!t?.pos) return;
  const dx = center.x - t.pos.x, dz = center.z - t.pos.z, d = Math.hypot(dx, dz);
  if (d < 1e-3) return;
  const mul = t.kind === 'boss' ? 0.3 : t.kind === 'elite' ? 0.6 : 1;
  const m = Math.min(amount * mul, d - minGap);
  if (m <= 0) return;
  t.pos.x += (dx / d) * m; t.pos.z += (dz / d) * m;
}
function aoe(ctx, u, center, r, mult, opts = {}, each) {
  let n = 0;
  for (const t of foesNear(ctx, u, center, r)) { dmg(ctx, u, t, mult, opts); if (each) each(t); n++; }
  return n;
}
/** homing shard/bullet whose damage goes through the guarded dmg() (mult:0 → battle adds no own damage) */
function shoot(ctx, u, target, mult, o = {}) {
  const from = o.pos || posOf(u, fin(u?.rig?.height, 1.8) * 0.6);
  const dir = target ? V(target.pos.x - from.x, 0, target.pos.z - from.z) : V(Math.sin(fin(u.facing)), 0, Math.cos(fin(u.facing)));
  if (o.dir) dir.copy(o.dir);
  if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
  dir.normalize();
  let p = null;
  if (typeof ctx?.spawnProjectile === 'function') {
    try {
      p = ctx.spawnProjectile({ src: u, pos: from, dir, speed: o.speed || 22, range: o.range || 16, radius: o.radius || 0.2, mult: 0,
        color: o.color || color(u), kind: o.kind || 'bullet', homing: o.homing ?? 5, pierce: o.pierce || 0, fx: o.fx,
        onHit: (t) => { dmg(ctx, u, t, mult, { fx: o.fx }); if (o.onHit) o.onHit(t); } });
    } catch (e) { p = null; }
  }
  if (!p && target) { dmg(ctx, u, target, mult, { fx: o.fx }); if (o.onHit) o.onHit(target); }   // no projectile system: instant hit
  return p;
}

// ---- trail (fire/ice ground patches): fixed ring buffer, no per-frame allocation
function trailTick(ctx, u, dt, st, o) {
  if (!st.p) { st.p = []; for (let i = 0; i < o.max; i++) st.p.push({ x: 0, z: 0, until: -1 }); st.i = 0; st.acc = 0; st.lx = fin(u.pos?.x); st.lz = fin(u.pos?.z); st.next = 0; st.hit = new Set(); }
  const t = now(ctx);
  if (active(u)) {
    const x = fin(u.pos?.x), z = fin(u.pos?.z);
    const moved = Math.hypot(x - st.lx, z - st.lz);
    st.lx = x; st.lz = z;
    if (moved < 3) st.acc += moved;                 // ignore teleports
    if (st.acc >= o.step) {
      st.acc = 0;
      const p = st.p[st.i]; st.i = (st.i + 1) % o.max;
      p.x = x; p.z = z; p.until = t + o.life;
      fx(ctx, 'burst', V(x, 0.15, z), { color: o.color, count: 6, speed: 1.2, size: 0.22, life: 0.6, gravity: -1, kind: o.kind });
      fx(ctx, 'ring', V(x, 0.04, z), { color: o.color, radius: o.radius, life: 0.6, thickness: 0.12 });
    }
  }
  if (t < st.next) return;
  st.next = t + o.interval;
  st.hit.clear();
  for (const p of st.p) {
    if (p.until < t) continue;
    _c.set(p.x, 0, p.z);
    for (const e of foesNear(ctx, u, _c, o.radius)) { if (st.hit.has(e)) continue; st.hit.add(e); o.apply(e); }
  }
}
const _c = new THREE.Vector3();

// ---- virtual shooters (fallback for drones/turrets when ctx.spawnUnit is unavailable)
function shooterTick(ctx, u, st) {
  const list = st.v; if (!list || !list.length) return;
  const t = now(ctx);
  for (let i = list.length - 1; i >= 0; i--) {
    const s = list[i];
    if (t >= s.until) { list.splice(i, 1); continue; }
    if (t < s.next) continue;
    s.next = t + s.rate;
    const from = s.follow ? posOf(u, 2.2) : V(s.x, 1.1, s.z);
    let tgt = null, bd = s.range;
    for (const e of foesNear(ctx, u, from, s.range)) { const d = dist2(e.pos, from); if (d <= bd) { bd = d; tgt = e; } }
    if (tgt) shoot(ctx, u, tgt, s.mult, { pos: from, color: s.color, kind: 'bolt', speed: 26 });
  }
}
function liveSummons(list) { if (!list) return 0; for (let i = list.length - 1; i >= 0; i--) if (!alive(list[i])) list.splice(i, 1); return list.length; }
function summon(ctx, u, d, pos) {
  if (typeof ctx?.spawnUnit !== 'function') return null;
  try { return ctx.spawnUnit({ ...d, owner: u }, u.side, pos) || null; } catch (e) { return null; }
}

// ------------------------------------------------------------------ the 30 traits
const T = {};
const def = (id, name, desc, clr, hooks) => { T[id] = { id, name, desc, color: clr, hooks }; };

// 31 ------------------------------------------------------------------
def('girdap_cekim', 'Girdap Çekimi',
  'Normal yetenek kullanınca 7 m içindeki düşmanları 2,5 m kendine çeker ve 0,6× saldırı hasarı verir (6 sn bekleme). Ulti: 10 m, 4 m çekim, 1,0× hasar.',
  '#8a5cff', {
    onSkill(ctx, u, skill) { if (skill?.ult) return; const st = stateOf(u, 'girdap_cekim'); if (!icd(ctx, st, 's', 6)) return; vortex(ctx, u, 7, 2.5, 0.6); },
    onUlt(ctx, u) { vortex(ctx, u, 10, 4, 1.0); },
  });
function vortex(ctx, u, r, pull, mult) {
  const c = posOf(u);
  for (const t of foesNear(ctx, u, c, r)) { pullToward(t, c, pull, fin(u.radius, 0.5) + fin(t.radius, 0.5) + 0.4); dmg(ctx, u, t, mult, { fx: 'void' }); }
  fx(ctx, 'ring', V(c.x, 0.06, c.z), { color: '#8a5cff', radius: r, life: 0.6, thickness: 0.4 });
  fx(ctx, 'burst', V(c.x, 1, c.z), { color: '#b08cff', count: 26, speed: -6, size: 0.2, life: 0.6, kind: 'spark' });
  sfx(ctx, 'void', { vol: 0.6 });
}

// 32 ------------------------------------------------------------------
def('elektrik_alani', 'Elektrik Alanı',
  'Etrafında sürekli bir elektrik alanı taşır: her 1,5 sn\'de 3,5 m içindeki düşmanlara 0,25× saldırı hasarı verir ve %30 şansla 2 sn şok uygular.',
  '#5fd0ff', {
    tick(ctx, u) {
      if (!active(u)) return;
      const st = stateOf(u, 'elektrik_alani');
      if (!icd(ctx, st, 'z', 1.5)) return;
      const c = posOf(u); let any = false;
      for (const t of foesNear(ctx, u, c, 3.5)) {
        any = true; dmg(ctx, u, t, 0.25, { fx: 'lightning', silent: true });
        if (Math.random() < 0.3) status(ctx, u, t, 'shock', 2);
        fx(ctx, 'lightning', posOf(u, 1.2), posOf(t, 1), { color: '#9fe8ff', branches: 1 });
      }
      if (any) sfx(ctx, 'thunder', { vol: 0.25, pitch: 1.4 });
    },
  });

// 33 ------------------------------------------------------------------
def('ates_izi', 'Ateş İzi',
  'Koşarken her 1,6 m\'de 3 sn yanan bir alev bırakır (en fazla 6). Alevin 1,4 m içindeki düşmanlar her 0,5 sn\'de 0,12× hasar alır ve 3 sn yanar.',
  '#ff7a2a', {
    tick(ctx, u, dt) {
      const st = stateOf(u, 'ates_izi');
      trailTick(ctx, u, dt, st, { max: 6, step: 1.6, life: 3, radius: 1.4, interval: 0.5, color: '#ff7a2a', kind: 'ember',
        apply: (e) => { dmg(ctx, u, e, 0.12, { fx: 'fire', silent: true }); status(ctx, u, e, 'burn', 3); } });
    },
  });

// 34 ------------------------------------------------------------------
def('buz_izi', 'Buz İzi',
  'Koşarken her 1,6 m\'de 3,5 sn kalan bir buz zemini bırakır (en fazla 6). Üzerindeki düşmanlar %45 yavaşlar, her 0,5 sn\'de 0,06× hasar alır ve 2 sn üşür.',
  '#8fe3ff', {
    tick(ctx, u, dt) {
      const st = stateOf(u, 'buz_izi');
      trailTick(ctx, u, dt, st, { max: 6, step: 1.6, life: 3.5, radius: 1.5, interval: 0.5, color: '#8fe3ff', kind: 'shard',
        apply: (e) => { slow(ctx, e, 0.55, 1); dmg(ctx, u, e, 0.06, { fx: 'ice', silent: true }); status(ctx, u, e, 'chill', 2); } });
    },
  });

// 35 ------------------------------------------------------------------
def('yildiz_tozu', 'Yıldız Tozu',
  'Temel vuruşlarda %25 şansla hedefe güdümlü bir yıldız parçası fırlatır: 0,5× saldırı hasarı (1 sn bekleme). Ulti 5 parça fırlatır.',
  '#ffe27a', {
    onHit(ctx, u, t, info) {
      if (isTraitInfo(info) || !isBasic(info) || !alive(t)) return;
      const st = stateOf(u, 'yildiz_tozu');
      if (Math.random() >= 0.25 || !icd(ctx, st, 'h', 1)) return;
      shoot(ctx, u, t, 0.5, { pos: posOf(u, fin(u?.rig?.height, 1.8) + 1.2), color: '#ffe27a', kind: 'orb', fx: 'cosmic' });
      st.count = (st.count || 0) + 1;
    },
    onUlt(ctx, u) {
      const foes = foesNear(ctx, u, posOf(u), 14);
      for (let i = 0; i < 5; i++) { const t = foes[i % Math.max(1, foes.length)]; if (!t) break; shoot(ctx, u, t, 0.5, { pos: posOf(u, 3 + i * 0.3), color: '#ffe27a', kind: 'orb', fx: 'cosmic' }); }
      fx(ctx, 'burst', posOf(u, 2.5), { color: '#ffe27a', count: 30, speed: 5, size: 0.2, life: 0.7, kind: 'star' });
    },
  });

// 36 ------------------------------------------------------------------
def('bosluk_yarasi', 'Boşluk Yarası',
  'Kritik vuruşlar hedefte boşluk yarası açar: her yığın alınan hasarı %8 artırır, en fazla 4 yığın (%32), 5 sn sürer ve her kritikte yenilenir.',
  '#6b3cff', {
    onCrit(ctx, u, t, info) {
      if (DEPTH > 0 || !alive(t)) return;
      const st = stateOf(u, 'bosluk_yarasi');
      if (!icd(ctx, st, 'c', 0.3)) return;
      const w = stateOf(t, 'bosluk_yarasi_hedef');
      const tm = now(ctx);
      w.stacks = tm < fin(w.until, -1) ? Math.min(4, (w.stacks || 0) + 1) : 1;
      w.until = tm + 5;
      buff(ctx, t, { id: 'bosluk_yarasi', stat: 'dmgTaken', value: 0.08 * w.stacks, time: 5, src: u });
      fx(ctx, 'text', posOf(t, fin(t.headY, 1.8) + 0.5), 'Boşluk ×' + w.stacks, '#a080ff');
    },
  });

// 37 ------------------------------------------------------------------
def('kutsal_isik', 'Kutsal Işık',
  'Yetenek kullanınca en yakın düşmana (12 m) ışık sütunu indirir: 2,5 m içinde 1,2× saldırı hasarı ve kendini maks. canın %4\'ü kadar iyileştirir (4 sn bekleme).',
  '#fff2b0', {
    onSkill(ctx, u) {
      const st = stateOf(u, 'kutsal_isik');
      const t = nearestFoe(ctx, u, 12);
      if (!t || !icd(ctx, st, 's', 4)) return;
      const c = posOf(t);
      aoe(ctx, u, c, 2.5, 1.2, { fx: 'light' }, (e) => element(ctx, u, e, 'light', 0.6));
      heal(ctx, u, 0.04);
      fx(ctx, 'pillar', V(c.x, 0, c.z), { color: '#fff2b0', height: 9, radius: 1.3, life: 0.7 });
      fx(ctx, 'ring', V(c.x, 0.05, c.z), { color: '#ffe680', radius: 2.5, life: 0.5, thickness: 0.3 });
      sfx(ctx, 'magic', { vol: 0.6, pitch: 1.2 });
    },
  });

// 38 ------------------------------------------------------------------
def('ruh_emme', 'Ruh Emme',
  'Her öldürmede maks. canın %6\'sını yeniler ve 10 sn boyunca %5 saldırı kazanır; 5 kez yığılır (%25).',
  '#7dffcf', {
    onKill(ctx, u, dead) {
      const st = stateOf(u, 'ruh_emme');
      const tm = now(ctx);
      st.stacks = tm < fin(st.until, -1) ? Math.min(5, (st.stacks || 0) + 1) : 1;
      st.until = tm + 10;
      heal(ctx, u, 0.06);
      buff(ctx, u, { id: 'ruh_emme', stat: 'atk', value: 0.05 * st.stacks, time: 10 });
      if (dead?.pos) fx(ctx, 'beam', posOf(dead, 1), posOf(u, 1.2), { color: '#7dffcf', width: 0.12, life: 0.35 });
    },
  });

// 39 ------------------------------------------------------------------
def('demir_irade', 'Demir İrade',
  'Aldığı her darbe 5 sn boyunca %3 savunma yığını verir (en fazla 10, %30). 10 yığına ulaşınca maks. canın %12\'si kadar 5 sn kalkan kazanır ve yığınlar sıfırlanır (15 sn bekleme).',
  '#b8c4d6', {
    onDamaged(ctx, u, src, info) {
      if (!alive(u) || (src && src.side === u.side)) return;
      const st = stateOf(u, 'demir_irade');
      const tm = now(ctx);
      if (!icd(ctx, st, 'h', 0.15)) return;
      st.stacks = tm < fin(st.until, -1) ? Math.min(10, (st.stacks || 0) + 1) : 1;
      st.until = tm + 5;
      buff(ctx, u, { id: 'demir_irade', stat: 'def', value: 0.03 * st.stacks, time: 5 });
      if (st.stacks >= 10 && icd(ctx, st, 'shield', 15)) {
        buff(ctx, u, { id: 'demir_irade_kalkan', stat: 'shield', value: 0.12, time: 5 });
        st.stacks = 0; buff(ctx, u, { id: 'demir_irade', stat: 'def', value: 0, time: 0.01 });
        fx(ctx, 'text', posOf(u, fin(u.headY, 1.8) + 0.6), 'Demir İrade!', '#d8e4f6');
        fx(ctx, 'ring', posOf(u, 0.05), { color: '#b8c4d6', radius: 2, life: 0.5, thickness: 0.3 });
      }
    },
  });

// 40 ------------------------------------------------------------------
def('son_nefes', 'Son Nefes',
  'Canı %25\'in altına ilk düştüğünde (savaş başına 1 kez) 2,5 sn hasar almaz ve maks. canın %20\'sini anında yeniler.',
  '#ff9fb0', {
    onLowHp(ctx, u) { lastBreath(ctx, u); },
    onDamaged(ctx, u) { lastBreath(ctx, u); },
    tick(ctx, u) { lastBreath(ctx, u); },
  });
function lastBreath(ctx, u) {
  if (!alive(u) || !(u.maxHp > 0) || u.hp / u.maxHp >= 0.25) return;
  const st = stateOf(u, 'son_nefes');
  if (st.used) return;
  st.used = true;
  u.invulnUntil = Math.max(fin(u.invulnUntil), now(ctx) + 2.5);
  heal(ctx, u, 0.2);
  fx(ctx, 'text', posOf(u, fin(u.headY, 1.8) + 0.6), 'Son Nefes!', '#ffb0c0');
  fx(ctx, 'pillar', posOf(u), { color: '#ff9fb0', height: 4, radius: 1, life: 0.8 });
  sfx(ctx, 'heal', { vol: 0.7 });
}

// 41 ------------------------------------------------------------------
def('avci_isareti', 'Avcı İşareti',
  'Vurduğu ilk düşmanı 8 sn işaretler: işaretli hedef %20 fazla hasar alır. İşaretli hedef ölünce tüm yetenek beklemeleri 2 sn azalır (ulti 1 sn).',
  '#ff4d6d', {
    onHit(ctx, u, t, info) {
      if (isTraitInfo(info) || !alive(t)) return;
      const st = stateOf(u, 'avci_isareti');
      const tm = now(ctx);
      if (st.mark && alive(st.mark) && tm < fin(st.until, -1)) return;
      if (!icd(ctx, st, 'm', 1)) return;
      st.mark = t; st.until = tm + 8;
      buff(ctx, t, { id: 'avci_isareti', stat: 'dmgTaken', value: 0.2, time: 8, src: u });
      fx(ctx, 'text', posOf(t, fin(t.headY, 1.8) + 0.7), 'İşaretlendi', '#ff6d85');
    },
    onKill(ctx, u, dead) {
      const st = stateOf(u, 'avci_isareti');
      if (!dead || dead !== st.mark) return;
      st.mark = null; st.until = 0;
      reduceCds(u, 2, 1);
      fx(ctx, 'text', posOf(u, fin(u.headY, 1.8) + 0.6), 'Av tamam!', '#ff6d85');
    },
  });

// 42 ------------------------------------------------------------------
def('cifte_vurus', 'Çifte Vuruş',
  'Temel vuruşların %20 şansla anında ikinci bir darbe indirir: 0,5× saldırı hasarı (0,35 sn bekleme).',
  '#ffd166', {
    onHit(ctx, u, t, info) {
      if (isTraitInfo(info) || !isBasic(info) || !alive(t)) return;
      const st = stateOf(u, 'cifte_vurus');
      if (Math.random() >= 0.2 || !icd(ctx, st, 'h', 0.35)) return;
      dmg(ctx, u, t, 0.5, { fx: 'physical' });
      fx(ctx, 'slash', posOf(t, 1), fin(u.facing) + Math.PI * 0.5, { color: '#ffd166', radius: 1.2, arc: 120 });
      st.count = (st.count || 0) + 1;
    },
  });

// 43 ------------------------------------------------------------------
def('yankili_yetenek', 'Yankılı Yetenek',
  'Normal yetenekler 0,8 sn sonra hedef bölgede yankılanır: 4 m içinde 0,8× saldırı hasarı (3 sn bekleme). Ulti yankısı 6 m içinde 1,2× hasar verir.',
  '#c38bff', {
    onSkill(ctx, u, skill) { if (skill?.ult) return; const st = stateOf(u, 'yankili_yetenek'); if (!icd(ctx, st, 's', 3)) return; echo(ctx, u, st, 4, 0.8); },
    onUlt(ctx, u) { echo(ctx, u, stateOf(u, 'yankili_yetenek'), 6, 1.2); },
    tick(ctx, u) { drain(ctx, stateOf(u, 'yankili_yetenek')); },
  });
function echo(ctx, u, st, r, mult) {
  const t = nearestFoe(ctx, u, 10);
  const c = t ? posOf(t) : V(fin(u.pos?.x) + Math.sin(fin(u.facing)) * 3, 0, fin(u.pos?.z) + Math.cos(fin(u.facing)) * 3);
  fx(ctx, 'ring', V(c.x, 0.05, c.z), { color: '#c38bff', radius: r, life: 0.8, thickness: 0.15 });
  later(ctx, st, 0.8, () => {
    if (!alive(u)) return;
    st.echoes = (st.echoes || 0) + 1;
    aoe(ctx, u, c, r, mult, { fx: 'energy' });
    fx(ctx, 'explosion', V(c.x, 0.8, c.z), { color: '#c38bff', radius: r * 0.7 });
    sfx(ctx, 'energy', { vol: 0.5, pitch: 0.8 });
  });
}

// 44 ------------------------------------------------------------------
def('mermi_yagmuru', 'Mermi Yağmuru',
  'Her 6. temel vuruşta 3 güdümlü mermi ateşler (her biri 0,3× hasar). Ulti kullanınca çevresine 12 mermilik bir halka saçar (her biri 0,5× hasar).',
  '#ffb347', {
    onHit(ctx, u, t, info) {
      if (isTraitInfo(info) || !isBasic(info)) return;
      const st = stateOf(u, 'mermi_yagmuru');
      st.n = (st.n || 0) + 1;
      if (st.n < 6) return;
      st.n = 0;
      const foes = foesNear(ctx, u, posOf(u), 14);
      for (let i = 0; i < 3; i++) { const tg = foes.length ? foes[i % foes.length] : t; if (tg) shoot(ctx, u, tg, 0.3, { color: '#ffb347', kind: 'bullet', speed: 30 }); }
      sfx(ctx, 'shoot', { vol: 0.5 });
    },
    onUlt(ctx, u) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        shoot(ctx, u, null, 0.5, { dir: V(Math.sin(a), 0, Math.cos(a)), homing: 0, pierce: 1, range: 14, color: '#ffb347', kind: 'bullet', speed: 26 });
      }
      sfx(ctx, 'shoot', { vol: 0.8, pitch: 0.8 });
    },
  });

// 45 ------------------------------------------------------------------
def('drone_destek', 'Drone Desteği',
  'Yanında bir savaş dronu taşır (can: maks. canın %20\'si, saldırı: %35, 18 sn). Dron yok olunca 20 sn sonra yenisi gelir. Sahneye girerken dron hemen hazırdır.',
  '#7ce0ff', {
    onSwitchIn(ctx, u) { const st = stateOf(u, 'drone_destek'); st['_cd_d'] = 0; deployDrone(ctx, u, st); },
    tick(ctx, u) { const st = stateOf(u, 'drone_destek'); shooterTick(ctx, u, st); drain(ctx, st); deployDrone(ctx, u, st); },
  });
function deployDrone(ctx, u, st) {
  if (!active(u)) return;
  const list = st.list || (st.list = []);
  if (liveSummons(list) > 0 || (st.v && st.v.length)) return;
  if (!icd(ctx, st, 'd', 20)) return;
  const d = summon(ctx, u, { kind: 'drone', summonKind: 'drone', hp: 0.2, atk: 0.35, lifetime: 18, color: '#7ce0ff', name: 'Destek Dronu' }, posOf(u).add(V(1.2, 0, -0.8)));
  if (d) list.push(d);
  else (st.v || (st.v = [])).push({ follow: true, x: 0, z: 0, until: now(ctx) + 18, next: 0, rate: 1.5, range: 12, mult: 0.3, color: '#7ce0ff' });
  st.deployed = (st.deployed || 0) + 1;
  fx(ctx, 'ring', posOf(u, 0.05), { color: '#7ce0ff', radius: 1.2, life: 0.5, thickness: 0.15 });
  sfx(ctx, 'energy', { vol: 0.4, pitch: 1.5 });
}

// 46 ------------------------------------------------------------------
def('taret_kurucu', 'Taret Kurucu',
  'Yetenek kullanınca önüne bir taret kurar (can: maks. canın %25\'i, saldırı: %50, 12 sn); aynı anda en fazla 2 taret (12 sn bekleme).',
  '#9fffa8', {
    onSkill(ctx, u) {
      const st = stateOf(u, 'taret_kurucu');
      if (!active(u) || !icd(ctx, st, 's', 12)) return;
      const list = st.list || (st.list = []);
      liveSummons(list);
      if (list.length >= 2) { const old = list.shift(); try { ctx.removeUnit?.(old); } catch (e) { /* noop */ } }
      const p = V(fin(u.pos?.x) + Math.sin(fin(u.facing)) * 1.6, 0, fin(u.pos?.z) + Math.cos(fin(u.facing)) * 1.6);
      const tr = summon(ctx, u, { kind: 'turret', summonKind: 'turret', hp: 0.25, atk: 0.5, lifetime: 12, stationary: true, color: '#9fffa8', name: 'Taret' }, p);
      if (tr) list.push(tr);
      else {
        const v = st.v || (st.v = []);
        if (v.length >= 2) v.shift();
        v.push({ follow: false, x: p.x, z: p.z, until: now(ctx) + 12, next: 0, rate: 1.1, range: 11, mult: 0.45, color: '#9fffa8' });
      }
      st.built = (st.built || 0) + 1;
      fx(ctx, 'pillar', p, { color: '#9fffa8', height: 2.5, radius: 0.6, life: 0.4 });
      sfx(ctx, 'metal', { vol: 0.6 });
    },
    tick(ctx, u) { shooterTick(ctx, u, stateOf(u, 'taret_kurucu')); },
  });

// 47 ------------------------------------------------------------------
def('sifaci_ruh', 'Şifacı Ruh',
  'Bir şifa ruhu her 5 sn\'de 10 m içindeki en yaralı müttefiki (kendisi dahil) o müttefikin maks. canının %5\'i kadar iyileştirir.',
  '#5dff8a', {
    tick(ctx, u) {
      if (!active(u)) return;
      const st = stateOf(u, 'sifaci_ruh');
      if (!icd(ctx, st, 'h', 5)) return;
      let best = null, bf = 0.999;
      for (const a of alliesNear(ctx, u, posOf(u), 10)) { if (!alive(a) || !(a.maxHp > 0)) continue; const f = a.hp / a.maxHp; if (f < bf) { bf = f; best = a; } }
      if (!best) return;
      heal(ctx, best, 0.05);
      st.heals = (st.heals || 0) + 1;
      fx(ctx, 'burst', posOf(best, 1), { color: '#5dff8a', count: 12, speed: 1.5, size: 0.2, life: 0.8, gravity: -2, kind: 'star' });
      if (best !== u) fx(ctx, 'beam', posOf(u, 1.4), posOf(best, 1.2), { color: '#5dff8a', width: 0.1, life: 0.3 });
    },
  });

// 48 ------------------------------------------------------------------
def('kalkan_paylasimi', 'Kalkan Paylaşımı',
  'Yetenek kullanınca 8 m içindeki tüm müttefiklere (kendisi dahil) kendi maks. canının %8\'i kadar 5 sn kalkan verir (8 sn bekleme).',
  '#66ccff', {
    onSkill(ctx, u) {
      const st = stateOf(u, 'kalkan_paylasimi');
      if (!active(u) || !icd(ctx, st, 's', 8)) return;
      const amt = Math.max(2, fin(u.maxHp, 1000) * 0.08);              // > 1.5 → absolute shield points
      for (const a of alliesNear(ctx, u, posOf(u), 8)) {
        buff(ctx, a, { id: 'kalkan_paylasimi', stat: 'shield', value: amt, time: 5, src: u });
        fx(ctx, 'ring', posOf(a, 0.05), { color: '#66ccff', radius: 1.3, life: 0.5, thickness: 0.2 });
      }
    },
  });

// 49 ------------------------------------------------------------------
def('hiz_rüzgari', 'Hız Rüzgârı',
  'Kaçınınca 3 sn boyunca %25 hız ve %10 saldırı kazanır (1 sn bekleme). Her öldürme 3 sn boyunca ayrıca %15 hız verir.',
  '#b6ffea', {
    onDodge(ctx, u) {
      const st = stateOf(u, 'hiz_rüzgari');
      if (!icd(ctx, st, 'd', 1)) return;
      buff(ctx, u, { id: 'hiz_ruzgari_spd', stat: 'spd', value: 0.25, time: 3 });
      buff(ctx, u, { id: 'hiz_ruzgari_atk', stat: 'atk', value: 0.1, time: 3 });
      fx(ctx, 'burst', posOf(u, 0.6), { color: '#b6ffea', count: 10, speed: 3, size: 0.2, life: 0.4, kind: 'smoke' });
    },
    onKill(ctx, u) { buff(ctx, u, { id: 'hiz_ruzgari_kill', stat: 'spd', value: 0.15, time: 3 }); },
  });

// 50 ------------------------------------------------------------------
def('yercekimi_ezme', 'Yerçekimi Ezmesi',
  'Ağır vuruşlar hedefin çevresinde yerçekimi çöküşü yaratır: 3 m içinde 0,7× hasar ve 2 sn %50 yavaşlatma (3 sn bekleme). Ulti: 6 m içinde 1,2× hasar, 1,5 m çekim, 3 sn %50 yavaşlatma.',
  '#7f6bff', {
    onHit(ctx, u, t, info) {
      if (isTraitInfo(info) || !isHeavy(info) || !alive(t)) return;
      const st = stateOf(u, 'yercekimi_ezme');
      if (!icd(ctx, st, 'h', 3)) return;
      crush(ctx, u, posOf(t), 3, 0.7, 2, 0);
    },
    onUlt(ctx, u) { crush(ctx, u, posOf(u), 6, 1.2, 3, 1.5); },
  });
function crush(ctx, u, c, r, mult, slowT, pull) {
  for (const e of foesNear(ctx, u, c, r)) {
    if (pull > 0) pullToward(e, c, pull, fin(e.radius, 0.5) + 0.3);
    dmg(ctx, u, e, mult, { fx: 'void' });
    slow(ctx, e, 0.5, slowT);
  }
  fx(ctx, 'ring', V(c.x, 0.05, c.z), { color: '#7f6bff', radius: r, life: 0.5, thickness: 0.5 });
  fx(ctx, 'burst', V(c.x, 0.3, c.z), { color: '#a99cff', count: 18, speed: 4, size: 0.25, life: 0.5, gravity: 12, kind: 'shard' });
  try { ctx.shake?.(0.25); } catch (e) { /* noop */ }
  sfx(ctx, 'hit_heavy', { vol: 0.6, pitch: 0.6 });
}

// 51 ------------------------------------------------------------------
def('portal_kacis', 'Portal Kaçışı',
  'Tek darbede maks. canın %10\'undan fazlasını kaybedince ya da canı %35\'in altındayken vurulunca saldırgandan 6 m uzağa ışınlanır, 0,8 sn hasar almaz; geride kalan portal 3 m içinde 0,6× hasar verir (14 sn bekleme).',
  '#c86bff', {
    onDamaged(ctx, u, src, info) {
      if (!alive(u) || !(u.maxHp > 0) || u.benched) return;
      const big = amountOf(info) > u.maxHp * 0.1, low = u.hp / u.maxHp < 0.35;
      if (!big && !low) return;
      const st = stateOf(u, 'portal_kacis');
      if (!icd(ctx, st, 'p', 14)) return;
      const old = posOf(u);
      let dx = old.x - fin(src?.pos?.x, old.x - Math.sin(fin(u.facing))), dz = old.z - fin(src?.pos?.z, old.z - Math.cos(fin(u.facing)));
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const R = fin(ctx?.arena?.bounds?.radius, 24) - 1.5;
      let nx = old.x + dx * 6, nz = old.z + dz * 6;
      const nr = Math.hypot(nx, nz); if (nr > R) { nx *= R / nr; nz *= R / nr; }
      if (u.pos) { u.pos.x = nx; u.pos.z = nz; }
      u.invulnUntil = Math.max(fin(u.invulnUntil), now(ctx) + 0.8);
      st.jumps = (st.jumps || 0) + 1;
      aoe(ctx, u, old, 3, 0.6, { fx: 'void' });
      fx(ctx, 'ring', V(old.x, 1, old.z), { color: '#c86bff', radius: 1.6, life: 0.6, thickness: 0.3 });
      fx(ctx, 'ring', V(nx, 1, nz), { color: '#c86bff', radius: 1.2, life: 0.5, thickness: 0.25 });
      sfx(ctx, 'void', { vol: 0.6, pitch: 1.3 });
    },
  });

// 52 ------------------------------------------------------------------
def('ikinci_sans', 'İkinci Şans',
  'Ölümcül darbe aldığında savaş başına bir kez maks. canının %35\'i ile ayağa kalkar ve 2 sn hasar almaz.',
  '#ffe066', {
    onDamaged(ctx, u) { secondChance(ctx, u); },
    tick(ctx, u) { secondChance(ctx, u); },
  });
function secondChance(ctx, u) {
  if (!u || (u.alive !== false && u.hp > 0)) return;
  const st = stateOf(u, 'ikinci_sans');
  if (st.used) return;
  if (u._deadAt && now(ctx) - u._deadAt > 0.6) return;                 // too late (already gone)
  st.used = true;
  u.alive = true;
  u.hp = Math.max(1, Math.round(fin(u.maxHp, 100) * 0.35));
  u.state = 'idle'; u.stunUntil = 0; u.busyUntil = now(ctx) + 0.4; u._deadAt = 0; u._removeNow = false;
  if (u.pos && u.pos.y < 0) u.pos.y = 0;
  u.invulnUntil = Math.max(fin(u.invulnUntil), now(ctx) + 2);
  try { u.rig?.setTint?.(null); } catch (e) { /* noop */ }
  call(u.anim, 'play', 'switch_in');
  fx(ctx, 'pillar', posOf(u), { color: '#ffe066', height: 6, radius: 1.2, life: 0.9 });
  fx(ctx, 'text', posOf(u, fin(u.headY, 1.8) + 0.7), 'İkinci Şans!', '#ffe066');
  sfx(ctx, 'heal', { vol: 0.8, pitch: 0.8 });
}

// 53 ------------------------------------------------------------------
def('ofkeli_ulti', 'Öfkeli Ulti',
  'Hasar aldıkça öfke birikir: her darbe ulti bekleme süresini 0,4 sn azaltır (0,5 sn bekleme). Ulti kullanınca 6 sn boyunca %30 saldırı kazanır.',
  '#ff3b3b', {
    onDamaged(ctx, u, src, info) {
      if (!alive(u) || isTraitInfo(info) || (src && src.side === u.side)) return;
      const st = stateOf(u, 'ofkeli_ulti');
      if (!icd(ctx, st, 'r', 0.5) || !Array.isArray(u.cds)) return;
      if (u.cds[3] > 0) u.cds[3] = Math.max(0, u.cds[3] - 0.4);
    },
    onUlt(ctx, u) {
      buff(ctx, u, { id: 'ofkeli_ulti', stat: 'atk', value: 0.3, time: 6 });
      fx(ctx, 'text', posOf(u, fin(u.headY, 1.8) + 0.8), 'Öfke!', '#ff5050');
    },
  });

// 54 ------------------------------------------------------------------
def('sessizlestirici', 'Susturucu Darbe',
  'Vuruşların %15 şansla hedefi 2,5 sn susturur; susturulan düşman yetenek kullanamaz (bosslarda 1,2 sn, 4 sn bekleme).',
  '#c0c0ff', {
    onHit(ctx, u, t, info) {
      if (isTraitInfo(info) || !alive(t)) return;
      const st = stateOf(u, 'sessizlestirici');
      if (Math.random() >= 0.15 || !icd(ctx, st, 'h', 4)) return;
      const sec = t.kind === 'boss' ? 1.2 : 2.5;
      status(ctx, u, t, 'silence', sec);
      if (Array.isArray(t.cds)) for (let i = 0; i < t.cds.length; i++) t.cds[i] = Math.max(fin(t.cds[i]), sec);   // real lockout even without elements.js
      st.count = (st.count || 0) + 1;
      fx(ctx, 'text', posOf(t, fin(t.headY, 1.8) + 0.6), 'Susturuldu', '#c0c0ff');
    },
  });

// 55 ------------------------------------------------------------------
def('mana_seli', 'Mana Seli',
  'Her isabet normal yetenek bekleme sürelerini 0,25 sn, ulti bekleme süresini 0,1 sn azaltır (0,2 sn bekleme).',
  '#4da6ff', {
    onHit(ctx, u, t, info) {
      if (isTraitInfo(info)) return;
      const st = stateOf(u, 'mana_seli');
      if (!icd(ctx, st, 'h', 0.2)) return;
      reduceCds(u, 0.25, 0.1);
    },
  });

// 56 ------------------------------------------------------------------
def('cikis_saldirisi', 'Çıkış Saldırısı',
  'Kaçındığı yerde bir art-imge bırakır; 0,6 sn sonra patlayıp 3 m içinde 0,9× hasar verir (2 sn bekleme). Takımdan çıkarken (değişimde) bulunduğu yerde 4 m içinde 1,2× hasarlı bir patlama bırakır.',
  '#ff8ad8', {
    onDodge(ctx, u) {
      const st = stateOf(u, 'cikis_saldirisi');
      if (!icd(ctx, st, 'd', 2)) return;
      const c = posOf(u);
      fx(ctx, 'burst', V(c.x, 1, c.z), { color: '#ff8ad8', count: 10, speed: 0.6, size: 0.35, life: 0.6, kind: 'smoke' });
      later(ctx, st, 0.6, () => { aoe(ctx, u, c, 3, 0.9, { fx: 'energy' }); fx(ctx, 'explosion', V(c.x, 0.8, c.z), { color: '#ff8ad8', radius: 2.2 }); st.blasts = (st.blasts || 0) + 1; });
    },
    onSwitchIn(ctx, u) { const st = stateOf(u, 'cikis_saldirisi'); st.on = true; },
    tick(ctx, u) {
      const st = stateOf(u, 'cikis_saldirisi');
      drain(ctx, st);
      if (active(u)) { st.on = true; st.lx = fin(u.pos?.x); st.lz = fin(u.pos?.z); return; }
      if (st.on && u.benched && alive(u)) {                              // just switched out
        st.on = false;
        if (!icd(ctx, st, 'x', 6)) return;
        const c = V(fin(st.lx), 0, fin(st.lz));
        aoe(ctx, u, c, 4, 1.2, { fx: 'energy' });
        fx(ctx, 'explosion', V(c.x, 0.8, c.z), { color: '#ff8ad8', radius: 3 });
        st.blasts = (st.blasts || 0) + 1;
      }
    },
  });

// 57 ------------------------------------------------------------------
def('giris_patlamasi', 'Giriş Patlaması',
  'Sahneye girerken (değişimde) 5 m içinde 1,5× saldırı hasarı, güçlü geri itme ve 0,6 sn sersemletme yapan bir patlama yaratır (6 sn bekleme).',
  '#ffa94d', {
    onSwitchIn(ctx, u) {
      const st = stateOf(u, 'giris_patlamasi');
      if (!icd(ctx, st, 'e', 6)) return;
      const c = posOf(u);
      st.blasts = (st.blasts || 0) + 1;
      aoe(ctx, u, c, 5, 1.5, { knock: 4, stun: 0.6, fx: 'fire' });
      fx(ctx, 'explosion', V(c.x, 0.6, c.z), { color: '#ffa94d', radius: 5 });
      fx(ctx, 'ring', V(c.x, 0.05, c.z), { color: '#ffd08a', radius: 5, life: 0.5, thickness: 0.5 });
      try { ctx.shake?.(0.45); } catch (e) { /* noop */ }
      sfx(ctx, 'explosion', { vol: 0.8 });
    },
  });

// 58 ------------------------------------------------------------------
def('sert_deri', 'Sert Deri',
  'Kalıcı olarak %15 savunma kazanır. Tek darbede maks. canın %10\'undan fazlasını kaybederse fazlalığın %40\'ını geri yeniler (1 sn bekleme).',
  '#c9a27a', {
    tick(ctx, u) {
      if (!alive(u)) return;
      const st = stateOf(u, 'sert_deri');
      if (!icd(ctx, st, 'b', 1)) return;
      const has = Array.isArray(u.buffs) && u.buffs.some(b => b && b.id === 'sert_deri' && b.stat === 'def');
      if (!has) buff(ctx, u, { id: 'sert_deri', stat: 'def', value: 0.15, time: 9999 });
    },
    onDamaged(ctx, u, src, info) {
      if (!alive(u) || !(u.maxHp > 0)) return;
      const over = amountOf(info) - u.maxHp * 0.1;
      if (over <= 0) return;
      const st = stateOf(u, 'sert_deri');
      if (!icd(ctx, st, 'h', 1)) return;
      heal(ctx, u, Math.max(1.01, over * 0.4));                          // > 1 → absolute hp
    },
  });

// 59 ------------------------------------------------------------------
def('geri_tepme', 'Geri Tepme',
  'Yakın dövüşte (3,5 m) vurulunca saldırganı sert şekilde geri iter ve 0,35× saldırı hasarı verir (2,5 sn bekleme).',
  '#9ad0ff', {
    onDamaged(ctx, u, src, info) {
      if (!alive(u) || !alive(src) || src.side === u.side || isTraitInfo(info)) return;
      if (dist2(src.pos, u.pos) > 3.5) return;
      const st = stateOf(u, 'geri_tepme');
      if (!icd(ctx, st, 'k', 2.5)) return;
      dmg(ctx, u, src, 0.35, { knock: 6, fx: 'physical' });
      st.count = (st.count || 0) + 1;
      fx(ctx, 'ring', posOf(u, 1), { color: '#9ad0ff', radius: 2.2, life: 0.35, thickness: 0.25 });
      sfx(ctx, 'punch', { vol: 0.6, pitch: 0.7 });
    },
  });

// 60 ------------------------------------------------------------------
const DICE = [
  'Zar 1: %10 can yenilendi', 'Zar 2: +%30 saldırı (5 sn)', 'Zar 3: 3 düşmana yıldırım (0,8×)',
  'Zar 4: %12 kalkan (5 sn)', 'Zar 5: 5 m sersemletme (1 sn)', 'Zar 6: +%25 kritik (5 sn)',
];
def('kaos_zarı', 'Kaos Zarı',
  'Her yetenek kullanımında zar atar (3 sn bekleme): 1 = %10 can, 2 = 5 sn +%30 saldırı, 3 = 3 düşmana 0,8× yıldırım, 4 = maks. canın %12\'si kadar kalkan, 5 = 5 m içinde 1 sn sersemletme, 6 = 5 sn +%25 kritik şansı.',
  '#ff5ec4', {
    onSkill(ctx, u) {
      const st = stateOf(u, 'kaos_zarı');
      if (!alive(u) || !icd(ctx, st, 's', 3)) return;
      const roll = 1 + Math.min(5, Math.floor(Math.random() * 6));
      st.last = roll; st.rolls = (st.rolls || 0) + 1;
      switch (roll) {
        case 1: heal(ctx, u, 0.1); break;
        case 2: buff(ctx, u, { id: 'kaos_zari_atk', stat: 'atk', value: 0.3, time: 5 }); break;
        case 3: {
          const foes = foesNear(ctx, u, posOf(u), 12).slice(0, 3);
          for (const e of foes) { dmg(ctx, u, e, 0.8, { fx: 'lightning' }); fx(ctx, 'lightning', posOf(e, 8), posOf(e, 0.5), { color: '#ff9ce0', branches: 2 }); }
          break;
        }
        case 4: buff(ctx, u, { id: 'kaos_zari_kalkan', stat: 'shield', value: 0.12, time: 5 }); break;
        case 5: for (const e of foesNear(ctx, u, posOf(u), 5)) stun(ctx, e, 1); break;
        default: buff(ctx, u, { id: 'kaos_zari_crit', stat: 'crit', value: 25, time: 5 }); break;
      }
      fx(ctx, 'text', posOf(u, fin(u.headY, 1.8) + 0.9), DICE[roll - 1], '#ff5ec4');
      fx(ctx, 'burst', posOf(u, 1.2), { color: '#ff5ec4', count: 14, speed: 3, size: 0.2, life: 0.5, kind: 'star' });
      sfx(ctx, 'magic', { vol: 0.5, pitch: 0.7 + roll * 0.1 });
    },
  });

// ------------------------------------------------------------------ exports
export const TRAIT_IDS2 = [
  'girdap_cekim', 'elektrik_alani', 'ates_izi', 'buz_izi', 'yildiz_tozu', 'bosluk_yarasi', 'kutsal_isik', 'ruh_emme', 'demir_irade', 'son_nefes',
  'avci_isareti', 'cifte_vurus', 'yankili_yetenek', 'mermi_yagmuru', 'drone_destek', 'taret_kurucu', 'sifaci_ruh', 'kalkan_paylasimi', 'hiz_rüzgari', 'yercekimi_ezme',
  'portal_kacis', 'ikinci_sans', 'ofkeli_ulti', 'sessizlestirici', 'mana_seli', 'cikis_saldirisi', 'giris_patlamasi', 'sert_deri', 'geri_tepme', 'kaos_zarı',
];
export const TRAITS2 = T;
export default TRAITS2;
