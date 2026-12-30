// NASIL KULLANILIR — siteyi ilk kez açanlar için on duraklı gezinti. Çizimdeki ekrana dokunulur, sonra gerçek yerine gidilir.
// Bölüm adları menüden, ada adları DO.adalar'dan, odalar ve etkinlikler DO.atolye'den okunur; liste değişince rehber de değişir.

/* ---------- Çizimler ---------- */
var TURNA = '<path d="M27 29 7 6l28 15z" fill="#fffdf4"/><path d="M27 29 7 6l13 25z" fill="#d9e4e2"/><path d="M25 30 2 35l27 3z" fill="#eef2ec"/><path d="M29 27 49 1l-6 25z" fill="#fffdf4"/><path d="M29 27 49 1 34 21z" fill="#cfdcdb"/><path d="M22 31l21-7-8 15-7-1z" fill="#f3ead2"/><path d="M39 29l19-14-14 17-6 4z" fill="#fffdf4"/><path d="M58 15l6 6-8-2z" fill="#e58a4e"/>';
// Adanın gövdesi ve kümesine göre üstündeki işaret (120x84)
var ADA_ALT = '<path d="M12 50q48-15 96 0-8 12-24 17L66 82q-6 3-10-2L36 66Q18 62 12 50z" fill="#4a4a50"/><path d="M36 66l20 14q2-12-2-20zM84 67q-9-2-14-8l-4 23z" fill="#37383f"/><ellipse cx="60" cy="50" rx="48" ry="10" fill="#76a95c"/><path d="M12 50q0 10 48 10t48-10q-4 7-14 9-8 6-14 2-10 6-20 1-10 5-20-1-8 3-14-3-10-2-14-8z" fill="#5d8f4b"/>';
var ADA = {
  gerilim: '<path d="M44 50 54 22l8 12 6-8 10 24z" fill="#6f7f92"/><path d="M54 22l8 12-3 16H44z" fill="#8a9aac"/><path d="M36 20q0-9 10-8 4-9 14-5 9-4 13 4 10 0 9 8-1 6-9 6H44q-8 0-8-5z" fill="#b9cbdc"/><path d="M46 28l-3 8M58 28l-3 8M70 28l-3 8" stroke="#8fc3f2" stroke-width="2.4" stroke-linecap="round"/>',
  ofke: '<path d="M32 50 50 20h20l18 30z" fill="#7a4a3c"/><path d="M32 50 50 20h8L54 50z" fill="#93594a"/><path d="M50 20h20l-4 7-5-3-4 8-4-7z" fill="#ff9a4a"/><path d="M58 31l4-6 3 20q-3 6-5 0z" fill="#ffb964"/><path d="M56 15q-5-6 1-10M64 15q5-5 0-11" stroke="#cbbfb6" stroke-width="3" fill="none" stroke-linecap="round"/>',
  bag: '<path d="M30 50V32l11-9 11 9v18z" fill="#c98a63"/><path d="M27 33l14-12 14 12z" fill="#7c4634"/><path d="M58 50V28l13-10 13 10v22z" fill="#dfb184"/><path d="M55 29l16-13 16 13z" fill="#8f5340"/><path d="M37 34h8v8h-8zM64 31h6v7h-6zM73 31h6v7h-6zM68 42h7v8h-7z" fill="#ffe08d"/>',
  kesif: '<path d="M52 50l3-32h12l3 32z" fill="#f6eedd"/><path d="M54 28h14l1 7H53zM52.5 42h17l.6 6H52z" fill="#cf5b45"/><path d="M53 18h16v-8H53z" fill="#ffd98f"/><path d="M51 10h20L61 2z" fill="#8a4030"/><path d="M69 10l30-6v18l-30-6z" fill="#ffe7ad" opacity=".55"/><path d="M30 50l7-17 7 17zM80 50l6-14 6 14z" fill="#3f7a55"/>',
  kendilik: '<ellipse cx="60" cy="49" rx="31" ry="6.5" fill="#7cc0d4"/><path d="M40 48h16M62 51h18" stroke="#d7f0f5" stroke-width="2" stroke-linecap="round"/><ellipse cx="60" cy="25" rx="13" ry="18" fill="#c99a4a"/><ellipse cx="60" cy="25" rx="9.5" ry="14.5" fill="#d8eef3"/><path d="M54 30l10-14M58 35l8-11" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M52 42h16l3 5H49z" fill="#a87a36"/>',
  umut: '<path d="M60 50V24" stroke="#4c7f3a" stroke-width="3.6" stroke-linecap="round"/><path d="M60 34q-17 1-19-14 17-1 19 14zM60 27q2-17 20-17 0 17-20 17z" fill="#8fd06b"/><path d="M34 50v-9M86 50v-10" stroke="#4c7f3a" stroke-width="2.6"/><path d="M34 42q-8 0-9-7 8 0 9 7zM34 42q1-7 8-7 0 7-8 7zM86 41q-8 0-9-7 8 0 9 7zM86 41q1-7 9-7-1 7-9 7z" fill="#a9dc84"/>'
};
function adaCiz(k) { return '<svg viewBox="0 0 120 84" aria-hidden="true">' + ADA_ALT + (ADA[k] || '') + '</svg>'; }
var YILDIZ = '<g fill="#fff3d1"><circle cx="60" cy="38" r="1.6"/><circle cx="142" cy="82" r="1.2"/><circle cx="214" cy="26" r="1.3"/><circle cx="330" cy="54" r="1.1"/><circle cx="452" cy="22" r="1.5"/><circle cx="566" cy="66" r="1.4"/><circle cx="640" cy="30" r="1.7"/><circle cx="34" cy="150" r="1.2"/><circle cx="668" cy="132" r="1.2"/></g>';
function fener(x, y, s) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-8-11H8l3 20q-11 5-22 0z" fill="#ffd58a"/><path d="M-8-11H8l-1-3H-7zM-11 9q11 5 22 0l-1 4q-10 4-20 0z" fill="#b57a3c"/></g>'; }
var SAHNE = '<svg class="kr-gok" viewBox="0 0 700 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="kr-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c2935"/><stop offset=".6" stop-color="#2a6270"/><stop offset="1" stop-color="#c08d70"/></linearGradient></defs><rect width="700" height="560" fill="url(#kr-g)"/>' + YILDIZ + fener(54, 236, 1) + fener(652, 196, 1.2) + fener(626, 330, .8) + fener(92, 372, .7) +
  '<path d="M0 470q60-26 120-8t130-6 150 6 140-8 160 10v96H0z" fill="#dcb797" opacity=".45"/><path d="M0 506q80-22 160-4t170-4 180 4 190-6v64H0z" fill="#ecd3b4" opacity=".55"/></svg>';
var KAPAK = '<svg viewBox="0 0 320 180"><defs><linearGradient id="kr-kg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c2935"/><stop offset=".62" stop-color="#2f6a77"/><stop offset="1" stop-color="#cf9a78"/></linearGradient></defs><rect width="320" height="180" fill="url(#kr-kg)"/><g transform="scale(.457)">' + YILDIZ + '</g><path d="M0 158q40-12 84-3t90-3 146 2v26H0z" fill="#ecd3b4" opacity=".6"/>' +
  // rota: yıldızlarla bağlı kesik çizgi
  '<path d="M20 134Q30 92 56 74t42-42q50-26 104 2t88 26" fill="none" stroke="#ffd98f" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/><g fill="#ffd98f"><path d="M20 126l2.5 5.5L28 134l-5.5 2.5L20 142l-2.5-5.5L12 134l5.5-2.5zM56 66l2.5 5.5L64 74l-5.5 2.5L56 82l-2.5-5.5L48 74l5.5-2.5z"/></g>' +
  // bilgisayar
  '<path d="M84 48h152q6 0 6 6v88H78V54q0-6 6-6z" fill="#17211f"/><path d="M66 142h188l8 9q0 4-6 4H64q-6 0-6-4z" fill="#31413f"/><path d="M144 142h32l-3 5h-26z" fill="#17211f"/><path d="M84 54h40v82H84z" fill="#0b2730"/><path d="M124 54h112v82H124z" fill="#3b7683"/><path d="M124 118q30-10 58-2t54-3v23H124z" fill="#dcb797"/><g fill="#5f8a92"><path d="M94 74h22v3H94zM94 84h16v3H94zM94 104h20v3H94z"/></g><rect x="87" y="91" width="34" height="9" rx="3" fill="#1c4a56"/><path d="M94 94h20v3H94z" fill="#ffe0a6"/><g fill="#ffd98f"><circle cx="89.5" cy="75.5" r="1.4"/><circle cx="89.5" cy="85.5" r="1.4"/><circle cx="90.5" cy="95.5" r="1.8"/><circle cx="89.5" cy="105.5" r="1.4"/></g><path d="M89 64h24v3H89z" fill="#f5ecd9"/><rect x="88" y="118" width="32" height="11" rx="3" fill="none" stroke="#5f8a92"/><path d="M96 122.5h16v2.5H96z" fill="#ffe0a6"/>' +
  '<g transform="translate(140 62) scale(.68)">' + ADA_ALT + ADA.kesif + '</g><g transform="translate(200 58) scale(.28)">' + ADA_ALT + ADA.umut + '</g><g transform="translate(128 60) scale(.24)">' + ADA_ALT + ADA.gerilim + '</g>' +
  // telefon
  '<g transform="rotate(7 270 118)"><rect x="248" y="76" width="46" height="84" rx="8" fill="#17211f"/><rect x="252" y="81" width="38" height="74" rx="4" fill="#fbf6e9"/><path d="M252 85q0-4 4-4h30q4 0 4 4v9h-38z" fill="#0b2730"/><path d="M279 85.5h7M279 88h7M279 90.5h7" stroke="#ffe0a6" stroke-width="1.3"/><path d="M257 101h20v3.5h-20z" fill="#1c2b26"/><path d="M257 110h28v2h-28zM257 116h24v2h-24zM257 128h28v2h-28zM257 134h18v2h-18z" fill="#b9b49f"/><path d="M257 122h13v2h-13z" fill="#ee7fac"/><rect x="257" y="142" width="28" height="8" rx="2.5" fill="#1f6b52"/></g>' +
  '<g transform="translate(212 10) scale(.95)">' + TURNA + '</g>' + '<g transform="translate(38 108) scale(.8)"><path d="M-8-11H8l3 20q-11 5-22 0z" fill="#ffd58a"/><path d="M-8-11H8l-1-3H-7zM-11 9q11 5 22 0l-1 4q-10 4-20 0z" fill="#b57a3c"/></g></svg>';

/* ---------- Menüdeki bölümlerin tek cümlelik açıklaması (ad menüden gelir) ---------- */
var BOLUM = {
  'ozet-analiz': 'Projenin kısa özeti ve genel değerlendirmesi.', 'uygulamali-prototip': 'Duygu seçip öykü okuduğun altı adımlı oturum.', 'sinif-panosu': 'Panoya eklenenlerin seçtiği duygular, okuduğu öyküler ve sözcükler.',
  'kuramsal-tutarlilik': 'Projenin dayandığı düşünceler ve kavramlar.', 'metin-havuzu': 'Duygu haritası, duygu sözlüğü ve öykü kataloğu.',
  'arayuz-gunluk': 'Ekranların ve günlüğün nasıl tasarlandığı.', 'oyunla-ogrenme': 'Duygu Dedektifi ve Kelime Avı burada.',
  'duygu-atolyesi': 'Kısa etkinliklerin odaları.', 'etik': 'İzinler, öğrencinin hakları ve verilerin korunması.',
  'arastirma-deseni': 'Araştırmanın nasıl yapılacağı ve neyin ölçüleceği.', 'takvim': 'Haftalara göre örnek uygulama planı.',
  'riskler': 'Olası sorunlar ve çalışmanın sınırları.', 'eylem': 'Yapılacakların öncelik sırası.', 'kaynakca': 'Yararlanılan kaynakların listesi.'
};
var ADIM_SOZ = [
  'Şu an sana yakın gelen duyguyu ve ne kadar güçlü olduğunu seçersin.', 'Önerilen öykülerden birini seçersin.',
  'Öyküyü okur, altı çizili duygu sözcüklerine dokunursun.', 'Kendini karakterin yerine koyup birkaç soruyu düşünürsün.',
  'İstersen, okuduklarının sende ne uyandırdığını yazarsın.', 'İçindeki his şimdi ne kadar güçlü, ona bir daha bakarsın.'
];
var ADIM_CIZ = [
  '<g fill="none" stroke-width="2.5"><rect x="14" y="20" width="84" height="30" rx="15" stroke="#8a9c94"/><rect x="108" y="20" width="78" height="30" rx="15" stroke="#1f6b52" fill="#dfeee6"/><rect x="14" y="60" width="70" height="30" rx="15" stroke="#8a9c94"/><rect x="94" y="60" width="92" height="30" rx="15" stroke="#8a9c94"/></g><g><circle cx="30" cy="35" r="6" fill="#257de0"/><circle cx="124" cy="35" r="6" fill="#f2a600"/><circle cx="30" cy="75" r="6" fill="#00b894"/><circle cx="110" cy="75" r="6" fill="#ee7fac"/></g><path d="M42 35h42M136 35h34M42 75h28M122 75h48" stroke="#7d8a83" stroke-width="4" stroke-linecap="round"/>',
  '<path d="M20 16h42q4 0 4 4v72H24q-4 0-4-4z" fill="#3c6c93"/><path d="M79 10h42q4 0 4 4v82H83q-4 0-4-4z" fill="#c25f86"/><path d="M138 16h42q4 0 4 4v72h-42q-4 0-4-4z" fill="#4b8f3f"/><path d="M30 34h26M30 42h18M89 30h26M89 38h16M148 34h26M148 42h18" stroke="#fdf6e2" stroke-width="4" stroke-linecap="round"/><path d="M43 60l5 10-5 10-5-10zM102 56l6 12-6 12-6-12zM161 60l5 10-5 10-5-10z" fill="#ffd98f"/>',
  '<path d="M18 22h164M18 40h60M132 40h44M18 58h150M18 76h36M104 76h70M18 94h100" stroke="#b6b8a8" stroke-width="5" stroke-linecap="round"/><path d="M88 40h34M64 76h30" stroke="#1c2b26" stroke-width="6" stroke-linecap="round"/><path d="M86 48h38M62 84h34" stroke="#c25f86" stroke-width="3"/>',
  '<path d="M20 14h104q8 0 8 8v34q0 8-8 8H56L40 78V64H20q-8 0-8-8V22q0-8 8-8z" fill="#dfeee6" stroke="#1f6b52" stroke-width="2.5"/><path d="M28 32h82M28 46h54" stroke="#4d7565" stroke-width="5" stroke-linecap="round"/><path d="M112 72h62q8 0 8 8v14q0 8-8 8h-62q-8 0-8-8V80q0-8 8-8z" fill="#fffdf7" stroke="#8a9c94" stroke-width="2.5"/><path d="M118 87h38" stroke="#b6b8a8" stroke-width="5" stroke-linecap="round"/>',
  '<rect x="28" y="8" width="132" height="94" rx="6" fill="#fffdf7" stroke="#8f917f" stroke-width="2.5"/><path d="M46 8v94" stroke="#e2a3a0" stroke-width="2"/><path d="M56 28h88M56 44h70M56 60h82M56 76h30" stroke="#8aa39a" stroke-width="4" stroke-linecap="round"/><g fill="#53605a"><circle cx="37" cy="26" r="3"/><circle cx="37" cy="55" r="3"/><circle cx="37" cy="84" r="3"/></g><path d="M94 80l44-34 9 11-44 34-13 2z" fill="#f2a600"/><path d="M94 80l9 11-13 2z" fill="#4a3a20"/>',
  '<path d="M24 34h152M24 82h152" stroke="#c9cbb9" stroke-width="8" stroke-linecap="round"/><path d="M24 34h112M24 82h62" stroke="#1f6b52" stroke-width="8" stroke-linecap="round"/><circle cx="136" cy="34" r="12" fill="#fffdf7" stroke="#1f6b52" stroke-width="4"/><circle cx="86" cy="82" r="12" fill="#fffdf7" stroke="#1f6b52" stroke-width="4"/><path d="M136 50q-6 14-34 18" fill="none" stroke="#c98a1c" stroke-width="3" stroke-dasharray="5 5"/>'
];

DO.atolye.ekle({
  id: 'kucuk-rehber', ad: 'Nasıl Kullanılır', oda: 'sinif', ikon: 'compass', sure: '3 dk', sira: 7, kapak: KAPAK,
  ozet: 'Çizilmiş ekranlara dokunarak sitede neyin nerede olduğunu öğren.',
  kur: function (kok, a) {
    var el = a.el, SEKMEN = '(min-width:1100px)', bolumler = DO.$$('#gz-liste a').map(function (b) {
      var no = DO.$('.gz-no', b), n = no ? no.textContent.trim() : '', m = b.textContent.trim().replace(/\s+/g, ' ');
      return { id: b.hash.slice(1), no: n, ad: n ? m.slice(n.length).trim() : m };
    });
    var odalar = DO.atolye.odalar.filter(function (o) { return DO.atolye.liste.some(function (e) { return e.oda === o.id; }); });
    var kayit = a.yukle({}) || {}, yer = 0, sayac = el('p', { class: 'kr-sayac' }), sinavda = false, puan = null, kim = kayit.kim === 'ogretmen' ? 'ogretmen' : 'ogrenci', genis = matchMedia(SEKMEN).matches, bakildi = {}, yol = null, E = null;
    function sakla() { a.kaydet({ kim: kim, yer: yer, bak: Object.keys(bakildi).map(Number) }); }
    var cercevede = document.documentElement.classList.contains('cercevede');

    /* ----- Gerçek yerlere gidiş: önce atölye kapanır, geçmiş yerine oturunca iş yapılır ----- */
    function ayril(is) {
      var oldu = false;
      function son() { if (oldu) return; oldu = true; removeEventListener('popstate', son); setTimeout(is, 60); }
      addEventListener('popstate', son); DO.atolye.kapat();
      if (!/^#atolye\//.test(location.hash)) son(); else setTimeout(son, 700);
    }
    // Adresi değiştirir, bölümü hemen gösterir, odağı taşır (tarayıcının kendi atlaması odağı sıfırladığı için az sonra)
    function goster(id, odak, is) {
      if (location.hash !== '#' + id) location.hash = '#' + id;
      setTimeout(function () {
        var b = document.getElementById(id); if (!b) return; b.scrollIntoView({ block: 'start', behavior: 'instant' });
        if (odak) { var h = /^H\d$/.test(b.tagName) ? b : DO.$('h1,h2', b) || b; if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
        setTimeout(function () { b.scrollIntoView({ block: 'start', behavior: 'instant' }); if (is) is(); }, 300); // görünen parçalar yerleşince bir kez daha
      }, 140);
    }
    function bolumeGit(id) { ayril(function () { goster(id, true); }); }
    function parlat(d) {
      if (!d) return; var o = d.matches('button,a') ? d : DO.$('button,a,input', d); if (o) o.focus({ preventScroll: true });
      if (d.animate) d.animate(a.sakin ? [{ outline: '4px solid #ffd98f', outlineOffset: '3px' }, { outline: '4px solid #ffd98f', outlineOffset: '3px' }]
        : [{ outline: '4px solid #ffd98f', outlineOffset: '12px' }, { outline: '4px solid #ffd98f', outlineOffset: '3px' }], { duration: a.sakin ? 3600 : 900, iterations: a.sakin ? 1 : 4, easing: 'ease-out' });
    }
    function menudeParlat(sec) {
      var dar = !matchMedia(SEKMEN).matches; var mac = DO.$('#gz-ac'); if (dar && mac) mac.click();
      setTimeout(function () { var d = DO.$(sec); if (!d || !d.offsetParent) d = DO.$('.gz-alt'); parlat(d); }, dar ? 320 : 80);
    }
    function menudeGoster(sec) { ayril(function () { menudeParlat(sec); }); }
    function odayaGit(id) { ayril(function () { goster('duygu-atolyesi', false, function () { DO.atolye.odaSec(id, true); DO.$('#at-odalar').scrollIntoView({ block: 'center', behavior: 'instant' }); }); }); }
    function odaAd(id) { var o = odalar.find(function (x) { return x.id === id; }); return o ? o.ad : 'Duygu Atölyesi'; }

    /* ----- Küçük ekran: geniş (menü solda) ya da telefon (menü düğmeyle açılır) ----- */
    function cizgiler(w) { return el('div', { class: 'kr-cz', 'aria-hidden': 'true' }, w.map(function (x) { return el('i', { style: 'width:' + x + '%' }); })); }
    function dg(sinif, ic, is, ek) { return el('button', Object.assign({ type: 'button', class: sinif, onclick: is }, ek || {}), ic); }
    function isaretle(d) { DO.$$('.kr-isaret', kok).forEach(function (x) { x.classList.remove('kr-isaret'); }); if (d) d.classList.add('kr-isaret'); }
    // Menü çizimi. o.hedef: defter | ses | tema | yazdir | liste → yalnızca o öğe dokunulur, kalanı resimdir
    function menuCiz(o) {
      function satir(ad, ic) { return o.hedef === ad ? dg('kr-md', ic, function () { o.is(); }, { 'data-h': ad }) : el('span', { class: 'kr-md', 'aria-hidden': 'true' }, ic); }
      var liste = el('div', { class: 'kr-ml' + (o.hedef === 'liste' ? ' acik' : '') }, bolumler.map(function (b, i) {
        var ic = [el('i', { class: 'kr-yz', 'aria-hidden': 'true' }), el('span', {}, (b.no ? b.no + ' ' : '') + b.ad)];
        return o.hedef === 'liste' ? dg('kr-mb', ic, function (e) { DO.$$('.kr-mb', liste).forEach(function (x) { x.setAttribute('aria-pressed', String(x === e.currentTarget)); }); o.is(b); }, { 'aria-pressed': 'false' })
          : i < 5 ? el('span', { class: 'kr-mb', 'aria-hidden': 'true' }, [ic[0], el('i', { class: 'kr-bos', style: 'width:' + [58, 72, 64, 80, 60][i] + '%' })]) : null;
      }));
      var tema = el('div', { class: 'kr-tema', role: o.hedef === 'tema' ? 'group' : null, 'aria-label': o.hedef === 'tema' ? 'Tema' : null, 'aria-hidden': o.hedef === 'tema' ? null : 'true' }, ['Açık', 'Koyu', 'Sistem'].map(function (t) {
        return o.hedef === 'tema' ? dg('', t, function () { o.is(t); }, { 'aria-pressed': String(t === o.secili) }) : el('span', { class: t === 'Sistem' ? 'secili' : '' }, t);
      }));
      return el('div', { class: 'kr-menu' }, [el('p', { class: 'kr-marka', 'aria-hidden': 'true' }, 'DUYGU-OKU'), liste,
        el('div', { class: 'kr-ma' }, [satir('defter', [a.ikon('notebook-pen'), 'Duygu defterim']), satir('ses', [a.ikon('volume-x'), 'Sesi aç']), tema, satir('yazdir', [a.ikon('printer'), 'Yazdır / PDF'])])]);
    }
    // o: {menu:{...}} → telefonda önce “Menü” düğmesine dokunulur
    function ekran(o) {
      var s = el('div', { class: 'kr-sayfa' }), m = o.menu || o.bosMenu || genis ? menuCiz(o.menu || {}) : null, c;
      E = { sayfa: s, menu: m, hedef: o.menu && o.menu.hedef, cekmece: function () {} };
      if (genis) c = [m, s];
      else {
        var mb = o.menu ? dg('kr-mac', [a.ikon('menu'), 'Menü'], function () { E.cekmece(m.hidden); }, { 'aria-expanded': 'false' }) : el('span', { class: 'kr-mac', 'aria-hidden': 'true' }, [a.ikon('menu'), 'Menü']);
        if (m) m.hidden = true;
        E.cekmece = function (ac) { if (!m) return; m.hidden = !ac; cihaz.classList.toggle('kr-ortulu', ac); if (o.menu) mb.setAttribute('aria-expanded', String(ac)); if (ac) { isaretle(o.menu.hedef === 'liste' ? null : halkaYeri()); soyle(o.menu.acilinca); } };
        E.mb = mb; c = [el('div', { class: 'kr-cubuk' }, [el('span', { 'aria-hidden': 'true' }, 'DUYGU-OKU'), mb]), s, m];
      }
      var cihaz = el('div', { class: 'kr-cihaz ' + (genis ? 'genis' : 'tel') }, el('div', { class: 'kr-cam' }, c));
      E.cihaz = cihaz; return cihaz;
    }
    // Menüde işi olan duraklarda ilk halka: telefonda “Menü”, bilgisayarda öğenin kendisi
    function halkaYeri() { return E.menu.querySelector(E.hedef === 'tema' ? '.kr-tema' : E.hedef === 'liste' ? '.kr-ml' : '[data-h]'); }
    function ilkHalka() { isaretle(genis ? halkaYeri() : E.mb); }
    function soyle(m) { if (m) soz.textContent = m; }
    function sayfaBasi(ad) { return el('div', { class: 'kr-manzara' }, el('strong', {}, ad)); }

    /* ----- Duraklar ----- */
    var DURAK = [
      { ad: 'Gökteki adalar', kisa: 'Adalar', ik: a.ikon('compass'),
        metin: 'Site bir gökyüzüyle açılır. Altı adanın her biri birbirine yakın duyguların yeridir. Bir adaya dokununca o duygular ve öyküleri yaklaşır.',
        ogrenci: 'İlk gelişinde tek bir ada yeter. İçinden geçene en yakın olanı seç; tam uymasa da olur.',
        ogretmen: 'Tahtada açıldığında sınıfa “Bugün hangi adaya uğrayalım?” diye sorulabilir. Kimse seçiminin nedenini söylemek zorunda değildir.',
        ipucu: 'Çizimdeki adalardan birine dokun.', hedef: { ad: 'Adaları gerçekten gör', is: function () { bolumeGit('evren'); } },
        ciz: function () {
          var c = ekran({ bosMenu: genis }), izgara, kart = el('div', { class: 'kr-kart', hidden: true });
          izgara = el('div', { class: 'kr-adalar' }, DO.adalar.map(function (A) {
            var b = dg('kr-ada', [], function () {
              DO.$$('.kr-ada', izgara).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); isaretle(null);
              kart.hidden = false; kart.dataset.kume = A.kume; kart.replaceChildren(el('strong', {}, A.ad), el('p', {}, DO.duygular.filter(function (d) { return d.kume === A.kume; }).map(function (d) { return d.ad; }).join(', ')));
              if (kart.scrollIntoView) E.sayfa.scrollTop = E.sayfa.scrollHeight; soyle(A.ad + ' yaklaştı. Gerçek sayfada buradan bir duygu seçip öyküsüne geçersin.');
            }, { 'aria-pressed': 'false' }); b.innerHTML = adaCiz(A.kume); b.append(el('span', {}, A.ad)); return b;
          })); E.sayfa.classList.add('gece'); E.sayfa.append(izgara, kart); isaretle(izgara.children[3]); return c;
        } },
      { ad: 'Menü, yani harita', kisa: 'Menü', ik: a.ikon('map'),
        metin: 'Bilgisayarda menü solda hep açık durur, telefonda sağ üstteki “Menü” düğmesiyle açılır. Bölümlerin hepsi tek listededir.',
        ogrenci: 'Öykü okumak için “Uygulamalı prototip”, kısa etkinlikler için “Duygu atölyesi” satırına git. Numaralı bölümler daha çok yetişkinler için yazıldı.',
        ogretmen: 'Önce “Genel analiz”, ardından “Etik ve veri” bölümü iyi bir başlangıçtır. Örnek onam metinleri de oradadır.',
        ipucu: genisle('Menüden bir bölüm seç. Liste aşağı doğru kayar.', 'Sağ üstteki “Menü” düğmesine dokun.'), hedef: { ad: 'Gerçek menüyü göster', is: function () { menudeGoster('#gz-liste'); } },
        ciz: function () {
          var c = ekran({ menu: { hedef: 'liste', acilinca: 'Menü açıldı. Şimdi bir bölüm seç; liste aşağı doğru kayar.', is: function (b) {
            E.cekmece(false); isaretle(null); E.sayfa.replaceChildren(sayfaBasi(b.ad), el('p', { class: 'kr-yazi' }, BOLUM[b.id] || 'Bu bölüm menüye sonradan eklendi.'), cizgiler([96, 88, 92, 60]));
            soyle('“' + b.ad + '” açıldı. Menüde hangi satır parlıyorsa oradasındır.'); hedefKoy({ ad: '“' + b.ad + '” bölümüne git', is: function () { bolumeGit(b.id); } });
          } } });
          E.sayfa.append(sayfaBasi('Neredeyim?'), cizgiler([94, 86, 90, 52]), cizgiler([90, 96, 70])); ilkHalka(); return c;
        } },
      { ad: 'Altı adımda bir öykü', kisa: 'Oturum', ik: a.ikon('book-open'),
        metin: 'Sitenin kalbi bu ekrandır. Bir duygu seçer, kısa bir öykü okur, sonra üstüne biraz düşünürsün. “Devam et” seni sıradaki adıma götürür.',
        ogrenci: 'Acele yok. Öykü sana göre değilse “Geri” ile dönüp başkasını seçebilirsin.',
        ogretmen: 'Önerilen oturum süresi 15-25 dakikadır. Oturumda yazılanlar sayfa yenilenince silinir; paylaşmak öğrencinin kendi kararıdır.',
        ipucu: 'Çizimde “Devam et” düğmesine dokunarak adımları gez.', hedef: { ad: 'Oturumu aç', is: function () { bolumeGit('uygulamali-prototip'); } },
        ciz: function () {
          var c = ekran({}), adlar = DO.$$('#oturum-uygulama [data-git]').map(function (b) { var k = b.cloneNode(true); DO.$$('span', k).forEach(function (x) { x.remove(); }); return k.textContent.trim(); }), n = 0, resim = el('div', { class: 'kr-adim-resim', 'aria-hidden': 'true' }), ad = el('strong', { class: 'kr-adim-ad' });
          if (adlar.length !== 6) adlar = ['Duygu', 'Metin', 'Keşfet', 'Özdeşim', 'Günlük', 'Sonrası'];
          var sira = el('div', { class: 'kr-adimlar', role: 'group', 'aria-label': 'Oturum adımları' }, adlar.map(function (x, i) { return dg('', String(i + 1), function () { git(i, true); }, { 'aria-label': (i + 1) + '. adım: ' + x }); }));
          var ileri = dg('kr-yesil', ['Devam et', a.ikon('arrow-right')], function () { git((n + 1) % 6, true); });
          function git(i, konus) { n = i; Array.from(sira.children).forEach(function (b, j) { if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('gecti', j < i); }); resim.innerHTML = '<svg viewBox="0 0 200 110">' + ADIM_CIZ[i] + '</svg>'; ad.textContent = adlar[i]; if (konus) soyle((i + 1) + '. adım, ' + adlar[i] + ': ' + ADIM_SOZ[i]); ileri.firstChild.textContent = i === 5 ? 'Başa dön' : 'Devam et'; }
          E.sayfa.append(sira, ad, resim, ileri); git(0); isaretle(ileri); return c;
        } },
      { ad: 'Altı çizili sözcükler', kisa: 'Sözcükler', ik: a.ikon('search'),
        metin: 'Öykülerde bazı duygu sözcüklerinin altı çizilidir. Dokununca anlamı açılır. Beğendiğin sözcüğü tek dokunuşla defterine alabilirsin.',
        ogrenci: 'Bir sözcüğü tam bilmiyorsan geçip gitme. Dokun, oku, öyküye kaldığın yerden dön.',
        ogretmen: 'Duygu sözlüğünde ' + DO.duygular.length + ' sözcük var. Her birinin tanımı, örneği, benzeri ve karşıtı bulunduğu için sözcük çalışmasına hazır bir listedir.',
        ipucu: 'Altı çizili sözcüklerden birine dokun.', hedef: { ad: 'Duygu sözlüğüne git', is: function () { bolumeGit('b2b-baslik'); } },
        ciz: function () {
          var c = ekran({}), kart = el('div', { class: 'kr-kart', hidden: true });
          function s(yazi, ad) { var d = DO.duygu(ad); return dg('kr-kel', yazi, function (e) { DO.$$('.kr-kel', c).forEach(function (x) { x.setAttribute('aria-pressed', String(x === e.currentTarget)); }); isaretle(null); kart.hidden = false; kart.dataset.kume = d.kume; kart.replaceChildren(el('strong', {}, d.ad), el('p', {}, d.tanim), a.ekleDugmesi(d.ad)); soyle('Anlam kartı açıldı. Buradaki düğme gerçekten çalışır: ' + d.ad + ' sözcüğünü defterine ekleyebilirsin.'); }, { 'data-kume': d.kume, 'aria-pressed': 'false' }); }
          var ilk = s('kaygı', 'Kaygı');
          E.sayfa.append(el('p', { class: 'kr-oyku' }, ['Deniz yeni okulunun kapısında durdu. İçinde biraz ', ilk, ' vardı, biraz da ', s('merak', 'Merak'), '.']), kart, cizgiler([96, 88, 64])); isaretle(ilk); return c;
        } },
      { ad: 'Duygu defterim', kisa: 'Defter', ik: a.ikon('notebook-pen'),
        metin: 'Topladığın sözcükler ve yazdığın notlar defterde durur. Yazdıkların yalnızca bu cihazda, bu tarayıcıda saklanır; hiçbir yere gönderilmez.',
        ogrenci: 'Ortak bir bilgisayardaysan işin bitince sözcüklerini ve notlarını silebilirsin. Silme düğmeleri defterin içindedir.',
        ogretmen: 'Defter öğrenciye özeldir. Bir yetişkin okumak isterse önce izin istemesi beklenir.',
        ipucu: genisle('Soldaki “Duygu defterim” düğmesine dokun.', 'Önce “Menü” düğmesine, sonra “Duygu defterim” düğmesine dokun.'), hedef: { ad: 'Defterimi aç', is: function () { ayril(function () { DO.defter.ac(); }); } },
        ciz: function () {
          var c = ekran({ menu: { hedef: 'defter', acilinca: '“Duygu defterim” menünün alt kısmında. Ona dokun.', is: ac } }), SEK = [
            ['Sözcüklerim', 'Topladığın duygu sözcükleri burada. Listeden kendin de ekleyebilirsin.', function () { return el('div', { class: 'kr-cipler' }, ['Merak', 'Rahatlama', 'Özlem', 'Umut'].map(function (x) { return el('span', { 'data-kume': DO.duygu(x).kume }, [el('i', { 'aria-hidden': 'true' }), x]); })); }],
            ['Notlarım', 'Kısa bir not yazar, istersen yanına bir duygu etiketi koyarsın.', function () { return el('div', { class: 'kr-not' }, [el('p', {}, 'Bugün teneffüste…'), cizgiler([92, 80, 46])]); }],
            ['Özet', 'Son yedi günde eklediklerin görünür. Defterini buradan yazdırabilirsin.', function () { return el('div', { class: 'kr-hafta', 'aria-hidden': 'true' }, ['P', 'S', 'Ç', 'P', 'C', 'C', 'P'].map(function (g, i) { return el('span', {}, [el('i', { class: [1, 3, 6].indexOf(i) < 0 ? '' : 'dolu' }), g]); })); }]];
          function ac() {
            E.cekmece(false); isaretle(null); var ic = el('div', { class: 'kr-df-ic' }), sek = el('div', { class: 'kr-sek', role: 'group', 'aria-label': 'Defter bölümleri' }, SEK.map(function (x, i) { return dg('', x[0], function () { sec(i); }); }));
            function sec(i) { Array.from(sek.children).forEach(function (b, j) { b.setAttribute('aria-pressed', String(i === j)); }); ic.replaceChildren(SEK[i][2]()); soyle(SEK[i][0] + ': ' + SEK[i][1]); }
            E.sayfa.replaceChildren(el('div', { class: 'kr-df' }, [el('strong', {}, 'Duygu defterim'), sek, ic, el('p', { class: 'kr-kilit' }, [a.ikon('lock'), 'Yalnızca bu cihazda'])])); sec(0); if (!genis) sek.firstChild.focus({ preventScroll: true });
          }
          E.sayfa.append(sayfaBasi('Bir öykü sayfası'), cizgiler([94, 88, 92, 60]), cizgiler([90, 72])); ilkHalka(); return c;
        } },
      { ad: 'Sesi açmak', kisa: 'Ses', ik: a.ikon('volume-2'),
        metin: 'Site sessiz açılır. “Sesi aç” dediğinde hafif bir müzik, adaların kendi sesleri ve kısa bir anlatıcı duyulur. Aynı düğme sesi kapatır.',
        ogrenci: 'Kütüphanede ya da sınıftaysan kulaklık takabilirsin. Sessizde de hiçbir şey eksik kalmaz.',
        ogretmen: 'Öyküyü sesli okuyan düğme ayrıdır ve öykü ekranında durur. O ses tarayıcıdan geldiği için cihaza göre değişebilir.',
        ipucu: genisle('Sağ üstteki “Sesi aç” düğmesine dokun.', 'Sağ üstteki ses düğmesine dokun. Gerçek telefonda üstünde yalnızca hoparlör işareti görünür.'), hedef: { ad: 'Ses düğmesini göster', is: function () { ayril(function () { goster('evren', false, function () { var d = DO.$('.ev-arac [data-ses]'); if (d && d.offsetParent) parlat(d); else menudeParlat('.gz-ses'); }); }); } },
        ciz: function () {
          var c = ekran({ bosMenu: genis }), acik = false, res = el('div', { class: 'kr-ses-resim', 'aria-hidden': 'true' }), b = dg('kr-ses', [], function () { acik = !acik; isaretle(null); ciz(); if (acik) [392, 494, 587].forEach(function (h, i) { a.nota(h, 1.4, { guc: .07, gecik: i * .22 }); }); soyle(acik ? 'Ses açık. Düğmenin adı “Sesi kapat” oldu.' : 'Ses kapandı. Site yine sessiz.'); });
          function ciz() { b.replaceChildren(acik ? a.ikon('volume-2') : a.ikon('volume-x'), acik ? 'Sesi kapat' : 'Sesi aç'); b.classList.toggle('acik', acik); res.classList.toggle('caliyor', acik); }
          res.innerHTML = '<svg viewBox="0 0 240 170"><g class="rh-dalga" fill="none" stroke="#ffd98f" stroke-width="3" stroke-linecap="round"><path d="M70 62q-14 26 0 52M52 50q-24 38 0 76M170 62q14 26 0 52M188 50q24 38 0 76"/></g><g transform="translate(48 44) scale(1.2)">' + ADA_ALT + ADA.kesif + '</g><g class="kr-notalar" fill="#ffe7ad"><path d="M36 38q0-5 6-5V14l14-4v5l-10 3v18q0 6-6 6-4 0-4-4zM196 30q0-5 6-5V8h4v18q0 7-6 7-4 0-4-3z"/></g></svg>';
          ciz(); E.sayfa.classList.add('gece'); E.sayfa.append(el('div', { class: 'kr-sag' }, b), res); isaretle(b); return c;
        } },
      { ad: 'Açık, koyu, sistem', kisa: 'Tema', ik: a.ikon('moon'),
        metin: 'Menünün altında üç seçenek var. Açık ve Koyu sayfanın rengini değiştirir. Sistem’i seçersen site, cihazının ayarına uyar.',
        ogrenci: 'Bir kez seçmen yeter; aynı tarayıcıda yeniden geldiğinde seçimin hatırlanır.',
        ogretmen: 'Projeksiyonda açık tema çoğu sınıfta daha kolay seçilir. Perde kapalıysa koyu tema da denenebilir.',
        ipucu: genisle('Sol altta “Koyu” yazan yere dokun, sayfaya bak.', 'Önce “Menü” düğmesine, sonra “Koyu” seçeneğine dokun.'), hedef: { ad: 'Gerçek tema düğmelerini göster', is: function () { menudeGoster('.gz-tema'); } },
        ciz: function () {
          var c = ekran({ menu: { hedef: 'tema', secili: 'Sistem', acilinca: 'Üç seçenek menünün altında yan yana. Birini dene.', is: function (t) {
            var koyu = t === 'Koyu' || t === 'Sistem' && matchMedia('(prefers-color-scheme: dark)').matches;
            E.cihaz.classList.toggle('kr-koyu', koyu); DO.$$('.kr-tema button', c).forEach(function (b) { b.setAttribute('aria-pressed', String(b.textContent === t)); });
            var tel = !genis; E.cekmece(false); isaretle(null); if (tel) E.mb.focus({ preventScroll: true });
            soyle((t === 'Sistem' ? 'Sistem seçildi. Cihazın şu an ' + (koyu ? 'koyu' : 'açık') + ' ayarda.' : t + ' tema seçildi.') + (tel ? ' Menü kapanınca sayfa böyle görünür.' : ' Sayfanın rengine bak.'));
          } } });
          E.sayfa.append(el('div', { class: 'kr-kitap' }, [el('strong', {}, 'Bir öykü sayfası'), cizgiler([96, 90, 94, 58]), cizgiler([92, 86, 70]), el('span', { class: 'kr-yesil', 'aria-hidden': 'true' }, 'Devam et')])); if (matchMedia('(prefers-color-scheme: dark)').matches) E.cihaz.classList.add('kr-koyu'); ilkHalka(); return c;
        } },
      { ad: 'Yazdırmak', kisa: 'Yazdır', ik: a.ikon('printer'),
        metin: 'Menüdeki “Yazdır / PDF” bütün analizi kâğıda hazırlar. Defterinin çıktısı ayrıdır; onu defterdeki Özet sekmesinden alırsın.' + (cercevede ? ' Site şu an başka bir sayfanın içinde açık olduğu için bu düğmeler görünmez.' : ''),
        ogrenci: 'Defterini yazdırırsan notların da kâğıtta görünür. Kâğıdı kime göstereceğine sen karar verirsin.',
        ogretmen: 'Sınıfta dağıtılacak kâğıtlar ' + odaAd('sinif') + ' bölümündedir. Koyu temada çalışılsa bile kâğıda açık tema basılır.',
        ipucu: genisle('Sol alttaki “Yazdır / PDF” düğmesine dokun.', 'Önce “Menü” düğmesine, sonra “Yazdır / PDF” düğmesine dokun.'), hedef: { ad: 'Yazdırma düğmesini göster', is: function () { menudeGoster('#gz-yazdir'); } },
        ciz: function () {
          var res = el('div', { class: 'kr-yazici', 'aria-hidden': 'true' }), c = ekran({ menu: { hedef: 'yazdir', acilinca: '“Yazdır / PDF” menünün en altında. Ona dokun.', is: function () { E.cekmece(false); isaretle(null); res.classList.remove('bas'); void res.offsetWidth; res.classList.add('bas'); soyle('Tarayıcının yazdırma penceresi açılır. Orada “PDF olarak kaydet” seçilirse kâğıt yerine dosya olur.'); } } });
          res.innerHTML = '<svg viewBox="0 0 240 230"><path d="M70 40h100v46H70z" fill="#fffdf7" stroke="#b8a77c" stroke-width="2.5"/><path d="M40 78h160q12 0 12 12v44q0 10-10 10H38q-10 0-10-10V90q0-12 12-12z" fill="#3b5a60"/><path d="M28 110h184v24q0 10-10 10H38q-10 0-10-10z" fill="#2b454b"/><circle cx="190" cy="95" r="5" fill="#8fd06b"/><path d="M56 118h128v10H56z" fill="#14262b"/><clipPath id="kr-kk"><path d="M50 124h140v106H50z"/></clipPath><g clip-path="url(#kr-kk)"><g class="kr-kagit"><path d="M66 124h108v94H66z" fill="#fffdf7" stroke="#b8a77c" stroke-width="2.5"/><path d="M80 142h52" stroke="#1c2b26" stroke-width="6" stroke-linecap="round"/><path d="M80 160h80M80 173h72M80 186h80M80 199h44" stroke="#b6b8a8" stroke-width="4" stroke-linecap="round"/></g></g></svg>';
          E.sayfa.append(res); ilkHalka(); return c;
        } },
      { ad: 'Atölyenin odaları', kisa: 'Atölye', ik: a.ikon('door-open'),
        metin: 'Duygu Atölyesi’nde ' + odalar.length + ' oda, ' + DO.atolye.liste.length + ' kısa etkinlik var. Şu an sen de bunlardan birindesin. Bir kapıya dokun, içeride ne olduğuna bak.',
        ogrenci: 'Kararsızsan “Bana bir tane seç” düğmesi senin yerine seçer. Hoşuna gitmezse çıkıp başkasına bakabilirsin.',
        ogretmen: '“Sadece birkaç dakikam var” düğmesi kısa etkinliklerden birini açar; dersin sonunda kalan zamana uyar.',
        ipucu: 'Merak ettiğin kapıya dokun.', hedef: { ad: 'Atölyeye git', is: function () { bolumeGit('duygu-atolyesi'); } },
        ciz: function () {
          var c = ekran({});
          function kapi(o, acik) { var s = el('span', { class: 'kr-kapi' + (acik ? ' acik' : ''), 'aria-hidden': 'true' }); s.innerHTML = '<svg viewBox="0 0 44 56"><path d="M3 55V22Q3 3 22 3t19 19v33z" fill="#8a6a4a"/><path d="M8 55V23Q8 8 22 8t14 15v32z" fill="' + (acik ? '#ffe2a0' : 'var(--c)') + '"/>' + (acik ? '<path d="M8 55V23Q8 13 15 9.5V52z" fill="var(--c)"/>' : '<path d="M14 26q0-11 8-12 8 1 8 12z" fill="#ffe7ad"/><circle cx="31" cy="38" r="2.2" fill="#fff6df"/>') + '</svg>'; return s; }
          function hepsi(odak) { var d = el('div', { class: 'kr-kapilar' }, odalar.map(function (o) { return dg('kr-oda', [kapi(o), el('span', {}, o.ad)], function () { gir(o); }, { 'data-kume': o.kume, 'data-id': o.id }); })); E.sayfa.scrollTop = 0; E.sayfa.replaceChildren(d); if (odak) { var b = d.querySelector('[data-id="' + odak + '"]'); if (b) b.focus({ preventScroll: true }); } else if (d.firstChild) isaretle(d.firstChild); }
          function gir(o) {
            var ic = DO.atolye.liste.filter(function (e) { return e.oda === o.id; }), don = dg('kr-don', [a.ikon('arrow-left'), 'Kapılara dön'], function () { hepsi(o.id); soyle('Başka bir kapı seçebilirsin.'); hedefKoy(DURAK[yer].hedef); });
            E.sayfa.scrollTop = 0; E.sayfa.replaceChildren(don, el('div', { class: 'kr-oda-bas', 'data-kume': o.kume }, [kapi(o, true), el('div', {}, [el('strong', {}, o.ad), el('p', {}, o.soz)])]), el('ul', { class: 'kr-oda-liste', 'data-kume': o.kume }, ic.map(function (e) { return el('li', {}, [el('span', {}, e.ad), el('small', {}, e.sure || '')]); })));
            don.focus({ preventScroll: true }); soyle(o.ad + ' içinde ' + ic.length + ' etkinlik var. Liste aşağı doğru kayar.'); hedefKoy({ ad: o.ad + ' kapısından gir', is: function () { odayaGit(o.id); } });
          }
          hepsi(); return c;
        } },
      { ad: 'Nereden başlayalım?', kisa: 'Başlangıç', ik: a.ikon('route'),
        metin: 'Gezinin sonu, sitenin başı. Tabelalardan sana uyanı seç. Sonra başka yere sapmak serbest.',
        ogrenci: 'Aklın karışırsa bu rehbere geri dönebilirsin. Yeri: ' + odaAd('sinif') + '.',
        ogretmen: 'Bu gezi öğrencilerle ilk derste tahtadan birlikte yapılabilir. Bütün duraklar tek sayfa olarak da yazdırılır.',
        ipucu: 'Bir tabela seç.', hedef: null,
        ciz: function () {
          var Y = kim === 'ogretmen' ? [['Öğrencinin ekranına bak', 'uygulamali-prototip'], ['Ders için kâğıt ve plan', 'oda:sinif'], ['İzinler ve etik', 'etik'], ['Haftalık takvim', 'takvim']] : [['Bir öykü oku', 'uygulamali-prototip'], ['Kısa bir etkinlik seç', 'duygu-atolyesi'], ['Biraz dur, dinlen', 'oda:sakin'], ['Dedektiflik oyna', 'oyunla-ogrenme']];
          var SOZ = { 'uygulamali-prototip': 'Altı adımlı oturum seni bir duygu sorusuyla karşılar.', 'duygu-atolyesi': 'Atölyede oda oda gezebilir, istersen seçimi düğmeye bırakabilirsin.', 'oyunla-ogrenme': 'Duygu Dedektifi ve Kelime Avı bu bölümde.', etik: 'İzin sırası, öğrencinin hakları ve örnek onam metinleri bu bölümde.', takvim: 'Örnek uygulama, haftalara bölünmüş hâlde bu bölümde.' };
          var d = el('div', { class: 'kr-tabela' }, [el('i', { class: 'kr-direk', 'aria-hidden': 'true' })].concat(Y.map(function (y) {
            return dg('kr-tahta', y[0], function (e) {
              DO.$$('.kr-tahta', d).forEach(function (x) { x.setAttribute('aria-pressed', String(x === e.currentTarget)); }); isaretle(null); yol = y[0];
              var oda = y[1].indexOf('oda:') === 0 ? DO.atolye.odalar.find(function (o) { return o.id === y[1].slice(4); }) : null;
              soyle(oda ? oda.ad + ': ' + oda.soz : SOZ[y[1]]); hedefKoy({ ad: 'Buradan başla', is: function () { if (oda) odayaGit(oda.id); else bolumeGit(y[1]); } });
            }, { 'aria-pressed': 'false' });
          }))); var tepe = el('div', { class: 'kr-tepe', 'aria-hidden': 'true' }); tepe.innerHTML = '<svg viewBox="0 0 420 90" preserveAspectRatio="xMidYMin slice"><path d="M20 34q190-44 380 0-20 26-70 30-70 34-130 18-90 8-124-20-46-6-56-28z" fill="#4a4a50"/><ellipse cx="210" cy="30" rx="190" ry="21" fill="#76a95c"/><path d="M20 32q14 24 60 22 30 12 60 4 40 12 74 1 40 10 74-2 60 4 112-25-60 20-190 20T20 32z" fill="#5d8f4b"/><path d="M96 34q-10-22-4-30 6 12 4 30zM100 34q4-16 13-22-2 14-13 22zM318 32q-10-18-6-26 8 10 6 26zM322 32q3-14 11-18-1 12-11 18z" fill="#9ccf78"/></svg>';
          return el('div', { class: 'kr-tabela-kap' }, [d, tepe]);
        } }
    ];
    // Metni ekran çeşidine göre seçer; çeşit değişince yeniden okunur
    function genisle(g, t) { return function () { return genis ? g : t; }; }

    /* ----- Kabuk ----- */
    var soz = el('p', { class: 'kr-soz', role: 'status', 'aria-live': 'polite' }), ust = el('div', { class: 'kr-metin' }), sahne = el('div', { class: 'kr-sahne' }), yuva = el('div', { class: 'kr-yuva' }), not = el('p', { class: 'kr-ip' }), gitD = el('div', { class: 'at-dugmeler' }), alt = el('div', { class: 'at-dugmeler kr-alt' });
    sahne.innerHTML = SAHNE; var turna = el('div', { class: 'kr-konus' }); turna.innerHTML = '<svg class="kr-turna" viewBox="0 0 66 42" aria-hidden="true">' + TURNA + '</svg>'; turna.append(soz); sahne.append(yuva, turna);
    var rota = el('ol', { class: 'kr-rota' }, DURAK.map(function (d, i) { return el('li', {}, dg('', [el('span', { class: 'kr-dm', 'aria-hidden': 'true' }, d.ik), el('span', { class: 'kr-da' }, d.kisa), el('span', { class: 'gizli-metin' })], function () { git(i, true); })); }));
    function secim(ad, baslik, deger, sec, is) { return el('fieldset', { class: 'kr-sec' }, [el('legend', {}, baslik), el('div', {}, sec.map(function (s) { return el('label', {}, [el('input', { type: 'radio', name: 'kr-' + ad, value: s[0], checked: s[0] === deger, onchange: function () { is(s[0]); } }), el('span', {}, s[1])]); }))]); }
    function hedefKoy(h) { gitD.replaceChildren(); if (h) gitD.append(el('button', { type: 'button', class: 'dugme ikincil', onclick: h.is }, [h.ad, a.ikon('arrow-right')])); }
    function ipucuYaz() { not.replaceChildren(el('strong', {}, kim === 'ogretmen' ? 'Öğretmen ve veli için: ' : 'Küçük bir öneri: '), DURAK[yer][kim]); }
    function ciz() {
      var d = DURAK[yer], son = yer === DURAK.length - 1; bakildi[yer] = true; yol = null; sinavda = false; sakla();
      sayac.textContent = 'Bakılan durak: ' + Object.keys(bakildi).length + ' / ' + DURAK.length;
      ust.replaceChildren(el('h3', { tabindex: '-1' }, d.ad), el('p', {}, d.metin)); yuva.replaceChildren(d.ciz()); soz.textContent = typeof d.ipucu === 'function' ? d.ipucu() : d.ipucu; hedefKoy(d.hedef); ipucuYaz();
      Array.from(rota.children).forEach(function (li, i) { var b = li.firstChild; if (i === yer) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('bakildi', !!bakildi[i]); b.lastChild.textContent = i !== yer && bakildi[i] ? ', baktın' : ''; });
      alt.replaceChildren(); if (yer) alt.append(dg('dugme sade', [a.ikon('arrow-left'), 'Önceki'], function () { git(yer - 1, true); }));
      if (son && !cercevede) alt.append(dg('dugme sade', [a.ikon('printer'), 'Rehberi yazdır'], yazdir));
      if (son) alt.append(dg('dugme ikincil', [a.ikon('circle-help'), 'Kendini dene'], sinav));
      alt.append(dg('dugme kr-ileri', son ? 'Geziyi bitir' : ['Sıradaki: ' + DURAK[yer + 1].kisa, a.ikon('arrow-right')], function () { if (son) bitir(); else git(yer + 1, true); }));
    }
    function git(i, odak) { yer = i; var b = DO.$('.at-bitis', kok); if (b) b.remove(); ciz(); if (odak) { ust.firstChild.focus({ preventScroll: true }); var g = kok.parentNode, f = gezi.getBoundingClientRect().top - g.getBoundingClientRect().top; if (f < 0) g.scrollTo({ top: g.scrollTop + f - 12, behavior: a.sakin ? 'auto' : 'smooth' }); } }
    /* ----- Kendini dene: dört kısa soru. Not yok; yanlışta ilgili durağa dönülebilir ----- */
    var SORU = [
      { s: 'Telefonda bölümlerin listesini nasıl açarsın?', c: ['Sayfayı yenilerim', 'Sağ üstteki “Menü” düğmesine dokunurum', 'Sesi açarım'], d: 1, evet: 'Evet. Bilgisayarda ise menü solda hep açık durur.', durak: 1 },
      { s: 'Öyküde anlamını bilmediğin bir duygu sözcüğü gördün. Ne yaparsın?', c: ['Altı çizili sözcüğe dokunurum', '“Yazdır / PDF” düğmesine basarım', 'Temayı değiştiririm'], d: 0, evet: 'Evet. Anlam kartı açılır; istersen sözcüğü defterine de alırsın.', durak: 3 },
      { s: 'Defterine yazdığın notlar nereye gider?', c: ['Öğretmenine gönderilir', 'İnternette herkes görür', 'Hiçbir yere; yalnızca bu cihazda kalır'], d: 2, evet: 'Evet. Yazdıkların bu cihazda, bu tarayıcıda durur. Paylaşmak senin kararın.', durak: 4 },
      { s: 'Atölyede hangi etkinliği seçeceğine karar veremedin. Hangisi işine yarar?', c: ['“Sesi aç” düğmesi', '“Yazdır / PDF” düğmesi', '“Bana bir tane seç” düğmesi'], d: 2, evet: 'Evet. O düğme senin yerine bir etkinlik seçer.', durak: 8 }
    ];
    function sinav() {
      var n = 0, ilkte = 0; sinavda = true; puan = null; var b = DO.$('.at-bitis', kok); if (b) b.remove();
      ust.replaceChildren(el('h3', { tabindex: '-1' }, 'Kendini dene'), el('p', {}, 'Dört kısa soru. Not yok, süre yok. Yanılırsan bir daha deneyebilirsin.'));
      not.replaceChildren(el('strong', {}, 'Küçük bir öneri: '), 'Emin olamadığın soruda turnanın gösterdiği durağa dönüp bakabilirsin.');
      alt.replaceChildren(dg('dugme sade', [a.ikon('arrow-left'), 'Tabelalara dön'], function () { git(DURAK.length - 1, true); }), dg('dugme kr-ileri', 'Geziyi bitir', bitir));
      function sor() {
        var q = SORU[n], yanildi = false, ileri = el('div', { class: 'kr-soru-ileri' });
        var sik = el('div', { class: 'kr-siklar', role: 'group', 'aria-label': 'Seçenekler' }, q.c.map(function (c, i) {
          return dg('kr-sik', [el('i', { 'aria-hidden': 'true' }), el('span', {}, c)], function (e) {
            var d = e.currentTarget; if (d.getAttribute('aria-disabled') === 'true') return;
            if (i !== q.d) { yanildi = true; d.classList.add('degil'); d.setAttribute('aria-disabled', 'true'); d.firstChild.replaceChildren(a.ikon('x')); d.append(el('span', { class: 'gizli-metin' }, ', bu değil')); soyle('Tam değil. İpucu “' + DURAK[q.durak].kisa + '” durağında. Bir daha dene ya da durağa dönüp bak.'); hedefKoy({ ad: '“' + DURAK[q.durak].kisa + '” durağına dön', is: function () { git(q.durak, true); } }); return; }
            if (!yanildi) ilkte++; d.classList.add('dogru'); d.firstChild.replaceChildren(a.ikon('check')); d.append(el('span', { class: 'gizli-metin' }, ', doğru')); Array.from(sik.children).forEach(function (x) { x.setAttribute('aria-disabled', 'true'); }); hedefKoy(null); a.nota(587, .5, { guc: .06 });
            var sonS = n === SORU.length - 1, dv = dg('kr-yesil', [sonS ? 'Sonucu gör' : 'Sıradaki soru', a.ikon('arrow-right')], function () { if (sonS) { puan = ilkte; bitir(); } else { n++; sor(); } });
            soyle(q.evet); ileri.replaceChildren(dv); dv.focus({ preventScroll: true });
          }, { 'aria-disabled': 'false' });
        }));
        var kart = el('div', { class: 'kr-soru' }, [el('p', { class: 'kr-soru-no' }, 'Soru ' + (n + 1) + ' / ' + SORU.length), el('strong', { tabindex: '-1' }, q.s), sik, ileri]);
        yuva.replaceChildren(kart); hedefKoy(null); soz.textContent = 'Sence hangisi?'; if (n) kart.children[1].focus({ preventScroll: true });
      }
      sor(); ust.firstChild.focus({ preventScroll: true });
    }
    function yazdir() {
      a.yazdir(el('div', { class: 'at-kucuk-rehber kr-baski' }, [el('h1', {}, 'DUYGU-OKU nasıl kullanılır?'), el('ol', {}, DURAK.slice(0, -1).map(function (d) { return el('li', {}, [el('strong', {}, d.ad + '. '), d.metin, el('em', {}, ' ' + d[kim])]); })),
        el('h2', {}, 'Atölye odaları'), el('ul', {}, odalar.map(function (o) { return el('li', {}, [el('strong', {}, o.ad + ': '), o.soz]); }))]));
    }
    function bitir() {
      var bak = Object.keys(bakildi).length, hepsi = bak === DURAK.length;
      var sonuc = puan === null ? '' : puan === SORU.length ? 'Soruların hepsini ilk denemede bildin. ' : SORU.length + ' sorudan ' + puan + ' tanesini ilk denemede bildin; kalanını da deneyerek buldun. ';
      var kart = a.bitir({ baslik: hepsi ? 'Artık yolu biliyorsun' : 'Gezi burada bitti', metin: (hepsi ? 'On durağın hepsine baktın. ' : DURAK.length + ' duraktan ' + bak + ' tanesine baktın; kalanlara istediğin zaman dönebilirsin. ') + sonuc + (yol ? 'İlk uğrayacağın yer için “' + yol + '” tabelasını seçtin. ' : sinavda ? '' : 'Bir tabela seçmedin; bu da olur, menü hep elinin altında. ') + 'Yeni bir yeri tanırken içinden geçen duyguya yakın bir sözcük varsa defterine alabilirsin.', duygular: ['Merak', 'Heyecan', 'Rahatlama'], not: yol ? 'DUYGU-OKU’da ilk uğramak istediğim yer: ' + yol + '.' : null });
      a.kaydet({ kim: kim, yer: 0, bak: [] }); // “Baştan” gerçekten baştan başlasın
      return kart;
    }
    var gezi = el('div', { class: 'kr-gezi' }, [el('nav', { class: 'kr-yol', 'aria-label': 'Rehberin durakları' }, [rota, sayac]), el('div', { class: 'kr-durak' }, [ust, sahne, gitD, not, alt])]);
    kok.append(el('p', { class: 'giris' }, 'Siteye yeni mi geldin? On kısa durakta neyin nerede olduğuna bakalım. Çizimdeki ekranlara dokunabilirsin; sırayla gitmek zorunda değilsin.'),
      el('div', { class: 'kr-ayar' }, [secim('kim', 'Kim geziyor?', kim, [['ogrenci', 'Öğrenci'], ['ogretmen', 'Öğretmen, veli']], function (v) { kim = v; sakla(); if (sinavda) return; if (yer === DURAK.length - 1) ciz(); else ipucuYaz(); }),
        el('div', { class: 'kr-ekran-sec' }, secim('ekran', 'Çizimdeki ekran', genis ? 'g' : 't', [['g', 'Bilgisayar'], ['t', 'Telefon']], function (v) { genis = v === 'g'; if (!sinavda) ciz(); }))]), gezi);
    (Array.isArray(kayit.bak) ? kayit.bak : []).forEach(function (i) { if (DURAK[i]) bakildi[i] = true; });
    if (kayit.yer > 0 && kayit.yer < DURAK.length) { yer = kayit.yer; a.bildir('Kaldığın duraktan devam ediyorsun: ' + DURAK[yer].kisa + '.'); }
    ciz();
    // Pencere daralırsa geniş çizim sığmaz, telefon çizimine geçilir
    var dar = matchMedia('(max-width:759px)'); function daral() { if (dar.matches && genis) { genis = false; var r = DO.$('[name=kr-ekran][value=t]', kok); if (r) r.checked = true; if (!sinavda) ciz(); } }
    a.dinle(window, 'resize', daral);
  }
});
