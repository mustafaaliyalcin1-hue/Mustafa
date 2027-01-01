// ÖZÜR TAMİRCİSİ — kırık fincan dört parçayla onarılır; her parça özrün bir cümlesi. Çay konunca bahaneli cümleler sızdırır, ötekiler altın çizgiye döner.

/* ---------- Özrün dört parçası ---------- */
var PARCA = [
  { ad: 'Ne yaptım', soru: 'Olanı adıyla söyle.', ornek: 'Örnek: Sana haber vermeden planı değiştirdim.' },
  { ad: 'Ne oldu', soru: 'Bu, onda ne bırakmış olabilir?', ornek: 'Örnek: Kapıda beklerken unutulmuş gibi hissetmiş olabilirsin.' },
  { ad: 'Ne yapacağım', soru: 'Küçük ama belli bir adım seç.', ornek: 'Örnek: Plan değişirse ilk sana yazacağım.' },
  { ad: 'Sana alan', soru: 'Cevabı ona bırak.', ornek: 'Örnek: Hemen cevap vermen gerekmiyor.' }
];

/* ---------- Sekiz olay ----------
   p: dört parça; her birinde üç cümle. [cümle, neden sızdırıyor]. İkinci değer yoksa cümle sağlamdır.
   ~işaretli~ sözcükler sızıntının yeridir. t: parça tuttuğunda gösterilen kısa not. */
var OLAYLAR = [
  { id: 'kitap', ad: 'Islanan kitap', kimden: 'Onur', kime: 'Elif', renk: '#f6f1e4', ic: '#cfc3a8', desen: 'lale',
    olay: 'Elif en sevdiği kitabı Onur’a ödünç verdi. Çantada suluğun kapağı açık kalınca kitap ıslandı. Onur bunu iki gün boyunca Elif’e söylemedi.',
    duygular: ['Suçluluk', 'Pişmanlık'],
    p: [
      [['Kitabını çantamda ıslattım ve bunu sana iki gün söylemedim.'],
       ['Kitabın biraz ıslandı ~ama~ çantam da çok doluydu.', '“Ama”dan sonra çanta konuşmaya başlıyor. Elif’in aklında kalan şey özür değil, bahane olabilir.'],
       ['Kitabına ~bir şeyler olmuş~ galiba.', 'Kimin ne yaptığı görünmüyor. Elif ne için özür dilendiğini tahmin etmek zorunda kalıyor.']],
      [['Ona ne kadar iyi baktığını biliyorum. Görünce üzülmüş olabilirsin.'],
       ['Bana güvenip vermiştin. O güven zedelenmiş olabilir.'],
       ['~Altı üstü bir kitap~, üzülmene gerek yok.', 'Duyguyu küçültünce duygu geçmiyor, yalnızca söylenmesi zorlaşıyor.']],
      [['Sayfalarını kurutmaya çalıştım. Okunmuyorsa yenisi için harçlığımdan ayıracağım.'],
       ['Bir daha böyle bir şey olursa aynı gün söyleyeceğim. Kitap için ne yapabiliriz, birlikte bakalım mı?'],
       ['~Bir şekilde hallederiz~ ya.', 'Kimin ne yapacağı belli değil. Küçük ve belli bir adım daha iyi tutar.']],
      [['Kızgınsan anlarım. Hemen bir şey söylemen gerekmiyor.'],
       ['Özür diledim işte, ~artık küsmek yok~.', 'Özür burada anahtar gibi kullanılmış: Ben söyledim, sen de kapıyı aç. Elif’e düşünecek yer kalmıyor.'],
       ['Affetmezsen ~çok üzülürüm, ona göre~.', 'Elif şimdi kendi üzüntüsünü bırakıp Onur’un üzüntüsüyle ilgilenmek zorunda kalabilir.']]
    ],
    t: ['Olan açıkça söylenmiş. Elif’in tahmin etmesine gerek kalmıyor.', 'Kitaptan çok Elif’e bakan bir cümle. “Olabilir” sözü de ona düzeltme payı bırakıyor.', 'Ne yapılacağı belli. Elif bunun olup olmadığını görebilir.', 'Elif’in kızgınlığına da sessizliğine de yer var.'],
    c: ['Söylediğin için sağ ol. Önce kuruyor mu, ona bakalım.', 'Şu an kızgınım. Yarın konuşalım.', 'Bir daha sana kitap vermek istemiyorum.'] },

  { id: 'taklit', ad: 'Teneffüsteki taklit', kimden: 'Berk', kime: 'Selin', renk: '#d9705a', ic: '#a94c3c', desen: 'benek',
    olay: 'Selin sınıfta şiir okurken sesi titredi. Teneffüste Berk onun sesini taklit etti, çevredekiler güldü. Selin o gün bir daha söz almadı.',
    duygular: ['Pişmanlık', 'Utanç'],
    p: [
      [['Şiir okurken titreyen sesini taklit ettim ve herkesi sana güldürdüm.'],
       ['Taklidini yaptım ~ama herkes güldü~, kötü bir şey demedim ki.', '“Ama”dan sonra gülenler öne geçiyor. O kalabalıkta gülmeyen kişi Selin’di.'],
       ['~Eğer kırıldıysan~ özür dilerim.', '“Eğer” olanı kuşkulu hâle getiriyor. Özür, yapılan şey için değil de Selin kırıldığı içinmiş gibi duruyor.']],
      [['O an utanmış olabilirsin. Sonra hiç söz almadığını da fark ettim.'],
       ['Okumak zaten kolay değilken bir de gülüşmelerle uğraşmak zorunda kaldın.'],
       ['Şakaydı, ~sen de çok alıngansın~.', 'Konu yapılan şeyden çıkıp Selin’in nasıl biri olduğuna kayıyor. Şimdi kendini savunması gereken kişi Selin.']],
      [['Sesini bir daha taklit etmeyeceğim. O gün gülenlere de bunun hoş olmadığını söyleyeceğim.'],
       ['Bir dahaki okumanda gülen olursa ona katılmayacağım, yanında duracağım.'],
       ['~Bundan sonra hiç şaka yapmam~, ağzımı bile açmam.', 'Kulağa büyük geliyor, tutması ise çok zor. Selin’in istediği Berk’in susması da olmayabilir.']],
      [['Benimle konuşmak istemeyebilirsin. Seni zorlamam.'],
       ['Hadi gül artık, ~barıştık say~.', 'Barışmaya tek kişi karar vermiş. Selin henüz bir şey söylemedi.'],
       ['~Herkesin önünde~ affettiğini söyle, konu kapansın.', 'Kalabalığın önünde “hayır” demek zordur. Selin’in gerçekten ne hissettiğini duymak da zorlaşır.']]
    ],
    t: ['Berk yaptığını yumuşatmadan söylüyor.', 'Selin’in o gün nasıl kaldığını görmeye çalışan bir cümle.', 'Söz verilen şey Berk’in elinde olan bir şey. Tutulabilir.', 'Konuşup konuşmamaya Selin karar veriyor.'],
    c: ['Keşke yapmasaydın. Yine de gelip söylemen iyi oldu.', 'Duydum. Biraz düşüneceğim.', 'Özrünü duydum. Barışmak istemiyorum.'] },

  { id: 'sir', ad: 'Ağızdan kaçan sır', kimden: 'Nil', kime: 'Derya', renk: '#5f9a7a', ic: '#3f6e55', desen: 'yaprak',
    olay: 'Derya, yazın başka bir şehre taşınacaklarını yalnızca Nil’e anlatmıştı. Nil bunu serviste birine söyledi. Ertesi gün bütün sınıf biliyordu.',
    duygular: ['Suçluluk', 'Üzüntü'],
    p: [
      [['Bana güvenip anlattığın şeyi başka birine söyledim.'],
       ['Ben yalnızca bir kişiye söyledim, ~yayan o~.', 'Sorumluluk bir sonraki kişiye devredilmiş. Derya’nın güvenip anlattığı kişi ise Nil’di.'],
       ['Söyledim ~ama zaten herkes öğrenecekti~.', '“Ama” önemli bir şeyin üstünü örtüyor: Haberi ne zaman vereceğine Derya karar verecekti.']],
      [['Haberi kendin vermek istiyordun. Bunu elinden aldım.'],
       ['Herkes aynı gün soru sorunca bunalmış olabilirsin.'],
       ['~Kendimi berbat hissediyorum~, gece uyuyamadım.', 'Nil’in üzüntüsü gerçek. Yalnız bu parçada yer Derya’nın; onda ne olduğu henüz söylenmedi.']],
      [['Söylediğim kişiyle konuşacağım, daha fazla anlatmamasını isteyeceğim.'],
       ['Bir şeyin aramızda kalıp kalmayacağından emin değilsem önce sana soracağım.'],
       ['Ben de sana bir sırrımı vereyim, ~ödeşelim~.', 'Güven bir takas gibi ele alınmış. Derya eşit olmayı değil, anlattığının korunmasını istemiş olabilir.']],
      [['Bana bir süre bir şey anlatmak istemeyebilirsin. Bunu anlarım.'],
       ['Ne zaman konuşmak istersen buradayım. Acelesi yok.'],
       ['Hadi ama, ~en yakın arkadaşlar küsmez~.', 'Arkadaşlık burada baskıya dönüşmüş. Yakın arkadaşlar da kırılabilir, zaman isteyebilir.']]
    ],
    t: ['Nil suçu başkasına bırakmadan kendi payını söylüyor.', 'Derya’nın neyi kaybettiğini gören bir cümle.', 'Hem bugün hem sonrası için yapılabilecek bir şey var.', 'Güvenin geri gelmesi zaman alabilir. Cümle buna yer açıyor.'],
    c: ['Kırıldım. Yine de gelip anlatman iyi geldi.', 'Bir süre kimseye bir şey anlatasım yok.', 'Artık sana sır vermem.'] },

  { id: 'soz', ad: 'Unutulan söz', kimden: 'Kerem', kime: 'Dedesi', hitap: 'Dedeciğim', renk: '#56779c', ic: '#38526f', desen: 'serit',
    olay: 'Kerem, cumartesi sabahı fidan dikmek için dedesine söz verdi. Oyuna dalınca unuttu. Dedesi bahçede iki saat bekledi, sonra fidanları tek başına dikti.',
    duygular: ['Pişmanlık', 'Hayal kırıklığı'],
    p: [
      [['Geleceğime söz verdim, oyuna daldım ve gelmedim. Haber de vermedim.'],
       ['Gelecektim ~ama sen de aramadın~ ki.', '“Ama” topu dedesine atıyor. Sözü veren kişi Kerem’di.'],
       ['~Cumartesi biraz karışıktı~ işte.', 'Olan biten sisin içinde kalıyor. Dedesi neden beklediğini hâlâ bilmiyor.']],
      [['Beni iki saat bekledin, sonra bütün iş sana kaldı.'],
       ['Birlikte dikmeyi istiyordun. Hayal kırıklığına uğramış olabilirsin.'],
       ['Zaten dikmişsin, ~demek ki sorun kalmamış~.', 'Fidanlar dikildi, bekleyiş duruyor. Dedesi için önemli olan, işi birlikte yapmak olabilir.']],
      [['Bu cumartesi dokuzda geleceğim, telefonuma hatırlatma kurdum. Sulamayı ben yapacağım.'],
       ['Fidanları bana gösterir misin? Haftada bir sulamak benim işim olsun.'],
       ['~Bir ara~ gelirim, yaparız bir şeyler.', '“Bir ara” takvimde olmayan bir gün. Dedesi yine bekleyip beklemeyeceğini bilemiyor.']],
      [['Kırgınsan söyleyebilirsin, dinlerim.'],
       ['Bugün konuşmak istemezsen de anlarım.'],
       ['~Sen büyüksün~, torununa küsmezsin.', 'Büyükler de kırılabilir. Bu cümle dedesine kırgınlığını söyleyecek yer bırakmıyor.']]
    ],
    t: ['Verilen söz de unutulduğu da açıkça söylenmiş.', 'Kerem, bahçede bekleyen birinin gözünden bakmaya çalışıyor.', 'Günü ve işi belli. Dedesi neye güveneceğini biliyor.', 'Dedesi kırgınlığını saklamak zorunda kalmıyor.'],
    c: ['Dokuzda çay hazır olur. Geç kalma.', 'Canım sıkıldı doğrusu. Bugün böyle kalsın, hafta içi konuşuruz.', 'Bu sefer söze güvenemiyorum. Fidanları ben sularım.'] },

  { id: 'bagir', ad: 'Kapanan kapı', kimden: 'Ada', kime: 'Toprak', renk: '#8a6aa8', ic: '#624a7c', desen: 'yildiz',
    olay: 'Toprak bilgisayara dokununca ablası Ada’nın ödevinden iki paragraf silindi. Ada, “Sen zaten her şeyi bozarsın!” diye bağırdı. Toprak odasına gidip kapıyı kapattı.',
    duygular: ['Öfke', 'Pişmanlık', 'Şefkat'],
    p: [
      [['Sana bağırdım ve “Her şeyi bozarsın,” dedim. Bu doğru değildi.'],
       ['Bağırdım ~ama sen de ödevimi sildin~.', 'Silinen ödev gerçek, konuşulması da gerekebilir. Aynı cümleye girince özür tartışmaya dönüyor. Ada onu ayrıca anlatabilir.'],
       ['~Beni kızdırmasaydın~ bağırmazdım.', 'Burada gizli bir “ama” var. Kızmak Ada’nın duygusuydu, bağırmak ise yaptığı şey.']],
      [['O söz seni incitmiş olabilir. Sonra kapını kapattın.'],
       ['Sesim birden yükselince ürkmüş de olabilirsin.'],
       ['~Küçüksün diye~ böyle şeylere üzülüyorsun.', 'Yaşı, duygusunun önüne geçmiş. Küçük olmak Toprak’ın incinmesini daha az gerçek yapmaz.']],
      [['Çok kızınca önce odadan çıkacağım, sakinleşince konuşacağım.'],
       ['Kızdığımı bağırmadan söylemeye çalışacağım. Ödevimi de sık sık kaydedeceğim.'],
       ['Sana çikolata alırım, ~unutur gidersin~.', 'Çikolata güzel bir jest olabilir. Unutturmak için verilince konuşulacak şeyin üstünü kapatıyor.']],
      [['Kapını çalacağım. Açmak istemezsen sonra yine gelirim.'],
       ['İstersen birlikte oynarız, istersen biraz yalnız kalırsın.'],
       ['Hadi sarıl, ~yoksa anneme söylerim~.', 'Sarılmak bir koşula bağlanmış. Toprak’ın gerçekten isteyip istemediğini anlamak zorlaşıyor.']]
    ],
    t: ['Ada söylediği sözü geri alıyor, kızgınlığını da inkâr etmiyor.', 'Kapanan kapının arkasını düşünen bir cümle.', 'Kızmamaya değil, kızınca ne yapacağına söz veriyor. Bu tutulabilir.', 'Kapıyı ne zaman açacağına Toprak karar veriyor.'],
    c: ['Ben de tuşlara bastığım için özür dilerim.', 'Şimdi gelme. Sonra.', 'Seninle konuşmak istemiyorum.'] },

  { id: 'emek', ad: 'Adı anılmayan emek', kimden: 'Sinem', kime: 'Baran', renk: '#2f8a8c', ic: '#1f6163', desen: 'zikzak',
    olay: 'Maketin fikri Baran’ındı, kartonları da o kesti. Sunumda öğretmen “Kim yaptı bunu?” diye sorunca Sinem “Ben,” dedi. Baran bir şey söylemedi.',
    duygular: ['Öfke', 'Suçluluk'],
    p: [
      [['Öğretmen sorunca “Ben,” dedim. Oysa fikir de emek de senindi.'],
       ['Öyle dedim ~ama heyecandandı~, sayılmaz.', 'Heyecan bir açıklama olabilir. “Sayılmaz” deyince açıklama, olanı silmeye çalışan bir bahaneye dönüşüyor.'],
       ['Sunumda ~bir yanlış anlaşılma oldu~.', 'Cümlede kimse yok. Sanki olay kendi kendine olmuş.']],
      [['Emeğin görülmedi. Kızmış ya da kırılmış olabilirsin.'],
       ['Sen susunca düzeltmek yerine ben de sustum. Bu sana haksızlıktı.'],
       ['~Not hepimize aynı~, ne fark eder?', 'Fark etmediğine Sinem karar vermiş. Baran için önemli olan not değil, adının anılması olabilir.']],
      [['Yarın öğretmene maketin fikrinin de emeğinin de senin olduğunu söyleyeceğim.'],
       ['Maketi sınıfa yeniden anlatalım mı? Fikir kısmını sen anlat.'],
       ['~Bir dahaki ödevde~ seni överim artık.', 'Onarım, kırılan yere değil belirsiz bir güne bırakılmış.']],
      [['Bir süre benimle aynı grupta olmak istemezsen saygı duyarım.'],
       ['Özrümü diledim, ~uzatmazsın herhâlde~.', 'Cümlenin sonunda küçük bir uyarı saklı: Konuşmaya devam edersen uzatan sen olursun.'],
       ['~Dünyanın en kötü arkadaşıyım~, değil mi?', 'Baran şimdi “Yok, değilsin,” demek zorunda kalabilir. Onarılacak şey bir anda Sinem’in kendisi oluyor.']]
    ],
    t: ['Söylenmeyen ad sonunda söylenmiş.', 'Baran’ın sessizliğine de bakılmış.', 'Kırık nerede oluştuysa onarım da orada: öğretmenin ve sınıfın önünde.', 'Baran’ın mesafe koyma hakkı tanınmış.'],
    c: ['Öğretmene söylersen sevinirim. Teşekkür ederim.', 'Önce söyleyecek misin, onu görmek istiyorum.', 'Bir sonraki ödevde başka gruba geçeceğim.'] },

  { id: 'foto', ad: 'Sorulmadan atılan fotoğraf', kimden: 'Mert', kime: 'Aylin', renk: '#e2ab45', ic: '#a87a25', desen: 'halka',
    olay: 'Gezide çekilen bir fotoğrafta Aylin’in gözleri kapalı çıkmıştı. Mert bu fotoğrafı Aylin’e sormadan sınıfın grup sohbetine attı, altına gülen yüzler dizildi. Aylin o akşam gruba hiçbir şey yazmadı.',
    duygular: ['Utanç', 'Pişmanlık'],
    p: [
      [['Fotoğrafını sana sormadan sınıf grubuna attım.'],
       ['Fotoğrafı attım ~ama herkes fotoğraf atıyor~ zaten.', '“Ama”dan sonra herkes öne geçiyor. Ötekiler kendi fotoğrafını seçmişti; Aylin’inkini Mert seçti.'],
       ['~Grupta bir fotoğraf dolaşmış~, kusura bakma.', 'Fotoğraf kendi kendine dolaşmaz. Kimin attığı söylenmeyince özrün sahibi de kayboluyor.']],
      [['O fotoğrafı beğenmiyordun. Herkesin görmesi seni utandırmış olabilir.'],
       ['Fotoğrafını kimin göreceğine sen karar verecektin. Bunu sana bırakmadım.'],
       ['Bence gayet ~komik çıkmışsın, takma~.', 'Fotoğrafın komik olup olmadığına Mert karar vermiş. Fotoğraftaki kişi Aylin; nasıl hissettiğini o bilir.']],
      [['Fotoğrafı gruptan sildim. Seninle ilgili bir şeyi paylaşmadan önce artık sana soracağım.'],
       ['Fotoğrafı sildim. Kaydeden olduysa onlardan da silmelerini isteyeceğim.'],
       ['~Yarına kimse hatırlamaz~, boş ver.', 'Burada atılan bir adım yok, yalnızca beklemek var. Fotoğraf ise hâlâ grupta duruyor.']],
      [['Bana kızgın olabilirsin. Ne zaman konuşmak istersen o zaman konuşuruz.'],
       ['Gruba bir şey yazmak zorunda değilsin. İstersen yalnızca bana yaz.'],
       ['Gruba ~“Sorun yok” yaz da~ herkes rahatlasın.', 'Aylin’den başkalarını rahatlatması isteniyor. Hazır olup olmadığını ise yalnızca o bilir.']]
    ],
    t: ['Kimin, neyi, kime sormadan yaptığı belli.', 'Aylin’in neyi kaybettiğine bakan bir cümle: kendi fotoğrafı üzerindeki söz hakkı.', 'Önce yapılan geri alınmış, sonra bir söz verilmiş. İkisi de görülebilir.', 'Ne zaman ve nerede konuşulacağını Aylin seçiyor.'],
    c: ['Sildiğin iyi oldu. Bir dahakine önce sor.', 'Görenler gördü. Biraz kendi hâlimde kalmak istiyorum.', 'Seninle fotoğraf çekilmek istemiyorum artık.'] },

  { id: 'oyun', ad: 'Kenarda kalan oyuncu', kimden: 'Deniz', kime: 'Yiğit', renk: '#7d9140', ic: '#55652a', desen: 'kare',
    olay: 'Beden eğitimi dersinde takımları Deniz kurdu. Yiğit en sona kaldı; Deniz ona “Biz tamız, sen skoru say,” dedi. Yiğit bütün maçı kenardan izledi.',
    duygular: ['Yalnızlık', 'Pişmanlık'],
    p: [
      [['Takımı kurarken seni dışarıda bıraktım ve “Sen skoru say,” dedim.'],
       ['Seni almadım ~ama takım zaten dolmuştu~.', '“Ama”dan sonra takım konuşuyor. Takımı kuran da “Tamız,” diyen de Deniz’di.'],
       ['~Maçta sana yer kalmamış~, kusura bakma.', 'Yer kendi kendine bitmiş gibi duruyor. Seçimi kimin yaptığı cümlede görünmüyor.']],
      [['Herkes oynarken kenarda kalmak seni yalnız hissettirmiş olabilir.'],
       ['En sona kalmak zaten zor. Üstüne bir de benden o sözü duydun.'],
       ['~Sen zaten futbolu pek sevmezsin~.', 'Yiğit’in neyi sevdiğine Deniz karar vermiş. Böylece kenarda kalması önemsizmiş gibi görünüyor.']],
      [['Yarınki maçta ilk seni çağıracağım. Yedek gerekirse sırayla çıkarız, ilk ben çıkarım.'],
       ['Bir dahaki derste takımları sayışarak kuralım. Kimse en sona kalmasın.'],
       ['Tamam, gel oyna da ~mızmızlanma~.', 'Adım atılıyor gibi ama cümlenin ucunda bir iğne var. Yiğit oyuna çağrılırken bir kez daha kırılıyor.']],
      [['Yarın oynamak istemezsen de anlarım. Yerin hazır olacak.'],
       ['Bana kırgın kalabilirsin. Seni sıkıştırmayacağım.'],
       ['Özür diledim, ~yarın gelmezsen ayıp edersin~.', 'Özrün karşılığında bir borç çıkarılmış. Yiğit gelmek istemese bile gelmek zorundaymış gibi hissedebilir.']]
    ],
    t: ['Deniz hem yaptığını hem söylediğini saklamadan söylüyor.', 'Kenarda duran birinin yerinden bakmaya çalışan bir cümle.', 'Günü ve yapılacak şey belli. Yiğit bunun olup olmadığını yarın görebilir.', 'Oynamak da uzak durmak da Yiğit’in seçimi.'],
    c: ['Tamam. Yarın kaleye ben geçerim.', 'Yarın bakarız. Bugün canım oynamak istemiyor.', 'Ben artık başkalarıyla oynayacağım.'] }
];
var KENDI = { id: 'kendi', ad: 'Kendi özrüm', renk: '#e6d3b1', ic: '#b79c70', desen: 'sade', duygular: ['Pişmanlık', 'Umut'] };

var CEVAP = [
  { ad: 'Kabul edebilir', not: 'Kabul etmek, olanı unutmak demek değil. Söz verilen adım hâlâ duruyor; onu atmak özrü tamamlar.' },
  { ad: 'Zaman isteyebilir', not: 'Beklemek de onarımın bir parçası. Tekrar tekrar sormak yerine söylenen alan açık tutulabilir.' },
  { ad: 'Kabul etmeyebilir', not: 'Buna hakkı var; özür, barışmayı satın almaz. Yine de boşa gitmez: Olanın adı kondu, söz verilen adım yine atılabilir.' }
];

/* Kendi cümlende sızıntı olabilecek yerler (yumuşak uyarı) */
var IPUCU = [
  [/(^|[^a-zçğıöşüâîû])(ama|fakat|ancak|lakin)(?![a-zçğıöşüâîû])/, 'Burada bir “ama” var. Ondan sonrası açıklama mı, bahane mi? Cümleyi “ama”dan önce bitirip bir de öyle okuyabilirsin.'],
  [/(^|[^a-zçğıöşü])eğer(?![a-zçğıöşü])|[dt][ıiuü]ys[ae](m|n|k)?(?![a-zçğıöşü])/, '“Eğer” ya da “kırdıysam” gibi sözler olanı kuşkulu gösterebilir. Olduğunu biliyorsan düz bir cümleyle söyleyebilirsin.'],
  [/(^|[^a-zçğıöşü])sen de(?![a-zçğıöşü])/, '“Sen de” özrü karşılıklı bir hesaba çevirebilir. Onun payını ayrı bir zamanda konuşabilirsin.'],
  [/abart|alıngan|büyütme|altı üstü|alt tarafı/, 'Bu söz onun duygusunu küçültüyor gibi durabilir. Ne hissettiğini ona bırakmayı deneyebilirsin.'],
  [/bir ara(?![a-zçğıöşü])|bir şekilde|bir şeyler|hallederiz/, '“Bir ara”, “bir şekilde” gibi sözler belirsiz kalabilir. Günü ya da atacağın adımı belli edebilirsin.'],
  [/(^|[^a-zçğıöşü])(hadi|haydi)(?![a-zçğıöşü])|küsme(?!k)|barıştık|affet artık|uzatma|diledim işte/, 'Bu söz onu aceleye getiriyor olabilir. Cevabı ve zamanı ona bırakmayı deneyebilirsin.']
];
function ipucu(m) { var k = m.toLocaleLowerCase('tr'), b = IPUCU.find(function (x) { return x[0].test(k); }); return b ? b[1] : ''; }

/* ---------- Fincan çizimi ----------
   Gövde 220-420 arası; dört kırık parça (0-3) ve sağlam taban. Kenarlar iki komşu parça arasında ortaktır. */
var GOVDE = 'M220 130C222 200 250 240 284 252H356C390 240 418 200 420 130A100 22 0 0 1 220 130Z';
var KENAR = {
  a: [270, 90, 264, 162, 279, 176, 276, 190], b: [364, 90, 370, 160, 352, 172, 346, 184],
  c: [276, 190, 300, 181, 318, 193, 346, 184], d: [210, 200, 240, 190, 254, 199, 276, 190],
  e: [346, 184, 352, 200, 370, 204, 378, 214], f: [378, 214, 396, 208, 430, 218],
  g: [276, 190, 284, 208, 281, 220, 298, 230, 322, 238], h: [378, 214, 362, 230, 340, 228, 322, 238]
};
// Dikiş → [sahibi olan parça, komşu parça (-1 taban)]
var DIKIS = { a: [0, 1], d: [0, -1], b: [1, 2], c: [1, 3], e: [2, 3], f: [2, -1], g: [3, -1], h: [3, -1] };
function ters(k) { var n = [], i; for (i = k.length - 2; i >= 0; i -= 2) n.push(k[i], k[i + 1]); return n; }
function cokgen() { return 'M' + [].concat.apply([], arguments).join(' ') + 'Z'; }
var K = KENAR, SEKIL = [
  cokgen([200, 90], K.a, ters(K.d), [200, 200]),
  cokgen(K.a, K.c, ters(K.b)),
  cokgen(K.b, K.e, K.f, [440, 218, 440, 90]),
  cokgen(K.c, K.e, K.h, ters(K.g)),
  cokgen(K.d, K.g, ters(K.h), K.f, [440, 218, 440, 270, 200, 270, 200, 200])
];
// Parçaların ortası ve masadaki yeri [ortaX, ortaY, x, y, açı]
var YER = [[246, 166, 128, 300, -34], [318, 168, 236, 326, 16], [396, 172, 520, 306, 30], [326, 208, 408, 328, -20]];
function donus(k, yerinde) { var y = YER[k]; return 'translate(' + (yerinde ? y[0] : y[2]) + 'px,' + (yerinde ? y[1] : y[3]) + 'px) rotate(' + (yerinde ? 0 : y[4]) + 'deg) scale(' + (yerinde ? 1 : .88) + ') translate(' + -y[0] + 'px,' + -y[1] + 'px)'; }

// Ağzın eğimine uyan yükseklik: desen fincanın çevresini sarıyormuş gibi durur
function egim(x) { var u = (x - 320) / 100; return 22 * Math.sqrt(Math.max(0, 1 - u * u)); }
function kusak(y, renk, kalin) { return '<path d="M214 ' + y + 'A106 24 0 0 0 426 ' + y + '" fill="none" stroke="' + renk + '" stroke-width="' + kalin + '"/>'; }
function dizi(adim, ilk, son, f) { var s = '', x; for (x = ilk; x <= son; x += adim) s += f(x, egim(x)); return s; }
var DESEN = {
  sade: function () { return kusak(146, '#cdb284', 3) + kusak(204, '#d8c195', 14); },
  lale: function () {
    return kusak(142, '#2f5f9e', 3) + kusak(148, '#2f5f9e', 1.5) + kusak(212, '#2f5f9e', 3) +
      dizi(38, 244, 396, function (x, e) { var y = 172 + e; return '<path d="M' + x + ' ' + (y + 17) + 'V' + (y + 2) + 'M' + x + ' ' + (y + 15) + 'q-13 -2 -14 -14q12 1 14 14q2 -13 14 -14q-1 12 -14 14" fill="#4b8d86" stroke="#2c6a66" stroke-width="1.6"/><path d="M' + (x - 9) + ' ' + (y - 15) + 'q5 3 9 -3q4 6 9 3q3 17 -9 18q-12 -1 -9 -18z" fill="#c8473b"/>'; }) +
      dizi(38, 263, 377, function (x, e) { return '<circle cx="' + x + '" cy="' + (163 + e) + '" r="4" fill="#2f5f9e"/>'; });
  },
  benek: function () { return kusak(143, '#fbe9d6', 4) + dizi(27, 230, 420, function (x, e) { return '<circle cx="' + x + '" cy="' + (163 + e) + '" r="6.5" fill="#fbe9d6"/><circle cx="' + (x + 13) + '" cy="' + (184 + e) + '" r="6.5" fill="#fbe9d6"/><circle cx="' + x + '" cy="' + (205 + e) + '" r="5.5" fill="#fbe9d6"/>'; }); },
  yaprak: function () { return kusak(177, '#dcebd2', 2.5) + dizi(26, 228, 420, function (x, e) { var y = 177 + e; return '<path d="M' + x + ' ' + y + 'q-3 -19 14 -25q4 17 -14 25zM' + (x + 11) + ' ' + y + 'q-2 19 15 23q3 -16 -15 -23z" fill="#dcebd2"/>'; }) + kusak(143, '#dcebd2', 3); },
  serit: function () { return kusak(146, '#f3e6c8', 9) + kusak(163, '#e39a5b', 4) + kusak(182, '#f3e6c8', 9) + kusak(199, '#e39a5b', 4) + kusak(217, '#f3e6c8', 7); },
  yildiz: function () { function y5(x, y, r) { var s = 'M', i, q; for (i = 0; i < 10; i++) { q = i * Math.PI / 5 - Math.PI / 2; s += (x + Math.cos(q) * (i % 2 ? r * .45 : r)).toFixed(1) + ' ' + (y + Math.sin(q) * (i % 2 ? r * .45 : r)).toFixed(1) + ' '; } return '<path d="' + s + 'z" fill="#f4e3f0"/>'; } return kusak(142, '#f4e3f0', 3) + dizi(40, 240, 400, function (x, e) { return y5(x, 164 + e, 9) + '<circle cx="' + (x + 20) + '" cy="' + (178 + e) + '" r="2.6" fill="#f4e3f0"/>' + y5(x + 20, 199 + e, 7); }); },
  halka: function () { return kusak(143, '#fff3d2', 3) + dizi(34, 236, 404, function (x, e) { return '<circle cx="' + x + '" cy="' + (176 + e) + '" r="10" fill="none" stroke="#fff3d2" stroke-width="3.5"/><circle cx="' + x + '" cy="' + (176 + e) + '" r="3" fill="#9c4a2a"/>'; }) + kusak(212, '#9c4a2a', 3); },
  kare: function () { return kusak(142, '#f1f3d8', 3) + dizi(24, 222, 414, function (x, e) { var y = 160 + e; return '<path d="M' + x + ' ' + y + 'h12v12h-12zM' + (x + 12) + ' ' + (y + 12) + 'h12v12h-12z" fill="#f1f3d8"/>'; }) + kusak(214, '#f1f3d8', 3); },
  zikzak: function () { function z(y) { return '<path d="M' + dizi(14, 212, 436, function (x, e) { return x + ' ' + (y + e + ((x - 212) / 14 % 2 ? 11 : 0)) + ' '; }) + '" fill="none" stroke="#e9f3e6" stroke-width="4" stroke-linejoin="round"/>'; } return kusak(142, '#e9f3e6', 3) + z(156) + z(172) + kusak(206, '#f0b46a', 6); }
};

// f: olay (renk, ic, desen) · on: id ön eki · yerinde: [1,0,1,0] · dikis: 'altin' ise görünen dikişler altın
function fincan(f, on, yerinde, dikis) {
  function u(ad) { return 'url(#' + on + ad + ')'; }
  var sanat = '<path d="' + GOVDE + '" fill="' + f.renk + '"/>' + DESEN[f.desen]() + '<path d="M372 128C372 190 356 232 330 254H440V120Z" fill="#1b1420" opacity=".13"/><path d="M236 156C240 190 250 212 264 226" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".38"/><path d="M220 130A100 22 0 0 0 420 130" fill="none" stroke="#fff" stroke-width="5" opacity=".55"/>';
  var kulp = '<path d="M412 147C468 136 474 206 404 199" fill="none" stroke="#1b1420" stroke-opacity=".22" stroke-width="19" stroke-linecap="round"/><path d="M412 146C466 136 470 202 404 197" fill="none" stroke="' + f.renk + '" stroke-width="15" stroke-linecap="round"/><path d="M420 141C450 138 456 160 450 176" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>';
  var s = '<defs><clipPath id="' + on + 'g"><path d="' + GOVDE + '"/></clipPath><clipPath id="' + on + 'agiz"><path d="M224 100H416V131A96 18.500 0 0 1 224 131Z"/></clipPath>' + SEKIL.map(function (d, i) { return '<clipPath id="' + on + 'p' + i + '" clip-path="' + u('g') + '"><path d="' + d + '"/></clipPath>'; }).join('') + '</defs>';
  // Arka duvar (kırık yerlerden görünen iç yüz) ve çayın yüzeyi
  s += '<path d="' + GOVDE + '" fill="' + f.ic + '"/><ellipse cx="320" cy="130" rx="100" ry="22" fill="' + f.ic + '"/><path d="M220 130A100 22 0 0 1 420 130" fill="none" stroke="' + f.renk + '" stroke-width="5"/>' +
    '<g clip-path="' + u('agiz') + '"><g class="oz-cay"><ellipse cx="320" cy="134" rx="93" ry="17" fill="#a4481c"/><path d="M250 130q30 -9 74 -9" fill="none" stroke="#e08a4a" stroke-width="3" stroke-linecap="round"/></g></g>';
  s += '<path d="M283 250h74l4 11h-82z" fill="' + f.ic + '"/><g clip-path="' + u('p4') + '">' + sanat + '</g>';
  [0, 1, 2, 3].forEach(function (k) {
    s += '<g class="oz-parca" data-p="' + k + '" data-yerinde="' + (yerinde[k] ? 1 : 0) + '" style="transform:' + donus(k, yerinde[k]) + '"><g class="oz-kalin" clip-path="' + u('p' + k) + '" transform="translate(3 5)"><path d="' + GOVDE + '" fill="#e9dcc4"/><path d="' + GOVDE + '" fill="#3a2a1c" opacity=".35"/></g>' + (k === 2 ? kulp : '') + '<g clip-path="' + u('p' + k) + '">' + sanat + '</g></g>';
  });
  s += '<g class="oz-dikisler" clip-path="' + u('g') + '">' + Object.keys(DIKIS).map(function (h) {
    var o = DIKIS[h], var_ = yerinde[o[0]] && (o[1] < 0 || yerinde[o[1]]), d = 'M' + KENAR[h].join(' ');
    return '<g class="oz-dikis" data-d="' + h + '" data-hal="' + (var_ ? dikis || 'cila' : 'yok') + '"><path class="oz-cila" d="' + d + '"/><path class="oz-altin" pathLength="1" d="' + d + '"/><path class="oz-pirilti" d="' + d + '"/></g>';
  }).join('') + '</g>';
  return s;
}
// Tabak: fincanın altına
var TABAK = '<ellipse cx="320" cy="276" rx="140" ry="22" fill="#2c1a10" opacity=".28"/><ellipse cx="320" cy="266" rx="134" ry="23" fill="#d9cdb4"/><ellipse cx="320" cy="262" rx="134" ry="23" fill="#fbf5e6"/><ellipse cx="320" cy="262" rx="112" ry="17" fill="none" stroke="#c6b48f" stroke-width="2"/><ellipse cx="320" cy="262" rx="62" ry="9" fill="#e4d8bd"/>';
var KAVANOZ = '<path d="M-19 -34h38v32q-19 7 -38 0z" fill="#efe4cb"/><path d="M-19 -24q19 6 38 0v22q-19 7 -38 0z" fill="#e2a92f"/><ellipse cy="-34" rx="19" ry="5" fill="#f7efdc"/><ellipse cy="-33" rx="15" ry="3.500" fill="#e8b645"/>';
var FIRCA = '<path d="M0 0L6 -62" stroke="#7a4326" stroke-width="5" stroke-linecap="round"/><path d="M0 0l-1 9" stroke="#b9bdb6" stroke-width="8"/><path d="M-5 8h8q1 13 -6 21q-4 -9 -2 -21z" fill="#3a2a20"/>';

var KAPAK = '<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#23474d"/><circle cx="160" cy="70" r="96" fill="#2f5c61"/><g fill="#1a383d"><path d="M0 34h84v7H0zM236 46h84v7h-84z"/></g><g fill="#c9a071"><path d="M14 10h16v24H14z"/><path d="M38 16h11v18H38z" fill="#d9705a"/><path d="M58 6h13v28H58z" fill="#7fae95"/><path d="M252 22q12 -7 24 0l-3 24h-18z" fill="#e8d9bb"/><path d="M288 28h17v18h-17z" fill="#8a6aa8"/></g><rect y="124" width="320" height="56" fill="#b67f4e"/><path d="M0 124h320M0 152h128M176 160h144" stroke="#8f5f37" stroke-width="2"/><g transform="translate(-42 -24) scale(.62)">' + TABAK + fincan(OLAYLAR[0], 'ozk', [1, 0, 1, 1], 'altin').replace(donus(1, 0), 'translate(332px,82px) rotate(-14deg) translate(-318px,-168px)') + '</g><g transform="translate(270 158) scale(1.150)">' + KAVANOZ + '</g><g transform="translate(222 66) rotate(38) scale(.95)">' + FIRCA + '<path d="M-5 20h6q0 8 -4 14q-3 -6 -2 -14z" fill="#e8b645"/></g><g fill="#f0c25a"><circle cx="205" cy="96" r="2.500"/><circle cx="212" cy="108" r="1.600"/><circle cx="198" cy="110" r="1.800"/></g></svg>';

/* ---------- Tezgâhtaki küçük eşyalar (olaya göre) ---------- */
var ESYA = {
  kitap: '<path d="M-42 6L-38 -40Q-18 -50 0 -40Q18 -50 38 -40L42 6Q20 -4 0 6Q-20 -4 -42 6z" fill="#fdf6e3" stroke="#a8462f" stroke-width="4" stroke-linejoin="round"/><path d="M0 -40V6M-30 -32q12 -4 22 0M-31 -22q12 -4 23 0M8 -32q12 -4 22 0" stroke="#a89a7d" stroke-width="2.500" fill="none"/><path d="M10 -26q10 6 26 2l4 26q-18 -6 -33 0q-3 -14 3 -28z" fill="#8fbccb" opacity=".7"/>',
  taklit: '<path d="M-30 -52h56l6 58h-60z" fill="#fdf6e3"/><path d="M-18 -40h22M-19 -30h32M-19 -20h26M-20 -6h30M-20 4h22" stroke="#9a8d74" stroke-width="2.500"/><path d="M14 -50q12 8 8 22" stroke="#d9705a" stroke-width="3" fill="none"/>',
  sir: '<path d="M-40 -36h80v44h-80z" fill="#f3e6c8"/><path d="M-40 -36L0 -8L40 -36" fill="none" stroke="#b79c70" stroke-width="3"/><path d="M-40 8L-8 -14M40 8L8 -14" stroke="#d3bf96" stroke-width="2.500"/><circle cy="-7" r="9" fill="#b5483a"/><circle cy="-7" r="4" fill="#8d3228"/>',
  soz: '<path d="M-22 -18h44l-6 26h-32z" fill="#c26a43"/><path d="M-26 -24h52v9h-52z" fill="#d27c52"/><path d="M0 -24V-58" stroke="#5d7f4a" stroke-width="4"/><path d="M0 -40q-20 -2 -23 -19q20 0 23 19zM0 -50q18 -3 20 -20q-19 1 -20 20z" fill="#7fae6a"/>',
  bagir: '<path d="M-36 -48h72v46h-72z" fill="#3b4650"/><path d="M-31 -43h62v36h-62z" fill="#e8eef0"/><path d="M-24 -35h38M-24 -27h30" stroke="#8b9aa3" stroke-width="3"/><path d="M-24 -18h44" stroke="#c9d3d8" stroke-width="3" stroke-dasharray="5 5"/><path d="M-46 -2h92l6 10h-104z" fill="#56646f"/>',
  emek: '<path d="M-44 8V-22L-20 -44L4 -22V8z" fill="#d8ad73"/><path d="M-50 -20L-20 -48L10 -20" fill="none" stroke="#a87b45" stroke-width="6" stroke-linejoin="round"/><path d="M-28 8v-18h15V8z" fill="#8f6435"/><path d="M12 8v-38h28V8z" fill="#c4935a"/><path d="M18 -22h6v7h-6zM29 -22h6v7h-6zM18 -9h6v7h-6zM29 -9h6v7h-6z" fill="#f3e6c8"/>',
  foto: '<rect x="-21" y="-58" width="42" height="66" rx="6" fill="#2f3b40"/><path d="M-16 -50h32v48h-32z" fill="#dfeeee"/><path d="M-16 -14l9 -12 7 7 6 -5 10 11v11h-32z" fill="#7fae95"/><circle cx="6" cy="-38" r="4.500" fill="#e8b645"/>',
  oyun: '<circle cy="-18" r="25" fill="#fdf6e3" stroke="#3a2a20" stroke-width="3"/><path d="M0 -30l11 8 -4 13h-14l-4 -13z" fill="#3a2a20"/><path d="M0 -30v-13M11 -22l12 -5M7 -9l8 12M-7 -9l-8 12M-11 -22l-12 -5" stroke="#3a2a20" stroke-width="2.500"/>',
  kendi: '<path d="M-34 -46h62v54h-62z" fill="#fdf6e3"/><path d="M-24 -34h40M-24 -22h40M-24 -10h26" stroke="#c9bb98" stroke-width="2.500"/><path d="M38 -50L14 2l-4 10 9 -6L44 -46z" fill="#2f8a8c"/><path d="M14 2l-4 10 9 -6z" fill="#f0d9ae"/>'
};
// Sızıntının fincandan aşağı süzüldüğü yollar
var SIZINTI = ['M241 192Q246 224 272 249', 'M306 187Q303 220 306 257', 'M398 210Q388 236 366 251', 'M345 230Q347 244 344 259'];

function sahne(f) {
  var tahta = '<rect x="-600" y="246" width="1840" height="200" fill="#b67f4e"/><rect x="-600" y="246" width="1840" height="7" fill="#d09a66"/><path d="M-600 284H210M330 290H1240M-160 324H470M560 330H1240M-600 352H1240" stroke="#99683d" stroke-width="2" fill="none"/><path d="M96 268q50 -7 110 0M470 312q50 7 120 0M30 306q40 -6 88 0" stroke="#a3703f" stroke-width="1.600" fill="none"/>';
  var duvar = '<rect x="-600" y="-200" width="1840" height="450" fill="#23474d"/><ellipse cx="320" cy="120" rx="250" ry="180" fill="#2d585e"/><g fill="#173439"><rect x="24" y="66" width="150" height="9"/><rect x="474" y="46" width="146" height="9"/></g>' +
    '<g><path d="M38 28h26v38H38z" fill="#c9a071"/><path d="M36 22h30v8H36z" fill="#8f5f37"/><path d="M76 40h22v26H76z" fill="#d9705a"/><path d="M112 14q14 -6 28 0l-4 52h-20z" fill="#7fae95"/><path d="M112 14q14 5 28 0" stroke="#5b8a72" stroke-width="3" fill="none"/></g>' +
    '<g><path d="M490 22q17 -8 34 0q0 24 -8 24h-18q-8 0 -8 -24z" fill="#e8d9bb"/><path d="M536 12h20v34h-20z" fill="#8a6aa8"/><path d="M570 26q16 -9 32 0l-4 20h-24z" fill="#5a8fb0"/><path d="M572 26l12 8 -4 6 9 5" stroke="#e8b645" stroke-width="2.500" fill="none"/></g>' +
    '<g transform="translate(524 92)" stroke-linecap="round"><path d="M-26 0h110" stroke="#173439" stroke-width="5"/><path d="M-8 0v34" stroke="#c98d56" stroke-width="5"/><path d="M-13 34h10l-5 20z" fill="#3a2a20"/><path d="M20 0v26" stroke="#d9b07c" stroke-width="5"/><path d="M15 26h10l-5 16z" fill="#6b4a33"/><path d="M48 0v40" stroke="#a0643a" stroke-width="5"/><path d="M43 40h10l-5 17z" fill="#e2a92f"/></g>';
  // Yalnızca geniş ekranda görünen yanlar: solda pencere, sağda duvar tabakları
  var yanlar = '<g><path d="M-138 40h112v132h-112z" fill="#c9a071"/><path d="M-130 48h96v116h-96z" fill="#f0c98d"/><path d="M-130 132q24 -26 50 -8q22 -18 46 2v38h-96z" fill="#7fae95"/><circle cx="-60" cy="76" r="13" fill="#fdf0cf"/><path d="M-82 48v116M-130 106h96" stroke="#c9a071" stroke-width="6"/><path d="M-146 170h128v9h-128z" fill="#8f5f37"/></g>' +
    '<g><circle cx="700" cy="78" r="36" fill="#e8d9bb"/><circle cx="700" cy="78" r="24" fill="none" stroke="#d9705a" stroke-width="4"/><circle cx="700" cy="78" r="7" fill="#d9705a"/><circle cx="752" cy="146" r="27" fill="#5a8fb0"/><circle cx="752" cy="146" r="17" fill="none" stroke="#f3e6c8" stroke-width="3"/><path d="M734 126l12 16 -5 10 13 20" fill="none" stroke="#e8b645" stroke-width="3" stroke-linejoin="round"/></g>';
  var demlik = '<g class="oz-demlik"><path d="M-40 -14C-82 -26 -80 30 -36 20" fill="none" stroke="#2f3b40" stroke-width="9" stroke-linecap="round"/><path d="M34 8C60 6 56 -20 76 -28L84 -20C70 -8 66 26 34 28z" fill="#aebbbd"/><path d="M-42 -8C-46 -36 46 -36 42 -8C48 24 32 38 26 38H-26C-32 38 -48 24 -42 -8z" fill="#c8d3d3"/><path d="M10 -29C40 -28 48 26 22 38H26C32 38 48 24 42 -8C43 -22 30 -28 10 -29z" fill="#94a3a6"/><path d="M-28 -27C-24 -42 24 -42 28 -27z" fill="#aebbbd"/><circle cy="-43" r="6" fill="#2f3b40"/><path d="M-30 -8q2 -10 14 -12" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/></g>';
  return '<svg viewBox="0 18 640 380" preserveAspectRatio="xMidYMid meet" role="img"><g transform="translate(0 40)">' + duvar + yanlar + tahta +
    '<g transform="translate(584 262) scale(1)">' + ESYA[f.id] + '</g><g transform="translate(196 262) scale(.95)">' + KAVANOZ + '</g>' + TABAK + '<ellipse class="oz-birikinti" cx="320" cy="263" rx="104" ry="14" fill="#a4481c"/>' +
    '<g class="oz-bardak" transform="translate(500 226)"><ellipse cy="40" rx="34" ry="8" fill="#fbf5e6"/><ellipse cy="38" rx="34" ry="8" fill="none" stroke="#b5483a" stroke-width="2"/><path d="M-15 -14q5 18 -2 32q-4 14 4 20h26q8 -6 4 -20q-7 -14 -2 -32z" fill="#dfeeee" opacity=".55"/><path d="M-14 -6q3 12 -2 24q-4 13 4 18h24q8 -5 4 -18q-5 -12 -2 -24z" fill="#b5501f"/></g>' +
    '<g class="oz-buhar"><path d="M290 104q-10 -14 0 -28t0 -28"/><path d="M322 100q10 -15 0 -30t0 -30"/><path d="M352 104q-10 -14 0 -28t0 -28"/></g>' +
    fincan(f, 'oz-', [0, 0, 0, 0]) +
    '<g class="oz-kapakli"><ellipse cx="320" cy="124" rx="112" ry="22" fill="#fbf5e6"/><ellipse cx="320" cy="119" rx="112" ry="21" fill="#efe4cb"/><ellipse cx="320" cy="119" rx="60" ry="10" fill="none" stroke="#c6b48f" stroke-width="2"/></g>' +
    '<g>' + SIZINTI.map(function (d, i) { return '<g class="oz-sizinti" data-s="' + i + '"><path pathLength="1" d="' + d + '"/><circle r="4.500" style="offset-path:path(\'' + d + '\')"/></g>'; }).join('') + '</g>' +
    '<path class="oz-akis" d="M306 26Q316 60 317 132" pathLength="1"/>' + demlik + '</g></svg>';
}

DO.atolye.ekle({
  id: 'ozur-tamircisi', ad: 'Özür Tamircisi', oda: 'anla', ikon: 'coffee', sure: '3 dk', sira: 4, kapak: KAPAK,
  ozet: 'Kırık fincanı dört cümleyle onar, sonra çay koyup tutuyor mu bak.',
  kur: function (kok, a) {
    var el = a.el, bitti = a.yukle({}) || {}, f = null, sec, aktif, sizanlar, tamir, kalan = [], zaman = [];
    var sahneD, panel, adimlar, durum = el('p', { class: 'gizli-metin', role: 'status' });
    function soyle(m) { durum.textContent = m; }
    function duz(m) { return m.replace(/~/g, ''); }
    function isaretli(m) { return m.split('~').map(function (s, i) { return i % 2 ? el('mark', { class: 'oz-iz' }, s) : s; }); }
    function karistir(d) { d = d.slice(); for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; } return d; }
    function gec(fn, ms) { zaman.push(a.sonra(fn, a.sakin ? 0 : ms)); }
    function gecmisiSil() { zaman.splice(0).forEach(clearTimeout); }
    function odakla(d) { d.setAttribute('tabindex', '-1'); d.focus({ preventScroll: true }); d.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' }); }
    function govdeyi(dugumler) { gecmisiSil(); kok.replaceChildren.apply(kok, dugumler.concat(durum)); }
    function tepeye() { var g = kok.parentElement; if (g) g.scrollTop = 0; }
    function kaydir() { sahneD.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' }); }

    /* ---------- Raf ---------- */
    function rafDugmesi(o, i) {
      var tamam = !!bitti[o.id], b = el('button', { type: 'button', class: 'oz-raf-dugme', 'data-id': o.id, onclick: function () { olayAc(o); } });
      var r = el('span', { class: 'oz-raf-resim', 'aria-hidden': 'true' });
      r.innerHTML = '<svg viewBox="176 86 300 204">' + TABAK + fincan(o, 'ozr' + i, tamam ? [1, 1, 1, 1] : [[1, 1, 0, 0], [0, 1, 1, 0], [1, 0, 1, 1], [0, 1, 1, 1], [1, 0, 1, 0], [1, 1, 0, 1], [0, 1, 0, 1], [1, 0, 0, 1]][i], tamam ? 'altin' : '') + '</svg>';
      b.append(r, el('span', { class: 'oz-raf-ad' }, [el('strong', {}, o.ad), el('small', { class: tamam ? 'oz-tamam' : null }, tamam ? [a.ikon('check'), 'Onarıldı'] : o.kimden + ' ve ' + (o.id === 'soz' ? 'dedesi' : o.kime))]));
      return b;
    }
    function onarilan() { return OLAYLAR.filter(function (o) { return bitti[o.id]; }).length; }
    function raf() {
      f = null; kalan = []; var n = onarilan(), T = OLAYLAR.length;
      govdeyi([
        el('p', { class: 'giris' }, 'Özür de kırık bir fincan gibi onarılır: Dört parça yerine oturunca çayı tutar, araya bahane girince sızdırır. Onarmak için bir fincan seç.'),
        el('p', { class: 'oz-sayac soluk' }, n ? (n === T ? 'Raftaki ' + T + ' fincanın hepsi onarıldı. İstediğini yeniden açabilirsin.' : T + ' fincandan ' + n + ' tanesi onarıldı.') : 'Her fincan ayrı bir olay. Biri iki üç dakika sürer; istediğinden başla.'),
        el('div', { class: 'oz-raf', role: 'group', 'aria-label': 'Onarılacak fincanlar' }, OLAYLAR.map(rafDugmesi)),
        el('div', { class: 'at-dugmeler oz-orta' }, el('button', { type: 'button', class: 'dugme ikincil', 'data-id': 'kendi', onclick: kendiAc }, [a.ikon('pencil-line'), 'Kendi özrümü kurmak istiyorum']))
      ]);
    }

    /* ---------- Tezgâh ---------- */
    function sahneKur() {
      sahneD = el('div', { class: 'oz-sahne' }); sahneD.innerHTML = sahne(f);
      DO.$$('.oz-parca', sahneD).forEach(function (g) { g.addEventListener('click', function () { if (f.p && !tamir) parcaAc(+g.dataset.p, true); }); });
      sec = [null, null, null, null]; sizanlar = []; tamir = false; ciz();
    }
    function altinMi(h) { return tamir || (sahneD.dataset.cay && sizanlar.indexOf(DIKIS[h][0]) < 0); }
    function ciz() {
      DO.$$('.oz-parca', sahneD).forEach(function (g) { var k = +g.dataset.p, y = sec[k] != null; g.dataset.yerinde = y ? 1 : 0; g.style.transform = donus(k, y); });
      DO.$$('.oz-dikis', sahneD).forEach(function (g) { var h = g.dataset.d, o = DIKIS[h], v = sec[o[0]] != null && (o[1] < 0 || sec[o[1]] != null); g.dataset.hal = !v ? 'yok' : altinMi(h) ? 'altin' : sahneD.dataset.cay ? 'sizan' : 'cila'; });
      DO.$$('.oz-sizinti', sahneD).forEach(function (g) { g.classList.toggle('acik', !!sahneD.dataset.cay && sizanlar.indexOf(+g.dataset.s) >= 0); });
      var n = sec.filter(function (x) { return x != null; }).length;
      sahneD.firstChild.setAttribute('aria-label', tamir ? 'Altın çizgilerle onarılmış, çay dolu bir fincan' : sahneD.dataset.cay ? 'Onarılan fincan, ' + sizanlar.length + ' yerinden çay sızdırıyor' : 'Tamir tezgâhında kırık bir fincan, dört parçasından ' + n + ' tanesi yerinde');
    }
    function parcaResmi(k) { var s = el('span', { class: 'oz-mini', 'aria-hidden': 'true' }); s.innerHTML = '<svg viewBox="' + ['212 126 76 80', '258 142 116 58', '340 126 94 98', '268 174 118 72'][k] + '"><g clip-path="url(#oz-g)"><path d="' + SEKIL[k] + '"/></g></svg>'; return s; }
    function adimCiz() {
      adimlar.replaceChildren.apply(adimlar, PARCA.map(function (p, k) {
        var dolu = sec[k] != null;
        return el('li', {}, el('button', { type: 'button', 'data-dolu': dolu ? '1' : '0', 'aria-current': aktif === k ? 'step' : null, 'aria-label': p.ad + (dolu ? ', yerinde' : ', boş'), disabled: tamir, onclick: function () { parcaAc(k, true); } }, [parcaResmi(k), el('span', {}, p.ad)]));
      }));
    }
    function cayiBosalt() { gecmisiSil(); delete sahneD.dataset.cay; delete sahneD.dataset.dok; delete sahneD.dataset.cevap; sizanlar = []; }
    function olayAc(o) {
      f = o; sahneKur(); f.sira = o.p.map(function (x) { return karistir([0, 1, 2]); });
      adimlar = el('ol', { class: 'oz-adimlar', 'aria-label': 'Özrün parçaları' }); panel = el('div', { class: 'oz-panel' });
      govdeyi([
        el('div', { class: 'oz-olay' }, [el('button', { type: 'button', class: 'dugme sade oz-rafa', onclick: function () { raf(); tepeye(); kok.querySelector('[data-id=' + o.id + ']').focus({ preventScroll: true }); } }, [a.ikon('arrow-left'), 'Raf']), el('h3', {}, o.ad), el('p', {}, o.olay)]),
        sahneD, adimlar, panel
      ]);
      tepeye(); parcaAc(0); kok.querySelector('h3').setAttribute('tabindex', '-1'); kok.querySelector('h3').focus({ preventScroll: true });
    }
    function parcaAc(k, odak) {
      if (sahneD.dataset.cay || sahneD.dataset.dok) { cayiBosalt(); ciz(); } aktif = k; adimCiz();
      var b = el('h4', {}, PARCA[k].ad), kime = f.kime === 'Dedesi' ? 'dedesine' : f.kime + '’' + { Elif: 'e', Selin: 'e', Derya: 'ya', Toprak: 'a', Baran: 'a', Aylin: 'e', Yiğit: 'e' }[f.kime];
      var eski = kalan.indexOf(k) >= 0 && sec[k] != null && f.p[k][sec[k]][1] ? f.p[k][sec[k]] : null;
      panel.replaceChildren.apply(panel, [b, el('p', { class: 'soluk' }, (k + 1) + '. parça · ' + PARCA[k].soru + (k ? '' : ' ' + f.kimden + ' ' + kime + ' nasıl başlasın?') + ' Üç cümleden birini seç.'),
        eski ? el('p', { class: 'oz-neden' }, [el('strong', {}, 'Buradan sızmıştı: '), '“'].concat(isaretli(eski[0]), '” ', eski[1])) : null,
        el('div', { class: 'oz-secenekler', role: 'group', 'aria-label': PARCA[k].ad + ' için cümleler' }, f.sira[k].map(function (i) {
          return el('button', { type: 'button', class: 'oz-cumle', 'aria-pressed': String(sec[k] === i), 'data-saglam': f.p[k][i][1] ? '0' : '1', onclick: function () { koy(k, i); } }, '“' + duz(f.p[k][i][0]) + '”');
        }))].filter(Boolean));
      if (odak) odakla(b);
    }
    function koy(k, i) {
      cayiBosalt(); sec[k] = i; ciz(); a.nota(1180, .09, { tur: 'triangle', guc: .07 }); a.nota(640 + k * 60, .22, { guc: .05, gecik: .05 });
      kalan = kalan.filter(function (x) { return x !== k; });
      var bos = sec.findIndex(function (x) { return x == null; }); if (bos < 0 && kalan.length) bos = kalan[0];
      if (bos >= 0) { parcaAc(bos, true); soyle(PARCA[k].ad + ' parçası yerine oturdu. Sıradaki: ' + PARCA[bos].ad + '.'); } else { hazir(); soyle('Dört parça da yerinde.'); }
    }
    function mektup(notlu) {
      return el('div', { class: 'oz-mektup' }, [el('p', { class: 'oz-hitap' }, (f.hitap || f.kime) + ',')].concat(sec.map(function (i, k) {
        return el('p', {}, notlu ? [duz(f.p[k][i][0]), el('small', {}, f.t[k])] : duz(f.p[k][i][0]));
      }), el('p', { class: 'oz-imza' }, f.kimden)));
    }
    function hazir() {
      aktif = -1; adimCiz(); var b = el('h4', {}, 'Parçalar yerinde. Peki tutuyor mu?');
      panel.replaceChildren(b, mektup(), el('div', { class: 'at-dugmeler' }, [el('button', { type: 'button', class: 'dugme ot-dok', onclick: dok }, [a.ikon('coffee'), 'Çay koy']), el('span', { class: 'soluk kucuk' }, 'Bir cümleyi değiştirmek için yukarıdaki parça düğmelerinden birini seç.')]));
      odakla(b);
    }

    /* ---------- Çay sınaması ---------- */
    function cayAksin(sizan, sonra) {
      sahneD.dataset.dok = '1'; sahneD.tabIndex = -1; sahneD.focus({ preventScroll: true }); kaydir(); if (!a.sakin) { a.nota(520, .9, { guc: .03, gecik: .9 }); a.nota(610, .9, { guc: .03, gecik: 1.3 }); a.nota(700, .8, { guc: .03, gecik: 1.7 }); }
      gec(function () {
        sizanlar = sizan; tamir = !sizan.length; sahneD.dataset.cay = tamir ? 'tam' : 'sizan'; ciz();
        if (tamir) [523, 659, 784].forEach(function (h, i) { a.nota(h, 1.3, { guc: .08, gecik: i * .16 }); }); else [300, 262].forEach(function (h, i) { a.nota(h, .16, { guc: .08, gecik: .2 + i * .3 }); });
      }, 2200);
      gec(function () { delete sahneD.dataset.dok; }, 2700); gec(sonra, 3500);
    }
    function dok() {
      var s = []; sec.forEach(function (i, k) { if (f.p[k][i][1]) s.push(k); }); panel.querySelector('.ot-dok').disabled = true; soyle('Demlik fincana çay koyuyor.');
      cayAksin(s, s.length ? sizdi : tuttu);
    }
    function sizdi() {
      adimCiz(); kalan = sizanlar.slice(); var n = sizanlar.length, b = el('h4', {}, 'Çay ' + ['', 'bir', 'iki', 'üç', 'dört'][n] + ' yerden sızıyor');
      panel.replaceChildren(b, el('p', { class: 'soluk' }, 'Altı dalgalı çizili sözler sızıntının yeri. ' + (n > 1 ? 'Cümleleri sırayla değiştir' : 'Cümleyi değiştir') + ', sonra yeniden çay koy.'), el('ul', { class: 'oz-sizanlar' }, sizanlar.map(function (k) {
        var c = f.p[k][sec[k]]; return el('li', {}, [parcaResmi(k), el('div', {}, [el('p', { class: 'oz-soz' }, ['“'].concat(isaretli(c[0]), '”')), el('p', {}, c[1]), el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { parcaAc(k, true); } }, [a.ikon('undo-2'), PARCA[k].ad + ' cümlesini değiştir'])])]);
      })));
      odakla(b); soyle('Çay ' + n + ' yerden sızıyor: ' + sizanlar.map(function (k) { return PARCA[k].ad; }).join(', ') + '.');
    }
    function tuttu() {
      aktif = -1; adimCiz(); var b = el('h4', {}, 'Çizgiler altına döndü, çay yerinde duruyor'), yer = el('div', { class: 'oz-cevap', 'aria-live': 'polite' });
      var dugmeler = CEVAP.map(function (c, i) { return el('button', { type: 'button', class: 'oz-olasi', 'aria-pressed': 'false', onclick: function () {
        dugmeler.forEach(function (d, j) { d.setAttribute('aria-pressed', String(i === j)); }); sahneD.dataset.cevap = i;
        yer.replaceChildren(el('p', { class: 'oz-soz' }, f.kime + ': “' + f.c[i] + '”'), el('p', {}, c.not)); } }, c.ad); });
      panel.replaceChildren(b, mektup(true), el('h4', {}, 'Cevap özür dileyende değil'), el('p', {}, f.kime + ' bunlardan herhangi birini söyleyebilir. Üç olasılığa da bak:'),
        el('div', { class: 'oz-olasiliklar', role: 'group', 'aria-label': 'Olası cevaplar' }, dugmeler), yer, el('div', { class: 'at-dugmeler' }, el('button', { type: 'button', class: 'dugme oz-kaldir', onclick: rafaKoy }, 'Fincanı rafa koy')));
      odakla(b); soyle('Çay sızmadı. Kırık çizgileri altına döndü.');
    }
    function rafaKoy() {
      var o = f, not = 'Özür Tamircisi, ' + o.ad + ': ' + sec.map(function (i, k) { return duz(o.p[k][i][0]); }).join(' '); var ilk = !bitti[o.id]; bitti[o.id] = 1; a.kaydet(bitti); raf(); var n = onarilan(), hepsi = ilk && n === OLAYLAR.length;
      a.bitir({ baslik: hepsi ? 'Raftaki bütün fincanlar onarıldı' : 'Fincan yeniden rafta', metin: 'Altın çizgiler kırığı saklamıyor, nereden onarıldığını gösteriyor. Özür kabul edilmese bile yaptığını söylemek ve verdiğin sözü tutmak senin elinde. ' + (hepsi ? 'Dört parçayı artık tanıyorsun: ne yaptım, ne oldu, ne yapacağım, sana alan. Sırada kendi özrün olabilir.' : n < OLAYLAR.length ? 'Rafta onarılmayı bekleyen ' + (OLAYLAR.length - n) + ' fincan daha var.' : 'Raftan başka bir fincanı yeniden de açabilirsin.'), duygular: o.duygular, not: not });
    }

    /* ---------- Kendi özrün ---------- */
    function kendiAc() {
      f = KENDI; sahneKur(); var alanlar = [], dokD, sonuc = el('div', { class: 'oz-panel' });
      function kontrol(k) {
        var v = alanlar[k].value.trim(), n = v.length > 2 ? ipucu(v) : '', y = alanlar[k].ipucu; if (y.textContent !== n) y.textContent = n; y.hidden = !n;
        var onceki = sec[k]; sec[k] = v.length > 2 ? 0 : null; if (sahneD.dataset.cay || sahneD.dataset.dok || tamir) { cayiBosalt(); tamir = false; sonuc.replaceChildren(); var eb = kok.querySelector('.at-bitis'); if (eb) eb.remove(); }
        if (onceki !== sec[k] && sec[k] != null) a.nota(1180, .09, { tur: 'triangle', guc: .05 }); ciz(); dokD.disabled = sec.indexOf(null) >= 0;
      }
      dokD = el('button', { type: 'button', class: 'dugme ot-dok', disabled: true, onclick: function () {
        dokD.disabled = true; sonuc.replaceChildren(); var s = [0, 1, 2, 3].filter(function (k) { return ipucu(alanlar[k].value); }); cayAksin(s, function () { dokD.disabled = false; if (s.length) kendiSizdi(s); else kendiBitti(); });
      } }, [a.ikon('coffee'), 'Çay koy']);
      function kendiSizdi(s) {
        var b = el('h4', {}, 'Bir daha bakmak isteyebileceğin yer var');
        sonuc.replaceChildren(b, el('p', {}, s.map(function (k) { return '“' + PARCA[k].ad + '”'; }).join(', ') + ' parçasının altındaki notu oku. Cümleni en iyi sen bilirsin; bahane değilse olduğu gibi kalabilir.'),
          el('div', { class: 'at-dugmeler' }, [el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { alanlar[s[0]].focus(); } }, [a.ikon('undo-2'), 'Cümleme dön']), el('button', { type: 'button', class: 'dugme sade', onclick: function () { sizanlar = []; tamir = true; sahneD.dataset.cay = 'tam'; ciz(); kendiBitti(); } }, 'Böyle kalsın')])); odakla(b);
      }
      function kendiBitti() {
        var b = el('h4', {}, 'Özrün bir arada'); sonuc.replaceChildren(b, el('div', { class: 'oz-mektup' }, alanlar.map(function (x) { return el('p', {}, x.value.trim()); })), el('p', { class: 'soluk' }, 'Sesli oku: Karşındaki kişi sen olsaydın bu sözler sana nasıl gelirdi?')); a.bitir({ baslik: 'Dört parça da yerinde', metin: 'Söyleyip söylemeyeceğine, ne zaman söyleyeceğine sen karar ver. Karşındaki kabul edebilir, zaman isteyebilir ya da kabul etmeyebilir. Atacağın adım yine de değerli.', duygular: KENDI.duygular, not: 'Kurduğum özür: ' + alanlar.map(function (x) { return x.value.trim(); }).join(' ') });
      }
      var alanD = PARCA.map(function (p, k) {
        var i = el('p', { class: 'oz-ipucu', role: 'status', hidden: true }), t = el('textarea', { class: 'alan', id: 'oz-y' + k, rows: 2, maxlength: 240, placeholder: p.ornek, oninput: function () { kontrol(k); } }); t.ipucu = i; alanlar.push(t);
        return el('div', { class: 'oz-yazi' }, [el('label', { for: 'oz-y' + k }, [el('strong', {}, p.ad), el('span', { class: 'soluk' }, p.soru)]), t, i]);
      });
      govdeyi([
        el('div', { class: 'oz-olay' }, [el('button', { type: 'button', class: 'dugme sade oz-rafa', onclick: function () { raf(); tepeye(); kok.querySelector('[data-id=kendi]').focus({ preventScroll: true }); } }, [a.ikon('arrow-left'), 'Raf']), el('h3', {}, 'Kendi özrüm'), el('p', {}, 'Söylemek istediğin bir özür varsa parçalarını burada dene. Her cümle fincanın bir parçasını yerine koyar.')]),
        sahneD, el('div', { class: 'oz-yazilar' }, alanD), el('div', { class: 'at-dugmeler' }, dokD), sonuc,
        el('p', { class: 'soluk kucuk' }, 'Yazdıkların kaydedilmez, kimseye gönderilmez. Seni inciten biri için özür dilemek zorunda değilsin; kararsızsan güvendiğin bir yetişkinle konuşabilirsin.')
      ]);
      alanlar.forEach(a.guvenli); tepeye(); var h = kok.querySelector('h3'); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true });
    }
    raf();
  }
});
