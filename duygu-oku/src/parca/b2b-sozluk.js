var kok = DO.$('#b2b-sozluk'); if (!kok) return;
var ara = DO.$('#b2b-ara'), liste = DO.$('#b2b-liste'), kumeKutu = DO.$('#b2b-kumeler'), sayi = DO.$('#b2b-sayi'), bos = DO.$('#b2b-bos');
var kume = '', acik = null, ilk = null;

// Türkçe harf ve büyük/küçük duyarsız: "OFKE", "ÖFKE", "öfke" → " ofke"
function duz(s) {
  return ' ' + s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}
function kucuk(s) { return s.toLocaleLowerCase('tr'); }

// Benzer/karşıt içinde sözlükte de bulunan sözcükler, o girdiye götüren düğme olur (metin aynı kalır)
function baglar(metin, kendi) {
  return metin.split(/(,\s*)/).map(function (parca) {
    var hedef = DO.duygular.find(function (x) { return x.ad !== kendi && kucuk(x.ad) === kucuk(parca.trim()); });
    return hedef ? DO.el('button', { type: 'button', class: 'b2b-git', 'data-git': hedef.ad, 'aria-label': parca.trim() + ': sözlükte aç' }, parca) : parca;
  });
}

var sirali = DO.duygular.slice().sort(function (a, b) { return a.ad.localeCompare(b.ad, 'tr'); });
var girdiler = sirali.map(function (d, i) {
  var id = 'b2b-a' + i, neden = DO.el('small', { hidden: true });
  var isaret = DO.el('span', { hidden: true }, [DO.ikon('bookmark-check'), DO.el('span', { class: 'gizli-metin' }, 'Defterinde var')]);
  var ok = DO.ikon('chevron-down'); ok.classList.add('b2b-ok');
  var dugme = DO.el('button', { type: 'button', class: 'b2b-sozcuk', 'data-kume': d.kume, 'aria-expanded': 'false', 'aria-controls': id },
    [DO.el('span', { class: 'nokta', 'aria-hidden': 'true' }), DO.el('span', { class: 'b2b-ad' }, [d.ad, neden]), isaret, ok]);
  var durum = DO.el('span', { class: 'kucuk' }, 'Defterinde var');
  var defter = DO.el('button', { type: 'button' });
  var ayrinti = DO.el('div', { class: 'b2b-ayrinti', id: id, role: 'group', 'aria-label': d.ad, hidden: true }, [
    DO.el('p', { class: 'b2b-isim' }, d.ad),
    DO.el('p', {}, d.tanim),
    DO.el('dl', {}, [
      DO.el('dt', {}, 'Örnek'), DO.el('dd', {}, d.ornek),
      DO.el('dt', {}, 'Benzer'), DO.el('dd', {}, baglar(d.benzer, d.ad)),
      DO.el('dt', {}, 'Karşıt'), DO.el('dd', {}, baglar(d.karsit, d.ad)),
      DO.el('dt', {}, 'Küme'), DO.el('dd', { 'data-kume': d.kume }, [DO.el('span', { class: 'nokta', 'aria-hidden': 'true' }), DO.kumeler[d.kume]])
    ]),
    DO.el('div', { class: 'b2b-defter' }, [defter, durum])
  ]);
  var g = { d: d, li: DO.el('li', {}, [dugme, ayrinti]), dugme: dugme, ayrinti: ayrinti, neden: neden, isaret: isaret, durum: durum, defter: defter,
    alan: { ad: duz(d.ad), benzer: duz(d.benzer), karsit: duz(d.karsit), tanim: duz(d.tanim + ' ' + d.kisa), ornek: duz(d.ornek) } };
  dugme.addEventListener('click', function () { ac(acik === g ? null : g, dugme); });
  defter.addEventListener('click', function () {
    if (DO.defter.var(d.ad)) { DO.defter.cikar(d.ad); DO.bildir('“' + d.ad + '” defterinden çıkarıldı.'); }
    else { DO.defter.ekle(d.ad, 'sözlük'); DO.bildir('“' + d.ad + '” defterine eklendi.'); }
  });
  liste.append(g.li);
  return g;
});

// Aynı anda tek ayrıntı açık. Üstteki kapanınca dokunulan sözcük ekranda yerinde kalsın.
function ac(g, sabit) {
  var once = sabit && sabit.getBoundingClientRect().top;
  if (acik) { acik.ayrinti.hidden = true; acik.dugme.setAttribute('aria-expanded', 'false'); }
  acik = g;
  if (g) { g.ayrinti.hidden = false; g.dugme.setAttribute('aria-expanded', 'true'); }
  if (sabit) { var fark = sabit.getBoundingClientRect().top - once; if (Math.abs(fark) > 1) window.scrollBy({ top: fark, behavior: 'instant' }); }
  // Açılan ayrıntı ekranın altında kalmasın; sözcüğün kendisi her durumda görünür kalsın
  if (g) {
    var ust = g.dugme.getBoundingClientRect().top - 88, alt = g.ayrinti.getBoundingClientRect().bottom + 16 - window.innerHeight;
    if (ust < 0) window.scrollBy({ top: ust }); else if (alt > 0) window.scrollBy({ top: Math.min(alt, ust) });
  }
}
// Süzgeçte gizliyse süzgeci temizler, girdiyi açar ve odağı sözcüğe taşır
function git(g) {
  if (!g) return;
  if (g.li.hidden) { ara.value = ''; kumeSec(''); }
  g.dugme.focus({ preventScroll: true }); ac(g);
}
liste.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('.b2b-git'); if (!b) return;
  var ad = b.getAttribute('data-git'); git(girdiler.find(function (g) { return g.d.ad === ad; }));
});
// Esc açık ayrıntıyı kapatır, odak sözcüğüne döner
liste.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape' || !acik) return;
  var g = acik; e.preventDefault(); g.dugme.focus({ preventScroll: true }); ac(null, g.dugme);
});

function defterYenile() {
  girdiler.forEach(function (g) {
    var v = DO.defter.var(g.d.ad);
    g.isaret.hidden = !v; g.durum.hidden = !v;
    g.defter.className = v ? 'dugme ikincil' : 'dugme';
    g.defter.replaceChildren(v ? DO.ikon('bookmark-minus') : DO.ikon('bookmark-plus'), v ? 'Defterimden çıkar' : 'Defterime ekle');
  });
}

// Eşleşme sözcük başından aranır; ad önce, sonra benzer, karşıt, açıklama, örnek.
// Yalnızca noktalama boş arama sayılır; tek harf yalnızca adlarda aranır.
var SIRA = ['ad', 'benzer', 'karsit', 'tanim', 'ornek'];
function neden(g, yer) {
  if (yer === 'benzer') return 'Benzeri: ' + kucuk(g.d.benzer);
  if (yer === 'karsit') return 'Karşıtı: ' + kucuk(g.d.karsit);
  return yer === 'tanim' ? 'Açıklamasında geçiyor' : yer === 'ornek' ? 'Örneğinde geçiyor' : '';
}
function suz() {
  var q = duz(ara.value), arama = q.length > 1, uyan = [];
  girdiler.forEach(function (g, i) {
    var p = arama ? SIRA.findIndex(function (k) { return (k === 'ad' || q.length > 2) && g.alan[k].includes(q); }) : 0;
    var goster = p >= 0 && (!kume || g.d.kume === kume);
    g.li.hidden = !goster;
    if (!goster) { if (acik === g) ac(null); return; }
    var n = arama ? neden(g, SIRA[p]) : ''; g.neden.textContent = n; g.neden.hidden = !n;
    uyan.push({ g: g, p: p, i: i });
  });
  uyan.sort(function (a, b) { return a.p - b.p || a.i - b.i; }).forEach(function (x) { liste.append(x.g.li); });
  ilk = uyan.length ? uyan[0].g : null;
  var n = uyan.length, m = !n ? 'Sonuç yok' : !arama && !kume ? n + ' duygunun tamamı gösteriliyor' : n + ' duygu bulundu';
  if (sayi.textContent !== m) sayi.textContent = m;
  bos.hidden = n > 0; liste.hidden = !n;
}

[['', 'Tümü']].concat(Object.keys(DO.kumeler).map(function (k) { return [k, DO.kumeler[k]]; })).forEach(function (k) {
  kumeKutu.append(DO.el('button', { type: 'button', class: 'b2b-kume', 'data-kume': k[0] || null, 'data-deger': k[0], 'aria-pressed': String(!k[0]), onclick: function () { kumeSec(k[0]); } },
    [k[0] ? DO.el('span', { class: 'nokta', 'aria-hidden': 'true' }) : null, k[1],
      DO.el('span', { class: 'b2b-adet' }, [DO.el('span', { class: 'gizli-metin' }, ', '), String(DO.duygular.filter(function (d) { return !k[0] || d.kume === k[0]; }).length), DO.el('span', { class: 'gizli-metin' }, ' duygu')])]));
});
function kumeSec(k) {
  kume = k; DO.$$('button', kumeKutu).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-deger') === k)); }); suz();
}
ara.addEventListener('input', suz);
// Enter: ilk sonucu açar (telefonda klavyeyi de kapatır)
ara.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing && ilk && ara.value.trim()) { e.preventDefault(); git(ilk); } });
DO.$('#b2b-temizle').addEventListener('click', function () { ara.value = ''; kumeSec(''); ara.focus(); });
DO.defter.on(defterYenile);
defterYenile(); suz();

// Yazdırma tablosu ve şemadaki ana duygu değerleri aynı veriden gelir
var baski = DO.$('#b2b-baski');
if (baski) sirali.forEach(function (d) {
  baski.append(DO.el('tr', {}, [DO.el('th', { scope: 'row' }, d.ad)].concat([d.tanim, d.ornek, d.benzer, d.karsit].map(function (x) { return DO.el('td', {}, x); }))));
});
var degerler = DO.$('#b2b-degerler');
if (degerler) Object.keys(DO.kumeler).forEach(function (k) {
  var a = DO.duygular.filter(function (d) { return d.kume === k; }).map(function (d) { return kucuk(d.ad); });
  degerler.append(DO.el('li', {}, [DO.el('b', {}, DO.kumeler[k]), DO.buyuk(a.join(', '))]));
});
