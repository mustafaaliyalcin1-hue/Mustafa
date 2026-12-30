var kutu = DO.$('#kapak-tanim'), sozler = DO.$$('.kapak-oyku button');
if (!kutu || !sozler.length) return;
function tanim(d) {
  return [
    DO.el('p', { class: 'kapak-tanim-ad' }, [
      DO.el('span', { class: 'nokta', 'aria-hidden': 'true' }),
      DO.el('span', {}, d.ad), DO.el('span', { class: 'soluk kucuk' }, 'Küme: ' + DO.kumeler[d.kume])]),
    DO.el('p', {}, d.tanim),
    DO.el('p', { class: 'soluk' }, 'Örnek: ' + d.ornek)];
}
function ac(b, ilk) {
  var d = DO.duygu(b.dataset.duygu);
  if (!d || b.getAttribute('aria-pressed') === 'true') return;
  sozler.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
  kutu.dataset.kume = d.kume;
  kutu.replaceChildren.apply(kutu, tanim(d));
  // Yeni tanım kısa bir geçişle belirir; ilk açılışta gerek yok
  kutu.classList.remove('kapak-tanim-yeni');
  if (!ilk) { void kutu.offsetWidth; kutu.classList.add('kapak-tanim-yeni'); }
}
sozler.forEach(function (b) {
  var d = DO.duygu(b.dataset.duygu);
  if (!d) return;
  b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-controls', 'kapak-tanim');
  b.addEventListener('click', function () { ac(b); });
  b.addEventListener('focus', function () { ac(b); });
  // Görünmeyen kopya: kartın yüksekliğini en uzun tanıma sabitler, yazdırmada iki tanım da çıkar
  kutu.parentNode.append(DO.el('div', { class: 'kapak-tanim-golge', 'data-kume': d.kume, 'aria-hidden': 'true' }, tanim(d)));
});
ac(sozler[0], true);
