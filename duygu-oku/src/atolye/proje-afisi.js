// PROJE AFİŞİ — okul panosu için A3/A4 dikey afiş. Metinlerin tamamı belgeden alınmıştır (ozet.html, evren.html, prototip.html, atolye.html, veri.js, dunya.js).
// Afiş iki katmandır: çizim (svg dizgisi) ve yazı listesi. Ekranda ikisi tek svg olur; png'de yazılar tuvale ayrıca yazılır ki yazı tipi kaybolmasın.
var EN = 840, BOY = 1188, MUR = '#1f3238';
var PROJE = 'DUYGU-OKU, ortaokul öğrencilerinde görülen okuma direncini ve okuma kaygısını azaltmayı amaçlayan bir dijital bibliyoterapi projesidir.';
var SOZLER = ['Her duygunun bir adası, her adanın bir öyküsü var.', 'Bugün içinde neler var?', 'Bir duygu seç, kısa bir öykü oku ve sende bıraktığı düşünceleri keşfet.'];
var ADIMLAR = [['Duygu seçimi', 'Öğrenci o anki duygusunu kendisi seçer.'], ['Uygun metin', 'Seçilen duyguya yakın bir öykü önerilir.'], ['Duygu sözcükleri', 'Metindeki sözcüklere dokunup anlamını keşfeder.'], ['Günlük', 'Metnin uyandırdıklarını yazıya döker.'], ['İçgörü', 'Kendine ne aldığını ve sonraki adımını düşünür.']];
var DIPNOT = 'Çizimler yapay zekâ (Claude) desteğiyle hazırlandı.';
var KUMELER = ['gerilim', 'ofke', 'bag', 'kesif', 'kendilik', 'umut'];

/* ---------- Küçük araçlar ---------- */
function tohum(s) { s = s * 7919 + 13; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function yuv(x) { return Math.round(x * 10) / 10; }
function kar(a, b, t) { // iki rengi karıştırır
  t = Math.max(0, Math.min(1, t)); var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), s = '#';
  [16, 8, 0].forEach(function (k) { var p = x >> k & 255, q = y >> k & 255; s += ('0' + Math.round(p + (q - p) * t).toString(16)).slice(-2); }); return s;
}
function cokgen(n) { return 'M' + n.map(function (p) { return yuv(p[0]) + ' ' + yuv(p[1]); }).join('L') + 'z'; }
function yer(x, y, k, ic) { return '<g transform="translate(' + yuv(x) + ' ' + yuv(y) + ') scale(' + k + ')">' + ic + '</g>'; }
function kacis(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

// Kalem: aynı çizimi renkli ya da yalnızca çizgiyle (boyamalık) verir
function kalem(cizgi, kal) {
  kal = kal || 1.5; var C = 'fill="#fff" stroke="' + MUR + '" stroke-width="' + kal + '" stroke-linejoin="round" stroke-linecap="round"';
  return {
    cizgi: cizgi,
    yol: function (d, f, o) { return '<path d="' + d + '" ' + (cizgi ? C : 'fill="' + f + '" ' + (o || '')) + '/>'; },
    golge: function (d, f, o) { return cizgi ? '' : '<path d="' + d + '" fill="' + f + '" ' + (o || '') + '/>'; }, // yalnızca renklide
    cizik: function (d, r, w, o) { return '<path d="' + d + '" fill="none" stroke="' + (cizgi ? MUR : r) + '" stroke-width="' + (cizgi ? Math.min(w, kal) : w) + '" stroke-linecap="round" stroke-linejoin="round" ' + (o || '') + '/>'; },
    dal: function (d, r, w) { return cizgi ? '<path d="' + d + '" fill="none" stroke="' + MUR + '" stroke-width="' + (w + kal) + '" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="#fff" stroke-width="' + Math.max(.6, w - kal) + '" stroke-linecap="round" stroke-linejoin="round"/>' : '<path d="' + d + '" fill="none" stroke="' + r + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; },
    oval: function (x, y, a, b, f, o) { return '<ellipse cx="' + yuv(x) + '" cy="' + yuv(y) + '" rx="' + yuv(a) + '" ry="' + yuv(b) + '" ' + (cizgi ? C : 'fill="' + f + '" ' + (o || '')) + '/>'; }
  };
}

/* ---------- Ortak parçalar (yer düzlemi y=0, yukarısı eksi) ---------- */
function govde(K, R, D, rk, sd) { // yüzen ada: rk = [çim koyu, çim açık, kaya açık, kaya koyu]
  var r = tohum(sd), N = K.cizgi ? 6 : 10, a0 = [], a1 = [], a2 = [], a3 = [], arka = [], uc = [R * .07, D], s = '', i;
  for (i = 0; i <= N; i++) {
    var a = Math.PI * (1 - i / N), c = Math.cos(a), q = Math.sin(a), j = i && i < N ? 1 + (r() - .5) * .09 : 1;
    a0.push([R * c * j, R * .28 * q * j]); a1.push([R * c * j * .985, R * .28 * q * j + R * (.07 + r() * .06)]);
    a2.push([R * .78 * c + (r() - .5) * R * .1, R * .2 * q + D * .42 + (r() - .5) * D * .14]); a3.push([R * .36 * c + R * .07 + (r() - .5) * R * .08, R * .09 * q + D * .73 + (r() - .5) * D * .1]);
    if (i && i < N) arka.push([-R * c * (1 + (r() - .5) * .06), -R * .28 * q * (1 + (r() - .5) * .1)]);
  }
  function yuz(n, i, kat) { var t = .1 + i / N * .62 + kat * .16 + (r() - .5) * .2, f = kar(rk[2], rk[3], t); return K.yol(cokgen(n), f, 'stroke="' + f + '" stroke-width=".7"'); }
  function serit(u, v, kat) { for (var i = 0; i < N; i++) if (K.cizgi) s += yuz([u[i], u[i + 1], v[i + 1], v[i]], i, kat); else s += yuz([u[i], u[i + 1], v[i]], i, kat) + yuz([u[i + 1], v[i + 1], v[i]], i, kat + .25); }
  serit(a1, a2, 0); serit(a2, a3, .8); for (i = 0; i < N; i++) s += yuz([a3[i], a3[i + 1], uc], i, 1.6);
  s += K.yol(cokgen(a0.concat(a1.slice().reverse())), kar(rk[0], rk[3], .25));
  s += K.yol(cokgen(a0.concat(arka)), rk[1]);
  for (i = 0; i < 7; i++) { var x = (r() - .5) * R * 1.3, y = (r() - .5) * R * .26, w = R * (.12 + r() * .16); s += K.golge(cokgen([[x - w, y], [x - w * .2, y - w * .3], [x + w, y - w * .05], [x + w * .3, y + w * .28]]), kar(rk[1], i % 2 ? rk[0] : '#ffffff', i % 2 ? .4 : .14)); }
  return s;
}
function yumak(K, x, y, a, b, koyu, acik, sd) { // düşük çokgenli top (ağaç tacı, bulut)
  var r = tohum(sd), n = 9, d = [], s = '', i, m = [x - a * .22, y - b * .25];
  for (i = 0; i < n; i++) { var t = i / n * 6.283 + .2, k = .9 + r() * .2; d.push([x + Math.cos(t) * a * k, y + Math.sin(t) * b * k]); }
  if (K.cizgi) return K.yol(cokgen(d), '#fff') + K.cizik('M' + yuv(x - a * .5) + ' ' + yuv(y + b * .1) + 'q' + yuv(a * .2) + ' ' + yuv(b * .35) + ' ' + yuv(a * .5) + ' ' + yuv(b * .3), MUR, 1);
  for (i = 0; i < n; i++) { var u = (i + .5) / n * 6.283 + .2, f = kar(koyu, acik, .5 - (Math.cos(u) * .35 + Math.sin(u) * .5) + (r() - .5) * .16); s += '<path d="' + cokgen([m, d[i], d[(i + 1) % n]]) + '" fill="' + f + '" stroke="' + f + '" stroke-width=".7"/>'; } return s;
}
function agac(K, x, y, k, koyu, acik, sd) { return yer(x, y, k, K.dal('M0 0Q2-14 0-30M0-18L-9-31M1-20L10-32', '#6b4c3a', 4) + yumak(K, 11, -38, 14, 12, koyu, acik, sd + 1) + yumak(K, -11, -37, 14, 12, koyu, acik, sd + 2) + yumak(K, 0, -50, 17, 15, koyu, acik, sd)); }
function cam(K, x, y, k) { var s = K.yol('M-2 0h4v-8h-4z', '#5b4334'); [[0, 15, 20], [-13, 12, 18], [-25, 9, 16]].forEach(function (t) { var a = -6 + t[0]; s += K.yol('M' + -t[1] + ' ' + a + 'L0 ' + (a - t[2]) + 'L' + t[1] + ' ' + a + 'Q0 ' + (a + 5) + ' ' + -t[1] + ' ' + a + 'z', '#5f8f6a') + K.golge('M0 ' + (a - t[2]) + 'L' + t[1] + ' ' + a + 'Q8 ' + (a + 3) + ' 2 ' + (a + 2.4) + 'z', '#2f5c50'); }); return yer(x, y, k, s); }
function tas(K, x, y, k, a, b) { return yer(x, y, k, K.yol('M-10 0L-8-7L-1-11L7-8L10 0Q0 4-10 0z', a) + K.golge('M-1-11L7-8L10 0Q6 2 2 2z', b)); }
function ot(K, liste, r) { return K.cizik(liste.map(function (p) { return 'M' + p[0] + ' ' + p[1] + 'l-2-6m2 6l1-8m-1 8l4-6'; }).join(''), r, 1.3); }
function selale(K, x, y, w, h) { return K.golge('M' + x + ' ' + y + 'q' + w / 2 + ' 3 ' + w + ' 0l3 ' + h + 'q-' + (w / 2 + 3) + ' 7-' + (w + 6) + ' 0z', '#d9eef2', 'opacity=".78"') + K.cizik('M' + (x + 2) + ' ' + (y + 2) + 'v' + (h - 8) + 'M' + (x + w / 2) + ' ' + (y + 5) + 'v' + (h - 4) + 'M' + (x + w - 2) + ' ' + (y + 2) + 'v' + (h - 12), '#8fc4cf', 1.4); }
function isik(K, x, y, r, renk, ek) { return K.cizgi ? '' : '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#pa-' + renk + ek + ')"/>'; }

/* ---------- Altı ada (yarıçap 100 birim) ---------- */
var ADA = {
  gerilim: function (K, ek) {
    function kaya(x, y, w, h, e, sd) { var r = tohum(sd), o = -h * (.4 + r() * .12), m = [e * .4 + w * .1, o - 6]; return K.yol(cokgen([[x - w, y], [x - w * .74, y + o], [x + e, y - h], [x + e + w * .3, y - h * .93], [x + w * .74, y + o * .9], [x + w, y + 2], [x, y + 6]]), '#8d9ca3') + K.golge(cokgen([[x + e + w * .06, y - h * .99], [x + e + w * .3, y - h * .93], [x + w * .74, y + o * .9], [x + w, y + 2], [x + w * .15, y + 6], [x + m[0], y + m[1]]]), '#4c5a66') + K.golge(cokgen([[x + e, y - h], [x - w * .74, y + o], [x - w * .1, y + o * .8]]), '#b9c5c8') + (K.cizgi ? K.cizik('M' + yuv(x + e + w * .1) + ' ' + yuv(y - h * .95) + 'L' + yuv(x + m[0]) + ' ' + yuv(y + m[1]) + 'L' + yuv(x + w * .15) + ' ' + yuv(y + 4), MUR, 1) : ''); }
    var yag = ''; for (var i = 0; i < 17; i++) yag += 'M' + (-68 + i * 6.6) + ' ' + (-112 + (i * 37 % 26)) + 'l-4 17m-3 14l-3 13';
    return selale(K, 58, 20, 13, 74) + kaya(8, -10, 24, 66, 7, 4) + kaya(-58, -8, 22, 50, -6, 7) + kaya(-26, 0, 30, 92, -5, 2) + kaya(-70, 6, 15, 26, 3, 9) + kaya(34, 0, 16, 32, 4, 11) +
      K.dal('M62 6Q61-16 70-32Q78-46 95-52', '#4a3b34', 5) + K.dal('M66-24Q78-28 90-28M74-40Q82-54 94-62M70-32Q66-44 72-54', '#4a3b34', 2.6) + tas(K, 8, 20, .9, '#a5b0b1', '#66757b') + tas(K, -28, 21, .6, '#a5b0b1', '#66757b') + tas(K, 82, 10, .6, '#a5b0b1', '#66757b') + ot(K, [[-52, 18], [38, 17], [-10, 22]], '#48665c') +
      K.cizik(yag, '#cfe6ee', 1.5, K.cizgi ? '' : 'opacity=".75"') + yumak(K, 22, -122, 26, 17, '#5c7082', '#cfd9da', 3) + yumak(K, -62, -121, 25, 16, '#5c7082', '#cfd9da', 5) + yumak(K, -40, -134, 27, 19, '#64788a', '#dde5e4', 8) + yumak(K, 0, -136, 28, 20, '#64788a', '#dde5e4', 6) + yumak(K, -20, -120, 32, 17, '#5c7082', '#c5d1d4', 12);
  },
  ofke: function (K, ek) {
    var s = isik(K, 0, -100, 62, 'kor', ek), n = K.cizgi ? 5 : 9, r = tohum(5), i, u = [], a = [], o = [];
    [[14, -128, 12], [26, -146, 15], [44, -160, 13]].forEach(function (d, i) { s += K.cizgi ? K.oval(d[0], d[1], d[2], d[2] * .72) : '<ellipse cx="' + d[0] + '" cy="' + d[1] + '" rx="' + d[2] + '" ry="' + d[2] * .72 + '" fill="#b79c92" opacity="' + (.75 - i * .15) + '"/>'; });
    for (i = 0; i <= n; i++) { var t = i / n * 2 - 1; u.push([t * 24, -96 + (i % 2) * 5 + (1 - t * t) * 5]); o.push([t * 47 + (r() - .5) * 8, -46 + (r() - .5) * 12 + (1 - t * t) * 9]); a.push([t * 78, 2 + (1 - t * t) * 16]); }
    s += K.golge('M-24-95Q0-106 24-95L20-86H-20z', '#3b2523') + K.golge('M-19-93Q0-101 19-93Q0-86-19-93z', '#ffb14d') + (K.cizgi ? K.yol('M-24-96Q0-106 24-96Q0-86-24-96z') : '');
    for (i = 0; i < n; i++) [[u, o, .1], [o, a, .22]].forEach(function (k) { var f = kar('#a87662', '#3f2b2b', .06 + i / n * .72 + k[2] + (r() - .5) * .14); if (K.cizgi) s += K.yol(cokgen([k[0][i], k[0][i + 1], k[1][i + 1], k[1][i]])); else { var g = kar(f, '#2c1e1e', .16); s += '<path d="' + cokgen([k[0][i], k[0][i + 1], k[1][i]]) + '" fill="' + f + '" stroke="' + f + '" stroke-width=".7"/><path d="' + cokgen([k[0][i + 1], k[1][i + 1], k[1][i]]) + '" fill="' + g + '" stroke="' + g + '" stroke-width=".7"/>'; } });
    s += K.yol('M-9-89Q-3-86 5-88Q9-66 3-48Q-1-34 9-18Q15-4 25 9Q31 20 14 24Q-10 25-7 12Q2 5-3-11Q-12-28-8-48Q-3-66-9-89z', '#e4552a') + K.golge('M-4-87Q0-85 2-87Q4-64-1-47Q-5-32 4-14Q10 2 14 14Q9 20 3 16Q4 6 0-10Q-8-28-4-47Q0-66-4-87z', '#ffab4a') +
      K.yol('M-20-91Q-16-88-13-89Q-18-66-28-52Q-33-42-31-32Q-37-32-38-42Q-34-56-26-68z', '#e4552a') + K.yol('M14-89Q17-90 20-91Q24-70 34-56Q39-46 37-38Q31-40 28-50Q18-68 14-89z', '#d8481f');
    s += K.dal('M74 8Q73-8 77-24M75-8L86-20M76-14L67-26', '#33292a', 3) + K.dal('M-82 6Q-83-6-79-18M-81-6L-89-15', '#33292a', 2.6) + tas(K, -52, 21, .9, '#8d6a5e', '#4a3634') + tas(K, 52, 19, .7, '#8d6a5e', '#4a3634') + tas(K, -34, 25, .5, '#8d6a5e', '#4a3634') + ot(K, [[-66, 17], [66, 18]], '#d09a55');
    [[-14, -112], [6, -120], [-24, -126], [20, -108], [-5, -138], [-34, -108]].forEach(function (k, i) { s += K.oval(k[0], k[1], i % 2 ? 1.6 : 2.3, i % 2 ? 1.6 : 2.3, '#ffc27a'); }); return s;
  },
  bag: function (K, ek) {
    function ev(x, y, w, h, d, duvar, golge, cati, catiK) {
      var t = w * .52, e = -d * .22, s = K.yol(cokgen([[w * .72 + d * .5, -h - t * .5 + e * .5], [w * .72 + d * .5, -h - t - 13], [w * .72 + d * .5 + 8, -h - t - 13], [w * .72 + d * .5 + 8, -h - t * .5]]), '#8a5a48');
      s += K.yol(cokgen([[w, 0], [w + d, e], [w + d, -h + e], [w, -h]]), golge) + K.yol(cokgen([[0, 0], [w, 0], [w, -h], [w / 2, -h - t], [0, -h]]), duvar);
      s += K.yol(cokgen([[w / 2, -h - t - 4], [w + 5, -h + 3], [w + d + 5, -h + 3 + e], [w / 2 + d, -h - t - 4 + e]]), cati) + K.yol(cokgen([[w / 2, -h - t - 4], [w / 2, -h - t + 3], [-3, -h + 5], [-6, -h + 1]]), catiK) + K.golge(cokgen([[w / 2, -h - t - 4], [w + 5, -h + 3], [w + 2, -h + 6], [w / 2, -h - t + 3]]), catiK);
      function pen(px, py, k) { return isik(K, px + k / 2, py + k / 2, k * 1.7, 'sari', ek) + K.yol('M' + px + ' ' + py + 'h' + k + 'v' + yuv(k * 1.15) + 'h-' + k + 'z', '#ffd98a', 'stroke="#6b4a35" stroke-width="1.3"') + K.cizik('M' + (px + k / 2) + ' ' + py + 'v' + yuv(k * 1.15) + 'M' + px + ' ' + yuv(py + k * .55) + 'h' + k, '#6b4a35', 1.1); }
      s += pen(w * .12, -h * .78, w * .22) + pen(w * .66, -h * .78, w * .22) + pen(w * .4, -h - t * .45, w * .18) + K.yol('M' + w * .4 + ' 0v-' + h * .45 + 'q' + w * .1 + '-6 ' + w * .2 + ' 0V0z', '#6b4a35') + K.yol(cokgen([[w + d * .35, -h * .75 + e * .35], [w + d * .7, -h * .75 + e * .7], [w + d * .7, -h * .35 + e * .7], [w + d * .35, -h * .35 + e * .35]]), '#ffd98a', 'stroke="#6b4a35" stroke-width="1.2"'); return yer(x, y, 1, s);
    }
    var s = agac(K, -6, -14, 1.35, '#3b6f50', '#b7cc80', 4) + agac(K, -84, 2, 1, '#3b6f50', '#a9c67c', 9) + ev(24, 0, 33, 28, 24, '#dfe3cb', '#a9b49b', '#4c808a', '#2f5b66') + ev(-68, 7, 42, 34, 27, '#f0dcb9', '#c0a581', '#c0604a', '#8c3f33') + agac(K, 88, 6, .75, '#3b6f50', '#b7cc80', 6);
    s += K.cizik('M-47-46Q-6-20 40-44', '#4b4038', 1.2); for (var i = 1; i < 9; i++) { var t = i / 9, x = -47 + 87 * t, y = (1 - t) * (1 - t) * -46 + 2 * t * (1 - t) * -20 + t * t * -44; s += K.oval(x, y + 3, 2.3, 2.7, '#ffe2a0'); }
    [[-40, 14], [-29, 18], [-16, 20], [-2, 19], [11, 16], [22, 11], [32, 7]].forEach(function (p) { s += K.oval(p[0], p[1], 5, 2.4, '#d6ccb2'); });
    return s + K.dal('M52 24v-6M74 21v-6', '#4b4038', 2) + K.yol('M48 17l30-3v3l-30 3z', '#8b5e3f') + K.yol('M48 9l30-3v4l-30 3z', '#a5734d') + ot(K, [[-76, 16], [-58, 20], [40, 22], [88, 12]], '#4d7f50');
  },
  kesif: function (K, ek) {
    var s = K.golge('M-24-107L-128-138V-84z', 'url(#pa-huzL' + ek + ')') + K.golge('M-24-107L104-146V-86z', 'url(#pa-huzR' + ek + ')') + cam(K, -78, 0, 1.1) + cam(K, 30, -14, 1.2), i;
    s += K.yol('M-58 6L-50-9Q-24-15 2-9L11 6Q-24 17-58 6z', '#aaa394') + K.golge('M-24-13Q-8-13 2-9L11 6Q-4 12-20 11z', '#746e66');
    for (i = 0; i < 6; i++) { var a = 21 - i * 1.55, b = 21 - (i + 1) * 1.55, y = -8 - i * 14, d = 'M' + (-24 - a) + ' ' + y + 'L' + (-24 - b) + ' ' + (y - 14) + 'Q-24 ' + (y - 11) + ' ' + (-24 + b) + ' ' + (y - 14) + 'L' + (-24 + a) + ' ' + y + 'Q-24 ' + (y + 4) + ' ' + (-24 - a) + ' ' + y + 'z'; s += K.yol(d, i % 2 ? '#c95f46' : '#f6ecd8') + K.golge('M' + (-24 + a * .35) + ' ' + (y + 2) + 'L' + (-24 + b * .35) + ' ' + (y - 12) + 'L' + (-24 + b) + ' ' + (y - 14) + 'L' + (-24 + a) + ' ' + y + 'z', i % 2 ? '#93402f' : '#d3c3a4'); }
    s += K.yol('M-42-93Q-24-88-6-93V-97Q-24-93-42-97z', '#4b5557') + isik(K, -24, -107, 44, 'sari', ek) + K.yol('M-33-97h18v-17h-18z', '#ffe9b0', 'stroke="#39413f" stroke-width="1.4"') + K.cizik('M-24-97v-17M-41-97v-8M-7-97v-8M-41-104h8M-15-104h8', '#39413f', 1.4) + K.yol('M-38-113L-24-131L-10-113Q-24-109-38-113z', '#c95f46') + K.golge('M-24-131L-10-113Q-17-111-22-111z', '#93402f') + K.oval(-24, -133, 2.6, 2.6, '#e2bd76') + K.yol('M-29 7v-15q5-5 10 0V8q-5 1-10-1z', '#5d4636') + K.yol('M-27-48h6v-9h-6z', '#46585c');
    [[70, 4, 9, 30, 5], [84, 8, 7, 20, 7], [59, 6, 6, 17, -4], [-92, 8, 6, 20, -4]].forEach(function (k) { s += K.yol(cokgen([[k[0] - k[2], k[1] - k[3] * .3], [k[0] + k[4], k[1] - k[3]], [k[0] + k[2], k[1] - k[3] * .35], [k[0], k[1] + 3]]), '#a8ebdf') + K.golge(cokgen([[k[0] + k[4], k[1] - k[3]], [k[0] + k[2], k[1] - k[3] * .35], [k[0], k[1] + 3]]), '#3f9c97'); });
    s += K.dal('M36-8L26 20M36-8L46 20M36-8L38 23', '#6b4a35', 2.6) + yer(36, -11, 1, '<g transform="rotate(-32)">' + K.yol('M-17-3.6L15-6V6L-17 3.6z', '#d6ab62') + K.golge('M-17 0L15 0V6L-17 3.6z', '#a37a3c') + K.yol('M15-7.5h7v15h-7z', '#36555a') + K.yol('M-23-2.6h6v5.2h-6z', '#36555a') + '</g>');
    return s + tas(K, -62, 18, .7, '#d9cdae', '#857a68') + tas(K, 12, 24, .5, '#d9cdae', '#857a68') + ot(K, [[-44, 22], [60, 18], [-4, 21]], '#8b8a4c');
  },
  kendilik: function (K, ek) {
    var s = agac(K, 66, -4, 1.45, '#bb6b83', '#ffd9d6', 3) + agac(K, -78, 2, 1.1, '#bb6b83', '#ffd9d6', 8), i, a;
    s += K.dal('M-38-26L-44 0M6-26L12 0', '#a87a3e', 5) + K.oval(-16, -52, 31, 43, '#d5a95d') + K.golge('M-16-95a31 43 0 0 1 0 86a35 43 0 0 0 0-86z', '#a87a3e') + K.oval(-16, -52, 24.5, 36.5, 'url(#pa-ayna' + ek + ')') + K.golge('M-31-39L-9-83l8 5L-26-28zM-20-22L2-70l3 4L-15-19z', '#fff', 'opacity=".34"') + (K.cizgi ? K.cizik('M-30-46L-14-76M-26-34L-4-70', MUR, 1) : '') + K.oval(-16, -97, 5, 5, '#f0cf8c');
    s += K.oval(4, 10, 66, 17, '#cfc9bd') + K.oval(4, 10, 60, 14, 'url(#pa-gol' + ek + ')') + K.golge('M-26 1Q-16-1-6 1L-9 20Q-16 22-23 20z', '#f0cf8c', 'opacity=".4"') + K.cizik('M20 5h22M28 9h26M-44 13h18M2 18h22', '#e6f2ef', 1.3, K.cizgi ? '' : 'opacity=".7"');
    for (i = 0; i < 17; i++) { a = i / 17 * 6.283; s += K.oval(4 + Math.cos(a) * 64, 10 + Math.sin(a) * 16.5, 5 + i % 3, 3.2 + i % 2, i % 2 ? '#c9c2b4' : '#a5a199'); }
    [[36, 14, 8], [22, 17, 5.5], [-34, 7, 6]].forEach(function (n, i) { s += K.yol('M' + n[0] + ' ' + n[1] + 'l' + n[2] + '-' + n[2] * .2 + 'a' + n[2] + ' ' + n[2] * .42 + ' 0 1 1-' + n[2] * .5 + '-' + yuv(n[2] * .2) + 'z', '#5f9b70'); if (i !== 1) s += K.yol('M' + n[0] + ' ' + n[1] + 'q-5-3-4-7q3 1 4 3q0-4 1-5q2 2 1 5q2-2 4-2q0 4-6 6z', '#f6b7c6'); });
    [[34, -30], [48, -14], [-52, -22], [-60, -8], [90, -18], [26, -52]].forEach(function (p) { s += K.golge('M' + p[0] + ' ' + p[1] + 'q3-4 6 0q-3 3-6 0z', '#ffc9cd'); }); return s + ot(K, [[-78, 14], [84, 12]], '#5d8566');
  },
  umut: function (K, ek) {
    var s = selale(K, -60, 21, 11, 66) + agac(K, 66, -6, 1.3, '#4b8a4d', '#cfe08a', 5), i;
    for (i = 0; i < 8; i++) s += K.yol('M' + (24 + i * 9) + ' ' + yuv(-10 + i * i * .22) + 'v-12l2.2-2.6l2.2 2.6v12z', '#f1e5cc'); s += K.cizik('M22-17Q56-16 92-5', '#e2d3b2', 2);
    s += K.yol('M-62 2L-53-62Q-40-66-27-62L-18 2Q-40 9-62 2z', '#fbf1dc') + K.golge('M-36-65Q-31-64-27-62L-18 2Q-26 5-33 5z', '#cfbd98') + K.yol('M-58-60L-40-85L-22-60Q-40-54-58-60z', '#d1775c') + K.golge('M-40-85L-22-60Q-29-58-35-57z', '#8e4636') + K.yol('M-46 5v-17q6-7 12 0V5q-6 1-12 0z', '#6b4a35') + K.yol('M-45-34h9v-10h-9z', '#6f8f93');
    var kn = ''; for (i = 0; i < 4; i++) kn += '<g transform="rotate(' + (24 + i * 90) + ')">' + K.yol('M3-1h43v-11H12z', '#fdf6e6', 'stroke="#8a684a" stroke-width="1"') + K.cizik('M0 0H46M20-1v-10M29-1v-10M38-1v-10', '#8a684a', 1.4) + '</g>'; s += yer(-40, -60, 1, kn + K.oval(0, 0, 4, 4, '#6b4a35'));
    s += K.oval(28, 12, 23, 7, '#7f6048') + K.dal('M28 11Q31-14 25-36', '#7cb95c', 5) + K.yol('M25-35Q30-62 66-60Q62-32 25-35z', '#a9d871') + K.golge('M25-35Q44-46 66-60Q62-32 25-35z', '#6caf54') + K.yol('M25-34Q18-54-12-50Q-6-26 25-34z', '#bfe582') + K.golge('M25-34Q8-44-12-50Q-6-26 25-34z', '#7fbf5e') + K.cizik('M25-35Q44-46 60-56M25-34Q8-44-6-47', '#4f8f45', 1.3);
    [[-82, 6, '#f6c14f'], [-72, 12, '#fff1d8'], [-10, 22, '#f0906e'], [0, 17, '#f6c14f'], [58, 19, '#f3a9b6'], [70, 14, '#fff1d8'], [80, 11, '#f0906e'], [-24, 17, '#f3a9b6']].forEach(function (c) { s += K.cizik('M' + c[0] + ' ' + c[1] + 'v-11', '#4e8a48', 1.5); for (var j = 0; j < 5; j++) { var a = j / 5 * 6.283 - 1.57; s += K.oval(c[0] + Math.cos(a) * 3.2, c[1] - 13 + Math.sin(a) * 3.2, 2.4, 2.4, c[2]); } s += K.oval(c[0], c[1] - 13, 1.9, 1.9, '#d99a35'); });
    return s + K.yol('M6-76q-9-8-9 0q0 5 9 3zM6-76q9-9 9-1q0 5-9 4z', '#ffd06b') + ot(K, [[-42, 21], [44, 22]], '#4f8f48');
  }
};
var GOVDE = { gerilim: ['#5c6f70', '#8b9b8d', '#77808a', '#262f3a'], ofke: ['#6d5149', '#96725c', '#77564c', '#271f21'], bag: ['#5d8a5b', '#93b77a', '#8f7560', '#323b42'], kesif: ['#a58c56', '#d8c184', '#a38869', '#383f45'], kendilik: ['#6e8f74', '#a8ba90', '#8d7885', '#34374a'], umut: ['#5f944d', '#a5c96f', '#937459', '#323d43'] };
function ada(K, k, ek) { return govde(K, 100, 112, GOVDE[k], KUMELER.indexOf(k) + 3) + ADA[k](K, ek); }

/* ---------- Kitap adası, balina, kayık, kuş, fener ---------- */
function kitapAda(K, ek) { // yarıçap 150
  var s = govde(K, 150, 175, ['#5f8a52', '#93b46a', '#7f6a57', '#262f36'], 21), i;
  s += cam(K, -128, 0, 1) + cam(K, 126, -4, 1.15) + K.yol('M-104 8L-78-32Q-30-46 0-30Q30-46 78-32L104 8Q46 0 0 21Q-46 0-104 8z', '#24584a');
  s += K.yol('M-98 3L-74-34Q-30-48 0-31V15Q-44-6-98 3z', '#fdf4e0') + K.yol('M98 3L74-34Q30-48 0-31V15Q44-6 98 3z', '#f1e3c6') + K.golge('M0-31V15Q-14 5-26 1L-16-37z', '#dcc9a2', 'opacity=".7"');
  for (i = 0; i < 5; i++) s += K.cizik('M' + (-84 + i * 4.6) + ' ' + (-3 - i * 6.6) + 'Q-50 ' + (-13 - i * 6.2) + '-34 ' + (-9 - i * 6) + 'M' + (84 - i * 4.6) + ' ' + (-3 - i * 6.6) + 'Q50 ' + (-13 - i * 6.2) + ' 34 ' + (-9 - i * 6), '#b7a277', 1.5);
  s += isik(K, 0, -130, 120, 'sari', ek) + K.yol('M-26-6Q-10-14-9-40Q-8-66-15-86L-5-90Q0-76 4-84L14-104L22-98Q10-76 10-52Q10-20 28-5Q14-10 8-2Q3 6-3-1Q-12-10-26-6z', '#a4683c') + K.golge('M4-84L14-104L22-98Q10-76 10-52Q10-20 28-5Q14-10 8-2Q2-30 3-54z', '#6f4128') + K.dal('M-11-74Q-26-96-52-104M12-84Q32-100 58-104M-6-86Q-8-108 2-126', '#96603a', 6);
  [[-62, -112, 34, 24, 1], [64, -112, 36, 24, 2], [-34, -142, 38, 27, 3], [38, -146, 38, 27, 4], [0, -120, 34, 22, 5], [2, -166, 40, 27, 6], [-84, -98, 20, 14, 7], [90, -96, 20, 14, 8]].forEach(function (t) { s += yumak(K, t[0], t[1], t[2], t[3], '#b06a1c', '#ffd276', t[4]); });
  [[-72, -70], [-40, -84], [50, -78], [76, -62], [24, -62], [-58, -44]].forEach(function (p) { s += K.yol('M' + p[0] + ' ' + p[1] + 'q4-5 9-1q-4 5-9 1z', '#f0b23f'); });
  return s + tas(K, -58, 28, 1, '#a9aca2', '#64696a') + tas(K, 70, 26, .8, '#a9aca2', '#64696a') + ot(K, [[-100, 20], [-20, 34], [32, 34], [104, 18]], '#4b7a45');
}
function balina(K, k, x, y) { return yer(x, y, k, K.yol('M-96-6Q-90-34-46-36Q10-38 48-18Q72-8 92-20Q88-34 100-42Q110-30 108-20Q122-22 130-12Q114 0 96-4Q60 24 8 28Q-60 34-84 16Q-98 8-96-6z', '#4d84a0') + K.golge('M-90 8Q-40 12 10 8Q52 4 78 4Q46 24 8 28Q-60 34-84 16z', '#d8e6e4') + K.cizik('M-76 14Q-40 20-8 17M-70 20Q-40 26-12 23', '#8fb0b8', 1.4) + K.yol('M-28 14Q-20 38 2 42Q4 24-6 12z', '#3a6b86') + K.oval(-72, -6, 3.4, 3.6, '#12303a') + K.yol('M-52-36Q-20-46 22-31Q-14-24-52-36z', '#86ad6a') + cam(K, -26, -35, .85) + cam(K, -6, -34, .65) + agac(K, -42, -35, .5, '#8a6d9a', '#d9c2df', 4)); }
function kayik(K, k, x, y) { return yer(x, y, k, K.yol('M0-34L-22 2H22z', '#fff8e8') + K.golge('M0-34L22 2H4z', '#d9cdb4') + K.yol('M-46-6L-22 2H22L46-6L30 20H-30z', '#fffdf6') + K.golge('M0 2H22L46-6L30 20H8z', '#cfc2a8') + (K.cizgi ? K.cizik('M0-34L4 2', MUR, 1) : '')); }
function kus(K, k, x, y, rk) { return yer(x, y, k, K.yol('M0 0L-22-13L-6 5z', rk || '#fff8e8') + K.yol('M0 0L16-18L8 5z', rk || '#fff8e8') + K.yol('M-10 6L20 1L8 5L2 11z', rk ? kar(rk, '#23444d', .3) : '#cfc6b2')); }
function fener(K, k, x, y, ek) { return isik(K, x, y, 26 * k, 'sari', ek) + yer(x, y, k, K.yol('M-7-10Q0-13 7-10L5 9Q0 11-5 9z', '#ffd68c') + K.golge('M2-12L7-10L5 9L2 10z', '#eeb055')); }
function dizgeler(ek) { // renk geçişleri; svg kimlikleri çizim başına ayrıdır
  function rad(ad, r, g) { return '<radialGradient id="pa-' + ad + ek + '"><stop offset="0" stop-color="' + r + '" stop-opacity="' + g + '"/><stop offset="1" stop-color="' + r + '" stop-opacity="0"/></radialGradient>'; }
  function dog(ad, d, x, y) { return '<linearGradient id="pa-' + ad + ek + '" x1="0" y1="0" x2="' + x + '" y2="' + y + '">' + d.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] == null ? '' : ' stop-opacity="' + s[2] + '"') + '/>'; }).join('') + '</linearGradient>'; }
  return '<defs>' + rad('sari', '#ffd27c', .6) + rad('kor', '#ff8a45', .7) + rad('ay', '#ffe9bd', .55) + dog('huzL', [[0, '#ffe7a8', 0], [1, '#ffe7a8', .75]], 1, 0) + dog('huzR', [[0, '#ffe7a8', .75], [1, '#ffe7a8', 0]], 1, 0) + dog('ayna', [[0, '#f5c9ad'], [.55, '#8fb7bd'], [1, '#3f7480']], 0, 1) + dog('gol', [[0, '#f2c3aa'], [.4, '#7fb0b6'], [1, '#2f6a78']], 0, 1) + dog('gok', [[0, '#0b2832'], [.26, '#174854'], [.52, '#3d7a83'], [.7, '#b9a08c'], [.8, '#e3ae8a']], 0, 1) +
    KUMELER.map(function (k) { return dog('p-' + k, [[0, GOK[k][0]], [1, GOK[k][1]]], 0, 1); }).join('') + '</defs>';
}
var GOK = { gerilim: ['#5f7f90', '#c4d5d6'], ofke: ['#6d4048', '#eda57a'], bag: ['#1f4f5e', '#86b0a4'], kesif: ['#3d7488', '#f2d9a0'], kendilik: ['#a98bab', '#f6d3c6'], umut: ['#7fb7b4', '#eef0c4'] };

/* ---------- Adım simgeleri (60 birimlik kutu, ortası 0,0) ---------- */
function simge(K, i) {
  if (i === 0) return K.oval(-15, 6, 10, 10, '#4f8fcf') + K.oval(15, 6, 10, 10, '#5fa84c') + K.oval(0, -8, 14, 14, '#e0a32c') + K.golge('M-8-13q3-6 9-6q-5 3-6 8z', '#fff', 'opacity=".7"') + K.yol('M5 26L1 4q-1-5 3-5t4 4l1 9l8 2q5 2 4 7l-1 6z', '#fbe3cc', 'stroke="#5b4334" stroke-width="1.4"');
  if (i === 1) return K.yol('M-27-14Q-12-20 0-12Q12-20 27-14V18Q12 12 0 20Q-12 12-27 18z', '#24584a') + K.yol('M-23-17Q-10-22 0-14V15Q-10 8-23 13z', '#fdf4e0') + K.yol('M23-17Q10-22 0-14V15Q10 8 23 13z', '#f1e3c6') + K.cizik('M-18-9q8-3 13 0M-18-2q8-3 13 0M-18 5q8-3 13 0M18-9q-8-3-13 0M18-2q-8-3-13 0', '#a08c62', 1.6);
  if (i === 2) return K.yol('M-26-18H26V8H4L-6 19V8H-26z', '#dff0ea', 'stroke="#24584a" stroke-width="1.6"') + K.cizik('M-18-10H-6M10-10H18M-18 1H-10M8 1H18', '#6d8d84', 2) + K.cizik('M-2-10H6M-6 1H4', '#c2571f', 3.4) + (K.cizgi ? K.cizik('M-6 4.5H4', MUR, 1) : '');
  if (i === 3) return K.yol('M-21-21H15V21H-21z', '#fdf4e0', 'stroke="#8a5a48" stroke-width="1.6"') + K.yol('M-21-21h7V21h-7z', '#c0604a') + K.cizik('M-8-11H8M-8-3H6M-8 5H1', '#a08c62', 1.8) + yer(13, 6, 1, '<g transform="rotate(38)">' + K.yol('M-4-24H4V8L0 17L-4 8z', '#f0b23f') + K.golge('M0-24H4V8L0 17z', '#c98a1f') + K.yol('M-4 8H4L0 17z', '#f7e2c4') + '</g>');
  return K.oval(0, 18, 19, 6, '#7f6048') + K.dal('M0 17Q2 4-1-6', '#7cb95c', 4) + K.yol('M-1-5Q2-25 26-24Q24-4-1-5z', '#8fca63') + K.yol('M-1-4Q-6-19-25-17Q-22-1-1-4z', '#bfe582') + K.cizik('M-1-5Q12-14 21-20M-1-4Q-12-10-19-13', '#4f8f45', 1.2);
}

/* ---------- Yazı: ölçme, satırlara bölme ---------- */
var AILE = { o: 'Literata,Georgia,serif', a: 'Lexend,system-ui,sans-serif' }, olcu = document.createElement('canvas').getContext('2d');
function genis(t, b, k, f) { olcu.font = k + ' ' + b + 'px ' + AILE[f]; return olcu.measureText(t).width; }
function sar(t, en, b, k, f) { var s = [], c = ''; t.split(' ').forEach(function (w) { var d = c ? c + ' ' + w : w; if (c && genis(d, b, k, f) > en) { s.push(c); c = w; } else c = d; }); s.push(c); return s; }
// Y: yazı listesi. Paragraf ekler, son satırın altını döndürür
function yazi(Y, t, x, y, o) { // o: {b boy, k kalınlık, f aile, r renk, h hiza, en, ara}
  o = Object.assign({ b: 16, k: 400, f: 'a', r: MUR, h: 'start' }, o); var s = o.en ? sar(t, o.en, o.b, o.k, o.f) : [t], ara = o.ara || o.b * 1.35;
  if (o.denge && s.length > 1) for (var e = o.en - 8, q; e > 80 && (q = sar(t, e, o.b, o.k, o.f)).length === s.length; e -= 8) s = q; // son satırda tek sözcük kalmasın
  s.forEach(function (c, i) { Y.push({ t: c, x: x, y: y + i * ara, b: o.b, k: o.k, f: o.f, r: o.r, h: o.h }); }); return y + s.length * ara;
}
function sigan(t, en, b, enAz, k, f) { while (b > enAz && genis(t, b, k, f) > en) b -= .5; return b; }

// Ad, sınıf, okul satırı. Boş alan, elle yazmak için çizgi olur
function kunye(K, Y, v, x0, x1, y, r, silik) {
  var g = x1 - x0, s = '', al = [['Hazırlayan', v.ad, 0, .36], ['Sınıf', v.sinif, .39, .15], ['Okul', v.okul, .57, .43]];
  al.forEach(function (a) {
    var x = x0 + a[2] * g, en = a[3] * g, t = (a[1] || '').trim(); yazi(Y, a[0], x, y, { b: 13, k: 500, r: silik });
    if (!t) { s += '<path d="M' + yuv(x) + ' ' + (y + 31) + 'h' + yuv(en) + '" stroke="' + silik + '" stroke-width="1.4" stroke-dasharray="1.5 5" stroke-linecap="round" fill="none"/>'; return; }
    var b = sigan(t, en, 21, 15, 600, 'o'), sat = sar(t, en, b, 600, 'o'); if (sat.length > 1) { b = 14.5; sat = sar(t, en, b, 600, 'o'); }
    while (sat.length > 2 && b > 11) { b -= .5; sat = sar(t, en, b, 600, 'o'); } // uzun okul adı kesilmesin, küçülerek iki satıra sığsın
    if (sat.length > 2) { sat = sat.slice(0, 2); sat[1] += '…'; }
    sat.slice(0, 2).forEach(function (c, i) { var w = sigan(c, en, b, 8, 600, 'o'); yazi(Y, c, x, y + (sat.length > 1 ? 17 : 25) + i * 16, { b: w, k: 600, f: 'o', r: r }); });
  }); return s;
}
function adimSutun(K, Y, x0, x1, y, r, silik, iz, dar) { // beş adım yan yana, aralarında kesik çizgili yol
  var g = (x1 - x0) / 5, s = '';
  ADIMLAR.forEach(function (a, i) {
    var x = x0 + g * (i + .5); if (i < 4) s += '<path d="M' + yuv(x + 38) + ' ' + y + 'q' + yuv(g / 2 - 38) + ' ' + (i % 2 ? 14 : -14) + ' ' + yuv(g - 76) + ' 0" fill="none" stroke="' + iz + '" stroke-width="2.4" stroke-dasharray="1 7" stroke-linecap="round"/>';
    s += yer(x, y, dar ? .9 : 1.08, simge(K, i)); yazi(Y, a[0], x, y + (dar ? 40 : 50), { b: 16, k: 650, r: r, h: 'middle' }); yazi(Y, a[1], x, y + (dar ? 58 : 70), { b: 13.5, r: silik, h: 'middle', en: g - 12, ara: dar ? 16 : 17.5 });
  }); return s;
}
function baslik(Y, v, x, y, b, r, o) { yazi(Y, 'DUYGU-OKU', x, y, { b: b, k: 700, f: 'o', r: r, h: o.h }); return yazi(Y, SOZLER[v.soz], x, y + o.alt, { b: o.b, k: 450, f: 'o', r: o.r, h: o.h, en: o.en, ara: o.b * 1.28, denge: true }); }

/* ---------- Üç tasarım ---------- */
var TASARIM = {
  gok: { ad: 'Gece Göğü', acik: 'Renkli, altı ada bir arada', ciz: function (v, Y, ek) {
    var K = kalem(false), s = '<rect width="840" height="1188" fill="url(#pa-gok' + ek + ')"/>', r = tohum(8), i;
    for (i = 0; i < 60; i++) s += '<circle cx="' + yuv(r() * 840) + '" cy="' + yuv(r() * 420) + '" r="' + yuv(.7 + r() * 1.3) + '" fill="#ffeec8" opacity="' + yuv(.3 + r() * .5) + '"/>';
    s += '<g transform="translate(130 138) scale(.84)"><circle cx="764" cy="62" r="140" fill="url(#pa-ay' + ek + ')"/><circle cx="764" cy="62" r="50" fill="#f8e6bd"/><g fill="#e2c48e" opacity=".6"><circle cx="748" cy="50" r="9"/><circle cx="782" cy="72" r="12"/><circle cx="752" cy="84" r="5"/><circle cx="780" cy="38" r="5"/></g></g>';
    [[-60, 520, 420, 26], [500, 470, 460, 22], [-40, 720, 380, 30], [420, 830, 520, 40], [-90, 850, 560, 44]].forEach(function (b, i) { s += '<path d="M' + b[0] + ' ' + b[1] + 'q' + b[2] * .2 + '-' + b[3] + ' ' + b[2] * .4 + '-' + b[3] * .4 + 't' + b[2] * .35 + '-4t' + b[2] * .25 + ' ' + b[3] * .5 + 'q-' + b[2] * .3 + ' ' + b[3] * .8 + '-' + b[2] * .55 + ' ' + b[3] * .4 + 't-' + b[2] * .45 + '-' + b[3] * .5 + 'z" fill="#fbe9d2" opacity="' + (.1 + i * .035) + '"/>'; });
    var iz = [[262, 432, 330, 520], [578, 424, 520, 512], [222, 594, 274, 602], [618, 588, 566, 600], [288, 716, 332, 680], [560, 716, 512, 682]];
    iz.forEach(function (p, i) { for (var j = 0; j < 4; j++) { var t = (j + .5) / 4; s += '<ellipse cx="' + yuv(p[0] + (p[2] - p[0]) * t) + '" cy="' + yuv(p[1] + (p[3] - p[1]) * t + Math.sin(t * 3.14) * 9) + '" rx="' + (6 - j % 2) + '" ry="2.8" fill="#cfd3c6" opacity=".85"/>'; } });
    s += balina(K, .6, 420, 272) + kayik(K, .62, 300, 330) + kus(K, .8, 545, 318) + kus(K, .55, 575, 296) + kus(K, .6, 268, 268);
    var Y6 = { kesif: [168, 402], gerilim: [676, 402], bag: [120, 590], ofke: [722, 586], kendilik: [214, 762], umut: [630, 762] };
    s += yer(420, 588, 1, kitapAda(K, ek)); KUMELER.forEach(function (k) { s += yer(Y6[k][0], Y6[k][1], .82, ada(K, k, ek)); });
    KUMELER.forEach(function (k) { var p = Y6[k], ad = DO.adalar.find(function (a) { return a.kume === k; }).ad, w = genis(ad, 16.5, 600, 'a') + 26, ly = p[1] + (k === 'bag' || k === 'ofke' ? 70 : 60); s += '<rect x="' + yuv(p[0] - w / 2) + '" y="' + (ly - 20) + '" width="' + yuv(w) + '" height="28" rx="8" fill="#0b2730" opacity=".86"/>'; yazi(Y, ad, p[0], ly, { b: 16.5, k: 600, r: '#fdf1d6', h: 'middle' }); });
    [[346, 420, .8], [500, 402, .7], [62, 470, .8], [786, 470, .7], [420, 806, .9], [40, 742, .7], [800, 700, .8]].forEach(function (f) { s += fener(K, f[2], f[0], f[1], ek); });
    // Alttaki kitap yaprağı
    s += '<path d="M34 884H806Q826 884 826 904V1188H14V904Q14 884 34 884z" fill="#cdbb95"/><path d="M34 877H804Q820 877 820 895V1188H20V895Q20 877 34 877z" fill="#e8dabb"/><path d="M40 870H796Q814 870 814 890V1188H26V884Q26 870 40 870z" fill="#fdf5e4"/><path d="M752 858h26v62l-13-11l-13 11z" fill="#d99a35"/>';
    baslik(Y, v, 420, 130, 112, '#fdf1d6', { h: 'middle', alt: 48, b: v.soz === 2 ? 23 : 28, r: '#fbe3bd', en: 560 });
    yazi(Y, PROJE, 58, 911, { b: 18.5, k: 500, f: 'o', r: '#1c2b26', en: 684, ara: 25 });
    s += adimSutun(K, Y, 36, 804, 988, '#1c2b26', '#4b5c55', '#b98a3a') + '<path d="M58 1107H782" stroke="#d8c8a4" stroke-width="1.4"/>' + kunye(K, Y, v, 58, 782, 1127, '#1c2b26', '#5a5f50'); yazi(Y, DIPNOT, 782, 1178, { b: 10, r: '#6a6a58', h: 'end' }); return s;
  } },
  pencere: { ad: 'Altı Pencere', acik: 'Açık renkli, duygular yazılı', ciz: function (v, Y, ek) {
    var K = kalem(false), s = '<rect width="840" height="1188" fill="#fbf4e4"/><path d="M0 0H840V18H0z" fill="#1f6b52"/>', x0 = 46, g = 236, ara = 20;
    baslik(Y, v, x0 - 3, 132, 108, '#17382f', { h: 'start', alt: 46, b: v.soz === 2 ? 23 : 25, r: '#5a3a1c', en: 620 }); s += kus(K, 1.4, 734, 202, '#e9b04a') + kus(K, 1, 780, 168, '#d1775c') + kus(K, .8, 694, 172, '#5f9b8c');
    KUMELER.forEach(function (k, i) {
      var x = x0 + (i % 3) * (g + ara), y = 232 + (i > 2 ? 316 : 0), h = 214, A = DO.adalar[i], yol = 'M' + x + ' ' + (y + h) + 'V' + (y + 74) + 'Q' + x + ' ' + y + ' ' + (x + g / 2) + ' ' + y + 'T' + (x + g) + ' ' + (y + 74) + 'V' + (y + h) + 'z';
      s += '<clipPath id="pa-k' + i + ek + '"><path d="' + yol + '"/></clipPath><g clip-path="url(#pa-k' + i + ek + ')"><path d="' + yol + '" fill="url(#pa-p-' + k + ek + ')"/><g fill="#fff" opacity=".28"><path d="M' + (x - 10) + ' ' + (y + 120) + 'q30-16 60-4t54-2q-20 16-58 14t-56-8z"/><path d="M' + (x + 150) + ' ' + (y + 160) + 'q30-14 52-4t50 0v14q-60 8-102-10z"/></g>' + yer(x + g / 2, y + 138, .78, ada(K, k, ek)) + '</g>';
      s += '<path d="' + yol + '" fill="none" stroke="#7a5236" stroke-width="7" stroke-linejoin="round"/><path d="M' + (x - 9) + ' ' + (y + h) + 'h' + (g + 18) + 'v10h-' + (g + 18) + 'z" fill="#a5734d"/><path d="M' + (x - 9) + ' ' + (y + h + 10) + 'h' + (g + 18) + 'v3h-' + (g + 18) + 'z" fill="#6d4a32"/>';
      yazi(Y, A.ad, x, y + h + 38, { b: 21, k: 680, f: 'o', r: '#17382f' });
      var d = DO.duygular.filter(function (q) { return q.kume === k; }).map(function (q, j) { return j ? q.ad.toLocaleLowerCase('tr') : q.ad; }).join(', '); yazi(Y, d, x, y + h + 58, { b: 14, r: '#43544d', en: g + 6, ara: 17.5 });
    });
    // Alt bölüm: solda proje cümlesi, sağda adımlar
    s += '<path d="M46 876H318V1082L300 1096H46z" fill="#174f3d"/><path d="M318 1082L300 1096V1082z" fill="#0d3327"/>' + yer(182, 1064, .5, K.yol('M-104 8L-78-32Q-30-46 0-30Q30-46 78-32L104 8Q46 0 0 21Q-46 0-104 8z', '#0d3327') + K.yol('M-98 3L-74-34Q-30-48 0-31V15Q-44-6-98 3z', '#fdf4e0') + K.yol('M98 3L74-34Q30-48 0-31V15Q44-6 98 3z', '#e6d6b4'));
    yazi(Y, PROJE, 64, 908, { b: 18, k: 500, f: 'o', r: '#fdf4e0', en: 238, ara: 23.5 });
    ADIMLAR.forEach(function (a, i) { var y = 899 + i * 44; if (i < 4) s += '<path d="M367 ' + (y + 17) + 'v12" stroke="#b98a3a" stroke-width="2.4" stroke-dasharray="1 5.5" stroke-linecap="round"/>'; s += yer(367, y - 2, .68, simge(K, i)); yazi(Y, a[0], 404, y - 4, { b: 17, k: 650, r: '#17382f' }); yazi(Y, a[1], 404, y + 15, { b: 14.5, r: '#43544d' }); });
    s += kunye(K, Y, v, 46, 794, 1124, '#17382f', '#5b6a55'); yazi(Y, DIPNOT, 794, 1176, { b: 10, r: '#5f6b58', h: 'end' }); return s;
  } },
  harita: { ad: 'Boyamalık Harita', acik: 'Az mürekkep, sen renklendir', ciz: function (v, Y, ek) {
    var K = kalem(true, 1.5), s = '<rect width="840" height="1188" fill="#fff"/><path d="M26 26H814V1162H26z" fill="none" stroke="' + MUR + '" stroke-width="2.4"/><path d="M38 38H802V1150H38z" fill="none" stroke="' + MUR + '" stroke-width="1"/>', i, y, x, d = '';
    for (i = 0; i < 20; i++) { d += 'M' + (38 + i * 38.2) + ' 26v12M' + (38 + i * 38.2) + ' 1150v12'; } for (i = 0; i < 29; i++) d += 'M26 ' + yuv(38 + i * 38.35) + 'h12M802 ' + yuv(38 + i * 38.35) + 'h12'; s += '<path d="' + d + '" stroke="' + MUR + '" stroke-width="1"/>';
    var P = { gerilim: [196, 402], kesif: [614, 412], bag: [222, 620], ofke: [634, 634], kendilik: [204, 838], umut: [616, 850] }, r = tohum(3); d = '';
    for (y = 262; y < 920; y += 27) for (x = 60 + (y % 2) * 24; x < 770; x += 74) { var qx = x + r() * 30, qy = y + r() * 12, bos = Object.keys(P).every(function (k) { var dx = qx + 10 - P[k][0], dy = qy - P[k][1]; return Math.abs(dx) > 126 || dy < -142 || dy > 118; }) && (Math.abs(qx - 416) > 96 || qy > 370 && Math.abs(qy - 566) > 56 && Math.abs(qy - 800) > 60); if (bos) d += 'M' + yuv(qx) + ' ' + yuv(qy) + 'q5-6 10 0t10 0'; }
    function dik(y) { return yuv(16 + y * .935); } // deniz bölümü dikeyde biraz sıkışır, alttaki yazılara yer kalır
    s += '<g transform="translate(0 16) scale(1 .935)"><path d="' + d + '" fill="none" stroke="#7d8f94" stroke-width="1.2" stroke-linecap="round"/>';
    s += '<path d="M300 392Q400 330 512 402M604 540Q560 600 470 596T330 600M330 652Q420 690 530 640M640 760Q590 800 520 756T400 712T312 800M306 862Q410 930 512 862" fill="none" stroke="' + MUR + '" stroke-width="2.6" stroke-dasharray="9 8" stroke-linecap="round"/></g>';
    KUMELER.forEach(function (k) { var p = [P[k][0], dik(P[k][1])], ad = DO.adalar.find(function (a) { return a.kume === k; }).ad, w = genis(ad, 18, 650, 'o') + 30, ly = p[1] + 66; s += yer(p[0], p[1], .94, ada(kalem(true, 1.3), k, ek)) + '<path d="M' + yuv(p[0] - w / 2) + ' ' + (ly - 20) + 'h' + yuv(w) + 'l-7 14l7 14h-' + yuv(w) + 'l7-14z" fill="#fff" stroke="' + MUR + '" stroke-width="1.5" stroke-linejoin="round"/>'; yazi(Y, ad, p[0], ly, { b: 18, k: 650, f: 'o', h: 'middle' }); });
    s += balina(K, .72, 414, dik(526)) + kayik(K, .8, 410, dik(744)) + kus(K, .9, 400, 316) + kus(K, .65, 436, 298);
    // Pusula
    s += '<g transform="translate(414 ' + dik(872) + ')">'; for (i = 0; i < 8; i++) s += '<g transform="rotate(' + i * 45 + ')"><path d="M0 0L-5-9L0-' + (i % 2 ? 19 : 31) + 'z" fill="#fff" stroke="' + MUR + '" stroke-width="1.2"/><path d="M0 0L5-9L0-' + (i % 2 ? 19 : 31) + 'z" fill="' + MUR + '" stroke="' + MUR + '" stroke-width="1.2"/></g>'; s += '</g>';
    // Başlık kurdelesi ve alt açıklık
    s += '<path d="M96 76L60 88L84 122L60 158L96 150zM744 76L780 88L756 122L780 158L744 150z" fill="#fff" stroke="' + MUR + '" stroke-width="2" stroke-linejoin="round"/><path d="M96 60H744V160H96z" fill="#fff" stroke="' + MUR + '" stroke-width="2.4"/><path d="M103 67H737V153H103z" fill="none" stroke="' + MUR + '" stroke-width="1"/>';
    baslik(Y, v, 420, 141, 90, MUR, { h: 'middle', alt: 56, b: v.soz === 2 ? 22 : 26, r: MUR, en: 690 });
    s += '<path d="M38 922H802V1150H38z" fill="#fff"/><path d="M38 922H802" stroke="' + MUR + '" stroke-width="1.6"/>';
    yazi(Y, PROJE, 420, 943, { b: 16, k: 500, f: 'o', h: 'middle', en: 690, ara: 20, denge: true });
    s += adimSutun(kalem(true, 1.5), Y, 44, 796, 995, MUR, '#3b4d53', MUR, true) + kunye(K, Y, v, 60, 780, 1106, MUR, '#4b5c62'); yazi(Y, DIPNOT, 814, 1177, { b: 10, r: '#4b5c62', h: 'end' }); return s;
  } }
};
function afis(tur, v) { var Y = [], ek = '-' + (++afis.no), c = TASARIM[tur].ciz(v, Y, ek); return { cizim: dizgeler(ek) + c, yazi: Y }; }
afis.no = 0;
function svgMetni(c, ekle) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + EN + ' ' + BOY + '" ' + (ekle || '') + '>' + c + '</svg>'; }
function yaziSvg(Y) { return Y.map(function (y) { return '<text x="' + yuv(y.x) + '" y="' + yuv(y.y) + '" font-size="' + y.b + '" font-weight="' + y.k + '" font-family="' + AILE[y.f] + '" fill="' + y.r + '" text-anchor="' + y.h + '">' + kacis(y.t) + '</text>'; }).join(''); }

/* ---------- Kapak: panoda iki afiş ve boya kalemleri ---------- */
var KAPAK = (function () {
  var K = kalem(false), C = kalem(true, 2.2), e = '-kp', s = '<svg viewBox="0 0 320 180">' + dizgeler(e) + '<rect width="320" height="180" fill="#c79a66"/>', r = tohum(4), i, d = '';
  for (i = 0; i < 150; i++) d += 'M' + yuv(r() * 320) + ' ' + yuv(r() * 180) + 'h2'; s += '<path d="' + d + '" stroke="#a87b48" stroke-width="1.6" stroke-linecap="round"/><path d="M0 0H320V9H0zM0 171H320V180H0z" fill="#7a5236"/><path d="M0 9H320V12H0z" fill="#5f3f29" opacity=".5"/>';
  function satir(x, y, w, f) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="3" rx="1.5" fill="' + f + '"/>'; }
  s += '<g transform="translate(196 26) rotate(5)"><path d="M3 4H92V132H3z" fill="#5f3f29" opacity=".35"/><path d="M0 0H89V126H0z" fill="#fff"/><path d="M4 4H85V122H4z" fill="none" stroke="#1f3238" stroke-width=".8"/><rect x="18" y="10" width="53" height="9" rx="2" fill="#1f3238"/>' + yer(26, 50, .19, ada(C, 'gerilim', e)) + yer(63, 52, .19, ada(K, 'kesif', e)) + yer(26, 86, .19, ada(K, 'umut', e)) + yer(63, 88, .19, ada(C, 'bag', e)) + '<path d="M36 60Q46 64 53 60M52 72Q44 78 38 84" stroke="#1f3238" stroke-width="1" stroke-dasharray="2.4 2.4" fill="none"/>' + satir(14, 107, 60, '#9aa8aa') + satir(14, 113, 42, '#9aa8aa') + '<circle cx="44" cy="3" r="4.5" fill="#1f6b52"/><circle cx="42.600" cy="1.600" r="1.400" fill="#bfe0d0"/></g>';
  s += '<g transform="translate(62 17) rotate(-3)"><path d="M4 5H108V151H4z" fill="#5f3f29" opacity=".38"/><path d="M0 0H104V146H0z" fill="#174854"/><path d="M0 60Q50 50 104 64V112H0z" fill="#3d7a83"/><path d="M0 92Q50 82 104 94V112H0z" fill="#d9a586"/><circle cx="90" cy="14" r="7" fill="#f8e6bd"/><rect x="22" y="12" width="54" height="10" rx="2.500" fill="#fdf1d6"/>' + satir(30, 27, 38, '#e9cfa6') + yer(52, 76, .19, kitapAda(K, e)) + yer(19, 54, .135, ada(K, 'kesif', e)) + yer(85, 54, .135, ada(K, 'gerilim', e)) + yer(17, 90, .135, ada(K, 'bag', e)) + yer(87, 90, .135, ada(K, 'ofke', e)) + '<path d="M4 112H100V146H4z" fill="#fdf5e4"/>' + satir(12, 117, 74, '#8a8a70') + [0, 1, 2, 3, 4].map(function (i) { return yer(16 + i * 18, 131, .22, simge(K, i)); }).join('') + '<circle cx="52" cy="3" r="5" fill="#c2452f"/><circle cx="50.400" cy="1.400" r="1.600" fill="#f5b8a8"/></g>';
  [['#e0713a', 14, 170, -62], ['#2fae94', 26, 176, -50], ['#e0a32c', 306, 172, -118]].forEach(function (k) { s += '<g transform="translate(' + k[1] + ' ' + k[2] + ') rotate(' + k[3] + ')"><path d="M0-4H58V4H0z" fill="' + k[0] + '"/><path d="M0 0H58V4H0z" fill="#000" opacity=".18"/><path d="M58-4L70 0L58 4z" fill="#f2dcb8"/><path d="M66-1.400L70 0L66 1.400z" fill="' + k[0] + '"/></g>'; });
  return s + '</svg>';
})();

DO.atolye.ekle({
  id: 'proje-afisi', ad: 'Proje Afişi', oda: 'sinif', ikon: 'image', sure: '2 dk', sira: 6, kapak: KAPAK,
  ozet: 'Okul panosu için projeyi anlatan afişi seç, adını ekle, yazdır.',
  kur: function (kok, a) {
    var el = a.el, kayit = a.yukle({}) || {}, v = { ad: '', sinif: '', okul: '', soz: SOZLER[kayit.soz] ? +kayit.soz : 0 }, tur = TASARIM[kayit.tur] ? kayit.tur : 'gok', boy = /^(a4|a3|iki)$/.test(kayit.boy) ? kayit.boy : 'a4', yakin = false, son = null;
    function sakla() { a.kaydet({ tur: tur, soz: v.soz, boy: boy }); } // yalnızca seçimler saklanır; ad, sınıf, okul saklanmaz
    var BOYLAR = [['a4', 'A4', 'Okuldaki yazıcı için'], ['a3', 'A3', 'Kırtasiyede bastırmak için'], ['iki', 'İki A4’ten A3', 'Kenarlarını kes, iki yarıyı yapıştır']];
    var on = el('div', { class: 'pa-onizleme', tabindex: '0', role: 'group', 'aria-label': 'Afiş önizlemesi' }), durum = el('p', { class: 'gizli-metin', role: 'status' });
    var yakinD = el('button', { type: 'button', class: 'dugme sade', 'aria-pressed': 'false', onclick: function () { yakin = !yakin; yakinD.setAttribute('aria-pressed', String(yakin)); yakinD.replaceChildren(yakin ? a.ikon('zoom-out') : a.ikon('zoom-in'), yakin ? 'Tamamını göster' : 'Yakından bak'); on.classList.toggle('pa-yakin', yakin); on.scrollTop = 0; if (yakin) { on.scrollLeft = (on.scrollWidth - on.clientWidth) / 2; on.focus({ preventScroll: true }); } } }, [a.ikon('zoom-in'), 'Yakından bak']);

    function etiket() { return TASARIM[tur].ad + ' tasarımı. Başlık: DUYGU-OKU. ' + SOZLER[v.soz] + ' ' + PROJE + ' Adımlar: ' + ADIMLAR.map(function (x) { return x[0]; }).join(', ') + '. Hazırlayan: ' + (v.ad.trim() || 'boş') + '. Sınıf: ' + (v.sinif.trim() || 'boş') + '. Okul: ' + (v.okul.trim() || 'boş') + '.'; }
    function ciz() { son = afis(tur, v); on.innerHTML = svgMetni(son.cizim + yaziSvg(son.yazi), 'role="img"'); on.firstChild.setAttribute('aria-label', etiket()); }
    function kucukler() { Object.keys(TASARIM).forEach(function (k) { var p = afis(k, { ad: '', sinif: '', okul: '', soz: v.soz }); kok.querySelector('.pa-mini-' + k).innerHTML = svgMetni(p.cizim + yaziSvg(p.yazi), 'aria-hidden="true"'); }); }

    /* Seçenekler */
    function secenek(ad, baslik, sinif, liste, secili, degis) {
      return el('fieldset', { class: 'pa-grup ' + sinif }, [el('legend', {}, baslik)].concat(liste.map(function (s) { return el('label', {}, [el('input', { type: 'radio', name: 'pa-' + ad, value: s[0], checked: s[0] === secili, onchange: function () { degis(s[0]); } }), s[3] || null, el('span', {}, [el('strong', {}, s[1]), s[2] ? el('small', {}, s[2]) : null])]); })));
    }
    var tasarimlar = secenek('t', 'Tasarım', 'pa-tasarim', Object.keys(TASARIM).map(function (k) { return [k, TASARIM[k].ad, TASARIM[k].acik, el('span', { class: 'pa-mini pa-mini-' + k })]; }), tur, function (k) { tur = k; sakla(); ciz(); durum.textContent = TASARIM[k].ad + ' seçildi.'; });
    var sozler = secenek('s', 'Başlığın altındaki cümle', 'pa-soz', SOZLER.map(function (s, i) { return [String(i), s]; }), String(v.soz), function (i) { v.soz = +i; sakla(); ciz(); kucukler(); durum.textContent = 'Afişin cümlesi değişti.'; });
    var boylar = secenek('b', 'Kâğıt', 'pa-boy', BOYLAR, boy, function (k) { boy = k; sakla(); durum.textContent = 'Kâğıt: ' + BOYLAR.find(function (b) { return b[0] === k; })[1] + '.'; });
    var bekle = 0;
    function alan(k, ad, uzun, ipucu) { var g = el('input', { type: 'text', class: 'alan', id: 'pa-a-' + k, maxlength: uzun, autocomplete: 'off', placeholder: ipucu, oninput: function () { v[k] = g.value; clearTimeout(bekle); bekle = a.sonra(function () { ciz(); durum.textContent = g.value.trim() ? ad.replace(/[ıiu]n$/, '') + ' afişe yazıldı: ' + g.value.trim() : 'Bu alan boş, afişte elle yazmak için çizgi var.'; }, 400); } }); return el('div', { class: 'pa-alan pa-alan-' + k }, [el('label', { for: 'pa-a-' + k }, ad), g]); }
    var bilgiler = el('div', { class: 'pa-bilgi', role: 'group', 'aria-label': 'Afişe yazılacak bilgiler' }, [alan('ad', 'Adın', 48, 'İstersen yalnızca ilk adın'), alan('sinif', 'Sınıfın', 12, 'Örnek: 7-B'), alan('okul', 'Okulun', 70, 'Okulun adı'), el('p', { class: 'kucuk soluk' }, 'Yazdıkların kaydedilmez, buradan çıkınca silinir. Boş bıraktığın yere afişte elle yazman için çizgi çıkar.')]);

    /* Yazdırma: kâğıt boyu yalnızca yazdırırken geçerli bir @page ile verilir */
    function yazdir() {
      clearTimeout(bekle); ciz(); function tam() { var p = afis(tur, v); return svgMetni(p.cizim + yaziSvg(p.yazi)); } // her kopyanın svg kimlikleri ayrı olmalı, yoksa gizlenen önizlemenin renk geçişlerini arar
      var d = el('div', { class: 'at-proje-afisi pa-baski pa-' + boy }), st = el('style', {}, '@media print{@page{size:' + (boy === 'a3' ? 'A3 portrait' : boy === 'iki' ? 'A4 landscape' : 'A4 portrait') + ';margin:0}}');
      d.innerHTML = boy === 'iki' ? '<div class="pa-yari"><div>' + tam() + '</div></div><div class="pa-yari pa-alt"><div>' + tam() + '</div></div>' : tam();
      function bit() { st.remove(); removeEventListener('afterprint', bit); } document.head.append(st); addEventListener('afterprint', bit); a.kapaninca(bit);
      yaziHazir().then(function () { a.yazdir(d); bitir(); });
    }
    function yaziHazir() { var o = 'DUYGU öğrenci İıŞşĞğ'; return document.fonts && document.fonts.load ? Promise.all(['700 40px Literata', '500 20px Literata', '600 16px Lexend', '400 16px Lexend'].map(function (f) { return document.fonts.load(f, o); })).catch(function () { }) : Promise.resolve(); }
    /* Resim: önce çizim, üstüne yazılar */
    function resim() {
      clearTimeout(bekle); ciz(); var W = boy === 'a4' ? 1680 : 2520, H = Math.round(W * BOY / EN), k = W / EN, i = new Image(), p = son; resimD.disabled = true;
      i.onerror = function () { resimD.disabled = false; a.bildir('Resim hazırlanamadı.'); };
      i.onload = function () { yaziHazir().then(function () {
        var c = el('canvas', { width: W, height: H }), g = c.getContext('2d'); g.drawImage(i, 0, 0, W, H); g.setTransform(k, 0, 0, k, 0, 0);
        p.yazi.forEach(function (y) { g.font = y.k + ' ' + y.b + 'px ' + AILE[y.f]; g.fillStyle = y.r; g.textAlign = y.h === 'middle' ? 'center' : y.h === 'end' ? 'right' : 'left'; g.fillText(y.t, y.x, y.y); });
        a.png(c, 'duygu-oku-afis'); resimD.disabled = false; bitir();
      }); };
      i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgMetni(p.cizim, 'width="' + W + '" height="' + H + '"'));
    }
    function bitir() {
      var bos = !(v.ad.trim() && v.sinif.trim() && v.okul.trim()), m = bos ? 'Boş bıraktığın çizgileri kalemle doldurabilirsin. ' : 'Asmadan önce bir kez daha oku: adın, sınıfın ve okulun doğru yazılmış mı? ';
      if (tur === 'harita') m += 'Haritayı kuru boya ya da keçeli kalemle renklendir; her adaya, sana o duyguyu anımsatan rengi verebilirsin. ';
      if (boy === 'iki') m += 'İki sayfanın beyaz kenarlarını kes, alt yarıyı üst yarının altına hizala ve arkadan bantla. '; else if (boy === 'a3') m += 'Yazıcın A3 basmıyorsa resmi indirip kırtasiyede bastırabilirsin. ';
      a.bitir({ baslik: 'Afişin hazır', metin: m + 'Panoya asmak için öğretmeninden izin almayı unutma. Başka bir tasarım denemek istersen yukarıdaki seçenekler açık.', duygular: ['Gurur', 'Heyecan'] });
    }
    var resimD = el('button', { type: 'button', class: 'dugme ikincil', onclick: resim }, [a.ikon('download'), 'Resim olarak indir']), cerceve = document.documentElement.classList.contains('cercevede');
    if (cerceve) resimD.classList.remove('ikincil'); // başka sayfanın içinde yazdırma çalışmaz, ana eylem indirme olur
    var yazdirD = cerceve ? null : el('button', { type: 'button', class: 'dugme', onclick: yazdir }, [a.ikon('printer'), 'Yazdır']);

    kok.append(el('p', { class: 'giris' }, 'Üç adımda afişin hazır: bir tasarım seç, adını ve okulunu yaz, sonra yazdır ya da resim olarak indir. Afişteki cümleler projenin kendi metninden gelir.'),
      el('div', { class: 'pa-duzen' }, [tasarimlar, el('div', { class: 'pa-sag' }, [on, yakinD]), el('div', { class: 'pa-ayar' }, [bilgiler, sozler, boylar, el('div', { class: 'at-dugmeler' }, [yazdirD, resimD])])]), durum);
    ['ad', 'sinif', 'okul'].forEach(function (k) { a.guvenli(kok.querySelector('#pa-a-' + k)); });
    ciz(); kucukler(); yaziHazir().then(function () { if (kok.isConnected) { ciz(); kucukler(); } });
    return function () { v.ad = v.sinif = v.okul = ''; };
  }
});
