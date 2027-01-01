var kok = DO.$('#sinif-panosu'); if (!kok) return;
var el = DO.el, $ = function (s) { return DO.$(s, kok); }, liste = $('#pn-liste'), ara = $('#pn-ara'), kaynak = $('#pn-kaynak'), sinif = $('#pn-sinif'), kumeSec = $('#pn-kume'), acik = {};
Object.keys(DO.kumeler).forEach(function (k) { kumeSec.append(el('option', { value: k }, DO.kumeler[k])); });
var SORU = { neden: 'Karakter neden böyle hissetti?', yerinde: 'Onun yerinde olsaydı', destek: 'İyi gelecek destek' };

function hepsi() { return DO.pano.yerel().map(function (k) { return Object.assign({ yerel: true }, k); }).concat(DO.pano.deneme()); }
function kume(k) { var d = DO.duygu(k.duygu); return d ? d.kume : ''; }
function say(dizi) { var m = {}; dizi.forEach(function (x) { if (x) m[x] = (m[x] || 0) + 1; }); return Object.keys(m).map(function (x) { return [x, m[x]]; }).sort(function (a, b) { return b[1] - a[1] || a[0].localeCompare(b[0], 'tr'); }); }
function cubuk(kap, veri, kumeBul, bos) {
  kap.textContent = ''; var en = veri.length ? veri[0][1] : 1;
  if (!veri.length) { kap.append(el('li', {}, el('span', { class: 'soluk' }, bos))); return; }
  veri.slice(0, 8).forEach(function (v) { var k = kumeBul(v[0]); kap.append(el('li', k ? { 'data-kume': k } : {}, [el('span', {}, v[0]), el('b', {}, String(v[1])), el('i', { style: '--w:' + Math.round(v[1] / en * 100) + '%' })])); });
}
function kutu(sayi, ad) { return el('div', { class: 'pn-kutu' }, [el('b', {}, String(sayi)), el('span', {}, ad)]); }
function duyguKume(ad) { var d = DO.duygu(ad); return d ? d.kume : ''; }
function cipler(adlar, eklenen) { return el('ul', { class: 'pn-cipler' }, adlar.map(function (w) { var e = eklenen && eklenen.indexOf(w) > -1; return el('li', { class: e ? 'eklendi' : null, 'data-kume': duyguKume(w) || null }, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), w, e ? el('span', { class: 'gizli-metin' }, ' (deftere eklendi)') : null]); })); }
function blok(baslik, ic, genis) { return el('div', { class: genis ? 'genis' : null }, [el('h4', {}, baslik), ic]); }
function guc(k) { return k.once && k.sonra ? k.once + ' → ' + k.sonra : k.once ? k.once + ' → –' : '–'; }

function kisi(k) {
  var h = DO.hikaye(k.hikaye), km = kume(k), anahtar = (k.yerel ? 'y:' : 'd:') + k.rumuz, ic = el('div', { class: 'pn-ic' });
  var d = el('details', { class: 'pn-kisi', 'data-kume': km || null }, [el('summary', {}, [
    el('span', { class: 'pn-harf', 'aria-hidden': 'true' }, k.rumuz.charAt(0).toLocaleUpperCase('tr')),
    el('span', { class: 'pn-ad' }, [el('b', {}, k.rumuz), el('small', {}, k.sinif + '. sınıf · ' + (k.yerel ? 'bu cihaz' : 'deneme verisi'))]),
    el('span', { class: 'pn-duygu' }, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), el('span', {}, k.duygu || 'Duygu seçmedi')]),
    el('span', { class: 'pn-oyku' }, [el('span', {}, h ? h.baslik : 'Öykü seçmedi'), el('small', {}, (k.defter || []).length + ' sözcük defterde')]),
    el('span', { class: 'pn-guc' }, [el('span', { class: 'gizli-metin' }, 'Duygunun gücü, önce ve sonra: '), guc(k)]), DO.ikon('chevron-down')]), ic]);
  function doldur() {
    if (ic.firstChild) return;
    var degisim = !k.once || !k.sonra ? 'Güç işaretlenmedi ya da yarım kaldı.' : k.sonra < k.once ? 'Okuduktan sonra hafiflemiş.' : k.sonra > k.once ? 'Okuduktan sonra güçlenmiş.' : 'Aynı kalmış.';
    ic.append(blok('Duygu ve gücü', el('p', {}, [(k.duygu || 'Seçmedi') + (km ? ' (' + DO.kumeler[km] + ')' : '') + '. Başta ' + (k.once || '–') + ' / 5, sonda ' + (k.sonra || '–') + ' / 5. ' + degisim])),
      blok('Okuduğu öykü', el('p', {}, h ? h.baslik + ' · ana duygu: ' + h.ana : 'Seçmedi')));
    ic.append(blok('Öyküde dokunduğu sözcükler', (k.bakilan || []).length ? cipler(k.bakilan, k.eklenen || []) : el('p', { class: 'soluk' }, 'Sözcüğe dokunmadı.')),
      blok('Defterindeki sözcükler', (k.defter || []).length ? cipler(k.defter) : el('p', { class: 'soluk' }, 'Defteri boş.')));
    var c = k.cevaplar || {}, cs = Object.keys(SORU).filter(function (s) { return c[s]; });
    ic.append(blok('Karakter sorularına verdiği yanıtlar', cs.length ? el('dl', {}, cs.map(function (s) { return [el('dt', {}, SORU[s]), el('dd', {}, c[s])]; }).reduce(function (a, b) { return a.concat(b); }, [])) : el('p', { class: 'soluk' }, 'Soruları boş bıraktı.'), true));
    if (k.notlar && k.notlar.length) ic.append(blok('Defterindeki notlar (deneme verisi)', el('div', {}, k.notlar.map(function (n) { return el('p', { class: 'pn-not' }, n); })), true));
    else ic.append(blok('Defterindeki notlar', el('p', { class: 'soluk' }, (k.notSayisi || 0) + ' not var. Günlük yazıları panoya alınmaz.'), true));
  }
  d.addEventListener('toggle', function () { acik[anahtar] = d.open; if (d.open) doldur(); });
  if (acik[anahtar]) { d.open = true; doldur(); }
  return el('li', {}, d);
}

function ciz() {
  var tum = hepsi(), yerel = tum.filter(function (k) { return k.yerel; }).length;
  var oz = $('#pn-ozet'); oz.textContent = '';
  var tamam = tum.filter(function (k) { return k.once && k.sonra; }), azalan = tamam.filter(function (k) { return k.sonra < k.once; }).length;
  var soz = tum.reduce(function (a, k) { return a + (k.defter || []).length; }, 0);
  oz.append(kutu(tum.length, 'katılımcı' + (yerel ? ' (' + yerel + ' bu cihazdan)' : '')), kutu(soz, 'sözcük defterlere eklendi'),
    kutu(tum.length ? (soz / tum.length).toFixed(1).replace('.', ',') : '0', 'kişi başı sözcük'), kutu(azalan + ' / ' + tamam.length, 'kişide duygu okuduktan sonra hafifledi'));
  cubuk($('#pn-duygular'), say(tum.map(function (k) { return k.duygu; })), duyguKume, 'Henüz kayıt yok.');
  cubuk($('#pn-sozcukler'), say([].concat.apply([], tum.map(function (k) { return k.defter || []; }))), duyguKume, 'Henüz sözcük yok.');
  cubuk($('#pn-oykuler'), say(tum.map(function (k) { var h = DO.hikaye(k.hikaye); return h && h.baslik; })), function (b) { var h = DO.hikayeler.find(function (x) { return x.baslik === b; }); return h ? duyguKume(h.ana) : ''; }, 'Henüz öykü yok.');
  var q = ara.value.trim().toLocaleLowerCase('tr');
  var gor = tum.filter(function (k) { return (!q || k.rumuz.toLocaleLowerCase('tr').indexOf(q) > -1) && (!kaynak.value || (kaynak.value === 'yerel') === !!k.yerel) && (!sinif.value || k.sinif === sinif.value) && (!kumeSec.value || kume(k) === kumeSec.value); })
    .sort(function (a, b) { return (b.yerel ? 1 : 0) - (a.yerel ? 1 : 0) || a.rumuz.localeCompare(b.rumuz, 'tr'); });
  liste.textContent = '';
  if (gor.length) gor.forEach(function (k) { liste.append(kisi(k)); });
  else liste.append(el('li', { class: 'pn-bos' }, tum.length ? 'Bu süzgeçle eşleşen katılımcı yok.' : 'Henüz kimse panoya eklenmedi. Prototipin son adımında “Panoya ekle” ile ilk kayıt oluşur.'));
  $('#pn-sayi').textContent = gor.length + ' / ' + tum.length + ' katılımcı gösteriliyor. Ayrıntı için bir satıra dokun.';
  $('#pn-sil').hidden = !yerel; $('#pn-uyari').firstElementChild.hidden = !DO.pano.deneme().length;
}
[ara, kaynak, sinif, kumeSec].forEach(function (x) { x.addEventListener('input', ciz); });
var onay = 0;
$('#pn-sil').addEventListener('click', function () { var b = this, s = b.lastChild; if (Date.now() - onay > 4000) { onay = Date.now(); s.textContent = 'Emin misin? Silmek için yeniden bas'; setTimeout(function () { s.textContent = 'Bu cihazdaki kayıtları sil'; }, 4000); return; } onay = 0; DO.pano.sil(); DO.bildir('Bu cihazdaki pano kayıtları silindi.'); });
DO.pano.on(ciz); ciz();
