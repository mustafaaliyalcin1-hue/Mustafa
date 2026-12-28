// NOVA LEJYON v2 — hero traits (owners: traits-a = ids 1-30 here, traits-b = ids 31-60 in traits2.js)  CONTRACT_V2 §5
//
// export const TRAIT_IDS   — the 60 ids, contract order
// export const TRAITS      — { id: { id, name, desc, color, hooks:{…} } }  (this file's 30 + traits2.TRAITS2, fallbacks for missing)
// export function attachTraits(ctx, unit) → string[]   ids attached; state lives in unit.traitState
// export function fireTrait(ctx, unit, hook, ...args)  — call from battle.js; safe for units without a trait (cheap no-op)
// export function detachTraits(ctx, unit)              — removes trait meshes (orbit blades); battle end / unit removal
// export function traitsOf(unit) → string[]            — trait ids of a unit (unit.traits[] | unit.trait | heroDef.trait | def.trait)
// export function traitInfo(id) → {id,name,desc,color}|null
//
// Hook calls battle.js is expected to make (extra args are optional; every hook tolerates missing info):
//   fireTrait(ctx, u, 'onHit', target, info)      after u damaged target. info = { dmg, crit, kind:'basic'|'heavy'|'air'|'skill'|'ult'|'trait',
//                                                  mult, comboIdx, comboLen, finisher:bool, element, trait:bool }
//   fireTrait(ctx, u, 'onCrit', target, info)     after a critical hit (in addition to onHit)
//   fireTrait(ctx, u, 'onKill', dead)             u killed `dead`
//   fireTrait(ctx, u, 'onDodge', dir?)            u started a dodge (after battle set u.dodgeCd)
//   fireTrait(ctx, u, 'onBlock', src, info)       u blocked a hit from src (info.dmg = damage taken after block)
//   fireTrait(ctx, u, 'onParry', src)             u perfectly parried src
//   fireTrait(ctx, u, 'onSkill', skill)           u cast a normal skill
//   fireTrait(ctx, u, 'onUlt', skill)             u cast its ultimate
//   fireTrait(ctx, u, 'onDamaged', src, info)     u took damage (info.dmg, info.kind, info.blocked)
//   fireTrait(ctx, u, 'onLowHp')                  hp fell below 30% (also auto-detected in tick; fires once until hp > 50% again)
//   fireTrait(ctx, u, 'onSwitchIn')               u was tagged in
//   fireTrait(ctx, u, 'tick', dt)                 every frame for every living, non-benched unit with a trait
//   extra optional hooks: 'onJump'(info{double}), 'onLand'(info{impact,heavy}) — cift_ziplama_sok also detects these itself in tick.
// Damage dealt by traits goes through ctx.damage(..., { kind:'trait', trait:true, noHitstop:true }); battle.js should pass info.trait=true
// (or kind 'trait') back into onHit so traits never chain off themselves. fireTrait also has a re-entrancy guard.
// unit.traitPower (default 1, e.g. from talents) scales every trait's numbers.
import * as THREE from 'three';
import * as E from './elements.js';
import * as T2 from './traits2.js';

export const TRAIT_IDS = [
  'can_emici', 'kritik_zincir', 'kombo_patlamasi', 'kacis_yenileme', 'kacis_kalkani', 'olumden_cagri', 'yanik_yigini', 'buz_kirici', 'ofke_modu', 'diken_zirh',
  'infaz', 'sogutma_iadesi', 'takim_sifasi', 'yorunge_bicaklari', 'cift_ziplama_sok', 'gok_gurultusu', 'golge_adim', 'isik_kalkani', 'zaman_yankisi', 'kristal_buyume',
  'zehirli_darbe', 'kanama', 'sersemletici_son', 'hizlanan_kombo', 'enerji_birikimi', 'yikici_agir', 'savunma_durusu', 'mukemmel_savusturma', 'karsi_saldiri',
  'hayalet_klon', 'girdap_cekim', 'elektrik_alani', 'ates_izi', 'buz_izi', 'yildiz_tozu', 'bosluk_yarasi', 'kutsal_isik', 'ruh_emme', 'demir_irade', 'son_nefes',
  'avci_isareti', 'cifte_vurus', 'yankili_yetenek', 'mermi_yagmuru', 'drone_destek', 'taret_kurucu', 'sifaci_ruh', 'kalkan_paylasimi', 'hiz_rüzgari',
  'yercekimi_ezme', 'portal_kacis', 'ikinci_sans', 'ofkeli_ulti', 'sessizlestirici', 'mana_seli', 'cikis_saldirisi', 'giris_patlamasi', 'sert_deri', 'geri_tepme', 'kaos_zarı',
];
export const TRAIT_IDS_A = TRAIT_IDS.slice(0, 30);
export const TRAIT_IDS_B = TRAIT_IDS.slice(30);

// ---------------------------------------------------------------- helpers (no allocation in per-frame paths)
const fin = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const now = (ctx) => fin(ctx?.time, 0);
const alive = (u) => !!u && u.alive !== false && u.state !== 'dead' && !(u.hp <= 0);
const posOf = (u) => u?.pos || u?.rig?.root?.position || null;
const distXZ = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const radOf = (u) => fin(u?.radius, 0.5);
const isBoss = (u) => u?.kind === 'boss';
const isAttack = (info) => { const k = info?.kind; return !k || k === 'basic' || k === 'heavy' || k === 'air' || k === 'attack'; };
const dmgOf = (info) => fin(info?.dmg, fin(info?.amount, 0));
const fromTrait = (info) => !!(info && (info.trait || info.kind === 'trait'));
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
const _list = [];

let warned = 0;
function safe(fn) { try { return fn(); } catch (e) { if (warned++ < 8) console.warn('[traits]', e); return undefined; } }
function fxc(ctx, name, ...args) { const f = ctx?.fx?.[name]; if (typeof f === 'function') safe(() => f.apply(ctx.fx, args)); }
function sfx(ctx, name, vol = 0.6) { const a = ctx?.audio; if (a && typeof a.play === 'function') safe(() => a.play(name, { vol })); }
function shake(ctx, a) { if (typeof ctx?.shake === 'function') safe(() => ctx.shake(a)); }
function head(u, add = 0) { const p = posOf(u); return new THREE.Vector3(p ? p.x : 0, (p ? p.y : 0) + fin(u?.headY, 1.7) + add, p ? p.z : 0); }
function chest(u) { const p = posOf(u); return new THREE.Vector3(p ? p.x : 0, (p ? p.y : 0) + fin(u?.headY, 1.7) * 0.6, p ? p.z : 0); }
function ground(u) { const p = posOf(u); return new THREE.Vector3(p ? p.x : 0, (p ? p.y : 0) + 0.05, p ? p.z : 0); }
function txt(ctx, u, s, color) { fxc(ctx, 'text', head(u, 0.5), s, color); }

/** power multiplier (talent "trait upgrade") */
const P = (u) => clamp(fin(u?.traitPower, 1), 0.2, 5);

/** enemies of u whose distance to center ≤ r (+ their radius); excludes `skip`. Returns shared array (copy if you keep it). */
function foesNear(ctx, u, center, r, skip) {
  _list.length = 0;
  if (!center) return _list;
  let src = null;
  if (typeof ctx?.enemiesOf === 'function') src = safe(() => ctx.enemiesOf(u));
  if (!Array.isArray(src)) src = ctx?.units || [];
  for (const t of src) {
    if (!t || t === u || t === skip || t.side === u.side || !alive(t) || t.benched) continue;
    const p = posOf(t); if (!p) continue;
    if (distXZ(p, center) <= r + radOf(t)) _list.push(t);
  }
  return _list;
}
function alliesNear(ctx, u, r) {
  const out = [];
  let src = null;
  if (typeof ctx?.alliesOf === 'function') src = safe(() => ctx.alliesOf(u));
  if (!Array.isArray(src)) src = (ctx?.units || []).filter((a) => a && a.side === u.side);
  const c = posOf(u);
  for (const a of src) { if (!a || a.benched || !alive(a) || a.side !== u.side) continue; const p = posOf(a); if (a === u || (c && p && distXZ(p, c) <= r)) out.push(a); }
  if (!out.includes(u) && alive(u)) out.push(u);
  return out;
}
/** trait damage: never crits by itself unless asked, flagged so onHit doesn't re-trigger traits */
function hurt(ctx, u, t, mult, opts) {
  if (!alive(t) || typeof ctx?.damage !== 'function') return 0;
  const o = { kind: 'trait', trait: true, noHitstop: true, crit: false };
  if (opts) Object.assign(o, opts);
  return fin(safe(() => ctx.damage(u, t, mult * P(u), o)), 0);
}
/** heal absolute hp (battle treats ≤1 as a fraction, so tiny absolute heals are skipped) */
function healAbs(ctx, u, amt) {
  if (!(amt > 1) || !alive(u) || typeof ctx?.heal !== 'function') return 0;
  return fin(safe(() => ctx.heal(u, amt)), 0);
}
function healFrac(ctx, u, frac) {
  if (!alive(u) || typeof ctx?.heal !== 'function') return 0;
  const max = fin(u.maxHp, 100), amt = frac * max;
  return amt > 1 ? fin(safe(() => ctx.heal(u, amt)), 0) : fin(safe(() => ctx.heal(u, clamp(frac, 0.0001, 1))), 0);
}
function buff(ctx, u, id, stat, value, time) {
  if (typeof ctx?.addBuff === 'function') return safe(() => ctx.addBuff(u, { id, stat, value, time, src: u }));
  return null;
}
function hasBuff(u, id) { const b = u?.buffs; if (Array.isArray(b)) for (const x of b) if (x && x.id === id) return x; return null; }
function stunT(ctx, t, sec) {
  if (!alive(t)) return;
  if (typeof ctx?.stun === 'function') safe(() => ctx.stun(t, sec));
  else addSt(ctx, null, t, 'stun', { time: sec });
}
function slowT(ctx, t, factor, sec) { if (alive(t) && typeof ctx?.slow === 'function') safe(() => ctx.slow(t, factor, sec)); }
/** status via elements.js; returns true if the element system handled it */
function addSt(ctx, src, t, id, o = {}) {
  if (typeof E.addStatus !== 'function' || !alive(t)) return false;
  return safe(() => { E.addStatus(ctx, t, id, { time: o.time, stacks: o.stacks, src }); return true; }) === true;
}
function hasSt(t, id) {
  if (typeof E.hasStatus === 'function') { const r = safe(() => E.hasStatus(t, id)); if (r) return true; }
  const s = t?.statuses;
  if (s) { if (Array.isArray(s)) return s.some((x) => x && x.id === id); if (s[id]) return true; }
  return false;
}
/** per-trait state object on the unit */
function S(u, id) {
  const ts = u.traitState || (u.traitState = { _ids: [] });
  return ts[id] || (ts[id] = {});
}
/** internal cooldown: true when ready (and starts the cooldown) */
function icd(ctx, st, key, sec) {
  const t = now(ctx), k = '_cd_' + key;
  if (fin(st[k], -1e9) > t) return false;
  st[k] = t + sec; return true;
}
/** per-target internal cooldown (WeakMap in state) */
function icdT(ctx, st, target, sec) {
  const m = st._tcd || (st._tcd = new WeakMap());
  const t = now(ctx);
  if (fin(m.get(target), -1e9) > t) return false;
  m.set(target, t + sec); return true;
}
/** delayed action processed in tick (works without ctx.after; skipped if the owner dies) */
function later(u, delay, fn, ctx) {
  const ts = u.traitState || (u.traitState = { _ids: [] });
  (ts._q || (ts._q = [])).push({ at: now(ctx) + delay, fn });
}
/** hit-chain counter with a reset window */
function countHit(ctx, st, windowSec) {
  const t = now(ctx);
  st.n = (t - fin(st.last, -1e9) > windowSec) ? 1 : fin(st.n, 0) + 1;
  st.last = t;
  return st.n;
}
/** an own damage-over-time list kept on the trait owner (used for kanama + fallbacks) */
function addDot(ctx, u, t, key, perSec, dur, maxStacks, color) {
  const ts = u.traitState || (u.traitState = { _ids: [] });
  const list = ts._dots || (ts._dots = []);
  let d = null;
  for (const x of list) if (x.t === t && x.key === key) { d = x; break; }
  if (d) { d.stacks = Math.min(maxStacks, d.stacks + 1); d.until = now(ctx) + dur; return d; }
  d = { t, key, perSec, stacks: 1, until: now(ctx) + dur, acc: 0, color };
  list.push(d); return d;
}
function tickDots(ctx, u, dt) {
  const list = u.traitState?._dots;
  if (!list || !list.length) return;
  const tm = now(ctx);
  for (let i = list.length - 1; i >= 0; i--) {
    const d = list[i];
    if (!alive(d.t) || tm >= d.until) { list.splice(i, 1); continue; }
    d.acc += dt;
    if (d.acc >= 1) { d.acc -= 1; hurt(ctx, u, d.t, d.perSec * d.stacks, { silent: true }); }
  }
}
function dotStacks(u, t, key) { const list = u.traitState?._dots; if (list) for (const d of list) if (d.t === t && d.key === key) return d.stacks; return 0; }
function reduceCds(u, amount, ultAmount = amount) {
  const c = u?.cds; if (!Array.isArray(c)) return;
  for (let i = 0; i < c.length; i++) { const a = i === 3 ? ultAmount : amount; if (c[i] > 0) c[i] = Math.max(0, c[i] - a); }
}

// ---------------------------------------------------------------- the first 30 traits (traits-a)
const A = {};
const def = (id, name, color, desc, hooks) => { A[id] = { id, name, color, desc, hooks }; };

def('can_emici', 'Can Emici', '#d4304a',
  'Temel saldırılarla verdiğin hasarın %8\'i, yeteneklerle verdiğin hasarın %4\'ü kadar can kazanırsın.',
  {
    onHit(ctx, u, t, info) {
      if (fromTrait(info)) return;
      const dmg = dmgOf(info); if (dmg <= 0) return;
      const k = (info?.kind === 'skill' || info?.kind === 'ult') ? 0.04 : 0.08;
      const st = S(u, 'can_emici');
      st.pool = fin(st.pool, 0) + dmg * k * P(u);
      if (st.pool >= 2 && icd(ctx, st, 'heal', 0.25)) { healAbs(ctx, u, st.pool); st.pool = 0; }
    },
  });

def('kritik_zincir', 'Kritik Zincir', '#7fd0ff',
  'Kritik vuruşlar 6 m içindeki en yakın 2 düşmana sıçrayan bir yıldırım çıkarır: her birine %35 hasar ve 1 sn şok. 0,6 sn bekleme.',
  {
    onCrit(ctx, u, t, info) {
      if (fromTrait(info)) return;
      const st = S(u, 'kritik_zincir');
      const from = posOf(t) || posOf(u); if (!from || !icd(ctx, st, 'chain', 0.6)) return;
      const near = foesNear(ctx, u, from, 6, t).slice();
      near.sort((a, b) => distXZ(posOf(a), from) - distXZ(posOf(b), from));
      let prev = t && alive(t) ? t : u;
      for (let i = 0; i < Math.min(2, near.length); i++) {
        const n = near[i];
        fxc(ctx, 'lightning', chest(prev), chest(n), { color: '#9fe0ff', branches: 2 });
        hurt(ctx, u, n, 0.35);
        addSt(ctx, u, n, 'shock', { time: 1 });
        prev = n;
      }
      if (near.length) sfx(ctx, 'thunder', 0.4);
    },
  });

def('kombo_patlamasi', 'Kombo Patlaması', '#ff9a2a',
  'Kombonun her 5. vuruşu hedefin çevresinde 3 m\'lik bir patlama yaratır: %120 hasar ve geri itme. Vuruşlar arası 1,2 sn\'den uzun ara komboyu sıfırlar; 1 sn bekleme.',
  {
    onHit(ctx, u, t, info) {
      if (fromTrait(info) || !isAttack(info)) return;
      const st = S(u, 'kombo_patlamasi');
      const n = countHit(ctx, st, 1.2);
      if (n % 5 !== 0 || !icd(ctx, st, 'boom', 1)) return;
      const c = posOf(t) || posOf(u); if (!c) return;
      _v1.copy(c);
      fxc(ctx, 'explosion', ground(t || u), { color: u.color || '#ff9a2a', radius: 3 });
      for (const f of foesNear(ctx, u, _v1, 3).slice()) hurt(ctx, u, f, 1.2, { knock: 3 });
      sfx(ctx, 'explosion', 0.6); shake(ctx, 0.25);
      txt(ctx, u, 'KOMBO!', '#ffb84a');
    },
  });

def('kacis_yenileme', 'Kaçış Yenileme', '#5ef2c8',
  'Düşman öldürdüğünde kaçış beklemen anında sıfırlanır. Her kaçıştan sonra 2 sn boyunca saldırın %25 artar.',
  {
    onKill(ctx, u) { if (u.dodgeCd > 0) u.dodgeCd = 0; S(u, 'kacis_yenileme').resets = fin(S(u, 'kacis_yenileme').resets, 0) + 1; },
    onDodge(ctx, u) { buff(ctx, u, 'kacis_yenileme', 'atk', 0.25 * P(u), 2); },
  });

def('kacis_kalkani', 'Kaçış Kalkanı', '#6fb6ff',
  'Kaçtığında 3 sn boyunca azami canının %12\'si kadar kalkan kazanırsın. 4 sn bekleme.',
  {
    onDodge(ctx, u) {
      const st = S(u, 'kacis_kalkani');
      if (!icd(ctx, st, 'shield', 4)) return;
      buff(ctx, u, 'kacis_kalkani', 'shield', clamp(0.12 * P(u), 0.01, 1.4), 3);
      fxc(ctx, 'ring', ground(u), { color: '#8fd0ff', radius: 1.4, life: 0.4, thickness: 0.15 });
    },
  });

def('olumden_cagri', 'Ölümden Çağrı', '#8a4cff',
  'Öldürdüğün (boss olmayan) düşman 8 sn boyunca senin için savaşan bir gölge olarak geri döner (canının %25\'i, saldırının %45\'i). Aynı anda en fazla 2 gölge, 5 sn bekleme.',
  {
    onKill(ctx, u, dead) {
      if (!dead || isBoss(dead) || dead.kind === 'summon' || typeof ctx?.spawnUnit !== 'function') return;
      const st = S(u, 'olumden_cagri');
      st.list = (st.list || []).filter(alive);
      if (st.list.length >= 2 || !icd(ctx, st, 'summon', 5)) return;
      const p = posOf(dead) || posOf(u); if (!p) return;
      const s = safe(() => ctx.spawnUnit({ owner: u, id: dead.def?.id || dead.id, summonKind: 'clone', hp: 0.25 * P(u), atk: 0.45 * P(u), lifetime: 8, color: '#8a4cff', shadow: true }, u.side, new THREE.Vector3(p.x, 0, p.z)));
      if (s) {
        st.list.push(s);
        safe(() => s.rig?.setTint?.(0x5a2aa0));
        fxc(ctx, 'burst', chest(s), { color: '#8a4cff', count: 18, speed: 4, size: 0.18, life: 0.6, kind: 'smoke' });
        txt(ctx, s, 'Gölge Diriliş', '#b58cff');
        sfx(ctx, 'void', 0.5);
      }
    },
  });

def('yanik_yigini', 'Yanık Yığını', '#ff5a1f',
  'Her vuruş hedefe 4 sn süren 1 yanık yığını ekler (en fazla 5). 5. yığında hedef alevle patlar: %150 hasar, 2,5 m içindekilere %60; yığınlar sıfırlanır.',
  {
    onHit(ctx, u, t, info) {
      if (fromTrait(info) || !alive(t)) return;
      const st = S(u, 'yanik_yigini');
      const m = st.m || (st.m = new WeakMap());
      const tm = now(ctx);
      let r = m.get(t);
      if (!r || tm > r.until) r = { n: 0, until: 0 };
      r.n++; r.until = tm + 4; m.set(t, r);
      addSt(ctx, u, t, 'burn', { time: 4, stacks: 1 });
      if (r.n < 5) return;
      r.n = 0;
      const c = posOf(t); if (!c) return;
      _v2.copy(c);
      fxc(ctx, 'explosion', ground(t), { color: '#ff5a1f', radius: 2.5 });
      hurt(ctx, u, t, 1.5);
      for (const f of foesNear(ctx, u, _v2, 2.5, t).slice()) hurt(ctx, u, f, 0.6);
      txt(ctx, t, 'Alev Patlaması', '#ff8a3a');
      sfx(ctx, 'fire', 0.6);
    },
  });

def('buz_kirici', 'Buz Kırıcı', '#9fe8ff',
  'Vuruşların %25 ihtimalle hedefi 2 sn soğutur (%30 yavaşlatma). Soğumuş ya da donmuş hedefe vuruş onu parçalar: %80 ek hasar (hedef başına 3 sn bekleme).',
  {
    onHit(ctx, u, t, info) {
      if (fromTrait(info) || !alive(t)) return;
      const st = S(u, 'buz_kirici');
      const m = st.m || (st.m = new WeakMap());
      const tm = now(ctx);
      const chilled = fin(m.get(t), -1) > tm || hasSt(t, 'freeze') || hasSt(t, 'chill');
      if (chilled) {
        if (!icdT(ctx, st, t, 3)) return;
        m.delete(t);
        hurt(ctx, u, t, 0.8);
        fxc(ctx, 'burst', chest(t), { color: '#bff4ff', count: 16, speed: 6, size: 0.16, life: 0.5, kind: 'shard' });
        txt(ctx, t, 'Parçalanma', '#bff4ff');
        sfx(ctx, 'ice', 0.6);
        return;
      }
      if (Math.random() < 0.25 * P(u)) {
        m.set(t, tm + 2);
        if (!addSt(ctx, u, t, 'chill', { time: 2 })) slowT(ctx, t, 0.7, 2);
        fxc(ctx, 'burst', chest(t), { color: '#9fe8ff', count: 8, speed: 2, size: 0.12, life: 0.4, kind: 'shard' });
      }
    },
  });

def('ofke_modu', 'Öfke Modu', '#ff2a2a',
  'Canın %30\'un altındayken saldırın %35, hızın %15 artar ve +10 kritik şansı kazanırsın. Öfke canın %30\'u geçince söner.',
  {
    onLowHp(ctx, u) { txt(ctx, u, 'ÖFKE!', '#ff3a3a'); sfx(ctx, 'roar', 0.6); shake(ctx, 0.2); },
    tick(ctx, u) {
      const st = S(u, 'ofke_modu');
      const low = fin(u.hp, 1) / Math.max(1, fin(u.maxHp, 1)) < 0.3;
      if (low && icd(ctx, st, 'refresh', 0.5)) {
        const p = P(u);
        buff(ctx, u, 'ofke_modu_atk', 'atk', 0.35 * p, 0.8);
        buff(ctx, u, 'ofke_modu_spd', 'spd', 0.15 * p, 0.8);
        buff(ctx, u, 'ofke_modu_crit', 'crit', 10 * p, 0.8);
        if (!st.aura && typeof ctx?.fx?.aura === 'function') st.aura = safe(() => ctx.fx.aura(u, '#ff2a2a')) || null;
      } else if (!low && st.aura) { const s = st.aura; st.aura = null; safe(() => (typeof s === 'function' ? s() : s.stop?.())); }
    },
  });

def('diken_zirh', 'Diken Zırh', '#b0b86a',
  'Yakın mesafeden (5 m) aldığın hasarın %20\'si saldırgana geri yansır. 0,3 sn bekleme.',
  {
    onDamaged(ctx, u, src, info) {
      if (!alive(src) || src === u || src.side === u.side || fromTrait(info)) return;
      const dmg = dmgOf(info); if (dmg <= 0) return;
      const a = posOf(u), b = posOf(src); if (!a || !b || distXZ(a, b) > 5 + radOf(src)) return;
      const st = S(u, 'diken_zirh'); if (!icd(ctx, st, 'thorn', 0.3)) return;
      // convert the wanted flat damage into a mult for battle's formula (atk*mult*100/(100+def))
      const want = dmg * 0.2, atk = Math.max(1, fin(u.atk, 100)), dfn = Math.max(0, fin(src.defense ?? src.def, 0));
      const mult = clamp((want / atk) * ((100 + dfn) / 100), 0.02, 3);
      hurt(ctx, u, src, mult);
      fxc(ctx, 'burst', chest(src), { color: '#d8e08a', count: 6, speed: 3, size: 0.1, life: 0.3, kind: 'shard' });
    },
  });

def('infaz', 'İnfaz', '#e0e0e0',
  'Canı %15\'in altına düşen normal ve elit düşmanları tek vuruşta infaz edersin. Bosslara canları %15\'in altındayken her vuruşta %30 ek hasar.',
  {
    onHit(ctx, u, t, info) {
      if (fromTrait(info) || !alive(t)) return;
      const r = fin(t.hp, 1) / Math.max(1, fin(t.maxHp, 1));
      if (r >= 0.15 * Math.min(1.6, P(u))) return;
      if (isBoss(t)) { hurt(ctx, u, t, 0.3 * fin(info?.mult, 1)); return; }
      txt(ctx, t, 'İNFAZ', '#ffffff');
      fxc(ctx, 'slash', chest(t), fin(u.facing, 0), { color: '#ffffff', radius: 1.6, arc: 160 });
      if (typeof ctx.kill === 'function') safe(() => ctx.kill(t, u));
      else hurt(ctx, u, t, 50);
      sfx(ctx, 'slash', 0.7);
    },
  });

def('sogutma_iadesi', 'Soğutma İadesi', '#46e0ff',
  'Düşman öldürdüğünde yeteneklerinin beklemesi 1,5 sn, ultinin beklemesi 0,75 sn azalır (elit/boss öldürünce 4 sn / 2 sn).',
  {
    onKill(ctx, u, dead) {
      const big = dead && (dead.kind === 'elite' || isBoss(dead));
      const a = (big ? 4 : 1.5) * P(u);
      reduceCds(u, a, a / 2);
      if (big) txt(ctx, u, 'Bekleme İadesi', '#7fe8ff');
    },
  });

def('takim_sifasi', 'Takım Şifası', '#5dff8a',
  'Her 4 sn\'de sen ve 8 m içindeki takım arkadaşların azami canın %3\'ü kadar iyileşir; yedekteki kahramanlar %1,5 iyileşir.',
  {
    tick(ctx, u) {
      const st = S(u, 'takim_sifasi');
      if (st.next == null) { st.next = now(ctx) + 4; return; }
      if (now(ctx) < st.next) return;
      st.next = now(ctx) + 4;
      const p = P(u);
      for (const a of alliesNear(ctx, u, 8)) if (a.hp < a.maxHp) healFrac(ctx, a, 0.03 * p);
      const team = ctx?.team;
      if (Array.isArray(team) && u.side === 'hero') for (const h of team) if (h && h !== u && h.benched && alive(h) && h.hp < h.maxHp) healFrac(ctx, h, 0.015 * p);
      fxc(ctx, 'ring', ground(u), { color: '#5dff8a', radius: 8, life: 0.7, thickness: 0.12 });
    },
  });

// orbiting blades: small meshes created lazily (never at import), hidden while the owner is absent
let bladeGeo = null;
function bladeMeshes(ctx, u, st) {
  if (st.meshes !== undefined) return st.meshes;
  st.meshes = null;
  if (!ctx?.scene || typeof ctx.scene.add !== 'function') return null;
  safe(() => {
    if (!bladeGeo) { bladeGeo = new THREE.OctahedronGeometry(0.22, 0); bladeGeo.scale(0.35, 0.35, 1.6); }
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(u.color || '#cfe8ff'), transparent: true, opacity: 0.9 });
    const g = new THREE.Group(); g.name = 'trait_orbit_blades';
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(bladeGeo, mat); g.add(m); }
    ctx.scene.add(g);
    st.meshes = g; st.mat = mat;
  });
  return st.meshes;
}
def('yorunge_bicaklari', 'Yörünge Bıçakları', '#cfe8ff',
  'Etrafında 1,8 m yarıçapta 3 bıçak döner; değdikleri düşmanlara %25 hasar verir (düşman başına 0,5 sn\'de bir).',
  {
    tick(ctx, u, dt) {
      const st = S(u, 'yorunge_bicaklari');
      const p = posOf(u); if (!p) return;
      st.a = (fin(st.a, 0) + fin(dt, 0) * 4.2) % (Math.PI * 2);
      const g = bladeMeshes(ctx, u, st);
      const vis = u.rig?.root?.visible !== false && !u.benched;
      if (g) g.visible = vis;
      if (!vis) return;
      const R = 1.8, y = fin(p.y, 0) + fin(u.headY, 1.7) * 0.5;
      for (let i = 0; i < 3; i++) {
        const ang = st.a + i * (Math.PI * 2 / 3);
        _v1.set(p.x + Math.sin(ang) * R, y, p.z + Math.cos(ang) * R);
        if (g) { const m = g.children[i]; m.position.copy(_v1); m.rotation.set(0, ang + Math.PI / 2, 0.4); }
        const hit = foesNear(ctx, u, _v1, 0.6);
        for (let k = 0; k < hit.length; k++) { const f = hit[k]; if (icdT(ctx, st, f, 0.5)) hurt(ctx, u, f, 0.25, { silent: true }); }
      }
    },
  });

function jumpShock(ctx, u, st, impact) {
  st.air = false; st.dbl = false; st.peak = 0;
  if (!icd(ctx, st, 'shock', 2)) return false;
  const c = posOf(u); if (!c) return false;
  _v2.copy(c);
  const r = 3.5;
  fxc(ctx, 'ring', ground(u), { color: u.color || '#ffd27a', radius: r, life: 0.5, thickness: 0.3 });
  fxc(ctx, 'burst', ground(u), { color: '#d8d0c0', count: 16, speed: 6, size: 0.2, life: 0.5, kind: 'smoke' });
  const extra = clamp(fin(impact, 0) / 30, 0, 0.5);
  for (const f of foesNear(ctx, u, _v2, r).slice()) { hurt(ctx, u, f, 0.9 + extra, { knock: 2.5 }); stunT(ctx, f, 0.6); }
  shake(ctx, 0.3); sfx(ctx, 'land', 0.7);
  return true;
}
def('cift_ziplama_sok', 'Çift Zıplama Şoku', '#ffd27a',
  'Havada ikinci kez zıplayabilirsin. Çift zıplamadan sonra ya da 1,5 m\'den yüksekten yere indiğinde 3,5 m şok dalgası: %90 hasar, 0,6 sn sersemletme. 2 sn bekleme.',
  {
    init(ctx, u) { u.canDoubleJump = true; if (!(u.maxJumps >= 2)) u.maxJumps = 2; },
    onJump(ctx, u, info) { const st = S(u, 'cift_ziplama_sok'); st.air = true; if (info?.double || fin(u.mover?.jumps, 0) >= 2) st.dbl = true; },
    onLand(ctx, u, info) { const st = S(u, 'cift_ziplama_sok'); if (st.air && (st.dbl || st.peak >= 1.5 || info?.heavy)) jumpShock(ctx, u, st, info?.impact); else { st.air = false; st.dbl = false; st.peak = 0; } },
    tick(ctx, u, dt) {
      const st = S(u, 'cift_ziplama_sok');
      const m = u.mover;
      const y = fin(m?.y, fin(posOf(u)?.y, 0));
      const inAir = m ? (m.state === 'air' || (m.state !== 'fly' && y > 0.15)) : y > 0.15;
      if (m?.state === 'fly') { st.air = false; st.dbl = false; st.peak = 0; st.lastY = y; return; }
      if (inAir) {
        if (!st.air) { st.air = true; st.peak = 0; st.dbl = false; st.vy = 0; }
        st.peak = Math.max(fin(st.peak, 0), y);
        const vy = m && Number.isFinite(m.vy) ? m.vy : (dt > 0 ? (y - fin(st.lastY, y)) / dt : 0);
        if ((m && fin(m.jumps, 0) >= 2) || vy - fin(st.vy, vy) > 4) st.dbl = true;
        st.vy = vy;
      } else if (st.air) {
        if (st.dbl || st.peak >= 1.5) jumpShock(ctx, u, st, -fin(st.vy, 0)); else { st.air = false; st.peak = 0; }
      }
      st.lastY = y;
    },
  });

def('gok_gurultusu', 'Gök Gürültüsü', '#ffe24a',
  'Her 6. vuruşta hedefe gökten yıldırım düşer: %100 hasar, 1,5 sn şok ve 2,5 m içindekilere %50 hasar. Islak hedeflere yıldırım %50 daha güçlü.',
  {
    onHit(ctx, u, t, info) {
      if (fromTrait(info) || !alive(t)) return;
      const st = S(u, 'gok_gurultusu');
      st.n = fin(st.n, 0) + 1;
      if (st.n < 6) return;
      st.n = 0;
      const c = posOf(t); if (!c) return;
      _v2.copy(c);
      const wet = hasSt(t, 'wet') ? 1.5 : 1;
      fxc(ctx, 'lightning', new THREE.Vector3(c.x + 0.5, c.y + 14, c.z - 0.3), chest(t), { color: '#fff27a', branches: 3 });
      fxc(ctx, 'flash', '#fff6c0', 0.12);
      hurt(ctx, u, t, 1.0 * wet);
      addSt(ctx, u, t, 'shock', { time: 1.5 });
      for (const f of foesNear(ctx, u, _v2, 2.5, t).slice()) hurt(ctx, u, f, 0.5 * wet);
      sfx(ctx, 'thunder', 0.7); shake(ctx, 0.2);
    },
  });

def('golge_adim', 'Gölge Adım', '#6a4a9a',
  'Kaçış beklemen %30 kısalır. Kaçıştan sonraki 2 sn içindeki ilk vuruşun hedefe ayrıca %60 kesin kritik gölge hasarı verir.',
  {
    onDodge(ctx, u) {
      const st = S(u, 'golge_adim');
      if (u.dodgeCd > 0) u.dodgeCd *= 0.7;
      st.primed = now(ctx) + 2;
      fxc(ctx, 'burst', chest(u), { color: '#3a2060', count: 10, speed: 2, size: 0.25, life: 0.5, kind: 'smoke' });
    },
    onHit(ctx, u, t, info) {
      if (fromTrait(info) || !alive(t)) return;
      const st = S(u, 'golge_adim');
      if (!(fin(st.primed, -1) > now(ctx))) return;
      st.primed = 0;
      hurt(ctx, u, t, 0.6, { crit: true });
      fxc(ctx, 'slash', chest(t), fin(u.facing, 0), { color: '#8a5ad0', radius: 1.4, arc: 120 });
    },
  });

def('isik_kalkani', 'Işık Kalkanı', '#fff4b0',
  'Yetenek kullandığında 4 sn boyunca azami canının %8\'i (ultide %20\'si) kadar ışık kalkanı kazanırsın. Kalkan kırılmadan sona ererse 2,5 m içindeki düşmanlara %60 hasar verir.',
  {
    onSkill(ctx, u) { isikShield(ctx, u, 0.08); },
    onUlt(ctx, u) { isikShield(ctx, u, 0.2); },
    tick(ctx, u) {
      const st = S(u, 'isik_kalkani');
      if (!st.until || now(ctx) < st.until) return;
      st.until = 0;
      const b = hasBuff(u, 'isik_kalkani');
      const left = b ? fin(b.amt ?? b.value, 0) : fin(u.shield, 0);
      if (left <= 0) return;
      const c = posOf(u); if (!c) return;
      _v2.copy(c);
      fxc(ctx, 'ring', ground(u), { color: '#fff4b0', radius: 2.5, life: 0.5, thickness: 0.25 });
      fxc(ctx, 'burst', chest(u), { color: '#fff4b0', count: 14, speed: 5, size: 0.14, life: 0.5, kind: 'star' });
      for (const f of foesNear(ctx, u, _v2, 2.5).slice()) hurt(ctx, u, f, 0.6);
      sfx(ctx, 'magic', 0.5);
    },
  });
function isikShield(ctx, u, frac) {
  const st = S(u, 'isik_kalkani');
  buff(ctx, u, 'isik_kalkani', 'shield', clamp(frac * P(u), 0.01, 1.4), 4);
  st.until = now(ctx) + 3.95;
  fxc(ctx, 'ring', ground(u), { color: '#fff4b0', radius: 1.2, life: 0.4, thickness: 0.15 });
}

def('zaman_yankisi', 'Zaman Yankısı', '#7aa8ff',
  'Yetenek kullandıktan 1 sn sonra zamanın yankısı en yakın düşmanın çevresine (3 m) %40 hasar verip 1,5 sn %40 yavaşlatır. Ultiden sonra diğer yeteneklerinin beklemesi 2 sn azalır.',
  {
    onSkill(ctx, u) {
      later(u, 1, () => {
        const tgt = typeof ctx?.nearest === 'function' ? safe(() => ctx.nearest(u, 12)) : null;
        const c = posOf(tgt) || posOf(u); if (!c) return;
        _v2.copy(c);
        fxc(ctx, 'ring', new THREE.Vector3(c.x, (c.y || 0) + 0.05, c.z), { color: '#7aa8ff', radius: 3, life: 0.6, thickness: 0.2 });
        for (const f of foesNear(ctx, u, _v2, 3).slice()) { hurt(ctx, u, f, 0.4); if (!addSt(ctx, u, f, 'slow', { time: 1.5 })) slowT(ctx, f, 0.6, 1.5); }
        sfx(ctx, 'magic', 0.4);
      }, ctx);
    },
    onUlt(ctx, u) { const c = u.cds; if (Array.isArray(c)) for (let i = 0; i < Math.min(3, c.length); i++) if (c[i] > 0) c[i] = Math.max(0, c[i] - 2 * P(u)); txt(ctx, u, 'Zaman Yankısı', '#9fc0ff'); },
  });

def('kristal_buyume', 'Kristal Büyüme', '#c07aff',
  'Her vuruş 1 kristal yığını verir (en fazla 10); her yığın savunmanı %3 artırır. 10. yığında kristaller 3 m çevreye %150 hasar vererek patlar. 4 sn vuruş yapmazsan yığınlar saniyede 1 azalır.',
  {
    onHit(ctx, u, t, info) {
      if (fromTrait(info)) return;
      const st = S(u, 'kristal_buyume');
      st.n = Math.min(10, fin(st.n, 0) + 1); st.last = now(ctx);
      if (st.n >= 10) {
        st.n = 0;
        const c = posOf(u);
        if (c) {
          _v2.copy(c);
          fxc(ctx, 'burst', chest(u), { color: '#c07aff', count: 22, speed: 7, size: 0.2, life: 0.6, kind: 'shard' });
          fxc(ctx, 'ring', ground(u), { color: '#d8a0ff', radius: 3, life: 0.5, thickness: 0.3 });
          for (const f of foesNear(ctx, u, _v2, 3).slice()) hurt(ctx, u, f, 1.5);
          sfx(ctx, 'crystal', 0.7);
        }
      }
      buff(ctx, u, 'kristal_buyume', 'def', 0.03 * st.n * P(u), 30);
    },
    tick(ctx, u) {
      const st = S(u, 'kristal_buyume');
      if (!(st.n > 0) || now(ctx) - fin(st.last, 0) < 4 || !icd(ctx, st, 'decay', 1)) return;
      st.n--;
      buff(ctx, u, 'kristal_buyume', 'def', 0.03 * st.n * P(u), st.n > 0 ? 30 : 0.01);
    },
  });

def('zehirli_darbe', 'Zehirli Darbe', '#7cff3a',
  'Vuruşların %35 ihtimalle hedefi 5 sn zehirler. Zehirli hedeflere vuruşların ayrıca %15 hasar verir.',
  {
    onHit(ctx, u, t, info) {
      if (fromTrait(info) || !alive(t)) return;
      const st = S(u, 'zehirli_darbe');
      const m = st.m || (st.m = new WeakMap());
      const tm = now(ctx);
      if (fin(m.get(t), -1) > tm || hasSt(t, 'poison')) hurt(ctx, u, t, 0.15 * fin(info?.mult, 1), { silent: true });
      if (Math.random() < 0.35 * P(u)) {
        m.set(t, tm + 5);
        if (!addSt(ctx, u, t, 'poison', { time: 5, stacks: 1 })) addDot(ctx, u, t, 'poison', 0.15, 5, 3, '#7cff3a');
        fxc(ctx, 'burst', chest(t), { color: '#7cff3a', count: 6, speed: 1.5, size: 0.14, life: 0.5, kind: 'smoke' });
      }
    },
  });

def('kanama', 'Kanama', '#c8102e',
  'Kritik vuruşların ve ağır saldırıların hedefe 4 sn kanama uygular: yığın başına saniyede saldırının %20\'si kadar hasar (en fazla 3 yığın).',
  {
    onHit(ctx, u, t, info) {
      if (fromTrait(info) || !alive(t)) return;
      if (!(info?.crit || info?.kind === 'heavy')) return;
      const d = addDot(ctx, u, t, 'kanama', 0.2, 4, 3, '#c8102e');
      if (d.stacks === 3) txt(ctx, t, 'Ağır Kanama', '#ff4a5a');
      fxc(ctx, 'burst', chest(t), { color: '#c8102e', count: 6, speed: 2.5, size: 0.1, life: 0.4, kind: 'spark' });
    },
  });

def('sersemletici_son', 'Sersemletici Son', '#ffd23a',
  'Kombonun son vuruşu ya da ağır saldırın hedefi 0,8 sn sersemletir (hedef başına 4 sn bekleme).',
  {
    onHit(ctx, u, t, info) {
      if (fromTrait(info) || !alive(t) || !isAttack(info)) return;
      const st = S(u, 'sersemletici_son');
      let fin_ = !!info?.finisher || info?.kind === 'heavy';
      if (!fin_ && Number.isFinite(info?.comboIdx) && Number.isFinite(info?.comboLen)) fin_ = info.comboIdx >= info.comboLen - 1;
      if (!fin_ && !Number.isFinite(info?.comboIdx) && !info?.kind) fin_ = countHit(ctx, st, 1.2) % 4 === 0;
      if (!fin_ || !icdT(ctx, st, t, 4)) return;
      stunT(ctx, t, 0.8 * Math.min(1.5, P(u)));
      fxc(ctx, 'burst', head(t, 0.2), { color: '#ffd23a', count: 8, speed: 2, size: 0.12, life: 0.6, kind: 'star' });
    },
  });

def('hizlanan_kombo', 'Hızlanan Kombo', '#3affd2',
  'Ardışık her vuruş hızını %4, saldırını %2 artırır (en fazla 8 yığın: %32 hız, %16 saldırı). 2 sn vuruş yapmazsan yığınlar sıfırlanır.',
  {
    onHit(ctx, u, t, info) {
      if (fromTrait(info) || !isAttack(info)) return;
      const st = S(u, 'hizlanan_kombo');
      st.n = Math.min(8, fin(st.n, 0) + 1); st.last = now(ctx);
      const p = P(u);
      buff(ctx, u, 'hizlanan_kombo_spd', 'spd', 0.04 * st.n * p, 2);
      buff(ctx, u, 'hizlanan_kombo_atk', 'atk', 0.02 * st.n * p, 2);
      if (st.n === 8 && icd(ctx, st, 'max', 3)) txt(ctx, u, 'Tam Hız!', '#3affd2');
    },
    tick(ctx, u) { const st = S(u, 'hizlanan_kombo'); if (st.n > 0 && now(ctx) - fin(st.last, 0) > 2) st.n = 0; },
  });

def('enerji_birikimi', 'Enerji Birikimi', '#4af0ff',
  'Her vuruş 8, aldığın her darbe 4 enerji verir. 100 enerjide enerji dalgası salarsın: 4 m çevreye %130 hasar ve ultinin beklemesi 3 sn azalır.',
  {
    onHit(ctx, u, t, info) { if (!fromTrait(info)) energy(ctx, u, 8); },
    onDamaged(ctx, u, src, info) { if ((info == null || dmgOf(info) > 0)) energy(ctx, u, 4); },
  });
function energy(ctx, u, n) {
  const st = S(u, 'enerji_birikimi');
  st.e = fin(st.e, 0) + n * P(u);
  u.traitEnergy = Math.min(100, st.e);   // HUD may show it (0..100)
  if (st.e < 100) return;
  st.e = 0; u.traitEnergy = 0;
  const c = posOf(u); if (!c) return;
  _v2.copy(c);
  fxc(ctx, 'ring', ground(u), { color: '#4af0ff', radius: 4, life: 0.6, thickness: 0.35 });
  fxc(ctx, 'burst', chest(u), { color: '#4af0ff', count: 20, speed: 8, size: 0.15, life: 0.5, kind: 'spark' });
  for (const f of foesNear(ctx, u, _v2, 4).slice()) hurt(ctx, u, f, 1.3, { knock: 2 });
  if (Array.isArray(u.cds) && u.cds[3] > 0) u.cds[3] = Math.max(0, u.cds[3] - 3);
  sfx(ctx, 'energy', 0.7); shake(ctx, 0.2);
  txt(ctx, u, 'Enerji Dalgası', '#7af4ff');
}

def('yikici_agir', 'Yıkıcı Ağır', '#ff7a3a',
  'Ağır saldırıların 3 m şok dalgası yaratır: %70 hasar, geri itme ve 4 sn zırh kırma (düşmanın savunması %20 düşer). 0,8 sn bekleme.',
  {
    onHit(ctx, u, t, info) {
      if (fromTrait(info) || info?.kind !== 'heavy') return;
      const st = S(u, 'yikici_agir'); if (!icd(ctx, st, 'wave', 0.8)) return;
      const c = posOf(t) || posOf(u); if (!c) return;
      _v2.copy(c);
      fxc(ctx, 'ring', ground(t || u), { color: '#ff9a5a', radius: 3, life: 0.45, thickness: 0.3 });
      fxc(ctx, 'burst', ground(t || u), { color: '#b09a80', count: 14, speed: 6, size: 0.2, life: 0.5, kind: 'smoke' });
      for (const f of foesNear(ctx, u, _v2, 3).slice()) {
        hurt(ctx, u, f, 0.7, { knock: 4 });
        if (!addSt(ctx, u, f, 'armorbreak', { time: 4 })) buff(ctx, f, 'yikici_agir_kirik', 'def', -0.2, 4);
      }
      shake(ctx, 0.3); sfx(ctx, 'hit_heavy', 0.7);
    },
  });

def('savunma_durusu', 'Savunma Duruşu', '#8ab0d8',
  'Blok yaparken aldığın hasar ayrıca %20 azalır. Bloklanan her vuruş azami canının %2\'sini iyileştirir (0,5 sn bekleme).',
  {
    onBlock(ctx, u) {
      const st = S(u, 'savunma_durusu');
      buff(ctx, u, 'savunma_durusu', 'dmgTaken', -0.2 * Math.min(1.5, P(u)), 0.6);
      if (icd(ctx, st, 'heal', 0.5)) healFrac(ctx, u, 0.02 * P(u));
    },
    tick(ctx, u) {
      const blocking = u.blocking || u.state === 'block';
      if (!blocking) return;
      const st = S(u, 'savunma_durusu');
      if (icd(ctx, st, 'hold', 0.4)) buff(ctx, u, 'savunma_durusu', 'dmgTaken', -0.2 * Math.min(1.5, P(u)), 0.6);
    },
  });

def('mukemmel_savusturma', 'Mükemmel Savuşturma', '#ffffff',
  'Mükemmel savuşturma, saldırganın çevresinde 3 m karşı darbe patlatır: %150 hasar ve 2 sn %50 yavaşlatma; sen 3 sn +%30 kritik şansı kazanırsın.',
  {
    onParry(ctx, u, src) {
      const c = posOf(src) || posOf(u); if (!c) return;
      _v2.copy(c);
      fxc(ctx, 'flash', '#ffffff', 0.15);
      fxc(ctx, 'ring', src ? ground(src) : ground(u), { color: '#ffffff', radius: 3, life: 0.4, thickness: 0.3 });
      for (const f of foesNear(ctx, u, _v2, 3).slice()) { hurt(ctx, u, f, 1.5, { knock: 3 }); slowT(ctx, f, 0.5, 2); }
      buff(ctx, u, 'mukemmel_savusturma', 'crit', 30 * P(u), 3);
      txt(ctx, u, 'Mükemmel!', '#ffffff');
      sfx(ctx, 'metal', 0.8);
      if (typeof ctx?.slowmo === 'function') safe(() => ctx.slowmo(0.4, 0.25));
    },
  });

def('karsi_saldiri', 'Karşı Saldırı', '#ff6a8a',
  'Hasar aldığında %25 ihtimalle 5 m içindeki saldırgana anında %80 karşı vuruş yaparsın (2 sn bekleme). Blok ya da kaçıştan sonraki 1,5 sn içinde karşı vuruş kesin gerçekleşir.',
  {
    onBlock(ctx, u) { S(u, 'karsi_saldiri').sure = now(ctx) + 1.5; },
    onDodge(ctx, u) { S(u, 'karsi_saldiri').sure = now(ctx) + 1.5; },
    onDamaged(ctx, u, src, info) { counter(ctx, u, src, info); },
    onParry(ctx, u, src) { S(u, 'karsi_saldiri').sure = now(ctx) + 1.5; counter(ctx, u, src, null); },
  });
function counter(ctx, u, src, info) {
  if (!alive(src) || src === u || src.side === u.side || fromTrait(info) || !alive(u)) return;
  const a = posOf(u), b = posOf(src); if (!a || !b || distXZ(a, b) > 5 + radOf(src)) return;
  const st = S(u, 'karsi_saldiri');
  const sure = fin(st.sure, -1) > now(ctx);
  if (!sure && Math.random() >= 0.25 * P(u)) return;
  if (!icd(ctx, st, 'counter', 2)) return;
  st.sure = 0;
  hurt(ctx, u, src, 0.8, { knock: 2 });
  fxc(ctx, 'slash', chest(src), fin(u.facing, 0), { color: '#ff6a8a', radius: 1.5, arc: 140 });
  txt(ctx, u, 'Karşı!', '#ff8aa0');
  sfx(ctx, 'slash', 0.6);
}

def('hayalet_klon', 'Hayalet Klon', '#9adfff',
  'Kaçtığında arkanda 5 sn yaşayan ve seninle savaşan bir hayalet klon bırakırsın (canının %20\'si, saldırının %40\'ı). Klon yok olurken 2,5 m çevreye %50 hasar verir. 8 sn bekleme.',
  {
    onDodge(ctx, u) {
      if (typeof ctx?.spawnUnit !== 'function') return;
      const st = S(u, 'hayalet_klon'); if (!icd(ctx, st, 'clone', 8)) return;
      const p = posOf(u); if (!p) return;
      const s = safe(() => ctx.spawnUnit({ owner: u, summonKind: 'clone', kind: 'clone', model: u.heroDef?.model, rig: null, hp: 0.2 * P(u), atk: 0.4 * P(u), lifetime: 5, color: '#9adfff', ghost: true }, u.side, new THREE.Vector3(p.x, 0, p.z)));
      if (!s) return;
      safe(() => s.rig?.setTint?.(0x6ab8ff));
      fxc(ctx, 'burst', chest(s), { color: '#9adfff', count: 12, speed: 3, size: 0.16, life: 0.5, kind: 'star' });
      later(u, 4.9, () => {
        const c = posOf(s); if (!c) return;
        _v2.copy(c);
        fxc(ctx, 'burst', chest(s), { color: '#9adfff', count: 16, speed: 5, size: 0.15, life: 0.5, kind: 'spark' });
        for (const f of foesNear(ctx, u, _v2, 2.5).slice()) hurt(ctx, u, f, 0.5);
      }, ctx);
    },
  });

// ---------------------------------------------------------------- merge traits-b + fallbacks
function fallbackTrait(id) {
  const name = id.split('_').map((w) => (w ? w[0].toLocaleUpperCase('tr-TR') + w.slice(1) : w)).join(' ');
  return {
    id, name, color: '#c8c8ff', fallback: true,
    desc: 'Vuruşların %12 ihtimalle hedefe %40 ek hasar verir (0,5 sn bekleme).',
    hooks: {
      onHit(ctx, u, t, info) {
        if (fromTrait(info) || !alive(t) || Math.random() >= 0.12) return;
        const st = S(u, id); if (!icd(ctx, st, 'fb', 0.5)) return;
        hurt(ctx, u, t, 0.4);
      },
    },
  };
}
const B = (T2 && typeof T2.TRAITS2 === 'object' && T2.TRAITS2) || {};
const missing = [];
const merged = { ...A, ...B };
for (const id of TRAIT_IDS) {
  const t = merged[id];
  if (!t || !t.hooks || typeof t.hooks !== 'object') { merged[id] = fallbackTrait(id); missing.push(id); }
  else { if (!t.id) t.id = id; if (!t.name) t.name = id; if (!t.desc) t.desc = ''; }
}
if (missing.length && typeof console !== 'undefined') console.debug?.('[traits] fallback for missing trait ids:', missing.join(','));
export const TRAITS = merged;

// ---------------------------------------------------------------- API
export function traitInfo(id) { const t = TRAITS[id]; return t ? { id, name: t.name, desc: t.desc, color: t.color || '#ffffff' } : null; }

export function traitsOf(unit) {
  if (!unit) return [];
  const out = [];
  const push = (x) => { const id = typeof x === 'string' ? x : x?.id; if (id && TRAITS[id] && !out.includes(id)) out.push(id); };
  const lists = [unit.traits, unit.heroDef?.traits];
  for (const l of lists) if (Array.isArray(l)) l.forEach(push);
  push(unit.trait); push(unit.heroDef?.trait); push(unit.def?.trait);
  return out;
}

export function attachTraits(ctx, unit) {
  if (!unit) return [];
  const ids = traitsOf(unit);
  const ts = unit.traitState && typeof unit.traitState === 'object' ? unit.traitState : (unit.traitState = {});
  if (!Array.isArray(ts._ids)) ts._ids = [];
  ts._attached = true;
  ts._low = true;   // armed for onLowHp
  for (const id of ids) {
    if (ts._ids.includes(id)) continue;
    ts._ids.push(id);
    const t = TRAITS[id];
    if (typeof t.init === 'function') safe(() => t.init(ctx, unit));
    if (typeof t.hooks?.init === 'function') safe(() => t.hooks.init(ctx, unit));
  }
  return ts._ids.slice();
}

export function detachTraits(ctx, unit) {
  const ts = unit?.traitState; if (!ts) return;
  for (const k in ts) {
    const st = ts[k];
    if (st && typeof st === 'object' && st.meshes) {
      safe(() => { st.meshes.parent?.remove(st.meshes); st.mat?.dispose?.(); });
      st.meshes = null;
    }
    if (st && typeof st === 'object' && st.aura) { const s = st.aura; st.aura = null; safe(() => (typeof s === 'function' ? s() : s.stop?.())); }
  }
  for (const id of ts._ids || []) { const d = TRAITS[id]?.hooks?.dispose || TRAITS[id]?.dispose; if (typeof d === 'function') safe(() => d(ctx, unit)); }
  if (ts._q) ts._q.length = 0;
  if (ts._dots) ts._dots.length = 0;
}

let depth = 0;
function runHook(ctx, unit, ids, hook, a, b, c) {
  for (let i = 0; i < ids.length; i++) {
    const f = TRAITS[ids[i]]?.hooks?.[hook];
    if (typeof f !== 'function') continue;
    try { f(ctx, unit, a, b, c); } catch (e) { if (warned++ < 8) console.warn('[traits]', ids[i], hook, e); }
  }
}

export function fireTrait(ctx, unit, hook, ...args) {
  if (!unit || !hook) return;
  let ts = unit.traitState;
  if (!ts || !ts._attached) {
    if (!(unit.trait || unit.traits || unit.heroDef?.trait || unit.heroDef?.traits || unit.def?.trait)) return;
    attachTraits(ctx, unit); ts = unit.traitState;
  }
  const ids = ts._ids;
  if (!ids || !ids.length) return;
  if (depth > 2) return;               // trait damage → onKill → trait … never recurse deeply
  const a0 = args[0], a1 = args[1], a2 = args[2];
  if ((hook === 'onHit' || hook === 'onCrit') && fromTrait(a1) && depth > 0) return;
  depth++;
  try {
    if (hook === 'tick') {
      if (!alive(unit)) return;
      const dt = fin(a0, 0);
      // delayed actions
      const q = ts._q;
      if (q && q.length) {
        const tm = now(ctx);
        for (let i = q.length - 1; i >= 0; i--) if (tm >= q[i].at) { const it = q[i]; q.splice(i, 1); safe(it.fn); }
      }
      tickDots(ctx, unit, dt);
      // low-hp detection (once per dip below 30%, re-arms above 50%)
      const r = fin(unit.hp, 1) / Math.max(1, fin(unit.maxHp, 1));
      if (ts._low && r < 0.3) { ts._low = false; runHook(ctx, unit, ids, 'onLowHp'); }
      else if (!ts._low && r > 0.5) ts._low = true;
      runHook(ctx, unit, ids, 'tick', dt);
      return;
    }
    if (hook === 'onLowHp') { if (!ts._low) return; ts._low = false; }
    runHook(ctx, unit, ids, hook, a0, a1, a2);
  } finally { depth--; }
}
