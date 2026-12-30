var $ = DO.$, el = DO.el;
if (!$('#kt')) return;

// kod, başlık, özet, ana duygu, ikincil duygular, tema, sınıf, süre, yoğunluk
var D = [
  ['M01', 'Sunum Günü Sabahı', 'Sunumundan önce midesi düğümlenen bir öğrencinin sabah hazırlığı.', 'Kaygı', ['Tedirginlik', 'Utanç'], 'Sınav ve performans', '5', '3-5 dk', 'Orta'],
  ['M02', 'Teneffüs Bahçesi', 'Gruplara dâhil olamayan bir çocuğun teneffüsü ve beklenmedik bir selam.', 'Yalnızlık', ['Umut'], 'Arkadaşlık ve kabul görme', '5', '3-5 dk', 'Hafif'],
  ['M03', 'Haksız Suçlama', 'Yapmadığı bir şeyle suçlanan bir öğrencinin öfkesini nasıl yönettiği.', 'Öfke', ['Utanç'], 'Adalet ve sorumluluk', '6', '6-8 dk', 'Orta'],
  ['M04', 'Bilinmeyen Rota', 'Okul gezisinde kaybolan haritanın macerası ve gizemli bir ipucu.', 'Merak', ['Kaygı', 'Umut'], 'Keşif ve macera', '6', '6-8 dk', 'Hafif'],
  ['M05', 'Yanlış Cevap', 'Sınıfta verdiği yanlış cevaba arkadaşları gülünce mahcup olan bir öğrencinin iç sesi.', 'Utanç', ['Kaygı'], 'Sınıf içi kabul', '6', '3-5 dk', 'Orta'],
  ['M06', 'Yeni Mahalle', 'Taşındığı yerde yeni arkadaşlar edinmeye çalışan bir kız çocuğu.', 'Yalnızlık', ['Merak', 'Umut'], 'Değişim ve uyum', '7', '9-12 dk', 'Orta'],
  ['M07', 'Sessiz Kalan Telefon', 'Bir kavgadan sonra arkadaşının mesajını bekleyen bir ergenin öfke ile özlem arasındaki bekleyişi.', 'Öfke', ['Özlem', 'Yalnızlık'], 'Arkadaşlık ve kırgınlık', '7', '6-8 dk', 'Orta'],
  ['M08', 'Deneme Sınavı Sonucu', 'Beklediğinden düşük puan alan bir öğrencinin kendisiyle ve ailesiyle yüzleşmesi.', 'Kaygı', ['Utanç', 'Hayal kırıklığı'], 'Sınav ve performans', '8', '9-12 dk', 'Yüksek'],
  ['M09', 'Küçük Bir Tohum', 'Başarısız denemelerden sonra bahçesine yeniden tohum eken bir çocuğun sabrı.', 'Umut', ['Merak'], 'Azim ve yeniden deneme', '5', '3-5 dk', 'Hafif'],
  ['M10', 'Kütüphanedeki Gizli Not', 'Eski bir kitabın arasında bulduğu notun peşine düşen bir öğrencinin merakı.', 'Merak', ['Heyecan'], 'Keşif ve macera', '7', '9-12 dk', 'Hafif'],
  ['M11', 'Aile Evinde Sessizlik', 'Evde yaşanan gerginliği fark eden ama konuşamayan bir ergenin iç dünyası.', 'Kaygı', ['Yalnızlık'], 'Aile ve ev ortamı', '8', '9-12 dk', 'Yüksek'],
  ['M12', 'Yeniden Takıma Alınmak', 'Takımdan dışlanan bir öğrencinin yeniden oyuna davet edildiği gün.', 'Umut', ['Utanç', 'Yalnızlık'], 'Arkadaşlık ve kabul görme', '8', '6-8 dk', 'Orta'],
  ['M13', 'Kırılan Saksı', 'Yanlışlıkla kırdığı saksıyı annesine anlatmaya çalışan bir çocuğun suçluluğu ve pişmanlığı.', 'Suçluluk', ['Pişmanlık', 'Tedirginlik'], 'Aile ve sorumluluk', '5', '3-5 dk', 'Orta'],
  ['M14', 'Takım Listesi', 'En yakın arkadaşının takıma seçildiğini öğrenen bir öğrencinin sevinç ile kıskançlık arasındaki hâli.', 'Kıskançlık', ['Sevinç', 'Hayal kırıklığı'], 'Arkadaşlık ve kabul görme', '6', '6-8 dk', 'Orta'],
  ['M15', 'Sahne Öncesi', 'Okul gösterisinden önce elleri titreyen, gösteri bitince rahatlayan bir öğrencinin duygu değişimi.', 'Heyecan', ['Tedirginlik', 'Gurur'], 'Sınav ve performans', '7', '6-8 dk', 'Orta'],
  ['M16', 'Sürpriz Mesaj', 'Başka şehre taşınan arkadaşından gelen beklenmedik mesajın özlemin içine kattığı hayret ve sevinç.', 'Özlem', ['Hayret', 'Sevinç'], 'Arkadaşlık ve bağ', '6', '3-5 dk', 'Hafif'],
  ['M17', 'İptal Olan Gezi', 'Uzun süredir beklediği okul gezisinin iptal olduğunu öğrenen bir öğrencinin üzüntüsü.', 'Üzüntü', ['Hayal kırıklığı'], 'Okul yaşamı', '5', '3-5 dk', 'Hafif'],
  ['M18', 'Yardım Eden El', 'Zorlandığı bir anda arkadaşı destek olunca minnettarlık duyan bir öğrenci.', 'Minnettarlık', ['Rahatlama', 'Şefkat'], 'Arkadaşlık ve destek', '7', '3-5 dk', 'Hafif'],
  ['M19', 'Zor Konuyu Anlamak', 'Uzun süre uğraştığı bir konuyu sonunda çözünce gurur duyan bir öğrenci.', 'Gurur', ['Rahatlama', 'Umut'], 'Azim ve öğrenme', '8', '6-8 dk', 'Hafif'],
  ['M20', 'Özürden Sonra', 'Arkadaşının özrünü duyunca öfkesi azalan, yeniden konuşmayı düşünen bir ergen.', 'Öfke', ['Rahatlama', 'Umut'], 'Arkadaşlık ve onarma', '8', '6-8 dk', 'Orta']
].map(function (a) {
  return { id: a[0], ad: a[1], ozet: a[2], ana: a[3], iki: a[4], tema: a[5], sinif: [a[6]], sure: a[7], yog: a[8], tur: 'Örnek kayıt' };
});
// Prototipin okunabilir öyküleri (hikayeler.js + oyku/*.js) aynı etiketlerle kataloğa kendiliğinden girer
var KURGU = D.length, SINIF = ['5', '6', '7', '8'];
(DO.hikayeler || []).forEach(function (h, i) {
  if (!h || !h.id || !h.baslik || !h.ana) return;
  D.push({ id: 'Ö' + (i < 9 ? '0' : '') + (i + 1), ad: h.baslik, ozet: h.ozet ? h.ozet + '.' : '', ana: h.ana, iki: h.ikincil || [], tema: h.tema || 'Belirtilmemiş',
    sinif: (h.siniflar && h.siniflar.length ? h.siniflar : SINIF).map(String), sure: h.sure || 'Belirtilmemiş', yog: h.yogunluk || 'Belirtilmemiş', tur: 'Okunabilir öykü', oyku: h.id });
});
var OYKU = D.length - KURGU;
D.forEach(function (d) { var g = DO.duygu(d.ana); d.kume = g ? g.kume : ''; });
var KUME = Object.keys(DO.kumeler), ILK = 8, ADIM = 12;
function tekil(k) { var s = new Set(); D.forEach(function (d) { [].concat(d[k]).forEach(function (v) { s.add(v); }); }); return Array.from(s).sort(function (a, b) { return a.localeCompare(b, 'tr'); }); }

// Ana duygu değeri bir duygu adı ya da "k:<küme>" olabilir (kapsama hücresi kümeyi seçer)
var ALAN = [['ara', 'Arama'], ['tur', 'Kayıt türü'], ['ana', 'Ana duygu'], ['iki', 'İkincil duygu'], ['tema', 'Tema'], ['sinif', 'Sınıf'], ['sure', 'Okuma süresi'], ['yog', 'Yoğunluk']];
function sirali(k, on) { var t = tekil(k); return on.filter(function (v) { return t.indexOf(v) > -1; }).concat(t.filter(function (v) { return on.indexOf(v) < 0; })); }
var DEGER = { tur: tekil('tur').reverse(), iki: tekil('iki'), tema: tekil('tema'), sinif: SINIF, sure: sirali('sure', ['3-5 dk', '6-8 dk', '9-12 dk']), yog: sirali('yog', ['Hafif', 'Orta', 'Yüksek']) };
if (!OYKU) ALAN.splice(1, 1);
var sec = {}, gor = 'ogrenci', lim = ILK, kutu = {}, hucre = [];
function kucuk(v) { return String(v).toLocaleLowerCase('tr'); }
function sinifYaz(a) { return a.length === SINIF.length ? 'Bütün sınıflar' : (a.length > 1 ? a.slice(0, -1).join(', ') + ' ve ' : '') + a[a.length - 1] + '. sınıf'; }
function yaz(k, v) { return k === 'ara' ? '“' + v + '”' : k === 'sinif' ? v + '. sınıf' : v.slice(0, 2) === 'k:' ? DO.kumeler[v.slice(2)] + ' kümesi' : v; }
function uyar(d, k) { var v = sec[k]; if (!v) return true;
  if (k === 'ara') return kucuk([d.ad, d.id, d.tema, kilitli(d) ? '' : d.ozet].join(' ')).indexOf(kucuk(v)) > -1; if (k === 'ana' && v.slice(0, 2) === 'k:') return d.kume === v.slice(2); return Array.isArray(d[k]) ? d[k].indexOf(v) > -1 : d[k] === v; }
function bul(haric) { return D.filter(function (d) { return ALAN.every(function (a) { return a[0] === haric || uyar(d, a[0]); }); }); }
function etkin() { return ALAN.filter(function (a) { return sec[a[0]]; }); }
function kilitli(d) { return d.yog === 'Yüksek' && gor === 'ogrenci'; }
function sonuc() { return $('#kt-sayi'); }
function degis(k, v) { if (k) sec[k] = v; else sec = v || {}; lim = ILK; ciz(); }
function temizle() { degis(); sonuc().focus({ preventScroll: true }); }
// Okunabilir öyküyü prototip oturumunda açar; yarım kalmış başka bir oturumun yazılarına dokunmaz
function oku(d) {
  var O = DO.oturum, o = O && O.al(), kok = $('#oturum-uygulama'); if (!o || !kok) return;
  var dolu = o.hikaye && o.hikaye !== d.oyku && (Object.keys(o.cevaplar || {}).length || Object.keys(o.gunluk || {}).some(function (k) { return String(o.gunluk[k] || '').trim(); }));
  if (dolu) DO.bildir('Oturumda yarım kalan başka bir öykü var. Önce onu bitirebilir ya da oturumu yeniden başlatabilirsin.');
  else { O.koy({ duygu: o.duygu || d.ana, hikaye: d.oyku }); O.git(2); }
  kok.scrollIntoView({ block: 'start' }); var b = $('.adim:not([hidden]) .adim-baslik', kok); if (b) b.focus({ preventScroll: true });
}

ALAN.forEach(function (a) {
  var k = a[0], s;
  if (k === 'ara') {
    s = kutu[k] = el('input', { class: 'alan', id: 'kt-ara', type: 'search', autocomplete: 'off', enterkeyhint: 'search', placeholder: 'Örnek: gezi', oninput: function () { degis(k, s.value.trim()); } });
    $('#kt-suz').append(el('label', { class: 'kt-ara' + (OYKU ? '' : ' tam') }, ['Başlıkta, özette ya da temada ara', s])); return;
  }
  s = kutu[k] = el('select', { class: 'alan', id: 'kt-' + k, onchange: function () { degis(k, s.value); } }, el('option', { value: '' }, 'Tümü'));
  if (k === 'ana') KUME.forEach(function (c) {
    var g = el('optgroup', { label: DO.kumeler[c] }, el('option', { value: 'k:' + c }, yaz(k, 'k:' + c)));
    tekil('ana').forEach(function (v) { var dy = DO.duygu(v); if (dy && dy.kume === c) g.append(el('option', { value: v }, v)); });
    s.append(g);
  });
  else DEGER[k].forEach(function (v) { s.append(el('option', { value: v }, yaz(k, v))); });
  $('#kt-suz').append(el('label', {}, [a[1], s]));
});

// Kapsama tablosu
$('#kt-isi-bas').append(el('tr', {}, [el('th', { scope: 'col' }, 'Duygu kümesi')].concat(SINIF.map(function (s) { return el('th', { scope: 'col' }, s + '. sınıf'); }))));
var bosluk = 0, say = {}, enCok = 1;
D.slice(0, KURGU).forEach(function (d) { d.sinif.forEach(function (s) { var k = d.kume + s; say[k] = (say[k] || 0) + 1; enCok = Math.max(enCok, say[k]); }); });
KUME.forEach(function (c) {
  $('#kt-isi').append(el('tr', {}, [el('th', { scope: 'row' }, el('span', { class: 'kt-ad', 'data-kume': c }, [el('span', { class: 'nokta' }), DO.kumeler[c]]))].concat(SINIF.map(function (s) {
    var n = say[c + s] || 0; if (!n) bosluk++;
    var b = el('button', { type: 'button', class: 'kt-hucre', style: '--pay:' + (n ? Math.round(12 + 42 * n / enCok) : 0) + '%', 'aria-pressed': 'false',
      'aria-label': DO.kumeler[c] + ', ' + s + '. sınıf: ' + (n ? n + ' metin' : '0, metin yazılmalı'),
      onclick: function () {
        if (b.getAttribute('aria-pressed') === 'true') { degis(); return; }
        degis(null, OYKU ? { tur: 'Örnek kayıt', ana: 'k:' + c, sinif: s } : { ana: 'k:' + c, sinif: s });
        sonuc().focus({ preventScroll: true }); $('.kt-sonuc').scrollIntoView({ block: 'start' });
      } }, [el('b', {}, String(n)), n ? null : el('small', {}, [el('span', {}, 'metin yazılmalı'), DO.ikon('pen-line')])]);
    hucre.push({ b: b, c: c, s: s }); return el('td', {}, b);
  }))));
});
$('#kt-kapsam-ozet').textContent = 'Örnek havuzda ' + KUME.length * SINIF.length + ' küme ve sınıf birleşiminden ' + bosluk + ' tanesi boştur. Boş hücreler, öncelikle yazılması gereken metin türlerini gösterir.';
if (!bosluk) $('#kt-bos-ac').hidden = true;
$('#kt-kurgu-n').textContent = KURGU;
if (OYKU) { $('#kt-oyku-not').hidden = false; $('#kt-oyku-n').textContent = OYKU; }

function kart(d) {
  var kap = kilitli(d);
  return el('li', { class: 'kart' + (kap ? ' kt-kapali' : ''), tabindex: '-1' }, [
    el('div', { class: 'kt-ust' }, [el('h5', {}, d.ad), el('span', { class: 'kt-kod' }, [el('span', { class: 'gizli-metin' }, 'Kod: '), d.id])]),
    d.oyku ? el('p', { class: 'kt-tur' }, [DO.ikon('book-open'), 'Okunabilir öykü']) : null,
    kap ? el('p', { class: 'kt-kilit' }, [DO.ikon('lock'), el('span', {}, [el('strong', {}, 'Kilitli. '), 'Bu metin yoğun duygular içeriyor. Öğretmenin ya da rehber öğretmenin onayıyla, onun desteğiyle okuyabilirsin.'])]) : el('p', {}, d.ozet),
    !kap && d.yog === 'Yüksek' ? el('p', { class: 'kt-kilit kt-kunye' }, [DO.ikon('lock-open'), el('span', {}, 'Öğrencide kilitli başlar; öğretmen/rehber onayıyla açılır.')]) : null,
    el('p', { class: 'kt-duygu', 'data-kume': d.kume }, [el('span', { class: 'nokta' }), el('span', {}, [el('strong', {}, d.ana), ' (ikincil: ' + d.iki.join(', ') + ')'])]),
    el('p', { class: 'kt-kunye' }, [d.tema, el('br'), sinifYaz(d.sinif) + ', ' + d.sure + ', ' + kucuk(d.yog) + ' yoğunluk']),
    d.oyku && !kap && $('#oturum-uygulama') ? el('button', { type: 'button', class: 'dugme ikincil kt-oku', 'aria-label': d.ad + ' öyküsünü oturumda oku', onclick: function () { oku(d); } }, [DO.ikon('book-open'), el('span', {}, 'Oturumda oku')]) : null
  ]);
}

function ciz() {
  var r = bul(), e = etkin(), kap = r.filter(kilitli).length, goster = r.slice(0, lim);
  ALAN.forEach(function (a) { var q = kutu[a[0]]; if (a[0] !== 'ara' || q.value.trim() !== (sec.ara || '')) q.value = sec[a[0]] || ''; });
  $('#kt-katla span').textContent = 'Süzgeçler' + (e.length ? ' (' + e.length + ' etkin)' : '');
  $('#kt-gor-ac').textContent = gor === 'ogrenci'
    ? 'Yoğunluğu yüksek metinler öğrencide kilitli başlar ve otomatik önerilmez.'
    : 'Bütün metinler açıktır. Bu anahtar gösterim içindir; gerçek uygulamada öğretmen görünümü yetkili girişle açılmalıdır.';
  $('#kt-sayi').textContent = r.length + ' / ' + D.length + ' metin bulundu' + (kap ? ', ' + kap + ' metin kilitli' : '');
  $('#kt-etkin').replaceChildren.apply($('#kt-etkin'), e.map(function (a, i) {
    return el('button', { type: 'button', class: 'kt-cip', 'aria-label': a[1] + ': ' + yaz(a[0], sec[a[0]]) + ' süzgecini kaldır', onclick: function () {
      degis(a[0], '');
      var c = DO.$$('.kt-cip', $('#kt-etkin')); (c[Math.min(i, c.length - 1)] || sonuc()).focus({ preventScroll: true });
    } }, [a[1] + ': ' + yaz(a[0], sec[a[0]]), DO.ikon('x')]);
  }).concat(e.length ? [el('button', { type: 'button', class: 'dugme sade', onclick: temizle }, 'Tümünü temizle')] : []));
  $('#kt-liste').replaceChildren.apply($('#kt-liste'), goster.map(kart)); $('#kt-liste').hidden = !r.length;
  var kalan = r.length - goster.length; $('#kt-daha').hidden = !kalan; $('#kt-daha').textContent = Math.min(kalan, ADIM) + ' metin daha göster (' + kalan + ' metin kaldı)';

  var bos = $('#kt-bos'); bos.hidden = !!r.length; bos.replaceChildren();
  if (!r.length) {
    var oneri = e.map(function (a) { return { k: a[0], ad: a[1], n: bul(a[0]).length }; }).filter(function (x) { return x.n; });
    bos.append(el('p', {}, el('strong', {}, sec.ara ? 'Bu aramaya ve süzgeçlere uyan metin yok.' : 'Bu etiket birleşimine uyan örnek metin yok.')),
      el('p', {}, 'Gerçek havuzda bu boşluk, yazılması gereken yeni bir metin türünü gösterir.' + (oneri.length ? ' Bir süzgeci kaldırarak yakın metinlere bakılabilir:' : ' Süzgeçler azaltılarak yakın metinlere bakılabilir.')),
      el('div', {}, oneri.length ? oneri.map(function (x) {
        return el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { degis(x.k, ''); sonuc().focus({ preventScroll: true }); } }, x.ad + ' süzgecini kaldır (' + x.n + ' metin)');
      }) : el('button', { type: 'button', class: 'dugme ikincil', onclick: temizle }, 'Tümünü temizle')));
  }
  hucre.forEach(function (h) { h.b.setAttribute('aria-pressed', String(e.length === (OYKU ? 3 : 2) && (!OYKU || sec.tur === 'Örnek kayıt') && sec.ana === 'k:' + h.c && sec.sinif === h.s)); });
  $('#kt-yazdir').replaceChildren.apply($('#kt-yazdir'), D.map(function (d, i) {
    var ara = OYKU && i === KURGU ? el('tr', {}, el('th', { colspan: '8', scope: 'colgroup' }, 'Prototipteki okunabilir öyküler (' + OYKU + ')')) : null;
    var tr = el('tr', {}, [d.id, [el('strong', {}, d.ad), el('br'), kilitli(d) ? 'Özet öğretmen görünümünde yer alır.' : d.ozet], d.ana, d.iki.join(', '), d.tema, d.sinif.join(', '), d.sure, d.yog + (d.yog === 'Yüksek' ? ' (öğrencide kilitli)' : '')].map(function (x) { return el('td', {}, x); }));
    return ara ? [ara, tr] : tr;
  }).flat());
}
DO.$$('input[name=kt-gor]').forEach(function (i) { i.addEventListener('change', function () { gor = i.value; ciz(); }); if (i.checked) gor = i.value; });
$('#kt-katla').addEventListener('click', function () { var a = $('#kt-suz').classList.toggle('acik'); this.setAttribute('aria-expanded', String(a)); });
$('#kt-daha').addEventListener('click', function () { var ilk = lim; lim += ADIM; ciz(); var li = $('#kt-liste').children[ilk]; if (li) li.focus({ preventScroll: true }); });
ciz();
