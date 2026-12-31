// SÖZCÜK KÖPRÜLERİ: yakın anlamlı adalar ahşap, karşıt anlamlılar taş köprüyle bağlanır.
// Boyalar ışıklı hâlin renkleri; sönük hâl CSS değişkenleriyle (--o --k ...) gelir.
function b(s, r, d) { return '<path style="fill:var(--' + s + ',' + r + ')" d="' + d + '"/>'; }
var OT = '#86b06c', KAYA = '#8d6d57', KOYU = '#6b5143', DUVAR = '#f3e3c3', CATI = '#c65f43', YAPRAK = '#4f8f5f', AHSAP = '#7d5233', ISIK = '#ffdf8c';
var MOTIF = [
  // ev
  [59, 40, b('a', AHSAP, 'M70 18h6v14h-6z') + b('d', DUVAR, 'M42 34h34v23H42z') + b('t', CATI, 'M36 37l23-21 23 21z') + b('a', AHSAP, 'M55 44h8v13h-8z') + b('i', ISIK, 'M45 41h7v8h-7zM66 41h7v8h-7z') + b('y', YAPRAK, 'M20 57q-1-9 8-10 9 0 10 10zM84 58q0-7 7-7t7 7z')],
  // çamlar ve direk feneri
  [62, 32, b('a', AHSAP, 'M35 50h4v8h-4zM86 50h4v8h-4z') + b('y', YAPRAK, 'M37 10l12 20h-6l9 14h-6l7 9H21l7-9h-6l9-14h-6zM88 20l9 15h-5l8 10h-5l5 8H76l5-8h-5l8-10h-5z') + b('a', AHSAP, 'M60.5 36h3v22h-3z') + b('i', ISIK, 'M57 25h10l1.5 11h-13z') + b('a', AHSAP, 'M55.5 25L62 19l6.5 6z')],
  // deniz feneri
  [60, 16, b('d', DUVAR, 'M50 57l4-37h12l4 37z') + b('t', CATI, 'M53 30h14l1 9H52zM51 48h18l1 9H50z') + b('i', ISIK, 'M54.5 10h11v10h-11z') + b('t', CATI, 'M52 11l8-8 8 8z') + b('a', AHSAP, 'M51 19h18v3H51z') + b('d', DUVAR, 'M74 46h16v12H74z') + b('t', CATI, 'M72 47l10-8 10 8z') + b('y', YAPRAK, 'M24 57q0-8 8-8t8 8z')],
  // çadır
  [60, 44, b('t', CATI, 'M30 57l30-37 30 37z') + b('d', DUVAR, 'M44 57l16-37 16 37z') + b('i', ISIK, 'M52 57l8-23 8 23z') + b('a', AHSAP, 'M59 13h2v9h-2z') + b('t', CATI, 'M61 13l10 3-10 4z') + b('y', YAPRAK, 'M94 57l5-20 6 20z')],
  // yel değirmeni
  [60, 42, b('d', DUVAR, 'M48 57l5-31h14l5 31z') + b('t', CATI, 'M51 27q9-13 18 0z') + b('a', AHSAP, 'M59 26L58.5-2h3L61 26zM59 26l-28 .5v-3L59 24zM61 24l28-.5v3L61 26zM59 25l-.5 27h3L61 25z') + b('d', DUVAR, 'M62-1h7v20h-7zM58 51h-7V31h7zM34 23V16h20v7zM86 27v7H66v-7z') + b('i', ISIK, 'M63 38h5v8h-5z') + b('y', YAPRAK, 'M26 57q-1-10 9-10 8 0 8 10z')],
  // saat kulesi
  [60, 26, b('d', DUVAR, 'M49 18h22v39H49z') + b('t', CATI, 'M46 19L60 2l14 17z') + '<circle style="fill:var(--i,' + ISIK + ')" cx="60" cy="28" r="7"/><path style="stroke:var(--a,#6b4a2a)" stroke-width="1.6" fill="none" d="M60 23.5V28l3 2"/>' + b('a', AHSAP, 'M56 57V47q4-5 8 0v10z') + b('d', DUVAR, 'M71 42h16v15H71z') + b('t', CATI, 'M71 37h18v6H71z') + b('y', YAPRAK, 'M26 57q0-9 9-9t9 9z')],
  // salıncaklı ağaç
  [40, 38, b('a', AHSAP, 'M55 57q3-14 0-26h9q-1 12 4 26z') + b('y', YAPRAK, 'M34 30q-9-10 3-16 4-13 19-11 14-5 21 6 15 1 12 13 1 11-12 11-10 6-20 1-14 7-23-4z') + '<path style="stroke:var(--a,#7d5233)" stroke-width="1.5" fill="none" d="M76 32v18M86 30v20M40 32v3"/>' + b('a', AHSAP, 'M73 49h16v3H73z') + b('i', ISIK, 'M36 35h8l1 9H35z')],
  // bağlı balon
  [60, 22, b('t', CATI, 'M60 0C38 0 36 21 53 33h14C84 21 82 0 60 0z') + b('d', DUVAR, 'M60 0C50 4 50 24 57 33h6C70 24 70 4 60 0z') + '<path style="stroke:var(--a,#7d5233)" stroke-width="1.3" fill="none" d="M54 33l2 10M66 33l-2 10M56 50L40 58M64 50l14 8"/>' + b('i', ISIK, 'M57 40q3-9 6 0z') + b('a', AHSAP, 'M54 42h12l-1 10H55z') + b('y', YAPRAK, 'M88 57q0-8 8-8t8 8z')]
];
function ada(m, hale) {
  var M = MOTIF[m];
  return '<circle class="h" cx="' + M[0] + '" cy="' + M[1] + '" r="46" fill="url(#' + hale + ')"/>' + b('k', KAYA, 'M13 59q6 16 26 23l12 12q6 4 12-1l17-11q22-8 27-23z') + b('g', KOYU, 'M39 82l12 12q6 4 12-1l17-11 6-12-20 8-14-7zM18 67l12-3 6 9-3 6q-10-5-15-12z') +
    b('o', OT, 'M9 58q2-8 23-9 28-4 58 0 20 2 21 9-3 8-23 7-12 5-26 1-16 5-28-1Q12 66 9 58z') + M[2];
}
// Eğri boyunca eşit aralıklı noktalar: [x, y, yön]
function ornek(e, ara) {
  var N = 60, p = [], u = [0], i, t, L; for (i = 0; i <= N; i++) { t = i / N; p.push([(1 - t) * (1 - t) * e[0] + 2 * t * (1 - t) * e[2] + t * t * e[4], (1 - t) * (1 - t) * e[1] + 2 * t * (1 - t) * e[3] + t * t * e[5]]); if (i) u.push(u[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); }
  L = u[N]; var n = Math.max(3, Math.round(L / ara)), c = [], j = 1;
  for (i = 0; i <= n; i++) { var h = L * i / n; while (j < N && u[j] < h) j++; var k = (h - u[j - 1]) / (u[j] - u[j - 1] || 1), A = p[j - 1], B = p[j]; c.push([A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, Math.atan2(B[1] - A[1], B[0] - A[0])]); }
  return c;
}
function dol(x, l) { x.replaceChildren.apply(x, l); }
function f1(x) { return x.toFixed(1); }
function yan(c, d) { return c.map(function (q, i) { return (i ? 'L' : 'M') + f1(q[0] - Math.sin(q[2]) * d) + ' ' + f1(q[1] + Math.cos(q[2]) * d); }).join(''); }
// Köprü çizimi. y: ip ve tahta, k: taş kemer. canli: parça parça belirir
function kopru(e, tip, canli) {
  var c = ornek(e, tip === 'y' ? 9 : 14), n = c.length, s = '', g = function (i) { return canli ? ' style="animation-delay:' + Math.round(i * 900 / n) + 'ms"' : ''; }, sn = canli ? ' class="sk-gel"' : '';
  function cizgi(q, a, z) { var x = Math.sin(q[2]) * a, y = Math.cos(q[2]) * a; return 'M' + f1(q[0] + x) + ' ' + f1(q[1] - y) + 'L' + f1(q[0] - x) + ' ' + f1(q[1] + y); }
  if (tip === 'y') {
    c.forEach(function (q, i) { s += '<path' + sn + g(i) + ' d="' + cizgi(q, 7) + '" stroke="' + (i % 3 === 1 ? '#a06c3f' : i % 3 ? '#cf9a62' : '#bd8550') + '" stroke-width="6"/>'; });
    s += '<path' + sn + ' d="' + yan(c, 7.5) + yan(c, -7.5) + '" stroke="#f0dcb4" stroke-width="2"/>';
    [c[0], c[n - 1]].forEach(function (q) { [-8, 8].forEach(function (d) { s += '<circle cx="' + f1(q[0] - Math.sin(q[2]) * d) + '" cy="' + f1(q[1] + Math.cos(q[2]) * d) + '" r="3.2" fill="#6b4426"/>'; }); });
  } else {
    s = '<path' + sn + ' d="' + yan(c, 0) + '" stroke="#3a4d5c" stroke-width="17"/>';
    for (var i = 0; i < n - 1; i++) s += '<path' + sn + g(i) + ' d="M' + f1(c[i][0]) + ' ' + f1(c[i][1]) + 'L' + f1(c[i + 1][0]) + ' ' + f1(c[i + 1][1]) + '" stroke="' + (i % 2 ? '#c3ced4' : '#dfe4e2') + '" stroke-width="12"/>';
    s += '<path' + sn + ' d="' + yan(c, 6) + yan(c, -6) + '" stroke="#8b9ca8" stroke-width="2"/>';
    var m = c[Math.round((n - 1) / 2)]; s += '<g' + sn + g(n) + '><path d="M' + f1(m[0]) + ' ' + f1(m[1] - 11) + 'l8 11-8 11-8-11z" fill="#e8a93c" stroke="#3a4d5c" stroke-width="2"/></g>';
  }
  return '<g fill="none">' + s + '</g>';
}
function hale(id) { return '<radialGradient id="' + id + '"><stop offset="0" stop-color="#ffe3a0" stop-opacity=".85"/><stop offset=".4" stop-color="#ffcf7a" stop-opacity=".34"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>'; }
var AY = '<circle r="58" fill="#f3e6c2"/><g fill="#dccda3"><circle cx="-20" cy="-16" r="11"/><circle cx="20" cy="8" r="15"/><circle cx="-14" cy="26" r="8"/><circle cx="16" cy="-32" r="6"/></g>';
var KAPAK = '<svg viewBox="0 0 320 180"><defs><linearGradient id="sk-kg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14284a"/><stop offset="1" stop-color="#4a6f92"/></linearGradient>' + hale('sk-kh') + '</defs><rect width="320" height="180" fill="url(#sk-kg)"/><g transform="translate(160 62) scale(.8)">' + AY + '</g><g fill="#fff3cf"><circle cx="24" cy="26" r="1.5"/><circle cx="66" cy="14" r="1"/><circle cx="104" cy="34" r="1.3"/><circle cx="230" cy="20" r="1.4"/><circle cx="296" cy="30" r="1.5"/><circle cx="264" cy="12" r="1"/><circle cx="16" cy="78" r="1"/><circle cx="306" cy="84" r="1.2"/></g><path d="M0 156q26-16 52-4 18-18 44-4 26-14 50 2 30-14 52 0 24-16 50-2 24-14 72 2v30H0z" fill="#7f9db6" opacity=".55"/>' +
  kopru([106, 99, 160, 134, 214, 99], 'y') + '<svg x="2" y="22" width="124" height="99" viewBox="0 0 120 96" overflow="visible">' + ada(0, 'sk-kh') + '</svg><svg x="194" y="22" width="124" height="99" viewBox="0 0 120 96" overflow="visible">' + ada(2, 'sk-kh') + '</svg>' +
  '<g transform="translate(150 93)"><circle cx="17" cy="11" r="20" fill="url(#sk-kh)"/><path d="M4 24l1-9h6l1 9" stroke="#23324a" stroke-width="3.2" fill="none"/><path d="M2 17q0-11 6-11t6 11z" fill="#c65f43"/><circle cx="8" cy="1.5" r="4.6" fill="#e7b98f"/><path d="M3 1q0-6 5-6t5 6q-5-3-10 0z" fill="#33241c"/><path d="M12 10l5-2" stroke="#e7b98f" stroke-width="2"/><path d="M15 9h5l1 7h-7z" fill="#ffdf8c"/></g><path d="M0 170q30-14 60-2 22-14 48 0 30-12 58 0 26-12 54 0 28-14 50 0 20-10 50 0v12H0z" fill="#a9bfcf" opacity=".6"/></svg>';

// Projedeki 22 duygunun kısa anlamı veri.js'ten gelir; ötekiler burada
var ANLAM = { 'Neşe': 'Dışarıdan da fark edilen, hafif ve keyifli bir hâlde olmak', 'Kızgınlık': 'Bir şeye sinirlenmiş olmak', 'Sakinlik': 'İçi ve davranışı durulmuş olmak', 'İlgisizlik': 'Bir şeye istek ya da yakınlık duymamak',
  'Endişe': 'Kötü bir şey olabilir düşüncesiyle tasalanmak', 'Korku': 'Bir tehlike ya da tehlike düşüncesi karşısında ürkmek', 'Güven': 'Kuşku ve çekinme duymadan inanmak', 'Cesaret': 'Zor ya da korkutan bir işe girişecek gücü bulmak', 'Tereddüt': 'Bir adım atmadan önce duraksamak', 'Kararlılık': 'Verdiği karardan kolay dönmemek',
  'Hasret': 'Uzun süren ve derinden duyulan özlem', 'Dışlanmışlık': 'Bir topluluğun dışında bırakıldığını hissetmek', 'Yakınlık': 'Birine içtenlikle bağlı hissetmek', 'Merhamet': 'Zor durumda olana acıyıp yardım etmek istemek', 'Duyarsızlık': 'Olup bitenden etkilenmemek, aldırmamak',
  'Mahcubiyet': 'Birinin karşısında utanıp sıkılmak', 'Memnuniyet': 'Olandan hoşnut olmak', 'Kibir': 'Kendini başkalarından üstün görmek', 'Alçak gönüllülük': 'Kendini olduğundan büyük göstermemek',
  'İyimserlik': 'Olayların iyi yanını görmek, iyi bir sonuç beklemek', 'Karamsarlık': 'Olayların kötü yanını görmek, kötü bir sonuç beklemek', 'Coşku': 'Güçlü bir istek ve sevinçle dolup taşmak', 'Dinginlik': 'Durgun bir su gibi sakin olmak', 'Burukluk': 'İçinde ince, tam geçmeyen bir üzüntü taşımak',
  'İmrenme': 'Beğendiği bir şeyin kendinde de olmasını istemek', 'Takdir': 'Bir emeğin ya da davranışın değerini bilmek', 'Küçümseme': 'Değer vermemek, önemsiz görmek', 'Nankörlük': 'Gördüğü iyiliğin değerini bilmemek', 'Şükran': 'İyilik bilmek, gönülden teşekkür duymak' };
// Bölüm: s sözcükler, k köprüler [i, j, tür, fark]; tür y yakın, k karşıt, b ikisi de savunulabilir. g gök renkleri
var BOLUM = [
  { id: 'ilk', ad: 'Işık ve Gölge', g: ['#12264a', '#4c7296'], s: ['Sevinç', 'Neşe', 'Üzüntü', 'Öfke', 'Kızgınlık', 'Sakinlik', 'Merak', 'İlgisizlik'], son: 'Bugün bu sözcüklerden hangisi sana uğradı? Birden çoğu da olabilir.', k: [
    [0, 1, 'y', 'Sevincin çoğu zaman bir nedeni vardır: Beklediğin haber gelir, sevinirsin. Neşe daha çok bir hâldir, özel bir neden yokken de sürebilir.'],
    [0, 2, 'k', 'Biri içini açar, öteki burkar. Yine de aynı anda yaşanabilirler: Okulun son günü hem sevinip hem üzülmek gibi.'],
    [1, 2, 'k', 'Neşe sese ve harekete karışabilir, üzüntü insanı durgunlaştırabilir. Yine de her sessiz kişi üzgün, her gülen kişi neşeli değildir.'],
    [3, 4, 'y', 'Kızgınlık daha gündeliktir, ucu kırılan kaleme de kızarsın. Öfke daha yoğundur, altında çoğu zaman bir haksızlık ya da engellenme vardır.'],
    [3, 5, 'k', 'Öfkede ses yükselir, hareketler hızlanabilir; sakinlikte durulur. Sakinleşmek öfkenin nedenini silmez, onu anlatmayı kolaylaştırır.'],
    [4, 5, 'k', 'Kızgınken aklına ilk geleni söylemek istersin, sakinken sözünü seçersin. İkisinin arası bazen kısa bir moladır.'],
    [6, 7, 'k', 'Merak soru sordurur, ilgisizlik soruyu akla bile getirmez. Konuyu iyi anlatan biri ilgisizliği meraka çevirebilir.']] },
  { id: 'sis', ad: 'Sisli Sular', g: ['#1c2742', '#5f7688'], s: ['Kaygı', 'Endişe', 'Korku', 'Güven', 'Cesaret', 'Kararsızlık', 'Tereddüt', 'Kararlılık'], son: 'Sen kaygılandığında sana güven veren şey ne oluyor? Bir kişi, bir yer ya da bir söz olabilir.', k: [
    [0, 1, 'y', 'Günlük dilde birbirinin yerine de kullanılırlar. Endişe çoğu zaman belli bir şeye yönelir: “Geç kalacak diye endişelendim.” Kaygının nedenini her zaman söyleyemezsin.'],
    [0, 2, 'y', 'Korku çoğu zaman karşındaki bir şeye verilir: Üstüne koşan bir köpek gibi. Kaygı ise henüz olmamış, belki de hiç olmayacak bir şeyi düşünürken belirir.'],
    [1, 2, 'y', 'Endişe düşüncede dolaşır, “ya olursa” der. Korku daha ani ve güçlüdür, gök gürleyince irkilmek gibi.'],
    [0, 3, 'k', 'Kaygı “ya kötü giderse” diye sorar. Güven, sonucu bilmeden de bir adım atabilmeni kolaylaştırır.'],
    [1, 3, 'k', 'Güven endişeyi azaltabilir. Yine de çok güvendiğin birini merak edip endişelenmen olağandır.'],
    [2, 3, 'k', 'Korkuda geri çekilmek, güvende yaklaşmak istersin. Yeni tanıştığın bir kediye elini yavaşça uzatmak ikisinin arasıdır.'],
    [2, 4, 'k', 'Cesaret korkunun hiç olmaması değildir; korkarken de doğru bulduğun adımı atabilmektir. Her korku yenilmek zorunda da değil, bazısı seni korur.'],
    [5, 6, 'y', 'Kararsızken seçenekler arasında kalırsın: Resim mi, satranç mı? Tereddüt kısa bir duraksamadır; seçimini yapsan da kapıyı çalmadan önce bir an durursun.'],
    [5, 7, 'k', 'Kararsızlıkta yön henüz belli değildir, kararlılıkta bellidir ve sürdürülür. Kararsız kalmak kötü değildir, düşünmek için zaman ister.'],
    [6, 7, 'k', 'Tereddüt adımı yavaşlatır, kararlılık sürdürür. Kararlı biri de tereddüt edebilir ve bir daha düşünebilir.']] },
  { id: 'kiyi', ad: 'Uzak Kıyılar', g: ['#10303f', '#4b8790'], s: ['Özlem', 'Hasret', 'Yalnızlık', 'Dışlanmışlık', 'Yakınlık', 'Şefkat', 'Merhamet', 'Duyarsızlık'], son: 'Yakınlık hissettiğin bir an düşün. O anda kim ne yapmıştı?', k: [
    [0, 1, 'y', 'Hasret daha uzun ve daha derin bir özlemdir, türkülerde sık geçer. Bir haftalık ayrılığa özlem, yıllar süren gurbete hasret demek daha uygun düşer.'],
    [2, 3, 'y', 'Yalnızlık kalabalıkta bile gelebilir, her zaman birinin davranışından doğmaz. Dışlanmışlıkta gruba alınmadığını hissedersin.'],
    [2, 4, 'k', 'Yalnızlık çevrendeki kişi sayısından çok, bağ hissedip hissetmemenle ilgilidir. Bir tek kişiyle kurulan yakınlık bile çok şey değiştirebilir.'],
    [3, 4, 'k', 'Dışlanmışlıkta çember sana kapalı görünür, yakınlıkta içindesindir. “Sen de gelsene” sözü ikisinin arasında köprü olabilir.'],
    [0, 4, 'k', 'Özlem uzaklıkta büyür, yakınlık bir aradayken. Yine de birbirlerine bağlıdırlar: İnsan yakın hissettiğini özler.'],
    [1, 4, 'k', 'Hasret ayrılığın sözcüğüdür, yakınlık bir arada olmanın. Aradaki yola “hasret gidermek” deriz.'],
    [5, 6, 'y', 'Merhamet daha çok zor durumda olana duyulur, içinde acıma da vardır. Şefkat için birinin zorda olması gerekmez; uyuyan kardeşinin üstünü örtmek de şefkattir.'],
    [5, 7, 'k', 'Şefkat fark eder ve yaklaşır, duyarsızlık görmezden gelir. Bazen de duyarsız sandığımız kişi ne yapacağını bilemiyordur.'],
    [6, 7, 'k', 'Yağmurda titreyen kediye merhamet duyan durup bakar, duyarsız olan aldırmadan geçer.']] },
  { id: 'ayna', ad: 'Aynadaki Adalar', g: ['#2a2348', '#7a6791'], s: ['Utanç', 'Mahcubiyet', 'Suçluluk', 'Pişmanlık', 'Memnuniyet', 'Gurur', 'Kibir', 'Alçak gönüllülük'], son: 'Son günlerde emeğinle gurur duyduğun küçük bir şey var mı? Kimse görmemiş olsa da sayılır.', k: [
    [0, 1, 'y', 'Mahcubiyet daha hafiftir, çok övülünce bile mahcup olabilirsin. Utanç daha ağırdır, gizlenme isteği uyandırabilir.'],
    [0, 2, 'y', 'Suçluluk davranışına bakar: “Bunu yapmamalıydım.” Utanç kendine ve başkalarının gözüne bakar: “Beni nasıl gördüler?” Bir davranışın hatalı olması senin kötü biri olduğunu göstermez.'],
    [2, 3, 'y', 'Suçlulukta birine zarar verdiğini düşünürsün. Pişmanlık daha geniştir; kimseye zarar vermeyen bir seçim için de duyulur: “Keşke o kursa yazılsaydım.”'],
    [3, 4, 'k', 'Pişmanlık “keşke”, memnuniyet “iyi ki” der. Aynı karar için ikisini de söylediğin olabilir.'],
    [0, 5, 'k', 'Utançta görünmez olmak, gururda yaptığını göstermek istersin. İkisi de başkalarının bakışını düşündürür.'],
    [5, 6, 'y', 'Emeğine sevinmek anlamındaki gurur kimseyi küçültmez. Kendini üstün görmeye dönüştüğünde adı kibir olur.'],
    [6, 7, 'k', 'Kibir “ben senden üstünüm” der. Alçak gönüllülük ne kendini büyütür ne de küçültür; yaptığını saklaması da gerekmez.'],
    [5, 7, 'b', 'Burada iki köprü de savunulabilir. Büyüklenme anlamındaki gurur alçak gönüllülüğe karşıttır; emeğine sevinmek anlamındaki gurur onunla yan yana durur.'],
    [4, 5, 'y', 'Memnuniyet güzel geçen bir gün için de duyulur. Gururda ise emek vardır; senin ya da yakın bulduğun birinin emeği.']] },
  { id: 'ufuk', ad: 'Ufuk Çizgisi', g: ['#26305a', '#c08a7c'], s: ['Umut', 'İyimserlik', 'Karamsarlık', 'Hayal kırıklığı', 'Burukluk', 'Heyecan', 'Coşku', 'Dinginlik'], son: 'Umut ettiğin bir şey için bu hafta atabileceğin küçük bir adım ne olabilir?', k: [
    [0, 1, 'y', 'Umut belli bir dileğe tutunur: “Belki bu kez olur.” İyimserlik daha genel bir bakıştır, çoğu olayda iyi bir yan arar.'],
    [0, 2, 'k', 'Umut bir kapının açılabileceğini düşünür, karamsarlık kapının kapalı kalacağını. Umut etmek için sonucun kesin olması gerekmez.'],
    [1, 2, 'k', 'Aynı bardağa iyimser “yarısı dolu”, karamsar “yarısı boş” der. Bazen en işe yarar bakış ikisini de görmektir.'],
    [0, 3, 'k', 'Umut olabileceklere bakar, hayal kırıklığı olmayana. Hayal kırıklığından sonra umut yeniden filizlenebilir.'],
    [3, 4, 'y', 'Hayal kırıklığı beklediğin şey olmayınca gelir. Burukluk daha incedir, güzel bir günün içinde bile kalabilir: Kazandığın maçta arkadaşının oynayamaması gibi.'],
    [5, 6, 'y', 'Heyecanda bir bekleyiş vardır, sahneye çıkmadan önceki an gibi. Coşkuda istek ve sevinç taşar, herkesin birlikte şarkı söylediği an gibi.'],
    [5, 7, 'k', 'Heyecan kıpır kıpırdır, dinginlik durgun bir göl gibi. Günün içinde ikisine de yer vardır.'],
    [6, 7, 'k', 'Coşku dışa taşar, dinginlik içte durulur. Tribünde coşku, gece yıldızlara bakarken dinginlik yakışır.']] },
  { id: 'dost', ad: 'Değer Adaları', g: ['#123a3a', '#7f9a63'], s: ['Kıskançlık', 'İmrenme', 'Takdir', 'Hayranlık', 'Küçümseme', 'Minnettarlık', 'Şükran', 'Nankörlük'], son: 'Son zamanlarda kime içinden teşekkür ettin? İstersen bunu ona da söyleyebilirsin.', k: [
    [0, 1, 'y', 'İmrenirken “keşke bende de olsa” dersin, onda olması seni rahatsız etmez. Kıskançlıkta bir huzursuzluk vardır; sevdiğin birinin ilgisini paylaşmak zor gelir.'],
    [0, 2, 'k', 'Takdir karşısındakinin emeğini görür, kıskançlık ona bakarken kendi eksiğini. Arkadaşını takdir ederken biraz kıskanman da mümkündür.'],
    [1, 3, 'y', 'Hayranlıkta gözün karşındakinin yaptığındadır: “Ne güzel çalıyor!” İmrenmede kendini de resme katarsın: “Ben de böyle çalabilsem.”'],
    [2, 3, 'y', 'Takdir bir şeyin hakkını vermektir, sakin de olabilir. Hayranlık daha güçlüdür, gözünü ayıramazsın.'],
    [2, 4, 'k', 'Takdir emeğin değerini görür, küçümseme değeri azaltır. “Bunu herkes yapar” ile “Buna çok uğraşmışsın” arasındaki fark gibi.'],
    [3, 4, 'k', 'Hayranlık yukarı, küçümseme yukarıdan bakar. İkisinde de karşındakini olduğu gibi görmek zorlaşabilir.'],
    [5, 6, 'y', 'Şükran daha çok yazıda ve törenli sözlerde geçer: “Şükranlarımı sunarım.” Minnettarlıkta kendini o kişiye borçlu bilme anlamı biraz daha belirgindir.'],
    [5, 7, 'k', 'Minnettar kişi gördüğü iyiliği unutmaz, nankörlükte o iyilik yok sayılır. Teşekkürü bir kez unutmak nankörlük olmayabilir.'],
    [6, 7, 'k', 'Şükran iyiliği bilir ve söyler, nankörlük görmezden gelir. Çoğu zaman içten bir teşekkür yeter.']] }
];
var YILDIZ = ''; (function () { var r = 7; function s() { r = (r * 16807) % 2147483647; return r / 2147483647; } for (var i = 0; i < 90; i++) YILDIZ += '<circle cx="' + Math.round(s() * 900) + '" cy="' + Math.round(s() * 380) + '" r="' + (.7 + s() * 1.2).toFixed(1) + '"/>'; })();
var YERINDE = { preventScroll: true }, TUR = { y: 'yakın anlamlı', k: 'karşıt anlamlı' };

DO.atolye.ekle({
  id: 'sozcuk-kopruleri', ad: 'Sözcük Köprüleri', oda: 'adlandir', ikon: 'link-2', sure: '3 dk', sira: 4, kapak: KAPAK,
  ozet: 'Yakın ve karşıt anlamlı sözcük adalarını köprülerle bağla.',
  kur: function (kok, a) {
    var el = a.el, kayit = a.yukle(null), B, hal, ada1 = -1, ada2 = -1, dugme = [], isik = null, tel = false;
    if (!kayit || typeof kayit !== 'object' || !kayit.h) kayit = { b: 0, h: {} };
    function bitti(x) { var h = kayit.h[x.id]; if (!h) return false; var v = {}; h.k.forEach(function (q) { var p = x.k[q[0]]; if (p) { v[p[0]] = v[p[1]] = 1; } }); return Object.keys(v).length === 8; }
    // Geçen sefer bitirilmişse yeni bölümle başla; hepsi bittiyse harita temizlenir
    if (kayit.son) { kayit.son = false; if (BOLUM.every(bitti)) kayit = { b: 0, h: {} }; else while (bitti(BOLUM[kayit.b])) kayit.b = (kayit.b + 1) % BOLUM.length; }
    if (!BOLUM[kayit.b]) kayit.b = 0;

    kok.innerHTML = '<p class="giris">İki ada seç, aralarına uygun köprüyü kur. Bağlanan adanın ışığı yanar.</p><div class="sk-bas"><div><h3 class="sk-ad" tabindex="-1"></h3><p class="sk-say kucuk soluk"></p></div><nav class="sk-bol" aria-label="Bölümler"></nav></div>' +
      '<div class="sk-sahne"><svg class="sk-gok" viewBox="0 0 900 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sk-g" x1="0" y1="0" x2="0" y2="1"><stop class="g0" offset="0"/><stop class="g1" offset="1"/></linearGradient>' + hale('sk-h') + '</defs><rect width="900" height="480" fill="url(#sk-g)"/><g class="sk-yil" fill="#fff3cf">' + YILDIZ + '</g><g transform="translate(450 236)"><circle r="104" fill="#f3e6c2" opacity=".07"/><circle r="80" fill="#f3e6c2" opacity=".1"/>' + AY + '</g>' +
      '<g class="sk-bulut"><path transform="translate(0-140)scale(1.3)" fill="#fff" opacity=".13" d="M-200 420q50-34 96-8 34-40 86-10 46-34 92 4 52-30 94 0 40-38 92-6 50-30 90 6 44-34 96-6 40-32 86 2 50-34 96-4 44-30 90 6 50-34 96-4 40-30 86 10v90H-200z"/></g><g class="sk-bulut ters"><path transform="translate(0-140)scale(1.3)" fill="#fff" opacity=".17" d="M-200 452q60-30 110-4 44-32 100-4 50-28 104 2 48-32 108-2 46-28 100 2 54-32 110-2 50-28 104 4 50-30 100-2 54-28 104 2 50-30 100-2 50-26 110 6v60H-200z"/></g></svg><svg class="sk-yol" aria-hidden="true"></svg><div class="sk-adalar" role="group" aria-label="Sözcük adaları"></div></div>' +
      '<section class="kart sk-panel" aria-label="Köprü masası"><div class="sk-soz" role="status"></div><div class="sk-kose"></div><div class="at-dugmeler"></div></section><details class="sk-gunluk"><summary></summary><ul class="liste"></ul></details>';
    function kay(x) { x.scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' }); }
    function s(q) { return kok.querySelector(q); }
    var bol = s('.sk-bol'), sahne = s('.sk-sahne'), yol = s('.sk-yol'), adalar = s('.sk-adalar'), soz = s('.sk-soz'), kose = s('.sk-kose'), dg = s('.sk-panel .at-dugmeler'), hazir = false, gun = s('.sk-gunluk');

    /* ---- Yerleşim ---- */
    var PX = [.13, .38, .62, .87], PY = [[.31, .2, .22, .33], [.72, .8, .79, .7]], TY = [[.125, .375, .625, .875], [.145, .39, .61, .86]];
    function yer(n) { var W = sahne.clientWidth, H = sahne.clientHeight, c = n % 2, r = n >> 1; return tel ? [W * (c ? .755 : .245), H * TY[c][r], c, r] : [W * PX[r], H * PY[c][r], c, r]; }
    function egri(i, j, tip) {
      var p = yer(hal.s.indexOf(i)), q = yer(hal.s.indexOf(j)); if (p[0] > q[0]) { var t = p; p = q; q = t; }
      var e = tel ? 40 : 52, z = tel ? 9 : 12, y0 = p[1] - z, y1 = q[1] - z, W = sahne.clientWidth, yon, x0, x1;
      var ayni = tel ? p[2] === q[2] : p[3] === q[3];
      if (ayni) { yon = p[0] < W / 2 ? 1 : -1; x0 = p[0] + yon * e; x1 = q[0] + yon * e; return [x0, y0, (x0 + x1) / 2 + yon * (tel ? 26 + 24 * Math.abs(p[3] - q[3]) : 60), (y0 + y1) / 2, x1, y1]; }
      x0 = p[0] + e; x1 = q[0] - e; var uzak = !tel && p[2] === q[2] && Math.abs(p[3] - q[3]) > 1;
      return [x0, y0, (x0 + x1) / 2, (y0 + y1) / 2 + (uzak ? (p[2] ? -170 : 170) : (tip === 'y' ? 1 : -1) * (tel ? 16 : 30)), x1, y1];
    }
    // Rastgele dizilişlerden köprüleri en az dolaşanı
    function diz(x) {
      var iyi = null, puan = 1e9; for (var t = 0; t < 24; t++) {
        var d = [0, 1, 2, 3, 4, 5, 6, 7], i, j, m, c = 0; for (i = 7; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); m = d[i]; d[i] = d[j]; d[j] = m; }
        var K = x.k.map(function (p) { var A = d.indexOf(p[0]), C = d.indexOf(p[1]); if (A % 2 === C % 2 && Math.abs((A >> 1) - (C >> 1)) > 1) c += 3; return [A, C]; });
        for (i = 0; i < K.length; i++) for (j = 0; j < i; j++) { var p = K[i], q = K[j]; if (p[0] % 2 !== p[1] % 2 && q[0] % 2 !== q[1] % 2) { var f = function (v, z) { return (v[0] % 2 === z ? v[0] : v[1]) >> 1; }; if ((f(p, 0) - f(q, 0)) * (f(p, 1) - f(q, 1)) < 0) c++; } }
        if (c < puan) { puan = c; iyi = d; }
      } return iyi;
    }
    function ciz(yeni) {
      tel = sahne.clientWidth < 640; sahne.classList.toggle('tel', tel);
      yol.setAttribute('viewBox', '0 0 ' + sahne.clientWidth + ' ' + sahne.clientHeight);
      dugme.forEach(function (d, i) { var p = yer(hal.s.indexOf(i)); d.style.left = p[0] + 'px'; d.style.top = p[1] + 'px'; d.style.zIndex = 8 - hal.s.indexOf(i); });
      var h = hal.k.map(function (q) { var p = B.k[q[0]]; return kopru(egri(p[0], p[1], q[1]), q[1], !a.sakin && yeni === q[0]); }).join('');
      if (ada1 >= 0 && ada2 >= 0) h += '<path class="sk-taslak" d="' + yan(ornek(egri(ada1, ada2, 'y'), 12), 0) + '"/>';
      yol.innerHTML = h;
    }
    function bagli(i) { return hal.k.filter(function (q) { var p = B.k[q[0]]; return p[0] === i || p[1] === i; }).length; }
    function durumlar() {
      dugme.forEach(function (d, i) { var n = bagli(i), sc = i === ada1 || i === ada2; d.classList.toggle('yandi', n > 0); d.classList.toggle('secili', sc); d.classList.remove('ipucu'); d.setAttribute('aria-pressed', String(sc)); d.setAttribute('aria-label', B.s[i] + (n ? ', ışığı yanıyor, ' + n + ' köprü' : ', ışığı sönük')); });
      var tam = bitti(B); sahne.classList.toggle('tamam', tam);
      Array.prototype.forEach.call(bol.children, function (x, i) { var t = bitti(BOLUM[i]); x.classList.toggle('yandi', t); if (i === kayit.b) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); x.setAttribute('aria-label', 'Bölüm ' + (i + 1) + ': ' + BOLUM[i].ad + (t ? ', bütün adalar ışıklı' : '')); });
      s('.sk-say').textContent = 'Işıklı ada: ' + dugme.filter(function (d) { return d.classList.contains('yandi'); }).length + ' / 8 · Köprü: ' + hal.k.length;
      gun.hidden = !hal.k.length; s('.sk-gunluk summary').textContent = 'Kurduğun köprüler (' + hal.k.length + ')';
      dol(s('.sk-gunluk ul'), hal.k.map(function (q) { var p = B.k[q[0]]; return el('li', {}, [el('strong', {}, B.s[p[0]] + ' ile ' + B.s[p[1]]), el('span', { class: 'soluk' }, ' (' + TUR[q[1]] + ')'), el('p', {}, p[3])]); }));
    }

    /* ---- Panel ---- */
    function anlam(i) { var d = DO.duygu(B.s[i]); return d ? d.kisa : ANLAM[B.s[i]]; }
    function tanim(i) { return el('p', {}, [el('strong', {}, B.s[i] + ': '), anlam(i) + '.']); }
    function dug(ic, f, sinif) { return el('button', { type: 'button', class: 'dugme ' + (sinif || ''), onclick: f }, ic); }
    function simge(tip) { var x = el('span', { class: 'sk-simge', 'aria-hidden': 'true' }); x.innerHTML = '<svg viewBox="0 0 48 26">' + kopru(tip === 'y' ? [5, 9, 24, 23, 43, 9] : [4, 19, 24, 5, 44, 19], tip) + '</svg>'; return x; }
    // Köşede varsayılan olarak İpucu durur; panel sahnenin üstüne binerse sahne yukarı kayar
    function yaz(ic, dugmeler, k) {
      dol(soz, ic); dol(dg, dugmeler || []); dg.hidden = !dugmeler;
      if (!dugmeler) k = dug([a.ikon('lightbulb'), el('span', {}, 'İpucu')], ipucu, 'ikincil'); kose.replaceChildren(k || '');
      if (hazir && kose.parentNode.getBoundingClientRect().top < sahne.getBoundingClientRect().bottom) kay(sahne);
    }
    function bekle() {
      if (bitti(B)) return tamam([]);
      yaz([el('h4', {}, hal.k.length ? 'Yeni bir ada seç' : 'Bir ada seç'), el('p', {}, 'Sonra onunla yakın ya da karşıt anlamlı ikinci adayı bul.'),
        hal.k.length ? null : el('p', { class: 'sk-lejant kucuk', 'aria-label': 'Ahşap köprü yakın anlam, taş köprü karşıt anlam içindir.' }, [el('span', {}, [simge('y'), 'yakın anlam']), el('span', {}, [simge('k'), 'karşıt anlam'])])].filter(Boolean));
    }
    function tamam(on) {
      var kalan = B.k.length - hal.k.length, sirada = (kayit.b + 1) % BOLUM.length, son = BOLUM.every(bitti); while (!son && bitti(BOLUM[sirada])) sirada = (sirada + 1) % BOLUM.length;
      yaz(on.concat(el('p', { class: 'sk-soru' }, 'Bütün adalar ışıklandı.' + (kalan ? ' Bu haritada ' + kalan + ' köprü daha kurulabilir, istersen ara.' : ''))),
        son ? [dug('Bitir', bitir)] : [dug('Sıradaki bölüm', function () { bolum(sirada, true); }), dug('Burada bitir', bitir, 'ikincil')]);
    }
    function ipucu() {
      var ad = B.k.map(function (p, i) { return i; }).filter(function (i) { return !hal.k.some(function (q) { return q[0] === i; }); });
      var il = ad.filter(function (i) { return ada1 >= 0 ? B.k[i].indexOf(ada1) >= 0 && B.k[i].indexOf(ada1) < 2 : !bagli(B.k[i][0]) || !bagli(B.k[i][1]); });
      if (!il.length) { if (ada1 >= 0) { var es = B.s[ada1]; ada1 = -1; durumlar(); yaz([el('p', {}, '“' + es + '” adasının bütün köprüleri kurulu. Başka bir adadan başla.')]); kose.firstChild.focus(YERINDE); return; } il = ad; }
      var P = B.k[il[Math.floor(Math.random() * il.length)]], x = ada1 >= 0 ? ada1 : bagli(P[0]) ? P[1] : P[0], y = P[0] === x ? P[1] : P[0], tip = P[2] === 'y' ? 'yakın' : 'karşıt';
      dugme.forEach(function (d, i) { d.classList.toggle('ipucu', i === x); });
      yaz([el('h4', {}, B.s[x] + ' adasına bak'), el('p', {}, 'Onu bekleyen köprülerden biri ' + tip + ' anlamlı bir sözcüğe gidiyor. O sözcüğün anlamı: ' + anlam(y).charAt(0).toLocaleLowerCase('tr') + anlam(y).slice(1) + '.')]);
      dugme[x].focus(YERINDE);
    }
    function bos(i) { return B.k.filter(function (p, n) { return (p[0] === i || p[1] === i) && !hal.k.some(function (q) { return q[0] === n; }); }).length; }
    function bul(i, j) { for (var n = 0; n < B.k.length; n++) { var p = B.k[n]; if ((p[0] === i && p[1] === j) || (p[0] === j && p[1] === i)) return n; } return -1; }
    function sec(i) {
      if (isik) isik();
      if (ada2 >= 0) { ada1 = ada2 = -1; }
      if (ada1 === i) { ada1 = -1; durumlar(); ciz(); bekle(); return; }
      if (ada1 < 0) { ada1 = i; a.nota(330, .5, { guc: .05 }); durumlar(); ciz(); yaz([tanim(i), el('p', { class: 'soluk' }, bos(i) ? 'Şimdi ikinci adayı seç. Bu adayı bekleyen köprü sayısı: ' + bos(i) + '.' : 'Bu adanın bütün köprüleri kurulu. Kurduğun bir köprüyü yeniden okumak için komşusunu seç ya da başka bir adadan başla.')]); return; }
      var n = bul(ada1, i), ilk = ada1;
      if (n < 0) { a.nota(247, .4, { guc: .04 }); yaz([tanim(ilk), tanim(i), el('p', {}, 'Bu haritada bu ikisinin arasında köprü yok. Sen bir bağ görüyorsan nedenini kendine anlat. “' + B.s[ilk] + '” seçili duruyor' + (bos(ilk) ? ', onu bekleyen ' + bos(ilk) + ' köprü var; başka bir ada dene.' : '; onun bütün köprüleri kurulu, başka bir adadan başla.'))]); return; }
      var var_ = hal.k.find(function (q) { return q[0] === n; });
      if (var_) { ada1 = -1; durumlar(); ciz(); anlat(n, var_[1]); return; }
      ada2 = i; durumlar(); ciz(); sor(n, ilk, i);
    }
    function sor(n, i, j, uyari, odakSon) {
      function sc(tip) { return dug([simge(tip), tip === 'y' ? 'Yakın anlam' : 'Karşıt anlam'], function () { cevap(n, tip, i, j); }, 'ikincil sk-sec'); }
      yaz(uyari ? [el('p', {}, uyari)] : [tanim(i), tanim(j), el('p', { class: 'sk-soru' }, 'Aralarına hangi köprü uyar?')], [sc('y'), sc('k')], dug([a.ikon('x'), el('span', {}, 'Vazgeç')], function () { ada1 = ada2 = -1; durumlar(); ciz(); bekle(); dugme[j].focus(YERINDE); }, 'sade'));
      (uyari === undefined || odakSon ? dg.firstChild : dg.lastChild).focus(YERINDE);
    }
    function cevap(n, tip, i, j) {
      var P = B.k[n]; if (P[2] !== 'b' && P[2] !== tip) { a.nota(247, .5, { guc: .04 }); sor(n, i, j, 'Bu köprü tam oturmadı. “' + B.s[i] + '” ile “' + B.s[j] + '” ' + (tip === 'k' ? 'aynı yöne bakıyor, aralarında ince bir ton farkı var.' : 'birbirinden uzak iki uca bakıyor.') + ' Bir de ötekini dene.', tip === 'k'); return; }
      hal.k.push([n, tip]); a.kaydet(kayit); ada1 = ada2 = -1; a.nota(tip === 'y' ? 392 : 294, 1.2, { guc: .07 }); a.nota(tip === 'y' ? 494 : 440, 1.6, { guc: .07, gecik: .35 });
      ciz(n); anlat(n, tip); dugme[j].focus(YERINDE);
      var e = egri(i, j, tip); if (a.sakin) { durumlar(); return; }
      // Küçük bir ışık köprüden geçer, varınca ada yanar
      var g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), c = ornek(e, 4); g.innerHTML = '<circle r="26" fill="url(#sk-h)"/><circle r="5.5" fill="#fff3c9" stroke="#8a5a1e" stroke-width="1.5"/>'; yol.append(g);
      dugme[i].classList.add('yandi'); var A = yer(hal.s.indexOf(i)), Z = yer(hal.s.indexOf(j)); if (Math.hypot(c[0][0] - A[0], c[0][1] - A[1]) > Math.hypot(c[0][0] - Z[0], c[0][1] - Z[1])) c.reverse();
      var dur = a.kare(function (t) { var k = Math.min(1, Math.max(0, (t - .7) / 1.2)), q = c[Math.round(k * k * (3 - 2 * k) * (c.length - 1))]; g.setAttribute('transform', 'translate(' + f1(q[0]) + ' ' + f1(q[1]) + ')'); if (k >= 1) { g.remove(); isik = null; durumlar(); return false; } });
      g.setAttribute('transform', 'translate(' + f1(c[0][0]) + ' ' + f1(c[0][1]) + ')'); isik = function () { isik = null; dur(); g.remove(); durumlar(); };
    }
    function anlat(n, tip) {
      var P = B.k[n], ic = [el('h4', {}, [B.s[P[0]] + ' ile ' + B.s[P[1]] + ' ', el('span', { class: 'etiket' }, TUR[tip])]), el('p', {}, P[3])];
      if (bitti(B)) tamam(ic); else yaz(ic.concat(el('p', { class: 'soluk' }, 'Sıradaki köprü için bir ada seç.')));
    }
    function bitir() {
      kayit.son = true; a.kaydet(kayit);
      var yk = hal.k.filter(function (q) { return q[1] === 'y'; }).length;
      a.bitir({ baslik: BOLUM.every(bitti) ? 'Altı haritanın da ışığı yandı' : 'Adaların ışığı yandı', metin: 'Bu haritada ' + hal.k.length + ' köprü kurdun: ' + yk + ' yakın, ' + (hal.k.length - yk) + ' karşıt anlamlı. ' + B.son, duygular: B.s.filter(function (x) { return DO.duygu(x); }).slice(0, 4), not: 'Sözcük Köprüleri, ' + B.ad + ': ' + hal.k.map(function (q) { var p = B.k[q[0]]; return B.s[p[0]] + ' ile ' + B.s[p[1]] + ' ' + TUR[q[1]]; }).join('; ') + '.' });
    }

    /* ---- Bölüm ---- */
    function bolum(n, odak) {
      if (isik) isik(); var es = s('.at-bitis'); if (es) es.remove();
      kayit.b = n; kayit.son = false; B = BOLUM[n]; ada1 = ada2 = -1; hal = kayit.h[B.id];
      if (!hal || !Array.isArray(hal.s) || hal.s.length !== 8 || !Array.isArray(hal.k)) hal = kayit.h[B.id] = { s: diz(B), k: [] }; hal.k = hal.k.filter(function (q) { return B.k[q[0]]; }); a.kaydet(kayit);
      s('.sk-ad').textContent = B.ad; s('.g0').setAttribute('stop-color', B.g[0]); s('.g1').setAttribute('stop-color', B.g[1]);
      dugme = B.s.map(function (x, i) { var d = el('button', { type: 'button', class: 'sk-ada', onclick: function () { sec(i); } }); d.innerHTML = '<svg viewBox="0 0 120 96" aria-hidden="true">' + ada((i * 3 + n) % 8, 'sk-h') + '</svg><span></span>'; d.lastChild.textContent = x; return d; });
      dol(adalar, hal.s.map(function (i) { return dugme[i]; })); gun.open = false; ciz(); durumlar(); bekle(); if (odak) { s('.sk-ad').focus(YERINDE); kay(bol); }
    }
    BOLUM.forEach(function (x, i) { bol.append(el('button', { type: 'button', onclick: function () { bolum(i); } }, [String(i + 1), el('i', { 'aria-hidden': 'true' })])); });
    gun.append(dug([a.ikon('rotate-ccw'), 'Bu bölümün köprülerini kaldır'], function () { delete kayit.h[B.id]; bolum(kayit.b); s('.sk-ad').focus(YERINDE); }, 'sade'));
    a.dinle(window, 'resize', function () { ciz(); }); bolum(kayit.b); hazir = true;
  }
});
