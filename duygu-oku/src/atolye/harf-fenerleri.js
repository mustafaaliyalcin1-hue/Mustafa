// HARF FENERLERİ: fenerlerden duygu sözcüğü kurulur, sözcük takımyıldız olur.
function kapakFener(x, y, o, r) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + o + ') rotate(' + r + ')"><circle r="40" fill="url(#hf-ki)"/><path d="M-13 18C-20 2-20-24 0-25 20-24 20 2 13 18z" fill="#ffd186"/><path d="M-5 18C-9 0-8-20 0-25 8-20 9 0 5 18z" fill="#ffe6b3"/><path d="M-13 18h26l-2 5h-22z" fill="#a05a34"/></g>'; }
var KAPAK = '<svg viewBox="0 0 320 180"><defs><linearGradient id="hf-kg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101b3d"/><stop offset=".65" stop-color="#35396f"/><stop offset="1" stop-color="#6d5078"/></linearGradient><radialGradient id="hf-ki"><stop offset="0" stop-color="#ffcf7d" stop-opacity=".6"/><stop offset="1" stop-color="#ffcf7d" stop-opacity="0"/></radialGradient></defs><rect width="320" height="180" fill="url(#hf-kg)"/><g fill="#e9e4ff" opacity=".6"><circle cx="22" cy="20" r="1.1"/><circle cx="60" cy="76" r=".9"/><circle cx="104" cy="14" r="1"/><circle cx="176" cy="20" r="1"/><circle cx="292" cy="22" r="1.2"/><circle cx="304" cy="88" r="1"/><circle cx="16" cy="104" r="1"/><circle cx="214" cy="78" r=".9"/></g><path d="M44 58L88 34 134 54 182 30" stroke="#ffe3a3" stroke-width="1.6" fill="none"/><path d="M182 30L230 48 278 26" stroke="#c9c5ea" stroke-width="1.4" stroke-dasharray="2 5" fill="none"/><g fill="#fff3d0"><path d="M44 48l2.6 7.4 7.4 2.6-7.4 2.6L44 68l-2.6-7.4L34 58l7.4-2.6z"/><path d="M88 24l2.6 7.4 7.4 2.6-7.4 2.6L88 44l-2.6-7.4L78 34l7.4-2.6z"/><path d="M134 44l2.6 7.4 7.4 2.6-7.4 2.6L134 64l-2.6-7.4-7.4-2.6 7.4-2.6z"/><path d="M182 18l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/></g><g fill="#35396f" stroke="#c9c5ea" stroke-width="1.4"><circle cx="230" cy="48" r="5"/><circle cx="278" cy="26" r="5"/></g>' + kapakFener(226, 88, .8, 5) + kapakFener(160, 100, .95, -4) + kapakFener(94, 94, .72, 4) + kapakFener(282, 114, .62, -6) + '<path d="M0 148q60-22 130-8t190-8v48H0z" fill="#1c2147"/><path d="M0 160l0-14 16-12 16 12v34H0zM34 180v-28l20-14 20 14v28zM262 180v-30l19-14 19 14v30zM298 180v-22l14-11 14 11v22z" fill="#11152f"/><g fill="#ffcf7d"><path d="M12 152h8v9h-8zM44 158h7v9h-7zM57 158h7v9h-7zM277 156h8v9h-8z"/></g><g fill="#11152f"><path d="M80 170q100-22 180 0v10H80z"/><circle cx="152" cy="142" r="5.5"/><path d="M144 164c0-20 16-20 16 0z"/><circle cx="174" cy="146" r="4.8"/><path d="M167 165c0-18 14-18 14 0z"/><path d="M147 153l-6-13M157 152l7-13" stroke="#11152f" stroke-width="3" stroke-linecap="round"/></g></svg>';

// y: takımyıldızın çizgisi (0 yukarı, 8 aşağı) · ek: baştan yanan son harf sayısı · ip: [cümle, aynı sahnede olabilecek başka duygular] · n: ince fark
var S = {
  'Kaygı': { y: '35152', ip: [['Yarın sözlü var. Defne kitabını üçüncü kez açtı; aklından geçen her cümle “ya olmazsa” diye başlıyordu.', ['Tedirginlik']], ['Kardeşi eve geç kalınca Yiğit pencereden ayrılamadı, her ayak sesinde kapıya koştu.', ['Şefkat', 'Öfke']], ['Nehir doktorun kapısında sıra beklerken olabilecek bütün kötü ihtimalleri bir bir saydı.', ['Tedirginlik']]], n: 'Çoğu zaman henüz olmamış bir şeyle ilgilidir. Akıl, önden gidip yolu yoklar gibidir.' },
  'Tedirginlik': { ek: 3, y: '45362545343', ip: [['Baran yeni servise bindi. Kimin yanına oturacağını bilemeden, çantasına sarılıp etrafına bakındı.', ['Merak', 'Yalnızlık']], ['Elektrik kesilince koridor birden sessizleşti. Ece adımlarını yavaşlatıp duvara tutundu.', ['Kaygı']], ['Öğretmen “Ders sonunda biraz kalır mısın?” dedi, nedenini söylemedi. Kerem’in gözü saate takılıp kaldı.', ['Kaygı', 'Merak']]], n: 'Kaygıdan daha hafif olabilir, bazen ona dönüşebilir. Yeni bir bilgi ya da tanıdık bir yüz onu yumuşatabilir.' },
  'Kararsızlık': { ek: 3, y: '17171717454', ip: [['Zeynep hem satranç hem tiyatro kulübünün formunu doldurdu. Son teslim zili çaldı, ikisi de hâlâ elindeydi.', ['Heyecan', 'Kaygı']], ['Ömer mesajı yazdı, sildi, yeniden yazdı. Göndersem mi, yarın yüz yüze mi konuşsam, diye düşündü.', ['Tedirginlik']], ['Dondurmacıda sıra Asya’ya geldi. Bir limona baktı, bir vişneye; arkasındakine “Sen geç” dedi.', ['Heyecan']]], n: 'İki seçeneğin de sana bir şey söylediğini gösterir. Bazen eksik olan karar değil, biraz daha bilgidir.' },
  'Öfke': { y: '6180', ip: [['Kaan sırada yirmi dakika bekledi. Tam önüne geçtiklerinde çenesi kasıldı, sesi yükseldi.', ['Hayal kırıklığı']], ['Defterindeki çizimin izinsizce elden ele dolaştığını görünce Ada’nın yüzü ateş gibi oldu.', ['Utanç', 'Üzüntü']], ['“Ben yapmadım” dedi Utku, üçüncü kez. Kimse dinlemeyince kapıyı sertçe çekip çıktı.', ['Üzüntü', 'Yalnızlık']]], n: 'Çoğu zaman bir sınırı ya da haksızlığı haber verir. Duygunun kendisi başka, onunla ne yaptığın başkadır.' },
  'Yalnızlık': { ek: 3, y: '076767565', ip: [['Kantin kalabalıktı. Mert tepsisiyle durdu, her masada bir sohbet vardı ama hiçbiri onu çağırmıyordu.', ['Üzüntü', 'Tedirginlik']], ['Doğum günü mesajları geldi geçti. Selin telefonu kapatınca, kimse nasılsın diye sormadı, diye düşündü.', ['Üzüntü', 'Hayal kırıklığı']], ['Sınıftaki herkes aynı şakaya güldü. Emir de güldü, yine de camın öbür tarafındaymış gibiydi.', ['Özlem']]], n: 'Tek başına olmakla aynı şey değildir. İnsan kalabalıkta da kendini uzakta, tek başınayken de iyi hissedebilir.' },
  'Özlem': { y: '61216', ip: [['Taşınan komşularının balkonunda artık başka çamaşırlar asılıydı. İpek yine de akşamları oraya bakıyordu.', ['Üzüntü', 'Yalnızlık']], ['Kampın üçüncü gecesi Deniz, evdeki çaydanlığın sesini düşünürken gülümsedi, sonra gözleri doldu.', ['Üzüntü']], ['Dedesinin eski hırkasını dolapta bulan Yusuf, onu yüzüne götürüp bir süre öyle kaldı.', ['Üzüntü', 'Minnettarlık']]], n: 'İçinde hem uzaklık hem sevgi taşır. Bu yüzden insanı aynı anda gülümsetip burabilir.' },
  'Üzüntü': { y: '135788', ip: [['Akvaryumdaki yaşlı balık o sabah hareketsizdi. Elif kahvaltısına dokunmadan uzun süre camın önünde oturdu.', ['Özlem']], ['Çınar en sevdiği defterini yağmurda sırılsıklam buldu. Sayfaları tek tek ayırdı, hiç konuşmadı.', ['Öfke', 'Pişmanlık']], ['Annesi hafta sonu da çalışacağını söyleyince Ayşe “Olur” dedi, sesi gittikçe küçüldü.', ['Hayal kırıklığı', 'Özlem']]], n: 'Bir şeyin senin için değerli olduğunu anlatır. Paylaşınca yok olmasa da taşıması kolaylaşabilir.' },
  'Şefkat': { y: '147741', ip: [['Küçük Arda düşüp ağlayınca Derya çömeldi, dizindeki tozu usulca silip “Buradayım” dedi.', ['Kaygı']], ['Hasan, titreyen yavru kediye kendi atkısından bir yuva yaptı ve yanına sessizce oturdu.', ['Üzüntü', 'Merak']], ['Babaannesinin gözlüğü burnundan kaymıştı. Melis onu uyandırmadan üstünü örttü.', ['Minnettarlık']]], n: 'Karşındakini düzeltmeye değil, yanında olmaya benzer. İnsan bunu kendine de gösterebilir.' },
  'Merak': { y: '73015', ip: [['Eski radyonun arkasındaki vidalar Can’a göz kırpıyordu. İçinde ne var acaba, diye tornavidayı aradı.', ['Heyecan']], ['Kitabın son sayfası yırtılmıştı. Sude kütüphaneciye, bunun bir kopyası daha var mı, diye sordu.', ['Hayal kırıklığı']], ['Yeni gelen çocuk defterine tuhaf harfler çiziyordu. Levent yanına gidip “Bu hangi alfabe?” dedi.', ['Hayranlık', 'Hayret']]], n: 'Bilmemeyi rahatsızlıktan çıkarıp bir soruya çevirir. Bazen çekingenliğin yanında durur ve onu öne iter.' },
  'Heyecan': { y: '7261504', ip: [['Gezi sabahı Tuna alarmdan bir saat önce uyandı. Çantasını dört kez kontrol etti, yerinde duramıyordu.', ['Sevinç', 'Kaygı']], ['Perde açılmak üzereydi. Lina’nın kalbi hızla çarpıyor, ayakları kendiliğinden sahneye gidiyordu.', ['Kaygı', 'Gurur']], ['Kargonun kapıda olduğunu duyunca Bora merdivenleri ikişer ikişer indi.', ['Merak', 'Sevinç']]], n: 'Bedende kaygıya çok benzeyebilir. Farkı çoğu zaman aklındaki cümlede bulunur: “Bir an önce olsa.”' },
  'Hayret': { y: '666015', ip: [['Derste hiç konuşmayan Polat sahneye çıkıp türkü söyleyince bütün sınıfın ağzı açık kaldı.', ['Hayranlık']], ['Saksıya gömüp unuttuğu limon çekirdeği filiz vermişti. Mina gözlerini ovup bir daha baktı.', ['Sevinç', 'Umut']], ['Baba, oğlunun yaptığı kâğıt köprünün üç ansiklopediyi taşıdığını görünce bir an sözcük bulamadı.', ['Gurur', 'Hayranlık']]], n: 'Bildiğini sandığın dünyanın bir an yerinden oynamasıdır. Arkasından çoğu zaman başka bir duygu gelir.' },
  'Utanç': { y: '13577', ip: [['Öğretmene yanlışlıkla “anne” diyen Berk’in kulakları kızardı, sıranın altına girmek istedi.', ['Pişmanlık']], ['Herkes alkışlarken Naz’ın tepsisi yere düştü. Gözler ona döndü, o ayakkabılarına baktı.', ['Kaygı', 'Üzüntü']], ['Okuma sırasında dili dolaşan Eymen, gülüşmeleri duyunca kitabı yüzüne kaldırdı.', ['Öfke', 'Üzüntü']]], n: '“Beni nasıl gördüler?” sorusuyla gelir. Senin aklında kalan an, başkalarının aklından çoktan çıkmış olabilir.' },
  'Suçluluk': { ek: 3, y: '24678765', ip: [['Kırılan vazoyu kedi kırdı sanıyorlardı. Oya sofrada başını kaldıramadı, lokması büyüdü.', ['Kaygı', 'Utanç']], ['Ali, kardeşinin son kurabiyesini yemişti. Kardeşi boş kutuya bakınca boğazı düğümlendi.', ['Pişmanlık']], ['Arkadaşının sırrı ağzından kaçmıştı. İrem bütün gün onun gözlerine bakmaktan kaçındı.', ['Pişmanlık', 'Utanç']]], n: '“Yaptığım şey birini incitti” der. Bu yüzden onarmaya, özür dilemeye yol gösterebilir.' },
  'Pişmanlık': { ek: 3, y: '135787543', ip: [['Tartışmanın ortasında ağzından çıkan sözü düşündü Kenan. Keşke bir nefes bekleseydim, dedi.', ['Suçluluk', 'Üzüntü']], ['Selim, gösteriye katılmadığı için resimlere uzaktan baktı. Bir daha sorsalar bu kez evet derdi.', ['Özlem', 'Kıskançlık']], ['Bütün harçlığını ilk gün bitiren Pelin, cuma günü boş cüzdanına bakıp başka türlü yapmayı diledi.', ['Hayal kırıklığı']]], n: 'Geriye dönüp “başka türlü olabilirdi” demektir. Bugün bildiğin şeyi o gün bilmiyor olabilirsin.' },
  'Kıskançlık': { ek: 3, y: '3636363645', ip: [['En yakın arkadaşı yeni gelen kızla fısıldaşıp gülünce Bade’nin içinde küçük bir diken kıpırdadı.', ['Yalnızlık', 'Kaygı']], ['Herkes Onur’un projesinin başına toplanmıştı. Tolga kendi maketine baktı, onu soran yoktu.', ['Üzüntü', 'Hayal kırıklığı']], ['Yeni doğan kardeşine gelen hediyeleri sayan Alp, “Bana da bakın” demek istedi ama susmayı seçti.', ['Yalnızlık', 'Öfke']]], n: 'Kötü biri olduğunu göstermez. Neyi istediğini ya da neyi kaybetmekten çekindiğini fısıldar.' },
  'Hayal kırıklığı': { ek: 4, y: '310012467787665', ip: [['Haftalardır beklenen maç yağmur yüzünden iptal edildi. Ege formasını yavaş yavaş katlayıp dolaba koydu.', ['Üzüntü', 'Öfke']], ['Listeyi baştan sona iki kez okudu Nisa. Seçilenler arasında adı yoktu, elindeki kalem öylece kaldı.', ['Üzüntü', 'Kıskançlık']], ['Kutudan düşlediği uçurtma değil, bir çift çorap çıktı. Efe teşekkür etti ama gülüşü yarım kaldı.', ['Üzüntü', 'Minnettarlık']]], n: 'Beklentinin yüksekliği kadar yer kaplar. Bir şeyi gerçekten istemiş olduğunu da anlatır.' },
  'Umut': { y: '7532', ip: [['İlk iki tohum çıkmamıştı. Zehra üçüncüyü ekerken saksıyı güneşe çevirdi, belki bu kez, dedi.', ['Merak', 'Heyecan']], ['Bacağı alçıda olan Doruk, takvimde bahar turnuvasını yuvarlak içine aldı.', ['Özlem', 'Heyecan']], ['Küs oldukları sıraya bir not bıraktı Feride. Cevap gelmese de bugün bir adım attım, diye düşündü.', ['Kaygı', 'Pişmanlık']]], n: 'Her şeyin güzel olacağını bilmek değildir. “Olabilir” diyen küçük kapıyı açık bırakmaktır.' },
  'Sevinç': { y: '631136', ip: [['Kapıda bir yıldır görmediği kuzeni duruyordu. Melike koşup boynuna atladı, ikisi birden konuşmaya başladı.', ['Hayret', 'Özlem']], ['“Kar tatili!” diye bağırdı Tarık. Evin içinde çorapla kaya kaya bir tur attı.', ['Heyecan', 'Rahatlama']], ['Kaybolan bileklik cebinin astarından çıkınca Gülce olduğu yerde zıpladı.', ['Rahatlama', 'Hayret']]], n: 'Bazen gürültülü, bazen sessizdir. Birine anlattığında çoğu zaman biraz daha uzun kalır.' },
  'Gurur': { y: '74037', ip: [['Aylarca takıldığı parçayı sonunda durmadan çaldı Ela. Son notada sırtı kendiliğinden dikleşti.', ['Sevinç', 'Rahatlama']], ['Mahalleye yaptıkları kuş evinde ilk serçeyi gördüler. “Bunu biz yaptık” dedi Taha.', ['Sevinç', 'Hayret']], ['Küçük kardeşi, onun öğrettiği gibi ilk kez kendi başına okudu. Cemre karşısında gülümseyerek dinledi.', ['Sevinç', 'Şefkat']]], n: 'Bunun için başkasından üstün olmak gerekmez, dünkü çabana bakmak yeter.' },
  'Rahatlama': { ek: 2, y: '012345667', ip: [['Sunum bitti, alkışlar sustu. Arif sırasına oturup omuzlarını indirdi, uzun bir nefes verdi.', ['Gurur', 'Sevinç']], ['Telefonun öbür ucundaki ses “İyiyim, sadece otobüsü kaçırdım” deyince Sena’nın elleri gevşedi.', ['Sevinç', 'Öfke']], ['Günlerdir sakladığı şeyi ablasına anlattı Kıvanç. Sanki sırtındaki çantayı yere bırakmıştı.', ['Minnettarlık']]], n: 'Gerginlik çekildiğinde kalan boşluktur. Bazen gülmeyle, bazen birkaç damla gözyaşıyla gelir.' },
  'Minnettarlık': { ek: 3, y: '765432234556', ip: [['Hasta olduğu hafta bütün notları onun için temize çekmişlerdi. Aras deftere bakıp içinin ısındığını fark etti.', ['Sevinç', 'Hayret']], ['Servis şoförü, Beren’in unuttuğu mandolini akşam kapıya kadar getirdi. Beren defalarca teşekkür etti.', ['Rahatlama', 'Sevinç']], ['İlk gün yanına oturan, okulu gezdiren kişiyi düşündü Fırat. O olmasaydı ilk günüm ne zor geçerdi, dedi.', ['Özlem']]], n: 'Borç gibi değil, sıcak bir bağ gibi hissedilir. Tek bir sözle de uzun bir mektupla da anlatılabilir.' },
  'Hayranlık': { ek: 3, y: '765432101', ip: [['Buse, ustanın çamuru birkaç dokunuşla testiye çevirişini gözünü kırpmadan izledi.', ['Merak', 'Hayret']], ['Arkadaşı işaret diliyle bir masal anlattı. Koray, elleri dans ediyor sanki, diye düşündü.', ['Hayret', 'Merak']], ['Komşu teyze yetmişinde bisiklet öğrenmişti. Duru onu her gördüğünde el sallıyordu.', ['Hayret', 'Sevinç']]], n: 'Başkasındaki güzelliği büyütmeden ve kendini küçültmeden görebilmektir. “Ben de denesem” sorusunu doğurabilir.' }
};
var KARDES = { I: 'İ', 'İ': 'I', O: 'Ö', 'Ö': 'O', U: 'Ü', 'Ü': 'U', S: 'Ş', 'Ş': 'S', C: 'Ç', 'Ç': 'C', G: 'Ğ', 'Ğ': 'G' }, ALFABE = 'ABCDEFGHKLMNOPRSTUÜVYZİIÖŞÇ', KAC = 4;
function buyut(s) { return s.toLocaleUpperCase('tr'); }
function karistir(d) { d = d.slice(); for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; } return d; }
// Sözcüğün yıldız yerleri: x soldan sağa okunur, y duygunun çizgisidir
function noktalar(ad, x0, y0, g, y, enAra) { var h = buyut(ad).split(''), ara = Math.min(enAra, g / (h.length - 1)), bas = x0 + (g - ara * (h.length - 1)) / 2, v = S[ad].y; return h.map(function (c, i) { return { h: c, x: bas + ara * i, y: y0 + y * v[i] / 8 }; }).filter(function (p) { return p.h !== ' '; }); }
function yildiz(x, y, r) { var k = r * .24; return 'M' + [[0, -r], [k, -k], [r, 0], [k, k], [0, r], [-k, k], [-r, 0], [-k, -k]].map(function (p) { return (x + p[0]).toFixed(1) + ' ' + (y + p[1]).toFixed(1); }).join('L') + 'z'; }
function toz(n, g, y) { var s = '', t = 7; for (var i = 0; i < n; i++) { t = (t * 73 + 41) % 1009; var x = t / 1009 * g; t = (t * 73 + 41) % 1009; s += '<circle cx="' + x.toFixed(1) + '" cy="' + (t / 1009 * y).toFixed(1) + '" r="' + (.6 + i % 4 * .25) + '"/>'; } return '<g fill="#dcd9f5" opacity=".5">' + s + '</g>'; }
var FENER = '<svg viewBox="0 0 64 80" aria-hidden="true"><path class="hf-kagit" d="M14 62C2 42 0 5 32 4 64 5 62 42 50 62z"/><path class="hf-dilim" d="M23 62C14 40 14 12 32 4 50 12 50 40 41 62"/><path class="hf-cember" d="M14 62h36l-3 7H17z"/><path class="hf-alev" d="M32 61c-7 7-5 14 0 15 5-1 7-8 0-15z"/></svg>';
function ev(x, y, g, h, isik) { return '<path d="M' + x + ' 200V' + y + 'l' + g / 2 + ' ' + -h + ' ' + g / 2 + ' ' + h + 'V200z"/><path d="M' + (x + g * .68) + ' ' + (y - h * .5) + 'v' + -h * .62 + 'h7v' + h * .75 + 'z"/>' + (isik || []).map(function (k) { return '<path class="hf-cam" d="M' + (x + k[0]) + ' ' + (y + k[1]) + 'h10v12h-10z"/>'; }).join(''); }
var DAMLAR = '<svg class="hf-damlar" viewBox="0 0 900 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path class="hf-tepe" d="M0 116q130-50 300-18t330-14 270 22v114H0z"/><g class="hf-on" transform="translate(0 -22)">' + ev(20, 128, 76, 30, [[18, 14], [44, 14]]) + ev(104, 146, 60, 24, [[24, 12]]) + ev(208, 134, 70, 28, [[14, 14], [42, 14]]) + ev(612, 136, 72, 28, [[16, 14], [42, 14]]) + ev(700, 124, 84, 32, [[20, 16], [50, 16]]) + ev(806, 144, 66, 24, [[26, 12]]) + '<path d="M0 172q220-14 330-14t130-18 130 18 310 14v60H0z"/><path d="M186 172v-26m0-34c-15 6-19 34 0 36 19-2 15-30 0-36z" stroke="#0e1230" stroke-width="5"/><circle cx="436" cy="112" r="8"/><path d="M424 146c-2-32 26-32 24 0z"/><path d="M428 128l-9-19M444 127l11-17" class="hf-kol"/><circle cx="478" cy="118" r="7"/><path d="M468 146c-1-28 21-28 20 0z"/><path d="M484 131l9 12" class="hf-kol"/></g></svg>';

DO.atolye.ekle({
  id: 'harf-fenerleri', ad: 'Harf Fenerleri', oda: 'adlandir', ikon: 'whole-word', sure: '3 dk', sira: 6, kapak: KAPAK,
  ozet: 'Fenerlerdeki harflerle duygunun adını kur, sözcük takımyıldız olsun.',
  kur: function (kok, a) {
    var el = a.el, kayit = a.yukle(null) || {}, yanan = (kayit.yanan || []).filter(function (x) { return S[x]; }), sesli = kayit.ses !== false;
    var TOPLAM = Object.keys(S).length, tur = [], sira = 0, w = null, bulunan = [], mesgul = 0;
    function sakla() { a.kaydet({ yanan: yanan, ses: sesli}); }
    function nota(hz, sn, o) { if (sesli) a.nota(hz, sn, o); }

    /* ---- İskelet ---- */
    var ipucu = el('p', { class: 'hf-cumle' }), sayac = el('p', { class: 'hf-sayac' }), gok = el('div', { class: 'hf-gok' }), alan = el('div', { class: 'hf-alan', role: 'group', 'aria-label': 'Harf fenerleri' }), soz = el('p', { class: 'hf-soz', role: 'status', 'aria-live': 'polite' });
    var damlar = el('div', { class: 'hf-dam' }); damlar.innerHTML = DAMLAR; damlar.append(soz);
    var sahne = el('div', { class: 'hf-sahne' }, [el('div', { class: 'hf-yaprak hf-ipucu' }, [sayac, ipucu]), gok, alan, damlar]);
    var dIpucu = el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { w.c = (w.c + 1) % 3; cumle(); yaz('Aynı duygu için başka bir sahne geldi.'); } }, [a.ikon('message-square-quote'), 'Başka ipucu']);
    var dIsik = el('button', { type: 'button', class: 'dugme ikincil', onclick: isaretle }, [a.ikon('lightbulb'), 'Bir fener göster']);
    var dGec = el('button', { type: 'button', class: 'dugme sade', onclick: degistir }, [a.ikon('shuffle'), 'Başka sözcük']);
    var dSes = el('button', { type: 'button', class: 'dugme sade', onclick: function () { sesli = !sesli; sakla(); sesCiz(); a.bildir(sesli ? 'Fener sesleri açıldı.' : 'Fener sesleri kapandı.'); } });
    var dGok = el('button', { type: 'button', class: 'dugme sade', 'aria-expanded': 'false', onclick: function () { harita(haritaYer.hidden); } }, [a.ikon('telescope'), 'Gökyüzüm']);
    function sesCiz() { dSes.replaceChildren(sesli ? a.ikon('volume-2') : a.ikon('volume-x'), sesli ? 'Ses açık' : 'Ses kapalı'); }
    function gokCiz() { dGok.replaceChildren(a.ikon('telescope'), 'Gökyüzüm' + (yanan.length ? ' (' + yanan.length + ')' : '')); }
    var arac = el('div', { class: 'at-dugmeler hf-arac' }, [dIsik, dIpucu, dGec, dSes, dGok]), haritaYer = el('section', { class: 'hf-harita', hidden: true, 'aria-label': 'Gökyüzün' });
    var fare = matchMedia('(hover:hover) and (pointer:fine)').matches;
    kok.append(el('p', { class: 'giris' }, 'Önce cümleyi oku ve oradaki kişinin ne hissediyor olabileceğini düşün. Sonra duygunun adını, ilk harften başlayıp fenerlere sırayla ' + (fare ? 'tıklayarak ya da klavyeden harflere basarak kur.' : 'dokunarak kur.')), sahne, arac, haritaYer); sesCiz(); gokCiz();
    function yaz(m) { soz.textContent = m; }

    /* ---- Tur ve sözcük ---- */
    function uzun(ad) { return ad.replace(' ', '').length - (S[ad].ek || 0); }
    function turKur() {
      var hepsi = karistir(Object.keys(S)); hepsi.sort(function (x, y) { return yanan.indexOf(x) < 0 ? (yanan.indexOf(y) < 0 ? 0 : -1) : (yanan.indexOf(y) < 0 ? 1 : 0); });
      var kisa = hepsi.filter(function (x) { return uzun(x) < 6; }), kalan = hepsi.filter(function (x) { return uzun(x) >= 6; });
      tur = kisa.slice(0, 2).concat(kalan.slice(0, 2)); if (tur.every(function (x) { return yanan.indexOf(x) >= 0; })) tur = karistir(tur);
      tur.sort(function (x, y) { return uzun(x) - uzun(y); });
    }
    function sozcuk(ad) {
      var h = buyut(ad).replace(' ', '').split(''), hedef = h.length - (S[ad].ek || 0), harf = h.slice(0, hedef), ek = [];
      var kardes = harf.map(function (x) { return KARDES[x]; }).filter(function (x) { return x && h.indexOf(x) < 0; });
      if (kardes.length) ek.push(kardes[Math.floor(Math.random() * kardes.length)]);
      karistir(ALFABE.split('')).some(function (x) { if (h.indexOf(x) < 0 && ek.indexOf(x) < 0 && x !== KARDES[ek[0]]) ek.push(x); return ek.length >= (hedef > 8 ? 2 : 3); });
      var f = karistir(harf.concat(ek)); if (f.slice(0, hedef).join('') === harf.join('')) f.reverse();
      w = { ad: ad, h: h, hedef: hedef, n: 0, yandi: 0, yanlis: 0, c: Math.floor(Math.random() * 3), tamam: false };
      w.f = f.map(function (x, i) { return fener(x, i); });
      alan.classList.remove('hf-okuma'); alan.replaceChildren.apply(alan, w.f.map(function (q) { return q.b; }));
      [dIsik, dIpucu, dGec].forEach(function (b) { b.disabled = false; }); mesgul++; cumle(); yerlestir(); takim();
      yaz((/ /.test(ad) ? 'İki sözcüklü bir ad. ' : '') + (w.hedef < h.length ? 'Sondaki ' + (h.length - hedef) + ' yıldız baştan yanıyor. Kalan ' + hedef + ' harf senin.' : hedef + ' harfli bir sözcük. İlk harften başla.'));
    }
    function cumle() { sayac.textContent = 'Takımyıldız ' + (sira + 1) + ' / ' + tur.length; ipucu.textContent = S[w.ad].ip[w.c][0]; }
    function fener(x, i) {
      var b = el('button', { type: 'button', class: 'hf-fener hf-t' + i % 3, 'aria-label': x + ' harfi' }), ic = el('span', { class: 'hf-ic' }), q = { x: x, b: b, durum: '' };
      ic.innerHTML = FENER; ic.append(el('b', { 'aria-hidden': 'true' }, x)); ic.style.animationDelay = -(i * 1.37 % 5).toFixed(2) + 's'; ic.style.animationDuration = 4.6 + i % 4 * .7 + 's'; b.append(ic);
      q.dx = Math.random() - .5; q.dy = Math.random() - .5; b.addEventListener('click', function () { dokun(q); }); return q;
    }
    function yerlestir() {
      var g = alan.clientWidth, tel = g < 560, n = w.f.length, hucre = tel ? 62 : 104, sutun = Math.max(3, Math.floor((g - 12) / hucre)), satir = Math.max(2, Math.ceil(n / sutun)); sutun = Math.ceil(n / satir);
      var sy = tel ? 88 : 104, en = Math.min((g - 12) / sutun, tel ? 78 : 132), by = tel ? 72 : 88;
      alan.style.height = satir * sy + 18 + 'px';
      w.f.forEach(function (q, i) { var s = Math.floor(i / sutun), bu = Math.min(sutun, n - s * sutun), k = i - s * sutun, kay = bu === sutun ? (s % 2 ? .12 : -.12) * en : 0; if (tel && sutun > 4) kay = 0;
        q.b.style.left = g / 2 + (k - (bu - 1) / 2) * en + kay + q.dx * Math.max(0, en - (tel ? 60 : 78)) + 'px'; q.b.style.top = 9 + s * sy + by / 2 + ((k % 2 ? 1 : -1) * (tel ? 3 : 5)) + q.dy * (sy - by) * .5 + 'px'; });
    }

    /* ---- Takımyıldız ---- */
    function yerler() { var g = gok.clientWidth, y = gok.clientHeight, p = g < 560 ? 17 : 46; return noktalar(w.ad, p, 24, g - p * 2, y - 78, g < 560 ? 52 : 82); }
    function takim(yeni) {
      var g = gok.clientWidth, y = gok.clientHeight, p = yerler(), boy = Math.min(g < 560 ? 23 : 28, (p[1].x - p[0].x) * .92), s = toz(34, g, y), yanik = function (i) { return i < w.yandi || i >= w.hedef; };
      for (var i = 1; i < p.length; i++) { var on = yanik(i) && yanik(i - 1); s += '<path class="' + (on ? 'hf-cizgi' : 'hf-iz') + '" d="M' + p[i - 1].x.toFixed(1) + ' ' + p[i - 1].y.toFixed(1) + 'L' + p[i].x.toFixed(1) + ' ' + p[i].y.toFixed(1) + '"/>'; }
      p.forEach(function (q, i) {
        if (yanik(i)) s += '<g class="' + (i === yeni ? 'hf-yeni' : '') + '" style="transform-origin:' + q.x + 'px ' + q.y + 'px"><circle class="hf-hale" cx="' + q.x + '" cy="' + q.y + '" r="20"/><path class="hf-yildiz" d="' + yildiz(q.x, q.y, i >= w.hedef ? 7.5 : 10) + '"/></g><text x="' + q.x + '" y="' + (q.y + 16 + boy * .72) + '" font-size="' + boy + '">' + q.h + '</text>';
        else s += '<circle class="hf-bos' + (i === w.yandi ? ' hf-sira' : '') + '" cx="' + q.x + '" cy="' + q.y + '" r="' + (i === w.yandi ? 8 : 5.5) + '"/>';
      });
      gok.innerHTML = '<svg viewBox="0 0 ' + g + ' ' + y + '" role="img" aria-label="' + (w.tamam ? w.ad + ' takımyıldızı' : 'Sözcük: ' + p.map(function (q, i) { return yanik(i) ? q.h : 'boş'; }).join(', ')) + '"><defs><radialGradient id="hf-h"><stop offset="0" stop-color="#ffd58a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient></defs>' + s + '</svg>';
      if (w.tamam) { var fig = DO.ikon(DO.duygu(w.ad).ikon); fig.setAttribute('class', 'hf-figur'); gok.prepend(fig); }
    }
    function yerTut(i) { var k = gok.getBoundingClientRect(), s = sahne.getBoundingClientRect(), p = yerler()[i]; return { x: k.left - s.left + p.x, y: k.top - s.top + p.y }; }
    function merkez(b) { var r = b.getBoundingClientRect(), s = sahne.getBoundingClientRect(); return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 }; }

    /* ---- Dokunma ---- */
    function dokun(q) {
      if (!w || w.tamam || w.n >= w.hedef || q.durum) return; var bek = w.h[w.n]; isaretSil();
      if (q.x !== bek) return geriDon(q, bek);
      var i = w.n++, son = w.n === w.hedef, v = mesgul, kopya = q.b.firstChild.cloneNode(true), m = merkez(q.b), t = yerTut(i), odak = document.activeElement === q.b; q.durum = 'gitti';
      nota([262, 294, 330, 392, 440, 523, 587, 659, 784, 880][i], 1.5, { guc: .1 });
      q.b.classList.add('hf-gitti'); q.b.tabIndex = -1; q.b.setAttribute('aria-hidden', 'true'); if (odak && !son) odakla();
      if (!son) yaz(q.x + ' yerini buldu. ' + (w.hedef - w.n === 1 ? 'Bir harf kaldı.' : 'Sıradaki yıldız seni bekliyor.')); else yaz('Son fener göğe çıkıyor.');
      function kon() { kopya.remove(); if (v !== mesgul) return; w.yandi++; if (w.yandi === w.hedef) tamam(); else takim(w.yandi - 1); }
      if (a.sakin || !kopya.animate) return kon();
      kopya.className = 'hf-ucan ' + q.b.className.match(/hf-t\d/)[0]; kopya.style.left = m.x + 'px'; kopya.style.top = m.y + 'px'; sahne.append(kopya);
      var dx = t.x - m.x, dy = t.y - m.y; kopya.animate([{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(calc(-50% + ' + dx * .35 + 'px),calc(-50% + ' + dy * .7 + 'px)) scale(.8)', offset: .6 }, { transform: 'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px)) scale(.12)', opacity: .7 }], { duration: 620, easing: 'cubic-bezier(.4,.1,.4,1)', fill: 'forwards' }); a.sonra(kon, 600);
    }
    function geriDon(q, bek) {
      var varMi = w.h.slice(w.n, w.hedef).indexOf(q.x) >= 0, k = KARDES[bek] === q.x; nota(196, .9, { guc: .06 });
      yaz(k ? 'Çok yakın. ' + q.x + ' ile ' + bek + ' ayrı harfler; kardeşini dene.' : varMi ? q.x + ' bu sözcükte var ama sırası daha gelmedi. Fener yerine döndü.' : q.x + ' bu sözcükte geçmiyor. Feneri söndü, yerine döndü.');
      if (++w.yanlis % 3 === 0 && !k) yaz('Takıldıysan sorun değil. “Bir fener göster” sıradaki harfi, “Başka ipucu” aynı duygunun başka bir sahnesini getirir.');
      q.b.classList.add('hf-sonuk'); if (varMi) { clearTimeout(q.z); q.z = a.sonra(function () { q.b.classList.remove('hf-sonuk'); }, 1100); } else q.b.setAttribute('aria-label', q.x + ' harfi, bu sözcükte yok');
      if (!a.sakin && q.b.firstChild.animate) { var m = merkez(q.b), t = yerTut(w.n), x = (t.x - m.x) * .3, y = (t.y - m.y) * .4; q.b.firstChild.animate([{ transform: 'none' }, { transform: 'translate(' + x + 'px,' + y + 'px) scale(.9)', offset: .4 }, { transform: 'none' }], { duration: 950, easing: 'ease-in-out' }); }
    }
    function odakla() { var s = w.f.find(function (q) { return !q.durum; }); if (s) s.b.focus({ preventScroll: true }); }
    function isaretSil() { w.f.forEach(function (q) { q.b.classList.remove('hf-isaret'); }); }
    function isaretle() { if (w.tamam || w.n >= w.hedef) return; isaretSil(); var q = w.f.find(function (z) { return !z.durum && z.x === w.h[w.n]; }); if (!q) return; q.b.classList.remove('hf-sonuk'); q.b.classList.add('hf-isaret'); nota(523, .8, { guc: .05 }); yaz('Çevresinde halka olan fenere bak: ' + q.x + '.'); }
    function degistir() {
      if (w.tamam) return; var aday = karistir(Object.keys(S)).filter(function (x) { return tur.indexOf(x) < 0; }), yeni = aday.filter(function (x) { return yanan.indexOf(x) < 0; });
      aday = (yeni.length ? yeni : aday).sort(function (x, y) { return Math.abs(uzun(x) - uzun(w.ad)) - Math.abs(uzun(y) - uzun(w.ad)); }); tur[sira] = aday[Math.floor(Math.random() * Math.min(5, aday.length))]; sozcuk(tur[sira]);
    }

    /* ---- Sözcük tamam ---- */
    function tamam() {
      var ad = w.ad, d = DO.duygu(ad), v = S[ad], yan = v.ip[w.c][1], ek = v.ek, sonuncu = sira === tur.length - 1, odak = alan.contains(document.activeElement) || document.activeElement === document.body; w.tamam = true;
      if (yanan.indexOf(ad) < 0) yanan.push(ad); bulunan.push(ad); sakla(); gokCiz(); takim(w.hedef - 1); if (!haritaYer.hidden) harita(true);
      [392, 494, 587, 784].forEach(function (hz, i) { nota(hz, 2.2, { guc: .06, gecik: .1 + i * .11 }); }); yaz(ad + ' takımyıldızı parladı.');
      [dIsik, dIpucu, dGec].forEach(function (b) { b.disabled = true; });
      var ileri = el('button', { type: 'button', class: 'dugme', onclick: function () { if (sonuncu) bitti(); else { sira++; sozcuk(tur[sira]); gorunur(); odakla(); } } }, [sonuncu ? 'Gökyüzüme bak' : 'Sıradaki sözcük', a.ikon('arrow-right')]);
      var y = el('div', { class: 'hf-yaprak hf-anlam' }, [el('h3', {}, ad), el('p', {}, d.tanim), el('p', {}, v.n),
        el('p', { class: 'hf-yan' }, ['Aynı sahnede ' + (yan[1] ? 'bunlar' : 'şu') + ' da olabilir: '].concat(yan.map(a.duygu))),
        ek ? el('p', { class: 'hf-ek' }, buyut(ad).slice(0, -ek).toLocaleLowerCase('tr') + ' + ' + ad.slice(-ek) + ': sondaki ek, sözcüğü bir duygunun adına çevirdi.') : null, ileri]);
      alan.classList.add('hf-okuma'); alan.style.height = ''; alan.replaceChildren(y); if (odak) ileri.focus({ preventScroll: true }); y.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' });
    }
    function gorunur() { sahne.scrollIntoView({ block: 'nearest', behavior: 'auto' }); if (sahne.getBoundingClientRect().height > innerHeight - 120) sahne.scrollIntoView({ block: 'start', behavior: 'auto' }); }
    function bitti() {
      sahne.hidden = true; arac.hidden = true; harita(true); w = null;
      kapanis(''); haritaYer.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
    // Kapanış: kurulan sözcüklerden biri seçilince o duygunun ince farkı okunur, not ve defter önerisi ona göre değişir
    function kapanis(sec) {
      var liste = bulunan.slice(0, -1).join(', ') + ' ve ' + bulunan[bulunan.length - 1], hepsi = yanan.length >= TOPLAM;
      var b = a.bitir({ baslik: hepsi ? 'Gökyüzün baştan başa aydınlık' : 'Gökyüzün biraz daha aydınlık', metin: 'Bu gece ' + liste + ' sözcüklerini kurdun. Bir duygunun adını bulmak onu değiştirmez ama anlatmayı kolaylaştırabilir.',
        duygular: sec && S[sec] ? [sec].concat(bulunan.filter(function (x) { return x !== sec; })) : bulunan.slice(),
        not: 'Harf Fenerleri’nde kurduğum duygu sözcükleri: ' + bulunan.join(', ') + '.' + (sec && S[sec] ? ' Son günlerde bana en çok uğrayan: ' + sec + '.' : '') });
      var dler = bulunan.concat('Hiçbiri').map(function (x) { return el('button', { type: 'button', class: 'dugme ikincil', 'aria-pressed': String(x === sec), onclick: function () { kapanis(x); } }, x); });
      var kutu = el('div', { class: 'hf-ugrayan', role: 'group', 'aria-labelledby': 'hf-soru' }, [el('p', { id: 'hf-soru' }, 'Son günlerde bunlardan hangisi sana uğradı?'), el('div', { class: 'at-dugmeler' }, dler),
        sec ? el('p', { class: 'hf-yanit' }, S[sec] ? [el('strong', {}, sec + ': '), S[sec].n + ' Sözcüğü defterine ekleyebilir, istersen bunu not alabilirsin.'] : 'Olabilir. Bazen bir duygunun adı ancak ona benzeyen bir an yaşayınca yerine oturur. Gökyüzün burada, istediğin zaman yeni sözcük kurabilirsin.') : null]);
      var p = b.querySelector('p'); p.after(kutu); if (sec) { dler[bulunan.concat('Hiçbiri').indexOf(sec)].focus({ preventScroll: true }); a.bildir(S[sec] ? sec + ' seçildi.' : 'Hiçbiri seçildi.'); }
    }

    /* ---- Gökyüzüm: kurulan bütün takımyıldızlar ---- */
    function haritaSvg() {
      var tel = kok.clientWidth < 560, g = tel ? 360 : 860, st = tel ? 2 : 4, ch = tel ? 124 : 138, cw = g / st, n = yanan.length, satir = Math.ceil(n / st), Y = satir * ch + 74, s = '<rect width="' + g + '" height="' + Y + '" fill="#141d42"/><rect y="' + (Y - 130) + '" width="' + g + '" height="130" fill="url(#hf-ufuk)"/>' + toz(26 * satir, g, Y - 40);
      yanan.forEach(function (ad, i) {
        var r = Math.floor(i / st), bu = Math.min(st, n - r * st), x = (g - bu * cw) / 2 + (i - r * st) * cw, y = 12 + r * ch + (i % 2 ? 8 : 0), p = noktalar(ad, x + 26, y + 12, cw - 52, 56, 34), yeni = bulunan.indexOf(ad) >= 0;
        s += '<path d="M' + p.map(function (q) { return q.x.toFixed(1) + ' ' + q.y.toFixed(1); }).join('L') + '" fill="none" stroke="' + (yeni ? '#ffdc94' : '#a9a8d6') + '" stroke-width="' + (yeni ? 1.8 : 1.3) + '"/>' + p.map(function (q) { return '<path d="' + yildiz(q.x, q.y, yeni ? 7 : 5.5) + '" fill="#fff3d0"/>'; }).join('') + '<text x="' + (x + cw / 2) + '" y="' + (y + 100) + '" text-anchor="middle" fill="#f8efdc" font-family="Literata,Georgia,serif" font-size="' + (tel ? 16 : 18) + '" font-weight="600">' + ad + '</text>';
      });
      return '<svg viewBox="0 0 ' + g + ' ' + Y + '" role="img" aria-label="Kurduğun takımyıldızlar: ' + yanan.join(', ') + '"><defs><linearGradient id="hf-ufuk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4775" stop-opacity="0"/><stop offset="1" stop-color="#5a4775"/></linearGradient></defs>' + s + '<path d="M0 ' + (Y - 26) + 'q' + g * .2 + ' -26 ' + g * .45 + ' -8t' + g * .55 + ' -8V' + Y + 'H0z" fill="#0e1230"/></svg>';
    }
    function harita(ac) {
      haritaYer.hidden = !ac; dGok.setAttribute('aria-expanded', String(ac)); if (!ac) { haritaYer.replaceChildren(); return; }
      if (!yanan.length) { haritaYer.replaceChildren(el('p', { class: 'not' }, 'Kurduğun ilk sözcük burada bir takımyıldız olarak kalacak.')); return; }
      var r = el('div', { class: 'hf-resim' }); r.innerHTML = haritaSvg();
      haritaYer.replaceChildren(el('h3', {}, 'Gökyüzün'), el('p', { class: 'soluk' }, (yanan.length < TOPLAM ? TOPLAM + ' takımyıldızdan ' + yanan.length + ' tanesi yandı. ' : 'Bütün takımyıldızlar yandı, ' + TOPLAM + ' duygu sözcüğünün hepsini kurdun. ') + 'Her çizgi o duygunun gidişini anlatır: Umut yükselir, Üzüntü yavaşça iner.' + (bulunan.length && bulunan.length < yanan.length ? ' Bugün kurdukların sarı çizgili.' : '')), r, el('div', { class: 'at-dugmeler' }, el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { a.png(r.firstChild, 'gokyuzum'); } }, [a.ikon('download'), 'Resim olarak indir'])));
      if (!sahne.hidden) haritaYer.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' });
    }

    /* ---- Klavye ve boyut ---- */
    a.dinle(document, 'keydown', function (e) {
      if (!w || w.tamam || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return; var x = buyut(e.key); if (!/[A-ZÇĞİÖŞÜ]/.test(x)) return;
      var q = w.f.find(function (z) { return z.x === x && !z.durum; }); if (q) { e.preventDefault(); dokun(q); }
    });
    var eskiG = 0; a.dinle(window, 'resize', function () { if (sahne.hidden || !w || sahne.clientWidth === eskiG) return; eskiG = sahne.clientWidth; takim(); if (!w.tamam) yerlestir(); });
    turKur(); sozcuk(tur[0]); eskiG = sahne.clientWidth;
  }
});
