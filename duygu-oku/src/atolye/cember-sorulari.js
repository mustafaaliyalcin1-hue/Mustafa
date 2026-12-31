// ÇEMBER SORULARI — sınıf çemberi için konuşma kartları. Her kartta yumak birinden ötekine geçer, halının üstünde bir ağ örülür.
var DESTE = {
  isinma: { ad: 'Isınma', renk: '#d9822b', soz: 'Hafif sorular. Herkes alışsın.' },
  oyku: { ad: 'Öykü', renk: '#2f7f8c', soz: 'Son okuduğunuz öykü üzerine.' },
  empati: { ad: 'Empati', renk: '#c2557a', soz: 'Başka birinin yerinden bakmak.' },
  kapanis: { ad: 'Kapanış', renk: '#5f8038', soz: 'Çemberi toplarken.' }
};
var BICIM = { tek: 'Kısa yanıt', anlat: 'Anlatmalı', ikili: 'İkişerli', sozsuz: 'Sözsüz' };
var BICIM_NOT = {
  tek: 'Bir iki sözcük yeter. İstemeyen “pas” der.',
  anlat: 'İsteyen anlatır. “Pas” demek de bir yanıttır.',
  ikili: 'Önce yan yana konuşun, sonra isteyen çembere anlatır.',
  sozsuz: 'Katılmak isteyen yapar, isteyen yalnızca izler.'
};
var AKIS = ['isinma', 'isinma', 'oyku', 'oyku', 'empati', 'empati', 'kapanis'];
// [biçim, soru, devam sorusu, işe yarayabilecek duygu sözcükleri]
var SORU = {
  isinma: [
    ['tek', 'Bugünü bir hava durumuyla anlatsan ne derdin?', 'Nedenini söylemen gerekmez. Bu hava öğleden sonra değişebilir mi?'],
    ['sozsuz', 'Bir ses yap: el çırp, dizine vur, parmağını şıklat. Yanındaki önce senin sesini tekrarlasın, sonra kendi sesini eklesin.', 'Ritim karıştığında çemberde ne oldu?', ['Heyecan']],
    ['tek', 'Kütüphanede saklambaç oynasak hangi rafın arkasını seçerdin?', 'Orada beklerken eline hangi kitabı alırdın?', ['Merak']],
    ['anlat', 'Çantandaki bir eşya konuşabilseydi bugün ilk sözü ne olurdu?', 'Sesi nasıl çıkardı: ince, uykulu, telaşlı?'],
    ['ikili', 'Yanındakiyle ikinizin de sevdiği bir yiyecek, bir ses ve bir renk bulun.', 'Ortak bir şey çıkmadıysa ikinizin de pek sevmediği bir şey olur.', ['Merak']],
    ['tek', 'Okulun en sessiz köşesi sence neresi?', 'Peki en gürültülü yer? İkisine de ne zaman gitmek istersin?'],
    ['anlat', 'Okulun zil sesini bir günlüğüne sen seçsen ne çalardı?', 'Teneffüs zili ile ders zili aynı mı olurdu?', ['Sevinç']],
    ['sozsuz', 'Sesini kullanmadan, yalnızca duruşunla bir mevsim göster. Çember tahmin etsin.', 'Aynı duruş başka bir mevsime de benziyor mu?'],
    ['tek', 'Yağmur, taze ekmek, yeni kitap, biçilmiş çimen. Hangi kokunun olduğu odada otururdun?', 'Bu koku sana bir yer hatırlatıyor mu?', ['Özlem']],
    ['ikili', 'Yanındakiyle dört hareketlik bir selam uydurun, sonra çembere gösterin.', 'Selamınızın adı ne olsun?', ['Sevinç']],
    ['anlat', 'Bir öyküde yan karakter olsan hangi işi yapardın: haritacı, fırıncı, saat tamircisi, kuş gözlemcisi?', 'Kahraman dükkânına ya da yanına neden uğrardı?', ['Merak']],
    ['tek', 'Bu sabah bir kitap bölümü olsaydı başlığı ne olurdu?', 'Komik, kısa ya da bilmece gibi bir başlık da olur.'],
    ['sozsuz', 'Hep birlikte biraz susup çevreyi dinleyelim. Sonra isteyen, duyduğu bir sesi söylesin.', 'Senin duymadığın bir sesi duyan oldu mu?', ['Hayret']],
    ['ikili', 'Birbirinize sorun: “Bugünü biraz daha kolay yapacak küçük şey ne olabilir?”', 'Arkadaşının yanıtını çembere ancak o isterse aktar.', ['Şefkat']],
    ['anlat', 'Sıranın altında gizli bir çekmece olsaydı içine ne koyardın?', 'Çekmeceyi açan parola ne olurdu?', ['Merak']],
    ['anlat', 'Sınıfta gözüne çarpan en renkli şey ne? Ona bir öykü adı bul.', 'O öykünün ilk cümlesini kurmak isteyen var mı?']
  ],
  oyku: [
    ['tek', 'Okuduğumuz öyküyü tek sözcükle anlatsan hangi sözcüğü seçerdin?', 'Aynı öyküden neden farklı sözcükler çıktı?'],
    ['anlat', 'Öyküdeki kişinin en zorlandığı an hangisiydi?', 'Bunu hangi cümleden ya da ayrıntıdan anladın?', ['Kaygı', 'Üzüntü']],
    ['anlat', 'Kahraman söylemediği bir şeyi içinde tutuyor olabilir mi?', 'Söyleseydi kime söylerdi?', ['Tedirginlik', 'Yalnızlık']],
    ['ikili', 'Biriniz öykünün kahramanı, biriniz onun defteri olun. Defter, kahramana bir soru sorsun.', 'Kahraman bu soruyu yanıtlamak ister miydi?', ['Merak']],
    ['anlat', 'Aynı öyküyü başka biri anlatsaydı ne değişirdi?', 'O kişi neyi görmüş, neyi görmemiş olabilir?', ['Merak']],
    ['tek', 'Öyküden bir nesne seç. Bu nesne sana hangi duyguyu düşündürüyor?', 'Yazar onu neden oraya koymuş olabilir?', ['Özlem', 'Umut']],
    ['anlat', 'Öykü bittikten bir gün sonra ne oluyor?', 'Bunu düşündüren bir ipucu metinde var mı?', ['Umut', 'Merak']],
    ['sozsuz', 'Öyküden bir anı fotoğraf gibi donarak canlandırın. İsteyen sahneye girsin, isteyen izlesin.', 'İzleyenler ne gördü? Canlandıranlar başka bir şey mi düşünmüştü?', ['Heyecan']],
    ['anlat', 'Kahramana yalnızca bir soru sorabilsen ne sorardın?', 'Öğüt vermeden, gerçekten merak ettiğin bir şey olsun.', ['Merak']],
    ['anlat', 'Öyküde her şeyin değişebileceği bir karar anı bul. Başka hangi yollar vardı?', 'O yollardan birinde öykü nereye giderdi?', ['Kararsızlık']],
    ['ikili', 'Öyküye iki yeni başlık bulun. Biri olayı, öteki duyguyu anlatsın.', 'Hangisini okuyunca kitabı elinize alırdınız?'],
    ['tek', 'Öykünün bir rengi olsaydı hangisi olurdu?', 'Baştaki renk ile sondaki renk aynı mı?', ['Umut', 'Üzüntü']],
    ['anlat', 'Öyküde kimin sesi az duyuldu? Konuşsaydı ne anlatırdı?', 'Onu duymak öyküye bakışını değiştirir miydi?', ['Yalnızlık']],
    ['anlat', 'Kahramanın aynı anda iki farklı duygu yaşadığı bir yer var mı?', 'Biri ötekini bastırıyor mu, yoksa ikisi yan yana mı?', ['Heyecan', 'Kaygı']],
    ['sozsuz', 'Kahramanın öykünün başındaki ve sonundaki duruşunu göster.', 'Duruş tek başına her şeyi anlatmaz. Metin buna ne ekliyor?', ['Rahatlama', 'Gurur']],
    ['anlat', 'Öykünün geçtiği yer kahramana nasıl hissettiriyor olabilir?', 'Işık, ses, hava ve kalabalık gibi ayrıntılara bakın.', ['Tedirginlik', 'Özlem']],
    ['ikili', 'Öyküden bir konuşma seçin. Aynı sözleri önce aceleyle, sonra yavaşça okuyun.', 'Sözler aynı kaldı. Anlam da aynı kaldı mı?', ['Öfke', 'Şefkat']],
    ['anlat', 'Yazarın açıkça söylemediği ama sezdirdiği ne var?', 'Bunu başka türlü anlayan oldu mu? İki yorum da metne uyabilir.', ['Merak']],
    ['anlat', 'Öyküden bir cümleyi sınıf duvarına assak hangisi olsun?', 'Bu cümle tek başına, öyküyü bilmeyen birine ne söyler?', ['Hayranlık']],
    ['anlat', 'Öyküde birine iyi gelen küçük bir davranış var mıydı?', 'Yoksa sen nereye, nasıl bir davranış eklerdin?', ['Şefkat', 'Minnettarlık']]
  ],
  empati: [
    ['anlat', 'Defne yeni sınıfına girdi. Boş kalan tek yer en arka sıra. Kapıdan ilk adımı atarken neler hissediyor olabilir?', 'Sınıftan biri onun için küçük ne yapabilir?', ['Tedirginlik', 'Merak']],
    ['anlat', 'Kerem takım listesinde adını göremedi ve “Önemli değil” dedi. Bu iki sözcüğün altında neler olabilir?', 'Bunu ona nazikçe nasıl sorarsın?', ['Hayal kırıklığı', 'Üzüntü']],
    ['anlat', 'Bir şakaya herkes güldü, Baran gülmedi. O ana bir de Baran’ın yerinden bakalım.', 'Şakayı yapan kişi bunu fark ederse ne diyebilir?', ['Utanç', 'Öfke']],
    ['ikili', 'İki arkadaş kütüphanedeki tek kitabı aynı anda istiyor. Her birinin isteğini suçlamadan, birer cümleyle söyleyin.', 'İkisine de uyabilecek bir yol var mı?', ['Öfke', 'Heyecan']],
    ['anlat', 'Elif sunumda cümleleri karıştırıp sustu. Dinleyen biri ona nasıl destek olabilir?', 'Hangi destek fazla gelebilir, hangisi tam yerinde olur?', ['Utanç', 'Şefkat']],
    ['ikili', 'Mert’in mesajına saatlerdir yanıt gelmedi. Bunun için üç ayrı açıklama bulun.', 'Hangisi kesin? Hiçbiri kesin değilse Mert ne yapabilir?', ['Kaygı', 'Merak']],
    ['anlat', 'Ada güzel bir haber aldı, yakın arkadaşı Selin ise o gün üzgün. Aynı masada ikisi neler yaşıyor olabilir?', 'İkisinin de duygusuna yer açan bir cümle kurulabilir mi?', ['Sevinç', 'Üzüntü']],
    ['sozsuz', 'Hiç konuşmadan “Yanındayım” demenin bir yolunu göster.', 'Herkes aynı hareketi rahat bulmayabilir. Bunu nasıl anlarız?', ['Şefkat']],
    ['anlat', 'Emir başka şehirden geldi ve eski sokağını sık sık anlatıyor. Bunu dinleyen arkadaşı ona ne sorabilir?', 'Anlatırken Emir’in içinden neler geçiyor olabilir?', ['Özlem', 'Yalnızlık']],
    ['anlat', 'İrem oyuna çağrılmadı. Çağırmayanlar bunu fark etmemiş olabilir. Her iki tarafın da ilk cümlesini kurun.', 'Sizce bu konuşmayı kim başlatsa daha kolay olur?', ['Yalnızlık', 'Suçluluk']],
    ['tek', '“Özür dilerim” ile “Özür dilerim ama” arasında nasıl bir fark duyuyorsun?', '“Ama” yerine başka hangi cümle gelebilir?', ['Pişmanlık']],
    ['anlat', 'Çınar, kardeşinin ödülüne hem sevindi hem de onu biraz kıskandı. Bu iki duygu yan yana durabilir mi?', 'Çınar bunu kime, nasıl anlatabilir?', ['Sevinç', 'Kıskançlık']],
    ['ikili', 'Bir insan gerçekten dinlendiğini nereden anlar? Üç küçük işaret bulun.', 'Bu işaretler herkeste aynı mı?', ['Rahatlama', 'Minnettarlık']],
    ['anlat', 'Nehir grup ödevinde hep “Fark etmez” diyor. Bu sözün arkasında neler olabilir?', 'Ona fikrini, üstüne gitmeden nasıl sorarsınız?', ['Kararsızlık', 'Tedirginlik']],
    ['anlat', 'Bora öfkelenince arkadaşına bağırdı, sonra pişman oldu. Onarmak için ilk cümlesi ne olabilir?', 'Arkadaşı hemen barışmak istemezse ne yapabilir?', ['Öfke', 'Pişmanlık']],
    ['anlat', 'Duru’ya bir arkadaşı sır verdi ama bu sır Duru’yu kaygılandırıyor. Ne yapabilir?', 'Birinin güvenliği söz konusuysa güvendiğin bir yetişkine söylemek arkadaşlığa ihanet değildir.', ['Kaygı', 'Kararsızlık']],
    ['ikili', 'Biriniz gününden sıradan bir ayrıntı anlatsın. Öteki öğüt vermeden, yalnızca duyduğunu kısaca söylesin. Sonra yer değiştirin.', 'Yalnızca dinlemek kolay mıydı?', ['Merak', 'Rahatlama']],
    ['anlat', 'Koridor çok gürültülü. Bu anı nöbetçi öğretmen, temizlik görevlisi ve sınavı olan bir öğrenci ayrı ayrı nasıl yaşar?', 'Üçüne de iyi gelecek küçük bir şey var mı?', ['Kaygı', 'Öfke']],
    ['anlat', 'Deniz zorlanıyor gibi görünüyor ama yardım istemedi. Ona seçenek bırakan bir yardım cümlesi kurun.', '“Hayır, sağ ol” derse ne olur?', ['Şefkat', 'Gurur']],
    ['tek', '“Tamam” sözünü sırayla farklı duygularla söyleyin: sevinçle, kırgın, merakla, rahatlamış.', 'Yalnızca sese bakarak emin olabilir miyiz?', ['Sevinç', 'Rahatlama']],
    ['anlat', 'Sınıfın yazışma grubuna Yiğit’in habersiz çekilmiş bir fotoğrafı atıldı, altına gülen yüzler dizildi. Yiğit ekrana bakarken neler hissediyor olabilir?', 'Gruptaki biri, kimseyi küçük düşürmeden ne yazabilir ya da ne yapabilir?', ['Utanç', 'Öfke']],
    ['anlat', 'Zeynep sınavdan beklediği notu alamadı. Yanındaki arkadaşı “Çok kolaydı” dedi. Bu söz Zeynep’e nasıl gelmiş olabilir?', 'Arkadaşı bunu fark ederse cümlesini nasıl değiştirebilir?', ['Hayal kırıklığı', 'Utanç']]
  ],
  kapanis: [
    ['tek', 'Çemberden bir sözcükle ayrılsan hangisini seçerdin?', 'Aynı sözcüğü seçen başka biri olabilir, sorun değil.', ['Rahatlama']],
    ['anlat', 'Bugün başka birinin söylediği hangi cümle aklında kaldı?', 'Kimin söylediğini belirtmeden de anlatabilirsin.', ['Hayranlık']],
    ['anlat', 'Konuşurken ya da dinlerken fikrinin biraz değiştiği bir an oldu mu?', 'Değişmediyse seni aynı yerde tutan neydi?', ['Hayret']],
    ['ikili', 'Yanındakine bugün onda fark ettiğin iyi bir davranışı söyle.', 'Görünüşüyle değil, yaptığı bir şeyle ilgili olsun.', ['Minnettarlık']],
    ['sozsuz', 'Herkes aynı anda, sessizce, bir hareketle çembere hoşça kal desin.', 'Bu hareketi her çemberin sonunda yineleyelim mi?', ['Sevinç']],
    ['anlat', 'Bu hafta deneyebileceğin küçücük bir iyilik ne olabilir?', 'Kimsenin fark etmeyeceği kadar küçük olabilir.', ['Şefkat', 'Umut']],
    ['anlat', 'Çember bitti ama hâlâ merak ettiğin ne var?', 'Bu soruyu tahtanın köşesine yazalım mı?', ['Merak']],
    ['tek', 'Şu an enerjin nasıl: dolu, yarım, dinlenmek istiyor?', 'Sonraki derse geçmeden önce ne iyi gelirdi?', ['Rahatlama']],
    ['anlat', 'Bugünkü konuşmamıza bir kitap adı versek ne olurdu?', 'Kapağında ne çizili olurdu?', ['Umut']],
    ['ikili', '“Dinlemek” sözüyle başlayan bir benzetme kurun.', 'Benzetmenizi bir cümleyle çembere okuyun ya da kâğıda yazıp ortaya bırakın.', ['Merak']],
    ['anlat', 'Bir sonraki çember için bir soru bırak.', 'Kimin yanıtlayacağını seçmeden, herkese açık olsun.', ['Umut', 'Merak']],
    ['sozsuz', 'Avucunda küçük bir taş varmış gibi yap. Bugünden yanında götürmek istediğin şeyi ona fısılda ve cebine koy.', 'Ne fısıldadığını söylemen gerekmez.', ['Umut']],
    ['tek', 'Çemberimiz bir yer olsaydı neresi olurdu: iskele, ağaç ev, mutfak masası, tren vagonu?', 'Orada seni en çok ne rahat ettirirdi?', ['Rahatlama']],
    ['anlat', 'Bugün konuşmak yerine dinlemeyi seçenlere nasıl teşekkür edebiliriz?', 'Dinlemek de çemberi ayakta tutar.', ['Minnettarlık']],
    ['tek', 'Bugün çemberde kendinde fark ettiğin bir duygu oldu mu? Adını koymak istersen söyle.', 'Aynı duyguyu fark eden başka biri olabilir. Söylemek istemeyen içinden geçirir.', ['Rahatlama', 'Merak']]
  ]
};
var KURAL = [
  ['Pas geçebilirsin', 'Nedenini söylemen gerekmez, kimse sormaz.'],
  ['Yumak kimdeyse o konuşur', 'Ötekiler sözünü kesmeden dinler.'],
  ['Kendi adına konuş', 'Başkasının başından geçeni adıyla anlatma.'],
  ['Söylenen çemberde kalır', 'Birinin güvenliği söz konusuysa bir yetişkine söylenir.']
];
var IPUCU = [
  ['Oturuş', 'Herkesin birbirini görebildiği bir halka kurun. Yere oturmak istemeyen ya da oturamayan için sandalye hep hazır olsun; öğretmen de halkada yer alsın.'],
  ['Yumak', 'Gerçek bir yün yumağıyla oynayabilirsiniz. Konuşan ipin ucunu tutup yumağı yuvarlar. Sonunda ortada bir ağ oluşur, sonra birlikte sararsınız.'],
  ['Pas', 'İlk “pas”ı siz söyleyin. Böylece bunun gerçekten serbest olduğu görülür. Pas geçene geri dönüp yeniden sormayın.'],
  ['Sessizlik', 'Sorudan sonra biraz bekleyin. Yanıt gelmezse kartı değiştirin; bir kartın tutmaması olağandır.'],
  ['Zor bir an', 'Biri ağır bir şey paylaşırsa teşekkür edin, ayrıntı sormayın ve konuyu çemberde açmayın. Sonra onunla baş başa konuşup rehber öğretmenle görüşün.'],
  ['Empati kartları', 'Kartlardaki çocuklar uydurmadır. Adı sınıftan birine denk gelirse okurken değiştirin.']
];

/* ---------- Çizimler ---------- */
// Oturan bir kişi; (0,0) yerdeki orta noktadır. yon: 'on' | 'arka'; bak: yüzün döndüğü yan (-1..1)
function kisi(o) {
  var t = o.ten, s = o.sac, g = o.giysi, p = o.pantolon, b = (o.bak || 0) * 5, arka = o.yon === 'arka', x = '';
  var golge = '<ellipse cx="0" cy="1" rx="' + (o.tekerlek ? 34 : 40) + '" ry="9" fill="#3a2413" opacity=".22"/>';
  var bacak = o.tekerlek
    ? '<path d="M-15-34h30l3 26h-13l-2-14h-6l-2 14h-13z" fill="' + p + '"/><path d="M-17-8h15v6h-15zM2-8h15v6H2z" fill="#3b3f46"/>'
    : '<path d="M-20-24C-38-22-42-6-30-2c16 5 44 5 60 0 12-4 8-20-10-22z" fill="' + p + '"/>' + (arka ? '' : '<path d="M-27-6C-12-12 4-9 16-2M27-6C16-11 8-11 2-9" stroke="#1d2a30" stroke-opacity=".35" stroke-width="2" fill="none"/><ellipse cx="-17" cy="-1" rx="9" ry="4.5" fill="#f3ead8"/><ellipse cx="18" cy="-1" rx="9" ry="4.5" fill="#f3ead8"/>');
  var govde = '<path d="M-19-20C-22-42-19-58-9-62H9C19-58 22-42 19-20 8-15-8-15-19-20z" fill="' + g + '"/>' + (o.cizgili ? '<path d="M-20-44q20 6 40 0M-20-33q20 6 40 0" stroke="#fff" stroke-opacity=".55" stroke-width="4" fill="none"/>' : '');
  var kol = arka
    ? '<path d="M-16-54Q-28-42-27-26M16-54Q28-42 27-26" stroke="' + g + '" stroke-width="10" stroke-linecap="round" fill="none"/>'
    : '<path d="M-16-54Q-28-42-22-27M16-54Q28-42 22-27" stroke="' + g + '" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="-20" cy="-22" r="5" fill="' + t + '"/><circle cx="20" cy="-22" r="5" fill="' + t + '"/>';
  var sandalye = o.tekerlek ? '<path d="M-20-58h40v36h-40z" fill="#34505c"/><ellipse cx="-24" cy="-19" rx="6" ry="21" fill="none" stroke="#22343c" stroke-width="4"/><ellipse cx="24" cy="-19" rx="6" ry="21" fill="none" stroke="#22343c" stroke-width="4"/>' : '';
  // Saçın başın arkasında kalan parçası
  if (o.tip === 'uzun') x = '<path d="M-19-82c-3 16-4 26-1 34h40c3-8 2-18-1-34z" fill="' + s + '"/>';
  if (o.tip === 'kivircik') x = '<g fill="' + s + '"><circle cx="-16" cy="-86" r="9"/><circle cx="16" cy="-86" r="9"/><circle cx="-10" cy="-97" r="9"/><circle cx="10" cy="-97" r="9"/><circle cx="0" cy="-101" r="9"/><circle cx="-18" cy="-76" r="7"/><circle cx="18" cy="-76" r="7"/></g>';
  if (o.tip === 'topuz') x = '<circle cx="0" cy="-103" r="9" fill="' + s + '"/>';
  if (o.tip === 'orgu' && !arka) x = '<path d="M-17-76q-7 14-4 26M17-76q7 14 4 26" stroke="' + s + '" stroke-width="7" stroke-linecap="round" fill="none"/>';
  var bas = '<path d="M-5-66h10v8q-5 4-10 0z" fill="' + t + '"/>' + (arka ? '' : '<path d="M-5-65h10v3q-5 3-10 0z" fill="#5a2f18" opacity=".22"/>');
  if (arka) {
    bas += '<circle cx="-17.5" cy="-79" r="3.6" fill="' + t + '"/><circle cx="17.5" cy="-79" r="3.6" fill="' + t + '"/><path d="M-17-82a17 17 0 0 1 34 0c0 10-4 17-9 19H-8c-5-2-9-9-9-19z" fill="' + s + '"/>';
    if (o.tip === 'uzun') bas += '<path d="M-17-84c-2 18-4 28-2 36q19 7 38 0c2-8 0-18-2-36z" fill="' + s + '"/>';
    if (o.tip === 'orgu') bas += '<path d="M0-68v26" stroke="' + s + '" stroke-width="9" stroke-linecap="round"/><path d="M-4-60l8 4M-4-52l8 4M-3-41h6" stroke="#f3ead8" stroke-opacity=".5" stroke-width="1.6"/>';
    if (o.tip === 'kivircik') bas += '<g fill="' + s + '"><circle cx="-9" cy="-70" r="7"/><circle cx="9" cy="-70" r="7"/><circle cx="0" cy="-67" r="7"/></g>';
    if (o.isitme) bas += '<path d="M19-84q5 5 1 11" stroke="#2f7f8c" stroke-width="3" stroke-linecap="round" fill="none"/>';
  } else {
    bas += '<circle cx="-16.500" cy="-78" r="3.4" fill="' + t + '"/><circle cx="16.500" cy="-78" r="3.4" fill="' + t + '"/><path d="M-16-82a16 16 0 0 1 32 0c0 11-7 19-16 19s-16-8-16-19z" fill="' + t + '"/>';
    bas += '<path d="M-17.500-80C-19-94-10-100 0-100s19 6 17.500 20c-3-4-4-8-5-10' + (o.tip === 'kisa' ? '-8 3-17 2-22-2' : '-6 2-10 0-12-3-4 5-8 5-11 5') + '-1 4-2 6-3 8z" fill="' + s + '"/>';
    bas += '<circle cx="' + (-6 + b) + '" cy="-79" r="1.8" fill="#26211f"/><circle cx="' + (6 + b) + '" cy="-79" r="1.8" fill="#26211f"/><path d="M' + (-4 + b) + '-71.500q4 ' + (o.agiz || 3) + ' 8 0" stroke="#7a3524" stroke-width="1.8" stroke-linecap="round" fill="none"/>';
    if (o.gozluk) bas += '<g fill="none" stroke="#2a3b44" stroke-width="1.6"><circle cx="' + (-6 + b) + '" cy="-79" r="4.600"/><circle cx="' + (6 + b) + '" cy="-79" r="4.600"/></g>';
  }
  return golge + sandalye + (arka ? bacak + govde + kol + bas + (o.tip === 'topuz' ? x : '') : (o.tekerlek ? govde + bacak : bacak + govde) + kol + x + bas);
}
var KISILER = [
  { ten: '#d9a27a', sac: '#33231c', tip: 'kisa', giysi: '#3f8f8a', pantolon: '#3a4a63' },
  { ten: '#efc3a0', sac: '#7a4526', tip: 'orgu', giysi: '#e0a13c', pantolon: '#4a5f8a' },
  { ten: '#c58a62', sac: '#241a18', tip: 'kivircik', giysi: '#b8506f', pantolon: '#37505c', isitme: true },
  { ten: '#e8b792', sac: '#46301f', tip: 'kisa', giysi: '#5f8fc0', pantolon: '#5a4a42', cizgili: true },
  { ten: '#f0cbab', sac: '#a9683a', tip: 'uzun', giysi: '#6f9a52', pantolon: '#44546e' },
  { ten: '#ddab84', sac: '#2b201d', tip: 'kivircik', giysi: '#d8693f', pantolon: '#3b4c58' },
  { ten: '#efc3a0', sac: '#3a2720', tip: 'topuz', giysi: '#8a72b0', pantolon: '#3f4a5c', gozluk: true, agiz: 4 },
  { ten: '#e3b088', sac: '#5b3a25', tip: 'kisa', giysi: '#d9b23f', pantolon: '#3f5a6b', tekerlek: true },
  { ten: '#c98f68', sac: '#1f1816', tip: 'uzun', giysi: '#c25a55', pantolon: '#46506b', cizgili: true },
  { ten: '#edbf9c', sac: '#2d221e', tip: 'kisa', giysi: '#4f9a74', pantolon: '#4b4458', gozluk: true }
];
// Halka: 10 kişi, sağdan başlayıp öne doğru döner. Her birinin yerdeki yeri, ölçeği ve yumağı tuttuğu nokta
function halka(cx, cy, rx, ry, olcek) {
  return KISILER.map(function (k, i) {
    var t = i * Math.PI / 5, sn = Math.sin(t), cs = Math.cos(t), x = cx + rx * cs, y = cy + ry * sn, arka = sn > .3, s = olcek * (1 + sn * .1);
    return { x: x, y: y, s: s, arka: arka, k: Object.assign({}, k, { yon: arka ? 'arka' : 'on', bak: -cs }),
      ucX: arka ? x + (cs > 0 ? -1 : 1) * 40 * s : x - cs * 34 * s, ucY: arka ? y - 62 * s : y - (sn < -.3 ? 6 : 14) * s };
  });
}
function yerlestir(p) { return '<g transform="translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ') scale(' + p.s.toFixed(3) + ')">' + kisi(p.k) + '</g>'; }
function hali(cx, cy, rx, ry) {
  var e = function (k, r, ek) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx * k + '" ry="' + ry * k + '" fill="' + r + '"' + (ek || '') + '/>'; }, m = '', i, t;
  for (i = 0; i < 28; i++) { t = i * Math.PI / 14; m += '<path transform="translate(' + (cx + rx * .885 * Math.cos(t)).toFixed(1) + ' ' + (cy + ry * .885 * Math.sin(t)).toFixed(1) + ')" d="M0-5L8 0 0 5-8 0z" fill="' + (i % 2 ? '#f1dcae' : '#e7a24a') + '"/>'; }
  return e(1.03, '#5c3a22', ' opacity=".25" transform="translate(0 5)"') + e(1, '#8f3f3c') + e(.97, '#f1dcae') + e(.945, '#a84c45') + m + e(.8, '#f1dcae') + e(.78, '#2c6470') + e(.5, 'none', ' stroke="#5c929a" stroke-width="2" stroke-dasharray="10 7"');
}
function oda() {
  var kitap = '', x = 372, renk = ['#d8693f', '#f1dcae', '#5f8fc0', '#6f9a52', '#e0a13c', '#b8506f', '#3f8f8a'], i, w, h, t = '';
  for (i = 0; i < 13; i++) { w = 6 + i * 5 % 4; h = 22 + i * 7 % 9; kitap += '<path d="M' + x + ' ' + (57 - h) + 'h' + w + 'v' + h + 'h-' + w + 'z" fill="' + renk[i % 7] + '"/>'; x += w + 1.5; }
  x = 372; for (i = 0; i < 9; i++) { w = 7 + i * 3 % 4; h = 21 + i * 5 % 8; kitap += '<path d="M' + x + ' ' + (97 - h) + 'h' + w + 'v' + h + 'h-' + w + 'z" fill="' + renk[(i + 3) % 7] + '"/>'; x += w + 1.5; }
  for (i = 0; i < 7; i++) t += '<path d="M0 ' + (138 + i * i * 4 + i * 26) + 'h520" />';
  return '<path d="M0 0h520v112H0z" fill="#2b5a66"/><path d="M0 104h520v9H0z" fill="#f1e3c6"/><path d="M0 113h520v327H0z" fill="#c99b66"/><g stroke="#a9794a" stroke-width="1.500" opacity=".7">' + t + '</g><path d="M70 113l-40 327M210 113l-16 327M330 113l22 327M460 113l44 327" stroke="#a9794a" stroke-width="1.200" opacity=".45"/>' +
    '<path d="M34 8h124v78H34z" fill="#f1e3c6"/><path d="M40 13h54v68H40zM99 13h53v68H99z" fill="#a9d3dc"/><path d="M40 62q24-16 54-3v22H40zM99 60q28-14 53 4v17H99z" fill="#7fae7a"/><path d="M52 34q3-8 11-6 6-8 13 0 9 0 8 7H52z" fill="#fff" opacity=".9"/><circle cx="134" cy="30" r="8" fill="#f6d37a"/><path d="M28 86h136v6H28z" fill="#d9c49b"/>' +
    '<path d="M364 14h118v90H364z" fill="#7a4d2c"/><path d="M369 19h108v38H369zM369 63h108v36H369z" fill="#4e2f1a"/>' + kitap + '<path d="M452 97h18l-3-14h-12z" fill="#d8693f"/><path d="M461 83c-9-3-10-13-8-17 6 3 8 9 8 17 0-9 3-15 9-17 1 8-1 15-9 17z" fill="#7cb06c"/>' +
    '<path d="M206 14h112v66H206z" fill="#7a4d2c"/><path d="M211 19h102v56H211z" fill="#e9d8b4"/><path d="M220 27h26v18h-26z" fill="#e7a24a"/><path d="M254 25h22v28h-22z" fill="#5f8fc0"/><path d="M284 29h22v16h-22z" fill="#b8506f"/><path d="M222 52h22v15h-22z" fill="#6f9a52"/><path d="M284 52h20v16h-20z" fill="#f7efdd"/>';
}
function yumak(r) { return '<circle r="' + r + '" fill="#e4a53d"/><g fill="none" stroke="#a96a17" stroke-width="' + (r * .13).toFixed(1) + '" stroke-linecap="round"><path d="M' + -r * .8 + ' ' + -r * .3 + 'Q0 ' + -r * 1.1 + ' ' + r * .85 + ' ' + r * .1 + 'M' + -r * .9 + ' ' + r * .15 + 'Q0 ' + -r * .6 + ' ' + r * .6 + ' ' + r * .6 + 'M' + -r * .6 + ' ' + r * .65 + 'Q' + -r * .1 + ' ' + -r * .1 + ' ' + r * .15 + ' ' + r * .85 + 'M' + -r * .2 + ' ' + -r * .9 + 'Q' + -r * .9 + ' ' + r * .2 + ' ' + -r * .2 + ' ' + r * .9 + '"/></g>'; }
function ip(a, b) { var mx = (a.ucX + b.ucX) / 2, my = (a.ucY + b.ucY) / 2 + 9; return 'M' + a.ucX.toFixed(1) + ' ' + a.ucY.toFixed(1) + 'Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + b.ucX.toFixed(1) + ' ' + b.ucY.toFixed(1); }
// Deste simgeleri (64x64): çay bardağı, açık kitap, bir çift ayakkabı, yumak
var SIMGE = {
  isinma: '<path d="M22 8q-4 5 0 9t0 8M33 6q-4 5 0 9t0 8M44 8q-4 5 0 9t0 8" fill="none" stroke="#d9822b" stroke-width="2.500" stroke-linecap="round"/><path d="M19 28h28c1 8-4 11-4 16 0 4 3 6 2 10H21c-1-4 2-6 2-10 0-5-5-8-4-16z" fill="#fff" stroke="#7a4526" stroke-width="2"/><path d="M21 33h24c-1 5-4 8-4 12 0 3 2 4 2 7H23c0-3 2-4 2-7 0-4-3-7-4-12z" fill="#b8431f"/><path d="M12 55h42q-3 5-10 5H22q-7 0-10-5z" fill="#d9822b"/>',
  oyku: '<path d="M32 18C24 11 13 11 6 14v36c8-3 18-2 26 4 8-6 18-7 26-4V14c-7-3-18-3-26 4z" fill="#fff" stroke="#1f5964" stroke-width="2.500" stroke-linejoin="round"/><path d="M32 18v36" stroke="#1f5964" stroke-width="2.500"/><path d="M12 23q7-2 14 2M12 31q7-2 14 2M12 39q7-2 14 2" stroke="#8fb9bf" stroke-width="2.500" stroke-linecap="round" fill="none"/><path d="M38 42c1-9 5-15 14-18-1 9-5 15-14 18zM38 42l7-9" fill="#2f7f8c" stroke="#1f5964" stroke-width="1.500"/>',
  empati: '<g stroke="#6d2a42" stroke-width="2" stroke-linejoin="round"><path d="M6 13h14l3 9c5 3 15 3 17 9v5H6z" fill="#c2557a"/><path d="M5 36h36v5H5z" fill="#fff"/><path d="M24 33h14l3 9c5 3 15 3 17 9v5H24z" fill="#e9b04f"/><path d="M23 55h36v5H23z" fill="#fff"/></g><path d="M20 25l5-3M24 28l5-3M38 45l5-3M42 48l5-3" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>',
  kapanis: '<g transform="translate(29 30)">' + yumak(21) + '</g><path d="M42 47q10 9 6 11t-14 0q-10-3-22 1" fill="none" stroke="#c98428" stroke-width="3" stroke-linecap="round"/>'
};
function simge(d) { return '<svg class="cs-simge" viewBox="0 0 64 64" aria-hidden="true">' + SIMGE[d] + '</svg>'; }
var KAPAK = (function () {
  var h = halka(160, 106, 128, 62, .5), sirali = h.slice().sort(function (a, b) { return a.y - b.y; }), ag = [7, 1, 5, 9, 3, 6, 0].map(function (i) { return h[i]; }), s = '';
  for (var i = 1; i < ag.length; i++) s += '<path d="' + ip(ag[i - 1], ag[i]) + '"/>';
  return '<svg viewBox="0 0 320 180"><path d="M0 0h320v44H0z" fill="#2b5a66"/><path d="M0 40h320v5H0z" fill="#f1e3c6"/><path d="M0 45h320v135H0z" fill="#c99b66"/><path d="M0 62h320M0 86h320M0 116h320M0 152h320" stroke="#a9794a" opacity=".6"/>' +
    hali(160, 108, 126, 60) + '<g fill="none" stroke="#f3b94f" stroke-width="1.800">' + s + '</g><g transform="translate(160 105) rotate(-7)"><path d="M-22-13h44v28h-44z" fill="#5c3a22" opacity=".3" transform="translate(2 3)"/><path d="M-22-14h44v28h-44z" fill="#fbf4e4" stroke="#d9c49b"/><path d="M-22-14h7v28h-7z" fill="#c2557a"/><path d="M-9-6h24M-9 0h24M-9 6h15" stroke="#7c8a88" stroke-width="2.200" stroke-linecap="round"/></g>' +
    sirali.map(yerlestir).join('') + '<g transform="translate(' + ag[6].ucX.toFixed(1) + ' ' + ag[6].ucY.toFixed(1) + ')">' + yumak(8) + '</g></svg>';
})();

DO.atolye.ekle({
  id: 'cember-sorulari', ad: 'Çember Soruları', oda: 'sinif', ikon: 'users', sure: '5 dk', sira: 4, kapak: KAPAK,
  ozet: 'Halka olun, kart çekin. İsteyen konuşur, isteyen pas geçer.',
  kur: function (kok, a) {
    var el = a.el, kayit = Object.assign({ gorulen: [], secili: [], bizim: [] }, a.yukle({}));
    var mod = 'sira', bicim = 'hepsi', adim = 0, gecmis = [], yer = -1, bitti = false, buyuk = null, cerceve = window.self !== window.top;
    function sakla() { a.kaydet(kayit); }

    /* ---------- Kart havuzu ---------- */
    function hepsi() {
      var l = []; Object.keys(SORU).forEach(function (d) {
        SORU[d].forEach(function (s, i) { l.push({ id: d.charAt(0) + (i + 1), deste: d, bicim: s[0], soru: s[1], devam: s[2], duygu: s[3] || [] }); });
        kayit.bizim.forEach(function (b) { if (b.deste === d) l.push({ id: b.id, deste: d, bicim: 'anlat', soru: b.soru, devam: '', duygu: [], bizim: true }); });
      }); return l;
    }
    function suz(d) { return hepsi().filter(function (k) { return (!d || k.deste === d) && (bicim === 'hepsi' || k.bicim === bicim); }); }
    // Daha önce görülmemiş kartlara öncelik verir; hepsi görüldüyse o deste yeniden karılır
    function cek(d) {
      var havuz = suz(d), acikta = gecmis.map(function (g) { return g.id; }), yeni = havuz.filter(function (k) { return kayit.gorulen.indexOf(k.id) < 0; });
      if (!yeni.length) { var idler = havuz.map(function (k) { return k.id; }); kayit.gorulen = kayit.gorulen.filter(function (x) { return idler.indexOf(x) < 0; }); yeni = havuz.filter(function (k) { return acikta.indexOf(k.id) < 0; }); if (!yeni.length) yeni = havuz.filter(function (k) { return !gecmis[yer] || k.id !== gecmis[yer].id; }); if (!yeni.length) yeni = havuz; }
      var k = yeni[Math.floor(Math.random() * yeni.length)]; if (k) { kayit.gorulen.push(k.id); sakla(); } return k;
    }

    /* ---------- Sahne: halka ve yumak ---------- */
    var H = halka(260, 262, 204, 138, .82), sirali = H.slice().sort(function (p, q) { return p.y - q.y; });
    kok.innerHTML = '<p class="giris">Halka olun, bir kart çekin ve soruyu yüksek sesle okuyun. Yumak kimdeyse o konuşur, ötekiler dinler; pas geçmek her zaman serbest. Tek başınaysan soruları kendine sorabilir ya da evdekilerle deneyebilirsin.</p>' +
      '<div class="cs-sahne"><div class="cs-resim"><svg viewBox="0 24 520 404" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Sınıfta halının çevresinde halka olmuş on çocuk. Yün yumağı elden ele geçiyor, ortada ipten bir ağ örülüyor.">' + oda() + hali(260, 264, 196, 128) +
      '<g class="cs-ag"></g>' + sirali.filter(function (p) { return !p.arka; }).map(yerlestir).join('') + '<g class="cs-ag"></g>' + sirali.filter(function (p) { return p.arka; }).map(yerlestir).join('') + '<g class="cs-yumak"><g>' + yumak(13) + '</g></g></svg></div>' +
      '<div class="cs-yan"><ol class="cs-akis" aria-label="Çemberin durakları"></ol><div class="cs-deste"><article class="cs-kart" aria-live="polite"></article></div></div></div>';
    var agD = kok.querySelectorAll('.cs-ag')[0], yumakD = kok.querySelector('.cs-yumak'), kartD = kok.querySelector('.cs-kart'), akisD = kok.querySelector('.cs-akis'), kimde = 6, eskiKim = -1, ipDur = null;
    function yumakKoy(x, y, don) { yumakD.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (don || 0).toFixed(0) + ')'); }
    yumakKoy(H[kimde].ucX, H[kimde].ucY);
    function gecir(d) {
      if (ipDur) ipDur();
      var aday = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (i) { var f = Math.abs(i - kimde); return Math.min(f, 10 - f) > 2 && i !== eskiKim; }), h = aday[Math.floor(Math.random() * aday.length)];
      var y = document.createElementNS('http://www.w3.org/2000/svg', 'path'); y.setAttribute('d', ip(H[kimde], H[h])); y.setAttribute('stroke', DESTE[d].renk === '#2f7f8c' ? '#8fd0d6' : { isinma: '#f3b04a', empati: '#f09ab6', kapanis: '#b9d98a' }[d]); agD.append(y);
      while (agD.childElementCount > 24) agD.firstChild.remove();
      eskiKim = kimde; kimde = h;
      function son() { y.removeAttribute('stroke-dasharray'); yumakKoy(H[h].ucX, H[h].ucY, 40); ipDur = null; }
      if (a.sakin) { son(); return; }
      var L = y.getTotalLength(), dur = a.kare(function (t) { var k = Math.min(1, t / .9), e = 1 - Math.pow(1 - k, 3), n = y.getPointAtLength(L * e); y.setAttribute('stroke-dasharray', L * e + ' ' + L); yumakKoy(n.x, n.y, e * 400); if (k >= 1) { son(); return false; } });
      ipDur = function () { dur(); son(); };
    }

    /* ---------- Kart yüzü ---------- */
    function kartIci(k, sayac) {
      return [el('header', {}, [el('span', { html: simge(k.deste), class: 'cs-s' }), el('span', { class: 'cs-ust' }, [el('strong', {}, DESTE[k.deste].ad), el('span', {}, k.bizim ? 'Sizin kartınız' : BICIM[k.bicim])]), sayac ? el('span', { class: 'cs-sayac' }, sayac) : null]),
        el('p', { class: 'cs-soru' }, k.soru), k.devam ? el('p', { class: 'cs-devam' }, k.devam) : null,
        k.duygu.length ? el('p', { class: 'cs-sozcuk' }, 'Sözcük gerekirse: ' + k.duygu.map(function (x) { return x.toLocaleLowerCase('tr'); }).join(', ')) : null,
        el('p', { class: 'cs-pas' }, BICIM_NOT[k.bicim])];
    }
    function kuralIci() { return [el('h3', {}, 'Çemberin sözü'), el('ol', { class: 'cs-kural' }, KURAL.map(function (r) { return el('li', {}, [el('strong', {}, r[0]), el('span', {}, r[1])]); }))]; }
    function don(d) { if (a.sakin) return; d.classList.remove('cs-don'); void d.offsetWidth; d.classList.add('cs-don'); }
    function suAn() { return yer >= 0 ? gecmis[yer] : null; }
    function sayac() { return 'Kart ' + (yer + 1) + (mod === 'sira' && gecmis.length <= AKIS.length ? ' / ' + AKIS.length : ''); }
    function goster() {
      var k = suAn(); kartD.style.setProperty('--d', k ? DESTE[k.deste].renk : '#5a6f74'); kartD.replaceChildren.apply(kartD, (k ? kartIci(k, sayac()) : kuralIci()).filter(Boolean)); don(kartD);
      akisD.replaceChildren.apply(akisD, Object.keys(DESTE).map(function (d) { return el('li', { 'aria-current': k && k.deste === d ? 'step' : null, style: '--d:' + DESTE[d].renk }, DESTE[d].ad); }));
      var sonda = yer === gecmis.length - 1, kapan = !bitti && sonda && mod === 'sira' && adim >= AKIS.length;
      ana.replaceChildren(bitti ? a.ikon('rotate-ccw') : kapan ? a.ikon('circle-check') : a.ikon('layers'), bitti ? 'Yeni çember' : kapan ? 'Çemberi kapat' : k ? 'Sıradaki kart' : 'Kart çek');
      geri.disabled = yer <= 0; degis.disabled = !k || bitti; kapatD.hidden = !k || bitti || kapan; if (buyuk) buyuk.ciz(k, don);
    }
    function ilerle() {
      if (bitti) { bitti = false; adim = 0; gecmis = []; yer = -1; agD.replaceChildren(); var b = kok.querySelector('.at-bitis'); if (b) b.remove(); }
      if (yer < gecmis.length - 1) { yer++; goster(); return; }
      if (mod === 'sira' && adim >= AKIS.length) { kapan(); return; }
      var d = mod === 'sira' ? AKIS[adim] : mod, k = cek(d); if (!k) { a.bildir('Bu seçimde kart yok. Biçimi değiştirebilirsin.'); return; }
      if (mod === 'sira') adim++; gecmis.push(k); yer = gecmis.length - 1; goster(); kartiGoster(); gecir(k.deste); a.nota({ isinma: 392, oyku: 440, empati: 494, kapanis: 330 }[k.deste], .7, { guc: .05 });
    }
    // Telefonda alttaki düğme çubuğu kartı örtmesin diye sayfa gerektiği kadar kayar
    function kartiGoster() {
      if (buyuk || !window.matchMedia('(max-width: 760px)').matches) return;
      var kay = kartD.parentNode.getBoundingClientRect().bottom + 14 - cubuk.getBoundingClientRect().top;
      var govde = kok.closest('.at-govde');
      if (kay > 0 && govde) govde.scrollBy({ top: kay, behavior: a.sakin ? 'auto' : 'smooth' });
    }
    function degistir() { var k = suAn(); if (!k || bitti) return; var y = cek(k.deste); if (y) { gecmis[yer] = y; goster(); kartiGoster(); } }
    function geriGit() { if (yer > 0) { yer--; goster(); } }
    function kapan() {
      if (buyuk) buyuk.kapat(); bitti = true; yer = gecmis.length - 1; var say = {}, n = gecmis.length;
      // Kartlarda en çok geçen duygu sözcükleri öne gelir
      gecmis.forEach(function (k) { k.duygu.forEach(function (x) { say[x] = (say[x] || 0) + 1; }); });
      var d = Object.keys(say).sort(function (x, y) { return say[y] - say[x]; }).slice(0, 4);
      goster(); var b = a.bitir({ baslik: 'Çember kapandı', metin: (n > 1 ? n + ' kart açtınız. ' : '') + 'Yumak elden ele dolaştı, ortada bir ağ kaldı. Konuşanlar kadar dinleyenler de o ağı tuttu. İpi birlikte sararken düşünün: Bugün en çok hangi soru aklınızda kaldı?', duygular: d, not: 'Çember sorularımız:\n' + gecmis.map(function (k) { return '• ' + k.soru; }).join('\n') });
      alt.after(b); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'center', behavior: a.sakin ? 'auto' : 'smooth' });
    }

    /* ---------- Büyük ekran görünümü ---------- */
    function buyukAc() {
      if (buyuk) return; var onceki = document.activeElement;
      var yuz = el('div', { class: 'cs-b-kart', 'aria-live': 'polite' }), g = el('button', { type: 'button', class: 'dugme cs-b-iki', onclick: geriGit }, [a.ikon('arrow-left'), 'Önceki']), de = el('button', { type: 'button', class: 'dugme cs-b-iki', onclick: degistir }, [a.ikon('shuffle'), 'Değiştir']);
      var il = el('button', { type: 'button', class: 'dugme cs-b-ana', onclick: ilerle }), ka = el('button', { type: 'button', class: 'dugme cs-b-iki', onclick: kapatB }, [a.ikon('x'), 'Küçült']);
      var sira = '', i; for (i = 0; i < 9; i++) sira += '<g transform="translate(' + (75 + i * 131) + ' 172) scale(1.55)">' + kisi(Object.assign({}, KISILER[(i * 3 + 1) % 10], { yon: 'arka', tekerlek: false })) + '</g>';
      var kat = el('div', { class: 'cs-buyuk', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Büyük ekran görünümü', tabindex: '-1' }, [yuz, el('div', { class: 'cs-b-sira', 'aria-hidden': 'true', html: '<svg viewBox="0 0 1200 150" preserveAspectRatio="xMidYMax meet">' + sira + '</svg>' }), el('div', { class: 'cs-b-alt' }, [g, de, il, ka])]);
      function kapatB() { if (!buyuk) return; buyuk = null; document.removeEventListener('fullscreenchange', tamDeg); if (document.fullscreenElement === kat) document.exitFullscreen().catch(function () {}); kat.remove(); if (onceki && onceki.isConnected) onceki.focus({ preventScroll: true }); }
      function tamDeg() { if (!document.fullscreenElement) kapatB(); }
      buyuk = { kapat: kapatB, ciz: function (k, d) { yuz.style.setProperty('--d', k ? DESTE[k.deste].renk : '#5a6f74'); yuz.replaceChildren.apply(yuz, (k ? kartIci(k, sayac()) : kuralIci()).filter(Boolean)); yuz.scrollTop = 0; if (d) d(yuz); il.replaceChildren.apply(il, Array.from(ana.cloneNode(true).childNodes)); g.disabled = geri.disabled; de.disabled = degis.disabled; } };
      kat.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kapatB(); }
        else if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); ilerle(); }
        else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); geriGit(); }
        else if (e.key === 'Tab') { var f = Array.from(kat.querySelectorAll('button:not(:disabled)')), n = f.indexOf(document.activeElement); if (e.shiftKey ? n <= 0 : n === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
      });
      kok.append(kat); buyuk.ciz(suAn()); il.focus({ preventScroll: true });
      if (kat.requestFullscreen) { try { var s = kat.requestFullscreen(); if (s) s.then(function () { if (buyuk) document.addEventListener('fullscreenchange', tamDeg); }, function () { /* izin yoksa pencereyi kaplayan görünüm yeter */ }); } catch (h) { /* aynı */ } }
    }
    // Esc ya da geri hareketi önce büyük görünümü kapatır, etkinliği değil
    var pencere = kok.closest('dialog'); if (pencere) a.dinle(pencere, 'cancel', function (e) { if (buyuk) { e.preventDefault(); e.stopImmediatePropagation(); buyuk.kapat(); } }, true);

    /* ---------- Düğmeler ---------- */
    var ana = el('button', { type: 'button', class: 'dugme cs-ana', onclick: ilerle });
    function kucuk(ik, ad, f) { return el('button', { type: 'button', class: 'dugme ikincil', title: ad, onclick: f }, [ik, el('span', {}, ad)]); }
    var geri = kucuk(a.ikon('arrow-left'), 'Önceki', geriGit), degis = kucuk(a.ikon('shuffle'), 'Bunu değiştir', degistir);
    var kapatD = el('button', { type: 'button', class: 'dugme sade', onclick: function () { kapan(); } }, 'Çemberi burada kapat');
    var alt = el('div', { class: 'cs-alt' }, [el('p', { class: 'kucuk soluk' }, 'Büyük ekranda sağ ve sol ok tuşlarıyla ilerleyebilirsin.'), kapatD]);
    var cubuk = el('div', { class: 'cs-cubuk' }, [ana, degis, geri, kucuk(a.ikon('presentation'), 'Büyük ekran', buyukAc)]);
    kok.append(cubuk, alt);

    /* ---------- Süzgeç ---------- */
    function secenekler(baslik, ad, liste, ilk, f) { return el('fieldset', { class: 'cs-suz' }, [el('legend', {}, baslik)].concat(liste.map(function (o) { return el('label', { style: o[2] ? '--d:' + o[2] : null }, [el('input', { type: 'radio', name: 'cs-' + ad, value: o[0], checked: o[0] === ilk, onchange: function () { f(o[0]); } }), el('span', {}, o[1])]); }))); }
    var adet = el('p', { class: 'kucuk soluk', role: 'status' });
    function suzDegisti() { var n = suz(mod === 'sira' ? '' : mod).length; adet.textContent = mod === 'sira' ? 'Kartlar ısınmadan kapanışa doğru, yedi durakta gelir. Seçilen biçimde ' + n + ' kart var.' : DESTE[mod].soz + ' Bu seçimde ' + n + ' kart var.'; listele(); goster(); }
    kok.append(el('section', { class: 'cs-bolum' }, [el('h3', {}, 'Hangi kartlar gelsin?'),
      secenekler('Deste', 'd', [['sira', 'Sırayla']].concat(Object.keys(DESTE).map(function (d) { return [d, DESTE[d].ad, DESTE[d].renk]; })), 'sira', function (v) { mod = v; if (v === 'sira' && adim >= AKIS.length) adim = 0; suzDegisti(); }),
      secenekler('Biçim', 'b', [['hepsi', 'Hepsi']].concat(Object.keys(BICIM).map(function (b) { return [b, BICIM[b]]; })), 'hepsi', function (v) { bicim = v; suzDegisti(); }), adet]));

    /* ---------- Liste ve yazdırma ---------- */
    var listeD = el('ul', { class: 'cs-liste' }), yazD = el('button', { type: 'button', class: 'dugme', onclick: yazdir }), temizD = el('button', { type: 'button', class: 'dugme sade', onclick: function () { kayit.secili = []; sakla(); listele(); } }, 'Seçimi temizle');
    function listele() {
      var l = suz(mod === 'sira' ? '' : mod);
      listeD.replaceChildren.apply(listeD, l.map(function (k) {
        return el('li', { style: '--d:' + DESTE[k.deste].renk }, [el('label', {}, [el('input', { type: 'checkbox', checked: kayit.secili.indexOf(k.id) >= 0, onchange: function () { var i = kayit.secili.indexOf(k.id); if (this.checked && i < 0) kayit.secili.push(k.id); if (!this.checked && i >= 0) kayit.secili.splice(i, 1); sakla(); yazEtiket(); } }), el('span', {}, [el('small', {}, DESTE[k.deste].ad + ', ' + (k.bizim ? 'sizin kartınız' : BICIM[k.bicim].toLocaleLowerCase('tr'))), k.soru])]),
          k.bizim ? el('button', { type: 'button', class: 'dugme sade', 'aria-label': 'Kartı sil: ' + k.soru, onclick: function () { kayit.bizim = kayit.bizim.filter(function (b) { return b.id !== k.id; }); kayit.secili = kayit.secili.filter(function (x) { return x !== k.id; }); sakla(); suzDegisti(); a.bildir('Kart silindi.'); } }, a.ikon('trash-2')) : null]);
      })); yazEtiket();
    }
    function basilacak() { var h = hepsi().filter(function (k) { return kayit.secili.indexOf(k.id) >= 0; }); return h.length ? h : suz(mod === 'sira' ? '' : mod); }
    function yazEtiket() { var s = kayit.secili.length; yazD.replaceChildren(a.ikon('printer'), s ? 'Seçilen ' + s + ' kartı yazdır' : 'Listedeki ' + basilacak().length + ' kartı yazdır'); yazD.disabled = !basilacak().length; temizD.hidden = !s; }
    function yazdir() {
      a.yazdir(el('div', { class: 'at-cember-sorulari cs-basim' }, [el('h2', {}, 'Çember Soruları'), el('p', {}, 'Çizgilerden kesip karıştırın. Pas geçmek her zaman serbesttir.'),
        el('div', { class: 'cs-izgara' }, [el('div', { class: 'cs-b', style: '--d:#5a6f74' }, kuralIci())].concat(basilacak().map(function (k) { return el('div', { class: 'cs-b', style: '--d:' + DESTE[k.deste].renk }, kartIci(k)); })))]));
    }
    kok.append(el('details', { class: 'cs-ac' }, [el('summary', {}, cerceve ? 'Bütün kartlara göz at' : 'Kartlara göz at, seç, yazdır'), el('div', {}, [cerceve ? null : el('p', {}, 'Yazdırmak istediğin kartları işaretle. İşaretlemezsen listedekilerin hepsi yazdırılır.'), cerceve ? null : el('div', { class: 'at-dugmeler' }, [yazD, temizD]), listeD])]));

    /* ---------- Kendi kartınız ---------- */
    var alan = el('textarea', { class: 'alan', id: 'cs-soru', maxlength: '180', rows: '2' }), desteS = el('select', { class: 'alan', id: 'cs-dst' }, Object.keys(DESTE).map(function (d) { return el('option', { value: d }, DESTE[d].ad); }));
    kok.append(el('details', { class: 'cs-ac' }, [el('summary', {}, 'Kendi sorunuzu ekleyin'), el('div', {}, [
      el('p', {}, 'Sınıfınıza özel bir soru yazın. Herkese açık, kimseyi işaret etmeyen bir soru olsun. Kart yalnızca bu cihazda durur.'),
      el('label', { for: 'cs-soru' }, 'Soru'), alan, el('label', { for: 'cs-dst' }, 'Hangi desteye girsin?'), desteS,
      el('div', { class: 'at-dugmeler' }, el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { var v = alan.value.trim(); if (!v) { a.bildir('Önce soruyu yaz.'); alan.focus(); return; } kayit.bizim.push({ id: 'b' + Date.now(), deste: desteS.value, soru: v }); sakla(); alan.value = ''; suzDegisti(); a.bildir('Kart ' + DESTE[desteS.value].ad + ' destesine eklendi.'); } }, [a.ikon('plus'), 'Desteye ekle']))])]));
    a.guvenli(alan);
    kok.append(el('details', { class: 'cs-ac' }, [el('summary', {}, 'Çemberi yöneten kişi için notlar'), el('div', {}, el('dl', { class: 'cs-ipucu' }, IPUCU.map(function (i) { return el('div', {}, [el('dt', {}, i[0]), el('dd', {}, i[1])]); })))]));

    suzDegisti();
    return function () { if (buyuk) buyuk.kapat(); };
  }
});
