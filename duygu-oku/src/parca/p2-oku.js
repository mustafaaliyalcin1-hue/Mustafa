var bolSec = DO.$('#p2-sec'), bolOku = DO.$('#p2-oku');
if (!bolSec || !bolOku) return;
var $ = DO.$, el = DO.el, ot = DO.oturum;

/* ---------- Adım 2: öykü seç ---------- */
var sinifSec = $('#p2-sinif'), havuz = $('#p2-havuz'), imza = null;

function kume(ad) { var d = DO.duygu(ad); return d ? d.kume : ''; }
function sinifYaz(s) {
  var a = s.map(Number).sort(function (x, y) { return x - y; }), n = a.length;
  var ardisik = n > 1 && a[n - 1] - a[0] === n - 1;
  return (ardisik ? a[0] + '-' + a[n - 1] : a.join(', ')) + '. sınıf';
}
// 3: ana duygu, 2: ikincil duygu, 1: aynı küme, 0: eşleşme yok
function yakinlik(h, duygu) {
  if (!duygu) return 0;
  if (h.ana === duygu) return 3;
  if ((h.ikincil || []).indexOf(duygu) > -1) return 2;
  return kume(duygu) && kume(h.ana) === kume(duygu) ? 1 : 0;
}
function uygun(h, sinif) { return !h.siniflar || h.siniflar.map(String).indexOf(String(sinif)) > -1; }
function oner(duygu, sinif) {
  return DO.hikayeler.map(function (h, i) { return { h: h, y: yakinlik(h, duygu), s: uygun(h, sinif) ? 1 : 0, i: i }; })
    .filter(function (x) { return x.y && x.h.yogunluk !== 'Yüksek'; })
    .sort(function (a, b) { return b.y - a.y || b.s - a.s || a.i - b.i; }).slice(0, 3);
}
function satir(h, yakin, duygu, sinif) {
  var neden = yakin === 3 ? duygu + ' duygusunu anlatıyor' : yakin === 2 ? duygu + ' duygusuna da yer veriyor'
    : yakin === 1 ? 'Yakın bir duyguyu anlatıyor: ' + h.ana : 'Ana duygu: ' + h.ana;
  if (h.sure) neden += ' · ' + h.sure;
  if (!uygun(h, sinif)) neden += ' · ' + sinifYaz(h.siniflar) + ' için';
  return el('li', {}, el('button', { type: 'button', class: 'secenek oku-oyku', 'data-kume': kume(h.ana), 'data-id': h.id, 'aria-pressed': String(ot.al().hikaye === h.id),
    onclick: function () { ot.koy({ hikaye: h.id }); } }, [
    el('span', { class: 'oku-kapak', 'aria-hidden': 'true' }, el('span', {}, DO.ikon(h.ikon || 'book-open'))),
    el('strong', { class: 'oku-ad' }, h.baslik), el('span', {}, h.ozet),
    el('small', { 'data-kume': kume(yakin > 1 ? duygu : h.ana) }, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), neden]),
    h.yogunluk === 'Yüksek' ? el('small', {}, 'Duyguları yoğun bir öykü. Hazır hissettiğinde ya da güvendiğin bir yetişkinle okuyabilirsin.') : null]));
}
// "Diğer öyküler": arama + duygu kümesi süzgeci, sekizer sekizer açılır (liste uzadıkça sayfa uzamasın)
var suz = { ara: '', kume: '', sinir: 8, acik: false }, ADIM = 8;
function kucuk(t) { return String(t || '').toLocaleLowerCase('tr'); }
function digerKur(kalan, o, onerili) {
  var ogeler = kalan.map(function (x) { var h = x.h;
    return { li: satir(h, x.y, o.duygu, o.sinif), h: h, kume: kume(h.ana), metin: kucuk([h.baslik, h.ozet, h.ana, (h.ikincil || []).join(' '), h.tema, h.karakter].join(' ')) }; });
  var liste = el('ul', { class: 'oku-liste iki' }, ogeler.map(function (x) { return x.li; }));
  var baslik = onerili ? 'Diğer öyküler' : 'Tüm öyküler';
  if (kalan.length <= ADIM) return [el('h4', {}, baslik), liste];
  var say = {}; ogeler.forEach(function (x) { say[x.kume] = (say[x.kume] || 0) + 1; });
  if (suz.kume && !say[suz.kume]) suz.kume = '';
  var ara = el('input', { type: 'search', class: 'alan', id: 'p2-ara', placeholder: 'Öykü ara', 'aria-label': 'Öykülerde ara: ad, konu ya da duygu', autocomplete: 'off', enterkeyhint: 'search' });
  var sec = el('select', { class: 'alan', id: 'p2-kume', 'aria-label': 'Duygu kümesine göre süz' }, [el('option', { value: '' }, 'Tüm duygu kümeleri')].concat(
    Object.keys(DO.kumeler).filter(function (k) { return say[k]; }).map(function (k) { return el('option', { value: k }, DO.kumeler[k] + ' (' + say[k] + ')'); })));
  var durum = el('p', { class: 'soluk kucuk oku-say', role: 'status' });
  var fazla = el('button', { type: 'button', class: 'dugme ikincil oku-fazla' });
  var temizle = el('button', { type: 'button', class: 'dugme ikincil' }, 'Süzgeci temizle');
  var yok = el('div', { class: 'oku-yok' }, [el('p', {}, 'Buna uyan bir öykü bulunamadı. Başka bir sözcük deneyebilir ya da süzgeci temizleyebilirsin.'), temizle]);
  ara.value = suz.ara; sec.value = suz.kume;
  function uygula(ilk) {
    var q = kucuk(suz.ara).trim().split(/\s+/).filter(Boolean);
    var uyan = ogeler.filter(function (x) { return (!suz.kume || x.kume === suz.kume) && q.every(function (w) { return x.metin.indexOf(w) > -1; }); });
    // Seçili öykü listede geride kalmasın
    if (ilk) uyan.forEach(function (x, i) { if (x.h.id === ot.al().hikaye && i >= suz.sinir) suz.sinir = Math.ceil((i + 1) / ADIM) * ADIM; });
    ogeler.forEach(function (x) { var i = uyan.indexOf(x); x.li.hidden = i < 0 || i >= suz.sinir; });
    var gorunen = Math.min(uyan.length, suz.sinir), artan = uyan.length - gorunen;
    durum.textContent = uyan.length ? 'Gösterilen: ' + gorunen + ' / ' + uyan.length + ' öykü' : '';
    liste.hidden = !uyan.length; yok.hidden = !!uyan.length; fazla.hidden = !artan;
    fazla.textContent = ''; fazla.append(DO.ikon('chevron-down'), 'Daha fazla göster (' + artan + ')');
    return uyan;
  }
  function suzuldu() { suz.ara = ara.value; suz.kume = sec.value; suz.sinir = ADIM; uygula(); }
  ara.addEventListener('input', suzuldu); sec.addEventListener('change', suzuldu);
  temizle.addEventListener('click', function () { ara.value = ''; sec.value = ''; suzuldu(); ara.focus(); });
  fazla.addEventListener('click', function () {
    var onceki = suz.sinir; suz.sinir += ADIM; var yeniIlk = uygula()[onceki];
    if (yeniIlk) yeniIlk.li.firstChild.focus(); // klavye ve ekran okuyucu yeni açılanlardan sürsün
  });
  uygula(true);
  var ic = [el('div', { class: 'oku-suz' }, [el('span', { class: 'oku-ara' }, [DO.ikon('search'), ara]), sec]), durum, liste, yok, fazla];
  if (!onerili) return [el('h4', {}, baslik)].concat(ic);
  var acik = suz.acik || kalan.some(function (x) { return x.h.id === o.hikaye; });
  var det = el('details', { class: 'oku-diger', open: acik }, [el('summary', {}, [DO.ikon('chevron-right'), baslik + ' (' + kalan.length + ')']), el('div', { class: 'oku-diger-ic' }, ic)]);
  det.addEventListener('toggle', function () { suz.acik = det.open; });
  return [det];
}
function havuzCiz(o) {
  var yeni = [o.duygu, o.sinif].join('|');
  if (yeni !== imza) {
    imza = yeni; sinifSec.value = String(o.sinif); suz.sinir = ADIM;
    var ilk = oner(o.duygu, o.sinif), idler = ilk.map(function (x) { return x.h.id; });
    // Kalanlar: seçilen duyguya yakın olanlar, sonra sınıfa uygun olanlar önce
    var kalan = DO.hikayeler.map(function (h, i) { return { h: h, y: yakinlik(h, o.duygu), s: uygun(h, o.sinif) ? 1 : 0, i: i }; })
      .filter(function (x) { return idler.indexOf(x.h.id) < 0; }).sort(function (a, b) { return b.y - a.y || b.s - a.s || a.i - b.i; });
    havuz.textContent = '';
    if (ilk.length) havuz.append(el('h4', {}, 'Sana yakın olabilir'), el('ul', { class: 'oku-liste' }, ilk.map(function (x) { return satir(x.h, x.y, o.duygu, o.sinif); })));
    else if (o.duygu) havuz.append(el('p', {}, o.belirsiz ? 'Hissine bir ad koymadın, bu hiç sorun değil. Adı ya da konusu sana yakın gelen bir öykü seçebilirsin.' : 'Havuzda şimdilik ' + o.duygu.toLocaleLowerCase('tr') + ' duygusuna yakın bir öykü yok. Aşağıdakilerden istediğini seçebilirsin.'));
    if (kalan.length) digerKur(kalan, o, ilk.length).forEach(function (d) { havuz.append(d); });
  }
  DO.$$('.oku-oyku', havuz).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.id === o.hikaye)); });
  var h = DO.hikaye(o.hikaye), sc = $('#p2-secili');
  if (sc) { sc.hidden = !h; if (h && sc.dataset.id !== h.id) { sc.textContent = ''; sc.append(DO.ikon('check'), el('span', {}, ['Seçtiğin öykü: ', el('strong', {}, h.baslik), '. Hazır olduğunda “Devam et” ile okumaya geç.'])); } sc.dataset.id = h ? h.id : ''; }
}
sinifSec.addEventListener('change', function () { ot.koy({ sinif: sinifSec.value }); });

/* ---------- Adım 3: oku ve keşfet ---------- */
var metin = $('#p2-metin'), yazi = $('#p2-yazi'), govde = $('#p2-govde'), kart = $('#p2-kart'), ekleD = $('#p2-ekle');
var acikId = '', bakilan = {}, toplam = [], acikSozcuk = null;

// [[Duygu|biçim]] işaretlerini DOM düğümüne çevirir; metin hiçbir zaman HTML olarak yorumlanmaz.
// Sözcük <span role=button>: gerçek <button> satır içinde bölünemiyor ve noktalamayı alt satıra düşürebiliyor.
function paragraf(m, i) {
  var p = el('p', { 'data-p': String(i) }), re = /\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g, son = 0, e;
  while ((e = re.exec(m))) {
    p.append(m.slice(son, e.index)); son = re.lastIndex;
    var ad = e[1].trim(), bicim = e[2] || e[1];
    if (!DO.duygu(ad)) { p.append(bicim); continue; }
    if (toplam.indexOf(ad) < 0) toplam.push(ad);
    p.append(el('span', { class: 'oku-sozcuk', role: 'button', tabindex: '0', 'data-duygu': ad, 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, bicim));
  }
  p.append(m.slice(son)); return p;
}
function oykuCiz(o) {
  var h = DO.hikaye(o.hikaye);
  $('#p2-bos').hidden = !!h; $('#p2-dolu').hidden = !h;
  if (acikId === (h ? h.id : '')) return;
  kapat(false); sus(true); acikId = h ? h.id : ''; toplam = []; yazi.textContent = '';
  if (!h) return;
  $('#p2-baslik').textContent = h.baslik;
  $('#p2-kunye').textContent = [h.karakter && 'Karakter: ' + h.karakter, h.sure && 'Okuma süresi: ' + h.sure].filter(Boolean).join(' · ');
  h.paragraflar.forEach(function (m, i) { yazi.append(paragraf(m, i)); });
  ot.al().bakilan = (bakilan[acikId] || []).slice(); // pano kaydı açık öykünün sözcüklerini taşısın
  izCiz();
}
function izCiz() {
  var b = bakilan[acikId] || [], ek = ot.al().eklenen || [];
  DO.$$('.oku-sozcuk', yazi).forEach(function (s) { s.classList.toggle('bakildi', b.indexOf(s.dataset.duygu) > -1); });
  $('#p2-kesif').textContent = toplam.length ? 'Keşfedilen sözcük ' + b.length + '/' + toplam.length : '';
  $('#p2-eklenen').textContent = ek.length ? 'Bu oturumda defterine eklediklerin: ' + ek.join(', ') : 'Merak ettiğin sözcükleri duygu defterinde biriktirebilirsin.';
}

/* Sözcük kartı */
function ekleCiz() {
  if (!acikSozcuk) return;
  var v = DO.defter.var(acikSozcuk.dataset.duygu);
  ekleD.textContent = ''; ekleD.append(v ? DO.ikon('check') : DO.ikon('plus'), v ? 'Defterinde' : 'Defterime ekle');
  if (v) ekleD.setAttribute('aria-disabled', 'true'); else ekleD.removeAttribute('aria-disabled');
}
var dar = matchMedia('(max-width:699px)');
function yerlestir() {
  if (!acikSozcuk) return;
  kart.style.left = kart.style.top = ''; govde.style.paddingBottom = '';
  var kutular = acikSozcuk.getClientRects(), r = kutular[kutular.length - 1], g = govde.getBoundingClientRect();
  if (!r) return;
  if (dar.matches) {
    // Alt kart metnin üstüne biner: altına yer aç, sözcük kartın arkasındaysa yukarı kaydır
    var bosluk = kart.offsetHeight + 16; govde.style.paddingBottom = bosluk + 'px';
    var fark = r.bottom + 28 - (innerHeight - kart.offsetHeight);
    if (fark > 0) scrollBy(0, fark);
    return;
  }
  // Altta yer yoksa üste; ikisi de olmuyorsa alta açıp çerçeveye yer ekle (kabuk taşanı kırpıyor)
  var kh = kart.offsetHeight, ust = r.bottom + 8, cerceve = bolOku.getBoundingClientRect().bottom;
  if (ust + kh > Math.min(innerHeight - 12, cerceve) && kutular[0].top - kh - 8 > 70) ust = kutular[0].top - kh - 8;
  else if (ust + kh > cerceve) govde.style.paddingBottom = Math.ceil(ust + kh - cerceve) + 'px';
  kart.style.top = ust - g.top + 'px';
  kart.style.left = Math.max(0, Math.min(r.left - g.left - 16, g.width - kart.offsetWidth)) + 'px';
}
function ac(s) {
  var d = DO.duygu(s.dataset.duygu); if (!d) return;
  if (acikSozcuk) acikSozcuk.setAttribute('aria-expanded', 'false');
  acikSozcuk = s; s.setAttribute('aria-expanded', 'true');
  $('#p2-kart-ad').textContent = d.ad;
  var k = $('#p2-kart-kume'); k.textContent = ''; k.dataset.kume = d.kume; k.append(el('span', { class: 'nokta', 'aria-hidden': 'true' }), DO.kumeler[d.kume] || '');
  $('#p2-tanim').textContent = d.tanim; $('#p2-ornek').textContent = d.ornek; $('#p2-benzer').textContent = d.benzer; $('#p2-karsit').textContent = d.karsit;
  ekleCiz(); kart.hidden = false; kart.scrollTop = 0; yerlestir(); kart.focus({ preventScroll: true });
  if (!dar.matches) kart.scrollIntoView({ block: 'nearest' });
  var b = bakilan[acikId] = bakilan[acikId] || []; if (b.indexOf(d.ad) < 0) b.push(d.ad); ot.al().bakilan = b.slice();
  izCiz();
}
function kapat(odak) {
  if (!acikSozcuk) return;
  var s = acikSozcuk; acikSozcuk = null; s.setAttribute('aria-expanded', 'false'); kart.hidden = true; govde.style.paddingBottom = '';
  if (odak) s.focus({ preventScroll: true });
}
yazi.addEventListener('click', function (e) { var s = e.target.closest('.oku-sozcuk'); if (s) { if (s === acikSozcuk) kapat(true); else ac(s); } });
yazi.addEventListener('keydown', function (e) { var s = e.target.closest('.oku-sozcuk'); if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!e.repeat) ac(s); } });
kart.addEventListener('keydown', function (e) {
  if (e.key !== 'Tab') return;
  // Karttan Tab ile çıkınca sözcüğe dön; okuma sırası kaybolmasın
  var a = document.activeElement;
  if (e.shiftKey ? (a === kart || a === $('#p2-kapat')) : a === ekleD) { e.preventDefault(); kapat(true); }
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && acikSozcuk && (kart.contains(document.activeElement) || bolOku.contains(document.activeElement) || document.activeElement === document.body)) { e.preventDefault(); kapat(true); } });
document.addEventListener('pointerdown', function (e) { if (acikSozcuk && !kart.contains(e.target) && !e.target.closest('.oku-sozcuk') && !dar.matches) kapat(false); });
addEventListener('resize', yerlestir);
$('#p2-kapat').addEventListener('click', function () { kapat(true); });
ekleD.addEventListener('click', function () {
  if (!acikSozcuk) return; var w = acikSozcuk.dataset.duygu;
  if (!DO.defter.ekle(w, 'okuma')) return;
  var ek = ot.al().eklenen || []; if (ek.indexOf(w) < 0) ot.koy({ eklenen: ek.concat(w) });
  $('#p2-durum').textContent = w + ' duygu defterine eklendi.';
});
DO.defter.on(ekleCiz);
$('#p2-defter').addEventListener('click', function () { kapat(false); DO.defter.ac('kelimeler'); });
$('#p2-geri').addEventListener('click', function () { ot.git(1); });

/* Yazı boyutu ve satır aralığı: tercih bu cihazda saklanır */
var OLCU = { yazi: [1.05, 1.2, 1.4, 1.65, 1.95], satir: [1.55, 1.8, 2.1, 2.4] }, AYAR = 'duyguOkuOkumaAyarV1';
var ayar = Object.assign({ yazi: 1, satir: 1 }, DO.oku(AYAR, {}));
function ayarCiz() {
  Object.keys(OLCU).forEach(function (k) { if (!(ayar[k] in OLCU[k])) ayar[k] = 1; });
  metin.style.setProperty('--boy', OLCU.yazi[ayar.yazi] + 'rem'); metin.style.setProperty('--ara', OLCU.satir[ayar.satir]);
  DO.$$('[data-ayar]', bolOku).forEach(function (b) { b.setAttribute('aria-disabled', String(!((ayar[b.dataset.ayar] + Number(b.dataset.yon)) in OLCU[b.dataset.ayar]))); });
  yerlestir();
}
DO.$$('[data-ayar]', bolOku).forEach(function (b) {
  b.addEventListener('click', function () {
    var k = b.dataset.ayar, y = ayar[k] + Number(b.dataset.yon); if (!(y in OLCU[k])) return;
    ayar[k] = y; DO.yaz(AYAR, ayar); ayarCiz();
    $('#p2-durum').textContent = (k === 'yazi' ? 'Yazı boyutu ' : 'Satır aralığı ') + (y + 1) + '/' + OLCU[k].length;
  });
});

/* Sesli okuma */
var sentez = window.speechSynthesis, ses = null, okuyor = false, kosu = 0, kalan = 0, soz = null;
var sesD = $('#p2-ses'), bastan = $('#p2-bastan'), sesYok = $('#p2-sesyok');
function sesCiz() {
  sesD.hidden = !ses; bastan.hidden = !ses || okuyor || !kalan;
  sesD.textContent = ''; sesD.append(okuyor ? DO.ikon('square') : DO.ikon('volume-2'), okuyor ? 'Durdur' : kalan ? 'Kaldığı yerden oku' : 'Sesli oku');
}
function sesBul() {
  var v = sentez ? sentez.getVoices().filter(function (x) { return /^tr([-_]|$)/i.test(x.lang); }) : [];
  ses = v.find(function (x) { return x.localService; }) || v[0] || null; // çevrimdışı çalışan ses önce
  if (ses) sesYok.hidden = true;
  sesCiz();
}
function vurgula(i) {
  DO.$$('.okunuyor', yazi).forEach(function (p) { p.classList.remove('okunuyor'); });
  var p = i == null ? null : $('[data-p="' + i + '"]', yazi); if (!p) return;
  p.classList.add('okunuyor'); p.scrollIntoView({ block: 'nearest' });
}
function sus(sifirla) {
  kosu++; if (sentez && okuyor) sentez.cancel(); if (DO.ses) DO.ses.kis(false);
  okuyor = false; if (sifirla) kalan = 0; vurgula(null); sesCiz();
}
function oku(i) {
  var ps = DO.$$('[data-p]', yazi); if (!ses || !ps.length) return;
  sentez.cancel(); okuyor = true; if (DO.ses) DO.ses.kis(true); var ben = ++kosu; sesCiz();
  (function sonraki(n) {
    if (n >= ps.length) { sus(true); return; }
    kalan = n; vurgula(n);
    // Uzun metinde bazı tarayıcılar sesi yarıda kesiyor: cümle cümle okut
    var c = ps[n].textContent.match(/[^.!?…]+[.!?…]*["'”’»)]*\s*/g) || [ps[n].textContent];
    (function cumle(j) {
      if (ben !== kosu) return;
      if (j >= c.length) { sonraki(n + 1); return; }
      if (!c[j].trim()) { cumle(j + 1); return; }
      soz = new SpeechSynthesisUtterance(c[j].trim()); soz.lang = 'tr-TR'; soz.voice = ses; soz.rate = 0.92;
      soz.onend = function () { if (ben === kosu) cumle(j + 1); };
      soz.onerror = function () { if (ben === kosu) { sus(false); DO.bildir('Sesli okuma durdu. Yeniden başlatabilirsin.'); } };
      sentez.speak(soz);
    })(0);
  })(i);
}
sesD.addEventListener('click', function () { if (okuyor) sus(false); else oku(kalan); });
bastan.addEventListener('click', function () { oku(0); sesD.focus(); });
sesBul();
if (sentez && sentez.addEventListener) sentez.addEventListener('voiceschanged', sesBul);
setTimeout(function () { if (!ses) { sesYok.textContent = sentez ? 'Sesli okuma için bu cihazda Türkçe ses bulunamadı.' : 'Bu tarayıcı sesli okumayı desteklemiyor.'; sesYok.hidden = false; } }, 1500);
addEventListener('pagehide', function () { sus(false); });

/* ---------- Oturumla eşitleme ---------- */
function esitle(o) {
  if (!o.hikaye && !o.duygu) bakilan = {}; // oturum sıfırlandı
  havuzCiz(o); oykuCiz(o);
  if (o.adim !== 2) { kapat(false); if (okuyor) sus(false); }
  if (acikId) izCiz();
}
ot.on(esitle); ayarCiz(); esitle(ot.al());
