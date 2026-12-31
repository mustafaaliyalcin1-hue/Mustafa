var kokK = DO.$('#yansit-karakter'), kokG = DO.$('#yansit-gunluk');
if (!kokK || !kokG) return;
var el = DO.el, O = DO.oturum;

/* --- Destek taraması: yalnızca bu cihazda, dar ifade listesi. Tanı aracı değildir. --- */
/*TARA*/
// Desende ~ : sözcüğün devamı, # : araya girebilen en çok iki sözcük. Türkçe harf yerine düz harf yazılmış da olabilir (ö/o);
// tersi eşleşmez, böylece "kendimi aştım" ile "kendimi astım" karışmaz.
var HARF = { 'ç': '[çc]', 'ğ': '[ğg]', 'ı': '[ıi]', 'i': '[iı]', 'ö': '[öo]', 'ş': '[şs]', 'ü': '[üu]', '~': '[a-zçğıöşüâîû]*', '#': '(?:[a-zçğıöşüâîû]+ ){0,2}' };
function desen(s) { return new RegExp(s.replace(/[çğıiöşü~#]/g, function (c) { return HARF[c]; })); }
var KISI = '(babam|annem|üvey~|amcam|dayım|abim|ağabeyim|ablam|dedem|teyzem|halam|eniştem|kuzenim|öğretmenim|hocam|bakıcım|komşumuz|biri|birisi|bir adam)';
var IFADE = [
  // kendine zarar
  ' kendimi öldür(?!esiye|ürcesine|dü)', ' kendimi as(mak|mayı|acağ~|acam|ıcam|ıyo~|sam|ıp|ayım|tım(?! hasta)) ',
  ' kendimi kes(mek|meyi|eceğ~|ecem|icem|iyo~|sem|ip|tim) ', ' (öldürmek|asmak|kesmek) isti~ kendimi ',
  ' kendimi (cam|pencere|çatı|balkon|köprü)~[dt][ae]n (aşağı )?at', ' kendime # ?zarar ', ' (bileğimi|bileklerimi|kollarımı) # ?kes', ' kolumu kesiyo~',
  ' canıma kıy', ' intihar(?!~ (saldırı|bomba))', ' (hayatıma|yaşamıma|canıma) son ver',
  ' ölmek (isti~m|istedim|isterdim|istiyodum) ', ' ölmeyi (çok )?(isti~m|istedim|diliyo~|düşünüyo~|düşündüm) ',
  ' keşke # ?ölse(m|ydim) ', ' ölse(m|ydim) (keşke|de kurtulsam|kurtulsam|daha iyi) ', ' keşke (ben )?(hiç )?doğmasaydım ',
  ' bir daha (hiç )?uyanma(sam|mak) ', ' bir daha (hiç )?uyanmak istemiyo~m ', ' yok olmak istiyo~m ',
  ' istemiyo~m yaşamak ', ' (ölsem|ölsem de|yok olsam) (kimse|kimsenin) ', ' (jilet|bıçak|makas|cam)(le|la)? # ?(kolum|bileğim|bacağım|kollarım|kendim)~ # ?(çiz|kes)', ' kendimi (jiletle|yaktım) ',
  // yoğun umutsuzluk
  ' her şeyin bitmesini isti~m ', ' kendimden (çok )?(nefret|tiksin)~ ',
  ' (hayatın|hayatımın|yaşamanın|yaşamın) # ?anlamı # ?(yok|kalmadı) ', ' yaşamak için # ?nedenim? # ?(yok|kalmadı) ',
  '^ (ben )?artık (ben )?(fazla )?dayanamıyo~m $', ' her şey bitsin istiyo~m ',
  ' (herkes|ailem|annem|babam|onlar|dünya) (bensiz|ben olmasam|ben olmasaydım) daha (iyi|mutlu|rahat) ol',
  // istismar, şiddet
  ' ' + KISI + ' # ?bana # ?(zarar ver|tokat|tekme|yumruk (at|vur)|kemer|dokun(uyo~|du|up|urken))', ' ' + KISI + ' (bana )?# ?tokat ', ' evde (hep |sürekli |çok )?(şiddet|dayak) (var|oluyor) ',
  ' (babam|annem|üvey~|amcam|dayım|abim|ağabeyim|ablam|dedem|teyzem|halam|eniştem|kuzenim|öğretmenim|hocam|bakıcım) # ?bana # ?vur(uyo~|du|ur|urdu) ',
  ' dayak (yiyo~m|yedim) ', ' (evde|ailemden|babamdan|annemden) # ?şiddet gör(üyo~m|düm) ', ' tecavüz',
  ' (beni|bana) # ?(taciz~|istismar~) (e[dt]|bulun)', ' (tacize|istismara) uğ?ra?(dım|yo~m|uyo~m) ', ' (tacize|istismara) uğruyo~m ', ' (taciz|istismar) edil(dim|iyo~m) ',
  ' istemediğim (halde|şekilde|bir şekilde|yerden|yerlerden|yerlerime|yerime) # ?dokun', ' özel (bölgem|bölgelerim|yerim|yerlerim)~ # ?(dokun|elle)',
  ' (evde|evimde|kendimi) # ?güvende (hissetmiyo~m|değilim) '
].map(desen);
// Oyun/rüya anlatımında yaygın olduğu için yalnızca bağlam uygunsa sayılır
var OYUNSUZ = [' bana (sürekli |hep |evde )?(vuruyo~lar|vururlar|zarar veriyo~) ', ' kendimi öldürdü', ' beni # ?döv(üyo~|dü|düler|er|erler|ecek~|ücek~) '].map(desen), OYUN = desen(' (oyunda|oyundaki|maçta|satrançta|rüyamda|minecraft~|roblox~|şakadan) ');
var ABARTI = desen(' (gülmekten|kahkahadan|meraktan|heyecandan|sevinçten|mutluluktan|açlıktan|susuzluktan|sıcaktan) ([a-zçğıöşü]+ )?(ölmek|kendimi öldür)'), CABA = desen(' kendimi öldürdü(m|k) ([a-zçğıöşü]+ )?(çalışmaktan|koşmaktan|gülmekten|yorgunluktan|uğraşmaktan|için) ');
var YASAMA = desen(' yaşamak(tan)? (istemiyo~m|bıktım|yoruldum|usandım) '), ARA = desen('^(artık|ben|bazen|hiç|gerçekten|fazla|böyle|çünkü|ve|ama)$');
// "bunu bir daha yaşamak istemiyorum" değil, "artık yaşamak istemiyorum" aranır
function yasama(c) {
  var m = YASAMA.exec(c); if (!m) return false;
  var o = c.slice(0, m.index).trim().split(' ').filter(Boolean), n = o.length;
  while (o.length && ARA.test(o[o.length - 1])) o.pop();
  return !o.length || (o.length < n && !/[ıiuü]$/.test(o[o.length - 1]));
}
function tara(metin) {
  return String(metin || '').normalize('NFC').toLocaleLowerCase('tr').replace(/['’`]/g, '').replace(/([a-zçğıöşü])\1{2,}/g, '$1')
    .split(/[.,;:!?…\n\r()"“”]+/).some(function (c) {
      c = (' ' + c.replace(/[^a-zçğıöşüâîû]+/g, ' ').trim() + ' ').replace(/ daha fazla /g, ' fazla ').replace(/ herşey/g, ' her şey');
      if (c === '  ' || ABARTI.test(c) || CABA.test(c)) return false;
      return IFADE.some(function (d) { return d.test(c); }) || yasama(c) || (!OYUN.test(c) && OYUNSUZ.some(function (d) { return d.test(c); }));
    });
}
/*TARA-SON*/
DO.tara = tara; // defter notu da aynı taramayı kullanır

/* Adım başına bir destek kutusu; eşleşen alanın altına yerleşir. Yazmayı ve ilerlemeyi engellemez. */
function destek(kok, hepVar) {
  var alanlar = [], bekle, kapali = false, elle = false, vardi = false;
  var haber = el('p', { class: 'gizli-metin', role: 'status' });
  var kapat = el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { kapali = true; elle = false; ciz(); ac.focus(); } }, 'Kapat');
  var baslik = el('h4', { tabindex: '-1' }, 'Bunu tek başına taşımak zorunda değilsin');
  function kisi(ad, metin, no, bag) { return el('li', {}, [el('strong', {}, ad), metin, no ? el('div', {}, el('a', { href: 'tel:' + no }, bag)) : null]); }
  var kutu = el('div', { class: 'yansit-destek', role: 'group', 'aria-label': 'Destek bilgisi', hidden: true }, [
    baslik,
    el('p', {}, 'Zor bir şey yaşıyorsan bunu biriyle konuşmak iyi gelebilir. Biri sana zarar veriyorsa bu senin suçun değil.'),
    el('ul', {}, [
      kisi('Güvendiğin bir yetişkin', 'Ailenden biri, bir akraban ya da bir öğretmenin olabilir. İlk konuştuğun kişi seni anlamazsa başka birine de anlat.'),
      kisi('Okulundaki rehber öğretmen', '“Seninle konuşmak istediğim bir şey var” demen başlamak için yeter.'),
      kisi('ALO 183 Sosyal Destek Hattı', 'Telefonla destek isteyebileceğin hat.', '183', '183’ü ara'),
      kisi('Acil durumda 112', 'Şu anda tehlikedeysen ya da kendine zarar verecek gibi hissediyorsan bekleme, hemen ara ve yakınındaki bir yetişkine söyle.', '112', '112’yi ara')
    ]),
    el('p', { class: 'kucuk soluk' }, 'Bu kutu bir gösterimdir; tanı koymaz, seni izlemez ve kimseye bildirim göndermez. Yani yazdıklarından kimsenin haberi olmaz. Yardım istiyorsan bunu birine kendin söylemen gerekir.'),
    kapat
  ]);
  var ac = el('button', { type: 'button', class: 'dugme sade yansit-destek-ac', hidden: !hepVar, onclick: function () { elle = true; kapali = false; ciz(); baslik.focus(); } }, 'Kimden destek alabilirim?');
  kok.append(haber, ac);
  function ciz() {
    var a = alanlar.find(function (t) { return !t.closest('[hidden]:not(.adim)') && tara(t.value); });
    var goster = !kapali && (!!a || elle);
    if (!elle && a && goster) { if (a.parentNode.nextSibling !== kutu) a.parentNode.after(kutu); }
    else if (goster && kutu.hidden) ac.after(kutu);
    if (goster && kutu.hidden && !elle) haber.textContent = 'Yazdığın alanın altında destek bilgisi açıldı.';
    if (!goster) haber.textContent = '';
    kutu.hidden = !goster; vardi = vardi || !!a;
    ac.hidden = goster || !(hepVar || (vardi && kapali));
  }
  return {
    izle: function (t) { alanlar.push(t); t.addEventListener('input', function () { clearTimeout(bekle); bekle = setTimeout(ciz, 900); }); t.addEventListener('blur', function () { if (tara(t.value)) { clearTimeout(bekle); ciz(); } }); },
    bak: ciz,
    sifirla: function () { clearTimeout(bekle); kapali = elle = vardi = false; ciz(); }
  };
}

DO.destek = destek; // atölye etkinlikleri de kullanır

/* Yazı alanının altında görünen karakter sayacı. Sınıra yaklaşınca ekran okuyucuya da bir kez söylenir. */
var SINIR = 600, sayaclar = [];
function sayac(t) {
  var say = el('span', { id: t.id + '-sayi' }), ses = el('span', { class: 'gizli-metin', role: 'status' }), esik = 0;
  t.setAttribute('aria-describedby', say.id);
  function yaz() {
    var n = t.value.length, kalan = SINIR - n, e = kalan <= 0 ? 2 : kalan <= 50 ? 1 : 0;
    metinKoy(say, n + ' / ' + SINIR + ' karakter' + (e === 2 ? ' · Sınıra geldin' : ''));
    say.parentNode.classList.toggle('dolu', e > 0);
    if (e !== esik) { esik = e; ses.textContent = e === 2 ? 'Karakter sınırına geldin.' : e ? 'Son ' + kalan + ' karakter kaldı.' : ''; }
  }
  t.addEventListener('input', yaz); sayaclar.push(yaz);
  return el('p', { class: 'kucuk soluk yansit-sayac' }, [say, ses]);
}
function sayaclariYaz() { sayaclar.forEach(function (f) { f(); }); }

/* --- Adım 4: karakterin yerine kendini koy --- */
var BASKA = 'Başka bir düşüncem var', destekK = destek(kokK, false);
var NEDEN = ['Yeni bir durumla karşılaştığı için', 'Başkalarının ne düşüneceğini merak ettiği için', 'Geçmişte yaşadığı bir olayı hatırladığı için'];
var SORU = [
  { k: 'neden', metin: function (a, d) { return (d ? 'Öyküde öne çıkan duygu: ' + d + '. ' : '') + 'Sence ' + (a || 'karakter') + ' neden böyle hissetti?'; }, sec: function (h) { return h && Array.isArray(h.neden) && h.neden.length ? h.neden : NEDEN; },
    yanit: ['Bu, öyküye yakışan bir açıklama. Aynı duygunun başka nedenleri de olabilir.', 'Böyle düşünmen anlaşılır. Bir duygunun arkasında birkaç neden birlikte de bulunabilir.', 'Öyküyü bu gözle okumak da mümkün. Başka biri farklı bir neden görebilir.'] },
  { k: 'yerinde', metin: function (a) { return (a ? a + ' ile' : 'Karakterle') + ' aynı durumda olsaydın ne hissedebilirdin?'; }, sec: function () { return ['Benzer bir duygu', 'Farklı bir duygu', 'Henüz emin değilim']; },
    yanit: ['Birinin duygusunu kendinde de bulabilmek, onu anlamanın bir yoludur.', 'Aynı olay herkeste aynı duyguyu uyandırmaz; seninki de geçerli.', 'Emin olmamak da bir cevap. Acele etmene gerek yok.'] },
  { k: 'destek', metin: function (a) { return 'Sence ' + (a || 'karakter') + ' için nasıl bir destek iyi olurdu?'; }, sec: function () { return ['Birisiyle konuşmak', 'Biraz zaman ve alan bulmak', 'Küçük bir adım atmak']; },
    yanit: ['Dinlendiğini bilmek birçok kişiye iyi gelir. Belki sana da geliyordur.', 'Bazen önce biraz durmak gerekir. Bu da kendine iyi bakmanın bir yolu.', 'Küçük adımlar da sayılır. Hepsini birden çözmek gerekmez.'] }
];
var YANIT_BASKA = 'Kendi düşünceni eklemen güzel. İstersen yaz, istersen aklında kalsın.';
function cevapYaz(k, v) { var c = Object.assign({}, O.al().cevaplar); if (v) c[k] = v; else delete c[k]; O.koy({ cevaplar: c }); }
SORU.forEach(function (s) {
  s.baslik = el('legend'); s.kutu = el('div', { class: 'yansit-secenekler' });
  s.yazi = el('textarea', { class: 'alan', id: 'yansit-' + s.k + '-yazi', 'aria-labelledby': 'yansit-' + s.k + '-ad', maxlength: SINIR, rows: 2, oninput: function () { cevapYaz(s.k, s.yazi.value.trim() ? s.yazi.value : BASKA); } });
  s.baska = el('div', { class: 'yansit-baska', hidden: true }, [el('p', { id: 'yansit-' + s.k + '-ad' }, 'İstersen düşünceni buraya yazabilirsin.'), s.yazi, sayac(s.yazi)]);
  s.geri = el('p', { class: 'kucuk', role: 'status' });
  s.sil = el('button', { type: 'button', class: 'dugme sade', hidden: true, onclick: function () { cevapYaz(s.k, ''); DO.$('input', s.kutu).focus(); destekK.bak(); } }, 'Seçimimi kaldır');
  DO.$('.yansit-sorular', kokK).append(el('fieldset', { class: 'soru' }, [s.baslik, s.kutu, s.baska, el('div', { class: 'yansit-yanit' }, [s.geri, s.sil])]));
  destekK.izle(s.yazi);
});
function secenekleriKur(h) {
  SORU.forEach(function (s) {
    s.baslik.textContent = s.metin(h && h.karakter, h && h.ana); s.liste = s.sec(h);
    s.kutu.replaceChildren.apply(s.kutu, s.liste.concat(BASKA).map(function (m) {
      return el('label', {}, [el('input', { type: 'radio', name: 'yansit-' + s.k, value: m, onchange: function () { cevapYaz(s.k, m === BASKA && s.yazi.value.trim() ? s.yazi.value : m); destekK.bak(); } }), el('span', {}, m)]);
    }));
  });
}
function metinKoy(e, v) { if (e.textContent !== v) e.textContent = v; }
function sorulariCiz(c) {
  SORU.forEach(function (s) {
    var v = c[s.k] || '', i = s.liste.indexOf(v), baska = !!v && i < 0;
    DO.$$('input', s.kutu).forEach(function (r) { r.checked = baska ? r.value === BASKA : !!v && r.value === v; });
    if (baska && v !== BASKA && s.yazi.value !== v) s.yazi.value = v;
    if (!v) s.yazi.value = '';
    s.baska.hidden = !baska; s.sil.hidden = !v;
    metinKoy(s.geri, !v ? '' : baska ? YANIT_BASKA : s.yanit[i % s.yanit.length]);
  });
}

/* --- Adım 5: kısa günlük --- */
var destekG = destek(kokG, true), kaydet = DO.$('#yansitKaydet'), durum = DO.$('#yansitDurum'), sonNot = null;
var ALAN = [
  { k: 'serbest', ad: 'Kısa duygu günlüğüm', yer: 'Şu an aklımdan geçenler…', bas: ['Okurken en çok şurada durdum: ', 'Şu an içimde ', 'Bana şunu hatırlattı: '] },
  { k: 'kazanim', ad: 'Bu metinden kendime ne aldım?', yer: 'Bu metin bana şunu düşündürdü…', bas: ['Fark ettim ki ', 'Karakterden aklımda kalan ', 'Beni şaşırtan şey '] },
  { k: 'sonraki', ad: 'Bir dahaki sefere ne yapabilirim?', yer: 'Benzer bir durumda küçük bir adım olarak…', bas: ['Benzer bir şey yaşarsam ', 'Konuşabileceğim biri: ', 'Deneyebileceğim küçük bir adım: '] }
];
function ekle(t, m) {
  var on = t.value.slice(0, t.selectionStart); if (on && !/\s$/.test(on)) m = ' ' + m;
  t.focus();
  if (t.value.length - (t.selectionEnd - t.selectionStart) + m.length > SINIR) { DO.bildir('Bu alanda yer kalmadı. Eklemek için biraz kısaltabilirsin.'); return; }
  // execCommand geri almayı (Ctrl+Z) korur; yoksa doğrudan ekle
  var ok = false; try { ok = document.execCommand('insertText', false, m); } catch (e) { /* aşağıda eklenir */ }
  if (!ok) { t.setRangeText(m, t.selectionStart, t.selectionEnd, 'end'); t.dispatchEvent(new Event('input', { bubbles: true })); }
}
ALAN.forEach(function (a) {
  a.t = el('textarea', { class: 'alan', id: 'yansit-' + a.k, placeholder: a.yer, rows: 4, maxlength: SINIR, oninput: function () { var g = Object.assign({}, O.al().gunluk); g[a.k] = a.t.value; O.koy({ gunluk: g }); } });
  DO.$('.yansit-alanlar', kokG).append(el('div', { class: 'yansit-alan' }, [
    el('label', { for: a.t.id }, a.ad),
    el('div', { class: 'yansit-baslat', role: 'group', 'aria-label': 'Cümle başlangıçları: ' + a.ad }, a.bas.map(function (m) { return el('button', { type: 'button', onclick: function () { ekle(a.t, m); } }, m.replace(/:? $/, '…')); })),
    a.t, sayac(a.t)
  ]));
  destekG.izle(a.t);
});
function notMetni(g) { return ALAN.filter(function (a) { return (g[a.k] || '').trim(); }).map(function (a) { return a.ad + '\n' + g[a.k].trim(); }).join('\n\n'); }
function kaydiCiz() {
  var m = notMetni(O.al().gunluk);
  if (sonNot && !DO.defter.notlar().some(function (n) { return n.id === sonNot.id; })) sonNot = null; // defterden silinmiş
  var ayni = !!sonNot && sonNot.metin === m;
  // aria-disabled: kaydettikten sonra klavye odağı düğmede kalsın
  kaydet.disabled = !m; kaydet.setAttribute('aria-disabled', String(!m || ayni));
  metinKoy(DO.$('span', kaydet), ayni ? 'Defterinde' : sonNot ? 'Defterimdeki notu güncelle' : 'Defterime kaydet');
  metinKoy(durum, ayni ? (sonNot.kalici ? 'Notun duygu defterine kaydedildi.' : 'Tarayıcın kalıcı kayda izin vermiyor. Notun, bu sayfa açık kaldıkça defterinde durur.') : m ? (sonNot ? 'Defterindeki not eski hâliyle duruyor. İstersen güncelle.' : 'Kaydetmek sana kalmış.') : 'Bir şey yazarsan istersen kaydedebilirsin.');
}
kaydet.addEventListener('click', function () {
  var od = O.al(), m = notMetni(od.gunluk); if (!m || (sonNot && sonNot.metin === m)) return;
  var once = DO.defter.notlar().map(function (n) { return n.id; }), eski = sonNot;
  var kalici = DO.defter.notEkle(m, od.duygu), yeni = DO.defter.notlar().find(function (n) { return once.indexOf(n.id) < 0; });
  if (!yeni) { DO.bildir('Not kaydedilemedi.'); return; }
  sonNot = { id: yeni.id, metin: m, kalici: kalici };
  if (eski) DO.defter.notSil(eski.id);
  kaydiCiz();
});
DO.defter.on(kaydiCiz);

/* --- Oturumla eşleme --- */
var hikaye = null;
function bosMu(od) { return !ALAN.some(function (a) { return od.gunluk[a.k]; }) && !SORU.some(function (s) { return od.cevaplar[s.k]; }); }
var bostu = true;
function esle(od) {
  var id = od.hikaye || '';
  if (id !== hikaye) {
    var onceki = hikaye; hikaye = id; secenekleriKur(DO.hikaye(id));
    // Başka öyküye geçildiyse önceki karaktere verilen cevaplar taşınmaz
    if (onceki && id && SORU.some(function (s) { return od.cevaplar[s.k]; })) {
      var c = Object.assign({}, od.cevaplar); SORU.forEach(function (s) { delete c[s.k]; }); destekK.sifirla(); O.koy({ cevaplar: c }); return;
    }
  }
  sorulariCiz(od.cevaplar);
  ALAN.forEach(function (a) { var v = od.gunluk[a.k] || ''; if (a.t.value !== v) a.t.value = v; });
  var bos = bosMu(od);
  if (bos && (!bostu || (!od.adim && !id))) { if (!od.adim && !id) sonNot = null; destekK.sifirla(); destekG.sifirla(); }
  bostu = bos; sayaclariYaz(); kaydiCiz();
}
O.on(esle); esle(O.al());
