var kutu = DO.$('#kapak-tanim'), sozler = DO.$$('.kapak-oyku button');
if (!kutu || !sozler.length) return;
function ac(b) {
  var d = DO.duygu(b.dataset.duygu);
  if (!d || b.getAttribute('aria-pressed') === 'true') return;
  sozler.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
  kutu.replaceChildren(
    DO.el('p', { class: 'kapak-tanim-ad' }, [
      DO.el('span', { class: 'nokta', 'data-kume': d.kume, 'aria-hidden': 'true' }),
      DO.el('span', {}, d.ad), DO.el('span', { class: 'soluk kucuk' }, 'Küme: ' + DO.kumeler[d.kume])]),
    DO.el('p', {}, d.tanim),
    DO.el('p', { class: 'soluk' }, 'Örnek: ' + d.ornek));
}
sozler.forEach(function (b) {
  b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-controls', 'kapak-tanim');
  b.addEventListener('click', function () { ac(b); });
  b.addEventListener('focus', function () { ac(b); });
});
ac(sozler[0]);
