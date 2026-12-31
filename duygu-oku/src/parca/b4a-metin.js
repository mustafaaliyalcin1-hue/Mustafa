// Hikâye Yolu örneği: sahne → üç yol → sahneye dönüş. Hiçbir şey kaydedilmez.
var kok = DO.$('#hikaye-yolu'); if (!kok) return;
var secim = DO.$('.hy-secim', kok), son = DO.$('.hy-son', kok), hepsi = DO.$('.hy-hepsi', kok);
var durum = DO.$('.hy-durum', kok), EK = { 1: '’ini', 2: '’sini' };
var sonuclar = DO.$$('.hy-sonuc', kok), yollar = DO.$$('[data-yol]', kok), gorulen = {}, simdiki = null;
function goster(no) {
  secim.hidden = !!no; son.hidden = !no;
  sonuclar.forEach(function (s) { s.hidden = s.dataset.sonuc !== no; });
}
yollar.forEach(function (d) {
  d.addEventListener('click', function () {
    simdiki = d; gorulen[d.dataset.yol] = true;
    DO.$('.hy-goruldu', d).hidden = false;
    d.dataset.goruldu = '';
    var n = Object.keys(gorulen).length, tam = n >= yollar.length;
    hepsi.hidden = !tam;
    if (durum) { durum.hidden = tam; durum.textContent = yollar.length + ' yoldan ' + n + (EK[n] || '’ini') + ' gördün. Öbür yollarda olay başka ilerliyor.'; }
    goster(d.dataset.yol);
    var bas = DO.$('.hy-sonuc:not([hidden]) .hy-secilen', kok); if (bas) bas.focus({ preventScroll: true });
    kok.scrollIntoView({ block: 'nearest' });
  });
});
function don() {
  goster(null); if (simdiki) simdiki.focus({ preventScroll: true });
  kok.scrollIntoView({ block: 'nearest' });
}
DO.$('#hy-don', kok).addEventListener('click', don);
// Esc: açık yoldan sahneye dön (yalnızca odak kartın içindeyken)
kok.addEventListener('keydown', function (e) { if (e.key === 'Escape' && secim.hidden) { e.stopPropagation(); don(); } });
goster(null);
