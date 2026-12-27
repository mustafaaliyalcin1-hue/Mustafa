// NOVA LEJYON — economy tables (pure data, no logic, no imports).
// Owned by agent "economy". Logic lives in src/meta/progression.js.

// ---------------------------------------------------------------- currencies / energy
export const START = {
  gold: 5000, crystals: 300, energy: 120,
  items: { bio_cip: 30, beceri_kitabi: 6, kristal_toz: 20, enerji_icecegi: 2, sandik_kahraman: 1, sandik_gunluk: 1 },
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
// stars a hero has right after being unlocked, by rarity (1..5)
export const UNLOCK_STARS = [1, 1, 1, 1, 2, 3];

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

// ---------------------------------------------------------------- gear
export const GEAR_SLOTS = ['weapon', 'armor', 'ring', 'emblem'];
export const SLOT_NAMES = { weapon: 'Silah', armor: 'Zırh', ring: 'Yüzük', emblem: 'Amblem' };
export const RARITY_NAMES = ['', 'Sıradan', 'Nadir', 'Epik', 'Efsanevi', 'Kozmik'];
export const RARITY_COLORS = ['', '#9ca3af', '#22c55e', '#3b82f6', '#a855f7', '#f59e0b'];
export const GEAR_MAX_LVL = 10;
export const GEAR_UPGRADE_PER_LVL = 0.12;   // +12% of base stats per +1
export const GEAR_RARITY_MULT = [0, 1, 1.8, 3, 4.6, 7];
export const GEAR_DROP_WEIGHTS = [0, 50, 30, 14, 5, 1];
// base stat line per slot at rarity-mult 1
const SLOT_BASE = {
  weapon: { atk: 12, crit: 0.6 },
  armor:  { def: 10, hp: 80 },
  ring:   { crit: 1.5, atk: 5 },
  emblem: { hp: 120, def: 4, atk: 4 },
};
const GEAR_NAMES = {
  weapon: ['Eğitim Bıçağı', 'Plazma Hançer', 'Fırtına Kılıcı', 'Kuantum Kesici', 'Yıldız Çekirdeği Silahı'],
  armor:  ['Kumaş Yelek', 'Kevlar Zırh', 'Nano Zırh', 'Titan Göğüslük', 'Kozmik Örtü'],
  ring:   ['Bakır Yüzük', 'Gümüş Halka', 'Rün Yüzüğü', 'Nebula Halkası', 'Sonsuzluk Yüzüğü'],
  emblem: ['Çaylak Nişanı', 'Lejyon Arması', 'Kahraman Amblemi', 'Evren Mührü', 'Nova Amblemi'],
};
const GEAR_ICONS = { weapon: '🗡️', armor: '🛡️', ring: '💍', emblem: '🏅' };
const SLOT_CODE = { weapon: 'w', armor: 'a', ring: 'r', emblem: 'e' };
// GEAR_DEFS: { w1..w5, a1..a5, r1..r5, e1..e5 } → { id, name, slot, rarity, stats, icon, color, desc }
export const GEAR_DEFS = {};
for (const slot of GEAR_SLOTS) {
  for (let r = 1; r <= 5; r++) {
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
