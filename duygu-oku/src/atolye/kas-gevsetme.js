// BULUT GİBİ — bulutun üstünde oturan çizimli bir çocukla yavaş kas gevşetme: hafifçe sık, bırak, fark et.

/* ---------- Bölgeler ----------
   cift: [sıkarken, bırakırken] benzetmeleri; her girişte sıradaki kullanılır.
   sade: "sıkmadan" seçildiğinde okunan cümle. fark: bıraktıktan sonraki küçük soru. */
var BOLGE = [
  { id: 'el', ad: 'Eller', sade: 'Ellerin dizlerinin üstünde dursun. Dikkatini bileklerinden parmak uçlarına doğru yavaşça gezdir.',
    cift: [
      ['İki avucunda da yumuşak birer hamur topu varmış gibi ellerini hafifçe kapat.', 'Hamuru bırak. Parmakların birer birer açılsın, ellerin dizlerine yerleşsin.'],
      ['Avuçlarında ıslak birer sünger olduğunu düşün. Suyu damlayacak kadar, usulca sık.', 'Süngerler yeniden kabarsın. Avuçların da onlarla birlikte açılsın.'],
      ['Eldivenini yeni giymişsin de kartopu topluyormuşsun gibi ellerini hafifçe yumruk yap.', 'Kartopu avucunda eriyip gitsin. Parmaklarını nasıl rahatsa öyle bırak.']],
    fark: ['Ellerin az öncekinden farklı mı? Sıcak, ağır, hafif ya da aynı olabilir.', 'Şimdi hangi parmağını daha çok fark ediyorsun?'] },
  { id: 'kol', ad: 'Kollar', sade: 'Kolların iki yanında dinlensin. Dikkatini omzundan dirseğine, dirseğinden bileğine indir.',
    cift: [
      ['Dirseklerini bük, ellerini omuzlarına yaklaştır. Kollarının üstü hafifçe sertleşsin.', 'Kollarını yavaşça indir. Yere bırakılmış bir ip gibi gevşesinler.'],
      ['Kucağına küçük bir kedi almışsın gibi kollarını bük ve kendine doğru çek.', 'Kedi kucağından atlayıp gitti. Kolların da ağır ağır aşağı insin.'],
      ['İçi yorgan dolu, hafif bir torbayı kaldırıyormuş gibi kollarını bük.', 'Torbayı yere bırak. Kollarının artık taşıyacak bir şeyi yok.']],
    fark: ['İki kolun aynı mı duruyor, yoksa biri daha mı ağır?', 'Dirseklerin nereye değiyor? Oranın onları taşımasına izin ver.'] },
  { id: 'omuz', ad: 'Omuzlar', sade: 'Omuzlarını kıpırdatmadan yalnızca nerede durduklarına bak. Kulaklarına yakın mı, uzak mı?',
    cift: [
      ['Başını kabuğuna çeken bir kaplumbağa gibi omuzlarını kulaklarına doğru kaldır.', 'Kaplumbağa kabuğundan çıksın. Omuzların kendi ağırlığıyla aşağı insin.'],
      ['Ensene soğuk bir rüzgâr değmiş gibi omuzlarını yukarı topla.', 'Rüzgâr dindi. Omuzların kulaklarından uzaklaşsın.'],
      ['“Bilmem ki” der gibi omuzlarını kaldır ve orada kısacık tut.', 'Omuzlarını bırak. Üstlerinden ince bir battaniye kayıyormuş gibi insinler.']],
    fark: ['Boynunun iki yanında bir yer açıldı mı?', 'Omuzların şimdi nerede duruyor? Düzeltmen gerekmez, yalnızca bak.'] },
  { id: 'sirt', ad: 'Sırt', sade: 'Sırtının nereye yaslandığını fark et. Yaslanmıyorsa seni dik tutan yeri bul.',
    cift: [
      ['Kürek kemiklerini birbirine hafifçe yaklaştır. Aralarında bir yaprak tutuyormuşsun gibi.', 'Yaprak düşsün. Sırtın genişlesin, kolların öne gelsin.'],
      ['Yeni uyanmış gibi göğsünü öne aç, dirseklerini azıcık geriye çek.', 'Gerinme bitti. Sırtın yuvarlansın, rahat bir yere yerleşsin.'],
      ['Sırt çantanın askılarını düzeltiyormuş gibi omuzlarını azıcık geriye al, kürek kemiklerini yaklaştır.', 'Çantayı sırtından indirdin. Sırtın hafiflesin, yumuşakça öne gelsin.']],
    fark: ['Nefes alırken sırtının da kıpırdadığını fark ediyor musun?', 'Sırtının hangi yeri dinlenmeye daha istekli?'] },
  { id: 'alin', ad: 'Alın', sade: 'Alnını ve kaşlarını fark et. Kaşlarının arasında bir çizgi varsa orada biraz bekle.',
    cift: [
      ['Kapının arkasından bir arkadaşın çıkmış gibi kaşlarını yukarı kaldır.', 'Kaşların yavaşça insin. Alnın, ütülenmiş bir çarşaf gibi düzelsin.'],
      ['Gözlüğün burnuna kaymış da onu alnınla yukarı çekecekmişsin gibi kaşlarını kaldır.', 'Kaşlarını bırak. Alnında rüzgârsız bir göl olsun.'],
      ['Çok yükseğe asılmış bir uçurtmaya bakıyormuş gibi kaşlarını yukarı kaldır.', 'Uçurtma süzülüp uzaklaştı. Kaşların insin, alnın gevşesin.']],
    fark: ['Alnın şimdi geniş mi, dar mı geliyor?', 'Kaşların kendi yerini buldu mu?'] },
  { id: 'yuz', ad: 'Göz ve burun', sade: 'Göz kapaklarının ağırlığını fark et. Dilin ağzının içinde rahatça dursun.',
    cift: [
      ['Ekşi bir limon tatmış gibi gözlerini yum, burnunu kırıştır.', 'Limonun tadı geçti. Yüzün yumuşasın, dişlerin birbirine değmesin.'],
      ['Burnunun ucuna bir kelebek konmuş da onu ellerinle değil, burnunu kırıştırarak uçuracakmışsın gibi yap.', 'Kelebek uçtu. Yanakların, göz kapakların ve çenen yumuşasın.'],
      ['Yüzünü ortaya toplar gibi buruştur. Komik görünmesi sorun değil.', 'Yüzünün her parçası kendi yerine dönsün. Çenen azıcık aralanabilir.']],
    fark: ['Yüzünde en çok neresi yumuşadı?', 'Çenen rahat mı? Ağzın hafifçe aralık kalabilir.'] },
  { id: 'karin', ad: 'Karın', sade: 'Bir elini karnına koyabilirsin. Nefesinle birlikte elinin kıpırdayışını izle.',
    cift: [
      ['Biri seni gıdıklayacakmış da hazırlanıyormuşsun gibi karnını hafifçe sertleştir.', 'Gıdıklayan vazgeçti. Karnın yumuşasın, nefesin oraya kadar insin.'],
      ['Üstüne küçük bir top yuvarlanıyormuş gibi karnını hafifçe sertleştir.', 'Top yuvarlanıp gitti. Karnın nefesinle rahatça inip çıksın.'],
      ['Dar bir kapı aralığından geçiyormuş gibi karnını hafifçe içine çek.', 'Kapıdan geçtin. Karnın serbest kalsın, nefesin içeri rahatça dolsun.']],
    fark: ['Nefesin karnına kadar ulaşıyor mu? Ulaşmıyorsa da zorlama.', 'Karnın nefes alırken mi, verirken mi daha rahat?'] },
  { id: 'bacak', ad: 'Bacaklar', sade: 'Bacaklarının oturduğun yere nasıl yaslandığını fark et. Ağırlıklarını oraya bırak.',
    cift: [
      ['Salıncakta hız alıyormuş gibi bacaklarını öne doğru uzat.', 'Salıncak yavaşlıyor. Bacakların aşağı insin, kendi hâlinde sallansın.'],
      ['Önündeki minderi ayaklarınla usulca itiyormuş gibi bacaklarını uzat.', 'Minder orada kalsın. Dizlerin bükülsün, bacakların ağırlaşsın.'],
      ['Sığ bir derede ayağını suya değdirecekmiş gibi bacaklarını öne uzat.', 'Ayağını sudan çektin. Bacakların insin, dizlerin gevşesin.']],
    fark: ['Bacakların oturduğun yere ne kadar yaslanıyor?', 'Dizlerinin arkası şimdi nasıl?'] },
  { id: 'ayak', ad: 'Ayaklar', sade: 'Ayak tabanlarını fark et. Çorabın mı değiyor, yer mi?',
    cift: [
      ['Ayak parmaklarını hafifçe kendine doğru çek. Kramp girecek gibi olursa hemen bırak.', 'Ayaklarını bırak. Bulutun kenarından sarkan iki yaprak gibi olsunlar.'],
      ['Kumda yürürken parmaklarına değen suyu tutmak ister gibi ayak uçlarını yukarı kaldır.', 'Dalga geri çekildi. Ayak uçların da onunla birlikte insin.'],
      ['Sabah yataktan kalkmadan önce gerinir gibi ayak uçlarını kendine doğru çek.', 'Gerinme bitti. Ayakların kendi ağırlığıyla, nasıl isterse öyle dursun.']],
    fark: ['Ayak tabanların şimdi sıcak mı, serin mi?', 'En küçük ayak parmağını hissedebiliyor musun? Zor bir soru, olmayabilir de.'] }
];
var DUZEN = [
  { id: 'tam', ad: 'Tam tur', acik: 'Ellerden ayaklara dokuz bölge, yaklaşık 4 dakika', b: ['el', 'kol', 'omuz', 'sirt', 'alin', 'yuz', 'karin', 'bacak', 'ayak'] },
  { id: 'sira', ad: 'Sırada otururken', acik: 'Pek belli olmayan dört bölge, yaklaşık 2 dakika', b: ['el', 'sirt', 'karin', 'ayak'] },
  { id: 'gece', ad: 'Yatmadan önce', acik: 'Yüzden ayaklara beş bölge, yaklaşık 2 dakika', b: ['alin', 'yuz', 'omuz', 'kol', 'ayak'] },
  { id: 'ekran', ad: 'Ekrandan ya da dersten sonra', acik: 'Eller, omuzlar ve yüz; yaklaşık 2 dakika', b: ['el', 'omuz', 'alin', 'yuz'] }
];
var SONUC = [
  { ad: 'Bulut gibi hafif', metin: 'Bedenin hafiflemiş. Bu hâli hatırlamak istersen neyin iyi geldiğini not edebilirsin. Aynı turu sınavdan önce, yoğun bir günün sonunda ya da uyumadan önce de yapabilirsin.', d: ['Rahatlama'] },
  { ad: 'Yastık gibi ağır', metin: 'Ağırlık da bir gevşeme biçimi olabilir. Kalkmadan önce parmaklarını oynat, biraz esne, acele etme.', d: ['Rahatlama'] },
  { ad: 'Hâlâ biraz gergin', metin: 'Böyle de olur. Gerginlik bazen gitmek için zaman ister, bazen de sana bir şey hatırlatır. Uzun sürerse güvendiğin bir yetişkinle konuşabilirsin.', d: ['Tedirginlik', 'Kaygı'] },
  { ad: 'Öncekiyle aynı', metin: 'Bir fark hissetmemek de bir gözlem. Başka bir gün, başka bir bölgede yeniden bakabilirsin.', d: ['Rahatlama', 'Merak'] }
];
// Oto akışta evrelerin süresi (saniye)
var SURE = { hazir: 6, sik: 5, birak: 13 };

/* ---------- Çizim ----------
   figur() bütün parçaları [ad, etiket, öznitelikler] olarak verir; hem kapak hem canlı sahne aynı çizimi kullanır. */
var KISI = [
  { ad: 'kısa dalgalı saçlı bir çocuk', ten: '#e8b48c', tenK: '#b97a52', sac: '#3a2720', kazak: '#e2874a', kazakK: '#bf6630', pant: '#2f5f78', pantK: '#234a5f', corap: '#f4e3bd', uc: '#c94f3f' },
  { ad: 'iki örgülü bir çocuk', ten: '#f3cba6', tenK: '#c48c62', sac: '#7a4526', kazak: '#3f9488', kazakK: '#2c7067', pant: '#7a4a5c', pantK: '#5f3746', corap: '#f6e9cd', uc: '#e0a03a' },
  { ad: 'kıvırcık saçlı, gözlüklü bir çocuk', ten: '#b97b50', tenK: '#80502f', sac: '#221a1a', kazak: '#e9c25a', kazakK: '#c2962f', pant: '#3d5a3f', pantK: '#2c432e', corap: '#f0e6d2', uc: '#3b7ea6' }
];
function ara(a, b, k) { return a + (b - a) * k; }
function f1(n) { return Math.round(n * 10) / 10; }
function bosPoz() { return { el: 0, kol: 0, omuz: 0, sirt: 0, alin: 0, yuz: 0, karin: 0, bacak: 0, ayak: 0, goz: 1, huzur: 0, nefes: 0 }; }

function figur(p, k) {
  var L = [], n = p.nefes;
  function koy(ad, etiket, oz) { L.push([ad, etiket, oz]); }
  function cizgi(ad, d, renk, kalin, oz) { koy(ad, 'path', Object.assign({ d: d, stroke: renk, 'stroke-width': f1(kalin), fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, oz)); }
  var sy = 134 - 15 * p.omuz + 2.5 * p.huzur - 1.4 * n - 2 * p.sirt, sx = 29 + 3 * p.sirt - 2 * p.omuz, hy = 82 + 1.5 * p.huzur - .8 * n + 1.5 * p.omuz;
  var orgu = k === KISI[1], kivir = k === KISI[2];

  // Saçın arkada kalan kısmı
  if (kivir) koy('sacA', 'path', { d: 'M-27 ' + f1(hy + 10) + 'q-12-6-7-17q-8-12 5-20q1-13 15-13q14-10 28 0q14 0 15 13q13 8 5 20q5 11-7 17z', fill: k.sac });
  else koy('sacA', 'path', { d: 'M-27 ' + f1(hy + (orgu ? 8 : 5)) + 'C-34 ' + f1(hy - 42) + ' 34 ' + f1(hy - 42) + ' 27 ' + f1(hy + (orgu ? 8 : 5)) + 'z', fill: k.sac });

  // Bacaklar: b = öne uzatma (kısalan baldır, bize dönen taban), t = ayak ucunun yönü
  var bilek = ara(262, 229, p.bacak), t = ara(1, -1, Math.max(p.ayak, p.bacak)), buy = 1 + .22 * p.bacak;
  [-1, 1].forEach(function (y) {
    var s = y < 0 ? 'S' : 'G', bx = y * ara(16, 19, p.bacak), ay = bilek + 7, uc = ay + t * 14 * buy;
    cizgi('baldir' + s, 'M' + y * 17 + ' 213L' + f1(bx) + ' ' + f1(bilek - 7), k.pant, 21);
    cizgi('paca' + s, 'M' + f1(bx - 9) + ' ' + f1(bilek - 1) + 'h18', k.pantK, 4);
    cizgi('corap' + s, 'M' + f1(bx) + ' ' + f1(bilek + 1) + 'V' + f1(ay), k.corap, 12);
    cizgi('ayak' + s, 'M' + f1(bx) + ' ' + f1(ay) + 'L' + f1(bx + y * 2) + ' ' + f1(uc), k.corap, 16.5 * buy);
    cizgi('ayakU' + s, 'M' + f1(bx + y * 2) + ' ' + f1(uc) + 'v' + f1(t * 1.6), k.uc, 14.5 * buy);
    // Taban çizgisi yalnızca ayak ucu yukarı bakınca görünür
    cizgi('taban' + s, 'M' + f1(bx - 4) + ' ' + f1(ay + 2) + 'q4 3 8 0', k.uc, 2, { opacity: f1(Math.max(0, -t)) });
  });

  // Gövde
  koy('boyun', 'path', { d: 'M-8 ' + f1(hy + 18) + 'h16V' + f1(sy + 4) + 'h-16z', fill: k.tenK });
  var bel = 27 - 3 * p.karin + .8 * n;
  koy('govde', 'path', { d: 'M-10 ' + f1(sy - 9) + 'Q' + f1(-sx) + ' ' + f1(sy - 9) + ' ' + f1(-sx - 4) + ' ' + f1(sy + 8) + 'L' + f1(-bel) + ' 176Q-31 196-32 212H32Q31 196 ' + f1(bel) + ' 176L' + f1(sx + 4) + ' ' + f1(sy + 8) + 'Q' + f1(sx) + ' ' + f1(sy - 9) + ' 10 ' + f1(sy - 9) + 'Q0 ' + f1(sy - 1) + '-10 ' + f1(sy - 9) + 'z', fill: k.kazak });
  cizgi('yaka', 'M-11 ' + f1(sy - 9) + 'Q0 ' + f1(sy + 1) + ' 11 ' + f1(sy - 9), k.kazakK, 4);
  cizgi('karinK', 'M-11 174q11 4 22 0M-13 184q13 5 26 0', k.kazakK, 2.2, { opacity: f1(p.karin) });
  cizgi('sirtK', 'M-7 ' + f1(sy + 12) + 'q-7 8-15 9M7 ' + f1(sy + 12) + 'q7 8 15 9', k.kazakK, 2.2, { opacity: f1(p.sirt) });

  // Kucak ve dizler (bacaklar bize doğru geldiği için kısa görünür)
  koy('kucak', 'path', { d: 'M-33 206Q-38 224-17 225Q-4 225 0 216Q4 225 17 225Q38 224 33 206Q16 197 0 201Q-16 197-33 206z', fill: k.pant });
  cizgi('kucakC', 'M0 204v12', k.pantK, 2);

  // Kollar ve eller
  var yumruk = Math.max(p.el, p.kol);
  [-1, 1].forEach(function (y) {
    var s = y < 0 ? 'S' : 'G', ox = sx - 2, oy = sy + 5;
    var ex = ara(ara(40, 51, p.sirt), 47, p.kol) - 1.5 * p.huzur, ey = ara(ara(172, 166, p.sirt), 181, p.kol) - 7 * p.omuz;
    var wx = ara(ara(23, 31, p.sirt), 37, p.kol), wy = ara(ara(201, 197, p.sirt), 150, p.kol) - 3 * p.omuz + p.huzur;
    var kol = 'M' + f1(y * ox) + ' ' + f1(oy) + 'L' + f1(y * ex) + ' ' + f1(ey) + 'L' + f1(y * wx) + ' ' + f1(wy);
    cizgi('kolA' + s, kol, k.kazakK, 19.5); cizgi('kol' + s, kol, k.kazak, 16.5);
    // El: avuç + dört parmak; yumrukta parmaklar kısalır, eklem çizgileri belirir
    var don = 'translate(' + f1(y * wx) + ' ' + f1(wy) + ') rotate(' + f1(ara(y * 6, y * 172, p.kol)) + ')', b = ara(10, 1.5, yumruk), i, par = '', ek = '';
    for (i = 0; i < 4; i++) { var px = -6 + i * 4; par += 'M' + f1(px * ara(1.05, .85, yumruk)) + ' 9v' + f1(b * [.8, 1, 1, .75][y < 0 ? 3 - i : i]); if (i) ek += 'M' + f1(px * .85 - 1.7) + ' 7v5'; }
    par += 'M' + f1(-y * 6) + ' 5l' + f1(-y * ara(5, 1, yumruk)) + ' ' + f1(ara(4, 4, yumruk));
    var avuc = 'M-2 5h4';
    cizgi('elA' + s, par, k.tenK, 7.4, { transform: don }); cizgi('elB' + s, avuc, k.tenK, 15.6, { transform: don });
    cizgi('elC' + s, avuc, k.ten, 13, { transform: don }); cizgi('elD' + s, par, k.ten, 4.8, { transform: don });
    cizgi('elE' + s, ek, k.tenK, 1.4, { transform: don, opacity: f1(Math.max(.25, yumruk)) });
  });

  // Baş
  var bas = 'translate(0 ' + f1(hy) + ')';
  koy('kulak', 'path', { d: 'M-27-3a5 6 0 1 0 1 11zM27-3a5 6 0 1 1-1 11z', fill: k.ten, transform: bas });
  koy('yuz', 'path', { d: 'M-26-6C-26-36 26-36 26-6C26 14 14 27 0 27C-14 27-26 14-26-6z', fill: k.ten, transform: bas });
  koy('yanak', 'path', { d: 'M-21 10a5 3.4 0 1 0 10 0a5 3.4 0 1 0-10 0M11 10a5 3.4 0 1 0 10 0a5 3.4 0 1 0-10 0', fill: '#d9543f', opacity: f1(.2 + .15 * p.huzur + .15 * p.yuz), transform: bas });
  if (kivir) koy('sacO', 'path', { d: 'M-27 0q-5-8 0-14q-2-10 9-12q4-9 13-6q8-6 15 1q11 0 12 9q8 7 5 22q-5-6-5-11q-6 2-9-4q-5 5-11 1q-6 5-12 0q-3 6-10 4q-1 6-7 10z', fill: k.sac, transform: bas });
  else if (orgu) koy('sacO', 'path', { d: 'M-27 4C-33-36 33-36 27 4C24-6 18-14 0-23C-18-14-24-6-27 4z', fill: k.sac, transform: bas });
  else koy('sacO', 'path', { d: 'M-27 3C-35-30-14-38 0-36C22-38 34-24 27 3C25-4 24-9 20-13C12-11 8-14 4-18C0-13-8-12-13-16C-19-12-24-7-27 3z', fill: k.sac, transform: bas });
  if (orgu) {
    var oy2 = f1(hy + 14), dus = f1(sy + 8 - hy); // örgüler omuzdan öne düşer
    koy('orgu', 'path', { d: [-1, 1].map(function (y) { var d = ''; for (var i = 0; i < 4; i++) d += 'M' + f1(y * (26 - i * .8) - 5.5) + ' ' + f1(Number(oy2) + i * dus / 6.4) + 'a5.5 6 0 1 0 11 0a5.5 6 0 1 0-11 0'; return d; }).join(''), fill: k.sac });
    cizgi('toka', [-1, 1].map(function (y) { return 'M' + f1(y * 23.4 - 3.5) + ' ' + f1(Number(oy2) + 3.75 * dus / 6.4) + 'h7'; }).join(''), k.uc, 4);
  }
  var kas = -7.5 - 7 * p.alin + 3.4 * p.yuz, egim = 2.6 * p.yuz;
  cizgi('kas', 'M-15.5 ' + f1(kas + 1) + 'Q-10 ' + f1(kas - 2.4 - 1.5 * p.alin) + '-5 ' + f1(kas + egim) + 'M15.5 ' + f1(kas + 1) + 'Q10 ' + f1(kas - 2.4 - 1.5 * p.alin) + ' 5 ' + f1(kas + egim), k.sac, 2.5, { transform: bas });
  var ac = p.goz * (1 - p.yuz), gy = 1.5;
  koy('goz', 'path', { d: [-10, 10].map(function (x) { var r = 2.9 + .4 * p.alin, ry = Math.max(.1, 3.6 * ac * (1 + .25 * p.alin)); return 'M' + f1(x - r) + ' ' + gy + 'a' + f1(r) + ' ' + f1(ry) + ' 0 1 0 ' + f1(2 * r) + ' 0a' + f1(r) + ' ' + f1(ry) + ' 0 1 0 ' + f1(-2 * r) + ' 0'; }).join(''), fill: '#2a1d1a', opacity: ac > .3 ? 1 : 0, transform: bas });
  var kapak = 3.4 - 5 * p.yuz;
  cizgi('goz2', 'M-14.5 ' + gy + 'q4.5 ' + f1(kapak) + ' 9 0M5.5 ' + gy + 'q4.5 ' + f1(kapak) + ' 9 0', '#2a1d1a', 2.2, { opacity: ac > .3 ? 0 : 1, transform: bas });
  cizgi('kiris', 'M-17 -1l-3.4-2M-17 3l-3.6 1.6M17 -1l3.4-2M17 3l3.6 1.6M-3 2l2 3M3 2l-2 3', k.tenK, 1.6, { opacity: f1(p.yuz), transform: bas });
  cizgi('burun', 'M-1.6 ' + f1(9 - 1.5 * p.yuz) + 'q1.8 1.8 3.6 0', k.tenK, 2, { transform: bas });
  var ag = 6 - 2 * p.yuz - 1.5 * p.alin, kiv = 1.2 + 3 * p.huzur * (1 - p.yuz) - 3.4 * p.yuz;
  cizgi('agiz', 'M' + f1(-ag) + ' ' + f1(17 - 1.5 * p.yuz) + 'q' + f1(ag) + ' ' + f1(kiv) + ' ' + f1(2 * ag) + ' 0', '#8c3b30', 2.2, { transform: bas });
  if (kivir) cizgi('gozluk', 'M-17.5 1.5a7.5 7 0 1 0 15 0a7.5 7 0 1 0-15 0M2.5 1.5a7.5 7 0 1 0 15 0a7.5 7 0 1 0-15 0M-2.5 .5q2.5-2 5 0M-17.5 0l-8-1.5M17.5 0l8-1.5', '#5b2f2a', 1.8, { transform: bas });
  return L;
}
function dizgi(L) { return L.map(function (x) { return '<' + x[1] + Object.keys(x[2]).map(function (o) { return ' ' + o + '="' + x[2][o] + '"'; }).join('') + '/>'; }).join(''); }

// Sıkarken bölgenin çevresinde beliren kısa çizgiler (sağ yarı; sola aynalanır): [x, y, açı]
var CIZIK = {
  el: [[41, 203, 10], [40, 213, 40], [42, 193, -20]], kol: [[60, 160, -15], [63, 174, 5], [57, 187, 30]], omuz: [[38, 108, -55], [47, 116, -30], [52, 127, -8]],
  sirt: [[62, 156, -15], [65, 168, 5], [60, 180, 25]], alin: [[14, 40, -65], [25, 47, -45], [33, 57, -25]], yuz: [[38, 78, -10], [39, 90, 8], [34, 101, 30]],
  karin: [[42, 178, -5], [43, 187, 5], [42, 169, -18]], bacak: [[36, 230, 0], [35, 242, 20], [34, 219, -20]], ayak: [[32, 258, 0], [31, 270, 25], [32, 247, -20]]
};
function cizikler(id) {
  return CIZIK[id].map(function (c) { var a = c[2] * Math.PI / 180, x = Math.cos(a) * 8, y = Math.sin(a) * 8; return 'M' + c[0] + ' ' + c[1] + 'l' + f1(x) + ' ' + f1(y) + 'M' + -c[0] + ' ' + c[1] + 'l' + f1(-x) + ' ' + f1(y); }).join('');
}

/* Bulut: iki katman yuvarlak öbek; dolgunluk (0..1) arttıkça öbekler kabarır */
function bulut(dolgun) {
  var g = .84 + .16 * dolgun;
  function kat(liste, renk) { return '<g fill="' + renk + '">' + liste.map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + f1(c[2] * g) + '"/>'; }).join('') + '</g>'; }
  return kat([[-104, 238, 25], [-72, 222, 33], [-30, 214, 34], [22, 212, 36], [68, 220, 34], [106, 238, 26], [-50, 246, 26], [0, 248, 28], [52, 246, 27]], '#b9cfd6') +
    kat([[-108, 232, 21], [-76, 215, 29], [-36, 208, 30], [18, 206, 32], [64, 213, 30], [104, 231, 22], [-60, 234, 24], [-18, 234, 25], [28, 234, 25], [70, 233, 24]], '#eaf1ee') +
    '<path d="M-92 208q8-12 22-10M44 196q14-8 26 2M-6 236q12 9 26 2M-66 240q9 6 20 1" fill="none" stroke="#c7d9dc" stroke-width="3" stroke-linecap="round"/>';
}
function kucukBulut(x, y, s, renk) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M-30 10a10 10 0 0 1 2-20a15 15 0 0 1 27-6a12 12 0 0 1 20 7a10 10 0 0 1 7 19z" fill="' + renk + '"/>'; }

/* Arka plan: akşamüstü, alaca, gece katmanları; aşağıda tepeler ve pencereleri yanan küçük bir köy */
function ev(x, y, s, cati) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-9 0v-12h18V0z" fill="#e9d9b8"/><path d="M-12-11L0-21L12-11z" fill="' + cati + '"/><path d="M-5-3v-5h4v5zM2-3v-5h4v5z" fill="#4d5a5c"/><path class="kg-isik" d="M-5-3v-5h4v5zM2-3v-5h4v5z" fill="#ffd77f"/></g>'; }
function agac(x, y, s) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M-1 0v-6q-9-2-6-11q-1-9 7-10q8 1 7 10q3 9-6 11v6z" fill="#1f5348"/>'; }
function yildizlar() {
  var d = '', s = 7; for (var i = 0; i < 46; i++) { s = (s * 73 + 41) % 997; var x = -390 + s * .79 * 1, y = 6 + (s * 31 % 190), r = i % 5 ? 1.1 : 1.9; d += '<circle cx="' + f1(x) + '" cy="' + y + '" r="' + r + '"/>'; } return d;
}
function tanimlar(on) {
  function g(id, r) { return '<linearGradient id="' + on + id + '" x1="0" y1="0" x2="0" y2="1">' + r.map(function (c, i) { return '<stop offset="' + i / (r.length - 1) + '" stop-color="' + c + '"/>'; }).join('') + '</linearGradient>'; }
  return '<defs>' + g('gun', ['#5fa3ab', '#a8cdbf', '#f3dcab']) + g('alaca', ['#23566b', '#5f8f98', '#eda872']) + g('gece', ['#0d2636', '#1a4354', '#336a74']) + '</defs>';
}
function arka(on, ilerleme) {
  var alaca = Math.min(1, ilerleme * 2), gece = Math.max(0, ilerleme * 2 - 1);
  function gok(id, op, c) { return '<rect class="' + c + '" x="-400" y="-40" width="1200" height="420" fill="url(#' + on + id + ')" opacity="' + op + '"/>'; }
  return tanimlar(on) + gok('gun', 1, 'kg-g0') + gok('alaca', alaca, 'kg-g1') + gok('gece', gece, 'kg-g2') +
    '<g class="kg-yildiz" fill="#ffeec2" opacity="' + gece + '">' + yildizlar() + '<path d="M318 40a19 19 0 1 0 17 28a16 16 0 0 1-17-28z"/></g>' +
    '<g class="kg-uzak" opacity=".55">' + kucukBulut(48, 74, .9, '#f6ecd6') + kucukBulut(352, 118, .75, '#f6ecd6') + kucukBulut(-110, 120, 1.3, '#f6ecd6') + kucukBulut(500, 66, 1.4, '#f6ecd6') + kucukBulut(-250, 60, 1, '#f6ecd6') + kucukBulut(650, 150, 1.1, '#f6ecd6') + '</g>' +
    '<g class="kg-yer"><path d="M-400 268Q-300 228-190 262T20 262T230 256T430 262T640 250T800 268V400H-400z" fill="#4b8a86"/><path d="M-400 292Q-280 262-150 288T100 288T330 284T560 286T800 280V400H-400z" fill="#2f6f69"/>' +
    ev(42, 290, 1, '#b5573a') + ev(68, 294, .8, '#8f4030') + ev(334, 288, 1, '#b5573a') + ev(362, 291, .85, '#8f4030') + ev(-120, 288, 1.1, '#b5573a') + ev(-90, 291, .9, '#8f4030') + ev(520, 288, 1.1, '#b5573a') + ev(556, 288, .9, '#8f4030') +
    agac(22, 292, 1) + agac(90, 296, .8) + agac(312, 290, .9) + agac(384, 292, 1.1) + agac(-160, 288, 1.2) + agac(-60, 294, 1) + agac(488, 290, 1.2) + agac(600, 286, 1.1) +
    '<path d="M-400 316Q-260 296-110 312T160 314T400 308T640 312T800 304V400H-400z" fill="#1f5650"/></g>';
}

var KAPAK = (function () {
  var p = bosPoz(); p.goz = 0; p.huzur = 1;
  return '<svg viewBox="0 0 320 180">' + tanimlar('kgk-') + '<rect width="320" height="180" fill="url(#kgk-alaca)"/><g fill="#ffeec2"><circle cx="34" cy="26" r="1.6"/><circle cx="84" cy="14" r="1.1"/><circle cx="60" cy="52" r="1.1"/><circle cx="246" cy="18" r="1.3"/><circle cx="216" cy="40" r="1"/><circle cx="300" cy="66" r="1.3"/><path d="M280 20a13 13 0 1 0 12 19a11 11 0 0 1-12-19z"/></g>' +
    '<g opacity=".6">' + kucukBulut(40, 92, .8, '#f6ecd6') + kucukBulut(286, 104, .7, '#f6ecd6') + '</g>' +
    '<path d="M0 150Q60 128 130 148T250 144T320 146V180H0z" fill="#3c7f7c"/><path d="M0 166Q70 150 150 164T320 160V180H0z" fill="#225f59"/>' + ev(30, 162, .8, '#b5573a') + ev(292, 160, .8, '#b5573a') + agac(52, 165, .8) + agac(272, 163, .8) +
    '<g transform="translate(160 -22) scale(.68)">' + bulut(1) + dizgi(figur(p, KISI[0])) + '</g>' + kucukBulut(108, 66, .3, '#f6ecd6') + kucukBulut(216, 54, .36, '#f6ecd6') + kucukBulut(198, 28, .22, '#f6ecd6') + '</svg>';
})();

DO.atolye.ekle({
  id: 'kas-gevsetme', ad: 'Bulut Gibi', oda: 'sakin', ikon: 'cloud', sure: '4 dk', sira: 7, kapak: KAPAK,
  ozet: 'Hafifçe sık, yavaşça bırak. Bedenin bir buluta yerleşsin.',
  kur: function (kok, a) {
    var el = a.el, kayit = a.yukle({}) || {}, giris = kayit.n || 0, iyi = (kayit.iyi || []).filter(bolge);
    var kisi = kayit.kisi == null ? giris % KISI.length : kayit.kisi % KISI.length;
    var secim = 'tam', ozel = iyi.length ? iyi.slice() : ['omuz', 'el'], sikmadan = false, oto = false, sesli = false, tini = true;
    var tur = [], sira = 0, evre = 'kurulum', gecen = 0, durak = false, farkVar = false, uyari = false, biten = [];
    function bolge(id) { return BOLGE.find(function (b) { return b.id === id; }); }
    function sakla() { a.kaydet({ n: giris, kisi: kisi, iyi: iyi }); }

    /* ---------- Sahne ---------- */
    kok.innerHTML = '<p class="giris kg-giris">Rahatça otur ya da uzan. Sırayla bedeninin bir yerini hafifçe sık, sonra bırak. Ağrıyan ya da incinmiş bir yerin varsa orayı atla.</p>' +
      '<div class="kg-sahne"><svg viewBox="0 0 400 320" role="img">' + arka('kg-', 0) + '<g class="kg-kat"><g class="kg-bulut"></g><g class="kg-figur"></g><path class="kg-cizik" fill="none" stroke-linecap="round"/><path class="kg-cizik ust" fill="none" stroke-linecap="round"/><g class="kg-puf"></g></g></svg>' +
      '<p class="kg-soz" aria-hidden="true" hidden><span></span><i></i></p></div>';
    var S = function (s) { return kok.querySelector(s); };
    var svg = S('.kg-sahne svg'), kat = S('.kg-kat'), figurG = S('.kg-figur'), bulutG = S('.kg-bulut'), pufG = S('.kg-puf'), cizik = kok.querySelectorAll('.kg-cizik'), soz = S('.kg-soz');
    var poz = bosPoz(), hedef = bosPoz(), parca = {}, ilerle = 0, ilerleH = 0, bulutSon = -1, saat = 0, pufT = 9, pufYer = null, cizikG = 0;

    function figurKur() { figurG.replaceChildren(); parca = {}; figur(poz, KISI[kisi]).forEach(function (x) { var e = document.createElementNS('http://www.w3.org/2000/svg', x[1]); parca[x[0]] = { e: e, o: {} }; figurG.append(e); }); }
    function ciz() {
      figur(poz, KISI[kisi]).forEach(function (x) { var h = parca[x[0]]; for (var o in x[2]) if (h.o[o] !== x[2][o]) { h.o[o] = x[2][o]; h.e.setAttribute(o, x[2][o]); } });
      kat.setAttribute('transform', 'translate(200 ' + f1(4 - 6 * ilerle + (a.sakin ? 0 : Math.sin(saat * .7) * 3)) + ')');
      cizik.forEach(function (c) { c.setAttribute('opacity', f1(cizikG)); });
      if (Math.abs(ilerle - bulutSon) > .02 || (ilerle === ilerleH && bulutSon !== ilerle)) {
        bulutSon = ilerle; bulutG.innerHTML = bulut(ilerle);
        S('.kg-g1').setAttribute('opacity', Math.min(1, ilerle * 2)); S('.kg-g2').setAttribute('opacity', Math.max(0, ilerle * 2 - 1)); S('.kg-yildiz').setAttribute('opacity', Math.max(0, ilerle * 2 - 1));
        S('.kg-yer').setAttribute('transform', 'translate(0 ' + f1(ilerle * 14) + ')'); S('.kg-uzak').setAttribute('opacity', f1(.55 - .37 * ilerle));
        kok.querySelectorAll('.kg-isik').forEach(function (e, i) { e.setAttribute('opacity', ilerle > .25 + i * .06 ? 1 : 0); });
      }
    }
    // Bırakılan yerden kopup yükselen küçük bulutlar
    function pufCiz() {
      if (pufT > 4.5) { if (pufG.firstChild) pufG.replaceChildren(); return; }
      var c = CIZIK[pufYer]; if (!c) return; var k = pufT / 4.5, op = Math.min(1, pufT * 1.6) * (1 - k);
      pufG.innerHTML = [-1, 1].map(function (y) { return c.slice(0, 2).map(function (q, i) { return kucukBulut(f1(y * (q[0] + 6 + k * (26 + i * 16))), f1(q[1] - k * (40 + i * 26)), f1((.16 + .2 * k + i * .06) * 10) / 10, '#fff8e6'); }).join(''); }).join(''); pufG.setAttribute('opacity', op);
    }
    // Uğranmamış bölgeler azıcık gergin durur; uğranınca tümüyle gevşer
    function hedefKoy() {
      BOLGE.forEach(function (b) { hedef[b.id] = biten.indexOf(b.id) >= 0 || evre === 'son' ? 0 : { omuz: .32, el: .3, yuz: 0, alin: .12, kol: 0 }[b.id] || 0; });
      var id = tur[sira]; if (evre === 'sik') { hedef[id] = 1; if (id === 'yuz') hedef.alin = 0; } else if (evre === 'birak') hedef[id] = 0;
      hedef.goz = evre === 'birak' || evre === 'son' ? 0 : 1; hedef.huzur = evre === 'son' ? 1 : tur.length ? Math.min(1, biten.length / tur.length + (evre === 'birak' ? .3 : 0)) : 0;
      if (evre === 'sik') hedef.huzur = 0;
      ilerleH = evre === 'son' ? 1 : tur.length ? biten.length / tur.length : 0;
      if (a.sakin) { Object.assign(poz, hedef); ilerle = ilerleH; cizikG = evre === 'sik' ? 1 : 0; ciz(); }
    }
    a.kare(function (t, dt) {
      if (!a.sakin) {
        saat += dt; var hiz = evre === 'sik' ? 4 : 1.5;
        for (var k in hedef) poz[k] += (hedef[k] - poz[k]) * Math.min(1, dt * (k === 'goz' ? 6 : hiz));
        poz.nefes = Math.sin(saat * 1.15) * .5 + .5; ilerle += (ilerleH - ilerle) * Math.min(1, dt * .8); if (Math.abs(ilerleH - ilerle) < .004) ilerle = ilerleH;
        cizikG += ((evre === 'sik' ? 1 : 0) - cizikG) * Math.min(1, dt * 5); pufT += dt; pufCiz(); ciz();
      }
      if (durak || !SURE[evre]) return;
      gecen += dt; if (konusan) { konusan -= dt; if (konusan <= 0) konusan = 0; }
      if (evre === 'birak' && !farkVar && gecen > 4.5 && !konusan) farkGoster();
      if (evre === 'sik' && !uyari && !oto && gecen > 7) { uyari = true; yan.textContent = 'Bu kadarı yeter. Hazır olunca bırak.'; }
      if (oto) { dolgu.style.transform = 'scaleX(' + Math.min(1, gecen / SURE[evre]) + ')'; if (gecen > SURE[evre] && !konusan && (evre !== 'birak' || farkVar)) sonraki(); }
    });

    /* ---------- Sesli okuma ve tını ---------- */
    var sentez = window.speechSynthesis, trSes = null, konusan = 0; // konusan: okumanın en geç biteceği süre (sn)
    function sesBul() { var v = sentez ? sentez.getVoices().filter(function (x) { return /^tr([-_]|$)/i.test(x.lang); }) : []; trSes = v.find(function (x) { return x.localService; }) || null; /* yalnızca cihazdaki ses: internete istek gitmez */ sesA.hidden = !trSes; }
    function sus() { konusan = 0; if (sentez && sesli) sentez.cancel(); }
    function soyle(m) {
      if (!sesli || !trSes) return; sus(); var u = new SpeechSynthesisUtterance(m); u.lang = 'tr-TR'; u.voice = trSes; u.rate = .84; u.pitch = .95;
      konusan = m.length / 9 + 3; u.onend = u.onerror = function () { if (soyle.son === u) konusan = 0; }; soyle.son = u; sentez.speak(u);
    }
    function kis(b) { if (DO.ses && DO.ses.kis) DO.ses.kis(b); }
    function tin(notalar) { if (tini) notalar.forEach(function (n, i) { a.nota(n, 2.4, { guc: .045, gecik: i * .16 }); }); }

    /* ---------- Yürütme paneli ---------- */
    var ad = el('h3', {}), kacinci = el('span', { class: 'soluk kg-kac' }), metin = el('p', { class: 'kg-metin' }), yan = el('p', { class: 'kg-yan soluk' });
    var ana = el('button', { type: 'button', class: 'dugme kg-ana', onclick: anaBas });
    var tekrarD = el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { sesAc(); evreKoy('hazir'); } }, [a.ikon('rotate-ccw'), 'Bir daha']);
    var atlaD = el('button', { type: 'button', class: 'dugme ikincil', onclick: atla }, [a.ikon('skip-forward'), 'Bu bölgeyi atla']);
    var bitirD = el('button', { type: 'button', class: 'dugme sade', onclick: function () { if (evre === 'birak') isaretle(); sonaGel(); } }, 'Burada bitir');
    var anlat = el('div', { class: 'kg-anlat', hidden: true }, [el('div', { role: 'status', 'aria-live': 'polite' }, [el('div', { class: 'kg-ad' }, [ad, kacinci]), metin, yan])]);
    var dolgu = soz.querySelector('i');
    var dugmeler = el('div', { class: 'at-dugmeler kg-dugmeler' }, [ana, tekrarD, atlaD, bitirD]);
    var kisiD = el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { kisi = (kisi + 1) % KISI.length; sakla(); figurKur(); ciz(); etiketle(); a.bildir('Sana ' + KISI[kisi].ad + ' eşlik edecek.'); } }, [a.ikon('users'), 'Eşlikçiyi değiştir']);
    dugmeler.append(kisiD);

    function anahtar(yazi, ikon, deger, f) { var k = el('input', { type: 'checkbox', checked: deger, onchange: function () { f(k.checked); } }); return el('label', { class: 'kg-anahtar' }, [k, ikon, el('span', {}, yazi)]); }
    var otoA = anahtar('Kendiliğinden aksın', a.ikon('repeat'), oto, function (v) { oto = v; durak = false; gecen = 0; anaYaz(); if (SURE[evre]) a.bildir(v ? 'Bölgeler kendiliğinden ilerleyecek.' : 'Artık sen dokundukça ilerleyecek.'); });
    var sesA = anahtar('Sesli oku', a.ikon('volume-2'), false, function (v) { if (!v) sus(); sesli = v; kis(v && !!SURE[evre]); if (v && SURE[evre]) soyle(ad.textContent + '. ' + metin.textContent); });
    var tiniA = anahtar('Küçük tınılar', a.ikon('music'), tini, function (v) { tini = v; });
    var ayarlar = el('div', { class: 'kg-ayar', role: 'group', 'aria-label': 'Akış ve ses' }, [otoA, sesA, tiniA]);

    function etiketle() { var id = tur[sira]; svg.setAttribute('aria-label', 'Bulutun üstünde oturan ' + KISI[kisi].ad + (evre === 'sik' ? '; ' + bolge(id).ad.toLocaleLowerCase('tr') + ' hafifçe sıkılı.' : evre === 'birak' ? '; gözleri kapalı, ' + bolge(id).ad.toLocaleLowerCase('tr') + ' gevşemiş.' : evre === 'son' ? '; gözleri kapalı, dinleniyor. Hava kararmış, yıldızlar çıkmış.' : '.')); }
    function anaYaz() {
      var s = tur[sira + 1], ik, y;
      if (evre === 'kurulum') { ik = a.ikon('play'); y = 'Başla'; }
      else if (oto) { ik = durak ? a.ikon('play') : a.ikon('pause'); y = durak ? 'Sürdür' : 'Duraklat'; }
      else if (evre === 'hazir') { ik = null; y = sikmadan ? 'Dikkatimi verdim' : 'Hafifçe sık'; }
      else if (evre === 'sik') { ik = a.ikon('cloud'); y = 'Bırak'; }
      else { ik = a.ikon('arrow-right'); y = s ? 'Sıradaki: ' + bolge(s).ad : 'Bulutta dinlen'; }
      ana.replaceChildren(); if (ik) ana.append(ik); ana.append(y);
      soz.classList.toggle('akan', oto);
    }
    function sesAc() { if (tini) a.sesAc(); }
    function evreKoy(e) {
      evre = e; gecen = 0; durak = false; farkVar = false; uyari = false;
      var b = bolge(tur[sira]), cift = b && b.cift[(giris + sira) % b.cift.length];
      soz.hidden = e === 'kurulum' || e === 'son'; dolgu.style.transform = 'scaleX(0)'; yan.textContent = '';
      if (e === 'hazir') {
        ad.textContent = b.ad; kacinci.textContent = tur.length > 1 ? (sira + 1) + '. durak, toplam ' + tur.length : '';
        metin.textContent = sikmadan ? b.sade : cift[0]; soz.firstChild.textContent = sikmadan ? 'Dikkatini ver' : 'Hazırlan'; soyle(b.ad + '. ' + metin.textContent);
      } else if (e === 'sik') {
        yan.textContent = 'Az bir güç yeter. Nefesini tutma.'; soz.firstChild.textContent = 'Hafifçe sık'; cizik.forEach(function (c) { c.setAttribute('d', cizikler(tur[sira])); }); tin([220, 247]); soyle('Hafifçe sık. Nefesini tutma.');
      } else if (e === 'birak') {
        metin.textContent = sikmadan ? 'Şimdi orayı düzeltmeye çalışmadan bırak. Nefes verirken biraz daha yumuşayabilir.' : cift[1]; soz.firstChild.textContent = 'Bırak'; pufT = 0; pufYer = tur[sira]; tin([392, 330, 262]); soyle(metin.textContent);
      }
      anaYaz(); hedefKoy(); etiketle();
    }
    function farkGoster() { farkVar = true; var b = bolge(tur[sira]); yan.textContent = b.fark[(giris + sira) % b.fark.length]; if (gecen < SURE.birak - 6) gecen = Math.max(gecen, 0); soyle(yan.textContent); }
    function isaretle() { if (biten.indexOf(tur[sira]) < 0) biten.push(tur[sira]); }
    function sonraki() {
      if (evre === 'hazir') evreKoy(sikmadan ? 'birak' : 'sik');
      else if (evre === 'sik') evreKoy('birak');
      else { isaretle(); ilerleSira(); }
    }
    function ilerleSira() { if (sira + 1 < tur.length) { sira++; evreKoy('hazir'); } else sonaGel(); }
    function atla() { sus(); if (evre === 'birak') isaretle(); a.bildir(bolge(tur[sira]).ad + ' atlandı.'); ilerleSira(); }
    function anaBas() {
      sesAc();
      if (evre === 'kurulum') { basla(); return; }
      if (oto) { durak = !durak; if (durak) sus(); else soyle(metin.textContent); anaYaz(); return; }
      sonraki();
    }
    a.dinle(document, 'visibilitychange', function () { if (document.hidden && SURE[evre]) { sus(); if (oto) { durak = true; anaYaz(); } } });

    /* ---------- Kurulum ---------- */
    var duzenler = DUZEN.slice(); if (iyi.length) duzenler.splice(1, 0, { id: 'iyi', ad: 'Sana iyi gelenler', acik: iyi.map(function (i) { return bolge(i).ad; }).join(', '), b: iyi.slice() });
    var ozelKutu = el('div', { class: 'kg-ozel', role: 'group', 'aria-label': 'Uğranacak bölgeler', hidden: true }, BOLGE.map(function (b) {
      var k = el('input', { type: 'checkbox', value: b.id, checked: ozel.indexOf(b.id) >= 0, onchange: function () { ozel = BOLGE.map(function (x) { return x.id; }).filter(function (i) { return i === b.id ? k.checked : ozel.indexOf(i) >= 0; }); } });
      return el('label', { class: 'kg-anahtar' }, [k, el('span', {}, b.ad)]); }));
    var sikA = el('input', { type: 'checkbox', onchange: function () { sikmadan = sikA.checked; } });
    var kurulum = el('div', { class: 'kg-kurulum' }, [
      el('fieldset', { class: 'kg-duzen' }, [el('legend', {}, 'Bugün nerelere uğrayalım?')].concat(duzenler.concat({ id: 'ozel', ad: 'Kendim seçeyim', acik: 'Yalnızca istediğin bölgeler' }).map(function (d) {
        return el('label', {}, [el('input', { type: 'radio', name: 'kg-d', value: d.id, checked: d.id === secim, onchange: function () { secim = d.id; ozelKutu.hidden = secim !== 'ozel'; } }), el('span', {}, [el('strong', {}, d.ad), el('small', {}, d.acik)])]); }))),
      ozelKutu,
      el('label', { class: 'kg-sikma' }, [sikA, el('span', {}, [el('strong', {}, 'Sıkmadan yap'), el('small', {}, 'Kaslarını hiç sıkmadan, yalnızca dikkatini gezdirirsin.')])])
    ]);
    function basla() {
      var d = duzenler.find(function (x) { return x.id === secim; }); tur = (d ? d.b : ozel).slice();
      if (!tur.length) { a.bildir('Önce en az bir bölge seç.'); ozelKutu.querySelector('input').focus(); return; }
      sira = 0; biten = []; S('.kg-giris').hidden = true; kurulum.hidden = true; kisiD.hidden = true; anlat.hidden = false; [tekrarD, atlaD, bitirD].forEach(function (x) { x.hidden = false; }); kis(sesli);
      evreKoy('hazir'); kok.classList.add('kg-surer'); var g = kok.parentNode; if (g) g.scrollTop = 0;
    }

    /* ---------- Son: bulutta dinlenme ve küçük bir bakış ---------- */
    function sonaGel() {
      sus(); kis(false);
      if (!biten.length) { // Hiç uğramadan bitirdi: başa dön, yargısız
        evre = 'kurulum'; tur = []; S('.kg-giris').hidden = false; kurulum.hidden = false; kisiD.hidden = false; anlat.hidden = true; [tekrarD, atlaD, bitirD].forEach(function (x) { x.hidden = true; }); soz.hidden = true; kok.classList.remove('kg-surer'); anaYaz(); hedefKoy(); etiketle(); ana.focus({ preventScroll: true });
        a.bildir('Bugün istemediysen olur. Bulut burada bekler.'); return;
      }
      evreKoy('son'); tin([262, 330, 392, 523]); giris++; sakla(); dugmeler.hidden = true; ayarlar.hidden = true; kok.classList.add('kg-sonda');
      ad.textContent = 'Bulutta dinlen'; kacinci.textContent = ''; metin.textContent = 'Birkaç nefes böyle kal. Yapacak bir şey yok, düzeltecek bir yer de yok.';
      var secilen = [], hal = null;
      var haller = el('fieldset', { class: 'kg-duzen' }, [el('legend', {}, 'Şu an bedenin hangisine yakın?')].concat(SONUC.map(function (s, i) { return el('label', {}, [el('input', { type: 'radio', name: 'kg-h', value: i, onchange: function () { hal = s; } }), el('span', {}, el('strong', {}, s.ad))]); })));
      var iyiler = biten.length > 1 ? el('fieldset', { class: 'kg-iyi' }, [el('legend', {}, 'Nerede durmak iyi geldi? İstersen işaretle; bir dahaki gelişinde kısa bir tur olarak burada bulursun.')].concat(biten.map(function (id) {
        return el('label', { class: 'kg-anahtar' }, [el('input', { type: 'checkbox', value: id, onchange: function (e) { secilen = biten.filter(function (x) { return x === id ? e.target.checked : secilen.indexOf(x) >= 0; }); } }), el('span', {}, bolge(id).ad)]); }))) : null;
      var tamam = el('button', { type: 'button', class: 'dugme', onclick: function () {
        if (!hal) { a.bildir('Önce bedenine en yakın olanı seç.'); haller.querySelector('input').focus(); return; }
        if (secilen.length) { iyi = secilen.slice(); sakla(); } son.hidden = true;
        var adlar = function (l) { return l.map(function (i) { return bolge(i).ad.toLocaleLowerCase('tr'); }).join(', '); };
        a.bitir({ baslik: hal.ad, metin: hal.metin, duygular: hal.d, not: 'Bulut Gibi: ' + (sikmadan ? 'dikkatimi gezdirdiğim yerler: ' : 'sıkıp bıraktığım yerler: ') + adlar(biten) + '. Sonunda bedenim: ' + hal.ad.toLocaleLowerCase('tr') + '.' + (secilen.length ? ' İyi gelenler: ' + adlar(secilen) + '.' : '') });
      } }, 'Tamam');
      var son = el('div', { class: 'kg-son' }, [haller, iyiler, el('div', { class: 'at-dugmeler' }, tamam)]);
      kok.append(son); anlat.tabIndex = -1; anlat.focus({ preventScroll: true }); soyle(metin.textContent);
    }

    kok.append(anlat, dugmeler, ayarlar, kurulum);
    [tekrarD, atlaD, bitirD].forEach(function (x) { x.hidden = true; });
    sesBul(); if (sentez && sentez.addEventListener) a.dinle(sentez, 'voiceschanged', sesBul);
    figurKur(); anaYaz(); hedefKoy(); Object.assign(poz, hedef); ciz(); etiketle();
    return function () { sus(); kis(false); };
  }
});
