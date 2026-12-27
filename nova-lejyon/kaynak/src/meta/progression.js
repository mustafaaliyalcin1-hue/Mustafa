// NOVA LEJYON — meta progression: currencies, hero unlock/level/star/tier/skills, gear, costumes,
// energy, daily rollover, login calendar, daily missions, chests. Pure logic (no DOM), node-testable.
// Owned by agent "economy". Always use getS(): save.js reassigns S on load()/reset().
import { getS, saveSoon, reset as resetSave } from '../core/save.js';
import { on, emit } from '../core/events.js';
import { clamp, randi, dayKey, uid, hashStr } from '../core/util.js';
import { HERO } from '../data/heroes.js';
import { ROSTER, STARTER_HEROES } from '../data/roster.js';
import * as E from '../data/economy.js';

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

// ------------------------------------------------------------------ hero table (injectable for tests)
let heroTable = null;
/** Tests: replace the hero definition table ({id: heroDef}). Pass null to go back to data/heroes.js. */
export function __setHeroTable(table) { heroTable = table; }
const H = () => heroTable || HERO || {};
const defOf = (id) => H()[id] || null;
export function allHeroIds() { return Object.keys(H()); }
export function rarityOf(id) {
  const d = defOf(id); if (d?.rarity) return d.rarity;
  const c = d?.shardCost ?? ROSTER.find(r => r.id === id)?.shardCost ?? 50;
  return c >= 85 ? 5 : c >= 60 ? 4 : c >= 45 ? 3 : 2;
}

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
  return h;
}
const peek = (id) => getS().heroes?.[id] || null;
export function isUnlocked(id) { return !!peek(id)?.unlocked; }
export function unlockedHeroes() { return allHeroIds().filter(isUnlocked); }
export function lockedHeroes() { return allHeroIds().filter(id => !isUnlocked(id)); }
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
  saveSoon();
  emit('currency'); emit('inventory'); emit('newGame');
  return S;
}

// ------------------------------------------------------------------ stats
// costume/passive crit may be given as points (5) or fraction (0.05)
const critPts = (v) => (v && Math.abs(v) < 1 ? v * 100 : v || 0);
const DEF_BASE = { hp: 1200, atk: 120, def: 60, crit: 10, spd: 6 };

/**
 * Stats of a hero. overrides: { level, stars, tier, costume, gear:false, skills:[..] }.
 * Locked / unknown heroes fall back to level 1, unlock stars, tier 1, no gear.
 * Returns { hp, atk, def, crit, spd, power, level, stars, tier, skillMult:[4] }.
 */
export function heroStats(id, overrides = {}) {
  const d = defOf(id);
  const h = peek(id);
  const owned = !!h?.unlocked;
  const level = clamp(overrides.level ?? (owned ? h.level : 1), 1, E.LEVEL_MAX);
  const stars = clamp(overrides.stars ?? (owned ? h.stars : E.UNLOCK_STARS[rarityOf(id)] || 1), 1, E.STAR_MAX);
  const tier = clamp(overrides.tier ?? (owned ? h.tier : 1), 1, E.TIER_MAX);
  const costumeId = overrides.costume ?? (owned ? h.costume : 'base');
  const useGear = overrides.gear !== false && owned;
  const skills = overrides.skills ?? (owned ? h.skills : [1, 1, 1, 1]);
  const b = Object.assign({}, DEF_BASE, d?.base || {});
  const scale = (1 + E.SCALE.level * (level - 1)) * (1 + E.SCALE.star * (stars - 1)) * (1 + E.SCALE.tier * (tier - 1));
  const passive = d?.passive?.stat || {};
  const cos = d?.costumes?.find(c => c.id === costumeId)?.bonus || {};
  const pct = (k) => 1 + (passive[k] || 0) + (cos[k] || 0);
  const g = useGear ? gearBonus(id) : { atk: 0, hp: 0, def: 0, crit: 0 };
  const hp = Math.round(b.hp * scale * pct('hp') + g.hp);
  const atk = Math.round(b.atk * scale * pct('atk') + g.atk);
  const def = Math.round(b.def * scale * pct('def') + g.def);
  const crit = Math.round(Math.min(E.SCALE.critCap, b.crit + E.SCALE.critPerStar * (stars - 1) + critPts(passive.crit) + critPts(cos.crit) + g.crit) * 10) / 10;
  const spd = Math.round(Math.min(E.SCALE.spdCap, b.spd * pct('spd')) * 100) / 100;
  const skillMult = [0, 1, 2, 3].map(i => 1 + E.SKILL_MULT_PER_LV * ((skills[i] || 1) - 1));
  const skillLv = [0, 1, 2, 3].reduce((s, i) => s + ((skills[i] || 1) - 1), 0);
  const W = E.POWER_W;
  const power = Math.round(hp * W.hp + atk * W.atk + def * W.def + crit * W.crit + spd * W.spd + skillLv * W.skill);
  return { hp, atk, def, crit, spd, power, level, stars, tier, skillMult };
}
/** Stats at an explicit level/stars/tier, no gear, base costume (arena AI heroes, previews). */
export function heroStatsAt(id, level = 1, stars = 1, tier = 1) {
  return heroStats(id, { level, stars, tier, gear: false, costume: 'base', skills: [1, 1, 1, 1].map(() => clamp(E.skillCapAt(level) - 1, 1, E.SKILL_MAX)) });
}
export function power(id) { return heroStats(id).power; }
export function teamPower(ids) { return (ids || getS().team || []).filter(Boolean).reduce((s, id) => s + power(id), 0); }
/** Damage multiplier for skill idx (0..3) from its level. */
export function skillMult(id, idx) { const lv = peek(id)?.skills?.[idx] || 1; return 1 + E.SKILL_MULT_PER_LV * (lv - 1); }

// ------------------------------------------------------------------ costs: afford / spend / grant
// cost = { gold?, crystals?, energy?, items?:{id:n}, shards?:{heroId:n} }
export function canAfford(cost) {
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
  if (r.gold || r.crystals || r.energy) emit('currency');
  if (r.items || r.gear) emit('inventory');
  saveSoon();
  return r;
}
/** Clean a rewards object: drop zero/invalid entries, ints only. */
export function normalize(rw) {
  const r = {};
  if (!rw) return r;
  for (const k of ['gold', 'crystals', 'energy', 'xp']) { const v = Math.floor(rw[k] || 0); if (v > 0) r[k] = v; }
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
  return r;
}
/** Merge several rewards objects into one (for result screens). */
export function mergeRewards(...list) {
  const out = {};
  for (const rw of list) {
    if (!rw) continue;
    for (const k of ['gold', 'crystals', 'energy', 'xp']) if (rw[k]) out[k] = (out[k] || 0) + rw[k];
    for (const k of ['shards', 'items']) if (rw[k]) { out[k] ||= {}; for (const [id, n] of Object.entries(rw[k])) out[k][id] = (out[k][id] || 0) + n; }
    if (rw.gear) out.gear = [...(out.gear || []), ...rw.gear];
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
  h.shards -= need; h.unlocked = true; h.stars = E.UNLOCK_STARS[rarityOf(id)] || 1;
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
function gearBonus(id) {
  const h = peek(id); const t = { atk: 0, hp: 0, def: 0, crit: 0 };
  if (!h) return t;
  for (const slot of E.GEAR_SLOTS) {
    const u = h.gear?.[slot]; if (!u) continue;
    for (const [k, v] of Object.entries(gearStats(u))) t[k] += v;
  }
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
export function buyCostume(heroId, cid) {
  const c = defOf(heroId)?.costumes?.find(x => x.id === cid);
  if (!c) return fail('Kostüm bulunamadı');
  const h = ensureHero(heroId);
  if (!h.unlocked) return fail('Önce kahramanı aç');
  if (h.costumes.includes(cid)) return fail('Bu kostüme zaten sahipsin');
  if (!spend({ crystals: c.price?.crystals || 0, gold: c.price?.gold || 0 })) return false;
  h.costumes.push(cid);
  emit('costumeBought', { id: heroId, costume: cid });
  changed(heroId);
  return true;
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

// ------------------------------------------------------------------ event tracking
let lastMode = null;
on('battleStart', (d) => { lastMode = d?.mode ?? d?.config?.mode ?? null; });
on('battleEnd', (r) => {
  if (!r) return;
  const S = getS(); S.stats ||= { battles: 0, wins: 0, kills: 0 };
  const mode = r.mode ?? r.config?.mode ?? lastMode;
  if (r.quit && !r.win) { lastMode = null; return; }
  S.stats.battles++;
  if (r.win) { S.stats.wins++; progress('win', 1); }
  if (mode === 'worldboss') progress('worldboss', 1);
  if (mode === 'arena') progress('arena', 1);
  if (mode === 'tower' && r.win) progress('tower', 1);
  if (mode === 'story' && r.win) progress('story', 1);
  lastMode = null; saveSoon();
});
on('kill', () => { const S = getS(); S.stats ||= { battles: 0, wins: 0, kills: 0 }; S.stats.kills++; progress('kill', 1); });
on('heroUsedSkill', () => progress('skill', 1));
on('levelUp', (d) => progress('levelup', Math.max(1, d?.levels || 1)));
on('missionProgress', (d) => { if (d?.event) progress(d.event, d.n || 1); });
