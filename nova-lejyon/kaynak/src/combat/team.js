// NOVA LEJYON v2 — team play: assists, team ultimate, synergies (agent: team)
//
// export function createTeam(ctx, opts?) → Team
//   Team = { update(dt), assist(slot 1|2) → bool, teamUlt() → bool, gauge (0-100), assistCd:[s,s], assistCdMax,
//            synergy(ids) → [Synergy], synergies (applied at start), addGauge(n), canAssist(slot), ready, active,
//            assisting, dispose() }
// export function synergyOf(heroDefs | ids) → [{ id, name, desc, bonus:{atk?,def?,crit?,hp?,spd?}, kind }]   (pure, for UI)
// export function combineBonus(list) → capped total bonus      export const SYNERGIES (catalog for UI / tests)
//
// How it plugs into battle.js (v1 + v2 conventions):
//  - ctx.team = hero units (team order), ctx.benched = the non-active ones (slot 1 = benched[0], slot 2 = benched[1]).
//    Benched units are NOT in ctx.units, have benched=true (so ctx.damage() ignores them and enemies can't target them)
//    and an invisible rig. An assisting hero stays benched=true (→ takes no damage, hp kept) but is shown, animated by
//    this module (anim.update) and casts through skills.castSkill(ctx, unit, copyOfSkill) so its own cooldowns are untouched.
//  - Gauge: +1 per 1% of the total max hp of all enemies that entered the battle (polls ctx.damageDealt, which battle.js
//    counts for hero-side damage) + kill bonuses (minion 2, elite 4, enemy hero 8, boss 10). Frozen during the team ult.
//  - Input: unless opts.input === false, update() reads ctx.controls.pressed('assist1'|'assist2'|'teamult') itself
//    (pressed() consumes, so battle.js may also read them — only one of the two will see a press).
//  - Camera: ctx.director?.shot('team_ult', {target, dur}) (also tries ctx.cam / ctx.cameraDirector); without a director
//    it toggles ctx.hud.letterbox(bool) itself.
//  - Synergy buffs are applied once (permanent base-stat changes) to every ctx.team unit on the first update().
//  - Emits core events 'teamAssist' {heroId} and 'teamUlt' {heroes:[ids]}.
import * as SkM from './skills.js';
import * as HeroM from '../data/heroes.js';
import * as FacM from '../data/factions.js';
import * as ElM from './elements.js';
import * as EvM from '../core/events.js';

// ------------------------------------------------------------------ helpers
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const noop = () => {};
const warned = new Set();
function safe(key, fn, fb) { try { return fn(); } catch (e) { if (!warned.has(key)) { warned.add(key); console.warn('[team] ' + key, e); } return fb; } }
const alive = (u) => !!u && u.alive !== false && !(u.hp <= 0) && u.state !== 'dead';
const posOf = (u) => u.pos || u.rig?.root?.position;
const distXZ = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const ASSIST_CD = 14;
const ASSIST_IN = 0.35;      // appear → cast
const ASSIST_MIN_STAY = 0.8; // after cast, minimum time on the field
const ASSIST_MAX_STAY = 3.0; // after cast, maximum (channelled skills get cut here)
const ASSIST_OUT = 0.35;     // out anim → hidden
const ULT_SCALE = 0.6;
const ULT_CAST_AT = [0.7, 1.15, 1.6];
const ULT_BURST_AT = 2.9;
const ULT_OUT_AT = 3.6;
const ULT_END_AT = 4.0;
const ULT_BURST_RADIUS = 8;
const ULT_BURST_MULT = 2.0;  // per participating hero
const KILL_BONUS = { minion: 2, elite: 4, boss: 10, hero: 8 };

// ------------------------------------------------------------------ synergy catalog
const STAT_TR = { atk: 'Saldırı', def: 'Savunma', hp: 'Can', crit: 'Kritik', spd: 'Hız' };
function bonusText(b) {
  const out = [];
  for (const k of ['atk', 'def', 'hp', 'crit', 'spd']) {
    if (!b[k]) continue;
    out.push(k === 'crit' ? `+${b[k]} ${STAT_TR[k]} şansı` : `+%${Math.round(b[k] * 100)} ${STAT_TR[k]}`);
  }
  return out.join(', ');
}
const CAPS = { atk: 0.35, def: 0.35, hp: 0.3, spd: 0.15, crit: 15 };

const ELEMENT_TR = { fire: 'Ateş', ice: 'Buz', lightning: 'Yıldırım', water: 'Su', nature: 'Doğa', void: 'Boşluk', light: 'Işık',
  shadow: 'Gölge', cosmic: 'Kozmik', tech: 'Teknoloji', sound: 'Ses', time: 'Zaman', crystal: 'Kristal', physical: 'Fiziksel',
  chaos: 'Kaos', poison: 'Zehir' };
const FX_TO_EL = { energy: 'cosmic', rope: 'physical' };

const CLASS_SYN = {
  kozmik: { name: 'Yıldız Konseyi', bonus: { atk: 0.08 }, flavor: 'Kozmik güçler birbirini besler' },
  tanrisal: { name: 'Panteon Kutsaması', bonus: { hp: 0.08, def: 0.04 }, flavor: 'Tanrısal kahramanlar birbirini korur' },
  efsanevi: { name: 'Destan Kardeşliği', bonus: { crit: 5, atk: 0.04 }, flavor: 'Efsane silah ustaları omuz omuza' },
  superguclu: { name: 'Kaba Kuvvet', bonus: { atk: 0.1 }, flavor: 'Süper güçlüler yeri göğü sarsar' },
  teknolojik: { name: 'Ağ Bağlantısı', bonus: { crit: 4, spd: 0.04 }, flavor: 'Zırhlar ve dronlar aynı ağda' },
  buyucu: { name: 'Büyü Çemberi', bonus: { atk: 0.07, crit: 3 }, flavor: 'Büyücüler ortak bir çember kurar' },
  mutant: { name: 'Gen Havuzu', bonus: { hp: 0.1 }, flavor: 'Mutant genler yenilenmeyi hızlandırır' },
  uzayli: { name: 'Kovan Zihni', bonus: { def: 0.08, hp: 0.04 }, flavor: 'Uzaylılar tek bir zihin gibi savaşır' },
  boyutlar: { name: 'Boyut Köprüsü', bonus: { spd: 0.06, crit: 3 }, flavor: 'Boyut gezginleri kestirmeleri paylaşır' },
  savasci: { name: 'Savaş Yemini', bonus: { atk: 0.05, def: 0.05 }, flavor: 'Savaşçılar aynı yemini eder' },
  destek: { name: 'Şifa Zinciri', bonus: { hp: 0.06, def: 0.06 }, flavor: 'Destekçiler birbirinin yükünü taşır' },
  hiz: { name: 'Işık Hızı', bonus: { spd: 0.08, crit: 2 }, flavor: 'Hız uzmanları birlikte daha da hızlanır' },
};
const CLASS_TR = { kozmik: 'Kozmik', tanrisal: 'Tanrısal', efsanevi: 'Efsanevi', superguclu: 'Süper Güçlü', teknolojik: 'Teknolojik',
  buyucu: 'Büyücü', mutant: 'Mutant', uzayli: 'Uzaylı', boyutlar: 'Boyutlar Arası', savasci: 'Savaşçı', destek: 'Destek', hiz: 'Hız Uzmanı' };

const ELEMENT_PAIRS = [
  ['fire', 'lightning', 'plazma', 'Plazma Fırtınası', { atk: 0.08, crit: 3 }],
  ['fire', 'ice', 'buhar', 'Buhar Dengesi', { atk: 0.05, def: 0.05 }],
  ['water', 'lightning', 'elektrosok', 'Elektroşok Ağı', { crit: 6 }],
  ['nature', 'water', 'dongu', 'Yaşam Döngüsü', { hp: 0.1 }],
  ['void', 'light', 'tutulma', 'Tutulma', { atk: 0.1 }],
  ['shadow', 'light', 'alacakaranlik', 'Alacakaranlık', { crit: 4, spd: 0.04 }],
  ['cosmic', 'void', 'karayildiz', 'Kara Yıldız', { atk: 0.09, hp: 0.03 }],
  ['tech', 'lightning', 'asiriyuk', 'Aşırı Yük', { atk: 0.06, spd: 0.04 }],
  ['sound', 'crystal', 'rezonans', 'Rezonans', { def: 0.06, crit: 3 }],
  ['time', 'cosmic', 'sonsuzluk', 'Sonsuzluk Saati', { spd: 0.06, atk: 0.04 }],
  ['fire', 'nature', 'ormanyangini', 'Orman Yangını', { atk: 0.07, crit: 2 }],
  ['poison', 'shadow', 'zehirligolge', 'Zehirli Gölge', { crit: 5, atk: 0.03 }],
  ['ice', 'water', 'derindon', 'Derin Don', { def: 0.08, hp: 0.03 }],
  ['chaos', 'void', 'kaoscekirdegi', 'Kaos Çekirdeği', { atk: 0.11 }],
  ['physical', 'crystal', 'elmasyumruk', 'Elmas Yumruk', { def: 0.05, atk: 0.05 }],
  ['tech', 'time', 'kronotek', 'Kronotek', { spd: 0.05, crit: 4 }],
  ['light', 'nature', 'gunisigi', 'Gün Işığı Bahçesi', { hp: 0.06, def: 0.04 }],
  ['sound', 'lightning', 'gokgurultusu', 'Gök Gürültüsü', { atk: 0.06, crit: 3 }],
];

const ROLE_PAIRS = [
  ['tank', 'destek', 'kale', 'Kale Duvarı', { def: 0.1, hp: 0.06 }, 'Tank öne çıkar, destek arkasını toplar'],
  ['tank', 'nisanci', 'siper', 'Siper Ateşi', { crit: 4, def: 0.04 }, 'Tank siper olur, nişancı rahat ateş eder'],
  ['savasci', 'destek', 'onsaf', 'Ön Saf Desteği', { atk: 0.06, hp: 0.04 }, 'Savaşçı saldırır, destek ayakta tutar'],
  ['buyucu', 'destek', 'mana', 'Mana Akışı', { atk: 0.06, spd: 0.03 }, 'Destek büyücünün enerjisini tazeler'],
  ['savasci', 'tank', 'kilickalkan', 'Kılıç ve Kalkan', { atk: 0.05, def: 0.05 }, 'Biri vurur, biri karşılar'],
  ['nisanci', 'buyucu', 'uzakmenzil', 'Uzak Menzil', { crit: 5 }, 'Uzaktan çapraz ateş'],
];

/** Static catalog (for UI listings / tests). Dynamic names (faction / element) contain the placeholder in brackets. */
export const SYNERGIES = [
  { id: 'fac2', kind: 'faction', name: '[Grup] Bağı', bonus: { atk: 0.06, def: 0.06 }, desc: 'Aynı gruptan 2 kahraman' },
  { id: 'fac3', kind: 'faction', name: '[Grup] Birliği', bonus: { atk: 0.12, def: 0.1, hp: 0.08 }, desc: 'Aynı gruptan 3 kahraman' },
  ...Object.entries(CLASS_SYN).flatMap(([c, s]) => [
    { id: 'cls2_' + c, kind: 'class', cls: c, name: s.name, bonus: s.bonus, desc: `2 ${CLASS_TR[c]} kahraman` },
    { id: 'cls3_' + c, kind: 'class', cls: c, name: 'Tam Kadro: ' + s.name, bonus: scaleBonus(s.bonus, 2), desc: `3 ${CLASS_TR[c]} kahraman` },
  ]),
  { id: 'el2', kind: 'element', name: 'Element Uyumu ([Element])', bonus: { atk: 0.05, crit: 2 }, desc: 'Aynı elementten 2 kahraman' },
  { id: 'el3', kind: 'element', name: 'Element Hakimiyeti ([Element])', bonus: { atk: 0.1, crit: 4 }, desc: 'Aynı elementten 3 kahraman' },
  ...ELEMENT_PAIRS.map(([a, b, id, name, bonus]) => ({ id: 'elp_' + id, kind: 'element', els: [a, b], name, bonus,
    desc: `${ELEMENT_TR[a]} + ${ELEMENT_TR[b]} kahramanları` })),
  ...ROLE_PAIRS.map(([a, b, id, name, bonus, flavor]) => ({ id: 'role_' + id, kind: 'role', roles: [a, b], name, bonus, desc: flavor })),
  { id: 'role_denge', kind: 'role', name: 'Dengeli Takım', bonus: { atk: 0.04, def: 0.04, hp: 0.04 }, desc: '3 farklı rol' },
  { id: 'role_tekyurek', kind: 'role', name: 'Tek Yürek', bonus: { atk: 0.05, spd: 0.05 }, desc: '3 kahraman da aynı rolde' },
  { id: 'atk_celik', kind: 'misc', name: 'Çelik Yumruklar', bonus: { atk: 0.05, def: 0.03 }, desc: '3 fiziksel saldırgan' },
  { id: 'atk_enerji', kind: 'misc', name: 'Enerji Rezonansı', bonus: { atk: 0.06 }, desc: '3 enerji saldırganı' },
  { id: 'atk_karma', kind: 'misc', name: 'Karma Saldırı', bonus: { crit: 3 }, desc: 'Hem fiziksel hem enerji saldırgan' },
  { id: 'rar_efsane', kind: 'misc', name: 'Efsaneler Birliği', bonus: { atk: 0.05, hp: 0.05 }, desc: 'En az 2 kahraman, hepsi Mitik ve üstü' },
  { id: 'move_filo', kind: 'misc', name: 'Gökyüzü Filosu', bonus: { spd: 0.06 }, desc: 'En az 2 uçabilen kahraman' },
];
function scaleBonus(b, k) {
  const o = {};
  for (const key in b) o[key] = key === 'crit' ? Math.round(b[key] * k) : Math.round(b[key] * k * 100) / 100;
  return o;
}
const CAT = Object.fromEntries(SYNERGIES.map(s => [s.id, s]));

// ------------------------------------------------------------------ hero info (works with v1 and v2 hero defs)
function resolveDef(x) {
  if (!x) return null;
  if (typeof x === 'string') return safe('heroDef', () => HeroM.heroDef?.(x) ?? HeroM.HERO?.[x], null) || null;
  return x.heroDef || x;
}
function elementOf(d) {
  const ELS = ElM.ELEMENTS || ELEMENT_TR;
  if (d.element && (ELS[d.element] || ELEMENT_TR[d.element])) return d.element;
  // v1 hero without element: most frequent skill fx (ult counts double)
  const cnt = {};
  for (const s of d.skills || []) {
    let e = ElM.ELEMENT_OF_FX?.[s.fx] || FX_TO_EL[s.fx] || s.fx;
    if (!ELEMENT_TR[e]) continue;
    cnt[e] = (cnt[e] || 0) + (s.ult ? 2 : 1);
  }
  let best = null, bn = 0;
  for (const k in cnt) if (cnt[k] > bn) { bn = cnt[k]; best = k; }
  return best;
}
function rarityOf(d) {
  if (Number.isFinite(d.rarity)) return d.rarity;
  return 1;
}
function elementName(e) { return ElM.ELEMENTS?.[e]?.name || ELEMENT_TR[e] || e; }
function factionName(f) { return FacM.FACTIONS?.[f]?.name || f; }

function mk(id, name, bonus, extra) {
  const base = CAT[id] || {};
  return { id, name, desc: (extra ? extra + ' — ' : (base.desc ? base.desc + ' — ' : '')) + bonusText(bonus), bonus: { ...bonus }, kind: base.kind || 'misc' };
}

/**
 * Pure: synergies of a team (array of hero defs or hero ids, 1-3). No side effects.
 * Returns [{ id, name, desc, bonus:{atk?,def?,crit?,hp?,spd?}, kind }] — atk/def/hp/spd are fractions (+0.1 = +%10), crit in points.
 */
export function synergyOf(heroDefs) {
  const defs = (Array.isArray(heroDefs) ? heroDefs : []).map(resolveDef).filter(Boolean).slice(0, 3);
  const n = defs.length;
  const out = [];
  if (n < 2) return out;
  const count = (key) => { const m = {}; for (const d of defs) { const v = key(d); if (v) m[v] = (m[v] || 0) + 1; } return m; };

  // faction
  const fac = count(d => d.faction);
  for (const f in fac) {
    if (fac[f] >= 3) out.push(mk('fac3', `${factionName(f)} Birliği`, CAT.fac3.bonus, `3 ${factionName(f)} kahramanı`));
    else if (fac[f] === 2) out.push(mk('fac2', `${factionName(f)} Bağı`, CAT.fac2.bonus, `2 ${factionName(f)} kahramanı`));
  }
  // class
  const cls = count(d => d.cls);
  for (const c in cls) {
    if (!CLASS_SYN[c]) continue;
    if (cls[c] >= 3) out.push(mk('cls3_' + c, CAT['cls3_' + c].name, CAT['cls3_' + c].bonus, `3 ${CLASS_TR[c]} kahraman. ${CLASS_SYN[c].flavor}`));
    else if (cls[c] === 2) out.push(mk('cls2_' + c, CLASS_SYN[c].name, CLASS_SYN[c].bonus, `2 ${CLASS_TR[c]} kahraman. ${CLASS_SYN[c].flavor}`));
  }
  // elements
  const els = defs.map(elementOf);
  const elc = {}; for (const e of els) if (e) elc[e] = (elc[e] || 0) + 1;
  for (const e in elc) {
    if (elc[e] >= 3) out.push(mk('el3', `Element Hakimiyeti (${elementName(e)})`, CAT.el3.bonus, `3 ${elementName(e)} kahramanı`));
    else if (elc[e] === 2) out.push(mk('el2', `Element Uyumu (${elementName(e)})`, CAT.el2.bonus, `2 ${elementName(e)} kahramanı`));
  }
  for (const [a, b, id, name, bonus] of ELEMENT_PAIRS) {
    if (elc[a] && elc[b]) out.push(mk('elp_' + id, name, bonus, `${elementName(a)} + ${elementName(b)}`));
  }
  // roles
  const roles = count(d => d.role);
  for (const [a, b, id, name, bonus, flavor] of ROLE_PAIRS) if (roles[a] && roles[b]) out.push(mk('role_' + id, name, bonus, flavor));
  const roleKinds = Object.keys(roles).length;
  if (n === 3 && roleKinds === 3) out.push(mk('role_denge', CAT.role_denge.name, CAT.role_denge.bonus));
  if (n === 3 && roleKinds === 1) out.push(mk('role_tekyurek', CAT.role_tekyurek.name, CAT.role_tekyurek.bonus));
  // attack type
  const at = count(d => d.attackType);
  if (n === 3 && at.fiziksel === 3) out.push(mk('atk_celik', CAT.atk_celik.name, CAT.atk_celik.bonus));
  else if (n === 3 && at.enerji === 3) out.push(mk('atk_enerji', CAT.atk_enerji.name, CAT.atk_enerji.bonus));
  else if (at.fiziksel && at.enerji && !at.mix) out.push(mk('atk_karma', CAT.atk_karma.name, CAT.atk_karma.bonus));
  // rarity / movement
  if (defs.every(d => rarityOf(d) >= 5)) out.push(mk('rar_efsane', CAT.rar_efsane.name, CAT.rar_efsane.bonus));
  if (defs.filter(d => d.move?.fly).length >= 2) out.push(mk('move_filo', CAT.move_filo.name, CAT.move_filo.bonus));
  return out;
}

/** Sum of a synergy list's bonuses, each stat capped (atk/def ≤ +35%, hp ≤ +30%, spd ≤ +15%, crit ≤ +15). */
export function combineBonus(list) {
  const t = { atk: 0, def: 0, hp: 0, crit: 0, spd: 0 };
  for (const s of list || []) for (const k in t) t[k] += fin(s?.bonus?.[k]);
  for (const k in t) t[k] = Math.round(clamp(t[k], 0, CAPS[k]) * 1000) / 1000;
  return t;
}

/** Applies a combined bonus permanently to a battle unit (base stats; hp & maxHp scaled). Idempotent per unit. */
export function applyBonus(u, b) {
  if (!u || u._synergyApplied || !b) return false;
  u._synergyApplied = true;
  const tgt = u.base && typeof u.base === 'object' ? u.base : u;
  if (b.atk) tgt.atk = fin(tgt.atk) * (1 + b.atk);
  if (b.def) tgt.def = fin(tgt.def) * (1 + b.def);
  if (b.spd) tgt.spd = fin(tgt.spd) * (1 + b.spd);
  if (b.crit) tgt.crit = fin(tgt.crit) + b.crit;
  if (b.hp) { const k = 1 + b.hp; u.maxHp = Math.round(fin(u.maxHp) * k); u.hp = Math.min(u.maxHp, Math.round(fin(u.hp) * k)); }
  return true;
}

// ------------------------------------------------------------------ team controller
export function createTeam(ctx, opts = {}) {
  ctx = ctx || {};
  const readInput = opts.input !== false;
  let clock = 0;
  let gauge = 0;
  let disposed = false;
  let applied = false;
  let lastDealt = fin(ctx.damageDealt);
  let enemyTotal = 0;
  const seen = new Set();       // enemy uids already counted
  const tracked = [];           // enemy units watched for kills
  const cds = new Map();        // hero unit → assist cooldown (s)
  const assistCd = [0, 0];
  const assists = [];           // running assist sequences
  let ult = null;               // running team ult sequence
  const appliedList = [];
  let pendingToast = null, cdDt = 0;
  const tickCd = (c, u) => { if (c > 0) cds.set(u, Math.max(0, c - cdDt)); };

  const now = () => (Number.isFinite(ctx.time) ? ctx.time : clock);
  const fx = () => ctx.fx || null;
  const fxc = (name, ...a) => { const f = fx(); if (f && typeof f[name] === 'function') safe('fx.' + name, () => f[name](...a)); };
  const sfx = (name, o) => { const a = ctx.audio; if (a && typeof a.play === 'function') safe('audio.play', () => a.play(name, o)); };
  const heroSfx = (u, ev) => { const a = ctx.audio; if (a && typeof a.hero === 'function') safe('audio.hero', () => a.hero(u, ev)); };
  const colorOf = (u) => u.fxColor || u.color || u.heroDef?.model?.colors?.glow || '#66e0ff';
  const nameOf = (u) => u.def?.name || u.heroDef?.name || u.id || '';
  const director = () => [ctx.director, ctx.cam, ctx.cameraDirector, ctx.camDirector].find(d => d && typeof d.shot === 'function') || null;

  function face(u, a) { if (!Number.isFinite(a)) return; u.facing = a; if (u.rig?.root) u.rig.root.rotation.y = a; }
  function faceToward(u, p) { const q = posOf(u); if (q && p) face(u, Math.atan2(p.x - q.x, p.z - q.z)); }
  function placeAt(u, x, z) {
    const r = fin(ctx.arena?.bounds?.radius, 0);
    if (r > 2) { const d = Math.hypot(x, z), m = r - (u.radius || 0.5); if (d > m) { x *= m / d; z *= m / d; } }
    const p = posOf(u); if (p) { p.x = x; p.z = z; p.y = 0; }
    const rp = u.rig?.root?.position; if (rp && rp !== p) { rp.x = x; rp.z = z; rp.y = 0; }
    u._prevX = x; u._prevZ = z;
  }
  function clipName(u, list) {
    const names = u.anim?.clips;
    if (Array.isArray(names)) { for (const n of list) if (names.includes(n)) return n; return list[list.length - 1]; }
    return list[0];
  }
  function play(u, list, o) { if (u.anim?.play) safe('anim.play', () => u.anim.play(clipName(u, list), o)); }
  const inUnits = (u) => Array.isArray(ctx.units) && ctx.units.includes(u);
  function show(rec) {
    const root = rec.u.rig?.root; if (!root) return;
    if (!root.parent && ctx.scene?.add) { ctx.scene.add(root); rec.added = true; }
    root.visible = true; rec.u.hidden = false;
  }
  function hide(rec) {
    const u = rec.u, root = u.rig?.root;
    if (!root || !u.benched || inUnits(u)) return; // became the active hero meanwhile → leave it alone
    root.visible = false;
    if (rec.added && root.parent && ctx.scene?.remove) ctx.scene.remove(root);
    rec.added = false;
    u.state = alive(u) ? 'idle' : 'dead';
  }
  function targetFor(p, range = 18) {
    const t = p?.target;
    if (t && alive(t) && !t.benched && !t.hidden && t.side !== p.side && distXZ(posOf(t), posOf(p)) <= range) return t;
    let n = safe('nearest', () => ctx.nearest?.(p, range), null);
    if (n && (!alive(n) || n.side === p.side)) n = null;
    if (!n && Array.isArray(ctx.units)) {
      let bd = range;
      for (const u of ctx.units) { if (u.side === p.side || !alive(u) || u.benched || u.hidden) continue; const d = distXZ(posOf(u), posOf(p)); if (d <= bd) { bd = d; n = u; } }
    }
    return n || null;
  }
  function heroFirstSkill(u) {
    const s = u.skillDefs || u.heroDef?.skills || u.def?.skills || [];
    return s.find(k => k && !k.ult) || null;
  }
  function heroUlt(u) {
    const s = u.skillDefs || u.heroDef?.skills || u.def?.skills || [];
    return s[3]?.ult ? s[3] : (s.find(k => k && k.ult) || s[s.length - 1] || null);
  }
  /** cast a COPY of skill so the hero's own cooldown bookkeeping is untouched; falls back to a basic hit */
  function castCopy(u, sk, powerMul = 1) {
    if (!sk) { if (ctx._basicHit && u.combo?.length) return safe('basicHit', () => ctx._basicHit(u, u.combo[u.combo.length - 1], u.combo.length - 1), false); return false; }
    const copy = { ...sk, power: fin(sk.power, sk.ult ? 6 : 2.5) * powerMul };
    let ok = false;
    if (typeof SkM.castSkill === 'function') ok = safe('castSkill', () => SkM.castSkill(ctx, u, copy) !== false, false);
    if (!ok) { // minimal fallback: hit enemies in front
      const foes = safe('inRadius', () => ctx.inRadius?.(posOf(u), 5, u.side === 'hero' ? 'enemy' : 'hero'), null) || [];
      for (const e of foes) if (e.side !== u.side) safe('damage', () => ctx.damage?.(u, e, copy.power * 0.5, { kind: 'skill', knock: 2 }));
      ok = foes.length > 0;
    }
    return ok;
  }

  // ---------- synergy ----------
  function applySynergies() {
    if (applied) return;
    const team = Array.isArray(ctx.team) ? ctx.team : [];
    if (!team.length) return;
    applied = true;
    const list = synergyOf(team.map(u => u.heroDef || u.def || u.id));
    appliedList.length = 0; appliedList.push(...list);
    const b = combineBonus(list);
    if (list.length) for (const u of team) applyBonus(u, b);
    ctx.synergies = appliedList;
    if (list.length) pendingToast = 'Sinerji: ' + list.slice(0, 3).map(s => s.name).join(' · ') + (list.length > 3 ? ` +${list.length - 3}` : '');
  }

  // ---------- gauge ----------
  function trackEnemies() {
    const us = ctx.units; if (!Array.isArray(us)) return;
    for (let i = 0; i < us.length; i++) {
      const u = us[i];
      if (u.side === 'hero' || u.kind === 'summon' || !u.alive || seen.has(u.uid ?? u)) continue;
      seen.add(u.uid ?? u); tracked.push(u); enemyTotal += Math.max(1, fin(u.maxHp, 1));
    }
  }
  function updateGauge() {
    const dealt = fin(ctx.damageDealt);
    const delta = dealt - lastDealt; lastDealt = dealt;
    for (let i = tracked.length - 1; i >= 0; i--) {
      const u = tracked[i];
      if (alive(u)) continue;
      tracked.splice(i, 1);
      if (!ult && !u._removeNow) gauge += KILL_BONUS[u.kind] ?? KILL_BONUS.minion;
    }
    if (!ult && delta > 0 && enemyTotal > 0) gauge += (delta / enemyTotal) * 100;
    gauge = clamp(gauge, 0, 100);
  }

  // ---------- assists ----------
  function benchAt(slot) { const b = ctx.benched; return Array.isArray(b) ? b[(slot | 0) - 1] || null : null; }
  function refreshCd() { assistCd[0] = cds.get(benchAt(1)) || 0; assistCd[1] = cds.get(benchAt(2)) || 0; }
  function canAssist(slot) {
    if (disposed || ctx.ended || ult) return false;
    const u = benchAt(slot), p = ctx.player;
    if (!u || !alive(u) || !p || !alive(p) || p === u) return false;
    if ((cds.get(u) || 0) > 0) return false;
    if (assists.some(a => a.u === u)) return false;
    return !!targetFor(p);
  }
  function assist(slot) {
    if (!canAssist(slot)) return false;
    const u = benchAt(slot), p = ctx.player, pp = posOf(p);
    const target = targetFor(p);
    const side = slot === 1 ? 1 : -1, f = fin(p.facing);
    // stand beside & slightly behind the player
    const rx = Math.cos(f) * side, rz = -Math.sin(f) * side;
    placeAt(u, pp.x + rx * 1.8 - Math.sin(f) * 0.6, pp.z + rz * 1.8 - Math.cos(f) * 0.6);
    faceToward(u, posOf(target));
    u.target = target;
    const rec = { u, slot, t0: clock, castAt: clock + ASSIST_IN, cast: false, outAt: Infinity, hideAt: Infinity, added: false, done: false };
    show(rec);
    u.state = 'skill';
    u.invulnUntil = Math.max(fin(u.invulnUntil), now() + ASSIST_IN + ASSIST_MAX_STAY + ASSIST_OUT + 0.2);
    play(u, ['assist_in', 'switch_in', 'intro']);
    const c = colorOf(u), at = posOf(u).clone ? posOf(u).clone() : { ...posOf(u) };
    fxc('pillar', at, { color: c, height: 5, radius: 0.8, life: 0.45 });
    fxc('ring', at.clone ? at.clone().setY(0.05) : at, { color: c, radius: 2, life: 0.45, thickness: 0.25 });
    fxc('burst', at.clone ? at.clone().setY(1) : at, { color: c, count: 20, speed: 4, size: 0.2, life: 0.45, kind: 'star' });
    sfx('switch', { vol: 0.7, pitch: 1.15 });
    heroSfx(u, 'switch');
    safe('hud.toast', () => ctx.hud?.toast?.('Destek: ' + nameOf(u)));
    cds.set(u, ASSIST_CD);
    refreshCd();
    assists.push(rec);
    safe('emit', () => EvM.emit?.('teamAssist', { heroId: u.id, slot }));
    return true;
  }
  function updateAssist(rec, dt) {
    const u = rec.u;
    const takenOver = !u.benched || inUnits(u); // player switched to this hero mid-assist
    if (!takenOver && !inUnits(u)) { safe('anim', () => { u.anim?.setMove?.(0); u.anim?.update?.(dt); }); }
    if (takenOver || !alive(u) || ctx.ended) { if (!takenOver) hide(rec); rec.done = true; return; }
    if (!rec.cast && clock >= rec.castAt) {
      rec.cast = true;
      const t = u.target && alive(u.target) ? u.target : targetFor(ctx.player || u);
      if (t) { u.target = t; faceToward(u, posOf(t)); }
      castCopy(u, heroFirstSkill(u), 1);
      heroSfx(u, 'skill');
      rec.outAt = clock + ASSIST_MIN_STAY;
    }
    if (rec.cast && rec.hideAt === Infinity) {
      const busyLeft = fin(u.busyUntil) - now();
      const stayed = clock - rec.castAt;
      if (clock >= rec.outAt && (busyLeft <= 0 || stayed >= ASSIST_MAX_STAY)) {
        play(u, ['assist_out', 'dodge', 'idle']);
        const c = colorOf(u), p = posOf(u);
        fxc('burst', p.clone ? p.clone().setY(1) : p, { color: c, count: 16, speed: 3, size: 0.2, life: 0.4, kind: 'smoke' });
        rec.hideAt = clock + ASSIST_OUT;
      }
    }
    if (clock >= rec.hideAt) {
      const p = posOf(u), c = colorOf(u);
      fxc('ring', p.clone ? p.clone().setY(0.05) : p, { color: c, radius: 1.4, life: 0.35, thickness: 0.2 });
      hide(rec); rec.done = true;
    }
  }

  // ---------- team ult ----------
  function teamUltReady() {
    if (disposed || ctx.ended || ult || gauge < 100) return false;
    const p = ctx.player;
    return !!(p && alive(p) && targetFor(p, 22));
  }
  function camShot(dur, target, targets) {
    const d = director();
    if (d) { safe('director.shot', () => { const r = d.shot('team_ult', { target, targets, dur }); if (r && typeof r.catch === 'function') r.catch(noop); }); return false; }
    safe('hud.letterbox', () => ctx.hud?.letterbox?.(true));
    return true;
  }
  function teamUlt() {
    if (!teamUltReady()) return false;
    const p = ctx.player, pp = posOf(p);
    const target = targetFor(p, 22);
    gauge = 0;
    // finish running assists first (their heroes join the formation)
    const carried = new Map();
    for (const a of assists) { a.done = true; if (a.added) carried.set(a.u, true); }
    assists.length = 0;
    const members = [{ u: p, managed: false, added: false, castAt: ULT_CAST_AT[2], cast: false }];
    const bench = (Array.isArray(ctx.benched) ? ctx.benched : []).filter(alive).slice(0, 2);
    const f = fin(p.facing);
    bench.forEach((u, i) => {
      const side = i === 0 ? 1 : -1;
      const rx = Math.cos(f) * side, rz = -Math.sin(f) * side;
      placeAt(u, pp.x + rx * 2.2 - Math.sin(f) * 0.9, pp.z + rz * 2.2 - Math.cos(f) * 0.9);
      const rec = { u, managed: true, added: !!carried.get(u), castAt: ULT_CAST_AT[i], cast: false };
      show(rec);
      u.state = 'skill';
      members.unshift(rec);
    });
    if (target) for (const m of members) { faceToward(m.u, posOf(target)); m.u.target = target; }
    const n0 = now();
    for (const m of members) {
      m.u.invulnUntil = Math.max(fin(m.u.invulnUntil), n0 + ULT_END_AT);
      play(m.u, ['team_pose', 'victory', 'intro']);
      const c = colorOf(m.u), mp = posOf(m.u);
      fxc('pillar', mp.clone ? mp.clone() : mp, { color: c, height: 8, radius: 1.1, life: 0.7 });
    }
    p.busyUntil = Math.max(fin(p.busyUntil), n0 + ULT_BURST_AT + 0.3);
    p.state = 'skill';
    // enemies near the fight are slowed for the cinematic
    if (Array.isArray(ctx.units)) for (const e of ctx.units) if (e.side !== p.side && alive(e) && !e.benched) safe('slow', () => ctx.slow?.(e, 0.35, ULT_BURST_AT));
    const letterboxed = camShot(ULT_END_AT + 1, target || p, members.map(m => m.u));
    fxc('flash', '#ffffff', 0.35);
    sfx('team_ult'); sfx('ult', { vol: 0.9 });
    safe('hud.bigText', () => ctx.hud?.bigText?.('TAKIM ULTİSİ', members.map(m => nameOf(m.u)).join(' · ')));
    for (const m of members) heroSfx(m.u, 'ult');
    ult = { t0: clock, members, target, burst: false, out: false, letterboxed };
    safe('emit', () => EvM.emit?.('teamUlt', { heroes: members.map(m => m.u.id) }));
    return true;
  }
  function burstCenter(u) {
    const t = ult.target;
    if (t && alive(t) && !t.benched) return posOf(t);
    const p = posOf(u), f = fin(u.facing);
    return { x: p.x + Math.sin(f) * 4, y: 0, z: p.z + Math.cos(f) * 4 };
  }
  function finalBurst() {
    const ms = ult.members.filter(m => alive(m.u));
    if (!ms.length) return;
    const p = ctx.player && alive(ctx.player) ? ctx.player : ms[0].u;
    const c0 = burstCenter(p);
    const center = posOf(p).clone ? posOf(p).clone().set(c0.x, 0, c0.z) : { x: c0.x, y: 0, z: c0.z };
    ms.forEach((m, i) => {
      const c = colorOf(m.u);
      const at = center.clone ? center.clone().setY(1 + i * 0.4) : center;
      fxc('explosion', at, { color: c, radius: 6 + i * 1.2 });
      fxc('ring', center.clone ? center.clone().setY(0.06 + i * 0.02) : center, { color: c, radius: ULT_BURST_RADIUS + i, life: 0.8, thickness: 0.6 });
      fxc('pillar', center.clone ? center.clone() : center, { color: c, height: 14, radius: 1.6 + i * 0.6, life: 0.9 });
    });
    fxc('burst', center.clone ? center.clone().setY(1.5) : center, { color: '#ffffff', count: 60, speed: 9, size: 0.3, life: 0.8, kind: 'star' });
    fxc('flash', colorOf(p), 0.6);
    fxc('text', center.clone ? center.clone().setY(3.2) : center, 'BİRLEŞİK GÜÇ!', '#ffd23a');
    safe('shake', () => ctx.shake?.(0.9));
    safe('slowmo', () => ctx.slowmo?.(0.25, 0.9));
    sfx('explosion', { vol: 1 });
    const foes = [];
    if (Array.isArray(ctx.units)) for (const e of ctx.units) {
      if (e.side === p.side || !alive(e) || e.benched || e.hidden || e.untargetable) continue;
      if (distXZ(posOf(e), center) <= ULT_BURST_RADIUS + (e.radius || 0.5)) foes.push(e);
    }
    for (const m of ms) for (const e of foes) if (alive(e)) safe('damage', () => ctx.damage?.(m.u, e, ULT_BURST_MULT, { kind: 'skill', knock: 5, fx: 'energy', noHitstop: true }));
    safe('hitstop', () => ctx.hitstop?.(90));
  }
  function endUlt() {
    if (!ult) return;
    for (const m of ult.members) if (m.managed) hide(m);
    if (ult.letterboxed) safe('hud.letterbox', () => ctx.hud?.letterbox?.(false));
    ult = null;
  }
  function updateUlt(dt) {
    const t = clock - ult.t0;
    for (const m of ult.members) if (m.managed && m.u.benched && !inUnits(m.u)) safe('anim', () => { m.u.anim?.setMove?.(0); m.u.anim?.update?.(dt); });
    if (ctx.ended || !ctx.player || !alive(ctx.player)) { endUlt(); return; }
    for (const m of ult.members) {
      if (m.cast || t < m.castAt) continue;
      m.cast = true;
      const u = m.u;
      if (!alive(u)) continue;
      if (u.benched && !m.managed) continue; // original player was switched out mid-sequence
      if (ult.target && alive(ult.target)) { u.target = ult.target; faceToward(u, posOf(ult.target)); }
      castCopy(u, heroUlt(u), ULT_SCALE);
      if (u === ctx.player) u.busyUntil = Math.max(fin(u.busyUntil), now() + (ULT_BURST_AT - t) + 0.3);
    }
    if (!ult.burst && t >= ULT_BURST_AT) { ult.burst = true; finalBurst(); }
    if (!ult.out && t >= ULT_OUT_AT) {
      ult.out = true;
      for (const m of ult.members) if (m.managed) {
        play(m.u, ['assist_out', 'dodge', 'idle']);
        const mp = posOf(m.u);
        fxc('burst', mp.clone ? mp.clone().setY(1) : mp, { color: colorOf(m.u), count: 18, speed: 3, size: 0.2, life: 0.4, kind: 'smoke' });
      }
    }
    if (t >= ULT_END_AT) endUlt();
  }

  // ---------- frame ----------
  function update(dt) {
    if (disposed) return;
    dt = fin(dt); if (dt < 0) dt = 0;
    clock += dt;
    if (!applied) applySynergies();
    trackEnemies();
    updateGauge();
    // cooldowns (per hero; exposed per slot)
    cdDt = dt; cds.forEach(tickCd);
    refreshCd();
    if (pendingToast && ctx.hud?.toast) { const t = pendingToast; pendingToast = null; safe('hud.toast', () => ctx.hud.toast(t)); }
    if (readInput && ctx.controls && typeof ctx.controls.pressed === 'function' && !ctx.ended) {
      const c = ctx.controls;
      if (safe('controls', () => c.pressed('teamult'), false)) teamUlt();
      if (safe('controls', () => c.pressed('assist1'), false)) assist(1);
      if (safe('controls', () => c.pressed('assist2'), false)) assist(2);
    }
    for (let i = assists.length - 1; i >= 0; i--) { const a = assists[i]; updateAssist(a, dt); if (a.done) assists.splice(i, 1); }
    if (ult) updateUlt(dt);
  }

  function dispose() {
    if (disposed) return;
    for (const a of assists) hide(a);
    assists.length = 0;
    if (ult) endUlt();
    disposed = true;
  }

  const team = {
    update, assist, teamUlt, canAssist, dispose,
    synergy: (ids) => synergyOf(ids),
    addGauge(n) { if (!ult) gauge = clamp(gauge + fin(n), 0, 100); return gauge; },
    assistCd, assistCdMax: ASSIST_CD,
    get gauge() { return gauge; },
    set gauge(v) { gauge = clamp(fin(v), 0, 100); },
    get ready() { return gauge >= 100 && !ult; },
    get active() { return !!ult; },
    get assisting() { return assists.length; },
    get synergies() { return appliedList; },
  };
  ctx.teamCtl = ctx.teamCtl || team;
  return team;
}
