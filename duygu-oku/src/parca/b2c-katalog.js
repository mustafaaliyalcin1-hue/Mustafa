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
  return { id: a[0], ad: a[1], ozet: a[2], ana: a[3], iki: a[4], tema: a[5], sinif: a[6], sure: a[7], yog: a[8], kume: DO.duygu(a[3]).kume };
});
var SINIF = ['5', '6', '7', '8'], KUME = Object.keys(DO.kumeler), ILK = 8;
function tekil(k) { var s = new Set(); D.forEach(function (d) { [].concat(d[k]).forEach(function (v) { s.add(v); }); }); return Array.from(s).sort(function (a, b) { return a.localeCompare(b, 'tr'); }); }

// Ana duygu değeri bir duygu adı ya da "k:<küme>" olabilir (kapsama hücresi kümeyi seçer)
var ALAN = [['ana', 'Ana duygu'], ['iki', 'İkincil duygu'], ['tema', 'Tema'], ['sinif', 'Sınıf'], ['sure', 'Okuma süresi'], ['yog', 'Yoğunluk']];
var DEGER = { iki: tekil('iki'), tema: tekil('tema'), sinif: SINIF, sure: ['3-5 dk', '6-8 dk', '9-12 dk'], yog: ['Hafif', 'Orta', 'Yüksek'] };
var sec = {}, gor = 'ogrenci', hepsi = false, kutu = {}, hucre = [];
function yaz(k, v) { return k === 'sinif' ? v + '. sınıf' : v.slice(0, 2) === 'k:' ? DO.kumeler[v.slice(2)] + ' kümesi' : v; }
function uyar(d, k) { var v = sec[k]; if (!v) return true; if (k === 'ana' && v.slice(0, 2) === 'k:') return d.kume === v.slice(2); return Array.isArray(d[k]) ? d[k].indexOf(v) > -1 : d[k] === v; }
function bul(haric) { return D.filter(function (d) { return ALAN.every(function (a) { return a[0] === haric || uyar(d, a[0]); }); }); }
function etkin() { return ALAN.filter(function (a) { return sec[a[0]]; }); }
function kilitli(d) { return d.yog === 'Yüksek' && gor === 'ogrenci'; }
function temizle() { sec = {}; ciz(); $('#kt-sayi').focus({ preventScroll: true }); }

ALAN.forEach(function (a) {
  var k = a[0], s = kutu[k] = el('select', { class: 'alan', id: 'kt-' + k, onchange: function () { sec[k] = s.value; ciz(); } }, el('option', { value: '' }, 'Tümü'));
  if (k === 'ana') KUME.forEach(function (c) {
    var g = el('optgroup', { label: DO.kumeler[c] }, el('option', { value: 'k:' + c }, yaz(k, 'k:' + c)));
    tekil('ana').forEach(function (v) { if (DO.duygu(v).kume === c) g.append(el('option', { value: v }, v)); });
    s.append(g);
  });
  else DEGER[k].forEach(function (v) { s.append(el('option', { value: v }, yaz(k, v))); });
  $('#kt-suz').append(el('label', {}, [a[1], s]));
});

// Kapsama tablosu
$('#kt-isi-bas').append(el('tr', {}, [el('th', { scope: 'col' }, 'Duygu kümesi')].concat(SINIF.map(function (s) { return el('th', { scope: 'col' }, s + '. sınıf'); }))));
var bosluk = 0;
KUME.forEach(function (c) {
  $('#kt-isi').append(el('tr', {}, [el('th', { scope: 'row' }, el('span', { class: 'kt-ad', 'data-kume': c }, [el('span', { class: 'nokta' }), DO.kumeler[c]]))].concat(SINIF.map(function (s) {
    var n = D.filter(function (d) { return d.kume === c && d.sinif === s; }).length; if (!n) bosluk++;
    var b = el('button', { type: 'button', class: 'kt-hucre', style: '--pay:' + Math.min(n * 18, 54) + '%', 'aria-pressed': 'false',
      'aria-label': DO.kumeler[c] + ', ' + s + '. sınıf: ' + (n ? n + ' metin' : '0, metin yazılmalı'),
      onclick: function () {
        if (b.getAttribute('aria-pressed') === 'true') { sec = {}; ciz(); return; }
        sec = { ana: 'k:' + c, sinif: s }; ciz();
        $('#kt-sayi').focus({ preventScroll: true }); $('.kt-sonuc').scrollIntoView({ block: 'start' });
      } }, [el('b', {}, String(n)), n ? null : el('small', {}, 'metin yazılmalı')]);
    hucre.push({ b: b, c: c, s: s }); return el('td', {}, b);
  }))));
});
$('#kt-kapsam-ozet').textContent = 'Örnek havuzda ' + KUME.length * SINIF.length + ' küme ve sınıf birleşiminden ' + bosluk + ' tanesi boştur. Boş hücreler, öncelikle yazılması gereken metin türlerini gösterir.';

function kart(d) {
  var kap = kilitli(d);
  return el('li', { class: 'kart' + (kap ? ' kt-kapali' : ''), tabindex: '-1' }, [
    el('div', { class: 'kt-ust' }, [el('h5', {}, d.ad), el('span', { class: 'kt-kod' }, d.id)]),
    kap ? el('p', { class: 'kt-kilit' }, [DO.ikon('lock'), el('span', {}, [el('strong', {}, 'Kilitli. '), 'Bu metin yoğun duygular içeriyor. Öğretmenin ya da rehber öğretmenin onayıyla, onun desteğiyle okuyabilirsin.'])]) : el('p', {}, d.ozet),
    !kap && d.yog === 'Yüksek' ? el('p', { class: 'kt-kilit kt-kunye' }, [DO.ikon('lock-open'), el('span', {}, 'Öğrencide kilitli başlar; öğretmen/rehber onayıyla açılır.')]) : null,
    el('p', { class: 'kt-duygu', 'data-kume': d.kume }, [el('span', { class: 'nokta' }), el('span', {}, [el('strong', {}, d.ana), ' (ikincil: ' + d.iki.join(', ') + ')'])]),
    el('p', { class: 'kt-kunye' }, [d.tema, el('br'), d.sinif + '. sınıf, ' + d.sure + ', ' + d.yog.toLocaleLowerCase('tr') + ' yoğunluk'])
  ]);
}

function ciz() {
  var r = bul(), e = etkin(), kap = r.filter(kilitli).length, goster = hepsi ? r : r.slice(0, ILK);
  ALAN.forEach(function (a) { kutu[a[0]].value = sec[a[0]] || ''; });
  $('#kt-katla span').textContent = 'Süzgeçler' + (e.length ? ' (' + e.length + ' etkin)' : '');
  $('#kt-gor-ac').textContent = gor === 'ogrenci'
    ? 'Yoğunluğu yüksek metinler öğrencide kilitli başlar ve otomatik önerilmez.'
    : 'Bütün metinler açıktır. Bu anahtar gösterim içindir; gerçek uygulamada öğretmen görünümü yetkili girişle açılmalıdır.';
  $('#kt-sayi').textContent = r.length + ' / ' + D.length + ' metin bulundu' + (kap ? ', ' + kap + ' metin kilitli' : '');
  $('#kt-etkin').replaceChildren.apply($('#kt-etkin'), e.map(function (a, i) {
    return el('button', { type: 'button', class: 'kt-cip', 'aria-label': a[1] + ': ' + yaz(a[0], sec[a[0]]) + ' süzgecini kaldır', onclick: function () {
      sec[a[0]] = ''; ciz();
      var c = DO.$$('.kt-cip', $('#kt-etkin')); (c[Math.min(i, c.length - 1)] || $('#kt-sayi')).focus({ preventScroll: true });
    } }, [a[1] + ': ' + yaz(a[0], sec[a[0]]), DO.ikon('x')]);
  }).concat(e.length ? [el('button', { type: 'button', class: 'dugme sade', onclick: temizle }, 'Tümünü temizle')] : []));
  $('#kt-liste').replaceChildren.apply($('#kt-liste'), goster.map(kart)); $('#kt-liste').hidden = !r.length;
  var kalan = r.length - goster.length; $('#kt-daha').hidden = !kalan; $('#kt-daha').textContent = kalan + ' metin daha göster';

  var bos = $('#kt-bos'); bos.hidden = !!r.length; bos.replaceChildren();
  if (!r.length) {
    var oneri = e.map(function (a) { return { k: a[0], ad: a[1], n: bul(a[0]).length }; }).filter(function (x) { return x.n; });
    bos.append(el('p', {}, el('strong', {}, 'Bu etiket birleşimine uyan örnek metin yok.')),
      el('p', {}, 'Gerçek havuzda bu boşluk, yazılması gereken yeni bir metin türünü gösterir.' + (oneri.length ? ' Bir süzgeci kaldırarak yakın metinlere bakılabilir:' : ' Süzgeçler azaltılarak yakın metinlere bakılabilir.')),
      el('div', {}, oneri.length ? oneri.map(function (x) {
        return el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { sec[x.k] = ''; ciz(); $('#kt-sayi').focus({ preventScroll: true }); } }, x.ad + ' süzgecini kaldır (' + x.n + ' metin)');
      }) : el('button', { type: 'button', class: 'dugme ikincil', onclick: temizle }, 'Tümünü temizle')));
  }
  hucre.forEach(function (h) { h.b.setAttribute('aria-pressed', String(e.length === 2 && sec.ana === 'k:' + h.c && sec.sinif === h.s)); });
  $('#kt-yazdir').replaceChildren.apply($('#kt-yazdir'), D.map(function (d) {
    return el('tr', {}, [d.id, [el('strong', {}, d.ad), el('br'), kilitli(d) ? 'Özet öğretmen görünümünde yer alır.' : d.ozet], d.ana, d.iki.join(', '), d.tema, d.sinif, d.sure, d.yog + (d.yog === 'Yüksek' ? ' (öğrencide kilitli)' : '')].map(function (x) { return el('td', {}, x); }));
  }));
}
DO.$$('input[name=kt-gor]').forEach(function (i) { i.addEventListener('change', function () { gor = i.value; ciz(); }); if (i.checked) gor = i.value; });
$('#kt-katla').addEventListener('click', function () { var a = $('#kt-suz').classList.toggle('acik'); this.setAttribute('aria-expanded', String(a)); });
$('#kt-daha').addEventListener('click', function () { hepsi = true; ciz(); var li = $('#kt-liste').children[ILK]; if (li) li.focus({ preventScroll: true }); });
ciz();
