// DUYGU BULMACASI — her bulmaca bir apartman, her hücre bir pencere; harf yazılınca ışık yanar.
var KAPAK = '<svg viewBox="0 0 320 180"><defs><linearGradient id="dbk-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2b52"/><stop offset="1" stop-color="#7a5f86"/></linearGradient></defs><rect width="320" height="180" fill="url(#dbk-g)"/><circle cx="268" cy="36" r="15" fill="#ffe9b8"/><circle cx="262" cy="32" r="13" fill="#2a3258"/><g fill="#ffe9b8"><circle cx="30" cy="24" r="1.4"/><circle cx="66" cy="44" r="1.1"/><circle cx="222" cy="18" r="1.3"/><circle cx="298" cy="72" r="1.2"/><circle cx="46" cy="70" r="1"/></g>' +
 '<path d="M0 104h26V88h30v30h20v62H0zM244 180v-74h22V92h30v22h24v66z" fill="#2c2f58"/><g fill="#e9b765"><path d="M10 116h7v9h-7zM36 100h7v9h-7zM36 132h7v9h-7zM276 104h7v9h-7zM254 124h7v9h-7zM300 128h7v9h-7z"/></g>' +
 '<path d="M66 46L84 24h152l18 22z" fill="#a8452f"/><path d="M75 35h170" stroke="#8a3524" stroke-width="2"/><path d="M200 8h16v18h-16z" fill="#7c3b2d"/><path d="M197 5h22v5h-22z" fill="#5e2b20"/><g transform="translate(56 -1) scale(.5)" fill="#17182c"><path d="M104 51c-3-15 4-25 15-26-3-5-3-10-1-15l6 5h7l6-5c3 9 2 15-3 19 5 7 6 14 5 22z"/><path d="M106 48c-13 4-22-3-17-14" stroke="#17182c" stroke-width="5" stroke-linecap="round" fill="none"/></g><path d="M72 46h176v124H72z" fill="#94503d"/><path d="M72 46h176v5H72z" fill="#73392b"/>' +
 (function () { // pencereler: küçük bir çapraz bulmaca örgüsü
  var r = ['.xxxxx..', '..x..x..', 'xxxx.xxx', '..x..x..', '..xxxxx.'], s = ''; r.forEach(function (satir, y) { satir.split('').forEach(function (c, x) { var X = 78 + x * 20.6, Y = 56 + y * 20.4, y2 = '78,30,10,52,63,24,45'.indexOf(x + '' + y) < 0; if (c === 'x') s += '<rect x="' + X + '" y="' + Y + '" width="18" height="17.6" rx="2" fill="' + (y2 ? '#ffd686' : '#1c2947') + '" stroke="#f1dfc0" stroke-width="1.6"/>' + (y2 ? '<path d="M' + (X + 1) + ' ' + (Y + 1) + 'h7l-7 7zM' + (X + 17) + ' ' + (Y + 1) + 'h-7l7 7z" fill="#d9774f"/>' : ''); else if ((x * 5 + y * 3) % 4 === 1) s += '<path d="M' + (X + 3) + ' ' + (Y + 7) + 'h8M' + (X + 7) + ' ' + (Y + 11) + 'h8" stroke="#7d402f" stroke-width="1.6"/>'; }); }); return s; })() +
 '<path d="M0 166h320v14H0z" fill="#23264a"/><path d="M40 166v-20" stroke="#4a3a35" stroke-width="4"/><circle cx="40" cy="138" r="15" fill="#2f5b52"/><circle cx="31" cy="146" r="10" fill="#386a5e"/><path d="M282 166v-44q0-7 9-7" stroke="#14172e" stroke-width="3" fill="none"/><circle cx="293" cy="119" r="13" fill="#ffd686" opacity=".28"/><circle cx="293" cy="119" r="5" fill="#ffe3a3"/></svg>';
var BOS = Array(73).join(' '), YON = ['Soldan sağa', 'Yukarıdan aşağı'], EN = 8, BOY = 9, ALFABE = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';
// Sözcük: [sözcük, x, y, yön (0 soldan sağa, 1 yukarıdan aşağı), tanım, örnek (* = sözcük)]. Kesişmeler programla doğrulandı.
var BULMACA = [
 { ad: 'Tanıdık Duygular', son: ['Umut', 'Merak', 'Sevinç'], soru: 'Bu sözcüklerden hangisi bugününe en yakın duruyor?', s: [
  ['UMUT', 2, 1, 0, 'Güzel bir şeyin olabileceğine duyulan inanç', '“Belki bu sefer olur” derken içinde bir * vardır.'],
  ['GÜLÜŞ', 0, 3, 0, 'Birinin gülme biçimi', 'Kapının ardındaki o neşeli * dedesine aitti.'],
  ['ŞANS', 4, 5, 0, 'Talih; rastlantıyla gelen iyi durum', 'Otobüse son anda yetişince “Ne *!” dedik.'],
  ['MERAK', 0, 6, 0, 'Bir şeyi öğrenme, anlama isteği', 'Kapalı kutuyu görünce içinde bir * uyandı.'],
  ['SEVİNÇ', 0, 8, 0, 'İstediğin bir şey olduğunda duyduğun coşku', 'Takım arkadaşları * içinde birbirine sarıldı.'],
  ['İLGİ', 0, 1, 1, 'Dikkatini bir şeye ya da birine yöneltme', 'Yeni kurulan satranç kulübü büyük * gördü.'],
  ['MUTLU', 2, 0, 1, 'Yaşadığı andan hoşnut, sevinçli', 'Dedesiyle bahçede çalışırken kendini * hissediyor.'],
  ['ŞAŞKIN', 4, 3, 1, 'Beklemediği bir şey karşısında ne yapacağını bilemeyen', 'Işıklar birden yanınca * gözlerle çevresine baktı.'],
  ['YALNIZ', 6, 2, 1, 'Yanında kimse olmayan ya da kendini öyle hisseden', 'İnsan kalabalıkta bile kendini * hissedebilir.'],
  ['NEŞE', 1, 5, 1, 'Gülüp şakalaşmaya götüren keyifli hâl', 'Kuzenler gelince eve * doldu.']] },
 { ad: 'Dostluk Bağları', son: ['Şefkat', 'Minnettarlık', 'Özlem'], soru: 'Bu sözcüklerden birini okuyunca aklına kim geldi?', s: [
  ['KÜS', 2, 0, 0, 'Dargın; karşısındakiyle konuşmayan', 'Yan yana oturuyorlardı ama üç gün * kaldılar.'],
  ['ÖZÜR', 4, 1, 0, 'Bir kusurun bağışlanması için söylenen söz', 'Topu cama çarpınca komşudan * diledi.'],
  ['SIR', 0, 2, 0, 'Herkese söylenmeyen, gizli tutulan şey', 'Doğum günü sürprizini bir * gibi sakladılar.'],
  ['EMEK', 0, 4, 0, 'Bir iş için harcanan güç ve özen', 'Dostluk da bahçe gibidir, * ister.'],
  ['VEFA', 4, 5, 0, 'Sevgiyi, dostluğu unutmayıp sürdürme', 'Yıllar sonra ilk öğretmenini araması bir * örneğiydi.'],
  ['SAYGI', 2, 7, 0, 'Değer verip özenli davranmaya götüren duygu', 'Aynı fikirde değildi ama sözüne * gösterdi.'],
  ['DESTEK', 0, 0, 1, 'Yardım; zorlanana güç veren şey ya da kişi', 'Provada takılınca arkadaşları ona * oldu.'],
  ['KARDEŞ', 2, 0, 1, 'Annesi ya da babası ortak olan çocuklardan her biri', 'Çok yakın arkadaşlar “* gibiyiz” der.'],
  ['SÖZ', 4, 0, 1, 'Bir şeyi yapacağını kesin olarak bildirme', 'Cumartesi mutlaka geleceğine * verdi.'],
  ['ARKADAŞ', 7, 0, 1, 'Birlikte vakit geçirdiğin, yakınlık kurduğun kişi', 'Sırasını paylaştığı çocuk zamanla iyi bir * oldu.'],
  ['SEVGİ', 5, 4, 1, 'Birine yakınlık ve bağlılık duymaya götüren duygu', 'Ninesinin ördüğü atkının her ilmeğinde * vardı.'],
  ['BAĞ', 3, 6, 1, 'İnsanları birbirine yaklaştıran ilişki', 'Aynı kitabı sevmek aralarında bir * kurdu.']] },
 { ad: 'İçimdeki Hava', son: ['Rahatlama', 'Kaygı', 'Tedirginlik'], soru: 'Bugün içindeki hava bu sözcüklerden hangisine benziyor?', s: [
  ['HUZUR', 3, 0, 0, 'İç rahatlığı, dirlik', 'Dışarıda kar yağarken evde bir * vardı.'],
  ['MOLA', 0, 1, 0, 'Kısa dinlenme arası', 'Yokuşun ortasında beş dakika * verdik.'],
  ['FERAH', 3, 2, 0, 'Geniş, havadar; insanın içini açan', 'Pencereyi açınca oda * bir yer oldu.'],
  ['NEFES', 1, 4, 0, 'Soluk', 'Sahneye çıkmadan önce derin bir * aldı.'],
  ['UYKU', 3, 6, 0, 'Bedenin ve zihnin dinlendiği, gözlerin kapandığı hâl', 'Gezi sabahını düşünmekten gözüne * girmedi.'],
  ['DENGE', 3, 8, 0, 'İki yanı eşit tutma, devrilmeden durma', 'Ders ile oyun arasında bir * kurmaya çalışıyor.'],
  ['ENDİŞE', 1, 3, 1, 'Kaygı; “Kötü bir şey mi oldu?” düşüncesi', 'Servis gecikince içini bir * kapladı.'],
  ['HAFİF', 3, 0, 1, 'Ağır olmayan', 'Derdini anlatınca kendini daha * hissetti.'],
  ['SAKİN', 5, 4, 1, 'Telaşsız, durgun, gürültüsüz', 'Deniz bu sabah çarşaf gibi, çok *.'],
  ['RAHAT', 7, 0, 1, 'Sıkıntısı, gerginliği olmayan', 'Sunumu bitince * bir soluk aldı.']] },
 { ad: 'İnce Farklar', son: ['Özlem', 'Hayranlık', 'Üzüntü'], soru: 'Hangi sözcüğü bundan sonra kendi cümlende kullanmak istersin?', s: [
  ['GIPTA', 3, 0, 0, 'Kötülük düşünmeden imrenme', 'Gitar çalışına * ile baktım; ben de öğrenmek istedim.'],
  ['HÜZÜN', 0, 3, 0, 'İnsanın içine çöken sessiz üzgünlük', 'Son gün boş sınıfa bakınca içine bir * çöktü.'],
  ['İNAT', 4, 6, 0, 'Bir düşüncede ya da davranışta ayak direme', 'Barışmak istiyordu ama * edip aramadı.'],
  ['TAKDİR', 0, 8, 0, 'Beğenip değerini bilme', 'Öğretmeni, harcadığı çabayı * etti.'],
  ['ÖVGÜ', 1, 0, 1, 'Birinin iyi yanını anlatan söz', 'Yazdığı şiir sınıftan bol bol * aldı.'],
  ['GÖNÜL', 3, 0, 1, 'Yürek; sevginin, isteğin, kırgınlığın yeri', 'Kırılan bir * içten bir sözle yumuşayabilir.'],
  ['TASA', 6, 0, 1, 'Üzüntülü düşünce, kaygı', 'Yağmur başlayınca pikniği düşünüp * etti.'],
  ['HASRET', 0, 3, 1, 'Ayrılık uzadıkça büyüyen özlem', 'Uzak şehirdeki ablasına * kaldı.'],
  ['SİTEM', 7, 4, 1, 'Kırıldığını öfkelenmeden söyleme', '“Beni hiç aramadın” deyişinde ince bir * vardı.'],
  ['ONUR', 5, 5, 1, 'İnsanın kendine duyduğu saygı', 'Okulunu temsil etmek onun için bir * oldu.'],
  ['ŞEVK', 2, 5, 1, 'Güçlü istek, heves', 'Koro ilk alkıştan sonra daha büyük bir * ile söyledi.']] }
];
/* ---------- Çatılar ve sokak ---------- */
function yildiz(l) { return '<g fill="#ffe9b8">' + l.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (p[2] || 1.4) + '"/>'; }).join('') + '</g>'; }
function lambalar(y) { var s = '<g class="db-son"><path d="M14 ' + y + 'q49 22 98 0t98 0 98 0 98 0" fill="none" stroke="#1a1a2c" stroke-width="1.5"/>', r = ['#ffd686', '#f39a7a', '#9fd8c4']; for (var i = 0; i < 16; i++) { var k = (i % 4 + .5) / 4, yy = y + (Math.floor(i / 4) % 2 ? -1 : 1) * 44 * k * (1 - k); s += '<circle cx="' + (14 + i * 24.5 + 12) + '" cy="' + (yy + 5) + '" r="4.5" fill="' + r[i % 3] + '"/>'; } return s + '</g>'; }
var AY = '<circle cx="368" cy="24" r="14" fill="#ffe9b8"/>';
var KORKULUK = '<path d="M4 78h412v18H4z" fill="var(--db-koyu)"/><path d="M4 78h412v5H4z" fill="#fff" opacity=".16"/>';
var CATI = [
 yildiz([[34, 20], [80, 34, 1], [176, 14], [232, 30, 1], [330, 40], [402, 52, 1]]) + AY + '<path d="M284 14h28v44h-28z" fill="#7c3b2d"/><path d="M279 9h38v8h-38z" fill="#5e2b20"/><path d="M2 96L44 50h332l42 46z" fill="#a8452f"/><path d="M33 62h354M22 74h376M11 86h398" stroke="#873422" stroke-width="2.5"/><path d="M44 50h332v5H44z" fill="#c9654a"/><path d="M104 51c-3-15 4-25 15-26-3-5-3-10-1-15l6 5h7l6-5c3 9 2 15-3 19 5 7 6 14 5 22z" fill="#17182c"/><path d="M106 48c-13 4-22-3-17-14" stroke="#17182c" stroke-width="5" fill="none"/><circle cx="124" cy="20" r="1.3" fill="#ffd686"/><circle cx="131" cy="20" r="1.3" fill="#ffd686"/>',
 yildiz([[26, 26, 1], [150, 16], [252, 22, 1], [404, 18]]) + '<circle cx="230" cy="26" r="13" fill="#ffe9b8"/><circle cx="224" cy="22" r="11.5" fill="#1c3a52"/><path d="M40 78V28M190 78V28" stroke="#c9b79a" stroke-width="4"/><path d="M40 32q75 12 150 0" stroke="#e8dcc4" stroke-width="1.5" fill="none"/><path d="M58 35l10-1 4 4h6l4-3 10 2-3 10-6-2v20H67V44l-6 2z" fill="#e58a6b"/><path d="M106 38h22l-2 26h-7l-2-15-2 15h-7z" fill="#8fc3cf"/><path d="M142 37h10v15l7 5-3 6h-14z" fill="#f0d28c"/><path d="M165 36h9v14l7 5-3 6h-13z" fill="#f0d28c"/><path d="M296 44l34-20 34 20z" fill="#a8583c"/><path d="M302 44h56v34h-56z" fill="#d9b98a"/><g fill="#4a3527"><circle cx="318" cy="56" r="6"/><circle cx="342" cy="56" r="6"/><path d="M306 68h48v3h-48z"/></g>' + KORKULUK + '<path d="M256 78c-2-9 4-14 12-13 1-5 8-6 9-1l5 2-5 2c0 6-4 10-10 10zM386 78c-2-8 3-12 10-11 1-5 7-5 8-1l4 2-4 1c0 5-3 9-8 9z" fill="#e6e8ee"/>',
 '<g fill="#8fa0b4" opacity=".55"><path d="M20 40q-2-16 16-16 8-14 24-6 18-2 18 12 14 0 12 12H22zM250 26q0-12 14-11 8-11 20-4 14-1 14 9 10 0 9 8h-56z"/></g>' + yildiz([[140, 18], [196, 34, 1], [330, 12, 1], [404, 40]]) + '<circle cx="368" cy="24" r="14" fill="#ffe9b8"/><circle cx="361" cy="20" r="12.5" fill="#24414a"/><path d="M58 78V60M98 78V60M58 74l40-12M98 74L58 62" stroke="#6b4a35" stroke-width="4"/><path d="M50 32h56v30H50z" fill="#9a6b48"/><path d="M50 40h56M50 54h56M64 32v30M78 32v30M92 32v30" stroke="#74492f" stroke-width="2"/><path d="M46 33l32-15 32 15z" fill="#5d3f2c"/><path d="M212 76l24-40" stroke="#d8c7a5" stroke-width="3.5"/><path d="M196 34q22-26 50-9 24 17 12 46-10-9-19-8-6-10-18-10-8-13-25-19z" fill="#d9694f"/><path d="M239 63q-6-10-18-10 2-22 25-28 10 18-7 38z" fill="#f0c9a0"/><path d="M300 78V54" stroke="#aeb9bd" stroke-width="4"/><path d="M286 38q-2 24 24 24z" fill="#cfd8da"/><path d="M298 50l12-12" stroke="#cfd8da" stroke-width="2.5"/><circle cx="311" cy="37" r="3" fill="#e58a6b"/>' + KORKULUK,
 yildiz([[22, 18], [52, 44, 1], [96, 12, 1.8], [128, 30, 1.8], [164, 20, 1.8], [188, 42, 1.8], [226, 38, 1.8], [262, 12, 1], [392, 14], [340, 32, 1], [406, 50, 1]]) + '<path d="M96 12l32 18 36-10 24 22 38-4" stroke="#ffe9b8" stroke-width="1" fill="none" opacity=".55"/><path d="M300 78l12-28 14 28M312 50v28" stroke="#c9b79a" stroke-width="3.5" fill="none"/><path d="M283 56l44-30 8 12-44 28z" fill="#8fb7c9"/><path d="M325 24l13-8 11 17-13 8z" fill="#5f8ba0"/><path d="M276 56l8-5 7 10-8 5z" fill="#3f5f70"/><path d="M352 78V64h26v14M349 60h32v5h-32z" fill="#a5694a"/><path d="M36 78l-4-20h30l-4 20z" fill="#b5583f"/><path d="M47 58c-2-14-12-14-14-22 10 0 14 6 15 12 0-10 4-16 12-18 1 12-8 14-9 28z" fill="#5fa07d"/>' + KORKULUK
];
var AGAC = ['<path d="M44 48V26" stroke="#4a3a35" stroke-width="6"/><circle cx="44" cy="12" r="19" fill="#2f5b52"/><circle cx="30" cy="22" r="13" fill="#386a5e"/><circle cx="58" cy="22" r="12" fill="#386a5e"/>', '<path d="M26 48V30M26 34l40 0M66 48V30M22 26h48" stroke="#c99a62" stroke-width="4"/>', '<g fill="none" stroke="#e8dcc4" stroke-width="3"><circle cx="30" cy="36" r="11"/><circle cx="66" cy="36" r="11"/><path d="M30 36l10-18h18l8 18M40 18l10 18h-20M58 18l-8 18M38 14h8M56 12h8"/></g>', '<path d="M24 48V28h44v20z" fill="#8a5a3c"/><g fill="#5fa07d"><circle cx="32" cy="22" r="9"/><circle cx="46" cy="18" r="11"/><circle cx="60" cy="22" r="9"/></g><g fill="#f0b7c4"><circle cx="32" cy="18" r="3"/><circle cx="47" cy="12" r="3"/><circle cx="60" cy="19" r="3"/></g>'];
function sokak(i) { return '<svg class="db-sokak" viewBox="0 0 420 60" aria-hidden="true"><path d="M11 0h398v48H11z" fill="var(--db-duvar)"/><path d="M11 38h398v10H11z" fill="var(--db-koyu)"/><path d="M184 48V8q26-14 52 0v40z" fill="#f1dfc0"/><path class="db-kapi" d="M189 48V12q21-10 42 0v36z"/><path d="M210 8v40" stroke="#f1dfc0" stroke-width="2.5"/><circle cx="205" cy="31" r="1.8" fill="#ffe3a3"/><circle cx="215" cy="31" r="1.8" fill="#ffe3a3"/>' + AGAC[i] + '<path d="M368 48V8q0-6-9-6" stroke="#17182c" stroke-width="4" fill="none"/><circle cx="357" cy="8" r="15" fill="#ffd686" opacity=".25"/><circle cx="357" cy="6" r="5.5" fill="#ffe3a3"/><path d="M0 48h420v12H0z" fill="#23264a"/><path d="M0 48h420v3H0z" fill="#8d8aa3"/><path d="M174 48h72v5h-72z" fill="#cfc3b4"/></svg>'; }
// Duvar süsleri (boş hücreler)
var SUS = ['<path d="M9 14h10M23 14h9M14 20h11M28 32h8M18 32h7M10 38h9" stroke="var(--db-koyu)" stroke-width="2.6"/>',
 '<path d="M14 27h16l-3 11H17z" fill="#d98a5f"/><path d="M12 24h20v4H12z" fill="#e8a279"/><path d="M22 24c-1-9-8-8-9-13 7 0 9 4 9 7 0-6 3-9 8-10 1 7-6 8-7 16z" fill="#7fc09a"/><path d="M8 38h28" stroke="#f1dfc0" stroke-width="2.5"/>',
 '<path d="M4 10q18 8 36 0" stroke="#f1dfc0" stroke-width="1.6" fill="none"/><path d="M10 13h9v11l5 4-2 5H10z" fill="#e9c46a"/><path d="M26 13h11v15H26z" fill="#9fc9d6"/>',
 '<path d="M22 6v8" stroke="#1d1d30" stroke-width="3"/><path d="M14 20q8-12 16 0z" fill="#1d1d30"/><path d="M14 20h16l6 18H8z" fill="#ffd686" opacity=".25"/><circle cx="22" cy="22" r="3.6" fill="#ffe3a3"/>',
 '<path d="M30 0c-6 10 4 14-3 24s-2 12-8 20" stroke="#4f8a6b" stroke-width="2.4" fill="none"/><g fill="#6fae88"><path d="M28 8c-8-3-10 2-10 6 6 0 9-2 10-6zM30 14c7-3 9 2 9 5-5 1-8-1-9-5zM26 24c-8-3-11 1-11 6 6 1 10-1 11-6zM25 30c7-2 9 3 8 6-5 0-8-2-8-6z"/></g>'];

DO.atolye.ekle({
 id: 'duygu-bulmacasi', ad: 'Duygu Bulmacası', oda: 'adlandir', ikon: 'puzzle', sure: '6 dk', sira: 5, kapak: KAPAK,
 ozet: 'Duygu sözcüklerini bul, apartmanın pencereleri birer birer yansın.',
 kur: function (kok, a) {
  function dg(o, ic) { o.type = 'button'; return a.el('button', o, ic); }
  var el = a.el, DAR = matchMedia('(pointer:coarse)').matches || innerWidth < 760, akilda = a.yukle(null);
  var kayit = akilda && Array.isArray(akilda.b) && akilda.b.length === BULMACA.length ? akilda : { son: -1, b: BULMACA.map(function () { return ''; }) };
  kayit.b = kayit.b.map(function (h) { return typeof h === 'string' && h.length === EN * BOY ? h : BOS; });
  // Bulmacaları hazırla: hücreler, numaralar
  var B = BULMACA.map(function (b, bi) {
   var h = {}, sz = b.s.map(function (s, i) { var o = { i: i, k: s[0], y: s[3], tanim: s[4], ornek: s[5] }; o.h = s[0].split('').map(function (c, n) { var id = (s[2] + (s[3] ? n : 0)) * EN + s[1] + (s[3] ? 0 : n); if (!h[id]) h[id] = { c: c, w: [null, null] }; h[id].w[s[3]] = o; return id; }); return o; });
   var no = 0; Object.keys(h).map(Number).sort(function (x, y) { return x - y; }).forEach(function (id) { var bas = sz.filter(function (o) { return o.h[0] === id; }); if (bas.length) { h[id].no = ++no; bas.forEach(function (o) { o.no = no; }); } });
   sz.sort(function (x, y) { return x.y - y.y || x.no - y.no; });
   return { i: bi, ad: b.ad, son: b.son, soru: b.soru, h: h, sz: sz };
  });
  var bul, harf, aktif, hucre, ornekMi, bak = {}, dugme = {}, satir = {}, bitti;
  function yonu(o) { return o.y ? 'yukarıdan aşağı' : 'soldan sağa'; }
  function tamam(o, b) { var d = b ? kayit.b[b.i] : harf; return o.h.every(function (id, n) { return d[id] === o.k[n]; }); }
  function kacTamam(b) { return b.sz.filter(function (o) { return tamam(o, b); }).length; }
  function hepsi(b) { return kacTamam(b) === b.sz.length; }

  /* ---------- İskelet ---------- */
  var secim = el('div', { class: 'db-secim', role: 'group', 'aria-label': 'Bulmacalar' });
  var bina = el('div', { class: 'db-bina' }), ipucu = el('p', { class: 'db-ipucu', 'aria-live': 'polite' }), durum = el('p', { class: 'db-durum', role: 'status' }), listeler = el('div', { class: 'db-listeler' }), sayac = el('p', { class: 'db-sayac' });
  function arac(ic, ad, f) { return dg({ class: 'dugme ikincil', onclick: f }, [ic, el('span', {}, ad)]); }
  var ornekD = arac(a.ikon('quote'), 'Örnek cümle', function () { ornekMi = !ornekMi; ipucuCiz(); goster(); });
  var harfD = arac(a.ikon('lightbulb'), 'Harf ver', harfVer), bakD = arac(a.ikon('search-check'), 'Kontrol et', kontrol);
  var tusD = arac(a.ikon('keyboard'), 'Harf tuşları', function () { panel.classList.toggle('acik'); tusD.setAttribute('aria-expanded', String(panel.classList.contains('acik'))); }); tusD.classList.add('db-tusac'); tusD.setAttribute('aria-expanded', 'false');
  function sabit(b) { b.addEventListener('mousedown', function (e) { e.preventDefault(); }); return b; } // odak pencerede kalsın
  var tuslar = el('div', { class: 'db-tuslar', role: 'group', 'aria-label': 'Türkçe harf tuşları' }, ALFABE.split('').map(function (c) { return sabit(dg({ 'aria-label': c + ' harfi', onclick: function () { yaz(c); } }, c)); }).concat(sabit(dg({ class: 'db-sil', onclick: sil }, [a.ikon('delete'), 'Sil']))));
  var panel = el('div', { class: 'db-panel' }, [
   el('div', { class: 'db-bas' }, [sabit(dg({ class: 'db-ok', 'aria-label': 'Önceki ipucu', onclick: function () { gez(-1); } }, a.ikon('chevron-left'))), ipucu, sabit(dg({ class: 'db-ok', 'aria-label': 'Sonraki ipucu', onclick: function () { gez(1); } }, a.ikon('chevron-right')))]),
   durum, el('div', { class: 'db-arac' }, [ornekD, harfD, bakD, tusD].map(sabit)), tuslar]);
  function sorma() { temizle.emin = false; temizle.lastChild.textContent = 'Pencereleri boşalt'; }
  var temizle = dg({ class: 'dugme sade', onclick: function () { if (!temizle.emin) { temizle.emin = true; temizle.lastChild.textContent = 'Bütün harfler silinsin mi? Evet, sil'; a.sonra(function () { sorma(); }, 5000); return; } sorma(); kayit.b[bul.i] = BOS; a.kaydet(kayit); ac(bul.i); durumYaz('Pencereler boş, yeniden başlayabilirsin.'); } }, [a.ikon('rotate-ccw'), el('span', {}, 'Pencereleri boşalt')]);
  var yazdir = document.documentElement.classList.contains('cercevede') ? null : dg({ class: 'dugme sade', onclick: function () { a.yazdir(kagit()); } }, [a.ikon('printer'), 'Kâğıda yazdır']);
  kok.append(el('p', { class: 'giris' }, 'Bir pencere seç, ipucunu oku, harfleri yaz. Her harf bir ışık yakar.'), DAR ? '' : el('p', { class: 'kucuk soluk db-klavye' }, 'Klavyede: ok tuşlarıyla gez, boşluk tuşuyla yönü değiştir, Enter ile sıradaki ipucuna geç.'), secim, el('div', { class: 'db-duzen' }, [bina, panel, listeler]), el('div', { class: 'at-dugmeler db-alt' }, [yazdir, temizle]));

  /* ---------- Çizim ---------- */
  function secimCiz() {
   var odakli = secim.contains(document.activeElement);
   secim.replaceChildren.apply(secim, B.map(function (b) {
    var t = kacTamam(b), n = b.sz.length, s = ''; for (var i = 0; i < 9; i++) s += '<rect x="' + (10 + i % 3 * 10) + '" y="' + (17 + Math.floor(i / 3) * 9) + '" width="7" height="6.5" rx="1" fill="' + (i < Math.round(t / n * 9) ? '#ffd686' : '#16233d') + '"/>';
    var r = el('span', { class: 'db-mini', 'data-b': b.i, 'aria-hidden': 'true' }); r.innerHTML = '<svg viewBox="0 0 46 46">' + (b.i ? '<path d="M5 9h36v6H5z" fill="var(--db-koyu)"/>' : '<path d="M3 15l7-10h26l7 10z" fill="#a8452f"/>') + '<path d="M7 14h32v32H7z" fill="var(--db-duvar)"/>' + s + '</svg>';
    return dg({ 'aria-pressed': String(b === bul), onclick: function () { ac(b.i); } }, [r, el('span', { class: 'db-ad' }, [b.ad, el('small', {}, t === n ? 'Işıkları yandı' : t ? t + ' / ' + n + ' sözcük' : n + ' sözcük')])]);
   })); if (odakli) secim.children[bul.i].focus({ preventScroll: true });
  }
  function ac(i) {
   bul = B[i]; harf = kayit.b[i].split(''); kayit.son = i; a.kaydet(kayit); bak = {}; ornekMi = false; bitti = hepsi(bul); dugme = {}; satir = {};
   var eski = kok.querySelector('.at-bitis'); if (eski) eski.remove();
   bina.dataset.b = i; var izgara = el('div', { class: 'db-izgara', role: 'group', 'aria-label': bul.ad + ' bulmacası. Ok tuşlarıyla gezin, boşlukla yönü değiştir, Enter ile sonraki ipucuna geç.' });
   for (var id = 0; id < EN * BOY; id++) {
    var h = bul.h[id];
    if (!h) { var d = el('span', { class: 'db-duvar', 'aria-hidden': 'true' }), z = (id % EN * 7 + Math.floor(id / EN) * 5 + i * 3) % 11, t = z < 4 ? 0 : z === 5 ? 1 : z === 7 ? 2 : z === 9 ? 3 : z === 10 ? 4 : -1; if (t >= 0) d.innerHTML = '<svg viewBox="0 0 44 44">' + SUS[t] + '</svg>'; izgara.append(d); continue; }
    izgara.append(dugme[id] = pencere(id, h));
   }
   bina.innerHTML = '<svg class="db-cati" viewBox="0 0 420 96" aria-hidden="true">' + CATI[i] + lambalar(i ? 84 : 58) + '</svg><div class="db-cephe"></div>' + sokak(i); bina.querySelector('.db-cephe').append(izgara);
   listeler.replaceChildren.apply(listeler, [sayac].concat([0, 1].map(function (y) { return el('section', {}, [el('h3', {}, YON[y]), el('ol', {}, bul.sz.filter(function (o) { return o.y === y; }).map(function (o) { satir[o.i] = dg({ onclick: function () { sozcukSec(o, true); } }); return el('li', {}, satir[o.i]); }))]); })));
   var ilk = bul.sz.find(function (o) { return !tamam(o); }) || bul.sz[0]; aktif = ilk; hucre = bosHucre(ilk); durumYaz(bitti ? 'Bu apartmanın bütün ışıkları yanıyor. Sözcüklere dokunup cümlelerini okuyabilirsin.' : ''); ciz(); secimCiz(); ipucuCiz();
  }
  function pencere(id, h) {
   return dg({ class: 'db-p', tabindex: '-1', onclick: function () { if (id === hucre && h.w[0] && h.w[1] && panel.classList.contains('dokunuldu')) aktif = h.w[aktif.y ? 0 : 1]; else if (!h.w[aktif.y] || aktif.h.indexOf(id) < 0) aktif = h.w[aktif.y] || h.w[aktif.y ? 0 : 1]; hucre = id; ornekMi = false; dokun(); durumYaz(''); guncel(true); } }, el('span', { class: 'db-cam' }, [h.no ? el('span', { class: 'db-no' }, String(h.no)) : null, el('span', { class: 'db-harf' })]));
  }
  function ciz() {
   Object.keys(dugme).forEach(function (id) {
    id = +id; var b = dugme[id], h = bul.h[id], c = harf[id], t = h.w.some(function (o) { return o && tamam(o); }), k = b.classList;
    b.querySelector('.db-harf').textContent = c.trim(); k.toggle('dolu', c !== ' '); k.toggle('tamam', t); k.toggle('sozcuk', aktif.h.indexOf(id) >= 0); k.toggle('secili', id === hucre); k.toggle('bak', !!bak[id]); b.tabIndex = id === hucre ? 0 : -1;
    var o = h.w[aktif.y] && aktif.h.indexOf(id) >= 0 ? aktif : h.w[0] || h.w[1];
    b.setAttribute('aria-label', (c === ' ' ? 'Boş pencere' : c + ' harfi') + ', ' + o.no + ' ' + yonu(o) + ', ' + (o.h.indexOf(id) + 1) + '. harf' + (h.no && h.no !== o.no ? ', ' + h.no + ' numaralı sözcük de burada başlıyor' : '') + (t ? ', sözcük tamam' : bak[id] ? ', bir daha bak' : ''));
   });
   bul.sz.forEach(function (o) { var t = tamam(o), b = satir[o.i]; b.classList.toggle('tamam', t); b.setAttribute('aria-current', String(o === aktif)); b.replaceChildren(el('span', { class: 'db-sira' }, t ? a.ikon('check') : String(o.no)), el('span', {}, [t ? el('strong', {}, o.k) : null, t ? ': ' : '', o.tanim, t ? '' : ' (' + o.k.length + '\u00a0harf)', t ? el('span', { class: 'gizli-metin' }, ' tamamlandı') : ''])); });
   sayac.textContent = 'Bulunan sözcük: ' + kacTamam(bul) + ' / ' + bul.sz.length;
   bina.classList.toggle('bitti', hepsi(bul));
  }
  function ipucuCiz() {
   var t = tamam(aktif), par = aktif.ornek.split('*'), kucuk = aktif.k.toLocaleLowerCase('tr');
   var ic = t || ornekMi ? [par[0], t ? el('strong', {}, kucuk) : el('span', { class: 'db-bosluk' }, el('span', { class: 'gizli-metin' }, 'boşluk')), par[1]] : [aktif.tanim];
   ipucu.replaceChildren(el('span', { class: 'db-yon' }, aktif.no + ', ' + yonu(aktif) + ' · ' + (t ? aktif.k : aktif.k.length + ' harf')), el('span', { class: 'db-soz' }, ic));
   ornekD.lastChild.textContent = ornekMi && !t ? 'Tanım' : 'Örnek cümle'; ornekD.disabled = t; harfD.disabled = t; bakD.disabled = bitti;
  }
  function guncel(odak) { ciz(); ipucuCiz(); if (odak) { dugme[hucre].focus({ preventScroll: true }); goster(); } }
  function durumYaz(m) { durum.textContent = m; }
  // Telefonda sabit panelin arkasında kalan pencereyi görünür yere kaydır
  function goster() {
   var g = kok.parentNode, kutu = function (d) { return d.getBoundingClientRect(); }, r = kutu(dugme[hucre]), u = kutu(g).top + 8, dar = getComputedStyle(panel).position === 'sticky', alt = innerHeight - 8 - (dar ? kutu(panel).height : 0), f = 0;
   if (dar) { var s = kutu(dugme[aktif.h[0]]), e = kutu(dugme[aktif.h[aktif.h.length - 1]]); if (e.bottom - s.top < alt - u) r = { top: s.top, bottom: e.bottom }; f = Math.max(0, kutu(bina.children[1]).top - u); } // ön cephe yukarı alınır
   if (r.bottom - f > alt) f = r.bottom - alt; else if (r.top < u) f = r.top - u;
   if (f) g.scrollBy({ top: f, behavior: a.sakin ? 'auto' : 'smooth' });
  }

  /* ---------- Oyun ---------- */
  function dokun() { if (!panel.classList.contains('dokunuldu')) { panel.classList.add('dokunuldu'); if (DAR) { panel.classList.add('acik'); tusD.setAttribute('aria-expanded', 'true'); } } }
  function bosHucre(o) { var i = o.h.findIndex(function (id) { return harf[id] === ' '; }); return o.h[i < 0 || o.h.slice(0, i).every(kilitli) ? 0 : i]; }
  function sozcukSec(o, odak) { aktif = o; hucre = bosHucre(o); ornekMi = false; dokun(); durumYaz(''); guncel(odak); }
  function gez(y) { var n = bul.sz.length, i = bul.sz.indexOf(aktif), acikVar = !hepsi(bul); for (var k = 1; k <= n; k++) { var o = bul.sz[(i + y * k + n * k) % n]; if (!acikVar || !tamam(o)) { sozcukSec(o, true); return; } } }
  function kilitli(id) { return bul.h[id].w.some(function (o) { return o && tamam(o); }); }
  // Kilitli (sözcüğü tamamlanmış) pencerede aynı harf yazılırsa geçilir, başka harf sıradaki boş yere gider: iki yazma alışkanlığı da çalışır
  function yaz(c) {
   dokun(); if (bitti) return; if (!kilitli(hucre)) { koy(hucre, c); return; } if (harf[hucre] === c) { ilerle(); return; }
   var i = aktif.h.indexOf(hucre), id = aktif.h.find(function (x, n) { return n > i && !kilitli(x); }); if (id == null) return; hucre = id; koy(id, c);
  }
  function koy(id, c) {
   var once = tamamlar(), o = aktif; harf[id] = c; delete bak[id]; sakla();
   var yeni = bul.sz.filter(function (x) { return tamam(x) && once.indexOf(x) < 0; }); durumYaz('');
   if (yeni.length) { a.nota(523, .9, { guc: .05 }); a.nota(659, 1.2, { guc: .05, gecik: .12 }); if (yeni.indexOf(aktif) < 0) aktif = yeni[0]; var kalan = bul.sz.length - tamamlar().length; durumYaz(yeni.map(function (x) { return x.k; }).join(' ve ') + (yeni.length > 1 ? ' pencereleri' : ' penceresi') + ' yandı.' + (kalan ? '' : ' Bütün apartman ışıl ışıl.')); secimCiz(); guncel(true); if (!kalan) bitir(); return; }
   if (o.h.every(function (x) { return harf[x] !== ' '; })) durumYaz('Bu sözcük ipucuna tam oturmadı. Harflere bir daha bakabilirsin.'); else ilerle(); guncel(true);
  }
  function tamamlar() { return bul.sz.filter(function (o) { return tamam(o); }); }
  function ilerle() { var i = aktif.h.indexOf(hucre) + 1; if (i < aktif.h.length) hucre = aktif.h[i]; guncel(true); }
  function sil() {
   dokun(); if (bitti) return; if (harf[hucre] === ' ' || kilitli(hucre)) { var i = aktif.h.indexOf(hucre) - 1; while (i >= 0 && kilitli(aktif.h[i])) i--; if (i < 0) { guncel(true); return; } hucre = aktif.h[i]; }
   harf[hucre] = ' '; delete bak[hucre]; sakla(); durumYaz(''); guncel(true);
  }
  function sakla() { kayit.b[bul.i] = harf.join(''); a.kaydet(kayit); }
  function harfVer() {
   dokun(); var id = hucre; if (aktif.h.indexOf(id) < 0 || harf[id] === bul.h[id].c) id = aktif.h.find(function (x) { return harf[x] !== bul.h[x].c; }); if (id == null) return;
   hucre = id; koy(id, bul.h[id].c); if (!tamam(aktif)) durumYaz('Bir pencereyi komşun yaktı: ' + bul.h[id].c + '.');
  }
  function kontrol() {
   dokun(); bak = {}; var dolu = 0, n = 0; Object.keys(bul.h).forEach(function (id) { if (harf[id] === ' ') return; dolu++; if (harf[id] !== bul.h[id].c) { bak[id] = true; n++; } });
   ciz(); durumYaz(!dolu ? 'Henüz ışık yok. Bir pencereye harf yazınca burada bakabilirsin.' : n ? (n === 1 ? 'Bir pencerenin' : n + ' pencerenin') + ' harfi başka olabilir. Altı noktalı olanlara bir daha bak.' : 'Şu ana kadar yazdıkların ipuçlarına uyuyor.');
  }
  function bitir() {
   bitti = true; ipucuCiz(); [523, 659, 784, 1047].forEach(function (f, i) { a.nota(f, 1.6, { guc: .05, gecik: .5 + i * .14 }); });
   a.sonra(function () {
    var b = a.bitir({ baslik: B.every(hepsi) ? 'Dört apartmanın da ışıkları yandı' : bul.ad + ': ışıklar yandı', metin: bul.soru, duygular: bul.son }), sira = B[(bul.i + 1) % 4]; for (var k = 1; k < 4; k++) { var x = B[(bul.i + k) % 4]; if (!hepsi(x)) { sira = x; break; } }
    var son = b.lastElementChild, bastan = son.querySelector('.dugme:not(.sade)'); if (bastan) bastan.remove(); // "Baştan" dolu bulmacayı açardı; yerine sıradaki apartman
    // Kendi cümlen: bulunan sözcüklerden biriyle yaz, istersen deftere not al
    var alan = el('textarea', { class: 'alan', id: 'db-cumle', rows: '2', maxlength: '200', placeholder: 'Örneğin: ' + bul.sz[0].ornek.replace('*', bul.sz[0].k.toLocaleLowerCase('tr')) });
    var notD = dg({ class: 'dugme ikincil', onclick: function () { var m = alan.value.trim(); if (!m) { a.bildir('Önce cümleni yaz.'); alan.focus(); return; } if (DO.defter.notEkle(m, '')) { a.bildir('Cümlen defterine eklendi.'); notD.disabled = true; } else a.bildir('Not kaydedilemedi. Tarayıcının kayıt izni kapalı olabilir.'); } }, [a.ikon('notebook-pen'), 'Cümlemi defterime not al']);
    alan.addEventListener('input', function () { notD.disabled = false; });
    son.before(el('div', { class: 'db-cumle' }, [el('label', { for: 'db-cumle' }, 'İstersen bulduğun sözcüklerden biriyle kendi cümleni yaz:'), alan, el('div', { class: 'at-dugmeler' }, notD)])); a.guvenli(alan);
    son.prepend(dg({ class: 'dugme', onclick: function () { ac(sira.i); kok.parentNode.scrollTo({ top: 0 }); secim.children[sira.i].focus({ preventScroll: true }); } }, ['Sıradaki: ' + sira.ad, a.ikon('arrow-right')]));
   }, a.sakin ? 300 : 1600);
  }
  function kagit() { // boş bulmacanın basılı hâli
   var t = el('table', {}); for (var y = 0; y < BOY; y++) { var tr = el('tr', {}); for (var x = 0; x < EN; x++) { var h = bul.h[y * EN + x]; tr.append(el('td', { class: h ? 'v' : null }, h && h.no ? String(h.no) : '')); } t.append(tr); }
   return el('div', { class: 'at-duygu-bulmacasi db-kagit' }, [el('h2', {}, 'Duygu Bulmacası: ' + bul.ad), t].concat([0, 1].map(function (y) { return el('section', {}, [el('h3', {}, YON[y])].concat(bul.sz.filter(function (o) { return o.y === y; }).map(function (o) { return el('p', {}, o.no + '. ' + o.tanim + ' (' + o.k.length + '\u00a0harf)'); }))); })));
  }

  a.dinle(document, 'keydown', function (e) {
   if (e.ctrlKey || e.metaKey || e.altKey || /^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName)) return; var pen = e.target.closest && e.target.closest('.db-p'), t = e.key;
   if (t.length === 1 && t !== ' ') { var c = { 'Â': 'A', 'Î': 'İ', 'Û': 'U' }[t.toLocaleUpperCase('tr')] || t.toLocaleUpperCase('tr'); if (ALFABE.indexOf(c) >= 0) { e.preventDefault(); yaz(c); } else if (/[QWX]/.test(c)) durumYaz('Bu harf Türk alfabesinde yok. Ç, Ğ, İ, Ö, Ş, Ü için “Harf tuşları”nı açabilirsin.'); return; }
   if (!pen) return; if (t === 'Backspace' || t === 'Delete') { e.preventDefault(); sil(); return; }
   var h = bul.h[hucre]; if (t === ' ') { e.preventDefault(); if (h.w[0] && h.w[1]) { aktif = h.w[aktif.y ? 0 : 1]; ornekMi = false; dokun(); durumYaz(''); guncel(true); } return; }
   if (t === 'Enter') { e.preventDefault(); gez(1); return; }
   if (t === 'Home' || t === 'End') { e.preventDefault(); hucre = aktif.h[t === 'Home' ? 0 : aktif.h.length - 1]; guncel(true); return; }
   var yon = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[t]; if (!yon) return; e.preventDefault();
   var x = hucre % EN + yon[0], y = Math.floor(hucre / EN) + yon[1]; while (x >= 0 && x < EN && y >= 0 && y < BOY && !bul.h[y * EN + x]) { x += yon[0]; y += yon[1]; } if (x < 0 || x >= EN || y < 0 || y >= BOY) return;
   hucre = y * EN + x; h = bul.h[hucre]; var eksen = yon[1] ? 1 : 0, once = aktif; aktif = h.w[eksen] || h.w[1 - eksen]; if (aktif !== once) { ornekMi = false; durumYaz(''); } dokun(); guncel(true);
  });
  var bas = kayit.son; if (!B[bas] || hepsi(B[bas])) { bas = B.findIndex(function (b) { return !hepsi(b); }); if (bas < 0) bas = Math.max(0, kayit.son); } ac(bas);
 }
});
