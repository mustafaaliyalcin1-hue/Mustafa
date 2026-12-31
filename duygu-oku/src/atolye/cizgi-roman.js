// ÇİZGİ ROMAN MASASI — 3-4 karelik çizgi roman yapıcı. Kişiler eklem noktalarından çizilir; her duruş ve yüz her kişide çalışır.
var MUREKKEP = '#2a2433', KAGIT = '#fffdf6';

/* ================= Çizim yardımcıları ================= */
// ek: sayıysa çizgi kalınlığı, değilse svg nitelikleri
function nit(ek) { return ek ? ' ' + (typeof ek === 'number' ? 'stroke-width="' + ek + '"' : ek) : ''; }
function yol(d, dolgu, ek) { return '<path d="' + d + '" fill="' + (dolgu || 'none') + '"' + nit(ek) + '/>'; }
function kutu(x, y, g, h, dolgu, ek) { return '<rect x="' + x + '" y="' + y + '" width="' + g + '" height="' + h + '" fill="' + dolgu + '"' + nit(ek) + '/>'; }
function daire(x, y, r, dolgu, ek) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + dolgu + '"' + nit(ek) + '/>'; }
function elips(x, y, rx, ry, dolgu, ek) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + dolgu + '"' + nit(ek) + '/>'; }
function cizgi(d, renk, kalin) { return yol(d, 'none', 'stroke="' + (renk || MUREKKEP) + '" stroke-width="' + (kalin || 2.4) + '"'); }
function grup(ic, donusum, ek) { return '<g' + (donusum ? ' transform="' + donusum + '"' : '') + nit(ek) + '>' + ic + '</g>'; }
// Aynı yolu önce mürekkeple kalın, sonra renkle ince çizer: birleşen parçaların dış çizgisi tek olur
function boru(d, kalin, renk) { return cizgi(d, MUREKKEP, kalin + 4.8) + cizgi(d, renk, kalin); }
function sayi(n) { return Math.round(n * 10) / 10; }
var YOK = 'stroke="none"';

/* ================= Kişiler ================= */
var RENKLER = [['#e2584d', 'Kırmızı'], ['#f0a732', 'Hardal'], ['#3f9d78', 'Yeşil'], ['#3b78c4', 'Mavi'], ['#8a62b8', 'Mor'], ['#e58aa6', 'Pembe'], ['#f1e8d6', 'Krem']];
var KISI = {
  elif: { ad: 'Elif', ten: '#f3c9a4', sac: '#70422b', renk: 0, alt: '#34466e', ayak: '#f4efe2', giysi: 'cizgili' },
  kerem: { ad: 'Kerem', ten: '#e6b083', sac: '#2f2b36', renk: 2, alt: '#5b5f6e', ayak: '#d9604c', giysi: 'kapson' },
  zehra: { ad: 'Zehra', ten: '#d99b6c', sac: '#4b2b22', renk: 1, alt: '#466a8c', ayak: '#8a62b8', giysi: 'salopet' },
  baran: { ad: 'Baran', ten: '#c08457', sac: '#3a241c', renk: 3, alt: '#4a4a52', ayak: '#f0a732', giysi: 'gomlek' },
  nermin: { ad: 'Nermin Teyze', ten: '#f0c39c', sac: '#3d7f86', renk: 4, alt: '#4d4358', ayak: '#3b3340', giysi: 'hirka', uzun: true, boy: 1.08 },
  hasan: { ad: 'Hasan Dede', ten: '#e3ad84', sac: '#efeae0', renk: 6, alt: '#6a5644', ayak: '#4b3528', giysi: 'yelek', boy: 1.08 }
};
// Duruşlar. k: kalça yüksekliği, e: gövde eğimi, b: [baş eğimi, x, y], bacak: [arka diz, arka ayak, ön diz, ön ayak],
// kol: [dirsek, el, el türü (y: gevşek, a: açık, p: işaret), önde mi]; kol noktaları kalçaya göre
var DURUS = {
  duran: { ad: 'Ayakta', bacak: [[-9, -32], [-11, 0], [9, -32], [11, 0]], arka: [[-26, -28], [-25, -4], 'y'], on: [[26, -28], [25, -4], 'y'] },
  sallayan: { ad: 'El sallıyor', b: [4, 0, 0], bacak: [[-9, -32], [-11, 0], [9, -32], [12, 0]], arka: [[-26, -28], [-25, -4], 'y'], on: [[37, -56], [45, -86], 'a'] },
  anlatan: { ad: 'Anlatıyor', b: [3, 1, 0], bacak: [[-10, -32], [-14, 0], [9, -32], [12, 0]], arka: [[-37, -34], [-19, -10], 'y'], on: [[31, -30], [50, -42], 'a'] },
  gosteren: { ad: 'İşaret ediyor', e: 3, bacak: [[-10, -32], [-15, 0], [10, -32], [13, 0]], arka: [[-26, -28], [-24, -4], 'y'], on: [[34, -46], [58, -54], 'p'] },
  dusunen: { ad: 'Düşünüyor', b: [7, 2, 0], bacak: [[-9, -32], [-11, 0], [9, -32], [12, 0]], arka: [[-27, -26], [13, -26], 'y', 1], on: [[30, -30], [12, -60], 'y', 1] },
  bagli: { ad: 'Kolları bağlı', bacak: [[-10, -32], [-13, 0], [10, -32], [13, 0]], arka: [[-28, -27], [13, -33], 'y', 1], on: [[28, -25], [-14, -28], 'y', 1] },
  sevinen: { ad: 'Kolları havada', k: 72, b: [-4, 0, -1], bacak: [[-15, -44], [-25, -16], [15, -42], [22, -10]], arka: [[-35, -62], [-43, -92], 'a'], on: [[35, -62], [45, -92], 'a'] },
  yanakta: { ad: 'Elleri yanağında', bacak: [[-9, -32], [-10, 0], [9, -32], [10, 0]], arka: [[-32, -44], [-23, -76], 'y', 2], on: [[34, -44], [27, -76], 'y', 2] },
  onde: { ad: 'Başı önde', e: 5, b: [13, 5, 5], bacak: [[-8, -31], [-10, 0], [8, -31], [9, 0]], arka: [[-23, -27], [-17, -3], 'y'], on: [[23, -27], [15, -3], 'y', 1] },
  kosan: { ad: 'Koşuyor', k: 64, e: 12, b: [-6, 3, 0], bacak: [[-6, -38], [-37, -30], [24, -46], [27, -10]], arka: [[-31, -34], [-41, -14], 'y'], on: [[14, -26], [36, -40], 'y', 1], cevik: [62, -8] },
  tabure: { ad: 'Taburede', k: 44, b: [2, 0, 0], bacak: [[-13, -38], [-14, 0], [13, -38], [14, 0]], arka: [[-28, -24], [-14, -5], 'y', 1], on: [[28, -24], [14, -5], 'y', 1], tabure: 1 },
  okuyan: { ad: 'Yerde, kitapla', k: 17, b: [9, 3, 3], bagdas: 1, arka: [[-28, -20], [-15, -18], 'y', 3], on: [[29, -20], [19, -18], 'y', 3], kitap: 1 }
};
// Yüzler betimleyerek adlandırılır: yüz tek başına bir duyguyu kanıtlamaz
var YUZ = {
  sakin: 'Sakin bakıyor', gulen: 'Gülümsüyor', kahkaha: 'Kahkaha atıyor', asagi: 'Dudağı bükük', dolu: 'Gözleri dolu', catik: 'Kaşları çatık',
  kocaman: 'Gözleri kocaman', gergin: 'Dudağı titrek', yerde: 'Gözleri yerde', kapali: 'Gözleri kapalı', kaskalkik: 'Bir kaşı havada', yan: 'Yan bakıyor'
};
var AGIZ = '#8e2f36';
function goz(x, y, dx, dy) { return elips(x, y, 3.5, 4.8, MUREKKEP, YOK) + daire(x + 1.1 + (dx || 0), y - 1.7 + (dy || 0), 1.3, '#fff', YOK); }
function akGoz(x, y, r, dx, dy) { return daire(x, y, r, '#fff', 1.9) + daire(x + (dx || 0), y + (dy || 0), r * .42, MUREKKEP, YOK); }
function yuzCiz(ad, kas) {
  var K = d => cizgi(d, kas, 3), A = d => cizgi(d, MUREKKEP, 2.3), al = elips(-12, 11, 5, 3, '#e8705a', YOK + ' opacity=".42"') + elips(18, 11, 4.4, 3, '#e8705a', YOK + ' opacity=".42"');
  var duzKas = K('M-12 -8q5-3 9-1M8 -9q5-2 9 1');
  switch (ad) {
    case 'gulen': return al + K('M-12 -9q5-4 9-2M8 -11q5-2 9 2') + goz(-7, 1) + goz(12, 1) + A('M-4 13q8 9 16 0');
    case 'kahkaha': return al + K('M-13 -10q5-5 10-2M7 -12q6-3 10 2') + A('M-12 2q5-7 10 0M8 2q5-7 10 0') + yol('M-5 10q9 3 18 0q0 13-9 13t-9-13z', AGIZ, 2.2) + yol('M-3 11.4q7 2 14 0l-.6 3q-6.5 1.6-12.8 0z', '#fff', YOK) + yol('M-1 20q5-4 10 0q-5 4-10 0z', '#e8786f', YOK);
    case 'asagi': return K('M-13 -5q3-5 9-6M8 -11q6 1 9 6') + goz(-7, 2, -.6, .6) + goz(12, 2, -.6, .6) + A('M-3 19q7-7 14 0');
    case 'dolu': return al + K('M-13 -5q3-5 9-6M8 -11q6 1 9 6') + akGoz(-7, 2, 5.6, 0, 1) + akGoz(12, 2, 5.6, 0, 1) + yol('M-12 5q-5 8-1 10t4-3q0-4-3-7z', '#8ed0ec', 1.5) + yol('M17 5q5 8 1 10t-4-3q0-4 3-7z', '#8ed0ec', 1.5) + A('M-2 19q3-4 6-2t6 0');
    case 'catik': return K('M-14 -9l10 5M19 -10l-10 6') + goz(-7, 2) + goz(12, 2) + A('M-3 18q7-5 14 0');
    case 'kocaman': return K('M-13 -13q5-5 10-2M7 -15q6-3 10 2') + akGoz(-7, 0, 6.6) + akGoz(12, 0, 6.6) + elips(4, 17, 4, 5, AGIZ, 2.2);
    case 'gergin': return K('M-13 -7q4-4 9-5M8 -12q6 1 9 5') + akGoz(-7, 1, 5.4, 1.5, 0) + akGoz(12, 1, 5.4, 1.5, 0) + A('M-4 17q2-4 4 0t4 0 4 0 4-1');
    case 'yerde': return elips(-12, 11, 6, 3.6, '#e8705a', YOK + ' opacity=".6"') + elips(18, 11, 5, 3.6, '#e8705a', YOK + ' opacity=".6"') + K('M-13 -6q4-3 9-3M8 -9q5 0 9 3') + A('M-12 2q5 4 10 0M7 2q5 4 10 0M-11 3l-2 3M16 3l2 3') + A('M0 18q4-2 8 0');
    case 'kapali': return al + duzKas + A('M-12 1q5 5 10 0M7 1q5 5 10 0') + A('M-2 15q6 5 12 0');
    case 'kaskalkik': return K('M-12 -5q5-1 9 0M7 -14q6-4 11 1') + akGoz(-7, 1, 5.2, 1.8, -1.5) + akGoz(12, 0, 6, 2, -1.8) + A('M0 17q6 1 10-3');
    case 'yan': return K('M-13 -6h10M7 -6h11') + akGoz(-7, 1, 5.4, 3, .5) + akGoz(12, 1, 5.4, 3, .5) + yol('M-13.5 0h13M5.5 0h13', 'none', 2.6) + A('M0 17l9-1.5');
    default: return duzKas + goz(-7, 1) + goz(12, 1) + A('M-1 16q5 2.5 10 0');
  }
}
var YUZ_YOL = 'M-25 -3C-25 -19-14 -27 0 -27S25 -19 25 -3C25 14 13 26 0 26S-25 14-25 -3z';
function kume(noktalar, renk) { // iç içe dairelerin tek dış çizgisi: kıvırcık saç, bulut
  return noktalar.map(n => daire(n[0], n[1], n[2] + 2.4, MUREKKEP, YOK)).join('') + noktalar.map(n => daire(n[0], n[1], n[2], renk, YOK)).join('');
}
function basCiz(kim, yuz) {
  var k = KISI[kim], s = k.sac, burun = cizgi('M5 5q4 4-1 5', MUREKKEP, 1.9), kulak = elips(-25, 3, 5, 6.5, k.ten) + elips(25, 3, 4, 6, k.ten), yuzu = yol(YUZ_YOL, k.ten), ic = yuzCiz(yuz, kim === 'hasan' ? '#d8d0c2' : kim === 'nermin' ? '#4f3a34' : s) + burun;
  if (kim === 'elif') return yol('M-28 -4C-31 -26-15 -37 2 -36C21 -36 32 -22 29 -2C29 14 33 24 33 37Q23 43 13 35L-13 35Q-23 43-33 37C-33 24-28 14-28 -4z', s) + kulak + yuzu + ic +
    yol('M-27 5C-31 -20-17 -36 2 -35C20 -35 31 -21 27 5C25 -5 22 -11 18 -15C9 -9-7 -9-16 -14C-21 -9-25 -3-27 5z', s) + cizgi('M-9 -28q8-4 17-2', '#9a6142', 2.4) + yol('M17 -27l12-7 1 11zM17 -27l-8 -9 -2 9z', '#f0a732', 2) + daire(16, -27, 3, '#f0a732', 2);
  if (kim === 'kerem') return kulak + yuzu + ic + yol('M-27 2C-31 -14-25 -31-7 -35C0 -42 17 -40 21 -32C31 -27 30 -9 27 2C26 -4 25 -8 22 -13C12 -10 2 -14-4 -20C-9 -12-17 -10-22 -10C-25 -6-26 -3-27 2z', s) + cizgi('M-14 -24q5-6 12-7M8 -32q7 0 10 5', '#565064', 2.2) +
    yol('M-16.5 1a9.5 9.5 0 1 0 19 0a9.5 9.5 0 1 0-19 0zM3.5 1a9 9 0 1 0 18 0a9 9 0 1 0-18 0z', '#fff', 'fill-opacity=".16" stroke="#3b78c4" stroke-width="2.6"') + cizgi('M-16.5 0l-8-1.5M21.5 0h4', '#3b78c4', 2.6);
  if (kim === 'baran') return kume([[-25, -9, 7], [-23, -20, 9], [-12, -30, 10], [3, -33, 10], [17, -28, 10], [25, -17, 8], [27, -7, 5]], s) + kulak + yuzu + ic + kume([[-19, -19, 7], [-8, -23, 8], [6, -24, 8], [18, -19, 7]], s) + yol('M-19 -19h37l-6-10h-24z', s, YOK) + cizgi('M-15 -27q3-5 8-3M2 -32q5-3 8 1M16 -25q5-1 5 4', '#6b4635', 2.2) +
    yol('M-31 -3q-6 2-4 9q2 6 6 4', 'none', 'stroke="#2fa9a0" stroke-width="4"') + daire(-27, 8, 2.6, '#2fa9a0', 1.4);
  if (kim === 'zehra') { // iki örgü
    var orgu = y => grup(kume([[-29, 14, 6.5], [-31, 25, 6.5], [-32, 36, 6]], s) + cizgi('M-33 19q4 2 8-1M-35 30q4 2 8-1', '#7a4b3b', 1.8) + yol('M-38 42h12l2 5h-15z', '#e2584d', 2) + yol('M-37 47q-2 7 5 11q7-4 5-11z', s, 2.2), y < 0 ? '' : 'scale(-1 1)');
    return kulak + yuzu + ic + yol('M-27 5C-32 -20-17 -36 0 -35S32 -20 27 5C26 -8 17 -18 2 -23C-15 -18-25 -8-27 5z', s) + cizgi('M2 -23q0-6-1-11M-20 -12q4-9 12-13M22 -12q-4-8-11-12', '#7a4b3b', 2) + orgu(-1) + orgu(1);
  }
  if (kim === 'nermin') return yol('M-30 -2C-33 -27-17 -38 1 -38S35 -27 31 -2C32 14 26 27 15 34Q1 42-13 34C-24 27-31 14-30 -2z', s) + yol('M-14 31Q1 42 16 31Q25 40 23 52Q3 64-17 51Q-21 40-14 31z', s) + cizgi('M4 40q7 4 9 14M-5 39q-6 4-8 11', '#2c6067', 2) +
    [[-22, -20], [-9, -30], [8, -31], [23, -19], [-26, -4], [27, 4], [-3, 48], [9, 45]].map(n => daire(n[0], n[1], 1.9, '#f3dca0', YOK)).join('') + yol('M-21 -1C-21 -17-12 -23 2 -23S23 -17 23 -1C23 14 13 25 2 25S-21 14-21 -1z', k.ten) + cizgi('M-22 -8Q-12 -27 4 -27', '#2c6067', 2) + ic;
  return kume([[-24, -3, 6], [-26, 5, 5.5], [25, -2, 5], [26, 5, 4.5]], s) + kulak + yuzu + ic + yol('M4 10C-1 6-11 8-15 15C-7 17 0 16 4 13C8 16 15 17 22 14C18 8 9 6 4 10z', '#f7f3ea', 2) +
    yol('M-29 -9C-33 -29-12 -39 6 -37C25 -36 34 -24 30 -12Q41 -9 43 -1Q32 -7 21 -8Q-4 -15-29 -9z', '#7d6a56') + cizgi('M30 -12Q12 -18-6 -16M-12 -33l5 17M8 -36l2 19', '#5c4c3c', 1.8) + daire(3, -37, 2.5, '#5c4c3c', 1.5);
}
function elCiz(el, dirsek, ten) {
  var aci = sayi(Math.atan2(el[1] - dirsek[1], el[0] - dirsek[0]) * 180 / Math.PI), ic, parmak;
  if (el[2] === 'y' || !el[2]) return daire(el[0], el[1], 7, ten);
  if (el[2] === 'a') { parmak = 'M3 -3L10 -8M4 -1L14 -3M4 1L14 3M3 3L10 8M-1 ' + (el[0] < 0 ? '5L3 12' : '-5L3 -12'); ic = cizgi(parmak, MUREKKEP, 8.6) + daire(0, 0, 8.8, MUREKKEP, YOK) + cizgi(parmak, ten, 4) + daire(0, 0, 6.5, ten, YOK); }
  else { parmak = 'M3 -3L17 -3M0 -5L6 -9'; ic = cizgi(parmak, MUREKKEP, 9) + daire(0, 0, 9, MUREKKEP, YOK) + cizgi(parmak, ten, 4.4) + daire(0, 0, 6.7, ten, YOK) + cizgi('M4 1q3 0 3 2M3 4q3 0 2 2', MUREKKEP, 1.3); }
  return grup(ic, 'translate(' + el[0] + ' ' + el[1] + ') rotate(' + aci + ')');
}
function ayakCiz(n, yon, aci, renk) { return grup(yol('M-7 -13H5Q6 -8 11 -7Q19 -6 19 -1Q19 1 16 1H-7Q-9 1-9 -2z', renk) + cizgi('M-8 -2.5H18', MUREKKEP, 1.6), 'translate(' + n[0] + ' ' + n[1] + ')' + (aci ? ' rotate(' + aci + ')' : '') + ' scale(' + yon * .92 + ' .92)'); }
function govdeCiz(k, renk) {
  var h = k.uzun ? 24 : 7, d = 'M-13 -58Q-22 -56-22 -46L-20 ' + h + 'Q0 ' + (h + 5) + ' 20 ' + h + 'L22 -46Q22 -56 13 -58Q0 -51-13 -58z', s = yol(d, renk), golge = yol('M-13 -58Q-22 -56-22 -46L-20 ' + h + 'Q-14 ' + (h + 3) + '-9 ' + (h + 3.5) + 'Q-15 -20-13 -58z', MUREKKEP, YOK + ' opacity=".13"');
  if (k.giysi === 'cizgili') s += cizgi('M-21 -40Q0 -35 21 -40M-20.5 -26Q0 -21 20.5 -26M-20 -12Q0 -7 20 -12', '#fff', 4.5);
  if (k.giysi === 'kapson') s += yol('M-15 -18H15L19 -1Q0 3-19 -1z', renk, 2) + yol('M-15 -58Q0 -43 15 -58Q19 -50 11 -46Q0 -40-11 -46Q-19 -50-15 -58z', renk, 2) + cizgi('M-5 -43v11M6 -43v8', '#fff', 2.2);
  if (k.giysi === 'salopet') s += yol('M-12 -36H12V-14L20 -10V7Q0 12-20 7V-10L-12 -14z', k.alt, 2.2) + cizgi('M-11 -36L-15 -56M11 -36L15 -56', MUREKKEP, 7.5) + cizgi('M-11 -36L-15 -56M11 -36L15 -56', k.alt, 4) + kutu(-7, -28, 14, 10, k.alt, 1.8) + daire(-10, -33, 2, '#f4dfa0', YOK) + daire(10, -33, 2, '#f4dfa0', YOK);
  if (k.giysi === 'gomlek') s += yol('M-12 -58L-3 -50L-9 -42zM12 -58L3 -50L9 -42z', '#fff', 2) + cizgi('M0 -50V10', MUREKKEP, 1.6) + daire(3, -36, 1.5, '#fff', YOK) + daire(3, -22, 1.5, '#fff', YOK) + daire(3, -8, 1.5, '#fff', YOK) + yol('M7 -38h9v9h-9z', renk, 1.6);
  if (k.giysi === 'hirka') s += yol('M-8 -56L-5 ' + (h + 4) + 'Q0 ' + (h + 5) + ' 6 ' + (h + 4) + 'L8 -56z', '#f3e6cf', 2) + cizgi('M-17 6h8M9 6h8', MUREKKEP, 1.8) + daire(-9, -20, 1.7, '#f4dfa0', YOK) + daire(-8.5, -6, 1.7, '#f4dfa0', YOK);
  if (k.giysi === 'yelek') s += yol('M-14 -58L-20 -52L-20 7Q-10 10-1 11V-30zM14 -58L20 -52L20 7Q10 10 1 11V-30z', '#5f7a5a', 2.2) + daire(-4, -20, 1.7, '#f4dfa0', YOK) + daire(-4, -8, 1.7, '#f4dfa0', YOK) + yol('M-10 -57L0 -49L10 -57L6 -45L0 -49L-6 -45z', '#fff', 1.8);
  return s + golge;
}
// Ayakları (0,0)'a basan, sağa bakan kişi
function kisiCiz(o) {
  var k = KISI[o.kim], p = DURUS[o.durus] || DURUS.duran, renk = RENKLER[o.renk == null ? k.renk : o.renk][0], K = p.k || 62, b = p.b || [0, 0, 0], s = '', S = { a: [-17, -49], o: [17, -49] };
  var kolRenk = renk, kalca = x => x + ' ' + -K;
  function kol(y, on) {
    var c = p[on ? 'on' : 'arka'], b0 = S[on ? 'o' : 'a'], d = 'M' + b0 + 'L' + c[0] + 'L' + c[1][0] + ' ' + c[1][1], kisa = k.giysi === 'salopet' || k.giysi === 'cizgili', orta = [sayi((b0[0] + c[0][0] * 1.6) / 2.6), sayi((b0[1] + c[0][1] * 1.6) / 2.6)];
    var elim = elCiz([c[1][0], c[1][1], c[2]], c[0], k.ten), g = (c[3] ? '' : elim) + (kisa ? boru(d, 9.5, k.ten) + boru('M' + b0 + 'L' + orta, 13, kolRenk) : boru('M' + b0 + 'L' + c[0] + 'L' + sayi(c[0][0] + (c[1][0] - c[0][0]) * .78) + ' ' + sayi(c[0][1] + (c[1][1] - c[0][1]) * .78), 12.5, kolRenk));
    if (kisa && c[2] === 'y') elim += daire(c[1][0], c[1][1], 5.4, k.ten, YOK);
    return g + (c[3] ? elim + daire(b0[0] * .9, b0[1] + 1, 6, kolRenk, YOK) : '');
  }
  if (p.tabure) s += boru('M-28 -34L-34 0M28 -34L34 0', 4.5, '#a8713f') + kutu(-38, -43, 76, 10, '#c98f55', 'rx="4"');
  if (p.bagdas) {
    s += boru('M-9 -15L-36 -11L4 -8', 16, k.alt) + boru('M9 -15L36 -11L-4 -7', 16, k.alt) + ayakCiz([-17, 2], -1, 0, k.ayak) + ayakCiz([17, 2], 1, 0, k.ayak);
  } else {
    var B = p.bacak, bacak = (x, d, a, on) => boru('M' + kalca(x) + 'L' + d + 'L' + a[0] + ' ' + (a[1] - 11), 16, k.alt) + (on ? '' : cizgi('M' + kalca(x) + 'L' + d + 'L' + a[0] + ' ' + (a[1] - 11), 'rgba(30,20,45,.18)', 16));
    var c = p.cevik || [0, 0], yurur = !!p.cevik;
    s += ayakCiz(B[1], yurur ? 1 : -1, c[0], k.ayak) + bacak(-9, B[0], B[1]) + ayakCiz(B[3], 1, c[1], k.ayak) + bacak(9, B[2], B[3], 1);
  }
  var onde = y => p[y][3], ust = '';
  if (!onde('arka')) ust += kol(0, false); if (!onde('on')) ust += kol(0, true);
  ust += boru('M0 -68V-52', 10, k.ten) + govdeCiz(k, renk);
  if (onde('arka') === 1) ust += kol(0, false); if (onde('on') === 1 && o.durus !== 'dusunen') ust += kol(0, true);
  ust += grup(basCiz(o.kim, o.yuz), 'translate(' + b[1] + ' ' + (-86 + b[2]) + ')' + (b[0] ? ' rotate(' + b[0] + ')' : ''));
  if (o.durus === 'dusunen') ust += kol(0, true); if (onde('arka') >= 2) ust += kol(0, false); if (onde('on') >= 2) ust += kol(0, true);
  if (p.kitap) ust += yol('M2 -9Q-10 -18-27 -14V-34Q-10 -38 2 -29Q14 -38 31 -34V-14Q14 -18 2 -9z', '#d9604c') + yol('M2 -28V-10', 'none', 2) + daire(-24, -20, 5, k.ten, 2) + daire(28, -20, 5, k.ten, 2);
  return s + grup(ust, 'translate(0 ' + -K + ')' + (p.e ? ' rotate(' + p.e + ')' : ''));
}
function golge(o) { var p = DURUS[o.durus]; return elips(0, 1, p && p.bagdas ? 48 : 34, 6, '#1d1830', YOK + ' opacity=".2"'); }
// Balon kuyruğunun hedefi: kişinin yüzü
function basYeri(o) { var p = DURUS[o.durus] || DURUS.duran, b = p.b || [0, 0, 0], q = o.olc * (KISI[o.kim].boy || 1), e = (p.e || 0) * Math.PI / 180, h = 86 - b[2]; return { x: o.x + o.yon * q * (b[1] + h * Math.sin(e)), y: o.y - q * ((p.k || 62) + h * Math.cos(e)), r: 34 * q }; }

/* ================= Yerler (400 x 300) ================= */
function kitaplar(x, y, g, yuk, tohum) { // rafa dizili kitap sırtları
  var r = ['#d9604c', '#3f9d78', '#f0b84a', '#4a74ad', '#8a62b8', '#e9dcc0', '#b9693f'], s = '', i = tohum || 0, son = x + g;
  while (x < son - 5) { var w = 6 + (i * 7 % 5), h = yuk - (i * 5 % 9); if (x + w > son) break; s += kutu(x, y - h, w, h, r[(i * 3 + (tohum || 0)) % 7], 1.2); if (i % 3 === 0) s += cizgi('M' + (x + 1.5) + ' ' + (y - h + 5) + 'h' + (w - 3), '#fff', 1.2); x += w; i++; if (i % 6 === 5) x += 7; }
  return s;
}
function agac(x, y, b, renk) { return grup(yol('M-6 0Q-3 -20-5 -42H6Q4 -20 8 0z', '#8a5f3f') + yol('M0 -118Q26 -120 30 -98Q50 -92 42 -70Q46 -46 20 -44Q0 -32-20 -44Q-46 -44-42 -68Q-50 -90-30 -98Q-26 -118 0 -118z', renk || '#5fae6b') + cizgi('M-22 -84q6-10 16-9M8 -66q12 2 18-8M-20 -58q6 5 13 3', '#3f8450', 2), 'translate(' + x + ' ' + y + ') scale(' + b + ')'); }
function bulut(x, y, b) { return grup(yol('M-34 8Q-42 -8-24 -11Q-18 -28 0 -21Q16 -30 23 -13Q42 -12 36 8z', '#fff', YOK), 'translate(' + x + ' ' + y + ') scale(' + b + ')'); }
function pencere(x, y, g, h, cam) { return kutu(x, y, g, h, '#fff', 'rx="2"') + kutu(x + 6, y + 6, g - 12, h - 12, cam || '#a9dbe8') + cizgi('M' + (x + g / 2) + ' ' + (y + 6) + 'v' + (h - 12) + 'M' + (x + 6) + ' ' + (y + h / 2) + 'h' + (g - 12), '#fff', 4) + kutu(x - 4, y + h, g + 8, 7, '#fff'); }
function bank(x, y) { return cizgi('M' + (x + 10) + ' ' + y + 'v-34M' + (x + 94) + ' ' + y + 'v-34', '#4a4258', 5) + kutu(x, y - 34, 104, 8, '#c98f55', 'rx="2"') + kutu(x, y - 60, 104, 7, '#c98f55', 'rx="2"') + kutu(x, y - 49, 104, 7, '#b97c45', 'rx="2"'); }
var YER = {
  sinif: { ad: 'Sınıf', ciz: () => {
    return kutu(-5, -5, 410, 240, '#f6e4b9') + kutu(-5, 168, 410, 62, '#e9c98e') + kutu(-5, 225, 410, 80, '#c99a68') + cizgi('M0 244H400M0 268H400M70 225L40 300M200 225V300M330 225L360 300', '#b0814f', 1.6) +
      kutu(96, 36, 214, 116, '#a8713f', 'rx="3"') + kutu(104, 44, 198, 100, '#3c7560') + cizgi('M124 66h54M124 80h38M124 94h46', '#dcebdd', 2.5) + daire(256, 86, 18, 'none', 'stroke="#f6dd8f" stroke-width="2.5"') + cizgi('M256 58v-6M256 120v-6M284 86h6M222 86h6M276 66l4-4M232 110l4-4M276 106l4 4M232 62l4 4', '#f6dd8f', 2.5) + kutu(120, 148, 50, 6, '#c98f55') + kutu(132, 144, 14, 5, '#fff') +
      pencere(-22, 40, 84, 98) + bulut(24, 84, .5) + daire(352, 62, 19, '#fff') + cizgi('M352 62v-11M352 62l8 5', MUREKKEP, 2.5) + kutu(328, 100, 50, 40, '#fff') + yol('M333 135l11-17 8 10 7-13 14 20z', '#7dbb8a', 1.2) + daire(368, 109, 3.5, '#f0b84a', YOK) +
      [14, 268].map(x => cizgi('M' + (x + 10) + ' 236v-38M' + (x + 98) + ' 236v-38', '#6b6478', 4.5) + kutu(x, 186, 108, 12, '#dba769', 'rx="2"')).join('') + kutu(30, 178, 32, 8, '#d9604c') + kutu(34, 171, 26, 7, '#4a74ad') + yol('M334 186v-13h13v13z', '#3f9d78') + cizgi('M337 173l-2-9M341 173v-11M345 173l3-9', '#f0b84a', 2.4);
  } },
  bahce: { ad: 'Okul bahçesi', ciz: () => {
    var p = ''; for (var i = 0; i < 8; i++) p += kutu(150 + (i % 4) * 58 + (i % 4 > 1 ? 18 : 0), i < 4 ? 72 : 118, 30, 28, '#8fcbe0');
    return kutu(-5, -5, 410, 240, '#b7e0ec') + bulut(70, 44, .9) + bulut(300, 26, .6) + kutu(132, 54, 280, 152, '#f3d3a0') + kutu(126, 44, 290, 13, '#c9644a') + p + kutu(262, 134, 40, 72, '#8a5f3f') + cizgi('M282 134v72', MUREKKEP, 1.6) + daire(278, 172, 2, '#f0b84a', YOK) + kutu(252, 126, 60, 9, '#c9644a') +
      kutu(-5, 202, 410, 103, '#d8cdb8') + yol('M-5 202H405V214Q200 207-5 216z', '#8cc07c', YOK) + agac(58, 212, 1.15) + cizgi('M112 212V96', '#6b6478', 5) + kutu(98, 76, 50, 36, '#fff', 'rx="2"') + kutu(113, 88, 20, 14, 'none', 'stroke="#e2584d" stroke-width="2.5"') + cizgi('M112 112h24', '#e2584d', 4) + cizgi('M115 114l3 17M124 114v18M133 114l-3 17M116 122h15', '#fff', 1.8) +
      grup(kutu(0, 0, 26, 18, 'none') + kutu(26, -9, 26, 18, 'none') + kutu(26, 9, 26, 18, 'none') + kutu(52, 0, 26, 18, 'none') + kutu(78, -9, 26, 18, 'none') + kutu(78, 9, 26, 18, 'none'), 'translate(236 252) skewX(-28)', 'stroke="#fff" stroke-width="3"');
  } },
  oda: { ad: 'Kendi odası', ciz: () => {
    return kutu(-5, -5, 410, 232, '#cfc8ea') + cizgi('M40 0v222M90 0v222M140 0v222M190 0v222M240 0v222M290 0v222M340 0v222', '#c2b9e2', 5) + kutu(-5, 222, 410, 83, '#c79b72') + cizgi('M0 246H400M0 274H400', '#b1845a', 1.6) + elips(170, 268, 118, 21, '#e58aa6') + elips(170, 268, 92, 14, '#f3b9c9', 1.2) +
      pencere(36, 40, 92, 92) + yol('M30 34h104v10H30z', '#e2a13a') + yol('M34 44Q46 90 32 138H16Q24 90 22 44zM130 44Q118 90 132 138H148Q140 90 142 44z', '#f0b84a') +
      kutu(172, 86, 96, 8, '#a8713f') + kitaplar(178, 86, 54, 30, 2) + grup(yol('M-9 0L-7 -14H7L9 0z', '#d9604c') + cizgi('M0 -14Q-12 -20-10 -30M0 -14Q2 -26 8 -32M0 -14Q12 -18 15 -24', '#3f8450', 3), 'translate(250 86)') + kutu(186, 24, 46, 32, '#fff') + yol('M190 52q9-18 18-8t20-14v22z', '#6fb3c9', 1.2) +
      kutu(384, 108, 12, 130, '#a8713f', 'rx="3"') + kutu(262, 178, 130, 44, '#a8713f') + yol('M262 186Q262 168 280 168H384V204H262z', '#5f8fd0') + yol('M262 186Q290 176 312 190T384 184V206H262z', '#7ba7e0', 1.6) + yol('M340 170Q338 152 356 152H380Q388 152 386 170z', '#fff') + cizgi('M268 222v14M388 222v14', '#8a5f3f', 7);
  } },
  mutfak: { ad: 'Mutfak', ciz: () => {
    var c = ''; for (var i = 0; i < 9; i++) c += 'M' + (i * 50 - 8) + ' 92V160'; c += 'M0 114H400M0 137H400';
    return kutu(-5, -5, 410, 232, '#f7dfc0') + kutu(-5, 92, 410, 68, '#d9ecec') + cizgi(c, '#aacfd0', 1.6) + kutu(-5, 226, 410, 80, '#e2b98c') + cizgi('M0 250H400M0 278H400M60 226L30 300M160 226L150 300M250 226L262 300M340 226L372 300', '#cc9d6c', 1.6) +
      kutu(-6, 14, 116, 62, '#5f9a8a') + cizgi('M52 14v62', MUREKKEP, 1.8) + daire(45, 48, 2.6, '#f4dfa0') + daire(59, 48, 2.6, '#f4dfa0') + pencere(150, 14, 100, 66) + kutu(292, 14, 116, 62, '#5f9a8a') + cizgi('M350 14v62', MUREKKEP, 1.8) + daire(343, 48, 2.6, '#f4dfa0') + daire(357, 48, 2.6, '#f4dfa0') +
      kutu(-6, 160, 412, 10, '#fff') + kutu(-6, 170, 412, 58, '#6fae9d') + cizgi('M66 170v58M138 170v58M262 170v58M334 170v58', MUREKKEP, 1.8) + kutu(144, 170, 112, 58, '#e9e6e0') + kutu(156, 188, 88, 30, '#57606e', 'rx="3"') + daire(162, 179, 3.5, '#d9604c') + daire(178, 179, 3.5, '#d9604c') + daire(238, 179, 3.5, '#d9604c') +
      // çaydanlık
      yol('M178 160Q174 138 184 136H216Q226 138 222 160z', '#d3d9dd') + cizgi('M178 146Q166 146 164 134', MUREKKEP, 7) + cizgi('M178 146Q166 146 164 134', '#d3d9dd', 3) + yol('M186 136Q183 118 190 116H210Q217 118 214 136z', '#e9eef0') + yol('M192 116Q200 106 208 116z', '#d3d9dd') + daire(200, 109, 2.6, MUREKKEP) + cizgi('M222 142q14 2 10 16', MUREKKEP, 3.5) + cizgi('M156 126q-6-6 0-12t0-12', '#fff', 3) +
      grup(yol('M-16 0Q-20 -18-10 -20H10Q20 -18 16 0z', '#e2584d') + daire(-6, -22, 7, '#f0a732') + daire(6, -23, 7, '#e2584d') + daire(0, -28, 6, '#7dbb5a'), 'translate(306 160)') + kutu(24, 132, 34, 28, '#f3e6cf', 'rx="3"') + cizgi('M30 132v-14M38 132v-20M46 132v-15', '#a8713f', 4);
  } },
  sokak: { ad: 'Mahalle sokağı', ciz: () => {
    function ev(x, g, y, renk, i) { var s = kutu(x, y, g, 212 - y, renk), n = 0; for (var yy = y + 16; yy < 138; yy += 42) for (var xx = x + 12; xx < x + g - 24; xx += 38) { s += kutu(xx, yy, 22, 26, (n + i) % 4 === 1 ? '#f8dc8c' : '#8fc4da', 1.4); if ((n + i) % 3 === 0) s += kutu(xx - 4, yy + 20, 30, 9, '#fff', 1.4) + cizgi('M' + (xx + 3) + ' ' + (yy + 21) + 'v7M' + (xx + 11) + ' ' + (yy + 21) + 'v7M' + (xx + 19) + ' ' + (yy + 21) + 'v7', MUREKKEP, 1.2); n++; } return s; }
    return kutu(-5, -5, 410, 240, '#c5e4ea') + bulut(210, 30, .8) + ev(-14, 104, 24, '#eeb185', 0) + ev(90, 96, 56, '#f2dba4', 1) + ev(186, 108, 12, '#d99a93', 2) + ev(294, 118, 40, '#b7cfa8', 0) +
      kutu(100, 158, 78, 54, '#8fc4da') + kutu(104, 162, 28, 50, '#a8713f') + yol('M94 142H184L190 162H88z', '#e2584d') + yol('M108 142L104 162H118L120 142zM134 142L133 162H147L146 142zM160 142L162 162H176L171 142z', '#fff', YOK) + yol('M94 142H184L190 162H88z', 'none') + grup(kutu(0, 0, 38, 14, '#c98f55') + daire(7, -3, 5.5, '#f0a732', 1.6) + daire(18, -4, 5.5, '#e2584d', 1.6) + daire(30, -3, 5.5, '#7dbb5a', 1.6), 'translate(138 198)') +
      kutu(212, 160, 32, 52, '#5c6f8e') + kutu(322, 160, 34, 52, '#8a5f3f') +
      cizgi('M0 74Q60 92 98 66M196 60Q250 84 300 54', '#4a4258', 1.5) + kutu(-5, 212, 410, 36, '#d9d2c5') + cizgi('M40 212v36M110 212v36M180 212v36M250 212v36M320 212v36M390 212v36', '#bdb4a5', 1.6) + kutu(-5, 246, 410, 60, '#777480') + kutu(-5, 244, 410, 6, '#f1ebde') + cizgi('M20 280h46M110 280h46M200 280h46M290 280h46', '#f4e6b8', 4) +
      cizgi('M280 222V92Q280 78 264 78', '#4a4258', 5) + yol('M252 78h20l-4 11h-12z', '#f8dc8c');
  } },
  park: { ad: 'Park', ciz: () => {
    return kutu(-5, -5, 410, 240, '#bfe6ec') + daire(338, 46, 22, '#f8d978', YOK) + bulut(90, 40, 1) + bulut(238, 58, .6) + yol('M-5 176Q70 120 160 160T405 142V240H-5z', '#a6d08f') + agac(36, 204, 1.05, '#5fae6b') + agac(364, 206, 1.2, '#79b85c') + agac(120, 184, .6, '#4f9c66') +
      kutu(-5, 196, 410, 110, '#8cc67a') + yol('M150 305Q170 250 236 236T300 196H322Q316 236 280 250T246 305z', '#ecd9ae') +
      // kaydırak
      cizgi('M246 204V120M270 204V120M246 140h24M246 156h24M246 172h24M246 188h24', '#4a4258', 4.5) + yol('M236 118h44l-7-22h-30z', '#e2584d') + yol('M268 122Q300 150 306 188Q312 200 332 198V208Q300 212 296 192Q290 156 262 132z', '#f0b84a') + bank(66, 226) +
      [[24, 252], [330, 246], [364, 276], [200, 222], [58, 284]].map((n, i) => cizgi('M' + n[0] + ' ' + (n[1] + 10) + 'v-8', '#3f8450', 2) + daire(n[0], n[1], 4.5, ['#fff', '#e58aa6', '#f8d978'][i % 3], 1.4) + daire(n[0], n[1], 1.5, '#f0a732', YOK)).join('') + cizgi('M100 262l3-8 3 8M286 268l3-8 3 8M20 218l3-8 3 8', '#4f9150', 2);
  } },
  kutuphane: { ad: 'Kütüphane', ciz: () => {
    var s = kutu(-5, -5, 410, 236, '#e8d3b0') + kutu(-5, 226, 410, 80, '#8f4f4a') + cizgi('M0 238H400', '#b8726a', 3);
    [-20, 264].forEach((x, j) => { s += kutu(x, 10, 156, 216, '#9b6538') + kutu(x + 8, 18, 140, 202, '#6d4426'); for (var i = 0; i < 4; i++) s += kitaplar(x + 9, 64 + i * 51, 138, 38, i * 2 + j * 3 + 1) + kutu(x + 8, 64 + i * 51, 140, 6, '#9b6538', 1.4); });
    return s + yol('M154 160V76Q154 28 200 28T246 76V160z', '#fff') + yol('M161 154V76Q161 35 200 35T239 76V154z', '#a9dbe8') + cizgi('M200 35V154M161 84H239M161 118H239', '#fff', 4) + kutu(148, 160, 104, 8, '#fff') +
      cizgi('M152 236v-40M248 236v-40', '#6d4426', 6) + kutu(140, 188, 120, 10, '#c98f55', 'rx="3"') + cizgi('M170 188v-18', '#4a4258', 4) + yol('M154 172Q156 154 170 154T186 172z', '#3f9d78') + kutu(208, 181, 34, 7, '#4a74ad') + kutu(212, 174, 28, 7, '#e2584d');
  } },
  iskele: { ad: 'İskele', ciz: () => {
    return kutu(-5, -5, 410, 160, '#fbd9a6') + kutu(-5, -5, 410, 62, '#f3b98e', YOK) + daire(296, 92, 27, '#fff0c4', YOK) + bulut(80, 42, .9) + yol('M-5 140Q50 96 110 124T210 140z', '#8d8fb8') + kutu(-5, 138, 410, 170, '#4f93a8') + cizgi('M250 152h90M264 164h62M276 176h38M20 156h40M96 170h50M10 190h50M340 200h46M190 158h26M30 216h34M352 230h34', '#bfe3e2', 3) +
      grup(yol('M-36 0H38L28 17H-26z', '#e2584d') + cizgi('M0 0V-52', '#6d4426', 3.5) + yol('M4 -50Q30 -28 32 -6H4z', '#fff') + yol('M-4 -44Q-22 -24-24 -6H-4z', '#f7e2b8'), 'translate(142 150)') +
      // deniz feneri
      yol('M352 140l5-66h20l5 66z', '#fff') + yol('M355 104h24l1.5 17h-27z', '#e2584d', 1.6) + kutu(354, 58, 26, 16, '#f8dc8c') + yol('M351 58h32L367 44z', '#e2584d') + yol('M330 144Q340 130 366 134T404 144z', '#7f7a8c') +
      cizgi('M44 56q8-8 14 0q6-8 14 0M212 40q7-7 12 0q5-7 12 0', MUREKKEP, 2.4) + yol('M60 305L112 214H292L340 305z', '#c79561') + cizgi('M104 228H299M94 246H309M82 266H320M70 286H331', '#8f623a', 2.2) + [[106, 0], [298, 0]].map(n => kutu(n[0] - 7, 186, 14, 42, '#9b6538', 'rx="3"') + kutu(n[0] - 9, 194, 18, 6, '#f1e8d6', 1.4)).join('') + cizgi('M113 200Q200 226 291 200', '#f1e8d6', 3);
  } },
  durak: { ad: 'Otobüs durağı', ciz: () => {
    return kutu(-5, -5, 410, 240, '#c3d3dc') + yol('M-5 196V120H34V88H78V130H118V102H160V140H214V84H262V126H300V98H346V134H405V200z', '#a5b8c6', YOK) + kutu(-5, 196, 410, 46, '#d9d2c5') + cizgi('M60 196v46M140 196v46M220 196v46M300 196v46M372 196v46', '#bdb4a5', 1.6) + kutu(-5, 240, 410, 66, '#6f6c7a') + kutu(-5, 238, 410, 6, '#f1ebde') + cizgi('M10 276h46M100 276h46M190 276h46M280 276h46M370 276h46', '#f4e6b8', 4) +
      kutu(98, 76, 196, 136, '#dcecf0', 'fill-opacity=".75"') + cizgi('M98 214V70M294 214V70M196 212V76', '#3d6d72', 6) + yol('M84 58H308L300 76H92z', '#3f9d78') + cizgi('M112 160L150 96M124 166L166 98M212 158L244 100', '#fff', 3) + kutu(116, 166, 160, 9, '#c98f55', 'rx="2"') + cizgi('M132 212v-36M260 212v-36', '#4a4258', 5) + kutu(240, 92, 42, 54, '#fff') + cizgi('M247 104h28M247 114h28M247 124h18', '#4a74ad', 3) +
      cizgi('M344 224V84', '#4a4258', 5) + daire(344, 66, 24, '#3b78c4') + kutu(331, 53, 26, 21, '#fff', 'rx="4" stroke-width="1.6"') + kutu(335, 57, 18, 8, '#3b78c4', YOK) + daire(337, 75, 3, '#fff', 1.4) + daire(351, 75, 3, '#fff', 1.4);
  } },
  sahne: { ad: 'Sahne', ciz: () => {
    var k = ''; for (var i = 0; i < 9; i++) k += 'M' + (14 + i * 46) + ' 30Q' + (8 + i * 46) + ' 130 ' + (14 + i * 46) + ' 214';
    return kutu(-5, -5, 410, 226, '#b23a44') + cizgi(k, '#8c2833', 5) + yol('M150 214L176 20H224L250 214z', '#fff', YOK + ' opacity=".16"') + kutu(-5, 214, 410, 92, '#c98f55') + cizgi('M0 232H400M0 254H400M0 280H400', '#a8713f', 2) + elips(200, 256, 124, 25, '#fbe6ad', YOK + ' opacity=".75"') +
      yol('M-5 -5H92Q86 120 22 176Q34 200 30 220H-5zM405 -5H308Q314 120 378 176Q366 200 370 220H405z', '#cf4a52') + cizgi('M20 0Q30 90 4 160M54 0Q54 80 18 150M380 0Q370 90 396 160M346 0Q346 80 382 150', '#a3323c', 4) + yol('M8 170l30 8-3 11-32-8zM392 170l-30 8 3 11 32-8z', '#f0b84a') +
      yol('M-5 -5H405V22Q380 50 350 24Q320 52 290 24Q260 52 230 24Q200 52 170 24Q140 52 110 24Q80 52 50 24Q22 50-5 22z', '#cf4a52') + cizgi('M-5 22Q22 50 50 24Q80 52 110 24Q140 52 170 24Q200 52 230 24Q260 52 290 24Q320 52 350 24Q380 50 405 22', '#f0b84a', 4);
  } },
  duz: { ad: 'Düz renk', ciz: kare => {
    var r = ['#fbe3a2', '#bfe0e6', '#f3c0b4', '#cdc6ea', '#c4e0bd'][(kare.ton || 0) % 5], s = kutu(-5, -5, 410, 310, r), i, j; for (i = 0; i < 11; i++) for (j = 0; j < 17; j++) { var b = 1 + i * .5; s += daire(j * 25 + (i % 2) * 12.5, 150 + i * 15, b, '#fff', YOK + ' opacity=".75"'); } return s;
  } }
};
var ISIK = { gun: ['Gündüz', null], aksam: ['Akşamüstü', '#dd5a78', .22], gece: ['Gece', '#1a2152', .5] };
// Bütün kareyi kaplayan katmanlar. Konumlar sabit sırayla dağılır: her çizimde aynı yerde dururlar
function dagit(n, f) { var s = '', i; for (i = 0; i < n; i++) s += f((i * 137.5 + 23) % 420 - 10, (i * 83.3 + 11) % 310 - 5, i); return s; }
var KATMAN = {
  odak: ['Odak çizgileri', () => { var s = '', i; for (i = 0; i < 44; i++) { var a = i / 44 * 6.283, g = .035 + (i * 7 % 5) * .008, r = 128 + (i * 11 % 6) * 9; s += 'M' + sayi(200 + Math.cos(a - g) * 270) + ' ' + sayi(150 + Math.sin(a - g) * 270) + 'L' + sayi(200 + Math.cos(a) * r) + ' ' + sayi(150 + Math.sin(a) * r * .82) + 'L' + sayi(200 + Math.cos(a + g) * 270) + ' ' + sayi(150 + Math.sin(a + g) * 270) + 'z'; } return yol(s, MUREKKEP, YOK); }],
  hiz: ['Hız çizgileri', () => { var s = '', i; for (i = 0; i < 22; i++) { var y = (i * 61) % 296 + 3, x = i % 2 ? -4 : 404, u = 60 + i * 37 % 90, k = 1 + i % 3; s += 'M' + x + ' ' + (y - k) + 'L' + (x + (i % 2 ? u : -u)) + ' ' + y + 'L' + x + ' ' + (y + k) + 'z'; } return yol(s, MUREKKEP, YOK); }],
  yagmur: ['Yağmur', () => { return cizgi(dagit(58, (x, y, i) => 'M' + sayi(x) + ' ' + sayi(y) + 'l-5 ' + (14 + i % 3 * 4)), '#f2fbff', 2.2) + cizgi(dagit(20, (x, y) => 'M' + sayi(x + 9) + ' ' + sayi(y + 17) + 'l-4 13'), '#4a7fa0', 1.6); }],
  kar: ['Kar', () => { return dagit(54, (x, y, i) => daire(sayi(x), sayi(y), 1.8 + i % 4, '#fff', 'stroke="#9fb9c9" stroke-width=".8"')); }],
  yaprak: ['Savrulan yaprak', () => { return dagit(15, (x, y, i) => grup(yol('M-9 0Q0 -9 10 0Q0 8-9 0z', ['#d9704a', '#e8a53a', '#a9b04a'][i % 3], 1.6) + cizgi('M-13 1L5 0', MUREKKEP, 1.3), 'translate(' + sayi(x) + ' ' + sayi(y) + ') rotate(' + (i * 47 % 180) + ')')); }]
};

/* ================= Efektler ve eşyalar (ortası 0,0) ================= */
var EFEKT = {
  unlem: ['Ünlem', yol('M-6 -28H8L4 6H-3z', '#e2584d') + daire(1, 17, 5.5, '#e2584d')],
  soru: ['Soru işareti', cizgi('M-11 -14Q-10 -27 1 -26T12 -14Q12 -6 1 -1V6', MUREKKEP, 12) + cizgi('M-11 -14Q-10 -27 1 -26T12 -14Q12 -6 1 -1V6', '#3b78c4', 7) + daire(1, 19, 5, '#3b78c4')],
  ter: ['Ter damlası', yol('M-8 -20Q-18 -2-8 3T1 -5Q0 -12-8 -20z', '#8ed0ec') + yol('M9 -4Q0 12 9 17T18 9Q17 3 9 -4z', '#8ed0ec') + cizgi('M-11 -6q0 4 3 5M6 10q0 3 3 4', '#fff', 2)],
  yildiz: ['Yıldızlar', yol('M-6 -26l5 12 13 1-10 9 3 13-11-7-11 7 3-13-10-9 13-1z', '#f8cf4e') + yol('M17 4l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z', '#f8cf4e', 2)],
  nota: ['Nota', cizgi('M-10 14V-18L14 -24V8', MUREKKEP, 4) + cizgi('M-10 -16L14 -22', MUREKKEP, 7) + elips(-15, 15, 7, 5.5, MUREKKEP) + elips(9, 9, 7, 5.5, MUREKKEP)],
  sarmal: ['Sarmal', cizgi('M1 1Q5 -4 0 -7T-9 0T2 11T16 -3T-3 -19T-22 2T2 25T27 4', MUREKKEP, 3.6)],
  buhar: ['Buhar', kume([[-14, 4, 8], [-5, -4, 9], [6, -2, 8], [-4, 7, 9]], '#fff') + kume([[13, -16, 6], [20, -20, 5], [20, -13, 5]], '#fff') + cizgi('M-9 2q4-5 9-2', '#a9a4b5', 2)],
  isilti: ['Işıltı', yol('M-6 -24Q-4 -5 14 -3Q-4 0-6 19Q-9 0-26 -3Q-9 -5-6 -24z', '#fff3c0') + yol('M17 4Q18 13 26 14Q18 15 17 24Q15 15 7 14Q15 13 17 4z', '#fff3c0', 2)],
  toz: ['Toz bulutu', kume([[-20, 6, 9], [-8, -2, 11], [7, 1, 11], [20, 7, 8]], '#efe6d2') + cizgi('M-32 14H34M-14 -1q5-6 11-2M6 0q6-4 9 2', '#a4967c', 2.2)],
  ampul: ['Aklına geldi', cizgi('M0 -36v-6M-20 -28l-5-5M20 -28l5-5M-27 -8h-7M27 -8h7', '#d98f1c', 3.6) + yol('M-9 9Q-9 3-14 -3Q-22 -24 0 -26T14 -3Q9 3 9 9z', '#ffe27a') + yol('M-8 9H8V18Q0 24-8 18z', '#c9ccd4') + cizgi('M-5 -6l4 5 5-5M-1 -1v9', MUREKKEP, 2)]
};
var ESYA = {
  kedi: ['Kedi', yol('M18 20Q36 20 32 2Q30 -8 38 -12', 'none', 10) + cizgi('M18 20Q36 20 32 2Q30 -8 38 -12', '#e8a15a', 5) + yol('M-16 24Q-20 0-7 -8H9Q22 2 20 24z', '#e8a15a') + yol('M-20 -28L-17 -9Q-16 4-1 4T15 -9L18 -28L7 -21H-9z', '#e8a15a') + daire(-8, -11, 2.4, MUREKKEP, YOK) + daire(6, -11, 2.4, MUREKKEP, YOK) + cizgi('M-1 -7v3q-4 3-6 0M-1 -4q4 3 6 0M-14 -5l-10-2M-14 -2l-9 2M12 -5l10-2M12 -2l9 2', MUREKKEP, 1.5) + yol('M-9 24Q-9 12-1 10T9 24z', '#fbe6cc', 1.8) + cizgi('M-3 -21v5M3 -21v5', '#b8702f', 2.2)],
  kopek: ['Köpek', yol('M22 0Q36 -4 34 -18', 'none', 10) + cizgi('M22 0Q36 -4 34 -18', '#b98457', 5) + yol('M-12 28V6Q-14 -8 4 -8H18Q28 -6 26 8V28H17V14H1V28z', '#b98457') + yol('M-34 -14Q-33 -30-16 -30T3 -14Q3 0-14 0Q-34 2-34 -14z', '#cf9b6d') + yol('M-6 -29Q9 -31 8 -10Q2 -4-3 -11Q-3 -22-6 -29z', '#7d5334') + yol('M-29 -28Q-40 -26-38 -10Q-33 -8-31 -16z', '#7d5334') + daire(-22, -17, 2.3, MUREKKEP, YOK) + daire(-10, -17, 2.3, MUREKKEP, YOK) + elips(-17, -9, 4.5, 3.3, MUREKKEP, YOK) + cizgi('M-17 -6q-4 5-8 1M-17 -6q4 5 7 1', MUREKKEP, 1.8) + yol('M-14 1Q-4 4 4 -4', 'none', 'stroke="#e2584d" stroke-width="5"')],
  kus: ['Kuş', cizgi('M-3 16v9M5 16v9M-7 25h7M1 25h8', '#c9772a', 2.6) + yol('M-24 -6Q-20 -22-6 -20Q8 -20 13 -4L32 -8L24 6Q18 18 2 18Q-18 18-18 0z', '#5f9fd6') + yol('M-24 -8L-35 -3L-21 1z', '#f0a732') + daire(-13, -9, 2.2, MUREKKEP, YOK) + yol('M-4 -2Q8 -4 17 6Q4 14-4 -2z', '#3b78c4', 2)],
  top: ['Top', daire(0, 6, 19, '#fff') + yol('M0 -3l8 6-3 9h-10l-3-9z', MUREKKEP) + cizgi('M0 -3v-9M8 3l9-3M5 12l6 9M-5 12l-6 9M-8 3l-9-3', MUREKKEP, 2)],
  kitap: ['Kitap', yol('M0 14Q-14 4-32 8V-16Q-14 -20 0 -10Q14 -20 32 -16V8Q14 4 0 14z', '#e2584d') + yol('M0 9Q-13 0-28 4V-18Q-12 -21 0 -12Q12 -21 28 -18V4Q13 0 0 9z', '#fff', 2) + cizgi('M0 -12V9M-22 -12q8-1 15 2M-22 -5q8-1 15 2M22 -12q-8-1-15 2M22 -5q-8-1-15 2', '#8c869c', 1.8)],
  canta: ['Sırt çantası', cizgi('M-8 -22Q-8 -32 0 -32T8 -22', MUREKKEP, 4) + yol('M-20 24V-8Q-20 -24 0 -24T20 -8V24z', '#3f9d78') + yol('M-13 24V6H13V24z', '#57b790') + cizgi('M-13 13H13M-20 -4H20', MUREKKEP, 2) + kutu(-3, -8, 6, 9, '#f4dfa0', 1.8)],
  semsiye: ['Şemsiye', cizgi('M0 -28V22Q0 32 9 31T16 24', MUREKKEP, 4.6) + yol('M-42 -4Q-38 -36 0 -38T42 -4Q34 -13 26 -4Q20 -13 13 -4Q6 -13 0 -4Q-6 -13-13 -4Q-20 -13-26 -4Q-34 -13-42 -4z', '#f0b84a') + cizgi('M0 -38Q-14 -24-13 -5M0 -38Q14 -24 13 -5', MUREKKEP, 1.8)],
  mektup: ['Mektup', kutu(-28, -18, 56, 38, '#fbf3df', 'rx="2"') + cizgi('M-28 -17L0 6L28 -17M-28 19L-8 0M28 19L8 0', MUREKKEP, 2.2) + daire(0, 6, 6, '#e2584d', 2)],
  kupa: ['Kupa', cizgi('M14 -6Q29 -8 27 5T13 15', MUREKKEP, 8) + cizgi('M14 -6Q29 -8 27 5T13 15', '#5f9fd6', 3.5) + yol('M-18 -14H15L12 20Q-2 25-15 20z', '#5f9fd6') + cizgi('M-16 0H14', '#fff', 5) + cizgi('M-8 -20q-5-5 0-10t0-9M4 -20q-5-5 0-10t0-9', '#a9a4b5', 2.8)],
  saksi: ['Saksı', cizgi('M0 4V-14', '#3f8450', 4) + yol('M0 -10Q-24 -8-24 -28Q-4 -30 0 -10z', '#5fae6b') + yol('M0 -14Q2 -36 22 -36Q24 -16 0 -14z', '#79c06f') + yol('M-16 6H16L12 28H-12z', '#d9704a') + kutu(-19, 1, 38, 8, '#e58a62')],
  kutu: ['Kutu', yol('M-30 -10H30V26H-30z', '#d6a56a') + yol('M-30 -10L-42 -22H-8L0 -10L8 -22H42L30 -10z', '#e6bd87') + kutu(-7, -10, 14, 13, '#f3e0b6', 1.8)]
};

/* ================= Balonlar ================= */
var BALON = { konus: 'Konuşma', dusun: 'Düşünce', fisilti: 'Fısıltı', bagir: 'Yüksek ses', anlat: 'Anlatıcı', ses: 'Ses sözcüğü' };
var olcek = null;
function genislik(t, b, k) { if (!olcek) olcek = document.createElement('canvas').getContext('2d'); olcek.font = yaziTipi(b, k); return olcek.measureText(t).width; }
function yaziTipi(b, k) { return k + ' ' + b + 'px Lexend, system-ui, sans-serif'; }
function satirla(t, en, b, k) {
  var s = [], satir = '';
  t.split(/\s+/).filter(Boolean).forEach(w => {
    while (genislik(w, b, k) > 210) { var n = w.length - 1; while (n > 1 && genislik(w.slice(0, n), b, k) > 205) n--; if (satir) { s.push(satir); satir = ''; } s.push(w.slice(0, n)); w = w.slice(n); }
    var y = satir ? satir + ' ' + w : w; if (satir && genislik(y, b, k) > en) { s.push(satir); satir = w; } else satir = y;
  });
  if (satir) s.push(satir); return s;
}
// { svg, yazi:[...], kutu } döndürür: yazı ayrıdır, çünkü resme indirirken tuvale ayrıca basılır
function balonCiz(o, kare) {
  var t = (o.m || '').trim(), ses = o.tur === 'ses', anlat = o.tur === 'anlat', b = ses ? 27 : 16.5, kal = ses ? 800 : o.tur === 'bagir' ? 700 : 500, ara = b * 1.18; if (ses) t = t.toLocaleUpperCase('tr');
  var L = satirla(t, ses ? 170 : anlat ? 220 : t.length < 20 ? 116 : t.length < 48 ? 146 : 184, b, kal), g = L.reduce((m, s) => Math.max(m, genislik(s, b, kal)), 0) || 34, h = (L.length || 1) * ara;
  var W = g / 2 + (anlat ? 10 : ses ? 24 : 15), H = h / 2 + (anlat ? 6 : ses ? 18 : 10), pay = ses || o.tur === 'bagir' ? 14 + W * .12 : o.tur === 'dusun' ? 9 : 4, x = Math.max(W + pay, Math.min(400 - W - pay, o.x)), y = Math.max(H + pay, Math.min(300 - H - pay, o.y)); if (W + pay > 200) x = 200;
  var d, dolgu = anlat ? '#fdeeb9' : ses ? '#f8cf4e' : '#fff', kuyruk = '', ek = '', i, n, r = Math.min(H, 24);
  if (anlat) d = 'M' + sayi(x - W) + ' ' + sayi(y - H) + 'h' + sayi(2 * W) + 'v' + sayi(2 * H) + 'h' + sayi(-2 * W) + 'z';
  else if (ses || o.tur === 'bagir') { n = ses ? 15 : 18; d = ''; for (i = 0; i < n * 2; i++) { var a = i / n * Math.PI, dis = i % 2 ? 1.06 : 1.06 + 13 / Math.max(W, 40) + (i % 6 === 0 ? .07 : 0), ux = Math.cos(a), uy = Math.sin(a), us = Math.pow(Math.pow(Math.abs(ux), 3) + Math.pow(Math.abs(uy), 3), -1 / 3); d += (i ? 'L' : 'M') + sayi(x + ux * us * W * dis) + ' ' + sayi(y + uy * us * (H + (i % 2 ? 0 : 7)) * 1.06); } d += 'z'; }
  else if (o.tur === 'dusun') { // kenarı dilimli bulut
    var cev = [], nx = Math.max(2, Math.round(2 * W / 24)), ny = Math.max(1, Math.round(2 * H / 24)), p = 5; for (i = 0; i < nx; i++) cev.push([x - W + p + (2 * W - 2 * p) * i / nx, y - H]); for (i = 0; i < ny; i++) cev.push([x + W, y - H + p + (2 * H - 2 * p) * i / ny]); for (i = 0; i < nx; i++) cev.push([x + W - p - (2 * W - 2 * p) * i / nx, y + H]); for (i = 0; i < ny; i++) cev.push([x - W, y + H - p - (2 * H - 2 * p) * i / ny]);
    d = 'M' + sayi(cev[0][0]) + ' ' + sayi(cev[0][1]); for (i = 1; i <= cev.length; i++) { var c = cev[i % cev.length], o0 = cev[i - 1], uz = Math.hypot(c[0] - o0[0], c[1] - o0[1]) * .58; d += 'A' + sayi(uz) + ' ' + sayi(uz) + ' 0 0 1 ' + sayi(c[0]) + ' ' + sayi(c[1]); } d += 'z';
  } else { var e = sayi(2 * (W - r)), f = sayi(2 * (H - r)); r = sayi(r); d = `M${sayi(x - W + r)} ${sayi(y - H)}h${e}q${r} 0 ${r} ${r}v${f}q0 ${r} ${-r} ${r}h${-e}q${-r} 0 ${-r} ${-r}v${-f}q0 ${-r} ${r} ${-r}z`; }
  var kisi = anlat || ses || o.kim === 'yok' ? null : konusan(o, kare, x, y);
  if (kisi) {
    var b0 = basYeri(kisi), dx = b0.x - x, dy = b0.y - y, u = Math.hypot(dx, dy) || 1, k0 = Math.min(W / Math.max(Math.abs(dx), .01), H / Math.max(Math.abs(dy), .01)), son = (u - b0.r - 5) / u;
    if (son < k0 + .03) son = Math.min(1, k0 + 13 / u);
    var ucx = x + dx * son, ucy = y + dy * son, kx = x + dx * k0, ky = y + dy * k0;
    if (o.tur === 'dusun') [[.3, 6], [.66, 4.2], [.96, 2.8]].forEach(q => { ek += daire(sayi(kx + (ucx - kx) * q[0] + 2), sayi(ky + (ucy - ky) * q[0] + 4), q[1], '#fff', 2.2); });
    else { var tx = x + dx * k0 * .72, ty = y + dy * k0 * .72, px = -dy / u * 9, py = dx / u * 9; kuyruk = 'M' + sayi(tx + px) + ' ' + sayi(ty + py) + 'Q' + sayi((tx + ucx) / 2 + px * .9) + ' ' + sayi((ty + ucy) / 2 + py * .9) + ' ' + sayi(ucx) + ' ' + sayi(ucy) + 'Q' + sayi((tx + ucx) / 2 - px * .2) + ' ' + sayi((ty + ucy) / 2 - py * .2) + ' ' + sayi(tx - px) + ' ' + sayi(ty - py) + 'z'; }
  }
  var cev2 = 'stroke-width="' + (o.tur === 'bagir' || ses ? 6 : 4.8) + '"' + (o.tur === 'fisilti' ? ' stroke-dasharray="7 6" stroke-linecap="butt"' : ''), don = ses ? -5 : 0, svg = yol(d, dolgu, cev2) + (kuyruk ? yol(kuyruk, dolgu, cev2) : '') + yol(d, dolgu, YOK) + (kuyruk ? yol(kuyruk, dolgu, YOK) : '') + ek;
  if (!L.length) svg += daire(x - 13, y, 3.6, MUREKKEP, YOK) + daire(x, y, 3.6, MUREKKEP, YOK) + daire(x + 13, y, 3.6, MUREKKEP, YOK);
  if (don) svg = grup(svg, 'rotate(' + don + ' ' + sayi(x) + ' ' + sayi(y) + ')');
  return { svg: svg, x: x, y: y, yazi: L.map((s, i) => { return { t: s, x: sayi(x), y: sayi(y - h / 2 + ara * i + b * .96), b: b, k: kal, d: don, ox: sayi(x), oy: sayi(y), W: W, H: H }; }) };
}
function konusan(o, kare, x, y) { // seçilen kişi ya da en yakındaki
  var k = kare.o.filter(q => q.t === 'k'), s = k.find(q => q.id === o.kim); if (s) return s;
  return k.sort((p, q) => { var a = basYeri(p), b = basYeri(q); return Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y); })[0] || null;
}
function kacir(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

/* ================= Kareyi birleştir ================= */
function ogeAdi(o) { return o.t === 'k' ? KISI[o.kim].ad + ', ' + DURUS[o.durus].ad.toLocaleLowerCase('tr') + ', ' + YUZ[o.yuz].toLocaleLowerCase('tr') : o.t === 'b' ? BALON[o.tur] + ' balonu: ' + (o.m.trim() || 'boş') : (o.t === 'e' ? EFEKT : ESYA)[o.ne][0]; }
function kareAdi(k) { return YER[k.y].ad + ', ' + ISIK[k.i][0].toLocaleLowerCase('tr') + '. ' + (k.o.length ? k.o.map(ogeAdi).join('. ') + '.' : 'Henüz kimse yok.'); }
function kareIci(k, etkin, yazilar) { // etkin: tezgâhta odaklanabilen öğeler
  var arka = grup(YER[k.y].ciz(k), '', 'stroke="#4a4258" stroke-width="1.8"'), is = ISIK[k.i], on = '', balon = '';
  if (is[1]) arka += kutu(-5, -5, 410, 310, is[1], YOK + ' opacity="' + is[2] + '"'); var odak = '', hava = ''; (k.kat || []).forEach(n => { if (n === 'odak' || n === 'hiz') odak += KATMAN[n][1](); else hava += KATMAN[n][1](); });
  k.o.forEach(o => {
    var ic; if (o.t === 'b') { var b = balonCiz(o, k); ic = b.svg + b.yazi.map(y => { if (yazilar) { yazilar.push(y); return ''; } return '<text x="' + y.x + '" y="' + y.y + '" font-size="' + y.b + '" font-weight="' + y.k + '" text-anchor="middle" fill="' + MUREKKEP + '" stroke="none" font-family="Lexend,system-ui,sans-serif"' + (y.d ? ' transform="rotate(' + y.d + ' ' + y.ox + ' ' + y.oy + ')"' : '') + '>' + kacir(y.t) + '</text>'; }).join(''); }
    else { var q = o.olc * (o.t === 'k' ? KISI[o.kim].boy || 1 : 1); ic = grup(o.t === 'k' ? golge(o) + kisiCiz(o) : daire(0, 0, 26, '#fff', YOK + ' opacity="0"') + (o.t === 'e' ? EFEKT : ESYA)[o.ne][1], 'translate(' + sayi(o.x) + ' ' + sayi(o.y) + ') scale(' + sayi(o.yon * q * 100) / 100 + ' ' + sayi(q * 100) / 100 + ')'); }
    if (etkin) ic = '<g class="cr-oge" data-o="' + o.id + '" tabindex="0" role="button" aria-label="' + kacir(ogeAdi(o)) + '">' + ic + '</g>';
    if (o.t === 'b') balon += ic; else on += ic;
  });
  return '<g stroke="' + MUREKKEP + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">' + arka + odak + on + hava + balon + '</g>';
}
function kareSvg(k, etkin) { return '<svg viewBox="0 0 400 300" ' + (etkin ? 'role="group"' : 'role="img"') + ' aria-label="' + kacir(kareAdi(k)) + '">' + kareIci(k, etkin) + '</svg>'; }
function kisi(kim, x, durus, yuz, ek) { return Object.assign({ t: 'k', kim: kim, x: x, y: 278, olc: 1, yon: 1, durus: durus, yuz: yuz }, ek); }
function balon(tur, m, x, y, kim) { return { t: 'b', tur: tur, m: m, x: x, y: y, kim: kim == null ? 'yakin' : kim }; }
function sey(t, ne, x, y, olc, yon) { return { t: t, ne: ne, x: x, y: y, olc: olc || 1, yon: yon || 1 }; }
function kare(y, i, o, ip, kat) { return { y: y, i: i, o: (o || []).map((q, n) => { return Object.assign({ id: n + 1 }, q); }), ip: ip || '', kat: kat || [] }; }

/* ================= Hazır başlangıçlar ================= */
var BASLANGIC = [
  { id: 'okul', ad: 'Yeni okulun ilk günü', soz: 'Zehra bahçede kimseyi tanımıyor.', d: ['Tedirginlik', 'Merak', 'Umut'], k: () => { return [
    kare('bahce', 'gun', [kisi('zehra', 128, 'onde', 'yerde'), kisi('kerem', 292, 'anlatan', 'gulen', { olc: .72, y: 236 }), kisi('elif', 350, 'duran', 'kahkaha', { olc: .72, y: 236, yon: -1 }), balon('dusun', 'Burada kimseyi tanımıyorum.', 128, 44, 1)], 'Zehra’nın duruşu ne anlatıyor? İstersen balonu değiştir.'),
    kare('sinif', 'gun', [kisi('baran', 276, 'sallayan', 'gulen', { yon: -1 }), kisi('zehra', 116, 'duran', 'kocaman'), balon('konus', 'Yanım boş, gel istersen.', 250, 42, 1)], 'Zehra ne düşünüyor olabilir? Ona bir balon ekle.'),
    kare('sinif', 'gun', [], 'Zehra hemen mi oturuyor, yoksa bir an duruyor mu? Kareyi sen kur.'), kare('bahce', 'aksam', [], 'Günün sonu. Kim kimin yanında yürüyor?')]; } },
  { id: 'kupa', ad: 'Mutfaktaki ses', soz: 'Kupa kırıldı, evde bir sessizlik var.', d: ['Suçluluk', 'Pişmanlık', 'Rahatlama'], k: () => { return [
    kare('mutfak', 'gun', [kisi('kerem', 236, 'yanakta', 'kocaman'), balon('ses', 'Şangır', 104, 76), sey('e', 'toz', 112, 268, .9)], 'İlk kare hazır. Kerem’in yüzünü değiştirip farkına bakabilirsin.', ['odak']),
    kare('mutfak', 'gun', [kisi('kerem', 108, 'onde', 'gergin'), kisi('nermin', 292, 'duran', 'kaskalkik', { yon: -1 }), balon('konus', 'O ses neydi?', 286, 36, 2)], 'Kerem ne söylüyor? Belki yalnızca düşünüyor.'),
    kare('oda', 'aksam', [], 'Kerem odasında. Aklından geçeni bir düşünce balonuna yaz.'), kare('mutfak', 'aksam', [], 'Son kare. Söz mü var, yoksa birlikte yapılan bir iş mi?')]; } },
  { id: 'durak', ad: 'Dolu geçen otobüs', soz: 'Yağmurlu durakta iki kişi bekliyor.', d: ['Hayal kırıklığı', 'Kaygı', 'Şefkat'], k: () => { return [
    kare('durak', 'gun', [kisi('elif', 126, 'gosteren', 'catik'), kisi('hasan', 262, 'duran', 'sakin', { yon: -1 }), balon('bagir', 'Bu da dolu!', 116, 42, 1)], 'Elif’in acelesi neden? Bir düşünce balonu bunu anlatabilir.', ['yagmur']),
    kare('durak', 'gun', [kisi('hasan', 262, 'anlatan', 'gulen', { yon: -1 }), kisi('elif', 126, 'bagli', 'asagi'), sey('s', 'semsiye', 332, 236, 1.1)], 'Hasan Dede ne diyor? Kısa bir söz yeter.', ['yagmur']),
    kare('durak', 'aksam', [], 'Beklerken ne değişti? Yağmur sürüyor mu?'), kare('sokak', 'aksam', [], 'Yolculuk nasıl bitti?')]; } },
  { id: 'kedi', ad: 'Pamuk nerede?', soz: 'Baran’ın kedisi akşam eve dönmedi.', d: ['Kaygı', 'Umut', 'Sevinç'], k: () => { return [
    kare('sokak', 'aksam', [kisi('baran', 150, 'kosan', 'gergin'), balon('bagir', 'Pamuk!', 146, 44, 1)], 'Hız çizgileri koşuyu gösteriyor. Efekt bölümünden kaldırabilirsin.', ['hiz']),
    kare('sokak', 'gece', [kisi('nermin', 278, 'gosteren', 'gulen', { yon: 1 }), kisi('baran', 118, 'duran', 'dolu'), balon('konus', 'Az önce şuradan geçti.', 262, 38, 1)], 'Baran buna inanıyor mu? Yüzünü sen seç.'),
    kare('park', 'gece', [sey('s', 'kedi', 300, 250, 1.1)], 'Pamuk burada. Peki Baran karenin neresinde?'), kare('oda', 'gece', [], 'Bu kare konuşmasız olabilir mi?')]; } },
  { id: 'liste', ad: 'Listede olmayan ad', soz: 'Takım açıklandı. Zehra listeye bakıyor.', d: ['Hayal kırıklığı', 'Kıskançlık', 'Gurur'], k: () => { return [
    kare('bahce', 'gun', [kisi('elif', 278, 'sevinen', 'kahkaha', { yon: -1, y: 282 }), kisi('zehra', 118, 'duran', 'asagi'), balon('bagir', 'Seçilmişim!', 278, 32, 1)], 'Aynı karede iki ayrı duygu var. Zehra’nın balonu eksik.'),
    kare('bahce', 'gun', [kisi('zehra', 200, 'onde', 'yerde', { olc: 1.3, y: 344 }), balon('dusun', 'Sevinmem gerekmez mi?', 112, 54, 1)], 'Yakından çizilen kişi büyür. Bu karede yalnız kalsın mı?'),
    kare('bahce', 'aksam', [sey('s', 'top', 236, 262)], 'Top kimin ayağında?'), kare('sokak', 'aksam', [], 'İki arkadaş eve dönerken ne konuşuyor?')]; } },
  { id: 'not', ad: 'Kitabın içindeki not', soz: 'Rafta unutulmuş bir kitap, içinde bir kâğıt.', d: ['Merak', 'Hayret', 'Heyecan'], k: () => { return [
    kare('kutuphane', 'gun', [kisi('kerem', 190, 'okuyan', 'kaskalkik', { olc: 1.15, y: 284 }), balon('anlat', 'Kitabı yıllardır kimse açmamıştı.', 200, 24), sey('e', 'isilti', 270, 160, .8)], 'Anlatıcı kutusu, resmin gösteremediğini söyler.'),
    kare('duz', 'gun', [sey('s', 'mektup', 200, 196, 2.3), balon('anlat', 'Bunu bulduysan, sıra sende.', 200, 72)], 'Yakın çekim. Notta başka ne yazıyor olabilir?', ['odak']),
    kare('kutuphane', 'aksam', [], 'Kerem notu kime gösteriyor? Belki de kimseye.'), kare('kutuphane', 'gun', [], 'Kitap rafa geri dönüyor. İçinde yeni bir not var mı?')]; } },
  { id: 'iskele', ad: 'Taşınmadan önceki gün', soz: 'İki arkadaş son kez iskelede.', d: ['Özlem', 'Üzüntü', 'Minnettarlık'], k: () => { return [
    kare('iskele', 'gun', [kisi('elif', 150, 'tabure', 'asagi'), kisi('baran', 254, 'tabure', 'sakin', { yon: -1 }), balon('konus', 'Yarın bu saatte yoldasın.', 150, 40, 1)], 'Baran’ın cevabı ne? Susması da bir cevaptır.'),
    kare('iskele', 'aksam', [kisi('baran', 246, 'anlatan', 'gulen', { yon: -1 }), kisi('elif', 132, 'duran', 'dolu'), sey('s', 'kutu', 196, 244, .7)], 'Kutunun içinde ne var? Bir balonla anlat ya da sakla.'),
    kare('oda', 'gece', [], 'Aynı gece, iki ayrı oda. Hangisini çizeceksin?'), kare('iskele', 'gun', [], 'Aradan zaman geçti. İskelede kim var?')]; } },
  { id: 'perde', ad: 'Perde açılmadan', soz: 'Sahne sırası az sonra Kerem’de.', d: ['Heyecan', 'Kaygı', 'Gurur'], k: () => { return [
    kare('sahne', 'gun', [kisi('kerem', 128, 'yanakta', 'gergin'), kisi('zehra', 270, 'anlatan', 'gulen', { yon: -1 }), sey('e', 'ter', 178, 90, .8), balon('dusun', 'İlk cümle neydi?', 108, 34, 1)], 'Zehra ona ne söylüyor? Kısa ve gerçek bir söz bul.'),
    kare('sahne', 'gun', [kisi('kerem', 200, 'duran', 'kocaman'), balon('ses', 'Tık', 322, 74)], 'Işık yandı. Bu karede sessizlik mi var, ses mi?', ['odak']),
    kare('sahne', 'gun', [], 'İlk cümle çıktı mı? Çıkmadıysa ne oldu?'), kare('bahce', 'aksam', [], 'Oyundan sonra. Kim kime ne anlatıyor?')]; } }
];
var FIKIR = ['Bu kareyi konuşmasız bırak. Yalnızca duruş ve yüz anlatsın.', 'Kişilerden birini iyice büyüt, ayakları kareden taşsın. Yakından bakınca ne değişiyor?', 'Birini küçült ve köşeye koy. Kocaman bir yerde tek başına nasıl görünüyor?', 'Söylenen ile düşünülen farklı olsun: aynı kişiye hem konuşma hem düşünce balonu ver.', 'Işığı değiştir. Aynı sahne akşam olunca aynı duyguyu mu taşıyor?', 'İki kişinin sırtını birbirine çevir. Sonraki karede ne olur?', 'Karenin bir kenarını boş bırak. Orada kim eksik?', 'Yüzü sakin bırak, duyguyu efektle ya da bir eşyayla anlat.', 'Bir anlatıcı kutusuna yalnızca zamanı yaz: “Üç gün sonra…”', 'Önceki karenin kopyasını al ve tek bir şeyi değiştir: yalnızca yüzü.', 'Kedi, kuş ya da köpek olanları izlesin. O ne fark ediyor?', 'Bir ses sözcüğü ekle: Tık, Pat, Hışır, Güm. Sesi kim duydu?', 'Karedeki en önemli şeyi ortadan biraz kenara al. Göz önce nereye gidiyor?', 'Balondaki sözü kısalt. Üç sözcük yetiyor mu?', 'Son karede ilk karedeki duruşu yeniden kullan. Aynı duruş şimdi başka bir şey mi anlatıyor?', 'Bir kişi konuşsun, öbürü yalnızca dinlesin. Dinleyenin yüzü ne söylüyor?'];

/* ================= Kapak ================= */
var KAPAK = (() => {
  var K = [kare('park', 'gun', [kisi('zehra', 122, 'sallayan', 'gulen', { y: 292, olc: 1.15 }), kisi('kerem', 286, 'duran', 'sakin', { y: 292, olc: 1.15, yon: -1 }), balon('konus', '', 214, 40, 1)]), kare('duz', 'gun', [kisi('kerem', 200, 'yanakta', 'kocaman', { y: 400, olc: 1.75 })], '', ['odak']), kare('sokak', 'gece', [kisi('baran', 186, 'kosan', 'kahkaha', { y: 288, olc: 1.2 })], '', ['hiz']), kare('iskele', 'aksam', [kisi('elif', 122, 'tabure', 'kapali', { y: 290, olc: 1.15 }), kisi('baran', 268, 'sevinen', 'kahkaha', { y: 290, olc: 1.1, yon: -1 })])];
  function yer(k, x, y) { return '<svg x="' + x + '" y="' + y + '" width="100" height="75" viewBox="0 0 400 300">' + kareIci(k) + '</svg>' + kutu(x, y, 100, 75, 'none', 'stroke="' + MUREKKEP + '" stroke-width="2"'); }
  return '<svg viewBox="0 0 320 180">' + kutu(0, 0, 320, 180, '#2f6f63') + cizgi('M0 34H320M0 78H320M0 124H320M0 166H320', '#28615a', 2) + grup(kutu(44, 6, 222, 176, '#1b3f3a', 'opacity=".5"') + kutu(38, 0, 222, 176, KAGIT) + yer(K[0], 46, 8) + yer(K[1], 152, 8) + yer(K[2], 46, 91) + yer(K[3], 152, 91), 'rotate(-4 150 90)') +
    grup(yol('M0 0H92V13H0z', '#f0b84a') + yol('M0 4.5H92V8.5H0z', '#d9962c', YOK) + yol('M0 0L-20 6.5L0 13z', '#f6dcb4') + yol('M-13 4.3L-20 6.5L-13 8.7z', MUREKKEP) + kutu(92, 0, 8, 13, '#c9ccd4') + yol('M100 0H108Q113 0 113 6.5T108 13H100z', '#e58aa6'), 'translate(262 164) rotate(-68)', 'stroke="' + MUREKKEP + '" stroke-width="2" stroke-linejoin="round"') +
    grup(yol('M-16 -10H16L13 14H-13z', '#cf4a52') + elips(0, -10, 16, 5, '#e2584d') + elips(0, -10, 11, 3, MUREKKEP), 'translate(26 146)', 'stroke="' + MUREKKEP + '" stroke-width="2"') + '</svg>';
})();

/* ================= Etkinlik ================= */
DO.atolye.ekle({
  id: 'cizgi-roman', ad: 'Çizgi Roman Masası', oda: 'uret', ikon: 'panels-top-left', sure: '8 dk', sira: 1, kapak: KAPAK,
  ozet: 'Üç dört kareye bir an sığdır: yeri, kişileri ve balonları sen seç.',
  kur: (kok, a) => {
    var el = a.el, S = a.yukle(null), i = 0, secili = null, gecmis = [], sekme = 'kisi', sahne, tez, serit, panel, ipucu, geriD, masa, imza = 0, sordu = false;
    if (!S || !Array.isArray(S.k) || S.k.length !== 4 || !S.k.every(k => { return k && YER[k.y] && ISIK[k.i] && Array.isArray(k.o) && k.o.every(o => o.t === 'k' ? KISI[o.kim] && DURUS[o.durus] && YUZ[o.yuz] : o.t === 'b' ? BALON[o.tur] : (o.t === 'e' ? EFEKT : ESYA)[o.ne]); })) S = null;
    if (S) { S.ad = String(S.ad || ''); S.cizen = String(S.cizen || ''); S.n = S.n === 3 ? 3 : 4; S.d = (Array.isArray(S.d) ? S.d : []).filter(q => DO.duygu(q)); S.k.forEach(k => { k.o.forEach((o, n) => { o.id = +o.id || 100 + n; o.x = +o.x || 200; o.y = +o.y || 150; if (o.t === 'b') o.m = String(o.m || ''); else { o.olc = +o.olc || 1; o.yon = o.yon < 0 ? -1 : 1; } }); }); }
    function dugme(sinif, icerik, f, ek) { return el('button', Object.assign({ type: 'button', class: sinif, onclick: f }, ek || {}), icerik); }
    function simge(ikon, ad, f) { return dugme('cr-simge', ikon, f, { 'aria-label': ad, title: ad }); }
    function K() { return S.k[i]; }
    function oge(id) { return K().o.find(o => o.id === id) || null; }
    function sakla() { a.kaydet(S); }
    function anla() { gecmis.push(JSON.stringify(S.k)); if (gecmis.length > 40) gecmis.shift(); if (geriD) geriD.disabled = false; }
    function degis(f) { anla(); f(); sakla(); ciz(); }

    /* ---------- 1. Başlangıç ---------- */
    function giris() {
      function basla(b) { var dolu = S && S.k.some(k => k.o.length); S = { ad: b ? b.ad : '', cizen: S ? S.cizen : '', n: 4, d: b ? b.d.slice() : [], v: b ? b.d.slice() : [], k: b ? b.k() : [kare('duz', 'gun', [], 'Önce yeri seç, sonra birini ekle.'), kare('duz', 'gun', [], 'Ne değişti? Yer, ışık ya da yüz.'), kare('duz', 'gun', [], 'Dönüm noktası burası olabilir.'), kare('duz', 'gun', [], 'Son kare. Her şeyi açıklamak zorunda değil.')] }; i = 0; gecmis = []; secili = null; sekme = b ? 'kisi' : 'yer'; sakla(); if (dolu) a.bildir('Yeni sayfa açıldı.'); tezgah(true); }
      kok.replaceChildren(el('div', { class: 'cr-ac' }, [el('p', { class: 'giris' }, 'Bir çizgi roman sayfası, seçilmiş birkaç andan oluşur. Hazır bir başlangıç al, kalan kareleri sen kur. Çizmen gerekmiyor: yerler, kişiler ve balonlar masada.'),
        S ? el('div', { class: 'cr-kaldi' }, [dugme('dugme', [a.ikon('history'), 'Kaldığın sayfayı aç'], () => { i = 0; tezgah(true); }), el('p', { class: 'kucuk soluk' }, 'Yeni bir başlangıç seçersen bu cihazdaki eski sayfanın yerine geçer.')]) : null,
        el('div', { class: 'cr-basla' }, BASLANGIC.map(b => { return dugme('cr-kart', [el('span', { class: 'cr-res', 'aria-hidden': 'true', html: kareSvg(b.k()[0]) }), el('strong', {}, b.ad), el('span', {}, b.soz)], () => { basla(b); }); }).concat(
          dugme('cr-kart cr-bos', [el('span', { class: 'cr-res', 'aria-hidden': 'true' }, a.ikon('pencil')), el('strong', {}, 'Boş sayfa'), el('span', {}, 'Yerinden sözüne kadar senin öykün.')], () => { basla(null); })))]));
    }

    /* ---------- 2. Tezgâh ---------- */
    function tezgah(bas) {
      sahne = el('div', { class: 'cr-kare' }); tez = el('div', { class: 'cr-tezgah' }, sahne); serit = el('div', { class: 'cr-serit', role: 'group', 'aria-label': 'Kareler' }); ipucu = el('p', { class: 'cr-ipucu', role: 'status' }); panel = el('div', { class: 'cr-panel' });
      geriD = simge(a.ikon('undo-2'), 'Son değişikliği geri al', () => { if (!gecmis.length) return; S.k = JSON.parse(gecmis.pop()); secili = null; sakla(); ciz(); panelCiz(); geriD.disabled = !gecmis.length; a.bildir('Geri alındı.'); }); geriD.disabled = !gecmis.length;
      var arac = el('div', { class: 'cr-arac' }, [geriD, dugme('dugme ikincil', [a.ikon('lightbulb'), 'Kare fikri ver'], () => { var f; do f = FIKIR[Math.floor(Math.random() * FIKIR.length)]; while (f === ipucu.textContent); ipucu.textContent = f; }), dugme('dugme ikincil', [a.ikon('copy'), 'Öncekini kopyala'], () => { if (!i) return; degis(() => { var y = JSON.parse(JSON.stringify(S.k[i - 1])); y.ip = K().ip; S.k[i] = y; secili = null; }); panelCiz(); a.bildir((i) + '. kare buraya kopyalandı.'); }, { 'data-is': 'kopya' })]);
      var sayisi = el('fieldset', { class: 'cr-sayi' }, [el('legend', { class: 'gizli-metin' }, 'Sayfadaki kare sayısı')].concat([3, 4].map(n => { return el('label', {}, [el('input', { type: 'radio', name: 'cr-n', value: n, checked: S.n === n, onchange: () => { S.n = n; if (i >= n) { i = n - 1; secili = null; panelCiz(); } sakla(); ciz(); } }), n + ' kare']); })));
      masa = el('div', { class: 'cr-duzen' }, [el('div', { class: 'cr-sol' }, [tez, ipucu, el('div', { class: 'cr-alt' }, [serit, sayisi]), arac, el('p', { class: 'kucuk soluk cr-nasil', id: 'cr-nasil' }, ['Karedeki kişiye, balona ya da eşyaya dokun: seçenekleri açılır. Sürükleyerek taşıyabilirsin.', el('span', { class: 'cr-klavye' }, ' Klavyede: Tab ile seç, ok tuşlarıyla taşı, + ve - ile boyutlandır, Delete ile çıkar.')])]), el('div', { class: 'cr-sag' }, [panel, el('div', { class: 'cr-son' }, dugme('dugme', [a.ikon('book-open'), 'Sayfayı gör'], sayfa))])]);
      kok.replaceChildren(masa); ciz(); panelCiz(); if (bas) { kok.parentNode.scrollTop = 0; DO.$('.cr-serit button', kok).focus({ preventScroll: true }); }
    }
    function ciz(yalnizSahne) {
      var odak = document.activeElement && document.activeElement.closest && document.activeElement.closest('.cr-oge'), od = odak && odak.dataset.o; sahne.innerHTML = kareSvg(K(), true); sahne.firstChild.setAttribute('aria-describedby', 'cr-nasil'); secimCiz();
      if (od) { var g = DO.$('[data-o="' + od + '"]', sahne); if (g) g.focus({ preventScroll: true }); }
      if (yalnizSahne) return; ipucu.textContent = K().ip || ''; var b = document.activeElement && document.activeElement.closest('.cr-serit') ? i : -1;
      serit.replaceChildren.apply(serit, S.k.slice(0, S.n).map((k, n) => { return dugme('cr-kucuk', [el('span', { 'aria-hidden': 'true', html: kareSvg(k) }), el('b', {}, String(n + 1))], () => { i = n; secili = null; ciz(); panelCiz(); }, { 'aria-label': n + 1 + '. kare', 'aria-pressed': String(n === i) }); })); if (b >= 0) serit.children[i].focus({ preventScroll: true });
      var kp = DO.$('[data-is=kopya]', kok); if (kp) kp.disabled = !i;
    }
    function secimCiz() { // seçili öğenin çevresine kesik çizgi
      var g = secili && DO.$('[data-o="' + secili + '"]', sahne), v = DO.$('svg', sahne); if (!g) return; g.setAttribute('aria-pressed', 'true'); var k = g.getBBox(), n = 5, x = Math.max(3, k.x - n), y = Math.max(3, k.y - n), x2 = Math.min(397, k.x + k.width + n), y2 = Math.min(297, k.y + k.height + n);
      var d = 'M' + sayi(x) + ' ' + sayi(y) + 'H' + sayi(x2) + 'V' + sayi(y2) + 'H' + sayi(x) + 'z'; v.insertAdjacentHTML('beforeend', '<g pointer-events="none">' + yol(d, 'none', 'stroke="#fff" stroke-width="4.5"') + yol(d, 'none', 'stroke="#1f6b52" stroke-width="2.2" stroke-dasharray="8 5"') + '</g>');
    }
    function sinirla(o) { var k = o.t === 'k'; o.x = sayi(Math.max(k ? -30 : 0, Math.min(k ? 430 : 400, o.x))); o.y = sayi(Math.max(k ? 110 : 0, Math.min(k ? 480 : 300, o.y))); }
    function kaydir(o, dx, dy) { anla(); if (o.t === 'b') { var b = balonCiz(o, K()); o.x = b.x; o.y = b.y; } o.x += dx; o.y += dy; sinirla(o); sakla(); ciz(); }
    function boyut(o, q) { if (o.t === 'b') return; degis(() => { o.olc = sayi(Math.max(.4, Math.min(2.6, o.olc * q)) * 100) / 100; }); }
    function sil(o) { degis(() => { K().o = K().o.filter(q => q !== o); K().o.forEach(q => { if (q.kim === o.id) q.kim = 'yakin'; }); secili = null; }); panelCiz(); a.bildir('Çıkarıldı. İstersen geri alabilirsin.'); DO.$('[role=tab][tabindex="0"]', panel).focus({ preventScroll: true }); }
    function sec(id, odakla) { secili = id; ciz(true); panelCiz(); if (odakla) { var h = DO.$('.cr-secili h3', panel); if (h) h.focus({ preventScroll: true }); } }

    // Sürükleme, dokunma ve klavye: dinleyiciler kökte durur, tezgâh yeniden kurulsa da çalışır
    var tut = null;
    a.dinle(kok, 'pointerdown', e => { if (!sahne || !sahne.contains(e.target) || e.button) return; var g = e.target.closest('.cr-oge'); if (!g) { if (secili) { secili = null; ciz(true); panelCiz(); } return; } var o = oge(+g.dataset.o), b = o.t === 'b' ? balonCiz(o, K()) : o; tut = { o: o, x: e.clientX, y: e.clientY, ox: b.x, oy: b.y, q: 400 / sahne.clientWidth, id: e.pointerId, oynadi: false }; if (secili !== o.id) sec(o.id); e.preventDefault(); });
    a.dinle(window, 'pointermove', e => { if (!tut || e.pointerId !== tut.id) return; var dx = e.clientX - tut.x, dy = e.clientY - tut.y; if (!tut.oynadi) { if (Math.hypot(dx, dy) < 4) return; tut.oynadi = true; anla(); } tut.o.x = tut.ox + dx * tut.q; tut.o.y = tut.oy + dy * tut.q; sinirla(tut.o); if (!imza) imza = requestAnimationFrame(() => { imza = 0; if (sahne && sahne.isConnected) ciz(true); }); });
    function birak(e) { if (!tut || e.pointerId !== tut.id) return; if (tut.oynadi) { sakla(); ciz(); } else if (masa && masa.isConnected) panelGoster(); tut = null; } a.dinle(window, 'pointerup', birak); a.dinle(window, 'pointercancel', birak);
    a.dinle(kok, 'touchstart', e => { if (e.target.closest && e.target.closest('.cr-oge') && e.cancelable) e.preventDefault(); }, { passive: false }); // öğe tutulunca sayfa kaymasın
    a.dinle(kok, 'keydown', e => {
      var g = e.target.closest && e.target.closest('.cr-oge'); if (!g) return; var o = oge(+g.dataset.o), ad = e.shiftKey ? 24 : 6, y = { ArrowLeft: [-ad, 0], ArrowRight: [ad, 0], ArrowUp: [0, -ad], ArrowDown: [0, ad] }[e.key]; if (!o) return;
      if (y) { e.preventDefault(); if (secili !== o.id) sec(o.id); kaydir(o, y[0], y[1]); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec(o.id, true); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); sil(o); } else if (e.key === '+' || e.key === '=' || e.key === '-') { e.preventDefault(); boyut(o, e.key === '-' ? 1 / 1.12 : 1.12); }
    });

    /* ---------- Sağ taraf: ekleme sekmeleri ya da seçili öğe ---------- */
    var SEKME = { yer: { ad: 'Yer', ikon: 'map-pin' }, kisi: { ad: 'Kişi', ikon: 'users' }, balon: { ad: 'Balon', ikon: 'message-circle' }, efekt: { ad: 'Efekt', ikon: 'zap' }, esya: { ad: 'Eşya', ikon: 'backpack' } };
    function ekle(o, soz) { if (K().o.length >= 14) { a.bildir('Bu kare epey doldu. Bir şey çıkarıp yenisini ekleyebilirsin.'); return; } anla(); o.id = K().o.reduce((m, q) => Math.max(m, q.id), 0) + 1; K().o.push(o); secili = o.id; sakla(); ciz(); panelCiz(); a.bildir(soz + ' kareye eklendi.'); var h = DO.$('.cr-secili .alan', panel) || DO.$('.cr-secili h3', panel); if (h) h.focus({ preventScroll: true }); panelGoster(); }
    // Telefonda sahne üstte sabit durur: seçenekleri hemen altına getir
    function panelGoster() { var g = kok.parentNode; if (getComputedStyle(tez).position !== 'sticky' && !masa.classList.contains('cr-yaziyor')) return; g.scrollTop += panel.getBoundingClientRect().top - Math.max(g.getBoundingClientRect().top, tez.getBoundingClientRect().bottom) - 12; }
    function bosYer() { var x = [130, 280, 205, 60, 350], k = K().o.filter(o => o.t === 'k'); return x.find(n => { return !k.some(o => Math.abs(o.x - n) < 55); }) || 200; }
    function kucukSvg(kutusu, ic) { return '<svg viewBox="' + kutusu + '" aria-hidden="true"><g stroke="' + MUREKKEP + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">' + ic + '</g></svg>'; }
    function secenekler(baslik, ad, liste, deger, f, sinif) { // liste: [değer, görünen ad, svg]
      return el('fieldset', { class: 'cr-sec ' + (sinif || '') }, [el('legend', {}, baslik), el('div', { class: 'cr-izgara' }, liste.map(l => { return el('label', {}, [el('input', { type: 'radio', name: ad, value: l[0], checked: l[0] === deger, onchange: () => { f(l[0]); } }), l[2] ? el('span', { class: 'cr-goz', html: l[2] }) : null, el('span', { class: 'cr-ad' }, l[1])]); }))]);
    }
    function panelCiz() { var o = secili && oge(secili); masa.classList.remove('cr-yaziyor'); panel.replaceChildren(o ? seciliPanel(o) : eklePanel()); }
    function eklePanel() {
      var adlar = Object.keys(SEKME), govde = el('div', { class: 'cr-govde', role: 'tabpanel', id: 'cr-govde', 'aria-label': SEKME[sekme].ad }), k = K();
      function git(ad, odak) { sekme = ad; panelCiz(); if (odak) { DO.$('[aria-selected=true]', panel).focus({ preventScroll: true }); panelGoster(); } }
      var sek = el('div', { class: 'cr-sekme', role: 'tablist', 'aria-label': 'Kareye ne eklemek istersin?' }, adlar.map((ad, n) => { return dugme('', [a.ikon(SEKME[ad].ikon), SEKME[ad].ad], () => { git(ad, true); }, { role: 'tab', 'aria-controls': 'cr-govde', 'aria-selected': String(ad === sekme), tabindex: ad === sekme ? '0' : '-1', onkeydown: e => { var y = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (y) { e.preventDefault(); git(adlar[(n + y + adlar.length) % adlar.length], true); } } }); }));
      if (sekme === 'yer') {
        govde.append(secenekler('Nerede?', 'cr-y', Object.keys(YER).map(y => { return [y, YER[y].ad, kucukSvg('0 0 400 300', YER[y].ciz({ ton: 0 }))]; }), k.y, v => { degis(() => { K().y = v; }); renkler.hidden = v !== 'duz'; }, 'cr-yer'));
        var renkler = secenekler('Zemin rengi', 'cr-t', ['Sarı', 'Su mavisi', 'Şeftali', 'Leylak', 'Yeşil'].map((t, n) => [n, t]), k.ton || 0, v => { degis(() => { K().ton = v; }); }, 'cr-metin'); renkler.hidden = k.y !== 'duz';
        govde.append(renkler, secenekler('Işık', 'cr-i', Object.keys(ISIK).map(n => [n, ISIK[n][0]]), k.i, v => { degis(() => { K().i = v; }); }, 'cr-metin'));
      } else if (sekme === 'kisi') {
        govde.append(el('p', {}, 'Kareye kim girsin? Bu adlar yalnızca birer öneri, öykünde bambaşka biri olabilirler.'), el('div', { class: 'cr-izgara cr-kisiler' }, Object.keys(KISI).map(n => { return dugme('cr-koy', [el('span', { class: 'cr-goz', html: kucukSvg('-62 -196 124 204', kisiCiz({ kim: n, durus: 'duran', yuz: 'gulen' })) }), el('span', { class: 'cr-ad' }, KISI[n].ad)], () => { var x = bosYer(); ekle(kisi(n, x, 'duran', 'sakin', { yon: x > 200 ? -1 : 1 }), KISI[n].ad); }); })));
      } else if (sekme === 'balon') {
        govde.append(el('p', {}, 'Balonun biçimi, sözün nasıl söylendiğini gösterir.'), el('div', { class: 'cr-izgara' }, Object.keys(BALON).map(t => { var o = balon(t, t === 'ses' ? 'Pat' : '', 200, t === 'anlat' ? 150 : 140, 9), b = balonCiz(o, { o: [{ t: 'k', id: 9, kim: 'elif', durus: 'duran', x: 160, y: 380, yon: 1, olc: 1 }] }); return dugme('cr-koy', [el('span', { class: 'cr-goz', html: kucukSvg('128 86 144 112', b.svg + b.yazi.map(y => '<text x="' + y.x + '" y="' + y.y + '" font-size="27" font-weight="800" text-anchor="middle" stroke="none" fill="' + MUREKKEP + '">' + y.t + '</text>').join('')) }), el('span', { class: 'cr-ad' }, BALON[t])], () => { var y = (t === 'anlat' ? [[200, 22], [200, 278]] : []).concat([[118, 44], [282, 44], [118, 118], [282, 118], [200, 190]]), b = K().o.filter(q => q.t === 'b'); y = y.find(n => b.every(q => Math.abs(q.x - n[0]) > 110 || Math.abs(q.y - n[1]) > 56)) || [200, 150]; ekle(balon(t, '', y[0], y[1]), BALON[t] + ' balonu'); }); })));
      } else if (sekme === 'efekt') {
        govde.append(el('fieldset', { class: 'cr-sec cr-metin' }, [el('legend', {}, 'Bütün kareyi kaplayanlar'), el('div', { class: 'cr-izgara' }, Object.keys(KATMAN).map(n => { return el('label', {}, [el('input', { type: 'checkbox', name: 'cr-kat', value: n, checked: (k.kat || []).indexOf(n) > -1, onchange: e => { var ac = e.target.checked; degis(() => { K().kat = (K().kat || []).filter(q => q !== n).concat(ac ? n : []); }); } }), el('span', { class: 'cr-ad' }, KATMAN[n][0])]); }))]), el('p', { class: 'cr-ara' }, 'Küçük işaretler'), kucukler('e', EFEKT));
      } else govde.append(el('p', {}, 'Bir eşya bazen bir balondan çok şey anlatır.'), kucukler('s', ESYA));
      return el('div', {}, [sek, govde]);
    }
    function kucukler(t, D) { return el('div', { class: 'cr-izgara cr-ufak' }, Object.keys(D).map(n => { return dugme('cr-koy', [el('span', { class: 'cr-goz', html: kucukSvg('-48 -46 96 86', D[n][1]) }), el('span', { class: 'cr-ad' }, D[n][0])], () => { ekle(sey(t, n, t === 'e' ? 200 : 220, t === 'e' ? 110 : 250), D[n][0]); }); })); }
    function seciliPanel(o) {
      var ad = o.t === 'k' ? KISI[o.kim].ad : o.t === 'b' ? BALON[o.tur] + ' balonu' : (o.t === 'e' ? EFEKT : ESYA)[o.ne][0], ic = [];
      function yer(ikon, soz, dx, dy) { return simge(ikon, soz, () => { kaydir(o, dx, dy); }); }
      var satir = el('div', { class: 'cr-hareket', role: 'group', 'aria-label': 'Yeri ve boyu' }, [yer(a.ikon('arrow-left'), 'Sola kaydır', -14, 0), yer(a.ikon('arrow-right'), 'Sağa kaydır', 14, 0), yer(a.ikon('arrow-up'), 'Yukarı kaydır', 0, -14), yer(a.ikon('arrow-down'), 'Aşağı kaydır', 0, 14)].concat(o.t === 'b' ? [] : [simge(a.ikon('zoom-out'), 'Küçült', () => { boyut(o, 1 / 1.15); }), simge(a.ikon('zoom-in'), 'Büyüt', () => { boyut(o, 1.15); }), simge(a.ikon('arrow-left-right'), 'Öbür yöne çevir', () => { degis(() => { o.yon *= -1; }); }), simge(a.ikon('layers'), 'Öne getir', () => { degis(() => { K().o = K().o.filter(q => q !== o).concat(o); }); a.bildir('Öne getirildi.'); })], simge(a.ikon('trash-2'), 'Kareden çıkar', () => { sil(o); })));
      if (o.t === 'k') {
        var gorunum = '-66 -202 132 212', bas = y => kucukSvg('-44 -46 88 80', basCiz(o.kim, y)), durusSvg = d => { return kucukSvg(gorunum, kisiCiz({ kim: o.kim, durus: d, yuz: o.yuz, renk: o.renk })); };
        var duruslar = secenekler('Duruş', 'cr-d', Object.keys(DURUS).map(d => [d, DURUS[d].ad, durusSvg(d)]), o.durus, v => { degis(() => { o.durus = v; }); });
        var tazele = () => { DO.$$('input', duruslar).forEach(g => { g.parentNode.querySelector('.cr-goz').innerHTML = durusSvg(g.value); }); };
        ic.push(secenekler('Yüz', 'cr-f', Object.keys(YUZ).map(y => [y, YUZ[y], bas(y)]), o.yuz, v => { degis(() => { o.yuz = v; }); tazele(); }, 'cr-yuz'), el('p', { class: 'kucuk soluk' }, 'Yüz tek başına duyguyu kanıtlamaz. Duruş, söz ve yer de ipucu verir.'), duruslar,
          secenekler('Giysi rengi', 'cr-r', RENKLER.map((r, n) => [n, r[1], '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="' + r[0] + '" stroke="' + MUREKKEP + '" stroke-width="1.5"/></svg>']), o.renk == null ? KISI[o.kim].renk : o.renk, v => { degis(() => { o.renk = v; }); tazele(); }, 'cr-renk'));
      }
      if (o.t === 'b') {
        var yazdi = false, kisiler = K().o.filter(q => q.t === 'k'), say = el('small', { class: 'soluk' }), en = o.tur === 'ses' ? 14 : 84, alan = el('textarea', { class: 'alan', id: 'cr-m', rows: 2, maxlength: en, placeholder: o.tur === 'ses' ? 'Örnek: Tık, Güm, Hışır' : o.tur === 'anlat' ? 'Örnek: Ertesi sabah' : 'Kısa söz daha güçlü durur.', onfocus: () => { masa.classList.add('cr-yaziyor'); }, oninput: () => { if (!yazdi) { yazdi = true; anla(); } o.m = alan.value.replace(/\n/g, ' '); kalan(); sakla(); ciz(true); }, onchange: () => { ciz(); } });
        var kalan = () => { say.textContent = (en - alan.value.length) + ' harflik yer var.'; }; alan.value = o.m; kalan();
        ic.push(el('div', { class: 'cr-soz' }, [el('label', { for: 'cr-m' }, 'Balonda ne yazsın?'), alan, say]));
        if (o.tur === 'ses') ic.push(el('div', { class: 'cr-hazir', role: 'group', 'aria-label': 'Hazır ses sözcükleri' }, ['Tık', 'Güm', 'Pat', 'Çat', 'Hışır', 'Şıp', 'Vınn', 'Zırr'].map(w => { return dugme('dugme ikincil', w, () => { if (!yazdi) { yazdi = true; anla(); } alan.value = o.m = w; kalan(); sakla(); ciz(); }); })));
        a.guvenli(alan);
        if (o.tur !== 'anlat' && o.tur !== 'ses' && kisiler.length) { var s = el('select', { class: 'alan', id: 'cr-k', onchange: () => { degis(() => { o.kim = /^\d+$/.test(s.value) ? +s.value : s.value; }); } }, [el('option', { value: 'yakin' }, 'En yakındaki kişi')].concat(kisiler.map(q => { return el('option', { value: q.id }, KISI[q.kim].ad); }), el('option', { value: 'yok' }, 'Karede görünmeyen biri'))); s.value = String(o.kim); if (!s.value) s.value = 'yakin'; ic.push(el('div', { class: 'cr-soz' }, [el('label', { for: 'cr-k' }, 'Kimin sözü?'), s])); }
        ic.push(secenekler('Balonun türü', 'cr-b', Object.keys(BALON).map(t => [t, BALON[t]]), o.tur, v => { degis(() => { o.tur = v; if (v === 'ses') o.m = o.m.slice(0, 14); }); panelCiz(); DO.$('[name=cr-b]:checked', panel).focus({ preventScroll: true }); }, 'cr-metin'));
      }
      return el('section', { class: 'cr-secili', 'aria-label': ad }, [el('div', { class: 'cr-bas' }, [el('h3', { tabindex: '-1' }, ad), dugme('dugme ikincil', [a.ikon('check'), 'Oldu'], () => { secili = null; ciz(true); panelCiz(); DO.$('[role=tab][tabindex="0"]', panel).focus({ preventScroll: true }); })]), satir].concat(ic));
    }

    /* ---------- 3. Sayfa ---------- */
    function kareler() { return S.k.slice(0, S.n); }
    function kagitYap() { return el('div', { class: 'cr-kagit cr-' + S.n + 'lu' }, [el('p', { class: 'cr-baslik' }, S.ad.trim() || 'Adsız sayfa'), el('div', { class: 'cr-kareler' }, kareler().map(k => { return el('div', { html: kareSvg(k) }); })), el('p', { class: 'cr-imza' }, S.cizen.trim() ? 'Hazırlayan: ' + S.cizen.trim() : '')]); }
    function sayfa() {
      secili = null; sordu = false; var kagit = kagitYap(), cerceveli = document.documentElement.classList.contains('cercevede'), bos = kareler().filter(k => !k.o.length).length;
      function eskiKart() { var e = DO.$('.at-bitis', kok); if (e) e.remove(); }
      function yaz() { DO.$('.cr-baslik', kagit).textContent = S.ad.trim() || 'Adsız sayfa'; DO.$('.cr-imza', kagit).textContent = S.cizen.trim() ? 'Hazırlayan: ' + S.cizen.trim() : ''; sakla(); }
      function alan(id, soz, an, n, ek) { var g = el('input', { class: 'alan', id: id, maxlength: n, autocomplete: 'off', placeholder: ek, oninput: () => { S[an] = g.value; yaz(); } }); g.value = S[an]; var d = el('div', { class: 'cr-soz' }, [el('label', { for: id }, soz), g]); a.guvenli(g); return d; }
      var ilk = S.v || [], hep = DO.duygular.map(d => d.ad), sira = ilk.concat(S.d.filter(d => ilk.indexOf(d) < 0)); if (!sira.length) sira = ['Merak', 'Heyecan', 'Kaygı', 'Öfke', 'Üzüntü', 'Umut'];
      var cipler = el('div', { class: 'cr-cipler' }); function cip(d) { var v = DO.duygu(d); return el('label', { 'data-kume': v.kume }, [el('input', { type: 'checkbox', name: 'cr-duygu', value: d, checked: S.d.indexOf(d) > -1, onchange: e => { S.d = S.d.filter(q => q !== d).concat(e.target.checked ? d : []); sakla(); eskiKart(); } }), el('span', { class: 'nokta', 'aria-hidden': 'true' }), d]); }
      sira.forEach(d => { cipler.append(cip(d)); });
      var baska = el('select', { class: 'alan', id: 'cr-baska', 'aria-label': 'Başka bir duygu ekle', onchange: () => { var d = baska.value; if (!d) return; S.d.push(d); cipler.append(cip(d)); baska.querySelector('[value="' + d + '"]').remove(); baska.value = ''; sakla(); eskiKart(); } }, [el('option', { value: '' }, 'Başka bir duygu ekle')].concat(hep.filter(d => sira.indexOf(d) < 0).map(d => { return el('option', { value: d }, d); })));
      kok.replaceChildren(el('p', { class: 'giris' }, 'İşte sayfan. Karelerin arasındaki boşluğa da bak: orada olanı okuyan kendi kurar.' + (bos ? ' Şu an ' + bos + ' karede kimse yok. Boş kare de bir şey anlatabilir, istersen geri dönüp doldur.' : '')), kagit,
        el('div', { class: 'cr-ikili' }, [alan('cr-ad', 'Sayfanın adı', 'ad', 40, 'Örnek: Perde açılmadan'), alan('cr-cizen', 'Hazırlayan (takma ad da olur)', 'cizen', 24, '')]),
        el('fieldset', { class: 'cr-sec' }, [el('legend', {}, 'Bu sayfada hangi duygular var? Birden çok olabilir.'), cipler, baska]),
        el('div', { class: 'at-dugmeler' }, [dugme('dugme', [a.ikon('check'), 'Sayfayı tamamla'], bitti), dugme('dugme ikincil', [a.ikon('pencil'), 'Düzenlemeye dön'], () => { tezgah(true); }), dugme('dugme ikincil', [a.ikon('download'), 'Resim olarak indir'], indir), cerceveli ? null : dugme('dugme ikincil', [a.ikon('printer'), 'Yazdır'], () => { a.yazdir(el('div', { class: 'at-cizgi-roman cr-yazdir' }, kagitYap())); })]));
      kok.parentNode.scrollTop = 0; var h = DO.$('.giris', kok); h.tabIndex = -1; h.focus({ preventScroll: true });
    }
    function bitti() {
      if (!kareler().some(k => k.o.length)) { a.bildir('Sayfan henüz boş. Düzenlemeye dönüp bir kareye birini ya da bir balon ekle.'); return; }
      if (!S.d.length && !sordu) { sordu = true; a.bildir('Sayfandaki duyguları işaretlemek ister misin? İstemezsen yeniden “Sayfayı tamamla”ya bas.'); DO.$('[name=cr-duygu]', kok).focus(); return; }
      var dl = S.d.slice(), say = dl.length > 1 ? dl.slice(0, -1).join(', ') + ' ve ' + dl[dl.length - 1] : dl[0];
      var soz = []; kareler().forEach((k, n) => { k.o.forEach(o => { if (o.t === 'b' && o.m.trim()) { var kim = o.tur === 'anlat' || o.tur === 'ses' || o.kim === 'yok' ? null : konusan(o, k, o.x, o.y); soz.push(n + 1 + '. kare' + (kim ? ', ' + KISI[kim.kim].ad : '') + ': ' + o.m.trim()); } }); });
      a.bitir({ baslik: 'Sayfan hazır', metin: (dl.length ? 'Sayfan için seçtiğin: ' + say + '. Karelere bir daha bak: bu en çok neyle belli oluyor, yüzle mi, duruşla mı, sözle mi? ' : '') + 'Birine gösterirsen sor: “Sence iki karenin arasında ne oldu?” Onun kurduğu ile seninki farklı çıkabilir, ikisi de sayfaya sığar. Sayfa bu cihazda duruyor, sonra dönüp değiştirebilirsin.', duygular: dl, not: soz.length ? 'Çizgi roman, ' + (S.ad.trim() || 'adsız sayfa') + '. ' + soz.join(' | ') : null });
    }
    // İndirme: resimler tuvale çizilir, yazılar üstüne basılır (gömülü yazı tipi svg resminin içinde çalışmaz)
    function indir() {
      var uclu = S.n === 3, ken = 30, ara = 18, w = 400, W = 2 * w + 2 * ken + ara, us = 96, yer = uclu ? [[ken, us, 818], [ken, us + 613.5 + ara, 400], [ken + w + ara, us + 613.5 + ara, 400]] : [[ken, us, 400], [ken + w + ara, us, 400], [ken, us + 300 + ara, 400], [ken + w + ara, us + 300 + ara, 400]], son = yer[yer.length - 1], H = son[1] + 300 + 54, q = 2, yz = [], ic = '';
      kareler().forEach((k, n) => { var y = []; ic += '<svg x="' + yer[n][0] + '" y="' + yer[n][1] + '" width="' + yer[n][2] + '" height="' + yer[n][2] * .75 + '" viewBox="0 0 400 300">' + kareIci(k, false, y) + '</svg>' + kutu(yer[n][0], yer[n][1], yer[n][2], yer[n][2] * .75, 'none', 'stroke="' + MUREKKEP + '" stroke-width="4"'); yz.push(y); });
      var c = el('canvas', { width: W * q, height: Math.round(H * q) }), x = c.getContext('2d'), r = new Image(); r.onerror = () => { a.bildir('Resim hazırlanamadı.'); };
      r.onload = () => {
        x.drawImage(r, 0, 0, c.width, c.height); x.scale(q, q); x.fillStyle = MUREKKEP; x.textAlign = 'center'; x.font = '700 38px Literata, Georgia, serif'; x.fillText(S.ad.trim() || 'Adsız sayfa', W / 2, 64, W - 2 * ken); if (S.cizen.trim()) { x.font = '500 18px Lexend, sans-serif'; x.fillText('Hazırlayan: ' + S.cizen.trim(), W / 2, H - 20); }
        yz.forEach((l, n) => { x.save(); x.translate(yer[n][0], yer[n][1]); x.scale(yer[n][2] / 400, yer[n][2] / 400); l.forEach(y => { x.save(); l.slice(l.indexOf(y)).forEach(u => { if (u.ox === y.ox && u.oy === y.oy) return; x.beginPath(); x.rect(0, 0, 400, 300); x.rect(u.ox - u.W, u.oy - u.H, 2 * u.W, 2 * u.H); x.clip('evenodd'); }); if (y.d) { x.translate(y.ox, y.oy); x.rotate(y.d * Math.PI / 180); x.translate(-y.ox, -y.oy); } x.font = yaziTipi(y.b, y.k); x.fillText(y.t, y.x, y.y); x.restore(); }); x.restore(); }); a.png(c, 'cizgi-roman-sayfam');
      };
      r.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + W * q + '" height="' + Math.round(H * q) + '" viewBox="0 0 ' + W + ' ' + H + '">' + kutu(0, 0, W, H, KAGIT) + ic + '</svg>');
    }

    giris(); if (document.fonts && document.fonts.load) document.fonts.load('500 16px Lexend').then(() => { if (sahne && sahne.isConnected) ciz(true); }, () => { /* yazı tipi yoksa sistem yazısı kullanılır */ });
    return function () { cancelAnimationFrame(imza); };
  }
});
