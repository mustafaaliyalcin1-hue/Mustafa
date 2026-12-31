// BEN DİLİ TEZGÂHI — suçlayan bir cümle üç parçayla yeniden kurulur; söylenince karşıdakinin duruşu değişir.

/* ---------- Durumlar ----------
   A: ne olunca, B: ne hissediyorum, C: ne isterim. Bir parçanın üçüncü öğesi (not) varsa o parça suçlama, tahmin ya da çok geniş bir istek taşır.
   Parça: [metin, karşıdakinin yanıtı, not]. B'de yalnızca duygu adı yazılırsa veri.js'teki duygudur. */
var DURUM = [
  { id: 'gec', ad: 'Deniz', baslik: 'Üçüncü bekleyiş', yer: 'durak', kisi: 'deniz', esya: 'saat',
    anlat: 'Deniz’le saat ikide durakta buluşacaktınız. Deniz yarım saat geç geldi. Bu, üçüncü oldu.',
    sen: 'Sen hep geç kalıyorsun!', tepki: 'Hep mi? Geçen hafta senden önce gelmiştim.',
    A: [['Sözleştiğimiz saatten yarım saat sonra geldiğinde'], ['Durakta haber almadan beklediğimde'], ['Yine beni ektiğinde', 'Ekmedim ki, geldim işte.', '“Yine” ve “ekmek” olanı değil, senin yorumunu anlatıyor. Bir kameranın görebileceği şeyi söylemeyi dene.']],
    B: ['Kaygı', 'Hayal kırıklığı', 'Öfke', ['beni önemsemediğini', 'Önemsiyorum seni. Nereden çıkardın bunu?', 'Bu bir duygu adı değil, Deniz’in aklına dair bir tahmin. Tahminin altında hangi duygu var?']],
    C: [['Gecikeceksen bana yazmanı', 'Tamam, geç kalacağımı anlayınca hemen yazarım.'], ['Bir dahaki sefere saati birlikte ayarlamamızı', 'İki bana erken geliyor. Üç olsa yetişirim.'], ['Artık sorumluluk sahibi olmanı', 'O ne demek şimdi? Ne yapayım yani?', 'Bu istek çok geniş. Deniz yarın ne yapacağını bundan çıkaramaz. Küçük ve yapılabilir bir şey iste.']] },
  { id: 'soz', ad: 'Elif', baslik: 'Yarıda kalan söz', yer: 'sinif', kisi: 'elif', esya: 'defter',
    anlat: 'Grupça sunumu konuşuyorsunuz. Sen anlatırken Elif üç kez araya girdi.',
    sen: 'Sen beni hiç dinlemiyorsun!', tepki: 'Dinliyorum ya! Aklıma bir şey geldi, onu söyledim.',
    A: [['Cümlem bitmeden konuşmaya başladığında'], ['Bugün üç kez sözüm yarıda kaldığında'], ['Sürekli lafı ağzıma tıkadığında', 'Sürekli mi? Abartma.', '“Sürekli” sözcüğü konuşmayı “kaç kere oldu” tartışmasına çekiyor. Bugün olanı anlatırsan konu dağılmaz.']],
    B: ['Öfke', 'Üzüntü', 'Hayal kırıklığı', ['fikirlerimi saçma bulduğunu', 'Öyle bir şey demedim ki.', 'Bu, Elif’in düşüncesine dair bir tahmin. Kendi duygunu söylersen Elif’in savunması gereken bir şey kalmaz.']],
    C: [['Cümlem bitene kadar beklemeni', 'Olur. Aklıma geleni unutmamak için kenara yazarım.'], ['Sırayla konuşmamızı', 'Tamam, önce sen bitir, sonra ben söylerim.'], ['Biraz da susmanı', 'Peki, hiç konuşmam o zaman.', 'Bu istek bir cezaya benziyor. Ne yapmamasını değil, ne yapmasını istediğini söylersen Elif de konuşmanın içinde kalır.']] },
  { id: 'kalem', ad: 'Umut', baslik: 'Açık kalan kapaklar', yer: 'oda', kisi: 'umut', esya: 'kalemler',
    anlat: 'Keçeli kalemlerine ihtiyacın var. Kardeşin Umut onları kullanmış, iki tanesinin kapağını açık bırakmış.',
    sen: 'Sen her şeyimi bozuyorsun!', tepki: 'Her şeyini bozmadım! Resim yaptım sadece.',
    A: [['Kalemlerim bana sorulmadan alındığında'], ['Kalemlerimden ikisini kurumuş bulduğumda'], ['Eşyalarımı mahvettiğinde', 'Mahvetmedim, iki tanesi kurumuş sadece!', '“Mahvetmek” büyük bir sözcük. İki kalem kuruduysa “iki kalem kurudu” demek yeter.']],
    B: ['Öfke', 'Üzüntü', 'Hayal kırıklığı', ['bunu bilerek yaptığını', 'Bilerek yapmadım ki!', 'Umut’un niyetini buradan göremezsin. Niyet tahmininin yerine kendi duygunu koymayı dene.']],
    C: [['Almadan önce bana sormanı', 'Sorsam verir misin? Mavi çok güzel çünkü.'], ['İşin bitince kapakları sıkıca kapatmanı', 'Tık diye ses çıkana kadar basarım.'], ['Odama bir daha asla girmemeni', 'Ama ben seninle resim yapmak istiyordum!', '“Asla” öfkenin boyunu anlatıyor, neye ihtiyacın olduğunu anlatmıyor. Seni gerçekten rahatlatacak şey ne?']] },
  { id: 'slayt', ad: 'Kerem', baslik: 'Boş kalan slaytlar', yer: 'sinif', kisi: 'kerem', esya: 'slayt',
    anlat: 'Fen sunumu yarın. Kerem kendine düşen üç slaydı hâlâ göndermedi.',
    sen: 'Sen bütün işi bana yıkıyorsun!', tepki: 'Bütün işi mi? Kapağı ben yaptım.',
    A: [['Sunuma bir gün kala üç slayt boş olduğunda'], ['Slaytların ne zaman geleceğini bilmediğimde'], ['Her zamanki gibi işi bana bıraktığında', 'Her zamanki gibi mi? Geçen ödevi ben yazdım.', '“Her zamanki gibi” eski defterleri açıyor. Bu sunumu konuşmak istiyorsan bu sunumda kal.']],
    B: ['Kaygı', 'Öfke', 'Tedirginlik', ['beni kullandığını', 'Seni kullanmıyorum. Nasıl yapılacağını anlamadım.', 'Böyle düşünmek ağır gelir. Yine de bu, Kerem’in niyeti hakkında bir yorum. Bu düşünce sende hangi duyguyu uyandırıyor?']],
    C: [['Slaytları bu akşam yediye kadar göndermeni', 'Yediye yetişir. İlkini şimdi atıyorum.'], ['Takıldığın bir yer varsa söylemeni', 'Grafiği nasıl koyacağımı bilemedim. Gösterir misin?'], ['Biraz çalışkan olmanı', 'Tembel miyim yani?', 'Bu bir iş değil, kişilik isteği gibi duyuluyor. Hangi iş, ne zamana kadar? Onu söylersen Kerem de yanıt verebilir.']] },
  { id: 'sir', ad: 'Nehir', baslik: 'Yayılan haber', yer: 'bahce', kisi: 'nehir', esya: 'yaprak',
    anlat: 'Başka bir eve taşınabileceğinizi Nehir’e özel olarak anlatmıştın. Bugün sınıftan iki kişi sana bunu sordu.',
    sen: 'Sen hiç sır tutamıyorsun!', tepki: 'Kötü bir şey demedim ki! Laf arasında geçti.',
    A: [['Sana özel anlattığım şeyi başkalarından duyduğumda'], ['Sınıftan iki kişi bana taşınmayı sorduğunda'], ['Arkamdan konuştuğunda', 'Arkandan konuşmadım. Ağzımdan kaçtı.', '“Arkamdan konuşmak” kötü bir niyet de anlatıyor. Yalnızca ne duyduğunu söylersen Nehir de ne olduğunu anlatabilir.']],
    B: ['Üzüntü', 'Tedirginlik', 'Hayal kırıklığı', ['sana artık güvenilmeyeceğini', 'Bir kere oldu diye mi?', 'Bu bir duygu değil, bir karar cümlesi. Kararı sonraya bırakıp bugünkü duygunu söyleyebilirsin.']],
    C: [['Özel dediğim bir şeyi anlatmadan önce bana sormanı', 'Sormam gerekirdi. Bundan sonra sorarım.'], ['Bunu kimlere anlattığını söylemeni', 'Ece’yle Mert’e söyledim. Başkasına anlatmasınlar diye onlarla konuşurum.'], ['Kendini affettirmeni', 'Nasıl affettireyim? Ne istediğini bilmiyorum.', 'Nehir’e tahmin etmek kalıyor. Sana iyi gelecek belirli bir adım varsa onu söyleyebilirsin.']] },
  { id: 'takma', ad: 'Baran', baslik: 'Takma ad', yer: 'saha', kisi: 'baran', esya: 'top',
    anlat: 'Baran bir süredir sana “Robot” diyor. Bugün bütün takımın önünde söyledi, birkaç kişi güldü.',
    sen: 'Sen çok kaba birisin!', tepki: 'Şaka yaptım ya, hemen alınıyorsun.',
    A: [['Takımın önünde bana “Robot” dediğinde'], ['Adım yerine takma ad duyduğumda'], ['Benimle dalga geçip eğlendiğinde', 'Dalga geçmiyorum, şakaydı.', 'Böyle deyince Baran’ın neden yaptığını tartışmaya başlarsınız. Hangi sözü nerede söylediği ise ortada.']],
    B: ['Utanç', 'Öfke', 'Üzüntü', ['benden hoşlanmadığını', 'Yok ya, takımda en çok seninle konuşuyorum.', 'Belki doğru, belki değil. Bu, Baran’ın içiyle ilgili bir tahmin. Senin içinde olanı ise en iyi sen bilirsin.']],
    C: [['Bana adımla seslenmeni', 'Tamam. Hoşuna gidiyor sanmıştım.'], ['Rahatsız olduğumu söylediğimde durmanı', 'Olur. Söylersen keserim.'], ['İnsan gibi davranmanı', 'Ne yaptım ki ben şimdi?', '“İnsan gibi” sözü hem incitebilir hem de herkese başka bir şey anlatır. Duymak istediğin sözü söylemeyi dene.']],
    ek: 'Rahatsız olduğunu söylediğin hâlde sürerse bunu güvendiğin bir yetişkine anlatmak da bir yoldur.' },
  { id: 'kapi', ad: 'Baban', baslik: 'Çalınmayan kapı', yer: 'kapi', kisi: 'baba', esya: 'kitap',
    anlat: 'Odanda kitap okuyorsun. Baban kapıyı çalmadan içeri girdi.',
    sen: 'Sen bana hiç saygı duymuyorsun!', tepki: 'O nasıl söz? Çay içer misin diye soracaktım.',
    A: [['Kapım çalınmadan açıldığında'], ['Odamdayken biri birden içeri girdiğinde'], ['Odama baskın yaptığında', 'Baskın mı? Aynı evin içindeyiz.', '“Baskın” sözcüğü olayı büyütüyor, baban da sözcüğe takılıyor. Kapının çalınmadan açılması zaten anlatmaya yeter.']],
    B: ['Tedirginlik', 'Öfke', 'Utanç', ['bana güvenmediğini', 'Sana güveniyorum. Kapının bununla ilgisi yok.', 'Güven önemli bir konu, ayrıca da konuşulabilir. Burada önce kapı açıldığı anda ne hissettiğini söylemeyi dene.']],
    C: [['Girmeden önce kapıyı tıklatmanı', 'Olur. Ben tıklatırım, sen de seslenirsin.'], ['Kapım kapalıyken önce seslenmeni', 'Peki. Kapalıysa koridordan seslenirim.'], ['Beni rahat bırakmanı', 'Hiç mi uğramayayım yani?', '“Rahat bırak” sözü bütün kapıları kapatmak gibi duyulabilir. İstediğin yalnızca bir tıklatmaysa onu söyle.']] },
  { id: 'ani', ad: 'Babaannen', baslik: 'Misafirlikteki anı', yer: 'salon', kisi: 'babaanne', esya: 'cay',
    anlat: 'Misafirler varken babaannen, küçükken bir korkuluktan korkup ağladığın günü anlattı. Herkes güldü.',
    sen: 'Sen beni hep rezil ediyorsun!', tepki: 'Rezil olur mu hiç? Ne tatlıydın o gün.',
    A: [['Küçüklük anım misafirlerin yanında anlatıldığında'], ['Herkes o anıya güldüğünde'], ['Beni herkese rezil ettiğinde', 'Aşk olsun, ben seni niye rezil edeyim?', '“Rezil etmek” babaannenin niyetini de suçluyor. O belki sevgiyle anlatıyordu. Olanı söylersen niyetini savunması gerekmez.']],
    B: ['Utanç', 'Öfke', 'Tedirginlik', ['beni hâlâ bebek sandığını', 'Kocaman oldun, görmüyor muyum?', 'Bu, babaannenin düşüncesine dair bir tahmin. O an içinde beliren duygunun adını koymayı dene.']],
    C: [['Benimle ilgili bir anıyı anlatmadan önce bana sormanı', 'Sorarım yavrum. Hangisini anlatacağımı sen seç.'], ['O anıyı yalnızca ikimizken konuşmamızı', 'Aramızda kalsın o zaman. İkimizin anısı olsun.'], ['Artık hiç anı anlatmamanı', 'O zaman ben misafire ne anlatayım?', 'Seni sıkan bütün anılar mı, yoksa bu anı mı? İsteğini daraltırsan ona da yer kalır.']] },
  { id: 'ekran', ad: 'Arda', baslik: 'Ekrana bakan arkadaş', yer: 'park', kisi: 'arda', esya: 'telefon',
    anlat: 'Arda’yla parkta oturuyorsunuz. Sen anlatırken Arda telefonundan başını kaldırmadı.',
    sen: 'Sen telefondan başka bir şey bilmiyorsun!', tepki: 'Bir dakika baktım, hemen büyütme.',
    A: [['Ben anlatırken telefona baktığında'], ['Sorduğum soru iki kez yanıtsız kaldığında'], ['Beni yok saydığında', 'Yok saymadım, abime yanıt yazıyordum.', '“Yok saymak” Arda’nın bunu bilerek yaptığını söylüyor. Gördüğün şey yalnızca telefona bakmasıydı.']],
    B: ['Yalnızlık', 'Üzüntü', 'Öfke', ['telefonun benden önemli olduğunu', 'Öyle değil. Acil diye baktım.', 'Bu bir karşılaştırma, bir duygu adı değil. Sözün havada kalınca içinde ne oldu?']],
    C: [['Konuşurken telefonu bir kenara koymanı', 'Koyuyorum. Baştan anlatsana.'], ['Acil bir işin varsa bana söylemeni', 'Abim anahtarı soruyormuş. Yazıp sana dönüyorum.'], ['Telefonunu artık evde bırakmanı', 'Bırakamam ki, annem arıyor.', 'Bu istek Arda’nın elinde olmayabilir. Yalnızca siz konuşurken geçerli, daha küçük bir şey isteyebilirsin.']] },
  { id: 'parmak', ad: 'Sevgi Öğretmen', baslik: 'Havada kalan parmak', yer: 'sinif', kisi: 'ogretmen', esya: 'tebesir',
    anlat: 'Türkçe dersinde üç kez parmak kaldırdın, söz sana gelmedi. Teneffüste Sevgi Öğretmen’in yanına gittin.',
    sen: 'Siz hep aynı kişilere söz veriyorsunuz!', tepki: 'Hep aynı kişilere mi? Herkese sıra vermeye çalışıyorum.',
    A: [['Üç kez parmak kaldırıp söz alamadığımda'], ['Söylemek istediğim şey ders sonunda bende kaldığında'], ['Beni görmezden geldiğinizde', 'Görmezden gelmedim. O sıra gözümden kaçmış olabilir.', '“Görmezden gelmek” bilerek yapılmış bir şeyi anlatır. Kaç kez parmak kaldırdığını söylemek daha açık bir bilgi verir.']],
    B: ['Hayal kırıklığı', 'Üzüntü', 'Kararsızlık', ['başkalarını daha çok sevdiğinizi', 'Böyle düşünmene üzüldüm. Öyle bir ayrım yapmam.', 'Bu, öğretmeninin duygularına dair bir tahmin. Sıra sana gelmediğinde sen ne hissettin?']],
    C: [['Bir sonraki derste bana da söz vermenizi', 'Olur. Yarın konuya seninle başlayalım.'], ['Söyleyemediğim şeyi şimdi anlatmayı', 'Tabii, dinliyorum. Ne söyleyecektin?'], ['Daha adil olmanızı', 'Neyi adil bulmadığını tam anlayamadım.', '“Adil” önemli bir sözcük, ama ne beklediğini tek başına anlatmıyor. Sana adil gelecek küçük bir adım ne olurdu?']] },
  { id: 'plan', ad: 'Defne', baslik: 'Başkasından duyulan plan', yer: 'bahce', kisi: 'defne', esya: 'yaprak',
    anlat: 'Defne hafta sonu için sinema planı yapmış, sınıftan dört kişiyi çağırmış. Sen planı bugün başka birinden duydun.',
    sen: 'Sen beni hep dışlıyorsun!', tepki: 'Dışlamak mı? Dört bilet vardı, o kadar.',
    A: [['Sinema planını başkasından duyduğumda'], ['Plan yapılırken bana sorulmadığında'], ['Beni bilerek dışarıda bıraktığında', 'Bilerek yapmadım ki.', '“Bilerek” Defne’nin niyetine dair bir tahmin. Senin bildiğin, planı kimden ve nasıl duyduğun.']],
    B: ['Yalnızlık', 'Üzüntü', 'Kıskançlık', ['artık arkadaşım olmadığını', 'Tabii ki arkadaşımsın. Bu nereden çıktı?', 'Bu bir duygu adı değil, arkadaşlığınız hakkında bir sonuç. Planı duyduğun anda içinde ne oldu?']],
    C: [['Bir dahaki plana beni de çağırmanı', 'Çağırırım. Haftaya pazar günü olur mu?'], ['Çağıramayacaksan bunu bana senin söylemeni', 'Başkasından duymak kötü olmuştur. Bundan sonra ben söylerim.'], ['Bensiz hiçbir yere gitmemeni', 'Her yere birlikte gidemeyiz ki.', 'Defne bu sözü tutamaz; onun başka arkadaşları da var. Senin için önemli olan belirli bir şeyi iste.']] },
  { id: 'odunc', ad: 'Yiğit', baslik: 'Geri gelmeyen kitap', yer: 'park', kisi: 'yigit', esya: 'kitap',
    anlat: 'Yiğit üç hafta önce senden bir roman ödünç aldı. İki kez sordun, ikisinde de “Yarın getiririm” dedi. Kitap hâlâ gelmedi.',
    sen: 'Sen aldığını hiç geri vermiyorsun!', tepki: 'Hiç mi? Kalemini ertesi gün vermiştim.',
    A: [['Kitabım üç haftadır geri gelmediğinde'], ['Kitabı getireceğini iki kez söyleyip getirmediğinde'], ['Kitabıma el koyduğunda', 'El koymadım, evde duruyor.', '“El koymak” ağır bir suçlama. Kaç hafta geçtiğini söylemek hem doğru hem yeterli.']],
    B: ['Öfke', 'Tedirginlik', 'Hayal kırıklığı', ['sözüne güvenilmeyeceğini', 'Unuttum sadece. O kadar da değil.', 'Bu, Yiğit hakkında bir yargı. Kitap gelmedikçe sen ne hissediyorsun?']],
    C: [['Kitabı cuma günü getirmeni', 'Cuma tamam. Bu akşam çantama koyuyorum.'], ['Getiremeyeceksen bana önceden söylemeni', 'Olur. Bitiremediysem de söylerim, günü birlikte seçeriz.'], ['Bir daha benden bir şey istememeni', 'Bir kitap yüzünden mi?', 'Bu bir istekten çok cezaya benziyor. Şu an çözülmesini istediğin şey kitabın geri gelmesi.']] }
];
// Karşıdakinin duyduğu duyguya ilk karşılığı
var DUYDU = { 'Kaygı': 'Kaygılandığını bilmiyordum.', 'Hayal kırıklığı': 'Hayal kırıklığı yaşadığını fark etmemiştim.', 'Öfke': 'Kızdığını görüyordum, nedenini şimdi anladım.', 'Üzüntü': 'Üzüldüğünü fark etmemiştim.', 'Tedirginlik': 'Seni tedirgin ettiğini bilmiyordum.', 'Utanç': 'Utandığını fark etmemiştim.', 'Yalnızlık': 'Kendini yalnız hissettiğini bilmiyordum.', 'Kararsızlık': 'Kararsız kaldığını fark etmemiştim.', 'Kıskançlık': 'Böyle hissettiğini bilmiyordum.' };
var YUMUSAK = [
  '{ad} sana döndü, omuzları gevşedi. Cümlende savunulacak bir suçlama yoktu, o da yanıtını isteğine verdi.',
  '{ad} kollarını çözdü. Bu her zaman böyle olmaz; bazen karşındakinin düşünmek için zamana ihtiyacı olur.',
  '{ad} biraz daha yakın duruyor. İçinden ne geçtiğini yüzünden kesin bilemezsin, ama artık sorabilirsin.',
  '{ad} şimdi ne olduğunu, sende ne uyandırdığını ve ne istediğini biliyor. Kabul etmek ya da başka bir yol önermek ona kalıyor.'
];
var SORU = ['Ne olunca?', 'Ne hissediyorum?', 'Ne isterim?'];
var SORU_ACIK = ['Olanı anlatan bir parça seç.', 'O an içinde beliren duyguyu seç.', 'Karşındakinden isteğini seç.'];
var SON = ['', 'hissediyorum', 'isterim'];
var KISILER = {
  deniz: { ten: '#e3ad84', sac: '#33231c', stil: 'kivircik', ust: '#d9793f' },
  elif: { ten: '#f0c6a2', sac: '#6d4023', stil: 'kuyruk', ust: '#4f8f86' },
  umut: { ten: '#eebf98', sac: '#54351f', stil: 'kahkul', ust: '#e0a93a', boy: .84, cizgili: 1 },
  kerem: { ten: '#c98e63', sac: '#241a17', stil: 'kisa', ust: '#5b77ad', gozluk: 1 },
  nehir: { ten: '#efc3a0', sac: '#2f2220', stil: 'uzun', ust: '#a85f7d' },
  baran: { ten: '#d79d72', sac: '#1f1816', stil: 'dik', ust: '#b9483c', numara: 1 },
  baba: { ten: '#dba67c', sac: '#3a2c26', stil: 'baba', ust: '#50706b', boy: 1.08, gomlek: 1 },
  babaanne: { ten: '#ecc3a3', sac: '#cfcac4', stil: 'yemeni', ust: '#7a5c86', gozluk: 1 },
  arda: { ten: '#f2cba9', sac: '#a5682f', stil: 'dalga', ust: '#48596e', kapuson: 1 },
  ogretmen: { ten: '#e4b48d', sac: '#4a2a20', stil: 'kut', ust: '#8c4a4f', boy: 1.04, gomlek: 1 },
  defne: { ten: '#e8b990', sac: '#7a3b22', stil: 'kut', ust: '#3f7f86' },
  yigit: { ten: '#d9a276', sac: '#2a1f1b', stil: 'kahkul', ust: '#6b8f4e', kapuson: 1 }
};

/* ---------- Kişi çizimi: bütün duruş sayılardan oluşur, böylece bir duruştan ötekine yumuşak geçilir ---------- */
// om: omuz, hx/eg: başın kayması ve eğimi, fx/fy: yüzün baktığı yön, ki/kd: kaş iç/dış ucu, ka: tek kaş, ag: ağız kıvrımı, gz: göz açıklığı, sol/sağ kol: dirsek ve el
var DURUS = {
  kapali: { om: -6, hx: 5, eg: 5, fx: 8, fy: 2, ki: 4, kd: -2, ka: 0, ag: -5, gz: .72, sdx: -70, sdy: 82, sex: 30, sey: 72, gdx: 70, gdy: 88, gex: -36, gey: 82 },
  karisik: { om: -1, hx: 1, eg: 4, fx: -2, fy: 2, ki: -3, kd: 1, ka: -5, ag: -1.5, gz: .95, sdx: -78, sdy: 80, sex: -58, sey: 138, gdx: 104, gdy: 62, gex: 37, gey: -8 },
  acik: { om: 3, hx: -5, eg: -6, fx: -9, fy: 0, ki: -4, kd: 0, ka: 0, ag: 5.5, gz: 1, sdx: -76, sdy: 88, sex: -112, sey: 70, gdx: 78, gdy: 84, gex: 48, gey: 138 },
  dinler: { om: 0, hx: 0, eg: -2, fx: -6, fy: 0, ki: -1, kd: 0, ka: 0, ag: 1.5, gz: 1, sdx: -79, sdy: 82, sex: -60, sey: 140, gdx: 79, gdy: 82, gex: 60, gey: 140 }
};
function koyu(renk, k) { var n = parseInt(renk.slice(1), 16); return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.round(v * k); }).join(',') + ')'; }
function y1(v) { return Math.round(v * 10) / 10; }
function kol(ox, dx, dy, ex, ey, k) {
  var d = 'M' + ox + ' 26Q' + y1(ox * 1.24) + ' ' + y1(dy * .55) + ' ' + y1(dx) + ' ' + y1(dy) + 'L' + y1(ex) + ' ' + y1(ey);
  var aci = Math.atan2(ey - dy, ex - dx), hx = ex + Math.cos(aci) * 13, hy = ey + Math.sin(aci) * 13;
  return '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="' + y1(hx) + '" cy="' + y1(hy) + '" rx="13" ry="10.5" transform="rotate(' + y1(aci * 57.3) + ' ' + y1(hx) + ' ' + y1(hy) + ')" fill="' + k.ten + '" stroke="' + koyu(k.ten, .82) + '" stroke-width="1.5"/>' +
    '<path d="' + d + '" stroke="' + koyu(k.ust, .72) + '" stroke-width="31"/><path d="' + d + '" stroke="' + k.ust + '" stroke-width="27"/></g>';
}
var SAC = {
  kisa: ['', '<path d="M-37-52C-46-108 44-112 37-52C34-66 28-74 18-77C2-70-16-72-26-75C-32-70-35-62-37-52z"/>'],
  kahkul: ['', '<path d="M-37-48C-46-108 46-108 37-48C36-58 34-64 30-68C22-64 14-66 8-70C0-64-10-65-15-70C-22-63-29-64-32-66C-35-60-36-54-37-48z"/>'],
  dik: ['', '<path d="M-36-56C-37-72-34-84-28-90L-22-86L-16-98L-7-91L2-103L9-92L20-98L24-87C33-82 37-70 36-56C32-68 24-75 12-76H-14C-26-75-33-67-36-56z"/>'],
  dalga: ['', '<path d="M-37-50C-48-92-24-104-8-99C10-110 46-98 38-50C36-62 32-70 26-74C16-62-2-72-10-80C-16-68-28-68-32-66C-35-62-36-56-37-50z"/>'],
  baba: ['', '<path d="M-36-54C-40-104 40-104 36-54L32-66C28-80 14-84 0-83C-14-84-28-80-32-66z"/>'],
  kivircik: ['<g><circle cx="-34" cy="-66" r="15"/><circle cx="34" cy="-66" r="15"/><circle cx="-37" cy="-48" r="11"/><circle cx="37" cy="-48" r="11"/></g>', '<g><circle cx="-26" cy="-80" r="14"/><circle cx="-9" cy="-88" r="15"/><circle cx="10" cy="-89" r="15"/><circle cx="27" cy="-80" r="14"/><circle cx="0" cy="-80" r="13"/></g>'],
  kuyruk: ['<path d="M20-88C66-104 70-52 56-12C54-2 44-4 45-14C46-44 40-62 22-70z"/>', '<path d="M-37-50C-46-108 46-108 37-50C34-66 24-78 8-80C-8-72-24-70-31-68C-35-62-36-56-37-50z"/>'],
  uzun: ['<path d="M-38-60C-50-112 50-112 38-60C40-30 50 0 46 30C32 38 22 34 20 22H-20C-22 34-32 38-46 30C-50 0-40-30-38-60z"/>', '<path d="M-38-40C-48-108 48-108 38-40C37-58 26-74 0-82C-26-74-37-58-38-40z"/>'],
  kut: ['<path d="M-38-60C-50-112 50-112 38-60C42-40 46-24 42-8C30 0 22-4 20-14H-20C-22-4-30 0-42-8C-46-24-42-40-38-60z"/>', '<path d="M-38-38C-48-108 48-108 38-38C36-58 22-72-6-80C-22-74-36-60-38-38z"/>'],
  yemeni: ['', '']
};
function kisi(k, p, telefon) {
  var c = k.ust, kc = koyu(c, .72), tk = koyu(k.ten, .82), sac = SAC[k.stil], s = '';
  var bas = 'translate(' + y1(p.hx) + ' ' + y1(p.om * .5) + ') rotate(' + y1(p.eg) + ' 0 -14)';
  s += '<g transform="' + bas + '" fill="' + k.sac + '">' + sac[0] + '</g>';
  if (k.stil === 'yemeni') s += '<g transform="' + bas + '"><path d="M-42-52C-46-112 46-112 42-52C44-24 40 0 50 24H-50C-40 0-44-24-42-52z" fill="#dfe6d8"/></g>';
  // Gövde
  s += '<g transform="translate(0 ' + y1(p.om) + ')">';
  if (k.kapuson) s += '<path d="M-44 14C-46-20 46-20 44 14z" fill="' + kc + '"/>';
  s += '<path d="M-26-2C-58 4-74 14-76 46L-68 190H68L76 46C74 14 58 4 26-2z" fill="' + c + '"/>';
  if (k.cizgili) s += '<path d="M-75 58H75M-73 84H73M-71 110H71" stroke="#fff4d6" stroke-width="8"/>';
  s += '<path d="M-13-24V0Q0 16 13 0V-24z" fill="' + tk + '"/>';
  if (k.gomlek) s += '<path d="M-26-3L-12-6L0 14L12-6L26-3L16 24L0 14L-16 24z" fill="#f4ead6"/><path d="M0 16V180" stroke="' + kc + '" stroke-width="2"/>';
  else if (k.kapuson) s += '<path d="M-28-4Q0 30 28-4L22 14Q0 34-22 14z" fill="' + kc + '"/><path d="M-9 20V48M9 20V44" stroke="#f0e6d2" stroke-width="3" stroke-linecap="round"/>';
  else s += '<path d="M-22-3Q0 24 22-3" fill="none" stroke="' + kc + '" stroke-width="6" stroke-linecap="round"/>';
  if (k.numara) s += '<path d="M-8 52L4 44V84" fill="none" stroke="#f7e3c0" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
  s += '</g>';
  // Kollar
  s += '<g transform="translate(0 ' + y1(p.om) + ')">' + kol(-60, p.sdx, p.sdy, p.sex, p.sey, k) + '</g>';
  var sagKol = '<g transform="translate(0 ' + y1(p.om) + ')">' + kol(60, p.gdx, p.gdy, p.gex, p.gey, k) + (telefon ? '<g transform="translate(' + y1(p.gex - 22) + ' ' + y1(p.gey - 14) + ') rotate(-18)"><rect x="-10" y="-20" width="20" height="34" rx="4" fill="#1f2a33"/><rect x="-7" y="-16" width="14" height="25" rx="1.5" fill="#a9d6e2"/></g>' : '') + '</g>';
  // Baş
  var f = '<g transform="' + bas + '"><ellipse cx="-35" cy="-48" rx="6" ry="9" fill="' + tk + '"/><ellipse cx="35" cy="-48" rx="6" ry="9" fill="' + tk + '"/>' +
    '<path d="M-36-56C-37-104 37-104 36-56C36-28 20-9 0-9C-20-9-36-28-36-56z" fill="' + k.ten + '"/>';
  f += '<g transform="translate(' + y1(p.fx) + ' ' + y1(p.fy) + ')">';
  if (k.stil === 'baba') f += '<path d="M-14-29Q0-36 14-29Q8-25 0-26Q-8-25-14-29z" fill="' + k.sac + '"/>';
  f += '<g fill="#2b1d18"><ellipse cx="-14" cy="-49" rx="3.8" ry="' + y1(5 * p.gz) + '"/><ellipse cx="14" cy="-49" rx="3.8" ry="' + y1(5 * p.gz) + '"/></g>';
  f += '<g fill="none" stroke="' + (k.stil === 'yemeni' ? '#8f8780' : koyu(k.sac, .85)) + '" stroke-width="3.6" stroke-linecap="round"><path d="M-22 ' + y1(-61 + p.kd) + 'Q-14 ' + y1(-65 + (p.ki + p.kd) / 2) + '-7 ' + y1(-61 + p.ki) + '"/><path d="M22 ' + y1(-61 + p.kd + p.ka) + 'Q14 ' + y1(-65 + (p.ki + p.kd) / 2 + p.ka) + ' 7 ' + y1(-61 + p.ki + p.ka * .4) + '"/></g>';
  f += '<path d="M-1-46Q-6-37 1-36" fill="none" stroke="' + tk + '" stroke-width="2.6" stroke-linecap="round"/><path d="M-9 ' + y1(-23 - p.ag * .3) + 'Q0 ' + y1(-23 + p.ag) + ' 9 ' + y1(-23 - p.ag * .3) + '" fill="none" stroke="#7d3b30" stroke-width="3" stroke-linecap="round"/>';
  if (k.gozluk) f += '<g fill="#fff" fill-opacity=".18" stroke="#3b3230" stroke-width="2.2"><circle cx="-14" cy="-49" r="10.5"/><circle cx="14" cy="-49" r="10.5"/><path d="M-3.5-50Q0-52 3.5-50" fill="none"/></g>';
  f += '</g><g fill="' + k.sac + '">' + sac[1] + '</g>';
  if (k.stil === 'yemeni') f += '<path d="M-40-46C-50-112 50-112 40-46C38-22 24-6 0-2C-24-6-38-22-40-46zM-31-54C-32-32-18-13 0-13C18-13 32-32 31-54C30-82-30-82-31-54z" fill="#f1efe2" fill-rule="evenodd"/><path d="M-35-60C-34-90 34-90 35-60" fill="none" stroke="#b9596a" stroke-width="3" stroke-dasharray="1 8" stroke-linecap="round"/><path d="M-14-6Q0 4 14-6L24 20Q0 34-24 20z" fill="#f1efe2"/><path d="M-20 18Q0 30 20 18" fill="none" stroke="#b9596a" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/>';
  f += '</g>';
  return s + sagKol + f;
}
function kisiKonum(k) { var b = k.boy || 1; return 'translate(336 ' + (142 + (1 - b) * 130) + ') scale(' + b + ')'; }

/* ---------- Konuşan (arkadan görünen sen): suçlarken parmak uzanır, sonra el açılır ---------- */
function konusan(q) { // q: 1 parmak, 0 açık el
  var dx = 152 + q * 24, dy = 300 - q * 26, ex = 186 + q * 28, ey = 280 - q * 44;
  return '<path d="M150 276Q' + y1(dx - 6) + ' ' + y1(dy) + ' ' + y1(dx) + ' ' + y1(dy) + 'L' + y1(ex) + ' ' + y1(ey) + '" fill="none" stroke="#1d4550" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<g transform="translate(' + y1(ex) + ' ' + y1(ey) + ') rotate(' + y1(-18 - q * 22) + ')"><path d="M8 0H' + y1(24 + q * 14) + '" stroke="#d9a57e" stroke-width="' + y1(13 - q * 5) + '" stroke-linecap="round"/><ellipse cx="16" cy="0" rx="13" ry="11" fill="#d9a57e"/><path d="M12-7L' + y1(18 - q * 4) + ' ' + y1(-19 + q * 7) + '" stroke="#d9a57e" stroke-width="7" stroke-linecap="round"/></g>' +
    '<path d="M4 310C2 254 38 240 78 236H108C146 240 172 256 172 310z" fill="#255562"/><path d="M52 246Q93 276 134 246Q128 226 93 226Q58 226 52 246z" fill="#1d4550"/><path d="M78 214H108V240Q93 250 78 240z" fill="#c08d69"/>' +
    '<ellipse cx="51" cy="188" rx="7" ry="11" fill="#d9a57e"/><ellipse cx="135" cy="188" rx="7" ry="11" fill="#d9a57e"/><path d="M50 186C46 128 140 128 136 186C137 212 122 228 93 228C64 228 49 212 50 186z" fill="#2c211e"/><path d="M93 142C80 156 78 176 84 198M100 144C112 158 114 172 112 190" fill="none" stroke="#4a3832" stroke-width="3" stroke-linecap="round"/>';
}

/* ---------- Mekânlar ---------- */
var DUVAR = { durak: '#b9dbe2', sinif: '#e8dcc2', oda: '#c9d6e2', bahce: '#c3e0de', saha: '#c4dcea', kapi: '#dcd3e0', salon: '#ecd9c6', park: '#c9e3d3', bos: '#d3dedb' };
function agac(x, y, r, c) { return '<path d="M' + x + ' ' + y + 'v' + r * 1.7 + '" stroke="#7c5a40" stroke-width="' + r * .28 + '"/><g fill="' + c + '"><circle cx="' + x + '" cy="' + (y - r * .3) + '" r="' + r + '"/><circle cx="' + (x - r * .7) + '" cy="' + (y + r * .3) + '" r="' + r * .7 + '"/><circle cx="' + (x + r * .7) + '" cy="' + (y + r * .3) + '" r="' + r * .7 + '"/></g>'; }
function kitaplar(x, y, l) { return l.map(function (b) { var s = '<rect x="' + x + '" y="' + (y - b[1]) + '" width="' + b[0] + '" height="' + b[1] + '" rx="1.5" fill="' + b[2] + '"/>'; x += b[0] + 1.5; return s; }).join(''); }
var YER = {
  durak: function () { return '<path d="M0 170Q90 120 200 158T480 140V300H0z" fill="#9cc9b4"/><path d="M0 200Q160 168 480 190V300H0z" fill="#82b69c"/>' + agac(40, 130, 26, '#5f9d83') + '<rect y="226" width="480" height="80" fill="#8c979b"/><path d="M0 238H480" stroke="#e8e3d2" stroke-width="3" stroke-dasharray="34 22"/><g><path d="M224 56H470V70H224z" fill="#33606b"/><path d="M236 70V230M458 70V230" stroke="#33606b" stroke-width="7"/><rect x="240" y="74" width="214" height="112" fill="#e4f1f2" opacity=".6"/><path d="M262 178L300 78M282 178L320 78" stroke="#fff" stroke-width="5" opacity=".6"/></g><path d="M196 60V228" stroke="#6b767a" stroke-width="6"/><rect x="174" y="28" width="44" height="44" rx="8" fill="#e6a53a"/><path d="M184 41h24v14h-24zM188 59v3M204 59v3" fill="none" stroke="#3c2c10" stroke-width="3.4" stroke-linecap="round"/>'; },
  sinif: function () { return '<rect x="196" y="22" width="270" height="128" rx="4" fill="#8a6440"/><rect x="204" y="30" width="254" height="112" fill="#3f6b5c"/><path d="M220 56h56M220 72h38M424 52l18 20M442 52l-18 20M416 104h30M431 90v28" stroke="#dfeadf" stroke-width="3" stroke-linecap="round" opacity=".75"/><rect x="236" y="150" width="190" height="7" fill="#74512f"/><g><rect x="18" y="8" width="124" height="126" fill="#fff8e6"/><rect x="25" y="15" width="110" height="112" fill="#bcdfe6"/><path d="M25 108q30-22 58-6t52-8v33H25z" fill="#8fc0a4"/><path d="M80 15v112M25 68h110" stroke="#fff8e6" stroke-width="6"/></g><path d="M0 224H480V300H0z" fill="#cdb88f"/>'; },
  oda: function () { return '<path d="M0 232H480V300H0z" fill="#b08f74"/><rect x="196" y="76" width="126" height="8" fill="#8d6847"/>' + kitaplar(204, 76, [[12, 40, '#c0604c'], [9, 46, '#e0b04b'], [14, 38, '#4e8a80'], [10, 44, '#6c6fa6'], [12, 36, '#d98a5a']]) + '<g transform="translate(296 76)"><path d="M-12-20H12L8 0H-8z" fill="#d77f56"/><path d="M0-20Q-16-42-4-50Q0-34 0-20Q12-46 18-38Q12-24 0-20z" fill="#5b9a72"/></g><rect x="392" y="22" width="76" height="92" fill="#fffaf0"/><path d="M402 98L424 62L438 82L446 72L458 98z" fill="#8fc0a4"/><circle cx="446" cy="46" r="9" fill="#eebc55"/><rect x="392" y="22" width="76" height="92" fill="none" stroke="#a57e58" stroke-width="5"/><path d="M0 170H150V240H0z" fill="#8fa9c4"/><path d="M0 148Q0 138 12 138H84Q96 138 96 150V172H0z" fill="#f7f0e0"/>'; },
  bahce: function () { return '<rect x="210" y="16" width="270" height="180" fill="#e3bf95"/><path d="M200 16H480V4H200z" fill="#b5654c"/><g fill="#8fbccb" stroke="#fdf4e1" stroke-width="5"><rect x="230" y="36" width="42" height="50"/><rect x="292" y="36" width="42" height="50"/><rect x="354" y="36" width="42" height="50"/><rect x="416" y="36" width="42" height="50"/><rect x="230" y="110" width="42" height="50"/><rect x="416" y="110" width="42" height="50"/></g><path d="M0 188Q120 172 480 192V300H0z" fill="#93bf94"/>' + agac(176, 96, 38, '#5d9a70') + agac(30, 120, 30, '#73ab7d'); },
  saha: function () { return '<path d="M0 150Q120 110 260 146T480 128V300H0z" fill="#9cc6ab"/><path d="M0 206H480V300H0z" fill="#c9825c"/><path d="M0 232H480" stroke="#f3e2cc" stroke-width="4"/><g stroke="#7f98a3" stroke-width="2" opacity=".8"><path d="M0 60H480M0 206H480" stroke-width="5"/><path d="M0 100L40 60M0 150L90 60M0 200L140 60M44 206L190 60M94 206L240 60M144 206L290 60M194 206L340 60M244 206L390 60M294 206L440 60M344 206L480 70M394 206L480 120M444 206L480 170M40 206L0 166M90 206L0 116M140 206L0 66M190 206L44 60M240 206L94 60M290 206L144 60M340 206L194 60M390 206L244 60M440 206L294 60M480 196L344 60M480 146L394 60M480 96L444 60" fill="none"/></g><path d="M208 206V30" stroke="#52656e" stroke-width="8"/><rect x="172" y="10" width="72" height="50" rx="3" fill="#fdf6e6" stroke="#52656e" stroke-width="4"/><path d="M194 26h28v20h-28z" fill="none" stroke="#b9483c" stroke-width="3"/><path d="M190 60h36" stroke="#d9653a" stroke-width="5" stroke-linecap="round"/><path d="M193 62l6 24h18l6-24M205 62l-3 24M213 62l3 24" fill="none" stroke="#fff" stroke-width="2"/>'; },
  kapi: function () { return '<path d="M0 232H480V300H0z" fill="#b08f74"/><rect x="238" y="-10" width="190" height="250" fill="#8d6a4c"/><rect x="250" y="2" width="166" height="238" fill="#f3dba9"/><path d="M250 2h166v238H250z" fill="#eccb8c"/><path d="M268 60h50v64h-50z" fill="#fff6e0" stroke="#a57e58" stroke-width="4"/><path d="M416-10L472 8V262L416 240z" fill="#a57e58"/><path d="M427 14l34 11v84l-34-6zM427 124l34 6v98l-34-12z" fill="#926c49"/><circle cx="430" cy="122" r="5" fill="#eebc55"/><rect x="150" y="96" width="70" height="7" fill="#8d6847"/>' + kitaplar(156, 96, [[10, 34, '#6c6fa6'], [12, 40, '#c0604c'], [9, 30, '#e0b04b'], [13, 37, '#4e8a80']]) + '<path d="M20 20h90v76H20z" fill="#2c4a63"/><path d="M20 20h90v76H20zM65 20v76" fill="none" stroke="#fff8e6" stroke-width="6"/><circle cx="90" cy="40" r="7" fill="#f6e3a8"/>'; },
  salon: function () { return '<path d="M0 226H480V300H0z" fill="#b98d6d"/><rect x="180" y="8" width="118" height="140" fill="#fff8e6"/><rect x="188" y="16" width="102" height="124" fill="#f2c58d"/><path d="M188 112q30-18 54-4t48-10v42H188z" fill="#c78b6b"/><path d="M239 16v124" stroke="#fff8e6" stroke-width="5"/><path d="M160 2H318V12H160z" fill="#8a5b3d"/><path d="M168 12H206Q202 90 172 168H164z" fill="#b8626a"/><path d="M272 12H310L314 168H306Q276 90 272 12z" fill="#b8626a"/><g fill="#fffaf0" stroke="#8a5b3d" stroke-width="5"><rect x="404" y="20" width="58" height="46"/><ellipse cx="432" cy="104" rx="22" ry="26"/></g><path d="M412 60l14-20 10 12 6-7 12 15z" fill="#8fb39a"/><circle cx="432" cy="98" r="8" fill="#c98e63"/><path d="M418 118q14-18 28 0z" fill="#5b77ad"/><path d="M250 162Q250 142 272 142H440Q462 142 462 162V240H250z" fill="#8c9c78"/><path d="M0 176Q0 158 18 158H60V240H0z" fill="#8c9c78"/>'; },
  park: function () { return '<path d="M0 150Q100 108 230 140T480 118V300H0z" fill="#a4cfb0"/><path d="M0 196Q200 164 480 190V300H0z" fill="#86bb93"/><path d="M130 300Q190 226 150 190T220 158" fill="none" stroke="#e8d8b4" stroke-width="18"/>' + agac(190, 82, 40, '#5f9f77') + agac(452, 74, 44, '#6aa97e') + agac(26, 110, 30, '#74b088') + '<g stroke="#8a5f3c" stroke-width="11" stroke-linecap="round"><path d="M232 186H456M232 206H456"/></g><path d="M250 180V240M438 180V240" stroke="#3f4d4c" stroke-width="7"/>'; },
  bos: function () { return '<path d="M0 150Q100 112 230 142T480 122V300H0z" fill="#b6cfc6"/><path d="M0 200Q200 176 480 196V300H0z" fill="#9fbfb3"/>'; }
};
// Önde duran masa ya da alçak duvar ve üstündeki eşya
var ESYA = {
  saat: '<g transform="translate(222 262)"><path d="M-6-28h12v10H-6zM-6 14h12v10H-6z" fill="#6a4a37"/><circle r="19" fill="#fffaf0" stroke="#c98435" stroke-width="5"/><path d="M0-11V0L0 10" stroke="#2c211e" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M0 0L7-7" stroke="#2c211e" stroke-width="3.4" stroke-linecap="round"/></g>',
  defter: '<g transform="translate(232 278)"><path d="M-44-2L-4-10V8L-50 14zM44-2L-4-10V8L46 14z" fill="#fffaf0" stroke="#c9b48c" stroke-width="2"/><path d="M-36 2l24-4M-38 7l26-4M6-3l28 5M6 2l30 5" stroke="#8fa3a6" stroke-width="1.8"/></g>',
  kalemler: '<g transform="translate(230 280)" stroke-linecap="round"><path d="M-46 2L-12-4" stroke="#3f7fc0" stroke-width="9"/><path d="M-12-4l7-1" stroke="#1f4f86" stroke-width="4"/><path d="M-34 12H4" stroke="#d2553e" stroke-width="9"/><path d="M4 12h7" stroke="#8c2f1f" stroke-width="4"/><path d="M22-4l10 2M26 13l10-2" stroke="#2c211e" stroke-width="9"/><path d="M22-4l10 2" stroke="#3f7fc0" stroke-width="8"/><path d="M26 13l10-2" stroke="#d2553e" stroke-width="8"/></g>',
  slayt: '<g transform="translate(228 276)"><path d="M-34-34H34V6H-34z" fill="#2d3b45"/><path d="M-29-29H29V1H-29z" fill="#fffaf0"/><path d="M-21-15H-3V-5H-21z" fill="none" stroke="#a9b5b0" stroke-width="2" stroke-dasharray="4 3"/><path d="M4-15h18M4-9h12" stroke="#c4cdc8" stroke-width="2.4"/><path d="M-44 8H44L38 15H-38z" fill="#8b99a1"/></g>',
  yaprak: '<g transform="translate(232 278)" fill="#d98a45"><path d="M-22 4Q-14-14 6-8Q0 10-22 4z"/><path d="M12 8Q22-6 38 2Q28 14 12 8z" fill="#c0604c"/></g>',
  top: '<g transform="translate(228 262)"><circle r="21" fill="#dd7a35"/><path d="M-21 0H21M0-21V21M-15-15Q-3 0-15 15M15-15Q3 0 15 15" fill="none" stroke="#6b3214" stroke-width="2.6"/></g>',
  kitap: '<g transform="translate(228 278)"><path d="M-40 4L0-8L42 4L2 18z" fill="#c0604c"/><path d="M-40 4L2 18V22L-40 9zM42 4L2 18V22L42 9z" fill="#f6ead0"/><path d="M18-3L30 16l-6-1-3 5-9-16z" fill="#e0b04b"/></g>',
  cay: '<g transform="translate(228 280)"><ellipse cy="8" rx="50" ry="9" fill="#b9c1c4"/><ellipse cy="6" rx="44" ry="7" fill="#dfe4e4"/><g id="bt-bardak"><path d="M-30-24H-10Q-14-14-11-4Q-13 6-20 6Q-27 6-29-4Q-26-14-30-24z" fill="#fff" fill-opacity=".7" stroke="#fff" stroke-width="1.6"/><path d="M-28.500-19H-11.500Q-14-13-12-4Q-14 4-20 4Q-26 4-28-4Q-26-13-28.500-19z" fill="#a63f22"/></g><use href="#bt-bardak" x="40"/></g>',
  telefon: '<g transform="translate(232 280)"><path d="M-26 0L18-8L30 3L-14 12z" fill="#1f2a33"/><path d="M-20 0.500L16-6L24 2.500L-12 9.500z" fill="#4a5f6b"/></g>',
  tebesir: '<g transform="translate(230 279)"><path d="M-40-2H0V12H-40z" fill="#7f5a97"/><path d="M-40-12H-4V-2H-40z" fill="#4e8a80"/><path d="M10 9l26-6" stroke="#fffaf0" stroke-width="7" stroke-linecap="round"/><path d="M14-6l16 4" stroke="#eebc55" stroke-width="6" stroke-linecap="round"/></g>'
};
function onMasa(yer) { var dis = /durak|bahce|saha|park|bos/.test(yer); return '<path d="M0 270H480V304H0z" fill="' + (dis ? '#d8cbb0' : '#a8754a') + '"/><path d="M0 270H480V277H0z" fill="' + (dis ? '#ece2cb' : '#c08d5e') + '"/>' + (dis ? '<path d="M70 278V304M210 278V304M350 278V304" stroke="#b9ab8e" stroke-width="3"/>' : '<path d="M20 290q90-8 180 0t260-2" fill="none" stroke="#8f6039" stroke-width="2"/>'); }

/* ---------- Kapak ---------- */
var KAPAK = (function () {
  function parca(y, c) { return '<path d="M0 ' + y + 'h30q-4 9 6 9t6-9h54v26H42q4 9-6 9t-6-9H0z" fill="' + c + '" stroke="#5b3a20" stroke-width="1.6" stroke-linejoin="round"/>'; }
  return '<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#e5cfa9"/><path d="M0 0H320V20H0z" fill="#c9a874"/><g stroke="#a98757" stroke-width="3" stroke-linecap="round"><path d="M34 20v22M286 20v18M262 20v14"/></g><path d="M24 40h20v9H24z" fill="#6b767a"/><path d="M279 37h14l-4 26h-6z" fill="#b9596a"/><path d="M255 33h14v26h-14z" fill="#4e8a80"/>' +
    '<g transform="translate(62 100) scale(.62)">' + kisi(KISILER.elif, Object.assign({}, DURUS.dinler, { fx: 8, eg: 3, ag: 3, sdx: -76, sdy: 84, sex: -40, sey: 96, gdx: 78, gdy: 84, gex: 104, gey: 62 })) + '</g>' +
    '<g transform="translate(260 100) scale(.62)">' + kisi(KISILER.kerem, DURUS.acik) + '</g>' +
    '<path d="M108 24H212Q224 24 224 36V118Q224 130 212 130H134L112 144L116 130H108Q96 130 96 118V36Q96 24 108 24z" fill="#fffaf0" stroke="#5b3a20" stroke-width="2.4"/><g transform="translate(112 34)">' + parca(56, '#b9d49b') + parca(28, '#f2bd8c') + parca(0, '#a9d0dc') + '<g stroke="#5b3a20" stroke-width="3" stroke-linecap="round" opacity=".55"><path d="M52 13h32M10 13h12M52 41h22M10 41h12M10 69h60"/></g></g>' +
    '<path d="M0 148H320V180H0z" fill="#a8754a"/><path d="M0 148H320V155H0z" fill="#c08d5e"/><path d="M10 170q70-7 150 0t150-2" fill="none" stroke="#8f6039" stroke-width="2"/><g fill="#e8cf9f"><path d="M150 160q8-6 14 0q-6 6-14 0zM182 164q6-5 12 0q-6 5-12 0z"/></g></svg>';
})();

DO.atolye.ekle({
  id: 'ben-dili', ad: 'Ben Dili Tezgâhı', oda: 'anla', ikon: 'hammer', sure: '4 dk', sira: 2, kapak: KAPAK,
  ozet: 'Suçlayan bir cümleyi üç parçayla yeniden kur, karşındakini izle.',
  kur: function (kok, a) {
    var el = a.el, kayit = a.yukle({}) || {}, denenen = Array.isArray(kayit.denenen) ? kayit.denenen : [];
    var d = null, secim = [null, null, null], sira = [], aktif = 0, soylendi = false, ilkGoster = false, kendi = false, dolasim = 0;
    var kullanilan = [], sonTemiz = '', temizler = [], simdi = Object.assign({}, DURUS.kapali), parmak = 1, animDur = null;

    /* ----- İskelet ----- */
    kok.append(el('p', { class: 'giris' }, 'Aynı derdi anlatmanın birden çok yolu var. İlk cümlenin nasıl duyulduğuna bak, sonra üç parçayla yenisini kur. Her adımdaki parçalardan biri suçlama ya da tahmin taşır; onu seçersen ne değiştiğini de görürsün.'));
    var baslik = el('h3', { tabindex: '-1', class: 'bt-baslik' }), anlat = el('p', { class: 'bt-anlat' });
    var balonSen = el('div', { class: 'bt-balon bt-sen' }), balonO = el('div', { class: 'bt-balon bt-o' });
    var cizim = el('div', { class: 'bt-cizim' }), sahne = el('div', { class: 'bt-sahne' }, [balonSen, balonO, cizim]);
    var tezgah = el('section', { class: 'bt-tezgah', 'aria-label': 'Cümle tezgâhı' });
    var durum = el('p', { class: 'gizli-metin', role: 'status' });
    var raf = el('div', { class: 'bt-raf' }), sayac = el('p', { class: 'kucuk soluk' });
    kok.append(el('div', { class: 'bt-ust' }, [baslik, anlat]), el('div', { class: 'bt-is' }, [sahne, tezgah]), durum, el('section', { class: 'bt-durumlar' }, [el('h4', {}, 'Başka bir durum seç'), sayac, raf]));

    /* ----- Konuşma balonu: suçlayan cümlede köşeli, yenisinde yuvarlak ----- */
    function balonYaz(b, kim, metin, sivri) {
      b.hidden = !metin; if (!metin) return; b.dataset.sivri = sivri ? '1' : '';
      b.replaceChildren(el('p', {}, [el('span', { class: 'bt-kim' }, kim), metin])); balonCiz(b);
    }
    function balonCiz(b) {
      if (b.hidden || !b.offsetWidth) return; var eski = b.querySelector('svg'); if (eski) eski.remove();
      var w = b.offsetWidth, h = b.offsetHeight, sag = b === balonO, kx = sag ? w * .62 : Math.min(74, w * .24), ux = sag ? kx - 6 : kx - 14, yol;
      if (b.dataset.sivri) {
        var n = Math.max(6, Math.round(w / 22)), m = Math.max(3, Math.round(h / 22)), i, P = [];
        for (i = 0; i <= n; i++) P.push([w * i / n, i % 2 ? 7 : 1]);
        for (i = 1; i < m; i++) P.push([w - (i % 2 ? 7 : 1), h * i / m]);
        for (i = n; i >= 0; i--) { var x = w * i / n; if (Math.abs(x - kx) < w / n / 2 + 1) P.push([kx + 12, h - 5], [ux, h + 20], [kx - 10, h - 5]); else P.push([x, i % 2 ? h - 7 : h - 1]); }
        for (i = m - 1; i > 0; i--) P.push([i % 2 ? 7 : 1, h * i / m]);
        yol = 'M' + P.map(function (p) { return y1(p[0]) + ' ' + y1(p[1]); }).join('L') + 'z';
      } else yol = 'M20 2H' + (w - 20) + 'Q' + (w - 2) + ' 2 ' + (w - 2) + ' 20V' + (h - 20) + 'Q' + (w - 2) + ' ' + (h - 2) + ' ' + (w - 20) + ' ' + (h - 2) + 'H' + y1(kx + 13) + 'Q' + y1(kx + 4) + ' ' + (h + 12) + ' ' + y1(ux) + ' ' + (h + 20) + 'Q' + y1(kx - 6) + ' ' + (h + 8) + ' ' + y1(kx - 9) + ' ' + (h - 2) + 'H20Q2 ' + (h - 2) + ' 2 ' + (h - 20) + 'V20Q2 2 20 2z';
      b.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><path d="' + yol + '"/></svg>');
    }
    if (window.ResizeObserver) { var gozcu = new ResizeObserver(function () { balonCiz(balonSen); balonCiz(balonO); }); gozcu.observe(sahne); a.kapaninca(function () { gozcu.disconnect(); }); }

    /* ----- Sahne ----- */
    var gKisi, gSen, kisiK, telefonda;
    function sahneKur(yer, k, esya, etiket) {
      kisiK = k; telefonda = false; sahne.style.backgroundColor = DUVAR[yer];
      cizim.innerHTML = '<svg viewBox="0 0 480 300" role="img"><rect width="480" height="300" fill="' + DUVAR[yer] + '"/>' + YER[yer]() + '<g class="bt-kisi" transform="' + kisiKonum(k) + '"></g>' + onMasa(yer) + (ESYA[esya] ? '<g class="bt-esya">' + ESYA[esya] + '</g>' : '') + '<g class="bt-ben"></g></svg>';
      cizim.firstChild.setAttribute('aria-label', etiket); gKisi = cizim.querySelector('.bt-kisi'); gSen = cizim.querySelector('.bt-ben');
    }
    function durusCiz() { gKisi.innerHTML = kisi(kisiK, simdi, telefonda); gSen.innerHTML = konusan(parmak); }
    function durus(ad, p, hemen) {
      if (animDur) animDur(); animDur = null;
      var esya = cizim.querySelector('.bt-esya'); telefonda = !!d && d.esya === 'telefon' && ad === 'kapali'; if (esya && d && d.esya === 'telefon') esya.style.display = telefonda ? 'none' : '';
      var bas = Object.assign({}, simdi), hedef = DURUS[ad], p0 = parmak;
      if (hemen || a.sakin) { simdi = Object.assign({}, hedef); parmak = p; durusCiz(); return; }
      animDur = a.kare(function (t) { var k = Math.min(1, t / .75), e = k * k * (3 - 2 * k); Object.keys(hedef).forEach(function (n) { simdi[n] = bas[n] + (hedef[n] - bas[n]) * e; }); parmak = p0 + (p - p0) * e; durusCiz(); return k < 1; });
    }
    var DURUS_SOZ = { kapali: 'kollarını kavuşturmuş, başını çevirmiş', karisik: 'elini ensesine götürmüş, tam ikna olmamış görünüyor', acik: 'sana dönmüş, elini açmış', dinler: 'seni dinliyor' };
    function sahneEtiketi(ad) { cizim.firstChild.setAttribute('aria-label', (d ? d.ad : 'Karşındaki kişi') + ' ' + DURUS_SOZ[ad] + '.'); }

    /* ----- Parçalar ----- */
    function parca(yuva, i) {
      if (i == null) return null; var p = [d.A, d.B, d.C][yuva][i];
      return typeof p === 'string' ? { metin: p.toLocaleLowerCase('tr'), duygu: p } : { metin: p[0], yanit: p[1], not: p[2] };
    }
    function cumle() { var p = secim.map(function (s, i) { return parca(i, s); }); return p[0].metin + ' ' + p[1].metin + ' hissediyorum. ' + p[2].metin + ' isterim.'; }
    function karistir(n) { var l = [], i, j, t; for (i = 0; i < n; i++) l.push(i); for (i = n - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
    function yuvaDugmesi(i) {
      var p = parca(i, secim[i]), yuk = soylendi && p && p.not;
      return el('button', { type: 'button', class: 'bt-yuva' + (p ? ' dolu' : '') + (yuk ? ' yuklu' : ''), 'data-y': i, 'aria-current': aktif === i ? 'true' : null, 'aria-label': SORU[i] + ' ' + (p ? p.metin + ' ' + SON[i] + '. Değiştirmek için seç.' : '… ' + (SON[i] || 'olunca') + '. Boş yuva, parça seçmek için seç.'), onclick: function () { aktif = i; tezgahCiz(); odakla('.bt-parca'); } },
        [el('small', {}, SORU[i]), ' ', el('span', {}, p ? p.metin + (SON[i] ? ' ' + SON[i] : '') : '…' + (SON[i] ? ' ' + SON[i] : ' olunca')), yuk ? el('em', {}, 'Bu parçaya bir daha bak') : null]);
    }
    function odakla(s) { var h = tezgah.querySelector(s); if (h) h.focus({ preventScroll: true }); }
    function sec(yuva, i) {
      secim[yuva] = i; if (soylendi) { soylendi = false; ilkGoster = false; }
      var bos = secim.indexOf(null); aktif = bos < 0 ? null : bos; tezgahCiz(yuva);
      if (aktif == null) { durum.textContent = 'Cümlen: ' + cumle(); odakla('.bt-soyle'); } else { durum.textContent = SORU[aktif] + ' ' + SORU_ACIK[aktif]; odakla('.bt-parca'); }
    }
    function tezgahCiz(yeni) {
      var ray = el('div', { class: 'bt-ray' }, [0, 1, 2].map(yuvaDugmesi)), alt; if (yeni != null && !a.sakin) ray.children[yeni].classList.add('oturdu');
      if (aktif != null) {
        var l = [d.A, d.B, d.C][aktif];
        alt = el('div', { class: 'bt-tepsi', role: 'group', 'aria-label': SORU[aktif] }, [el('p', { class: 'bt-yonerge' }, SORU_ACIK[aktif]), el('div', { class: 'bt-parcalar' }, sira[aktif].map(function (i) {
          var p = parca(aktif, i), ad = p.duygu, y = aktif;
          return el('button', { type: 'button', class: 'bt-parca', 'data-i': i, 'aria-pressed': String(secim[y] === i), 'data-kume': ad ? DO.duygu(ad).kume : null, onclick: function () { sec(y, i); } }, [ad ? el('span', { class: 'nokta', 'aria-hidden': 'true' }) : null, ad || p.metin]);
        }))]);
        if (l.length > 3) alt.classList.add('duygulu');
      } else if (!soylendi) alt = el('div', { class: 'bt-tepsi' }, [el('p', { class: 'bt-yonerge' }, 'Değiştirmek istediğin parçaya dokunabilirsin.'), el('button', { type: 'button', class: 'dugme bt-soyle', onclick: soyle }, [a.ikon('message-circle'), d.id === 'parmak' ? 'Sevgi Öğretmen’e söyle' : 'Cümleyi söyle'])]);
      else alt = sonucCiz();
      tezgah.replaceChildren(ray, alt);
    }

    /* ----- Söyleyince ----- */
    function yuklu() { return secim.map(function (s, i) { return parca(i, s); }).filter(function (p) { return p.not; }); }
    function yanit(y) { return y.length ? y[0].yanit : DUYDU[parca(1, secim[1]).duygu] + ' ' + parca(2, secim[2]).yanit; }
    function durusAdi(y) { return y.length > 1 ? 'kapali' : y.length ? 'karisik' : 'acik'; }
    function soyle() {
      var y = yuklu(), c = cumle(), du = parca(1, secim[1]).duygu; soylendi = true; dolasim++; if (!y.length) { sonTemiz = c; if (temizler.indexOf(d.id) < 0) temizler.push(d.id); }
      if (du && kullanilan.indexOf(du) < 0) kullanilan.push(du);
      if (denenen.indexOf(d.id) < 0) { denenen.push(d.id); a.kaydet({ denenen: denenen }); rafCiz(); }
      balonYaz(balonSen, 'Sen', c, false); balonYaz(balonO, d.ad, '', false); tezgahCiz(); odakla('.bt-sonuc');
      var r = sahne.getBoundingClientRect(), g = kok.parentNode.getBoundingClientRect(); if (r.top < g.top || r.bottom + 100 > g.bottom) sahne.parentNode.scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' });
      var kim = d; a.sonra(function () { if (d !== kim || !soylendi) return; goster(false); durum.textContent = d.ad + ': ' + yanit(y) + ' ' + tezgah.querySelector('.bt-sonuc').textContent; }, a.sakin ? 0 : 550);
    }
    function goster(ilk, hemen) {
      ilkGoster = ilk; var y = ilk ? null : yuklu(), ad = ilk ? 'kapali' : durusAdi(y);
      balonYaz(balonSen, 'Sen', ilk ? d.sen : cumle(), ilk); balonYaz(balonO, d.ad, ilk ? d.tepki : yanit(y), ad === 'kapali'); durus(ad, ilk ? 1 : 0, hemen); sahneEtiketi(ad);
    }
    function sonucCiz() {
      var y = yuklu(), not = el('div', { class: 'bt-sonuc', tabindex: '-1' }), yi = secim.findIndex(function (s, i) { return parca(i, s).not; });
      not.append(el('p', { class: 'bt-karar' }, y.length ? [a.ikon('lightbulb'), y.length > 1 ? y.length + ' parçaya bir daha bak' : 'Bir parçaya bir daha bak'] : [a.ikon('circle-check'), 'Suçlama yok: olan, duygun ve isteğin açık']));
      if (!y.length) { not.append(el('p', {}, YUMUSAK[(DURUM.indexOf(d) + dolasim) % YUMUSAK.length].replace('{ad}', d.ad))); if (d.ek) not.append(el('p', {}, d.ek)); }
      else y.forEach(function (p) { not.append(el('p', {}, [el('strong', {}, '“' + p.metin + '” '), p.not])); });
      var kars = el('button', { type: 'button', class: 'dugme ikincil', 'aria-pressed': 'false', onclick: function () { goster(!ilkGoster); kars.setAttribute('aria-pressed', String(ilkGoster)); kars.lastChild.textContent = ilkGoster ? 'Yeni cümleye dön' : 'İlk cümleyle karşılaştır'; durum.textContent = d.ad + ': ' + balonO.textContent.replace(d.ad, ''); } }, [a.ikon('arrow-left-right'), el('span', {}, 'İlk cümleyle karşılaştır')]);
      return el('div', { class: 'bt-tepsi' }, [not, el('div', { class: 'at-dugmeler' }, [y.length ? el('button', { type: 'button', class: 'dugme bt-degis', onclick: function () { aktif = yi; tezgahCiz(); durum.textContent = SORU[yi] + ' ' + SORU_ACIK[yi]; odakla('.bt-parca'); } }, [a.ikon('rotate-ccw'), 'Parçayı değiştir']) : null, el('button', { type: 'button', class: 'dugme bt-ileri' + (y.length ? ' ikincil' : ''), onclick: sonraki }, ['Sonraki durum', a.ikon('arrow-right')]), kars, el('button', { type: 'button', class: 'dugme ikincil bt-bitir', onclick: bitir }, 'Burada bitir')])]);
    }
    function sonraki() { var i = DURUM.indexOf(d), n, j; for (n = 1; n <= DURUM.length; n++) { j = DURUM[(i + n) % DURUM.length]; if (denenen.indexOf(j.id) < 0) break; } if (n > DURUM.length) j = DURUM[(i + 1) % DURUM.length]; ac(j, true); }
    function bitir() {
      var n = temizler.length;
      a.bitir({ baslik: 'Tezgâhtan kalkmadan', metin: (n ? 'Bugün ' + n + ' durumda suçlamasız bir cümle kurdun. ' : 'Bugün parçaları denedin. Suçlamasız bir cümle kurmak için durumlardan birine yeniden dönebilirsin. ') + 'Kalıbı aklında tut: “… olunca … hissediyorum. … isterim.” Ben dili karşındakinin mutlaka yumuşayacağı anlamına gelmez. Senin ne yaşadığını açıkça duyma şansı verir; onun da anlatacakları olabilir.' + (sonTemiz ? ' Kurduğun cümle: “' + sonTemiz + '”' : ''), duygular: kullanilan.slice(-3), not: sonTemiz });
    }

    /* ----- Durum aç ----- */
    function bitisiKaldir() { var b = kok.querySelector('.at-bitis'); if (b) b.remove(); }
    function ac(yeni, odak) {
      bitisiKaldir(); durum.textContent = ''; kendi = false; d = yeni; secim = [null, null, null]; aktif = 0; soylendi = false; sira = [karistir(3), karistir(3).concat(3), karistir(3)];
      if (Math.random() < .5) sira[1] = [sira[1][0], 3, sira[1][1], sira[1][2]];
      baslik.textContent = d.baslik; anlat.textContent = d.anlat;
      sahneKur(d.yer, KISILER[d.kisi], d.esya, ''); goster(true, true); tezgahCiz(); rafCiz(); if (odak) yukari();
    }
    function yukari() { baslik.focus({ preventScroll: true }); baslik.scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' }); }

    /* ----- Kendi cümlen ----- */
    var KIME = [['Arkadaşıma', 'kerem'], ['Kardeşime', 'umut'], ['Evden bir büyüğe', 'baba'], ['Öğretmenime', 'ogretmen']];
    function kendiAc() {
      bitisiKaldir(); durum.textContent = ''; kendi = true; d = null; baslik.textContent = 'Kendi cümlen'; anlat.textContent = 'Söylemekte zorlandığın küçük bir konu düşün. Yazdıkların sen deftere eklemedikçe saklanmaz.';
      sahneKur('bos', KISILER.kerem, '', ''); durus('dinler', 0, true); sahneEtiketi('dinler');
      var olunca = el('textarea', { class: 'alan', id: 'bt-olunca', rows: '2', maxlength: '160', placeholder: 'Sözüm yarıda kaldığında' }), istek = el('textarea', { class: 'alan', id: 'bt-istek', rows: '2', maxlength: '160', placeholder: 'Cümlem bitene kadar beklemeni' });
      var kume = {}; DO.duygular.forEach(function (x) { (kume[x.kume] = kume[x.kume] || []).push(x.ad); });
      var duygu = el('select', { class: 'alan', id: 'bt-duygu' }, [el('option', { value: '' }, 'Bir duygu seç')].concat(Object.keys(kume).map(function (k) { return el('optgroup', { label: DO.kumeler[k] }, kume[k].map(function (ad) { return el('option', { value: ad }, ad); })); })));
      var ipucu = el('p', { class: 'bt-sonuc', role: 'status' }), hazir = el('button', { type: 'button', class: 'dugme bt-hazir', disabled: true, onclick: function () {
        a.bitir({ baslik: 'Cümlen hazır', metin: 'Söylemek için ikinizin de acele etmediği bir an seçebilirsin. Karşındaki hemen yanıt vermeyebilir ya da kendi tarafını anlatmak isteyebilir. Konu tek başına taşıyamayacağın kadar ağırsa güvendiğin bir yetişkinle konuşabilirsin.', duygular: [duygu.value], not: metin() });
      } }, 'Cümlem hazır');
      function duzelt(s, son) { s = s.trim().replace(/\s+/g, ' ').replace(/[.,;!…]+$/, ''); if (son) s = s.replace(new RegExp('\\s+(?:' + son + ')$', 'i'), ''); return s ? s.charAt(0).toLocaleUpperCase('tr') + s.slice(1) : ''; }
      function metin() { var o = duzelt(olunca.value), i = duzelt(istek.value, 'isterim|istiyorum'), g = duygu.value.toLocaleLowerCase('tr'); return (o || '… olunca') + ' ' + (g || '…') + ' hissediyorum. ' + (i || '…') + ' isterim.'; }
      function yenile() {
        var tamam = olunca.value.trim() && duygu.value && istek.value.trim(), s = (olunca.value + ' ' + istek.value).toLocaleLowerCase('tr').split(/[^a-zçğıöşüâîû]+/), genel = ['hep', 'hiç', 'sürekli', 'asla', 'daima', 'yine'].find(function (x) { return s.indexOf(x) >= 0; });
        balonYaz(balonSen, 'Sen', metin(), false); hazir.disabled = !tamam;
        var o = duzelt(olunca.value).toLocaleLowerCase('tr');
        var m = /^sen(in)?\s/.test(o) ? 'İlk parça “sen” diye başlıyor. Karşındakini değil, olanı anlatmayı dene: “Sen geç kalıyorsun” yerine “Yarım saat beklediğimde”.'
          : genel ? 'Cümlende “' + genel + '” geçiyor. Yerine son yaşanan anı koyarsan ne anlattığın daha açık olabilir.'
          : o && !/(nca|nce|ünce|unca|nda|nde|ken|ığımda|iğimde)$/.test(o) ? 'İlk parçayı “olunca”, “geldiğinde”, “konuşurken” gibi bitirirsen cümle daha kolay bağlanır.'
          : tamam ? 'Bir de içinden oku. Bu cümleyi sen duysaydın sana nasıl gelirdi?' : 'Üç parçayı da doldurunca cümlen balonda tamamlanır.';
        if (ipucu.textContent !== m) ipucu.textContent = m;
      }
      [olunca, istek].forEach(function (t) { t.addEventListener('input', yenile); }); duygu.addEventListener('change', yenile);
      function satir(no, id, ad, alan, son) { return el('div', { class: 'bt-satir', 'data-y': no }, [el('label', { for: id }, ad), alan, son ? el('span', { class: 'bt-son' }, son) : null]); }
      var kime = el('fieldset', { class: 'bt-kime' }, [el('legend', {}, 'Kime söyleyeceksin?')].concat(KIME.map(function (k, i) { return el('label', {}, [el('input', { type: 'radio', name: 'bt-kime', value: k[1], checked: i === 0, onchange: function () { sahneKur('bos', KISILER[k[1]], '', ''); durus('dinler', 0, true); sahneEtiketi('dinler'); } }), el('span', {}, k[0])]); })));
      tezgah.replaceChildren(kime, el('div', { class: 'bt-form' }, [satir(0, 'bt-olunca', SORU[0], olunca), satir(1, 'bt-duygu', SORU[1], duygu, 'hissediyorum'), satir(2, 'bt-istek', SORU[2], istek, 'isterim')]), ipucu, hazir);
      a.guvenli(olunca); a.guvenli(istek); balonYaz(balonO, '', '', false); yenile(); rafCiz(); yukari();
    }

    /* ----- Durum rafı ----- */
    function rafCiz() {
      sayac.textContent = 'Denediğin durum: ' + DURUM.filter(function (x) { return denenen.indexOf(x.id) >= 0; }).length + ' / ' + DURUM.length;
      raf.replaceChildren.apply(raf, DURUM.map(function (x) {
        var yuz = el('span', { class: 'bt-yuz', 'aria-hidden': 'true' }), oldu = denenen.indexOf(x.id) >= 0;
        yuz.innerHTML = '<svg viewBox="-54 -112 108 108"><rect x="-54" y="-112" width="108" height="108" fill="' + DUVAR[x.yer] + '"/>' + kisi(KISILER[x.kisi], DURUS.dinler) + '</svg>';
        return el('button', { type: 'button', class: 'bt-durum', 'data-id': x.id, 'aria-current': d === x ? 'true' : null, onclick: function () { ac(x, true); } }, [yuz, el('span', {}, [x.baslik, oldu ? el('small', {}, 'Denedin') : null])]);
      }).concat(el('button', { type: 'button', class: 'bt-durum bt-kendi', 'aria-current': kendi ? 'true' : null, onclick: kendiAc }, [el('span', { class: 'bt-yuz', 'aria-hidden': 'true' }, a.ikon('pencil-line')), el('span', {}, 'Kendi cümlen')])));
    }
    ac(DURUM.find(function (x) { return denenen.indexOf(x.id) < 0; }) || DURUM[Math.floor(Math.random() * DURUM.length)], false);
  }
});
