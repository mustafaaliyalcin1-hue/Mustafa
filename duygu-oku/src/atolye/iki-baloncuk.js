// İKİ BALONCUK — çizgi öykü sayfası: ilk karede söylenen söz bellidir, düşünce bulutu boştur.
// Seçilen (ya da yazılan) düşünce ikinci kareyi çizer; aynı düşünce içte kalınca ve söylenince ne olduğu ayrı ayrı görülür.
var INK = '#2b2431', KREM = '#fffaf0', G = 400, Y = 340;
var TEN = { a: '#f6d2b3', b: '#e6b48c', c: '#c98d63', d: '#a86f4a' }, SAC = { k: '#2f2630', h: '#6b4329', s: '#c98f45', g: '#d8d3cb', z: '#8d3f2b' };

/* ---------- Küçük çizim yardımcıları ---------- */
function yol(d, f, k) { return '<path d="' + d + '" fill="' + (f || 'none') + '" stroke="' + INK + '" stroke-width="' + (k == null ? 3 : k) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
function duz(d, f) { return '<path d="' + d + '" fill="' + f + '"/>'; }
function ciz(d, r, k, ek) { return '<path d="' + d + '" fill="none" stroke="' + r + '" stroke-width="' + k + '" stroke-linecap="round" stroke-linejoin="round" ' + (ek || '') + '/>'; }
function yuvar(x, y, rx, f, ry, k) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + (ry || rx) + '" fill="' + f + '"' + (k ? ' stroke="' + INK + '" stroke-width="' + k + '"' : '') + '/>'; }
function kutu(x, y, w, h, f, r, k) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 0) + '" fill="' + f + '"' + (k === 0 ? '' : ' stroke="' + INK + '" stroke-width="' + (k || 3) + '"') + '/>'; }
function grup(don, ic) { return '<g transform="' + don + '">' + ic + '</g>'; }
function kez(n, f) { var s = ''; for (var i = 0; i < n; i++) s += f(i); return s; }
// Baskı noktaları: her satır, yuvarlak uçlu kesikli tek bir çizgidir
function noktalar(ust, alt, renk, saydam) { var n = Math.round((alt - ust) / 9); return '<g opacity="' + (saydam || .35) + '">' + kez(n, function (i) { return ciz('M' + (i % 2 ? -4 : 1) + ' ' + (ust + i * 9) + 'H410', renk, 1 + 5.5 * i / n, 'stroke-dasharray="0 10.4"'); }) + '</g>'; }

/* ---------- Yüzler: [iç kaş, dış kaş, göz, bakış x, bakış y, ağız, kızarma] ---------- */
var YUZ = {
  notr: [0, 0, 'acik', 1.5, 0, 'duz', 0], sevinc: [-4, -2, 'gulen', 0, 0, 'kahkaha', 1], gulum: [-2, -1, 'acik', 1.5, 0, 'gul', 0], uzgun: [-6, 3, 'yari', 0, 3, 'mut', 0],
  kizgin: [5, -4, 'acik', 1.5, 0, 'sik', 0], kaygi: [-6, 1, 'genis', 1, 0, 'titrek', 0], utanc: [-5, 2, 'yari', -1, 3.5, 'carpik', 2], saskin: [-7, -7, 'genis', 1, 0, 'o', 0],
  rahat: [-1, 0, 'kapali', 0, 0, 'gul', 0], zoraki: [-5, 1, 'acik', 1.5, 0, 'gul', 1], kirgin: [2, 0, 'yari', -2.5, 1, 'mut', 0], dalgin: [-3, 0, 'acik', -1, -3, 'duz', 0],
  merak: [-7, -2, 'genis', 1.5, 0, 'kucuk', 0], sicak: [-4, 0, 'yari', 1.5, 1, 'gul', 1], heyecan: [-6, -5, 'genis', 1, -1, 'kahkaha', 1]
};
var AGIZ = {
  duz: function () { return yol('M1 22h12', 0, 2.8); }, gul: function () { return yol('M-2 19q9 9 17 0', 0, 2.8); }, mut: function () { return yol('M0 25q7-7 14 0', 0, 2.8); },
  carpik: function () { return yol('M0 23q5-4 8-1t7-3', 0, 2.8); }, titrek: function () { return yol('M-2 23q3-5 6-1t5 0 6-1', 0, 2.8); }, sik: function () { return yol('M0 24q7-5 14-1', 0, 3.4); },
  o: function () { return yuvar(8, 23, 4.5, '#7d2f35', 6, 2.6); }, kucuk: function () { return yuvar(8, 22, 3, '#7d2f35', 3.4, 2.4); },
  kahkaha: function () { return yol('M-3 17q10 4 20 0q0 13-10 13t-10-13z', '#7d2f35', 2.8) + duz('M0 19.5q8 2.500 15 0l-1 3q-7 2-13 0z', '#fff'); }
};
function yuzCiz(ad, gozluk) {
  var y = YUZ[ad] || YUZ.notr, s = '';
  if (y[6]) s += yuvar(-7, 13, 5.5, '#e2614f', 3.6).replace('/>', ' opacity="' + y[6] * .26 + '"/>') + yuvar(22, 13, 4.5, '#e2614f', 3.6).replace('/>', ' opacity="' + y[6] * .26 + '"/>');
  s += [-4, 18].map(function (x) {
    if (y[2] === 'gulen') return yol('M' + (x - 5) + ' 2q5-7 10 0', 0, 3); if (y[2] === 'kapali') return yol('M' + (x - 5) + ' 0q5 5 10 0', 0, 3);
    var r = y[2] === 'genis' ? 7.4 : 6, g = yuvar(x, 0, 5.2, '#fff', r, 1.6) + yuvar(x + y[3], y[4], 2.9, INK, 3.4);
    if (y[2] === 'yari') g += duz('M' + (x - 6.500) + ' 0.500q6-4 13 0v-9h-13z', 'TEN') + yol('M' + (x - 6) + ' -1q6-2.500 12 0', 0, 2.8); else g += yol('M' + (x - 6) + ' ' + (1.5 - r) + 'q6-4 12 0', 0, 2.8);
    return g;
  }).join('');
  s += yol('M-11 ' + (-13 + y[1]) + 'Q-6 ' + (-16 + (y[0] + y[1]) / 2) + ' 1 ' + (-13 + y[0]), 0, 3.4) + yol('M13 ' + (-13 + y[0]) + 'Q19 ' + (-16 + (y[0] + y[1]) / 2) + ' 24 ' + (-13 + y[1]), 0, 3.4);
  s += yol('M10 4q5 6 0 8', 0, 2.2) + AGIZ[y[5]]();
  if (gozluk) s += '<g fill="none" stroke="' + INK + '" stroke-width="2.600"><circle cx="-4" cy="0" r="9.500"/><circle cx="18" cy="0" r="9"/><path d="M5.500-1q2-2 3.500 0M-13-2l-10-2"/></g>';
  return s;
}
/* ---------- Saçlar: [arkada, önde] (s: saç rengi) ---------- */
function bukle(noktalar, r, s) { return noktalar.map(function (n) { return yuvar(n[0], n[1], r, s, r, 6); }).join('') + noktalar.map(function (n) { return yuvar(n[0], n[1], r, s); }).join(''); }
var BIC = {
  kisa: function (s) { return ['', yol('M-29 6C-40-32-18-48 6-45C32-44 40-22 32-4C29-14 22-20 10-19C-2-18-10-21-17-14C-18-6-20 2-23 7z', s) + ciz('M-14-34q14-7 28-2', 'rgba(255,255,255,.3)', 3)]; },
  kirpi: function (s) { return ['', yol('M-28 6L-36-8L-30-14L-38-28L-25-30L-24-44L-10-39L-2-51L8-41L21-48L23-35L36-33L32-18L36-6L29-6C26-16 18-19 8-18L2-24L-6-16L-14-19C-18-10-20 0-23 7z', s)]; },
  kivir: function (s) { return ['', bukle([[-27, -4], [-29, -18], [-21, -31], [-8, -38], [7, -39], [21, -32], [29, -20], [-14, -20], [2, -25], [17, -22]], 10.5, s)]; },
  kut: function (s) { return [yol('M-34 34C-46-8-36-48 4-47C44-46 42-6 34 26C20 34-18 44-34 34z', s), yol('M-28 22C-40-20-24-46 4-45C34-45 38-18 31 4C30-8 28-14 24-18C8-10-8-12-16-17C-22-6-18 12-20 28q-6 0-8-6z', s)]; },
  uzun: function (s) { return [yol('M-36 88C-50 30-46-46 2-48C46-48 46 0 38 62C24 78-8 96-36 88z', s), yol('M-26 30C-40-18-26-46 4-46C36-45 38-14 31 10C31-10 24-20 9-29C-4-16-16-14-19-2C-20 10-20 22-26 30z', s) + ciz('M9-29q-6-8-8-14', 'rgba(255,255,255,.3)', 2.500)]; },
  kuyruk: function (s) { return [yol('M-20-28C-52-46-72-14-60 14C-58 28-66 36-70 40C-48 42-40 20-42 4C-43-8-36-14-24-12z', s), yol('M-28 8C-40-30-20-47 4-46C32-46 38-24 32-6C26-20 12-27 0-27C-12-24-20-12-23 8z', s) + yuvar(-31, -20, 6, '#d9583f', 7, 3)]; },
  orgu: function (s) { return [bukle([[-31, 30], [-35, 44], [-37, 58], [-36, 72], [34, 34], [37, 48], [38, 62]], 9, s), yol('M-30 22C-42-18-26-47 3-46C34-46 40-14 34 18C28 6 30-12 20-20C10-24 4-28 2-34C-2-24-12-20-18-14C-24-2-20 12-24 24z', s)]; },
  topuz: function (s) { return [yuvar(-12, -52, 15, s, 14, 3), yol('M-28 8C-40-30-20-46 4-46C32-46 38-24 32-4C26-22 10-28-2-26C-14-22-20-10-23 8z', s) + yuvar(-22, 16, 2.8, '#f2b632', 0, 2)]; },
  ortu: function (s) { return ['', '<path d="M4-49C-36-49-44-10-38 26C-36 48-28 58-40 74C-10 92 24 90 42 72C30 58 36 40 38 14C42-26 32-49 4-49zM6-31C24-30 30-12 28 4C27 20 16 36 5 36C-8 36-21 18-22 0C-22-18-12-31 6-31z" fill-rule="evenodd" fill="' + s + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' + yol('M-26 46Q2 62 30 44M-20 58Q4 70 26 58', 0, 2)]; },
  kasket: function (s) { return ['', yol('M-29 10C-34 0-32-14-28-18L-20-16L-22 10z', s) + yol('M-33-14C-34-46 0-52 16-44C32-40 36-28 34-20L50-14Q42-8 26-12Q-4-20-33-14z', '#6f6a5a') + ciz('M-28-20Q4-28 32-20', INK, 2) + yol('M-3 17Q8 10 20 17Q14 23 8 19Q3 23-3 17z', s, 2.400)]; }
};
/* ---------- Kollar: dirsek x,y ve el x,y (öne bakan taraf +x) ---------- */
var KOL = { in: [56, 124, 50, 190], uzat: [62, 116, 98, 96], ense: [70, 54, 30, 34], gogus: [58, 122, 14, 106], cene: [54, 122, 20, 45], hava: [70, 74, 76, 22], acik: [58, 122, 92, 104], tut: [56, 126, 24, 122], alin: [62, 90, 30, -12], bel: [80, 122, 50, 156] };
function kol(yan, ad, ust, ten) {
  var k = KOL[ad], d = 'M' + yan * 42 + ' 74L' + yan * k[0] + ' ' + k[1] + 'L' + yan * k[2] + ' ' + k[3];
  return ciz(d, INK, 25) + ciz(d, ust, 19.500) + yuvar(yan * k[2], k[3], 11, ten, 10.5, 3) + (ad === 'acik' || ad === 'uzat' ? yol('M' + yan * (k[2] + 2) + ' ' + (k[3] - 9) + 'l' + yan * 5 + '-9', 0, 3) : '');
}
function kavusuk(ust, ten) { return ciz('M-42 76L-46 118L22 112', INK, 25) + ciz('M-42 76L-46 118L22 112', ust, 19.500) + ciz('M42 76L48 124L-22 122', INK, 25) + ciz('M42 76L48 124L-22 122', ust, 19.500) + yuvar(-30, 119, 10.5, ten, 10, 3); }
// k: {ten,sac,bic,ust,alt(yaka),g(gözlük)}; p: "yüz arkaKol önKol"
function kisi(k, p, x, y, olcek, yon, el) {
  p = p.split(' '); var ten = TEN[k.ten], sac = SAC[k.sac] || k.sac, b = BIC[k.bic](sac), ark = p[1] || 'in', on = p[2] || 'in', kav = ark === 'kavus', s = b[0];
  if (!kav && ark === 'in') s += kol(-1, ark, k.ust, ten); if (!kav && on === 'in') s += kol(1, on, k.ust, ten);
  s += yol('M-18 44Q-46 50-50 78L-54 260H54L50 78Q46 50 20 44z', k.ust) + duz('M-46 72Q-30 120-36 258H-52L-48 78z', 'rgba(43,36,49,.16)');
  s += k.yaka === 'gomlek' ? yol('M-20 44L-4 66L2 56L10 66L22 44', '#fffaf0') + yol('M3 60V250', 0, 2) + kez(4, function (i) { return yuvar(8, 80 + i * 26, 2.2, INK); }) : k.yaka === 'kapus' ? yol('M-26 48Q-30 66 2 70Q32 66 28 46Q22 58 2 58Q-18 58-26 48z', k.ust) + yol('M-8 70v20M12 70v20', 0, 2.400) : k.yaka === 'hirka' ? yol('M-18 44L0 118V250H6V118L20 44z', '#fffaf0', 2.600) : yol('M-20 46Q2 66 23 46', 0, 3) + (k.yaka === 'cizgi' ? ciz('M-49 92H49M-51 112H51M-52 132H52M-53 152H53', 'rgba(255,250,240,.75)', 6) : '');
  s += yol('M-11 26V46Q2 60 14 46V26', ten) + duz('M-10 34Q4 44 13 32V42Q2 50-10 42z', 'rgba(43,36,49,.18)');
  if (ark === 'ense') s += kol(-1, ark, k.ust, ten); if (on === 'ense') s += kol(1, on, k.ust, ten);
  s += yol('M-28-6C-30-36 30-38 31-6C32 16 19 37 5 37C-12 37-27 18-28-6z', ten);
  if (k.bic !== 'ortu') s += yuvar(-23, 5, 5.5, ten, 7.500, 2.800);
  s += yuzCiz(p[0], k.g).replace(/"TEN"/g, '"' + ten + '"') + b[1];
  if (kav) s += kavusuk(k.ust, ten); else { if (!/^(in|ense)$/.test(ark)) s += kol(-1, ark, k.ust, ten); s += el || ''; if (!/^(in|ense)$/.test(on)) s += kol(1, on, k.ust, ten); }
  return grup('translate(' + x + ' ' + y + ') scale(' + olcek * yon + ' ' + olcek + ')', s);
}

/* ---------- Karakterler ---------- */
var KIM = {
  Kerem: { ten: 'b', sac: 'k', bic: 'kirpi', ust: '#2f7f8a', yaka: 'kapus' }, Nehir: { ten: 'a', sac: 'h', bic: 'orgu', ust: '#e7a13a', yaka: 'cizgi' },
  Elif: { ten: 'b', sac: 'h', bic: 'kuyruk', ust: '#c94f5c', yaka: 'gomlek' }, Selin: { ten: 'a', sac: 'k', bic: 'kut', ust: '#5b72b5', yaka: 'duz', g: 1 },
  Umut: { ten: 'c', sac: 'k', bic: 'kivir', ust: '#d9683a', yaka: 'kapus' }, Baran: { ten: 'b', sac: 'h', bic: 'kisa', ust: '#4d7f56', yaka: 'cizgi' },
  Defne: { ten: 'c', sac: 'h', bic: 'topuz', ust: '#d8463f', yaka: 'duz' }, Asya: { ten: 'a', sac: 'z', bic: 'kuyruk', ust: '#d8463f', yaka: 'duz' },
  Mert: { ten: 'a', sac: 'h', bic: 'kisa', ust: '#6a5a9c', yaka: 'cizgi', g: 1 }, Annesi: { ten: 'a', sac: 'h', bic: 'uzun', ust: '#3f8276', yaka: 'hirka' },
  Berfin: { ten: 'c', sac: 'k', bic: 'uzun', ust: '#e4b23f', yaka: 'gomlek' }, Zeynep: { ten: 'b', sac: 'k', bic: 'orgu', ust: '#7b4f8c', yaka: 'kapus' },
  Ece: { ten: 'a', sac: 's', bic: 'kut', ust: '#3a6ea5', yaka: 'cizgi' }, Deniz: { ten: 'd', sac: 'k', bic: 'kivir', ust: '#e08a3c', yaka: 'gomlek' },
  Dedesi: { ten: 'b', sac: 'g', bic: 'kasket', ust: '#8c6a4a', yaka: 'hirka' }, AsyaK: { ten: 'a', sac: 'z', bic: 'orgu', ust: '#3f8f8a', yaka: 'kapus' },
  Yusuf: { ten: 'b', sac: 'k', bic: 'kisa', ust: '#c65b3c', yaka: 'gomlek' }, Can: { ten: 'd', sac: 'k', bic: 'kirpi', ust: '#4a6fa8', yaka: 'cizgi' }
};
/* ---------- Eldekiler (karakterin kendi ölçüsünde) ---------- */
var NESNE = {
  kitap: yol('M-6 88h48v44H-6z', '#d9583f') + yol('M0 88v44', 0, 2.400) + yuvar(22, 108, 8, '#f4c95d', 8, 2.400), acikkitap: yol('M-34 98Q-14 90 4 100Q22 90 42 98V136Q22 128 4 138Q-14 128-34 136z', KREM) + yol('M4 100V138M-24 108q10-3 20 2M-24 118q10-3 20 2M12 110q10-5 20-2M12 120q10-5 20-2', 0, 2),
  top: yuvar(50, 142, 27, '#fff', 27, 3) + duz('M50 130l11 8-4 13H43l-4-13z', INK) + yol('M50 130V116M61 138l14-5M57 151l8 13M43 151l-8 13M39 138l-14-5', 0, 2.200), kalemler: yol('M-8 102h58v36H-8z', '#f4c95d') + kez(5, function (i) { return yol('M' + (-3 + i * 11) + ' 102v-20h7v20z', ['#d9583f', '#3a6ea5', '#4d7f56', '#7b4f8c', '#e08a3c'][i], 2.200); }),
  kalem: grup('translate(26 112) rotate(-28)', kutu(-5, -44, 10, 44, '#7b4f8c', 2, 2.600) + yol('M-5-44h10l-3-9h-4z', '#fffaf0', 2.400))
};
/* ---------- Sahne fonları ve öndeki eşyalar ---------- */
function duvar(a, b, yer) { return kutu(0, 0, G, Y, a, 0, 0) + noktalar(150, Y, b); }
var FON = {
  pano: function () { return duvar('#f5dfa8', '#d99a4e') + kutu(22, 40, 356, 196, '#c98d52', 4, 5) + [[36, 150, '#9cc7cf'], [168, 156, '#f0a78c'], [214, 150, '#a9cf9c'], [340, 150, '#e6c3da'], [168, 60, '#f2d06b'], [330, 56, '#9cc7cf']].map(function (r, i) { return grup('rotate(' + (i % 2 ? 3 : -3) + ' ' + r[0] + ' ' + r[1] + ')', kutu(r[0], r[1], 38, 48, KREM, 0, 2.400) + (i % 2 ? yuvar(r[0] + 19, r[1] + 22, 11, r[2], 11, 2) : yol('M' + (r[0] + 5) + ' ' + (r[1] + 38) + 'l10-18 8 9 10-15v24z', r[2], 2)) + yuvar(r[0] + 19, r[1] + 3, 2.6, '#d9583f')); }).join(''); },
  kutlama: function () { return duvar('#f7c9b6', '#dd7f6b') + yol('M0 18Q200 74 400 18', 0, 2.600) + kez(11, function (i) { var x = 14 + i * 37, y = 20 + 27 * Math.sin((x + 8) / 400 * Math.PI); return yol('M' + x + ' ' + y + 'l22 1-11 24z', ['#3a6ea5', '#f4c95d', '#4d7f56', '#c94f5c'][i % 4], 2.400); }); },
  kutlamaOn: function () { return yol('M130 296H270L286 346H114z', '#fffaf0') + kutu(168, 252, 64, 46, '#fff1d8', 5) + yol('M168 268q8 10 16 0t16 0 16 0 16 0V257q0-5-5-5h-54q-5 0-5 5z', '#c94f5c', 2.600) + [184, 200, 216].map(function (x) { return kutu(x - 2.500, 234, 5, 18, '#9cc7cf', 0, 2) + yol('M' + x + ' 231q-5-6 0-12q5 6 0 12z', '#f4c95d', 2); }).join(''); },
  servis: function () { return kutu(0, 0, G, Y, '#e9e3cf', 0, 0) + [[14, 172], [204, 180]].map(function (p) { return kutu(p[0], 60, p[1], 156, '#a9d6de', 16, 4) + duz('M' + (p[0] + 3) + ' 178q40-34 84-10t' + (p[1] - 90) + '-10v40q0 14-14 14H' + (p[0] + 17) + 'q-14 0-14-14z', '#8fb98a') + ciz('M' + (p[0] + 24) + ' 84l20 0m10 0h34M' + (p[0] + 90) + ' 104h42', '#fff', 5); }).join('') + noktalar(236, Y, '#b7a67c') + ciz('M0 30H400', '#8d8a80', 7) + ciz('M0 30H400', '#f4c95d', 3); },
  servisOn: function () { return yol('M22 346V284Q22 262 46 262H178Q200 262 200 284V346z', '#3a6ea5', 4) + yol('M206 346V284Q206 262 230 262H362Q384 262 384 284V346z', '#3a6ea5', 4) + yol('M44 282H178M228 282H362', 0, 2.200) + ciz('M40 300H182M224 300H366', 'rgba(255,255,255,.28)', 5); },
  saha: function () { return kutu(0, 0, G, Y, '#a9d6de', 0, 0) + yuvar(330, 40, 46, '#fff', 13) + duz('M0 182H400V340H0z', '#7fb36a') + noktalar(200, Y, '#4d8a4a') + ciz('M0 236H400', '#fffaf0', 6) + yol('M96 214V72H330V214', 0, 11) + ciz('M96 214V72H330V214', '#fffaf0', 6) + '<g opacity=".55">' + ciz(kez(9, function (i) { return 'M' + (120 + i * 23) + ' 76V206'; }) + kez(6, function (i) { return 'M100 ' + (94 + i * 21) + 'H326'; }), '#fffaf0', 2) + '</g>'; },
  mutfak: function () { return duvar('#cfe3d8', '#8fb8a6') + ciz(kez(9, function (i) { return 'M' + i * 50 + ' 150V260'; }) + 'M0 150H400M0 186H400M0 222H400', '#fffaf0', 3) + yol('M196 0V30', 0, 3) + yol('M160 58Q164 28 196 28Q228 28 232 58z', '#d9583f') + yuvar(196, 60, 13, '#fbe08c', 8, 2.600) + kutu(170, 164, 62, 56, '#fffaf0', 4) + yol('M176 214l18-26 12 14 8-8 12 20z', '#8fb98a', 2); },
  mutfakOn: function () { return yol('M-10 292H410V350H-10z', '#c07f4b', 4) + ciz('M20 308H180M220 322H390', '#a2652f', 3) + [86, 314].map(function (x) { return yol('M' + (x - 34) + ' 284H' + (x + 34) + 'Q' + (x + 30) + ' 312 ' + x + ' 312Q' + (x - 30) + ' 312 ' + (x - 34) + ' 284z', '#fffaf0') + yuvar(x, 284, 34, '#e08a3c', 6, 3) + ciz('M' + (x - 10) + ' 270q-6-8 0-16M' + (x + 8) + ' 270q-6-8 0-16', '#fff', 3); }).join('') + yol('M184 290h32v-20q-16-12-32 0z', '#f0cf8d') + yol('M190 274h20', 0, 2); },
  teneffus: function () { return duvar('#f2dcc0', '#c99568') + [16, 214].map(function (x) { return kutu(x, 34, 170, 150, '#a9d6de', 2, 5) + duz('M' + (x + 3) + ' 150q50-34 90-8t74-6v45H' + (x + 3) + 'z', '#8fb98a') + yol('M' + (x + 85) + ' 34V184M' + x + ' 100H' + (x + 170), 0, 4); }).join('') + kutu(6, 186, 388, 12, '#fffaf0', 3, 3); },
  siraOn: function () { return yol('M-10 300H190L206 350H-10z', '#d9a25f', 4) + ciz('M14 316H150', '#b67d3d', 3) + grup('translate(150 292) rotate(-8)', kutu(-24, -7, 44, 10, '#3a6ea5', 3, 2.600)); },
  koridor: function () { return duvar('#dfe6ef', '#a4b6cb') + kez(6, function (i) { var x = 2 + i * 67; return kutu(x, 26, 64, 250, i % 2 ? '#6f9fb0' : '#7fb0a6', 3, 3) + ciz('M' + (x + 16) + ' 46h32m-32 9h32m-32 9h32', INK, 2.400) + yuvar(x + 54, 160, 3.4, '#f4c95d', 5, 2); }); },
  kapi: function () { return kutu(0, 0, G, Y, '#f0c6a0', 0, 0) + ciz('M10 60h40M70 90h40M4 130h36M350 70h40M362 120h34M10 200h30M356 180h36', '#d69a6b', 4) + noktalar(180, Y, '#c57f4d') + kutu(118, 30, 164, 320, '#fffaf0', 4, 4) + kutu(134, 46, 132, 300, '#3f6f6a', 2, 3) + kutu(150, 64, 44, 92, '#f7e2a8', 2) + kutu(206, 64, 44, 92, '#f7e2a8', 2) + yuvar(252, 206, 6, '#f4c95d', 6, 2.600); },
  kapiOn: function () { return yol('M182 300h40l-6 46h-28z', '#c65b3c') + yol('M202 300Q184 284 186 262Q200 272 202 300Q206 268 222 260Q222 284 202 300z', '#5f9a58', 2.600) + yuvar(202, 262, 8, '#e98aa6', 8, 2.600); },
  kitaplik: function () { return kutu(0, 0, G, Y, '#8a5836', 0, 0) + kez(3, function (r) { return kutu(-6, 12 + r * 82, 412, 72, '#5d3a26', 0, 3) + kez(24, function (i) { if ((i + r * 5) % 11 === 8) return ''; var h = 44 + (i * 13 + r * 17) % 20; return kutu(2 + i * 17, 82 + r * 82 - h, 14, h, ['#c94f5c', '#e4b23f', '#3f8f8a', '#3a6ea5', '#e9dcc0', '#7b4f8c', '#7f9b52'][(i * 3 + r * 2) % 7], 1, 2); }); }); },
  masaOn: function () { return yol('M-10 294H410V350H-10z', '#d9a25f', 4) + yol('M146 330L160 282H250L262 330z', KREM) + yol('M172 296h30v12h-30zM218 294h18M212 304l24 0M172 318h66', 0, 2.200); },
  park: function () { return kutu(0, 0, G, Y, '#bfe0dc', 0, 0) + yuvar(60, 60, 44, '#fff', 12) + yuvar(300, 100, 40, '#fff', 11) + [[196, 120, 46], [20, 150, 40], [384, 140, 46]].map(function (t) { return yol('M' + (t[0] - 7) + ' 250L' + (t[0] - 4) + ' ' + t[1] + 'h8L' + (t[0] + 7) + ' 250z', '#8a5836') + yuvar(t[0], t[1], t[2], '#6fa866', t[2] * .95, 3) + ciz('M' + (t[0] - 20) + ' ' + (t[1] - 12) + 'q8-10 18-8M' + (t[0] + 6) + ' ' + (t[1] + 10) + 'q10 2 16-8', '#4d8a4a', 3); }).join('') + duz('M0 232Q200 214 400 232V340H0z', '#94c47d') + noktalar(246, Y, '#5f9a58'); },
  // Bankın üstünde oturan köpek
  kopekOn: function () { return grup('translate(200 268)', yol('M-32 80Q-38 28-14 8H18Q36 30 32 80z', '#e8c08a') + yol('M30 66q24-6 20-28', 0, 11) + ciz('M30 66q24-6 20-28', '#e8c08a', 6) + yol('M-24-10Q-26-34 2-34Q30-34 26-10Q26 14 2 16Q-22 14-24-10z', '#e8c08a') + yol('M-20-28Q-42-26-38 2Q-26 6-20-10zM24-28Q46-26 42 2Q30 6 24-10z', '#a86f4a') + yuvar(-9, -11, 3.2, INK) + yuvar(13, -11, 3.2, INK) + yuvar(2, 0, 6, INK, 4.500) + yol('M2 4v4q-6 5-10 0M2 8q6 5 10 0', 0, 2.400) + yol('M-14 16Q2 26 20 16', 0, 7) + ciz('M-14 16Q2 26 20 16', '#d9583f', 4) + yuvar(2, 26, 5, '#f4c95d', 5, 2.200)); }
};
/* ---------- İkinci karenin havası: renk alanı + çizgi etkisi ---------- */
var HAVA = {
  sicak: ['#f8cf79', '#ef9f4d', function () { return '<g opacity=".55">' + kez(14, function (i) { var a = i * Math.PI / 7, b = a + .2; return duz('M200 180L' + (200 + 420 * Math.cos(a)) + ' ' + (180 + 420 * Math.sin(a)) + 'L' + (200 + 420 * Math.cos(b)) + ' ' + (180 + 420 * Math.sin(b)) + 'z', '#fde7ae'); }) + '</g>'; }],
  serin: ['#a9c6da', '#5f8bab', function () { return ciz(kez(22, function (i) { return 'M' + (8 + i * 18) + ' ' + (-10 + i * 37 % 60) + 'v' + (50 + i * 53 % 90); }), '#6f98b5', 3); }],
  kizil: ['#ee8a6c', '#c4452f', function () { return duz('M200-60L238 40L330-30L316 70L440 50L350 130L450 180L340 200L420 300L300 262L280 370L210 280L130 380L118 268L0 320L64 210L-50 190L56 130L-40 50L92 74L70-30L160 38z', '#f6b28f'); }],
  sis: ['#cfcbd9', '#8f89a8', function () { return ciz(kez(7, function (i) { return 'M-10 ' + (22 + i * 32) + 'q25-14 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0'; }), '#aea8c2', 4); }],
  ferah: ['#b9dcb9', '#6fa97b', function () { return [[60, 60, 34], [330, 50, 46], [200, 110, 60], [380, 170, 30], [20, 170, 40]].map(function (c) { return yuvar(c[0], c[1], c[2], '#d6edcf'); }).join(''); }],
  pembe: ['#eebfc4', '#cf7d8e', function () { return ciz(kez(9, function (i) { return 'M' + (i * 50 - 10) + ' -10q18 30 0 60t0 60 0 60 0 60'; }), '#e09fab', 4); }]
};
/* ---------- Baloncuklar ---------- */
var olcum = document.createElement('canvas').getContext('2d'), PT = 18;
function bol(m, gen, pt) { olcum.font = '500 ' + pt + 'px Lexend, sans-serif'; var s = [], b = ''; String(m).split(/\s+/).forEach(function (k) { while (olcum.measureText(k).width > gen) { var n = k.length - 1; while (n > 1 && olcum.measureText(k.slice(0, n)).width > gen) n--; if (b) { s.push(b); b = ''; } s.push(k.slice(0, n)); k = k.slice(n); } var y = b ? b + ' ' + k : k; if (b && olcum.measureText(y).width > gen) { s.push(b); b = k; } else b = y; }); if (b) s.push(b); return s; }
function olc(s) { return Math.max.apply(null, s.map(function (x) { return olcum.measureText(x).width; })); }
function kacir(m) { return String(m).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
// textLength: indirilen resimde yazı tipi değişse bile satır balona sığar
function yazi(s, x, y, pt, sol) { var a = pt * 1.22; return '<text fill="' + INK + '" font-family="Lexend, sans-serif" font-weight="500" font-size="' + pt + '" text-anchor="' + (sol ? 'start' : 'middle') + '">' + s.map(function (m, i) { return '<tspan x="' + x + '" y="' + (y + pt * .35 + (i - (s.length - 1) / 2) * a).toFixed(1) + '" textLength="' + olcum.measureText(m).width.toFixed(1) + '" lengthAdjust="spacingAndGlyphs">' + kacir(m) + '</tspan>'; }).join('') + '</text>'; }
function ikiKat(sekiller, dolgu, k) { return sekiller.map(function (s) { return s.replace('/>', ' fill="' + INK + '" stroke="' + INK + '" stroke-width="' + (k || 6) + '" stroke-linejoin="round"/>'); }).join('') + sekiller.map(function (s) { return s.replace('/>', ' fill="' + dolgu + '"/>'); }).join(''); }
// Konuşma: kutunun ortası cx, üstü y; kuyruk (hx,hy) noktasına iner
function konusma(m, cx, ust, gen, hx, hy) {
  var s = bol(m, gen, PT), w = Math.max(90, olc(s) + 34), h = s.length * PT * 1.22 + 24, x = Math.max(w / 2 + 11, Math.min(G - 11 - w / 2, cx)), kx = Math.max(x - w / 2 + 34, Math.min(x + w / 2 - 34, hx)), ay = ust + h;
  return '<g class="ib-soz">' + ikiKat(['<rect x="' + (x - w / 2) + '" y="' + ust + '" width="' + w + '" height="' + h + '" rx="' + Math.min(24, h / 2) + '"/>', '<path d="M' + (kx - 13) + ' ' + (ay - 6) + 'Q' + (kx - 4) + ' ' + ((ay + hy) / 2) + ' ' + hx + ' ' + hy + 'Q' + (kx + 10) + ' ' + ((ay + hy) / 2) + ' ' + (kx + 13) + ' ' + (ay - 6) + 'z"/>'], '#fff') + yazi(s, x, ust + h / 2, PT) + '</g>';
}
// Düşünce: yazıyı saran bulut + başa inen küçük yuvarlar. m boşsa üç nokta.
function bulut(m, cx, alt, gen, hx, hy) {
  var s = m ? bol(m, gen, PT) : [], w = m ? Math.max(110, olc(s) + 30) : 118, h = m ? Math.max(62, s.length * PT * 1.22 + 24) : 66, x = Math.max(w / 2 + 18, Math.min(G - 30 - w / 2, cx)), y = Math.max(h / 2 + 18, alt - h / 2), a = w / 2 - 6, b = h / 2 - 4, sek = ['<rect x="' + (x - a - 4) + '" y="' + (y - b - 2) + '" width="' + (2 * a + 8) + '" height="' + (2 * b + 4) + '" rx="22"/>'];
  var nx = Math.max(3, Math.round(w / 38)), ny = Math.max(1, Math.round(h / 40)), i; function top(px, py, r) { sek.push('<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="' + r + '"/>'); }
  for (i = 0; i < nx; i++) { var px = x - a + 14 + i * (2 * a - 28) / (nx - 1); top(px, y - b + 4, i % 2 ? 17 : 14); top(px, y + b - 4, i % 2 ? 14 : 17); }
  for (i = 0; i < ny; i++) { var py = y + (ny === 1 ? 0 : -b + 16 + i * (2 * b - 32) / (ny - 1)); top(x - a + 4, py, 17); top(x + a - 4, py, 17); }
  var ay = y + b + 15; top(x + (hx - x) * .55, ay + (hy - ay) * .42, 7); top(x + (hx - x) * .9, ay + (hy - ay) * .85, 4.500);
  return '<g class="' + (m ? 'ib-dolu' : 'ib-bos') + '">' + ikiKat(sek, m ? '#eef4ff' : '#fff') + (m ? yazi(s, x, y, PT) : [-20, 0, 20].map(function (d) { return '<circle cx="' + (x + d) + '" cy="' + y + '" r="5" fill="#7a88a6"/>'; }).join('')) + '</g>';
}

/* ---------- Sahneler ----------
 a: konuşan, b: duyan, yon: konuşan solda (1) ya da sağda (-1); poz: "yüz arkaKol önKol"
 dus: d düşünce, du duygular, ip açıklama; ic / soyle: [konuşan pozu, duyan pozu, hava, alt yazı, (söylenen söz)] */
var SAHNE = [
  { ad: 'Panonun önünde', fon: 'pano', a: 'Kerem', b: 'Nehir', yon: 1, pa: 'zoraki in ense', pb: 'merak in uzat',
    bag: 'Resimler bugün panoya asıldı. Kerem’inki yok. Nehir “Seninki nerede?” diye sordu.', soz: 'Boş ver, önemli değil.',
    dus: [
      { d: 'Üç akşam uğraşmıştım. Keşke o da asılsaydı.', du: ['Hayal kırıklığı'], ip: 'İnsan çok emek verdiği bir şeyi bazen “önemli değil” diyerek küçültür. Böylece içindeki burukluk da küçülsün ister.', ic: ['kirgin in in', 'notr in in', 'serin', 'Nehir konuyu değiştirdi. Kerem çıkana kadar panoya bir daha bakmadı.'], soyle: ['uzgun in gogus', 'sicak in uzat', 'ferah', 'Nehir panoya yeniden baktı. “Öğretmene birlikte soralım mı?” dedi.', 'Üç akşam uğraştım, biraz bozuldum.'] },
      { d: 'İyi ki asılmadı. Herkes bakacaktı.', du: ['Rahatlama', 'Tedirginlik'], ip: 'Göz önünde olmak herkese iyi gelmez. Bu düşünceyle aynı söz, gerçekten hafiflemiş bir sesle söylenir.', ic: ['rahat in in', 'merak in cene', 'ferah', 'Kerem’in omuzları indi. Nehir ise ona nasıl destek olacağını düşünüyordu.'], soyle: ['gulum in ense', 'saskin in in', 'sicak', 'Nehir şaşırdı, sonra başını salladı. “Bana göstersen yeter,” dedi.', 'Aslında asılmasını pek istemiyordum.'] },
      { d: 'Nehir’inki asılmış. Benimki de olsun isterdim.', du: ['Kıskançlık'], ip: 'Arkadaşı için sevinmekle “keşke ben de” demek aynı anda olabilir. Kısa kesmesinin nedeni bu olabilir.', ic: ['zoraki in in', 'saskin in in', 'sis', '“Seninki güzel olmuş,” dedi Kerem. Sesi kısık çıktı, Nehir nedenini anlamadı.'], soyle: ['utanc in ense', 'sevinc in gogus', 'sicak', 'Nehir’in yüzü yumuşadı. “Gölgeleri nasıl yaptığını bana da göstersene,” dedi.', 'Seninki çok güzel. Biraz imrendim.'] }],
    kar: '“Önemli değil” sözü bu düşüncelerin hepsiyle uyuşuyor. Nehir’in duyduğu ise yalnızca söz.' },
  { ad: 'Açılan paket', fon: 'kutlama', on: 'kutlamaOn', a: 'Elif', b: 'Selin', yon: -1, pa: 'gulum in tut', pb: 'merak tut tut', ela: 'kitap',
    bag: 'Elif’in doğum günü. Selin’in getirdiği paketten bir kitap çıktı.', soz: 'Çok güzel! Teşekkür ederim.',
    dus: [
      { d: 'Bu kitap bende var. Şimdi ne desem?', du: ['Kararsızlık'], ip: 'Selin’i üzmemekle doğruyu söylemek arasında kalmış olabilir. Teşekkürü yine de içtendir.', ic: ['kaygi in tut', 'kaygi in cene', 'sis', 'Elif kitabı çabucak rafa koydu. Selin, beğenmedi mi acaba diye düşündü.'], soyle: ['gulum in tut', 'sevinc in gogus', 'sicak', 'Selin güldü. “O zaman birini ben okuyayım, sonra konuşuruz,” dedi.', 'Bunu çok seviyorum, hatta bende de var.'] },
      { d: 'Sevdiğim yazarı unutmamış!', du: ['Minnettarlık', 'Sevinç'], ip: 'Bazen hediyeden çok, birinin seni aklında tutması sevindirir. Söz ile düşünce burada birbirine çok yakın.', ic: ['sevinc in tut', 'rahat in in', 'sicak', 'Elif kitabı elinden bırakmadı. Selin bunu görünce rahatladı.'], soyle: ['heyecan in tut', 'utanc in ense', 'sicak', 'Selin’in yanakları kızardı. Bunu haftalardır aklında tuttuğunu söyledi.', 'Sevdiğim yazarı unutmamışsın!'] },
      { d: 'Herkes bana bakıyor. Yeterince sevinmiş göründüm mü?', du: ['Tedirginlik'], ip: 'Hediyeyi sevse bile bakışların ortasında kalmak onu germiş olabilir. İki his bir arada durabilir.', ic: ['zoraki in tut', 'merak in in', 'pembe', 'Elif gülümsemesini biraz uzun tuttu, sonra su almaya mutfağa gitti.'], soyle: ['utanc in tut', 'sicak in uzat', 'ferah', 'Selin yanına sokuldu. “Ben de öyle oluyorum,” diye fısıldadı.', 'Herkes bakınca ne diyeceğimi şaşırıyorum.'] }],
    kar: 'Teşekkür her karede aynı. Selin’in kafasındaki soru işareti ise düşünce söylenince azaldı.' },
  { ad: 'Servisteki koltuk', fon: 'servis', on: 'servisOn', a: 'Umut', b: 'Baran', yon: 1, pa: 'notr in in', pb: 'gulum in hava',
    bag: 'Baran her gün Umut’un yanına oturur. Bugün “Can’ın yanına otursam olur mu?” dedi.', soz: 'Olur, nereye istersen otur.',
    dus: [
      { d: 'Bir şeye mi kırıldı acaba?', du: ['Kaygı'], ip: 'Alışılmış bir şey değişince insan nedenini kendinde arayabilir. Oysa neden bambaşka olabilir.', ic: ['kaygi in cene', 'gulum in in', 'sis', 'Umut yol boyunca dünkü konuşmalarını baştan düşündü. Baran’ın bundan haberi olmadı.'], soyle: ['kaygi in uzat', 'saskin in gogus', 'ferah', 'Baran şaşırdı. “Yok canım, Can’a ödevi soracağım,” dedi.', 'Olur. Sana bir şey mi yaptım?'] },
      { d: 'Pencere kenarında biraz uyurum. Oh!', du: ['Rahatlama'], ip: 'Yalnız kalmak her zaman yalnızlık değildir. Bazen iyi bir moladır.', ic: ['rahat in in', 'gulum in in', 'ferah', 'Umut başını cama yasladı. Baran dönüp baktığında çoktan uyumuştu.'], soyle: ['gulum in hava', 'sevinc in uzat', 'sicak', 'Baran güldü. “İneceğimiz yerde seni uyandırırım,” dedi.', 'İyi oldu, ben de biraz uyuyacaktım.'] },
      { d: 'Yol tek başına çok uzun gelecek.', du: ['Yalnızlık'], ip: '“Olur” demek, içinden de öyle gelmek anlamına gelmeyebilir. Bunu yüzünden okumak zor, çünkü sesi sakin.', ic: ['uzgun in in', 'gulum in in', 'serin', 'Umut kulaklığını taktı ama müzik açmadı. Baran onun keyfi yerinde sandı.'], soyle: ['gulum in uzat', 'gulum in gogus', 'sicak', 'Baran hemen “Otururum,” dedi. Yol yine uzundu ama Umut’un içi hafifledi.', 'Olur. Yarın yanıma oturur musun?'] }],
    kar: 'Baran’ın elinde yalnızca “olur” sözü var. Gerisini tahmin etmesi gerekiyor.' },
  { ad: 'Penaltıdan sonra', fon: 'saha', a: 'Defne', b: 'Asya', yon: -1, pa: 'kirgin in bel', pb: 'merak in in', elb: 'top',
    bag: 'Maç bitti. Defne son penaltıyı kaçırmıştı. Asya yanına geldi.', soz: 'Zaten top çok kaygandı.',
    dus: [
      { d: 'Takım benim yüzümden yenildi.', du: ['Suçluluk'], ip: 'İnsan ağır gelen bir şeyi kendine yüklerken dışarıya bir neden gösterebilir. Bir maçta sonuç tek vuruştan çıkmaz.', ic: ['uzgun in in', 'merak in in', 'serin', 'Defne sahadan en son çıktı. Kimse ona kızgın değildi ama bunu bilmiyordu.'], soyle: ['uzgun in gogus', 'sicak in in', 'ferah', '“Ben de ilk yarıda boş kaleye atamadım,” dedi Asya. Bir süre yan yana oturdular.', 'Kaçırdım diye içim sıkılıyor.'] },
      { d: 'Ağlarsam ne derim?', du: ['Utanç', 'Üzüntü'], ip: 'Topu konuşmak, gözlerinin dolduğunu konuşmaktan kolay gelmiş olabilir. Ağlamak da gizlenecek bir şey değil.', ic: ['utanc in alin', 'merak in in', 'pembe', 'Defne terini siler gibi yapıp yüzünü sakladı. Asya ne yapacağını bilemedi.'], soyle: ['uzgun in in', 'sicak in in', 'ferah', 'Asya su şişesini yanına bıraktı. “Kenardayım, istersen gel,” dedi.', 'Biraz yalnız kalsam iyi olacak.'] },
      { d: 'Kaleci onu nasıl çıkardı, hâlâ aklım almıyor!', du: ['Hayret', 'Hayranlık'], ip: 'Kaybetmiş olsa da aklı güzel bir ana takılmış olabilir. Kaçırınca mutlaka yıkılmış olması gerekmez.', ic: ['dalgin in cene', 'kaygi in in', 'sis', 'Defne vuruşu aklında yeniden oynattı. Asya onun dalgınlığını üzüntü sandı.'], soyle: ['heyecan hava hava', 'sevinc in in', 'sicak', '“Gördüm!” dedi Asya. Otobüse kadar o kurtarışı konuştular.', 'Kaleci bir uçtu, gördün mü?'] }],
    kar: 'Kaygan top gerçek bir neden olabilir. Yanında başka bir düşünce de durabilir.' },
  { ad: 'Çorba soğurken', fon: 'mutfak', on: 'mutfakOn', a: 'Mert', b: 'Annesi', yon: 1, pa: 'notr in in', pb: 'gulum in in',
    bag: 'Akşam yemeği. Annesi “Okul nasıldı?” diye sordu.', soz: 'İyiydi.',
    dus: [
      { d: 'Sonunda evdeyim. Biraz susup oturmak ne güzel.', du: ['Rahatlama'], ip: 'Kısa yanıt her zaman bir şey saklamak değildir. Bazen gün yeterince konuşmayla geçmiştir.', ic: ['rahat in in', 'sicak in in', 'ferah', 'Annesi üstelemedi. Yemek, radyonun ve kaşıkların sesiyle geçti.'], soyle: ['gulum in in', 'gulum in in', 'ferah', '“Olur,” dedi annesi. Çay demlenirken Mert kendiliğinden anlatmaya başladı.', 'İyiydi. Önce biraz dinleneyim.'] },
      { d: 'Sunumda sesim titredi. Anlatsam mı?', du: ['Utanç', 'Kararsızlık'], ip: '“İyiydi” sözü bazen bir kapı aralığıdır. Söyleyen, anlatıp anlatmamayı tartıyor olabilir.', ic: ['utanc in cene', 'merak in in', 'pembe', 'Mert çorbasını karıştırıp durdu. Annesi baktı ama bir şey soramadı.'], soyle: ['utanc in ense', 'sicak in gogus', 'ferah', 'Annesi kaşığını bıraktı. “Sonra ne oldu?” diye sordu ve dinledi.', 'Sunumda sesim titredi.'] },
      { d: 'Takıma seçildim! Babam da gelsin, öyle söyleyeceğim.', du: ['Heyecan', 'Gurur'], ip: 'Saklanan şey güzel bir haber de olabilir. İçinde kalan her şey üzüntü değildir.', ic: ['heyecan in in', 'merak in cene', 'sicak', 'Mert’in dizi masanın altında durmadan oynuyordu. Annesi gülümsemesini fark etti.'], soyle: ['heyecan in hava', 'sevinc in gogus', 'sicak', 'Annesi sır tutacağına söz verdi. Kapı çalınana dek ikisi de saate baktı.', 'Bir haberim var, babam gelince söyleyeceğim!'] }],
    kar: 'Tek sözcüklük bir yanıtın ardına çok farklı günler sığabiliyor.' },
  { ad: 'İlk teneffüs', fon: 'teneffus', on: 'siraOn', a: 'Berfin', b: 'Zeynep', yon: 1, pa: 'notr tut tut', pb: 'gulum in uzat', ela: 'acikkitap',
    bag: 'Berfin’in yeni okulundaki ilk günü. Zeynep onu bahçeye çağırdı.', soz: 'Ben burada iyiyim.',
    dus: [
      { d: 'Kimsenin adını bilmiyorum. Ya susup kalırsam?', du: ['Tedirginlik'], ip: 'Çağrılmak hoşuna gitmiş olsa da kalabalığa ilk adım zor gelebilir. “İyiyim” burada biraz zaman istemek olabilir.', ic: ['kaygi tut tut', 'notr in in', 'sis', 'Zeynep “Peki,” deyip çıktı. Berfin pencereden onları izledi.'], soyle: ['utanc tut tut', 'sicak in gogus', 'ferah', 'Zeynep yanına oturdu. “O zaman önce ikimiz tanışalım,” dedi.', 'Kimseyi tanımıyorum, çekiniyorum.'] },
      { d: 'Eski okulumda şimdi ip atlıyorlardır.', du: ['Özlem'], ip: 'Bedeni yeni sınıfta, aklı eski bahçede olabilir. Yeni bir yere alışırken eskisini özlemek çok olağan.', ic: ['dalgin tut tut', 'merak in in', 'serin', 'Berfin defterinin arkasına eski arkadaşlarının adlarını yazdı.'], soyle: ['uzgun tut tut', 'merak in in', 'ferah', '“Orada teneffüste ne yapardınız?” dedi Zeynep. Berfin uzun uzun anlattı.', 'Bugün eski okulumu özledim.'] },
      { d: 'Kitabın en heyecanlı yerindeyim!', du: ['Merak', 'Heyecan'], ip: 'Belki gerçekten iyidir ve yalnızca bölümün sonunu merak ediyordur. Yalnız oturan herkes üzgün olmaz.', ic: ['heyecan tut tut', 'uzgun in in', 'sicak', 'Berfin iki sayfa daha okudu. Zeynep ise onu istemeden kırdığını sandı.'], soyle: ['gulum tut tut', 'gulum in hava', 'sicak', '“Çeşmenin oradayız,” dedi Zeynep. Berfin bölümü bitirip yanlarına gitti.', 'Kitabın en güzel yerindeyim, sonra geleyim mi?'] }],
    kar: 'Zeynep’in elinde yalnızca “iyiyim” sözü var. Altında çekinme de olabilir, özlem de, güzel bir kitap da.' },
  { ad: 'Kuruyan kalem', fon: 'koridor', a: 'Ece', b: 'Deniz', yon: -1, pa: 'notr in tut', pb: 'utanc in tut', ela: 'kalemler', elb: 'kalem',
    bag: 'Deniz ödünç aldığı kalemleri geri getirdi. “Biri kurumuş, kusura bakma,” dedi.', soz: 'Sorun değil.',
    dus: [
      { d: 'Harçlığımı biriktirip almıştım onları.', du: ['Üzüntü', 'Öfke'], ip: 'Kızdığını söylemek arkadaşlığı bozar diye korkmuş olabilir. Oysa kırıcı olmadan da söylenebilir.', ic: ['kizgin in tut', 'kaygi in in', 'kizil', 'Ece kutuyu çantasına biraz sert koydu. Deniz de o gün bir daha konuşamadı.'], soyle: ['kirgin in tut', 'saskin in gogus', 'serin', 'Deniz’in yüzü değişti. “Bilmiyordum. Yenisini alırım,” dedi.', 'Onları para biriktirip almıştım, canım sıkıldı.'] },
      { d: 'Saklamadı, gelip söyledi. Bu hoşuma gitti.', du: ['Minnettarlık'], ip: 'Kalemden çok, Deniz’in açık davranması önemli gelmiş olabilir. O zaman söz ile düşünce aynı yöne bakar.', ic: ['sicak in tut', 'utanc in ense', 'ferah', 'Ece gülümsedi. Deniz yine de bütün ders mahcup durdu.'], soyle: ['gulum in tut', 'rahat in in', 'sicak', 'Deniz derin bir nefes aldı. Kalemleri renk sırasına birlikte dizdiler.', 'Sorun değil. İyi ki söyledin.'] },
      { d: 'Bir daha isterse ne diyeceğim?', du: ['Kararsızlık', 'Tedirginlik'], ip: 'Bugünü affetmiş, ama yarını düşünüyor olabilir. Sınır koymak kızmak demek değildir.', ic: ['dalgin in tut', 'gulum in in', 'sis', 'Ertesi hafta Deniz yine istedi. Ece “Evde kaldı,” dedi, oysa kutu çantasındaydı.'], soyle: ['notr in tut', 'gulum in hava', 'ferah', '“Tabii,” dedi Deniz. Kapağı “çıt” diye ses gelene kadar bastırdı.', 'Bir dahakine kapakları sıkı kapatır mısın?'] }],
    kar: 'Ece’nin söylemedikleri Deniz’e başka başka biçimlerde ulaştı: sert bir hareket, bir gülümseme, bir bahane.' },
  { ad: 'Bayram dönüşü', fon: 'kapi', on: 'kapiOn', a: 'Dedesi', b: 'Asya', bk: 'AsyaK', yon: 1, pa: 'gulum in hava', pb: 'merak in in',
    bag: 'Bayram bitti, Asyalar yola çıkıyor. Asya “Tek başına sıkılmaz mısın dede?” diye sordu.', soz: 'Siz gidin, ben alışığım.',
    dus: [
      { d: 'Ev birazdan çok sessiz olacak.', du: ['Yalnızlık', 'Özlem'], ip: 'Büyükler de sevdiklerinin aklı kalmasın diye duygusunu saklayabilir. “Alışığım” her zaman “zor değil” demek değildir.', ic: ['uzgun in hava', 'gulum in hava', 'serin', 'Dedesi, araba köşeyi dönene kadar kapıda kaldı. Asya onu göremedi.'], soyle: ['uzgun in gogus', 'sicak in gogus', 'ferah', '“Akşam seni görüntülü arayayım,” dedi Asya. Dedesi hemen “Kaçta?” diye sordu.', 'Siz gidince ev çok sessiz oluyor.'] },
      { d: 'Koltuğuma kavuşayım, bacaklarım yoruldu.', du: ['Rahatlama'], ip: 'Sevdiklerini ağırlamak hem güzel hem yorucu olabilir. İkisi birbirini silmez.', ic: ['rahat in in', 'kaygi in in', 'ferah', 'Dedesi terliklerini giyip gazetesini açtı. Asya ise yol boyunca onu merak etti.'], soyle: ['gulum in bel', 'sevinc in in', 'sicak', 'Asya güldü. “Biz de seni çok koşturduk,” dedi. Kimse darılmadı.', 'Çok güzeldi, ama dinlenmem de lazım.'] },
      { d: 'Bavulunu bile kendi taşıyor. Ne çabuk büyüdü!', du: ['Gurur', 'Şefkat'], ip: 'Vedalarda insanın aklından yalnızca ayrılık geçmez. Bazen karşısındakine hayran hayran bakar.', ic: ['sicak in uzat', 'gulum in in', 'sicak', 'Dedesi Asya’nın atkısını düzeltti. Asya nedenini sormadı ama hoşuna gitti.'], soyle: ['sicak in uzat', 'sevinc in hava', 'sicak', 'Asya bavulu havaya kaldırıp gösterdi. Dedesinin gözleri parladı.', 'Bavulunu artık kendin taşıyorsun!'] }],
    kar: 'Aynı veda sözü hüzünlü de olabilir, yorgun da, gururlu da. Birkaçı bir arada da olabilir.' },
  { ad: 'Grup ödevi', fon: 'kitaplik', on: 'masaOn', a: 'Baran', b: 'Defne', yon: -1, pa: 'notr in in', pb: 'merak in cene',
    bag: 'Ödevin planı yapılıyor. Defne “Nereden başlayalım?” diye sordu.', soz: 'Sen nasıl istersen.',
    dus: [
      { d: 'Fikrimi söylesem gülerler mi?', du: ['Tedirginlik'], ip: 'Sözü karşısındakine bırakmak, kendini korumanın bir yolu olabilir. Dışarıdan ilgisizlik gibi görünür.', ic: ['kaygi in in', 'notr in in', 'sis', 'Defne planı tek başına yazdı. Baran’ın defterinde kimsenin görmediği bir çizim kaldı.'], soyle: ['utanc in hava', 'gulum in uzat', 'sicak', 'Defne kalemi ona uzattı. “Çiz bakalım, nasıl bir şey?” dedi.', 'Bir fikrim var ama biraz tuhaf.'] },
      { d: 'Defne bu işi çok iyi yapıyor.', du: ['Hayranlık'], ip: 'Bu düşünceyle söz bir güven işareti olur. Ama söylenmeyince Defne bunu bilemez.', ic: ['gulum in cene', 'kirgin in in', 'sis', 'Baran söyleneni yaptı. Defne ise onun ilgilenmediğini düşündü.'], soyle: ['gulum in uzat', 'sevinc in gogus', 'sicak', 'Defne güldü. İş bir dakikada ikiye bölündü.', 'Sen çok iyi planlıyorsun. Ben de çizerim.'] },
      { d: 'Geçen sefer beni dinlemediler. Uğraşmam.', du: ['Öfke', 'Hayal kırıklığı'], ip: 'Eski bir kırgınlık bugünkü söze karışabilir. Sesi düzse bile kolları başka bir şey anlatabilir.', ic: ['kizgin kavus', 'saskin in in', 'kizil', 'Baran arkasına yaslandı. Kararları Defne tek başına aldı, ikisi de keyifsizdi.'], soyle: ['kizgin in gogus', 'uzgun in in', 'serin', 'Defne önce karşı çıkacak oldu, sonra durdu. “Bu kez seninle başlayalım,” dedi.', 'Geçen sefer beni dinlemediniz, kızdım.'] }],
    kar: '“Sen nasıl istersen” çekingenlik de olabilir, güven de, kırgınlık da. Sormadan ayırmak zor.' },
  { ad: 'Parktaki köpek', fon: 'park', on: 'kopekOn', a: 'Yusuf', b: 'Can', yon: 1, pa: 'zoraki in acik', pb: 'gulum in in',
    bag: 'Can köpeğini parka getirdi. “Sevmek ister misin?” dedi.', soz: 'Yok, ellerim kirli.',
    dus: [
      { d: 'Ya birden havlarsa?', du: ['Kaygı'], ip: 'Çekindiğini söylemek yerine küçük bir bahane bulmak çok yaygındır. Köpekten çekinmek ayıp değil.', ic: ['kaygi in gogus', 'gulum in in', 'sis', 'Yusuf bir adım geri çekildi. Can fark etmeyip köpeği ona doğru yaklaştırdı.'], soyle: ['utanc in ense', 'sicak in uzat', 'ferah', 'Can köpeği yanına oturttu. “Uzaktan da tanışabilirsiniz,” dedi.', 'Köpeklerden biraz çekiniyorum.'] },
      { d: 'Bizim Pamuk’a ne çok benziyor.', du: ['Özlem', 'Üzüntü'], ip: 'Bir benzerlik eski bir anıyı getirebilir. O zaman elini uzatmak zor gelir.', ic: ['uzgun in in', 'merak in in', 'serin', 'Yusuf köpeğin kulaklarına uzun uzun baktı, sonra başını çevirdi.'], soyle: ['uzgun in gogus', 'sicak in in', 'ferah', 'Can bir şey demedi, yanında yer açtı. Köpek ikisinin arasına oturdu.', 'Eski köpeğimize benziyor. Onu özledim.'] },
      { d: 'Az önce pamuk şeker yedim, tüyüne yapışır!', du: ['Şefkat'], ip: 'Bazen söylenen ile düşünülen aynıdır. Her sözün altında gizli bir şey aramak gerekmez.', ic: ['kaygi hava hava', 'merak in in', 'pembe', 'Yusuf ellerini havada tuttu. Can onun köpekten korktuğunu sandı.'], soyle: ['sevinc hava hava', 'sevinc in uzat', 'sicak', 'Can çeşmeyi gösterdi. Yusuf ellerini yıkayıp koşarak döndü.', 'Elim şekerli, tüyüne bulaşmasın!'] }],
    kar: 'Söz bir bahane de olabilir, düpedüz gerçek de. Merak ediyorsan sormak bir yoldur.' },
  { ad: 'Sınav kâğıdı', fon: 'koridor', a: 'Selin', b: 'Nehir', yon: -1, pa: 'notr in gogus', pb: 'merak in in',
    bag: 'Matematik kâğıtları dağıtıldı. Selin kâğıdını hemen ikiye katladı. Nehir “Seninki nasıl?” diye sordu.', soz: 'Fena değil.',
    dus: [
      { d: 'O kadar çalıştım, yine de istediğim olmadı.', du: ['Hayal kırıklığı', 'Üzüntü'], ip: 'Emek verip beklediğini alamamak insanın içini burkar. “Fena değil” demek konuyu kapatmanın kısa yolu olabilir.', ic: ['uzgun in in', 'notr in in', 'serin', 'Selin kâğıdı defterinin arasına koydu. Nehir üstelemedi, konu orada kaldı.'], soyle: ['uzgun in gogus', 'sicak in uzat', 'ferah', '“Şu soruyu ben de yapamadım,” dedi Nehir. “Teneffüste birlikte bakalım mı?”', 'Çok çalışmıştım, beklediğim gibi olmadı.'] },
      { d: 'İlk kez bu kadar iyi yaptım! Söylesem övünmüş olur muyum?', du: ['Gurur', 'Kararsızlık'], ip: 'İnsan sevincini de saklayabilir. Karşısındaki üzülür ya da yanlış anlar diye çekinebilir.', ic: ['zoraki in in', 'kaygi in cene', 'pembe', 'Selin gülümsemesini tutmaya çalıştı. Nehir onun notunu kötü sandı.'], soyle: ['heyecan in hava', 'sevinc in gogus', 'sicak', '“Emeğinin karşılığı!” dedi Nehir. Selin’in sevinci paylaşınca büyüdü.', 'Aslında ilk kez bu kadar iyi yaptım!'] },
      { d: 'Nehir’in notu düşükse onu üzmek istemem.', du: ['Şefkat', 'Tedirginlik'], ip: 'Kısa yanıt bazen karşıdakini korumak içindir. Ama söylenmeyince bu incelik görünmez.', ic: ['dalgin in in', 'kirgin in in', 'sis', 'Selin başka bir şey demedi. Nehir, benimle paylaşmak istemiyor, diye düşündü.'], soyle: ['merak in uzat', 'gulum in gogus', 'ferah', 'Nehir güldü. “Benimki de fena değil. Yanlışlara birlikte bakalım,” dedi.', 'Önce sen söyle, seninki nasıl geçti?'] }],
    kar: '“Fena değil” üzüntüyü de saklayabiliyor, sevinci de. Nehir hangisi olduğunu yalnızca sözden çıkaramaz.' },
  { ad: 'Hafta sonu planı', fon: 'park', a: 'Zeynep', b: 'Ece', yon: 1, pa: 'notr in in', pb: 'gulum in acik',
    bag: 'Ece cumartesi sinemaya gidecekleri sayıyordu. Zeynep’e dönüp “Sen de gelir misin?” dedi.', soz: 'Bakarım, belli olmaz.',
    dus: [
      { d: 'Bu hafta harçlığım yetmez. Bunu nasıl söylerim?', du: ['Utanç'], ip: 'Parayla ilgili konuları söylemek zor gelebilir. Belirsiz bir yanıt, açıklama yapmaktan kurtarır.', ic: ['utanc in ense', 'merak in in', 'pembe', '“Haber verirsin,” dedi Ece. Zeynep cumartesi evde kaldı, Ece nedenini bilemedi.'], soyle: ['utanc in gogus', 'sicak in uzat', 'ferah', 'Ece biraz düşündü. “O zaman parkta buluşalım, bisikletleri getiririz,” dedi.', 'Bu hafta harçlığım yetmeyebilir.'] },
      { d: 'Beni en son sordu. Sonradan mı aklına geldim?', du: ['Hayal kırıklığı', 'Üzüntü'], ip: 'En son çağrılmak insana “yedek” gibi hissettirebilir. Belki de Ece yalnızca sırayla soruyordu.', ic: ['kirgin kavus', 'saskin in in', 'sis', 'Zeynep kollarını kavuşturdu. Ece onun gelmek istemediğini düşündü.'], soyle: ['kirgin in gogus', 'saskin in gogus', 'ferah', '“Listeye ilk seni yazmıştım, bak,” dedi Ece ve defterini gösterdi.', 'Beni en son sordun, biraz bozuldum.'] },
      { d: 'Cumartesi kuzenim geliyor. İkisine de yetişir miyim?', du: ['Kararsızlık', 'Heyecan'], ip: 'Belirsiz bir yanıt bazen tam da göründüğü gibidir: Karar gerçekten belli değildir.', ic: ['dalgin in cene', 'uzgun in in', 'sis', 'Zeynep saatleri aklında hesaplayıp durdu. Ece ise yanıtı “hayır” saydı.'], soyle: ['gulum in acik', 'sevinc in hava', 'sicak', '“Kuzenini de getir!” dedi Ece. Zeynep’in hesabı bir anda kolaylaştı.', 'Kuzenim geliyor, saatine göre gelirim.'] }],
    kar: '“Bakarım” sözü çekinmeyi de taşıyabiliyor, kırgınlığı da, gerçek bir kararsızlığı da.' }
];
// Kendi yazdığı düşünce için yüz seçenekleri: ad, yüz, hava
var YUZSEC = [['Sakin', 'rahat', 'ferah'], ['Neşeli', 'sevinc', 'sicak'], ['Üzgün', 'uzgun', 'serin'], ['Kızgın', 'kizgin', 'kizil'], ['Endişeli', 'kaygi', 'sis'], ['Mahcup', 'utanc', 'pembe']];

/* ---------- Kareler ---------- */
var CERCEVE = ['M5 5H395L377 335H5z', 'M23 5H395V335H5z'];
function kare(no, ic, etiket) { return '<svg viewBox="0 0 400 340" role="img" aria-label="' + kacir(etiket) + '"><defs><clipPath id="ib-kes' + no + '"><path d="' + CERCEVE[no] + '"/></clipPath></defs><g clip-path="url(#ib-kes' + no + ')">' + ic + '</g>' + yol(CERCEVE[no], 0, 6) + '</svg>'; }
function kime(ad) { return KIM[ad]; }
function ikili(s, pa, pb, cam) { // cam: [ölçek, baş y, yanlardan uzaklık]
  var xa = s.yon > 0 ? cam[2] : G - cam[2], xb = G - xa, buyuk = function (n) { return n === 'Annesi' || n === 'Dedesi' ? 1.06 : 1; };
  return kisi(kime(s.bk || s.b), pb, xb, cam[1] + 4, cam[0] * buyuk(s.b), -s.yon, NESNE[s.elb]) + kisi(kime(s.a), pa, xa, cam[1], cam[0] * buyuk(s.a), s.yon, NESNE[s.ela]);
}
var KIMDER = { Annesi: 'annesi', Dedesi: 'dedesi' };
function ilkKare(s, dusunce) {
  var xa = s.yon > 0 ? 104 : 296, xs = s.yon > 0 ? 296 : 104;
  return kare(0, FON[s.fon]() + ikili(s, s.pa, s.pb, [.92, 222, 104]) + (s.on ? FON[s.on]() : '') + konusma(s.soz, xs, 16, 142, xa + s.yon * 42, 214) + bulut(dusunce, xa - s.yon * 4, 152, 150, xa - s.yon * 8, 178), s.a + ' “' + s.soz + '” diyor. ' + (dusunce ? 'Aklından geçen: ' + dusunce : 'Düşünce baloncuğu boş.'));
}
function sonKare(s, k, soylendi) { // k: [pa, pb, hava, yazı, söz]
  var h = HAVA[k[2]], xa = s.yon > 0 ? 112 : 288, on = s.on ? FON[s.on]() : '', ic = kutu(0, 0, G, Y, h[0], 0, 0) + h[2]() + noktalar(190, Y, h[1], .45);
  if (soylendi) ic += ikili(s, k[0], k[1], [1, 204, 112]) + on + konusma(k[4], 200, 16, 300, xa + s.yon * 44, 190);
  else ic += grup('translate(-64 -92) scale(1.32)', ikili(s, k[0], k[1], [.98, 196, 116]) + on) + bulut('', s.yon > 0 ? 232 : 168, 78, 100, xa + s.yon * 34, 98);
  return kare(1, ic, soylendi ? s.a + ' düşüncesini söylüyor: “' + k[4] + '” ' + k[3] : k[3]);
}
function taslak(s) { return kare(1, ikili(s, s.pa, s.pb, [1, 200, 112]) + (s.on ? FON[s.on]() : ''), 'Sonraki kare henüz çizilmedi.').replace(/fill="(#|rgba)[^"]*"/g, 'fill="#fbf5e6"').replace(/stroke="(#|rgba)[^"]*"/g, 'stroke="#a8bccb"').replace(/stroke-width="(19.5|19.500)"/g, 'stroke-width="20" style="stroke:#fbf5e6"').replace(new RegExp('stroke="#a8bccb" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>'), 'stroke="' + INK + '" stroke-width="6" stroke-dasharray="14 12"/></svg>'); }

var KAPAK = '<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">' + duz('M0 0H168L146 180H0z', '#f8cf79') + duz('M168 0H320V180H146z', '#a9c6da') + grup('scale(.8)', noktalar(120, 230, '#e58f3f', .4)) + duz('M168 0H320V180H146z', '#a9c6da') + ciz(kez(12, function (i) { return 'M' + (170 + i * 14) + ' ' + (6 + i * 29 % 40) + 'v' + (24 + i * 31 % 40); }), '#83a9c4', 2.500) +
  kisi(KIM.Umut, 'zoraki in ense', 82, 122, .74, 1) + kisi(KIM.Umut, 'uzgun in gogus', 232, 128, .74, 1) +
  ikiKat(['<rect x="92" y="14" width="66" height="44" rx="18"/>', '<path d="M100 48L108 82L122 52z"/>'], '#fff', 5) + ciz('M108 30h34M108 42h20', '#8d879a', 4) +
  ikiKat(['<rect x="232" y="16" width="66" height="50" rx="18"/>'].concat([[238, 24, 12], [258, 16, 13], [280, 18, 13], [298, 30, 12], [300, 48, 12], [284, 62, 13], [262, 66, 12], [240, 58, 13], [230, 42, 12], [256, 88, 5], [250, 98, 3.4]].map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '"/>'; })), '#eef4ff', 5) +
  ciz('M250 50q-9-1-8-9t10-7q5-10 16-6t9 11q9 1 7 8t-9 3z', '#5f7fa8', 3) + ciz('M256 58l-3 6M266 58l-3 6M276 58l-3 6', '#5f7fa8', 3) + ciz('M168 0L146 180', INK, 9) + ciz('M168 0L146 180', KREM, 4) + '</svg>';

DO.atolye.ekle({
  id: 'iki-baloncuk', ad: 'İki Baloncuk', oda: 'anla', ikon: 'message-circle', sure: '4 dk', sira: 1, kapak: KAPAK,
  ozet: 'Söylenen söz belli. Düşünceyi sen seç, sonraki kare çizilsin.',
  kur: function (kok, a) {
    var el = a.el, v = a.yukle(null) || {}, bak = v.bak || {}, kendi = v.kendi || {}, no = SAHNE[v.no] ? v.no : 0, secili = -1, soylendi = false, soylenen = {};
    var KENDI = 3; // dördüncü baloncuk: kendi yazdığı
    kok.innerHTML = '<p class="giris">Kimin ne dediği belli. Aklından ne geçtiğini ise dışarıdan göremeyiz. Bir düşünce seç, bulut dolsun. Sonra aynı düşünce içinde kalınca ve söylenince ne olduğuna bak.</p>' +
      '<div class="ib-sayfa"><header><h3 tabindex="-1"></h3><p class="ib-bag"></p></header><div class="ib-sutun"><div class="ib-kare" data-k="0"></div><p class="ib-soru" id="ib-soru"></p><div class="ib-dusler" role="group" aria-labelledby="ib-soru"></div><div class="ib-kendi" hidden></div></div>' +
      '<div class="ib-sutun ib-sag"><div class="ib-kare" data-k="1"></div><div class="ib-sonra"></div></div><p class="ib-kar" hidden></p></div><p class="gizli-metin" role="status"></p><div class="at-dugmeler ib-alt"></div><nav class="ib-serit" aria-label="Sahneler"></nav>';
    var q = function (s) { return kok.querySelector(s); }, K1 = q('[data-k="0"]'), K2 = q('[data-k="1"]'), dusler = q('.ib-dusler'), sonra = q('.ib-sonra'), kendiK = q('.ib-kendi'), kar = q('.ib-kar'), serit = q('.ib-serit'), alt = q('.ib-alt'), durum = q('[role=status]');
    function sakla() { a.kaydet({ no: no, bak: bak, kendi: kendi }); }
    function denenen() { return bak[no] || []; }
    function kendiKare() { var s = SAHNE[no], k = kendi[no], y = YUZSEC[k.y] || YUZSEC[0], b = KIMDER[s.b] || s.b; return { d: k.m, du: [], ip: '', ic: [y[1] + ' ' + s.pa.split(' ').slice(1).join(' '), s.pb, y[2], 'Bu kareyi sen çizdin. ' + s.a + ' bunu içinde tutarsa sence ' + b + ' ne anlar?'], soyle: [y[1] + ' in ' + (s.ela ? 'tut' : 'gogus'), 'merak in in', y[2], 'Düşünce söze döküldü. Sence ' + b + ' nasıl karşılık verir?', k.m] }; }
    function dus() { return secili === KENDI ? kendiKare() : SAHNE[no].dus[secili]; }

    function kareler(yeni) {
      var s = SAHNE[no], d = secili < 0 ? null : dus(), k = d && (soylendi ? d.soyle : d.ic); K1.innerHTML = ilkKare(s, d && d.d); K2.innerHTML = d ? sonKare(s, k, soylendi) : taslak(s);
      if (yeni && !a.sakin) { K2.classList.remove('ib-yeni'); void K2.offsetWidth; K2.classList.add('ib-yeni'); }
    }
    function sonraCiz() {
      if (secili < 0) { sonra.replaceChildren(el('p', { class: 'ib-bekle' }, 'Sonraki kare, seçtiğin düşünceye göre çizilecek.')); return; }
      var s = SAHNE[no], d = dus(), yaz = el('p', { class: 'ib-yazi' }, (soylendi ? d.soyle : d.ic)[3]), tur = el('fieldset', { class: 'ib-tur' }, [el('legend', { class: 'gizli-metin' }, 'Bu düşünce ne olsun?')].concat([['İçinde kalırsa', false], ['Söylerse', true]].map(function (t) {
        return el('label', {}, [el('input', { type: 'radio', name: 'ib-tur', checked: soylendi === t[1], onchange: function () { soylendi = t[1]; if (soylendi) { soylenen[no + '-' + secili] = 1; dene.hidden = true; } kareler(true); yaz.textContent = (soylendi ? d.soyle : d.ic)[3]; durum.textContent = (soylendi ? s.a + ' düşüncesini söyledi: “' + d.soyle[4] + '” ' : 'Düşünce içinde kaldı. ') + yaz.textContent; } }), el('span', {}, t[0])]);
      }))), dene = el('p', { class: 'ib-dene', hidden: soylenen[no + '-' + secili] ? '' : null }, [a.ikon('arrow-up'), 'Şimdi “Söylerse”yi seç. Aynı düşünce söze dökülünce kare nasıl değişiyor?']);
      sonra.replaceChildren(tur, dene, yaz);
      if (d.ip) sonra.append(el('div', { class: 'ib-ip' }, [el('p', {}, d.ip), el('div', { class: 'ib-duygu' }, [el('span', { class: 'kucuk' }, d.du.length > 1 ? 'Akla gelen duygular:' : 'Akla gelen duygu:')].concat(d.du.map(a.duygu)))]));
    }
    function duslerCiz() {
      var s = SAHNE[no]; var kac = denenen().filter(function (i) { return i !== KENDI; }).length; q('.ib-soru').replaceChildren(s.a + ' o sırada ne düşünüyor olabilir? ', el('small', {}, kac ? (kac < 3 ? '3 düşünceden ' + kac + '’' + (kac === 1 ? 'ini' : 'sini') + ' denedin. Bir başkasını da dene.' : 'Üçünü de denedin.') : 'Birini seç.'));
      dusler.replaceChildren.apply(dusler, s.dus.map(function (d, i) { return dugme(i, d.d); }).concat(dugme(KENDI, kendi[no] ? kendi[no].m : 'Kendim yazayım')));
    }
    function dugme(i, m) {
      var isaret = i === secili ? 'Balonda' : denenen().indexOf(i) >= 0 ? 'Denedin' : '', kalem = i === KENDI;
      return el('button', { type: 'button', class: 'ib-dus' + (kalem ? ' ib-yazan' : ''), 'aria-pressed': kalem && !kendi[no] ? null : String(i === secili), 'aria-expanded': kalem ? String(!kendiK.hidden) : null, onclick: function () { if (kalem) yazAc(); else sec(i); } }, [kalem ? a.ikon('pencil-line') : null, el('span', {}, m), isaret ? el('small', {}, isaret) : null]);
    }
    function odakDus(i) { var b = dusler.children[i]; if (b) b.focus({ preventScroll: true }); }
    function sec(i) {
      secili = i; soylendi = false; var l = denenen().slice(); if (l.indexOf(i) < 0) l.push(i); bak[no] = l; if (i !== KENDI) kendiK.hidden = true; var eski = kok.querySelector('.at-bitis'); if (eski) eski.remove();
      sakla(); duslerCiz(); odakDus(i); kareler(true); sonraCiz(); karCiz(); altCiz(); seritCiz(); durum.textContent = 'Baloncuk doldu. Sonraki kare: ' + dus().ic[3];
      if (kok.clientWidth < 700) a.sonra(function () { K2.scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' }); }, 650);
    }
    function karCiz() { kar.hidden = denenen().length < 2; kar.textContent = SAHNE[no].kar; }
    /* Kendi düşüncesini yazma */
    function yazAc() {
      var acik = !kendiK.hidden; if (acik) { kendiK.hidden = true; duslerCiz(); odakDus(KENDI); return; }
      var s = SAHNE[no], k = kendi[no] || { m: '', y: 0 }, y = k.y, kisiK = kime(s.a);
      var alan = el('textarea', { class: 'alan', id: 'ib-metin', rows: '2', maxlength: '70' }); alan.value = k.m; alan.setAttribute('aria-describedby', 'ib-kalan');
      var kalan = el('p', { class: 'kucuk soluk ib-kalan', id: 'ib-kalan' }); function say() { kalan.textContent = 'Kısa tut, balona sığsın: ' + (70 - alan.value.length) + ' harf kaldı.'; } say(); alan.addEventListener('input', say);
      var yuzler = el('fieldset', { class: 'ib-yuzler' }, [el('legend', {}, 'Bu düşünceyle yüzü nasıl olur?')].concat(YUZSEC.map(function (t, i) { return el('label', {}, [el('input', { type: 'radio', name: 'ib-yuz', checked: i === y, onchange: function () { y = i; } }), el('span', { html: '<svg viewBox="-46 -58 96 106" aria-hidden="true">' + grup('scale(' + s.yon + ' 1)', kisi(kisiK, t[1], s.yon > 0 ? 0 : -4, 0, 1, 1)) + '</svg>' + t[0] })]); })));
      kendiK.replaceChildren(el('label', { for: 'ib-metin' }, s.a + ' şunu düşünüyor olabilir:'), el('div', { class: 'ib-alan' }, [alan, kalan]), yuzler, el('button', { type: 'button', class: 'dugme', onclick: function () {
        var m = alan.value.trim().replace(/\s+/g, ' '); if (!m && kendi[no]) { delete kendi[no]; bak[no] = denenen().filter(function (i) { return i !== KENDI; }); if (!bak[no].length) delete bak[no]; git(no); odakDus(KENDI); a.bildir('Yazdığın düşünce silindi.'); return; } if (!m) { a.bildir('Önce bulutun içine bir düşünce yaz.'); alan.focus(); return; }
        kendi[no] = { m: m, y: y }; kendiK.hidden = !(DO.tara && DO.tara(m)); /* destek kutusu açıksa görünür kalsın */ sec(KENDI);
      } }, 'Baloncuğa koy'));
      kendiK.hidden = false; a.guvenli(alan); duslerCiz(); alan.focus();
    }
    /* Alt düğmeler ve sahne şeridi */
    function siradaki() { for (var i = 1; i <= SAHNE.length; i++) { var n = (no + i) % SAHNE.length; if (!bak[n]) return n; } return (no + 1) % SAHNE.length; }
    function denenenToplam() { return Object.keys(bak).reduce(function (t, i) { return t + bak[i].length; }, 0); }
    function bakilan() { return SAHNE.filter(function (s, i) { return bak[i]; }).length; }
    function altCiz() {
      var hepsi = bakilan() === SAHNE.length, bitirD = denenenToplam() >= 2 ? el('button', { type: 'button', class: hepsi ? 'dugme' : 'dugme sade', onclick: bitir }, 'Sayfayı bitir') : null, ileri = el('button', { type: 'button', class: hepsi ? 'dugme ikincil' : 'dugme', onclick: function () { git(siradaki(), true); } }, [hepsi ? 'Başka sahneye dön' : 'Sonraki sahne', a.ikon('arrow-right')]);
      alt.replaceChildren.apply(alt, (secili < 0 ? [] : [ileri, el('button', { type: 'button', class: 'dugme ikincil', onclick: indir }, [a.ikon('image-down'), 'İki kareyi indir'])]).concat(bitirD || [])); alt.hidden = !alt.childElementCount;
    }
    function seritCiz() {
      serit.replaceChildren.apply(serit, SAHNE.map(function (s, i) { return el('button', { type: 'button', 'aria-current': i === no ? 'true' : null, 'aria-label': (i + 1) + '. sahne: ' + s.ad + (bak[i] ? ', bakıldı' : ''), onclick: function () { git(i, true); } }, [el('b', {}, String(i + 1)), el('span', {}, s.ad), bak[i] ? a.ikon('check') : null]); }));
    }
    function git(n, odak) {
      no = n; secili = -1; soylendi = false; kendiK.hidden = true; var s = SAHNE[no], b = kok.querySelector('.at-bitis'); if (b) b.remove(); q('h3').textContent = s.ad; q('.ib-bag').textContent = s.bag; durum.textContent = '';
      kareler(); duslerCiz(); sonraCiz(); karCiz(); altCiz(); seritCiz(); sakla();
      if (odak) { q('h3').focus({ preventScroll: true }); q('.ib-sayfa').scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' }); }
    }
    function indir() {
      var d = dus(), k = soylendi ? d.soyle : d.ic, ic = function (kap) { return kap.querySelector('svg').innerHTML; }, s = bol(k[3], 700, PT), t = document.createElement('div');
      t.innerHTML = '<svg viewBox="0 0 816 ' + (376 + s.length * 24) + '">' + kutu(0, 0, 816, 480, KREM, 0, 0) + grup('translate(16 16)', ic(K1)) + grup('translate(400 16)', ic(K2)) + yazi(s, 408, 362 + s.length * 12, PT) + '</svg>'; a.png(t.firstChild, 'iki-baloncuk-' + (no + 1), 1632);
    }
    function bitir() {
      var yazdigi = Object.keys(kendi).map(function (i) { return SAHNE[i].a + ' “' + SAHNE[i].soz + '” derken: ' + kendi[i].m; }), son = secili >= 0 ? SAHNE[no].a + ' “' + SAHNE[no].soz + '” dedi. Belki de şunu düşünüyordu: ' + dus().d : '', du = [];
      // Önce bu sahnede, sonra öbür sahnelerde denenen düşüncelerin duyguları (kayıttan; sayfa yenilense de durur)
      [no].concat(Object.keys(bak).map(Number).reverse()).forEach(function (n) { (bak[n] || []).slice().reverse().forEach(function (i) { if (i !== KENDI) SAHNE[n].dus[i].du.forEach(function (x) { if (du.indexOf(x) < 0) du.push(x); }); }); });
      a.bitir({ baslik: bakilan() === SAHNE.length ? 'Sayfalar doldu' : 'Sayfa doldu', metin: bakilan() + ' sahnede ' + denenenToplam() + ' düşünce denedin. Söz aynı kaldı, altındaki düşünce değişince sonraki kare de değişti. Birinin aklından geçeni dışarıdan bilemeyiz. Merak ettiğinde sorabilir, istersen kendi baloncuğunu da söyleyebilirsin. Bugün sen hangi sözü söyleyip altındakini içinde tuttun?', duygular: du.slice(0, 4), not: yazdigi.join('\n') || son });
    }
    git(no); // Yazı tipi geç yüklenirse balonlar yeniden ölçülür
    if (document.fonts && document.fonts.load) document.fonts.load('500 18px Lexend', 'ağ').then(function () { if (kok.isConnected && secili < 0) kareler(); });
  }
});
