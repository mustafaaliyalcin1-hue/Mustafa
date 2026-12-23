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
DO.$$('[data-kopya]', bolum).forEach(function (b) {
  b.hidden = false;
  b.addEventListener('click', function () {
    var kaynak = document.getElementById(b.dataset.kopya), metin = duzMetin(kaynak);
    function bitti(ok) {
      if (ok) return DO.bildir('Metin kopyalandı.');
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
