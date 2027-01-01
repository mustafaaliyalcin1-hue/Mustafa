// DUYGU BAHÇESİ: duygu defterindeki sözcükler terasta bitki olur. Defter tek kaynaktır; burada yalnızca bahçenin adı saklanır.

/* ---------- Çizim yardımcıları (bitkinin kökü 0,0; yukarısı eksi; boy en çok 92) ---------- */
var Y1 = '#3f7d4a', Y2 = '#6aa653', Y3 = '#2c5d3e', Y4 = '#9cc765';
function yol(d, dolgu, ek) { return '<path d="' + d + '" fill="' + dolgu + '"' + (ek ? ' ' + ek : '') + '/>'; }
function cizgi(d, k, renk) { return '<path d="' + d + '" fill="none" stroke="' + renk + '" stroke-width="' + k + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
function top(x, y, r, dolgu) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + dolgu + '"/>'; }
function tekrar(n, f) { var s = ''; for (var i = 0; i < n; i++) s += f(i); return s; }
function yuv(n) { return Math.round(n * 10) / 10; }
// Yaprak: (x,y) noktasından verilen açıya uzanır (0 sağ, -90 yukarı)
function yaprak(x, y, boy, aci, en, dolgu) {
  return yol('M0 0C' + yuv(boy * .25) + ' ' + -en + ' ' + yuv(boy * .75) + ' ' + yuv(-en * .8) + ' ' + boy + ' 0C' + yuv(boy * .75) + ' ' + yuv(en * .6) + ' ' + yuv(boy * .25) + ' ' + yuv(en * .7) + ' 0 0z', dolgu, 'transform="translate(' + x + ' ' + y + ') rotate(' + aci + ')"');
}
function tac(x, y, n, uz, en, dolgu, kay) { // çevreye dizilmiş taç yapraklar
  return tekrar(n, function (i) { return '<ellipse cx="' + x + '" cy="' + yuv(y - uz * .62) + '" rx="' + en + '" ry="' + yuv(uz * .42) + '" fill="' + dolgu + '" transform="rotate(' + yuv(i * 360 / n + (kay || 0)) + ' ' + x + ' ' + y + ')"/>'; });
}
function kutup(x, y, r, derece) { var a = derece * Math.PI / 180; return [yuv(x + Math.cos(a) * r), yuv(y + Math.sin(a) * r)]; }
function papatya(x, y, r) { return tac(x, y, 11, r, r * .2, '#f0a91e', 16) + tac(x, y, 11, r, r * .22, '#ffd34d') + top(x, y, r * .36, '#8a5220') + top(x - r * .08, y - r * .08, r * .2, '#a96a2c'); }

/* ---------- 22 duygu, 22 hayalî bitki: [bahçedeki adı, huyu, can suyu soruları, çizim] ---------- */
var BITKI = {
  'Kaygı': ['Yumakotu', 'Dalları birbirine dolanır. Bir ucu bulununca yumak yavaş yavaş gevşer.',
    ['Kafandaki yumağın ucunu bulsan, ilk hangi düşünce çıkardı?', 'Okuduğun bir öyküde kim bir şey olacak diye endişelenmişti? Neyi bekliyordu?'], function () {
      return cizgi('M0 0C-7-14 7-24 1-40', 4, Y3) + yaprak(-1, -12, 22, -160, 6, Y1) + yaprak(1, -20, 20, -24, 6, Y2) +
        cizgi('M1-40C-30-40-32-82-4-87C24-91 34-56 12-46C-10-37-26-62-8-74C8-83 22-66 10-57C0-51-9-60-2-66', 3.6, '#3d7f8f') +
        cizgi('M1-40C26-34 38-62 20-78C4-92-24-80-24-62C-24-48-6-42 6-52', 2.6, '#6fb0b5') + cizgi('M-24-62C-34-60-38-70-31-75M20-78C26-88 36-84 35-76', 2.4, '#3d7f8f') +
        top(-31, -76, 4, '#8fc1ee') + top(35, -75, 4, '#8fc1ee') + top(6, -52, 3.4, '#5b97d6') + top(-2, -66, 3, '#8fc1ee'); }],
  'Tedirginlik': ['Titrekkulak', 'En hafif esintide yapraklarını kısar. Ortalık durulunca bir bir açar.',
    ['Yeni girdiğin bir yerde seni en çok ne rahatlatır?', 'Bir kahraman kapının önünde duraklarsa sence aklından neler geçiyordur?'], function () {
      function dal(x, y, aci, n, acik) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + aci + ')">' + cizgi('M0 0Q' + n * 4 + '-5 ' + n * 8 + ' 0', 2.2, Y1) + tekrar(n, function (i) { var u = 6 + i * 8, h = -Math.sin(u / (n * 8) * 3.1) * 2.5; return yaprak(u, yuv(h), 13 - i, acik ? -62 : -28, 3.4, i % 2 ? Y2 : Y4) + yaprak(u, yuv(h), 13 - i, acik ? 62 : 28, 3.4, i % 2 ? Y2 : Y1); }) + '</g>'; }
      return cizgi('M0 0C2-22-4-40 6-62', 3.4, Y3) + dal(1, -18, -158, 4, true) + dal(0, -26, -28, 4, false) + dal(1, -42, -140, 4, false) + dal(4, -52, -50, 3, false) + cizgi('M6-62C8-70 6-74 9-78', 2.4, Y3) +
        tekrar(18, function (i) { var k = kutup(9, -80, 11, i * 20); return cizgi('M9-80L' + k[0] + ' ' + k[1], 1.5, i % 2 ? '#7fb2ea' : '#b7d6f6'); }) + top(9, -80, 4, '#4f8fd6'); }],
  'Kararsızlık': ['İkiyol', 'Tek gövdeden iki ayrı çiçek verir. Hangisini büyüteceğine karar vermesi zaman alır.',
    ['Son zamanlarda iki şey arasında kaldığın oldu mu? İkisinde de sevdiğin neydi?', 'Bir öyküde kahraman öbür yolu seçseydi ne değişirdi?'], function () {
      return cizgi('M0 0C1-14-1-22 0-32', 4.4, Y3) + cizgi('M0-32C-4-46-20-46-22-64M0-32C4-46 20-44 22-58', 3.4, Y1) + yaprak(0, -10, 22, -156, 6, Y2) + yaprak(0, -14, 22, -22, 6, Y1) + yaprak(-13, -47, 14, -172, 4, Y2) + yaprak(13, -46, 14, -6, 4, Y1) +
        tac(-22, -70, 6, 19, 6.4, '#4f8fd6') + tac(-22, -70, 6, 12, 4, '#a9cdf5', 30) + top(-22, -70, 4, '#f6e6a8') +
        yol('M22-84l5 12 13-1-9 10 6 12-13-5-10 8 1-13-11-7 13-3z', '#f2b134') + yol('M22-76l3 8 8 0-6 5 3 8-7-4-7 4 1-8-6-4 8-1z', '#ffe08a') + top(23, -64, 3, '#c26d1c') +
        cizgi('M0-32V-44', 2.4, Y1) + yol('M0-54C5-49 4-43 0-42C-4-43-5-49 0-54z', Y4); }],
  'Öfke': ['Kordiken', 'Çiçeği alev gibidir, dikenleri kendini korumak içindir. Sınırına basılınca belli eder.',
    ['Öfkenin altında bazen başka bir duygu da durur. Seninkinin altında ne olabilir?', 'En son kızdığında, karşındakinin bilmesini istediğin şey neydi?'], function () {
      return cizgi('M0 0C-3-14 3-24 0-40', 5, '#4c6a35') + yol('M-2-10l-9-5 9-2zM2-18l9-6-9-1zM-1-27l-9-5 9-2z', '#38502a') +
        yol('M0-4L-14-8L-18-17L-22-14L-34-24C-32-10-18 0 0 0zM0-4L13-9L18-18L22-14L33-26C32-11 18 0 0 0z', '#5f8040') +
        yol('M0-92C15-78 27-68 23-50C20-38 10-33 0-33C-10-33-20-38-23-50C-26-62-14-68-15-82C-7-79-1-83 0-92z', '#c93a26') + yol('M2-78C12-67 18-60 15-48C13-39 7-35 0-35C-8-35-14-40-15-49C-16-58-7-61-7-70C-2-68 1-72 2-78z', '#f0742c') + yol('M1-62C7-55 9-50 7-44C5-38 2-37 0-37C-4-37-7-40-7-45C-7-51-1-54 1-62z', '#ffd05c') +
        yol('M-15-37C-7-27 7-27 15-37L9-29L4-34L0-27L-4-34L-9-29z', '#4c6a35'); }],
  'Yalnızlık': ['Ayçanı', 'Tek başına açar. Çevresi karardıkça daha kolay görünür.',
    ['Tek başına olmak ile yalnız hissetmek sence nerede ayrılır?', 'Yalnız kalan bir öykü kişisine bir cümle yazsan ne yazardın?'], function () {
      return yaprak(-10, 0, 52, -112, 7, Y1) + yaprak(-8, 0, 38, -52, 6, Y3) + cizgi('M-10 0C-14-42-10-90 12-88C22-87 24-79 23-73', 3.2, Y3) + yol('M23-76C35-73 32-58 39-49L31-52L23-45L15-52L7-49C14-58 11-73 23-76z', '#e9e6f6') + yol('M23-76C35-73 32-58 39-49L31-52L23-45C27-56 27-68 23-76z', '#c3bfe2') + cizgi('M23-48V-42', 1.8, '#d8a94a') + top(23, -40, 2.6, '#f0c75e') + yol('M17-75q6-6 12 0-6 5-12 0z', Y1); }],
  'Özlem': ['Uzakbakan', 'Başını hep aynı yöne eğer, tohumlarını rüzgârla uzağa yollar.',
    ['Özlediğin bir yerin kokusu ya da sesi aklında mı?', 'Uzaktaki birine tek bir şey gösterebilsen neyi seçerdin?'], function () {
      function tohum(x, y, a) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ')">' + cizgi('M0 0V-9M0-9l-4-5M0-9l4-5M0-9V-15', 1.2, '#f7f2e4') + top(0, 1, 1.5, '#7b5a34') + '</g>'; }
      return yaprak(-8, 0, 30, -150, 6, Y1) + yaprak(-6, 0, 28, -24, 6, Y2) + yaprak(-8, 0, 22, -118, 5, Y3) + cizgi('M-8 0C-16-28-16-48-6-60', 3.2, '#7c9a5a') + top(-5, -63, 19, '#8fa9a2') +
        tekrar(20, function (i) { var a = i * 18 - 90, k = kutup(-5, -63, 21, a); if (a > -40 && a < 50) return ''; return cizgi('M-5-63L' + k[0] + ' ' + k[1], 1.1, '#fbf7ea') + top(k[0], k[1], 2, '#fbf7ea'); }) +
        tekrar(12, function (i) { var k = kutup(-5, -63, 12, i * 30); return top(k[0], k[1], 1.7, '#fbf7ea'); }) + top(-5, -63, 5, '#9a7440') + tohum(22, -62, 62) + tohum(32, -78, 48) + tohum(24, -44, 78); }],
  'Üzüntü': ['Damlasöğüt', 'Yaprakları damla biçimindedir. Gölgesi geniştir, altında oturup beklenebilir.',
    ['Üzgünken yanındakinin konuşmasını mı, sessizce oturmasını mı istersin?', 'Bir öyküde içini burkan bir sahne hatırlıyor musun? Orada ne kaybolmuştu?'], function () {
      var dal = [[-32, -20, '#4d8d8a'], [-22, -10, '#6aaaa3'], [-11, -24, '#4d8d8a'], [12, -20, '#6aaaa3'], [23, -9, '#4d8d8a'], [33, -23, '#6aaaa3']];
      return yol('M-5 0C-2-20-7-40-3-66L4-66C3-42 1-22 6 0z', '#7a5a3c') + cizgi('M0-62C-8-76-22-74-28-64M1-62C9-76 22-74 29-64', 3, '#7a5a3c') + yol('M-36-58C-36-80-14-92 1-91C20-91 37-78 36-57C28-68 18-62 12-68C4-60-4-60-11-68C-18-61-28-66-36-58z', '#3f7f7d') +
        dal.map(function (d) { return cizgi('M' + d[0] + '-64Q' + (d[0] * 1.08).toFixed(1) + ' ' + (d[1] - 22) + ' ' + d[0] + ' ' + (d[1] - 5), 1.8, '#3f7f7d') + tekrar(5, function (i) { var y = -62 + i * (d[1] + 60) / 4.4, x = d[0] + (i % 2 ? 2.6 : -2.6); return yol('M' + yuv(x) + ' ' + yuv(y) + 'q5 8 0 11q-5-3 0-11z', i % 2 ? d[2] : '#8cc3c4'); }) + yol('M' + d[0] + ' ' + (d[1] - 6) + 'q5.5 9 0 11.5q-5.5-2.5 0-11.5z', '#7db7e0'); }).join(''); }],
  'Şefkat': ['Kucakyaprak', 'İki geniş yaprağını küçük bir filizin çevresine sarar, ona yer açar.',
    ['Birinin sana nazik davrandığı küçük bir an hangisiydi?', 'Zorlandığın bir gün kendine arkadaşın gibi seslensen ne derdin?'], function () {
      return yol('M0 0C-34-2-46-36-30-74C-24-52-6-40 0-12z', Y3) + yol('M0 0C34-2 46-36 30-74C24-52 6-40 0-12z', Y1) + cizgi('M0-3C0-20 1-30 0-42', 2.8, Y4) + yaprak(0, -30, 13, -160, 4, Y4) + yaprak(0, -33, 13, -20, 4, Y4) +
        tac(0, -50, 5, 12, 4.6, '#f2a0b9') + top(0, -50, 3.4, '#ffe3a0') + yol('M0 0C-26 2-40-16-37-40C-28-20-10-22 0-6z', Y2) + yol('M0 0C26 2 40-16 37-40C28-20 10-22 0-6z', '#7fb761') + cizgi('M-3-3C-18-6-29-16-34-30M3-3C18-6 29-16 34-30', 1.2, '#d3e8a8'); }],
  'Merak': ['Soruotu', 'Ucu soru işareti gibi kıvrılır. Her sabah başka bir yana bakar.',
    ['Bugün cevabını bilmediğin hangi soru aklına takıldı?', 'Bir öykü kişisine tek bir soru sorabilsen ne sorardın?'], function () {
      return cizgi('M-3 0C-14-10-24-18-23-32C-22-42-10-41-11-33C-12-29-17-30-16-34', 3, Y2) + cizgi('M3 0C14-6 22-14 23-24C23-33 12-33 13-26C14-22 18-23 18-26', 2.8, Y2) +
        cizgi('M0 0C3-16-3-28 4-40C10-49 25-56 21-73C17-90-9-92-15-76C-18-66-6-60-1-67C2-72-4-76-7-72', 4.6, Y1) + yaprak(1, -14, 13, -170, 3.6, Y2) + yaprak(0, -22, 13, -14, 3.6, Y4) + yaprak(1, -32, 12, -176, 3.4, Y2) + yaprak(8, -46, 12, 14, 3.4, Y4) + yaprak(19, -60, 12, 8, 3.4, Y2) + yaprak(19, -79, 11, -34, 3.2, Y4) + yaprak(5, -87, 11, -72, 3.2, Y2) + yaprak(-9, -84, 11, -128, 3.2, Y4) + top(-7, -71, 4, '#f2b134') + top(-15, -34, 2.6, '#f2b134') + top(17.5, -25, 2.6, '#f2b134'); }],
  'Heyecan': ['Kıpırtotu', 'Çiçek tozları durduğu yerde zıplar. Rüzgâr çıkmadan sallanmaya başlar.',
    ['Heyecanlandığında bunu bedeninin neresinde fark edersin?', 'Yakında olmasını beklediğin küçük bir şey var mı?'], function () {
      var r = ['#f2662f', '#ffc53a', '#e84f7d'];
      return cizgi('M0 0C4-16-4-32 0-56', 3.6, Y1) + yaprak(0, -6, 32, -142, 5, Y2) + yaprak(0, -6, 32, -38, 5, Y1) + yaprak(0, -20, 20, -152, 4, Y1) + yaprak(0, -24, 20, -28, 4, Y2) +
        tekrar(18, function (i) { var u = [30, 19, 25][i % 3], k = kutup(0, -61, u, i * 20 - 90); return cizgi('M0-61L' + k[0] + ' ' + k[1], 1.7, r[i % 3]) + top(k[0], k[1], [3.6, 3, 2.7][i % 3], r[(i + 1) % 3]); }) + top(0, -61, 6.5, '#e84f7d') + top(0, -61, 3.4, '#ffe08a'); }],
  'Hayret': ['Açıverdi', 'Günlerce kapalı durur, sonra hiç beklenmedik bir anda kocaman açar.',
    ['Bu hafta seni şaşırtan küçük bir ayrıntı neydi?', 'Bir öyküde hiç beklemediğin yer neresiydi? Öncesinde bir ipucu var mıydı?'], function () {
      return cizgi('M0 0C-3-10 3-18 0-32', 5, Y3) + yaprak(0, -4, 36, -166, 8, Y1) + yaprak(0, -4, 36, -14, 8, Y2) + tac(0, -58, 8, 36, 10.5, '#d9571f', 22.5) + tac(0, -58, 8, 33, 9.5, '#f79a34') + tekrar(8, function (i) { var k = kutup(0, -58, 25, i * 45 - 90), m = kutup(0, -58, 13, i * 45 - 90); return cizgi('M' + m[0] + ' ' + m[1] + 'L' + k[0] + ' ' + k[1], 1.3, '#c9601a'); }) +
        top(0, -58, 12, '#fff0c4') + top(0, -58, 7.5, '#7a3a1c') + tekrar(10, function (i) { var k = kutup(0, -58, 10, i * 36); return top(k[0], k[1], 1.3, '#d9571f'); }); }],
  'Utanç': ['Alyanak', 'Çiçeğini yaprağının arkasına saklar. Bakışlar çekilince yavaşça uzanır.',
    ['Utandığın bir anı bugün bir arkadaşın yaşasa ona ne söylerdin?', 'Kızaran bir öykü kişisi sence neyin görülmesini istemiyordur?'], function () {
      return cizgi('M2 0C6-20 4-34 9-48', 3.4, Y3) + yaprak(4, -4, 26, -18, 6, Y1) + tac(12, -62, 7, 25, 8, '#ee8fb0') + tac(12, -62, 7, 17, 5.5, '#f9c4d4', 25) + top(12, -62, 5.5, '#ffe3a0') + top(4, -56, 3, '#e4648f') + top(21, -56, 3, '#e4648f') +
        yol('M0 0C-32-10-44-48-20-82C2-74 20-44 0 0z', Y1) + yol('M0 0C-32-10-44-48-20-82C-14-52-10-26 0 0z', Y2) + cizgi('M-1-6C-8-32-14-54-19-76M-7-28L-22-36M-11-44L-25-54M-6-26L5-38M-10-43L1-54', 1.4, '#cfe5a5'); }],
  'Suçluluk': ['Omuzotu', 'Meyvesi ağırdır, sapını eğer. Bir destek değneği bulunca biraz doğrulur.',
    ['Bir hatayı onarmak için atılabilecek en küçük adım ne olurdu?', 'Özür dileyen bir öykü kişisi hatırlıyor musun? Sözü yetmiş miydi, başka bir şey de yapmış mıydı?'], function () {
      return cizgi('M9 1L7-70M7-69L1-79M7-69L15-78', 4, '#9a744a') + cizgi('M-16 0C-24-40-14-80 8-76C22-74 27-64 27-56', 3.8, Y3) + yaprak(-19, -22, 20, -172, 5, Y2) + yaprak(-19, -36, 20, -12, 5, Y1) + yaprak(-16, -56, 19, -160, 5, Y1) + yaprak(-6, -72, 17, -112, 5, Y2) + yaprak(16, -74, 15, -40, 4, Y1) +
        '<ellipse cx="27" cy="-38" rx="14.5" ry="17" fill="#7d4b86"/>' + yol('M27-55C38-53 42-42 40-32C38-24 32-21 27-21C34-30 34-44 27-55z', '#5f3569') + '<ellipse cx="21" cy="-44" rx="3" ry="5.5" fill="#b48abb" transform="rotate(18 21 -44)"/>' + yol('M19-56q8-6 16 0-4 5-8 3-4 2-8-3z', Y1); }],
  'Pişmanlık': ['Geridönen', 'Dalı dönüp başladığı yere bakar. Baktığı yerden yeni bir sürgün verir.',
    ['Bir günü baştan yaşasan hangi anı farklı yapardın?', '“Keşke” diye başlayan bir cümleyi “bir dahaki sefere” ile yeniden kursan nasıl olurdu?'], function () {
      return cizgi('M-12 0C-38-30-26-88 6-86C38-84 40-36 14-26C6-23 2-26 1-31', 3.8, '#5d6f3f') + yaprak(-26, -26, 16, 178, 5, '#8a9a4c') + yaprak(-28, -48, 16, -168, 5, '#b98a43') + yaprak(-22, -68, 16, -140, 5, '#8a9a4c') + yaprak(-6, -84, 15, -108, 5, '#b98a43') + yaprak(14, -84, 15, -62, 5, '#8a9a4c') + yaprak(28, -70, 14, -24, 5, '#b98a43') + yaprak(32, -50, 13, 12, 4.6, '#8a9a4c') +
        yol('M1-30C-6-34-8-42-3-46C4-46 7-38 1-30z', '#a86a8c') + yol('M1-30C-1-36-2-41-3-46C4-46 7-38 1-30z', '#cf93ae') + cizgi('M-2 0C-2-6 0-9 0-13', 2.6, Y4) + yaprak(0, -12, 11, -146, 3.6, Y4) + yaprak(0, -12, 12, -40, 3.8, Y4); }],
  'Kıskançlık': ['Gözucu', 'Yandaki çiçeğin ışığına doğru uzanır. Aslında kendine de ışık arıyordur.',
    ['Birine imrendiğinde, onda olup senin de istediğin şey tam olarak neydi?', 'İki arkadaş birbirini kıskansa öyküyü ikisinin gözünden nasıl anlatırdın?'], function () {
      function goz(x, y, o, a) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + o + ')">' + yol('M-26 0C-14-19 14-19 26 0C14 19-14 19-26 0z', '#a7b93a') + yol('M-19 0C-10-12 10-12 19 0C10 12-10 12-19 0z', '#f3efb8') + top(8, 0, 8.5, '#5d7a2a') + top(9.5, 0, 4.4, '#2b3a1a') + cizgi('M-12-14L-16-22M0-16V-25M12-14L17-22', 2.4, '#7f9430') + '</g>'; }
      return cizgi('M-12 0C-20-24-18-44 0-56M-15-20C-4-24 10-24 18-32', 3.6, Y3) + yaprak(-14, -8, 22, -168, 6, Y1) + yaprak(-17, -30, 20, 176, 5, Y2) + yaprak(-10, -47, 18, -140, 5, Y1) + yaprak(4, -24, 15, 24, 4, Y2) + goz(5, -64, 1, -14) + goz(24, -34, .52, -8); }],
  'Hayal kırıklığı': ['Geçtomurcuk', 'Beklenen tomurcuğu açmadan düşer. Yanında, kimsenin beklemediği bir başkası belirir.',
    ['Beklediğin gibi olmayan bir günde sana ne iyi gelmişti?', 'Bir şeyi ne kadar çok istediğini en çok ne zaman fark edersin?'], function () {
      return cizgi('M-4 0C-12-34-10-80 12-80C24-80 28-68 27-58', 3.6, '#5f7350') + yaprak(-9, -26, 20, 168, 5, '#7d8f63') + yaprak(-8, -46, 20, 30, 5, '#7d8f63') + yaprak(-3, -66, 17, 160, 5, '#8fa07a') +
        yol('M27-60C38-55 37-39 27-31C17-39 16-55 27-60z', '#c98aa2') + yol('M27-60C33-54 33-40 27-31C24-42 24-52 27-60z', '#a9667f') + yol('M19-55q8-9 16 0-3 6-8 2-5 4-8-2z', '#5f7350') + yaprak(18, 1, 13, -12, 4, '#d9a3b6') + yaprak(34, 2, 11, 190, 3.6, '#c98aa2') +
        cizgi('M-6 0C-16-8-22-16-22-28', 2.8, Y2) + yaprak(-19, -14, 13, 176, 4, Y4) + yol('M-22-44C-14-40-15-29-22-27C-29-29-30-40-22-44z', '#f2a0b9') + yol('M-28-31C-26-36-24-34-22-39C-20-34-18-36-16-31C-18-25-26-25-28-31z', Y2); }],
  'Umut': ['Taşyaran', 'İncecik bir filizdir ama taşın çatlağını bulur, oradan ışığa çıkar.',
    ['Şu sıralar “belki olur” dediğin bir şey var mı?', 'Sonu kapalı bir öyküye umutlu bir son cümle yazsan ne yazardın?'], function () {
      return cizgi('M0-8C-5-26 6-36 0-56', 4, Y2) + yol('M-36 3C-40-14-26-25-7-22L-2-12L-7-6L-1 3z', '#8c948f') + yol('M37 3C40-10 28-23 9-21L3-13L7-5L2 3z', '#737c78') + yol('M-31-10C-28-18-18-21-9-20L-6-14C-14-16-24-14-31-10z', '#b3bab4') + yol('M32-9C28-17 19-19 11-18L7-13C16-14 25-13 32-9z', '#9aa29d') +
        yaprak(0, -38, 34, -154, 10, Y2) + yaprak(1, -42, 34, -26, 10, Y4) + cizgi('M-3-39L-25-50M4-44L26-54', 1.2, '#dcefb4') + tac(0, -68, 5, 18, 6.5, '#ffd34d') + top(0, -68, 5, '#fff3c4') + top(0, -68, 2.4, '#d98a1e'); }],
  'Sevinç': ['Gülgüneş', 'Tek başına açmayı sevmez, hep birkaç çiçek birden verir.',
    ['Bugün yüzünü güldüren en küçük şey neydi?', 'Sevincini ilk kiminle paylaşmak istersin?'], function () {
      return cizgi('M0 0C0-24 4-44 3-68M-3 0C-8-16-20-24-21-42M3 0C8-10 22-16 24-34', 3.2, Y1) + yaprak(2, -26, 18, -168, 5, Y2) + yaprak(3, -36, 17, -14, 5, Y1) + yaprak(-12, -20, 15, 176, 4, Y1) + yaprak(16, -14, 15, 10, 4, Y2) + papatya(-21, -47, 17) + papatya(24, -39, 16) + papatya(3, -72, 20); }],
  'Gurur': ['Dikbaş', 'Çiçeklerini aşağıdan yukarıya, basamak basamak açar. Her basamak ayrı bir emektir.',
    ['Uğraşıp da başardığın bir şeyin en zor yeri neresiydi?', 'Başkası fark etmese de senin bildiğin bir emeğin var mı?'], function () {
      var r = ['#6a4ba6', '#7f5cba', '#9471ca', '#aa8ad8', '#c1a7e4', '#d6c4ee'];
      return yaprak(0, 0, 36, -158, 7, Y1) + yaprak(0, 0, 36, -22, 7, Y2) + yaprak(0, 0, 32, -128, 6, Y2) + yaprak(0, 0, 32, -52, 6, Y1) + cizgi('M0 0V-88', 4, Y3) +
        tekrar(6, function (i) { var y = -26 - i * 10.5, g = 14 - i * 1.9, k = 1 - i * .11; return [-1, 0, 1].map(function (s) { return '<g transform="translate(' + yuv(s * g) + ' ' + yuv(y + Math.abs(s) * 3) + ') rotate(' + s * -20 + ') scale(' + k.toFixed(2) + ')">' + yol('M-4-6C-7 2-8 6-8 8L-3 6L0 9L3 6L8 8C8 6 7 2 4-6z', r[i]) + (i < 4 ? top(0, 5, 1.8, '#ffe39a') : '') + '</g>'; }).join(''); }) + top(0, -87, 3.4, Y4) + top(0, -91, 2.2, Y4); }],
  'Rahatlama': ['Uzanotu', 'Toprağa yumuşacık yayılır, acele etmez. Üstüne düşen yağmur bile sessizdir.',
    ['Bir işi bitirdikten sonraki ilk nefes sende nasıl bir his bırakır?', 'Evde ya da okulda omuzlarının gevşediği bir köşe var mı?'], function () {
      function tuy(d, x, y, a) { return cizgi(d, 1.8, '#88a35c') + '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ')">' + yol('M0 0C-7-8-6-22 0-32C6-22 7-8 0 0z', '#e9dcb4') + cizgi('M0-2V-28', 1, '#c9b680') + '</g>'; }
      return tuy('M-6-12C-10-34-14-44-24-52', -23, -51, -44) + tuy('M0-14C0-36 0-46 3-58', 3, -57, 8) + tuy('M7-12C12-30 18-38 27-43', 26, -42, 52) + yol('M-40 2C-42-10-32-17-24-15C-20-25-6-27 0-21C8-28 22-24 25-15C34-17 42-9 40 2z', '#6fa467') + yol('M-40 2C-41-5-36-9-30-9C-24-15-12-15-6-10C2-17 16-15 20-8C30-12 40-7 40 2z', '#8cbd78') +
        [[-28, -7], [-15, -17], [-8, -5], [6, -18], [12, -6], [27, -9], [-20, -1], [22, -1]].map(function (k) { return tac(k[0], k[1], 5, 5, 1.7, '#fdf8ea') + top(k[0], k[1], 1.3, '#efb93c'); }).join(''); }],
  'Minnettarlık': ['Selambaşağı', 'Başakları doldukça eğilir. Suyunu getirene selam verir gibi durur.',
    ['Bugün birinin farkında olmadan yaptığı bir iyilik neydi?', 'Teşekkür etmek isteyip de edemediğin biri aklına geliyor mu?'], function () {
      function basak(x, y, a, o) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + o + ')">' + tekrar(5, function (i) { var u = -i * 6; return yol('M0 ' + u + 'q-8-3-7-11q7 2 7 11z', '#dda532') + yol('M0 ' + u + 'q8-3 7-11q-7 2-7 11z', '#c4871f') + cizgi('M-7 ' + (u - 10) + 'l-4-8M7 ' + (u - 10) + 'l4-8', .9, '#e8c26a'); }) + yol('M0-26q-5-6 0-13q5 7 0 13z', '#efc055') + '</g>'; }
      return cizgi('M-3 0C0-28-4-52-18-60M3 0C0-28 4-50 19-57M0 0C0-26-1-40 1-54M-5 0C-2-24-14-38-28-36M5 0C2-24 14-36 28-33', 2.4, '#b8953f') + yaprak(-3, -4, 26, -160, 5, '#8d9f48') + yaprak(3, -4, 26, -20, 5, '#a9b257') + basak(-18, -60, -62, .82) + basak(19, -57, 64, .82) + basak(-27, -36, -104, .68) + basak(27, -33, 106, .68) + basak(1, -52, 5, .92) +
        yol('M-7-25h14v7h-14z', '#c4513d') + yol('M0-22C-8-32-17-28-15-21C-13-16-6-18 0-22C8-32 17-28 15-21C13-16 6-18 0-22z', '#d9664f') + cizgi('M-1-20L-8-9M1-20L8-10', 3, '#c4513d'); }],
  'Hayranlık': ['Yıldızbakan', 'Küçük çiçekleri tepedeki yıldıza bakar, sonra her biri kendi yolunca büyür.',
    ['Bir arkadaşının en beğendiğin davranışı hangisi?', 'Hayran olduğun kişi o işi öğrenirken nerede zorlanmış olabilir?'], function () {
      function yildiz(x, y, r, c) { var s = ''; for (var i = 0; i < 10; i++) { var k = kutup(x, y, i % 2 ? r * .46 : r, i * 36 - 90); s += (i ? 'L' : 'M') + k[0] + ' ' + k[1]; } return yol(s + 'z', c, 'stroke="' + c + '" stroke-width="' + yuv(r * .18) + '" stroke-linejoin="round"'); }
      return cizgi('M0 0C-3-20 3-30 0-50M0-12C-10-16-22-18-24-34M0-10C10-14 22-14 25-28', 3.2, Y1) + yaprak(0, -4, 24, -166, 6, Y2) + yaprak(0, -4, 24, -14, 6, Y1) + yaprak(0, -34, 15, -164, 4, Y1) + yaprak(0, -36, 15, -16, 4, Y2) +
        yildiz(0, -67, 23, '#e0a11d') + yildiz(0, -67, 14, '#ffd86a') + top(0, -67, 4.5, '#fff6d6') + '<g transform="rotate(24 -24 -38)">' + yildiz(-24, -39, 9, '#7d62bd') + top(-24, -39, 2.6, '#ffe7a3') + '</g><g transform="rotate(-24 25 -32)">' + yildiz(25, -33, 9, '#7d62bd') + top(25, -33, 2.6, '#ffe7a3') + '</g>'; }]
};
// Terastaki sıra: kümeler yan yana durur
// Her bitkinin üçüncü can suyu sorusu (küçük bir adıma ya da fark edişe bakar)
var EKSORU = {
  'Kaygı': 'Endişelendiğin şeyin elinde olan küçük bir parçası var mı? O parça için bugün ne yapabilirsin?', 'Tedirginlik': 'Tedirgin olduğunda yanında kim olsa için rahat eder?',
  'Kararsızlık': 'Karar veremediğinde kime danışırsın? O sana genelde ne sorar?', 'Öfke': 'Kızdığını fark ettiğin anda kendine biraz zaman kazandıran ne olur?',
  'Yalnızlık': 'Yanında olmasa bile seni düşündüğünü bildiğin biri kim?', 'Özlem': 'Özlediğin kişiyle ya da yerle yeniden buluşsan ilk ne yapardın?',
  'Üzüntü': 'Üzüntün biraz hafiflediğinde bunu ilk neyden anlarsın?', 'Şefkat': 'Bugün birine, karşılık beklemeden nasıl küçük bir iyilik yapabilirsin?',
  'Merak': 'Merak ettiğin bir şeyi öğrenmek için ilk kime ya da neye başvurursun?', 'Heyecan': 'Heyecanın fazla geldiğinde seni ne yatıştırır?',
  'Hayret': 'Küçükken çok şaşırdığın, şimdi sıradan gelen bir şey var mı?', 'Utanç': 'Utandığın bir an, üzerinden zaman geçince sana nasıl görünmeye başladı?',
  'Suçluluk': 'Hata yaptığında kendine söylediğin söz, bir arkadaşına söyleyeceğin sözle aynı mı?', 'Pişmanlık': 'Pişman olduğun bir şeyden öğrenip sonradan işine yarayan ne oldu?',
  'Kıskançlık': 'İmrendiğin şeye sen de yaklaşmak istesen ilk küçük adımın ne olurdu?', 'Hayal kırıklığı': 'Olmayan bir şeyin ardından yeniden denemeye değer bulduğun ne var?',
  'Umut': 'Umudunu canlı tutan küçük bir işaret gördün mü? Neydi?', 'Sevinç': 'Sevindiğin bir anı biraz daha uzatmak için ne yaparsın?',
  'Gurur': 'Bir yıl önce yapamayıp bugün yapabildiğin bir şey ne?', 'Rahatlama': 'İçin rahatladığında nefesinde ya da omuzlarında ne değişir?',
  'Minnettarlık': 'Hep orada olduğu için fark etmediğin ama olmasa arayacağın bir şey ne?', 'Hayranlık': 'Hayran olduğun birinden kendine örnek almak istediğin tek bir alışkanlık ne olurdu?'
};
Object.keys(EKSORU).forEach(function (k) { BITKI[k][2].push(EKSORU[k]); });
var SIRA = ['Kaygı', 'Tedirginlik', 'Kararsızlık', 'Merak', 'Heyecan', 'Hayret', 'Yalnızlık', 'Özlem', 'Üzüntü', 'Şefkat', 'Öfke', 'Utanç', 'Suçluluk', 'Pişmanlık', 'Kıskançlık', 'Hayal kırıklığı', 'Umut', 'Sevinç', 'Gurur', 'Rahatlama', 'Minnettarlık', 'Hayranlık'];
var KAYNAK = { 'atölye': 'Atölyeden eklenmiş.', bahce: 'Bu bahçede ekilmiş.', oyun: 'Duygu Dedektifi’nden eklenmiş.', evren: 'Duygu ağacından eklenmiş.', 'sözlük': 'Sözlükten eklenmiş.', elle: 'Defterine elle yazılmış.', okuma: 'Okurken eklenmiş.' };
// Örnek bahçe: [sözcük, kaç gün önce, kaynak]; deftere hiç yazılmaz
var ORNEK = [['Merak', 26, 'okuma'], ['Umut', 21, 'sözlük'], ['Üzüntü', 17, 'okuma'], ['Kaygı', 14, 'elle'], ['Sevinç', 11, 'atölye'], ['Yalnızlık', 9, 'okuma'], ['Öfke', 6, 'oyun'], ['Gurur', 4, 'elle'], ['Şefkat', 2, 'atölye'], ['Rahatlama', 2, 'elle'], ['Hayret', 0, 'okuma']];

/* ---------- Bahçenin konukları: [ad, vakit, söz, çizim] ---------- */
var KONUK = [
  ['Kelebek', 'gunduz', 'Kelebek bir süre havada asılı kalıyor, sonra en yakın yaprağa konuyor. Acelesi yok.', function () { return '<g transform="rotate(14 0 -14)">' + yol('M0-14C-10-30-22-26-18-15C-24-6-10 0 0-12z', '#e8862e') + yol('M0-14C10-30 22-26 18-15C24-6 10 0 0-12z', '#f2a13d') + top(-12, -19, 2.4, '#fff0c4') + top(12, -19, 2.4, '#fff0c4') + top(-11, -8, 1.8, '#5b2f1a') + top(11, -8, 1.8, '#5b2f1a') + cizgi('M0-20V-5', 3, '#3b2a22') + cizgi('M0-20L-5-28M0-20L5-28', 1.2, '#3b2a22') + '</g>'; }],
  ['Uğur böceği', 'gunduz', 'Uğur böceği duvarın kenarını baştan sona yürüyor. Yolunu şaşırınca geri dönüyor, bunu dert etmiyor.', function () { return cizgi('M-7 0V-4M0 0V-4M7 0V-4M13-9l5-5M13-7l6-2', 1.6, '#2a2422') + top(11, -6, 5, '#2a2422') + yol('M-13-2C-13-19 11-19 11-2z', '#d13a2b') + cizgi('M-1-14V-2', 1.4, '#2a2422') + top(-7, -7, 2.2, '#2a2422') + top(5, -7, 2.2, '#2a2422') + top(-3, -12, 1.7, '#2a2422') + top(12.5, -8, 1.2, '#fff'); }],
  ['Serçe', 'gunduz', 'Serçe suluğun kenarından bir damla içiyor, sonra çalının içine dalıyor.', function () { return cizgi('M-2 0V-6M3 0V-6', 1.6, '#7a4a24') + yol('M-22-14L-8-12C-8-22 2-24 6-22C8-30 20-28 19-19C18-8 8-3 0-4C-8-4-12-8-22-14z', '#9b6b43') + yol('M-10-12C-4-16 6-14 7-10C2-5-6-6-10-12z', '#6d4526') + yol('M8-6C14-9 18-14 18-18C12-18 8-12 4-5z', '#ecdcc0') + yol('M18-22l7 2-6 3z', '#e0a13a') + top(13.5, -22, 1.6, '#231a14'); }],
  ['Salyangoz', '', 'Salyangoz sabah yola çıkmış, hâlâ aynı taşın üstünde. Gördüğü yaprakları tek tek biliyor.', function () { return yol('M-18 0C-14-6 4-5 12-7C14-14 20-16 22-12C24-6 18 0 12 0z', '#c9b184') + cizgi('M18-13L17-21M21-13L24-20', 1.5, '#a48c60') + top(17, -22, 1.6, '#4a3a24') + top(24, -21, 1.6, '#4a3a24') + top(-1, -13, 11, '#a4643c') + cizgi('M-1-13C2-17 7-12 2-8C-5-4-11-12-6-18C-3-21 1-21 3-20', 2, '#e6bd8e'); }],
  ['Kurbağa', '', 'Kurbağa ıslak taşta oturuyor. Yağmurun kokusunu herkesten önce aldığını söylüyorlar.', function () { return yol('M-17 0C-22-10-12-14-8-12C-6-20 12-20 13-12C20-12 22-3 17 0z', '#5d9a45') + top(-3, -18, 4.6, '#6fae52') + top(9, -18, 4.6, '#6fae52') + top(-3, -18.5, 2, '#22301a') + top(9, -18.5, 2, '#22301a') + yol('M-6-8C0-3 8-3 13-8C12-1-4-1-6-8z', '#cfe0a0') + cizgi('M-6-10Q3-5 13-10', 1.4, '#32591f') + cizgi('M-13 0h6M9 0h7', 3, '#4c8238'); }],
  ['Kirpi', 'gece', 'Kirpi kuru yaprakların arasında hışırdıyor. Önce top oluyor, sonra burnunu uzatıp etrafı kokluyor.', function () { return yol('M-20 0L-24-5L-18-7L-21-13L-14-13L-14-20L-8-17L-4-23L0-18L6-21L7-15L12-14L10 0z', '#5f4a3a') + yol('M6 0C4-10 10-15 15-11L25-4C26-1 23 0 20 0z', '#d9bb92') + top(25, -4, 2, '#2a201a') + top(15.5, -7, 1.5, '#2a201a') + cizgi('M-14-6l-3-4M-8-9l-3-5M-1-10l-2-5M-10-3l-4-3M-3-4l-3-4', 1.4, '#a88b6c') + cizgi('M-10 0h5M8 0h5', 2.6, '#b8956a'); }],
  ['Baykuş', 'gece', 'Baykuş başını çevirip bahçeye bakıyor. Gece çalışan tek bahçıvan o.', function () { return yol('M-13-10C-15-26-12-30-13-37L-6-32H6L13-37C12-30 15-26 13-10C11-2-11-2-13-10z', '#8d6b4a') + yol('M-8-10C-9-20 9-20 8-10C6-4-6-4-8-10z', '#dcc49a') + top(-5.5, -26, 6, '#f3e6c6') + top(5.5, -26, 6, '#f3e6c6') + top(-5, -26, 2.8, '#2a201a') + top(5, -26, 2.8, '#2a201a') + yol('M-2-22h4l-2 5z', '#e0a13a') + cizgi('M-5-2v2M-3-2v2M3-2v2M5-2v2', 1.8, '#c98a2c') + cizgi('M-4-12l2 2 2-2 2 2 2-2', 1.2, '#8d6b4a'); }]
];

/* ---------- Bahçenin zemini ---------- */
function rast(t) { return function () { t = (t * 16807) % 2147483647; return t / 2147483647; }; }
var DUZEN = { genis: { g: 900, s: 8, ara: 140, ilk: 226, bos: [15, 16] }, orta: { g: 680, s: 6, ara: 140, ilk: 222, bos: [11, 12] }, dar: { g: 360, s: 3, ara: 152, ilk: 220, bos: [22, 23] } };
function kur0(tur) { // yerleşim: her bitkinin x,y'si ve terasların eğrileri
  var d = DUZEN[tur], n = Math.ceil(24 / d.s), h = (d.g - 12) / d.s, w = [], sus = [], k = 0;
  function yy(r, x) { return d.ilk + r * d.ara + 5 * Math.sin(x / d.g * (d.g > 500 ? 5.4 : 3) + r * 2.1); }
  for (var i = 0; i < 24; i++) { var r = Math.floor(i / d.s), x = 6 + (i % d.s + .5) * h, p = { x: yuv(x), y: yuv(yy(r, x)), r: r }; if (d.bos.indexOf(i) > -1) sus.push(p); else { p.ad = SIRA[k++]; w.push(p); } }
  return { g: d.g, y: d.ilk + (n - 1) * d.ara + 62, n: n, h: h, yy: yy, yer: w, sus: sus, tur: tur };
}
function kenar(D, r, kay, ters) { var s = [], x; for (x = 0; x <= D.g; x += 20) s.push(x + ' ' + yuv(D.yy(r, x) + kay)); if (ters) s.reverse(); return s.join('L'); }
function goky(D, gece) {
  var G = D.g, r = rast(71), dar = G < 500;
  var s = '<defs><linearGradient id="db-gok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (gece ? '#0d1c3a' : '#8cc6dc') + '"/><stop offset="1" stop-color="' + (gece ? '#3c4a78' : '#f6ecc9') + '"/></linearGradient><radialGradient id="db-isi"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".85"/><stop offset=".4" stop-color="#ffc768" stop-opacity=".32"/><stop offset="1" stop-color="#ffc768" stop-opacity="0"/></radialGradient></defs><rect width="' + G + '" height="190" fill="url(#db-gok)"/>';
  if (gece) s += tekrar(dar ? 26 : 60, function () { return top(yuv(r() * G), yuv(r() * 100), yuv(.7 + r()), '#f4ecd0'); }) + '<g transform="translate(' + (dar ? 58 : 118) + ' 46)">' + yol('M8-22A23 23 0 1 0 20 12A19 19 0 0 1 8-22z', '#f6ecc4') + '</g>';
  else s += top(dar ? 56 : 116, 48, 23, '#fff3c0') + top(dar ? 56 : 116, 48, 18, '#ffe08a') + [[.36, 34, 1], [.62, 22, .7], [.86, 46, .9]].map(function (b) { return yol('M-34 8C-38-4-24-8-20-6C-16-18 4-18 8-8C16-14 30-8 28 2C36 2 36 8 32 8z', '#fffdf4', 'opacity=".9" transform="translate(' + yuv(b[0] * G) + ' ' + b[1] + ') scale(' + b[2] + ')"'); }).join('');
  s += yol('M0 104Q' + G * .14 + ' 66 ' + G * .3 + ' 96T' + G * .62 + ' 88T' + G + ' 84V190H0z', gece ? '#2f4a62' : '#a9c7a0') + yol('M0 124Q' + G * .2 + ' 98 ' + G * .44 + ' 116T' + G + ' 104V190H0z', gece ? '#264552' : '#8db583');
  // Uzaktaki ev ve ağaçlar
  var ex = dar ? 316 : G - 118; s += '<g transform="translate(' + ex + ' 111)">' + yol('M-24 6V-18L0-36L24-18V6z', gece ? '#8d8494' : '#fbf0d8') + yol('M-31-14L0-40L31-14L26-9L0-31L-26-9z', gece ? '#5e3a40' : '#b9553c') + yol('M10-36V-46H17V-29z', gece ? '#5e3a40' : '#a4482f') + yol('M-15-10H-3V2H-15z', gece ? '#ffd677' : '#7fb2c4') + cizgi('M-9-10V2M-15-4H-3', 1.4, gece ? '#8d6a35' : '#fbf0d8') + yol('M5 6V-9Q10-14 15-9V6z', '#7a5234') + '</g>';
  [[ex - 46, 114, 1], [ex + 42, 110, .8], [G * .05, 120, .9], [G * .245, 112, .7]].forEach(function (t, i) { if (dar && i % 3 === 0) return; s += '<g transform="translate(' + yuv(t[0]) + ' ' + t[1] + ') scale(' + t[2] + ')">' + cizgi('M0 4V-18', 4, gece ? '#3b3238' : '#7a5a3c') + top(0, -28, 14, gece ? '#234a44' : '#5f9558') + top(-9, -20, 10, gece ? '#1e423d' : '#548a4f') + top(9, -21, 10, gece ? '#29524a' : '#6fa562') + '</g>'; });
  return s;
}
function teras(D, r) { // çimen, toprak, taş duvar
  var G = D.g, u = rast(311 + r * 97), cim = ['#8dba66', '#7dad5a', '#6fa151', '#64964a'][Math.min(3, Math.floor(r * 4 / D.n))], s;
  s = yol((r ? 'M' + kenar(D, r - 1, 44) : 'M0 142Q' + G * .28 + ' 118 ' + G * .55 + ' 134T' + G + ' 128') + 'L' + kenar(D, r, 20, true) + 'z', cim);
  s += tekrar(Math.round(G / 26), function () { var x = 10 + u() * (G - 20), y = D.yy(r, x) - 16 - u() * 52; return cizgi('M' + yuv(x) + ' ' + yuv(y) + 'q-1-5-4-7m4 7q0-6 1-9m-1 9q2-4 5-6', 1.3, r % 2 ? '#5b8b45' : '#6b9c50'); });
  s += yol('M' + kenar(D, r, -8) + 'L' + kenar(D, r, 16, true) + 'z', '#7b5538') + yol('M' + kenar(D, r, -8) + 'L' + kenar(D, r, -3, true) + 'z', '#946a47');
  s += tekrar(Math.round(G / 16), function () { var x = u() * G; return '<ellipse cx="' + yuv(x) + '" cy="' + yuv(D.yy(r, x) + u() * 11) + '" rx="' + yuv(1.4 + u() * 2) + '" ry="1.3" fill="' + (u() > .5 ? '#5f3f28' : '#a67c56') + '"/>'; });
  s += yol('M' + kenar(D, r, 14) + 'L' + kenar(D, r, 48, true) + 'z', '#434c42');
  [15.5, 32].forEach(function (k, i) { for (var x = -10 - u() * 20; x < G;) { var w = 26 + u() * 26, y = D.yy(r, x + w / 2) + k; s += '<rect x="' + yuv(x) + '" y="' + yuv(y) + '" width="' + yuv(w - 2) + '" height="' + (i ? 14 : 15) + '" rx="4.5" fill="' + ['#596353', '#525c4e', '#5f6858'][Math.floor(u() * 3)] + '"/>'; x += w; } });
  s += tekrar(Math.round(G / 30), function () { var x = u() * G, y = D.yy(r, x) + 17; return cizgi('M' + yuv(x) + ' ' + yuv(y) + 'q-3 2-4 7m4-7q1 3 0 9m0-9q3 1 5 6', 1.6, u() > .5 ? '#6fa151' : '#8dba66'); });
  return s;
}
function onu(D) { var r = D.n - 1; return yol('M' + kenar(D, r, 46) + 'L' + D.g + ' ' + D.y + 'L0 ' + D.y + 'z', '#5c8c46'); }
function bank(p) { return '<g transform="translate(' + p.x + ' ' + (p.y - 2) + ')">' + cizgi('M32 2V-70', 4, '#39424a') + yol('M24-72H40L37-88H27z', '#ffe6a6') + yol('M22-88H42L32-97z', '#39424a') + yol('M24-73H40V-69H24z', '#39424a') + cizgi('M32-88V-72', 1.5, '#39424a') + cizgi('M-38 4V-36M10 4V-36', 4, '#6b4629') + yol('M-44-38H16V-31H-44zM-44-28H16V-21H-44z', '#b3794a') + yol('M-46-15H18V-8H-46z', '#c98d5a') + '</g>'; }
function kova(p) { return '<g transform="translate(' + p.x + ' ' + p.y + ')">' + cizgi('M34 4L22-64', 3.6, '#a9764a') + cizgi('M17-63L28-67', 5, '#8a5a34') + yol('M29-2L40-4L42 12Q36 16 31 12z', '#8d979c') + yol('M-24 2V-26H6V2z', '#4f8c97') + '<ellipse cx="-9" cy="-26" rx="15" ry="4" fill="#2f6470"/>' + yol('M-24-8L-40-26L-37-29L-24-16z', '#4f8c97') + yol('M-44-24L-34-33L-31-30L-41-21z', '#6fabb4') + cizgi('M6-22C20-22 20-4 6-4M-20-28C-18-42 0-42 2-28', 3.4, '#3d7580') + cizgi('M-24-14H6', 2.4, '#6fabb4') + '</g>'; }
function tumsek(p) { return '<g transform="translate(' + p.x + ' ' + p.y + ')">' + yol('M-26 4C-22-10 22-10 26 4z', '#6a4529') + yol('M-20-1C-14-8 10-9 18-3C6-5-8-5-20-1z', '#a67c56') + cizgi('M0-2V-20', 3, '#c49a68') + yol('M-10-30H10V-17H-10z', '#e6c897') + cizgi('M-5-23.500H5', 1.6, '#a47a4a') + '</g>'; }

var KAPAK = (function () {
  function koy(ad, x, y, o) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + o + ')">' + BITKI[ad][3]() + '</g>'; }
  var u = rast(17);
  return '<svg viewBox="0 0 320 180"><defs><linearGradient id="db-kg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fbfd8"/><stop offset="1" stop-color="#f8edc8"/></linearGradient></defs><rect width="320" height="180" fill="url(#db-kg)"/>' + top(255, 21, 13, '#ffe08a') + yol('M-34 8C-38-4-24-8-20-6C-16-18 4-18 8-8C16-14 30-8 28 2C36 2 36 8 32 8z', '#fffdf4', 'transform="translate(150 24) scale(.8)"') +
    yol('M0 78Q60 50 130 70T320 60V180H0z', '#a9c7a0') + yol('M0 88Q90 70 180 84T320 76V180H0z', '#7dad5a') + yol('M0 140Q160 128 320 140V180H0z', '#7b5538') + yol('M0 140Q160 128 320 140V145Q160 133 0 145z', '#946a47') + tekrar(26, function () { return '<ellipse cx="' + yuv(u() * 320) + '" cy="' + yuv(147 + u() * 8) + '" rx="2.2" ry="1.3" fill="#5f3f28"/>'; }) +
    koy('Gurur', 36, 139, 1.05) + koy('Hayret', 97, 137, 1.12) + koy('Merak', 158, 136, 1.12) + koy('Sevinç', 221, 137, 1.12) + koy('Öfke', 284, 139, 1.05) +
    yol('M0 158H320V180H0z', '#434c42') + tekrar(9, function (i) { return '<rect x="' + (i * 38 - 12) + '" y="160" width="36" height="24" rx="5" fill="' + ['#596353', '#525c4e', '#5f6858'][i % 3] + '"/>'; }) + '</svg>';
})();

/* ---------- Etkinlik ---------- */
var yenile = null; DO.defter.on(function () { if (yenile) yenile(); }); // tek dinleyici: bahçe kapalıyken bir şey yapmaz
var AY = { day: 'numeric', month: 'long', year: 'numeric' }, GUN = 864e5;
function gunFark(t) { var a = new Date(t), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.max(0, Math.round((b - a) / GUN)); }

DO.atolye.ekle({
  id: 'duygu-bahcesi', ad: 'Duygu Bahçesi', oda: 'uret', ikon: 'sprout', sure: '2 dk', sira: 6, kapak: KAPAK,
  ozet: 'Defterindeki her duygu sözcüğü burada kendi bitkisiyle büyür.',
  kur: function (kok, a) {
    var el = a.el, saat = new Date().getHours(), gece = saat < 7 || saat >= 19, ornek = false, secili = '', sonOdak = '', D = null, ilk = true, yeniler = [], sulanan = [], soruNo = {}, baslangic = Math.floor(Math.random() * 3), ekilen = 0, sonYanit = null;
    var kayit = a.yukle(null) || {}, konukSira = Math.floor(Math.random() * 60), konukYer = Math.random();
    var giris = el('p', { class: 'giris' }), sahne = el('div', { class: 'db-sahne' }), sayfa = el('section', { class: 'db-sayfa', hidden: true, 'aria-label': 'Seçilen bitki' }), haber = el('p', { class: 'gizli-metin', role: 'status' }), yabani = el('p', { class: 'soluk kucuk' });

    /* Bahçede ne var? */
    function ekili() {
      var o = {};
      if (ornek) ORNEK.forEach(function (x) { o[x[0]] = { word: x[0], time: Date.now() - x[1] * GUN, source: x[2] }; });
      else DO.defter.kelimeler().forEach(function (x) { if (BITKI[x.word]) o[x.word] = x; });
      return o;
    }
    function boy(x) { var g = x.time ? gunFark(x.time) : 9; return g < 1 ? .76 : g < 4 ? .88 : 1; }
    function tabelaAdi() { return ornek ? 'Örnek bahçe' : (kayit.ad || 'Duygu Bahçem'); }

    /* Sahneyi çiz */
    function hangi() { var w = kok.clientWidth || 900; return w >= 740 ? 'genis' : w >= 520 ? 'orta' : 'dar'; }
    function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
    function ciz(buyuyen) {
      D = kur0(hangi()); var E = ekili(), s = goky(D, gece), ad = tabelaAdi(), kucuk = D.g < 500, yb = kucuk && ad.length > 15 ? 16 : 18, tw = Math.max(120, ad.length * yb * .58 + 36), tx = kucuk ? Math.min(180, 276 - tw / 2) : D.g / 2, // dar ekranda tabela evin önüne geçmez
         r, sira = 0;
      for (r = 0; r < D.n; r++) {
        s += teras(D, r);
        D.sus.forEach(function (p, i) { if (p.r === r) s += i ? kova(p) : bank(p); });
        D.yer.forEach(function (p) { if (p.r !== r) return; var x = E[p.ad];
          if (!x) { s += tumsek(p); return; }
          var hareket = a.sakin ? '' : buyuyen === p.ad ? ' class="db-buyu"' : buyuyen === '*' ? ' class="db-buyu" style="animation-delay:' + (sira++ * 70) + 'ms"' : '';
          s += '<ellipse cx="' + p.x + '" cy="' + (p.y + 3) + '" rx="26" ry="5" fill="#4d331f" opacity=".55"/><g transform="translate(' + p.x + ' ' + (p.y + 2) + ') scale(' + boy(x) + ')"><g' + hareket + '><g class="db-sal" style="animation-delay:-' + (p.x * 7 % 5000 | 0) + 'ms">' + BITKI[p.ad][3]() + '</g></g></g>'; });
      }
      s += onu(D);
      // Tabela: tepede iki direk arasında
      s += '<g transform="translate(' + tx + ' 96)">' + cizgi('M' + (-tw / 2 + 12) + ' 40V-34M' + (tw / 2 - 12) + ' 40V-34', 6, '#7a5233') + '<rect x="' + -tw / 2 + '" y="-28" width="' + tw + '" height="36" rx="6" fill="#8a5d39"/><rect x="' + (-tw / 2 + 3) + '" y="-25" width="' + (tw - 6) + '" height="30" rx="4" fill="#f3dfb6"/></g>';
      if (gece) {
        s += '<rect width="' + D.g + '" height="' + D.y + '" fill="#0a1a3c" opacity=".42"/>';
        D.sus.slice(0, 1).forEach(function (p) { s += top(p.x + 32, p.y - 80, 84, 'url(#db-isi)') + yol('M' + (p.x + 25) + ' ' + (p.y - 75) + 'h14l-2-14h-10z', '#ffe9ae'); });
        var u = rast(43); s += tekrar(D.g < 500 ? 16 : 22, function (i) { var x = yuv(16 + u() * (D.g - 32)), y = yuv(150 + u() * (D.y - 210)); return '<g class="db-ates" style="animation-delay:-' + i * 430 + 'ms">' + top(x, y, 9, 'url(#db-isi)') + top(x, y, 1.9, '#fff0b0') + '</g>'; });
      }
      s += '<text x="' + tx + '" y="93" text-anchor="middle" font-family="Literata, Georgia, serif" font-weight="650" font-size="' + yb + '" fill="' + (gece ? '#1d1206' : '#3d2814') + '">' + esc(ad) + '</text>';
      // Konuk
      var KL = KONUK.filter(function (k) { return !k[1] || k[1] === (gece ? 'gece' : 'gunduz'); }), konuk = KL[konukSira % KL.length], ks = 1 + Math.floor(konukYer * (DUZEN[D.tur].s - 1)), kr = Math.floor(konukYer * 97) % D.n, kx = yuv(6 + ks * D.h), ky = yuv(D.yy(kr, kx) + 15);
      // Adlar ve dokunma alanları (gece örtüsünün üstünde)
      var ilkYer = secili || (D.yer.find(function (p) { return E[p.ad]; }) || D.yer[0]).ad;
      D.yer.forEach(function (p) {
        var v = !!E[p.ad], w = Math.min(D.h + 2, p.ad.length * 7.3 + 24), uzun = p.ad.length > 13, y = p.y + 20;
        s += '<g class="db-yer" role="button" data-ad="' + p.ad + '" tabindex="' + (p.ad === ilkYer ? 0 : -1) + '" aria-label="' + p.ad + ', ' + (v ? BITKI[p.ad][0] + ' büyüyor' : 'yeri boş') + '"><rect class="db-halka" x="' + yuv(p.x - D.h / 2 + 2) + '" y="' + yuv(p.y - 88) + '" width="' + yuv(D.h - 4) + '" height="' + 134 + '" rx="12" fill="transparent"/>' +
          (v ? '<rect x="' + yuv(p.x - w / 2) + '" y="' + yuv(y) + '" width="' + yuv(w) + '" height="23" rx="4" fill="#fbf1da"/>' : '') +
          '<text x="' + p.x + '" y="' + yuv(y + 16.5) + '" text-anchor="middle" font-family="Literata, Georgia, serif" font-weight="' + (v ? 650 : 500) + '" font-size="' + (uzun ? 14 : 15) + '" ' + (v ? 'fill="#2b2417"' : 'fill="#f8f1dd" stroke="#2f3a30" stroke-width="3" stroke-linejoin="round" paint-order="stroke"') + '>' + p.ad + '</text></g>';
      });
      // Konuk yerlerden sonra çizilir: dokunma alanı komşu yerlerin altında kalmasın
      s += '<g class="db-konuk" role="button" tabindex="0" aria-label="Bahçenin konuğu: ' + konuk[0] + '" transform="translate(' + kx + ' ' + ky + ')"><rect class="db-halka" x="-27" y="-44" width="54" height="54" rx="8" fill="transparent"/>' + konuk[3]() + '</g>';
      sahne.innerHTML = '<svg viewBox="0 0 ' + D.g + ' ' + D.y + '" role="group" aria-label="Teraslı bir bahçe, ' + (gece ? 'gece' : 'gündüz') + '. Yerler arasında ok tuşlarıyla gezebilirsin.">' + s + '</svg>';
      sahne.className = 'db-sahne ' + D.tur + (gece ? ' gece' : '');
      isaretle(); var kd = sahne.querySelector('.db-konuk'); bas(kd, function () { konukAc(konuk); });
      DO.$$('.db-yer', sahne).forEach(function (g) { bas(g, function () { bitkiAc(g.dataset.ad); }); });
    }
    function bas(g, f) { g.addEventListener('click', f); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }); }
    function yerG(ad) { return DO.$$('.db-yer', sahne).find(function (g) { return g.dataset.ad === ad; }); }
    function isaretle() { DO.$$('.db-yer', sahne).forEach(function (g) { var s = g.dataset.ad === secili; g.classList.toggle('secili', s); g.setAttribute('aria-pressed', String(s)); }); }
    a.dinle(sahne, 'keydown', function (e) {
      var g = e.target.closest && e.target.closest('.db-yer'), v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!g || !v) return; e.preventDefault();
      var i = D.yer.findIndex(function (p) { return p.ad === g.dataset.ad; }), p = D.yer[i], h;
      if (v[0]) h = D.yer[(i + v[0] + 22) % 22]; else h = D.yer.filter(function (q) { return q.r === p.r + v[1]; }).sort(function (m, n) { return Math.abs(m.x - p.x) - Math.abs(n.x - p.x); })[0];
      if (!h) return; var y = yerG(h.ad); g.setAttribute('tabindex', '-1'); y.setAttribute('tabindex', '0'); y.focus();
    });

    /* Alttaki sayfa: seçilen bitki, boş yer ya da konuk */
    function portre(ic, boyu) { var k = el('div', { class: 'db-portre' + (gece ? ' gece' : ''), 'aria-hidden': 'true' }); k.innerHTML = '<svg viewBox="-52 -102 104 124"><path d="M-52 2Q0-8 52 2V22H-52z" fill="#7b5538"/><path d="M-52 2Q0-8 52 2V6Q0-4-52 6z" fill="#946a47"/>' + (boyu ? '<g transform="scale(' + boyu + ')">' + ic + '</g>' : ic) + '</svg>'; return k; }
    function sayfaKoy(cizim, baslik, alt, icerik, dugmeler) {
      var h = el('h3', { tabindex: '-1' }, baslik), kapa = el('button', { type: 'button', class: 'db-kapa', 'aria-label': 'Kapat', onclick: kapat }, a.ikon('x'));
      sayfa.replaceChildren(cizim, el('div', { class: 'db-yazi' }, [el('div', { class: 'db-bas' }, [h, alt])].concat(icerik)), el('div', { class: 'at-dugmeler' }, dugmeler), kapa);
      sayfa.hidden = false; h.focus({ preventScroll: true }); sayfa.scrollTop = 0;
    }
    function kapat() { var g = secili ? yerG(secili) : sahne.querySelector('.db-konuk'); secili = ''; sayfa.hidden = true; isaretle(); if (g) g.focus({ preventScroll: true }); }
    a.dinle(sayfa, 'keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kapat(); } });
    function gorunsun(ad) { // seçilen yer, alttaki sayfanın üstünde kalsın
      a.sonra(function () { var g = yerG(ad), kap = kok.parentElement; if (!g || !kap || sayfa.hidden) return; var r = g.querySelector('.db-halka').getBoundingClientRect(), k = kap.getBoundingClientRect(), alt = Math.min(k.bottom, sayfa.getBoundingClientRect().top) - 12, f = r.bottom > alt ? r.bottom - alt : r.top < k.top + 8 ? r.top - k.top - 8 : 0; if (f) kap.scrollBy({ top: f, behavior: a.sakin ? 'auto' : 'smooth' }); }, 60);
    }
    function altSatir(ad, metin) { var d = DO.duygu(ad); return el('p', { class: 'db-alt' }, [el('span', {}, metin), el('span', { class: 'etiket', 'data-kume': d.kume }, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), DO.kumeler[d.kume]])]); }
    function neZaman(x) {
      if (!x.time) return 'Ne zaman eklendiği kayıtlı değil. ' + (KAYNAK[x.source] || '');
      var g = gunFark(x.time), t = new Date(x.time).toLocaleDateString('tr-TR', AY);
      return (g === 0 ? 'Bugün eklendi (' + t + '), henüz küçük. ' : g === 1 ? 'Dün eklendi (' + t + '), boy atıyor. ' : t + ' günü eklendi, ' + g + ' gün önce. ' + (g < 4 ? 'Boy atıyor. ' : '')) + (KAYNAK[x.source] || '');
    }
    function bitkiAc(ad) {
      var E = ekili(), x = E[ad], b = BITKI[ad], d = DO.duygu(ad); secili = ad; isaretle();
      DO.$$('.db-yer', sahne).forEach(function (g) { g.setAttribute('tabindex', g.dataset.ad === ad ? '0' : '-1'); });
      if (!x) {
        sayfaKoy(portre('<g transform="scale(1.3)">' + tumsek({ x: 0, y: 0 }) + '</g>'), ad, altSatir(ad, 'Bu yer boş'), [el('p', {}, d.tanim), el('p', { class: 'soluk kucuk' }, 'Örneğin: ' + d.ornek)],
          [el('button', { type: 'button', class: 'dugme', onclick: function () { ek(ad); } }, [a.ikon('shovel'), ornek ? 'Kendi bahçeme ek' : 'Tohumu ek']), el('span', { class: 'soluk kucuk' }, 'Ekince sözcük duygu defterine de yazılır.')]);
        gorunsun(ad); return;
      }
      var notlar = ornek ? 0 : DO.defter.notlar().filter(function (n) { return n.mood === ad; }).length, soru = el('p', { class: 'db-soru', id: 'db-soru', role: 'status' }), sira = D.yer.filter(function (p) { return E[p.ad]; }), i = sira.findIndex(function (p) { return p.ad === ad; });
      // Yanıt yalnızca bu gezintide tutulur; kapanışta istenirse deftere not olur
      var alan = el('textarea', { class: 'alan', id: 'db-yanit', rows: 2, maxlength: 200, 'aria-describedby': 'db-soru db-yanit-not', oninput: function () { var t = alan.value.trim(); sonYanit = t ? { ad: ad, soru: soru.dataset.soru, metin: t } : sonYanit && sonYanit.ad === ad ? null : sonYanit; } });
      var yanit = el('div', { class: 'db-yanit', hidden: true }, [el('label', { for: 'db-yanit' }, 'Yanıtın (istersen)'), alan, el('p', { class: 'soluk kucuk', id: 'db-yanit-not' }, ornek ? 'Yazdığın saklanmaz. İstersen yalnızca içinden de yanıtlayabilirsin.' : 'Yazmak zorunda değilsin. Gezintiyi bitirince istersen defterine not alabilirsin.')]);
      var su = el('button', { type: 'button', class: 'dugme', onclick: function () {
        var n = soruNo[ad] = soruNo[ad] == null ? baslangic : soruNo[ad] + 1, k = b[2].length, m = b[2][n % k]; soru.dataset.soru = m; soru.replaceChildren(el('span', { class: 'db-kac' }, 'Soru ' + ((n - baslangic) % k + 1) + '/' + k), m); if (sulanan.indexOf(ad) < 0) sulanan.push(ad); sulanan.son = m;
        if (alan.value.trim()) { alan.value = ''; } yanit.hidden = false; su.lastChild.textContent = 'Başka bir soru'; damlat(ad); if (sayfa.scrollHeight > sayfa.clientHeight) soru.scrollIntoView({ block: 'nearest' }); gorunsun(ad);
      } }, [a.ikon('droplets'), 'Can suyu ver']);
      sayfaKoy(portre(b[3](), boy(x)), ad, altSatir(ad, b[0]), [el('p', {}, b[1]), el('p', { class: 'kucuk' }, [el('strong', {}, 'Sözcük: '), d.tanim]), el('p', { class: 'soluk kucuk' }, neZaman(x) + (notlar ? ' Defterinde bu duyguyla işaretli ' + notlar + ' not var.' : '')), el('p', { class: 'soluk kucuk db-ipucu' }, 'Can suyu, bu duyguyla ilgili düşünmen için bir sorudur.'), soru, yanit],
        [su, sira.length > 1 ? el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { bitkiAc(sira[(i + 1) % sira.length].ad); } }, 'Sıradaki bitki') : null,
          !ornek && yeniler.indexOf(ad) > -1 ? el('button', { type: 'button', class: 'dugme sade', onclick: function () { yeniler.splice(yeniler.indexOf(ad), 1); ekilen--; if (sonYanit && sonYanit.ad === ad) sonYanit = null; DO.defter.cikar(ad); bitkiAc(ad); haber.textContent = ad + ' geri alındı, defterinden de çıktı.'; } }, [a.ikon('undo-2'), 'Ekmekten vazgeç']) : null]);
      a.guvenli(alan); gorunsun(ad);
    }
    function konukAc(k) { secili = ''; isaretle(); sayfaKoy(portre('<g transform="translate(-2 4) scale(1.7)">' + k[3]() + '</g>'), k[0], el('p', { class: 'db-alt' }, 'Bugünün konuğu'), [el('p', {}, k[2])], []); }
    function ek(ad) {
      if (ornek) { ornek = false; kip(); }
      buyut = ad; var yeniMi = DO.defter.ekle(ad, 'bahce'); if (yeniMi) { yeniler.push(ad); ekilen++; } else { buyut = ''; ciz(''); }
      bitkiAc(ad); haber.textContent = yeniMi ? BITKI[ad][0] + ' toprağa tutundu. ' + ad + ' defterine eklendi.' : BITKI[ad][0] + ' senin bahçende zaten var.'; a.nota(392, .9, { guc: .07 }); a.nota(523, 1.2, { guc: .06, gecik: .16 });
    }
    function damlat(ad) {
      a.nota(880, .25, { guc: .05 }); a.nota(660, .4, { guc: .05, gecik: .13 }); if (a.sakin) return;
      var p = D.yer.find(function (q) { return q.ad === ad; }), g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('transform', 'translate(' + p.x + ' ' + (p.y - 84) + ')');
      g.innerHTML = tekrar(9, function (i) { return yol('M0 0q4.5 8 0 10q-4.5-2 0-10z', '#a9dcf2', 'class="db-damla" style="--x:' + (i * 23 % 60 - 30) + 'px;animation-delay:' + i * 80 + 'ms"'); }); sahne.firstChild.append(g); a.sonra(function () { g.remove(); }, 1900);
    }

    /* Araçlar */
    var buyut = '', bosD = el('div', { class: 'at-dugmeler' }), gezD = el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { ornek = !ornek; secili = ''; sayfa.hidden = true; kip(); ciz('*'); sahne.scrollIntoView({ block: 'nearest' }); } });
    function secim(ad, deger, ikon) { return el('label', {}, [el('input', { type: 'radio', name: 'db-vakit', value: deger, checked: gece === (deger === 'gece'), onchange: function () { gece = deger === 'gece'; ciz(''); if (secili) bitkiAc(secili); else sayfa.hidden = true; } }), el('span', {}, [ikon, ad])]); }
    var vakit = el('div', { class: 'db-vakit', role: 'radiogroup', 'aria-label': 'Bahçede vakit' }, [secim('Gündüz', 'gunduz', a.ikon('sun')), secim('Gece', 'gece', a.ikon('moon'))]);
    var alanAd = el('input', { type: 'text', class: 'alan', id: 'db-ad', maxlength: 22, autocomplete: 'off', placeholder: 'Duygu Bahçem', value: kayit.ad || '', oninput: function () { kayit.ad = alanAd.value.trim(); a.kaydet({ ad: kayit.ad }); ciz(''); } });
    var tabela = el('div', { class: 'db-tabela' }, [el('label', { for: 'db-ad' }, 'Tabelada ne yazsın?'), alanAd]);
    var indir = el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { a.png(sahne.firstChild, 'duygu-bahcem', D.g < 500 ? 1080 : 1800); } }, [a.ikon('download'), 'Resmini indir']);
    var cik = el('button', { type: 'button', class: 'dugme', onclick: function () { sayfa.hidden = true; secili = ''; isaretle(); kapanis(); } }, 'Gezintiyi bitir');
    function kip() {
      var n = Object.keys(ekili()).length;
      giris.textContent = ornek ? 'Bu bir örnek bahçe. Buradaki bitkiler senin defterinden gelmiyor; dokunup gezebilirsin.' : n ? 'Duygu defterindeki her sözcük burada bir bitki. Birine dokun, huyunu öğren. Boş yerlere istersen yeni bir tohum ekebilirsin.' : 'Bahçen henüz boş toprak. Bugün sende ya da okuduğun bir öyküde gördüğün bir duyguyu seç, yerine dokun ve tohumunu ek.';
      gezD.replaceChildren(ornek ? a.ikon('undo-2') : a.ikon('eye'), ornek ? 'Kendi bahçeme dön' : 'Örnek bahçeyi gez'); tabela.hidden = ornek;
      var y = ornek ? [] : DO.defter.kelimeler().filter(function (x) { return !BITKI[x.word]; }).map(function (x) { return x.word; }); yabani.hidden = !y.length; yabani.textContent = 'Defterindeki şu sözcüklerin burada henüz bir bitkisi yok: ' + y.join(', ') + '.';
    }
    function kapanis() {
      var E = ekili(), v = ornek ? DO.defter.kelimeler().filter(function (x) { return BITKI[x.word]; }).map(function (x) { return x.word; }) : D.yer.filter(function (p) { return E[p.ad]; }).map(function (p) { return p.ad; }), bosl = SIRA.filter(function (s) { return v.indexOf(s) < 0; }), oner = [];
      // Öneriler: önce son ilgilenilen bitkiyle aynı kümeden, sonra rastgele
      var son = sulanan[sulanan.length - 1], odak = (sonYanit && sonYanit.ad) || son || yeniler[yeniler.length - 1], kume = odak ? DO.duygu(odak).kume : '';
      bosl = bosl.map(function (w) { return [w, Math.random() + (kume && DO.duygu(w).kume === kume ? 0 : 1)]; }).sort(function (x, y) { return x[1] - y[1]; }).map(function (x) { return x[0]; }); oner = bosl.slice(0, 3);
      var yapilan = [ekilen > 0 ? ekilen + ' tohum ektin' : '', sulanan.length ? sulanan.length + ' bitkiye can suyu verdin' : ''].filter(Boolean).join(', ');
      var m = (yapilan ? 'Bu gezintide ' + yapilan + '. ' : '') + (!v.length ? 'Toprak hazır, bekleyebilir. Bir sözcük defterine girdiği gün bahçende de filizlenir.' : (v.length < 4 ? 'Bahçende şimdi ' + sirala(v) + ' var. ' : 'Bahçende şimdi ' + v.length + ' bitki yan yana duruyor. ') + 'Uğramadığın günlerde de solmazlar.') + (kume && oner.length ? ' Aşağıdaki sözcüklerden biri sana da tanıdık geliyorsa defterine ekleyebilirsin; bahçende de yeri hazır.' : '');
      var not = ornek ? '' : sonYanit ? 'Duygu Bahçesi’nde ' + sonYanit.ad + ' bitkisine can suyu verdim. Soru: ' + sonYanit.soru + ' Yanıtım: ' + sonYanit.metin : son ? 'Duygu Bahçesi’nde ' + son + ' bitkisinin yanında durdum. Aklımda kalan soru: ' + sulanan.son : '';
      a.bitir({ baslik: 'Bahçe kapısı açık kalır', metin: m, duygular: oner, not: not });
    }
    function sirala(v) { return v.length < 2 ? v[0] : v.slice(0, -1).join(', ') + ' ve ' + v[v.length - 1]; }

    kok.append(giris, sahne, sayfa, haber, yabani, el('div', { class: 'db-arac' }, [vakit, gezD, indir]), tabela, el('div', { class: 'at-dugmeler' }, cik));
    a.guvenli(alanAd); kip(); ciz('*');
    yenile = function () { kip(); ciz(buyut); buyut = ''; };
    if (window.ResizeObserver) { var ro = new ResizeObserver(function () { if (D && hangi() !== D.tur) ciz(''); }); ro.observe(kok); a.kapaninca(function () { ro.disconnect(); }); }
    return function () { yenile = null; };
  }
});
