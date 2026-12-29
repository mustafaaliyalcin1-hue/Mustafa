// DUYGU ATÖLYESİ — etkinlikler src/atolye/<id>.js dosyalarında DO.atolye.ekle({...}) ile kaydolur; burada kabuk, odalar ve ortak yardımcılar (a) vardır.
var $ = DO.$, el = DO.el, sahne = $('#at-sahne'), govde = $('#at-govde'); if (!sahne || !sahne.showModal) return;
var AZ = matchMedia('(prefers-reduced-motion: reduce)');
var ODA = [
  { id: 'oku', ad: 'Öykü Odası', kume: 'kesif', ikon: 'book-open', soz: 'Kısa öyküler, dallanan yollar ve başka gözlerden bakılan anlar.' },
  { id: 'adlandir', ad: 'Sözcük Tezgâhı', kume: 'kendilik', ikon: 'puzzle', soz: 'Duyguların adları, deyimleri ve aralarındaki ince farklar.' },
  { id: 'fark', ad: 'İpucu Penceresi', kume: 'gerilim', ikon: 'search', soz: 'Bedende, yüzde, seste ve renkte duygunun bıraktığı izler.' },
  { id: 'sakin', ad: 'Sakin Koy', kume: 'bag', ikon: 'wind', soz: 'Biraz durmak, nefes almak ve dinlenmek için.' },
  { id: 'anla', ad: 'Köprü Masası', kume: 'ofke', ikon: 'users', soz: 'Kendini anlatmak, karşındakini anlamak, kırılanı onarmak.' },
  { id: 'uret', ad: 'Üretim Masası', kume: 'umut', ikon: 'sprout', soz: 'Çiz, yaz, tasarla. Duygudan yeni bir şey çıkar.' },
  { id: 'sinif', ad: 'Sınıf Köşesi', kume: 'gerilim', ikon: 'star', soz: 'Öğretmen, veli ve sınıf için sunum, plan ve çalışma kâğıtları.' }
];
var liste = [], acik = null, bitirFn = null, kaynak = null, kapaniyor = null, ses = null;
function etkinlik(id) { return liste.find(function (x) { return x.id === id; }); }
function odasi(id) { return ODA.find(function (o) { return o.id === id; }); }

/* ---------- Etkinliğe verilen yardımcılar ---------- */
function yardimci(e, kok) {
  var temiz = [], A = {
    el: el, ikon: DO.ikon, id: e.id, kok: kok, sakin: AZ.matches,
    kaydet: function (v) { return DO.yaz('duyguOkuAtolye:' + e.id, v); }, yukle: function (v) { return DO.oku('duyguOkuAtolye:' + e.id, v); },
    bildir: function (m) { var d = $('#at-durum'); d.textContent = m; d.classList.add('acik'); clearTimeout(d.t); d.t = setTimeout(function () { d.classList.remove('acik'); d.textContent = ''; }, 3600); },
    // Kapanınca kendiliğinden temizlenen zamanlayıcı, kare döngüsü ve dinleyici
    sonra: function (f, ms) { var z = setTimeout(f, ms); temiz.push(function () { clearTimeout(z); }); return z; },
    surekli: function (f, ms) { var z = setInterval(f, ms); temiz.push(function () { clearInterval(z); }); return z; },
    kare: function (f) { var n = 0, dur = false, ilk = 0, on = 0; function k(t) { if (dur) return; if (!ilk) ilk = on = t; var dt = Math.min(.05, (t - on) / 1000); on = t; if (f((t - ilk) / 1000, dt) === false) { dur = true; return; } n = requestAnimationFrame(k); } n = requestAnimationFrame(k); function d() { dur = true; cancelAnimationFrame(n); } temiz.push(d); return d; },
    dinle: function (h, tur, f, o) { h.addEventListener(tur, f, o); temiz.push(function () { h.removeEventListener(tur, f, o); }); },
    kapaninca: function (f) { temiz.push(f); },
    // Yazı alanını güvenlik taramasına bağlar; zorlanma ifadesinde altına destek kutusu açılır
    guvenli: function (alan) { if (!DO.destek) return; var yer = alan.closest('div,section,article') || kok; DO.destek(yer, false).izle(alan); },
    duygu: function (ad) { var d = DO.duygu(ad); return el('span', { class: 'etiket', 'data-kume': d ? d.kume : null }, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), ad]); },
    ekleDugmesi: function (ad) {
      var b = el('button', { type: 'button', class: 'dugme ikincil at-ekle', onclick: function () { if (!DO.defter.var(ad)) { DO.defter.ekle(ad, 'atölye'); A.bildir(ad + ' defterine eklendi.'); } ciz(); } });
      function ciz() { var v = DO.defter.var(ad); b.replaceChildren(v ? DO.ikon('bookmark-check') : DO.ikon('bookmark-plus'), v ? ad + ' defterinde' : ad); b.setAttribute('aria-pressed', String(v)); } ciz(); return b;
    },
    // Yumuşak nota: a.nota(frekans, süre sn, {tur:'sine', guc:.2, gecik:0})
    nota: function (hz, sn, o) { o = o || {}; var c = A.sesAc(); if (!c) return; var t = c.currentTime + (o.gecik || 0), g = c.createGain(), s = c.createOscillator(); s.type = o.tur || 'sine'; s.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.guc || .16, t + Math.min(.04, sn / 4)); g.gain.exponentialRampToValueAtTime(.0008, t + sn); s.connect(g); g.connect(c.cikis); s.start(t); s.stop(t + sn + .05); },
    // AudioContext (yalnızca kullanıcı dokununca çağır); c.cikis ana ses düğümüdür, kapanınca susar
    sesAc: function () { if (!ses) { try { ses = new (window.AudioContext || window.webkitAudioContext)(); } catch (h) { return null; } } if (!A._cikis) { A._cikis = ses.createGain(); A._cikis.connect(ses.destination); temiz.push(function () { var g = A._cikis; g.gain.linearRampToValueAtTime(0, ses.currentTime + .1); setTimeout(function () { g.disconnect(); if (!acik && ses.state === 'running') ses.suspend(); /* etkinlik kapalıyken ses kartı boşa çalışmasın */ }, 200); }); } ses.resume(); ses.cikis = A._cikis; return ses; },
    // Çizimi resim olarak indirir (svg öğesi ya da canvas)
    png: function (kay, ad, gen) {
      function indir(c) { c.toBlob(function (b) { if (!b) { A.bildir('Resim hazırlanamadı.'); return; } var u = URL.createObjectURL(b), l = el('a', { href: u, download: ad + '.png' }); document.body.append(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); A.bildir('Resim indirildi.'); }, 'image/png'); }
      if (kay.getContext) { indir(kay); return; }
      var k = kay.cloneNode(true), vb = kay.viewBox.baseVal, g = gen || 1200, y = Math.round(g * vb.height / vb.width); k.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); k.setAttribute('width', g); k.setAttribute('height', y);
      var r = new Image(); r.onload = function () { var c = el('canvas', { width: g, height: y }); c.getContext('2d').drawImage(r, 0, 0, g, y); indir(c); }; r.onerror = function () { A.bildir('Resim hazırlanamadı.'); }; r.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(k));
    },
    // Verilen düğümü tek başına yazdırır
    yazdir: function (dugum) { var k = el('div', { class: 'at-yazdir' }, dugum.cloneNode(true)); document.body.append(k); document.body.classList.add('yazdir-atolye'); function bit() { document.body.classList.remove('yazdir-atolye'); k.remove(); removeEventListener('afterprint', bit); } addEventListener('afterprint', bit); window.print(); },
    // Kapanış kartı: a.bitir({baslik, metin, duygular:['Umut'], not:'deftere eklenecek metin'})
    bitir: function (o) {
      o = o || {}; var eski = $('.at-bitis', kok); if (eski) eski.remove();
      var notD = o.not ? el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { if (DO.defter.notEkle(o.not, (o.duygular || [])[0] || '')) { A.bildir('Not defterine eklendi.'); notD.disabled = true; } else A.bildir('Not kaydedilemedi. Tarayıcının kayıt izni kapalı olabilir.'); } }, [DO.ikon('notebook-pen'), 'Bunu defterime not al']) : null;
      var b = el('section', { class: 'at-bitis', tabindex: '-1' }, [el('h3', {}, o.baslik || 'Bugünlük bu kadar'), o.metin ? el('p', {}, o.metin) : null,
        (o.duygular || []).length ? el('div', { class: 'at-bitis-duygu' }, [el('p', { class: 'kucuk soluk' }, 'İstersen sözcüğü duygu defterine ekle:'), el('div', { class: 'at-dugmeler' }, o.duygular.map(A.ekleDugmesi))]) : null,
        el('div', { class: 'at-dugmeler' }, [notD, el('button', { type: 'button', class: 'dugme', onclick: function () { ac(e.id, true); } }, [DO.ikon('rotate-ccw'), 'Baştan']), el('button', { type: 'button', class: 'dugme sade', onclick: kapat }, 'Atölyeye dön')])]);
      kok.append(b); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', behavior: A.sakin ? 'auto' : 'smooth' }); return b;
    }
  };
  A._temizle = function () { temiz.splice(0).forEach(function (f) { try { f(); } catch (h) { console.error(h); } }); };
  return A;
}

/* ---------- Etkinliği aç / kapat ---------- */
function bosalt() { var d = $('#at-durum'); clearTimeout(d.t); d.classList.remove('acik'); d.textContent = ''; if (!acik) return; try { if (typeof bitirFn === 'function') bitirFn(); } catch (h) { console.error(h); } acik.a._temizle(); acik = null; bitirFn = null; govde.replaceChildren(); }
function ac(id, yerinde) {
  var e = etkinlik(id); if (!e) return false; var o = odasi(e.oda);
  if (!sahne.open) kaynak = document.activeElement; bosalt(); sessizlik(true);
  sahne.dataset.kume = o.kume; sahne.dataset.oda = e.oda; $('#at-baslik').textContent = e.ad; $('#at-sure').textContent = e.sure || '';
  var kok = el('div', { class: 'at-ic at-' + e.id }), a = yardimci(e, kok); govde.append(kok); acik = { e: e, a: a };
  document.documentElement.classList.add('at-acik'); if (!sahne.open) sahne.showModal(); govde.scrollTop = 0; $('#at-baslik').focus({ preventScroll: true });
  try { bitirFn = e.kur(kok, a); } catch (h) { console.error('[atolye:' + e.id + ']', h); kok.replaceChildren(el('p', { class: 'not uyari' }, 'Bu etkinlik açılamadı. Atölyeden başka birini seçebilirsin.')); }
  DO.yaz('duyguOkuAtolyeSon', e.id); if (!yerinde) { var u = '#atolye/' + e.id; try { if (location.hash !== u) history.pushState({ at: e.id, derin: derinlik() + 1 }, '', u); } catch (h) { /* çerçevede olabilir */ } }
  return true;
}
// Kaç geçmiş adımı atölyeye ait: etkinlikten etkinliğe geçilince de “Atölye” düğmesi tek dokunuşta odalara döner
function derinlik() { try { return /^#atolye\//.test(location.hash) && history.state && history.state.derin || 0; } catch (h) { return 0; } }
// Etkinlik açıkken sayfanın müziği susar, süren sesli okuma durur
function sessizlik(b) { if (b && !acik && window.speechSynthesis && speechSynthesis.speaking) speechSynthesis.cancel(); if (DO.ses && DO.ses.kis) DO.ses.kis(b, 'atolye'); }
function kapatGorsel() { if (!sahne.open) return; var e = acik && acik.e; bosalt(); sahne.close(); sessizlik(false); document.documentElement.classList.remove('at-acik'); sonCiz(); if (kaynak && kaynak.isConnected && kaynak !== document.body) kaynak.focus({ preventScroll: true }); else { var b = $('#duygu-atolyesi'), k; if (e) { odaSec(e.oda); k = $('[data-id="' + e.id + '"]', panel); } if (k) { k.scrollIntoView({ block: 'center', behavior: 'instant' }); k.focus({ preventScroll: true }); } else if (b) b.scrollIntoView({ behavior: 'instant' }); } dispatchEvent(new Event('scroll')); }
function adresiSil() { try { history.replaceState(null, '', location.pathname + location.search); } catch (h) { /* çerçeve */ } }
function kapat() { var n = derinlik(); kapatGorsel(); if (!/^#atolye\//.test(location.hash)) return; if (n) { var y = scrollY, o = document.activeElement; kapaniyor = function () { if (sahne.open) return; scrollTo({ top: y, behavior: 'instant' }); if (o && o !== document.body) o.focus({ preventScroll: true }); }; history.go(-n); } else adresiSil(); }
$('#at-geri').addEventListener('click', kapat);
sahne.addEventListener('cancel', function (e) { if (e.target !== sahne) return; e.preventDefault(); kapat(); });
function adres() { var m = /^#atolye\/([\w-]+)$/.exec(location.hash), k = kapaniyor; kapaniyor = null; if (k) { if (m) adresiSil(); k(); setTimeout(k); /* tarayıcı geri giderken odağı ve kaydırmayı bozabilir */ } else if (m && etkinlik(m[1])) { if (!acik || acik.e.id !== m[1]) ac(m[1], true); } else if (sahne.open) kapatGorsel(); }
addEventListener('popstate', adres); addEventListener('hashchange', adres);

/* ---------- Odalar ---------- */
var sekmeler = $('#at-odalar'), panel = $('#at-oda'), sonD = $('#at-son'), secili = null;
function kart(e) {
  var o = odasi(e.oda), res = el('span', { class: 'at-kapak', 'aria-hidden': 'true' }); if (e.kapak) res.innerHTML = e.kapak; else res.append(DO.ikon(e.ikon || o.ikon));
  return el('button', { type: 'button', class: 'at-kart', 'data-kume': o.kume, 'data-id': e.id, onclick: function () { ac(e.id); } }, [res, el('strong', {}, e.ad), el('span', { class: 'at-ozet' }, e.ozet), el('small', { class: 'soluk' }, e.sure || '')]);
}
function odaSec(id, odak) {
  secili = id; var o = odasi(id);
  DO.$$('[role=tab]', sekmeler).forEach(function (b) { var s = b.dataset.oda === id; b.setAttribute('aria-selected', String(s)); b.tabIndex = s ? 0 : -1; if (s) { if (odak) b.focus({ preventScroll: true }); sekmeler.scrollTo({ left: b.offsetLeft - (sekmeler.clientWidth - b.offsetWidth) / 2, behavior: AZ.matches ? 'auto' : 'smooth' }); } });
  panel.setAttribute('aria-labelledby', 'at-t-' + id); panel.dataset.kume = o.kume;
  panel.replaceChildren(el('p', { class: 'at-soz' }, o.soz), el('div', { class: 'at-izgara' }, liste.filter(function (e) { return e.oda === id; }).map(kart)));
}
function sonCiz() { var e = etkinlik(DO.oku('duyguOkuAtolyeSon', '')); sonD.hidden = !e; if (e) { sonD.textContent = 'Son açtığın: ' + e.ad; sonD.onclick = function () { ac(e.id); }; } }
function sec(suz) { var a = liste.filter(function (e) { return e.oda !== 'sinif' && (!suz || suz(e)) && e.id !== DO.oku('duyguOkuAtolyeSon', ''); }); if (a.length) { var e = a[Math.floor(Math.random() * a.length)]; ac(e.id); } }
function basla() {
  var dolu = ODA.filter(function (o) { return liste.some(function (e) { return e.oda === o.id; }); }); if (!dolu.length) return;
  liste.sort(function (a, b) { return (a.sira || 50) - (b.sira || 50) || a.ad.localeCompare(b.ad, 'tr'); });
  dolu.forEach(function (o, i) { sekmeler.append(el('button', { type: 'button', role: 'tab', id: 'at-t-' + o.id, 'data-oda': o.id, 'data-kume': o.kume, 'aria-controls': 'at-oda', onclick: function () { odaSec(o.id); }, onkeydown: function (e) { var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: dolu.length - 1 }[e.key]; if (n == null) return; e.preventDefault(); odaSec(dolu[(n + dolu.length) % dolu.length].id, true); } }, [DO.ikon(o.ikon), o.ad])); });
  odaSec(dolu[0].id); sonCiz();
  $('#at-rastgele').addEventListener('click', function () { sec(); }); $('#at-kisa').addEventListener('click', function () { sec(function (e) { return parseInt(e.sure, 10) <= 4; }); });
  $('#at-basili').append(el('ul', { class: 'liste' }, dolu.map(function (o) { return el('li', {}, [el('strong', {}, o.ad + ': '), liste.filter(function (e) { return e.oda === o.id; }).map(function (e) { return e.ad; }).join(', ') + '.']); })));
  adres();
}
/* Ortak bilgisayar için: atölyede kaydedilen her şeyi siler (duygu defteri ayrıdır, ona dokunmaz) */
(function () {
  var b = $('#at-sil'), soru = $('#at-sil-soru'); if (!b) return;
  function anahtarlar() { var a = []; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^duyguOkuAtolye(:|Son$)/.test(k)) a.push(k); } } catch (e) { /* kayıt kapalı */ } return a; }
  function goster(v) { soru.hidden = !v; b.hidden = v; (v ? $('#at-sil-vazgec') : b).focus({ preventScroll: true }); }
  b.addEventListener('click', function () { if (!anahtarlar().length) { DO.bildir('Atölyede kayıtlı bir şey yok.'); return; } goster(true); });
  $('#at-sil-vazgec').addEventListener('click', function () { goster(false); });
  $('#at-sil-evet').addEventListener('click', function () { anahtarlar().forEach(function (k) { DO.yaz(k, null); try { localStorage.removeItem(k); } catch (e) { /* kayıt kapalı */ } }); goster(false); sonCiz(); DO.bildir('Atölyedeki kayıtların silindi. Duygu defterin duruyor.'); });
})();
DO.atolye = { ekle: function (e) { liste.push(e); }, ac: ac, kapat: kapat, liste: liste, odalar: ODA, odaSec: odaSec, basla: basla };
/* İkon adları (derleyici bulsun): ikon: 'book-open' ikon: 'puzzle' ikon: 'search' */
