// NOVA LEJYON — economy tables (pure data, no logic, no imports).
// Owned by agent "economy" (v1) / "economy-v2". Logic lives in src/meta/progression.js.
//
// ------------------------------------------------------------------ v2 BALANCE NOTES (enemy level up to 120)
// Enemies scale linearly ×(1 + 0.09·(lv-1)) in battle.js → L60 ×6.3, L80 ×8.1, L100 ×9.9, L120 ×11.7.
// Heroes (v1 core, unchanged): ×(1+0.08·(L-1)) × (1+0.15·(★-1)) × (1+0.12·(T-1)) → L60/4★/T1 ×8.3, L80/6★/T4 ×17.4.
// v2 adds four multiplicative layers on top so end-game content (enemy L100-120) is reachable but needs investment:
//   • Talents (talents.js tree, 18 nodes, 36 points): points = ⌊level/5⌋ + mastery level (max 16 + 10 = 26); typically +20-35 % stats.
//   • Mastery (Ustalık 0-10, earned by fighting with that hero): +1 % hp/atk/def per level (max +10 %), rewards at every
//     level (gold, Biyo-Çip, crystals, shards, Çağrı Bileti, Tier Çekirdeği, titles, the gizli costume at 10) and talent points.
//   • Gear grows with its wearer: hp/atk/def lines × (1 + GEAR_HERO_LEVEL_SCALE·(L-1)) (×2.58 at L80); new rarity-6 "Ebedi" gear
//     (×10 lines, Ebedi Sandık / hard content only). A full +10 Kozmik/Ebedi set adds ≈ +35-60 % atk at L80.
//   • Costume bonuses (+3..+8 %) from 10 costume tiers.
// Measured hero power (heroStats().power): L1 ≈ 0.7-1.1k (starter team ≈ 2.4k) · L60/4★/T2 + some gear/talents ≈ 7-10k ·
// L80/6★/T4 without extras ≈ 8.8-13.5k · fully built (+10 Kozmik gear, Ustalık 10, 26 talent points) ≈ 15-21k (Ebedi gear +1.8k).
// recommendedPower(enemyLevel) (TEAM of 3) for content authors: L1 ≈ 2.0k, L20 ≈ 4.7k, L40 ≈ 8.7k, L60 ≈ 13k, L80 ≈ 21k,
// L100 ≈ 29k, L120 ≈ 41k ⇒ a bare max-level team (26-40k) handles ~L100; L110-120 needs talents + mastery + good gear (45-64k).
// Summons: crystals only come from play (login, missions, events) — about 250-400 per day ⇒ ~1 summon/day, 10-pull every ~9 days.

// ---------------------------------------------------------------- currencies / energy
export const START = {
  gold: 5000, crystals: 300, energy: 120,
  items: { bio_cip: 30, beceri_kitabi: 6, kristal_toz: 20, enerji_icecegi: 2, sandik_kahraman: 1, sandik_gunluk: 1, cagri_bileti: 5 },
  gear: ['w1', 'a1'],                       // starter gear (one common weapon + armor)
  shards: { okcu: 12, demirgul: 8 },         // a head start toward the first unlocks
  starterStars: { vektor: 2 },               // starters get 1 star unless listed here
};
export const ENERGY_MAX = 120;
export const ENERGY_REGEN_MS = 3 * 60 * 1000;   // +1 energy per 3 min
export const ENERGY_CAP_HARD = 999;              // drinks/refills may overflow ENERGY_MAX up to this
export const ARENA_DAILY_TICKETS = 5;

// ---------------------------------------------------------------- hero levels
export const LEVEL_MAX = 80;
export const TIER_MAX = 4;
export const STAR_MAX = 6;
// level cap by tier (index = tier)
export const TIER_LEVEL_CAP = [0, 60, 70, 80, 80];
// Gold + Biyo-Çip to go from `level` to `level+1`.
export function levelCostAt(level) {
  return { gold: 80 + level * level * 6, items: { bio_cip: Math.ceil(level / 10) } };
}
// XP needed to go from `level` to `level+1` (battle XP levels heroes for free).
export function xpToNextAt(level) { return 60 + level * 25; }

// ---------------------------------------------------------------- stars (index = TARGET star)
export const STAR_COSTS = [null, null,
  { shards: 20, gold: 2000 },
  { shards: 40, gold: 10000 },
  { shards: 80, gold: 40000 },
  { shards: 120, gold: 100000 },
  { shards: 200, gold: 250000 },
];
// stars a hero has right after being unlocked, by rarity (1..5) — v1 hand-made heroes (index 6 for completeness)
export const UNLOCK_STARS = [1, 1, 1, 1, 2, 3, 3];
// generated heroes (rarity 1..6; their base stats already scale with rarity)
export const GEN_UNLOCK_STARS = [1, 1, 1, 1, 1, 2, 3];
// hero rarity 1..6 (v2). NOTE: RARITY_NAMES / RARITY_COLORS further below are GEAR rarities (v1, kept).
export const HERO_RARITY_NAMES = ['', 'Yaygın', 'Nadir', 'Epik', 'Efsanevi', 'Mitik', 'Kozmik'];
export const HERO_RARITY_COLORS = ['', '#9ca3af', '#22c55e', '#3b82f6', '#a855f7', '#f59e0b', '#f43f5e'];

// ---------------------------------------------------------------- tiers (index = TARGET tier)
export const TIER_COSTS = [null, null,
  { level: 60, gold: 50000, items: { tier_cekirdek: 5, bio_cip: 40 } },
  { level: 70, gold: 150000, items: { tier_cekirdek: 15, bio_cip: 80 } },
  { level: 80, gold: 400000, items: { tier_cekirdek: 40, kristal_toz: 100 } },
];

// ---------------------------------------------------------------- skills
export const SKILL_MAX = 10;
// max skill level allowed by hero level: L1 → 2, L10 → 3 … L80 → 10
export function skillCapAt(heroLevel) { return Math.min(SKILL_MAX, 2 + Math.floor(heroLevel / 10)); }
// cost to go from `lv` to `lv+1` (idx 3 = ultimate costs double)
export function skillCostAt(lv, isUlt) {
  const m = isUlt ? 2 : 1;
  return { gold: 500 * lv * lv * m, items: { beceri_kitabi: lv * m } };
}
export const SKILL_MULT_PER_LV = 0.1;            // +10% skill damage per level above 1

// ---------------------------------------------------------------- stat scaling (CONTRACT addendum)
export const SCALE = { level: 0.08, star: 0.15, tier: 0.12, critPerStar: 0.5, critCap: 75, spdCap: 12 };
// power = round(hp*0.1 + atk*2 + def*1.5 + crit*20 + spd*10 + (skill levels above 1)*25)
export const POWER_W = { hp: 0.1, atk: 2, def: 1.5, crit: 20, spd: 10, skill: 25 };

// ---------------------------------------------------------------- items
export const ITEMS = {
  bio_cip:        { id: 'bio_cip', name: 'Biyo-Çip', icon: '🧬', color: '#22d3ee', rarity: 1, kind: 'material',
                    desc: 'Kahramanların hücre kapasitesini artıran biyo-mühendislik çipi. Seviye atlatmada kullanılır.' },
  beceri_kitabi:  { id: 'beceri_kitabi', name: 'Beceri Kitabı', icon: '📘', color: '#60a5fa', rarity: 2, kind: 'material',
                    desc: 'Savaş tekniklerinin şifrelendiği veri kitabı. Yetenek ve özel saldırı geliştirmede kullanılır.' },
  kristal_toz:    { id: 'kristal_toz', name: 'Kristal Tozu', icon: '✨', color: '#c084fc', rarity: 2, kind: 'material',
                    desc: 'Evren kristallerinden elde edilen toz. Ekipmanları +10\'a kadar güçlendirir.' },
  tier_cekirdek:  { id: 'tier_cekirdek', name: 'Tier Çekirdeği', icon: '💠', color: '#f59e0b', rarity: 4, kind: 'material',
                    desc: 'Kahramanın genetik sınırlarını aşmasını sağlayan nadir enerji çekirdeği. Tier yükseltmede kullanılır.' },
  enerji_icecegi: { id: 'enerji_icecegi', name: 'Enerji İçeceği', icon: '🥤', color: '#34d399', rarity: 2, kind: 'consumable',
                    desc: 'Kullanınca 60 enerji verir.', use: { energy: 60 } },
  altin_kesesi:   { id: 'altin_kesesi', name: 'Altın Kesesi', icon: '💰', color: '#fbbf24', rarity: 2, kind: 'consumable',
                    desc: 'Kullanınca 5.000 altın verir.', use: { gold: 5000 } },
  arena_bileti:   { id: 'arena_bileti', name: 'Arena Bileti', icon: '🎫', color: '#f87171', rarity: 2, kind: 'consumable',
                    desc: 'Kullanınca 1 arena bileti verir.', use: { tickets: 1 } },
  sandik_gunluk:  { id: 'sandik_gunluk', name: 'Günlük Sandık', icon: '📦', color: '#a3e635', rarity: 1, kind: 'chest',
                    desc: 'Altın, Biyo-Çip ve rastgele kahraman parçaları içerir.' },
  sandik_kahraman:{ id: 'sandik_kahraman', name: 'Kahraman Sandığı', icon: '🎁', color: '#38bdf8', rarity: 3, kind: 'chest',
                    desc: 'Rastgele bir kahramanın 6-10 parçasını ve altın içerir.' },
  sandik_kozmik:  { id: 'sandik_kozmik', name: 'Kozmik Sandık', icon: '🌌', color: '#e879f9', rarity: 5, kind: 'chest',
                    desc: 'Efsanevi ve kozmik kahramanlardan 5-10 parça ile kristal içerir.' },
  sandik_ekipman: { id: 'sandik_ekipman', name: 'Ekipman Sandığı', icon: '🧰', color: '#fb923c', rarity: 3, kind: 'chest',
                    desc: 'Rastgele bir ekipman (Nadir veya daha iyi) ve Kristal Tozu içerir.' },
};

// Chest contents. shards: { pool, amount:[min,max], bias } · gold/crystals:[min,max] · items:{id:[min,max]} · gear:{count,min,max,bias}
export const CHESTS = {
  sandik_gunluk:   { gold: [300, 800], items: { bio_cip: [2, 5] }, shards: { pool: 'all', amount: [2, 4], bias: 0 } },
  sandik_kahraman: { gold: [500, 1500], shards: { pool: 'common', amount: [6, 10], bias: 0.2 } },
  sandik_kozmik:   { crystals: [20, 60], shards: { pool: 'rare', amount: [5, 10], bias: 0.6 } },
  sandik_ekipman:  { items: { kristal_toz: [5, 10] }, gear: { count: 1, min: 2, max: 5, bias: 0.25 } },
};

// ---------------------------------------------------------------- v2 currencies & chests
// Çağrı Bileti / Etkinlik Jetonu are inventory items (kind 'currency') so grant/spend/canAfford/describeRewards handle them.
Object.assign(ITEMS, {
  cagri_bileti:    { id: 'cagri_bileti', name: 'Çağrı Bileti', icon: '🎟️', color: '#f0abfc', rarity: 3, kind: 'currency',
                     desc: 'Çağrı Kapısı\'nda kristal yerine kullanılır: 1 bilet = 1 çağrı, 10 bilet = 10\'lu çağrı.' },
  etkinlik_jetonu: { id: 'etkinlik_jetonu', name: 'Etkinlik Jetonu', icon: '🏵️', color: '#fb7185', rarity: 3, kind: 'currency',
                     desc: 'Haftalık etkinlik görevlerinden kazanılır; etkinlik mağazasında özel kostüm, parça ve eşyalarla takas edilir.' },
  sandik_ebedi:    { id: 'sandik_ebedi', name: 'Ebedi Sandık', icon: '🏺', color: '#f43f5e', rarity: 6, kind: 'chest',
                     desc: 'Kozmik veya Ebedi nadirlikte bir ekipman, bol Kristal Tozu ve Tier Çekirdeği içerir.' },
});
CHESTS.sandik_ebedi = { items: { kristal_toz: [20, 40], tier_cekirdek: [1, 3] }, gear: { count: 1, min: 5, max: 6, bias: 0.4 } };

// The 12 hero classes (same ids/order as data/classmap.js; duplicated here so this file stays import-free).
export const CLASS_CHEST_INFO = {
  kozmik: ['Kozmik', '#a855f7'], tanrisal: ['Tanrısal', '#facc15'], efsanevi: ['Efsanevi', '#f59e0b'], superguclu: ['Süper Güçlü', '#ef4444'],
  teknolojik: ['Teknolojik', '#38bdf8'], buyucu: ['Büyücü', '#818cf8'], mutant: ['Mutant', '#22c55e'], uzayli: ['Uzaylı', '#14b8a6'],
  boyutlar: ['Boyutlar Arası', '#ec4899'], savasci: ['Savaşçı', '#f97316'], destek: ['Destek', '#4ade80'], hiz: ['Hız Uzmanı', '#eab308'],
};
/** Class shard chest id: sandik_<cls> (the Kozmik class uses sandik_kozmik_sinif — 'sandik_kozmik' is the v1 Kozmik Sandık). */
export function classChestId(cls) { return 'sandik_' + cls + (ITEMS['sandik_' + cls] && !ITEMS['sandik_' + cls].cls ? '_sinif' : ''); }
export const CLASS_CHEST_IDS = [];
for (const [cls, [name, color]] of Object.entries(CLASS_CHEST_INFO)) {
  const id = classChestId(cls);
  CLASS_CHEST_IDS.push(id);
  ITEMS[id] = { id, name: `${name} Sınıf Sandığı`, icon: '🗃️', color, rarity: 4, kind: 'chest', cls,
    desc: `${name} sınıfından rastgele bir kahramanın 8-14 parçasını ve altın içerir. Kilitli kahramanlar daha olası.` };
  CHESTS[id] = { gold: [800, 2000], shards: { pool: 'class:' + cls, amount: [8, 14], bias: 0.3 } };
}

// ---------------------------------------------------------------- v2 summon (Çağrı Kapısı) — in-game currencies only
// Probability of each hero rarity per pull (sums to 1).
export const SUMMON_ODDS = { 1: 0.38, 2: 0.30, 3: 0.18, 4: 0.09, 5: 0.04, 6: 0.01 };
export const SUMMON_PITY = 60;              // a rarity ≥ 5 hero is guaranteed within 60 pulls
export const SUMMON_PITY_RARITY = 5;
export const SUMMON_TEN_MIN_RARITY = 3;     // a 10-pull always contains at least one Epik (3) or better
export const SUMMON_COST = { crystals: { 1: 300, 10: 2700 }, cagri_bileti: { 1: 1, 10: 10 } };
export const SUMMON_FEATURED_RATE = 0.5;    // on a featured banner, a pull of a featured hero's rarity is that hero 50 % of the time
// duplicate (already owned) hero → shards of that hero, by rarity
export const SUMMON_DUP_SHARDS = [0, 8, 10, 12, 15, 20, 25];
export const SUMMON_HISTORY_MAX = 50;

// ---------------------------------------------------------------- v2 mastery (Ustalık 0..10)
// cumulative mastery XP needed for each level (index = level)
export const MASTERY_XP = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000];
export const MASTERY_MAX = 10;
// mastery XP per battle for each team hero: win base + per star, loss consolation; boss/world boss/tower bonus on wins
export const MASTERY_GAIN = { win: 60, perStar: 15, loss: 20, bossBonus: 25 };
export const MASTERY_STAT_PER_LV = 0.01;    // +1 % hp/atk/def per mastery level
// cumulative talent points from mastery (index = mastery level)
export const MASTERY_TALENT_POINTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];   // 1 per mastery level (same rule as talents.js talentPointsFor)
// reward at each mastery level. `selfShards` = shards of the hero itself, `title` uses {name}, `gizli` = the hero's gizli
// costume when its unlock is { mastery: n ≤ level } (resolved by progression.js).
export const MASTERY_REWARDS = [null,
  { gold: 3000 },
  { items: { bio_cip: 10 } },
  { crystals: 50 },
  { selfShards: 10, gold: 5000 },
  { title: '{name} Kalfası', items: { beceri_kitabi: 5 } },
  { items: { cagri_bileti: 1, kristal_toz: 20 } },
  { crystals: 100 },
  { items: { tier_cekirdek: 3 } },
  { selfShards: 20, items: { cagri_bileti: 2 } },
  { gizli: true, title: '{name} Ustası', crystals: 200 },
];

// ---------------------------------------------------------------- v2 talents
export const TALENT_LEVELS_PER_POINT = 5;   // 1 talent point per 5 hero levels
export function talentResetCost(spent) { return { gold: 1000 + 750 * spent }; }

// ---------------------------------------------------------------- v2 costumes
// tokens for an etkinlik costume, bought through the event shop while its event runs (see progression.unlockCostume)
export const EVENT_COSTUME_TOKENS = 300;

// ---------------------------------------------------------------- gear
export const GEAR_SLOTS = ['weapon', 'armor', 'ring', 'emblem'];
export const SLOT_NAMES = { weapon: 'Silah', armor: 'Zırh', ring: 'Yüzük', emblem: 'Amblem' };
export const RARITY_NAMES = ['', 'Sıradan', 'Nadir', 'Epik', 'Efsanevi', 'Kozmik', 'Ebedi'];
export const RARITY_COLORS = ['', '#9ca3af', '#22c55e', '#3b82f6', '#a855f7', '#f59e0b', '#f43f5e'];
export const GEAR_MAX_LVL = 10;
export const GEAR_UPGRADE_PER_LVL = 0.12;   // +12% of base stats per +1
export const GEAR_RARITY_MULT = [0, 1, 1.8, 3, 4.6, 7, 10];
export const GEAR_DROP_WEIGHTS = [0, 50, 30, 14, 5, 1, 0.25];   // rarity 6 only rolls when max ≥ 6 is asked for
export const GEAR_RARITY_MAX = 6;
// v2: gear hp/atk/def lines grow with the wearer's level (see notes at the top)
export const GEAR_HERO_LEVEL_SCALE = 0.02;
// base stat line per slot at rarity-mult 1
const SLOT_BASE = {
  weapon: { atk: 12, crit: 0.6 },
  armor:  { def: 10, hp: 80 },
  ring:   { crit: 1.5, atk: 5 },
  emblem: { hp: 120, def: 4, atk: 4 },
};
const GEAR_NAMES = {
  weapon: ['Eğitim Bıçağı', 'Plazma Hançer', 'Fırtına Kılıcı', 'Kuantum Kesici', 'Yıldız Çekirdeği Silahı', 'Ebedi Yarık Kılıcı'],
  armor:  ['Kumaş Yelek', 'Kevlar Zırh', 'Nano Zırh', 'Titan Göğüslük', 'Kozmik Örtü', 'Ebedi Nova Zırhı'],
  ring:   ['Bakır Yüzük', 'Gümüş Halka', 'Rün Yüzüğü', 'Nebula Halkası', 'Sonsuzluk Yüzüğü', 'Ebedi Zaman Halkası'],
  emblem: ['Çaylak Nişanı', 'Lejyon Arması', 'Kahraman Amblemi', 'Evren Mührü', 'Nova Amblemi', 'Ebedi Lejyon Mührü'],
};
const GEAR_ICONS = { weapon: '🗡️', armor: '🛡️', ring: '💍', emblem: '🏅' };
const SLOT_CODE = { weapon: 'w', armor: 'a', ring: 'r', emblem: 'e' };
// GEAR_DEFS: { w1..w6, a1..a6, r1..r6, e1..e6 } → { id, name, slot, rarity, stats, icon, color, desc }
export const GEAR_DEFS = {};
for (const slot of GEAR_SLOTS) {
  for (let r = 1; r <= GEAR_RARITY_MAX; r++) {
    const id = SLOT_CODE[slot] + r;
    const stats = {};
    for (const [k, v] of Object.entries(SLOT_BASE[slot])) stats[k] = Math.round(v * GEAR_RARITY_MULT[r] * 10) / 10;
    GEAR_DEFS[id] = {
      id, slot, rarity: r, name: GEAR_NAMES[slot][r - 1], stats, icon: GEAR_ICONS[slot], color: RARITY_COLORS[r],
      desc: `${RARITY_NAMES[r]} ${SLOT_NAMES[slot].toLowerCase()}. +${GEAR_MAX_LVL} seviyeye kadar güçlendirilebilir.`,
    };
  }
}
// cost to go from +lvl to +lvl+1
export function gearUpgradeCostAt(lvl, rarity) {
  return { gold: 300 * (lvl + 1) * rarity, items: { kristal_toz: (lvl + 1) * rarity } };
}
// kristal_toz refunded when salvaging a gear piece
export function gearSalvageAt(lvl, rarity) { return { gold: 200 * rarity, items: { kristal_toz: 2 * rarity + Math.floor(lvl * (lvl + 1) * rarity / 4) } }; }

// ---------------------------------------------------------------- login (7-day cycle)
// Day 7 also gives `featuredShards` shards of a featured hero (resolved by progression.js).
export const LOGIN_BASE = [
  { day: 1, label: '1. Gün', rewards: { gold: 3000 } },
  { day: 2, label: '2. Gün', rewards: { items: { bio_cip: 10 } } },
  { day: 3, label: '3. Gün', rewards: { crystals: 50 } },
  { day: 4, label: '4. Gün', rewards: { items: { sandik_kahraman: 1, beceri_kitabi: 3 } } },
  { day: 5, label: '5. Gün', rewards: { gold: 8000, items: { kristal_toz: 15 } } },
  { day: 6, label: '6. Gün', rewards: { crystals: 100, items: { enerji_icecegi: 2 } } },
  { day: 7, label: '7. Gün — Büyük Ödül', big: true, featuredShards: 20,
    rewards: { crystals: 300, gold: 10000, items: { sandik_kozmik: 1, tier_cekirdek: 2 } } },
];

// ---------------------------------------------------------------- daily missions
// event keys tracked by progression.js:
//  login · win (any battle won) · kill (per enemy) · skill (per skill/ult used) · levelup (per hero level gained)
//  worldboss (world boss battle) · arena (arena battle) · tower (tower floor won) · story (story stage won) · claimed (bonus)
export const MISSIONS = [
  { id: 'm_giris',   name: 'Giriş Yap',                 desc: 'Bugün oyuna giriş yap.',                   goal: 1,  event: 'login',     reward: { gold: 1000 } },
  { id: 'm_zafer',   name: '3 Savaş Kazan',             desc: 'Herhangi bir modda 3 savaş kazan.',         goal: 3,  event: 'win',       reward: { gold: 3000, items: { bio_cip: 5 } } },
  { id: 'm_dusman',  name: '50 Düşman Yen',             desc: 'Savaşlarda toplam 50 düşman yen.',          goal: 50, event: 'kill',      reward: { gold: 2000, items: { kristal_toz: 5 } } },
  { id: 'm_yetenek', name: '10 Özel Yetenek Kullan',    desc: 'Savaşta 10 kez yetenek veya ultimate kullan.', goal: 10, event: 'skill',  reward: { items: { beceri_kitabi: 2 } } },
  { id: 'm_seviye',  name: 'Kahraman Seviye Atlat',     desc: 'Herhangi bir kahramanın seviyesini yükselt.', goal: 1, event: 'levelup',  reward: { gold: 1000, items: { bio_cip: 5 } } },
  { id: 'm_boss',    name: 'Dünya Bossuna Saldır',      desc: 'Dünya Bossu ile 1 kez savaş.',              goal: 1,  event: 'worldboss', reward: { crystals: 30 } },
  { id: 'm_arena',   name: 'Arenada Savaş',             desc: 'Arenada 1 maç yap.',                        goal: 1,  event: 'arena',     reward: { gold: 1000, crystals: 20 } },
  { id: 'm_kule',    name: 'Kuleye Çık',                desc: 'Sonsuz Kule\'de 1 kat temizle.',            goal: 1,  event: 'tower',     reward: { items: { kristal_toz: 10 } } },
  { id: 'm_hikaye',  name: 'Hikâye Aşaması Tamamla',    desc: 'Hikâye modunda 2 aşama kazan.',             goal: 2,  event: 'story',     reward: { energy: 30, items: { bio_cip: 5 } } },
  { id: 'm_hepsi',   name: 'Tüm Görevler',              desc: 'Diğer tüm günlük görevlerin ödülünü al.',    goal: 9,  event: 'claimed',   bonus: true,
    reward: { crystals: 100, items: { sandik_kahraman: 1 } } },
];
