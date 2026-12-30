// YANINDAYIM — karşı apartmanın dört penceresinde dört arkadaş; mesajlaşma seçtiğin yanıta göre dallanır, sonunda konuşmaya onların penceresinden bakılır.

/* ---------- Yanıtın hâlleri ---------- */
var TUR = {
  dinle: { ad: 'Dinledin', ikon: 'ear', soz: 'Anlatana yer açar. Söyleyecek söz bulamadığında da işe yarar.' },
  sor: { ad: 'Sordun', ikon: 'message-circle-question-mark', soz: 'Merak ettiğini gösterir. Art arda gelirse sorguya çekilmiş gibi hissettirebilir.' },
  adlandir: { ad: 'Duyguyu andın', ikon: 'message-circle-heart', soz: 'Anlaşıldığını duyurur. Emin değilsen “sanki” ya da “galiba” demek iyi olur; kendi duygusunu en iyi o bilir.' },
  yan: { ad: 'Yanında durdun', ikon: 'hand-heart', soz: 'Bir şeyi çözmeden de destek olur. Yapabileceğin kadarını söylemek yeter.' },
  cozum: { ad: 'Çözüm önerdin', ikon: 'lightbulb', soz: 'Dinlendikten sonra çok işe yarar. Erken gelirse “uzatma” gibi duyulabilir.' },
  ani: { ad: 'Kendinden anlattın', ikon: 'user-round', soz: 'Yalnız olmadığını hissettirir. Uzarsa sözün sırası sana geçer.' },
  saka: { ad: 'Şaka yaptın', ikon: 'smile', soz: 'Hazır olana nefes aldırır. Çok erken gelirse alay gibi duyulabilir.' },
  kucult: { ad: 'Hafifletmeye çalıştın', ikon: 'feather', soz: 'Çoğu kez iyi niyetle söylenir. Karşındaki, derdi küçük görülmüş gibi hissedebilir.' },
  taraf: { ad: 'Onunla birlikte kızdın', ikon: 'flame', soz: 'Arkasında olduğunu gösterir. Bazen öfkeyi de büyütür.' },
  degistir: { ad: 'Konuyu değiştirdin', ikon: 'shuffle', soz: 'Mola isteyene iyi gelir. Anlatmak isteyene kapı kapanmış gibi gelebilir.' },
  sus: { ad: 'Yazmadan bekledin', ikon: 'hourglass', soz: 'Düşünmeye zaman bırakır. Mesajda sessizlik görünmediği için “buradayım” demek iyi olabilir.' },
  yetiskin: { ad: 'Bir yetişkini andın', ikon: 'users', soz: 'Uzun süren ya da ağır gelen şeylerde gerekir. Birlikte gitmeyi önermek adımı kolaylaştırır.' }
};
var BEKLE = 'Bir süre yazma, bekle';

/* ---------- Konuşmalar ----------
   dugum: { m: arkadaşın mesajları ("~" ile başlayan satır zaman geçişidir), hal: duruş, s: seçenekler } ya da { m, hal, son: [başlık, metin, duygular] }
   seçenek: [tür, senin mesajın, arkadaşın karşılığı, içinden geçen, sonraki düğüm, duruş] */
var KISI = [
  {
    id: 'defne', ad: 'Defne', iyelik: 'Defne’nin', ilk: '“Orada mısın?”', saat: 'Salı, 19.40', ten: '#f0c8a6', sac: '#6b4028', ust: '#4f8a80', oda: '#e9c48c',
    giris: 'Defne’nin muhabbet kuşu Limon üç yıldır onunla yaşıyordu. Az önce sana yazdı.',
    ag: {
      b: { m: ['Orada mısın?', 'Limon gitti'], hal: 'uzgun', s: [
        ['sor', 'Gitti derken? Ne oldu?', ['Kafesini temizliyordum', 'Bir anda uçtu', 'Üç yıldır elimden yem yiyordu'], 'Anlatmak istiyordum. Sorunca anlatabildim.', 'a1'],
        ['kucult', 'Üzülme, kuş işte. Yenisini alırsınız.', ['Yenisi Limon olmaz ki', 'Neyse'], 'Beni üzgün görmek istemedi, biliyorum. Ama Limon bir eşyaymış gibi geldi bana.', 'k1', 'dalgin'],
        ['cozum', 'Hemen ilan hazırlayalım! Apartman grubuna da yaz.', ['Dur bir', 'Daha yeni oldu. Kafesini temizliyordum, bir anda uçtu'], 'İyi fikirdi. Ama ben daha ne olduğunu bile anlatamamıştım.', 'a1']
      ] },
      k1: { m: [], hal: 'dalgin', s: [
        ['dinle', 'Aceleyle yazdım galiba. Limon’u anlatır mısın?', ['Olur', 'Sabahları ben uyanmadan ötmeye başlardı', 'Bugün kafesini temizlerken uçup gitti'], 'Geri dönüp sorması içimi yumuşattı.', 'a1', 'uzgun'],
        ['degistir', 'Yarınki matematik ödevini yaptın mı?', ['Yapmadım', 'Limon uçtu, ödevi düşünemiyorum ki'], 'Kafamı dağıtmak istedi belki. Benim aklım penceredeydi.', 'a1', 'uzgun'],
        ['yan', 'Tamam, üstüne gelmeyeyim. Yazmak istersen buradayım.', ['~Yarım saat sonra', 'Kafesini temizliyordum', 'Dönüp baktım, yoktu'], 'Acele ettirmedi. Hazır olunca ben yazdım.', 'a1', 'uzgun']
      ] },
      a1: { m: ['Pencereyi ben aralık bırakmışım', 'Benim yüzümden'], hal: 'uzgun', s: [
        ['kucult', 'Saçmalama, senin suçun değil.', ['Ama pencereyi ben açtım', 'Değil deyince geçmiyor'], 'Beni korumak istedi. Ama içimdeki suçluluk yerinde kaldı.', 'a2'],
        ['adlandir', 'Hem onu özlüyorsun hem de kendine kızıyorsun sanki.', ['Evet', 'İkisi birden. Bir de korkuyorum, dışarısı soğuk'], 'İçimdeki karışık şeyi parça parça görebildim.', 'a2', 'bakar'],
        ['ani', 'Ben de bir kere bisikletimi kilitlemeyi unutmuştum, çalındı. Günlerce kendime kızdım.', ['Sen de mi?', 'Ne yaptın sonra?'], 'Bunu yaşayan tek kişi ben değilmişim.', 'ani', 'bakar'],
        ['sus', BEKLE, ['~Birkaç dakika sonra', 'Kafese bakıp duruyorum', 'Yem kabı hâlâ dolu'], 'Hemen cevap gelmeyince biraz daha içime baktım. Bir yandan da okudun mu diye merak ettim.', 'a2']
      ] },
      ani: { m: [], hal: 'bakar', s: [
        ['dinle', 'Onu sonra anlatırım, şimdi sıra sende. Neredesin?', ['Pencerenin önündeyim', 'Belki sesini duyarım diye'], 'Kendi hikâyesini kısa kesip sözü bana geri verdi.', 'a2'],
        ['ani', 'Of, uzun hikâye. Önce bütün mahalleyi gezdik, sonra dedem bir tanıdığını aradı, sonra yağmur başladı…', ['Hımm', 'Kötü olmuş'], 'Dinledim. Ama aklım Limon’daydı.', 'a2', 'dalgin']
      ] },
      a2: { m: ['Annem “Yarın bakarız” diyor', 'Ben yarını bekleyemem'], hal: 'bakar', s: [
        ['cozum', 'Şimdi ne yapabiliriz, bakalım mı? Kafesi balkona koymak, ilan yazmak gibi.', ['Kafesini balkona koyabilirim', 'İlan için fotoğrafı da var'], 'Çözüm konuşmak bu sefer iyi geldi. Çünkü önce olanı anlatabilmiştim.', 'ilan', 'rahat'],
        ['yan', 'Beklemek zor. Telefon başındayım, beraber bekleyelim.', ['Gerçekten mi?', 'İyi ki sana yazmışım'], 'Hiçbir şey değişmedi, ama bekleyen iki kişi olduk.', 'bekle', 'rahat'],
        ['kucult', 'Merak etme, kesin geri gelir.', ['Ya gelmezse?', 'Kesin deme, lütfen'], 'İyi hissedeyim diye söyledi. Ama kesin olmadığını ikimiz de biliyorduk.', 'a3', 'uzgun']
      ] },
      a3: { m: [], hal: 'uzgun', s: [
        ['adlandir', 'Haklısın, ben de bilmiyorum. Gelmezse diye korkuyorsun galiba.', ['Evet', 'Bunu söyleyince biraz hafifledim'], 'Bilmediğini söylemesi, söz vermesinden daha iyi geldi.', 'bekle', 'bakar'],
        ['cozum', 'Bilmiyorum, ama aramana yardım ederim. Fotoğrafı var mı?', ['Var', 'Omzumda çekilmiş bir tane'], 'Söz vermek yerine yapabileceği şeyi söyledi.', 'ilan', 'bakar'],
        ['sus', BEKLE, ['~On dakika sonra', 'Neyse, ben yatacağım', 'Sağ ol yine de'], 'Sustu. Ne düşündüğünü bilemedim, ben de sustum.', 'yarin', 'dalgin']
      ] },
      ilan: { m: ['İlana şunu yazdım: “Limon. Sarı yeşil. Islık çalınca başını yana eğer.”', 'Yarın okuldan önce beraber asar mıyız?'], hal: 'rahat', son: ['İlan birlikte yazıldı', 'Limon’un dönüp dönmeyeceğini bilmiyoruz, Defne’nin üzüntüsü de geçmedi. Ama bu akşam onu tek başına taşımıyor.', ['Üzüntü', 'Umut', 'Şefkat']] },
      bekle: { m: ['Beklerken sana Limon’u anlatayım mı?', 'Islık çalınca başını yana eğerdi'], hal: 'rahat', son: ['Bekleyiş paylaşıldı', 'Defne bu akşam bir çözüm bulmadı. Limon’u anlatabileceği birini buldu; bu da az şey değil.', ['Özlem', 'Üzüntü', 'Şefkat']] },
      yarin: { m: ['~Ertesi sabah', 'Dün Limon’u pek konuşamadık aslında', 'Teneffüste anlatsam dinler misin?'], hal: 'bakar', son: ['Konuşma yarına kaldı', 'Bazen bir konuşma ilk akşam açılmaz. Defne ertesi gün için bir kapı bıraktı; o kapıdan girmek için geç değil.', ['Üzüntü', 'Yalnızlık', 'Umut']] }
    }
  },
  {
    id: 'baran', ad: 'Baran', iyelik: 'Baran’ın', ilk: '“İnanamıyorum ya!”', saat: 'Perşembe, 20.05', ten: '#d9a57c', sac: '#2b2220', ust: '#b5523b', oda: '#a9c3c9',
    giris: 'Baran iki hafta boyunca sınıf panosunun resimlerini çizdi. Pano bugün koridora asıldı.',
    ag: {
      b: { m: ['İnanamıyorum ya!', 'İNANAMIYORUM'], hal: 'kizgin', s: [
        ['sor', 'Ne oldu? Anlat.', ['Panodaki bütün resimleri ben çizdim', 'Altındaki kartta Kerem’le Selin’in adı var, benimki yok'], 'Öfkemin bir sebebi olduğunu baştan kabul etti sanki.', 'o1'],
        ['kucult', 'Sakin ol biraz.', ['Sakin falan olamam!', 'Panoyu ben çizdim, karta adımı yazmamışlar'], '“Sakin ol” deyince kızmaya hakkım yokmuş gibi geldi.', 'o1'],
        ['saka', 'Klavyen bozuldu herhâlde, harfler büyümüş.', ['Komik değil', 'Panoyu ben çizdim, karta adımı yazmamışlar'], 'Başka gün gülerdim. Bu akşam duyulmamış gibi oldum.', 'o1']
      ] },
      o1: { m: ['Şimdi sınıf grubuna yazacağım', 'Herkes öğrensin emeğimi çaldıklarını'], hal: 'kizgin', s: [
        ['taraf', 'Yaz! Ben de arkandan yazarım.', ['Yazıyorum'], 'Arkamda biri var diye sevindim. Öfkem de iki katına çıktı.', 'yazdi'],
        ['adlandir', 'İki hafta uğraştın, adın yok. Ben olsam ben de kızardım.', ['Değil mi ya', 'Gökyüzünü üç kere boyadım ben onun'], 'Öfkemi biri anlayınca bağırmama gerek kalmadı.', 'o2'],
        ['cozum', 'Gruba yazma, öğretmene söyle.', ['Herkes bana ne yapacağımı söylüyor', 'Daha anlatmayı bitirmedim'], 'Belki doğruydu. Ama emir gibi geldi.', 'o2'],
        ['sor', 'Yazınca ne olsun istiyorsun?', ['Bilmem', 'Görsünler istiyorum. “Bunu Baran yaptı” desinler'], 'Bunu hiç düşünmemiştim. Asıl istediğim kavga değilmiş.', 'o2', 'bakar']
      ] },
      yazdi: { m: ['~On dakika sonra', '“Emeğimi çaldınız!” yazdım gruba', 'Kerem “Kartı öğretmen yazdı, biz de yeni gördük” dedi', 'Of. Şimdi herkes susuyor'], hal: 'dalgin', s: [
        ['sor', 'Sen şimdi nasılsın?', ['Hâlâ kızgınım', 'Ama biraz fazla oldu gibi de geliyor'], 'Kimin haklı olduğunu değil, beni sordu.', 'yazdi2'],
        ['taraf', 'Boş ver, hak ettiler.', ['Bilmiyorum', 'Kerem gerçekten yeni görmüş galiba'], 'Benden yana olması güzeldi. Ama içim rahat etmedi.', 'yazdi2'],
        ['yan', '“Yaz” derken ben de acele ettim. Toparlamak istersen yanındayım.', ['Sağ ol', 'İkimiz de hızlandık biraz'], 'Suçu bana bırakıp çekilmedi.', 'yazdi2', 'bakar']
      ] },
      yazdi2: { m: ['Ne yapsam ki şimdi'], hal: 'bakar', s: [
        ['cozum', 'Suçlamayı çıkarıp istediğini yazsan? “Resimleri ben çizdim, adımın da olmasını isterim” gibi.', ['Bunu yazabilirim', 'Hem daha kısa hem daha doğru'], 'Ne yapsam diye ben sormuştum. Önerisi tam zamanında geldi.', 'onarim', 'rahat'],
        ['sus', BEKLE, ['~Yirmi dakika sonra', 'Kendim yazdım: “Sert söyledim. Resimleri ben çizdim, adım yok diye kızdım.”', 'Selin “Haklısın, yarın ekletelim” dedi'], 'Biraz zaman kalınca kendi cümlemi buldum.', 'onarim', 'rahat'],
        ['degistir', 'Grubu kapat biraz. Bana yeni çizdiğin gemiyi anlatsana.', ['Üç direkli yaptım', 'Tamam, biraz uzak durayım ekrandan'], 'Konunun değişmesi bu sefer iyi geldi. Kafamı çevirmem gerekiyormuş.', 'mola', 'rahat']
      ] },
      o2: { m: ['En çok neye kızdım biliyor musun?', 'Panonun önünde fotoğraf çekildiler. Ben de oradaydım'], hal: 'dalgin', s: [
        ['dinle', 'Sen de oradaydın ve kimse seni çağırmadı.', ['Evet', 'Görünmez gibiydim', 'Kızdığım kadar kırıldım da galiba'], 'Söylediğimi benden duymuş gibi geri söyledi. Öfkenin altında başka bir şey daha varmış.', 'o3', 'uzgun'],
        ['ani', 'Bana da olmuştu. Gösteride herkesin adını okuyup benimkini atlamışlardı.', ['Cidden mi?', 'Demek bir tek ben değilim'], 'Kısa anlattı. Anladığına inandım.', 'o3', 'bakar'],
        ['taraf', 'Selin zaten hep öyle.', ['Hep öyle değil aslında', 'Geçen hafta bana boyalarını vermişti'], 'Selin’i kötülemek istemiyordum. Adımı istiyordum.', 'o3']
      ] },
      o3: { m: ['Hâlâ kızgınım', 'Ama gruba yazmadım'], hal: 'bakar', s: [
        ['cozum', 'Yarın öğretmene beraber gidelim mi? Sen anlatırsın, ben yanında dururum.', ['Olur', 'Yanımda dur, yeter'], 'Benim yerime konuşmayı değil, yanımda durmayı önerdi.', 'yarin', 'rahat'],
        ['sor', 'Şu an sana ne iyi gelir?', ['Biraz çizmek galiba', 'Sonra düşünürüm ne diyeceğimi'], 'Cevabı benim bulmam için yer bıraktı.', 'mola', 'rahat'],
        ['yan', 'Ne yaparsan yap, ben o resimleri senin çizdiğini biliyorum.', ['Bunu duymak iyi geldi', 'Yarın kendim söylerim'], 'Bir kişinin bile bilmesi içimdeki sesi kıstı.', 'yarin', 'rahat']
      ] },
      onarim: { m: ['~Ertesi gün', 'Karta adımı da eklediler', 'Kerem’le konuştuk. Ben sert yazdığım için özür diledim, o da baştan sormadığı için'], hal: 'gulumser', son: ['Hem söz hem kart düzeldi', 'Öfke Baran’a haksız bir şeyi gösterdi, ilk cümlesi ise biraz sert çıktı. İkisi de konuşulabildi.', ['Öfke', 'Pişmanlık', 'Rahatlama']] },
      yarin: { m: ['~Ertesi gün', 'Öğretmen kartı aceleyle yazmış, beni atladığını fark etmemiş', 'Şimdi adım en üstte. Gelip görsene'], hal: 'gulumser', son: ['Adı yerini buldu', 'Baran’ın öfkesinin bir nedeni vardı. Dinlenince ne istediğini daha kolay söyleyebildi.', ['Öfke', 'Rahatlama', 'Gurur']] },
      mola: { m: ['~Bir saat sonra', 'Çizerken kafam açıldı biraz', 'Yarın adımı isteyeceğim. Kavga etmeden'], hal: 'rahat', son: ['Öfkeye bir mola', 'Öfke bütünüyle gitmedi, ama Baran direksiyona yeniden geçti. Yarın ne isteyeceğini biliyor.', ['Öfke', 'Hayal kırıklığı', 'Umut']] }
    }
  },
  {
    id: 'elif', ad: 'Elif', iyelik: 'Elif’in', ilk: '“Yarın okula gelmiyorum.”', saat: 'Pazartesi, 18.30', ten: '#e6b690', sac: '#3a2a3f', ust: '#8f6aa8', oda: '#eab9a6',
    giris: 'Elif bugünkü törenin sunucusuydu. Tören bitti, mikrofon açık kaldı.',
    ag: {
      b: { m: ['Yarın okula gelmiyorum', 'Bir daha da gelmem'], hal: 'utanmis', s: [
        ['sor', 'Törende bir şey mi oldu?', ['Mikrofon açık kalmış', '“Of, tost kokuyor, karnım zil çalıyor” dedim', 'Bütün okul duydu'], 'Uzun uzun anlatmadan anladı bir şey olduğunu.', 'e1'],
        ['saka', 'Afiyet olsun! Yanına ayran da isteseydin.', ['Sen de mi…', 'Mikrofon açıkmış, tost dediğimi bütün okul duydu. Zaten herkes güldü'], 'Komik bir şey, biliyorum. Ama daha çok yeniydi, gülmeye hazır değildim.', 'e1'],
        ['kucult', 'Kimse fark etmemiştir bile.', ['Mikrofon açıktı, tost kokuyor dedim', 'Arkadan biri “Bana da söyle!” diye bağırdı'], 'Rahatlatmak istedi. Ama ben o kahkahayı duymuştum.', 'e1']
      ] },
      e1: { m: ['Yüzüm hâlâ yanıyor', 'Şimdi herkes bunu konuşuyordur'], hal: 'utanmis', s: [
        ['adlandir', 'Çok utandın galiba. Herkesin önünde olunca daha zor gelir.', ['Evet', 'Yer yarılsa da içine girsem dedim'], 'Adını koyunca o koca şey biraz küçüldü.', 'e2', 'bakar'],
        ['ani', 'Ben de öğretmene yanlışlıkla “anne” demiştim. Bütün gün sıranın altına bakmıştım.', ['Ciddi misin?', 'Bunu bana hiç anlatmadın'], 'Kendi utandığı anı bana emanet etti. Yalnız değilmişim.', 'e2g', 'gulumser'],
        ['cozum', 'Yarın mikrofonu alıp bir açıklama yap.', ['Asla', 'Bir daha mikrofon görmek istemiyorum'], 'Bir adım attırmak istedi. O adım bana çok büyük geldi.', 'e2'],
        ['sus', BEKLE, ['~Birkaç dakika sonra', 'Orada mısın?', 'Yoksa sen de mi güldün?'], 'Cevap gelmeyince sessizliği kendim doldurdum. En kötüsünü düşündüm.', 'e1s']
      ] },
      e1s: { m: [], hal: 'utanmis', s: [
        ['yan', 'Buradayım. Ne yazacağımı bilemedim, seni düşünüyordum.', ['Tamam', 'İyi ki söyledin'], 'Sessizliğin ne olduğunu öğrenince içim rahatladı.', 'e2', 'bakar'],
        ['dinle', 'Yazdığını okuyunca ben de güldüm. Söze güldüm, sana değil. Kırıldıysan anlat.', ['Of', 'Doğruyu söylediğin için sağ ol'], 'Önce canım sıkıldı. Sonra ona güvenebileceğimi düşündüm.', 'e2g', 'rahat'],
        ['degistir', 'Yarın beden dersi var mı?', ['Var', 'Ama sorduğuma cevap vermedin'], 'Demek gülmüş, dedim içimden. Belki de öyle değildi.', 'e2', 'dalgin']
      ] },
      e2: { m: ['Yarın kapıdan girince herkes bana bakacak'], hal: 'bakar', s: [
        ['yan', 'Kapıda buluşalım, içeri beraber girelim.', ['Olur mu?', 'Sekizi yirmi geçe gelirim'], 'Yürünecek yol aynı yol. İki kişi olunca kısaldı.', 'kapi', 'rahat'],
        ['sor', 'En çok kimin bakması canını sıkar?', ['Bizim sıra', 'Bir de koro. Aslında üç dört kişi, bütün okul değil'], 'Sayınca kalabalık küçüldü.', 'e3'],
        ['kucult', 'Yarına herkes unutur.', ['Ya unutmazlarsa?'], 'Belki unuturlar. Benim korkum unutmamalarıydı.', 'e3']
      ] },
      e2g: { m: ['Tamam, biraz güldüm şu an', 'Ama yarın o kapıdan girmek hâlâ zor'], hal: 'gulumser', s: [
        ['saka', 'Parola belirleyelim. Biri bir şey derse “Kaşarlı olsun” de.', ['Kaşarlı olsun!', 'Tamam, bu iyiydi'], 'Artık gülebiliyordum. Bu şaka bana değil, benimle birlikte yapıldı.', 'tost'],
        ['yan', 'Kapıda buluşalım, içeri beraber girelim.', ['Olur mu?', 'Sekizi yirmi geçe gelirim'], 'Yürünecek yol aynı yol. İki kişi olunca kısaldı.', 'kapi', 'rahat'],
        ['degistir', 'Boş ver yarını. Korodaki yeni parça nasıl gidiyor?', ['Fena değil', 'Ama aklım yarında, önce onu bir çözeyim'], 'Biraz nefes aldım. Sonra yarın yeniden aklıma geldi.', 'e3', 'bakar']
      ] },
      e3: { m: ['Biri laf atarsa ne derim, bilmiyorum'], hal: 'bakar', s: [
        ['cozum', 'Kısa bir söz hazırlayalım mı? “Evet, acıkmıştım” gibi.', ['“Evet, acıkmıştım.” Bunu söyleyebilirim', 'Üstelik doğru'], 'Cebimde bir cümle olunca yarın o kadar da büyük görünmedi.', 'tost', 'rahat'],
        ['dinle', 'Bir şey demek zorunda değilsin. Sana nasıl kolay gelirse.', ['Bunu hiç düşünmemiştim', 'Duyup geçerim belki'], 'Bana bir görev daha vermedi. Omuzlarım gevşedi.', 'kapi', 'rahat'],
        ['ani', 'Ben olsam ben de çekinirdim. Kapıda seni beklerim ama.', ['Sen de çekinirdin yani', 'Tamam, o zaman tuhaf olan ben değilim'], 'Cesur ol demedi. Çekinerek de gidilebileceğini anladım.', 'kapi', 'rahat']
      ] },
      kapi: { m: ['~Ertesi gün, ilk teneffüs', 'İki kişi baktı, biri “tost” dedi', 'Sen yanımda yürüyordun ya, duyup geçtim'], hal: 'gulumser', son: ['Kapıdan birlikte geçtiniz', 'Bakanlar oldu, utanç da bir anda bitmedi. Ama Elif o kapıyı düşündüğü gibi tek başına geçmedi.', ['Utanç', 'Rahatlama', 'Minnettarlık']] },
      tost: { m: ['~Ertesi gün, ikinci teneffüs', 'Biri tost şakası yaptı', 'Hazırladığımız sözü söyledim, o da güldü. Sonra kantine beraber gittik'], hal: 'gulumser', son: ['Söz cepte hazırdı', 'Utandıran şey aynı kaldı, Elif’in ona bakışı biraz değişti. Şaka, o hazır olunca yük olmaktan çıktı.', ['Utanç', 'Rahatlama', 'Sevinç']] }
    }
  },
  {
    id: 'mirac', ad: 'Miraç', iyelik: 'Miraç’ın', ilk: '“Bir şey soracağım.”', saat: 'Çarşamba, 21.10', ten: '#c08a62', sac: '#1f1b1d', ust: '#4a6a9c', oda: '#b9b6d6',
    giris: 'Miraç bir süredir sınıfta az konuşuyor. Bu akşam ilk o yazdı.',
    ag: {
      b: { m: ['Bir şey soracağım', 'Beni oyun grubundan sen mi çıkardın?'], hal: 'uzgun', s: [
        ['dinle', 'Ben çıkarmadım, çıkarıldığını da bilmiyordum. Ne oldu?', ['Yine çıkarmışlar', 'Bu üçüncü'], 'Önce soruma cevap verdi, sonra beni dinledi.', 'm1'],
        ['cozum', 'Hemen geri ekleyeyim seni!', ['Ekleme', 'Geçen sefer ekleyince “Bu niye burada?” yazdılar'], 'İyi niyetliydi. Ama mesele gruba girmek değildi.', 'm1'],
        ['kucult', 'Yanlışlıkla olmuştur.', ['Üç kere yanlışlıkla olmaz', 'Boş ver'], 'Öyle olmasını ben de isterdim. Anlatmaktan vazgeçecektim az kalsın.', 'm1', 'dalgin']
      ] },
      m1: { m: ['Haftalardır böyle', 'Yemekte yanlarına oturunca kalkıyorlar. Takım seçerken adımı atlıyorlar'], hal: 'uzgun', s: [
        ['adlandir', 'Haftalardır mı? Çok yalnız kalmış olmalısın. Fark etmemişim.', ['Kimseye söylemedim', 'Sabahları okula gelmek zor oluyor'], 'Birinin bunu görmesi, uzun zamandır ilk defa oldu.', 'm2', 'bakar'],
        ['sor', 'Bunu bilen başka biri var mı?', ['Yok', 'Evde soruyorlar, “İyiyim” diyorum'], 'Sorunca fark ettim, kimseye söylememişim.', 'm2'],
        ['yan', 'Yarın bizim masaya gel.', ['Gelirim', 'Ama onlar yine aynısını yapacak'], 'Masaya çağrılmak çok iyi geldi. Yine de dert masadan büyüktü.', 'm2', 'bakar'],
        ['taraf', 'Biz de onları her yerden çıkaralım, görsünler!', ['İstemiyorum', 'Sonra daha kötü olur'], 'Benim için kızdı. Ama ben daha çok tedirgin oldum.', 'm2', 'dalgin']
      ] },
      m2: { m: ['Kimseye söyleme ama, tamam mı?', 'Büyüsün istemiyorum'], hal: 'dalgin', s: [
        ['yetiskin', 'Bu iş ikimize büyük geliyor. Güvendiğin bir yetişkine beraber söyleyelim mi?', ['Bilmiyorum', 'Çekiniyorum'], 'Hemen “evet” diyemedim. Ama “beraber” dedi, onu duydum.', 'm3'],
        ['dinle', 'Ortalığa yaymam. Ama haftalardır sürüyor, ikimiz tek başımıza çözemeyiz bence.', ['Ben de yoruldum aslında', 'Peki kime söylenir ki bu?'], 'Tutamayacağı bir söz vermedi. Açık konuşması güven verdi.', 'm4', 'bakar'],
        ['yan', 'Söz, kimseye söylemem.', ['Sağ ol', '~Üç gün sonra', 'Bugün çantamı sıramdan alıp koridora koymuşlar', 'Yarın gelmek istemiyorum'], 'Sırrımı tuttu, ona kızmadım. Ama sır tutulunca her şey aynı kaldı.', 'm2s', 'uzgun'],
        ['yetiskin', 'Yarın gidip öğretmene ben söylüyorum.', ['Bana sormadan mı?', 'Dur, lütfen'], 'Beni korumak istedi, haklı bir yanı da vardı. Ama önce bana sorsun isterdim.', 'm3', 'kizgin']
      ] },
      m2s: { m: [], hal: 'uzgun', s: [
        ['yetiskin', 'Sana söz verdim, biliyorum. Ama bu sır seni korumuyor artık. Bir yetişkine beraber söyleyelim.', ['Haklısın galiba', 'Peki kime?'], 'Sözünden neden döndüğünü bana açıkça söyledi. Arkamdan yapmadı.', 'm4', 'bakar'],
        ['adlandir', 'Çok yorulmuşsundur. Bunu tek başına taşımanı istemiyorum.', ['Ben de istemiyorum artık', 'Kime söylenir ki bu?'], 'Yorulduğumu ben söylemeden gördü.', 'm4', 'bakar'],
        ['cozum', 'Yarın onlarla ben konuşurum.', ['Sonra seni de dışarıda bırakırlar', 'İkimiz yetmeyiz buna. Bir büyüğe mi söylesek?'], 'Benim için öne atılmasına sevindim. Onun da başı ağrısın istemedim.', 'm4', 'bakar']
      ] },
      m3: { m: ['Bir de ispiyoncu derlerse?'], hal: 'dalgin', s: [
        ['dinle', 'Kimsenin başı belaya girsin diye değil, sana yardım edilsin diye söylüyoruz.', ['Böyle deyince farklı geldi', 'Peki kime söyleyelim?'], 'İspiyonlamakla yardım istemek aynı şey değilmiş.', 'm4', 'bakar'],
        ['sor', 'Nasıl olursa sana daha kolay gelir?', ['Konuşması zor. Yazsam, sen de yanımda olsan', 'Peki kime?'], 'Nasıl söyleneceğini bana bıraktı. İş yeniden benim oldu.', 'm4', 'bakar'],
        ['yan', 'Acele ettirdiysem kusura bakma. Zamanını sen seç, ama çok da uzatmayalım.', ['Yarın olabilir', 'Kime gitsek peki?'], 'Beni bekledi, ama unutmayacağını da söyledi.', 'm4', 'bakar']
      ] },
      m4: { m: [], hal: 'bakar', s: [
        ['yetiskin', 'Rehber öğretmenimize? İlk cümleyi şimdi beraber hazırlarız.', ['“Haftalardır dışarıda bırakılıyorum.”', 'Kâğıda yazdım bunu'], 'En zoru ilk cümleydi. O artık cebimde.', 'okul', 'rahat'],
        ['yetiskin', 'Evde en kolay kiminle konuşursun?', ['Dedemle', 'Yan odada şu an. Gidiyorum, sen çevrimiçi kal'], 'Kapıyı çalarken telefonun öbür ucunda biri vardı.', 'ev', 'rahat'],
        ['yetiskin', 'Sınıf öğretmenimize? Teneffüste beraber gideriz.', ['Beraber olursa giderim'], 'Anlatmak yine zor olacaktı. Ama kapıya kadar yalnız yürümeyecektim.', 'okul', 'rahat']
      ] },
      okul: { m: ['~Ertesi gün, öğle arası', 'Kapıda beklemen iyi geldi', 'Sözümü kesmeden dinledi. “Söylediğin iyi oldu, bununla ben ilgileneceğim” dedi'], hal: 'rahat', son: ['Yük artık yalnız sizin değil', 'Dışlanma bir günde bitmeyebilir. Ama haftalardır süren bir şeyle ilgilenmek yetişkinlerin işidir ve yardım istemek ispiyonculuk değildir. Sana düşen, arkadaşı olmaya devam etmek.', ['Yalnızlık', 'Rahatlama', 'Umut']] },
      ev: { m: ['~Bir saat sonra', 'Dedem hiç sözümü kesmedi, sonra annemi çağırdı', 'Yarın benimle okula gelecekler. Öğretmenle konuşacağız'], hal: 'rahat', son: ['Yük artık yalnız sizin değil', 'Dışlanma bir günde bitmeyebilir. Ama haftalardır süren bir şeyle ilgilenmek yetişkinlerin işidir ve yardım istemek ispiyonculuk değildir. Sana düşen, arkadaşı olmaya devam etmek.', ['Yalnızlık', 'Rahatlama', 'Minnettarlık']] }
    },
    ek: 'Sen ya da bir arkadaşın benzer bir şey yaşıyorsa beklemeden güvendiğin bir yetişkinle konuşabilirsin: evden biri, öğretmenin ya da okulun rehber öğretmeni.'
  }
];

/* ---------- Çizim: insan ---------- */
var HAL = {
  bakar: { egim: 0, goz: 'inik', kas: 'duz', agiz: 'duz', el: 'telefon', soz: 'telefonuna bakıyor' },
  uzgun: { egim: -7, goz: 'inik', kas: 'dertli', agiz: 'asagi', el: 'telefon', soz: 'başı öne eğik, telefonuna bakıyor' },
  kizgin: { egim: 0, goz: 'acik', kas: 'catik', agiz: 'sikik', el: 'telefon', omuz: -5, soz: 'kaşları çatık, telefonu sıkı sıkı tutuyor' },
  utanmis: { egim: 5, goz: 'inik', kas: 'dertli', agiz: 'kivrik', el: 'yanak', al: 1, soz: 'elleri yanaklarında, telefon pervazda duruyor' },
  dalgin: { egim: 6, kx: 8, goz: 'acik', kas: 'dertli', agiz: 'duz', el: 'cene', soz: 'eli çenesinde, pencereden dışarı bakıyor' },
  rahat: { egim: -3, goz: 'acik', kas: 'duz', agiz: 'hafif', el: 'telefon', soz: 'başını kaldırmış, omuzları gevşemiş' },
  gulumser: { egim: 4, goz: 'kisik', kas: 'yukari', agiz: 'gulus', el: 'telefon', al: 1, soz: 'telefonuna bakıp gülümsüyor' }
};
function koyu(renk, k) { return '#' + [1, 3, 5].map(function (i) { return Math.round(parseInt(renk.substr(i, 2), 16) * k).toString(16).padStart(2, '0'); }).join(''); }
var SAC = {
  defne: function (s) { return { arka: '<path d="M143 112Q138 70 180 68q42 2 37 44 0 26 9 42-16 12-28 4h-36q-12 8-28-4 9-16 9-42z" fill="' + s + '"/>', on: '<path d="M149 108q0-34 31-35 31 1 31 35-7-14-14-20-14 10-34 6-9 4-14 14z" fill="' + s + '"/><path d="M196 86l12-5" stroke="#f2c14e" stroke-width="5" stroke-linecap="round"/>' }; },
  baran: function (s) { var b = [[152, 94, 10], [156, 80, 12], [170, 71, 13], [188, 70, 13], [203, 79, 12], [208, 94, 10]].map(function (d) { return '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="' + d[2] + '"/>'; }).join(''); return { arka: '<g fill="' + s + '">' + b + '</g>', on: '<g fill="' + s + '"><circle cx="160" cy="87" r="8"/><circle cx="174" cy="82" r="9"/><circle cx="189" cy="82" r="9"/><circle cx="201" cy="88" r="8"/></g>' }; },
  elif: function (s) { return { arka: '<path d="M206 82q30-6 30 24 0 22-14 40-2-24-8-34-8-10-12-18z" fill="' + s + '"/><path d="M147 110q-3-41 33-42 36 1 33 42z" fill="' + s + '"/><circle cx="211" cy="87" r="5.5" fill="#f2a65a"/>', on: '<path d="M149 106q-1-33 31-34 32 1 31 34-4-14-10-18-20-1-34-10-4 12-18 28z" fill="' + s + '"/>' }; },
  mirac: function (s) { return { arka: '<path d="M148 106q-4-39 32-39t32 39z" fill="' + s + '"/>', on: '<path d="M149 102q1-30 31-30t31 30l-5-9-7 3-7-7-9 6-9-6-8 6-7-5z" fill="' + s + '"/>' }; }
};
function kisi(k, hal) {
  var h = HAL[hal] || HAL.bakar, kx = h.kx || 0, om = h.omuz || 0, sac = SAC[k.id](k.sac), kol = koyu(k.ust, .82), golge = koyu(k.ten, .86), c = koyu(k.sac, .75), x1 = 168 + kx, x2 = 192 + kx, g;
  var goz = {
    acik: [x1, x2].map(function (x) { return '<ellipse cx="' + x + '" cy="112" rx="3" ry="3.8" fill="#2a2024"/><circle cx="' + (x + 1) + '" cy="110.6" r="1" fill="#fff"/>'; }).join(''),
    inik: [x1, x2].map(function (x) { return '<path d="M' + (x - 5) + ' 111q5 5.5 10 0" fill="none" stroke="#2a2024" stroke-width="2.4" stroke-linecap="round"/>'; }).join(''),
    kisik: [x1, x2].map(function (x) { return '<path d="M' + (x - 5) + ' 113q5-6 10 0" fill="none" stroke="#2a2024" stroke-width="2.4" stroke-linecap="round"/>'; }).join('')
  }[h.goz];
  var kas = { duz: ['0-2 10 0', '0-2 10 0', 0, 0], dertli: ['5-1 10-4', '5 3 10 4', 1, -3], catik: ['5 1 10 5', '5-4 10-5', -3, 2], yukari: ['5-3 10 0', '5-3 10 0', -2, -2] }[h.kas];
  g = '<path d="M' + (x1 - 5) + ' ' + (102 + kas[2]) + 'q' + kas[0] + 'M' + (x2 - 5) + ' ' + (102 + kas[3]) + 'q' + kas[1] + '" fill="none" stroke="' + c + '" stroke-width="2.6" stroke-linecap="round"/>';
  var ag = 180 + kx, agiz = { duz: 'M' + (ag - 6) + ' 131h12', asagi: 'M' + (ag - 7) + ' 133q7-5 14 0', sikik: 'M' + (ag - 8) + ' 132l5-1.5 5 1.5 6-1.5', kivrik: 'M' + (ag - 7) + ' 131q3-3 6 0t7 0', hafif: 'M' + (ag - 7) + ' 130q7 5 14 0', gulus: 'M' + (ag - 9) + ' 128q9 10 18 0' }[h.agiz];
  var yuz = goz + g + '<path d="M' + (180 + kx * 1.3) + ' 116q3 5-1 6.5" fill="none" stroke="' + golge + '" stroke-width="2" stroke-linecap="round"/><path d="' + agiz + '" fill="none" stroke="#7a3230" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    (h.al ? '<g fill="#d8553f" opacity=".32"><ellipse cx="' + (160 + kx) + '" cy="122" rx="7" ry="4.5"/><ellipse cx="' + (200 + kx) + '" cy="122" rx="7" ry="4.5"/></g>' : '') +
    (k.id === 'elif' ? '<g fill="none" stroke="#5a3b2e" stroke-width="2"><circle cx="' + x1 + '" cy="112" r="8.5"/><circle cx="' + x2 + '" cy="112" r="8.5"/><path d="M' + (x1 + 8.5) + ' 111h' + (x2 - x1 - 17) + '"/></g>' : '');
  var bas = '<g transform="rotate(' + h.egim + ' 180 150)">' + sac.arka + '<circle cx="150" cy="114" r="6" fill="' + golge + '"/><circle cx="210" cy="114" r="6" fill="' + golge + '"/><path d="M150 104q0-32 30-32t30 32q0 26-12 36-9 7-18 7t-18-7q-12-10-12-36z" fill="' + k.ten + '"/>' + yuz + sac.on + '</g>';
  var govde = '<path d="M171 138h18v26q-9 10-18 0z" fill="' + golge + '"/><path d="M104 232q0-54 46-64l20-7q10 12 20 0l20 7q46 10 46 64z" fill="' + k.ust + '"/>' +
    (k.id === 'mirac' ? '<path d="M150 167q-6-14 18-16l3 10q9 10 18 0l3-10q24 2 18 16-30 22-60 0z" fill="' + kol + '"/><path d="M168 178v14M192 178v14" stroke="#e9e4da" stroke-width="2.4" stroke-linecap="round"/>' : k.id === 'baran' ? '<path d="M108 204h144M105 220h150" stroke="' + koyu(k.ust, .7) + '" stroke-width="7"/>' : '<path d="M168 162q12 16 24 0" fill="none" stroke="' + kol + '" stroke-width="4"/>');
  function kolu(d) { return '<path d="' + d + '" fill="none" stroke="' + kol + '" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function el(x, y, r) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="8.5" ry="11" transform="rotate(' + r + ' ' + x + ' ' + y + ')" fill="' + k.ten + '" stroke="' + golge + '" stroke-width="1.2"/>'; }
  var tel = '<rect x="163" y="176" width="34" height="50" rx="6" fill="#23262f"/><rect x="167" y="181" width="9" height="12" rx="3" fill="#3d424f"/>', kollar, ust = '';
  if (h.el === 'yanak') { kollar = ''; ust = kolu('M118 226Q112 178 143 152') + kolu('M242 226Q248 178 217 152') + el(151, 134, 16) + el(209, 134, -16) + '<g transform="translate(66 -5)">' + '<path d="M168 215h42l5 11h-52z" fill="#23262f"/>' + '</g>'; }
  else if (h.el === 'cene') { kollar = kolu('M118 226Q136 220 160 212') + tel.replace('y="176"', 'y="190"').replace('y="181"', 'y="195"') + el(162, 212, 20); ust = kolu('M242 228Q236 186 208 166') + el(200, 151, -38); }
  else kollar = kolu('M118 226Q134 220 156 210') + kolu('M242 226Q226 220 204 210') + tel + el(162, 208, 22) + el(198, 208, -22);
  return '<g transform="translate(0 ' + om + ')">' + govde + '</g>' + kollar + bas + ust;
}

/* ---------- Çizim: oda ---------- */
var ESYA = {
  defne: '<path d="M283 0v44" stroke="#7a5a34" stroke-width="2"/><path d="M254 118V74q0-28 29-28t29 28v44z" fill="#fff6dd" fill-opacity=".45" stroke="#8a6432" stroke-width="3"/><path d="M264 118V56M283 118V46M302 118V56M254 84h58" stroke="#8a6432" stroke-width="2"/><rect x="250" y="116" width="66" height="8" rx="3" fill="#8a6432"/><path d="M264 104h38" stroke="#6b4a24" stroke-width="3"/><path d="M254 90l-15 5v24l15-3z" fill="#e9c48c" stroke="#8a6432" stroke-width="2.5"/><path d="M58 184l5 30h26l5-30z" fill="#b8623f"/><path d="M76 184q-4-34-24-44 2 30 24 44zm0 0q0-40 14-58 8 34-14 58zm0 0q12-26 28-28-4 24-28 28z" fill="#4f7d4a"/>',
  baran: '<g stroke="#fff8e8" stroke-width="3"><path d="M44 34l52-5 4 46-52 5z" fill="#dfeef2"/><path d="M52 98l48 4-4 42-48-4z" fill="#f6e2b8"/></g><path d="M50 66q12-6 24-2t24-4l1 13-49 5z" fill="#3f7f95"/><path d="M59 62l26-3-5 8-16 1zM71 60l-2-20 13 15z" fill="#b5523b"/><path d="M50 137l14-22 9 12 9-16 14 29z" fill="#6d8f5b"/><circle cx="66" cy="110" r="5" fill="#e59a3c"/><path d="M270 176l4 38h34l4-38z" fill="#f3e3c8"/><path d="M280 178l-10-46M290 178V122M300 178l10-42" stroke="#8a6432" stroke-width="4" stroke-linecap="round"/><path d="M267 134l-2-13 9 9zM286 124q-1-10 4-15 5 5 4 15zM307 138l8-12 1 15z" fill="#2f5d78"/><path d="M272 192h38" stroke="#b5523b" stroke-width="5"/>',
  elif: '<rect x="44" y="30" width="58" height="76" rx="3" fill="#fff3e0"/><path d="M66 82V50l22-6v32" fill="none" stroke="#6d4a86" stroke-width="4"/><ellipse cx="60" cy="83" rx="7" ry="5" fill="#6d4a86"/><ellipse cx="82" cy="77" rx="7" ry="5" fill="#6d4a86"/><path d="M52 96h42" stroke="#d8a58c" stroke-width="3"/><path d="M256 68h62" stroke="#7a4a3a" stroke-width="7"/><path d="M262 64V34h10v30zM274 64V28h11v36zM290 64l8-31 10 3-7 28z" fill="#4f8a80"/><path d="M274 64V28h11v36z" fill="#d9713f"/><path d="M288 214v-44" stroke="#4a3550" stroke-width="5"/><path d="M270 172l8-26h20l8 26z" fill="#f7d98a"/><path d="M272 214h32" stroke="#4a3550" stroke-width="7" stroke-linecap="round"/>',
  mirac: '<circle cx="288" cy="66" r="36" fill="#2d3560"/><circle cx="288" cy="66" r="17" fill="#e0a35a"/><path d="M258 76q30 8 60-22" fill="none" stroke="#f4e2bd" stroke-width="4"/><g fill="#f4e2bd"><circle cx="268" cy="46" r="2"/><circle cx="306" cy="90" r="2"/><circle cx="300" cy="42" r="1.5"/></g><path d="M40 98h66" stroke="#6a5a8c" stroke-width="7"/><circle cx="62" cy="77" r="17" fill="#fbf7ee"/><path d="M62 68l8 6-3 10H57l-3-10zM62 68v-8M70 74l8-3M67 84l5 7M57 84l-5 7M54 74l-8-3" fill="#2b2a33" stroke="#2b2a33" stroke-width="1.8"/><path d="M86 94V76h16v18z" fill="#c4574a"/><path d="M270 214v-36q0-8 9-8h22q9 0 9 8v36z" fill="#3e4c7c"/><path d="M279 188h22M279 199h14" stroke="#aeb9de" stroke-width="3"/>'
};
function oda(k, hal, dar) {
  var x0 = dar ? 40 : 0, w = dar ? 280 : 360, p = dar ? 20 : 34, x3 = x0 + w, per = koyu(k.ust, .9);
  return '<svg viewBox="' + x0 + ' 0 ' + w + ' 226" preserveAspectRatio="xMidYMax slice" ' + (dar ? 'aria-hidden="true"' : 'role="img" aria-label="' + k.iyelik + ' penceresi. ' + k.ad + ', ' + HAL[hal].soz + '."') + '>' +
    '<rect x="' + x0 + '" width="' + w + '" height="226" fill="' + k.oda + '"/><ellipse cx="180" cy="110" rx="120" ry="104" fill="#fff4d2" opacity=".38"/>' + ESYA[k.id] + kisi(k, hal) +
    '<path d="M' + x0 + ' 0h' + p + 'q-4 90-' + Math.round(p * .55) + ' 226H' + x0 + 'zM' + x3 + ' 0h-' + p + 'q4 90 ' + Math.round(p * .55) + ' 226H' + x3 + 'z" fill="' + per + '"/><path d="M' + (x0 + p * .45) + ' 0q-2 90-' + Math.round(p * .2) + ' 226M' + (x3 - p * .45) + ' 0q2 90 ' + Math.round(p * .2) + ' 226" stroke="' + koyu(k.ust, .72) + '" stroke-width="2" fill="none"/></svg>';
}

/* ---------- Çizim: apartman ve kapak ---------- */
var CATI = '<svg viewBox="0 0 900 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="900" height="130" fill="#23304f"/><circle cx="590" cy="38" r="19" fill="#f6e3b0"/><circle cx="582" cy="33" r="17" fill="#23304f"/><g fill="#f6e3b0"><circle cx="310" cy="30" r="1.8"/><circle cx="352" cy="58" r="1.3"/><circle cx="420" cy="22" r="1.5"/><circle cx="520" cy="54" r="1.5"/><circle cx="90" cy="34" r="1.6"/><circle cx="790" cy="26" r="1.7"/><circle cx="200" cy="62" r="1.3"/><circle cx="700" cy="60" r="1.3"/></g><path d="M0 98h900v32H0z" fill="#5d382f"/><path d="M0 98h900v7H0z" fill="#8a5a4a"/><path d="M344 98V62h34v36z" fill="#7a4b3d"/><path d="M340 62h42v-7h-42z" fill="#5d382f"/><path d="M356 48q-8-10 2-18t0-16" stroke="#7f8bab" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/><path d="M462 98V40M448 48h28M452 58h20" stroke="#141c30" stroke-width="3"/><path d="M520 98q-10-22 10-24l1-9 7 5h6l7-5v12q8 10 3 21z" fill="#141c30"/><path d="M522 95q-15 2-12-15" stroke="#141c30" stroke-width="4.5" stroke-linecap="round" fill="none"/></svg>';
var SOKAK = '<svg viewBox="0 0 900 120" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><rect width="900" height="120" fill="#6e4336"/><path d="M0 14h900" stroke="#8a5a4a" stroke-width="5"/><path d="M412 100V44q0-18 38-18t38 18v56z" fill="#f3d89c"/><path d="M420 100V48q0-13 28-14v66zM452 100V34q28 1 28 14v52z" fill="#2f5d58"/><path d="M428 56h12v24h-12zM460 56h12v24h-12z" fill="#f3d89c"/><g fill="#3e2a26"><rect x="352" y="52" width="34" height="42" rx="3"/></g><g fill="#f3d89c"><circle cx="361" cy="61" r="2.5"/><circle cx="361" cy="71" r="2.5"/><circle cx="361" cy="81" r="2.5"/><path d="M368 59h12v4h-12zM368 69h12v4h-12zM368 79h12v4h-12z"/></g><path d="M0 98h900v22H0z" fill="#2c3247"/><path d="M0 98h900v5H0z" fill="#57607d"/><path d="M604 100V30q0-12 14-12h6" stroke="#1a2036" stroke-width="5" fill="none"/><path d="M616 14h22l5 11h-32z" fill="#1a2036"/><path d="M613 25h28l26 73h-80z" fill="#f6d98f" opacity=".22"/><path d="M536 98l5-30h30l5 30z" fill="#b8623f"/><path d="M556 70q-22-10-20-34 18 6 20 26 2-26 20-30 4 26-20 38z" fill="#5c8a5a"/><path d="M270 98q-12-26 12-28l2-10 7 6h7l7-6v13q10 12 4 25z" fill="#d98a4a"/><path d="M272 94q-16 2-14-14" stroke="#d98a4a" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M289 73h2M298 73h2" stroke="#2a1a14" stroke-width="2.5" stroke-linecap="round"/></svg>';
var KAPAK = '<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#23304f"/><circle cx="176" cy="26" r="11" fill="#f6e3b0"/><circle cx="171" cy="23" r="10" fill="#23304f"/><g fill="#f6e3b0"><circle cx="146" cy="18" r="1.2"/><circle cx="152" cy="44" r="1"/><circle cx="170" cy="58" r="1.2"/></g><path d="M134 180v-34h16v-14h20v14h18v34z" fill="#1a2540"/><g fill="#f3d89c"><rect x="140" y="154" width="4" height="5"/><rect x="176" y="154" width="4" height="5"/></g><path d="M0 0h134v180H0z" fill="#7d4f42"/><path d="M186 0h134v180H186z" fill="#8f6a4c"/><path d="M130 0h4v180h-4zM186 0h4v180h-4z" fill="#4d2f28"/>' +
  '<path d="M14 24h104v122H14z" fill="#f3e3c8"/><svg x="20" y="30" width="92" height="110" viewBox="94 34 172 192" preserveAspectRatio="xMidYMax slice"><rect x="60" width="260" height="226" fill="#e9c48c"/><ellipse cx="180" cy="110" rx="100" ry="96" fill="#fff4d2" opacity=".4"/>' + kisi(KISI[0], 'uzgun') + '</svg><path d="M8 144h116v9H8z" fill="#fff4de"/>' +
  '<path d="M202 24h104v122H202z" fill="#f3e3c8"/><svg x="208" y="30" width="92" height="110" viewBox="94 34 172 192" preserveAspectRatio="xMidYMax slice"><rect x="60" width="260" height="226" fill="#b9b6d6"/><ellipse cx="180" cy="110" rx="100" ry="96" fill="#fff4d2" opacity=".4"/>' + kisi(KISI[3], 'rahat') + '</svg><path d="M196 144h116v9H196z" fill="#fff4de"/>' +
  '<path d="M126 74h44q7 0 7 7v14q0 7-7 7h-33l-11 9z" fill="#fff"/><path d="M137 84h30M137 92h18" stroke="#8a9c94" stroke-width="3.5" stroke-linecap="round"/><path d="M194 112h-40q-7 0-7 7v13q0 7 7 7h29l11 8z" fill="#bfe6d3"/><path d="M168 134q-10-7-7-12 4-4 7 1 3-5 7-1 3 5-7 12z" fill="#1f6b52"/></svg>';

DO.atolye.ekle({
  id: 'yanindayim', ad: 'Yanındayım', oda: 'anla', ikon: 'message-circle-heart', sure: '5 dk', sira: 3, kapak: KAPAK,
  ozet: 'Bir arkadaşın yazıyor. Ne yazarsan konuşma oradan devam ediyor.',
  kur: function (kok, a) {
    var el = a.el, ikon = a.ikon, kayit = a.yukle({}) || {}, konusulan = Array.isArray(kayit.konusulan) ? kayit.konusulan : [], sonlar = kayit.sonlar && typeof kayit.sonlar === 'object' ? kayit.sonlar : {};
    var EK = ['', '1’i', '2’si', '3’ü', '4’ü'], HAZIR = ['Buradayım, acelem yok.', 'Anlatmak istersen dinlerim.', 'Bunu tek başına taşımanı istemem.', 'Dinlememi mi istersin, birlikte bir yol mu arayalım?'];
    var k = null, gecmis = [], dugum = 'b', sefer = 0, cumle = '', sahne, durum, gunluk, alt, kaydirma = kok.closest('#at-govde');

    function temizle() { sefer++; kok.replaceChildren(); }
    function basaKaydir() { if (kaydirma) kaydirma.scrollTop = 0; }
    function odakla(d) { d.focus({ preventScroll: true }); }
    function html(sinif, icerik) { var d = el('div', { class: sinif }); d.innerHTML = icerik; return d; }

    // Bu arkadaşla görülen sonuç sayısı: başka yanıtlarla yeniden denemeye çağırır
    function gorulen(x) {
      var hepsi = Object.keys(x.ag).filter(function (n) { return x.ag[n].son; }), n = (Array.isArray(sonlar[x.id]) ? sonlar[x.id] : []).filter(function (d) { return hepsi.indexOf(d) >= 0; }).length;
      return !n ? 'Daha önce konuştunuz' : n >= hepsi.length ? 'Bütün sonuçlarını gördün' : hepsi.length + ' sonuçtan ' + EK[n] + 'ni gördün';
    }
    /* ----- Apartman: arkadaş seçimi ----- */
    function apartman(odak) {
      temizle(); k = null;
      var pencereler = el('div', { class: 'yy-pencereler' }, KISI.map(function (x) {
        var d = el('button', { type: 'button', class: 'yy-pencere', 'data-kisi': x.id, onclick: function () { basla(x); } });
        d.innerHTML = '<span class="yy-cam">' + oda(x, x.ag.b.hal, true) + '</span>';
        d.append(el('span', { class: 'yy-pervaz' }, [el('strong', {}, x.ad), el('span', {}, x.ilk), konusulan.indexOf(x.id) >= 0 ? el('small', {}, gorulen(x)) : null]));
        return d;
      }));
      kok.append(el('p', { class: 'giris' }, 'Karşı apartmanda dört pencere ışıklı, dördünden de mesaj gelmiş. Birini seç ve yaz. Tek bir doğru yanıt yok; konuşma senin yazdığına göre başka yere gidiyor.'),
        konusulan.length ? el('p', { class: 'kucuk soluk yy-ilerleme' }, konusulan.length >= KISI.length ? 'Dört pencerenin dördüyle de konuştun. Aynı arkadaşa başka yanıtlar yazarsan konuşma başka yerde biter.' : 'Dört pencereden ' + EK[konusulan.length] + 'yle konuştun.') : null,
        el('div', { class: 'yy-bina', role: 'group', 'aria-label': 'Karşı apartman: arkadaşını seç' }, [html('yy-cati', CATI), pencereler, html('yy-sokak', SOKAK)]));
      basaKaydir(); if (odak) odakla(pencereler.firstChild);
    }

    /* ----- Konuşma ----- */
    function basla(x) { k = x; gecmis = []; cumle = ''; konusmaKur(); dugumeGec('b'); }
    function konusmaKur() {
      temizle();
      sahne = el('div', { class: 'yy-sahne' }); durum = el('span', { class: 'yy-durum', 'aria-hidden': 'true' }); gunluk = el('div', { class: 'yy-gunluk', role: 'log', 'aria-label': k.ad + ' ile konuşma', tabindex: '-1' }); alt = el('div', { class: 'yy-alt' });
      gunluk.append(el('p', { class: 'yy-saat' }, k.saat));
      kok.append(el('div', { class: 'yy-konusma' }, [el('div', { class: 'yy-sol' }, [sahne, el('p', { class: 'yy-isim' }, [el('strong', {}, k.ad), durum, el('span', { class: 'yy-tanit' }, k.giris)])]), el('div', { class: 'yy-sag' }, [el('p', { class: 'yy-giris' }, k.giris), gunluk, alt])]));
      durus(k.ag.b.hal); basaKaydir(); odakla(gunluk);
    }
    function durus(h) { if (sahne.dataset.hal === h) return; sahne.dataset.hal = h; sahne.innerHTML = oda(k, h); durum.textContent = HAL[h].soz.charAt(0).toLocaleUpperCase('tr') + HAL[h].soz.slice(1) + '.'; }
    function asagi() { if (kaydirma) kaydirma.scrollTo({ top: kaydirma.scrollHeight, behavior: a.sakin ? 'auto' : 'smooth' }); }
    // Seçenekler gelince son konuşulanları görünür tutar: önce arkadaşın son sözleri, altında seçenekler
    function sonaBak() {
      if (!kaydirma) return; var benden = gunluk.querySelectorAll('.ben, .yy-saat'), ilk = benden[benden.length - 1] || gunluk, dar = matchMedia('(max-width:700px)').matches;
      var y = ilk.getBoundingClientRect().top - kaydirma.getBoundingClientRect().top + kaydirma.scrollTop - (dar ? kok.querySelector('.yy-sol').offsetHeight : 0) - 14;
      kaydirma.scrollTo({ top: Math.min(y, kaydirma.scrollHeight), behavior: a.sakin ? 'auto' : 'smooth' });
    }
    function satir(m) {
      gunluk.append(m.charAt(0) === '~' ? el('p', { class: 'yy-saat' }, m.slice(1)) : el('p', { class: 'yy-balon o' }, [el('span', { class: 'gizli-metin' }, k.ad + ': '), m]));
    }
    function benim(s) { gunluk.append(s[0] === 'sus' ? el('p', { class: 'yy-saat' }, 'Yazmadan bekledin') : el('p', { class: 'yy-balon ben' }, [el('span', { class: 'gizli-metin' }, 'Sen: '), s[1]])); }
    // Mesajları sırayla, "yazıyor" balonuyla gösterir
    function oynat(ms, bitince) {
      var benimSefer = ++sefer, i = 0; alt.replaceChildren();
      (function sirada() {
        if (benimSefer !== sefer) return; if (i >= ms.length) { bitince(); return; }
        var m = ms[i++], ara = m.charAt(0) === '~', yaz = null, sure = a.sakin ? 350 : ara ? 700 : Math.min(1500, 520 + m.length * 13);
        if (!ara) { yaz = el('p', { class: 'yy-balon o yy-yaziyor', 'aria-hidden': 'true' }, a.sakin ? 'yazıyor' : [el('i'), el('i'), el('i')]); gunluk.append(yaz); asagi(); }
        a.sonra(function () { if (yaz) yaz.remove(); if (benimSefer !== sefer) return; satir(m); asagi(); a.sonra(sirada, a.sakin ? 100 : 260); }, sure);
      })();
    }
    function dugumeGec(ad) { dugum = ad; var d = k.ag[ad]; if (d.m.length) durus(d.hal); oynat(d.m, function () { if (d.son) sonGoster(); else secenekler(d); }); }
    function karistir(d) { d = d.slice(); for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; } return d; }
    function secenekler(d) {
      var bas = el('h3', { class: 'yy-soru', tabindex: '-1' }, 'Ne yazarsın?');
      alt.replaceChildren(bas, gecmis.length ? null : el('p', { class: 'kucuk soluk' }, 'Taslaklardan birini seç, mesajın gider. Yanlış yanıt yok; sonra geri dönüp başkasını deneyebilirsin.'), el('div', { class: 'yy-secenekler', role: 'group', 'aria-label': 'Mesaj taslakları' }, karistir(d.s).map(function (s) {
        return el('button', { type: 'button', class: 'yy-taslak' + (s[0] === 'sus' ? ' sus' : ''), 'data-tur': s[0], onclick: function () { sec(s); } }, [el('span', {}, s[1]), s[0] === 'sus' ? a.ikon('hourglass') : a.ikon('send')]);
      })));
      if (gecmis.length) alt.append(el('button', { type: 'button', class: 'dugme sade yy-geri', onclick: function () { geriDon(gecmis.length - 1); } }, [a.ikon('undo-2'), 'Son yanıtımı değiştir']));
      odakla(bas); sonaBak();
    }
    function sec(s) {
      gecmis.push({ dugum: dugum, s: s }); benim(s); odakla(gunluk); if (s[5]) durus(s[5]); else if (s[0] !== 'sus') durus(k.ag[dugum].hal);
      oynat(s[2], function () { dugumeGec(s[4]); });
    }
    // Konuşmayı i. yanıtın hemen öncesine sarar
    function geriDon(i) {
      var yer = gecmis[i].dugum, eski = gecmis.slice(0, i); gecmis = eski; konusmaKur();
      k.ag.b.m.forEach(satir); eski.forEach(function (g) { benim(g.s); g.s[2].forEach(satir); k.ag[g.s[4]].m.forEach(satir); });
      dugum = yer; durus(i ? (eski[i - 1].s[5] && !k.ag[yer].m.length ? eski[i - 1].s[5] : k.ag[yer].hal) : k.ag.b.hal); secenekler(k.ag[yer]);
    }
    function sonGoster() {
      var gs = Array.isArray(sonlar[k.id]) ? sonlar[k.id] : (sonlar[k.id] = []);
      if (konusulan.indexOf(k.id) < 0 || gs.indexOf(dugum) < 0) { if (konusulan.indexOf(k.id) < 0) konusulan.push(k.id); if (gs.indexOf(dugum) < 0) gs.push(dugum); a.kaydet({ konusulan: konusulan, sonlar: sonlar }); }
      var s = k.ag[dugum].son, bas = el('h3', { tabindex: '-1' }, s[0]);
      alt.replaceChildren(el('div', { class: 'yy-son' }, [bas, el('p', {}, s[1]), k.ek ? el('p', { class: 'not' }, k.ek) : null, el('div', { class: 'at-dugmeler' }, el('button', { type: 'button', class: 'dugme', 'data-is': 'obur', onclick: oburPencere }, [a.ikon('app-window'), 'Konuşmaya ' + k.iyelik + ' penceresinden bak']))]));
      odakla(bas); sonaBak();
    }

    /* ----- Öbür pencere: arkadaşın içinden geçenler ----- */
    function oburPencere() {
      var hal = k.ag[dugum].hal, son = k.ag[dugum].son; temizle();
      var bas = el('h3', { tabindex: '-1' }, k.iyelik + ' penceresinden');
      var alan = el('textarea', { class: 'alan', id: 'yy-cumle', maxlength: '300', rows: '3' }); alan.value = cumle; alan.addEventListener('input', function () { cumle = alan.value; });
      var hazir = el('div', { class: 'yy-hazir', role: 'group', 'aria-label': 'Hazır cümleler' }, HAZIR.map(function (c) {
        return el('button', { type: 'button', onclick: function () { alan.value = ((alan.value.trim() ? alan.value.replace(/\s+$/, '') + ' ' : '') + c).slice(0, 300); alan.dispatchEvent(new Event('input', { bubbles: true })); odakla(alan); } }, [a.ikon('plus'), c]);
      }));
      var turler = []; gecmis.forEach(function (g) { if (turler.indexOf(g.s[0]) < 0) turler.push(g.s[0]); });
      kok.append(
        el('div', { class: 'yy-ust' }, [html('yy-sahne', oda(k, hal)), el('div', {}, [bas, el('p', {}, 'Mesajda yalnızca sözler görünür. ' + k.ad + ' bu sırada içinden şunları geçirdi. Başka biri aynı sözleri başka türlü duyabilirdi.')])]),
        el('ol', { class: 'yy-izler' }, gecmis.map(function (g, i) {
          var t = TUR[g.s[0]];
          return el('li', {}, [el('div', { class: 'yy-iz-sen' }, [el('span', { class: 'yy-tur' }, [ikon(t.ikon), t.ad]), g.s[0] === 'sus' ? null : el('p', {}, '“' + g.s[1].replace(/“/g, '‘').replace(/”/g, '’') + '”')]),
            el('p', { class: 'yy-ic' }, [el('span', { class: 'gizli-metin' }, k.ad + ' içinden: '), g.s[3]]),
            el('button', { type: 'button', class: 'dugme sade', onclick: function () { geriDon(i); } }, [a.ikon('undo-2'), 'Buradan başka bir yanıt dene'])]);
        })),
        el('details', { class: 'yy-haller' }, [el('summary', {}, 'Bu konuşmada kullandığın yanıt türleri'), el('dl', {}, turler.reduce(function (d, t) { d.push(el('dt', {}, [ikon(TUR[t].ikon), TUR[t].ad]), el('dd', {}, TUR[t].soz)); return d; }, []))]),
        el('div', { class: 'yy-kendi' }, [el('label', { for: 'yy-cumle' }, k.ad + '’' + { defne: 'ye', baran: 'a', elif: 'e', mirac: 'a' }[k.id] + ' kendi cümlenle ne yazardın?'), el('p', { class: 'kucuk soluk' }, 'İstersen boş bırak ya da aşağıdaki cümlelerden birini ekleyip kendine göre değiştir. Yazdığın, yalnızca sen istersen defterine not olarak eklenir.'), alan, hazir]),
        el('div', { class: 'at-dugmeler' }, [el('button', { type: 'button', class: 'dugme', 'data-is': 'bitir', onclick: function () { bitir(son); } }, 'Konuşmayı bitir'), el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { apartman(true); } }, 'Başka bir pencereye geç')]));
      a.guvenli(alan); basaKaydir(); odakla(bas);
    }
    function bitir(son) {
      var c = cumle.trim(), ad = [], kalan = KISI.length - konusulan.length;
      gecmis.forEach(function (g) { var t = TUR[g.s[0]].ad.toLocaleLowerCase('tr'); if (ad.indexOf(t) < 0) ad.push(t); });
      var ozet = ad.length ? 'Bu konuşmada ' + (ad.length > 1 ? ad.slice(0, -1).join(', ') + ' ve ' : '') + ad[ad.length - 1] + '. ' : '';
      a.bitir({ baslik: son[0], metin: ozet + 'Yanında durmak her zaman aynı görünmüyor: bazen soru, bazen sessizlik, bazen bir öneri. Emin olamadığında “Dinlememi mi istersin, birlikte bir yol mu arayalım?” diye sorabilirsin.' + (kalan > 0 ? ' Karşı apartmanda konuşmadığın ' + (kalan > 1 ? kalan + ' pencere' : 'bir pencere') + ' daha var.' : ''), duygular: son[2],
        not: 'Yanındayım, ' + k.ad + ' ile konuşma: ' + (c ? '“' + c + '”' : 'Dinlememi mi istersin, birlikte bir yol mu arayalım?') });
    }
    apartman(false);
  }
});
