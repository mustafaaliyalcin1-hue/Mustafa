// KİTAP KAPAĞI TASARLA — sekiz düzen, sekiz renk takımı, on altı motif. Ön, sırt ve arka tek bir açılımdan kesilir.
// Koordinatlar: ön kapak x 0..4, sırt -52..0, arka kapak -452..-52; yükseklik hep 600.

/* ---------- Çizim takımı ---------- */
function ozn(ek) { return ek ? ' ' + (typeof ek === 'number' ? 'opacity="' + ek + '"' : ek) : ''; }
function yol(d, renk, ek) { return '<path d="' + d + '" fill="' + renk + '"' + ozn(ek) + '/>'; }
function hat(d, renk, kalin, ek) { return '<path d="' + d + '" fill="none" stroke="' + renk + '" stroke-width="' + kalin + '" stroke-linecap="round" stroke-linejoin="round"' + ozn(ek) + '/>'; }
function daire(x, y, r, renk, ek) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + renk + '"' + ozn(ek) + '/>'; }
function oval(x, y, rx, ry, renk, ek) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + renk + '"' + ozn(ek) + '/>'; }
function kutu(x, y, g, h, renk, ek) { return '<rect x="' + x + '" y="' + y + '" width="' + g + '" height="' + h + '" fill="' + renk + '"' + ozn(ek) + '/>'; }
function grup(donusum, ic, ek) { return '<g transform="' + donusum + '"' + ozn(ek) + '>' + ic + '</g>'; }
function kez(n, f) { var s = ''; for (var i = 0; i < n; i++) s += f(i); return s; }
function rasgele(t) { var s = t * 7919 % 2147483647 || 1; return function (a, b) { s = s * 48271 % 2147483647; return Math.round((a + (b - a) * s / 2147483647) * 10) / 10; }; }
function kacis(m) { return String(m).replace(/[&<>"]/g, function (h) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[h]; }); }

/* ---------- Renk takımları ---------- */
// g zemin, g2 açık zemin, d daire, y yer, y2 koyu yer, v vurgu, v2 ikinci vurgu, i kâğıt, s kâğıdın gölgesi, k mürekkep
var RENK = {
  vapur: { ad: 'Gece vapuru', soz: 'koyu deniz, turuncu ışık', g: '#1b3a55', g2: '#2b5674', d: '#4a86a0', y: '#143049', y2: '#0c2033', v: '#f2a541', v2: '#d9604c', i: '#f8edd6', s: '#cdbd9c', k: '#0b1822' },
  kiremit: { ad: 'Kiremit dam', soz: 'sıcak toprak, akşam sarısı', g: '#b1452e', g2: '#a93f2b', d: '#e08a5c', y: '#8a3226', y2: '#571d19', v: '#f6c766', v2: '#2f7372', i: '#fdf1df', s: '#e3bf9b', k: '#2c0f0c' },
  zeytin: { ad: 'Zeytinlik', soz: 'tozlu yeşil, öğle güneşi', g: '#5d6d3c', g2: '#64763f', d: '#9dac6c', y: '#47552f', y2: '#2b361f', v: '#f3d677', v2: '#cc643e', i: '#faf5e0', s: '#cfcaa0', k: '#1a2212' },
  leylak: { ad: 'Leylak saati', soz: 'mor alacakaranlık, şeftali', g: '#5f4f83', g2: '#6f5e95', d: '#a08fc6', y: '#483b69', y2: '#2d2446', v: '#f9b9a2', v2: '#f4cf6e', i: '#fdf3ee', s: '#d3c0d6', k: '#1e1730' },
  kar: { ad: 'Kar günü', soz: 'buz mavisi, kırmızı atkı', g: '#b3cbd3', g2: '#c6d9de', d: '#86abb8', y: '#7fa3b0', y2: '#234653', v: '#cf4238', v2: '#efb040', i: '#ffffff', s: '#dbe5e8', k: '#142b35' },
  kumsal: { ad: 'Boş kumsal', soz: 'ılık kum, derin yeşil su', g: '#e2bd80', g2: '#eacb96', d: '#cf9a55', y: '#2b7680', y2: '#174b54', v: '#d24c33', v2: '#2b7680', i: '#fff8e8', s: '#efd9b0', k: '#132e34' },
  nar: { ad: 'Nar tanesi', soz: 'koyu kırmızı, bakır, nane', g: '#7d1f35', g2: '#8f2b44', d: '#bb5468', y: '#5f162a', y2: '#390b19', v: '#f4bb55', v2: '#6db29c', i: '#fdece2', s: '#dcb0a8', k: '#22050d' },
  murekkep: { ad: 'Mürekkep', soz: 'saman kâğıt, siyah, tek kırmızı', g: '#d8c9ab', g2: '#e0d3b8', d: '#b9a784', y: '#4a4743', y2: '#23211f', v: '#c93626', v2: '#4a4743', i: '#fffaf0', s: '#eadfc8', k: '#1a1817' }
};
function parlaklik(r) { return [1, 3, 5].reduce(function (t, n, i) { var v = parseInt(r.substr(n, 2), 16) / 255; return t + [.2126, .7152, .0722][i] * (v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); }, 0); }
function karsitlik(a, b) { var x = parlaklik(a), y = parlaklik(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
// Verilen zemin üstünde en rahat okunan yazı rengi
function yaziRengi(R, zemin) { return karsitlik(R.i, R[zemin]) >= karsitlik(R.k, R[zemin]) ? R.i : R.k; }

/* ---------- Motifler: 200x200 kutu, taban y=190 ---------- */
// yer: kara (toprağa basar), su (dalgada durur), hava (uçar)
var MOTIF = {
  semsiye: { ad: 'Şemsiye', yer: 'kara', fikir: ['Yağmurdan Önce Gelen', 'İki Kişilik Şemsiye', 'Dördüncü Durak', 'Islak Ayakkabılar', 'Yağmur Dinince'], ciz: function (R) {
    return hat('M100 90V166q0 20-18 20t-17-18', R.i, 7) + yol('M16 104C18 50 56 20 100 20s82 30 84 84q-21-19-42 0-21-19-42 0-21-19-42 0-21-19-42 0z', R.v) +
      yol('M100 20C72 36 60 66 58 104q21-19 42 0 21-19 42 0C140 66 128 36 100 20z', R.i) + yol('M100 20v84q21-19 42 0C140 66 128 36 100 20z', R.s) + yol('M100 20c44 0 82 30 84 84q-21-19-42 0C140 66 128 36 100 20z', R.k, .16) + hat('M100 20V9', R.i, 6);
  } },
  gemi: { ad: 'Kâğıt gemi', yer: 'su', fikir: ['Kâğıttan Kaptan', 'Su Birikintisinden Denize', 'Islanan Harfler', 'Derenin Götürdüğü', 'Tek Yelkenli Sır'], ciz: function (R) {
    return yol('M100 34l52 104H48z', R.i) + yol('M100 34l52 104h-52z', R.s) + yol('M12 102l88 34v50H48z', R.i) + yol('M188 102l-88 34v50h52z', R.s) + hat('M100 136v50M12 102l88 34 88-34', R.k, 1.6, .4) +
      hat('M100 34V10', R.i, 3) + yol('M101 9l30 9-30 10z', R.v) + hat('M36 124l34 13M34 132l30 12', R.v2, 2.4, .7);
  } },
  ucurtma: { ad: 'Uçurtma', yer: 'hava', fikir: ['İpin Öteki Ucu', 'Rüzgâr Sözü', 'Çatıdaki Uçurtma', 'Gökyüzüne Bağlı', 'Kuyruğu Kopan Uçurtma'], ciz: function (R) {
    return hat('M78 134c-14 14-34 8-42 24s6 26-12 34', R.i, 3) + [[60, 148, 20], [37, 166, 70], [28, 186, 10]].map(function (n) { return grup('translate(' + n[0] + ' ' + n[1] + ') rotate(' + n[2] + ')', yol('M0 0l-12-7v14zM0 0l12-7v14z', R.v2) + daire(0, 0, 2.6, R.i)); }).join('') +
      grup('rotate(24 100 100)', yol('M100 4L46 66h54z', R.v) + yol('M100 4l54 62h-54z', R.i) + yol('M46 66l54 76V66z', R.i) + yol('M154 66l-54 76V66z', R.v) + yol('M154 66l-54 76V4z', R.k, .12) + hat('M100 4v138M46 66h108', R.k, 2.2, .7) + daire(100, 66, 9, R.v2));
  } },
  anahtar: { ad: 'Anahtar', yer: 'kara', fikir: ['Hiçbir Kapıya Uymayan', 'Yedinci Çekmece', 'Cebimdeki Anahtar', 'Paspasın Altı', 'Kilidini Arayan Anahtar'], ciz: function (R) {
    return '<path fill-rule="evenodd" fill="' + R.v + '" d="M100 6c18 0 28 12 27 26 14-1 26 9 26 25s-13 26-27 25c0 8-6 12-14 14v94H88V96c-8-2-14-6-14-14-14 1-27-9-27-25s12-26 26-25C72 18 82 6 100 6zm0 15a12 12 0 1 0 .1 0zM74 46a11 11 0 1 0 .1 0zm52 0a11 11 0 1 0 .1 0z"/>' +
      yol('M112 132h28v14h-10v10h10v14h-28z', R.v) + yol('M104 96h8v94h-8z', R.k, .2) + kutu(82, 98, 36, 9, R.v2, 'rx="3"') + kutu(84, 112, 32, 5, R.i, 'rx="2"') + daire(100, 57, 8, R.v2) + hat('M94 122v60', R.i, 2.5, .7);
  } },
  kule: { ad: 'Deniz feneri', yer: 'kara', fikir: ['Işığı Kim Yakıyor?', 'Sis Gecesi', 'Adanın Son Nöbeti', 'Uzaktaki Işık', 'Fenerin Bekçisi Kim?'], ciz: function (R) {
    return yol('M88 44L-30 14v62z', R.v, .4) + yol('M112 44l118-30v62z', R.v, .4) + yol('M78 72h44l12 118H66z', R.i) + yol('M75.5 96h49l2.4 24H73z', R.v2) + yol('M70.6 144h58.8l2.4 24H68.2z', R.v2) + yol('M104 72h18l12 118h-22z', R.k, .16) +
      kutu(70, 64, 60, 9, R.s, 'rx="2"') + hat('M72 64V54M86 64V54M100 64V54M114 64V54M128 64V54M70 54h60', R.i, 2) + kutu(86, 30, 28, 34, R.v) + hat('M95 30v34M105 30v34', R.k, 2, .6) + yol('M80 32q4-20 20-24 16 4 20 24z', R.v2) + daire(100, 6, 4, R.i) +
      yol('M92 190v-16q8-10 16 0v16z', R.k) + kutu(94, 124, 10, 13, R.k, 'rx="4"');
  } },
  kedi: { ad: 'Kedi', yer: 'kara', fikir: ['Pencereden Bakan', 'Apartmanın Kedisi', 'Üçüncü Kattaki Sessizlik', 'Dokuzuncu Gün', 'Kimsenin Kedisi'], ciz: function (R) {
    return hat('M136 180c34 8 52-10 46-36-4-16-20-14-20-2', R.i, 14) + hat('M181 140c-4-12-18-11-19 0', R.v, 14) + yol('M100 70c-34 4-52 48-48 104 1 10 6 16 16 16h64c10 0 15-6 16-16 4-56-14-100-48-104z', R.i) + yol('M112 72c24 12 38 52 36 102-1 10-6 16-16 16h-12c14-34 12-84-8-118z', R.s) +
      yol('M64 60L58 14l26 16q16-5 32 0l26-16-6 46q-4 30-36 30T64 60z', R.i) + yol('M64 60L58 14l26 16q-12 8-14 24z', R.v) + yol('M116 30l26-16-6 46q-2 14-12 22 6-26-8-52z', R.s) + yol('M63 26l14 9q-7 5-9 13zM137 26l-14 9q7 5 9 13z', R.v2) +
      hat('M100 100v14M90 104l-4 12M110 104l4 12', R.v, 5) + hat('M60 132q8-3 14 2M58 150q8-3 14 2M140 132q-8-3-14 2M142 150q-8-3-14 2', R.v, 5) + yol('M70 82q30 16 60 0l3 11q-33 17-66 0z', R.v2) + daire(100, 101, 6, R.v);
  } },
  bisiklet: { ad: 'Bisiklet', yer: 'kara', fikir: ['Yokuş Aşağı', 'Zili Bozuk Bisiklet', 'Mahallenin Öbür Ucu', 'İki Tekerlek, Bir Söz', 'Frene Basmadan'], ciz: function (R) {
    var teker = function (x) { return '<circle cx="' + x + '" cy="150" r="37" fill="none" stroke="' + R.i + '" stroke-width="6"/>' + grup('translate(' + x + ' 150)', kez(6, function (i) { return grup('rotate(' + i * 30 + ')', hat('M0-34V34', R.i, 1.2, .75)); }) + daire(0, 0, 5, R.i)); };
    return teker(42) + teker(158) + hat('M42 150h52L78 88 42 150M80 98l54-6M94 150l42-48M130 78l28 72', R.v, 7.5) + hat('M130 78q-2-12 10-12h10', R.i, 5.5) + hat('M78 88l-3-10', R.i, 5) + yol('M56 72q22-4 38 2 1 7-9 7H64q-9 0-8-9z', R.v2) + daire(94, 150, 9, R.i) + daire(94, 150, 4, R.k) + hat('M94 150l9 16h10', R.i, 4) +
      yol('M142 82h42l-6 28h-30z', R.i) + hat('M146 91h35M147 100h32M154 82l2 28M163 82v28M172 82l-2 28', R.k, 1.5, .45) + daire(152, 76, 8, R.v2) + daire(166, 71, 9, R.v) + daire(178, 77, 7, R.v2) + daire(152, 76, 2.8, R.i) + daire(166, 71, 3, R.i) + daire(178, 77, 2.5, R.i);
  } },
  agac: { ad: 'Salıncaklı ağaç', yer: 'kara', fikir: ['Gölgesi Büyük Ağaç', 'Salıncak Boşken', 'Bahçedeki Yaşlı Dost', 'Dallardaki İsimler', 'En Üst Dal'], ciz: function (R) {
    return hat('M150 98v66M176 98v66', R.i, 2.2) + kutu(144, 163, 38, 6, R.i, 'rx="2"') + yol('M66 190q12-20 10-60l-20-32 8-5 18 22 2-34h14l2 40 78-24 3 8-77 30q-2 40 14 55z', R.s) + yol('M92 190q-2-60 0-108h6l2 40-1 23q2 34 16 45z', R.k, .2) +
      [[48, 78, 34], [134, 60, 40], [92, 44, 42], [164, 80, 22]].map(function (n) { return daire(n[0], n[1], n[2], R.v2); }).join('') + [[40, 68, 20], [84, 32, 26], [130, 44, 23]].map(function (n) { return daire(n[0], n[1], n[2], R.i, .14); }).join('') +
      [[34, 84], [58, 64], [78, 26], [104, 56], [128, 32], [146, 74], [168, 84], [82, 80]].map(function (n) { return daire(n[0], n[1], 6, R.v) + daire(n[0] - 2, n[1] - 2, 1.6, R.i, .8); }).join('');
  } },
  mektup: { ad: 'Mektup', yer: 'hava', fikir: ['Adresi Eksik', 'Geç Gelen Mektup', 'Pulun Altındaki Not', 'Sevgili Kimse', 'Yazıp Göndermediklerim'], ciz: function (R) {
    return grup('rotate(-7 100 100)', yol('M36 30h128v90H36z', R.i) + hat('M52 48h80M52 62h94M52 76h60', R.k, 3, .35) + yol('M16 74l84 58 84-58v98H16z', R.s) + yol('M16 172l70-52 14 10 14-10 70 52z', R.i) + hat('M16 74l84 58 84-58', R.k, 1.8, .4) + hat('M16 172l68-50M184 172l-68-50', R.k, 1.8, .4) + daire(100, 132, 17, R.v) + daire(100, 132, 11.5, R.k, .16) + yol('M100 124q9 7 0 16-9-9 0-16z', R.i));
  } },
  balina: { ad: 'Balina', yer: 'su', fikir: ['Derinden Gelen Ses', 'Denizin Büyük Sırrı', 'Balinaya Yol Soran Çocuk', 'Suyun Altındaki Şarkı', 'Okyanus Kadar Sabır'], ciz: function (R) {
    return hat('M62 58c0-18-6-26-20-28M62 58c0-18 6-26 20-28M62 58V22', R.i, 5) + yol('M8 136C8 90 44 66 86 70c36 3 44 34 62 30 10-3 10-18 6-30-14-2-24-12-24-28 16-2 28 5 32 17 6-12 18-18 33-15-1 18-10 28-24 30 12 54-6 98-64 104C44 184 8 176 8 136z', R.v2) +
      yol('M9 144c30 12 70 14 104-2 10 22-6 32-6 36-54 6-94-4-98-34z', R.i) + hat('M22 158q34 10 74 2M34 170q28 6 58 1', R.k, 1.8, .35) + yol('M82 138q26 0 34 26-26 2-40-16z', R.k, .3) + daire(42, 126, 5.5, R.k) + daire(40.5, 124.5, 1.8, R.i) + hat('M14 144q12 8 26 6', R.k, 2.4, .55) + daire(104, 92, 4, R.i, .5) + daire(120, 106, 3, R.i, .5) + daire(90, 84, 2.6, R.i, .5);
  } },
  kus: { ad: 'Daldaki kuş', yer: 'hava', fikir: ['Dala Geri Dönen', 'Bir Kanatlık Cesaret', 'Sabahın İlk Sesi', 'Kışı Burada Geçiren', 'Tek Başına Öten'], ciz: function (R) {
    return hat('M4 172q90-20 192-8', R.s, 8) + hat('M150 162q14-14 30-16', R.s, 5) + yol('M182 146q6-18 22-18-2 18-22 18zM30 168q-14-10-12-26 16 6 12 26zM58 164q2-16 16-20 2 16-16 20z', R.v2) + hat('M92 144v18M108 144v18', R.i, 4) +
      yol('M126 112l66 8-10 10 6 8-54 4z', R.v2) + yol('M38 78c2-28 24-42 46-38 26 4 34 26 52 48 14 18 14 40-6 50-24 12-66 10-82-16-8-14-12-28-10-44z', R.v) + yol('M50 100c12 14 24 16 40 14-4 14 8 22 18 32-26 6-50-2-60-24z', R.i) + yol('M88 76c26-2 50 18 58 56-30 4-62-10-58-56z', R.v2) + hat('M100 90q20 10 32 32M96 102q12 12 26 22', R.i, 2.6, .8) +
      yol('M39 64L14 74l26 10z', R.i) + daire(62, 66, 6, R.k) + daire(60, 64, 2, R.i);
  } },
  ev: { ad: 'Işıklı ev', yer: 'kara', fikir: ['Işığı Açık Ev', 'Taşındığımız Gün', 'Sokağın Sonu', 'Perdesi Kapanmayan Pencere', 'Yeni Komşular'], ciz: function (R) {
    return hat('M142 34c-10-10 10-14 0-26', R.i, 4, .7) + kutu(132, 40, 20, 44, R.v2) + kutu(129, 38, 26, 7, R.i) + kutu(32, 94, 136, 96, R.i) + kutu(118, 94, 50, 96, R.s) + yol('M100 26L14 98h172z', R.v) + yol('M100 26l18 72h68z', R.k, .15) + hat('M14 98h172', R.k, 3, .3) + daire(94, 74, 10, R.i) + hat('M94 64v20M84 74h20', R.v2, 2.4) +
      kutu(48, 112, 28, 30, R.v2) + kutu(51, 115, 22, 24, R.v) + hat('M62 115v24M51 127h22', R.v2, 2.6) + kutu(130, 112, 26, 30, R.v2) + kutu(133, 115, 20, 24, R.v) + hat('M143 115v24M133 127h20', R.v2, 2.6) + yol('M86 190v-42q13-14 26 0v42z', R.v2) + daire(106, 170, 2.6, R.i) + kutu(80, 187, 38, 5, R.k, .5) + yol('M44 146h36l-4 9H48z', R.v2) + daire(52, 144, 5, R.v) + daire(62, 142, 5.5, R.v) + daire(72, 144, 5, R.v);
  } },
  fener: { ad: 'Gemici feneri', yer: 'kara', fikir: ['Elektrikler Kesilince', 'Küçük Bir Işık Yeter', 'Karanlıkta Yürüyen Fener', 'Gölgelerin Boyu', 'Fitili Kısık'], ciz: function (R) {
    return '<circle cx="100" cy="116" r="84" fill="' + R.v + '" opacity=".16"/><circle cx="100" cy="116" r="66" fill="' + R.v + '" opacity=".2"/>' + hat('M62 66C54 4 146 4 138 66', R.i, 5) + yol('M84 42h32l6 14H78z', R.v2) + yol('M66 56h68l8 16H58z', R.v2) + yol('M64 72h72l8 88H56z', R.i) + yol('M112 72h24l8 88h-26z', R.s) +
      yol('M100 92c18 22 20 34 16 46-4 10-28 10-32 0-4-12 6-18 16-46z', R.v) + yol('M100 116c8 12 9 18 7 24-3 6-12 6-14 0-2-7 4-12 7-24z', R.i) + hat('M80 72l-6 88M120 72l6 88', R.v2, 4) + yol('M50 160h100l6 16H44z', R.v2) + kutu(52, 176, 96, 14, R.v2, 'rx="4"') + kutu(52, 176, 96, 14, R.k, 'rx="4" opacity=".25"') + kutu(66, 64, 68, 3, R.i, .5);
  } },
  filiz: { ad: 'Saksıda filiz', yer: 'kara', fikir: ['Pencere Önü', 'Bekleyen Tohum', 'Yavaş Büyüyen Şeyler', 'İlk Yaprak', 'Sulamayı Unuttuğum Gün'], ciz: function (R) {
    return hat('M100 130C102 96 92 74 102 34', R.i, 6) + yol('M100 98C66 104 42 88 34 56c34-2 60 10 66 42z', R.v) + yol('M98 78c26 4 54-8 64-42-34-4-58 10-64 42z', R.v) + yol('M102 36c-14-8-16-22-8-34 14 8 18 20 8 34z', R.v) + yol('M100 98C86 80 62 66 34 56c34-2 60 10 66 42zM98 78c12-18 36-34 64-42-34-4-58 10-64 42z', R.i, .3) +
      yol('M58 138h84l-10 52H68z', R.v2) + yol('M110 138h32l-10 52h-26z', R.k, .18) + kutu(50, 122, 100, 18, R.v2, 'rx="4"') + kutu(50, 136, 100, 4, R.k, .2) + hat('M66 156l12 10 12-10 12 10 12-10 12 10 8-7', R.i, 3.5);
  } },
  ucak: { ad: 'Kâğıt uçak', yer: 'hava', fikir: ['Arka Sıradan Uçan', 'Katlanmış Cümleler', 'Sınıfın Gökyüzü', 'Teneffüse Beş Kala', 'Pencereden Çıkan Mektup'], ciz: function (R) {
    return hat('M8 186c30 6 52-10 44-26s-30-4-22 10 34 6 50-20', R.v, 4, 'stroke-dasharray="1 10"') + yol('M192 24L8 92l52 24z', R.i) + yol('M192 24L82 124l66 40z', R.i) + yol('M192 24L60 116l6 50z', R.s) + yol('M192 24L82 124l-16 42z', R.k, .28) + hat('M192 24L82 124M192 24L60 116', R.k, 1.5, .4) + hat('M116 116l28 17M122 107l28 17', R.v2, 2.6, .8);
  } },
  kapi: { ad: 'Aralık kapı', yer: 'kara', fikir: ['Aralık Kapı', 'Öteki Odadan Gelen', 'Kapının Ardında Yaz', 'Çalmadan Önce', 'Eşikte Bekleyen'], ciz: function (R) {
    return yol('M100 190l74 0 18 10H60z', R.v, .5) + kutu(48, 10, 104, 180, R.i) + kutu(58, 20, 84, 170, R.v) + daire(116, 70, 18, R.i) + yol('M58 150q40-24 84-6v46H58z', R.v2) + yol('M58 20l44 14v150l-44 6z', R.v2) + yol('M58 20l44 14v150l-44 6z', R.k, .3) + yol('M66 38l28 8v46l-28-3zM66 104l28 2v62l-28 4z', R.i, .28) + daire(96, 112, 4, R.v) + hat('M48 10h104v180', R.k, 2, .25) + kutu(40, 186, 120, 6, R.s);
  } }
};
// Tabanı (x, y) noktasına basan motif; ters: aynadaki hâli
function motif(s, R, x, y, olcek, ters) {
  return grup('translate(' + x + ' ' + y + ') scale(' + ((s.y ? -1 : 1) * (ters ? -1 : 1) * olcek).toFixed(3) + ' ' + olcek.toFixed(3) + ') translate(-100 -190)', MOTIF[s.m].ciz(R));
}

/* ---------- Kapağın havası (bütün açılıma yayılır) ---------- */
// a: rasgele sayı, bos(x, y): orada yazı var mı?
var HAVA = {
  yok: { ad: 'Açık', ciz: function () { return ''; } },
  yildiz: { ad: 'Yıldızlı', ciz: function (R, a, bos) { return kez(80, function (i) { var x = a(-450, 398), y = a(8, 430), b = a(1, 2.8); return bos(x, y) ? '' : i % 6 ? daire(x, y, b, R.i, .85) : yol('M' + x + ' ' + (y - 8) + 'q1.5 6.5 8 8-6.5 1.5-8 8-1.5-6.5-8-8 6.5-1.5 8-8z', R.v); }); } },
  yagmur: { ad: 'Yağmurlu', ciz: function (R, a) { return hat(kez(100, function () { return 'M' + a(-450, 410) + ' ' + a(0, 520) + 'l-7 ' + a(18, 34); }), R.i, 2, .42); } },
  kar: { ad: 'Karlı', ciz: function (R, a, bos) { return kez(110, function () { var x = a(-450, 398), y = a(6, 560), b = a(1.8, 5.5); return bos(x, y) ? '' : daire(x, y, b, R.i, a(.6, .95)); }); } },
  yaprak: { ad: 'Yapraklı', ciz: function (R, a, bos) { return kez(54, function (i) { var x = a(-440, 390), y = a(14, 500); return bos(x, y) ? '' : grup('translate(' + x + ' ' + y + ') rotate(' + a(0, 360) + ') scale(' + a(.7, 1.3) + ')', yol('M-12 0Q0-11 14 0 0 11-12 0z', i % 3 ? R.v : R.v2) + hat('M-16 0H9', R.i, 1.2, .7)); }); } },
  kuslar: { ad: 'Kuşlu', ciz: function (R, a, bos) { return kez(34, function () { var b = a(5, 12), x = a(-430, 370), y = a(20, 330); return bos(x, y) ? '' : hat('M' + x + ' ' + y + 'q' + b * .6 + ' ' + -b + ' ' + b * 1.2 + ' 0q' + b * .6 + ' ' + -b + ' ' + b * 1.2 + ' 0', yaziRengi(R, 'g'), 2.4, .8); }); } }
};

/* ---------- Düzenler ---------- */
// Bütün açılım boyunca uzanan sırt ya da dalga
function tepe(y, h, faz, renk, su) {
  if (su) return yol('M-470 ' + y + kez(34, function (i) { return 'q13 ' + (i % 2 ? 9 : -9) + ' 26 0'; }) + 'V620H-470z', renk);
  var d = 'M-470 620'; for (var x = -470; x <= 420; x += 18) d += 'L' + x + ' ' + (y + Math.sin(x / 92 + faz) * h + Math.sin(x / 41 + faz * 2) * h * .35).toFixed(1); return yol(d + 'V620z', renk);
}
function cam(x, y, h, renk) { return yol('M' + x + ' ' + (y - h) + 'l' + h * .24 + ' ' + h * .42 + 'h' + -h * .1 + 'l' + h * .18 + ' ' + h * .42 + 'h' + -h * .27 + 'v' + h * .16 + 'h' + -h * .1 + 'v' + -h * .16 + 'h' + -h * .27 + 'l' + h * .18 + ' ' + -h * .42 + 'h' + -h * .1 + 'z', renk); }
// Kâğıt kesiği: dalgalı kenarlı kapalı şekil
function kesik(cx, cy, r, faz) { var d = ''; for (var i = 0; i <= 72; i++) { var q = i / 72 * Math.PI * 2, u = r * (1 + .055 * Math.sin(q * 5 + faz) + .035 * Math.sin(q * 3 - faz * 1.7)); d += (i ? 'L' : 'M') + (cx + Math.cos(q) * u).toFixed(1) + ' ' + (cy + Math.sin(q) * u).toFixed(1); } return d + 'z'; }
function plaka(x, y, g, h, R) { var c = 16; function b(p) { return 'M' + (x + p + c) + ' ' + (y + p) + 'H' + (x + g - p - c) + 'a' + c + ' ' + c + ' 0 0 0 ' + c + ' ' + c + 'V' + (y + h - p - c) + 'a' + c + ' ' + c + ' 0 0 0 ' + -c + ' ' + c + 'H' + (x + p + c) + 'a' + c + ' ' + c + ' 0 0 0 ' + -c + ' ' + -c + 'V' + (y + p + c) + 'a' + c + ' ' + c + ' 0 0 0 ' + c + ' ' + -c + 'z'; } return yol(b(0), R.i) + hat(b(9), R.k, 1.8, .6); }
// baslik/yazar: yazı kutusu ve üstünde durduğu zemin; geri: arka kapak yazısının kutusu
var DUZEN = {
  ufuk: { ad: 'Ufuk', baslik: { x: 36, y: 40, g: 328, h: 160, enb: 66, zemin: 'g' }, yazar: { y: 566, zemin: 'y2' }, geri: { x: -416, y: 56, g: 328, h: 270, zemin: 'g' }, ciz: function (s, R, H) {
    var m = MOTIF[s.m].yer, su = m === 'su';
    return kutu(-460, 0, 880, 600, R.g) + H + daire(200, 335, 128, R.d) + tepe(392, 16, 1, R.g2) + tepe(446, 14, 2.6, R.y, su) + motif(s, R, 200, m === 'hava' ? 425 : 500, 1.22 * s.b) + tepe(su ? 484 : 498, 9, 4.2, R.y2, su) + (su ? hat('M40 520q14-8 28 0t28 0M280 534q14-8 28 0t28 0M-380 526q14-8 28 0t28 0', R.d, 3, .7) : [-420, -396, -300, -120, 26, 48, 356, 378].map(function (x, i) { return cam(x, 512, 40 + i % 3 * 16, R.y2); }).join(''));
  } },
  pencere: { ad: 'Pencere', baslik: { x: 34, y: 34, g: 332, h: 122, enb: 56, zemin: 'y' }, yazar: { y: 572, zemin: 'y' }, geri: { x: -416, y: 60, g: 328, h: 320, zemin: 'y' }, ciz: function (s, R, H) {
    var m = MOTIF[s.m].yer, su = m === 'su';
    var ic = kutu(80, 170, 240, 345, R.g2) + daire(252, 262, 34, R.d) + H + tepe(430, 14, .4, R.g) + tepe(468, 9, 2, R.y2, su) + motif(s, R, 200, m === 'hava' ? 462 : su ? 492 : 500, 1.02 * s.b) + (su ? tepe(486, 0, 0, R.y2, true) : '');
    var duvar = '<path fill-rule="evenodd" fill="' + R.y + '" d="M-460 0H420V600H-460zM90 510V286a110 110 0 0 1 220 0V510z"/>';
    var serit = kez(22, function (i) { var x = -452 + i * 40; return kutu(x, 0, 14, x > 76 && x < 316 ? 168 : 600, R.y2, .28); });
    var kepenk = function (x, yon) { return grup('translate(' + x + ' 0) scale(' + yon + ' 1)', yol('M0 262l46-18v286L0 510z', R.v2) + yol('M0 262l46-18v286L0 510z', R.k, .12) + hat(kez(9, function (i) { return 'M9 ' + (284 + i * 24) + 'l28 ' + (-6 + i * 1.5); }), R.k, 3, .32)); };
    return ic + duvar + serit + kepenk(310, 1) + kepenk(90, -1) + hat('M90 510V286a110 110 0 0 1 220 0V510', R.i, 12) + hat('M97 510V286a103 103 0 0 1 206 0V510', R.k, 1.6, .3) + kutu(56, 508, 288, 16, R.i, 'rx="3"') + kutu(66, 524, 268, 6, R.k, .28) + daire(-252, 500, 62, R.i) + daire(-252, 500, 55, R.g2) + motif(s, R, -252, 500 + 40, .42);
  } },
  yol: { ad: 'Uzak yol', baslik: { x: 34, y: 66, g: 332, h: 130, enb: 58, zemin: 'g' }, yazar: { y: 46, zemin: 'g' }, geri: { x: -416, y: 56, g: 328, h: 280, zemin: 'g' }, ciz: function (s, R, H) {
    var m = MOTIF[s.m].yer, su = m === 'su';
    var yer = tepe(372, 18, 3, R.g2) + (su ? tepe(402, 0, 0, R.y, true) : tepe(402, 5, 0, R.y));
    if (su) yer += kez(11, function (i) { return oval(200 + (i % 2 ? 1 : -1) * (6 + i * 1.5), 424 + i * 17, 26 + i * 9, 3 + i * .5, R.i, .9 - i * .04); }) + hat('M-420 450q14-8 28 0t28 0M-240 500q14-8 28 0t28 0M-330 550q14-8 28 0t28 0M22 470q12-7 24 0t24 0M322 452q12-7 24 0t24 0M10 540q12-7 24 0t24 0M340 548q12-7 24 0t24 0', R.d, 3, .8);
    else yer += hat(kez(9, function (i) { return 'M' + (-440 + i * 48) + ' 600Q' + (-330 + i * 40) + ' 500 ' + (-180 + i * 30) + ' 412'; }), R.y2, 2, .4) + yol('M192 402C206 416 262 424 262 446 262 476 92 486 92 536 92 562 104 584 116 610H330C300 580 262 560 262 534 262 500 330 484 330 446 330 418 226 416 208 402z', R.i) + hat('M202 408C230 424 296 424 296 446 296 480 172 492 176 536 178 562 200 584 222 604', R.s, 4, 'stroke-dasharray="10 12"') + [[-430, 470, 90], [-388, 520, 130], [-120, 480, 80], [-84, 540, 120], [34, 470, 84], [18, 560, 134], [60, 436, 46], [352, 452, 70], [384, 520, 120], [364, 600, 130]].map(function (n) { return cam(n[0], n[1], n[2], R.y2); }).join('');
    return kutu(-460, 0, 880, 600, R.g) + H + daire(200, 330, 96, R.d) + yer + motif(s, R, 200, m === 'hava' ? 376 : su ? 422 : 408, .92 * s.b) + (su ? oval(200, 424, 70, 5, R.y) : '');
  } },
  desen: { ad: 'Duvar deseni', baslik: { x: 74, y: 214, g: 252, h: 130, enb: 48, orta: true, zemin: 'i' }, yazar: { y: 378, zemin: 'i', g: 230 }, geri: { x: -396, y: 140, g: 288, h: 230, zemin: 'i', plaka: [-424, 106, 344, 390] }, ciz: function (s, R, H) {
    var d = '', n = 0; for (var sa = 0; sa < 7; sa++) for (var su = 0; su < 9; su++) { var x = -446 + su * 104 + (sa % 2 ? 52 : 0), y = 44 + sa * 86; d += grup('rotate(' + (n % 2 ? 9 : -9) + ' ' + x + ' ' + y + ')', motif(s, R, x, y + 30, .33 * s.b, n % 2)) + daire(x + 52, y, 3.5, R.v) + daire(x + 52, y - 12, 1.8, R.i, .7) + daire(x + 52, y + 12, 1.8, R.i, .7); n++; }
    return kutu(-460, 0, 880, 600, R.g) + H + d + yol('M58 184h284v232H58z', R.k, .3) + plaka(52, 176, 296, 230, R);
  } },
  daire: { ad: 'Dolunay', baslik: { x: 34, y: 408, g: 332, h: 122, enb: 60, sol: true, alt: true, zemin: 'g' }, yazar: { y: 564, zemin: 'g', sol: true }, geri: { x: -416, y: 60, g: 328, h: 320, zemin: 'g' }, ciz: function (s, R, H) {
    var halka = function (x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + R.i + '" stroke-width="1.5" opacity=".45"/>'; };
    return kutu(-460, 0, 880, 600, R.g) + H + halka(200, 212, 186) + halka(200, 212, 197) + daire(200, 212, 174, R.d) + daire(130, 120, 16, R.g2, .35) + daire(292, 286, 22, R.g2, .35) + daire(104, 252, 10, R.g2, .35) + daire(278, 118, 9, R.g2, .35) + motif(s, R, 200, 212 + 133 * s.b, 1.4 * s.b) + halka(-252, 620, 150) + halka(-252, 620, 162) + daire(-252, 620, 138, R.d);
  } },
  kesme: { ad: 'Kâğıt kesiği', baslik: { x: 34, y: 62, g: 332, h: 112, enb: 54, zemin: 'y2' }, yazar: { y: 44, zemin: 'y2' }, geri: { x: -416, y: 60, g: 328, h: 290, zemin: 'y2' }, ciz: function (s, R, H) {
    var kat = function (x, y, r) { return [[1, R.y], [.84, R.g], [.68, R.g2], [.53, R.d]].map(function (k, i) { var d = kesik(x, y, r * k[0], i * 1.3 + 1); return yol(d, R.k, .45) + grup('translate(' + x * .025 + ' ' + (y * .025 + 3) + ') scale(.975)', yol(d, k[1])); }).join(''); };
    return kutu(-460, 0, 880, 600, R.y2) + H + kat(200, 396, 198) + motif(s, R, 200, 396 + 88 * s.b, .92 * s.b) + kat(-448, 612, 170) + kat(-70, 640, 110);
  } },
  tek: { ad: 'Tek ayrıntı', baslik: { x: 34, y: 42, g: 332, h: 250, enb: 78, sol: true, zemin: 'g2' }, yazar: { y: 566, zemin: 'g2', sol: true }, geri: { x: -416, y: 60, g: 328, h: 300, zemin: 'g2' }, ciz: function (s, R, H) {
    var u = MOTIF[s.m].yer === 'hava', b = .9 * s.b, z = yaziRengi(R, 'g2');
    return kutu(-460, 0, 880, 600, R.g2) + H + yol('M-460 508H420V620H-460z', R.g) + hat('M-460 508H420', z, 2.5) + (u ? oval(286, 520, 54, 6, R.k, .3) : yol('M' + (286 - 60 * b) + ' 509h' + 120 * b + 'L' + (210 + 20 * b) + ' 548H' + (210 - 130 * b) + 'z', R.k, .2)) + motif(s, R, 286, u ? 478 : 509, b);
  } },
  ikiyuz: { ad: 'İki yüz', baslik: { x: 34, y: 240, g: 332, h: 88, enb: 46, orta: true, zemin: 'i' }, yazar: { y: 354, zemin: 'i' }, geri: { x: -396, y: 126, g: 288, h: 250, zemin: 'i', plaka: [-424, 92, 344, 416] }, ciz: function (s, R, H) {
    var T = Object.assign({}, R, { v: R.v2, v2: R.v }), b = .98 * Math.min(1.08, s.b);
    return kutu(-460, 0, 880, 300, R.g) + H + daire(200, 122, 96, R.d) + kutu(-460, 300, 880, 320, R.y2) + kez(26, function (i) { return daire(-440 + i * 33.5, 400 + (i * 73) % 180, 1.6 + i % 3 * .6, R.i, .8); }) + '<circle cx="200" cy="478" r="96" fill="none" stroke="' + R.d + '" stroke-width="3"/><circle cx="200" cy="478" r="86" fill="' + R.y + '"/>' +
      motif(s, R, 200, 120 + 96 * b, b) + grup('rotate(180 200 300)', motif(s, T, 200, 120 + 96 * b, b)) + kutu(-460, 228, 880, 144, R.i) + kutu(-460, 234, 880, 3, R.v) + kutu(-460, 363, 880, 3, R.v2);
  } }
};

/* ---------- Yazı: ölçme ve yerleştirme ---------- */
var STIL = { kitap: { ad: 'Kitap harfi', f: 'o', k: 700 }, ince: { ad: 'İnce kitap', f: 'o', k: 400 }, duz: { ad: 'Düz harf', f: 'y', k: 700 }, buyuk: { ad: 'BÜYÜK HARF', f: 'y', k: 800, buyuk: true } };
var AILE = { o: 'Literata, Georgia, serif', y: 'Lexend, system-ui, sans-serif' }, tuval = null;
function en(m, f, k, b) { if (!tuval) tuval = document.createElement('canvas').getContext('2d'); tuval.font = k + ' 100px ' + AILE[f]; return tuval.measureText(m).width * b / 100; }
function sar(metin, gen, olc) {
  var sonuc = [];
  metin.split('\n').forEach(function (p) {
    var satir = '';
    p.trim().split(/\s+/).forEach(function (w) {
      while (olc(w) > gen && w.length > 1) { var n = w.length - 1; while (n > 1 && olc(w.slice(0, n) + '-') > gen) n--; if (satir) { sonuc.push(satir); satir = ''; } sonuc.push(w.slice(0, n) + '-'); w = w.slice(n); }
      if (satir && olc(satir + ' ' + w) > gen) { sonuc.push(satir); satir = w; } else satir = satir ? satir + ' ' + w : w;
    });
    sonuc.push(satir);
  });
  return sonuc;
}
// Kutuya sığan en büyük yazı; satırlar mümkünse eşit uzunlukta bölünür
function sigdir(metin, K, f, k, aralik, enk) {
  for (var b = K.enb; ; b -= 1) {
    var olc = function (m) { return en(m, f, k, b); }, uzun = metin.split(/\s+/).some(function (w) { return olc(w) > K.g; }), l = sar(metin, K.g, olc);
    if ((!uzun && l.length * b * aralik <= K.h) || b <= enk) {
      if (!K.metin && l.length > 1 && !uzun) for (var g = K.g - 6; g > K.g * .4; g -= 6) { var t = metin.split(/\s+/).some(function (w) { return olc(w) > g; }) ? null : sar(metin, g, olc); if (!t || t.length > l.length) break; l = t; }
      return { b: b, l: l.slice(0, Math.max(1, Math.floor(K.h / (b * aralik) + .05))) };
    }
  }
}
function yazilar(s, R) {
  var D = DUZEN[s.d], S = STIL[s.s], B = D.baslik, Y = D.yazar, G = D.geri, on = [], sirt = [], geri = [];
  var ad = (s.ad.trim() || 'Öykünün Adı'), yazar = s.yazar.trim() || 'Takma ad'; if (S.buyuk) ad = ad.toLocaleUpperCase('tr');
  var ar = S.buyuk ? 1.16 : 1.1, o = sigdir(ad, B, S.f, S.k, ar, 18), boy = o.l.length * o.b * ar, y0 = B.y + (B.alt ? B.h - boy : B.orta ? (B.h - boy) / 2 : 0), r = yaziRengi(R, B.zemin);
  o.l.forEach(function (t, i) { on.push({ t: t, x: B.sol ? B.x : 200, y: y0 + o.b * (.86 + i * ar), b: o.b, f: S.f, k: S.k, r: r, h: B.sol ? 'start' : 'middle' }); });
  var yb = Math.min(20, 20 * (Y.g || 330) / en(yazar, 'y', 500, 20)); on.push({ t: yazar, x: Y.sol ? 34 : 200, y: Y.y, b: yb, f: 'y', k: 500, r: yaziRengi(R, Y.zemin), h: Y.sol ? 'start' : 'middle' });
  // Sırt: yazı yukarıdan aşağıya
  var ys = Math.min(14, 14 * 150 / en(yazar, 'y', 500, 14)), so = sigdir(ad, { g: 520 - 90 - en(yazar, 'y', 500, ys), h: 38, enb: 24, metin: true }, S.f, S.k, 1.05, 11);
  so.l.forEach(function (t, i) { sirt.push({ t: t, x: -26 - (i - (so.l.length - 1) / 2) * so.b * 1.05 - so.b * .33, y: 38, b: so.b, f: S.f, k: S.k, r: yaziRengi(R, 'y2'), h: 'start', d: 90 }); });
  sirt.push({ t: yazar, x: -26 - ys * .33, y: 508, b: ys, f: 'y', k: 500, r: yaziRengi(R, 'y2'), h: 'end', d: 90 });
  // Arka kapak
  var gr = yaziRengi(R, G.zemin), metin = s.arka.trim() || 'Arka kapak yazın burada durur. Öyküde kim var, neyi istiyor, önüne ne çıkıyor?', a = sigdir(metin, { g: G.g, h: G.h, enb: 23, metin: true }, 'o', 400, 1.42, 13);
  a.l.forEach(function (t, i) { geri.push({ t: t, x: G.x, y: G.y + a.b * (1 + i * 1.42), b: a.b, f: 'o', k: 400, r: gr, h: 'start' }); });
  if (s.duygu.length) { var dy = G.y + a.b * (1 + (a.l.length - 1) * 1.42) + 40, dm = 'Bu kitapta: ' + s.duygu.join(', '); geri.push({ t: dm, x: G.x, y: dy, b: Math.min(16, 16 * G.g / en(dm, 'y', 600, 16)), f: 'y', k: 600, r: gr, h: 'start' }); }
  return { on: on, sirt: sirt, geri: geri };
}

/* ---------- Kapağı kurma ---------- */
function sahneCiz(s, R) {
  var D = DUZEN[s.d], yazar = { x: 60, y: D.yazar.y - 18, g: 280, h: 24 };
  function bos(x, y) { return [D.baslik, yazar, D.geri].some(function (k) { return x > k.x - 18 && x < k.x + k.g + 18 && y > k.y - 14 && y < k.y + k.h + 14; }); }
  return D.ciz(s, R, HAVA[s.h].ciz(R, rasgele(11), bos));
}
function sirtCiz(s, R) { return kutu(-52, 0, 52, 600, R.y2) + kutu(-52, 16, 52, 3, R.v) + kutu(-52, 22, 52, 1.5, R.i, .7) + kutu(-52, 522, 52, 1.5, R.i, .7) + motif(s, R, -26, 572, .2) + kutu(-52, 582, 52, 3, R.v); }
function geriCiz(s, R) { var P = DUZEN[s.d].geri.plaka; return P ? plaka(P[0], P[1], P[2], P[3], R) : ''; }
var PARCA = { on: [0, 400], sirt: [-52, 52], geri: [-452, 400], tam: [-452, 852] };
function kapakYap(s, parca) {
  var R = RENK[s.r], Y = yazilar(s, R), P = PARCA[parca], c = parca === 'sirt' ? '' : sahneCiz(s, R);
  if (parca === 'geri' || parca === 'tam') c += geriCiz(s, R); if (parca === 'sirt' || parca === 'tam') c += sirtCiz(s, R);
  return { x: P[0], g: P[1], ciz: c, yazi: parca === 'tam' ? Y.geri.concat(Y.sirt, Y.on) : Y[parca] };
}
function svgYap(k, yazisiz) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + k.x + ' 0 ' + k.g + ' 600" aria-hidden="true">' + k.ciz + (yazisiz ? '' : k.yazi.map(function (y) {
    return '<text x="' + y.x.toFixed(1) + '" y="' + y.y.toFixed(1) + '" font-family="' + AILE[y.f] + '" font-weight="' + y.k + '" font-size="' + y.b.toFixed(1) + '" fill="' + y.r + '" text-anchor="' + y.h + '"' + (y.d ? ' transform="rotate(' + y.d + ' ' + y.x.toFixed(1) + ' ' + y.y.toFixed(1) + ')"' : '') + '>' + kacis(y.t) + '</text>';
  }).join('')) + '</svg>';
}

/* ---------- Sözler ---------- */
var AD1 = ['Deniz', 'Rüzgâr', 'Yağmur', 'Toprak', 'Evren', 'Güneş', 'Ada', 'Çınar', 'Bulut', 'Nehir', 'Poyraz', 'Işık'];
var AD2 = ['Mürekkep', 'Kâğıtçı', 'Pencere', 'Fenerli', 'Yolcu', 'Kurşunkalem', 'Defterdar', 'Gececi', 'Uzunyol', 'Sayfa', 'Kıvırcık', 'Martı'];
var CUMLE = ['Her şey o sabah, ', 'Kimsenin fark etmediği bir şey vardı: ', 'Tek istediği ', 'Ama hesaba katmadığı biri vardı: ', 'Eve dönerken cebinde ', 'Peki ya ', 'O günden sonra mahallede ', 'Bazı sorular ', 'Herkes onu sakin biri sanırdı, oysa ', 'Kapıyı açtığında karşısında ', 'Kimseye söyleyemediği tek şey ', 'Yolun yarısında anladı ki ', 'O gün sınıfta herkes sustu, çünkü ', 'Geri dönmek için artık çok geçti; '];
var BASLA = [{ d: 'ufuk', r: 'vapur', m: 'kule', h: 'yildiz' }, { d: 'pencere', r: 'kiremit', m: 'kedi', h: 'yok' }, { d: 'daire', r: 'leylak', m: 'ucurtma', h: 'kuslar' }, { d: 'yol', r: 'zeytin', m: 'bisiklet', h: 'yok' }];
function rast(d) { return d[Math.floor(Math.random() * d.length)]; }
function yeniTaslak() { return Object.assign({ s: 'kitap', b: 1, y: false, ad: '', yazar: '', arka: '', duygu: [] }, rast(BASLA)); }
// Kayıttan geleni denetler; eksik ya da tanınmayan bir şey varsa yerine varsayılanı koyar
function gecerli(t) {
  if (!t || typeof t !== 'object') return null; var v = yeniTaslak(), s = Object.assign({}, v, t);
  [['d', DUZEN], ['r', RENK], ['m', MOTIF], ['h', HAVA], ['s', STIL]].forEach(function (k) { if (!Object.prototype.hasOwnProperty.call(k[1], s[k[0]])) s[k[0]] = v[k[0]]; });
  ['ad', 'yazar', 'arka'].forEach(function (k) { s[k] = String(s[k] || ''); }); s.b = Math.min(1.2, Math.max(.75, +s.b || 1)); s.duygu = (Array.isArray(s.duygu) ? s.duygu : []).filter(function (d) { return DO.duygu(d); }).slice(0, 3); return s;
}

/* ---------- Atölye kartının kapağı: tezgâhta duran kitaplar ---------- */
function minik(s, x, donusum) { return '<g transform="' + donusum + '"><svg x="0" y="0" width="' + x + '" height="600" viewBox="' + (x === 52 ? -52 : 0) + ' 0 ' + x + ' 600">' + (x === 52 ? sirtCiz(s, RENK[s.r]) : sahneCiz(s, RENK[s.r])) + '</svg></g>'; }
var ORNEK = [{ d: 'ufuk', r: 'vapur', m: 'kule', h: 'yildiz', b: 1 }, { d: 'desen', r: 'kiremit', m: 'semsiye', h: 'yok', b: 1 }, { d: 'daire', r: 'zeytin', m: 'kedi', h: 'yok', b: 1 }];
var KAPAK = '<svg viewBox="0 0 320 180">' + kutu(0, 0, 320, 180, '#e9d9b8') + kez(8, function (i) { return kutu(i * 42, 0, 20, 140, '#e0cda6'); }) + kutu(0, 138, 320, 42, '#9a6238') + kutu(0, 138, 320, 4, '#b97c4c') + hat('M0 158h140M170 166h150M60 173h80', '#7f4d29', 1.5, .7) +
  yol('M116 152l78 0 34-8H146z', '#5c3519', .5) + minik(ORNEK[2], 400, 'translate(40 28) rotate(-7) scale(.178)') + minik(ORNEK[1], 400, 'translate(214 16) rotate(6) scale(.186)') +
  minik(ORNEK[0], 52, 'matrix(.36 .022 0 .232 106 11)') + minik(ORNEK[0], 400, 'matrix(.236 -.012 0 .234 124.5 12.2)') + kutu(125, 12, 2, 140, '#0b1822', .25) +
  grup('translate(18 104)', yol('M4 6h32l-3 42H7z', '#1f6b64') + yol('M24 6h12l-3 42h-9z', '#000', .15) + hat('M12 6L6-24', '#d9604c', 5) + hat('M20 6V-34', '#f2a541', 5) + hat('M28 6l7-28', '#3f6fa0', 5) + yol('M17-34h6l-3-9zM3-24l5-1-4-8zM32-23l6 1 0-9z', '#f8edd6') + kutu(3, 3, 34, 5, '#2b8a80')) +
  grup('translate(286 156)', daire(-12, 0, 6, '#f2a541') + daire(4, 3, 6, '#d9604c') + daire(20, -1, 6, '#2f7372')) + grup('translate(196 164) rotate(-8)', yol('M0 0h54v6H0z', '#f2c14e') + yol('M54 0l12 3-12 3z', '#f8edd6') + yol('M62 2l4 1-4 1z', '#1a1817') + kutu(-8, 0, 8, 6, '#d9604c')) + '</svg>';

DO.atolye.ekle({
  id: 'kitap-kapagi', ad: 'Kitap Kapağı Tasarla', oda: 'uret', ikon: 'book-image', sure: '5 dk', sira: 5, kapak: KAPAK,
  ozet: 'Kendi öykünün ön kapağını, sırtını ve arka kapağını tasarla.',
  kur: function (kok, a) {
    var el = a.el, ozet = el('p', { class: 'gizli-metin', id: 'kk-ozet' }), kayit = a.yukle({}) || {}, raf = (Array.isArray(kayit.raf) ? kayit.raf : []).map(gecerli).filter(Boolean), s = gecerli(kayit.t) || yeniTaslak(), eski = [], fikirNo = 0, cumleNo = Math.floor(Math.random() * CUMLE.length), aci = 28, secili = 'duzen', atilan = '';
    function sakla() { a.kaydet({ t: s, raf: raf }); }

    /* Tezgâh ve üç boyutlu kitap */
    var kitap = el('div', { class: 'kk-kitap', tabindex: '0', role: 'slider', 'aria-label': 'Kitabı çevir', 'aria-describedby': 'kk-ozet', 'aria-valuemin': '0', 'aria-valuemax': '359' });
    kitap.innerHTML = '<div class="kk-golge"></div><div class="kk-yuz kk-on"></div><div class="kk-yuz kk-sirt"></div><div class="kk-yuz kk-geri"></div><div class="kk-yuz kk-yaprak"></div><div class="kk-yuz kk-tepe"></div>';
    var sahne = el('div', { class: 'kk-sahne' }); sahne.innerHTML = '<svg class="kk-oda" viewBox="0 0 440 500" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + kutu(-300, -200, 1040, 700, '#d9c49a') + kez(26, function (i) { return kutu(-300 + i * 42, -200, 20, 600, '#d0b98b'); }) +
      kutu(-300, 60, 1040, 9, '#8a5a34') + kutu(-300, 69, 1040, 5, '#5c3519', .25) + [[-150, 20, 78, '#7d1f35'], [-128, 15, 92, '#2b5674'], [-111, 24, 70, '#5d6d3c'], [16, 18, 84, '#5d6d3c'], [36, 24, 70, '#b1452e'], [62, 14, 90, '#483b69'], [78, 20, 76, '#2b7680'], [330, 22, 88, '#7d1f35'], [354, 16, 72, '#d9a441'], [372, 25, 82, '#1b3a55'], [540, 20, 80, '#b1452e'], [562, 24, 70, '#2b7680']].map(function (k) { return kutu(k[0], 60 - k[2], k[1], k[2], k[3], .8) + kutu(k[0], 74 - k[2], k[1], 3, '#f8edd6', .5); }).join('') +
      kutu(-300, 396, 1040, 120, '#9a6238') + kutu(-300, 396, 1040, 6, '#b97c4c') + hat('M-200 430H90M150 446h260M-40 470h200M280 482h260M430 422h200', '#7f4d29', 2, .6) + grup('translate(26 352)', yol('M0 6h46l-4 62H4z', '#1f6b64') + yol('M30 6h16l-4 62H30z', '#000', .15) + hat('M12 6L4-40', '#d9604c', 7) + hat('M23 6V-54', '#e09a35', 7) + hat('M34 6l10-42', '#3f6fa0', 7) + kutu(-2, 2, 50, 7, '#2b8a80')) + '</svg>';
    sahne.append(kitap);
    var yuzler = { on: kitap.querySelector('.kk-on'), sirt: kitap.querySelector('.kk-sirt'), geri: kitap.querySelector('.kk-geri') };
    var BAK = { on: ['Ön', 28], sirt: ['Sırt', 72], geri: ['Arka', 152] }, bakD = {};
    function cevir(d, yavas) {
      aci = d; var m = ((d % 360) + 360) % 360, yer = m < 60 || m > 300 ? 'on' : m < 100 ? 'sirt' : m < 260 ? 'geri' : 'yaprak';
      kitap.classList.toggle('kk-yavas', !!yavas && !a.sakin); kitap.style.setProperty('--aci', d + 'deg'); kitap.setAttribute('aria-valuenow', String(Math.round(m))); kitap.setAttribute('aria-valuetext', { on: 'Ön kapak görünüyor', sirt: 'Sırt görünüyor', geri: 'Arka kapak görünüyor', yaprak: 'Sayfa kenarları görünüyor' }[yer]);
      Object.keys(bakD).forEach(function (k) { bakD[k].setAttribute('aria-pressed', String(k === yer)); });
    }
    function bak(k) { var h = BAK[k][1], f = ((h - aci) % 360 + 540) % 360 - 180; cevir(aci + f, true); }
    var tut = null;
    a.dinle(sahne, 'pointerdown', function (e) { if (e.button) return; tut = { x: e.clientX, a: aci }; try { sahne.setPointerCapture(e.pointerId); } catch (h) { /* yok say */ } });
    a.dinle(sahne, 'pointermove', function (e) { if (tut) cevir(tut.a + (e.clientX - tut.x) * .7); });
    ['pointerup', 'pointercancel'].forEach(function (t) { a.dinle(sahne, t, function () { tut = null; }); });
    a.dinle(kitap, 'keydown', function (e) { var d = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15 }[e.key]; if (d) { e.preventDefault(); cevir(aci + d, true); } else if (e.key === 'Home') { e.preventDefault(); bak('on'); } else if (e.key === 'End') { e.preventDefault(); bak('geri'); } });
    var bakis = el('div', { class: 'kk-bakis', role: 'group', 'aria-label': 'Kitabın hangi yüzü görünsün?' }, Object.keys(BAK).map(function (k) { return bakD[k] = el('button', { type: 'button', onclick: function () { bak(k); } }, BAK[k][0]); }));

    function ciz() { Object.keys(yuzler).forEach(function (k) { yuzler[k].innerHTML = svgYap(kapakYap(s, k)); }); ozet.textContent = 'Kapak: ' + (s.ad.trim() ? '“' + s.ad.trim() + '”' : 'adı henüz yazılmadı') + (s.yazar.trim() ? ', yazan ' + s.yazar.trim() : '') + '. ' + DUZEN[s.d].ad + ' düzeni, ' + RENK[s.r].ad + ' renkleri, ' + MOTIF[s.m].ad + ' motifi, hava ' + HAVA[s.h].ad.toLocaleLowerCase('tr') + '. Ok tuşlarıyla çevrilir.'; }
    function adimSakla() { eski.push(JSON.stringify(s)); if (eski.length > 30) eski.shift(); geriD.disabled = false; }
    function degistir(o) { adimSakla(); Object.assign(s, o); tazele(); }
    function tazele() { geriD.disabled = !eski.length; ciz(); sakla(); minikler(); }

    /* Seçenekler */
    function secenekler(baslik, ad, alan, liste, sinif, resim, alt) {
      return el('fieldset', { class: 'kk-kume ' + sinif }, [el('legend', {}, baslik)].concat(Object.keys(liste).map(function (k) {
        var r = resim ? el('span', { class: 'kk-resim', 'data-k': k, 'aria-hidden': 'true' }) : null;
        return el('label', {}, [el('input', { type: 'radio', name: 'kk-' + ad, value: k, checked: s[alan] === k, onchange: function () { var o = {}; o[alan] = k; degistir(o); } }), r, el('span', { class: 'kk-ad kk-ad-' + (ad === 'stil' ? k : 'n') }, [el('span', {}, liste[k].ad), alt ? el('small', {}, liste[k][alt]) : null])]);
      })));
    }
    // Küçük resimler o anki kapağa göre yeniden çizilir (yalnızca açık sayfada)
    function minikler() {
      panel.querySelectorAll('.kk-resim').forEach(function (r) {
        var k = r.dataset.k, R = RENK[s.r];
        if (secili === 'duzen') r.innerHTML = svgYap(kapakYap(Object.assign({}, s, { d: k }), 'on'));
        else if (secili === 'renk') { var Q = RENK[k]; r.innerHTML = '<svg viewBox="0 8 120 35" preserveAspectRatio="xMidYMid slice">' + kutu(0, 0, 120, 64, Q.g) + daire(90, 28, 15, Q.d) + yol('M0 33q30-12 60-2t60-4v26H0z', Q.y) + yol('M0 40q40-8 70-1t50-3v14H0z', Q.y2) + daire(14, 20, 7, Q.v) + daire(31, 20, 7, Q.v2) + daire(48, 20, 7, Q.i) + '</svg>'; }
        else r.innerHTML = '<svg viewBox="-14 -8 228 216">' + kutu(-14, -8, 228, 216, R.g) + (s.y ? grup('translate(200 0) scale(-1 1)', MOTIF[k].ciz(R)) : MOTIF[k].ciz(R)) + '</svg>';
      });
    }
    function alanKur(baslik, giris, ek, not) { return el('div', { class: 'kk-alan' + (ek ? ' kk-ikili' : '') }, [el('label', { for: giris.id }, baslik), giris, ek, not ? el('p', { class: 'kucuk soluk', id: giris.id + '-not' }, not) : null]); }
    function yaz(alan, giris) { var yaziyor = false; giris.value = s[alan]; giris.addEventListener('blur', function () { yaziyor = false; }); giris.addEventListener('input', function () { if (!yaziyor) { yaziyor = true; adimSakla(); } s[alan] = giris.value; ciz(); sakla(); if (BAK[alan === 'arka' ? 'geri' : 'on']) onuGoster(alan === 'arka' ? 'geri' : 'on'); }); return giris; }
    function onuGoster(k) { if (Math.abs((((BAK[k][1] - aci) % 360) + 540) % 360 - 180) > 50) bak(k); }
    var SAYFA = {
      duzen: { ad: 'Düzen', ikon: a.ikon('layout-template'), kur: function () { return [secenekler('Kapak nasıl dursun?', 'duzen', 'd', DUZEN, 'kk-kapaklar', true), secenekler('Kapağın havası', 'hava', 'h', HAVA, 'kk-haplar')]; } },
      renk: { ad: 'Renk', ikon: a.ikon('palette'), kur: function () { return [el('p', { class: 'kucuk soluk' }, 'Aynı öykü başka renklerle başka bir ses verir. Birkaçını dene, hangisi senin öykünün sesine yakın?'), secenekler('Renk takımı', 'renk', 'r', RENK, 'kk-renkler', true, 'soz')]; } },
      motif: { ad: 'Motif', ikon: a.ikon('shapes'), kur: function () {
        var oynuyor = false, boy = el('input', { type: 'range', id: 'kk-boy', min: '75', max: '120', step: '5', value: String(Math.round(s.b * 100)), oninput: function () { if (!oynuyor) { oynuyor = true; adimSakla(); } s.b = boy.value / 100; ciz(); }, onchange: function () { oynuyor = false; sakla(); minikler(); } });
        var yon = el('button', { type: 'button', class: 'dugme ikincil', 'aria-pressed': String(s.y), onclick: function () { degistir({ y: !s.y }); yon.setAttribute('aria-pressed', String(s.y)); } }, [a.ikon('flip-horizontal'), 'Öbür yana baksın']);
        return [secenekler('Kapakta ne olsun?', 'motif', 'm', MOTIF, 'kk-motifler', true), el('div', { class: 'kk-boy' }, [el('label', { for: 'kk-boy' }, 'Büyüklüğü'), boy]), el('div', { class: 'at-dugmeler' }, yon)];
      } },
      yazi: { ad: 'Yazı', ikon: a.ikon('type'), kur: function () {
        var ad = yaz('ad', el('input', { class: 'alan', id: 'kk-baslik', type: 'text', maxlength: '60', autocomplete: 'off', 'aria-describedby': 'kk-baslik-not', placeholder: 'Öykünün adı' })), kim = yaz('yazar', el('input', { class: 'alan', id: 'kk-yazar', type: 'text', maxlength: '32', autocomplete: 'off', 'aria-describedby': 'kk-yazar-not', placeholder: 'Örneğin Bulut Mürekkep' }));
        var d = [alanKur('Başlık', ad, el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { var l = MOTIF[s.m].fikir; ad.value = l[fikirNo++ % l.length]; degistir({ ad: ad.value }); a.bildir('Başlık fikri: ' + ad.value); } }, [a.ikon('lightbulb'), 'Fikir ver']), 'Fikirler seçtiğin motiften gelir. Beğendiğini kendi öyküne göre değiştir.'),
          alanKur('Yazar', kim, el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { kim.value = rast(AD1) + ' ' + rast(AD2); degistir({ yazar: kim.value }); a.bildir('Takma ad: ' + kim.value); } }, [a.ikon('dices'), 'Takma ad']), 'Kapağa gerçek adını yazman gerekmez. Pek çok yazar takma ad kullanır.'), secenekler('Harflerin biçimi', 'stil', 's', STIL, 'kk-haplar')];
        a.sonra(function () { a.guvenli(ad); a.guvenli(kim); }, 0); return d;
      } },
      arka: { ad: 'Arka', ikon: a.ikon('book-open-text'), kur: function () {
        var say = el('span', { class: 'kucuk soluk' }), alan = yaz('arka', el('textarea', { class: 'alan', id: 'kk-arka', maxlength: '320', rows: '6', 'aria-describedby': 'kk-arka-not', placeholder: 'Öyküde kim var? Neyi istiyor? Önüne ne çıkıyor?' }));
        function sayac() { say.textContent = (320 - alan.value.length) + ' harflik yer var'; } alan.addEventListener('input', sayac); sayac();
        var d = [alanKur('Arka kapak yazısı', alan, null, 'Arka kapak öykünün sonunu söylemez, okurun aklına bir soru bırakır. İki üç cümle yeter.'), el('div', { class: 'at-dugmeler' }, [el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { var v = alan.value.replace(/\s+$/, ''), c = CUMLE[cumleNo++ % CUMLE.length]; if (v.length + c.length > 318) { a.bildir('Yer kalmadı. Önce biraz kısaltabilirsin.'); return; } alan.value = (v ? v + ' ' : '') + c; degistir({ arka: alan.value }); sayac(); alan.focus(); alan.setSelectionRange(alan.value.length, alan.value.length); } }, [a.ikon('pencil'), 'Cümle başı öner']), say]),
          el('fieldset', { class: 'kk-kume kk-duygular' }, [el('legend', {}, 'Bu öyküde hangi duygular dolaşıyor? (en çok üç)')].concat(DO.duygular.map(function (x) {
            var k = el('input', { type: 'checkbox', value: x.ad, checked: s.duygu.indexOf(x.ad) >= 0, onchange: function () { if (k.checked && s.duygu.length >= 3) { k.checked = false; a.bildir('Arka kapağa üç duygu sığıyor. Birini kaldırıp bunu ekleyebilirsin.'); return; } degistir({ duygu: k.checked ? s.duygu.concat(x.ad) : s.duygu.filter(function (y) { return y !== x.ad; }) }); } });
            return el('label', { 'data-kume': x.kume }, [k, el('span', { class: 'nokta', 'aria-hidden': 'true' }), x.ad]);
          })))];
        a.sonra(function () { a.guvenli(alan); }, 0); return d;
      } }
    };
    var ADLAR = Object.keys(SAYFA), sekme = {}, panel = el('div', { class: 'kk-panel', role: 'tabpanel', id: 'kk-panel', tabindex: '-1' });
    var sekmeler = el('div', { class: 'kk-sekmeler', role: 'tablist', 'aria-label': 'Kapağın bölümleri' }, ADLAR.map(function (k, i) {
      return sekme[k] = el('button', { type: 'button', role: 'tab', id: 'kk-t-' + k, 'aria-controls': 'kk-panel', onclick: function () { sayfa(k); }, onkeydown: function (e) { var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ADLAR.length - 1 }[e.key]; if (n == null) return; e.preventDefault(); n = ADLAR[(n + ADLAR.length) % ADLAR.length]; sayfa(n); sekme[n].focus(); } }, [SAYFA[k].ikon, SAYFA[k].ad]);
    }));
    function sayfa(k, sessiz) { secili = k; ADLAR.forEach(function (x) { sekme[x].setAttribute('aria-selected', String(x === k)); sekme[x].tabIndex = x === k ? 0 : -1; }); panel.setAttribute('aria-labelledby', 'kk-t-' + k); panel.replaceChildren.apply(panel, SAYFA[k].kur()); minikler(); ileriCiz(); if (!sessiz) onuGoster(k === 'arka' ? 'geri' : 'on'); }

    /* Raf */
    var rafYer = el('div', { class: 'kk-tahta', role: 'group', 'aria-label': 'Rafındaki kitaplar' }), kaldir = el('button', { type: 'button', class: 'dugme sade', onclick: function () { raf = raf.filter(function (r) { return r.no !== s.no; }); delete s.no; atilan = JSON.stringify(s); sakla(); rafCiz(); yeniD.focus(); a.bildir('Kapak raftan kalktı. Tezgâhta duruyor; istersen yeniden koyabilirsin.'); } }, [a.ikon('trash-2'), 'Tezgâhtaki kitabı raftan kaldır']);
    function rafCiz() {
      rafYer.replaceChildren.apply(rafYer, raf.length ? raf.map(function (r, i) {
        var R = RENK[r.r], boy = 150 + r.ad.length * 7 % 34, S = STIL[r.s], ad = S.buyuk ? r.ad.toLocaleUpperCase('tr') : r.ad, z = sigdir(ad, { g: boy - 58, h: 38, enb: 17, metin: true }, S.f, S.k, 1.08, 10);
        var b = el('button', { type: 'button', class: 'kk-cilt', 'aria-label': r.ad + ', tezgâha al', 'aria-pressed': String(r.no === s.no), onclick: function () { al(i); } });
        b.innerHTML = '<svg width="46" height="' + boy + '" viewBox="0 0 46 ' + boy + '" aria-hidden="true">' + kutu(0, 0, 46, boy, R.y2) + kutu(0, 7, 46, 3, R.v) + kutu(0, boy - 9, 46, 3, R.v) + grup('translate(-1 0)', motif(r, R, 24, boy - 14, .16)) + z.l.map(function (t, n) { var x = 23 - (n - (z.l.length - 1) / 2) * z.b * 1.08 - z.b * .33; return '<text transform="translate(' + x.toFixed(1) + ' 16) rotate(90)" font-family="' + AILE[S.f] + '" font-weight="' + S.k + '" font-size="' + z.b + '" fill="' + yaziRengi(R, 'y2') + '">' + kacis(t) + '</text>'; }).join('') + '</svg>'; return b;
      }) : [el('p', { class: 'kk-bos' }, 'Rafın şimdilik boş. Bitirdiğin kitaplar sırtlarıyla burada dizilir.')]);
      kaldir.hidden = !raf.some(function (r) { return r.no === s.no; });
    }
    function koy() { var k = JSON.parse(JSON.stringify(s)), i = raf.findIndex(function (r) { return s.no && r.no === s.no; }); if (i >= 0) raf[i] = k; else { k.no = s.no = Date.now() + Math.floor(Math.random() * 99); raf.push(k); } }
    // Rafta olmayan, adı konmuş bir taslak kaybolmasın diye önce rafa konur (bilerek kaldırılan geri dönmez)
    function yerAc() { if (s.ad.trim() && JSON.stringify(s) !== atilan && !raf.some(function (r) { var k = JSON.stringify(r); return k === JSON.stringify(s); })) { koy(); return true; } return false; }
    function baslat(t, m) { s = t; eski = []; geriD.disabled = true; var b = kok.querySelector('.at-bitis'); if (b) b.remove(); sakla(); ciz(); sayfa(secili, true); rafCiz(); bak('on'); a.bildir(m); }
    function al(i) { var no = raf[i].no, kondu = yerAc(), r = raf.find(function (x) { return x.no === no; }); if (!r) return; baslat(JSON.parse(JSON.stringify(r)), '“' + r.ad + '” tezgâhta.' + (kondu ? ' Önceki kapağın da rafta.' : '')); }

    /* Resim: çizim svg’den, yazılar sayfanın kendi harfleriyle */
    function resim(parca, ad) {
      var k = kapakYap(s, parca), o = parca === 'tam' ? 2.5 : 3, c = el('canvas', { width: Math.round(k.g * o), height: 600 * o }), g = c.getContext('2d'), r = new Image();
      r.onload = function () { g.drawImage(r, 0, 0, c.width, c.height); k.yazi.forEach(function (y) { g.save(); g.setTransform(o, 0, 0, o, -k.x * o, 0); g.translate(y.x, y.y); if (y.d) g.rotate(y.d * Math.PI / 180); g.font = y.k + ' ' + y.b + 'px ' + AILE[y.f]; g.fillStyle = y.r; g.textAlign = { start: 'left', middle: 'center', end: 'right' }[y.h]; g.fillText(y.t, 0, 0); g.restore(); }); a.png(c, ad); };
      r.onerror = function () { a.bildir('Resim hazırlanamadı.'); };
      r.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgYap(k, true).replace('<svg ', '<svg width="' + c.width + '" height="' + c.height + '" '));
    }

    /* Alt düğmeler */
    var geriD = el('button', { type: 'button', class: 'dugme sade', disabled: true, onclick: function () { if (!eski.length) return; var no = s.no; s = JSON.parse(eski.pop()); if (no) s.no = no; sayfa(secili, true); tazele(); if (geriD.disabled) sekme[secili].focus({ preventScroll: true }); a.bildir(eski.length ? 'Son değişiklik geri alındı.' : 'Geri alınacak başka değişiklik kalmadı.'); } }, [a.ikon('undo-2'), 'Geri al']);
    var karD = el('button', { type: 'button', class: 'dugme sade', onclick: function () { var k = function (o, x) { return rast(Object.keys(o).filter(function (y) { return y !== x; })); }; degistir({ d: k(DUZEN, s.d), r: k(RENK, s.r), m: k(MOTIF, s.m), h: k(HAVA), s: k(STIL) }); sayfa(secili, true); bak('on'); a.bildir('Karıştırıldı: ' + DUZEN[s.d].ad + ', ' + RENK[s.r].ad + ', ' + MOTIF[s.m].ad + '. Beğenmediysen “Geri al”.'); } }, [a.ikon('shuffle'), 'Karıştır']);
    // Sekmeleri sırayla gezdiren düğme; son sekmede yerini “Kitabı rafa koy”a bırakır
    var ileriD = el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { var n = ADLAR[ADLAR.indexOf(secili) + 1]; if (!n) return; sayfa(n); sekme[n].focus({ preventScroll: true }); sekmeler.scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' }); } });
    function ileriCiz() { var n = ADLAR[ADLAR.indexOf(secili) + 1]; ileriD.hidden = !n; if (n) ileriD.replaceChildren(a.ikon('arrow-right'), 'Sıradaki: ' + SAYFA[n].ad); }
    var bitD = el('button', { type: 'button', class: 'dugme', onclick: function () {
      if (!s.ad.trim()) { sayfa('yazi'); kok.querySelector('#kk-baslik').focus(); a.bildir('Önce öyküne bir ad ver. Sonra değiştirebilirsin.'); return; }
      koy(); a.kaydet({ t: null, raf: raf }); rafCiz(); bak('on');
      var dy = s.duygu.slice(), secim = '“' + RENK[s.r].ad + '” renkleri, “' + DUZEN[s.d].ad + '” düzeni ve ' + MOTIF[s.m].ad.toLocaleLowerCase('tr') + ' motifi';
      a.bitir({ baslik: '“' + s.ad.trim() + '” artık rafta', metin: secim + ' bu kapağın sesini oluşturdu. Kapak, öykü başlamadan önce okura bir şey fısıldar. Kitabını birine göster ve sor: “Bu kapağa bakınca içeride nasıl bir öykü bekliyorsun?” Yanıtı seninkinden farklı olabilir.' + (dy.length ? ' Bakalım o da ' + dy.join(', ').toLocaleLowerCase('tr') + ' diyecek mi?' : ' Arka sekmesinden öykünün duygularını seçersen arka kapakta onlar da görünür.'),
        duygular: dy, not: 'Kitap kapağım: “' + s.ad.trim() + '” (' + secim + ').' + (dy.length ? ' İçinde dolaşan duygular: ' + dy.join(', ') + '.' : '') + (s.arka.trim() ? ' Arka kapağında şunlar yazıyor: ' + s.arka.trim() : '') });
    } }, [a.ikon('book-check'), 'Kitabı rafa koy']);
    var yeniD = el('button', { type: 'button', class: 'dugme sade', onclick: function () { var k = yerAc(); baslat(yeniTaslak(), k ? 'Yeni bir kapak. Öncekini rafa koyduk.' : 'Yeni bir kapak seni bekliyor.'); } }, [a.ikon('file-plus-2'), 'Yeni kapak']);

    kok.append(el('p', { class: 'giris' }, 'Yazdığın ya da aklından geçen bir öykü için kitap yap. Düzen, renk, motif, yazı ve arka kapak sekmelerini sırayla gez; kitabı sürükleyerek ya da ok tuşlarıyla çevirip her yüzüne bak.'), ozet,
      el('div', { class: 'kk-masa' }, [el('div', { class: 'kk-sol' }, [sahne, bakis]), el('div', { class: 'kk-sag' }, [sekmeler, panel, el('div', { class: 'at-dugmeler kk-is' }, [ileriD, bitD, karD, geriD])])]),
      el('div', { class: 'kk-raf' }, [el('h3', {}, 'Rafın'), rafYer, el('div', { class: 'at-dugmeler' }, [el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { resim('on', 'on-kapak'); } }, [a.ikon('image-down'), 'Ön kapağı indir']), el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { resim('tam', 'tam-kapak'); } }, [a.ikon('image-down'), 'Tam kapağı indir']), yeniD, kaldir])]));
    ciz(); sayfa('duzen', true); rafCiz(); cevir(28);
    // Kitap harfleri yüklenince ölçüler yeniden alınır
    if (document.fonts && document.fonts.load) Promise.all(['700 20px Literata', '400 20px Literata', '500 20px Lexend', '800 20px Lexend'].map(function (f) { return document.fonts.load(f, 'ağışİ'); })).then(function () { if (kok.isConnected) { ciz(); minikler(); rafCiz(); } }).catch(function () { /* yedek harfler kalır */ });
  }
});
