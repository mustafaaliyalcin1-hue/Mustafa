// ÇALIŞMA KÂĞIDI ÜRETİCİ: sekiz tür A4 kâğıt, seçilen duygulardan svg olarak dizilir; aynı kâğıt no aynı dizilimi verir.
var KAPAK = '<svg viewBox="0 0 320 180"><path fill="#1f5c55" d="M0 0h320v180H0z"/><path d="M0 30h320M0 60h320M0 90h320M0 120h320M0 150h320M30 0v180M60 0v180M90 0v180M120 0v180M150 0v180M180 0v180M210 0v180M240 0v180M270 0v180M300 0v180" stroke="#34766d" stroke-width="1"/>' +
  '<g transform="rotate(-13 90 110)"><path fill="#143f3b" opacity=".5" d="M44 34h104v146H44z"/><path fill="#f3ead6" d="M40 30h104v146H40z"/><path fill="none" stroke="#1f5c55" stroke-width="2" d="M56 62h72v72H56zM56 80h72M56 98h72M56 116h72M74 62v72M92 62v72M110 62v72"/><path stroke="#e8a33d" stroke-width="11" stroke-linecap="round" opacity=".6" d="M65 71h36M65 89l36 36"/><path stroke="#1f5c55" stroke-width="5" stroke-linecap="round" d="M56 47h44"/></g>' +
  '<g transform="rotate(10 236 110)"><path fill="#143f3b" opacity=".5" d="M188 26h104v150H188z"/><path fill="#f7f0de" d="M184 22h104v150H184z"/><path stroke="#1f5c55" stroke-width="5" stroke-linecap="round" d="M200 40h40"/><path fill="none" stroke="#8fa69f" stroke-width="2" d="M200 58v64h74M200 90h74"/><path fill="none" stroke="#d9603b" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" d="M208 74l14 26 14 12 14-28 16-18"/><g fill="#d9603b"><circle cx="208" cy="74" r="4"/><circle cx="222" cy="100" r="4"/><circle cx="236" cy="112" r="4"/><circle cx="250" cy="84" r="4"/><circle cx="266" cy="66" r="4"/></g></g>' +
  '<path fill="#143f3b" opacity=".5" d="M110 18h108v154H110z"/><path fill="#fffdf6" d="M106 12h108v154H106z"/><path stroke="#1f5c55" stroke-width="6" stroke-linecap="round" d="M122 32h48"/><path stroke="#c4cfca" stroke-width="3" stroke-linecap="round" d="M122 45h72"/>' +
  '<g stroke-width="2.6" stroke-linecap="round" fill="none"><path stroke="#257de0" d="M150 66l28 26"/><path stroke="#f47230" d="M150 92l28 52"/><path stroke="#00b894" d="M150 118l28-52"/><path stroke="#ee7fac" d="M150 144l28-26"/></g><g fill="#dcebe4" stroke="#1f5c55" stroke-width="1.6"><rect x="118" y="59" width="27" height="14" rx="4"/><rect x="118" y="85" width="27" height="14" rx="4"/><rect x="118" y="111" width="27" height="14" rx="4"/><rect x="118" y="137" width="27" height="14" rx="4"/></g><path stroke="#8fa69f" stroke-width="3" stroke-linecap="round" d="M183 63h20M183 70h13M183 89h20M183 96h15M183 115h20M183 122h11M183 141h20M183 148h16"/><g fill="#1f5c55"><circle cx="150" cy="66" r="2.6"/><circle cx="150" cy="92" r="2.6"/><circle cx="150" cy="118" r="2.6"/><circle cx="150" cy="144" r="2.6"/><circle cx="178" cy="66" r="2.6"/><circle cx="178" cy="92" r="2.6"/><circle cx="178" cy="118" r="2.6"/><circle cx="178" cy="144" r="2.6"/></g>' +
  '<path d="M152 4v22a6 6 0 0 0 12 0V9a4 4 0 0 0-8 0v15" fill="none" stroke="#c7d3d6" stroke-width="2.6" stroke-linecap="round"/>' +
  '<g transform="translate(196 156) rotate(-38)"><path fill="#f2b632" d="M14-7h84V7H14z"/><path fill="#d9962a" d="M14 2h84v5H14z"/><path fill="#f3d9b1" d="M0 0l14-7V7z"/><path fill="#33413d" d="M0 0l5-2.5v5z"/><path fill="#b9c6c4" d="M98-7h8V7h-8z"/><path fill="#e47d78" d="M106-7h7q5 0 5 7t-5 7h-7z"/></g></svg>';

/* ---------- Kâğıtların sözleri ----------
   Her duygu: iki boşluklu cümle (#: boşluk), adı söylenmeyen bir durum, akla gelebilecek ikinci duygu, durumdaki ipucu, ikinci durum ve ipucu */
var SOZ = {
  'Kaygı': ['Sıra bana yaklaştıkça içimdeki # büyüdü; ya söyleyeceklerimi unutursam?', 'Annem telefonu açmayınca # duydum, aklıma hep kötü olasılıklar geldi.', 'Ece yarınki sunum için kartlarını dördüncü kez saydı. Işığı kapattı, sonra kalkıp bir daha saydı.', 'Heyecan', 'kalkıp bir daha saydı', 'Mert kitap raporunu sunmadan önce suyundan üç kez içti. Kâğıdının kenarını kıvırıp durdu.', 'kâğıdının kenarını kıvırıp durdu'],
  'Tedirginlik': ['Boş koridorda bir kapı gıcırdayınca üzerime bir # çöktü.', 'Yeni sınıfın kapısında # içinde bekledim, içeride kim var bilmiyordum.', 'Merdivende ışık sönünce Baran durdu. Elini duvardan ayırmadan, sesleri dinleye dinleye çıktı.', 'Merak', 'elini duvardan ayırmadan', 'Yeni mahalledeki parkta İdil salıncağa oturmadı. Önce kenardan çocukları izledi, çantasını kucağından bırakmadı.', 'çantasını kucağından bırakmadı'],
  'Kararsızlık': ['İki kulübün formu da elimdeydi; # yüzünden ikisini de dolduramadım.', 'Dondurmacıda # bitmek bilmedi, sonunda arkadaşım benim yerime seçti.', 'Nil iki kitabı da eline aldı. Birini rafa koydu, geri aldı, sonra öbürünü bıraktı.', 'Merak', 'rafa koydu, geri aldı', 'Okan seçmeli ders formunda bir kutuyu işaretledi, sildi. Formu çantasına koydu: “Yarın veririm.”', 'işaretledi, sildi'],
  'Öfke': ['Sözüm üçüncü kez kesilince # sesime karıştı, sesim istemeden yükseldi.', 'Haksız yere suçlanınca yanaklarım # ile yandı.', 'Yiğit sırasının başkasına verildiğini duyunca topu yere bıraktı. Yumrukları sıkılıydı. “Bu haksızlık,” dedi.', 'Hayal kırıklığı', '“Bu haksızlık”', 'Grup sunumunda İrem’in hazırladığı bölüm ona sorulmadan çıkarılmıştı. İrem defterini sertçe kapattı.', 'defterini sertçe kapattı'],
  'Yalnızlık': ['Kalabalık yemekhanede kimse bana seslenmeyince içime # oturdu.', 'Herkesin bir grubu vardı, benim yanımdaysa yalnızca # vardı.', 'Asya teneffüste telefonuna bakıyor gibi yaptı. Ekran kapalıydı. Yan masadan kahkahalar geliyordu.', 'Utanç', 'ekran kapalıydı', 'Takımlar kurulurken Kaan en sona kaldı. Bağcığını çözüp yeniden bağladı, başını kaldırmadı.', 'en sona kaldı'],
  'Özlem': ['Dedemin köydeki evini düşündükçe içimi # kaplıyor.', 'Taşınan arkadaşımın eski mesajlarını # ile okudum.', 'Ömer, uzakta okuyan ablasının atkısını dolaptan çıkardı, bir süre tuttu, katlayıp aynı yere koydu.', 'Üzüntü', 'bir süre tuttu', 'Defne eski okulunun önünden geçerken yavaşladı. Bahçedeki çınara uzun uzun baktı.', 'uzun uzun baktı'],
  'Üzüntü': ['Kedimiz iki gündür dönmeyince evin içine # çöktü.', 'Son sayfayı # ile kapattım, kahramanın bahçesi artık yoktu.', 'Derya kuruyan çiçeğin saksısını pencereden indirdi. Akşam yemeğinde hiç konuşmadı.', 'Pişmanlık', 'hiç konuşmadı', 'Sena, taşınan komşusuna veda etmeye yetişememişti. Boş balkona baktı, omuzları düştü.', 'omuzları düştü'],
  'Şefkat': ['Kardeşim düşünce yanına çömeldim, saçını # ile okşadım.', 'Yaşlı kadının sesindeki # üşüyen çocuğu rahatlattı.', 'Kerem, ağlayan birinci sınıf öğrencisinin yanına çömeldi. Çantasını taşıdı, adımlarını ona uydurdu.', 'Üzüntü', 'adımlarını ona uydurdu', 'Yağmurda ıslanan yavru kediyi gören Aylin montunu çıkardı. Kediyi sarıp onunla usulca konuştu.', 'usulca konuştu'],
  'Merak': ['Kilitli çekmecenin önünden geçerken # beni her seferinde durduruyordu.', 'İçimdeki # öyle büyüktü ki kitabın sonunu görmeden uyuyamadım.', 'İpek kutuyu sallayıp dinledi. Kapağın aralığından bakmaya çalıştı, üstündeki yazıyı iki kez okudu.', 'Heyecan', 'aralığından bakmaya çalıştı', 'Efe karınca sırasını yuvaya kadar izledi. Yere çöküp büyüteciyle baktı, zilin çaldığını duymadı.', 'zilin çaldığını duymadı'],
  'Heyecan': ['Gezi sabahı # beni alarmdan bir saat önce uyandırdı.', 'Perde açılmadan önce # yüzünden yerimde duramıyordum, bir an önce sahneye çıkmak istiyordum.', 'Can sabah yedide ayakkabılarını giymiş, kapının önünde bekliyordu. Otobüs dokuzda kalkacaktı.', 'Kaygı', 'otobüs dokuzda kalkacaktı', 'Maça iki saat vardı ama Lale formasını çoktan giymişti. Durmadan saate bakıyordu.', 'durmadan saate bakıyordu'],
  'Hayret': ['Sessiz Deniz şarkıya başlayınca salonu bir # sardı, böyle bir sesi kimse beklemiyordu.', 'Perdeyi açınca # ile kalakaldım: Bütün sokak bembeyazdı.', 'Zehra gözlerini kırpıştırdı. Dün boş olan duvarda kocaman bir balina vardı. “Bu ne zaman oldu?” dedi.', 'Hayranlık', '“Bu ne zaman oldu?”', 'Sihirbaz boş şapkadan bir güvercin çıkardı. Cem’in ağzı açık kaldı: “Nasıl yani?”', '“Nasıl yani?”'],
  'Utanç': ['Öğretmene yanlışlıkla “anne” deyince yüzüme # yayıldı.', 'Herkes dönüp bana bakınca # yüzünden başımı kaldıramadım.', 'Arda koşarken tökezleyip düştü. Canı yanmamıştı ama herkes ona bakınca kapüşonunu başına çekti.', 'Öfke', 'kapüşonunu başına çekti', 'Arkadaşı, Beren’in eski bir fotoğrafını gruba gönderdi. Beren kıpkırmızı oldu, telefonu ters çevirdi.', 'kıpkırmızı oldu'],
  'Suçluluk': ['Bardağı ben kırmıştım ama kardeşimi gösterdim; bütün akşam # peşimi bırakmadı.', 'Arkadaşımın sırrını ağzımdan kaçırınca içimi # kapladı.', 'Melis, ablasının kalemini kaybettiğini söylemedi. Ablası kalemi ararken onunla göz göze gelmemeye çalıştı.', 'Kaygı', 'göz göze gelmemeye çalıştı', 'Tolga topla saksıyı devirmişti, kimse görmedi. Annesi saksıyı sorunca tabağına baktı, yutkundu.', 'tabağına baktı, yutkundu'],
  'Pişmanlık': ['O mesajı gönderdiğim an # başladı; önce bir soluk alabilirdim.', '“Keşke gelseydim,” derken sesinde # vardı.', 'Eren yazdığı mesajı yeniden okudu. “Silebilsem,” diye mırıldandı, parmağı ekranın üstünde kaldı.', 'Suçluluk', '“Silebilsem”', 'Zeynep kardeşine bağırıp odasına gitti. Az sonra kardeşinin kapısını tıklattı: “Öyle demek istemedim.”', '“Öyle demek istemedim.”'],
  'Kıskançlık': ['En yakın arkadaşım başkasıyla gülüşünce içimde bir # kıpırdadı.', 'Ablam övülürken # duydum, benim çizdiğimi de görsünler istedim.', 'Sude, arkadaşının yeni ekibini anlatışını gülümseyerek dinledi. Sonra sordu: “Benimle de öyle eğleniyor musun?”', 'Yalnızlık', '“Benimle de öyle eğleniyor musun?”', 'Bebek eve gelince herkes beşiğin başına toplandı. Alp çizdiği resmi masaya bıraktı, kimse bakmayınca geri aldı.', 'kimse bakmayınca geri aldı'],
  'Hayal kırıklığı': ['Listede adımı göremeyince # boğazıma düğümlendi.', 'Paketten beklediğim kitap çıkmayınca # yaşadım.', 'Bora zarfı açtı, içindeki kâğıdı okudu. “Olsun,” dedi ama zarfı buruşturup cebine soktu.', 'Öfke', 'zarfı buruşturup', 'Yağmur yüzünden piknik iptal oldu. Ilgın hazırladığı sepeti mutfağa geri götürdü: “Hep böyle oluyor.”', '“Hep böyle oluyor.”'],
  'Umut': ['Tohum hâlâ çıkmamıştı ama içimde küçük bir # vardı, sulamayı bırakmadım.', '“Yarın bir daha deneriz,” sözü bana # verdi.', 'Elif kurumuş saksıya yine su verdi. “Belki bu hafta,” deyip saksıyı güneşe çevirdi.', 'Şefkat', '“Belki bu hafta”', 'Kedisi kaybolan Deniz her akşam kapının önüne mama koydu. “Yolunu bulur,” dedi.', '“Yolunu bulur”'],
  'Sevinç': ['Kapıda teyzemi görünce # ile boynuna atladım.', 'Kar tatili haberi gelince evin içini # doldurdu.', 'Tuna kapıyı açınca kuzenini gördü. Terliklerini giymeyi unutup merdivene fırladı.', 'Hayret', 'merdivene fırladı', 'Ela listede adını görünce bir an durdu. Sonra yerinde zıpladı, arkadaşına sarıldı.', 'yerinde zıpladı'],
  'Gurur': ['Haftalarca uğraştığım maketi masaya koyarken # duydum.', 'Kardeşim, tek başına okuduğu ilk kitabı bana # ile gösterdi.', 'Naz kendi yaptığı eğri kuş yuvasını ağaca astı. Üç adım geri çekildi, kollarını kavuşturup gülümsedi.', 'Sevinç', 'kollarını kavuşturup gülümsedi', 'Yusuf ilk kez tek başına pişirdiği omleti masaya getirdi. Herkes tadına bakarken dimdik durup bekledi.', 'dimdik durup bekledi'],
  'Rahatlama': ['Son soruyu da yanıtlayınca bedenime bir # yayıldı, omuzlarım indi.', 'Kayıp anahtar cebimden çıkınca evde büyük bir # yaşandı.', 'Emre telefondaki mesajı okudu: “Eve vardık.” Sandalyeye yaslandı, uzun bir soluk verdi.', 'Sevinç', 'uzun bir soluk verdi', 'Dişçiden çıkan Pınar derin bir soluk aldı. “Bitti,” dedi, sıktığı yumruklarını açtı.', 'yumruklarını açtı'],
  'Minnettarlık': ['Hasta olduğumda ödevlerimi getiren arkadaşıma # duyuyorum.', 'Yolda kalınca bize kapısını açan komşuya # ile baktık, bir teşekkür az geldi.', 'Hira, notlarını paylaşan arkadaşının sırasına küçük bir kâğıt bıraktı: “Sen olmasan yetişemezdim.”', 'Sevinç', '“Sen olmasan yetişemezdim.”', 'Yağmurda şemsiyesini paylaşan çocuğa Burak ertesi gün bir elma getirdi. “Dün için,” dedi.', '“Dün için”'],
  'Hayranlık': ['Ustanın elleri öyle çevikti ki onu # ile izledim.', 'Kuzenimin keman çalışına # duyuyorum, ben de öyle çalmak isterdim.', 'Selim, resim yapan kızı izlerken kendi defterini unuttu. “Bunu nasıl yapıyorsun?” dedi.', 'Kıskançlık', '“Bunu nasıl yapıyorsun?”', 'Gizem, abisinin tek seferde çözdüğü küpe baktı. “Bana da öğretir misin?” dedi, gözünü küpten ayırmadı.', 'gözünü küpten ayırmadı']
};
// Duygu çizgisi için küçük öyküler: [an, yükseklik -3..3, olası duygu]
var ANLAR = [
  ['Duru’nun Gezi Günü', [['Duru gezi çantasını hazırladı, iki kez kontrol etti.', 2, 'Heyecan'], ['Okulun önünde izin kâğıdını bulamadı.', -2, 'Kaygı'], ['Öğretmeni “Bekleriz,” dedi. Duru babasını aradı.', -1, 'Umut'], ['Kâğıt geldi ama arkadaşının yanındaki koltuk dolmuştu.', -2, 'Hayal kırıklığı'], ['Ön koltukta şoförün anlattığı yol hikâyelerini dinledi.', 1, 'Merak'], ['Müzede dev iskeletin altında durdu, başını kaldırdı.', 3, 'Hayret'], ['Dönüşte cama yaslanıp uyuyakaldı.', 1, 'Rahatlama']]],
  ['Tepede Bir Uçurtma', [['Poyraz üç akşam uğraşıp uçurtmasını bitirdi.', 2, 'Gurur'], ['Tepede rüzgâr yoktu, uçurtma yerde süründü.', -1, 'Hayal kırıklığı'], ['Yanındaki çocuğun uçurtması havalandı.', -2, 'Kıskançlık'], ['Çocuk gelip “İpini kısa tut,” dedi.', 1, 'Merak'], ['İpi birlikte tuttular, uçurtma bir an yükseldi.', 3, 'Umut'], ['İp koptu, uçurtma kavağa takıldı.', -3, 'Üzüntü'], ['Akşam çocuk yeni bir iple kapıya geldi.', 2, 'Minnettarlık']]],
  ['Işık Masası', [['Ada tiyatroda istediği rolü alamadı, ışıkçı oldu.', -2, 'Hayal kırıklığı'], ['Işık masasındaki düğmeleri tek tek denedi.', 1, 'Merak'], ['Provada yanlış düğmeye bastı, sahne karardı.', -3, 'Utanç'], ['Kuzey güldü: “Karanlık bu sahneye yakıştı.”', 1, 'Rahatlama'], ['Gösteri günü eli düğmenin üstünde bekledi.', -1, 'Kaygı'], ['Işık tam zamanında açıldı, salon sustu.', 3, 'Gurur'], ['Selamda onu da sahneye çağırdılar.', 2, 'Sevinç']]],
  ['Üst Kattaki Piyano', [['Mira’nın en yakın arkadaşı başka şehre taşındı.', -3, 'Üzüntü'], ['Boş dairenin önünden geçerken eski oyunlarını andı.', -2, 'Özlem'], ['Bir sabah o daireden piyano sesi geldi.', 1, 'Merak'], ['Kapıyı çalmak için yukarı çıktı, geri döndü.', -1, 'Kararsızlık'], ['Ertesi gün kapıyı onlar çaldı, ellerinde kek vardı.', 2, 'Hayret'], ['Yeni komşu ona kısa bir parça öğretti.', 3, 'Sevinç'], ['Akşam eski arkadaşını arayıp parçayı dinletti.', 1, 'Özlem']]],
  ['Ortak Ödev', [['Kerem ile Lara eş oldu ama konu seçemediler.', -1, 'Kararsızlık'], ['Lara konuyu tek başına seçip yazmaya başladı.', -2, 'Öfke'], ['Kerem “Ben de buradayım!” dedi, sesi yüksek çıktı.', -3, 'Pişmanlık'], ['Lara kalemi uzattı: “Kapağı sen çizer misin?”', 1, 'Umut'], ['Kerem’in çizdiği fener sınıfı masaya topladı.', 3, 'Gurur'], ['Lara çizime uzun uzun baktı.', 2, 'Hayranlık'], ['Ödevi teslim edip simit almaya gittiler.', 2, 'Rahatlama']]]
];
// Öykü haritasının altı durağı: [ad, öğrenciye soru, anahtardaki yönlendirme]
var DURAK = [
  ['Kahraman', 'Kim? Onu tanıtan küçük bir ayrıntı yaz.', 'Ad yetmez; kahramanın yaptığı ya da söylediği bir şey de yazılabilir.'],
  ['Yer ve zaman', 'Neredeyiz, ne zaman?', 'Yerin duyguya etkisi sorulabilir: Aynı olay başka yerde geçseydi?'],
  ['Başlangıç', 'Her şey nasıl başlıyor?', 'Olay henüz zorlaşmadan önceki durum. İlk paragrafa dönüp bakın.'],
  ['Düğüm', 'Ne zorlaşıyor? Kahraman ne istiyor?', 'Kahramanın isteği ile önündeki engel birlikte yazılır.'],
  ['Dönüm noktası', 'Hangi anda bir şey değişiyor?', 'Bir söz, bir bakış ya da bir karar olabilir. Farklı anlar seçilebilir.'],
  ['Son', 'Başta nasıldı, şimdi nasıl?', 'Sorun çözülmese de duygu değişmiş olabilir. İki duygu birlikte yazılabilir.']
];

/* ---------- Kâğıt çizim araçları (794x1123 = A4, kenar 66) ---------- */
var SOL = 66, SAG = 728, EN = SAG - SOL, DIP = 1034;
var KOYU = '#1d2b28', GRI = '#54645f', CIZGI = '#a3b0ac', ACIK = '#eef4f1', YESIL = '#1f5c55', YANIT = '#a8361a';
var olcek = document.createElement('canvas').getContext('2d');
function kac(m) { return String(m).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function ailesi(oku) { return oku ? 'Literata,Georgia,serif' : 'Lexend,system-ui,sans-serif'; }
function en(m, o) { olcek.textRendering = 'geometricPrecision'; olcek.font = (o.k || 400) + ' ' + (o.b || 15) + 'px ' + ailesi(o.oku); return olcek.measureText(m).width; }
// o: b boy, k kalınlık, oku (kitap yazısı), r renk, hiza
function yaz(x, y, m, o) {
  o = o || {};
  return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="' + (o.b || 15) + '" font-weight="' + (o.k || 400) + '" fill="' + (o.r || KOYU) + '"' + (o.oku ? ' font-family="' + ailesi(1) + '"' : '') + (o.hiza ? ' text-anchor="' + o.hiza + '"' : '') + '>' + kac(m) + '</text>';
}
function yol(d, r, w, ek) { return '<path d="' + d + '" fill="none" stroke="' + (r || CIZGI) + '" stroke-width="' + (w || 1.2) + '" stroke-linecap="round" stroke-linejoin="round" ' + (ek || '') + '/>'; }
function duz(x1, y, x2, r, w) { return yol('M' + x1.toFixed(1) + ' ' + y.toFixed(1) + 'H' + x2.toFixed(1), r, w); }
function dik(x, y, g, h, f, r, ek) { return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + g.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + (f || 'none') + '" stroke="' + (r || 'none') + '" ' + (ek || '') + '/>'; }
function yuvar(x, y, r, f, c) { return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r + '" fill="' + f + '" stroke="' + (c || 'none') + '" stroke-width="1.4"/>'; }
// Metni verilen ene sığdırır; # boşluktur (o.yanit yazılırsa dolu, o.harf ilk harf ipucu)
function blok(x, y, metin, gen, o) {
  o = o || {}; var b = o.b || 15, ara = o.ara || Math.round(b * 1.42), G = o.bosluk || 138, bir = en(' ', o), sat = [[]], w = 0, s = '';
  metin.split(' ').forEach(function (k) { var g = k[0] === '#' ? G + en(k.slice(1), o) : en(k, o), son = sat[sat.length - 1]; if (son.length && w + bir + g > gen) { sat.push([]); son = sat[sat.length - 1]; w = 0; } w += (son.length ? bir : 0) + g; son.push(k); });
  sat.forEach(function (kelimeler, i) {
    var px = x, py = y + i * ara + ara * .5 + b * .36, bek = '';
    // svg yazının başındaki boşluğu yutar, o yüzden konuma eklenir
    function bosalt() { if (bek[0] === ' ') { px += bir; bek = bek.slice(1); } if (bek) { s += yaz(px, py, bek, o); px += en(bek, o); bek = ''; } }
    kelimeler.forEach(function (k, j) {
      if (j) bek += ' ';
      if (k[0] !== '#') { bek += k; return; }
      bosalt();
      s += duz(px + 2, py + 5, px + G - 2, KOYU, 1.2);
      if (o.yanit) s += yaz(px + G / 2, py - 1, o.yanit, { b: b, k: 650, r: YANIT, hiza: 'middle' }); else if (o.harf) s += yaz(px + 6, py - 1, o.harf, { b: b, k: 500, r: GRI });
      px += G; bek = k.slice(1);
    }); bosalt();
  });
  return { s: s, h: sat.length * ara };
}
// Sözcük kutusu: kesik çizgili çerçevede yan yana sözcükler
function kutu(y, baslik, dizi) {
  var o = { b: 15, k: 500 }, x = SOL + 18, yy = y + 30, s = '', bb = en(baslik, { b: 14, k: 650 }) + 20;
  s += yaz(x, yy, baslik, { b: 14, k: 650, r: YESIL }); x += bb;
  dizi.forEach(function (m) { var g = en(m, o); if (x + g > SAG - 14) { x = SOL + 18; yy += 28; } s += yaz(x, yy, m, o); x += g + 26; });
  var h = yy - y + 18; return { s: dik(SOL, y, EN, h, ACIK, YESIL, 'rx="10" stroke-width="1.4" stroke-dasharray="6 5"') + s, h: h + 16 };
}
// Kalan yeri değerlendirir: kâğıtta yazma satırları, anahtarda sınıf sorusu
function alt(c, y, soru, sinif) {
  if (DIP - y < 66) return '';
  var o = blok(SOL, y, c.yanit ? 'Sınıfta konuşmak için: ' + sinif : soru, EN, { b: 15.5, k: c.yanit ? 400 : 500, oku: 1 }), s = o.s, yy = y + o.h + 30, n = 0;
  if (!c.yanit) for (; yy < DIP && n < 7; yy += 33, n++) s += duz(SOL, yy, SAG);
  return s;
}
function karis(d, r) { d = d.slice(); for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; } return d; }
function zar(t) { t = t >>> 0; return function () { t = t + 0x6D2B79F5 | 0; var x = Math.imul(t ^ t >>> 15, 1 | t); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
function kisaIlk(m) { return m.charAt(0).toLocaleUpperCase('tr') + m.slice(1); }

/* ---------- Sözcük avı ızgarası ---------- */
var DOLGU = 'BCÇDFĞHJLMNRŞTVYZEIUÜEIU', YON = [[1, 0], [0, 1], [1, 1], [1, -1]];
function izgara(adlar, r) {
  var soz = adlar.map(function (a) { return { ad: a, h: Array.from(a.toLocaleUpperCase('tr').replace(/\s/g, '')) }; }).sort(function (a, b) { return b.h.length - a.h.length; }), N = Math.max(12, soz[0].h.length);
  for (var tur = 0; tur < 200; tur++) {
    if (tur % 40 === 39) N++;
    var g = Array.from({ length: N }, function () { return Array(N).fill(''); }), ok = soz.every(function (s, sira) {
      for (var d = 0; d < 160; d++) {
        var v = YON[(sira + Math.floor(r() * 3)) % 4], L = s.h.length - 1, x = Math.floor(r() * (N - v[0] * L)), y = Math.floor(r() * (N - Math.abs(v[1]) * L)) + (v[1] < 0 ? L : 0);
        if (s.h.every(function (h, i) { var q = g[y + v[1] * i][x + v[0] * i]; return !q || q === h; })) { s.h.forEach(function (h, i) { g[y + v[1] * i][x + v[0] * i] = h; }); s.yer = [x, y, x + v[0] * L, y + v[1] * L]; return true; }
      } return false;
    });
    if (ok) return { N: N, soz: soz, g: g.map(function (sat) { return sat.map(function (h) { return h || DOLGU[Math.floor(r() * DOLGU.length)]; }); }) };
  }
}

/* ---------- Sekiz tür ----------
   ciz(c): c.y başlangıç, c.d duygu verileri, c.r zar, c.yanit anahtar mı, c.kutu sözcük kutusu; zar çağrıları her iki yüzde aynı sırada yapılır */
var TUR = [
  { id: 'eslestir', ad: 'Eşleştirme', ne: 'Duyguyu tanımına bağla', soz: 'Soldaki duygu adını sağdaki tanımına bir çizgiyle bağla. Emin olamadığında önce en kolay bulduklarını bitir.', sinif: 'Hangi iki tanım birbirine en çok yaklaştı? Aralarındaki fark nerede?', oneri: 'Önce tek başına, sonra sıra arkadaşıyla karşılaştırarak yapmak konuşmayı açar.',
    mini: '<g fill="#cfe3da"><rect x="9" y="22" width="13" height="7" rx="2"/><rect x="9" y="37" width="13" height="7" rx="2"/><rect x="9" y="52" width="13" height="7" rx="2"/></g><path d="M36 24h15M36 28h10M36 39h15M36 43h11M36 54h15M36 58h8" stroke="#8ea19b" stroke-width="2"/><path d="M24 26l9 15M24 41l9 15M24 56l9-30" stroke="#d9603b" stroke-width="1.6"/>',
    ciz: function (c) {
      var n = c.d.length, sag = karis(c.d, c.r), h = Math.min(100, (DIP - 130 - c.y) / n), s = '', yer = {};
      c.d.forEach(function (d, i) { var y = c.y + i * h + h / 2; s += dik(SOL, y - 21, 196, 42, ACIK, YESIL, 'rx="9" stroke-width="1.3"') + yaz(SOL + 16, y + 6, (i + 1) + '.  ' + d.ad, { b: 16, k: 600 }) + yuvar(SOL + 214, y, 4.5, '#fff', KOYU); });
      sag.forEach(function (d, i) { var y = c.y + i * h + h / 2, t = blok(0, 0, d.tanim, 306, { oku: 1, b: 15, ara: 20 }); yer[d.ad] = y; s += yuvar(396, y, 4.5, '#fff', KOYU) + '<g transform="translate(422 ' + (y - t.h / 2).toFixed(1) + ')">' + t.s + '</g>'; if (i) s += duz(422, y - h / 2, SAG, '#dbe3e0', 1); });
      if (c.yanit) c.d.forEach(function (d, i) { s += yol('M' + (SOL + 214) + ' ' + (c.y + i * h + h / 2).toFixed(1) + 'L396 ' + yer[d.ad].toFixed(1), YANIT, 2) + yuvar(SOL + 214, c.y + i * h + h / 2, 4.5, YANIT) + yuvar(396, yer[d.ad], 4.5, YANIT); });
      return s + alt(c, c.y + n * h + 14, 'Bu duygulardan ikisini seç, aynı anda yaşanabilecekleri bir an yaz.', this.sinif);
    } },
  { id: 'bosluk', ad: 'Boşluk doldurma', ne: 'Cümleye yakışan duygu', kutulu: 1, soz: 'Her cümleyi oku ve boşluğa yakışan duygu adını yaz. Bir cümleye başka bir sözcük de yakışıyorsa onu da kenara not et.', sinif: 'Hangi cümleye ikinci bir duygu da yakışıyor? Cümledeki hangi sözcük bunu düşündürüyor?', oneri: 'Yanıtları okurken “Bunu sana hangi sözcük düşündürdü?” diye sorabilirsin.',
    mini: '<rect x="8" y="19" width="44" height="9" rx="2" fill="#dcebe4" stroke="#1f5c55" stroke-dasharray="2 2"/><path d="M8 37h11M35 37h17M8 47h24M48 47h4M8 57h6M30 57h22M8 66h30" stroke="#8ea19b" stroke-width="2"/><path d="M21 38h12M34 48h12M16 58h12" stroke="#d9603b" stroke-width="2"/>',
    ciz: function (c) {
      var s = '', y = c.y, cum = [];
      c.d.forEach(function (d) { var i = c.r() < .5 ? 0 : 1; cum.push([SOZ[d.ad][i], d.ad]); if (c.d.length < 6) cum.push([SOZ[d.ad][1 - i], d.ad]); }); cum = karis(cum, c.r);
      if (c.kutu) { var k = kutu(y, 'Sözcükler', karis(c.d, c.r).map(function (d) { return d.ad; })); s += k.s; y += k.h; if (c.d.length < 6) { s += yaz(SOL, y + 10, 'Her sözcüğü iki kez kullanabilirsin.', { b: 14, r: GRI }); y += 26; } }
      var ic = cum.map(function (q) { return blok(0, 0, q[0], EN - 34, { oku: 1, b: 16.5, ara: 29, yanit: c.yanit ? q[1] : '', harf: c.kutu ? '' : q[1].charAt(0) }); }), top = ic.reduce(function (t, b) { return t + b.h; }, 0), bos = Math.max(5, Math.min(24, (DIP - 60 - y - top) / cum.length));
      ic.forEach(function (b, i) { s += yaz(SOL, y + 20.5, (i + 1) + '.', { b: 15, k: 600, r: YESIL }) + '<g transform="translate(' + (SOL + 34) + ' ' + y.toFixed(1) + ')">' + b.s + '</g>'; y += b.h + bos; });
      return s + alt(c, y + 12, 'Şimdi sen: İçinde bir duygu adı geçen iki cümle kur.', this.sinif);
    } },
  { id: 'av', ad: 'Sözcük avı', ne: 'Harflerin arasında gizli', kutulu: 1, soz: 'Duygu adları ızgarada soldan sağa, yukarıdan aşağıya ve çapraz gizlendi. Bulduğunu daire içine al.', sinif: 'Bulunan sözcüklerden hangisini gündelik konuşmada en az duyuyoruz?', oneri: 'Bulunan her sözcük için kısa bir örnek istemek, avı konuşmaya bağlar.',
    mini: '<path d="M10 20h40v40H10zM10 28h40M10 36h40M10 44h40M10 52h40M18 20v40M26 20v40M34 20v40M42 20v40" stroke="#a9bab4" stroke-width="1"/><path d="M14 24h20M22 32l24 24M14 40v16" stroke="#d9603b" stroke-width="5" opacity=".55"/><path d="M10 67h16M32 67h16" stroke="#8ea19b" stroke-width="2"/>',
    ciz: function (c) {
      var q = izgara(c.d.map(function (d) { return d.ad; }), c.r), G = 500, h = G / q.N, x0 = 397 - G / 2, y0 = c.y, s = dik(x0 - 8, y0 - 4, G + 16, G + 16, '#fff', YESIL, 'rx="12" stroke-width="1.6"'); y0 += 4;
      if (c.yanit) q.soz.forEach(function (w) { var a = w.yer; s += '<path d="M' + a.slice(0, 2).map(function (v, i) { return ((v + .5) * h + (i ? y0 : x0)).toFixed(1); }).join(' ') + 'L' + a.slice(2).map(function (v, i) { return ((v + .5) * h + (i ? y0 : x0)).toFixed(1); }).join(' ') + '" stroke="#f3c3a6" stroke-width="' + (h * .72).toFixed(1) + '" stroke-linecap="round"/>'; });
      q.g.forEach(function (sat, i) { sat.forEach(function (m, j) { s += yaz(x0 + (j + .5) * h, y0 + (i + .5) * h + 6.4, m, { b: 18, k: 500, hiza: 'middle' }); }); });
      var y = c.y + G + 34, sut = c.kutu ? 3 : 2, g = EN / sut, top = 0;
      karis(c.d, c.r).forEach(function (d, i) {
        var x = SOL + (i % sut) * g, yy = y + Math.floor(i / sut) * (c.kutu ? 30 : 44), t; s += dik(x, yy + 2, 14, 14, '#fff', GRI, 'rx="3" stroke-width="1.3"');
        if (c.kutu) s += yaz(x + 24, yy + 15, d.ad, { b: 16, k: 500 }); else { t = blok(x + 24, yy - 2, c.yanit ? d.ad : d.kisa + ' (' + d.ad.replace(/\s/g, '').length + '\u00a0harf)', g - 40, { b: 14, ara: 19, oku: 1, r: c.yanit ? YANIT : KOYU }); s += t.s; }
        top = yy + (c.kutu ? 30 : 44);
      });
      return s + alt(c, top + 12, 'Bulduğun sözcüklerden ikisini aynı cümlede kullan.', this.sinif);
    } },
  { id: 'yakin', ad: 'Yakın ve karşıt', ne: 'Sözcüğün akrabaları', kutulu: 1, soz: 'Tablodaki boş yerleri doldur. Son sütuna, o duygunun geçtiği kısa bir cümle ya da bir an yaz.', sinif: 'Yakın anlamlı iki sözcük birbirinin yerine her cümlede geçebilir mi?', oneri: 'Yakın sözcüklerin aynı şey olmadığını göstermek için ikisini de aynı cümlede denetebilirsin.',
    mini: '<path d="M8 20h44v44H8zM8 28h44M8 40h44M8 52h44M22 20v44M37 20v44" stroke="#7d938c" stroke-width="1.4"/><path d="M11 34h8M11 46h8M11 58h8M25 34h9M40 46h9M25 58h9" stroke="#8ea19b" stroke-width="2"/><path d="M40 34h9M25 46h9M40 58h9" stroke="#d9603b" stroke-width="2"/>',
    ciz: function (c) {
      var X = [SOL, SOL + 142, SOL + 326, SOL + 496, SAG], bos = c.d.map(function (d, i) { return (i + (c.no & 1)) % 2; }), eksik = karis(c.d.map(function (d, i) { return bos[i] ? d.karsit : d.benzer; }), c.r), s = '', y = c.y;
      if (c.kutu) { var k = kutu(y, 'Boş yerler için', eksik.map(kisaIlk)); s += k.s; y += k.h; }
      var h = Math.min(84, (DIP - 34 - y) / c.d.length), bas = y;
      s += dik(SOL, y, EN, 34, YESIL); ['Duygu', 'Yakın sözcükler', 'Karşıtı', 'Benim cümlem'].forEach(function (m, i) { s += yaz(X[i] + 12, y + 22.5, m, { b: 14, k: 600, r: '#fff' }); }); y += 34;
      c.d.forEach(function (d, i) {
        s += duz(SOL, y + h, SAG, '#7d938c'); var t = blok(0, 0, d.ad, 122, { b: 15.5, k: 600, ara: 20 }); s += '<g transform="translate(' + (SOL + 12) + ' ' + (y + h / 2 - t.h / 2).toFixed(1) + ')">' + t.s + '</g>';
        [d.benzer, d.karsit].forEach(function (m, j) { if (bos[i] === j && !c.yanit) return; var gen = X[j + 2] - X[j + 1] - 22, b = blok(0, 0, m, gen, { oku: 1, b: 15, ara: 20, k: bos[i] === j ? 650 : 400, r: bos[i] === j ? YANIT : KOYU }); s += '<g transform="translate(' + (X[j + 1] + 12) + ' ' + (y + h / 2 - b.h / 2).toFixed(1) + ')">' + b.s + '</g>'; }); y += h;
      });
      X.forEach(function (x) { s += yol('M' + x + ' ' + (bas + 34) + 'V' + y.toFixed(1), '#7d938c'); });
      return s + alt(c, y + 20, 'Tablodan bir duygu seç. Onu hafif, orta ve güçlü yaşadığında hangi sözcükleri kullanırdın?', this.sinif);
    } },
  { id: 'durum', ad: 'Durum dedektifi', ne: 'İpucundan duyguya', kutulu: 1, soz: 'Kısa durumları oku. Kişinin ne hissediyor olabileceğini ve sana bunu düşündüren ipucunu yaz. Birden çok duygu yazabilirsin.', sinif: 'Aynı ipucunu başka türlü okuyan var mı? Kişiye sorabilseydik ne sorardık?', oneri: 'Bir ipucu tek başına kanıt değildir; farklı okumaları tahtada yan yana yazmak işe yarar.',
    mini: '<path d="M8 22h40M8 28h30M8 42h44M8 48h22M8 62h26" stroke="#8ea19b" stroke-width="2"/><path d="M8 35h20M8 55h20" stroke="#d9603b" stroke-width="2"/><circle cx="42" cy="55" r="7.5" fill="#fff" stroke="#1f5c55" stroke-width="2.4"/><path d="M47.500 61l5 6" stroke="#1f5c55" stroke-width="3.400"/>',
    ciz: function (c) {
      var s = '', y = c.y, d = karis(c.d, c.r), k;
      if (c.kutu) { k = kutu(y, 'Yardımcı sözcükler', karis(c.d, c.r).map(function (x) { return x.ad; })); s += k.s; y += k.h; }
      var sec = d.map(function (x) { return c.r() < .5 ? 2 : 5; }), ic = d.map(function (x, i) { return blok(0, 0, SOZ[x.ad][sec[i]], EN - 34, { oku: 1, b: 15.5, ara: 21 }); }), top = ic.reduce(function (t, b) { return t + b.h + 34; }, 0), bos = Math.max(4, Math.min(30, (DIP - 30 - y - top) / d.length));
      d.forEach(function (x, i) {
        s += yaz(SOL, y + 16, (i + 1) + '.', { b: 15, k: 600, r: YESIL }) + '<g transform="translate(' + (SOL + 34) + ' ' + y.toFixed(1) + ')">' + ic[i].s + '</g>'; y += ic[i].h + 24;
        s += yaz(SOL + 34, y, 'Belki', { b: 14, r: GRI }) + duz(SOL + 78, y + 4, 372, CIZGI) + yaz(392, y, 'İpucu', { b: 14, r: GRI }) + duz(440, y + 4, SAG, CIZGI);
        if (c.yanit) { s += yaz(SOL + 82, y - 1, x.ad + ', ' + SOZ[x.ad][3].toLocaleLowerCase('tr') + ' da olur', { b: 14, k: 600, r: YANIT }) + yaz(444, y - 1, kisaIlk(SOZ[x.ad][sec[i] + (sec[i] === 2 ? 2 : 1)]), { b: en(SOZ[x.ad][sec[i] + (sec[i] === 2 ? 2 : 1)], { b: 14, k: 600 }) > 280 ? 13 : 14, k: 600, r: YANIT }); }
        y += 10 + bos;
      });
      return s + alt(c, y + 8, 'Bu kişilerden birine tek bir soru sorabilseydin ne sorardın?', this.sinif);
    } },
  { id: 'pusula', ad: 'Duygu pusulası', ne: 'Hoşluk ve enerji haritası', soz: 'Her duyguyu haritada sana doğru gelen yere bir nokta koyarak yerleştir, yanına adını yaz. Sağa gittikçe hoşluk, yukarı gittikçe enerji artar.', sinif: 'Aynı duyguyu çok farklı yerlere koyanlar oldu mu? O sırada akıllarında hangi an vardı?', oneri: 'Tek bir harita yok: Aynı duygu, yaşanan ana göre başka bir yere düşebilir.',
    mini: '<path d="M30 20v46M7 43h46" stroke="#1f5c55" stroke-width="2"/><path d="M30 17l-3 5h6zM56 43l-5-3v6z" fill="#1f5c55" stroke="none"/><g fill="#d9603b" stroke="none"><circle cx="17" cy="30" r="3"/><circle cx="42" cy="27" r="3"/><circle cx="46" cy="55" r="3"/><circle cx="20" cy="57" r="3"/></g>',
    ciz: function (c) {
      var k = kutu(c.y, 'Yerleştir', karis(c.d, c.r).map(function (d) { return d.ad; })), s = k.s, y = c.y + k.h + 22, G = 540, H = 490, x0 = 397 - G / 2, cx = 397, cy = y + H / 2;
      s += dik(x0, y, G, H, '#fff', CIZGI, 'rx="14" stroke-width="1.2"'); for (var i = 1; i < 6; i++) if (i !== 3) s += yol('M' + (x0 + G * i / 6) + ' ' + y + 'v' + H + 'M' + x0 + ' ' + (y + H * i / 6).toFixed(1) + 'h' + G, '#e1e8e5', 1);
      s += yol('M' + cx + ' ' + (y + 6) + 'V' + (y + H - 6) + 'M' + (x0 + 6) + ' ' + cy + 'H' + (x0 + G - 6), YESIL, 1.8) + '<path fill="' + YESIL + '" d="M' + cx + ' ' + (y - 2) + 'l-6 12h12zM' + (x0 + G + 2) + ' ' + cy + 'l-12-6v12z"/>';
      s += yaz(cx, y - 9, 'Enerjisi yüksek', { b: 14, k: 600, r: YESIL, hiza: 'middle' }) + yaz(cx, y + H + 19, 'Enerjisi düşük', { b: 14, k: 600, r: YESIL, hiza: 'middle' });
      s += '<g transform="translate(' + (x0 - 12) + ' ' + cy + ') rotate(-90)">' + yaz(0, 0, 'Hoş gelmeyen', { b: 14, k: 600, r: YESIL, hiza: 'middle' }) + '</g><g transform="translate(' + (x0 + G + 14) + ' ' + cy + ') rotate(90)">' + yaz(0, 0, 'Hoş gelen', { b: 14, k: 600, r: YESIL, hiza: 'middle' }) + '</g>';
      if (c.yanit) {
        var nok = c.d.map(function (d) { return { ad: d.ad, x: cx + d.hosluk * G * .47, y: cy - d.enerji * H * .47, g: en(d.ad, { b: 14, k: 600 }) }; }).sort(function (a, b) { return a.y - b.y; }), kon = [];
        nok.forEach(function (n) { // etiketi noktanın sağına, soluna, altına ya da üstüne, boş olan ilk yere koy
          var yer = [[n.x + 9, n.y + 5], [n.x - 9 - n.g, n.y + 5], [n.x - n.g / 2, n.y + 21], [n.x - n.g / 2, n.y - 10], [n.x + 9, n.y + 20], [n.x + 9, n.y - 9], [n.x - 9 - n.g, n.y - 9], [n.x - 9 - n.g, n.y + 20], [n.x - n.g / 2, n.y + 34], [n.x - n.g / 2, n.y - 24]].find(function (p) { return p[0] > x0 + 4 && p[0] + n.g < x0 + G - 4 && p[1] > y + 14 && kon.every(function (q) { return p[0] + n.g + 4 < q[0] || q[0] + q[2] + 4 < p[0] || Math.abs(p[1] - q[1]) > 15; }) && nok.every(function (m) { return m === n || m.x + 6 < p[0] || m.x - 6 > p[0] + n.g || m.y < p[1] - 16 || m.y > p[1] + 10; }); }) || [n.x + 9, n.y + 5];
          kon.push([yer[0], yer[1], n.g]); s += dik(yer[0] - 2, yer[1] - 12, n.g + 4, 16, '#fff') + yuvar(n.x, n.y, 5, YANIT) + yaz(yer[0], yer[1], n.ad, { b: 14, k: 600, r: YANIT });
        });
      }
      return s + alt(c, y + H + 38, 'Birbirine en yakın düşen iki duyguyu seç. Onları ne ayırıyor?', 'Noktalar yaklaşıktır, örnek bir yerleşimdir. ' + this.sinif);
    } },
  { id: 'cizgi', ad: 'Duygu çizgisi', ne: 'Bir öykünün inişi çıkışı', kutulu: 1, soz: 'Öyküyü oku. Her an için çizelgeye bir nokta koy: Kahraman için ne kadar hoş, ne kadar zor? Noktaları birleştir, altına duygunun adını yaz.', sinif: 'Çizgilerimiz en çok hangi anda ayrıştı? Bunu metindeki ne düşündürdü?', oneri: 'İki farklı çizgiyi üst üste tutup ışığa bakmak, farklı okumaları göstermenin güzel bir yoludur.',
    mini: '<path d="M10 20v42h42" stroke="#7d938c" stroke-width="1.8"/><path d="M10 41h42" stroke="#c3d0cb" stroke-width="1.2"/><path d="M15 34l8 16 8-7 9-16 9 9" stroke="#d9603b" stroke-width="2.2"/><g fill="#d9603b" stroke="none"><circle cx="15" cy="34" r="2.6"/><circle cx="23" cy="50" r="2.6"/><circle cx="31" cy="43" r="2.6"/><circle cx="40" cy="27" r="2.6"/><circle cx="49" cy="36" r="2.6"/></g>',
    ciz: function (c) {
      var o = ANLAR[(c.no + (c.grup === 'B' ? 1 : 0)) % ANLAR.length], y = c.y, s = yaz(SOL, y + 16, o[0], { b: 19, k: 650, oku: 1 }); y += 34;
      o[1].forEach(function (a, i) { s += yaz(SOL, y + 14, (i + 1) + '.', { b: 14.5, k: 600, r: YESIL }) + yaz(SOL + 28, y + 14, a[0], { b: 15.5, oku: 1 }); y += 25; });
      y += 14; var H = 300, x0 = SOL + 62, g = (SAG - x0) / 7, orta = y + H / 2, k;
      function Y(v) { return orta - v * H / 7; }
      s += dik(x0, y, SAG - x0, H, '#fff', '#7d938c', 'stroke-width="1.3"'); for (var i = 1; i < 7; i++) s += yol('M' + (x0 + g * i).toFixed(1) + ' ' + y + 'v' + H, '#dfe7e4', 1);
      [-2, -1, 1, 2].forEach(function (v) { s += duz(x0, Y(v), SAG, '#e6ecea', 1); }); s += yol('M' + x0 + ' ' + orta + 'H' + SAG, GRI, 1.4, 'stroke-dasharray="7 6"');
      s += yaz(x0 - 12, y + 20, 'Çok hoş', { b: 14, r: GRI, hiza: 'end' }) + yaz(x0 - 12, orta + 5, 'Arada', { b: 14, r: GRI, hiza: 'end' }) + yaz(x0 - 12, y + H - 10, 'Çok zor', { b: 14, r: GRI, hiza: 'end' });
      o[1].forEach(function (a, i) { var x = x0 + g * (i + .5); s += yaz(x, y + H + 20, String(i + 1), { b: 14, k: 600, r: YESIL, hiza: 'middle' }) + dik(x - g / 2 + 4, y + H + 28, g - 8, 36, '#fff', CIZGI, 'rx="6" stroke-width="1.2"'); });
      s += yaz(x0 - 12, y + H + 51, 'Duygu', { b: 14, r: GRI, hiza: 'end' });
      if (c.yanit) { s += yol('M' + o[1].map(function (a, i) { return (x0 + g * (i + .5)).toFixed(1) + ' ' + Y(a[1]).toFixed(1); }).join('L'), YANIT, 2.4); o[1].forEach(function (a, i) { var x = x0 + g * (i + .5), q = a[2].split(' '); s += yuvar(x, Y(a[1]), 5, YANIT); q.forEach(function (m, j) { var b = q.length > 1 ? 12.5 : Math.min(14, 14 * (g - 14) / en(m, { b: 14, k: 600 })); s += yaz(x, y + H + (q.length > 1 ? 43 + j * 14 : 51), m, { b: +b.toFixed(1), k: 600, r: YANIT, hiza: 'middle' }); }); }); }
      y += H + 82; if (c.kutu) { k = kutu(y, 'Yardımcı sözcükler', c.d.map(function (d) { return d.ad; })); s += k.s; y += k.h; }
      return s + alt(c, y + 2, 'Çizginin en çok değiştiği yerde kahramanın aklından ne geçmiş olabilir?', 'Bu, örnek bir okurun çizgisi. ' + this.sinif);
    } },
  { id: 'harita', ad: 'Öykü haritası', ne: 'Altı durakta bir öykü', kutulu: 1, soz: 'Okuduğun öyküyü yolu izleyerek anlat. Her durakta kahramanın duygusunu da yaz; bir durağa iki duygu sığabilir.', sinif: 'Dönüm noktası için kim hangi anı seçti? Öykü oradan başka bir yöne gidebilir miydi?', oneri: 'Küçük gruplara aynı öyküyü verip haritaları duvarda yan yana asabilirsin.',
    mini: '<path d="M17 27h24q8 0 8 9t-8 9H19q-8 0-8 9t8 9h24" stroke="#d9603b" stroke-width="2.4" stroke-dasharray="4 3"/><g fill="#dcebe4" stroke="#1f5c55" stroke-width="1.4"><rect x="8" y="21" width="16" height="12" rx="2"/><rect x="36" y="21" width="16" height="12" rx="2"/><rect x="8" y="39" width="16" height="12" rx="2"/><rect x="36" y="39" width="16" height="12" rx="2"/><rect x="8" y="57" width="16" height="12" rx="2"/><rect x="36" y="57" width="16" height="12" rx="2"/></g>',
    ciz: function (c) {
      var h = c.oyku, y = c.y, s = yaz(SOL, y + 16, 'Öykünün adı', { b: 14, r: GRI }) + (h ? yaz(SOL + 98, y + 16, h.baslik, { b: 17, k: 650, oku: 1 }) : duz(SOL + 96, y + 19, SAG)); y += 38;
      if (c.kutu) { var k = kutu(y, 'Yardımcı sözcükler', c.d.map(function (d) { return d.ad; })); s += k.s; y += k.h + 2; }
      var W = 298, ara = 34, H = (DIP - y - 2 * ara) / 3, X = [SOL, SAG - W], yer = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 2], [1, 2]].map(function (p) { return [X[p[0]], y + p[1] * (H + ara)]; }), m = W / 2, o = H / 2;
      // Duraklar arasında kıvrılan yol
      s += yol('M' + (yer[0][0] + W) + ' ' + (yer[0][1] + o) + 'h66M' + (yer[1][0] + m) + ' ' + (yer[1][1] + H) + 'v' + ara + 'M' + yer[2][0] + ' ' + (yer[2][1] + o) + 'h-66M' + (yer[3][0] + m) + ' ' + (yer[3][1] + H) + 'v' + ara + 'M' + (yer[4][0] + W) + ' ' + (yer[4][1] + o) + 'h66', '#d9b48c', 9) + '<g fill="' + YESIL + '"><path d="M401 ' + (yer[0][1] + o) + 'l-9-6v12zM' + (yer[1][0] + m) + ' ' + (yer[2][1] - 12) + 'l-6-9h12zM393 ' + (yer[2][1] + o) + 'l9-6v12zM' + (yer[3][0] + m) + ' ' + (yer[4][1] - 12) + 'l-6-9h12zM401 ' + (yer[4][1] + o) + 'l-9-6v12z"/></g>';
      DURAK.forEach(function (d, i) {
        var x = yer[i][0], yy = yer[i][1], q, not = d[2], duygu = '';
        s += dik(x, yy, W, H, '#fff', YESIL, 'rx="12" stroke-width="1.5"') + yuvar(x + 24, yy + 24, 13, YESIL) + yaz(x + 24, yy + 29, String(i + 1), { b: 14, k: 650, r: '#fff', hiza: 'middle' }) + yaz(x + 46, yy + 30, d[0], { b: 17, k: 650, oku: 1 }) + yaz(x + 14, yy + 56, d[1], { b: 14, r: GRI });
        if (c.yanit) {
          if (h) { if (!i) not = h.karakter + '. ' + d[2]; if (i === 1) not = 'Konusu: ' + h.tema + '. ' + d[2]; if (i === 3) { not = 'Bir okuma: ' + h.neden[0] + '.'; duygu = h.ana; } if (i === 4) { not = 'Farklı anlar seçilebilir. Bir okuma daha: ' + h.neden[1] + '.'; } if (i === 5) duygu = h.ikincil.join(', '); }
          q = blok(x + 14, yy + 66, not, W - 28, { b: 14.5, ara: 20, oku: 1, r: YANIT }); s += q.s;
        } else for (var l = yy + 88; l < yy + H - 44; l += 27) s += duz(x + 14, l, x + W - 14);
        s += yaz(x + 14, yy + H - 14, 'Duygu', { b: 14, k: 600, r: YESIL }) + duz(x + 64, yy + H - 11, x + W - 14, KOYU) + (duygu ? yaz(x + 70, yy + H - 15, duygu, { b: 14, k: 600, r: YANIT }) : '');
      });
      return s;
    } }
];
function turu(id) { return TUR.find(function (t) { return t.id === id; }) || TUR[0]; }
// Başlıktaki küçük ada ve açık kitap
var ADA = '<g transform="translate(636 52)" fill="none" stroke="' + YESIL + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 44q40-10 80 0-6 9-18 12-6 12-18 14-8-4-14-12-20-2-30-14z" fill="' + ACIK + '"/><path d="M46 38c-7-7-17-8-26-6V10c9-2 19-1 26 6 7-7 17-8 26-6v22c-9-2-19-1-26 6zM46 16v22" fill="#fff"/><path d="M27 17q6-1 12 3M27 24q6-1 12 3M65 17q-6-1-12 3M65 24q-6-1-12 3"/></g>';
// Bir sayfayı bütün olarak kurar
function sayfa(T, c) {
  var s = '<rect width="794" height="1123" fill="#fff"/>' + ADA + yaz(SOL - 1, 92, T.ad, { b: 31, k: 650, oku: 1 }), y = 132, b;
  if (c.yanit) s += yaz(SOL, y, 'Yanıt anahtarı, öğretmen için' + (c.grup ? ' (' + c.grup + ' kâğıdı)' : ''), { b: 15, k: 650, r: YANIT });
  else s += yaz(SOL, y, 'Ad soyad', { b: 14, r: GRI }) + duz(SOL + 70, y + 3, 400) + yaz(414, y, 'Sınıf', { b: 14, r: GRI }) + duz(454, y + 3, 516) + yaz(530, y, 'Tarih', { b: 14, r: GRI }) + duz(572, y + 3, 622);
  s += duz(SOL, 146, SAG, YESIL, 2); b = blok(SOL, 156, c.yanit ? T.oneri + ' Buradaki yanıtlar örnektir; gerekçesi olan başka yanıtlar da geçerlidir.' : T.soz, EN, { b: 15.5, ara: 23, oku: 1 }); s += b.s; c.y = Math.round(156 + b.h + 14);
  s += T.ciz(c) + yaz(SOL, 1056, 'DUYGU-OKU, Duygu Atölyesi', { b: 12, r: GRI }) + yaz(SAG, 1056, 'Kâğıt no ' + c.no + (c.grup ? ' ' + c.grup : ''), { b: 12, r: GRI, hiza: 'end' });
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 794 1123" text-rendering="geometricPrecision" font-family="' + ailesi(0) + '" role="img" aria-label="' + T.ad + (c.yanit ? ' yanıt anahtarı' : ' çalışma kâğıdı') + (c.grup ? ', ' + c.grup + ' dizilimi' : '') + '. Duygular: ' + c.d.map(function (d) { return d.ad; }).join(', ') + '.">' + s + '</svg>';
}

DO.atolye.ekle({
  id: 'calisma-kagidi', ad: 'Çalışma Kâğıdı Üretici', oda: 'sinif', ikon: 'file-text', sure: '3 dk', sira: 3, kapak: KAPAK,
  ozet: 'Sekiz tür kâğıt, seçtiğin duygular ve yanıt anahtarıyla yazdırmaya hazır.',
  kur: function (kok, a) {
    var el = a.el, EN_AZ = 4, EN_COK = 8, ADLAR = DO.duygular.map(function (d) { return d.ad; }), cerceve = document.documentElement.classList.contains('cercevede');
    var v = a.yukle(null) || {}, D = { tur: turu(v.tur).id, d: (Array.isArray(v.d) ? v.d : []).filter(function (x, i, t) { return ADLAR.indexOf(x) >= 0 && t.indexOf(x) === i; }).slice(0, EN_COK), kutu: v.kutu !== false, ab: !!v.ab, anahtar: v.anahtar !== false, oyku: '' }, no = yeniNo(), bak = 0, yakin = false, sayfalar = [];
    if (D.d.length < EN_AZ) D.d = ['Kaygı', 'Merak', 'Özlem', 'Öfke', 'Umut', 'Rahatlama'];
    function yeniNo() { return 1000 + Math.floor(Math.random() * 9000); }
    function div(s, ic, oz) { return el('div', Object.assign({ class: s }, oz || {}), ic); }

    /* Tür seçimi: küçük kâğıtlar */
    var turler = el('fieldset', { class: 'ck-turler' }, [el('legend', {}, 'Kâğıdın türü'), div('ck-raf', TUR.map(function (t) {
      return el('label', {}, [el('input', { type: 'radio', name: 'ck-tur', value: t.id, checked: t.id === D.tur, onchange: function () { D.tur = t.id; bak = 0; ciz(); } }),
        el('span', { class: 'ck-mini', 'aria-hidden': 'true', html: '<svg viewBox="0 0 60 78"><path d="M2 2h44l12 12v62H2z" fill="#fffdf6" stroke="#1f5c55" stroke-width="1.6" stroke-linejoin="round"/><path d="M46 2v12h12z" fill="#cfe3da" stroke="#1f5c55" stroke-width="1.4" stroke-linejoin="round"/><path d="M8 12h24" stroke="#1f5c55" stroke-width="3.2" stroke-linecap="round"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">' + t.mini + '</g></svg>' }),
        el('span', { class: 'ck-tad' }, [el('strong', {}, t.ad), el('small', {}, t.ne)])]);
    }))]);

    /* Duygular */
    var secili = div('ck-secili'), sayi = el('span', { class: 'soluk' }), kutular = {};
    var elle = el('details', { class: 'ck-elle' }, [el('summary', {}, 'Duyguları elle seç')].concat(Object.keys(DO.kumeler).map(function (k) {
      return el('fieldset', { 'data-kume': k }, [el('legend', {}, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), DO.kumeler[k]]), div('ck-cipler', DO.duygular.filter(function (d) { return d.kume === k; }).map(function (d) {
        var g = kutular[d.ad] = el('input', { type: 'checkbox', value: d.ad, onchange: function () { degis(d.ad, g); } }); return el('label', {}, [g, el('span', {}, d.ad)]);
      }))]);
    })));
    function degis(ad, g) {
      if (g.checked) { if (D.d.length >= EN_COK) { g.checked = false; a.bildir('Bir kâğıda en çok ' + EN_COK + ' duygu sığıyor. Önce birini çıkar.'); return; } D.d.push(ad); }
      else { if (D.d.length <= EN_AZ) { g.checked = true; a.bildir('Kâğıtta en az ' + EN_AZ + ' duygu kalsın. Önce yenisini ekle.'); return; } D.d = D.d.filter(function (x) { return x !== ad; }); }
      ciz();
    }
    // Her kümeden en az bir duygu gelecek biçimde rastgele seçer
    function baska() {
      var n = Math.max(6, D.d.length), ks = karis(Object.keys(DO.kumeler), Math.random), yeni = ks.map(function (k) { return karis(DO.duygular.filter(function (d) { return d.kume === k; }), Math.random)[0].ad; });
      yeni = yeni.concat(karis(ADLAR.filter(function (x) { return yeni.indexOf(x) < 0; }), Math.random)).slice(0, n); D.d = karis(yeni, Math.random); no = yeniNo(); ciz();
    }
    /* Seçenekler */
    function onay(ad, alan) { return el('label', { class: 'ck-onay' }, [el('input', { type: 'checkbox', checked: D[alan], onchange: function () { D[alan] = this.checked; bak = 0; ciz(); } }), el('span', {}, ad)]); }
    var kutuO = onay('Sözcük kutusu kâğıtta dursun', 'kutu'), oykuler = (DO.hikayeler || []).slice().sort(function (x, y) { return x.baslik.localeCompare(y.baslik, 'tr'); });
    var oykuS = el('select', { class: 'alan', id: 'ck-oyku', onchange: function () { D.oyku = this.value; ciz(); } }, [el('option', { value: '' }, 'Kendi seçtiğimiz öykü')].concat(oykuler.map(function (h) { return el('option', { value: h.id }, h.baslik); })));
    var oykuO = div('ck-oykuo', [el('label', { for: 'ck-oyku' }, 'Hangi öykü için?'), oykuS]);
    var ayar = el('section', { class: 'ck-ayar', 'aria-label': 'Duygular ve seçenekler' }, [div('ck-bas', [el('h3', {}, 'Duygular'), sayi]), secili, el('button', { type: 'button', class: 'dugme ikincil', onclick: baska }, [a.ikon('dices'), 'Başka duygular getir']), elle,
      el('h3', {}, 'Kâğıtta neler olsun?'), oykuO, kutuO, onay('A ve B: iki farklı dizilim', 'ab'), onay('Yanıt anahtarı da hazırlansın', 'anahtar')]);

    /* Kesim matı ve kâğıt */
    var kagit = div('ck-kagit'), sekme = div('ck-sekme', [], { role: 'group', 'aria-label': 'Sayfalar' }), durum = el('p', { class: 'gizli-metin', role: 'status' });
    var yakinD = el('button', { type: 'button', class: 'dugme ck-mat-d', 'aria-pressed': 'false', onclick: function () { yakin = !yakin; goster(); } });
    var pencere = div('ck-pencere', kagit), esya = div('ck-esya', null, { 'aria-hidden': 'true', html:
      '<svg class="ck-kalem" viewBox="0 0 40 300"><path fill="#0e3531" opacity=".45" d="M12 40h22v222l-11 32-11-32z"/><path fill="#f2b632" d="M8 34h22v222H8z"/><path fill="#d9962a" d="M22 34h8v222h-8z"/><path fill="#fbd36d" d="M8 34h5v222H8z"/><path fill="#f3d9b1" d="M8 256h22l-11 34z"/><path fill="#33413d" d="M15.500 279h7L19 290z"/><path fill="#b9c6c4" d="M7 18h24v17H7z"/><path stroke="#8d9d9a" stroke-width="2" d="M7 23h24M7 29h24"/><path fill="#e47d78" d="M8 18v-7q0-8 11-8t11 8v7z"/></svg>' +
      '<svg class="ck-silgi" viewBox="0 0 70 50"><g transform="rotate(-16 35 25)"><rect x="8" y="14" width="56" height="28" rx="5" fill="#0e3531" opacity=".45"/><rect x="5" y="10" width="56" height="28" rx="5" fill="#fbf6ea"/><path fill="#4e86c4" d="M22 10h34q5 0 5 5v18q0 5-5 5H22z"/><path stroke="#fbf6ea" stroke-width="3" d="M30 10v28"/></g></svg>' +
      '<svg class="ck-makas" viewBox="0 0 70 170"><g fill="none" stroke-linecap="round"><path stroke="#0e3531" stroke-width="8" opacity=".4" d="M27 16l18 86M51 16l-18 86"/><path stroke="#cbd6d6" stroke-width="7" d="M24 10l18 86"/><path stroke="#e6eded" stroke-width="7" d="M46 10L28 96"/><ellipse cx="20" cy="126" rx="13" ry="21" stroke="#d9603b" stroke-width="8" transform="rotate(14 20 126)"/><ellipse cx="50" cy="126" rx="13" ry="21" stroke="#d9603b" stroke-width="8" transform="rotate(-14 50 126)"/></g><circle cx="35" cy="66" r="3.500" fill="#54645f"/></svg>' });
    var karD = el('button', { type: 'button', class: 'dugme ck-mat-d', onclick: function () { no = yeniNo(); ciz(); if (!a.sakin) { kagit.classList.remove('ck-gel'); void kagit.offsetWidth; kagit.classList.add('ck-gel'); } } }, [a.ikon('shuffle'), 'Karıştır']);
    var mat = div('ck-mat', [div('ck-mat-ust', [sekme, div('ck-sag', [karD, yakinD])]), pencere, esya]);
    var yazD = cerceve ? null : el('button', { type: 'button', class: 'dugme', onclick: yazdir }), pngD = el('button', { type: 'button', class: 'dugme' + (cerceve ? '' : ' ikincil'), onclick: indir }, [a.ikon('image-down'), 'Bu sayfayı resim olarak indir']);
    var masa = el('section', { class: 'ck-masa', 'aria-label': 'Kâğıdın önizlemesi' }, [mat, div('at-dugmeler', [yazD, pngD]), durum]);
    kok.append(el('p', { class: 'giris' }, 'Bir tür seç, kâğıdın hemen hazırlansın. Duyguları ve dizilimi değiştirebilirsin. Kâğıt kalemle çözülür: Yazdır ya da resim olarak indir.'), div('ck-duzen', [turler, masa, ayar]));

    function hazirla() {
      var T = turu(D.tur), h = oykuler.find(function (x) { return x.id === D.oyku; }), gruplar = D.ab ? ['A', 'B'] : [''], cik = [];
      [false, true].forEach(function (yanit) { if (yanit && !D.anahtar) return; gruplar.forEach(function (g) {
        cik.push({ ad: (yanit ? 'Yanıtlar' : 'Kâğıt') + (g ? ' ' + g : ''), svg: sayfa(T, { d: D.d.map(DO.duygu), r: zar(no * 7 + (g === 'B' ? 3 : 0)), no: no, grup: g, yanit: yanit, kutu: D.kutu, oyku: D.tur === 'harita' ? h : null }) });
      }); }); return cik;
    }
    function ciz() {
      var T = turu(D.tur); sayfalar = hazirla(); bak = Math.min(bak, sayfalar.length - 1);
      a.kaydet({ tur: D.tur, d: D.d, kutu: D.kutu, ab: D.ab, anahtar: D.anahtar });
      sayi.textContent = D.d.length + ' seçili'; secili.replaceChildren.apply(secili, D.d.map(a.duygu)); ADLAR.forEach(function (x) { kutular[x].checked = D.d.indexOf(x) >= 0; });
      kutuO.hidden = !T.kutulu; oykuO.hidden = D.tur !== 'harita';
      if (yazD) yazD.replaceChildren(a.ikon('printer'), sayfalar.length > 1 ? sayfalar.length + ' sayfayı yazdır' : 'Yazdır');
      sekme.replaceChildren.apply(sekme, sayfalar.map(function (s, i) { return el('button', { type: 'button', onclick: function () { bak = i; goster(); } }, s.ad); }));
      goster(); durum.textContent = T.ad + ' hazır. ' + D.d.length + ' duygu, kâğıt no ' + no + '.';
    }
    function goster() {
      kagit.innerHTML = sayfalar[bak].svg; Array.from(sekme.children).forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === bak)); });
      mat.classList.toggle('ck-yakin', yakin); yakinD.setAttribute('aria-pressed', String(yakin)); yakinD.replaceChildren(yakin ? a.ikon('zoom-out') : a.ikon('zoom-in'), yakin ? 'Bütün sayfa' : 'Yakından bak');
      if (yakin) { pencere.tabIndex = 0; pencere.setAttribute('role', 'region'); pencere.setAttribute('aria-label', 'Büyütülmüş kâğıt, kaydırılabilir'); } else { pencere.removeAttribute('tabindex'); pencere.removeAttribute('role'); pencere.removeAttribute('aria-label'); pencere.scrollTop = 0; }
    }
    function bitti() {
      // Kapanış kartı düğmelerin hemen altına gelir; telefonda ayarların altında gözden kaçıyordu
      var b = a.bitir({ baslik: 'Kâğıdın hazır', metin: turu(D.tur).oneri + ' Aynı kâğıdı sonra bulmak için sağ altta numarası var: ' + no + '.', duygular: D.d.slice(0, 4) });
      masa.after(b); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' });
    }
    function yazdir() {
      // Sayfa kenarı 16 mm: çizimin kenar boşluğu kırpılır, içerik kâğıda tam oturur
      var k = div('at-calisma-kagidi ck-baski'); k.innerHTML = sayfalar.map(function (s) { return s.svg.replace('viewBox="0 0 794 1123"', 'viewBox="60 46 674 1018"'); }).join(''); a.yazdir(k); bitti();
    }
    // Resimde de aynı yazı tipleri görünsün diye sayfanın gömülü yazı tipleri çizime eklenir
    function indir() {
      var s = kagit.querySelector('svg').cloneNode(true), st = document.createElementNS('http://www.w3.org/2000/svg', 'style'), yt = '';
      Array.from(document.styleSheets).forEach(function (t) { try { Array.from(t.cssRules).forEach(function (r) { if (r.type === 5) yt += r.cssText; }); } catch (h) { /* okunamayan sayfa */ } });
      st.textContent = yt; s.prepend(st); a.png(s, 'calisma-kagidi-' + D.tur + '-' + no + '-' + (bak + 1), 1588); bitti();
    }
    ciz();
    // Yazı tipleri sonradan yüklenirse satırlar yeniden ölçülür
    if (document.fonts && document.fonts.load) Promise.all(['400 15px Lexend', '600 15px Lexend', '400 15px Literata', '650 15px Literata'].map(function (f) { return document.fonts.load(f, 'ağış'); })).then(function () { if (kok.isConnected) ciz(); }).catch(function () { /* yedek yazı tipi kalır */ });
  }
});
