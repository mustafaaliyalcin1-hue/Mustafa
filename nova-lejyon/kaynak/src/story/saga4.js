// Saga 4 — "Kozmik Savaş" (owner: saga4). Pure data module: no DOM, no imports, never throws at import.
// Schema: CONTRACT_V2.md §9 (Saga / Chapter / Mission / StageCfg / Cond / CutsceneDef).
//
// Conventions used here (the engine reads them; extras on top of the contract are optional for other readers):
//  - every enemy entry carries `alt`: a v1 enemy id used when the v2 id (m2_/e2_/b2_) is unavailable (engine.mapEnemyId).
//  - every StageCfg carries `arenaAlt`: a v1 arena id for when the v2/v3 arena (kozmos, karadelik, savas, kapi…) is unavailable.
//  - `allyNpc: [{heroId, level, stars, tier}]` = AI-controlled allied heroes on the player's side (passed through to battle).
//  - `enemyHeroes: [{heroId, level, stars, tier}]` = AI enemy heroes (v1 battle config).
//  - stage `variants: [{when: Cond, set: {...}}]` = flag-driven overrides (engine.stageVariant) — Omnar/Aeon/Konsey change sides.
//  - `title` on a StageCfg = banner title for that stage.
//  - zero-stage missions (type 'epilog', epilogue:true, stages:[]) are the ending cinematics: the engine plays `cutscene`,
//    spends no energy, grants rewards and records `ending` — so each ending has its own after-battle cinematic.
//  - Line `who` = hero id | enemy id | NPC id ('npc_*', table NPCS below; NPC lines also carry `name`) | 'anlatici'.
//    Cutscene actors are heroes/enemies only (cutscene.js builds those); NPCs speak over the comm channel.
//
// Flags this saga sets (choices) — later missions branch on them:
//  omnar_ittifak | omnar_suphe     (s4-1-6)  Omnar fights with you (s4-3-5, s4-5-5, s4-4-8 variant, finale) or against you (s4-3-4, s4-5-6, finale)
//  aeon_serbest  | aeon_muhur      (s4-2-6)  Aeon Sıfır freed & allied (s4-2-7, s4-4-4, finale) or rewritten by Kadim (s4-2-8, s4-4-5, finale)
//  konsey_af     | konsey_yargi    (s4-3-3)  Konsey remnants join (s4-3-8, variants in s4-5-7/s4-6-1/finale) or hunt you (s4-3-9, variants)
//  feda_kahraman | feda_kale       (s4-6-2)  the sacrifice: Yıldız Kraliçesi (s4-6-3) or the flagship Nova Kalesi (s4-6-4)
//  kehanet_tam (s4-4-7, story marker)
//  hidden trail: s4_iz_1 (s4-1-9), s4_iz_2 (s4-2-10), son_lejyoner_bulundu (s4-4-9), hayalet_lejyon_cagrildi (s4-5-9)
//  endings: s4_son_A, s4_son_B, s4_son_gizli
// Finale: s4-6-6 "Son Satır: Beş Kapı" (5-stage boss marathon, flag variants) → epilogue s4-6-7 (A) or s4-6-8 (B).
// Ending A (Zafer)  : omnar_ittifak + aeon_serbest + feda_kale.      Ending B (Bedel): every other path.
// Gizli son         : 'gizli_yol_tamam' (hidden.js) + s4_iz_1 + s4_iz_2 + son_lejyoner_bulundu + hayalet_lejyon_cagrildi
//                     + omnar_ittifak + aeon_serbest + konsey_af + Sancak mastery 8, after A or B → s4-6-9 (5-stage marathon) → s4-6-10.

// ───────────────────────── fallbacks ─────────────────────────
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

// ───────────────────────── builders ─────────────────────────
const e = (id, count = 1, x) => { const o = { id, count }; if (ENEMY_ALT[id]) o.alt = ENEMY_ALT[id]; return x ? Object.assign(o, x) : o; };
const el = (id, count = 1) => e(id, count, { elite: true });
const boss = (id, level) => { const o = { id, level }; if (ENEMY_ALT[id]) o.alt = ENEMY_ALT[id]; return o; };
const W = (enemies, b) => (b ? { enemies, boss: b } : { enemies });
const eh = (heroId, level, stars = 6, tier = 4) => ({ heroId, level, stars, tier });
const ally = (heroId, level, stars = 6, tier = 4) => ({ heroId, level, stars, tier });
function st(arena, enemyLevel, waves, x = {}) {
  const hasBoss = waves.some(w => w && w.boss);
  const o = { arena, arenaAlt: ARENA_ALT[arena] || arena, enemyLevel, waves, objective: hasBoss ? 'boss' : 'kill' };
  return Object.assign(o, x);
}
// NPC lines also carry `name` (the engine turns chapter intro/outro Line arrays into cutscenes without the npcs table)
const L = (who, text, expr, side) => { const o = { who, text }; if (NPCS[who]) o.name = NPCS[who].name; if (expr) o.expr = expr; if (side) o.side = side; return o; };
const A = 'anlatici';
const sc = (from, look, dur, lines, extra) => Object.assign({ cam: { from, to: from.map((v, i) => v + (i === 1 ? 0.4 : (i === 0 ? 1.2 : -0.8))), look, dur }, lines }, extra || {});
const rw = (gold, crystals, extra = {}, repeatFrac = 0.25) => ({
  first: Object.assign({ gold, crystals }, extra),
  repeat: { gold: Math.round(gold * repeatFrac), crystals: Math.max(10, Math.round(crystals * 0.1)), items: { bio_cip: 6 } },
});
const S3 = (time) => ['Görevi kazan', 'Takımın canı %50 üzerinde bitir', `${time} saniyenin altında bitir`];
const prev = (...ids) => (ids.length === 1 ? { cleared: ids[0] } : { any: ids.map(id => ({ cleared: id })) });

// faction wave helpers (v2 ids + v1 alts)
const F = {
  demir: (n = 2) => [e('m2_kalkan_birimi', n + 1), e('m2_kivilcim_topcusu', n), e('m2_tamir_dronu', 1)],
  golge: (n = 2) => [e('m2_golge_suikastci', n + 1), e('m2_golge_rahibi', n), e('m2_kara_kuzgun', n)],
  bocek: (n = 2) => [e('m2_igne_ari', n + 1), e('m2_asit_tukuren', n), e('m2_siskin_kese', n)],
  zaman: (n = 2) => [e('m2_saat_nobetcisi', n + 1), e('m2_kum_okcusu', n)],
  bosluk: (n = 2) => [e('m2_bosluk_ruhu', n + 1), e('m2_hiclik_sifacisi', 1)],
  cete: (n = 2) => [e('m2_cete_kabadayisi', n + 1), e('m2_cete_tetikcisi', n), e('m2_patlayici_kurye', 1)],
};

// ───────────────────────── NPCs (dialogue speakers & cutscene actors that are neither heroes nor enemies) ─────────────────────────
export const NPCS = {
  npc_amiral_tuna: {
    id: 'npc_amiral_tuna', name: 'Amiral Tuna', title: 'Galaktik İttifak Filosu Komutanı', color: '#38bdf8',
    desc: "Yüz gemilik Galaktik İttifak filosunun kır saçlı komutanı. Amiral gemisi Nova Kalesi'nden hiç ayrılmaz; gemisini evi, mürettebatını ailesi sayar.",
    voice: { pitch: 0.85, rate: 0.95 },
    model: { body: 'athletic', height: 1.85, colors: { primary: '#1e3a8a', secondary: '#e5e7eb', accent: '#fbbf24', skin: '#d6a77a', glow: '#38bdf8', hair: '#cbd5e1' },
      parts: [{ type: 'shoulder_pads', color: 'accent' }, { type: 'cape', color: 'primary' }, { type: 'belt', color: 'accent' }, { type: 'beard', color: 'hair' }, { type: 'pistol', side: 'R' }] },
  },
  npc_kahin_lira: {
    id: 'npc_kahin_lira', name: 'Kâhin Lira', title: 'Yıldız Haritalarının Okuyucusu', color: '#c084fc',
    desc: "Üç gözlü Lira halkının son kâhini. Yıldızların dizilişinde geleceğin kırık parçalarını okur; ama her kehanet ona bir anısına mal olur.",
    voice: { pitch: 1.25, rate: 0.9 },
    model: { body: 'slim', height: 1.9, colors: { primary: '#4c1d95', secondary: '#c4b5fd', accent: '#f0abfc', skin: '#93c5fd', glow: '#e879f9', hair: '#f5f3ff' },
      parts: [{ type: 'hood', color: 'primary' }, { type: 'robe', color: 'primary' }, { type: 'runes_orbit', color: 'glow', glow: true }, { type: 'staff', side: 'R', color: 'accent' }, { type: 'eyes_glow', color: 'glow' }] },
  },
  npc_elci_vorra: {
    id: 'npc_elci_vorra', name: 'Elçi Vorra', title: 'Yedi Gezegen Birliği Sözcüsü', color: '#4ade80',
    desc: "Yedi gezegenin ortak sesi olan diplomat. Savaştan nefret eder; ama gezegenleri tek tek sönerken susmanın da bir savaş olduğunu öğrenmiştir.",
    voice: { pitch: 1.1, rate: 1.05 },
    model: { body: 'slim', height: 1.75, colors: { primary: '#14532d', secondary: '#bbf7d0', accent: '#facc15', skin: '#6ee7b7', glow: '#4ade80', hair: '#064e3b' },
      parts: [{ type: 'antenna', color: 'glow' }, { type: 'robe', color: 'primary' }, { type: 'chest_gem', color: 'accent', glow: true }, { type: 'scarf', color: 'secondary' }] },
  },
  npc_bekci_sena: {
    id: 'npc_bekci_sena', name: 'Bekçi Sena', title: "Boyut Kapısı'nın Son Bekçisi", color: '#f59e0b',
    desc: "Bin yıldır kapanmayan Boyut Kapısı'nın son bekçisi. Kapının öbür yanında ne olduğunu bilen tek canlı; bu yüzden hiç uyumaz.",
    voice: { pitch: 1.05, rate: 1.0 },
    model: { body: 'athletic', height: 1.8, colors: { primary: '#78350f', secondary: '#fde68a', accent: '#f59e0b', skin: '#c68e5f', glow: '#fbbf24', hair: '#1c1917' },
      parts: [{ type: 'helmet_visor', color: 'accent' }, { type: 'cape_holo', color: 'glow' }, { type: 'greaves', color: 'secondary' }, { type: 'glaive', side: 'R', color: 'accent' }] },
  },
  npc_muhendis_rasit: {
    id: 'npc_muhendis_rasit', name: 'Mühendis Raşit', title: "Nova Kalesi'nin Baş Mühendisi", color: '#fb923c',
    desc: "Nova Kalesi'ni vida vida tanıyan, yağ kokulu ve şakacı baş mühendis. Her arızaya bir küfür, her mucizeye bir türkü söyler.",
    voice: { pitch: 0.8, rate: 1.1 },
    model: { body: 'heavy', height: 1.75, colors: { primary: '#9a3412', secondary: '#57534e', accent: '#fb923c', skin: '#e0b48a', glow: '#fdba74', hair: '#44403c' },
      parts: [{ type: 'goggles', color: 'accent' }, { type: 'backpack', color: 'secondary' }, { type: 'gauntlets', color: 'secondary' }, { type: 'beard', color: 'hair' }] },
  },
  npc_kadim_yanki: {
    id: 'npc_kadim_yanki', name: "Kadim'in Yankısı", title: "Uyuyan Hükümdar'ın Sesi", color: '#7c3aed',
    desc: "Kadim Hükümdar tam uyanmadan önce evrene sızan sesi. Boşlukta yankılanır, rüyalara girer, kalpleri ikiye böler.",
    voice: { pitch: 0.55, rate: 0.8 },
    model: { body: 'cosmic', height: 2.6, colors: { primary: '#1e1b4b', secondary: '#4c1d95', accent: '#a78bfa', skin: '#0f0a1e', glow: '#8b5cf6', hair: '#000000' },
      parts: [{ type: 'mask_full', color: 'accent' }, { type: 'crown', color: 'glow', glow: true }, { type: 'nebula_body', color: 'glow' }, { type: 'aura', color: 'glow' }] },
  },
  npc_son_lejyoner: {
    id: 'npc_son_lejyoner', name: 'Son Lejyoner', title: "Kadim'i İlk Kez Durduran Kahraman", color: '#e2e8f0',
    desc: "Evrenin ilk lejyonunun son savaşçısı. Kadim Hükümdar'ı bir kez uyutmuş, bedelini bedeniyle ödemişti. Artık yalnızca bir ışık yankısı olarak dolaşır.",
    voice: { pitch: 0.95, rate: 0.85 },
    model: { body: 'athletic', height: 1.95, colors: { primary: '#cbd5e1', secondary: '#64748b', accent: '#fef3c7', skin: '#e2e8f0', glow: '#bae6fd', hair: '#f8fafc' },
      parts: [{ type: 'helmet_full', color: 'primary' }, { type: 'cape', color: 'accent' }, { type: 'banner_spear', side: 'R', color: 'accent' }, { type: 'glow_lines', color: 'glow' }, { type: 'aura', color: 'glow' }] },
  },
};

// ───────────────────────── cutscenes ─────────────────────────
// 3D actors are heroes and enemies only (cutscene.js builds those); NPCs speak as voices over the comm channel,
// their names/colors come from `npcs` (and from Line.name).
const CS = (arena, actors, shots) => ({ arena, arenaAlt: ARENA_ALT[arena] || arena, npcs: NPCS, actors, shots });
const CS_OPEN = CS('kozmos', [
  { id: 'sancak', pos: [-1.6, 2], facing: 'a1', anim: 'idle' },
  { id: 'isik', pos: [1.6, 2.4], facing: 'a0', anim: 'idle' },
  { id: 'b2_kadim_hukumdar', pos: [0, -16], facing: 0, anim: 'idle', scale: 1.4 },
], [
  sc([0, 9, 20], [0, 3, -12], 4.5, [
    L(A, "Karanlık Konsey çöktü. Zerath'ın kılıcı kırıldı, Valtor'un saati durdu, Kraliçe Hiç'in tahtı boş kaldı."),
    L(A, "Ama galaksinin en ucunda, ışığın bile geri dönemediği bir ufukta, bir şey gözlerini açtı."),
  ], { fx: [{ type: 'pillar', at: [0, 0, -16], color: '#7c3aed', radius: 2.5 }] }),
  sc([-4, 2.5, 6], [0, 1.6, 2], 4, [
    L('npc_amiral_tuna', "Ufuk istasyonundan sinyal geliyor. Ritmi kalp atışına benziyor, Sancak. Çok yavaş... ve her dakika hızlanıyor.", 'focus', 'R'),
    L('sancak', "Konsey'i yendik. Geriye kim kaldı ki?", 'surprised', 'L'),
    L('isik', "Konsey'in her adımı sanki başka biri tarafından çizilmişti. Hep bunu düşündüm.", 'focus', 'R'),
  ]),
  sc([2, 1.4, 1], [0, 4, -16], 4.5, [
    L('npc_kahin_lira', "Konsey bir ordu değildi Sancak. Bir eldi. Ve el, bileğine bağlıdır.", 'focus', 'R'),
    L('npc_kadim_yanki', "Yedi mühür... altısı çatladı. Uykum bitiyor, küçük sancaktar.", 'smirk', 'R'),
  ], { anims: { 2: 'skill_roar' }, shake: 0.4, fx: [{ type: 'ring', at: [0, 0.1, -16], color: '#8b5cf6', radius: 6 }] }),
]);
const CS_AEON = CS('kapi', [
  { id: 'aeon', pos: [0, -5], facing: 0, anim: 'stun' },
  { id: 'sancak', pos: [-1.8, 2], facing: 'a0', anim: 'idle' },
  { id: 'nebra', pos: [1.8, 2], facing: 'a0', anim: 'idle' },
], [
  sc([0, 4, 6], [0, 2, -5], 4, [
    L(A, "Kadim'in prizma hapishanesinin kalbinde, ışıktan bir varlık kendi parıltısına zincirlenmiş duruyor: Aeon Sıfır."),
    L('aeon', "Beni serbest bırakın. Satırlarım hâlâ yazılabilir; Kadim'in kalemini kırabilirim.", 'hurt', 'R'),
  ], { fx: [{ type: 'ring', at: [0, 0.1, -5], color: '#fde68a', radius: 3 }] }),
  sc([-5, 2, 3], [-1.8, 1.7, 2], 4, [
    L('npc_kahin_lira', "Ona güvenme. Aeon bir kez yazmaya başlarsa neyi sileceğini kimse bilemez; belki bizi de.", 'angry', 'L'),
    L('npc_bekci_sena', "Mühür sonsuza dek dayanmaz. Ya biz açarız ya da Kadim açar. Seçim sizin.", 'focus', 'R'),
    L('nebra', "Rünler ikiye bölünüyor Sancak. Hangi yolu seçersen seç, ikisi de bir şey yakacak.", 'focus', 'R'),
  ]),
]);
const CS_KONSEY = CS('savas', [
  { id: 'zerath', pos: [-2, -3], facing: 'a2', anim: 'hit' },
  { id: 'kraliceh', pos: [2, -3], facing: 'a2', anim: 'idle' },
  { id: 'sancak', pos: [0, 3], facing: 3.14, anim: 'idle' },
], [
  sc([0, 3, 7], [0, 1.8, -3], 4.5, [
    L('zerath', "Bize efendi dediğiniz o şey... bizi de yutacak. Kılıcımı ona karşı kaldırmama izin verin.", 'hurt', 'L'),
    L('kraliceh', "Kibrimizin bedelini ödedik. Şimdi Kadim'e onun bedelini ödetelim.", 'focus', 'R'),
  ], { anims: { 0: 'hit' } }),
  sc([3, 2, 6], [0, 1.7, 2], 4, [
    L('npc_elci_vorra', "Bu ikisi yedi gezegenimin üçünü yaktı. Affetmek mi? Yoksa adalet mi?", 'angry', 'R'),
    L('sancak', "Ne seçersem seçeyim, bu kararın yükünü ben taşıyacağım.", 'focus', 'L'),
  ]),
]);
const CS_KADIM_WAKE = CS('kozmos', [
  { id: 'b2_kadim_hukumdar', pos: [0, -10], facing: 0, anim: 'intro', scale: 1.3 },
  { id: 'sancak', pos: [-2, 4], facing: 'a0', anim: 'idle' },
  { id: 'omnar', pos: [2.5, 4.5], facing: 'a0', anim: 'idle' },
  { id: 'aeon', pos: [0, 6], facing: 'a0', anim: 'idle' },
], [
  sc([0, 1.2, 4], [0, 4, -10], 5, [
    L(A, "Yedinci mühür çatladığında ses kesildi. Yıldızlar bir anlığına söndü, sonra yeniden yandı; bu kez onun için."),
    L('b2_kadim_hukumdar', "Ben ilk satırdan önceki mürekkebim. Konsey benim kalemimdi, siz ise kenara düşülmüş birer nottunuz.", 'smirk', 'R'),
  ], { anims: { 0: 'skill_roar' }, shake: 0.7, fx: [{ type: 'explosion', at: [0, 3, -10], color: '#7c3aed', radius: 5 }] }),
  sc([-4, 2.2, 8], [-2, 1.7, 4], 4, [
    L('sancak', "Notlar da kitabın sonunu değiştirebilir. Lejyon, sancak başına!", 'shout', 'L'),
  ], { anims: { 1: 'team_pose' } }),
]);
const CS_SACRIFICE = CS('karadelik', [
  { id: 'yildizk', pos: [-1.8, 0], facing: 'a1', anim: 'idle' },
  { id: 'sancak', pos: [1.8, 0.5], facing: 'a0', anim: 'idle' },
], [
  sc([0, 2.5, 7], [0, 1.6, 0], 4.5, [
    L(A, "Kadim'in sonsuz kalkanını delmenin tek yolu Yıldız Kalbi'ni içeriden patlatmak. Kalbe giren geri dönmeyecek."),
    L('yildizk', "Ben bir yıldızın kızıyım. Bir yıldız gibi sönmeyi bilirim.", 'focus', 'L'),
  ]),
  sc([3, 2, 5], [1.8, 1.7, 0.5], 4.5, [
    L('npc_amiral_tuna', "Hayır. Nova Kalesi'ni kalbe süreceğim. Mürettebatı tahliye edin; dümen bende kalacak.", 'angry', 'R'),
    L('npc_muhendis_rasit', "Amiral, o gemi benim çocuğum... Ama karar sizin, kahramanlar.", 'hurt', 'R'),
    L('sancak', "Biri bedel ödeyecek. Hangisi olacağını ben seçmeliyim.", 'hurt', 'L'),
  ]),
]);
const CS_END_A = CS('kozmos', [
  { id: 'sancak', pos: [0, 2], facing: 3.14, anim: 'victory' },
  { id: 'omnar', pos: [-3, 1], facing: 2.8, anim: 'victory' },
  { id: 'aeon', pos: [3, 1], facing: -2.8, anim: 'victory' },
], [
  sc([0, 3, 9], [0, 2, 1], 5, [
    L(A, "Kadim Hükümdar'ın son satırı yazılmadan silindi. Mürekkep, evrenin boşluklarına dağılıp yıldız tozuna dönüştü."),
    L('aeon', "Nova Kalesi'nin son anını yeniden yazdım, Amiral. Gemin gitti; sen kaldın.", 'smile', 'R'),
    L('npc_amiral_tuna', "Bir gemi yeniden yapılır. Bir mürettebat... asla. Teşekkürler, ışık dostum.", 'smile', 'L'),
  ], { fx: [{ type: 'pillar', at: [0, 0, -6], color: '#fde68a', radius: 2 }] }),
  sc([-6, 5, 10], [0, 3, -4], 5, [
    L('omnar', "Kurumuş yıldız tarlalarına yeni tohumlar ekeceğim. Bu kez bahçeyi birlikte koruyacağız.", 'smile', 'L'),
    L('sancak', "Lejyon dağılmıyor. Galaksinin her köşesinde bir sancak dalgalanacak. ZAFER!", 'shout', 'L'),
    L(A, "SON A — ZAFER. Kimse geride bırakılmadı. Galaksi, ilk kez kendi hikâyesini kendisi yazıyor."),
  ], { anims: { 0: 'team_pose', 1: 'team_pose', 2: 'team_pose' }, fx: [{ type: 'flash', color: '#fde68a' }] }),
]);
const CS_END_B = CS('karadelik', [
  { id: 'sancak', pos: [0, 2], facing: 3.14, anim: 'idle' },
  { id: 'isik', pos: [-2.5, 3], facing: 'a0', anim: 'idle' },
  { id: 'nova', pos: [2.5, 3], facing: 'a0', anim: 'idle' },
], [
  sc([0, 2, 7], [0, 1.6, 2], 5, [
    L(A, "Kadim Hükümdar düştü; ama yok olmadı. Kara deliğin dibine, yeniden mühürlenmiş bir uykuya gömüldü."),
    L('npc_kahin_lira', "Kehanetin bir sonu vardı ve biz ona yetiştik. Ama yıldız haritasında artık sönük noktalar var.", 'hurt', 'R'),
    L('npc_elci_vorra', "Kayıplarımızın adını gezegenlerin göğüne yazacağız. Unutulmasınlar.", 'hurt', 'R'),
  ]),
  sc([5, 4, 8], [0, 2, 0], 5, [
    L('isik', "Işık söndüğünde bile yolu gösterir. Onlar için yanmaya devam edeceğiz.", 'hurt', 'L'),
    L('sancak', "Kazandık. Ama zafer bu kadar ağır olmamalıydı. Bir gün o mührü sonsuza dek kapatacağız.", 'focus', 'L'),
    L(A, "SON B — BEDEL. Galaksi kurtuldu, bedeli ödendi. Mühür tutuyor... şimdilik."),
  ], { fx: [{ type: 'ring', at: [0, 0.1, 0], color: '#64748b', radius: 5 }] }),
]);
const CS_END_GIZLI = CS('kozmos', [
  { id: 'sancak', pos: [0, 2.5], facing: 0, anim: 'idle' },
  { id: 'omnar', pos: [-3, 3], facing: 0.4, anim: 'idle' },
  { id: 'aeon', pos: [3, 3], facing: -0.4, anim: 'idle' },
  { id: 'zerath', pos: [-5, 5], facing: 0.6, anim: 'idle' },
  { id: 'b2_kadim_hukumdar', pos: [0, -9], facing: 0, anim: 'stun', scale: 1.3 },
], [
  sc([0, 2.4, 7], [0, 1.8, 0], 5, [
    L(A, "Kadim'in kalbinde, ilk satırdan önceki boşlukta, ışıktan bir figür bekliyordu."),
    L('npc_son_lejyoner', "Bin çağ önce onu uyuttum, ama yok edemedim. Çünkü yalnızdım. Siz değilsiniz.", 'smile', 'R'),
    L('sancak', "Sen... bu sancağın ilk taşıyıcısı sensin.", 'surprised', 'L'),
  ], { fx: [{ type: 'pillar', at: [0, 0, -2], color: '#e2e8f0', radius: 1.2 }] }),
  sc([-6, 4, 9], [0, 2, -4], 5, [
    L('npc_son_lejyoner', "Kadim mürekkepse, kalem de olabilir. Ona son bir satır yazdırın: kendi adını silsin.", 'focus', 'R'),
    L('aeon', "Kalemi ben tutarım. Omnar tohumunu eksin, Zerath kılıcıyla satırı mühürlesin.", 'focus', 'R'),
    L('zerath', "Bir zamanlar onun kılıcıydım. Şimdi onun son noktasıyım.", 'angry', 'L'),
  ], { anims: { 1: 'skill_cast', 2: 'skill_beam', 3: 'attack_smash', 4: 'hit' }, shake: 0.5, fx: [{ type: 'beam', at: [3, 1.5, 3], to: [0, 3, -9], color: '#ffffff' }] }),
  sc([0, 9, 16], [0, 2, -3], 6, [
    L(A, "Kadim Hükümdar kendi adını sildi. Mühürlere gerek kalmadı; çünkü mühürlenecek bir şey kalmadı."),
    L('npc_son_lejyoner', "Artık dinlenebilirim. Sancak sizde.", 'smile', 'R'),
    L(A, "GİZLİ SON — İLK SATIR. Son Lejyoner ışığa karıştı. Kozmik Savaş bitti; Lejyon'un çağı başladı."),
  ], { anims: { 0: 'victory', 1: 'team_pose', 2: 'team_pose', 3: 'team_pose' }, hide: [4], fx: [{ type: 'flash', color: '#ffffff' }] }),
]);

// ───────────────────────── mission factory ─────────────────────────
// recPower: recommended team power, never below the mission's required minPower
function M(id, name, type, desc, o) {
  const m = { id, name, desc, type, stages: o.stages, unlock: o.unlock, energy: o.energy ?? 14, recPower: Math.max(o.recPower || 0, Math.round((o.requires?.minPower || 0) * 1.06 / 100) * 100), rewards: o.rewards, stars3: o.stars3 || S3(o.time || 180) };
  for (const k of ['hidden', 'reveal', 'requires', 'cutscene', 'choice', 'setFlags', 'ending', 'epilogue']) if (o[k] !== undefined) m[k] = o[k];
  return m;
}
const SAGA_UNLOCK = { all: [{ any: [{ cleared: '10-10' }, { cleared: '10-8' }] }, { any: [{ cleared: 's3-8-7' }, { cleared: 's3-8-8' }, { cleared: 's3-8-9' }] }] };
const ENDING_A_FLAGS = [{ flag: 'omnar_ittifak' }, { flag: 'aeon_serbest' }, { flag: 'feda_kale' }];
const GIZLI_FLAGS = [{ flag: 'gizli_yol_tamam' }, { flag: 's4_iz_1' }, { flag: 's4_iz_2' }, { flag: 'son_lejyoner_bulundu' }, { flag: 'hayalet_lejyon_cagrildi' }, { flag: 'omnar_ittifak' }, { flag: 'aeon_serbest' }, { flag: 'konsey_af' }];

// ═════════════════════════ CHAPTER 1 — Uyanış Sinyali (Lv 90-95) ═════════════════════════
const CH1 = {
  id: 's4-1', name: 'Uyanış Sinyali', arena: 'kozmos', arenaAlt: 'hiclik',
  intro: [
    L(A, "Konsey'in düşüşünden bu yana galaksi ilk kez nefes alıyordu. Sonra kara deliğin ufkundan bir kalp atışı duyuldu."),
    L('npc_amiral_tuna', "Ufuk Gözcü İstasyonu üç saattir sessiz. Sessizlik, uzayda en kötü haberdir.", 'focus', 'R'),
    L('sancak', "Lejyonu topla Amiral. Konsey'den geriye ne kaldıysa, bu kez kökünden sökeceğiz.", 'focus', 'L'),
  ],
  outro: [
    L('npc_kahin_lira', "Hiçdev bir bekçiydi, hükümdar değil. Onu buraya koyan, uyanmak üzere.", 'focus', 'R'),
    L('sancak', "O zaman uyandığında karşısında bizi bulacak.", 'angry', 'L'),
  ],
  missions: [
    M('s4-1-1', 'Ufuktan Gelen Sinyal', 'battle',
      "Ufuk Gözcü İstasyonu'na ulaşan Lejyon, istasyonu saran Boşluk Kültü müritleriyle karşılaşır. Sinyalin kaynağına giden yolu temizle.",
      { unlock: { all: [SAGA_UNLOCK, { level: 70 }, { power: 16000 }] }, energy: 12, recPower: 17500, time: 150, cutscene: CS_OPEN,
        requires: { teamSize: 3, minPower: 16000 },
        stages: [st('kozmos', 90, [W(F.bosluk(2)), W([...F.bosluk(3), el('e2_bosluk_kahini', 1)])], { title: 'Ufuk İstasyonu', timeLimit: 240 })],
        rewards: rw(42000, 120, { items: { tier_cekirdek: 1, beceri_kitabi: 4 } }) }),
    M('s4-1-2', 'Gözcü İstasyonu Kuşatması', 'defense',
      "Kült, istasyonun reaktörünü söndürmeye çalışıyor. Mühendis Raşit kalkanları onarana kadar 120 saniye dayan.",
      { unlock: prev('s4-1-1'), energy: 12, recPower: 17800, time: 120,
        requires: { teamSize: 3, minPower: 16500 },
        stages: [st('kozmos', 91, [W(F.bosluk(3)), W(F.golge(2)), W([...F.bosluk(3), el('e2_tarikat_basrahibi', 1)])], { title: 'Reaktörü Koru', objective: 'survive', timeLimit: 120 })],
        rewards: rw(43000, 120, { items: { kristal_toz: 6 } }) }),
    M('s4-1-3', "Kâhin'i Kurtar", 'escort',
      "Kâhin Lira, kehanet odasında kuşatılmış. Atmaca ve Işık Ana ile birlikte ona eşlik et ve onu gemiye ulaştır.",
      { unlock: prev('s4-1-2'), energy: 13, recPower: 18200, time: 160,
        requires: { teamSize: 3, minPower: 16900 },
        stages: [st('kozmos', 91, [W(F.golge(2)), W([...F.golge(3), el('e2_tarikat_basrahibi', 1)])], { title: 'Kehanet Odası', objective: 'survive', timeLimit: 150, allyNpc: [ally('okcu', 80), ally('isik', 80)] })],
        rewards: rw(44000, 130, { shards: { isik: 6 } }) }),
    M('s4-1-4', 'Kadim Sancak', 'boss',
      "Ayna evrenlerden gelen Kara Sancak, Kadim adına ilk savaş bayrağını dikti. Bayrak düşmeden önce gölge ordusunu ve sancaktarı yen.",
      { unlock: prev('s4-1-3'), energy: 15, recPower: 18900, time: 200,
        requires: { teamSize: 3, minPower: 17400 },
        stages: [st('kozmos', 92, [W(F.golge(3)), W([el('e2_tarikat_basrahibi', 1), ...F.golge(2)], boss('b2_kara_sancak', 93))], { title: 'Kara Sancak' })],
        rewards: rw(52000, 200, { items: { tier_cekirdek: 2 }, shards: { sancak: 10 } }) }),
    M('s4-1-5', 'Yıldız Bahçesi', 'battle',
      "Omnar'ın kadim yıldız bahçesi, Böcek Kovanı'nın istilası altında. Bahçıvana ulaşmak için kovanı geri püskürt.",
      { unlock: prev('s4-1-4'), energy: 13, recPower: 18900, time: 170,
        requires: { teamSize: 3, minPower: 17900 },
        stages: [st('kozmos', 92, [W(F.bocek(3)), W([...F.bocek(3), el('e2_kovan_muhafizi', 1)])], { title: 'Yıldız Bahçesi' })],
        rewards: rw(45000, 130, { shards: { omnar: 6 } }) }),
    M('s4-1-6', 'Bahçıvanın Tohumu', 'choice',
      "Omnar, Lejyon'un bulduğu Yıldız Tohumu'nu istiyor. Tohumla kurumuş galaksileri yeşertebilir... ya da Kadim'e götürebilir. Kararını ver, sonra bahçeyi savun.",
      { unlock: prev('s4-1-5'), energy: 14, recPower: 19200, time: 160,
        requires: { teamSize: 3, minPower: 17900 },
        choice: { prompt: "Yıldız Tohumu'nu Omnar'a verecek misin?", options: [
          { text: "Tohumu Omnar'a ver", flag: 'omnar_ittifak', desc: "Omnar'a güven. Bahçıvan Lejyon'un yanında savaşacak; ama tohum bir gün Kadim'in eline geçerse bedeli ağır olur." },
          { text: 'Tohumu sakla', flag: 'omnar_suphe', desc: "Omnar'ın kadim sessizliğine güvenme. Gururu kırılan bahçıvan yalnız kalacak ve Kadim'in fısıltılarına açık olacak." },
        ] },
        stages: [st('kozmos', 93, [W(F.bocek(3)), W([...F.bocek(2), el('e2_kovan_muhafizi', 2)])], { title: 'Bahçeyi Savun', objective: 'survive', timeLimit: 120 })],
        rewards: rw(46000, 150, { items: { beceri_kitabi: 6 } }) }),
    M('s4-1-7', 'Kovan Sürüsü', 'survival',
      "Kovan, bahçenin dört yanından aynı anda saldırıyor. 150 saniye boyunca sürünün altında ezilmeden ayakta kal.",
      { unlock: prev('s4-1-6'), energy: 14, recPower: 19500, time: 150,
        requires: { teamSize: 3, minPower: 18300 },
        stages: [st('kozmos', 93, [W(F.bocek(3)), W(F.bocek(4)), W([...F.bocek(3), el('e2_kovan_muhafizi', 2)]), W(F.bocek(4))], { title: 'Sonsuz Sürü', objective: 'survive', timeLimit: 150, modifiers: { enemyAtk: 1.1 } })],
        rewards: rw(47000, 150, { items: { kristal_toz: 8 } }) }),
    M('s4-1-8', "Kara Deliğin Nefesi", 'multi',
      "Sinyalin kaynağı: kara deliğin ufkunda bekleyen obsidyen bekçi Hiçdev. Üç aşamalı saldırıda canın aşamalar arasında yenilenmez.",
      { unlock: prev('s4-1-7'), energy: 18, recPower: 20200, time: 300,
        requires: { teamSize: 3, minPower: 19300 },
        stages: [
          st('kozmos', 93, [W(F.bosluk(3)), W([...F.bosluk(2), el('e2_bosluk_kahini', 2)])], { title: 'Ufkun Kıyısı' }),
          st('karadelik', 94, [W([...F.golge(2), ...F.bosluk(2)])], { title: 'Olay Ufku' }),
          st('karadelik', 95, [W([el('e2_bosluk_kahini', 1)], boss('b2_bosluk_titani', 95))], { title: 'Hiçdev' }),
        ],
        rewards: rw(65000, 300, { items: { tier_cekirdek: 3 }, shards: { omnar: 8, aeon: 4 } }) }),
    M('s4-1-9', "Son Lejyoner'in İzi", 'battle',
      "Hiçdev'in enkazında, bin çağ öncesinden kalma bir sancak parçası parlıyor. Onu koruyan gölge yankılarını dağıt.",
      { unlock: prev('s4-1-8'), hidden: true, reveal: { stars: { id: 's4-1-8', n: 3 } }, energy: 15, recPower: 20900, time: 140,
        requires: { teamSize: 3, minPower: 19800 },
        setFlags: ['s4_iz_1'],
        stages: [st('karadelik', 95, [W([...F.golge(3), el('e2_tarikat_basrahibi', 2)]), W([el('e2_cag_sovalyesi', 2), ...F.zaman(2)])], { title: 'Işık Yankıları', modifiers: { enemyHp: 1.2 } })],
        rewards: rw(50000, 250, { items: { tier_cekirdek: 2 } }) }),
  ],
};

// ═════════════════════════ CHAPTER 2 — Prizma Hapishanesi (Lv 95-100) ═════════════════════════
const CH2 = {
  id: 's4-2', name: 'Prizma Hapishanesi', arena: 'kapi', arenaAlt: 'zaman',
  intro: [
    L('npc_bekci_sena', "Boyut Kapısı'nın öbür yanında Kadim'in hapishanesi var. Orada ışığın kendisi tutsak.", 'focus', 'R'),
    L('npc_kahin_lira', "Aeon Sıfır... Kadim onu kalem olarak kullanmak için zincirledi.", 'hurt', 'L'),
  ],
  outro: [
    L('npc_kadim_yanki', "Işığı istediğiniz kadar özgür bırakın ya da hapsedin. Her ışık bir gölge düşürür.", 'smirk', 'R'),
    L('sancak', "Gölgeyle savaşmayı biliyoruz. Sırada ne var?", 'angry', 'L'),
  ],
  missions: [
    M('s4-2-1', "Kapı'da Pusu", 'battle',
      "Zaman Muhafızları Boyut Kapısı'nı tutuyor. Çağ Şövalyeleri geçişi kapatmadan önce kapıyı ele geçir.",
      { unlock: { all: [prev('s4-1-8'), { level: 72 }, { power: 19000 }] }, energy: 14, recPower: 20900, time: 170,
        requires: { teamSize: 3, minPower: 20200 },
        stages: [st('kapi', 95, [W(F.zaman(3)), W([...F.zaman(3), el('e2_cag_sovalyesi', 1)])], { title: 'Boyut Kapısı' })],
        rewards: rw(52000, 150, { items: { beceri_kitabi: 5 } }) }),
    M('s4-2-2', 'Bekçinin Yolu', 'escort',
      "Bekçi Sena kapının mühür anahtarını taşıyor. Profesör Akış ile birlikte onu korurken kapının iç halkasına ilerle.",
      { unlock: prev('s4-2-1'), energy: 14, recPower: 21200, time: 160,
        requires: { teamSize: 3, minPower: 20700 },
        stages: [st('kapi', 96, [W(F.zaman(3)), W([...F.cete(2), el('e2_hurda_mekanik', 1)])], { title: 'İç Halka', objective: 'survive', timeLimit: 150, allyNpc: [ally('akis', 80)] })],
        rewards: rw(53000, 160, { shards: { akis: 6 } }) }),
    M('s4-2-3', 'Kırık Satırlar', 'multi',
      "Hapishanenin koridorları Kadim'in sildiği gerçekliklerden yapılmış. İki aşamada, yarım kalmış dünyaların bekçilerini yen.",
      { unlock: prev('s4-2-2'), energy: 16, recPower: 21600, time: 240,
        requires: { teamSize: 3, minPower: 21200, cls: ['boyutlar', 'buyucu', 'teknolojik'] },
        stages: [
          st('kapi', 96, [W([...F.zaman(2), ...F.golge(2)])], { title: 'Silinmiş Sokaklar' }),
          st('kapi', 97, [W([el('e2_cag_sovalyesi', 2), el('e2_bosluk_kahini', 1)]), W(F.bosluk(3))], { title: 'Yarım Dünya', modifiers: { enemyAtk: 1.15 } }),
        ],
        rewards: rw(56000, 180, { items: { kristal_toz: 8, tier_cekirdek: 1 } }) }),
    M('s4-2-4', 'Prizmora', 'boss',
      "Hapishanenin gardiyanı, prizma kanatlı ejder Prizmora. Kanatlarından geçen her ışın bin parçaya bölünüyor.",
      { unlock: prev('s4-2-3'), energy: 17, recPower: 22200, time: 220,
        requires: { teamSize: 3, minPower: 21600 },
        stages: [st('kapi', 97, [W([el('e2_simsek_muhafizi', 2), ...F.demir(2)]), W([], boss('b2_kristal_ejder', 98))], { title: 'Prizmora' })],
        rewards: rw(62000, 260, { items: { tier_cekirdek: 2 }, shards: { aeon: 6 } }) }),
    M('s4-2-5', "Aeon'un Sesi", 'battle',
      "Prizmora düşünce zincirli ışığa giden yol açıldı. Kadim'in kült rahipleri Aeon'un ışığını emiyor; ritüeli boz.",
      { unlock: prev('s4-2-4'), energy: 15, recPower: 22200, time: 160,
        requires: { teamSize: 3, minPower: 22100 },
        stages: [st('kapi', 98, [W([...F.golge(2), el('e2_tarikat_basrahibi', 2)]), W([...F.bosluk(3), el('e2_bosluk_kahini', 1)])], { title: 'Işık Ritüeli' })],
        rewards: rw(57000, 180, { shards: { aeon: 4 } }) }),
    M('s4-2-6', 'Mühür mü, Özgürlük mü?', 'choice',
      "Aeon Sıfır serbest kalmak istiyor. Kâhin Lira mührün güçlendirilmesini istiyor. Karar ver ve hapishane çökerken kararını savun.",
      { unlock: prev('s4-2-5'), energy: 15, recPower: 22600, time: 150, cutscene: CS_AEON,
        requires: { teamSize: 3, minPower: 22600 },
        choice: { prompt: 'Aeon Sıfır ne olacak?', options: [
          { text: "Aeon'u serbest bırak", flag: 'aeon_serbest', desc: "Zinciri kır. Aeon Lejyon'a katılır, ama prizmanın çöküşü filoya pahalıya patlar." },
          { text: 'Mührü güçlendir', flag: 'aeon_muhur', desc: "Işığı mühürde tut. Filo korunur, ama Kadim günü geldiğinde mührü kendisi açıp Aeon'u yeniden yazabilir." },
        ] },
        stages: [st('kapi', 98, [W(F.zaman(3)), W([el('e2_cag_sovalyesi', 2), ...F.zaman(2)])], { title: 'Çöken Hapishane', objective: 'survive', timeLimit: 110 })],
        rewards: rw(58000, 200, { items: { beceri_kitabi: 6 } }) }),
    M('s4-2-7', 'Prizmayı Kır', 'boss',
      "Aeon'u serbest bırakmayı seçtin. Prizma çekirdeğini parçalarken Aeon'un zayıf ışığı yanında savaşıyor; Çağyutan zinciri geri örmeye geliyor.",
      { unlock: { all: [prev('s4-2-6'), { flag: 'aeon_serbest' }] }, energy: 17, recPower: 23200, time: 220,
        requires: { teamSize: 3, minPower: 23000 },
        stages: [st('kapi', 99, [W([...F.zaman(3), el('e2_cag_sovalyesi', 1)]), W([], boss('b2_zaman_yilani', 99))], { title: 'Prizma Çekirdeği', allyNpc: [ally('aeon', 80, 5, 3)] })],
        rewards: rw(64000, 260, { shards: { aeon: 12 }, items: { tier_cekirdek: 2 } }) }),
    M('s4-2-8', 'Mührü Güçlendir', 'defense',
      "Mührü güçlendirmeyi seçtin. Bekçi Sena mühür sözlerini okurken Çağyutan ve zaman ordusu ritüeli bozmaya geliyor. 150 saniye dayan.",
      { unlock: { all: [prev('s4-2-6'), { flag: 'aeon_muhur' }] }, energy: 17, recPower: 23200, time: 150,
        requires: { teamSize: 3, minPower: 23000 },
        stages: [st('kapi', 99, [W(F.zaman(3)), W([...F.zaman(3), el('e2_cag_sovalyesi', 2)]), W([], boss('b2_zaman_yilani', 99))], { title: 'Mühür Ritüeli', objective: 'survive', timeLimit: 150 })],
        rewards: rw(64000, 260, { shards: { valtor: 8 }, items: { tier_cekirdek: 2 } }) }),
    M('s4-2-9', "Hükümdar'ın Gölgesi", 'multi',
      "Kadim'in yansıması, hapishanenin kalıntılarında ilk kez beden buluyor. Kahkahan'ın sirki ve gölge ordusu, yansımanın kalkanı.",
      { unlock: { all: [prev('s4-2-7', 's4-2-8'), { stars: { id: 's4-2-4', n: 2 } }] }, energy: 19, recPower: 24300, time: 300,
        requires: { teamSize: 3, minPower: 24000 },
        stages: [
          st('kapi', 99, [W([...F.cete(3), el('e2_kizil_patron', 1)])], { title: 'Ters Yüz Sirk' }),
          st('kapi', 100, [W([el('e2_hurda_mekanik', 1)], boss('b2_boyut_soytari', 100))], { title: 'Kahkahan' }),
        ],
        rewards: rw(72000, 320, { items: { tier_cekirdek: 3 }, shards: { kaosbaz: 10 } }) }),
    M('s4-2-10', 'İlk Satırın Arşivi', 'battle',
      "Hapishanenin altında, evrenin ilk satırlarının saklandığı bir arşiv var. Son Lejyoner'in adı orada geçiyor; arşivi bekleyen zaman şövalyelerini yen.",
      { unlock: prev('s4-2-9'), hidden: true, reveal: { all: [{ cleared: 's4-2-9' }, { any: [{ heroStars: { id: 'aeon', n: 5 } }, { mastery: { id: 'nebra', n: 6 } }] }] },
        energy: 16, recPower: 24300, time: 150,
        requires: { teamSize: 3, minPower: 24000, cls: ['boyutlar', 'tanrisal'] },
        setFlags: ['s4_iz_2'],
        stages: [st('kapi', 100, [W([el('e2_cag_sovalyesi', 3), ...F.zaman(2)]), W([el('e2_bosluk_kahini', 2), ...F.bosluk(2)])], { title: 'Kadim Arşiv', modifiers: { enemyHp: 1.25 } })],
        rewards: rw(60000, 300, { items: { tier_cekirdek: 2 } }) }),
  ],
};

// ═════════════════════════ CHAPTER 3 — Galaksi Ateş Altında (Lv 100-105) ═════════════════════════
const CH3 = {
  id: 's4-3', name: 'Galaksi Ateş Altında', arena: 'savas', arenaAlt: 'volkan',
  intro: [
    L(A, "Altı kötü grup — Demir Lejyon, Gölge Tarikatı, Böcek Kovanı, Zaman Muhafızları, Boşluk Kültü ve Kızıl Çete — Kadim'in sancağı altında birleşti."),
    L('npc_elci_vorra', "Yedi gezegenin üçü yanıyor. Birlik size kapılarını açıyor; ordularımız sizin emrinizde.", 'focus', 'R'),
    L('sancak', "O zaman bu savaşı tek bir kahraman değil, bütün bir galaksi kazanacak.", 'shout', 'L'),
  ],
  outro: [
    L('npc_amiral_tuna', "Cephe tutuyor. Ama bu bir zafer değil; sadece Kadim'in bize nefes aldırması.", 'focus', 'R'),
    L('npc_kahin_lira', "Yıldızlar kara deliğe doğru akıyor. Savaşın kalbi orada atıyor.", 'hurt', 'L'),
  ],
  missions: [
    M('s4-3-1', 'Lejyon Toplanıyor', 'battle',
      "İttifak askerleri ve Kuantum Ailesi'nden gönüllülerle omuz omuza, Kızıl Çete'nin çıkarma birliğini geri at.",
      { unlock: { all: [prev('s4-2-9'), { level: 74 }, { power: 22000 }] }, energy: 15, recPower: 23600, time: 180,
        requires: { teamSize: 3, minPower: 23500 },
        stages: [st('savas', 100, [W(F.cete(3)), W([...F.cete(3), el('e2_kizil_patron', 1)]), W([...F.demir(2), el('e2_hurda_mekanik', 1)])], { title: 'Büyük Toplanma', allyNpc: [ally('kivilcim', 80), ally('kale', 80)] })],
        rewards: rw(62000, 180, { shards: { kale: 6, kivilcim: 6 } }) }),
    M('s4-3-2', 'Konsey Kalıntıları', 'battle',
      "Konsey'in son üyeleri savaşın ortasında sıkıştı. Teslim olmadan önce son bir kez kılıç çekiyorlar: Zerath ve Kraliçe Hiç'i yen.",
      { unlock: prev('s4-3-1'), energy: 16, recPower: 24300, time: 200,
        requires: { teamSize: 3, minPower: 24400 },
        stages: [st('savas', 101, [W([...F.golge(2)])], { title: 'Kırık Taht', enemyHeroes: [eh('zerath', 101), eh('kraliceh', 101)] })],
        rewards: rw(64000, 220, { shards: { zerath: 6, kraliceh: 6 } }) }),
    M('s4-3-3', 'Af mı, Yargı mı?', 'choice',
      "Zerath ve Kraliçe Hiç, Kadim'e karşı savaşmak istiyor. Elçi Vorra ise adalet bekliyor. Kararını ver; sonra kararını savunmak için Gölge Tarikatı'nın baskınını püskürt.",
      { unlock: prev('s4-3-2'), energy: 15, recPower: 24300, time: 150, cutscene: CS_KONSEY,
        requires: { teamSize: 3, minPower: 24400 },
        choice: { prompt: 'Konsey kalıntılarına ne yapacaksın?', options: [
          { text: 'Affet ve saflara kat', flag: 'konsey_af', desc: "Eski düşmanlar yeni müttefik olur. Birlik öfkelenir, ama Zerath'ın kılıcı kritik anda yanında olur." },
          { text: 'Yargıla ve hapset', flag: 'konsey_yargi', desc: "Adalet yerini bulur. Ama Kadim'in ajanları zindanı açarsa Konsey sana karşı geri döner." },
        ] },
        stages: [st('savas', 101, [W(F.golge(3)), W([el('e2_tarikat_basrahibi', 2), ...F.golge(2)])], { title: 'Tarikat Baskını' })],
        rewards: rw(63000, 200, { items: { beceri_kitabi: 6 } }) }),
    M('s4-3-4', 'Bahçıvanın Öfkesi', 'boss',
      "Tohumu sakladığın Omnar, Kadim'in fısıltılarına kapıldı. Kurumuş bahçesinin ortasında Lejyon'a meteor yağdırıyor. Onu yen ve bahçeden çıkar.",
      { unlock: { all: [prev('s4-3-3'), { flag: 'omnar_suphe' }] }, energy: 18, recPower: 25300, time: 240,
        requires: { teamSize: 3, minPower: 25400 },
        stages: [st('savas', 102, [W([...F.bosluk(3), el('e2_bosluk_kahini', 1)])], { title: 'Kurumuş Bahçe', enemyHeroes: [eh('omnar', 102)], modifiers: { enemyHp: 1.2 } })],
        rewards: rw(68000, 260, { shards: { omnar: 8 } }) }),
    M('s4-3-5', 'Bahçıvanın Yemini', 'defense',
      "Tohumu Omnar'a verdin. Bahçıvan, Lejyon'u meteor bahçesiyle koruyor; Böcek Kovanı ve Demir Lejyon cepheyi yarmaya çalışırken 160 saniye dayan.",
      { unlock: { all: [prev('s4-3-3'), { flag: 'omnar_ittifak' }] }, energy: 18, recPower: 25300, time: 160,
        requires: { teamSize: 3, minPower: 25400 },
        stages: [st('savas', 102, [W(F.bocek(3)), W(F.demir(3)), W([el('e2_kovan_muhafizi', 2), el('e2_demir_yargic', 1)])], { title: 'Meteor Bahçesi', objective: 'survive', timeLimit: 160, allyNpc: [ally('omnar', 80)] })],
        rewards: rw(68000, 260, { shards: { omnar: 12 } }) }),
    M('s4-3-6', 'Demir Lejyon Çıkarması', 'multi',
      "Öğütgeç, gezegeni çekirdeğine kadar öğütmek için yürüyor. Önce koruma birliklerini, sonra yürüyen fabrikayı durdur.",
      { unlock: prev('s4-3-4', 's4-3-5'), energy: 19, recPower: 26000, time: 300,
        requires: { teamSize: 3, minPower: 26300, cls: ['teknolojik', 'superguclu', 'savasci'] },
        stages: [
          st('savas', 102, [W(F.demir(3)), W([el('e2_demir_yargic', 2), el('e2_simsek_muhafizi', 1)])], { title: 'Çelik Yağmuru' }),
          st('savas', 103, [W([...F.demir(2)], boss('b2_dunya_yiyen', 103))], { title: 'Öğütgeç' }),
        ],
        rewards: rw(74000, 320, { items: { tier_cekirdek: 3 }, shards: { titanx: 10 } }) }),
    M('s4-3-7', "Kızıl Çete'nin İhaneti", 'boss',
      "Kızıl Çete, çaldığı hava makinesiyle bir fırtına devini serbest bıraktı. Tufan cephenin ortasında bütün filoyu savuruyor.",
      { unlock: prev('s4-3-6'), energy: 18, recPower: 26300, time: 240,
        requires: { teamSize: 3, minPower: 26800 },
        stages: [st('savas', 103, [W([...F.cete(3), el('e2_kizil_patron', 1)]), W([el('e2_hurda_mekanik', 1)], boss('b2_firtina_devi', 104))], { title: 'Tufan', modifiers: { enemyAtk: 1.1 } })],
        rewards: rw(72000, 300, { items: { tier_cekirdek: 2 }, shards: { volkar: 10 } }) }),
    M('s4-3-8', 'Eski Düşman, Yeni Müttefik', 'survival',
      "Konsey'i affettin. Zerath ve Kraliçe Hiç büyük meydan savaşında senin yanında. Altı grubun dalgalarına karşı 180 saniye ayakta kal.",
      { unlock: { all: [prev('s4-3-7'), { flag: 'konsey_af' }] }, energy: 20, recPower: 27000, time: 180,
        requires: { teamSize: 3, minPower: 27200 },
        stages: [st('savas', 104, [W(F.demir(3)), W(F.golge(3)), W(F.bocek(3)), W(F.cete(3)), W([el('e2_cag_sovalyesi', 2), el('e2_bosluk_kahini', 2)])],
          { title: 'Büyük Meydan Savaşı', objective: 'survive', timeLimit: 180, allyNpc: [ally('zerath', 80), ally('kraliceh', 80)] })],
        rewards: rw(78000, 340, { shards: { zerath: 12, kraliceh: 10 } }) }),
    M('s4-3-9', 'Kaçak Konsey', 'battle',
      "Konsey'i yargıladın; ama Kadim'in ajanları zindanı açtı. Zerath, Kraliçe Hiç ve Kronos Valtor büyük meydanda karşına dikildi.",
      { unlock: { all: [prev('s4-3-7'), { flag: 'konsey_yargi' }] }, energy: 20, recPower: 27000, time: 240,
        requires: { teamSize: 3, minPower: 27200 },
        stages: [st('savas', 104, [W([...F.golge(3), el('e2_tarikat_basrahibi', 1)])], { title: 'Kaçak Konsey', enemyHeroes: [eh('zerath', 104), eh('kraliceh', 104), eh('valtor', 104)] })],
        rewards: rw(78000, 340, { shards: { valtor: 12, zerath: 6 } }) }),
    M('s4-3-10', 'Savaş Alanının Kalbi', 'boss',
      "Cephe yarılırken göklerden kırık kanatlı bir savaşçı iniyor: Kırıkkanat. Onu düşür ve Lejyon'un yolunu kara deliğe aç.",
      { unlock: { all: [prev('s4-3-8', 's4-3-9'), { stars: { id: 's4-3-6', n: 2 } }] }, energy: 20, recPower: 27600, time: 260,
        requires: { teamSize: 3, minPower: 28200 },
        stages: [st('savas', 104, [W([el('e2_demir_yargic', 1), el('e2_tarikat_basrahibi', 1), ...F.golge(2)]), W([], boss('b2_dusmus_savasci', 105))], { title: 'Kırıkkanat' })],
        rewards: rw(85000, 400, { items: { tier_cekirdek: 3 }, shards: { yildizk: 10 } }) }),
  ],
};

// ═════════════════════════ CHAPTER 4 — Kara Delik Ufku (Lv 105-110) ═════════════════════════
const CH4 = {
  id: 's4-4', name: 'Kara Delik Ufku', arena: 'karadelik', arenaAlt: 'hiclik',
  intro: [
    L(A, "Kara deliğin ufkunda zaman ağırlaşır, ışık bükülür, adımlar yankısız kalır. Kadim'in tahtı tam burada, olay ufkunun ardında."),
    L('npc_muhendis_rasit', "Nova Kalesi'nin kalkanları ufukta iki saat dayanır. Sonrası... sonrası sonra, değil mi?", 'smirk', 'R'),
  ],
  outro: [
    L('npc_kahin_lira', "Son kehaneti okudum. Kalkanı delmek için birinin Yıldız Kalbi'ne girmesi gerekecek.", 'hurt', 'R'),
    L('sancak', "O köprüye geldiğimizde geçeriz. Şimdi Kadim'in kapısını çalalım.", 'focus', 'L'),
  ],
  missions: [
    M('s4-4-1', 'Ufka Dalış', 'battle',
      "Nova Kalesi ufka dalarken Boşluk Kültü gemiye çıkarma yaptı. Güverteyi temizle; ağır yerçekimi düşmanları güçlendiriyor.",
      { unlock: { all: [prev('s4-3-10'), { level: 76 }, { power: 26000 }] }, energy: 16, recPower: 26300, time: 180,
        requires: { teamSize: 3, minPower: 27200 },
        stages: [st('karadelik', 105, [W(F.bosluk(3)), W([...F.bosluk(3), el('e2_bosluk_kahini', 2)])], { title: 'Ağır Ufuk', modifiers: { enemyHp: 1.1 } })],
        rewards: rw(78000, 220, { items: { kristal_toz: 10 } }) }),
    M('s4-4-2', 'Zamansız Bölge', 'survival',
      "Ufkun içinde zaman durmak üzere. Zaman Muhafızları bu durgunlukta daha hızlı; 160 saniye hayatta kal.",
      { unlock: prev('s4-4-1'), energy: 17, recPower: 27000, time: 160,
        requires: { teamSize: 3, minPower: 28200 },
        stages: [st('karadelik', 106, [W(F.zaman(3)), W(F.zaman(4)), W([el('e2_cag_sovalyesi', 3)]), W(F.zaman(4))], { title: 'Zamansız Bölge', objective: 'survive', timeLimit: 160, modifiers: { enemyAtk: 1.15 } })],
        rewards: rw(80000, 240, { shards: { valtor: 6 } }) }),
    M('s4-4-3', 'Kovan İmparatoriçesi', 'boss',
      "Bütün kovan gezegenlerinin hükümdarı Vızırana, ufkun kenarında yumurtalarını bırakıyor. Kuluçka açılmadan onu durdur.",
      { unlock: prev('s4-4-2'), energy: 19, recPower: 27600, time: 240,
        requires: { teamSize: 3, minPower: 28700 },
        stages: [st('karadelik', 106, [W(F.bocek(4)), W([el('e2_kovan_muhafizi', 2)], boss('b2_kovan_imparatorice', 107))], { title: 'Vızırana' })],
        rewards: rw(86000, 320, { items: { tier_cekirdek: 3 }, shards: { bozkurt: 10 } }) }),
    M('s4-4-4', "Aeon'un Işığı", 'escort',
      "Serbest bıraktığın Aeon Sıfır, ufkun karanlığında Lejyon'a yol açan tek ışık. Onu koru; Aeon düşerse Nova Kalesi kör kalır.",
      { unlock: { all: [prev('s4-4-3'), { flag: 'aeon_serbest' }] }, energy: 18, recPower: 28300, time: 180,
        requires: { teamSize: 3, minPower: 29100 },
        stages: [st('karadelik', 107, [W(F.golge(3)), W(F.bosluk(3)), W([el('e2_tarikat_basrahibi', 2), el('e2_bosluk_kahini', 1)])], { title: 'Işık Koridoru', objective: 'survive', timeLimit: 160, allyNpc: [ally('aeon', 80)] })],
        rewards: rw(84000, 320, { shards: { aeon: 14 } }) }),
    M('s4-4-5', 'Yeniden Yazılmış Aeon', 'boss',
      "Mühürde bıraktığın Aeon'u Kadim kendi kalemiyle yeniden yazdı. Artık ışığı ters akıyor ve Lejyon'u siliyor. Onu durdur.",
      { unlock: { all: [prev('s4-4-3'), { flag: 'aeon_muhur' }] }, energy: 18, recPower: 28300, time: 240,
        requires: { teamSize: 3, minPower: 29100 },
        stages: [st('karadelik', 107, [W([...F.bosluk(3), el('e2_bosluk_kahini', 1)])], { title: 'Ters Işık', enemyHeroes: [eh('aeon', 107)], modifiers: { enemyHp: 1.25 } })],
        rewards: rw(84000, 320, { shards: { aeon: 8, isik: 8 } }) }),
    M('s4-4-6', 'Hiçdev Uyanıyor', 'multi',
      "İlk bölümde düşürdüğün Hiçdev, Kadim'in nefesiyle yeniden kalktı; bu kez ufkun içinde, tam gücüyle. Üç aşamalı savaş, can yenilenmez.",
      { unlock: prev('s4-4-4', 's4-4-5'), energy: 21, recPower: 29000, time: 320,
        requires: { teamSize: 3, minPower: 30100, cls: ['kozmik', 'tanrisal', 'uzayli'] },
        stages: [
          st('karadelik', 107, [W([...F.bosluk(3), el('e2_bosluk_kahini', 2)])], { title: 'Sessiz Yıldızlar' }),
          st('kozmos', 108, [W([el('e2_cag_sovalyesi', 2), el('e2_demir_yargic', 2)])], { title: 'Kırık Yörünge' }),
          st('karadelik', 108, [W([], boss('b2_bosluk_titani', 109))], { title: 'Hiçdev — Tam Güç', modifiers: { enemyHp: 1.3 } }),
        ],
        rewards: rw(95000, 420, { items: { tier_cekirdek: 4 }, shards: { kraliceh: 10 } }) }),
    M('s4-4-7', "Kâhin'in Son Kehaneti", 'hero_quest',
      "Kâhin Lira son kehanetini okumak için bütün anılarını feda ediyor. Ritüel sürerken kozmik ya da tanrısal bir kahramanın onu koruması gerek.",
      { unlock: prev('s4-4-6'), energy: 18, recPower: 29000, time: 160,
        requires: { teamSize: 3, minPower: 30100, cls: ['kozmik', 'tanrisal'] },
        setFlags: ['kehanet_tam'],
        stages: [st('karadelik', 108, [W(F.golge(3)), W([el('e2_tarikat_basrahibi', 3)])], { title: 'Son Kehanet', objective: 'survive', timeLimit: 140 })],
        rewards: rw(88000, 360, { shards: { nebra: 10 } }) }),
    M('s4-4-8', 'Olay Ufku Kuşatması', 'multi',
      "Nova Kalesi olay ufkuna demir attı. Kadim'in altı sancağı gemiyi dört yandan kuşatıyor. Üç aşamalı savunmada geminin düşmesine izin verme.",
      { unlock: prev('s4-4-7'), energy: 22, recPower: 29700, time: 360,
        requires: { teamSize: 3, minPower: 31000 },
        stages: [
          st('karadelik', 108, [W(F.demir(3)), W(F.cete(3))], { title: 'Dış Kalkan', objective: 'survive', timeLimit: 120 }),
          st('karadelik', 109, [W(F.bocek(4)), W(F.golge(3))], { title: 'Güverte', allyNpc: [ally('titanx', 80), ally('rokko', 80)],
            variants: [{ when: { flag: 'omnar_ittifak' }, set: { allyNpc: [ally('titanx', 80), ally('rokko', 80), ally('omnar', 80)], title: 'Güverte (Omnar yanında)' } }] }),
          st('karadelik', 110, [W([el('e2_demir_yargic', 2), el('e2_kizil_patron', 1)], boss('b2_kara_sancak', 110))], { title: 'Kara Sancak Geri Döndü' }),
        ],
        rewards: rw(100000, 450, { items: { tier_cekirdek: 4 }, shards: { rokko: 10, titanx: 8 } }) }),
    M('s4-4-9', "Son Lejyoner'in Mezarı", 'hero_quest',
      "Sancak parçası ve arşivdeki isim seni ufkun dibindeki bir mezara getirdi. Sancak'ın kendisi, eski sancağı uyandırmak için mezar bekçilerini yenmeli.",
      { unlock: { all: [prev('s4-4-8'), { flag: 's4_iz_1' }, { flag: 's4_iz_2' }] }, hidden: true,
        reveal: { all: [{ flag: 's4_iz_1' }, { flag: 's4_iz_2' }, { cleared: 's4-4-8' }] },
        energy: 20, recPower: 30400, time: 200,
        requires: { heroes: ['sancak'], teamSize: 3, minPower: 31000 },
        setFlags: ['son_lejyoner_bulundu'],
        stages: [st('karadelik', 110, [W([el('e2_cag_sovalyesi', 3), el('e2_tarikat_basrahibi', 2)]), W([el('e2_demir_yargic', 2)], boss('b2_dusmus_savasci', 110))], { title: 'Işık Mezarı', modifiers: { enemyHp: 1.2, enemyAtk: 1.1 } })],
        rewards: rw(90000, 500, { shards: { sancak: 20 }, items: { tier_cekirdek: 3 } }) }),
  ],
};

// ═════════════════════════ CHAPTER 5 — Kadim Hükümdar (Lv 110-115) ═════════════════════════
const CH5 = {
  id: 's4-5', name: 'Kadim Hükümdar', arena: 'kozmos', arenaAlt: 'hiclik',
  intro: [
    L('npc_kadim_yanki', "Yedi mühür. Yedi çağ. Yedi kez sildim ve yedi kez yeniden yazdım. Sekizincisi sizsiniz.", 'smirk', 'R'),
    L('sancak', "Bu kez kalem senin elinde değil.", 'angry', 'L'),
  ],
  outro: [
    L('npc_amiral_tuna', "Kalkanı gördünüz. Hiçbir silah onu delemez. Kâhin haklıydı: Yıldız Kalbi.", 'hurt', 'R'),
    L('yildizk', "O zaman kalbe giden yolu açın. Gerisini bana bırakın.", 'focus', 'L'),
  ],
  missions: [
    M('s4-5-1', 'Hükümdar Uyanıyor', 'survival',
      "Kadim Hükümdar uyandı. Henüz onu yenemezsin; yalnızca ilk öfkesinden sağ çıkmalısın. 90 saniye dayan.",
      { unlock: { all: [prev('s4-4-8'), { level: 78 }, { stars: { id: 's4-4-8', n: 2 } }, { power: 30000 }] }, energy: 20, recPower: 30400, time: 90, cutscene: CS_KADIM_WAKE,
        requires: { teamSize: 3, minPower: 31000 },
        stages: [st('kozmos', 110, [W([...F.bosluk(2)], boss('b2_kadim_hukumdar', 115))], { title: 'Uyanış', objective: 'survive', timeLimit: 90, modifiers: { enemyHp: 3 } })],
        rewards: rw(95000, 400, { items: { tier_cekirdek: 3 } }) }),
    M('s4-5-2', 'Dağılan Filo', 'escort',
      "Kadim'in ilk darbesi filoyu dağıttı. Kurtarma gemilerini Nova Kalesi'ne ulaştırana kadar Kara Kuzgunlar'ı ve Gölge Suikastçılar'ı uzak tut.",
      { unlock: prev('s4-5-1'), energy: 18, recPower: 30400, time: 180,
        requires: { teamSize: 3, minPower: 31500 },
        stages: [st('kozmos', 111, [W(F.golge(3)), W(F.golge(4)), W([el('e2_tarikat_basrahibi', 2), ...F.golge(2)])], { title: 'Kurtarma Hattı', objective: 'survive', timeLimit: 170, allyNpc: [ally('gece', 80), ally('nova', 80)] })],
        rewards: rw(90000, 340, { shards: { nova: 10, gece: 8 } }) }),
    M('s4-5-3', 'Altı Sancak', 'multi',
      "Kadim'in altı grubu altı ayrı cepheden saldırıyor. Üç aşamada ikişer sancağı düşür; can aşamalar arasında yenilenmez.",
      { unlock: prev('s4-5-2'), energy: 23, recPower: 31000, time: 360,
        requires: { teamSize: 3, minPower: 31900 },
        stages: [
          st('savas', 111, [W([...F.demir(2), ...F.cete(2)]), W([el('e2_demir_yargic', 1), el('e2_kizil_patron', 1)])], { title: 'Çelik ve Kızıl' }),
          st('kapi', 112, [W([...F.zaman(2), ...F.golge(2)]), W([el('e2_cag_sovalyesi', 1), el('e2_tarikat_basrahibi', 1)])], { title: 'Kum ve Gölge' }),
          st('karadelik', 112, [W([...F.bocek(2), ...F.bosluk(2)]), W([el('e2_kovan_muhafizi', 1), el('e2_bosluk_kahini', 1)])], { title: 'Kovan ve Boşluk' }),
        ],
        rewards: rw(105000, 450, { items: { tier_cekirdek: 4 } }) }),
    M('s4-5-4', "Kadim'in Generalleri", 'boss',
      "Kara Sancak ve Kırıkkanat, Kadim'in sağ ve sol kolu olarak birlikte iniyor. İki aşamada iki generali düşür.",
      { unlock: prev('s4-5-3'), energy: 23, recPower: 31700, time: 360,
        requires: { teamSize: 3, minPower: 32400, cls: ['savasci', 'efsanevi', 'superguclu'] },
        stages: [
          st('kozmos', 112, [W([el('e2_tarikat_basrahibi', 2)], boss('b2_kara_sancak', 113))], { title: 'Sağ Kol' }),
          st('kozmos', 113, [W([el('e2_demir_yargic', 2)], boss('b2_dusmus_savasci', 113))], { title: 'Sol Kol' }),
        ],
        rewards: rw(110000, 480, { items: { tier_cekirdek: 4 }, shards: { samuray: 10 } }) }),
    M('s4-5-5', 'Meteor Bahçesi', 'battle',
      "Omnar sözünü tuttu. Bahçıvan, ekdiği bütün yıldızları Kadim'in ordusunun üzerine yağdırıyor; sen de onun yanında cepheyi yar.",
      { unlock: { all: [prev('s4-5-4'), { flag: 'omnar_ittifak' }] }, energy: 21, recPower: 32000, time: 220,
        requires: { teamSize: 3, minPower: 32900 },
        stages: [st('kozmos', 113, [W([...F.demir(3), ...F.bocek(2)]), W([el('e2_demir_yargic', 2), el('e2_kovan_muhafizi', 2)]), W([...F.bosluk(4)])], { title: 'Yıldız Yağmuru', allyNpc: [ally('omnar', 80), ally('yildizk', 80)] })],
        rewards: rw(105000, 450, { shards: { omnar: 16 } }) }),
    M('s4-5-6', 'Kurumuş Bahçe', 'boss',
      "Kadim'in yanına geçen Omnar, artık bir yıldız bahçıvanı değil, bir yıldız yiyici. Yanındaki Hiçdev'le birlikte onu durdur.",
      { unlock: { all: [prev('s4-5-4'), { flag: 'omnar_suphe' }] }, energy: 21, recPower: 32000, time: 280,
        requires: { teamSize: 3, minPower: 32900 },
        stages: [st('kozmos', 113, [W([...F.bosluk(3)], boss('b2_bosluk_titani', 113))], { title: 'Kurumuş Bahçe', enemyHeroes: [eh('omnar', 113)], modifiers: { enemyHp: 1.2 } })],
        rewards: rw(105000, 450, { shards: { omnar: 10, yildizk: 8 } }) }),
    M('s4-5-7', 'Karanlığın Elçileri', 'battle',
      "Kadim, yeniden yazdığı kahraman kopyalarını Lejyon'un üzerine salıyor. Gölge Pençe, Kızıl Ronin ve Nebra'nın ters yazılmış kopyalarını yen. Konsey'i yargıladıysan kaçak Valtor da onlara katılır; affettiysen Zerath yanında savaşır.",
      { unlock: prev('s4-5-5', 's4-5-6'), energy: 22, recPower: 32400, time: 260,
        requires: { teamSize: 3, minPower: 33300 },
        stages: [st('kozmos', 114, [W([el('e2_bosluk_kahini', 2), ...F.bosluk(2)])], { title: 'Sahte Lejyon', enemyHeroes: [eh('golge', 114), eh('samuray', 114), eh('nebra', 114)],
          variants: [
            { when: { flag: 'konsey_yargi' }, set: { enemyHeroes: [eh('golge', 114), eh('samuray', 114), eh('nebra', 114), eh('valtor', 114)], title: 'Sahte Lejyon ve Kaçak Valtor' } },
            { when: { flag: 'konsey_af' }, set: { allyNpc: [ally('zerath', 80)], title: 'Sahte Lejyon (Zerath yanında)' } },
          ] })],
        rewards: rw(108000, 460, { shards: { golge: 10, nebra: 8 } }) }),
    M('s4-5-8', 'Kalkanın Önünde', 'defense',
      "Kadim'in sonsuz kalkanının önünde son ileri karakol. Mühendisler kalkanı tararken 180 saniye boyunca bütün dalgalara karşı dayan.",
      { unlock: { all: [prev('s4-5-7'), { cls: { id: 'kozmik', n: 3 } }] }, energy: 24, recPower: 33100, time: 180,
        requires: { teamSize: 3, minPower: 33800 },
        stages: [st('kozmos', 115, [W(F.demir(4)), W(F.zaman(4)), W(F.bocek(4)), W([el('e2_simsek_muhafizi', 2), el('e2_cag_sovalyesi', 2)]), W([el('e2_kizil_patron', 1)], boss('b2_kristal_ejder', 115))],
          { title: 'Son Karakol', objective: 'survive', timeLimit: 180, modifiers: { enemyAtk: 1.15 } })],
        rewards: rw(115000, 500, { items: { tier_cekirdek: 5 }, shards: { aeon: 10 } }) }),
    M('s4-5-9', 'Hayalet Lejyon', 'hero_quest',
      "Son Lejyoner'in sancağı titriyor. Mezarından yükselen ışık yankısı, bin çağ önce düşen lejyonu çağırmak için bir sınav istiyor.",
      { unlock: { all: [prev('s4-5-8'), { flag: 'son_lejyoner_bulundu' }] }, hidden: true,
        reveal: { all: [{ flag: 'son_lejyoner_bulundu' }, { cleared: 's4-5-8' }] },
        energy: 22, recPower: 33700, time: 220,
        requires: { heroes: ['sancak'], teamSize: 3, minPower: 33800 },
        setFlags: ['hayalet_lejyon_cagrildi'],
        stages: [st('kozmos', 115, [W([el('e2_cag_sovalyesi', 3), el('e2_demir_yargic', 2)]), W([el('e2_bosluk_kahini', 2)], boss('b2_zaman_yilani', 115))],
          { title: 'Işığın Sınavı', allyNpc: [ally('sancak', 80, 6, 4)], modifiers: { enemyHp: 1.3, enemyAtk: 1.2 } })],
        rewards: rw(110000, 600, { shards: { sancak: 25 }, items: { tier_cekirdek: 4 } }) }),
  ],
};

// ═════════════════════════ CHAPTER 6 — Son Satır (Lv 115-120) ═════════════════════════
// The marathon s4-6-6 changes with the flags through stage `variants` (engine.stageVariant: first-to-last, each matching
// variant's `set` is merged over the stage). Ending cinematics are zero-stage epilogue missions (engine: no battle, no energy,
// plays `cutscene`, grants rewards, records `ending`), so every ending gets its own after-battle cinematic.
const fl = (f) => ({ flag: f });
const allOf = (...fs) => ({ all: fs.map(fl) });
const SIDE_VARIANTS = (lvl) => [
  // Omnar × Aeon: allies or Kadim's rewritten copies (4 combinations, later entries override earlier ones)
  { when: allOf('omnar_suphe', 'aeon_muhur'), set: { enemyHeroes: [eh('omnar', lvl), eh('aeon', lvl)], allyNpc: [], title: 'Beşinci Kapı — Sahte Işıklar' } },
  { when: allOf('omnar_ittifak', 'aeon_muhur'), set: { enemyHeroes: [eh('aeon', lvl)], allyNpc: [ally('omnar', 80)], title: 'Beşinci Kapı — Ters Işık' } },
  { when: allOf('omnar_suphe', 'aeon_serbest'), set: { enemyHeroes: [eh('omnar', lvl)], allyNpc: [ally('aeon', 80)], title: 'Beşinci Kapı — Kurumuş Bahçe' } },
  { when: allOf('omnar_ittifak', 'aeon_serbest'), set: { enemyHeroes: [], allyNpc: [ally('omnar', 80), ally('aeon', 80)], title: 'Beşinci Kapı — İki Işık' } },
];
const MARATHON = [
  st('kozmos', 116, [W([el('e2_simsek_muhafizi', 2)], boss('b2_kristal_ejder', 116))], { title: 'Birinci Kapı — Prizma',
    variants: [
      { when: fl('konsey_af'), set: { allyNpc: [ally('zerath', 80)], title: 'Birinci Kapı — Prizma (Zerath yanında)' } },
      { when: fl('konsey_yargi'), set: { enemyHeroes: [eh('valtor', 116)], title: 'Birinci Kapı — Prizma (Valtor pusuda)' } },
    ] }),
  st('kapi', 117, [W([el('e2_cag_sovalyesi', 2)], boss('b2_zaman_yilani', 117))], { title: 'İkinci Kapı — Zaman',
    variants: [{ when: fl('konsey_yargi'), set: { enemyHeroes: [eh('kraliceh', 117)] } }, { when: fl('konsey_af'), set: { allyNpc: [ally('kraliceh', 80)] } }] }),
  st('savas', 118, [W([el('e2_demir_yargic', 2)], boss('b2_dunya_yiyen', 118))], { title: 'Üçüncü Kapı — Çelik',
    variants: [
      { when: fl('feda_kale'), set: { allyNpc: [ally('rokko', 80), ally('titanx', 80)], title: "Üçüncü Kapı — Çelik (Nova Kalesi'nin mürettebatı)" } },
      { when: fl('feda_kahraman'), set: { modifiers: { enemyHp: 1.25 }, title: 'Üçüncü Kapı — Çelik (Kraliçesiz)' } },
    ] }),
  st('karadelik', 119, [W([el('e2_bosluk_kahini', 2)], boss('b2_bosluk_titani', 119))], { title: 'Dördüncü Kapı — Boşluk',
    variants: [{ when: fl('omnar_ittifak'), set: { allyNpc: [ally('omnar', 80)] } }, { when: fl('omnar_suphe'), set: { enemyHeroes: [eh('omnar', 119)] } }] }),
  st('kozmos', 120, [W([...F.bosluk(2)], boss('b2_kadim_hukumdar', 120))], { title: 'Beşinci Kapı — Kadim Hükümdar', modifiers: { enemyHp: 1.6, enemyAtk: 1.1 },
    variants: SIDE_VARIANTS(120) }),
];
const CS_FINAL = CS('kozmos', [
  { id: 'b2_kadim_hukumdar', pos: [0, -9], facing: 0, anim: 'idle', scale: 1.3 },
  { id: 'sancak', pos: [0, 4], facing: 'a0', anim: 'idle' },
], [
  sc([0, 1.5, 7], [0, 4, -9], 5, [
    L('b2_kadim_hukumdar', "Beş kapı, beş muhafız. Hepsini geçsen bile son satırı ben yazarım.", 'smirk', 'R'),
    L('sancak', "Bu kez kalem herkesin elinde. Lejyon, kapılara!", 'shout', 'L'),
  ], { anims: { 0: 'skill_roar', 1: 'team_pose' }, shake: 0.5 }),
]);
const CS_GIZLI_PRE = CS('kozmos', [
  { id: 'sancak', pos: [0, 3], facing: 3.14, anim: 'idle' },
  { id: 'zerath', pos: [-2.5, 3.5], facing: 'a0', anim: 'idle' },
  { id: 'kraliceh', pos: [2.5, 3.5], facing: 'a0', anim: 'idle' },
], [
  sc([0, 2.6, 8], [0, 1.8, 2], 5, [
    L('npc_son_lejyoner', "Kadim'i mühürlediniz; ama mühür bir uykudur, bir son değil. Gerçek son, ilk satırın içinde.", 'focus', 'R'),
    L('sancak', "Hayalet lejyon, Konsey, Omnar ve Aeon... Hepimiz birlikte iniyoruz.", 'focus', 'L'),
    L('zerath', "Kılıcım hazır. Bu kez doğru efendiye karşı.", 'angry', 'L'),
  ], { anims: { 0: 'team_pose' } }),
]);
const CH6 = {
  id: 's4-6', name: 'Son Satır', arena: 'karadelik', arenaAlt: 'hiclik',
  intro: [
    L(A, "Kalkanın ardında Kadim'in tahtı, tahtın ardında evrenin ilk boş sayfası. Son satır orada yazılacak."),
    L('sancak', "Herkes yerini alsın. Bu sayfayı biz dolduracağız.", 'shout', 'L'),
  ],
  outro: [], // the endings (s4-6-7 / s4-6-8 / s4-6-10) carry the closing cinematics
  missions: [
    M('s4-6-1', 'Son Hücum', 'multi',
      "Bütün Galaktik İttifak tek bir hücumda kalkana yükleniyor. İki aşamada Kadim'in ön saflarını ezip geç.",
      { unlock: { all: [prev('s4-5-8'), { level: 80 }, { stars: { id: 's4-5-8', n: 2 } }, { power: 33000 }] }, energy: 24, recPower: 36400, time: 340,
        requires: { teamSize: 3, minPower: 34300 },
        stages: [
          st('savas', 115, [W([...F.demir(3), ...F.cete(2)]), W([...F.golge(3), ...F.zaman(2)])], { title: 'Hücum Hattı', allyNpc: [ally('volkar', 80), ally('demirgul', 80)],
            variants: [{ when: fl('konsey_af'), set: { allyNpc: [ally('volkar', 80), ally('zerath', 80)] } }] }),
          st('karadelik', 116, [W([el('e2_demir_yargic', 2), el('e2_tarikat_basrahibi', 2), el('e2_kovan_muhafizi', 2)])], { title: 'Kalkan Duvarı' }),
        ],
        rewards: rw(120000, 500, { items: { tier_cekirdek: 4 }, shards: { volkar: 10, demirgul: 10 } }) }),
    M('s4-6-2', 'Yıldız Kalbi', 'choice',
      "Kalkanı delmenin tek yolu Yıldız Kalbi'ni içeriden patlatmak. Kalbe giren geri dönmeyecek. Kimin bedel ödeyeceğine karar ver, sonra kalbe giden yolu aç.",
      { unlock: prev('s4-6-1'), energy: 22, recPower: 37100, time: 200, cutscene: CS_SACRIFICE,
        requires: { teamSize: 3, minPower: 34800 },
        choice: { prompt: 'Yıldız Kalbi için kim feda edilecek?', options: [
          { text: 'Yıldız Kraliçesi kalbe girsin', flag: 'feda_kahraman', desc: 'Kraliçe bir yıldız gibi sönecek. Kalkan kesin çöker, ama Lejyon bir kahramanını sonsuza dek kaybeder.' },
          { text: "Nova Kalesi'ni kalbe sür", flag: 'feda_kale', desc: "Amiral Tuna dümende kalır, mürettebat tahliye edilir. Gemi biter; Amiral'in kurtulması ise bir mucizeye bağlı." },
        ] },
        stages: [st('karadelik', 116, [W([...F.bosluk(4)]), W([el('e2_bosluk_kahini', 3)])], { title: 'Kalbe Giden Yol' })],
        rewards: rw(115000, 500, { items: { beceri_kitabi: 10 } }) }),
    M('s4-6-3', 'Ebedi Yıldız', 'defense',
      "Yıldız Kraliçesi kalbe yürüyor. Son adımına kadar onu koru; yanında savaşırken Kadim'in bütün gölgesi üstüne çöküyor. 150 saniye dayan.",
      { unlock: { all: [prev('s4-6-2'), fl('feda_kahraman')] }, energy: 23, recPower: 37500, time: 150,
        requires: { teamSize: 3, minPower: 35200 },
        stages: [st('karadelik', 117, [W(F.golge(4)), W(F.bosluk(4)), W([el('e2_tarikat_basrahibi', 2), el('e2_bosluk_kahini', 2)])], { title: 'Son Parıltı', objective: 'survive', timeLimit: 150, allyNpc: [ally('yildizk', 80)] })],
        rewards: rw(118000, 520, { shards: { yildizk: 30 } }) }),
    M('s4-6-4', "Nova Kalesi'nin Son Uçuşu", 'escort',
      "Amiral Tuna dümende, Nova Kalesi kalbe doğru dalıyor. Tahliye gemileri ayrılana kadar güverteyi ve motorları koru. 160 saniye dayan.",
      { unlock: { all: [prev('s4-6-2'), fl('feda_kale')] }, energy: 23, recPower: 37500, time: 160,
        requires: { teamSize: 3, minPower: 35200 },
        stages: [st('karadelik', 117, [W(F.demir(4)), W(F.cete(4)), W([el('e2_hurda_mekanik', 2), el('e2_simsek_muhafizi', 2)])], { title: 'Son Uçuş', objective: 'survive', timeLimit: 160, allyNpc: [ally('rokko', 80), ally('titanx', 80)] })],
        rewards: rw(118000, 520, { shards: { rokko: 15, titanx: 15 } }) }),
    M('s4-6-5', 'Kalkan Çöküyor', 'multi',
      "Yıldız Kalbi patladı ve sonsuz kalkan çatırdıyor. Çatlaktan geç, beş kapının eşiğindeki onur muhafızlarını yen ve kapının önündeki fırtınayı dindir. Üç aşama, can yenilenmez.",
      { unlock: { all: [prev('s4-6-3', 's4-6-4'), { cls: { id: 'tanrisal', n: 2 } }] }, energy: 26, recPower: 38000, time: 420,
        requires: { teamSize: 3, minPower: 35700, cls: ['kozmik', 'tanrisal', 'boyutlar'] },
        stages: [
          st('karadelik', 117, [W([...F.bosluk(3), ...F.zaman(2)]), W([el('e2_cag_sovalyesi', 2), el('e2_bosluk_kahini', 2)])], { title: 'Çatlak' }),
          st('karadelik', 118, [W([el('e2_demir_yargic', 2), el('e2_simsek_muhafizi', 2)]), W([el('e2_tarikat_basrahibi', 2), el('e2_kizil_patron', 2), el('e2_kovan_muhafizi', 2)])], { title: 'Onur Muhafızları', modifiers: { enemyHp: 1.2 } }),
          st('kozmos', 118, [W([el('e2_kizil_patron', 1)], boss('b2_firtina_devi', 118))], { title: 'Kapı Önünde Fırtına' }),
        ],
        rewards: rw(130000, 580, { items: { tier_cekirdek: 5 } }) }),
    M('s4-6-6', 'Son Satır: Beş Kapı', 'boss',
      "Beş kapı, beş boss, tek can. Önceki seçimlerin kimin yanında, kimin karşında savaşacağını belirliyor: Konsey, Nova Kalesi'nin mürettebatı, Omnar ve Aeon Sıfır. Sonunda Kadim Hükümdar bekliyor.",
      { unlock: { all: [prev('s4-6-5'), { stars: { id: 's4-6-5', n: 2 } }, { power: 35000 }] }, energy: 30, recPower: 38500, time: 600, cutscene: CS_FINAL,
        requires: { teamSize: 3, minPower: 36600, cls: ['kozmik', 'tanrisal'] },
        stages: MARATHON,
        rewards: rw(200000, 1200, { items: { tier_cekirdek: 8, sandik_kozmik: 2 }, shards: { omnar: 20, aeon: 20 } }) }),
    M('s4-6-7', 'Son: Zafer', 'epilog',
      "Omnar ve Aeon yanında, Nova Kalesi'nin fedakârlığı kalkanı deldi ve kimse geride kalmadı. Kozmik Savaş'ın zafer sonunu izle. (Son A)",
      { unlock: { all: [prev('s4-6-6'), ...ENDING_A_FLAGS] }, energy: 0, recPower: 38500, cutscene: CS_END_A, epilogue: true,
        ending: 'A', setFlags: ['s4_son_A'], stars3: ['Sonu izle', 'Sonu izle', 'Sonu izle'],
        stages: [],
        rewards: { first: { crystals: 1000, gold: 100000, items: { sandik_kozmik: 2 } }, repeat: { gold: 0 } } }),
    M('s4-6-8', 'Son: Bedel', 'epilog',
      "Kalkan delindi, Kadim düştü; ama yol kayıplarla döşendi ve mühür onu yalnızca uyuttu. Kozmik Savaş'ın bedel sonunu izle. (Son B)",
      { unlock: { all: [prev('s4-6-6'), { not: { all: ENDING_A_FLAGS } }] }, energy: 0, recPower: 38500, cutscene: CS_END_B, epilogue: true,
        ending: 'B', setFlags: ['s4_son_B'], stars3: ['Sonu izle', 'Sonu izle', 'Sonu izle'],
        stages: [],
        rewards: { first: { crystals: 800, gold: 80000, items: { sandik_kozmik: 1 } }, repeat: { gold: 0 } } }),
    M('s4-6-9', 'İlk Satır', 'boss',
      "Son Lejyoner'in ışığı, hayalet lejyon ve bütün müttefikler bir arada. Kadim'in kalbine in; beş kapının her birinde bir müttefik yanında. Gerçek son buradan geçiyor.",
      { unlock: { all: [prev('s4-6-7', 's4-6-8'), ...GIZLI_FLAGS, { mastery: { id: 'sancak', n: 8 } }] }, hidden: true,
        reveal: { all: [prev('s4-6-7', 's4-6-8'), fl('gizli_yol_tamam'), fl('hayalet_lejyon_cagrildi')] },
        energy: 30, recPower: 40500, time: 600, cutscene: CS_GIZLI_PRE,
        requires: { heroes: ['sancak'], teamSize: 3, minPower: 37600, cls: ['kozmik', 'tanrisal'] },
        stages: [
          st('kozmos', 117, [W([el('e2_simsek_muhafizi', 2)], boss('b2_kristal_ejder', 117))], { title: 'Birinci Kapı — Prizma', allyNpc: [ally('zerath', 80)] }),
          st('kapi', 118, [W([el('e2_cag_sovalyesi', 2)], boss('b2_zaman_yilani', 118))], { title: 'İkinci Kapı — Zaman', allyNpc: [ally('kraliceh', 80)] }),
          st('savas', 119, [W([el('e2_kizil_patron', 2)], boss('b2_kara_sancak', 119))], { title: 'Üçüncü Kapı — Ayna Sancak', allyNpc: [ally('valtor', 80)] }),
          st('karadelik', 120, [W([el('e2_bosluk_kahini', 2)], boss('b2_bosluk_titani', 120))], { title: 'Dördüncü Kapı — Hiçlik', allyNpc: [ally('omnar', 80)] }),
          st('kozmos', 120, [W([...F.bosluk(3)], boss('b2_kadim_hukumdar', 120))], { title: 'Beşinci Kapı — İlk Satır', allyNpc: [ally('omnar', 80), ally('aeon', 80)], modifiers: { enemyHp: 1.8, enemyAtk: 1.2 } }),
        ],
        rewards: rw(300000, 2000, { items: { tier_cekirdek: 12, sandik_kozmik: 4 }, shards: { aeon: 40, omnar: 40, sancak: 40 } }) }),
    M('s4-6-10', 'Gizli Son: İlk Satır', 'epilog',
      "Kadim Hükümdar kendi adını silmeye zorlandı. Son Lejyoner'in vedasını ve Kozmik Savaş'ın gerçek sonunu izle. (Gizli Son)",
      { unlock: prev('s4-6-9'), hidden: true, reveal: prev('s4-6-9'), energy: 0, recPower: 40500, cutscene: CS_END_GIZLI, epilogue: true,
        ending: 'gizli', setFlags: ['s4_son_gizli'], stars3: ['Sonu izle', 'Sonu izle', 'Sonu izle'],
        stages: [],
        rewards: { first: { crystals: 2000, gold: 150000, items: { sandik_kozmik: 3 } }, repeat: { gold: 0 } } }),
  ],
};

// ───────────────────────── the saga ─────────────────────────
export const SAGA = {
  id: 'saga4',
  name: 'Kozmik Savaş',
  desc: "Karanlık Konsey'in perde arkasındaki efendisi Kadim Hükümdar, kara deliğin ufkunda uyanıyor. Altı kötü grup tek sancak altında birleşiyor ve galaksi çapında bir savaş başlıyor. Seçimlerin Omnar'ı ve Aeon Sıfır'ı hangi safa çekeceğini, kimin bedel ödeyeceğini ve evrenin son satırını kimin yazacağını belirleyecek.",
  color: '#a855f7',
  music: 'saga4',
  unlock: SAGA_UNLOCK,
  lockText: "Kırılma Çağı'nın 10. bölümünü ve Boyut Yarığı'nın 4. bölüm finalini tamamla.",
  npcs: NPCS,
  chapters: [CH1, CH2, CH3, CH4, CH5, CH6],
  endings: {
    A: { id: 'A', name: 'Zafer', mission: 's4-6-7', flag: 's4_son_A', color: '#fde68a',
      desc: "Omnar ve Aeon Lejyon'un yanında, Nova Kalesi'nin fedakârlığıyla kimse geride bırakılmadan Kadim Hükümdar silindi.",
      hint: "Omnar'a güven, Aeon'u serbest bırak ve Yıldız Kalbi için Nova Kalesi'ni feda et.",
      cutscene: CS_END_A },
    B: { id: 'B', name: 'Bedel', mission: 's4-6-8', flag: 's4_son_B', color: '#94a3b8',
      desc: "Galaksi kurtuldu ama kayıplarla. Kadim Hükümdar yok edilemedi; kara deliğin dibinde yeniden mühürlendi.",
      hint: "Zafer yolunun şartlarından en az birini karşılamadan finale ulaş.",
      cutscene: CS_END_B },
    gizli: { id: 'gizli', name: 'İlk Satır', mission: 's4-6-10', flag: 's4_son_gizli', color: '#ffffff', hidden: true,
      desc: "Son Lejyoner'in ışığı ve affedilen Konsey'le birlikte Kadim Hükümdar kendi adını sildi. Mühürlere gerek kalmadı.",
      hint: "Gizli Yol'u tamamla, Son Lejyoner'in izlerini sür, hayalet lejyonu çağır; Omnar'a güven, Aeon'u serbest bırak ve Konsey'i affet.",
      cutscene: CS_END_GIZLI },
  },
};

export const FLAGS = {
  choices: { 's4-1-6': ['omnar_ittifak', 'omnar_suphe'], 's4-2-6': ['aeon_serbest', 'aeon_muhur'], 's4-3-3': ['konsey_af', 'konsey_yargi'], 's4-6-2': ['feda_kahraman', 'feda_kale'] },
  hidden: ['s4_iz_1', 's4_iz_2', 'son_lejyoner_bulundu', 'hayalet_lejyon_cagrildi'],
  external: ['gizli_yol_tamam'],
  endingA: ['omnar_ittifak', 'aeon_serbest', 'feda_kale'],
  finale: 's4-6-6', gizliFinale: 's4-6-9',
};

export default SAGA;
