// BEŞ DUYU MOLASI — kurşun kalemle çizilmiş bir koy; çevrende bir şey fark ettikçe parça parça renklenir (5 gör, 4 dokun, 3 duy, 2 kokla, 1 tat).
var KAGIT = '#f7f0e1', KALEM = '#7b7061';
/* ---------- Koyun üç vakti ---------- */
var VAKIT = [
  { ad: 'sabah', gok: ['#86c3d8', '#fdebca'], gunes: ['#ffd772', 330, 96, 25], bulut: '#fffaf0', uzak: '#a5c3b4', yakin: '#6d9f7b', selvi: '#3e7257', deniz: ['#6fbcbc', '#2c818c'], parilti: '#e9fbf4', ev: '#fff6e6', cam: '#6d8791' },
  { ad: 'ikindi', gok: ['#e58a6b', '#fbd99d'], gunes: ['#fff1c4', 345, 146, 30], bulut: '#fbc9a4', uzak: '#a98aa0', yakin: '#6c6f8c', selvi: '#474e6c', deniz: ['#e2a186', '#566c93'], parilti: '#ffe7bd', ev: '#ffe9d0', cam: '#8a5a58' },
  { ad: 'gece', gok: ['#13244a', '#4a6d8e'], gunes: ['#f8efcb', 330, 84, 22], bulut: '#35537a', uzak: '#34536c', yakin: '#22405a', selvi: '#152c42', deniz: ['#386a86', '#15324d'], parilti: '#dcecf5', ev: '#b9c6cf', cam: '#ffcf6e', gece: true }
];
/* ---------- Çizim: class="d" yalnızca renkli hâlde görünür ---------- */
function ev(x, y, w, h, P, cati) {
  return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + P.ev + '"/><path d="M' + (x - 3) + ' ' + y + 'L' + (x + w / 2) + ' ' + (y - 9) + 'L' + (x + w + 3) + ' ' + y + 'z" fill="' + cati + '"/><rect x="' + (x + 4) + '" y="' + (y + 5) + '" width="4" height="5" fill="' + P.cam + '"/><rect x="' + (x + w - 8) + '" y="' + (y + 5) + '" width="4" height="5" fill="' + P.cam + '"/>';
}
function selvi(x, y, b, P) { return '<path d="M' + x + ' ' + y + 'q-' + b * .24 + ' -' + b * .3 + ' 0 -' + b + 'q' + b * .24 + ' ' + b * .7 + ' 0 ' + b + 'z" fill="' + P.selvi + '"/>'; }
function marti(x, y, o) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + o + ')"><path d="M-30 -7Q-14 -19 0 -3Q14 -19 30 -7Q13 -9 4 5Q0 9 -4 5Q-13 -9 -30 -7z" fill="#fffdf6"/><path class="d" d="M-30 -7l8 -4 -1 4zM30 -7l-8 -4 1 4z" fill="#59656b"/></g>'; }
function cizgi(d, renk, g, ek) { return '<path d="' + d + '" fill="none" stroke="' + renk + '" stroke-width="' + g + '" stroke-linecap="round"' + (ek || '') + '/>'; }
function lavanta() {
  var s = '', dal = [[-26, -52, -14], [-15, -66, -8], [-4, -58, -3], [6, -72, 3], [16, -60, 8], [27, -50, 14]];
  dal.forEach(function (d, i) { var x = 222 + d[0], y = 302 + d[1]; s += cizgi('M222 304Q' + (222 + d[2] * .4) + ' ' + (y + 34) + ' ' + x + ' ' + y, '#6f9468', 2); for (var k = 0; k < 4; k++) s += '<ellipse cx="' + (x + (222 - x) * k * .09) + '" cy="' + (y - 4 + k * 6.4) + '" rx="' + (3.2 + k * .7) + '" ry="4.4" fill="' + ((i + k) % 2 ? '#8d78c4' : '#a893d8') + '"/>'; });
  return s;
}
function sekil(P, on) {
  var g = P.gunes, S = {}, i, s;
  s = '<rect x="-80" y="-5" width="1060" height="260" fill="url(#' + on + 'g)"/>';
  if (P.gece) [[60, 40], [130, 90], [265, 40], [400, 34], [470, 120], [560, 36], [604, 96], [700, 50], [780, 88], [850, 34], [930, 70], [20, 104], [385, 130]].forEach(function (y, j) { s += '<circle class="d" cx="' + y[0] + '" cy="' + y[1] + '" r="' + (j % 3 ? 1.3 : 2) + '" fill="#f8efcb"/>'; });
  else s += '<circle class="d" cx="' + g[1] + '" cy="' + g[2] + '" r="' + g[3] * 1.7 + '" fill="' + g[0] + '" opacity=".3"/>';
  s += '<circle cx="' + g[1] + '" cy="' + g[2] + '" r="' + g[3] + '" fill="' + g[0] + '"/>';
  if (P.gece) s += '<circle class="d" cx="322" cy="78" r="5" fill="#e6d9a8"/><circle class="d" cx="338" cy="92" r="3.4" fill="#e6d9a8"/>';
  s += '<path d="M562 84q3 -15 18 -13q8 -15 25 -9q12 -6 18 6q15 0 15 16z" fill="' + P.bulut + '"/><path d="M38 72q3 -13 17 -11q9 -15 26 -7q13 -4 17 8q12 0 12 10z" fill="' + P.bulut + '"/><path d="M806 118q3 -13 17 -11q9 -13 25 -6q14 -2 16 17z" fill="' + P.bulut + '"/>'; S.gok = s;
  S.tepe = '<path d="M150 240Q300 172 400 200Q500 178 600 206Q760 158 985 184V240z" fill="' + P.uzak + '"/><path d="M-80 260V150Q40 120 130 156Q230 192 372 240L372 260z" fill="' + P.yakin + '"/><path d="M566 240Q604 206 650 203Q740 196 800 204Q900 178 985 164V250H566z" fill="' + P.yakin + '"/>' +
    ev(20, 134, 26, 20, P, '#b9593f') + ev(62, 136, 22, 19, P, '#a84c38') + ev(120, 150, 24, 19, P, '#b9593f') + ev(172, 168, 25, 20, P, '#a84c38') + ev(212, 182, 22, 18, P, '#c26a48') + ev(262, 200, 21, 16, P, '#b9593f') +
    selvi(106, 160, 36, P) + selvi(160, 180, 34, P) + selvi(204, 198, 32, P) + selvi(248, 210, 30, P) + selvi(-10, 150, 38, P) + selvi(740, 206, 32, P) + selvi(758, 206, 24, P) + ev(800, 188, 26, 18, P, '#b9593f') + selvi(850, 200, 34, P);
  s = '<path d="M-80 222Q220 217 460 222T985 220V350H-80z" fill="url(#' + on + 'd)"/><g class="bd-par">';
  [[70, 250, 34], [150, 286, 46], [330, 244, 26], [312, 276, 40], [455, 262, 30], [590, 248, 30], [610, 280, 44], [700, 262, 36], [790, 298, 50], [880, 256, 36], [20, 312, 40], [470, 300, 22], [712, 322, 40]].forEach(function (d) { s += cizgi('M' + d[0] + ' ' + d[1] + 'q' + d[2] / 4 + ' -5 ' + d[2] / 2 + ' 0t' + d[2] / 2 + ' 0', P.parilti, 2.2, ' opacity=".6"'); }); S.deniz = s + '</g>';
  S.yelkenli = '<g transform="translate(-34 0)"><g class="bd-sal"><path class="d" d="M488 262q27 7 56 0l-8 8h-40z" fill="' + P.deniz[1] + '" opacity=".5"/><path d="M517 178V246" stroke="#6d4a2f" stroke-width="3" fill="none"/><path d="M521 184Q548 214 550 240H521z" fill="#fff6e2"/><path d="M513 192Q498 220 492 240H513z" fill="#f0bd62"/><path d="M482 246H554L543 262Q518 266 494 262z" fill="#b5482f"/><path class="d" d="M484 249H552l-2 4H487z" fill="#fff6e2"/><path d="M517 178l-12 4 12 4z" fill="#2f7d7a"/></g></g>';
  S.fener = (P.gece ? '<g class="d bd-huzme"><path d="M662 127L380 78V152z" fill="url(#' + on + 'l)"/><path d="M674 127L985 88V162z" fill="url(#' + on + 'r)"/></g>' : '') + '<path d="M640 210q4 -9 16 -9h26q12 0 16 9z" fill="#7d8a86"/><path d="M657 202L661 138H675L679 202z" fill="#fff8ea"/><path d="M658.300 182l1.300 -18h16.800l1.200 18zM660.500 150l.7 -10h13.600l.7 10z" fill="#c4553c"/><rect x="656" y="133" width="24" height="5" rx="1" fill="#4a565c"/><rect x="661" y="121" width="14" height="12" fill="#ffd977"/><path d="M658 121q10 -15 20 0z" fill="#c4553c"/><rect x="665" y="188" width="6" height="14" fill="#6d4a2f"/>';
  S.dalga = '<g transform="translate(176 46) scale(.75)"><path d="M488 334Q492 306 510 300Q518 284 536 288Q556 286 564 302Q584 308 592 334z" fill="#66757b"/><path class="d" d="M514 302q8 -10 20 -9l-8 22zM560 306q10 4 16 16l-18 -4z" fill="#8c9a9e"/><g class="bd-kopuk"><path d="M468 338q4 -14 18 -10q3 -13 16 -9q9 -10 20 0q12 -8 20 2q13 -8 20 3q12 -6 17 5q14 -4 18 9z" fill="#fdfcf5"/><path class="d" d="M492 306a3 3 0 1 0 .1 0zM503 290a2.200 2.200 0 1 0 .1 0zM586 300a3 3 0 1 0 .1 0zM574 286a2.200 2.200 0 1 0 .1 0zM484 292a1.800 1.800 0 1 0 .1 0z" fill="#fdfcf5"/></g></g>';
  S.marti = '<g class="bd-suz">' + marti(462, 92, 1) + marti(520, 62, .68) + marti(418, 58, .52) + '</g>';
  s = '<rect x="-80" y="-6" width="1060" height="20" fill="#9a6a42"/><rect class="d" x="-80" y="10" width="1060" height="4" fill="#70482b"/><rect x="-80" y="338" width="1060" height="25" fill="#c99864"/><rect x="-80" y="363" width="1060" height="64" fill="#a97648"/>';
  [[-60, 346, 160], [120, 354, 60], [700, 347, 130], [470, 357, 90], [850, 355, 90]].forEach(function (d) { s += cizgi('M' + d[0] + ' ' + d[1] + 'q' + d[2] / 2 + ' 4 ' + d[2] + ' 0', '#a97648', 1.6); });
  [[-50, 382, 170], [150, 394, 120], [520, 380, 130], [690, 396, 150], [860, 380, 90], [40, 408, 130], [560, 410, 110]].forEach(function (d) { s += cizgi('M' + d[0] + ' ' + d[1] + 'q' + d[2] / 2 + ' 6 ' + d[2] + ' -1', '#84562f', 1.8); });
  S.ahsap = s + '<ellipse cx="270" cy="392" rx="15" ry="6" fill="#84562f"/><ellipse cx="270" cy="392" rx="8" ry="3" fill="#5f3c20"/><ellipse cx="745" cy="381" rx="12" ry="5" fill="#84562f"/>';
  s = '<path d="M215 14V44" stroke="#6d4a2f" stroke-width="2" fill="none"/><path d="M215 48V116" stroke="#6d4a2f" stroke-width="1.6" fill="none"/>';
  [[193, 40], [204, 52], [226, 58], [237, 46]].forEach(function (t) { s += '<rect x="' + (t[0] - 3.500) + '" y="50" width="7" height="' + t[1] + '" rx="3" fill="#dcb469"/><rect class="d" x="' + (t[0] - 2) + '" y="53" width="2" height="' + (t[1] - 7) + '" rx="1" fill="#f6dfa8"/>'; });
  S.can = '<g class="bd-can">' + s + '<ellipse cx="215" cy="46" rx="29" ry="6" fill="#8a5a36"/><circle cx="215" cy="80" r="6" fill="#8a5a36"/><path d="M215 114q12 10 0 26q-12 -16 0 -26z" fill="#2f7d7a"/></g>' + '<g class="d bd-ses">' + cizgi('M254 70q9 14 0 28M264 62q15 22 0 44M176 70q-9 14 0 28', '#fff3cf', 2.6) + '</g>';
  S.lavanta = '<g class="bd-dal">' + lavanta() + '</g><path d="M197 310H247L241 351Q222 356 203 351z" fill="#c5714c"/><path class="d" d="M236 310h11l-6 41q-4 1.500 -9 2z" fill="#a85a39"/><rect x="192" y="299" width="60" height="12" rx="3" fill="#d58460"/>';
  S.cakil = '<ellipse cx="291" cy="343" rx="28" ry="10.500" fill="#8b999f"/><ellipse cx="288" cy="325" rx="20" ry="8.500" fill="#d1bf9f"/><ellipse cx="292" cy="310" rx="13" ry="7" fill="#64757d"/>' + cizgi('M268 341q20 6 44 -2', '#c3ccce', 2, ' class="d"') + cizgi('M284 308q7 -3 13 1', '#9fb0b6', 1.8, ' class="d"') + '<circle class="d" cx="281" cy="324" r="1.500" fill="#9c8965"/><circle class="d" cx="293" cy="328" r="1.500" fill="#9c8965"/><circle class="d" cx="298" cy="322" r="1.200" fill="#9c8965"/>';
  s = '<path d="M334 345H466Q472 346 473 352L482 402H318L327 352Q328 346 334 345z" fill="#2f8078"/>';
  function zik(y, x0, x1, renk) { var d = 'M' + x0 + ' ' + y, n = Math.round((x1 - x0) / 9), w = (x1 - x0) / n; for (var k = 0; k < n; k++) d += 'l' + w.toFixed(1) + ' ' + (k % 2 ? 6 : -6); return '<path d="' + d + '" fill="none" stroke="' + renk + '" stroke-width="3" stroke-linejoin="round"/>'; }
  s += zik(366, 326, 474, '#f4e3bd') + zik(378, 324, 477, '#e59a5b') + zik(390, 322, 479, '#f4e3bd'); for (i = 0; i < 17; i++) s += cizgi('M' + (321 + i * 9.900) + ' 402v9', '#f4e3bd', 3); S.ortu = s;
  S.kedi = '<g class="bd-kuyruk"><path d="M428 342C452 350 470 338 466 318C464 306 452 308 453 317" fill="none" stroke="#b26428" stroke-width="13" stroke-linecap="round" data-k="13"/><path d="M428 342C452 350 470 338 466 318C464 306 452 308 453 317" fill="none" stroke="#dd8f49" stroke-width="10" stroke-linecap="round" data-k="10"/></g>' +
    '<path d="M362 352C352 322 366 282 400 278C434 282 448 322 438 352Q400 360 362 352z" fill="#dd8f49"/><path d="M375 262L374 230Q375 226 379 229L396 244zM425 262L426 230Q425 226 421 229L404 244z" fill="#dd8f49"/><path class="d" d="M379 248L379 235L389 244zM421 248L421 235L411 244z" fill="#b26428"/><ellipse cx="400" cy="263" rx="29" ry="24" fill="#dd8f49"/>' +
    cizgi('M400 241v13M390 243l2 9M410 243l-2 9', '#b26428', 3.400) + cizgi('M385 296q15 8 30 0M379 312q21 10 42 0M376 329q24 10 48 0', '#b26428', 4) + cizgi('M371 266l-13 -3M371 271l-13 2M429 266l13 -3M429 271l13 2', '#f6e3c6', 1.400) + '<path class="d" d="M362 352q-3 -13 7 -18q10 5 11 21zM438 352q3 -13 -7 -18q-10 5 -11 21z" fill="#c97a38"/>';
  S.mandalina = '<circle cx="528" cy="334" r="18.500" fill="#f0902f"/><path class="d" d="M514 346a18.500 18.500 0 0 0 32 -8q-12 14 -32 8z" fill="#cf6f1b"/>' + cizgi('M528 317v-7', '#6d4a2f', 2.600) + '<path d="M529 312q8 -14 24 -9q-7 13 -24 9z" fill="#4f8a55"/><path d="M548 350q2 -17 18 -17q14 2 16 15q-16 8 -34 2z" fill="#f7ab4b"/><path class="d" d="M553 348q3 -10 13 -10q9 1 11 9q-12 5 -24 1z" fill="#fbc77c"/><path d="M574 353q0 -12 13 -13q11 2 12 11q-12 6 -25 2z" fill="#f7ab4b"/>' + '<g class="d bd-koku">' + cizgi('M540 304q-7 -9 0 -18t0 -18M556 300q-6 -8 0 -16t0 -14', '#ffe0b0', 2.600) + '</g>';
  S.bardak = '<ellipse cx="640" cy="351" rx="33" ry="6.500" fill="#fdf6e6"/><ellipse class="d" cx="640" cy="350" rx="23" ry="3.600" fill="#d9cbb0"/><path d="M622 284C622 304 632 308 631 322C630 334 622 338 628 348H652C658 338 650 334 649 322C648 308 658 304 658 284z" fill="#fbf4e2"/><path d="M623 294C625 306 633 310 632 322C631 334 625 338 630 345H650C655 338 649 334 648 322C647 310 655 306 657 294z" fill="#e2a63c"/><path class="d" d="M650 296q-2 12 -6 16l2 -16z" fill="#f6d180"/><ellipse class="d" cx="640" cy="294" rx="17" ry="3" fill="#f3c463"/><path d="M672 349a11 11 0 0 1 22 0z" fill="#f7dd63"/>' + cizgi('M683 349v-8M683 349l-6 -6M683 349l6 -6', '#fffbe0', 1.600, ' class="d"') + '<g class="d bd-buhar">' + cizgi('M632 276q-8 -10 0 -20t0 -20M648 276q8 -10 0 -20t0 -20', '#fffdf4', 3.400) + '</g>';
  return S;
}
// Renkli çizimi kurşun kalem çizimine çevirir
function kalem(s) {
  return '<g stroke="' + KALEM + '" stroke-width="1.500" stroke-linejoin="round">' + s.replace(/<g class="d[^>]*>.*?<\/g>/g, '').replace(/<[^>]*class="d[ "][^>]*\/>/g, '').replace(/<path ([^>]*?)data-k="(\d+)"\/>/g, function (m, o, k) { return '<path ' + o.replace(/stroke="[^"]*"/, 'stroke="' + (k > 12 ? KALEM : KAGIT) + '"') + '/>'; })
    .replace(/stroke="(?!#7b7061|#f7f0e1)#[^"]*" stroke-width="[^"]*"/g, 'stroke="' + KALEM + '" stroke-width="1.300"').replace(/fill="(?!none)[^"]*"/g, 'fill="' + KAGIT + '"').replace(/ opacity="[^"]*"/g, '') + '</g>';
}
function tanim(P, on) { function hz(i, a, b) { return '<linearGradient id="' + on + i + '"><stop offset="0" stop-color="#ffe9a8" stop-opacity="' + a + '"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="' + b + '"/></linearGradient>'; } function gr(i, c) { return '<linearGradient id="' + on + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient>'; } return '<defs>' + gr('g', P.gok) + gr('d', P.deniz) + (P.gece ? hz('l', 0, .6) + hz('r', .6, 0) : '') + '</defs>'; }
var SIRA = ['gok', 'tepe', 'fener', 'deniz', 'yelkenli', 'marti', 'ahsap', 'dalga', 'can', 'lavanta', 'cakil', 'ortu', 'kedi', 'mandalina', 'bardak'];
/* id: [adım, işaret x, y, uyanınca söylenen] */
var NESNE = {
  gok: [0, 330, 110, 'Gökyüzü renklendi.'], deniz: [0, 322, 262, 'Koya su doldu.'], tepe: [0, 206, 184, 'Tepedeki evler göründü.'], yelkenli: [0, 483, 222, 'Yelkenli sallanmaya başladı.'], fener: [0, 668, 160, 'Deniz feneri yerini aldı.'],
  ahsap: [1, 270, 392, 'Ahşap pervazın damarları belirdi.'], ortu: [1, 400, 382, 'Örgü örtünün ilmekleri belirdi.'], kedi: [1, 400, 300, 'Kedi kuyruğunu oynattı.'], cakil: [1, 291, 328, 'Çakıllar üst üste durdu.'],
  can: [2, 215, 84, 'Rüzgâr çanı kıpırdadı.'], marti: [2, 462, 92, 'Martılar koyun üstünden geçti.'], dalga: [2, 576, 276, 'Dalga kayaya vurdu.'],
  lavanta: [3, 222, 262, 'Lavanta açtı.'], mandalina: [3, 528, 334, 'Mandalinanın kokusu yayıldı.'], bardak: [4, 640, 318, 'Ihlamur bardağından buhar yükseldi.']
};
var ADIM = [
  { ikon: 'eye', ad: 'Gör', dug: 'Gördüm', kac: 'Beş', ozne: 'gördüğün beş şey', liste: 'Gördüklerim', acik: 'Başını yavaşça çevir. Çok bildiğin şeyler de sayılır.' },
  { ikon: 'hand', ad: 'Dokun', dug: 'Dokundum', kac: 'Dört', ozne: 'dokunabildiğin dört şey', liste: 'Dokunduklarım', acik: 'Kendi eşyana, giysine, oturduğun yere. Pürüzlü mü, serin mi, yumuşak mı?' },
  { ikon: 'ear', ad: 'Duy', dug: 'Duydum', kac: 'Üç', ozne: 'duyduğun üç ses', liste: 'Duyduklarım', acik: 'Bu adımda çizim de susuyor. İstersen gözlerini kapat.' },
  { ikon: 'flower-2', ad: 'Kokla', dug: 'Kokladım', kac: 'İki', ozne: 'aldığın iki koku', liste: 'Kokladıklarım', acik: 'Koku bulmak zor olabilir. Belli belirsiz olanlar da sayılır.' },
  { ikon: 'cup-soda', ad: 'Tat', dug: 'Tattım', kac: 'Bir', ozne: 'aldığın bir tat', liste: 'Tattığım', acik: 'Bir yudum su ya da ağzında kalan tat yeter. Yalnızca yenebildiğini bildiğin bir şeyi tat.' }
];
/* Küçük arama fikirleri: [Evde, Okulda, Dışarıda] */
var FIKIR = {
  ev: [
    ['Köşesi yuvarlanmış bir şey ara.', 'Her gün gördüğün ama hiç bakmadığın bir yere bak.', 'Işığın düştüğü bir nokta bul.', 'Aynı renkten iki ayrı şey bul.', 'Evdeki en küçük düğmeyi ara.', 'Birinden kalan bir iz ara: bir bardak, bir terlik, katlanmış bir gazete.', 'Tavana bak. Orada ne var?'],
    ['Kolunun kumaşına dokun. Dikişini bulabiliyor musun?', 'Serin bir yüzey bul: bardak, kapı kolu, masa.', 'Yastığın ya da minderin bir köşesini yokla.', 'Bir kitabın sayfa kenarlarında parmağını gezdir.', 'Ayaklarının yere değdiği yeri fark et.', 'Cebindeki bir şeyi bakmadan tanımaya çalış.'],
    ['Buzdolabının uğultusunu duyabiliyor musun?', 'Başka bir odadan gelen sesi ara.', 'Pencerenin ardında ne var, dinle.', 'En kısa süren sesi yakala.', 'Kendi nefesinin sesi de bir ses.', 'Saatin tıkırtısı ya da bir cihazın vızıltısı var mı?', 'Yakın bir ses ve uzak bir ses bul.'],
    ['Kolunun kumaşını kokla. Belki sabun, belki yemek kokar.', 'Bir kitabın arasını aç, kâğıdını kokla.', 'Mutfaktan gelen bir koku var mı?', 'Elinin içini kokla.', 'Yastığını ya da battaniyeni kokla.', 'Pencereyi arala. İçerinin kokusuyla dışarınınki aynı mı?'],
    ['Bir yudum su iç. Suyun da bir tadı var mı?', 'Son yediğin şeyden bir iz kaldı mı?', 'Bir lokmayı her zamankinden yavaş çiğne.', 'Dilini damağında gezdir, ne fark ediyorsun?', 'Ağzındaki tat tatlıya mı, ekşiye mi, tuzluya mı yakın?']],
  okul: [
    ['Duvardaki bir çiziği ya da izi bul.', 'Sıraların bacaklarına bak. Hepsi aynı mı?', 'Tahtanın kenarında ne var?', 'Pencereden görünen en uzak şeyi bul.', 'Üç ayrı mavi ara.', 'Kalemliğinde uzun zamandır kullanmadığın bir şey bul.', 'Panoda köşesi kıvrılmış bir kâğıt var mı?'],
    ['Kaleminin ucuna değil, gövdesine dokun.', 'Defterinin kapağıyla sayfasını parmağınla karşılaştır.', 'Sıranın altını değil, üstünü yokla: düz mü, çizik mi?', 'Çantanın fermuarında parmağını gezdir.', 'Silginin köşesine dokun.', 'Sırtının sandalyeye değdiği yeri fark et.'],
    ['Koridordan gelen bir ses var mı?', 'Kalem, kâğıt ya da sandalye sesi ara.', 'En uzaktaki sesi bul.', 'Pencerenin dışını dinle.', 'Sürekli duran, fark etmediğin bir uğultu olabilir.', 'Bir sayfanın çevrildiğini duyabiliyor musun?', 'Sınıf sustuğunda geriye hangi ses kalıyor?'],
    ['Silgini kokla.', 'Yeni bir defterle eski bir defterin kokusunu karşılaştır.', 'Kantinden bir koku geliyor mu?', 'Atkının ya da hırkanın yakasını kokla.', 'Kalemtıraştan çıkan talaşı kokla.', 'Çantanı aç. İçi nasıl kokuyor?'],
    ['Matarandan bir yudum su al.', 'Kahvaltından kalan bir tat var mı?', 'Beslenmenden küçük bir lokma olabilir.', 'Hiçbir tat yoksa “tatsız” da bir yanıt.', 'Suyu yutmadan önce bir an ağzında tut.']],
  dis: [
    ['Gökyüzünde bir şekil ara.', 'Yerde, ayağının yakınında küçük bir şey bul.', 'Hareket eden üç şey say.', 'En yüksek noktayı bul.', 'Bir pencerede duran bir şeye bak.', 'Gölgelerden birini seç. Kimin gölgesi?', 'Aynı ağacın iki farklı yeşilini bul.'],
    ['Montunun cebini yokla.', 'Rüzgâr yüzünün neresine değiyor?', 'Oturduğun bankın yüzeyine dokun.', 'Çantanın askısını avucunda hisset.', 'Güneş mi, gölge mi? Teninde fark et.', 'Ayakkabının içinde parmaklarını oynat.'],
    ['Kuş sesi var mı?', 'Yaklaşan ve uzaklaşan bir ses bul.', 'Birinin adımlarını dinle.', 'Rüzgârın değdiği bir şeyin sesini ara.', 'Sesler arasındaki kısa sessizliği yakala.', 'En alçak sesi ve en yüksek sesi bul.', 'Yaprak, bayrak ya da poşet: rüzgârda hışırdayan bir şey var mı?'],
    ['Havanın kendisini kokla: nemli mi, kuru mu?', 'Yakında fırın, ağaç ya da toprak kokusu var mı?', 'Atkını ya da yakanı kokla.', 'Rüzgârla gelip geçen bir koku bekle.', 'Yağmurdan sonra mı, güneşte mi? Havanın kokusu neye benziyor?', 'Ellerini kokla. Az önce neye dokunmuştun?'],
    ['Yanında su varsa bir yudum al.', 'Havanın serinliği ağzında nasıl duruyor?', 'Son yediğin şeyi hatırla. Tadı hâlâ orada mı?', 'Çantanda bir atıştırmalık varsa küçük bir ısırık al.', 'Derin bir nefes al. Havanın bir tadı var mı?']]
};
var YER = { ev: 'Evde', okul: 'Okulda', dis: 'Dışarıda' }, SAYI = ['', 'Bir', 'İki', 'Üç', 'Dört'], NOTA = [262, 294, 330, 392, 440, 523, 587, 659];
var SON = [
  ['Biraz yavaşladım', 'Dikkatini çevrende gezdirdin ve bir şeyler yavaşladı. Aynı molayı sırada, yolda, uyumadan önce de verebilirsin; ekrana gerek yok.', ['Rahatlama', 'Merak']],
  ['Aynı gibiyim', 'Bu da olur. Mola her seferinde bir şey değiştirmek zorunda değil. Fark ettiğin şeyler yine de senin.', ['Merak', 'Rahatlama']],
  ['Hâlâ kıpır kıpırım', 'Kıpırtı bazen hemen geçmez. Biraz yürümek, esnemek ya da baştan bir tur daha denemek isteyebilirsin. Uzun sürerse güvendiğin bir yetişkine anlatabilirsin.', ['Heyecan', 'Kaygı', 'Tedirginlik']],
  ['Adını koyamıyorum', 'Adı olmayan hâller de var. Belki iki şeyi birden hissediyorsun. İstersen bir süre öylece dursun.', ['Merak', 'Kararsızlık']]
];
var KAPAK = (function () { var P = VAKIT[0], S = sekil(P, 'bdk'); function hep(f) { return SIRA.map(function (k) { return f(S[k]); }).join(''); }
  return '<svg viewBox="96 0 748 420" preserveAspectRatio="xMidYMid slice">' + tanim(P, 'bdk') + '<defs><clipPath id="bdk-c"><path d="M0 -10H640Q590 40 612 90T560 180T600 250T540 330T566 430H0z"/></clipPath></defs><rect x="-80" width="1100" height="420" fill="' + KAGIT + '"/>' + hep(kalem) + '<g clip-path="url(#bdk-c)">' + hep(String) + '</g></svg>'; })();

DO.atolye.ekle({
  id: 'bes-duyu', ad: 'Beş Duyu Molası', oda: 'sakin', ikon: 'hand', sure: '3 dk', sira: 2, kapak: KAPAK,
  ozet: 'Çevrende bir şey fark ettikçe kurşun kalem koy renklenir.',
  kur: function (kok, a) {
    var el = a.el, K = a.yukle({}) || {}, vakit = ((K.vakit == null ? -1 : K.vakit) + 1) % VAKIT.length, yer = YER[K.yer] ? K.yer : 'ev', sesli = K.ses !== false;
    var P = VAKIT[vakit], S = sekil(P, 'bd-'), adim = 0, gecmis = [], uyanik = {}, sonDokunus = 0, fikirNo = [], bitti = false;
    function sakla() { a.kaydet({ vakit: vakit, yer: yer, ses: sesli }); } sakla();
    ADIM.forEach(function (x, i) { fikirNo[i] = Math.floor(Math.random() * FIKIR.ev[i].length); });
    kok.innerHTML = '<p class="giris">Bu koy şimdilik kurşun kalem. Çevrende bir şey fark ettikçe düğmeye ya da resimdeki işaretli bir yere dokun; bir parçası renklenir.</p><div class="bd-ust"><div class="bd-sahne"><svg viewBox="-70 0 1040 420" preserveAspectRatio="xMidYMax slice" role="img">' + tanim(P, 'bd-') + '<rect x="-80" y="-5" width="1060" height="430" fill="' + KAGIT + '"/>' +
      SIRA.map(function (k) { return '<g class="bd-n" data-n="' + k + '"><g class="bd-k">' + kalem(S[k]) + '</g><g class="bd-r">' + S[k] + '</g></g>'; }).join('') + '<g class="bd-isaretler"></g></svg></div><p class="bd-durum" role="status"></p></div>';
    var svg = kok.querySelector('svg'), durum = kok.querySelector('.bd-durum'), isaret = kok.querySelector('.bd-isaretler');
    function kalan(i) { return Object.keys(NESNE).filter(function (k) { return NESNE[k][0] === i && !uyanik[k]; }); }
    function toplam(i) { return 5 - i; }
    function sayilan() { return gecmis.filter(function (g) { return g.id; }).length; }

    /* Panel */
    var yol = el('ol', { class: 'bd-yol', 'aria-label': 'Adımlar' }, ADIM.map(function (x, i) { return el('li', {}, [a.ikon(x.ikon), el('span', {}, [el('b', {}, String(toplam(i))), ' ' + x.ad]), el('i', { 'aria-hidden': 'true' }), el('span', { class: 'gizli-metin' })]); }));
    var baslik = el('h3', {}), acik = el('p', {}), fikir = el('p', { class: 'bd-fikir', 'aria-live': 'polite' });
    var fikirD = el('button', { type: 'button', class: 'dugme sade', onclick: function () { fikirNo[adim]++; fikirYaz(); } }, [a.ikon('refresh-cw'), 'Başka fikir']);
    var alan = el('input', { type: 'text', class: 'alan', id: 'bd-ad', maxlength: '40', autocomplete: 'off', enterkeyhint: 'done', onkeydown: function (e) { if (e.key === 'Enter') { e.preventDefault(); say(); } } });
    var ana = el('button', { type: 'button', class: 'dugme bd-ana', onclick: function () { say(); } });
    var geri = el('button', { type: 'button', class: 'dugme sade', onclick: geriAl }, [a.ikon('undo-2'), 'Geri al']);
    var gec = el('button', { type: 'button', class: 'dugme sade', onclick: function () { if (bitti) return; gecmis.push({ gec: adim }); ilerle(ADIM[adim].ad + ' adımını geçtin. Çizgi kalan yerler de resmin parçası.'); } }, [a.ikon('skip-forward'), 'Bu adımı geç']);
    var sozler = el('ul', { class: 'bd-sozler', 'aria-label': 'Yazdıkların' });
    var sesD = el('button', { type: 'button', class: 'dugme sade', onclick: function () { sesli = !sesli; sakla(); sesYaz(); if (sesli) a.nota(392, 1.2, { guc: .06 }); } });
    function sesYaz() { sesD.replaceChildren(sesli ? a.ikon('volume-2') : a.ikon('volume-x'), sesli ? 'Tını açık' : 'Tını kapalı'); sesD.setAttribute('aria-pressed', String(sesli)); }
    var yerler = el('fieldset', { class: 'bd-yer' }, [el('legend', {}, 'Neredesin?')].concat(Object.keys(YER).map(function (k) { return el('label', {}, [el('input', { type: 'radio', name: 'bd-yer', value: k, checked: k === yer, onchange: function () { yer = k; sakla(); fikirYaz(); } }), el('span', {}, YER[k])]); })));
    var panel = el('div', { class: 'bd-panel' }, [el('div', { class: 'bd-sol' }, [baslik, acik, ana, el('div', { class: 'at-dugmeler bd-kucuk' }, [geri, gec])]),
      el('div', { class: 'bd-sag' }, [el('div', { class: 'bd-fikirler' }, [fikir, fikirD]), el('label', { for: 'bd-ad' }, ['Ne fark ettin? ', el('span', { class: 'soluk' }, '(istersen yaz, boş da olur)')]), alan, sozler])]);
    var alt = el('div', { class: 'bd-alt' }, [yerler, sesD]);
    kok.append(yol, panel, alt); a.guvenli(alan); sesYaz();
    function fikirYaz() { var f = FIKIR[yer][adim]; fikir.textContent = f[fikirNo[adim] % f.length]; }

    function ciz() {
      Object.keys(NESNE).forEach(function (k) { svg.querySelector('[data-n=' + k + ']').classList.toggle('uyanik', !!uyanik[k]); });
      isaret.innerHTML = (bitti ? [] : kalan(adim)).map(function (k) { var n = NESNE[k]; return '<g transform="translate(' + n[1] + ' ' + n[2] + ')"><circle r="17"/><circle class="bd-ic" r="6"/></g>'; }).join('');
      Array.from(yol.children).forEach(function (li, i) { var t = toplam(i), v = t - kalan(i).length; li.classList.toggle('simdi', !bitti && i === adim); if (!bitti && i === adim) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); var n = ''; for (var k = 0; k < t; k++) n += '<u' + (k < v ? ' class="dolu"' : '') + '></u>'; li.querySelector('i').innerHTML = n; li.querySelector('.gizli-metin').textContent = ', ' + v + ' tanesi tamam'; });
      var renkli = Object.keys(uyanik).filter(function (k) { return uyanik[k]; }).length;
      svg.setAttribute('aria-label', 'Pencere önünden görünen bir koy çizimi. On beş parçanın ' + (renkli ? renkli + ' tanesi renkli.' : 'hepsi kurşun kalem.'));
      kok.classList.toggle('bd-bitti', bitti); if (bitti) return;
      var x = ADIM[adim]; baslik.textContent = 'Şu an ' + x.ozne; acik.textContent = x.acik; ana.replaceChildren(a.ikon(x.ikon), x.dug); fikirYaz(); geri.disabled = !gecmis.length;
      sozler.replaceChildren.apply(sozler, gecmis.filter(function (g) { return g.soz && NESNE[g.id][0] === adim; }).map(function (g) { return el('li', {}, g.soz); }));
    }
    function say(id) {
      var simdi = Date.now(); if (bitti || simdi - sonDokunus < 320) return; sonDokunus = simdi;
      var k = kalan(adim); id = k.indexOf(id) >= 0 ? id : k[0]; if (!id) return;
      uyanik[id] = true; gecmis.push({ id: id, soz: alan.value.trim() }); alan.value = '';
      if (sesli && adim !== 2) { var n = NOTA[(sayilan() - 1) % NOTA.length]; a.nota(n, 1.8, { guc: .07 }); a.nota(n * 1.5, 1.4, { guc: .025, gecik: .08 }); }
      var m = NESNE[id][3]; if (k.length > 1) { durum.textContent = m + ' ' + SAYI[k.length - 1] + ' tane daha.'; ciz(); } else ilerle(m);
    }
    function ilerle(m) {
      if (adim < 4) { adim++; durum.textContent = m + ' Sırada: ' + ADIM[adim].ad.toLocaleLowerCase('tr') + '.'; alan.value = ''; ciz(); return; }
      bitti = true; durum.textContent = m + ' Mola tamam.'; ciz(); kapanis();
    }
    function geriAl() { var g = gecmis.pop(); if (!g) return; if (g.id) { uyanik[g.id] = false; adim = NESNE[g.id][0]; durum.textContent = 'Son parça yeniden kurşun kalem oldu.'; if (g.soz && !alan.value) alan.value = g.soz; } else { adim = g.gec; durum.textContent = ADIM[adim].ad + ' adımına geri döndün.'; } ciz(); if (geri.disabled) ana.focus({ preventScroll: true }); }
    svg.addEventListener('click', function (e) {
      var g = e.target.closest('.bd-n'), id = g && g.dataset.n;
      if (bitti) { if (id && !uyanik[id]) { uyanik[id] = true; durum.textContent = NESNE[id][3]; ciz(); } return; }
      var r = svg.getScreenCTM(); // En yakın bekleyen parça uyanır
      if (kalan(adim).indexOf(id) < 0 && r) { var x = (e.clientX - r.e) / r.a, y = (e.clientY - r.f) / r.d; id = kalan(adim).sort(function (p, q) { return Math.hypot(NESNE[p][1] - x, NESNE[p][2] - y) - Math.hypot(NESNE[q][1] - x, NESNE[q][2] - y); })[0]; }
      say(id);
    });

    /* Kapanış */
    function kapanis() {
      var yazili = ADIM.map(function (x, i) { var s = gecmis.filter(function (g) { return g.soz && NESNE[g.id][0] === i; }).map(function (g) { return g.soz; }); return s.length ? [x.liste, s.join(', ')] : null; }).filter(Boolean);
      var not = yazili.length ? 'Beş Duyu Molası. ' + yazili.map(function (y) { return y[0] + ': ' + y[1] + '.'; }).join(' ') : '';
      var tam = sayilan() === 15, b = el('h3', { tabindex: '-1' }, 'Bir nefes boyu koya bak'), son = el('div', { class: 'bd-son' }, [b, el('p', {}, tam ? 'On beş küçük şey fark ettin, resim onlarla doldu. Şimdi sende ne var?' : (sayilan() ? 'On beş parçanın ' + sayilan() + ' tanesi senin fark ettiklerinle renklendi. ' : '') + 'Kurşun kalem kalan yerlere dokunup onları da renklendirebilirsin. Şimdi sende ne var?'),
        yazili.length ? el('dl', {}, yazili.map(function (y) { return el('div', {}, [el('dt', {}, y[0]), el('dd', {}, y[1])]); })) : null,
        el('div', { class: 'bd-hal', role: 'group', 'aria-label': 'Şimdi nasılsın?' }, SON.map(function (s) { return el('button', { type: 'button', class: 'dugme ikincil', 'aria-pressed': 'false', onclick: function (e) { Array.from(son.querySelectorAll('.bd-hal button')).forEach(function (d) { d.setAttribute('aria-pressed', String(d === e.currentTarget)); }); a.bitir({ baslik: s[0], metin: s[1], duygular: s[2], not: not }); } }, s[0]); })),
        el('div', { class: 'at-dugmeler' }, [tam ? null : el('button', { type: 'button', class: 'dugme sade', onclick: function (e) { SIRA.forEach(function (k) { uyanik[k] = true; }); durum.textContent = 'Kalan parçalar da renklendi.'; ciz(); b.focus({ preventScroll: true }); e.currentTarget.remove(); } }, [a.ikon('palette'), 'Kalanı da renklendir']),
          el('button', { type: 'button', class: 'dugme sade', onclick: resim }, [a.ikon('download'), 'Resmini indir'])])]);
      kok.querySelector('.giris').remove(); yol.remove(); panel.remove(); alt.remove(); kok.append(son); b.focus({ preventScroll: true }); svg.parentNode.scrollIntoView({ block: 'center', behavior: a.sakin ? 'auto' : 'smooth' });
    }
    function resim() { var d = document.createElement('div'); d.innerHTML = '<svg viewBox="-70 0 1040 420">' + tanim(P, 'bdp') + '<rect x="-80" y="-5" width="1060" height="430" fill="' + KAGIT + '"/>' + SIRA.map(function (k) { return uyanik[k] ? S[k].replace(/#bd-/g, '#bdp') : kalem(S[k]); }).join('') + '</svg>'; a.png(d.firstChild, 'bes-duyu-koyu', 1560); }
    durum.textContent = 'Beş duyu, on beş küçük şey. Acele yok.'; ciz();
  }
});
