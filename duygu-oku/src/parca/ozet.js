var kok = DO.$('#oz-defter'); if (!kok) return;
var ILK = 6, hepsi = false, tum = DO.$('#oz-tum');
function kumesi(w) { var d = DO.duygu(w) || DO.duygu(DO.buyuk(w.toLocaleLowerCase('tr'))); return d ? d.kume : ''; }
function adli(k) { return DO.el('span', { class: 'oz-ad', 'data-kume': k || null }, [DO.el('span', { class: 'nokta', 'aria-hidden': 'true' }), DO.kumeler[k] || 'Diğer']); }
function tarih(t) {
  var d = new Date(t); if (!t || isNaN(d)) return null;
  var tam = d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }), b = new Date(); b.setHours(0, 0, 0, 0);
  var gun = Math.round((b - new Date(d).setHours(0, 0, 0, 0)) / 864e5); // bugün ve dün kısa yazılır, tam tarih ipucunda kalır
  return DO.el('time', { class: 'kucuk soluk', datetime: d.toISOString(), title: tam }, gun === 0 ? 'Bugün' : gun === 1 ? 'Dün' : tam);
}
function ciz() {
  var k = DO.defter.kelimeler().map(function (x) { var w = String(x.word); return { w: w, t: x.time, k: kumesi(w) }; }), dolu = k.length > 0;
  DO.$('#oz-toplam').textContent = k.length;
  DO.$('#oz-hafta').textContent = DO.defter.haftalik().kelimeler.length;
  DO.$('#oz-son').textContent = dolu ? k[0].w : 'Henüz yok'; DO.$('#oz-son').classList.toggle('oz-yok', !dolu);
  DO.$('#oz-bos').hidden = DO.$('#oz-git').hidden = dolu; DO.$('#oz-dolu').hidden = !dolu;
  var say = {}, enCok = 1; k.forEach(function (x) { say[x.k] = (say[x.k] || 0) + 1; enCok = Math.max(enCok, say[x.k]); });
  DO.$('#oz-dag').replaceChildren.apply(DO.$('#oz-dag'), Object.keys(DO.kumeler).concat('').filter(function (a) { return say[a]; }).map(function (a) {
    return DO.el('li', { 'data-kume': a || null }, [adli(a), DO.el('span', { class: 'oz-cubuk', 'aria-hidden': 'true' }, DO.el('i', { style: 'width:' + say[a] / enCok * 100 + '%' })), DO.el('span', { class: 'oz-adet' }, say[a] + ' sözcük')]);
  }));
  DO.$('#oz-diger').hidden = !say[''];
  DO.$('#oz-kayit').replaceChildren.apply(DO.$('#oz-kayit'), (hepsi ? k : k.slice(0, ILK)).map(function (x) {
    var a = adli(x.k); a.classList.add('kucuk'); return DO.el('li', {}, [DO.el('b', {}, x.w), a, tarih(x.t)]);
  }));
  tum.hidden = k.length <= ILK; tum.setAttribute('aria-expanded', hepsi);
  tum.textContent = hepsi ? 'Yalnızca son kayıtları göster' : 'Tüm kayıtları göster (' + k.length + ')';
}
tum.addEventListener('click', function () {
  hepsi = !hepsi; ciz();
  // Açılınca odak yeni görünen ilk kayda gider; kapanınca düğme ekranda kalır
  var yeni = hepsi && DO.$('#oz-kayit').children[ILK];
  if (yeni) { yeni.tabIndex = -1; yeni.focus({ preventScroll: true }); }
  else tum.scrollIntoView({ block: 'nearest' });
});
DO.$('#oz-ac').addEventListener('click', function () { DO.defter.ac('kelimeler'); });
DO.defter.on(ciz);
window.addEventListener('storage', ciz); // başka sekmede yapılan değişiklik
ciz();
