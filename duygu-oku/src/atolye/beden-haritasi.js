// BEDEN HARİTASI — beden bir ada gibi çizilir; duygunun izi desenlerle işaretlenir, iki harita yan yana karşılaştırılır.
var SAG = [[18,22,30,36,30,57], [30,73,23,86,13,92], [12,97,12,100,13,103], [15,111,25,113,35,116], [49,120,57,128,61,143], [65,160,69,178,74,197], [79,213,84,227,88,240], [94,246,97,257,94,268], [92,277,84,280,80,273], [75,265,74,255,73,246], [67,231,61,216,57,199], [52,183,47,168,43,154], [42,170,39,184,39,198], [39,214,43,226,44,242], [46,282,41,320,37,352], [36,368,34,376,35,385], [44,390,52,396,50,404], [48,411,25,411,17,408], [12,405,13,395,14,385], [14,358,13,330,10,302], [8,284,4,270,0,262]];
// Sağ yarıyı x=120 eksenine göre aynalayıp tek kapalı yol yapar
var BEDEN = (function() {
 var C = 120, d = 'M' + C + ' 22', i, s, n, p; SAG.forEach(function(k) { d += 'C' + (C + k[0]) + ' ' + k[1] + ' ' + (C + k[2]) + ' ' + k[3] + ' ' + (C + k[4]) + ' ' + k[5]});
 for (i = SAG.length - 1; i >= 0; i--) { s = SAG[i]; p = i ? SAG[i - 1] : null; n = p ? [p[4], p[5]] : [0, 22]; d += 'C' + (C - s[2]) + ' ' + s[3] + ' ' + (C - s[0]) + ' ' + s[1] + ' ' + (C - n[0]) + ' ' + n[1]} return d + 'Z';
})();
// Bölgeler: ad, bulunma hâli, çokgen(ler). Çizimde beden biçimine göre kırpılır.
var BOLGE = [
 ['bas', 'Baş', 'başta', 'M80 10H160V48H80Z'], ['yuz', 'Yüz', 'yüzde', 'M80 48H160V93H80Z'], ['bogaz', 'Boğaz', 'boğazda', 'M100 93H140L138 115H102Z'],
 ['omuz', 'Omuzlar', 'omuzlarda', 'M138 98L138 115L148 140H200V98ZM102 98L102 115L92 140H40V98Z'], ['gogus', 'Göğüs', 'göğüste', 'M102 115H138L148 140H163V180H77V140H92Z'], ['karin', 'Karın', 'karında', 'M74 180H166V234H74Z'],
 ['kol', 'Kollar', 'kollarda', 'M163 140H210V238H172L163 180ZM77 140H30V238H68L77 180Z'], ['el', 'Eller', 'ellerde', 'M180 238H230V290H180ZM60 238H10V290H60Z'], ['bacak', 'Bacaklar', 'bacaklarda', 'M68 234H172V374H68Z'], ['ayak', 'Ayaklar', 'ayaklarda', 'M60 374H180V416H60Z']];
function bol(id) {return BOLGE.find(b => b[0] === id)}
function neresi(x, y) { var d = Math.abs(x - 120); if (y < 48) return 'bas'; if (y < 93) return 'yuz'; if (y >= 238 && d > 60) return 'el'; if (y < 115 && d < 18) return 'bogaz'; if (y < 140 && d > 18 + (y - 115) * .4) return 'omuz'; if (d >= 43 + Math.max(0, y - 180) * .16 && y < 238) return 'kol'; if (y < 180) return 'gogus'; if (y < 234) return 'karin'; return y < 374 ? 'bacak' : 'ayak'}
// Desenler: ad, kısa açıklama, zemin rengi, karo boyu, motif, canlanma (t → patternTransform)
function c(d, r, k) {return '<path d="' + d + '" fill="none" stroke="' + r + '" stroke-width="' + (k || 2.2) + '" stroke-linecap="round" stroke-linejoin="round"/>'}
var DESEN = {
 sicak: ['Sıcak', 'yanar gibi, al al', '#f08a4b', 18, c('M5 18Q0 13.5 5 9T5 0M14 18Q9 13.5 14 9T14 0', '#b5330f', 2.6), t => 'translate(0 ' + (-t * 11 % 18) + ')'],
 soguk: ['Soğuk', 'üşür gibi, buz gibi', '#a9d8ec', 24, c('M7 2V12M2.7 4.5L11.3 9.5M11.3 4.5L2.7 9.5M19 14V22M15.5 16L22.5 20M22.5 16L15.5 20', '#1b648d', 1.7), t => 'rotate(' + 5 * Math.sin(t * 1.3) + ')'],
 sikisik: ['Sıkışık', 'dar, sıkılmış, gergin', '#b69ad6', 16, c('M2 0Q7 8 2 16M14 0Q9 8 14 16M8 5V11', '#4b2b7c', 2.2), function(t) { var s = 1 - .14 * (1 - Math.cos(t * 2.4)) / 2; return 'scale(' + s + ' 1)'}],
 kipir: ['Kıpır kıpır', 'yerinde duramayan', '#ffd467', 26, c('M4 6L9 3M17 4L20 9M9 14L6 19M17 17L23 16M13 10L14 12M3 24L5 25M12 23L16 25', '#8d5200', 2.5), t => 'translate(' + 3 * Math.sin(t * 9) + ' ' + 3 * Math.cos(t * 7.3) + ')'],
 titrek: ['Titrek', 'ince ince titreyen', '#f5a9bd', 16, c('M0 4L4 1L8 4L12 1L16 4M0 12L4 9L8 12L12 9L16 12', '#a11d4b', 2), t => 'translate(' + 1.7 * Math.sin(t * 34) + ' 0)'],
 agir: ['Ağır', 'taş gibi, çöken', '#8d99ad', 26, '<g fill="#364056"><rect x="1" y="2" width="14" height="9" rx="4"/><rect x="17" y="3" width="8" height="8" rx="3.5"/><rect x="1" y="15" width="8" height="9" rx="3.5"/><rect x="11" y="14" width="14" height="10" rx="4.5"/></g>', t => 'translate(0 ' + (t * 3 % 26) + ')'],
 hafif: ['Hafif', 'tüy gibi, ferah', '#dff0fb', 28, c('M4 13Q6 4 15 3Q14 12 5 13M4 14Q8 9 12 6M17 26Q18 19 26 18Q25 25 18 26', '#3d79ab', 1.5), t => 'translate(' + 4 * Math.sin(t * 1.5) + ' ' + (-t * 6 % 28) + ')'],
 dugum: ['Düğümlü', 'takılıp kalmış', '#d9b482', 26, c('M1 13C7 13 17 13 17 8A4 4 0 0 0 9 8C9 13 19 13 25 13M8 24A3.5 3.5 0 1 1 13 22M20 21A2.5 2.5 0 1 0 22 24', '#6b3c10', 2.2), t => 'rotate(' + 7 * Math.sin(t * 2) + ')'],
 bos: ['Boş', 'oyuk, uyuşuk gibi', '#e9e6df', 22, '<g fill="none" stroke="#6a645a" stroke-width="1.7" stroke-dasharray="2.6 2.6"><circle cx="7" cy="7" r="4.8"/><circle cx="17" cy="17" r="3.6"/></g>', t => 'translate(' + 2 * Math.sin(t) + ' 0)'],
 gevsek: ['Gevşek', 'yumuşak, dinlenmiş', '#a9d8a4', 32, c('M0 6Q8 0 16 6T32 6M0 17Q8 11 16 17T32 17M0 28Q8 22 16 28T32 28', '#2c6b3c', 2.2), t => 'translate(' + (t * 6 % 32) + ' 0)']
};
var DK = Object.keys(DESEN);
function tanim(on, hangi) {return '<defs><clipPath id="' + on + 'kes"><path d="' + BEDEN + '"/></clipPath>' + (hangi || DK).map(function(k) { var d = DESEN[k]; return '<pattern id="' + on + k + '" width="' + d[3] + '" height="' + d[3] + '" patternUnits="userSpaceOnUse"><rect width="' + d[3] + '" height="' + d[3] + '" fill="' + d[2] + '" fill-opacity=".72"/>' + d[4] + '</pattern>'}).join('') + '</defs>'}
function boya(on, liste) {
 return liste.map(function(s) {
  if (s.y) return '<path d="' + bol(s.y)[3] + '" fill="url(#' + on + s.d + ')"/>';
  var p = s.p, d = 'M' + p[0] + ' ' + p[1], i; if (p.length < 4) d += 'h.1'; for (i = 2; i < p.length; i += 2) d += 'L' + p[i] + ' ' + p[i + 1];
  return '<path d="' + d + '" fill="none" stroke="url(#' + on + s.d + ')" stroke-width="' + s.r + '" stroke-linecap="round" stroke-linejoin="round"/>';
 }).join('');
}
var KIYI = [[62, '#234a68'], [42, '#2d5c7c'], [24, '#417b95'], [10, '#a9ccc6']];
function kiyi(x) {return KIYI.map(k => x.map(t => '<path transform="translate(' + t + ')" d="' + BEDEN + '" fill="' + k[1] + '" stroke="' + k[1] + '" stroke-width="' + k[0] + '" stroke-linejoin="round"/>').join('')).join('')}
var SINIR = '<path d="M80 48Q120 54 160 48M104 93Q120 99 136 93M102 115Q120 121 138 115M138 115L148 140L170 146M102 115L92 140L70 146M77 180Q120 187 163 180M74 234Q120 241 166 234M186 238L214 240M54 238L26 240M78 374L112 376M162 374L128 376" fill="none" stroke="#94713a" stroke-width="1.3" stroke-dasharray="3 4" stroke-linecap="round" opacity=".75"/>';
function kara(on, liste) {return '<path d="' + BEDEN + '" fill="#f6ead0"/><g clip-path="url(#' + on + 'kes)"><g class="bh-boya">' + boya(on, liste) + '</g>' + SINIR + '</g><path d="' + BEDEN + '" fill="none" stroke="#7d5f2e" stroke-width="1.8"/>'}
function dalga(x, y) {return 'M' + x + ' ' + y + 'q5-5 10 0t10 0'}
var PUSULA = '<g transform="translate(24 40)"><circle r="15" fill="none" stroke="#d9c08a" stroke-width="1.2"/><path d="M0-21L4 0L0 21L-4 0Z" fill="#f1dfb4"/><path d="M0-21L4 0H-4Z" fill="#e07a4a"/><path d="M-21 0L0-3.5L21 0L0 3.5Z" fill="#f1dfb4" opacity=".6"/></g>';
var KAYIK = '<path d="M-15 0H15L9 8H-9Z" fill="#b9693a"/><path d="M-1-3V-25L13-3Z" fill="#f6ead0"/><path d="M-4-3V-19L-13-3Z" fill="#e9b45c"/>';
var KAPAK = '<svg viewBox="0 0 320 180">' + tanim('bhk-', ['sicak', 'kipir', 'sikisik', 'agir', 'hafif', 'dugum']) + '<rect width="320" height="180" fill="#183650"/><g transform="translate(-20 -4) scale(.78)">' + kiyi([0, 216]) + '<g>' + kara('bhk-', [{ y: 'yuz', d: 'sicak' }, { y: 'gogus', d: 'sikisik' }, { y: 'karin', d: 'kipir' }, { y: 'el', d: 'sicak' }]) + '</g><g transform="translate(216)">' + kara('bhk-', [{ y: 'bogaz', d: 'dugum' }, { y: 'omuz', d: 'agir' }, { y: 'gogus', d: 'hafif' }, { y: 'kol', d: 'hafif' }]) + '</g></g><path d="M112 40q46-34 96 2" fill="none" stroke="#f1dfb4" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/><g transform="translate(160 26) scale(.7)">' + KAYIK + '</g><path d="' + dalga(8, 30) + dalga(290, 26) + dalga(276, 40) + '" fill="none" stroke="#6f9db0" stroke-width="1.8" stroke-linecap="round"/></svg>';
// Her duygu için düşünülecek anlar
var AN = {
 Kaygı: ['Sözlü sırası sana geliyor, önünde iki kişi kaldı.', 'Mesajına saatlerdir yanıt gelmedi.'], Tedirginlik: ['Yeni okulunun kapısında ilk sabah.', 'Akşam elektrik kesildi, evde bir tıkırtı var.'], Kararsızlık: ['İki arkadaşın aynı güne çağırdı.', 'Kulüp formunda tek kutu işaretleyebiliyorsun.'],
 Öfke: ['Yapmadığın bir şey için uyarıldın.', 'Emek verdiğin afişin üstünü biri karalamış.'], Yalnızlık: ['Grup kuruldu, senin adın söylenmedi.', 'Servistesin, herkes yanındakiyle konuşuyor.'], Özlem: ['Taşınan arkadaşının atkısını dolapta buldun.', 'Dedenin köydeki evinin kokusu burnuna geldi.'],
 Üzüntü: ['Beklediğin gezi yağmur yüzünden iptal oldu.', 'Çok sevdiğin defterini otobüste unuttun.'], Şefkat: ['Küçük kardeşin dizini çarptı, sana sarıldı.', 'Islanmış bir kedi yavrusu kapının önünde duruyor.'], Merak: ['Sırandan katlanmış, isimsiz bir not çıktı.', 'Laboratuvardaki dolabın kapağı ilk kez açık.'],
 Heyecan: ['Perde açılmak üzere, sahnenin arkasındasın.', 'Okul gezisinin sabahı, çantan kapıda.'], Hayret: ['Sınıfın en sessiz öğrencisi mikrofonu eline aldı.', 'Pencereyi açtın, her yer bembeyaz.'], Utanç: ['Öğretmene yanlışlıkla “anne” dedin, sınıf duydu.', 'Koridorda ayağın takıldı, herkes döndü.'],
 Suçluluk: ['Kırılan bardağı kardeşin üstlendi, kıran sendin.', 'Arkadaşının sırrı ağzından kaçtı.'], Pişmanlık: ['Kapıyı çarpıp çıktın, şimdi odanda oturuyorsun.', 'Seçmelere girmedin, liste bugün asıldı.'], Kıskançlık: ['En yakın arkadaşın yeni gelenle sinemaya gitmiş.', 'Kuzeninin resmi duvara asıldı, seninki çekmecede.'],
 'Hayal kırıklığı': ['Takım listesinde adını iki kez aradın, yok.', 'Günlerce hazırlandığın deney çalışmadı.'], Umut: ['Ektiğin fasulyeden minik bir yeşil uç çıktı.', 'Küstüğün arkadaşın uzaktan el salladı.'], Sevinç: ['Kapı çaldı, uzun süredir görmediğin kuzenin geldi.', 'Son ders boş geçti, hava da güneşli.'],
 Gurur: ['Haftalarca çalıştığın parçayı baştan sona çaldın.', 'Kardeşin senden öğrendiği oyunu başkasına anlatıyor.'], Rahatlama: ['Sunum bitti, yerine oturdun.', 'Kaybettiğini sandığın anahtar cebinden çıktı.'], Minnettarlık: ['Hastayken arkadaşın notlarını sana getirdi.', 'Komşunuz yağmurda şemsiyesini uzattı.'], Hayranlık: ['Ablan uzun bir şiiri ezberden okudu.', 'Bir usta, çamurdan birkaç dakikada testi yaptı.']
};
// Her duyguya üçüncü bir an
var AN3 = { Kaygı: 'Karne günü, zarf henüz kapalı.', Tedirginlik: 'Kalabalık bir otobüstesin, ineceğin durağı tam bilmiyorsun.', Kararsızlık: 'Harçlığın ya kitaba ya oyuna yetiyor.', Öfke: 'Sıranı bekliyordun, biri önüne geçti.', Yalnızlık: 'Teneffüste herkes dışarıda, sen sınıfta kaldın.', Özlem: 'Eski mahallenden bir fotoğraf karşına çıktı.',
 Üzüntü: 'En iyi arkadaşın başka bir şehre taşınacağını söyledi.', Şefkat: 'Arkadaşının gözleri dolmuş, yanına oturdun.', Merak: 'Öğretmen “Yarın bir sürprizim var.” deyip çıktı.', Heyecan: 'Maçın son dakikası, top sende.', Hayret: 'Yıllardır önünden geçtiğin duvarda bir kapı fark ettin.', Utanç: 'Sunumda sesin birden titredi, bir an sustun.',
 Suçluluk: '“Ödevi yaptım.” dedin, defterin boş.', Pişmanlık: 'Sinirle yazdığın mesajı gönderdin, geri alamıyorsun.', Kıskançlık: 'Herkes arkadaşının yeni bisikletini konuşuyor.', 'Hayal kırıklığı': 'Doğum gününde beklediğin kişi aramadı.', Umut: 'Yağmur dindi, maç iptal olmayabilir.', Sevinç: 'En sevdiğin yemek sofrada, haberin yoktu.',
 Gurur: 'Bisikletini ilk kez tek başına tamir ettin.', Rahatlama: 'Geç kaldığını sandın, zil henüz çalmamış.', Minnettarlık: 'Öğretmenin, anlamadığın konuyu teneffüste yeniden anlattı.', Hayranlık: 'Sınıf arkadaşın tahtaya birkaç çizgiyle bir at çizdi.' };
Object.keys(AN3).forEach(function(k) { AN[k].push(AN3[k])});
// İşaret fark edilince denenebilecek küçük şeyler (kapanışta, haritada kullanılan işaretlere göre)
var DENE = { sicak: 'Serin bir su iç ya da yüzünü yıka.', soguk: 'Ellerini birbirine sürtüp ısıt.', sikisik: 'Omuzlarını kulaklarına doğru kaldır, yavaşça bırak.', kipir: 'Ayağa kalk, birkaç adım at ya da kollarını silkele.', titrek: 'Ayak tabanlarını yere bastır, ağırlığını hisset.', agir: 'Kollarını yukarı uzat, iyice gerin.', dugum: 'Bir yudum su iç, nefesini uzun uzun ver.', bos: 'Çevrende gördüğün üç şeyin adını içinden say.', hafif: 'O sırada sana neyin iyi geldiğini aklında tut.', gevsek: 'O sırada sana neyin iyi geldiğini aklında tut.' };
var ES = [['Yalnızlık', 'Hayal kırıklığı'], ['Kıskançlık', 'Kararsızlık'], ['Şefkat', 'Minnettarlık'], ['Heyecan', 'Kaygı'], ['Öfke', 'Utanç'], ['Üzüntü', 'Özlem'], ['Sevinç', 'Gurur'], ['Merak', 'Tedirginlik'], ['Suçluluk', 'Pişmanlık'], ['Rahatlama', 'Umut'], ['Hayret', 'Hayranlık']];
var ORNEK = [
 ['Heyecan', ['Defne', 'Gösteriden önce karnım kıpır kıpır, ellerim buz gibi oluyor.', { karin: 'kipir', el: 'soguk' }], ['Baran', 'Yola çıkacağımız sabah ayaklarım yerinde durmuyor, göğsüm de tüy gibi.', { ayak: 'kipir', bacak: 'kipir', gogus: 'hafif' }]],
 ['Öfke', ['Zeynep', 'Haksızlık görünce yüzüm yanıyor, ellerimi sıkıyorum.', { yuz: 'sicak', el: 'sikisik' }], ['Mert', 'Ben kızınca susuyorum. Boğazım düğümleniyor, omuzlarım ağırlaşıyor.', { bogaz: 'dugum', omuz: 'agir' }]],
 ['Üzüntü', ['Elif', 'Göğsümün üstünde taş var gibi. Boğazım da düğümlü.', { gogus: 'agir', bogaz: 'dugum' }], ['Hasan', 'Sanki göğsümün içi boşalıyor, bacaklarım yavaşlıyor.', { gogus: 'bos', bacak: 'agir' }]],
 ['Utanç', ['Asya', 'Yanaklarım al al oluyor, karnım büzülüyor.', { yuz: 'sicak', karin: 'sikisik' }], ['Yiğit', 'Ellerimi nereye koyacağımı bilemiyorum, omuzlarım kulağıma çıkıyor.', { el: 'kipir', omuz: 'sikisik' }]],
 ['Rahatlama', ['Nehir', 'Omuzlarım aşağı iniyor, karnım yumuşuyor.', { omuz: 'gevsek', karin: 'gevsek' }], ['Kerem', 'Önce bacaklarım titriyor, sonra başım hafifliyor.', { bacak: 'titrek', bas: 'hafif' }]],
 ['Kaygı', ['İpek', 'Sınavdan önce karnıma düğüm atılıyor, ellerim sıcacık oluyor.', { karin: 'dugum', el: 'sicak' }], ['Onur', 'Benim bacaklarım titriyor, göğsüm daralıyor.', { bacak: 'titrek', gogus: 'sikisik' }]],
 ['Sevinç', ['Duru', 'Göğsüm genişliyor, yüzüm ısınıyor.', { gogus: 'hafif', yuz: 'sicak' }], ['Emir', 'Ben yerimde duramıyorum; kollarım, bacaklarım kıpır kıpır.', { kol: 'kipir', bacak: 'kipir' }]],
 ['Yalnızlık', ['Ada', 'Karnımda bir boşluk oluyor, ellerim üşüyor.', { karin: 'bos', el: 'soguk' }], ['Çınar', 'Göğsüm ağırlaşıyor, boğazım sıkışıyor.', { gogus: 'agir', bogaz: 'sikisik' }]]];
var SORU = ['Bu iki duyguyu ayırmana en çok ne yardım ediyor: yeri mi, hissi mi, o sırada olan şey mi?', 'Bu işaretlerden hangisini en erken fark edersin?', 'Bu işaretlerden birini fark ettiğinde sana ne iyi gelir?', 'Aynı duyguyu bir yıl önce çizseydin harita nerede değişirdi?', 'Bu haritayı görmesini isteyeceğin biri var mı? Ona ne anlatırdın?'];
function kucuk(k) {return DESEN[k][0].toLocaleLowerCase('tr')}
function adlari(r) {return sirala(Object.keys(r).map(kucuk))}
function karo(k, b) { var d = 'd="M0 0H' + b + 'V' + b + 'H0Z" fill="'; return DO.el('span', { class: 'bh-renk', 'aria-hidden': 'true', html: '<svg viewBox="0 0 ' + b + ' ' + b + '"><path ' + d + '#f6ead0"/><path ' + d + 'url(#bh-' + k + ')"/></svg>' })}
function sirala(d) {return d.length < 2 ? d.join('') : d.slice(0, -1).join(', ') + ' ve ' + d[d.length - 1]}

DO.atolye.ekle({
 id: 'beden-haritasi', ad: 'Beden Haritası', oda: 'fark', ikon: 'person-standing', sure: '4 dk', sira: 1, kapak: KAPAK,
 ozet: 'Duyguyu bedeninin neresinde, nasıl hissettiğini desenlerle işaretle.',
 kur: function(kok, a) {
  var el = a.el, kay = a.sakin ? 'auto' : 'smooth', ON = 'bh-', dar = matchMedia('(max-width:680px)'), kayit = a.yukle(null), H, aktif = 0, desen = 'kipir', arac = 'firca', kalin = 30, yanyana = false, genis = true, gecmis = [], anNo = [0, 0], soruNo = 0, ornekNo = Math.floor(Math.random() * ORNEK.length), soz = '';
  function dg(sinif, f, ic, ek) {return el('button', Object.assign({ type: 'button', class: sinif, onclick: f }, ek), ic)}
  function q(s) {return svg.querySelector(s)}
  function gecerli(k) {return k && Array.isArray(k.h) && k.h.length && k.h.every(m => m && DO.duygu(m.ad) && Array.isArray(m.b) && m.b.every(s => s && DESEN[s.d] && (s.y ? bol(s.y) : Array.isArray(s.p) && s.p.length > 1)))}
  if (!gecerli(kayit)) kayit = null;
  var eski = kayit && kayit.bitti ? kayit : null;
  if (kayit && !eski) { H = kayit.h; soz = kayit.soz || ''} else H = [{ ad: ['Heyecan', 'Kaygı', 'Sevinç', 'Öfke', 'Merak', 'Utanç'][Math.floor(Math.random() * 6)], b: [] }];
  function sakla(bitti) { a.kaydet({ h: H, soz: soz, bitti: !!bitti })}

  /* Sahne */
  var svgKutu = el('div', { class: 'bh-sahne' });
  svgKutu.innerHTML = '<svg viewBox="0 0 240 440" role="img">' + tanim(ON) + '<rect x="-900" y="-900" width="2300" height="2300" fill="#183650"/><g class="bh-sus"></g><g class="bh-kiyi"></g><g class="bh-ada" data-n="0"></g><g class="bh-ada" data-n="1" transform="translate(240)"></g><g class="bh-ad"></g></svg>';
  var svg = svgKutu.firstChild, adalar = svg.querySelectorAll('.bh-ada'), hedefVB = null, vb = null, vbDur = null;
  function gorunum(hemen) {
   var h = H.length < 2 ? [genis ? -120 : 0, genis ? 480 : 240] : genis || yanyana ? [0, 480] : [aktif * 240, 240];
   if (hedefVB && hedefVB[0] === h[0] && hedefVB[1] === h[1]) return; hedefVB = h; if (vbDur) vbDur();
   function koy(v) { vb = v; svg.setAttribute('viewBox', v[0] + ' 0 ' + v[1] + ' 440')}
   if (hemen || a.sakin || !vb) { koy(h); return} var b = vb;
   vbDur = a.kare(function(t) { var k = Math.min(1, t / .55), y = k * k * (3 - 2 * k); koy([b[0] + (h[0] - b[0]) * y, b[1] + (h[1] - b[1]) * y]); if (k >= 1) return false});
  }
  function susle() {
   var iki = H.length > 1; q('.bh-kiyi').innerHTML = kiyi(iki ? [0, 240] : [0]);
   q('.bh-sus').innerHTML = PUSULA + '<path d="' + (iki ? dalga(452, 24) + dalga(228, 420) + dalga(-60, 200) + dalga(520, 180) : dalga(206, 26) + dalga(-78, 150) + dalga(-52, 164) + dalga(290, 90) + dalga(318, 104) + dalga(300, 330) + dalga(-96, 40) + dalga(2, 330) + dalga(222, 340)) + '" fill="none" stroke="#5f8ea4" stroke-width="1.8"/>' +
    (iki ? '<path d="M174 40Q240 4 306 40" fill="none" stroke="#f1dfb4" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/><g transform="translate(240 24) scale(.7)">' + KAYIK + '</g>' : '<g transform="translate(306 228)">' + KAYIK + '</g><g transform="translate(-68 330)"><ellipse rx="46" ry="17" fill="#2d5c7c"/><ellipse rx="36" ry="11" fill="#a9ccc6"/><ellipse cy="-2" rx="30" ry="9" fill="#f0dcae"/>' + c('M-4-4Q0-24-3-40', '#8a5a2b', 4) + '<path d="M-3-40Q-20-50-26-34Q-14-40-3-40Q-10-58 4-58Q-2-48-3-40Q12-54 22-38Q8-42-3-40Q6-34 8-24Q-2-30-3-40" fill="#4f8f5c"/></g>');
  }
  function cizAda(i) { adalar[i].innerHTML = H[i] ? kara(ON, H[i].b) : ''}
  function adlar() { q('.bh-ad').innerHTML = H.map((m, i) => '<text x="' + (120 + 240 * i) + '" y="433" text-anchor="middle" font-family="Literata, Georgia, serif" font-weight="650" font-size="' + (genis ? 19 : 21) + '" fill="#fbf1da" stroke="#183650" stroke-width="5" paint-order="stroke">' + m.ad + '</text>').join(''); svg.setAttribute('aria-label', H.map(m => m.ad + ' haritası: ' + (ozet(m) || 'henüz işaret yok')).join('. '))}

  /* Desenler son işaretten sonra birkaç saniye canlanır, sonra durulur */
  var canliT = 0, sure = {}, canliDur = null;
  function canlan() {
   if (a.sakin) return; canliT = 4.5; if (canliDur) return; var say = 0;
   canliDur = a.kare(function(t, dt) {
    canliT -= dt; if (canliT <= 0) { canliDur = null; return false} if (++say % 2) return;
    var var_ = {}; H.forEach(function(m) { m.b.forEach(function(s) { var_[s.d] = 1})});
    Object.keys(var_).forEach(function(k) { sure[k] = (sure[k] || 0) + dt * 2 * Math.min(1, canliT); svg.getElementById(ON + k).setAttribute('patternTransform', DESEN[k][5](sure[k]))});
   });
  }

  /* Hangi işaret hangi bölgede: {bolge: {desen:1}} */
  var tuval = document.createElement('canvas').getContext('2d'), yol = new Path2D(BEDEN);
  function icinde(x, y) {return tuval.isPointInPath(yol, x, y)}
  function yakin(x, y) { tuval.lineWidth = 26; return icinde(x, y) || tuval.isPointInStroke(yol, x, y)}
  function yerler(s) {
   if (s.y) return [s.y]; var say = {}, top = 0, p = s.p, i, k, n, u = s.r * .32;
   function bak(x, y) { var o = [[0, 0], [u, 0], [-u, 0], [0, u], [0, -u]].find(o => icinde(x + o[0], y + o[1])), b; if (o) { b = neresi(x + o[0], y + o[1]); say[b] = (say[b] || 0) + 1; top++} }
   bak(p[0], p[1]); for (i = 2; i < p.length; i += 2) { n = Math.max(1, Math.round(Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / 6)); for (k = 1; k <= n; k++) { bak(p[i - 2] + (p[i] - p[i - 2]) * k / n, p[i - 1] + (p[i + 1] - p[i - 1]) * k / n)} }
   return Object.keys(say).filter(b => say[b] >= top * .1);
  }
  function harita(m) { var r = {}; m.b.forEach(function(s) { yerler(s).forEach(function(b) { (r[b] = r[b] || {})[s.d] = 1})}); return r}
  function ozet(m) { var r = harita(m); return BOLGE.filter(b => r[b[0]]).map(b => b[2] + ' ' + adlari(r[b[0]])).join(', ')}

  /* Değişiklikler */
  function degis(f) { gecmis.push([aktif, H[aktif].b.slice()]); if (gecmis.length > 40) gecmis.shift(); f(H[aktif]); yenile()}
  function yenile() { cizAda(aktif); adlar(); notYaz(); bolgeCiz(); canlan(); sakla(); geri.disabled = !gecmis.length; if (!kars.hidden) karsilastir(true)}
  var not = el('p', { class: 'bh-not', role: 'status' });
  function notYaz() { var m = H[aktif], o = ozet(m); not.replaceChildren(el('strong', {}, m.ad + ': '), o ? o + '.' : 'henüz işaret yok. Bu duyguyu bedeninde fark etmiyorsan boş da kalabilir.')}

  /* Çizme */
  var ciziyor = null;
  function nokta(e) { var p = svg.createSVGPoint(), r; p.x = e.clientX; p.y = e.clientY; r = p.matrixTransform(svg.getScreenCTM().inverse()); return [Math.round(r.x * 10) / 10, Math.round(r.y * 10) / 10]}
  function hangi(p) {return H.length > 1 && p[0] >= 240 ? 1 : 0}
  a.dinle(svg, 'touchstart', function(e) { var p = nokta(e.touches[0]); if (yakin(p[0] - 240 * hangi(p), p[1])) e.preventDefault()}, { passive: false });
  a.dinle(svg, 'pointerdown', function(e) {
   if (e.button || ciziyor) return; var p = nokta(e), i = hangi(p); p[0] -= 240 * i; if (!yakin(p[0], p[1])) return;
   if (yanyana && !genis) { yanyana = false; aktif = i; duzen(); return} if (i !== aktif) { aktif = i; duzen()}
   if (arac === 'silgi') { sil(p); return}
   if (arac === 'bolge') { if (icinde(p[0], p[1])) bolgeBas(neresi(p[0], p[1])); return}
   var s = { d: desen, r: kalin, p: p.slice() }; ciziyor = { s: s, i: i, id: e.pointerId, eski: H[i].b.slice() }; H[i].b.push(s); try { svg.setPointerCapture(e.pointerId)} catch (h) { /* olmaz */ } tazele(); canlan();
  });
  function tazele() { adalar[ciziyor.i].querySelector('.bh-boya').innerHTML = boya(ON, H[ciziyor.i].b)}
  a.dinle(svg, 'pointermove', function(e) { if (!ciziyor || e.pointerId !== ciziyor.id) return; var q = nokta(e), p = ciziyor.s.p, n = p.length; q[0] = Math.round((q[0] - 240 * ciziyor.i) * 10) / 10; if (Math.hypot(q[0] - p[n - 2], q[1] - p[n - 1]) < 4 || n > 1200) return; p.push(q[0], q[1]); tazele()});
  function birak(e) { if (!ciziyor || e.pointerId !== ciziyor.id) return; var k = ciziyor; ciziyor = null; if (!yerler(k.s).length) { H[k.i].b = k.eski; cizAda(k.i); return} gecmis.push([k.i, k.eski]); yenile()}
  a.dinle(svg, 'pointerup', birak); a.dinle(svg, 'pointercancel', birak);
  function sil(p) {
   var b = H[aktif].b, i, k, s; for (i = b.length - 1; i >= 0; i--) { s = b[i]; if (s.y ? s.y === neresi(p[0], p[1]) && icinde(p[0], p[1]) : degiyor(s, p)) { k = i; break} }
   if (k == null) return; degis(function(m) { m.b = b.filter((x, j) => j !== k)});
  }
  function degiyor(s, p) { var q = s.p, i, dx, dy, t, u; for (i = 0; i < q.length; i += 2) { u = Math.min(i + 2, q.length - 2); dx = q[u] - q[i]; dy = q[u + 1] - q[i + 1]; t = dx || dy ? Math.max(0, Math.min(1, ((p[0] - q[i]) * dx + (p[1] - q[i + 1]) * dy) / (dx * dx + dy * dy))) : 0; if (Math.hypot(p[0] - q[i] - dx * t, p[1] - q[i + 1] - dy * t) < s.r / 2 + 4) return true} return false}
  function bolgeVar(y) {return H[aktif].b.some(s => s.y === y && s.d === desen)}
  function bolgeBas(y) { degis(function(m) { m.b = bolgeVar(y) ? m.b.filter(s => !(s.y === y && s.d === desen)) : m.b.concat({ y: y, d: desen })})}

  /* Araçlar */
  function secenek(ad, baslik, sinif, dizi, secili, f) {return el('fieldset', { class: sinif }, [el('legend', { class: 'gizli-metin' }, baslik)].concat(dizi.map(function(d) {return el('label', {}, [el('input', { type: 'radio', name: ON + ad, value: d[0], checked: d[0] === secili, onchange: function() { f(d[0])} })].concat(d[1]))})))}
  var lejant = secenek('desen', 'Harita işaretleri', 'bh-lejant', DK.map(function(k) { var d = DESEN[k], im = karo(k, 34); return [k, [im, el('span', { class: 'bh-des' }, [el('strong', {}, d[0]), el('small', {}, d[1])])]]}), desen, function(k) { desen = k; if (arac === 'silgi') { arac = 'firca'; aracSec.querySelector('[value=firca]').checked = true; duzen()} bolgeCiz()});
  var aracSec = secenek('arac', 'Araç', 'bh-parca', [['firca', [a.ikon('brush'), 'Fırça']], ['bolge', [a.ikon('paint-bucket'), 'Bölge']], ['silgi', [a.ikon('eraser'), 'Silgi']]], arac, function(k) { arac = k; duzen()});
  var kalinSec = secenek('kalin', 'Fırça kalınlığı', 'bh-parca bh-kalin', [['15', [el('i', { class: 'bh-uc', 'aria-hidden': 'true' }), 'İnce']], ['30', [el('i', { class: 'bh-uc iri', 'aria-hidden': 'true' }), 'Kalın']]], '30', function(k) { kalin = +k});
  var geri = dg('dugme ikincil', function() { var g = gecmis.pop(); if (!g || !H[g[0]]) return; H[g[0]].b = g[1]; if (g[0] !== aktif) { aktif = g[0]; duzen()} yenile(); a.bildir('Son işaret geri alındı.'); if (geri.disabled) temizle.focus()}, [a.ikon('undo-2'), 'Geri al'], { disabled: true });
  var temizle = dg('dugme sade', function() { if (H[aktif].b.length) degis(function(m) { m.b = []})}, [a.ikon('trash-2'), 'Temizle']);
  var ipucu = el('p', { class: 'kucuk soluk bh-ipucu' }), bolgeler = el('div', { class: 'bh-bolgeler', role: 'group', 'aria-label': 'Beden bölgeleri' });
  BOLGE.forEach(function(b) { bolgeler.append(el('button', { type: 'button', 'data-y': b[0], 'aria-pressed': 'false', onclick: function() { bolgeBas(b[0])} }, b[1]))});
  function bolgeCiz() { bolgeler.querySelectorAll('button').forEach(function(b) { b.setAttribute('aria-pressed', String(bolgeVar(b.dataset.y)))})}

  /* Duygu ve an */
  var sec = el('select', { class: 'alan', id: 'bh-duygu', onchange: function() { H[aktif].ad = sec.value; anNo[aktif] = 0; ust(); adlar(); notYaz(); sakla(); if (!kars.hidden) karsilastir(true)} });
  var anMetin = el('span', {}), an = el('div', { class: 'bh-an' }, [el('p', {}, [el('span', { class: 'kucuk soluk' }, 'Aklına bir an gelmezse:'), anMetin]), dg('dugme ikincil', function() { anNo[aktif]++; anYaz(); a.bildir(anMetin.textContent)}, a.ikon('shuffle'), { 'aria-label': 'Başka bir an göster' })]);
  function anYaz() { var l = AN[H[aktif].ad]; anMetin.textContent = l[anNo[aktif] % l.length]}
  var sekme = el('div', { class: 'bh-sekme' }), etk = el('label', { for: 'bh-duygu' });
  function ust() {
   var o = H[1 - aktif]; etk.textContent = H.length > 1 ? (aktif ? 'İkinci haritanın duygusu' : 'Birinci haritanın duygusu') : 'Hangi duygunun haritası?';
   sec.replaceChildren.apply(sec, Object.keys(DO.kumeler).map(function(k) {return el('optgroup', { label: DO.kumeler[k] }, DO.duygular.filter(d => d.kume === k).map(function(d) {return el('option', { value: d.ad, selected: d.ad === H[aktif].ad, disabled: !!(o && o.ad === d.ad) }, d.ad)}))})); sec.value = H[aktif].ad; anYaz();
   sekme.hidden = H.length < 2; if (H.length < 2) { sekme.replaceChildren(); return} var odakta = sekme.contains(document.activeElement);
   sekme.replaceChildren(secenek('sekme', 'Çizilen harita', 'bh-parca', [['0', [H[0].ad]], ['1', [H[1].ad]]].concat(genis ? [] : [['2', ['Yan yana']]]), yanyana && !genis ? '2' : String(aktif), function(k) { yanyana = k === '2'; if (!yanyana) aktif = +k; duzen()}));
   if (odakta) sekme.querySelector(':checked').focus();
  }

  /* Karşılaştırma */
  var kars = el('section', { class: 'bh-kars', hidden: true }), ana = dg('dugme', function() { if (H.length < 2) ikinci(); else karsilastir()}), tek = dg('dugme sade', bitir, 'Tek haritayla bitir');
  function ikinci() { var ad = H[0].ad, e = ES.find(c => c.includes(ad)) || ['Heyecan']; H.push({ ad: e[e[0] === ad ? 1 : 0], b: [] }); aktif = 1; yanyana = false; susle(); cizAda(1); duzen(); adlar(); notYaz(); bolgeCiz(); sakla(); a.bildir('İkinci ada hazır: ' + H[1].ad + '. Duygusunu yukarıdan değiştirebilirsin.'); if (genis) svgKutu.scrollIntoView({ block: 'nearest', behavior: kay }); else etk.scrollIntoView({ block: 'start', behavior: kay })}
  function hucre(r) {return el('td', {}, r ? Object.keys(r).map(function(k) {return el('span', { class: 'bh-iz' }, [karo(k, 22), DESEN[k][0]])}) : el('span', { class: 'soluk' }, 'işaret yok'))}
  function yorum(x, y) {
   var A = H[0].ad, B = H[1].ad, ayni = [], yer = [], his = [], X = Object.keys(x).length, Y = Object.keys(y).length; if (!X && !Y) return 'İki harita da boş. Bedende bir iz fark etmemek de olur. İstersen bir an düşünüp yeniden bakabilirsin.';
   if (!X || !Y) return (X ? B : A) + ' haritası boş kalmış. Bazı duygular bedende hemen fark edilmez, bazılarını önce düşüncende yakalarsın.';
   BOLGE.forEach(function(b) { var p = x[b[0]], q = y[b[0]]; if (p && q) { var o = Object.keys(p).filter(k => q[k]); if (o.length) ayni.push(b[2] + ' ' + sirala(o.map(kucuk))); else yer.push([b, p, q])} });
   if (ayni.length) return 'İki haritada da şu iz var: ' + ayni.join(', ') + '. Beden, ayrı duygularda benzer işaretler verebilir. Onları ayıran çoğu zaman o sırada ne olduğu ve bunu nasıl yorumladığındır.';
   if (yer.length) { var z = yer[0]; return 'İki duygu da ' + z[0][2] + ' iz bırakmış ama hisleri ayrı: ' + A + ' için ' + adlari(z[1]) + ', ' + B + ' için ' + adlari(z[2]) + '. Aynı yer, başka bir haber.'}
   DK.forEach(function(k) { function v(r) {return Object.keys(r).some(b => r[b][k])} if (v(x) && v(y)) his.push(DESEN[k][0])});
   if (his.length) return '“' + his[0] + '” hissi iki haritada da var ama yerleri ayrı. Bir işaretin neresinde olduğuna bakmak, duyguyu tanımana yardım edebilir.';
   return 'Bu iki duygu senin haritanda ayrı yerlere, ayrı hislerle yerleşmiş. Başka bir günde ya da başka birinde böyle çıkmayabilir.';
  }
  var tablo = el('div', { class: 'tablo' }), yorumP = el('p', { class: 'bh-yorum' }), soruP = el('label', { for: 'bh-soz' }), alan = el('textarea', { class: 'alan', id: 'bh-soz', maxlength: 400, placeholder: 'Yazmak istersen birkaç söz…', oninput: function() { soz = alan.value; sakla()} }); alan.value = soz;
  var resim = dg('dugme ikincil', resimYap, [a.ikon('download'), 'Resim olarak indir']);
  kars.append(el('h3', { tabindex: '-1' }, 'Yan yana bakınca'), tablo, yorumP, el('div', { class: 'bh-yaz' }, [el('div', { class: 'bh-soru' }, [soruP, dg('dugme sade', function() { soruNo++; soruP.textContent = SORU[soruNo % SORU.length]}, [a.ikon('shuffle'), 'Başka soru'])]), alan]), el('div', { class: 'at-dugmeler' }, [dg('dugme', bitir, 'Haritaları bitir'), resim]));
  soruP.textContent = SORU[0];
  function karsilastir(sessiz) {
   var x = harita(H[0]), y = harita(H[1]), s = BOLGE.filter(b => x[b[0]] || y[b[0]]);
   tablo.hidden = !s.length; tablo.replaceChildren(el('table', {}, [el('thead', {}, el('tr', {}, [el('th', { scope: 'col' }, 'Bölge'), el('th', { scope: 'col' }, H[0].ad), el('th', { scope: 'col' }, H[1].ad)])), el('tbody', {}, s.map(function(b) {return el('tr', {}, [el('th', { scope: 'row' }, b[1]), hucre(x[b[0]]), hucre(y[b[0]])])}))]));
   yorumP.textContent = yorum(x, y); if (sessiz) return; kars.hidden = false; yanyana = true; duzen(); canlan(); var h = kars.querySelector('h3'); h.focus({ preventScroll: true }); (genis ? h : svgKutu).scrollIntoView({ block: genis ? 'center' : 'start', behavior: kay });
  }
  function resimYap() {
   var W = 480, iki = H.length > 1, kul = DK.filter(k => H.some(m => m.b.some(s => s.d === k))), sat = Math.ceil(kul.length / 4), Y = 456 + sat * 34, k = iki ? 0 : -120;
   var d = el('div', { html: '<svg viewBox="' + k + ' 0 ' + W + ' ' + Y + '">' + tanim(ON) + '<rect x="' + k + '" width="' + W + '" height="' + Y + '" fill="#183650"/>' + PUSULA + kiyi(iki ? [0, 240] : [0]) + H.map((m, i) => '<g transform="translate(' + 240 * i + ')">' + kara(ON, m.b) + '<text x="120" y="434" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="19" fill="#fbf1da">' + m.ad + '</text></g>').join('') +
    kul.map(function(g, i) { var x = k + 22 + (i % 4) * 114, y = 450 + Math.floor(i / 4) * 34; return '<g transform="translate(' + x + ' ' + y + ')"><rect width="24" height="24" rx="5" fill="#f6ead0"/><rect width="24" height="24" rx="5" fill="url(#bh-' + g + ')"/><text x="31" y="17" font-family="Verdana, sans-serif" font-size="12.5" fill="#fbf1da">' + DESEN[g][0] + '</text></g>'}).join('') + '</svg>' });
   a.png(d.firstChild, 'beden-haritasi', 1440);
  }
  function bitir() {
   var o = H.map(ozet), dolu = o.some(Boolean), yazi = H.map((m, i) => m.ad + ': ' + (o[i] || 'işaret yok') + '.').join(' '); sakla(true);
   var kul = DK.filter(k => H.some(m => m.b.some(s => s.d === k))), oneri = kul.map(k => DENE[k]).filter((x, i, d) => d.indexOf(x) === i).slice(0, 3), kart = a.bitir({ baslik: H.length > 1 ? 'İki ada, iki harita' : 'Haritanın adı: ' + H[0].ad, metin: (dolu ? yazi + ' ' : '') + 'Bedendeki bir iz tek başına duyguyu söylemez, ama “şu an bende ne oluyor?” diye sormak için iyi bir yer olur. Seni sık sık zorlayan bir his varsa güvendiğin bir yetişkinle konuşabilirsin.', duygular: H.map(m => m.ad), not: dolu || soz.trim() ? 'Beden haritam. ' + yazi + (soz.trim() ? ' ' + soz.trim() : '') : null });
   if (oneri.length) kart.querySelector('p').after(el('div', { class: 'bh-dene' }, [el('h4', {}, 'Bu işaretleri fark edince deneyebilirsin'), el('ul', {}, kul.filter(k => oneri.includes(DENE[k])).filter((k, i, d) => d.findIndex(j => DENE[j] === DENE[k]) === i).map(k => el('li', {}, [karo(k, 22), el('span', {}, [el('strong', {}, DESEN[k][0] + ': '), DENE[k]])])))]));
  }

  /* Başkalarının haritaları */
  var ornek = el('section', { class: 'bh-ornek' }), ornekIc = el('div', { class: 'bh-cift', 'aria-live': 'polite' });
  function ornekCiz() {
   var o = ORNEK[ornekNo % ORNEK.length]; ornek.querySelector('.bh-oad').textContent = 'Aynı duygu, iki harita: ' + o[0];
   ornekIc.replaceChildren.apply(ornekIc, o.slice(1).map(function(c) { var b = Object.keys(c[2]).map(function(y) {return { y: y, d: c[2][y] }}), f = el('figure', {}), r = el('div', { role: 'img', 'aria-label': c[0] + ' haritası: ' + ozet({ b: b }) }); r.innerHTML = '<svg viewBox="8 4 224 426"><path d="' + BEDEN + '" stroke="#417b95" stroke-width="18" stroke-linejoin="round"/>' + kara(ON, b) + '</svg>'; f.append(r, el('figcaption', {}, [el('strong', {}, c[0]), el('span', {}, '“' + c[1] + '”')])); return f}));
  }
  ornek.append(el('div', { class: 'bh-obas' }, [el('h3', { class: 'bh-oad' }), dg('dugme ikincil', function() { ornekNo++; ornekCiz()}, [a.ikon('shuffle'), 'Başka duygu'])]), ornekIc, el('p', { class: 'soluk' }, 'Seninki bunlardan birine benzeyebilir, hiçbirine de benzemeyebilir. Haritanın doğru hâli yok.'));

  /* Düzen */
  function duzen() {
   genis = !dar.matches; var karsi = yanyana && !genis && H.length > 1; kok.classList.toggle('bh-karsi', karsi); svg.dataset.arac = arac;
   ust(); gorunum(); adlar(); notYaz(); bolgeCiz(); bolgeler.hidden = arac !== 'bolge' || karsi; kalinSec.hidden = arac !== 'firca'; tek.hidden = H.length > 1;
   ana.replaceChildren(H.length > 1 ? a.ikon('columns-2') : a.ikon('plus'), H.length > 1 ? 'Haritaları karşılaştır' : 'Yanına ikinci duygu ekle'); if (!kars.hidden) ana.hidden = true;
   ipucu.textContent = karsi ? 'Bir haritayı değiştirmek için üstüne dokun.' : { firca: 'Bir işaret seç, bedenin üstünde sürerek boya. Klavyeyle ya da tek dokunuşla işaretlemek için “Bölge” aracını seç.', bolge: 'Bedende bir yere ya da aşağıdaki adlardan birine dokun. Yeniden dokununca silinir.', silgi: 'Silmek istediğin işaretin üstüne dokun.' }[arac];
  }
  if (eski) { var don = el('p', { class: 'bh-don' }, dg('dugme sade', function() { H = eski.h; soz = eski.soz || ''; alan.value = soz; aktif = 0; gecmis = []; geri.disabled = true; don.remove(); susle(); cizAda(0); cizAda(1); duzen(); canlan(); sakla(); sec.focus()}, [a.ikon('map'), 'Son haritamı getir']))}
  kok.append(el('p', { class: 'giris' }, 'Duygular bedende de iz bırakır. Bir duygu seç; onu bedeninin neresinde, nasıl hissettiğini bu adaya işaretle. Sonra yanına ikinci bir duygu ekleyip iki haritayı karşılaştırabilirsin.'), el('div', { class: 'bh-ust' }, [el('div', { class: 'bh-sec' }, [etk, sec]), an]));
  if (don) kok.append(don);
  kok.append(sekme, el('div', { class: 'bh-tahta' }, [svgKutu, lejant]), el('div', { class: 'bh-arac' }, [aracSec, kalinSec, geri, temizle]), ipucu, bolgeler, not, el('div', { class: 'at-dugmeler' }, [ana, tek]), kars, ornek);
  a.guvenli(alan); genis = !dar.matches; susle(); cizAda(0); cizAda(1); duzen(); ornekCiz(); canlan();
  a.dinle(window, 'resize', function() { if (dar.matches === genis) duzen()});
 }
});
