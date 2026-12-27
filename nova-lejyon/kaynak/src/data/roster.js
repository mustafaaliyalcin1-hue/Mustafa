// MASTER ROSTER (fixed by the integrator). Hero data files must use exactly these ids, names, factions and shardCost.
// file: which data file defines the full hero. concept: what the hero is (all ORIGINAL characters).
export const ROSTER = [
  // ---- heroes_a.js : Gök Kalkanı + Uyanış Akademisi
  { id: 'titanx',   name: 'Titan-X',        faction: 'kalkan',  shardCost: 50, file: 'a', concept: 'Dahi mühendis, kendi tasarladığı modüler savaş zırhı; omuz roketleri, enerji kalkanı, iticilerle uçar. Renk: lacivert-gümüş-turuncu ışık.' },
  { id: 'volkar',   name: 'Volkar',         faction: 'kalkan',  shardCost: 65, file: 'a', concept: 'Fırtına savaşçısı; elinde yıldırım kılıcı (mızrak-kılıç arası glaive), gökten şimşek indirir. Renk: koyu gri zırh, elektrik mavisi, altın.' },
  { id: 'granit',   name: 'Granit',         faction: 'kalkan',  shardCost: 60, file: 'a', concept: 'Öfkelenince devasa taş-lav devine dönüşen bilim insanı; yer sarsar, kaya fırlatır. Renk: bazalt gri, turuncu lav çatlakları.' },
  { id: 'sancak',   name: 'Sancak',         faction: 'kalkan',  shardCost: 40, file: 'a', concept: 'Timi yöneten şövalye-paladin; ucunda ışık bayrağı olan mızrak-sancak taşır, yere sancak dikip takıma güç ve iyileşme verir. KALKAN YOK. Renk: beyaz, bronz, gün doğumu turuncusu.' },
  { id: 'okcu',     name: 'Atmaca',         faction: 'kalkan',  shardCost: 35, file: 'a', concept: 'Usta okçu; patlayan, buz ve ağ okları. Renk: koyu yeşil ve kahverengi deri.' },
  { id: 'gece',     name: 'Gece Kuşu',      faction: 'kalkan',  shardCost: 45, file: 'a', concept: 'Baykuş temalı gizli ajan; açılıp süzülen kanat-pelerin, keskin tüy hançerleri fırlatır, sis bombası. Renk: gece moru, gümüş.' },
  { id: 'bozkurt',  name: 'Bozkurt',        faction: 'akademi', shardCost: 65, file: 'a', concept: 'Bozkır savaşçısı; ikili balta, yanında savaşan hayalet kurt sürüsü çağırır, uluma ile takımı hızlandırır. PENÇE YOK. Renk: kahverengi deri, gümüş, buz mavisi ruh ışığı.' },
  { id: 'sirius',   name: 'Sirius',         faction: 'akademi', shardCost: 55, file: 'a', concept: 'Akademinin lideri telekinetik kız; havada süzülür, nesneleri yörüngede döndürür. Renk: beyaz-turkuaz.' },
  { id: 'magma',    name: 'Magma Kız',      faction: 'akademi', shardCost: 40, file: 'a', concept: 'Ateş ve volkanik cam üretir; alev kırbacı. Renk: siyah obsidyen, turuncu ateş.' },
  { id: 'buzkiran', name: 'Buzkıran',       faction: 'akademi', shardCost: 30, file: 'a', concept: 'Buz kristalleriyle kaplanan genç; buz kayağıyla kayar, buz mızrakları. Renk: açık mavi, beyaz.' },
  { id: 'yanki',    name: 'Yankı',          faction: 'akademi', shardCost: 45, file: 'a', concept: 'Ses dalgaları kullanan; çığlık şok dalgası, ses kalkanı. Renk: mor, neon pembe.' },
  // ---- heroes_b.js : Sokak Bekçileri + Yıldız Kaçakları + Kuantum Ailesi
  { id: 'vektor',   name: 'Vektör',         faction: 'sokak',   shardCost: 30, file: 'b', concept: 'Lise öğrencisi akrobat; bilekliklerinden ışık halatı (kanca) fırlatır, binalar arası savrulur, düşmanı çekip tekmeler. Örümcek ya da ağ teması YOK; halatlar neon ışın. Renk: beyaz, neon yeşil, siyah.' },
  { id: 'kaosbaz',  name: 'Kaosbaz',        faction: 'sokak',   shardCost: 80, file: 'b', concept: 'Rastgelelik gücü olan şakacı; yoyo-bıçak ve konfeti bombaları, her özel saldırının yan etkisi rastgele (dondurur/yakar/sersemletir). KILIÇ+TABANCA YOK. Renk: fosforlu sarı, mor, beyaz sırıtan maske.' },
  { id: 'golge',    name: 'Gölge Pençe',    faction: 'sokak',   shardCost: 50, file: 'b', concept: 'Gölgelere dönüşüp ışınlanan dövüş ustası; kara enerji kılıcı. Renk: koyu lacivert, altın göz.' },
  { id: 'demirgul', name: 'Demirgül',       faction: 'sokak',   shardCost: 35, file: 'b', concept: 'Çelik yumruklu boksör kadın; robotik eldivenler, yer yumruğu. Renk: bakır, kırmızı.' },
  { id: 'nisanci',  name: 'Kurşun',         faction: 'sokak',   shardCost: 40, file: 'b', concept: 'İkili tabanca ve tüfekli eski polis; mermi yağmuru, işaretleme. Renk: haki, gri.' },
  { id: 'rokko',    name: 'Rokko',          faction: 'kacak',   shardCost: 45, file: 'b', concept: 'Siborg mekanik tamirci kız; drone ve taret kurar, kol topu ateşler. HAYVAN DEĞİL. Renk: turuncu, gri.' },
  { id: 'nova',     name: 'Yıldızkurdu',    faction: 'kacak',   shardCost: 55, file: 'b', concept: 'Tayfanın kaptanı, ödül avcısı; kurt başlı miğfer, enerji zinciri ve bumerang disk kalkan. Renk: lacivert, altın.' },
  { id: 'tilki',    name: 'Mavi Tilki',     faction: 'kacak',   shardCost: 50, file: 'b', concept: 'Tilki kulaklı uzaylı hırsız; enerji kırbacı, kopyalar (yanılsama ikizleri) yaratır. Renk: gece mavisi ten, beyaz saç, pembe enerji.' },
  { id: 'kokbek',   name: 'Kökbek',         faction: 'kacak',   shardCost: 60, file: 'b', concept: 'Yaşayan kristal-kaya dev uzaylı (ağaç DEĞİL); yerden kristal sütunlar büyütür, tank. Renk: mor kristal, kahverengi kaya.' },
  { id: 'akis',     name: 'Profesör Akış',  faction: 'kuantum', shardCost: 45, file: 'b', concept: 'Bedeni suya dönüşebilen bilim insanı; su dalgaları, girdap, su kalkanı. ESNEME YOK. Renk: deniz mavisi, beyaz önlük.' },
  { id: 'isik',     name: 'Işık Ana',       faction: 'kuantum', shardCost: 45, file: 'b', concept: 'Işık ve kırılma kalkanları üreten; lazer prizmaları, takımı korur. Renk: beyaz, gökkuşağı kırılma.' },
  { id: 'kivilcim', name: 'Kıvılcım',       faction: 'kuantum', shardCost: 40, file: 'b', concept: 'Elektrik gücüyle hoverboard (uçan kaykay) süren genç; şimşek topları, elektrik zinciri. ALEV YOK. Renk: sarı, beyaz, mavi şimşek.' },
  { id: 'kale',     name: 'Kale',           faction: 'kuantum', shardCost: 50, file: 'b', concept: 'Manyetik güçle etrafındaki metal levhaları zırh yapan kadın; manyetik çekim, hurda fırlatma, yörüngede dönen levhalar. Renk: çelik, mavi ışık.' },
  // ---- heroes_c.js : Çoklu Evren + Kozmik + Karanlık Konsey (oynanabilir kötüler)
  { id: 'nebra',    name: 'Nebra',          faction: 'coklu',   shardCost: 85, file: 'c', concept: 'Gerçekliği büken rün büyücüsü; havada rün çemberleri, düşmanları dönüştürür. Renk: turkuaz, altın, gece mavisi.' },
  { id: 'vektor99', name: 'Vektör 2099',    faction: 'coklu',   shardCost: 70, file: 'c', concept: 'Gelecek evreninden Vektör: siborg halatçı, hologram pelerin. Renk: krom, kırmızı neon.' },
  { id: 'samuray',  name: 'Kızıl Ronin',    faction: 'coklu',   shardCost: 75, file: 'c', concept: 'Feodal evrenden zırhlı samuray; ateşli katana. Renk: siyah-kızıl lake zırh.' },
  { id: 'zerath',   name: 'Zerath',         faction: 'konsey',  shardCost: 100, file: 'c', concept: 'Dev titan fatih; iki elli hiçlik kılıcı ve yerçekimi kontrolü. ELDİVEN/TAŞ YOK, MOR TEN YOK. Renk: obsidyen siyah ten ve kızıl lav damarları, altın zırh.' },
  { id: 'valtor',   name: 'Kronos Valtor',  faction: 'konsey',  shardCost: 120, file: 'c', concept: 'Zaman tiranı; arkasında dönen saat-hale, zaman asası, zamanı yavaşlatır. Metal maske+yeşil pelerin YOK. Renk: bronz, siyah, kum saati altını.' },
  { id: 'kraliceh', name: 'Kraliçe Hiç',    faction: 'konsey',  shardCost: 90, file: 'c', concept: 'Boşluk büyücüsü kraliçe; kara delik küreleri. Renk: siyah, menekşe.' },
  { id: 'omnar',    name: 'Omnar',          faction: 'kozmik',  shardCost: 150, file: 'c', concept: 'Nebuladan oluşmuş kadim kozmik dev, yıldız bahçıvanı; meteor yağmuru, süpernova. Renk: derin mavi-mor nebula, yıldız parıltıları. Gezegen yutucu DEĞİL.' },
  { id: 'aeon',     name: 'Aeon Sıfır',     faction: 'kozmik',  shardCost: 200, file: 'c', concept: 'Saf ışıktan gerçeklik varlığı; her şeyi yeniden yazar, ışın yağmuru. Renk: beyaz-altın, prizma.' },
  { id: 'yildizk',  name: 'Yıldız Kraliçesi', faction: 'kozmik', shardCost: 95, file: 'c', concept: 'Kozmik enerjiyle uçan savaşçı kraliçe; yıldız patlaması yumrukları. Renk: lacivert, kızıl, altın yıldız.' },
];
export const STARTER_HEROES = ['vektor', 'buzkiran', 'sancak'];
