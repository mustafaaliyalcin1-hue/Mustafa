// NOVA LEJYON v2 — ClassTemplate: "efsanevi" (Efsanevi)
// Efsanevi silah ustaları ve kalıt taşıyıcıları: büyülü kılıçlar, mızraklar, yaylar, kalkanlar, kadim zırhlar,
// kahramanca bitirişler ve sancaklar. Tüm adlar ve içerik bu oyuna özgüdür.
// Şema: CONTRACT_V2.md §1 (ClassTemplate). Saf veri; içe aktarımda yan etki yok.
//
// Diğer modüller için notlar:
// - Skill şablonlarında fx/color = '{element}', element = '{hero}' (kahramanın elementi kullanılır).
//   Açıklamalardaki '{element}' yer tutucusu elementin Türkçe adıyla doldurulmalıdır.
// - params içinde [min,max] dizileri rastgele yuvarlanacak aralıklardır; tamsayı uçlu aralıklar (count, hits,
//   jumps, bounces...) tamsayıya yuvarlanmalıdır. Nesne değerleri (summon.unit, teleport.then) olduğu gibi kopyalanır.
// - summon.unit.hp / atk değerleri çağıranın maxHp / atk değerinin ORANIDIR (v1 ile aynı).
// - Hit nesnelerindeki fx anahtarları somut FxKey değerleridir (yer tutucu yok).

// ---------------------------------------------------------------- yardımcılar (yalnızca veri kurmak için)
const words = (s) => s.trim().split(/\s+/);
const lines = (s) => s.trim().split('\n').map((x) => x.trim()).filter(Boolean);

const ARROW = { speed: 30, color: '#f1e6c8', size: 0.18, kind: 'arrow' };
const BLADE = { speed: 22, color: '#dfe7f2', size: 0.35, kind: 'blade' };
const H = (dmg, range, arc, anim, extra) => Object.assign({ dmg, range, arc, anim }, extra || {});

// Normal yetenek şablonu
const SK = (id, names, desc, type, cd, power, anim, sfx, params, extra) => Object.assign({
  id, names, desc, type, cd, power, anim, fx: '{element}', sfx, color: '{element}', element: '{hero}', params,
}, extra || {});
// Ulti şablonu
const UL = (id, names, desc, type, cd, power, anim, sfx, params, extra) => Object.assign(
  SK(id, names, desc, type, cd, power, anim, sfx, params, extra), { ult: true });

// Kostüm teması
const T = (names, desc, model, bonus, extra) => Object.assign({ names, desc, model, bonus }, extra || {});
const P = (type, color, more) => Object.assign({ type, color }, more || {});

// ---------------------------------------------------------------- isimler
const FIRST = words(`
  Alpar Arkun Batur Beren Bilgen Borak Cender Ceylin Çağan Çolpan Dağhan Demra Doruk Elvan Erkal Esen Evrin Feray
  Gökalp Gülnar Gündar Ilgar Irmak İlkay İnal Kaydar Kıvanç Korhan Kutay Lavin Mertan Melisra Nilay Oran Orhun Ozan
  Öykü Özer Pelin Rüzgâr Saruhan Selvi Sungur Şahin Şirin Tamar Tarkan Tekin Toygar Tuana Turan Ulaş Uras Yağız
  Yalın Yaren Yıldır Zeren Arvel Belkar Corvan Davrin Elyra Fenwar Galdra Harvik Ismar Jorvan Kelda Lorvik Mirsa
  Narvel Orsel Pavra Rendal Sorvin Tavrin Ulvar Vesra Yesra Zarvin Ardana Bekter Cavra Derin Erdar Fidan Gürhan
  Hazar Işıl Kayra Lara Merden Nevra Oktar Rasim Sevra Tolun Uygar Vural Yurdan Zelan Ayaz Bora Ece Kartal
`);

const LAST = words(`
  Demirkılıç Altınkalkan Tunçyürek Akmızrak Karayay Gökok Yıldızdemir Erentaş Kalkanoğlu Mızrakçı Okçuoğlu Sancaktar
  Çeliközer Kartaloğlu Demirhan Altunsoy Tunçkaya Gümüşkol Karabalta Akzırh Gökbilek Alsancak Ateşağız Buzkılıç
  Yayaltı Okyürek Kalkankaya Taşpençe Tolgaer Zırhbağ Kılıçbey Demirkanat Altınok Tunçbilek Çelikyay Göktemren
  Karakalkan Aksungur Yıldırımkol Kayabalta Orakçı Gürzoğlu Bayrakdar Mühürtaş Ejderkan Kurtyürek Şahinok Doğanbey
  Aslankol Yenilmez Uluçelik Ulubilek Kadimer Destancı Ozanoğlu Türküdar Akınsoy Savaşkan Kalıtçı Yeminli Önsancak
  Siperoğlu Çarkçı Tuğluer Dorukay Kızılbalta Mavizırh Akalın Karatemren Gökmızrak Yarıkkaya Altınyay Demirsöz
`);

const EPITHETS = lines(`
  Gümüş Kılıç
  Son Sancak
  Kadim Kalkan
  Altın Mızrak
  Yıldız Okçusu
  Demir Yemin
  Kırık Taç
  Sönmeyen Alev
  Bin Kesik
  Ebedi Muhafız
  Kızıl Temren
  Gök Kartalı
  Taçsız Kral
  Destan Yazan
  Kalıt Taşıyıcı
  Yenilmez Siper
  Ufuk Bekçisi
  Rün Ustası
  Kılıçların Efendisi
  Çelik Fırtına
  Tunç Yürek
  Şafak Süvarisi
  Hilal Ağzı
  Dağ Delen Ok
  Yemin Bekçisi
  Gölge Kılıç
  Işık Mızrağı
  Kuzey Sancağı
  Son Kale
  Ölümsüz Ant
  Kadim Usta
  Kırmızı Pelerin
  Mühürlü Kılıç
  Gök Demircisi
  Altın Kalkan
  Uyanmış Kalıt
  Yalnız Süvari
  Destanların Sesi
  Kader Kesen
  Dokuz Yara
  Fırtına Yayı
  Taş Yemin
  Buz Kılıcı
  Ateş Örsü
  Yıldırım Ağzı
  Sarsılmaz Duvar
  Gece Okçusu
  Güneş Sancaktarı
  Eski Çağın Sesi
  Sonsuz Bilek
  Kartal Tüyü
  Gümüş Tuğ
  Çifte Ağız
  Kanlı Ay
  Yedi Sancak
  Sabır Kalkanı
  Unutulmuş Kahraman
  Zafer Taşıyan
  Kara Örs
  İlk Kılıç
  Yarık Ovası
  Ak Mızrak
`);

// ---------------------------------------------------------------- paletler (hanedan renkleri, kadim metaller)
const PAL = [
  ['#7a1f2b', '#c9a54a', '#e8d9a8', '#ffd36b', '#e0b896', '#2b1d14'],
  ['#1e3a8a', '#c0c7d1', '#e5c158', '#9ad2ff', '#d9a982', '#1a1a1a'],
  ['#14532d', '#a3a3a3', '#d4af37', '#a7f3d0', '#c68f66', '#3b2a1a'],
  ['#3f3f46', '#a1a1aa', '#dc2626', '#ff6b4a', '#f1c9a5', '#0f0f0f'],
  ['#4c1d95', '#d4af37', '#f5f5f4', '#c4b5fd', '#e5b892', '#d6d3d1'],
  ['#78350f', '#fbbf24', '#fef3c7', '#ffb347', '#8d5a3b', '#1c1917'],
  ['#0f172a', '#94a3b8', '#38bdf8', '#7dd3fc', '#f0c8a0', '#e2e8f0'],
  ['#991b1b', '#1f2937', '#f59e0b', '#ff8c42', '#c98a62', '#7c2d12'],
  ['#e5e7eb', '#b8962e', '#1e40af', '#fff1a8', '#f3d2b3', '#f4e4bc'],
  ['#164e63', '#cbd5e1', '#f97316', '#67e8f9', '#b57b55', '#262626'],
  ['#422006', '#a16207', '#d6d3d1', '#fde68a', '#a0694a', '#57534e'],
  ['#1c1917', '#78716c', '#a3e635', '#bef264', '#d9b08c', '#292524'],
  ['#831843', '#e5e7eb', '#fbbf24', '#f9a8d4', '#ecc4a4', '#3f1d1d'],
  ['#065f46', '#d1d5db', '#facc15', '#6ee7b7', '#9a6648', '#111827'],
  ['#312e81', '#9ca3af', '#f43f5e', '#a5b4fc', '#e7bfa0', '#1e1b4b'],
  ['#57534e', '#d6d3d1', '#0ea5e9', '#bae6fd', '#c48c68', '#e7e5e4'],
  ['#7c2d12', '#e7c27d', '#1f2937', '#ffcf70', '#d39d76', '#451a03'],
  ['#1e293b', '#e2e8f0', '#eab308', '#fef08a', '#efc9a6', '#a8a29e'],
  ['#4a044e', '#c084fc', '#e9d5ff', '#f0abfc', '#d7a684', '#0c0a09'],
  ['#0c4a6e', '#f8fafc', '#d4af37', '#e0f2fe', '#f2d0b0', '#fafaf9'],
  ['#3b0764', '#1f2937', '#ef4444', '#f87171', '#b9805c', '#18181b'],
  ['#365314', '#ca8a04', '#fef9c3', '#d9f99d', '#a8734f', '#422006'],
  ['#18181b', '#dc2626', '#fafafa', '#ff4d4d', '#e9c3a2', '#27272a'],
  ['#a16207', '#fef3c7', '#7f1d1d', '#ffe08a', '#c79572', '#713f12'],
  ['#334155', '#b45309', '#fcd34d', '#fbbf24', '#8a5a40', '#0f172a'],
  ['#5b21b6', '#fde68a', '#10b981', '#a78bfa', '#e1b694', '#4c1d95'],
  ['#9f1239', '#fda4af', '#fff7ed', '#fb7185', '#f5d1b6', '#881337'],
  ['#134e4a', '#99f6e4', '#f59e0b', '#5eead4', '#b98463', '#042f2e'],
  ['#292524', '#a8a29e', '#c2410c', '#fdba74', '#6f4a35', '#1c1917'],
  ['#1d4ed8', '#fafafa', '#b91c1c', '#93c5fd', '#e8bc98', '#cbd5e1'],
  ['#44403c', '#eab308', '#22d3ee', '#a5f3fc', '#d6a07a', '#78716c'],
  ['#701a75', '#d4d4d8', '#fbbf24', '#e879f9', '#c08463', '#3b0764'],
  ['#0a0a0a', '#c9a54a', '#7dd3fc', '#ffe9a8', '#e3b48e', '#d4af37'],
  ['#b45309', '#1e3a8a', '#f5f5f4', '#fcd34d', '#a46b4a', '#292524'],
];

// ---------------------------------------------------------------- vuruş dizileri
const COMBOS = [
  // 0 — kılıç ustası: kesik, kesik, saplama, dönüş
  [H(0.85, 2.2, 110, 'slash', { fx: 'physical', sfx: 'slash' }), H(0.95, 2.2, 110, 'slash', { fx: 'physical', sfx: 'slash' }),
   H(1.1, 2.6, 60, 'thrust', { fx: 'physical', sfx: 'slash', knock: 1 }), H(1.75, 2.8, 180, 'spin', { fx: 'light', sfx: 'hit_heavy', knock: 4 })],
  // 1 — mızrakçı: uzun saplamalar
  [H(0.9, 3.4, 40, 'thrust', { fx: 'physical', sfx: 'whoosh' }), H(0.9, 3.4, 40, 'thrust', { fx: 'physical', sfx: 'whoosh' }),
   H(1.05, 3.0, 120, 'slash', { fx: 'physical', sfx: 'slash' }), H(1.8, 3.8, 45, 'thrust', { fx: 'physical', sfx: 'hit_heavy', knock: 5 })],
  // 2 — okçu: oklar, son atış delici
  [H(0.82, 11, 18, 'shoot', { proj: ARROW, fx: 'physical', sfx: 'shoot' }), H(0.86, 11, 18, 'shoot', { proj: ARROW, fx: 'physical', sfx: 'shoot' }),
   H(0.9, 11, 18, 'shoot', { proj: ARROW, fx: 'physical', sfx: 'shoot' }), H(1.65, 12, 20, 'shoot', { proj: Object.assign({}, ARROW, { size: 0.3, speed: 36 }), fx: 'light', sfx: 'whoosh', knock: 3 })],
  // 3 — kalkan ve kılıç: darbe, kesik, kalkan çarpması
  [H(0.9, 2.0, 90, 'punch', { fx: 'physical', sfx: 'metal' }), H(1.0, 2.2, 110, 'slash', { fx: 'physical', sfx: 'slash' }),
   H(1.85, 2.2, 100, 'smash', { fx: 'physical', sfx: 'hit_heavy', knock: 5 })],
  // 4 — çifte ağız: hızlı beşli
  [H(0.8, 2.0, 100, 'slash', { fx: 'physical', sfx: 'slash' }), H(0.8, 2.0, 100, 'slash', { fx: 'physical', sfx: 'slash' }),
   H(0.85, 2.0, 120, 'slash', { fx: 'physical', sfx: 'slash' }), H(0.95, 2.2, 140, 'spin', { fx: 'physical', sfx: 'whoosh' }),
   H(1.55, 2.4, 160, 'spin', { fx: 'light', sfx: 'slash', knock: 3 })],
  // 5 — balta/gürz: ağır ezmeler
  [H(1.0, 2.4, 120, 'smash', { fx: 'physical', sfx: 'hit_heavy', knock: 1 }), H(1.15, 2.4, 140, 'slash', { fx: 'physical', sfx: 'hit_heavy' }),
   H(2.0, 2.8, 180, 'smash', { fx: 'physical', sfx: 'hit_heavy', knock: 6 })],
  // 6 — çark atıcı: seken bıçaklar
  [H(0.85, 9, 25, 'shoot', { proj: BLADE, fx: 'physical', sfx: 'whoosh' }), H(0.85, 9, 25, 'shoot', { proj: BLADE, fx: 'physical', sfx: 'whoosh' }),
   H(1.0, 2.2, 150, 'spin', { fx: 'physical', sfx: 'slash' }), H(1.6, 10, 30, 'shoot', { proj: Object.assign({}, BLADE, { size: 0.5 }), fx: 'physical', sfx: 'metal', knock: 3 })],
  // 7 — teber/glaive: geniş savuruşlar
  [H(0.95, 3.0, 150, 'slash', { fx: 'physical', sfx: 'whoosh' }), H(1.0, 3.0, 150, 'slash', { fx: 'physical', sfx: 'whoosh' }),
   H(1.1, 3.2, 200, 'spin', { fx: 'physical', sfx: 'slash', knock: 2 }), H(1.7, 3.6, 60, 'thrust', { fx: 'light', sfx: 'hit_heavy', knock: 4 })],
  // 8 — dövüşen sancaktar: tekme, sap darbesi, sancak inişi
  [H(0.85, 2.0, 90, 'kick', { fx: 'physical', sfx: 'kick' }), H(0.95, 2.6, 120, 'slash', { fx: 'physical', sfx: 'whoosh' }),
   H(1.0, 2.0, 90, 'punch', { fx: 'physical', sfx: 'punch' }), H(1.7, 3.0, 140, 'smash', { fx: 'light', sfx: 'hit_heavy', knock: 4 })],
  // 9 — rün kılıcı: kesikler ve büyülü atış
  [H(0.9, 2.2, 110, 'slash', { fx: 'physical', sfx: 'slash' }), H(0.95, 2.2, 110, 'slash', { fx: 'physical', sfx: 'slash' }),
   H(1.5, 9, 25, 'cast', { proj: { speed: 22, color: '#ffe08a', size: 0.45, kind: 'blade' }, fx: 'light', sfx: 'magic', knock: 3 })],
  // 10 — avcı: yakın kesik + yakın atış karması
  [H(0.85, 2.0, 100, 'slash', { fx: 'physical', sfx: 'slash' }), H(0.85, 2.0, 80, 'kick', { fx: 'physical', sfx: 'kick' }),
   H(0.95, 10, 18, 'shoot', { proj: ARROW, fx: 'physical', sfx: 'shoot' }), H(1.6, 11, 18, 'shoot', { proj: Object.assign({}, ARROW, { size: 0.28 }), fx: 'physical', sfx: 'whoosh', knock: 3 })],
  // 11 — dev kılıç: yavaş ve yıkıcı
  [H(1.1, 2.8, 140, 'slash', { fx: 'physical', sfx: 'hit_heavy' }), H(1.2, 2.8, 160, 'slash', { fx: 'physical', sfx: 'hit_heavy', knock: 2 }),
   H(1.35, 3.0, 200, 'spin', { fx: 'physical', sfx: 'whoosh', knock: 2 }), H(2.1, 3.2, 90, 'smash', { fx: 'physical', sfx: 'hit_heavy', knock: 7 })],
  // 12 — katana disiplini: hızlı çekiş
  [H(0.85, 2.3, 90, 'slash', { fx: 'physical', sfx: 'slash' }), H(0.9, 2.3, 90, 'slash', { fx: 'physical', sfx: 'slash' }),
   H(0.95, 2.6, 50, 'thrust', { fx: 'physical', sfx: 'slash' }), H(1.0, 2.3, 120, 'slash', { fx: 'physical', sfx: 'slash' }),
   H(1.6, 3.0, 70, 'thrust', { fx: 'light', sfx: 'hit_heavy', knock: 3 })],
];

const HEAVIES = [
  H(2.1, 3.0, 170, 'smash', { fx: 'physical', sfx: 'hit_heavy', knock: 6 }),
  H(2.0, 4.2, 40, 'thrust', { fx: 'physical', sfx: 'hit_heavy', knock: 7 }),
  H(1.9, 3.2, 360, 'spin', { fx: 'physical', sfx: 'whoosh', knock: 5 }),
  H(2.2, 2.6, 120, 'smash', { fx: 'physical', sfx: 'hit_heavy', knock: 8 }),
  H(1.95, 12, 15, 'shoot', { proj: Object.assign({}, ARROW, { size: 0.42, speed: 40 }), fx: 'light', sfx: 'charge', knock: 6 }),
  H(2.0, 3.4, 200, 'slash', { fx: 'light', sfx: 'slash', knock: 5 }),
  H(1.85, 10, 30, 'shoot', { proj: Object.assign({}, BLADE, { size: 0.7, speed: 18 }), fx: 'physical', sfx: 'metal', knock: 5 }),
  H(2.1, 2.4, 100, 'punch', { fx: 'physical', sfx: 'metal', knock: 7 }),
];

const AIRS = [
  H(1.2, 2.4, 140, 'slash', { fx: 'physical', sfx: 'slash', knock: 2 }),
  H(1.3, 2.8, 60, 'thrust', { fx: 'physical', sfx: 'whoosh', knock: 3 }),
  H(1.1, 2.4, 360, 'spin', { fx: 'physical', sfx: 'whoosh', knock: 2 }),
  H(1.45, 2.6, 120, 'smash', { fx: 'physical', sfx: 'hit_heavy', knock: 5 }),
  H(1.0, 10, 20, 'shoot', { proj: ARROW, fx: 'physical', sfx: 'shoot', knock: 1 }),
];

// ---------------------------------------------------------------- normal yetenekler (46)
const SKILLS = [
  SK('ef_kilic_atilimi', ['Kılıç Atılımı', 'Çelik Hamle', 'Yarma Koşusu'],
    'Kılıcını öne uzatıp ileri atılır; yolundaki tüm düşmanları {element} izli bir kesikle biçer.',
    'dash', [6, 8], [2.3, 3.0], 'dash', 'slash', { dist: [6, 8], width: [1.8, 2.4] }),
  SK('ef_mizrak_delisi', ['Mızrak Delişi', 'Delici Uç', 'Tek Hat Saplaması'],
    'Mızrağını iki kez ileri saplar; önündeki dar koniyi {element} gücüyle delip geçer ve zırhı kırar.',
    'cone', [6, 8], [2.4, 3.2], 'charge', 'hit_heavy', { range: [5, 6.5], arc: [30, 45], hits: 2 },
    { status: { id: 'armorbreak', chance: 0.35, time: 4 } }),
  SK('ef_mizrak_firlat', ['Mızrak Fırlatma', 'Gök Mızrağı', 'Uçan Temren'],
    'Kadim mızrağını fırlatır; mızrak sıradaki tüm düşmanları delerek geçer ({element}).',
    'projectile', [6, 9], [2.5, 3.3], 'shoot', 'whoosh', { count: 1, spread: 0, speed: [28, 34], pierce: true, kind: 'arrow' },
    { status: { id: 'bleed', chance: 0.4, time: 4 } }),
  SK('ef_kalkan_sekmesi', ['Seken Kalkan', 'Kalkan Savurma', 'Döner Siper'],
    'Kalkanını fırlatır; kalkan düşmandan düşmana seker ve her çarpmada {element} hasarı verir.',
    'ricochet', [7, 9], [2.2, 3.0], 'shoot', 'metal', { bounces: [4, 6], speed: [20, 26] },
    { status: { id: 'stun', chance: 0.2, time: 0.8 } }),
  SK('ef_ok_yagmuru', ['Ok Yağmuru', 'Gök Sağanağı', 'Yüz Temren'],
    'Göğe bir ok demeti salar; hedef bölgeye {element} uçlu ok yağmuru düşer.',
    'rain', [8, 10], [2.6, 3.4], 'shoot', 'shoot', { radius: [3.5, 4.5], count: [10, 14], duration: [1.6, 2.2] }),
  SK('ef_yuklu_ok', ['Gerili Yay', 'Yüklü Ok', 'Dağ Delen Ok'],
    'Yayı sonuna kadar gerip kısa bir an güç toplar; hattaki her şeyi delen {element} yüklü bir ok bırakır.',
    'charge_shot', [7, 10], [3.0, 3.8], 'charge', 'charge', { charge: [0.6, 0.9], width: [1.0, 1.4], length: [14, 18] }),
  SK('ef_coklu_ok', ['Yelpaze Atış', 'Beşli Ok', 'Dağınık Temren'],
    'Aynı anda yelpaze biçiminde birden çok ok atar ({element}).',
    'projectile', [5, 7], [2.2, 2.9], 'shoot', 'shoot', { count: [5, 7], spread: [35, 50], speed: [24, 28], kind: 'arrow' }),
  SK('ef_kasirga_kilic', ['Kılıç Kasırgası', 'Çelik Girdap', 'Dönen Ağız'],
    'Kılıcını savurarak dönmeye başlar ve hareket ederken çevresindekileri {element} kesikleriyle doğrar.',
    'whirl', [7, 9], [2.6, 3.4], 'spin', 'slash', { radius: [2.6, 3.2], duration: [1.6, 2.2], move: true }),
  SK('ef_yer_yaran', ['Yer Yaran Darbe', 'Fay Kesiği', 'Toprak Yarığı'],
    'Silahını yere indirir; önüne doğru ilerleyen {element} bir şok dalgası toprağı yarar.',
    'shockwave', [7, 9], [2.6, 3.4], 'slam', 'hit_heavy', { length: [9, 12], width: [1.8, 2.4], speed: [14, 18] }),
  SK('ef_gok_sicrama', ['Gök Sıçraması', 'Kartal İnişi', 'Zirve Darbesi'],
    'Havaya sıçrayıp hedefin üzerine iner; iniş noktasında {element} bir çarpma yaratır.',
    'leap', [6, 9], [2.4, 3.2], 'leap', 'hit_heavy', { dist: [6, 8], radius: [3.0, 3.8] }),
  SK('ef_havaya_savur', ['Yükselen Kesik', 'Göğe Savuruş', 'Havalandıran Darbe'],
    'Yukarı doğru geniş bir kesik atar; çevresindeki düşmanları havaya fırlatır ({element}).',
    'air_launch', [6, 8], [2.0, 2.8], 'spin', 'whoosh', { radius: [2.6, 3.4], height: [3, 4] }),
  SK('ef_mizrak_ormani', ['Mızrak Ormanı', 'Yerden Temrenler', 'Kazık Hattı'],
    'Silahını toprağa saplar; önüne doğru sıra sıra {element} mızraklar yerden fışkırır.',
    'ground_spike', [7, 9], [2.6, 3.4], 'slam', 'metal', { count: [5, 7], length: [8, 11] },
    { status: { id: 'knockup', chance: 0.3, time: 0.8 } }),
  SK('ef_yorunge_kiliclar', ['Yörünge Kılıçları', 'Dönen Bıçaklar', 'Çelik Halka'],
    'Etrafında dönen hayalet kılıçlar çağırır; yaklaşan düşmanları sürekli keser ({element}).',
    'orbit', [8, 11], [2.2, 3.0], 'cast', 'metal', { count: [3, 5], radius: [1.8, 2.4], duration: [5, 7] }),
  SK('ef_kan_kesigi', ['Kan Kesiği', 'Ruh İçen Ağız', 'Susamış Kılıç'],
    'Kalıt kılıcı çevresindeki düşmanlardan güç emer; verdiği {element} hasarın bir kısmı can olarak döner.',
    'drain', [8, 11], [2.2, 3.0], 'cast', 'void', { radius: [3.0, 3.6], duration: [2.5, 3.5], lifesteal: [0.25, 0.4] },
    { status: { id: 'bleed', chance: 0.5, time: 4 } }),
  SK('ef_avci_damgasi', ['Avcı Damgası', 'Hedef Mührü', 'Kader İşareti'],
    'Hedefe {element} bir av damgası vurur; süre dolunca ya da yeterli hasar birikince damga patlar.',
    'mark', [6, 8], [2.4, 3.2], 'shoot', 'magic', { duration: [5, 7], detonate: [1.8, 2.4] }),
  SK('ef_kalkan_duvari', ['Kalkan Duvarı', 'Siper Hattı', 'Kale Kapısı'],
    'Önüne hayalet kalkanlardan bir duvar diker; duvar düşmanları ve mermilerini durdurur ({element}).',
    'wall', [9, 12], [1.6, 2.2], 'slam', 'shield', { length: [6, 8], duration: [4, 6] }),
  SK('ef_meydan_okuma', ['Meydan Okuma', 'Savaş Narası', 'Gel Bana'],
    'Kalkanına vurup meydan okur; yakındaki düşmanları kendine çeker ve onları {element} bir sarsıntıyla sersemletir.',
    'taunt', [9, 12], [1.6, 2.2], 'roar', 'roar', { radius: [5, 7], duration: [2.5, 3.5] }),
  SK('ef_ayna_kalkan', ['Ayna Kalkan', 'Geri Çeviren Siper', 'Yansıma Duruşu'],
    'Kalkanını parlatıp savunma duruşuna geçer; kısa süre gelen hasarın bir kısmını saldırgana {element} olarak geri yansıtır.',
    'reflect', [9, 12], [1.5, 2.0], 'cast', 'shield', { duration: [2, 3], frac: [0.4, 0.6] }),
  SK('ef_sancak_dik', ['Sancak Dikişi', 'Savaş Bayrağı', 'Ordu Çağrısı'],
    'Kadim sancağını toprağa diker; tüm takımın saldırı gücü bir süre artar.',
    'buff', [10, 12], [1.5, 1.6], 'roar', 'charge', { stat: 'atk', value: [0.18, 0.26], duration: [7, 9], team: true }),
  SK('ef_demir_yemin', ['Demir Yemin', 'Kadim Zırh', 'Çelik Ant'],
    'Atalarının yeminini tekrarlar; bedenini {element} parıltılı bir kalkan sarar.',
    'shield', [9, 12], [1.5, 1.6], 'cast', 'shield', { amount: [0.18, 0.26], duration: [5, 7] }),
  SK('ef_kadim_sifa', ['Kadim Şifa', 'Emanet Işığı', 'Atalardan Dua'],
    'Taşıdığı kalıttan şifa ışığı yayar; tüm takımın canını yeniler.',
    'heal', [10, 12], [1.5, 1.6], 'cast', 'heal', { amount: [0.14, 0.2], team: true }),
  SK('ef_ata_ruhlari', ['Ata Ruhları', 'Hayalet Muhafızlar', 'Eski Yoldaşlar'],
    'Eski savaş yoldaşlarının ruhlarını çağırır; iki hayalet savaşçı yanında savaşır ({element}).',
    'summon', [10, 12], [2.0, 2.6], 'summon', 'magic', { count: 2, duration: [8, 10], unit: { hp: 0.3, atk: 0.35, kind: 'clone' } }),
  SK('ef_celik_yansima', ['Çelik Yansıma', 'İkiz Kılıç', 'Silah Gölgesi'],
    'Kılıcının parıltısından kendi yansımalarını yaratır; yansımalar onun hareketlerini taklit eder ({element}).',
    'clone', [9, 12], [2.0, 2.6], 'cast', 'magic', { count: [1, 2], duration: [5, 7] }),
  SK('ef_bin_kesik', ['Bin Kesik', 'Işık Adımı', 'Görünmez Kılıç'],
    'Göz açıp kapayıncaya kadar düşmandan düşmana atlar; her birine {element} kesikler indirir.',
    'blink_strike', [8, 10], [2.8, 3.6], 'dash', 'slash', { hits: [4, 6], range: [7, 9] }),
  SK('ef_zincir_kancasi', ['Zincir Kancası', 'Esir Zinciri', 'Çeken Kanca'],
    'Kancalı zincirini fırlatıp hedef bölgedeki düşmanları yanına çeker, ardından {element} bir darbe indirir.',
    'pull', [7, 9], [2.2, 3.0], 'shoot', 'rope', { range: [7, 9], radius: [2.0, 2.6] }),
  SK('ef_tuzak_dikenleri', ['Tuzak Dikenleri', 'Rün Tuzakları', 'Gizli Temrenler'],
    'Yere {element} rünlü tuzaklar döşer; üzerine basan düşmanın altında patlarlar.',
    'mine', [8, 10], [2.4, 3.2], 'cast', 'metal', { count: [3, 4], radius: [1.8, 2.4], arm: [0.6, 0.9] },
    { status: { id: 'slow', chance: 0.6, time: 2.5 } }),
  SK('ef_zincirleme_kesik', ['Zincirleme Kesik', 'Sıçrayan Rün', 'Kılıç Yankısı'],
    'Kılıcından çıkan {element} bir kesik dalgası düşmandan düşmana sıçrar, her sıçrayışta biraz zayıflar.',
    'chain', [7, 9], [2.4, 3.2], 'cast', 'slash', { jumps: [4, 6], range: [5, 6.5], decay: [0.8, 0.88] }),
  SK('ef_kilic_isini', ['Kılıç Işını', 'Kalıt Işığı', 'Ağız Parıltısı'],
    'Kalıt silahının ağzından önüne doğru {element} bir ışın yayar.',
    'beam', [8, 11], [2.6, 3.4], 'beam', 'energy', { length: [10, 13], width: [1.2, 1.6], duration: [1.2, 1.6], ticks: [5, 7] }),
  SK('ef_suvari_hucumu', ['Süvari Hücumu', 'Mızrak Saldırısı', 'Toynak Darbesi'],
    'Uzun bir hücumla ileri dalar; yolundaki düşmanları {element} gücüyle savurur.',
    'dash', [7, 9], [2.4, 3.2], 'charge', 'hit_heavy', { dist: [8, 10], width: [2.4, 3.0] },
    { status: { id: 'knockup', chance: 0.25, time: 0.7 } }),
  SK('ef_kalkan_carpmasi', ['Kalkan Çarpması', 'Siper Darbesi', 'Tunç Vuruş'],
    'Kalkanını önündeki düşmanlara geniş bir açıyla çarpar ve onları {element} bir sarsıntıyla sersemletir.',
    'cone', [6, 8], [2.0, 2.8], 'slam', 'metal', { range: [3, 4], arc: [90, 120] },
    { status: { id: 'stun', chance: 0.45, time: 1 } }),
  SK('ef_balta_donusu', ['Balta Dönüşü', 'Oduncu Girdabı', 'Yarılan Halka'],
    'Ağır silahını üç tur döndürür; çevresindeki her şeye art arda {element} darbeler iner.',
    'aoe', [6, 8], [2.4, 3.2], 'spin', 'whoosh', { radius: [3.0, 3.6], hits: 3, interval: 0.18 }),
  SK('ef_ors_darbesi', ['Örs Darbesi', 'Çekiç İnişi', 'Gürz Sarsıntısı'],
    'Silahını var gücüyle yere indirir; geniş bir alanda {element} bir sarsıntı düşmanları havaya kaldırır.',
    'aoe', [7, 9], [2.6, 3.4], 'slam', 'hit_heavy', { radius: [3.6, 4.4] },
    { status: { id: 'knockup', chance: 0.4, time: 0.8 } }),
  SK('ef_kartal_dalisi', ['Kartal Dalışı', 'Gökten Mızrak', 'Pike Saldırısı'],
    'Göğe yükselip mızrağı önde, hedefin üzerine pike yapar; iniş anında {element} bir patlama olur.',
    'fly_dive', [8, 10], [2.8, 3.6], 'leap', 'hit_heavy', { height: [5, 7], radius: [3.0, 3.6] }),
  SK('ef_cark_firlatis', ['Çark Fırlatış', 'Dönen Disk', 'Kılçık Çarkı'],
    'Hedefleri kendiliğinden kovalayan keskin çarklar fırlatır ({element}).',
    'projectile', [6, 8], [2.2, 3.0], 'shoot', 'metal', { count: [2, 3], spread: [20, 30], speed: [18, 22], homing: true, kind: 'blade' }),
  SK('ef_celik_hortum', ['Çelik Hortum', 'Bıçak Anaforu', 'Kılıç Burgacı'],
    'Hayalet kılıçlardan bir anafor yaratır; anafor düşmanları içine çekip {element} kesiklerle öğütür.',
    'vortex', [9, 12], [2.4, 3.2], 'spin', 'whoosh', { radius: [3.5, 4.2], duration: [2.2, 3.0], pull: [5, 7] }),
  SK('ef_yemin_halkasi', ['Mühür Çemberi', 'Yemin Halkası', 'Kutsal Toprak'],
    'Toprağa kadim bir mühür çizer; çemberde kalan düşmanlar yavaşlar ve sürekli {element} hasarı alır.',
    'zone', [8, 11], [2.2, 3.0], 'slam', 'magic', { radius: [3.0, 3.8], duration: [4, 6], ticks: [6, 8], slow: 0.3 }),
  SK('ef_usta_odagi', ['Usta Odağı', 'Keskin Göz', 'Silah Ustalığı'],
    'Nefesini tutup silahıyla bütünleşir; bir süre kritik vuruş şansı büyük ölçüde artar.',
    'buff', [9, 12], [1.5, 1.6], 'roar', 'charge', { stat: 'crit', value: [18, 26], duration: [6, 8] }),
  SK('ef_ani_belirme', ['Ani Beliriş', 'Arkadan Vuruş', 'Gölge Adımı Kesiği'],
    'Göz açıp kapayana dek ileri ışınlanır ve belirdiği yerde geniş bir {element} kesik atar.',
    'teleport', [6, 8], [2.4, 3.2], 'dash', 'slash', { dist: [6, 8], then: { type: 'cone', range: 3.5, arc: 140 } }),
  SK('ef_kilic_yildirimi', ['Kılıç Yıldırımı', 'Gök Hükmü', 'Çağrılan Darbeler'],
    'Kılıcını göğe kaldırır; çevresindeki düşmanların üzerine art arda {element} darbeler iner.',
    'storm', [8, 11], [2.6, 3.4], 'cast', 'thunder', { radius: [4, 5], strikes: [5, 7], interval: [0.15, 0.22] }),
  SK('ef_dusen_kiliclar', ['Düşen Kılıçlar', 'Silah Sağanağı', 'Çelik Dolu'],
    'Hedef bölgeye gökten {element} parıltılı hayalet silahlar yağdırır.',
    'barrage', [8, 10], [2.6, 3.4], 'summon', 'metal', { count: [8, 10], radius: [3.5, 4.2], interval: [0.07, 0.1] }),
  SK('ef_hilal_kesik', ['Hilal Kesik', 'Ufuk Biçen', 'Yay Ağzı'],
    'Silahından çıkan hilal biçimli {element} bir ışığı önünde geniş bir yay çizerek süpürür.',
    'beam_sweep', [8, 10], [2.6, 3.4], 'beam', 'slash', { length: [8, 10], width: [1.0, 1.3], arc: [90, 120], duration: [0.8, 1.1] }),
  SK('ef_mizrak_carki', ['Mızrak Çarkı', 'Savunma Pervanesi', 'Dönen Sap'],
    'Olduğu yerde mızrağını pervane gibi döndürür; yaklaşanları {element} darbelerle geri iter.',
    'whirl', [6, 8], [2.2, 3.0], 'spin', 'whoosh', { radius: [2.4, 3.0], duration: [1.2, 1.6], move: false }),
  SK('ef_zirh_kiran', ['Zırh Kıran', 'Üçlü Yarık', 'Perçin Söken'],
    'Önündeki düşmanlara art arda üç {element} vuruş indirir; zırhlarını parçalar.',
    'cone', [6, 8], [2.4, 3.2], 'charge', 'slash', { range: [4, 5], arc: [50, 70], hits: 3 },
    { status: { id: 'armorbreak', chance: 0.6, time: 5 } }),
  SK('ef_seken_kilic', ['Uçan Kılıç', 'Seken Ağız', 'Dönüşlü Atış'],
    'Kılıcını dönerek fırlatır; kılıç düşmanlar arasında seker ve sahibine geri döner ({element}).',
    'ricochet', [6, 8], [2.2, 3.0], 'shoot', 'slash', { bounces: [3, 4], speed: [24, 28] },
    { status: { id: 'bleed', chance: 0.35, time: 4 } }),
  SK('ef_hukum_muhru', ['Hüküm Mührü', 'Yargı Damgası', 'Son Söz'],
    'Hedefi {element} bir mühürle damgalar; mühür patladığında ağır hasar verir ve hedefi zayıflatır.',
    'mark', [7, 9], [2.6, 3.4], 'cast', 'magic', { duration: [4, 5], detonate: [2.4, 3.0] },
    { status: { id: 'weaken', chance: 0.5, time: 4 } }),
  SK('ef_sancak_golgesi', ['Sancak Gölgesi', 'Birlik Siperi', 'Bayrak Altında'],
    'Sancağını dalgalandırır; tüm takımı koruyucu bir kalkanla sarar.',
    'shield', [10, 12], [1.5, 1.6], 'roar', 'shield', { amount: [0.12, 0.16], duration: [5, 6], team: true }),
];

// ---------------------------------------------------------------- ultiler (20)
const ULTS = [
  UL('ef_u_bin_kilic', ['Bin Kılıç Yağmuru', 'Gökten İnen Ordu', 'Çelik Kıyamet'],
    'ULTİ: Gökyüzünü kadim silahlarla doldurur; geniş bir alana bin {element} kılıç yağar.',
    'rain', [22, 26], [6.5, 8.0], 'summon', 'ult', { radius: [5, 6], count: [22, 30], duration: [2.4, 3.0] }),
  UL('ef_u_son_hukum', ['Son Hüküm', 'Efsane Kesiği', 'Ölümsüz Akış'],
    'ULTİ: Zaman durmuş gibi sahada belirip kaybolur; her düşmana art arda {element} kesikler indirir ve kınına dönen kılıçla hepsini bitirir.',
    'blink_strike', [22, 26], [7.0, 8.6], 'dash', 'ult', { hits: [10, 14], range: [10, 12] }),
  UL('ef_u_ata_ordusu', ['Ata Ordusu', 'Kadim Lejyon', 'Uyanan Sancaklar'],
    'ULTİ: Unutulmuş kahramanların ruhlarını savaş alanına çağırır; hayalet bir birlik onun yanında savaşır ({element}).',
    'summon', [24, 28], [5.5, 7.0], 'summon', 'ult', { count: [3, 4], duration: [10, 12], unit: { hp: 0.35, atk: 0.45, kind: 'clone' } }),
  UL('ef_u_kral_sancagi', ['Kral Sancağı', 'Zafer Bayrağı', 'Ebedi Alay'],
    'ULTİ: Atalardan kalma kral sancağını açar; tüm takımın saldırı gücü uzun süre büyük ölçüde artar.',
    'buff', [22, 26], [1.6, 1.8], 'roar', 'ult', { stat: 'atk', value: [0.35, 0.45], duration: [9, 11], team: true }),
  UL('ef_u_dunya_yaran', ['Dünya Yaran', 'Kıta Kesiği', 'Fay Hükmü'],
    'ULTİ: Silahını iki eliyle toprağa gömer; ufka kadar uzanan devasa bir {element} şok dalgası her şeyi yarar.',
    'shockwave', [22, 26], [7.0, 8.4], 'slam', 'ult', { length: [16, 20], width: [3, 4], speed: [16, 20] }),
  UL('ef_u_kalit_uyanisi', ['Kalıt Uyanışı', 'Efsane Bedeni', 'Kadim Zırh Uyanışı'],
    'ULTİ: Kalıt zırhı tamamen uyanır; kahraman büyür, saldırı ve savunma gücü uzun süre artar ({element} aura).',
    'transform', [24, 28], [5.0, 6.5], 'roar', 'ult', { duration: [10, 12], atk: [0.35, 0.5], def: [0.25, 0.35], scale: [1.2, 1.35] }),
  UL('ef_u_kilic_taci', ['Kılıç Tacı', 'Çelik Yörünge', 'Dönen Lejyon'],
    'ULTİ: Başının üstünde bir kılıç tacı belirir; taçtaki {element} kılıçlar çevresinde dönerek her şeyi keser.',
    'orbit', [22, 26], [6.0, 7.6], 'cast', 'ult', { count: [6, 8], radius: [2.4, 3.0], duration: [8, 10] }),
  UL('ef_u_ufuk_kesigi', ['Ufuk Kesiği', 'Güneş Ağzı', 'Hilal Kıyameti'],
    'ULTİ: Silahının ağzından dev bir {element} hilal çıkar ve önündeki tüm alanı yarım daire çizerek süpürür.',
    'beam_sweep', [22, 26], [7.0, 8.4], 'beam', 'ult', { length: [14, 18], width: [2.0, 2.6], arc: [160, 220], duration: [1.4, 1.8] }),
  UL('ef_u_mizrak_firtinasi', ['Mızrak Fırtınası', 'Gök Mızrakları', 'Cennet Temrenleri'],
    'ULTİ: Gökten düşmanların üzerine durmaksızın {element} mızraklar iner.',
    'storm', [22, 26], [6.8, 8.2], 'cast', 'ult', { radius: [6, 7], strikes: [12, 16], interval: [0.1, 0.14] }),
  UL('ef_u_kalit_dirilisi', ['Kalıt Dirilişi', 'Sancak Altında Diriliş', 'Ebedi Yemin'],
    'ULTİ: Kadim kalıt, düşmüş yoldaşları yeniden ayağa kaldırır ve tüm takımı bir miktar iyileştirir.',
    'revive', [26, 30], [1.6, 2.0], 'summon', 'ult', { hp: [0.35, 0.5] }),
  UL('ef_u_gok_cokusu', ['Gök Çöküşü', 'Kartal Kıyameti', 'Yıldız İnişi'],
    'ULTİ: Bulutların üstüne yükselir ve bir göktaşı gibi hedefe çakılır; iniş noktasında devasa bir {element} patlama olur.',
    'fly_dive', [22, 26], [7.2, 8.8], 'leap', 'ult', { height: [9, 12], radius: [5, 6] }),
  UL('ef_u_ufuk_oku', ['Ufuk Oku', 'Son Temren', 'Dağları Aşan Ok'],
    'ULTİ: Kalıt yayını tüm gücüyle gerer; uzun bir yüklemenin ardından haritayı boydan boya geçen {element} bir ok salar.',
    'charge_shot', [22, 26], [7.6, 9.0], 'charge', 'ult', { charge: [1.0, 1.4], width: [2.4, 3.0], length: [22, 28] }),
  UL('ef_u_kadim_an', ['Kadim An', 'Donan Savaş', 'Destan Sessizliği'],
    'ULTİ: Kalıtın kadim gücüyle savaş alanı bir anlığına donar; çevresindeki düşmanlar kıpırdayamaz ve {element} hasar alır.',
    'timestop', [24, 28], [5.0, 6.4], 'roar', 'ult', { radius: [7, 9], duration: [2.5, 3.2] }),
  UL('ef_u_celik_kasirga', ['Çelik Kasırga', 'Ölüm Pervanesi', 'Savaş Tufanı'],
    'ULTİ: Silahını durmaksızın döndüren bir kasırgaya dönüşür; savaş alanında dolaşarak {element} kesikler saçar.',
    'whirl', [22, 26], [6.8, 8.2], 'spin', 'ult', { radius: [3.8, 4.6], duration: [3.0, 3.8], move: true }),
  UL('ef_u_run_zinciri', ['Rün Zinciri', 'Kılıç Ağı', 'Sonsuz Yankı'],
    'ULTİ: Kılıcındaki tüm rünleri serbest bırakır; {element} bir zincir neredeyse hiç zayıflamadan sahadaki her düşmana sıçrar.',
    'chain', [22, 26], [6.6, 8.0], 'cast', 'ult', { jumps: [10, 14], range: [7, 8], decay: [0.9, 0.95] }),
  UL('ef_u_mizrak_seddi', ['Mızrak Seddi', 'Demir Orman', 'Kazıklı Vadi'],
    'ULTİ: Önündeki uzun bir hattan yüzlerce {element} mızrak yerden fışkırır ve düşmanları havaya savurur.',
    'ground_spike', [22, 26], [7.0, 8.4], 'slam', 'ult', { count: [12, 16], length: [14, 18] },
    { status: { id: 'knockup', chance: 0.6, time: 1 } }),
  UL('ef_u_kusatma_yagmuru', ['Kuşatma Yağmuru', 'Mancınık Gecesi', 'Ok Bulutu'],
    'ULTİ: Hayalet bir okçu birliğine işaret verir; hedef bölge {element} ok ve mızrak bulutuyla dövülür.',
    'barrage', [22, 26], [6.8, 8.2], 'shoot', 'ult', { count: [18, 24], radius: [5, 6], interval: [0.05, 0.07] }),
  UL('ef_u_efsane_inisi', ['Efsane İnişi', 'Taç Darbesi', 'Göktaşı Kılıç'],
    'ULTİ: Uzun bir sıçrayışla hedefin üzerine iner; silahı toprağa değdiği anda geniş bir {element} patlama yaşanır.',
    'leap', [22, 26], [7.0, 8.6], 'leap', 'ult', { dist: [9, 11], radius: [5.5, 6.5] }),
  UL('ef_u_destan_yansimalari', ['Destan Yansımaları', 'Yedi Kılıç Gölgesi', 'Kahraman Çoğalması'],
    'ULTİ: Destanlardaki eski hâllerinin yansımalarını çağırır; her biri {element} silahlarla saldırır.',
    'clone', [24, 28], [5.6, 7.0], 'summon', 'ult', { count: [3, 4], duration: [8, 10] }),
  UL('ef_u_kalit_isini', ['Kalıt Işını', 'Mühür Patlaması', 'Ebedi Parıltı'],
    'ULTİ: Kalıt silahını öne uzatır; içindeki tüm güç uzun ve kalın bir {element} ışın olarak boşalır.',
    'beam', [22, 26], [7.6, 9.0], 'beam', 'ult', { length: [18, 22], width: [2.4, 3.0], duration: [2.2, 2.8], ticks: [9, 12] }),
];

// ---------------------------------------------------------------- pasifler (18)
const PASSIVES = [
  { name: 'Silah Ustası', desc: 'Yılların disiplini saldırı gücünü %10 artırır.', stat: { atk: 0.1 } },
  { name: 'Kadim Zırh', desc: 'Ataların zırhı savunmayı %12 artırır.', stat: { def: 0.12 } },
  { name: 'Keskin Ağız', desc: 'Hiç körelmeyen kalıt kılıcı kritik şansını 6 artırır.', stat: { crit: 6 } },
  { name: 'Yenilmez Yemin', desc: 'Bozulmayan yemin can havuzunu %10 büyütür.', stat: { hp: 0.1 } },
  { name: 'Süvari Bileği', desc: 'Hafif adımlar hızı %8, saldırıyı %4 artırır.', stat: { spd: 0.08, atk: 0.04 } },
  { name: 'Sancak Taşıyıcı', desc: 'Sancağın gölgesi can ve savunmayı %6 artırır.', stat: { hp: 0.06, def: 0.06 } },
  { name: 'Avcı Gözü', desc: 'Uzaktan bile zayıf noktayı görür: kritik şansı 4, saldırı %5 artar.', stat: { crit: 4, atk: 0.05 } },
  { name: 'Tunç Yürek', desc: 'Korkuyu tanımaz; can %8, saldırı %4 artar.', stat: { hp: 0.08, atk: 0.04 } },
  { name: 'Destanların Mirası', desc: 'Atalarının bilgisi tüm değerlerini biraz artırır.', stat: { atk: 0.04, def: 0.04, hp: 0.04 } },
  { name: 'Kalkan Duvarı', desc: 'Kalkanı hiç indirmez; savunma %15 artar ama hız %3 azalır.', stat: { def: 0.15, spd: -0.03 } },
  { name: 'Ölümcül Disiplin', desc: 'Her vuruş ölçülüdür: kritik şansı 8 artar.', stat: { crit: 8 } },
  { name: 'Rün İşlemeli Kabza', desc: 'Kabzadaki rünler saldırıyı %7, kritik şansını 3 artırır.', stat: { atk: 0.07, crit: 3 } },
  { name: 'Kartal Adımı', desc: 'Savaş alanında süzülür gibi hareket eder: hız %10 artar.', stat: { spd: 0.1 } },
  { name: 'Demir İrade', desc: 'Kırılmayan irade can havuzunu %7, savunmayı %5 artırır.', stat: { hp: 0.07, def: 0.05 } },
  { name: 'Kalıt Bağı', desc: 'Kalıtla kurulan bağ saldırıyı %8, hızı %3 artırır.', stat: { atk: 0.08, spd: 0.03 } },
  { name: 'Eski Çağ Demirciliği', desc: 'Kadim ustaların dövdüğü silah ve zırh: saldırı ve savunma %6.', stat: { atk: 0.06, def: 0.06 } },
  { name: 'Son Savunma Hattı', desc: 'Geri adım atmaz: can %12 artar.', stat: { hp: 0.12 } },
  { name: 'Usta Okçu', desc: 'Nefesini tutar ve bırakır: kritik şansı 5, hız %5 artar.', stat: { crit: 5, spd: 0.05 } },
];

// ---------------------------------------------------------------- kostüm temaları (9 kademe × 9)
const THEMES = {
  gelismis: [
    T(['Gümüş Zırh', 'Cilalı Zırh', 'Usta Zırhı'], 'Ağır gümüş plakalar, şövalye miğferi ve uzun pelerinle güçlendirilmiş savaş takımı.',
      { addParts: [P('helmet_knight', 'secondary'), P('armor_heavy', 'secondary'), P('cape_long', 'primary')], colors: { secondary: '#cbd5e1' } },
      { def: 0.05, hp: 0.03 }),
    T(['Okçu Yeleği', 'Avcı Kuşamı'], 'Hafif deri zırh, sırtında ok kılıfı ve uzun atkı; hız için hafifletilmiş.',
      { heightMul: 0.98, addParts: [P('armor_light', 'secondary'), P('quiver', 'accent'), P('scarf_long', 'primary')], removeParts: ['armor_heavy', 'cape_long'] },
      { spd: 0.04, crit: 2 }, { anim: 'gunner' }),
    T(['Sancaktar Takımı', 'Alay Kuşamı'], 'Göğsünde arma, omuzlarda plakalar ve belde savaş kuşağı; sancak taşıyıcılara özel.',
      { addParts: [P('tabard', 'primary'), P('shoulder_pads', 'accent'), P('sash', 'accent')] }, { atk: 0.03, def: 0.03 }),
    T(['Kılıç Ustası Kıyafeti', 'Disiplin Giysisi'], 'Katmanlı savaşçı zırhı, sırtında kın ve rünlü bilezikler.',
      { addParts: [P('samurai_armor', 'primary'), P('sheath_back', 'secondary'), P('bracers_rune', 'glow', { glow: true })], hair: 'ponytail' },
      { atk: 0.04, crit: 2 }, { anim: 'swords' }),
    T(['Kale Muhafızı', 'Burç Bekçisi'], 'Dev kule kalkanı, ağır bacak zırhı ve kapalı miğferle iriyarı bir muhafız.',
      { body: 'heavy', heightMul: 1.06, addParts: [P('shield_tower', 'secondary'), P('leg_armor', 'secondary'), P('helmet_full', 'secondary')] },
      { def: 0.06, hp: 0.04 }, { anim: 'heavy' }),
    T(['Bozkır Süvarisi', 'Atlı Okçu Kuşamı'], 'Kürk yaka, kemer, sırt kemerli koşum ve kısa saç; uzun yollara hazır.',
      { addParts: [P('fur_collar', 'hair'), P('harness', 'secondary'), P('belt', 'accent')], hair: 'braid' }, { spd: 0.05 }),
    T(['Rün Demircisi', 'Örs Ustası'], 'Göğsüne rünler kazınmış, ellerinde ağır eldivenler; silahını kendi dövmüş.',
      { addParts: [P('chest_runes', 'glow', { glow: true }), P('gauntlets', 'secondary', { side: 'both' }), P('hammer', 'secondary')] },
      { atk: 0.05 }),
    T(['Gece Nöbeti', 'Sessiz Muhafız'], 'Koyu kukuleta, yırtık pelerin ve parlayan gözler; geceleri sınırları korur.',
      { addParts: [P('hood', 'primary'), P('cape_tattered', 'primary'), P('eyes_glow', 'glow', { glow: true })], colors: { primary: 'light:-0.2' } },
      { crit: 3, spd: 0.02 }),
    T(['Çift Ağız Kuşamı', 'İkiz Bıçak Takımı'], 'Hafif zırh, çapraz kemerler ve iki ağızlı bıçaklar; hız ve akış üzerine kurulu.',
      { addParts: [P('armor_light', 'secondary'), P('twin_blades', 'secondary', { side: 'both' }), P('boots_spike', 'secondary')], removeParts: ['shield_tower'] },
      { atk: 0.03, spd: 0.03 }, { anim: 'acrobat' }),
  ],
  efsanevi: [
    T(['Altın Kalıt', 'Kral Zırhı', 'Taçlı Efsane'], 'Saf altından dövülmüş zırh, dikenli taç ve parıldayan kral kılıcı.',
      { addParts: [P('crown_spikes', 'accent', { glow: true }), P('armor_heavy', 'accent'), P('greatsword', 'accent', { glow: true }), P('cape_long', 'primary')],
        colors: { accent: '#e5c158', glow: '#fff1a8' } },
      { atk: 0.06, def: 0.04 }, { fxColor: '#ffd36b' }),
    T(['Yıldız Okçusu', 'Göksel Yay'], 'Işıktan bir yay, tüylü pelerin ve alnında ince bir bant; okları yıldız gibi parlar.',
      { addParts: [P('energy_bow', 'glow', { glow: true }), P('cloak_feather', 'secondary'), P('visor_band', 'glow', { glow: true })], removeParts: ['greatsword', 'shield_tower'] },
      { crit: 4, atk: 0.04 }, { fxColor: '#bae6fd', anim: 'gunner' }),
    T(['Ejder Avcısı', 'Pul Zırh'], 'Boynuzlu miğfer, dikenli omuzluklar ve dev balta; ejderhaları avlamak için dövülmüş.',
      { body: 'brute', heightMul: 1.08, addParts: [P('horns_long', 'accent'), P('shoulder_spikes', 'secondary'), P('axe', 'secondary', { size: 1.3 })] },
      { atk: 0.05, hp: 0.05 }, { fxColor: '#ff8c42', anim: 'heavy' }),
    T(['Şafak Mızrağı', 'Güneş Süvarisi'], 'Işık saçan sancaklı mızrak, kanatlı omuzluklar ve beyaz-altın tabard.',
      { addParts: [P('banner_spear', 'accent', { glow: true }), P('shoulder_wings', 'secondary'), P('tabard', 'secondary'), P('fx_light_rays', 'glow', { glow: true })],
        colors: { secondary: '#f5f5f4', glow: '#fff3b0' } },
      { atk: 0.05, def: 0.03 }, { fxColor: '#fff3b0' }),
    T(['Kadim Muhafız', 'Mühürlü Kalkan'], 'Rünlerle kaplı kule kalkanı, ağır zırh ve başının üstünde çifte hale.',
      { addParts: [P('shield_tower', 'accent'), P('chest_runes', 'glow', { glow: true }), P('crown_halo_double', 'glow', { glow: true })] },
      { def: 0.08 }, { fxColor: '#a5f3fc' }),
    T(['Üç Dişli Hükümdar', 'Deniz Kalıtı'], 'Deniz kabuğu desenli zırh, üç dişli mızrak ve yüzgeçli miğfer.',
      { addParts: [P('trident', 'accent', { glow: true }), P('head_fins', 'secondary'), P('armor_light', 'secondary')], colors: { primary: '#0c4a6e', glow: '#67e8f9' } },
      { atk: 0.04, hp: 0.04 }, { fxColor: '#67e8f9' }),
    T(['Kızıl Yemin', 'Kan Sancağı'], 'Kızıl pelerin, siyah zırh ve teber; bir yeminin bedelini taşır.',
      { addParts: [P('halberd', 'secondary'), P('cape_long', '#9f1239'), P('helmet_samurai', 'primary')], colors: { primary: '#1c1917', accent: '#dc2626' } },
      { atk: 0.07 }, { fxColor: '#ff4d4d' }),
    T(['Ormanın Kalıtı', 'Yaprak Muhafızı'], 'Sivri kulaklar, yaprak pelerin ve canlı ağaçtan oyulmuş bir yay.',
      { addParts: [P('ears_elf', 'skin'), P('bow', 'secondary'), P('fx_leaves', 'glow'), P('cape', '#166534')], colors: { glow: '#a7f3d0' } },
      { spd: 0.04, crit: 3 }, { fxColor: '#86efac', anim: 'gunner' }),
    T(['Kırık Taç', 'Sürgün Kral'], 'Yırtık pelerin, eski bir taç ve hâlâ keskin bir kral kılıcı; tahtını geri almak için döndü.',
      { addParts: [P('crown', 'accent'), P('cape_tattered', 'primary'), P('sword', 'accent', { glow: true }), P('beard', 'hair')] },
      { atk: 0.05, crit: 2 }, { fxColor: '#e8d9a8' }),
  ],
  kozmik: [
    T(['Yıldız Dövmesi', 'Göksel Örs'], 'Zırhı yıldız tozundan dövülmüş; göğsünde üçlü çekirdek, tepesinde yıldız tacı.',
      { addParts: [P('chest_core_tri', 'glow', { glow: true }), P('fx_star_crown', 'glow', { glow: true }), P('nebula_body', 'glow', { glow: true })],
        colors: { primary: '#1e1b4b', glow: '#c4b5fd' } },
      { atk: 0.06, hp: 0.04 }, { fxColor: '#c4b5fd' }),
    T(['Takımyıldız Mızrağı', 'Gök Atlısı'], 'Kristal omuzluklar, yıldızlarla parlayan mızrak ve arkasında dönen bir halka.',
      { addParts: [P('spear', 'glow', { glow: true }), P('shoulder_crystal', 'glow', { glow: true }), P('back_ring', 'glow', { glow: true })] },
      { atk: 0.05, spd: 0.04 }, { fxColor: '#a5b4fc' }),
    T(['Bulutsu Kalkan', 'Galaksi Siperi'], 'Kalkanı bir bulutsu gibi parlar; çevresinde yıldızlar ve yüzen plakalar döner.',
      { addParts: [P('shield_energy', 'glow', { glow: true }), P('stars_sparkle', 'glow', { glow: true }), P('plates_orbit', 'secondary')] },
      { def: 0.08, hp: 0.03 }, { fxColor: '#93c5fd' }),
    T(['Kuyruklu Yıldız Okçusu', 'Meteor Yayı'], 'Enerjiden bir yay, kristal kanatlar ve uzayın derinliğini yansıtan bir göz bandı.',
      { addParts: [P('energy_bow', 'glow', { glow: true }), P('wings_crystal', 'glow', { glow: true }), P('visor_band', 'glow', { glow: true })], removeParts: ['shield_tower', 'greatsword'] },
      { crit: 5, atk: 0.03 }, { fxColor: '#f0abfc', anim: 'gunner' }),
    T(['Kara Delik Kılıcı', 'Sonsuzluk Ağzı'], 'Işığı yutan bir kılıç, boşluk aurası ve gözlerinden sızan mor parıltı.',
      { addParts: [P('void_sword', 'glow', { glow: true }), P('fx_void_aura', 'glow', { glow: true }), P('eyes_glow', 'glow', { glow: true })],
        colors: { primary: '#0a0a0a', glow: '#a78bfa' } },
      { atk: 0.08 }, { fxColor: '#a78bfa' }),
    T(['Gök Demircisi', 'Yıldız Örsü'], 'Dev bir göksel çekiç, ağır eldiven ve kozmik kıvılcımlar saçan bir zırh.',
      { body: 'heavy', heightMul: 1.06, addParts: [P('hammer', 'glow', { glow: true, size: 1.3 }), P('gauntlet_big', 'secondary'), P('fx_sparks', 'glow', { glow: true })] },
      { atk: 0.05, def: 0.04 }, { fxColor: '#fde68a', anim: 'heavy' }),
    T(['Yıldız Hilali', 'Ay Orakçısı'], 'Çift ağızlı bir tırpan, uzun pelerin ve başının arkasında ay halkası.',
      { addParts: [P('scythe_double', 'glow', { glow: true }), P('cape_long', 'primary'), P('halo', 'glow', { glow: true })] },
      { atk: 0.05, crit: 3 }, { fxColor: '#e0f2fe' }),
    T(['Galaktik Sancak', 'Evren Alayı'], 'Sancaklı mızrak, holografik pelerin ve tepesinde çifte hale; yıldızlar arası bir ordunun sancaktarı.',
      { addParts: [P('banner_spear', 'glow', { glow: true }), P('cape_holo', 'glow', { glow: true }), P('crown_halo_double', 'glow', { glow: true })] },
      { atk: 0.04, hp: 0.05 }, { fxColor: '#7dd3fc' }),
    T(['Göktaşı Gürzü', 'Kuyruklu Ezici'], 'Göktaşından gürz, lav çatlaklı zırh ve dev bedeni saran yıldız tozu.',
      { body: 'giant', heightMul: 1.12, addParts: [P('mace', 'secondary', { size: 1.4 }), P('lava_cracks', 'glow', { glow: true }), P('stars_sparkle', 'glow', { glow: true })] },
      { hp: 0.06, atk: 0.04 }, { fxColor: '#fb923c', anim: 'heavy' }),
  ],
  alt_evren: [
    T(['Korsan Kaptan', 'Fırtına Kaptanı'], 'Başka bir evrende denizleri yöneten kaptan: uzun atkı, kemer, kılıç-tabanca ve kahverengi pelerin.',
      { addParts: [P('scarf_long', 'accent'), P('gun_blade', 'secondary'), P('belt', 'secondary'), P('cape', '#7c2d12')], removeParts: ['helmet_knight', 'helmet_full'], hair: 'long' },
      { atk: 0.04, spd: 0.03 }, { anim: 'acrobat' }),
    T(['Buz Diyarı Şövalyesi', 'Kar Yemini'], 'Ebedi kışın evreninde dövülmüş buz zırhı; omuzlarında kristaller, çevresinde soğuk aura.',
      { addParts: [P('shoulder_crystal', 'glow', { glow: true }), P('fx_ice_aura', 'glow', { glow: true }), P('helmet_knight', 'secondary')],
        colors: { primary: '#e0f2fe', secondary: '#7dd3fc', glow: '#bae6fd' } },
      { def: 0.05, hp: 0.04 }, { fxColor: '#7dd3fc' }),
    T(['Çöl Gezgini', 'Kum Kılıcı'], 'Güneşin hiç batmadığı bir dünyada: sarık gibi kukuleta, kuşak ve çifte bıçak.',
      { addParts: [P('hood', '#d6b47a'), P('sash', 'accent'), P('twin_blades', 'secondary', { side: 'both' })], colors: { primary: '#c2a26b' } },
      { spd: 0.05, crit: 2 }, { anim: 'acrobat' }),
    T(['Buhar Şövalyesi', 'Dişli Zırh'], 'Buharla çalışan bir dünyanın şövalyesi: sırt boruları, gözlük ve dev çekiç.',
      { addParts: [P('tubes_back', 'secondary'), P('goggles', 'accent'), P('hammer', 'secondary'), P('armor_heavy', '#78350f')] },
      { def: 0.04, atk: 0.04 }, { anim: 'heavy' }),
    T(['Kara Şövalye', 'Ters Yemin'], 'Yeminini bozmuş bir evrendeki hâli: kafatası miğfer, yırtık pelerin ve gölgeli kılıç.',
      { addParts: [P('skull_helm', 'secondary'), P('cape_tattered', '#18181b'), P('void_sword', 'glow', { glow: true })],
        colors: { primary: '#18181b', glow: '#ef4444' } },
      { atk: 0.07 }, { fxColor: '#ef4444' }),
    T(['Bahçe Muhafızı', 'Çiçek Kılıcı'], 'Barışçıl bir evrende bahçeleri koruyan muhafız: yaprak pelerin, çiçek yaprakları ve ince kılıç.',
      { addParts: [P('cape', '#15803d'), P('fx_petals', 'glow', { glow: true }), P('katana', 'secondary')], colors: { glow: '#f9a8d4' }, hair: 'bun' },
      { hp: 0.04, spd: 0.03 }, { fxColor: '#f9a8d4', anim: 'swords' }),
    T(['Kurt Kabile Reisi', 'Pençe Sancağı'], 'Vahşi bir evrenin kabile reisi: kurt miğferi, kürk yaka ve kemik tırpan.',
      { body: 'brute', addParts: [P('helmet_wolf', 'hair'), P('fur_collar', 'hair'), P('scythe', 'secondary')], hair: 'mane' },
      { atk: 0.05, hp: 0.03 }, { anim: 'brawler' }),
    T(['Gölge Tarikat Kaçağı', 'Maskeli Usta'], 'Tarikattan kaçan bir silah ustasının evreni: oni maskesi, atkı ve çifte kılıç.',
      { addParts: [P('mask_oni', 'accent'), P('scarf_long', 'primary'), P('twin_blades', 'secondary', { side: 'both' })] },
      { crit: 4, atk: 0.03 }, { fxColor: '#f87171', anim: 'swords' }),
    T(['Lav Diyarı Fatihi', 'Kor Zırh'], 'Volkanlarla dolu bir dünyada: lav çatlaklı zırh, boynuzlu miğfer ve kor saçan balta.',
      { addParts: [P('lava_cracks', 'glow', { glow: true }), P('horns_ram', 'secondary'), P('axe', 'secondary'), P('fx_ember_float', 'glow', { glow: true })],
        colors: { glow: '#ff7a2f' } },
      { atk: 0.06 }, { fxColor: '#ff7a2f' }),
  ],
  gelecek: [
    T(['Plazma Şövalye', 'Neon Yemin'], 'Bin yıl sonra: tam kapalı teknolojik miğfer, enerji kalkanı ve plazma ağızlı kılıç.',
      { addParts: [P('helmet_tech_full', 'secondary'), P('shield_energy', 'glow', { glow: true }), P('glow_lines', 'glow', { glow: true }), P('void_sword', 'glow', { glow: true })],
        colors: { secondary: '#cbd5e1', glow: '#22d3ee' } },
      { atk: 0.05, def: 0.04 }, { fxColor: '#22d3ee' }),
    T(['Lazer Okçu', 'Foton Yayı'], 'Geleceğin okçusu: teknolojik kukuleta, enerji yayı ve kanat iticili botlar.',
      { addParts: [P('hood_tech', 'primary'), P('energy_bow', 'glow', { glow: true }), P('boots_wing', 'secondary')], removeParts: ['shield_tower', 'greatsword'] },
      { crit: 4, spd: 0.03 }, { fxColor: '#67e8f9', anim: 'gunner' }),
    T(['Mekanik Sancaktar', 'Siber Alay'], 'Mekanik kanatlar, holografik pelerin ve dijital bir sancak taşıyan geleceğin önderi.',
      { addParts: [P('wings_mech2', 'secondary'), P('cape_holo', 'glow', { glow: true }), P('banner_spear', 'glow', { glow: true })] },
      { atk: 0.04, hp: 0.04 }, { fxColor: '#7dd3fc', anim: 'flyer' }),
    T(['Kılıç-Tüfek Ustası', 'Melez Silahşor'], 'Kılıçla tüfeği birleştiren geleceğin silah ustası; vizör ve kıvılcımlar saçan zırh.',
      { addParts: [P('gun_blade', 'secondary'), P('helmet_visor', 'secondary'), P('fx_sparks', 'glow', { glow: true })] },
      { atk: 0.05, crit: 2 }, { fxColor: '#fbbf24', anim: 'gunner' }),
    T(['Kuşatma Zırhı X', 'Demir Kale'], 'Omuz topları ve dev kalkanıyla yürüyen bir kale; ağır teknolojik zırh.',
      { body: 'heavy', heightMul: 1.08, addParts: [P('cannon_shoulder', 'secondary'), P('shield_tower', 'secondary'), P('armor_heavy', 'secondary')] },
      { def: 0.07, hp: 0.03 }, { fxColor: '#fb923c', anim: 'heavy' }),
    T(['Kod Kılıcı', 'Dijital Hayalet'], 'Gövdesinden kod yağan, glitch parıltılı bir dijital savaşçı; ağzı ışıktan katana.',
      { addParts: [P('fx_code_rain', 'glow', { glow: true }), P('fx_glitch', 'glow', { glow: true }), P('katana', 'glow', { glow: true })], colors: { glow: '#4ade80' } },
      { spd: 0.04, crit: 3 }, { fxColor: '#4ade80', anim: 'swords' }),
    T(['Yörünge Muhafızı', 'Uydu Zırhı'], 'Etrafında dönen zırh plakaları, jet botlar ve enerji çakramı.',
      { addParts: [P('plates_orbit', 'secondary'), P('jet_boots', 'glow', { glow: true }), P('chakram', 'glow', { glow: true })] },
      { def: 0.04, spd: 0.04 }, { fxColor: '#a5b4fc', anim: 'acrobat' }),
    T(['Krom Gladyatör', 'Arena Yıldızı'], 'Geleceğin arenalarında parlayan gladyatör: krom zırh, devasa eldiven ve ışıklı vizör bandı.',
      { addParts: [P('gauntlet_big', 'secondary'), P('visor_band', 'glow', { glow: true }), P('armor_light', 'secondary')], colors: { secondary: '#e5e7eb' } },
      { atk: 0.06 }, { fxColor: '#e5e7eb', anim: 'brawler' }),
    T(['Uzay Süvarisi', 'Roket Mızrakçı'], 'Jet paketiyle uçan mızrakçı; roket omuzluklar ve kapalı teknolojik miğfer.',
      { addParts: [P('jetpack', 'secondary'), P('shoulder_rockets', 'secondary'), P('spear', 'glow', { glow: true }), P('helmet_tech_full', 'secondary')] },
      { atk: 0.04, spd: 0.04 }, { fxColor: '#38bdf8', anim: 'flyer' }),
  ],
  gecmis: [
    T(['Tunç Çağı Savaşçısı', 'İlk Kılıç'], 'Destanların başladığı çağ: tunç zırh, kalkan ve kısa kılıç; omuzunda kaba pelerin.',
      { addParts: [P('chest_plate', '#b45309'), P('disc_shield', '#b45309'), P('sword', '#d97706'), P('cape', '#7c2d12')], hair: 'braid' },
      { def: 0.04, hp: 0.04 }),
    T(['Bozkır Okçusu', 'Eski Rüzgâr'], 'Uçsuz bucaksız bozkırların atlı okçusu: kürk yaka, kemer ve çift kavisli yay.',
      { addParts: [P('fur_collar', 'hair'), P('bow', '#78350f'), P('quiver', '#78350f'), P('belt', 'accent')], removeParts: ['shield_tower', 'greatsword'], hair: 'braid' },
      { spd: 0.05, crit: 2 }, { anim: 'gunner' }),
    T(['Kale Kuşatıcısı', 'Mancınık Ustası'], 'Taş kalelerin çağında: zincir zırh, ağır gürz ve büyük kalkan.',
      { body: 'heavy', addParts: [P('mace', 'secondary'), P('shield_tower', '#57534e'), P('helmet_knight', '#a8a29e')] },
      { def: 0.06, atk: 0.02 }, { anim: 'heavy' }),
    T(['Kayıp Lejyon Neferi', 'Eski Alay'], 'Unutulmuş bir imparatorluğun neferi: kırmızı tabard, mızrak ve kask.',
      { addParts: [P('tabard', '#991b1b'), P('spear', 'secondary'), P('helmet_visor', '#b45309')] }, { atk: 0.04, def: 0.03 }),
    T(['Ada Samurayı', 'Eski Yemin'], 'Uzak doğu adalarının eski kılıç ustası: katmanlı zırh, samuray miğferi ve katana.',
      { addParts: [P('samurai_armor', 'primary'), P('helmet_samurai', 'primary'), P('katana', 'secondary')] }, { atk: 0.05, crit: 2 }, { anim: 'swords' }),
    T(['Taş Devri Avcısı', 'İlk Mızrak'], 'İnsanlığın şafağında: boynuz miğfer, kürk yaka ve taş uçlu mızrak.',
      { body: 'brute', addParts: [P('horns', 'secondary'), P('fur_collar', 'hair'), P('spear', '#78716c')], hair: 'mane' },
      { hp: 0.06, atk: 0.02 }, { anim: 'brawler' }),
    T(['Kuzey Akıncısı', 'Buzlu Fiyort'], 'Soğuk kuzey denizlerinin akıncısı: koç boynuzlu miğfer, balta ve yuvarlak kalkan.',
      { addParts: [P('horns_ram', 'secondary'), P('axe', 'secondary'), P('disc_shield', '#78350f'), P('beard', 'hair')], hair: 'braid' },
      { atk: 0.05, hp: 0.03 }, { anim: 'heavy' }),
    T(['Saray Muhafızı', 'Altın Kapı'], 'Eski bir sarayın altın kapısını koruyan muhafız: teber, kuşak ve ipek pelerin.',
      { addParts: [P('halberd', 'accent'), P('sash', 'accent'), P('cape_long', '#7f1d1d'), P('crown', 'accent', { size: 0.7 })] },
      { def: 0.05, atk: 0.03 }),
    T(['Gezgin Ozan', 'Destan Söyleyen'], 'Destanları dilden dile taşıyan gezgin: uzun atkı, kukuleta ve ince bir kılıç.',
      { body: 'slim', addParts: [P('scarf_long', 'accent'), P('hood', 'primary'), P('sword', 'secondary')], hair: 'long' },
      { spd: 0.04, crit: 3 }, { anim: 'acrobat' }),
  ],
  etkinlik: [
    T(['Kış Şenliği Şövalyesi', 'Kar Tanesi Zırhı'], 'Kış şenliği için beyaz-mavi zırh, buz aurası ve kürk yaka.',
      { addParts: [P('fx_ice_aura', 'glow', { glow: true }), P('fur_collar', '#f8fafc'), P('helmet_knight', '#e0f2fe')], colors: { primary: '#f8fafc', glow: '#bae6fd' } },
      { hp: 0.05, def: 0.03 }, { fxColor: '#bae6fd' }),
    T(['Fener Alayı', 'Işık Gecesi'], 'Fener gecesinin sancaktarı: elinde fener, sırtında uzun pelerin ve uçuşan közler.',
      { addParts: [P('lantern', 'glow', { glow: true }), P('cape_long', 'accent'), P('fx_ember_float', 'glow', { glow: true })], colors: { glow: '#ffcf70' } },
      { atk: 0.04, hp: 0.03 }, { fxColor: '#ffcf70' }),
    T(['Hasat Bayramı Muhafızı', 'Bereket Tırpanı'], 'Hasat bayramına özel: yaprak süslü pelerin, tırpan ve uçuşan yapraklar.',
      { addParts: [P('scythe', 'accent'), P('fx_leaves', 'glow'), P('cape', '#b45309')], colors: { primary: '#92400e' } },
      { atk: 0.05 }, { fxColor: '#fbbf24' }),
    T(['Bahar Turnuvası', 'Çiçek Mızrağı'], 'Bahar turnuvasının şampiyon kıyafeti: çiçek yaprakları, sancaklı mızrak ve hafif zırh.',
      { addParts: [P('fx_petals', 'glow', { glow: true }), P('banner_spear', 'accent'), P('armor_light', '#fbcfe8')], colors: { glow: '#f9a8d4' } },
      { spd: 0.04, atk: 0.03 }, { fxColor: '#f9a8d4' }),
    T(['Yeni Yıl Okçusu', 'Havai Fişek Yayı'], 'Yılbaşı gecesinin okçusu: kıvılcımlar saçan enerji yayı ve yıldız tacı.',
      { addParts: [P('energy_bow', 'glow', { glow: true }), P('fx_sparks', 'glow', { glow: true }), P('fx_star_crown', 'glow', { glow: true })], removeParts: ['shield_tower', 'greatsword'] },
      { crit: 4, atk: 0.02 }, { fxColor: '#fde047', anim: 'gunner' }),
    T(['Gece Yarısı Karnavalı', 'Maskeli Balo'], 'Karnaval gecesi için gösterişli maske, yelpaze bıçaklar ve renkli atkı.',
      { addParts: [P('mask_eye', 'accent'), P('fan_blades', 'accent', { side: 'both' }), P('scarf_long', 'secondary')] },
      { spd: 0.05, crit: 2 }, { fxColor: '#e879f9', anim: 'acrobat' }),
    T(['Deniz Festivali', 'Dalga Sancağı'], 'Sahil festivalinin kahramanı: üç dişli mızrak, kabarcıklar ve yüzgeçli miğfer.',
      { addParts: [P('trident', 'glow', { glow: true }), P('fx_bubbles', 'glow', { glow: true }), P('head_fins', 'secondary')], colors: { primary: '#0e7490', glow: '#67e8f9' } },
      { hp: 0.04, atk: 0.03 }, { fxColor: '#67e8f9' }),
    T(['Cadılar Gecesi Şövalyesi', 'Kabak Kalkanı'], 'Korku gecesine özel: kafatası miğfer, yarasa kanatları ve gölgeli tırpan.',
      { addParts: [P('skull_helm', 'secondary'), P('wings_bat', 'primary'), P('scythe_double', 'accent', { glow: true })], colors: { primary: '#1c1917', accent: '#f97316', glow: '#fb923c' } },
      { atk: 0.05, crit: 2 }, { fxColor: '#fb923c' }),
    T(['Zafer Günü Alayı', 'Kutlama Sancağı'], 'Büyük zafer anısına: altın tabard, kanatlı omuzluklar ve parlayan sancak.',
      { addParts: [P('tabard', 'accent'), P('shoulder_wings', 'accent'), P('banner_spear', 'glow', { glow: true }), P('fx_light_rays', 'glow', { glow: true })] },
      { atk: 0.04, def: 0.04 }, { fxColor: '#fde68a' }),
  ],
  animasyonlu: [
    T(['Alev Yemini', 'Yanan Kalıt'], 'Bedeni alev aurasıyla sarılı, çevresinde közler uçuşan ve kılıcı lav çatlaklarıyla parlayan canlı bir kostüm.',
      { addParts: [P('fx_fire_aura', 'glow', { glow: true }), P('fx_ember_float', 'glow', { glow: true }), P('lava_cracks', 'glow', { glow: true }), P('greatsword', 'glow', { glow: true })],
        colors: { glow: '#ff7a2f' } },
      { atk: 0.07, crit: 2 }, { fxColor: '#ff7a2f' }),
    T(['Rün Fırtınası', 'Dönen Mühürler'], 'Çevresinde dönen rün halkaları ve kıvılcımlar; zırhındaki rünler nefes alır gibi parlar.',
      { addParts: [P('runes_orbit', 'glow', { glow: true }), P('fx_rings', 'glow', { glow: true }), P('chest_runes', 'glow', { glow: true })], colors: { glow: '#a5f3fc' } },
      { atk: 0.05, def: 0.04 }, { fxColor: '#a5f3fc' }),
    T(['Yıldırım Kılıcı', 'Gök Gürültüsü'], 'Kılıcından ve bedeninden elektrik arkları sıçrar; çevresinde kıvılcımlar uçuşur.',
      { addParts: [P('electric_arcs', 'glow', { glow: true }), P('fx_sparks', 'glow', { glow: true }), P('sword', 'glow', { glow: true })], colors: { glow: '#93c5fd' } },
      { atk: 0.06, spd: 0.03 }, { fxColor: '#93c5fd' }),
    T(['Yörünge Lejyonu', 'Dönen Çelik'], 'Çevresinde yüzen zırh plakaları ve enerji küreleri dönerken, sırtındaki halka yavaşça döner.',
      { addParts: [P('plates_orbit', 'secondary'), P('orbit_orbs', 'glow', { glow: true }), P('back_ring', 'glow', { glow: true })] },
      { def: 0.06, hp: 0.04 }, { fxColor: '#c4b5fd' }),
    T(['Buz Hükümdarı', 'Donmuş Yemin'], 'Buz aurası ve uçuşan kristal parçacıklar; kristal kuyruğu her adımda parlar.',
      { addParts: [P('fx_ice_aura', 'glow', { glow: true }), P('crystal_shards', 'glow', { glow: true }), P('tail_crystal', 'glow', { glow: true })], colors: { glow: '#bae6fd' } },
      { def: 0.05, hp: 0.05 }, { fxColor: '#bae6fd' }),
    T(['Işık Prizması', 'Şafak Halesi'], 'Bedeninden ışık hüzmeleri yayılır, başının üstünde ışık prizması döner.',
      { addParts: [P('fx_light_rays', 'glow', { glow: true }), P('light_prism', 'glow', { glow: true }), P('crown_halo_double', 'glow', { glow: true })], colors: { glow: '#fff3b0' } },
      { atk: 0.05, hp: 0.04 }, { fxColor: '#fff3b0' }),
    T(['Boşluk Gezgini', 'Gölge Pelerin'], 'Boşluk aurası ve arkasında süzülen duman izi; pelerini karanlıkta dalgalanır.',
      { addParts: [P('fx_void_aura', 'glow', { glow: true }), P('fx_smoke_trail', 'glow'), P('cape_tattered', 'primary')], colors: { primary: '#0a0a0a', glow: '#a78bfa' } },
      { atk: 0.06, crit: 3 }, { fxColor: '#a78bfa' }),
    T(['Çiçek Dansı', 'Yaprak Fırtınası'], 'Çevresinde uçuşan çiçek yaprakları ve yapraklar; kelebek kanatları yavaşça çırpar.',
      { addParts: [P('fx_petals', 'glow', { glow: true }), P('fx_leaves', 'glow'), P('wings_butterfly', 'glow', { glow: true })], colors: { glow: '#f9a8d4' } },
      { spd: 0.05, hp: 0.03 }, { fxColor: '#f9a8d4', anim: 'acrobat' }),
    T(['Yıldız Tacı', 'Galaksi Aurası'], 'Başında dönen yıldız tacı, bedeninde bulutsu parıltısı ve çevresinde ışıldayan yıldızlar.',
      { addParts: [P('fx_star_crown', 'glow', { glow: true }), P('stars_sparkle', 'glow', { glow: true }), P('aura', 'glow', { glow: true })], colors: { glow: '#e0e7ff' } },
      { atk: 0.05, def: 0.03 }, { fxColor: '#e0e7ff' }),
  ],
  gizli: [
    T(['Lanetli Kalıt', 'Kırık Mühür'], 'Gizli: Lanetli kalıtı uyandıran kahramana açılır. Kafatası miğfer, gölge aurası ve kara kılıç.',
      { addParts: [P('skull_helm', 'secondary'), P('fx_void_aura', 'glow', { glow: true }), P('void_sword', 'glow', { glow: true })], colors: { primary: '#0a0a0a', glow: '#dc2626' } },
      { atk: 0.08, crit: 3 }, { fxColor: '#dc2626' }),
    T(['Hayalet Kral', 'Ebedi Taht'], 'Gizli: Ustalığın zirvesine ulaşanlara. Saydam bulutsu beden, dikenli taç ve yırtık kral pelerini.',
      { addParts: [P('nebula_body', 'glow', { glow: true }), P('crown_spikes', 'glow', { glow: true }), P('cape_tattered', 'secondary')], colors: { glow: '#a5f3fc' } },
      { hp: 0.06, atk: 0.05 }, { fxColor: '#a5f3fc' }),
    T(['İlk Kılıcın Sahibi', 'Kadim Başlangıç'], 'Gizli: Kayıp bir efsanenin izini süren göreve bağlı. Işık hüzmeleri, çifte hale ve ilk kılıç.',
      { addParts: [P('fx_light_rays', 'glow', { glow: true }), P('crown_halo_double', 'glow', { glow: true }), P('greatsword', 'glow', { glow: true })], colors: { glow: '#fff1a8' } },
      { atk: 0.07, def: 0.04 }, { fxColor: '#fff1a8' }),
    T(['Yüz Savaşın Gazisi', 'Yaralı Efsane'], 'Gizli: Yüzlerce zaferden sonra kazanılır. Yaralı zırh, yırtık pelerin ve sayısız savaşın izi.',
      { addParts: [P('armor_heavy', '#57534e'), P('cape_tattered', '#7f1d1d'), P('spikes_back', 'secondary'), P('beard', 'hair')] },
      { hp: 0.07, def: 0.05 }),
    T(['Tanrı Avcısı', 'Göğü Deşen'], 'Gizli: Gizli bir başarımın ödülü. Üçüncü göz, kristal kanatlar ve ışıktan bir yay.',
      { addParts: [P('third_eye', 'glow', { glow: true }), P('wings_crystal', 'glow', { glow: true }), P('energy_bow', 'glow', { glow: true })], removeParts: ['shield_tower', 'greatsword'] },
      { crit: 6, atk: 0.04 }, { fxColor: '#c4b5fd', anim: 'gunner' }),
    T(['Kayıp Sancak', 'Unutulmuş Alay'], 'Gizli: Kayıp sancağın peşindeki görevle açılır. Dalgalanan sancak, tüylü pelerin ve uçuşan közler.',
      { addParts: [P('banner_spear', 'glow', { glow: true }), P('cloak_feather', 'secondary'), P('fx_ember_float', 'glow', { glow: true })] },
      { atk: 0.05, hp: 0.05 }, { fxColor: '#ffd36b' }),
    T(['Kristal Yemin', 'Donmuş Zaman Şövalyesi'], 'Gizli: Ustalık 10 ödülü. Kristal maske, kristal omuzluklar ve çevresinde dönen kristaller.',
      { addParts: [P('mask_crystal', 'glow', { glow: true }), P('shoulder_crystal', 'glow', { glow: true }), P('crystal_shards', 'glow', { glow: true })], colors: { glow: '#e0f2fe' } },
      { def: 0.06, crit: 3 }, { fxColor: '#e0f2fe' }),
    T(['Veba Gecesi Muhafızı', 'Kara Fener'], 'Gizli: Gece görevlerinde bulunan ipuçlarıyla açılır. Gaga maske, fener ve duman izi.',
      { addParts: [P('mask_plague', 'secondary'), P('lantern', 'glow', { glow: true }), P('fx_smoke_trail', 'glow'), P('hood', 'primary')] },
      { atk: 0.05, spd: 0.04 }, { fxColor: '#86efac' }),
    T(['Ejder Kanı', 'Pullu Hükümdar'], 'Gizli: Bir ejder bossunu yenmeden açılmaz. Uzun boynuzlar, akrep kuyruğu ve alev aurası.',
      { body: 'brute', heightMul: 1.1, addParts: [P('horns_long', 'accent'), P('tail_scorpion', 'secondary'), P('fx_fire_aura', 'glow', { glow: true })], colors: { glow: '#ff6b4a' } },
      { atk: 0.06, hp: 0.05 }, { fxColor: '#ff6b4a', anim: 'heavy' }),
  ],
};

// ---------------------------------------------------------------- biyografiler (34)
const BIOS = lines(`
  {name}, ataları yüz kuşak boyunca aynı kılıcı taşımış bir soyun son temsilcisidir. Halk onu {epithet} diye anar; kılıcın ağzında hâlâ ilk sahibinin yemini parlar.
  Bir kuşatma gecesinde kalenin son savunucusu olarak kalan {name}, sabaha kadar kapıyı tek başına tuttu. O günden beri adı {epithet} olarak destanlarda geçer.
  {name}, yıkık bir tapınağın altında bulduğu kadim mızrakla bağ kurdu. Mızrak ona eski savaşların bilgisini fısıldar; {epithet} unvanı bu fısıltılardan doğdu.
  Bozkırların atlı okçularından yetişen {name}, rüzgârın yönünü okuyarak tek okla iki hedef vurabilir. Lejyon ona {epithet} adını verdi.
  {name} kırık bir taçla doğdu: tahtı yıkılmış bir krallığın varisi. Kılıcını tahtı için değil, kaybettiği halkı için çekiyor ve {epithet} olarak anılıyor.
  Demirci ailesinde büyüyen {name}, kendi silahını kendi dövdü. Örsünden çıkan her silah bir efsane taşır; kendisi ise {epithet} olarak bilinir.
  {name}, kadim bir sancağın son taşıyıcısıdır. Sancak yere düşmediği sürece onun alayı da yenilmez; bu yüzden ona {epithet} derler.
  Çocukken bir ejderin kemikleri arasında saklanan rünlü bir kalkan bulan {name}, o kalkanla bin darbeyi geri çevirdi. Şimdi {epithet} unvanıyla Lejyonda savaşıyor.
  {name}, sessiz bir manastırda yıllarca tek bir kılıç hareketini çalıştı. O tek hareket bir orduyu durdurabildiği için {epithet} adını aldı.
  Unutulmuş bir imparatorluğun son lejyonerlerinden olan {name}, zamanın kırılmasıyla bugüne fırladı. Eski yeminine sadık kalan {epithet}, yeni çağda da sınırları korur.
  {name} bir zamanlar paralı askerdi; ta ki bir köyü kurtarmak için ücretini reddedene kadar. Köylüler ona {epithet} dedi ve o günden beri adını hak ediyor.
  {name}, efsanevi silahların toplandığı Kalıt Salonunun bekçisidir. Silahlardan biri onu seçtiğinde bekçilik bitti, {epithet} olarak savaş başladı.
  Gökyüzüne en yakın dağın zirvesinde yaşayan {name}, kartallarla birlikte avlanmayı öğrendi. Mızrağıyla gökten dalışı ona {epithet} adını kazandırdı.
  {name}, yüz turnuvanın yüzünü de kazanan efsanevi bir dövüşçüdür. Son turnuvada rakibi bir ordunun kendisiydi; {epithet} unvanı o gün doğdu.
  Kadim bir yayın ipini yalnızca {name} gerebildi. Bıraktığı ok bir dağı delip geçtiğinde halk ona {epithet} demeye başladı.
  {name}, ölmüş yoldaşlarının ruhlarını silahında taşır. Her savaşta onların gücünü çağırır; dostları onu {epithet} diye anar.
  Bir buzulun içinde donmuş hâlde bulunan {name}, bin yıllık uykusundan uyandığında elinde hâlâ kılıcını tutuyordu. Şimdi {epithet} olarak bugünün savaşlarına katılıyor.
  {name}, efsanelerin yalnızca hikâye olduğuna inanırdı; ta ki kendisi bir efsaneye dönüşene dek. Karanlık Konseyin ordusunu geri püskürten {epithet} artık destanlarda yaşıyor.
  Bir zamanlar kral muhafızı olan {name}, ihanete uğrayan kralının son emrini yerine getirmek için yola çıktı. Bu yolculuk onu {epithet} yaptı.
  {name}, çifte ağızlı kılıcıyla iki dünyanın arasında yürür. Bir yanı ışık, bir yanı gölgedir; dengeyi koruyan {epithet} olarak bilinir.
  Ormanın derinliklerinde ağaçlarla konuşan bir kabileden gelen {name}, yayını yaşayan bir dalı yontarak yaptı. Kabile ona {epithet} adını verdi.
  {name}, deniz kıyısındaki bir kalede büyüdü ve dalgaların ritmiyle savaşmayı öğrendi. Üç dişli mızrağıyla {epithet} unvanını fırtınalardan aldı.
  Savaş meydanında düşen her kahramanın silahını toplayan {name}, onların hikâyelerini de taşır. Bu yükü taşıyan {epithet}, hiçbir destanın unutulmasına izin vermez.
  {name}, bir kehanetin seçtiği kişi olmayı reddetti; kendi yolunu kendi kılıcıyla çizdi. Kader bile ona {epithet} diye seslenmek zorunda kaldı.
  Bir kuyruklu yıldızın düştüğü yerde dövülen metalden silah yapılan {name}, gökyüzünün gücünü taşır. Gökbilimciler ona {epithet} dedi.
  {name}, okulundaki bütün silahları ustalıkla kullanabilen tek öğrenciydi. Hocaları ona hiçbir unvan vermedi; unvanını savaş verdi: {epithet}.
  Kayıp bir alayın tek hayatta kalanı olan {name}, arkadaşlarının sancağını bir an bile bırakmadı. Lejyonda {epithet} adıyla tanınır.
  {name}, zırhını hiç çıkarmayan gizemli bir muhafızdır; yüzünü kimse görmedi. Yalnızca kalkanındaki arma ve {epithet} unvanı bilinir.
  Ateş dağlarının eteklerinde lavın içinden çekilmiş bir baltayı taşıyan {name}, her vuruşunda kor saçar. Dağ halkı ona {epithet} der.
  {name}, Çoklu Evrenin her köşesinde kendi farklı hâllerini gördü; hepsi aynı kalıtı taşıyordu. Bu yüzden ona {epithet} derler: her evrende aynı yemin.
  Gece nöbetlerinin efsanevi bekçisi {name}, karanlıkta bir oku yalnızca sesinden yakalayabilir. Nöbetçiler ona {epithet} adını fısıldar.
  {name}, bir zamanlar yenilgiyi tadan ve yeniden ayağa kalkan bir savaşçıdır. Her düşüşü onu daha güçlü kıldı; {epithet} unvanı bu dirilişlerin ödülüdür.
  Kalıt taşıyıcılarının en genci olan {name}, ilk savaşında kendinden yüz kat büyük bir devi devirdi. O günden beri {epithet} olarak anılıyor.
  {name}, eski bir ozanın şarkılarında adı geçen kahramanın ta kendisidir. Şarkı bitmedi; {epithet} hâlâ yeni dizeler yazıyor.
`);

// ---------------------------------------------------------------- repliklar
const LINES = {
  intro: lines(`
    Kalıtım hazır. Savaş başlasın!
    Sancağımız düşmeyecek!
    Bu kılıç bin savaş gördü, biri daha olsun.
    Atalarım izliyor; onları utandırmayacağım.
    Yeminim çelikten, iradem demirden.
    Saflar sıklaşsın! Kalkanlar yukarı!
    Yayım gerili, hedefim belli.
    Destan bugün yeniden yazılıyor.
    Silahıma güven, bana güven.
    Bir adım bile geri yok!
    Kadim güç, uyan!
    Hadi bakalım, kim önce düşecek?
    Ustamın son dersini bugün göstereceğim.
    Bu meydan benim meydanımdır.
  `),
  ult: lines(`
    Bin kılıç, tek hüküm!
    Kalıt, tüm gücünü göster!
    Destanın son dizesi bu!
    Atalarım, benimle savaşın!
    Gökyüzü bile bu darbeyi duyacak!
    Sancak yükselsin, zafer bizim!
    Ebedi yemin adına!
    Bu okla her şey biter!
    Efsane şimdi uyanıyor!
    Kılıcımın son sözü!
    Kalkanım kırılmaz, iradem eğilmez!
    Tarih bu anı yazacak!
    Çelik fırtınası, kop!
  `),
  victory: lines(`
    Kılıç kınına, destan kitaba.
    Sancak hâlâ dimdik.
    Atalarım gurur duyacak.
    Bir zafer daha, bir dize daha.
    Yemin yerine geldi.
    Silahım bugün iyi şarkı söyledi.
    Kimse bu meydanda bizi yenemez.
    Hedef vuruldu. Ok geri dönmez.
    Efsaneler ölmez, yalnızca dinlenir.
    Kalıt yine haklı çıktı.
    Bu zafer düşen yoldaşlarımız için.
    Yaralar iyileşir, şan kalır.
    Bir sonraki destana hazırım.
  `),
  hurt: lines(`
    Bu kadar mı?
    Zırhım tutuyor!
    Daha düşmedim!
    Kalkan, dayan!
    Ah! İyi vuruş.
    Yeminim beni ayakta tutar!
    Kanım akıyor ama sancak durur!
    Geri çekilmek yok!
    Bu yara bir destan olacak.
  `),
};

// ---------------------------------------------------------------- şablon
export default {
  id: 'efsanevi',
  name: 'Efsanevi',
  desc: 'Efsanevi silah ustaları ve kadim kalıt taşıyıcıları. Büyülü kılıçlar, mızraklar, yaylar ve kalkanlarla savaşır; sancaklarıyla takımı güçlendirir, kahramanca bitirişlerle savaşı sonlandırır.',
  color: '#d4af37',
  // Yukarı bakan kılıç: uç, ağız, siper, kabza, topuz (24x24)
  emblem: 'M12 1l2 3v10h4v2h-4v3h-1v3l1 1h-4l1-1v-3h-1v-3H6v-2h4V4z',
  roles: { savasci: 4, tank: 2, nisanci: 2.2, buyucu: 0.4, destek: 1.4 },
  attackType: 'mix',
  stats: { hp: [880, 1250], atk: [88, 122], def: [48, 92], crit: [6, 16], spd: [5.4, 7.0] },
  elements: ['physical', 'light', 'fire', 'ice', 'lightning', 'crystal', 'shadow', 'nature'],
  names: { first: FIRST, last: LAST, epithets: EPITHETS },
  palettes: PAL.map(([primary, secondary, accent, glow, skin, hair]) => ({ primary, secondary, accent, glow, skin, hair })),
  bodies: [
    { body: 'athletic', height: [1.78, 2.02], w: 5 },
    { body: 'heavy', height: [1.92, 2.22], w: 2.5 },
    { body: 'slim', height: [1.68, 1.9], w: 2 },
    { body: 'brute', height: [2.0, 2.4], w: 1.2 },
    { body: 'giant', height: [2.4, 2.9], w: 0.4 },
  ],
  parts: {
    head: ['helmet_knight', 'helmet_samurai', 'helmet_full', 'helmet_visor', 'helmet_wolf', 'crown', 'crown_spikes', 'horns_ram',
      'horns_long', 'hood', 'ears_elf', 'visor_band', 'skull_helm', 'halo', 'mask_eye', 'goggles', 'beard'],
    torso: ['armor_heavy', 'armor_light', 'chest_plate', 'shoulder_pads', 'shoulder_spikes', 'shoulder_wings', 'cape', 'cape_long',
      'cape_tattered', 'tabard', 'sash', 'quiver', 'sheath_back', 'fur_collar', 'samurai_armor', 'chest_runes', 'scarf_long', 'belt',
      'harness', 'cloak_feather'],
    arms: ['gauntlets', 'bracers', 'bracers_rune', 'arm_shield', 'gauntlet_big'],
    legs: ['boots_armored', 'greaves', 'leg_armor', 'boots_spike', 'knee_spikes', 'boots_wing'],
    weapons: ['sword', 'greatsword', 'katana', 'spear', 'banner_spear', 'glaive', 'halberd', 'axe', 'hammer', 'mace', 'trident', 'bow',
      'energy_bow', 'disc_shield', 'shield_tower', 'twin_blades', 'chakram', 'scythe', 'void_sword', 'gun_blade', 'shield_energy'],
    fx: ['eyes_glow', 'runes_orbit', 'aura', 'glow_lines', 'fx_light_rays', 'fx_sparks', 'fx_ember_float', 'fx_star_crown', 'light_prism', 'fx_rings'],
    hair: ['short', 'long', 'ponytail', 'braid', 'mane', 'bun', 'spiky', 'mohawk', 'bald'],
  },
  anims: ['swords', 'heavy', 'brawler', 'acrobat', 'gunner'],
  combos: COMBOS,
  heavies: HEAVIES,
  airs: AIRS,
  skills: SKILLS,
  ults: ULTS,
  traits: ['kombo_patlamasi', 'yikici_agir', 'savunma_durusu', 'mukemmel_savusturma', 'karsi_saldiri', 'kanama', 'sersemletici_son',
    'infaz', 'demir_irade', 'cifte_vurus', 'yorunge_bicaklari', 'avci_isareti', 'mermi_yagmuru', 'kalkan_paylasimi', 'son_nefes',
    'kritik_zincir', 'hizlanan_kombo', 'ikinci_sans', 'diken_zirh', 'kutsal_isik', 'cikis_saldirisi', 'ofkeli_ulti'],
  passives: PASSIVES,
  sfx: { timbres: ['metal', 'blade', 'brass', 'horn', 'string', 'anvil'], pitch: [0.85, 1.15] },
  voice: { pitch: [0.8, 1.15], rate: [0.9, 1.05] },
  costumeThemes: THEMES,
  bios: BIOS,
  lines: LINES,
};
