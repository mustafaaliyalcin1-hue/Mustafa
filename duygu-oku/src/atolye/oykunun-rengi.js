// ÖYKÜNÜN RENGİ — cümle cümle boyanan öykü dalgaya dönüşür, örnek okurun dalgasıyla aynı ufukta buluşur.
var PI = Math.PI, KUME = ['gerilim', 'ofke', 'bag', 'kesif', 'kendilik', 'umut'];
var KISA = { gerilim: 'Gerilim', ofke: 'Öfke', bag: 'Bağ', kesif: 'Keşif', kendilik: 'Kendilik', umut: 'Umut', r: 'Renksiz' };
var RENK = { gerilim: '#257de0', ofke: '#f47230', bag: '#00b894', kesif: '#f2a600', kendilik: '#ee7fac', umut: '#1f9a35', r: '#c3b698' };
var FIRCA = ['', 'ince', 'orta', 'kalın'], YUK = [0, .4, .68, 1];
var IKON = { gerilim: 'shield', ofke: 'flame', bag: 'users', kesif: 'compass', kendilik: 'user-round', umut: 'sprout', r: 'circle-dashed' };
/* derleyici bulsun: ikon: 'shield' ikon: 'user-round' ikon: 'circle-dashed' ikon: 'blend' */
function ikonu(k) { return DO.ikon(IKON[k]); }
function dug(sinif, f, ic, oz) { return DO.el('button', Object.assign({ type: 'button', class: sinif, onclick: f }, oz), ic); }
function kutu(c, ic) { return DO.el('div', { class: c }, ic); }
function ikiSatir(x, y) { return DO.el('span', {}, [DO.el('strong', {}, x), DO.el('small', {}, y)]); }
function bas(b, x) { b.setAttribute('aria-pressed', String(!!x)); }
function kucult(k, n) { return DO.duygular.filter(d => d.kume === k).slice(0, n).map(d => d.ad.toLocaleLowerCase('tr')).join(', '); }
function tamAd(k) { return DO.kumeler[k] || KISA[k]; }
/* Dalga: her kümenin kendi tepe biçimi ve dokusu var, renk tek ipucu değil */
var BICIM = {
  bag: u => Math.pow(Math.sin(PI * u), 1.15),
  gerilim: u => Math.pow(Math.sin(PI * u), .55) * (.8 + .2 * Math.cos(PI * 12 * (u - .5))),
  ofke: u => { var n = [[0, 0], [.3, .8], [.47, .34], [.68, 1], [1, 0]], i = 1; while (u > n[i][0]) i++; return n[i - 1][1] + (n[i][1] - n[i - 1][1]) * (u - n[i - 1][0]) / (n[i][0] - n[i - 1][0]); },
  kesif: u => u < .74 ? Math.pow(u / .74, 2) : Math.pow(Math.cos((u - .74) / .26 * PI / 2), .8),
  kendilik: u => Math.pow(Math.sin(PI * u), .6) * (1 - .52 * Math.exp(-Math.pow((u - .5) / .14, 2))),
  umut: u => { return [[.17, .17, .5], [.45, .2, .74], [.77, .23, 1]].reduce((m, c) => { var d = (u - c[0]) / c[1]; return d * d < 1 ? Math.max(m, c[2] * Math.sqrt(1 - d * d)) : m; }, 0); },
  r: u => .25 * Math.sin(PI * u)
};
var DOKU = {
  gerilim: '10" height="8"><path d="M0 6l2.5-4L5 6l2.5-4L10 6"/>', ofke: '9" height="9"><path d="M-2 11L11-2M-2 2L2-2M7 11l4-4" stroke-width="2"/>', bag: '20" height="9"><path d="M0 5q5-5 10 0t10 0"/>',
  kesif: '11" height="11"><path d="M3 3h.01M8.5 8.500h.01" stroke-width="3" stroke-linecap="round"/>', kendilik: '18" height="18"><circle cx="9" cy="9" r="3"/><circle cx="9" cy="9" r="7"/>', umut: '14" height="14"><path d="M7 13V5M7 10Q3 10 3 6M7 8q4 0 4-4"/>', r: '40" height="40">'
};
function koyult(h, o) { return '#' + [1, 3, 5].map(i => ('0' + Math.round(parseInt(h.substr(i, 2), 16) * o).toString(16)).slice(-2)).join(''); }
// o: p id öneki, y ufuk, h en çok yükseklik, yon 1 yukarı, -1 aşağı
function dalga(o) {
  var n = o.v.length, s = o.w / n, H = o.H || o.v.map(oran), P = o.p;
  function kenar(i) { return i <= 0 ? H[0] * .4 : i >= n ? H[n - 1] * .4 : Math.min(H[i - 1], H[i]) * .55; }
  function yuk(i, u) { var a = kenar(i), b = kenar(i + 1), t = a + (b - a) * u * u * (3 - 2 * u), k = o.v[i] ? o.v[i].k : 'r'; return t + (H[i] - t) * BICIM[k](u); }
  function X(i, u) { return (o.x + (i + u) * s).toFixed(1); } function Y(q) { return (o.y - o.yon * q * o.h).toFixed(1); }
  function ust(i, c) { var d = []; for (var j = 0; j <= 32; j++) d.push(X(i, j / 32) + ' ' + Y(yuk(i, j / 32) * c)); return d; }
  function alan(i, c) { return `M${X(i, 0)} ${Y(0)}L` + ust(i, c).join('L') + `L${X(i, 1)} ${Y(0)}z`; }
  var hepsi = [], gr = '', gr2 = '', doku = '', kalem = '', cizgi = '', i, c;
  for (i = 0; i < n; i++) {
    var v = o.v[i]; hepsi.push(i); c = v ? RENK[v.k] : '#e9dfc8'; var c2 = v ? (v.i ? RENK[v.i] : koyult(c, .82)) : '#e2d6bb';
    [i ? .16 : 0, i < n - 1 ? .84 : 1].forEach(u => { var f = ((i + u) / n).toFixed(4); gr += `<stop offset="${f}" stop-color="${c}"/>`; gr2 += `<stop offset="${f}" stop-color="${c2}"/>`; });
    if (v) { doku += `<path d="${alan(i, 1)}" fill="url(#` + P + v.k + ')"/>' + (v.i ? `<path d="${alan(i, .5)}" fill="url(#` + P + v.i + ')"/>' : ''); cizgi += '<path d="M' + ust(i, 1).join('L') + `" stroke="${koyult(c, .62)}" stroke-width="2.2"/><path d="M` + ust(i, .8).join('L') + '" stroke="#fff" stroke-opacity=".45" stroke-width="1.6"/>'; }
    else kalem += '<path d="M' + ust(i, 1).join('L') + '" stroke="#8c7f63" stroke-width="1.6" stroke-dasharray="4 5"/>';
    if (v && v.k === 'kesif') [[.78, 1.1, 2.4], [.9, .98, 1.8], [.95, 1.12, 1.4]].forEach(b => doku += `<circle cx="${X(i, b[0])}" cy="${Y(H[i] * b[1])}" r="${b[2]}" fill="${RENK.kesif}"/>`);
  }
  function tum(c) { return `M${X(0, 0)} ${Y(0)}L` + hepsi.map(i => ust(i, c).join('L')).join('L') + `L${X(n - 1, 1)} ${Y(0)}z`; }
  function gd(ad, st) { return '<linearGradient id="' + P + ad + `" gradientUnits="userSpaceOnUse" x1="${o.x}" y1="0" x2="${o.x + o.w}" y2="0">${st}</linearGradient>`; }
  var svg = '<defs>' + gd('g1', gr) + gd('g2', gr2) + Object.keys(DOKU).map(k => '<pattern id="' + P + k + `" patternUnits="userSpaceOnUse" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" width="${DOKU[k]}</pattern>`).join('') + '</defs>' +
    `<path d="${tum(1)}" fill="url(#${P}g1)" fill-opacity=".9"/><path d="${tum(.5)}" fill="url(#${P}g2)" fill-opacity=".85"/>${doku}<g fill="none" stroke-linecap="round" stroke-linejoin="round">` + kalem + cizgi + '</g>';
  return { svg: svg, tepe: q => { var m = 0; [-.16, -.08, 0, .08, .16].forEach(e => { var t = Math.max(0, Math.min(n - .001, q + e)), i = Math.floor(t); m = Math.max(m, yuk(i, t - i)); }); return [o.x + q * s, +Y(m)]; } };
}
function oran(v) { return !v ? .2 : v.k === 'r' ? .24 : YUK[v.f]; }
function kayik(t, b) { b = b || 1; return '<g transform="translate(' + t[0].toFixed(1) + ` ${(t[1] - 1).toFixed(1)}) scale(${b})" stroke="#3b4a55" stroke-width="1.4" stroke-linejoin="round"><path d="M0-22L-10-5H10z" fill="#fffdf6"/><path d="M0-22V-5H10z" fill="#dfe6e6"/><path d="M-20-9L-10-5H10L20-9 12 4H-12z" fill="#fffdf6"/><path d="M-10-5L0 4 10-5z" fill="#dfe6e6"/></g>`; }
/* Kapak */
var KAPAK = (() => {
  var d = dalga({ p: 'oyk-', x: 0, w: 320, y: 128, h: 82, yon: 1, v: [{ k: 'kesif', f: 2 }, { k: 'gerilim', f: 2 }, { k: 'ofke', f: 3 }, { k: 'bag', f: 3 }, { k: 'umut', f: 3 }] });
  function satir(x, y, w, c) { return `<path d="M${x} ${y}h${w}" stroke="` + (c ? RENK[c] : '#b9ab8c') + '" stroke-width="' + (c ? 6 : 2) + '" stroke-opacity="' + (c ? .6 : 1) + '" stroke-linecap="round"/>'; }
  return `<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#14303f"/><circle cx="262" cy="30" r="13" fill="#f6e7c1"/><path d="M34 28h.1M88 16h.1M150 26h.1M214 14h.1M300 62h.1" stroke="#f6e7c1" stroke-width="2.6" stroke-linecap="round"/>${d.svg}<path d="M0 128h320v52H0z" fill="#0e2532"/>` +
    '<path d="M48 134q56-16 112 2 56-18 112-2l14 40q-66-12-126 4-60-16-126-4z" fill="#7a4a2b"/><path d="M54 130q54-14 106 4 52-18 106-4l12 38q-62-12-118 4-56-16-118-4z" fill="#fbf3e1"/><path d="M160 134v38" stroke="#cdbd98" stroke-width="2"/><g fill="none" transform="translate(0 3)">' +
    satir(66, 136, 70, 'kesif') + satir(62, 146, 48) + satir(118, 147, 32, 'gerilim') + satir(58, 156, 86, 'ofke') + satir(182, 136, 74, 'bag') + satir(178, 146, 30) + satir(216, 145, 46, 'umut') + satir(176, 156, 88) + '</g>' + kayik(d.tepe(3.5), 1.05) + '</svg>';
})();
/* Öyküler. Okur satırı: küme harfi, fırça, varsa ikinci küme : neden */
var OYKU = [
  { id: 'semsiye', ad: 'Kırmızı Şemsiye', res: '<path d="M30 30v17a5 5 0 0 1-10 0" fill="none" stroke="#6b4a33" stroke-width="3" stroke-linecap="round"/><path d="M30 9V5" stroke="#6b4a33" stroke-width="3" stroke-linecap="round"/><path d="M6 32a24 24 0 0 1 48 0q-6-6-12 0-6-6-12 0-6-6-12 0-6-6-12 0z" fill="#d2483b"/><path d="M30 8q-11 8-12 24M30 8q11 8 12 24" fill="none" stroke="#9c2f26" stroke-width="1.5"/><path d="M46 41l-2 6M53 38l-2 6M10 42l-2 6" stroke="#4b86a6" stroke-width="2.5" stroke-linecap="round"/>',
    par: [3, 3, 2, 2], duy: { gerilim: 'Tedirginlik', ofke: 'Öfke', bag: 'Yalnızlık', kesif: 'Merak', kendilik: 'Pişmanlık', umut: 'Umut' },
    c: ['Zil çaldığında yağmur yeni başlamıştı.', 'Elif, kapının önünde annesinin kırmızı şemsiyesini açtı; iki kişinin rahatça sığacağı kadar büyüktü.', 'Nisan merdivenin altında durmuş, çantasını başının üstünde tutuyordu.',
      'Geçen haftaki tartışmadan beri hiç konuşmamışlardı.', 'Elif önce yürüyüp gitti, köşeye kadar da arkasına bakmadı.', 'Sonra ayakları kendiliğinden yavaşladı.',
      '“Aynı yöne gidiyoruz ya,” dedi geri dönünce, şemsiyeyi biraz yana eğerek.', 'Nisan bir şey söylemedi, yalnızca bir adım attı ve şemsiyenin altına girdi.',
      'Yol boyunca ikisinin de birer omzu ıslandı.', 'Apartmanın önünde Nisan, “Yarın da yağacakmış,” dedi.'],
    o: [{ ad: 'Defne', in: 'Defne’nin', v: 'r1:Burada yalnızca hava var, henüz bir duygu görmedim.|b2:İki kişilik şemsiye bana birinin eksik olduğunu düşündürdü.|b2:Nisan orada tek başına kalmış gibi geldi.|o2:Konuşmamak da bir kızgınlık olabilir.|o3:Arkasına bakmaması, kırgınlığının sürdüğünü düşündürdü.|b2:Ayakları yavaşladıysa içinden bir şey onu geri çağırıyor.|b3:“Aynı yöne” sözü bana barışma isteği gibi geldi.|u2:Bir adım küçük ama bana çok şey söyledi.|b3:İkisi de biraz ıslanmış; demek ki şemsiyeyi paylaşmışlar.|u3:Yarın yine birlikte yürümek istiyor diye okudum.' },
      { ad: 'Mert', in: 'Mert’in', v: 'g1:Yağmur başlayınca içime küçük bir tedirginlik geldi.|u1:Kocaman, kırmızı bir şemsiye. İçimi açtı.|g2:Islanacak ve eve nasıl gideceğini bilmiyor.|g2o:Kim önce konuşacak belli değil, beklemek zor.|k2:Yürüyüp giderken içi pek rahat değildi bence.|k3:Gittiğine pişman oldu diye düşündüm.|g2u:Karşısındaki hayır diyebilir, yine de soruyor.|g1:Susması bana hâlâ çekindiğini düşündürdü.|u2:Islanmışlar ama bunu dert etmemişler gibi.|u2:Havadan söz etmek, “barıştık” demenin dolaylı yolu gibi.' }] },
  { id: 'radyo', ad: 'Dedemin Radyosu', res: '<path d="M16 22L45 7" stroke="#6b5a48" stroke-width="2.5" stroke-linecap="round"/><rect x="6" y="21" width="48" height="30" rx="5" fill="#96603a"/><rect x="10" y="25" width="40" height="22" rx="3" fill="#f3e2bd"/><circle cx="21" cy="36" r="8" fill="#6b4a33"/><circle cx="21" cy="36" r="3.5" fill="#b98a5c"/><path d="M33 30h14" stroke="#6b4a33" stroke-width="2"/><path d="M42 27v6" stroke="#d2483b" stroke-width="2"/><circle cx="36" cy="40" r="3" fill="#6b4a33"/><circle cx="45" cy="40" r="3" fill="#6b4a33"/>',
    par: [2, 3, 2, 4], duy: { gerilim: 'Tedirginlik', ofke: 'Öfke', bag: 'Özlem', kesif: 'Merak', kendilik: 'Hayal kırıklığı', umut: 'Rahatlama' },
    c: ['Dedemin pilli radyosu üç yıldır rafta susuyordu.', 'O cumartesi arka kapağını açtım; tozun içinden teller, bobinler ve renkli parçalarla minicik bir şehir çıktı.',
      'Kopuk bir teli hemen buldum.', '“Oldu bu iş,” dedim, daha hiçbir şey olmamışken.', 'Düğmeyi çevirdim, ses çıkmadı.',
      'Kardeşim Ali kapıdan başını uzatıp, “Daha da bozdun galiba,” dedi.', 'Tornavidayı masaya biraz sert bıraktım.',
      'Akşam annem yanıma oturdu, pil yuvasındaki pası gösterdi: “Deden de hep burayı unuturdu.”', 'Pası birlikte temizledik, kapağı kapattık, kimse bir şey söylemedi.', 'Önce bir cızırtı geldi, ardından uzaklardan bir türkü.', 'Annem radyoyu kapatmadı, sesini de açmadı; öylece dinledi.'],
    o: [{ ad: 'Selin', in: 'Selin’in', v: 'b2:“Susuyordu” deyince aklıma radyodan çok dede geldi.|m3:Bir radyonun içinde şehir görmek için gerçekten merak etmek gerek.|u2:Sorunu bulduğuna sevinmiştir.|u3:Çok inanmış, ben de onunla inandım.|k2:Beklediği olmadı; hayal kırıklığı tam burada.|o2:Ali’nin sözü sırası değilken geldi, ben olsam kızardım.|o3:Tornavida onun yerine konuşmuş.|b3:Annesi yardım ederken dedeyi de odaya getirdi.|b2:Konuşmadan birlikte çalışmak bana yakınlık gibi geldi.|m3:Türküyü beklemiyordum, ben de şaşırdım.|b3:Annesi türküyü değil, sanki dedeyi dinliyordu.' },
      { ad: 'Emir', in: 'Emir’in', v: 'r1:Bana düz bir bilgi gibi geldi, renk vermedim.|m2:Tozun içinde şehir bulmak bence tam bir keşif.|m2:İpucu yakalamış bir araştırmacı gibi.|g1u:Erken sevinince ben hep biraz tedirgin olurum.|g2:Ses çıkmayınca ben de gerildim.|k2:Kardeşinin önünde başaramamak onu utandırmış olabilir.|k3o:Bence Ali’ye değil, kendine kızdı.|u3:Dedenin de aynı yeri unutması içini rahatlatmıştır.|g2:Kimse konuşmuyor, çünkü yine çalışmayabilir.|u3:Sonunda çalıştı, omuzlarım gevşedi.|u2:Gürültüsüz bir mutluluk gördüm.' }] },
  { id: 'orman', ad: 'Kapılı Orman', res: '<path d="M4 53h52" stroke="#8c7f63" stroke-width="2.5" stroke-linecap="round"/><path d="M23 53q3-10 1-24h13q-2 14 2 24z" fill="#8a5a3a"/><path d="M30 5q9-1 12 6 9 1 9 9 0 11-12 11H21Q9 31 9 21q0-8 9-10 3-6 12-6z" fill="#4f8a5b"/><path d="M18 17q4-4 8-2M33 13q5-1 8 3M22 25q4 2 8 0" fill="none" stroke="#2f6040" stroke-width="1.8" stroke-linecap="round"/><path d="M26.5 53V43a4 4 0 0 1 8 0v10z" fill="#d2483b"/><circle cx="32.5" cy="48" r="1.1" fill="#fbf3e1"/>',
    par: [2, 4, 1, 4], duy: { gerilim: 'Kaygı', ofke: 'Öfke', bag: 'Şefkat', kesif: 'Hayret', kendilik: 'Hayal kırıklığı', umut: 'Gurur' },
    c: ['Liste panoya asıldığında koridor bir anda doldu.', 'Zeynep parmağını isimlerin üzerinde gezdirdi ve kendi adını en altta, “dekor” yazısının yanında buldu.',
      'Başrolün karşısında Baran yazıyordu.', 'Oysa Baran ona sahneye çıkmayı hiç düşünmediğini söylemişti.', '“Tebrikler,” dedi Zeynep, sesi istediğinden kısık çıktı.', 'Baran gülümsedi, sonra gülümsemesi yarıda kaldı.',
      'Zeynep provalar boyunca mukavvadan bir orman kurdu; her ağacın gövdesine küçük bir kapı çizdi.',
      'Oyun gecesi Baran ikinci perdede sözünü unuttu.', 'Salon sustu, perde arkasında Zeynep nefesini tuttu.', 'Baran en yakın ağaca yürüdü, küçük kapıyı tıklattı ve “Burada biri olmalıydı,” diyerek oyuna döndü.', 'Alkış bittiğinde ışıklar bir süre daha ormanın üstünde kaldı.'],
    o: [{ ad: 'İpek', in: 'İpek’in', v: 'm2:Koridor dolunca ben de listeyi merak ettim.|k3:En altta olmak canını sıkmıştır; hayal kırıklığı gördüm.|k2:İçinden “Neden ben değilim?” demiş olabilir.|o2:Haksızlık gibi gelmiş olmalı, Baran istemiyordu bile.|k2b:Hem kutluyor hem üzülüyor, ikisi aynı cümlede.|b2:Arkadaşının üzüldüğünü fark etti bence.|u3:Dekoru kendi işi yapmış, her kapıda emek var.|g3:Sahnede söz unutmayı düşünmek bile beni geriyor.|g3b:Nefesini tuttuysa Baran için endişelenmiş.|b3:Küçük kapı ikisini aynı oyunda buluşturdu.|u3:Işık ormanda kalınca Zeynep de alkışlandı diye okudum.' },
      { ad: 'Arda', in: 'Arda’nın', v: 'g2:Liste beklemek beni hep gerer.|r1:Adını bulmuş. Ne hissettiğini henüz bilmiyorum.|m1:Baran’ın adını görünce şaşırdım.|m2:Şaşkınlık ağır bastı; demek ki fikri değişmiş.|b2:Sesi kısık da olsa arkadaşını kutluyor.|k2:Baran kendini biraz suçlu hissetti sanki.|m3:Her ağaca kapı çizmek, meraklı birinin işi.|k2:Herkesin önünde unutmak utandırıcı olabilir.|g2:O sessizlik bana uzun sürmüş gibi geldi.|u3m:Çözümü bulunca içim ferahladı.|b2:Kimse ormandan ayrılmak istememiş gibi geldi.' }] },
  { id: 'bisiklet', ad: 'Mavi Bisiklet', ornek: 'Bir Tur Daha', res: '<path d="M4 53h52" stroke="#8c7f63" stroke-width="2.5" stroke-linecap="round"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="15" cy="41" r="10.5" stroke="#4a412f" stroke-width="3"/><circle cx="45" cy="41" r="10.5" stroke="#4a412f" stroke-width="3"/><path d="M15 41l9-17h15l6 17M24 24l7 17h-16M31 41l8-17" stroke="#2f7fc4" stroke-width="3"/><path d="M20 23h8" stroke="#6b4a33" stroke-width="4"/><path d="M39 24l-2-6h5" stroke="#6b4a33" stroke-width="3"/></g><circle cx="31" cy="41" r="2.5" fill="#4a412f"/>',
    par: [2, 2, 3, 2, 2], duy: { gerilim: 'Kaygı', ofke: 'Öfke', bag: 'Şefkat', kesif: 'Hayret', kendilik: 'Utanç', umut: 'Gurur' },
    c: ['Deniz on iki yaşındaydı ve hâlâ bisiklet süremiyordu.', 'Bunu sınıfta kimse bilmiyordu; bisiklet gezisinin listesine adını yazarken eli biraz titredi.',
      'Cumartesi sabahı ablası Ece, eski mavi bisikleti bodrumdan çıkardı.', '“Seleyi ben tutacağım,” dedi, “bırakmak yok.”',
      'İlk denemede Deniz üç metre gidip çimlere devrildi.', 'Karşı balkondan küçük bir çocuk kıkırdadı.', 'Deniz bisikleti yerde bırakıp kaldırıma oturdu, dizindeki çimleri silkeledi.',
      'Ece yanına çömeldi: “Ben öğrenirken dosdoğru çöp kovasına girmiştim.”', 'Deniz istemeden güldü, sonra yeniden seleye çıktı.',
      'Sokağın sonuna vardığında arkasına baktı; Ece çoktan kaldırımda durmuş, el sallıyordu.', 'Deniz frene basmadı, bir tur daha attı.'],
    o: [{ ad: 'Yağmur', in: 'Yağmur’un', v: 'k2:Yaşıtları sürerken sürememek onu utandırıyor diye düşündüm.|g3:Eli titriyorsa içinde sakladığı bir kaygı var.|b2:Ablası sabah sabah onun için uğraşıyor.|b3:“Bırakmak yok” sözü bana güven verdi.|k2:Hemen düşmek hevesini kırmıştır.|k3o:Birinin gülmesi hem utandırır hem kızdırır.|k2:Kaldırıma oturunca vazgeçmek üzere sandım.|b3:Ablası kendi düşüşünü anlatarak onu yalnız bırakmadı.|u2:Gülünce yeniden deneyecek gücü buldu.|m3u:Tek başına sürdüğünü görünce çok şaşırmıştır.|u3:Bir tur daha atması bana gurur gibi geldi.' },
      { ad: 'Kaan', in: 'Kaan’ın', v: 'r1:Bu cümle bana yalnızca bilgi verdi.|g2k:Sır taşımak insanı gerer; biraz da utanıyor bence.|m2:Bodrumdan çıkan eski bisikleti merak ettim.|g2:Söz verilse bile düşmekten korkuyor olabilir.|g2:Devrilince ben de irkildim.|o2:Çocuğun gülmesi bana haksızlık gibi geldi.|o2k:Bence en çok kendine kızdı.|m2b:Ablasının da düştüğünü öğrenmek onu şaşırtmıştır.|u2:İstemeden gülmek, içinin hafiflediğini gösteriyor.|b2:El sallayan abla “Sana güveniyorum” diyor gibi.|u3:Frene basmaması, artık korkmadığını düşündürdü.' }] }
];
var HARF = { g: 'gerilim', o: 'ofke', b: 'bag', m: 'kesif', k: 'kendilik', u: 'umut', r: 'r' };
OYKU.forEach(o => { o.o.forEach(k => { k.v = k.v.split('|').map(s => { var i = s.indexOf(':'); return { k: HARF[s[0]], f: +s[1], i: HARF[s.slice(2, i)], n: s.slice(i + 1) }; }); }); });
var FARK = ['Aynı cümle iki ayrı kapı açmış. Metin ikisine de yer veriyor.', 'Siz iki ayrı ipucuna bakmış olabilirsiniz. Seninki hangi sözcüktü?', 'Farklı okumak normal. Herkes cümleye kendi anılarıyla da bakar.', 'Biriniz olaya, biriniz kişinin içine bakmış olabilir.'];
var AYNI = ['Aynı renge uzanmışsınız. Nedeniniz yine de başka olabilir.', 'Burada renkleriniz buluşmuş. Seni bu renge hangi sözcük götürdü?'];
function resim(o, sinif) { return `<svg class="${sinif}" viewBox="0 0 60 58" aria-hidden="true">${o.res}</svg>`; }
DO.atolye.ekle({
  id: 'oykunun-rengi', ad: 'Öykünün Rengi', oda: 'oku', ikon: 'brush', sure: '5 dk', sira: 7, kapak: KAPAK,
  ozet: 'Öyküyü cümle cümle boya, renkleri bir dalgaya dönüşsün.',
  kur: (kok, a) => {
  var el = a.el, S = a.yukle({}), oyku, B, aktif = 0, firca = 2, iki = false, okur = 0, bak = 0, gorunum = 'boya', H = [], tekne = 0, durKare = null, cizim, R = {};
  if (!S || typeof S !== 'object' || !S.r) S = { s: OYKU[0].id, r: {} };
  function kayit(o) { return S.r[o.id] || (S.r[o.id] = { b: o.c.map(() => null), ad: '' }); }
  OYKU.forEach(o => { var k = S.r[o.id]; if (k && Array.isArray(k.b) && k.b.length === o.c.length) k.b = k.b.map(v => v && KISA[v.k] && YUK[v.f] ? v : null); else S.r[o.id] = null; });
  function dolu(o) { return kayit(o).b.every(Boolean); }
  function sakla() { S.s = oyku.id; a.kaydet(S); }
  function siradaki(n) { for (var j = 1; j <= B.length; j++) if (!B[(n + j) % B.length]) return (n + j) % B.length; return -1; }
  var raf = el('div', { class: 'or-raf', role: 'group', 'aria-label': 'Öykü seç' }), yer = kutu('or-yer');
  kok.append(el('p', { class: 'giris' }, 'Bir öykü seç ve yavaşça oku. Her cümle sende hangi duyguyu uyandırıyorsa boya kutusundan o rengi seç. Doğru ya da yanlış renk yok.'), raf, yer);
  function bitisSil() { var e = kok.querySelector('.at-bitis'); if (e) e.remove(); }
  function basa() { raf.scrollIntoView({ block: 'nearest' }); R.c[aktif].focus({ preventScroll: true }); }
  function rafCiz() {
    raf.replaceChildren(...OYKU.map(o => {
      var bitti = dolu(o), b = dug('', () => { if (o !== oyku) { ac(o); raf.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); } }); bas(b, o === oyku);
      b.innerHTML = resim(o, 'or-kucuk'); b.append(ikiSatir(o.ad, bitti ? 'boyandı' : o.c.length + ' cümle')); return b;
    }));
  }
  function ac(o) {
    oyku = o; B = kayit(o).b; H = B.map(oran); iki = false; bitisSil();
    aktif = Math.max(0, siradaki(B.length - 1)); sakla(); rafCiz(); if (dolu(o)) sonuc(); else boya();
  }
  /* Boyama */
  function boya() {
    gorunum = 'boya'; tekne = aktif; cizim = el('div', { class: 'or-kagit or-ust', 'aria-hidden': 'true' });
    var n = 0, sayfa = el('article', { class: 'or-sayfa', 'aria-label': oyku.ad }); sayfa.innerHTML = resim(oyku, 'or-resim'); sayfa.append(el('h3', {}, oyku.ad)); R.c = [];
    oyku.par.forEach(say => { var p = el('p'); for (var j = 0; j < say; j++, n++) (i => {
      var not = el('span', { class: 'gizli-metin' }), ik = el('span', { class: 'or-im', 'aria-hidden': 'true' });
      var c = el('span', { class: 'or-c', role: 'button', tabindex: '0', onclick: () => sec(i), onkeydown: e => tus(e, i) }, [oyku.c[i], ik, not]); c.not = not; c.im = ik;
      R.c[i] = c; p.append(c, ' ');
    })(n); sayfa.append(p); });
    R.soru = el('p', { class: 'or-soru', role: 'status' }); R.alt = el('small', { class: 'or-alt' });
    R.firca = [1, 2, 3].map(f => { var b = dug('', () => { firca = f; var v = B[aktif]; if (v && v.k !== 'r') { v.f = f; sakla(); canlan(); } tazele(); }, null, { 'aria-label': 'Fırça: ' + FIRCA[f], title: FIRCA[f] + ' fırça' }); b.innerHTML = '<svg viewBox="0 0 40 24" aria-hidden="true"><path d="M6 14q8-7 14-2t14-3" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="' + [0, 2.5, 6, 11][f] + '"/></svg>'; return b; });
    R.kap = KUME.concat('r').map(k => {
      var b = dug('or-kap', () => ver(k), [el('span', { class: 'or-boya' + (k === 'r' ? ' or-yok' : '') }, ikonu(k)), ikiSatir(KISA[k], k === 'r' ? 'burada renk görmedim' : k === 'ofke' ? 'kızgınlık, haksızlığa tepki' : kucult(k, 2))], { 'data-kume': k === 'r' ? null : k }); b.k = k; return b;
    });
    R.iki = dug('or-kap', () => { iki = !iki; tazele(); }, [el('span', { class: 'or-boya or-bos' }, a.ikon('blend')), ikiSatir('İki renk', 'bir cümleye iki duygu')]);
    R.gor = dug('dugme', () => sonuc(true), [a.ikon('brush'), 'Dalgamı gör']);
    var palet = el('div', { class: 'or-palet', role: 'group', 'aria-label': 'Boya kutusu' }, [kutu('or-bas', [el('div', {}, [R.soru, R.alt]), el('div', { class: 'or-firca', role: 'group', 'aria-label': 'Fırça kalınlığı: duygu ne kadar güçlü?' }, R.firca)]), kutu('or-kaplar', R.kap.concat(R.iki)), R.gor]);
    yer.replaceChildren(cizim, kutu('or-iki-sutun', [el('div', { class: 'or-sol' }, [
      el('details', { class: 'or-acik' }, [el('summary', {}, 'Renkler ve fırçalar ne anlatıyor?'), el('ul', { class: 'liste' }, KUME.map(k => el('li', { 'data-kume': k }, [el('strong', {}, DO.kumeler[k] + ': '), kucult(k) + '.'])).concat(el('li', {}, [el('strong', {}, 'Fırça: '), 'İnce fırça hafif, kalın fırça güçlü bir duygu demek. Boyadığın cümleye dokunup rengini her zaman değiştirebilirsin.']), el('li', {}, [el('strong', {}, 'Klavye: '), 'Ok tuşlarıyla cümleler arasında gez, Enter ile boya kutusuna geç.'])))]), sayfa]), palet]));
    tazele(); ciz();
  }
  // Klavye: cümleler tek sekme durağıdır; oklarla gezilir, Enter boya kutusuna geçer
  function tus(e, i) {
    var n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: B.length - 1 }[e.key];
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec(i); (R.kap.find(b => b.getAttribute('aria-pressed') === 'true') || R.kap[0]).focus(); }
    else if (n != null) { e.preventDefault(); sec(Math.max(0, Math.min(B.length - 1, n))); R.c[aktif].focus(); }
  }
  function sec(i) { aktif = i; iki = !!(B[i] && B[i].i); if (B[i] && B[i].k !== 'r') firca = B[i].f; tazele(); canlan(); }
  function ver(k) {
    var i = aktif, v = B[i], son;
    if (k !== 'r' && iki && (!v || v.k === 'r' || v.i)) { B[i] = { k: k, f: firca }; tazele(); sakla(); canlan(); return; }
    if (k !== 'r' && iki && v.k !== k) v.i = k; else B[i] = { k: k, f: k === 'r' ? 1 : firca };
    iki = false; sakla(); son = siradaki(i); if (son >= 0) aktif = son; else rafCiz(); tazele(); canlan();
    if (son >= 0) R.c[aktif].scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' });
  }
  function tazele() {
    var bitti = B.every(Boolean);
    R.c.forEach((c, i) => {
      var v = B[i]; c.className = 'or-c' + (i === aktif ? ' or-simdi' : '') + (v ? ' or-boyali or-f' + v.f : ''); c.tabIndex = i === aktif ? 0 : -1; if (i === aktif) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
      c.style.setProperty('--r1', v ? RENK[v.k] + (v.k === 'r' ? '55' : '66') : ''); c.style.setProperty('--r2', v ? RENK[v.i || v.k] + (v.k === 'r' ? '55' : '66') : '');
      c.not.textContent = ` (${i + 1}. cümle, ${adi(v)})`; c.im.replaceChildren(...v ? ['\u00a0', ikonu(v.k)].concat(v.i ? ikonu(v.i) : []) : []);
    });
    R.soru.textContent = iki && B[aktif] && !B[aktif].i && B[aktif].k !== 'r' ? KISA[B[aktif].k] + ' yanına hangi renk?' : bitti ? (aktif + 1) + '. cümle: ' + adi(B[aktif]).split(',')[0] : (aktif + 1) + '. cümle hangi renk?';
    R.alt.replaceChildren(el('span', {}, B.filter(Boolean).length + '/' + B.length + ' boyandı'), el('span', {}, FIRCA[firca] + ' fırça'));
    R.firca.forEach((b, i) => bas(b, firca === i + 1));
    R.kap.forEach(b => { var v = B[aktif]; bas(b, v && (v.k === b.k || v.i === b.k)); });
    bas(R.iki, iki); R.gor.hidden = !bitti;
  }
  function adi(v) { return !v ? 'henüz boyanmadı' : v.k === 'r' ? 'renksiz' : KISA[v.k] + (v.i ? ' ve ' + KISA[v.i] : '') + `, ${FIRCA[v.f]} fırça`; }
  /* Çizim */
  function en() { return Math.max(280, cizim.clientWidth || 340); }
  function ciz() {
    if (!cizim || !cizim.isConnected) return; var W = en(), dar = W < 560, P = 14, d, d2, ic;
    if (gorunum === 'boya') {
      var Y = dar ? 90 : 134; d = dalga({ p: 'or-a', x: P, w: W - 2 * P, y: Y - 12, h: Y - (dar ? 38 : 50), yon: 1, v: B, H: H });
      cizim.innerHTML = `<svg viewBox="0 0 ${W} ${Y}">${d.svg}<path d="M${P} ${Y - 12}H${W - P}" stroke="#5e543f" stroke-width="1.5"/>` + kayik(d.tepe(tekne + .5), dar ? .8 : 1.1) + '</svg>'; return;
    }
    var h = dar ? 84 : 104, u1 = h + 34, T = 2 * h + 34 + 30 + 10, o = oyku.o[okur], s = (W - 2 * P) / B.length;
    d = dalga({ p: 'or-a', x: P, w: W - 2 * P, y: u1, h: h, yon: 1, v: B, H: H }); d2 = dalga({ p: 'or-b', x: P, w: W - 2 * P, y: u1 + 30, h: h, yon: -1, v: o.v });
    ic = `<rect x="${(P + bak * s).toFixed(1)}" y="4" width="${s.toFixed(1)}" height="${T - 8}" rx="6" fill="#e9d9b2"/>` + d.svg + d2.svg;
    B.forEach((v, i) => { var x = (P + (i + .5) * s).toFixed(1), es = v.k === o.v[i].k; ic += (i === bak ? `<circle cx="${x}" cy="${u1 + 15}" r="13" fill="#2f2a20"/>` : es ? `<circle cx="${x}" cy="${u1 + 15}" r="12" fill="#fbf3e1" stroke="#4a412f" stroke-width="1.6"/>` : '') + `<text x="${x}" y="${u1 + 20}" text-anchor="middle" font-size="14" font-weight="600" fill="` + (i === bak ? '#fbf3e1' : '#4a412f') + `">${i + 1}</text>`; });
    cizim.innerHTML = `<svg viewBox="0 0 ${W} ${T}" role="img" aria-label="Üstte senin dalgan, altta ${o.in} dalgası. Cümleleri aşağıdaki ok düğmeleriyle gezebilirsin.">` + ic + kayik(d.tepe(tekne + .5), dar ? .8 : 1.1) + '</svg>';
  }
  function canlan() {
    if (durKare) durKare(); durKare = null; var h0 = H.slice(), h1 = B.map(oran), t0 = tekne, t1 = gorunum === 'boya' ? aktif : bak;
    if (a.sakin) { H = h1; tekne = t1; ciz(); return; }
    durKare = a.kare(t => { var k = Math.min(1, t / .55), y = 1 - Math.pow(1 - k, 3); H = h0.map((x, i) => x + (h1[i] - x) * y); tekne = t0 + (t1 - t0) * y; ciz(); return k < 1; });
  }
  /* Karşılaştırma */
  function sonuc(yeni) {
    gorunum = 'sonuc'; H = B.map(yeni && !a.sakin ? () => .12 : oran); bak = 0; for (var i = 0; i < B.length; i++) if (B[i].k !== oyku.o[okur].v[i].k) { bak = i; break; } tekne = bak;
    cizim = el('div', { class: 'or-kagit or-cift', onclick: e => { var r = cizim.getBoundingClientRect(), i = Math.floor((e.clientX - r.left - 14) / (r.width - 28) * B.length); git(Math.max(0, Math.min(B.length - 1, i))); } });
    R.okurAd = el('p', { class: 'or-kim' }); R.uyum = el('p', { class: 'or-uyum' }); R.okurlar = oyku.o.map((o, n) => { return dug('', () => { okur = n; sonucTazele(); ciz(); }, o.ad); });
    R.no = el('strong', { class: 'or-no' }); R.cumle = el('blockquote', { class: 'or-alinti' }); R.sen = el('div'); R.o = el('div'); R.soz = el('p', { class: 'or-soz' }); R.neden = el('p');
    var ad = el('input', { type: 'text', class: 'alan', id: 'or-ad', maxlength: '40', autocomplete: 'off', placeholder: 'Örneğin: ' + ({ semsiye: 'Islak Omuzlar', radyo: 'Tozlu Şehir', orman: 'Tıklatılan Kapı' }[oyku.id] || oyku.ornek) }); ad.value = kayit(oyku).ad || '';
    ad.addEventListener('input', () => { kayit(oyku).ad = ad.value; sakla(); });
    var baslik = el('h3', { tabindex: '-1' }, 'İki okur, iki dalga'), silD = dug('dugme sade', () => {
      if (silD.emin) { S.r[oyku.id] = null; ac(oyku); basa(); return; }
      silD.emin = true; silD.textContent = 'Emin misin? Silmek için yeniden bas'; a.sonra(() => { silD.emin = false; silD.textContent = 'Silip yeniden boya'; }, 5000);
    }, 'Silip yeniden boya');
    yer.replaceChildren(kutu('or-sonuc', [baslik, el('p', {}, sekil()),
      kutu('or-okurlar', [el('span', { id: 'or-ok' }, 'Örnek okur:'), el('div', { class: 'or-dilim', role: 'group', 'aria-labelledby': 'or-ok' }, R.okurlar)]),
      el('figure', { class: 'or-fig' }, [el('p', { class: 'or-kim' }, 'Senin dalgan'), cizim, R.okurAd, R.uyum]),
      el('section', { class: 'or-bakis', 'aria-label': 'Cümleye yakından bak' }, [kutu('or-gez', [dug('dugme ikincil', () => git((bak + B.length - 1) % B.length), a.ikon('arrow-left'), { 'aria-label': 'Önceki cümle' }), R.no, dug('dugme ikincil', () => git((bak + 1) % B.length), a.ikon('arrow-right'), { 'aria-label': 'Sonraki cümle' })]),
        el('div', { class: 'or-oku', role: 'status' }, [R.cumle, kutu('or-yan', [R.sen, R.o]), R.soz])]), anahtar(),
      kutu('or-adla', [el('label', { for: 'or-ad' }, 'Dalgana bir ad ver'), ad]),
      kutu('at-dugmeler', [dug('dugme', bitti, [a.ikon('check'), 'Tamamla']), dug('dugme ikincil', indir, [a.ikon('download'), 'Resmi indir']), dug('dugme sade', () => { boya(); bitisSil(); basa(); }, 'Renkleri değiştir'), silD]),
      el('p', { class: 'kucuk soluk' }, 'Örnek okurlar bu etkinlik için yazıldı. Onların rengi cevap anahtarı değil, başka bir okuma.')]));
    a.guvenli(ad); sonucTazele(); if (yeni) { canlan(); baslik.focus({ preventScroll: true }); yer.scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' }); } else ciz();
  }
  function sekil() {
    var r = B.map((v, i) => ({ k: v.k, f: v.f, i: i })).filter(v => v.k !== 'r'); if (!r.length) return 'Hiçbir cümleye renk vermedin. Bu da bir okuma; belki öykü sana uzaktan seslendi.';
    var b = r[0], s = r[r.length - 1], kalin = r.filter(v => v.f === 3);
    return (r.length === 1 ? `Tek bir cümlede renk gördün: ${KISA[b.k]}.` : b.k === s.k ? `Dalgan ${KISA[b.k]} rengiyle açılıyor ve aynı renge dönüyor.` : `Dalgan ${KISA[b.k]} rengiyle açılıyor, ${KISA[s.k]} rengiyle kapanıyor.`) +
      (kalin.length && kalin.length < 5 ? ' Kalın fırçayı ' + kalin.map(v => v.i + 1 + '.').join(', ').replace(/, (\d+\.)$/, ' ve $1') + ' cümlede kullanmışsın.' : '') + ' Aşağıda bir başka okurun dalgası var. Bir cümleye dokun, ikinizi yan yana gör.';
  }
  function anahtar() {
    var ul = el('ul', { class: 'or-anahtar', 'aria-label': 'Renklerin adları' }); KUME.forEach((k, n) => {
      var d = dalga({ p: 'or-k' + n, x: 1, w: 42, y: 25, h: 21, yon: 1, v: [{ k: k, f: 3 }] }), li = el('li'); li.innerHTML = `<svg viewBox="0 0 44 26" aria-hidden="true">${d.svg}</svg>`; li.append(tamAd(k)); ul.append(li);
    }); return ul;
  }
  function cip(v) { return el('span', { class: 'or-cipler' }, [v.k].concat(v.i || []).map(k => el('span', { class: 'etiket', 'data-kume': k === 'r' ? null : k }, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), tamAd(k)])).concat(v.k === 'r' ? [] : el('small', {}, FIRCA[v.f] + ' fırça'))); }
  function git(i) { bak = i; sonucTazele(); canlan(); }
  function sonucTazele() {
    var o = oyku.o[okur], ov = o.v[bak], v = B[bak], ayni = v.k === ov.k && v.k !== 'r', ortak = !ayni && [v.k, v.i].some(k => k && k !== 'r' && (k === ov.k || k === ov.i));
    R.okurAd.textContent = o.in + ' dalgası'; var es = B.map((x, i) => x.k === o.v[i].k ? (i + 1) + '.' : '').filter(Boolean);
    R.uyum.textContent = es.length ? `${o.ad} ile aynı renkte buluştuğunuz cümleler: ${es.join(', ')} (${B.length} cümleden ${es.length}; dalgada numarası halkalı olanlar). Ayrıldığınız cümleler yanlış değil, üzerine en çok konuşulacak yerler.` : `${o.ad} ile hiçbir cümlede aynı renkte buluşmadınız. Öyküyü başka yerlerinden tutmuşsunuz; iki okuma da geçerli.`; R.okurlar.forEach((b, n) => bas(b, n === okur));
    R.no.textContent = (bak + 1) + '. cümle'; R.cumle.textContent = oyku.c[bak];
    R.sen.replaceChildren(el('h4', {}, 'Sen'), cip(v)); R.o.replaceChildren(el('h4', {}, o.ad), cip(ov), el('p', {}, ov.n));
    R.soz.textContent = v.k === 'r' && ov.k === 'r' ? 'İkiniz de bu cümleyi renksiz bırakmışsınız. Her cümle duygu taşımak zorunda değil.' : v.k === 'r' || ov.k === 'r' ? 'Biriniz renk görmüş, biriniz görmemiş. Bir cümle birine sessiz, birine dolu gelebilir.' : ayni ? AYNI[bak % AYNI.length] : ortak ? 'Renklerinizden biri ortak, biri ayrı. Bir cümlede birden çok duygu yan yana durabilir.' : FARK[(bak + okur) % FARK.length];
  }
  function indir() {
    var o = oyku.o[okur], ad = (kayit(oyku).ad || '').trim() || oyku.ad, G = 1200, d = dalga({ p: 'or-p', x: 60, w: 1080, y: 380, h: 190, yon: 1, v: B }), d2 = dalga({ p: 'or-q', x: 60, w: 1080, y: 420, h: 190, yon: -1, v: o.v }), s = 1080 / B.length, k = el('div');
    function yaz(x, y, b, m, ek) { return `<text x="${x}" y="${y}" font-size="${b}" font-family="Literata,Georgia,serif" fill="#2f2a20" ` + (ek || '') + '>' + m.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</text>'; }
    k.innerHTML = `<svg viewBox="0 0 1200 760"><rect width="1200" height="760" fill="#fbf3e1"/><rect x="18" y="18" width="1164" height="724" fill="none" stroke="#cdbd98" stroke-width="2"/><svg x="1060" y="44" width="84" height="82" viewBox="0 0 60 58">${oyku.res}</svg>` + yaz(60, 92, 44, ad, 'font-weight="700"') + yaz(60, 128, 22, 'Öykünün Rengi · ' + oyku.ad) + d.svg + d2.svg +
      B.map((v, i) => yaz((60 + (i + .5) * s).toFixed(1), 407, 20, String(i + 1), 'text-anchor="middle" font-weight="600"')).join('') + kayik(d.tepe(B.length - .5), 1.5) + yaz(60, 178, 22, 'Benim dalgam', 'font-style="italic"') + yaz(60, 642, 22, o.in + ' dalgası (örnek okur)', 'font-style="italic"') +
      KUME.map((q, n) => { var x = 60 + n * 182; return dalga({ p: 'or-r' + n, x: x, w: 52, y: 706, h: 28, yon: 1, v: [{ k: q, f: 3 }] }).svg + yaz(x + 62, 704, 20, KISA[q]); }).join('') + '</svg>';
    a.png(k.firstChild, 'oykunun-rengi-' + oyku.id, G);
  }
  function bitti() {
    var say = {}; B.forEach(v => { [v.k, v.i].forEach(k => { if (k && k !== 'r') say[k] = (say[k] || 0) + v.f; }); }); var cok = Object.keys(say).sort((x, y) => say[y] - say[x]).slice(0, 3), ad = (kayit(oyku).ad || '').trim(), kalan = OYKU.filter(o => !dolu(o));
    S.s = (kalan[0] || OYKU[(OYKU.indexOf(oyku) + 1) % OYKU.length]).id; a.kaydet(S);
    a.bitir({ baslik: ad ? `“${ad}” hazır` : 'Dalgan hazır', metin: 'Aynı öyküyü başka bir gün yeniden boyarsan renkler değişebilir; öykü aynı kalır, okuyan biraz değişir.' + (kalan.length ? ' Boyanmayı bekleyen öykü: ' + kalan.map(o => o.ad).join(', ') + '.' : ''),
      duygular: cok.map(k => oyku.duy[k]), not: oyku.ad + ' öyküsünü boyadım' + (ad ? `, dalgama “${ad}” adını verdim` : '') + '. ' + B.map((v, i) => (i + 1) + ': ' + KISA[v.k] + (v.i ? ' + ' + KISA[v.i] : '')).join(', ') + '.' });
  }
  a.dinle(window, 'resize', ciz);
  ac(OYKU.find(o => o.id === S.s) || OYKU[0]);
  }
});
