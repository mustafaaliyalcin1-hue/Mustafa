var kok = DO.$('#p6'); if (!kok) return;
var el = DO.el, O = DO.oturum, D = DO.defter, dugme = DO.$('#p6Ekle'), yorum = DO.$('#p6Yorum');

[1, 2, 3, 4, 5].forEach(function (n) {
  // Aynı değere yeniden basmak da seçimdir; başta hiçbiri seçili gelmez ki yanıt öğrencinin olsun
  DO.$('#p6Olcek').append(el('label', {}, [el('input', { type: 'radio', name: 'p6Sonra', value: n, 'aria-label': n + (n === 1 ? ' (biraz)' : n === 5 ? ' (çok güçlü)' : ''), onchange: function () { O.koy({ sonra: n, sonraSecildi: true }); } }), String(n)]));
});

function bilgi(o) {
  var h = DO.hikayeler.find(function (x) { return x.id === o.hikaye; });
  return { duygu: o.duygu || 'Seçmedin', oyku: h ? h.baslik : '',
    sozcuk: (o.eklenen || []).filter(function (w, i, a) { return a.indexOf(w) === i && D.var(w); }),
    kazanim: String((o.gunluk && o.gunluk.kazanim) || '').trim() };
}
function ozetMetni(o) {
  var b = bilgi(o), s = ['Bugünkü okuma özetim', 'Duygum: ' + b.duygu];
  if (o.once) s.push('Başlangıçtaki gücü: ' + o.once + ' / 5');
  if (o.sonraSecildi) s.push('Okuduktan sonra: ' + o.sonra + ' / 5');
  if (b.oyku) s.push('Okuduğum öykü: ' + b.oyku);
  if (b.sozcuk.length) s.push('Defterime eklediğim sözcükler: ' + b.sozcuk.join(', '));
  if (b.kazanim) s.push('Kendime ne aldım: ' + b.kazanim);
  return s.join('\n');
}
function kayitli(o) { var m = ozetMetni(o); return o.ozetNotu === m && D.notlar().some(function (n) { return n.text === m; }); }

function cizgi(o) {
  var k = DO.$('#p6Cizgi'), d = DO.duygu(o.duygu), a = o.once, b = o.sonra; k.textContent = '';
  if (d) k.dataset.kume = d.kume; else delete k.dataset.kume;
  k.hidden = !a && !o.sonraSecildi; // gösterecek nokta yokken boş çizgi durmasın
  // Uçtaki (1 ve 5) etiketler kenara yaslanır, dar ekranda dışarı taşmaz
  var koy = function (sinif, sutun, ic) { k.append(el('span', { class: sinif + (ic ? sutun === 1 ? ' bas' : sutun === 5 ? ' son' : '' : ''), style: 'grid-column:' + sutun }, ic)); };
  k.append(el('span', { class: 'p6-hat' }));
  for (var i = 1; i <= 5; i++) koy('p6-cent', i);
  if (a && o.sonraSecildi && a !== b) { // iki noktanın merkezleri arası
    var bas = Math.min(a, b), n = Math.abs(a - b) + 1;
    k.append(el('span', { class: 'p6-yol', style: 'grid-column:' + bas + '/span ' + n + ';margin:0 ' + 50 / n + '%' }));
  }
  if (a) { koy('p6-n', a); koy('p6-ad once', a, 'Başlangıç: ' + a); }
  if (o.sonraSecildi) { koy('p6-n simdi' + (a === b ? ' ayni' : ''), b); koy('p6-ad simdi', b, 'Şimdi: ' + b); }
}
function yorumla(o) {
  if (!o.once) return o.sonraSecildi ? 'Şimdi 5 üzerinden ' + o.sonra + ' dedin. Başlangıçta güç işaretlememiştin, bu da olur.' : 'Başlangıçta güç işaretlememiştin. İstersen şimdi nasıl geldiğini yukarıdan işaretleyebilirsin.';
  if (!o.sonraSecildi) return 'Başlangıçta 5 üzerinden ' + o.once + ' demiştin. Şimdi nasıl geldiğini yukarıdan işaretleyebilirsin.';
  var bas = 'Başlangıçta ' + o.once + ', şimdi ' + o.sonra + '. ';
  if (o.sonra < o.once) return bas + 'Şu an daha hafif geliyor. Duyguların gücü zamanla ve okudukça değişebilir.';
  if (o.sonra > o.once) return bas + 'Şu an daha güçlü geliyor. Bir öykü bazen duyguyu daha görünür yapar; bu da olağan. Ağır gelirse biraz ara verebilir ya da güvendiğin biriyle konuşabilirsin.';
  return bas + 'Gücü aynı kalmış. Duygular her zaman hemen değişmez; bunu fark etmen de değerli.';
}
function ciz(o) {
  var b = bilgi(o), l = DO.$('#p6Liste'), y = yorumla(o), kay = kayitli(o);
  DO.$('#p6Baslik').textContent = DO.duygu(o.duygu) ? 'Şimdi “' + o.duygu + '” ne kadar güçlü?' : 'İçindeki his şimdi ne kadar güçlü?';
  DO.$$('[name=p6Sonra]', kok).forEach(function (i) { i.checked = !!o.sonraSecildi && +i.value === o.sonra; });
  cizgi(o); if (yorum.textContent !== y) yorum.textContent = y;
  // Kayıttan sonra seçim değişirse panodaki kayıt eskir; bunu söyle
  if (panoIz && panoIz !== iz()) { panoIz = ''; durum('Seçimlerin değişti. Panodaki kaydın eski hâliyle duruyor; istersen “Panoyu güncelle”ye bas.'); }
  l.textContent = '';
  var satir = function (ad, deger, sinif) { l.append(el('dt', {}, ad), el('dd', { class: sinif }, deger)); };
  satir('Duygun', b.duygu);
  satir('Okuduğun öykü', b.oyku || 'Bu kez öykü seçmedin.');
  satir('Eklediğin sözcükler', b.sozcuk.length ? b.sozcuk.join(', ') : 'Bugün sözcük eklemedin; istersen sonra da ekleyebilirsin.');
  if (b.kazanim) satir('Kendine ne aldın', b.kazanim, 'alinti');
  dugme.lastElementChild.textContent = kay ? 'Özet defterinde, notlarımı aç' : 'Bu özeti defterime not olarak ekle';
}
dugme.addEventListener('click', function () {
  var o = O.al(); if (kayitli(o)) return D.ac('notlar');
  var m = ozetMetni(o); o.ozetNotu = m;
  var ok = D.notEkle(m, DO.duygu(o.duygu) ? o.duygu : '');
  DO.bildir(ok ? 'Özetin defterine eklendi.' : 'Eklendi, ama tarayıcın kalıcı saklamaya izin vermiyor; sayfa kapanınca silinir.');
});
var rumuz = DO.$('#p6Rumuz'), panoDurum = DO.$('#p6PanoDurum'), panoDugme = DO.$('#p6Pano'), panoIz = '';
var PANO = 'https://mustafaaliyalcin1-hue.github.io/Mustafa/duygu-oku/pano/';
try { rumuz.value = DO.pano.rumuz(); } catch (e) {}
function iz() { var k = DO.pano.kayit(rumuz.value); delete k.zaman; delete k.notSayisi; return JSON.stringify(k); }
function durum(m, tur, bag) {
  panoDurum.textContent = ''; panoDurum.className = 'kucuk p6-durum' + (tur ? ' ' + tur : ' soluk');
  if (tur === 'hata') rumuz.setAttribute('aria-invalid', 'true'); else rumuz.removeAttribute('aria-invalid');
  if (!m) return;
  var ileti = el('span', {}, m + ' '); if (tur === 'tamam') ileti.prepend(DO.ikon('circle-check'), ' ');
  panoDurum.append(ileti);
  // Pano ayrı bir sayfa; oturum yalnızca bellekte durduğu için yeni sekmede açılır
  if (bag) panoDurum.append(el('a', { href: PANO, target: '_blank', rel: 'noopener', class: 'p6-bag' }, [el('span', {}, 'Panoyu aç'), el('span', { class: 'gizli-metin' }, ' (yeni sekmede açılır)'), DO.ikon('external-link')]));
}
function panoyaEkle() {
  var r = rumuz.value.trim().replace(/\s+/g, ' '); if (!r) { durum('Önce bir rumuz yaz.', 'hata'); rumuz.focus(); return; }
  rumuz.value = r;
  var ok = DO.pano.kaydet(r); panoIz = iz();
  durum(ok ? '“' + r + '” rumuzuyla panoya eklendi.' : 'Eklendi, ama tarayıcın kalıcı saklamaya izin vermiyor; sayfa kapanınca silinir.', ok ? 'tamam' : 'uyari', true);
  panoDugme.lastElementChild.textContent = 'Panoyu güncelle';
}
panoDugme.addEventListener('click', panoyaEkle);
rumuz.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); panoyaEkle(); } });
rumuz.addEventListener('input', function () { if (rumuz.hasAttribute('aria-invalid')) durum(''); });
O.on(ciz); D.on(function () { ciz(O.al()); }); ciz(O.al());
