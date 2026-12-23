var AN = 'duyguOkuEylem', kutular = DO.$$('#eylem [data-eylem]'), durum = DO.$('#ey-durum');
if (!kutular.length) return;
var kayit = DO.oku(AN, {});
if (!kayit || typeof kayit !== 'object' || Array.isArray(kayit)) kayit = {};
function yaz() { durum.textContent = kutular.length + ' eylemden tamamlanan: ' + kutular.filter(function (k) { return k.checked; }).length + '.'; }
kutular.forEach(function (k) {
  k.checked = kayit[k.dataset.eylem] === true;
  k.addEventListener('change', function () { kayit[k.dataset.eylem] = k.checked; DO.yaz(AN, kayit); yaz(); });
});
yaz();
