// src/explore/quests.js — Keşif yan görevleri (owner: quests). Pure data + pure logic, Node-safe, no imports.
//
// Quest = { id, map, name, giver, intro:[string], steps:[Step], rewards:Rewards, outro:[string],
//           chain?: nextQuestId, hidden?: true, reveal?: Reveal }
// Step  = { type:'go'|'collect'|'defeat'|'talk'|'escort'|'photo', target, count, text }
//   targets: 'any_chest' | 'any_secret' | 'any_lore' | 'portal' | 'npc' (any NPC except the giver) |
//            'npc:<idPrefix>' | 'giver' (the NPC that gave the quest) | 'any' | exact POI id | '<prefix>*'
// Rewards = progression.grant() shape: { gold?, crystals?, items?:{itemId:n}, shards?:{heroId:n} }
// Reveal  = { done: qid|[qid] } | { secrets:n } | { chests:n } | { doneOnMap:{map, n} } (all keys must hold)
//
// Quest state (store it in getS().explore.quests or wherever the engine likes; it is plain JSON):
//   { active:{ [qid]:{ step, count, npc, map } }, done:{ [qid]:true }, npc:{ [npcId]:qid },
//     stats:{ chests, secrets, defeats, talks, visits, photos }, justCompleted:[qid], justAdvanced:[qid] }
//
// Events for questProgress(state, ev): ev = { type, target, map, poiType?, questId?, npc? }
//   type: 'go'|'visit'|'reach'|'read'|'lore'|'collect'|'chest'|'secret'|'defeat'|'battle'|'win'|'talk'|'npc'|
//         'escort'|'photo' — plus control events 'accept' (target: qid, npc) and 'abandon' (target: qid).
//   'go', 'photo' and 'escort' steps are satisfied by ANY event at a matching target (being there counts), so
//   they stay completable even if the engine never emits 'photo'/'escort' itself.
//   POI kind comes from ev.poiType, else is guessed from the target id (chest/sandik, secret/gizli, portal/kapi,
//   lore/tablet/yazit, npc).

export const QUEST_MAPS = ['metropol', 'yikik', 'istasyon', 'gemi_ic', 'gezegen_x', 'tapinak_k', 'kozmik_b'];

export const MAP_NAMES = {
  metropol: 'Neon Metropol', yikik: 'Yıkık Şehir', istasyon: 'Yörünge İstasyonu', gemi_ic: 'Gemi İçi',
  gezegen_x: 'Gezegen X', tapinak_k: 'Antik Tapınak', kozmik_b: 'Kozmik Bölge',
};

const S = (type, target, count, text) => ({ type, target, count: count || 1, text });
const Q = (id, map, name, giver, intro, steps, rewards, outro, extra = {}) =>
  ({ id, map, name, giver, intro, steps, rewards, outro, ...extra });

// ---------------------------------------------------------------- metropol (qa_1..qa_8)
const A = [
  Q('qa_1', 'metropol', 'Kayıp Teslimat', 'Kurye Selin',
    ['Ah, tam zamanında geldin! Uçan kurye dronum bir hava akımına kapıldı, paketler her yere saçıldı.',
     'Sokaklardaki sandıkların içine düşmüş olmalılar. Bulup açarsan paketlerim kurtulur.'],
    [S('collect', 'any_chest', 2, 'Şehirdeki 2 sandığı aç'),
     S('talk', 'giver', 1, 'Paketleri Kurye Selin\'e geri götür')],
    { gold: 1200, items: { bio_cip: 3 } },
    ['Hepsi sağlam! Müşterilerim seni hiç duymayacak ama ben unutmayacağım.', 'Bu bahşiş senin, kahraman.']),

  Q('qa_2', 'metropol', 'Çatı Katı Sinyali', 'Teknisyen Baran',
    ['Şehrin yayın antenlerinden biri gece yarısı tuhaf bir sinyal yayıyor.',
     'Biri oraya bir şey saklamış. Gözden uzak köşelere bak, gizli bir verici bulacaksın.'],
    [S('go', 'any_secret', 1, 'Gizli sinyalin kaynağına git'),
     S('collect', 'any_secret', 1, 'Gizli vericiyi topla'),
     S('talk', 'giver', 1, 'Vericiyi Teknisyen Baran\'a teslim et')],
    { gold: 1500, crystals: 30, items: { kristal_toz: 2 } },
    ['Bu bir Konsey dinleme cihazı! Şehri dinliyorlarmış.', 'Kodlarını çözünce sana haber vereceğim.']),

  Q('qa_3', 'metropol', 'Esnafın Derdi', 'Hüsnü Usta',
    ['Kırk yıldır bu sokakta dönerci dükkanım var, böyle bela görmedim.',
     'Bir boyut kapısından çıkan yaratıklar her gece tezgahımı dağıtıyor. Kapının öbür yanındakileri temizler misin?'],
    [S('defeat', 'portal', 1, 'Bir portaldaki düşmanları yen'),
     S('talk', 'giver', 1, 'Hüsnü Usta\'ya müjdeyi ver')],
    { gold: 1800, items: { enerji_icecegi: 2 }, shards: { demirgul: 6 } },
    ['Eline sağlık evladım! Bundan sonra döner benden, ömür boyu.']),

  Q('qa_4', 'metropol', 'Turist Rehberi', 'Gezgin Mira',
    ['Merhaba! Bu şehre ilk kez geldim ve ünlü yazıtların fotoğrafını çekmek istiyorum.',
     'Ama haritam bozuk. Benim için iki tarihi yazıtı bulup kaydeder misin?'],
    [S('photo', 'any_lore', 2, 'İki tarihi yazıtın fotoğrafını çek'),
     S('talk', 'giver', 1, 'Fotoğrafları Gezgin Mira\'ya göster')],
    { gold: 1000, crystals: 20, items: { beceri_kitabi: 1 } },
    ['Muhteşem kareler! Albümümün kapağı sen olacaksın.']),

  Q('qa_5', 'metropol', 'Metro Hattındaki Gölge', 'Bekçi Nuri',
    ['Gece vardiyasında metro hattının sonunda parlayan bir kapı gördüm.',
     'İçinden homurtular geliyor. Bir göz at, gerekirse içindekileri sustur.'],
    [S('go', 'portal', 1, 'Parlayan kapıya git'),
     S('defeat', 'portal', 1, 'Kapıdaki tehdidi yen'),
     S('collect', 'any_chest', 1, 'Düşmanların bıraktığı sandığı bul')],
    { gold: 2200, items: { tier_cekirdek: 1 }, shards: { gece: 6 } },
    ['Hat yeniden güvenli. Sabah yolcuları sana bir teşekkür borçlu.']),

  Q('qa_6', 'metropol', 'Kayıp Sinyal I: Yankı', 'Radyocu Deniz',
    ['Korsan radyomda üç gecedir aynı fısıltı çıkıyor: "Yardım edin… kule…"',
     'Şehrin bir yerinde bu yayını yapan bir kayıt cihazı olmalı. Önce onu bul.'],
    [S('collect', 'any_secret', 1, 'Fısıltının kaydını içeren gizli cihazı bul'),
     S('talk', 'npc', 1, 'Fısıltıyı duyan başka birini bul ve konuş'),
     S('talk', 'giver', 1, 'Radyocu Deniz\'e haber ver')],
    { gold: 1600, crystals: 25 },
    ['Ses, şehrin altındaki eski bir rölelerden geliyor… Bu daha bitmedi.'],
    { chain: 'qa_7' }),

  Q('qa_7', 'metropol', 'Kayıp Sinyal II: Frekans', 'Radyocu Deniz',
    ['Kaydı temizledim. Sesin sahibi bir boyut kapısının içinde sıkışmış bir mühendis!',
     'Frekansı sabitlemek için iki sinyal parçası lazım, ama kapının bekçileri de var.'],
    [S('collect', 'any_secret', 2, 'İki sinyal parçasını topla'),
     S('defeat', 'portal', 1, 'Frekansı bozan bekçileri yen')],
    { gold: 2400, crystals: 40, items: { kristal_toz: 3 } },
    ['Frekans sabit! Şimdi onu oradan çıkarmanın zamanı.'],
    { chain: 'qa_8', hidden: true, reveal: { done: 'qa_6' } }),

  Q('qa_8', 'metropol', 'Kayıp Sinyal III: Kaynak', 'Radyocu Deniz',
    ['Mühendis İpek hâlâ kapının öbür tarafında. Onu kapıya kadar korumalı, peşindekileri durdurmalısın.'],
    [S('escort', 'portal', 1, 'Mühendis İpek\'in sinyalini kapıya kadar takip et'),
     S('defeat', 'portal', 2, 'Kapıdan taşan düşmanları iki kez püskürt'),
     S('talk', 'giver', 1, 'Radyocu Deniz\'in yanına dön')],
    { gold: 4000, crystals: 80, items: { sandik_kahraman: 1 }, shards: { kivilcim: 10, g0101: 15 } },
    ['İpek kurtuldu ve Konsey\'in röle ağının haritasını getirdi.', 'Radyom artık sadece müzik çalacak. Sağ ol, kahraman!'],
    { hidden: true, reveal: { done: 'qa_7' } }),
];

// ---------------------------------------------------------------- yikik (qa_9..qa_16)
const B = [
  Q('qa_9', 'yikik', 'Enkaz Altındaki Umut', 'Kurtarıcı Ece',
    ['Yıkımdan sonra yardım konvoyu buraya ikmal sandıkları attı, ama çoğu enkazın arasına düştü.',
     'Sandıkları bulup hayatta kalanları güvenli kapıya ulaştırmamız lazım.'],
    [S('collect', 'any_chest', 2, 'Enkazdaki 2 ikmal sandığını aç'),
     S('escort', 'portal', 1, 'Hayatta kalanları güvenli kapıya götür')],
    { gold: 1500, items: { bio_cip: 4, enerji_icecegi: 1 } },
    ['Çocuklar sıcak yemek yiyecek bu gece. Bunu sana borçluyuz.']),

  Q('qa_10', 'yikik', 'Son Temiz Su', 'Yaşlı Kadir',
    ['Kuyumuz kurudu evlat. Ama dedemden duydum, bu şehrin altında gizli bir su vanası varmış.',
     'Vanayı bul; ama dikkat et, o bölgeyi yaratıklar tutuyor.'],
    [S('collect', 'any_secret', 1, 'Gizli su vanasını bul'),
     S('defeat', 'portal', 1, 'Su yolunu tutan yaratıkları yen'),
     S('talk', 'giver', 1, 'Yaşlı Kadir\'e suyun aktığını söyle')],
    { gold: 1700, crystals: 30, shards: { akis: 6 } },
    ['Su sesi… Yıllardır bu kadar güzel bir ses duymamıştım.']),

  Q('qa_11', 'yikik', 'Hatıra Defteri', 'Fotoğrafçı Lale',
    ['Bu şehir bir zamanlar çok güzeldi. Duvarlardaki yazıtlar onun hikâyesini anlatıyor.',
     'Kaybolmadan önce üçünü kaydet ki gelecek nesiller unutmasın.'],
    [S('photo', 'any_lore', 3, 'Üç eski yazıtı fotoğrafla'),
     S('talk', 'giver', 1, 'Kareleri Fotoğrafçı Lale\'ye ver')],
    { gold: 1300, crystals: 35, items: { beceri_kitabi: 2 } },
    ['Bu kareleri sergide "Yeniden Doğuş" adıyla göstereceğim.']),

  Q('qa_12', 'yikik', 'Yağmacılar', 'Muhafız Tamer',
    ['Kaos sürüsü yağmacıları, hayatta kalanların erzakını çalıyor.',
     'Kapılarından iki baskın düzenledik ama yetmedi. Senin gücün lazım.'],
    [S('defeat', 'portal', 2, 'Yağmacı kapılarını iki kez temizle'),
     S('collect', 'any_chest', 1, 'Çalınan erzak sandığını geri al')],
    { gold: 2600, items: { tier_cekirdek: 1, altin_kesesi: 1 }, shards: { nisanci: 8 } },
    ['Erzak geri geldi, nöbet sırası artık bizde. Rahat uyu.']),

  Q('qa_13', 'yikik', 'Yıkımın Sırrı', 'Gizemli Yolcu',
    ['Sırları kokluyorsun, görüyorum. Bu şehri yıkan şey bir deprem değildi.',
     'İki gizli kanıt daha bul, sonra o yazıtı oku. Gerçeği kendin göreceksin.'],
    [S('collect', 'any_secret', 2, 'Yıkıma dair iki gizli kanıt bul'),
     S('go', 'any_lore', 1, 'Kanıtları eski yazıtla karşılaştır'),
     S('talk', 'giver', 1, 'Gizemli Yolcu ile yüzleş')],
    { gold: 3500, crystals: 90, items: { sandik_kozmik: 1 }, shards: { valtor: 5 } },
    ['Evet… Bir zaman çatlağı. Biri geçmişi değiştirmeye çalıştı ve bedelini bu şehir ödedi.', 'Bu bilgiyi iyi sakla.'],
    { hidden: true, reveal: { secrets: 3 } }),

  Q('qa_14', 'yikik', 'Son Yayın I: Stüdyo', 'Spiker Nermin',
    ['Yıkım günü son haberi ben okudum. Stüdyo çökerken arşiv kasetleri kayboldu.',
     'Stüdyonun yerini gösteren yazıtı bul, sonra kasetlerin olduğu sandığı aç.'],
    [S('go', 'any_lore', 1, 'Eski stüdyonun yazıtını bul'),
     S('collect', 'any_chest', 1, 'Arşiv sandığını aç')],
    { gold: 1600, crystals: 25 },
    ['Kasetlerden biri eksik… Ve en önemlisi oydu.'],
    { chain: 'qa_15' }),

  Q('qa_15', 'yikik', 'Son Yayın II: Eksik Kaset', 'Spiker Nermin',
    ['Eksik kasette yıkımdan önceki son dakikalar var. Biri onu saklamış olmalı.',
     'Sakladığı yeri bul, sonra burada yaşayan birine onu tanıyıp tanımadığını sor.'],
    [S('collect', 'any_secret', 1, 'Saklanmış kaseti bul'),
     S('talk', 'npc', 1, 'Hayatta kalan biriyle kaset hakkında konuş')],
    { gold: 2200, crystals: 40, items: { kristal_toz: 2 } },
    ['Kaseti saklayan, yıkımı başlatan çetenin elebaşıymış!'],
    { chain: 'qa_16', hidden: true, reveal: { done: 'qa_14' } }),

  Q('qa_16', 'yikik', 'Son Yayın III: Canlı Yayın', 'Spiker Nermin',
    ['Gerçeği tüm şehre canlı yayında anlatacağım. Ama çete vericiyi kuşattı.',
     'Kapılarını kır ki yayın kesilmesin!'],
    [S('defeat', 'portal', 2, 'Vericiyi kuşatan çeteyi iki kez yen'),
     S('talk', 'giver', 1, 'Spiker Nermin\'e "yayındasın" de')],
    { gold: 4200, crystals: 85, items: { sandik_kahraman: 1 }, shards: { yanki: 10, g0412: 15 } },
    ['"İyi akşamlar Yıkık Şehir. Bu gece size gerçeği anlatacağım…"', 'Teşekkürler. Şehir artık yasını tutup yeniden kurabilir.'],
    { hidden: true, reveal: { done: 'qa_15' } }),
];

// ---------------------------------------------------------------- istasyon (qb_1..qb_8)
const C = [
  Q('qb_1', 'istasyon', 'Oksijen Filtreleri', 'Mühendis Oya',
    ['Alarm duydun mu? B halkasındaki oksijen filtreleri tıkandı.',
     'Yedek filtreler bakım sandıklarında. Üç tane bulursan istasyonu nefes alır hâle getiririz.'],
    [S('collect', 'any_chest', 3, 'Bakım sandıklarından 3 filtre topla'),
     S('talk', 'giver', 1, 'Filtreleri Mühendis Oya\'ya teslim et')],
    { gold: 1800, items: { bio_cip: 4, tier_cekirdek: 1 } },
    ['Hava değerleri normale döndü. Bir dahaki sefere ben sana nefes aldırırım!']),

  Q('qb_2', 'istasyon', 'Kaçak Tamir Robotu', 'Robotçu Kerem',
    ['Tamir robotum T-9 bir yazılım güncellemesinden sonra kontrolden çıktı ve saklandı.',
     'Sinyalini gizli bir bölmede yakaladım. Ama onu ele geçiren virüs başka makineleri de saldırgan yaptı.'],
    [S('go', 'any_secret', 1, 'T-9\'un saklandığı bölmeyi bul'),
     S('defeat', 'portal', 1, 'Virüslü makineleri etkisiz hâle getir'),
     S('talk', 'giver', 1, 'Robotçu Kerem\'e T-9\'u geri getir')],
    { gold: 2000, crystals: 30, shards: { rokko: 7 } },
    ['T-9 bip bip diyor; bu robot dilinde "özür dilerim" demek.']),

  Q('qb_3', 'istasyon', 'Gözlem Kubbesi', 'Astronom Defne',
    ['Teleskobum bozuldu ama bu gece nadir bir yıldız hizalanması var.',
     'İstasyondaki gözlem panellerinden iki kayıt al, bir de enerji kapısının ışımasını çek.'],
    [S('photo', 'any_lore', 2, 'İki gözlem panelinden kayıt al'),
     S('photo', 'portal', 1, 'Enerji kapısının ışımasını fotoğrafla')],
    { gold: 1400, crystals: 40, items: { kristal_toz: 2 } },
    ['Kapının ışıması yıldızlarla aynı ritimde titreşiyor… Bu bir tesadüf olamaz.']),

  Q('qb_4', 'istasyon', 'Kargo Karmaşası', 'Kargo Şefi Murat',
    ['Son mekik yanlış etiketlerle yüklendi, şimdi kimin kolisi kimde belli değil.',
     'İki kargo sandığını aç, sonra istasyondaki birine sahibini sor.'],
    [S('collect', 'any_chest', 2, 'Yanlış etiketli 2 kargo sandığını aç'),
     S('talk', 'npc', 1, 'Kargonun sahibini bulmak için biriyle konuş'),
     S('talk', 'giver', 1, 'Kargo Şefi Murat\'a rapor ver')],
    { gold: 1900, items: { altin_kesesi: 1, enerji_icecegi: 2 } },
    ['Mekik kaptanı bir hafta mutfak nöbeti tutacak, söz veriyorum.']),

  Q('qb_5', 'istasyon', 'Karantina Bölümü', 'Doktor Aslı',
    ['Karantina bölümünde bir boyut sızıntısı oldu. İçeride parazit yaratıklar çoğalıyor.',
     'Kapıya git, sızıntıyı temizle; ardından laboratuvar numunesini kurtar.'],
    [S('go', 'portal', 1, 'Karantina kapısına git'),
     S('defeat', 'portal', 1, 'Parazit yaratıkları temizle'),
     S('collect', 'any_secret', 1, 'Kayıp laboratuvar numunesini kurtar')],
    { gold: 2500, crystals: 35, shards: { isik: 7 } },
    ['Numune sağlam! Bununla bir aşı geliştirebiliriz.']),

  Q('qb_6', 'istasyon', 'Hayalet Mürettebat I: Fısıltılar', 'Vardiya Amiri Cem',
    ['Gece vardiyasındakiler koridorlarda yarı saydam insanlar gördüklerini söylüyor.',
     'Saçmalık diyorum ama… iki kişiyle konuş, ne gördüklerini öğren. Bir de güvenlik kaydını bul.'],
    [S('talk', 'npc', 2, 'Hayalet görenlerden ikisiyle konuş'),
     S('collect', 'any_secret', 1, 'Silinmiş güvenlik kaydını bul')],
    { gold: 1700, crystals: 25 },
    ['Kayıttaki yüzler… On yıl önce kaybolan Kuzey Yıldızı mürettebatı!'],
    { chain: 'qb_7' }),

  Q('qb_7', 'istasyon', 'Hayalet Mürettebat II: Zaman Yankısı', 'Vardiya Amiri Cem',
    ['Bilim ekibi diyor ki bunlar hayalet değil; zamanın içinde sıkışmış insanlar.',
     'İki eski kayıt panelini incele, sonra yankıyı besleyen yaratıkları yen.'],
    [S('go', 'any_lore', 2, 'İki eski kayıt panelini incele'),
     S('defeat', 'portal', 1, 'Zaman yankısını besleyen yaratıkları yen')],
    { gold: 2400, crystals: 45, items: { beceri_kitabi: 2 } },
    ['Yankı güçleniyor. Onları geri getirmenin bir yolu olabilir.'],
    { chain: 'qb_8', hidden: true, reveal: { done: 'qb_6' } }),

  Q('qb_8', 'istasyon', 'Hayalet Mürettebat III: Eve Dönüş', 'Vardiya Amiri Cem',
    ['Kapıyı doğru frekansta açarsak mürettebat geri gelebilir. Ama zaman yaratıkları buna izin vermeyecek.'],
    [S('escort', 'portal', 1, 'Mürettebatın yankısını kapıya taşı'),
     S('defeat', 'portal', 2, 'Zaman yaratıklarını iki dalga boyunca durdur'),
     S('talk', 'giver', 1, 'Vardiya Amiri Cem\'e mürettebatı teslim et')],
    { gold: 4200, crystals: 90, items: { sandik_kozmik: 1 }, shards: { valtor: 4, g0733: 15 } },
    ['Kuzey Yıldızı mürettebatı on yıl sonra ilk kez kahve içiyor.', 'Ailelerine haber verdik. Hepsi sana teşekkür ediyor.'],
    { hidden: true, reveal: { done: 'qb_7' } }),
];

// ---------------------------------------------------------------- gemi_ic (qb_9..qb_16)
const D = [
  Q('qb_9', 'gemi_ic', 'Motor Dairesi', 'Baş Makinist Hakan',
    ['Ana reaktör tekliyor! Yedek parçalar depo sandıklarında kaldı.',
     'Bir de motor bölmesine sızan şu mekanik böcekler var; onları da hallet.'],
    [S('collect', 'any_chest', 2, 'Depo sandıklarından 2 yedek parça topla'),
     S('defeat', 'portal', 1, 'Motor bölmesindeki mekanik böcekleri temizle')],
    { gold: 2000, items: { tier_cekirdek: 1, bio_cip: 3 } },
    ['Reaktör tıkır tıkır! Şu sese bak, müzik gibi.']),

  Q('qb_10', 'gemi_ic', 'Kayıp Kedi Pırtık', 'Aşçı Zeynep',
    ['Gemi kedimiz Pırtık yine havalandırma kanallarına girdi.',
     'Akşam yemeğinden önce bulmazsam mürettebat isyan eder; herkes onu çok sever.'],
    [S('go', 'any_secret', 1, 'Pırtık\'ın miyavlamasını takip et'),
     S('collect', 'any_secret', 1, 'Pırtık\'ı gizli kanaldan çıkar'),
     S('talk', 'giver', 1, 'Pırtık\'ı Aşçı Zeynep\'e götür')],
    { gold: 1200, crystals: 30, items: { enerji_icecegi: 3 } },
    ['Pırtık! Seni tüylü serseri! Kahraman, bu akşam tatlının en büyüğü senin.']),

  Q('qb_11', 'gemi_ic', 'Seyir Kayıtları', 'Seyir Subayı İlkay',
    ['Seyir bilgisayarı çöktü ve rota kayıtlarının yedekleri gemiye dağılmış veri çiplerinde.',
     'İki çipi bul, sonra köprüdeki eski seyir panosuyla karşılaştır.'],
    [S('collect', 'any_secret', 2, 'İki gizli veri çipini bul'),
     S('photo', 'any_lore', 1, 'Seyir panosunun kaydını al')],
    { gold: 1800, crystals: 40, items: { beceri_kitabi: 1, kristal_toz: 2 } },
    ['Rota düzeldi. Bu çipler olmasa bir kara deliğe doğru gidiyorduk!']),

  Q('qb_12', 'gemi_ic', 'Gövde Sızıntısı', 'Güverte Eri Tuna',
    ['Alt güvertede gövde çatladı ve içeri boşluk canlıları sızıyor!',
     'Sızıntının olduğu kapıya git, canlıları durdur, ben de çatlağı kaynaklayayım.'],
    [S('go', 'portal', 1, 'Sızıntı noktasına git'),
     S('defeat', 'portal', 1, 'Boşluk canlılarını püskürt'),
     S('talk', 'giver', 1, 'Güverte Eri Tuna\'ya "tamam" de')],
    { gold: 2300, crystals: 30, shards: { kale: 7 } },
    ['Kaynak tuttu! Gövde yeni gibi… Eh, neredeyse.']),

  Q('qb_13', 'gemi_ic', 'Kaptanın Kasası', 'Emekli Kaptan Rüstem',
    ['Bu gemide üç sefer tamamladığını duydum. Demek güvenilir birisin.',
     'Eski kaptan kasamın şifre parçalarını gemiye dağıttım. Üç sandık ve bir gizli bölme; hepsini bul.'],
    [S('collect', 'any_chest', 3, 'Şifre parçası saklı 3 sandığı aç'),
     S('collect', 'any_secret', 1, 'Gizli bölmedeki son parçayı bul'),
     S('talk', 'giver', 1, 'Kasayı Emekli Kaptan Rüstem ile aç')],
    { gold: 5000, crystals: 70, items: { sandik_ekipman: 1, altin_kesesi: 2 }, shards: { nova: 8 } },
    ['Kasadaki her şey senin. Bir tek şu eski pusula bende kalsın, ilk gemimden kaldı.'],
    { hidden: true, reveal: { doneOnMap: { map: 'gemi_ic', n: 3 } } }),

  Q('qb_14', 'gemi_ic', 'Kaçak Yolcu I: İzler', 'Güvenlik Şefi Arda',
    ['Mutfaktan erzak, revirden ilaç eksiliyor. Gemide kayıtsız biri var.',
     'Mürettebattan birine sor, sonra şüpheli bölmenin yazıtına bak.'],
    [S('talk', 'npc', 1, 'Mürettebattan biriyle konuş'),
     S('go', 'any_lore', 1, 'Şüpheli bölmedeki işaretleri incele')],
    { gold: 1600, crystals: 25 },
    ['İşaretler… bir çocuk çizimi gibi. Kaçak yolcumuz bir çocuk olabilir mi?'],
    { chain: 'qb_15' }),

  Q('qb_15', 'gemi_ic', 'Kaçak Yolcu II: Saklanan', 'Güvenlik Şefi Arda',
    ['Haklıymışsın. Kaçak, Konsey\'den kaçan küçük bir kâşif: Pera.',
     'Saklandığı yeri bul ve onu güvenle kaçış kapısına götür; peşinde avcılar var.'],
    [S('collect', 'any_secret', 1, 'Pera\'nın saklandığı yeri bul'),
     S('escort', 'portal', 1, 'Pera\'yı kaçış kapısına götür')],
    { gold: 2200, crystals: 40, items: { kristal_toz: 3 } },
    ['Pera kapıya ulaştı ama avcılar da arkamızdan geliyor!'],
    { chain: 'qb_16', hidden: true, reveal: { done: 'qb_14' } }),

  Q('qb_16', 'gemi_ic', 'Kaçak Yolcu III: Avcılar', 'Güvenlik Şefi Arda',
    ['Konsey avcıları gemiye çıktı. Pera\'yı vermezsek gemiyi parçalayacaklarını söylüyorlar.',
     'Kimse bizim gemimizde bir çocuğu tehdit edemez. Onları geldikleri yere yolla!'],
    [S('defeat', 'portal', 2, 'Konsey avcılarını iki kez yen'),
     S('talk', 'giver', 1, 'Güvenlik Şefi Arda\'ya haber ver')],
    { gold: 4300, crystals: 90, items: { sandik_kahraman: 1 }, shards: { tilki: 10, g1205: 15 } },
    ['Pera artık mürettebattan. Ona bir rütbe bile verdik: Baş Kedi Bakıcısı.', 'Gemi adına sağ ol.'],
    { hidden: true, reveal: { done: 'qb_15' } }),
];

// ---------------------------------------------------------------- gezegen_x (qc_1..qc_6)
const E = [
  Q('qc_1', 'gezegen_x', 'Kristal Örnekleri', 'Jeolog Alp',
    ['Bu gezegenin kristalleri şarkı söylüyor, inanabiliyor musun? Gerçekten titreşim yayıyorlar!',
     'İki örnek sandığı ve bir de saklı, parlayan kristal bulursan araştırmam tamamlanır.'],
    [S('collect', 'any_chest', 2, 'İki örnek sandığını aç'),
     S('collect', 'any_secret', 1, 'Saklı parlayan kristali bul')],
    { gold: 1800, crystals: 40, items: { kristal_toz: 4 }, shards: { kokbek: 6 } },
    ['Dinle… Hepsi aynı notada titreşiyor. Bu gezegen bir şey söylemeye çalışıyor.']),

  Q('qc_2', 'gezegen_x', 'Yerli Selamı', 'Elçi Vuu-Ra',
    ['Vuu! Sen yabancı ama kötü değil. Kabilem yabancılara güvenmiyor.',
     'İki köylümle konuş, onlara iyi niyetini göster. Sonra bana dön.'],
    [S('talk', 'npc', 2, 'Gezegenin iki yerlisiyle konuş'),
     S('talk', 'giver', 1, 'Elçi Vuu-Ra\'ya dön')],
    { gold: 1300, crystals: 35, items: { beceri_kitabi: 1 } },
    ['Vuu-ra-ta! Artık kabilenin dostusun. Bu, dostluk tohumu; onu iyi sakla.']),

  Q('qc_3', 'gezegen_x', 'Uçan Mantar Tarlası', 'Botanikçi Su',
    ['Burada havada süzülen mantarlar var! Hiçbir bilim insanı bunları kaydetmedi.',
     'İki eski taşın yanında büyüyorlar. Fotoğraflarını çek ve bir tohum sandığı getir.'],
    [S('photo', 'any_lore', 2, 'Eski taşlardaki uçan mantarları fotoğrafla'),
     S('collect', 'any_chest', 1, 'Bir tohum sandığı bul')],
    { gold: 1500, crystals: 30, items: { bio_cip: 4 } },
    ['Onlara senin adını vereceğim: "Kahraman mantarı". Pek havalı değil ama samimi.']),

  Q('qc_4', 'gezegen_x', 'Kırık Sonda', 'Pilot Kaya',
    ['Keşif sondam düştü ve kara kutusu fırlayıp bir yere saklandı.',
     'Sinyali takip et, kara kutuyu al; ama sonda bir yaratık yuvasının yanına düştü.'],
    [S('go', 'any_secret', 1, 'Kara kutunun sinyalini takip et'),
     S('collect', 'any_secret', 1, 'Kara kutuyu al'),
     S('defeat', 'portal', 1, 'Yuvanın bekçilerini yen')],
    { gold: 2300, crystals: 35, shards: { kivilcim: 6 } },
    ['Kayıtlar sağlam! Sonda düşmeden önce yerin altında devasa bir şey görmüş…']),

  Q('qc_5', 'gezegen_x', 'Toprak Altı Uğultu I', 'Kâşif Bora',
    ['Yer titriyor ve bir uğultu geliyor; sondanın gördüğü şey uyanıyor olabilir.',
     'Uğultunun en güçlü olduğu kapıya git, oradaki muhafızları yen.'],
    [S('go', 'portal', 1, 'Uğultunun kaynağındaki kapıya git'),
     S('defeat', 'portal', 1, 'Kapının muhafızlarını yen')],
    { gold: 2000, crystals: 30 },
    ['Muhafızlar bir şeyi koruyordu. Kapının ardında devasa bir kalp atışı duyuyorum.'],
    { chain: 'qc_6' }),

  Q('qc_6', 'gezegen_x', 'Toprak Altı Uğultu II: Gezegenin Kalbi', 'Kâşif Bora',
    ['Bu gezegen canlı! Kalbini Konsey\'in sondaj makineleri yaralıyor.',
     'İki iyileştirici kristal bul ve sondaj makinelerini koruyanları yen.'],
    [S('collect', 'any_secret', 2, 'İki iyileştirici kristal bul'),
     S('defeat', 'portal', 2, 'Sondaj muhafızlarını iki kez yen'),
     S('talk', 'giver', 1, 'Kâşif Bora\'ya gezegenin iyileştiğini söyle')],
    { gold: 4200, crystals: 90, items: { sandik_kozmik: 1 }, shards: { kokbek: 10, g0256: 15 } },
    ['Uğultu bir ninniye döndü. Gezegen bize teşekkür ediyor, hissediyor musun?'],
    { hidden: true, reveal: { done: 'qc_5' } }),
];

// ---------------------------------------------------------------- tapinak_k (qc_7..qc_11)
const F = [
  Q('qc_7', 'tapinak_k', 'Rün Taşları', 'Arkeolog Nilüfer',
    ['Bu tapınak benim tüm kariyerim! Duvarlardaki rünler kayıp bir uygarlığın dilini anlatıyor.',
     'Üç rün yazıtını oku, ben de çevirmeye çalışayım.'],
    [S('go', 'any_lore', 3, 'Üç rün yazıtını oku'),
     S('talk', 'giver', 1, 'Okuduklarını Arkeolog Nilüfer\'e anlat')],
    { gold: 1600, crystals: 40, items: { beceri_kitabi: 2 } },
    ['"Yıldızların bekçileri bir gün geri dönecek." Ürpertici, değil mi?']),

  Q('qc_8', 'tapinak_k', 'Muhafız Sınavı', 'Taş Muhafız Ormun',
    ['DUR, YOLCU. TAPINAĞIN DERİNLİKLERİNE YALNIZCA SINAVDAN GEÇENLER GİREBİLİR.',
     'İKİ KAPININ GÖLGELERİNİ YEN. GÜCÜNÜ KANITLA.'],
    [S('defeat', 'portal', 2, 'İki sınav kapısının gölgelerini yen'),
     S('talk', 'giver', 1, 'Taş Muhafız Ormun\'un önünde dur')],
    { gold: 2600, crystals: 45, shards: { samuray: 7 } },
    ['SINAVI GEÇTİN. TAŞLAR SENİN ADINI HATIRLAYACAK.']),

  Q('qc_9', 'tapinak_k', 'Kutsal Kandiller', 'Rahibe Selvi',
    ['Tapınağın kandilleri bin yıldır yanıyordu, ama dün gece söndüler.',
     'Kandil yağı adak sandıklarında saklı. Bir de kutsal alev taşı lazım.'],
    [S('collect', 'any_chest', 2, 'İki adak sandığından kandil yağı topla'),
     S('collect', 'any_secret', 1, 'Kutsal alev taşını bul'),
     S('talk', 'giver', 1, 'Rahibe Selvi ile kandilleri yak')],
    { gold: 1900, crystals: 35, items: { kristal_toz: 3 }, shards: { magma: 6 } },
    ['Işık geri döndü. Tapınak yeniden nefes alıyor.']),

  Q('qc_10', 'tapinak_k', 'Mühürlü Kapı I: Anahtar', 'Bekçi Halit Dede',
    ['Torunum, bu tapınağın en derinindeki kapı yedi yüz yıldır mühürlü.',
     'Anahtarın ilk parçası gizli bir nişte. Bulduktan sonra kapının yazıtına bak.'],
    [S('collect', 'any_secret', 1, 'Anahtarın ilk parçasını bul'),
     S('photo', 'any_lore', 1, 'Mühürlü kapının yazıtını kaydet')],
    { gold: 1800, crystals: 30 },
    ['Yazıt diyor ki: "Kapı yalnızca savaşarak açılır." Hazır ol evlat.'],
    { chain: 'qc_11' }),

  Q('qc_11', 'tapinak_k', 'Mühürlü Kapı II: Uyanış', 'Bekçi Halit Dede',
    ['Anahtar parlıyor. Onu kapıya taşı; mühür kırıldığında içeride uyuyanlar uyanacak.'],
    [S('escort', 'portal', 1, 'Anahtarı mühürlü kapıya taşı'),
     S('defeat', 'portal', 2, 'Uyanan kadim muhafızları iki kez yen'),
     S('talk', 'giver', 1, 'Bekçi Halit Dede\'ye dön')],
    { gold: 4500, crystals: 95, items: { sandik_kahraman: 1 }, shards: { nebra: 6, g0888: 15 } },
    ['Yedi yüz yıllık bekleyiş bitti. Kapının ardındaki rün kitabı artık senin.', 'Dedem görseydi gururlanırdı.'],
    { hidden: true, reveal: { done: 'qc_10' } }),
];

// ---------------------------------------------------------------- kozmik_b (qc_12..qc_16)
const G = [
  Q('qc_12', 'kozmik_b', 'Yıldız Tozu', 'Yıldız Toplayıcısı Ayla',
    ['Burada yıldız tozu süzülen sandıklarda birikir. Ben onlardan yeni yıldızlar dokurum.',
     'Üç sandık dolusu toz getirirsen sana gökyüzünde bir yer ayırırım.'],
    [S('collect', 'any_chest', 3, 'Üç yıldız tozu sandığını aç')],
    { gold: 2200, crystals: 60, items: { kristal_toz: 4 } },
    ['Bak, şuradaki yeni yıldız… Ona senin adını verdim.']),

  Q('qc_13', 'kozmik_b', 'Kozmik Rüzgâr', 'Meditasyon Ustası Derin',
    ['Kozmik rüzgârı duyabiliyor musun? Ben duyamıyorum artık. Bir şey dengeyi bozdu.',
     'İki eski yıldız yazıtını oku ve dengenin saklı tohumunu bul.'],
    [S('go', 'any_lore', 2, 'İki yıldız yazıtını oku'),
     S('collect', 'any_secret', 1, 'Denge tohumunu bul'),
     S('talk', 'giver', 1, 'Usta Derin ile birlikte meditasyon yap')],
    { gold: 2000, crystals: 55, items: { beceri_kitabi: 2 }, shards: { sirius: 7 } },
    ['Rüzgâr yeniden esiyor… Ve senin adını fısıldıyor.']),

  Q('qc_14', 'kozmik_b', 'Kara Deliğin Fısıltısı I: Gözlem', 'Kozmik Gözcü Tan',
    ['Bölgenin merkezindeki kapı bir kara deliğe açılıyor ve son günlerde içinden sesler geliyor.',
     'Kapının görüntüsünü kaydet ve sesleri taşıyan yankı kristalini bul.'],
    [S('photo', 'portal', 1, 'Kara delik kapısını kaydet'),
     S('collect', 'any_secret', 1, 'Yankı kristalini bul')],
    { gold: 2000, crystals: 45 },
    ['Kristaldeki ses… Bir yardım çağrısı. Ve tanıdık bir dilde.'],
    { chain: 'qc_15' }),

  Q('qc_15', 'kozmik_b', 'Kara Deliğin Fısıltısı II: Yankılar', 'Kozmik Gözcü Tan',
    ['Kapıdan boşluk varlıkları taşmaya başladı. Önce onları durdur.',
     'Sonra bu bölgede yaşayan birine yankıyı dinlet; belki sesi tanır.'],
    [S('defeat', 'portal', 2, 'Taşan boşluk varlıklarını iki kez püskürt'),
     S('talk', 'npc', 1, 'Yankıyı tanıyabilecek biriyle konuş')],
    { gold: 3000, crystals: 60, items: { tier_cekirdek: 1 } },
    ['Ses, ufkun ötesinde sıkışmış kadim bir yıldız bekçisine ait!'],
    { chain: 'qc_16', hidden: true, reveal: { done: 'qc_14' } }),

  Q('qc_16', 'kozmik_b', 'Kara Deliğin Fısıltısı III: Ufkun Ötesi', 'Kozmik Gözcü Tan',
    ['Yıldız bekçisini çıkarmanın tek yolu kapının içine girip onu ışığa kadar korumak.',
     'Bu bölgedeki en zorlu savaş olacak. Hazırsan, ufuk seni bekliyor.'],
    [S('escort', 'portal', 1, 'Yıldız bekçisine kapıda eşlik et'),
     S('defeat', 'portal', 2, 'Ufkun muhafızlarını iki kez yen'),
     S('collect', 'any_secret', 1, 'Bekçinin kayıp yıldız çekirdeğini bul'),
     S('talk', 'giver', 1, 'Kozmik Gözcü Tan\'a dön')],
    { gold: 6000, crystals: 150, items: { sandik_kozmik: 2 }, shards: { omnar: 6, yildizk: 8, g1999: 20 } },
    ['Yıldız bekçisi özgür. Uyanan bekçiler artık tüm evrenleri birlikte koruyacak.', 'Ve bu hikâyede senin adın ilk sırada yazılı.'],
    { hidden: true, reveal: { done: 'qc_15' } }),
];

export const SIDE_QUESTS = [...A, ...B, ...C, ...D, ...E, ...F, ...G];
export const QUEST = Object.fromEntries(SIDE_QUESTS.map(q => [q.id, q]));

// Chains: built from `chain` links (head = quest nobody chains to).
export const QUEST_CHAINS_SIDE = (() => {
  const into = new Set(SIDE_QUESTS.map(q => q.chain).filter(Boolean));
  const out = [];
  for (const q of SIDE_QUESTS) {
    if (!q.chain || into.has(q.id)) continue;
    const quests = [q.id];
    let cur = q;
    while (cur.chain && QUEST[cur.chain] && !quests.includes(cur.chain)) { quests.push(cur.chain); cur = QUEST[cur.chain]; }
    const base = q.name.replace(/\s+I:.*$/, '').replace(/:.*$/, '');
    out.push({ id: 'zincir_' + q.id, name: base, map: q.map, giver: q.giver, quests });
  }
  return out;
})();

// ---------------------------------------------------------------- logic
export function newQuestState() {
  return { active: {}, done: {}, npc: {}, stats: { chests: 0, secrets: 0, defeats: 0, talks: 0, visits: 0, photos: 0 },
    justCompleted: [], justAdvanced: [] };
}

function norm(state) {
  const s = state && typeof state === 'object' ? state : {};
  const st = s.stats || {};
  return {
    ...s,
    active: { ...(s.active || {}) },
    done: { ...(s.done || {}) },
    npc: { ...(s.npc || {}) },
    stats: { chests: st.chests || 0, secrets: st.secrets || 0, defeats: st.defeats || 0, talks: st.talks || 0,
      visits: st.visits || 0, photos: st.photos || 0 },
    justCompleted: [], justAdvanced: [],
  };
}

export function questsForMap(mapId) { return SIDE_QUESTS.filter(q => q.map === mapId); }

export function isRevealed(q, state) {
  if (!q) return false;
  if (!q.hidden) return true;
  const r = q.reveal; if (!r) return false;
  const done = state?.done || {};
  const st = state?.stats || {};
  if (r.done != null) { const ids = Array.isArray(r.done) ? r.done : [r.done]; if (!ids.every(id => done[id])) return false; }
  if (r.secrets != null && (st.secrets || 0) < r.secrets) return false;
  if (r.chests != null && (st.chests || 0) < r.chests) return false;
  if (r.doneOnMap) {
    const n = SIDE_QUESTS.filter(x => x.map === r.doneOnMap.map && x.id !== q.id && done[x.id]).length;
    if (n < (r.doneOnMap.n || 1)) return false;
  }
  return true;
}

export function questStatus(state, qid) {
  const q = QUEST[qid]; if (!q) return 'none';
  if (state?.done?.[qid]) return 'done';
  if (state?.active?.[qid]) return 'active';
  return isRevealed(q, state) ? 'open' : 'hidden';
}

const QID_RE = /q[abc]_\d{1,2}/;
function questIdOf(npc) {
  if (!npc) return null;
  if (typeof npc === 'string') { const m = npc.match(QID_RE); return m && QUEST[m[0]] ? m[0] : null; }
  const cand = npc.questId || npc.quest || npc.data?.questId || npc.data?.quest || npc.id;
  return typeof cand === 'string' ? questIdOf(cand) : null;
}
const npcKey = (npc) => typeof npc === 'string' ? npc : (npc?.id || npc?.data?.id || null);

// Quest an NPC offers. npc may be an id string ('npc_qa_3', 'qa_3', 'satici_1') or a POI/NPC object with
// questId / data.questId. A done quest hands over its revealed chain successor; otherwise the quest itself
// is returned (check questStatus to show "done" dialogue). Unknown NPCs get the quest already assigned to them,
// else the first open (revealed, not active, not done, not tied to another NPC's questId) quest of the map.
export function pickQuestFor(mapId, npcId, state) {
  const s = state || {};
  let qid = questIdOf(npcId);
  if (qid) {
    let q = QUEST[qid];
    const seen = new Set();
    while (s.done?.[q.id] && q.chain && QUEST[q.chain] && !seen.has(q.id)) {
      seen.add(q.id);
      const nx = QUEST[q.chain];
      if (!isRevealed(nx, s)) break;
      q = nx;
    }
    return q;
  }
  const key = npcKey(npcId);
  if (key && s.npc?.[key] && QUEST[s.npc[key]]) {
    const q = QUEST[s.npc[key]];
    if (!s.done?.[q.id]) return q;
  }
  const taken = new Set(Object.values(s.npc || {}));
  const list = questsForMap(mapId);
  // generic NPCs prefer quests that are not chain links (heads/standalones) so chains stay with their own giver
  const free = list.filter(q => !s.done?.[q.id] && !s.active?.[q.id] && !taken.has(q.id) && isRevealed(q, s));
  return free.find(q => !q.hidden) || free[0] || null;
}

export function acceptQuest(state, qid, npc = null, map = null) {
  const s = norm(state);
  const q = QUEST[qid];
  if (!q || s.done[qid] || s.active[qid] || !isRevealed(q, s)) return s;
  const key = npcKey(npc);
  s.active[qid] = { step: 0, count: 0, npc: key, map: map || null }; // map null → progresses on any map
  if (key) s.npc[key] = qid;
  return s;
}

export function abandonQuest(state, qid) {
  const s = norm(state);
  delete s.active[qid];
  return s;
}

const TYPE_ALIAS = {
  go: 'go', visit: 'go', reach: 'go', enter: 'go', read: 'go', lore: 'go', inspect: 'go',
  collect: 'collect', chest: 'collect', open: 'collect', secret: 'collect', pickup: 'collect', item: 'collect',
  defeat: 'defeat', battle: 'defeat', win: 'defeat', kill: 'defeat',
  talk: 'talk', npc: 'talk', interact: 'talk',
  escort: 'escort', photo: 'photo',
};
function kindOf(ev) {
  const k = ev.poiType || ev.kind;
  if (k) {
    const kk = String(k).toLowerCase();
    if (/chest|sandik/.test(kk)) return 'chest';
    if (/secret|gizli/.test(kk)) return 'secret';
    if (/portal|kapi/.test(kk)) return 'portal';
    if (/lore|tablet|yazit/.test(kk)) return 'lore';
    if (/npc/.test(kk)) return 'npc';
    return kk;
  }
  if (ev.type === 'chest') return 'chest';
  if (ev.type === 'secret') return 'secret';
  if (ev.type === 'lore' || ev.type === 'read') return 'lore';
  if (ev.type === 'npc') return 'npc';
  const t = String(ev.target || '').toLowerCase();
  if (/chest|sandik/.test(t)) return 'chest';
  if (/secret|gizli/.test(t)) return 'secret';
  if (/portal|kapi/.test(t)) return 'portal';
  if (/lore|tablet|yazit/.test(t)) return 'lore';
  if (/npc/.test(t) || QID_RE.test(t)) return 'npc';
  if (ev.type === 'defeat' || ev.type === 'battle' || ev.type === 'win') return 'portal';
  if (ev.type === 'talk' || ev.type === 'interact') return 'npc';
  return null;
}

function isGiver(ev, qid, act) {
  if (ev.questId === qid) return true;
  const t = ev.target == null ? '' : String(ev.target);
  if (act?.npc && (t === act.npc || ev.npc === act.npc)) return true;
  const m = t.match(QID_RE);
  return !!(m && m[0] === qid);
}

function targetMatches(step, ev, kind, qid, act) {
  const tg = step.target;
  const t = ev.target == null ? '' : String(ev.target);
  if (tg === 'any') return true;
  if (tg === 'giver') return isGiver(ev, qid, act);
  if (tg === 'npc') return kind === 'npc' && !isGiver(ev, qid, act);
  if (typeof tg === 'string' && tg.startsWith('npc:')) return kind === 'npc' && t.startsWith(tg.slice(4)) && !isGiver(ev, qid, act);
  if (tg === 'any_chest') return t === 'any_chest' || kind === 'chest';
  if (tg === 'any_secret') return t === 'any_secret' || kind === 'secret';
  if (tg === 'any_lore') return t === 'any_lore' || kind === 'lore';
  if (tg === 'portal') return t === 'portal' || kind === 'portal';
  if (typeof tg === 'string' && tg.endsWith('*')) return t.startsWith(tg.slice(0, -1));
  return t === tg;
}

function stepAccepts(step, evType) {
  if (step.type === 'go' || step.type === 'photo' || step.type === 'escort') return true;
  return step.type === evType;
}

// Pure reducer: returns a NEW state (input is never mutated). Sets justAdvanced / justCompleted (quest ids)
// so the engine can toast, then grant QUEST[id].rewards via progression.grant() and play the outro.
export function questProgress(state, event) {
  const s = norm(state);
  const ev = event || {};
  const raw = String(ev.type || '').toLowerCase();
  if (raw === 'accept') return acceptQuest(s, ev.target || ev.questId, ev.npc || null, ev.map || null);
  if (raw === 'abandon') return abandonQuest(s, ev.target || ev.questId);
  const type = TYPE_ALIAS[raw];
  if (!type) return s;
  const kind = kindOf(ev);

  // lifetime stats (feed reveal conditions)
  if (type === 'collect' && kind === 'chest') s.stats.chests++;
  else if (type === 'collect' && kind === 'secret') s.stats.secrets++;
  else if (type === 'defeat') s.stats.defeats++;
  else if (type === 'talk') s.stats.talks++;
  else if (type === 'photo') s.stats.photos++;
  else if (type === 'go') s.stats.visits++;

  for (const qid of Object.keys(s.active)) {
    const q = QUEST[qid]; const act = s.active[qid];
    if (!q) { delete s.active[qid]; continue; }
    if (ev.map && act.map && ev.map !== act.map) continue;
    let cur = act;
    let moved = false;
    // One event fills the current step; if that was a "be there" step (go/photo/escort) the same event may
    // also count for the next step (e.g. opening a secret both "finds the spot" and "collects" it).
    for (let guard = 0; guard < q.steps.length; guard++) {
      const step = q.steps[cur.step];
      if (!step || !stepAccepts(step, type) || !targetMatches(step, ev, kind, qid, cur)) break;
      const count = (cur.count || 0) + 1;
      moved = true;
      if (count < (step.count || 1)) { cur = { ...cur, count }; break; }
      if (cur.step + 1 >= q.steps.length) { cur = null; break; }
      cur = { ...cur, step: cur.step + 1, count: 0 };
      if (!(step.type === 'go' || step.type === 'photo' || step.type === 'escort')) break;
    }
    if (!moved) continue;
    if (cur === null) {
      delete s.active[qid];
      s.done[qid] = true;
      s.justCompleted.push(qid);
    } else {
      s.active[qid] = cur;
      s.justAdvanced.push(qid);
    }
  }
  return s;
}

export function currentStep(state, qid) {
  const q = QUEST[qid]; const act = state?.active?.[qid];
  if (!q || !act) return null;
  const step = q.steps[act.step];
  return step ? { ...step, index: act.step, progress: act.count || 0 } : null;
}

// Objective line for HUD: "Şehirdeki 2 sandığı aç (1/2)".
export function stepText(state, qid) {
  const q = QUEST[qid]; if (!q) return '';
  if (state?.done?.[qid]) return q.name + ' — tamamlandı';
  const st = currentStep(state, qid);
  if (!st) return q.steps[0]?.text || q.name;
  return st.count > 1 ? `${st.text} (${st.progress}/${st.count})` : st.text;
}

// Lines as story-style objects: [{who, text}] — 'giver' lines carry the giver's name.
export function questLines(q, which = 'intro') {
  const quest = typeof q === 'string' ? QUEST[q] : q;
  if (!quest) return [];
  return (quest[which] || []).map(text => ({ who: quest.giver, text }));
}

// Map completion for the explore map list: {done, total, open}
export function mapQuestSummary(mapId, state) {
  const list = questsForMap(mapId);
  return {
    total: list.length,
    done: list.filter(q => state?.done?.[q.id]).length,
    open: list.filter(q => questStatus(state, q.id) === 'open').length,
  };
}
