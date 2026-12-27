// NOVA LEJYON — story & game-mode data (agent "modes").
// Pure data + pure generators (no DOM, no three.js) so Node tests can import this file.
//
// Exports:
//   CHAPTERS            6 chapters (id, name, sub, desc, arena, intro, outro, stages[8])
//   STAGES / STAGE      flat list (48) / by id ('1-1' … '6-8')
//   ENEMY_NAMES, ARENA_NAMES   Turkish fallback names (the real defs live in models/enemies.js & models/arenas.js)
//   WORLD_BOSSES (by weekday 0=Pazar), worldBossLevel(), worldBossTiers(level), worldBossTierFor(tiers, dmg)
//   towerFloor(floor)   generated floor config (+ milestone chest every 5 floors)
//   LEAGUES, leagueOf(rating), genRivals(seed, opts)
//   RIFTS               8 Çoklu Evren yarığı (modifiers, premium shard rewards)
//   DAILY_OPS, dailyOpConfig(op, diffIdx), dailyShardPicks(dayKey)
//   farmSources()       { heroId: [where it drops, ...] }  (for UI "nereden bulunur" + tests)
import { ROSTER } from './roster.js';

export const NARRATOR = 'anlatici';
const L = (s, t) => ({ s, t }); // dialogue line: speaker (roster hero id or 'anlatici'), text

export const ENEMY_NAMES = {
  m_robot: 'Konsey Robotu', m_golge: 'Gölge Yaratık', m_bocek: 'Uzaylı Böcek', m_zaman: 'Zaman Muhafızı',
  m_lav: 'Lav İblisi', m_kristal: 'Kristal Golem', m_nisanci: 'Nişancı Droid', m_drone: 'Saldırı Dronu',
  e_komutan: 'Konsey Komutanı', e_dev_robot: 'Dev Savaş Robotu', e_golge_sovalye: 'Gölge Şövalye', e_buyucu: 'Hiçlik Büyücüsü',
  b_mekanik_ejder: 'Mekanik Ejder', b_golge_lordu: 'Gölge Lordu', b_kristal_dev: 'Kristal Dev', b_zaman_bekcisi: 'Zaman Bekçisi',
  b_bocek_kralice: 'Böcek Kraliçe', b_lav_titan: 'Lav Titanı', b_hiclik_yildizi: 'Hiçlik Yıldızı', b_robot_imparator: 'Robot İmparator',
};
export const MINION_IDS = ['m_robot', 'm_golge', 'm_bocek', 'm_zaman', 'm_lav', 'm_kristal', 'm_nisanci', 'm_drone'];
export const ELITE_IDS = ['e_komutan', 'e_dev_robot', 'e_golge_sovalye', 'e_buyucu'];
export const BOSS_IDS = ['b_mekanik_ejder', 'b_golge_lordu', 'b_kristal_dev', 'b_zaman_bekcisi', 'b_bocek_kralice', 'b_lav_titan', 'b_hiclik_yildizi', 'b_robot_imparator'];
export const ARENA_NAMES = {
  sehir: 'Gece Metropolü', ussu: 'Konsey Üssü', buzul: 'Buzul Gezegeni', volkan: 'Volkan Dünyası', uzay: 'Yörünge İstasyonu',
  orman: 'Kristal Orman', zaman: 'Zaman Tapınağı', hiclik: 'Kozmik Boşluk', kule: 'Sonsuz Kule', arena: 'Gladyatör Arenası',
};

const heroCost = Object.fromEntries(ROSTER.map(r => [r.id, r.shardCost]));
export const isPremium = (id) => (heroCost[id] || 0) >= 85;

// ------------------------------------------------------------------ chapters (hand-written)
const CH_DEFS = [
  {
    id: 1, name: 'Kırık Gökyüzü', sub: 'Nova Şehri', arena: 'sehir', arenas: { 5: 'ussu', 6: 'ussu', 7: 'ussu', 8: 'ussu' },
    desc: 'Gökyüzü çatladı ve Karanlık Konsey\'in robot ordusu şehre indi. NOVA LEJYON burada doğuyor.',
    levels: [1, 8], minions: ['m_robot', 'm_drone', 'm_nisanci'], elites: ['e_komutan'],
    bosses: { 4: 'b_mekanik_ejder', 8: 'b_robot_imparator' },
    names: ['Çatlayan Gökyüzü', 'Çatı Kovalamacası', 'Neon Bulvarı', 'Santraldeki Ejder', 'Konsey Üssü Girişi', 'Laboratuvar Koridoru', 'Komuta Merkezi', 'Demir Taht'],
    shards: ['okcu', 'demirgul', 'vektor', 'titanx', 'magma', 'buzkiran', 'sancak', 'golge'],
    intro: [
      L(NARRATOR, 'Gece yarısı, Nova Şehri\'nin üzerinde gökyüzü cam gibi çatladı. Çatlaktan sızan mor ışık binaları gölgeye boğdu.'),
      L('titanx', 'Sensörlerim çıldırıyor! Bu bir fırtına değil; gerçekliğin kendisi kırılıyor.'),
      L('sancak', 'Çatlaktan robot askerler iniyor. Önce siviller! Komutan, emirlerini bekliyoruz.'),
      L('vektor', 'Ben çatılardan dolanırım. Halatlarım hazır, yarın okul da tatil zaten!'),
      L('titanx', 'Robotların göğsünde bir çekirdek amblemi var... Karanlık Konsey. Yıllardır sessizdiler.'),
      L('sancak', 'O hâlde bu gece yeni bir sancak dikiyoruz: NOVA LEJYON. Bütün dünyalardan kahramanları toplayacağız!'),
    ],
    dlg: {
      4: [
        L(NARRATOR, 'Elektrik santralinin üzerinde dev metal kanatlar açıldı.'),
        L('titanx', 'Mekanik Ejder! Şehrin enerjisini emip çatlağa aktarıyor.'),
        L('buzkiran', 'Kanatlarını dondurursam yere iner. Gerisi sizde!'),
      ],
      8: [
        L(NARRATOR, 'Konsey üssünün kalbinde devasa bir demir taht kıpırdadı.'),
        L('sancak', 'Robot İmparator... Ordunun beyni bu. Göğsündeki ışık bir Kırılma Çekirdeği!'),
        L('zerath', 'Küçük kahramanlar. Bir çekirdeği kurtarsanız ne olur? Diğerleri evrenleri kırmaya devam ediyor.'),
        L('vektor', 'Hologramla tehdit etmek de neymiş? Gel de yüzüme söyle!'),
      ],
    },
    outro: [
      L('titanx', 'Çekirdeği zapt ettik, ama içinde başka evrenlerin koordinatları var.'),
      L('sancak', 'Konsey her dünyaya bir çekirdek saklamış. Lejyon yola çıkıyor!'),
    ],
  },
  {
    id: 2, name: 'Kristal Fısıltılar', sub: 'Kristal Orman Evreni', arena: 'orman', arenas: { 5: 'buzul', 6: 'buzul' },
    desc: 'Ağaçların yerine kristallerin büyüdüğü bir evren. Bir kraliçe kristalleri zehirliyor ve ikinci çekirdek dağın derinlerinde.',
    levels: [10, 20], minions: ['m_kristal', 'm_bocek', 'm_drone'], elites: ['e_komutan', 'e_dev_robot'],
    bosses: { 4: 'b_bocek_kralice', 8: 'b_kristal_dev' },
    names: ['Kristal Patika', 'Fısıldayan Koru', 'Zehirli Kökler', 'Kovanın Kalbi', 'Buz Kristali Vadisi', 'Donmuş Şelale', 'Uyuyan Dağ', 'Devin Uyanışı'],
    shards: ['kivilcim', 'gece', 'yanki', 'tilki', 'rokko', 'akis', 'isik', 'kale'],
    intro: [
      L(NARRATOR, 'Koordinatlar Lejyon\'u, ağaçların yerine kristallerin büyüdüğü bir evrene taşıdı.'),
      L('sirius', 'Kristaller fısıldıyor... Burada acı çeken bir zihin var.'),
      L('kokbek', 'Burası benim dünyam, yabancılar. Ve kristallerimi bir kraliçe zehirliyor.'),
      L('magma', 'Zehirli kristaller mi? Ben de onları eritmek için sabırsızlanıyordum.'),
      L('sirius', 'Kökbek, bize yolu göster. Çekirdeği birlikte bulalım.'),
    ],
    dlg: {
      4: [
        L('kokbek', 'Kovanın kalbi burası. Böcek Kraliçe kristalleri yumurtalarıyla kaplıyor.'),
        L('yanki', 'Kanat titreşimlerini duyuyorum. Tek bir çığlıkla dengesini bozabilirim!'),
        L(NARRATOR, 'Kovanın tavanından vızıltılar yükseldi. Kraliçe geliyordu.'),
      ],
      8: [
        L(NARRATOR, 'Ormanın ortasındaki dağ yerinden kalktı. Bu bir dağ değil, uyanmış bir devdi.'),
        L('sirius', 'Çekirdek devin göğsüne gömülmüş. Zihnimle tutamıyorum, çok güçlü!'),
        L('kraliceh', 'Çekirdekler bana ait, çocuk. Kırılan her evren boşluğumu biraz daha büyütüyor.'),
      ],
    },
    outro: [
      L('kokbek', 'Dünyam yeniden nefes alıyor. Borcumu ödeyeceğim: Lejyon\'a katılıyorum.'),
      L('sirius', 'Kraliçe Hiç... Konsey\'in ikinci yüzünü de gördük.'),
    ],
  },
  {
    id: 3, name: 'Kızıl Çekirdek', sub: 'Volkan Dünyası', arena: 'volkan', arenas: {},
    desc: 'Göğün kül, nehirlerin lav olduğu bir dünya. Zerath burada uyuyan bir titanı uyandırmak üzere.',
    levels: [22, 33], minions: ['m_lav', 'm_golge', 'm_robot'], elites: ['e_golge_sovalye', 'e_dev_robot'],
    bosses: { 4: 'b_golge_lordu', 8: 'b_lav_titan' },
    names: ['Kül Ovası', 'Lav Nehri', 'Obsidyen Köprü', 'Gölgelerin Efendisi', 'Erimiş Kale', 'Duman Mağaraları', 'Volkanın Ağzı', 'Kızıl Titan'],
    shards: ['nisanci', 'sirius', 'demirgul', 'granit', 'kivilcim', 'nova', 'gece', 'volkar'],
    intro: [
      L(NARRATOR, 'Üçüncü çekirdeğin sinyali, göğün kül, nehirlerin lav olduğu bir dünyadan geliyordu.'),
      L('granit', 'Bu sıcaklık... İçimdeki dev uyanmak istiyor. Kontrolü kaybedersem uzak durun.'),
      L('magma', 'Rahat ol, ateş benim oyun alanım. Sana yol açarım.'),
      L('golge', 'Lav akıntılarının arasında gölgeler kıpırdıyor. Onları tanıyorum; eski ustam burada.'),
      L('volkar', 'Gökyüzünde şimşek yok ama ben getiririm. Fırtına da ateş kadar yakar!'),
    ],
    dlg: {
      4: [
        L(NARRATOR, 'Volkanın eteğinde karanlık bir figür kılıcını çekti.'),
        L('golge', 'Gölge Lordu. Bana dövüşmeyi o öğretti... karanlığa teslim olmayı da.'),
        L('golge', 'Ama bu sefer gölgeler benim tarafımda.'),
      ],
      8: [
        L(NARRATOR, 'Dünyanın çekirdeği kükredi ve lavdan bir titan yükseldi.'),
        L('zerath', 'Bu titanı kendi ellerimle uyandırdım. Ateşinde yanın, kahramanlar!'),
        L('granit', 'Taş taşa, lav lava! Dev mi istiyorsun Zerath? Al sana dev!'),
      ],
    },
    outro: [
      L('granit', 'Çekirdek soğudu. Ben de... sakinim. Şimdilik.'),
      L('titanx', 'Üç çekirdek bizde. Kalan sinyaller uzaydan geliyor.'),
    ],
  },
  {
    id: 4, name: 'Donmuş Yörünge', sub: 'Buz Gezegeni ve İstasyon', arena: 'buzul', arenas: { 5: 'uzay', 6: 'uzay', 7: 'uzay', 8: 'uzay' },
    desc: 'Buzla kaplı bir gezegen ve yörüngesinde terk edilmiş bir istasyon. Yıldız Kaçakları Lejyon\'a yol gösteriyor.',
    levels: [35, 47], minions: ['m_kristal', 'm_drone', 'm_nisanci', 'm_bocek'], elites: ['e_dev_robot', 'e_komutan'],
    bosses: { 4: 'b_kristal_dev', 8: 'b_mekanik_ejder' },
    names: ['Donmuş İniş', 'Kar Fırtınası', 'Jeneratör Hattı', 'Buzdan Dev', 'Yörünge Asansörü', 'Terk Edilmiş Güverte', 'Hangar Kapısı', 'Ejder Mk-II'],
    shards: ['yanki', 'kokbek', 'akis', 'bozkurt', 'isik', 'titanx', 'tilki', 'vektor99'],
    intro: [
      L(NARRATOR, 'Buzlarla kaplı bir gezegen ve yörüngesinde terk edilmiş bir istasyon. Sinyal ikisinin arasında yanıp sönüyordu.'),
      L('nova', 'Yıldız Kaçakları\'na hoş geldiniz! Sizi bu sisteme kaptanınız Yıldızkurdu getirdi.'),
      L('rokko', 'Dronlarım istasyonu taradı: Konsey kalkanları her yerde. Önce gezegendeki jeneratörleri susturmalıyız.'),
      L('tilki', 'Ben de kalkanların ardındaki hazineye bakarım... Yani çekirdeğe, tabii ki.'),
      L('buzkiran', 'Buz gezegeni mi? Sonunda benim havam!'),
    ],
    dlg: {
      4: [
        L(NARRATOR, 'Jeneratörlerin önünde buzdan yeniden doğmuş bir dev bekliyordu.'),
        L('buzkiran', 'Bu devi tanıyoruz! Kraliçe onu buzla yeniden inşa etmiş.'),
        L('rokko', 'Taretleri kuruyorum. Siz sadece onu oyalayın!'),
      ],
      8: [
        L('nova', 'İstasyonun hangarında bir şey uyandı. Eski dostumuza benziyor, ama daha büyük.'),
        L('titanx', 'Mekanik Ejder Mk-II. Konsey benim tasarımlarımı çalmış!'),
        L('valtor', 'Zaman benden yana, mühendis. Sen her yeni zırhını yaparken ben bin yıl ilerisini görüyorum.'),
      ],
    },
    outro: [
      L('nova', 'Dördüncü çekirdek ambarda. Peki şu tik tak sesi de neydi?'),
      L('titanx', 'Kronos Valtor. Bir sonraki sinyal zamanın dışından geliyor.'),
    ],
  },
  {
    id: 5, name: 'Zamanın Kum Saati', sub: 'Zaman Tapınağı', arena: 'zaman', arenas: {},
    desc: 'Saniyelerin kum taneleri gibi havada asılı kaldığı bir tapınak. Kronos Valtor zamanı Lejyon\'a karşı büküyor.',
    levels: [49, 61], minions: ['m_zaman', 'm_golge', 'm_nisanci'], elites: ['e_buyucu', 'e_golge_sovalye'],
    bosses: { 4: 'b_golge_lordu', 8: 'b_zaman_bekcisi' },
    names: ['Asılı Saniyeler', 'Kum Saati Avlusu', 'Geçmişin Yankısı', 'Zamandaki Gölge', 'Geleceğin Koridoru', 'Ters Akan Nehir', 'Saat Kulesi', 'Zaman Bekçisi'],
    shards: ['sirius', 'kale', 'nova', 'kaosbaz', 'granit', 'bozkurt', 'samuray', 'kraliceh'],
    intro: [
      L(NARRATOR, 'Lejyon, saniyelerin kum taneleri gibi havada asılı kaldığı bir tapınağa ışınlandı.'),
      L('valtor', 'Zamanın dışına hoş geldiniz. Burada her darbeniz ancak ben izin verdiğimde iner.'),
      L('samuray', 'Bu tapınakta yüz yıldır savaşıyorum. Sonunda yanımda yoldaşlar var.'),
      L('vektor99', 'Ben 2099\'dan geliyorum. Benim zamanımda Konsey çoktan kazanmıştı. Bunu değiştirmeye geldim.'),
      L('vektor', 'Dur bir dakika... Sen ben misin? Halatlarımız bile aynı!'),
    ],
    dlg: {
      4: [
        L('golge', 'Gölge Lordu yine karşımızda! Valtor onu zamanın başka bir anından çekip getirmiş.'),
        L('samuray', 'Geçmişten gelen gölge, bugünün kılıcına yenilecek.'),
      ],
      8: [
        L(NARRATOR, 'Dev kum saatinin içinden, kollarında akrep ve yelkovan taşıyan bir bekçi çıktı.'),
        L('valtor', 'Bekçim, bu zaman hattını sonsuza dek dondur!'),
        L('kaosbaz', 'Saati kurcalamak için güzel bir gün. Hangi kabloyu keseyim? Hepsini!'),
      ],
    },
    outro: [
      L('valtor', 'Bu sadece bir an... Zamanın sonunda yine ben olacağım.'),
      L('nebra', 'Lejyon, rünlerim son çekirdeği gösteriyor: Hiçliğin kalbi. Konsey orada toplanıyor.'),
    ],
  },
  {
    id: 6, name: 'Hiçliğin Kalbi', sub: 'Evrenler Arası Boşluk', arena: 'hiclik', arenas: { 5: 'ussu' },
    desc: 'Kırık çekirdeklerden yapılmış bir yıldız evrenlerin arasında atıyor. Karanlık Konsey\'le son hesaplaşma.',
    levels: [62, 75], minions: ['m_golge', 'm_zaman', 'm_lav', 'm_kristal', 'm_robot'], elites: ['e_buyucu', 'e_golge_sovalye', 'e_dev_robot'],
    bosses: { 4: 'b_robot_imparator', 8: 'b_hiclik_yildizi' },
    names: ['Evrenler Arası', 'Kırık Yıldızlar', 'Boşluk Köprüsü', 'Hiçliğin Kapısı', 'Konsey Sarayı', 'Sessiz Galaksi', 'Son Çekirdek', 'Hiçlik Yıldızı'],
    shards: ['vektor99', 'samuray', 'kaosbaz', 'nebra', 'yildizk', 'volkar', 'valtor', 'zerath'],
    intro: [
      L(NARRATOR, 'Evrenlerin arasındaki karanlıkta, kırık çekirdeklerden yapılmış bir yıldız atıyordu.'),
      L('kraliceh', 'Çekirdekler tek bir boşlukta birleşiyor. Hiçlik Yıldızı doğduğunda bütün evrenler susacak.'),
      L('yildizk', 'Kozmik rüzgârlar beni size getirdi, Lejyon. Bu savaş yıldızların da savaşı.'),
      L('nebra', 'Rün çemberlerim gerçekliği bir süre daha tutabilir. Acele etmeliyiz.'),
      L('zerath', 'Gelin o hâlde. Bir titan ancak kendine yaraşır düşmanlarla eğlenir.'),
      L('sancak', 'Lejyon! Bütün dünyalar için, son kez ileri!'),
    ],
    dlg: {
      4: [
        L(NARRATOR, 'Hiçliğin kapısında, kırık parçalardan yeniden kurulmuş bir imparator bekliyordu.'),
        L('titanx', 'Robot İmparator, yine mi? Bu sefer çekirdeksiz, sadece öfkeyle çalışıyor.'),
        L('rokko', 'Öfke iyi yakıt değildir. Fişini çekelim!'),
      ],
      8: [
        L('kraliceh', 'Dünyalar kırıldıkça büyüdüm. Şimdi doğuşuma tanıklık edin!'),
        L('omnar', 'Yıldızları ekip büyütmek için çağlar harcadım. Hiçbirinin sönmesine izin vermem.'),
        L('aeon', 'Gerçeklik yeniden yazılabilir. Ama önce Lejyon\'un iradesi yazılmalı.'),
        L('sancak', 'Hepimiz bir aradayız. Saldır, Komutan!'),
      ],
    },
    outro: [
      L(NARRATOR, 'Hiçlik Yıldızı söndü; çekirdekler sakin bir ışıkla parladı.'),
      L('zerath', 'Bu bir son değil. Çoklu evrende hâlâ açık yarıklar var...'),
      L('nebra', 'O yarıkları biz kapatacağız. Çoklu Evren Savaşları başlıyor!'),
    ],
  },
];

// ------------------------------------------------------------------ stage generation
function stageWaves(ch, s, level) {
  const P = ch.minions, E = ch.elites;
  const mk = (i) => P[i % P.length];
  const boss = ch.bosses[s];
  const waves = [];
  const base = 2 + Math.min(3, Math.floor((ch.id - 1) / 2) + Math.floor(s / 3)); // 2..5 minions
  if (boss) {
    waves.push({ enemies: [{ id: mk(s), level, count: base + 1 }, { id: mk(s + 1), level, count: 2 }] });
    waves.push({ enemies: [{ id: mk(s + 2), level, count: base }, { id: E[s % E.length], level: level + 1, count: 1, elite: true }] });
    waves.push({ enemies: [{ id: mk(s + 1), level, count: 2 }], boss: { id: boss, level: level + 2 } });
  } else {
    const n = s <= 2 && ch.id === 1 ? 2 : 3;
    for (let w = 0; w < n; w++) {
      const enemies = [{ id: mk(s + w), level, count: base + (w === n - 1 ? 1 : 0) }];
      if (w > 0) enemies.push({ id: mk(s + w + 1), level, count: Math.max(1, base - 2) });
      if (w === n - 1 && (s >= 3 || ch.id > 1)) enemies.push({ id: E[(s + w) % E.length], level: level + 1, count: 1, elite: true });
      waves.push({ enemies });
    }
  }
  return waves;
}

function buildChapter(ch) {
  const [a, b] = ch.levels;
  const stages = [];
  for (let s = 1; s <= 8; s++) {
    const level = Math.round(a + (b - a) * (s - 1) / 7);
    const bossId = ch.bosses[s] || null;
    const waves = stageWaves(ch, s, level);
    const hero = ch.shards[s - 1];
    const prem = isPremium(hero);
    const par = bossId ? 150 : 40 + waves.length * 20;
    stages.push({
      id: `${ch.id}-${s}`, ch: ch.id, idx: s, name: ch.names[s - 1],
      boss: bossId, arena: ch.arenas[s] || ch.arena, level, energy: bossId ? 8 : 6,
      waves, par,
      firstClear: { crystals: bossId ? (s === 8 ? 60 + ch.id * 15 : 40 + ch.id * 10) : 15 + ch.id * 5 },
      drops: {
        gold: Math.round((300 + level * 40) * (bossId ? 1.6 : 1)),
        xp: 40 + level * 12,
        items: Object.assign({ bio_cip: 1 + Math.floor(level / 12) + (bossId ? 1 : 0) },
          bossId && ch.id >= 3 ? { kristal_toz: 2 + ch.id } : {},
          s === 8 && ch.id >= 2 ? { tier_cekirdek: 1 } : {}),
        shard: { hero, min: 1, max: prem ? 1 : (bossId ? 2 : 1), chance: prem ? 0.35 : (bossId ? 0.45 : 0.5) },
      },
      starText: ['Aşamayı kazan', 'Hiçbir kahraman düşmeden kazan', `${par} saniye içinde kazan`],
      dialogue: ch.dlg[s] || null,
    });
  }
  return stages;
}

export const CHAPTERS = CH_DEFS.map(ch => ({
  id: ch.id, name: ch.name, sub: ch.sub, desc: ch.desc, arena: ch.arena, levels: ch.levels,
  intro: ch.intro, outro: ch.outro, stages: buildChapter(ch),
}));
export const STAGES = CHAPTERS.flatMap(c => c.stages);
export const STAGE = Object.fromEntries(STAGES.map(s => [s.id, s]));
export function nextStageId(id) { const i = STAGES.findIndex(s => s.id === id); return i >= 0 && i < STAGES.length - 1 ? STAGES[i + 1].id : null; }
export function prevStageId(id) { const i = STAGES.findIndex(s => s.id === id); return i > 0 ? STAGES[i - 1].id : null; }

/** Stars for a won battle according to the displayed conditions. */
export function computeStars(stage, result) {
  if (!result || !result.win) return 0;
  let st = 1;
  const hp = result.heroHpLeft;
  if (Array.isArray(hp) ? hp.length > 0 && hp.every(v => v > 0) : (result.stars || 0) >= 2) st++;
  if (typeof result.time === 'number' ? result.time <= stage.par : (result.stars || 0) >= 3) st++;
  return st;
}

// ------------------------------------------------------------------ world boss (weekday rotation, 0 = Pazar)
export const DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const DAY_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Prş', 'Cum', 'Cmt'];
export const WORLD_BOSSES = [
  { day: 0, boss: 'b_hiclik_yildizi', arena: 'hiclik', hero: 'aeon', title: 'Boşluğun Kalbi Atıyor', desc: 'Hiçlik Yıldızı\'nın kalıntısı yeniden toplanıyor. Haftanın en zor bossu.' },
  { day: 1, boss: 'b_mekanik_ejder', arena: 'sehir', hero: 'yildizk', title: 'Gökdelenlerin Üstünde', desc: 'Mekanik Ejder şehrin enerji hatlarını yeniden emiyor.' },
  { day: 2, boss: 'b_bocek_kralice', arena: 'orman', hero: 'kraliceh', title: 'Kovan Göçü', desc: 'Böcek Kraliçe yeni bir kovan kurmak için kristal ormanına döndü.' },
  { day: 3, boss: 'b_kristal_dev', arena: 'buzul', hero: 'nebra', title: 'Buzul Yürüyüşü', desc: 'Kristal Dev buzulları ezerek ilerliyor.' },
  { day: 4, boss: 'b_lav_titan', arena: 'volkan', hero: 'zerath', title: 'Kızıl Uyanış', desc: 'Lav Titanı volkanın derinliklerinden yeniden yükseldi.' },
  { day: 5, boss: 'b_zaman_bekcisi', arena: 'zaman', hero: 'valtor', title: 'Durmuş Saniyeler', desc: 'Zaman Bekçisi tapınağın saatini geri sarıyor.' },
  { day: 6, boss: 'b_golge_lordu', arena: 'uzay', hero: 'omnar', title: 'Yıldızlar Arası Gölge', desc: 'Gölge Lordu yörünge istasyonunu karanlığa gömüyor.' },
];
export const WORLD_BOSS_TRIES = 3;
export const WORLD_BOSS_TIME = 90;
/** Boss level follows story progress (highest cleared stage level + 3). */
export function worldBossLevel(cleared = {}) {
  let top = 1;
  for (const s of STAGES) if ((cleared[s.id] || 0) > 0) top = Math.max(top, s.level);
  return Math.min(80, Math.max(5, top + 3));
}
const TIER_DEF = [
  { name: 'Katılım', dmg: 0, gold: 1000, crystals: 0, bio: 2, shards: 0 },
  { name: 'Bronz Darbe', dmg: 2500, gold: 2500, crystals: 10, bio: 4, shards: 0 },
  { name: 'Gümüş Darbe', dmg: 7000, gold: 4000, crystals: 20, bio: 6, shards: 1 },
  { name: 'Altın Darbe', dmg: 16000, gold: 6000, crystals: 35, bio: 8, shards: 2 },
  { name: 'Platin Darbe', dmg: 32000, gold: 9000, crystals: 50, bio: 10, shards: 3 },
  { name: 'Efsane Darbe', dmg: 60000, gold: 13000, crystals: 75, bio: 14, shards: 4 },
  { name: 'Kozmik Darbe', dmg: 100000, gold: 18000, crystals: 110, bio: 18, shards: 6 },
];
export function worldBossTiers(level, hero) {
  const sc = 1 + 0.09 * (level - 1);
  return TIER_DEF.map((t, i) => {
    const rewards = { gold: Math.round(t.gold * (1 + level / 40)), items: { bio_cip: t.bio } };
    if (t.crystals) rewards.crystals = t.crystals;
    if (t.shards && hero) rewards.shards = { [hero]: t.shards };
    if (i >= 4) rewards.items.tier_cekirdek = i - 3;
    return { tier: i, name: t.name, dmg: Math.round(t.dmg * sc), rewards };
  });
}
export function worldBossTierFor(tiers, dmg) { let r = tiers[0]; for (const t of tiers) if (dmg >= t.dmg) r = t; return r; }

// ------------------------------------------------------------------ Sonsuz Kule
const TOWER_POOLS = [
  ['m_robot', 'm_drone'], ['m_kristal', 'm_bocek'], ['m_lav', 'm_golge'], ['m_nisanci', 'm_robot', 'm_drone'],
  ['m_zaman', 'm_golge'], ['m_bocek', 'm_kristal', 'm_lav'], ['m_golge', 'm_zaman', 'm_nisanci'], ['m_drone', 'm_lav', 'm_kristal'],
];
export const TOWER_HEROES = ['granit', 'volkar', 'bozkurt', 'kokbek', 'sirius', 'nova', 'vektor99', 'samuray', 'kaosbaz', 'titanx'];
export const TOWER_PREMIUM = ['omnar', 'aeon', 'yildizk', 'nebra'];
export const TOWER_ENERGY = 5;
export function towerFloor(floor) {
  floor = Math.max(1, Math.floor(floor));
  const level = Math.max(1, Math.round(floor * 1.2));
  const pool = TOWER_POOLS[Math.floor((floor - 1) / 10) % TOWER_POOLS.length];
  const boss = floor % 10 === 0 ? BOSS_IDS[(floor / 10 - 1) % BOSS_IDS.length] : null;
  const nWaves = boss ? 2 : 1 + ((floor - 1) % 3); // 1,2,3,1,2,3...
  const count = 3 + Math.min(4, Math.floor(floor / 8));
  const waves = [];
  for (let w = 0; w < nWaves; w++) {
    const enemies = [{ id: pool[(floor + w) % pool.length], level, count }];
    if (floor >= 4 && w === nWaves - 1) enemies.push({ id: ELITE_IDS[(floor + w) % ELITE_IDS.length], level: level + 1, count: floor >= 30 ? 2 : 1, elite: true });
    waves.push({ enemies });
  }
  if (boss) waves.push({ enemies: [{ id: pool[0], level, count: 2 }], boss: { id: boss, level: level + 2 } });
  const rewards = { gold: 150 + floor * 25, items: { bio_cip: 1 + Math.floor(floor / 15) } };
  let milestone = null;
  if (floor % 5 === 0) {
    milestone = { crystals: 30 + floor * 2, gold: 1000 + floor * 100, items: { kristal_toz: 3 + Math.floor(floor / 5) }, shards: {} };
    if (floor % 10 === 0) milestone.items.tier_cekirdek = 1 + Math.floor(floor / 50);
    if (floor % 25 === 0) milestone.shards[TOWER_PREMIUM[(floor / 25 - 1) % TOWER_PREMIUM.length]] = 5;
    else milestone.shards[TOWER_HEROES[(floor / 5 - 1) % TOWER_HEROES.length]] = 3 + Math.floor(floor / 20);
  }
  return { floor, level, waves, boss, arena: 'kule', energy: TOWER_ENERGY, rewards, milestone, timeLimit: boss ? 180 : 120 };
}

// ------------------------------------------------------------------ Arena
export const LEAGUES = [
  { id: 'bronz', name: 'Bronz', min: 0, color: '#c98a52', daily: { gold: 2000, crystals: 10 } },
  { id: 'gumus', name: 'Gümüş', min: 1200, color: '#cbd5e1', daily: { gold: 4000, crystals: 20 } },
  { id: 'altin', name: 'Altın', min: 1500, color: '#ffc94a', daily: { gold: 7000, crystals: 35 } },
  { id: 'platin', name: 'Platin', min: 1800, color: '#5eead4', daily: { gold: 10000, crystals: 50, items: { tier_cekirdek: 1 } } },
  { id: 'efsane', name: 'Efsane', min: 2200, color: '#e879f9', daily: { gold: 15000, crystals: 80, items: { tier_cekirdek: 2 } } },
];
export function leagueOf(rating) { let r = LEAGUES[0]; for (const l of LEAGUES) if (rating >= l.min) r = l; return r; }
export const ARENA_TICKETS_MAX = 5;
export const ARENA_TICKET_MS = 60 * 60 * 1000; // +1 bilet / saat
const RIVAL_TITLES = ['Komutan', 'Yüzbaşı', 'Kaptan', 'Lord', 'Leydi', 'Usta', 'General', 'Ajan', 'Şampiyon', 'Bekçi'];
const RIVAL_NAMES = ['Ateşkalp', 'Demirpençe', 'Yıldızkıran', 'Gecegöz', 'Fırtınasoy', 'Buzyürek', 'Kızılkanat', 'Taşyumruk', 'Şimşekdiş', 'Gölgeadım', 'Altınkalkan', 'Kuzgunkılıç', 'Sisbaşı', 'Volkanyürek'];
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/**
 * 3 AI rival teams. opts: { level (player avg hero level), stars (avg), rating, powerOf?(heroId, level, stars) }
 * Returns [{ name, diff:'Kolay'|'Dengeli'|'Zor', rating, heroes:[{heroId, level, stars}], power, gain, loss }]
 */
export function genRivals(seed, opts = {}) {
  const r = rng(seed);
  const lvl = Math.max(1, Math.round(opts.level || 1)), stars = Math.max(1, Math.round(opts.stars || 1));
  const rating = opts.rating || 1000;
  const premiumOk = rating >= 1800;
  const pool = ROSTER.filter(h => premiumOk || h.shardCost < 85).map(h => h.id);
  const diffs = [{ name: 'Kolay', dl: -3, ds: 0, gain: 18, rate: -60 }, { name: 'Dengeli', dl: 0, ds: 0, gain: 25, rate: 0 }, { name: 'Zor', dl: 4, ds: 1, gain: 34, rate: 70 }];
  const usedNames = new Set();
  return diffs.map(d => {
    const ids = [];
    while (ids.length < 3) { const id = pool[Math.floor(r() * pool.length)]; if (!ids.includes(id)) ids.push(id); }
    let name;
    do { name = RIVAL_TITLES[Math.floor(r() * RIVAL_TITLES.length)] + ' ' + RIVAL_NAMES[Math.floor(r() * RIVAL_NAMES.length)]; } while (usedNames.has(name));
    usedNames.add(name);
    const heroes = ids.map(heroId => ({ heroId, level: Math.max(1, Math.min(80, lvl + d.dl + Math.floor(r() * 3) - 1)), stars: Math.max(1, Math.min(6, stars + d.ds)) }));
    const pw = (h) => opts.powerOf ? opts.powerOf(h.heroId, h.level, h.stars) : Math.round(1000 * (1 + 0.08 * (h.level - 1)) * (1 + 0.15 * (h.stars - 1)));
    const power = heroes.reduce((a, h) => a + (pw(h) || 0), 0);
    return { name, diff: d.name, rating: Math.max(800, rating + d.rate + Math.floor(r() * 40) - 20), heroes, power, gain: d.gain, loss: 12 };
  });
}

// ------------------------------------------------------------------ Çoklu Evren Savaşları (rifts)
export const RIFT_RUNS = 2;   // per rift per day
export const RIFT_ENERGY = 10;
export const RIFTS = [
  {
    id: 'hiz', name: 'Hızlanmış Zaman Hattı', tag: 'Düşman 2x Hız', color: '#38e1ff', arena: 'zaman', req: '2-4', level: 18,
    desc: 'Bu evrende saniyeler çabuk akıyor. Düşmanlar iki kat hızlı koşar ve saldırır.',
    modifiers: { enemySpd: 2, enemyAtkSpd: 1.6 }, hero: 'samuray', shards: [2, 3],
    waves: (lv) => [{ enemies: [{ id: 'm_zaman', level: lv, count: 5 }] }, { enemies: [{ id: 'm_drone', level: lv, count: 4 }, { id: 'e_komutan', level: lv + 1, count: 1, elite: true }] }, { enemies: [{ id: 'm_zaman', level: lv, count: 4 }, { id: 'm_golge', level: lv, count: 3 }] }],
  },
  {
    id: 'enerji', name: 'Saf Enerji Boyutu', tag: 'Sadece Enerji Hasarı', color: '#a78bfa', arena: 'hiclik', req: '3-4', level: 28,
    desc: 'Fiziksel saldırılar bu boyutta etkisiz. Takımına sadece enerji saldırılı kahramanlar alabilirsin.',
    modifiers: { onlyAttackType: 'enerji' }, restrict: { attackType: 'enerji' }, hero: 'nebra', shards: [1, 2],
    waves: (lv) => [{ enemies: [{ id: 'm_kristal', level: lv, count: 5 }] }, { enemies: [{ id: 'm_golge', level: lv, count: 4 }, { id: 'e_buyucu', level: lv + 1, count: 1, elite: true }] }, { enemies: [{ id: 'm_kristal', level: lv, count: 3 }, { id: 'e_buyucu', level: lv + 1, count: 2, elite: true }] }],
  },
  {
    id: 'bossrush', name: 'Boss Akını', tag: 'Boss Rush', color: '#ff4d5e', arena: 'arena', req: '3-8', level: 34,
    desc: 'Üç boss art arda saldırır. Aralarda nefes alacak zaman yok.',
    modifiers: { enemyHp: 0.7 }, hero: 'zerath', shards: [1, 2],
    waves: (lv) => [{ enemies: [], boss: { id: 'b_mekanik_ejder', level: lv } }, { enemies: [], boss: { id: 'b_bocek_kralice', level: lv + 1 } }, { enemies: [], boss: { id: 'b_lav_titan', level: lv + 2 } }],
  },
  {
    id: 'zaman', name: 'Çöken Saat', tag: '60 sn Süre Sınırı', color: '#ffc94a', arena: 'zaman', req: '4-4', level: 40,
    desc: 'Zaman çöküyor. 60 saniye içinde bütün düşmanları yen ya da evrenle birlikte yok ol.',
    timeLimit: 60, modifiers: {}, hero: 'valtor', shards: [1, 2],
    waves: (lv) => [{ enemies: [{ id: 'm_zaman', level: lv, count: 6 }] }, { enemies: [{ id: 'm_zaman', level: lv, count: 4 }, { id: 'e_golge_sovalye', level: lv + 1, count: 1, elite: true }] }],
  },
  {
    id: 'dev', name: 'Devler Evreni', tag: 'Düşman 2x Can', color: '#3ee08f', arena: 'orman', req: '4-8', level: 46,
    desc: 'Her şey dev boyutta. Düşmanlar az ama iki kat dayanıklı ve sert vuruyor.',
    modifiers: { enemyHp: 2, enemyAtk: 1.2, enemyScale: 1.3 }, hero: 'omnar', shards: [1, 2],
    waves: (lv) => [{ enemies: [{ id: 'e_dev_robot', level: lv, count: 2, elite: true }] }, { enemies: [{ id: 'm_kristal', level: lv, count: 3 }, { id: 'e_dev_robot', level: lv, count: 1, elite: true }] }, { enemies: [], boss: { id: 'b_kristal_dev', level: lv + 2 } }],
  },
  {
    id: 'ters', name: 'Ters Evren', tag: 'Kahraman Canı %60', color: '#64748b', arena: 'ussu', req: '5-4', level: 52,
    desc: 'Konsey\'in kazandığı bir evren. Kahramanların burada zayıf: canları %60 ile başlar.',
    modifiers: { heroHp: 0.6, enemyAtk: 1.1 }, hero: 'kraliceh', shards: [1, 2],
    waves: (lv) => [{ enemies: [{ id: 'm_robot', level: lv, count: 5 }, { id: 'm_nisanci', level: lv, count: 2 }] }, { enemies: [{ id: 'm_golge', level: lv, count: 4 }, { id: 'e_komutan', level: lv + 1, count: 2, elite: true }] }, { enemies: [{ id: 'm_robot', level: lv, count: 2 }], boss: { id: 'b_robot_imparator', level: lv + 2 } }],
  },
  {
    id: 'tek', name: 'Yalnız Yıldız', tag: 'Tek Kahraman', color: '#e879f9', arena: 'uzay', req: '5-8', level: 58,
    desc: 'Bu yarıktan yalnızca bir kahraman geçebilir. Takım değişimi yok, yedek yok.',
    modifiers: {}, maxTeam: 1, hero: 'yildizk', shards: [1, 2],
    waves: (lv) => [{ enemies: [{ id: 'm_bocek', level: lv, count: 4 }] }, { enemies: [{ id: 'm_drone', level: lv, count: 3 }, { id: 'e_golge_sovalye', level: lv + 1, count: 1, elite: true }] }, { enemies: [], boss: { id: 'b_golge_lordu', level: lv + 1 } }],
  },
  {
    id: 'sifir', name: 'Sıfır Noktası', tag: 'Hepsi Bir Arada', color: '#ffffff', arena: 'hiclik', req: '6-8', level: 70,
    desc: 'Bütün evrenlerin kesiştiği nokta: düşmanlar daha hızlı, daha güçlü ve süre sınırlı. En büyük ödül burada.',
    timeLimit: 120, modifiers: { enemyHp: 1.5, enemyAtk: 1.5, enemySpd: 1.4 }, hero: 'aeon', shards: [1, 2],
    waves: (lv) => [{ enemies: [{ id: 'm_golge', level: lv, count: 4 }, { id: 'm_zaman', level: lv, count: 3 }] }, { enemies: [{ id: 'e_buyucu', level: lv + 1, count: 2, elite: true }, { id: 'm_lav', level: lv, count: 3 }] }, { enemies: [{ id: 'm_golge', level: lv, count: 2 }], boss: { id: 'b_hiclik_yildizi', level: lv + 3 } }],
  },
];
export const RIFT = Object.fromEntries(RIFTS.map(r => [r.id, r]));
export function riftRewards(rift) {
  return { gold: 2000 + rift.level * 80, items: { kristal_toz: 3 + Math.floor(rift.level / 10), bio_cip: 2 + Math.floor(rift.level / 15) } };
}
export function riftFirstClear(rift) { return { crystals: 60 + rift.level * 2, shards: { [rift.hero]: 5 } }; }

// ------------------------------------------------------------------ Günlük Operasyonlar
export const DAILY_RUNS = 3;
export const DAILY_ENERGY = 6;
export const DAILY_DIFFS = [
  { name: 'Kolay', level: 8, mult: 1, req: null },
  { name: 'Normal', level: 28, mult: 2.2, req: '2-8' },
  { name: 'Zor', level: 52, mult: 4, req: '4-8' },
];
export const DAILY_OPS = [
  { id: 'altin', name: 'Altın Koşusu', desc: 'Konsey hazine konvoyunu bas, altınları kap.', days: [1, 3, 5, 0], arena: 'sehir', color: '#ffc94a',
    pool: ['m_robot', 'm_drone', 'm_nisanci'], reward: (m) => ({ gold: Math.round(6000 * m) }) },
  { id: 'biyo', name: 'Biyo-Çip Koşusu', desc: 'Gizli laboratuvardan geliştirme çiplerini kurtar.', days: [1, 2, 4, 6, 0], arena: 'ussu', color: '#22d3ee',
    pool: ['m_robot', 'm_kristal', 'm_drone'], reward: (m) => ({ items: { bio_cip: Math.round(6 * m) }, gold: Math.round(800 * m) }) },
  { id: 'kitap', name: 'Beceri Kitabı Koşusu', desc: 'Zaman tapınağının arşivinden kadim teknik kitaplarını topla.', days: [2, 4, 6, 0], arena: 'zaman', color: '#60a5fa',
    pool: ['m_zaman', 'm_golge'], reward: (m) => ({ items: { beceri_kitabi: Math.round(2 * m) }, gold: Math.round(800 * m) }) },
  { id: 'parca', name: 'Parça Koşusu', desc: 'Seçtiğin kahramanın yankısını yakala, parçalarını topla.', days: [3, 5, 6, 0], arena: 'orman', color: '#a78bfa', picks: true,
    pool: ['m_bocek', 'm_kristal', 'm_lav'], reward: (m, hero) => (hero ? { shards: { [hero]: Math.round(2 * m) }, gold: Math.round(600 * m) } : { gold: Math.round(600 * m) }) },
];
export const DAILY_OP = Object.fromEntries(DAILY_OPS.map(o => [o.id, o]));
export function dailyOpConfig(op, diffIdx = 0) {
  const d = DAILY_DIFFS[diffIdx] || DAILY_DIFFS[0];
  const lv = d.level, P = op.pool;
  const waves = [
    { enemies: [{ id: P[0], level: lv, count: 4 }] },
    { enemies: [{ id: P[1 % P.length], level: lv, count: 4 }, { id: P[2 % P.length], level: lv, count: 2 }] },
    { enemies: [{ id: P[0], level: lv, count: 3 }, { id: ELITE_IDS[diffIdx + 1], level: lv + 1, count: 1 + diffIdx, elite: true }] },
  ];
  return { level: lv, mult: d.mult, waves, arena: op.arena };
}
const PICK_POOL = ROSTER.filter(h => h.shardCost < 85).map(h => h.id);
/** 4 heroes offered by today's shard run (deterministic per day key). */
export function dailyShardPicks(day = '') {
  let h = 2166136261; for (let i = 0; i < day.length; i++) { h ^= day.charCodeAt(i); h = Math.imul(h, 16777619); }
  const r = rng(h >>> 0); const out = [];
  while (out.length < 4) { const id = PICK_POOL[Math.floor(r() * PICK_POOL.length)]; if (!out.includes(id)) out.push(id); }
  return out;
}

// ------------------------------------------------------------------ where each hero can be farmed
export function farmSources() {
  const out = {}; const add = (id, t) => { (out[id] ||= []).push(t); };
  for (const s of STAGES) add(s.drops.shard.hero, `Hikâye ${s.id}`);
  for (const r of RIFTS) add(r.hero, `Çoklu Evren: ${r.name}`);
  for (const w of WORLD_BOSSES) add(w.hero, `Dünya Bossu (${DAY_NAMES[w.day]})`);
  TOWER_HEROES.forEach(id => add(id, 'Sonsuz Kule (5 katta bir)'));
  TOWER_PREMIUM.forEach(id => add(id, 'Sonsuz Kule (25 katta bir)'));
  PICK_POOL.forEach(id => add(id, 'Günlük Operasyon: Parça Koşusu'));
  return out;
}
