var bolum = DO.$('#etik');
if (!bolum) return;

function duzMetin(kok) {
  return Array.from(kok.children).map(function (e) {
    return e.tagName === 'UL' ? Array.from(e.children).map(function (li) { return '- ' + li.textContent.trim(); }).join('\n') : e.textContent.trim();
  }).join('\n\n');
}
// Pano API'si kapalıysa (ör. eski tarayıcı) seçip kopyalar
function eskiYol(metin, dugme) {
  var a = DO.el('textarea', { readonly: true, 'aria-hidden': 'true', style: 'position:fixed;top:0;left:0;opacity:0' });
  a.value = metin; document.body.append(a); a.select();
  var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
  a.remove(); dugme.focus({ preventScroll: true }); return ok;
}
// Düğmenin kendisi de kısa süre "Kopyalandı" der
function onay(b) {
  var yazi = b.querySelector('span'), ikon = b.querySelector('svg');
  if (!yazi || !ikon) return;
  if (!b.t) { b.eskiYazi = yazi.textContent; b.eskiIkon = ikon; }
  clearTimeout(b.t); yazi.textContent = 'Kopyalandı'; b.querySelector('svg').replaceWith(DO.ikon('check'));
  b.t = setTimeout(function () { b.t = 0; yazi.textContent = b.eskiYazi; b.querySelector('svg').replaceWith(b.eskiIkon); }, 2500);
}
// Doldurulacak [yerler] renkle ayrılır ("[ ]" işaret kutuları sayılmaz); metnin kendisi değişmez
function bosluklar(kok) {
  var say = 0, gez = document.createTreeWalker(kok, NodeFilter.SHOW_TEXT), dugumler = [], d;
  while ((d = gez.nextNode())) if (d.nodeValue.indexOf('[') >= 0) dugumler.push(d);
  dugumler.forEach(function (d) {
    var parca = d.nodeValue.split(/(\[[^\]]*\])/);
    if (parca.length < 2) return;
    var f = document.createDocumentFragment();
    parca.forEach(function (p, i) {
      if (!p) return;
      if (!(i % 2)) return f.append(p);
      if (p === '[ ]') return f.append(DO.el('span', { class: 'etik-kutu' }, p)); // işaret kutusu satır sonunda bölünmesin
      say++; f.append(DO.el('span', { class: 'etik-bos' }, p));
    });
    d.replaceWith(f);
  });
  return say;
}
DO.$$('.etik-envanter td', bolum).forEach(bosluklar);
DO.$$('.etik-taslak', bolum).forEach(function (t) {
  var metin = t.querySelector('.etik-metin'), eylem = t.querySelector('.etik-eylem'), kapat = t.querySelector('[data-kapat]'), ozet = t.querySelector('summary');
  var say = metin ? bosluklar(metin) : 0;
  if (say && eylem) eylem.append(DO.el('p', { class: 'kucuk soluk' }, 'Bu taslakta doldurulacak ' + say + ' yer var; renkli gösterilir.'));
  if (kapat && ozet) {
    kapat.hidden = false;
    kapat.addEventListener('click', function () {
      t.open = false; ozet.focus({ preventScroll: true });
      // Uzun taslak kapanınca sayfa kısalır; başlık ekranın üst üçte birine gelsin
      scrollTo({ top: Math.max(0, scrollY + ozet.getBoundingClientRect().top - innerHeight / 3), behavior: 'instant' });
    });
  }
});
DO.$$('[data-kopya]', bolum).forEach(function (b) {
  b.hidden = false;
  b.addEventListener('click', function () {
    var kaynak = document.getElementById(b.dataset.kopya), metin = duzMetin(kaynak);
    function bitti(ok) {
      if (ok) { onay(b); return DO.bildir('Metin kopyalandı. Köşeli ayraçlı yerleri doldurmayı unutmayın.'); }
      getSelection().selectAllChildren(kaynak);
      DO.bildir('Kopyalanamadı. Metin seçildi, elle kopyalayabilirsiniz.');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(metin).then(function () { bitti(true); }, function () { bitti(eskiYol(metin, b)); });
    } else bitti(eskiYol(metin, b));
  });
});

// Kapalı taslaklar yazdırmada da görünsün, sonra eski hâline dönsün
var acilan = [];
addEventListener('beforeprint', function () {
  DO.$$('.etik-taslak:not([open])', bolum).forEach(function (d) { d.open = true; acilan.push(d); });
});
addEventListener('afterprint', function () { acilan.forEach(function (d) { d.open = false; }); acilan = []; });
