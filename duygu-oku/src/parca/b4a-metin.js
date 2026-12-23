// Hikâye Yolu örneği: sahne → üç yol → sahneye dönüş. Hiçbir şey kaydedilmez.
var kok = DO.$('#hikaye-yolu'); if (!kok) return;
var secim = DO.$('.hy-secim', kok), son = DO.$('.hy-son', kok), hepsi = DO.$('.hy-hepsi', kok);
var sonuclar = DO.$$('.hy-sonuc', kok), yollar = DO.$$('[data-yol]', kok), gorulen = {}, simdiki = null;
function goster(no) {
  secim.hidden = !!no; son.hidden = !no;
  sonuclar.forEach(function (s) { s.hidden = s.dataset.sonuc !== no; });
}
yollar.forEach(function (d) {
  d.addEventListener('click', function () {
    simdiki = d; gorulen[d.dataset.yol] = true;
    DO.$('.hy-goruldu', d).hidden = false;
    hepsi.hidden = Object.keys(gorulen).length < yollar.length;
    goster(d.dataset.yol);
    DO.$('.hy-sonuc:not([hidden]) .hy-secilen', kok).focus({ preventScroll: true });
    kok.scrollIntoView({ block: 'nearest' });
  });
});
DO.$('#hy-don', kok).addEventListener('click', function () {
  goster(null); if (simdiki) simdiki.focus({ preventScroll: true });
  kok.scrollIntoView({ block: 'nearest' });
});
goster(null);
