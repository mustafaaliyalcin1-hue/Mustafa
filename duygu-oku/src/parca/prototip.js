var kok = DO.$('#oturum-uygulama'); if (!kok) return;
var O = DO.oturum, neden = DO.$('#pr-neden'), geri = DO.$('#pr-geri'), ileri = DO.$('#pr-ileri'), ileriAd = DO.$('#pr-ileri-ad'),
  ok = DO.$('.pr-ok', kok), don = DO.$('.pr-don', kok), karsila = DO.$('#pr-karsila'), adimlar = DO.$$('.adim[data-adim]', kok), dugmeler = DO.$$('[data-git]', kok),
  onceki = null, onay = false;

// Şu an gidilebilecek en ileri adım
function sinir(d) { return !d.duygu ? 0 : !d.hikaye ? 1 : 5; }
function engel(d) {
  if (d.adim === 0 && !d.duygu) return 'Devam etmek için sana yakın gelen bir duygu seç.';
  if (d.adim === 1 && !d.hikaye) return 'Devam etmek için okumak istediğin öyküyü seç.';
  return '';
}
function yaziVar(d) { return Object.keys(d.cevaplar || {}).length > 0 || Object.keys(d.gunluk || {}).some(function (k) { return String(d.gunluk[k] || '').trim(); }); }
// Aynı uyarı yeniden istenirse ekran okuyucu bir daha okusun diye metin boşaltılıp yeniden yazılır
function mesaj(m, vurgu) {
  if (neden.textContent !== m) neden.textContent = m;
  else if (vurgu && m) { neden.textContent = ''; setTimeout(function () { if (!neden.textContent) neden.textContent = m; }, 60); }
  neden.classList.toggle('vurgu', !!vurgu);
}
function vazgec() { if (!onay) return; onay = false; mesaj(''); ileriAd.textContent = 'Yeniden başla'; }

function ciz(d) {
  var s = sinir(d), a = d.adim, e;
  if (a > s) { O.git(s); return; }
  var degisti = onceki !== null && onceki !== a;
  onay = false;
  adimlar.forEach(function (x) { x.hidden = +x.dataset.adim !== a; });
  dugmeler.forEach(function (b) {
    var i = +b.dataset.git; b.disabled = i > s; b.parentNode.classList.toggle('gecti', i < a);
    if (i === a) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    DO.$('.pr-durum', b).textContent = i < a ? ', tamamlandı' : i > s ? ', kilitli' : '';
    b.title = i > s ? (s ? 'Önce bir öykü seç' : 'Önce bir duygu seç') : '';
  });
  karsila.hidden = a !== 0;
  geri.style.visibility = a ? '' : 'hidden';
  e = engel(d); mesaj(e);
  if (e) ileri.setAttribute('aria-disabled', 'true'); else ileri.removeAttribute('aria-disabled');
  ileriAd.textContent = a === 5 ? 'Yeniden başla' : 'Devam et'; ok.hidden = a === 5; if (don) don.hidden = a !== 5;
  onceki = a;
  if (degisti) {
    var h = DO.$('.adim[data-adim="' + a + '"] .adim-baslik', kok);
    if (h) h.focus({ preventScroll: true });
    kok.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
}

ileri.addEventListener('click', function () {
  var d = O.al(), e = engel(d);
  if (e) { mesaj(e, true); return; }
  if (d.adim < 5) { O.git(d.adim + 1); return; }
  if (yaziVar(d) && !onay) { onay = true; mesaj('Bu oturumda yazdıkların silinecek. Emin misin?', true); ileriAd.textContent = 'Evet, yeniden başla'; return; }
  O.sifirla();
});
geri.addEventListener('click', function () { O.git(O.al().adim - 1); });
dugmeler.forEach(function (b) { b.addEventListener('click', function () { var i = +b.dataset.git; if (i !== O.al().adim) O.git(i); }); });
// Yeniden başlama onayı: Esc ya da düğmeden ayrılmak vazgeçmek demektir
ileri.addEventListener('keydown', function (e) { if (e.key === 'Escape' && onay) { e.stopPropagation(); vazgec(); } });
ileri.addEventListener('blur', vazgec);
// Adım çubuğunda ok tuşları: açık adımlar arasında gezinir
DO.$('.pr-ilerleme', kok).addEventListener('keydown', function (e) {
  var acik = dugmeler.filter(function (b) { return !b.disabled; }), i = acik.indexOf(document.activeElement), n;
  if (i < 0) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = i + 1; else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = i - 1;
  else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = acik.length - 1; else return;
  e.preventDefault(); acik[Math.max(0, Math.min(acik.length - 1, n))].focus();
});
DO.$('#pr-defter').addEventListener('click', function () { DO.defter.ac(); });
O.on(ciz); ciz(O.al());
