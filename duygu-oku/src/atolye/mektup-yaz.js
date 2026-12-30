/* Derleyici bulsun: ikon:'archive' ikon:'arrow-left' ikon:'eraser' ikon:'lock-open' ikon:'mail' ikon:'message-circle' ikon:'pen-line' ikon:'plus' ikon:'printer' ikon:'rotate-cw' ikon:'shuffle' ikon:'stamp' ikon:'trash-2' */
// GELECEKTEKİ BEN — açılış gününü seç, mektubu yaz, zarfla ve mühürle; rafta gününü beklesin.
var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
var GUNLER = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];
var MEVSIM = {
  kis: { ad: 'kış', gok: ['#14243f', '#43698c', '#9db9c9'], ust: '#eef4f6', yan: '#c9d8df', kaya: ['#5d6a78', '#475361'], tepe: ['#eef4f6', '#dbe6ec'], serit: '#2f5f86' },
  ilkbahar: { ad: 'ilkbahar', gok: ['#1d4a63', '#5fa3a6', '#cfe3cf'], ust: '#8dbb6a', yan: '#6f9f52', kaya: ['#8a6a55', '#6e5242'], tepe: ['#f0a9bd', '#f8cad5'], serit: '#9a3f66' },
  yaz: { ad: 'yaz', gok: ['#17587f', '#4fa0b8', '#ffe0a3'], ust: '#5f9e4a', yan: '#47803a', kaya: ['#96704c', '#7a583a'], tepe: ['#3f8a4a', '#62a957'], serit: '#1f6b4a' },
  sonbahar: { ad: 'sonbahar', gok: ['#2c2b50', '#8c5a6b', '#f2b27a'], ust: '#b79a4a', yan: '#96793a', kaya: ['#7d5a4a', '#624437'], tepe: ['#cf6a2c', '#eb9a3e'], serit: '#95471b' }
};
var ZARF = {
  kraft: { ad: 'Kraft', ana: '#cfa677', acik: '#dbb78b', koyu: '#bb9062', ic: '#7d5b38', yazi: '#33200f' },
  krem: { ad: 'Krem', ana: '#f0e2c5', acik: '#f8eed8', koyu: '#dbc8a2', ic: '#3f7480', yazi: '#33290f' },
  deniz: { ad: 'Deniz', ana: '#93c0c6', acik: '#abd1d5', koyu: '#77a8b0', ic: '#f3e6c9', yazi: '#0e2f38' },
  gul: { ad: 'Gül kurusu', ana: '#e2ab9d', acik: '#edc0b4', koyu: '#cc9082', ic: '#6d3b45', yazi: '#3d1518' }
};
var MUM = { kiremit: ['Kiremit', '#a8392b', '#7f261b'], cam: ['Çam', '#1f6a4a', '#134a32'], lacivert: ['Lacivert', '#2b4a86', '#1b3262'], mor: ['Mor', '#6d3f86', '#4d2a61'], hardal: ['Hardal', '#a56c0c', '#7a4e05'] };
var SEKIL = {
  yildiz: ['Yıldız', '<path d="M0-19L5.6-6.6 19-5.4 8.9 3.6 12 17 0 9.8-12 17-8.9 3.6-19-5.4-5.6-6.600z"/>'],
  yaprak: ['Yaprak', '<path d="M-14 15C-19-7-3-19 17-18 19 2 7 18-11 12zM-17 19L6-7" fill-rule="evenodd"/>'],
  yurek: ['Yürek', '<path d="M0 17C-28-2-17-20-7-17-3-16 0-12 0-9 0-12 3-16 7-17 17-20 28-2 0 17z"/>'],
  dalga: ['Dalga', '<path class="c" d="M-18-9q6-8 12 0t12 0 12 0M-18 1q6-8 12 0t12 0 12 0M-18 11q6-8 12 0t12 0 12 0"/>'],
  anahtar: ['Anahtar', '<path class="c" d="M4-4L-15 15M-15 15l5 5M-9 9l5 5"/><circle class="c" cx="9" cy="-9" r="8"/>']
};
var KAGIT = { cizgili: 'Çizgili', kareli: 'Kareli', gece: 'Gece mavisi' };

/* Mektup başlatıcılar: [cümle başı, ipucu] */
var KONU = {
  bugun: ['Bugünden haber', [
    ['Şu an oturduğum yerden görünen ilk şey', 'Odadan, pencereden ya da masandan küçük bir ayrıntı seç.'],
    ['Bu aralar okuldan eve dönerken', 'Yolda gördüğün, duyduğun ya da düşündüğün bir şey olabilir.'],
    ['Son günlerde en çok güldüğüm an', 'Kim vardı, ne oldu? Kısacık anlat.'],
    ['Bu hafta okuduğum ya da dinlediğim bir şeyde', 'Aklında kalan bir cümle, bir sahne ya da bir ses.'],
    ['Bugün çantamda', 'Çantadakiler günü iyi anlatır. Üç eşya say.'],
    ['Bu sıralar konuşmayı en çok sevdiğim kişi', 'Onunla daha çok nelerden söz ediyorsunuz?'],
    ['Bugünün havası', 'Dışarıdaki hava ile içindeki hava aynı mıydı?'],
    ['Bu aralar dilimden düşmeyen şarkı', 'Adını yaz. O gün dinlediğinde bugünü hatırlatabilir.'],
    ['Teneffüste genellikle', 'Nerede durursun, kiminle, ne yaparsın?']]],
  merak: ['Merak ettiklerim', [
    ['Sana sormak istediğim ilk soru', 'Sorunun bugünkü cevabını da yazarsan ikisini karşılaştırabilirsin.'],
    ['Şu an bir türlü bitiremediğim', 'Bir kitap, bir resim, bir maket. O gün bitmiş olacak mı?'],
    ['Merak ediyorum, odamızda hâlâ', 'Yerini değiştirmediğin bir eşyayı düşün.'],
    ['Bugün bana çok büyük görünen bir konu var:', 'O gün gözüne nasıl görüneceğini tahmin et.'],
    ['Umarım bu arada öğrenmişsindir:', 'Bir yemek tarifi, bir çalgı, bir oyun, bir dilden üç sözcük.'],
    ['Yeni tanıştığın insanlar arasında', 'Nasıl biriyle karşılaşmış olmayı isterdin?'],
    ['Fikrini değiştirdin mi diye soracağım konu', 'Bugün ne düşündüğünü de yaz.'],
    ['Boyun kaç santim uzadı, bilmiyorum ama', 'Değişen başka neler olabilir? Bir tahmin yaz.'],
    ['En sevdiğin ders hâlâ', 'Bugün hangisi ve neden? O gün karşılaştırırsın.']]],
  duygu: ['İçimden geçenler', [
    ['Bugün içimde en çok yer kaplayan duygu', 'Birden fazla olabilir. Yan yana yaz.'],
    ['Son günlerde beni tedirgin eden şey', 'Ağır geliyorsa yazmak zorunda değilsin. Güvendiğin bir yetişkinle de konuşabilirsin.'],
    ['Kendimle gurur duyduğum küçük an', 'Başka kimse fark etmemiş olabilir. Sen ettin.'],
    ['Teşekkür etmek istediğim kişi', 'Neyi, ne zaman yaptı? Sana ne hissettirdi?'],
    ['İçimin rahatladığı bir an', 'Neredeydin, yanında kim vardı?'],
    ['Şu an umut ettiğim şey', 'Küçük bir umut da mektuba sığar.'],
    ['Bugünkü hâlime bir renk versem', 'Neden o renk? İlk aklına gelen yeter.'],
    ['Aynı anda iki duygu hissettiğim bir an oldu:', 'Hem sevinç hem özlem gibi. İkisini de yaz.'],
    ['Bugünlerde kolayca sinirlendiğim şey', 'Öfkenin altında başka bir duygu da olabilir. Ne olabilir?']]],
  soz: ['Küçük bir söz', [
    ['O güne kadar denemek istediğim küçük şey', 'Bir akşamda başlayabileceğin kadar küçük olsun.'],
    ['Zorlandığımda kendime söylemek istediğim cümle', 'Bir arkadaşın zorlansa ona ne derdin?'],
    ['Bunu yapamazsam da', 'Planlar değişebilir. Kendine nasıl anlayış göstereceğini yaz.'],
    ['Haftada bir kez', 'Gün ve saat yazarsan hatırlaması kolay olur.'],
    ['Bir arkadaşım için yapmak istediğim şey', 'Birlikte yürümek, bir kitabı ödünç vermek, dinlemek.'],
    ['Yardım istemem gerekirse', 'Kime, hangi cümleyle söylerdin?'],
    ['Zaman ayırmak istediğim biri var:', 'Belki büyükannen, belki kardeşin, belki sensin.'],
    ['Kırdığım biri varsa', 'Ona ne söylemek isterdin? Burada prova edebilirsin.'],
    ['Kendime iyi bakmak için', 'Uyku, su, hareket, mola. Birini seç, küçük tut.']]],
  unutma: ['Unutma diye', [
    ['Unutmanı istemediğim bir gün var:', 'O günden bir ses, bir koku, bir renk ekle.'],
    ['Şu an bana iyi gelen üç şey:', 'Çay kokusu kadar sıradan olabilir.'],
    ['Gülümse diye yazıyorum:', 'Yalnızca senin anlayacağın bir şaka da olur.'],
    ['Bu günlerde sık duyduğum bir söz var:', 'Evde, okulda ya da otobüste. Kimin sesi?'],
    ['Bu yaşta olmanın en güzel yanı', 'Tek cümle bile yeter.'],
    ['Bizim sokağın', 'Fırın, ağaç, kedi, komşu. Bir gün değişebilecek bir şeyi anlat.'],
    ['Bugünden bir ses saklasam', 'Zil, vapur, kapı, kahkaha. Hangisini seçerdin?'],
    ['Bugünlerde en sevdiğim yemek', 'Kim yapıyor, sofrada kimler var?'],
    ['Sınıfta herkesin bildiği bir şaka var:', 'O gün hâlâ komik gelecek mi, merak et.']]]
};
var HITAP = ['Sevgili gelecekteki ben,', 'Merhaba ben,', 'Bu satırları okuyan bana,', 'Biraz büyümüş hâlim, selam,', 'Uzaktaki arkadaşım, yani ben,', 'Selam, ileride bir yerdeki ben,', 'Canım kendim,'];
var ORNEK = [
  ['Elif, bir ay sonrası için', 'Sevgili gelecekteki ben,', 'Şu an oturduğum yerden görünen ilk şey, kuruması için radyatöre astığım eldivenler. Biri hep düşüyor.\n\nYarın bilgi yarışması için seçme var. Hem heyecanlıyım hem de içimde küçük bir taş gibi duran bir tedirginlik var. Bu ikisi aynı anda nasıl duruyor, bilmiyorum ama duruyor.\n\nSeçildiysen bana o günü anlat. Seçilmediysen Mert’le çalışırken ne kadar güldüğümüzü hatırla. O kısım zaten gerçekleşti.', 'Elif'],
  ['Baran, bir yıl sonrası için', 'Merhaba ben,', 'Bizim sokağın köşesindeki dut ağacını budadılar. Şimdi kocaman bir tarak gibi görünüyor. Sen okurken yine gölge yapıyor mu?\n\nDedemden bağlama öğreniyorum. Parmaklarım yanlış tele gidince dedem “Tel kaçmaz, acele etme” diyor. Umarım bu arada bir türküyü baştan sona çalabilmişsindir. Çalamadıysan da dedemle geçirdiğin akşamlar sende kaldı.\n\nSana sorum şu: Hâlâ en çok ona mı benziyorsun?', 'Baran'],
  ['Zehra, altı ay sonrası için', 'Bu satırları okuyan bana,', 'Yeni okuldaki ikinci haftam. Kantinin yerini öğrendim, isimleri öğrenemedim. Eski sınıfımı özlüyorum. Bunu burada söylemek kolay geldi.\n\nBugün Defne adında bir kız kalemliğime bakıp “Bunu sen mi diktin?” dedi. Evet dedim. Sonra konuşma bitti ama kötü bitmedi.\n\nO güne kadar denemek istediğim küçük şey, bir öğle arasında onun yanına oturmak. Yaptın mı? Yapmadıysan yarın da öğle arası var.', 'Zehra'],
  ['Kaan, üç ay sonrası için', 'Selam, ileride bir yerdeki ben,', 'Bu aralar herkes sınavdan söz ediyor. Ben de çalışıyorum ama bazen sayfaya bakıp hiçbir şey okumadığımı fark ediyorum. Adına ne denir bilmiyorum; biraz kaygı, biraz yorgunluk.\n\nBugün annemle balkonda çay içtik. “Elinden geleni yapıyorsun, görüyorum” dedi. İçim rahatladı. Bunu unutma diye yazıyorum.\n\nHaftada bir kez, pazar sabahları top oynamaya inmeyi bırakmayacağım. Bıraktıysam bu mektup sana hatırlatsın.', 'Kaan']
];
var CEVAP = ['O gün merak ettiğin bir şeyin cevabını artık biliyor musun?', 'Mektuptaki hangi cümle seni şaşırttı?', 'O gün büyük görünen şey bugün nasıl görünüyor?', 'Mektubu yazan hâline bugün ne söylemek istersin?', 'O günden bugüne değişmeyen ne var?', 'O gün hissettiğin duygulardan hangisi hâlâ yanında, hangisi gitti?', 'Kendine verdiğin küçük söz ne oldu? Olmadıysa bugün ona nasıl bakıyorsun?', 'Mektubu yazan hâline bir teşekkür etsen ne için ederdin?'];

/* Çizimler */
function daire(x, y, r, f, ek) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (ek || '') + '/>'; }
function yol(d, f, ek) { return '<path d="' + d + '" fill="' + (f || 'none') + '"' + (ek || '') + '/>'; }
function cizgi(d, renk, k, ek) { return yol(d, 'none', ' stroke="' + renk + '" stroke-width="' + k + '" stroke-linecap="round" stroke-linejoin="round"' + (ek || '')); }
function agac(ad, x, y, s) {
  var m = MEVSIM[ad], t = m.tepe, g = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + yol('M-8 2C-4-18-5-34-4-52L4-52C5-34 5-18 10 2z', '#5b4034') + cizgi('M0-46L-24-76M0-40L25-70M0-50L2-94M-13-62L-32-64M14-57L34-54M1-74L14-88M-16-67L-18-86M17-61L22-82', '#5b4034', 4);
  if (ad === 'kis') g += cizgi('M-2-50L-25-79M3-46L26-74M4-60L5-95M-15-66L-32-67M16-60L34-57', '#f4f9fb', 3);
  else g += daire(-24, -74, 21, t[0]) + daire(25, -70, 22, t[0]) + daire(1, -66, 22, t[0]) + daire(0, -96, 25, t[0]) + daire(-20, -84, 14, t[1]) + daire(8, -106, 14, t[1]) + daire(31, -78, 13, t[1]) + daire(-6, -72, 11, t[1]);
  return g + '</g>';
}
function kucukAda(ad, x, y, s) { var m = MEVSIM[ad]; return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + yol('M-70 0C-52 22-38 26-24 48-12 62 2 70 8 78 14 60 34 48 44 30 54 18 64 14 70 0z', m.kaya[0]) + yol('M-70 0Q0-22 70 0 40 14 0 13-40 14-70 0z', m.ust) + agac(ad, 14, 0, .62) + '</g>'; }
function ada(ad) {
  var m = MEVSIM[ad], k = m.kaya, ev, s;
  s = yol('M262 206C286 238 318 236 342 262 366 286 398 286 428 316 452 300 486 304 512 276 540 262 566 256 588 240 610 228 628 224 638 206z', k[0]) + yol('M342 262C366 286 398 286 428 316 452 300 486 304 512 276 480 282 470 262 440 272 410 282 380 250 342 262z', k[1]) + cizgi('M318 226l22 10M560 230l-26 12M420 240l18 8M476 236l-14 10', k[1], 4);
  s += yol('M262 206C300 186 380 180 450 180 530 180 600 188 638 206 640 216 612 224 588 222 560 232 520 224 488 232 450 238 420 226 380 232 340 234 262 222 262 206z', m.yan) + yol('M262 204C300 184 380 178 450 178 530 178 600 186 638 204 600 220 520 222 450 222 380 222 300 220 262 204z', m.ust);
  s += yol('M392 204C410 212 424 214 452 218L474 218C440 210 420 206 408 202z', ad === 'kis' ? '#d3e0e7' : '#d9c08c');
  ev = yol('M342 154h76v48h-76z', '#f3e2c0') + yol('M342 154h12v48h-12z', '#dcc79f') + yol('M334 156L380 118 426 156z', '#9b4a38') + yol('M334 156L380 118 384 122 342 156z', '#7f3828') + yol('M400 122h11v22l-11-9z', '#8a5a48') + yol('M384 202v-28q9-10 18 0v28z', '#5e3d2c') + yol('M358 168h16v16h-16z', '#ffd27a', ' stroke="#5e3d2c" stroke-width="2.5"') + cizgi('M366 168v16M358 176h16', '#5e3d2c', 1.6) + daire(398, 189, 1.6, '#f0c56b');
  if (ad === 'kis') ev += yol('M330 157L380 114 430 157 418 156C410 148 404 150 396 142 388 142 384 132 380 132 374 134 370 142 362 144 354 152 344 150 330 157z', '#f6fafc') + yol('M398 119h15v5h-15z', '#f6fafc');
  if (ad === 'kis' || ad === 'sonbahar') ev += cizgi('M406 112c-6-8 6-12 1-20s6-12 2-20', '#e9eef0', 5, ' opacity=".5"');
  s += ev + agac(ad, 548, 206, 1.12);
  // posta kutusu
  s += yol('M468 172h5v40h-5z', '#6a4a38') + yol('M456 158q0-11 11-11h12q11 0 11 11v17h-34z', '#c2452f') + yol('M456 158q0-11 11-11t11 11v17h-22z', '#9c3322') + cizgi('M461 163h12', '#f6e6c6', 2.4) + yol('M484 160v-20h11v8h-8v12z', '#f0c05e');
  if (ad === 'kis') s += yol('M454 153q3-9 13-9h12q10 0 13 9-10-4-19-3t-19 3z', '#f6fafc');
  if (ad === 'ilkbahar') s += [[300, 204], [316, 210], [438, 214], [502, 214], [590, 210], [610, 204], [326, 200]].map(function (n, i) { return daire(n[0], n[1], 3.2, i % 2 ? '#fff4c7' : '#f4a3bb') + daire(n[0], n[1], 1.2, '#b9672a'); }).join('');
  if (ad === 'yaz') s += [[300, 206], [322, 212], [500, 215], [594, 210], [612, 205]].map(function (n) { return cizgi('M' + n[0] + ' ' + n[1] + 'l-4-9M' + n[0] + ' ' + n[1] + 'v-11M' + n[0] + ' ' + n[1] + 'l4-8', '#2f6c34', 2); }).join('');
  if (ad === 'sonbahar') s += [[300, 206], [512, 212], [530, 216], [566, 215], [586, 209], [604, 205], [440, 211], [322, 211]].map(function (n, i) { return '<ellipse cx="' + n[0] + '" cy="' + n[1] + '" rx="6" ry="2.6" fill="' + (i % 2 ? '#e2873a' : '#b5481f') + '"/>'; }).join('');
  return s;
}
function bulut(x, y, s, o) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" opacity="' + o + '">' + yol('M-60 0q-2-20 20-20 6-20 28-16 18-14 34 6 26-4 26 18 14 0 14 12z', '#fff') + '</g>'; }
function pencere(ad) {
  var m = MEVSIM[ad], s, i, p, x, y;
  s = '<svg viewBox="0 0 900 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="mky-gok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + m.gok[0] + '"/><stop offset=".6" stop-color="' + m.gok[1] + '"/><stop offset="1" stop-color="' + m.gok[2] + '"/></linearGradient></defs><rect width="900" height="360" fill="url(#mky-gok)"/>';
  for (i = 0; i < 26; i++) s += daire((i * 137) % 760 + 70, (i * 53) % 110 + 8, i % 3 ? 1.2 : 1.9, '#fff3d0', ' opacity="' + (ad === 'yaz' ? .25 : .7) + '"');
  s += ad === 'yaz' ? daire(626, 76, 58, '#ffe3a0', ' opacity=".25"') + daire(626, 76, 36, '#ffe3a0') : yol('M624 40.1A30 30 0 1 0 652.9 83.3A26 26 0 1 1 624 40.1z', '#fbf0cf');
  s += bulut(280, 92, .8, .16) + bulut(710, 190, .9, .2) + bulut(180, 214, 1, .2) + bulut(520, 60, .5, .14);
  s += kucukAda(ad, 262, 124, .42) + kucukAda(ad, 684, 142, .36) + kucukAda(ad, 196, 176, .3) + '<g class="mky-ada">' + ada(ad) + '</g>';
  // mevsimin havası: kar, taç yaprak, kuş ya da yaprak
  p = '';
  for (i = 0; i < 16; i++) { x = (i * 91) % 620 + 150; y = (i * 67) % 270 + 14;
    p += '<g class="mky-ucan" style="animation-delay:-' + (i * .83).toFixed(1) + 's;animation-duration:' + (9 + i % 5) + 's">' + (ad === 'kis' ? daire(x, y, 1.8 + i % 3, '#fff', ' opacity=".9"') : ad === 'ilkbahar' ? yol('M' + x + ' ' + y + 'q5-5 8 0-3 5-8 0z', '#fbd3dd') : ad === 'sonbahar' ? yol('M' + x + ' ' + y + 'q7-8 13 0-6 7-13 0z', i % 2 ? '#e88b36' : '#c95a26') : '') + '</g>'; }
  if (ad === 'yaz') p = '<g class="mky-kus">' + cizgi('M300 60q8-9 15 0q7-9 15 0M344 44q6-7 11 0q6-7 12 0M330 84q5-6 9 0q5-6 10 0', '#0f3850', 3) + '</g>';
  s += p;
  // perde, çerçeve, pervaz
  s += yol('M0 0h138C126 90 128 170 74 226 60 260 66 300 60 330H0z', '#7e3b46') + cizgi('M34 0C36 110 26 220 28 330M76 0C78 90 66 170 50 232M112 0C108 80 100 140 72 212', '#652c37', 5) + yol('M900 0H762C774 90 772 170 826 226 840 260 834 300 840 330H900z', '#7e3b46') + cizgi('M866 0C864 110 874 220 872 330M824 0C822 90 834 170 850 232M788 0C792 80 800 140 828 212', '#652c37', 5) + cizgi('M52 226q26 12 40-6M848 226q-26 12-40-6', '#e0b25a', 7);
  s += yol('M0 0h900v12H0z', '#6b4a36') + yol('M0 318h900v42H0z', '#8d6243') + yol('M0 314h900v10H0z', '#a97a55') + cizgi('M0 346h900', '#7a5236', 2);
  // mürekkep, tüy kalem, zarf destesi
  s += cizgi('M262 306C254 274 246 262 232 246', '#efe6d2', 3) + yol('M256 292C236 276 222 254 216 226 238 238 256 262 258 288z', '#f3ecdb') + cizgi('M254 284C242 262 232 250 222 236', '#c9bda2', 1.6) + yol('M242 304h42v24q0 8-8 8h-26q-8 0-8-8z', '#27436b') + yol('M242 304h10v24q0 6 4 8h-6q-8 0-8-8z', '#3a5a87') + yol('M250 294h26v10h-26z', '#1b3050') + yol('M247 291h32v6h-32z', '#e0b25a');
  s += '<g transform="translate(596 312)">' + yol('M-4 10h96v10h-96z', '#d8c39a') + yol('M0 0h92v11H0z', '#93c0c6') + yol('M-6 20h100v8H-6z', '#e2ab9d') + yol('M0 11h92v2H0zM-4 20h96v2h-96z', '#5f4330', ' opacity=".35"') + cizgi('M44 0v28', '#9c3322', 4) + yol('M44 0q-18-16-20-4t20 4q18-16 20-4t-20 4z', '#c2452f') + '</g>';
  return s + '</svg>';
}
var PUL = {
  fener: ['Deniz feneri', yol('M4 4h52v64H4z', '#24526b') + daire(44, 18, 7, '#fbe9b8') + yol('M30 18L4 10v18z', '#ffe08a', ' opacity=".55"') + yol('M24 26h14l5 32H19z', '#f6efdf') + yol('M23 34h16l1.3 8H21.700zM20.5 50h21l1.2 8h-23.400z', '#c2452f') + yol('M25 14h12v12H25z', '#ffd77a') + yol('M22 25h18v4H22zM24 14l7-8 7 8z', '#3a2a2a') + yol('M4 58q8-5 14 0t14 0 14 0 10 0v10H4z', '#4d93a3')],
  gemi: ['Kâğıt gemi', yol('M4 4h52v64H4z', '#f2c98f') + daire(16, 18, 7, '#e8763f') + yol('M4 46h52v22H4z', '#3b7f93') + yol('M30 22l14 24H16z', '#fff') + yol('M30 22v24H16z', '#dfe8ea') + yol('M9 42h42l-8 14H17z', '#fdfaf0') + yol('M9 42l21 14H17z', '#d5dfe1') + cizgi('M8 61q6-4 11 0t11 0 11 0 11 0', '#a8d3da', 2)],
  ada: ['Uçan ada', yol('M4 4h52v64H4z', '#1c3557') + daire(46, 15, 5, '#fbf0cf') + daire(14, 14, 1.2, '#fff') + daire(27, 10, 1, '#fff') + daire(12, 34, 1, '#fff') + yol('M10 42c5 8 11 7 14 14 3 4 5 5 7 9 2-6 8-7 11-13 4-3 6-5 8-10z', '#8a6a55') + yol('M10 42q20-9 40 0-20 8-40 0z', '#86b566') + yol('M29 40V24h3v16z', '#5b4034') + daire(30, 20, 9, '#e98aa4') + daire(24, 25, 6, '#f3b0c1') + daire(37, 25, 6, '#e98aa4')],
  kus: ['Serçe', yol('M4 4h52v64H4z', '#d9e4cf') + cizgi('M4 54Q30 46 56 52', '#6a4a38', 4) + yol('M46 47q7-8 8 0-3 5-8 0z', '#6f9f52') + yol('M12 44L24 34C24 22 34 18 40 22 47 24 47 38 40 44 34 50 26 50 22 46z', '#9a6a45') + yol('M28 46C26 38 32 34 41 34 44 42 36 49 28 46z', '#f1dfc2') + yol('M19 42C22 32 30 30 34 34 32 42 26 46 19 42z', '#6f472d') + daire(39, 27, 1.8, '#1c1a1a') + yol('M44 27l7 3-7 3z', '#3a2a2a')],
  cinar: ['Çınar yaprağı', yol('M4 4h52v64H4z', '#f4e7cc') + yol('M30 12l5 9 7-4-1 9 11 0-6 8 6 7-11 2 1 7-9-3-3 6-3-6-9 3 1-7-11-2 6-7-6-8 11 0-1-9 7 4z', '#cf6a2c') + cizgi('M30 18v46M30 42L18 32M30 42l12-10M30 48l-9-1M30 48l9-1', '#8a3c14', 2)],
  ay: ['Ay ve dağ', yol('M4 4h52v64H4z', '#3d3160') + daire(38, 20, 10, '#fbeec4') + daire(42, 17, 8.5, '#3d3160') + daire(14, 14, 1.2, '#fff') + daire(22, 24, 1, '#fff') + daire(12, 32, 1, '#fff') + yol('M4 56L20 34l12 14 9-10 15 18v12H4z', '#6f5e96') + yol('M20 34l7 8-5-1-4 3-4-2z', '#f4eefa') + yol('M4 60q14-8 26 0t26-2v10H4z', '#241d3d')]
};
function pul(k) { return yol('M0 0h60v72H0z', '#fffaf0', ' stroke="#fffaf0" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 6"') + PUL[k][1]; }
function pulSvg(k) { return '<svg viewBox="-4 -4 68 80" aria-hidden="true">' + pul(k) + '</svg>'; }
function damla(r) {
  var o = [1.04, .94, 1.07, .97, 1.08, .93, 1.02, .98, 1.09, .95], n = o.length, i, p = [], d;
  for (i = 0; i < n; i++) p.push([Math.cos(i / n * 6.2832) * r * o[i], Math.sin(i / n * 6.2832) * r * o[i]]);
  function orta(a, b) { return ((a[0] + b[0]) / 2).toFixed(1) + ' ' + ((a[1] + b[1]) / 2).toFixed(1); }
  d = 'M' + orta(p[n - 1], p[0]); for (i = 0; i < n; i++) d += 'Q' + p[i][0].toFixed(1) + ' ' + p[i][1].toFixed(1) + ' ' + orta(p[i], p[(i + 1) % n]); return d + 'z';
}
var DAMLA = damla(43);
function muhur(m, s) { var r = MUM[m]; return '<g class="mky-damla">' + yol(DAMLA, r[2], ' transform="translate(1 4)" opacity=".55"') + yol(DAMLA, r[1]) + '</g><g class="mky-iz">' + daire(0, 0, 30, r[2]) + daire(0, 1.5, 28.5, r[1]) + '<g class="mky-sekil" transform="scale(.95)" fill="#fbe9d2">' + SEKIL[s][1].replace(/class="c"/g, 'fill="none" stroke="#fbe9d2" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"') + '</g></g>'; }
function muhurSvg(m, s) { return '<svg viewBox="-48 -48 96 96" aria-hidden="true">' + muhur(m, s) + '</svg>'; }
function kapakYolu(yon) { return yon > 0 ? 'M6 3L226 168Q240 178 254 168L474 3z' : 'M6 3L226-150Q240-160 254-150L474 3z'; }
// Zarfın arka yüzü (kapalı): raf, baskı ve kapak küçükleri
function cep(z) { return yol('M4 6L236 166 4 298zM476 6L244 166 476 298z', z.koyu) + yol('M4 296L222 150Q240 140 258 150L476 296q0 4-6 4H10q-6 0-6-4z', z.acik) + cizgi('M8 294L222 151Q240 141 258 151L472 294', z.koyu, 2.5); }
function arka(m) { var z = ZARF[m.zarf]; return '<rect width="480" height="300" rx="9" fill="' + z.ana + '"/>' + cep(z) + yol(kapakYolu(1), z.koyu, ' transform="translate(0 5)" opacity=".6"') + yol(kapakYolu(1), z.ana) + cizgi('M8 4L226 168Q240 178 254 168L472 4', z.koyu, 2.5) + '<g transform="translate(240 160)">' + muhur(m.mum, m.sekil) + '</g>'; }
function mektupCizgi(x, y, w, h, koyu) { var s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3" fill="' + (koyu ? '#1f3358' : '#fdf6e4') + '"/>', i; for (i = 1; i < 7; i++) s += cizgi('M' + (x + 34) + ' ' + (y + i * 30 + 6) + 'h' + (w - 68 - (i === 1 ? w * .45 : i % 3 === 0 ? 60 : 0)), koyu ? '#9db4dc' : '#8fa5b5', 4); return s; }

var KAPAK = (function () {
  var m = MEVSIM.kis, s = '<svg viewBox="0 0 320 180"><defs><linearGradient id="mkyk-g" x1="0" y1="0" x2="1" y2=".3"><stop offset="0" stop-color="#16284a"/><stop offset=".55" stop-color="#3f6d85"/><stop offset="1" stop-color="#e9b98a"/></linearGradient></defs><rect width="320" height="180" fill="url(#mkyk-g)"/>', i;
  for (i = 0; i < 14; i++) s += daire((i * 47) % 170 + 8, (i * 29) % 70 + 8, i % 3 ? .9 : 1.4, '#fff3d0');
  s += daire(284, 34, 15, '#ffe3a0') + bulut(212, 84, .34, .25) + bulut(120, 40, .3, .2) + kucukAda('kis', 58, 74, .52) + kucukAda('ilkbahar', 262, 80, .56);
  s += cizgi('M84 52Q160-14 236 44', '#fff4d6', 2.2, ' stroke-dasharray="1 7"') + '<g transform="translate(150 12) rotate(-6)">' + yol('M0 0h26v17H0z', '#fdf6e4') + cizgi('M1 1l12 9 12-9', '#b99f6d', 1.6) + daire(13, 10, 2.8, '#c2452f') + '</g>';
  s += yol('M0 134h320v46H0z', '#8d6243') + yol('M0 131h320v7H0z', '#a97a55') + cizgi('M0 160h320', '#7a5236', 1.5);
  s += '<g transform="translate(88 92) rotate(-4) scale(.3)">' + yol('M8 14h480v296H8z', '#3c2517', ' opacity=".35"') + arka({ zarf: 'krem', mum: 'kiremit', sekil: 'yildiz' }) + '</g>';
  // koparmalı takvim
  s += '<g transform="translate(250 112) rotate(3)">' + yol('M3 4h46v54H3z', '#3c2517', ' opacity=".35"') + yol('M0 0h46v54H0z', '#fdf6e4') + yol('M0 0h46v14H0z', m.serit) + daire(12, 3, 2.4, '#f0c05e') + daire(34, 3, 2.4, '#f0c05e');
  for (i = 0; i < 12; i++) s += i === 9 ? daire(9.5 + (i % 4) * 9, 23 + (i / 4 | 0) * 11, 5, 'none', ' stroke="#c2452f" stroke-width="2"') + daire(9.5 + (i % 4) * 9, 23 + (i / 4 | 0) * 11, 2, '#c2452f') : daire(9.5 + (i % 4) * 9, 23 + (i / 4 | 0) * 11, 2, '#8fa0a8');
  s += '</g>' + cizgi('M44 158C36 130 26 116 14 104', '#efe6d2', 2) + yol('M38 144C22 130 12 112 8 92 26 102 40 122 42 142z', '#f3ecdb') + cizgi('M38 140C30 122 22 112 13 100', '#c9bda2', 1.2) + yol('M28 152h32v14q0 6-6 6H34q-6 0-6-6z', '#27436b') + yol('M34 145h20v7H34z', '#1b3050') + yol('M32 143h24v4H32z', '#e0b25a');
  return s + '</svg>';
})();
// Boş raf gözlerindeki eşyalar
var ESYA = {
  1: yol('M46 40h30v24q0 6-6 6H52q-6 0-6-6z', '#2b4a75') + yol('M52 32h18v8H52z', '#1b3050') + yol('M49 29h24v5H49z', '#e0b25a') + cizgi('M66 30C74 16 84 10 94 6', '#efe6d2', 2.5),
  3: yol('M44 28h32l4 38H40z', '#f2b75c') + yol('M52 36h16l3 24H49z', '#ffe6ac') + yol('M42 28l6-9h24l6 9zM37 65h46v5H37z', '#7a4a2a') + cizgi('M50 18q10-14 20 0', '#d8b98a', 2.5) + cizgi('M60 30v35', '#c98435', 2),
  4: yol('M22 70C18 46 40 36 62 38 88 38 102 52 98 70z', '#d98a4a') + cizgi('M54 40q4 8 0 14M66 39q4 8 1 15M78 42q4 7 1 13', '#b56a30', 3.5) + yol('M18 58C16 48 24 42 30 44L38 40 40 48C46 54 44 68 34 70 24 72 18 66 18 58z', '#e39a5b') + yol('M19 50L18 38l10 6z', '#d98a4a') + cizgi('M22 58q3 3 6 0M33 57q3 3 6 0M29 62l2 1', '#5a2f14', 1.8) + cizgi('M96 66C88 74 60 70 48 70', '#c9783a', 8),
  7: '<g transform="translate(60 52)">' + yol('M-38-4h76v14h-76z', '#efdcb0') + '<ellipse cx="38" cy="3" rx="4" ry="7" fill="#c9ae78"/>' + yol('M-30-18h66v14h-66z', '#e4cd9c') + '<ellipse cx="36" cy="-11" rx="4" ry="7" fill="#bfa36c"/>' + yol('M-6-18h8v28h-8z', '#c2452f') + yol('M-38 10h76v8h-76z', '#4c3020', ' opacity=".4"') + '</g>',
  10: yol('M26 58h66v12H26z', '#7e3b46') + yol('M32 46h58v12H32z', '#2f6b6b') + yol('M24 34h60v12H24z', '#c9973f') + cizgi('M32 58v12M38 46v12M30 34v12', '#fff2d0', 2.5)
};

/* Tarih */
function gunBasi(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function ayEkle(d, n) { var y = new Date(d.getFullYear(), d.getMonth() + n, 1), son = new Date(y.getFullYear(), y.getMonth() + 1, 0).getDate(); y.setDate(Math.min(d.getDate(), son)); return y; }
function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function oku(s) { var p = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); if (!p) return null; var d = new Date(+p[1], p[2] - 1, +p[3]); return d.getDate() === +p[3] ? d : null; }
function kala(s) { var d = oku(s), b = new Date(); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 864e5); }
function uzun(s, gunlu) { var d = oku(s); return d.getDate() + ' ' + AYLAR[d.getMonth()] + ' ' + d.getFullYear() + (gunlu ? ', ' + GUNLER[d.getDay()] : ''); }
function kisa(s) { var d = oku(s); return d.getDate() + ' ' + AYLAR[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear(); }
function mevsim(s) { var a = oku(s).getMonth(); return a === 11 || a < 2 ? 'kis' : a < 5 ? 'ilkbahar' : a < 8 ? 'yaz' : 'sonbahar'; }
var SURE = { ay1: ['Bir ay sonra', 1], ay3: ['Üç ay sonra', 3], ay6: ['Altı ay sonra', 6], yil1: ['Bir yıl sonra', 12] };

DO.atolye.ekle({
  id: 'mektup-yaz', ad: 'Gelecekteki Ben', oda: 'uret', ikon: 'hourglass', sure: '5 dk', sira: 10, kapak: KAPAK,
  ozet: 'Kendine bir mektup yaz, mühürle. Seçtiğin güne kadar rafta beklesin.',
  kur: function (kok, a) {
    var el = a.el, EN_COK = 12, cercevede = document.documentElement.classList.contains('cercevede'), BOS = { sec: 'ay1', ozel: '', hitap: HITAP[0], metin: '', imza: '', duygular: [], kagit: 'cizgili', zarf: 'kraft', pul: 'ada', mum: 'kiremit', sekil: 'yildiz' };
    var D = a.yukle(null) || {}, mektuplar = (Array.isArray(D.mektuplar) ? D.mektuplar : []).filter(function (m) { return m && oku(m.ac) && oku(m.yazildi) && ZARF[m.zarf] && MUM[m.mum] && SEKIL[m.sekil]; });
    var T = Object.assign({}, BOS, D.taslak || {}), yer = el('div', { class: 'mky-yer' }), kayitVar = true, ilk = true, calisiyor = false, bekle = 0; if (!ZARF[T.zarf] || !PUL[T.pul] || !MUM[T.mum] || !SEKIL[T.sekil] || !KAGIT[T.kagit]) T = Object.assign({}, BOS);
    if (T.sec === 'ozel' && !(oku(T.ozel) && kala(T.ozel) > 0)) T.sec = 'ay1';
    kok.append(yer);

    function sakla() { kayitVar = a.kaydet({ mektuplar: mektuplar, taslak: T }); return kayitVar; }
    function acilis() { return T.sec === 'ozel' ? T.ozel : iso(ayEkle(gunBasi(new Date()), SURE[T.sec][1])); }
    function dug(tur, ikon, yazi, f, oz) { return el('button', Object.assign({ type: 'button', class: 'dugme' + (tur ? ' ' + tur : ''), onclick: f }, oz || {}), [ikon ? a.ikon(ikon) : null, yazi]); }
    function svgKap(sinif, html, ad) { return el('span', { class: sinif, html: html, 'aria-hidden': ad ? null : 'true', role: ad ? 'img' : null, 'aria-label': ad || null }); }
    function goster(ic) {
      var b = kok.querySelector('.at-bitis'); if (b) b.remove(); yer.replaceChildren.apply(yer, ic.filter(Boolean));
      if (!ilk) { var h = yer.querySelector('h3'); if (kok.parentElement) kok.parentElement.scrollTop = 0; if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } ilk = false;
    }
    function adimlar(n) { return el('ol', { class: 'mky-adim', 'aria-label': 'Adımlar' }, ['Gün', 'Mektup', 'Zarf'].map(function (s, i) { return el('li', { 'aria-current': i === n ? 'step' : null, class: i < n ? 'gecti' : null }, [i < n ? a.ikon('check') : el('span', { 'aria-hidden': 'true' }, String(i + 1)), s]); })); }
    // Küçük resimli seçenek takımı
    function takim(baslik, ad, secenek, deger, ciz, f, sinif) {
      return el('fieldset', { class: 'mky-takim ' + (sinif || '') }, [el('legend', {}, baslik), el('div', {}, Object.keys(secenek).map(function (k) {
        var s = secenek[k], isim = typeof s === 'string' ? s : s.ad || s[0];
        return el('label', {}, [el('input', { type: 'radio', name: 'mky-' + ad, value: k, checked: k === deger, onchange: function () { f(k); } }), ciz ? svgKap('mky-ornek mky-o-' + k, ciz(k)) : null, el('span', {}, isim)]);
      }))]);
    }

    // Duygu seçici: dizi yerinde değişir, en çok üç
    function duyguSec(dizi, ad, f) {
      return el('div', { class: 'mky-duygular', role: 'group', 'aria-label': ad }, DO.duygular.map(function (d) {
        var b = el('button', { type: 'button', 'data-kume': d.kume, 'aria-pressed': String(dizi.indexOf(d.ad) > -1), onclick: function () {
          var i = dizi.indexOf(d.ad); if (i > -1) dizi.splice(i, 1); else if (dizi.length >= 3) { a.bildir('En çok üç duygu seçebilirsin. Birini bırakıp yenisini alabilirsin.'); return; } else dizi.push(d.ad);
          b.setAttribute('aria-pressed', String(i < 0)); f();
        } }, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), d.ad]); return b;
      }));
    }
    function veIle(dizi) { return dizi.length < 2 ? dizi.join('') : dizi.slice(0, -1).join(', ') + ' ve ' + dizi[dizi.length - 1]; }

    /* 1. Gün */
    function gunEkrani() {
      var resim = el('div', { class: 'mky-pencere' }), soz = el('p', { class: 'mky-soz', role: 'status' }), son = '', alan;
      var enAz = new Date(), enCok = ayEkle(gunBasi(enAz), 120); enAz.setDate(enAz.getDate() + 1);
      function yaprak(d) { var m = MEVSIM[mevsim(iso(d))]; return [el('span', { class: 'mky-serit', style: 'background:' + m.serit }, AYLAR[d.getMonth()]), el('span', { class: 'mky-gun' }, String(d.getDate())), el('span', { class: 'mky-yil' }, String(d.getFullYear()))]; }
      function yenile() {
        var s = acilis(), d = s && oku(s), k = d ? kala(s) : 0, tamam = d && k > 0 && d <= enCok; ileri.disabled = !tamam; alan.hidden = T.sec !== 'ozel';
        if (!tamam) { soz.textContent = 'Yarından başlayarak on yıl içinde bir gün seçebilirsin.'; return; }
        var m = mevsim(s); if (m !== son) { son = m; resim.innerHTML = pencere(m); }
        soz.replaceChildren(el('strong', {}, uzun(s, true)), ' Mektubun ' + k + ' gün bekleyecek. O gün pencerende mevsim ' + MEVSIM[m].ad + ' olacak.');
        if (T.sec === 'ozel') ozelYaprak.replaceChildren.apply(ozelYaprak, yaprak(d));
      }
      var ozelYaprak = el('span', { class: 'mky-yaprak', 'aria-hidden': 'true' }, [el('span', { class: 'mky-serit mky-bos' }, 'Takvim'), el('span', { class: 'mky-gun' }, a.ikon('calendar-days')), el('span', { class: 'mky-yil' }, 'gün seç')]);
      function kart(k, ad, ic) { return el('label', {}, [el('input', { type: 'radio', name: 'mky-gun', value: k, checked: T.sec === k, onchange: function () { T.sec = k; if (k === 'ozel' && !T.ozel) T.ozel = iso(ayEkle(gunBasi(new Date()), 2)); if (k === 'ozel') tarih.value = T.ozel; sakla(); yenile(); } }), ic, el('span', { class: 'mky-ad' }, ad)]); }
      var tarih = el('input', { type: 'date', class: 'alan', id: 'mky-tarih', min: iso(enAz), max: iso(enCok), value: T.ozel || null, onchange: function () { T.ozel = tarih.value; if (T.ozel) sakla(); yenile(); } });
      alan = el('div', { class: 'mky-tarih', hidden: true }, [el('label', { for: 'mky-tarih' }, 'Açılış günü'), tarih, el('p', { class: 'kucuk soluk' }, 'Bir doğum günü, karne günü ya da senin için anlamlı başka bir gün olabilir.')]);
      var ileri = dug('', 'pen-line', 'Mektuba geç', function () { yaziEkrani(); });
      var bekleyen = mektuplar.length ? dug('sade', 'archive', 'Mektup rafı (' + mektuplar.length + ')', function () { rafEkrani(); }) : null;
      goster([el('p', { class: 'giris' }, 'Bugünkü sen, ilerideki sana bir mektup yazacak. Önce hangi gün açılacağını seç; pencere o günün mevsimine dönsün.'), adimlar(0), el('h3', { class: 'gizli-metin' }, 'Mektup hangi gün açılsın?'), resim, soz,
        el('fieldset', { class: 'mky-gunler' }, [el('legend', {}, 'Mektup hangi gün açılsın?'), el('div', {}, Object.keys(SURE).map(function (k) { return kart(k, SURE[k][0], el('span', { class: 'mky-yaprak', 'aria-hidden': 'true' }, yaprak(ayEkle(gunBasi(new Date()), SURE[k][1])))); }).concat(kart('ozel', 'Kendi günüm', ozelYaprak)))]), alan,
        el('div', { class: 'at-dugmeler' }, [ileri, bekleyen])]);
      yenile();
    }

    /* 2. Mektup */
    function yaziEkrani() {
      var konu = 'bugun', sira = {};
      var hitap = el('input', { type: 'text', class: 'mky-hitap', maxlength: '60', 'aria-label': 'Hitap', oninput: function () { T.hitap = hitap.value; gec(); } }); hitap.value = T.hitap;
      var metin = el('textarea', { class: 'mky-metin', maxlength: '4000', rows: '9', 'aria-label': 'Mektubun', placeholder: 'Buradan başla. Kısa da olur, uzun da.', oninput: function () { T.metin = metin.value; boy(); sayacYaz(); gec(); } }); metin.value = T.metin;
      var imza = el('input', { type: 'text', class: 'mky-imza', maxlength: '30', placeholder: 'İmzan', 'aria-label': 'İmza', oninput: function () { T.imza = imza.value; gec(); } }); imza.value = T.imza;
      var kagit = el('figure', { class: 'mky-kagit', 'data-kagit': T.kagit }, [el('p', { class: 'mky-tarihsatiri' }, uzun(iso(new Date()))), hitap, metin, imza]);
      var sayac = el('p', { class: 'mky-sayac kucuk soluk' });
      function sayacYaz() { var v = metin.value.trim(), n = v ? v.split(/\s+/).length : 0, kalan = 4000 - metin.value.length; sayac.textContent = !n ? 'Kâğıt boş. Tek bir cümle bile yeter.' : kalan < 300 ? 'Kâğıdın sonuna yaklaşıyorsun: ' + kalan + ' harflik yer kaldı.' : n + ' sözcük yazdın.' + (n < 15 ? ' İstersen bir ayrıntı daha ekle: ne gördün, ne duydun, ne hissettin?' : n < 60 ? ' Güzel gidiyor. Gelecekteki sen bu ayrıntıları sevecek.' : ' Mektubun dolu dolu oldu. Hazır olunca zarfa koyabilirsin.'); }
      function boy() { metin.style.height = 'auto'; metin.style.height = Math.max(288, Math.ceil(metin.scrollHeight / 32) * 32) + 'px'; }
      function gec() { clearTimeout(bekle); bekle = setTimeout(sakla, 400); }
      // başlatıcı kartı
      var cumle = el('p', { class: 'mky-cumle' }), ipucu = el('p', { class: 'mky-ipucu' }), oneri = el('div', { class: 'mky-oneri', role: 'status' }, [cumle, ipucu]);
      function kartCiz() { if (sira[konu] == null) sira[konu] = Math.floor(Math.random() * KONU[konu][1].length); var k = KONU[konu][1][sira[konu]]; cumle.textContent = k[0].replace(/:$/, '') + '…'; ipucu.textContent = k[1]; }
      function ekle() {
        var c = KONU[konu][1][sira[konu]][0], v = metin.value.replace(/\s+$/, ''); metin.value = (v ? v + '\n\n' : '') + c + ' '; T.metin = metin.value; boy(); sayacYaz(); sakla(); metin.focus({ preventScroll: true }); metin.setSelectionRange(metin.value.length, metin.value.length);
        metin.scrollIntoView({ block: 'end', behavior: a.sakin ? 'auto' : 'smooth' }); a.bildir('Cümlenin başı mektuba eklendi. Devamı sende.');
      }
      var yardim = el('section', { class: 'mky-yardim', 'aria-label': 'Cümle başları' }, [takim('Kalem takılırsa', 'konu', KONU, konu, null, function (k) { konu = k; kartCiz(); }, 'mky-konu'), oneri,
        el('div', { class: 'at-dugmeler' }, [dug('ikincil', 'plus', 'Mektuba ekle', ekle), dug('sade', 'shuffle', 'Başka bir cümle', function () { sira[konu] = (sira[konu] + 1) % KONU[konu][1].length; kartCiz(); })])]);
      kartCiz();
      var hitapD = dug('sade', 'message-circle', 'Başka bir hitap', function () { var i = HITAP.indexOf(hitap.value); hitap.value = T.hitap = HITAP[(i + 1) % HITAP.length]; sakla(); a.bildir('Hitap: ' + T.hitap); });
      // duygular
      var sayi = el('span', { class: 'kucuk soluk', role: 'status' });
      function sayYaz() { sayi.textContent = T.duygular.length ? 'Zarfa giren: ' + T.duygular.join(', ') : 'En çok üç tane. Boş da kalabilir.'; }
      T.duygular = T.duygular.filter(function (d) { return DO.duygu(d); }).slice(0, 3); sayYaz();
      var duygular = duyguSec(T.duygular, 'Mektubu yazarken yanındaki duygular', function () { sakla(); sayYaz(); });
      var ornek = el('details', { class: 'mky-katlan' }, [el('summary', {}, 'Örnek mektuplar oku')].concat(ORNEK.map(function (o) { return el('div', { class: 'mky-ornekmektup' }, [el('h4', {}, o[0]), el('p', {}, o[1] + '\n\n' + o[2] + '\n\n' + o[3])]); })));
      goster([adimlar(1), el('h3', {}, 'Mektubunu yaz'), el('p', { class: 'mky-alt' }, 'Bu mektup ' + uzun(acilis()) + ' günü açılacak. Yazdıkça taslağın bu cihazda saklanır.'),
        el('div', { class: 'mky-masa' }, [el('div', { class: 'mky-sol' }, [kagit, sayac]), yardim]),
        el('div', { class: 'mky-ayar' }, [takim('Kâğıt', 'kagit', KAGIT, T.kagit, function () { return ''; }, function (k) { T.kagit = k; kagit.dataset.kagit = k; sakla(); }), hitapD]),
        el('section', { class: 'mky-bolme' }, [el('h4', {}, 'Bu mektubu yazarken yanında hangi duygular vardı?'), sayi, duygular]), ornek,
        el('div', { class: 'at-dugmeler' }, [dug('', 'mail', 'Zarfa koy', function () { if (!metin.value.trim()) { a.bildir('Kâğıt henüz boş. Tek bir cümle bile yeter.'); metin.focus(); return; } sakla(); zarfEkrani(); }), dug('sade', 'arrow-left', 'Günü değiştir', function () { sakla(); gunEkrani(); }),
          dug('sade', 'eraser', 'Taslağı temizle', function (e) { var b = e.currentTarget; if (!b.dataset.emin) { b.dataset.emin = '1'; b.lastChild.textContent = 'Emin misin? Yazdıkların silinecek'; return; } clearTimeout(bekle); T = Object.assign({}, BOS, { sec: T.sec, ozel: T.ozel, duygular: [] }); sakla(); yaziEkrani(); a.bildir('Taslak temizlendi.'); })])]);
      a.guvenli(metin); a.guvenli(hitap); a.guvenli(imza); boy(); sayacYaz();
    }

    /* 3. Zarf ve mühür */
    function zarfEkrani() {
      var on, arkaYuz, cevir, gun = acilis();
      function onCiz() {
        var z = ZARF[T.zarf], kim = T.imza.trim() || 'bugünkü ben';
        on.innerHTML = '<svg viewBox="0 -165 480 480" role="img" aria-label="Zarfın ön yüzü. Kime: gelecekteki ben. Açılış günü: ' + uzun(gun) + '">' + yol('M6 3L226-150Q240-160 254-150L474 3z', z.koyu) + mektupCizgi(42, -112, 396, 250, T.kagit === 'gece') + '<rect width="480" height="300" rx="9" fill="' + z.ana + '"/><rect x="7" y="7" width="466" height="286" rx="5" fill="none" stroke="' + z.koyu + '" stroke-width="2"/><g transform="translate(392 22)">' + pul(T.pul) + '</g>' + cizgi('M300 44q9-7 18 0t18 0 18 0 18 0M300 56q9-7 18 0t18 0 18 0 18 0M300 68q9-7 18 0t18 0 18 0 18 0', z.yazi, 2.2, ' opacity=".55"') +
          '<g class="mky-adres" fill="' + z.yazi + '"><text x="28" y="44" font-size="19"></text><text x="70" y="166" font-size="31" font-weight="650">Gelecekteki ben</text><text x="70" y="212" font-size="23">Açılış günü:</text><text x="70" y="244" font-size="25" font-weight="650">' + uzun(gun) + '</text></g>' + cizgi('M70 178h300M70 256h300', z.yazi, 1.5, ' opacity=".5"') + '</svg>';
        on.querySelector('text').textContent = 'Kimden: ' + (kim.length > 22 ? kim.slice(0, 21) + '…' : kim);
      }
      function arkaCiz() {
        var z = ZARF[T.zarf];
        arkaYuz.innerHTML = '<svg viewBox="0 -165 480 480" role="img" aria-label="Zarfın arka yüzü. ' + MUM[T.mum][0] + ' mum, ' + SEKIL[T.sekil][0].toLocaleLowerCase('tr') + ' damga"><rect width="480" height="300" rx="9" fill="' + z.koyu + '"/><g class="mky-acikkapak">' + yol(kapakYolu(-1), z.ic) + yol(kapakYolu(-1), 'none', ' stroke="' + z.acik + '" stroke-width="7" stroke-linejoin="round"') + '</g><g class="mky-mektup">' + mektupCizgi(42, -112, 396, 250, T.kagit === 'gece') + '</g>' + cep(z) + '<g class="mky-kapalikapak">' + yol(kapakYolu(1), z.koyu, ' transform="translate(0 5)" opacity=".6"') + yol(kapakYolu(1), z.ana) + cizgi('M8 4L226 168Q240 178 254 168L472 4', z.koyu, 2.5) + '</g><g transform="translate(240 160)"><g class="mky-muhur">' + muhur(T.mum, T.sekil) + '</g><g class="mky-damga">' + yol('M-30-14h60v12h-60z', '#d9a94e') + yol('M-24-24h48v11h-48z', '#b98632') + yol('M-13-24C-10-50-24-62-22-84-20-106 20-106 22-84 24-62 10-50 13-24z', '#7a4326') + yol('M-13-24C-10-50-24-62-22-84-20-98-10-101-4-101-16-80 0-50-4-24z', '#97583a') + '</g></g></svg>';
      }
      function yuz(arkami) { cevir.classList.toggle('arka', arkami); on.setAttribute('aria-hidden', String(arkami)); arkaYuz.setAttribute('aria-hidden', String(!arkami)); }
      function sec(ad, arkami) { return function (k) { T[ad] = k; sakla(); onCiz(); arkaCiz(); if (arkami != null) yuz(arkami); }; }
      on = el('div', { class: 'mky-yuz' }); arkaYuz = el('div', { class: 'mky-yuz mky-arka' }); cevir = el('div', { class: 'mky-cevir' }, [on, arkaYuz]);
      function muhurle() {
        if (calisiyor) return; if (mektuplar.length >= EN_COK) { a.bildir('Rafta yer kalmadı. Önce okuduğun bir mektubu raftan kaldırabilirsin.'); return; }
        calisiyor = true; yuz(true); Array.prototype.forEach.call(yer.querySelectorAll('button,input'), function (b) { b.disabled = true; });
        var m = { id: Date.now().toString(36), yazildi: iso(new Date()), ac: gun, hitap: T.hitap, metin: T.metin.trim(), imza: T.imza.trim(), duygular: T.duygular.slice(), kagit: T.kagit, zarf: T.zarf, pul: T.pul, mum: T.mum, sekil: T.sekil };
        mektuplar.push(m); T = Object.assign({}, BOS, { duygular: [], imza: m.imza }); sakla(); durum.textContent = 'Mektup zarfa giriyor, mühür basılıyor.';
        a.sonra(function () { cevir.classList.add('kapaniyor'); }, a.sakin ? 0 : 500);
        if (!a.sakin) { a.nota(150, .25, { tur: 'triangle', guc: .1, gecik: 1.5 }); a.nota(98, .5, { tur: 'triangle', guc: .16, gecik: 2.9 }); a.nota(523, 1.4, { guc: .05, gecik: 3.2 }); a.nota(659, 1.6, { guc: .05, gecik: 3.4 }); }
        a.sonra(function () { calisiyor = false; rafEkrani(m.id, true); }, a.sakin ? 1200 : 4300);
      }
      var durum = el('p', { class: 'gizli-metin', role: 'status' });
      goster([adimlar(2), el('h3', {}, 'Zarfla ve mühürle'), el('p', { class: 'mky-alt' }, 'Zarfını, pulunu ve mumunu seç. Hazır olunca mührü bas.'), el('div', { class: 'mky-tezgah' }, [cevir, dug('ikincil mky-dondur', 'rotate-cw', 'Zarfı çevir', function () { yuz(!cevir.classList.contains('arka')); })]), durum,
        el('div', { class: 'at-dugmeler mky-orta' }, [dug('', 'stamp', 'Mührü bas', muhurle), dug('sade', 'arrow-left', 'Mektuba dön', function () { yaziEkrani(); })]),
        el('div', { class: 'mky-secimler' }, [
          takim('Zarf', 'zarf', ZARF, T.zarf, function (k) { return '<svg viewBox="0 0 480 300">' + arka({ zarf: k, mum: T.mum, sekil: T.sekil }).replace(/<g transform="translate\(240 160\)">.*$/, '') + '</svg>'; }, sec('zarf')),
          takim('Pul', 'pul', PUL, T.pul, pulSvg, sec('pul', false), 'mky-pullar'),
          takim('Mum rengi', 'mum', MUM, T.mum, function (k) { return '<svg viewBox="-48 -48 96 96">' + yol(DAMLA, MUM[k][1]) + '</svg>'; }, sec('mum', true)),
          takim('Damga', 'sekil', SEKIL, T.sekil, function (k) { return muhurSvg('lacivert', k); }, sec('sekil', true))]),
        el('div', { class: 'not mky-not' }, [a.ikon('lock'), el('p', {}, 'Mektubun yalnızca bu cihazdaki bu tarayıcıda durur, kimseye gönderilmez. Tarayıcı verileri temizlenirse silinir. Bu cihazı başkaları da kullanıyorsa mektubunu görebilirler.' + (cercevede ? '' : ' Kalıcı olsun istersen kâğıda da yazdırıp saklayabilirsin.')), cercevede ? null : dug('ikincil', 'printer', 'Mektubu yazdır', function () { yazdir(Object.assign({ ac: gun, yazildi: iso(new Date()) }, T)); })])]);
      onCiz(); arkaCiz(); yuz(false);
    }

    /* Kâğıt (okuma ve baskı) */
    function kagitDugumu(m) { return el('figure', { class: 'mky-kagit mky-okunan', 'data-kagit': KAGIT[m.kagit] ? m.kagit : 'cizgili' }, [el('p', { class: 'mky-tarihsatiri' }, uzun(m.yazildi)), el('p', { class: 'mky-govde' }, (m.hitap ? m.hitap + '\n\n' : '') + m.metin), m.imza ? el('p', { class: 'mky-imza' }, m.imza) : null]); }
    function yazdir(m) { a.yazdir(el('div', { class: 'at-mektup-yaz mky-baski' }, [kagitDugumu(m), m.cevap ? el('div', { class: 'mky-cevapli' }, [el('h4', {}, 'Cevabım, ' + uzun(m.cevapGun)), el('p', {}, m.cevap)]) : el('div', { class: 'mky-kupon' }, [el('p', {}, 'Buradan kes, zarfın üstüne yapıştır.'), el('strong', {}, 'Bu mektubu ' + uzun(m.ac) + ' gününden önce açma.')])])); }

    /* Raf */
    function durumYaz(m) { var k = kala(m.ac); return m.acildi ? 'Açıldı' : k <= 0 ? 'Vakti geldi' : k + ' gün var'; }
    function rafEkrani(seciliId, yeni) {
      var kutu = el('section', { class: 'mky-kunye', 'aria-live': 'polite' }), secili = seciliId || null, say = mektuplar.length > 5 ? 12 : 6, hazir = mektuplar.filter(function (m) { return !m.acildi && kala(m.ac) <= 0; });
      mektuplar.sort(function (x, y) { return x.ac < y.ac ? -1 : x.ac > y.ac ? 1 : 0; }); if (!secili && mektuplar.length) secili = (hazir[0] || mektuplar[0]).id;
      var gozler = el('ul', { class: 'mky-gozler' }); for (var i = 0; i < say; i++) (function (m, i) {
        if (!m) { gozler.append(el('li', { class: 'mky-bosgoz', 'aria-hidden': 'true', html: ESYA[i] ? '<svg viewBox="0 0 120 75">' + ESYA[i] + '</svg>' : '' })); return; }
        var k = kala(m.ac) <= 0 && !m.acildi;
        gozler.append(el('li', {}, el('button', { type: 'button', class: (k ? 'hazir' : '') + (m.acildi ? ' acilmis' : '') + (yeni && m.id === seciliId ? ' yeni' : ''), 'data-id': m.id, 'aria-pressed': 'false', onclick: function () { secili = m.id; kunye(true); } }, [svgKap('mky-kucuk', '<svg viewBox="0 0 480 300">' + arka(m) + '</svg>'), el('span', { class: 'mky-plaka' }, [el('strong', {}, kisa(m.ac)), el('span', {}, [m.acildi ? a.ikon('mail-open') : k ? a.ikon('bell') : a.ikon('hourglass'), durumYaz(m)])])])));
      })(mektuplar[i], i);
      function kunye(dokundu) {
        var m = mektuplar.find(function (x) { return x.id === secili; }); Array.prototype.forEach.call(gozler.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.id === secili)); }); if (!m) { kutu.replaceChildren(el('p', {}, 'Raf şimdilik boş. İlk mektubun buraya yerleşecek.')); return; }
        var k = kala(m.ac), hak = m.acildi || k <= 0, islem = el('div', { class: 'at-dugmeler' });
        function esas() {
          islem.replaceChildren(hak ? dug(hazir.length ? '' : 'ikincil', 'mail-open', m.acildi ? 'Yeniden oku' : 'Mektubu aç', function () { okuEkrani(m); }) : dug('sade', 'lock-open', 'Erken açmak istiyorum', function () { sor('Zarf hâlâ kapalı. Şimdi açarsan bekleme biter, yazdıkların yine sende kalır.', 'Yine de aç', 'mail-open', function () { okuEkrani(m); }, 'Beklesin'); }),
            dug('sade', 'trash-2', 'Raftan kaldır', function () { sor('Bu mektup silinsin mi? Sonradan geri getirilemez.', 'Evet, sil', 'trash-2', function () { mektuplar = mektuplar.filter(function (x) { return x !== m; }); sakla(); a.bildir('Mektup raftan kaldırıldı.'); rafEkrani(); }, 'Vazgeç'); }));
        }
        function sor(s, evet, ikon, f, hayir) { var h = dug('ikincil', '', hayir, function () { esas(); islem.querySelector('button').focus(); }); islem.replaceChildren(el('p', { class: 'mky-sor' }, s), dug('ikincil', ikon, evet, f), h); h.focus(); }
        kutu.replaceChildren(svgKap('mky-kunyepul', PUL[m.pul] ? pulSvg(m.pul) : ''), el('div', {}, [el('h4', {}, 'Açılış günü: ' + uzun(m.ac, true)), el('p', { class: 'soluk' }, uzun(m.yazildi) + ' günü yazdın. ' + (m.acildi ? 'Bu mektubu açtın' + (m.cevap ? ' ve arkasına cevap yazdın.' : '.') + ((m.bugun || []).length ? ' Açtığın gün yanında: ' + veIle(m.bugun) + '.' : '') : k > 0 ? 'Açılmasına ' + k + ' gün var.' : 'Bekleme bitti, açabilirsin.')), (m.duygular || []).length ? el('p', { class: 'mky-cipler' }, m.duygular.filter(function (d) { return DO.duygu(d); }).map(a.duygu)) : null, islem])); esas();
        if (dokundu) kutu.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' });
      }
      var tac = svgKap('mky-tac', '<svg viewBox="0 0 900 92" preserveAspectRatio="xMidYMax slice">' + yol('M0 92V66H270C330 66 360 10 450 10S570 66 630 66H900V92z', '#7a4f33') + yol('M0 66H270C330 66 360 10 450 10S570 66 630 66H900V74H632C566 74 536 20 450 20S334 74 268 74H0z', '#9a6a47') + daire(450, 58, 26, '#e0b25a') + daire(450, 58, 21, '#fdf6e4') + cizgi('M450 41v4M450 71v4M433 58h4M463 58h4', '#5e3d2c', 2.5) + cizgi('M450 58V46M450 58l9 6', '#5e3d2c', 3) + yol('M340 66v-6h30v6z', '#5e3d2c') + yol('M346 60V40h18v20z', '#f6efdf') + yol('M355 38c-7-7-1-12 0-18 2 6 8 11 0 18z', '#ffc15a') + '</svg>');
      goster([el('h3', {}, 'Mektup rafı'), el('p', { class: 'mky-alt' }, hazir.length ? (hazir.length === 1 ? 'Bir mektubun vakti geldi. Hazır olduğunda açabilirsin.' : hazir.length + ' mektubun vakti geldi. İstediğinden başlayabilirsin.') : mektuplar.length ? 'Mektupların günlerini bekliyor. Bu sayfa sana haber gönderemez; açılış gününü ajandana ya da takvimine not et.' : 'Raf şimdilik boş.'),
        el('div', { class: 'mky-raf' }, [tac, gozler]), kutu, kayitVar ? null : el('p', { class: 'not uyari' }, 'Tarayıcının kayıt izni kapalı görünüyor. Bu mektup sayfa kapanınca kaybolabilir; metnini bir kâğıda geçirmen iyi olur.'),
        el('div', { class: 'at-dugmeler' }, [mektuplar.length >= EN_COK ? el('p', { class: 'soluk' }, 'Raf doldu. Yeni mektup için okuduklarından birini kaldırabilirsin.') : dug(hazir.length ? 'ikincil' : '', 'pen-line', T.metin.trim() ? 'Taslağıma devam et' : 'Yeni mektup yaz', function () { if (T.metin.trim()) yaziEkrani(); else gunEkrani(); })])]);
      kunye();
      if (yeni) { var m = mektuplar.find(function (x) { return x.id === seciliId; }); a.bitir({ baslik: 'Mühür tuttu', metin: 'Mektubun rafta. ' + uzun(m.ac, true) + ' günü bu etkinliği yeniden açtığında seni bekliyor olacak. O güne kadar ne yazdığını unutman da olur, hatırlaman da.', duygular: m.duygular.length ? m.duygular : ['Umut'], not: 'Gelecekteki kendime bir mektup yazdım. Açılış günü: ' + uzun(m.ac) + '.' }); }
    }

    /* Mektubu açma ve cevap */
    function okuEkrani(m) {
      var gecen = -kala(m.yazildi), erken = kala(m.ac) > 0, s = Math.floor(Math.random() * CEVAP.length); if (!m.acildi) { m.acildi = iso(new Date()); sakla(); }
      var soru = el('p', { class: 'mky-soru', role: 'status' }, CEVAP[s]), cevap = el('textarea', { class: 'alan', maxlength: '1500', rows: '4', 'aria-label': 'Mektubu yazan hâline cevabın' }); cevap.value = m.cevap || '';
      var eski = (m.duygular || []).filter(function (d) { return DO.duygu(d); }), bugun = (m.bugun || []).filter(function (d) { return DO.duygu(d); }).slice(0, 3), bugunYazi = el('span', { class: 'kucuk soluk', role: 'status' });
      function bugunYaz() { bugunYazi.textContent = bugun.length ? 'Bugün yanında: ' + veIle(bugun) + '.' : 'En çok üç tane. Boş da kalabilir.'; m.bugun = bugun; }
      var bugunSec = el('section', { class: 'mky-bolme' }, [el('h4', {}, 'Bugün yanında hangi duygular var?'), eski.length ? el('p', { class: 'mky-cipler' }, [el('span', {}, 'O gün yanında olanlar:')].concat(eski.map(a.duygu))) : null, bugunYazi, duyguSec(bugun, 'Bugün yanındaki duygular', function () { bugunYaz(); sakla(); })]); bugunYaz();
      var kap = el('div', { class: 'mky-cevap' }, [el('h4', {}, 'Arkasına bir cevap yaz'), soru, el('p', { class: 'mky-alanp' }, cevap), el('div', { class: 'at-dugmeler' }, [dug('', 'check', 'Sakla ve bitir', function () {
        var v = cevap.value.trim(); if (!v && !bugun.length) { a.bildir('Önce bir iki sözcük yaz ya da bugünkü duygunu seç.'); cevap.focus(); return; } if (v) { m.cevap = v; m.cevapGun = iso(new Date()); } var ok = sakla(), ayni = eski.filter(function (d) { return bugun.indexOf(d) > -1; });
        var fark = !bugun.length || !eski.length ? '' : ayni.length === eski.length && eski.length === bugun.length ? 'O gün de bugün de yanında ' + veIle(bugun) + ' var. Bazı duygular uzun süre eşlik eder. ' : 'O gün yanında ' + veIle(eski) + ' vardı, bugün ' + veIle(bugun) + ' var. Duygular da günler gibi değişir. ';
        a.bitir({ baslik: 'İki gün yan yana', metin: (!ok ? 'Tarayıcı bunu kaydedemedi; bir kâğıda geçirebilirsin. ' : v ? 'Cevabın mektubun arkasına eklendi. ' : 'Bugünkü duyguların mektubun yanına eklendi. ') + fark + 'Mektubu yazan da sendin, okuyan da. İkisinin aynı düşünmesi gerekmiyor.', duygular: bugun.length ? bugun.slice() : eski.length ? eski : ['Merak'], not: v ? 'Geçmişteki bana cevabım: ' + v : 'Eski mektubumu okudum. ' + fark.trim() });
      }), dug('sade', 'shuffle', 'Başka bir soru', function () { s = (s + 1) % CEVAP.length; soru.textContent = CEVAP[s]; })])]);
      goster([el('h3', {}, 'Geçmişten sana'), el('p', { class: 'mky-alt' }, (gecen > 0 ? 'Bu mektubu ' + gecen + ' gün önce yazdın.' : 'Bu mektubu bugün yazdın.') + (erken ? ' Gününden önce açtın; olabilir, mektup senin.' : '')), el('div', { class: 'mky-masa mky-tek' }, kagitDugumu(m)),
        bugunSec, kap,
        el('div', { class: 'at-dugmeler' }, [dug('ikincil', 'archive', 'Rafa dön', function () { rafEkrani(m.id); }), cercevede ? null : dug('sade', 'printer', 'Yazdır', function () { yazdir(m); })])]);
      a.guvenli(cevap);
    }

    if (mektuplar.length && (!T.metin.trim() || mektuplar.some(function (m) { return !m.acildi && kala(m.ac) <= 0; }))) rafEkrani(); else if (T.metin.trim()) yaziEkrani(); else gunEkrani();
    return function () { clearTimeout(bekle); if (!calisiyor && T.metin) sakla(); };
  }
});
