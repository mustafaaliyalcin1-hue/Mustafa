// NOVA LEJYON — meta progression: currencies, hero unlock/level/star/tier/skills, gear, costumes,
// energy, daily rollover, login calendar, daily missions, chests. Pure logic (no DOM), node-testable.
// Owned by agent "economy" (v1) / "economy-v2". Always use getS(): save.js reassigns S on load()/reset().
//
// v2 (CONTRACT_V2 §10) adds, keeping every v1 export/behavior:
//   rarity 1-6 (HERO_RARITY_NAMES/COLORS), 2033-hero support (cached id list/index, lazy save entries),
//   talents: talentPoints(id) (free points), talentInfo(id), learnTalent(id,node), canLearnTalent, resetTalents(id) (gold),
//            talentBonus(id), talentSpecials(id), learnedTalents(id) — tree/effects come from ./talents.js
//   mastery: mastery(id) → {lv,xp,next,...}, masteryTrack(id), addMasteryXp(id,xp) (auto on 'battleEnd' for the team), emits 'masteryUp'
//   costumes: costumeUnlockState(heroId,cid) → {owned,can,reason,cost,path}, unlockCostume(heroId,cid,opts), grantCostume, buyCostume (v1)
//   summon: summon(1|10, 'crystals'|'cagri_bileti', {banner, rng}) → [{heroId,shards,rarity,isNew}], summonCost, summonOdds,
//           summonBanners, weeklyFeatured, pityInfo · shardSources(heroId) → [Turkish strings]
//   grant(): also {costume:{hero,tier|id}}, {unlockHero:id}, {unlockHeroOfClass:cls, rank}, {title}, {cagri_bileti}, {etkinlik_jetonu}
//   titles: ownedTitles(), activeTitle(), setTitle(t) · currency(id) · recommendedPower(enemyLevel) · heroOfClassRank(cls, rank)
//   migrate() v1→v2 save upgrade (also runs automatically on the 'loaded' event; idempotent, never drops data)
import { getS, saveSoon, reset as resetSave } from '../core/save.js';
import { on, emit } from '../core/events.js';
import { clamp, randi, dayKey, uid, hashStr } from '../core/util.js';
import { HERO } from '../data/heroes.js';
import { ROSTER, STARTER_HEROES } from '../data/roster.js';
import * as E from '../data/economy.js';
import * as TL from './talents.js';

export const ITEMS = E.ITEMS;
export const GEAR_DEFS = E.GEAR_DEFS;
export const GEAR_SLOTS = E.GEAR_SLOTS;
export const SLOT_NAMES = E.SLOT_NAMES;
export const RARITY_NAMES = E.RARITY_NAMES;
export const RARITY_COLORS = E.RARITY_COLORS;
export const MISSIONS = E.MISSIONS;
export const ENERGY_MAX = E.ENERGY_MAX;
export const ENERGY_REGEN_MS = E.ENERGY_REGEN_MS;
export const STAR_MAX = E.STAR_MAX;
export const TIER_MAX = E.TIER_MAX;
export const LEVEL_MAX = E.LEVEL_MAX;
export const SKILL_MAX = E.SKILL_MAX;
// v2
export const HERO_RARITY_NAMES = E.HERO_RARITY_NAMES;
export const HERO_RARITY_COLORS = E.HERO_RARITY_COLORS;
export const SUMMON_ODDS = E.SUMMON_ODDS;
export const SUMMON_PITY = E.SUMMON_PITY;
export const SUMMON_COST = E.SUMMON_COST;
export const MASTERY_MAX = E.MASTERY_MAX;
export const CLASS_CHEST_IDS = E.CLASS_CHEST_IDS;
export const classChestId = (cls) => E.classChestId(cls);

// ------------------------------------------------------------------ hero table (injectable for tests)
let heroTable = null;
let idCache = null, idCacheSrc = null, idIndex = null;
const derived = new Map();   // cached per-table derived lists (rarity buckets, class lists, …)
/** Tests: replace the hero definition table ({id: heroDef}). Pass null to go back to data/heroes.js. */
export function __setHeroTable(table) { heroTable = table; idCache = null; idCacheSrc = null; idIndex = null; derived.clear(); treeCache.clear(); }
const H = () => { if (heroTable) return heroTable; try { return HERO || {}; } catch { return {}; } }; // HERO may be in TDZ during a circular load
const defOf = (id) => H()[id] || null;
/** All hero ids in registry order (cached; 2033 entries — don't mutate). */
export function allHeroIds() {
  const t = H();
  if (idCache && idCacheSrc === t && (idCache.length || !Object.keys(t).length)) return idCache;
  idCacheSrc = t; idCache = Object.keys(t); idIndex = null; derived.clear();
  return idCache;
}
function heroIndex(id) {
  const ids = allHeroIds();
  if (!idIndex) { idIndex = new Map(); ids.forEach((x, i) => idIndex.set(x, i)); }
  return idIndex.get(id) ?? 1e9;
}
/** Memoized per hero-table derived data (rebuilt when the table changes). */
function memo(key, fn) { allHeroIds(); if (!derived.has(key)) derived.set(key, fn()); return derived.get(key); }
export function rarityOf(id) {
  const d = defOf(id); if (d?.rarity) return d.rarity;
  const c = d?.shardCost ?? ROSTER.find(r => r.id === id)?.shardCost ?? 50;
  return c >= 85 ? 5 : c >= 60 ? 4 : c >= 45 ? 3 : 2;
}
/** Stars a hero gets when unlocked (generated heroes use the 1-6 rarity table). */
export function unlockStars(id) { return (defOf(id)?.gen ? E.GEN_UNLOCK_STARS : E.UNLOCK_STARS)[rarityOf(id)] || 1; }
export function heroRarityName(id) { return E.HERO_RARITY_NAMES[rarityOf(id)] || ''; }
const heroName = (id) => defOf(id)?.name || ROSTER.find(x => x.id === id)?.name || id;

// ------------------------------------------------------------------ errors (Turkish reason of last failed action)
let lastErr = '';
/** Turkish reason why the last action returned false (for toasts). */
export function lastError() { return lastErr; }
const fail = (msg) => { lastErr = msg; return false; };

// ------------------------------------------------------------------ hero save entries
const emptyGear = () => ({ weapon: null, armor: null, ring: null, emblem: null });
/** Returns the HeroSave entry for id, creating/repairing it if needed. */
export function ensureHero(id) {
  const S = getS();
  S.heroes ||= {};
  let h = S.heroes[id];
  if (!h) h = S.heroes[id] = { unlocked: false, shards: 0, level: 1, xp: 0, stars: 1, tier: 1, skills: [1, 1, 1, 1], costume: 'base', costumes: ['base'], gear: emptyGear() };
  // repair partial / old saves
  if (typeof h.unlocked !== 'boolean') h.unlocked = !!h.unlocked;
  h.shards = Math.max(0, h.shards | 0); h.level = clamp(h.level | 0 || 1, 1, E.LEVEL_MAX); h.xp = Math.max(0, h.xp | 0);
  h.stars = clamp(h.stars | 0 || 1, 1, E.STAR_MAX); h.tier = clamp(h.tier | 0 || 1, 1, E.TIER_MAX);
  if (!Array.isArray(h.skills) || h.skills.length !== 4) h.skills = [1, 1, 1, 1].map((v, i) => (h.skills?.[i] | 0) || v);
  if (!Array.isArray(h.costumes)) h.costumes = ['base'];
  if (!h.costumes.includes('base')) h.costumes.unshift('base');
  if (!h.costume || !h.costumes.includes(h.costume)) h.costume = 'base';
  h.gear = Object.assign(emptyGear(), h.gear || {});
  // v2 fields
  if (!Array.isArray(h.talents)) h.talents = [];
  if (!h.mastery || typeof h.mastery !== 'object') h.mastery = { xp: 0, lv: 0 };
  h.mastery.xp = Math.max(0, h.mastery.xp | 0); h.mastery.lv = clamp(h.mastery.lv | 0, 0, E.MASTERY_MAX);
  return h;
}
const peek = (id) => getS().heroes?.[id] || null;
export function isUnlocked(id) { return !!peek(id)?.unlocked; }
/** Unlocked heroes in registry order. Scans only the save entries (not all 2033 heroes). */
export function unlockedHeroes() {
  const hs = getS().heroes || {};
  const out = [];
  for (const id in hs) if (hs[id]?.unlocked && defOf(id)) out.push(id);
  return out.sort((a, b) => heroIndex(a) - heroIndex(b));
}
export function lockedHeroes() { return allHeroIds().filter(id => !isUnlocked(id)); }
/** Number of unlocked heroes (cheap). */
export function unlockedCount() { const hs = getS().heroes || {}; let n = 0; for (const id in hs) if (hs[id]?.unlocked && defOf(id)) n++; return n; }
function changed(id) { emit('heroChanged', { id }); saveSoon(); }
function inv() { const S = getS(); S.inventory ||= { items: {}, gear: [] }; S.inventory.items ||= {}; S.inventory.gear ||= []; return S.inventory; }

// ------------------------------------------------------------------ new game
/** Fresh save with starter heroes, currencies and items. Returns the new state. */
export function newGame() {
  resetSave();
  const S = getS();
  S.gold = E.START.gold; S.crystals = E.START.crystals; S.energy = E.START.energy; S.energyAt = Date.now();
  inv();
  for (const [k, n] of Object.entries(E.START.items)) S.inventory.items[k] = n;
  for (const gid of E.START.gear) S.inventory.gear.push(makeGear(gid));
  for (const id of STARTER_HEROES) {
    const h = ensureHero(id);
    h.unlocked = true; h.stars = E.START.starterStars[id] || 1;
  }
  for (const [id, n] of Object.entries(E.START.shards)) ensureHero(id).shards = n;
  S.team = STARTER_HEROES.slice(0, 3);
  // starter gear on the first starter
  const [w, a] = S.inventory.gear;
  if (S.team[0]) { if (w) equip(S.team[0], 'weapon', w.uid, true); if (a) equip(S.team[0], 'armor', a.uid, true); }
  S.daily = { day: '', streak: 0, loginClaimed: false, missions: {} };
  S.ecoV = ECONOMY_SAVE_VERSION;   // a new game is already v2 (no v1→v2 welcome gift)
  migrate(S);
  saveSoon();
  emit('currency'); emit('inventory'); emit('newGame');
  return S;
}

// ------------------------------------------------------------------ stats
// costume/passive crit may be given as points (5) or fraction (0.05)
const critPts = (v) => (v && Math.abs(v) < 1 ? v * 100 : v || 0);
const DEF_BASE = { hp: 1200, atk: 120, def: 60, crit: 10, spd: 6 };

/**
 * Stats of a hero. overrides: { level, stars, tier, costume, gear:false, skills:[..], mastery:lv, talents:false|[nodeIds] }.
 * Locked / unknown heroes fall back to level 1, unlock stars, tier 1, no gear, no talents/mastery.
 * Returns { hp, atk, def, crit, spd, power, level, stars, tier, skillMult:[4], mastery, talents (learned count) }.
 * v2 layers (owned heroes): mastery +1 %/lv hp/atk/def, gear lines scale with level, talents via talents.js applyTalents.
 */
export function heroStats(id, overrides = {}) {
  const d = defOf(id);
  const h = peek(id);
  const owned = !!h?.unlocked;
  const level = clamp(overrides.level ?? (owned ? h.level : 1), 1, E.LEVEL_MAX);
  const stars = clamp(overrides.stars ?? (owned ? h.stars : unlockStars(id)), 1, E.STAR_MAX);
  const tier = clamp(overrides.tier ?? (owned ? h.tier : 1), 1, E.TIER_MAX);
  const costumeId = overrides.costume ?? (owned ? h.costume : 'base');
  const useGear = overrides.gear !== false && owned;
  const skills = overrides.skills ?? (owned ? h.skills : [1, 1, 1, 1]);
  const mLv = clamp(overrides.mastery ?? (owned ? masteryLevelOf(h) : 0), 0, E.MASTERY_MAX);
  const learned = overrides.talents === false ? [] : Array.isArray(overrides.talents) ? overrides.talents : (owned && Array.isArray(h.talents) ? h.talents : []);
  const b = Object.assign({}, DEF_BASE, d?.base || {});
  const scale = (1 + E.SCALE.level * (level - 1)) * (1 + E.SCALE.star * (stars - 1)) * (1 + E.SCALE.tier * (tier - 1));
  const passive = d?.passive?.stat || {};
  // 'base' never has a bonus: skip the lookup so lazy (generated) costume lists aren't built for 2000 heroes when sorting by power
  const cos = (costumeId && costumeId !== 'base' && d?.costumes?.find?.(c => c.id === costumeId)?.bonus) || {};
  const mPct = E.MASTERY_STAT_PER_LV * mLv;
  const pct = (k) => 1 + (passive[k] || 0) + (cos[k] || 0) + (k === 'spd' ? 0 : mPct);
  const g = useGear ? gearBonus(id, level) : { atk: 0, hp: 0, def: 0, crit: 0 };
  let hp = Math.round(b.hp * scale * pct('hp') + g.hp);
  let atk = Math.round(b.atk * scale * pct('atk') + g.atk);
  let def = Math.round(b.def * scale * pct('def') + g.def);
  let crit = Math.round(Math.min(E.SCALE.critCap, b.crit + E.SCALE.critPerStar * (stars - 1) + critPts(passive.crit) + critPts(cos.crit) + g.crit) * 10) / 10;
  let spd = Math.round(Math.min(E.SCALE.spdCap, b.spd * pct('spd')) * 100) / 100;
  let skillMult = [0, 1, 2, 3].map(i => 1 + E.SKILL_MULT_PER_LV * ((skills[i] || 1) - 1));
  let talentPow = 0, elementPower = 1, traitPower = 1;
  if (learned.length) {
    const t = applyTalentStats(id, { hp, atk, def, crit, spd, skillMult: skillMult.slice() }, learned);
    hp = Math.round(t.hp); atk = Math.round(t.atk); def = Math.round(t.def);
    crit = Math.round(Math.min(E.SCALE.critCap, t.crit) * 10) / 10; spd = Math.round(Math.min(E.SCALE.spdCap, t.spd) * 100) / 100;
    if (Array.isArray(t.skillMult) && t.skillMult.length === 4 && t.skillMult.every(Number.isFinite)) skillMult = t.skillMult;
    talentPow = t.extraPower || 0;
    if (Number.isFinite(t.elementPower)) elementPower = t.elementPower;
    if (Number.isFinite(t.traitPower)) traitPower = t.traitPower;
  }
  const skillLv = [0, 1, 2, 3].reduce((s, i) => s + ((skills[i] || 1) - 1), 0);
  const W = E.POWER_W;
  const power = Math.round(hp * W.hp + atk * W.atk + def * W.def + crit * W.crit + spd * W.spd + skillLv * W.skill + talentPow);
  return { hp, atk, def, crit, spd, power, level, stars, tier, skillMult, mastery: mLv, talents: learned.length, elementPower, traitPower };
}
/** Stats at an explicit level/stars/tier, no gear, base costume (arena AI heroes, previews). */
export function heroStatsAt(id, level = 1, stars = 1, tier = 1) {
  return heroStats(id, { level, stars, tier, gear: false, costume: 'base', skills: [1, 1, 1, 1].map(() => clamp(E.skillCapAt(level) - 1, 1, E.SKILL_MAX)) });
}
export function power(id) { return heroStats(id).power; }
export function teamPower(ids) { return (ids || getS().team || []).filter(Boolean).reduce((s, id) => s + power(id), 0); }
/** Damage multiplier for skill idx (0..3) from its level. */
export function skillMult(id, idx) {
  const h = peek(id); const lv = h?.skills?.[idx] || 1;
  const base = 1 + E.SKILL_MULT_PER_LV * (lv - 1);
  if (!h?.unlocked || !h.talents?.length) return base;
  const m = heroStats(id).skillMult?.[idx];
  return Number.isFinite(m) && m > 0 ? m : base;
}

// ------------------------------------------------------------------ costs: afford / spend / grant
// cost = { gold?, crystals?, energy?, items?:{id:n}, shards?:{heroId:n} }
// top-level v2 currency keys in a cost ({ cagri_bileti: 1 }) are treated as items
function costNorm(cost) {
  if (!cost || !ITEM_CURRENCIES.some(k => cost[k])) return cost;
  const c = { ...cost, items: { ...(cost.items || {}) } };
  for (const k of ITEM_CURRENCIES) if (cost[k]) { c.items[k] = (c.items[k] || 0) + cost[k]; delete c[k]; }
  return c;
}
export function canAfford(cost) {
  cost = costNorm(cost);
  if (!cost) return true;
  const S = getS();
  if ((cost.gold || 0) > (S.gold || 0)) return false;
  if ((cost.crystals || 0) > (S.crystals || 0)) return false;
  if ((cost.energy || 0) > energyNow()) return false;
  for (const [k, n] of Object.entries(cost.items || {})) if ((inv().items[k] || 0) < n) return false;
  for (const [k, n] of Object.entries(cost.shards || {})) if ((peek(k)?.shards || 0) < n) return false;
  return true;
}
/** Turkish description of what's missing for a cost, or '' if affordable. */
export function missingText(cost) {
  cost = costNorm(cost);
  if (!cost) return '';
  const S = getS(); const out = [];
  if ((cost.gold || 0) > (S.gold || 0)) out.push(`${(cost.gold - (S.gold || 0)).toLocaleString('tr-TR')} altın`);
  if ((cost.crystals || 0) > (S.crystals || 0)) out.push(`${cost.crystals - (S.crystals || 0)} kristal`);
  if ((cost.energy || 0) > energyNow()) out.push(`${cost.energy - energyNow()} enerji`);
  for (const [k, n] of Object.entries(cost.items || {})) { const have = inv().items[k] || 0; if (have < n) out.push(`${n - have} ${E.ITEMS[k]?.name || k}`); }
  for (const [k, n] of Object.entries(cost.shards || {})) { const have = peek(k)?.shards || 0; if (have < n) out.push(`${n - have} ${defOf(k)?.name || k} parçası`); }
  return out.length ? 'Eksik: ' + out.join(', ') : '';
}
export function spend(cost) {
  cost = costNorm(cost);
  if (!cost) return true;
  if (!canAfford(cost)) return fail(missingText(cost) || 'Yetersiz kaynak');
  const S = getS();
  S.gold -= cost.gold || 0; S.crystals -= cost.crystals || 0;
  if (cost.energy) useEnergy(cost.energy, true);
  for (const [k, n] of Object.entries(cost.items || {})) { inv().items[k] -= n; if (inv().items[k] <= 0) delete inv().items[k]; }
  for (const [k, n] of Object.entries(cost.shards || {})) { ensureHero(k).shards -= n; emit('heroChanged', { id: k }); }
  emit('currency'); if (cost.items) emit('inventory');
  saveSoon();
  return true;
}
/**
 * Give rewards. rewards = { gold?, crystals?, energy?, shards?:{heroId:n}, items?:{itemId:n}, gear?:[gearId], xp? }
 * xp goes to every hero of the current team. Shards accumulate for locked heroes (UI unlocks) and
 * for unlocked heroes they're the star-up pool. Returns the normalized rewards
 * (plus gearUids:[uid] of created gear and levelUps:{heroId:levels} from xp).
 */
export function grant(rewards) {
  const S = getS();
  const r = normalize(rewards);
  if (r.gold) S.gold = (S.gold || 0) + r.gold;
  if (r.crystals) S.crystals = (S.crystals || 0) + r.crystals;
  if (r.energy) { energyNow(); S.energy = Math.min(E.ENERGY_CAP_HARD, S.energy + r.energy); }
  if (r.items) for (const [k, n] of Object.entries(r.items)) inv().items[k] = (inv().items[k] || 0) + n;
  if (r.shards) for (const [k, n] of Object.entries(r.shards)) { ensureHero(k).shards += n; emit('heroChanged', { id: k }); }
  if (r.gear) { r.gearUids = r.gear.map(gid => { const g = makeGear(gid); inv().gear.push(g); return g.uid; }); }
  if (r.xp) {
    r.levelUps = {};
    for (const id of (S.team || []).filter(isUnlocked)) { const n = addHeroXp(id, r.xp); if (n) r.levelUps[id] = n; }
  }
  // v2 reward kinds
  if (r.costume) {
    r.costumesGranted = [];
    for (const c of r.costume) {
      const cid = c.id || costumeByTier(c.hero, c.tier)?.id;
      if (cid && !ownsCostume(c.hero, cid) && grantCostume(c.hero, cid, 'reward')) r.costumesGranted.push({ hero: c.hero, id: cid });
    }
  }
  if (r.unlockHero) {
    r.unlocked = []; r.converted = {};
    for (const id of r.unlockHero) {
      if (giveHero(id)) r.unlocked.push(id);
      else { const n = E.SUMMON_DUP_SHARDS[rarityOf(id)] * 2 || 20; ensureHero(id).shards += n; r.converted[id] = n; emit('heroChanged', { id }); }
    }
  }
  if (r.title) for (const t of r.title) addTitle(t);
  if (r.gold || r.crystals || r.energy) emit('currency');
  if (r.items || r.gear) emit('inventory');
  saveSoon();
  return r;
}
/** v2 currency keys accepted at the top level of a rewards/cost object; stored as inventory items. */
const ITEM_CURRENCIES = ['cagri_bileti', 'etkinlik_jetonu'];
/**
 * Clean a rewards object: drop zero/invalid entries, ints only.
 * v2 keys: costume:{hero,tier|id}|[…] → costume:[{hero,tier?,id?}], unlockHero:id|[ids] → [ids],
 * unlockHeroOfClass:cls (+ rank) → resolved into unlockHero, title:'…'|[…] → [titles], cagri_bileti/etkinlik_jetonu → items.
 */
export function normalize(rw) {
  const r = {};
  if (!rw) return r;
  for (const k of ['gold', 'crystals', 'energy', 'xp']) { const v = Math.floor(rw[k] || 0); if (v > 0) r[k] = v; }
  let curItems = null;
  for (const k of ITEM_CURRENCIES) { const v = Math.floor(rw[k] || 0); if (v > 0) (curItems ||= {})[k] = v; }
  if (curItems) rw = { ...rw, items: mergeCounts(rw.items, curItems) };
  for (const k of ['shards', 'items']) {
    if (!rw[k]) continue;
    const o = {};
    for (const [id, n] of Object.entries(rw[k])) {
      const v = Math.floor(n || 0);
      if (v <= 0) continue;
      if (k === 'items' && !E.ITEMS[id]) { console.warn('[progression] unknown item', id); continue; }
      if (k === 'shards' && !defOf(id) && !ROSTER.some(x => x.id === id)) { console.warn('[progression] unknown hero', id); continue; }
      o[id] = (o[id] || 0) + v;
    }
    if (Object.keys(o).length) r[k] = o;
  }
  if (Array.isArray(rw.gear)) { const g = rw.gear.filter(id => E.GEAR_DEFS[id]); if (g.length) r.gear = g; }
  // v2
  if (rw.costume) {
    const list = (Array.isArray(rw.costume) ? rw.costume : [rw.costume])
      .filter(c => c && defOf(c.hero) && (c.id ? findCostume(c.hero, c.id) : costumeByTier(c.hero, c.tier)))
      .map(c => (c.id ? { hero: c.hero, id: c.id } : { hero: c.hero, tier: c.tier }));
    if (list.length) r.costume = list;
  }
  const uh = [];
  if (rw.unlockHero) for (const id of (Array.isArray(rw.unlockHero) ? rw.unlockHero : [rw.unlockHero])) if (defOf(id)) uh.push(id);
  if (rw.unlockHeroOfClass) { const id = heroOfClassRank(rw.unlockHeroOfClass, rw.rank ?? 1); if (id) uh.push(id); }
  if (uh.length) r.unlockHero = [...new Set(uh)];
  if (rw.title) { const t = (Array.isArray(rw.title) ? rw.title : [rw.title]).map(x => String(x || '').trim()).filter(Boolean); if (t.length) r.title = t; }
  return r;
}
function mergeCounts(a, b) { const o = { ...(a || {}) }; for (const [k, n] of Object.entries(b || {})) o[k] = (o[k] || 0) + n; return o; }
/** Merge several rewards objects into one (for result screens). */
export function mergeRewards(...list) {
  const out = {};
  for (const rw of list) {
    if (!rw) continue;
    for (const k of ['gold', 'crystals', 'energy', 'xp']) if (rw[k]) out[k] = (out[k] || 0) + rw[k];
    for (const k of ['shards', 'items']) if (rw[k]) { out[k] ||= {}; for (const [id, n] of Object.entries(rw[k])) out[k][id] = (out[k][id] || 0) + n; }
    if (rw.gear) out.gear = [...(out.gear || []), ...rw.gear];
    for (const k of ITEM_CURRENCIES) if (rw[k]) { out.items ||= {}; out.items[k] = (out.items[k] || 0) + rw[k]; }
    for (const k of ['costume', 'unlockHero', 'title']) if (rw[k]) out[k] = [...(out[k] || []), ...(Array.isArray(rw[k]) ? rw[k] : [rw[k]])];
    if (rw.unlockHeroOfClass) { const id = heroOfClassRank(rw.unlockHeroOfClass, rw.rank ?? 1); if (id) out.unlockHero = [...(out.unlockHero || []), id]; }
  }
  return out;
}
/** Display list for a rewards object: [{ kind, id?, icon, name, amount, color }] (Turkish names). */
export function describeRewards(rw) {
  const r = normalize(rw); const out = [];
  if (r.gold) out.push({ kind: 'gold', icon: '🪙', name: 'Altın', amount: r.gold, color: '#fbbf24' });
  if (r.crystals) out.push({ kind: 'crystals', icon: '💎', name: 'Kristal', amount: r.crystals, color: '#67e8f9' });
  if (r.energy) out.push({ kind: 'energy', icon: '⚡', name: 'Enerji', amount: r.energy, color: '#34d399' });
  if (r.xp) out.push({ kind: 'xp', icon: '⭐', name: 'Deneyim', amount: r.xp, color: '#a3e635' });
  for (const [id, n] of Object.entries(r.shards || {})) out.push({ kind: 'shards', id, icon: '🧩', name: `${defOf(id)?.name || ROSTER.find(x => x.id === id)?.name || id} Parçası`, amount: n, color: '#c084fc' });
  for (const [id, n] of Object.entries(r.items || {})) out.push({ kind: 'items', id, icon: E.ITEMS[id].icon, name: E.ITEMS[id].name, amount: n, color: E.ITEMS[id].color });
  for (const id of r.gear || []) { const g = E.GEAR_DEFS[id]; out.push({ kind: 'gear', id, icon: g.icon, name: g.name, amount: 1, color: g.color }); }
  for (const id of r.unlockHero || []) out.push({ kind: 'hero', id, icon: '🦸', name: `Yeni Kahraman: ${heroName(id)}`, amount: 1, color: E.HERO_RARITY_COLORS[rarityOf(id)] || '#fbbf24' });
  for (const c of r.costume || []) {
    const cd = c.id ? findCostume(c.hero, c.id) : costumeByTier(c.hero, c.tier);
    out.push({ kind: 'costume', id: cd?.id, hero: c.hero, icon: '👘', name: `${heroName(c.hero)} — ${cd?.name || 'Kostüm'}`, amount: 1, color: '#f472b6' });
  }
  for (const t of r.title || []) out.push({ kind: 'title', id: t, icon: '🏷️', name: `Unvan: ${t}`, amount: 1, color: '#fde68a' });
  return out;
}
export function itemCount(itemId) { return inv().items[itemId] || 0; }

// ------------------------------------------------------------------ shards / unlock
/** Locked: unlock cost (roster shardCost). Unlocked: shards for the next star (0 at max stars). */
export function shardsNeeded(id) {
  const h = peek(id);
  if (!h?.unlocked) return defOf(id)?.shardCost ?? ROSTER.find(r => r.id === id)?.shardCost ?? 50;
  return h.stars >= E.STAR_MAX ? 0 : E.STAR_COSTS[h.stars + 1].shards;
}
export function shardsOf(id) { return peek(id)?.shards || 0; }
export function addShards(id, n) { const h = ensureHero(id); h.shards = Math.max(0, h.shards + Math.floor(n)); changed(id); return h.shards; }
export function canUnlock(id) { const h = peek(id); return !!h && !h.unlocked && !!defOf(id) && h.shards >= shardsNeeded(id); }
export function unlock(id) {
  if (!defOf(id)) return fail('Kahraman bulunamadı');
  const h = ensureHero(id);
  if (h.unlocked) return fail('Kahraman zaten açık');
  const need = shardsNeeded(id);
  if (h.shards < need) return fail(`${need - h.shards} parça daha gerekli`);
  h.shards -= need; h.unlocked = true; h.stars = Math.max(h.stars || 1, unlockStars(id));
  const S = getS(); S.team ||= [];
  if (S.team.length < 3 && !S.team.includes(id)) S.team.push(id);
  emit('heroUnlocked', { id }); changed(id);
  return true;
}

// ------------------------------------------------------------------ levels & xp
export function maxLevel(id) { return E.TIER_LEVEL_CAP[peek(id)?.tier || 1]; }
export function xpToNext(id) { return E.xpToNextAt(peek(id)?.level || 1); }
/** Cost for `times` level-ups from the current level (stops at cap). */
export function levelUpCost(id, times = 1) {
  const h = peek(id); const lv = h?.level || 1; const cap = maxLevel(id);
  const cost = { gold: 0, items: { bio_cip: 0 } };
  for (let l = lv; l < Math.min(cap, lv + times); l++) { const c = E.levelCostAt(l); cost.gold += c.gold; cost.items.bio_cip += c.items.bio_cip; }
  return cost;
}
function gainLevels(id, n, from) {
  const h = ensureHero(id);
  emit('levelUp', { id, level: h.level, from, levels: n });
  changed(id);
}
/** Pay gold + Biyo-Çip to level up `times` times (as many as affordable). True if at least one level gained. */
export function levelUp(id, times = 1) {
  const h = peek(id);
  if (!h?.unlocked) return fail('Kahraman kilitli');
  const cap = maxLevel(id);
  if (h.level >= cap) return fail(h.tier < E.TIER_MAX && h.level < E.LEVEL_MAX ? `Seviye sınırı ${cap}. Tier yükselt!` : 'Maksimum seviye');
  const from = h.level; let n = 0;
  while (n < times && h.level < cap) {
    const c = E.levelCostAt(h.level);
    if (!canAfford(c)) break;
    spendQuiet(c); h.level++; n++;
  }
  if (!n) return fail(missingText(E.levelCostAt(h.level)) || 'Yetersiz kaynak');
  h.xp = 0;
  emit('currency'); emit('inventory');
  gainLevels(id, n, from);
  return true;
}
function spendQuiet(c) {
  const S = getS();
  S.gold -= c.gold || 0; S.crystals -= c.crystals || 0;
  for (const [k, n] of Object.entries(c.items || {})) { inv().items[k] -= n; if (inv().items[k] <= 0) delete inv().items[k]; }
}
/** Give battle XP to a hero; auto levels up (free) until the tier cap. Returns levels gained. */
export function addHeroXp(id, xp) {
  const h = peek(id); if (!h?.unlocked || xp <= 0) return 0;
  const cap = maxLevel(id); const from = h.level; let n = 0;
  if (h.level >= cap) { h.xp = 0; return 0; }
  h.xp += Math.floor(xp);
  while (h.level < cap && h.xp >= E.xpToNextAt(h.level)) { h.xp -= E.xpToNextAt(h.level); h.level++; n++; }
  if (h.level >= cap) h.xp = 0;
  if (n) gainLevels(id, n, from); else changed(id);
  return n;
}

// ------------------------------------------------------------------ stars
/** { shards:{id:n}, gold } for the next star, or null at max. */
export function starUpCost(id) {
  const h = peek(id); const s = h?.stars || 1;
  if (s >= E.STAR_MAX) return null;
  const c = E.STAR_COSTS[s + 1];
  return { gold: c.gold, shards: { [id]: c.shards } };
}
export function starUp(id) {
  const h = peek(id);
  if (!h?.unlocked) return fail('Kahraman kilitli');
  const c = starUpCost(id);
  if (!c) return fail('Maksimum yıldız');
  if (!spend(c)) return false;
  h.stars++;
  emit('starUp', { id, stars: h.stars });
  changed(id);
  return true;
}

// ------------------------------------------------------------------ tiers
/** { level (required), gold, items } for the next tier, or null at max. */
export function tierUpCost(id) {
  const t = peek(id)?.tier || 1;
  if (t >= E.TIER_MAX) return null;
  const c = E.TIER_COSTS[t + 1];
  return { level: c.level, gold: c.gold, items: { ...c.items } };
}
export function tierUp(id) {
  const h = peek(id);
  if (!h?.unlocked) return fail('Kahraman kilitli');
  const c = tierUpCost(id);
  if (!c) return fail('Maksimum Tier');
  if (h.level < c.level) return fail(`Tier-${h.tier + 1} için seviye ${c.level} gerekli`);
  if (!spend({ gold: c.gold, items: c.items })) return false;
  h.tier++;
  emit('tierUp', { id, tier: h.tier });
  changed(id);
  return true;
}

// ------------------------------------------------------------------ skills
export function skillMaxLevel(id) { return E.skillCapAt(peek(id)?.level || 1); }
/** Cost to raise skill idx (0..2 skills, 3 = ultimate) by one, or null at max. */
export function skillUpCost(id, idx) {
  const lv = peek(id)?.skills?.[idx] || 1;
  if (lv >= E.SKILL_MAX) return null;
  return E.skillCostAt(lv, idx === 3);
}
export function skillUp(id, idx) {
  const h = peek(id);
  if (!h?.unlocked) return fail('Kahraman kilitli');
  if (!(idx >= 0 && idx <= 3)) return fail('Geçersiz yetenek');
  const c = skillUpCost(id, idx);
  if (!c) return fail('Yetenek maksimum seviyede');
  const cap = skillMaxLevel(id);
  if (h.skills[idx] >= cap) return fail(`Kahraman seviyesini yükselt (yetenek sınırı ${cap})`);
  if (!spend(c)) return false;
  h.skills[idx]++;
  emit('skillUp', { id, idx, level: h.skills[idx] });
  changed(id);
  return true;
}

// ------------------------------------------------------------------ gear
function makeGear(gid) { return { uid: 'g' + uid(), id: gid, lvl: 0 }; }
export function gearByUid(u) { return inv().gear.find(g => g.uid === u) || null; }
/** Stats of a gear instance (base × (1 + 12%/lvl)). */
export function gearStats(u) {
  const g = typeof u === 'object' ? u : gearByUid(u);
  const d = g && E.GEAR_DEFS[g.id];
  if (!d) return {};
  const m = 1 + E.GEAR_UPGRADE_PER_LVL * (g.lvl || 0);
  const out = {};
  for (const [k, v] of Object.entries(d.stats)) out[k] = Math.round(v * m * 10) / 10;
  return out;
}
/** v2: multiplier applied to a hero's gear hp/atk/def lines (gear grows with its wearer's level). */
export function gearScaleFor(heroIdOrLevel) {
  const lv = typeof heroIdOrLevel === 'number' ? heroIdOrLevel : (peek(heroIdOrLevel)?.level || 1);
  return 1 + E.GEAR_HERO_LEVEL_SCALE * (clamp(lv, 1, E.LEVEL_MAX) - 1);
}
function gearBonus(id, level) {
  const h = peek(id); const t = { atk: 0, hp: 0, def: 0, crit: 0 };
  if (!h) return t;
  const m = gearScaleFor(level ?? h.level ?? 1);
  for (const slot of E.GEAR_SLOTS) {
    const u = h.gear?.[slot]; if (!u) continue;
    for (const [k, v] of Object.entries(gearStats(u))) if (k in t) t[k] += k === 'crit' ? v : v * m;
  }
  t.atk = Math.round(t.atk); t.hp = Math.round(t.hp); t.def = Math.round(t.def);
  return t;
}
/** heroId that has this gear equipped, or null. */
export function gearOwner(u) {
  const hs = getS().heroes || {};
  for (const [id, h] of Object.entries(hs)) for (const s of E.GEAR_SLOTS) if (h.gear?.[s] === u) return id;
  return null;
}
/** { weapon, armor, ring, emblem } → { uid, id, lvl, def, stats } | null */
export function gearOf(heroId) {
  const h = peek(heroId); const out = {};
  for (const s of E.GEAR_SLOTS) {
    const g = h?.gear?.[s] ? gearByUid(h.gear[s]) : null;
    out[s] = g ? { ...g, def: E.GEAR_DEFS[g.id], stats: gearStats(g) } : null;
  }
  return out;
}
/** Inventory gear list with defs, optionally filtered by slot: [{uid,id,lvl,def,stats,owner}] */
export function gearList(slot) {
  return inv().gear.filter(g => E.GEAR_DEFS[g.id] && (!slot || E.GEAR_DEFS[g.id].slot === slot))
    .map(g => ({ ...g, def: E.GEAR_DEFS[g.id], stats: gearStats(g), owner: gearOwner(g.uid) }))
    .sort((a, b) => b.def.rarity - a.def.rarity || b.lvl - a.lvl);
}
export function equip(heroId, slot, u, quiet) {
  const h = peek(heroId);
  if (!h?.unlocked) return fail('Kahraman kilitli');
  const g = gearByUid(u);
  if (!g) return fail('Ekipman bulunamadı');
  const d = E.GEAR_DEFS[g.id];
  slot ||= d.slot;
  if (d.slot !== slot) return fail(`Bu ekipman ${E.SLOT_NAMES[d.slot]} yuvasına takılır`);
  const prev = gearOwner(u);
  if (prev) { getS().heroes[prev].gear[slot] = null; if (prev !== heroId && !quiet) emit('heroChanged', { id: prev }); }
  h.gear[slot] = u;
  if (!quiet) { emit('inventory'); changed(heroId); }
  return true;
}
export function unequip(heroId, slot) {
  const h = peek(heroId);
  if (!h?.gear?.[slot]) return fail('Bu yuva boş');
  h.gear[slot] = null;
  emit('inventory'); changed(heroId);
  return true;
}
/** Cost for the next +1 of a gear piece, or null at +10. */
export function gearUpgradeCost(u) {
  const g = gearByUid(u); const d = g && E.GEAR_DEFS[g.id];
  if (!d || g.lvl >= E.GEAR_MAX_LVL) return null;
  return E.gearUpgradeCostAt(g.lvl, d.rarity);
}
export function upgradeGear(u) {
  const g = gearByUid(u);
  if (!g) return fail('Ekipman bulunamadı');
  const c = gearUpgradeCost(u);
  if (!c) return fail(`Ekipman zaten +${E.GEAR_MAX_LVL}`);
  if (!spend(c)) return false;
  g.lvl++;
  emit('inventory');
  const o = gearOwner(u); if (o) emit('heroChanged', { id: o });
  saveSoon();
  return true;
}
/** Break a gear piece into Kristal Tozu + gold. Unequips it first. Returns rewards or null. */
export function salvageGear(u) {
  const i = inv().gear.findIndex(g => g.uid === u);
  if (i < 0) { fail('Ekipman bulunamadı'); return null; }
  const g = inv().gear[i]; const d = E.GEAR_DEFS[g.id];
  const o = gearOwner(u); if (o) { const slot = E.GEAR_SLOTS.find(s => getS().heroes[o].gear[s] === u); getS().heroes[o].gear[slot] = null; emit('heroChanged', { id: o }); }
  inv().gear.splice(i, 1);
  return grant(d ? E.gearSalvageAt(g.lvl, d.rarity) : {});
}
/** Random gear id. bias 0..1 pushes toward higher rarity; min/max clamp rarity. */
export function rollGear(bias = 0, min = 1, max = 5, rng = Math.random) {
  const w = [];
  max = Math.min(max, E.GEAR_RARITY_MAX || 5); min = clamp(min, 1, max);
  for (let r = min; r <= max; r++) w.push([r, E.GEAR_DROP_WEIGHTS[r] * Math.pow(1 + 4 * bias, r - 1)]);
  const r = weighted(w, rng);
  const slot = E.GEAR_SLOTS[Math.floor(rng() * E.GEAR_SLOTS.length)];
  return Object.values(E.GEAR_DEFS).find(d => d.slot === slot && d.rarity === r).id;
}
function weighted(pairs, rng = Math.random) {
  const tot = pairs.reduce((s, p) => s + p[1], 0); let x = rng() * tot;
  for (const [v, w] of pairs) { x -= w; if (x <= 0) return v; }
  return pairs[pairs.length - 1][0];
}

// ------------------------------------------------------------------ costumes
export function costumesOf(heroId) { return defOf(heroId)?.costumes || [{ id: 'base', name: 'Klasik', price: { crystals: 0 } }]; }
export function ownsCostume(heroId, cid) { return cid === 'base' || !!peek(heroId)?.costumes?.includes(cid); }
const findCostume = (heroId, cid) => defOf(heroId)?.costumes?.find?.(x => x.id === cid) || null;
/** Costume of a hero by tier id ('gizli', 'etkinlik', …) — first match; null if none. */
export function costumeByTier(heroId, tier) { return defOf(heroId)?.costumes?.find?.(c => c.tier === tier) || null; }
/**
 * How a costume is unlocked: 'crystals' (sold for crystals/gold) | 'event' | 'mastery' | 'achievement' | 'quest' | 'free'.
 * Only costumes with unlock.crystals or buyable:true (or v1 costumes without any unlock info) are SOLD; etkinlik/gizli
 * costumes carry price 0 and are never sold for crystals.
 */
export function costumePath(c) {
  if (!c) return null;
  if (c.id === 'base') return 'free';
  const u = c.unlock;
  if (u?.event) return 'event';
  if (u?.mastery != null) return 'mastery';
  if (u?.achievement) return 'achievement';
  if (u?.quest) return 'quest';
  if (u?.crystals > 0 || u?.gold > 0 || c.buyable === true) return 'crystals';
  if (!u && c.buyable !== false && ((c.price?.crystals || 0) > 0 || (c.price?.gold || 0) > 0)) return 'crystals'; // v1 data
  return u || c.buyable === false ? 'locked' : 'free';
}
function crystalPrice(c) {
  const cr = c.unlock?.crystals > 0 ? c.unlock.crystals : (c.price?.crystals || 0);
  const gold = c.unlock?.gold > 0 ? c.unlock.gold : (c.price?.gold || 0);
  const out = {}; if (cr > 0) out.crystals = cr; if (gold > 0) out.gold = gold;
  return out;
}
function questCleared(mid) {
  const S = getS();
  return !!(S.story2?.cleared?.[mid] || S.story?.cleared?.[mid] || S.quests?.done?.[mid] || S.story2?.quests?.[mid]);
}
/**
 * Unlock state of a costume: { owned, can, reason (Turkish, '' when can), cost (cost object or null), path, hint }.
 * can = the player can unlock it right now through unlockCostume(heroId, cid).
 */
export function costumeUnlockState(heroId, cid, opts = {}) {
  const c = findCostume(heroId, cid);
  if (!c) return { owned: false, can: false, reason: 'Kostüm bulunamadı', cost: null, path: null, hint: '' };
  const path = costumePath(c);
  const hint = c.unlock?.hint || c.hint || '';
  if (ownsCostume(heroId, cid)) return { owned: true, can: false, reason: 'Bu kostüme sahipsin', cost: null, path, hint };
  const unlocked = isUnlocked(heroId);
  const res = (can, reason, cost = null) => ({ owned: false, can: !!can && unlocked, reason: unlocked ? (can ? '' : reason) : 'Önce kahramanı aç', cost, path, hint });
  switch (path) {
    case 'free': return res(true, '', {});
    case 'crystals': { const cost = crystalPrice(c); return res(canAfford(cost), missingText(cost) || 'Yetersiz kristal', cost); }
    case 'event': {
      const cost = { items: { etkinlik_jetonu: c.unlock.tokens || E.EVENT_COSTUME_TOKENS } };
      const active = opts.eventActive === true || (opts.eventId && opts.eventId === c.unlock.event);
      if (!active) return res(false, 'Özel etkinlik kostümü: etkinlik sırasında Etkinlik Mağazası\'ndan Etkinlik Jetonu ile alınır', cost);
      return res(canAfford(cost), missingText(cost) || 'Yetersiz Etkinlik Jetonu', cost);
    }
    case 'mastery': {
      const need = c.unlock.mastery | 0, lv = masteryLevelOf(peek(heroId));
      return res(lv >= need, `Ustalık ${need} gerekli (şu an ${lv}). Bu kahramanla savaşarak ustalık kazan.`, {});
    }
    case 'quest': {
      const ok = questCleared(c.unlock.quest);
      return res(ok, `Gizli kostüm: "${c.unlock.questName || c.unlock.quest}" görevini tamamla${hint ? ' — ' + hint : ''}`, {});
    }
    case 'achievement':
      return res(false, `Gizli kostüm: bir başarımın ödülüdür${hint ? ' — ' + hint : ''}. Başarımlar ekranından ödülü al.`, {});
    default: return res(false, 'Bu kostüm şu an açılamaz', null);
  }
}
/** Add a costume to a hero's wardrobe without paying (rewards). Works for locked heroes too (kept for when they unlock). */
export function grantCostume(heroId, cid, source = 'reward') {
  const c = findCostume(heroId, cid);
  if (!c) return fail('Kostüm bulunamadı');
  const h = ensureHero(heroId);
  if (h.costumes.includes(cid)) return fail('Bu kostüme zaten sahipsin');
  h.costumes.push(cid);
  emit('costumeUnlocked', { id: heroId, costume: cid, tier: c.tier, source });
  changed(heroId);
  return true;
}
/** Unlock a costume through its unlock path (pays crystals / tokens where needed). opts: { eventId, eventActive } for event-shop use. */
export function unlockCostume(heroId, cid, opts = {}) {
  const st = costumeUnlockState(heroId, cid, opts);
  if (st.owned) return fail('Bu kostüme zaten sahipsin');
  if (!st.can) return fail(st.reason || 'Kostüm açılamaz');
  if (st.cost && Object.keys(st.cost).length && !spend(st.cost)) return false;
  const h = ensureHero(heroId);
  h.costumes.push(cid);
  if (st.path === 'crystals') emit('costumeBought', { id: heroId, costume: cid });
  emit('costumeUnlocked', { id: heroId, costume: cid, tier: findCostume(heroId, cid)?.tier, source: st.path });
  changed(heroId);
  return true;
}
/** v1: buy a costume with crystals. v2: only costumes that are actually sold (unlock.crystals / buyable / v1 price). */
export function buyCostume(heroId, cid) {
  const c = findCostume(heroId, cid);
  if (!c) return fail('Kostüm bulunamadı');
  const h = ensureHero(heroId);
  if (!h.unlocked) return fail('Önce kahramanı aç');
  if (h.costumes.includes(cid)) return fail('Bu kostüme zaten sahipsin');
  const path = costumePath(c);
  if (path !== 'crystals' && path !== 'free') return fail(costumeUnlockState(heroId, cid).reason || 'Bu kostüm satın alınamaz');
  return unlockCostume(heroId, cid);
}
export function setCostume(heroId, cid) {
  const h = peek(heroId);
  if (!h?.unlocked) return fail('Kahraman kilitli');
  if (!h.costumes.includes(cid)) return fail('Bu kostüme sahip değilsin');
  h.costume = cid;
  emit('costumeChanged', { id: heroId, costume: cid });
  changed(heroId);
  return true;
}

// ------------------------------------------------------------------ team
export function setTeam(ids) {
  const t = [...new Set((ids || []).filter(isUnlocked))].slice(0, 3);
  if (!t.length) return fail('Takımda en az bir kahraman olmalı');
  getS().team = t; emit('team', t); saveSoon();
  return true;
}

// ------------------------------------------------------------------ energy
/** Current energy after regen (+1 / 3 min up to 120; overflow from drinks is kept). */
export function energyNow(now = Date.now()) {
  const S = getS();
  if (typeof S.energy !== 'number') S.energy = E.ENERGY_MAX;
  if (!S.energyAt) S.energyAt = now;
  if (S.energy >= E.ENERGY_MAX) { S.energyAt = now; return S.energy; }
  const gained = Math.floor((now - S.energyAt) / E.ENERGY_REGEN_MS);
  if (gained > 0) {
    S.energy = Math.min(E.ENERGY_MAX, S.energy + gained);
    S.energyAt = S.energy >= E.ENERGY_MAX ? now : S.energyAt + gained * E.ENERGY_REGEN_MS;
  }
  return S.energy;
}
/** ms until the next energy point (0 when full). */
export function energyNextIn(now = Date.now()) {
  const e = energyNow(now);
  if (e >= E.ENERGY_MAX) return 0;
  return Math.max(0, E.ENERGY_REGEN_MS - (now - getS().energyAt));
}
export function useEnergy(n, quiet) {
  const e = energyNow();
  if (e < n) return fail(`Yetersiz enerji (${e}/${n})`);
  const S = getS();
  const wasFull = e >= E.ENERGY_MAX;
  S.energy -= n;
  if (wasFull && S.energy < E.ENERGY_MAX) S.energyAt = Date.now();
  if (!quiet) { emit('currency'); saveSoon(); }
  return true;
}

// ------------------------------------------------------------------ items & chests
const rr = (a, rng) => Array.isArray(a) ? a[0] + Math.floor(rng() * (a[1] - a[0] + 1)) : (a | 0);
function resolvePool(pool) {
  const all = allHeroIds();
  let ids;
  if (Array.isArray(pool)) ids = pool.filter(id => defOf(id));
  else if (!pool || pool === 'all') ids = all;
  else if (pool === 'locked') ids = all.filter(id => !isUnlocked(id));
  else if (pool === 'unlocked') ids = all.filter(isUnlocked);
  else if (pool === 'common') ids = all.filter(id => rarityOf(id) <= 3);
  else if (pool === 'rare') ids = all.filter(id => rarityOf(id) >= 4);
  else if (typeof pool === 'string' && pool.startsWith('faction:')) ids = all.filter(id => defOf(id)?.faction === pool.slice(8));
  else if (typeof pool === 'string' && (pool.startsWith('class:') || pool.startsWith('cls:'))) { const c = pool.slice(pool.indexOf(':') + 1); ids = all.filter(id => defOf(id)?.cls === c); }
  else if (typeof pool === 'string' && pool.startsWith('rarity:')) { const rs = pool.slice(7).split(',').map(Number); ids = all.filter(id => rs.includes(rarityOf(id))); }
  else if (pool === 'generated') ids = all.filter(id => defOf(id)?.gen);
  else if (pool === 'handmade') ids = all.filter(id => !defOf(id)?.gen);
  else ids = all;
  return ids.length ? ids : all;
}
/**
 * Random hero shards. pool: [ids] | 'all' | 'locked' | 'unlocked' | 'common' | 'rare' | 'faction:<id>'.
 * rarityBias 0..1: 0 favours common heroes, 1 favours rare ones. Locked heroes are twice as likely.
 * opts: { amount: n | [min,max], rng }. Returns { [heroId]: n } (empty if no heroes).
 */
export function randomShardDrop(pool, rarityBias = 0, opts = {}) {
  const rng = opts.rng || Math.random;
  const ids = resolvePool(pool);
  if (!ids.length) return {};
  const b = clamp(rarityBias, 0, 1);
  const id = weighted(ids.map(i => { const r = rarityOf(i); return [i, ((6 - r) * (1 - b) + r * b) * (isUnlocked(i) ? 1 : 2)]; }), rng);
  const r = rarityOf(id);
  const n = opts.amount != null ? rr(opts.amount, rng) : rr(r <= 2 ? [3, 5] : r === 3 ? [2, 4] : r === 4 ? [1, 3] : [1, 2], rng);
  return { [id]: Math.max(1, n) };
}
/** Roll a chest's contents without granting. */
export function rollChest(itemId, rng = Math.random) {
  const c = E.CHESTS[itemId]; if (!c) return {};
  const r = {};
  if (c.gold) r.gold = rr(c.gold, rng);
  if (c.crystals) r.crystals = rr(c.crystals, rng);
  if (c.items) { r.items = {}; for (const [k, a] of Object.entries(c.items)) r.items[k] = rr(a, rng); }
  if (c.shards) r.shards = randomShardDrop(c.shards.pool, c.shards.bias, { amount: c.shards.amount, rng });
  if (c.gear) { r.gear = []; for (let i = 0; i < (c.gear.count || 1); i++) r.gear.push(rollGear(c.gear.bias, c.gear.min, c.gear.max, rng)); }
  return r;
}
/** Consume one chest from the inventory and grant its contents. Returns granted rewards or null. */
export function openChest(itemId) {
  if (!E.CHESTS[itemId]) { fail('Bu bir sandık değil'); return null; }
  if (!itemCount(itemId)) { fail('Sandık yok'); return null; }
  spendQuiet({ items: { [itemId]: 1 } });
  const r = grant(rollChest(itemId));
  emit('inventory'); emit('chestOpened', { id: itemId, rewards: r });
  return r;
}
/** Use a consumable or open a chest. Returns rewards (or {tickets:n}) or null. */
export function useItem(itemId) {
  const it = E.ITEMS[itemId];
  if (!it) { fail('Eşya bulunamadı'); return null; }
  if (it.kind === 'chest') return openChest(itemId);
  if (!it.use) { fail('Bu eşya doğrudan kullanılamaz'); return null; }
  if (!itemCount(itemId)) { fail('Eşya yok'); return null; }
  spendQuiet({ items: { [itemId]: 1 } });
  let r;
  if (it.use.tickets) { const S = getS(); S.arena ||= {}; S.arena.tickets = (S.arena.tickets || 0) + it.use.tickets; r = { tickets: it.use.tickets }; saveSoon(); }
  else r = grant(it.use);
  emit('inventory'); emit('currency');
  return r;
}

// ------------------------------------------------------------------ daily rollover
/** Day rollover: resets login flag, missions, world-boss tries, refills arena tickets. Returns true if a new day began. */
export function checkDaily(now = Date.now()) {
  const S = getS();
  S.daily ||= { day: '', streak: 0, loginClaimed: false, missions: {} };
  const today = dayKey(now);
  if (S.daily.day === today) return false;
  S.daily.day = today; S.daily.loginClaimed = false; S.daily.missions = {};
  S.worldBoss ||= { day: '', tries: 0, best: 0 };
  S.worldBoss.day = today; S.worldBoss.tries = 0;
  S.arena ||= { rating: 1000, tickets: E.ARENA_DAILY_TICKETS, ticketsAt: now, wins: 0 };
  S.arena.tickets = Math.max(S.arena.tickets || 0, E.ARENA_DAILY_TICKETS); S.arena.ticketsAt = now;
  progress('login', 1);
  emit('daily', { day: today }); saveSoon();
  return true;
}

// ------------------------------------------------------------------ login calendar
// hero featured on the 7th day: a locked hero (or any), stable for the current cycle
function featuredHero(cycle) {
  const locked = lockedHeroes().filter(id => rarityOf(id) <= 4);
  const ids = locked.length ? locked : allHeroIds();
  if (!ids.length) return null;
  return ids[hashStr('nova-login-' + cycle) % ids.length];
}
function loginRewardsFor(i) {
  const base = E.LOGIN_BASE[i];
  const r = JSON.parse(JSON.stringify(base.rewards));
  if (base.featuredShards) { const id = featuredHero(Math.floor((getS().daily?.streak || 0) / 7)); if (id) r.shards = { [id]: base.featuredShards }; }
  return r;
}
/** 7-day cycle: [{ day, label, big?, rewards }] — `rewards` is resolved live (day 7 includes featured hero shards). */
export const LOGIN_REWARDS = E.LOGIN_BASE.map((b, i) => ({
  day: b.day, label: b.label, big: !!b.big,
  get rewards() { return loginRewardsFor(i); },
}));
/** Index (0..6) of today's login reward in the cycle. */
export function loginDayIndex() { const st = getS().daily?.streak || 0; const claimed = !!getS().daily?.loginClaimed; return ((claimed ? st - 1 : st) % 7 + 7) % 7; }
/** { day (1..7), index, rewards, claimed } for today. */
export function loginRewardToday() {
  checkDaily();
  const i = loginDayIndex();
  return { day: i + 1, index: i, rewards: loginRewardsFor(i), claimed: !!getS().daily.loginClaimed };
}
/** Claim today's login reward. Returns granted rewards or null if already claimed. */
export function claimLogin() {
  checkDaily();
  const S = getS();
  if (S.daily.loginClaimed) { fail('Bugünün ödülü alındı'); return null; }
  const i = loginDayIndex();
  const r = grant(loginRewardsFor(i));
  S.daily.loginClaimed = true; S.daily.streak = (S.daily.streak || 0) + 1;
  emit('loginClaimed', { day: i + 1, rewards: r }); saveSoon();
  return r;
}

// ------------------------------------------------------------------ missions
function mstate(id) { const d = getS().daily ||= { day: '', streak: 0, loginClaimed: false, missions: {} }; d.missions ||= {}; return d.missions[id] ||= { p: 0, claimed: false }; }
const MDEF = Object.fromEntries(E.MISSIONS.map(m => [m.id, m]));
/** { id, p, goal, done, claimed } */
export function missionState(id) {
  const m = MDEF[id]; if (!m) return null;
  const st = getS().daily?.missions?.[id] || { p: 0, claimed: false };
  const p = m.event === 'claimed' ? E.MISSIONS.filter(x => !x.bonus && getS().daily?.missions?.[x.id]?.claimed).length : Math.min(m.goal, st.p || 0);
  return { id, p, goal: m.goal, done: p >= m.goal, claimed: !!st.claimed };
}
/** Missions with claimable rewards (for badges). */
export function missionsClaimable() { return E.MISSIONS.filter(m => { const s = missionState(m.id); return s.done && !s.claimed; }).length; }
/** Advance missions listening to `event` by n. Also usable by modes: emit('missionProgress', {event, n}). */
export function progress(event, n = 1) {
  let any = false;
  for (const m of E.MISSIONS) {
    if (m.event !== event || m.event === 'claimed') continue;
    const st = mstate(m.id);
    if (st.claimed || st.p >= m.goal) continue;
    st.p = Math.min(m.goal, st.p + n); any = true;
  }
  if (any) { emit('missions'); saveSoon(); }
  return any;
}
export function claimMission(id) {
  checkDaily();
  const m = MDEF[id]; const s = missionState(id);
  if (!m || !s) { fail('Görev bulunamadı'); return null; }
  if (s.claimed) { fail('Ödül zaten alındı'); return null; }
  if (!s.done) { fail(`Görev tamamlanmadı (${s.p}/${s.goal})`); return null; }
  mstate(id).claimed = true; mstate(id).p = m.goal;
  const r = grant(m.reward);
  emit('missions'); saveSoon();
  return r;
}

// ================================================================== v2: helpers
/** Count of a v2 currency/item in the inventory ('cagri_bileti', 'etkinlik_jetonu', or any item id). */
export function currency(id) { return itemCount(id); }
/** Unlock a hero directly (summons / quest rewards). False if unknown or already unlocked. */
function giveHero(id, source = 'reward') {
  if (!defOf(id)) return false;
  const h = ensureHero(id);
  if (h.unlocked) return false;
  h.unlocked = true; h.stars = Math.max(h.stars || 1, unlockStars(id));
  const S = getS(); S.team ||= [];
  if (S.team.length < 3 && !S.team.includes(id)) S.team.push(id);
  emit('heroUnlocked', { id, source }); changed(id);
  return true;
}
/** Generated heroes of a class sorted strongest first (rarity ↓, then id) — cached. */
export function classHeroes(cls) {
  return memo('cls:' + cls, () => allHeroIds().filter(id => { const d = defOf(id); return d?.cls === cls && d.gen; })
    .sort((a, b) => rarityOf(b) - rarityOf(a) || (a < b ? -1 : 1)));
}
/** The hero a class quest chain unlocks: rank 1 = strongest generated hero of the class, 2 = next … (deterministic). */
export function heroOfClassRank(cls, rank = 1) {
  const list = classHeroes(cls);
  if (!list.length) return null;
  return list[clamp((rank | 0) - 1, 0, list.length - 1)];
}

// ------------------------------------------------------------------ titles
function titlesState() { const S = getS(); S.titles ||= { owned: [], active: null }; S.titles.owned ||= []; return S.titles; }
function addTitle(t) {
  const st = titlesState();
  if (st.owned.includes(t)) return false;
  st.owned.push(t); if (!st.active) st.active = t;
  emit('title', { title: t }); saveSoon();
  return true;
}
export function ownedTitles() { return titlesState().owned.slice(); }
export function activeTitle() { return titlesState().active || null; }
export function setTitle(t) {
  const st = titlesState();
  if (t != null && !st.owned.includes(t)) return fail('Bu unvana sahip değilsin');
  st.active = t ?? null; emit('title', { title: st.active }); saveSoon();
  return true;
}

// ------------------------------------------------------------------ talents (tree + effects from ./talents.js)
const treeCache = new Map();
/** Talent tree of a hero (from talents.js, cached). Shape is talents.js' own; see talentNodes() for the flat node list. */
export function talentTreeOf(id) {
  if (treeCache.has(id)) return treeCache.get(id);
  let t = null;
  try { t = TL.talentTree?.(id) ?? null; } catch (e) { console.warn('[progression] talentTree', e); }
  if (treeCache.size > 256) treeCache.delete(treeCache.keys().next().value);
  treeCache.set(id, t);
  return t;
}
/** Flat node list [{id, branch, tier, cost, req:[ids], …node}] from whatever shape talents.js returns. */
export function talentNodes(id) {
  const t = talentTreeOf(id);
  if (!t) return [];
  const key = '__flat';
  if (t[key]) return t[key];
  const out = [];
  const push = (n, branch, tierIdx) => {
    if (!n || n.id == null) return;
    const reqRaw = n.req ?? n.requires ?? n.prereq ?? n.parents ?? n.parent ?? null;
    const req = reqRaw == null ? [] : (Array.isArray(reqRaw) ? reqRaw : [reqRaw]);
    out.push({ ...n, branch: n.branch ?? branch ?? 0, tier: n.tier ?? tierIdx ?? 0, cost: Math.max(1, n.cost | 0 || 1), req });
  };
  const fromBranch = (b, bi) => {
    const bid = b.id ?? bi;
    if (Array.isArray(b.nodes)) b.nodes.forEach((n, i) => push(n, bid, n?.tier ?? i));
    else if (Array.isArray(b.tiers)) b.tiers.forEach((tr, ti) => (Array.isArray(tr) ? tr : (tr?.nodes || [tr])).forEach(n => push(n, bid, n?.tier ?? ti)));
  };
  if (Array.isArray(t)) t.forEach((x, i) => (x?.nodes || x?.tiers ? fromBranch(x, i) : push(x)));
  else if (Array.isArray(t.nodes)) t.nodes.forEach(n => push(n));
  else if (Array.isArray(t.branches)) t.branches.forEach(fromBranch);
  try { Object.defineProperty(t, key, { value: out, enumerable: false }); } catch { /* frozen tree: recompute next time */ }
  return out;
}
export function learnedTalents(id) { const h = peek(id); return Array.isArray(h?.talents) ? h.talents.slice() : []; }
function talentSpent(id) {
  const learned = peek(id)?.talents || [];
  if (!learned.length) return 0;
  if (typeof TL.spentPoints === 'function') { try { const v = TL.spentPoints(id, learned.slice()); if (Number.isFinite(v)) return v; } catch (e) { console.warn('[progression] spentPoints', e); } }
  const nodes = talentNodes(id); const byId = new Map(nodes.map(n => [n.id, n]));
  return learned.reduce((s, nid) => s + (byId.get(nid)?.cost || 1), 0);
}
/** Total talent points earned: 1 per 5 hero levels + mastery points. */
export function talentPointsTotal(id) {
  const h = peek(id); if (!h?.unlocked) return 0;
  const mLv = masteryLevelOf(h);
  if (typeof TL.talentPointsFor === 'function') { try { const v = TL.talentPointsFor(h.level || 1, mLv); if (Number.isFinite(v)) return v; } catch { /* fallback */ } }
  return Math.floor((h.level || 1) / E.TALENT_LEVELS_PER_POINT) + (E.MASTERY_TALENT_POINTS[mLv] || 0);
}
/** Free (unspent) talent points of a hero. */
export function talentPoints(id) { return Math.max(0, talentPointsTotal(id) - talentSpent(id)); }
/** { total, spent, free, learned:[ids], nodes } for UI. */
export function talentInfo(id) {
  const total = talentPointsTotal(id), spent = talentSpent(id);
  return { total, spent, free: Math.max(0, total - spent), learned: learnedTalents(id), nodes: talentNodes(id), resetCost: spent ? talentResetCostOf(spent) : null };
}
/** { ok, reason } — can node be learned now? Uses talents.js canLearn() when it exists, else prerequisite/tier rules. */
export function canLearnTalent(id, nodeId) {
  const h = peek(id);
  if (!h?.unlocked) return { ok: false, reason: 'Kahraman kilitli' };
  const nodes = talentNodes(id);
  const n = nodes.find(x => x.id === nodeId);
  if (!n) return { ok: false, reason: 'Yetenek düğümü bulunamadı' };
  const learned = h.talents || [];
  if (learned.includes(nodeId)) return { ok: false, reason: 'Bu yetenek zaten öğrenildi' };
  const free = talentPoints(id);
  if (free < n.cost) return { ok: false, reason: `${n.cost} yetenek puanı gerekli (${free} var). Seviye ve ustalık puan verir.` };
  if (n.minLevel && (h.level || 1) < n.minLevel) return { ok: false, reason: `Seviye ${n.minLevel} gerekli` };
  if (typeof TL.canLearn === 'function') {
    try {
      const v = TL.canLearn(id, learned.slice(), nodeId, free);
      if (v === false || (v && v.ok === false)) return { ok: false, reason: v?.reason || 'Önce önceki düğümleri öğren' };
      if (v === true || v?.ok === true) return { ok: true, reason: '' };
    } catch (e) { console.warn('[progression] canLearn', e); }
  }
  if (n.req.length) {
    const miss = n.req.filter(r => !learned.includes(r));
    if (miss.length) return { ok: false, reason: 'Önce önceki düğümü öğren: ' + miss.map(r => nodes.find(x => x.id === r)?.name || r).join(', ') };
  } else {
    // no explicit prerequisites: tier t needs a learned node of tier t-1 in the same branch
    const minTier = Math.min(...nodes.filter(x => x.branch === n.branch).map(x => x.tier));
    if (n.tier > minTier && !nodes.some(x => x.branch === n.branch && x.tier === n.tier - 1 && learned.includes(x.id)))
      return { ok: false, reason: 'Önce bu dalın bir önceki kademesini öğren' };
  }
  return { ok: true, reason: '' };
}
export function learnTalent(id, nodeId) {
  const v = canLearnTalent(id, nodeId);
  if (!v.ok) return fail(v.reason);
  const h = ensureHero(id);
  h.talents.push(nodeId);
  emit('talentLearned', { id, node: nodeId, learned: h.talents.length });
  changed(id);
  return true;
}
/** Refund every talent point of a hero for gold (cost grows with points spent). */
export function resetTalents(id) {
  const h = peek(id);
  if (!h?.unlocked) return fail('Kahraman kilitli');
  const spent = talentSpent(id);
  if (!h.talents?.length) return fail('Sıfırlanacak yetenek yok');
  if (!spend(talentResetCostOf(spent))) return false;
  h.talents = [];
  emit('talentReset', { id, refunded: spent });
  changed(id);
  return true;
}
/** Gold to reset a tree (talents.js TALENT_RESET_COST when present). */
export function talentResetCostOf(spent) { const c = TL.TALENT_RESET_COST; return c && typeof c === 'object' ? { ...c } : E.talentResetCost(spent); }
// fallback effect reader when talents.js has no applyTalents(): node.effect.stat / node.stat ({atk:0.05, crit:3, …})
function fallbackTalentStats(id, st, learned) {
  const byId = new Map(talentNodes(id).map(n => [n.id, n]));
  const add = { hp: 0, atk: 0, def: 0, spd: 0, crit: 0 };
  for (const nid of learned) {
    const n = byId.get(nid); const stat = n?.effect?.stat || n?.stat || (n?.effect?.type === 'stat' ? { [n.effect.key]: n.effect.value } : null);
    if (!stat) continue;
    for (const [k, v] of Object.entries(stat)) if (k in add && Number.isFinite(v)) add[k] += v;
  }
  return { ...st, hp: st.hp * (1 + add.hp), atk: st.atk * (1 + add.atk), def: st.def * (1 + add.def), spd: st.spd * (1 + add.spd), crit: st.crit + critPts(add.crit) };
}
function applyTalentStats(id, st, learned) {
  let out = null;
  if (typeof TL.applyTalents === 'function') {
    try {
      const copy = { ...st, skillMult: st.skillMult?.slice(), power: 0 };
      const r = TL.applyTalents(id, copy, learned.slice());
      out = r && typeof r === 'object' ? { ...copy, ...r } : copy;
    } catch (e) { console.warn('[progression] applyTalents', e); out = null; }
  }
  if (!out) out = fallbackTalentStats(id, st, learned);
  for (const k of ['hp', 'atk', 'def', 'crit', 'spd']) if (!Number.isFinite(out[k]) || out[k] < 0) out[k] = st[k];
  // talents.js puts the power of non-stat effects (skill mults, element/trait power, specials) into out.power on top of stat deltas
  const W = E.POWER_W;
  const statPow = (out.hp - st.hp) * W.hp + (out.atk - st.atk) * W.atk + (out.def - st.def) * W.def + (out.crit - st.crit) * W.crit + (out.spd - st.spd) * W.spd;
  out.extraPower = Number.isFinite(out.power) ? Math.max(0, out.power - statPow) : learned.length * W.skill;
  return out;
}
/** What a hero's learned talents add: { hp, atk, def, crit, spd, power (absolute deltas), pct:{hp,atk,def,spd}, specials, learned }. */
export function talentBonus(id) {
  const learned = learnedTalents(id);
  if (!learned.length || !isUnlocked(id)) return { hp: 0, atk: 0, def: 0, crit: 0, spd: 0, power: 0, pct: { hp: 0, atk: 0, def: 0, spd: 0 }, specials: [], learned: 0 };
  const a = heroStats(id), b = heroStats(id, { talents: false });
  const p = (k) => (b[k] ? Math.round((a[k] / b[k] - 1) * 1000) / 1000 : 0);
  return { hp: a.hp - b.hp, atk: a.atk - b.atk, def: a.def - b.def, crit: Math.round((a.crit - b.crit) * 10) / 10, spd: Math.round((a.spd - b.spd) * 100) / 100,
    power: a.power - b.power, pct: { hp: p('hp'), atk: p('atk'), def: p('def'), spd: p('spd') }, specials: talentSpecials(id), learned: learned.length };
}
/** Non-stat talent effects for battle (trait upgrades, element power, skill specials) — from talents.js talentSpecials(). */
export function talentSpecials(id) {
  const learned = learnedTalents(id);
  if (!learned.length) return [];
  try { const v = TL.talentSpecials?.(id, learned); return v instanceof Set ? [...v] : Array.isArray(v) ? v : []; }
  catch (e) { console.warn('[progression] talentSpecials', e); return []; }
}

// ------------------------------------------------------------------ mastery (Ustalık 0..10)
function masteryLevelOf(h) {
  if (!h?.mastery) return 0;
  const xp = h.mastery.xp | 0; let lv = 0;
  while (lv < E.MASTERY_MAX && xp >= E.MASTERY_XP[lv + 1]) lv++;
  return lv;
}
/** { lv 0..10, xp (total), next (total xp for next level, null at max), cur (xp into level), need (xp span of level), max, statPct, talentPoints } */
export function mastery(id) {
  const h = peek(id);
  const xp = h?.mastery?.xp | 0;
  const lv = masteryLevelOf(h);
  const next = lv >= E.MASTERY_MAX ? null : E.MASTERY_XP[lv + 1];
  return { lv, xp, next, cur: xp - E.MASTERY_XP[lv], need: next == null ? 0 : next - E.MASTERY_XP[lv], max: E.MASTERY_MAX,
    statPct: E.MASTERY_STAT_PER_LV * lv, talentPoints: E.MASTERY_TALENT_POINTS[lv] || 0 };
}
/** Rewards of a mastery level for a hero (resolved: own shards, titles with the hero name, gizli costume). */
export function masteryRewardsAt(id, lv) {
  const base = E.MASTERY_REWARDS[lv]; if (!base) return {};
  const r = {};
  for (const [k, v] of Object.entries(base)) {
    if (k === 'selfShards') r.shards = { ...(r.shards || {}), [id]: v };
    else if (k === 'title') r.title = String(v).replace('{name}', heroName(id));
    else if (k === 'gizli') continue; // resolved below from the costumes' own unlock.mastery
    else r[k] = typeof v === 'object' ? { ...v } : v;
  }
  const gz = (defOf(id)?.costumes || []).filter(c => c.unlock?.mastery != null && clamp(c.unlock.mastery | 0, 1, E.MASTERY_MAX) === lv);
  if (gz.length) r.costume = gz.map(c => ({ hero: id, id: c.id }));
  const dTP = (E.MASTERY_TALENT_POINTS[lv] || 0) - (E.MASTERY_TALENT_POINTS[lv - 1] || 0);
  if (dTP > 0) r.talentPoints = dTP;
  return r;
}
/** Track for UI: [{ lv, xp (total needed), rewards, items: describeRewards(…), talentPoints, reached }] for levels 1..10. */
export function masteryTrack(id) {
  const cur = mastery(id).lv;
  const out = [];
  for (let lv = 1; lv <= E.MASTERY_MAX; lv++) {
    const rw = masteryRewardsAt(id, lv);
    out.push({ lv, xp: E.MASTERY_XP[lv], rewards: rw, items: describeRewards(rw), talentPoints: rw.talentPoints || 0, reached: cur >= lv });
  }
  return out;
}
/** Give mastery XP to an unlocked hero. Grants each new level's rewards, emits 'masteryUp'. Returns levels gained. */
export function addMasteryXp(id, xp) {
  const h = peek(id);
  if (!h?.unlocked || !(xp > 0)) return 0;
  ensureHero(id);
  const from = masteryLevelOf(h);
  if (from >= E.MASTERY_MAX) return 0;
  h.mastery.xp = Math.min(E.MASTERY_XP[E.MASTERY_MAX], (h.mastery.xp | 0) + Math.floor(xp));
  const to = masteryLevelOf(h);
  for (let lv = Math.max(from + 1, (h.mastery.lv | 0) + 1); lv <= to; lv++) {
    const rw = masteryRewardsAt(id, lv);
    const { talentPoints: _tp, ...give } = rw;
    const granted = grant(give);
    h.mastery.lv = lv;
    emit('masteryUp', { id, lv, rewards: granted, talentPoints: rw.talentPoints || 0 });
  }
  h.mastery.lv = Math.max(h.mastery.lv | 0, to);
  changed(id);
  return to - from;
}
/** Mastery XP a battle result gives each team hero. */
export function masteryXpFor(result, mode) {
  if (!result || (result.quit && !result.win)) return 0;
  const G = E.MASTERY_GAIN;
  if (!result.win) return G.loss;
  const bossy = mode === 'worldboss' || mode === 'tower' || (result.bossDamage > 0) || mode === 'boss';
  return G.win + G.perStar * clamp(result.stars | 0, 0, 3) + (bossy ? G.bossBonus : 0);
}

// ------------------------------------------------------------------ summon (Çağrı Kapısı) — in-game currencies only
function summonState() {
  const S = getS();
  S.summon ||= { pity: 0, total: 0, history: [] };
  S.summon.history ||= [];
  return S.summon;
}
/** ISO week key 'YYYY-Www' (weekly featured heroes rotate on Mondays). */
export function isoWeek(now = Date.now()) {
  const d = new Date(now); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const w = Math.ceil(((t - y0) / 864e5 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(w).padStart(2, '0')}`;
}
function rarityBucket(r, cls) {
  return memo(`rb:${cls || '*'}:${r}`, () => allHeroIds().filter(id => rarityOf(id) === r && (!cls || defOf(id)?.cls === cls)));
}
/** This week's featured heroes: 1 Kozmik (6) + 2 Mitik (5) generated heroes (falls back to the highest rarities present). */
export function weeklyFeatured(now = Date.now()) {
  const wk = isoWeek(now);
  return memo('feat:' + wk, () => {
    const out = [];
    const take = (r, n, salt) => {
      const ids = rarityBucket(r).filter(id => defOf(id)?.gen || rarityBucket(r).every(x => !defOf(x)?.gen));
      for (let i = 0; i < n && ids.length; i++) { const id = ids[hashStr(`nova-haftalik|${wk}|${salt}|${i}`) % ids.length]; if (!out.includes(id)) out.push(id); }
    };
    take(6, 1, 'a'); take(5, 2, 'b');
    if (out.length < 3) for (let r = 4; r >= 1 && out.length < 3; r--) take(r, 3 - out.length, 'c' + r);
    return out;
  });
}
/** Banners: standart (all heroes), haftalik (weekly featured rate-up), sinif_<cls> (only that class). */
export function summonBanners(now = Date.now()) {
  const C = E.CLASS_CHEST_INFO;
  return [
    { id: 'standart', name: 'Standart Kapı', desc: 'Tüm 2000+ kahramandan biri çağrılır.', featured: [] },
    { id: 'haftalik', name: 'Haftalık Öne Çıkanlar', desc: `Bu haftanın öne çıkan kahramanları %${Math.round(E.SUMMON_FEATURED_RATE * 100)} artırılmış şansla gelir.`, featured: weeklyFeatured(now), week: isoWeek(now) },
    ...Object.keys(C).map(cls => ({ id: 'sinif_' + cls, cls, name: `${C[cls][0]} Kapısı`, desc: `Yalnızca ${C[cls][0]} sınıfından kahramanlar çağrılır.`, color: C[cls][1], featured: [] })),
  ];
}
function resolveBanner(banner) {
  if (banner && typeof banner === 'object') {
    const cls = banner.cls || (typeof banner.id === 'string' && banner.id.startsWith('sinif_') ? banner.id.slice(6) : null);
    const featured = Array.isArray(banner.featured) ? banner.featured.filter(id => defOf(id)) : banner.id === 'haftalik' ? weeklyFeatured() : [];
    return { id: banner.id || 'ozel', cls, featured };
  }
  const id = typeof banner === 'string' ? banner : 'standart';
  if (id === 'haftalik') return { id, cls: null, featured: weeklyFeatured() };
  if (id.startsWith('sinif_')) return { id, cls: id.slice(6), featured: [] };
  return { id: 'standart', cls: null, featured: [] };
}
/** Odds table for the UI: [{ rarity, name, color, chance (0..1), percent:'%38', count (heroes in pool) }] + pity info. */
export function summonOdds(banner) {
  const b = resolveBanner(banner);
  return Object.entries(E.SUMMON_ODDS).map(([r, p]) => {
    const n = rarityBucket(+r, b.cls).length;
    return { rarity: +r, name: E.HERO_RARITY_NAMES[r], color: E.HERO_RARITY_COLORS[r], chance: p, percent: '%' + (Math.round(p * 1000) / 10).toLocaleString('tr-TR'), count: n };
  });
}
/** { count (pulls since the last rarity ≥5), max (60), left (pulls until guaranteed), total } */
export function pityInfo() { const s = summonState(); return { count: s.pity | 0, max: E.SUMMON_PITY, left: Math.max(1, E.SUMMON_PITY - (s.pity | 0)), total: s.total | 0 }; }
/** Cost object of a summon: count 1|10, currency 'crystals'|'cagri_bileti' (null when invalid). */
export function summonCost(count = 1, cur = 'crystals') {
  const n = E.SUMMON_COST[cur]?.[count];
  if (!n) return null;
  return cur === 'crystals' ? { crystals: n } : { items: { [cur]: n } };
}
function rollRarity(rng, minR = 1) {
  const pairs = Object.entries(E.SUMMON_ODDS).filter(([r]) => +r >= minR).map(([r, p]) => [+r, p]);
  return weighted(pairs, rng);
}
function pickFrom(r, b, rng) {
  // nearest rarity that has heroes in this banner's pool (down first, then up)
  for (let d = 0; d < 6; d++) for (const rr2 of d ? [r - d, r + d] : [r]) {
    if (rr2 < 1 || rr2 > 6) continue;
    const pool = rarityBucket(rr2, b.cls);
    if (!pool.length) continue;
    const feat = b.featured.filter(id => rarityOf(id) === rr2);
    if (feat.length && rng() < E.SUMMON_FEATURED_RATE) return feat[Math.floor(rng() * feat.length)];
    return pool[Math.floor(rng() * pool.length)];
  }
  return null;
}
/**
 * Çağrı Kapısı. count 1|10, currency 'crystals' (300 / 2700) or 'cagri_bileti' (1 / 10). opts { banner, rng }.
 * Each pull rolls a rarity by SUMMON_ODDS (pity: rarity ≥5 guaranteed within 60 pulls; a 10-pull has ≥1 Epik+),
 * then a hero of that rarity (featured heroes rate-up on 'haftalik'). New heroes are unlocked right away (isNew, shards 0);
 * already owned (or already pulled) heroes give SUMMON_DUP_SHARDS[rarity] shards.
 * Returns [{ heroId, shards, rarity, isNew, featured, pity }] or null (lastError() says why).
 */
export function summon(count = 1, cur = 'crystals', opts = {}) {
  count = count === 10 ? 10 : count === 1 ? 1 : 0;
  if (!count) { fail('Geçersiz çağrı sayısı'); return null; }
  const cost = summonCost(count, cur);
  if (!cost) { fail('Geçersiz para birimi'); return null; }
  const b = resolveBanner(opts.banner);
  if (!rarityBucket(1, b.cls).length && !allHeroIds().some(id => !b.cls || defOf(id)?.cls === b.cls)) { fail('Bu kapıda kahraman yok'); return null; }
  if (!spend(cost)) return null;
  const rng = opts.rng || Math.random;
  const st = summonState();
  const rolls = [];
  for (let i = 0; i < count; i++) {
    st.pity = (st.pity | 0) + 1;
    let r = st.pity >= E.SUMMON_PITY ? rollRarity(rng, E.SUMMON_PITY_RARITY) : rollRarity(rng);
    if (count === 10 && i === 9 && rolls.every(x => x < E.SUMMON_TEN_MIN_RARITY) && r < E.SUMMON_TEN_MIN_RARITY) r = rollRarity(rng, E.SUMMON_TEN_MIN_RARITY);
    rolls.push(r);
    if (r >= E.SUMMON_PITY_RARITY) st.pity = 0;
  }
  const out = [];
  for (const r of rolls) {
    const id = pickFrom(r, b, rng);
    if (!id) continue;
    const rar = rarityOf(id);
    let isNew = false, shards = 0;
    if (giveHero(id, 'summon')) isNew = true;
    else { shards = E.SUMMON_DUP_SHARDS[rar] || 10; ensureHero(id).shards += shards; emit('heroChanged', { id }); }
    out.push({ heroId: id, shards, rarity: rar, isNew, featured: b.featured.includes(id), pity: st.pity | 0 });
  }
  st.total = (st.total | 0) + count;
  st.history.unshift(...out.map(x => ({ id: x.heroId, r: x.rarity, n: x.isNew ? 1 : 0, t: Date.now(), b: b.id })));
  st.history.length = Math.min(st.history.length, E.SUMMON_HISTORY_MAX);
  const S = getS(); S.stats ||= { battles: 0, wins: 0, kills: 0 }; S.stats.summons = (S.stats.summons || 0) + count;
  emit('summon', { results: out, count, currency: cur, banner: b.id });
  progress('summon', count);
  saveSoon();
  return out;
}
/** Recent summon history (newest first): [{ id, r, n (1 = new), t, b }] */
export function summonHistory() { return summonState().history.slice(); }

// ------------------------------------------------------------------ shard sources
/** Turkish list of where this hero's shards come from (only real sources of this module/registry). */
export function shardSources(heroId) {
  const d = defOf(heroId);
  if (!d) return [];
  const r = rarityOf(heroId), rn = E.HERO_RARITY_NAMES[r] || '';
  const out = [];
  const p = E.SUMMON_ODDS[r];
  if (p) out.push(`Çağrı Kapısı — ${rn} nadirlik şansı %${(Math.round(p * 1000) / 10).toLocaleString('tr-TR')} (yeni kahraman doğrudan açılır, tekrarlar ${E.SUMMON_DUP_SHARDS[r]} parça verir)`);
  if (d.cls && E.CLASS_CHEST_INFO[d.cls]) {
    out.push(`${E.CLASS_CHEST_INFO[d.cls][0]} Kapısı (yalnızca ${E.CLASS_CHEST_INFO[d.cls][0]} sınıfı çağrıları)`);
    out.push(`${E.CLASS_CHEST_INFO[d.cls][0]} Sınıf Sandığı (8-14 parça)`);
  }
  if (weeklyFeatured().includes(heroId)) out.push('Bu hafta öne çıkan kahraman: Haftalık Öne Çıkanlar kapısında %50 artırılmış şans');
  if (r <= 3) out.push('Kahraman Sandığı (6-10 parça)');
  if (r >= 4) out.push('Kozmik Sandık (5-10 parça)');
  out.push('Günlük Sandık (2-4 parça, rastgele kahraman)');
  if (r <= 4) out.push('7. gün giriş ödülü (öne çıkan kahraman seçildiğinde 20 parça)');
  if (d.gen && d.cls) {
    const rank = classHeroes(d.cls).indexOf(heroId);
    if (rank >= 0 && rank < 3) out.push(`${E.CLASS_CHEST_INFO[d.cls]?.[0] || d.cls} sınıf görev zinciri ödülü olabilir (sınıfın ${rank + 1}. en güçlü kahramanı)`);
  }
  out.push('Hikâye, Keşif ve etkinlik görevlerinin parça ödülleri');
  return out;
}

// ------------------------------------------------------------------ balance helper for content authors
function refPower(level, stars, tier, extra = 1) {
  const sc = (1 + E.SCALE.level * (level - 1)) * (1 + E.SCALE.star * (stars - 1)) * (1 + E.SCALE.tier * (tier - 1)) * extra;
  const b = DEF_BASE, W = E.POWER_W;
  const skillLv = 4 * (clamp(E.skillCapAt(level), 1, E.SKILL_MAX) - 1);
  return b.hp * sc * W.hp + b.atk * sc * W.atk + b.def * sc * W.def + (b.crit + E.SCALE.critPerStar * (stars - 1)) * W.crit + b.spd * W.spd + skillLv * W.skill;
}
/**
 * Suggested TEAM power (3 heroes) for content with enemies of `enemyLevel` (1..120+). Above enemy level 80 the extra comes
 * from talents, mastery and gear (+0.9 %/level). Use it for Mission.recPower / minPower.
 */
export function recommendedPower(enemyLevel = 1, teamSize = 3) {
  const L = clamp(Math.round(enemyLevel), 1, 150);
  const lv = clamp(L, 1, E.LEVEL_MAX);
  const tier = lv > 70 ? 3 : lv > 60 ? 2 : 1;
  const stars = clamp(1 + Math.floor((L - 1) / 20), 1, E.STAR_MAX);
  const extra = L > 80 ? 1 + 0.009 * (L - 80) + (L > 100 ? 0.012 * (L - 100) : 0) : 1;
  const t4 = L > 80 ? 4 : tier;
  const early = 0.82 + 0.18 * Math.min(1, L / 40);   // a fresh starter team (≈2.4k) meets enemy level 1-4 content
  return Math.round(refPower(lv, stars, t4, extra) * early * teamSize / 50) * 50;
}

// ------------------------------------------------------------------ save migration v1 → v2
export const ECONOMY_SAVE_VERSION = 2;
/**
 * Upgrade a save to the v2 economy shape. Adds new fields only; never removes or rewrites existing data
 * (unknown heroes/items/flags are kept). Idempotent. Returns { from, to, changed:[…] }.
 */
export function migrate(S = getS()) {
  const changes = [];
  if (!S || typeof S !== 'object') return { from: 0, to: ECONOMY_SAVE_VERSION, changed: changes };
  const from = S.ecoV | 0 || 1;
  const need = (cond, what, fn) => { if (cond) { fn(); changes.push(what); } };
  need(!S.heroes || typeof S.heroes !== 'object', 'heroes', () => { S.heroes = {}; });
  need(!S.inventory || typeof S.inventory !== 'object', 'inventory', () => { S.inventory = { items: {}, gear: [] }; });
  need(!S.inventory.items || typeof S.inventory.items !== 'object', 'inventory.items', () => { S.inventory.items = {}; });
  need(!Array.isArray(S.inventory.gear), 'inventory.gear', () => { S.inventory.gear = []; });
  for (const [id, h] of Object.entries(S.heroes)) {
    if (!h || typeof h !== 'object') continue;
    if (!Array.isArray(h.talents)) { h.talents = []; changes.push('talents:' + id); }
    if (!h.mastery || typeof h.mastery !== 'object') { h.mastery = { xp: 0, lv: 0 }; changes.push('mastery:' + id); }
    if (!Array.isArray(h.costumes)) { h.costumes = ['base']; changes.push('costumes:' + id); }
    if (!h.gear || typeof h.gear !== 'object') { h.gear = emptyGear(); changes.push('gear:' + id); }
  }
  need(!S.summon || typeof S.summon !== 'object', 'summon', () => { S.summon = { pity: 0, total: 0, history: [] }; });
  if (!Array.isArray(S.summon.history)) S.summon.history = [];
  need(!S.titles || typeof S.titles !== 'object', 'titles', () => { S.titles = { owned: [], active: null }; });
  if (!Array.isArray(S.titles.owned)) S.titles.owned = [];
  need(!S.stats || typeof S.stats !== 'object', 'stats', () => { S.stats = { battles: 0, wins: 0, kills: 0 }; });
  if (S.stats.summons == null) S.stats.summons = 0;
  need(!Array.isArray(S.team), 'team', () => { S.team = []; });
  need(!S.daily || typeof S.daily !== 'object', 'daily', () => { S.daily = { day: '', streak: 0, loginClaimed: false, missions: {} }; });
  if (from < 2) {
    // one-time welcome gift for v1 players: a few Çağrı Bileti to try the new Çağrı Kapısı
    const hadProgress = Object.values(S.heroes).some(h => h?.unlocked);
    if (hadProgress && !S.flags?.v2Gift) { S.inventory.items.cagri_bileti = (S.inventory.items.cagri_bileti || 0) + 10; (S.flags ||= {}).v2Gift = true; changes.push('v2Gift'); }
  }
  S.ecoV = ECONOMY_SAVE_VERSION;
  if (changes.length) saveSoon();
  return { from, to: ECONOMY_SAVE_VERSION, changed: changes };
}

// ------------------------------------------------------------------ event tracking
let lastMode = null;
let lastTeam = null;
on('battleStart', (d) => { lastMode = d?.mode ?? d?.config?.mode ?? null; lastTeam = d?.team ?? d?.config?.team ?? null; });
on('battleEnd', (r) => {
  if (!r) return;
  const S = getS(); S.stats ||= { battles: 0, wins: 0, kills: 0 };
  const mode = r.mode ?? r.config?.mode ?? lastMode;
  if (r.quit && !r.win) { lastMode = null; lastTeam = null; return; }
  S.stats.battles++;
  if (r.win) { S.stats.wins++; progress('win', 1); }
  if (mode === 'worldboss') progress('worldboss', 1);
  if (mode === 'arena') progress('arena', 1);
  if (mode === 'tower' && r.win) progress('tower', 1);
  if (mode === 'story' && r.win) progress('story', 1);
  // v2 mastery for every hero of the team that fought
  const team = (Array.isArray(r.team) && r.team.length ? r.team : Array.isArray(lastTeam) && lastTeam.length ? lastTeam : S.team || []);
  const mx = masteryXpFor(r, mode);
  if (mx > 0) for (const id of [...new Set(team)]) { try { addMasteryXp(id, mx); } catch (e) { console.warn('[progression] mastery', e); } }
  lastMode = null; lastTeam = null; saveSoon();
});
on('kill', () => { const S = getS(); S.stats ||= { battles: 0, wins: 0, kills: 0 }; S.stats.kills++; progress('kill', 1); });
on('heroUsedSkill', () => progress('skill', 1));
on('levelUp', (d) => progress('levelup', Math.max(1, d?.levels || 1)));
on('missionProgress', (d) => { if (d?.event) progress(d.event, d.n || 1); });
// v2: upgrade old saves as soon as save.load() has read them (main.js may also call migrate() explicitly; it's idempotent)
on('loaded', (S) => { try { migrate(S && typeof S === 'object' ? S : getS()); } catch (e) { console.warn('[progression] migrate', e); } });
