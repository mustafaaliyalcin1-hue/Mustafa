var menu = DO.$('#gz-menu'); if (!menu) return;
var kok = document.documentElement, liste = DO.$('#gz-liste'), acBtn = DO.$('#gz-ac'), kapatBtn = DO.$('#gz-kapat'),
  perde = DO.$('#gz-perde'), konum = DO.$('#gz-konum'), cizgi = DO.$('#gz-ilerleme'), ustBtn = DO.$('#gz-basa-ust');
var genis = window.matchMedia('(min-width:1100px)');
/* Yalnızca sayfa içi bağlantılar izlenir; ayrı sayfaya gidenler (Sınıf panosu) etkin bölüm hesabına girmez */
var baglar = DO.$$('a[href^="#"]', liste).map(function (a) { return { a: a, id: a.hash.slice(1), ad: a.textContent.trim().replace(/\s+/g, ' ') }; });

/* Etkin bölüm: okuma çizgisini geçen son bölüm. Sayfa sonuna yaklaşırken çizgi aşağı iner; kısa son bölümler de etkinleşir. */
var etkin = null, hedef = '', oturdu = false, bekle = 0, sira = 0;
function gorunur(id) { var e = document.getElementById(id); if (!e) return false; var r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }
function menudeGoster() { // yalnızca menünün kendi kaydırması; sayfaya dokunmaz
  if (!etkin) return;
  var k = liste.scrollHeight > liste.clientHeight + 1 && getComputedStyle(liste).overflowY !== 'visible' ? liste : menu;
  var r = etkin.a.getBoundingClientRect(), c = k.getBoundingClientRect();
  if (r.top < c.top + 8) k.scrollTop += r.top - c.top - 56; else if (r.bottom > c.bottom - 8) k.scrollTop += r.bottom - c.bottom + 56;
}
function hesapla() {
  sira = 0;
  if (kok.classList.contains('gz-acik')) return;
  var h = innerHeight, son = Math.max(0, kok.scrollHeight - h), y = Math.max(0, Math.min(son, scrollY)), yeni = null;
  cizgi.style.transform = 'scaleX(' + (son ? y / son : 0) + ')';
  var ust = y < h * .75;
  if (ust && document.activeElement === ustBtn) acBtn.focus({ preventScroll: true });
  ustBtn.hidden = ust;
  var esik = 120 + (h - 120) * (son > 0 ? Math.max(0, 1 - (son - y) / Math.min(h, son)) : 0);
  baglar.forEach(function (b) {
    var e = document.getElementById(b.id); if (!e) return;
    if (hedef ? b.id === hedef : e.offsetParent && e.getBoundingClientRect().top <= esik) yeni = b;
  });
  if (yeni === etkin) return;
  if (etkin) etkin.a.removeAttribute('aria-current');
  etkin = yeni;
  if (etkin) etkin.a.setAttribute('aria-current', 'location');
  konum.textContent = etkin ? etkin.ad : 'DUYGU-OKU';
  menudeGoster();
}
function iste() { if (!sira) sira = requestAnimationFrame(hesapla); }
/* Bağlantıyla gidilen bölüm, kullanıcı kendisi kaydırana dek etkin kalır (sayfa sonunda tepeye çıkamayan bölümler için). */
function hedefle(id) { hedef = baglar.some(function (b) { return b.id === id; }) ? id : ''; oturdu = false; otur(); iste(); }
function birak() { if (hedef) { hedef = ''; iste(); } }
function otur() { clearTimeout(bekle); bekle = setTimeout(function () { if (hedef && !gorunur(hedef)) birak(); oturdu = true; }, 200); }
addEventListener('scroll', function () { if (oturdu) hedef = ''; else if (hedef) otur(); iste(); }, { passive: true });
addEventListener('wheel', birak, { passive: true });
addEventListener('touchmove', birak, { passive: true });
addEventListener('resize', iste);
addEventListener('load', iste);
addEventListener('hashchange', function () { hedefle(location.hash.slice(1)); });
document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return; hedefle(a.hash.slice(1));
  // Çerçeve içinde (srcdoc) “#bölüm” bağlantısı dıştaki sayfayı açmaya çalışır; burada kendimiz gideriz
  if (window.self !== window.top && !(e.ctrlKey || e.metaKey || e.shiftKey)) { e.preventDefault(); var b = document.getElementById(a.hash.slice(1)); try { location.hash = a.hash; } catch (h) { /* adres değişmese de olur */ } if (b) b.scrollIntoView(); }
});
if (window.ResizeObserver) new ResizeObserver(iste).observe(document.body);

/* Çekmece (<1100px) */
var pasif = [];
function ac() {
  if (genis.matches || kok.classList.contains('gz-acik')) return;
  kok.classList.add('gz-acik'); perde.hidden = false; acBtn.setAttribute('aria-expanded', 'true');
  menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-modal', 'true');
  pasif = Array.from(document.body.children).filter(function (e) { return e !== menu && e !== perde && !e.inert; });
  pasif.forEach(function (e) { e.inert = true; });
  kapatBtn.focus({ preventScroll: true }); menudeGoster();
}
function kapat(odak) {
  if (!kok.classList.contains('gz-acik')) return;
  kok.classList.remove('gz-acik'); perde.hidden = true; acBtn.setAttribute('aria-expanded', 'false');
  menu.removeAttribute('role'); menu.removeAttribute('aria-modal');
  pasif.forEach(function (e) { e.inert = false; }); pasif = [];
  if (odak !== false) acBtn.focus({ preventScroll: true });
  iste();
}
acBtn.addEventListener('click', ac);
kapatBtn.addEventListener('click', kapat);
perde.addEventListener('click', kapat);
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && kok.classList.contains('gz-acik')) { e.preventDefault(); kapat(); } });
genis.addEventListener('change', function () { kapat(false); iste(); });
liste.addEventListener('click', function (e) {
  var a = e.target.closest('a'); if (!a || !kok.classList.contains('gz-acik') || e.ctrlKey || e.metaKey || e.shiftKey) return;
  kapat(false);
  if (a.getAttribute('href').charAt(0) !== '#') return;
  var b = document.getElementById(a.hash.slice(1)), h = b && (DO.$('h2', b) || b); // odak da bölüme taşınır; tarayıcının kendi atlaması odağı sıfırladığı için ondan sonra
  if (h) { if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1'); setTimeout(function () { h.focus({ preventScroll: true }); }); }
});

/* Telefonda çekmece sağa kaydırılarak da kapanır */
var dok = null;
menu.addEventListener('touchstart', function (e) { dok = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
menu.addEventListener('touchend', function (e) { var t = e.changedTouches[0]; if (dok && t.clientX - dok.x > 60 && Math.abs(t.clientY - dok.y) < 40) kapat(); dok = null; }, { passive: true });
/* Sayfada karşılığı olmayan bölüm bağlantısı gösterilmez */
baglar.forEach(function (b) { if (!document.getElementById(b.id)) b.a.parentNode.hidden = true; });
/* Çerçeve içinde ayrı sayfa çerçeveyi değil yeni sekmeyi açar */
if (window.self !== window.top) DO.$$('a.gz-dis', liste).forEach(function (a) { a.target = '_blank'; a.rel = 'noopener'; });

/* Alt düğmeler */
function basa() { kapat(); hedef = ''; oturdu = true; if (location.hash) history.replaceState(history.state, '', location.pathname + location.search); window.scrollTo({ top: 0 }); }
ustBtn.addEventListener('click', basa);
DO.$('#gz-basa').addEventListener('click', basa);
DO.$('#gz-defter').addEventListener('click', function () { kapat(); DO.defter.ac(); });
DO.$('#gz-yazdir').addEventListener('click', function () { kapat(); window.print(); });

/* Tema: ham 'light' | 'dark'; sistemde anahtar silinir */
var ANAHTAR = 'duyguOkuTema', secenek = DO.$$('input[name=gz-tema]', menu), baski = false, tema = kok.dataset.theme || '';
function temaUygula(t) {
  tema = t === 'light' || t === 'dark' ? t : '';
  if (!baski) { if (tema) kok.dataset.theme = tema; else delete kok.dataset.theme; }
  secenek.forEach(function (i) { i.checked = i.value === tema; });
}
secenek.forEach(function (i) { i.addEventListener('change', function () {
  temaUygula(i.value);
  try { if (tema) localStorage.setItem(ANAHTAR, tema); else localStorage.removeItem(ANAHTAR); } catch (e) { /* kayıt kapalı: seçim bu sayfada geçerli */ }
}); });
addEventListener('storage', function (e) { if (e.key === ANAHTAR || e.key === null) temaUygula(e.newValue); });
/* Kâğıda her zaman açık tema basılır */
addEventListener('beforeprint', function () { kapat(false); baski = true; kok.dataset.theme = 'light'; });
addEventListener('afterprint', function () { baski = false; temaUygula(tema); });

temaUygula(tema);
hedefle(location.hash.slice(1));
