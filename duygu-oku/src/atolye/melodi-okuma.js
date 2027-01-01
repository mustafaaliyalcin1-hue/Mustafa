// MELODİNİN DUYGUSU — on kuşun on kısa ezgisi. Beş tel dizek, direk ise "şimdi" çizgisidir: kuş direği geçerken notası duyulur, kuyruğu notanın uzunluğudur.
/* ---------- Kuşlar ve ezgiler: n = "derece:vuruş" (0 = dizinin ilk sesi, r = sus, vuruş yazılmazsa .5), k = kök nota (midi), e = hareketlilik, alt = her ölçünün uzun sesi ---------- */
var KUS = [
 { id: 'serce', ad: 'Serçe', in: 'Serçenin', r: ['#a9713f', '#ecd3ac', '#6d4526', '#e2a33c'], k: 72, min: 0, hiz: 132, art: .5, tini: 'kutu', o: 4, alt: [0, 3, 0, 4], e: .7,
 n: '4 4 2 4 7:1 4:1 5 5 3 5 4:1 2:1 4 4 2 4 7 8 9:1 8 7 6 8 7:1 r:1',
 yakin: 'Aynı notaya iki kez dokunup sıçrayan kısa sesler buna kapı aralamış olabilir.', sahne: [['Sevinç', 'Tatilin ilk sabahı. Mert bisikletini kapının önüne çıkarıyor.'], ['Heyecan', 'Duru, bahar şenliğine geç kalmamak için merdivenleri ikişer ikişer iniyor.']] },
 { id: 'kumru', ad: 'Kumru', in: 'Kumrunun', r: ['#b9a79a', '#e6d8cc', '#85756c', '#5b4a44'], k: 57, min: 1, hiz: 66, art: .95, tini: 'flut', o: 4, alt: [0, 0, 3, 4, 0, 3, 0], e: -.6,
 n: '4:2 2:1 1:1 2:3 r:1 3:2 1:1 0:1 -1:3 r:1 0:1 2:1 4:2 3:1 2:1 1:2 0:4',
 yakin: 'Uzun tutulan notalar ve aşağı doğru inen ezgi buna yer açmış olabilir.', sahne: [['Üzüntü', 'Kerem, taşınan komşularının boş balkonuna bakıyor.'], ['Şefkat', 'Elif, uyuyan kardeşinin üstünü örtüp ışığı kısıyor.']] },
 { id: 'kirlangic', ad: 'Kırlangıç', in: 'Kırlangıcın', r: ['#2f4a78', '#f3e4cf', '#1c2f52', '#3a3230'], k: 62, min: 1, hiz: 152, art: .8, tini: 'tel', o: 4, alt: [0, 3, 0, 4, 3, 0], e: .75,
 n: '0 1 2 1 4 3 2 1 2 3 4 3 5 4 3 2 4 5 6 5 7 6 5 4 7:1 r 4 7:1 r:1 6 5 4 3 5 4 3 2 1 2 3 1 0:2',
 yakin: 'Birbirini kovalayan notalar ve ortadaki kısa duraksama bunu düşündürmüş olabilir.', sahne: [['Heyecan', 'Bayrak yarışının son turu. Baran bayrağı eline alıyor.'], ['Kaygı', 'Selin sınav salonunu arıyor. Bütün koridorlar birbirine benziyor.']] },
 { id: 'baykus', ad: 'Baykuş', in: 'Baykuşun', r: ['#8d6b4c', '#e3cba4', '#5e452f', '#e0a63f'], k: 50, min: 1, hiz: 78, art: .55, tini: 'kamis', o: 4, alt: [0, 0, 0, 3, 0, 4], e: .05,
 n: '0 r:1.5 1 r:1.5 0 r 2 r 1:2 0 r:1.5 4 r:1.5 3 r 2 r 1:2 0 r 1 r 2 r 3 r 4:3 r:1',
 yakin: 'Notaların arasındaki sessizlik “Şimdi ne olacak?” dedirtiyor. Ezgi sonunda evine de dönmüyor, yukarıda asılı kalıyor.', sahne: [['Merak', 'Zeynep, kütüphanenin en arka rafında adı silinmiş bir defter buluyor.'], ['Tedirginlik', 'Elektrik kesildi. Arda çekmecede el yordamıyla fener arıyor.']] },
 { id: 'leylek', ad: 'Leylek', in: 'Leyleğin', r: ['#fbf6ea', '#ffffff', '#2c3138', '#d9512c'], k: 65, min: 0, hiz: 88, art: 1, tini: 'org', o: 3, alt: [0, 3, 5, 0, 3, 0, 4, 0], e: -.45,
 n: '0:1 2:1 4:1 7:2 6:1 5:1 4:1 2:1 4:3 3:1 4:1 5:1 4:2 2:1 1:1 2:1 -1:1 0:3',
 yakin: 'Üçer üçer sallanan vuruşlar ve birbirine bağlanan notalar bunu çağırmış olabilir.', sahne: [['Rahatlama', 'Proje teslim edildi. Nehir çantasını bırakıp çimenlere uzanıyor.'], ['Özlem', 'Ozan, dedesinin bahçesindeki hamağı düşünüyor.']] },
 { id: 'marti', ad: 'Martı', in: 'Martının', r: ['#ffffff', '#ffffff', '#93a5b1', '#eeb22f'], k: 60, min: 0, hiz: 112, art: .9, tini: 'tel', o: 4, alt: [0, 5, 3, 4, 3, 0, 4, 0], e: .25,
 n: '-3:1 0:1 1:1 2:1 4:2.5 3 2:1 1:1 2:1 3:1 5:1 4:3 r:1 4:1 5:1 6:1 7:1 9:2 8:1 7:1 6:1 7:1 8:1 6:1 7:4',
 yakin: 'Basamak basamak yükselen ezgi bunu düşündürmüş olabilir. Son nota, başladığı yerden epey yukarıda.', sahne: [['Umut', 'Fide kutusunda ilk filiz göründü. Asya günlerdir onu bekliyordu.'], ['Gurur', 'Can, haftalarca uğraştığı maketi sergideki yerine koyuyor.']] },
 { id: 'karga', ad: 'Karga', in: 'Karganın', r: ['#3b3f4c', '#565b6b', '#23262f', '#17181d'], k: 48, min: 1, hiz: 120, art: .6, tini: 'kamis', o: 4, alt: [0, 0, 4, 0, 0], e: .65,
 n: '0 0 r 0 2:1 1:1 0 0 r 0 3:1 2:1 4 4 r 4 5:1 4:1 3 2 1 2 0:1 r:1 0 0 r 0 -1:1 0:1',
 yakin: 'Kalın sesle üst üste vurulan aynı nota bunu uyandırmış olabilir.', sahne: [['Öfke', 'Kantin sırasında önüne üç kişi geçti. Tuna ayağını yere vuruyor.'], ['Heyecan', 'Tiyatro kulübünün dev kuklası sahneye giriyor. Yer adımlarıyla sallanıyor.']] },
 { id: 'saka', ad: 'Saka', in: 'Sakanın', r: ['#c79a63', '#f5e6ca', '#2d2a2b', '#e9cfa6'], k: 69, min: 0, hiz: 108, art: .5, tini: 'kutu', o: 4, alt: [0, 4, 3, 0], e: .4,
 n: '0 4 r 1 5 r 2:1 6 r 3 r 7:1 r:1 6 4 5 3 4 r 1:1 2 r 8:1 7 r:1.5',
 yakin: 'Beklenmedik yerlere sıçrayan notalar ve aradaki küçük suslar bunu çağırmış olabilir.', sahne: [['Hayret', 'Sınıfın en sessizi Ege, tahtaya kocaman bir ejderha çiziyor.'], ['Merak', 'Mina kapının önünde, üstünde yalnızca “Aç” yazan bir kutu buluyor.']] },
 { id: 'bulbul', ad: 'Bülbül', in: 'Bülbülün', r: ['#9a5f3c', '#e9d2b4', '#74432a', '#5a3a26'], k: 64, min: 1, hiz: 76, art: .95, tini: 'flut', o: 4, alt: [0, 3, 3, 0, 4, 0], e: -.4,
 n: '0:1 4:3 5:1 4:1 3:1 2:1 3:3 r:1 4:1 7:2 6:1 5:1 4:1 1:1 2:1 0:4',
 yakin: 'Ezgi yukarı uzanıp yavaşça geri iniyor. Bu uzanış, uzaktaki bir şeyi anımsatmış olabilir.', sahne: [['Özlem', 'İpek, eski sınıfının fotoğrafında herkesin yerini hâlâ ezbere biliyor.'], ['Hayranlık', 'Salon sustu. Çınar’ın ablası sahnede, kemanıyla tek başına.']] },
 { id: 'turna', ad: 'Turna', in: 'Turnanın', r: ['#aab4bd', '#d5dbdf', '#59636e', '#6b5b45'], k: 57, min: 1, hiz: 138, art: .75, tini: 'tel', o: 4.5, alt: [0, 3, 0, 4, 3, 0], e: .4,
 n: '0:1 2:1 3:1 4:1.5 5 4 3:1 2:1 3:1.5 4:1 3 2 1:1 2:1.5 1 2 1:1 -1:1 0:1.5 7:1 6 5 4:1 5:1.5 4:1 3 2 1:1 0:1.5',
 yakin: 'Her ölçünün sonunda biraz uzayan aksak vuruş, ezgiyi hem oynak hem dokunaklı kılıyor.', sahne: [['Sevinç', 'Düğünde halay kuruldu. Defne adımları bilmiyor ama halkaya giriyor.'], ['Özlem', 'Ali, uzaktaki kuzenlerinin gönderdiği bayram videosunu yeniden açıyor.']] }
];
var TINI = {
 kutu: { ad: 'müzik kutusu gibi', p: [[1, 1], [3, .22], [5.4, .07]], tip: 'sine', vur: 1, guc: .2 }, tel: { ad: 'telli çalgı gibi', p: [[1, 1], [2, .32], [3, .16]], tip: 'triangle', vur: 1, guc: .22 },
 flut: { ad: 'flüt gibi', p: [[1, 1], [2, .14]], tip: 'sine', atak: .07, titre: 1, guc: .19 }, kamis: { ad: 'kamış üflemeli gibi', p: [[1, 1]], tip: 'square', lp: 950, atak: .03, guc: .12 }, org: { ad: 'küçük bir org gibi', p: [[1, .8], [2, .4], [4, .12]], tip: 'sine', atak: .08, guc: .16 }
};
function kc(L) { return L.map(function (x) { return x.toLocaleLowerCase('tr'); }).join(' ve '); }
var MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], ILK = ['Sevinç', 'Üzüntü', 'Heyecan', 'Rahatlama', 'Kaygı', 'Merak', 'Özlem', 'Umut'];
// Değiştirme düğmeleri: [değer, ad]
var AYAR = [['hiz', 'Hız', ['Ağır', 'Kendi hızı', 'Çabuk']], ['tiz', 'Ses', ['Kalın', 'Kendi sesi', 'İnce']], ['uz', 'Notalar', ['Kesik', 'Kendi hâli', 'Uzun']], ['dizi', 'Dizi', ['Minör', 'Majör']]];
var DEGIS = {
 hiz: { '-1': 'Ağırlaşınca notaların arasında düşünecek yer açıldı.', 1: 'Çabuklaşınca kuşlar direği peş peşe geçiyor.' },
 tiz: { '-1': 'Ses kalınlaştı, kuşlar alçaktan uçuyor.', 1: 'Ses inceldi, kuşlar yükseldi.' },
 uz: { '-1': 'Kuyruklar kısaldı, araya sessizlik girdi.', 1: 'Kuyruklar birbirine değiyor, ezgi soluk almadan akıyor.' }
};
var SIRA = ' Sıra sende: sevdiğin bir cümleyi önce ağır, sonra çabuk oku. Hangisi neyi anlatıyor?';
var UYAR = { '1maj': ['uçurtmasının peşinden koşan biri', 'son anda yetişilen vapur, nefes nefese gülüşmeler', 'teneffüs zili çalınca bahçeye dağılan sınıf'], '1min': ['yağmur bastırırken çamaşırları toplama telaşı', 'satranç maçının son dakikası', 'otobüs kalkmak üzereyken çantada bilet aramak'], '0maj': ['herkesin bir ağızdan konuştuğu bir pazar kahvaltısı', 'bisikletle hiç bilmediğin bir sokağa sapmak', 'resim dersinde boyaları karıştırıp yeni bir renk bulmak'], '0min': ['tren camından akıp giden tarlalar', 'eski bir anahtarın hangi kapıya ait olduğunu aramak', 'sisli bir sabah, okul yolunda tek tük yanan pencereler'], '-1maj': ['dışarıda kar, masada dumanı tüten çorba', 'kucağında uyuyakalan bir kedi', 'öğleden sonra balkonda demlenen çay, uzaktan gelen top sesleri'], '-1min': ['tatilin son akşamı, toplanmış bavullar', 'boşalmış okul bahçesinde kendi kendine sallanan salıncak', 'camdan yağmuru izlerken soğuyan bir bardak süt'] };

// Uçan kuş: gagası solda, (0,0) gövde ortası
function ucan(r) {
 return '<g stroke="#fff6e2" stroke-width="1.3" stroke-linejoin="round"><path class="mo-kanat" d="M0-3Q9-20 23-21 19-8 9-1z" fill="' + r[2] + '"/><path d="M-18-1l-7 3 7 2z" fill="' + r[3] + '"/><path d="M-19 1Q-17-8-8-7 4-6 13-1L27-4 22 2 28 7 12 5Q2 10-8 8-17 7-19 1z" fill="' + r[0] + '"/><path d="M-13 5Q-4 8 6 5-2 10-8 8-12 7.5-13 5z" fill="' + r[1] + '" stroke="none"/><path class="mo-kanat on" d="M-6-2Q-3-20 12-27 13-11 7 0 0 3-6-2z" fill="' + r[2] + '"/></g><circle cx="-12" cy="-2" r="1.9" fill="#fff6e2"/><circle cx="-12.3" cy="-2" r="1.1" fill="#17181d"/>';
}
// Tele konmuş kuş: 64x64, ayaklar y=60
function konan(k) {
 var r = k.r, f = r.map(x => '" fill="' + x + '"/>'), s = '', goz = function (x, y, b) { return '<circle cx="' + x + '" cy="' + y + '" r="' + (b || 2.4) + '" fill="#fff"/><circle cx="' + (x - .4) + '" cy="' + y + '" r="' + (b || 2.4) * .62 + '" fill="#17181d"/>'; };
 if (k.id === 'baykus') return '<path d="M15 14L20 21Q32 14 44 21L49 14Q51 24 49 34 50 54 32 57 14 54 15 34 13 24 15 14z' + f[0] + '<path d="M15 30Q12 46 22 54 25 42 15 30zM49 30Q52 46 42 54 39 42 49 30z' + f[2] + '<ellipse cx="32" cy="45" rx="9" ry="10.5' + f[1] + '<path d="M27 41l2 2 2-2M33 41l2 2 2-2M30 46l2 2 2-2M26 48l1.5 1.5 1.5-1.500M35 48l1.5 1.5 1.5-1.5" stroke="' + r[2] + '" stroke-width="1.3" fill="none"/><circle cx="24.5" cy="27" r="7.5' + f[1] + '<circle cx="39.5" cy="27" r="7.5' + f[1] + '<circle cx="24.5" cy="27" r="3.8" fill="#1d1a18"/><circle cx="39.5" cy="27" r="3.8" fill="#1d1a18"/><circle cx="23.3" cy="25.7" r="1.2" fill="#fff"/><circle cx="38.3" cy="25.7" r="1.2" fill="#fff"/><path d="M32 29l3 4-3 5-3-5z' + f[3] + '<path d="M26 56v5M29 56v5M35 56v5M38 56v5" stroke="' + r[3] + '" stroke-width="2.2" stroke-linecap="round"/>';
 if (k.id === 'leylek' || k.id === 'turna') {
 var L = k.id === 'leylek';
 return '<path d="M35 40L34 60M41 40L42 60" stroke="' + (L ? r[3] : '#4b4a48') + '" stroke-width="2" stroke-linecap="round"/>' + '<path d="M50 29Q62 33 60 45 52 44 45 38z' + f[2] + '<path d="M20 5Q27 5 26 13 24 21 29 25 40 21 52 29 55 34 48 39 38 44 30 38 20 31 20 20 20 16 16 13 14 7 20 5z' + f[0] +
  (L ? '<path d="M36 27Q50 26 57 39 44 42 36 34 33 30 36 27z' + f[2] : '<path d="M21 13Q26 13 25 19 24 25 29 28 26 33 23 28 19 22 21 13z' + f[2] + '<path d="M36 28Q48 27 55 38 43 40 37 34z" fill="#8f9aa4"/><path d="M16 7Q19 3 24 7 20 8 16 9z" fill="#c8432f"/>') +
  '<path d="M16 8L2 ' + (L ? 15 : 12) + ' 16 13z' + f[3] + goz(20, 9.5, 1.7);
 }
 var uz = k.id === 'kirlangic', kr = k.id === 'karga', mr = k.id === 'marti';
 s += '<path d="M28 50v10M35 50v10" stroke="' + (mr ? '#e08a2c' : '#4c3a30') + '" stroke-width="2" stroke-linecap="round"/>';
 s += uz ? '<path d="M42 41Q55 48 63 62 52 55 46 53 53 58 55 64 44 58 37 49z' + f[2] : '<path d="M42 40L61 54 56 60 38 50z' + f[2];
 s += '<path d="M12 22Q13 10 24 11 32 12 35 21 49 28 49 41 46 53 32 53 17 52 14 38 14 31 12 22z' + f[0];
 s += '<path d="M15 30Q15 51 32 53 40 53 44 48 30 48 25 38 22 31 15 30z' + f[1];
 s += '<path d="M28 28Q44 26 52 47 40 49 32 42 26 36 28 28z' + f[2];
 if (k.id === 'serce') s += '<path d="M13 17Q16 10 24 11 31 12 33 18 23 15 13 17z' + f[2] + '<path d="M13 26q5 1 8 6-4 3-7 0z" fill="#4a2f1c"/><path d="M33 35l12 6M33 39l8 4" stroke="' + r[1] + '" stroke-width="1.6"/>';
 if (k.id === 'kumru') s += '<path d="M24 26q6 2 10-3" stroke="#3a302c" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
 if (uz) s += '<path d="M12 23q5 4 12 3-1 6-6 6-5-2-6-9z" fill="#b8452f"/>';
 if (k.id === 'saka') s += '<path d="M12 22Q12 14 18 12L20 27Q14 28 12 22z" fill="#c23a2c"/><path d="M24 11Q32 12 33 20L29 25Q27 17 21 11.500z' + f[2] + '<path d="M31 37q9 3 17 3" stroke="#f0c02e" stroke-width="4" fill="none"/>';
 if (k.id === 'bulbul') s += '<path d="M42 40L61 54 56 60 38 50z" fill="#b5532e" opacity=".55"/>';
 if (mr) s += '<path d="M44 38L54 48 47 48z" fill="#2c3138"/>';
 s += '<path d="M13 19L' + (kr ? 1 : mr ? 2 : 5) + ' 23 13 ' + (kr ? 27 : 25) + 'z' + f[3] + goz(19, 19);
 return s;
}
function kusSvg(k) { return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' + konan(k) + '</svg>'; }
function gok(on, w, h, y) { // akşam göğü, tepeler, köy
 var t = y || h - 62;
 return '<defs><linearGradient id="' + on + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b3f58"/><stop offset=".5" stop-color="#47788a"/><stop offset=".82" stop-color="#c9a78d"/><stop offset="1" stop-color="#eebf8c"/></linearGradient></defs><rect width="' + w + '" height="' + h + '" fill="url(#' + on + ')"/>' +
 '<g transform="translate(0 ' + t + ')"><path d="M0 14Q110-26 230 6T470-2 720 4 1000-8V90H0z" fill="#5f7d7c"/><path d="M0 34Q90 6 200 26T420 22 640 32 1000 16V90H0z" fill="#2f5a5c"/>' +
 [40, 96, 300, 356, 560, 640, 860].map(function (x, i) { var v = 25 + i % 3 * 3; return '<path d="M' + x + ' ' + v + 'h22v14h-22z" fill="#e8d2ae"/><path d="M' + (x - 3) + ' ' + v + 'l14-10 14 10z" fill="#a14f37"/><path d="M' + (x + 8) + ' ' + (v + 4) + 'h6v7h-6z" fill="#ffd27a"/>'; }).join('') +
 [18, 74, 138, 276, 334, 420, 540, 612, 700, 836, 900].map((x, i) => '<path d="M' + x + ' 42q-7-14 0-' + (28 + i % 3 * 5) + ' 7 14 0 ' + (28 + i % 3 * 5) + 'z" fill="#1c4346"/>').join('') + '<path d="M0 50Q120 34 260 44T560 40 1000 46V90H0z" fill="#193c42"/></g>';
}
function direk(h) { return '<path d="M-4 40h8l1.5 ' + (h - 40) + 'h-11z" fill="#4b3427"/><path d="M-4 40h3l0 ' + (h - 40) + 'h-4.500z" fill="#6d4d38"/><path d="M-9 40h18l-3-7h-12z" fill="#2e2019"/>'; }
var KAPAK = '<svg viewBox="0 0 320 180">' + gok('mo-kg', 320, 180, 126) + '<g stroke="#f6e6c8" stroke-width="1.3" fill="none" opacity=".85">' + [50, 68, 86, 104, 122].map(y => '<path d="M0 ' + (y - 5) + 'Q42 ' + (y + 3) + ' 84 ' + y + 'T320 ' + (y - 4) + '"/>').join('') + '</g><circle cx="84" cy="34" r="30" fill="#ffd98f" opacity=".2"/><g transform="translate(84 0)">' + direk(180) + '<circle cy="32" r="7" fill="#ffd98f"/></g>' +
 [[36, 64, 1.05, 0, 14], [128, 98, 1, 4, 34], [178, 74, 1.1, 2, 20], [226, 52, 1, 6, 16], [272, 34, 1.15, 5, 30]].map(v => '<g transform="translate(' + v[0] + ' ' + v[1] + ')"><path d="M22 2h' + v[4] + '" stroke="#ffe3ab" stroke-width="5" stroke-linecap="round"/><g transform="scale(' + v[2] + ')">' + ucan(KUS[v[3]].r) + '</g></g>').join('') + '</svg>';

DO.atolye.ekle({
 id: 'melodi-okuma', ad: 'Melodinin Duygusu', oda: 'fark', ikon: 'music', sure: '4 dk', sira: 6, kapak: KAPAK,
 ozet: 'On kuş, on kısa ezgi. Dinle, hisset, sonra ezgiyi değiştir.',
 kur: function (kok, a) {
 var el = a.el, dug = function (c, f, ic) { return el('button', { type: 'button', class: c, onclick: f }, ic); }, d = a.yukle({}) || {}, once = d.once || {}, S = d.bitti ? {} : d.sec || {}, D = d.bitti ? {} : d.don || {};
 if (d.bitti) { once = Object.assign({}, once, d.sec); }
 function yaz(bitti) { a.kaydet({ sec: S, don: D, once: once, bitti: !!bitti }); }
 yaz();
 var kus = KUS.find(k => !S[k.id]) || KUS[0], ay = {}, notalar = [], alt = [], vurus = 0, W = 860, H = 360, DX = 200, PX = 82, poz = -1.6, dur = null, sessiz = false, cikis = null, varyant = 0, sayfa = 4, calD2 = null;

 kok.innerHTML = '<p class="giris">Her kuşun kısa bir ezgisi var. Sürü direği geçerken notalar duyulur. Kuyruk uzunsa nota da uzundur. Bir kuş seç ve dinle.</p>' +
  '<div class="mo-secim" role="group" aria-label="Kuş seç"></div>' +
  '<div class="mo-sahne"><svg class="mo-svg" role="img"><g class="mo-arka"></g><g class="mo-teller"></g><g class="mo-suru"></g><g class="mo-direk"></g></svg></div>' +
  '<div class="mo-calar"></div><section class="mo-soru"></section><section class="mo-yanit" aria-live="polite" hidden></section><section class="mo-oyna" hidden></section><div class="at-dugmeler mo-son"></div>';
 var q = s => kok.querySelector(s), svg = q('.mo-svg'), suru = q('.mo-suru'), direkG = q('.mo-direk'), oyna = q('.mo-oyna'), ust = x => x.getBoundingClientRect();

 function midi(der, min) { var o = Math.floor(der / 7); return kus.k + o * 12 + (min ? MIN : MAJ)[der - o * 7] + ay.tiz * 12; }
 function hizi() { return kus.hiz * (ay.hiz < 0 ? .6 : ay.hiz > 0 ? 1.5 : 1); }
 function kurEzgi() {
  var t = 0, art = ay.uz < 0 ? .3 : ay.uz > 0 ? 1.04 : kus.art; notalar = [];
  kus.n.split(' ').forEach(function (x) { var p = x.split(':'), u = +(p[1] || .5); if (p[0] !== 'r') notalar.push({ t: t, u: u * art, m: midi(+p[0], ay.min) }); t += u; }); vurus = t;
  alt = kus.alt.map(function (g, i) { return { t: i * kus.o, u: kus.o * (ay.uz < 0 ? .5 : .94), m: midi(g, ay.min) - (g > 2 ? 24 : 12) }; });
 }

 function cal(m, sn, T, gecik, guc) {
  var c = a.sesAc(); if (!c) return;
  if (!cikis) { cikis = c.createGain(); cikis.connect(c.cikis); var y = c.createDelay(1), g2 = c.createGain(), g3 = c.createGain(); y.delayTime.value = .27; g2.gain.value = .24; g3.gain.value = .2; cikis.connect(y); y.connect(g2); g2.connect(y); y.connect(g3); g3.connect(c.cikis); }
  var t = c.currentTime + Math.max(0, gecik), hz = 440 * Math.pow(2, (m - 69) / 12), g = c.createGain(), son, hedef = g; guc *= hz < 200 ? 1.25 : hz > 900 ? .7 : 1;
  g.gain.setValueAtTime(0, t);
  if (T.vur) { son = t + Math.max(.32, sn * 1.7); g.gain.linearRampToValueAtTime(guc, t + .006); g.gain.exponentialRampToValueAtTime(.0006, son); }
  else { var at = Math.min(T.atak, sn / 3); son = t + sn + .14; g.gain.linearRampToValueAtTime(guc, t + at); g.gain.setValueAtTime(guc, Math.max(t + at, t + sn * .7)); g.gain.linearRampToValueAtTime(0, son); }
  if (T.lp) { hedef = c.createBiquadFilter(); hedef.type = 'lowpass'; hedef.frequency.value = Math.max(T.lp, hz * 2.2); hedef.connect(g); }
  g.connect(cikis);
  T.p.forEach(function (p) { var s = c.createOscillator(), v = c.createGain(); s.type = T.tip; s.frequency.value = hz * p[0]; v.gain.value = p[1]; if (T.titre && sn > .7) { var l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(hz * p[0] * .006, t + .6); l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(son); } s.connect(v); v.connect(hedef); s.start(t); s.stop(son + .02); });
 }
 function sustur() { if (cikis) { var g = cikis, c = a.sesAc(); cikis = null; g.gain.setValueAtTime(1, c.currentTime); g.gain.linearRampToValueAtTime(0, c.currentTime + .12); a.sonra(function () { g.disconnect(); }, 900); } }

 function yukseklik(m) { return Math.max(34, Math.min(H - 62, 172 - (m - kus.k - 7) * 5.6 - (kus.k - 60) * 1.1)); }
 function olc() {
  var kutu = svg.getBoundingClientRect(); if (!kutu.width) return; W = Math.round(H * kutu.width / kutu.height); DX = Math.round(W * (W < 600 ? .2 : .22)); sayfa = Math.max(2, Math.floor((W - DX - 60) / PX)); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  q('.mo-arka').innerHTML = gok('mo-g', 1000, H) + '<g fill="#fff3da" opacity=".16"><path d="M90 64q14-20 36-12 16-18 38-2 24-2 24 14z"/><path d="M' + (W - 210) + ' 44q12-16 32-10 14-14 32-2 20-2 20 12z"/></g>';
  q('.mo-teller').innerHTML = [104, 134, 164, 194, 224].map(y => '<path d="M-10 ' + (y - 7) + 'Q' + DX / 2 + ' ' + (y + 5) + ' ' + DX + ' ' + y + 'Q' + (DX + W) / 2 + ' ' + (y + 9) + ' ' + (W + 10) + ' ' + (y - 6) + '"/>').join('');
  direkG.setAttribute('transform', 'translate(' + DX + ' 0)');
  direkG.innerHTML = '<circle class="mo-hale" cy="31" r="40"/>' + direk(H) + [104, 134, 164, 194, 224].map(y => '<path d="M-13 ' + (y - 2) + 'h26v5h-26z" fill="#2e2019"/>').join('') + '<circle class="mo-lamba" cy="26" r="9"/>';
  cizSuru();
 }
 function cizSuru() {
  var px = PX;
  suru.innerHTML = alt.map(n => '<path class="mo-alt" d="M' + (n.t * px + 8) + ' ' + Math.min(H - 70, yukseklik(n.m)).toFixed(1) + 'h' + Math.max(4, n.u * px - 16).toFixed(1) + '"/>').join('') +
   notalar.map(function (n) { var y = yukseklik(n.m).toFixed(1), x = (n.t * px).toFixed(1); return '<path class="mo-kuyruk" d="M' + x + ' ' + y + 'h' + (n.u * px).toFixed(1) + '"/>'; }).join('') +
   notalar.map(n => '<g transform="translate(' + (n.t * px).toFixed(1) + ' ' + yukseklik(n.m).toFixed(1) + ') scale(.84)"><g class="mo-kus">' + ucan(kus.r) + '</g></g>').join('');
  var i = 0, C = suru.children; alt.forEach(function (n) { n.k = C[i++]; }); notalar.forEach(function (n) { n.k = C[i++]; }); notalar.forEach(function (n) { n.b = C[i++]; }); yerlestir();
  svg.setAttribute('aria-label', 'Beş telin önünden uçan ' + notalar.length + ' kuş. ' + kus.in + ' ezgisi: ' + ipuclari().map(x => x[0].toLocaleLowerCase('tr') + ' ' + x[1]).join(', ') + '.');
 }
 function yerlestir() {
  suru.setAttribute('transform', 'translate(' + (DX - (a.sakin ? Math.floor(Math.max(0, poz) / sayfa) * sayfa - .5 : poz) * PX).toFixed(1) + ' 0)'); var var1 = false;
  notalar.concat(alt).forEach(function (n) { var s = !!dur && poz >= n.t && poz < n.t + Math.max(n.u, .3); if (s && n.b) var1 = true; if (n.s !== s) { n.s = s; n.k.classList.toggle('ses', s); if (n.b) n.b.firstChild.classList.toggle('ses', s); } });
  direkG.classList.toggle('ses', var1);
 }

 var durum = el('p', { class: 'mo-durum', role: 'status' }), calD = dug('dugme', function () { if (dur) durdur('Durdu. İstersen baştan dinle.'); else cals(); }),
  sesD = dug('dugme ikincil', function () { sessiz = !sessiz; if (sessiz) sustur(); sesCiz(); });
 function sesCiz() { sesD.replaceChildren(sessiz ? a.ikon('volume-x') : a.ikon('volume-2'), sessiz ? 'Sessiz izliyorsun' : 'Ses açık'); sesD.setAttribute('aria-label', sessiz ? 'Sessiz izliyorsun. Sesi aç' : 'Ses açık. Sesi kapat, yalnızca izle'); }
 function calCiz() { [calD, calD2].forEach(function (b) { if (b) b.replaceChildren(dur ? a.ikon('square') : a.ikon('play'), dur ? 'Durdur' : b === calD ? 'Ezgiyi dinle' : 'Bu hâliyle dinle'); }); svg.classList.toggle('calar', !!dur); }
 q('.mo-calar').append(calD, sesD, durum);
 function durdur(m) { if (dur) dur(); dur = null; sustur(); poz = -1.6; mini(false); if (!a.sakin) { suru.classList.remove('gel'); void suru.getBoundingClientRect(); suru.classList.add('gel'); } yerlestir(); calCiz(); durum.textContent = m || ''; }
 function mini(v) { if (svg.classList.contains('mini') !== v) { svg.classList.toggle('mini', v); svg.style.width = v ? Math.min(600, kok.clientWidth) + 'px' : ''; olc(); } }
   function cals() {
  if (dur) dur(); sustur(); poz = a.sakin ? -.4 : -1; if (!sessiz) a.sesAc(); var on = performance.now(), ileri = .13;
  notalar.concat(alt).forEach(function (n) { n.c = false; });
  dur = a.kare(function () {
   var t = performance.now(), v = hizi() / 60; poz += Math.min(.25, (t - on) / 1000) * v; on = t;
   function bak(n, T, guc) { if (n.c || poz + ileri * v < n.t) return; n.c = true; if (!sessiz && poz - n.t < .5) cal(n.m, n.u / v, T, (n.t - poz) / v, guc); }
   notalar.forEach(function (n) { bak(n, TINI[kus.tini], TINI[kus.tini].guc); }); alt.forEach(function (n) { bak(n, TINI.org, .055); });
   mini(!oyna.hidden && ust(oyna).top < innerHeight * .6 && ust(q('.mo-sahne')).bottom < 120); yerlestir(); if (poz > vurus + .8) { dur = null; a.sonra(function () { durdur(S[kus.id] ? 'Ezgi bitti.' : 'Ezgi bitti. Sende ne uyandırdı?'); }, 30); return false; }
  });
  calCiz(); durum.textContent = kus.in + ' ezgisi ' + (sessiz ? 'sessizce akıyor.' : 'çalıyor.');
 }
 function yenile() { // çalarken de değişir: konum korunur
  var es = notalar.map(n => n.c), ea = alt.map(n => n.c); kurEzgi(); notalar.forEach(function (n, i) { n.c = es[i]; }); alt.forEach(function (n, i) { n.c = ea[i]; }); cizSuru();
 }

 var dugmeler = KUS.map(function (k) { var b = dug('mo-kusd', function () { kusSec(k); }); b.innerHTML = kusSvg(k) + '<strong>' + k.ad + '</strong> <span class="mo-etk"></span>'; q('.mo-secim').append(b); return b; });
 function secimCiz() {
  KUS.forEach(function (k, i) { var b = dugmeler[i], s = S[k.id], e = b.querySelector('.mo-etk'); b.setAttribute('aria-pressed', String(k === kus)); b.setAttribute('aria-label', k.ad + (s ? ', ' + kc(s) + ' seçildi' : ''));
   if (s) { b.dataset.kume = DO.duygu(s[0]).kume; e.replaceChildren(el('span', { class: 'nokta' }), el('span', { class: 'mo-uz' }, s[0]), a.ikon('check')); } else { delete b.dataset.kume; e.replaceChildren(); } });
 }
 function kusSec(k, kaydir) {
  if (dur) { dur(); dur = null; } kus = k; ay = { hiz: 0, tiz: 0, uz: 0, min: kus.min }; kurEzgi(); olc(); durdur(kus.ad + ' hazır. Alttaki uzun çizgiler eşlik eden sesler.'); secimCiz(); soruCiz(); yanitCiz(); oynaCiz(); sonCiz();
  if (kaydir) { q('.mo-sahne').scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' }); calD.focus({ preventScroll: true }); }
 }

 function secici(baslik, ipucu, cok, al, ver) {
  var hepsi = al().some(x => ILK.indexOf(x) < 0), kutu = el('div', { class: 'mo-cipler', role: 'group', 'aria-label': baslik });
  function ciz() {
   var L = hepsi ? ILK.concat(DO.duygular.map(x => x.ad).filter(x => ILK.indexOf(x) < 0)) : ILK;
   kutu.replaceChildren.apply(kutu, L.map(function (ad) { return el('button', { type: 'button', class: 'mo-cip', 'data-kume': DO.duygu(ad).kume, 'data-ad': ad, 'aria-pressed': String(al().indexOf(ad) >= 0), onclick: function () { var s = al().slice(), i = s.indexOf(ad); if (i >= 0) s.splice(i, 1); else { s.push(ad); if (s.length > cok) s.shift(); } ver(s); kutu.querySelectorAll('.mo-cip[data-ad]').forEach(function (b) { b.setAttribute('aria-pressed', String(al().indexOf(b.dataset.ad) >= 0)); }); } }, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), ad]); })
    .concat(hepsi ? [] : [dug('mo-cip mo-daha', function () { hepsi = true; ciz(); kutu.children[ILK.length].focus(); }, [a.ikon('plus'), 'Başka duygular'])]));
  }
  ciz(); return [el('h3', {}, baslik), el('p', { class: 'soluk' }, ipucu), kutu];
 }
 function soruCiz() {
  q('.mo-soru').replaceChildren.apply(q('.mo-soru'), secici(kus.in + ' ezgisi sende ne uyandırdı?', 'Bir ya da iki duygu seçebilirsin. Herkes aynı şeyi duymaz.', 2, function () { return S[kus.id] || []; }, function (s) { if (s.length) S[kus.id] = s; else { delete S[kus.id]; delete D[kus.id]; } yaz(); secimCiz(); yanitCiz(); oynaCiz(); sonCiz(); }));
 }

 function ipuclari() {
  var h = hizi(), ort = notalar.reduce((t, n) => t + n.m, 0) / notalar.length, art = ay.uz < 0 ? .3 : ay.uz > 0 ? 1 : kus.art;
  return [['Hız', h < 84 ? 'ağır' : h < 118 ? 'orta' : 'çabuk'], ['Ses', ort < 60 ? 'kalın' : ort < 73 ? 'orta' : 'ince'], ['Notalar', art < .62 ? 'kısa kısa' : art < .9 ? 'yarı bağlı' : 'uzun ve bağlı'], ['Dizi', ay.min ? 'minör' : 'majör'], ['Tını', TINI[kus.tini].ad]];
 }
 function ipucuListe() { return el('dl', { class: 'mo-ipucu' }, ipuclari().map(function (x) { return el('div', {}, [el('dt', {}, x[0]), el('dd', {}, x[1])]); })); }
 var ipKutu = null;
 function yanitCiz() {
  var y = q('.mo-yanit'), s = S[kus.id]; y.hidden = !s; if (!s) { y.replaceChildren(); return; }
  var f = s.map(ad => DO.duygu(ad).enerji - kus.e), yakin = f.some(x => Math.abs(x) <= .65), m;
  if (yakin) m = kus.yakin; else m = f[0] > 0 ? 'Ezgi sakin akıyor, sende ise daha hareketli bir duygu uyanmış. Ezgiler anıları da çağırır. Aklına bir an geldiyse asıl ipucu orada olabilir.' : 'Ezgi hareketli, sende ise daha durgun bir duygu uyanmış. Belki seni tek bir nota yakaladı, belki bugün içinde taşıdığın bir şey.';
  if (s.length > 1) m += ' İki duyguyu yan yana koydun. Bir ezgi ikisini birden taşıyabilir.';
  var es = once[kus.id]; if (es && es.join() !== s.join()) m += ' Geçen dinleyişinde “' + kc(es) + '” demiştin. Aynı ezgi başka bir gün başka duyulabilir.';
  y.replaceChildren(el('p', { class: 'mo-soz' }, m), el('h4', {}, 'Bu ezgi bir öyküde çalsaydı'), el('div', { class: 'mo-ikiz' }, kus.sahne.map(function (x) { return el('div', {}, [el('p', {}, x[1]), a.duygu(x[0])]); })), el('p', { class: 'soluk' }, 'Notalar aynı, sahne değişince ezginin anlattığı da değişiyor.'));
 }

 function degisti() { return ay.hiz || ay.tiz || ay.uz || ay.min !== kus.min; }
 function oynaCiz() {
  var y = oyna; y.hidden = !S[kus.id]; if (y.hidden) { y.replaceChildren(); return; }
  ipKutu = el('div', {}, ipucuListe()); var son = el('div', { class: 'mo-degis' });
  var gruplar = AYAR.map(function (A) {
   var id = A[0], dz = id === 'dizi'; return el('fieldset', {}, [el('legend', {}, A[1]), el('div', { class: 'mo-seg' }, A[2].map(function (ad, i) {
    var v = dz ? 1 - i : i - 1; return el('label', {}, [el('input', { type: 'radio', name: 'mo-' + id, value: String(v), checked: (dz ? ay.min : ay[id]) === v, onchange: function () { if (dz) ay.min = v; else ay[id] = v; varyant++; yenile(); if (!dur) cals(); if (ust(oyna).top > 130) oyna.scrollIntoView({ behavior: a.sakin ? 'auto' : 'smooth' }); ipKutu.replaceChildren(ipucuListe()); sonucCiz(); } }), el('span', {}, ad)]);
   }))]);
  });
  function sonucCiz() {
   if (!degisti()) { son.replaceChildren(el('p', { class: 'soluk' }, 'Bir düğmeye dokun. Ezgi yeni hâliyle çalar, kuşların yeri de değişir.')); return; }
   var L = []; ['hiz', 'tiz', 'uz'].forEach(function (k) { if (ay[k]) L.push(DEGIS[k][ay[k]]); }); if (ay.min !== kus.min) L.push(ay.min ? 'Dizi minöre döndü, bazı kuşlar yarım ses alçaldı.' : 'Dizi majöre döndü, bazı kuşlar yarım ses yükseldi.');
   var E = (hizi() - 98) / 60 + ay.tiz * .3 - ay.uz * .3, U = UYAR[(E > .4 ? 1 : E < -.4 ? -1 : 0) + (ay.min ? 'min' : 'maj')];
   son.replaceChildren.apply(son, [el('p', { class: 'mo-soz', role: 'status' }, L.join(' ') + ' Şöyle bir sahneye yakışabilir: ' + U[varyant % U.length] + '.')]
    .concat(secici('Bu hâli sana ne diyor?', 'Değişmediyse aynı duyguyu seçebilirsin.', 1, function () { return D[kus.id] ? [D[kus.id].d] : []; }, function (s) { if (s.length) D[kus.id] = { d: s[0], ne: neDegisti() }; else delete D[kus.id]; yaz(); karsi(); }), [el('p', { class: 'mo-karsi', role: 'status' })])); karsi();
  }
  function karsi() { var p = son.querySelector('.mo-karsi'), x = D[kus.id]; if (p) p.textContent = !x ? '' : S[kus.id].indexOf(x.d) >= 0 ? x.d + ' yerinde kaldı. Demek ki sende bu duyguyu taşıyan, değiştirdiğin şey değildi.' : DO.buyuk(kc(S[kus.id])) + ' yerini ' + kc([x.d]) + ' duygusuna bıraktı. Ezginin iskeleti aynı, değişen yalnızca söylenişi.'; }
  y.replaceChildren(el('h3', {}, 'Şimdi ezgiyle oyna'), el('p', {}, 'Bir düğmeyi değiştir. Bakalım his de değişecek mi?'), el('p', { class: 'soluk' }, 'Dizi, ezginin bastığı ses merdivenidir. Majörden minöre geçince merdivenin birkaç basamağı yarım ses alçalır.'), el('div', { class: 'mo-ayar' }, gruplar), ipKutu, el('div', {}, calD2 = dug('dugme ikincil', function () { if (dur) durdur(''); else cals(); })), son); calCiz(); sonucCiz();
 }
 function neDegisti() { var L = []; if (ay.hiz) L.push(ay.hiz > 0 ? 'çabuk' : 'ağır'); if (ay.tiz) L.push(ay.tiz > 0 ? 'ince sesle' : 'kalın sesle'); if (ay.uz) L.push(ay.uz > 0 ? 'uzun notalarla' : 'kesik notalarla'); if (ay.min !== kus.min) L.push(ay.min ? 'minör dizide' : 'majör dizide'); return L.join(', '); }

 function sonCiz() {
  var n = KUS.filter(k => S[k.id]).length, s = q('.mo-son'); if (!n) { s.replaceChildren(); return; }
  var i = KUS.indexOf(kus), kalan = KUS.slice(i + 1).concat(KUS.slice(0, i)).find(k => !S[k.id]);
  s.replaceChildren.apply(s, [el('p', { class: 'soluk mo-ilerleme' }, kalan ? 'Adını koyduğun ezgi: ' + n + ' / ' + KUS.length + '. İstediğin yerde bitirebilirsin.' : 'On ezginin hepsine ad koydun.'), kalan ? dug('dugme mo-sirada', function () { kusSec(kalan, true); }, ['Sıradaki kuş: ' + kalan.ad, a.ikon('chevron-right')]) : null, dug('dugme ikincil mo-bit', bitis, 'Tellere bak ve bitir')].filter(Boolean));
 }
 function ozet(kolon) {
  var stil = getComputedStyle(kok);
  var L = KUS.filter(k => S[k.id]), kl = Math.min(kolon, L.length), g = kolon > 2 || kok.clientWidth < 330 ? 170 : 200, w = Math.max(kolon > 2 ? 850 : 2 * g, kl * g), sat = Math.ceil(L.length / kl), h = sat * 150 + 96, s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" font-family="Lexend,system-ui,sans-serif">' + gok('mo-o' + kolon, 1000, h);
  for (var r = 0; r < sat; r++) s += '<path d="M0 ' + (r * 150 + 87) + 'Q' + w / 2 + ' ' + (r * 150 + 101) + ' ' + w + ' ' + (r * 150 + 87) + '" stroke="#f6e6c8" stroke-width="2" fill="none"/>';
  L.forEach(function (k, i) { var r = Math.floor(i / kl), bu = Math.min(kl, L.length - r * kl), x = w / 2 + (i % kl - (bu - 1) / 2) * g, y = r * 150, u = (x / w - .5) * 2, t = S[k.id];
   s += '<g transform="translate(' + x + ' ' + (y + 7 * (1 - u * u)) + ')"><g transform="translate(-38 16) scale(1.18)">' + konan(k) + '</g><path d="M0 88v12" stroke="#f6e6c8" stroke-width="1.5"/><rect x="-82" y="100" width="164" height="' + (t.length > 1 ? 56 : 34) + '" rx="5" fill="#fff8e8"/>' + t.map((ad, j) => '<circle cx="-68" cy="' + (117 + j * 23) + '" r="6" fill="' + stil.getPropertyValue('--k-' + DO.duygu(ad).kume).trim() + '"/><text x="-55" y="' + (123 + j * 23) + '" font-size="17" fill="#1c2b26">' + ad + '</text>').join('') + '</g>'; });
  return s + '</svg>';
 }
 function bitis() {
  if (dur) durdur(''); var eski = q('.mo-ozet'); if (eski) eski.remove(); var L = KUS.filter(k => S[k.id]), don = L.find(k => D[k.id] && S[k.id].indexOf(D[k.id].d) < 0), hep = [];
  L.forEach(function (k) { S[k.id].concat(D[k.id] ? [D[k.id].d] : []).forEach(function (x) { if (hep.indexOf(x) < 0) hep.push(x); }); });
  var f = el('figure', { class: 'mo-ozet' }), svgK = el('div', {}); svgK.innerHTML = ozet(kok.clientWidth < 620 ? 2 : 5); svgK.firstChild.setAttribute('aria-label', 'Tellere konan kuşlar. ' + L.map(k => k.ad + ': ' + S[k.id].join(' ve ')).join(', ') + '.');
  f.append(svgK, el('figcaption', {}, [dug('dugme ikincil', function () { var g = el('div', {}); g.innerHTML = ozet(5); a.png(g.firstChild, 'melodinin-duygusu'); }, [a.ikon('image-down'), 'Resmi indir'])])); kok.append(f);
  a.bitir({ baslik: 'Kuşlar tellere kondu', metin: don ? don.in + ' ezgisi sende ' + kc(S[don.id]) + ' uyandırmıştı. ' + DO.buyuk(D[don.id].ne) + ' çalınca duyduğun şey ' + kc([D[don.id].d]) + ' oldu. Bir metni okurken de böyledir: sözler aynı kalsa da okuyuşun hızı ve sesi duyguyu değiştirebilir.' + SIRA : 'Bir ezginin duygusu yalnızca notalarda değil, onu nasıl duyduğunda da saklı. Bu ezgileri bir arkadaşına dinletirsen belki başka adlar koyar.' + SIRA, duygular: hep.slice(0, 4), not: 'Melodinin Duygusu: ' + L.map(k => k.ad + ': ' + kc(S[k.id]) + (D[k.id] ? ' (' + D[k.id].ne + ' çalınca ' + kc([D[k.id].d]) + ')' : '')).join('; ') + '.' });
  yaz(true);
 }
 sesCiz(); kusSec(kus); a.dinle(window, 'resize', olc);
 return function () { if (dur) dur(); };
 }
});
