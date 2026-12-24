// AYÇEKEN · bütün öykü metinleri (yalnızca veri). {zipla} gibi sözcükler arayüzde o cihazın tuşuna çevrilir.
const N = 'Kabuk Nine', D = 'Dolun', n = yazi => ({ kim: N, yazi }), d = yazi => ({ kim: D, yazi });

export const NINE = {
  ilk: [
    n('Çaydanlığımın buğusu titredi, dedim ki: Yosa geliyor. Yanında da ayın yüreği, küçük Dolun.'),
    n('Ay o gece çatlayıp denize döküldü ya, işte o günden beri gelgit durdu. Deniz uyuyor, kıyılar tuza kesti.'),
    n('Körfezde dört Med Çanı var. Dördü de sustu. Çalarlarsa deniz uyanır.'),
    d('(İnce, uzun bir tını. Kabul eder gibi.)'),
    n('Önce Tuzla\'ya git, batıya. Dolun\'a denizi çektir, altından kum bir yol çıkar: {gelgitEksi}.'),
    n('Orada üç ay aynası göreceksin. Dolun\'u fırlat, üçünü de uyandır; çanın kafesi kendiliğinden açılır.'),
    n('İncin olursa bana uğra. Yaşlı bir yengecin çaydanlığında işe yarar şeyler birikir.'),
  ],
  tuzla: [
    [n('Tuzla batıda. Denizi çek, setten yürü. Tuzcuklar sudan korkar, erirler; aklında olsun.')],
    [n('Aynalara asayla vurma, darılırlar. Onlar ay ister: Dolun\'u fırlat.')],
    [n('Bir aynaya ulaşamıyorsan suyun boyunu değiştir. Yol çoğu zaman denizin altındadır.')],
    [n('Aynalardan biri tuz mağarasında durur. Kapısını deniz tutar: sen suyu çekince kendi kalkar.')],
  ],
  tuzlaBitti: [
    n('Duydum! Fincanlarım şıngırdadı. Tuzla\'nın çanı bu.'),
    n('Artık denizi kabartabilirsin: {gelgitArti}. Sular yükselince çatılar kıyı olur, sallar da asansör.'),
    n('Üç çan kaldı. Güneyde Batık Çarşı, doğuda Yosun Korusu, kuzeybatıda Gemi Mezarlığı. Hangisi seni çağırıyorsa oradan başla.'),
  ],
  orta: [
    [n('Çarşı güneyde. Dükkânlar suyun altında kaldı ama çatıları hâlâ güneşi hatırlar.')],
    [n('Koru doğuda. Yosunlar ağaç olmaya heveslendi, içlerinde de bir çan sakladılar.')],
    [n('Gemi Mezarlığı kuzeybatıda. Paslılara asa işlemez: Dolun\'la sersemlet, enselerindeki çanağa vur.')],
    [n('Yüzerken nefesini kolla. Soğuk su, konuşkan misafir gibidir: önce hoş gelir, sonra bitirir.')],
    [n('Ay kırıkları gizli köşeleri sever. Her üçü, canına can katar.')],
  ],
  burun: [
    n('Dört çan, dört ses. Yaşım kadar yıl bunu bekledim.'),
    n('Kör Burun\'un mührü çözüldü. İçeride Kör Fener var. Eskiden gemilere yol gösterirdi; ışığı sönünce kendi yolunu kaybetti.'),
    n('O bir canavar değil, yavrum. Karanlıkta kalmış biri. Işığını geri ver.'),
    d('(Kısa, kararlı iki tını.)'),
  ],
  burunSonra: [[n('Burun kuzeydoğuda. Gemi Mezarlığı\'ndan da, Koru\'dan da yol gider. Çıkmadan önce bir fener taşında dinlen.')]],
  son: [[n('Bak, ay fincanımın içine düştü. Bu sefer kırılmadan.')], [n('Gelgit döndü, ben de çayı tazeledim. Otur biraz.')]],
  dukkan: ['Bak bakalım, belki işine yarayan bir şey vardır.', 'İnciyi masaya koy, çayı dökme.', 'Hepsi temiz, hepsi elden geçti. Sekiz elden.'],
};

export const URUN = {
  can:   { ad: 'Deniz kestanesi reçeli', aciklama: 'En fazla canın bir artar.', fiyat: [8, 16, 24] },
  asa:   { ad: 'Mercan asa ucu',         aciklama: 'Asa vuruşların güçlenir.', fiyat: [10, 20] },
  ay:    { ad: 'Gümüş ip',               aciklama: 'Dolun daha uzağa gider, daha sert çarpar.', fiyat: [10, 20] },
  nefes: { ad: 'Balina düdüğü',          aciklama: 'Suda nefesin daha uzun yeter.', fiyat: [6, 12] },
};

// Bölge başına iki yazıt: ilki fener taşının, ikincisi çanın yanında durur
export const YAZIT = {
  hub: ['Bu köy, gelgit bekçileri için kuruldu. Bir bekçi, bir asa, bir fincan çay. Hiçbiri eksik kalmazdı.', 'Ay çatladığında herkes göğe baktı. Bir tek çocuklar denize baktı ve düşen ilk parçayı onlar buldu: yumruk kadar, sıcacık. Adını Dolun koydular.'],
  tuzla: ['Tuzcular der ki: deniz giderken gözyaşını burada bıraktı. Kürekle topladık, bitmedi.', 'Tuz, suyu özler. Bu yüzden suya değince kendini unutur.'],
  carsi: ['Kumaş alana düğme bizden. Sular yükselirse alışveriş çatıda sürer. Esnaf birliği.', 'Son gün terazimi suya bıraktım. İki kefesi de aynı ağırlıkta battı. Demek ki borcumuz yokmuş.'],
  koru: ['Burada tohum ekilmez, şarkı söylenir. Yosun hangi şarkıyı sevdiyse o yana büyür.', 'Rüzgâr koruya her gece aynı soruyu sorar. Yapraklar her gece başka cevap verir.'],
  gemi: ['Buraya gemiler ölmeye değil, beklemeye gelir. Kaptanlar yanlış anladı.', 'Seyir defteri, son sayfa: Fenerin ışığı söndü. Sonra fener, bize doğru yürüdü.'],
  burun: ['Fener bekçisinin notu: Bu gece ay düşerse ışığımı ona veririm. Deniz karanlıkta kalmasın.', 'Altına, başka bir elle: Verdi. Sonra karanlıkta kalan o oldu.'],
};

// Kapalı yerdeki aynaların yolu: [deniz çekilmemişken, çekikken]
export const GIRIS = {
  'tuzla-1': ['Ayna tuz mağarasında. Denizi çek ({gelgitEksi}), kapısı açılsın', 'Ayna tuz mağarasında. Açılan kapıdan gir'],
  'carsi-0': ['Ayna hamamın içinde. Denizi çek ({gelgitEksi}), kapısı sudan çıksın', 'Ayna hamamın içinde. Kapısından gir'],
  'koru-0': ['Ayna kök mağarasında. Denizi çek ({gelgitEksi}), ağzı sudan çıksın', 'Ayna kök mağarasında. Köklerin arasından gir'],
  'gemi-0': ['Ayna yan yatmış geminin içinde. Denizi çek ({gelgitEksi}), yarığı sudan çıksın', 'Ayna yan yatmış geminin içinde. Gövdedeki yarıktan gir'],
};

export const KAFES = { tuzla: 'Tuz çözülüyor, kafes açıldı.', carsi: 'Çarşının kafesi açıldı.', koru: 'Mercan dallar aralandı.', gemi: 'Kafes gıcırdayarak açıldı.' };

// Öğretici satırları: k klavye-fare, g kumanda, d dokunma (yalnızca k varsa hepsi onu kullanır)
export const OGRET = {
  hareket: { k: ['{hareket} ile yürü'], g: ['Sol çubukla yürü'], d: ['Sol yanı sürükle, yürü'], v: ['Sol çubukla yürü'], b: ['Basılı tut, baktığın yöne koş', 'Aşağı bakınca “Yürü” düğmesi de var'] },
  bakis: { k: ['Fareyle çevrene bak', 'Ekrana tıklarsan imleç gizlenir'], g: ['Sağ çubukla çevrene bak'], d: ['Sağ yanı sürükle, çevrene bak'], v: ['Başını çevir, çevrene bak', 'Sağ çubuk seni adım adım döndürür'], b: ['Başını çevir, çevrene bak'] },
  zipla: { k: ['Zıpla: {zipla}'], d: ['{zipla} düğmesine dokun'], b: ['Zıplamak için dokun', 'Koşarken alçak engelleri kendin aşarsın'] },
  vur: { k: ['Asanı savur: {vur}', 'Art arda basarsan üç vuruşluk bir dans olur'], d: ['Asanı {vur} düğmesiyle savur', 'Art arda dokunursan üç vuruşluk bir dans olur'], v: ['Asanı savur: {vur}', 'Sağ elini hızla savurman da yeter'], b: ['Yakındakine asanı savurmak için dokun', 'Art arda dokunursan üç vuruşluk bir dans olur'] },
  at: { k: ['Dolun\'u fırlat: {at}', 'Aynalar yalnızca ay ışığıyla uyanır'], d: ['Dolun\'u {at} düğmesiyle fırlat', 'Aynalar yalnızca ay ışığıyla uyanır'], v: ['Dolun\'u fırlat: {at}', 'Neye bakıyorsan oraya gider; aynalar ay ışığıyla uyanır'], b: ['İşaret beliren hedefe bak ve dokun', 'Dolun oraya uçar; aynalar ay ışığıyla uyanır'] },
  gelgitEksi: { k: ['Denizi çek: {gelgitEksi}', 'Sular alçalınca kum yol ortaya çıkar'], d: ['Denizi alçalt: {gelgitEksi} düğmesi', 'Sular alçalınca kum yol ortaya çıkar'], v: ['Denizi çek: {gelgitEksi}', 'Ya da kabzayı sıkıp elini aşağı indir'], b: ['Denizi çek: aşağı bak, “Çek”', 'Sular alçalınca kum yol ortaya çıkar'] },
  gelgitArti: { k: ['Denizi kabart: {gelgitArti}', 'Sular yükselince çatılara yüzebilirsin'], d: ['Denizi yükselt: {gelgitArti} düğmesi', 'Sular yükselince çatılara yüzebilirsin'], v: ['Denizi kabart: {gelgitArti}', 'Ya da kabzayı sıkıp elini yukarı kaldır'], b: ['Denizi kabart: aşağı bak, “Kabart”', 'Sular yükselince çatılara yüzebilirsin'] },
  kacin: { k: ['Kaçın: {kacin}', 'Düşman parlayınca yana sıçra'], d: ['Tehlikede {kacin} düğmesine dokun', 'Düşman parlayınca yana sıçra'], b: ['Düşman parlayınca başka yöne bak ve koş'] },
  kilit: { k: ['Hedefe kilitlen: {kilit}', 'Bırakmak için yeniden bas'], b: ['Uzaktaki düşmana bakıp dokun', 'Dolun baktığın düşmana gider'] },
  yuz: { k: ['Soğuk su nefesini tüketir', 'Bitmeden kıyıya ya da sığlığa çık'] },
  etkiles: { k: ['Yakındayken etkileş: {etkiles}'], d: ['Yaklaşınca çıkan düğmeye dokun'], b: ['Yakındayken dokun: konuş, oku, al'] },
  ciftZipla: { k: ['Havadayken bir daha zıpla: {zipla}'], d: ['Havadayken {zipla} düğmesine bir daha dokun'], b: ['Havadayken bir daha dokun, yeniden zıpla'] },
  suzul: { k: ['Süzül: havada {zipla} basılı tut'], b: ['Havadayken basılı tut, süzül'] },
  dolunay: { k: ['Dolunay atışı: {at} basılı tut, sonra bırak'], b: ['Aşağı bak, “Dolunay”a dokun', 'Ay dolunca hedefe bakıp bir daha dokun'] },
};

export const SON = [
  { yazi: 'Fener ışığını geri aldı. Önce titredi, sonra bütün körfezi bir solukta aydınlattı.' },
  { yazi: 'Denizin dibindeki kırıklar tek tek yükseldi. Çatlayan ay, kendi sesine doğru toplandı.' },
  d('(Bir tını. Bu sefer cevabı gökten geldi.)'),
  { yazi: 'Dolun gitmedi. Ay, yüreğinin asanın ucunda kalmasına razı oldu; ne de olsa birinin gelgiti çekmesi gerek.' },
  n('Haydi, eve gel Yosa. Deniz döndü. Çay da demlendi.'),
];
