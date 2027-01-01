// NOVA LEJYON v2 — balance helpers (owner: balance). Pure data/logic, Node-safe, no DOM, never throws at import.
//
// export function recommendedPower(level, teamSize = 3) → number   (delegates to meta/progression.js recommendedPower so the
//                                                                    story engine, events, modes and UI all agree)
// export const ENEMY_SCALE            — how enemy stats grow (mirrors battle.js; documentation + helpers below)
// export function enemyScale(level)   → stat multiplier of an enemy at `level`
// export function heroScale(level, stars, tier) → hero stat multiplier (mirrors economy.js SCALE)
// export function difficultyFor(missionIdOrLevel, teamPower?) → { level, recPower, ratio, label, color }
// export function tierFor(level)      → 'kolay'|'normal'|'zor'|'cok_zor'|'imkansiz' bands for a power ratio
// export const BALANCE_TARGETS        — goals measured by tools/balance.mjs (see its report)
// export const BALANCE_NOTES          — findings of the last balance pass (Turkish UI uses none of this; developer notes)
//
// story/engine.js calls BAL.recommendedPower(L) with ONE argument (enemy level) for every mission's recPower.
import * as P from '../meta/progression.js';
import * as E from './economy.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fin = (v, d) => (Number.isFinite(v) ? v : d);
const LEVEL_MAX = () => fin(E.LEVEL_MAX, 80);

/**
 * Enemy stat growth (battle.js enemyUnit): stats × (1 + perLevel·(level−1)); elites hp ×2.6 / atk ×1.3;
 * bosses hp ×0.6 / atk ×0.75 (integrator softening); mission difficulty / modifiers multiply on top.
 * Enemy heroes (arena / evil versions) use the hero formula via progression.heroStatsAt.
 */
export const ENEMY_SCALE = Object.freeze({
  perLevel: 0.09,
  elite: Object.freeze({ hp: 2.6, atk: 1.3 }),
  boss: Object.freeze({ hp: 0.6, atk: 0.75 }),
  maxStoryLevel: 120,
  note: 'Düşman statları seviye başına +%9 büyür; kahramanlar seviye başına +%8, yıldız başına +%15, kademe başına +%12.',
});

/** Enemy stat multiplier at a level (battle.js formula). */
export function enemyScale(level = 1) { return 1 + ENEMY_SCALE.perLevel * (Math.max(1, fin(+level, 1)) - 1); }

/**
 * battle.js mitigation: dmg = atk·mult·armorFactor(def). With the flat constant 100 a hero's defense makes incoming damage
 * vanish as levels rise (starter def ≈75 → ×0.58, Sv40 4★ K2 def ≈500 → ×0.17, Sv80 6★ K4 def ≈1700-3000 → ×0.03-0.06),
 * while hero hp grows ×7-23: at enemy level 120 a minion hit is ≈0.1 % of a late hero's hp (contract anchor: 3-4 % at level 1).
 */
export function armorFactor(def, K = 100) { const d = Math.max(0, fin(+def, 0)); return K / (K + d); }
/** Proposed level-scaled armor constant for battle.js (see BALANCE_NOTES): K = 100 × enemyScale(level of the attacker). */
export function proposedArmorK(level = 1) { return 100 * enemyScale(level); }

/** Hero stat multiplier (economy.js SCALE). */
export function heroScale(level = 1, stars = 1, tier = 1) {
  const S = E.SCALE || { level: 0.08, star: 0.15, tier: 0.12 };
  return (1 + S.level * (clamp(level, 1, LEVEL_MAX()) - 1)) * (1 + S.star * (clamp(stars, 1, 6) - 1)) * (1 + S.tier * (clamp(tier, 1, 4) - 1));
}

// local copy of progression.recommendedPower (used only if progression is missing/older), kept in sync by hand
function fallbackRec(enemyLevel, teamSize) {
  const L = clamp(Math.round(enemyLevel), 1, 150);
  const lv = clamp(L, 1, LEVEL_MAX());
  const tier = L > 80 ? 4 : lv > 70 ? 3 : lv > 60 ? 2 : 1;
  const stars = clamp(1 + Math.floor((L - 1) / 20), 1, 6);
  const extra = L > 80 ? 1 + 0.009 * (L - 80) + (L > 100 ? 0.012 * (L - 100) : 0) : 1;
  const sc = heroScale(lv, stars, tier) * extra;
  const W = E.POWER_W || { hp: 0.1, atk: 2, def: 1.5, crit: 20, spd: 10, skill: 25 };
  const cap = typeof E.skillCapAt === 'function' ? E.skillCapAt(lv) : Math.min(10, 2 + Math.floor(lv / 10));
  const skillLv = 4 * (clamp(cap, 1, fin(E.SKILL_MAX, 10)) - 1);
  const ref = 1200 * sc * W.hp + 120 * sc * W.atk + 60 * sc * W.def + (10 + 0.5 * (stars - 1)) * W.crit + 6 * W.spd + skillLv * W.skill;
  const early = 0.82 + 0.18 * Math.min(1, L / 40);
  return Math.round(ref * early * teamSize / 50) * 50;
}

/** Recommended TEAM power for enemies of `level` (1..150). Same numbers as progression.recommendedPower. */
export function recommendedPower(level = 1, teamSize = 3) {
  const L = Math.max(1, Math.round(fin(+level, 1)));
  const n = clamp(Math.round(fin(+teamSize, 3)), 1, 3);
  let v = null;
  try { v = P.recommendedPower?.(L, n); } catch (e) { v = null; }
  if (Number.isFinite(v) && v > 0) return Math.round(v);
  return fallbackRec(L, n);
}

/** Difficulty band of a power ratio (team power / recommended power). */
export const DIFFICULTY_BANDS = Object.freeze([
  Object.freeze({ id: 'kolay', min: 1.25, label: 'Kolay', color: '#5be37d' }),
  Object.freeze({ id: 'normal', min: 0.95, label: 'Dengeli', color: '#66e0ff' }),
  Object.freeze({ id: 'zor', min: 0.8, label: 'Zor', color: '#ffc94a' }),
  Object.freeze({ id: 'cok_zor', min: 0.65, label: 'Çok Zor', color: '#ff8a3d' }),
  Object.freeze({ id: 'imkansiz', min: 0, label: 'Neredeyse İmkânsız', color: '#ff4d5e' }),
]);
export function tierFor(ratio) {
  const r = fin(+ratio, 0);
  return DIFFICULTY_BANDS.find(b => r >= b.min) || DIFFICULTY_BANDS[DIFFICULTY_BANDS.length - 1];
}

// mission lookup without importing story/engine.js (engine imports this file): accepts a mission object, or uses
// globalThis.__NL_MISSION (not set by anyone; tests) — callers normally pass the mission object or a level.
function missionLevel(m) {
  if (!m || typeof m !== 'object') return null;
  const lv = (m.stages || []).map(s => fin(s?.enemyLevel, 0)).filter(x => x > 0);
  if (lv.length) return Math.max(...lv);
  return fin(m.enemyLevel, null);
}

/**
 * Difficulty for a mission (object with stages / enemyLevel / recPower) or a plain enemy level.
 * teamPower (optional, e.g. progression.teamPower()) → ratio + band.
 * Multi-stage missions get +5 % recommended power per extra stage (same as engine.missionRec).
 */
export function difficultyFor(missionOrLevel, teamPower) {
  let level = 1, rec = 0, stages = 1;
  if (typeof missionOrLevel === 'number') { level = Math.max(1, Math.round(missionOrLevel)); rec = recommendedPower(level); }
  else if (missionOrLevel && typeof missionOrLevel === 'object') {
    const m = missionOrLevel;
    level = Math.max(1, Math.round(missionLevel(m) || 1));
    stages = Math.max(1, (m.stages || []).length);
    rec = fin(m.recPower, 0) > 0 ? m.recPower : Math.round(recommendedPower(level) * (stages > 1 ? 1 + 0.05 * (stages - 1) : 1));
  } else { rec = recommendedPower(1); }
  const out = { level, stages, recPower: rec, ratio: null, band: null, label: '', color: '#9fb3c8' };
  if (Number.isFinite(teamPower) && teamPower > 0 && rec > 0) {
    out.ratio = Math.round((teamPower / rec) * 100) / 100;
    const b = tierFor(out.ratio);
    out.band = b.id; out.label = b.label; out.color = b.color;
  }
  return out;
}

/** Targets that tools/balance.mjs measures (win rate in headless sims with the bot pilot). */
export const BALANCE_TARGETS = Object.freeze({
  starterClearsSaga1Ch1: '1-1..1-4 kazanılmalı (başlangıç takımı, seviye 1)',
  midTeamSaga1Ch6: 'Sv40 4★ K2 takım: 1. destan 6. bölüm ≈ %70',
  lateTeamSaga4Finale: 'Sv80 6★ K4 ekipmanlı takım: s4-6-6 ≈ %50',
  classSpread: 'Üretilmiş sınıflar güce göre normalize edilmiş kazanma oranında birbirinin ±%15 içinde',
});

/** Developer notes from the last tools/balance.mjs pass (2026-12-28; tool bot, dt 0.05; see the tool's report for tables). */
export const BALANCE_NOTES = Object.freeze([
  'Başlangıç takımı (güç 2368): 1-1..1-4 %100 (1-4 boss sonu can %52); 1-8 %67, kule 10 ve ev1_m8 (Sv8-12) %0 — erken eğri doğru.',
  'Orta takım (Sv40 4★ K2, güç 16025): 1. destan 6. bölüm (Sv62-75, öneri oranı 0.80-1.01) %100, can %88-100 → hedef ≈%70 için çok kolay.',
  'Geç takım (Sv80 6★ K4 ekipman/ustalık/yetenek, güç 47628): s4-6-6 (5 aşama, Sv120) %100, can %98 → hedef ≈%50 için çok kolay.',
  'Kök neden (battle.js damage): sabit zırh sabiti 100 → kahraman savunması gelen hasarı seviye arttıkça siler (×0.58 → ×0.17 → ×0.03-0.06).',
  'Tarama: hedefler için düşman saldırısı ×~12 (orta, 6. bölüm %70) ve ×>16 (geç, s4-6-6 hâlâ %100) gerekirdi; öneri: K = proposedArmorK(saldıranın seviyesi).',
  'Sınıflar (güç-normalize, 36 koşu/sınıf): Büyücü sürekli en hızlı (%86-89, medyan sürenin 0.80-0.84 katı; %83 menzilli 10 m kombo),',
  'Destek sürekli en yavaş (%6-25, 1.16-1.26×; kitin 1/3ü şifa/kalkan/güçlendirme, gelen hasar yok denecek kadar az olduğundan boşa gidiyor).',
  'Duyarlılık: Büyücü saldırısı ×0.85 → oran 0.84→0.87; Destek ×1.3 → %22→%44. Küçük sayı değişiklikleri farkı kapatmıyor; sınıf dosyaları değiştirilmedi.',
  'Diğer 10 sınıf örnek seçimine göre ±%20 oynuyor (gürültü); sağlam sapma yalnız Büyücü (+) ve Destek (−).',
]);
