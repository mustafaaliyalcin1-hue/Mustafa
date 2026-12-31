var kok = DO.$('#p1'); if (!kok) return;
var el = DO.el, O = DO.oturum, gruplar = DO.$('#p1Gruplar'), hepsi = DO.$('#p1Hepsi');
var AD = {
  gerilim: 'İçim gergin ya da kararsızım',
  ofke: 'Kızgınım, bir haksızlık var gibi',
  bag: 'İçim buruk ya da aklım birinde',
  kesif: 'Meraklıyım, içim kıpır kıpır',
  kendilik: 'Keşke başka türlü olsaydı diyorum',
  umut: 'İçimde iyi bir his var'
};
// Kabuk ileri gitmek için dolu bir duygu ister; DO.duygu(ADSIZ) null döner
var ADSIZ = 'Adını koymadığım bir his';
var hepsiAcik = false, panel = {}, sonOturum = O.al();

// Duygu değişirse önceki duyguya verilen güç taşınmaz
function sec(ad, belirsiz) {
  var p = { duygu: ad, belirsiz: belirsiz };
  if (O.al().duygu !== ad) { p.once = 0; p.sonra = 0; p.sonraSecildi = false; }
  O.koy(p);
  // Sıradaki soru (güç ölçeği) ekranın altında kalıyorsa görünür yap; odak seçilen düğmede kalır
  var s = DO.$('#p1Siddet'), r = s.getBoundingClientRect();
  if (!s.hidden && r.bottom > innerHeight - 90) s.scrollIntoView({ block: r.height > innerHeight - 180 ? 'start' : 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function duyguDugmesi(d) {
  return el('button', { type: 'button', class: 'secenek', 'data-duygu': d.ad, 'aria-pressed': 'false', onclick: function () {
    sec(d.ad, false);
  } }, [DO.ikon(d.ikon), el('strong', {}, d.ad), el('small', {}, d.kisa)]);
}
function grup(k, baslik, alt, ic) {
  var id = 'p1-ic-' + k, altYazi = el('span', {}, alt);
  var bas = el('button', { type: 'button', class: 'p1-grup-bas', 'aria-expanded': 'false', 'aria-controls': id, onclick: function () {
    var ac = panel[k].ic.hidden;
    if (!hepsiAcik) Object.keys(panel).forEach(function (x) { goster(x, false); });
    goster(k, ac);
    // Üstteki açık grup kapanınca basılan satır ekrandan kaymasın
    if (ac && bas.getBoundingClientRect().top < 80) bas.scrollIntoView({ block: 'start' });
  } }, [el('span', { class: 'nokta' }), el('span', {}, [el('b', {}, baslik), altYazi]), DO.ikon('chevron-down')]);
  var govde = el('div', { class: 'p1-ic', id: id, hidden: true }, ic);
  var kutu = el('div', { class: 'p1-grup', 'data-kume': k }, [bas, govde]);
  panel[k] = { bas: bas, ic: govde, kutu: kutu, alt: altYazi, metin: alt };
  gruplar.append(kutu);
}
function goster(k, ac) { panel[k].ic.hidden = !ac; panel[k].bas.setAttribute('aria-expanded', String(ac)); }

Object.keys(AD).forEach(function (k) {
  var ds = DO.duygular.filter(function (d) { return d.kume === k; });
  grup(k, AD[k], ds.map(function (d) { return d.ad; }).join(', '), el('div', { class: 'secenek-izgara' }, ds.map(duyguDugmesi)));
});

/* Adını bilmeyen öğrenci: iki kolay soru, birkaç öneri, ya da ad koymadan devam */
function soru(ad, metin, secenekler) {
  return el('fieldset', { class: 'p1-soru' }, [el('legend', {}, metin), el('div', {}, secenekler.map(function (s) {
    return el('label', {}, [el('input', { type: 'radio', name: ad, value: s[0], onchange: oner }), s[1]]);
  }))]);
}
var oneri = el('div', { class: 'p1-oneri', role: 'group', 'aria-label': 'Olabilecek duygular' }), oneriNot = el('p', { class: 'kucuk soluk', role: 'status' });
grup('belirsiz', 'Tam adını bilmiyorum', 'Sorun değil, birlikte bakabiliriz', [
  soru('p1His', 'Bu his sana nasıl geliyor?', [['0.6', 'Hoş'], ['-0.6', 'Zorlayıcı'], ['0', 'İkisi karışık']]),
  soru('p1Enerji', 'Bedenin nasıl?', [['0.6', 'Hareketli, kıpır kıpır'], ['-0.5', 'Yavaş, durgun'], ['', 'Emin değilim']]),
  oneriNot, oneri,
  el('div', { class: 'secenek-izgara' }, el('button', { type: 'button', class: 'secenek', id: 'p1Adsiz', 'aria-pressed': 'false', onclick: function () { sec(ADSIZ, true); } }, [DO.ikon('message-circle'), el('strong', {}, 'Ad koymadan devam edeceğim')]))
]);
function oner() {
  var h = DO.$('[name=p1His]:checked', kok), e = DO.$('[name=p1Enerji]:checked', kok);
  oneri.className = 'secenek-izgara'; oneri.textContent = ''; oneriNot.textContent = '';
  if (!h || !e) return;
  var uzak = function (d) { var a = d.hosluk - h.value, b = e.value === '' ? 0 : d.enerji - e.value; return a * a + b * b; };
  DO.duygular.slice().sort(function (a, b) { return uzak(a) - uzak(b); }).slice(0, 4).forEach(function (d) { oneri.append(duyguDugmesi(d)); });
  oneriNot.textContent = 'Bunlardan biri olabilir. Hiçbiri uymuyorsa ad koymadan da devam edebilirsin.';
  ciz(O.al());
}

hepsi.addEventListener('click', function () {
  var ac = !hepsiAcik;
  hepsiYaz(ac); Object.keys(AD).forEach(function (k) { goster(k, ac); });
});
function hepsiYaz(ac) { hepsiAcik = ac; hepsi.textContent = ac ? 'Grupları kapat' : 'Hepsini göster'; hepsi.setAttribute('aria-expanded', String(ac)); }
hepsiYaz(false);

[1, 2, 3, 4, 5].forEach(function (n) {
  DO.$('#p1Olcek').append(el('label', {}, [el('input', { type: 'radio', name: 'p1Once', value: n, 'aria-label': n + (n === 1 ? ', biraz' : n === 5 ? ', çok güçlü' : ''), onchange: function () { O.koy({ once: n }); } }), String(n)]));
});

var secilen = DO.$('#p1Secilen'), yazili = null;
function ciz(o) {
  if (o !== sonOturum) { // sifirla(): yeni oturum
    sonOturum = o; hepsiYaz(false); Object.keys(panel).forEach(function (k) { goster(k, false); });
    DO.$$('.p1-soru input', kok).forEach(function (i) { i.checked = false; }); oneri.textContent = ''; oneriNot.textContent = '';
  }
  var d = DO.duygu(o.duygu), belirsiz = !d && !!o.belirsiz;
  DO.$$('[data-duygu]', kok).forEach(function (b) { b.setAttribute('aria-pressed', String(!!d && b.dataset.duygu === d.ad)); });
  DO.$('#p1Adsiz').setAttribute('aria-pressed', String(belirsiz));
  Object.keys(panel).forEach(function (k) {
    var s = d ? d.kume === k : belirsiz && k === 'belirsiz', p = panel[k];
    p.kutu.classList.toggle('secili', s); p.alt.textContent = s ? 'Seçtiğin: ' + (d ? d.ad : 'ad koymadan devam') : p.metin;
  });
  DO.$('#p1Siddet').hidden = !d && !belirsiz;
  var anahtar = d ? d.ad : belirsiz ? '?' : '';
  if (anahtar !== yazili) {
    yazili = anahtar; secilen.textContent = '';
    if (d) secilen.append(el('span', { class: 'nokta', 'data-kume': d.kume }), el('b', {}, d.ad + ': '), d.tanim);
    else if (belirsiz) secilen.append('Adını koymadan da devam edebilirsin. Öyküyü okurken belki bir sözcük sana tanıdık gelir.');
    DO.$('#p1Soru').textContent = belirsiz ? 'İçindeki his şu an ne kadar güçlü?' : 'Bu duygu şu an ne kadar güçlü?';
  }
  DO.$$('[name=p1Once]', kok).forEach(function (i) { i.checked = +i.value === o.once; });
}
O.on(ciz); ciz(O.al());
