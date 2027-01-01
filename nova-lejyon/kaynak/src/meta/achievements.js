// NOVA LEJYON — achievements (agent "achievements"). CONTRACT_V2.md §10.
// Pure logic + the 'achievements' screen. No DOM at import; node-testable.
//
// API
//   ACHIEVEMENTS: [{ id, cat, tier, name, desc, goal, stat, hidden?, hint?, reward, title? }]  (≈300)
//   ACH {id: def} · CATEGORIES [{id, name, icon}] · TIER_INFO {tier: {name, color, rank}}
//   achState(id) → { id, p, goal, done, claimed, hidden, revealed } | null
//   claimAch(id) → granted rewards (+ costume:{hero,id,name}, title) | null (achLastError() = Turkish reason)
//   claimAll() → merged rewards | null · claimableCount(cat?) · completion() → {done,total,pct,claimed,byCat}
//   titles() → [{title, ach}] · currentTitle() · setTitle(title|null) → bool
//   bump(stat, n=1) / setMax(stat, v) — let other modules feed custom counters · statValue(stat) · checkAll(quiet)
//   GIZLI_COSTUME_ACH {heroId: achId} — which achievement awards a hero's 'gizli' costume
//   achievementRows(cat, filter) — display rows used by the screen (also handy for tests)
// Save: getS().ach = { v, c:{stat:n}, sets:{name:{key:1}}, done:{id:ts}, claimed:{id:ts}, title }
// Emits: 'achievementDone' {id, name, tier, cat, quiet} · 'achievementClaimed' {id, rewards} · 'costumeUnlocked' {id, costume, source}
//
// Listened events + payloads (all optional fields; unknown extra fields ignored):
//   battleStart {config?, team?:[heroId]}            battleEnd Result {win, stars, time, kills, damageDealt, bossDamage, heroHpLeft[], quit, waves, mode, team[]}
//   kill {enemyId, boss, kind:'minion'|'elite'|'boss', side}   heroUsedSkill {heroId, skillId, ult}  (battle.js + skills.js both emit → deduped)
//   heroUnlocked {id}  levelUp {id, level}  starUp {id, stars}  tierUp {id, tier}  masteryUp {id, lv|level}
//   costumeBought {id, costume}  costumeChanged {id, costume}  summon {count?, results?:[{id|heroId, rarity?}] | heroes?:[id]}
//   missionCleared {id, stars, saga?}  missionRevealed {id}  endingReached {saga?, ending:'A'|'B'|'gizli'}
//   reaction {id, srcUnit?} (also polled from elements.reactionLog during/after battles)  parry {side}  teamUlt {heroes}
//   teamAssist {heroId, slot}  heroRevived {heroId}|{ids:[]}  heroHeavy {heroId}  heroFly {on}  battleWave {wave}
//   exploreChest {map, id}  exploreSecret {map, id}  questDone {id}  propBroken {kind, byHero}  achStat {stat, n?, max?}
import * as Ev from '../core/events.js';
import * as Save from '../core/save.js';
import * as P from './progression.js';
import * as HD from '../data/heroes.js';
import * as RO from '../data/roster.js';
import * as EL from '../combat/elements.js';
import * as Shell from '../ui/shell.js';
import * as PT from '../ui/portraits.js';
import * as Dom from '../ui/dom.js';
import * as AU from '../audio/audio.js';

const getS = () => Save.getS?.() || Save.S || {};
const saveSoon = () => { try { Save.saveSoon?.(); } catch {} };
const emit = (n, d) => { try { Ev.emit?.(n, d); } catch {} };
const safe = (fn, fb) => { try { const v = fn(); return v === undefined ? fb : v; } catch { return fb; } };
const hasDOM = () => typeof document !== 'undefined';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** 12500 → "12.500" (Turkish thousands separator, no ICU dependency) */
export function fmtN(n) { const s = String(Math.floor(Math.abs(+n || 0))); return (n < 0 ? '-' : '') + s.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

// ------------------------------------------------------------------ static tables
export const CATEGORIES = [
  { id: 'Savaş', name: 'Savaş', icon: '⚔' },
  { id: 'Koleksiyon', name: 'Koleksiyon', icon: '◈' },
  { id: 'Hikâye', name: 'Hikâye', icon: '📜' },
  { id: 'Keşif', name: 'Keşif', icon: '🧭' },
  { id: 'Kostüm', name: 'Kostüm', icon: '👘' },
  { id: 'Ustalık', name: 'Ustalık', icon: '✦' },
  { id: 'Gizli', name: 'Gizli', icon: '?' },
];
export const TIER_INFO = {
  'bronz': { name: 'Bronz', color: '#d08a4c', rank: 1 },
  'gümüş': { name: 'Gümüş', color: '#cbd5e1', rank: 2 },
  'altın': { name: 'Altın', color: '#ffc94a', rank: 3 },
  'platin': { name: 'Platin', color: '#7dd3fc', rank: 4 },
};
const TIER_REWARD = {
  'bronz': { gold: 3000, crystals: 15 },
  'gümüş': { gold: 8000, crystals: 40, items: { bio_cip: 5 } },
  'altın': { gold: 20000, crystals: 100, items: { beceri_kitabi: 3 } },
  'platin': { gold: 50000, crystals: 250, items: { tier_cekirdek: 2, sandik_kahraman: 1 } },
};
const LADDER_TIERS = { 1: ['altın'], 2: ['gümüş', 'altın'], 3: ['bronz', 'gümüş', 'altın'], 4: ['bronz', 'gümüş', 'altın', 'platin'], 5: ['bronz', 'gümüş', 'altın', 'platin', 'platin'] };
const CLASS_LIST = [['kozmik', 'Kozmik'], ['tanrisal', 'Tanrısal'], ['efsanevi', 'Efsanevi'], ['superguclu', 'Süper Güçlü'], ['teknolojik', 'Teknolojik'],
  ['buyucu', 'Büyücü'], ['mutant', 'Mutant'], ['uzayli', 'Uzaylı'], ['boyutlar', 'Boyutlar Arası'], ['savasci', 'Savaşçı'], ['destek', 'Destek'], ['hiz', 'Hız Uzmanı']];
const REACTION_NAMES = { elektrosok: 'Elektroşok', parcalanma: 'Parçalanma', buhar: 'Buhar Patlaması', orman_yangini: 'Orman Yangını', yokolus: 'Yokoluş',
  zehir_alevi: 'Zehir Alevi', asiri_yuk: 'Aşırı Yük', kara_yildiz: 'Kara Yıldız', rezonans: 'Rezonans', super_iletken: 'Süper İletken', anlik_donma: 'Anlık Donma',
  tutulma: 'Tutulma', gunes_patlamasi: 'Güneş Patlaması', toksik_bataklik: 'Toksik Bataklık', zaman_kirigi: 'Zaman Kırığı', kaos_dalgasi: 'Kaos Dalgası' };
const reactionIds = () => { const ids = safe(() => EL.REACTION_IDS, null); return Array.isArray(ids) && ids.length ? ids : Object.keys(REACTION_NAMES); };
const reactionName = (id) => REACTION_NAMES[id] || safe(() => EL.REACTION_BY_ID?.[id]?.name, null) || id;
const COSTUME_TIERS = ['base', 'gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis', 'etkinlik', 'animasyonlu', 'gizli'];
const ROSTER_LIST = (() => { const r = safe(() => RO.ROSTER, []); return Array.isArray(r) ? r.filter(x => x && x.id) : []; })();
const HAND_IDS = new Set(ROSTER_LIST.map(r => r.id));

// ------------------------------------------------------------------ definitions
export const ACHIEVEMENTS = [];
export const ACH = {};
export const GIZLI_COSTUME_ACH = {};
function add(def) {
  if (ACH[def.id]) { console.warn('[achievements] duplicate id', def.id); return; }
  def.reward = def.reward || { ...TIER_REWARD[def.tier] };
  if (def.title === true) def.title = def.name;
  ACHIEVEMENTS.push(def); ACH[def.id] = def;
  const ch = def.reward.costume;
  if (ch?.hero && (ch.tier || 'gizli') === 'gizli' && !GIZLI_COSTUME_ACH[ch.hero]) GIZLI_COSTUME_ACH[ch.hero] = def.id;
}
/** steps: [[goal, name], …]; desc(goalText, goal) */
function ladder(cat, prefix, stat, steps, desc, opts = {}) {
  const tiers = opts.tiers || LADDER_TIERS[steps.length] || LADDER_TIERS[4];
  steps.forEach(([goal, name], i) => {
    const tier = tiers[Math.min(i, tiers.length - 1)];
    add({ id: `${prefix}_${i + 1}`, cat, tier, name, desc: desc(fmtN(goal), goal), goal, stat,
      title: tier === 'platin' && opts.titles !== false ? name : undefined });
  });
}

// ---- Savaş
ladder('Savaş', 'sav_kill', 'kills', [[50, 'İlk Av'], [500, 'Avcı'], [2500, 'Kıyıcı'], [10000, 'Lejyon Kâbusu']], n => `${n} düşman yen.`);
ladder('Savaş', 'sav_win', 'wins', [[10, 'İlk Zaferler'], [100, 'Muzaffer'], [500, 'Zafer Ustası'], [2000, 'Yenilmez Komutan']], n => `${n} savaş kazan.`);
ladder('Savaş', 'sav_battle', 'battles', [[25, 'Acemi Er'], [250, 'Savaş Gazisi'], [1000, 'Cephe Kurdu'], [3000, 'Sonsuz Savaşçı']], n => `${n} savaşı sonuna kadar oyna.`);
ladder('Savaş', 'sav_boss', 'bossKills', [[1, 'Dev Avcısı'], [25, 'Boss Kırıcı'], [100, 'Titan Yıkıcı'], [400, 'Efsane Katili']], n => `${n} boss yen.`);
ladder('Savaş', 'sav_elite', 'eliteKills', [[10, 'Seçkin Rakip'], [100, 'Seçkin Avcı'], [400, 'Elit Kıyımı'], [1500, 'Seçkinlerin Korkusu']], n => `${n} elit düşman yen.`);
ladder('Savaş', 'sav_perfect', 'perfect', [[10, 'Üç Yıldız'], [100, 'Kusursuz Taktik'], [500, 'Yıldız Koleksiyoncusu'], [1500, 'Mükemmeliyetçi']], n => `${n} savaşı 3 yıldızla kazan.`);
ladder('Savaş', 'sav_dmg', 'dmgTotal', [[100000, 'Ağır Darbe'], [1000000, 'Yıkım Dalgası'], [10000000, 'Hasar Fırtınası'], [100000000, 'Kozmik Yıkım']], n => `Toplam ${n} hasar ver.`);
ladder('Savaş', 'sav_dmgmax', 'dmgMax', [[20000, 'Güçlü Vuruş'], [100000, 'Sarsıcı Güç'], [500000, 'Felaket Gücü'], [2000000, 'Evren Sarsan']], n => `Tek bir savaşta ${n} hasar ver.`);
ladder('Savaş', 'sav_fast', 'fastWins', [[5, 'Hızlı Bitiriş'], [50, 'Yıldırım Harekâtı'], [200, 'Şimşek Taktiği'], [800, 'Zamanın Ötesinde']], n => `${n} savaşı 45 saniyeden kısa sürede kazan.`);
ladder('Savaş', 'sav_wave', 'waves', [[50, 'Dalga Kıran'], [500, 'Set Çeken'], [2500, 'Dalgaların Efendisi'], [10000, 'Okyanus Bekçisi']], n => `${n} düşman dalgası temizle.`);
ladder('Savaş', 'sav_heavy', 'heavy', [[50, 'Ağır El'], [500, 'Balyoz'], [2500, 'Deprem Yumruğu'], [10000, 'Yer Yarılması']], n => `${n} ağır saldırı yap.`);
ladder('Savaş', 'sav_tower', 'towerBest', [[10, 'Kule Çırağı'], [50, 'Kule Tırmanıcısı'], [150, 'Bulutların Üstünde'], [300, 'Göklerin Fatihi'], [500, 'Sonsuzluğun Zirvesi']], n => `Sonsuz Kule'de ${n}. kata ulaş.`);
ladder('Savaş', 'sav_arena', 'win_arena', [[10, 'Arena Çaylağı'], [50, 'Arena Yıldızı'], [200, 'Arena Şampiyonu']], n => `Arenada ${n} zafer kazan.`);
ladder('Savaş', 'sav_rating', 'arenaRating', [[1200, 'Yükselen Yıldız'], [1500, 'Usta Gladyatör'], [2000, 'Arena Efsanesi']], n => `Arena puanında ${n} seviyesine ulaş.`);
ladder('Savaş', 'sav_wboss', 'battle_worldboss', [[5, 'Dev Karşısında'], [30, 'Dünya Savunucusu'], [100, 'Kıyamet Durdurucu']], n => `Dünya Bossu ile ${n} kez savaş.`);
ladder('Savaş', 'sav_multi', 'win_multiverse', [[5, 'Evren Gezgini'], [25, 'Çoklu Evren Savaşçısı'], [100, 'Evrenler Arası Efsane']], n => `Çoklu Evren Savaşları'nda ${n} zafer kazan.`);
ladder('Savaş', 'sav_daily', 'win_daily', [[10, 'Mesai Başlıyor'], [50, 'Operasyon Uzmanı'], [200, 'Görev Adamı']], n => `Günlük Operasyonlarda ${n} zafer kazan.`);
ladder('Savaş', 'sav_event', 'win_event', [[5, 'Etkinlik Konuğu'], [25, 'Etkinlik Yıldızı'], [100, 'Etkinlik Efsanesi']], n => `Etkinlik görevlerinde ${n} zafer kazan.`);

// ---- Ustalık
ladder('Ustalık', 'ust_skill', 'skills', [[100, 'Yetenek Kıvılcımı'], [1000, 'Yetenek Ustası'], [5000, 'Güç Akışı'], [20000, 'Sınırsız Güç']], n => `${n} yetenek kullan.`);
ladder('Ustalık', 'ust_ult', 'ults', [[10, 'İlk Ulti'], [100, 'Ulti Ustası'], [500, 'Nihai Güç'], [2000, 'Kıyamet Çağrısı']], n => `${n} ulti kullan.`);
ladder('Ustalık', 'ust_rx', 'reactions', [[10, 'Element Merakı'], [100, 'Simyacı'], [1000, 'Element Ustası'], [5000, 'Tepkime Lordu']], n => `${n} element tepkimesi tetikle.`);
ladder('Ustalık', 'ust_rxd', 'rxDistinct', [[3, 'Tepkime Kâşifi'], [8, 'Tepkime Bilgini'], [12, 'Tepkime Ansiklopedisi'], [16, 'Elementlerin Hâkimi']], n => `${n} farklı element tepkimesi keşfet.`);
for (const rid of reactionIds()) {
  const nm = reactionName(rid);
  add({ id: 'ust_rx_' + rid, cat: 'Ustalık', tier: 'gümüş', name: nm + ' Uzmanı', desc: `${nm} tepkimesini 25 kez tetikle.`, goal: 25, stat: 'rx_' + rid });
}
ladder('Ustalık', 'ust_parry', 'parries', [[5, 'Refleks'], [50, 'Savuşturma Ustası'], [250, 'Çelik Refleks'], [1000, 'Dokunulmaz Kalkan']], n => `${n} mükemmel savuşturma yap.`);
ladder('Ustalık', 'ust_tult', 'teamUlts', [[1, 'Birlik Gücü'], [25, 'Takım Ruhu'], [100, 'Lejyon Senfonisi'], [400, 'Üçlü Efsane']], n => `${n} takım ultisi kullan.`);
ladder('Ustalık', 'ust_assist', 'assists', [[10, 'Yardım Eli'], [100, 'Destek Çağrısı'], [500, 'Güvenilir Yoldaş'], [2000, 'Daima Yanında']], n => `${n} kez yedek kahramanı desteğe çağır.`);
ladder('Ustalık', 'ust_revive', 'revives', [[1, 'İkinci Şans'], [20, 'Diriltici'], [100, 'Hayat Veren'], [300, 'Ölümü Yenen']], n => `${n} kez bir kahramanı dirilt.`);
ladder('Ustalık', 'ust_fly', 'flights', [[1, 'İlk Uçuş'], [25, 'Gök Gezgini'], [100, 'Bulut Avcısı'], [500, 'Göklerin Hâkimi']], n => `Uçuş modunu ${n} kez aç.`);
ladder('Ustalık', 'ust_mastery', 'masteryMax', [[2, 'Usta Adayı'], [4, 'Kararlı Usta'], [6, 'Kıdemli Usta'], [8, 'Büyük Usta']], n => `Bir kahramanla Ustalık ${n}. seviyesine ulaş.`);
for (const [cls, cn] of CLASS_LIST) {
  add({ id: 'ust_cls_' + cls, cat: 'Ustalık', tier: 'gümüş', name: cn + ' Komutanı', desc: `Takımında ${cn} sınıfından bir kahramanla 50 zafer kazan.`, goal: 50, stat: 'cw_' + cls });
}
for (const r of ROSTER_LIST) {
  add({ id: 'ust_hero_' + r.id, cat: 'Ustalık', tier: 'altın', name: r.name + ' Efsanesi', desc: `${r.name} takımdayken 50 zafer kazan. Ödül: ${r.name} Gizli kostümü.`,
    goal: 50, stat: 'hw_' + r.id, reward: { crystals: 120, gold: 15000, costume: { hero: r.id, tier: 'gizli' } } });
}

// ---- Koleksiyon
ladder('Koleksiyon', 'kol_hero', 'unlocked', [[5, 'Küçük Ekip'], [15, 'Takım Kurucu'], [40, 'Kahraman Kolonisi'], [100, 'Lejyon Sahibi'], [250, 'Çoklu Evren Ordusu']], n => `${n} kahramanın kilidini aç.`);
for (const [cls, cn] of CLASS_LIST) {
  add({ id: 'kol_cls3_' + cls, cat: 'Koleksiyon', tier: 'gümüş', name: cn + ' Topluluğu', desc: `${cn} sınıfından 3 kahraman aç.`, goal: 3, stat: 'cls_' + cls });
  add({ id: 'kol_cls10_' + cls, cat: 'Koleksiyon', tier: 'altın', name: cn + ' Hanedanı', desc: `${cn} sınıfından 10 kahraman aç.`, goal: 10, stat: 'cls_' + cls });
}
ladder('Koleksiyon', 'kol_mitik', 'rar5', [[1, 'Mitik Dokunuş'], [5, 'Mitik Meclis']], n => `Mitik veya Kozmik nadirlikte ${n} kahraman aç.`);
ladder('Koleksiyon', 'kol_kozmik', 'rar6', [[1, 'Kozmik Bağ'], [3, 'Kozmik Üçlü']], n => `Kozmik nadirlikte ${n} kahraman aç.`, { tiers: ['altın', 'platin'] });
ladder('Koleksiyon', 'kol_level', 'maxLevel', [[20, 'Gelişen Güç'], [40, 'Deneyimli'], [60, 'Seçkin Seviye'], [80, 'Zirve Seviye']], n => `Bir kahramanı ${n}. seviyeye çıkar.`);
ladder('Koleksiyon', 'kol_star', 'maxStars', [[3, 'Parlayan Yıldız'], [5, 'Beş Yıldızlı'], [6, 'Altı Yıldızlı Efsane']], n => `Bir kahramanı ${n} yıldıza yükselt.`);
add({ id: 'kol_star6x5', cat: 'Koleksiyon', tier: 'platin', name: 'Yıldızlar Meclisi', desc: '5 kahramanı 6 yıldıza yükselt.', goal: 5, stat: 'star6Count', title: true });
ladder('Koleksiyon', 'kol_tier', 'maxTier', [[2, 'Kademe Atlama'], [3, 'Üst Kademe'], [4, 'Son Kademe']], n => `Bir kahramanı ${n}. kademeye yükselt.`);
ladder('Koleksiyon', 'kol_summon', 'summons', [[10, 'Kapıyı Aralayan'], [100, 'Çağrı Ustası'], [500, 'Kapı Bekçisi'], [2000, 'Sonsuz Çağrı']], n => `Çağrı Kapısı'nda ${n} çağrı yap.`);
ladder('Koleksiyon', 'kol_summyth', 'summonMythic', [[1, 'Mitik Çağrı'], [10, 'Mitik Bereket']], n => `Çağrı Kapısı'ndan ${n} Mitik veya Kozmik kahraman çek.`);
ladder('Koleksiyon', 'kol_hand', 'handOwned', [[10, 'Kurucuların İzinde'], [20, 'Kurucu Meclis']], n => `Lejyonun ${n} kurucu kahramanını aç.`);
add({ id: 'kol_classes6', cat: 'Koleksiyon', tier: 'gümüş', name: 'Sınıf Çeşitliliği', desc: '6 farklı sınıftan kahraman aç.', goal: 6, stat: 'classesOwned' });

// ---- Hikâye
ladder('Hikâye', 'hik_v1', 'storyV1', [[8, 'Kırılmanın Başlangıcı'], [24, 'Konseye Karşı'], [48, 'Kırılma Çağı Kahramanı']], n => `Klasik hikâyede ${n} aşamayı geç.`);
ladder('Hikâye', 'hik_mis', 'missionsCleared', [[25, 'Görev Gönüllüsü'], [100, 'Destan Yazarı'], [250, 'Saga Kahramanı'], [500, 'Destanların Efendisi']], n => `${n} farklı hikâye görevini tamamla.`);
ladder('Hikâye', 'hik_3s', 'missions3', [[10, 'Yıldızlı Yol'], [50, 'Parlak Destan'], [150, 'Yıldız Tozu Yolu'], [300, 'Kusursuz Destan']], n => `${n} hikâye görevini 3 yıldızla tamamla.`);
ladder('Hikâye', 'hik_end', 'endingsDistinct', [[1, 'Bir Son'], [2, 'İki Yol'], [3, 'Bütün Sonlar']], n => `${n} farklı hikâye sonuna ulaş.`);
add({ id: 'hik_end_a', cat: 'Hikâye', tier: 'altın', name: 'Işığın Seçimi', desc: "Kozmik Savaş'ta 1 kez A sonuna ulaş.", goal: 1, stat: 'ending_A', title: true });
add({ id: 'hik_end_b', cat: 'Hikâye', tier: 'altın', name: 'Gölgenin Seçimi', desc: "Kozmik Savaş'ta 1 kez B sonuna ulaş.", goal: 1, stat: 'ending_B', title: true });
ladder('Hikâye', 'hik_reveal', 'revealed', [[1, 'Sır Perdesi'], [5, 'Gizem Avcısı'], [15, 'Gizli Yollar'], [25, 'Saklı Destanlar']], n => `${n} gizli görevi ortaya çıkar.`);
ladder('Hikâye', 'hik_win', 'win_story', [[10, 'Hikâyenin İçinde'], [50, 'Anlatıcı'], [200, 'Efsane Anlatıcısı']], n => `Hikâye modunda ${n} zafer kazan.`);

// ---- Keşif
ladder('Keşif', 'kes_chest', 'chests', [[5, 'Hazine Kokusu'], [50, 'Sandık Avcısı'], [200, 'Hazine Ustası'], [500, 'Define Lordu']], n => `Keşif haritalarında ${n} sandık aç.`);
ladder('Keşif', 'kes_secret', 'secrets', [[1, 'Gözü Keskin'], [10, 'Sır Avcısı'], [25, 'Saklıyı Bulan']], n => `Keşif haritalarında ${n} gizli eşya bul.`);
ladder('Keşif', 'kes_quest', 'quests', [[1, 'Yardımsever'], [10, 'Yan Görev Uzmanı'], [25, 'Kasabanın Kahramanı'], [40, 'Herkesin Kahramanı']], n => `${n} yan görevi tamamla.`);
ladder('Keşif', 'kes_map', 'mapsDistinct', [[2, 'Gezgin'], [4, 'Kâşif'], [7, 'Evren Haritacısı']], n => `${n} farklı keşif haritasında sandık veya sır bul.`);
ladder('Keşif', 'kes_prop', 'props', [[25, 'Kırıcı'], [250, 'Yıkım Ekibi'], [1000, 'Moloz Ustası'], [5000, 'Yerle Bir']], n => `Savaşta ${n} obje kır.`);
ladder('Keşif', 'kes_portal', 'win_explore', [[5, 'Portal Muhafızı'], [25, 'Portal Avcısı'], [100, 'Portal Efendisi']], n => `Keşif portallarında ${n} savaş kazan.`);

// ---- Kostüm
ladder('Kostüm', 'kos_buy', 'costumesBought', [[1, 'Yeni Görünüm'], [10, 'Moda Tutkunu'], [50, 'Gardırop Sahibi'], [150, 'Kostüm Kralı']], n => `${n} kostüm satın al.`);
ladder('Kostüm', 'kos_own', 'costumesOwned', [[5, 'Kostüm Meraklısı'], [25, 'Kostüm Koleksiyoncusu'], [100, 'Kostüm Müzesi'], [300, 'Sonsuz Gardırop']], n => `Toplam ${n} kostüme sahip ol (Klasik hariç).`);
ladder('Kostüm', 'kos_change', 'costumeChanges', [[5, 'Üstünü Değiştir'], [50, 'Stil Sahibi'], [250, 'Tarz İkonu']], n => `${n} kez kostüm değiştir.`);
ladder('Kostüm', 'kos_tiers', 'tiersOwned', [[3, 'Çeşitlilik'], [6, 'Dönem Gezgini'], [9, 'Tüm Kademeler']], n => `${n} farklı kostüm kademesinden kostüme sahip ol.`);
ladder('Kostüm', 'kos_anim', 'tier_animasyonlu', [[1, 'Canlı Kumaş'], [5, 'Hareketli Gardırop']], n => `${n} Animasyonlu kostüme sahip ol.`);
ladder('Kostüm', 'kos_kozmik', 'tier_kozmik', [[1, 'Kozmik Giysi'], [10, 'Kozmik Defile']], n => `${n} Kozmik kostüme sahip ol.`);
add({ id: 'kos_gizli_1', cat: 'Kostüm', tier: 'altın', name: 'Gizli Gardırop', desc: '1 Gizli kostüme sahip ol.', goal: 1, stat: 'tier_gizli' });
add({ id: 'kos_alt_3', cat: 'Kostüm', tier: 'gümüş', name: 'Alternatif Benlik', desc: '3 Alternatif Evren kostümüne sahip ol.', goal: 3, stat: 'tier_alt_evren' });
add({ id: 'kos_gecmis_3', cat: 'Kostüm', tier: 'gümüş', name: 'Geçmişten Gelen', desc: '3 Geçmiş kostümüne sahip ol.', goal: 3, stat: 'tier_gecmis' });
add({ id: 'kos_gelecek_3', cat: 'Kostüm', tier: 'gümüş', name: 'Yarının Modası', desc: '3 Gelecek kostümüne sahip ol.', goal: 3, stat: 'tier_gelecek' });
add({ id: 'kos_etkinlik_1', cat: 'Kostüm', tier: 'gümüş', name: 'Etkinlik Hatırası', desc: '1 Özel Etkinlik kostümüne sahip ol.', goal: 1, stat: 'tier_etkinlik' });
add({ id: 'kos_efs_5', cat: 'Kostüm', tier: 'gümüş', name: 'Efsanevi Zevk', desc: '5 Efsanevi kostüme sahip ol.', goal: 5, stat: 'tier_efsanevi' });

// ---- Gizli (hidden until done; hint shown). Rewards: titles, crystals and secret costumes of generated heroes.
const G = (id, name, desc, hint, goal, stat, extra = {}) => add({ id, cat: 'Gizli', tier: extra.tier || 'altın', name, desc, hint, goal, stat, hidden: true, title: name,
  reward: { crystals: extra.crystals || 150, gold: 10000, ...(extra.costume ? { costume: { hero: extra.costume, tier: 'gizli' } } : {}) } });
G('gz_flawless', 'Dokunulmaz', 'Bütün kahramanların %100 canla 1 savaş kazan.', 'Bir çizik bile alma.', 1, 'flawless', { costume: 'g0013' });
G('gz_clutch', 'Son Nefeste', "Takımının toplam canı %10'un altındayken zafer kazan.", 'Kaybetmek üzereyken pes etme.', 1, 'clutch', { costume: 'g0042' });
G('gz_solo', 'Tek Kişilik Ordu', '1 kişilik bir takımla boss içeren bir savaşı kazan.', 'Bazen tek başına yeterlisin.', 1, 'solo', { costume: 'g0077' });
G('gz_night', 'Gece Nöbeti', 'Gece 00:00 ile 05:00 arasında 5 savaşa başla.', 'Şehir uyurken lejyon nöbettedir.', 5, 'nightOwl', { costume: 'g0101' });
G('gz_losses', 'Yenilgiden Ders', '25 savaş kaybet.', 'Her düşüş bir derstir.', 25, 'losses', { tier: 'gümüş' });
G('gz_quits', 'Stratejik Geri Çekilme', '10 savaştan çekil.', 'Bazen geri çekilmek de bir taktiktir.', 10, 'quits', { tier: 'bronz', crystals: 60 });
G('gz_wall', 'Duvar', 'Tek bir savaşta 10 mükemmel savuşturma yap.', 'Saldırılar tam vurmadan önce savun.', 10, 'parryBattleMax', { costume: 'g0256' });
G('gz_triple', 'Üçlü Kıyamet', 'Tek bir savaşta 3 takım ultisi kullan.', 'Takım göstergesini bir savaşta defalarca doldur.', 3, 'teamUltBattleMax', { costume: 'g0333' });
G('gz_karayildiz', 'Kara Yıldızın Doğuşu', 'Kara Yıldız tepkimesini 50 kez tetikle.', 'Kozmik güç boşlukla buluşunca…', 50, 'rx_kara_yildiz', { costume: 'g0512' });
G('gz_kaos', 'Kaosun Efendisi', 'Kaos Dalgası tepkimesini 100 kez tetikle.', 'Durum etkisi taşıyan düşmana kaos sal.', 100, 'rx_kaos_dalgasi', { costume: 'g0777' });
G('gz_ending', 'Perdenin Ardı', "Kozmik Savaş'ın 3. ve gizli sonuna ulaş.", 'Son seçim herkesin sandığı gibi iki yollu değil.', 1, 'ending_gizli', { tier: 'platin', crystals: 400, costume: 'g0999' });
G('gz_founders', 'Kurucu Lejyon', 'Lejyonun 33 kurucu kahramanının hepsini aç.', 'Kurucuların tamamı bir araya gelmeli.', ROSTER_LIST.length || 33, 'handOwned', { tier: 'platin', crystals: 400, costume: 'g1234' });
G('gz_cosmicpull', 'Kozmik Şans', "Çağrı Kapısı'ndan Kozmik nadirlikte (6. seviye) 1 kahraman çek.", 'Kapı bazen en parlak yıldızı gönderir.', 1, 'summonCosmic', { costume: 'g1500' });
G('gz_secrets', 'Sırların Bekçisi', 'Keşif haritalarında 40 gizli eşya bul.', 'İpuçlarını takip et, her köşeye bak.', 40, 'secrets', { costume: 'g1777' });
G('gz_wrecker', 'Yıkım Sanatçısı', 'Tek bir savaşta 30 obje kır.', 'Arenadaki her şey kırılabilir.', 30, 'propBattleMax', { costume: 'g1999' });
G('gz_wardrobe', 'Saklı Gardırop', '5 Gizli kostüme sahip ol.', 'Gizli başarımlar ve ustalık gizli kostüm verir.', 5, 'tier_gizli', { tier: 'platin', crystals: 300, costume: 'g2000' });
G('gz_blink', 'Göz Açıp Kapayana Dek', 'Bir savaşı 15 saniyeden kısa sürede kazan.', 'Hız her şeydir.', 1, 'fast15', { costume: 'g0640' });
G('gz_mirror', 'Evrenin Aynası', '12 sınıfın her birinden en az bir kahraman aç.', 'Her sınıftan bir yüz.', 12, 'classesOwned', { costume: 'g0888' });
G('gz_mastery', 'Mutlak Ustalık', 'Bir kahramanla Ustalık 10. seviyesine ulaş.', 'Tek bir kahramana sadık kal.', 10, 'masteryMax', { tier: 'platin', crystals: 300, costume: 'g1111' });
G('gz_legend', 'Lejyonun Efsanesi', 'Diğer başarımların %90 kadarını tamamla.', 'Her şeyi yap.', 90, 'achPct', { tier: 'platin', crystals: 1000, costume: 'g1001' });

const BY_STAT = new Map();
for (const a of ACHIEVEMENTS) { if (!BY_STAT.has(a.stat)) BY_STAT.set(a.stat, []); BY_STAT.get(a.stat).push(a); }

// ------------------------------------------------------------------ save state
function st() {
  const S = getS();
  let a = S.ach;
  if (!a || typeof a !== 'object') a = S.ach = {};
  a.v ||= 1; a.c ||= {}; a.sets ||= {}; a.done ||= {}; a.claimed ||= {};
  if (a.title === undefined) a.title = null;
  return a;
}
const cnt = () => st().c;
function inc(stat, n = 1) { if (!(n > 0)) return; const c = cnt(); c[stat] = (c[stat] || 0) + n; touched.add(stat); if (DERIVED_KEYS.has(stat)) markDirty(); }
function max(stat, v) { v = +v || 0; const c = cnt(); if (v > (c[stat] || 0)) { c[stat] = v; touched.add(stat); if (DERIVED_KEYS.has(stat)) markDirty(); } }
/** add key to a named set; returns true if new. Keeps c[countStat] = set size. */
function addSet(name, key, countStat) {
  const sets = st().sets; const s = sets[name] ||= {};
  if (s[key]) return false;
  s[key] = 1; if (countStat) { cnt()[countStat] = Object.keys(s).length; touched.add(countStat); if (DERIVED_KEYS.has(countStat)) markDirty(); }
  return true;
}
const touched = new Set();

// ------------------------------------------------------------------ derived stats (from save state, cached)
const DERIVED_KEYS = new Set(['unlocked', 'rar5', 'rar6', 'maxLevel', 'maxStars', 'star6Count', 'maxTier', 'handOwned', 'classesOwned', 'costumesOwned', 'tiersOwned',
  'towerBest', 'arenaRating', 'masteryMax', 'storyV1', 'missionsCleared', 'missions3', 'endingsDistinct', 'ending_A', 'ending_B', 'ending_gizli', 'achPct',
  ...CLASS_LIST.map(c => 'cls_' + c[0]), ...COSTUME_TIERS.map(t => 'tier_' + t)]);
let derived = null;
const markDirty = () => { derived = null; };
function heroInfo(id) { const d = safe(() => HD.HERO?.[id], null); return d || null; }
function costumeTier(heroId, cid, hd) {
  if (COSTUME_TIERS.includes(cid)) return cid;
  if (!HAND_IDS.has(heroId)) return null; // generated heroes only have tier-id costumes; avoid building lazy lists
  const c = safe(() => hd?.costumes?.find(x => x.id === cid), null);
  return c?.tier && COSTUME_TIERS.includes(c.tier) ? c.tier : 'gelismis';
}
function computeDerived() {
  const S = getS(); const D = { masteryMax: 0, unlocked: 0, rar5: 0, rar6: 0, maxLevel: 0, maxStars: 0, star6Count: 0, maxTier: 0, handOwned: 0, classesOwned: 0, costumesOwned: 0, tiersOwned: 0 };
  for (const [c] of CLASS_LIST) D['cls_' + c] = 0;
  for (const t of COSTUME_TIERS) D['tier_' + t] = 0;
  const tiers = new Set();
  for (const [id, h] of Object.entries(S.heroes || {})) {
    if (!h) continue;
    const hd = (h.unlocked || (Array.isArray(h.costumes) && h.costumes.length > 1)) ? heroInfo(id) : null;
    if (h.unlocked) {
      D.unlocked++;
      const r = +(hd?.rarity || safe(() => P.rarityOf?.(id), 0)) || 0;
      if (r >= 5) D.rar5++; if (r >= 6) D.rar6++;
      if (hd?.cls && D['cls_' + hd.cls] !== undefined) D['cls_' + hd.cls]++;
      if (HAND_IDS.has(id)) D.handOwned++;
      const lv = +h.level || 1, sr = +h.stars || 1, tr = +h.tier || 1;
      const ml = +(h.mastery?.lv) || 0; if (ml > D.masteryMax) D.masteryMax = ml;
      if (lv > D.maxLevel) D.maxLevel = lv; if (sr > D.maxStars) D.maxStars = sr; if (sr >= 6) D.star6Count++; if (tr > D.maxTier) D.maxTier = tr;
    }
    if (Array.isArray(h.costumes)) for (const cid of h.costumes) {
      if (!cid || cid === 'base') continue;
      D.costumesOwned++;
      const t = costumeTier(id, cid, hd);
      if (t) { D['tier_' + t]++; tiers.add(t); }
    }
  }
  D.tiersOwned = tiers.size;
  for (const [c] of CLASS_LIST) if (D['cls_' + c] > 0) D.classesOwned++;
  const c = cnt();
  D.masteryMax = Math.max(D.masteryMax, c.masteryMax || 0);
  D.towerBest = Math.max(+S.tower?.best || 0, (+S.tower?.floor || 1) - 1, c.towerBest || 0);
  D.arenaRating = Math.max(+S.arena?.rating || 0, c.arenaRating || 0);
  D.storyV1 = Object.keys(S.story?.cleared || {}).length;
  const s2 = S.story2?.cleared || {};
  const s2ids = Object.keys(s2);
  D.missionsCleared = Math.max(s2ids.length, c.missionsCleared || 0);
  D.missions3 = Math.max(s2ids.filter(k => (+s2[k] || 0) >= 3).length, c.missions3 || 0);
  const ends = new Set(Object.keys(st().sets.endings || {}));
  // story2.endings may be {sagaId:'A'} or {A:true} or {sagaId:{A:true}}
  const END = ['A', 'B', 'gizli'];
  for (const [k, e] of Object.entries(S.story2?.endings || {})) {
    if (typeof e === 'string') ends.add(e);
    else if (e && typeof e === 'object') { for (const x of Object.keys(e)) if (e[x] && END.includes(x)) ends.add(x); if (END.includes(e.ending)) ends.add(e.ending); }
    else if (e && END.includes(k)) ends.add(k);
  }
  D.endingsDistinct = ends.size;
  D.ending_A = ends.has('A') ? 1 : 0; D.ending_B = ends.has('B') ? 1 : 0; D.ending_gizli = ends.has('gizli') ? 1 : 0;
  return D;
}
function pctDone() {
  const others = ACHIEVEMENTS.filter(a => a.stat !== 'achPct'); const d = st().done;
  return others.length ? Math.floor(100 * others.filter(a => d[a.id]).length / others.length) : 0;
}
/** current value of a stat (counter or derived) */
export function statValue(stat) {
  if (stat === 'achPct') return pctDone();
  if (DERIVED_KEYS.has(stat)) { if (!derived) derived = computeDerived(); return derived[stat] ?? cnt()[stat] ?? 0; }
  return cnt()[stat] || 0;
}

// ------------------------------------------------------------------ evaluation
let quietDepth = 0;
function evaluate(list, quiet) {
  const done = st().done; let changed = false;
  for (const a of list) {
    if (done[a.id]) continue;
    if (statValue(a.stat) >= a.goal) {
      done[a.id] = Date.now(); changed = true;
      emit('achievementDone', { id: a.id, name: a.name, tier: a.tier, cat: a.cat, quiet: !!quiet });
      if (!quiet) notify(a);
    }
  }
  return changed;
}
function flush(quiet) {
  if (!touched.size && derived) return false;
  const keys = [...touched]; touched.clear();
  const list = new Set();
  for (const k of keys) for (const a of BY_STAT.get(k) || []) list.add(a);
  if (!derived) for (const k of DERIVED_KEYS) for (const a of BY_STAT.get(k) || []) list.add(a);
  let ch = evaluate(list, quiet || quietDepth > 0);
  if (ch) ch = evaluate(BY_STAT.get('achPct') || [], quiet || quietDepth > 0) || ch;
  saveSoon();
  return ch;
}
/** Re-evaluate every achievement (e.g. after load). Returns true if any got completed. */
export function checkAll(quiet = true) {
  markDirty();
  const ch = evaluate(ACHIEVEMENTS.filter(a => a.stat !== 'achPct'), quiet);
  const ch2 = evaluate(BY_STAT.get('achPct') || [], quiet);
  touched.clear();
  if (ch || ch2) saveSoon();
  return ch || ch2;
}

// toast on completion (rate-limited, browser only)
let lastToast = 0, pendingToasts = 0, toastTimer = null;
function notify(a) {
  if (!hasDOM()) return;
  const now = Date.now();
  if (now - lastToast > 1400) { lastToast = now; safe(() => Shell.toast?.(`🏆 Başarım: ${a.hidden ? a.name + ' (gizli)' : a.name}`, { type: 'gold' })); return; }
  pendingToasts++;
  if (!toastTimer) toastTimer = setTimeout(() => { toastTimer = null; const n = pendingToasts; pendingToasts = 0; lastToast = Date.now(); if (n) safe(() => Shell.toast?.(`🏆 ${n} başarım daha tamamlandı`, { type: 'gold' })); }, 1500);
}

// ------------------------------------------------------------------ public state API
export function achState(id) {
  const a = ACH[id]; if (!a) return null;
  const s = st(); const done = !!s.done[id];
  let p = done ? a.goal : Math.min(a.goal, Math.floor(statValue(a.stat)));
  if (!done && p >= a.goal) { evaluate([a], false); return achState(id); } // finished but not yet flushed (queued update)
  return { id, p, goal: a.goal, done, claimed: !!s.claimed[id], hidden: !!a.hidden, revealed: !a.hidden || done };
}
export function claimableCount(cat) {
  const s = st(); let n = 0;
  for (const a of ACHIEVEMENTS) if ((!cat || a.cat === cat) && s.done[a.id] && !s.claimed[a.id]) n++;
  return n;
}
export function completion() {
  const s = st(); const byCat = {};
  let done = 0, claimed = 0;
  for (const c of CATEGORIES) byCat[c.id] = { done: 0, total: 0, claimable: 0 };
  for (const a of ACHIEVEMENTS) {
    const b = byCat[a.cat]; b.total++;
    if (s.done[a.id]) { done++; b.done++; if (!s.claimed[a.id]) b.claimable++; }
    if (s.claimed[a.id]) claimed++;
  }
  return { done, claimed, total: ACHIEVEMENTS.length, pct: ACHIEVEMENTS.length ? Math.round(1000 * done / ACHIEVEMENTS.length) / 10 : 0, byCat };
}
let lastErr = '', batching = false;
export function achLastError() { return lastErr; }

function findCostume(heroId, tier) {
  const cs = safe(() => heroInfo(heroId)?.costumes, null);
  if (!Array.isArray(cs)) return null;
  return cs.find(c => c?.tier === tier) || cs.find(c => c?.id === tier) || null;
}
/** Give a costume (by tier) to a hero without payment. Returns {hero,id,name} or null. */
function grantCostume(heroId, tier = 'gizli') {
  const c = findCostume(heroId, tier); if (!c) return null;
  const h = safe(() => P.ensureHero?.(heroId), null) || (() => { const S = getS(); S.heroes ||= {}; return S.heroes[heroId] ||= { unlocked: false, shards: 0, level: 1, xp: 0, stars: 1, tier: 1, skills: [1, 1, 1, 1], costume: 'base', costumes: ['base'], gear: {} }; })();
  if (!Array.isArray(h.costumes)) h.costumes = ['base'];
  if (h.costumes.includes(c.id)) return { hero: heroId, id: c.id, name: c.name, already: true };
  h.costumes.push(c.id);
  emit('costumeUnlocked', { id: heroId, costume: c.id, source: 'achievement' });
  emit('heroChanged', { id: heroId });
  markDirty();
  return { hero: heroId, id: c.id, name: c.name };
}
function rewardFor(a) {
  const r = JSON.parse(JSON.stringify(a.reward || {}));
  // an extra summon ticket for platinum tiers once economy-v2 defines it
  if (a.tier === 'platin' && safe(() => P.ITEMS?.cagri_bileti, null)) { r.items ||= {}; r.items.cagri_bileti = (r.items.cagri_bileti || 0) + 1; }
  return r;
}
const v2Grant = () => typeof P.grantCostume === 'function' && typeof P.ownedTitles === 'function';
function giveCostume(heroId, cid, tier) {
  if (typeof P.grantCostume === 'function') {
    const c = cid ? { id: cid, name: findCostume(heroId, cid)?.name } : findCostume(heroId, tier);
    if (!c) return null;
    if (safe(() => P.ownsCostume?.(heroId, c.id), false)) return { hero: heroId, id: c.id, name: c.name, already: true };
    return safe(() => P.grantCostume(heroId, c.id, 'achievement'), false) ? (markDirty(), { hero: heroId, id: c.id, name: c.name }) : null;
  }
  return grantCostume(heroId, tier || cid);
}
/** Claim a completed achievement's reward. Returns granted rewards or null (see achLastError()). */
export function claimAch(id) {
  const a = ACH[id];
  if (!a) { lastErr = 'Başarım bulunamadı'; return null; }
  const s = st();
  if (!s.done[id]) { const x = achState(id); lastErr = `Başarım tamamlanmadı (${fmtN(x.p)}/${fmtN(x.goal)})`; return null; }
  if (s.claimed[id]) { lastErr = 'Ödül zaten alındı'; return null; }
  s.claimed[id] = Date.now();
  const raw = rewardFor(a);
  const costume = raw.costume; delete raw.costume; delete raw.title;
  // economy-v2 grant() understands {title}; costumes are granted here so we can report/fallback precisely
  if (a.title && v2Grant()) raw.title = a.title;
  let out = { ...(safe(() => P.grant?.(raw), null) || raw) };
  delete out.costume;
  if (costume?.hero) {
    const g = giveCostume(costume.hero, costume.id, costume.tier || 'gizli');
    if (g && !g.already) out.costume = g;
    else { // the hero has no such costume or already owns it → crystals instead
      const extra = safe(() => P.grant?.({ crystals: 200 }), null);
      out.crystals = (out.crystals || 0) + (extra?.crystals || 200);
      if (g?.already) out.costumeOwned = g;
    }
  }
  // hand-made costumes that name this achievement as their unlock path
  for (const hid of HAND_IDS) {
    const cs = safe(() => heroInfo(hid)?.costumes, null);
    if (Array.isArray(cs)) for (const c of cs) if (c?.unlock?.achievement === id) { const g = giveCostume(hid, c.id, c.tier); if (g && !g.already && !out.costume) out.costume = g; }
  }
  if (a.title) { out.title = a.title; if (!s.title) s.title = a.title; }
  markDirty();
  emit('achievementClaimed', { id, rewards: out });
  saveSoon();
  if (!batching) flush();
  return out;
}
/** Claim everything claimable (optionally one category). Returns merged rewards or null. */
export function claimAll(cat) {
  const list = ACHIEVEMENTS.filter(a => (!cat || a.cat === cat) && st().done[a.id] && !st().claimed[a.id]);
  if (!list.length) { lastErr = 'Toplanacak ödül yok'; return null; }
  const parts = [], costumes = [], ts = [];
  batching = true;
  try { for (const a of list) { const r = claimAch(a.id); if (!r) continue; parts.push(r); if (r.costume) costumes.push(r.costume); if (r.title) ts.push(r.title); } }
  finally { batching = false; }
  flush();
  const merged = safe(() => P.mergeRewards?.(...parts), null) || parts.reduce((m, r) => { for (const k of ['gold', 'crystals']) if (r[k]) m[k] = (m[k] || 0) + r[k]; return m; }, {});
  if (costumes.length) merged.costumes = costumes;
  if (ts.length) merged.titles = ts;
  merged.count = parts.length;
  return merged;
}
/** Titles earned from claimed achievements: [{title, ach}] */
export function titles() {
  const s = st(); const out = [];
  for (const a of ACHIEVEMENTS) if (a.title && s.claimed[a.id]) out.push({ title: a.title, ach: a.id });
  return out;
}
/** Active profile title: economy-v2 activeTitle() when available (shared with mastery titles), else our own. */
export function currentTitle() {
  if (typeof P.activeTitle === 'function') return safe(() => P.activeTitle(), null) || null;
  const t = st().title; return t && titles().some(x => x.title === t) ? t : null;
}
export function setTitle(t) {
  t = t == null || t === '' ? null : String(t);
  if (typeof P.setTitle === 'function') {
    const ok = safe(() => P.setTitle(t), false);
    if (!ok) { lastErr = safe(() => P.lastError?.(), '') || 'Bu unvana sahip değilsin'; return false; }
  } else if (t != null && !titles().some(x => x.title === t)) { lastErr = 'Bu unvana sahip değilsin'; return false; }
  st().title = t; emit('titleChanged', { title: t }); saveSoon(); return true;
}
/** Titles the player can pick (achievement titles + economy-v2 owned titles such as mastery titles). */
export function allTitles() {
  const out = titles(); const have = new Set(out.map(x => x.title));
  for (const t of safe(() => P.ownedTitles?.(), []) || []) if (!have.has(t)) { have.add(t); out.push({ title: t, ach: null }); }
  return out;
}
/** Feed a counter from another module (also via emit('achStat', {stat, n})). */
export function bump(stat, n = 1) { inc(stat, n); flush(); }
export function setMax(stat, v) { max(stat, v); flush(); }

// ------------------------------------------------------------------ event tracking
let cur = null; // per-battle tracking
let rxLast = null; const rxSeen = new WeakSet();
function countReaction(info) {
  if (!info || typeof info !== 'object' || rxSeen.has(info)) return;
  rxSeen.add(info);
  const side = info.srcUnit?.side ?? info.side;
  if (side && side !== 'hero') return;
  const id = String(info.id || info.reaction || '');
  if (!id) return;
  inc('reactions', 1); inc('rx_' + id, 1);
  addSet('reactions', id, 'rxDistinct');
}
/** read new entries of elements.reactionLog (fallback when nobody emits 'reaction') */
function pollReactions() {
  const log = safe(() => EL.reactionLog, null);
  if (!Array.isArray(log) || !log.length) { rxLast = null; return; }
  let i = rxLast ? log.lastIndexOf(rxLast) : -1;
  for (let k = i + 1; k < log.length; k++) countReaction(log[k]);
  rxLast = log[log.length - 1];
}
function skipReactionBacklog() {
  const log = safe(() => EL.reactionLog, null);
  if (Array.isArray(log)) { for (const x of log) if (x && typeof x === 'object') rxSeen.add(x); rxLast = log[log.length - 1] || null; }
}
const recentSkill = new Map();
const ON = (name, fn) => safe(() => Ev.on?.(name, (d) => { try { fn(d || {}); } catch (e) { console.error('[achievements] ' + name, e); } }));

ON('battleStart', (d) => {
  skipReactionBacklog();
  cur = { parries: 0, teamUlts: 0, props: 0, team: Array.isArray(d.team) ? d.team.slice() : (Array.isArray(getS().team) ? getS().team.slice() : []), mode: d.mode ?? d.config?.mode ?? null };
  const hr = new Date().getHours(); if (hr >= 0 && hr < 5) inc('nightOwl', 1);
  flush();
});
ON('battleEnd', (r) => {
  pollReactions();
  const b = cur || { parries: 0, teamUlts: 0, props: 0, team: [] }; cur = null;
  max('parryBattleMax', b.parries); max('teamUltBattleMax', b.teamUlts); max('propBattleMax', b.props);
  if (r.quit && !r.win) { inc('quits', 1); flush(); return; }
  const mode = r.mode ?? r.config?.mode ?? b.mode ?? null;
  const team = (Array.isArray(r.team) && r.team.length ? r.team : b.team).filter(Boolean);
  inc('battles', 1);
  if (mode) inc('battle_' + mode, 1);
  const dmg = Math.max(0, +r.damageDealt || 0);
  inc('dmgTotal', Math.floor(dmg)); max('dmgMax', Math.floor(dmg));
  if (Number.isFinite(+r.waves)) inc('waves', Math.max(0, +r.waves | 0));
  if (r.win) {
    inc('wins', 1);
    if (mode) inc('win_' + mode, 1);
    if ((+r.stars || 0) >= 3) inc('perfect', 1);
    const t = +r.time; if (Number.isFinite(t) && t > 0) { if (t < 45) inc('fastWins', 1); if (t < 15) inc('fast15', 1); }
    const hp = Array.isArray(r.heroHpLeft) ? r.heroHpLeft.map(x => +x || 0) : [];
    if (hp.length && hp.every(x => x >= 0.999)) inc('flawless', 1);
    if (hp.length && hp.reduce((s, x) => s + x, 0) / hp.length < 0.1) inc('clutch', 1);
    if (team.length === 1 && ((+r.bossDamage || 0) > 0 || r.boss)) inc('solo', 1);
    const seenCls = new Set();
    for (const id of team) {
      if (HAND_IDS.has(id)) inc('hw_' + id, 1);
      const cls = heroInfo(id)?.cls; if (cls && !seenCls.has(cls)) { seenCls.add(cls); inc('cw_' + cls, 1); }
    }
  } else inc('losses', 1);
  // mastery may be provided by economy-v2 / talents
  for (const id of team) { const m = safe(() => P.mastery?.(id), null); if (m && Number.isFinite(+m.lv)) max('masteryMax', +m.lv); }
  markDirty();
  flush();
});
ON('kill', (d) => {
  if (d.side && d.side !== 'enemy') return;
  inc('kills', 1);
  if (d.boss || d.kind === 'boss') inc('bossKills', 1);
  else if (d.kind === 'elite' || d.elite) inc('eliteKills', 1);
  pollReactions();
  flush();
});
ON('heroUsedSkill', (d) => {
  if (d.side && d.side !== 'hero') return;
  const key = (d.heroId ?? '?') + '|' + (d.skillId ?? '?') + '|' + (d.ult ? 1 : 0); const now = Date.now();
  const last = recentSkill.get(key);
  if (last != null && now - last < 120) return; // battle.js + skills.js both emit for one cast
  recentSkill.set(key, now); if (recentSkill.size > 64) recentSkill.clear();
  inc('skills', 1); if (d.ult) inc('ults', 1);
  flush();
});
ON('reaction', (d) => { countReaction(d); flush(); });
ON('parry', (d) => { if (d.side && d.side !== 'hero') return; inc('parries', 1); if (cur) cur.parries++; pollReactions(); flush(); });
ON('teamUlt', () => { inc('teamUlts', 1); if (cur) cur.teamUlts++; flush(); });
ON('teamAssist', () => { inc('assists', 1); flush(); });
ON('heroRevived', (d) => { if (d.side && d.side !== 'hero') return; inc('revives', Array.isArray(d.ids) ? Math.max(1, d.ids.length) : 1); flush(); });
ON('heroHeavy', () => { inc('heavy', 1); flush(); });
ON('heroFly', (d) => { if (d.on === false) return; inc('flights', 1); flush(); });
ON('propBroken', (d) => { if (d.byHero === false) return; inc('props', 1); if (cur) cur.props++; flush(); });
// hero/costume changes can come in bursts (10× summon, reward grants): recompute derived stats once per tick
let derivedQueued = false;
function queueDerived() {
  markDirty();
  if (derivedQueued) return;
  derivedQueued = true;
  const run = () => { derivedQueued = false; flush(); };
  if (typeof queueMicrotask === 'function') queueMicrotask(run); else Promise.resolve().then(run);
}
for (const ev of ['heroUnlocked', 'levelUp', 'starUp', 'tierUp', 'heroChanged', 'costumeUnlocked']) ON(ev, queueDerived);
ON('masteryUp', (d) => { const lv = +(d.lv ?? d.level ?? d.mastery); if (Number.isFinite(lv)) max('masteryMax', lv); flush(); });
ON('costumeBought', () => { inc('costumesBought', 1); markDirty(); flush(); });
ON('costumeChanged', () => { inc('costumeChanges', 1); flush(); });
ON('summon', (d) => {
  const res = Array.isArray(d.results) ? d.results : Array.isArray(d.heroes) ? d.heroes.map(id => ({ id })) : [];
  const n = Math.max(1, +d.count || res.length || 1);
  inc('summons', n);
  for (const x of res) {
    const id = typeof x === 'string' ? x : (x?.heroId ?? x?.id);
    const r = +(x?.rarity ?? heroInfo(id)?.rarity ?? 0);
    if (r >= 5) inc('summonMythic', 1); if (r >= 6) inc('summonCosmic', 1);
  }
  markDirty(); flush();
});
ON('missionCleared', (d) => {
  if (d.id == null) return;
  addSet('missions', String(d.id), 'missionsCleared');
  if ((+d.stars || 0) >= 3) addSet('missions3', String(d.id), 'missions3');
  markDirty(); flush();
});
ON('missionRevealed', (d) => { if (d.id != null) addSet('revealed', String(d.id), 'revealed'); flush(); });
ON('endingReached', (d) => {
  const e = String(d.ending ?? d.id ?? ''); if (!e) return;
  addSet('endings', e, null); markDirty(); flush();
});
ON('exploreChest', (d) => { if (addSet('chests', `${d.map ?? '?'}:${d.id ?? d.poi ?? Math.random()}`, 'chests') && d.map) addSet('maps', String(d.map), 'mapsDistinct'); flush(); });
ON('exploreSecret', (d) => { if (addSet('secrets', `${d.map ?? '?'}:${d.id ?? d.poi ?? Math.random()}`, 'secrets') && d.map) addSet('maps', String(d.map), 'mapsDistinct'); flush(); });
ON('questDone', (d) => { if (d.id != null) addSet('quests', String(d.id), 'quests'); flush(); });
ON('achStat', (d) => { if (!d.stat) return; if (d.max != null) max(d.stat, d.max); else inc(d.stat, d.n ?? 1); flush(); });
for (const ev of ['loaded', 'newGame', 'reset', 'appReady']) ON(ev, () => { cur = null; checkAll(true); });

// ------------------------------------------------------------------ screen
const ach = { cat: 'Savaş', filter: 'all' };
/**
 * Display rows for a category. filter: 'all' | 'claim' | 'todo' | 'done'.
 * Order: claimable first, then unfinished (definition order), then claimed.
 */
export function achievementRows(cat = 'Savaş', filter = 'all') {
  const rows = [];
  for (const a of ACHIEVEMENTS) {
    if (a.cat !== cat) continue;
    const s = achState(a.id);
    const claimable = s.done && !s.claimed;
    if (filter === 'claim' && !claimable) continue;
    if (filter === 'todo' && s.done) continue;
    if (filter === 'done' && !s.done) continue;
    const show = s.revealed;
    rows.push({ id: a.id, tier: a.tier, tierName: TIER_INFO[a.tier]?.name || a.tier, color: TIER_INFO[a.tier]?.color || '#fff',
      name: show ? a.name : '???', desc: show ? a.desc : 'İpucu: ' + (a.hint || 'Gizli bir başarım.'), hidden: !show,
      p: s.p, goal: a.goal, pct: Math.max(0, Math.min(100, Math.floor(100 * s.p / a.goal))), done: s.done, claimed: s.claimed, claimable,
      reward: show ? rewardText(a) : (a.reward?.costume ? 'Gizli ödül + kostüm' : 'Gizli ödül'), title: show ? a.title || null : null,
      order: claimable ? 0 : !s.done ? 1 : 2 });
  }
  rows.sort((x, y) => x.order - y.order);
  return rows;
}
function rewardText(a) {
  const r = a.reward || {}; const out = [];
  if (r.gold) out.push(fmtN(r.gold) + ' altın');
  if (r.crystals) out.push(fmtN(r.crystals) + ' kristal');
  for (const [k, n] of Object.entries(r.items || {})) out.push(`${n} ${safe(() => P.ITEMS?.[k]?.name, null) || k}`);
  if (r.costume?.hero) out.push(`${heroInfo(r.costume.hero)?.name || r.costume.hero} Gizli kostümü`);
  if (a.title) out.push(`Unvan: “${a.title}”`);
  return out.join(' · ');
}

export const CSS = `
.ach-root{position:absolute;inset:0;display:flex;flex-direction:column;gap:8px;padding:calc(var(--nl-top) + 6px) calc(10px + var(--nl-sr)) calc(8px + var(--nl-sb)) calc(10px + var(--nl-sl))}
.ach-head{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:10px 14px}
.ach-head .pct{font:800 30px/1 var(--nl-font);color:var(--nl-gold);text-shadow:0 0 14px rgba(255,201,74,.5);min-width:86px}
.ach-head .info{flex:1 1 200px;display:flex;flex-direction:column;gap:5px}
.ach-head .acts{display:flex;gap:8px;flex-wrap:wrap}
.ach-tabs .nl-tab{display:inline-flex;gap:6px;align-items:center}
.ach-tabs .nl-tab small{font:600 11px var(--nl-font);opacity:.75}
.ach-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ach-list{flex:1;min-height:0;display:flex;flex-direction:column;gap:6px;padding-right:2px}
.ach-row{display:grid;grid-template-columns:44px 1fr auto;gap:10px;align-items:center;padding:8px 10px;cursor:default}
.ach-row.claimed{opacity:.62}
.ach-row.claimable{box-shadow:inset 0 0 0 1px rgba(255,201,74,.85),inset 0 0 22px rgba(255,201,74,.18)}
.ach-medal{width:44px;height:44px;display:flex;align-items:center;justify-content:center;font:800 18px var(--nl-font);color:#0a0f1c;
  clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);background:radial-gradient(circle at 35% 30%,#fff,var(--c) 55%,#1e293b 120%)}
.ach-row.hidden .ach-medal{background:radial-gradient(circle at 35% 30%,#64748b,#1e293b);color:#cbd5e1}
.ach-body{min-width:0;display:flex;flex-direction:column;gap:3px}
.ach-name{font:800 16px/1.1 var(--nl-font);letter-spacing:.04em;text-transform:uppercase;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.ach-name .tier{font:700 10px/1 var(--nl-font);padding:2px 6px;border-radius:8px;background:rgba(0,0,0,.45);color:var(--c)}
.ach-desc{font:600 13px/1.25 var(--nl-body);color:var(--nl-dim)}
.ach-rw{font:600 12px/1.2 var(--nl-body);color:var(--nl-gold)}
.ach-side{display:flex;flex-direction:column;align-items:flex-end;gap:4px;min-width:84px}
.ach-ok{font:700 13px var(--nl-font);color:var(--nl-green);letter-spacing:.05em}
.ach-empty{padding:30px;text-align:center;color:var(--nl-dim)}
@media (max-width:520px){.ach-row{grid-template-columns:36px 1fr}.ach-medal{width:36px;height:36px;font-size:15px}.ach-side{grid-column:1/-1;flex-direction:row;justify-content:flex-end;align-items:center}}
`;

function screenHTML() {
  const comp = completion();
  const t = currentTitle();
  const claimN = claimableCount();
  const tabs = CATEGORIES.map(c => {
    const b = comp.byCat[c.id];
    return `<button class="nl-tab nl-dot-anchor ${c.id === ach.cat ? 'active' : ''}" data-act="cat" data-v="${esc(c.id)}">${esc(c.icon)} ${esc(c.name)} <small>${b.done}/${b.total}</small>${b.claimable ? '<i class="nl-badge dot"></i>' : ''}</button>`;
  }).join('');
  const filters = [['all', 'Tümü'], ['claim', 'Toplanabilir'], ['todo', 'Devam Eden'], ['done', 'Tamamlanan']]
    .map(([k, n]) => `<button class="${ach.filter === k ? 'active' : ''}" data-act="filter" data-v="${k}">${n}</button>`).join('');
  const rows = achievementRows(ach.cat, ach.filter);
  const list = rows.length ? rows.map(r => `
    <div class="nl-card ach-row ${r.claimed ? 'claimed' : ''} ${r.claimable ? 'claimable' : ''} ${r.hidden ? 'hidden' : ''}" style="--c:${r.color}">
      <div class="ach-medal">${r.hidden ? '?' : r.done ? '★' : esc(r.tierName[0])}</div>
      <div class="ach-body">
        <div class="ach-name">${esc(r.name)} <span class="tier">${esc(r.tierName)}</span></div>
        <div class="ach-desc">${esc(r.desc)}</div>
        ${r.hidden ? '' : `<div class="nl-bar thin ${r.done ? 'gold' : ''}"><div class="fill" style="width:${r.pct}%"></div></div>`}
        <div class="ach-rw">${esc(r.reward)}</div>
      </div>
      <div class="ach-side">
        ${r.hidden ? '<span class="nl-sub">Gizli</span>' : `<span class="nl-sub">${fmtN(r.p)} / ${fmtN(r.goal)}</span>`}
        ${r.claimable ? `<button class="nl-btn gold small nl-pulse" data-act="claim" data-v="${esc(r.id)}">Topla</button>` : r.claimed ? '<span class="ach-ok">✓ Alındı</span>' : ''}
      </div>
    </div>`).join('') : `<div class="ach-empty">${ach.filter === 'claim' ? 'Bu kategoride toplanacak ödül yok.' : 'Bu filtrede başarım yok.'}</div>`;
  return `
  <div class="nl-panel ach-head">
    <div class="pct">%${comp.pct.toFixed(1).replace('.', ',')}</div>
    <div class="info">
      <div class="nl-title sm">Başarımlar</div>
      <div class="nl-bar gold"><div class="fill" style="width:${comp.pct}%"></div><div class="label">${comp.done} / ${comp.total} tamamlandı</div></div>
      <div class="nl-sub">Unvan: <b class="nl-gold-text">${esc(t || 'Yok')}</b> · ${allTitles().length} unvan</div>
    </div>
    <div class="acts">
      <button class="nl-btn small ghost" data-act="titles">Unvan Seç</button>
      <button class="nl-btn gold small" data-act="claimall" ${claimN ? '' : 'disabled'}>Tümünü Topla${claimN ? ' (' + claimN + ')' : ''}</button>
    </div>
  </div>
  <div class="nl-tabs ach-tabs">${tabs}</div>
  <div class="ach-tools"><div class="nl-seg">${filters}</div><span class="nl-spacer"></span><span class="nl-sub">${esc(ach.cat)}: ${comp.byCat[ach.cat].done}/${comp.byCat[ach.cat].total}</span></div>
  <div class="nl-scroll ach-list">${list}</div>`;
}

function rewardsForPopup(r) {
  // shell.rewardPopup shows gold/crystals/items/shards; costumes & titles go in the text line
  const extra = [];
  for (const c of r.costumes || (r.costume ? [r.costume] : [])) extra.push(`${heroInfo(c.hero)?.name || c.hero}: ${c.name || 'Gizli'} kostümü`);
  for (const t of r.titles || (r.title ? [r.title] : [])) extra.push(`Unvan: ${t}`);
  return extra.join(' · ');
}

let mounted = null;
const sfx = (n) => safe(() => AU.audio?.play?.(n));
function mountScreen(container, params = {}) {
  safe(() => Dom.injectCSS?.(CSS));
  if (params.cat && CATEGORIES.some(c => c.id === params.cat)) ach.cat = params.cat;
  const root = Dom.h ? Dom.h('div', { class: 'ach-root' }) : document.createElement('div');
  root.className = 'ach-root';
  container.appendChild(root);
  let scrollTop = 0;
  const render = () => {
    const sc = root.querySelector?.('.ach-list'); if (sc) scrollTop = sc.scrollTop;
    root.innerHTML = screenHTML();
    const sc2 = root.querySelector?.('.ach-list'); if (sc2 && scrollTop) sc2.scrollTop = scrollTop;
  };
  root.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-act]'); if (!b) return;
    const act = b.getAttribute('data-act'), v = b.getAttribute('data-v');
    if (act === 'cat') { sfx('ui_click'); ach.cat = v; scrollTop = 0; const sc = root.querySelector?.('.ach-list'); if (sc) sc.scrollTop = 0; render(); }
    else if (act === 'filter') { ach.filter = v; render(); }
    else if (act === 'claim') {
      const r = claimAch(v);
      if (!r) { safe(() => Shell.toast?.(achLastError(), { type: 'err' })); return; }
      sfx('ui_buy'); render();
      safe(() => Shell.rewardPopup?.(r, { title: ACH[v]?.name || 'Başarım', text: rewardsForPopup(r) || 'Başarım ödülü' }));
      if (!(r.gold || r.crystals || r.items) && (r.costume || r.title)) safe(() => Shell.toast?.(rewardsForPopup(r), { type: 'gold' }));
    } else if (act === 'claimall') {
      const r = claimAll();
      if (!r) { safe(() => Shell.toast?.(achLastError(), { type: 'err' })); return; }
      render();
      safe(() => Shell.rewardPopup?.(r, { title: `${r.count} Başarım Ödülü`, text: rewardsForPopup(r) || 'Tüm ödüller toplandı' }));
    } else if (act === 'titles') openTitles(render);
  });
  const unsubs = ['achievementDone', 'achievementClaimed', 'titleChanged'].map(n => safe(() => Ev.on?.(n, () => { if (mounted) render(); }), null));
  checkAll(true);
  render();
  mounted = { root, unsubs };
}
function openTitles(onDone) {
  const list = allTitles(); const curT = currentTitle();
  if (!list.length) { safe(() => Shell.toast?.('Henüz unvan yok. Platin ve gizli başarımların ödüllerini topla.')); return; }
  if (!Dom.h) return;
  let close = null;
  const node = Dom.h('div', { class: 'nl-col nl-gap' }, ...[{ title: null }, ...list].map(x => Dom.h('button', {
    class: 'nl-btn block ' + (x.title === curT ? 'primary' : 'ghost'),
    onclick: () => { if (setTitle(x.title)) { sfx('ui_click'); safe(() => Shell.toast?.(x.title ? `Unvan: ${x.title}` : 'Unvan kaldırıldı')); onDone?.(); close?.(); } },
  }, x.title ?? 'Unvan kullanma')));
  close = safe(() => Shell.modal?.({ title: 'Unvan Seç', node, buttons: [{ text: 'Kapat', ghost: true }] }), null);
}
function unmountScreen() {
  if (!mounted) return;
  for (const u of mounted.unsubs) safe(() => u?.());
  mounted = null;
}
/** screen definition (registered with shell as 'achievements'; params: {cat?}) */
export const ACH_SCREEN = { title: 'Başarımlar', bg: 'hidden', mount: mountScreen, unmount: unmountScreen };
safe(() => Shell.registerScreen?.('achievements', ACH_SCREEN));
