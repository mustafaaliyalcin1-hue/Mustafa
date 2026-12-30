// İKİ KIYI — anlaşmazlıktaki iki kişi iki kıyıda. Dinledikçe, isteğin altındaki ihtiyacı ve duyguyu buldukça kemer köprüye taş eklenir.

/* ---------- Çizim: kişiler ---------- */
// Kişi sağa bakar, ayak ucu (0,0). ruh: gergin | dusun | rahat, kol: kavus | yan | uzat
var YUZ = {
  gergin: '<path d="M-1-112l6 2.4M9.500-109.600l5.500-2.400"/><path d="M3.500-93.500q4-3 8 0"/>',
  dusun: '<path d="M-1-111q3-2 6-1M9.500-112q3-1.200 5.500.8"/><path d="M4.500-94.500h6"/>',
  rahat: '<path d="M-1-111.500q3-2.500 6-.6M9.500-112q3-2 5.500.4"/><path d="M3-96q4.500 5.500 9.500 0"/>'
};
var KEP = 'M-15-101q-4-24 17-24 17 0 15.500 18-7-7-15-6-8 .5-10 6-1 6-3.500 9-3-.5-4-3z';
var SAC = {
  kisa: ['', '<path d="' + KEP + '"/>'],
  uzun: ['<path d="M-15-110q-7 22-3 38 8 4 17 0l4-30z"/>', '<path d="' + KEP + '"/>'],
  kuyruk: ['<path d="M-11-116q-16-1-17 14-.5 12 4 20 6-6 6-14 0-9 8-12z"/>', '<path d="' + KEP + '"/>'],
  topuz: ['<circle cx="-7" cy="-125" r="8"/>', '<path d="' + KEP + '"/>'],
  orgu: ['', '<path d="' + KEP + '"/><ellipse cx="-15" cy="-93" rx="5" ry="6"/><ellipse cx="-16" cy="-84" rx="4.600" ry="5.500"/><ellipse cx="-16" cy="-76" rx="4" ry="5"/><path d="M-19-72h6l1 6h-8z"/>'],
  kivircik: ['', '<circle cx="-12" cy="-105" r="6"/><circle cx="-12" cy="-114" r="7"/><circle cx="-4" cy="-120" r="7.500"/><circle cx="6" cy="-121" r="7"/><circle cx="14" cy="-115" r="5.500"/><path d="M-12-110q10-8 26-4l-2-6h-20z"/>']
};
var KOL = {
  kavus: { d: ['M-15-75q-7 14 1 17l19-1', 'M15-75q7 13-1 15l-17 4'], el: [[8, -59.5], [-6, -55]] },
  yan: { d: ['M-15-75q-6 12-4 25', 'M15-75q6 12 4 25'], el: [[-19, -46], [19, -46]] },
  uzat: { d: ['M-15-75q-6 12-4 25', 'M13-74q8 9 17 6'], el: [[-19, -46], [33, -69]] }
};
function kisi(k, ruh, kol) {
  var s = SAC[k.sac], K = KOL[kol], ten = k.ten, i = kol === 'uzat' ? [1, 0] : [0, 1];
  function kolCiz(n) { return '<path d="' + K.d[n] + '" stroke="' + k.kolRenk + '" stroke-width="9.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="' + K.el[n][0] + '" cy="' + K.el[n][1] + '" r="4.800" fill="' + ten + '"/>'; }
  function bacak(x, sinif) { return '<g class="' + sinif + '"><path d="M' + x + '-46V-5" stroke="' + k.alt + '" stroke-width="12"/><path d="M' + (x - 6) + ' 0v-4q0-4 5-4h6q8 2 8 8z" fill="#3b3430"/></g>'; }
  return '<g fill="' + k.sacRenk + '">' + s[0] + '</g>' + bacak(-7, 'dk-b1') + bacak(7, 'dk-b2') +
    '<path d="M-5-92h11v12h-11z" fill="' + ten + '"/><path d="M-5-88q5 5 11 1v7h-11z" fill="#5a2f1a" opacity=".22"/>' +
    '<path d="M-16-79q5-4 11-4 5 5 11 0 6 0 10 4l2 ' + (k.etek ? 48 : 36) + 'q-18 5-36 0z" fill="' + k.ust + '"/>' + (k.cizgi ? '<path d="M-17-66q17 4 34 0M-17.500-56q17 4 35 0" stroke="' + k.cizgi + '" stroke-width="4" fill="none"/>' : '') +
    '<ellipse cx="1" cy="-104" rx="15.500" ry="17" fill="' + ten + '"/><ellipse cx="-13" cy="-102" rx="3.500" ry="4.500" fill="' + ten + '"/><path d="M-14-103q2 1 1 3" stroke="#5a2f1a" stroke-opacity=".4" fill="none"/>' +
    '<g fill="' + k.sacRenk + '">' + s[1] + '</g>' +
    '<circle cx="3" cy="-104.500" r="1.800" fill="#2b211c"/><circle cx="11.500" cy="-104.500" r="1.800" fill="#2b211c"/><path d="M8-102.500q2.500 3 .2 3.500" stroke="#5a2f1a" stroke-opacity=".55" fill="none"/><ellipse cx="-1" cy="-98" rx="2.800" ry="1.700" fill="#d8583c" opacity=".28"/>' +
    (k.biyik ? '<path d="M1.500-96.500q6-4.500 12.500 0-6-1.200-12.500 0z" fill="' + k.sacRenk + '"/>' : '') +
    '<g stroke="#2b211c" stroke-width="1.700" fill="none" stroke-linecap="round"' + (k.biyik ? ' transform="translate(0 1)"' : '') + '>' + YUZ[ruh] + '</g>' +
    (k.gozluk ? '<g stroke="#3a3f55" stroke-width="1.500" fill="none"><circle cx="3" cy="-104.500" r="4.600"/><circle cx="12" cy="-104.500" r="4"/><path d="M-1.600-105l-10-1"/></g>' : '') +
    kolCiz(i[0]) + kolCiz(i[1]);
}

/* ---------- Çizim: kıyılardaki eşyalar (taban y=0, en çok 56 geniş) ---------- */
var ESYA = {
  canta: '<path d="M-24 0v-20q0-6 6-6h36q6 0 6 6V0z" fill="#3d6ea5"/><path d="M-24-12h48" stroke="#f3e6c8" stroke-width="3"/><path d="M-11-26q0-11 11-11t11 11" stroke="#264a75" stroke-width="3.500" fill="none"/><path d="M-9-9h18v9H-9z" fill="#2f5986"/>',
  lamba: '<path d="M-24 0h32v-7h-32z" fill="#b5493b"/><path d="M-21-7H6v-6h-27z" fill="#e0b04c"/><path d="M-24-13H4v-6h-28z" fill="#3f7f86"/><path d="M9 0h20v-4H9z" fill="#4a4038"/><path d="M19-4v-22l-8-13" stroke="#4a4038" stroke-width="3" fill="none"/><path d="M1-33l9-16 14 9-9 5z" fill="#d9822b"/><path d="M2-32l12-4-2 17-22 4z" fill="#ffe08a" opacity=".55"/>',
  bilgisayar: '<path d="M-26 0v-22h52V0z" fill="#b98a55"/><path d="M-26-22l5-6h42l5 6zM-20-15h40" fill="#d3a56b" stroke="#8d6539"/><path d="M-17-30h34l3 3h-40z" fill="#59636b"/><path d="M-15-54h30v24h-30z" fill="#3c464d"/><path d="M-12-51h24v18h-24z" fill="#cfe6ea"/><path d="M-8-46h10M-8-41h16M-8-37h12" stroke="#3f7f86" stroke-width="2"/>',
  resim: '<path d="M-20 0l14-52M20 0L6-52M0-50V-4" stroke="#8a5a33" stroke-width="3.500"/><path d="M-22-46h44v30h-44z" fill="#fffaf0" stroke="#cbb58d"/><path d="M-19-19l12-14 8 8 7-6 11 12z" fill="#6f9c6a"/><circle cx="10" cy="-38" r="4" fill="#f0b13c"/><path d="M-26-16h52v4h-52z" fill="#a86f41"/>',
  durak: '<path d="M0 0v-60" stroke="#5c676d" stroke-width="4"/><path d="M-9 0H9v-4H-9z" fill="#5c676d"/><rect x="-19" y="-78" width="38" height="32" rx="5" fill="#2f6d9c"/><rect x="-12" y="-72" width="24" height="15" rx="3" fill="#fff"/><path d="M-9-69h18v6H-9z" fill="#2f6d9c"/><circle cx="-6" cy="-56" r="2.600" fill="#fff"/><circle cx="6" cy="-56" r="2.600" fill="#fff"/>',
  sirt: '<path d="M-17 0q-4-18 0-32 3-8 17-8t17 8q4 14 0 32z" fill="#c4506a"/><path d="M-12-1v-15q12-4 24 0v15z" fill="#a43d56"/><path d="M-6-40q0-8 6-8t6 8" stroke="#7d2b41" stroke-width="3" fill="none"/><path d="M-15-24q15-6 30 0" stroke="#f2cbd3" stroke-width="2" fill="none"/>',
  kale: '<path d="M-26 0v-42h50V0" stroke="#fbf6ea" stroke-width="4" fill="none"/><path d="M-16-42V0M-6-42V0M4-42V0M14-42V0M-26-30h50M-26-18h50M-26-7h50" stroke="#fbf6ea" opacity=".6"/><circle cx="13" cy="-9" r="9" fill="#fff" stroke="#39434a" stroke-width="1.500"/><path d="M13-13l4 3-1.500 5h-5L9-10zM13-18v5M22-10l-5 0M18-1l-2.500-4M8-1l2.500-4M4-11l5 1" fill="#39434a" stroke="#39434a"/>',
  ip: '<path d="M-20-3q-6-14 6-15t12 10-10 7-2-20 20-8 12 20-14 5" stroke="#d8583c" stroke-width="3.500" fill="none"/><path d="M-22-10v10" stroke="#f0b13c" stroke-width="6" stroke-linecap="round"/><path d="M4-6l12 4" stroke="#f0b13c" stroke-width="6" stroke-linecap="round"/><path d="M19 0l5-20 5 20z" fill="#e87c2f"/><path d="M21.500-9h5" stroke="#fff" stroke-width="3"/>',
  bank: '<path d="M-22 0v-20M20 0v-20M-22-20l-4-22M20-20l-1-22" stroke="#4c4f4d" stroke-width="4"/><path d="M-29-20h54v5h-54zM-30-32h50v6h-50zM-31-42h50v6h-50z" fill="#a86f41"/>',
  bisiklet: '<g fill="none" stroke="#39434a" stroke-width="2.600"><circle cx="-15" cy="-12" r="11"/><circle cx="17" cy="-12" r="11"/></g><path d="M-15-12l8-18h19l5 18M-7-30L2-12l10-18M-15-12H2" stroke="#2c8a78" stroke-width="3.500" fill="none" stroke-linejoin="round"/><path d="M-12-32h9M12-30l-2-8 7-2" stroke="#39434a" stroke-width="3.500" fill="none" stroke-linecap="round"/>',
  kitaplar: '<path d="M-22 0h40v-8h-40z" fill="#5a7d4f"/><path d="M-18-8h38v-7h-38z" fill="#c4753a"/><path d="M-21-15h34v-7h-34z" fill="#36618c"/><rect x="-8" y="-49" width="16" height="27" rx="3" fill="#2e353a"/><rect x="-6" y="-46" width="12" height="20" fill="#cfe6ea"/><path d="M-3.500-42h7M-1.500-37h5M-3.500-32h6" stroke="#3f7f86" stroke-width="2"/>',
  sofra: '<path d="M-22 0v-27M22 0v-27" stroke="#8a5a33" stroke-width="4"/><path d="M-30-32h60v6h-60z" fill="#a86f41"/><path d="M-30-32h60l-3 11q-7-4-13 0-7-4-14 0-7-4-14 0-6-4-13 0z" fill="#f6ead0"/><path d="M-22-32q0-13 11-13t11 13z" fill="#b5493b"/><path d="M-11-49v4M-22-40l-6-4M0-41q7 0 4 7" stroke="#8a3529" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M11-32q-3-4-1-10h9q2 6-1 10z" fill="#c9622e" stroke="#fff" stroke-width="1.200"/>'
};

/* ---------- Çizim: kemer köprü ---------- */
var MX = 300, MY = 399, IC = 194, DIS = 228, YARIM = 42;
function nokta(r, aci) { var t = aci * Math.PI / 180; return (MX + r * Math.sin(t)).toFixed(1) + ' ' + (MY - r * Math.cos(t)).toFixed(1); }
function yolY(x) { return x <= 150 || x >= 450 ? 190 : 190 - 11 * (1 - Math.cos(Math.PI * (x - 150) / 150)); }
function tasYolu(n) { var g = YARIM * 2 / 7, b = -YARIM + n * g + .35, s = b + g - .7; return 'M' + nokta(IC, b) + 'A' + IC + ' ' + IC + ' 0 0 1 ' + nokta(IC, s) + 'L' + nokta(DIS, s) + 'A' + DIS + ' ' + DIS + ' 0 0 0 ' + nokta(DIS, b) + 'z'; }
// Taş üstündeki oyma işaretler: dinlemek, ihtiyaç (filiz), duygu (kalp), ortak yan (iç içe halkalar)
var OYMA = ['<path d="M-7-3v6M-2-6v12M3-9V9M8-4v8"/>', '<path d="M0 9V-2M0 0q-8 1-8-7 8-1 8 7zM0-3q0-7 7-7 1 7-7 7zM-6 9H6"/>', '<path d="M0 8q-9-6-9-11 0-5 4.500-5T0-4q0-4 4.500-4T9-3Q9 2 0 8z"/>', '<circle cx="-4.500" cy="0" r="7"/><circle cx="4.500" cy="0" r="7"/>'];
function tas(n, ek) {
  var tur = n === 3 ? 3 : n < 3 ? n : 6 - n, aci = -YARIM + (n + .5) * YARIM * 2 / 7, m = nokta(211, aci), renk = n === 3 ? '#f1d9a2' : n < 3 ? ['#d8b88a', '#e2c69b', '#dcbd8f'][n] : ['#c9bfae', '#bfb6a6', '#c6bbaa'][n - 4];
  return '<g class="dk-tas" data-tas="' + n + '"' + (ek || '') + '><path d="' + tasYolu(n) + '" fill="' + renk + '" stroke="#6b5136" stroke-width="1.600" stroke-linejoin="round"/><g transform="translate(' + m + ') rotate(' + aci.toFixed(1) + ')" stroke="#5a3f25" stroke-width="2.200" fill="none" stroke-linecap="round" stroke-linejoin="round">' + OYMA[tur] + '</g></g>';
}
function yolCizimi() {
  var d = '', x; for (x = 140; x <= 460; x += 10) d += (d ? 'L' : 'M') + x + ' ' + yolY(x).toFixed(1);
  return '<path d="' + d + 'L' + nokta(DIS, YARIM) + 'A' + DIS + ' ' + DIS + ' 0 0 0 ' + nokta(DIS, -YARIM) + 'z" fill="#cdb184" stroke="#6b5136" stroke-width="1.400"/><path d="M152 204h40M160 216h12M408 204h40M428 216h12M176 191v13M424 191v13" stroke="#8f7350" stroke-width="1.300"/><path d="' + d + '" stroke="#efe0bd" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
}
function iskele() { return '<path d="M' + nokta(189, -42) + 'A189 189 0 0 1 ' + nokta(189, 42) + '" stroke="#9a6b3d" stroke-width="7" fill="none"/><path d="M222 226v70M300 212v84M378 226v70M222 284l78-46 78 46M222 246l78 36 78-36" stroke="#855a31" stroke-width="5" fill="none"/>'; }
var KIYI = '<path d="M-260 190H150q20 0 22 9l-8 22 8 20-7 24 6 75H-260z" fill="#a27a52"/><path d="M-260 226q90 8 180-2t170 6l74-4M-260 262q120-8 220 2t205-2" stroke="#86613e" stroke-width="3" fill="none"/><path d="M60 214l18-4 10 9-16 7zM118 244l20-6 8 10-18 6zM20 246l16-6 9 9-14 6zM-60 212l20-5 9 9-18 6z" fill="#c29a6d"/><path d="M-260 186H152q20 1 21 13-9 2-13 9-8-7-15 1-9-9-18-1-9-9-20 0-9-8-19-1-10-9-22 0-10-8-21 0-11-9-22 0-10-8-20 0-12-9-24 0-12-8-24 0-12-9-24 0-12-8-24 0-12-9-24 0-12-8-24 0-12-9-24 0-12-8-24 0-12-9-24 0-12-8-24 0z" fill="#7d9e55"/>';
var KIYI_BITKI = '<path d="M150 186q-3-8-7-11M152 186q0-9 2-13M155 187q4-6 8-8M24 186q-2-8-6-11M27 186q1-8 4-12" stroke="#5c7f3d" stroke-width="2.400" fill="none" stroke-linecap="round"/><circle cx="143" cy="174" r="3" fill="#f3c44e"/><circle cx="31" cy="173" r="3" fill="#fff4dc"/>';
var UZAK = '<path d="M-260 170C-200 120-150 120-90 158S20 96 90 130 160 165 210 150 300 70 360 90 430 150 480 152 560 100 620 120 700 165 760 150 830 120 870 140V330H-260z" fill="#a9c7bb"/><path d="M-260 196q100-44 200-22t180-12 180 18 180-22 170 24 220-14v170H-260z" fill="#86ab9a"/>' +
  '<g fill="#6b9580"><path d="M232 182q-9-40 0-62 9 22 0 62zM248 184q-7-30 0-48 8 18 0 48zM366 184q-8-34 0-54 9 20 0 54zM-90 186q-10-46 0-70 10 24 0 70zM700 186q-10-46 0-70 10 24 0 70z"/></g>';
function agac(x) { return '<g transform="translate(' + x + ' 188)"><path d="M-5 0q3-26-1-48M-3-24q12-6 16-20M-4-32q-12-6-16-16" stroke="#75512f" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-46-54q-8-22 14-28 4-24 28-22 24-8 34 14 24 4 16 28-4 18-26 14-14 12-30 2-28 10-36-8z" fill="#5f8a4c"/><path d="M-30-66q8-16 26-12M4-84q16-4 24 10M-8-56q14 6 28-2" stroke="#7fa862" stroke-width="5" fill="none" stroke-linecap="round"/></g>'; }
function su(on) { return '<g class="dk-su' + (on ? ' dk-on' : '') + '"><path d="M-300 ' + (on ? '304q25-7 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0' : '282q30-7 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0') + 'v80H-300z" fill="' + (on ? '#2f7681' : '#4b939b') + '"/></g>'; }

/* ---------- Sekiz anlaşmazlık ----------
   anlat: {i|...} ihtiyacın, {d|...} duygunun ipucu. ihtiyac/duygu: [seçenek, taş koyar mı, geri bildirim]
   oneri: [metin, 1. kişinin yaklaşması (0-2), 2. kişininki, 1. kişinin sözü, 2. kişinin sözü] */
var T = ['#f0c6a0', '#d9a074', '#b97a50', '#e6b48a'];
var DURUM = [
  { id: 'isik', ad: 'Oda ışığı', ikon: 'moon', yer: 'Asya ile kardeşi Poyraz aynı odada uyuyor. Saat dokuz buçuk.',
    k: [
      { ad: 'Asya', nin: 'Asya’nın', yi: 'Asya’yı', esya: 'canta', ciz: { sac: 'kuyruk', sacRenk: '#4a2c1d', ten: T[0], ust: '#7a5aa6', kolRenk: '#694b93', alt: '#3c4a63' },
        der: 'Işık kapansın artık!', anlat: 'Yarın altıda kalkıp antrenmana gideceğim. Dün gece de geç uyudum, {i|bütün gün gözlerim kapandı}. Yatıyorum, ışık yüzüme vuruyor. {d|Yine uykusuz kalacağım diye düşünüp} dönüp duruyorum.',
        ihtiyac: [['Dinlenmek', 1, '“Bütün gün gözlerim kapandı” diyor. Işığın kapanması, uykuya giden yol gibi görünüyor.'], ['Yorgunluğunun fark edilmesi', 1, 'Yorgunluğunu uzun uzun anlatıyor. Birinin bunu görmesi ona iyi gelebilir.'], ['Odanın tek sahibi olmak', 0, 'Odayı paylaşmak zor olabilir. Ama anlattığı hep uyku ve yarın sabah. O satırlara bir daha bak.'], ['Poyraz’ı kızdırmak', 0, 'Bu, niyet okumak olur. Sözlerinde kızdırma isteğinden iz yok, yorgunluktan var.']],
        duygu: [['Kaygı', 1, 'Daha uyumadan yarını düşünüyor. Yanında biraz öfke de olabilir.'], ['Öfke', 1, '“Artık!” derken sesi yükselmiş olabilir. Altında uykusuz kalma kaygısı da duruyor.'], ['Kıskançlık', 0, 'Asya, Poyraz’da olan bir şeyi istemiyor. “Dönüp duruyorum” dediği yere bak.'], ['Sevinç', 0, 'Antrenmanı seviyor olabilir. Ama şu an anlattığı, uyuyamamak.']] },
      { ad: 'Poyraz', nin: 'Poyraz’ın', yi: 'Poyraz’ı', esya: 'lamba', ciz: { sac: 'kivircik', sacRenk: '#3a2418', ten: T[0], ust: '#e0a13a', kolRenk: '#c98a29', alt: '#4f6a5c', olcek: .92 },
        der: 'Işık açık kalsın!', anlat: 'Kurs, ödev, sofra derken {i|kendime kalan tek zaman bu yarım saat}. Kitabımın da en merak ettiğim yerindeyim. Bir de karanlık olunca {d|dışarıdaki her ses bana daha büyük geliyor}.',
        ihtiyac: [['Kendine ait biraz zaman', 1, '“Kendime kalan tek zaman” diyor. Işık, onun için günün ona ait parçası.'], ['Karanlıkta güvende hissetmek', 1, 'Seslerin büyüdüğünü söylüyor. Işık ona güven veriyor olabilir.'], ['Büyük görünmek', 0, 'Olabilir, ama bunu düşündüren bir söz yok. “Kendime kalan” dediği yere bak.'], ['Asya’nın uykusunu bozmak', 0, 'Işığın sonucu bu oluyor, amacı bu olmayabilir. Poyraz’ın anlattığı başka bir şey.']],
        duygu: [['Tedirginlik', 1, 'Karanlıkta büyüyen sesler bunu düşündürüyor. Söylemesi kolay olmamış olabilir.'], ['Merak', 1, 'Kitabın en merak ettiği yerinde. Karanlık konusunda da bir tedirginlik var gibi.'], ['Gurur', 0, 'Okumayı seviyor, ama burada bir başarıdan söz etmiyor. Seslerle ilgili cümleye bak.'], ['Suçluluk', 0, 'Belki sonra hisseder. Şimdilik kendi yarım saatini ve sesleri anlatıyor.']] }],
    ortak: 'İkisi de günün sonunda bu odada rahat etmek istiyor.',
    oneri: [['Tavan ışığı kapansın, Poyraz küçük bir okuma lambası kullansın.', 2, 2, 'Işık yüzüme vurmayınca dönüp durmam.', 'Kitabım bana kalır, oda da büsbütün karanlık olmaz.'], ['Poyraz kitabını salonda okusun, sonra gelip yatsın.', 2, 1, 'Oda karanlık olur, bana uyar.', 'Okurum. Ama karanlık odaya sonradan girmek gözümde büyüyor.'], ['Bir gece Asya’nın dediği olsun, bir gece Poyraz’ın.', 1, 1, 'Ya antrenmandan önceki gece sıra ondaysa?', 'Adil görünüyor. Yalnız iki gecede bir kitabım yarım kalacak.'], ['Kim önce yatarsa onun dediği olsun.', 1, 0, 'Erken yatarım, ama bu iş yarışa döner.', 'Ben hep geç kalırım. Yerimden kıpırdamıyorum.']],
    ilk: 'Yarın erken kalkacağım için ışık beni zorluyor. Senin için ışığın açık kalması neden önemli?' },

  { id: 'odev', ad: 'Grup ödevi', ikon: 'presentation', yer: 'Berfin ile Yiğit’in ortak sunumuna dört gün var.',
    k: [
      { ad: 'Berfin', nin: 'Berfin’in', yi: 'Berfin’i', esya: 'bilgisayar', ciz: { sac: 'orgu', sacRenk: '#2c1b14', ten: T[1], ust: '#2f8577', kolRenk: '#267064', alt: '#3a3f55', gozluk: 1 },
        der: 'Hepsini ben yapacağım, sen karışma!', anlat: 'Geçen dönem grup ödevinde {i|son akşam her şey bana kalmıştı}, sunum da yarım yamalak olmuştu. Bu kez {d|yine öyle olacak diye içim rahat etmiyor}. O yüzden her sayfayı kendim açıp bakıyorum.',
        ihtiyac: [['İşin yetişeceğine güvenmek', 1, 'Geçen dönemki son akşamı unutmamış. Her sayfaya kendisi bakınca güvende hissediyor olabilir.'], ['Yükü paylaşmak', 1, '“Her şey bana kalmıştı” diyor. Tuhaf ama “Karışma!” sözünün altında yalnız kalmama isteği bile olabilir.'], ['Övülmek', 0, 'Emeğinin beğenilmesi herkese iyi gelir. Ama anlattığı, geçen dönemki son akşam. Oraya bak.'], ['Yiğit’i dışarıda bırakmak', 0, 'Yiğit dışarıda kalıyor, evet. Yalnız bu bir sonuç; Berfin’in amacı olduğunu gösteren bir söz yok.']],
        duygu: [['Kaygı', 1, '“İçim rahat etmiyor” diyor. Eski bir deneyim bugünü etkiliyor.'], ['Tedirginlik', 1, 'Aynısı yaşanır mı, emin değil. Bu yüzden her şeyi elinde tutuyor olabilir.'], ['Sevinç', 0, 'İşin tümünü üstlenmek keyif gibi görünebilir. Ama “içim rahat etmiyor” diyor.'], ['Kıskançlık', 0, 'Yiğit’in çizimlerini kıskanıyor olsa bunu sezdiren bir söz beklerdik. Geçen dönemi anlattığı yere bak.']] },
      { ad: 'Yiğit', nin: 'Yiğit’in', yi: 'Yiğit’i', esya: 'resim', ciz: { sac: 'kisa', sacRenk: '#6b4326', ten: T[0], ust: '#f3ecdc', kolRenk: '#d9cfb8', cizgi: '#c4573f', alt: '#41597d' },
        der: 'O zaman adımı da yazma!', anlat: 'Üç resim çizip getirdim, {i|bakmadan kenara koydu}. Ne sorsam “Hallettim” diyor. {d|Orada boşuna duruyormuşum gibi} geliyor, ben de elimi çektim.',
        ihtiyac: [['Emeğinin görülmesi', 1, 'Üç resim çizmiş, kimse bakmamış. “Adımı yazma” sözü “Emeğimi gör” demek olabilir.'], ['Söz sahibi olmak', 1, 'Her sorusuna “Hallettim” yanıtı gelmiş. Kararlarda payı olsun istiyor gibi.'], ['Ödevden kurtulmak', 0, 'Dışarıdan öyle görünebilir. Ama kurtulmak isteyen biri üç resim çizip getirir miydi?'], ['Sunumu tek başına yapmak', 0, 'Tek başına kalmaktan söz etmiyor. Resimlere ne olduğuna bir daha bak.']],
        duygu: [['Hayal kırıklığı', 1, 'Resimlerle umutla gelmiş, karşılığını bulamamış.'], ['Öfke', 1, '“Adımı da yazma!” sert bir söz. Altında kırılmış bir emek de var gibi.'], ['Yalnızlık', 1, 'Grubun içinde ama “boşuna duruyormuş gibi”. Kalabalıkta da yalnız hissedilebilir.'], ['Rahatlama', 0, 'Elini çekmek onu rahatlatmamış görünüyor. “Boşuna duruyormuşum gibi” diyor.']] }],
    ortak: 'İkisi de sunumun iyi olmasını ve payının bilinmesini istiyor.',
    oneri: [['Sayfaları bölüşsünler, iki gün önce buluşup birlikte baksınlar.', 2, 2, 'İki gün önce görürsem içim rahat eder.', 'Benim sayfalarım olacak, çizimlerim de yerini bulacak.'], ['Berfin hazırlasın, Yiğit yalnızca sunsun.', 1, 1, 'Yetişir, ama yük yine bende.', 'Konuşurum. Yalnız çizdiklerim yine kenarda kaldı.'], ['Yiğit’in resimleri kullanılsın, bölümler kurayla dağıtılsın.', 1, 2, 'Kura olur. Ne zaman bitireceğimizi de konuşsak daha iyi olurdu.', 'Resimlerim sunumda, işin bir ucu da bende.'], ['Ödevi ayrı ayrı yapmak için izin istesinler.', 1, 0, 'Kimseyi beklemem, ama bütün iş yine bana kalır.', 'Bu, “Seninle olmuyor” demek. Resimlerim de boşa gitti.']],
    ilk: 'Geçen sefer iş son akşama kaldığı için bu kez telaşlıyım. Çizimlerine bakmadığımı fark ettim, birlikte bakalım mı?' },

  { id: 'servis', ad: 'Cam kenarı', ikon: 'bus', yer: 'Ömer ile İpek serviste aynı koltuğun başında duruyor.',
    k: [
      { ad: 'Ömer', nin: 'Ömer’in', yi: 'Ömer’i', esya: 'durak', ciz: { sac: 'kisa', sacRenk: '#1f1713', ten: T[2], ust: '#3f74b0', kolRenk: '#346294', alt: '#5a5148' },
        der: 'Cam kenarı benim!', anlat: 'Yol virajlı, {i|midem bulanıyor}. Cam kenarından uzağa bakınca biraz geçiyor. Bunu {d|herkesin içinde söyleyemedim, söylerken yüzüm kızarıyor}.',
        ihtiyac: [['Yolda kendini iyi hissetmek', 1, 'Midesinden söz ediyor. Koltuk değil, koltuğun verdiği rahatlık önemli gibi.'], ['Zorlandığını çekinmeden söyleyebilmek', 1, 'Asıl nedeni söyleyemediği için yalnızca “Benim!” diyebilmiş olabilir.'], ['En iyi yeri kapmak', 0, 'İpek’in gözünden öyle görünüyor. Ömer’in anlattığında ise bir neden saklı, midesiyle ilgili cümleye bak.'], ['İpek’e üstün gelmek', 0, 'Bu, niyet okumak olur. Yarıştan değil, yoldan söz ediyor.']],
        duygu: [['Utanç', 1, '“Yüzüm kızarıyor” diyor. Tek başına bir kanıt değil, ama söyleyememesiyle birlikte bunu düşündürüyor.'], ['Kaygı', 1, 'Yol başlamadan midesini düşünüyor. Söylemekten de çekinmiş.'], ['Gurur', 0, '“Benim!” sözü öyle duyulabilir. Ama devamında söyleyemediği bir şeyi anlatıyor.'], ['Hayranlık', 0, 'Burada birine ya da bir şeye hayranlık duyduğunu gösteren bir ipucu yok. Son cümleye bak.']] },
      { ad: 'İpek', nin: 'İpek’in', yi: 'İpek’i', esya: 'sirt', ciz: { sac: 'uzun', sacRenk: '#8a5128', ten: T[0], ust: '#e88c6a', kolRenk: '#d27551', alt: '#4b5570', etek: 1 },
        der: 'Ama ben önce geldim!', anlat: 'Bugün {i|sırf o koltuk için durağa erken çıktım}. Camdan bakıp biraz dalmak istiyordum. Evde de hep kardeşim önce seçer. {d|Sıram elimden alınınca tepem atıyor}.',
        ihtiyac: [['Hakkının gözetilmesi', 1, 'Erken çıkmış, sırasını beklemiş. Koltuktan çok, emeğinin sayılmasını istiyor olabilir.'], ['Sakin bir yolculuk', 1, '“Camdan bakıp dalmak” diyor. Günün başında biraz sessizlik arıyor gibi.'], ['Ömer’i ayakta bırakmak', 0, 'Ömer’le ilgili bir söz yok. Kendi sabahını ve kardeşini anlatıyor.'], ['Her yerde birinci olmak', 0, '“Önce geldim” böyle duyulabilir. Ama neden erken çıktığını da söylüyor, oraya bak.']],
        duygu: [['Öfke', 1, '“Tepem atıyor” diyor. Öfke burada bir haksızlığı haber veriyor olabilir.'], ['Hayal kırıklığı', 1, 'Bir planı vardı, bozuldu. Öfkenin yanında bu da durabilir.'], ['Utanç', 0, 'İpek kendini açıkça savunuyor. Son cümlesinde başka bir duygu var.'], ['Umut', 0, 'Sabah çıkarken umutluydu belki. Şu an sırasının alındığını düşünüyor.']] }],
    ortak: 'İkisi de yolu rahat geçirmek istiyor. İkisi de gerekçesini henüz söylemedi.',
    oneri: [['Ömer nedenini anlatsın, iki ayrı cam kenarı için görevliden birlikte yardım istesinler.', 2, 2, 'Bir kez söyleyince kolaylaştı. Uzağa bakabilirsem yeter.', 'Bilseydim böyle bağırmazdım. Benim de camım oldu.'], ['Günleri bölüşsünler: bir gün Ömer, bir gün İpek.', 1, 2, 'Cam olmayan günlerde midemi yine düşüneceğim.', 'Sıram belli olur, bu bana yeter.'], ['Kim önce binerse o otursun.', 0, 2, 'Geç kaldığım gün yol bana çok uzun gelecek.', 'Bana uyar, zaten erken çıkıyorum.'], ['İkisi de oturmasın, koltuk boş kalsın.', 0, 0, 'Bu benim işime yaramadı.', 'Eşit oldu, ama iyi olmadı.']],
    ilk: 'Virajlarda midem bulanıyor, cam kenarı bu yüzden iyi geliyor. Erken geldiğini de biliyorum. Nasıl yapalım?' },

  { id: 'saha', ad: 'Teneffüs', ikon: 'volleyball', yer: 'Uzun teneffüs başladı. Baran’ın elinde top, Selin’in elinde ip var.',
    k: [
      { ad: 'Baran', nin: 'Baran’ın', yi: 'Baran’ı', esya: 'kale', ciz: { sac: 'kivircik', sacRenk: '#1f1713', ten: T[1], ust: '#c94f3d', kolRenk: '#ad4030', alt: '#2f3a4a' },
        der: 'Maç yapacağız, sahadan çekilin!', anlat: '{i|Turnuvaya bir hafta kaldı, çalışacak başka yerimiz yok}. Takıma “Bu yıl hazır olacağız” dedim. Geçen yıl ilk maçta elendik, {d|yine öyle olur mu diye aklımdan çıkmıyor}.',
        ihtiyac: [['Hazırlanacak yer ve zaman', 1, '“Çalışacak başka yerimiz yok” diyor. Saha, onun için hazırlık demek.'], ['Takımına verdiği sözü tutmak', 1, '“Hazır olacağız” demiş. Bu sözün yükünü taşıyor olabilir.'], ['Herkese söz geçirmek', 0, '“Çekilin!” sözü böyle duyuluyor. Ama devamında bir hafta sonrasını anlatıyor.'], ['Selin’in oyununu bozmak', 0, 'Oyun bozuluyor, doğru. Yalnız Baran ip atlayanlardan hiç söz etmiyor; belki fark etmedi bile.']],
        duygu: [['Kaygı', 1, 'Geçen yılki maç aklından çıkmıyor. Sert sözün altında bu olabilir.'], ['Heyecan', 1, 'Turnuva yaklaşıyor. Heyecan ile kaygı çoğu zaman yan yana gelir.'], ['Özlem', 0, 'Geçen yıldan söz ediyor, ama özleyerek değil. Neyin yeniden olmasından çekindiğine bak.'], ['Minnettarlık', 0, 'Teşekkür ettiği bir şey anlatmıyor. Son cümlesine bir daha bak.']] },
      { ad: 'Selin', nin: 'Selin’in', yi: 'Selin’i', esya: 'ip', ciz: { sac: 'topuz', sacRenk: '#3a2418', ten: T[3], ust: '#f0c04e', kolRenk: '#d9a733', alt: '#5b4a7a' },
        der: 'Hep siz! Sıra bize ne zaman gelecek?', anlat: '{i|Üç gündür ipi çantamda getirip götürüyorum}. İp atlamak için bir tek uzun teneffüs var, o da kenarda beklemekle geçiyor. {d|Sanki bizi kimse görmüyor}.',
        ihtiyac: [['Sıranın kendisine de gelmesi', 1, 'Üç gün üst üste beklemiş. Adil bir sıra istiyor gibi.'], ['Hesaba katılmak', 1, '“Bizi kimse görmüyor” diyor. Yer kadar, fark edilmek de önemli olabilir.'], ['Topu yasaklatmak', 0, 'Topa karşı bir söz etmiyor. Çantasındaki ipe ne olduğuna bak.'], ['Sahayı hep kendine ayırmak', 0, '“Sıra” diyor; bu, paylaşmaya açık bir sözcük. Üç gündür ne yaptığına bak.']],
        duygu: [['Öfke', 1, '“Hep siz!” derken bir haksızlığa ses çıkarıyor.'], ['Hayal kırıklığı', 1, 'Her gün umutla getirdiği ip çantada kalmış.'], ['Yalnızlık', 1, '“Bizi kimse görmüyor” sözü bunu düşündürüyor. Arkadaşları yanında olsa bile.'], ['Gurur', 0, 'İyi ip atlıyor olabilir, ama burada beklemeyi anlatıyor. Son cümleye bak.']] }],
    ortak: 'İkisi de kısacık teneffüste arkadaşlarıyla oyununu oynamak istiyor.',
    oneri: [['Sahayı tebeşirle bölsünler: bir yarıda pas çalışması, bir yarıda ip.', 2, 2, 'Pas için yarım saha yeter. Maçı başka saatte ayarlarız.', 'İp sonunda çantadan çıktı.'], ['Günleri yazıp assınlar: iki gün top, iki gün ip, bir gün ortak oyun.', 1, 2, 'Bu hafta iki gün az gelir. Ama düzen belli olunca plan yaparım.', 'Hangi gün bizim, artık biliyorum.'], ['Teneffüsün ortasında yer değiştirsinler.', 1, 1, 'Tam ısınmışken bırakacağız. Hiç yoktan iyi.', 'Kısa, ama her gün sıra bize de geliyor.'], ['Turnuva bitene kadar saha yalnız topçuların olsun.', 2, 0, 'Tam istediğim gibi.', 'Bir hafta daha kenardayız. Yine görünmez olduk.']],
    ilk: 'Turnuvaya az kaldı, o yüzden telaşlıyız. Siz sahayı en çok ne zaman istiyorsunuz?' },

  { id: 'bulusma', ad: 'Geç haber', ikon: 'message-circle', yer: 'Meryem ile Tuna yakın arkadaş. Pazartesi sabahından beri konuşmuyorlar.',
    k: [
      { ad: 'Meryem', nin: 'Meryem’in', yi: 'Meryem’i', esya: 'bank', ciz: { sac: 'uzun', sacRenk: '#2c1b14', ten: T[3], ust: '#5b8f6a', kolRenk: '#4b7a59', alt: '#6b4a5e', etek: 1 },
        der: 'Bir daha beni çağırmana gerek yok!', anlat: 'Cumartesi parkta buluşmuşlar, {i|ben pazartesi başkasından duydum}. Bütün gün “Acaba ben mi bir şey yaptım?” diye düşündüm. {d|Geçen yaz her gün birlikteydik}, hep o günler aklıma geliyor.',
        ihtiyac: [['Arkadaşlığın sürdüğünü bilmek', 1, '“Ben mi bir şey yaptım?” diye sormuş. Çağırma derken, tam tersini duymak istiyor olabilir.'], ['Haberdar edilmek', 1, 'Olayı başkasından duymak onu en çok sarsan şey gibi.'], ['Her buluşmayı kendi düzenlemek', 0, 'Düzenlemekten söz etmiyor. Haberi nasıl aldığına bir daha bak.'], ['Tuna’yı arkadaşsız bırakmak', 0, 'Bu, niyet okumak olur. Meryem kendi içinden geçenleri anlatıyor.']],
        duygu: [['Yalnızlık', 1, 'Dışarıda kalmış gibi hissetmiş olabilir.'], ['Özlem', 1, 'Geçen yazı anlatıyor. O yakınlığı arıyor gibi.'], ['Üzüntü', 1, 'Bütün gün aklında bu varmış. Özlem de yanında olabilir.'], ['Rahatlama', 0, '“Gerek yok” sözü öyle duyulabilir. Ama bütün gün bunu düşünmüş.']] },
      { ad: 'Tuna', nin: 'Tuna’nın', yi: 'Tuna’yı', esya: 'bisiklet', ciz: { sac: 'kisa', sacRenk: '#a8703a', ten: T[0], ust: '#4b88a8', kolRenk: '#3d7290', alt: '#3f4038', gozluk: 1 },
        der: 'Her şeyi haber vermek zorunda mıyım?', anlat: 'O gün son anda sözleştik. Meryem’in kursu var sanıyordum. Şimdi benimle konuşmuyor, {i|ne desem hesap veriyormuşum gibi oluyor}. {d|Keşke bir mesaj atsaydım} diyorum içimden, ama onu da söyleyemedim.',
        ihtiyac: [['Kötü niyetli sanılmamak', 1, 'Nasıl olduğunu anlatmak istiyor, ama suçlanacağını düşünüyor gibi.'], ['Hesap vermeden konuşabilmek', 1, '“Hesap veriyormuşum gibi” diyor. Rahatça anlatabileceği bir an arıyor olabilir.'], ['Meryem’den uzaklaşmak', 0, 'Uzaklaşmak isteyen biri “Keşke mesaj atsaydım” der miydi? O cümleye bak.'], ['Buluşmayı saklamak', 0, 'Saklamış olabilir mi diye düşünmek doğal. Ama son anda sözleştiklerini anlatıyor. En iyisi ona sormak.']],
        duygu: [['Pişmanlık', 1, '“Keşke” sözcüğü bunu düşündürüyor. Söyleyemediği için Meryem bilmiyor.'], ['Tedirginlik', 1, 'Ne dese yanlış anlaşılacak gibi geliyor.'], ['Öfke', 1, '“Zorunda mıyım?” derken sıkışmış gibi. İçinden geçen “keşke” ise başka bir şey söylüyor.'], ['Gurur', 0, 'Dışarıdan böyle görünebilir. İçinden geçen cümleye bak.']] }],
    ortak: 'İkisi de arkadaşlığı bitirmek istemiyor, ikisi de yanlış anlaşılmaktan çekiniyor.',
    oneri: [['Tuna o günü anlatsın, bu hafta birlikte bir gün seçsinler.', 2, 2, '“Keşke yazsaydım” dediğini duymak yetti.', 'Hesap vermedim, anlattım. İkisi farklıymış.'], ['“Son anda da olsa bir mesaj atalım” diye ikisi de söz versin.', 2, 1, 'Bir satır bana yeter.', 'İkimiz için geçerliyse olur. Unutursam ne olacak, onu da konuşalım.'], ['Tuna her buluşmayı önceden Meryem’e bildirsin.', 1, 0, 'Haberim olur. Ama mecbur kaldığı için yazarsa içim yine rahat etmez.', 'Bu, hesap vermenin düzenlisi olur.'], ['Konuyu hiç açmasınlar, zamanla geçsin.', 0, 1, 'Ben düşünmeye devam ederim.', 'Şimdilik kolayıma gelir. Ama aramızdaki soğukluk kalır.']],
    ilk: 'Parka gittiğinizi duyunca dışarıda kalmış gibi hissettim. O gün nasıl oldu, anlatır mısın?' },

  { id: 'sofra', ad: 'Telefon', ikon: 'smartphone', yer: 'Akşam yemeği. Kuzey’in telefonu tabağının yanında titreyip duruyor.',
    k: [
      { ad: 'Kuzey', nin: 'Kuzey’in', yi: 'Kuzey’i', esya: 'kitaplar', ciz: { sac: 'kisa', sacRenk: '#4a2c1d', ten: T[3], ust: '#6d7fb8', kolRenk: '#5a6ba3', alt: '#3a3f4a' },
        der: 'İki dakika, önemli!', anlat: 'Proje grubu akşamları yazışıyor. {i|Yanıt vermezsem kararı bensiz veriyorlar}. Telefonu her elime aldığımda “Yine mi?” deniyor. {d|Ne yaptığımı soran yok}.',
        ihtiyac: [['Grubun dışında kalmamak', 1, '“Bensiz karar veriyorlar” diyor. Telefon değil, içindeki insanlar önemli gibi.'], ['Yargılanmadan sorulmak', 1, '“Ne yaptığımı soran yok” diyor. Bir soru, bir uyarıdan daha çok işe yarayabilir.'], ['Sofradan kaçmak', 0, 'Babası böyle görüyor olabilir. Kuzey’in sözünde ise yetişmesi gereken bir konuşma var.'], ['Babasını üzmek', 0, 'Bunu düşündüren bir söz yok. Grupla ilgili cümleye bak.']],
        duygu: [['Kaygı', 1, 'Yanıtı gecikirse dışarıda kalacağını düşünüyor.'], ['Öfke', 1, '“Yine mi?” sözü canını sıkmış. Anlaşılmamış hissediyor olabilir.'], ['Yalnızlık', 1, '“Soran yok” sözü bunu düşündürüyor. Sofrada herkes varken bile.'], ['Sevinç', 0, 'Mesajlar eğlenceli görünebilir. Ama yetişmeye çalıştığını anlatıyor.']] },
      { ad: 'Babası', nin: 'babasının', yi: 'babasını', esya: 'sofra', ciz: { sac: 'kisa', sacRenk: '#4d4640', ten: T[3], ust: '#8a6f4e', kolRenk: '#745c3f', alt: '#3b4148', biyik: 1, olcek: 1.17 },
        der: 'Bırak şu telefonu, sofradayız!', anlat: 'İşten geliyorum, {i|onu gün içinde bir tek bu sofrada görüyorum}. Geçen yıl bana okulu anlatırdı. Şimdi başı hep önünde. {d|Sesini özledim}, ama ağzımdan “Bırak şunu” çıkıyor.',
        ihtiyac: [['Kuzey’le yakın olmak', 1, 'Günde bir tek o sofrada görüşüyorlar. Telefon, bu kısa zamanı bölüyor.'], ['Kuzey’in gününü dinlemek', 1, '“Bana okulu anlatırdı” diyor. O sohbeti geri istiyor gibi.'], ['Söz dinletmek', 0, 'Sesi böyle duyuluyor. Ama “ağzımdan bu çıkıyor” derken, içindekinin başka olduğunu söylüyor.'], ['Telefonu tümden kaldırmak', 0, 'İstediği söz bu gibi. Peki telefon kalksa ne olmasını umuyor? Geçen yılı anlattığı yere bak.']],
        duygu: [['Özlem', 1, 'Bunu açıkça söylüyor, ama Kuzey’e değil. Kuzey yalnızca “Bırak” sözünü duydu.'], ['Üzüntü', 1, 'Eski sohbetlerin azalması içini burkuyor olabilir.'], ['Hayranlık', 0, 'Kuzey’le gurur duyuyor da olabilir, ama burada anlattığı eksilen bir sohbet.'], ['Utanç', 0, 'Söylediği sözden pek hoşnut değil gibi. Yine de en açık ipucu son cümlede.']] }],
    ortak: 'İkisi de sevdiği insanlarla bağının kopmamasını istiyor.',
    oneri: [['Kuzey gruba “Yarım saat sonra bakarım” yazıp telefonu bıraksın, babası da projeyi sorsun.', 2, 2, 'Grup beni bekler. Projeyi sorması da hoşuma gitti.', 'Yarım saat bana yeter. Anlat bakalım, ne yapıyorsunuz?'], ['Telefon ters dursun, yalnızca biri ararsa bakılsın.', 1, 1, 'Mesajları göremem, aklım biraz orada kalır.', 'Göz göze geliriz. Ama ne düşündüğünü yine bilmem.'], ['Yemeğini bitiren kalksın.', 2, 0, 'Hızlıca yer, gruba dönerim.', 'Sofra on dakikada dağılır. Yine konuşamadık.'], ['Telefon akşamları hiç kullanılmasın.', 0, 1, 'Kararlar yine bensiz verilir.', 'Sofrada olur, ama küskün oturursa sesini yine duyamam.']],
    ilk: 'Grup şu an karar veriyor, dışarıda kalmak istemiyorum. Kısa bir mesaj yazıp telefonu bıraksam olur mu?' },

  { id: 'lakap', ad: 'Lakap', ikon: 'tag', yer: 'Deniz sınıfta Efe’ye bir lakapla sesleniyor. Efe bugün ilk kez karşılık verdi.',
    k: [
      { ad: 'Efe', nin: 'Efe’nin', yi: 'Efe’yi', esya: 'sirt', ciz: { sac: 'kisa', sacRenk: '#2c1b14', ten: T[1], ust: '#4f8a5e', kolRenk: '#42764f', alt: '#3d4458', gozluk: 1 },
        der: 'Bana bir daha öyle seslenme!', anlat: 'İlk gün ben de gülmüştüm. Sonra {i|herkes adımı bırakıp onu söylemeye başladı}. Tahtaya kalkınca arkadan duyuyorum, {d|yüzüm yanıyor, ne diyeceğimi bilemiyorum}. Bugün artık tutamadım.',
        ihtiyac: [['Kendi adıyla çağrılmak', 1, '“Adımı bırakıp” diyor. İstediği şey yalın: kendi adı.'], ['Sınırının ciddiye alınması', 1, 'İlk gün gülmüş, şimdi “Yeter” diyor. Fikrini değiştirebilir; duyulmak istiyor gibi.'], ['Deniz’le arkadaşlığı bitirmek', 0, 'Arkadaşlığı bitirmekten söz etmiyor. Onu rahatsız eden tek bir şey var; herkesin ne söylediğine bak.'], ['Sınıfta hiç şaka yapılmaması', 0, 'Şakaya karşı değil gibi, ilk gün kendisi de gülmüş. Sonra neyin değiştiğine bak.']],
        duygu: [['Utanç', 1, '“Yüzüm yanıyor” diyor. Herkesin önünde olması bunu büyütüyor olabilir.'], ['Öfke', 1, '“Artık tutamadım” diyor. Öfke, bir sınırın aşıldığını haber veriyor olabilir.'], ['Sevinç', 0, 'İlk gün gülmüştü, doğru. Ama tahtaya kalktığı anı nasıl anlattığına bak.'], ['Merak', 0, 'Bir şeyi öğrenmek istediğini gösteren bir söz yok. Tahtadaki ana bak.']] },
      { ad: 'Deniz', nin: 'Deniz’in', yi: 'Deniz’i', esya: 'bisiklet', ciz: { sac: 'kivircik', sacRenk: '#7a4a25', ten: T[3], ust: '#d9783f', kolRenk: '#c2652f', alt: '#44506a' },
        der: 'Şaka yapıyoruz, ne var bunda?', anlat: 'Efe’yle hep şakalaşırız, {i|aramız böyle iyi sanıyordum}. İlk gün o da gülmüştü. Bugün herkesin içinde bağırınca kalakaldım. {d|Onu kırmışım, fark etmemişim}. Bunu söyleyeceğime kendimi savundum.',
        ihtiyac: [['Efe’yle yakınlığını korumak', 1, 'Şakayı, aralarındaki yakınlığın işareti sanmış.'], ['Kötü niyetli sanılmamak', 1, '“Ne var bunda?” derken kendini savunuyor. Kırmak istemediği bilinsin istiyor olabilir.'], ['Efe’yi küçük düşürmek', 0, 'Efe böyle hissetmiş olabilir. Deniz’in anlattığında ise bu niyet görünmüyor; “sanıyordum” dediği yere bak.'], ['Sınıfı güldürüp öne çıkmak', 0, 'Olabilir, ama bunu düşündüren bir söz yok. Efe’yle arasını nasıl anlattığına bak.']],
        duygu: [['Pişmanlık', 1, '“Kırmışım, fark etmemişim” diyor. Efe bunu henüz duymadı.'], ['Suçluluk', 1, 'Yaptığının Efe’yi incittiğini görmüş. Savunmaya geçmesi bundan olabilir.'], ['Hayret', 1, '“Kalakaldım” diyor; Efe’nin tepkisini beklemiyormuş.'], ['Gurur', 0, 'Dışarıdan öyle duyulabilir. Son iki cümlesi ise başka bir şey söylüyor.']] }],
    ortak: 'İkisi de arkadaşlığın sürmesini ve sınıfta rahat olmayı istiyor.',
    oneri: [['Deniz lakabı bıraksın, başkası söylediğinde de “Onun adı Efe” desin.', 2, 2, 'Adımı duymak bana yeter. Yanımda durması da iyi geldi.', 'Kırdığımı bilmiyordum. Şakalaşacak başka şey buluruz.'], ['Lakap yalnızca ikisi baş başayken söylensin.', 1, 2, 'Sınıfta duymam. Ama hoşuma gitmediğini bir daha söylemem gerekecek.', 'Bana uyar, aramızda kalır.'], ['Efe de Deniz’e bir lakap taksın, ödeşsinler.', 0, 1, 'Ben lakap takmak istemiyorum. Adımı istiyorum.', 'Olur. Ama bu iş büyüyecek gibi.'], ['Efe duymazdan gelsin, zamanla unutulur.', 0, 1, 'Tahtada yüzüm yine yanacak.', 'Benim için kolay. Ama onu kırdığımı artık biliyorum.']],
    ilk: 'O lakabı duyunca herkesin önünde utanıyorum. Bana adımla seslenir misin?' },

  { id: 'odunc', ad: 'Ödünç kitap', ikon: 'book-open', yer: 'Can, Nehir’den ödünç aldığı kitabı bugün geri verdi. Kapağı kıvrılmış, bir sayfası lekeli.',
    k: [
      { ad: 'Can', nin: 'Can’ın', yi: 'Can’ı', esya: 'canta', ciz: { sac: 'kisa', sacRenk: '#1f1713', ten: T[2], ust: '#d8b23f', kolRenk: '#bf9a2c', alt: '#3f4a5c' },
        der: 'Altı üstü bir leke, bu kadar büyütme!', anlat: 'Kitap çantamdayken suluğum açılmış. Fark edince {i|kurutmaya, düzeltmeye uğraştım, olmadı}. {d|Nasıl söyleyeceğimi bilemedim, günlerce erteledim}. Sonunda sessizce geri verdim. O bağırınca ben de “Büyütme” dedim.',
        ihtiyac: [['Bilerek yapmadığının bilinmesi', 1, 'Bir kazayı anlatıyor. Özensiz biri sanılmak istemiyor gibi.'], ['Hatasını telafi edebilmek', 1, 'Kurutmaya uğraşmış. Elinden bir şey gelsin istiyor.'], ['Sorumluluktan kurtulmak', 0, '“Büyütme” sözü öyle duyuluyor. Ama kitabı düzeltmek için ne yaptığına bak.'], ['Nehir’i üzmek', 0, 'Bunu düşündüren bir söz yok. Günlerce neyi ertelediğine bak.']],
        duygu: [['Suçluluk', 1, 'Söylemeyi günlerce ertelemiş. İçini rahatsız eden bir şey var.'], ['Utanç', 1, '“Nasıl söyleyeceğimi bilemedim” diyor. Nehir’in yüzüne bakmak zor gelmiş olabilir.'], ['Tedirginlik', 1, 'Nehir’in ne diyeceğinden çekinmiş, o yüzden ertelemiş olabilir.'], ['Rahatlama', 0, 'Kitabı geri verince rahatlamış görünmüyor. Ertelediği günleri nasıl anlattığına bak.']] },
      { ad: 'Nehir', nin: 'Nehir’in', yi: 'Nehir’i', esya: 'kitaplar', ciz: { sac: 'orgu', sacRenk: '#5a3420', ten: T[0], ust: '#a8577f', kolRenk: '#93486d', alt: '#4a5568', etek: 1 },
        der: 'Sana bir daha hiçbir şey vermem!', anlat: 'O kitabı {i|anneannem doğum günümde vermişti, içine yazı da yazmıştı}. Verirken “Dikkat et” demiştim. Can geri getirdiğinde hiçbir şey söylemedi. {d|Lekeyi görünce içim cız etti}.',
        ihtiyac: [['Değer verdiği şeye özen gösterilmesi', 1, 'Kitap anneannesinden kalma bir armağan. Özen, onun için saygı demek olabilir.'], ['Olanın kendisine söylenmesi', 1, '“Hiçbir şey söylemedi” diyor. Leke kadar sessizlik de dokunmuş gibi.'], ['Yeni bir kitap aldırmak', 0, 'Yenisi alınabilir. Ama bu kitabı özel yapan şeye bak: içinde ne yazıyor?'], ['Can’ı herkese kötü tanıtmak', 0, 'Bu, niyet okumak olur. Nehir kitabı ve anneannesini anlatıyor.']],
        duygu: [['Üzüntü', 1, '“İçim cız etti” diyor. Değer verdiği bir şey zarar görmüş.'], ['Hayal kırıklığı', 1, 'Güvenip vermişti, beklediği özeni bulamadı.'], ['Öfke', 1, '“Bir daha vermem!” sert bir söz. Altında incinmiş bir güven var gibi.'], ['Kıskançlık', 0, 'Can’da olan bir şeyi istemiyor. Lekeyi gördüğü ana bak.']] }],
    ortak: 'İkisi de birbirine güvenebilmek istiyor. İkisi de asıl söyleyeceğini henüz söylemedi.',
    oneri: [['Can olanı anlatıp özür dilesin, kitabı onarmanın yolunu birlikte arasınlar.', 2, 2, 'Söyleyince hafifledim. Elimden geleni yapacağım.', 'Anlatması iyi geldi. Yazılı sayfa duruyor, bu da önemli.'], ['Can aynı kitabın yenisini alsın.', 1, 1, 'Alırım. Yine de ne olduğunu anlatamadım.', 'Yenisi güzel olur. Ama anneannemin yazısı onda yok.'], ['Nehir bundan sonra kimseye kitap vermesin.', 0, 1, 'Bu, “Sana güvenmiyorum” demek.', 'Kitaplarım korunur. Ama paylaşmayı seviyordum.'], ['“Kaza olmuş” deyip konuyu kapatsınlar.', 2, 0, 'Bana uyar, zaten bilerek yapmadım.', 'Benim için kapanmadı. Kitabın neden önemli olduğunu soran olmadı.']],
    ilk: 'Kitabına su döküldü, söylemeye çekindim. Senin için değerli olduğunu biliyorum. Nasıl telafi edebilirim?' }
];

/* ---------- Kapak: kilit taşını bekleyen köprü ---------- */
var KAPAK = '<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#c4dedb"/><circle cx="160" cy="44" r="19" fill="#fbe7b4"/><g transform="translate(-26 -21) scale(.62)">' + UZAK + agac(16) + agac(596) + su(0) + KIYI + '<g transform="matrix(-1 0 0 1 600 0)">' + KIYI + '</g>' + iskele() + [0, 1, 2, 4, 5, 6].map(function (n) { return tas(n); }).join('') +
  tas(3, ' transform="translate(0 -62)"') + '<path d="M284 78v-12M300 74v-14M316 78v-12" stroke="#8f7350" stroke-width="3" stroke-linecap="round"/>' +
  '<g transform="translate(136 190)">' + kisi(DURUM[2].k[1].ciz, 'rahat', 'uzat') + '</g><g transform="translate(464 190) scale(-1 1)">' + kisi(DURUM[3].k[0].ciz, 'rahat', 'uzat') + '</g>' + su(1) + '</g></svg>';

var tekrar = null; // “Baştan” denince aynı anlaşmazlık açılır, yeni girişte sıradaki gelir
function karistir(d) { d = d.slice(); for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; } return d; }
// Özel adla başlayan seçenek (Kuzey’le …) küçültülmez
function kucuk(s) { return /^\S+’/.test(s) ? s : s.charAt(0).toLocaleLowerCase('tr') + s.slice(1); }
function buyuk(s) { return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1); }

DO.atolye.ekle({
  id: 'duygu-koprusu', ad: 'İki Kıyı', oda: 'anla', ikon: 'handshake', sure: '4 dk', sira: 5, kapak: KAPAK,
  ozet: 'Tartışan iki kişiyi dinle, isteğin altındaki ihtiyacı bul, köprüyü kur.',
  kur: function (kok, a) {
    var el = a.el, bakilan = a.yukle([]); if (!Array.isArray(bakilan)) bakilan = [];
    var D, S, durYuru = null;

    /* ----- İskelet ----- */
    var giris = el('p', { class: 'giris' }, 'İki kişi, iki kıyı. Önce ikisini de dinle. Sonra isteklerinin altında ne olduğunu ara; buldukça köprüye taş eklenir.');
    var secim = el('div', { class: 'dk-secim', role: 'radiogroup', 'aria-label': 'Anlaşmazlık seç' }, DURUM.map(function (d) {
      return el('label', {}, [el('input', { type: 'radio', name: 'dk-durum', value: d.id, onchange: function () { baslat(d.id); } }), el('span', {}, [a.ikon(d.ikon), d.ad])]);
    }));
    var balon = [0, 1].map(function (i) { return el('div', { class: 'dk-balon dk-k' + i }); });
    var balonlar = el('div', { class: 'dk-balonlar' }, balon.concat([el('i', { class: 'dk-uc dk-u0', 'aria-hidden': 'true' }), el('i', { class: 'dk-uc dk-u1', 'aria-hidden': 'true' })]));
    var cizim = el('div', { class: 'dk-cizim' }), sahne = el('div', { class: 'dk-sahne' }, [balonlar, cizim]);
    var pano = el('section', { class: 'dk-pano', 'aria-label': 'Adım' });
    kok.append(giris, secim, sahne, pano);

    /* ----- Sahne ----- */
    function sahneCiz() {
      cizim.innerHTML = '<svg viewBox="50 40 500 290" role="img"><circle cx="300" cy="78" r="26" fill="#fbe7b4"/>' + UZAK + agac(-40) + agac(640) + su(0) + KIYI + '<g transform="matrix(-1 0 0 1 600 0)">' + KIYI + KIYI_BITKI + '</g>' + KIYI_BITKI +
        '<g transform="translate(82 188)">' + ESYA[D.k[0].esya] + '</g><g transform="translate(520 188)">' + ESYA[D.k[1].esya] + '</g>' +
        '<g class="dk-iskele">' + iskele() + '</g><g class="dk-yol">' + yolCizimi() + '</g>' + [0, 1, 2, 3, 4, 5, 6].map(function (n) { return '<path class="dk-bos" data-bos="' + n + '" d="' + tasYolu(n) + '"/>'; }).join('') + '<g class="dk-taslar"></g><g class="dk-kisi"></g><g class="dk-kisi"></g>' + su(1) + '</svg>';
      S.kisiler = Array.from(cizim.querySelectorAll('.dk-kisi')); S.konum = [125, 475]; [0, 1].forEach(function (i) { hal(i, 'gergin', 'kavus'); }); yerlestir(); anlatim();
    }
    function hal(i, ruh, kol) { S.kisiler[i].innerHTML = kisi(D.k[i].ciz, ruh, kol); }
    function yerlestir(faz) {
      S.kisiler.forEach(function (g, i) {
        var x = S.konum[i], o = D.k[i].ciz.olcek || 1; g.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + yolY(x).toFixed(1) + ') scale(' + (i ? -o : o) + ' ' + o + ')');
        var sal = faz ? Math.sin(faz * 9 + i) * 15 : 0; g.querySelector('.dk-b1').setAttribute('transform', 'rotate(' + sal + ' -7 -46)'); g.querySelector('.dk-b2').setAttribute('transform', 'rotate(' + -sal + ' 7 -46)');
      });
    }
    function yuru(hedef) {
      if (durYuru) durYuru(); var ilk = S.konum.slice(), sn = Math.max(Math.abs(hedef[0] - ilk[0]), Math.abs(hedef[1] - ilk[1])) / 95;
      if (a.sakin || sn < .05) { S.konum = hedef; yerlestir(); return; }
      durYuru = a.kare(function (t) { var p = Math.min(1, t / sn), e = p * p * (3 - 2 * p); S.konum = ilk.map(function (x, i) { return x + (hedef[i] - x) * e; }); yerlestir(p < 1 ? t : 0); if (p >= 1) return false; });
    }
    function tasKoy(n) {
      if (S.taslar[n]) return; S.taslar[n] = true; cizim.querySelector('.dk-taslar').insertAdjacentHTML('beforeend', tas(n));
      cizim.querySelector('[data-bos="' + n + '"]').remove(); a.nota(n === 3 ? 196 : [131, 147, 165, 0, 165, 147, 131][n], .5, { tur: 'triangle', guc: .12, gecik: a.sakin ? 0 : .35 }); anlatim();
    }
    function anlatim() {
      var n = Object.keys(S.taslar).length, m = D.k[0].ad + ' sol kıyıda, ' + kucukAd(1) + ' sağ kıyıda. ';
      if (n === 7) m = 'Köprü tamam. ' + [0, 1].map(function (i) { return D.k[i].ad + ' ' + ['kendi kıyısında', 'köprüde, biraz yaklaşmış', 'köprünün ortasında'][S.adim ? S.adim[i] : 0]; }).join(', ') + '.'; else m += n ? 'Köprüde ' + n + ' taş var, ' + (7 - n) + ' boşluk kaldı.' : 'Aralarında yalnızca bir iskele var.';
      cizim.firstChild.setAttribute('aria-label', m);
    }
    function kucukAd(i) { return D.k[i].ad === 'Babası' ? 'babası' : D.k[i].ad; }

    /* ----- Konuşma balonları ----- */
    function balonCiz() {
      balon.forEach(function (b, i) {
        var k = D.k[i], y = S.yanit[i];
        b.replaceChildren(el('strong', {}, k.ad), el('p', {}, '“' + k.der + '”'), y.ihtiyac ? el('p', { class: 'dk-alt' }, 'Altında: ' + kucuk(y.ihtiyac)) : '', y.duygu ? el('p', { class: 'dk-alt dk-his', 'data-kume': DO.duygu(y.duygu).kume }, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), y.duygu]) : '');
      });
    }
    function balonSoz(sozler) { balonlar.classList.add('dk-ucsuz'); balon.forEach(function (b, i) { b.replaceChildren(el('strong', {}, D.k[i].ad), el('p', {}, '“' + sozler[i] + '”')); }); }

    /* ----- Pano yardımcıları ----- */
    // {i|..} ve {d|..} ipuçlarını, taş konduktan sonra altı çizili gösterir
    function anlati(i) {
      var y = S.yanit[i], p = el('p', { class: 'dk-soz' });
      D.k[i].anlat.split(/(\{[id]\|[^}]*\})/).forEach(function (s) { var m = /^\{([id])\|(.*)\}$/.exec(s); if (!m) p.append(s); else p.append((m[1] === 'i' ? y.ihtiyac : y.duygu) ? el('mark', {}, m[2]) : m[2]); });
      return el('div', { class: 'dk-anlati dk-k' + i }, [el('strong', {}, D.k[i].ad + ' anlatıyor'), p]);
    }
    var ADIM = ['Dinle', 'İhtiyaç', 'Duygu', 'Ortak yan', 'Öneri'];
    function panoya(baslik, icerik, odaksiz, adim) {
      var h = el('h3', { tabindex: '-1' }, [el('span', { class: 'dk-adim' }, adim ? 'Adım ' + adim + '/5 · ' + ADIM[adim - 1] : 'Son söz'), ' ', el('span', {}, baslik)]); pano.replaceChildren(); pano.append(h); icerik.forEach(function (x) { if (x) pano.append(x); });
      if (odaksiz) return; h.focus({ preventScroll: true }); gorunsun();
    }
    function gorunsun() { var g = document.getElementById('at-govde'), u = sahne.getBoundingClientRect().top - g.getBoundingClientRect().top; if (u < 0 || pano.getBoundingClientRect().top > innerHeight - 260) g.scrollBy({ top: u - 8, behavior: a.sakin ? 'auto' : 'smooth' }); }
    function devam(yazi, f) { return el('div', { class: 'at-dugmeler' }, el('button', { type: 'button', class: 'dugme', onclick: f }, yazi)); }

    /* ----- 1. adım: dinle ----- */
    function dinle() {
      var yer = el('div', { class: 'dk-ikili' }), alt = el('div', {});
      [0, 1].forEach(function (i) {
        var kutu = el('div', { 'aria-live': 'polite' }), b = el('button', { type: 'button', class: 'dugme ikincil dk-dinle', onclick: function () {
          var odak = document.activeElement === b; giris.hidden = true; S.dinlenen[i] = true; var ani = anlati(i); ani.tabIndex = -1; kutu.replaceChildren(ani); if (odak) ani.focus({ preventScroll: true }); tasKoy(i ? 6 : 0);
          if (S.dinlenen[0] && S.dinlenen[1]) alt.replaceChildren(devam('İsteklerin altına bak', function () { sor(0, 'ihtiyac'); }));
        } }, [a.ikon('ear'), D.k[i].ad === 'Babası' ? 'Babasını dinle' : D.k[i].yi + ' dinle']); kutu.append(b); yer.append(kutu);
      });
      panoya('Önce ikisini de dinle', [el('p', {}, D.yer), yer, alt], true, 1);
    }

    /* ----- 2-3. adım: ihtiyaç ve duygu ----- */
    function sor(i, tur) {
      var k = D.k[i], ih = tur === 'ihtiyac', geri = el('p', { class: 'dk-geri', role: 'status' }), alt = el('div', {}), aniYer = el('div', {}, anlati(i));
      var ops = el('div', { class: 'dk-secenekler', role: 'group', 'aria-label': ih ? 'Olası ihtiyaçlar' : 'Olası duygular' }, karistir(k[tur]).map(function (s) {
        var b = el('button', { type: 'button', class: 'dk-sec', onclick: function () {
          if (S.yanit[i][tur]) return; geri.textContent = s[2];
          if (!s[1]) { b.classList.add('dk-bakildi'); b.setAttribute('aria-describedby', 'dk-geri'); geri.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' }); return; }
          S.yanit[i][tur] = s[0]; b.classList.add('dk-konan'); b.prepend(a.ikon('check')); b.setAttribute('aria-pressed', 'true');
          ops.replaceChildren(b); pano.append(aniYer);
          aniYer.replaceChildren(anlati(i)); balonCiz(); tasKoy(ih ? (i ? 5 : 1) : (i ? 4 : 2)); hal(i, 'dusun', ih ? 'kavus' : 'yan'); yerlestir();
          var son = i && !ih; alt.append(devam(son ? 'Kilit taşına geç' : 'Sıradaki taş', function () { if (son) kilit(); else if (i) sor(0, 'duygu'); else sor(1, tur); })); alt.querySelector('button').focus({ preventScroll: true }); gorunsun();
        } }, [ih ? null : el('span', { class: 'nokta', 'data-kume': DO.duygu(s[0]).kume, 'aria-hidden': 'true' }), s[0]]); return b;
      })); geri.id = 'dk-geri';
      panoya(buyuk(k.nin) + (ih ? ' bu isteğinin altında ne olabilir?' : ' içinden hangi duygu geçiyor olabilir?'), [aniYer, el('p', { class: 'kucuk soluk' }, 'Birden çok yanıt uyabilir. Emin değilsen ' + k.nin + ' anlattıklarına yeniden bak.'), ops, geri, alt], false, ih ? 2 : 3);
    }

    /* ----- 4. adım: kilit taşı ----- */
    function kilit() {
      var alt = el('div', {}, [el('p', {}, 'Kemeri ayakta tutan, en ortadaki kilit taşıdır. Bu köprüde o taş, ikisinin de istediği ortak şey. Sence ne olabilir? Bir an düşün, sonra taşı koy.'), devam('Kilit taşını koy', function () {
        tasKoy(3); sahne.classList.add('dk-tamam'); [0, 1].forEach(function (i) { hal(i, 'rahat', 'yan'); }); yerlestir();
        var p = el('p', { class: 'dk-ortak', tabindex: '-1' }, D.ortak); pano.querySelector('h3').lastChild.textContent = 'Köprü artık kendi başına duruyor'; alt.replaceChildren(p, el('p', {}, 'İskele artık gerekmiyor, taşlar birbirini tutuyor. Aynı fikirde değiller, ama artık birbirlerine yürüyebilirler.'), devam('Ortada buluşmayı dene', oneriler)); p.focus({ preventScroll: true }); gorunsun();
      })]);
      panoya('Ortada bir boşluk kaldı', [alt], false, 4);
    }

    /* ----- 5. adım: ortada buluşma önerileri ----- */
    function yaklastir(ad, soz) {
      S.adim = ad; var ort = ad[0] === 2 && ad[1] === 2, A = [125, 212, ort ? 266 : 258], B = [475, 388, ort ? 334 : 342];
      [0, 1].forEach(function (i) { hal(i, ['gergin', 'dusun', 'rahat'][ad[i]], ort ? 'uzat' : ad[i] ? 'yan' : 'kavus'); }); yuru([A[ad[0]], B[ad[1]]]); if (soz) balonSoz(soz); anlatim(); if (ort) { a.nota(262, .8, { guc: .08, gecik: .2 }); a.nota(330, 1, { guc: .08, gecik: .45 }); }
    }
    function yorum(ad) {
      var t = ad[0] + ad[1]; if (t === 4) return 'İkisi de ortaya geldi. İki ihtiyaç da bu önerinin içinde yer buluyor.';
      if (!ad[0] && !ad[1]) return 'İkisi de kıyısında kaldı. Eşit olmak her zaman yetmiyor.';
      var ger = ad[0] < ad[1] ? 0 : ad[1] < ad[0] ? 1 : -1; if (ger < 0) return 'İkisi de biraz yaklaştı. Bu da olur; balonlardaki sorular konuşulursa ortaya varabilirler.';
      return ad[ger] ? buyuk(D.k[ger].nin) + ' aklında hâlâ bir soru var. Bu da olur; öneriye küçük bir ek gerekebilir.' : 'Bu öneride ' + D.k[ger].nin + ' ihtiyacı dışarıda kalmış görünüyor. Balondaki sözüne bak.';
    }
    function oneriler() {
      var y = S.yanit, geri = el('p', { class: 'dk-geri', role: 'status' }), alt = el('div', {}), secili = null, on = el('p', {}, D.k[0].ad + ' için önemli olan: ' + kucuk(y[0].ihtiyac) + '. ' + D.k[1].ad + ' için: ' + kucuk(y[1].ihtiyac) + '. Birkaç öneriyi dene, nereye kadar yürüdüklerine bak.');
      function sectir(metin, ad, soz) { S.oneri = metin; yaklastir(ad, soz); geri.textContent = yorum(ad); if (!alt.firstChild) on.replaceWith(geri, alt); if (!alt.firstChild) alt.append(devam('Bu öneride karar kıl', bitis)); gorunsun(); }
      var ops = el('div', { class: 'dk-secenekler dk-tek', role: 'group', 'aria-label': 'Öneriler' }, karistir(D.oneri).map(function (o) {
        var b = el('button', { type: 'button', class: 'dk-sec', 'aria-pressed': 'false', onclick: function () { isaret(b); sectir(o[0], [o[1], o[2]], [o[3], o[4]]); } }, o[0]); return b;
      }));
      function isaret(b) { if (secili) { secili.classList.remove('dk-konan'); secili.setAttribute('aria-pressed', 'false'); } secili = b; if (b) { b.classList.add('dk-konan'); b.setAttribute('aria-pressed', 'true'); } }
      // Kendi önerisi: iki kişinin ne kadar yaklaşacağına yazan karar verir
      var alan = el('textarea', { class: 'alan', id: 'dk-oneri', rows: 2, maxlength: 240 }), kendiAd = [1, 1];
      var kendi = el('details', { class: 'dk-kendi' }, [el('summary', {}, 'Kendi önerini yaz'), el('div', { class: 'dk-kendi-ic' }, [el('label', { for: 'dk-oneri' }, 'İki ihtiyacı da düşünen bir öneri'), alan].concat([0, 1].map(function (i) {
        return el('fieldset', {}, [el('legend', {}, D.k[i].ad + ' bu öneriyi duyunca')].concat(['Kıyısında kalır', 'Biraz yaklaşır', 'Ortaya gelir'].map(function (m, n) { return el('label', {}, [el('input', { type: 'radio', name: 'dk-y' + i, value: n, checked: n === 1, onchange: function () { kendiAd[i] = n; } }), el('span', {}, m)]); })));
      }), el('button', { type: 'button', class: 'dugme ikincil', onclick: function () {
        var m = alan.value.trim(); if (!m) { a.bildir('Önce önerini bir cümleyle yaz.'); alan.focus(); return; } isaret(null); var soz = ['Bu bana uymadı, neyi kaçırdığımızı konuşalım.', 'Olabilir. Bir şey daha konuşsak iyi olur.', 'Buna varım.']; sectir(m, kendiAd.slice(), [soz[kendiAd[0]], soz[kendiAd[1]]]);
      } }, 'Köprüde dene')))]);
      panoya('Hangi öneri ikisini ortaya getirir?', [on, geri, alt, ops, kendi], false, 5);
      a.guvenli(alan);
    }

    /* ----- Bitiş ----- */
    function bitis() {
      var y = S.yanit, ort = S.adim[0] === 2 && S.adim[1] === 2;
      var alan = el('textarea', { class: 'alan', id: 'dk-ilk', rows: 2, maxlength: 200 }), alt = devam('Köprüyü tamamla', tamam);
      var ozet = el('ul', { class: 'dk-ozet', 'aria-label': 'Bulduğun taşlar' }, D.k.map(function (k, i) { return el('li', {}, [el('strong', {}, k.ad + ': '), kucuk(y[i].ihtiyac) + ' ', a.duygu(y[i].duygu)]); }));
      panoya('Söze nasıl başlanır?', [ozet, el('p', { class: 'dk-ilk' }, '“' + D.ilk + '”'), el('p', {}, 'Bu, ' + D.k[0].nin + ' söyleyebileceği bir ilk cümle; yalnızca bir örnek. İçinde bir ihtiyaç, bir de merak sorusu var. İkisi birden köprünün ilk taşı olabilir.'),
        el('div', { class: 'dk-yaz' }, [el('label', { for: 'dk-ilk' }, 'İstersen kendi sözlerinle yaz: ' + D.k[1].ad + ' söze nasıl başlayabilir?'), alan]), alt]);
      a.guvenli(alan);
      function tamam() {
        var m = alan.value.trim(), sonraki; S.bitti = true; alan.readOnly = true;
        if (bakilan.indexOf(D.id) < 0) bakilan.push(D.id); if (bakilan.length >= DURUM.length) bakilan = [D.id]; a.kaydet(bakilan); sonraki = siradaki();
        alt.replaceChildren(el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { baslat(sonraki.id); pano.querySelector('h3').focus({ preventScroll: true }); gorunsun(); } }, [a.ikon(sonraki.ikon), 'Başka bir kıyı: ' + sonraki.ad]));
        a.bitir({ baslik: ort ? 'Ortada buluştular' : 'Köprü kuruldu', metin: (ort ? 'Sen iki tarafı da dinledin, iki ihtiyacı da aynı öneriye sığdırdın.' : 'Henüz tam ortada değiller, ama artık birbirlerini duyabiliyorlar. Bazı anlaşmazlıklar birkaç konuşma ister.') + ' Ne istediklerini herkes duymuştu; neden istediklerini sen aradın. Kendi başına çözemediğin bir anlaşmazlıkta güvendiğin bir yetişkinden de yardım isteyebilirsin.',
          duygular: [y[0].duygu, y[1].duygu].filter(function (x, i, d) { return d.indexOf(x) === i; }), not: 'İki Kıyı, ' + D.ad + '. ' + cumleler() + ' Önerim: ' + S.oneri + (m ? ' İlk cümlem: ' + m : '') });
      }
    }
    function cumleler() { return D.k.map(function (k, i) { return buyuk(k.nin) + ' isteğinin altında şu olabilir: ' + kucuk(S.yanit[i].ihtiyac) + ' (' + S.yanit[i].duygu.toLocaleLowerCase('tr') + ').'; }).join(' '); }
    function siradaki() { return DURUM.find(function (d) { return bakilan.indexOf(d.id) < 0; }) || DURUM[0]; }

    function baslat(id) {
      if (durYuru) durYuru(); var b = kok.querySelector('.at-bitis'); if (b) b.remove();
      D = DURUM.find(function (d) { return d.id === id; }); S = { taslar: {}, dinlenen: [], yanit: [{}, {}], adim: null, oneri: '', bitti: false };
      sahne.classList.remove('dk-tamam'); balonlar.classList.remove('dk-ucsuz');
      secim.querySelectorAll('input').forEach(function (r) { r.checked = r.value === id; if (r.checked) { var l = r.parentNode; secim.scrollLeft = l.offsetLeft - (secim.clientWidth - l.offsetWidth) / 2; } });
      sahneCiz(); balonCiz(); dinle();
    }
    baslat(tekrar || siradaki().id);
    return function () { tekrar = S.bitti ? D.id : null; setTimeout(function () { tekrar = null; }, 0); };
  }
});
