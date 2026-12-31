var d = DO.$('#defter'); if (!d || !d.showModal) return;
var $ = function (id) { return document.getElementById('df-' + id); }, el = DO.el, D = DO.defter;
var SEK = ['kelimeler', 'notlar', 'ozet'], acan = null, acikSoz = '', zaman;
var DESTEK = $('destek').textContent;

function tarih(t, saat) { if (!t) return ''; var o = { day: 'numeric', month: 'long', year: 'numeric' }; if (saat) { o.hour = '2-digit'; o.minute = '2-digit'; } return new Date(t).toLocaleString('tr-TR', o); }
function kume(ad) { var x = DO.duygu(ad); return x && x.kume; }
function duyguAdi(ad) { return el('span', { 'data-kume': kume(ad) }, [el('i', { class: 'nokta' }), ad]); }
// Pencere açıkken sayfanın geri kalanı erişilmez olduğundan bildirim pencerenin içinde verilir
function durum(m) { $('durum').textContent = m; clearTimeout(zaman); zaman = setTimeout(function () { $('durum').textContent = ''; }, 4500); }
function onay(soru, evetAd, evet, vazgec) {
  var v = el('button', { type: 'button', class: 'dugme', onclick: vazgec }, 'Vazgeç');
  return { kutu: el('div', { class: 'df-onay', role: 'group', 'aria-label': soru }, [el('p', {}, soru), el('button', { type: 'button', class: 'dugme df-evet', onclick: evet }, evetAd), v]), odak: function () { v.focus(); } };
}

/* Arama: liste uzayınca görünür; yazdıkça süzer */
function kucuk(s) { return String(s || '').toLocaleLowerCase('tr'); }
var ARA = {};
[['soz', 6, 'sözcük'], ['not', 4, 'not']].forEach(function (a) {
  var t = a[0], kutu = $(t + '-ara'), yok = $(t + '-yok');
  ARA[t] = { kutu: kutu, esik: a[1], ad: a[2] };
  function temizle() { kutu.value = ''; ciz(); kutu.focus(); }
  kutu.addEventListener('input', ciz);
  kutu.addEventListener('keydown', function (e) { if (e.key === 'Escape' && kutu.value) { e.preventDefault(); temizle(); } });
  yok.querySelector('button').addEventListener('click', temizle);
});
// hepsi: bütün kayıtlar, metin(x): aranacak yazı → süzülmüş liste; arama kutusu ve boş sonuç bildirimi de ayarlanır
function suz(t, hepsi, metin) {
  var a = ARA[t], kap = $(t + '-ara-kap'), q;
  if (hepsi.length < a.esik && !a.kutu.value) { kap.hidden = true; $(t + '-yok').hidden = true; return hepsi; }
  kap.hidden = false; q = kucuk(a.kutu.value.trim());
  var l = q ? hepsi.filter(function (x) { return kucuk(metin(x)).indexOf(q) >= 0; }) : hepsi;
  $(t + '-say').textContent = q && l.length ? hepsi.length + ' ' + a.ad + ' içinden ' + l.length + ' tanesi gösteriliyor.' : '';
  $(t + '-yok').hidden = !q || l.length > 0; $(t + '-yok').firstChild.textContent = '“' + a.kutu.value.trim() + '” ile eşleşen ' + a.ad + ' yok.';
  return l;
}

/* Sekmeler */
function sekme(ad, odak) {
  if (SEK.indexOf(ad) < 0) ad = SEK[0];
  SEK.forEach(function (s) { var a = s === ad; $('s-' + s).setAttribute('aria-selected', a); $('s-' + s).tabIndex = a ? 0 : -1; $('p-' + s).hidden = !a; });
  $('govde').scrollTop = 0; $('durum').textContent = ''; if (odak) $('s-' + ad).focus();
}
SEK.forEach(function (s, i) {
  $('s-' + s).addEventListener('click', function () { sekme(s); });
  $('s-' + s).addEventListener('keydown', function (e) {
    var n = { ArrowRight: i + 1, ArrowLeft: i + 2, Home: 0, End: 2 }[e.key]; if (n == null) return;
    e.preventDefault(); sekme(SEK[n % 3], true);
  });
});

/* Sözcükler */
function secenekler(sec) {
  Object.keys(DO.kumeler).forEach(function (k) {
    sec.append(el('optgroup', { label: DO.kumeler[k] }, DO.duygular.filter(function (x) { return x.kume === k; }).map(function (x) { return el('option', { value: x.ad }, x.ad); })));
  });
}
secenekler($('sozcuk')); secenekler($('not-duygu'));

function sozSatiri(x, i) {
  var bilgi = DO.duygu(x.word), id = 'df-tanim-' + i, acik = acikSoz === x.word;
  var alt = [bilgi && DO.kumeler[bilgi.kume], x.time && tarih(x.time)].filter(Boolean).join(' · ');
  var tanim = el('div', { class: 'df-tanim', id: id, hidden: !acik }, bilgi ? [el('p', {}, bilgi.tanim), el('dl', {}, [
    el('dt', {}, 'Örnek'), el('dd', {}, bilgi.ornek), el('dt', {}, 'Benzer'), el('dd', {}, bilgi.benzer), el('dt', {}, 'Karşıt'), el('dd', {}, bilgi.karsit)])]
    : el('p', {}, 'Bu sözcüğün açıklaması sözlükte yok.'));
  var ac = el('button', { type: 'button', class: 'df-soz', 'aria-expanded': String(acik), 'aria-controls': id, 'data-kume': bilgi && bilgi.kume, onclick: function () {
    var a = tanim.hidden; DO.$$('.df-tanim', d).forEach(function (t) { t.hidden = true; }); DO.$$('.df-soz', d).forEach(function (t) { t.setAttribute('aria-expanded', 'false'); });
    tanim.hidden = !a; ac.setAttribute('aria-expanded', String(a)); acikSoz = a ? x.word : '';
  } }, [el('i', { class: 'nokta' }), el('span', {}, [el('b', {}, x.word), el('span', { class: 'soluk kucuk' }, alt)]), DO.ikon('chevron-down')]);
  var sil = el('button', { type: 'button', class: 'dugme sade df-kare df-sil', 'aria-label': x.word + ' sözcüğünü sil', onclick: function () {
    var o = onay('“' + x.word + '” defterinden silinsin mi?', 'Sözcüğü sil', function () {
      D.cikar(x.word); durum('“' + x.word + '” defterinden silindi.');
      var s = DO.$$('.df-satir .df-sil', $('sozler')); (s[Math.min(i, s.length - 1)] || (ARA.soz.kutu.value ? ARA.soz.kutu : $('sozcuk'))).focus();
    }, function () { o.kutu.replaceWith(satir); sil.focus(); });
    satir.replaceWith(o.kutu); o.odak();
  } }, DO.ikon('trash-2')), satir = el('div', { class: 'df-satir' }, [ac, sil]);
  return el('li', {}, [satir, tanim]);
}
function temizleDugmesi(odak) {
  var b = el('button', { type: 'button', class: 'dugme sade', onclick: function () {
    var o = onay('Defterindeki bütün sözcükler silinsin mi? Notların kalır.', 'Sözcükleri sil', function () { D.kelimeleriTemizle(); durum('Bütün sözcükler silindi.'); $('sozcuk').focus(); }, function () { temizleDugmesi(true); });
    $('temizle').replaceChildren(o.kutu); o.odak();
  } }, 'Tüm sözcükleri temizle');
  $('temizle').replaceChildren(b); if (odak) b.focus();
}
$('ekle').addEventListener('submit', function (e) {
  e.preventDefault(); var w = $('sozcuk').value;
  if (!w) { durum('Önce listeden bir sözcük seç.'); $('sozcuk').focus(); return; }
  if (D.var(w)) { durum('“' + w + '” zaten defterinde.'); return; }
  D.ekle(w, 'elle');
  if (!D.var(w)) { durum('Tarayıcı sözcüğü saklayamadı.'); return; }
  $('sozcuk').value = ''; durum('“' + w + '” defterine eklendi.');
});

/* Notlar */
function sayi() { $('not-sayi').textContent = $('not').value.length + ' / 2000 karakter'; }
$('not').addEventListener('input', sayi); sayi();
$('not-yaz').addEventListener('submit', function (e) {
  e.preventDefault(); var m = $('not').value.trim(), once = D.notlar().length;
  if (!m) { durum('Kaydetmeden önce kısa bir not yazabilirsin.'); $('not').focus(); return; }
  $('yardim').hidden = !(DO.tara && DO.tara(m));
  var kalici = D.notEkle(m, $('not-duygu').value);
  if (D.notlar().length === once) { durum('Tarayıcı notu saklayamadı. Yazdığın metin kutuda duruyor.'); return; }
  $('not').value = ''; $('not-duygu').value = ''; sayi();
  durum(kalici ? 'Notun defterine kaydedildi.' : 'Notun eklendi, ama tarayıcı saklamaya izin vermediği için sayfa kapanınca silinir.');
});
function notSatiri(n, i) {
  var li = el('li'), ust = el('div', { class: 'df-not-ust' }), sil = el('button', { type: 'button', class: 'dugme sade df-kare df-sil', 'aria-label': tarih(n.time, true) + ' tarihli notu sil', onclick: function () {
    var o = onay('Bu not silinsin mi?', 'Notu sil', function () {
      D.notSil(n.id); durum('Not silindi.'); var s = DO.$$('.df-not-ust .df-sil', $('notlar')); (s[Math.min(i, s.length - 1)] || (ARA.not.kutu.value ? ARA.not.kutu : $('not'))).focus();
    }, function () { o.kutu.replaceWith(ust); sil.focus(); });
    ust.replaceWith(o.kutu); o.odak();
  } }, DO.ikon('trash-2'));
  ust.append(el('span', { class: 'soluk kucuk' }, tarih(n.time, true)));
  if (n.mood) { var e = duyguAdi(n.mood); e.className = 'etiket'; ust.append(e); }
  ust.append(sil); li.append(ust, el('p', { class: 'df-metin' }, n.text)); return li;
}

/* Özet: bütün metinler tek yerde üretilir; ekran, kopya ve baskı aynısını kullanır */
function ozet() {
  var k = D.kelimeler(), n = D.notlar(), h = D.haftalik(), hk = h.kelimeler, hn = h.notlar, say = {}, p = [], m = [];
  hk.forEach(function (x) { say[x.word] = (say[x.word] || 0) + 1; }); hn.forEach(function (x) { if (x.mood) say[x.mood] = (say[x.mood] || 0) + 1; });
  var sira = Object.keys(say).sort(function (a, b) { return say[b] - say[a]; }), one = sira.length && say[sira[0]] > 1 ? sira[0] : '';
  if (k.length) p.push(k.length + ' duygu sözcüğü biriktirdin' + (hk.length ? ' (bu hafta ' + hk.length + ')' : ''));
  if (n.length) p.push(n.length + ' kişisel not yazdın' + (hn.length ? ' (bu hafta ' + hn.length + ')' : ''));
  var bos = !hk.length && !hn.length;
  if (!bos) {
    if (hk.length) m.push('Bu hafta ' + hk.length + ' farklı duygu sözcüğü ekledin: ' + hk.slice(0, 6).map(function (x) { return x.word; }).join(', ') + (hk.length > 6 ? ' ve ' + (hk.length - 6) + ' sözcük daha' : '') + '.');
    if (one) m.push('“' + one + '” bu hafta defterinde öne çıkıyor. Bu sözcüğü bir metinde veya günlükte yeniden görmek istemen normal.');
    else if (hk.length) m.push('En son “' + hk[0].word + '” sözcüğünü ekledin. Bu sözcüğü bir metinde veya günlükte yeniden görmek istemen normal.');
    if (hn.length) m.push(hn.length + ' kişisel not yazdın. Yazmak, duyguyu biraz dışarı bırakmana yardımcı olabilir.');
    if (sira.length > 1) m.push('Aynı haftada birden fazla duygu görünebilir; tek bir “doğru his” yoktur.');
    m.push('İstersen bu hafta tek bir küçük adım seç: bir sözcük eklemek, kısa bir not yazmak veya aynı duyguyla yeni bir metin okumak.');
  }
  return { k: k, n: n, h: h, maddeler: m,
    metin: p.length ? p.join(', ') + '. Kendine zaman ayırman değerli bir adım.' : 'Deftere sözcük veya not ekledikçe burada kısa bir özet görünecek.',
    giris: bos ? 'Bu hafta deftere bir şey eklemedin; bu da olur. İstersen kısa bir öykü okuyup bir duygu sözcüğü ekleyebilir veya birkaç cümlelik not yazabilirsin.' : 'Bu haftaki keşfine küçük bir bakış. Yargı yok, yalnızca hatırlatma.' };
}
// Yalnızca kayıt bulunan günler yazılır; boş gün gösterilmez
function gunler(h) {
  var g = {}, bugun = new Date().setHours(0, 0, 0, 0), dun = new Date(bugun); dun.setDate(dun.getDate() - 1);
  function gun(t) { var x = new Date(t).setHours(0, 0, 0, 0); return g[x] || (g[x] = { k: [], n: 0 }); }
  h.kelimeler.forEach(function (x) { gun(x.time).k.push(x.word); }); h.notlar.forEach(function (x) { gun(x.time).n++; });
  return Object.keys(g).map(Number).sort(function (a, b) { return b - a; }).map(function (t) {
    var ad = t === bugun ? 'Bugün' : t === +dun ? 'Dün' : new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
    return el('li', {}, [el('span', { class: 'soluk' }, ad), el('div', {}, g[t].k.map(duyguAdi).concat(g[t].n ? el('span', {}, g[t].n + ' not') : []))]);
  });
}
function maddele(a) { return a.map(function (x) { return el('li', {}, x); }); }

function basim(o) {
  var b = [el('h1', {}, 'Duygu defterim'), el('p', { class: 'soluk' }, tarih(Date.now())), el('h2', {}, 'Özet'), el('p', {}, o.metin),
    el('h2', {}, 'Haftalık hatırlatma'), el('p', {}, o.giris)];
  if (o.maddeler.length) b.push(el('ul', {}, maddele(o.maddeler)));
  b.push(el('p', {}, DESTEK), el('h2', {}, 'Sözcüklerim'));
  b.push(o.k.length ? el('table', {}, [el('thead', {}, el('tr', {}, ['Sözcük', 'Anlamı', 'Eklendiği gün'].map(function (x) { return el('th', { scope: 'col' }, x); }))),
    el('tbody', {}, o.k.map(function (x) { var y = DO.duygu(x.word); return el('tr', {}, [el('td', {}, el('b', {}, x.word)), el('td', {}, y ? y.tanim : ''), el('td', {}, tarih(x.time))]); }))]) : el('p', {}, 'Henüz sözcük yok.'));
  b.push(el('h2', {}, 'Notlarım'));
  if (!o.n.length) b.push(el('p', {}, 'Henüz not yok.'));
  o.n.forEach(function (x) { b.push(el('div', { class: 'df-b-not' }, [el('p', { class: 'soluk' }, tarih(x.time, true) + (x.mood ? ' · ' + x.mood : '')), el('p', { class: 'df-metin' }, x.text)])); });
  $('basim').replaceChildren.apply($('basim'), b);
}

function ciz() {
  var o = ozet();
  $('sayac').textContent = o.k.length + ' sözcük · ' + o.n.length + ' not' + (o.h.kelimeler.length ? ' · bu hafta ' + o.h.kelimeler.length + ' yeni sözcük' : '');
  var gk = suz('soz', o.k, function (x) { var y = DO.duygu(x.word); return x.word + ' ' + (y ? DO.kumeler[y.kume] + ' ' + y.benzer : ''); });
  $('sozler').replaceChildren.apply($('sozler'), gk.map(sozSatiri)); $('soz-bos').hidden = o.k.length > 0;
  $('temizle').hidden = !o.k.length; temizleDugmesi();
  DO.$$('option', $('sozcuk')).forEach(function (s) { if (!s.value) return; var v = o.k.some(function (x) { return x.word === s.value; }); s.disabled = v; s.textContent = s.value + (v ? ' (defterinde)' : ''); });
  var gn = suz('not', o.n, function (x) { return x.text + ' ' + x.mood; });
  $('notlar').replaceChildren.apply($('notlar'), gn.map(notSatiri)); $('not-bos').hidden = o.n.length > 0;
  $('ozet').textContent = o.metin; $('hafta-giris').textContent = o.giris; $('hafta-liste').replaceChildren.apply($('hafta-liste'), maddele(o.maddeler)); $('hafta-liste').hidden = !o.maddeler.length;
  var g = gunler(o.h); $('gunler').replaceChildren.apply($('gunler'), g); $('gunler-kap').hidden = !g.length;
  basim(o);
}
D.on(ciz); ciz();

/* Aç / kapat */
document.addEventListener('defter-ac', function (e) {
  if (!d.open) { acan = document.activeElement; acikSoz = ''; ARA.soz.kutu.value = ARA.not.kutu.value = ''; ciz(); var kok = document.documentElement;
    kok.style.setProperty('--df-cubuk', window.innerWidth - kok.clientWidth + 'px'); kok.classList.add('df-kilit'); d.showModal(); }
  sekme(e.detail, true);
});
d.addEventListener('close', function () {
  if (d.open) return; // yazdırma sırasında kapanıp yeniden açıldı
  document.documentElement.classList.remove('df-kilit'); $('durum').textContent = '';
  if (acan && acan.isConnected && acan !== document.body) acan.focus({ preventScroll: true }); acan = null;
});
$('kapat').addEventListener('click', function () { d.close(); });
var basildi = false; // metin seçerken dışarı taşan sürükleme pencereyi kapatmasın
d.addEventListener('pointerdown', function (e) { basildi = e.target === d; });
d.addEventListener('click', function (e) { if (basildi && e.target === d) d.close(); });

/* Kopyala */
$('kopyala').addEventListener('click', function () {
  var o = ozet(), metin = [o.giris].concat(o.maddeler.map(function (x) { return '• ' + x; }), DESTEK).join('\n');
  function tamam() { durum('Haftalık hatırlatma kopyalandı.'); }
  function eski() {
    var t = el('textarea', { class: 'gizli-metin', 'aria-hidden': 'true' }), ok = false; t.value = metin; d.append(t); t.select();
    try { ok = document.execCommand('copy'); } catch (e) { } t.remove(); $('kopyala').focus();
    if (ok) tamam(); else durum('Tarayıcı kopyalamaya izin vermedi.');
  }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(metin).then(tamam, eski); else eski();
});

/* İndir: defterin tamamı düz metin dosyası olarak */
$('indir').addEventListener('click', function () {
  var o = ozet(), s = ['Duygu defterim', tarih(Date.now()), '', 'ÖZET', o.metin, '', 'HAFTALIK HATIRLATMA', o.giris].concat(o.maddeler.map(function (x) { return '• ' + x; }), DESTEK, '', 'SÖZCÜKLERİM');
  if (!o.k.length) s.push('Henüz sözcük yok.');
  o.k.forEach(function (x) { var y = DO.duygu(x.word); s.push('• ' + x.word + (y ? ': ' + y.tanim : '') + (x.time ? ' (' + tarih(x.time) + ')' : '')); });
  s.push('', 'NOTLARIM'); if (!o.n.length) s.push('Henüz not yok.');
  o.n.forEach(function (x) { s.push(tarih(x.time, true) + (x.mood ? ' · ' + x.mood : ''), x.text, ''); });
  try {
    var u = URL.createObjectURL(new Blob(['\ufeff' + s.join('\r\n')], { type: 'text/plain;charset=utf-8' })), a = el('a', { href: u, download: 'duygu-defterim.txt', hidden: true });
    d.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); durum('Defterin metin dosyası olarak indirildi.');
  } catch (e) { durum('Tarayıcı dosya indirmeye izin vermedi. Yazdırmayı deneyebilirsin.'); }
});

/* Yazdır: modal pencere sayfalara bölünemediği için basım boyunca olağan akışta açılır */
$('yazdir').addEventListener('click', function () {
  var kay = $('govde').scrollTop, sayfa = window.scrollY, bitti = false, b = document.body;
  function bitir() {
    if (bitti) return; bitti = true;
    window.removeEventListener('afterprint', bitir); document.removeEventListener('pointerdown', bitir, true); document.removeEventListener('keydown', bitir, true);
    b.classList.remove('yazdir-defter'); d.close(); d.showModal(); $('govde').scrollTop = kay; $('yazdir').focus({ preventScroll: true });
    window.scrollTo({ top: sayfa, behavior: 'instant' }); // d.show() odağı sayfayı kaydırır
  }
  ciz(); b.classList.add('yazdir-defter'); d.close(); d.show();
  window.addEventListener('afterprint', bitir); document.addEventListener('pointerdown', bitir, true); document.addEventListener('keydown', bitir, true);
  window.print();
});
