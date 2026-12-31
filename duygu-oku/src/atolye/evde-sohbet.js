// EVDE SOHBET KARTLARI — sofrada çekilen soru kartları, öykü üstünden konuşma ayraçları,
// söylenince kapı kapatan sözlere başka bir yol ve beğenilenlerin asıldığı buzdolabı kapağı.

/* ---------- Kapak ---------- */
var KAPAK = '<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#24505a"/><path d="M0 0h320v132H0z" fill="#2f6470"/>' +
  // pencere
  '<rect x="26" y="20" width="84" height="66" rx="4" fill="#e9dcc0"/><path d="M32 26h33v54H32zM71 26h33v54H71z" fill="#17323f"/><circle cx="88" cy="42" r="8" fill="#ffe3a3"/><path d="M32 68q10-10 18-4t15-2v18H32zM71 66q12-9 33 1v13H71z" fill="#234a58"/><g fill="#ffe3a3"><circle cx="42" cy="38" r="1.3"/><circle cx="55" cy="48" r="1"/><circle cx="78" cy="56" r="1"/></g><path d="M20 86h96v6H20z" fill="#cdb98f"/>' +
  // lamba
  '<path d="M166 0v24" stroke="#e9dcc0" stroke-width="2"/><path d="M142 44q3-22 24-22t24 22z" fill="#e2703a"/><path d="M142 44h48l34 74H108z" fill="#ffd98f" opacity=".16"/><ellipse cx="166" cy="45" rx="10" ry="4" fill="#ffe9b8"/>' +
  // buzdolabı
  '<rect x="232" y="16" width="72" height="146" rx="10" fill="#9fc9bd"/><path d="M232 64h72" stroke="#6fa396" stroke-width="3"/><path d="M240 34v18M240 76v30" stroke="#f4efe2" stroke-width="4" stroke-linecap="round"/><g><path d="M254 24l32-2 2 32-32 2z" fill="#fdf6e6"/><path d="M260 48l10-16 8 10 4-4 3 10z" fill="#5b9a76"/><circle cx="279" cy="31" r="3" fill="#f0a63c"/><circle cx="270" cy="24" r="4" fill="#d9482f"/><path d="M250 74l24 2-2 28-24-2z" fill="#fdf6e6"/><path d="M254 86l14 1M254 92l11 1" stroke="#8d8468" stroke-width="2"/><circle cx="263" cy="76" r="4" fill="#2f7fb0"/><path d="M276 104l22-3 3 26-22 3z" fill="#ffe1a8"/><path d="M282 112l12-2M283 118l9-1" stroke="#8d6a2c" stroke-width="2"/><circle cx="287" cy="103" r="4" fill="#3d8a63"/></g>' +
  // masa
  '<ellipse cx="136" cy="146" rx="126" ry="26" fill="#17404a"/><path d="M12 132h248v12q-124 34-248 0z" fill="#7d4a2a"/><ellipse cx="136" cy="131" rx="124" ry="23" fill="#b9754a"/><ellipse cx="136" cy="130" rx="106" ry="18" fill="#e9dcc0"/><ellipse cx="136" cy="130" rx="98" ry="15.500" fill="none" stroke="#c4553b" stroke-width="1.600" stroke-dasharray="4 3"/>' +
  // çaylar
  '<g id="es-kc"><ellipse cx="66" cy="132" rx="17" ry="5" fill="#fff8ea"/><ellipse cx="66" cy="131.500" rx="13" ry="3.500" fill="none" stroke="#c4553b"/><path d="M58 104h16q-1 8-3.500 13t2.500 11q-1 3-7 3t-7-3q5-6 2.500-11T58 104z" fill="#f4efe2"/><path d="M59 109h14q-1 5-2.800 8t2 10q-1 2-6.200 2t-6.200-2q4-7 2-10T59 109z" fill="#b8431f"/><path d="M62 98q-3-4 0-8t0-8M70 98q-3-4 0-8t0-8" stroke="#f4efe2" stroke-width="1.800" fill="none" stroke-linecap="round" opacity=".8"/></g><use href="#es-kc" x="140"/>' +
  // kartlar
  '<g stroke="#d8c79d"><path d="M98 104l28-8 12 36-28 9z" fill="#dff0ea"/><path d="M174 104l-28-8-12 36 28 9z" fill="#fbdccb"/><path d="M118 88h36v50h-36z" fill="#fffaf0"/></g><path d="M118 88h36v7h-36z" fill="#e2703a"/><path d="M127 104h18q4 0 4 4v8q0 4-4 4h-9l-6 6v-6h-3q-4 0-4-4v-8q0-4 4-4z" fill="#2f6470"/><g fill="#fffaf0"><circle cx="130" cy="112" r="1.800"/><circle cx="136" cy="112" r="1.800"/><circle cx="142" cy="112" r="1.800"/></g></svg>';

/* ---------- Küçük çizimler ---------- */
var CIZIM = {
  // deste arkaları
  cocuk: '<svg viewBox="0 0 72 72"><path d="M40 6l20 20-30 24-10-34z" fill="#e2703a"/><path d="M40 6L30 50M20 16l40 10" stroke="#fff4dc" stroke-width="2"/><path d="M40 6l20 20-22 1z" fill="#f2b04a"/><path d="M30 50q-12 2-9 9t-11 7" fill="none" stroke="#8a4f2a" stroke-width="2.200" stroke-linecap="round"/><path d="M20 53l-5-4 1 8zM19 61l6 3-5 3z" fill="#2f7f8c"/></svg>',
  buyuk: '<svg viewBox="0 0 72 72"><ellipse cx="36" cy="62" rx="25" ry="5" fill="#2f7f8c"/><ellipse cx="36" cy="60.500" rx="20" ry="3.300" fill="#fff4dc"/><path d="M23 18h26q-1 13-6 20t4 18q-2 4-11 4t-11-4q9-11 4-18t-6-20z" fill="#fff9ec" stroke="#c9b88f" stroke-width="1.500"/><path d="M25 27h22q-2 8-5.500 12t3.500 16q-2 3-9 3t-9-3q7-12 3.500-16T25 27z" fill="#b8431f"/><path d="M31 13q-4-4 0-7M41 13q-4-4 0-7" stroke="#8d8468" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  birlikte: '<svg viewBox="0 0 72 72"><path d="M12 34h48v28H12z" fill="#f2b04a"/><path d="M6 36L36 10l30 26z" fill="#3d8a63"/><path d="M50 12h7v14l-7-6z" fill="#8a4f2a"/><path d="M30 44h12v18H30z" fill="#8a4f2a"/><path d="M17 42h9v9h-9zM46 42h9v9h-9z" fill="#fff4dc"/><path d="M21.500 42v9M17 46.500h9M50.500 42v9M46 46.500h9" stroke="#8a4f2a" stroke-width="1.300"/><circle cx="39" cy="54" r="1.300" fill="#ffe3a3"/></svg>',
  // sofradakiler (kuşbakışı)
  cay: '<svg viewBox="0 0 120 120"><circle cx="62" cy="64" r="52" fill="#12333b" opacity=".35"/><circle cx="60" cy="60" r="52" fill="#fff8ea"/><circle cx="60" cy="60" r="46" fill="none" stroke="#c4553b" stroke-width="3" stroke-dasharray="7 5"/><circle cx="60" cy="60" r="33" fill="#efe3c8"/><circle cx="60" cy="60" r="25" fill="#fffdf6"/><circle cx="60" cy="60" r="21" fill="#a83a19"/><path d="M45 54a17 17 0 0 1 14-11" stroke="#e79a6c" stroke-width="3.500" fill="none" stroke-linecap="round"/><path d="M84 88L104 28" stroke="#8b979b" stroke-width="4" stroke-linecap="round"/><ellipse cx="82" cy="93" rx="6" ry="9.500" transform="rotate(18 82 93)" fill="#a9b5b8"/></svg>',
  simit: '<svg viewBox="0 0 140 140"><circle cx="73" cy="75" r="62" fill="#12333b" opacity=".35"/><circle cx="70" cy="70" r="62" fill="#f7f1e3"/><circle cx="70" cy="70" r="54" fill="none" stroke="#2f7f8c" stroke-width="2.500"/><circle cx="70" cy="70" r="31" fill="none" stroke="#8f4d1c" stroke-width="23"/><circle cx="69" cy="68.500" r="31" fill="none" stroke="#bf7430" stroke-width="18"/><path d="M42 54q6-14 20-18M98 58q6 16-3 28M58 101q-13-4-18-16" stroke="#e2a45e" stroke-width="4" fill="none" stroke-linecap="round"/><g fill="#fbe7bd">' +
    [[70, 33], [83, 40], [96, 47], [104, 62], [97, 74], [101, 89], [88, 96], [77, 104], [63, 98], [50, 103], [45, 88], [34, 80], [41, 67], [36, 55], [50, 48], [57, 36], [78, 30], [108, 76], [92, 105], [33, 68]].map(function (n, i) { return '<ellipse cx="' + n[0] + '" cy="' + n[1] + '" rx="3" ry="1.700" transform="rotate(' + i * 47 % 180 + ' ' + n[0] + ' ' + n[1] + ')"/>'; }).join('') + '</g></svg>',
  // çocuk resmi: dolapta hep asılı durur
  resim: '<svg viewBox="0 0 150 110"><rect width="150" height="110" fill="#fffdf4"/><path d="M0 84q36-12 75-3t75-4v33H0z" fill="#9cc98a"/><g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"><circle cx="124" cy="22" r="11" stroke="#eba327" fill="#ffe08a"/><path d="M124 4V1M106 22h-4M110 9l-3-3M139 9l3-3M143 24h4M110 36l-3 3M138 36l3 3" stroke="#eba327"/><path d="M46 52h44v34H46z" stroke="#b5482c" fill="#fbdccb"/><path d="M40 53l28-25 29 25z" stroke="#b5482c" fill="#e2703a"/><path d="M62 86V68h12v18" stroke="#7a4524" fill="#c98b57"/><path d="M52 60h7v7h-7zM78 60h7v7h-7z" stroke="#2f7f8c" fill="#cfe9ee"/><path d="M118 88V68" stroke="#7a4524"/><path d="M118 70q-15-1-12-14t12-12 12 12-12 14z" stroke="#3d8a63" fill="#7fbf8c"/><path d="M14 92V74M22 94V78" stroke="#3d8a63"/><circle cx="14" cy="70" r="4" stroke="#c94f7c" fill="#f6b8cd"/><circle cx="22" cy="75" r="4" stroke="#7a5bb0" fill="#cdbdec"/></g></svg>'
};
// Mıknatıslar: dilim portakal, yıldız, balık, ev, yaprak
var MIKNATIS = [
  '<circle cx="20" cy="20" r="17" fill="#e8862a"/><circle cx="20" cy="20" r="13.500" fill="#fff0d2"/><g fill="#f5a13a"><path d="M20 18l-6-9q6-3 12 0zM22 19l9-6q3 6 0 13zM20 22l6 9q-6 3-12 0zM18 21l-9 6q-3-7 0-13z"/></g>',
  '<path d="M20 3l5 11 12 1.500-9 8 2.500 12L20 29.500 9.500 35.500l2.500-12-9-8L15 14z" fill="#f0b429" stroke="#b67c0c" stroke-width="1.500" stroke-linejoin="round"/>',
  '<path d="M3 20q12-15 25-3l9-8q-3 11 0 22l-9-8Q15 35 3 20z" fill="#2f7f8c"/><circle cx="12" cy="18" r="2.200" fill="#fff"/><path d="M19 12q4 8 0 16" stroke="#bfe3e4" stroke-width="2" fill="none"/>',
  '<path d="M7 18h26v17H7z" fill="#fff4dc" stroke="#8a4f2a" stroke-width="1.500"/><path d="M3 20L20 4l17 16z" fill="#c4553b"/><path d="M16 35V24h8v11z" fill="#8a4f2a"/>',
  '<path d="M20 36Q3 26 7 8q17-7 25 6 4 13-12 22z" fill="#3d8a63"/><path d="M20 36Q19 22 12 13M18 24l8-5M16 19l1-6" stroke="#cfe8cf" stroke-width="2" fill="none" stroke-linecap="round"/>'
];
function miknatis(i) { return '<svg class="es-mik" viewBox="0 0 40 40" aria-hidden="true">' + MIKNATIS[i % MIKNATIS.length] + '</svg>'; }

/* ---------- Kartlar: [soru, takılırsanız, duygu] ---------- */
var DESTE = {
  cocuk: { ad: 'Çocuk sorar', kim: 'Çocuk sorar, büyük yanıtlar', k: [
    ['Benim yaşımdayken en çok nerede vakit geçirirdin?', 'Orada kimler olurdu? Hangi sesler, hangi kokular vardı?', 'Özlem'],
    ['Okulda seni çok heyecanlandıran bir gün anlatır mısın?', 'O gün yanında kim vardı?', 'Heyecan'],
    ['Sonradan fikrini değiştirdiğin bir şey var mı?', 'Fikrini bir kişi mi değiştirdi, bir olay mı?', 'Merak'],
    ['Bugün seni gülümseten küçük bir şey oldu mu?', 'Aklına gelmezse düne de bakabilirsin.', 'Sevinç'],
    ['Zorlandığın bir işi bırakmayıp sürdürdüğün oldu mu?', 'Sürdürmene ne yardım etti?', 'Gurur'],
    ['Küçükken seni ürküten bir şey var mıydı? Şimdi ona nasıl bakıyorsun?', 'Anlatmak istemezsen başka bir kart çekebiliriz.', 'Tedirginlik'],
    ['Birlikte geçirdiğimiz ama benim hatırlamadığım bir günü anlatır mısın?', 'O gün neredeydik? Hava nasıldı?', 'Şefkat'],
    ['Bir arkadaşınla küsüp barıştığın oldu mu? İlk adımı kim attı?', 'O ilk adımda ne söylendi?', 'Rahatlama'],
    ['Yorulduğunu ben nereden anlayabilirim?', 'O zaman sana ne iyi gelir?', 'Şefkat'],
    ['Çocukken okuduğun ya da dinlediğin bir öyküyü hatırlıyor musun?', 'Baştan sona anlatman gerekmez, aklında kalan yeri yeter.', 'Özlem'],
    ['Bugün en çok neye emek verdin?', 'Bunu fark eden oldu mu?', 'Gurur'],
    ['Birinden özür dilediğin bir anı anlatır mısın?', 'Söylemesi zor muydu? Sonrasında ne oldu?', 'Suçluluk'],
    ['Benden öğrendiğin bir şey var mı?', 'Küçük bir şey de olur: bir sözcük, bir oyun, bir alışkanlık.', 'Hayret'],
    ['Bir günlüğüne benim yerime okula gitsen ilk ne yapardın?', 'Hangi ders seni zorlardı?', 'Merak'],
    ['Sana iyi gelen bir şarkı, bir yer ya da bir koku var mı?', 'Yakındaysa birlikte dinleyelim ya da bakalım.', 'Rahatlama'],
    ['Benim yaşımdayken büyüyünce ne olmak istiyordun?', 'Bu isteğin sonradan değişti mi? Neden?', 'Umut'],
    ['Hiç bir yarışmada ya da oyunda kaybedip çok üzüldüğün oldu mu?', 'O gün sana ne iyi geldi?', 'Hayal kırıklığı'],
    ['Çocukken en yakın arkadaşın kimdi? Birlikte en çok ne yapardınız?', 'Onu en son ne zaman gördün ya da aradın?', 'Özlem']
  ] },
  buyuk: { ad: 'Büyük sorar', kim: 'Büyük sorar, çocuk yanıtlar', k: [
    ['Bugünün hangi parçasını yeniden yaşamak isterdin?', 'Bir teneffüs, yolda geçen beş dakika, bir lokma bile olabilir.', 'Sevinç'],
    ['Bugünlerde okulda seni şaşırtan bir şey oldu mu?', 'Şaşırınca ne yaptın?', 'Hayret'],
    ['Bana bir şey anlattığında ne yapmamı istersin? Dinleyeyim mi, fikir mi vereyim, yanında mı durayım?', 'Yanıtın günden güne değişebilir.', 'Şefkat'],
    ['Bu aralar en çok neyi merak ediyorsun?', 'Yanıtını birlikte arayabiliriz. Hemen bulmasak da olur.', 'Merak'],
    ['Son okuduğun öyküden kim aklında kaldı?', 'Ona bir soru sorabilsen ne sorardın?', 'Merak'],
    ['Canın sıkkınken evin hangi köşesi sana iyi geliyor?', 'O köşede neler var?', 'Rahatlama'],
    ['Seni yeterince anlamadığımı düşündüğün bir konu var mı?', 'Büyüğe not: Yanıtı bitene kadar dinle, açıklamanı sonraya bırak.', 'Yalnızlık'],
    ['Arkadaşlarınla en çok neye gülüyorsunuz?', 'Anlatınca o kadar komik gelmeyebilir, sorun değil.', 'Sevinç'],
    ['Kendinle ilgili hoşuna giden bir şey söyler misin?', 'Aklına gelmezse ben sende gördüğüm bir şeyi söyleyebilirim.', 'Gurur'],
    ['Bu hafta aklına takılan bir şey oldu mu?', 'Anlatmak istediğin kadarı yeter.', 'Kaygı'],
    ['Bir işi kendi başına yapmak istediğinde bunu nasıl fark edeyim?', 'Aramızda küçük bir işaret belirleyebiliriz.', 'Gurur'],
    ['Okulda bir kuralı değiştirebilseydin hangisini değiştirirdin?', 'Bu değişiklik kimin işine yarardı?', 'Umut'],
    ['Son günlerde sana iyi gelen bir yardım oldu mu?', 'O sırada ne söylendi, ne yapıldı?', 'Minnettarlık'],
    ['Sana en son kim yeni bir şey öğretti?', 'Öğrendiğini bana da gösterir misin?', 'Hayranlık'],
    ['Evde birlikte daha sık yapmak istediğin bir şey var mı?', 'On dakikalık küçük bir şey de olur.', 'Umut'],
    ['Bu aralar en çok hangi oyunu, diziyi ya da şarkıyı seviyorsun? Bana biraz anlatır mısın?', 'Büyüğe not: Beğenmesen de dinle. Amaç onun dünyasını tanımak.', 'Heyecan'],
    ['Seni kızdıran bir şey olduğunda sakinleşmene ne yardım ediyor?', 'Ben o sırada ne yaparsam işin kolaylaşır?', 'Öfke'],
    ['Yeni bir şeye başlarken seni en çok ne heyecanlandırır, ne tedirgin eder?', 'İkisi aynı anda da olabilir.', 'Tedirginlik']
  ] },
  birlikte: { ad: 'Birlikte', kim: 'Herkes katılır, isteyen izler', k: [
    ['Herkes gününü bir hava durumu gibi anlatsın: güneşli, sisli, parçalı bulutlu.', 'Hava gün içinde değiştiyse onu da söyleyin.', 'Rahatlama'],
    ['Evdeki bir eşya konuşabilseydi bizim hakkımızda ne anlatırdı?', 'Çaydanlık, terlik, kapı zili. Birini seçin, sesini de siz yapın.', 'Sevinç'],
    ['Sırayla birer cümle ekleyip kısa bir öykü kurun. İlk cümle: “O akşam kapı iki kez çaldı.”', 'Öykü beklenmedik yerlere giderse bırakın gitsin.', 'Heyecan'],
    ['Herkes yanındakinde son günlerde fark ettiği güzel bir davranışı söylesin.', '“Çok iyisin” yerine gördüğünüzü anlatın: “Dün masayı kimse söylemeden topladın.”', 'Minnettarlık'],
    ['Bir dakika hiç konuşmadan evin seslerini dinleyin. Kim ne duydu?', 'Aynı sesi farklı şeylere benzetenler çıkabilir.', 'Hayret'],
    ['Eviniz bir kitap olsaydı adı ne olurdu?', 'Kapağında ne çizili olurdu?', 'Sevinç'],
    ['Herkes özlediği bir tadı söylesin.', 'O tat size kimi ya da nereyi hatırlatıyor?', 'Özlem'],
    ['Eski bir fotoğraf bulun. Fotoğraf çekilmeden hemen önce ne olmuş olabilir?', 'Bilen anlatsın, bilmeyen uydursun.', 'Özlem'],
    ['Bu hafta için herkes on dakikalık bir plan önersin. Birini seçin.', 'Seçilmeyenleri bir kâğıda yazıp saklayın.', 'Umut'],
    ['Sırayla “Günaydın” deyin, her seferinde sesinizde başka bir duygu olsun. Ötekiler ne duyduğunu söylesin.', 'Ses tek başına kesin bir şey söylemez. Ne anlatmak istediğini sahibine sorun.', 'Merak'],
    ['Evde küçük bir gelenek başlatsanız ne olurdu?', 'Haftada bir kez yapılacak kadar kolay bir şey seçin.', 'Umut'],
    ['İsteyen, bugün zor gelen bir anı tek cümleyle söylesin. Ötekiler yalnızca dinlesin.', 'Öğüt vermeden “Seni duydum” demek yeter.', 'Üzüntü'],
    ['Aynı masalı iki kişi anlatsın: biri kahramanın, öbürü başka birinin gözünden.', 'İkisi hangi yerde birbirinden ayrıldı?', 'Merak'],
    ['Birbirinizin sevdiği bir şeyi tahmin edin: bir renk, bir mevsim, evde bir köşe.', 'Sizi en çok şaşırtan yanıt hangisiydi?', 'Hayret'],
    ['Herkes “İyi ki” diye başlayan bir cümle kursun.', 'Cümle bir kişi, bir yer ya da küçük bir olay hakkında olabilir.', 'Minnettarlık'],
    ['Herkes bu hafta ilk kez denediği ya da denemek istediği bir şeyi söylesin.', 'Yeni bir yemek, yeni bir yol, yeni bir sözcük. Küçük şeyler de sayılır.', 'Merak'],
    ['Sırayla sessiz sinema oynayın: bir duyguyu konuşmadan anlatın, ötekiler tahmin etsin.', 'Yanlış tahmin de iyidir. Aynı yüz ifadesi farklı duygulara benzeyebilir.', 'Heyecan'],
    ['Herkes evde en sevdiği sesi söylesin: bir kapı sesi, bir kahkaha, bir çaydanlık.', 'O sesi duyunca aklınıza ne geliyor?', 'Şefkat']
  ] }
};
var SIRA = ['cocuk', 'buyuk', 'birlikte'];

/* ---------- Öykü ayraçları: {k} karakter, {b} öykünün adı, {o} özeti, {d} duygu ---------- */
var AYRAC = [
  { ad: 'Başlamadan', ikon: 'book', s: [
    '“{b}” adı sana ne düşündürüyor?',
    'Öykünün alt başlığı şöyle: “{o}”. Sence bizi nasıl bir öykü bekliyor?',
    'Kim okusun, kim dinlesin? İstersek yarısında yer değiştirelim.',
    'Öykünün baş kişisi {k}. Bu adı duyunca gözünde nasıl biri canlanıyor?',
    'Okurken durup konuşmak ister misin, yoksa sona mı saklayalım?'
  ] },
  { ad: 'Okurken durup', ikon: 'pause', s: [
    'Sence {k} şu anda ne hissediyor olabilir? Bunu sana hangi cümle düşündürdü?',
    '{k} burada başka ne yapabilirdi?',
    'Bu sahnede kimsenin söylemediği ama senin sezdiğin bir şey var mı?',
    'Bir sonraki sayfada ne olacağını tahmin edelim. Sen ne dersin?',
    'Buraya kadar en çok hangi ayrıntı aklında kaldı?',
    '{k} şu an yanımızda olsaydı ona ne söylemek isterdin?',
    'Bu sahnede {k} dışında biri ne hissediyor olabilir?'
  ] },
  { ad: 'Bitince', ikon: 'book-open-check', s: [
    'Şimdi kapımızı {k} çalsa ona ilk ne sorardın?',
    '“{d}” sözcüğü bu öyküye yakışıyor mu? Yanına başka hangi duyguyu koyardın?',
    'Öykü bir sayfa daha sürseydi o sayfada ne olurdu?',
    'Bu öykü sana bizim evden bir günü hatırlattı mı? Anlatmak istersen dinlerim.',
    'Benim aklımda kalan cümle ile senin aklında kalan aynı mı? Birer cümle seçelim.',
    'Öykünün başında {k} nasıldı, sonunda nasıl? Sence ne değişti?'
  ] }
];
var IPUCU = [
  ['Sınav gibi sorma', '“Ana fikir neydi?” yerine “Neresi aklında kaldı?” konuşmayı daha kolay başlatır.'],
  ['Sen de yanıtla', 'Soruyu sorduktan sonra kendi düşünceni de söyle. Farklı düşünmeniz konuşmayı zenginleştirir.'],
  ['Öyküde kal', '“Sen de böyle mi yapıyorsun?” diye çocuğa dönme. Öyküdeki kişiyi konuşmak daha rahattır, isteyen kendinden de söz eder.'],
  ['Sessizliği bekle', 'Yanıt hemen gelmeyebilir. Biraz sus, sonra istersen konuyu değiştir.']
];

/* ---------- Şunun yerine şu: [kim söyler, ağızdan kaçan, yerine, neden] ---------- */
var SOZ = [
  ['Büyükten çocuğa', 'Bunda üzülecek ne var?', 'Bu seni üzmüş. Anlatmak ister misin?', 'Olay küçük görünse de duygu küçük olmayabilir. Bu söz önce duyguya yer açıyor.'],
  ['Çocuktan büyüğe', 'Beni hiç dinlemiyorsun!', 'Bunu anlatırken bana bakmanı istiyorum, benim için önemli.', '“Hiç” sözcüğü karşındakini savunmaya geçirebilir. Bu cümle ne istediğini açıkça söylüyor.'],
  ['Büyükten çocuğa', 'Sana kaç kere söyledim!', 'Çantan yine kapının önünde kaldı. Unutmamak için ne yapabiliriz?', 'Geçmişi saymak yerine şu anı anlatıyor ve çözümü birlikte arıyor.'],
  ['Çocuktan büyüğe', 'Boş ver, anlamazsın.', 'Şu an anlatmakta zorlanıyorum. Akşam yeniden dener miyiz?', 'Kapıyı kapatmıyor, konuşmayı daha uygun bir zamana bırakıyor.'],
  ['Büyükten çocuğa', 'Kuzenin hiç böyle yapmıyor.', 'Burada zorlandığını görüyorum. İşini ne kolaylaştırır?', 'Karşılaştırma, konuyu başka birine taşır. Bu söz ikinizin arasında kalıyor.'],
  ['Çocuktan büyüğe', 'Bana karışma!', 'Önce kendim denemek istiyorum. Takılırsam sana sorarım.', 'Hem istediğin alanı anlatıyor hem de yardımın yolunu açık tutuyor.'],
  ['Büyükten çocuğa', 'Ağlama artık.', 'Ağlayabilirsin, yanındayım.', 'Duyguyu durdurmaya çalışmıyor, ona eşlik ediyor. Bazen söz de gerekmez, yanında oturmak yeter.'],
  ['Çocuktan büyüğe', 'Bir şeyim yok.', 'Canım sıkkın ama şimdi konuşmak istemiyorum. Biraz yalnız kalayım.', 'Anlatmak zorunda değilsin. Yalnız kalmak istediğini söylemek de karşındakine yol gösterir.'],
  ['Büyükten çocuğa', 'Abartıyorsun.', 'Bu sana çok gelmiş. En zor yanı neydi?', 'Duygunun boyunu ölçmek yerine merak ediyor.'],
  ['İkisi de söyler', 'Okul nasıldı? İyi. İş nasıldı? İyi.', 'Bugün en çok neye güldün?', 'Küçük ve belirli bir soruya tek sözcükten uzun bir yanıt vermek daha kolay olabilir.'],
  ['Çocuktan büyüğe', 'Sen hep kardeşimi tutuyorsun!', 'Az önce bana haksızlık yapıldığını düşündüm. Beni de dinler misin?', '“Hep” demek yerine yaşadığın anı anlatıyor ve ne istediğini söylüyor.'],
  ['Kardeşler arasında', 'Odamdan çık!', 'Şu an yalnız kalmak istiyorum. Yarım saat sonra birlikte oynayalım mı?', 'Sınırını söylüyor ama kardeşini de geri çevirmiyor. Bir saat vermek beklemeyi kolaylaştırır.'],
  ['Çocuktan büyüğe', 'Yapamıyorum işte!', 'Burada takıldım. Bana yalnızca şu adımı gösterir misin?', 'Neresinde zorlandığını söylemek, karşındakinin sana doğru yerden yardım etmesini sağlar.'],
  ['Büyükten çocuğa', 'Bırak şu telefonu!', 'Yemekte seninle konuşmak istiyorum. Telefonu on dakika kenara koyabilir miyiz?', 'Emir vermek yerine neden istediğini söylüyor. Süre belli olunca kabul etmek kolaylaşır.']
];

function karistir(n) { var d = [], i, j, t; for (i = 0; i < n; i++) d.push(i); for (i = n - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = d[i]; d[i] = d[j]; d[j] = t; } return d; }

DO.atolye.ekle({
  id: 'evde-sohbet', ad: 'Evde Sohbet Kartları', oda: 'sinif', ikon: 'messages-square', sure: '3 dk', sira: 5, kapak: KAPAK,
  ozet: 'Sofrada, yolda ya da çay içerken birbirinize soracağınız 54 kart.',
  kur: function (kok, a) {
    var el = a.el, dolap = okuDolap(), cekilen = [], tur = 0, simdi = null, sekme = 'kart', kalan = {}, bitti = false;
    var yazilabilir = !document.documentElement.classList.contains('cercevede');

    function okuDolap() {
      var v = a.yukle({}), d = v && Array.isArray(v.dolap) ? v.dolap : [];
      return d.filter(function (x) { return x && typeof x.m === 'string' && x.m && typeof x.u === 'string'; }).slice(0, 40);
    }
    function dugme(sinif, ikon, yazi, tik) { return el('button', { type: 'button', class: ('dugme ' + sinif).trim(), onclick: tik }, [ikon, el('span', {}, yazi)]); }
    function asili(m) { return dolap.some(function (x) { return x.m === m; }); }
    // Dolap notu: u = üst yazı, m = metin, e = ek satır, z = kâğıt rengi
    function as(not) {
      if (asili(not.m)) dolap = dolap.filter(function (x) { return x.m !== not.m; });
      else if (dolap.length >= 40) { a.bildir('Dolap kapağı doldu. Yeni not için birini indirebilirsin.'); return; }
      else dolap.push(not);
      a.kaydet({ dolap: dolap }); dolapCiz(); a.bildir(asili(not.m) ? 'Buzdolabına asıldı.' : 'Buzdolabından indirildi.');
    }
    // Basınca durumu değişen "Dolaba as" düğmesi
    function asDugmesi(notFn, sinif) {
      var b = el('button', { type: 'button', class: 'dugme ' + (sinif || 'ikincil'), onclick: function () { as(notFn()); b.ciz(); } });
      b.ciz = function () { var v = asili(notFn().m); b.setAttribute('aria-pressed', String(v)); b.replaceChildren(v ? a.ikon('check') : a.ikon('pin'), el('span', {}, v ? 'Asıldı' : 'Dolaba as')); };
      b.ciz(); return b;
    }

    kok.append(el('p', { class: 'giris' }, 'Bir kart çekin, sorun, dinleyin. Sofrada da olur, yolda da. İsteyen yanıtlar, isteyen “pas” der.'));

    /* ---------- Sekmeler ---------- */
    var SEKME = [['kart', 'Kartlar', a.ikon('messages-square')], ['oyku', 'Öyküden', a.ikon('book-open')], ['soz', 'Sözler', a.ikon('message-circle')], ['dolap', 'Buzdolabı', a.ikon('refrigerator')]], sekmeD = {}, panel = {};
    var serit = el('div', { class: 'es-sekme', role: 'tablist', 'aria-label': 'Bölümler' }, SEKME.map(function (s, i) {
      return sekmeD[s[0]] = el('button', { type: 'button', role: 'tab', id: 'es-t-' + s[0], 'aria-controls': 'es-p-' + s[0], onclick: function () { sekmeSec(s[0]); },
        onkeydown: function (o) { var n = { ArrowRight: i + 1, ArrowLeft: i + 3, Home: 0, End: 3 }[o.key]; if (n == null) return; o.preventDefault(); sekmeSec(SEKME[n % 4][0]); sekmeD[sekme].focus(); } }, [s[2], el('span', {}, s[1])]);
    }));
    kok.append(serit);
    SEKME.forEach(function (s) { kok.append(panel[s[0]] = el('section', { class: 'es-panel', id: 'es-p-' + s[0], role: 'tabpanel', 'aria-labelledby': 'es-t-' + s[0] })); });
    function sekmeSec(id) {
      sekme = id; SEKME.forEach(function (s) { var v = s[0] === id; sekmeD[s[0]].setAttribute('aria-selected', String(v)); sekmeD[s[0]].tabIndex = v ? 0 : -1; panel[s[0]].hidden = !v; });
      var b = kok.querySelector('.at-bitis'); if (b) b.remove(); if (id !== 'dolap') DO.$$('.es-as', kok).forEach(function (x) { x.ciz(); });
    }

    /* ---------- 1. Sofra ---------- */
    var kart = el('div', { class: 'es-kart', role: 'status', 'aria-live': 'polite' }), destelerD = {};
    var desteler = el('div', { class: 'es-desteler', role: 'group', 'aria-label': 'Desteler' }, SIRA.map(function (d) {
      var c = el('span', { class: 'es-motif', 'aria-hidden': 'true' }); c.innerHTML = CIZIM[d];
      return destelerD[d] = el('button', { type: 'button', class: 'es-deste', 'data-deste': d, 'aria-label': DESTE[d].ad + ' destesinden kart çek', onclick: function () { cek(d); } }, [c, el('strong', {}, DESTE[d].ad)]);
    }));
    var cay = el('span', { class: 'es-cay', 'aria-hidden': 'true' }), simit = el('span', { class: 'es-simit', 'aria-hidden': 'true' }); cay.innerHTML = CIZIM.cay; simit.innerHTML = CIZIM.simit;
    var ana = dugme('', a.ikon('layers'), 'Kart çek', function () { cek(SIRA[tur % 3]); });
    var kartAs = asDugmesi(kartNotu); kartAs.classList.add('es-as');
    var pas = dugme('ikincil', a.ikon('refresh-cw'), 'Pas geç', function () { cekilen.pop(); cek(simdi.d); }); pas.setAttribute('aria-label', 'Pas geç, aynı desteden başka soru');
    var kapa = dugme('sade', a.ikon('check'), 'Sofrayı topla', bitir);
    function kartNotu() { if (!simdi) return { u: '', m: '' }; var k = DESTE[simdi.d].k[simdi.i]; return { u: DESTE[simdi.d].ad, m: k[0], e: k[1], z: simdi.d }; }
    function cek(d) {
      if (!kalan[d] || !kalan[d].length) { kalan[d] = karistir(DESTE[d].k.length); if (simdi && simdi.d === d && kalan[d][kalan[d].length - 1] === simdi.i) kalan[d].reverse(); }
      simdi = { d: d, i: kalan[d].pop() }; cekilen.push(simdi); tur = SIRA.indexOf(d) + 1; kartCiz();
      if (cekilen.length === 6 && !bitti) a.bildir('Altı kart oldu. Devam edebilir ya da burada bırakabilirsiniz.');
    }
    function kartCiz() {
      var b = kok.querySelector('.at-bitis'); if (b) b.remove();
      var D = simdi && DESTE[simdi.d], k = D && D.k[simdi.i];
      kart.dataset.deste = simdi ? simdi.d : ''; kart.classList.toggle('bos', !simdi);
      kart.replaceChildren(el('p', { class: 'es-kim' }, [el('span', {}, D ? D.kim : 'Sofra kuruldu'), simdi ? el('span', { class: 'es-kacinci' }, cekilen.length + '. kart') : null]), el('p', { class: 'es-soru' }, k ? k[0] : 'İlk kartı kim çekiyor?'),
        el('p', { class: 'es-ipucu' }, k ? [el('strong', {}, 'Takılırsanız: '), k[1]] : 'Soran kişi bir desteye dokunsun ya da “Kart çek” ile sırayı bize bıraksın. Soruyu sesli okuyun, yanıtı sonuna kadar dinleyin.'));
      SIRA.forEach(function (d) { destelerD[d].classList.toggle('secili', !!simdi && simdi.d === d); });
      ana.lastChild.textContent = simdi ? 'Sıradaki kart' : 'Kart çek'; pas.hidden = kartAs.hidden = kapa.hidden = !simdi; kartAs.ciz();
      if (simdi && !a.sakin) { kart.classList.remove('geldi'); void kart.offsetWidth; kart.classList.add('geldi'); }
    }
    function bitir() {
      bitti = true; var g = [], n = cekilen.length;
      cekilen.forEach(function (c) { var d = DESTE[c.d].k[c.i][2]; if (g.indexOf(d) < 0) g.push(d); });
      var son = DESTE[simdi.d].k[simdi.i][0], asN = cekilen.filter(function (c) { return asili(DESTE[c.d].k[c.i][0]); }).length;
      a.bitir({ baslik: 'Sofra toplandı', metin: (n === 1 ? 'Sofrada bir kart açtınız.' : 'Sofrada ' + n + ' kart açtınız.') + ' Birbiriniz hakkında yeni öğrendiğiniz bir şey oldu mu? Kalkmadan herkes dinlediği için karşısındakine teşekkür etsin. ' + (asN ? 'Dolaba astığınız ' + (asN === 1 ? 'kart' : asN + ' kart') + ' başka bir gün sizi bekliyor.' : 'Yarım kalan konu varsa kartı dolaba asın, başka bir gün sürdürün.') + ' Konuşurken adı geçen duygular aşağıda.', duygular: g.slice(-3), not: 'Evde konuştuğumuz sorulardan biri: ' + son });
    }
    panel.kart.append(el('div', { class: 'es-sofra' }, [desteler, kart, cay, simit]), el('div', { class: 'at-dugmeler es-eylem' }, [ana, pas, kartAs, kapa]),
      el('p', { class: 'soluk kucuk' }, 'Kartlar birini sınamak için değil. Bir yanıt sizi düşündürürse o an üstüne gitmeyin, sakin bir zamanda baş başa yeniden konuşun.'));

    /* ---------- 2. Öyküden konuşmak ---------- */
    var oykuler = (DO.hikayeler || []).slice().sort(function (x, y) { return x.baslik.localeCompare(y.baslik, 'tr'); }), oyku = oykuler[Math.floor(Math.random() * oykuler.length)];
    var secici = el('select', { class: 'alan', id: 'es-oyku', onchange: function () { oyku = oykuler[secici.selectedIndex]; ayraclar.forEach(function (x) { x.yaz(false); }); } }, oykuler.map(function (h) { return el('option', { value: h.id, selected: h === oyku }, h.baslik); }));
    var ayraclar = AYRAC.map(function (A, n) {
      var i = Math.floor(Math.random() * A.s.length), soru = el('p', { class: 'es-a-soru', role: 'status' });
      function metin() { return A.s[i].replace('{k}', oyku.karakter).replace('{b}', oyku.baslik).replace('{o}', oyku.ozet).replace('{d}', oyku.ana); }
      var asD = asDugmesi(function () { return { u: '“' + oyku.baslik + '” · ' + A.ad.toLocaleLowerCase('tr'), m: metin(), z: 'oyku' }; }, 'sade'); asD.classList.add('es-as');
      var kutu = el('article', { class: 'es-ayrac', 'data-n': n }, [el('h3', {}, A.ad), soru, el('div', { class: 'es-a-alt' }, [dugme('sade', a.ikon('refresh-cw'), 'Başka soru', function () { i = (i + 1) % A.s.length; yaz(true); }), asD])]);
      function yaz(oyna) { soru.textContent = metin(); asD.ciz(); if (oyna && !a.sakin) { soru.classList.remove('geldi'); void soru.offsetWidth; soru.classList.add('geldi'); } }
      if (oyku) yaz(false); return { dugum: kutu, yaz: yaz };
    });
    panel.oyku.append(el('p', {}, 'Birlikte bir öykü okuyun. Üç ayraç, konuşmaya nereden başlayacağınızı söylesin.'),
      el('div', { class: 'es-oykusec' }, [el('label', { for: 'es-oyku' }, 'Hangi öykü?'), secici]),
      el('div', { class: 'es-ayraclar' }, ayraclar.map(function (x) { return x.dugum; })),
      el('h3', {}, 'Soruyu soran için dört küçük ipucu'),
      el('ul', { class: 'liste es-ipuclari' }, IPUCU.map(function (x) { return el('li', {}, [el('strong', {}, x[0] + '. '), x[1]]); })));

    /* ---------- 3. Şunun yerine şu ---------- */
    var acilan = {}, sozSay = el('p', { class: 'es-sozsay soluk', role: 'status' });
    function sozSayCiz() { var n = Object.keys(acilan).length; sozSay.textContent = !n ? SOZ.length + ' söz var. Birine dokun, yerine ne denebileceğini gör.' : n < SOZ.length ? SOZ.length + ' sözden ' + n + ' tanesini açtın.' : 'Bütün sözleri açtın. Bu hafta denemek istediğin birini dolaba asabilirsin.'; }
    var sozler = el('div', { class: 'es-sozler' }, SOZ.map(function (s, n) {
      var yan = el('div', { class: 'es-yerine', id: 'es-y-' + n, hidden: true }), acik = false, asD = asDugmesi(function () { return { u: 'Yerine şunu dene', m: s[2], e: 'Şunun yerine: “' + s[1] + '”', z: 'soz' }; }, 'sade'); asD.classList.add('es-as');
      yan.append(el('p', { class: 'es-kucukbas' }, 'Şöyle de denebilir'), el('p', { class: 'es-yeni' }, '“' + s[2] + '”'), el('p', { class: 'es-neden' }, s[3]), asD);
      var b = el('button', { type: 'button', class: 'es-ac', 'aria-expanded': 'false', 'aria-controls': 'es-y-' + n, onclick: function () { acik = !acik; yan.hidden = !acik; b.setAttribute('aria-expanded', String(acik)); isaret.textContent = acik ? 'Kapat' : 'Başka nasıl denir?'; if (acik && !acilan[n]) { acilan[n] = 1; sozSayCiz(); } } });
      var isaret = el('span', { class: 'es-isaret' }, 'Başka nasıl denir?');
      b.append(el('span', { class: 'es-kucukbas' }, s[0]), el('span', { class: 'es-eski' }, '“' + s[1] + '”'), isaret);
      return el('article', { class: 'es-soz' }, [b, yan]);
    }));
    var eski = el('input', { class: 'alan', id: 'es-eski', maxlength: 120, autocomplete: 'off' }), yeni = el('input', { class: 'alan', id: 'es-yeni', maxlength: 160, autocomplete: 'off' });
    var bizim = el('form', { class: 'es-bizim', onsubmit: function (o) {
      o.preventDefault(); var y = yeni.value.trim(), x = eski.value.trim(); if (!y) { a.bildir('Önce yerine ne denebileceğini yaz.'); yeni.focus(); return; }
      if (asili(y)) { a.bildir('Bu cümle zaten dolapta.'); return; }
      as({ u: 'Bizim evin cümlesi', m: y, e: x ? 'Şunun yerine: “' + x + '”' : '', z: 'soz' }); if (asili(y)) { eski.value = yeni.value = ''; eski.focus(); }
    } }, [el('h3', {}, 'Sizin evin cümlesi'), el('p', { class: 'soluk' }, 'Evde sık duyduğunuz bir sözü ve yerine deneyeceğinizi yazın. Dolaba asılır, yalnızca bu cihazda kalır.'), el('div', { class: 'es-iki' }, [el('div', {}, [el('label', { for: 'es-eski' }, 'Ağzımızdan kaçan söz'), eski]), el('div', {}, [el('label', { for: 'es-yeni' }, 'Yerine deneyeceğimiz söz'), yeni])]), el('div', {}, el('button', { type: 'submit', class: 'dugme ikincil' }, [a.ikon('pin'), 'Dolaba as']))]);
    panel.soz.append(el('p', {}, 'Bu sözler herkesin ağzından kaçabilir. Önce kendin düşün: Sen olsan nasıl söylerdin? Sonra kâğıdı aç, karşılaştır. Buradaki tek doğru yanıt değil, yalnızca bir örnek.'), sozSay, sozler, bizim); sozSayCiz();
    a.guvenli(eski); a.guvenli(yeni);

    /* ---------- 4. Buzdolabı ---------- */
    var kapi = el('div', { class: 'es-kapi' }), sayac = el('p', { class: 'es-sayac', role: 'status' });
    var secim = [['cocuk', 'Çocuk sorar'], ['buyuk', 'Büyük sorar'], ['birlikte', 'Birlikte'], ['soz', 'Şunun yerine şu'], ['dolap', 'Dolapta asılı olanlar']].map(function (s, i) {
      var g = el('input', { type: 'checkbox', value: s[0], checked: i < 3, onchange: basimCiz }); return { ad: s[0], g: g, d: el('label', { class: 'es-kutu' }, [g, el('span', {}, s[1])]) };
    });
    var basimD = dugme('', a.ikon('printer'), 'Kartları yazdır', function () { a.yazdir(kagit()); }), basimS = el('p', { class: 'soluk kucuk' });
    function notlar() {
      var r = [];
      secim.forEach(function (s) {
        if (!s.g.checked) return;
        if (DESTE[s.ad]) DESTE[s.ad].k.forEach(function (k) { r.push({ u: DESTE[s.ad].ad, m: k[0], e: k[1], z: s.ad }); });
        else if (s.ad === 'soz') SOZ.forEach(function (k) { r.push({ u: 'Şunun yerine: “' + k[1] + '”', m: '“' + k[2] + '”', e: k[3], z: 'soz' }); });
        else dolap.forEach(function (d) { r.push(d); });
      }); return r;
    }
    function basimCiz() { var n = notlar().length; basimD.disabled = !n; basimS.textContent = n ? n + ' kart, ' + Math.ceil(n / 8) + ' sayfa. Kesik çizgilerden kesip bir kavanoza koyabilirsiniz.' : 'Yazdırmak için en az bir deste seçin.'; }
    function kagit() {
      var k = el('div', { class: 'at-evde-sohbet es-kagit' }), n = notlar(), i, s;
      for (i = 0; i < n.length; i += 8) { s = el('div', { class: 'es-sayfa' }, n.slice(i, i + 8).map(function (x) { return el('div', { class: 'es-bas', 'data-deste': x.z }, [el('p', { class: 'es-b-ust' }, x.u), el('p', { class: 'es-b-soru' }, x.m), x.e ? el('p', { class: 'es-b-ek' }, x.e) : null]); })); k.append(s); }
      return k;
    }
    function dolapCiz() {
      if (!kapi) return; kapi.replaceChildren();
      var resim = el('div', { class: 'es-resim', role: 'img', 'aria-label': 'Dolapta asılı bir çocuk resmi: ev, ağaç, güneş' }); resim.innerHTML = CIZIM.resim + miknatis(0); kapi.append(resim);
      if (!dolap.length) { var bos = el('div', { class: 'es-notu bos' }); bos.innerHTML = miknatis(1); bos.append(el('p', { class: 'es-n-metin' }, 'Kapakta yer var.'), el('p', { class: 'es-n-ek' }, 'Beğendiğin kartta “Dolaba as” düğmesine bas, buraya gelsin.')); kapi.append(bos); }
      dolap.forEach(function (x, i) {
        var d = el('article', { class: 'es-notu', 'data-deste': x.z || '' }); d.innerHTML = miknatis(i + 1);
        d.append(el('p', { class: 'es-n-ust' }, x.u), el('p', { class: 'es-n-metin' }, x.m), x.e ? el('p', { class: 'es-n-ek' }, x.e) : '',
          el('button', { type: 'button', class: 'es-indir', 'aria-label': 'Dolaptan indir: ' + x.m, onclick: function () { as(x); var h = DO.$$('.es-indir', kapi); (h[Math.min(i, h.length - 1)] || sekmeD.dolap).focus(); } }, [a.ikon('x'), 'İndir']));
        kapi.append(d);
      });
      sayac.textContent = dolap.length ? 'Kapakta ' + dolap.length + ' not asılı. Bu cihazda saklanır.' : 'Şimdilik yalnızca bir resim asılı.'; basimCiz();
    }
    panel.dolap.append(sayac, el('div', { class: 'es-dolap' }, [el('span', { class: 'es-kulp', 'aria-hidden': 'true' }), kapi]));
    if (yazilabilir) panel.dolap.append(el('fieldset', { class: 'es-basim' }, [el('legend', {}, 'Kâğıda bas'), el('div', { class: 'es-kutular' }, secim.map(function (s) { return s.d; })), el('div', { class: 'at-dugmeler' }, basimD), basimS]));

    dolapCiz(); kartCiz(); sekmeSec('kart');
    return function () { /* a.* yardımcıları kendiliğinden temizlenir */ };
  }
});
