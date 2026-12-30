// MİNNET KAVANOZU — küçük teşekkürler yazılır, katlanır, kavanoza düşer; dokununca eski bir kâğıt açılır.
// Kâğıt türleri: her rengin kendi deseni ve adı vardır (renk tek başına bilgi taşımaz).
var KAGIT = [
  { ad: 'Çizgili sarı', on: '#ffe08a', arka: '#eabf55', cizgi: '#b98a22', desen: '<path d="M-11-6h22M-11 0h22M-11 6h22"/>' },
  { ad: 'Kareli mavi', on: '#b1d8f7', arka: '#7fb4de', cizgi: '#4a84b3', desen: '<path d="M-11-5h22M-11 5h22M-5-11v22M5-11v22"/>' },
  { ad: 'Noktalı pembe', on: '#fac3d5', arka: '#e795b0', cizgi: '#b95c7d', desen: '<path stroke-width="3.2" stroke-linecap="round" d="M-8-7h0M1-7h0M-4 0h0M6 0h0M-8 7h0M1 7h0"/>' },
  { ad: 'Düz yeşil', on: '#bde5b7', arka: '#8cc487', cizgi: '#549150', desen: '' },
  { ad: 'Verev turuncu', on: '#ffc89f', arka: '#ec9f68', cizgi: '#b96a32', desen: '<path d="M-11 3l14-14M-9 11l20-20M3 11l8-8"/>' },
  { ad: 'Dalgalı leylak', on: '#d6caf5', arka: '#ab9ade', cizgi: '#7562b3', desen: '<path d="M-12-4q3-4 6 0t6 0 6 0 6 0M-12 5q3-4 6 0t6 0 6 0 6 0"/>' }
];
// Katlanmış kâğıt; yaklaşık 20 birim yarıçaplı bir dairenin içine çizilir. sekil: 0 zarf, 1 dörde katlı, 2 üçgen
function kagitCiz(renk, sekil) {
  var k = KAGIT[renk] || KAGIT[0], desen = '<g fill="none" stroke="' + k.cizgi + '" stroke-width="1.3" opacity=".5">' + k.desen + '</g>', kenar = ' stroke="' + k.cizgi + '" stroke-width="1" stroke-linejoin="round"';
  if (sekil === 0) return '<path d="M-17-14L16-16L18 14L-16 16Z" fill="' + k.on + '"' + kenar + '/>' + desen + '<path d="M-17-14L16-16L2 3Z" fill="' + k.arka + '"' + kenar + '/>';
  if (sekil === 1) return '<path d="M-13-17L18-13L16 17L-15 14Z" fill="' + k.arka + '"' + kenar + '/><path d="M-17-13L13-15L15 13L-15 16Z" fill="' + k.on + '"' + kenar + '/>' + desen + '<path d="M-1-14L0 14.5" fill="none" stroke="' + k.cizgi + '" stroke-width="1" opacity=".7"/>';
  return '<path d="M-20 14L20 15L1-19Z" fill="' + k.on + '"' + kenar + '/><path d="M-20 14L1-19L4 15Z" fill="' + k.arka + '"' + kenar + '/><path d="M9 3l5 8M7-3l0 0" stroke="' + k.cizgi + '" stroke-width="1.3" opacity=".6"/>';
}
function kagitKoy(x, y, aci, renk, sekil, olcek) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + aci + ') scale(' + (olcek || 1) + ')">' + kagitCiz(renk, sekil) + '</g>'; }

/* ---------- Sahne: akşam penceresi, pervaz ve kavanoz ---------- */
// Kavanozun dış hatları; çarpışma çeperi (CEPER) bunun iç yüzüdür
var CAM = 'M130 112V132Q130 146 114 156Q88 172 88 204V362Q88 402 128 402H272Q312 402 312 362V204Q312 172 286 156Q270 146 270 132V112Z';
var CEPER = [[134, 60], [134, 134], [118, 158], [95, 182], [92, 206], [92, 360], [100, 382], [128, 397], [272, 397], [300, 382], [308, 360], [308, 206], [305, 182], [282, 158], [266, 134], [266, 60]];
var SAKSI = '<path d="M45 350C40 318 44 300 50 284M46 338C30 330 22 316 20 298M46 330C62 322 70 306 72 292" fill="none" stroke="#3f7a52" stroke-width="3.5" stroke-linecap="round"/><g fill="#5fa56d"><path d="M50 288C36 276 38 258 50 248C62 260 62 276 50 288Z"/><path d="M20 302C6 296 2 282 8 270C22 274 28 288 20 302Z"/><path d="M72 296C62 284 66 268 78 262C88 274 86 288 72 296Z"/></g><g fill="#7dbd83"><path d="M44 322C30 324 20 316 18 306C32 302 42 310 44 322Z"/><path d="M48 312C60 312 68 304 68 294C56 292 48 300 48 312Z"/></g><path d="M20 352H72L66 402H26Z" fill="#c4714b"/><path d="M16 342H76V356H16Z" fill="#d98a61"/><path d="M58 356H72L66 402H54Z" fill="#a95b39"/>';
var KAVANOZ_ARKA = '<ellipse cx="200" cy="404" rx="128" ry="9" fill="#2c1a10" opacity=".35"/><path d="' + CAM + '" fill="#dff3f5" opacity=".2"/><ellipse cx="200" cy="112" rx="72" ry="9" fill="#dff3f5" opacity=".25"/>';
var KAVANOZ_ON = '<path d="' + CAM + '" fill="none" stroke="#eefafa" stroke-width="4" opacity=".85"/><path d="M104 214V350" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".5"/><path d="M104 192Q106 180 116 172" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/><path d="M298 232V318" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".4"/>' +
  '<path d="M124 106H276Q280 106 280 112T276 118H124Q120 118 120 112T124 106Z" fill="#eefafa" opacity=".9"/>' +
  '<path d="M129 134Q200 146 271 134" fill="none" stroke="#c99a5b" stroke-width="5"/><path d="M129 139Q200 151 271 139" fill="none" stroke="#e0b87c" stroke-width="3"/>' +
  '<path d="M248 141Q258 152 256 164M248 141q-12 2-14 10 10 4 14-10ZM248 141q10-4 14 2-6 8-14-2Z" fill="none" stroke="#e0b87c" stroke-width="2.5"/>' +
  '<g transform="rotate(9 256 164)"><path d="M243 172L256 162L269 172V204H243Z" fill="#f6ead0" stroke="#c9ad7c" stroke-width="1.5" stroke-linejoin="round"/><circle cx="256" cy="170" r="2.2" fill="#8a6a3a"/><path d="M256 199V180M256 192C249 192 246 187 247 183C253 183 256 187 256 192ZM256 187C262 187 265 183 264 179C259 179 256 182 256 187Z" fill="#6fa673" stroke="#4d8154" stroke-width="1.2"/></g>';
function yildiz(l) { return '<g fill="#fff3cf">' + l.map(function (y) { return '<circle cx="' + y[0] + '" cy="' + y[1] + '" r="' + y[2] + '"/>'; }).join('') + '</g>'; }
function pencere(id) {
  return '<rect width="400" height="440" fill="#314f57"/><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2c58"/><stop offset=".6" stop-color="#4c5a8c"/><stop offset="1" stop-color="#d99a7c"/></linearGradient></defs>' +
    '<path d="M22 0H378V372H22Z" fill="#6d4630"/><path d="M34 0H366V372H34Z" fill="url(#' + id + ')"/>' + yildiz([[62, 60, 1.6], [104, 28, 1.2], [150, 74, 1.4], [236, 40, 1.3], [346, 122, 1.5], [78, 132, 1.2], [262, 92, 1], [186, 22, 1.5]]) +
    '<path d="M318 80A24 24 0 1 0 334 122A19 19 0 1 1 318 80Z" fill="#fff0c4"/>' +
    '<path d="M44 196Q76 184 108 196Q98 226 76 238Q56 226 44 196Z" fill="#4a3f63"/><path d="M42 196Q76 180 110 196Q76 206 42 196Z" fill="#5d8f77"/><path d="M66 190V176M66 180q-8-2-8-10 8-8 16 0 0 8-8 10Z" fill="#7dbd83" stroke="#4d6b52" stroke-width="1.5"/>' +
    '<path d="M34 330Q80 296 130 322T236 312T366 326V372H34Z" fill="#37446b"/><path d="M34 350Q96 326 160 346T290 340T366 350V372H34Z" fill="#2a3557"/>' +
    '<path d="M196 0H204V372H196Z" fill="#7d5239"/><path d="M34 148H366V156H34Z" fill="#7d5239"/>' +
    '<path d="M0 0H64Q60 120 26 208Q14 252 18 372H0Z" fill="#b8533f"/><path d="M0 0H20Q22 130 8 230V372H0ZM42 0H52Q48 120 18 206Q38 110 42 0Z" fill="#96402f"/>' +
    '<path d="M400 0H336Q340 120 374 208Q386 252 382 372H400Z" fill="#b8533f"/><path d="M400 0H380Q378 130 392 230V372H400ZM358 0H348Q352 120 382 206Q362 110 358 0Z" fill="#96402f"/>' +
    '<path d="M0 372H400V414H0Z" fill="#b07a4c"/><path d="M0 372H400V378H0Z" fill="#cb9663"/><path d="M0 414H400V440H0Z" fill="#7d5239"/><path d="M20 390H88M320 396H384M330 386H352M6 402H40" stroke="#94613a" stroke-width="2" stroke-linecap="round"/>';
}
// Pervazın sağında kapak ve kalem
var ESYA = '<g transform="rotate(-14 352 366)"><ellipse cx="352" cy="366" rx="25" ry="34" fill="#a8743f"/><ellipse cx="348" cy="365" rx="22" ry="31" fill="#d7a765"/><ellipse cx="348" cy="365" rx="14" ry="21" fill="none" stroke="#b98549" stroke-width="2"/></g><g transform="rotate(-5 340 410)"><path d="M304 406H362V413H304Z" fill="#3f8f86"/><path d="M304 406L292 409.5L304 413Z" fill="#f1d5a8"/><path d="M296 408.3L292 409.5L296 410.7Z" fill="#2e2a24"/><path d="M362 406H370V413H362Z" fill="#e795b0"/></g>';
var KAPAK = '<svg viewBox="0 0 320 180"><svg width="320" height="180" viewBox="0 172 400 225">' + pencere('mkk-g') + '</svg>' + yildiz([[70, 18, 1.3], [104, 34, 1], [206, 14, 1.2], [226, 48, 1]]) + '<path d="M262 14A15 15 0 1 0 272 40A12 12 0 1 1 262 14Z" fill="#fff0c4"/><g transform="translate(20 9) scale(.41)">' + SAKSI + '</g><g transform="translate(160 6) scale(.41)">' + ESYA + '</g><g transform="translate(78 -.5) scale(.41)">' + KAVANOZ_ARKA +
  [[116, 372, 12, 0, 0], [156, 378, -20, 1, 1], [198, 374, 30, 2, 2], [240, 378, -8, 3, 0], [282, 370, 24, 4, 1], [136, 338, 40, 5, 1], [178, 340, -12, 3, 2], [220, 340, 16, 0, 1], [262, 338, -34, 2, 0], [118, 304, -18, 4, 0], [158, 300, 24, 1, 0], [202, 304, -40, 5, 0], [246, 302, 10, 1, 2], [284, 318, 60, 0, 2], [182, 268, 14, 2, 1], [226, 268, -22, 4, 2]].map(function (k) { return kagitKoy(k[0], k[1], k[2], k[3], k[4], 1.15); }).join('') + KAVANOZ_ON + kagitKoy(200, 62, -18, 0, 0, 1.25) + '</g>' +
  '<path d="M152 6q-3-3-1-6M166 5q3-2 2-5" fill="none" stroke="#fff3cf" stroke-width="1.6" stroke-linecap="round" opacity=".8"/></svg>';

/* ---------- İpuçları: [soru, cümle başı]; d: kapanışta önerilen duygu sözcüğü ---------- */
var TUR = [
  { id: 'insan', ad: 'Bir insana', d: 'Şefkat', ip: [
    ['Bu hafta seni bekleyen ya da sana yer açan biri oldu mu?', 'Beni beklediğin için teşekkürler, '],
    ['Günü kolaylaştıran ama adını pek anmadığın biri var mı? Servis şoförü, kantindeki görevli, bir komşu olabilir.', 'Belki farkında değilsin ama '],
    ['Seni sözünü kesmeden dinleyen biri aklına geliyor mu?', 'Beni dinlediğinde '],
    ['Biri sana bir şey öğretti mi? Küçücük bir püf noktası da olur.', 'Senden öğrendiğim '],
    ['Sen söylemeden neye ihtiyacın olduğunu anlayan biri oldu mu?', 'Ben söylemeden '],
    ['Son zamanlarda seni kim güldürdü?', 'Beni güldürdüğün an '],
    ['Uzakta olan ama aklından geçen biri var mı?', 'Uzaktasın ama '],
    ['Anlamadığın bir konuyu sana sabırla anlatan biri oldu mu?', 'Bana bir kez daha anlattığın için '],
    ['Takımda, oyunda ya da grup çalışmasında sana güvenen biri oldu mu?', 'Bana güvendiğinde '],
    ['Zor bir günde yanında duran biri oldu mu? Hiçbir şey söylememiş bile olabilir.', 'Yanımda durduğun için ']] },
  { id: 'canli', ad: 'Bir hayvana, bitkiye', d: 'Şefkat', ip: [
    ['Sokağında sık sık karşılaştığın bir hayvan var mı?', 'Seni kapının önünde görünce '],
    ['Gölgesinde durduğun bir ağaç geliyor mu aklına?', 'Gölgen için teşekkürler, '],
    ['Evde ya da sınıfta büyüyen bir bitkide neyi fark ettin?', 'Yeni yaprağını görünce '],
    ['Bir kuş sesi, bir kedi mırıltısı: Bugün ne duydun?', 'Sesini duyunca '],
    ['Yanındayken kendin gibi olduğun bir hayvan var mı?', 'Senin yanında '],
    ['Bu mevsimde doğada en çok neyi seviyorsun?', 'Bu mevsimde '],
    ['Balkonda, pencerede ya da yol kenarında gözüne çarpan bir çiçek oldu mu?', 'Seni fark edince ']] },
  { id: 'yer', ad: 'Bir yere', d: 'Rahatlama', ip: [
    ['Kendini rahat hissettiğin bir köşe var mı?', 'Bu köşede '],
    ['Her gün geçtiğin yolda hoşuna giden ne var?', 'Her sabah yolda '],
    ['Yağmurdan, soğuktan ya da kalabalıktan kaçıp sığındığın bir yer oldu mu?', 'İyi ki oradaydın, çünkü '],
    ['Okulda, parkta ya da kütüphanede en sevdiğin yer neresi?', 'Orada otururken '],
    ['Özlediğin bir yer var mı?', 'Orayı düşününce '],
    ['Kapısından girince omuzlarının gevşediği bir yer var mı?', 'İçeri girince '],
    ['Arkadaşlarınla buluştuğun bir yer aklına geliyor mu?', 'Orada buluştuğumuzda ']] },
  { id: 'esya', ad: 'Bir eşyaya', d: 'Sevinç', ip: [
    ['Eskimiş ama hâlâ işini gören bir eşyan var mı?', 'Biraz eskidin ama '],
    ['Çantanda olduğunu bilmek seni rahatlatan bir şey var mı?', 'Çantamda olduğunu bilmek '],
    ['Bir kitap ya da defter sana ne zaman iyi geldi?', 'Sayfalarını açınca '],
    ['Birinden sana gelen bir eşya kimi hatırlatıyor?', 'Seni her gördüğümde '],
    ['Ortada olmayınca değerini anladığın bir eşya oldu mu?', 'Sen olmayınca '],
    ['Soğukta ya da yağmurda seni koruyan bir giysin var mı?', 'Seni giyince '],
    ['Bir şarkı, bir oyun ya da bir film sana ne zaman iyi geldi?', 'Seni açtığımda ']] },
  { id: 'an', ad: 'Küçük bir ana', d: 'Sevinç', ip: [
    ['Bugün yüzünün gevşediği bir an oldu mu? Bir saniyelik bile olabilir.', 'Bir an durdum ve '],
    ['Beklediğinden kolay geçen bir şey var mı?', 'Zor olacak sanıyordum ama '],
    ['Bugün gökyüzünde, camda ya da duvarda gözüne ne takıldı?', 'Başımı kaldırınca '],
    ['Bugün hangi koku sana iyi geldi?', 'Kokuyu alınca '],
    ['Bugün duyduğun hoş bir söz ya da ses neydi?', 'Kulağımda kalan '],
    ['En son neye güldün?', 'Gülmeye başladık, çünkü '],
    ['Bugün yediğin ya da içtiğin şeylerden hangisi sana iyi geldi?', 'İlk lokmada '],
    ['Bugün kimse seni aceleye getirmeden yaptığın bir şey oldu mu?', 'Acele etmeden '],
    ['Bu hafta “İyi ki oldu.” dediğin bir an var mı?', 'İyi ki ']] },
  { id: 'kendim', ad: 'Kendime', d: 'Gurur', ip: [
    ['Zor gelse de denediğin bir şey oldu mu?', 'Denediğim için '],
    ['Kimse görmeden yaptığın bir iyilik var mı?', 'Kimse görmedi ama '],
    ['Ne zaman kendine mola verdin?', 'Kendime izin verdim ve '],
    ['“Hayır” ya da “Yardım eder misin?” diyebildiğin bir an oldu mu?', 'Söyleyebildiğim için '],
    ['Bugün kendine hangi konuda biraz daha yumuşak davrandın?', 'Kendime kızmak yerine '],
    ['Yarım bıraktığın bir şeye geri döndün mü?', 'Yeniden başladım, çünkü '],
    ['Yanlış yaptığını fark edip düzelttiğin bir an oldu mu?', 'Fark edip düzelttiğim için ']] }
];
var EN_COK = 80, EN_UZUN = 180;
function rast(n) { return Math.floor(Math.random() * n); }

DO.atolye.ekle({
  id: 'minnet-kavanozu', ad: 'Minnet Kavanozu', oda: 'uret', ikon: 'heart', sure: '2 dk', sira: 7, kapak: KAPAK,
  ozet: 'Küçük bir teşekkür yaz, katla, kavanoza bırak. Sonra açar okursun.',
  kur: function (kok, a) {
    var el = a.el, kayit = a.yukle({ k: [] }), kagitlar = kayit && Array.isArray(kayit.k) ? kayit.k.filter(function (k) { return k && typeof k.m === 'string'; }) : [];
    var renk = rast(KAGIT.length), tur = TUR.find(function (t) { return kayit && t.id === kayit.tt; }) || TUR[4], ipSira = {}, mesgul = false, acikK = null, sonCekilen = null, buGun = [], buTur = [], okunan = 0, silinen = null;
    TUR.forEach(function (t) { ipSira[t.id] = rast(t.ip.length); });
    // Yarım kalan yazı (tas) ve seçili tür (tt) de saklanır; etkinlik yanlışlıkla kapanırsa kaybolmaz
    function sakla() { if (a.kaydet({ k: kagitlar, tas: alan.value.slice(0, EN_UZUN), tt: tur.id }) === false) a.bildir('Kâğıtlar kaydedilemedi. Tarayıcının kayıt izni kapalı olabilir.'); }
    function tarih(z) { return new Date(z).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }); }
    function once(z) { var g = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(z).setHours(0, 0, 0, 0)) / 864e5); return g < 1 ? '' : g === 1 ? ' (dün)' : g < 7 ? ' (' + g + ' gün önce)' : g < 60 ? ' (' + Math.floor(g / 7) + ' hafta önce)' : g < 365 ? ' (' + Math.floor(g / 30) + ' ay önce)' : ' (bir yıldan uzun süre önce)'; }
    function turAdi(id) { var t = TUR.find(function (x) { return x.id === id; }); return t ? t.ad : ''; }

    /* ----- İskelet ----- */
    kok.append(el('p', { class: 'giris' }, 'Bugün sana iyi gelen küçük bir şeyi yaz, katla, kavanoza bırak. Büyük olması gerekmez: Sıcak bir simit de olur, sana ayrılan bir yer de.'));
    var sahne = el('div', { class: 'mk-sahne' });
    sahne.innerHTML = '<svg viewBox="0 0 400 440" preserveAspectRatio="xMidYMax slice" role="img">' + pencere('mk-g') + SAKSI + ESYA + '<g class="mk-kavanoz">' + KAVANOZ_ARKA + '<g class="mk-kagitlar"></g>' + KAVANOZ_ON + '</g></svg>';
    var svg = sahne.querySelector('svg'), kavanoz = sahne.querySelector('.mk-kavanoz'), kat = sahne.querySelector('.mk-kagitlar');
    var durum = el('p', { class: 'mk-durum', role: 'status' });
    var geriAl = el('button', { type: 'button', class: 'dugme sade', hidden: true, onclick: geriKoy }, [a.ikon('undo-2'), 'Geri al']);
    var cekD = el('button', { type: 'button', class: 'dugme ikincil', onclick: cek }, [a.ikon('hand'), 'Bir kâğıt çek']);
    var sallaD = el('button', { type: 'button', class: 'dugme ikincil', onclick: salla }, [a.ikon('shuffle'), 'Kavanozu salla']);
    var sol = el('div', { class: 'mk-sol' }, [sahne, el('div', { class: 'mk-durum-satir' }, [durum, geriAl]), el('div', { class: 'at-dugmeler mk-orta' }, [cekD, sallaD])]);

    /* ----- Yazma tarafı ----- */
    var soru = el('p', { class: 'mk-soru', 'aria-live': 'polite' });
    var turler = el('fieldset', { class: 'mk-turler' }, [el('legend', {}, 'Teşekkürün kime ya da neye?'), el('div', { class: 'mk-cipler' }, TUR.map(function (t) {
      return el('label', {}, [el('input', { type: 'radio', name: 'mk-tur', value: t.id, checked: t === tur, onchange: function () { tur = t; ipucu(0); sakla(); } }), el('span', {}, t.ad)]);
    }))]);
    var alan = el('textarea', { class: 'mk-alan', maxlength: EN_UZUN, rows: 4, placeholder: 'Bir sözcük de yeter.', 'aria-label': 'Kâğıdına yaz', 'aria-describedby': 'mk-kalan', 'aria-keyshortcuts': 'Control+Enter', oninput: function () { kalan(); sakla(); },
      onkeydown: function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); birak(false); } } });
    var kalanY = el('span', { class: 'mk-kalan', id: 'mk-kalan' });
    var kagit = el('label', { class: 'mk-kagit' }, [el('span', { class: 'mk-kagit-ad' }, 'Kâğıdına yaz'), alan, kalanY]);
    var renkAd = el('span', {}), renkler = el('fieldset', { class: 'mk-renkler' }, [el('legend', {}, ['Kâğıt: ', renkAd]), el('div', {}, KAGIT.map(function (k, i) {
      return el('label', { class: 'mk-r' + i }, [el('input', { type: 'radio', name: 'mk-renk', value: i, checked: i === renk, 'aria-label': k.ad, onchange: function () { renk = i; renkle(); } }), a.ikon('check')]);
    }))]);
    var at = el('button', { type: 'button', class: 'dugme', title: 'Kısayol: Ctrl + Enter', onclick: function () { birak(false); } }, 'Katla ve kavanoza at');
    var zor = el('div', { class: 'not mk-zor', hidden: true, tabindex: '-1' }, [
      el('p', {}, 'Zorunda değilsin. Bazı günler teşekkür edecek bir şey bulunmaz, bu da o günün gerçeği. Minnet duymak, seni üzen şeyi yok saymak değildir; seni inciten birine teşekkür borcun da yok.'),
      el('p', {}, 'Ağır gelen bir şey varsa bunu güvendiğin bir yetişkinle konuşabilirsin. Kavanoz ise bekler.'),
      el('div', { class: 'at-dugmeler' }, [el('button', { type: 'button', class: 'dugme ikincil mk-bos', onclick: function () { birak(true); } }, 'Boş bir kâğıt at'), el('button', { type: 'button', class: 'dugme sade', onclick: function () { zorAc(false); } }, 'Kapat')])]);
    var zorD = el('button', { type: 'button', class: 'dugme sade', 'aria-expanded': 'false', onclick: function () { zorAc(zor.hidden); } }, 'Bugün içimden gelmiyor');
    var sag = el('div', { class: 'mk-sag' }, [turler,
      el('div', { class: 'mk-ipucu' }, [soru, el('div', { class: 'at-dugmeler' }, [el('button', { type: 'button', class: 'dugme sade mk-ince', onclick: cumleBasi }, [a.ikon('pencil'), 'Cümleyi başlat']), el('button', { type: 'button', class: 'dugme sade mk-ince', onclick: function () { ipucu(1); } }, 'Başka soru')])]),
      el('div', { class: 'mk-yaz' }, kagit), renkler, el('div', { class: 'at-dugmeler' }, [at, zorD]), zor]);

    /* ----- Liste ----- */
    var listeU = el('ul', { class: 'mk-liste' }), ozetS = el('summary', {}), bosD = el('div', { class: 'at-dugmeler' });
    var listeD = el('details', { class: 'mk-kutu' }, [ozetS, listeU, bosD]);
    kok.append(el('div', { class: 'mk-masa' }, [sol, sag]), listeD,
      el('p', { class: 'kucuk soluk' }, 'Kâğıtlar yalnızca bu cihazda, bu tarayıcıda durur; tarayıcı verileri temizlenirse silinir. Ortak bir bilgisayardaysan özel bilgilerini yazma.'),
      el('div', { class: 'at-dugmeler' }, el('button', { type: 'button', class: 'dugme ikincil mk-bitir', onclick: bitir }, 'Bugünlük bu kadar')));
    a.guvenli(alan);

    /* ----- Kavanoz fiziği: her kâğıt, içi kâğıt çizili bir daire gibi yuvarlanır ----- */
    var cisim = [], R = 20, dongu = null, durgun = 0, sallanti = 0, tik = 0;
    function yaricap() { return Math.min(20, Math.sqrt(30000 / (Math.PI * Math.max(1, kagitlar.length)))); }
    function cisimEkle(k, x, y, vy) {
      var g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = kagitCiz(k.r, k.z % 3); kat.append(g);
      var c = { k: k, g: g, x: x, y: y, ox: x, oy: y, vx: (Math.random() - .5) * 30, vy: vy || 0, aci: rast(360), w: (Math.random() - .5) * 200, ic: y > 170 }; cisim.push(c); return c;
    }
    function cisimAl(k) { cisim = cisim.filter(function (c) { if (c.k !== k) return true; c.g.remove(); return false; }); }
    function ceper(c) {
      for (var i = 0; i < CEPER.length - 1; i++) {
        var p = CEPER[i], q = CEPER[i + 1], ux = q[0] - p[0], uy = q[1] - p[1], L = Math.sqrt(ux * ux + uy * uy), t = Math.max(0, Math.min(1, ((c.x - p[0]) * ux + (c.y - p[1]) * uy) / (L * L)));
        // Çeper sol üstten aşağı, sağ üste doğru gider; iç yüz normali (uy, -ux)
        var nx = uy / L, ny = -ux / L, dx = c.x - p[0] - ux * t, dy = c.y - p[1] - uy * t, d = Math.sqrt(dx * dx + dy * dy), ic = dx * nx + dy * ny;
        if (t > 0 && t < 1) { if (ic < R && ic > -R) { c.x += nx * (R - ic); c.y += ny * (R - ic); surt(c, nx, ny); } }
        else if (d < R && d > .001 && ic >= 0) { c.x += dx / d * (R - d); c.y += dy / d * (R - d); }
      }
      if (c.ic && c.y < 150 + R) c.y = 150 + R;
      c.x = Math.max(92 + R, Math.min(308 - R, c.x)); c.y = Math.min(397 - R, c.y);
    }
    function surt(c, nx, ny) { var tx = -ny, ty = nx, s = ((c.x - c.ox) * tx + (c.y - c.oy) * ty) * .18; c.x -= tx * s; c.y -= ty * s; }
    function adim(dt) {
      var i, j, n = cisim.length, h = dt / 4, enHizli = 0;
      for (var s = 0; s < 4; s++) {
        for (i = 0; i < n; i++) { var c = cisim[i]; c.vy += 900 * h; c.ox = c.x; c.oy = c.y; c.x += c.vx * h; c.y += c.vy * h; }
        for (var y = 0; y < 3; y++) {
          for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
            var A = cisim[i], B = cisim[j], dx = B.x - A.x, dy = B.y - A.y, d2 = dx * dx + dy * dy, m = R * 1.85;
            if (d2 < m * m) { var d = Math.sqrt(d2) || .01, it = (m - d) / 2; dx = dx / d * it; dy = dy / d * it; A.x -= dx; A.y -= dy; B.x += dx; B.y += dy; var fx = ((A.x - A.ox) - (B.x - B.ox)) * .05, fy = ((A.y - A.oy) - (B.y - B.oy)) * .05; A.x -= fx; B.x += fx; A.y -= fy; B.y += fy; }
          }
          for (i = 0; i < n; i++) ceper(cisim[i]);
        }
        for (i = 0; i < n; i++) {
          var k = cisim[i]; k.vx = (k.x - k.ox) / h * .992; k.vy = (k.y - k.oy) / h * .992; var v = Math.sqrt(k.vx * k.vx + k.vy * k.vy); if (v > 700) { k.vx *= 700 / v; k.vy *= 700 / v; }
          if (!k.ic && k.y > 172) { k.ic = true; if (k.ses) { k.ses = false; a.nota(1046, .5, { guc: .035 }); a.nota(1568, .35, { guc: .02, gecik: .03 }); } }
          k.w += (k.vx / R * 57 * .7 - k.w) * .12; if (v < 14) k.w *= .7; k.aci += k.w * h; enHizli = Math.max(enHizli, v);
        }
      }
      return enHizli;
    }
    function ciz() { cisim.forEach(function (c) { c.g.setAttribute('transform', 'translate(' + c.x.toFixed(1) + ' ' + c.y.toFixed(1) + ') rotate(' + c.aci.toFixed(1) + ') scale(' + (R / 20 * 1.08).toFixed(3) + ')'); }); }
    function oturt() { for (var i = 0; i < 260; i++) if (adim(1 / 60) < 12 && i > 40) break; ciz(); }
    function calistir() {
      durgun = 0; if (a.sakin) { oturt(); return; } if (dongu) return;
      dongu = a.kare(function (t, dt) {
        if (sallanti > 0) {
          sallanti -= dt; tik -= dt; kavanoz.setAttribute('transform', 'rotate(' + (Math.sin(sallanti * 26) * 4 * Math.min(1, sallanti * 2.5)).toFixed(2) + ' 200 402)');
          if (tik <= 0) { tik = .13; cisim.forEach(function (c) { c.vx += (Math.random() - .5) * 520; c.vy -= 120 + Math.random() * 330; }); a.nota(900 + rast(500), .12, { guc: .018, tur: 'triangle' }); }
          if (sallanti <= 0) kavanoz.removeAttribute('transform');
        }
        var v = adim(Math.min(dt || 1 / 60, 1 / 30)); ciz(); durgun = v < 16 && sallanti <= 0 ? durgun + 1 : 0;
        if (durgun > 24) { dongu = null; return false; }
      });
    }
    function dusur(k) { R = yaricap(); var c = cisimEkle(k, 200 + (Math.random() - .5) * 40, a.sakin ? 190 : 78, a.sakin ? 0 : 60); c.ses = !a.sakin; calistir(); }
    function doldur() { cisim = []; kat.replaceChildren(); R = yaricap(); var s = 0, en = Math.max(1, Math.floor(200 / (R * 2.05))); kagitlar.forEach(function (k) { cisimEkle(k, 100 + R + (s % en) * R * 2.05 + rast(5), 385 - R - Math.floor(s / en) * R * 1.7); s++; }); oturt(); }

    /* ----- Yazma, katlama, bırakma ----- */
    function kalan() { var n = EN_UZUN - alan.value.length; kalanY.textContent = n <= 40 ? n + ' harflik yer kaldı' : ''; }
    function renkle() { renkAd.textContent = KAGIT[renk].ad; kagit.className = 'mk-kagit mk-r' + renk; }
    function ipucu(ileri) { ipSira[tur.id] = (ipSira[tur.id] + ileri) % tur.ip.length; soru.textContent = tur.ip[ipSira[tur.id]][0]; }
    function cumleBasi() { var b = tur.ip[ipSira[tur.id]][1], once = alan.value.replace(/\s+$/, ''); if ((once ? once + ' ' : '').length + b.length <= EN_UZUN) alan.value = (once ? once + ' ' : '') + b; alan.dispatchEvent(new Event('input', { bubbles: true })); alan.focus(); alan.setSelectionRange(alan.value.length, alan.value.length); }
    function zorAc(v) { zor.hidden = !v; zorD.setAttribute('aria-expanded', String(v)); if (v) { zor.focus({ preventScroll: true }); zor.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' }); } else zorD.focus(); }
    function birak(bos) {
      if (mesgul) return; var m = bos ? '' : alan.value.trim();
      if (!bos && !m) { a.bildir('Kâğıt henüz boş. Bir sözcük bile yeter.'); alan.focus(); return; }
      if (kagitlar.length >= EN_COK) { a.bildir('Kavanoz ağzına kadar dolu. Listeden birkaç kâğıt çıkarırsan yer açılır.'); listeD.open = true; return; }
      if (acikK) katla(true);
      var k = { m: m, t: bos ? '' : tur.id, r: renk, z: Date.now() }; kagitlar.push(k); if (m) { buGun.push(m); buTur.push(tur); } silinen = null; sakla(); mesgul = true;
      if (bos) { zor.hidden = true; zorD.setAttribute('aria-expanded', 'false'); at.focus({ preventScroll: true }); }
      function indi() {
        mesgul = false; dusur(k);
        yenile(bos ? 'Boş kâğıt da kavanozda. Bugünden bir iz olarak durabilir.' : ['Kâğıdın kavanozda.', 'Yerini buldu. İstersen bir tane daha yaz.', 'Orada duruyor. Canın isteyince açıp okursun.'][kagitlar.length % 3]);
      }
      if (a.sakin || !kagit.animate) { if (!bos) temizleAlan(); sahne.scrollIntoView({ block: 'nearest' }); indi(); } else ucur(m, indi, bos);
    }
    function temizleAlan() { alan.value = ''; kalan(); sakla(); renk = (renk + 1 + rast(KAGIT.length - 1)) % KAGIT.length; renkler.querySelectorAll('input')[renk].checked = true; renkle(); ipucu(1); }
    // Kâğıdın bir kopyası önce alttan, sonra yandan katlanır; ardından kavanozun ağzına uçar
    function ucur(metin, bitti, bos) {
      var r = kagit.getBoundingClientRect(), o = kok.getBoundingClientRect(), G = r.width, Y = r.height;
      function parca(s, x, y, g, h) { return el('div', { class: s + ' mk-r' + renk, style: 'left:' + x + 'px;top:' + y + 'px;width:' + g + 'px;height:' + h + 'px' }); }
      var kap = el('div', { class: 'mk-ucan', 'aria-hidden': 'true', style: 'left:' + (r.left - o.left) + 'px;top:' + (r.top - o.top) + 'px;width:' + G + 'px;height:' + Y + 'px' });
      var ust = parca('mk-yuz', 0, 0, G, Y / 2), alt = parca('mk-yuz', 0, Y / 2, G, Y / 2); [ust, alt].forEach(function (p, i) { p.append(el('span', { style: 'top:' + (i ? 44 - Y / 2 : 44) + 'px' }, metin)); });
      alt.style.transformOrigin = '50% 0'; kap.append(ust, alt); kok.append(kap); if (!bos) temizleAlan(); kagit.classList.add('mk-bekle');
      a.nota(180, .16, { guc: .03, tur: 'triangle' });
      alt.animate([{ transform: 'perspective(900px) rotateX(0)' }, { transform: 'perspective(900px) rotateX(179deg)', filter: 'brightness(.94)' }], { duration: 380, easing: 'ease-in-out', fill: 'forwards' }); alt.firstChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, fill: 'forwards' });
      a.sonra(function () {
        var s = parca('mk-yuz', 0, 0, G / 2, Y / 2), g = parca('mk-yuz mk-arka', G / 2, 0, G / 2, Y / 2); g.style.transformOrigin = '0 50%'; kap.replaceChildren(s, g); a.nota(210, .14, { guc: .03, tur: 'triangle' });
        g.animate([{ transform: 'perspective(900px) rotateY(0)' }, { transform: 'perspective(900px) rotateY(-179deg)' }], { duration: 300, easing: 'ease-in-out', fill: 'forwards' });
      }, 390);
      a.sonra(function () {
        sahne.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); kagit.classList.remove('mk-bekle');
        var p = svg.createSVGPoint(); p.x = 200; p.y = 74; p = p.matrixTransform(svg.getScreenCTM()); var k = kap.getBoundingClientRect(), dx = p.x - (k.left + G / 4), dy = p.y - (k.top + Y / 4), birim = svg.getScreenCTM().a, sx = 34 * birim / (G / 2), sy = 32 * birim / (Y / 2);
        kap.style.transformOrigin = G / 4 + 'px ' + Y / 4 + 'px';
        kap.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(' + dx * .55 + 'px,' + (Math.min(dy, 0) - 40) + 'px) rotate(-14deg) scale(' + (sx + .25) + ',' + (sy + .25) + ')', offset: .6 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(8deg) scale(' + sx + ',' + sy + ')' }], { duration: 620, easing: 'ease-in-out', fill: 'forwards' });
      }, 710);
      a.sonra(function () { kap.remove(); bitti(); }, 1320);
    }

    /* ----- Açma, çıkarma ----- */
    function cek() { var l = kagitlar.filter(function (k) { return k !== sonCekilen && k !== acikK; }); if (!l.length) l = kagitlar.filter(function (k) { return k !== acikK; }); if (l.length) ac(l[rast(l.length)]); }
    var acikE = null, donus = null;
    function ac(k) {
      if (mesgul) return; if (acikK) katla(true); donus = document.activeElement; acikK = sonCekilen = k; okunan++; cisimAl(k); calistir(); a.nota(660, .3, { guc: .03 });
      acikE = el('div', { class: 'mk-acik', role: 'group', 'aria-label': 'Açılan kâğıt', onclick: function (e) { if (e.target === acikE) katla(); } }, el('div', { class: 'mk-kagit mk-okunan mk-r' + k.r, tabindex: '-1' }, [
        el('p', { class: 'mk-tarih' }, tarih(k.z) + once(k.z) + (k.t ? ' · ' + turAdi(k.t) : '')), k.m ? el('p', { class: 'mk-metin' }, k.m) : el('p', { class: 'mk-metin mk-soluk' }, 'Bu kâğıt boş. O gün yazmak istememiştin, kâğıt yine de burada.'),
        el('div', { class: 'mk-acik-d' }, [el('button', { type: 'button', class: 'mk-kd', onclick: function () { katla(); } }, 'Geri katla'), el('button', { type: 'button', class: 'mk-kd mk-cizgili', onclick: cikar }, [a.ikon('trash-2'), 'Çıkar'])])]));
      sahne.append(acikE); acikE.firstChild.focus({ preventScroll: true }); sahne.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' }); geriAl.hidden = true; durum.textContent = 'Bir kâğıt açıldı.';
    }
    function kapatAcik(odak) { if (acikE) acikE.remove(); acikE = null; acikK = null; if (odak) (donus && donus.isConnected && !donus.disabled && donus !== document.body ? donus : cekD.disabled ? alan : cekD).focus({ preventScroll: true }); }
    function katla(sessiz) { var k = acikK; if (!k) return; kapatAcik(!sessiz); dusur(k); if (!sessiz) yenile('Kâğıt yeniden kavanozda.'); }
    function cikar() { var k = acikK, i = kagitlar.indexOf(k); kagitlar.splice(i, 1); silinen = { l: [k], i: i }; sakla(); kapatAcik(false); yenile('Kâğıt kavanozdan çıkarıldı.'); geriAl.hidden = false; geriAl.focus({ preventScroll: true }); }
    function geriKoy() {
      if (!silinen) return; var s = silinen; silinen = null; s.l.forEach(function (k, j) { kagitlar.splice(s.i + j, 0, k); }); sakla();
      if (s.l.length === 1) dusur(s.l[0]); else doldur(); yenile(s.l.length === 1 ? 'Kâğıt yerine döndü.' : 'Kâğıtlar yerine döndü.'); cekD.focus({ preventScroll: true });
    }
    function bosalt() { if (acikK) katla(true); silinen = { l: kagitlar.splice(0), i: 0 }; sakla(); doldur(); yenile('Kavanoz boşaltıldı.'); geriAl.hidden = false; geriAl.focus(); }
    function salla() { if (a.sakin) { cisim.sort(function () { return Math.random() - .5; }).forEach(function (c, i) { c.x = 120 + (i * 53) % 160; c.y = 190 + (i * 37) % 170; c.aci = rast(360); c.vx = c.vy = 0; }); oturt(); durum.textContent = 'Kâğıtlar yer değiştirdi.'; return; } sallanti = .9; tik = 0; durum.textContent = 'Kâğıtlar karıştı. Hangisi üstte kaldı?'; calistir(); }
    a.dinle(svg, 'click', function (e) {
      if (mesgul || acikK) return; var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; p = p.matrixTransform(svg.getScreenCTM().inverse()); var en = null, u = R + 16;
      cisim.forEach(function (c) { var d = Math.hypot(c.x - p.x, c.y - p.y); if (d < u) { u = d; en = c; } }); if (en) ac(en.k);
    });
    a.dinle(kok, 'keydown', function (e) { if (e.key === 'Escape' && acikK) { e.preventDefault(); e.stopPropagation(); katla(); } });

    /* ----- Durum satırı ve liste ----- */
    function yenile(soz) {
      var n = kagitlar.length; geriAl.hidden = !silinen; durum.textContent = soz || (n ? 'Kavanozda ' + n + ' kâğıt var. Birine dokunursan açılır.' : 'Kavanoz şimdilik boş. İlk kâğıdı sen bırakabilirsin.');
      svg.setAttribute('aria-label', 'Akşam vakti pencere önünde bir cam kavanoz. ' + (n ? 'İçinde katlanmış ' + n + ' kâğıt var.' : 'İçi boş.')); cekD.disabled = sallaD.disabled = !n; sahne.classList.toggle('mk-dolu', !!n);
      listeD.hidden = !n; ozetS.textContent = 'Kâğıtları liste olarak gör (' + n + ')';
      var odakS = [].indexOf.call(listeU.querySelectorAll('button'), document.activeElement); // liste yeniden çizilince odak kaybolmasın
      listeU.replaceChildren.apply(listeU, kagitlar.slice().reverse().map(function (k) { return el('li', {}, el('button', { type: 'button', onclick: function () { ac(k); } }, [el('span', { class: 'mk-pul mk-r' + k.r, 'aria-hidden': 'true' }), el('span', { class: 'mk-satir' }, k.m || 'Boş kâğıt'), el('small', {}, tarih(k.z))])); }));
      if (odakS >= 0) { var ld = listeU.querySelectorAll('button'); (ld[Math.min(odakS, ld.length - 1)] || cekD).focus({ preventScroll: true }); }
      bosD.replaceChildren(el('button', { type: 'button', class: 'dugme sade', onclick: sor }, [a.ikon('trash-2'), 'Kavanozu boşalt']));
    }
    function sor() { var evet = el('button', { type: 'button', class: 'dugme ikincil', onclick: bosalt }, 'Evet, boşalt'); bosD.replaceChildren(el('span', {}, 'Bütün kâğıtlar çıkarılsın mı?'), evet, el('button', { type: 'button', class: 'dugme sade', onclick: function () { yenile(); bosD.firstChild.focus(); } }, 'Vazgeç')); evet.focus(); }
    function bitir() {
      if (acikK) katla(true); var n = buGun.length, duygular = ['Minnettarlık'];
      buTur.forEach(function (t) { if (duygular.indexOf(t.d) < 0) duygular.push(t.d); }); ['Sevinç', 'Şefkat'].forEach(function (d) { if (duygular.length < 3 && duygular.indexOf(d) < 0) duygular.push(d); });
      a.bitir({ baslik: 'Kavanoz pencerenin önünde',
        metin: n ? 'Bugün kavanoza ' + n + ' kâğıt bıraktın. İstersen ' + (n > 1 ? 'birini' : 'yazdığını') + ' sahibine kendi sözlerinle söyleyebilirsin; istemezsen kavanozda kalması da yeter. Yazarken içinden geçen duygu aşağıdakilerden biri olabilir.'
          : okunan ? 'Bugün yeni bir kâğıt yazmadın ama eski kâğıtlarını okudun. Eski bir teşekkürü yeniden hatırlamak da iyi gelebilir. Kavanoz yerinde duruyor.'
            : 'Bugün bir şey yazmadın, bu da olur. Kavanoz yerinde duruyor; canın istediğinde bir kâğıt bırakır ya da eski bir kâğıdı okursun.',
        duygular: duygular.slice(0, 3), not: n ? 'Minnet kavanozumdan: ' + buGun.map(function (m) { return '“' + m + '”'; }).join(' ') : '' });
    }
    if (kayit && typeof kayit.tas === 'string' && kayit.tas.trim()) { alan.value = kayit.tas.slice(0, EN_UZUN); kalan(); a.sonra(function () { a.bildir('Yarım kalan yazın kâğıtta duruyor.'); }, 400); }
    renkle(); ipucu(0); doldur(); yenile();
    return function () { cisim = []; };
  }
});
