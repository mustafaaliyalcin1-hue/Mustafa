/* =====================================================================
   Kaçak Plaka · HİKAYE MODU: "Kırık Pusula"
   İki ana karakter (Kerem Aksoy, Zeynep Arslan), 3 bölüm, 9 görev + 1 gizli görev,
   ara sahne konuşmaları, şehre saklanmış 6 "Martı tüyü".
   Oyuna dokunmadan çalışır: index.html yalnızca window.__tt köprüsünü açar ve bu dosyayı yükler.
   Karakter modelleri ayrı modülde: window.KARAKTER.sec(id) varsa çağrılır, 'karakter' olayı dinlenir.
   Kayıt: localStorage 'tepetaklak2.hikaye'
   ===================================================================== */
import * as THREE from 'three';

const KAYIT_ANAHTAR = 'tepetaklak2.hikaye';
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/* ---------------- KADRO ---------------- */
const KADRO = {
  kerem:  { ad: 'Kerem Aksoy',   kisa: 'Kerem',  renk: '#7fc97f', bas: 'KA', rol: 'Eski ralli pilotu · gece kuryesi',
            bio: '34 yaşında. Üç yıl önce Kapadokya Rallisi\'nde frenleri tutmayınca takla attı; suç ona yıkıldı, lisansı alındı. Şimdi geceleri paket taşıyor. Az konuşur, direksiyonu konuşturur.' },
  zeynep: { ad: 'Zeynep Arslan', kisa: 'Zeynep', renk: '#ff9a3c', bas: 'ZA', rol: 'Oto tamircisi · elektronik dehası',
            bio: '26 yaşında. Babasının dükkânı Arslan Oto\'da büyüdü; motoru kulağıyla, devreyi gözüyle çözer. Babasının borçları yüzünden dükkân Karaca Lojistik\'in eline geçmek üzere.' },
  baron:  { ad: 'Vural Karaca',  kisa: 'Karaca', renk: '#e3263b', bas: 'VK', rol: 'Karaca Lojistik\'in sahibi' },
  tilki:  { ad: 'Cüneyt "Tilki" Er', kisa: 'Tilki', renk: '#c9a227', bas: 'CT', rol: 'Karaca\'nın şoförü' },
  nihat:  { ad: 'Komiser Nihat Tan', kisa: 'Komiser', renk: '#3e8bff', bas: 'NT', rol: 'Dürüst bir komiser' },
  hasan:  { ad: 'Hasan Arslan',  kisa: 'Hasan Usta', renk: '#b08968', bas: 'HA', rol: 'Zeynep\'in babası' },
  marti:  { ad: 'Martı',         kisa: 'Martı',  renk: '#e6edf5', bas: '?',  rol: 'Telsizdeki gizemli ses' },
  selin:  { ad: 'Selin Tuna',    kisa: 'Selin',  renk: '#e6edf5', bas: 'ST', rol: 'Kerem\'in eski yardımcı pilotu' },
  anlatici:{ ad: '',             kisa: '',       renk: '#8d96a3', bas: '' },
};

/* ---------------- HİKAYE + GÖREVLER ----------------
   Adım türleri:
   git     {yer, r, sure, yaya, arac, yazi, ad}      hedef noktaya ulaş
   bekle   {sn, r, yavas, yaya, yazi}                son hedefin yanında bekle
   kovala  {renk, ad, hiz, yakala, sn, sure}         kaçan aracı yakala
   takip   {renk, ad, hiz, min, max, sn}             fark ettirmeden izle
   kac     {yildiz, sebep}                           polisten kurtul
   havada  {sn}                                      toplam havada kalma
   hiz     {kmh}                                     hıza ulaş
   konus   {satir:[[kim,metin],...]}                 ara sahne
   karakter{kim}                                     karakter değiştir
   yer: 'hosp' hastane, 'kara' karakol, 'hava' havalimanı, 'smug' kaçakçı limanı,
        'uzak:min:max' oyuncudan bu uzaklıkta bir kavşak, 'arac' izlenen aracın durduğu yer, 'son' önceki hedef */
const BOLUMLER = [
  { no: 1, ad: 'Gece Kuryesi' },
  { no: 2, ad: 'Sistemin İçinde' },
  { no: 3, ad: 'Kırık Pusula' },
];

const GOREVLER = [
  /* ===== BÖLÜM 1 ===== */
  { id: 'g1', bolum: 1, kim: 'kerem', ad: 'Son Teslimat', odul: 1500,
    ozet: 'Telsizdeki yabancı ses Kerem\'e bir paket teslimatı veriyor. Soru sormak yok.',
    giris: [
      ['anlatici', 'Üç yıl önce. Kapadokya Rallisi, son etap. Bir viraj, tutmayan frenler, dört takla.'],
      ['anlatici', 'Kerem Aksoy kurtuldu. Yardımcı pilotu Selin Tuna ise o geceden sonra bir daha görülmedi.'],
      ['anlatici', 'Bugün. Kerem artık geceleri paket taşıyor.'],
      ['marti', 'Kerem Aksoy. Beni tanımıyorsun, ama ben seni iyi tanırım.'],
      ['kerem', 'Bu frekansı kim verdi sana?'],
      ['marti', 'Önemli değil. Karaca Lojistik\'in arka kapısında bir paket var. Al, Arslan Oto\'ya götür. Ücreti iyi.'],
      ['kerem', 'Karaca... Ralliye sponsor olan Karaca mı?'],
      ['marti', 'Saat işliyor, pilot.'],
    ],
    adim: [
      { t: 'git', yer: 'uzak:220:380', ad: 'Karaca Lojistik arka kapısı', arac: true, yazi: 'Paketi almak için Karaca Lojistik\'e git' },
      { t: 'bekle', sn: 3, r: 12, yavas: true, yazi: 'Dur, paketi yüklesinler' },
      { t: 'konus', satir: [['kerem', 'Paket ağır. Üstünde ne yazı var ne etiket.'], ['marti', 'Arslan Oto. Hızlı ama dikkatli, içindeki kırılır.']] },
      { t: 'git', yer: 'uzak:380:560', ad: 'Arslan Oto', arac: true, sure: 'oto', kirilgan: true, yazi: 'Paketi süre bitmeden Arslan Oto\'ya götür, kaza yapma' },
    ],
    cikis: [
      ['zeynep', 'Kapalıyız! Ha, kurye misin? Kimden geliyor bu?'],
      ['kerem', 'Bilmiyorum. Telsizde bir ses. Kendine Martı diyor.'],
      ['zeynep', 'Açalım bakalım... Bu bir motor beyni. Ralli aracından sökülmüş.'],
      ['zeynep', 'Üstünde bir numara kazınmış: 27.'],
      ['kerem', '...27 benim aracımdı. Takla attığım araç.'],
    ] },

  { id: 'g2', bolum: 1, kim: 'zeynep', ad: 'Çekici', odul: 1800,
    ozet: 'Karaca\'nın çekicisi babasının arabasını götürüyor. Zeynep fark ettirmeden peşine düşüyor.',
    giris: [
      ['hasan', 'Zeynep! Karaca\'nın adamları geldi, arabamı çekiciye bağladılar. Borç diyorlar, senet diyorlar!'],
      ['zeynep', 'Baba sakin ol. O arabanın bagajında bütün dükkânın defterleri var.'],
      ['zeynep', 'Peşlerine düşeceğim. Bakalım nereye götürüyorlar.'],
      ['anlatici', 'İpucu: Çok yaklaşırsan fark ederler, çok uzak kalırsan kaybedersin.'],
    ],
    adim: [
      { t: 'takip', renk: 0xd6a21e, ad: 'Çekici', hiz: 12.5, min: 14, max: 95, sn: 55, arac: true, yazi: 'Çekiciyi fark ettirmeden izle' },
      { t: 'git', yer: 'arac', ad: 'Karaca deposu', r: 16, yaya: true, yazi: 'Arabadan in, yürüyerek depoya yaklaş' },
      { t: 'bekle', sn: 5, r: 16, yaya: true, yazi: 'Saklan ve fotoğraf çek' },
    ],
    cikis: [
      ['zeynep', 'Depoda en az otuz araba var. Hepsi el konmuş, hepsi borçlu esnafın.'],
      ['zeynep', 'Ve şu duvardaki pano... "Kapadokya 27 · fren hattı · ödeme yapıldı."'],
      ['zeynep', 'Kurye çocuğa bunu göstermem lazım.'],
    ] },

  { id: 'g3', bolum: 1, kim: 'kerem', ad: 'Tilki', odul: 2200,
    ozet: 'Biri motor beynini çalıp kaçıyor. Kerem yetişmek zorunda.',
    giris: [
      ['zeynep', 'Kerem! Motor beynini masada bırakmıştım, biri kapıp siyah bir arabaya bindi!'],
      ['kerem', 'Görüyorum. Plakası yok.'],
      ['marti', 'O Cüneyt Er. Herkes ona Tilki der. Karaca\'nın şoförü. Kaçırırsan o kanıt bir daha bulunmaz.'],
      ['kerem', 'Kemerini bağla, Zeynep.'],
    ],
    adim: [
      { t: 'kovala', renk: 0x15171c, ad: 'Tilki', hiz: 21, yakala: 9, sn: 2.5, sure: 150, arac: true, ates: true, yazi: 'Tilki\'yi durdur: arabasına çarp ya da yanında kal. Yan koltuktaki adam ateş ediyor!' },
      { t: 'konus', satir: [
        ['tilki', 'Sen bittin, pilot! Çocuklar, gelin!'],
        ['anlatici', 'Köşeden siyah bir minibüs fren yapıyor. Dört silahlı adam iniyor.'],
        ['zeynep', 'Kerem! Torpidoda babamın ruhsatlı tabancası var, al!'],
      ] },
      { t: 'catisma', yer: 'son', sayi: 4, ad: 'Tilki\'nin adamları', hp: 45, yazi: 'Arabadan in, siper al ve Tilki\'nin adamlarını etkisiz hale getir' },
    ],
    cikis: [
      ['tilki', 'Tamam, tamam! Al şu kutuyu. Ben sadece şoförüm.'],
      ['kerem', 'Üç yıl önce de şoför müydün?'],
      ['tilki', 'Patron o gece seni yakmak istemedi, pilot. Asıl hedef yardımcı pilotundu. O kız fazla şey biliyordu.'],
      ['kerem', 'Selin...'],
      ['anlatici', 'Tilki karanlık bir sokağa dalıp kayboldu.'],
    ] },

  /* ===== BÖLÜM 2 ===== */
  { id: 'g4', bolum: 2, kim: 'zeynep', ad: 'Kırmızı Alarm', odul: 2500,
    ozet: 'Zeynep kanıtı Komiser Nihat\'a götürmek istiyor. Karaca bir adım önde.',
    giris: [
      ['zeynep', 'Motor beyninin hafızasını okudum. Frenler yarışın ortasında uzaktan kesilmiş. Kayıt burada.'],
      ['kerem', 'Kime götüreceğiz? Karaca\'nın her yerde adamı var.'],
      ['zeynep', 'Babamın eski müşterisi Komiser Nihat. Rüşvet almayan tek polis derler.'],
    ],
    adim: [
      { t: 'git', yer: 'kara', ad: 'Karakol', arac: true, sure: 'oto', yazi: 'Kanıtı karakola, Komiser Nihat\'a götür' },
      { t: 'konus', satir: [
        ['nihat', 'Zeynep Hanım? Ne oldu?'],
        ['zeynep', 'Komiserim, Karaca Lojistik üç yıl önce bir ralli kazası ayarlamış. Kanıt bende.'],
        ['nihat', 'Telsize bak... Az önce senin plakanla bir ihbar geldi: "Çalıntı araç." Bu Karaca\'nın işi.'],
        ['nihat', 'Seni burada tutamam, ekipler yoldadır. Git, kendini temize çıkar. Ben kanıtın kopyasını saklıyorum.'],
      ] },
      { t: 'kac', yildiz: 2, sebep: 'Çalıntı araç ihbarı (Karaca\'nın tuzağı)', yazi: 'Polisten kurtul' },
    ],
    cikis: [
      ['zeynep', 'Kurtuldum. Karaca artık beni tanıyor.'],
      ['marti', 'Şimdi ne yapacağınızı söyleyeyim. Karaca cumartesi gecesi bir yeraltı yarışı düzenliyor. Kendisi de orada olacak.'],
      ['marti', 'Kerem içeri girebilirse, Karaca\'yı ağzından kaçırırken kaydedebiliriz.'],
    ] },

  { id: 'g5', bolum: 2, kim: 'kerem', ad: 'Giriş Sınavı', odul: 2800,
    ozet: 'Yeraltı yarışına girmek için Kerem\'in eski günlerindeki gibi sürdüğünü kanıtlaması gerek.',
    giris: [
      ['tilki', 'Yine mi sen? Bu yarışlarda kaybedenin arabası da parası da gider. Her önüne gelen giremez.'],
      ['kerem', 'Ne istiyorsun?'],
      ['tilki', 'Masada para var, pilot. Patron kime yatırım yaptığını görmek ister. 150\'yi geç, sonra adamımızın arabasına yetiş, yan yana getir. Adamlarımız izliyor.'],
    ],
    adim: [
      { t: 'hiz', kmh: 150, arac: true, yazi: 'Saatte 150 km\'yi geç' },
      { t: 'kovala', renk: 0x1c1f24, ad: 'Tilki\'nin arabası', hiz: 26, yakala: 12, sn: 2, sure: 90, arac: true, yazi: 'Tilki\'nin siyah arabasına yetiş ve 2 saniye yanında kal' },
    ],
    cikis: [
      ['tilki', 'Hâlâ eskisi gibisin. Patron seni görmek istiyor.'],
      ['baron', 'Kerem Aksoy. Yıllar seni yıpratmamış.'],
      ['kerem', 'Siz de hiç değişmemişsiniz, Vural Bey.'],
      ['baron', 'Geçmişi kurcalama, evlat. Bazı kazalar kaza olarak kalmalı.'],
      ['zeynep', '(telsizden) Kaydettim. Ama bu yetmez, itiraf değil.'],
    ] },

  { id: 'g5b', bolum: 2, kim: 'zeynep', ad: 'Depo Baskını', odul: 3400,
    ozet: 'Babasının defterleri Karaca\'nın deposunda. Zeynep içeri dalıyor, kapıda silahlı adamlar var.',
    giris: [
      ['zeynep', 'Kayıt yetmiyorsa defterler yeter. Babamın arabasının bagajında Karaca\'ya ödenen her kuruş yazılı.'],
      ['kerem', 'Depoda en az altı adam var. Tek başına girme.'],
      ['zeynep', 'Sen Karaca\'nın yarışındasın, yokluğun dikkat çeker. Ben hallederim.'],
      ['marti', 'Kapıdakiler taramalı taşıyor. Kasaların arkasında kal, kafanı kaldırınca ateş et.'],
    ],
    adim: [
      { t: 'git', yer: 'uzak:280:420', ad: 'Karaca deposu', arac: true, yazi: 'Karaca\'nın deposuna git' },
      { t: 'catisma', yer: 'son', sayi: 6, ad: 'Depo bekçileri', hp: 55, silah: 'taramali', yazi: 'Depoyu ele geçir: bekçileri etkisiz hale getir' },
      { t: 'bekle', sn: 4, r: 14, yaya: true, yazi: 'Bagajdan defterleri al' },
      { t: 'kac', yildiz: 2, sebep: 'Depoda silahlı çatışma', yazi: 'Silah sesleri polisi getirdi. Kurtul' },
    ],
    cikis: [
      ['zeynep', 'Defterler bende. Her sayfada Karaca\'nın imzası var.'],
      ['hasan', '(telefonda) Kızım, sesler geldi, iyi misin?'],
      ['zeynep', 'İyiyim baba. Bu sefer kazanan biz olacağız.'],
    ] },

  { id: 'g6', bolum: 2, kim: 'zeynep', ad: 'Liman Gecesi', odul: 3200,
    ozet: 'Karaca\'nın asıl işi limanda. Zeynep konteynerleri belgeleyecek.',
    giris: [
      ['marti', 'Karaca\'nın lojistiği sadece kılıf. Asıl para limandaki konteynerlerde.'],
      ['zeynep', 'Ne var içlerinde?'],
      ['marti', 'Git ve kendin gör. Dikkat et, bekçiler hızlı hareketi fark eder.'],
    ],
    adim: [
      { t: 'git', yer: 'smug', ad: 'Liman', arac: true, yazi: 'Limana git' },
      { t: 'bekle', sn: 8, r: 22, yavas: true, yazi: 'Yavaşça yaklaş ve konteynerleri belgele (yavaş ol)' },
      { t: 'konus', satir: [['anlatici', 'Bir fener yanıyor. "Kim var orada?"'], ['marti', 'Fark edildin! Kaçamazsın, önce onları durdur.']] },
      { t: 'catisma', yer: 'son', sayi: 5, ad: 'Liman bekçileri', hp: 50, yazi: 'Konteynerlerin arkasına geç, bekçileri etkisiz hale getir' },
      { t: 'kac', yildiz: 2, sebep: 'Limanda silahlı çatışma', yazi: 'Polis yolda. Limandan kaç' },
    ],
    cikis: [
      ['zeynep', 'Konteynerlerde sahte faturalı yedek parça var. Kazalı arabaların parçaları, yeni diye satılıyor.'],
      ['zeynep', 'Fren hatları da dahil. Karaca kaç kişinin hayatıyla oynadı kim bilir.'],
      ['kerem', 'Artık elimizde yeterince şey var.'],
    ] },

  { id: 'g7', bolum: 2, kim: 'kerem', ad: 'Çifte Oyun', odul: 3600,
    ozet: 'Karaca Hasan Usta\'yı tehdit ediyor. Kerem dikkati dağıtırken Zeynep babasına koşuyor.',
    giris: [
      ['hasan', '(telefonda) Zeynep... Kızım, birileri dükkâna girdi. Ben iyiyim, hastaneye geldim ama...'],
      ['zeynep', 'Baba! Geliyorum!'],
      ['kerem', 'Dur. Seni izliyorlar. Ben havalimanı yoluna gidip onları peşime takarım, sen hastaneye git.'],
    ],
    adim: [
      { t: 'git', yer: 'hava', ad: 'Havalimanı yolu', arac: true, sure: 'oto', yazi: 'Karaca\'nın adamlarını havalimanına doğru peşine tak' },
      { t: 'catisma', yer: 'son', sayi: 4, ad: 'Takipçiler', hp: 50, yazi: 'Takipçiler yetişti. Siper al ve karşılık ver' },
      { t: 'karakter', kim: 'zeynep' },
      { t: 'konus', satir: [['zeynep', 'Kerem onları çekti. Şimdi sıra bende.']] },
      { t: 'git', yer: 'hosp', ad: 'Hastane', sure: 'oto', yazi: 'Hastaneye, babanın yanına git' },
      { t: 'bekle', sn: 4, r: 20, yaya: true, yazi: 'Yürüyerek içeri gir ve babanı bul' },
    ],
    cikis: [
      ['hasan', 'Kızım... Korkma, sadece biraz sarsıldım.'],
      ['hasan', 'Karaca bana bir zarf bıraktı. Üstünde martı resmi var. "Selin hayatta" yazıyor.'],
      ['zeynep', 'Kerem bunu duymalı.'],
    ] },

  /* ===== BÖLÜM 3 ===== */
  { id: 'g8', bolum: 3, kim: 'zeynep', ad: 'Martı\'nın İzi', odul: 4000,
    ozet: 'Telsizdeki ses kendini ele veriyor. Zeynep beyaz bir arabayı izliyor.',
    giris: [
      ['zeynep', 'Martı, beni duyuyor musun? Babama bıraktıkları zarfta "Selin hayatta" yazıyor. Sen kimsin?'],
      ['marti', '...Beyaz arabayı görüyor musun? Peşimden gel. Yalnız gel.'],
    ],
    adim: [
      { t: 'takip', renk: 0xeef1f4, ad: 'Martı', hiz: 13.5, min: 12, max: 100, sn: 50, arac: true, yazi: 'Martı\'nın beyaz arabasını izle' },
      { t: 'git', yer: 'arac', ad: 'Martı', r: 14, yaya: true, yazi: 'Arabadan in ve Martı\'yla yüzleş' },
    ],
    cikis: [
      ['selin', 'Merhaba, Zeynep. Ben Selin. Selin Tuna.'],
      ['zeynep', 'Kerem\'in yardımcı pilotu... Herkes öldün sanıyor!'],
      ['selin', 'Öyle sanmaları gerekiyordu. Kazadan önce Karaca\'nın parça kaçakçılığını öğrendim. Frenleri benim için kestiler, Kerem\'i değil.'],
      ['selin', 'Üç yıldır saklanıp kanıt topluyorum. Kerem\'i bulmam gerekiyordu, ama ona yüzümü gösteremedim.'],
      ['zeynep', 'O zaman bugün gösterirsin. Karaca kaçmaya hazırlanıyor.'],
    ] },

  { id: 'g9', bolum: 3, kim: 'kerem', ad: 'Son Etap', odul: 10000,
    ozet: 'Final. Karaca ülkeden kaçmak üzere. Kerem onu durduracak, Zeynep kanıtları komisere yetiştirecek.',
    giris: [
      ['selin', 'Kerem. Benim.'],
      ['kerem', '...Selin? Üç yıl... Üç yıl seni aradım.'],
      ['selin', 'Biliyorum. Sonra konuşuruz. Karaca şu an havalimanı yolunda, kırmızı arabada.'],
      ['zeynep', 'Kanıtların hepsi bende. Komiser Nihat bekliyor. Sen Karaca\'yı durdur, ben karakola yetişirim.'],
      ['kerem', 'Son etap. Bu sefer frenler sağlam.'],
    ],
    adim: [
      { t: 'kovala', renk: 0x9c0f1b, ad: 'Karaca', hiz: 23, yakala: 9, sn: 3, sure: 170, arac: true, ates: true, polis: 2, yazi: 'Karaca\'nın kırmızı arabasını durdur: çarp, sıkıştır. Polis de peşinde!' },
      { t: 'konus', satir: [
        ['anlatici', 'Karaca\'nın arabası kaldırıma çıkıp duruyor. Arkadaki iki cipten korumaları iniyor.'],
        ['baron', 'Bitirin şunu!'],
      ] },
      { t: 'catisma', yer: 'son', sayi: 6, ad: 'Karaca\'nın korumaları', hp: 70, silah: 'taramali', zor: 1.3, yazi: 'Korumaları etkisiz hale getir' },
      { t: 'konus', satir: [
        ['baron', 'Beni durdurabileceğini mi sanıyorsun? Bu şehrin yarısı bana borçlu!'],
        ['kerem', 'Borçlarını bugün ödüyorsun, Vural Bey.'],
        ['selin', 'Zeynep, sıra sende. Karaca\'nın adamları polise yine ihbar verdi!'],
      ] },
      { t: 'karakter', kim: 'zeynep' },
      { t: 'kac', yildiz: 3, sebep: 'Karaca\'nın sahte ihbarı', yazi: 'Sahte ihbarla peşine düşen ekiplerden kurtul' },
      { t: 'git', yer: 'kara', ad: 'Karakol', sure: 'oto', yazi: 'Kanıtları Komiser Nihat\'a yetiştir' },
    ],
    cikis: [
      ['nihat', 'Kanıtlar tam. Parça kaçakçılığı, sahte ihbar ve üç yıl önceki fren sabotajı.'],
      ['nihat', 'Vural Karaca, tutuklusunuz.'],
      ['baron', 'Avukatım...'],
      ['nihat', 'Avukatınız da Tilki\'nin ifadesini okuyor şu an.'],
      ['hasan', 'Dükkân bizim kaldı kızım. Bütün esnafın arabaları geri veriliyor.'],
      ['selin', 'Kerem... Yarış komisyonu lisansını geri veriyor. Yeni sezonda yardımcı pilota ihtiyacın var mı?'],
      ['kerem', 'Kemerini bağla, Selin.'],
      ['zeynep', 'Aracı ben hazırlarım. Numarası 27 olsun.'],
      ['anlatici', 'SON. Ama şehirde hâlâ altı martı tüyü saklı...'],
    ],
    haber: ['tutuklama', 'Karaca Lojistik\'in sahibi tutuklandı', 'Parça kaçakçılığı ve üç yıl önceki ralli kazasının sabotajla yapıldığı ortaya çıktı. Ralli pilotu Kerem Aksoy aklandı.'] },

  /* ===== GİZLİ GÖREV (6 martı tüyü) ===== */
  { id: 'g10', bolum: 3, kim: 'kerem', ad: 'Martı\'nın Sırrı', odul: 7500, gizli: true,
    ozet: 'Altı martı tüyünü buldun. Selin son bir etap hazırlamış.',
    giris: [
      ['selin', 'Altı tüyün hepsini bulmuşsun. Her birini sakladığım yerler eski ralli rotamızdı.'],
      ['selin', 'Kapadokya\'nın son etabını hatırlıyor musun? Hiç bitiremedik.'],
      ['kerem', 'Bu sefer bitiririz.'],
      ['selin', 'Dört kontrol noktası, bir süre. Ben not okuyorum: düz, sağ dört, atla, sakın frene basma...'],
    ],
    adim: [
      { t: 'git', yer: 'uzak:200:300', ad: 'Kontrol 1', arac: true, sure: 'oto', yazi: 'Ralli etabı: Kontrol noktası 1' },
      { t: 'git', yer: 'uzak:200:300', ad: 'Kontrol 2', arac: true, sure: 'oto', yazi: 'Kontrol noktası 2' },
      { t: 'git', yer: 'uzak:200:300', ad: 'Kontrol 3', arac: true, sure: 'oto', yazi: 'Kontrol noktası 3' },
      { t: 'git', yer: 'uzak:200:300', ad: 'Finiş', arac: true, sure: 'oto', yazi: 'Finiş' },
    ],
    cikis: [
      ['selin', 'Etap tamam. Üç yıl gecikmeli, ama birinciyiz.'],
      ['kerem', 'Teşekkürler, Martı.'],
      ['anlatici', 'Gizli son açıldı: Kerem\'in garajında 27 numaralı ralli aracının fotoğrafı asılı.'],
    ] },
];

/* martı tüyleri: başlangıç kavşağına göre kavşak kaydırmaları */
const TUYLER = [[3, -2], [-5, 1], [8, 4], [-2, -6], [11, -3], [-9, 5]];

/* ---------------- DURUM ---------------- */
const K = (() => { try { return Object.assign({ bitti: [], tuy: [], aktif: 'kerem', yeni: true }, JSON.parse(localStorage.getItem(KAYIT_ANAHTAR) || '{}')); } catch (_) { return { bitti: [], tuy: [], aktif: 'kerem', yeni: true }; } })();
const kaydet = () => { try { localStorage.setItem(KAYIT_ANAHTAR, JSON.stringify(K)); } catch (_) {} };

let T = null;           // window.__tt
const G = {             // görev çalışma durumu
  on: false, gorev: null, k: 0, adim: null, st: null, hedef: null, sonHedef: null,
  t: 0, uyari: '', arac: null,
};
const $ = id => document.getElementById(id);
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const nf = x => Math.round(x).toLocaleString('tr-TR');

function oyuncuPos() { const F = T.FOOT; return F.on ? F.pos : T.car.pos; }
function yayada() { return !!T.FOOT.on; }
function hizMS() { const c = T.car; return yayada() ? 0 : Math.hypot(c.vel.x, c.vel.z); }
function serbestte() { return T.S.mode === 'serbest' && !T.S.menuDemo; }
function oynuyor() { return serbestte() && T.S.ui === 'play' && (T.S.phase === 'play' || T.S.phase === 'ended'); }

/* ---------------- KARAKTER ---------------- */
function karakterSec(id, sessiz) {
  K.aktif = id; kaydet();
  try { if (window.KARAKTER && typeof window.KARAKTER.sec === 'function' && window.KARAKTER.aktif !== id) window.KARAKTER.sec(id); } catch (_) {}
  aktifRozet();
  if (!sessiz) { T.pop(KADRO[id].kisa + ' olarak oynuyorsun', 'gold'); }
}
window.addEventListener('karakter', e => { const id = e && e.detail && e.detail.id; if (KADRO[id] && (id === 'kerem' || id === 'zeynep')) { K.aktif = id; kaydet(); aktifRozet(); } });

/* ---------------- ŞEHİRDE YER BULMA ---------------- */
function dugumGecerli(i, j) {
  const C = T.CITY, x = C.nx(i), z = C.nz(j);
  if (C.waterAt && C.waterAt(x, z, 2)) return false;
  let acik = 0; for (let d = 0; d < 4; d++) if (!C.edgeClosed(i, j, d)) acik++;
  return acik >= 2;
}
function yakinDugum(x, z) {
  const C = T.CITY, i0 = Math.round((x - C.nx(0)) / C.B), j0 = Math.round((z - C.nz(0)) / C.B);
  for (let r = 0; r < 6; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) {
    if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
    if (dugumGecerli(i0 + di, j0 + dj)) return { i: i0 + di, j: j0 + dj, x: C.nx(i0 + di), z: C.nz(j0 + dj) };
  }
  return { i: i0, j: j0, x: C.nx(i0), z: C.nz(j0) };
}
function uzakDugum(min, max, yon) {
  const p = oyuncuPos();
  for (let k = 0; k < 60; k++) {
    const a = yon != null && k < 30 ? yon + (Math.random() - .5) * 1.6 : Math.random() * Math.PI * 2, d = min + Math.random() * (max - min);
    const n = yakinDugum(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d), dd = Math.hypot(n.x - p.x, n.z - p.z);
    if (dd > min * .8 && dd < max * 1.25) return n;
  }
  return yakinDugum(p.x + min, p.z);
}
function yerBul(spec) {
  if (spec === 'son' && G.sonHedef) return G.sonHedef;
  if (spec === 'arac' && G.arac) return { x: G.arac.x, z: G.arac.z };
  if (/^uzak:/.test(spec)) { const [, a, b] = spec.split(':'); return uzakDugum(+a, +b); }
  if (['hosp', 'kara', 'hava', 'smug'].includes(spec)) {
    let s = null; try { s = T.accSpot(spec); } catch (_) {}
    if (s) { const n = yakinDugum(s.cx, s.cz), p = oyuncuPos(); if (Math.hypot(n.x - p.x, n.z - p.z) < 1500) return n; }
    return uzakDugum(400, 650);
  }
  return uzakDugum(250, 400);
}

/* ---------------- 3B İŞARETLER ---------------- */
let ISR = null;
function isaretKur() {
  const g = new THREE.Group(); g.visible = false;
  const isik = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 90, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  isik.position.y = 45; g.add(isik);
  const halka = new THREE.Mesh(new THREE.RingGeometry(5.2, 6.2, 48), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide }));
  halka.rotation.x = -Math.PI / 2; halka.position.y = .12; g.add(halka);
  T.scene.add(g);
  // izlenen/kovalanan aracın üstündeki ok
  const ok = new THREE.Mesh(new THREE.ConeGeometry(.75, 1.5, 4), new THREE.MeshBasicMaterial({ color: 0xe3263b, depthTest: false, transparent: true }));
  ok.rotation.x = Math.PI; ok.renderOrder = 20; ok.visible = false; T.scene.add(ok);
  ISR = { g, isik, halka, ok };
}
function isaretGoster(h, r) {
  if (!ISR) return;
  ISR.g.visible = !!h; if (!h) return;
  ISR.g.position.set(h.x, 0, h.z);
  const s = (r || 10) / 6; ISR.halka.scale.set(s, s, s); ISR.isik.scale.set(s * .9, 1, s * .9);
}

/* ---------------- GÖREV BAŞLANGIÇ İŞARETLERİ (kullanıcı istedi: görevler menüden değil, oyunun içinde) ----------------
   Sıradaki görev(ler) şehirde karakter renginde bir ışık sütunuyla işaretlenir; içine yürüyerek ya da yavaşça arabayla girince görev başlar.
   Yer bir kez seçilir ve kaydedilir (K.bn). Başarısız olunca işaretten çıkıp yeniden girmek gerekir. */
const BN = { pool: [], cik: {}, yakin: {} };
function siradakiler() { return GOREVLER.filter(g => acikMi(g) && !K.bitti.includes(g.id)); }
function bnYer(g) {
  if (!K.bn) K.bn = {};
  let y = K.bn[g.id];
  if (y) { const p = oyuncuPos(); if (Math.hypot(y.x - p.x, y.z - p.z) > 1500) y = null; }   // çok uzakta kaldıysa (şehir değişti) yeniden seç
  if (!y) { const n = uzakDugum(160, 300); y = K.bn[g.id] = { x: n.x, z: n.z }; kaydet(); }
  return y;
}
function bnIsaret(k) {
  if (BN.pool[k]) return BN.pool[k];
  const g = new THREE.Group(); g.visible = false;
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const isik = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 70, 28, 1, true), mat); isik.position.y = 35; g.add(isik);
  const hm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide });
  const halka = new THREE.Mesh(new THREE.RingGeometry(3.4, 4.1, 40), hm); halka.rotation.x = -Math.PI / 2; halka.position.y = .12; g.add(halka);
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); sp.scale.set(2.6, 2.6, 1); sp.position.y = 4.2; sp.renderOrder = 15; g.add(sp);
  T.scene.add(g);
  return BN.pool[k] = { g, mat, hm, cv, tex, sp, id: null };
}
function bnCiz(o, g) {
  if (o.id === g.id) return; o.id = g.id; const c = KADRO[g.kim];
  o.mat.color.set(c.renk); o.hm.color.set(c.renk);
  const x = o.cv.getContext('2d'); x.clearRect(0, 0, 128, 128);
  x.fillStyle = c.renk; x.beginPath(); x.arc(64, 64, 56, 0, Math.PI * 2); x.fill(); x.lineWidth = 6; x.strokeStyle = '#111'; x.stroke();
  x.fillStyle = '#111'; x.font = '900 46px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.bas, 64, 67); o.tex.needsUpdate = true;
}
function bnTick(now) {
  const aktif = serbestte() && oynuyor() && !G.on && !DLG.on && !T.S.menuDemo;
  const L = aktif ? siradakiler() : [];
  BN.list = [];
  for (let k = 0; k < Math.max(L.length, BN.pool.length); k++) {
    const g = L[k];
    if (!g) { if (BN.pool[k]) BN.pool[k].g.visible = false; continue; }
    const o = bnIsaret(k), y = bnYer(g); bnCiz(o, g);
    o.g.visible = true; o.g.position.set(y.x, 0, y.z); o.mat.opacity = .16 + Math.sin(now / 420 + k) * .06; o.sp.position.y = 4.2 + Math.sin(now / 500 + k) * .25;
    BN.list.push({ g, y });
    const p = oyuncuPos(), d = Math.hypot(y.x - p.x, y.z - p.z);
    if (d > 9) BN.cik[g.id] = true;
    if (d < 70 && !BN.yakin[g.id]) { BN.yakin[g.id] = true; T.pop(KADRO[g.kim].kisa + ' görevi: ' + g.ad + ' · ışığın içine gir', 'gold'); }
    if (d > 120) BN.yakin[g.id] = false;
    if (d < 4.2 && BN.cik[g.id] !== false && hizMS() < 7) { BN.cik[g.id] = false; o.g.visible = false; gorevBaslat(g); return; }
  }
}

/* ---------------- HEDEF ARAÇ (kovala / takip) ---------------- */
let ARAC_MESH = null;
function aracMesh(renk) {
  if (!ARAC_MESH) { ARAC_MESH = T.buildCar(false, true); T.scene.add(ARAC_MESH.g); }
  try { ARAC_MESH.paint.color.setHex(renk); } catch (_) {}
  ARAC_MESH.g.visible = true; return ARAC_MESH;
}
function aracGizle() { if (ARAC_MESH) ARAC_MESH.g.visible = false; if (ISR) ISR.ok.visible = false; G.arac = null; }

function aracKur(ayar) {
  const p = oyuncuPos(), C = T.CITY;
  const ileri = yayada() ? T.FOOT.yaw || 0 : (T.car.yaw || 0);
  const n = uzakDugum(ayar.bas || 55, (ayar.bas || 55) + 45, ileri);
  // oyuncudan uzaklaşan bir yön seç
  let best = 0, bd = -1e9;
  for (let d = 0; d < 4; d++) { if (C.edgeClosed(n.i, n.j, d)) continue; const s = DIRS[d][0] * (n.x - p.x) + DIRS[d][1] * (n.z - p.z) + Math.random() * 20; if (s > bd) { bd = s; best = d; } }
  const A = { i: n.i, j: n.j, d: best, pts: [], k: 0, f: 0, x: n.x, z: n.z, yaw: Math.atan2(DIRS[best][1], DIRS[best][0]), v: 0, hiz: ayar.hiz || 14, dur: false, renk: ayar.renk || 0x222222 };
  const H = C.HW + 1, o = 2.2, off = d => [-DIRS[d][1] * o, DIRS[d][0] * o];
  const [ox, oz] = off(best);
  A.pts.push({ x: n.x + ox, z: n.z + oz });
  A.ilerlet = () => {
    // sıradaki kavşağa git, orada dön
    const [dx, dz] = DIRS[A.d]; const ni = A.i + dx, nj = A.j + dz; A.i = ni; A.j = nj;
    const nx = C.nx(ni), nz = C.nz(nj);
    const sec = [];
    for (const dd of [A.d, (A.d + 1) % 4, (A.d + 3) % 4]) {
      if (C.edgeClosed(ni, nj, dd)) continue; const ti = ni + DIRS[dd][0], tj = nj + DIRS[dd][1];
      if (C.waterAt && C.waterAt(C.nx(ti), C.nz(tj), 2)) continue;
      // kovalamada oyuncudan uzaklaş
      const pp = oyuncuPos(); const uz = Math.hypot(C.nx(ti) - pp.x, C.nz(tj) - pp.z) - Math.hypot(nx - pp.x, nz - pp.z);
      sec.push({ dd, w: (dd === A.d ? 1.4 : 1) * (ayar.kacar && uz < 0 ? .25 : 1) * (.5 + Math.random()) });
    }
    let dOut = (A.d + 2) % 4; if (sec.length) { sec.sort((a, b) => b.w - a.w); dOut = sec[0].dd; }
    const [ix, iz] = off(A.d), [ex, ez] = off(dOut);
    const giris = { x: nx - dx * H + ix, z: nz - dz * H + iz };
    A.pts.push(giris);
    if (dOut === A.d) A.pts.push({ x: nx + dx * H + ix, z: nz + dz * H + iz });
    else if (dOut === (A.d + 2) % 4) { A.pts.push({ x: nx + ix, z: nz + iz }, { x: nx + ex, z: nz + ez }); }
    else {
      const cx = nx + ix + ex, cz = nz + iz + ez, cikis = { x: nx + DIRS[dOut][0] * H + ex, z: nz + DIRS[dOut][1] * H + ez };
      for (let s = 1; s <= 6; s++) { const t = s / 6, u = 1 - t; A.pts.push({ x: u * u * giris.x + 2 * u * t * cx + t * t * cikis.x, z: u * u * giris.z + 2 * u * t * cz + t * t * cikis.z }); }
    }
    A.d = dOut;
  };
  for (let k = 0; k < 4; k++) A.ilerlet();
  A.m = aracMesh(A.renk);
  G.arac = A; return A;
}
function aracAdim(A, dt, hedefHiz) {
  if (A.dur) { A.v = Math.max(0, A.v - 12 * dt); }
  else A.v += clamp(hedefHiz - A.v, -14 * dt, 7 * dt);
  let s = A.v * dt;
  while (s > 0 && A.k < A.pts.length - 1) {
    const a = A.pts[A.k], b = A.pts[A.k + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1e-3, kal = (1 - A.f) * L;
    if (s < kal) { A.f += s / L; s = 0; } else { s -= kal; A.k++; A.f = 0; }
  }
  if (A.pts.length - A.k < 12) A.ilerlet();
  if (A.k > 40) { A.pts.splice(0, 30); A.k -= 30; }
  const a = A.pts[A.k], b = A.pts[Math.min(A.k + 1, A.pts.length - 1)];
  A.x = a.x + (b.x - a.x) * A.f; A.z = a.z + (b.z - a.z) * A.f;
  if (Math.hypot(b.x - a.x, b.z - a.z) > .01) { const y = Math.atan2(b.z - a.z, b.x - a.x); let dy = y - A.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); A.yaw += dy * Math.min(1, 10 * dt); }
  // virajda yavaşla: ileriye bak
  const c = A.pts[Math.min(A.k + 3, A.pts.length - 1)]; const ileriY = Math.atan2(c.z - A.z, c.x - A.x); let fark = Math.abs(Math.atan2(Math.sin(ileriY - A.yaw), Math.cos(ileriY - A.yaw)));
  A.viraj = fark > .5;
  A.m.g.position.set(A.x, 0, A.z); A.m.g.rotation.set(0, -A.yaw, 0);
  if (ISR) { ISR.ok.visible = true; ISR.ok.position.set(A.x, 3.6 + Math.sin(performance.now() / 250) * .25, A.z); }
}

/* ---------------- ÇATIŞMA: düşmanlar, siperler ----------------
   Düşmanlar oyunun silah sistemine window.__dusman ile bağlanır (cbTargets/cbHit).
   Siper kutuları CITY.boxes'a eklenir: arabalar çarpar, mermiler geçmez, yaya arkasına saklanır. */
const DSM = { list: [], kutular: [], mesh: [], aktif: false };
window.__dusman = DSM.list;
let KUTU_GEO = null, KUTU_MAT = null, BET_MAT = null;
function silahVer(tercih) {
  const CB = T.CB; const k = tercih && T.WPN[tercih] ? tercih : 'tabanca';
  if (!CB.own.has(k)) { CB.own.add(k); if (k !== 'tabanca') CB.own.add('tabanca'); try { T.cbSave(); } catch (_) {} T.pop('Görev silahı: ' + T.WPN[k].name + (k !== 'tabanca' ? ' + Tabanca' : ''), 'gold'); }
  if (CB.dead) return; CB.hp = Math.max(CB.hp, 100);
}
function siperKoy(x, z, w, d, h, beton) {
  if (!KUTU_GEO) { KUTU_GEO = new THREE.BoxGeometry(1, 1, 1); KUTU_MAT = new THREE.MeshStandardMaterial({ color: 0x6b5a43, roughness: .85 }); BET_MAT = new THREE.MeshStandardMaterial({ color: 0x9a9a94, roughness: .95 }); }
  const m = new THREE.Mesh(KUTU_GEO, beton ? BET_MAT : KUTU_MAT); m.scale.set(w, h, d); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; T.scene.add(m); DSM.mesh.push(m);
  DSM.kutular.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, hk: true });
}
function kutularEkle() { // şehir yeniden kurulunca kutular silinir; geri ekle
  const B = T.CITY.boxes; if (!B || !DSM.kutular.length) return; if (B.includes(DSM.kutular[0])) return; for (const b of DSM.kutular) B.push(b);
}
function dusmanKur(h, a) {
  dusmanTemizle();
  const p = oyuncuPos(), C = T.CITY, n = a.sayi || 4, R = C.HW + 3.2;
  // oyuncunun geldiği yön: siperler bu yöne bakar
  const gx = p.x - h.x, gz = p.z - h.z, gl = Math.hypot(gx, gz) || 1, ux = gx / gl, uz = gz / gl;
  const yerler = [];
  for (let k = 0; k < n; k++) { // kavşağın uzak yarısındaki kaldırım ve yollara dağıt
    const ang = Math.atan2(-uz, -ux) + (k - (n - 1) / 2) * (1.9 / Math.max(1, n - 1)) + (Math.random() - .5) * .25;
    const r = (k % 2 ? R + 5 : R) + Math.random() * 3;
    yerler.push([h.x + Math.cos(ang) * r, h.z + Math.sin(ang) * r]);
  }
  const renkler = a.silah === 'taramali' ? [0x1d2128, 0x262a31, 0x30353d] : [0x2b2f36, 0x3b3226, 0x1f2a24];
  yerler.forEach(([x, z], k) => {
    const body = new THREE.Group(); const kisi = kisiYap(renkler[k % 3]); body.add(kisi);
    T.scene.add(body);
    const yaw = Math.atan2(p.z - z, p.x - x);
    const d = { g: body, kisi, x, z, y: 1.45, r: .5, hp: a.hp || 50, maxHp: a.hp || 50, down: 0, siper: true, ad: a.ad || 'Düşman', st: 'siper', t: .5 + Math.random() * 1.5, atesT: 0, yaw, dusus: 0 };
    d.hit = (dmg, w, c) => {
      if (d.down) return; d.hp -= dmg; try { T.sparks(c || { x: d.x, y: 1.2, z: d.z }, 5, 3); } catch (_) {}
      if (d.hp <= 0) { d.down = 1; d.siper = true; T.pop(d.ad + ' etkisiz', 'gold'); }
      else if (d.st === 'ates' && Math.random() < .5) { d.st = 'siper'; d.t = .8 + Math.random(); } // vurulunca sipere kaç
    };
    body.position.set(x, 0, z); body.rotation.y = -yaw;
    // önüne siper: oyuncu yönünde 1.3 m ileride
    const fx = Math.cos(yaw), fz = Math.sin(yaw), cx = x + fx * 1.25, cz = z + fz * 1.25;
    const along = Math.abs(fx) > Math.abs(fz);
    siperKoy(cx, cz, along ? .6 : 1.9, along ? 1.9 : .6, 1.05, k % 2 === 0);
    DSM.list.push(d);
  });
  // oyuncu için siperler: yaklaşma yolunun iki yanında uzun kasalar
  for (const sgn of [-1, 1]) { const bx = h.x + ux * (R + 12) - uz * sgn * 4.5, bz = h.z + uz * (R + 12) + ux * sgn * 4.5; const along = Math.abs(ux) > Math.abs(uz); siperKoy(bx, bz, along ? 1.2 : 2.4, along ? 2.4 : 1.2, 1.7, false); }
  kutularEkle(); DSM.aktif = false;
}
function kisiYap(renk) { // basit yer tutucu insan (karakter modelleri gelince değişir)
  const g = new THREE.Group(), mt = c => new THREE.MeshStandardMaterial({ color: c, roughness: .75 });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const govde = mt(renk), ten = mt(0xc89a74), kot = mt(0x22262d), koyu = mt(0x111111);
  add(new THREE.BoxGeometry(.28, .62, .46), govde, 0, 1.27, 0); add(new THREE.SphereGeometry(.13, 14, 10), ten, 0, 1.74, 0);
  add(new THREE.BoxGeometry(.2, .05, .27), koyu, .02, 1.84, 0);
  for (const z of [.1, -.1]) add(new THREE.CapsuleGeometry(.08, .72, 3, 8), kot, 0, .5, z);
  const kol = add(new THREE.CapsuleGeometry(.06, .5, 3, 8), govde, .22, 1.38, .2); kol.rotation.z = -Math.PI / 2.2;
  add(new THREE.CapsuleGeometry(.06, .5, 3, 8), govde, .22, 1.38, -.12).rotation.z = -Math.PI / 2.2;
  add(new THREE.BoxGeometry(.5, .08, .06), koyu, .62, 1.42, .04);  // silah
  return g;
}
function gorusVar(ax, az, bx, bz, yuk) { // arada yüksek kutu var mı
  const B = T.CITY.boxes;
  for (let t = .06; t <= .94; t += .04) { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; for (const b of B) { if (b.w || b.h < yuk) continue; if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return false; } }
  return true;
}
function ates(o, d, kim, sans, hasar, silah) { // düşman ateşi: iz, ses, isabet
  const p = oyuncuPos(), py = yayada() ? 1.3 : .9;
  const gor = gorusVar(o.x, o.z, p.x, p.z, yayada() ? 1.3 : 1.0);
  const hit = gor && Math.random() < sans * (d < 18 ? 1.35 : d > 45 ? .55 : 1) * (yayada() && T.FOOT.run ? .7 : 1);
  const miss = hit ? 0 : 1.6 + Math.random() * 2.5, ang = Math.random() * Math.PI * 2;
  const hedef = { x: p.x + Math.cos(ang) * miss, y: py + (Math.random() - .3) * (hit ? .3 : 1.2), z: p.z + Math.sin(ang) * miss };
  try {
    const V = THREE.Vector3; const a = new V(o.x, o.y, o.z), b = new V(hedef.x, hedef.y, hedef.z);
    if (!gor) { b.lerpVectors(a, b, .5); }
    T.fxTracer(a, b); T.fxMuzzle(a, false); T.gsfx(silah === 'taramali' ? 'rifle' : 'pistol', d);
    if (hit) T.cbDamage(hasar, kim, silah === 'taramali' ? 'Taramalı' : 'Tabanca');
    else if (!gor) T.sparks(b, 3, 2);
  } catch (_) {}
}
function dusmanTick(dt, a) {
  kutularEkle();
  const p = oyuncuPos(), zor = a.zor || 1;
  for (const d of DSM.list) {
    const dist = Math.hypot(d.x - p.x, d.z - p.z);
    if (d.down) { d.dusus = Math.min(1, d.dusus + dt * 2.5); d.kisi.rotation.z = d.dusus * Math.PI / 2; d.kisi.position.y = 0; continue; }
    if (dist < 85) DSM.aktif = true;
    d.yaw = Math.atan2(p.z - d.z, p.x - d.x); d.g.rotation.y = -d.yaw;
    if (!DSM.aktif) { d.kisi.position.y = -.55; continue; }
    d.t -= dt;
    if (d.st === 'siper') {
      d.siper = true; d.kisi.position.y += (-.6 - d.kisi.position.y) * Math.min(1, dt * 10);
      if (d.t <= 0) { d.st = 'ates'; d.t = 1.4 + Math.random() * 1.8; d.atesT = .35 + Math.random() * .4; }
    } else {
      d.siper = false; d.kisi.position.y += (0 - d.kisi.position.y) * Math.min(1, dt * 10);
      d.atesT -= dt;
      if (d.atesT <= 0 && dist < 75 && !T.CB.dead) { const tara = a.silah === 'taramali'; d.atesT = tara ? .22 + Math.random() * .2 : .65 + Math.random() * .5; ates({ x: d.x + Math.cos(d.yaw) * .6, y: 1.42, z: d.z + Math.sin(d.yaw) * .6 }, dist, d.ad, (tara ? .14 : .26) * zor, tara ? 4 : 7, a.silah); }
      if (d.t <= 0) { d.st = 'siper'; d.t = 1.1 + Math.random() * 1.6; }
    }
  }
}
function dusmanTemizle() {
  for (const d of DSM.list) T.scene.remove(d.g); DSM.list.length = 0;
  for (const m of DSM.mesh) T.scene.remove(m); DSM.mesh.length = 0;
  const B = T.CITY.boxes; if (B) for (const b of DSM.kutular) { const i = B.indexOf(b); if (i >= 0) B.splice(i, 1); }
  DSM.kutular.length = 0; DSM.aktif = false;
}

/* ---------------- GERİLİM MÜZİĞİ (WebAudio ile üretilir, dosya yok) ---------------- */
const MZK = { ctx: null, m: null, seviye: 0, hedef: 0, adim: 0, sonraki: 0 };
function muzik(sev) { MZK.hedef = sev; if (sev > 0 && !MZK.ctx) { try { MZK.ctx = new (window.AudioContext || window.webkitAudioContext)(); MZK.m = MZK.ctx.createGain(); MZK.m.gain.value = 0; MZK.m.connect(MZK.ctx.destination); } catch (_) {} } }
function muzikTick() {
  const c = MZK.ctx; if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const sessiz = T.SET && T.SET.mute; const hedef = sessiz || !oynuyor() && !DLG.on ? 0 : MZK.hedef;
  MZK.m.gain.setTargetAtTime(hedef ? .1 : 0, c.currentTime, .6);
  if (!hedef) return;
  const bpm = hedef >= 2 ? 132 : hedef >= 1 ? 120 : 96, st = 60 / bpm / 2;
  if (MZK.sonraki < c.currentTime) MZK.sonraki = c.currentTime + .05;
  while (MZK.sonraki < c.currentTime + .25) {
    const t = MZK.sonraki, k = MZK.adim % 16, kok = [55, 55, 49, 52][Math.floor(MZK.adim / 16) % 4];
    // bas: sekizlik, karanlık testere + alçak geçiren
    const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = kok * (k % 8 === 6 ? 1.5 : 1); f.type = 'lowpass'; f.frequency.value = 260 + hedef * 140; f.Q.value = 6;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + st * .9);
    o.connect(f); f.connect(g); g.connect(MZK.m); o.start(t); o.stop(t + st);
    // vuruş: 1 ve 3 (çatışmada her dörtlük)
    if (k % (hedef >= 2 ? 2 : 4) === 0) { const d = c.createOscillator(), dg = c.createGain(); d.frequency.setValueAtTime(120, t); d.frequency.exponentialRampToValueAtTime(40, t + .18); dg.gain.setValueAtTime(.9, t); dg.gain.exponentialRampToValueAtTime(.0001, t + .22); d.connect(dg); dg.connect(MZK.m); d.start(t); d.stop(t + .25); }
    // tıkırtı
    if (hedef >= 1 && k % 2 === 1) { const n = c.createBufferSource(); if (!MZK.gur) { const b = c.createBuffer(1, c.sampleRate * .05, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; MZK.gur = b; } n.buffer = MZK.gur; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000; const ng = c.createGain(); ng.gain.setValueAtTime(.25, t); ng.gain.exponentialRampToValueAtTime(.0001, t + .04); n.connect(hp); hp.connect(ng); ng.connect(MZK.m); n.start(t); }
    MZK.adim++; MZK.sonraki += st;
  }
}

/* ---------------- ARAYÜZ ---------------- */
function arayuzKur() {
  const css = document.createElement('style');
  css.textContent = `
#hkHud{position:fixed;z-index:13;top:calc(env(safe-area-inset-top,0px) + 148px);right:16px;width:min(380px,40vw);
  background:rgba(10,12,16,.86);border:1px solid rgba(255,211,77,.35);border-radius:14px;padding:10px 16px 12px;color:#eef0f3;font-family:var(--font-u,system-ui);pointer-events:none}
#hkHud .hkt{display:flex;justify-content:space-between;gap:12px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#ffd34d}
#hkHud .hkt b{color:#8d96a3;font-weight:600}
#hkHud .hko{font-size:16px;font-weight:600;margin-top:4px;line-height:1.3}
#hkHud .hkm{display:flex;gap:14px;align-items:center;margin-top:6px;font-size:14px;color:#c8ced6;font-variant-numeric:tabular-nums}
#hkHud .hkm i{display:inline-block;width:18px;height:18px;line-height:18px;text-align:center;color:#ffd34d;font-style:normal;font-weight:900}
#hkHud .hkbar{height:5px;border-radius:3px;background:rgba(255,255,255,.12);margin-top:8px;overflow:hidden}#hkHud .hkbar>b{display:block;height:100%;width:0;background:#ffd34d}
#hkHud .hkw{color:#ff6b6b;font-weight:700;margin-top:4px;font-size:14px}
#hkHud .hkw:empty{display:none}
body.touch #hkHud{top:calc(env(safe-area-inset-top,0px) + 96px);right:10px;width:min(300px,42vw);padding:8px 12px 10px}body.touch #hkHud .hko{font-size:14px}
#hkDlg{position:fixed;inset:0;z-index:40;pointer-events:auto;display:flex;flex-direction:column;justify-content:space-between;cursor:pointer;font-family:var(--font-u,system-ui)}
#hkDlg .bar{height:11vh;background:#000}
#hkDlg .alt{position:relative;background:#000;padding:16px 24px calc(env(safe-area-inset-bottom,0px) + 18px);min-height:16vh;display:flex;gap:16px;align-items:flex-start;justify-content:center}
#hkDlg .bas{flex:0 0 auto;width:54px;height:54px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:18px;color:#0b0d11;border:2px solid rgba(255,255,255,.4)}
#hkDlg .bas.yok{display:none}
#hkDlg .yaz{max-width:760px;flex:1}
#hkDlg .kim{font-size:13px;letter-spacing:.16em;text-transform:uppercase;font-weight:700}
#hkDlg .rol{font-size:12px;color:#8d96a3;margin-left:8px;letter-spacing:.04em;text-transform:none;font-weight:500}
#hkDlg .met{font-size:19px;line-height:1.45;color:#eef0f3;margin-top:4px;min-height:2.9em}
#hkDlg .met.anl{font-style:italic;color:#c8ced6}
#hkDlg .ipu{position:absolute;right:22px;bottom:calc(env(safe-area-inset-bottom,0px) + 10px);font-size:12px;color:#8d96a3;letter-spacing:.1em}
#hkDlg .atla{position:absolute;right:16px;top:calc(env(safe-area-inset-top,0px) + 14px);background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);color:#eef0f3;border-radius:10px;padding:8px 14px;font:600 12px/1 var(--font-u,system-ui);letter-spacing:.12em;cursor:pointer}
#hkDlg .bolum{position:absolute;left:24px;top:calc(env(safe-area-inset-top,0px) + 16px);color:#8d96a3;font-size:12px;letter-spacing:.2em;text-transform:uppercase}
body.touch #hkDlg .met{font-size:16px}
#hkPanel .card{max-width:640px;max-height:86vh;overflow:auto}
#hkPanel .hkchars{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:12px 0 16px}
#hkPanel .hkc{border:1px solid var(--line,rgba(255,255,255,.13));border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:6px;background:rgba(255,255,255,.03);text-align:left;color:inherit;font:inherit;cursor:pointer}
#hkPanel .hkc[aria-pressed="true"]{border-color:var(--c);box-shadow:inset 0 0 0 1px var(--c)}
#hkPanel .hkc .r{display:flex;gap:10px;align-items:center}
#hkPanel .hkc .bas{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-weight:800;color:#0b0d11;background:var(--c)}
#hkPanel .hkc b{font-size:16px}#hkPanel .hkc small{color:var(--dim,#8d96a3);font-size:12.5px;line-height:1.4}
#hkPanel h4{margin:14px 0 6px;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--dim,#8d96a3)}
#hkPanel .hkg{display:flex;gap:12px;align-items:center;border:1px solid var(--line,rgba(255,255,255,.13));border-radius:14px;padding:12px 14px;margin-bottom:8px}
#hkPanel .hkg .n{flex:0 0 auto;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-weight:800;color:#0b0d11}
#hkPanel .hkg .d{flex:1;min-width:0}#hkPanel .hkg .d b{display:block;font-size:15px}#hkPanel .hkg .d small{display:block;color:var(--dim,#8d96a3);font-size:12.5px;line-height:1.4;margin-top:2px}
#hkPanel .hkg.kilit{opacity:.45}
#hkPanel .hkg .btn{flex:0 0 auto}
#hkPanel .hkg .ok{color:var(--good,#5fd38a);font-size:12px;font-weight:700;letter-spacing:.1em}
#hkPanel .hktuy{color:var(--dim,#8d96a3);font-size:13px;margin-top:8px}
#hkFade{position:fixed;inset:0;background:#000;z-index:45;opacity:0;pointer-events:none;transition:opacity .35s}
#bHikaye .rz{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;vertical-align:middle}
@media (max-width:560px){#hkPanel .hkchars{grid-template-columns:1fr}}
`;
  document.head.appendChild(css);

  const hud = document.createElement('div'); hud.id = 'hkHud'; hud.hidden = true;
  hud.innerHTML = '<div class="hkt"><span id="hkAd"></span><b id="hkKim"></b></div><div class="hko" id="hkObj"></div><div class="hkm"><span id="hkMes"></span><span id="hkSure"></span></div><div class="hkbar" id="hkBarW" hidden><b id="hkBar"></b></div><div class="hkw" id="hkUy"></div>';
  document.body.appendChild(hud);

  const dlg = document.createElement('div'); dlg.id = 'hkDlg'; dlg.hidden = true;
  dlg.innerHTML = '<div class="bar"></div><span class="bolum" id="hkDB"></span><button type="button" class="atla" id="hkAtla">Atla ▸▸</button><div class="alt"><div class="bas" id="hkDBas"></div><div class="yaz"><div class="kim" id="hkDKim"></div><div class="met" id="hkDMet"></div></div><span class="ipu">' + (('ontouchstart' in window) ? 'Devam için dokun' : 'Devam: tıkla ya da Boşluk') + '</span></div>';
  document.body.appendChild(dlg);

  const pnl = document.createElement('div'); pnl.id = 'hkPanel'; pnl.className = 'overlay center'; pnl.hidden = true;
  pnl.innerHTML = '<div class="card"><h3 class="ct">Kaçak Plaka · Kırık Pusula</h3><p class="cs">İki ana karakter, üç bölüm. Bir görevi seç, telsiz çalınca oyuna dön. Görev sırasında J ile bu paneli açıp görevi bırakabilirsin.</p><div class="hkchars" id="hkChars"></div><div id="hkList"></div><p class="hktuy" id="hkTuy"></p><div class="row" style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn" type="button" id="hkBirak" hidden>Görevi bırak</button><button class="btn" type="button" id="hkSifirla">Hikayeyi baştan başlat</button><button class="btn primary" type="button" id="hkKapat">Kapat</button></div></div>';
  document.body.appendChild(pnl);

  const fade = document.createElement('div'); fade.id = 'hkFade'; document.body.appendChild(fade);

  // üst düğme çubuğuna "Hikaye" düğmesi
  const more = $('bMore');
  const b = document.createElement('button'); b.id = 'bHikaye'; b.type = 'button'; b.innerHTML = '<span class="rz" id="hkRz"></span>Hikaye';
  if (more && more.parentNode) more.parentNode.insertBefore(b, more); else document.body.appendChild(b);
  b.addEventListener('click', () => panelAc());
  // menüdeki mod listesine de bir giriş
  const serb = document.querySelector('button.mode[data-mode="serbest"]');
  if (serb && serb.parentNode) {
    const m = document.createElement('button'); m.className = 'mode'; m.type = 'button'; m.id = 'hkMod';
    m.innerHTML = '<span class="k">HİKAYE · KIRIK PUSULA</span><span class="rec">İLERLEME<b id="hkModP">0/9</b></span><span class="d">İki ana karakter: ralli pilotu Kerem ve tamirci Zeynep. Karaca Lojistik\'in karanlık sırrını çöz. Kaçakçılık, şantaj, kovalamaca, takip, polisten kaçış.</span>';
    // menüde ayrı hikaye kartı yok (kullanıcı istedi): görevler açık dünyada işaretlerle başlar
    m.hidden = true; serb.parentNode.insertBefore(m, serb);
  }
  $('hkKapat').addEventListener('click', panelKapat);
  $('hkBirak').addEventListener('click', () => { panelKapat(); gorevBitir(false, 'Görevi bıraktın'); });
  $('hkSifirla').addEventListener('click', () => { if (!confirm('Hikaye ilerlemen silinsin mi? (Martı tüyleri kalır)')) return; K.bitti = []; kaydet(); panelCiz(); });
  dlg.addEventListener('click', e => { if (e.target.id === 'hkAtla') { dlgAtla(); return; } dlgIleri(); });
  window.addEventListener('keydown', e => {
    if (!$('hkDlg').hidden) { if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') { e.preventDefault(); e.stopImmediatePropagation(); dlgIleri(); } else if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); dlgAtla(); } return; }
    if (e.code === 'Escape' && !$('hkPanel').hidden) { e.preventDefault(); e.stopImmediatePropagation(); panelKapat(); return; }
    // J yayayken elde silah varsa ateş tuşu (KEYMAP fire): paneli açıp oyunu durdurmasın
    if (e.code === 'KeyJ' && $('hkPanel').hidden && T && T.CB && T.CB.wpn && T.FOOT && T.FOOT.on) return;
    if (e.code === 'KeyJ' && !e.repeat && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) { if ($('hkPanel').hidden) panelAc(); else panelKapat(); }
  }, true);
  aktifRozet();
}
function aktifRozet() {
  const r = $('hkRz'); if (r) r.style.background = KADRO[K.aktif] ? KADRO[K.aktif].renk : '#888';
  const p = $('hkModP'); if (p) p.textContent = K.bitti.filter(id => id !== 'g10').length + '/' + GOREVLER.filter(g => !g.gizli).length;
}

/* ---------------- PANEL ---------------- */
let panelOnceUi = null;
function panelAc() {
  panelCiz(); $('hkPanel').hidden = false;
  if (T.S.ui === 'play' && !T.S.menuDemo) { panelOnceUi = 'play'; T.S.ui = 'map'; }  // oyunu duraklat
}
function panelKapat() { $('hkPanel').hidden = true; if (panelOnceUi === 'play' && T.S.ui === 'map' && $('mapov').hidden) T.S.ui = 'play'; panelOnceUi = null; }
function acikMi(g) {
  if (g.gizli) return K.tuy.length >= TUYLER.length;
  const i = GOREVLER.indexOf(g); return i === 0 || K.bitti.includes(GOREVLER[i - 1].id);
}
function panelCiz() {
  const ch = $('hkChars'); ch.innerHTML = '';
  for (const id of ['kerem', 'zeynep']) {
    const c = KADRO[id], b = document.createElement('button'); b.type = 'button'; b.className = 'hkc'; b.style.setProperty('--c', c.renk); b.setAttribute('aria-pressed', String(K.aktif === id));
    const n = GOREVLER.filter(g => g.kim === id && K.bitti.includes(g.id)).length, top = GOREVLER.filter(g => g.kim === id && !g.gizli).length;
    b.innerHTML = `<div class="r"><span class="bas">${c.bas}</span><div><b>${c.ad}</b><br><small>${c.rol}</small></div></div><small>${c.bio}</small><small>Görevler: ${Math.min(n, top)}/${top}${K.aktif === id ? ' · şu an bu karakterlesin' : ' · geçmek için dokun'}</small>`;
    b.addEventListener('click', () => { if (G.on) { T.pop('Görev sırasında karakter değişmez'); return; } karakterSec(id); panelCiz(); });
    ch.appendChild(b);
  }
  const L = $('hkList'); L.innerHTML = '';
  for (const bl of BOLUMLER) {
    const h = document.createElement('h4'); h.textContent = 'Bölüm ' + bl.no + ' · ' + bl.ad; L.appendChild(h);
    for (const g of GOREVLER.filter(x => x.bolum === bl.no)) {
      const acik = acikMi(g), bitti = K.bitti.includes(g.id);
      if (g.gizli && !acik && !bitti) continue;
      const r = document.createElement('div'); r.className = 'hkg' + (acik ? '' : ' kilit');
      const c = KADRO[g.kim];
      r.innerHTML = `<span class="n" style="background:${c.renk}">${c.bas}</span><div class="d"><b>${g.gizli ? '★ ' : ''}${g.ad}</b><small>${acik ? g.ozet : 'Önceki görevi bitirince açılır.'}</small><small>${c.kisa} · ödül ${nf(g.odul)} ₺</small></div>`;
      if (bitti) { const s = document.createElement('span'); s.className = 'ok'; s.textContent = 'TAMAM'; r.appendChild(s); }
      if (acik) {
        const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'btn' + (bitti ? '' : ' primary');
        bt.textContent = G.on && G.gorev === g ? 'Sürüyor' : bitti ? 'Tekrar oyna' : 'İşareti göster';
        bt.disabled = G.on;
        bt.addEventListener('click', () => { panelKapat(); if (bitti) { gorevBaslat(g); return; }
          if (!serbestte()) { const m = document.querySelector('button.mode[data-mode="serbest"]'); if (m) m.click(); }
          setTimeout(() => { const y = bnYer(g), p = oyuncuPos(); T.pop(g.ad + ': ' + Math.round(Math.hypot(y.x - p.x, y.z - p.z)) + ' m ötede, haritada ' + KADRO[g.kim].bas + ' işareti', 'gold'); }, 600); });
        r.appendChild(bt);
      }
      L.appendChild(r);
    }
  }
  $('hkTuy').textContent = 'Martı tüyleri: ' + K.tuy.length + '/' + TUYLER.length + (K.tuy.length >= TUYLER.length ? ' · gizli görev açıldı!' : ' · şehre saklanmış beyaz tüyleri bul, gizli bir görev açılır.');
  $('hkBirak').hidden = !G.on;
}

/* ---------------- ARA SAHNE ---------------- */
const DLG = { on: false, satir: [], k: 0, bitince: null, onceUi: null, cam: null, aci: 0, yazT: 0, tam: '' };
function dlgBasla(satir, bitince, baslik) {
  if (!satir || !satir.length) { bitince && bitince(); return; }
  Object.assign(DLG, { on: true, satir, k: 0, bitince, aci: Math.random() * 6 });
  DLG.onceUi = T.S.ui; if (T.S.ui === 'play') T.S.ui = 'map';      // simülasyonu duraklat
  $('hkDB').textContent = baslik || '';
  $('hkDlg').hidden = false; $('hkHud').hidden = true;
  // sinematik kamera: oyuncunun çevresinde yavaşça dön
  DLG.cam = window.__camOverride || null;
  window.__camOverride = (P, L, U) => {
    const p = oyuncuPos(); DLG.aci += .0025; const r = yayada() ? 4.2 : 8.5, h = yayada() ? 1.7 : 2.6;
    P.set(p.x + Math.cos(DLG.aci) * r, p.y + h, p.z + Math.sin(DLG.aci) * r); L.set(p.x, p.y + (yayada() ? 1.4 : .9), p.z); U.set(0, 1, 0); return 2.5;
  };
  dlgCiz();
}
function dlgCiz() {
  const [kim, met] = DLG.satir[DLG.k], c = KADRO[kim] || KADRO.anlatici;
  const bas = $('hkDBas'); bas.textContent = c.bas; bas.style.background = c.renk; bas.classList.toggle('yok', kim === 'anlatici');
  $('hkDKim').innerHTML = kim === 'anlatici' ? '' : `<span style="color:${c.renk}">${c.ad}</span><span class="rol">${c.rol || ''}</span>`;
  const m = $('hkDMet'); m.classList.toggle('anl', kim === 'anlatici');
  DLG.tam = met; DLG.yazT = 0; m.textContent = '';
  try { T.sfx('beep'); } catch (_) {}
}
function dlgIleri() {
  if (!DLG.on) return;
  const m = $('hkDMet'); if (m.textContent.length < DLG.tam.length) { m.textContent = DLG.tam; DLG.yazT = 1e9; return; }
  DLG.k++; if (DLG.k >= DLG.satir.length) dlgBitir(); else dlgCiz();
}
function dlgAtla() { if (DLG.on) dlgBitir(); }
function dlgBitir() {
  DLG.on = false; $('hkDlg').hidden = true;
  window.__camOverride = DLG.cam; DLG.cam = null;
  if (DLG.onceUi === 'play' && T.S.ui === 'map' && $('mapov').hidden && $('hkPanel').hidden) T.S.ui = 'play';
  if (G.on) $('hkHud').hidden = false;
  const f = DLG.bitince; DLG.bitince = null; f && f();
}
function dlgTick(dt) {
  if (!DLG.on) return; const m = $('hkDMet');
  if (m.textContent.length < DLG.tam.length) { DLG.yazT += dt * 55; m.textContent = DLG.tam.slice(0, Math.floor(DLG.yazT)); }
}

/* ---------------- GÖREV MOTORU ---------------- */
function fadeGec(cb) { const f = $('hkFade'); f.style.opacity = '1'; setTimeout(() => { cb && cb(); setTimeout(() => f.style.opacity = '0', 120); }, 380); }

function gorevBaslat(g) {
  if (G.on) return;
  const basla = () => {
    karakterSec(g.kim, true);
    Object.assign(G, { on: true, gorev: g, k: -1, adim: null, st: null, hedef: null, sonHedef: null, uyari: '' });
    try { T.polClear(); } catch (_) {}
    const bl = BOLUMLER.find(b => b.no === g.bolum);
    $('hkAd').textContent = g.ad; $('hkKim').textContent = KADRO[g.kim].kisa;
    T.bigMsg(g.ad.toUpperCase(), 'Bölüm ' + bl.no + ' · ' + bl.ad + ' · ' + KADRO[g.kim].ad, 2200);
    dlgBasla(g.giris, () => adimSonraki(), 'Bölüm ' + bl.no + ' · ' + g.ad);
  };
  if (!serbestte()) {   // önce serbest sürüşe geç
    const m = document.querySelector('button.mode[data-mode="serbest"]'); if (m) m.click();
    let n = 0; const bekle = () => { if (oynuyor() || n++ > 80) fadeGec(basla); else setTimeout(bekle, 100); }; setTimeout(bekle, 200);
  } else fadeGec(basla);
}

function adimSonraki() {
  if (!G.on) return;
  G.k++; const g = G.gorev;
  if (G.k >= g.adim.length) { gorevTamam(); return; }
  const a = g.adim[G.k]; G.adim = a; G.st = { t: 0, ilerleme: 0, uzakT: 0, yakinT: 0, sayac: 0, basladi: false };
  G.uyari = ''; $('hkUy').textContent = '';
  isaretGoster(null);
  const tut = G.arac && G.arac.dur && ['konus', 'catisma', 'bekle', 'git'].includes(a.t) && (a.t !== 'git' || a.yer === 'arac' || a.yer === 'son');
  if (a.t !== 'kovala' && a.t !== 'takip' && !tut) aracGizle();
  if (a.t !== 'catisma' && a.t !== 'bekle' && a.t !== 'konus' && a.t !== 'kac') dusmanTemizle();
  muzik(a.t === 'kovala' || a.t === 'catisma' || a.t === 'kac' ? (a.t === 'catisma' ? 2 : 1) : a.t === 'takip' ? .5 : 0);
  switch (a.t) {
    case 'konus': dlgBasla(a.satir, () => adimSonraki()); return;
    case 'karakter': fadeGec(() => { karakterSec(a.kim); T.bigMsg(KADRO[a.kim].ad.toUpperCase(), 'Karakter değişti', 1800); adimSonraki(); }); return;
    case 'git': {
      const h = yerBul(a.yer); G.hedef = h; G.sonHedef = h; isaretGoster(h, a.r || 10);
      if (a.sure === 'oto') { const p = oyuncuPos(); G.st.limit = Math.round(35 + Math.hypot(h.x - p.x, h.z - p.z) / 11); }
      else if (a.sure) G.st.limit = a.sure;
      if (a.yer === 'arac' && G.arac) G.arac.dur = true;
      break; }
    case 'bekle': G.hedef = G.sonHedef || { x: oyuncuPos().x, z: oyuncuPos().z }; isaretGoster(G.hedef, a.r || 12); break;
    case 'kovala': aracKur({ hiz: a.hiz, renk: a.renk, bas: 45, kacar: true }); G.st.limit = a.sure || 150; G.arac.hp = 100; G.st.ramT = 0; G.st.atesT = 3;
      if (a.polis) { try { T.polWant(a.polis, 'Şehir içinde silahlı kovalamaca'); } catch (_) {} }
      break;
    case 'catisma': {
      const h = yerBul(a.yer || 'son'); G.hedef = h; G.sonHedef = h; isaretGoster(h, 16);
      silahVer(a.silah); dusmanKur(h, a); break; }
    case 'takip': aracKur({ hiz: a.hiz, renk: a.renk, bas: 40 }); break;
    case 'kac': {
      const once = T.POL.wanted; try { T.polWant(a.yildiz || 1, a.sebep || 'Aranıyorsun'); } catch (_) {}
      G.st.baslangic = T.POL.wanted;
      if (!T.POL.wanted || T.POL.wanted <= once && once === 0) { T.pop('Polis kovalamacası kapalı olduğu için bu adım geçildi'); setTimeout(adimSonraki, 600); return; }
      break; }
  }
  hudCiz();
}

function gorevTamam() {
  const g = G.gorev; G.on = false; isaretGoster(null); aracGizle(); dusmanTemizle(); muzik(0); $('hkHud').hidden = true;
  const ilk = !K.bitti.includes(g.id); if (ilk) K.bitti.push(g.id); kaydet(); aktifRozet();
  const odul = ilk ? g.odul : Math.round(g.odul / 4);
  try { T.CAREER.money += odul; T.saveCareer(); } catch (_) {}
  try { T.sfx('chime'); } catch (_) {}
  if (g.haber && ilk) try { T.newsAdd(g.haber[0], g.haber[1], g.haber[2]); } catch (_) {}
  dlgBasla(g.cikis, () => {
    T.bigMsg('GÖREV TAMAM', g.ad + ' · +' + nf(odul) + ' ₺', 3200); T.pop('+' + nf(odul) + ' ₺ hikaye ödülü', 'good');
    const i = GOREVLER.indexOf(g), sonraki = GOREVLER[i + 1];
    if (sonraki && !sonraki.gizli && ilk) setTimeout(() => T.pop('Yeni görev: ' + sonraki.ad + ' · haritada ' + KADRO[sonraki.kim].bas + ' işareti', 'gold'), 1500);
    if (g.id === 'g9' && ilk) setTimeout(() => T.bigMsg('HİKAYE BİTTİ', 'Teşekkürler! Şehirde 6 martı tüyü saklı...', 4000), 3400);
  }, 'Görev tamam · ' + g.ad);
}

function gorevBitir(basari, sebep) {
  if (!G.on) return;
  const g = G.gorev; G.on = false; isaretGoster(null); aracGizle(); dusmanTemizle(); muzik(0); $('hkHud').hidden = true;
  if (G.adim && (G.adim.t === 'kac' || G.adim.polis)) try { T.polClear(); } catch (_) {}
  if (!basari) {
    T.bigMsg('GÖREV BAŞARISIZ', sebep || '', 3000); try { T.sfx('beep'); } catch (_) {}
    setTimeout(() => T.pop('Tekrar denemek için ' + KADRO[g.kim].bas + ' işaretine geri dön', 'gold'), 1800);
  }
}

function hudCiz() {
  if (!G.on || DLG.on) { $('hkHud').hidden = true; return; }
  $('hkHud').hidden = !oynuyor() && !(serbestte() && T.S.ui === 'map' && !$('mapov').hidden === false);
  const a = G.adim; if (!a) return;
  let yazi = a.yazi || '';
  if (a.arac && yayada()) yazi += ' · önce arabana bin (Enter)';
  if (a.yaya && !yayada()) yazi += ' · arabadan in (Enter)';
  if (a.t === 'catisma' && yayada()) yazi += ' · 1-5 silah seç, sol tık ateş, sağ tık nişan';
  $('hkObj').textContent = yazi;
  const p = oyuncuPos(); let mes = '';
  const hd = G.arac && (a.t === 'kovala' || a.t === 'takip') ? G.arac : G.hedef;
  if (hd) { const d = Math.hypot(hd.x - p.x, hd.z - p.z); mes = '<i>' + yonOk(hd) + '</i>' + (d > 1000 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d) + ' m'); }
  if (a.t === 'hiz') mes = Math.round(hizMS() * 3.6) + ' / ' + a.kmh + ' km/s';
  if (a.t === 'catisma') { const k = DSM.list.filter(d => !d.down).length; mes = (hd && !DSM.aktif ? mes + ' · ' : '') + a.ad + ': ' + k + ' kaldı · ❤ ' + Math.ceil(T.CB.hp); }
  if (a.t === 'kac') mes = 'Aranma: ' + '★'.repeat(T.POL.wanted || 0) + '☆'.repeat(Math.max(0, 3 - (T.POL.wanted || 0)));
  $('hkMes').innerHTML = mes;
  const lim = G.st && G.st.limit; $('hkSure').textContent = lim ? '⏱ ' + Math.max(0, Math.ceil(lim - G.st.t)) + ' sn' : '';
  const barli = ['bekle', 'kovala', 'takip', 'havada', 'catisma'].includes(a.t);
  $('hkBarW').hidden = !barli; if (barli) $('hkBar').style.width = Math.round(clamp(G.st.ilerleme, 0, 1) * 100) + '%';
  $('hkUy').textContent = G.uyari;
}
function yonOk(h) {
  const cam = T.camera, p = oyuncuPos(), v = new THREE.Vector3(); cam.getWorldDirection(v);
  const a = Math.atan2(h.z - p.z, h.x - p.x) - Math.atan2(v.z, v.x);
  const okl = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
  return okl[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
}

function adimTick(dt) {
  const a = G.adim, s = G.st; if (!a || !s) return;
  s.t += dt;
  const p = oyuncuPos();
  if (s.limit && s.t > s.limit) { gorevBitir(false, 'Süre doldu'); return; }
  // tutuklandıysa
  if (T.KAZA && T.KAZA.st && T.KAZA.st !== 'off' && T.KAZA.st !== 'done' && a.t === 'kac' && s.t > 1 && T.POL.wanted === 0) { gorevBitir(false, 'Yakalandın'); return; }
  if (a.kirilgan && T.car.state === 'crash') { gorevBitir(false, 'Paket kırıldı'); return; }
  G.uyari = '';
  switch (a.t) {
    case 'git': {
      const h = G.hedef, d = Math.hypot(h.x - p.x, h.z - p.z), r = a.r || 10;
      if (d < r) {
        if (a.yaya && !yayada()) { G.uyari = 'Arabadan in (Enter)'; break; }
        if (a.arac && yayada()) { G.uyari = 'Arabayla gelmelisin'; break; }
        T.pop('✓ ' + (a.ad || 'Hedef'), 'good'); try { T.sfx('chime'); } catch (_) {} adimSonraki();
      }
      break; }
    case 'bekle': {
      const h = G.hedef, d = Math.hypot(h.x - p.x, h.z - p.z), r = a.r || 12;
      const okYer = d < r, okHiz = !a.yavas || hizMS() < 4, okYaya = !a.yaya || yayada();
      if (okYer && okHiz && okYaya) s.ilerleme += dt / a.sn;
      else { s.ilerleme = Math.max(0, s.ilerleme - dt / (a.sn * 2)); G.uyari = !okYer ? 'İşaretli alana dön' : !okYaya ? 'Arabadan in (Enter)' : 'Daha yavaş ol'; }
      if (s.ilerleme >= 1) { try { T.sfx('chime'); } catch (_) {} adimSonraki(); }
      break; }
    case 'kovala': {
      const A = G.arac; if (!A) break; const d = Math.hypot(A.x - p.x, A.z - p.z);
      const hiz = a.hiz * (d < 22 ? 1.04 : d > 140 ? .62 : d > 80 ? .82 : 1) * (A.viraj ? .62 : 1);
      aracAdim(A, dt, hiz);
      if (d < (a.yakala || 9) && !yayada()) { s.yakin = (s.yakin || 0) + dt / a.sn; if (s.yakin > .05) G.uyari = 'Sıkıştır, yanında kal!'; }
      else s.yakin = Math.max(0, (s.yakin || 0) - dt / (a.sn * 3));
      // çarpma: hızlıca vurursan aracı hasar alır
      s.ramT -= dt;
      if (d < 4.6 && !yayada() && s.ramT <= 0 && hizMS() > 4) {
        s.ramT = .9; A.hp -= 26 + Math.min(20, Math.abs(hizMS() - A.v) * 2);
        try { T.sparks({ x: (A.x + p.x) / 2, y: .6, z: (A.z + p.z) / 2 }, 14, 6); T.sfx('crash'); } catch (_) {}
        T.car.vel.multiplyScalar(.75); A.v *= .7; T.pop('Çarptın! ' + a.ad + ' hasarı %' + Math.max(0, Math.round(100 - A.hp)), 'gold');
        T.S.shake = Math.max(T.S.shake || 0, .35);
      }
      s.ilerleme = Math.max(s.yakin, 1 - Math.max(0, A.hp) / 100);
      // yan koltuktaki adam ateş ediyor
      if (a.ates && !A.dur) { s.atesT -= dt; if (s.atesT <= 0 && d < 70) { s.atesT = .9 + Math.random() * .9; ates({ x: A.x, y: 1.3, z: A.z }, d, a.ad === 'Karaca' ? 'Karaca\'nın koruması' : a.ad + '\'nin adamı', .24, 5); } }
      if (d > 260) { s.uzakT += dt; G.uyari = 'Kaçıyor! ' + Math.ceil(8 - s.uzakT) + ' sn içinde yetiş'; if (s.uzakT > 8) { gorevBitir(false, a.ad + ' kaçtı'); return; } } else s.uzakT = 0;
      if (s.ilerleme >= 1) { A.dur = true; T.pop('✓ ' + a.ad + ' durduruldu', 'good'); try { T.sfx('chime'); } catch (_) {} G.sonHedef = { x: A.x, z: A.z }; adimSonraki(); }
      break; }
    case 'catisma': {
      if (T.CB.dead) { gorevBitir(false, 'Vuruldun'); return; }
      dusmanTick(dt, a);
      const kalan = DSM.list.filter(d => !d.down).length; s.ilerleme = 1 - kalan / DSM.list.length;
      if (DSM.aktif && ISR) isaretGoster(null);
      if (!yayada() && DSM.aktif) G.uyari = 'Arabadan in (Enter): araçtayken ateş edemezsin';
      else if (yayada() && !T.CB.wpn) { const L = Object.keys(T.WPN).filter(k => T.CB.own.has(k)); if (L.length) T.cbEquip(L.includes(a.silah) ? a.silah : L[0]); }
      if (kalan === 0) { T.pop('✓ ' + a.ad + ' etkisiz', 'good'); try { T.sfx('chime'); } catch (_) {} adimSonraki(); }
      break; }
    case 'takip': {
      const A = G.arac; if (!A) break; const d = Math.hypot(A.x - p.x, A.z - p.z);
      const hiz = a.hiz * (d > a.max * .85 ? .65 : 1) * (A.viraj ? .6 : 1);
      aracAdim(A, dt, hiz);
      s.ilerleme += dt / a.sn;
      if (d < a.min) { s.yakinT += dt; G.uyari = 'Çok yakınsın, fark edecek! Geri çekil'; if (s.yakinT > 4) { gorevBitir(false, 'Fark edildin'); return; } } else s.yakinT = Math.max(0, s.yakinT - dt * .5);
      if (d > a.max) { s.uzakT += dt; G.uyari = 'Kaybetmek üzeresin! ' + Math.ceil(10 - s.uzakT) + ' sn'; if (s.uzakT > 10) { gorevBitir(false, a.ad + ' gözden kayboldu'); return; } } else s.uzakT = 0;
      if (s.ilerleme >= 1) { A.dur = true; G.sonHedef = { x: A.x, z: A.z }; T.pop('✓ ' + a.ad + ' durdu', 'good'); adimSonraki(); }
      break; }
    case 'kac': {
      if (T.POL.wanted > 0) s.basladi = true;
      if (s.basladi && T.POL.wanted === 0) { T.pop('✓ Polisten kurtuldun', 'good'); try { T.sfx('chime'); } catch (_) {} adimSonraki(); }
      break; }
    case 'havada': {
      if (!yayada() && T.car.state === 'freeAir') s.ilerleme += dt / a.sn;
      if (s.ilerleme >= 1) { T.pop('✓ Atlayış tamam', 'good'); adimSonraki(); }
      break; }
    case 'hiz': {
      if (hizMS() * 3.6 >= a.kmh) { T.pop('✓ ' + a.kmh + ' km/s', 'good'); adimSonraki(); }
      break; }
  }
  // duran aracı göster (git: 'arac' / bekle)
  if (G.arac && G.arac.dur && (a.t === 'git' || a.t === 'bekle' || a.t === 'catisma')) aracAdim(G.arac, dt, 0);
}

/* ---------------- MARTI TÜYLERİ (gizli koleksiyon) ---------------- */
let TUY = null;
function tuyKur() {
  const geo = new THREE.SphereGeometry(1, 12, 8); geo.scale(.12, .9, .32);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbfe3ff, emissiveIntensity: .9, roughness: .4 });
  const hale = new THREE.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending });
  TUY = TUYLER.map((o, n) => {
    const g = new THREE.Group(); const m = new THREE.Mesh(geo, mat); m.rotation.z = .5; g.add(m);
    const h = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 10), hale); g.add(h);
    g.visible = false; T.scene.add(g); return { n, g, x: 0, z: 0, seed: -1 };
  });
}
function tuyYerleri() {
  const C = T.CITY, s0 = C.start || { x: 0, z: 500 };
  const i0 = Math.round((s0.x - C.nx(0)) / C.B), j0 = Math.round((s0.z - C.nz(0)) / C.B);
  for (const t of TUY) {
    if (t.seed === C.seed) continue; t.seed = C.seed;
    const [di, dj] = TUYLER[t.n]; let i = i0 + di, j = j0 + dj;
    for (let k = 0; k < 6 && !dugumGecerli(i, j); k++) j += 1;
    // kavşağın köşesine, kaldırıma koy
    t.x = C.nx(i) + C.HW + 2.5; t.z = C.nz(j) + C.HW + 2.5;
  }
}
function tuyTick(dt) {
  if (!TUY) return; const on = serbestte(); if (!on) { for (const t of TUY) t.g.visible = false; return; }
  tuyYerleri(); const p = oyuncuPos(), z = performance.now() / 1000;
  for (const t of TUY) {
    const alindi = K.tuy.includes(t.n); const d = Math.hypot(t.x - p.x, t.z - p.z);
    t.g.visible = !alindi && d < 260; if (!t.g.visible) continue;
    t.g.position.set(t.x, 1.4 + Math.sin(z * 2 + t.n) * .25, t.z); t.g.rotation.y = z * 1.5;
    if (d < 4.5 && oynuyor()) {
      K.tuy.push(t.n); kaydet();
      try { T.sfx('chime'); } catch (_) {}
      const n = K.tuy.length;
      if (n >= TUYLER.length) T.bigMsg('6/6 MARTI TÜYÜ', 'Gizli görev açıldı: Martı\'nın Sırrı (J)', 3600);
      else T.bigMsg('MARTI TÜYÜ ' + n + '/' + TUYLER.length, ['Selin bunu bir rallide takardı.', 'Rüzgâr hep aynı yönden eser.', 'Kapadokya\'da bir viraj...', 'Tüyler eski rotayı gösteriyor.', 'Bir tane daha kaldı mı?'][n - 1] || '', 2600);
    }
  }
}

/* ---------------- MİNİ HARİTA İŞARETLERİ ---------------- */
function miniCiz() {
  if (!serbestte()) return; const cv = $('mini'); if (!cv || cv.hidden) return;
  const x = cv.getContext('2d'), m = .7, p = oyuncuPos(), P = (px, pz) => [150 + (px - p.x) * m, 150 + (pz - p.z) * m];
  if (G.on && G.hedef && (G.adim.t === 'git' || G.adim.t === 'bekle')) {
    let [u, v] = P(G.hedef.x, G.hedef.z); u = clamp(u, 12, 288); v = clamp(v, 12, 288);
    x.save(); x.translate(u, v); x.rotate(Math.PI / 4); x.fillStyle = '#ffd34d'; x.strokeStyle = '#111'; x.lineWidth = 2; x.fillRect(-7, -7, 14, 14); x.strokeRect(-7, -7, 14, 14); x.restore();
  }
  if (G.on && G.arac) {
    let [u, v] = P(G.arac.x, G.arac.z); u = clamp(u, 10, 290); v = clamp(v, 10, 290);
    x.fillStyle = '#e3263b'; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(u, v, 6.5, 0, Math.PI * 2); x.fill(); x.stroke();
  }
  for (const d of DSM.list) { if (d.down) continue; let [u, v] = P(d.x, d.z); u = clamp(u, 8, 292); v = clamp(v, 8, 292); x.fillStyle = '#ff3b3b'; x.strokeStyle = '#000'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(u, v - 5); x.lineTo(u + 4.5, v + 4); x.lineTo(u - 4.5, v + 4); x.closePath(); x.fill(); x.stroke(); }
  if (!G.on && BN.list) for (const b of BN.list) {   // görev başlangıç işaretleri: kenara yapışık, karakter renginde
    let [u, v] = P(b.y.x, b.y.z); u = clamp(u, 14, 286); v = clamp(v, 14, 286); const c = KADRO[b.g.kim];
    x.fillStyle = c.renk; x.strokeStyle = '#111'; x.lineWidth = 2.5; x.beginPath(); x.arc(u, v, 11, 0, Math.PI * 2); x.fill(); x.stroke();
    x.fillStyle = '#111'; x.font = '900 11px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.bas, u, v + .5);
  }
  if (TUY) for (const t of TUY) { if (K.tuy.includes(t.n)) continue; const d = Math.hypot(t.x - p.x, t.z - p.z); if (d > 200) continue; const [u, v] = P(t.x, t.z); x.fillStyle = 'rgba(230,240,255,.9)'; x.beginPath(); x.arc(u, v, 3, 0, Math.PI * 2); x.fill(); }
}

/* ---------------- ANA DÖNGÜ ---------------- */
let son = performance.now();
function dongu(now) {
  requestAnimationFrame(dongu);
  const dt = Math.min(.05, (now - son) / 1000); son = now;
  try {
    dlgTick(dt);
    if (G.on) {
      if (!serbestte()) { gorevBitir(false, 'Serbest sürüşten çıktın'); }
      else {
        if (oynuyor() && !DLG.on) adimTick(dt * (T.S.slow ? .3 : 1));
        if (ISR && ISR.g.visible) { const k = 1 + Math.sin(now / 300) * .06; ISR.halka.scale.x = ISR.halka.scale.z = ISR.halka.scale.y * k; ISR.isik.material.opacity = .16 + Math.sin(now / 400) * .05; }
        hudCiz();
      }
    }
    tuyTick(dt);
    bnTick(now);
    miniCiz();
    muzikTick();
    const b = $('bHikaye'); if (b) b.classList.toggle('on', G.on);
  } catch (e) { if (!dongu.hata) { dongu.hata = true; console.error('hikaye:', e); } }
}

/* ---------------- BAŞLAT ---------------- */
function hazirMi() { return window.__tepeReady && window.__tt && window.__tt.CAREER && window.__tt.CITY; }
function baslat() {
  T = window.__tt;
  arayuzKur(); isaretKur(); tuyKur();
  if (window.KARAKTER && window.KARAKTER.aktif && KADRO[window.KARAKTER.aktif]) { K.aktif = window.KARAKTER.aktif; aktifRozet(); }
  else karakterSec(K.aktif, true);
  requestAnimationFrame(dongu);
  // test ve video çekimi için
  window.HIKAYE = { G, K, GOREVLER, KADRO, baslat: id => gorevBaslat(GOREVLER.find(g => g.id === id)), panel: panelAc, ileri: dlgIleri, atla: dlgAtla, adimAtla: () => adimSonraki(), bitir: () => gorevBitir(false, 'Test') };
}
(function bekle() { if (hazirMi()) baslat(); else setTimeout(bekle, 150); })();
