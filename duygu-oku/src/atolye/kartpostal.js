// DUYGU KARTPOSTALI — altı adadan on iki manzara, sekiz pul, bir damga.

/* ---------- Çizim takımı ---------- */
// ek: sayıysa saydamlık, dizgiyse öznitelik
function oz(ek) { return ek ? ' ' + (typeof ek === 'number' ? 'opacity="' + ek + '"' : ek) : ''; }
function rasgele(t) { var s = t * 7919 % 2147483647 || 1; return function (a, b) { s = s * 48271 % 2147483647; return Math.round((a + (b - a) * s / 2147483647) * 10) / 10; }; }
function yol(d, renk, ek) { return '<path d="' + d + '" fill="' + renk + '"' + oz(ek) + '/>'; }
function cizgi(d, renk, kalin, ek) { return '<path d="' + d + '" fill="none" stroke="' + renk + '" stroke-width="' + kalin + '" stroke-linecap="round" stroke-linejoin="round"' + oz(ek) + '/>'; }
function daire(x, y, r, renk, ek) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + renk + '"' + oz(ek) + '/>'; }
function kutu(x, y, g, h, renk, ek) { return '<rect x="' + x + '" y="' + y + '" width="' + g + '" height="' + h + '" fill="' + renk + '"' + oz(ek) + '/>'; }
function grup(donusum, ic, ek) { return '<g transform="' + donusum + '"' + oz(ek) + '>' + ic + '</g>'; }
function kez(n, f) { var s = ''; for (var i = 0; i < n; i++) s += f(i); return s; }
function gok(k, renkler) { return '<defs><linearGradient id="' + k + '-g" x1="0" y1="0" x2="0" y2="1">' + renkler.map(r => '<stop offset="' + r[0] + '" stop-color="' + r[1] + '"/>').join('') + '</linearGradient></defs>' + kutu(0, 0, 600, 400, 'url(#' + k + '-g)'); }
// Verilen noktalardan geçen yumuşak sırt; altı karta kadar dolar
function sirt(n, renk, ek) {
  var d = 'M' + n[0][0] + ' ' + n[0][1];
  for (var i = 0; i < n.length - 1; i++) { var a = n[i - 1] || n[i], b = n[i], c = n[i + 1], e = n[i + 2] || c; d += 'C' + [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(Math.round).join(' '); }
  return yol(d + 'V400H' + n[0][0] + 'z', renk, ek);
}
function dag(x, y, g, h, acik, koyu, kar) {
  return yol('M' + x + ' ' + y + 'l' + -g + ' ' + h + 'h' + g * 2 + 'z', koyu) + yol('M' + x + ' ' + y + 'l' + -g + ' ' + h + 'h' + g * 1.12 + 'l' + -g * .3 + ' ' + -h * .42 + 'l' + g * .24 + ' ' + -h * .24 + 'z', acik) +
    (kar ? yol('M' + x + ' ' + y + 'l' + -g * .3 + ' ' + h * .3 + 'l' + g * .16 + ' ' + -h * .05 + 'l' + g * .1 + ' ' + h * .1 + 'l' + g * .12 + ' ' + -h * .1 + 'l' + g * .1 + ' ' + h * .06 + 'l' + g * .12 + ' ' + -h * .01 + 'z', kar) : '');
}
function cam(x, y, h, acik, koyu) {
  var s = kutu(x - h * .035, y - h * .16, h * .07, h * .16, '#4a3428');
  [[.1, .27, .42], [.36, .22, .36], [.6, .16, .4]].forEach(function (k) { var t = y - h * k[0], g = h * k[1], b = h * k[2]; s += yol('M' + x + ' ' + (t - b) + 'l' + -g + ' ' + b + 'q' + g + ' ' + h * .05 + ' ' + g * 2 + ' 0z', acik) + yol('M' + x + ' ' + (t - b) + 'l' + g + ' ' + b + 'q' + -g * .5 + ' ' + h * .03 + ' ' + -g * .85 + ' ' + h * .025 + 'z', koyu); });
  return s;
}
function agac(x, y, r, acik, koyu) { return cizgi('M' + x + ' ' + y + 'V' + (y - r * 1.5) + 'M' + x + ' ' + (y - r) + 'l' + r * .4 + ' ' + -r * .5, '#5a4030', r * .16) + daire(x, y - r * 2, r, koyu) + daire(x - r * .55, y - r * 1.6, r * .62, koyu) + daire(x + r * .62, y - r * 1.55, r * .58, koyu) + daire(x - r * .18, y - r * 2.14, r * .78, acik) + daire(x - r * .62, y - r * 1.7, r * .42, acik); }
// Ev: x sol kenar, y taban. o: {d duvar, c çatı, i pencere, k kapı, b baca, p [[x,y],..] pencere yerleri (oran)}
function ev(x, y, g, h, o) {
  var c = g * .42, s = o.b ? kutu(x + g * .68, y - h - c * .95, g * .13, c * .8, o.b) : '';
  s += kutu(x, y - h, g, h, o.d) + yol('M' + x + ' ' + (y - h + .5) + 'l' + g / 2 + ' ' + -c + 'l' + g / 2 + ' ' + c + 'z', o.d) + yol('M' + (x + g * .74) + ' ' + y + 'V' + (y - h - c * .5) + 'L' + (x + g) + ' ' + (y - h) + 'V' + y + 'z', '#1d1430', .16);
  s += cizgi('M' + (x - g * .07) + ' ' + (y - h + g * .05) + 'L' + (x + g / 2) + ' ' + (y - h - c) + 'L' + (x + g * 1.07) + ' ' + (y - h + g * .05), o.c, g * .11);
  (o.p || [[.18, .72], [.6, .72]]).forEach(function (p) { var px = x + g * p[0], py = y - h * p[1], w = g * .22, u = g * .27; s += kutu(px, py, w, u, o.i || '#ffd97f') + cizgi('M' + (px + w / 2) + ' ' + py + 'v' + u + 'M' + px + ' ' + (py + u / 2) + 'h' + w, o.d, g * .028) + kutu(px - w * .12, py + u, w * 1.24, g * .035, '#fff3da'); });
  if (o.k) s += yol('M' + (x + g * .4) + ' ' + y + 'v' + -g * .32 + 'q' + g * .11 + ' ' + -g * .16 + ' ' + g * .22 + ' 0v' + g * .32 + 'z', o.k) + daire(x + g * .575, y - g * .17, g * .016, '#ffe3a3');
  return s;
}
function bulut(x, y, o, renk, ek) { return grup('translate(' + x + ' ' + y + ') scale(' + o + ')', yol('M0 0h118a19 19 0 0 0 3-37 31 31 0 0 0-49-23A27 27 0 0 0 24-47 24 24 0 0 0 0 0z', renk), ek); }
function yildizlar(t, n, alt, renk) { var r = rasgele(t); return '<g fill="' + (renk || '#fff4d2') + '">' + kez(n, () => '<circle cx="' + r(6, 594) + '" cy="' + r(8, alt) + '" r="' + r(.7, 2.1) + '" opacity="' + r(.5, 1) + '"/>') + '</g>'; }
function dalga(y, renk, boy, h, kay) { return yol('M' + (-boy * 2 + (kay || 0)) + ' ' + y + 'q' + boy / 2 + ' ' + -h + ' ' + boy + ' 0' + kez(Math.ceil(600 / boy) + 3, () => 't' + boy + ' 0') + 'V400H-200z', renk); }
function pirilti(t, n, x0, x1, y0, y1, renk, kalin) { var r = rasgele(t); return cizgi(kez(n, function (i) { var y = y0 + (y1 - y0) * i / n, g = r(8, 14 + (y - y0) * .3); return 'M' + r(x0, x1) + ' ' + Math.round(y) + 'h' + g; }), renk, kalin || 2); }
function kuslar(n, renk) { return cizgi(n.map(function (k) { var s = k[2] || 6; return 'M' + (k[0] - s) + ' ' + (k[1] - s * .4) + 'q' + s * .7 + ' ' + -s * .5 + ' ' + s + ' ' + s * .4 + 'q' + s * .3 + ' ' + -s * .9 + ' ' + s + ' ' + -s * .4; }).join(''), renk, 2); }
function ot(t, n, y0, y1, renk, boy, yat) { var r = rasgele(t); return cizgi(kez(n, function () { var x = r(-4, 604), y = r(y0, y1), h = r(boy * .6, boy); return 'M' + x + ' ' + y + 'q' + yat * .2 + ' ' + -h * .7 + ' ' + yat + ' ' + -h; }), renk, 2.2); }
function yaprak(x, y, a, b, renk) { return grup('translate(' + x + ' ' + y + ') rotate(' + a + ')', yol('M0 0Q' + b * .45 + ' ' + -b * .5 + ' ' + b + ' 0Q' + b * .45 + ' ' + b * .32 + ' 0 0z', renk) + cizgi('M' + b * .1 + ' 0H' + b * .8, '#ffffff', 1.2, .35)); }

/* ---------- On iki manzara (600 x 400; kenarlı kartta üstten ve alttan 28 birim kırpılır) ---------- */
var CIZ = {
  hava: function (k) {
    var r = rasgele(5);
    return gok(k, [[0, '#4a6078'], [.45, '#8ba1ac'], [.66, '#f4dba2']]) +
    yol('M330 60L420 268H560L452 60z', '#fff0c4', .28) + yol('M400 60L560 268H640L500 60z', '#fff0c4', .2) +
    yol('M0 0H520q-4 34-46 34-8 32-54 28-20 36-70 22-28 30-74 10-34 34-84 8-40 26-82 2-46 20-70-10-26 8-40-6z', '#3a4d63') + yol('M0 0H398q-10 26-44 22-18 26-58 14-26 28-70 10-36 26-78 6-42 20-72-2-44 18-76-6z', '#2b3b50') +
    cizgi(kez(34, function () { var x = r(14, 330), y = r(104, 214); return 'M' + x + ' ' + y + 'l-9 26'; }), '#dbe7ec', 1.8, .6) +
    kutu(0, 256, 600, 144, '#4b7886') + yol('M380 256H600V300q-120-8-220-44z', '#d9c48f', .7) + pirilti(9, 16, 380, 560, 264, 330, '#fff1c9', 2.4) +
    yol('M470 262l14-34 20-14 16 20 22 8 14 20z', '#56656f') + yol('M504 214l16 20 22 8 14 20h-46z', '#3f4d58') +
    yol('M70 300L104 196l34-26 12-52 40-28 26 34 40 12 18 54 34 22 26 88z', '#5e6d77') + yol('M190 90l26 34 40 12 18 54 34 22 26 88H232l-16-70 14-58z', '#414f5b') + yol('M104 196l34-26 12-52 40-28-10 62-32 40-10 60z', '#7d8c93') + yol('M150 118l40-28 26 34-18 8-20-6z', '#8aa56d') +
    ev(258, 224, 42, 26, { d: '#f1dfbf', c: '#b4533d', p: [[.16, .82]], k: '#7a4a35', b: '#8c5a48' }) + yol('M236 224q42-10 84 0l8 14h-92z', '#7f9a63') +
    dalga(306, '#3d6778', 60, 14) + cizgi('M62 304q18-12 34-1t34-3 34 4 36-4 34 3 34-3 34 4', '#e9f2f1', 3.5, .85) + dalga(334, '#30566a', 74, 16, 20) +
    grup('translate(436 330)', yol('M0 0h78q-6 24-22 24H20Q6 24 0 0z', '#c8483c') + yol('M4 7h70l-2 5H7z', '#fbeed3') + cizgi('M36 0V-52', '#5a4030', 3.5) + yol('M40-50q30 18 28 42H40z', '#fbeed3') + yol('M32-44q-20 18-20 36h20z', '#ecd6ae')) +
    dalga(358, '#25475a', 88, 18, 50) + cizgi('M20 372q22-12 44 0m120 6q22-12 44 0m190-4q22-12 44 0', '#9dbcc4', 2.5);
  },
  ayrim: function (k) {
    return gok(k, [[0, '#8193b4'], [.6, '#ecd8cd']]) + bulut(60, 96, .9, '#f7ece4', .9) + bulut(420, 74, 1.1, '#f7ece4', .8) + bulut(250, 58, .5, '#f7ece4', .7) +
    cizgi('M-10 142q90-26 170-6t150-10q34-16 24-34t-26-6M200 176q100 14 190-8t150-4q26 6 22 24t-24 8M20 190q60-12 110 0', '#ffffff', 3, .75) +
    sirt([[0, 236], [90, 206], [210, 232], [330, 204], [470, 226], [600, 196]], '#93aa9b') + sirt([[0, 270], [120, 238], [260, 262], [420, 232], [600, 256]], '#73937e') +
    yol('M258 400C268 350 292 330 282 306C268 282 196 274 132 243L142 241C214 266 290 272 310 296C330 270 420 262 470 236L484 235C440 268 350 284 336 310C330 334 366 356 380 400z', '#f0ddb6') +
    sirt([[0, 306], [80, 296], [190, 318], [262, 352], [262, 400]], '#567a63') + sirt([[362, 400], [366, 350], [440, 314], [530, 300], [600, 308]], '#567a63') +
    grup('translate(92 300)', cizgi('M0 0C2-40 16-66 44-88M10-46q18-10 26-14', '#4d3a30', 9) + yol('M22-86C40-130 118-136 164-104C146-104 140-98 130-92C110-84 84-70 62-74C44-60 24-68 22-86z', '#3f6650') + yol('M36-92C54-120 104-122 136-106C108-104 90-90 66-90C52-82 40-82 36-92z', '#5d8765')) +
    grup('translate(310 300)', kutu(-5, -132, 10, 136, '#6b4a35') + kutu(1, -132, 4, 136, '#52372a') + yol('M-4-124h70l14 12-14 12H-4z', '#e2b25c') + yol('M6-94h-76l-14 12 14 12H6z', '#cf6b4c') + yol('M-4-64h58l13 11-13 11H-4z', '#f2e3c2') + cizgi('M12-112h44m-6-5l7 5-7 5M-8-82h-48m6-5l-7 5 7 5M12-53h30m-6-5l7 5-7 5', '#5a3c2c', 2.6) + yol('M-7-132q7-8 14 0z', '#52372a')) +
    ot(3, 40, 330, 392, '#3f6650', 26, 16) + ot(8, 26, 346, 398, '#86a874', 22, 14) +
    grup('translate(486 110) rotate(24)', yol('M0-34L26 0 0 44-26 0z', '#d5533f') + yol('M0-34L26 0H0z', '#f0b24e') + yol('M0 44L-26 0H0z', '#f0b24e') + cizgi('M0-34V44M-26 0H26', '#7a3228', 1.6)) + cizgi('M468 150q-20 22-4 38t-8 34q-14 14 0 28', '#7a3228', 2) + yol('M462 176l-10-6v12zl10-6v12zM456 214l-10-6v12zl10-6v12z', '#f0b24e');
  },
  koz: function (k) {
    var r = rasgele(12);
    return gok(k, [[0, '#2e1a3a'], [.45, '#9c3c43'], [.8, '#f59b52']]) + yildizlar(4, 26, 90) +
    '<g fill="#5b3049">' + daire(312, 66, 26, '#6d3a50') + daire(340, 44, 32, '#6d3a50') + daire(380, 30, 36, '#5b3049') + daire(428, 26, 32, '#5b3049') + daire(476, 14, 38, '#4b2743') + daire(304, 88, 16, '#83475a') + '</g>' +
    sirt([[0, 262], [90, 236], [170, 258], [430, 260], [520, 228], [600, 250]], '#b14c45') +
    yol('M20 330Q190 262 254 102q22 10 46 6 26 4 48-8Q414 262 590 330z', '#7c3339') + yol('M300 108q26 4 48-8Q414 262 590 330H330q40-90-4-140 10-40-26-82z', '#532331') + yol('M120 294q90-52 128-150-30 110-72 166zM420 226q50 60 110 92l-70 6q-10-60-40-98z', '#93423f', .55) +
    yol('M254 102q46 24 94-2-46-14-94 2z', '#ffd98a') +
    cizgi('M290 110q-6 34 8 54t-10 48 18 58-6 54', '#ff7f3a', 13) + cizgi('M290 110q-6 34 8 54t-10 48 18 58-6 54', '#ffd27a', 5) + cizgi('M322 110q14 30 6 48t26 44 8 44', '#ff7f3a', 8) + cizgi('M322 110q14 30 6 48t26 44 8 44', '#ffd27a', 3) + cizgi('M288 212q-22 20-26 46', '#ff7f3a', 6) +
    kez(22, () => daire(r(200, 420), r(26, 100), r(1, 2.8), '#ffcf7a')) +
    sirt([[0, 322], [120, 300], [260, 326], [400, 318], [520, 298], [600, 314]], '#3f1c2d') + yol('M286 326q14 20-20 34t-20 40h120q-6-30-34-42t-16-32z', '#ff9a4a') + yol('M294 330q10 18-10 32t-4 38h36q0-26-14-38t-4-32z', '#ffd68c') +
    sirt([[0, 352], [100, 344], [200, 368], [262, 400]], '#2a1322') + sirt([[356, 400], [420, 362], [520, 344], [600, 350]], '#2a1322') +
    cam(40, 372, 120, '#2a1322', '#1d0c18') + cam(98, 380, 84, '#321728', '#1d0c18') + cam(150, 388, 60, '#2a1322', '#1d0c18') + cam(556, 372, 132, '#2a1322', '#1d0c18') + cam(496, 382, 90, '#321728', '#1d0c18') + cam(448, 390, 56, '#2a1322', '#1d0c18');
  },
  tas: function (k) {
    function altigen(x, y, r, t) { var a = r * .5, h = r * .5; return yol('M' + (x - r) + ' ' + y + 'l' + a + ' ' + h * .9 + 'h' + r + 'l' + a + ' ' + -h * .9 + 'v' + t + 'l' + -a + ' ' + h * .9 + 'h' + -r + 'l' + -a + ' ' + -h * .9 + 'z', '#4d4453') + yol('M' + (x + a) + ' ' + (y + h * .9) + 'l' + a + ' ' + -h * .9 + 'v' + t + 'l' + -a + ' ' + h * .9 + 'z', '#3a3342') + yol('M' + (x - r) + ' ' + y + 'l' + a + ' ' + -h * .9 + 'h' + r + 'l' + a + ' ' + h * .9 + 'l' + -a + ' ' + h * .9 + 'h' + -r + 'z', '#857a88') + cizgi('M' + (x - r * .5) + ' ' + (y - h * .2) + 'l' + r * .4 + ' ' + h * .3 + ' ' + r * .3 + ' ' + -h * .1, '#6b6070', 1.8); }
    function gelincik(x, y, h) { return cizgi('M' + x + ' ' + y + 'q-4 ' + -h * .5 + ' 2 ' + -h, '#567a4a', 2.6) + grup('translate(' + (x + 2) + ' ' + (y - h) + ')', yol('M0 6C-16 6-17-10-8-13Q-3-8 0-14 4-8 9-13C17-10 16 6 0 6z', '#d8432f') + yol('M0 6C-7 4-7-6 0-8 7-6 7 4 0 6z', '#f0674a') + daire(0, 0, 3, '#33202b')); }
    return gok(k, [[0, '#f3b98f'], [.55, '#fdeccd']]) + daire(150, 118, 34, '#fff6da') +
    yol('M330 222L418 104q14 8 28 0L560 222z', '#d58d74') + yol('M432 108q8 0 14-4L560 222H452q10-60-20-114z', '#bd7565') + cizgi('M430 96q-12-16 4-28t-4-30', '#fff4e2', 7, .85) +
    sirt([[0, 214], [120, 186], [250, 214], [420, 200], [600, 218]], '#b9a08a') + sirt([[0, 236], [160, 220], [330, 236], [480, 222], [600, 238]], '#8d9a72') +
    yol('M0 262Q150 236 300 250T600 252V400H0z', '#57a7a0') + yol('M0 292q160-22 320-6t280-10v124H0z', '#469690') + pirilti(6, 22, 20, 520, 262, 390, '#bfe6dc', 2.6) +
    altigen(360, 264, 26, 6) + altigen(296, 276, 30, 7) + altigen(372, 298, 36, 9) + altigen(284, 324, 43, 11) + altigen(394, 352, 52, 14) +
    altigen(60, 290, 52, 20) + altigen(-12, 330, 60, 24) + altigen(104, 344, 60, 34) + altigen(556, 296, 50, 20) + altigen(612, 336, 60, 26) + altigen(520, 368, 56, 34) +
    yaprak(66, 284, -120, 22, '#7fae5c') + yaprak(66, 284, -58, 24, '#96c26a') + gelincik(92, 340, 58) + gelincik(120, 344, 40) + gelincik(28, 330, 48) + gelincik(552, 294, 46) + gelincik(576, 330, 62) + yaprak(520, 366, -130, 26, '#7fae5c') + yaprak(520, 366, -52, 28, '#96c26a') + yaprak(284, 320, -118, 15, '#7fae5c') + yaprak(284, 320, -58, 17, '#96c26a') +
    cizgi('M206 262q-16-22 0-42t0-44M238 250q-12-16 2-32t0-30M452 268q-16-22 0-40t0-42M480 256q-10-14 2-28', '#ffffff', 6, .6);
  },
  mahalle: function (k) {
    var r = rasgele(21), ip = 'M34 196Q170 262 300 190Q430 262 572 184';
    return gok(k, [[0, '#1f2d55'], [.45, '#6a5a8e'], [.78, '#f3ab7c']]) + yildizlar(7, 44, 130) + daire(478, 82, 30, '#fff0c2') + daire(490, 74, 26, '#3c4270') +
    sirt([[0, 210], [110, 176], [250, 196], [390, 164], [600, 200]], '#4d4574') +
    [[20, 236, 44, 34], [76, 226, 50, 40], [140, 232, 42, 30], [196, 222, 54, 44], [352, 220, 50, 42], [414, 230, 44, 30], [470, 222, 52, 40], [536, 232, 46, 34]].map((e, i) => ev(e[0], e[1] + 14, e[2], e[3], { d: ['#5b5288', '#675a92', '#514a7e'][i % 3], c: '#382f5c', i: i % 3 === 1 ? '#8d7fb0' : '#ffcf74' })).join('') +
    sirt([[0, 250], [140, 238], [300, 246], [460, 236], [600, 248]], '#3f3a66') +
    yol('M262 400L286 236h28L338 400z', '#d9b48f') + cizgi(kez(9, function (i) { var y = 246 + i * i * 1.9; return 'M' + (285 - (y - 236) * .146) + ' ' + y + 'H' + (315 + (y - 236) * .146); }), '#a67c69', 3) +
    ev(-22, 352, 92, 88, { d: '#d9795d', c: '#7d3a3c', p: [[.3, .86], [.6, .86], [.62, .4]], b: '#6b3338' }) + ev(80, 360, 78, 66, { d: '#f0d3a2', c: '#a5503f', k: '#5b6f8f', p: [[.14, .84], [.64, .84]], b: '#8f4a3f' }) + ev(170, 366, 82, 104, { d: '#7fa3a5', c: '#3c5568', k: '#c8604a', p: [[.16, .88], [.62, .88], [.16, .52]] }) +
    ev(348, 366, 84, 92, { d: '#e8b0a0', c: '#8a4450', k: '#3f5f66', p: [[.16, .86], [.62, .86], [.62, .46]] }) + ev(442, 360, 76, 64, { d: '#c8cf9f', c: '#5e6f4d', k: '#8c4b3a', p: [[.14, .84], [.64, .84]], b: '#5e6f4d' }) + ev(528, 352, 92, 96, { d: '#e3bf74', c: '#9a5638', p: [[.16, .86], [.5, .86], [.16, .42]] }) +
    cizgi(ip, '#241f3f', 2.4) + kez(18, function (i) { var sag = i > 8, t = (i % 9 + .5) / 9, u = 1 - t, x = Math.round(sag ? 300 * u * u + 860 * u * t + 572 * t * t : 34 * u * u + 340 * u * t + 300 * t * t), y = Math.round((sag ? 190 : 196) * u * u + 524 * u * t + (sag ? 184 : 190) * t * t); return daire(x, y + 6, 9, '#ffd27a', .28) + daire(x, y + 6, 4.4, i % 2 ? '#ffe9b0' : '#ffc261'); }) +
    kutu(0, 350, 262, 50, '#4a3a55') + kutu(338, 350, 262, 50, '#4a3a55') + kutu(0, 346, 266, 9, '#6c5672') + kutu(334, 346, 266, 9, '#6c5672') + cizgi(kez(26, function (i) { var x = r(4, 590); return x > 250 && x < 345 ? '' : 'M' + x + ' ' + r(364, 394) + 'h' + r(10, 20); }), '#5e4a68', 2.4) +
    grup('translate(418 346)', yol('M-14 0Q-17-24-3-27L-7-38l7 4 7-4 3 7Q12-24 5-19 13-12 11 0z', '#241a33') + cizgi('M9-2q18 2 16-12t8-12', '#241a33', 4)) + cizgi('M346 372V286', '#241a33', 4) + yol('M336 286l4-20h12l4 20z', '#ffe3a0') + yol('M338 266h16l-8-8z', '#241a33') + daire(346, 277, 26, '#ffd98a', .22);
  },
  tel: function (k) {
    function zarf(x, y, a, c, m) { return grup('translate(' + x + ' ' + y + ') rotate(' + a + ')', kutu(-19, 4, 38, 26, c, 'rx="1.5"') + cizgi('M-19 5L0 19 19 5', '#a87c5c', 1.8) + daire(0, 20, 4.4, m) + kutu(-2, -4, 4, 12, '#8a5a3c', 'rx="1"')); }
    return gok(k, [[0, '#7fbcc0'], [.55, '#fbe9c6'], [.72, '#f8d3a0']]) + daire(300, 214, 40, '#fff7dd') + bulut(350, 92, .8, '#fdf6e6') + bulut(150, 70, .55, '#fdf6e6', .85) + kuslar([[258, 96, 9], [286, 84, 7], [236, 112, 6]], '#4b6b74') +
    yol('M216 250l22-26 18 8 20-16 24 34z', '#a9c4b8') + yol('M330 250l30-22 14 6 26 16z', '#b7cdbd') + kutu(0, 248, 600, 152, '#6fb0b0') + yol('M262 248h76l40 152H222z', '#fbe3b0', .55) + pirilti(31, 26, 226, 340, 254, 392, '#fff8df', 3) + dalga(330, '#5a9da1', 70, 9) + dalga(366, '#468890', 84, 10, 30) +
    yol('M0 214q90-14 166 4 22 8 18 24l-20 34-4 40-26 26-6 58H0z', '#8c6a58') + yol('M166 218q22 8 18 24l-20 34-4 40-26 26-6 58H86l20-80 34-40z', '#6d4f45') + yol('M0 202q96-14 170 10 22 10 12 26-14 8-30-2-20 12-38 0-20 14-44 0-24 12-42-2-16 8-28 2z', '#7ea35f') +
    yol('M600 194q-86-10-150 12-20 10-14 26l22 32 2 44 28 24 8 68h104z', '#8c6a58') + yol('M450 206q-20 10-14 26l22 32 2 44 28 24 8 68h36l-22-82-36-46z', '#a37d66') + yol('M600 182q-92-10-156 14-20 10-10 26 14 8 28-2 20 12 38 0 20 14 42 0 24 10 58-2z', '#7ea35f') +
    agac(26, 210, 26, '#8fb56a', '#5f8a56') + ev(58, 212, 74, 56, { d: '#fbf0d8', c: '#c2573f', k: '#3f6f78', p: [[.14, .84], [.64, .84]], b: '#a8523f' }) + cizgi('M150 214V136', '#5a4030', 6) + daire(150, 138, 8, '#c98435') + daire(150, 138, 3, '#5a4030') +
    ev(478, 194, 76, 60, { d: '#d7e3dc', c: '#4a6d7c', k: '#c2573f', p: [[.14, .84], [.64, .84]], b: '#5c7480' }) + agac(578, 190, 22, '#8fb56a', '#5f8a56') + cizgi('M458 200V122', '#5a4030', 6) + daire(458, 124, 8, '#c98435') + daire(458, 124, 3, '#5a4030') +
    cizgi('M150 131Q304 186 458 117M150 145Q304 202 458 131', '#4a3a38', 2.2) + zarf(206, 157, 8, '#fffaf0', '#c8483c') + zarf(258, 167, 4, '#f6cfc0', '#3f6f78') + zarf(310, 167, -2, '#fffaf0', '#d99a2b') + zarf(362, 159, -7, '#cfe2e6', '#c8483c') + zarf(410, 147, -10, '#fbe3a6', '#3f6f78');
  },
  fener: function (k) {
    return gok(k, [[0, '#0d2442'], [.5, '#255676'], [.72, '#6fa5a4']]) + yildizlar(15, 64, 190) + cizgi('M96 54l-26 12', '#fff4d2', 2.4) + daire(98, 53, 2.6, '#fff4d2') +
    yol('M430 104L-20 150V262z', '#ffe9ad', .42) + yol('M430 104L-20 178V238z', '#fff4cf', .45) + yol('M436 104L620 70V130z', '#ffe9ad', .35) +
    kutu(0, 262, 600, 138, '#1f4a63') + yol('M0 262h300q-120 26-300 22z', '#8fb3a2', .55) + pirilti(14, 16, 10, 230, 268, 300, '#fff0c4', 2.4) +
    yol('M330 274q30-30 70-26 26-22 66-8 40-12 66 12 40 0 68 22v40H320z', '#3c4d50') + yol('M352 268q28-20 58-14 24-18 54-6 40-10 62 12 34-2 74 18-120 16-248-10z', '#7c9160') +
    ev(478, 252, 60, 34, { d: '#e9dcc0', c: '#8c4238', p: [[.16, .86], [.62, .86]], k: '#46616a' }) +
    yol('M404 252l10-120h38l10 120z', '#fbf1de') + yol('M411.5 162h43l2.4 29h-48zM406.6 220h52.8l2.6 32h-58z', '#c5443a') + yol('M440 132h12l10 120h-16z', '#1c2b45', .22) + yol('M428 252v-20q7-10 14 0v20z', '#46302a') + kutu(428, 198, 9, 13, '#ffd97f') +
    kutu(405, 124, 56, 9, '#2b2f42', 'rx="2"') + kutu(417, 94, 32, 30, '#ffe9a8') + cizgi('M417 94v30M449 94v30M433 94v30M409 124v-11h48v11', '#2b2f42', 2.6) + yol('M411 94h44L433 72z', '#c5443a') + daire(433, 70, 4, '#2b2f42') + daire(433, 108, 34, '#fff0bd', .38) +
    dalga(288, '#1b4159', 62, 12) + grup('translate(116 296)', yol('M-7 26C-9 6-5-6-3-14C-12-38-40-46-58-36C-46-34-36-14-14-10C-4-8 4-8 14-10C36-14 46-34 58-36C40-46 12-38 3-14C5-6 9 6 9 26z', '#33586e') + yol('M3-14C12-38 40-46 58-36C40-38 20-26 8-10z', '#5f8a98') + cizgi('M-24 24q10-10 20-1t22-1 14 2', '#e4f0ea', 4)) +
    cizgi('M80 268q-8-10-14-6M154 266q8-12 16-8M96 252q-4-10-10-8', '#cfe4e4', 3) + dalga(320, '#17374e', 78, 14, 24) + cizgi('M250 326q20-11 40 0m90 4q20-11 40 0', '#6f9fae', 2.6) + dalga(352, '#112b40', 92, 16, 60) + cizgi('M60 366q24-12 48 0m200-4q24-12 48 0m140 10q24-12 48 0', '#4f8093', 2.6);
  },
  yildiz: function (k) {
    var r = rasgele(33), cx = 214, cy = 118, s = '';
    function iz(R, a, b, renk, kalin, say) { s += cizgi('M' + Math.round(cx + R * Math.cos(a)) + ' ' + Math.round(cy + R * Math.sin(a)) + 'A' + R + ' ' + R + ' 0 0 1 ' + Math.round(cx + R * Math.cos(b)) + ' ' + Math.round(cy + R * Math.sin(b)), renk, kalin, say); }
    for (var i = 0; i < 46; i++) { var R = Math.round(14 + i * 9.5 + r(-3, 3)), a = r(0, 6.3), c = a + 3; iz(R, a, a + r(.5, 1.2), ['#f7f1d6', '#a9c8ea', '#ffd68c', '#d8e6f5'][i % 4], r(1.4, 2.8), r(.55, 1)); iz(R, c, c + r(.4, .9), i % 2 ? '#f7f1d6' : '#a9c8ea', 1.6, r(.4, .9)); }
    return gok(k, [[0, '#0b1734'], [.55, '#24477c'], [.8, '#7f8fb0']]) + s + daire(cx, cy, 3.4, '#fffbe8') +
    sirt([[0, 288], [100, 262], [230, 286], [360, 250], [480, 262], [600, 236]], '#2a4468') + sirt([[0, 330], [140, 312], [280, 318], [400, 268], [500, 262], [600, 290]], '#1c3150') +
    grup('translate(446 268)', kutu(-46, -34, 92, 40, '#e9e4d6') + kutu(14, -34, 32, 40, '#b9b9bd') + yol('M-50-34a50 50 0 0 1 100 0z', '#f7f2e4') + yol('M14-82a50 50 0 0 1 36 48H18z', '#c3c5cc') + yol('M-26-34q-2-28 6-44l15-6q-7 26-5 50z', '#1a2743') + grup('rotate(-38 -16 -52)', kutu(-24, -76, 13, 34, '#c98435', 'rx="2"') + kutu(-26, -82, 17, 9, '#8a5426', 'rx="2"')) + kutu(-54, -38, 108, 7, '#8c93a3', 'rx="2"') + yol('M-8 6v-22q8-9 16 0V6z', '#7a4a35') + kutu(-34, -22, 12, 14, '#ffd97f')) +
    sirt([[0, 362], [120, 340], [260, 352], [420, 316], [600, 336]], '#13233c') +
    grup('translate(196 358)', yol('M-54 0L-6-56 52 0z', '#ef9a48') + yol('M-6-56L52 0H14z', '#c9702f') + yol('M-20 0L-6-40 10 0z', '#ffe7a6') + cizgi('M-6-56l-4-8M-54 0l-10 5M52 0l10 5', '#e8d6b0', 2.4)) + daire(190, 346, 62, '#ffd98a', .12) +
    cam(40, 378, 120, '#1a3047', '#0d1a2e') + cam(92, 388, 82, '#1a3047', '#0d1a2e') + cam(556, 372, 104, '#1a3047', '#0d1a2e') + cam(510, 386, 70, '#1a3047', '#0d1a2e') + sirt([[0, 382], [200, 372], [400, 380], [600, 370]], '#0d1a2e');
  },
  ayna: function (k) {
    var ust = gok(k, [[0, '#e9a9b0'], [.3, '#f9d3c2'], [.52, '#fff0d8']]) + daire(398, 150, 27, '#fffaf0') + bulut(66, 86, .8, '#fff5ea', .9) + bulut(448, 74, .6, '#fff5ea', .85) +
    dag(130, 108, 150, 98, '#b795b4', '#977a9f') + dag(500, 100, 160, 106, '#b795b4', '#977a9f') + dag(280, 62, 176, 144, '#8d82ad', '#675f8d', '#fff8f0') +
    yol('M0 206q60-26 128-12t140-2 150-4 182 0v18H0z', '#5d7f7b') + [[22, 44], [48, 60], [76, 40], [104, 32], [470, 34], [498, 48], [528, 66], [560, 46], [586, 56]].map(c => cam(c[0], 206, c[1], '#46706c', '#335652')).join('');
    function cicek(x, y, r) { return kez(5, function (i) { var a = i * 1.257; return daire(Math.round(x + Math.cos(a) * r * .62), Math.round(y + Math.sin(a) * r * .62), Math.round(r * 5.4) / 10, i % 2 ? '#fbd0d8' : '#f7b9c6'); }) + daire(x, y, r * .3, '#d9566f'); }
    return ust + '<clipPath id="' + k + '-s"><rect y="206" width="600" height="194"/></clipPath><g clip-path="url(#' + k + '-s)">' + grup('translate(0 412) scale(1 -1)', ust.replace(/<defs>.*?<\/defs>/, '')) + '</g>' + kutu(0, 206, 600, 194, '#5b7ba6', .34) + kutu(0, 205, 600, 2.4, '#fff6e6', .8) +
    pirilti(41, 24, 20, 500, 222, 396, '#fff3e2', 2.2) + cizgi('M244 318q56 16 112 0M224 332q76 20 152 0', '#fff3e2', 2.2, .8) +
    yol('M250 306h100q-10 22-26 22h-48q-18 0-26-22z', '#8f4a3c', .45) + yol('M242 284h116q-10 25-30 25h-56q-20 0-30-25z', '#a85643') + yol('M242 284h116l-3 7H245z', '#f3dcb4') + cizgi('M286 285l-34 34M314 285l40 32', '#6b4030', 3.6) + yol('M246 326l8-10 5 4-7 10zM359 325l-9-9-4 5 8 8z', '#6b4030') +
    cizgi('M-6 40Q70 34 118 58T214 62M74 42q24-22 60-24M118 58q14 24 42 32', '#5b3b3e', 6.5) + cizgi('M214 62q14 0 26 8M160 90q10 4 16 14M134 18q16 0 26 6', '#5b3b3e', 3.4) +
    [[40, 38, 13], [78, 30, 10], [110, 52, 14], [134, 20, 13], [164, 26, 10], [150, 82, 13], [178, 106, 11], [196, 58, 13], [240, 72, 11], [92, 62, 9], [16, 52, 10]].map(c => cicek(c[0], c[1], c[2])).join('') + daire(204, 150, 4, '#fbd0d8') + daire(262, 212, 4, '#fbd0d8') + daire(120, 262, 4.6, '#fbd0d8') + daire(182, 330, 5, '#f7b9c6');
  },
  sazlik: function (k) {
    function saz(x, y, h, e) { return cizgi('M' + x + ' ' + y + 'q' + e * .2 + ' ' + -h * .6 + ' ' + e + ' ' + -h, '#12303a', 3.6) + grup('translate(' + (x + e) + ' ' + (y - h) + ') rotate(' + e * .5 + ')', kutu(-4.5, -4, 9, 32, '#7a4a30', 'rx="4.5"') + cizgi('M0-4v-12', '#12303a', 2)); }
    function nil(x, y, r, c) { return yol('M' + x + ' ' + y + 'L' + (x + r) + ' ' + (y - r * .1) + 'A' + r + ' ' + r * .34 + ' 0 1 1 ' + (x + r * .8) + ' ' + (y - r * .22) + 'z', '#3f7b63') + yol('M' + x + ' ' + y + 'L' + (x + r) + ' ' + (y - r * .1) + 'A' + r + ' ' + r * .34 + ' 0 0 1 ' + (x - r * .4) + ' ' + (y + r * .31) + 'z', '#2f6353') + (c ? grup('translate(' + (x - r * .1) + ' ' + (y - 4) + ')', yol('M0 4Q-24 2-26-12-12-10 0 4zM0 4Q24 2 26-12 12-10 0 4z', '#e79fb0') + yol('M0 4Q-18-6-13-24 0-14 0 4zM0 4Q18-6 13-24 0-14 0 4z', '#f4bfca') + yol('M0 4Q-10-12 0-28 10-12 0 4z', '#fde3e6') + daire(0, 0, 3.6, '#f3c25c')) : ''); }
    return gok(k, [[0, '#14303f'], [.6, '#3e7f86']]) + yildizlar(52, 30, 110) + daire(360, 150, 96, '#fbe6b0', .14) + daire(360, 150, 74, '#fbe9ba') + '<g fill="#eed391">' + daire(336, 128, 12, '#efd69a') + daire(382, 166, 16, '#efd69a') + daire(374, 118, 7, '#efd69a') + daire(338, 176, 8, '#efd69a') + '</g>' +
    sirt([[0, 218], [130, 196], [260, 216], [420, 206], [600, 190]], '#235460') + kutu(0, 226, 600, 174, '#2a6470') +
    cizgi(kez(13, function (i) { var g = 66 - i * 3.4 + (i % 3) * 14; return 'M' + (360 - g) + ' ' + (236 + i * 12) + 'h' + g * 2; }), '#fbe6b0', 5, .72) + pirilti(62, 18, 10, 560, 240, 380, '#7fb3b0', 2.2) +
    grup('translate(212 336)', cizgi('M-3 2V-58M12 4V-56q2-6 8-10', '#2a2230', 3.4) + yol('M-44-56C-34-98 10-112 34-92C42-104 24-122 30-142C34-156 50-158 56-148L88-142 56-137C44-132 50-120 54-106C60-78 30-52-6-54C-20-54-34-52-54-42z', '#e8eef0') + yol('M-44-56C-32-86 0-98 22-84C6-66-18-56-54-42z', '#9fb3bf') + cizgi('M34-152q-16-6-26 2', '#33465a', 3.4) + daire(47, -148, 2.4, '#1c2230') + yol('M56-148l32 6-32 5z', '#e5a03c') + cizgi('M-14 4q14 6 34 2', '#9fc9c8', 2.6)) +
    nil(452, 300, 44, true) + nil(520, 336, 50) + nil(406, 352, 52, false) + nil(90, 300, 34, false) + nil(306, 372, 40, true) +
    saz(26, 400, 230, 12) + saz(52, 400, 180, -8) + saz(82, 404, 204, 22) + saz(118, 404, 140, 14) + saz(8, 400, 150, -10) + saz(574, 400, 236, -16) + saz(548, 400, 176, 8) + saz(594, 400, 180, 4) + saz(516, 404, 120, -12) +
    cizgi('M40 400q-18-70-50-96M66 400q22-60 62-84M100 400q26-40 54-50M560 400q-24-64-60-84M586 400q14-80 30-100', '#1d4a4c', 7) +
    grup('translate(496 118) rotate(-18)', cizgi('M-26 0H30', '#e0704a', 4) + yol('M4-1Q-10-28 0-36 14-26 8-1 18-34 24-30 26-16 14-1zM4 1Q-8 22 2 30 14 20 8 1 20 28 26 24 26 12 14 1z', '#d8f0ee', .85) + daire(32, 0, 4.4, '#e0704a'));
  },
  filiz: function (k) {
    function fide(x, y, b) { return cizgi('M' + x + ' ' + y + 'q-2 ' + -b * .5 + ' 0 ' + -b, '#4f8240', 3.4) + yaprak(x, y - b, -150, b * .85, '#6aa04c') + yaprak(x, y - b, -32, b * .95, '#8cc063') + yaprak(x, y - b * .5, -14, b * .5, '#6aa04c'); }
    return gok(k, [[0, '#9fd5d6'], [.58, '#fbf3cf']]) + daire(110, 92, 32, '#ffe08a') + daire(110, 92, 46, '#ffe08a', .3) + bulut(208, 88, .8, '#fffdf5') + bulut(330, 60, .5, '#fffdf5') + bulut(500, 104, .62, '#fffdf5') +
    sirt([[0, 206], [120, 176], [250, 204], [400, 170], [600, 198]], '#a8cba0') + sirt([[0, 232], [150, 216], [300, 232], [450, 194], [600, 222]], '#84b57b') +
    grup('translate(458 206)', yol('M-24 0L-15-78h30L24 0z', '#fbf1dc') + yol('M4-78h11L24 0H8z', '#dcc9a8') + yol('M-19-78q19-32 38 0z', '#c2573f') + yol('M-7 0v-18q7-9 14 0V0z', '#7a4a35') + kutu(-5, -52, 9, 11, '#6fa3a8') + grup('translate(0 -80) rotate(20)', kez(4, i => grup('rotate(' + i * 90 + ')', cizgi('M0 0V-58', '#6b4a35', 3) + yol('M2-14h14v-42H2z', '#fffaf0') + cizgi('M2-28h14M2-42h14M9-14v-42', '#c9b48f', 1.4))) + daire(0, 0, 5, '#6b4a35'))) +
    grup('translate(40 236)', yol('M0 0v-44L46-72 92-44V0z', '#d9efe9', .92) + yol('M92-44l44-10V-8L92 0z', '#b4d8d2') + yol('M46-72l46 28 44-10-44-28z', '#eaf7f2') + cizgi('M0 0v-44L46-72 92-44V0zM23 0v-58M46 0v-72M69 0v-58M0-24h92M92-44l44-10V-8L92 0M46-72l46-10 44 28M114-4v-46', '#5c8a80', 2.6) + yaprak(12, 0, -70, 18, '#6aa04c') + yaprak(34, 0, -100, 20, '#6aa04c') + yaprak(58, 0, -80, 18, '#6aa04c')) +
    yol('M0 246Q300 222 600 238V400H0z', '#8a5f45') + kez(7, function (i) { var x = -210 + i * 170, u = 236 + i * 20; return yol('M' + u + ' 236L' + x + ' 400h92L' + (u + 11) + ' 236z', '#75503b'); }) +
    kez(6, function (i) { var ust = 252 + i * 20, alt = -82 + i * 170; return kez(4, function (j) { var t = [.1, .26, .5, .85][j]; return fide(Math.round(ust + (alt - ust) * t), Math.round(236 + 164 * t), Math.round(10 + t * 30)); }); }) +
    grup('translate(500 372)', cizgi('M36-34q32-12 24 22-4 12-22 12', '#2f6f78', 6) + yol('M-30-44h64l6 50h-76z', '#3f8a94') + yol('M12-44h22l6 50H16z', '#2f6f78') + yol('M-32-20l-42-28 6-8 38 14z', '#3f8a94') + yol('M-80-46l12-18 8 5-11 19z', '#2f6f78') + cizgi('M-24-44q26-30 52 0', '#2f6f78', 6) + cizgi('M-84-44q-10 10-12 22M-78-40q-8 12-8 24', '#d8f0f0', 2.6)) + kuslar([[300, 118, 8], [324, 130, 6]], '#4f7f7f');
  },
  hindiba: function (k) {
    var r = rasgele(71);
    function tohum(x, y, a, s) { return grup('translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + s + ')', cizgi('M0 0V-20M0-20l-10-9M0-20l-5-12M0-20v-14M0-20l5-12M0-20l10-9', '#fffaf0', 1.7) + yol('M-2 0h4L0 9z', '#7a5236')); }
    function bas(x, y, R, bosluk) { var s = cizgi('M' + x + ' ' + y + 'q' + -R * .25 + ' ' + (400 - y) * .5 + ' ' + -R * .1 + ' ' + (404 - y), '#5f8248', R * .13); s += daire(x, y, R, '#fffaf0', 'opacity="' + (bosluk ? .16 : .34) + '"'); for (var i = 0; i < 30; i++) { var a = i * 12 + 4, g = a * Math.PI / 180; if (bosluk && a > 285 || bosluk && a < 70) continue; var X = Math.round(x + Math.cos(g) * R * .8), Y = Math.round(y + Math.sin(g) * R * .8); s += cizgi('M' + x + ' ' + y + 'L' + X + ' ' + Y, '#fffaf0', 1.5) + grup('translate(' + X + ' ' + Y + ') rotate(' + (a + 90) + ') scale(' + R / 62 + ')', cizgi('M0 0l-9-10M0 0l-4-13M0 0v-15M0 0l4-13M0 0l9-10', '#fffaf0', 1.8)); } return s + daire(x, y, R * .16, '#9a6b42') + daire(x - R * .04, y - R * .04, R * .08, '#c99a63'); }
    return gok(k, [[0, '#f09a63'], [.4, '#fbcf8c'], [.65, '#fdeec4']]) + daire(330, 210, 88, '#fff6d6', .4) + daire(330, 210, 56, '#fffbea') + cizgi('M40 90h90M150 104h60M430 74h110M400 90h50', '#fde4b4', 6, .8) +
    sirt([[0, 236], [110, 206], [240, 232], [380, 212], [500, 224], [600, 200]], '#c3a985') + sirt([[0, 272], [150, 246], [320, 268], [470, 240], [600, 258]], '#8fa574') + agac(486, 246, 15, '#7f9d62', '#5d7f52') + agac(520, 246, 20, '#7f9d62', '#5d7f52') + ev(420, 250, 32, 20, { d: '#fbf0d8', c: '#b4533d', p: [[.2, .84], [.6, .84]] }) +
    sirt([[0, 316], [160, 292], [330, 316], [480, 290], [600, 306]], '#6c8f5b') + sirt([[0, 362], [180, 342], [380, 362], [600, 340]], '#4f7549') +
    bas(112, 178, 66, true) + bas(218, 266, 40) + bas(40, 300, 34) + ot(44, 44, 372, 404, '#3c6040', 46, 6) + ot(47, 26, 384, 404, '#86a85e', 36, -5) +
    [[206, 128, 32, 1.2], [262, 92, 48, 1], [300, 146, 24, 1.1], [356, 74, 58, .95], [398, 132, 36, 1.15], [452, 66, 50, .9], [494, 140, 66, 1], [548, 92, 40, .85], [338, 188, 20, .8], [566, 178, 70, .75]].map(t => tohum(t[0], t[1], t[2], t[3])).join('') +
    kez(9, function (i) { var x = 372 + i * 26, y = r(352, 378); return daire(x, y, 5, '#f0b93f') + daire(x, y, 2, '#b9791f'); }) + kuslar([[232, 58, 8], [208, 70, 6]], '#a8603f');
  }
};

/* ---------- Sekiz pul (65 x 82) ---------- */
var PULLAR = {
  lale: ['Lale', '#f3d9a4', cizgi('M32 80V38', '#4f7f4a', 3) + yol('M32 78Q10 68 13 42Q29 54 32 78z', '#5f9455') + yol('M32 78Q54 68 52 46Q37 56 32 78z', '#4f7f4a') + yol('M17 14Q23 20 26 13Q32 4 39 13Q42 20 48 14Q54 41 32.5 43Q11 41 17 14z', '#c63f35') + yol('M32.5 7Q45 24 32.5 43Q20 24 32.5 7z', '#ec7a5c')],
  gemi: ['Kâğıt gemi', '#a9d3d6', daire(50, 15, 7, '#fff3cf') + yol('M32 14L47 46H17z', '#fffdf6') + yol('M32 14L47 46H32z', '#d5dfe4') + yol('M5 44l12 2h30l13-2-12 19H17z', '#fffdf6') + yol('M32 63V46h15l13-2-12 19z', '#d5dfe4') + yol('M0 60q8-6 16 0t16 0 16 0 17 0V82H0z', '#3f8a94') + yol('M0 70q8-6 16 0t16 0 16 0 17 0V82H0z', '#2f6f78')],
  kedi: ['Uykucu kedi', '#e9b99f', yol('M9 82Q8 60 32 58T57 82z', '#4a4358') + yol('M12 40L11 13l14 10q8-3 15 0l14-10-1 27Q52 62 32.5 62T12 40z', '#5a5169') + yol('M15 21l7 5-6 7zM50 21l-7 5 6 7z', '#e79d8f') + yol('M22 50q10-10 21 0-3 11-10.5 11T22 50z', '#f7ece0') + cizgi('M18 39q4 5 9 0M38 39q4 5 9 0', '#fbe9c8', 2.2) + yol('M29.5 47h6l-3 4z', '#c8564a') + cizgi('M32.5 51v3M18 50L6 47M18 54L7 56M47 50l12-3M47 54l11 2', '#fbe9c8', 1.3)],
  nar: ['Nar', '#dce6c3', yol('M25 22l-4-12 7 5 4-8 5 8 7-5-4 12z', '#a53232') + daire(32.5, 46, 26, '#c23b3a') + yol('M32.5 20a26 26 0 0 0-14 48q-8-26 14-48z', '#d95a4e') + yol('M24 34q10-9 22 0 8 14-2 26-12 8-20-2-7-12 0-24z', '#f8e3c4') + [[29, 38], [37, 36], [43, 42], [27, 46], [35, 45], [43, 51], [30, 54], [38, 56]].map(n => daire(n[0], n[1], 3.5, '#b5283a') + daire(n[0] - 1, n[1] - 1, 1, '#f3a8a2')).join('') + yaprak(38, 14, -18, 20, '#5f9455')],
  balon: ['Sıcak hava balonu', '#bfe1e6', grup('translate(2 74) scale(.26)', yol('M0 0h118a19 19 0 0 0 3-37 31 31 0 0 0-49-23A27 27 0 0 0 24-47 24 24 0 0 0 0 0z', '#fffdf5')) + cizgi('M23 48l4 14M42 48l-4 14', '#6b4a35', 1.4) + yol('M32.5 6C8 6 6 34 23 50h19C59 34 57 6 32.5 6z', '#d9553f') + yol('M32.5 6C20 12 20 36 28 50h9c8-14 8-38-4.5-44z', '#f4c763') + yol('M32.5 6C8 6 6 34 23 50h1C13 34 16 10 32.5 6z', '#b8402f') + kutu(26, 61, 13, 9, '#8f5f3d', 'rx="2"') + kutu(25, 60, 15, 3, '#6b4a35', 'rx="1"')],
  salyangoz: ['Salyangoz', '#cfe0b4', yol('M-4 68q40-10 74 0v16H-4z', '#7ea35f') + yol('M6 68q2-7 14-7h20q8-4 7-20 0-7 6-7t7 7q1 27-14 27z', '#e8c79c') + cizgi('M52 35l-3-11M57 35l2-10', '#e8c79c', 2.6) + daire(49, 23, 2.2, '#4a3a38') + daire(59, 24, 2.2, '#4a3a38') + daire(27, 44, 20, '#b8693f') + daire(26, 45, 15.5, '#d68b55') + cizgi('M27 60a15 15 0 1 1 13-15 11 11 0 1 1-11-10 8 8 0 1 1-7 9 4 4 0 0 1 7-1', '#8a4a2c', 2.6) + cizgi('M54 46q2 2 4 0', '#8a4a2c', 1.5)],
  cay: ['İnce belli çay', '#f1cfb2', cizgi('M26 16q-6-6 0-11M35 16q-6-6 0-11M43 16q-6-6 0-11', '#fffaf0', 2.4) + yol('M17 21h31q1 14-5 21 7 8 3 24H19q-4-16 3-24-6-7-5-21z', '#eef6f4') + yol('M18.5 29h28q-1 8-6 13 7 9 4 22h-24q-3-13 4-22-5-5-6-13z', '#b5402a') + yol('M18.5 29h9q0 8 1 13-4 9-2 22h-6q-3-13 4-22-5-5-6-13z', '#d9694a') + yol('M6 65h53q-5 9-13 9H19q-8 0-13-9z', '#fffaf0') + cizgi('M11 69h43', '#cf4a3a', 2) + kutu(47, 59, 9, 7, '#fff', 'transform="rotate(-8 51 62)"')],
  ucurtma: ['Uçurtma', '#c9dcef', grup('translate(-6 80) scale(.3)', yol('M0 0h118a19 19 0 0 0 3-37 31 31 0 0 0-49-23A27 27 0 0 0 24-47 24 24 0 0 0 0 0z', '#fffdf5')) + cizgi('M30 52q-9 7-1 13t-3 13', '#6b4a35', 1.4) + yol('M22 62l7-2 1 6zM33 69l-7 2 1-6z', '#f4c763') + yol('M36 6L54 26 30 52 14 20z', '#d9553f') + yol('M36 6L54 26 33 24z', '#f4c763') + yol('M14 20l19 4-3 28z', '#b8402f') + cizgi('M36 6L30 52M14 20L54 26', '#7a2f25', 1.2)]
};
var DIS = 'h3.4a2.6 2.6 0 0 0 5.2 0', KENAR = 'M0 0' + kez(9, () => DIS) + 'h3.4' + kez(11, () => 'v3.4a2.6 2.6 0 0 0 0 5.2') + 'v3.4' + kez(9, () => 'h-3.4a2.6 2.6 0 0 0-5.2 0') + 'h-3.4' + kez(11, () => 'v-3.4a2.6 2.6 0 0 0 0-5.2') + 'z';
// Pulun dış ölçüsü 80.8 x 98
function pulCiz(id, x, y) { var p = PULLAR[id]; return grup('translate(' + x + ' ' + y + ')', yol(KENAR, '#1d2430', 'opacity=".22" transform="translate(1.2 1.8)"') + yol(KENAR, '#fffdf7') + '<svg x="7.9" y="8" width="65" height="82" viewBox="0 0 65 82">' + kutu(0, 0, 65, 82, p[1]) + p[2] + '</svg>'); }

/* ---------- Manzaraların adları, ön yazıları ve başlangıç cümleleri ---------- */
var YER = {
  hava: { ad: 'Yağmur Kayası', kume: 'gerilim', on: 'Yağmurun kıyısından selam', anlat: 'Koyu bulutların altında kayalık bir ada, ileride güneş alan su ve kırmızı bir tekne.', bas: ['Burada yağmur bir duruyor, bir başlıyor. Benim içim de', 'Bulutların arasında açık bir yer gördüm. O an', 'Tekne kıyıya dönerken aklımdan geçen'] },
  ayrim: { ad: 'Rüzgârlı Yol Ayrımı', kume: 'gerilim', on: 'Yol ayrımından selam', anlat: 'İkiye ayrılan bir yol, ortasında tabela, eğilmiş bir ağaç ve bir uçurtma.', bas: ['Tabelanın önünde epeyce durdum, çünkü', 'Yolun biri şuraya gidiyor, öteki', 'Rüzgâr beni bir yöne itiyor, ben ise'] },
  koz: { ad: 'Kor Dağı', kume: 'ofke', on: 'Kor Dağı’ndan selam', anlat: 'Akşam göğünde lav akan bir yanardağ, eteğinde koyu çam ağaçları.', bas: ['Buranın sıcağı uzaktan belli oluyor. Beni kızdıran şey', 'Dağ gürlüyor ama aslında söylemek istediği', 'Öfkem konuşabilseydi önce şunu derdi:'] },
  tas: { ad: 'Ilık Taşlar Koyu', kume: 'ofke', on: 'Soğuyan taşlardan selam', anlat: 'Tüten bir yanardağın önünde ılık bir koy, taşların arasında gelincikler.', bas: ['Eskiden lav olan taşların arasında çiçek açmış. Bende de', 'Taşlar soğuyunca şunu daha rahat söyleyebildim:', 'Biraz bekleyince geriye kalan şey'] },
  mahalle: { ad: 'Işıklı Mahalle', kume: 'bag', on: 'Işıkları yanan mahalleden', anlat: 'Akşam vakti renkli evler, asılı ampuller, sokakta bir kedi.', bas: ['Pencerelerden birinde ışık yanıyor. İçeride', 'Bu sokakta yanımda olmasını istediğim kişi', 'Bu sokakta kendimi evimde hissettiren şey'] },
  tel: { ad: 'Mektup Teli', kume: 'bag', on: 'Öteki yakadan selam', anlat: 'Karşılıklı kayalıklarda iki ev, aralarındaki telde asılı zarflar, altta deniz.', bas: ['Aramızda bir deniz var ama teldeki zarfta', 'Karşı yakaya bakınca aklıma gelen ilk anı', 'Sana söyleyemediğim ama yazabileceğim şey'] },
  fener: { ad: 'Gece Feneri', kume: 'kesif', on: 'Fenerin ışığından selam', anlat: 'Gecede ışığı denize uzanan bir fener, suda bir balina kuyruğu.', bas: ['Fenerin ışığı bir an suya değdi ve', 'Karanlıkta ne olduğunu en çok merak ettiğim şey', 'Işık bir kez daha dönse görmek istediğim'] },
  yildiz: { ad: 'Yıldız Gözlemevi', kume: 'kesif', on: 'Yıldızların altından selam', anlat: 'Dönen yıldız izlerinin altında tepede bir gözlemevi, aşağıda ışığı yanan bir çadır.', bas: ['Gökyüzü burada yavaş yavaş dönüyor. Beni şaşırtan', 'Teleskopla baksaydım bulmak isterdim:', 'Çadırın içinden göğe bakarken düşündüğüm'] },
  ayna: { ad: 'Ayna Gölü', kume: 'kendilik', on: 'Göldeki yansımadan selam', anlat: 'Dağların yansıdığı durgun bir göl, ortasında bir kayık, üstte çiçekli bir dal.', bas: ['Suya bakınca kendime şunu sormak geldi içimden:', 'Yansımamın bana söyleyeceği nazik bir söz', 'Kayıktan bakınca kendimde fark ettiğim'] },
  sazlik: { ad: 'Ay Işığında Sazlık', kume: 'kendilik', on: 'Sazlıktan sessizce selam', anlat: 'Dolunayın altında durgun su, kıyıda bir balıkçıl, sazlar ve nilüferler.', bas: ['Balıkçıl hiç acele etmiyor. Ben de', 'Sazların arasında saklanmak isteyen yanım', 'Ay ışığında sessiz kalınca duyduğum'] },
  filiz: { ad: 'Filiz Tarlası', kume: 'umut', on: 'Yeni filizlerden selam', anlat: 'Sıra sıra filizler, bir sera, yel değirmeni ve mavi bir sulama kabı.', bas: ['Daha çok küçükler ama topraktan çıkmışlar. Benim filizim', 'Bugün küçücük de olsa suladığım şey', 'Bir ay sonra buraya gelsem görmek istediğim'] },
  hindiba: { ad: 'Hindiba Tepesi', kume: 'umut', on: 'Uçuşan tohumlardan selam', anlat: 'Gün batımında tohumları uçuşan hindibalar, yeşil tepeler, küçük bir ev.', bas: ['Tohumlar uçarken içimden şunu diledim:', 'Rüzgâr alıp götürse, varmasını istediğim yer', 'Küçük evin kapısını çalsam beni karşılayan'] }
};
var ORTAK = ['Bugün aklımda kalan küçük an', 'Sana anlatmak istediğim şey', 'Burada en çok duyduğum ses', 'Bunu kimseye söylemedim ama', 'Keşke sen de burada olsaydın, çünkü', 'Yarın için küçük bir dileğim var:'];
var KIME = ['Kendime', 'Bir arkadaşıma', 'Aileden birine', 'Öğretmenime', 'Okuduğum karaktere', 'Gelecek yaza'];
var CERCEVE = [['kenar', 'Krem kenarlı'], ['tam', 'Tam resim'], ['pencere', 'Oval pencere']];
var KAGIT = '#fdf6e6', MUREKKEP = '#23395d', KAHVE = '#4a3a38';

/* ---------- Kartın iki yüzü: çizim + yazı listesi ---------- */
var olcu = null;
function yaziTipi(boy, kalin) { return (kalin || 500) + ' ' + boy + 'px Literata, Georgia, serif'; }
function genislik(t, boy, kalin) { olcu = olcu || document.createElement('canvas').getContext('2d'); olcu.font = yaziTipi(boy, kalin); return olcu.measureText(t).width; }
function sigan(t, boy, en, kalin) { while (boy > 10 && genislik(t, boy, kalin) > en) boy -= .5; return boy; }
function satirlar(t, boy, en) {
  var s = [];
  t.split('\n').forEach(function (p) {
    var son = '';
    p.split(/\s+/).forEach(function (w) {
      while (genislik(w, boy) > en) { var n = w.length; while (genislik(w.slice(0, n), boy) > en) n--; if (son) s.push(son); son = ''; s.push(w.slice(0, n)); w = w.slice(n); }
      var d = son ? son + ' ' + w : w; if (genislik(d, boy) > en) { s.push(son); son = w; } else son = d;
    });
    s.push(son);
  });
  return s;
}
function onYuz(k, id) {
  var c = CIZ[k.m](id), y = k.on.trim(), yazi = [], s;
  if (k.c === 'tam') {
    s = c; if (y) { var b = sigan(y, 24, 500, 600), g = Math.round(genislik(y, b, 600)) + 40; s += kutu(0, 330, g + 12, 46, '#1d2430', .25) + yol('M0 326h' + (g + 14) + 'l-12 23 12 23H0z', KAGIT); yazi.push({ t: y, x: 22, y: 357, b: b, k: 600, r: KAHVE }); }
  } else {
    s = kutu(0, 0, 600, 400, KAGIT);
    if (k.c === 'pencere') s += '<clipPath id="' + id + '-o"><ellipse cx="300" cy="176" rx="254" ry="150"/></clipPath><g clip-path="url(#' + id + '-o)">' + grup('translate(30 -4) scale(.9)', c) + '</g><ellipse cx="300" cy="176" rx="263" ry="159" fill="none" stroke="#b98a4e" stroke-width="2.5"/>' + cizgi('M16 60V16H60M540 16h44v44M584 340v44h-44M60 384H16v-44', '#b98a4e', 2.5);
    else s += '<svg x="20" y="20" width="560" height="321" viewBox="0 28 600 344" preserveAspectRatio="xMidYMid slice">' + c + '</svg>';
    if (y) yazi.push({ t: y, x: 300, y: k.c === 'pencere' ? 374 : 378, b: sigan(y, 25, k.c === 'pencere' ? 440 : 540, 600), k: 600, r: KAHVE, o: 1 });
  }
  return { c: s, y: yazi };
}
function arkaYuz(k) {
  var yazi = [], boy = 25, m = k.mesaj.trim(), l, i, ara;
  do { boy--; l = satirlar(m, boy, 298); } while (boy > 14 && l.length * boy * 1.45 > 300);
  if (l.length * boy * 1.45 > 304) l = satirlar(m.replace(/\s+/g, ' '), boy, 298);
  ara = boy * 1.45; if (m) l.forEach(function (t, n) { yazi.push({ t: t, x: 28, y: 24 + ara * (n + 1) - 7, b: boy, r: MUREKKEP }); });
  var s = kutu(0, 0, 600, 400, KAGIT), cz = ''; for (i = 1; i * ara < 312; i++) cz += 'M28 ' + Math.round(24 + i * ara) + 'H328';
  s += cizgi(cz, '#d9cdb2', 1) + cizgi('M347 26V374', '#b98a4e', 2) + yol('M347 188l6 12-6 12-6-12z', '#c8563f');
  s += '<rect x="475" y="20" width="101" height="118" fill="none" stroke="#b9ab8d" stroke-width="1.5" stroke-dasharray="5 4"/>' + (k.pul ? pulCiz(k.pul, 485, 30) : '');
  [['Kime', k.kime], ['Kimden', k.kimden], ['Duygu', k.duygular.join(', ')]].forEach(function (e, n) { var y = 212 + n * 62; yazi.push({ t: e[0], x: 366, y: y - 20, b: 14, k: 600, r: '#7a6246' }); s += cizgi('M366 ' + (y + 12) + 'H574', '#b9ab8d', 1.4); var t = e[1].trim(), b = sigan(t, 21, 206); if (genislik(t, b) > 206) { while (t && genislik(t + '…', b) > 206) t = t.slice(0, -1); t += '…'; } /* en küçük boyda da sığmayan ad kırpılır */ if (t) yazi.push({ t: t, x: 366, y: y + 5, b: b, r: MUREKKEP }); });
  yazi.push({ t: YER[k.m].ad + ' · ' + DO.kumeler[YER[k.m].kume], x: 28, y: 375, b: 13.5, r: '#7a6246' });
  if (k.damga) {
    s += grup('translate(412 82) rotate(-9)', daire(0, 0, 44, 'none', 'stroke="#3a3560" stroke-width="2.6"') + daire(0, 0, 39, 'none', 'stroke="#3a3560" stroke-width="1.3"') + cizgi('M-37-11H37M-37 11H37', '#3a3560', 1.3) + kez(5, n => cizgi('M46 ' + (n * 13 - 26) + 'q9-8 18 0t18 0 18 0 18 0 18 0 18 0', '#3a3560', 2.2)), .82);
    [['DUYGU', -17, 13.5], [k.damga, 5, 14], ['POSTASI', 25, 12]].forEach(function (e) { yazi.push({ t: e[0], x: 412, y: 82 + e[1], b: e[2], k: 700, r: '#3a3560', o: 1, d: [-9, 412, 82] }); });
  }
  return { c: s, y: yazi };
}
function kacir(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
function svgYap(yuz, yazili, oz) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"' + (oz || '') + '>' + yuz.c + (yazili ? yuz.y.map(y => '<text x="' + y.x + '" y="' + y.y + '" font-family="Literata, Georgia, serif" font-size="' + y.b + '" font-weight="' + (y.k || 500) + '" fill="' + y.r + '"' + (y.o ? ' text-anchor="middle"' : '') + (y.d ? ' transform="rotate(' + y.d.join(' ') + ')"' : '') + '>' + kacir(y.t) + '</text>').join('') : '') + '</svg>';
}

var KAPAK = '<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">' + kutu(0, 0, 320, 180, '#a9744c') + cizgi('M0 38H320M0 84H320M0 131H320', '#8f5f3d', 2) +
  grup('translate(158 14) rotate(7)', kutu(3, 4, 150, 100, '#4f3222', .35) + kutu(0, 0, 150, 100, KAGIT) + cizgi('M10 20H78M10 32H72M10 44H80M10 56H64M10 68H76', MUREKKEP, 2.2) + cizgi('M88 8V92', '#b98a4e', 1) + cizgi('M95 62H142M95 74H142M95 86H128', '#b9ab8d', 1.4) + grup('scale(.46)', pulCiz('lale', 232, 14) + grup('translate(218 68)', daire(0, 0, 30, 'none', 'stroke="#3a3560" stroke-width="3"') + daire(0, 0, 24, 'none', 'stroke="#3a3560" stroke-width="1.5"') + cizgi('M32-14q8-8 16 0t16 0 16 0 16 0M32 0q8-8 16 0t16 0 16 0 16 0M32 14q8-8 16 0t16 0 16 0 16 0M-12 0H12', '#3a3560', 2.6)))) +
  grup('translate(18 50) rotate(-6)', kutu(3, 4, 174, 116, '#4f3222', .4) + kutu(0, 0, 174, 116, KAGIT) + '<svg x="7" y="7" width="160" height="92" viewBox="0 28 600 344">' + CIZ.fener('kp-kapak') + '</svg>' + cizgi('M52 108H122', '#b98a4e', 2)) +
  grup('translate(226 156) rotate(-14)', yol('M0 0l14-6h66v12H14z', '#e2b25c') + yol('M0 0l14-6v12z', '#f7e3bd') + daire(3, 0, 2, '#33363f') + kutu(72, -6, 10, 12, '#c8563f', 'rx="3"') + kutu(66, -6, 6, 12, '#c9ced6')) + '</svg>';

/* ==== ETKİNLİK ==== */
DO.atolye.ekle({ id: 'kartpostal', ad: 'Duygu Kartpostalı', oda: 'uret', ikon: 'mail', sure: '4 dk', sira: 4, kapak: KAPAK,
  ozet: 'Bir manzara seç, arkasına içinden geçeni yaz, pulunu yapıştır.',
  kur: function (kok, a) {
  var el = a.el, SIRA = Object.keys(YER), kayit = a.yukle(null) || {}, son = kayit.son && YER[kayit.son.m] ? kayit.son : null, k = kayit.kart, adim = 0, arka = false, basiliyor = false;
  function cek(haric) { var s = SIRA.filter(m => m !== haric); return s[Math.floor(Math.random() * s.length)]; }
  function yeni() { var m = cek(son && son.m); return { m: m, c: 'kenar', on: YER[m].on, duygular: [], pul: '', kime: '', kimden: '', mesaj: '', damga: '' }; }
  if (!k || !YER[k.m] || k.damga) k = yeni(); // damgalanan kart “son kart” olarak saklanır, yeniden girince taze kart gelir
  function dugme(sinif, ikon, ad, f) { return el('button', { type: 'button', class: sinif, onclick: f }, [ikon, ad]); }
  function sakla() { if (k.damga) son = JSON.parse(JSON.stringify(k)); a.kaydet({ kart: k, son: son }); }

  /* Masa ve kart */
  var on = el('div', { class: 'kp-yuz' }), ark = el('div', { class: 'kp-yuz kp-arka' }), kart = el('div', { class: 'kp-kart' }, [on, ark]);
  var cevirD = dugme('dugme ikincil kp-cevir', a.ikon('repeat'), '', function () { cevir(!arka); a.bildir(arka ? 'Kartın arka yüzü.' : 'Kartın ön yüzü.'); }), cevirY = el('span'); cevirD.append(cevirY);
  var masa = el('div', { class: 'kp-masa' }, [el('div', { class: 'kp-tasiyici' }, kart), cevirD]);
  function cevir(v) { arka = v; kart.classList.toggle('donuk', v); on.setAttribute('aria-hidden', String(v)); ark.setAttribute('aria-hidden', String(!v)); cevirY.textContent = v ? 'Ön yüze çevir' : 'Arka yüze çevir'; }
  function ciz() {
    var y = YER[k.m], e = t => ' role="img" aria-label="' + kacir(t) + '"';
    on.innerHTML = svgYap(onYuz(k, 'kp-on'), true, e('Kartın ön yüzü, ' + y.ad + ': ' + y.anlat + (k.on.trim() ? ' Üstündeki yazı: ' + k.on.trim() : '')));
    ark.innerHTML = svgYap(arkaYuz(k), true, e('Kartın arka yüzü. ' + (k.mesaj.trim() || 'Yazı alanı boş.') + (k.pul ? ' Pul: ' + PULLAR[k.pul][0] + '.' : ' Pul yeri boş.') + (k.damga ? ' Damgalandı.' : '')));
  }
  function degisti() { var b = DO.$('.at-bitis', kok); if (b) b.remove(); ciz(); sakla(); ileriYaz(); }

  /* 1. Manzara */
  function radyo(ad, deger, secili, sinif, ic, f) { return el('label', { class: sinif }, [el('input', { type: 'radio', name: 'kp-' + ad, value: deger, checked: secili, onchange: f })].concat(ic)); }
  function resim(svg, sinif) { return el('span', { class: sinif, 'aria-hidden': 'true', html: svg }); }
  function manzaraSec(m) { basSayfa = 0; if (!k.on.trim() || k.on === YER[k.m].on) { k.on = YER[m].on; onAlan.value = k.on; } k.m = m; cipCiz(); basCiz(); degisti(); }
  var manzaralar = el('div', { class: 'kp-adalar', role: 'radiogroup', 'aria-label': 'Manzara' }, Object.keys(DO.kumeler).map(function (u) {
    return el('div', { class: 'kp-ada', 'data-kume': u }, [el('p', {}, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), DO.kumeler[u]]), el('div', {}, SIRA.filter(m => YER[m].kume === u).map(function (m) {
      return radyo('m', m, k.m === m, 'kp-sec', [resim('<svg viewBox="0 0 600 400">' + CIZ[m]('kp-m' + m) + '</svg>', 'kp-kucuk'), YER[m].ad], function () { manzaraSec(m); cevir(false); });
    }))]);
  }));

  /* 2. Ön yüz */
  function alan(ad, etiket, deger, uzun, cok, f) {
    var g = el(cok ? 'textarea' : 'input', { class: 'alan', id: 'kp-' + ad, maxlength: uzun, autocomplete: 'off', rows: cok ? 5 : null, type: cok ? null : 'text' }); g.value = deger;
    g.addEventListener('input', function () { f(g.value); degisti(); }); return { g: g, kutu: el('div', { class: 'kp-alan' }, [el('label', { for: 'kp-' + ad }, etiket), g]) };
  }
  var onA = alan('on', 'Resmin üstündeki yazı', k.on, 40, false, function (v) { k.on = v; }), onAlan = onA.g;
  var onPanel = [el('div', { class: 'kp-cerceve', role: 'radiogroup', 'aria-label': 'Çerçeve' }, CERCEVE.map(function (c) {
    var i = { kenar: kutu(3, 3, 54, 34, '#fff3da') + kutu(6, 6, 48, 24, '#5f9aa0'), tam: kutu(3, 3, 54, 34, '#5f9aa0') + kutu(3, 26, 30, 6, '#fff3da'), pencere: kutu(3, 3, 54, 34, '#fff3da') + '<ellipse cx="30" cy="18" rx="22" ry="12" fill="#5f9aa0"/>' }[c[0]];
    return radyo('c', c[0], k.c === c[0], 'kp-sec', [resim('<svg viewBox="0 0 60 40">' + i + '<rect x="3" y="3" width="54" height="34" fill="none" stroke="#6b5a48"/></svg>', 'kp-kucuk'), c[1]], function () { k.c = c[0]; degisti(); });
  })), onA.kutu];

  /* 3. Arka yüz */
  var kimeA = alan('kime', 'Kime?', k.kime, 28, false, function (v) { k.kime = v; kimeCiz(); }), mesajA = alan('mesaj', 'Kartın yazısı', k.mesaj, 240, true, function (v) { k.mesaj = v; sayac(); }), kimdenA = alan('kimden', 'Kimden? (takma ad da olur)', k.kimden, 28, false, function (v) { k.kimden = v; });
  var kalan = el('p', { class: 'kucuk soluk kp-kalan' }), baslar = el('div', { class: 'kp-baslar' }), cipler = el('div', { class: 'kp-cipler', role: 'group', 'aria-label': 'Karttaki duygular' }), baska = el('select', { class: 'alan', id: 'kp-baska', onchange: function () { var v = baska.value; if (v) duyguSec(v, true); } });
  var kimeler = el('div', { class: 'at-dugmeler kp-kime', role: 'group', 'aria-label': 'Hazır seçenekler' }, KIME.map(t => el('button', { type: 'button', class: 'kp-cip', 'data-ad': t, onclick: function () { kimeA.g.value = t; k.kime = t; kimeCiz(); degisti(); } }, t)));
  function kimeCiz() { Array.from(kimeler.children).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.ad === k.kime.trim())); }); }
  function sayac() { var n = 240 - mesajA.g.value.length; kalan.textContent = n > 0 ? 'Kartta ' + n + ' harflik yer var.' : 'Kart doldu. Bir şey eklemek için biraz kısaltman gerek.'; }
  function basCiz() {
    var h = YER[k.m].bas.concat(ORTAK), n = Math.ceil(h.length / 3); basSayfa %= n;
    baslar.replaceChildren.apply(baslar, h.slice(basSayfa * 3, basSayfa * 3 + 3).map(c => dugme('kp-bas', a.ikon('pen-line'), c, function () { var g = mesajA.g, v = g.value.trim(); if (v.length + c.length > 236) { a.bildir('Kartta bu cümleye yer kalmadı.'); return; } g.value = (v ? v + '\n' : '') + c + ' '; g.dispatchEvent(new Event('input', { bubbles: true })); g.focus(); g.setSelectionRange(g.value.length, g.value.length); })));
  }
  var basSayfa = 0, baskaBas = dugme('dugme sade kp-sol', a.ikon('refresh-cw'), 'Başka cümleler göster', function () { basSayfa++; basCiz(); a.bildir('Üç yeni cümle geldi.'); });
  function duyguSec(d, odak) {
    var i = k.duygular.indexOf(d); if (i >= 0) k.duygular.splice(i, 1); else if (k.duygular.length > 2) { a.bildir('Kartta üç duyguluk yer var. Birini çıkarıp bunu ekleyebilirsin.'); cipCiz(); return; } else k.duygular.push(d);
    cipCiz(); degisti(); if (!odak) { var b = cipler.querySelector('[data-ad="' + d + '"]'); if (b) b.focus(); }
  }
  function cipCiz() {
    var u = YER[k.m].kume, l = DO.duygular.filter(d => d.kume === u || k.duygular.indexOf(d.ad) >= 0);
    cipler.replaceChildren.apply(cipler, l.map(function (d) { var v = k.duygular.indexOf(d.ad) >= 0; return el('button', { type: 'button', class: 'kp-cip', 'data-kume': d.kume, 'data-ad': d.ad, 'aria-pressed': String(v), onclick: function () { duyguSec(d.ad); } }, [v ? a.ikon('check') : el('span', { class: 'nokta', 'aria-hidden': 'true' }), d.ad]); }));
    baska.replaceChildren(el('option', { value: '' }, 'Başka bir duygu ekle')); DO.duygular.forEach(function (d) { if (l.indexOf(d) < 0) baska.append(el('option', { value: d.ad }, d.ad)); });
  }
  var arkaPanel = [kimeA.kutu, kimeler,
    mesajA.kutu, kalan, el('p', { class: 'kp-ara' }, 'Başlamak zorsa bir cümle al, devamını sen getir:'), baslar, baskaBas,
    el('p', { class: 'kp-ara' }, 'Bu kartta hangi duygu var? En çok üç tane seçebilirsin.'), cipler, el('label', { class: 'gizli-metin', for: 'kp-baska' }, 'Başka bir duygu ekle'), baska, kimdenA.kutu];

  /* 4. Pul ve damga */
  var pullar = el('div', { class: 'kp-pullar', role: 'radiogroup', 'aria-label': 'Pul' }, Object.keys(PULLAR).map(p => radyo('p', p, k.pul === p, 'kp-sec', [resim('<svg viewBox="-3 -3 88 105">' + pulCiz(p, 0, 0) + '</svg>', 'kp-pul'), PULLAR[p][0]], function () { k.pul = p; degisti(); cevir(true); })));
  var cerceveli = document.documentElement.classList.contains('cercevede');
  var cikti = el('div', { class: 'at-dugmeler' }, [dugme('dugme ikincil', a.ikon('download'), 'İki yüzü resim olarak indir', indir), cerceveli ? null : dugme('dugme ikincil', a.ikon('printer'), 'Yazdır', yazdir)]);

  /* Adımlar */
  var bosNot = el('p', { class: 'not kp-bos' }, 'Arka yüz henüz boş. İstersen “Arka yüz” bölümüne dönüp bir iki cümle yaz. Yalnızca resimli bir kart da olur.');
  var IPUCU = ['Bugünkü hâline en yakın yeri seç. Doğru ya da yanlış manzara yok.', 'Çerçeveyi seç. İstersen selam yazısını kendi sözünle değiştir.', 'Kısa yaz, kart küçük. Bu kartı kimseye göstermek zorunda değilsin.', 'Pulunu seç, sonra damgayı bas. Damgadan sonra da yazını düzeltebilirsin.'];
  var ADIM = [['Manzara', 'Kart nereden geliyor?', [manzaralar, dugme('dugme sade kp-sol', a.ikon('dices'), 'Benim yerime seç', function () { var m = cek(k.m); DO.$('[value=' + m + ']', manzaralar).checked = true; manzaraSec(m); cevir(false); a.bildir(YER[m].ad + ' seçildi.'); })]], ['Ön yüz', 'Resmin çevresi ve yazısı', onPanel], ['Arka yüz', 'Arkasına ne yazacaksın?', arkaPanel], ['Pul', 'Bir pul yapıştır', [pullar, bosNot, cikti]]];
  var sekme = el('div', { class: 'kp-sekme', role: 'tablist', 'aria-label': 'Kartın bölümleri' }, ADIM.map((s, i) => el('button', { type: 'button', role: 'tab', id: 'kp-t' + i, 'aria-controls': 'kp-p' + i, onclick: function () { git(i); }, onkeydown: function (e) { var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: 3 }[e.key]; if (n == null) return; e.preventDefault(); git((n + 4) % 4); sekme.children[adim].focus(); } }, s[0])));
  var paneller = ADIM.map((s, i) => el('section', { class: 'kp-panel', role: 'tabpanel', id: 'kp-p' + i, 'aria-labelledby': 'kp-t' + i, tabindex: '-1' }, [el('h3', {}, s[1]), el('p', { class: 'soluk kp-ipucu' }, IPUCU[i])].concat(s[2])));
  var ileri = el('button', { type: 'button', class: 'dugme kp-ileri', onclick: function () { if (adim < 3) { git(adim + 1); paneller[adim].focus({ preventScroll: true }); kok.scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' }); } else if (k.damga) bitti(); else damgala(); } });
  function git(i) {
    adim = i; Array.from(sekme.children).forEach(function (b, n) { b.setAttribute('aria-selected', String(n === i)); b.tabIndex = n === i ? 0 : -1; paneller[n].hidden = n !== i; });
    cevir(i > 1); ileriYaz();
  }
  function ileriYaz() { cikti.hidden = !k.damga; bosNot.hidden = !!k.mesaj.trim() || !!k.damga; ileri.replaceChildren(adim < 3 ? 'Devam et' : k.damga ? 'Kartı tamamla' : 'Damgayı bas', adim < 3 ? a.ikon('arrow-right') : k.damga ? a.ikon('check') : a.ikon('stamp')); }

  function damgala() {
    if (basiliyor) return; if (!k.pul) { a.bildir('Önce bir pul seç, damga onun üstüne basılacak.'); var p = DO.$('input', pullar); p.focus(); return; }
    var t = new Date(), iki = n => (n < 10 ? '0' : '') + n, tarih = iki(t.getDate()) + '.' + iki(t.getMonth() + 1) + '.' + t.getFullYear(); cevir(true);
    function vur() { k.damga = tarih; sonD.hidden = true; basiliyor = false; a.nota(92, .22, { tur: 'triangle', guc: .3 }); degisti(); a.bildir('Kart damgalandı: ' + tarih); }
    if (a.sakin) { vur(); bitti(); return; }
    basiliyor = true; masa.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    a.sonra(function () { // önce kart dönsün, sonra damga insin
      var d = el('div', { class: 'kp-damga', 'aria-hidden': 'true', html: '<svg viewBox="0 0 100 130">' + yol('M38 18a12 12 0 0 1 24 0q0 10-5 18l4 44H39l4-44q-5-8-5-18z', '#a5623c') + yol('M50 6a12 12 0 0 1 12 12q0 10-5 18l4 44H51z', '#874c2d') + kutu(16, 78, 68, 26, '#c98f3c', 'rx="5"') + kutu(16, 92, 68, 12, '#a8742c', 'rx="4"') + kutu(12, 104, 76, 9, '#3a3560', 'rx="3"') + '</svg>' });
      masa.firstChild.append(d); a.sonra(vur, 460); a.sonra(function () { d.remove(); bitti(); }, 1150);
    }, 420);
  }
  function bitti() {
    var m = k.mesaj.trim(), y = YER[k.m], kime = k.kime.trim(), sec = k.duygular.slice();
    if (!sec.length) sec = DO.duygular.filter(d => d.kume === y.kume).slice(0, 3).map(d => d.ad);
    a.bitir({ baslik: 'Kartın yola hazır', metin: y.ad + ' kartın damgalandı' + (kime ? ' (kime: ' + kime + ')' : '') + '. ' + (m ? 'İçinden geçeni bir yere koydun ve ona söz buldun. ' : 'Arkası boş kalan bir kart da olur, bazen resim yeter. ') + (k.duygular.length ? '' : 'Karta duygu yazmadın. Aşağıda bu manzaranın sözcükleri var, biri sana uyuyorsa defterine ekleyebilirsin. ') + 'Kart yalnızca bu cihazda duruyor, kimseye gönderilmedi. Pul bölümündeki düğmelerle indirebilir' + (cerceveli ? '' : ' ya da yazdırıp elden verebilir') + 'sin. Kendine yazdıysan sende kalsın.', duygular: sec, not: m ? 'Kartpostal, ' + y.ad + (kime ? ' (' + kime + ')' : '') + ': ' + m : null });
  }

  /* İndir ve yazdır */
  function indir() {
    var c = el('canvas', { width: 1280, height: 1720 }), x = c.getContext('2d'), yuzler = [onYuz(k, 'kp-i'), arkaYuz(k)]; x.fillStyle = '#d8cbb2'; x.fillRect(0, 0, 1280, 1720);
    function yaz(i) {
      if (i > 1) { a.png(c, 'duygu-kartpostali'); return; }
      var r = new Image(); r.onerror = function () { a.bildir('Resim hazırlanamadı.'); };
      r.onload = function () {
        x.save(); x.translate(40, 40 + i * 840); x.drawImage(r, 0, 0, 1200, 800); x.scale(2, 2);
        yuzler[i].y.forEach(function (y) { x.save(); if (y.d) { x.translate(y.d[1], y.d[2]); x.rotate(y.d[0] * Math.PI / 180); x.translate(-y.d[1], -y.d[2]); } x.font = yaziTipi(y.b, y.k); x.fillStyle = y.r; x.textAlign = y.o ? 'center' : 'left'; x.fillText(y.t, y.x, y.y); x.restore(); });
        x.restore(); yaz(i + 1);
      };
      r.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgYap(yuzler[i], false, ' width="1200" height="800"'));
    }
    yaz(0);
  }
  function yazdir() { a.yazdir(el('div', { class: 'at-kartpostal kp-kagit' }, [el('div', { html: svgYap(onYuz(k, 'kp-y'), true) }), el('div', { class: 'kp-ters', html: svgYap(arkaYuz(k), true) }), el('p', {}, 'Dış kenarlardan kes, iki yüzün birleştiği çizgiden arkaya katla ve yapıştır.')])); }

  var sonD = dugme('dugme sade kp-sol', a.ikon('mail'), 'Son damgaladığın kartı aç', function () { k = JSON.parse(JSON.stringify(son)); sonD.hidden = true; doldur(); git(3); kok.scrollIntoView({ block: 'start' }); }); sonD.hidden = !son;
  function doldur() {
    var b = DO.$('.at-bitis', kok); if (b) b.remove(); onAlan.value = k.on; kimeA.g.value = k.kime; mesajA.g.value = k.mesaj; kimdenA.g.value = k.kimden;
    [['m', k.m], ['c', k.c], ['p', k.pul]].forEach(function (n) { DO.$$('[name=kp-' + n[0] + ']', kok).forEach(function (r) { r.checked = r.value === n[1]; }); });
    sayac(); kimeCiz(); basCiz(); cipCiz(); ciz();
  }

  kok.append(el('p', { class: 'giris' }, 'Duygunun bir yeri olsaydı oradan nasıl bir kart atardın? Manzaranı seç, arkasını yaz, damgala.'),
    el('div', { class: 'kp-duzen' }, [masa, el('div', { class: 'kp-tezgah' }, [sekme].concat(paneller, ileri, sonD))]));
  [onA, kimeA, mesajA, kimdenA].forEach(function (x) { a.guvenli(x.g); });
  doldur(); git(0); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (kok.isConnected) ciz(); });
}
});
