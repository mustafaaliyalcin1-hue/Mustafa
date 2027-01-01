// YANLIŞ ANLAŞILAN MESAJ — solda mesajı okuyan, ortada telefon, sağda okuyanın kafasında canlanan gönderen.
// Kafadaki gönderen kurşun kalemle çizilir; soru sorulunca sis dağılır ve gönderenin gerçek odası renkli görünür.

/* ---------- Çizim yardımcıları ---------- */
var MUREKKEP = '#27323b', KALEM = '#4a6488', KREM = '#fbf5e6';
var TEN = { a: '#f6d5b8', b: '#e4b48d', c: '#c08a5f' };
var SAC = { k: '#2e2728', h: '#6b432b', s: '#c18a45', g: '#9da3a6' };

function yol(d, dolgu, cizgi, kalin) {
  return '<path d="' + d + '" fill="' + (dolgu || 'none') + '"' + (cizgi ? ' stroke="' + cizgi + '" stroke-width="' + (kalin || 3) + '" stroke-linecap="round" stroke-linejoin="round"' : '') + '/>';
}
function kutu(x, y, g, y2, dolgu, kose, cizgi) {
  return '<rect x="' + x + '" y="' + y + '" width="' + g + '" height="' + y2 + '" rx="' + (kose || 0) + '" fill="' + dolgu + '"' + (cizgi ? ' stroke="' + cizgi + '" stroke-width="3"' : '') + '/>';
}
function oval(x, y, rx, ry, dolgu, cizgi) {
  return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + dolgu + '"' + (cizgi ? ' stroke="' + cizgi + '" stroke-width="3"' : '') + '/>';
}
function grup(donusum, ic) { return '<g transform="' + donusum + '">' + ic + '</g>'; }
function tekrar(n, f) { var s = ''; for (var i = 0; i < n; i++) s += f(i); return s; }

/* ---------- Yüz: [iç kaş, dış kaş, göz türü, ağız türü] ---------- */
var YUZ = {
  kizgin: [155, 146, 'dar', 'asik'],
  kirgin: [144, 151, 'asagi', 'asik'],
  duz: [149, 149, 'nokta', 'duz'],
  uzak: [147, 147, 'yana', 'yarim'],
  tebessum: [146, 148, 'nokta', 'tebessum'],
  gulen: [143, 146, 'yay', 'acik'],
  kaygi: [142, 151, 'iri', 'dalga'],
  saskin: [139, 141, 'iri', 'o'],
  yorgun: [149, 152, 'dar', 'duz']
};
var AGIZ = {
  asik: 'M138 196q12-9 24 0', duz: 'M139 192h22', yarim: 'M140 193q10 2 20-4',
  tebessum: 'M135 188q15 13 30 0', dalga: 'M136 194q5-6 10 0t10 0 8-2'
};
function yuzCiz(ad, renk, cizim) {
  var y = YUZ[ad], s = '';
  s += yol('M121 ' + y[1] + 'Q130 ' + (Math.min(y[0], y[1]) - 2) + ' 140 ' + y[0] + 'M179 ' + y[1] + 'Q170 ' + (Math.min(y[0], y[1]) - 2) + ' 160 ' + y[0], '', renk, 3.6);
  [132, 168].forEach(function (x) {
    if (y[2] === 'nokta') s += oval(x, 166, 4.4, 5.4, renk);
    if (y[2] === 'yana') s += oval(x, 166, 8, 7, '#fff') + yol('M' + (x - 8) + ' 163q8-7 16 0', '', renk, 2.6) + oval(x + 4.5, 166, 3.8, 5, renk);
    if (y[2] === 'iri') s += oval(x, 166, 8, 8.5, '#fff') + oval(x, 166, 3.8, 4.4, renk) + yol('M' + (x - 8) + ' 163q8-10 16 0', '', renk, 2.6);
    if (y[2] === 'dar') s += oval(x, 168, 4.4, 3.4, renk) + yol('M' + (x - 8) + ' 165h16', '', renk, 3);
    if (y[2] === 'asagi') s += yol('M' + (x - 8) + ' 165q8 4 16 0', '', renk, 3) + oval(x, 170, 3.8, 3, renk);
    if (y[2] === 'yay') s += yol('M' + (x - 8) + ' 169q8-10 16 0', '', renk, 3.4);
  });
  if (y[3] === 'acik') s += yol('M133 186q17 4 34 0q-2 19-17 19t-17-19z', cizim ? '#c9d3e0' : '#8c3a37', renk, 2.6) + (cizim ? '' : yol('M142 201q8-5 16 0', '', '#e59a92', 4));
  else if (y[3] === 'o') s += oval(150, 194, 5.5, 7, cizim ? '#c9d3e0' : '#8c3a37', renk);
  else s += yol(AGIZ[y[3]], '', renk, 3.4);
  return s;
}

/* ---------- Kişi: ten, saç, biçim, üst renk, ek ---------- */
// cizim=true iken yalnızca kurşun kalem çizgisi kalır: kafadaki hâl.
function kisi(k, yuz, cizim, on) {
  var c = cizim ? KALEM : MUREKKEP, ten = cizim ? '#fffdf6' : TEN[k.ten], sac = cizim ? '#c9d3e0' : SAC[k.sac], ust = cizim ? '#eef1f3' : k.ust, s = '';
  var egik = { kizgin: 0, kirgin: 5, uzak: -5, gulen: 4, yorgun: 6, kaygi: -3 }[yuz] || 0;
  var arka = {
    uzun: yol('M98 170Q92 104 150 102Q208 104 202 170L210 256Q180 270 150 262Q120 270 90 256z', sac, c),
    kuyruk: yol('M178 122Q232 108 232 164Q232 206 212 226Q216 184 188 160z', sac, c) + yol('M186 126l10 18', '', cizim ? c : '#c4523b', 6),
    kut: yol('M97 160Q92 102 150 102Q208 102 203 160L206 206Q196 216 180 212H120Q104 216 94 206z', sac, c),
    kivircik: '<g>' + [[104, 148], [101, 176], [112, 124], [132, 108], [158, 104], [182, 114], [196, 138], [200, 166], [196, 190], [104, 198]].map(function (n) { return oval(n[0], n[1], 19, 19, sac, c); }).join('') + '</g>'
  }[k.bicim] || '';
  var govde = yol('M52 340Q50 272 100 256L136 244h28L200 256Q250 272 248 340z', ust, c) +
    (k.desen === 'cizgi' && !cizim ? yol('M62 292H238M56 316H244', '', 'rgba(255,255,255,.55)', 7) : '') +
    (k.desen === 'kapsonlu' ? yol('M112 252Q150 296 188 252L176 240H124z', cizim ? '#dfe5ec' : 'rgba(0,0,0,.16)', c) + yol('M138 278v24M162 278v24', '', cizim ? c : KREM, 3) : '') +
    (k.desen === 'yaka' ? yol('M128 246l22 26 22-26 10 10-22 30-10-12-10 12-22-30z', cizim ? '#fff' : KREM, c) : '');
  var boyun = yol('M133 200h34v44q-17 16-34 0z', ten, c) + (cizim ? '' : yol('M135 212q15 12 30 0v10q-15 10-30 0z', 'rgba(60,20,10,.16)'));
  var kafa = oval(105, 170, 9, 11, ten, c) + oval(195, 170, 9, 11, ten, c) + yol('M106 160Q104 112 150 112Q196 112 194 160Q196 216 150 218Q104 216 106 160z', ten, c);
  var onSac = {
    uzun: 'M102 166Q100 104 150 104Q200 104 198 166Q190 134 164 126Q136 144 110 142Q104 150 102 166z',
    kuyruk: 'M102 162Q100 102 150 102Q200 102 198 162Q190 134 150 128Q112 134 102 162z',
    kut: 'M100 164Q98 102 150 102Q202 102 200 164L192 142H108z',
    kivircik: 'M104 156Q100 128 118 122Q126 104 146 112Q164 100 178 116Q198 122 196 156Q188 136 172 140Q160 130 148 138Q132 130 124 142Q110 140 104 156z',
    kisa: 'M100 160Q92 100 146 98Q206 92 200 160Q196 140 184 132Q160 138 132 126Q112 134 108 142Q104 150 100 160z',
    diken: 'M100 158L98 122L114 124L116 102L134 112L146 92L160 110L178 98L182 118L200 120L200 158Q194 138 178 134Q148 142 120 134Q106 140 100 158z',
    seyrek: 'M102 160Q98 128 116 116Q112 140 106 162zM198 160Q202 128 184 116Q188 140 194 162zM118 114Q150 98 182 114Q150 106 118 114z'
  }[k.bicim];
  s += oval(127, 184, 8, 5, cizim ? 'none' : 'rgba(206,84,66,.22)') + oval(173, 184, 8, 5, cizim ? 'none' : 'rgba(206,84,66,.22)') + yol('M150 170q5 8-2 10', '', cizim ? c : 'rgba(80,35,20,.55)', 2.6) + yuzCiz(yuz, c, cizim);
  if (k.ek === 'biyik') s += yol('M130 188Q140 178 150 184Q160 178 170 188Q160 191 150 188Q140 191 130 188z', sac, c, 2);
  s += yol(onSac, sac, c);
  if (k.ek === 'gozluk') s += yol('M118 158h26v18q-13 8-26 0zM156 158h26v18q-13 8-26 0zM144 163h12M118 162l-12-2M182 162l12-2', 'rgba(255,255,255,.2)', cizim ? c : '#a33f38', 3);
  if (k.ek === 'cihaz') s += yol('M196 158q10 0 9 12t-8 10', '', cizim ? c : '#2e8b86', 5);
  return arka + govde + boyun + grup('rotate(' + egik + ' 150 215)', kafa + s) + (on || '');
}

/* ---------- Eldeki / öndeki eşyalar (300 x 320 tuval) ---------- */
function el_(x, y, k) { return oval(x, y, 13, 12, TEN[k.ten], MUREKKEP); }
var ESYA = {
  telefon: function (k) {
    return yol('M246 340Q250 306 214 292', '', MUREKKEP, 36) + yol('M246 340Q250 306 214 292', '', k.ust, 30) +
      grup('rotate(-8 196 268)', kutu(178, 232, 38, 66, '#1f2a33', 7, MUREKKEP) + oval(188, 243, 4, 4, '#6f8794') + kutu(182, 236, 30, 58, 'rgba(255,255,255,.06)', 5)) +
      el_(212, 290, k) + yol('M200 282h12M199 291h12M201 300h11', '', MUREKKEP, 2.4);
  },
  tutamak: function (k) {
    return yol('M226 286Q250 222 236 132', '', MUREKKEP, 36) + yol('M208 306L226 284Q250 222 236 132', '', k.ust, 30) + el_(236, 116, k) + yol('M236 40v44', '', '#e8c258', 8) + yol('M220 112q-2-28 16-28t16 28z', '', '#e8c258', 7) + yol('M227 112h18', '', MUREKKEP, 2.4);
  },
  tava: function (k) {
    return kutu(-10, 292, 320, 40, '#8b5a3c') + kutu(-10, 288, 320, 8, '#b67d52') + yol('M208 282L262 264', '', MUREKKEP, 11) + yol('M96 276h116q-4 22-22 22h-72q-18 0-22-22z', '#38464f', MUREKKEP) + yol('M122 274q26-14 62 0z', '#e4ab55', MUREKKEP) + el_(250, 268, k) + yol('M130 252q-6-9 0-16t0-16M170 252q-6-9 0-16t0-14', '', 'rgba(255,255,255,.75)', 4);
  },
  tencere: function (k) {
    return kutu(-10, 296, 320, 40, '#8b5a3c') + yol('M88 262h124v34q0 12-12 12H100q-12 0-12-12z', '#c4523b', MUREKKEP) + oval(150, 262, 63, 10, '#eab765', MUREKKEP) + yol('M88 272q-16 0-14 12M212 272q16 0 14 12', '', MUREKKEP, 5) + yol('M176 258L226 214', '', '#a06b41', 8) + el_(228, 212, k);
  },
  kagit: function (k) {
    return grup('rotate(-6 150 280)', kutu(108, 240, 84, 90, '#fffdf4', 3, MUREKKEP) + yol('M120 258h40M120 272h60M120 286h52M120 300h60', '', '#8d9aa0', 4) + yol('M168 256h14', '', '#c4523b', 6)) + el_(106, 296, k) + el_(196, 288, k);
  },
  kardes: function () {
    return grup('translate(122 158) scale(.62)', kisi({ ten: 'b', sac: 'k', bicim: 'diken', ust: '#e5a03a', desen: 'cizgi' }, 'gulen'));
  },
  kitaplar: function (k) {
    return kutu(-10, 304, 320, 30, '#a06b41') + kutu(60, 284, 110, 20, '#3d7f79', 3, MUREKKEP) + kutu(70, 266, 96, 18, '#e5a03a', 3, MUREKKEP) + kutu(64, 250, 100, 16, '#7a5a8b', 3, MUREKKEP) + yol('M190 304l8-34h52l8 34z', '#fffdf4', MUREKKEP) + yol('M206 282h32M204 292h38', '', '#8d9aa0', 3) + el_(184, 296, k);
  },
  sandalye: function (k) {
    return yol('M84 246h132M84 246v84M216 246v84M84 284h132', '', MUREKKEP, 15) + yol('M84 246h132M84 246v84M216 246v84M84 284h132', '', '#c98a4b', 9) + el_(100, 246, k) + el_(200, 246, k);
  },
  teker: function (k) {
    return oval(150, 322, 74, 74, 'none') + '<circle cx="150" cy="330" r="72" fill="none" stroke="' + MUREKKEP + '" stroke-width="13"/><circle cx="150" cy="330" r="60" fill="none" stroke="#c3ccd0" stroke-width="4"/>' + tekrar(7, function (i) { var u = Math.PI * (1 + i / 6); return yol('M150 330L' + (150 + 60 * Math.cos(u)).toFixed(0) + ' ' + (330 + 60 * Math.sin(u)).toFixed(0), '', '#8b989e', 2); }) + el_(98, 280, k) + el_(202, 280, k) + yol('M94 274l8 4M206 286l-8-5', '', '#3a4046', 4);
  }
};

/* ---------- Mekânlar ---------- */
function pencere(x, y, g, y2, cam) { return kutu(x, y, g, y2, cam, 2, MUREKKEP) + yol('M' + (x + g / 2) + ' ' + y + 'v' + y2 + 'M' + x + ' ' + (y + y2 / 2) + 'h' + g, '', KREM, 5) + kutu(x - 7, y + y2, g + 14, 9, KREM, 2, MUREKKEP); }
function kitapSirasi(x, y, n) { var r = ['#c4523b', '#3d7f79', '#e5a03a', '#7a5a8b', '#5b7fae', '#7f964f']; return tekrar(n, function (i) { var h = 30 + (i * 7) % 14; return kutu(x + i * 13, y - h, 11, h, r[(i * 5 + n) % 6], 1); }); }
var MEKAN = {
  oda: function () { return kutu(-150, -200, 600, 700, '#8fa6bd') + pencere(28, 26, 70, 76, '#24406a') + oval(78, 46, 8, 8, '#f8e7a8') + kutu(196, 74, 96, 8, '#7d5233', 2) + kitapSirasi(204, 74, 6) + yol('M-20 230h340', '', 'rgba(255,255,255,.28)', 5); },
  yatak: function () { return kutu(-150, -200, 600, 700, '#d8a98c') + kutu(196, 22, 74, 90, '#fffaf0', 3, MUREKKEP) + '<circle cx="233" cy="56" r="17" fill="#e5a03a"/>' + yol('M200 106l22-30 14 16 10-10 20 24z', '#3d7f79') + yol('M-30 330V176q0-18 18-18H96q18 0 18 18v154z', '#8b5a3c', MUREKKEP) + yol('M-30 220Q40 196 114 220V340H-30z', '#5b7fae', MUREKKEP) + yol('M30 60h40l12 34H18z', '#f6dd96', MUREKKEP) + yol('M50 0v60', '', MUREKKEP, 3); },
  salon: function () { return kutu(-150, -200, 600, 700, '#e6c79c') + kutu(30, 30, 62, 48, '#fffaf0', 2, '#7d5233') + yol('M36 72l16-20 12 12 8-8 14 16z', '#7f964f') + yol('M252 60l-22 36h56l-20-36z', '#f6dd96', MUREKKEP) + yol('M258 96v150', '', '#7d5233', 6) + yol('M-30 340V220q0-26 26-26H304q26 0 26 26V340z', '#5e8d86', MUREKKEP) + yol('M150 196v140', '', 'rgba(0,0,0,.16)', 4); },
  mutfak: function () { return kutu(-150, -200, 600, 700, '#f1dfb9') + kutu(-150, 130, 600, 90, '#c4dad4') + tekrar(9, function (i) { return yol('M' + (i * 40 - 10) + ' 130v90', '', KREM, 3); }) + yol('M-20 175h340', '', KREM, 3) + kutu(14, 14, 76, 82, '#6c9a90', 4, MUREKKEP) + yol('M52 14v82M44 52v10M60 52v10', '', MUREKKEP, 3) + kutu(212, 64, 82, 8, '#7d5233', 2) + kutu(222, 38, 20, 26, '#c4523b', 4, MUREKKEP) + kutu(250, 44, 18, 20, '#e5a03a', 4, MUREKKEP); },
  sokak: function () { return kutu(-150, -200, 600, 700, '#e9b48a') + kutu(-150, -200, 600, 230, '#d99a83') + oval(238, 66, 24, 24, '#fbe3a4') + yol('M-20 240V96h54v-34h52v60h40v118zM190 240V110h46V88h70v152z', '#8b6b7d') + [[4, 116], [44, 82], [44, 112], [64, 82], [206, 128], [250, 106], [274, 106], [250, 134]].map(function (n) { return kutu(n[0], n[1], 10, 14, '#fbe3a4', 1); }).join('') + kutu(-150, 236, 600, 300, '#6b6474'); },
  bahce: function () { return kutu(-150, -200, 600, 700, '#bfe0e2') + yol('M-30 196Q80 150 170 190T340 176V360H-30z', '#93b878') + yol('M44 214V120', '', '#7a5236', 12) + oval(44, 88, 44, 40, '#5f8d57', MUREKKEP) + tekrar(7, function (i) { return yol('M' + (120 + i * 32) + ' 226v-40', '', KREM, 9); }) + yol('M100 200h230', '', KREM, 6); },
  otobus: function () { return kutu(-150, -200, 600, 700, '#d9dfd6') + kutu(-20, 56, 150, 124, '#8fc0cc', 12, MUREKKEP) + kutu(146, 56, 180, 124, '#8fc0cc', 12, MUREKKEP) + yol('M-10 178v-40h34v-22h40v62zM160 178v-52h30v52z', '#6f9ca8') + yol('M-20 40h340', '', '#e8c258', 8) + yol('M60 40v26M60 66q-14 0-14 20h28q0-20-14-20', '', '#e8c258', 6) + kutu(-30, 214, 110, 130, '#3f6d9a', 14, MUREKKEP); },
  sahne: function () { return kutu(-150, -200, 600, 700, '#6b2f3a') + tekrar(8, function (i) { return yol('M' + (i * 44 - 14) + ' -10q10 120-4 250h24q8-130-2-250z', '#813c47'); }) + kutu(-150, 236, 600, 300, '#9a6a43') + yol('M-20 262h340M-20 290h340', '', '#80552f', 3) + yol('M120 -20h60l110 280H10z', 'rgba(255,238,190,.2)'); },
  pencere: function () { return kutu(-150, -200, 600, 700, '#c9b49b') + kutu(40, 14, 220, 190, '#33507c', 3, MUREKKEP) + yol('M42 202v-54h36v-22h44v40h36v-60h46v36h54v60z', '#1f3557') + [[54, 160], [90, 140], [104, 140], [172, 120], [186, 138], [222, 158]].map(function (n) { return kutu(n[0], n[1], 7, 10, '#f8e3a0', 1); }).join('') + yol('M150 14v190', '', KREM, 7) + yol('M20 0h44q2 120-22 230H8zM280 0h-44q-2 120 22 230h34z', '#b5614c', MUREKKEP); },
  bekleme: function () { return kutu(-150, -200, 600, 700, '#cfe3e0') + '<circle cx="240" cy="54" r="26" fill="#fffdf4" stroke="' + MUREKKEP + '" stroke-width="3"/>' + yol('M240 54V38M240 54l11 7', '', MUREKKEP, 3) + kutu(26, 26, 66, 84, '#fffdf4', 3, MUREKKEP) + yol('M46 46q12-8 26 0q8 14-4 34q-4 6-6-8h-6q-2 14-6 8q-12-20-4-34z', '#fff', '#5b9a94') + tekrar(3, function (i) { return kutu(-12 + i * 112, 208, 96, 70, '#5b9a94', 10, MUREKKEP); }); },
  kitaplik: function () { return kutu(-150, -200, 600, 700, '#7d5233') + tekrar(3, function (r) { return kutu(-14, 16 + r * 78, 330, 62, '#54341f') + kitapSirasi(-8 + r * 4, 78 + r * 78, 24 - r); }); }
};
function sahneCiz(mekan, k, yuz, esya) { return MEKAN[mekan]() + kisi(k, yuz, false, ESYA[esya] ? ESYA[esya](k) : ''); }

/* Düşünce sisi: kâğıt rengi bulut, içinde kurşun kalem portre */
function sisCiz(k, yuz) {
  var tara = tekrar(11, function (i) { return yol('M' + (18 + i * 27) + ' ' + (62 - (i % 3) * 8) + 'l-22 30', '', 'rgba(74,100,136,.22)', 2.4); });
  var isaret = {
    kizgin: 'M60 118l-16-8M56 136H38M240 118l16-8M244 136h18', kirgin: 'M52 108q8 14 0 20q-8-6 0-20M250 128q8 14 0 20q-8-6 0-20',
    uzak: 'M44 124q-2-16 12-16t10 14q-2 6-10 10v8M56 150v1M244 100q0-12 11-12t9 11q-2 5-9 8v7M255 124v1',
    duz: 'M46 128h18M238 128h18', gulen: 'M58 100l-14-14M50 122H32M242 100l14-14M250 122h18', tebessum: 'M54 104l-12-10M50 124H34M246 104l12-10M250 124h16',
    kaygi: 'M40 116q6-8 12 0t12 0M236 116q6-8 12 0t12 0', saskin: 'M54 92v22M54 126v1M246 92v22M246 126v1', yorgun: 'M46 128h18M238 128h18'
  }[yuz];
  return kutu(-150, -200, 600, 740, KREM) + [[10, 0, 70], [100, -14, 74], [210, -10, 80], [300, 20, 60], [318, 120, 52], [-14, 110, 54], [316, 230, 56], [-14, 230, 56]].map(function (n) { return oval(n[0], n[1], n[2], n[2] * .8, '#f1ead6'); }).join('') + tara + yol(isaret, '', KALEM, 4) + kisi(k, yuz, true);
}
function portre(k, yuz, cizim) { return '<svg viewBox="84 88 132 132" aria-hidden="true">' + kisi(k, yuz, cizim) + '</svg>'; }

/* ---------- İçerik ---------- */
// y: yazılışlar [metin, tür, ağırlık]; z: iki geliş zamanı [ad, saat]; b: iki önceki satır; o: [soğuk, belirsiz, sıcak] okunuşu = [söz, gönderenin hayal edilen yüzü, duygular]
var YAZI_NOT = { nokta: 'Sondaki nokta sözü kapatmış gibi duruyor.', kucuk: 'Küçük harfle ve noktasız yazılınca aceleye gelmiş gibi duruyor.', unlem: 'Ünlem söze biraz canlılık katıyor.', buyuk: 'Büyük harfler ses yükselmiş gibi duruyor.', uzun: 'Uzayan harfler gülen bir sesi andırıyor.', ek: 'Eklenen sözler niyeti biraz daha açıyor.' };
var ZAMAN_NOT = ['Ara kısa olunca konuşma sürüyormuş gibi geliyor.', 'Uzun sessizlik, boşluğu tahminle doldurmaya çağırıyor.'];
var HAL = [['Keyfi yerinde', 'tebessum', 1, 'Keyfi yerindeyken kısa bir söz kolayca hoş gelebiliyor.'], ['Dalgın', 'uzak', 0, 'Dalgınken insan aklına ilk gelen anlamda kalabiliyor.'], ['Canı sıkkın', 'kirgin', -1, 'Canı sıkkınken kısa bir söz daha sert gelebiliyor.']];
var SORU_NOT = {
  soru: 'Soru açık kaldı. Karşındaki, senin tahminini düzeltmek yerine kendi yanıtını verebildi.',
  ben: 'Önce kendi aklından geçeni söyledin. Böyle bir cümlede karşındaki suçlanmış hissetmeden yanıt verebilir.',
  varsay: 'Bu da yazılabilir. Yalnız cümle, kafandaki okunuşu baştan kesin sayıyor; karşındaki önce kendini savunmak isteyebilir. Aynı merakı soruya çevirmeyi de deneyebilirsin.',
  bekle: 'Yazıyı bırakıp sesini duymak da bir yol. Ses tonu ve yüz, yazıda eksik kalan yeri doldurabilir.',
  kendi: 'Kendi cümlenle sordun, kapı açık kaldı. Karşındaki kendi yanıtını verebildi.',
  kendiDuz: 'Kendi cümleni yazdın. İçinde soru yok; karşındaki neyi merak ettiğini tahmin etmek zorunda kalabilir. Sonuna kısa bir soru eklemeyi deneyebilirsin.'
};
var ADIM = ['Okunuşu değiştir', 'Soru sor', 'Gerçeği gör'];
var MESAJ = [
  { id: 'tamam', okur: { ad: 'Ela', in: 'Ela’nın', mekan: 'oda', k: { ten: 'a', sac: 'h', bicim: 'uzun', ust: '#c4523b', desen: 'cizgi' } }, gon: { ad: 'Mert', in: 'Mert’in', e: 'Mert’e', k: { ten: 'b', sac: 'k', bicim: 'kisa', ust: '#e5a03a', desen: 'kapsonlu' } },
    bas: [0, 1, 2], y: [['Tamam.', 'nokta', -1], ['tamam', 'kucuk', 0], ['Tamam!', 'unlem', 1]], z: [['Hemen', '16.06'], ['3 saat sonra', '19.10']], saat: '16.05',
    b: [{ ad: 'Maç saati', s: 'Yarınki maça on dakika geç kalabilirim.', o: [['Bıktı benden. Geç kalmama kızdı.', 'kizgin', ['Kaygı', 'Suçluluk']], ['Sorun etmedi galiba. Ama tam anlayamadım.', 'uzak', ['Kararsızlık', 'Tedirginlik']], ['Rahat ol, bekleriz demek istiyor.', 'tebessum', ['Rahatlama', 'Minnettarlık']]] },
      { ad: 'Ortak ödev', s: 'Ödevde senin yazdığın bölümü biraz kısalttım.', o: [['Yazdıklarını kısalttım diye kırıldı.', 'kirgin', ['Suçluluk', 'Pişmanlık']], ['Okudu ama beğendi mi, beğenmedi mi?', 'duz', ['Merak', 'Kararsızlık']], ['İyi olmuş diyor. Birlikte bitiriyoruz.', 'gulen', ['Rahatlama', 'Sevinç']]] }],
    s: [['soru', '“Tamam” derken için rahat mı, yoksa takılan bir şey var mı?'], ['varsay', 'Niye trip atıyorsun?', 'Öyle deyince ne yazacağımı bilemedim.'], ['ben', 'Kısa yazınca merak ettim. Seni zorlayacak bir şey yaptım mı?']],
    g: [['otobus', 'duz', 'tutamak', 'Mert kalabalık bir otobüste ayakta. Bir eli tutamakta, öteki elinin başparmağıyla ancak tek sözcük yazabildi.', 'Otobüsteydim, tek elle yazdım. Benim için sorun yok.'],
      ['yatak', 'kirgin', 'telefon', 'Mert’in canı gerçekten biraz sıkılmış. Bunu yazıyla nasıl anlatacağını bilemedi, tek sözcükle bıraktı.', 'Aslında biraz canım sıkıldı. Yarın yan yana konuşalım mı?']] },
  { id: 'sen-bilirsin', okur: { ad: 'Baran', in: 'Baran’ın', mekan: 'bahce', k: { ten: 'c', sac: 'k', bicim: 'diken', ust: '#3d7f79', desen: 'cizgi' } }, gon: { ad: 'Zeynep', in: 'Zeynep’in', e: 'Zeynep’e', k: { ten: 'a', sac: 'k', bicim: 'kuyruk', ust: '#7a5a8b', desen: 'yaka' } },
    bas: [1, 0, 1], y: [['Sen bilirsin.', 'nokta', -1], ['sen bilirsin', 'kucuk', 0], ['Sen bilirsin, bana uyar!', 'ek', 1]], z: [['Hemen', '12.31'], ['2 saat sonra', '14.42']], saat: '12.30',
    b: [{ ad: 'Cumartesi planı', s: 'Cumartesi parka mı gidelim, kütüphaneye mi?', o: [['İkisini de istemiyor. Sorularımdan bıktı.', 'kizgin', ['Hayal kırıklığı', 'Üzüntü']], ['Gerçekten bana mı bırakıyor, yoksa bir şey mi bekliyor?', 'uzak', ['Kararsızlık', 'Merak']], ['İkisi de ona uyuyor, seçimi bana bırakıyor.', 'tebessum', ['Rahatlama', 'Sevinç']]] },
      { ad: 'Koro', s: 'Bu hafta koroya gelmeyeceğim.', o: [['Gelmeyeceğim diye bozuldu, sesi buz gibi.', 'kirgin', ['Suçluluk', 'Tedirginlik']], ['Karışmak istemiyor ama içinden ne geçiyor?', 'uzak', ['Merak', 'Kararsızlık']], ['Kararıma saygı duyuyor.', 'tebessum', ['Rahatlama', 'Minnettarlık']]] }],
    s: [['ben', 'Kısa yazınca emin olamadım. Senin içinden geçeni de duymak isterim.'], ['soru', 'Bana mı bırakıyorsun, yoksa bir fikrin var mı?'], ['varsay', 'Bozulduysan bozuldum de.', 'Bir dakika, öyle bir şey demedim ki.']],
    g: [['mutfak', 'tebessum', 'tava', 'Zeynep kardeşine omlet yapıyor. Mesajı bir gözü tavadayken yazdı, sözün nasıl duyulacağını düşünmedi.', 'Omlet yakmamaya çalışıyordum, kısa kesmişim. Gerçekten sana bırakıyorum.'],
      ['salon', 'kaygi', 'telefon', 'Zeynep’in içinden geçen başka bir şey var. Israr ediyormuş gibi görünmekten çekindi, yazıp sildi.', 'İçimden geçeni yazmaya çekindim. Akşam anlatayım mı?']] },
  { id: 'konusmamiz-lazim', okur: { ad: 'Arda', in: 'Arda’nın', mekan: 'sokak', k: { ten: 'a', sac: 's', bicim: 'kisa', ust: '#5b7fae', desen: 'kapsonlu' } }, gon: { ad: 'Defne', in: 'Defne’nin', e: 'Defne’ye', k: { ten: 'b', sac: 'h', bicim: 'kut', ust: '#c4523b', desen: 'yaka' } },
    bas: [0, 0, 1], y: [['Konuşmamız lazım.', 'nokta', -1], ['konuşmamız lazım', 'kucuk', 0], ['Konuşmamız lazıııım!', 'uzun', 1]], z: [['Az sonra', '17.22'], ['Gece', '22.40']], saat: '17.15',
    b: [{ ad: 'Kulüp', s: 'Bugün kulüpte seni göremedim.', o: [['Bir şey yaptım. Bana çok kızdı.', 'kizgin', ['Kaygı', 'Suçluluk']], ['İyi bir şey mi, kötü bir şey mi? Konu ne?', 'duz', ['Tedirginlik', 'Merak']], ['Anlatacak bir haberi var, sabredemiyor.', 'gulen', ['Merak', 'Heyecan']]] },
      { ad: 'Ödünç defter', s: 'Defterini yarın getiririm, söz.', o: [['Defteri geciktirdim, hesap soracak.', 'kizgin', ['Suçluluk', 'Kaygı']], ['Defterle mi ilgili, başka bir şeyle mi?', 'uzak', ['Merak', 'Tedirginlik']], ['Defteri dert etmemiş. Aklında başka, güzel bir konu var.', 'tebessum', ['Rahatlama', 'Merak']]] }],
    s: [['soru', 'Olur, konuşalım. Konuyu şimdiden söyler misin?'], ['ben', 'Bunu okuyunca biraz telaşlandım. Kötü bir şey mi oldu?'], ['varsay', 'Yine ne yaptım acaba?', 'Sen bir şey yapmadın ki.']],
    g: [['sahne', 'gulen', 'kagit', 'Defne okul oyununda rol almış. Elinde metin, sahnede dönüp duruyor. Haberi yüz yüze vermek istedi.', 'Kötü bir şey değil, oyunda rol aldım! Yüzünü görerek anlatacaktım.'],
      ['yatak', 'kirgin', 'telefon', 'Defne başka bir arkadaşıyla tartışmış, üzgün. Akıl danışacak birini düşününce aklına Arda gelmiş.', 'Sana kızgın değilim. Bir konuda üzgünüm, akıl danışacaktım.']] },
  { id: 'cok-komik', okur: { ad: 'Nehir', in: 'Nehir’in', mekan: 'salon', k: { ten: 'b', sac: 'k', bicim: 'kivircik', ust: '#7f964f', desen: 'yaka' } }, gon: { ad: 'Kerem', in: 'Kerem’in', e: 'Kerem’e', k: { ten: 'a', sac: 'h', bicim: 'diken', ust: '#5b7fae', desen: 'cizgi', ek: 'cihaz' } },
    bas: [0, 1, 1], y: [['Çok komik.', 'nokta', -1], ['çok komik', 'kucuk', 0], ['Çok komiiik!', 'uzun', 1]], z: [['Hemen', '20.11'], ['Ertesi sabah', '08.05']], saat: '20.10',
    b: [{ ad: 'Kedi', s: 'Kedi yine çorap çekmecesinde uyumuş, görmen lazımdı.', o: [['Dalga geçiyor. Anlattığımı saçma buldu.', 'kizgin', ['Utanç', 'Hayal kırıklığı']], ['Güldü mü, geçiştirdi mi?', 'duz', ['Kararsızlık', 'Merak']], ['Kahkahasını duyar gibiyim.', 'gulen', ['Sevinç']]] },
      { ad: 'Merdiven', s: 'Bugün ayağın takılınca gülmüştüm, kusura bakma.', o: [['İğneliyor. Gülmem onu kırmış.', 'kirgin', ['Suçluluk', 'Pişmanlık']], ['O da mı güldü, yoksa sitem mi etti?', 'uzak', ['Tedirginlik', 'Kararsızlık']], ['Kendi de gülüyor, olayı büyütmemiş.', 'gulen', ['Rahatlama', 'Sevinç']]] }],
    s: [['varsay', 'Dalga geçme benimle.', 'Dalga geçtiğimi nereden çıkardın?'], ['soru', 'Gerçekten güldün mü, yoksa hoşuna gitmedi mi?'], ['bekle', '(Bir şey yazma. Yan yana gelince sor.)']],
    g: [['salon', 'gulen', 'kardes', 'Kerem mesajı kardeşine de okumuş, ikisi birden gülüyor. Yazmaya gelince iki sözcük çıkmış.', 'Ciddi söylüyorum, kardeşimle yüksek sesle güldük.'],
      ['yatak', 'yorgun', 'telefon', 'Kerem uzun bir gün geçirmiş, gülecek hâli yok. Yine de mesajı yanıtsız bırakmak istememiş.', 'Çok yorgundum, şaka kaldıracak hâlim yoktu. Seninle ilgili değil.']] },
  { id: 'neredesin', okur: { ad: 'Ada', in: 'Ada’nın', mekan: 'sokak', k: { ten: 'b', sac: 'h', bicim: 'kuyruk', ust: '#e5a03a', desen: 'kapsonlu' } }, gon: { ad: 'Babası', kisa: 'Baba', in: 'Babasının', e: 'Babasına', k: { ten: 'b', sac: 'g', bicim: 'seyrek', ust: '#4f7a73', desen: 'yaka', ek: 'biyik' } },
    bas: [0, 0, 2], y: [['NEREDESİN', 'buyuk', -1], ['neredesin', 'kucuk', 0], ['Neredesin canım?', 'ek', 1]], z: [['5 dakika sonra', '18.10'], ['40 dakika sonra', '18.45']], saat: '18.05',
    b: [{ ad: 'Yoldayım', s: 'Kütüphaneden çıktım, geliyorum.', o: [['Geç kaldım. Kapıda kızgın bekliyor.', 'kizgin', ['Kaygı', 'Suçluluk']], ['Merak mı etti, hesap mı soruyor?', 'duz', ['Tedirginlik', 'Kararsızlık']], ['Yolda mıyım diye bakıyor, beni bekliyor.', 'tebessum', ['Şefkat', 'Rahatlama']]] },
      { ad: 'Akşam yemeği', s: 'Akşam yemeğine yetişirim.', o: [['Sözümü tutmadığımı düşünüyor.', 'kizgin', ['Suçluluk', 'Utanç']], ['Sofra mı hazır, yoksa endişelendi mi?', 'uzak', ['Merak', 'Tedirginlik']], ['Çorba soğumasın diye soruyor.', 'tebessum', ['Şefkat', 'Minnettarlık']]] }],
    s: [['ben', 'Mesajını görünce telaşlandım. Yoldayım, on dakikaya evdeyim. Merak mı ettin?'], ['varsay', 'Tamam ya, bağırma!', 'Bağırmadım ki, soru sordum.'], ['bekle', '(Yazmayı bırak, arayıp sesini duy.)']],
    g: [['mutfak', 'saskin', 'tencere', 'Babası gözlüğünü bulamamış, harflere pek bakmadan yazmış. Aklındaki tek şey çorbayı ne zaman ısıtacağı.', 'Gözlüksüz yazdım. Çorbayı ısıtayım mı, onu soracaktım.'],
      ['pencere', 'kaygi', '', 'Babası pencerenin önünde. Hava kararınca kaygılanmış. Kaygı, yazıda bazen kızgınlık gibi görünebilir.', 'Kızmadım, hava kararınca merak ettim. Nerede olduğunu yaz, yeter.']] },
  { id: 'sonra-konusuruz', okur: { ad: 'Toprak', in: 'Toprak’ın', mekan: 'kitaplik', k: { ten: 'a', sac: 'k', bicim: 'kisa', ust: '#e5a03a', desen: 'cizgi', ek: 'gozluk' } }, gon: { ad: 'İpek', in: 'İpek’in', e: 'İpek’e', k: { ten: 'c', sac: 'k', bicim: 'uzun', ust: '#d98797', desen: 'yaka' } },
    bas: [1, 1, 2], y: [['Sonra konuşuruz.', 'nokta', -1], ['sonra konuşuruz', 'kucuk', 0], ['Sonra konuşuruz, söz!', 'ek', 1]], z: [['Hemen', '15.02'], ['4 saat sonra', '19.05']], saat: '15.01',
    b: [{ ad: 'Resim', s: 'Resmimi bitirdim, bakmaya vaktin var mı?', o: [['Resmimi görmek istemiyor, beni başından savdı.', 'kizgin', ['Üzüntü', 'Hayal kırıklığı']], ['Sonra ne zaman? Unutur mu acaba?', 'uzak', ['Tedirginlik', 'Merak']], ['Şimdi işi var. Bakmak için vakit ayıracak.', 'tebessum', ['Umut', 'Rahatlama']]] },
      { ad: 'Dünkü söz', s: 'Dün söylediğime kırıldın mı?', o: [['Demek ki kırıldı. Konuşmak bile istemiyor.', 'kirgin', ['Suçluluk', 'Kaygı']], ['Kırıldı mı, yoksa yalnızca meşgul mü?', 'duz', ['Kararsızlık', 'Tedirginlik']], ['Konuşmaya açık, uygun bir zaman arıyor.', 'tebessum', ['Umut', 'Rahatlama']]] }],
    s: [['soru', 'Olur. Bugün sana uyan bir saat var mı?'], ['ben', 'Beklerim. Yalnız aklım sende kaldı, iyi misin?'], ['varsay', 'İstemiyorsan açıkça söyle.', 'İstemiyorum demedim, sonra dedim.']],
    g: [['bekleme', 'saskin', 'telefon', 'İpek diş hekiminin bekleme odasında. Tam yazarken adı okunmuş, iki sözcükle yetinmiş.', 'Diş hekimindeydim, sıram geldi. Şimdi buradayım, anlat.'],
      ['yatak', 'yorgun', 'kitaplar', 'İpek’in önünde yarına yetişecek bir ödev var. Aceleye getirmek yerine düzgün konuşmak istemiş.', 'Aceleyle konuşmak istemedim. Yedi buçukta arayayım mı?']] },
  { id: 'gelmesen-de-olur', okur: { ad: 'Lina', in: 'Lina’nın', mekan: 'oda', k: { ten: 'c', sac: 'k', bicim: 'kivircik', ust: '#d98797', desen: 'cizgi' } }, gon: { ad: 'Emir', in: 'Emir’in', e: 'Emir’e', k: { ten: 'a', sac: 's', bicim: 'diken', ust: '#3d7f79', desen: 'kapsonlu' } },
    bas: [0, 0, 2], y: [['Gelmesen de olur.', 'nokta', -1], ['gelmesen de olur', 'kucuk', 0], ['Gelmesen de olur, dert etme!', 'ek', 1]], z: [['Hemen', '10.21'], ['2 saat sonra', '12.30']], saat: '10.20',
    b: [{ ad: 'Prova', s: 'Biraz hastayım ama provaya yetişmeye çalışıyorum.', o: [['Bensiz de oluyormuş. Yerim dolmuş bile.', 'kizgin', ['Üzüntü', 'Yalnızlık']], ['Beni mi düşünüyor, yoksa ona fark etmiyor mu?', 'duz', ['Kararsızlık', 'Merak']], ['Dinlenmemi istiyor. Beni düşünmüş.', 'tebessum', ['Minnettarlık', 'Rahatlama']]] },
      { ad: 'Salon hazırlığı', s: 'Salonu hazırlamaya ben de geleyim mi?', o: [['Beni aralarında istemiyorlar.', 'kizgin', ['Yalnızlık', 'Üzüntü']], ['Gelme mi diyor, zorunlu değil mi diyor?', 'uzak', ['Kararsızlık', 'Tedirginlik']], ['Zorunlu değilmiş. Kapı yine de açık.', 'tebessum', ['Rahatlama', 'Umut']]] }],
    s: [['varsay', 'Beni istemediğini anladım.', 'Dur, ben öyle demek istemedim.'], ['ben', 'Bunu okuyunca istenmediğimi düşündüm. Doğru mu anladım?'], ['soru', 'Gelmem işinize yarar mı, yoksa kalabalık mı oluruz?']],
    g: [['sahne', 'tebessum', 'sandalye', 'Emir sandalye taşıyor. Lina kendini zorunlu hissetmesin diye yazmış, cümlenin nasıl duyulacağını düşünmemiş.', 'Kendini zorunlu hissetme demek istedim. Gelirsen çok seviniriz.'],
      ['sahne', 'kaygi', 'kagit', 'Emir’in elindeki listede işler aksamış, telaşlı. Aceleyle yazdığı cümleyi dönüp okumamış.', 'Şimdi okudum, kaba durmuş. Kusura bakma, telaşla yazdım.']] },
  { id: 'fark-etmez', okur: { ad: 'Yiğit', in: 'Yiğit’in', mekan: 'mutfak', k: { ten: 'b', sac: 'h', bicim: 'diken', ust: '#7a5a8b', desen: 'kapsonlu' } }, gon: { ad: 'Aslı', in: 'Aslı’nın', e: 'Aslı’ya', k: { ten: 'a', sac: 's', bicim: 'kut', ust: '#7f964f', desen: 'cizgi', ek: 'gozluk' } },
    bas: [2, 0, 1], y: [['Fark etmez.', 'nokta', -1], ['fark etmez', 'kucuk', 0], ['Fark etmez, sen seç!', 'ek', 1]], z: [['Hemen', '13.41'], ['Akşam', '19.30']], saat: '13.40',
    b: [{ ad: 'Sunum sırası', s: 'Sunumda önce sen mi konuşmak istersin, ben mi?', o: [['Sunum umurunda değil. Her şey bana kaldı.', 'kizgin', ['Öfke', 'Hayal kırıklığı']], ['İstemiyor mu, çekiniyor mu?', 'uzak', ['Merak', 'Kararsızlık']], ['İkisine de hazır, bana güveniyor.', 'tebessum', ['Rahatlama', 'Gurur']]] },
      { ad: 'Doğum günü', s: 'Doğum günü pastan çilekli mi olsun, çikolatalı mı?', o: [['Hiç hevesi yok, boşuna uğraşıyorum.', 'kizgin', ['Hayal kırıklığı', 'Üzüntü']], ['Söylemeye çekindiği bir isteği mi var?', 'duz', ['Merak', 'Kararsızlık']], ['Pastadan çok, birlikte olmayı önemsiyor.', 'gulen', ['Sevinç', 'Şefkat']]] }],
    s: [['soru', 'Biri biraz daha ağır basıyor mu, yoksa ikisi de aynı mı?'], ['varsay', 'Zaten hiçbir şey umurunda değil.', 'Bunu okuyunca biraz şaşırdım.'], ['ben', 'Seçimi tek başıma yapınca içim rahat etmiyor. Bir ipucu verir misin?']],
    g: [['bahce', 'tebessum', 'teker', 'Aslı bisikletinin zincirini takıyor, elleri yağ içinde. Telefona parmağının ucuyla dokunup kısa kesmiş.', 'Ellerim zincir yağı içindeydi, kısa yazdım. İkisi de olur gerçekten.'],
      ['yatak', 'uzak', 'telefon', 'Aslı iki seçenek arasında gidip gelmiş, bir türlü seçememiş. “Fark etmez” demek kolayına gelmiş.', 'Aslında karar veremedim. Birlikte seçelim mi?']] }
];
var ONCE_SOR = ['Bu sözü başka bir ses tonuyla da okuyabilir miyim?', 'Ne kadarı gerçekten yazıyor, ne kadarını ben ekledim?', 'Şu anki hâlim okuduğumu değiştiriyor olabilir mi?', 'Tahmin etmek yerine tek bir soru sorsam ne olur?'];

var KAPAK = '<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#8fa6bd"/><path d="M0 0h148v180H0z" fill="#e6c79c"/><path d="M118 0h202v180H132q-26-8-16-30q-24-12-10-36q-20-18 0-36q-14-22 6-36q-12-24 6-42z" fill="' + KREM + '"/><g fill="#f1ead6"><ellipse cx="176" cy="6" rx="42" ry="24"/><ellipse cx="292" cy="10" rx="46" ry="28"/><ellipse cx="312" cy="96" rx="26" ry="30"/></g>' +
  grup('translate(-34 -34) scale(.66)', kisi(MESAJ[0].okur.k, 'kaygi', false, ESYA.telefon(MESAJ[0].okur.k))) +
  yol('M296 48l10-8M302 64h12', '', KALEM, 3) + grup('translate(147 -34) scale(.66)', kisi(MESAJ[0].gon.k, 'kizgin', true)) +
  '<path d="M112 24h68q12 0 12 12v14q0 12-12 12h-46l-14 13 2-13h-10q-12 0-12-12V36q0-12 12-12z" fill="#fff" stroke="' + MUREKKEP + '" stroke-width="3" stroke-linejoin="round"/><path d="M116 44h40" stroke="' + MUREKKEP + '" stroke-width="6" stroke-linecap="round"/><circle cx="172" cy="44" r="5.5" fill="#c4523b"/></svg>';

DO.atolye.ekle({
  id: 'yanlis-anlasilan-mesaj', ad: 'Yanlış Anlaşılan Mesaj', oda: 'anla', ikon: 'message-square-text', sure: '3 dk', sira: 6, kapak: KAPAK,
  ozet: 'Tek sözcük, birkaç okunuş. Noktayı oynat, kafandaki yüz değişsin.',
  kur: function (kok, a) {
    var el = a.el, kayit = a.yukle({}) || {}, acilan = Array.isArray(kayit.acilan) ? kayit.acilan : [], buKez = [], sorularim = [], duygularim = [], yanitZ = 0;
    var no = Math.max(0, MESAJ.findIndex(function (m) { return acilan.indexOf(m.id) < 0; })), M, sec, gorulen, asama, gercek, soru;

    /* --- İskelet --- */
    var okurSvg = el('div', { class: 'ya-resim' }), gonSvg = el('div', { class: 'ya-resim' }), okurAd = el('p', { class: 'ya-ad' }), gonAd = el('p', { class: 'ya-ad' });
    var konusma = el('div', { class: 'ya-konusma' }), telBas = el('p', { class: 'ya-telbas' });
    var sahne = el('div', { class: 'ya-sahne', role: 'group', 'aria-label': 'Mesajlaşma sahnesi' }, [el('div', { class: 'ya-pano ya-okur' }, [okurSvg, okurAd]), el('div', { class: 'ya-tel' }, [telBas, konusma]), el('div', { class: 'ya-pano ya-gon' }, [gonSvg, gonAd])]);
    var alt = el('div', { class: 'ya-alt' }), sohbetler = el('div', { class: 'ya-sohbetler' });
    var adimlar = el('ol', { class: 'ya-adim', 'aria-label': 'Adımlar' }, ADIM.map(function (t, i) { return el('li', {}, [el('span', { 'aria-hidden': 'true' }, String(i + 1)), t]); }));
    function adim(n) { Array.prototype.forEach.call(adimlar.children, function (li, i) { if (i === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); li.classList.toggle('gecti', i < n); }); }
    kok.append(el('p', { class: 'giris' }, 'Yazıda ses de yüz de yok, eksiği okuyan tamamlar. Ayarları değiştir, kafadaki yüzü izle. Sonra tahmini bırakıp sor.'), adimlar, sahne, alt, el('nav', { class: 'ya-nav', 'aria-label': 'Sohbetler' }, [el('h3', {}, 'Sohbetler'), sohbetler]));

    function odak(d) { d.setAttribute('tabindex', '-1'); d.focus({ preventScroll: true }); }
    function gorunur(d) { d.scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' }); }
    function duzey() { var t = M.y[sec.y][2] - sec.z + HAL[sec.h][2]; return t <= -2 ? 0 : t <= 0 ? 1 : 2; }
    function gonKucuk() { return M.gon.ad === 'Babası' ? 'babası' : M.gon.ad; }
    function okunus() { return M.b[sec.b].o[duzey()]; }
    function okurYuzu() {
      if (asama === 'ac') return ['duz', 'tebessum'][gercek ? 0 : 1];
      return [sec.h === 2 ? 'kirgin' : 'kaygi', sec.h === 2 ? 'yorgun' : 'uzak', sec.h === 0 ? 'gulen' : 'tebessum'][duzey()];
    }

    /* --- Çizimler --- */
    var sonOkur = '', sonSis = '', sonGercek = '';
    function svgYaz(yer, ic, ad) { yer.innerHTML = '<svg viewBox="0 0 300 320" preserveAspectRatio="xMidYMax slice" role="img" aria-label="' + ad + '">' + ic + '</svg>'; }
    function resimler() {
      var y = okurYuzu(), o = okunus(), acik = asama === 'ac', anahtar = M.id + y + acik;
      if (anahtar !== sonOkur) {
        sonOkur = anahtar;
        svgYaz(okurSvg, sahneCiz(M.okur.mekan, M.okur.k, y, 'telefon') + (acik ? '' : [[226, 100, 8], [246, 78, 12], [276, 52, 18]].map(function (n) { return oval(n[0], n[1], n[2], n[2], KREM, MUREKKEP); }).join('')), M.okur.ad + ' telefonuna bakıyor');
      }
      okurAd.textContent = M.okur.ad + ' okuyor';
      if (acik) {
        var g = M.g[gercek], gAn = M.id + gercek;
        if (gAn !== sonGercek) { sonGercek = gAn; sonSis = ''; svgYaz(gonSvg, sahneCiz(g[0], M.gon.k, g[1], g[2]) + '<g class="ya-sis dagil">' + sisCiz(M.gon.k, o[1]) + '</g>', g[3]); }
        gonAd.textContent = M.gon.in + ' olduğu yer';
      } else {
        sonGercek = '';
        if (M.id + o[1] !== sonSis) { sonSis = M.id + o[1]; svgYaz(gonSvg, '<g class="ya-sis">' + sisCiz(M.gon.k, o[1]) + '</g>', M.okur.in + ' kafasında canlanan ' + gonKucuk() + ', kurşun kalem çizimi'); }
        gonAd.textContent = 'Kafasındaki ' + gonKucuk();
      }
    }

    /* --- Telefon ekranı --- */
    function balon(kim, metin, ek) { return el('p', { class: 'ya-balon ya-' + kim + (ek ? ' ' + ek : '') }, [el('span', { class: 'gizli-metin' }, (kim === 'ben' ? M.okur.ad : M.gon.ad) + ': '), metin]); }
    function telefon() {
      telBas.innerHTML = portre(M.gon.k, 'duz'); telBas.append(el('strong', {}, M.gon.kisa || M.gon.ad));
      var gec = sec.z ? M.z[1][0] + ', ' + M.z[1][1] : M.z[0][1];
      konusma.replaceChildren(el('p', { class: 'ya-saat' }, M.saat), balon('ben', M.b[sec.b].s), el('p', { class: 'ya-saat' + (sec.z ? ' uzun' : '') }, gec), balon('o', M.y[sec.y][0], 'asil'));
    }

    /* --- 1. aşama: okunuşu değiştir --- */
    function secenekler(ad, alan, liste) {
      return el('fieldset', { class: 'ya-ayar' }, [el('legend', {}, ad), el('div', { class: 'ya-secler' }, liste.map(function (s, i) {
        var kutucuk = el('span', {}, s.metin); if (s.yuz) kutucuk.insertAdjacentHTML('afterbegin', portre(M.okur.k, s.yuz));
        return el('label', { class: s.yuz ? 'yuzlu' : null }, [el('input', { type: 'radio', name: 'ya-' + alan, value: i, checked: sec[alan] === i, onchange: function () { sec[alan] = i; telefon(); okunusYaz(); resimler(); } }), kutucuk]);
      }))]);
    }
    var okunusK = el('div', { class: 'ya-okunus', role: 'status' });
    function okunusYaz() {
      var o = okunus(), d = sec.b + '-' + duzey(); if (gorulen.indexOf(d) < 0) gorulen.push(d);
      var kucuk = el('div', { class: 'ya-kucuk' }); kucuk.innerHTML = portre(M.gon.k, o[1], true);
      okunusK.replaceChildren(kucuk,
        el('p', { class: 'ya-kim' }, M.okur.in + ' kafasında böyle okunuyor:'), el('p', { class: 'ya-soz' }, '“' + o[0] + '”'),
        el('p', { class: 'ya-duygular' }, [el('span', {}, 'Uyanabilecek duygular: ')].concat(o[2].map(a.duygu))),
        el('p', { class: 'ya-neden' }, YAZI_NOT[M.y[sec.y][1]] + ' ' + ZAMAN_NOT[sec.z] + ' ' + HAL[sec.h][3]),
        el('p', { class: 'ya-ipucu' }, gorulen.length < 2 ? 'Aşağıdan bir ayarı değiştir. Başka bir okunuş çıkıyor mu?' : 'Söz neredeyse aynı, okunuşu ise bambaşka. Hangisinin doğru olduğunu buradan bilemeyiz.'));
    }
    function oku() {
      asama = 'oku'; adim(0); telefon(); okunusYaz(); resimler();
      alt.replaceChildren(okunusK,
        el('div', { class: 'ya-ayarlar' }, [
          secenekler('Yazılışı', 'y', M.y.map(function (y) { return { metin: y[0] }; })),
          secenekler('Ne zaman geldi?', 'z', M.z.map(function (z) { return { metin: z[0] }; })),
          secenekler('Önceki konu', 'b', M.b.map(function (b) { return { metin: b.ad }; })),
          secenekler(M.okur.in + ' o anki hâli', 'h', HAL.map(function (h) { return { metin: h[0], yuz: h[1] }; }))]),
        el('div', { class: 'at-dugmeler' }, el('button', { type: 'button', class: 'dugme ya-sor', onclick: sor }, [a.ikon('message-circle-question-mark'), M.gon.e + ' sor'])));
    }

    /* --- 2. aşama: ne yazsın? --- */
    function sor() {
      asama = 'sor'; adim(1); var bas = el('h3', {}, M.okur.ad + ' ne yapsın?');
      var alan = el('textarea', { class: 'alan', id: 'ya-kendi', rows: '3', maxlength: '140', placeholder: 'Örnek: Bunu nasıl demek istedin?', onkeydown: function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); kendiGonder(); } } });
      var kendi = el('div', { class: 'ya-kendi' }, [el('label', { for: 'ya-kendi' }, 'Ya da ' + M.gon.e + ' kendi cümleni yaz'), el('div', { class: 'ya-kendi-alan' }, alan), el('button', { type: 'button', class: 'dugme ikincil', onclick: kendiGonder }, [a.ikon('send'), 'Gönder'])]);
      function kendiGonder() {
        var t = alan.value.replace(/\s+/g, ' ').trim(); if (!t) { a.bildir('Önce cümleni yaz.'); alan.focus(); return; }
        if (destek) destek.bak(); var d = kendi.querySelector('.yansit-destek'); if (d && !d.hidden) { a.bildir('Cümlen gönderilmedi. Önce alttaki bilgiye bak.'); return; }
        gonder(['kendi', t]);
      }
      alt.replaceChildren(bas, el('p', {}, 'Kafasındaki okunuş: “' + okunus()[0] + '” Bunu öğrenmek için hangisi sana yakın?'),
        el('div', { class: 'ya-sorular' }, M.s.map(function (s) { return el('button', { type: 'button', class: s[0] === 'bekle' ? 'bekle' : null, onclick: function () { gonder(s); } }, s[0] === 'bekle' ? s[1].slice(1, -1) : s[1]); })), kendi,
        el('div', { class: 'at-dugmeler' }, el('button', { type: 'button', class: 'dugme sade', onclick: function () { oku(); alt.querySelector('.ya-sor').focus(); } }, [a.ikon('arrow-left'), 'Okunuşlara dön'])));
      // a.guvenli ile aynı tarama; göndermeden önce yeniden bakabilmek için nesnesi tutulur
      var destek = DO.destek ? DO.destek(alan.parentNode, false) : null; if (destek) destek.izle(alan); odak(bas);
    }

    /* --- 3. aşama: yanıt gelir, sis dağılır --- */
    function gonder(s) {
      soru = s; asama = 'bekle'; gercek = (no + acilan.length) % 2; var benimM = M;
      if (s[0] === 'bekle') konusma.append(el('p', { class: 'ya-saat uzun' }, M.id === 'neredesin' ? 'Telefonla konuşurken' : 'Sonra, yan yana'));
      else konusma.append(balon('ben', s[1]));
      var yaziyor = el('p', { class: 'ya-balon ya-o ya-yaziyor', role: 'status' }, [el('i'), el('i'), el('i'), el('span', { class: 'gizli-metin' }, 'Yanıt bekleniyor')]); konusma.append(yaziyor);
      alt.replaceChildren(el('p', { class: 'soluk' }, 'Yanıt geliyor…')); odak(alt.firstChild); gorunur(sahne);
      clearTimeout(yanitZ); yanitZ = a.sonra(function () {
        if (benimM !== M || asama !== 'bekle') return;
        yaziyor.remove(); if (s[2]) konusma.append(balon('o', s[2])); konusma.append(balon('o', M.g[gercek][4], 'yanit'));
        if (s[0] !== 'varsay') { var c = s[0] === 'bekle' ? 'Yazmak yerine sesini duymak' : s[1]; if (sorularim.indexOf(c) < 0) sorularim.push(c); }
        okunus()[2].forEach(function (ad) { if (duygularim.indexOf(ad) < 0) duygularim.push(ad); });
        if (acilan.indexOf(M.id) < 0) acilan.push(M.id); if (buKez.indexOf(M.id) < 0) buKez.push(M.id); a.kaydet({ acilan: acilan });
        ac(true); sohbetCiz();
      }, a.sakin ? 250 : 1300);
    }
    function ac(ilk) {
      asama = 'ac'; adim(2); resimler(); var g = M.g[gercek], o = okunus(), bas = el('h3', {}, ilk ? 'Sis dağıldı' : 'Bir başka ihtimal');
      var sonraki = siradaki();
      alt.replaceChildren(bas,
        el('div', { role: 'status' }, el('dl', { class: 'ya-iki' }, [
          el('div', {}, [el('dt', {}, 'Kafadaki'), el('dd', { class: 'kalem' }, '“' + o[0] + '”')]),
          el('div', {}, [el('dt', {}, ilk ? 'Oradaki' : 'Orada bu da olabilirdi'), el('dd', {}, g[3])])])),
        el('p', { class: 'ya-geri' }, ilk ? SORU_NOT[soru[0] === 'kendi' && soru[1].indexOf('?') < 0 ? 'kendiDuz' : soru[0]] : 'Gelen mesaj harfi harfine aynı, oda bambaşka. Mesaj tek başına hangi odadan geldiğini söylemiyor.'),
        el('div', { class: 'at-dugmeler' }, [
          sonraki == null ? null : el('button', { type: 'button', class: 'dugme ya-sonraki', onclick: function () { git(sonraki, true); } }, ['Sıradaki sohbet', a.ikon('arrow-right')]),
          el('button', { type: 'button', class: 'dugme ikincil ya-baska', onclick: function () { gercek = 1 - gercek; var son = konusma.querySelector('.yanit'); son.replaceWith(balon('o', M.g[gercek][4], 'yanit')); ac(!ilk); gorunur(sahne); } }, [a.ikon('refresh-cw'), ilk ? 'Başka bir ihtimale bak' : 'İlk ihtimale dön']),
          el('button', { type: 'button', class: 'dugme sade ya-yeniden', onclick: function () { telefon(); sor(); resimler(); gorunur(sahne); } }, [a.ikon('undo-2'), 'Başka türlü sor']),
          el('button', { type: 'button', class: 'dugme ya-bitir ' + (sonraki == null ? '' : 'sade'), onclick: bitir }, 'Burada bitir')]));
      odak(bas);
    }
    // Önce bu oturumda ve daha önce açılmamış sohbetler gelir
    function siradaki() {
      var i, n;
      for (i = 1; i < MESAJ.length; i++) { n = (no + i) % MESAJ.length; if (acilan.indexOf(MESAJ[n].id) < 0) return n; }
      for (i = 1; i < MESAJ.length; i++) { n = (no + i) % MESAJ.length; if (buKez.indexOf(MESAJ[n].id) < 0) return n; }
      return null;
    }
    function bitir() {
      adimlar.hidden = true;
      alt.replaceChildren(
        sorularim.length ? el('div', { class: 'ya-ozet' }, [el('h3', {}, 'Bu kez böyle sordun'), el('ul', { class: 'ya-sorulan' }, sorularim.map(function (s) { return el('li', {}, '“' + s + '”'); }))]) : null,
        el('h3', {}, 'Bir mesaja takılınca kendine sorabileceklerin'), el('ol', { class: 'ya-once' }, ONCE_SOR.map(function (s) { return el('li', {}, s); })),
        el('p', { class: 'kucuk soluk' }, 'Sorduğun sohbet: ' + acilan.length + ' / ' + MESAJ.length + '. Kalanlar aşağıdaki listede duruyor.'));
      a.bitir({ baslik: 'Telefonu masaya bırak', metin: 'Aynı sözü ayrı hâllerde okudun, sonra tahmini bırakıp sordun. Bazen kafandaki okunuş tutar, bazen tutmaz; soru ikisinde de işe yarayabilir. Okurken uyanan duygulardan sana tanıdık geleni defterine ekleyebilirsin.', duygular: duygularim.slice(-4),
        not: sorularim.length ? 'Mesajı anlamadığımda sorabileceklerim: ' + sorularim.map(function (s) { return '“' + s + '”'; }).join(' ') : 'Bir mesaja takılınca: ' + ONCE_SOR[1] + ' ' + ONCE_SOR[3] });
    }

    /* --- Sohbet listesi --- */
    function sohbetCiz() {
      sohbetler.replaceChildren.apply(sohbetler, MESAJ.map(function (m, i) {
        var durum = i === no ? 'Açık' : acilan.indexOf(m.id) >= 0 ? 'Soruldu' : 'Yeni', b = el('button', { type: 'button', 'aria-current': i === no ? 'true' : null, 'aria-label': m.okur.ad + ' ile ' + (m.gon.kisa ? 'babası' : m.gon.ad) + ' sohbeti: “' + m.y[0][0] + '” (' + durum + ')', onclick: function () { git(i, true); } });
        b.innerHTML = portre(m.gon.k, 'duz'); b.append(el('span', { class: 'ya-sad' }, m.gon.kisa || m.gon.ad), el('small', {}, durum)); return b;
      }));
    }
    function git(i, tasi) {
      var eski = kok.querySelector('.at-bitis'); if (eski) eski.remove(); clearTimeout(yanitZ);
      adimlar.hidden = false; no = i; M = MESAJ[i]; sec = { y: M.bas[0], z: M.bas[1], h: M.bas[2], b: 0 }; gorulen = []; oku(); sohbetCiz();
      if (tasi) { gorunur(sahne); odak(sahne); }
    }
    git(no);
  }
});
