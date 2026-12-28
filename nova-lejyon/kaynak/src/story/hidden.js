// NOVA LEJYON v2 — Gizli Görevler (owner: hidden). CONTRACT_V2.md §9. Pure data + tiny builders, Node-safe, never throws at import.
//
// Exports:
//   HIDDEN_MISSIONS  array of Chapter-shaped chains ({ id, name, arena, intro?, outro?, missions:[Mission] }). The story engine
//                    (engine.js setStorySources → toChapters) puts every chain into the 'gizli' saga (kind 'hidden'); each chapter
//                    is `independent` there, so chains order themselves only through their own explicit `unlock` conds.
//                    Every mission: id 'gz-<n>', hidden:true, reveal:Cond (when "???" turns into a real node), unlock:Cond.
//   HIDDEN_HINTS     { 'gz-<n>': Turkish riddle shown on the "???" node before reveal } (also copied onto mission.hint).
//   HIDDEN_NPCS      speakers that are neither heroes nor enemies (cutscene `npcs` table; lines also carry `name`).
//   HIDDEN_FLAGS     { flag: Turkish description } — flags this file sets (gz_* chain markers + 'gizli_yol_tamam').
//   HIDDEN_LIST      flat list of all hidden missions, HIDDEN_BY_ID { id: Mission }.
//
// Design:
//   - Saklı Devler      : secret rematches with the 10 v2 bosses (b2_* with v1 `alt`), revealed by saga flags/choices.
//   - Kahraman Sırları  : hero / star / mastery conditions, solo duels, gizli costumes of hand-made heroes.
//   - Sınıf Mühürleri   : class-count conditions, each unlocks a 6★ generated hero (+ its gizli costume).
//   - Keşif Sırları     : exploration — revealed by Keşif achievements (chests/secrets/maps/portals/side quests).
//   - Kayıp chains      : "Kayıp Arşiv", "Kayıp Yankılar", "Kayıp Yıldız" (3 missions each, each sets a gz_kayip_* flag).
//   - Gizli Yol         : final 5-mission chain (needs all three Kayıp flags + Kozmik Savaş ch.4); its last mission sets
//                         'gizli_yol_tamam', which saga4's hidden ending (s4-6-9) needs.
//   - Perdenin Ardı     : post-game marathon after saga4's hidden ending.
// Every enemy entry with a v2 id (m2_/e2_/b2_) carries `alt` (v1 id); every stage carries `arenaAlt` (v1 arena).
import * as Reg from '../data/heroes.js';

// ------------------------------------------------------------------ fallbacks (v2 → v1)
export const ENEMY_ALT = {
  m2_kalkan_birimi: 'm_robot', m2_tamir_dronu: 'm_drone', m2_kivilcim_topcusu: 'm_nisanci',
  m2_golge_rahibi: 'm_golge', m2_golge_suikastci: 'm_golge', m2_kara_kuzgun: 'm_golge',
  m2_igne_ari: 'm_bocek', m2_asit_tukuren: 'm_bocek', m2_siskin_kese: 'm_bocek',
  m2_saat_nobetcisi: 'm_zaman', m2_kum_okcusu: 'm_zaman',
  m2_bosluk_ruhu: 'm_golge', m2_hiclik_sifacisi: 'm_kristal',
  m2_cete_kabadayisi: 'm_robot', m2_cete_tetikcisi: 'm_nisanci', m2_patlayici_kurye: 'm_drone',
  e2_demir_yargic: 'e_komutan', e2_simsek_muhafizi: 'e_dev_robot', e2_tarikat_basrahibi: 'e_buyucu',
  e2_kovan_muhafizi: 'e_golge_sovalye', e2_cag_sovalyesi: 'e_golge_sovalye', e2_bosluk_kahini: 'e_buyucu',
  e2_kizil_patron: 'e_komutan', e2_hurda_mekanik: 'e_dev_robot',
  b2_zaman_yilani: 'b_zaman_bekcisi', b2_dunya_yiyen: 'b_mekanik_ejder', b2_kara_sancak: 'b_golge_lordu',
  b2_bosluk_titani: 'b_hiclik_yildizi', b2_kovan_imparatorice: 'b_bocek_kralice', b2_firtina_devi: 'b_lav_titan',
  b2_kristal_ejder: 'b_kristal_dev', b2_boyut_soytari: 'b_golge_lordu', b2_dusmus_savasci: 'b_golge_lordu',
  b2_kadim_hukumdar: 'b_robot_imparator',
};
export const ARENA_ALT = {
  kozmos: 'hiclik', karadelik: 'hiclik', savas: 'volkan', kapi: 'zaman', kristalg: 'orman',
  gemi: 'uzay', lab: 'ussu', harabe: 'sehir', gezegen: 'buzul', tapinak: 'zaman',
};

// ------------------------------------------------------------------ builders
const e = (id, count = 1, x) => { const o = { id, count }; if (ENEMY_ALT[id]) o.alt = ENEMY_ALT[id]; return x ? Object.assign(o, x) : o; };
const el = (id, count = 1) => e(id, count, { elite: true });
const boss = (id, level) => { const o = { id }; if (level) o.level = level; if (ENEMY_ALT[id]) o.alt = ENEMY_ALT[id]; return o; };
const W = (enemies, b) => (b ? { enemies, boss: b } : { enemies });
const eh = (heroId, level, stars = 6, tier = 4) => ({ heroId, level, stars, tier });
const ally = (heroId, level = 80, stars = 6, tier = 4) => ({ heroId, level, stars, tier });
function st(arena, enemyLevel, waves, x = {}) {
  const hasBoss = waves.some(w => w && w.boss);
  return Object.assign({ arena, arenaAlt: ARENA_ALT[arena] || arena, enemyLevel, waves, objective: hasBoss ? 'boss' : 'kill' }, x);
}
const surv = (arena, enemyLevel, waves, timeLimit, x = {}) => st(arena, enemyLevel, waves, Object.assign({ objective: 'survive', timeLimit }, x));
const F = {
  demir: (n = 2) => [e('m2_kalkan_birimi', n + 1), e('m2_kivilcim_topcusu', n), e('m2_tamir_dronu', 1)],
  golge: (n = 2) => [e('m2_golge_suikastci', n + 1), e('m2_golge_rahibi', n), e('m2_kara_kuzgun', n)],
  bocek: (n = 2) => [e('m2_igne_ari', n + 1), e('m2_asit_tukuren', n), e('m2_siskin_kese', n)],
  zaman: (n = 2) => [e('m2_saat_nobetcisi', n + 1), e('m2_kum_okcusu', n)],
  bosluk: (n = 2) => [e('m2_bosluk_ruhu', n + 1), e('m2_hiclik_sifacisi', 1)],
  cete: (n = 2) => [e('m2_cete_kabadayisi', n + 1), e('m2_cete_tetikcisi', n), e('m2_patlayici_kurye', 1)],
  lav: (n = 2) => [e('m_lav', n + 1), e('m_kristal', n), e('m_drone', 1)],
  kristal: (n = 2) => [e('m_kristal', n + 1), e('m2_hiclik_sifacisi', 1), e('m2_bosluk_ruhu', n)],
};
const r100 = (n) => Math.round(n / 100) * 100;
/** Team power these (very hard) missions are tuned for: ~10 % above the story curve at the same level. */
const powerAt = (lv) => r100(lv <= 80 ? 90 + lv * 255 : 20500 + (lv - 80) * 440);
const rw = (gold, crystals, extra = {}) => ({
  first: Object.assign({ gold, crystals }, extra),
  repeat: { gold: Math.round(gold * 0.2), crystals: Math.max(15, Math.round(crystals * 0.08)), items: { bio_cip: 8, kristal_toz: 4 } },
});
const cleared = (id) => ({ cleared: id });
const fl = (f) => ({ flag: f });
const S3 = (t) => ['Gizli görevi kazan', 'Hiçbir kahraman düşmeden bitir', `${t} saniyenin altında bitir`];
const safe = (fn, fb) => { try { const v = fn(); return v === undefined || v === null ? fb : v; } catch (err) { return fb; } };
const heroName = (id) => safe(() => Reg.HERO?.[id]?.name, null) || 'gizemli bir kahraman';

// ------------------------------------------------------------------ NPCs
export const HIDDEN_NPCS = {
  npc_arsivci_derin: {
    id: 'npc_arsivci_derin', name: 'Arşivci Derin', title: 'Kayıp Satırların Bekçisi', color: '#fcd34d',
    desc: 'Zaman Arşivi yandığında küllerin arasından kurtardığı sayfaları hâlâ taşıyan yaşlı arşivci. Silinmiş olayları hatırlayan tek kişi.',
    voice: { pitch: 0.9, rate: 0.9 },
  },
  npc_fisilti: {
    id: 'npc_fisilti', name: 'Fısıltı', title: 'Gizli Yolun Sesi', color: '#f472b6',
    desc: 'Kimse onu görmedi. Yalnızca sırların yakınında duyulur; her seferinde bir sonraki kapının yerini söyler ve kaybolur.',
    voice: { pitch: 1.3, rate: 0.85 },
  },
  npc_yildiz_cocugu: {
    id: 'npc_yildiz_cocugu', name: 'Yıldız Çocuğu Ilgın', title: 'Sönmüş Bir Yıldızın Son Kıvılcımı', color: '#93c5fd',
    desc: 'Omnar\'ın bahçesinde filizlenmeden kopan bir yıldız tohumu. Kayıp kardeşlerini arıyor.',
    voice: { pitch: 1.45, rate: 1.05 },
  },
};
const A = 'anlatici';
const L = (who, text, expr, side) => { const o = { who, text }; if (HIDDEN_NPCS[who]) o.name = HIDDEN_NPCS[who].name; if (expr) o.expr = expr; if (side) o.side = side; return o; };
/** CutsceneDef from lines: heroes/enemies that speak become actors, NPCs only speak; cutscene.js picks the cameras. */
function CS(arena, lines, extraActors = []) {
  const speakers = [...new Set([...extraActors, ...lines.map(l => l.who)].filter(w => w && w !== A && !HIDDEN_NPCS[w]))].slice(0, 4);
  const pos = [[-1.8, 1.5], [1.8, 1.5], [0, -6], [-3.2, -1]];
  const actors = speakers.map((id, i) => ({ id, pos: pos[i], facing: i === 0 ? 'a1' : 'a0', anim: /^b2?_/.test(id) ? 'intro' : 'idle', ...(/^b2?_/.test(id) ? { scale: 1.2 } : {}) }));
  const shots = [];
  for (let i = 0; i < lines.length; i += 2) shots.push({ lines: lines.slice(i, i + 2) });
  return { arena, arenaAlt: ARENA_ALT[arena] || arena, npcs: HIDDEN_NPCS, actors, shots };
}

// ------------------------------------------------------------------ mission factory
const HINTS = {};
/**
 * M(n, name, type, desc, hint, o) → Mission. o: { reveal, unlock?, stages, rewards, requires?, difficulty?, energy?, cutscene?,
 * setFlags?, time? }. unlock defaults to reveal (a revealed secret is immediately playable unless the chain says otherwise).
 */
function M(n, name, type, desc, hint, o) {
  const id = `gz-${n}`;
  const lv = Math.max(...o.stages.map(s => s.enemyLevel || 1));
  const multi = o.stages.length;
  const m = {
    id, name, type, desc, hidden: true, hint,
    reveal: o.reveal, unlock: o.unlock !== undefined ? o.unlock : o.reveal,
    stages: o.stages,
    energy: o.energy ?? Math.min(30, 16 + multi * 3 + (type === 'boss' ? 2 : 0)),
    recPower: o.recPower ?? r100(powerAt(lv) * (1 + 0.05 * (multi - 1))),
    requires: Object.assign({ teamSize: 3, minPower: powerAt(lv) }, o.requires || {}),
    difficulty: o.difficulty || 'kabus',
    rewards: o.rewards,
    stars3: S3(o.time || (multi * 150)),
    par: o.time || multi * 150,
  };
  if (m.requires.teamSize === 1) m.requires.minPower = Math.round(m.requires.minPower / 3);
  if (o.requires && o.requires.minPower) m.requires.minPower = o.requires.minPower;
  if (o.cutscene) m.cutscene = o.cutscene;
  if (o.cutscene) m.dialogue = o.cutscene.shots.flatMap(s => s.lines);
  if (o.setFlags) m.setFlags = o.setFlags;
  if (o.choice) m.choice = o.choice;
  HINTS[id] = hint;
  return m;
}

// ================================================================== 1. SAKLI DEVLER — secret boss rematches
const SAKLI_DEVLER = {
  id: 'gz-devler', name: 'Saklı Devler', arena: 'kozmos', arenaAlt: 'hiclik',
  desc: 'Yenildiğini sandığın devler aslında hiç ölmedi. Her biri evrenin bir kıvrımında, daha güçlü bir bedenle bekliyor.',
  missions: [
    M(1, "Çağyutan'ın Kabuğu", 'boss',
      "Beş Kayıp Saniye toplandığında zamanın dibinde bir şey kımıldadı: Çağyutan'ın döktüğü kabuk, kendi başına bir yılana dönüştü. Üç aşamada zamanın içinden geç ve kabuğu parçala.",
      'Beş saniyeyi toplayan, altıncının sesini duyar. Kum saatinin dibinde eski bir deri kımıldıyor.',
      { reveal: { all: [fl('s2_saniye_5'), cleared('s2-7-6')] }, difficulty: 'kabus', time: 420,
        cutscene: CS('zaman', [
          L(A, 'Toplanan beş saniye birbirine değdiği an, Zaman Arşivi\'nin tozlu rafları titredi.'),
          L('npc_arsivci_derin', 'Saniyeleri bir araya getirdiniz... ama onlar bir kafesti. Kafesin içinde ne vardı, hiç sormadınız.', 'hurt', 'R'),
          L('b2_zaman_yilani', 'Bir derimi bıraktım, siz onu yendiniz sandınız. Şimdi derim de aç.', 'smirk', 'R'),
          L('valtor', 'O kabuğu ben mühürlemiştim. Bu kez zamanı geri saramayacağım; kesin olarak bitirmeliyiz.', 'focus', 'L'),
        ]),
        stages: [
          st('zaman', 88, [W(F.zaman(3)), W([el('e2_cag_sovalyesi', 2), ...F.zaman(2)])], { title: 'Donmuş Saniyeler', modifiers: { timeFreeze: { every: 14, duration: 1.5 } } }),
          surv('kapi', 89, [W(F.zaman(4)), W([el('e2_cag_sovalyesi', 2)]), W(F.zaman(4))], 100, { title: 'Kum Seli' }),
          st('zaman', 90, [W([el('e2_cag_sovalyesi', 2), el('e2_bosluk_kahini', 1)], boss('b2_zaman_yilani', 92))], { title: 'Kabuk', modifiers: { enemyHp: 1.3 } }),
        ],
        requires: { cls: ['hiz', 'boyutlar'] },
        rewards: rw(140000, 800, { costume: { hero: 'valtor', tier: 'gizli' }, items: { tier_cekirdek: 4, sandik_boyutlar: 1 }, title: 'Kabuk Kırıcı' }) }),
    M(2, 'Öğütgeç Uyanıyor', 'boss',
      "Savaş alanlarında kırdığın her duvar, her araba, her kule Öğütgeç'in midesine indi. Doyduğunda hurdalıktan yükseldi. Yıkılmış şehirde onu bir daha yere ser.",
      'Ne kadar çok yıkarsan, o kadar çok beslersin. Enkaz bir gün ayağa kalkar.',
      { reveal: { all: [cleared('6-8'), { achievement: 'kes_prop_2' }] }, difficulty: 'kabus', time: 300,
        stages: [
          st('harabe', 70, [W(F.cete(3)), W([el('e2_hurda_mekanik', 2), ...F.demir(2)])], { title: 'Hurdalık' }),
          st('harabe', 72, [W([el('e2_hurda_mekanik', 1), el('e2_kizil_patron', 1)], boss('b2_dunya_yiyen', 74))], { title: 'Demir Mide', modifiers: { enemyHp: 1.35, enemyAtk: 1.1 } }),
        ],
        requires: { cls: ['superguclu', 'teknolojik', 'savasci'] },
        rewards: rw(90000, 600, { costume: { hero: 'granit', tier: 'gizli' }, items: { tier_cekirdek: 3, sandik_superguclu: 1 } }) }),
    M(3, "Mühürdeki Çatlak", 'boss',
      "Kara Sancak'ı mühürledin. Ama mühür, içine kapattığı öfkeyi ikiye böldü: biri taşın içinde, diğeri Ayna Evren'in harabelerinde. Gölgesini bul ve bu kez ışığa çıkar.",
      'Kapatılan kapı ses geçirmez, ama gölge geçirir. Mühürlediğin şeyin bir yarısı dışarıda kaldı.',
      { reveal: { all: [fl('s3_kara_sancak_dustu'), fl('s3_muhur')] }, difficulty: 'efsane', time: 320,
        cutscene: CS('harabe', [
          L('b2_kara_sancak', 'Beni taşa gömdün, ışık çocuğu. Taş da senin gibi; içi boş ve soğuk.', 'smirk', 'R'),
          L('sancak', 'Öfken taşta kalsın diye mühürledim. Sen öfkenin ta kendisisin.', 'angry', 'L'),
        ]),
        stages: [
          st('harabe', 98, [W(F.golge(3)), W([el('e2_tarikat_basrahibi', 2), ...F.golge(2)])], { title: 'Ayna Harabeleri' }),
          st('savas', 100, [W([el('e2_demir_yargic', 2)], boss('b2_kara_sancak', 102))], { title: 'Kara Gölge', enemyHeroes: [eh('golge', 100)], modifiers: { enemyAtk: 1.15 } }),
        ],
        requires: { heroes: ['sancak'] },
        rewards: rw(160000, 900, { costume: { hero: 'sancak', tier: 'gizli' }, items: { tier_cekirdek: 5 }, title: 'Mühür Bekçisi' }) }),
    M(4, 'Kefaret Düellosu', 'hero_quest',
      "Affettiğin Kara Sancak kefaretini tek bir şeyle ödeyebileceğine inanıyor: sana, yalnızca sana karşı dürüst bir düello. Sancak tek başına çıkmalı; Kara Sancak'ın içindeki eski ışığı uyandır.",
      'Affedilen, borcunu kılıçla öder. Ayna karşısında yalnız dur.',
      { reveal: { all: [fl('s3_kara_sancak_dustu'), fl('s3_affet')] }, difficulty: 'efsane', time: 180,
        cutscene: CS('kozmos', [
          L('b2_kara_sancak', 'Bağışlanmak zehir gibi yakıyor. Bana bir kez daha vur; bu kez hakkıyla.', 'hurt', 'R'),
          L('sancak', 'Tamam. Ama bu dövüşün sonunda ikimiz de ayakta kalacağız.', 'focus', 'L'),
        ]),
        stages: [
          st('kozmos', 100, [W([el('e2_cag_sovalyesi', 2)]), W([], boss('b2_kara_sancak', 102))], { title: 'Işık ile Gölge', modifiers: { enemyHp: 1.2 } }),
        ],
        requires: { heroes: ['sancak'], teamSize: 1 },
        rewards: rw(150000, 900, { costume: { hero: 'sancak', tier: 'gizli' }, shards: { sancak: 30 }, title: 'Kefaretin Tanığı' }) }),
    M(5, "Hiçdev'in Yankısı", 'boss',
      "Hiçdev düştüğünde boşlukta bir yankı kaldı. Yankı büyüdü, büyüdükçe yıldızları yuttu. Kara deliğin kıyısında, yanında boşluk ruhlarıyla seni bekliyor.",
      'Bir dev düştüğünde gürültü biter; ama hiçlik susmaz, yankılanır.',
      { reveal: { all: [fl('s3_hicdev_dustu'), { power: 30000 }] }, difficulty: 'efsane', time: 360,
        stages: [
          surv('karadelik', 106, [W(F.bosluk(4)), W([el('e2_bosluk_kahini', 2), ...F.bosluk(3)]), W(F.bosluk(5))], 110, { title: 'Olay Ufku', modifiers: { enemyAtk: 1.1 } }),
          st('karadelik', 108, [W([el('e2_bosluk_kahini', 2)], boss('b2_bosluk_titani', 110))], { title: 'Hiçliğin Kalbi', modifiers: { enemyHp: 1.3 } }),
        ],
        requires: { cls: ['kozmik', 'tanrisal', 'buyucu'] },
        rewards: rw(180000, 1000, { costume: { hero: 'kraliceh', tier: 'gizli' }, items: { tier_cekirdek: 6, sandik_kozmik: 1 } }) }),
    M(6, "Vızırana'nın Bahar Kovanı", 'boss',
      "Zaman kapanından kaçan kovan kraliçesi, Kovan Ormanı'nın en derinine yeni bir kovan ördü. Üç kuşak böcek, bir kraliçe. Yuvayı yumurtadan kurumadan yak.",
      'Kapandan kaçan arı, gelecek baharı bekler. Ormanın derinindeki vızıltıyı dinle.',
      { reveal: { all: [fl('s2_kovan_kapani'), cleared('s2-8-1')] }, difficulty: 'kabus', time: 400,
        stages: [
          st('orman', 88, [W(F.bocek(3)), W(F.bocek(4))], { title: 'Kovan Sınırı' }),
          surv('orman', 89, [W(F.bocek(4)), W([el('e2_kovan_muhafizi', 2), ...F.bocek(2)]), W(F.bocek(5))], 90, { title: 'Yumurta Odası' }),
          st('orman', 90, [W([el('e2_kovan_muhafizi', 2)], boss('b2_kovan_imparatorice', 92))], { title: 'Bahar Kraliçesi', modifiers: { enemyHp: 1.25 } }),
        ],
        requires: { cls: ['mutant', 'uzayli', 'buyucu'] },
        rewards: rw(140000, 800, { costume: { hero: 'yanki', tier: 'gizli' }, items: { tier_cekirdek: 4, sandik_mutant: 1 } }) }),
    M(7, "Tufan'ın Gözü", 'boss',
      "Fırtınanın gölgesini kovaladın; şimdi fırtınanın kendisi seni çağırıyor. Tanrısal kahramanlar Tufan'ın gözünde ancak birlikte ayakta durabilir.",
      'Gök gürlediğinde tanrılar susar; dört tanrısal ses birleşince fırtınanın gözü açılır.',
      { reveal: { all: [cleared('s3-3-9'), { cls: { id: 'tanrisal', n: 4 } }] }, difficulty: 'kabus', time: 330,
        stages: [
          st('volkan', 92, [W([el('e2_simsek_muhafizi', 2), ...F.lav(3)]), W([el('e2_simsek_muhafizi', 2), ...F.lav(2)])], { title: 'Yıldırım Çemberi' }),
          st('gezegen', 94, [W([el('e2_simsek_muhafizi', 2)], boss('b2_firtina_devi', 96))], { title: 'Fırtınanın Gözü', modifiers: { enemyAtk: 1.2 } }),
        ],
        requires: { cls: ['tanrisal'] },
        rewards: rw(150000, 850, { costume: { hero: 'volkar', tier: 'gizli' }, items: { tier_cekirdek: 4, sandik_tanrisal: 1 }, title: 'Fırtına Gözlü' }) }),
    M(8, "Prizmora'nın Kristal Kalbi", 'boss',
      "Prizmora yenildi ama kalbi, kristal mağaraların derinlerinde atmaya devam ediyor. Kalbin etrafında büyüyen yeni kristaller her saniye onu yeniden inşa ediyor.",
      'Kırılan kristal ses verir; o ses mağaranın en derinine kadar iner ve bir kalbi yeniden uyandırır.',
      { reveal: { all: [fl('s3_prizmora_yenildi'), { cls: { id: 'buyucu', n: 3 } }] }, difficulty: 'kabus', time: 330,
        stages: [
          st('kristalg', 96, [W(F.kristal(3)), W([el('e2_bosluk_kahini', 2), ...F.kristal(2)])], { title: 'Kristal Damarları' }),
          st('kristalg', 97, [W([el('e2_bosluk_kahini', 2)], boss('b2_kristal_ejder', 99))], { title: 'Kristal Kalp', modifiers: { enemyHp: 1.3 } }),
        ],
        requires: { cls: ['buyucu', 'kozmik'] },
        rewards: rw(155000, 850, { costume: { hero: 'nebra', tier: 'gizli' }, items: { tier_cekirdek: 4, sandik_buyucu: 1 } }) }),
    M(9, "Kahkahan'ın Son Gösterisi", 'boss',
      "Kahkahan bir gösteri daha hazırladı ve tek seyircisini seçti: Kaosbaz. Kaos ile kaosun düellosu, sahnede kurallar her dalgada değişirken oynanacak.",
      'Soytarı perdeyi kapatmadı; yalnızca kaosun efendisini bekliyor. Kaosbaz\'ı ustalaştır, sahne açılsın.',
      { reveal: { all: [fl('s3_anahtar_kurtarildi'), { mastery: { id: 'kaosbaz', n: 5 } }] }, difficulty: 'kabus', time: 340,
        cutscene: CS('arena', [
          L('b2_boyut_soytari', 'Hanımlar, beyler, boyutlar! Bu gecenin tek gösterisi: Kaos, kaosa karşı!', 'smirk', 'R'),
          L('kaosbaz', 'Senin sahnende oynamam. Ama sahneni yakmaya bayılırım.', 'smirk', 'L'),
        ]),
        stages: [
          st('arena', 94, [W(F.cete(3)), W([el('e2_kizil_patron', 1), ...F.golge(2)])], { title: 'Birinci Perde', modifiers: { enemySpeed: 1.2 } }),
          st('arena', 96, [W([el('e2_tarikat_basrahibi', 2)], boss('b2_boyut_soytari', 98))], { title: 'Son Perde', enemyHeroes: [eh('kaosbaz', 96)], modifiers: { enemyHp: 1.2 } }),
        ],
        requires: { heroes: ['kaosbaz'] },
        rewards: rw(150000, 850, { costume: { hero: 'kaosbaz', tier: 'gizli' }, shards: { kaosbaz: 25 }, title: 'Perde Yakıcı' }) }),
    M(10, "Kırıkkanat'ın Son Yemini", 'boss',
      "Kırıkkanat'ın bir yemini daha vardı ve onu kimseye söylemedi: düştüğü yerde, son bir kez, en iyi savaşçılarla dövüşmek. Savaşçı ve efendi sınıfları onurlu bir sona çağrılıyor.",
      'Kanadı kırık kartal, son uçuşunu düştüğü yerde yapar. Yemin tutulmadan kanat iyileşmez.',
      { reveal: { any: [cleared('8-h1'), { all: [fl('s1_kirikkanat_son'), cleared('8-9')] }] }, difficulty: 'kabus', time: 300,
        stages: [
          st('tapinak', 76, [W([el('e2_cag_sovalyesi', 2), ...F.golge(2)]), W([el('e2_cag_sovalyesi', 3)])], { title: 'Onur Avlusu' }),
          st('tapinak', 78, [W([el('e2_demir_yargic', 1)], boss('b2_dusmus_savasci', 80))], { title: 'Son Yemin', modifiers: { enemyHp: 1.3, enemyAtk: 1.15 },
            variants: [{ when: fl('s1_kirikkanat_dost'), set: { allyNpc: [ally('okcu', 70)], title: 'Son Yemin (Atmaca yanında)' } }] }),
        ],
        requires: { cls: ['savasci', 'efsanevi'] },
        rewards: rw(110000, 700, { costume: { hero: 'okcu', tier: 'gizli' }, items: { tier_cekirdek: 3, sandik_savasci: 1 }, title: 'Yemin Tutan' }) }),
    M(11, "Kadim'in İkizi", 'boss',
      "Kâhin'in son kehaneti bir satırı eksik bıraktı: Kadim Hükümdar uyurken kendi ikizini yazmıştı. Hükümdar uyanmadan, ikizini prizma kapısının ardında sil.",
      'Kehanetin son satırı boş kaldı. Boşluk, kendine bir ikiz yazar.',
      { reveal: { all: [fl('kehanet_tam'), cleared('s4-5-1')] }, difficulty: 'efsane', time: 480,
        cutscene: CS('kapi', [
          L('npc_fisilti', 'Kehanetin eksik satırını okudunuz mu? Okumayın. Silin.', 'focus', 'R'),
          L('b2_kadim_hukumdar', 'Ben uyurken bir kopyamı yazdım. Biri düşerse diğeri devam eder. Siz de öyle değil misiniz?', 'smirk', 'R'),
          L('aeon', 'Kopyalar aslından daha kırılgandır. Satırlarını tek tek sökelim.', 'focus', 'L'),
        ]),
        stages: [
          st('kapi', 112, [W([...F.bosluk(3), el('e2_bosluk_kahini', 2)]), W([el('e2_simsek_muhafizi', 2), el('e2_cag_sovalyesi', 2)])], { title: 'Prizma Kapısı' }),
          surv('kozmos', 113, [W(F.golge(4)), W(F.bosluk(4)), W([el('e2_tarikat_basrahibi', 3)])], 100, { title: 'Silinen Satırlar' }),
          st('kozmos', 114, [W([el('e2_bosluk_kahini', 2)], boss('b2_kadim_hukumdar', 116))], { title: 'İkiz', modifiers: { enemyHp: 1.4 } }),
        ],
        requires: { cls: ['kozmik', 'tanrisal'] },
        rewards: rw(220000, 1300, { costume: { hero: 'aeon', tier: 'gizli' }, items: { tier_cekirdek: 7, sandik_kozmik: 2 }, title: 'İkiz Silici' }) }),
  ],
};

// ================================================================== 2. KAHRAMAN SIRLARI — hero / star / mastery secrets
const KAHRAMAN_SIRLARI = {
  id: 'gz-kahraman', name: 'Kahraman Sırları', arena: 'tapinak', arenaAlt: 'zaman',
  desc: 'Her kahramanın kimseye anlatmadığı bir sırrı vardır. Onları yeterince tanıdığında sırlar da kapını çalar.',
  missions: [
    M(12, "Nebra'nın Yıldız Haritası", 'hero_quest',
      "Beş yıldıza ulaşan Nebra, rünlerinde kayıp bir takımyıldızın haritasını gördü. Haritadaki her yıldız, onu koruyan bir boşluk bekçisi demek.",
      'Beşinci yıldız yandığında rünler yeni bir harita çizer.',
      { reveal: { heroStars: { id: 'nebra', n: 5 } }, difficulty: 'kabus', time: 300,
        stages: [
          st('kozmos', 90, [W(F.bosluk(3)), W([el('e2_bosluk_kahini', 2)])], { title: 'Birinci Yıldız' }),
          st('kozmos', 92, [W([el('e2_bosluk_kahini', 3), ...F.kristal(2)])], { title: 'Kayıp Takımyıldız', modifiers: { enemyHp: 1.2 } }),
        ],
        requires: { heroes: ['nebra'] },
        rewards: rw(120000, 750, { costume: { hero: 'nebra', tier: 'gizli' }, shards: { nebra: 30 }, title: 'Yıldız Haritacısı' }) }),
    M(13, "Ronin'in Yüz Kılıcı", 'hero_quest',
      "Kızıl Ronin yüz düelloyu kazanmadan kılıcını bir daha kınına sokmayacağına yemin etmişti. Doksan dokuzuncu düello tamam; sonuncusu, kendi yansımasına karşı. Yalnız ve kalkansız.",
      'Kılıç yüz kez çekilir, bir kez kınına girer. Yüzüncü rakip aynada bekler.',
      { reveal: { mastery: { id: 'samuray', n: 6 } }, difficulty: 'efsane', time: 200,
        cutscene: CS('volkan', [
          L(A, 'Volkanın kenarında, lav ışığında iki gölge birbirini selamladı. Biri Ronin, diğeri de Ronin.'),
          L('samuray', 'Yüzüncü düello hep en zorudur. Çünkü rakip, ne düşündüğünü bilir.', 'focus', 'L'),
        ]),
        stages: [
          st('volkan', 92, [W([el('e2_cag_sovalyesi', 3)])], { title: 'Doksan Dokuzuncu' }),
          st('volkan', 94, [], { title: 'Yüzüncü Düello', enemyHeroes: [eh('samuray', 96)], modifiers: { enemyHp: 1.5 } }),
        ],
        requires: { heroes: ['samuray'], teamSize: 1 },
        rewards: rw(130000, 800, { costume: { hero: 'samuray', tier: 'gizli' }, shards: { samuray: 30 }, title: 'Yüz Kılıç' }) }),
    M(14, "Zerath'ın Kara Güneşi", 'hero_quest',
      "Altı yıldıza ulaşan Zerath, fethettiği ilk gezegenin kara güneşine geri dönmek istiyor. Orada onu bekleyen ordu, bir zamanlar kendi ordusuydu.",
      'Altıncı yıldız, fatihin unuttuğu ilk güneşi hatırlatır.',
      { reveal: { heroStars: { id: 'zerath', n: 6 } }, difficulty: 'efsane', time: 420,
        stages: [
          st('gezegen', 104, [W(F.demir(3)), W([el('e2_demir_yargic', 2), ...F.demir(2)])], { title: 'Eski Lejyon' }),
          st('volkan', 106, [W(F.lav(4)), W([el('e2_kizil_patron', 2)])], { title: 'Kara Güneş Kapısı' }),
          st('gezegen', 108, [W([el('e2_simsek_muhafizi', 2)], boss('b2_firtina_devi', 110))], { title: 'İlk Fetih', enemyHeroes: [eh('zerath', 106)] }),
        ],
        requires: { heroes: ['zerath'] },
        rewards: rw(200000, 1100, { costume: { hero: 'zerath', tier: 'gizli' }, shards: { zerath: 40 }, title: 'Kara Güneşin Varisi' }) }),
    M(15, "Kraliçe Hiç'in Boş Tahtı", 'hero_quest',
      "Hiçdev düştü, Kraliçe Hiç'in tahtı boş kaldı. Ama boşluk boş durmaz; tahta oturmak isteyen hiçlik ruhları Kraliçe'nin eski sarayını işgal etti.",
      'Taht boş kalırsa hiçlik oturur. Kraliçe dönmeli.',
      { reveal: { all: [{ hero: 'kraliceh' }, cleared('s3-8-5')] }, difficulty: 'kabus', time: 360,
        stages: [
          st('karadelik', 106, [W(F.bosluk(4)), W([el('e2_bosluk_kahini', 2), ...F.bosluk(2)])], { title: 'Saray Kapısı' }),
          st('karadelik', 108, [W([el('e2_tarikat_basrahibi', 2)], boss('b2_bosluk_titani', 109))], { title: 'Boş Taht', modifiers: { enemyHp: 1.2 } }),
        ],
        requires: { heroes: ['kraliceh'] },
        rewards: rw(180000, 1000, { costume: { hero: 'kraliceh', tier: 'gizli' }, shards: { kraliceh: 35 } }) }),
    M(16, "Bozkurt'un Uluyuşu", 'hero_quest',
      "Bozkurt'un ustalığı yedinci basamağa çıktığında, buzulun ötesinden atalarının uluyuşunu duydu. Kar fırtınasında sürünün izini sür ve buz tapınağının bekçilerini geç.",
      'Yedinci basamakta kurt, atalarının sesini duyar. Kar fırtınası izleri siler, ama sesi silemez.',
      { reveal: { mastery: { id: 'bozkurt', n: 7 } }, difficulty: 'kabus', time: 320,
        stages: [
          surv('buzul', 86, [W(F.golge(3)), W([el('e2_cag_sovalyesi', 2)]), W(F.golge(4))], 90, { title: 'Kar Fırtınası', modifiers: { enemySpeed: 1.1 } }),
          st('buzul', 88, [W([el('e2_cag_sovalyesi', 2)], boss('b2_dusmus_savasci', 90))], { title: 'Ataların Bekçisi' }),
        ],
        requires: { heroes: ['bozkurt'] },
        rewards: rw(120000, 750, { costume: { hero: 'bozkurt', tier: 'gizli' }, shards: { bozkurt: 30 }, title: 'Sürünün Sesi' }) }),
    M(17, 'Gece ile Pençe', 'hero_quest',
      "Gece Kuşu ve Gölge Pençe aynı gece, aynı çatıda ve aynı hedefin peşinde karşılaştılar. Gölge suikastçı loncası ikisini de istiyor. Birlikte dövüşün; birbirinizi değil.",
      'Biri gecede uçar, diğeri gölgede yürür. İkisi de dördüncü yıldızına ulaştığında aynı çatıda buluşurlar.',
      { reveal: { all: [{ heroStars: { id: 'gece', n: 4 } }, { heroStars: { id: 'golge', n: 4 } }] }, difficulty: 'kabus', time: 300,
        stages: [
          st('sehir', 80, [W(F.golge(3)), W(F.golge(4))], { title: 'Çatılar' }),
          st('sehir', 82, [W([el('e2_tarikat_basrahibi', 2), el('e2_kizil_patron', 1), ...F.golge(2)])], { title: 'Lonca Başı', modifiers: { enemyHp: 1.25, enemyAtk: 1.1 } }),
        ],
        requires: { heroes: ['gece', 'golge'] },
        rewards: rw(100000, 650, { costume: [{ hero: 'gece', tier: 'gizli' }, { hero: 'golge', tier: 'gizli' }], shards: { gece: 20, golge: 20 } }) }),
    M(18, 'İki Vektör, Tek Saniye', 'hero_quest',
      "Vektör ve Vektör 2099, ikisi de aynı saniyede koşmaya başlarsa zaman bir an duruyor. O an, Çarkkent'in saat nöbetçileri için bir davet. Zaman donarken iki koşucuyu da hayatta tut.",
      'İki koşucu aynı adımı atarsa saat bir an durur. Gelecek, geçmişe yetişsin.',
      { reveal: { all: [{ any: [cleared('9-h1'), cleared('s2-4-8')] }, { heroStars: { id: 'vektor', n: 5 } }] }, difficulty: 'kabus', time: 240,
        stages: [
          surv('lab', 84, [W(F.zaman(4)), W([el('e2_cag_sovalyesi', 2), ...F.demir(2)]), W(F.zaman(5))], 100, { title: 'Donmuş An', modifiers: { timeFreeze: { every: 12, duration: 1.5 } } }),
        ],
        requires: { heroes: ['vektor', 'vektor99'] },
        rewards: rw(100000, 650, { costume: [{ hero: 'vektor', tier: 'gizli' }, { hero: 'vektor99', tier: 'gizli' }], shards: { vektor: 20, vektor99: 20 }, title: 'Sıfır Saniye' }) }),
    M(19, "Yıldız Kraliçesi'nin Kalkanı", 'hero_quest',
      "Yıldız Kalbi için fedakârlık yapıldıysa bile Yıldız Kraliçesi'nin kalkanı yaşıyor. Ustalığı sekize ulaştığında kalkan kendi sınavını açar: dört dalga, tek kalkan.",
      'Sekizinci basamakta kraliçenin kalkanı konuşur. Dört dalgaya göğüs ger.',
      { reveal: { mastery: { id: 'yildizk', n: 8 } }, difficulty: 'efsane', time: 160,
        stages: [
          surv('kozmos', 108, [W(F.demir(4)), W(F.bocek(4)), W(F.bosluk(4)), W([el('e2_simsek_muhafizi', 2), el('e2_demir_yargic', 2)])], 150, { title: 'Kalkan Sınavı', modifiers: { enemyAtk: 1.2 } }),
        ],
        requires: { heroes: ['yildizk'] },
        rewards: rw(190000, 1100, { costume: { hero: 'yildizk', tier: 'gizli' }, shards: { yildizk: 40 }, title: 'Kırılmaz Kalkan' }) }),
  ],
};

// ================================================================== 3. SINIF MÜHÜRLERİ — class counts → 6★ generated heroes
const gen = (id) => ({ unlockHero: id, costume: { hero: id, tier: 'gizli' } });
const SINIF_MUHURLERI = {
  id: 'gz-sinif', name: 'Sınıf Mühürleri', arena: 'kapi', arenaAlt: 'zaman',
  desc: 'Bir sınıftan yeterince kahraman toplandığında o sınıfın kadim mührü çözülür ve mührün arkasında bekleyen efsane Lejyon\'a katılır.',
  missions: [
    M(20, 'Mutant Kovanının Mührü', 'multi',
      `Altı mutant aynı odada nefes aldığında, terk edilmiş genetik laboratuvarın mühürlü kapısı açıldı. İçeride ${heroName('g0200')} bekliyor; ama önce kapıyı koruyan kese yığınlarından geçmelisin.`,
      'Altı farklı genetik kod bir arada olursa laboratuvarın kilidi tanır.',
      { reveal: { cls: { id: 'mutant', n: 6 } }, difficulty: 'kabus', time: 330,
        stages: [
          st('lab', 82, [W(F.bocek(3)), W([e('m2_siskin_kese', 4), e('m2_asit_tukuren', 3)])], { title: 'Kese Yığını' }),
          st('lab', 84, [W([el('e2_kovan_muhafizi', 2), ...F.bocek(2)]), W([el('e2_kovan_muhafizi', 3)])], { title: 'Mühürlü Oda', modifiers: { enemyHp: 1.2 } }),
        ],
        requires: { cls: ['mutant'] },
        rewards: rw(110000, 700, { ...gen('g0200'), items: { sandik_mutant: 2 } }) }),
    M(21, 'Teknoloji Mezarlığı', 'multi',
      `Teknolojik sınıfın yolunu bitiren ve altı makine kahramanı toplayan komutana hurda mezarlığı kapısını açıyor. Mezarlığın en dibinde, ${heroName('g0493')} kendi kendini onarıyor.`,
      'Yolun sonunu gören ve altı makineyi bir araya getiren, paslı kapının şifresini duyar.',
      { reveal: { all: [{ cls: { id: 'teknolojik', n: 6 } }, cleared('cq-teknolojik-6')] }, difficulty: 'kabus', time: 340,
        stages: [
          st('harabe', 84, [W(F.demir(3)), W([el('e2_hurda_mekanik', 2), ...F.cete(2)])], { title: 'Hurda Tepeleri' }),
          st('lab', 86, [W([el('e2_hurda_mekanik', 2), el('e2_demir_yargic', 1)], boss('b2_dunya_yiyen', 88))], { title: 'Onarım Odası' }),
        ],
        requires: { cls: ['teknolojik'] },
        rewards: rw(120000, 750, { ...gen('g0493'), items: { sandik_teknolojik: 2 } }) }),
    M(22, 'Boyutlar Arası Kavşak', 'multi',
      `Kayıp Yankı'yı duyan ve beş boyut yolcusunu toplayan Lejyon, bütün yarıkların kesiştiği kavşağı buldu. Kavşakta kaybolmuş bir gezgin var: ${heroName('g0281')}.`,
      'Beş boyutun yolcusu aynı kavşakta durursa yankı bir yol olur.',
      { reveal: { all: [{ cls: { id: 'boyutlar', n: 5 } }, cleared('s3-1-9')] }, difficulty: 'kabus', time: 380,
        stages: [
          st('kapi', 86, [W(F.golge(3)), W(F.zaman(3))], { title: 'Birinci Yarık' }),
          st('harabe', 87, [W([el('e2_bosluk_kahini', 2), ...F.bosluk(2)])], { title: 'Ayna Yarığı' }),
          st('kapi', 88, [W([el('e2_cag_sovalyesi', 2)], boss('b2_boyut_soytari', 90))], { title: 'Kavşak' }),
        ],
        requires: { cls: ['boyutlar'] },
        rewards: rw(130000, 800, { ...gen('g0281'), items: { sandik_boyutlar: 2 } }) }),
    M(23, 'Konsey Kalıntısı', 'multi',
      `Konsey'i affettin. Konsey'in yıkık kalesinde, af haberini almadan savaşmaya devam eden son muhafızlar var. Beş kozmik kahramanla gel; aralarında esir tutulan ${heroName('g0653')} Lejyon'a katılmak istiyor.`,
      'Affedilen bir meclisin kalesinde hâlâ yanan bir meşale var. Beş kozmik ışık onu görür.',
      { reveal: { all: [{ cls: { id: 'kozmik', n: 5 } }, fl('konsey_af')] }, difficulty: 'efsane', time: 380,
        stages: [
          st('savas', 104, [W(F.demir(3)), W([el('e2_demir_yargic', 2), ...F.golge(2)])], { title: 'Yıkık Kale' }),
          st('savas', 106, [W([el('e2_tarikat_basrahibi', 2), el('e2_demir_yargic', 1)])], { title: 'Son Muhafızlar', enemyHeroes: [eh('zerath', 104)], modifiers: { enemyHp: 1.2 },
            variants: [{ when: fl('omnar_ittifak'), set: { allyNpc: [ally('omnar', 80)], title: 'Son Muhafızlar (Omnar yanında)' } }] }),
        ],
        requires: { cls: ['kozmik'] },
        rewards: rw(180000, 1000, { ...gen('g0653'), items: { sandik_kozmik_sinif: 1, tier_cekirdek: 4 } }) }),
    M(24, 'Hızın Ötesi', 'multi',
      `Şimşek Taktiği'ni ustalıkla uygulayan beş hız uzmanının ardından, ışık hızının da ötesinde koşan biri iz bıraktı: ${heroName('g0166')}. Onu yakalamak için yolu 100 saniyede temizle.`,
      'Hızlı olan kazanır; en hızlı olan iz bırakmaz. Beş şimşek aynı yolda koşunca iz görünür.',
      { reveal: { all: [{ cls: { id: 'hiz', n: 5 } }, { achievement: 'sav_fast_3' }] }, difficulty: 'kabus', time: 100,
        stages: [
          st('sehir', 84, [W(F.cete(3)), W(F.demir(3)), W([el('e2_kizil_patron', 2)])], { title: 'Işık Yolu', timeLimit: 100 }),
        ],
        requires: { cls: ['hiz'] },
        rewards: rw(110000, 700, { ...gen('g0166'), items: { sandik_hiz: 2 } }) }),
    M(25, 'Tanrıların Terazisi', 'multi',
      `Dört tanrısal ve dört efsanevi kahraman aynı tapınakta diz çöktüğünde, terazinin kefeleri dengelenir. Terazinin bekçisi ${heroName('g0035')}, kefeleri bozmaya çalışan tarikata karşı yardım istiyor.`,
      'Dört tanrı, dört efsane. Kefeler eşitlenince tapınağın kapısı aralanır.',
      { reveal: { all: [{ cls: { id: 'tanrisal', n: 4 } }, { cls: { id: 'efsanevi', n: 4 } }] }, difficulty: 'kabus', time: 360,
        stages: [
          st('tapinak', 90, [W(F.golge(3)), W([el('e2_tarikat_basrahibi', 2), ...F.golge(2)])], { title: 'Sol Kefe' }),
          st('tapinak', 92, [W(F.zaman(3)), W([el('e2_cag_sovalyesi', 3)])], { title: 'Sağ Kefe', modifiers: { enemyHp: 1.2 } }),
        ],
        requires: { cls: ['tanrisal', 'efsanevi'] },
        rewards: rw(130000, 800, { ...gen('g0035'), items: { sandik_tanrisal: 1, sandik_efsanevi: 1 } }) }),
  ],
};

// ================================================================== 4. KEŞİF SIRLARI — exploration (Keşif achievements)
const KESIF_SIRLARI = {
  id: 'gz-kesif', name: 'Keşif Sırları', arena: 'gezegen', arenaAlt: 'buzul',
  desc: 'Haritaların kenarında, sandıkların altında, tabletlerin satır aralarında saklanan görevler. Ancak gerçekten keşfedenler bulur.',
  missions: [
    M(26, 'Haritada Olmayan Yer', 'battle',
      'Dört farklı keşif haritasında iz bıraktın. Haritaları üst üste koyunca hiçbirinde olmayan bir nokta belirdi: kristal ormanın ortasında, kimsenin çizmediği bir açıklık.',
      'Dört haritayı üst üste koy. Hiçbirinde olmayan nokta, hepsinin ortasındadır.',
      { reveal: { achievement: 'kes_map_2' }, difficulty: 'zor', time: 240,
        stages: [
          st('kristalg', 60, [W(F.kristal(3)), W([el('e2_bosluk_kahini', 1), ...F.kristal(3)])], { title: 'Çizilmemiş Açıklık' }),
          st('kristalg', 62, [W([el('e2_bosluk_kahini', 2)], boss('b_kristal_dev', 64))], { title: 'Açıklığın Bekçisi' }),
        ],
        rewards: rw(70000, 500, { items: { sandik_kahraman: 2, beceri_kitabi: 6 }, title: 'Haritacı' }) }),
    M(27, 'Sır Avcısının Ödülü', 'battle',
      'On gizli eşya buldun. Hepsinin üzerinde aynı işaret vardı: kırık bir pusula. Pusulanın gösterdiği yer, yıkık şehrin altındaki kaçakçı inleri.',
      'On saklı şeyin hepsinde aynı kırık pusula. Pusula aşağıyı gösterir.',
      { reveal: { achievement: 'kes_secret_2' }, difficulty: 'zor', time: 260,
        stages: [
          st('harabe', 66, [W(F.cete(3)), W([el('e2_kizil_patron', 1), ...F.cete(2)])], { title: 'Kaçakçı İnleri' }),
          st('harabe', 68, [W([el('e2_hurda_mekanik', 2), el('e2_kizil_patron', 1)])], { title: 'Kırık Pusula', modifiers: { enemyHp: 1.2 } }),
        ],
        rewards: rw(80000, 550, { items: { sandik_ekipman: 2, tier_cekirdek: 2 }, title: 'Sır Avcısı' }) }),
    M(28, 'Portalın Öbür Yanı', 'multi',
      'Yirmi beş portal savaşı kazandın. Her portal kapanırken arkasında küçük bir yırtık bıraktı. Yırtıklar birleşti ve tek bir büyük portal oldu. Öbür yanı hiçbir haritada yok.',
      'Kapanan her kapı bir iz bırakır. Yeterince iz birleşince yeni bir kapı açılır.',
      { reveal: { achievement: 'kes_portal_2' }, difficulty: 'kabus', time: 380,
        stages: [
          st('gezegen', 74, [W(F.bocek(3)), W(F.bosluk(3))], { title: 'Yırtık' }),
          surv('uzay', 76, [W(F.demir(3)), W(F.golge(3)), W([el('e2_simsek_muhafizi', 2)])], 90, { title: 'Portal Fırtınası' }),
          st('gezegen', 78, [W([el('e2_bosluk_kahini', 2)], boss('b_hiclik_yildizi', 80))], { title: 'Öbür Yan' }),
        ],
        rewards: rw(100000, 650, { items: { sandik_kozmik: 1, tier_cekirdek: 3 }, title: 'Portal Yürüyücüsü' }) }),
    M(29, 'Kasabanın Borcu', 'escort',
      'On yan görevde yardım ettiğin kasabalılar sana bir borç ödemek istiyor: kasabalarını yıllardır haraca bağlayan çeteyi bulmuşlar. Kasabalıların gönüllü muhafızı hayatta kalmalı.',
      'Yardım ettiğin herkes bir gün sana döner. On iyilik, bir ordu eder.',
      { reveal: { achievement: 'kes_quest_2' }, difficulty: 'zor', time: 120,
        stages: [
          surv('sehir', 64, [W(F.cete(3)), W(F.cete(4)), W([el('e2_kizil_patron', 2), ...F.cete(2)])], 110, { title: 'Kasaba Meydanı', allyNpc: [ally('kale', 60, 4, 2)] }),
        ],
        rewards: rw(70000, 500, { items: { sandik_destek: 1, altin_kesesi: 2, enerji_icecegi: 3 }, title: 'Kasabanın Dostu' }) }),
    M(30, "Hazine Lordu'nun Mirası", 'multi',
      'Elli sandık açtın; ellisinin de kilidinde aynı arma vardı. Armanın sahibi, kendi hazinesini kuran ve onu volkanın içine gömen eski bir lord. Mirası hâlâ korunuyor.',
      'Elli kilitte aynı arma. Armanın sahibi hazinesini ateşin içine saklamış.',
      { reveal: { achievement: 'kes_chest_2' }, difficulty: 'kabus', time: 340,
        stages: [
          st('volkan', 72, [W(F.lav(3)), W([el('e2_kizil_patron', 1), ...F.lav(3)])], { title: 'Lav Kasası' }),
          st('volkan', 74, [W([el('e2_hurda_mekanik', 2)], boss('b_lav_titan', 76))], { title: 'Mirasın Bekçisi', modifiers: { enemyHp: 1.25 } }),
        ],
        rewards: rw(160000, 600, { items: { sandik_kahraman: 3, altin_kesesi: 3, tier_cekirdek: 2 }, title: 'Hazine Lordu' }) }),
  ],
};

// ================================================================== 5. KAYIP ARŞİV (Kayıp chain 1)
const KAYIP_ARSIV = {
  id: 'gz-kayip-arsiv', name: 'Kayıp Arşiv', arena: 'zaman', arenaAlt: 'zaman',
  desc: 'Zaman Arşivi yandığında bazı sayfalar kaybolmadı; çalındı. Arşivci Derin, Lejyon\'u kayıp satırların peşine düşürüyor.',
  missions: [
    M(31, 'Kayıp Arşiv I: Kül Sayfalar', 'multi',
      "Üstat'ın ihanetinden sonra Arşivci Derin, yanan arşivin küllerinde bir sayfanın eksik olduğunu fark etti. Sayfa, kum muhafızlarının kervanıyla taşınıyor.",
      'Bir hain her şeyi yakar, ama bir sayfayı yanında götürür. Hatıraları ya da sırları kurtaran, külleri karıştırmaya başlar.',
      { reveal: { all: [cleared('s2-5-3'), { any: [fl('s2_valtor_hatira'), fl('s2_ezelya_sirri')] }] }, difficulty: 'kabus', time: 300,
        cutscene: CS('zaman', [
          L('npc_arsivci_derin', 'Herkes arşivin yandığını sanıyor. Hayır; önce soyuldu, sonra yakıldı. Bir sayfa eksik.', 'focus', 'R'),
          L('tilki', 'Eksik sayfa nerede, Arşivci?', 'focus', 'L'),
          L('npc_arsivci_derin', 'Kum Okçuları\'nın kervanında. Ve sayfanın üzerinde sizin adınız yazıyor.', 'hurt', 'R'),
        ]),
        stages: [
          st('zaman', 78, [W(F.zaman(3)), W([el('e2_cag_sovalyesi', 1), ...F.zaman(3)])], { title: 'Kervan Yolu' }),
          st('tapinak', 80, [W([el('e2_cag_sovalyesi', 2), ...F.zaman(2)])], { title: 'Kül Sayfa', modifiers: { enemyHp: 1.2 } }),
        ],
        rewards: rw(100000, 600, { items: { beceri_kitabi: 8, tier_cekirdek: 2 } }) }),
    M(32, 'Kayıp Arşiv II: Silinmiş Tarih', 'survival',
      'Sayfa bir tarihi anlatıyor: hiç yaşanmamış bir gün. O günü okuyan herkesin gölgesi kendisine saldırıyor. Arşivci sayfayı çözerken 120 saniye dayan.',
      'Yaşanmamış gün okunursa gölgeler sahibini tanımaz.',
      { reveal: cleared('gz-31'), unlock: cleared('gz-31'), difficulty: 'kabus', time: 125,
        stages: [
          surv('zaman', 82, [W(F.golge(3)), W(F.zaman(4)), W([el('e2_tarikat_basrahibi', 2), ...F.golge(2)]), W(F.golge(4))], 120, { title: 'Hiç Yaşanmamış Gün', modifiers: { enemyAtk: 1.15 } }),
        ],
        rewards: rw(110000, 650, { items: { tier_cekirdek: 3 }, shards: { tilki: 15 } }) }),
    M(33, 'Kayıp Arşiv III: Satırın Sahibi', 'boss',
      "Sayfanın yazarı ortaya çıktı: Devran'ın hiç bilinmeyen öğrencisi, zamanı yeniden yazmak için Çağyutan'ın gücünü ödünç almış. Satırı geri al ve arşive iade et.",
      'Her sayfanın bir yazarı vardır. Yazar, kalemini geri almak için gelir.',
      { reveal: cleared('gz-32'), unlock: cleared('gz-32'), difficulty: 'efsane', time: 360,
        stages: [
          st('kapi', 84, [W([el('e2_cag_sovalyesi', 2), el('e2_bosluk_kahini', 1)])], { title: 'Kalem' }),
          st('zaman', 86, [W([el('e2_cag_sovalyesi', 2)], boss('b_zaman_bekcisi', 88))], { title: 'Satırın Sahibi', enemyHeroes: [eh('valtor', 84)], modifiers: { enemyHp: 1.3 } }),
        ],
        setFlags: ['gz_kayip_arsiv'],
        rewards: rw(150000, 900, { costume: { hero: 'tilki', tier: 'gizli' }, items: { tier_cekirdek: 4 }, title: 'Arşivin Kurtarıcısı' }) }),
  ],
};

// ================================================================== 6. KAYIP YANKILAR (Kayıp chain 2)
const KAYIP_YANKILAR = {
  id: 'gz-kayip-yanki', name: 'Kayıp Yankılar', arena: 'harabe', arenaAlt: 'sehir',
  desc: 'Kırılma Çağı bittiğinde bazı sesler yerine dönmedi. Kurtarılan yankılar, kaybolanları arıyor.',
  missions: [
    M(34, 'Kayıp Yankılar I: Durmuş Kule', 'multi',
      'Vektör geleceği kurtardığında Nova Şehri\'nin saat kulesi bir saniye geride kaldı. O saniyede kalan yankılar artık yardım istiyor.',
      'Kurtarılan bir yankı, kurtarılamayanları duyar. Şehrin saati bir saniye geride.',
      { reveal: { all: [cleared('6-8'), { any: [fl('s1_vektor_kurtuldu'), cleared('10-gizli')] }] }, difficulty: 'kabus', time: 300,
        cutscene: CS('harabe', [
          L('vektor', 'Kule saati bir saniye geride. Ben hiç geç kalmam; bu, birinin beni çağırdığı anlamına gelir.', 'focus', 'L'),
          L('npc_fisilti', 'Kaybolan yankılar sayılmaz, Vektör. Ama sen saydın. Şimdi peşlerine düş.', 'focus', 'R'),
        ]),
        stages: [
          st('harabe', 74, [W(F.demir(3)), W(F.cete(3))], { title: 'Kule Avlusu' }),
          st('harabe', 76, [W([el('e2_demir_yargic', 2), ...F.demir(2)])], { title: 'Saat Odası', modifiers: { enemyHp: 1.2 } }),
        ],
        rewards: rw(90000, 600, { items: { beceri_kitabi: 6, tier_cekirdek: 2 }, shards: { vektor: 15 } }) }),
    M(35, 'Kayıp Yankılar II: Kırık Kanatların Şarkısı', 'escort',
      'Yankıların biri, eski bir Lejyon ozanının sesi. Ses taşıyıcı Işık Ana\'yı mezarlıktan geçir; gölge rahipleri sesi yutmak istiyor.',
      'Bir ozanın son şarkısı yarım kaldı. Şarkıyı taşıyan ışığı koru.',
      { reveal: cleared('gz-34'), unlock: cleared('gz-34'), difficulty: 'kabus', time: 130,
        stages: [
          surv('tapinak', 78, [W(F.golge(3)), W(F.golge(4)), W([el('e2_tarikat_basrahibi', 2)])], 120, { title: 'Sessiz Mezarlık', allyNpc: [ally('isik', 70, 5, 3)] }),
        ],
        rewards: rw(100000, 650, { items: { tier_cekirdek: 3 }, shards: { isik: 15 } }) }),
    M(36, 'Kayıp Yankılar III: Hiç Duyulmayan Ses', 'boss',
      'Son yankı, Hiçlik Yıldızı\'nın çekirdeğine hapsolmuş. Yıldız onu bırakmazsa yankı sonsuza dek susacak. Yıldızı kır, yankıyı serbest bırak.',
      'Hiçliğin içinde bir ses var; ama hiçlik sesi sevmez.',
      { reveal: cleared('gz-35'), unlock: cleared('gz-35'), difficulty: 'efsane', time: 360,
        stages: [
          st('hiclik', 80, [W(F.bosluk(3)), W([el('e2_bosluk_kahini', 2), ...F.bosluk(2)])], { title: 'Sessiz Çekirdek' }),
          st('hiclik', 82, [W([el('e2_bosluk_kahini', 2)], boss('b_hiclik_yildizi', 85))], { title: 'Yankı', modifiers: { enemyHp: 1.4, enemyAtk: 1.1 } }),
        ],
        setFlags: ['gz_kayip_yanki'],
        rewards: rw(140000, 850, { costume: { hero: 'isik', tier: 'gizli' }, items: { tier_cekirdek: 4 }, title: 'Yankı Taşıyıcı' }) }),
  ],
};

// ================================================================== 7. KAYIP YILDIZ (Kayıp chain 3)
const KAYIP_YILDIZ = {
  id: 'gz-kayip-yildiz', name: 'Kayıp Yıldız', arena: 'kozmos', arenaAlt: 'hiclik',
  desc: 'Yıldız Bahçesi\'nden kopan bir tohum, kardeşlerini arıyor. Omnar\'ın bahçesinin bilmediği bir köşesi var.',
  missions: [
    M(37, 'Kayıp Yıldız I: Filizlenmeyen Tohum', 'escort',
      'Yıldız Bahçesi\'nde bir tohum filizlenmeden koptu ve konuşmaya başladı: Yıldız Çocuğu Ilgın. Onu kara kuzgunların gagasından koru.',
      'Bahçede bir tohum eksik. Bahçıvanla konuşan, kaybolan tohumu da duyar.',
      { reveal: { all: [fl('s3_yildiz_bahcesi'), cleared('s4-1-6')] }, difficulty: 'kabus', time: 130,
        cutscene: CS('kozmos', [
          L('npc_yildiz_cocugu', 'Kardeşlerim gökte değil. Biri onları topladı, kafese koydu. Duyuyorum, ağlıyorlar.', 'hurt', 'R'),
          L('omnar', 'Bahçemden bir tohum çalınmış ve ben fark etmemişim. Bu bir bahçıvan için en büyük utançtır.', 'angry', 'L'),
        ]),
        stages: [
          surv('kozmos', 94, [W(F.golge(3)), W([e('m2_kara_kuzgun', 6)]), W([el('e2_tarikat_basrahibi', 2), ...F.golge(2)])], 120, { title: 'Kuzgun Göğü', allyNpc: [ally('omnar', 80)] }),
        ],
        rewards: rw(150000, 800, { items: { tier_cekirdek: 4 }, shards: { omnar: 15 } }) }),
    M(38, 'Kayıp Yıldız II: Yıldız Kafesi', 'multi',
      'Tohumlar, Boşluk Kültü\'nün kara delik kıyısındaki kafes istasyonunda. Üç kafes, üç muhafız ekibi. Can aşamalar arasında yenilenmez.',
      'Kafesteki yıldız sönmez ama parlamaz da. Üç kafesin anahtarı üç ayrı elde.',
      { reveal: cleared('gz-37'), unlock: cleared('gz-37'), difficulty: 'efsane', time: 420,
        stages: [
          st('karadelik', 98, [W(F.bosluk(3)), W([el('e2_bosluk_kahini', 2)])], { title: 'Birinci Kafes' }),
          st('gemi', 99, [W(F.demir(3)), W([el('e2_simsek_muhafizi', 2)])], { title: 'İkinci Kafes' }),
          st('karadelik', 100, [W([el('e2_bosluk_kahini', 2), el('e2_demir_yargic', 2)])], { title: 'Üçüncü Kafes', modifiers: { enemyHp: 1.2 } }),
        ],
        rewards: rw(170000, 900, { items: { tier_cekirdek: 5, sandik_kozmik: 1 } }) }),
    M(39, 'Kayıp Yıldız III: Yıldız Yiyen', 'boss',
      'Kafeslerin sahibi Prizmora\'nın kristal sürüsünden doğan bir ejder: yıldızları yiyip kristale çeviriyor. Tohumlar özgür kalsın diye ejderi düşür.',
      'Yıldız yiyen kristal olur; kristal kırılınca yıldız geri doğar.',
      { reveal: cleared('gz-38'), unlock: cleared('gz-38'), difficulty: 'efsane', time: 360,
        stages: [
          st('kristalg', 102, [W(F.kristal(4)), W([el('e2_bosluk_kahini', 2)])], { title: 'Kristal Gök' }),
          st('kozmos', 104, [W([el('e2_simsek_muhafizi', 2)], boss('b2_kristal_ejder', 106))], { title: 'Yıldız Yiyen', allyNpc: [ally('omnar', 80)], modifiers: { enemyHp: 1.4 } }),
        ],
        setFlags: ['gz_kayip_yildiz'],
        rewards: rw(200000, 1100, { costume: { hero: 'omnar', tier: 'gizli' }, items: { tier_cekirdek: 5 }, title: 'Yıldız Bahçıvanı' }) }),
  ],
};

// ================================================================== 8. GİZLİ YOL — final hidden chain → 'gizli_yol_tamam'
const GIZLI_YOL_START = { all: [fl('gz_kayip_arsiv'), fl('gz_kayip_yanki'), fl('gz_kayip_yildiz'), cleared('s4-4-8')] };
const GIZLI_YOL = {
  id: 'gz-gizli-yol', name: 'Gizli Yol', arena: 'karadelik', arenaAlt: 'hiclik',
  desc: 'Üç kayıp şey bulundu: bir sayfa, bir yankı, bir yıldız. Fısıltı, üçünün aynı yolu gösterdiğini söylüyor; evrenin ilk satırına giden yolu.',
  missions: [
    M(40, 'Gizli Yol I: Üç İşaret', 'multi',
      'Kül sayfa, kayıp yankı ve yıldız tohumu bir araya geldiğinde kara deliğin kıyısında bir yol çizdi. Yolun başını koruyan Kadim\'in eski muhafızlarını geç.',
      'Bir sayfa, bir ses, bir ışık. Üçü aynı yöne bakınca yol görünür.',
      { reveal: GIZLI_YOL_START, difficulty: 'efsane', time: 420,
        cutscene: CS('karadelik', [
          L('npc_fisilti', 'Sayfa yazılmayanı, yankı söylenmeyeni, yıldız yanmayanı hatırlar. Üçü birlikte ilk satırı hatırlar.', 'focus', 'R'),
          L('sancak', 'İlk satır mı? Kadim\'in kendini yazdığı satır?', 'surprised', 'L'),
          L('npc_fisilti', 'Ondan da önce. Kadim\'in bile okuyamadığı satır. Yürü, sancaktar. Yol seni tanıyor.', 'focus', 'R'),
        ]),
        stages: [
          st('karadelik', 108, [W(F.golge(3)), W([el('e2_cag_sovalyesi', 2), ...F.golge(2)])], { title: 'Sayfanın İzi' }),
          st('hiclik', 109, [W(F.bosluk(4)), W([el('e2_bosluk_kahini', 2)])], { title: 'Yankının İzi' }),
          st('kozmos', 110, [W([el('e2_simsek_muhafizi', 2), el('e2_demir_yargic', 2)])], { title: 'Yıldızın İzi', modifiers: { enemyHp: 1.2 } }),
        ],
        rewards: rw(200000, 1000, { items: { tier_cekirdek: 5 } }) }),
    M(41, 'Gizli Yol II: Unutulmuş Lejyonun Kampı', 'defense',
      'Yolun ortasında bin çağ önce kurulmuş bir kamp: Son Lejyoner\'in lejyonunun son durağı. Kampın ateşi yeniden yanarken Kadim\'in gölgeleri saldırıyor. 160 saniye boyunca ateşi koru.',
      'Bin yıllık bir ateş tek bir kıvılcımla yeniden yanar. Ama kıvılcımı gören yalnızca sen değilsin.',
      { reveal: cleared('gz-40'), unlock: cleared('gz-40'), difficulty: 'efsane', time: 165,
        stages: [
          surv('harabe', 111, [W(F.golge(4)), W(F.bocek(4)), W([el('e2_tarikat_basrahibi', 2), el('e2_kovan_muhafizi', 2)]), W(F.bosluk(5))], 160, { title: 'Kamp Ateşi', modifiers: { enemyAtk: 1.2 } }),
        ],
        rewards: rw(210000, 1050, { items: { tier_cekirdek: 5 }, shards: { sancak: 25 } }) }),
    M(42, 'Gizli Yol III: Aynadaki Lejyon', 'multi',
      'Yol, Lejyon\'un kendi yansımalarından oluşan bir koridora açılıyor. Her yansıma, verdiğin kararların öbür yanını seçmiş bir kahraman. Kendi seçimlerinle yüzleş.',
      'Her seçim bir yol açar, bir yol kapatır. Kapanan yollarda yaşayanlar seni bekliyor.',
      { reveal: cleared('gz-41'), unlock: cleared('gz-41'), difficulty: 'efsane', time: 400,
        stages: [
          st('kapi', 112, [W([el('e2_cag_sovalyesi', 2)])], { title: 'Birinci Yansıma', enemyHeroes: [eh('golge', 112), eh('nebra', 112)] }),
          st('kapi', 113, [W([el('e2_bosluk_kahini', 2)])], { title: 'İkinci Yansıma', enemyHeroes: [eh('samuray', 113), eh('zerath', 113)],
            variants: [{ when: fl('konsey_af'), set: { enemyHeroes: [eh('samuray', 113), eh('valtor', 113)], title: 'İkinci Yansıma (Affedilmemiş Valtor)' } }] }),
        ],
        requires: { cls: ['kozmik', 'tanrisal', 'boyutlar'] },
        rewards: rw(220000, 1100, { items: { tier_cekirdek: 6 }, title: 'Yansımasını Yenen' }) }),
    M(43, 'Gizli Yol IV: Satırların Bekçisi', 'boss',
      'İlk satıra giden yolun son bekçisi uyanıyor: Kadim\'in uykusunu bin çağ boyunca koruyan Hiçdev\'in atası. Üç aşama, tek can, hiç ara yok.',
      'Bekçinin bekçisi de uyur. Uyandığında karşısında üç kayıp şeyi taşıyan birini görmeli.',
      { reveal: cleared('gz-42'), unlock: { all: [cleared('gz-42'), cleared('s4-5-8')] }, difficulty: 'efsane', time: 480,
        stages: [
          st('karadelik', 114, [W([...F.bosluk(3), el('e2_bosluk_kahini', 2)])], { title: 'Kara Kapı' }),
          st('karadelik', 115, [W([el('e2_demir_yargic', 2)], boss('b2_dunya_yiyen', 116))], { title: 'Öğüten Kapı' }),
          st('karadelik', 116, [W([el('e2_bosluk_kahini', 2)], boss('b2_bosluk_titani', 118))], { title: 'Ata Bekçi', modifiers: { enemyHp: 1.5, enemyAtk: 1.15 } }),
        ],
        requires: { cls: ['kozmik', 'tanrisal'] },
        rewards: rw(250000, 1300, { items: { tier_cekirdek: 7, sandik_kozmik: 2 } }) }),
    M(44, 'Gizli Yol V: İlk Satırın Eşiği', 'boss',
      'Yolun sonunda bir eşik ve eşikte Kadim Hükümdar\'ın bile hatırlamadığı bir yankı: kendi ilk hali. Onu yen; ilk satırın kapısı Lejyon\'a açılsın. Bu yol bittiğinde Kozmik Savaş\'ın gerçek sonu mümkün olacak.',
      'Yolun sonu bir kapı değil, bir eşik. Eşiği geçen, hikâyenin ilk satırını okur.',
      { reveal: cleared('gz-43'), unlock: { all: [cleared('gz-43'), { level: 80 }] }, difficulty: 'olumcul', time: 600,
        cutscene: CS('kozmos', [
          L('b2_kadim_hukumdar', 'Bu yolu kimse yürümedi. Ben bile. Kimsiniz siz?', 'surprised', 'R'),
          L('sancak', 'Kenara düşülmüş notlar. Senin söylediğin gibi.', 'focus', 'L'),
          L('npc_fisilti', 'Eşikten geçin. Gerisi artık sizin hikâyeniz.', 'focus', 'R'),
        ]),
        stages: [
          st('kapi', 117, [W([el('e2_cag_sovalyesi', 2)], boss('b2_zaman_yilani', 118))], { title: 'Zamanın Eşiği' }),
          st('savas', 118, [W([el('e2_kizil_patron', 2)], boss('b2_kara_sancak', 119))], { title: 'Gölgenin Eşiği' }),
          st('kozmos', 120, [W([...F.bosluk(3)], boss('b2_kadim_hukumdar', 120))], { title: 'İlk Satırın Eşiği', modifiers: { enemyHp: 1.6, enemyAtk: 1.2 },
            variants: [
              { when: fl('hayalet_lejyon_cagrildi'), set: { allyNpc: [ally('sancak', 80)], title: 'İlk Satırın Eşiği (Hayalet Lejyon yanında)' } },
              { when: fl('omnar_ittifak'), set: { allyNpc: [ally('omnar', 80)] } },
            ] }),
        ],
        requires: { heroes: ['sancak'], cls: ['kozmik', 'tanrisal'] },
        setFlags: ['gizli_yol_tamam'],
        rewards: rw(300000, 2000, { ...gen('g1666'), items: { tier_cekirdek: 10, sandik_kozmik: 3 }, title: 'Gizli Yolun Yolcusu' }) }),
  ],
};

// ================================================================== 9. PERDENİN ARDI — post-game
const PERDENIN_ARDI = {
  id: 'gz-perde', name: 'Perdenin Ardı', arena: 'kozmos', arenaAlt: 'hiclik',
  desc: 'Hikâye bitti. Ama bir hikâyenin bittiği yerde başka biri kalemi eline alır.',
  missions: [
    M(45, 'Perdenin Ardındaki Satır', 'boss',
      'Gerçek sonu gördün. Perde kapanırken arkasında bir satır daha parladı: bütün devlerin aynı anda geri döndüğü bir son. Altı aşamalı, hiç ara vermeyen ölümcül bir maraton.',
      'Son satır okunduğunda perde iner. Perdenin ardında hâlâ biri yazıyor.',
      { reveal: fl('s4_son_gizli'), difficulty: 'olumcul', time: 900, energy: 30,
        stages: [
          st('zaman', 118, [W([el('e2_cag_sovalyesi', 2)], boss('b2_zaman_yilani', 120))], { title: 'Birinci Perde — Zaman' }),
          st('orman', 118, [W([el('e2_kovan_muhafizi', 2)], boss('b2_kovan_imparatorice', 120))], { title: 'İkinci Perde — Kovan' }),
          st('gezegen', 119, [W([el('e2_simsek_muhafizi', 2)], boss('b2_firtina_devi', 120))], { title: 'Üçüncü Perde — Fırtına' }),
          st('arena', 119, [W([el('e2_kizil_patron', 2)], boss('b2_boyut_soytari', 120))], { title: 'Dördüncü Perde — Kahkaha' }),
          st('tapinak', 120, [W([el('e2_demir_yargic', 2)], boss('b2_dusmus_savasci', 120))], { title: 'Beşinci Perde — Yemin' }),
          st('kozmos', 120, [W([...F.bosluk(3)], boss('b2_kadim_hukumdar', 120))], { title: 'Son Perde — Kalem', modifiers: { enemyHp: 2 } }),
        ],
        requires: { cls: ['kozmik', 'tanrisal'], minPower: 40000 },
        rewards: rw(500000, 3000, { ...gen('g1468'), items: { tier_cekirdek: 15, sandik_kozmik: 5, sandik_ebedi: 1 }, title: 'Sonsuz Lejyoner' }) }),
  ],
};

// ------------------------------------------------------------------ exports
export const HIDDEN_MISSIONS = [SAKLI_DEVLER, KAHRAMAN_SIRLARI, SINIF_MUHURLERI, KESIF_SIRLARI, KAYIP_ARSIV, KAYIP_YANKILAR, KAYIP_YILDIZ, GIZLI_YOL, PERDENIN_ARDI];
export const HIDDEN_LIST = HIDDEN_MISSIONS.flatMap(ch => ch.missions);
export const HIDDEN_BY_ID = Object.fromEntries(HIDDEN_LIST.map(m => [m.id, m]));
export const HIDDEN_HINTS = Object.freeze({ ...HINTS });
export const HIDDEN_FLAGS = {
  gz_kayip_arsiv: 'Kayıp Arşiv tamamlandı: Zaman Arşivi\'nin çalınan sayfası geri alındı.',
  gz_kayip_yanki: 'Kayıp Yankılar tamamlandı: Hiçlik Yıldızı\'ndaki son yankı serbest.',
  gz_kayip_yildiz: 'Kayıp Yıldız tamamlandı: Yıldız tohumları kafesten kurtarıldı.',
  gizli_yol_tamam: 'Gizli Yol tamamlandı: İlk Satır\'ın eşiği açıldı (Kozmik Savaş gizli sonu için gerekli).',
};
/** Hint for a hidden mission (riddle shown on its "???" node), '' when unknown. */
export function hiddenHint(id) { return HIDDEN_HINTS[id] || ''; }
export default HIDDEN_MISSIONS;
