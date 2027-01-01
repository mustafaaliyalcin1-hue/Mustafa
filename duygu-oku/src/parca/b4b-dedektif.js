// Duygu Dedektifi: puansız, süresiz. Cümle ve seçimler yalnızca bellekte; deftere sadece duygu adı eklenir.
var kok = DO.$('#dd-oyun'); if (!kok) return;
var el = DO.el, TUR = 5;
// o: ipucundan önce, i: ipucu ifadesi, s: sonra, a: ilişkili duygular, d: makul başka duygular, n: ipucu açıklaması,
// m: metindeki ipucu sorusu, g: başka birinin gözünden, q: karakter üzerine soru
var C = [
{ o: 'Sınıfın önünde konuşacağımı düşündükçe ', i: 'içim daralıyor', s: '.', a: ['Kaygı', 'Utanç', 'Tedirginlik'], d: ['Heyecan', 'Yalnızlık', 'Kararsızlık'],
  n: 'Karakter, olabilecekler hakkında endişe duyuyor olabilir. Beklenti, utanç ve merak bir arada bulunabilir.', m: '“İçim daralıyor” sözü ve konuşma beklentisi sana hangi ipuçlarını veriyor?',
  g: 'Onu dinleyecek bir sınıf arkadaşı bu anı nasıl görüyor olabilir?', q: 'Sence karakter neden böyle hissetti? Başka hangi duygu da eşlik ediyor olabilir?' },
{ o: 'Arkadaşım beni oyuna almayınca ', i: 'yumruklarımı sıktım', s: '.', a: ['Öfke', 'Yalnızlık', 'Hayal kırıklığı'], d: ['Üzüntü', 'Kıskançlık', 'Utanç'],
  n: 'Oyuna alınmamak haksızlık veya dışlanma gibi algılanmış olabilir. Öfkenin yanında yalnızlık ve hayal kırıklığı da bulunabilir.', m: 'Yumruklarını sıkması ve oyuna alınmaması sana hangi ipuçlarını veriyor?',
  g: 'Olayı oyundaki diğer çocukların gözünden düşünürsek neler değişebilir?', q: 'Sence karakter neden böyle tepki verdi?' },
{ o: 'Teneffüste herkes gruplar hâlindeydi, ben ', i: 'kendimi dışarıda kalmış hissettim', s: '.', a: ['Yalnızlık', 'Utanç', 'Özlem'], d: ['Üzüntü', 'Kaygı', 'Kıskançlık'],
  n: 'Karakter, kalabalığın içinde kendini dışarıda hissediyor olabilir. Bir gruba ait olma isteği de bulunabilir.', m: 'Grupların oluşması ve karakterin kendini anlatma biçimi ne söylüyor?',
  g: 'Yanındaki bir öğrenci onun ne hissettiğini fark etmiş olabilir mi?', q: 'Yanındaki öğrenci ona nasıl destek olabilir?' },
{ o: 'Kitabın son sayfasını çevirirken ', i: 'meraktan yerimde duramadım', s: '.', a: ['Merak', 'Heyecan', 'Hayret'], d: ['Umut', 'Kaygı', 'Sevinç'],
  n: 'Karakter, sonunda ne olacağını öğrenmek istiyor. Merakına heyecan eşlik edebilir.', m: 'Son sayfayı çevirme anı sana hangi beklentiyi düşündürüyor?',
  g: 'Onu o anda izleyen biri ne hissettiğini düşünürdü?', q: 'Sence karakterin merakını artıran şey ne olabilir?' },
{ o: 'Takıma seçilemeyince “', i: 'Beklediğim gibi olmadı', s: '” diye düşündüm.', a: ['Hayal kırıklığı', 'Üzüntü', 'Öfke'], d: ['Umut', 'Kıskançlık', 'Utanç'],
  n: 'Beklentinin gerçekleşmemesi hayal kırıklığı yaratabilir. Kişi aynı anda yeniden denemek için umut da hissedebilir.', m: 'Karakterin beklentisi ile yaşanan sonuç arasındaki fark ne?',
  g: 'Takıma seçilen bir arkadaşı bu ana nasıl bakıyor olabilir?', q: 'Karakterin kendine söyleyebileceği destekleyici bir cümle ne olabilir?' },
{ o: 'Herkesin içinde yanlış cevap verince ', i: 'yüzüm kızardı', s: '.', a: ['Utanç', 'Kaygı', 'Tedirginlik'], d: ['Öfke', 'Pişmanlık', 'Hayal kırıklığı'],
  n: 'Karakter, başkalarının kendisi hakkında ne düşündüğünü merak ediyor olabilir. Bedensel ipucu tek başına tek bir duyguyu kanıtlamaz.', m: 'Yanlış cevap vermek ve yüzünün kızarması hangi duyguları düşündürüyor?',
  g: 'Daha önce aynı şeyi yaşamış bir sınıf arkadaşı o anda ne düşünmüş olabilir?', q: 'Sınıftaki bir arkadaşı ona nasıl destek olabilirdi?' },
{ o: 'Yeni okula ilk gün girerken ', i: 'kalbim hızlı hızlı çarpıyordu', s: '.', a: ['Kaygı', 'Merak', 'Heyecan', 'Tedirginlik'], d: ['Umut', 'Özlem'],
  n: 'Yeni bir yere girmek hem endişe hem de keşfetme isteği yaratabilir. Aynı bedensel belirti farklı duygularla ilişkili olabilir.', m: 'Yeni okulun ilk günü olması sana hangi olasılıkları düşündürüyor?',
  g: 'Onu kapıda gören bir öğrenci, yeni gelen biri hakkında ne düşünebilir?', q: 'Bu his biraz merak, biraz kaygı olabilir mi?' },
{ o: 'Arkadaşımın başarısını görünce ', i: 'hem sevindim hem içim burkuldu', s: '.', a: ['Sevinç', 'Kıskançlık', 'Üzüntü', 'Hayranlık'], d: ['Umut', 'Hayal kırıklığı'],
  n: 'Bir başkası için sevinirken kendin için de bir şey istemen mümkün. Birden fazla duygu aynı anda yaşanabilir.', m: '“Hem… hem…” ifadesi duygular hakkında ne anlatıyor?',
  g: 'Başarılı olan arkadaşı onun bu karışık duygusunu bilse ne düşünürdü?', q: 'Karakter arkadaşını desteklerken kendi isteğini nasıl ifade edebilir?' },
{ o: 'Kırdığım vazoyu görünce ', i: 'yaptığıma çok üzüldüm', s: '.', a: ['Suçluluk', 'Pişmanlık', 'Tedirginlik', 'Üzüntü'], d: ['Utanç', 'Kaygı'],
  n: 'Karakter, davranışının sonucunu fark etmiş olabilir. Sorumluluk almak ve telafi etmek yeni bir adım olabilir.', m: 'Olay bir kaza olabilir mi? Karakterin tepkisi sana ne düşündürüyor?',
  g: 'Vazonun sahibi olanları nasıl karşılamış olabilir?', q: 'Karakter bunu telafi etmek için ne yapabilir?' },
{ o: 'Gösteri bitince ', i: 'omuzlarımdan yük kalktı', s: '.', a: ['Rahatlama', 'Gurur', 'Sevinç'], d: ['Hayret', 'Minnettarlık', 'Heyecan'],
  n: 'Zorlayıcı bir etkinlik tamamlandığında rahatlama ve başarma sevinci birlikte hissedilebilir.', m: 'Gösterinin bitmesi ve bedenin gevşemesi hangi duygulara işaret edebilir?',
  g: 'Onu seyircilerin arasından izleyen biri bu değişimi fark etmiş olabilir mi?', q: 'Karakter kendisiyle ilgili neyi fark etmiş olabilir?' },
{ o: 'Dedem eski okulunu anlatınca ', i: 'onu çok özlediğimi', s: ' fark ettim.', a: ['Özlem', 'Şefkat', 'Üzüntü'], d: ['Merak', 'Minnettarlık', 'Yalnızlık'],
  n: 'Bir kişiye duyulan sevgi ve yakınlık, uzaklıkla birlikte özleme dönüşebilir. Anılar hem sıcaklık hem hüzün verebilir.', m: 'Anlatılan anılar ve karakterin tepkisi neyi düşündürüyor?',
  g: 'Dedesi eski okulunu anlatırken neler hissetmiş olabilir?', q: 'Karakter özlemini nasıl paylaşabilir?' },
{ o: 'Arkadaşım bana yardım edince ', i: 'içim ısındı', s: '.', a: ['Minnettarlık', 'Sevinç', 'Şefkat', 'Rahatlama'], d: ['Umut', 'Hayret'],
  n: 'Destek görmek güven ve minnettarlık hissettirebilir. Karakter de başkasına destek olmak isteyebilir.', m: 'Yardım edilmesi karakterin düşüncesini nasıl değiştirmiş olabilir?',
  g: 'Yardım eden arkadaşı o anda neler hissetmiş olabilir?', q: 'Karakter teşekkürünü nasıl gösterebilir?' },
{ o: 'Hiç beklemediğim bir haber alınca ', i: 'şaşkınlıktan donakaldım', s: '.', a: ['Hayret', 'Heyecan', 'Kaygı'], d: ['Sevinç', 'Üzüntü', 'Merak'],
  n: 'Beklenmedik bir haber hem şaşkınlık hem de haberin içeriğine göre sevinç veya kaygı yaratabilir.', m: 'Karakterin henüz tepki verememesi ne anlatıyor?',
  g: 'Haberi veren kişi onun donakaldığını görünce ne düşünmüş olabilir?', q: 'Haberin iyi ya da zorlayıcı olması duyguyu nasıl değiştirebilir?' },
{ o: 'Zorlandığım konuyu sonunda anlayınca ', i: 'kendimle gurur duydum', s: '.', a: ['Gurur', 'Sevinç', 'Rahatlama'], d: ['Umut', 'Hayret', 'Minnettarlık'],
  n: 'Emek verdiğin bir konuda ilerlemek gurur ve rahatlama yaratabilir. Başarı yalnızca sonuçla değil, süreçle de ilgilidir.', m: '“Sonunda” sözü sana süreç hakkında ne düşündürüyor?',
  g: 'Çalışırken onu gören biri bu anı nasıl anlatırdı?', q: 'Karakter bu başarısında hangi emeğini fark ediyor olabilir?' },
{ o: 'Yeni kulübe katılmak istiyorum ama ', i: 'hangisini seçeceğimi bilemiyorum', s: '.', a: ['Kararsızlık', 'Heyecan', 'Merak', 'Tedirginlik'], d: ['Kaygı', 'Umut'],
  n: 'Birden fazla seçeneği istemek kararsızlık yaratabilir. Bilgi toplamak ve öncelikleri düşünmek yardımcı olabilir.', m: 'Birden fazla seçeneğin çekici olması ne hissettirebilir?',
  g: 'Kulüplerden birinde olan bir arkadaşı bu kararsızlığa nasıl bakabilir?', q: 'Karakter karar vermeden önce hangi bilgileri toplayabilir?' },
{ o: 'Küçük kardeşim ağlayınca ', i: 'ona sarılmak istedim', s: '.', a: ['Şefkat', 'Üzüntü'], d: ['Kaygı', 'Tedirginlik', 'Suçluluk', 'Merak'],
  n: 'Başkasının zorlandığını fark etmek sevgi, şefkat ve destek olma isteği doğurabilir.', m: 'Kardeşinin ağlaması karakterde hangi düşünceyi uyandırmış olabilir?',
  g: 'Küçük kardeşi o anda neye ihtiyaç duyuyor olabilir?', q: 'Karakter kardeşine sarılmadan önce neye dikkat etmeli?' },
{ o: 'Sahneye çıkmadan önce ', i: 'ellerim titriyordu', s: ', bitince gülümsedim.', a: ['Heyecan', 'Kaygı', 'Tedirginlik', 'Gurur', 'Rahatlama'], d: ['Utanç'],
  n: 'Bir duygu zaman içinde değişebilir. Başta gerginlik varken etkinliğin sonunda gurur veya rahatlama hissedilebilir.', m: 'Cümlenin başı ile sonu arasındaki fark ne?',
  g: 'Sahne arkasındaki bir arkadaşı bu değişimi nasıl anlatırdı?', q: 'Karakterin duygusu hangi noktada değişmeye başlamış olabilir?' },
{ o: 'Arkadaşım özür dileyince ', i: 'içimdeki kızgınlık azaldı', s: '.', a: ['Öfke', 'Rahatlama', 'Umut', 'Şefkat'], d: ['Üzüntü', 'Kararsızlık'],
  n: 'Özür duymak her şeyi hemen düzeltmeyebilir; ancak öfkenin azalmasına ve yeniden konuşma umuduna alan açabilir.', m: 'Özür dilenmesi duyguyu neden değiştirmiş olabilir?',
  g: 'Özür dileyen arkadaşı konuşmadan önce ve sonra neler hissetmiş olabilir?', q: 'Karakter, güvenin yeniden kurulması için neye ihtiyaç duyabilir?' },
{ o: 'Resmimi gören arkadaşım hayran kalınca ', i: 'çok mutlu oldum', s: '.', a: ['Sevinç', 'Gurur', 'Hayranlık'], d: ['Hayret', 'Minnettarlık', 'Utanç'],
  n: 'Emeğinin fark edilmesi sevinç ve gurur verebilir. Başkasının beğenisini takdir etmek de mümkündür.', m: 'Arkadaşının tepkisi karakter için neden anlamlı?',
  g: 'Resme bakan arkadaşı neyi fark etmiş ve ne hissetmiş olabilir?', q: 'Karakter kendi emeğini nasıl değerlendirebilir?' },
{ o: 'Yanlış anlaşıldığımı fark edince ', i: 'önce öfkelendim, sonra konuşmaya karar verdim', s: '.', a: ['Öfke', 'Kararsızlık', 'Umut', 'Rahatlama'], d: ['Hayal kırıklığı', 'Üzüntü'],
  n: 'Duygular ve davranışlar aynı şey değildir. Öfkeli hissetmek mümkündür; yine de nasıl davranacağını seçebilirsin.', m: 'Duygunun değişmesi davranış seçimini nasıl etkilemiş?',
  g: 'Onu yanlış anlayan kişi olanları nasıl görmüş olabilir?', q: 'Karakter sakinleşmek için hangi yolu deneyebilir?' },
{ o: 'Arkadaşımın cesaretini görünce ', i: 'ona hayran kaldım', s: '.', a: ['Hayranlık', 'Sevinç'], d: ['Hayret', 'Gurur', 'Umut', 'Kıskançlık'],
  n: 'Birinin davranışını takdir etmek, ondan ilham almana da yardımcı olabilir.', m: 'Hayranlık duyduğu davranış tam olarak ne olabilir?',
  g: 'Arkadaşı o anda kendini cesur hissediyor muydu, yoksa başka bir duygu da var mıydı?', q: 'Karakter arkadaşından hangi olumlu davranışı öğrenebilir?' }
];

// Kararlı karıştırma: aynı tohum hep aynı sırayı verir (her cümlenin seçenekleri yerinde kalır)
function karistir(d, t) { d = d.slice(); for (var k = d.length - 1; k > 0; k--) { t = (t * 1103515245 + 12345) % 2147483648; var r = Math.floor(t / 65536) % (k + 1), g = d[k]; d[k] = d[r]; d[r] = g; } return d; }
function ve(d) { return d.length < 2 ? d.join('') : d.slice(0, -1).join(', ') + ' ve ' + d[d.length - 1]; }
function nokta(ad) { return el('span', { class: 'nokta', 'data-kume': DO.duygu(ad).kume, 'aria-hidden': 'true' }); }
function tekil(d) { return d.filter(function (x, k) { return d.indexOf(x) === k; }); }

var sira = karistir(C.map(function (_, k) { return k; }), Math.floor(Math.random() * 1e6) + 1);
var gorulen = {}, tur = [], no = 0, inceleme = [], tazele = null;

function turKur() {
  var kalan = sira.filter(function (k) { return !gorulen[k]; });
  if (!kalan.length) { gorulen = {}; kalan = sira; }
  // Sona tek cümle kalmasın: 5 + 5 + 5 + 6
  tur = kalan.slice(0, kalan.length <= TUR + 1 ? kalan.length : TUR); no = 0; inceleme = [];
}
function odak(e) {
  e.focus({ preventScroll: true });
  var r = e.getBoundingClientRect(); if (r.top < 80 || r.top > innerHeight * .6) e.scrollIntoView({ block: 'start' });
}

function cumleCiz(odakla) {
  var c = C[tur[no]], kayit = { c: c, secim: [] }, acik = false, son = no === tur.length - 1;
  var cumle = el('p', { class: 'dd-cumle' }, [c.o, el('mark', {}, c.i), c.s]);
  var bas = el('div', { class: 'dd-bas', tabindex: '-1', role: 'group', 'aria-label': 'Cümle ' + (no + 1) + ' / ' + tur.length }, [
    el('div', { class: 'dd-ust' }, [el('p', { class: 'soluk kucuk' }, 'Cümle ' + (no + 1) + ' / ' + tur.length),
      el('div', { class: 'dd-adim', 'aria-hidden': 'true' }, tur.map(function (_, k) { return el('span', { class: k < no ? 'gecti' : k === no ? 'simdi' : null }); }))]),
    cumle, el('p', { class: 'gizli-metin' }, 'İpucu ifadesi: “' + c.i + '”')]);

  var secenekler = el('div', { class: 'dd-secenekler', role: 'group', 'aria-labelledby': 'dd-soru', 'aria-describedby': 'dd-yardim' },
    karistir(c.a.concat(c.d), tur[no] * 97 + 11).map(function (ad) {
      return el('button', { type: 'button', class: 'dd-sec', 'aria-pressed': 'false', onclick: function () {
        var k = kayit.secim.indexOf(ad); if (k < 0) kayit.secim.push(ad); else kayit.secim.splice(k, 1);
        this.setAttribute('aria-pressed', String(k < 0)); sayiYaz(); if (acik) { yanitYaz(); iliskiYaz(); ekleYaz(); }
      } }, [nokta(ad), el('span', {}, ad), DO.ikon('check')]);
    }));
  var sayi = el('p', { class: 'soluk kucuk dd-sayi' });
  function sayiYaz() { var n = kayit.secim.length; sayi.textContent = n ? n + ' duygu seçtin. Seçimini sonra da değiştirebilirsin.' : 'Henüz seçim yapmadın. Seçmeden de ipuçlarına bakabilirsin.'; }
  sayiYaz();
  var bakSira = el('div', { class: 'dd-sira dd-ileri' }, [
    el('button', { type: 'button', class: 'dugme', onclick: ac }, [DO.ikon('search'), 'İpuçlarına bak']),
    el('button', { type: 'button', class: 'dugme sade', onclick: ozetCiz }, 'Turu burada bitir'), sayi]);

  // Canlı bölge baştan DOM'da durur; yalnızca geri bildirim metni buraya yazılır
  var ipBas = el('h4', { tabindex: '-1' }, 'Metindeki ipucu: “' + c.i + '”'), canli = el('div', { class: 'dd-canli', 'aria-live': 'polite' }), yanit = el('p');
  var iliski = el('ul', { class: 'dd-iliski' }), ipDevam = el('div', { class: 'dd-secim' }, [el('p', {}, el('strong', {}, 'Bu ipucuyla ilişkilendirilebilecek duygular')), iliski, el('p', { class: 'soluk' }, c.m)]);
  var ipucu = el('div', { class: 'dd-kapali' }, [ipBas, canli, ipDevam]);
  var goz = el('div', { class: 'dd-goz' }, [el('h4', {}, 'Başka birinin gözünden'), el('p', {}, c.g), el('p', {}, c.q),
    el('label', { for: 'dd-dusunce' }, 'Düşüncen (isteğe bağlı)'),
    el('textarea', { class: 'alan', id: 'dd-dusunce', autocomplete: 'off', 'aria-describedby': 'dd-dusunce-not' }),
    el('p', { class: 'soluk kucuk', id: 'dd-dusunce-not' }, 'Yazdıkların kaydedilmez. Bu cümleden ayrılınca silinir.')]);
  var ekle = el('div', { class: 'dd-sira' }), ekleKutu = el('div', { class: 'dd-ekle' }, [el('h4', {}, 'Duygu defterine ekle'), ekle]);
  var ileri = el('div', { class: 'dd-sira dd-ileri' }, [
    el('button', { type: 'button', class: 'dugme', onclick: function () { if (son) ozetCiz(); else { no++; cumleCiz(true); } } }, son ? 'Turu bitir' : ['Sonraki cümle', DO.ikon('arrow-right')]),
    son ? null : el('button', { type: 'button', class: 'dugme sade', onclick: ozetCiz }, 'Turu burada bitir')]);
  [ipBas, ipDevam, goz, ekleKutu, ileri].forEach(function (e) { e.hidden = true; });

  function yanitYaz() {
    var uyan = kayit.secim.filter(function (x) { return c.a.indexOf(x) > -1; }), baska = kayit.secim.filter(function (x) { return c.a.indexOf(x) < 0; }), t = [];
    if (uyan.length) t.push('Seçtiğin ' + ve(uyan) + ', metindeki ipucuyla ilişkilendirilebilir.');
    if (baska.length) t.push(ve(baska) + ': bu da farklı bir yorum. Cümlede sana bunu düşündüren ne oldu?');
    if (!t.length) t.push('Henüz bir duygu seçmedin. İstersen ipucuna baktıktan sonra da seçebilirsin.');
    t.push('Birden fazla duygu birlikte yaşanabilir.');
    yanit.textContent = t.join(' ');
  }
  function iliskiYaz() {
    iliski.replaceChildren.apply(iliski, c.a.map(function (ad) {
      return el('li', {}, [nokta(ad), el('span', {}, [el('strong', {}, ad), ': ' + DO.duygu(ad).kisa.toLocaleLowerCase('tr') + '.', kayit.secim.indexOf(ad) > -1 ? el('span', { class: 'soluk' }, ' (senin de aklına geldi)') : null])]);
    }));
  }
  function ekleYaz() {
    if (!kayit.secim.length) { ekle.replaceChildren(el('p', { class: 'soluk' }, 'Yukarıdan bir duygu seçersen buradan defterine ekleyebilirsin.')); return; }
    var odakta = ekle.contains(document.activeElement) ? document.activeElement.dataset.ad : null;
    ekle.replaceChildren.apply(ekle, kayit.secim.map(function (ad) {
      var v = DO.defter.var(ad);
      return el('button', { type: 'button', class: 'dugme ikincil', 'data-ad': ad, 'aria-disabled': v ? 'true' : null, onclick: function () {
        if (DO.defter.ekle(ad, 'oyun')) DO.bildir(ad + ' duygu defterine eklendi.');
      } }, [v ? DO.ikon('check') : DO.ikon('plus'), v ? ad + ' defterinde' : ad]);
    }));
    if (odakta) { var b = DO.$$('button', ekle).find(function (x) { return x.dataset.ad === odakta; }); if (b) b.focus({ preventScroll: true }); }
  }
  function ac() {
    acik = true; gorulen[tur[no]] = 1; inceleme.push(kayit); bakSira.hidden = true;
    ipucu.className = 'dd-ipucu'; [ipBas, ipDevam, goz, ekleKutu, ileri].forEach(function (e) { e.hidden = false; });
    iliskiYaz(); ekleYaz(); yanitYaz(); canli.append(el('p', {}, c.n), yanit); odak(ipBas);
  }
  tazele = function () { if (acik) ekleYaz(); };
  kok.replaceChildren(bas, el('div', { class: 'dd-secim' }, [el('h4', { id: 'dd-soru' }, 'Karakter neler hissediyor olabilir?'),
    el('p', { class: 'soluk kucuk', id: 'dd-yardim' }, 'İşaretli ifade senin ipucun. Birden fazla duygu seçebilirsin.'), secenekler]), bakSira, ipucu, goz, ekleKutu, ileri);
  if (odakla) odak(bas);
}

function ozetCiz() {
  var duygular = tekil([].concat.apply([], inceleme.map(function (k) { return k.secim; }))), n = inceleme.length;
  var birlikte = inceleme.filter(function (k) { return k.secim.length > 1; }).length, kalan = C.length - Object.keys(gorulen).length;
  var bas = el('h4', { tabindex: '-1' }, n ? 'Bu turda neler düşündün?' : 'Turu bitirdin'), hafta = el('p', { class: 'soluk' });
  tazele = function () {
    var h = DO.defter.haftalik().kelimeler.length;
    hafta.textContent = h ? 'Bu hafta duygu defterine ' + h + ' farklı duygu sözcüğü ekledin.' : 'Bu hafta duygu defterine eklediğin bir sözcük yok. İstersen okurken ilgini çeken bir duyguyu ekleyebilirsin.';
  };
  tazele();
  kok.replaceChildren.apply(kok, [bas,
    el('p', {}, !n ? 'Bu turda bir ipucuna bakmadın. Hazır hissettiğinde yeni bir tura başlayabilirsin.'
      : duygular.length ? 'Bu turda ' + n + ' cümle okudun ve ' + duygular.length + ' farklı duygu düşündün:' : 'Bu turda ' + n + ' cümlenin ipuçlarına baktın. Duygu seçmeden okumak da bir yol.'),
    duygular.length ? el('ul', { class: 'dd-etiketler', 'aria-label': 'Düşündüğün duygular' }, duygular.map(function (ad) { return el('li', { class: 'etiket' }, [nokta(ad), ad]); })) : null,
    birlikte ? el('p', {}, birlikte + ' cümlede birden fazla duyguyu bir arada düşündün.') : null,
    duygular.length ? el('dl', { class: 'dd-ozet' }, inceleme.map(function (k) { return el('div', {}, [el('dt', {}, '“' + k.c.i + '”'), el('dd', {}, k.secim.length ? k.secim.join(', ') : 'Duygu seçmedin')]); })) : null,
    hafta,
    el('p', { class: 'soluk' }, kalan ? 'Yeni turda daha önce ipucuna bakmadığın cümleler gelir. Burada bırakıp okumaya dönmek de iyi bir seçim.' : 'Bütün cümleleri gördün. Yeni tura başlarsan cümleler baştan gelir; bu kez başka duygular da düşünebilirsin.'),
    el('div', { class: 'dd-sira dd-ileri' }, [
      el('button', { type: 'button', class: 'dugme', onclick: function () { turKur(); cumleCiz(true); } }, 'Yeni tur'),
      el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { DO.defter.ac('kelimeler'); } }, [DO.ikon('notebook-pen'), 'Duygu defterimi aç'])])
  ].filter(Boolean));
  odak(bas);
}

DO.defter.on(function () { if (tazele) tazele(); });
turKur(); cumleCiz(false); kok.hidden = false;
