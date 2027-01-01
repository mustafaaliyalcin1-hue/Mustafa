var ozet = DO.$('#rk-ozet'), dugmeler = DO.$$('#riskler .rk-dugme'), secili = null;
// Tablolar telefonda kart olarak dizilir (css): sütun adları hücrelere yazılır, tablo rolleri korunur
DO.$$('#takvim .tk-tablo, #riskler .rk-tablo').forEach(function (t) {
  var bas = DO.$$('thead th', t).map(function (h) { return h.textContent; });
  t.classList.add('b7-kart'); t.setAttribute('role', 'table');
  DO.$$('thead,tbody,tfoot', t).forEach(function (g) { g.setAttribute('role', 'rowgroup'); });
  DO.$$('tr', t).forEach(function (tr) {
    var i = 0, govde = tr.parentNode.tagName === 'TBODY'; tr.setAttribute('role', 'row');
    Array.from(tr.children).forEach(function (h) {
      var n = h.colSpan || 1;
      h.setAttribute('role', h.tagName === 'TD' ? 'cell' : h.scope === 'row' ? 'rowheader' : 'columnheader');
      if (n > 1) h.setAttribute('aria-colspan', n); else if (govde && bas[i]) h.dataset.b = bas[i];
      i += n;
    });
  });
});
// Kaydırma kutusu yalnızca gerçekten yana kayıyorsa sekme durağıdır
var kutular = DO.$$('#takvim .tablo, #riskler .tablo');
function kutuAyar() { kutular.forEach(function (k) { if (k.scrollWidth > k.clientWidth + 1) k.tabIndex = 0; else if (k.clientWidth) k.removeAttribute('tabindex'); }); }
kutuAyar(); addEventListener('resize', kutuAyar);
if (!ozet) return;
function sec(no) {
  secili = secili === no ? null : no; // ikinci dokunuş seçimi kaldırır
  var satir = secili && DO.$('#risk-' + secili);
  dugmeler.forEach(function (d) { d.setAttribute('aria-pressed', String(!!satir && d.dataset.risk === secili)); });
  DO.$$('#riskler .rk-tablo tbody tr').forEach(function (s) { s.classList.toggle('secili', s === satir); });
  ozet.replaceChildren();
  if (!satir) { secili = null; return; }
  var h = satir.children;
  ozet.append(DO.el('strong', {}, secili + '. ' + h[1].textContent), DO.el('p', {}, 'Etkisi: ' + h[2].textContent),
    DO.el('p', {}, 'Önlem: ' + h[3].textContent), DO.el('p', {}, 'Olasılık / etki (öneri): ' + h[4].textContent),
    DO.el('div', { class: 'rk-islem' }, [
      DO.el('a', { href: '#risk-' + secili, onclick: function (e) { e.preventDefault(); satir.tabIndex = -1; satir.focus({ preventScroll: true }); satir.scrollIntoView({ block: 'center' }); } }, [DO.ikon('arrow-down'), 'Tablodaki satıra git']),
      DO.el('button', { type: 'button', class: 'dugme sade', onclick: kapat }, [DO.ikon('x'), 'Kapat'])]));
  if (ozet.scrollIntoView) ozet.scrollIntoView({ block: 'nearest' });
}
function kapat() { var d = DO.$('#riskler .rk-dugme[aria-pressed=true]'); if (!secili) return; sec(secili); if (d) d.focus(); }
dugmeler.forEach(function (d) { d.addEventListener('click', function () { sec(d.dataset.risk); }); });
var bolum = DO.$('#riskler');
if (bolum) bolum.addEventListener('keydown', function (e) { if (e.key === 'Escape' && secili && e.target.closest('.rk-sekil, #rk-ozet')) { e.preventDefault(); kapat(); } });
