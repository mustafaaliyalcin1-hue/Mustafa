// Sınıf Panosu uygulama kabuğu: tema düğmesi, kaydırınca üst çubukta başlık, başka sekmede eklenen kaydı yakalama.
var kok = document.documentElement, d = DO.$('#pu-tema'), ust = DO.$('.pu-ust'), ANAHTAR = 'duyguOkuTema';
function koyu() { return kok.dataset.theme ? kok.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; }
function ciz() { var k = koyu(); d.replaceChildren(DO.ikon(k ? 'sun' : 'moon')); d.setAttribute('aria-label', k ? 'Açık temaya geç' : 'Koyu temaya geç'); }
d.addEventListener('click', function () { var t = koyu() ? 'light' : 'dark'; kok.dataset.theme = t; try { localStorage.setItem(ANAHTAR, t); } catch (e) { /* kayıt kapalı: seçim bu sayfada geçerli */ } ciz(); });
ciz();
addEventListener('scroll', function () { ust.classList.toggle('kaydi', scrollY > 90); }, { passive: true });
// Ana sayfa başka sekmede açıkken panoya eklenen kayıt burada da görünsün
addEventListener('storage', function (e) { if (e.key === ANAHTAR || e.key === null) { var t = e.newValue; if (t === 'light' || t === 'dark') kok.dataset.theme = t; else delete kok.dataset.theme; ciz(); }
  if (e.key === 'duyguOkuPanoV1' || e.key === null) DO.$('#pn-ara').dispatchEvent(new Event('input')); });
