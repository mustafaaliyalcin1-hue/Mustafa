var ozet = DO.$('#rk-ozet'), dugmeler = DO.$$('#riskler .rk-dugme'), secili = null;
if (!ozet) return;
function sec(no) {
  secili = secili === no ? null : no; // ikinci dokunuş seçimi kaldırır
  dugmeler.forEach(function (d) { d.setAttribute('aria-pressed', String(d.dataset.risk === secili)); });
  DO.$$('#riskler .rk-tablo tbody tr').forEach(function (s) { s.classList.toggle('secili', s.id === 'risk-' + secili); });
  ozet.replaceChildren();
  if (!secili) return;
  var h = DO.$('#risk-' + secili).children;
  ozet.append(DO.el('strong', {}, secili + '. ' + h[1].textContent), DO.el('p', {}, 'Etkisi: ' + h[2].textContent),
    DO.el('p', {}, 'Önlem: ' + h[3].textContent), DO.el('a', { href: '#risk-' + secili }, 'Tablodaki satıra git'));
}
dugmeler.forEach(function (d) { d.addEventListener('click', function () { sec(d.dataset.risk); }); });
