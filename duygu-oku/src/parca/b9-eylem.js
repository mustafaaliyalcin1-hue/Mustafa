var AN = 'duyguOkuEylem', kutular = DO.$$('#eylem [data-eylem]'), durum = DO.$('#ey-durum');
if (!kutular.length || !durum) return;
var kutu = DO.$('#ey-ilerleme'), dolgu = DO.$('#eylem .ey-cubuk i'), temizle = DO.$('#ey-temizle'), onceki = null;
function oku() { var k = DO.oku(AN, {}); return k && typeof k === 'object' && !Array.isArray(k) ? k : {}; }
function kaydet() { var k = {}; kutular.forEach(function (x) { if (x.checked) k[x.dataset.eylem] = true; }); return DO.yaz(AN, k); }
function uygula(k) { kutular.forEach(function (x) { x.checked = k[x.dataset.eylem] === true; }); yaz(); }
function yaz() {
  var n = kutular.filter(function (k) { return k.checked; }).length, t = kutular.length;
  var m = n === t ? t + ' eylemin hepsi tamamlandı.' : t + ' eylemden tamamlanan: ' + n + '.';
  if (durum.textContent !== m) durum.textContent = m;
  if (dolgu) dolgu.style.width = (100 * n / t) + '%';
  if (temizle) temizle.hidden = !n && !onceki;
}
kutular.forEach(function (k) {
  k.addEventListener('change', function () {
    if (onceki) { onceki = null; temizle.lastChild.textContent = ' İşaretleri temizle'; }
    if (!kaydet() && DO.bildir) DO.bildir('İşaret kaydedilemedi; sayfa kapanınca silinebilir.');
    yaz();
  });
});
// Temizle yanlışlıkla basılırsa aynı düğme bir kez geri alır
if (temizle) temizle.addEventListener('click', function () {
  if (onceki) { uygula(onceki); onceki = null; temizle.lastChild.textContent = ' İşaretleri temizle'; }
  else { onceki = {}; kutular.forEach(function (x) { if (x.checked) onceki[x.dataset.eylem] = true; }); uygula({}); temizle.lastChild.textContent = ' Temizlemeyi geri al'; }
  kaydet(); yaz();
});
// Başka sekmede işaret değişirse bu sekme de güncellenir
window.addEventListener('storage', function (e) { if (e.key === AN || e.key === null) { onceki = null; if (temizle) temizle.lastChild.textContent = ' İşaretleri temizle'; uygula(oku()); } });
if (kutu) kutu.hidden = false;
uygula(oku());
