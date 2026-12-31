// ORTAK YANLARIMIZ — iki kişi aynı cihazda sırayla, gizlice yanıtlar; sonra iki piknik örtüsü üst üste gelir.
// Çayıra tepeden bakılır: her yanıt bir ahşap puldur. Aynı seçim ortadaki kesişime, yakın seçim ipe, ayrı seçim kenara düşer.
// Hiçbir yanıt ya da ad kaydedilmez; her şey bu pencerenin belleğinde durur.

/* ---------- Soru sepetleri ----------
   Her soruda dört seçenek var. İlk ikisi birbirine yakın, son ikisi birbirine yakındır; y: bu yakınlığın cümlesi, k: sohbet sorusu. */
var SEPET = {
  gun: { ad: 'Gündelik', acik: 'Hava, sesler, saatler', s: [
    { s: 'Günün hangi saati sana daha yakın?', o: [{ m: 'Sabahın erkeni', ikon: 'sunrise' }, { m: 'Öğle vakti', ikon: 'sun' }, { m: 'Akşamüstü', ikon: 'sunset' }, { m: 'Gece', ikon: 'moon' }],
      y: ['İkiniz de günün aydınlık saatlerini seçtiniz.', 'İkiniz de gün biterken kendinize geliyorsunuz.'], k: 'O saatte en çok ne yapmayı seversin?' },
    { s: 'Hangi hava seni dışarı çağırır?', o: [{ m: 'Güneşli', ikon: 'cloud-sun' }, { m: 'Rüzgârlı', ikon: 'wind' }, { m: 'Yağmurlu', ikon: 'cloud-rain' }, { m: 'Karlı', ikon: 'snowflake' }],
      y: ['Güneş ve rüzgâr: ikisi birden olunca tam uçurtma havası.', 'Yağmur da kar da gökten düşüyor. İkiniz de ıslanmayı göze alıyorsunuz.'], k: 'Böyle bir havada dışarı çıksan ilk nereye giderdin?' },
    { s: 'Meyve tabağında elin önce hangisine gider?', o: [{ m: 'Elma', ikon: 'apple' }, { m: 'Muz', ikon: 'banana' }, { m: 'Kiraz', ikon: 'cherry' }, { m: 'Üzüm', ikon: 'grape' }],
      y: ['Elma da muz da çantaya atılıp yolda yenir.', 'Kiraz da üzüm de tek tek, sohbet ederken yenir.'], k: 'Bu meyveyi en son nerede, kiminle yemiştin?' },
    { s: 'Uzun bir yolculukta vakit nasıl geçer?', o: [{ m: 'Müzik dinleyerek', ikon: 'headphones' }, { m: 'Camdan bakarak', ikon: 'bus' }, { m: 'Sohbet ederek', ikon: 'message-circle' }, { m: 'Oyun oynayarak', ikon: 'dices' }],
      y: ['İkiniz de yolda dalıp gitmeyi seviyorsunuz.', 'İkiniz de yolda yanındakine sesleniyorsunuz.'], k: 'Yolda en çok neye bakmayı seversin?' },
    { s: 'Hangi ses seni gülümsetir?', o: [{ m: 'Kedi mırıltısı', ikon: 'cat' }, { m: 'Dalga sesi', ikon: 'waves' }, { m: 'Bir kahkaha', ikon: 'laugh' }, { m: 'Teneffüs zili', ikon: 'bell' }],
      y: ['İkiniz de alçak ve düzenli bir ses seçtiniz.', 'İkiniz de birden ortalığı canlandıran bir ses seçtiniz.'], k: 'Peki hangi sesi hiç duymasan da olur?' },
    { s: 'Hangi mevsim biraz daha uzun sürsün?', o: [{ m: 'İlkbahar', ikon: 'flower' }, { m: 'Yaz', ikon: 'tree-palm' }, { m: 'Sonbahar', ikon: 'leaf' }, { m: 'Kış', ikon: 'snowflake' }],
      y: ['İkiniz de günlerin uzadığı ayları seçtiniz.', 'İkiniz de kalın bir hırkaya sarınılan ayları seçtiniz.'], k: 'O mevsimin geldiğini ilk neyden anlarsın?' },
    { s: 'Yeni bir deftere ilk ne yaparsın?', o: [{ m: 'Adımı yazarım', ikon: 'pen-line' }, { m: 'Kapağını süslerim', ikon: 'sticker' }, { m: 'Sayfalarını koklarım', ikon: 'notebook' }, { m: 'Kıyamam, saklarım', ikon: 'archive' }],
      y: ['İkiniz de defteri hemen kendinizin yapıyorsunuz.', 'İkiniz de önce yeni olmasının tadını çıkarıyorsunuz.'], k: 'Boş bir defterin olsa içini neyle doldururdun?' },
    { s: 'Kaybolan bir şeyi aramaya nereden başlarsın?', o: [{ m: 'Çantamdan', ikon: 'backpack' }, { m: 'Son durduğum yerden', ikon: 'map-pin' }, { m: 'Birine sorarak', ikon: 'message-circle-question' }, { m: 'Biraz bekleyerek', ikon: 'hourglass' }],
      y: ['İkiniz de adım adım geriye gidiyorsunuz.', 'İkiniz de tek başınıza aramıyorsunuz: biri insanlara, biri zamana güveniyor.'], k: 'Bulunca en çok sevindiğin eşya neydi?' }
  ] },
  okul: { ad: 'Okul ve oyun', acik: 'Teneffüs, grup işi, merak', s: [
    { s: 'Zil çaldı. İlk nereye gidersin?', o: [{ m: 'Bahçeye', ikon: 'trees' }, { m: 'Kantine', ikon: 'store' }, { m: 'Kitaplığa', ikon: 'library' }, { m: 'Sıramda kalırım', ikon: 'armchair' }],
      y: ['İkiniz de sınıftan çıkıp kalabalığa karışıyorsunuz.', 'İkiniz de sesin azaldığı bir köşe seçtiniz.'], k: 'Teneffüs iki katı uzun olsaydı ne yapardın?' },
    { s: 'Grup ödevinde hangi iş senin olsun?', o: [{ m: 'Araştırmak', ikon: 'search' }, { m: 'Yazmak', ikon: 'pen-line' }, { m: 'Çizmek', ikon: 'palette' }, { m: 'Anlatmak', ikon: 'mic' }],
      y: ['İkiniz de ödevin içini hazırlamayı seçtiniz.', 'İkiniz de ödevi başkalarına ulaştırmayı seçtiniz.'], k: 'Birlikte bir ödev yapsaydınız işi nasıl bölüşürdünüz?', tek: 'Küçük hâlinle aynı grupta olsan işi nasıl bölüşürdünüz?' },
    { s: 'Hangi oyuna hemen katılırsın?', o: [{ m: 'Saklambaç', ikon: 'eye-off' }, { m: 'Yakar top', ikon: 'volleyball' }, { m: 'İsim şehir', ikon: 'list-ordered' }, { m: 'Satranç', ikon: 'chess-knight' }],
      y: ['İkiniz de koşup kaçmalı bir oyun seçtiniz.', 'İkiniz de oturup düşünmeli bir oyun seçtiniz.'], k: 'Bu oyunda bildiğin bir incelik var mı?' },
    { s: 'Yeni bir şeyi en iyi nasıl öğrenirsin?', o: [{ m: 'İzleyerek', ikon: 'eye' }, { m: 'Okuyarak', ikon: 'book-open' }, { m: 'Deneyerek', ikon: 'wrench' }, { m: 'Birine anlatarak', ikon: 'messages-square' }],
      y: ['İkiniz de önce durup bakıyorsunuz.', 'İkiniz de işin içine girince öğreniyorsunuz.'], k: 'En son böyle öğrendiğin şey neydi?' },
    { s: 'Sınıf panosunda hangi köşe senin olsun?', o: [{ m: 'Fotoğraflar', ikon: 'camera' }, { m: 'Haberler', ikon: 'newspaper' }, { m: 'Bilmeceler', ikon: 'puzzle' }, { m: 'Şiirler', ikon: 'feather' }],
      y: ['İkiniz de olup biteni yakalayan bir köşe seçtiniz.', 'İkiniz de sözcüklerle oynanan bir köşe seçtiniz.'], k: 'Köşene bu hafta ne asardın?' },
    { s: 'Bir oyunda en çok neyi seversin?', o: [{ m: 'Takım olmayı', ikon: 'users' }, { m: 'Kural koymayı', ikon: 'scroll-text' }, { m: 'Saçma anları', ikon: 'laugh' }, { m: 'Sonunu merak etmeyi', ikon: 'hourglass' }],
      y: ['İkiniz de oyunun nasıl kurulduğuna bakıyorsunuz.', 'İkiniz de oyunun beklenmedik yanını seviyorsunuz.'], k: 'Unutamadığın bir oyun anı var mı?' },
    { s: 'Sınıfa bir şey getirebilsen hangisi olurdu?', o: [{ m: 'Bir saksı fidan', ikon: 'sprout' }, { m: 'Bir akvaryum', ikon: 'fish' }, { m: 'Eski bir radyo', ikon: 'radio' }, { m: 'Dev bir yapboz', ikon: 'puzzle' }],
      y: ['İkiniz de canlı ve bakım isteyen bir şey seçtiniz.', 'İkiniz de herkesi başına toplayan bir şey seçtiniz.'], k: 'Onu sınıfta nereye koyardın?' },
    { s: 'Ders boş geçti. Ne yapalım?', o: [{ m: 'Film izleyelim', ikon: 'clapperboard' }, { m: 'Müzik açalım', ikon: 'music' }, { m: 'Top oynayalım', ikon: 'volleyball' }, { m: 'Resim yapalım', ikon: 'paintbrush' }],
      y: ['İkiniz de arkanıza yaslanmayı seçtiniz.', 'İkiniz de elinizi kolunuzu çalıştırmayı seçtiniz.'], k: 'Seçim sana kalsa listenin başına ne koyardın?' }
  ] },
  hayal: { ad: 'Hayal', acik: 'Adalar, icatlar, kapılar', s: [
    { s: 'Bir günlüğüne nerede olmak isterdin?', o: [{ m: 'Denizin altında', ikon: 'fish' }, { m: 'Uzayda', ikon: 'orbit' }, { m: 'Bir dağın başında', ikon: 'mountain' }, { m: 'Ormanın içinde', ikon: 'tree-pine' }],
      y: ['İkisi de sessiz, ikisinde de süzülerek gezilir.', 'İkiniz de bol havalı, yürüyerek gidilen bir yer seçtiniz.'], k: 'Yanına tek bir şey alabilsen ne alırdın?' },
    { s: 'Küçük bir süper gücün olsa hangisi olsun?', o: [{ m: 'Kuşlarla konuşmak', ikon: 'bird' }, { m: 'Hiç üşümemek', ikon: 'thermometer-sun' }, { m: 'Kaybolanı bulmak', ikon: 'key' }, { m: 'On dakika geri gitmek', ikon: 'history' }],
      y: ['İkiniz de dışarıda daha uzun kalacağınız bir güç seçtiniz.', 'İkiniz de elden kaçanı geri getiren bir güç seçtiniz.'], k: 'Bu gücü ilk ne için kullanırdın?' },
    { s: 'Bir adan olsa ilk ne kurardın?', o: [{ m: 'Bir deniz feneri', ikon: 'lighthouse' }, { m: 'Bir ağaç ev', ikon: 'house' }, { m: 'Bir kitaplık', ikon: 'library' }, { m: 'Açık hava sineması', ikon: 'film' }],
      y: ['İkiniz de yüksekten, uzağa bakılan bir yer kurdunuz.', 'İkiniz de adaya öykülerle başladınız.'], k: 'Adanın adı ne olurdu?' },
    { s: 'Zaman makinesi çalıştı. Nereye?', o: [{ m: 'Dinozorlar çağına', ikon: 'bone' }, { m: 'İlk trenin kalkışına', ikon: 'train-front' }, { m: 'Yüz yıl sonraya', ikon: 'rocket' }, { m: 'Yarın sabaha', ikon: 'calendar' }],
      y: ['İkiniz de geride kalanı merak ediyorsunuz.', 'Biri yüz yıl, biri bir gün: ikiniz de ileriyi merak ediyorsunuz.'], k: 'Oraya varınca ilk neye bakardın?' },
    { s: 'Hangi hayvan seninle konuşsun?', o: [{ m: 'Kedi', ikon: 'cat' }, { m: 'Karga', ikon: 'bird' }, { m: 'Kaplumbağa', ikon: 'turtle' }, { m: 'Sincap', ikon: 'squirrel' }],
      y: ['Kedi de karga da mahallede olup biteni bilir.', 'Kaplumbağa da sincap da saklanmanın ustasıdır.'], k: 'Ona ilk ne sorardın?' },
    { s: 'Bir kapı açıldı. Arkasında ne olsun?', o: [{ m: 'Gizli bir bahçe', ikon: 'flower-2' }, { m: 'Eski bir atölye', ikon: 'hammer' }, { m: 'Bir tiyatro sahnesi', ikon: 'drama' }, { m: 'Bir gemi güvertesi', ikon: 'ship' }],
      y: ['İkiniz de emekle büyüyen, emekle yapılan bir yer seçtiniz.', 'İkiniz de az sonra bir şeyin başlayacağı bir yer seçtiniz.'], k: 'Kapıdan girince burnuna nasıl bir koku gelirdi?' },
    { s: 'Hangi icat senin elinden çıksın?', o: [{ m: 'Hatırlatan kalem', ikon: 'pen' }, { m: 'Kendini toplayan çanta', ikon: 'backpack' }, { m: 'Sessizlik şemsiyesi', ikon: 'umbrella' }, { m: 'Rüya kaydedici', ikon: 'moon-star' }],
      y: ['İkiniz de günlük işleri kolaylaştıran bir şey yaptınız.', 'İkiniz de insanı kendi köşesine götüren bir şey yaptınız.'], k: 'İcadın ilk gün hangi işe yarardı?' },
    { s: 'Bir öyküde kim olmak isterdin?', o: [{ m: 'Yola çıkan', ikon: 'compass' }, { m: 'Haritayı çizen', ikon: 'map' }, { m: 'Gizemi çözen', ikon: 'search' }, { m: 'Herkesi toplayan', ikon: 'users' }],
      y: ['İkinizin de aklı yolda: biri yürüyor, biri çiziyor.', 'İkiniz de dağınık parçaları bir araya getiriyorsunuz.'], k: 'Öykün hangi cümleyle başlardı?' }
  ] },
  duygu: { ad: 'Duygular', acik: 'Sevinç, heyecan, moral', s: [
    { s: 'Canın sıkkınken sana ne iyi gelir?', o: [{ m: 'Müzik dinlemek', ikon: 'headphones' }, { m: 'Yürüyüşe çıkmak', ikon: 'footprints' }, { m: 'Biriyle konuşmak', ikon: 'message-circle' }, { m: 'Sarılmak', ikon: 'heart-handshake' }],
      y: ['İkiniz de önce kendi başınıza biraz hava alıyorsunuz.', 'İkiniz de sıkıntıyı bir yakınınızla hafifletiyorsunuz.'], k: 'Bunun iyi geldiğini ilk ne zaman fark ettin?' },
    { s: 'Çok sevinince ilk ne yaparsın?', o: [{ m: 'Yerimde zıplarım', ikon: 'zap' }, { m: 'Kahkaha atarım', ikon: 'laugh' }, { m: 'İçimden gülümserim', ikon: 'smile' }, { m: 'Bir yere yazarım', ikon: 'notebook-pen' }],
      y: ['İkinizin de sevinci dışarıdan hemen belli oluyor.', 'İkiniz de sevinci önce içinizde tutuyorsunuz.'], k: 'Seni en son böyle sevindiren şey neydi?' },
    { s: 'Heyecanlanınca sende ilk ne olur?', o: [{ m: 'Kalbim hızlanır', ikon: 'heart-pulse' }, { m: 'Avuçlarım terler', ikon: 'droplets' }, { m: 'Yerimde duramam', ikon: 'footprints' }, { m: 'Çok konuşurum', ikon: 'messages-square' }],
      y: ['İkinizin de heyecanı içeride başlıyor, dışarıdan pek görünmüyor.', 'İkinizin de heyecanı hemen dışarıdan belli oluyor.'], k: 'En son ne zaman böyle heyecanlandın?' },
    { s: 'Arkadaşın üzgün görünüyor. İlk ne yaparsın?', o: [{ m: 'Yanına otururum', ikon: 'armchair' }, { m: 'Ne olduğunu sorarım', ikon: 'message-circle-question' }, { m: 'Güldürmeye çalışırım', ikon: 'laugh' }, { m: 'Sevdiği bir şeyi getiririm', ikon: 'gift' }],
      y: ['İkiniz de önce onun yanında durup dinliyorsunuz.', 'İkiniz de onun keyfini yerine getirmeye çalışıyorsunuz.'], k: 'Sen üzgünken biri ne yapsa iyi gelir?' },
    { s: 'Kızdığında sakinleşmene ne yardım eder?', o: [{ m: 'Derin nefes almak', ikon: 'wind' }, { m: 'Biraz yalnız kalmak', ikon: 'door-closed' }, { m: 'Koşmak ya da top oynamak', ikon: 'volleyball' }, { m: 'Bir şeyler çizmek', ikon: 'pencil' }],
      y: ['İkiniz de durup yavaşlayarak sakinleşiyorsunuz.', 'İkiniz de öfkeyi bir işe dökerek sakinleşiyorsunuz.'], k: 'Sakinleştiğini neyden anlarsın?' },
    { s: 'Güzel bir haberi ilk kime söylersin?', o: [{ m: 'Ailemden birine', ikon: 'house' }, { m: 'Yakın bir arkadaşıma', ikon: 'users' }, { m: 'Bir süre kendime saklarım', ikon: 'lock' }, { m: 'Günlüğüme yazarım', ikon: 'notebook' }],
      y: ['İkiniz de haberi hemen bir yakınınıza götürüyorsunuz.', 'İkiniz de haberin tadını önce sessizce çıkarıyorsunuz.'], k: 'En son verdiğin güzel haber neydi?' },
    { s: 'Yeni bir ortama girince ilk ne yaparsın?', o: [{ m: 'Etrafı izlerim', ikon: 'eye' }, { m: 'Tanıdık birini ararım', ikon: 'search' }, { m: 'Biriyle tanışırım', ikon: 'handshake' }, { m: 'Bir şaka yaparım', ikon: 'laugh' }],
      y: ['İkiniz de önce ortamı tanıyıp sonra adım atıyorsunuz.', 'İkiniz de ilk adımı kendiniz atıyorsunuz.'], k: 'Yeni bir yerde seni ne rahatlatır?' },
    { s: 'Hangi an seni daha çok gururlandırır?', o: [{ m: 'Zor bir işi bitirince', ikon: 'flag' }, { m: 'Yeni bir şey öğrenince', ikon: 'lightbulb' }, { m: 'Birine yardım edince', ikon: 'hand-helping' }, { m: 'Takımım kazanınca', ikon: 'trophy' }],
      y: ['İkinizin de gururu kendi emeğinizden geliyor.', 'İkinizin de gururu başkalarıyla birlikte büyüyor.'], k: 'Bugünlerde gurur duyduğun küçük bir şey var mı?' }
  ] }
};
var BOS = { m: 'Geçti', ikon: 'minus' }; // boş bırakılan pulun işareti (derleyici ikon adını buradan bulur)
var ADET = 6, gorulen = []; // gorulen: bu ziyarette çıkan sorular; yeni oyunda önce çıkmayanlar gelir
// Soruların sormadığı ortak yanlar için konuşma başlatıcılar
var IPUCU = ['İkinizin de hiç denemediği bir şey var mı?', 'İkinizin de adını bildiği bir kuş ya da ağaç bulun.', 'İkinizin de sözlerini ezbere bildiği bir şarkı var mı?', 'İkinizin de komik bulduğu bir sözcük arayın.', 'İkinizin de küçükken inandığı bir şey var mı?', 'İkinizin de bir gün öğrenmek istediği bir şey bulun.', 'İkinizin de sıkılınca yaptığı bir şey var mı?'];

/* ---------- Çizimler (hepsi tepeden görünüş) ---------- */
var CIZGILI = '#1f7a78', KARELI = '#c9553a';
function desenler(on) {
  return '<pattern id="' + on + '-c" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path fill="#e3f0e8" d="M0 0h26v26H0z"/><path fill="#5fa9a2" d="M0 0h11v26H0z"/><path fill="#1f7a78" d="M15 0h2.4v26H15z"/></pattern>' +
    '<pattern id="' + on + '-k" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(12)"><path fill="#fdeadd" d="M0 0h30v30H0z"/><path fill="#e07a5a" opacity=".5" d="M0 0h15v30H0zM0 0h30v15H0z"/></pattern>';
}
function ortu(x, y, r, dolgu, renk) { // saçaklı yuvarlak örtü
  return '<circle cx="' + x + '" cy="' + (y + 5) + '" r="' + (r + 4) + '" fill="#35502f" opacity=".32"/><circle cx="' + x + '" cy="' + y + '" r="' + (r + 1) + '" fill="none" stroke="#fdf6e6" stroke-width="9" stroke-dasharray="3 3.4"/>' +
    '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + dolgu + '" stroke="' + renk + '" stroke-width="5"/><circle cx="' + x + '" cy="' + y + '" r="' + (r - 8) + '" fill="none" stroke="#fffaf0" stroke-width="2" stroke-dasharray="7 6"/>';
}
function papatya(x, y, b) {
  var s = '<g transform="translate(' + x + ' ' + y + ') scale(' + (b || 1) + ')">'; for (var i = 0; i < 8; i++) s += '<ellipse cx="0" cy="-6.4" rx="2.5" ry="4.8" fill="#fffdf5" transform="rotate(' + i * 45 + ')"/>'; return s + '<circle r="3.4" fill="#f0b32e"/></g>';
}
function cimen(x, y) { return '<path d="M' + x + ' ' + y + 'q-2-9-7-13M' + x + ' ' + y + 'q0-10 1-17M' + x + ' ' + y + 'q3-8 8-11" fill="none" stroke="#557f48" stroke-width="2.4" stroke-linecap="round"/>'; }
function ayakkabi(x, y, aci, renk, koyu, b) { // bir çift spor ayakkabı
  var tek = '<path d="M-9 26C-13 14-9 6-10-6C-12-22-7-33 1-33C10-33 13-21 11-7C10 5 13 14 9 26C6 33-6 33-9 26z" fill="#fff8ea" stroke="' + koyu + '" stroke-width="1.6"/><path d="M-7 24C-10 13-6 6-7-6C-9-20-5-28 1-28C8-28 10-19 8-7C7 5 10 13 7 24C5 29-5 29-7 24z" fill="' + renk + '"/><ellipse cx="0" cy="15" rx="5.4" ry="9.5" fill="' + koyu + '"/><path d="M-5.5-13h12M-5.5-7h12M-5-1h11" stroke="#fff8ea" stroke-width="2.4" stroke-linecap="round"/>';
  return '<g transform="translate(' + x + ' ' + y + ') rotate(' + aci + ') scale(' + (b || 1) + ')"><ellipse cx="0" cy="6" rx="34" ry="34" fill="#35502f" opacity=".16"/><g transform="translate(-15 0) rotate(-5)">' + tek + '</g><g transform="translate(15 2) scale(-1 1) rotate(-7)">' + tek + '</g></g>';
}
function cay(x, y, b) {
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + (b || 1) + ')"><circle cy="3" r="27" fill="#35502f" opacity=".25"/><circle r="26" fill="#fffaf0" stroke="#c9553a" stroke-width="2"/><circle r="19" fill="none" stroke="#c9553a" stroke-width="1.5" stroke-dasharray="3 4"/><circle r="13.5" fill="#f3e6d2"/><circle r="11.5" fill="#a8391a"/><path d="M-7-5a9 9 0 0 1 8-4" stroke="#e58a5f" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M14 13l15 12" stroke="#9aa5a3" stroke-width="3" stroke-linecap="round"/><ellipse cx="13" cy="12" rx="5.5" ry="3.6" transform="rotate(38 13 12)" fill="#b9c4c1"/></g>';
}
function kitap(x, y, aci, b) {
  return '<g transform="translate(' + x + ' ' + y + ') rotate(' + aci + ') scale(' + (b || 1) + ')"><path d="M-36-22h72v50h-72z" fill="#35502f" opacity=".25"/><path d="M-37-26h74v50h-74z" fill="#3d5a80"/><path d="M0-23q-16-5-33 0v44q17-5 33 0zM0-23q16-5 33 0v44q-17-5-33 0z" fill="#fffaf0"/><path d="M0-23v44" stroke="#c9b99a" stroke-width="2"/><path d="M-27-14q10-2 21 0M-27-6q10-2 21 0M-27 2q10-2 21 0M-27 10q8-2 14 0M6-14q10-2 21 0M6-6q10-2 21 0M6 2q10-2 21 0" fill="none" stroke="#b7a88c" stroke-width="1.8"/><path d="M20-27v18l4-4 4 4v-18z" fill="#c9553a"/></g>';
}
function sepet(x, y, aci, b) {
  var s = '<g transform="translate(' + x + ' ' + y + ') rotate(' + aci + ') scale(' + (b || 1) + ')"><rect x="-41" y="-27" width="82" height="60" rx="18" fill="#35502f" opacity=".28"/><rect x="-42" y="-30" width="84" height="58" rx="17" fill="#b9803f" stroke="#7c4d1f" stroke-width="2.5"/><rect x="-34" y="-22" width="68" height="42" rx="11" fill="#6d431b"/>';
  s += '<path d="M-32-6q14-15 30-6t34-8v20q0 12-11 12h-42q-11 0-11-11z" fill="#fdeadd"/><path d="M-30 2q16-12 32-4t32-8" fill="none" stroke="#e07a5a" stroke-width="3"/><circle cx="-14" cy="-10" r="9" fill="#c23b2e"/><path d="M-14-17q1-4 4-5" stroke="#5b3a1c" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="6" cy="-11" r="8" fill="#e0a52c"/>';
  return s + '<path d="M0-34v66" stroke="#7c4d1f" stroke-width="9"/><path d="M0-34v66" stroke="#d29a55" stroke-width="5" stroke-dasharray="6 3"/></g>';
}
function cayir(w, h) { // zemin: çim lekeleri
  return '<rect width="' + w + '" height="' + h + '" fill="#8fb377"/><g fill="#9dc084"><ellipse cx="' + w * .12 + '" cy="' + h * .2 + '" rx="' + w * .17 + '" ry="' + h * .13 + '"/><ellipse cx="' + w * .86 + '" cy="' + h * .8 + '" rx="' + w * .2 + '" ry="' + h * .14 + '"/><ellipse cx="' + w * .55 + '" cy="' + h * .03 + '" rx="' + w * .2 + '" ry="' + h * .09 + '"/></g>';
}
// Kesişim: iki dairenin ortak parçası (mercek)
function mercek(x1, y1, x2, y2, r) {
  var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, d = Math.sqrt(dx * dx + dy * dy), h = Math.sqrt(r * r - d * d / 4), ux = -dy / d * h, uy = dx / d * h;
  return 'M' + (mx + ux) + ' ' + (my + uy) + 'A' + r + ' ' + r + ' 0 0 1 ' + (mx - ux) + ' ' + (my - uy) + 'A' + r + ' ' + r + ' 0 0 1 ' + (mx + ux) + ' ' + (my + uy) + 'z';
}
function pulCiz(x, y, r, ic) { return '<g transform="translate(' + x + ' ' + y + ')"><circle cy="2" r="' + r + '" fill="#4b3a1c" opacity=".35"/><circle r="' + r + '" fill="#f0cf98" stroke="#7c4d1f" stroke-width="1.8"/><circle r="' + (r - 3) + '" fill="none" stroke="#c99a58"/>' + (ic || '') + '</g>'; }
var RESIM = { // kapak pullarının küçük çizimleri
  elma: '<path d="M0-3c-7-5-10 6-4 10q2 1 4 0 2 1 4 0c6-4 3-15-4-10z" fill="#c23b2e"/><path d="M0-3q0-4 3-5" stroke="#5b3a1c" stroke-width="1.5" fill="none"/>',
  ay: '<path d="M3-7a8 8 0 1 0 4 11 7 7 0 0 1-4-11z" fill="#3d5a80"/>', yaprak: '<path d="M-7 7Q-9-6 7-8 8 7-7 7z" fill="#4d8a3f"/><path d="M-7 7L3-4" stroke="#fffaf0" stroke-width="1.3"/>',
  kitap: '<path d="M0-5q-4-3-9-1v11q5-2 9 1 4-3 9-1v-11q-5-2-9 1z" fill="#fffaf0" stroke="#3d5a80" stroke-width="1.6"/><path d="M0-5v11" stroke="#3d5a80" stroke-width="1.4"/>',
  gunes: '<circle r="4.5" fill="#e0901c"/><path d="M0-9v2M0 9v-2M-9 0h2M9 0h-2M-6-6l1.5 1.500M6 6L4.5 4.500M-6 6l1.5-1.500M6-6L4.5-4.5" stroke="#e0901c" stroke-width="1.8" stroke-linecap="round"/>',
  dalga: '<path d="M-9-2q3-4 6 0t6 0 6 0M-9 4q3-4 6 0t6 0 6 0" fill="none" stroke="#1f7a78" stroke-width="2" stroke-linecap="round"/>'
};
var KAPAK = '<svg viewBox="0 0 320 180"><defs>' + desenler('oyk') + '</defs>' + cayir(320, 180) + ortu(118, 90, 72, 'url(#oyk-c)', CIZGILI) + ortu(202, 90, 72, 'url(#oyk-k)', KARELI) +
  '<path d="' + mercek(118, 90, 202, 90, 72) + '" fill="#ffe9a8" stroke="#7c4d1f" stroke-width="2"/>' + pulCiz(160, 64, 15, RESIM.elma) + pulCiz(160, 110, 15, RESIM.yaprak) + pulCiz(78, 68, 14, RESIM.ay) + pulCiz(84, 116, 14, RESIM.kitap) + pulCiz(242, 68, 14, RESIM.gunes) + pulCiz(236, 116, 14, RESIM.dalga) +
  ayakkabi(28, 140, 24, '#5fa9a2', '#17504f', .62) + ayakkabi(294, 40, 205, '#e07a5a', '#8a3320', .62) + cay(26, 34, .72) + papatya(296, 150, 1) + papatya(276, 166, .7) + papatya(58, 12, .7) + cimen(306, 112) + cimen(12, 88) + '</svg>';

/* ---------- Yerleşim ----------
   Bilgisayarda örtüler yan yana, telefonda alt alta. u: örtülerin ekseni, v: ona dik yön. */
var YATAY = { w: 900, h: 384, r: 172, ara: 170, pul: 58, adim: 60, kenar: 66, k: [118, 57] }, DIKEY = { w: 360, h: 470, r: 150, ara: 150, pul: 47, adim: 49, kenar: 53, k: [96, 44] };
function nokta(Y, u, v) { return Y === YATAY ? [Y.w / 2 + u, Y.h / 2 - 2 + v] : [Y.w / 2 + v, Y.h / 2 + u]; }
// İçteki sıra yarım adım kayık durur; dıştaki pulların ipi aralarından geçer.
function kenarYeri(Y, kisi, i) { var u = Y.ara / 2 + Y.k[i < 3 ? 0 : 1], v = (i % 3 - (i < 3 ? 1 : .5)) * Y.kenar; return nokta(Y, kisi ? u : -u, v); }
function ortaYerleri(Y, n) { // ortadaki pul sayısına göre dengeli dizilim
  var s = Y.adim, h = s * .87, d = n < 2 ? [[0, 0]] : n === 2 ? [[0, -s / 2], [0, s / 2]] : n === 3 ? [[0, -s], [0, 0], [0, s]] : n === 4 ? [[0, -s / 2], [0, s / 2], [-h, 0], [h, 0]] : [[0, 0], [0, -s], [0, s], [-h, -s / 2], [h, s / 2], [h, -s / 2], [-h, s / 2], [0, -s * 1.95], [0, s * 1.95]];
  return d.map(function (p) { return nokta(Y, p[0], p[1]); });
}
function sahneCiz(Y) {
  var a = nokta(Y, -Y.ara / 2, 0), b = nokta(Y, Y.ara / 2, 0), yat = Y === YATAY;
  return '<svg viewBox="0 0 ' + Y.w + ' ' + Y.h + '" aria-hidden="true" focusable="false"><defs>' + desenler('oy') + '</defs>' + cayir(Y.w, Y.h) +
    (yat ? cimen(40, 214) + cimen(862, 176) + cimen(206, 30) + cimen(690, 372) + papatya(60, 262, 1.1) + papatya(176, 352, .9) + papatya(840, 120, 1.1) + papatya(716, 40, .9) + papatya(868, 146, .8) + ayakkabi(94, 326, 28, '#5fa9a2', '#17504f', 1) + ayakkabi(806, 58, 204, '#e07a5a', '#8a3320', 1) + kitap(100, 146, -16, 1.1) + sepet(796, 300, 14, 1.15) + cay(808, 196, .95)
      : cimen(30, 236) + cimen(336, 252) + papatya(24, 200, .9) + papatya(338, 214, .9) + papatya(30, 452, .9) + ayakkabi(324, 40, 200, '#5fa9a2', '#17504f', .68) + ayakkabi(34, 420, 24, '#e07a5a', '#8a3320', .68)) +
    '<g class="oy-ortu1">' + ortu(a[0], a[1], Y.r, 'url(#oy-c)', CIZGILI) + '</g><g class="oy-ortu2">' + ortu(b[0], b[1], Y.r, 'url(#oy-k)', KARELI) + '</g><path class="oy-orta" d="' + mercek(a[0], a[1], b[0], b[1], Y.r) + '" fill="#ffeab0" stroke="#7c4d1f" stroke-width="3"/><g class="oy-ipler"></g></svg>';
}
// Kurulum ve el değiştirme ekranlarının şeridi: iki ayrı örtü, ortada cihaz
function seritCiz(devir) {
  var s = '<svg viewBox="0 0 640 210" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs>' + desenler('oy') + '</defs>' + cayir(640, 210) + ortu(150, 112, 88, 'url(#oy-c)', CIZGILI) + ortu(490, 112, 88, 'url(#oy-k)', KARELI);
  var soru = '<path d="M-4-4a4 4 0 1 1 5 4q-1.5 1-1.5 3M-.5 7.500v.2" fill="none" stroke="#7c4d1f" stroke-width="2.4" stroke-linecap="round"/>';
  if (devir) [[112, 88], [150, 74], [188, 88], [112, 136], [150, 150], [188, 136]].forEach(function (p) { s += pulCiz(p[0], p[1], 17, soru); });
  else [[120, 84, 'ay'], [178, 100, 'elma'], [132, 142, 'kitap'], [460, 90, 'gunes'], [520, 100, 'elma'], [486, 146, 'dalga']].forEach(function (p) { s += '<g transform="translate(' + p[0] + ' ' + p[1] + ') scale(1.350)">' + pulCiz(0, 0, 14, RESIM[p[2]]) + '</g>'; });
  s += devir ? '<path d="M256 62q64-44 128 0" fill="none" stroke="#fffaf0" stroke-width="5" stroke-dasharray="10 8" stroke-linecap="round"/><path d="M370 46l16 17-22 5" fill="none" stroke="#fffaf0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(320 126) rotate(-8)"><rect x="-32" y="-44" width="64" height="94" rx="9" fill="#35502f" opacity=".3"/><rect x="-32" y="-48" width="64" height="94" rx="9" fill="#24343a"/><rect x="-26" y="-40" width="52" height="76" rx="3" fill="#fdf6e6"/><circle cx="-6" cy="-4" r="14" fill="#5fa9a2" opacity=".85"/><circle cx="7" cy="-4" r="14" fill="#e07a5a" opacity=".7"/></g>'
    : cay(320, 122, 1.2);
  return s + papatya(300, 34, 1) + papatya(26, 180, 1) + papatya(610, 30, 1) + cimen(350, 200) + cimen(24, 60) + cimen(616, 170) + (devir ? '' : papatya(272, 176, .8)) + '</svg>';
}

DO.atolye.ekle({
  id: 'ortak-yanlar', ad: 'Ortak Yanlarımız', oda: 'anla', ikon: 'blend', sure: '3 dk', sira: 8, kapak: KAPAK,
  ozet: 'İki kişi gizlice yanıtlar, sonra iki örtü üst üste gelir.',
  kur: function (kok, a) {
    var el = a.el, mod = 'iki', sepet = 'karisik', ad = ['', ''], sorular = [], ek = [], simdi = 0, kisi = 0, telefon = matchMedia('(max-width:760px)');
    function odakla(n) { n.focus({ preventScroll: true }); }
    function basa() { var g = kok.closest('.at-govde'); if (g) g.scrollTop = 0; }
    function karistir(d) { d = d.slice(); for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; } return d; }
    function secim(s, k) { return s.c[k] < 0 ? null : s.q.o[s.c[k]]; }
    function durum(s) { var x = s.c[0], y = s.c[1]; if (x < 0 || y < 0) return 'bos'; return x === y ? 'ayni' : (x < 2) === (y < 2) ? 'yakin' : 'ayri'; }

    /* 1. Kurulum */
    function radyo(grup, deger, secili, baslik, acik, fn) { return el('label', {}, [el('input', { type: 'radio', name: 'oy-' + grup, value: deger, checked: secili, onchange: fn }), el('span', {}, [el('strong', {}, baslik), el('small', {}, acik)])]); }
    function kurulum() {
      var serit = el('div', { class: 'oy-serit' }); serit.innerHTML = seritCiz(false);
      var alan = [0, 1].map(function (i) { return el('input', { class: 'alan', id: 'oy-ad' + i, type: 'text', maxlength: '14', autocomplete: 'off', value: ad[i], placeholder: i ? 'Kareli örtü' : 'Çizgili örtü' }); });
      var adlar = el('div', { class: 'oy-adlar' }, [0, 1].map(function (i) { return el('div', {}, [el('label', { for: 'oy-ad' + i }, i ? 'Kareli örtüde kim var?' : 'Çizgili örtüde kim var?'), alan[i]]); }));
      var yalniz = el('p', { class: 'soluk', hidden: true }, 'Önce bugünkü hâlinle yanıtla. Sonra birinci sınıftaki hâlini düşün ve onun yerine seç.');
      function modSec() { mod = this.value; adlar.hidden = mod === 'tek'; yalniz.hidden = mod !== 'tek'; }
      kok.replaceChildren(
        el('p', { class: 'giris' }, 'Altı küçük soruyu sırayla, birbirinize göstermeden yanıtlayın. Sonra örtüler üst üste gelsin: ortada ne var, kenarlarda ne kaldı?'), serit,
        el('fieldset', { class: 'oy-sec' }, [el('legend', {}, 'Kimler var?'), radyo('mod', 'iki', mod === 'iki', 'İki kişiyiz', 'Aynı cihazda, sırayla', modSec), radyo('mod', 'tek', mod === 'tek', 'Tek başımayım', 'Bugünkü ben ve küçük ben', modSec)]), adlar, yalniz,
        el('fieldset', { class: 'oy-sec oy-dort' }, [el('legend', {}, 'Sorular nereden gelsin?'), radyo('sepet', 'karisik', sepet === 'karisik', 'Karışık', 'Her sepetten biraz', function () { sepet = 'karisik'; })].concat(Object.keys(SEPET).map(function (k) { return radyo('sepet', k, sepet === k, SEPET[k].ad, SEPET[k].acik, function () { sepet = k; }); }))),
        el('div', { class: 'at-dugmeler' }, el('button', { type: 'button', class: 'dugme oy-basla', onclick: function () {
          ad = mod === 'tek' ? ['Bugünkü ben', 'Küçük ben'] : alan.map(function (x, i) { return x.value.trim() || (i ? 'Kareli örtü' : 'Çizgili örtü'); });
          if (ad[0].toLocaleLowerCase('tr') === ad[1].toLocaleLowerCase('tr')) ad = [ad[0] + ' (çizgili)', ad[1] + ' (kareli)'];
          sec(); siraEkrani(0, 0);
        } }, 'Örtüleri ser')), el('p', { class: 'kucuk soluk' }, 'Adlar ve yanıtlar kaydedilmez, pencereyi kapatınca silinir. Yalnızca sonunda kendin istersen ortak yanları defterine not alabilirsin.'));
      alan.forEach(function (x) { a.guvenli(x); });
    }
    function sec() {
      function al(k, n) { var d = karistir(SEPET[k].s), y = d.filter(function (q) { return gorulen.indexOf(q) < 0; }); if (y.length < n) { gorulen = gorulen.filter(function (q) { return d.indexOf(q) < 0; }); y = y.concat(d.filter(function (q) { return y.indexOf(q) < 0; })); } return y.slice(0, n); }
      var s = sepet === 'karisik' ? karistir(al('duygu', 2).concat(karistir(al('gun', 2).concat(al('okul', 2), al('hayal', 2))).slice(0, ADET - 2))) : al(sepet, ADET);
      gorulen = gorulen.concat(s); sorular = s.map(function (q) { return { q: q, c: [-1, -1], acik: false }; }); ek = [];
    }

    /* 2. Gizli yanıtlar */
    function siraEkrani(k, i) {
      kisi = k; simdi = i; var s = sorular[i].q, kilit = false;
      function koy(n, dugme) {
        if (kilit) return; kilit = true; sorular[i].c[k] = n; a.nota(n < 0 ? 262 : 330 + i * 28, .25, { guc: .07, tur: 'triangle' });
        if (dugme) dugme.classList.add('kapandi');
        a.sonra(function () { if (i + 1 < sorular.length) siraEkrani(k, i + 1); else if (!k) devirEkrani(); else masa(); }, a.sakin ? 0 : 320);
      }
      var baslik = el('h3', { tabindex: '-1' }, [el('span', { class: 'gizli-metin' }, 'Soru ' + (i + 1) + '/' + sorular.length + ': '), s.s]);
      var desen = el('div', { class: 'oy-desen', 'aria-hidden': 'true' }); desen.innerHTML = '<svg width="100%" height="100%"><defs>' + desenler('oy') + '</defs><rect width="100%" height="100%" fill="url(#oy-' + (k ? 'k' : 'c') + ')"/></svg>';
      kok.replaceChildren(el('section', { class: 'oy-tur ' + (k ? 'oy-kareli' : 'oy-cizgili') }, [desen,
        el('div', { class: 'oy-kagit' }, [el('p', { class: 'oy-kim' }, [el('strong', {}, ad[k]), el('span', {}, (i + 1) + ' / ' + sorular.length)]), baslik, mod === 'tek' && k ? el('p', { class: 'kucuk' }, 'Birinci sınıftaki hâlin olsa ne seçerdi?') : null]),
        el('div', { class: 'oy-secenekler', role: 'group', 'aria-label': 'Seçenekler' }, s.o.map(function (o, n) { return el('button', { type: 'button', class: sorular[i].c[k] === n ? 'onceki' : null, 'aria-pressed': String(sorular[i].c[k] === n), onclick: function () { koy(n, this); } }, [el('span', { class: 'oy-tahta' }, a.ikon(o.ikon)), el('span', {}, o.m)]); })),
        el('div', { class: 'oy-yuva', 'aria-hidden': 'true' }, sorular.map(function (x, n) { return el('span', { class: n < i ? 'dolu' : n === i ? 'simdi' : '' }, n < i ? String(n + 1) : ''); }))]),
        el('div', { class: 'at-dugmeler oy-ayri' }, [el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { koy(-1); } }, 'Bu soruyu geç'), i ? el('button', { type: 'button', class: 'dugme sade', onclick: function () { siraEkrani(k, i - 1); } }, [a.ikon('undo-2'), 'Bir önceki']) : null]),
        el('p', { class: 'kucuk soluk' }, mod === 'tek' ? 'Seçtiğin pul kapanır, sonunda birlikte açılır.' : 'Seçtiğin pul kapanır, ' + ad[1 - k] + ' göremez. Aklına ilk geleni seçebilirsin.'));
      if (!i) basa(); odakla(baslik);
    }

    /* 3. Cihaz el değiştirir */
    function devirEkrani() {
      var serit = el('div', { class: 'oy-serit' }); serit.innerHTML = seritCiz(true); var tek = mod === 'tek';
      var b = el('h3', { tabindex: '-1' }, tek ? 'Şimdi biraz geriye git' : 'Sıradaki: ' + ad[1]);
      kok.replaceChildren(serit, el('div', { class: 'oy-devir' }, [b, el('p', {}, tek ? 'Birinci sınıftaki hâlini gözünün önüne getir. Sırası neredeydi, teneffüste ne yapardı? Aynı altı soruyu bu kez o yanıtlasın.' : 'Pullar kapalı, yanıtlar görünmüyor. Cihazı uzat ve yanıtlar bitene kadar başka yere bak.'),
        el('div', { class: 'at-dugmeler' }, el('button', { type: 'button', class: 'dugme', onclick: function () { siraEkrani(1, 0); } }, tek ? 'Gözümün önünde, başla' : 'Cihaz bende, başla'))]));
      basa(); odakla(b);
    }

    /* 4. Örtüler üst üste */
    function masa() {
      var Y = telefon.matches ? DIKEY : YATAY, resim = el('div', { class: 'oy-resim' }), pullar = [], ipler, son = false;
      var sahne = el('div', { class: 'oy-sahne' }, [resim, el('strong', { class: 'oy-ad oy-ad1' }, ad[0]), el('strong', { class: 'oy-ad oy-ad2' }, ad[1])]);
      var baslik = el('h3', { tabindex: '-1' }, 'Örtüler üst üste'), panel = el('div', { class: 'oy-panel', role: 'status', 'aria-live': 'polite' });
      sorular.forEach(function (s, i) { [0, 1].forEach(function (k) {
        var p = el('button', { type: 'button', class: 'oy-pul kapali oy-k' + k, onclick: function () { ac(i); } }, el('span', { class: 'oy-no' }, String(i + 1)));
        p.setAttribute('aria-label', ad[k] + ', kapalı pul, ' + (i + 1) + '. soru'); pullar.push({ s: s, k: k, d: p }); sahne.append(p); }); });
      function yerles() {
        ipler.innerHTML = ''; var orta = sorular.filter(function (s) { return s.acik && durum(s) === 'ayni'; }), yer = ortaYerleri(Y, orta.length + ek.length);
        function koy(d, p) { d.style.left = p[0] / Y.w * 100 + '%'; d.style.top = p[1] / Y.h * 100 + '%'; }
        pullar.forEach(function (p) { var i = sorular.indexOf(p.s), o = orta.indexOf(p.s); koy(p.d, o < 0 ? kenarYeri(Y, p.k, i) : yer[o]); });
        ek.forEach(function (e, i) { koy(e.d, yer[orta.length + i]); });
        sorular.forEach(function (s, i) { if (!s.acik || durum(s) !== 'yakin') return; var x = kenarYeri(Y, 0, i), y = kenarYeri(Y, 1, i); ipler.innerHTML += '<path d="M' + x + 'L' + y + '" stroke="#fffaf0" stroke-width="7"/><path d="M' + x + 'L' + y + '" stroke="#7c4d1f" stroke-width="3" stroke-dasharray="9 6"/>'; });
      }
      function kur() { Y = telefon.matches ? DIKEY : YATAY; sahne.classList.toggle('dikey', Y === DIKEY); sahne.style.aspectRatio = Y.w + '/' + Y.h; sahne.style.setProperty('--pul', Y.pul / Y.w * 100 + '%'); resim.innerHTML = sahneCiz(Y); ipler = resim.querySelector('.oy-ipler'); yerles(); }
      function anlat(s) {
        var t = durum(s), x = secim(s, 0), y = secim(s, 1), i = t === 'ayni' ? 0 : -1;
        var kunye = { ayni: 'Ortada', yakin: 'İple bağlı', ayri: 'İki ayrı kenarda', bos: 'Boş pul' }[t];
        var soz = t === 'ayni' ? 'İkiniz de aynı pulu seçtiniz: ' + x.m + '.' : t === 'yakin' ? s.q.y[s.c[0] < 2 ? 0 : 1] : t === 'ayri' ? 'Seçimler ayrı düştü. Bunu birbirinize anlatabilirsiniz.' : 'Boş bırakmak da bir seçim. İsteyen şimdi söyleyebilir, isteyen geçer.';
        if (mod === 'tek' && t === 'ayri') soz = 'Seçimler ayrı düştü. Arada ne değişmiş olabilir?'; if (mod === 'tek' && t === 'ayni') soz = 'İki hâlin de aynı pulu seçti: ' + x.m + '.'; if (mod === 'tek' && t === 'yakin') soz = 'İki hâlinin seçimleri birbirine yakın düştü.'; if (mod === 'tek' && t === 'bos') soz = 'Boş kalan pul da olur. Belki hatırlamadın, belki seçmek istemedin.';
        function satir(k, o) { return el('li', {}, [el('span', { class: 'oy-tahta oy-k' + k }, a.ikon((o || BOS).ikon)), el('span', {}, [el('small', {}, ad[k]), (o || BOS).m])]); }
        panel.replaceChildren(el('p', { class: 'oy-kunye' }, kunye), el('h4', {}, s.q.s), i ? el('ul', {}, [satir(0, x), satir(1, y)]) : '', el('p', {}, soz), el('p', { class: 'oy-soru' }, mod === 'tek' ? 'Kendine sor: ' + (s.q.tek || s.q.k) : 'Birbirinize sorun: ' + s.q.k));
        pullar.forEach(function (p) { p.d.classList.toggle('secili', p.s === s); }); ek.forEach(function (e) { e.d.classList.remove('secili'); });
      }
      function cevir(s) {
        if (s.acik) return; s.acik = true; var t = durum(s);
        pullar.forEach(function (p) { if (p.s !== s) return; var o = secim(s, p.k); p.d.classList.remove('kapali'); p.d.classList.toggle('ortak', t === 'ayni'); p.d.replaceChildren(a.ikon((o || BOS).ikon)); p.d.setAttribute('aria-label', (t === 'ayni' ? 'Ortada: ' : ad[p.k] + ': ') + (o ? o.m : 'geçti') + '. ' + s.q.s);
          if (t === 'ayni' && p.k) { if (document.activeElement === p.d) odakla(pullar[pullar.indexOf(p) - 1].d); p.d.tabIndex = -1; p.d.setAttribute('aria-hidden', 'true'); a.sonra(function () { p.d.classList.add('birlesti'); }, a.sakin ? 0 : 650); } });
        return t;
      }
      function ses(t) { a.nota(392, .5, { guc: .08, tur: 'triangle' }); if (t === 'ayni') a.nota(494, .9, { guc: .09, gecik: .14 }); else if (t === 'yakin') a.nota(440, .7, { guc: .07, gecik: .14 }); }
      function ac(i) { var s = sorular[i], t = cevir(s); if (t) { ses(t); yerles(); } anlat(s); dugmeler(); }
      function sirada() { for (var i = 0; i < sorular.length; i++) if (!sorular[i].acik) return i; return -1; }
      var ana = el('button', { type: 'button', class: 'dugme', onclick: function () { ac(sirada()); if (telefon.matches) panel.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' }); } }, 'Sıradaki pulları aç');
      var hepsi = el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { sorular.forEach(cevir); pullar.forEach(function (p) { p.d.classList.remove('secili'); }); ses('ayni'); yerles(); dugmeler(); panel.replaceChildren(el('p', { class: 'oy-kunye' }, 'Hepsi açıldı'), el('p', {}, 'Bir pula dokun, o soru buraya gelsin. ' + (mod === 'tek' ? 'Ortadakiler iki hâlinin de seçtikleri' : 'Ortadakiler ikinizin') + ', iple bağlı olanlar birbirine yakın, ötekiler iki ayrı kenarda.')); } }, 'Hepsini aç');
      var dizi = el('div', { class: 'at-dugmeler' }, [ana, hepsi]), alt = el('div', { class: 'oy-alt' });
      function dugmeler() { if (son || sirada() >= 0) return; son = true; var od = dizi.contains(document.activeElement); dizi.remove(); kapanis(); if (od) { panel.tabIndex = -1; odakla(panel); } }

      /* 5. Kapanış: soruların sormadığı ortak yan + özet */
      function kapanis() {
        var ipuc = karistir(IPUCU), n = 0, tek = mod === 'tek', ozet = el('dl', { class: 'oy-ozet' }), soz = el('p', { class: 'oy-soru' }, ipuc[0]);
        var yaz = el('input', { class: 'alan', id: 'oy-ek', type: 'text', maxlength: '40', autocomplete: 'off' }), koyD = el('button', { type: 'submit', class: 'dugme ikincil' }, [a.ikon('plus'), 'Ortaya koy']);
        function ozetle() {
          var g = { ayni: [], yakin: [], ayri: [], bos: [] }; sorular.forEach(function (s) { var t = durum(s), x = secim(s, 0), y = secim(s, 1); if (t === 'ayni') g.ayni.push(x.m); else if (t !== 'bos') g[t].push(x.m + ' ve ' + y.m.charAt(0).toLocaleLowerCase('tr') + y.m.slice(1)); });
          g.ayni = g.ayni.concat(ek.map(function (e) { return e.m; }));
          ozet.replaceChildren.apply(ozet, [['ayni', 'Ortada'], ['yakin', 'İple bağlı'], ['ayri', 'İki kenarda']].filter(function (x) { return g[x[0]].length || x[0] === 'ayni'; }).map(function (x) { return el('div', {}, [el('dt', {}, x[1]), el('dd', {}, g[x[0]].length ? el('ul', {}, g[x[0]].map(function (m) { return el('li', {}, m); })) : tek ? 'Boş. İki hâlin arasında epey yol var.' : 'Şimdilik boş. Aşağıdan bir pul koyabilirsiniz.')]); })); return g;
        }
        var form = el('form', { class: 'oy-ek', onsubmit: function (o) { o.preventDefault(); var m = yaz.value.trim(); if (!m) { a.bildir('Önce ortak yanı yaz.'); odakla(yaz); return; }
          var d = el('button', { type: 'button', class: 'oy-pul ortak', 'aria-label': 'Ortada, birlikte bulundu: ' + m, onclick: function () { pullar.forEach(function (p) { p.d.classList.remove('secili'); }); ek.forEach(function (e) { e.d.classList.toggle('secili', e.d === d); }); panel.replaceChildren(el('p', { class: 'oy-kunye' }, 'Ortada, birlikte bulundu'), el('h4', {}, m)); } }, a.ikon('handshake'));
          ek.push({ m: m, d: d }); sahne.append(d); yerles(); ses('ayni'); yaz.value = ''; ozetle(); a.bildir('Ortaya bir pul daha kondu.'); if (ek.length > 1) { var od = form.contains(document.activeElement); form.hidden = true; soz.textContent = 'İki yeni pul da ortada duruyor.'; if (od) { soz.tabIndex = -1; odakla(soz); } } } },
        [el('label', { for: 'oy-ek' }, 'Bulduğunuz ortak yan'), el('div', {}, [yaz, koyD]), el('button', { type: 'button', class: 'dugme sade', onclick: function () { soz.textContent = ipuc[++n % ipuc.length]; } }, 'Başka bir fikir ver')]);
        var ekKutu = el('div', { class: 'oy-ekkutu' }, [el('h4', {}, 'Soruların sormadığı'), el('p', {}, 'Altı soru her şeyi sormaz. Biraz konuşun, bulduğunuz ortak yanı yazıp ortaya kendi pulunuzu koyun.'), soz, form]);
        if (tek) { alt.append(ozet); ozetle(); }
        else { alt.append(ozet, ekKutu); ozetle(); a.guvenli(yaz); }
        alt.append(el('div', { class: 'at-dugmeler' }, el('button', { type: 'button', class: 'dugme oy-topla', onclick: function () {
          this.hidden = true; ekKutu.hidden = true; var g = ozetle(), o = g.ayni.length, fark = g.ayri.length, hazir = sorular.filter(function (s) { return durum(s) === 'ayni'; }).map(function (s) { return secim(s, 0).m; });
          function tirnak(d) { return d.map(function (m) { return '“' + m + '”'; }).join(', '); }
          // Sözcükler sonuca göre: ortak yan sevindirir, ayrı düşen şaşırtır; tek başına oynayan küçük hâlini özleyebilir
          var duygular = (tek ? ['Özlem'] : o ? ['Sevinç'] : []).concat(['Merak'], fark || !o ? ['Hayret'] : []);
          a.bitir({ baslik: 'Örtüler toplandı', duygular: duygular, not: hazir.length ? (tek ? 'Küçük hâlimle hâlâ ortak yanlarımız: ' : 'Bir arkadaşımla ortak yanlarımız: ') + tirnak(hazir) + '.' : '',
            metin: (o ? 'Ortada ' + o + ' pul kaldı: ' + tirnak(g.ayni) + '. ' : 'Ortaya hiç pul gelmedi. ') + (tek ? (fark ? 'Kenardakiler yolda değişen yanların. Değişmek de büyümenin bir parçası. ' : 'Küçük hâlinle hâlâ pek çok yerde buluşuyorsun. ') + 'Şu an küçük hâlini düşününce içinde ne var: özlem mi, merak mı?' : (o ? fark ? 'Kenarda kalanlar da kötü bir şey değil: birbirinize anlatacak yeni şeyleriniz var. ' : 'Bu kadar ortak yan çıkmasına şaşırdınız mı? ' : 'Demek ki birbirinize anlatacak epey şeyiniz var. Farklı olmak da arkadaşlığa engel değil. ') + 'Ortak bir yan bulmak size ne hissettirdi?') + ' Baştan ' + (tek ? 'başlarsan' : 'başlarsanız') + ' sepetten yeni sorular çıkar.' });
        } }, 'Örtüleri topla')));
      }
      kok.replaceChildren(baslik, sahne, panel, dizi, alt);
      panel.replaceChildren(el('p', {}, 'Pulların arkasındaki sayı sorunun sırası. ' + (mod === 'tek' ? 'Açtıkça' : 'Birlikte açın:') + ' aynı seçimler ortaya kayar, yakın olanlara bir ip bağlanır.'));
      kur(); a.dinle(telefon, 'change', kur); if (!a.sakin) { sahne.classList.add('geliyor'); a.sonra(function () { sahne.classList.remove('geliyor'); }, 1300); }
      basa(); odakla(baslik);
    }
    kurulum();
    return function () { sorular = []; ek = []; ad = ['', '']; };
  }
});
