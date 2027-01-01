// KARAKTERİNİ TASARLA: öykü karakteri çizim masası ve karakter kartı
// Figür 400x560'lık bir sahnede durur: baş (200,150), kalça y=345, ayak tabanı y=520.

/* ---------- Çizim yardımcıları ---------- */
var sayac = 0;
function koyu(h, k) { var n = parseInt(h.slice(1), 16); k = k == null ? .72 : k; return '#' + [n >> 16, n >> 8 & 255, n & 255].map(c => ('0' + Math.min(255, Math.round(c * k)).toString(16)).slice(-2)).join(''); }
function yol(d, r, ek) { return '<path d="' + d + '" fill="' + r + '" ' + (ek || '') + '/>'; }
function parca(d, r, ek) { return yol(d, r, 'stroke="' + koyu(r) + '" stroke-width="2.4" stroke-linejoin="round" ' + (ek || '')); }
function cizgi(d, r, k, ek) { return '<path d="' + d + '" fill="none" stroke="' + r + '" stroke-width="' + (k || 2.4) + '" stroke-linejoin="round" ' + (ek || 'stroke-linecap="round"') + '/>'; }
function daire(x, y, c, r, ek) { return '<circle cx="' + x + '" cy="' + y + '" r="' + c + '" fill="' + r + '" ' + (ek || '') + '/>'; }
function elips(x, y, a, b, r, ek) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + r + '" ' + (ek || '') + '/>'; }
function kutu(x, y, g, h, r, k, ek) { return '<rect x="' + x + '" y="' + y + '" width="' + g + '" height="' + h + '" rx="' + (k || 0) + '" fill="' + r + '" ' + (ek || '') + '/>'; }
function kontur(r) { return 'stroke="' + koyu(r) + '" stroke-width="2.4"'; }
function grup(ic, ek) { return '<g ' + (ek || '') + '>' + ic + '</g>'; }
// Kalın çizgiyle kol ve bacak: altta koyu kenar, üstte renk
function boru(yolu, r, g, uc) { return cizgi(yolu, koyu(r), g + 4.8, uc) + cizgi(yolu, r, g, uc); }
function tekrar(n, f) { var s = ''; for (var i = 0; i < n; i++) s += f(i); return s; }

/* ---------- Seçenekler: [anahtar, ad, anlatımda geçecek söz] ---------- */
var TEN = [['#fbdcc4', 'Açık pembe'], ['#f3c6a0', 'Açık buğday'], ['#dfa577', 'Buğday'], ['#c08355', 'Esmer'], ['#94603c', 'Koyu esmer'], ['#68412b', 'Koyu kahve']];
var SAC_RENK = [['#2b2526', 'Siyah'], ['#4d3226', 'Koyu kahve'], ['#80522f', 'Kestane'], ['#ab5530', 'Kızıl'], ['#d3a052', 'Sarı'], ['#a9a7ab', 'Gümüş'], ['#5c4a8f', 'Mor'], ['#23747c', 'Petrol']];
var KUMAS = [['#c9493f', 'Kırmızı'], ['#e08a35', 'Turuncu'], ['#e6bb4a', 'Hardal'], ['#4f9463', 'Yeşil'], ['#2f7f8c', 'Petrol'], ['#3f62a3', 'Mavi'], ['#7d5a9c', 'Mor'], ['#d77f97', 'Pembe'], ['#46505f', 'Kömür'], ['#ded3bd', 'Krem']];
var SAC = [['cok', 'Çok kısa', 'çok kısa saçlı'], ['kisa', 'Yana taralı', 'yana taralı saçlı'], ['daginik', 'Dağınık', 'dağınık saçlı'], ['kivir', 'Kısa kıvırcık', 'kısa kıvırcık saçlı'], ['bulut', 'Bulut gibi', 'bulut gibi kabarık saçlı'], ['kut', 'Kâküllü küt', 'kâküllü küt saçlı'], ['uzun', 'Uzun dalgalı', 'uzun dalgalı saçlı'], ['orgu', 'İki örgü', 'iki örgülü'], ['kuyruk', 'At kuyruğu', 'at kuyruklu'], ['topuz', 'Topuz', 'topuzlu'], ['ortu', 'Başörtüsü', 'başörtülü']];
var IFADE = [['sakin', 'Sakin'], ['gulen', 'Gülen'], ['merak', 'Kaşı havada'], ['dalgin', 'Dalgın'], ['kacan', 'Gözünü kaçıran'], ['sasir', 'Ağzı açık kalan']];
var UST = [['tisort', 'Tişört', 'tişörtlü'], ['kazak', 'Çizgili kazak', 'çizgili kazaklı'], ['kapson', 'Kapüşonlu', 'kapüşonlu giymiş'], ['yelek', 'Yelek ve gömlek', 'gömleğinin üstüne yelek giymiş'], ['yagmur', 'Yağmurluk', 'yağmurluklu'], ['salopet', 'Salopet', 'salopetli']];
var ALT = [['pantolon', 'Pantolon'], ['bol', 'Bol pantolon'], ['sort', 'Şort'], ['etek', 'Etek ve tayt']];
var AYAK = [['spor', 'Spor ayakkabı'], ['bot', 'Bot'], ['cizme', 'Lastik çizme']];
var ESYA = [['gozluk', 'Gözlük', '150 100 100 100', 'gözlüklü'], ['cihaz', 'İşitme cihazı', '208 112 64 64', 'işitme cihazı var'], ['cil', 'Çil', '155 125 90 72', 'çilleri var'], ['bere', 'Bere', '130 50 140 140', 'bereli'], ['kulaklik', 'Kulaklık', '130 70 140 140', 'kulaklığı başında'], ['atki', 'Atkı', '130 170 140 140', 'atkılı'], ['sirt', 'Sırt çantası', '110 190 180 180', 'sırtında çanta'], ['capraz', 'Omuz çantası', '110 200 180 180', 'omuz çantalı']];
var YAN = [['yok', 'Kimse yok'], ['kedi', 'Kedi', 'yanında bir kedi'], ['kopek', 'Köpek', 'yanında bir köpek'], ['serce', 'Serçe', 'omzunda bir serçe']];
// Duruş: kol = [omuz, dirsek, el] noktaları; dy = gövdenin inişi (oturanlar)
var DURUS = {
  rahat: { ad: 'Rahat duran', soz: 'rahatça duruyor', sol: [147, 290, 152, 344], sag: [253, 290, 248, 344] },
  el: { ad: 'El sallayan', soz: 'el sallıyor', sol: [147, 290, 152, 344], sag: [286, 258, 292, 192], elSag: 'acik' },
  anlat: { ad: 'Bir şey anlatan', soz: 'heyecanla bir şey anlatıyor', sol: [118, 276, 80, 240], sag: [282, 276, 320, 240], elSol: 'acik', elSag: 'acik' },
  dusun: { ad: 'Düşünen', soz: 'düşünüyor', sol: [146, 292, 226, 300], sag: [264, 284, 221, 208], egim: 4 },
  kitap: { ad: 'Kitabına sarılan', soz: 'kitabına sarılmış', sol: [138, 292, 188, 314], sag: [262, 292, 212, 298], on: 'kitap' },
  bel: { ad: 'Elleri belinde', soz: 'elleri belinde duruyor', sol: [106, 282, 152, 326], sag: [294, 282, 248, 326] },
  cep: { ad: 'Elleri cebinde', soz: 'elleri cebinde', sol: [134, 296, 158, 354], sag: [266, 296, 242, 354], egim: -3, on: 'cep' },
  yol: { ad: 'Yola çıkan', soz: 'yola çıkmış', sol: [136, 280, 172, 318], sag: [272, 284, 280, 338], bacak: 'adim', egim: -2 },
  otur: { ad: 'Sandıkta oturan', soz: 'bir sandığın üstünde oturuyor', sol: [136, 296, 166, 346], sag: [264, 296, 234, 346], dy: 58, altlik: 'sandik' },
  teker: { ad: 'Tekerlekli sandalyede', soz: 'tekerlekli sandalyesinde', sol: [122, 292, 122, 344], sag: [278, 292, 278, 344], dy: 50, altlik: 'teker' }
};

/* ---------- Figür ---------- */
var BASLIK_YUZ = 'M158 142C156 96 244 96 242 142C242 180 222 201 200 201C178 201 158 180 158 142Z';
function yuz(d) {
  var t = d.ten, k = koyu(t, .68), g = '#2a2226', ag = koyu(t, .42), s = '';
  s += elips(157, 152, 8, 11, t, kontur(t)) + elips(243, 152, 8, 11, t, kontur(t)) + parca(BASLIK_YUZ, t);
  s += elips(173, 171, 10, 6.5, '#d8443f', 'opacity="' + (d.ifade === 'kacan' ? .34 : .17) + '"') + elips(227, 171, 10, 6.5, '#d8443f', 'opacity="' + (d.ifade === 'kacan' ? .34 : .17) + '"');
  if (var_(d, 'cil')) s += [[170, 164], [177, 169], [168, 173], [181, 163], [230, 164], [223, 169], [232, 173], [219, 163], [196, 168], [205, 169]].map(n => daire(n[0], n[1], 1.5, k)).join('');
  s += cizgi('M200 157q-4 7 1 9', k, 2.4);
  var kas = koyu(d.sac === 'ortu' ? '#4d3226' : d.sacR, .8); if (d.sacR === '#2b2526' && t === '#68412b') kas = '#1c1212';
  var goz = (x, y, a, b) => elips(x, y, a, b, g) + daire(x + 1.6, y - 2.2, 1.5, '#fff');
  var F = {
    sakin: () => goz(182, 153, 4.6, 5.8) + goz(218, 153, 4.6, 5.8) + cizgi('M174 139q8-4 15-1M211 138q7-3 15 1', kas, 3.2) + cizgi('M188 179q12 8 24 0', ag, 2.8),
    gulen: () => cizgi('M175 155q7-9 14 0M211 155q7-9 14 0', g, 3.2) + cizgi('M174 138q8-5 15-1M211 137q7-4 15 1', kas, 3.2) + yol('M184 175q16 5 32 0q-3 17-16 17t-16-17z', '#7c2430') + yol('M190 187q10-6 20 0q-4 5-10 5t-10-5z', '#e58a8a'),
    merak: () => goz(182, 153, 5, 6.4) + goz(218, 153, 5, 6.4) + cizgi('M174 141q8-3 15 0', kas, 3.2) + cizgi('M210 132q8-7 17 0', kas, 3.2) + cizgi('M190 181q10 4 20-3', ag, 2.8),
    dalgin: () => elips(182, 153, 8, 7, '#fff') + elips(218, 153, 8, 7, '#fff') + elips(185.5, 150.5, 4.2, 4.6, g) + elips(221.5, 150.5, 4.2, 4.6, g) + cizgi('M173 149q9-6 18 0M209 149q9-6 18 0', g, 2.8) + cizgi('M174 138q8-4 15 0M211 138q7-4 15 0', kas, 3.2) + cizgi('M193 181q7 2 14 0', ag, 2.8),
    kacan: () => elips(182, 153, 8, 6.5, '#fff') + elips(218, 153, 8, 6.5, '#fff') + elips(178.5, 156, 4.2, 4, g) + elips(214.5, 156, 4.2, 4, g) + cizgi('M173 151q9-5 18 0M209 151q9-5 18 0', g, 2.8) + cizgi('M174 140q8-5 15-3M211 137q7-2 15 3', kas, 3.2) + cizgi('M190 181q5-3 10 0t10-1', ag, 2.8),
    sasir: () => goz(182, 153, 5.4, 7) + goz(218, 153, 5.4, 7) + cizgi('M173 134q8-6 16-1M211 133q8-5 16 1', kas, 3.2) + elips(200, 183, 6, 7.5, '#7c2430')
  };
  s += F[d.ifade]();
  return s;
}
function var_(d, e) { return d.esya.indexOf(e) >= 0; }
function bukleler(l, r) { return l.map(b => daire(b[0], b[1], b[2], koyu(r))).join('') + l.map(b => daire(b[0], b[1], b[2] - 2.4, r)).join(''); }
// Üst üste binen boğumlardan örgü
function orgu(x, y, n, r, tk, yon) { return tekrar(n, i => grup(elips(x + yon * i * 1.2 + (i % 2 ? 3 : -3), y + i * 14, 11 - i * .5, 9.5, r, kontur(r)), 'transform="rotate(' + (i % 2 ? 24 : -24) + ' ' + x + ' ' + (y + i * 14) + ')"')) + parca('M' + (x + yon * n * 1.2 - 5) + ' ' + (y + n * 14 + 2) + 'h10l4 17q-9 6-18 0z', r) + kutu(x + yon * n * 1.2 - 7, y + n * 14 - 5, 14, 8, tk, 3, kontur(tk)); }
var TARALI = 'M154 154C142 80 258 80 246 154C243 134 230 121 200 121C170 121 157 134 154 154Z';
function sacArka(d) {
  var r = d.sacR, t = { };
  t.bulut = () => bukleler([[146, 176, 24], [254, 176, 24], [134, 148, 26], [266, 148, 26], [140, 116, 27], [260, 116, 27], [162, 92, 27], [238, 92, 27], [200, 84, 30]], r) + elips(200, 142, 64, 52, r);
  t.kut = () => parca('M148 144C138 78 262 78 252 144L258 206Q200 220 142 206Z', r);
  t.uzun = () => parca('M148 144C138 78 262 78 252 144C254 178 272 196 262 226C256 246 274 262 262 288Q232 302 200 294Q168 302 138 288C126 262 144 246 138 226C128 196 146 178 148 144Z', r);
  t.kuyruk = () => parca('M224 104C262 78 296 112 288 156C284 184 292 206 276 232C268 214 262 214 256 222C264 190 262 152 236 128Z', r) + cizgi('M250 112C272 122 278 152 274 190', koyu(r), 2);
  t.topuz = () => daire(200, 82, 24, r, kontur(r)) + cizgi('M184 78q14-14 30-4M186 90q16-10 28 0', koyu(r), 2);
  t.orgu = () => parca('M150 146C142 80 258 80 250 146C252 176 246 200 228 208H172C154 200 148 176 150 146Z', r);
  return t[d.sac] ? t[d.sac]() : '';
}
function sacOn(d) {
  var r = d.sacR, k = koyu(r), t = {
    cok: () => parca('M156 146C150 88 250 88 244 146C240 128 230 120 200 119C170 120 160 128 156 146Z', r),
    kisa: () => parca('M154 154C140 78 258 74 246 154C244 140 241 132 236 126C214 131 188 125 176 113C172 126 160 134 154 154Z', r) + cizgi('M182 106q22 14 46 11', k, 2),
    daginik: () => parca('M154 154C144 130 146 112 155 104L148 91L167 94L170 78L187 88L199 73L210 87L229 77L231 93L251 92L245 106C255 118 254 134 246 154C243 138 240 131 234 125L222 133L216 121L203 132L193 119L180 132L171 121C162 129 157 138 154 154Z', r),
    kivir: () => bukleler([[156, 138, 12], [244, 138, 12], [157, 120, 14], [243, 120, 14], [168, 105, 15], [232, 105, 15], [185, 97, 16], [216, 97, 16], [200, 95, 16], [178, 117, 12], [200, 115, 13], [222, 117, 12]], r),
    bulut: () => bukleler([[156, 132, 14], [244, 132, 14], [166, 115, 15], [234, 115, 15], [183, 107, 15], [217, 107, 15], [200, 105, 15]], r),
    kut: () => parca('M150 152C142 78 258 78 250 152L254 202Q244 209 236 202L239 138Q200 126 161 138L164 202Q156 209 146 202Z', r) + cizgi('M182 112l-3 20M200 110v18M218 112l3 20', k, 2),
    uzun: () => parca('M200 98C172 104 162 128 160 152C158 178 166 196 154 220C140 200 144 170 149 142C154 104 178 86 200 88C222 86 246 104 251 142C256 170 260 200 246 220C234 196 242 178 240 152C238 128 228 104 200 98Z', r),
    ayrik: () => parca('M200 99C174 104 162 124 158 158C146 140 150 92 200 89C250 92 254 140 242 158C238 124 226 104 200 99Z', r) + cizgi('M200 90v8', k, 2),
    toplu: () => parca(TARALI, r) + cizgi('M172 112q10-12 22-15M206 97q14 2 24 14', k, 2)
  };
  t.orgu = t.ayrik; t.kuyruk = t.topuz = t.toplu;
  if (d.sac === 'ortu') { var o = d.ortuR; return '<path fill-rule="evenodd" d="M200 86C150 86 142 134 146 172C148 200 156 212 146 232Q200 266 254 232C244 212 252 200 254 172C258 134 250 86 200 86ZM200 113C172 113 164 134 164 153C164 182 183 200 200 200C217 200 236 182 236 153C236 134 228 113 200 113Z" fill="' + o + '" ' + kontur(o) + ' stroke-linejoin="round"/>' + cizgi('M156 192q20 30 62 34M170 100q-16 16-17 42M238 206q-8 14-22 22', koyu(o), 2); }
  return t[d.sac]();
}
function sapka(d) {
  var r = d.ustR === '#c9493f' ? '#2f7f8c' : '#c9493f';
  if (var_(d, 'bere')) return daire(200, 70, 12, '#f0e6d2', kontur('#f0e6d2')) + parca('M150 128C146 64 254 64 250 128Z', r) + parca('M153 116H247Q255 116 255 127T247 138H153Q145 138 145 127T153 116Z', koyu(r, 1.18)) + tekrar(9, i => cizgi('M' + (160 + i * 10) + ' 121v12', koyu(r, .85), 2));
  return '';
}
function bas(d, kat) {
  var sap = var_(d, 'bere'), id = 'kt-k' + (++sayac);
  // Şapka takılınca saçın tepesi şapkanın altında kalsın
  function kes(s) { return sap && s ? '<clipPath id="' + id + '"><path d="M0 250L142 122H258L400 250V620H0Z"/></clipPath><g clip-path="url(#' + id + ')">' + s + '</g>' : s; }
  if (kat === 'arka') return sap && d.sac === 'bulut' ? bukleler([[138, 154, 20], [262, 154, 20], [146, 180, 22], [254, 180, 22]], d.sacR) : kes(sacArka(d));
  var s = yuz(d) + kes(sacOn(d));
  if (var_(d, 'gozluk')) s += '<g fill="#fff" fill-opacity=".22" stroke="#3b3140" stroke-width="3.2"><circle cx="181" cy="154" r="14.5"/><circle cx="219" cy="154" r="14.5"/><path d="M195.5 152q4.5-4 9 0M166.5 151l-9-3M233.5 151l9-3" fill="none"/></g>';
  if (var_(d, 'cihaz')) s += elips(243, 152, 8, 11, d.ten, kontur(d.ten)) + cizgi('M243 139q11 1 10 14q-1 9-7 11', '#35688d', 8) + cizgi('M243 139q11 1 10 14q-1 9-7 11', '#6db3e2', 4.6) + daire(243, 160, 3.6, '#e9f4fb', kontur('#6db3e2'));
  if (var_(d, 'kulaklik')) s += (sap ? '' : cizgi('M150 150C138 66 262 66 250 150', '#2f3542', 9) + cizgi('M150 150C138 66 262 66 250 150', '#596377', 4)) + kutu(141, 134, 17, 36, '#e08a35', 8, kontur('#e08a35')) + kutu(242, 134, 17, 36, '#e08a35', 8, kontur('#e08a35'));
  return s + sapka(d);
}
var GOVDE = 'M178 212Q200 224 222 212L245 220Q256 225 256 242L250 346Q200 354 150 346L144 242Q144 225 155 220Z';
function ustGiysi(d, otur) {
  var r = d.ustR, k = koyu(r), acik = '#f4ecdd', id = 'kt-g' + (++sayac), s = '';
  var yaka = cizgi('M179 213Q200 236 221 213', k, 3);
  if (d.ust === 'tisort') s = parca(GOVDE, r) + yaka + daire(200, 272, 14, r === '#ded3bd' ? '#c9493f' : '#f4ecdd') + cizgi('M187 277q6.5-7 13 0t13 0', r, 3.4);
  if (d.ust === 'kazak') s = '<clipPath id="' + id + '"><path d="' + GOVDE + '"/></clipPath>' + yol(GOVDE, r) + grup(tekrar(4, i => kutu(130, 244 + i * 26, 140, 11, r === '#ded3bd' ? '#8a9aa8' : '#f4ecdd')), 'clip-path="url(#' + id + ')"') + yol(GOVDE, 'none', kontur(r) + ' stroke-linejoin="round"') + parca('M177 210Q200 230 223 210L226 219Q200 240 174 219Z', r);
  if (d.ust === 'kapson') s = parca(GOVDE, r) + parca('M176 210Q200 250 224 210Q236 222 214 240Q200 250 186 240Q164 222 176 210Z', koyu(r, .88)) + cizgi('M190 243v26M210 243v22', acik, 3) + parca('M172 298H228L238 332H162Z', koyu(r, .92));
  if (d.ust === 'yelek') s = parca(GOVDE, acik) + parca('M172 214L200 262L228 214L243 220Q247 232 246 250L250 346Q200 354 150 346L154 250Q153 232 157 220Z', r) + cizgi('M200 264V350', k, 2.2) + daire(207, 284, 3, acik) + daire(207, 306, 3, acik) + daire(207, 328, 3, acik) + parca('M178 210L200 226L186 240L172 216ZM222 210L200 226L214 240L228 216Z', acik);
  if (d.ust === 'yagmur') { var alt = otur ? 346 : 396; s = parca('M178 212Q200 224 222 212L245 220Q256 225 256 242L' + (otur ? 250 : 264) + ' ' + alt + 'Q200 ' + (alt + 10) + ' ' + (otur ? 150 : 136) + ' ' + alt + 'L144 242Q144 225 155 220Z', r) + cizgi('M200 236V' + (alt + 4), k, 2.4) + tekrar(otur ? 3 : 4, i => daire(208, 256 + i * 32, 4, acik, kontur(acik))) + parca('M176 210Q200 246 224 210Q240 224 214 238Q200 246 186 238Q160 224 176 210Z', koyu(r, .9)) + (otur ? '' : cizgi('M154 334h26M220 334h26', k, 3)); }
  if (d.ust === 'salopet') { var a = d.altR, ka = koyu(a); s = parca(GOVDE, r) + yaka + cizgi('M170 218L176 268M230 218L224 268', ka, 13) + cizgi('M170 218L176 268M230 218L224 268', a, 8.5) + parca('M170 262H230L234 316Q250 318 251 330L250 350H150L149 330Q150 318 166 316Z', a) + daire(177, 270, 4, '#f0d58a') + daire(223, 270, 4, '#f0d58a') + parca('M184 286H216V304Q200 316 184 304Z', koyu(a, .9)); }
  return s;
}
var DUZ = 'stroke-linecap="butt"';
function bacaklar(d, p, otur) {
  var r = d.altR, tay = d.altR === '#46505f' ? '#8a8fa0' : '#46505f', ten = d.ten, tip = d.alt, y0 = otur ? 350 + p.dy : 366, s = '';
  // Ayak uçları ve dizler
  var L = otur ? [[168, y0 + 14], [167, 496]] : [[173, 356], [172, 430], [170, 496]], R = otur ? [[232, y0 + 14], [233, 496]] : [[227, 356], [228, 430], [230, 496]];
  if (p.bacak === 'adim') { L = [[174, 356], [164, 430], [154, 496]]; R = [[226, 356], [238, 424], [246, 482]]; }
  function cz(n, kes) { return 'M' + (kes ? n.slice(0, -1).concat([[(n[n.length - 1][0] + n[n.length - 2][0]) / 2, (n[n.length - 1][1] + n[n.length - 2][1]) / 2 - (otur ? 6 : 18)]]) : n).map(x => x.join(' ')).join('L'); }
  // Oturunca diz yuvarlak görünür
  function bacak(n, r, g, kes) { var c = cz(n, kes); return otur ? daire(n[0][0], n[0][1], g / 2, r, 'stroke="' + koyu(r) + '" stroke-width="4.8"') + boru(c, r, g, DUZ) + daire(n[0][0], n[0][1], g / 2, r) : boru(c, r, g, DUZ); }
  function ayakkabi(n, yon) {
    var x = n[n.length - 1][0], y = n[n.length - 1][1], a = d.ayak, q = a === 'spor' ? '#f3efe6' : a === 'bot' ? '#7d5233' : '#e6bb4a', ic = '';
    if (a === 'cizme' && tip === 'bol') ic = parca('M-14 -6H14L18 20H-18Z', q) + kutu(-19, 18, 38, 6, koyu(q, .6), 2);
    else if (a === 'cizme') ic = parca('M-19 -34H19L17 4Q20 10 18 20H-18Q-20 10 -17 4Z', q) + cizgi('M-18 -26H18', koyu(q), 2) + kutu(-19, 18, 38, 6, koyu(q, .6), 2);
    else if (a === 'bot') ic = parca('M-19 -16H19L17 4Q20 10 18 20H-18Q-20 10 -17 4Z', q) + cizgi('M-7 -6H7M-7 2H7', '#f0d58a', 2.4) + kutu(-20, 18, 40, 6, '#3c2a20', 2);
    else ic = parca('M-14 -4H14Q21 8 19 20H-19Q-21 8 -14 -4Z', q) + yol('M-17 9Q0 1 17 9L18 20H-18Z', '#c9493f') + cizgi('M-6 -1H6M-7 5H7', '#8b98a5', 2.2) + kutu(-20, 18, 40, 6, '#fff', 3, 'stroke="#b9b3a6" stroke-width="1.6"');
    return grup(ic, 'transform="translate(' + (x + yon * 2) + ' ' + y + ')"');
  }
  var kalca = otur ? 'M150 ' + (y0 - 14) + 'H250L252 ' + (y0 + 14) + 'Q200 ' + (y0 + 26) + ' 148 ' + (y0 + 14) + 'Z' : 'M150 336H250L248 374Q224 384 200 376Q176 384 152 374Z';
  if (tip === 'sort' || tip === 'etek') { var ren = tip === 'sort' ? ten : tay; s += bacak(L, ren, tip === 'sort' ? 19 : 22) + bacak(R, ren, tip === 'sort' ? 19 : 22); if (tip === 'sort') s += [L, R].map(n => { var u = n[n.length - 1]; return kutu(u[0] - 11, u[1] - 22, 22, 24, '#f4ecdd', 3, kontur('#f4ecdd')); }).join(''); }
  if (tip === 'pantolon' || tip === 'bol' || tip === 'sort') {
    var g = tip === 'bol' ? 42 : tip === 'sort' ? 41 : 33, u = bacak(L, r, g, tip === 'sort'), v = bacak(R, r, g, tip === 'sort');
    s += yol(kalca, r, kontur(r) + ' stroke-linejoin="round"') + u + v + (otur ? '' : yol('M151 342H249L246 372Q222 380 200 372Q178 380 154 372Z', r) + cizgi('M200 350V376', koyu(r), 2.2));
    if (tip === 'bol') s += [L, R].map(n => { var x = n[n.length - 1]; return kutu(x[0] - 23, x[1] - 10, 46, 12, koyu(r, .86), 3, kontur(r)); }).join('');
  }
  s = ayakkabi(L, -1) + ayakkabi(R, 1) + (d.ayak === 'spor' ? s : s + (tip === 'bol' ? '' : ayakkabi(L, -1) + ayakkabi(R, 1)));
  if (tip === 'etek') s += otur ? parca('M150 ' + (y0 - 14) + 'H250L262 ' + (y0 + 36) + 'Q200 ' + (y0 + 52) + ' 138 ' + (y0 + 36) + 'Z', r) + cizgi('M178 ' + y0 + 'l-6 36M222 ' + y0 + 'l6 36', koyu(r), 2.2) : parca('M151 336H249L272 424Q200 442 128 424Z', r) + cizgi('M178 352L166 426M200 352V430M222 352L234 426', koyu(r), 2.2);
  return s;
}
function kol(d, p, yan) {
  var s = yan < 0, n = s ? p.sol : p.sag, sx = s ? 158 : 242, o = [sx, 236], e = [n[0], n[1]], h = [n[2], n[3]], kisa = d.ust === 'tisort' || d.ust === 'salopet';
  var r = d.ust === 'yelek' ? '#f4ecdd' : d.ustR, dx = h[0] - e[0], dy = h[1] - e[1], u = Math.hypot(dx, dy) || 1, b = [h[0] - dx / u * 9, h[1] - dy / u * 9], ic = '';
  function no(x) { return x[0].toFixed(1) + ' ' + x[1].toFixed(1); }
  var uzun = 'M' + no(o) + 'L' + no(e) + 'L' + no(b), el_ = '';
  if ((s ? p.elSol : p.elSag) === 'acik') { var a = Math.atan2(dy, dx); el_ = [-.62, -.2, .2, .62].map(q => 'M' + no(h) + 'L' + no([h[0] + Math.cos(a + q) * 17, h[1] + Math.sin(a + q) * 17])).concat(['M' + no(h) + 'L' + no([h[0] + Math.cos(a + (s ? 1.5 : -1.5)) * 14, h[1] + Math.sin(a + (s ? 1.5 : -1.5)) * 14])]).join(''); el_ = cizgi(el_, koyu(d.ten), 9.5) + daire(h[0], h[1], 10.5, d.ten, kontur(d.ten)) + cizgi(el_, d.ten, 5.4); }
  else el_ = daire(h[0], h[1], 10.5, d.ten, kontur(d.ten));
  if (p.on === 'cep') el_ = '';
  if (kisa) { var m = [o[0] + (e[0] - o[0]) * .62, o[1] + (e[1] - o[1]) * .62]; ic = boru(uzun, d.ten, 17) + el_ + boru('M' + no(o) + 'L' + no(m), r, 26); }
  else if (p.on === 'cep') ic = boru(uzun, r, 23);
  else { var c = [h[0] - dx / u * 13, h[1] - dy / u * 13], c2 = [h[0] - dx / u * 7, h[1] - dy / u * 7]; ic = el_ + boru('M' + no(o) + 'L' + no(e) + 'L' + no(c), r, 23) + cizgi('M' + no(c) + 'L' + no(c2), koyu(r, .86), 23, DUZ); }
  return ic;
}
var ARKADAS = {
  kedi: () => { var r = '#d98f4a'; return cizgi('M338 512q24-2 20-28q-2-10-10-8', koyu(r), 11) + cizgi('M338 512q24-2 20-28q-2-10-10-8', r, 7) + parca('M302 518Q296 478 318 470Q342 478 338 518Z', r) + yol('M310 518q0-22 10-24q10 2 10 24z', '#f6e3c8') + parca('M298 458L297 434L310 443H328L341 434L340 458Q338 476 319 476T298 458Z', r) + cizgi('M316 443v7M322 443v7', koyu(r), 2.2) + daire(311, 456, 2.6, '#2a2226') + daire(327, 456, 2.6, '#2a2226') + cizgi('M315 465q2 3 4 0q2 3 4 0', '#5a3420', 1.8) + cizgi('M296 462h-9M342 462h9', koyu(r), 1.6) + elips(311, 518, 8, 5, r, kontur(r)) + elips(328, 518, 8, 5, r, kontur(r)); },
  kopek: () => { var r = '#c9a176', k = '#7d5233'; return cizgi('M344 496q18-6 16-24', koyu(r), 12) + cizgi('M344 496q18-6 16-24', r, 8) + parca('M296 518Q290 466 318 460Q350 468 344 518Z', r) + yol('M308 518q-2-28 11-32q13 4 11 32z', '#f3e6d2') + parca('M294 436Q296 414 319 414T344 436Q346 466 319 468T294 436Z', r) + parca('M298 420Q282 422 284 450Q292 458 299 444ZM340 420Q356 422 354 450Q346 458 339 444Z', k) + daire(309, 436, 3, '#2a2226') + daire(329, 436, 3, '#2a2226') + elips(319, 452, 11, 9, '#f3e6d2') + elips(319, 447, 5, 3.6, '#2a2226') + cizgi('M319 450v5M313 457q6 4 12 0', '#2a2226', 2) + kutu(301, 467, 36, 7, '#c9493f', 3) + daire(319, 476, 4, '#f0b93f') + elips(308, 518, 10, 6, r, kontur(r)) + elips(331, 518, 10, 6, r, kontur(r)); },
  serce: () => { var r = '#a5724a'; return parca('M128 214L110 226L130 224Z', koyu(r, .8)) + parca('M126 214Q126 194 143 192Q160 192 160 206Q160 224 143 226Q128 226 126 214Z', r) + yol('M140 224q18 0 18-16q-10 4-14 0q-8 6-4 16z', '#f1e2c9') + parca('M126 212Q138 204 146 214Q138 224 126 220Z', koyu(r, .78)) + daire(150, 202, 2.2, '#221a18') + yol('M159 203l9 3-9 4z', '#e6a13a') + cizgi('M140 226v6M147 226v6', '#6b4a2f', 2); },
};
// o.sahnesiz: küçük resimler için gölge ve yoldaş çizilmez
function figur(d, o) {
  o = o || {}; var p = DURUS[d.durus], dy = p.dy || 0, otur = !!dy, kay = s => s ? grup(s, dy ? 'transform="translate(0 ' + dy + ')"' : '') : '', egim = s => s && p.egim ? grup(s, 'transform="rotate(' + p.egim + ' 200 206)"') : s;
  var s = o.sahnesiz ? '' : elips(200, 521, p.altlik ? 108 : 78, 11, '#0b1a24', 'opacity=".22"'), t = d.ten;
  if (p.altlik === 'sandik') { var a = '#b98552'; s += kutu(134, 408, 132, 112, a, 4, kontur(a)) + cizgi('M134 444h132M134 482h132', koyu(a), 2.4) + kutu(142, 408, 12, 112, koyu(a, .86)) + kutu(246, 408, 12, 112, koyu(a, .86)); }
  if (p.altlik === 'teker') { var m = '#2f7f8c'; s += cizgi('M146 300q-12-4-16 6M254 300q12-4 16 6', '#2f3542', 7) + kutu(146, 296, 108, 124, m, 10, kontur(m)) + kutu(136, 404, 128, 18, '#2f3542', 6) + cizgi('M150 420L156 508M250 420L244 508', '#7b8794', 6) + daire(152, 512, 8, '#2f3542') + daire(248, 512, 8, '#2f3542') + kutu(150, 512, 100, 7, '#7b8794', 3); }
  var c = '#d98f3a', canta = var_(d, 'sirt') ? parca('M132 238Q132 214 156 214H244Q268 214 268 238V330Q268 346 250 346H150Q132 346 132 330Z', c) + kutu(188, 204, 24, 14, koyu(c, .85), 6, kontur(c)) : '';
  s += kay(canta) + kay(egim(bas(d, 'arka')));
  if (d.ust === 'kapson' || d.ust === 'yagmur') s += kay(parca('M160 226Q150 188 200 190Q250 188 240 226Q200 246 160 226Z', koyu(d.ustR, .8)));
  var boyun = parca('M187 190H213V214Q200 224 187 214Z', koyu(t, .9)), gov = ustGiysi(d, otur), bac = bacaklar(d, p, otur);
  s += otur ? kay(boyun + gov) + bac : bac + boyun + gov;
  var on = '';
  if (canta) on += cizgi('M168 217Q160 262 164 308M232 217Q240 262 236 308', koyu(c), 13) + cizgi('M168 217Q160 262 164 308M232 217Q240 262 236 308', c, 8.5);
  if (var_(d, 'capraz')) on += cizgi('M234 218L156 322', '#5b3a28', 9) + cizgi('M234 218L156 322', '#94603c', 5) + parca('M128 314Q128 308 134 308H178Q184 308 184 314V352Q184 360 176 360H136Q128 360 128 352Z', '#94603c') + parca('M128 314Q128 308 134 308H178Q184 308 184 314V326Q156 344 128 326Z', '#a9714a') + daire(156, 334, 3.6, '#f0d58a');
  var tk = d.ustR === '#c9493f' ? '#f0b93f' : '#c9493f'; if (d.sac === 'orgu') on += orgu(152, 200, 6, d.sacR, tk, -.4) + orgu(248, 200, 6, d.sacR, tk, .4);
  if (var_(d, 'atki')) { var q = d.ustR === '#3f62a3' ? '#e6bb4a' : '#3f62a3', w = '#f4ecdd'; on += parca('M212 222H238L242 296H214Z', q) + cizgi('M214 252H240M214 270H241', w, 5) + cizgi('M217 297v8M224 297v8M231 297v8M238 297v8', q, 3) + parca('M164 208Q200 226 236 208Q246 220 236 232Q200 248 164 232Q154 220 164 208Z', q) + cizgi('M180 217l-4 18M200 221v18M220 217l4 18', w, 5); }
  s += kay(on) + kay(egim(bas(d)));
  if (p.altlik === 'teker') s += ['0', 'translate(400 0) scale(-1 1)'].map(x => grup(elips(128, 456, 11, 62, 'none', 'stroke="#2f3542" stroke-width="8"') + elips(124, 456, 9, 50, 'none', 'stroke="#aab4be" stroke-width="3"') + daire(128, 456, 5, '#7b8794'), x === '0' ? '' : 'transform="' + x + '"')).join('');
  if (p.on === 'kitap') s += grup(parca('M166 262H234V338H166Z', '#a63c4a') + kutu(172, 256, 58, 8, '#f6efdf', 1, kontur('#d8cdb4')) + cizgi('M176 262V338', '#7c2430', 3) + daire(206, 286, 9, '#f0d58a'), 'transform="rotate(-6 200 300)"');
  var kr = d.ust === 'yagmur' ? d.ustR : d.altR; s += kay(kol(d, p, -1) + kol(d, p, 1));
  if (p.on === 'cep') s += parca('M143 344L172 340L174 372Q156 380 147 368Z', kr) + parca('M257 344L228 340L226 372Q244 380 253 368Z', kr);
  if (d.yan !== 'yok' && !o.sahnesiz) s += d.yan === 'serce' ? kay(ARKADAS.serce()) : grup(ARKADAS[d.yan](), p.altlik === 'teker' ? 'transform="translate(14 0)"' : '');
  return s;
}

/* ---------- En sevdiği yer: arka plan sahneleri ---------- */
var GEN = [-300, 1000];
function duvar(y, h, r) { return kutu(GEN[0], y, GEN[1], h, r); }
function bulut(x, y, r, k) { return grup(yol('M0 30q-4-16 14-18q4-16 24-12q14-10 26 4q18-2 18 14q8 4 4 12z', r), 'transform="translate(' + x + ' ' + y + ') scale(' + (k || 1) + ')"'); }
var KITAP = ['#a63c4a', '#2f7f8c', '#e0b04a', '#4f7f5b', '#5d5a92', '#d9cbb0', '#c56a3c', '#3e5c80'];
function raf(x, g) { return kutu(x, -200, g, 680, '#6d4630') + tekrar(8, s => { var y = -190 + s * 82, bx = x + 10, i = 0, h = kutu(x + 8, y, g - 16, 72, '#4e3022'); while (bx < x + g - 26) { var w = 11 + (i * 7 + s * 5) % 9, b = 44 + (i * 11 + s * 17) % 20; if ((i + s * 3) % 9 !== 7) h += kutu(bx, y + 72 - b, w, b, KITAP[(i * 3 + s * 5) % 8], 1.5) + kutu(bx + 2, y + 84 - b, w - 4, 3, '#f3e3bd', 0, 'opacity=".55"'); bx += w + 1.5; i++; } return h; }); }
function cam(x, y, r, g) { return daire(x, y, r, '#2f6a4c') + (g ? '' : ''); }
var SAHNE = {
  ada: () => duvar(-200, 1000, '#16304a') + duvar(260, 600, '#1c3c57') + duvar(400, 500, '#234a64') + tekrar(60, i => daire(-290 + (i * 389.3) % 980, -180 + i * 8.5, 1 + i % 3 * .6, '#fbe7b2')) + daire(200, 178, 128, '#f1dfae') + daire(152, 128, 15, '#e3cc93') + daire(262, 236, 20, '#e3cc93') + daire(258, 108, 9, '#e3cc93') + grup(yol('M0 0H110Q92 44 56 62Q18 40 0 0Z', '#5a5060') + elips(55, 0, 58, 11, '#5f9a68') + kutu(50, -34, 8, 34, '#6d4630') + daire(54, -42, 22, '#4f8a5c'), 'transform="translate(-40 330)"') + grup(yol('M0 0H90Q74 36 46 50Q14 34 0 0Z', '#5a5060') + elips(45, 0, 48, 9, '#5f9a68') + yol('M28 0V-24L45 -40L62 -24V0Z', '#e8d6b4') + yol('M22 -22L45 -46L68 -22Z', '#a63c4a') + kutu(40, -16, 10, 16, '#f7c35c'), 'transform="translate(346 268)"') + yol('M-10 520Q30 620 120 660Q200 760 270 660Q380 620 410 520Z', '#5a5060') + yol('M60 560Q110 640 170 650L150 570ZM260 570L280 640Q330 620 350 560Z', '#4a4152') + elips(200, 520, 214, 38, '#5f9a68') + elips(200, 514, 200, 30, '#71ab74') + cizgi('M40 516l4-12M48 518l6-10M352 524l4-12M360 522l6-9M92 536l3-10', '#3f7a52', 3),
  iskele: () => duvar(-200, 1000, '#9ccbd0') + duvar(150, 400, '#c2ddd0') + duvar(250, 200, '#f3deb4') + daire(66, 318, 46, '#f3a65a') + yol('M-300 336Q-120 262 40 336ZM280 336Q470 280 700 336Z', '#6f9ea3') + duvar(334, 500, '#3f8a96') + yol('M20 340H112L104 346H28ZM34 356H98L92 361H40ZM44 372H90L86 376H48Z', '#f3c07c') + cizgi('M-60 392q14-7 28 0t28 0M360 380q14-7 28 0t28 0M390 430q14-7 28 0t28 0M-90 450q14-7 28 0t28 0', '#7fb9bd', 3) + yol('M318 330h56l-10 16h-36z', '#a63c4a') + yol('M344 326V276L372 326ZM340 326V288L322 326Z', '#f7efdd') + cizgi('M92 120q9-10 18 0q9-10 18 0M60 160q7-8 14 0q7-8 14 0M300 90q8-9 16 0q8-9 16 0', '#46646b', 3) + kutu(58, 410, 18, 70, '#6d4630', 4) + kutu(324, 410, 18, 70, '#6d4630', 4) + yol('M-70 780L62 446H338L470 780Z', '#c2946a') + cizgi('M53 470H347M43 496H357M31 526H369M17 562H383M0 606H400M-22 660H422', '#94683f', 3) + cizgi('M67 420q-46 40-160 46M333 420q50 40 170 46', '#d8c59c', 4),
  agac: () => duvar(-200, 1000, '#c4e2dc') + bulut(250, 130, '#eef7f1', 1.1) + bulut(-160, 220, '#eef7f1', 1.4) + yol('M-300 440Q-60 300 180 420T700 360V800H-300Z', '#a3cd9c') + yol('M-300 480Q80 432 400 474T700 460V800H-300Z', '#7db476') + yol('M22 492C50 420 52 330 34 214L78 260L96 200H124C100 300 104 420 142 492Q82 506 22 492Z', '#7a5a3f') + cizgi('M66 470C74 400 74 340 68 290M94 470C88 410 86 350 92 300', '#5f4430', 3) + [[-120, 110, 110], [10, 110, 104], [110, 20, 104], [-40, -20, 130], [240, -20, 92], [340, -40, 90]].map(c => daire(c[0], c[1], c[2], '#3f8157')).join('') + [[-90, 90, 60], [30, 90, 62], [110, 10, 60], [240, -30, 50], [-20, 10, 70]].map(c => daire(c[0], c[1], c[2], '#539a69')).join('') + [[-60, 170], [30, 186], [74, 132], [130, 92], [-10, 130], [212, 44], [280, 30]].map(c => yol('M' + c[0] + ' ' + c[1] + 'q-10 8-7 17q7 8 14 0q3-9-7-17z', '#6a4a86')).join('') + tekrar(9, i => { var x = -120 + i * 76, y = 520 + (i * 37) % 70; return cizgi('M' + x + ' ' + y + 'l-4-13M' + (x + 5) + ' ' + y + 'l1-16M' + (x + 10) + ' ' + y + 'l5-12', '#548e55', 3) + (i % 2 ? daire(x + 24, y - 6, 4.5, '#f6efdf') + daire(x + 24, y - 6, 1.8, '#e6a13a') : ''); }),
  kutuphane: () => duvar(-200, 700, '#e2cda6') + raf(-300, 400) + raf(300, 400) + yol('M118 372V160A82 82 0 0 1 282 160V372Z', '#8b5e3c') + yol('M128 362V160A72 72 0 0 1 272 160V362Z', '#cfe5e6') + yol('M128 362V320Q170 290 210 316T272 306V362Z', '#8fbf93') + bulut(140, 130, '#f4fafa', .7) + cizgi('M200 88V362M128 226H272', '#8b5e3c', 6) + kutu(106, 362, 188, 34, '#b4534b', 10) + kutu(106, 390, 188, 84, '#7a5136') + cizgi('M168 396V470M232 396V470', '#5d3b27', 3) + duvar(470, 400, '#b98a5e') + cizgi('M-300 498H700M-300 540H700M-300 600H700', '#a3764c', 3) + elips(200, 526, 206, 38, '#3e6b78') + elips(200, 526, 184, 31, 'none', 'stroke="#e8cf94" stroke-width="4"') + [[52, 0, '#a63c4a'], [48, -13, '#e0b04a'], [54, -26, '#4f7f5b']].map(k => kutu(k[0], 498 + k[1], 56, 13, k[2], 2) + kutu(k[0] + 40, 501 + k[1], 13, 7, '#f6efdf')).join(''),
  saha: () => duvar(-200, 800, '#bcdde6') + bulut(30, 70, '#eef7f8', 1.3) + bulut(290, 30, '#eef7f8', 1) + [[-290, 150, 120, '#e0b98f'], [-150, 210, 110, '#c98f7a'], [-20, 160, 110, '#e8d2a6'], [120, 230, 90, '#b9a4b8'], [236, 180, 100, '#e0b98f'], [360, 130, 110, '#c98f7a'], [490, 200, 130, '#e8d2a6']].map(b => { var s = kutu(b[0], b[1], b[2], 300, b[3]) + kutu(b[0] - 3, b[1] - 6, b[2] + 6, 8, koyu(b[3], .82)); for (var i = 0; i < 18; i++) s += kutu(b[0] + 14 + i % 3 * (b[2] - 40) / 2, b[1] + 20 + Math.floor(i / 3) * 40, 15, 20, i % 4 ? '#6f93a5' : '#f4e6c0', 2); return s; }).join('') + tekrar(42, i => cizgi('M' + (-320 + i * 24) + ' 290l100 150M' + (-220 + i * 24) + ' 290l-100 150', '#7e8f8f', 1.4, 'opacity=".55"')) + cizgi('M-300 288H700', '#5f7373', 5) + tekrar(8, i => kutu(-280 + i * 130, 284, 6, 160, '#5f7373')) + duvar(438, 400, '#6da56b') + tekrar(6, i => yol('M' + (-300 + i * 170) + ' 438h85l-50 400h-120z', '#7ab077')) + cizgi('M40 440V300H360V440', '#fdfdf8', 8) + cizgi('M-300 442H700M-60 442L-110 560H510L460 442', '#f4f8ee', 4) + daire(70, 520, 15, '#fbfbf6', 'stroke="#3b4652" stroke-width="2.4"') + yol('M70 512l8 6-3 9h-10l-3-9z', '#3b4652'),
};
var YER = {
  ada: { ad: 'Haritada olmayan bir ada', kisa: 'Gizli ada', giris: ['O gece ada ilk kez yerinden oynadı ve bunu yalnızca {ad} fark etti.', '{ad} adaya her gelişinde aynı taşa otururdu. Bu kez taşın üstünde bir not vardı.', 'Sis kalkınca {ad} kıyıda dün orada olmayan bir kayık gördü.'] },
  iskele: { ad: 'İskelenin ucu', kisa: 'İskele', giris: ['{ad} iskelenin son tahtasına geldiğinde vapur çoktan uzaklaşmıştı.', 'Su o gün çok durgundu. {ad} cebindeki şeyi atıp atmamakta kararsızdı.', '{ad} iskeleye bir şey söylemeye gelmişti, ama orada zaten biri vardı.'] },
  agac: { ad: 'Eski incir ağacının altı', kisa: 'İncir ağacı', giris: ['İncir ağacının gövdesinde bir oyuk vardı ve {ad} oraya kimsenin bakmadığını sanıyordu.', '{ad} ağacın altına vardığında dallardan biri kırılmıştı.', '{ad} incir ağacına yaslanmış, elindeki mektubu açıp açmamayı düşünüyordu.'] },
  kutuphane: { ad: 'Kütüphanede pencere kenarı', kisa: 'Kütüphane', giris: ['{ad} kitabı açınca arasından bir fotoğraf düştü.', 'Pencerenin önündeki minder boştu ama hâlâ sıcaktı. {ad} çevresine bakındı.', '{ad} aynı kitabı üçüncü kez ödünç alıyordu ve görevli bu kez nedenini sordu.'] },
  saha: { ad: 'Mahalledeki saha', kisa: 'Saha', giris: ['Maç bitmiş, herkes dağılmıştı. {ad} hâlâ kalenin önündeydi.', '{ad} sahaya geldiğinde top yoktu ama iki takım da onu bekliyordu.', 'Fileye asılı kalan kırmızı atkı kimindi? {ad} bunu öğrenmeden gitmeyecekti.'] },
};
// Sakladığı duygu küçük bir yerden sızabilir: her duygu için bir ipucu
var SIZAN = {
  'Kaygı': 'Çantasının fermuarını üçüncü kez yokluyor.', 'Tedirginlik': 'Kapıya yakın yere oturuyor.', 'Kararsızlık': '“Bana fark etmez” diyor, sonra dönüp öteki seçeneğe bakıyor.',
  'Öfke': 'Defterini masaya her zamankinden sert bırakıyor.', 'Yalnızlık': 'Birlikte gülenlere bir an uzun bakıyor.', 'Özlem': 'Eski bir bileti kitabının arasında saklıyor.',
  'Üzüntü': 'En sevdiği yemekten iki kaşık alıp bırakıyor.', 'Şefkat': 'Üşüyen birini görünce “Bana sıcak geldi” deyip hırkasını uzatıyor.', 'Merak': 'Kapalı kutunun yanından ikinci kez geçiyor.',
  'Heyecan': 'Ayağı masanın altında ritim tutuyor.', 'Hayret': 'Sözünün ortasında susup bir süre aynı yere bakıyor.', 'Utanç': 'O gün konuşulunca hemen başka bir konu açıyor.',
  'Suçluluk': 'Kimse istemeden yardıma koşuyor, bunu birkaç kez yapıyor.', 'Pişmanlık': '“Keşke” deyip cümleyi bitirmiyor.', 'Kıskançlık': 'Arkadaşını kutluyor ama sesi bir an geç geliyor.',
  'Hayal kırıklığı': '“Zaten çok istemiyordum” diyor, biraz fazla hızlı.', 'Umut': 'Takvimdeki bir günün köşesine küçük bir nokta koymuş.', 'Sevinç': 'Yüzünü ciddi tutmaya çalışırken şarkı mırıldanıyor.',
  'Gurur': 'Yaptığı işi “öylesine” diye gösteriyor ama yanından ayrılmıyor.', 'Rahatlama': 'Omuzları iniyor, bunu kendisi de sonradan fark ediyor.', 'Minnettarlık': 'Bir teşekkür notunu üç gündür cebinde taşıyor.', 'Hayranlık': 'Resme uzaktan bakıyor, yalnız kalınca yaklaşıp yeniden bakıyor.'
};
// Aynı duygu için ikinci bir ipucu ("Başka bir ipucu" düğmesi)
var SIZAN2 = {
  'Kaygı': 'Yanıtını bildiği soruyu bir kez daha soruyor.', 'Tedirginlik': 'Ceketini çıkarmadan oturuyor.', 'Kararsızlık': 'İki kitabı da eline alıyor, ikisini de rafa geri koyuyor.',
  'Öfke': 'Kısa yanıtlar veriyor, cümlelerinin sonu sert bitiyor.', 'Yalnızlık': 'Teneffüste kalemlerini tek tek, uzun uzun diziyor.', 'Özlem': 'Eski bir şarkı çalınca elindeki işi bırakıp dinliyor.',
  'Üzüntü': 'Çok sevdiği şakaya bu kez yalnızca gülümsüyor.', 'Şefkat': 'Sokak kedisinin su kabını kimse görmeden dolduruyor.', 'Merak': 'Yarım kalan cümleyi duyunca adımlarını yavaşlatıyor.',
  'Heyecan': 'Saate bakıyor, bir dakika sonra yine bakıyor.', 'Hayret': 'Aynı fotoğrafı evirip çevirip yeniden inceliyor.', 'Utanç': 'Kazağının kolunu parmak uçlarına kadar çekiyor.',
  'Suçluluk': 'Göz göze gelince önce o başını çeviriyor.', 'Pişmanlık': 'Yazdığı mesajı siliyor, yeniden yazıyor, yine siliyor.', 'Kıskançlık': 'Arkadaşının resmini övüyor, sonra kendi defterini kapatıyor.',
  'Hayal kırıklığı': 'Hazırladığı afişi katlayıp çantasının dibine koyuyor.', 'Umut': 'Pencereye küçük bir saksı koymuş, her sabah toprağına bakıyor.', 'Sevinç': 'Merdivenleri ikişer ikişer çıkıyor.',
  'Gurur': 'Karnesini çantasının en üstüne, kolay bulunacak yere koyuyor.', 'Rahatlama': 'Derin bir nefes veriyor, sonra ilk kez çevresine bakıyor.', 'Minnettarlık': 'Ödünç aldığı kalemi ucunu açıp geri veriyor.', 'Hayranlık': 'Sevdiği oyuncunun hareketini aynanın önünde deniyor.'
};
function sizan(d) { return d.ipucu && SIZAN2[d.duygu] || SIZAN[d.duygu]; }
// Kart yazıları: rastgele görünüş ve geri al bunlara dokunmaz
var YAZI = ['ad', 'duygu', 'neden', 'al', 'alOzel', 'no', 'ipucu', 'gn', 'devam'];
var NEDEN = [['ad', 'Henüz adını koyamadı.'], ['uzme', 'Birini üzmekten çekiniyor.'], ['sor', 'Kimse sormadı.'], ['an', 'Doğru anı bekliyor.'], ['ken', 'Bir süre kendine saklamak istiyor.'], ['gul', 'Önemsenmeyeceğini sanıyor.']];
var ALISKANLIK = ['Merdiven basamaklarını sayar.', 'Kitabın önce son cümlesini okur.', 'Cebinde hep küçük bir taş taşır.', 'Düşünürken kalemini parmaklarında çevirir.', 'Sokaktaki kedilere ad takar.', 'Yağmurda şemsiyesini açmayı hep unutur.', 'Bulutları eşyalara benzetir.', 'Yeni öğrendiği sözcükleri küçük bir deftere yazar.', 'Kaldırımda çizgilere basmadan yürür.', 'Beklerken bildiği bir ezgiyi ıslıkla çalar.', 'Mandalinayı tek parça soymaya çalışır.', 'Bir şey anlatırken masaya parmağıyla resim çizer.', 'Eski biletleri, fişleri kitap ayracı yapar.', 'Söz vermeden önce ona kadar sayar.', 'Pencere camına nefesiyle buğu yapıp harf yazar.'];
var SORU = { gerilim: 'Beklediği şey gerçekleşirse ilk ne yapar?', ofke: 'Bu öfke ona neyi korumak istediğini söylüyor olabilir?', bag: 'Bu duyguyu kime anlatsa biraz hafifler?', kesif: 'Bu duygunun peşinden gitse yol onu nereye çıkarır?', kendilik: 'Kendine bir arkadaşıyla konuşur gibi ne söyleyebilir?', umut: 'Bu duyguyu saklamayı bırakıp paylaşsa ilk kime koşar?' };
var AD = ['Defne', 'Baran', 'Elif', 'Nehir', 'Rojda', 'Can', 'Zilan', 'Aras', 'Masal', 'Toprak', 'Hazal', 'Ömer', 'Lara', 'Deniz', 'Ilgaz', 'Meryem', 'Kerem', 'Asya', 'Sarp', 'İpek', 'Zehra'];

/* ---------- Karakter verisi ---------- */
function sec(l) { return l[Math.floor(Math.random() * l.length)]; }
function rastgele(eski) {
  var kap = sec(['', '', '', 'bere', 'kulaklik']), d = { ten: sec(TEN)[0], ifade: sec(IFADE)[0], sac: sec(SAC)[0], sacR: sec(SAC_RENK.slice(0, Math.random() < .8 ? 6 : 8))[0], ortuR: sec(KUMAS)[0], ust: sec(UST)[0], ustR: sec(KUMAS)[0], alt: sec(ALT)[0], ayak: sec(AYAK)[0], yan: sec(['yok', 'yok', 'kedi', 'kopek', 'serce']), durus: sec(Object.keys(DURUS)), yer: sec(Object.keys(YER)) };
  d.altR = sec(KUMAS.filter(k => k[0] !== d.ustR))[0];
  d.esya = [kap].concat(ESYA.map(e => e[0]).filter(e => ['bere', 'kulaklik', 'sirt', 'capraz'].indexOf(e) < 0 && Math.random() < .17), sec(['', '', 'sirt', 'capraz'])).filter(Boolean);
  if (kap && d.sac === 'ortu') d.esya.shift();
  YAZI.forEach(k => { d[k] = eski ? eski[k] : ''; });
  return d;
}
function gecerli(d) {
  if (!d || !DURUS[d.durus] || !YER[d.yer] || !Array.isArray(d.esya) || (d.duygu && !SIZAN[d.duygu])) return false;
  return Object.entries({ ten: TEN, ifade: IFADE, sac: SAC, sacR: SAC_RENK, ortuR: KUMAS, ust: UST, ustR: KUMAS, alt: ALT, altR: KUMAS, ayak: AYAK, yan: YAN }).every(x => x[1].some(e => e[0] === d[x[0]]));
}
function bul(l, k) { return l.find(e => e[0] === k) || l[0]; }
function anlat(d) {
  var e = d.esya.slice(0, 2).map(x => bul(ESYA, x)[3]), y = bul(YAN, d.yan)[2];
  var p = [bul(SAC, d.sac)[2], bul(UST, d.ust)[2]].concat(e, y ? [y] : [], [DURUS[d.durus].soz]), s = p.join(', ');
  return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1) + '.';
}
function alisi(d) { return d.al === 'ozel' ? (d.alOzel || '').trim() : ALISKANLIK[+d.al] && d.al !== '' ? ALISKANLIK[+d.al] : ''; }
function resim(d, vb, etiket) { return '<svg viewBox="' + vb + '"' + (etiket ? ' role="img" aria-label="' + etiket + '"' : ' aria-hidden="true"') + '>' + SAHNE[d.yer]() + figur(d) + '</svg>'; }

/* ---------- Kapak ---------- */
var ORNEK = { ten: '#dfa577', ifade: 'gulen', sac: 'orgu', sacR: '#4d3226', ortuR: '#2f7f8c', ust: 'yagmur', ustR: '#e6bb4a', alt: 'pantolon', altR: '#3f62a3', ayak: 'cizme', yan: 'yok', durus: 'el', yer: 'ada', esya: ['cil'] };
function ornek(o) { return Object.assign({}, ORNEK, o); }
var KAPAK = '<svg viewBox="0 0 320 180">' + kutu(0, 0, 320, 180, '#16304a') + tekrar(26, i => daire((i * 197.7) % 320, 6 + i * 4, .8 + i % 3 * .4, '#fbe7b2')) + daire(160, 74, 58, '#f1dfae') + daire(136, 54, 7, '#e3cc93') + daire(194, 100, 9, '#e3cc93') +
  yol('M0 164Q160 128 320 164V180H0Z', '#5f9a68') + yol('M0 172Q160 142 320 172V180H0Z', '#4f8a5c') +
  grup(figur(ornek({ ten: '#94603c', ifade: 'sakin', sac: 'bulut', sacR: '#2b2526', ust: 'kazak', ustR: '#c9493f', alt: 'bol', altR: '#46505f', ayak: 'spor', durus: 'kitap', esya: ['gozluk'], yan: 'yok' })), 'transform="translate(6 8) scale(.305)"') +
  grup(figur(ornek({ yan: 'kedi' })), 'transform="translate(97 -6) scale(.325)"') +
  grup(figur(ornek({ ten: '#f3c6a0', ifade: 'merak', sac: 'ortu', ortuR: '#7d5a9c', ust: 'kapson', ustR: '#2f7f8c', alt: 'etek', altR: '#d77f97', ayak: 'bot', durus: 'dusun', esya: ['capraz'] })), 'transform="translate(200 8) scale(.305)"') + '</svg>';

var SEKME = [['sac', 'Saç'], ['yuz', 'Yüz'], ['giysi', 'Giysi'], ['esya', 'Eşya'], ['durus', 'Duruş'], ['kart', 'Kart']];
DO.atolye.ekle({
  id: 'karakter-tasarla', ad: 'Karakterini Tasarla', oda: 'uret', ikon: 'person-standing', sure: '5 dk', sira: 2, kapak: KAPAK,
  ozet: 'Bir öykü kahramanı çiz, sonra ona sakladığı bir duygu ver.',
  kur: (kok, a) => {
    var el = a.el, kayit = a.yukle({}) || {}, kadro = (Array.isArray(kayit.kadro) ? kayit.kadro : []).filter(gecerli), d = gecerli(kayit.taslak) ? kayit.taslak : rastgele(), sekme = 'sac', gecmis = [], kucukler = [], gorus = null, durdur = null;
    var cerceve = document.documentElement.classList.contains('cercevede');
    function div(sinif, ic) { return el('div', { class: sinif }, ic); }
    function dugme(sinif, f, ic) { return el('button', { type: 'button', class: sinif, onclick: f }, ic); }
    var KAY = a.sakin ? 'auto' : 'smooth';
    function sakla() { a.kaydet({ taslak: d, kadro: kadro }); }
    function kopya(o) { return JSON.parse(JSON.stringify(o)); }

    /* Sahne */
    var sahneD = el('div', { class: 'kt-resim' }), soz = el('p', { class: 'kt-anlat', role: 'status' });
    var geriD = dugme('kt-arac', () => { if (!gecmis.length) return; var e = gecmis.pop(); YAZI.forEach(k => { e[k] = d[k]; }); d = e; hepsi(); if (!gecmis.length) zarD.focus({ preventScroll: true }); }, [a.ikon('undo-2'), 'Geri al']);
    var zarD = dugme('kt-arac', () => { an(); d = rastgele(d); hepsi(); }, [a.ikon('dices'), 'Rastgele']);
    var solD = div('kt-sol', [div('kt-sahne', [sahneD, div('kt-araclar', [zarD, geriD])]), soz]);
    function an() { gecmis.push(kopya(d)); }
    function hedef() { return sekme === 'sac' || sekme === 'yuz' ? [84, 40 + (DURUS[d.durus].dy || 0), 232, 260] : [20, 32, 360, 576]; }
    function bak(v) { gorus = v; var s = sahneD.firstChild; if (s) s.setAttribute('viewBox', v.map(x => x.toFixed(1)).join(' ')); }
    function ciz() { sahneD.innerHTML = resim(d, (gorus || hedef()).join(' '), 'Karakterin'); sahneD.firstChild.setAttribute('aria-label', anlat(d) + ' Arkada: ' + YER[d.yer].ad + '.'); if (!gorus) gorus = hedef(); soz.textContent = anlat(d); geriD.disabled = !gecmis.length; }
    function yaklas() {
      var h = hedef(), b = gorus || h; if (durdur) { durdur(); durdur = null; }
      if (a.sakin || b.join() === h.join()) { bak(h); return; }
      durdur = a.kare(t => { var k = Math.min(1, t / .35), y = k * k * (3 - 2 * k); bak(b.map((x, i) => x + (h[i] - x) * y)); if (k >= 1) { durdur = null; return false; } });
    }
    function tazele() { kucukler.forEach(f => { f(); }); }
    function hepsi() { ciz(); yaklas(); panelCiz(); sakla(); }
    function degis(alan, v) { an(); d[alan] = v; ciz(); yaklas(); tazele(); sakla(); }

    /* Seçim öbekleri */
    function obek(baslik, sinif, ic) { return el('fieldset', { class: 'kt-obek' }, [el('legend', {}, baslik), el('div', { class: sinif }, ic)]); }
    function kucukResim(kutuD, yap, vb, sahneli) { function f() { var x = Object.assign({}, d, yap()); kutuD.innerHTML = '<svg viewBox="' + vb + '" aria-hidden="true">' + (sahneli ? SAHNE[x.yer]() : figur(x, { sahnesiz: true })) + '</svg>'; } f(); if (!sahneli) kucukler.push(f); }
    function resimli(baslik, alan, liste, vb, ekD, sahneli, buyuk) {
      return obek(baslik, 'kt-kutular' + (buyuk ? ' genis' : ''), liste.map(s => {
        var r = el('span', { class: 'kt-kucuk' }); kucukResim(r, () => { var x = Object.assign({}, ekD); x[alan] = s[0]; return x; }, vb, sahneli);
        return el('label', { class: 'kt-secim' }, [el('input', { type: 'radio', name: 'kt-' + alan, value: s[0], checked: d[alan] === s[0], onchange: () => { degis(alan, s[0]); if (alan === 'sac') renkSac(); } }), r, el('span', { class: 'kt-ad' }, s[1])]);
      }));
    }
    function renkler(baslik, alan, liste) {
      var ad = el('span', { class: 'kt-renk-ad' }, bul(liste, d[alan])[1]), o = obek('', 'kt-renkler', liste.map(s => el('label', { class: 'kt-renk' }, [el('input', { type: 'radio', name: 'kt-' + alan, value: s[0], checked: d[alan] === s[0], 'aria-label': s[1], onchange: () => { ad.textContent = s[1]; degis(alan, s[0]); } }), el('span', { style: 'background:' + s[0], 'aria-hidden': 'true' })])));
      o.firstChild.replaceChildren(baslik + ': ', ad); return o;
    }
    function cipler(baslik, alan, liste, ek) {
      return obek(baslik, 'kt-cipler', liste.map(s => el('label', { class: 'kt-cip', 'data-kume': s[2] || null }, [el('input', { type: 'radio', name: 'kt-' + alan, value: s[0], checked: d[alan] === s[0], onchange: () => { d[alan] = s[0]; sakla(); if (ek) ek(s[0]); } }), s[2] ? el('span', { class: 'nokta', 'aria-hidden': 'true' }) : null, el('span', {}, s[1])])));
    }
    var sacRenkD = el('div'); function renkSac() { sacRenkD.replaceChildren(d.sac === 'ortu' ? renkler('Örtü rengi', 'ortuR', KUMAS) : renkler('Saç rengi', 'sacR', SAC_RENK)); }

    var CIZ = {
      sac: () => { renkSac(); return [resimli('Saçı', 'sac', SAC, '122 48 156 180', { durus: 'rahat', esya: [], ust: 'tisort' }), sacRenkD]; },
      yuz: () => [resimli('Bakışı', 'ifade', IFADE, '146 104 108 104', { durus: 'rahat', esya: [], sac: d.sac === 'ortu' ? 'ortu' : 'cok' }), renkler('Ten rengi', 'ten', TEN), el('p', { class: 'kucuk soluk' }, 'Bir yüz tek başına ne hissettiğini söylemez. Gülen bir karakter de içinde başka bir şey taşıyor olabilir.')],
      giysi: () => [resimli('Üstünde', 'ust', UST, '118 196 164 204', { durus: 'rahat', esya: [], sac: 'cok' }), renkler('Üst rengi', 'ustR', KUMAS), resimli('Altında', 'alt', ALT, '110 326 180 200', { durus: 'rahat', esya: [], ust: d.ust === 'salopet' ? 'salopet' : 'tisort' }), renkler('Alt rengi', 'altR', KUMAS), resimli('Ayağında', 'ayak', AYAK, '136 444 128 84', { durus: 'rahat', alt: 'pantolon' })],
      esya: () => [obek('Taktıkları ve taşıdıkları (istediğin kadar)', 'kt-kutular', ESYA.map(s => {
          var r = el('span', { class: 'kt-kucuk' }); kucukResim(r, () => ({ esya: [s[0]], durus: 'rahat', sac: /cihaz|kulaklik|bere/.test(s[0]) ? 'cok' : d.sac }), s[2]);
          return el('label', { class: 'kt-secim' }, [el('input', { type: 'checkbox', value: s[0], checked: var_(d, s[0]), onchange: () => {
            an(); var i = d.esya.indexOf(s[0]); if (i >= 0) d.esya.splice(i, 1); else d.esya.push(s[0]);
            ciz(); sakla();
          } }), r, el('span', { class: 'kt-ad' }, s[1])]);
        })), obek('Yanındaki', 'kt-kutular', YAN.map(s => {
          var r = el('span', { class: 'kt-kucuk' }); r.innerHTML = s[0] === 'yok' ? '<svg viewBox="0 0 100 100" aria-hidden="true">' + elips(50, 72, 26, 5, '#0b1a24', 'opacity=".25"') + '</svg>' : '<svg viewBox="' + (s[0] === 'serce' ? '100 176 80 66' : '270 406 104 124') + '" aria-hidden="true">' + ARKADAS[s[0]]() + '</svg>';
          return el('label', { class: 'kt-secim' }, [el('input', { type: 'radio', name: 'kt-yan', value: s[0], checked: d.yan === s[0], onchange: () => { degis('yan', s[0]); } }), r, el('span', { class: 'kt-ad' }, s[1])]);
        }))],
      durus: () => [resimli('Duruşu', 'durus', Object.keys(DURUS).map(k => [k, DURUS[k].ad]), '64 58 272 470', {}, false, true)],
      kart: kartFormu
    };
    function kartFormu() {
      var adA = el('input', { type: 'text', class: 'alan', id: 'kt-ad', maxlength: 24, autocomplete: 'off', value: d.ad || '', oninput: () => { d.ad = adA.value; sakla(); } });
      var adS = el('span', { class: 'gizli-metin', role: 'status' });
      var adK = div('kt-obek', [el('label', { for: 'kt-ad', class: 'kt-baslik' }, 'Adı'), div('kt-ad-satir', [adA, dugme('dugme ikincil', () => { adA.value = d.ad = sec(AD.filter(x => x !== d.ad)); sakla(); adS.textContent = 'Öneri: ' + d.ad; }, 'Ad öner'), adS])]);
      var yerK = resimli('En sevdiği yer', 'yer', Object.keys(YER).map(k => [k, YER[k].kisa]), '-30 60 460 440', {}, true, true);
      var siz = el('p', { class: 'kt-sizan', role: 'status' });
      function sizCiz() {
        siz.replaceChildren(); siz.hidden = !d.duygu;
        if (d.duygu) siz.append(el('strong', {}, 'Nereden sezilir? '), sizan(d));
        ipD.hidden = !d.duygu || !SIZAN2[d.duygu];
      }
      var ipD = dugme('dugme sade kt-baska', () => { d.ipucu = d.ipucu ? 0 : 1; sakla(); sizCiz(); }, [a.ikon('refresh-cw'), 'Başka bir ipucu']);
      sizCiz();
      var duyK = cipler('Sakladığı duygu (kart için gerekli)', 'duygu', DO.duygular.map(x => [x.ad, x.ad, x.kume]), () => { d.ipucu = 0; sakla(); sizCiz(); });
      var nedK = cipler('Neden saklıyor?', 'neden', NEDEN);
      var ozA = el('textarea', { class: 'alan', id: 'kt-ozel', maxlength: 90, rows: 2, oninput: () => { d.alOzel = ozA.value; sakla(); } }); ozA.value = d.alOzel || '';
      var ozK = el('div', { class: 'kt-ozel', hidden: d.al !== 'ozel' }, [el('label', { for: 'kt-ozel' }, 'Kendi cümlen (en çok 90 harf)'), ozA]);
      var alK = cipler('Küçük bir alışkanlığı', 'al', aliskanlikSec().map(i => [String(i), ALISKANLIK[i]]).concat([['ozel', 'Kendim yazacağım']]), v => { ozK.hidden = v !== 'ozel'; if (v === 'ozel') ozA.focus(); });
      var baska = dugme('dugme sade kt-baska', () => { alSira = (alSira + 5) % ALISKANLIK.length; panel.replaceChildren(...kartFormu()); panel.querySelector('.kt-baska').focus({ preventScroll: true }); }, [a.ikon('refresh-cw'), 'Başka alışkanlıklar']);
      a.sonra(() => { a.guvenli(ozA); a.guvenli(adA); }, 0);
      return [el('p', { class: 'kt-yonerge' }, 'Görünüşü tamam. Şimdi içine bak: ona bir ad, sevdiği bir yer ve dışarıdan hemen görülmeyen bir duygu ver. Yalnızca duygu zorunlu, gerisi sana kalmış.'), adK, yerK, div('kt-obek', [duyK, siz, ipD]), nedK, div('kt-obek', [alK, ozK, baska])];
    }
    var alSira = Math.floor(Math.random() * ALISKANLIK.length);
    function aliskanlikSec() { var l = [0, 1, 2, 3, 4].map(i => (alSira + i) % ALISKANLIK.length), s = d.al !== '' && d.al !== 'ozel' ? +d.al : -1; if (s >= 0 && l.indexOf(s) < 0) l.unshift(s); return l; }

    /* Sekmeler */
    var ikonlar = [a.ikon('scissors'), a.ikon('smile'), a.ikon('shirt'), a.ikon('glasses'), a.ikon('person-standing'), a.ikon('id-card')];
    var sekmeD = el('div', { class: 'kt-sekmeler', role: 'tablist', 'aria-label': 'Tasarım bölümleri' }, SEKME.map((s, i) => el('button', { type: 'button', role: 'tab', id: 'kt-s-' + s[0], 'aria-controls': 'kt-panel', onclick: () => { git(s[0]); }, onkeydown: e => { var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: 5 }[e.key]; if (n == null) return; e.preventDefault(); git(SEKME[(n + 6) % 6][0], true); } }, [ikonlar[i], s[1]])));
    var panel = el('div', { class: 'kt-panel', id: 'kt-panel', role: 'tabpanel' }), ileri = el('button', { type: 'button', class: 'dugme', onclick: () => { var i = sekmeNo(); if (i < 5) { git(SEKME[i + 1][0]); var b = sekmeD.children[i + 1]; b.focus({ preventScroll: true }); yukari(); } else bitti(); } });
    function sekmeNo() { return SEKME.findIndex(s => s[0] === sekme); }
    function yukari() { solD.parentNode.scrollIntoView({ block: 'start', behavior: KAY }); }
    function panelCiz() {
      kucukler = []; panel.setAttribute('aria-labelledby', 'kt-s-' + sekme); panel.replaceChildren(...CIZ[sekme]());
      var i = sekmeNo(); ileri.replaceChildren(i < 5 ? 'Sıradaki: ' + SEKME[i + 1][1] : 'Kartı hazırla');
    }
    function git(id, odak) {
      sekme = id; if (solD.parentNode) solD.parentNode.dataset.sekme = id; Array.from(sekmeD.children).forEach((b, i) => { var s = SEKME[i][0] === id; b.setAttribute('aria-selected', String(s)); b.tabIndex = s ? 0 : -1; if (s && odak) b.focus({ preventScroll: true }); });
      panelCiz(); yaklas();
    }

    /* Bitmiş kart */
    function baslik() { return (d.ad || '').trim() || 'Adı henüz konmadı'; }
    function giris() { var l = YER[d.yer].giris; return l[(d.gn || 0) % l.length].replace('{ad}', (d.ad || '').trim() || 'bizimki').replace(/^./, h => h.toLocaleUpperCase('tr')); }
    function satirlar() { var n = NEDEN.find(x => x[0] === d.neden), s = [['En sevdiği yer', YER[d.yer].ad + '.'], ['Sakladığı duygu', d.duygu + (n ? '. ' + n[1] : '.')], ['Nereden sezilir?', sizan(d)]]; if (alisi(d)) s.push(['Küçük alışkanlığı', alisi(d)]); return s; }
    function bitti() {
      if (!d.duygu) { a.bildir('Karakterinin sakladığı bir duygu seç, kart onunla tamamlanıyor.'); var i = panel.querySelector('input[name=kt-duygu]'); i.focus({ preventScroll: true }); i.closest('fieldset').scrollIntoView({ block: 'center', behavior: KAY }); return; }
      if (!d.no) d.no = Date.now(); var y = kopya(d), v = kadro.findIndex(k => k.no === d.no); if (v >= 0) kadro[v] = y; else kadro.unshift(y); kadro = kadro.slice(0, 24);
      a.kaydet({ taslak: null, kadro: kadro }); goster();
    }
    // Bitmiş karttaki değişiklik (giriş, devam cümlesi) kadrodaki kopyaya da yazılır
    function kadroYaz() { var v = kadro.findIndex(k => k.no === d.no); if (v >= 0) kadro[v] = kopya(d); a.kaydet({ taslak: null, kadro: kadro }); }
    function devam() { return (d.devam || '').trim(); }
    function goster() {
      var g = el('p', { class: 'kt-giris', role: 'status' }, giris()), bas = el('h3', { tabindex: '-1' }, baslik()), port = el('div', { class: 'kt-port' });
      port.innerHTML = resim(d, '20 32 360 516', anlat(d));
      var kume = DO.duygu(d.duygu).kume, kart = el('article', { class: 'kt-kart', 'data-kume': kume }, [port, div('kt-yazi', [bas, el('dl', {}, satirlar().map(s => el('div', {}, [el('dt', {}, s[0]), el('dd', {}, s[1])]))), div('kt-ilk', [el('h4', {}, 'Öyküsü şöyle başlayabilir'), g, devam() ? el('p', { class: 'kt-giris kt-devam' }, devam()) : null])])]);
      var dvA = el('textarea', { class: 'alan', id: 'kt-devam', maxlength: 140, rows: 2 }); dvA.value = d.devam || '';
      var dvK = el('section', { class: 'kt-surdur' }, [el('label', { for: 'kt-devam', class: 'kt-baslik' }, 'Öyküyü sen sürdür'), el('p', { class: 'kucuk soluk', id: 'kt-devam-ack' }, 'İlk cümleden sonra ne olur? Sakladığı duyguyu adıyla yazma, bir davranışla sezdir. İsteğe bağlı, en çok 140 harf.'), dvA,
        dugme('dugme ikincil kt-baska', () => { d.devam = dvA.value.trim(); kadroYaz(); goster(); a.bildir(d.devam ? 'Cümlen karta eklendi.' : 'Cümlen karttan çıkarıldı.'); }, [a.ikon('pencil'), devam() ? 'Cümleyi güncelle' : 'Karta ekle'])]);
      dvA.setAttribute('aria-describedby', 'kt-devam-ack');
      kok.replaceChildren(kart, div('at-dugmeler', [
        dugme('dugme', indir, [a.ikon('image-down'), 'Resim olarak indir']),
        cerceve ? null : dugme('dugme ikincil', () => { a.yazdir(div('at-karakter-tasarla', kart.cloneNode(true))); }, [a.ikon('printer'), 'Yazdır']),
        dugme('dugme ikincil', () => { d.gn = (d.gn || 0) + 1; kadroYaz(); g.textContent = giris(); }, [a.ikon('refresh-cw'), 'Başka bir giriş']),
        dugme('dugme sade', () => { sakla(); masa('kart'); }, [a.ikon('pencil'), 'Düzenle'])].filter(Boolean)),
        el('p', { class: 'kt-soru' }, [el('strong', {}, 'Yazarken düşün: '), SORU[kume] + ' Bir ipucu tek başına kanıt değildir.']), dvK);
      a.guvenli(dvA);
      a.bitir({ baslik: 'Karakterin hazır', metin: 'Şimdi onu bir öyküye koyabilirsin. “Baştan” dersen yeni bir karakterle başlarsın, bu kart da kadronda kalır.', duygular: [d.duygu], not: 'Karakterim: ' + baslik() + '. ' + satirlar().map(s => s[0].replace('?', '') + ': ' + s[1]).join(' ') + ' İlk cümle: ' + giris() + (devam() ? ' ' + devam() : '') });
      bas.focus({ preventScroll: true }); kart.scrollIntoView({ block: 'start', behavior: 'auto' });
    }

    /* Kartı resme çevir */
    function indir() {
      var W = 1600, H = 1100, c = el('canvas', { width: W, height: H }), x = c.getContext('2d'), r = new Image(), k = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      k.setAttribute('viewBox', '20 32 360 516'); k.setAttribute('width', 684); k.setAttribute('height', 980); k.innerHTML = SAHNE[d.yer]() + figur(d);
      function yaz(m, px, py, gen, yazi, renk, ara) { x.font = yazi; x.fillStyle = renk; var s = ''; m.split(/\s+/).forEach(w => { var t = s ? s + ' ' + w : w; if (x.measureText(t).width > gen && s) { x.fillText(s, px, py); py += ara; s = w; } else s = t; }); if (s) { x.fillText(s, px, py); py += ara; } return py; }
      function boya() {
        x.fillStyle = '#fbf5e6'; x.fillRect(0, 0, W, c.height); x.drawImage(r, 60, 60, 684, 980); x.strokeStyle = '#c9b68c'; x.lineWidth = 3; x.strokeRect(60, 60, 684, 980);
        var X = 810, G = 720, y = yaz(baslik(), X, 130, G, '650 68px Literata, Georgia, serif', '#22312c', 74); x.fillStyle = '#22312c'; x.fillRect(X, y - 46, G, 4); y += 22;
        satirlar().forEach(s => { y = yaz(s[0], X, y, G, '600 25px Lexend, sans-serif', '#1f6b52', 38); y = yaz(s[1], X, y + 2, G, '400 32px Literata, Georgia, serif', '#22312c', 43) + 24; });
        y += 6; x.fillStyle = '#c9b68c'; x.fillRect(X, y - 34, G, 2); y += 14; y = yaz('Öyküsü şöyle başlayabilir', X, y, G, '600 25px Lexend, sans-serif', '#1f6b52', 42); y = yaz(giris(), X, y + 2, G, 'italic 400 34px Literata, Georgia, serif', '#22312c', 46); if (devam()) y = yaz(devam(), X, y + 12, G, 'italic 400 34px Literata, Georgia, serif', '#22312c', 46);
        return y;
      }
      function yap() {
        var y = boya(); if (y + 20 > c.height) { c.height = Math.ceil(y + 20); boya(); } /* uzun yazı sığmazsa kâğıt uzar */
        a.png(c, 'karakter-' + (baslik().toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'kartim'));
      }
      r.onload = () => { var f = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('650 68px Literata', 'Ağş'), document.fonts.load('600 25px Lexend', 'Ağş')]) : Promise.resolve(); f.then(yap, yap); }; r.onerror = () => { a.bildir('Resim hazırlanamadı.'); };
      r.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(k));
    }

    /* Kadro */
    function kadroCiz() {
      if (!kadro.length) return null;
      return el('section', { class: 'kt-kadro' }, [el('h3', {}, 'Kadron'), el('p', { class: 'kucuk soluk' }, 'Daha önce tasarladıkların. Birini seçersen kartı açılır.'), el('ul', {}, kadro.map(k => {
        var ad = (k.ad || '').trim() || 'Adsız', r = el('span', { class: 'kt-kucuk' }); r.innerHTML = '<svg viewBox="110 52 180 180" aria-hidden="true">' + SAHNE[k.yer]() + figur(Object.assign({}, k, { durus: DURUS[k.durus].dy ? 'rahat' : k.durus })) + '</svg>';
        return el('li', {}, [dugme('kt-kisi', () => { d = kopya(k); gecmis = []; goster(); }, [r, el('span', {}, ad)]), el('button', { type: 'button', class: 'kt-cikar', 'aria-label': ad + ' kadrodan çıksın', onclick: () => { kadro.splice(kadro.indexOf(k), 1); sakla(); a.bildir(ad + ' kadrodan çıkarıldı.'); masa(sekme); } }, a.ikon('x'))]);
      }))]);
    }
    function masa(s) {
      gorus = null; kok.replaceChildren(el('p', { class: 'giris' }, 'Bir öykü kahramanı seni bekliyor. Önce görünüşünü seç, sonra ona sevdiği bir yer, küçük bir alışkanlık ve kimseye söylemediği bir duygu ver.'),
        div('kt-masa', [solD, div('kt-sag', [sekmeD, panel, div('at-dugmeler', ileri)])]));
      var kd = kadroCiz(); if (kd) kok.append(kd);
      sekme = s; ciz(); git(s); bak(hedef());
    }
    masa('sac');
  }
});
