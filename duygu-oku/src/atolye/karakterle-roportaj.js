// KARAKTERLE RÖPORTAJ — radyo stüdyosunda öykü karakterleriyle söyleşi. Yanıtlar src/temel/hikayeler.js'e dayanır.

/* ---------- Çizim takımı ---------- */
function yol(d, dolgu, cizgi, kal) { return '<path d="' + d + '" fill="' + (dolgu || 'none') + '"' + (cizgi ? ' stroke="' + cizgi + '" stroke-width="' + (kal || 2) + '" stroke-linecap="round" stroke-linejoin="round"' : '') + '/>'; }
function elips(x, y, a, b, c) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + c + '"/>'; }
function kutu(x, y, w, h, c, r) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"' + (r ? ' rx="' + r + '"' : '') + '/>'; }
function yer(x, y, ic, ek) { return '<g transform="translate(' + x + ' ' + y + ')' + (ek ? ' ' + ek : '') + '">' + ic + '</g>'; }

var KOYU = '#35231f';
// Saçlar: [arka katman, ön katman]; baş merkezi (0,0), yüz yaklaşık 80x100
var SAC = {
  uzun: function (c, p) { return [yol('M-44-6Q-52-62 0-62Q52-62 44-6Q50 44 56 84Q30 98 0 92Q-30 98-56 84Q-50 44-44-6Z', c), yol('M-42 4Q-50-58 0-60Q50-58 42 4Q38-16 30-26Q4-12-22-20Q-36-14-42 4Z', c) + yol('M24-30l14 9', 0, p, 6)]; },
  kisa: function (c) { return ['', yol('M-42 2Q-52-54-14-60Q2-70 22-60Q50-52 42 2Q37-10 34-22Q20-18 8-28Q-6-16-32-22Q-37-10-42 2Z', c)]; },
  atkuyrugu: function (c, p) { return [yol('M26-44Q74-46 72 8Q70 44 56 62Q50 26 42 4Z', c) + elips(40, -36, 7, 9, p), yol('M-42 4Q-50-60 0-60Q50-60 42 4Q38-22 20-32Q-4-36-22-26Q-38-18-42 4Z', c) + yol('M-39 0Q-46 16-40 28', 0, c, 5)]; },
  kivircik: function (c) {
    var arka = [[-46, -14, 19], [-54, 14, 20], [-52, 44, 20], [-40, 66, 17], [46, -14, 19], [54, 14, 20], [52, 44, 20], [40, 66, 17]].map(function (p) { return elips(p[0], p[1], p[2], p[2], c); }).join('');
    var on = [[-34, -32, 15], [-20, -48, 16], [0, -54, 17], [20, -48, 16], [34, -32, 15], [-12, -36, 12], [10, -37, 12]].map(function (p) { return elips(p[0], p[1], p[2], p[2], c); }).join('');
    return [arka, on];
  },
  dalgali: function (c) { return ['', yol('M-42 0Q-46-26-40-40Q-36-60-16-58Q-4-70 12-60Q32-64 38-44Q48-28 42 0Q38-14 33-20Q26-12 18-24Q8-12-2-25Q-12-12-20-23Q-28-14-34-19Q-39-12-42 0Z', c)]; }
};
/* Yüz ifadeleri: goz(ler), kas, agiz. k = kaş/ağız rengi */
var IFADE = {
  sakin: { ad: 'Sakin', kas: 'M-24-13Q-16-17-9-14M24-13Q16-17 9-14', agiz: 'M-9 29Q0 34 9 29' },
  gul: { ad: 'Neşeli', kas: 'M-24-15Q-16-20-9-16M24-15Q16-20 9-16', agiz: 'M-13 26Q0 41 13 26', yay: 'M-22 5Q-16-3-10 5M10 5Q16-3 22 5', al: 1 },
  dusun: { ad: 'Düşünceli', kas: 'M-24-14Q-16-17-9-15M24-19Q16-23 9-18', agiz: 'M-7 31Q2 28 9 30', dx: 3.5, dy: -4 },
  uzgun: { ad: 'Üzgün', kas: 'M-25-11Q-17-15-9-19M25-11Q17-15 9-19', agiz: 'M-9 33Q0 26 9 33', dy: 2 },
  mahcup: { ad: 'Mahcup', kas: 'M-24-13Q-16-17-9-17M24-13Q16-17 9-17', agiz: 'M-7 30Q-2 33 2 30Q6 28 9 30', yay: 'M-22 5Q-16 11-10 5M10 5Q16 11 22 5', al: 2 },
  kizgin: { ad: 'Kızgın', kas: 'M-25-18Q-17-14-9-9M25-18Q17-14 9-9', agiz: 'M-9 31L9 30' },
  saskin: { ad: 'Şaşkın', kas: 'M-24-21Q-16-27-9-22M24-21Q16-27 9-22', agiz: 'M-5 31Q0 25 5 31Q0 38-5 31Z', iri: 1 }
};
function yuz(k, ad) {
  var f = IFADE[ad] || IFADE.sakin, g = '', dx = f.dx || 0, dy = f.dy || 0;
  if (f.al) g += '<g opacity="' + (f.al > 1 ? .6 : .32) + '">' + elips(-25, 18, 8, 5, '#e0503c') + elips(25, 18, 8, 5, '#e0503c') + '</g>';
  if (k.cil) g += [[-24, 13], [-18, 16], [-29, 17], [24, 13], [18, 16], [29, 17]].map(function (p) { return elips(p[0], p[1], 1.3, 1.3, '#b06a48'); }).join('');
  if (f.yay) g += yol(f.yay, 0, KOYU, 3);
  else g += '<g class="kr-goz">' + [-16, 16].map(function (x) { return f.iri ? elips(x, 3, 8, 9, '#fff') + elips(x, 3, 4, 5, KOYU) : elips(x + dx, 4 + dy, 4.4, 5.4, KOYU) + elips(x + dx + 1.5, 2 + dy, 1.4, 1.6, '#fff'); }).join('') + '</g>';
  g += yol(f.kas, 0, k.kas || k.sacR, 3.4) + yol('M1 9Q5 16-2 17', 0, k.golge, 2.4);
  g += '<g class="kr-ag">' + yol(f.agiz, ad === 'saskin' ? '#7c2d2a' : 0, '#7c2d2a', 3) + '</g><g class="kr-ac" opacity="0">' + elips(0, 30, 8, 6, '#7c2d2a') + yol('M-5 33Q0 30 5 33Q0 37-5 33Z', '#d9746c') + '</g>';
  if (k.gozluk) g += '<g fill="#fff" fill-opacity=".14" stroke="#2f3b52" stroke-width="2.6"><circle cx="-16" cy="4" r="12.5"/><circle cx="16" cy="4" r="12.5"/></g>' + yol('M-3.5 3Q0 0 3.5 3M-28.5 2L-39 0M28.5 2L39 0', 0, '#2f3b52', 2.6);
  return g;
}
function bas(k, ifade) {
  var s = SAC[k.sac](k.sacR, k.toka);
  return s[0] + yol('M-14 40H14V74Q0 86-14 74Z', k.golge) + '%GOVDE%' + elips(-41, 6, 7, 10, k.ten) + elips(41, 6, 7, 10, k.ten) + yol('M-41-8Q-43 28-22 45Q0 57 22 45Q43 28 41-8Q38-50 0-50Q-38-50-41-8Z', k.ten) +
    '<g class="kr-yuz">' + yuz(k, ifade) + '</g>' + s[1] + (k.boyunda ? '' : kulaklik());
}
function kulaklik() { return yol('M-47-2Q-52-69 0-69Q52-69 47-2', 0, '#26343c', 7) + yol('M-24-63Q0-72 24-63', 0, '#4d626c', 4) + kutu(-57, -14, 17, 38, '#26343c', 8) + kutu(40, -14, 17, 38, '#26343c', 8) + kutu(-54, -5, 5, 20, '#e8a33d', 2) + kutu(49, -5, 5, 20, '#e8a33d', 2); }
function govde(k) {
  var g = yol('M-18 62Q-66 72-80 98Q-90 124-92 170H92Q90 124 80 98Q66 72 18 62Q0 84-18 62Z', k.ust) + (k.sus || '');
  if (k.boyunda) g += yol('M-34 78Q-30 104 0 104Q30 104 34 78', 0, '#26343c', 7) + kutu(-47, 60, 20, 34, '#26343c', 9) + kutu(27, 60, 20, 34, '#26343c', 9) + kutu(-43, 68, 5, 18, '#7fb7c9', 2) + kutu(38, 68, 5, 18, '#7fb7c9', 2);
  return g;
}
function kollar(k) { // masanın üstünde birleşen kollar
  return yol('M-78 112Q-96 146-70 152L-26 156M78 112Q96 146 70 152L26 156', 0, k.kolGolge, 29) + yol('M-78 112Q-96 146-70 151L-26 155M78 112Q96 146 70 151L26 155', 0, k.ust, 25) +
    yol('M-28 143Q-8 138 8 146Q18 152 12 162Q-2 170-28 167Z', k.ten) + yol('M28 143Q10 139-4 147Q-14 154-6 163Q6 170 28 167Z', k.ten, k.golge, 1.6) + yol('M-4 152L10 151M-5 157L9 157', 0, k.golge, 1.6);
}
function kisi(k, ifade) { return bas(k, ifade).replace('%GOVDE%', govde(k)); }

/* Masadaki eşyalar (merkez 0,0; yaklaşık 130x90) */
var ESYA = {
  kirpi: kutu(-28, 34, 74, 12, '#d9c9a4', 2) + kutu(-32, 28, 74, 12, '#f3e8cb', 2) +
    '<g transform="rotate(-6)">' + kutu(-60, -50, 122, 84, '#fffaf0', 3) + yol('M-60-34H62M-60-18H62M-60-2H62M-60 14H62', 0, '#d8e4ea', 1.2) +
    yol('M-52 16Q-52 6-34 6Q-14 6-14 16Q-14 27-34 27Q-52 27-52 16Z', '#8cc7dc', '#3c7d96', 2.4) + yol('M-18 16L-4 27', 0, '#a8662f', 5) +
    yol('M-6 24L-9 10L-4 12L-6-6L2 0L3-20L12-10L18-28L24-15L35-26L36-11L48-14L45 0L54 4Q50 26 24 27Z', '#8a5a3a', '#5a3720', 2) + yol('M-4 25Q-12 14 2 6Q18 2 20 14Q20 27 4 27Z', '#f0cfa0', '#5a3720', 2) + elips(2, 12, 2, 2.4, KOYU) + elips(-8, 18, 3, 2.6, KOYU) + yol('M1 20Q6 23 10 19', 0, KOYU, 1.8) + yol('M6 28v4M22 28v4M36 26v5', 0, '#5a3720', 3) + '</g>',
  dizlik: '<circle cx="-24" cy="-2" r="37" fill="#f6efd9"/>' + yol('M-61-4Q-38-14-24-2Q-16 18-26 35M-24-2Q-14-24-32-38M-56 16Q-40 0-19 9M-10-36Q-4-18-17-12M12-10Q-2 2-21 5M2 24Q-8 18-20 20', 0, '#33689a', 2.6) + yol('M-61-4Q-38-14-24-2Q-14-24-32-38Q-58-32-61-4Z', '#f2bd48', '#33689a', 2.6) + '<circle cx="-24" cy="-2" r="37" fill="none" stroke="#33689a" stroke-width="2.6"/>' +
    [[26, 12, -8], [48, 26, 6]].map(function (p) { return yer(p[0], p[1], yol('M-17-22Q0-28 17-22L19 20Q0 27-19 20Z', '#27364a', '#17222f', 2) + yol('M-12-10Q0-18 12-10L13 8Q0 16-13 8Z', '#465d7a') + yol('M-16-17Q0-22 16-17', 0, '#ef8a3a', 3), 'rotate(' + p[2] + ')'); }).join(''),
  eldiven: '<circle cx="-28" cy="0" r="34" fill="#fbf8ee" stroke="#2b3238" stroke-width="2.6"/>' + yol('M-28-13L-15-4L-20 11H-36L-41-4Z', '#2b3238') + yol('M-28-13V-33M-15-4L4-10M-20 11L-10 28M-36 11L-46 28M-41-4L-60-10', 0, '#2b3238', 2.6) + yol('M-36-33Q-28-26-20-33ZM4-12Q-3-2 5 6ZM-12 30Q-10 22-2 22ZM-44 30Q-46 22-54 22ZM-60-12Q-53-2-61 6Z', '#2b3238') +
    [[24, 12, -14, 1], [52, 18, 10, -1]].map(function (p) { return yer(p[0], p[1], yol('M-13 26V4Q-25 0-22-10Q-17-14-12-4V-24Q-8-30-4-24V-6V-28Q0-34 4-28V-6V-25Q8-31 12-25V26Z', '#6fa05a', '#3e6534', 2) + kutu(-14, 20, 27, 9, '#e9cf8b', 3) + [[-6, 2], [2, 6], [8, 0], [-2, 12], [7, 12]].map(function (n) { return elips(n[0], n[1], 1.7, 1.7, '#dcefc9'); }).join(''), 'rotate(' + p[2] + ') scale(' + p[3] + ' 1)'); }).join(''),
  harita: '<g transform="rotate(-4)">' + yol('M-66-36H52V38H-66Z', '#f4e7c6', '#b99a62', 2) + yol('M-58-20H46M-58 4H10V32M-30-34V32M14-34V4H46M-10 4V-20M30 4V34M-58 22H-30', 0, '#c98f4a', 5) + yol('M-58-20H46M-58 4H10V32M-30-34V32M14-34V4H46M-10 4V-20M30 4V34M-58 22H-30', 0, '#fff8e4', 2.4) +
    kutu(-54, -14, 18, 12, '#9cc29a', 2) + kutu(-24, 10, 26, 14, '#d98b74', 2) + kutu(-4, -14, 13, 12, '#8aa9c4', 1) + yol('M-2-14Q-4-24 3-23L5-28L8-24L12-28L13-22Q14-16 9-14Z', '#e8903c', '#7a4518', 1.4) + kutu(20, -14, 22, 12, '#d9b557', 2) + yol('M36 32q3-5 5 0t5-1', 0, '#28456b', 2) +
    yol('M52-36Q64-38 64-26V46Q64 38 52 38Z', '#e3cf9f', '#b99a62', 2) + yol('M-66-36Q-78-38-78-26V46Q-78 38-66 38Z', '#e3cf9f', '#b99a62', 2) + '</g>',
  harfler: '<g transform="rotate(-5)">' + kutu(-60, -44, 122, 82, '#fffaf0', 3) + '<g font-family="Lexend,sans-serif" font-weight="800" font-size="27" fill="#24364f" text-anchor="middle"><text x="-40" y="-12">A</text><text x="-14" y="-12">B</text><text x="14" y="-12">C</text><text x="42" y="-12">Ç</text><text x="-40" y="24">D</text><text x="-14" y="24">E</text><text x="14" y="24">F</text></g>' + yol('M-54-8H56M-54 28H56', 0, '#c8d6dd', 1.4) + '</g>' + yer(46, 26, kutu(-5, -30, 11, 46, '#d2503c', 3) + yol('M-5 16H6L1 26Z', '#24364f') + kutu(-5, -30, 11, 9, '#8f2f22', 3), 'rotate(38)')
};

/* ---------- Konuklar ----------
   s: soru, y: yanıt, i: yüz ifadesi, k: öyküdeki dayanak (hikayeler.js'ten birebir), c: 1 ise yanıt çıkarımdır,
   a: hangi sorudan sonra açılır (devam sorusu), e: 1 ise masadaki eşyanın sorusu */
var KONUK = [
  { id: 'zeynep', ad: 'Zeynep', eki: 'Zeynep’i', ile: 'Zeynep’le', oyku: 'acik-kapi', baslik: 'Açık Kapı', kume: 'gerilim', esya: 'kirpi', ses: 294,
    ten: '#f0c39c', golge: '#d99f74', sac: 'uzun', sacR: '#4a2c20', toka: '#e9b43c', ust: '#e0a22f', kolGolge: '#b97f1c', sus: yol('M-18 62Q0 84 18 62L12 60Q0 72-12 60Z', '#fff7e6') + yol('M0 76V168', 0, '#b97f1c', 2.4) + elips(6, 96, 2.6, 2.6, '#fff7e6') + elips(6, 118, 2.6, 2.6, '#fff7e6'),
    giris: 'Konuğumuz Zeynep. Cuma günü sınıfa kirpileri anlattı, on iki kart hazırlamıştı. Çarşamba gecesi ise yatağında dönüp durmuştu.',
    ipucu: ['Zorlanınca önce çıkış yolu arar, sonra kalmayı dener.', 'Sevdiği konu açılınca ayrıntı verir, elleriyle anlatır.', 'Küçük yardımları fark eder, bazen biraz geç.'],
    adlar: ['Ya Sesim Çıkmazsa?', 'Açık Kalan Kapı', 'Kirpiler Yüzer mi?'], duygular: ['Kaygı', 'Rahatlama'],
    veda: 'Zeynep çıkarken stüdyonun kapısına baktı ve gülümsedi. Kapıyı açık bırakmıştın.',
    soru: [
      { s: 'Sunumdan önce, çarşamba gecesi neden uyuyamadın?', y: 'Kartlarım hazırdı, hepsini ezberlemiştim. Aklım yine de “ya” ile başlayan cümleler kuruyordu. Ya karışırsa, ya sesim çıkmazsa? Hazır olmak başkaymış, içinin rahat olması başka.', i: 'dusun', k: 'Ya kartlar karışırsa? Ya herkes ona bakarken sesi çıkmazsa?' },
      { s: 'O “ya” cümlelerinden biri gerçek oldu mu?', y: 'Oldu! Üçüncü kart elimden kayıp sıraların altına girdi. Emir uzattı ama kaldığım yeri bulamadım. Ben de karta bakmadan rampayı anlattım. Meğer en iyi bildiğim yer orasıymış.', i: 'gul', k: 'Zeynep kaldığı yeri bulamadı. O da kartlara bakmadan rampayı anlattı.', a: 0 },
      { s: 'Öğretmenine “Hasta olabilirim” derken aslında ne demek istiyordun?', y: 'Galiba “Çekiniyorum” demek istiyordum. Hasta olmak daha kolay söyleniyor. Hakan Öğretmen gülmedi, “Neyin var?” diye sıkıştırmadı da. Boş sınıfta bir kez denememi önerdi.', i: 'mahcup', k: '“Ben cuma günü hasta olabilirim,” dedi. Öğretmen gülmedi.' },
      { s: 'Bir daha sunum olsa yine “Hasta olabilirim” der misin?', y: 'Demem herhalde. “Önce bir kez boş sınıfta deneyebilir miyim?” derim. Dizlerim yine titreyebilir. Titreyen dizlerle de kirpi anlatılıyor, onu gördüm.', i: 'sakin', c: 1, k: 'Cuma günü adı okununca dizleri titredi.', a: 2 },
      { s: 'Boş sınıfta kapının açık durması ne işe yaradı?', y: 'İstediğim an çıkabileceğimi bilince çıkmam gerekmedi. Önce gözüm hep kapıya kayıyordu. Beşinci karttan sonra bakmayı unutmuşum.', i: 'sakin', k: 'Beşinci karttan sonra kapıya bakmayı unuttu.' },
      { s: 'Peki cuma günü kapı yine açık mıydı?', y: 'Açıkmış. Ben ancak zil çalıp herkes dışarı koşunca gördüm. Hakan Öğretmen bunu hiç söylememişti. Sessizce yapılan yardımı insan sonradan fark ediyor.', i: 'saskin', k: 'Hakan Öğretmen sınıfın kapısını bütün ders açık bırakmıştı.', a: 4 },
      { s: 'Nazlı cevabını bildiği bir soruyu neden sordu sence?', y: 'Kirpilerin yüzebildiğini biliyordu, kartları birlikte yazmıştık. Ama ben ilk karttan sonra susup kalmıştım. Bana yeniden başlayacak bir yer açtı bence.', i: 'gul', k: 'Cevabı biliyordu aslında, kartları birlikte yazmışlardı.' },
      { s: 'Masadaki bu şişman kirpiyi kim çizdi?', y: 'Nazlı! Sunumdan sonra defterinden koparıp önüme itti. Yanında havuzla rampa da var. Hiç konuşmadan “İyi geçti” demenin bir yoluymuş gibi geldi bana.', i: 'gul', k: 'Sayfada bir havuz, bir rampa ve epey şişman bir kirpi vardı.', e: 1 }
    ] },
  { id: 'mert', ad: 'Mert', eki: 'Mert’i', ile: 'Mert’le', oyku: 'yagmurdan-sonra', baslik: 'Yağmurdan Sonra', kume: 'kendilik', esya: 'dizlik', ses: 220,
    ten: '#e0a878', golge: '#c08556', sac: 'kisa', sacR: '#231a1a', ust: '#2f5f8f', kolGolge: '#204567', sus: yol('M-18 62Q-34 74-30 84Q0 104 30 84Q34 74 18 62Q0 84-18 62Z', '#25507a') + yol('M-9 92V116M9 92V116', 0, '#f0e6d0', 3),
    giris: 'Konuğumuz Mert. Voleybol seçmelerine girdi ama listede adını bulamadı. Aynı gün, yağmurdan sonra, sahada çekçekle su itiyordu.',
    ipucu: ['İlk anda “Önemli değil” deyip geçiştirebilir.', 'Üzgünken bile merakı ağır basar, soru sorar.', 'İnatçıdır. Bir kez daha denemeyi sever.'],
    adlar: ['Kâğıdın Arkası', 'Saçağın Altında', 'Bir Daha'], duygular: ['Hayal kırıklığı', 'Umut'],
    veda: 'Mert dizliklerini çantasına koydu. Kapıdan çıkarken görünmez bir topa servis atıyordu.',
    soru: [
      { s: 'Listede adını göremeyince ne yaptın?', y: 'Üç kez okudum. Sonra kâğıdı çevirip arkasına baktım. Arkada ne yazacaksa artık! İnsan inanmak istemeyince her yere bakıyormuş.', i: 'mahcup', k: 'Üçüncüde kâğıdın arkasına bile baktı.' },
      { s: 'O an yanındakilerden ne duymak isterdin?', y: 'Bilmem. “Boş ver” deseler içerlerdim galiba. Belki hiçbir şey demeden yanımda dursalar yeterdi. Selin de önce bir süre yağmura bakmıştı, acele etmemişti.', i: 'dusun', c: 1, k: 'Selin bir süre yağmura baktı.', a: 0 },
      { s: '“Önemli değil” dedin. Önemli değil miydi?', y: 'Önemliydi.', i: 'uzgun', k: 'Hayal kırıklığı boğazında bir düğüm gibi duruyordu.' },
      { s: 'Öyleyse kimse sormadan neden “Önemli değil” dedin?', y: 'Sorsalar anlatmam gerekecekti. Boğazımda bir düğüm vardı. O düğümün yanından ancak iki kelime geçiyordu, ben de o ikisini söyledim.', i: 'uzgun', k: '“Önemli değil,” dedi yanındakilere. Kimse bir şey sormamıştı.', a: 2 },
      { s: 'Selin takımdaydı. Onunla konuşmak zor oldu mu?', y: 'Önce yüzümü öbür tarafa döndüm. Onun adı en üstteydi, benimki hiç yoktu. Sonra geçen yıl kendisinin de listede olmadığını söyledi. Dönüp “Sen mi?” dedim. Konuşma oradan başladı.', i: 'saskin', k: '“Geçen yıl ben de yoktum listede,” dedi.' },
      { s: 'Bu dizliklerin hikâyesi ne?', y: 'Ablam ilk maaşıyla aldı. Liste asıldığı gün çantamdaydılar, çanta iki kat ağır geldi. Yağmur dinince sahada taktım. Takımda değildim ama dizlik takmak için listeye bakmıyorlarmış.', i: 'sakin', k: 'Ablası onları ilk maaşıyla almıştı.', e: 1 },
      { s: 'Eve gidince ablana ne anlattın?', y: 'Önce listeyi söyledim, onu kısa kestim. Sonra üçüncü topun fileyi sıyırıp geçtiğini anlattım. Onu epey uzattım. Selin’in sırılsıklam oluşunu da ekledim.', i: 'gul', c: 1, k: 'Üçüncü top fileyi sıyırdı, karşıya düştü, birikintinin içinde su sıçrattı.', a: 5 },
      { s: 'Şubattaki seçmede adın yine olmazsa?', y: 'Yine üzülürüm, hem de çok. Kâğıdın arkasına da bakabilirim. Ama artık servis atarken geri kaçtığımı biliyorum. Neye çalışacağını bilmek, hiç bilmemekten iyi.', i: 'dusun', c: 1, k: '“Sen atarken geri kaçıyorsun,” dedi.' }
    ] },
  { id: 'ece', ad: 'Ece', eki: 'Ece’yi', ile: 'Ece’yle', oyku: 'yeni-takim', baslik: 'Yeni Takım', kume: 'kendilik', esya: 'eldiven', ses: 330,
    ten: '#f6cfae', golge: '#dfa882', sac: 'atkuyrugu', sacR: '#a4532a', toka: '#2f8f7a', cil: 1, ust: '#2f8f7a', kolGolge: '#1f6757', sus: yol('M-18 62Q0 84 18 62L25 65Q0 96-25 65Z', '#f6f1df') + yol('M-60 78L-74 104M60 78L74 104', 0, '#f6f1df', 4),
    giris: 'Konuğumuz Ece. İki yıldır birlikte futbol oynadığı Defne takıma seçildi, kendi adı ise listede yoktu. Hem sevindi hem kıskandı.',
    ipucu: ['İki duyguyu birbirine karıştırmadan yan yana koyar.', 'Kendine de dürüst davranmaya çalışır, bu bazen canını sıkar.', 'Sevincini saklar ama yüzünden okunur.'],
    adlar: ['İkisi Birden', 'Simidin Büyük Parçası', 'Beş Tane Daha'], duygular: ['Kıskançlık', 'Sevinç'],
    veda: 'Ece saate baktı. Halı sahada Defne bekliyordu, beş şut daha atacaktı.',
    soru: [
      { s: 'Defne “Seçildim!” deyince ilk ne hissettin?', y: 'Sevindim, gerçekten. Yaz boyu kaç top peşinde koştuğunu ben biliyorum. Sonra omzunun üstünden listeyi gördüm. Adım yedeklerde bile yoktu. Ona hâlâ sarılıyordum.', i: 'uzgun', k: 'Kendi adı yedeklerde bile yoktu.' },
      { s: 'İki duygu aynı anda nasıl taşınıyor?', y: 'Sakar sakar. “Ne güzel” diyorum, sesim kupkuru çıkıyor. Birini saklayınca öbürü de sahte duruyor. İkisini de söyleyince biraz hafifledi. Bitmedi ama hafifledi.', i: 'dusun', k: '“Senin adına seviniyorum. Ama kıskanıyorum da.', a: 0 },
      { s: 'Aklından “Keşke bugün kötü oynasa” geçince kendine kızdın mı?', y: 'Yanaklarım yandı. “Ben böyle biri miyim?” diye düşündüm. Sonra şunu gördüm: Aklımdan bir şey geçmesi, onu yapmam demek değil. Yine de içimde tutmadım, akşam babama anlattım.', i: 'mahcup', k: 'Bu düşünce ona ait olamazdı. Ama ya aitse?' },
      { s: 'Babanla konuşunca altından ne çıktı?', y: 'Defne’nin yerinde değil, yanında olmak istiyormuşum. Babam ütü yapıyordu, başını kaldırmadan sordu. Yüzüme baksaydı belki bu kadar kolay söyleyemezdim.', i: 'dusun', k: '“Yanında olmak isterdim.” Sesi titredi.', a: 2 },
      { s: 'Kıskandığını arkadaşına söylemek zor değil miydi?', y: 'Zordu, bana kırılabilirdi. O simidini ikiye böldü, büyük parçayı uzattı. Meğer takımda kimseyi tanımıyormuş, soyunma odasında konuşacak kimsesi yokmuş. Ben sussam bunu bilmeyecektim.', i: 'saskin', k: 'Defne elindeki simidi ikiye böldü, büyük parçayı uzattı.' },
      { s: 'Masadakiler kaleci eldiveni mi?', y: 'Hayır, Defne’nin babasının bahçe eldivenleri! Kaleye onlarla geçti. İlk on yedi şutumun çoğu dışarı gitti zaten, eldivenlere pek iş düşmedi.', i: 'gul', k: 'eldiven yerine babasının bahçe eldivenlerini taktı', e: 1 },
      { s: 'On sekizinci şut girince neden bağırmadın?', y: 'Bağırsam bir kerelik bir şey olacaktı. Topu alıp aynı noktaya koydum, yine olacak mı diye. İçimden epey gürültü yaptım ama. Defne anlamıştır.', i: 'gul', k: 'Yüzündeki gururu saklamaya çalışıyordu.', a: 5 },
      { s: 'Pazartesi tribünde otururken ne olacak sence?', y: 'Defne diye bağıracağım. On numaralı formayı görünce içim yine burkulabilir. Burkulursa da kalkıp gitmem. İkisi aynı koltuğa sığıyor, artık biliyorum.', i: 'sakin', c: 1, k: '“Gelir misin?” “Gelirim,” dedi Ece.' }
    ] },
  { id: 'asya', ad: 'Asya', eki: 'Asya’yı', ile: 'Asya’yla', oyku: 'haritanin-kosesi', baslik: 'Haritanın Köşesi', kume: 'ofke', esya: 'harita', ses: 262,
    ten: '#c98d60', golge: '#a66c42', sac: 'kivircik', sacR: '#2a1c1e', kas: '#2a1c1e', gozluk: 1, ust: '#8f3148', kolGolge: '#6a2033', sus: yol('M-19 62Q0 86 19 62', 0, '#b8506a', 8),
    giris: 'Konuğumuz Asya. Mahallesinin haritasını on altı günde çizdi. Öğretmeni ise haritayı sınıf arkadaşı Bora’nın yaptığını sandı.',
    ipucu: ['Net konuşur. Az söz söyler ama yerini bulur.', 'Kızınca önce yürür, cümlesini sonra seçer.', 'Haritasından söz açılınca ayağa kalkıp anlatabilir.'],
    adlar: ['Üç Tur, Tek Cümle', 'Sağ Alt Köşe', 'Trafodaki Kedi'], duygular: ['Öfke', 'Gurur'],
    veda: 'Asya haritayı rulo yaptı. Ayrılmadan stüdyonun mahallede hangi sokağa düştüğünü de sordu.',
    soru: [
      { s: 'Bir harita neden on altı gün sürer?', y: 'Çünkü içinde bütün sokaklar var. Çıkmazlar, kedilerin uyuduğu trafo, kapanan sinemanın yeri. Bunları atlasam daha çabuk biterdi ama bizim mahalle olmazdı.', i: 'sakin', k: 'çıkmazlar, kedilerin uyuduğu trafo, kapanan sinemanın yeri' },
      { s: 'Kapanan sinemanın yerini nereden buldun?', y: 'Dedemin eski biletlerinden. Öğretmen de sordu bunu. Önce tek cümleyle cevap verdim, sonra tahtaya geçmişim. Ders bitti, ben hâlâ anlatıyordum.', i: 'gul', k: 'Ders bitti, o hâlâ anlatıyordu.', a: 0 },
      { s: 'Öğretmen “Bora, bu olağanüstü” deyince ne oldu?', y: 'Kulaklarım uğuldadı. Bora önce bana baktı, sonra yere. “Biraz uğraştık” dedi. O “uğraştık”ın içinde ben de vardım güya ama adım yoktu. Sonra zil çaldı.', i: 'kizgin', k: '“Biraz uğraştık,” dedi. Zil çaldı.' },
      { s: 'Haritayı yırtmak istemişsin. Seni ne durdurdu?', y: 'Trafonun üstündeki kedi. Parmaklarım kâğıdın kenarındaydı, onu gördüm. Kızdığım şey harita değildi ki. Elimi çekip bahçeye çıktım.', i: 'dusun', k: 'Sonra trafonun üstündeki minik kediyi gördü, elini çekti.' },
      { s: 'Bahçede üç tur atarken ne değişti?', y: 'Öfkem gitmedi, cümlelerim değişti. İlk turdakiler çok ağırdı. Üçüncü turda tek bir tane kaldı. Bora’ya onu söyledim: “Haritayı ben çizdim.”', i: 'sakin', k: 'Üçüncü turda geriye tek bir tane kaldı.', a: 3 },
      { s: 'Bora sınıfta doğruyu söyledi. Konu kapandı mı?', y: 'Hayır.', i: 'kizgin', k: '“Bana hâlâ kızgın mısın?” “Evet,” dedi Asya.' },
      { s: 'Kapanmadıysa şimdi neresindesin?', y: 'Ortalarda bir yerde. Kulakları kıpkırmızıyken herkesin önünde söyledi, bunu görüyorum. Ama üç yıldır yan yana oturuyoruz, sabah susmasını beklemezdim. Kızgınlığım azaldı, kırgınlığım daha yavaş.', i: 'uzgun', c: 1, k: '“Ama sabahki kadar değil.”', a: 5 },
      { s: 'Haritanın sağ alt köşesinde ne yazıyor?', y: 'Benim adım, ince uçlu kalemle. Sonra kalemi Bora’ya uzattım, çünkü metni o yazmıştı. Hak neyse o. Yalnız onunki küçük harflerle.', i: 'gul', k: '“Metni sen yazdın,” dedi. “Onu da yaz. Küçük harflerle.”', e: 1 }
    ] },
  { id: 'yusuf', ad: 'Yusuf', eki: 'Yusuf’u', ile: 'Yusuf’la', oyku: 'sessiz-kulaklik', baslik: 'Sessiz Kulaklık', kume: 'bag', esya: 'harfler', ses: 196,
    ten: '#a86f48', golge: '#855231', sac: 'dalgali', sacR: '#1d1516', boyunda: 1, ust: '#66788f', kolGolge: '#4a5a6f', sus: yol('M-18 62Q-38 70-36 82Q0 110 36 82Q38 70 18 62Q0 84-18 62Z', '#55667c'),
    giris: 'Konuğumuz Yusuf. Annesinin tayini çıkınca ekim ortasında okul değiştirdi. Üç hafta boyunca yemekhanede kulaklığıyla tek başına oturdu.',
    ipucu: ['Az konuşur, çevresindeki sesleri iyi duyar.', 'Zorlandığını hemen söylemez, “İyi” der geçer.', 'Becerdiği bir iş olunca sesi güçlenir.'],
    adlar: ['Kulaklıkta Ne Var?', 'İki Çeşit Sessizlik', 'Düz Yazılan Harfler'], duygular: ['Yalnızlık', 'Umut'],
    veda: 'Yusuf çıkarken kulaklığını stüdyonun hoparlörüne yaklaştırdı. Bu kez gerçekten bir şey çalıyordu.',
    soru: [
      { s: 'Yemekhanede kulaklığında ne çalıyordu?', y: 'Hiçbir şey.', i: 'mahcup', k: 'Yusuf’un kulaklığında hiçbir şey çalmıyordu.' },
      { s: 'Çalmıyorsa neden takıyordun?', y: 'Takınca tek başına oturmayı ben seçmişim gibi duruyordu. Çıkarınca yalnızca tek başına oturuyordum. İşin tuhafı, bütün masaları duyuyordum. Yalnız benim masamda ses yoktu.', i: 'uzgun', k: 'Kulaklık takılıyken yemekhanede tek başına oturmak bir tercih gibi görünüyordu', a: 0 },
      { s: 'Annene “İyi” diyormuşsun. O “iyi”nin içinde neler vardı?', y: 'Boş bir masa, tanımadığım yüzler, eski mutfağımızdaki sarı masa. Söylesem özlem de sofraya oturacaktı. “İyi” deyince kapıda bekler sanıyordum.', i: 'uzgun', k: 'Söz ederlerse özlem de sofraya oturacaktı.' },
      { s: 'Annenin “Benimki de” deyişi sana şimdi ne düşündürüyor?', y: 'Benimkiyle aynı sesmiş. O da yeni bir yere gelmişti, belki o da öğlenleri yalnızdı. İkimiz de öbürü üzülmesin diye susuyormuşuz. Keşke daha önce sorsaydım.', i: 'dusun', c: 1, k: 'Annesi de aynı sesle “Benimki de,” diyordu.', a: 2 },
      { s: 'Ilgaz sorunca neden bir şarkı adı uydurmadın?', y: 'Uyduracaktım, aklıma bir tane bile gelmedi. “Hiçbir şey” deyince yüzüm yandı. O ise gülmedi, geçen yıl iki hafta aynı sayfayı okuduğunu anlattı.', i: 'mahcup', k: 'Yusuf bir şarkı adı uyduracaktı. Aklına hiçbir şey gelmedi.' },
      { s: 'Ilgaz’la susmak, tek başına susmaktan farklı mıydı?', y: 'Farklıydı. Aynı yemekhane, aynı gürültü. Ama karşımda mercimeğine limon sıkan biri vardı. Konuşmasak da biriyle yemek yiyordum.', i: 'sakin', k: 'Garip olan, bu sessizliğin ötekine benzememesiydi.' },
      { s: 'Bu kalın harfleri sen mi yazdın?', y: 'Evet, alfabenin tamamı var. Çizemem ama düz harf yazarım, eski okulda pankartları ben yazıyordum. Buradaki afişlerin harfleri hep sağa kayıyormuş. Kütüphaneye onun için gidiyorum.', i: 'gul', k: 'Bir kâğıda alfabenin bütün harflerini kalın kalın yazıyordu.', e: 1 },
      { s: 'Perşembe kulaklığında ne çalacak?', y: 'Daha karar vermedim. Seçiyorum, vazgeçiyorum, yeniden seçiyorum. Sırayla dinleyeceğiz çünkü. Üç hafta sonra ilk kez kulaklığın içi önemli oldu.', i: 'gul', c: 1, k: 'İçinde bir şey çalsın ama, sırayla dinleriz.', a: 6 }
    ] }
];
var BASLAR = ['Hangi an', 'Ne zaman fark ettin ki', 'Şimdi olsa', 'Sence o sırada', 'O an içinden', 'En zor yeri']; // soru başlangıçları

/* ---------- Stüdyo ---------- */
function studyo(k, ifade) {
  var sunger = '', i, j;
  for (i = 0; i < 6; i++) for (j = 0; j < 5; j++) sunger += yol('M' + (18 + i * 40) + ' ' + (92 + j * 33) + 'h34l-17 12z', (i + j) % 2 ? '#2c5a66' : '#27525e') + yol('M' + (18 + i * 40) + ' ' + (92 + j * 33) + 'l17 12v15l-17 0z', '#214853');
  var cubuk = ''; for (i = 0; i < 9; i++) cubuk += '<rect class="kr-cubuk" style="--n:' + i + '" x="' + (-42 + i * 9.6) + '" y="-30" width="6" height="22" rx="1.5" fill="' + (i > 6 ? '#ef7b45' : i > 4 ? '#f2c14e' : '#7fd1a5') + '"/>';
  return '<svg viewBox="0 0 560 340" aria-hidden="true" focusable="false">' + kutu(0, 0, 560, 340, '#1e4350') + sunger +
    // pencere: gece göğünde yüzen ada
    kutu(388, 24, 148, 124, '#c98f52', 6) + kutu(396, 32, 132, 108, '#12304a', 3) + elips(500, 58, 13, 13, '#ffe9b0') + elips(494, 54, 12, 12, '#12304a') + '<g fill="#f7e8c4"><circle cx="412" cy="50" r="1.8"/><circle cx="446" cy="42" r="1.4"/><circle cx="470" cy="72" r="1.6"/><circle cx="516" cy="92" r="1.5"/><circle cx="410" cy="92" r="1.3"/></g>' +
    yol('M426 104Q456 92 488 104Q480 120 466 124Q458 134 450 124Q434 120 426 104Z', '#8a6a4c') + yol('M424 104Q456 88 490 104Q456 112 424 104Z', '#5f9f6b') + yol('M446 100V84L455 76L464 84V100Z', '#f6e3bd') + yol('M443 86L455 74L467 86', 0, '#c65f3d', 4) + kutu(452, 88, 6, 7, '#ffc95c') + yol('M476 100V90', 0, '#6b4a30', 3) + elips(476, 86, 7, 8, '#4c8a59') + kutu(459, 32, 4, 108, '#c98f52') +
    // yayın lambası
    '<g class="kr-lamba">' + kutu(24, 22, 132, 44, '#10252d', 9) + '<rect class="kr-lamba-ic" x="29" y="27" width="122" height="34" rx="6"/><text x="90" y="52" text-anchor="middle" font-family="Lexend,sans-serif" font-weight="700" font-size="20" letter-spacing="1.5">YAYINDA</text></g>' +
    yer(270, 128, '<g class="kr-konuk">' + kisi(k, ifade) + '</g>') +
    // masa
    yol('M0 262Q280 248 560 262V340H0Z', '#b87a45') + yol('M0 262Q280 248 560 262V268Q280 254 0 268Z', '#d59a5f') + yol('M0 318Q280 304 560 318V340H0Z', '#8c5830') + yol('M40 296Q120 288 190 290M360 300Q430 296 520 304', 0, '#a66a39', 2.4) +
    '<g class="kr-golge" opacity=".22">' + elips(100, 292, 74, 9, '#2b1408') + elips(272, 296, 96, 8, '#2b1408') + elips(462, 302, 72, 8, '#2b1408') + '</g>' +
    yer(270, 128, kollar(k)) + '<g class="kr-esya">' + kutu(20, 196, 156, 108, 'transparent') + yer(100, 250, ESYA[k.esya]) + '</g>' +
    // ses masası
    yer(462, 286, yol('M-62-40H62L70 14H-70Z', '#22323a') + yol('M-70 14H70V22H-70Z', '#162228') + kutu(-50, -35, 100, 31, '#0f1c21', 3) + '<g>' + cubuk + '</g>' + [-48, -24, 0, 24, 48].map(function (x, n) { return elips(x, 5, 6.5, 5, '#d8c9a8') + yol('M' + x + ' 5l' + [3, -3, 0, 4, -2][n] + '-4', 0, '#22323a', 2); }).join('')) +
    // mikrofon ve kolu
    yol('M392 268V206L356 196', 0, '#10181c', 9) + yol('M392 268V206L356 196', 0, '#5c727c', 4.5) + elips(392, 206, 7, 7, '#10181c') + elips(392, 270, 22, 6, '#10181c') +
    yer(344, 194, yol('M-14-20Q-14-30 0-30Q14-30 14-20V14Q14 24 0 24Q-14 24-14 14Z', '#c7d2d4', '#10181c', 3) + yol('M-13-18H13M-13-10H13M-13-2H13M-6-28V4M0-29V4M6-28V4', 0, '#7f9298', 1.6) + kutu(-14, 5, 28, 8, '#e2683c'), 'rotate(-24)') +
    '<g class="kr-dalga" fill="none" stroke="#ffd98f" stroke-width="3.4" stroke-linecap="round"><path d="M364 158q9 7 9 19"/><path d="M374 146q15 11 15 31"/><path d="M384 134q21 15 21 42"/></g></svg>';
}
function portre(k, ifade) { return '<svg viewBox="-76 -84 152 176" aria-hidden="true" focusable="false">' + kisi(k, ifade || 'sakin') + '</svg>'; }

var KAPAK = '<svg viewBox="0 0 320 180"><path fill="#1e4350" d="M0 0h320v180H0z"/>' + (function () { var s = '', i, j; for (i = 0; i < 9; i++) for (j = 0; j < 4; j++) s += yol('M' + (i * 38 - 6) + ' ' + (j * 34 + 4) + 'h30l-15 11z', (i + j) % 2 ? '#2c5a66' : '#27525e'); return s; })() +
  kutu(16, 14, 60, 20, '#10252d', 5) + kutu(19, 17, 54, 14, '#e5533b', 3) + kutu(28, 22, 36, 4, '#ffe4d2', 2) +
  yer(92, 88, kisi(KONUK[0], 'gul').replace('class="kr-ac" opacity="0"', 'class="kr-ac"'), 'scale(.86)') + yer(258, 100, kisi(KONUK[4], 'sakin'), 'scale(.72)') +
  yol('M0 150Q160 140 320 150V180H0Z', '#b87a45') + yol('M0 150Q160 140 320 150V154Q160 144 0 154Z', '#d59a5f') +
  yol('M176 160V122', 0, '#10181c', 6) + elips(176, 163, 24, 6, '#10181c') + yer(176, 96, yol('M-17-22Q-17-38 0-38Q17-38 17-22V16Q17 30 0 30Q-17 30-17 16Z', '#c7d2d4', '#10181c', 3.4) + yol('M-16-22H16M-16-12H16M-16-2H16M-8-35V6M0-37V6M8-35V6', 0, '#7f9298', 1.8) + kutu(-17, 7, 34, 9, '#e2683c')) +
  yol('M202 78q8 8 8 20t-8 20M150 78q-8 8-8 20t8 20', 0, '#ffd98f', 3.4) +
  yer(40, 162, kutu(-28, -13, 60, 26, '#fff8e6', 2) + yol('M-20-5H18M-20 2H22M-20 9H8', 0, '#8fa7b0', 2.4) + yol('M20 10L40-14', 0, '#d2503c', 5) + yol('M20 10L23 5', 0, '#26343c', 5), 'rotate(-7)') + '</svg>';

DO.atolye.ekle({
  id: 'karakterle-roportaj', ad: 'Karakterle Röportaj', oda: 'anla', ikon: 'mic', sure: '5 dk', sira: 7, kapak: KAPAK,
  ozet: 'Öykü karakteri stüdyoda. Sorunu sor, yanıtın içindeki yeni soruyu yakala.',
  kur: function (kok, a) {
    var el = a.el, sesli = false, dur = null, bitince = null, simdi = null, k = null;
    var d = a.yukle(null) || {}; d.sor = d.sor || {}; d.bitti = d.bitti || {};
    function sakla() { a.kaydet(d); }
    function kayitlar() { return d.sor[k.id] || (d.sor[k.id] = []); }
    function ac(g) { return typeof g === 'number' ? k.soru[g] : g; }

    kok.append(el('p', { class: 'giris' }, 'Bu akşamın sunucusu sensin. Konuğunu seç, defterinden bir soru sor. Bazı yanıtlar yeni bir soru doğurur, kulağın onda olsun. En az üç soru sorunca yayını bitirebilirsin.'));

    /* Konuk seçimi */
    var secim = el('div', { class: 'kr-konuklar', role: 'group', 'aria-label': 'Konuk seç' }); kok.append(secim);
    var konukD = KONUK.map(function (x) {
      var b = el('button', { type: 'button', class: 'kr-kd', 'data-kume': x.kume, onclick: function () { if (x !== k) konukSec(x); } }, [el('span', { class: 'kr-portre', html: portre(x) }), el('strong', {}, x.ad), el('small', {}, x.baslik), el('span', { class: 'kr-bitti' }, [a.ikon('check'), el('span', { class: 'gizli-metin' }, 'Yayını yapıldı')])]);
      secim.append(b); return b;
    });

    /* Stüdyo: sahne + altyazı */
    var sahne = el('div', { class: 'kr-sahne' }), soruY = el('p', { class: 'kr-soruy' }), kim = el('p', { class: 'kr-kim' }), yanit = el('p', { class: 'kr-yanit', 'aria-hidden': 'true' }), okunan = el('p', { class: 'gizli-metin', role: 'status' });
    var dayanakD = el('button', { type: 'button', class: 'kr-dd', 'aria-expanded': 'false', 'aria-controls': 'kr-dayanak', onclick: function () { var v = dayanak.hidden; dayanak.hidden = !v; dayanakD.setAttribute('aria-expanded', String(v)); } }, [a.ikon('book-open'), 'Bu, öyküde var mı?']);
    var dayanak = el('div', { class: 'kr-dayanak', id: 'kr-dayanak', hidden: true });
    var sesD = el('button', { type: 'button', class: 'kr-dd', 'aria-pressed': 'false', onclick: function () { sesli = !sesli; sesD.setAttribute('aria-pressed', String(sesli)); sesD.replaceChildren(a.ikon(sesli ? 'volume-2' : 'volume-x'), sesli ? 'Stüdyo sesi açık' : 'Stüdyo sesi kapalı'); if (sesli) cingil(); } }, [a.ikon('volume-x'), 'Stüdyo sesi kapalı']);
    var altyazi = el('div', { class: 'kr-alt' }, [soruY, kim, yanit, okunan, el('div', { class: 'kr-altd' }, [dayanakD, sesD]), dayanak]);
    yanit.addEventListener('click', function () { kes(); });
    var studyoK = el('div', { class: 'kr-studyo' }, [sahne, altyazi]);

    /* Soru defteri */
    var liste = el('ul', { class: 'kr-sorular' }), bitirD = el('button', { type: 'button', class: 'dugme', onclick: yayiniBitir }, [a.ikon('radio'), 'Yayını bitir']);
    var defter = el('section', { class: 'kr-defter', 'aria-labelledby': 'kr-db' }, [el('h3', { id: 'kr-db' }, 'Soru defterin'), liste, el('p', { class: 'kr-defter-alt' }, 'Sorduğun soruyu yeniden sorabilirsin. Masadaki eşyaya dokunursan onun sorusu sorulur. Kendi sorunu yazacağın sayfa hemen aşağıda.')]);
    kok.append(el('div', { class: 'kr-iki' }, [studyoK, defter]));
    var satirlar = [];

    /* Kendi sorusu */
    var kendi = el('section', { class: 'kr-kendi', 'aria-labelledby': 'kr-kb' }); kok.append(kendi);
    var sayacP = el('p', { class: 'kr-sayac', role: 'status' }), sonuc = el('div', { class: 'kr-son' }, [sayacP, bitirD]); kok.append(sonuc);
    var kayit = el('div', { class: 'kr-kayitK' }); kok.append(kayit);
    var oykuK = el('details', { class: 'kr-oyku' }); kok.append(oykuK);

    function cingil() { [392, 494, 587, 784].forEach(function (hz, i) { a.nota(hz, .5, { guc: .07, gecik: i * .13, tur: 'triangle' }); }); }
    function ifadeKoy(ad) { sahne.querySelector('.kr-yuz').innerHTML = yuz(k, ad); }
    function kes() { if (dur) dur(); dur = null; Array.from(yanit.children).forEach(function (s) { s.className = 'var'; }); studyoK.classList.remove('konusuyor'); var f = bitince; bitince = null; if (f) f(); }
    // o: {s, y, i, k, c}; sunucu: true ise tanıtım metni
    function konus(o, sunucu, son) {
      kes(); simdi = o; bitince = son || null;
      soruY.hidden = sunucu; soruY.textContent = sunucu ? '' : o.s;
      kim.textContent = sunucu ? 'Sen' : k.ad + (o.kendi ? ' (senin yazdığın yanıt)' : '');
      yanit.replaceChildren(); o.y.split(/\s+/).forEach(function (w, i) { if (i) yanit.append(' '); yanit.append(el('span', {}, w)); });
      okunan.textContent = (sunucu ? '' : k.ad + ': ') + o.y;
      ifadeKoy(o.i || 'sakin'); dayanak.hidden = true; dayanakD.setAttribute('aria-expanded', 'false'); dayanakD.hidden = !!(sunucu || o.kendi);
      if (o.k) dayanak.replaceChildren(el('p', {}, o.c ? 'Hayır, bu bir çıkarım. ' + k.eki + ' öyküdeki şu yere bakarak konuşturduk:' : 'Evet, bu yanıtın dayandığı yer:'), el('blockquote', {}, o.k), el('p', { class: 'kr-kaynak' }, k.baslik));
      var sz = Array.from(yanit.children);
      if (a.sakin) { kes(); return; }
      if (!sunucu) studyoK.classList.add('konusuyor');
      var n = 0; dur = a.kare(function (t) {
        while (n < sz.length && t > .25 + n * .115) { sz[n].className = 'var'; if (sesli && !sunucu && n % 2 === 0) a.nota(k.ses * [1, 1.12, .94, 1.06, .89][n % 5], .13, { guc: .035, tur: 'triangle' }); n++; }
        if (n >= sz.length && t > .7 + n * .115) { dur = null; kes(); return false; }
      });
    }
    function gorunsun(h) { var g = kok.closest('.at-govde'); if (!g) return; var y = h.getBoundingClientRect().top - g.getBoundingClientRect().top; if (y < 0 || y > 90) g.scrollTo({ top: g.scrollTop + y - 10, behavior: a.sakin ? 'auto' : 'smooth' }); }

    function sayac() { var n = kayitlar().length; sayacP.textContent = n > 2 ? n + ' soru soruldu. Yayını bitirebilir ya da sormayı sürdürebilirsin.' : n ? 'Yayını bitirmek için ' + (3 - n) + ' soru daha sor.' : 'Yayını bitirmek için en az üç soru sor.'; }
    function sorulduMu(i) { return kayitlar().indexOf(i) > -1; }
    function defteriTazele(yeni) {
      satirlar.forEach(function (li, i) {
        var q = k.soru[i], once = li.hidden; li.hidden = q.a != null && !sorulduMu(q.a); li.classList.toggle('soruldu', sorulduMu(i));
        li.querySelector('.kr-iz').textContent = sorulduMu(i) ? 'Soruldu' : q.a != null ? 'Yanıttan doğan soru' : '';
        li.classList.toggle('yeni', !!(yeni && once && !li.hidden)); if (yeni && once && !li.hidden) a.bildir('Bu yanıt defterine yeni bir soru düşürdü.');
      });
    }
    function sorSoru(i) {
      if (!studyoK.classList.contains('yayinda')) { studyoK.classList.add('yayinda'); if (sesli) cingil(); }
      kayitKapat(); if (!sorulduMu(i)) { kayitlar().push(i); sakla(); } sayac();
      satirlar[i].classList.remove('yeni'); satirlar[i].classList.add('soruldu'); satirlar[i].querySelector('.kr-iz').textContent = 'Soruldu';
      gorunsun(studyoK); konus(k.soru[i], false, function () { defteriTazele(true); });
    }

    function kendiKur() {
      var ad = k.ad, sAl = el('textarea', { class: 'alan', id: 'kr-ks', rows: '2', maxlength: '180', placeholder: 'Örneğin: O gün eve dönerken ne düşündün?' }), yAl = el('textarea', { class: 'alan', id: 'kr-ky', rows: '4', maxlength: '500' });
      var ifd = 'sakin';
      var yuzler = el('fieldset', { class: 'kr-yuzler' }, [el('legend', {}, 'Bunu söylerken yüzü nasıl olurdu?')].concat(Object.keys(IFADE).map(function (f) {
        return el('label', {}, [el('input', { type: 'radio', name: 'kr-yuz', value: f, checked: f === ifd, onchange: function () { ifd = f; } }), el('span', { class: 'kr-mini', html: '<svg viewBox="-60 -72 120 132" aria-hidden="true">' + bas(k, f).replace('%GOVDE%', '') + '</svg>' }), el('span', {}, IFADE[f].ad)]);
      })));
      kendi.replaceChildren(el('h3', { id: 'kr-kb' }, 'Kendi sorunu sor'), el('p', {}, 'Defterde olmayan bir soru yaz. Sonra ' + ad + ' olsa ne derdi, onu düşün. Kesin bir karşılığı yok, öyküdeki ipuçları sana yol gösterir.'),
        el('div', { class: 'kr-alanlar' }, [
          el('div', { class: 'kr-al' }, [el('label', { for: 'kr-ks' }, 'Sorun'), el('div', { class: 'kr-baslar' }, BASLAR.map(function (b) { return el('button', { type: 'button', class: 'kr-bas', onclick: function () { sAl.value = b + ' '; sAl.focus(); } }, b + '…'); })), sAl]),
          el('div', { class: 'kr-ip' }, [el('h4', {}, k.eki + ' düşünürken'), el('ul', { class: 'liste' }, k.ipucu.map(function (x) { return el('li', {}, x); }))]),
          el('div', { class: 'kr-al' }, [el('label', { for: 'kr-ky' }, ad + ' ne derdi? Onun ağzından yaz.'), yAl]), yuzler]),
        el('div', { class: 'at-dugmeler' }, el('button', { type: 'button', class: 'dugme ikincil', onclick: function () {
          var s = sAl.value.trim(), y = yAl.value.trim();
          if (!s) { a.bildir('Önce sorunu yaz.'); sAl.focus(); return; }
          if (!y) { a.bildir('Bir de yanıtı düşün, tek cümle yeter.'); yAl.focus(); return; }
          var o = { s: s, y: y, i: ifd, kendi: 1 }; kayitlar().push(o); sakla(); sayac(); studyoK.classList.add('yayinda'); kayitKapat(); gorunsun(studyoK);
          konus(o, false, function () { a.bildir('Sorun yayına girdi. Başka bir okur ' + ad + ' için bambaşka bir yanıt yazabilir, o da olur.'); }); sAl.value = ''; yAl.value = '';
        } }, [a.ikon('mic'), 'Yayına al'])));
      a.guvenli(sAl); a.guvenli(yAl);
    }

    function kayitKapat() { kayit.replaceChildren(); sonuc.hidden = false; var b = kok.querySelector('.at-bitis'); if (b) b.remove(); }
    function yayiniBitir() {
      kes(); var g = kayitlar().map(ac); if (g.length < 3) { a.bildir('Yayın henüz çok kısa. En az üç soru sorunca bitirebilirsin.'); gorunsun(defter); return; }
      var baslik = k.adlar[0], sec = -1, adA = el('input', { type: 'text', class: 'alan', id: 'kr-pa', maxlength: '60', value: baslik, oninput: function () { baslik = adA.value.trim(); } });
      var sp = el('div', { class: 'kr-adlar' }, k.adlar.map(function (x) { return el('button', { type: 'button', class: 'kr-bas', onclick: function () { adA.value = baslik = x; } }, x); }));
      var sayfa = el('section', { class: 'kr-kayit', tabindex: '-1', 'aria-labelledby': 'kr-yk' }, [el('h3', { id: 'kr-yk' }, 'Yayın kaydı: ' + k.ad),
        el('div', { class: 'kr-al' }, [el('label', { for: 'kr-pa' }, 'Programının adı'), adA, sp]),
        el('fieldset', { class: 'kr-dokum' }, [el('legend', {}, 'Dinleyicilere tek bir yanıtı yeniden dinletecek olsan hangisini seçerdin?')].concat(g.map(function (o, i) {
          var satir = el('label', {}, [el('input', { type: 'radio', name: 'kr-sec', value: String(i), onchange: function () { sec = i; } }), el('span', {}, [el('strong', {}, o.s), el('span', { class: 'kr-dy' }, o.y), o.kendi ? el('small', {}, 'Bu soruyu ve yanıtı sen yazdın') : null])]);
          return !o.kendi ? satir : el('div', { class: 'kr-kendim' }, [satir, el('button', { type: 'button', class: 'dugme sade', 'aria-label': 'Yazdığın soruyu sil: ' + o.s, onclick: function () {
            var l = kayitlar(), n = l.indexOf(o); if (n > -1) l.splice(n, 1); sakla(); sayac(); if (simdi === o) konus({ y: k.giris, i: 'sakin' }, true); a.bildir('Yazdığın soru ve yanıt silindi.'); kayitKapat(); if (l.length > 2) yayiniBitir(); else gorunsun(defter);
          } }, [a.ikon('trash-2'), 'Sil'])]);
        }))),
        el('div', { class: 'at-dugmeler' }, [el('button', { type: 'button', class: 'dugme', onclick: function () {
          if (sec < 0) { a.bildir('Yeniden dinletmek istediğin yanıtı işaretle.'); return; }
          var o = g[sec], prg = baslik || k.adlar[0]; d.bitti[k.id] = 1; d.sor[k.id] = []; sakla(); konukTazele(); kayit.replaceChildren();
          d.sor[k.id] = kayitlar().concat(g.map(function (x) { var n = k.soru.indexOf(x); return n > -1 ? n : x; }));
          a.bitir({ baslik: '“' + prg + '” yayından çıktı', metin: k.veda + ' Senin seçtiğin yanıt dinleyicide kaldı. ' + (o.c || o.kendi ? 'O yanıt öyküde yazmıyordu, karakteri tanıyarak düşünüldü.' : 'O yanıtın izi öyküde de duruyor.'), duygular: k.duygular, not: k.ile + ' röportaj, “' + prg + '”. Sorum: ' + o.s + ' Aklımda kalan yanıt: ' + o.y });
        } }, [a.ikon('check'), 'Kaydı tamamla']), el('button', { type: 'button', class: 'dugme ikincil', onclick: function () {
          a.yazdir(el('div', { class: 'at-karakterle-roportaj' }, el('div', { class: 'kr-baski' }, [el('h2', {}, baslik || k.adlar[0]), el('p', {}, k.ile + ' röportaj. Öykü: ' + k.baslik + ', DUYGU-OKU'), el('p', {}, k.giris)].concat(g.map(function (o) { return el('div', {}, [el('h4', {}, o.s), el('p', {}, k.ad + ': ' + o.y)]); })))));
        } }, [a.ikon('printer'), 'Röportajı yazdır'])])]);
      kayitKapat(); sonuc.hidden = true; kayit.append(sayfa); a.guvenli(adA); sayfa.focus({ preventScroll: true }); gorunsun(sayfa);
    }

    function konukTazele() { KONUK.forEach(function (x, i) { konukD[i].setAttribute('aria-pressed', String(x === k)); konukD[i].classList.toggle('bitti', !!d.bitti[x.id]); }); }
    function konukSec(x, ilk) {
      kes(); k = x; d.konuk = x.id; if (!ilk) sakla(); konukTazele(); kayitKapat();
      studyoK.dataset.kume = defter.dataset.kume = kendi.dataset.kume = k.kume; studyoK.classList.toggle('yayinda', kayitlar().length > 0); sahne.innerHTML = studyo(k, 'sakin');
      var es = sahne.querySelector('.kr-esya'), ei = k.soru.findIndex(function (q) { return q.e; }); es.addEventListener('click', function () { sorSoru(ei); });
      satirlar = k.soru.map(function (q, i) { return el('li', {}, el('button', { type: 'button', onclick: function () { sorSoru(i); } }, [a.ikon('message-circle'), el('span', {}, [el('span', { class: 'kr-iz' }), ' ', q.s])])); }); liste.replaceChildren.apply(liste, satirlar);
      defteriTazele(); sayac(); kendiKur();
      var h = DO.hikaye && DO.hikaye(k.oyku); oykuK.hidden = !h; oykuK.open = false;
      if (h) oykuK.replaceChildren(el('summary', {}, 'Öyküyü hatırlamak istersen: ' + h.baslik), el('div', {}, h.paragraflar.map(function (p) { return el('p', {}, p.replace(/\[\[[^|\]]*\|([^\]]*)\]\]/g, '$1')); })));
      konus({ y: k.giris, i: 'sakin' }, true);
    }
    konukSec(KONUK.find(function (x) { return x.id === d.konuk; }) || KONUK[0], true);
    return function () { bitince = null; if (dur) dur(); };
  }
});
