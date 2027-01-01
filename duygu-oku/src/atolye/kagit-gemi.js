// KÂĞIT GEMİ: yazılan hiçbir yere kaydedilmez (a.kaydet bilerek kullanılmaz)
var KAPAK = '<svg viewBox="0 0 320 180"><defs><linearGradient id="kg-kg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#35607b"/><stop offset=".7" stop-color="#eeb088"/><stop offset="1" stop-color="#ffdcae"/></linearGradient><linearGradient id="kg-ks" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d99f86"/><stop offset=".45" stop-color="#4f7f90"/><stop offset="1" stop-color="#1f4a60"/></linearGradient></defs><rect width="320" height="180" fill="url(#kg-kg)"/><circle cx="236" cy="78" r="19" fill="#fff0c9"/><path d="M0 84l34-16 30 9 40-22 46 22 34-8 38 11 40-14 58 16v12H0z" fill="#75697f"/><path d="M0 88l52-10 50 8 60-6 66 7 92-9v12H0z" fill="#4f566f"/><rect y="86" width="320" height="94" fill="url(#kg-ks)"/><path d="M214 92h44M222 98h30M210 105h52M226 112h26M218 120h40" stroke="#ffe6b8" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>' +
  '<g transform="translate(66 97)"><path d="M0-15L-7 0H7z" fill="#fbf1da"/><path d="M0-15V0H7z" fill="#dccaa8"/><path d="M-15-4L0 0 15-4 8 5H-8z" fill="#fffaf0"/><path d="M-12 8h24" stroke="#e9f3f2" stroke-width="1.2" opacity=".7"/></g>' +
  '<path d="M84 164q74 14 152 0l-24-13H108z" fill="#16384a" opacity=".45"/><path d="M76 98L160 114 244 98 160 128z" fill="#b99f78"/><path d="M160 34L118 122H202z" fill="#fdf5e2"/><path d="M160 34V122H202z" fill="#dfcda9"/><path d="M76 98L160 121V156H114z" fill="#fffaf0"/><path d="M244 98L160 121V156H206z" fill="#ead9b6"/><path d="M95 118l47 14M103 131l39 10M112 144l30 7" stroke="#a9bfd0" stroke-width="1.4"/><path d="M88 156q18-6 36 0t36 0 36 0 36 0M58 168q16-5 32 0t32 0M196 169q16-5 32 0t32 0" stroke="#cfe5e6" stroke-width="2" fill="none" stroke-linecap="round" opacity=".75"/></svg>';

var KAGIT = { cizgili: ['Çizgili', '#fdf6e5', '#f3e6c8'], kareli: ['Kareli', '#f9faf6', '#e3ebe6'], mavi: ['Mavi', '#e1eef4', '#b4d2e1'], seftali: ['Şeftali', '#fbe8df', '#efc4b0'] };
var SU = { sabah: ['Sabah koyu', 'Hava serin, su neredeyse kıpırtısız.'], aksam: ['Akşamüstü', 'Güneş tepelerin ardına iniyor.'], gece: ['Yıldızlı gece', 'Geminin içinde küçük bir ışık yanar.'] };
var BASLANGIC = ['Aklımdan çıkmayan şey: ', 'Keşke şöyle olsaydı: ', 'Söylemek isteyip söyleyemediğim: ', 'Yarın için aklımı kurcalayan: ', 'Bugün içimde kalan: ', 'Tekrar tekrar düşündüğüm an: ', 'Kimsenin fark etmediği: ', 'Sorsalar şunu anlatırdım: ', 'Beni yoran küçük bir şey: ', 'Cevabını bilmediğim bir soru: '];
// [ne yapılacak, düğme, olunca]
var ADIM = [null,
  ['Üst kenarı alt kenara indir.', 'Ortadan katla', 'Yazın içeride kaldı. Dışarıdan bakan yalnızca boş bir kâğıt görür.'],
  ['Üstteki iki köşeyi ortada buluştur.', 'Köşeleri katla', 'Küçük bir evin çatısına benzedi.'],
  ['Alttaki şeridi yukarı kıvır. Arkadaki de onunla gelir.', 'Şeridi kıvır', 'Kâğıttan bir şapka oldu.'],
  ['Şapkayı altından aç, yan uçlarını ortada birleştir.', 'Aç ve çevir', 'Şapka bir kareye döndü.'],
  ['Alttaki köşeyi tepeye kaldır. Arkadaki de onunla gelir.', 'Tepeye katla', 'Kâğıt küçüldü, biraz da kalınlaştı.'],
  ['Bir kez daha altından aç ve kareye çevir.', 'Aç ve çevir', 'Son bir hareket kaldı.'],
  ['Tepedeki iki ucu yavaşça yanlara çek.', 'Uçları çek', 'Gemin hazır.']];
var YOL = { sabah: ['Su onu yavaşça aldı.', 'Hafif bir esinti var. Gemi acele etmiyor.', 'Martıların altından geçiyor.', 'Artık küçük bir nokta.'], aksam: ['Su onu yavaşça aldı.', 'Güneşin suda bıraktığı yola giriyor.', 'Yelkeni turuncuya boyandı.', 'Artık küçük bir nokta.'], gece: ['Su onu yavaşça aldı.', 'Işığı suda titreyerek ilerliyor.', 'Yıldızlar da suda, gemi aralarından geçiyor.', 'Işığı uzaktaki bir yıldız kadar kaldı.'] };
var HAL = [
  ['Biraz hafifledi', 'Bir düşünceye durup dışarıdan bakmak bazen ona biraz yer açar.', ['Rahatlama', 'Umut'], ['Omuzlarını gevşet, yavaşça bir nefes al ve bu hafifliği fark et.', 'Sevdiğin bir şeye on dakika ayır.']],
  ['Aynı duruyor', 'Bu da olur. Bir düşünce tek kâğıda sığmayabilir, başka bir gün yeniden yazabilirsin.', ['Kaygı', 'Üzüntü'], ['Bir bardak su iç ve bir süre pencereden dışarı bak.', 'Aklındakini tek bir cümleyle güvendiğin birine söylemeyi dene.']],
  ['Daha çok düşündürdü', 'Durup bakınca bazı şeyler daha görünür olur ve bu yorabilir. Şimdi biraz ara verip sevdiğin bir şeyle ilgilenebilirsin.', ['Tedirginlik', 'Üzüntü'], ['Ayağa kalk, gerin ve odada biraz dolaş.', 'Sevdiğin bir şarkıyı aç ya da birkaç dakika resim çiz.']],
  ['Tam bilmiyorum', 'Hemen adını koyman gerekmiyor. Biraz sonra yeniden kendine sorabilirsin.', ['Kararsızlık'], ['Akşam yatmadan önce kendine bir kez daha sor: Şimdi nasıl duruyor?', 'Çevrende gördüğün beş şeyi içinden say, sonra yeniden kendini yokla.']]];

var PI = Math.PI, S2 = 100 * Math.SQRT1_2;
function ara(a, b, k) { return a + (b - a) * k; }
function yum(k) { return k * k * (3 - 2 * k); }
function kis(k) { return Math.max(0, Math.min(1, k)); }
function rast(i) { var x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); }
function n1(x) { return Math.round(x * 10) / 10; }
// Rengi koyult (k<0) ya da aç (k>0)
function ton(h, k) { var hed = k < 0 ? [70, 48, 34] : [255, 255, 255], o = Math.min(1, Math.abs(k)); return 'rgb(' + [1, 3, 5].map(function (i, j) { return Math.round(ara(parseInt(h.substr(i, 2), 16), hed[j], o)); }).join() + ')'; }
function cok(n, renk, ek) { return '<path d="M' + n.map(function (q) { return n1(q[0]) + ' ' + n1(q[1]); }).join('L') + 'z" fill="' + renk + '"' + (ek || '') + '/>'; }
function golge(n) { return [[2, 3, .16], [5, 8, .1]].map(function (g) { return cok(n.map(function (q) { return [q[0] + g[0], q[1] + g[1]]; }), '#2b1a0e', ' stroke="none" opacity="' + g[2] + '"'); }).join(''); }
function ayna(n) { return n.map(function (q) { return [-q[0], q[1]]; }); }

// Şapkanın açılıp kareye dönmesi: dört dik üçgen, kenar uzunlukları bozulmadan döner
function sapka(u, p, serit, K) {
  var yF = 1 - (1 - Math.SQRT1_2) * p, yL = 1 / yF, f = Math.sqrt(Math.max(0, 1 - yF * yF)), l = Math.sqrt(Math.max(0, 2 - yL * yL)), c = Math.cos(p * PI / 2), s = Math.sin(p * PI / 2);
  function d(x, y, z) { return [x * c + z * s, y, -x * s + z * c]; }
  function iz(q) { var k = u * (1 + q[2] * .1); return [q[0] * k, q[1] * u + q[2] * u * .05]; }
  var A = [0, 0, 0], F = d(0, yF, f), B = d(0, yF, -f), L = d(-l, yL, 0), R = d(l, yL, 0);
  var yuz = [[L, F], [R, F], [L, B], [R, B]].sort(function (a, b) { return a[0][2] + a[1][2] - b[0][2] - b[1][2]; }), cik = '';
  yuz.forEach(function (t) {
    var a = t[0], b = t[1], n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], m = Math.hypot(n[0], n[1], n[2]) || 1; if (n[2] < 0) m = -m;
    var g = ((n[0] * -.45 + n[1] * -.4 + n[2] * .8) / m - .8) * .75;
    function q(v) { return iz([v[0] * serit, v[1] * serit, v[2] * serit]); }
    cik += cok([iz(A), iz(a), iz(b)], ton(K, g)) + cok([q(a), iz(a), iz(b), q(b)], ton(K, g + .3));
  });
  return { s: cik, g: golge([iz(A), iz(L), iz(F), iz(R), iz(B)].sort(function (a, b) { return Math.atan2(a[1] - u * .6, a[0]) - Math.atan2(b[1] - u * .6, b[0]); })), tut: iz(L) };
}
// Kâğıdın k. adımda, p ilerlemesindeki hâli
function katla(k, p, tur, tek) {
  var on = KAGIT[tur][1], K = KAGIT[tur][2], c = Math.cos(PI * p), s = Math.sin(PI * p), cik, tut, i;
  if (tek) { cik = [[-100, -130], [100, -130], [100, 130], [-100, 130]]; return { svg: golge(cik) + cok(cik, on, ' stroke="' + ton(K, -.42) + '" stroke-width=".7"'), tut: [] }; }
  if (k === 1) {
    var y = -130 * c, g = 100 + 5 * s;
    cik = golge([[-100, Math.min(0, y)], [100, Math.min(0, y)], [100, 130], [-100, 130]]) + cok([[-100, 0], [100, 0], [100, 130], [-100, 130]], on) + (c < 0 ? cok([[-100, 0], [100, 0], [100, y + 6], [-100, y + 6]], '#2b1a0e', ' stroke="none" opacity="' + n1(.3 * s) + '"') : '') + cok([[-100, 0], [100, 0], [g, y], [-g, y]], c > 0 ? ton(on, -.22 * s) : ton(K, -.2 * s)); tut = [[0, y]];
  } else if (k === 2) {
    var kose = [-50 - 50 * c, 50 - 50 * c], ucg = [[0, 0], [-100, 100], kose];
    cik = golge([[0, 0], [100, 100], [100, 130], [-100, 130], [-100, 100]]) + cok([[0, 0], [100, 100], [100, 130], [-100, 130], [-100, 100]], K) + cok(ucg, ton(K, .28 * (1 - c) / 2 - .2 * s)) + cok(ayna(ucg), ton(K, .18 * (1 - c) / 2 - .26 * s)); tut = [kose, [-kose[0], kose[1]]];
  } else if (k === 3) {
    var a = kis(p / .66), b = kis((p - .66) / .34), h = 100 + 30 * Math.cos(PI * a), bs = Math.sin(PI * a), d = 15 * Math.cos(PI * b), bant = b > 0 ? [[-100, 100], [100, 100], [70, 70], [-70, 70]] : [[-100, 100], [100, 100], [100, h], [-100, h]], uc = [[-100, 100], [-70, 70], [-85 - d, 85 - d]];
    var arka = b > 0 ? cok(uc, ton(K, -.18)) + cok(ayna(uc), ton(K, -.18)) : cok(bant, ton(K, -.15));
    cik = golge(a > .5 ? [[0, 0], [100, 100], [-100, 100]] : [[0, 0], [100, 100], [100, h], [-100, h], [-100, 100]]) + arka + cok([[0, 0], [-100, 100], [0, 100]], ton(K, .28)) + cok([[0, 0], [100, 100], [0, 100]], ton(K, .18)) + cok(bant, ton(K, (a > .5 ? .34 : .05) - .2 * bs)) + (b > 0 ? cok(uc, ton(K, .4 - .2 * Math.sin(PI * b))) + cok(ayna(uc), ton(K, .4 - .2 * Math.sin(PI * b))) : ''); tut = [[0, h]];
  } else if (k === 4 || k === 6) {
    var o = sapka(k === 4 ? 100 : S2, p, k === 4 ? .7 : .07, K); cik = o.g + o.s; tut = [o.tut];
  } else if (k === 5) {
    var S = S2, v = c * (p > .5 ? .93 : 1), kat = [[-S, S], [S, S], [0, S + S * v]], ic = function (q) { return [q[0], S + (q[1] - S) * v]; };
    cik = golge(c > 0 ? [[0, 0], [S, S], [0, S + S * c], [-S, S]] : [[0, 0], [S, S], [-S, S]]) + cok(kat, ton(K, -.2)) + cok([[0, 0], [S, S], [-S, S]], K);
    var ust = [[.7 * S, .7 * S], [S, S], [.4 * S, S]]; cik += cok(ust, ton(K, .3)) + cok(ayna(ust), ton(K, .3)) + cok(kat, ton(K, (c > 0 ? 0 : .3) - .22 * s));
    if (c > .02) { var alt = [[.4 * S, S], [S, S], [0, 2 * S], [0, 1.4 * S]].map(ic); cik += cok(alt, ton(K, .3 - .25 * s)) + cok(ayna(alt), ton(K, .3 - .25 * s)); } tut = [[0, S + S * v]];
  } else {
    var e = p, r = function (x0, y0, x1, y1) { return [ara(x0, x1, e), ara(y0, y1, e)]; }, tL = r(0, 0, -95, 34), or = r(0, 0, 0, 58), aB = r(0, 100, 0, 94), kL = r(-50, 50, -50, 93), sL = r(-50, 50, -45, 66), te = r(0, 0, 0, -14);
    var tR = [-tL[0], tL[1]], kR = [-kL[0], kL[1]], sR = [-sL[0], sL[1]], dip = [0, ara(0, 72, e)];
    cik = (p < 1 ? golge([tL, or, tR, kR, aB, kL]) : '') + cok([tL, [0, ara(0, 44, e)], tR, dip], ton(K, -.32 * e)) + cok([te, sL, dip], ton(K, .42)) + cok([te, sR, dip], ton(K, ara(.42, -.1, e))) + cok([tL, or, aB, kL], ton(K, .3 + .25 * e)) + cok([tR, or, aB, kR], ton(K, ara(.3, .06, e))); tut = [tL, tR];
  }
  return { svg: '<g stroke="' + ton(K, -.42) + '" stroke-width=".7" stroke-linejoin="round">' + cik + '</g>', tut: tut };
}
// Kamera: her adımın sonunda [orta y, yakınlık]
var KAM = [[0, 1], [65, 1.18], [65, 1.18], [50, 1.2], [70, 1.4], [36, 1.6], [50, 1.8], [40, 1.28]];
// Kat izi: başlamadan önce kesik çizgi
var IZ = { 1: 'M-100 0H100', 2: 'M0 0L-100 100M0 0L100 100', 3: 'M-100 100H100', 5: 'M-71 71H71' };

/* ---------- Dünya ---------- */
function tahta() {
  var s = '', R = ['#b98e62', '#b0855a', '#c1976a', '#aa7f55', '#bb9165', '#b48960', '#c0966b', '#ad8257', '#b98e62', '#b38a5e'], i, y;
  for (i = 0; i < 10; i++) { y = -50 + i * 40; s += '<rect x="-500" y="' + y + '" width="1400" height="39" fill="' + R[i] + '"/><path d="M-500 ' + (y + 39.4) + 'H900" stroke="#6d4a2c" stroke-width="1.6"/>';
    s += '<path d="M' + (-420 + i * 23) + ' ' + (y + 11) + 'q120 ' + (i % 2 ? 7 : -6) + ' 260 1t330 3 420-2M' + (-300 - i * 13) + ' ' + (y + 27) + 'q170 ' + (i % 3 ? -6 : 6) + ' 330 0t420 2" fill="none" stroke="#7d5735" stroke-width=".8" opacity=".4"/>';
    var x = [70, 322, -90, 452, 18][i % 5]; s += '<path d="M' + (x + 4) + ' ' + y + 'v39" stroke="#6d4a2c" stroke-width="1.4"/><path d="M' + (x - 2) + ' ' + (y + 9) + 'v0m0 21v0m12-21v0m0 21v0" stroke="#5b3d25" stroke-width="2.6" stroke-linecap="round"/>'; }
  // çay bardağı (üstten), kurşun kalem, silgi, deniz kabuğu, taşlar
  s += '<g transform="translate(6 82)"><circle cx="4" cy="6" r="39" fill="#2b1a0e" opacity=".22"/><circle r="38" fill="#f3efe6"/><circle r="38" fill="none" stroke="#b5483a" stroke-width="2.4"/><circle r="27" fill="none" stroke="#d8d0c1" stroke-width="1.4"/><circle r="17.5" fill="#dfe6e4"/><circle r="14.5" fill="#a5431f"/><path d="M-9-7q6-6 14-3" stroke="#f0b48c" stroke-width="2" fill="none" stroke-linecap="round"/><g transform="rotate(38)"><rect x="-3" y="19" width="3.4" height="25" rx="1.7" fill="#aeb8ba"/><ellipse cx="-1.3" cy="48" rx="4.6" ry="7" fill="#c3cccd"/></g></g>';
  s += '<g transform="translate(366 150) rotate(12)"><path d="M-2-88h12v150l-6 17-6-17z" fill="#2b1a0e" opacity=".22" transform="translate(4 5)"/><path d="M-6-92H6V60H-6z" fill="#2f7a78"/><path d="M-6-92h4V60h-4z" fill="#4c9b97"/><path d="M2-92h4V60H2z" fill="#235f60"/><path d="M-6 60H6L0 78z" fill="#ecd2a5"/><path d="M-2 72h4L0 78z" fill="#2e2e33"/><path d="M-6-92H6v-7H-6z" fill="#c9cfcf"/><path d="M-6-99H6v-7q-6-5-12 0z" fill="#d9867b"/></g><g transform="translate(408 238) rotate(-16)"><rect x="-15" y="-7" width="34" height="19" rx="3" fill="#2b1a0e" opacity=".2"/><rect x="-17" y="-10" width="34" height="19" rx="3" fill="#f6f2ea"/><path d="M-17-10h19v19h-19z" fill="#456d9c"/></g>';
  return s + '<g transform="translate(22 226) rotate(-20)"><path d="M2 22Q-24 8-19-9-10-22 2-22 14-22 23-9 28 8 2 22z" fill="#2b1a0e" opacity=".2" transform="translate(3 4)"/><path d="M0 20Q-24 6-20-9-11-21 0-21 11-21 20-9 24 6 0 20z" fill="#f4d9c4"/><path d="M0 19V-20M-2 18L-12-17M2 18L12-17M-4 16L-19-8M4 16L19-8" stroke="#cf9f86" stroke-width="1.3" fill="none"/><path d="M-6 17h12l-2 6h-8z" fill="#e2b79e"/></g><ellipse cx="-30" cy="262" rx="13" ry="9" fill="#8d9693"/><ellipse cx="-33" cy="259" rx="6" ry="3" fill="#aeb6b2"/><ellipse cx="56" cy="268" rx="9" ry="7" fill="#74807f"/>';
}
var RENK = { sabah: { g: ['#a9d3de', '#d9ebe4', '#fdebcf'], s: ['#cfe6df', '#74b5bb', '#2f7d8a'], t: ['#a3c4c6', '#7da9a9', '#5a8d86'], isik: '#fffbe6', kisi: '#7a5a3c' }, aksam: { g: ['#3a617d', '#e59d7c', '#ffdba6'], s: ['#e8b08d', '#5e8493', '#1f4c62'], t: ['#94788a', '#68607c', '#454f69'], isik: '#ffeab8', kisi: '#5f4634' }, gece: { g: ['#0b1a34', '#1c3858', '#3f6482'], s: ['#4a6f8c', '#1f4262', '#0c2038'], t: ['#2a4768', '#1d3654', '#142944'], isik: '#e9eed6', kisi: '#33303a' } };
var UFUK = 132;
function dunya(ad) {
  var r = RENK[ad], s, i, gx = { sabah: 132, aksam: 256, gece: 262 }[ad], gy = { sabah: 78, aksam: 116, gece: 54 }[ad];
  s = '<defs>' + [['kg-g', r.g], ['kg-s', r.s]].map(function (q) { return '<linearGradient id="' + q[0] + '" x1="0" y1="0" x2="0" y2="1">' + q[1].map(function (c, j) { return '<stop offset="' + j / 2 + '" stop-color="' + c + '"/>'; }).join('') + '</linearGradient>'; }).join('') + '<radialGradient id="kg-f"><stop offset=".1" stop-color="#ffdf9a" stop-opacity=".6"/><stop offset="1" stop-color="#ffdf9a" stop-opacity="0"/></radialGradient><linearGradient id="kg-h"><stop offset="0" stop-color="#ffe9a8" stop-opacity="0"/><stop offset="1" stop-color="#ffe9a8" stop-opacity=".4"/></linearGradient></defs><rect x="-500" y="-60" width="1400" height="' + (UFUK + 62) + '" fill="url(#kg-g)"/>';
  if (ad === 'gece') { s += '<g fill="#f6f2dc">'; for (i = 1; i < 130; i++) s += '<circle cx="' + n1(rast(i) * 1100 - 340) + '" cy="' + n1(rast(i + 200) * 120 - 14) + '" r="' + (i % 7 ? .7 : 1.4) + '" opacity="' + (.5 + i % 5 / 10) + '"/>'; s += '</g><circle cx="262" cy="54" r="17" fill="#f7f1d5"/><g fill="#ddd5b4"><circle cx="256" cy="49" r="4"/><circle cx="268" cy="59" r="3"/><circle cx="266" cy="46" r="1.8"/></g>'; }
  else s += '<circle cx="' + gx + '" cy="' + gy + '" r="' + (ad === 'aksam' ? 20 : 15) + '" fill="' + r.isik + '"/><g fill="#fff" opacity="' + (ad === 'aksam' ? .28 : .7) + '"><path d="M206 52q4-9 15-8 7-10 20-4 12-3 15 7 12 0 12 5z"/><path d="M-30 78q5-9 17-7 9-10 22-3 15-3 17 10z"/><path d="M90 26q3-6 11-5 7-8 17-2 11-1 12 7z"/></g>';
  s += '<path d="M-500 ' + UFUK + 'v-24l80-14 90 18 96-26 104 28 70-16 66 18 60-30 78 28 74-14 88 20 92-26 110 22 92-12v30z" fill="' + r.t[0] + '"/><path d="M-500 ' + UFUK + 'v-10l120-12 130 12 110-15 90 14 86-5 40 10 70-2 60 3 66-14 90 11 120-12 118 14v8z" fill="' + r.t[1] + '"/>';
  // uzaktaki burun ve fener
  s += '<path d="M282 ' + (UFUK + 1) + 'q12-9 30-9 24-9 60-6 60-10 120-2l110-8v26z" fill="' + r.t[2] + '"/><path d="M318 125l2-22h7l2 22z" fill="#f4ecdc"/><path d="M319.2 112h8.6l.6 6h-9.8z" fill="#b5483a"/><path d="M319 103h9l-1.5-5h-6z" fill="' + (ad === 'sabah' ? '#d9e4e0' : '#ffdf8f') + '"/><path d="M319.5 98h8l-4-5z" fill="#7c3329"/>' + (ad === 'gece' ? '<path d="M320 100L130 80v28z" fill="url(#kg-h)"/>' : '');
  s += '<rect x="-500" y="' + UFUK + '" width="1400" height="260" fill="url(#kg-s)"/><g stroke="' + r.isik + '" stroke-linecap="round" opacity="' + (ad === 'gece' ? .5 : .65) + '">';
  for (i = 0; i < 13; i++) { var y = UFUK + 3 + i * i * .85 + i * 2, w = (ad === 'gece' ? 5 : 8) + i * 2.4 * (i % 3 ? 1 : .55), dx = [0, 4, -5, 3][i % 4]; s += '<path d="M' + n1(gx + dx - w) + ' ' + n1(y) + 'H' + n1(gx + dx + w) + '" stroke-width="' + n1(1 + i * .14) + '"/>'; } s += '</g>';
  for (var kat = 0; kat < 3; kat++) { s += '<g class="kg-dalga kg-d' + kat + '" stroke="#fff" fill="none" stroke-linecap="round" opacity="' + [.22, .26, .3][kat] + '" stroke-width="' + [.9, 1.3, 1.9][kat] + '">'; for (i = 0; i < 30; i++) { var b = [7, 13, 22][kat], xx = (i * 97.3 + kat * 41) % 1040 - 320, yy = [138, 160, 204][kat] + (i * 37.7) % [22, 42, 74][kat]; s += '<path d="M' + n1(xx) + ' ' + n1(yy) + 'q' + b / 2 + ' ' + -b / 5 + ' ' + b + ' 0t' + b + ' 0"/>'; } s += '</g>'; }
  if (ad === 'sabah') s += '<g fill="none" stroke="#47666b" stroke-width="1.5" stroke-linecap="round"><path d="M226 88q5-5 8 0 3-5 8 0M250 78q4-4 6 0 3-4 6 0M206 74q3-3 5 0 2-3 5 0"/></g>';
  return s;
}
function iskele(ad) {
  var k = RENK[ad].kisi, s = '', i; for (i = -6; i < 16; i++) s += '<path d="M' + (200 + (i * 46 - 200)) + ' 262h45l' + n1((i * 46 - 178) * .16) + ' 80h-52z" fill="' + ton(k, i % 2 ? .1 : .18) + '"/>';
  s = '<path d="M-500 268h1400v90H-500z" fill="' + ton(k, -.6) + '"/><g>' + s + '</g><path d="M-500 258h1400v7H-500z" fill="' + ton(k, .3) + '"/><path d="M-500 265h1400v2.5H-500z" fill="' + ton(k, -.45) + '"/>';
  [[84, 1], [-64, .9], [330, .82], [470, 1.05]].forEach(function (q, j) { s += '<g transform="translate(' + q[0] + ' 263) scale(' + q[1] + ')" fill="none" stroke="' + (ad === 'gece' ? '#0a1a24' : ad === 'aksam' ? '#2c3c36' : '#4b7a4d') + '" stroke-width="2.4" stroke-linecap="round"><path d="M0 0Q-2-40-10-74M4 0Q6-50 4-92M9 0Q14-34 26-60M-5 0Q-14-24-24-36M13 0Q24-20 32-26"/><path d="M4-88v-16M-9-70l-3-13" stroke="' + (ad === 'gece' ? '#1c2024' : '#7a4c2c') + '" stroke-width="5.5"/></g>'; }); return s;
}

DO.atolye.ekle({
  id: 'kagit-gemi', ad: 'Kâğıt Gemi', oda: 'sakin', ikon: 'sailboat', sure: '3 dk', sira: 3, kapak: KAPAK,
  ozet: 'Aklını kurcalayanı yaz, kâğıdı gemiye katla, suya bırak.',
  kur: function (kok, a) {
    var el = a.el, tur = 'cizgili', su = 'aksam', yazi = '', asama = 'yaz', adim = 1, p = 0, mesgul = false, zor = false, uyarildi = false, dar = null, olcek = 1, dur = null, suSes = null, sonB = -1, yolda = 0, sira = false, basT = 0;
    kok.innerHTML = '<p class="giris">Aklını kurcalayan bir şeyi kâğıda yaz. Sonra kâğıdı katlayıp suya bırakacaksın. Yazmak istemezsen kâğıt boş da kalabilir.</p>' +
      '<div class="kg-alan"><div class="kg-sahne"><svg><g class="kg-dunya"></g><g class="kg-halka" fill="none" stroke="#fff"></g><g class="kg-gemi"></g><g class="kg-iskele"></g><g class="kg-masa"></g><g class="kg-kat"></g><g class="kg-tut"></g></svg></div>' +
      '<span class="kg-kagit"><textarea maxlength="600" spellcheck="false" autocomplete="off" aria-label="Aklını kurcalayan şey" placeholder="Aklını ne kurcalıyor? Tek bir sözcük de olur."></textarea></span><span class="kg-ayna" aria-hidden="true" hidden><span class="kg-yari"><span class="kg-ic"></span></span><span class="kg-yari kg-altta"><span class="kg-ic"></span></span></span></div>' +
      '<p class="kg-soz" role="status" hidden></p>';
    function q(s) { return kok.querySelector(s); }
    var svg = q('svg'), alan = q('.kg-alan'), sahne = q('.kg-sahne'), gDunya = q('.kg-dunya'), gGemi = q('.kg-gemi'), gIsk = q('.kg-iskele'), gMasa = q('.kg-masa'), gKat = q('.kg-kat'), gTut = q('.kg-tut'), gHalka = q('.kg-halka'), kagit = q('.kg-kagit'), ta = q('textarea'), aynaD = q('.kg-ayna'), yari = kok.querySelectorAll('.kg-yari'), ic = kok.querySelectorAll('.kg-ic'), soz = q('.kg-soz'), giris = q('.giris');
    svg.setAttribute('role', 'img'); gMasa.innerHTML = tahta(); a.guvenli(ta);

    var ana = el('button', { type: 'button', class: 'dugme', onclick: function () { if (!mesgul) anaBas(); else if (asama === 'katla' && dur && performance.now() - basT > 350) sira = true; /* katlanırken basılırsa sıradaki adım bekletilir */ } }), dolu = false;
    var iki = el('button', { type: 'button', class: 'dugme sade', onclick: function () { if (!mesgul || asama === 'yuz') ikiBas(); } });
    function secim(ad, leg, V, sec, f) { return el('fieldset', { class: 'kg-sec' }, [el('legend', {}, leg), el('div', {}, Object.keys(V).map(function (k) { return el('label', { class: ad + '-' + k }, [el('input', { type: 'radio', name: ad, value: k, checked: k === sec, onchange: function () { f(k); } }), el('span', { class: 'kg-ornek', 'aria-hidden': 'true' }), el('span', {}, V[k][0])]); }))]); }
    var kagitSec = secim('kg-k', 'Kâğıdını seç', KAGIT, tur, function (k) { tur = k; alan.dataset.kagit = k; ciz(); });
    var suSec = secim('kg-w', 'Hangi suya bırakalım?', SU, su, function (k) { su = k; dunyaCiz(); yaz(SU[k][1], 'Hazır olunca suya bırak.'); });
    var gizli = el('p', { class: 'kg-gizli' }, [a.ikon('lock'), el('span', {}, 'Yazdığın hiçbir yere kaydedilmez ve gönderilmez. Kâğıt suya bırakılınca yazı silinir.')]);
    var satir = el('div', { class: 'at-dugmeler kg-satir' }, [ana, iki]); suSec.hidden = true; alan.dataset.kagit = tur;
    kok.append(satir, gizli, kagitSec, suSec);

    /* --- çizim --- */
    function etiket(m) { svg.setAttribute('aria-label', m); }
    function yaz(ilk, asil) { soz.hidden = false; soz.replaceChildren(ilk ? el('span', {}, ilk + ' ') : '', asil ? el('strong', {}, asil) : ''); }
    function kam() { var a0 = KAM[adim - 1], b0 = KAM[adim], k = adim === 1 ? yum(kis(p * 2 - 1)) : yum(p); return [ara(a0[0], b0[0], k), ara(a0[1], b0[1], k)]; }
    function ciz() {
      var o = katla(adim, p, tur, asama === 'yaz'), c = kam(), don = 'translate(200 ' + n1(150 - c[0] * c[1]) + ') scale(' + c[1].toFixed(3) + ')';
      gKat.setAttribute('transform', don); gTut.setAttribute('transform', don);
      var iz = asama === 'katla' && !p && !mesgul; gKat.innerHTML = o.svg + (iz && IZ[adim] ? '<path d="' + IZ[adim] + '" fill="none" stroke="#3d5a74" stroke-width="1.3" stroke-dasharray="5 4"/>' : '');
      var son = iz ? katla(adim, 1, tur).tut : null;
      gTut.innerHTML = asama === 'katla' && p < 1 ? o.tut.map(function (t, i) { var ok = ''; if (son) { var x1 = son[i][0], y1 = son[i][1]; if (adim === 7) { x1 *= .75; y1 -= 4; } var dx = x1 - t[0], dy = y1 - t[1], m = Math.hypot(dx, dy), e = m > 60 ? .16 : .3, kx = t[0] + dx / 2 - dy * e * (dx > 0 ? -1 : 1), ky = t[1] + dy / 2 + (Math.abs(dx) < 2 ? 0 : dx * e * (dx > 0 ? -1 : 1)); if (Math.abs(dx) < 2) kx = t[0] + 34; var ac = Math.atan2(y1 - ky, x1 - kx) * 180 / PI; ok = '<path class="kg-ok" d="M' + n1(t[0]) + ' ' + n1(t[1]) + 'Q' + n1(kx) + ' ' + n1(ky) + ' ' + n1(x1) + ' ' + n1(y1) + '"/><path class="kg-uc" d="M2 0L-9-5.5V5.5z" transform="translate(' + n1(x1) + ' ' + n1(y1) + ') rotate(' + n1(ac) + ')"/>'; } return ok + '<g class="kg-tutamak" transform="translate(' + n1(t[0]) + ' ' + n1(t[1]) + ') scale(' + (1 / c[1]).toFixed(3) + ')"><circle r="26" fill="transparent"/><circle r="10" fill="#1f6b52" stroke="#fff" stroke-width="2.5"/><circle r="3" fill="#fff"/></g>'; }).join('') : '';
      var ay = adim === 1 && asama === 'katla' && p < 1; aynaD.hidden = !ay;
      if (ay) { var cs = Math.cos(PI * p); aynaD.style.transform = 'translateY(' + -c[0] * c[1] * olcek + 'px) scale(' + c[1] + ')'; yari[0].style.transform = 'scaleY(' + Math.max(0, cs) + ')'; yari[0].style.visibility = cs > 0 ? '' : 'hidden'; yari[1].style.clipPath = 'inset(' + Math.max(0, -cs) * 100 + '% 0 0 0)'; }
      kagit.hidden = asama !== 'yaz';
    }
    function olc() {
      var w = sahne.clientWidth, d = w < 560, h; if (!w) return; if (d !== dar) { dar = d; svg.setAttribute('viewBox', d ? '65 -8 270 316' : '0 -6 400 312'); }
      h = sahne.clientHeight; olcek = d ? Math.min(w / 270, h / 316) : Math.min(w / 400, h / 312);
      [kagit, aynaD].forEach(function (k) { k.style.width = 200 * olcek + 'px'; k.style.height = 260 * olcek + 'px'; k.style.left = w / 2 - 100 * olcek + 'px'; k.style.top = h / 2 - 130 * olcek + 'px'; });
    }
    function dunyaCiz() { gDunya.innerHTML = dunya(su); gIsk.innerHTML = iskele(su); }
    function gemiCiz(x, y, s, don, yuzuyor) {
      var g = katla(7, 1, tur).svg, ek = '';
      if (yuzuyor) ek = '<g transform="translate(0 86) scale(1 -.5) translate(0 -90)" opacity=".22">' + g + '</g>';
      if (su === 'gece') ek += '<circle cy="50" r="125" fill="url(#kg-f)"/>';
      gGemi.innerHTML = '<g transform="translate(' + n1(x) + ' ' + n1(y) + ') rotate(' + n1(don) + ') scale(' + s.toFixed(3) + ') translate(0 -88)">' + ek + g + (yuzuyor ? '<path d="M-74 88q12-6 24 0t24 0 24 0 24 0 24 0 24 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>' : '') + '</g>';
    }
    function halka(x, y, b) { if (a.sakin) return; var h = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse'); h.setAttribute('cx', x); h.setAttribute('cy', y); gHalka.append(h); a.kare(function (t) { var k = t / 2.6; if (k >= 1) { h.remove(); return false; } h.setAttribute('rx', 3 + k * 46 * b); h.setAttribute('ry', (3 + k * 46 * b) * .26); h.setAttribute('opacity', (1 - k) * .7); h.setAttribute('stroke-width', 1.6 * b + .4); }); }

    /* --- ses --- */
    function gurultu(c, sn) { var b = c.createBuffer(1, c.sampleRate * sn, c.sampleRate), d = b.getChannelData(0), i; for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; var s = c.createBufferSource(); s.buffer = b; return s; }
    function hisirti() { var c = a.sesAc(); if (!c) return; [0, .16, .4].forEach(function (g, i) { var t = c.currentTime + g + Math.random() * .05, n = gurultu(c, .3), f = c.createBiquadFilter(), v = c.createGain(); f.type = 'bandpass'; f.frequency.value = 2200 + i * 900; f.Q.value = .8; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime([.05, .03, .06][i], t + .05); v.gain.exponentialRampToValueAtTime(.0006, t + .26); n.connect(f); f.connect(v); v.connect(c.cikis); n.start(t); }); }
    function suBasla() { var c = a.sesAc(); if (!c || suSes) return; var n = gurultu(c, 4), f = c.createBiquadFilter(), v = c.createGain(), o = c.createOscillator(), og = c.createGain(); n.loop = true; f.type = 'lowpass'; f.frequency.value = 480; v.gain.setValueAtTime(0, c.currentTime); v.gain.linearRampToValueAtTime(.07, c.currentTime + 2); o.frequency.value = .17; og.gain.value = .03; o.connect(og); og.connect(v.gain); n.connect(f); f.connect(v); v.connect(c.cikis); n.start(); o.start(); suSes = { kes: function (sn) { var t = c.currentTime; og.disconnect(); v.gain.cancelScheduledValues(t); v.gain.setTargetAtTime(0, t, sn / 3); n.stop(t + sn); o.stop(t + sn); suSes = null; } }; }

    /* --- katlama --- */
    function oynat(hedef, sn, bitti) {
      var p0 = p; mesgul = true; if (dur) dur();
      if (a.sakin) { p = hedef; mesgul = false; bitti(); return; }
      dur = a.kare(function (t) { var k = Math.min(1, t / sn); p = ara(p0, hedef, yum(k)); if (k >= 1) { p = hedef; mesgul = false; dur = null; bitti(); return false; } ciz(); });
    }
    function katTamam() { hisirti(); sira = false; basT = performance.now(); oynat(1, Math.max(.35, 1.25 * (1 - p)), function () { var ol = adim === 1 && !dolu ? 'Boş kâğıt ikiye katlandı. Aklından geçen sende kaldı.' : ADIM[adim][2]; if (adim === 7) { ciz(); kiyi(); return; } adim++; p = 0; adimYaz(ol); if (sira) katTamam(); }); }
    function adimYaz(ilk) {
      ciz(); yaz(ilk, ADIM[adim][0]); ana.textContent = ADIM[adim][1]; iki.textContent = 'Bir adım geri'; iki.hidden = false;
      etiket('Katlanan kâğıt. Adım ' + adim + ' / 7'); sayac.textContent = 'Adım ' + adim + ' / 7'; sayac.hidden = false;
    }
    var sayac = el('p', { class: 'kg-sayac', hidden: true }); soz.before(sayac);

    a.dinle(svg, 'pointerdown', function (e) {
      if (asama === 'yuz' || asama === 'kiyi') { var m0 = svg.getScreenCTM(); if (m0) { var X = (e.clientX - m0.e) / m0.a, Y = (e.clientY - m0.f) / m0.d; if (Y > UFUK + 4 && Y < 256) { halka(X, Y, kis((Y - UFUK) / 90) + .15); if (asama === 'yuz') a.nota([523, 587, 659, 784][Math.floor(Math.random() * 4)], 1.2, { guc: .03 }); } } return; }
      var t = e.target.closest && e.target.closest('.kg-tutamak'); if (!t || mesgul || asama !== 'katla') return; e.preventDefault();
      var sag = [].indexOf.call(gTut.querySelectorAll('.kg-tutamak'), t), b = katla(adim, 0, tur).tut[sag], s = katla(adim, 1, tur).tut[sag], vx = s[0] - b[0], vy = s[1] - b[1], L = vx * vx + vy * vy, olc0 = svg.getScreenCTM().a * KAM[adim - 1][1], x0 = e.clientX, y0 = e.clientY, oynadi = false;
      function sur(ev) { if (ev.pointerId !== e.pointerId) return; var dx = (ev.clientX - x0) / olc0, dy = (ev.clientY - y0) / olc0; if (!oynadi && Math.hypot(dx, dy) < 4) return; oynadi = true; var d = kis((dx * vx + dy * vy) / L); p = Math.min(.995, /[1235]/.test(adim) ? Math.acos(1 - 2 * d) / PI : d); ciz(); }
      function birak(ev) { if (ev.pointerId !== e.pointerId) return; removeEventListener('pointermove', sur); removeEventListener('pointerup', birak); removeEventListener('pointercancel', birak); mesgul = false; if (asama !== 'katla' || !kok.isConnected) return; if (!oynadi || (p > .4 && ev.type === 'pointerup')) katTamam(); else oynat(0, .4, ciz); }
      mesgul = true; a.dinle(window, 'pointermove', sur); a.dinle(window, 'pointerup', birak); a.dinle(window, 'pointercancel', birak);
    });

    /* --- aşamalar --- */
    function yazAsama() {
      asama = 'yaz'; adim = 1; p = 0; ana.textContent = 'Katlamaya başla'; iki.textContent = 'Başlangıç öner'; sayac.hidden = true; soz.hidden = true; giris.hidden = gizli.hidden = kagitSec.hidden = false; etiket('Ahşap bir iskelede duran kâğıt, yanında kalem ve bir bardak çay'); ciz();
    }
    function kiyi() {
      asama = 'kiyi'; mesgul = true; gTut.innerHTML = ''; sayac.hidden = true; iki.hidden = true; satir.before(suSec); suSec.hidden = false; kagitSec.hidden = gizli.hidden = true; ana.textContent = 'Suya bırak'; dunyaCiz(); etiket('İskelenin ucunda duran kâğıt gemi, önünde sakin su ve uzakta tepeler'); yaz('Gemin hazır. Başını kaldırdın, önünde su var.', 'Nereye bırakacağını seç.');
      function son() { gKat.innerHTML = ''; gMasa.setAttribute('visibility', 'hidden'); gemiCiz(200, 263, .6, 0, false); gGemi.parentNode.insertBefore(gIsk, gGemi); mesgul = false; }
      if (a.sakin) { son(); return; }
      var c = KAM[7]; a.kare(function (t) { var k = yum(Math.min(1, t / 1.7)), z = ara(c[1], .6, k); gMasa.setAttribute('transform', 'translate(0 ' + n1(k * 370) + ')'); gKat.setAttribute('transform', 'translate(200 ' + n1(ara(150 - c[0] * c[1], 263 - 88 * .6, k)) + ') scale(' + z.toFixed(3) + ')'); if (t >= 1.7) { son(); return false; } });
    }
    function yuz() {
      asama = 'yuz'; mesgul = true; yolda++; var bu = yolda, i = -1, S = YOL[su]; suSec.hidden = true; ana.hidden = true; iki.hidden = false; iki.textContent = a.sakin ? 'Devam et' : 'Beklemeden devam et'; iki.focus({ preventScroll: true }); suBasla(); yaz(S[0], a.sakin ? '' : 'Suya dokunursan halkalar yayılır.'); etiket('Kâğıt gemi suda, yavaşça uzaklaşıyor');
      if (a.sakin) { // hareket azaltılmışsa gemi kaymaz; yol dört durakta, yazısıyla birlikte ilerler
        gIsk.parentNode.insertBefore(gGemi, gIsk); var durak = function (j) { if (bu !== yolda) return; var kk = [.1, .34, .62, .9][j], ss = .6 / (1 + 12 * Math.pow(kk, 1.7)); gemiCiz(200 + 34 * kk, UFUK + 106 * ss / .6, ss, 0, true); yaz(S[j], j === 3 ? 'Hazır olunca devam et.' : ''); if (j < 3) a.sonra(function () { durak(j + 1); }, 4000); }; durak(0); return; }
      a.nota(294, 2.4, { guc: .05 }); a.nota(440, 2.6, { guc: .035, gecik: .5 }); var indi = false;
      a.kare(function (t) {
        if (bu !== yolda) return false;
        if (t < 1.1) { var h = yum(t / 1.1); gemiCiz(200, ara(263, 238, h) - Math.sin(PI * h) * 26, .6, Math.sin(PI * h) * -5, false); if (t > .5 && !indi) gIsk.parentNode.insertBefore(gGemi, gIsk); return; }
        if (!indi) { indi = true; halka(200, 238, 1.4); halka(200, 238, .8); }
        var k = Math.min(1, (t - 1.1) / 21), s = .6 / (1 + 12 * Math.pow(k, 1.7)), y = UFUK + 106 * s / .6; gemiCiz(200 + Math.sin(k * 6) * 24 * (1 - k) + 34 * k, y + Math.sin(t * 1.9) * 2.4 * s, s, Math.sin(t * 1.3) * 3.2, true); gGemi.setAttribute('opacity', k > .93 ? (1 - k) / .07 : 1);
        var j = k < .2 ? 0 : k < .48 ? 1 : k < .76 ? 2 : 3; if (j !== i) { i = j; if (j) yaz(S[j]); if (k < .7) halka(200 + Math.sin(k * 6) * 24, y, s * 1.5); }
        if (k >= 1) { gitti(); return false; }
      });
    }
    function gitti() {
      yolda++; asama = 'son'; mesgul = false; yazi = ''; ta.value = ''; ic[0].textContent = ic[1].textContent = ''; gGemi.innerHTML = ''; satir.hidden = true; if (suSes) suSes.kes(4); a.nota(392, 2.8, { guc: .04 }); etiket('Ufka kadar uzanan sakin su'); giris.hidden = true;
      yaz('Gemi ufka karıştı. ' + (dolu ? 'Kâğıttaki yazı da silindi, hiçbir yerde kaydı yok.' : 'Kâğıdı boş bırakmak da senin seçimindi.'));
      var sor = el('fieldset', { class: 'kg-hal' }, [el('legend', { tabindex: '-1' }, 'Aklındaki şey şimdi nasıl duruyor?'), el('div', { class: 'at-dugmeler' }, HAL.map(function (h) { return el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { sor.remove(); kapan(h); } }, h[0]); }))]); kok.append(sor); sor.firstChild.focus({ preventScroll: true }); sor.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' });
    }
    function kapan(h) {
      kok.querySelectorAll('.yansit-destek').forEach(function (k) { k.hidden = true; });
      var b = a.bitir({ baslik: 'Gemi yola çıktı', metin: h[1] + ' Kâğıdın gitmesi, sorunun çözüldüğü anlamına gelmez. İstersen aklındakini güvendiğin bir yetişkine de anlatabilirsin.', duygular: h[2] }), ilk = b.querySelector('p');
      if (ilk) ilk.after(el('p', { class: 'kg-adim' }, [el('strong', {}, 'Şimdi küçük bir adım: '), h[3][Math.floor(Math.random() * h[3].length)]]));
      if (DO.destek) { var d = el('div'); b.append(d); DO.destek(d, true); if (zor) { var ac = d.querySelector('.yansit-destek-ac'); if (ac) ac.click(); } }
    }
    function anaBas() {
      if (asama === 'yaz') {
        yazi = ta.value; var z = !!(DO.tara && DO.tara(yazi)); zor = zor || z;
        if (z && !uyarildi) { uyarildi = true; yaz('Yazdığın şey ağır olabilir. Kâğıdın altındaki bilgiye bir göz at.', 'Katlamaya yine de devam edebilirsin.'); a.sonra(function () { var k = q('.yansit-destek'); if (k) k.scrollIntoView(); }, 60); return; }
        dolu = !!yazi.trim(); var kutu = q('.yansit-destek:not([hidden])'); if (kutu) kok.append(kutu); ta.scrollTop = 0; ic[0].textContent = ic[1].textContent = yazi; asama = 'katla'; giris.hidden = gizli.hidden = kagitSec.hidden = true; adimYaz('Yeşil noktayı tutup sürükle ya da düğmeye bas.'); if (kok.parentNode) kok.parentNode.scrollTop = 0;
      } else if (asama === 'katla') katTamam(); else if (asama === 'kiyi') yuz();
    }
    function ikiBas() {
      if (asama === 'yaz') { var n; do { n = Math.floor(Math.random() * BASLANGIC.length); } while (n === sonB); sonB = n; var v = ta.value, bas = BASLANGIC.find(function (x) { return v === x; }); ta.value = ((bas ? '' : v && !/\s$/.test(v) ? v + '\n' : v) + BASLANGIC[n]).slice(0, 600); ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); }
      else if (asama === 'katla') { sira = false; hisirti(); if (adim === 1) { yazAsama(); ta.focus({ preventScroll: true }); return; } adim--; p = 1; oynat(0, .8, function () { adimYaz('Kâğıt bir önceki hâline döndü.'); }); }
      else if (asama === 'yuz') gitti();
    }
    a.dinle(ta, 'input', function () { if (ta.value.length >= 600) a.bildir('Kâğıt doldu. Bu kadarı gemiye yeter.'); });
    olc(); yazAsama(); a.dinle(window, 'resize', function () { olc(); if (asama === 'yaz' || asama === 'katla') ciz(); });
    return function () { yazi = ''; ta.value = ''; if (suSes) suSes.kes(.2); };
  }
});
