// KARIŞIK SAYFALAR — dağılan altı sayfa ipe asılır. Sıra "şu bundan önce" bağlarıyla denetlenir, birden çok diziliş olur.
var KAPAK = '<svg viewBox="0 0 320 180"><defs><linearGradient id="ks-k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#15324a"/><stop offset="1" stop-color="#4b8088"/></linearGradient><path id="ks-kp" d="M0 0h54v66q-27 5-54 0z"/></defs><rect width="320" height="180" fill="url(#ks-k)"/><circle cx="270" cy="34" r="15" fill="#f6dfa6"/><circle cx="263" cy="30" r="13" fill="#1b3a51"/><g fill="#f6dfa6"><circle cx="34" cy="20" r="1.5"/><circle cx="118" cy="16" r="1.2"/><circle cx="206" cy="22" r="1.5"/></g><path d="M0 128q60-26 130-8t190-14v74H0z" fill="#2b5f63"/><path d="M0 150q90-22 180-6t140-8v44H0z" fill="#234f4b"/><path d="M26 160V40M296 160V46" stroke="#7a5233" stroke-width="7" stroke-linecap="round"/><path d="M26 48q135 26 270 4" fill="none" stroke="#e8d3a4" stroke-width="2.5"/><g stroke="#33586a" stroke-width="2.4" stroke-linecap="round"><g transform="translate(46 54) rotate(4)"><use href="#ks-kp" fill="#fbf3df" stroke="none"/><circle cx="27" cy="21" r="9" fill="#e9b44c" stroke="none"/><path d="M9 40h36M9 48h36M9 56h22"/></g><g transform="translate(118 62) rotate(-3)"><use href="#ks-kp" fill="#fbf3df" stroke="none"/><path d="M11 30l16-16 16 16z" fill="#d9793a" stroke="none"/><path d="M9 40h36M9 48h36M9 56h28"/></g></g><g fill="#c98b4b"><path d="M69 47h7v17h-7zM141 55h7v17h-7zM214 54h7v17h-7z"/></g><g stroke="#33586a" stroke-width="2.4" stroke-linecap="round" fill="none"><g transform="translate(206 84) rotate(17)"><use href="#ks-kp" fill="#fffaf0" stroke="none"/><path d="M13 25q14-19 28 0-14 11-28 0z" fill="#8fb8c0" stroke="none"/><path d="M9 40h36M9 48h36M9 56h18"/></g><g transform="translate(92 146) rotate(-68) scale(.62)"><use href="#ks-kp" fill="#f3e6c6" stroke="none"/><path d="M9 14h36M9 24h36M9 34h36M9 44h24"/></g></g><g fill="none" stroke="#cfe3df" stroke-width="2.4" stroke-linecap="round" opacity=".75"><path d="M150 136h36q12 0 12-9t-9-8q-7 1-6 7M244 78h30q11 0 10-9-2-7-9-6"/></g><path d="M40 180q2-14-4-22M46 180q0-12 7-20M270 180q0-14-5-20M276 180q2-12 8-18" stroke="#6fa38a" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
function ciz(ic) { return '<svg class="ks-res" viewBox="0 0 120 60" fill="none" stroke="#2c4a5a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ic + '</svg>'; }
var CEP = '<path d="M34 7h46v24q0 19-23 19T34 31z" fill="#a9c9cd"/><path d="M34 14h46" stroke-dasharray="4 4"/>';
/* d: duygu, r: çizim, m: metin ([..] ipucu sözcüğü) · bag: [önce, sonra, yumuşak not] · soru: belirsiz sayfa için üç olası duygu */
var OYKU = [
  { id: 'firin', ad: 'Fırın Kuyruğu', kim: 'Kerem’in ilk alışverişi',
  s: [
    { d: 'Gurur', m: 'Annesi Kerem’i [ilk kez] tek başına ekmek almaya gönderdi. Kerem parayı cebine koydu, merdivenleri ikişer ikişer indi.', r: '<path d="M12 12h20v11h20v11h20v11h20v9H12z" fill="#dcd2b6"/><circle cx="66" cy="16" r="7" fill="#e9b44c"/><path d="M64 13v6M80 8l5-3M83 16h6"/>' },
    { d: 'Kaygı', m: '[Sıra ona geldiğinde] elini cebine attı. Para yoktu. Parmağı, cebinin dibindeki deliğe girdi.', r: CEP + '<path d="M49 36l6 3 7-4 5 6-7 5-9-2z" fill="#2c4a5a"/><circle cx="97" cy="46" r="7" fill="#e9b44c"/><path d="M95 43v6M82 50h4M80 44h5"/>' },
    { d: 'Utanç', m: '[Bu sırada] arkasındaki amca saatine baktı. Kerem’in kulakları ısındı, gözlerini yerdeki karolara dikti.', r: '<path d="M50 3h20v12H50zM50 45h20v12H50z" fill="#c98b4b"/><circle cx="60" cy="30" r="18" fill="#fffaf0"/><path d="M60 19v11l8 5M60 14.500v1M60 44.500v1M44.5 30h1M74.5 30h1M80 30h3"/>' },
    { d: 'Hayal kırıklığı', m: '“İlk işimi bitiremedim,” diye geçirdi içinden. Eve [eli boş dönerse] annesine ne diyeceğini düşündü.', r: '<path d="M46 22q0-18 14-18t14 18"/><path d="M40 22h40l5 25q-25 11-50 0z" fill="#cfe0dc"/><path d="M58 22L37 50M79 22L60 54M42 22l24 32M64 22l20 22"/>' },
    { d: 'Hayret', m: '[Sonunda] fırıncı Nuri Usta, Kerem daha ağzını açmadan ekmeği kâğıda sardı. “Al götür, parası [yarın] gelir,” dedi.', r: '<path d="M46 17h38q18 0 18 14t-18 14H46z" fill="#dc9a4d"/><path d="M72 22l-5 10M82 22l-5 10M92 24l-5 9"/><path d="M16 13l42 1q-6 9 1 16-5 9 3 18l-46 1 6-18z" fill="#fffaf0"/><path d="M26 22h18M27 40h20"/>' },
    { d: 'Minnettarlık', m: '[Ertesi sabah] Kerem fırına uğradı. Parayı uzattı, sonra annesiyle birlikte diktikleri cebini gösterdi.', r: CEP + '<path d="M48 26h18v15H48z" fill="#d9793a"/><path d="M45 30h5M45 37h5M64 30h5M64 37h5M53 23v5M61 23v5M53 39v5M61 39v5"/><ellipse cx="98" cy="47" rx="10" ry="4" fill="#e9b44c"/><ellipse cx="98" cy="42" rx="10" ry="4" fill="#e9b44c"/><ellipse cx="98" cy="37" rx="10" ry="4" fill="#e9b44c"/>' }],
  bag: [[0, 1, 'Kerem parayı bir sayfada cebine koyuyor, bir sayfada cebinde arıyor. Hangisi önce olabilir?'], [1, 2, '“Bu sırada” önceki bir ana bağlanıyor. Kerem’in kulakları neden ısınmıştı, ondan önceki sayfa bunu anlatıyor olabilir.'], [1, 3, '“Eli boş dönerse” diye düşünmesi için Kerem’in paranın yokluğunu görmüş olması gerek.'], [2, 4, '“Sonunda” sözcüğü ondan önce bir bekleyiş olduğunu düşündürüyor. Amcanın saatine baktığı an o bekleyişin içinde.'], [3, 4, 'Ekmek kâğıda sarılınca Kerem’in eli artık boş değil. “Eli boş dönerse” sayfası daha önce olabilir.'], [4, 5, '“Ertesi sabah” bir gün sonrasını, “yarın” ise bir gün öncesinden bakışı anlatıyor. İkisi yan yana gelince hangisi öne düşer?']],
  yol: y => y(2) < y(3) ? 'Önce arkadaki amcanın bakışını, sonra Kerem’in içinden geçeni okuduk. Utanç geldi, ardından hayal kırıklığı.' : 'Önce Kerem’in içinden geçeni, sonra arkadaki amcanın bakışını okuduk. Utanç bu kez biraz daha geç geliyor.',
  soru: { s: 4, m: 'Nuri Usta ekmeği uzatınca Kerem’in içinden en çok hangisi geçmiş olabilir?', o: { 'Hayret': '“Daha ağzını açmadan” sözü, Kerem’in böyle bir şey beklemediğini düşündürüyor.', 'Rahatlama': 'Az önce eve ne diyeceğini düşünüyordu. Ekmek eline gelince o sıkışıklık gevşemiş olabilir.', 'Minnettarlık': 'Bir sonraki sabah fırına uğraması, bu iyiliği içinde taşıdığını düşündürüyor.' } } },
  { id: 'perde', ad: 'Perdenin Arkası', kim: 'Defne’nin beklemediği görev',
  s: [
    { d: 'Hayal kırıklığı', m: 'Görev listesi [asıldığında] Defne adını oyuncular arasında aradı. Adı en alttaydı: “Perde: Defne”.', r: '<path d="M38 5h44v50H38z" fill="#fffaf0"/><path d="M46 17h28M46 25h22M46 33h28"/><path d="M44 40h32v9H44z" fill="#e9b44c"/><path d="M49 44.500h16"/><circle cx="60" cy="8" r="3.5" fill="#c8553d"/>' },
    { d: 'Kıskançlık', m: '[Provalarda] bir köşede oturuyordu. Başrolü alan Selin konuştukça Defne aynı sözleri içinden tekrarladı.', r: '<path d="M66 2L42 54h54z" fill="#f3dd9b" stroke="none"/><path d="M12 54h96"/><path d="M69 30a5 5 0 1 0-.1 0zM60 54l3-19q6-4 12 0l3 19z" fill="#d9793a"/><path d="M20 28v26M20 42h13v12M20 28h2"/>' },
    { d: 'Merak', m: 'Perdenin ipini [ilk kez] çektiğinde makara gıcırdadı. Defne başını kaldırdı: Daha yavaş çekse ne olurdu?', r: '<path d="M34 5h52M60 5v5"/><circle cx="60" cy="24" r="14" fill="#c98b4b"/><circle cx="60" cy="24" r="4" fill="#fffaf0"/><path d="M46 24v32M74 24v22M71 46h6v8h-6zM88 16l5-4M91 24h7M88 32l5 4"/>' },
    { d: 'Kaygı', m: '[Oyun akşamı] salon doldu. [Tam başlayacakları sırada] makara takıldı, perde yarıda kaldı.', r: '<path d="M22 10h32q4 20-2 42-14 4-30 0z" fill="#c8553d"/><path d="M98 10H76q-9 22 4 38 9 6 18 4z" fill="#c8553d"/><path d="M14 8h92M30 12v38M38 12v40M46 12v38M84 12q-6 20 4 38M91 12v38M62 24l5 5M67 24l-5 5"/>' },
    { d: 'Rahatlama', m: 'Defne [günlerdir] tuttuğu ipi tanıyordu. [Önce] biraz gevşetti, [sonra] usulca çekti. Perde süzülerek açıldı.', r: '<ellipse cx="60" cy="50" rx="26" ry="5" fill="#f3dd9b" stroke="none"/><path d="M18 8h26q-3 24-20 31l3 13h-9z" fill="#c8553d"/><path d="M102 8H76q3 24 20 31l-3 13h9z" fill="#c8553d"/><path d="M12 8h96M12 53h96M27 10q-1 18-6 27M35 10q-2 16-10 26M93 10q1 18 6 27M85 10q2 16 10 26M20 39h7M93 39h7"/>' },
    { d: 'Gurur', m: '[Oyun bitince] Selin kulise koştu. “Sen olmasan başlayamazdık,” dedi. Defne ipe bakıp gülümsedi.', r: '<path d="M60 4v8M53 4h14"/><g stroke="#b07a35" stroke-width="3"><ellipse cx="60" cy="33" rx="19" ry="21"/><ellipse cx="60" cy="33" rx="14" ry="16"/><ellipse cx="60" cy="33" rx="9" ry="11"/></g><path d="M50 12h20v9H50z" fill="#e9b44c"/><path d="M57 12v9M63 12v9"/>' }],
  bag: [[0, 1, 'Provalarda köşede oturması için görevlerin dağıtılmış olması gerek. Liste daha önce asılmış olabilir.'], [0, 2, 'Defne perdenin ipini eline aldığında görevi belliydi. Listenin asıldığı sayfaya bir daha bak.'], [1, 3, 'Prova, oyuna hazırlanmak için yapılır. “Oyun akşamı” provalardan sonra gelebilir.'], [2, 3, 'İpi “ilk kez” çektiği an, “oyun akşamı”ndan önceki günlerde olabilir.'], [3, 4, 'Perde bir sayfada takılıyor, bir sayfada açılıyor. Defne ipi neden gevşetmek zorunda kalmıştı?'], [4, 5, '“Oyun bitince” her şeyin sonunu anlatıyor. Oyunun başlaması için önce perdenin açılması gerek.']],
  yol: y => y(1) < y(2) ? 'Kıskançlık önce geldi, merak ardından. Defne’nin perdeye ısınması biraz zaman aldı.' : 'Merak önce geldi, kıskançlık ardından. Defne ipi merak etse de gözü hâlâ sahnedeydi.',
  soru: { s: 4, m: 'Perde süzülerek açılınca Defne’nin içinden en çok hangisi geçmiş olabilir?', o: { 'Rahatlama': 'Salon doluydu ve perde yarıda kalmıştı. Açılınca omuzlarından bir yük inmiş olabilir.', 'Gurur': '“Günlerdir tuttuğu ipi tanıyordu” sözü, bu işte onun emeği olduğunu düşündürüyor.', 'Heyecan': 'Oyun tam o anda başlıyor. Perdenin açılması yeni bir şeyin de ilk adımı.' } } },
  { id: 'pencere', ad: 'Karşı Pencere', kim: 'Baran, Ada ve üç kısa ışık',
  s: [
    { d: 'Sevinç', m: 'Baran ile karşı apartmandaki Ada [her akşam] birbirine fener yakardı. Üç kısa ışık “iyi geceler” demekti.', r: '<path d="M12 6h30v50H12zM78 6h30v50H78z" fill="#a9c9cd"/><path d="M19 16h16v16H19zM85 16h16v16H85z" fill="#f3cf6b"/><path d="M27 16v16M93 16v16M19 42h16M85 42h16"/><path d="M47 24h5M57.5 24h5M68 24h5" stroke="#d9793a" stroke-width="3.5"/>' },
    { d: 'Üzüntü', m: '[Yaz başında] Ada’nın ailesi başka bir şehre taşındı. Kamyon köşeyi dönünce sokak Baran’a çok sessiz geldi.', r: '<path d="M22 12h48v33H22z" fill="#d9793a"/><path d="M70 22h16l12 12v11H70z" fill="#a9c9cd"/><path d="M76 27h8l6 7H76zM8 51h104"/><circle cx="36" cy="46" r="6" fill="#fffaf0"/><circle cx="84" cy="46" r="6" fill="#fffaf0"/><path d="M8 24h8M5 33h10"/>' },
    { d: 'Özlem', m: '[Sonraki akşamlar] Baran’ın eli fenere gitti, sonra durdu. Karşı pencere karanlıktı.', r: '<path d="M22 34h34v13H22z" fill="#c8553d"/><path d="M56 34l12-6v25l-12-6z" fill="#dcd2b6"/><path d="M34 34v-3h9v3M12 54h70"/><path d="M84 8h24v32H84z" fill="#2c4a5a"/><path d="M96 9v30M85 24h22" stroke="#a9c9cd"/>' },
    { d: 'Merak', m: '[Derken bir gün] karşı pencereye mavi bir perde asıldı. Baran cama yaklaştı: Kim gelmişti acaba?', r: '<path d="M34 9h52v42H34z" fill="#fffaf0"/><path d="M36 9h22q0 26-16 42h-6zM84 9H62q0 26 16 42h6z" fill="#5f9fc4"/><path d="M28 7h64M30 53h60M44 11q0 22-6 36M51 11q0 22-9 34M76 11q0 22 6 36M69 11q0 22 9 34"/>' },
    { d: 'Umut', m: 'Baran bir kâğıda üç nokta çizdi, altına “iyi geceler” yazdı. Mektubu Ada’nın [yeni adresine] gönderdi.', r: '<path d="M30 11h60v39H30z" fill="#fffaf0"/><path d="M30 11l30 23 30-23M30 50l21-23M90 50L69 27"/><g fill="#e9b44c" stroke="none"><circle cx="50" cy="44" r="3"/><circle cx="60" cy="44" r="3"/><circle cx="70" cy="44" r="3"/></g>' },
    { d: 'Sevinç', m: '[O gece] Baran fenerini üç kez yaktı. Mavi perde aralandı, karşıdan acemi bir ışık üç kez göz kırptı.', r: '<path d="M40 7h40v46H40z" fill="#2c4a5a"/><circle cx="62" cy="31" r="8" fill="#f3cf6b" stroke="none"/><path d="M41 8h12q1 24-7 44h-5zM79 8h-6q-1 24 3 44h3z" fill="#5f9fc4"/><path d="M34 55h52M92 22l9-5M94 31h11M92 40l9 5" /><path d="M28 22l-9-5M26 31H15M28 40l-9 5"/>' }],
  bag: [[0, 1, '“Her akşam” süren bir alışkanlığı anlatıyor. Ada taşınmadan önceki günlerden söz ediyor olabilir.'], [1, 2, 'Karşı pencere neden karanlık? “Sonraki akşamlar” sözü, bir şeyin ardından geldiğini söylüyor.'], [1, 4, 'Mektup Ada’nın “yeni adresine” gidiyor. Demek ki Ada o sırada taşınmış.'], [2, 3, '“Derken bir gün” uzun süren bir şeyin ortasına giriyor. O pencere bundan önce bir süre karanlık kalmış olabilir.'], [3, 5, 'Aralanan mavi perde önce bir gün oraya asılmış olmalı. O sayfaya bir daha bak.']],
  yol: y => y(4) < y(2) ? 'Mektubu taşınmanın hemen ardına koydun. Baran özlemi beklemeden bir işe dönüştürüyor.' : y(4) > y(5) ? 'Mektubu en sona koydun. Baran yeni ışığı gördükten sonra da Ada’yı unutmuyor.' : 'Mektubu karanlık akşamlarla yeni ışığın arasına koydun. Umut, özlemin içinden çıkıyor gibi.',
  soru: { s: 5, m: 'Karşıdaki ışık üç kez göz kırpınca Baran’ın içinden en çok hangisi geçmiş olabilir?', o: { 'Sevinç': 'Karanlık pencereden bir yanıt geldi. Eski oyun yeniden başlamış gibi.', 'Umut': 'Işık “acemi”ydi. Henüz tanışmadılar ama bir arkadaşlık başlayabilir.', 'Özlem': 'Aynı işaret Ada’yı da akla getirir. İnsan sevinirken özleyebilir de.' } } },
  { id: 'kitap', ad: 'Ödünç Kitap', kim: 'Elif ile lekeli sayfalar',
  s: [
    { d: 'Heyecan', m: 'Mert, yeni bitirdiği macera kitabını [cuma günü] Elif’e ödünç verdi. “Pazartesi getirirsin,” dedi. Elif kitabı çantasına özenle koydu.', r: '<path d="M30 14h26q4 0 4 4v32q0-4-4-4H30z" fill="#5f9fc4"/><path d="M90 14H64q-4 0-4 4v32q0-4 4-4h26z" fill="#fffaf0"/><path d="M43 23l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z" fill="#e9b44c"/><path d="M68 23h15M68 31h15M68 39h10"/>' },
    { d: 'Suçluluk', m: '[O akşam] Elif okurken dirseği bardağa çarptı. Çay kitabın üstüne döküldü, sayfalar kahverengiye döndü.', r: '<path d="M40 46q16-9 32-3t28 3q-8 9-30 9t-30-9z" fill="#b07a35"/><path d="M22 20h22l-3 26H25z" fill="#fffaf0" transform="rotate(62 33 33)"/><path d="M62 28l3 6M72 24l2 6M82 30l2 5"/>' },
    { d: 'Pişmanlık', m: '“[Keşke] bardağı masanın öbür ucuna koysaydım,” diye düşündü Elif. Kitap ona emanetti; [şimdi] kapağına dokunmaya bile çekiniyordu.', r: '<path d="M30 12h48v38H30z" fill="#5f9fc4"/><path d="M38 12v38"/><path d="M52 26q8-6 14 2t-2 12q-10 4-14-4t2-10z" fill="#b07a35" stroke="none"/><circle cx="96" cy="22" r="7" fill="#fffaf0"/><circle cx="106" cy="9" r="3"/>' },
    { d: 'Kaygı', m: 'Sayfaları [gece boyunca] kaloriferin üstünde kuruttu. Kâğıt kabardı, leke [yine de] çıkmadı. Mert ne diyecekti?', r: '<path d="M22 24h76v30H22z" fill="#dcd2b6"/><path d="M34 24v30M46 24v30M58 24v30M70 24v30M86 24v30"/><path d="M38 22l22-9 22 9z" fill="#fffaf0"/><path d="M48 9q-3-3 0-6M60 7q-3-3 0-6M72 9q-3-3 0-6"/>' },
    { d: 'Rahatlama', m: '[Pazartesi] Elif, Mert’in sırasına iki kez gidip döndü. [Üçüncüsünde] kitabı açtı: “Özür dilerim, üstüne çay döktüm.” Mert sayfalara baktı. “Hâlâ okunuyor. Söylediğin iyi oldu,” dedi.', r: '<path d="M22 14q19-6 38 2v34q-19-8-38-2z" fill="#fffaf0"/><path d="M98 14q-19-6-38 2v34q19-8 38-2z" fill="#fffaf0"/><path d="M70 26q8-4 14 1t-1 10q-8 4-13-1t0-10z" fill="#d8b98a" stroke="none"/><path d="M30 24h20M30 32h20M30 40h14"/>' },
    { d: 'Şefkat', m: '[Salı günü] Mert kalın sözlüklerini getirdi. Kabaran sayfaları birlikte sözlüklerin altına koydular. Elif, kitabın arasına kendi yaptığı bir ayraç bıraktı.', r: '<path d="M26 40h68v12H26z" fill="#5f9fc4"/><path d="M30 26h60v14H30z" fill="#c8553d"/><path d="M34 14h52v12H34z" fill="#e9b44c"/><path d="M40 20h20M38 33h24"/><path d="M74 40h9v17l-4.500-4-4.500 4z" fill="#fffaf0"/>' }],
  bag: [[0, 1, 'Çayın döküldüğü kitap Elif’e nasıl gelmişti? Ödünç verildiği sayfa daha önce olabilir.'], [1, 2, '“Keşke” sözü olup bitmiş bir şeye bakar. Elif neye “keşke” diyor olabilir?'], [1, 3, 'Sayfalar kurutuluyorsa önce ıslanmış olmalı. Çayın döküldüğü sayfaya bir daha bak.'], [2, 4, 'Elif bir sayfada kitabın kapağına dokunmaya çekiniyor, bir sayfada kitabı Mert’in önünde açıyor. Çekindiği an daha önce olabilir.'], [3, 4, '“Mert ne diyecekti?” sorusu bir sayfada soruluyor, bir sayfada yanıtını buluyor. Hangisi önce olabilir?'], [4, 5, 'Salı, pazartesiden sonra gelir. Sayfaları birlikte düzeltmeleri için Mert’in olanı öğrenmiş olması gerek.']],
  yol: y => y(2) < y(3) ? 'Önce pişmanlık, sonra kaygı geldi. Elif önce olup bitene, sonra olacaklara baktı.' : 'Önce kaygı, sonra pişmanlık geldi. Elif lekeyi çıkaramayınca “keşke” demeye başladı.',
  soru: { s: 4, m: 'Mert “Söylediğin iyi oldu,” deyince Elif’in içinden en çok hangisi geçmiş olabilir?', o: { 'Rahatlama': 'Günlerdir taşıdığı “Mert ne diyecek?” sorusu yanıtını buldu. İçindeki sıkışıklık gevşemiş olabilir.', 'Utanç': 'Lekeli sayfalar hâlâ ikisinin arasında duruyor. İnsan anlayış görse de bir süre utanabilir.', 'Minnettarlık': 'Mert kızabilirdi, kızmadı. Elif bu anlayışı içinde taşımış olabilir.' } } }
];
DO.atolye.ekle({
  id: 'karisik-sayfalar', ad: 'Karışık Sayfalar', oda: 'oku', ikon: 'shuffle', sure: '4 dk', sira: 5, kapak: KAPAK,
  ozet: 'Rüzgârın dağıttığı öykü sayfalarını ipe sırayla as.',
  kur: function (kok, a) {
  var el = a.el, okunan = (a.yukle({}) || {}).okunan || {}, durum = {}, O, D, kartlar = [], yolAcik = false, surukle = null, yut = false;
  function kutu(c, ic) { return el('div', { class: c }, ic); }
  function dugme(cls, ic, f, ek) { return el('button', Object.assign({ type: 'button', class: cls, onclick: f }, ek), ic); }
  var raf = el('div', { class: 'ks-raf', role: 'group', 'aria-label': 'Öykü seç' });
  function anahtar(ik, ad, m, f) { var acik = false, b = dugme('dugme ikincil', [ik, ad], () => { acik = !acik; b.setAttribute('aria-pressed', String(acik)); f(acik); soyle(acik ? m : ''); }, { 'aria-pressed': 'false' }); return b; }
  var ipuclari = kutu('at-dugmeler ks-ipuclari', [anahtar(a.ikon('search'), 'İpucu sözcükleri', 'Zamanı ve sırayı sezdiren sözcüklerin altı çizildi.', v => { avlu.classList.toggle('ks-isaretli', v); }), anahtar(a.ikon('route'), 'Duygu yolu', 'Mandallarda yazarın düşündüğü duygu yolu var. Seninki biraz farklı olabilir.', v => { yolAcik = v; ciziver(); })]);
  var ip = el('ol', { class: 'ks-ip', 'aria-label': 'Çamaşır ipi, altı mandal' }), yer = kutu('ks-yigin'), soz = el('p', { class: 'ks-soz', role: 'status' }), orta = kutu('ks-orta');
  var avlu = kutu('ks-avlu'), oku = el('section', { class: 'ks-okuma', hidden: true });
  var ot = 'M0 26V16'; for (var g = 0; g < 100; g++) ot += 'l3 -' + (5 + g * 37 % 9) + 'l6 ' + (5 + g * 37 % 9); ot += 'V26z';
  avlu.innerHTML = '<div class="ks-gok"><svg class="ks-tepe" viewBox="0 0 900 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 96q170-70 360-22t540-34v150H0z" fill="#2c6068"/><path d="M0 142q220-52 460-18t440-20v86H0z" fill="#275650"/></svg><i class="ks-direk"></i><i class="ks-direk sag"></i></div><div class="ks-yer"><svg class="ks-ot" viewBox="0 0 900 26" preserveAspectRatio="xMinYMin slice" aria-hidden="true"><path d="' + ot + '" fill="#3b6b4c"/></svg></div>';
  avlu.querySelector('.ks-gok').append(ip); avlu.querySelector('.ks-yer').append(soz, yer, orta);
  kok.append(el('p', { class: 'giris' }, 'Rüzgâr öykünün altı sayfasını avluya dağıttı. Önce hepsini oku. Sonra sence ilk olan sayfaya dokun, ipe asılsın; öbürlerini de sırayla as. Takılırsan “İpucu sözcükleri” zamanı gösteren sözcüklerin altını çizer.'), raf, ipuclari, avlu, oku);
  function soyle(m) { soz.textContent = m || varsayilan(); }
  function bitisSil() { var b = kok.querySelector('.at-bitis'); if (b) b.remove(); }
  function odak(b) { b.focus({ preventScroll: true }); }
  function gor(d, blok) { d.scrollIntoView({ block: blok, behavior: a.sakin ? 'auto' : 'smooth' }); }
  function dolu() { return D.yuva.filter(x => x !== null).length; }
  function varsayilan() { var n = 6 - dolu(); return n === 6 ? 'Bir sayfaya dokun, “' + (D.hedef + 1) + '” yazan mandala asılsın.' : n ? 'Yerde ' + n + ' sayfa kaldı. Asılı bir sayfaya dokunursan yerini değiştirebilirsin.' : 'Bütün sayfalar ipte. Baştan sona bir göz gezdir.'; }
  function sonrakiBos(i) { for (var k = 0; k < 6; k++) { var s = (i + k) % 6; if (D.yuva[s] === null) return s; } return -1; }
  function yeri(p) { return D.yuva.indexOf(p); }
  // çizim: sayfa düğümleri sabit kalır, ip ile yer arasında taşınır
  function kartYap(s, i) {
    var k = kutu('ks-sayfa'), no = el('span', { class: 'gizli-metin' }), t = el('span', { class: 'ks-metin' });
    t.innerHTML = s.m.replace(/\[([^\]]+)\]/g, '<mark>$1</mark>'); var b = dugme('ks-kagit', null, () => { if (yut) { yut = false; return; } dokun(i); }); b.innerHTML = ciz(s.r); b.append(no, t);
    function arac(ik, ad, f) { return dugme('ks-kucuk', ik, f, { 'aria-label': ad }); }
    k.b = b; k.no = no; k.geri = arac(a.ikon('arrow-left'), 'Bir önceki mandala al', () => { kaydir(i, -1); }); k.ileri = arac(a.ikon('arrow-right'), 'Bir sonraki mandala al', () => { kaydir(i, 1); });
    k.indir = arac(a.ikon('arrow-down'), 'İpten indir', () => { oynat(() => { D.hedef = yeri(i); D.yuva[yeri(i)] = null; D.secili = -1; }, 'Sayfa yere indi.'); odak(k.b); });
    k.arac = kutu('ks-arac', [k.geri, k.ileri, k.indir]); k.append(b, k.arac);
    k.style.setProperty('--e', [-2.2, 1.6, -1, 2.4, -1.7, 1.2][(i * 5 + 2) % 6] + 'deg'); k.style.setProperty('--g', (i * -.7) + 's');
    b.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; surukle = { i: i, k: k, x: e.clientX, y: e.clientY, basladi: false }; });
    return k;
  }
  var IP3 = '<svg class="ks-tel ks-uc" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 2Q150 26 300 2"/></svg>', IP2 = IP3.replace(' ks-uc', '').replace('Q150 26 300 2', 'Q100 24 200 2');
  function ciziver() {
    var ts = D.yuva.map((p, s) => {
    var li = el('li', { class: 'ks-yuva' + (p === null && s === D.hedef ? ' hedef' : ''), 'data-y': s });
    li.innerHTML = IP3.replace('0 0 100', (s % 3) * 100 + ' 0 100') + IP2.replace('0 0 100', (s % 2) * 100 + ' 0 100') + '<span class="ks-mandal" aria-hidden="true"></span>';
    if (yolAcik) { var d = O.s[s].d; li.append(el('span', { class: 'ks-duygu', 'data-kume': DO.duygu(d).kume }, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), el('span', { class: 'gizli-metin' }, 'Yazarın duygusu: '), d])); }
    if (p === null) li.append(dugme('ks-bos', [el('b', {}, String(s + 1)), s === D.hedef ? ' sıradaki' : ''], () => { bosaDokun(s); }, { 'aria-label': s === D.hedef ? (s + 1) + ' sıradaki mandal, boş. Sayfa buraya asılacak' : (s + 1) + '. mandal boş', 'aria-current': s === D.hedef ? 'true' : null }));
    else li.append(kartlar[p]);
    return li;
    });
    ip.replaceChildren.apply(ip, ts); yer.replaceChildren.apply(yer, D.yigin.filter(p => yeri(p) < 0).map(p => kartlar[p]));
    kartlar.forEach((k, p) => {
    var y = yeri(p), sec = D.secili === p; k.classList.toggle('asili', y >= 0); k.classList.toggle('secili', sec); k.classList.toggle('bak', D.bak.indexOf(p) >= 0);
    k.no.textContent = y >= 0 ? (y + 1) + '. sırada. ' : 'Yerde. '; k.arac.hidden = !sec; k.geri.disabled = y < 1; k.ileri.disabled = y > 4;
    if (y >= 0) k.b.setAttribute('aria-pressed', String(sec)); else k.b.removeAttribute('aria-pressed');
    });
    var hepsi = dolu() === 6; yer.hidden = hepsi; orta.replaceChildren();
    if (hepsi) {
    if (D.notlar.length) orta.append(kutu('ks-notlar', [el('h3', {}, 'Şuraya bir daha bak')].concat(D.notlar.map(n => el('p', {}, n)))));
    orta.append(kutu('at-dugmeler', [D.notlar.length ? dugme('dugme ks-serbest', 'Böyle de okumak istiyorum', () => { okumaAc(true); }) : dugme('dugme ks-oku', [a.ikon('book-open'), 'Öyküyü bu sırayla oku'], denetle), dugme('dugme sade', [a.ikon('wind'), 'Yeniden dağıt'], () => { durum[O.id] = null; sec(O); odak(kartlar[D.yigin[0]].b); })]));
    }
  }
    function oynat(f, m) {
    var once = kartlar.map(k => k.isConnected ? k.getBoundingClientRect() : null); D.notlar = []; D.bak = []; f(); ciziver(); soyle(m ? m + ' ' + varsayilan() : '');
    if (a.sakin) return;
    kartlar.forEach((k, i) => { var o = once[i]; if (!o || !k.animate) return; var r = k.getBoundingClientRect(), x = o.left - r.left, y = o.top - r.top; if (Math.abs(x) + Math.abs(y) > 2) { k.style.zIndex = 3; k.animate([{ transform: 'translate(' + x + 'px,' + y + 'px)' }, { transform: 'translate(' + x * .3 + 'px,' + (y * .35 - 16) + 'px) rotate(' + (x > 0 ? -4 : 4) + 'deg)', offset: .6 }, { transform: 'none' }], { duration: 430, easing: 'ease-out' }).onfinish = () => { k.style.zIndex = ''; }; } });
  }
  function as(p, s) {
    var eski = yeri(p), var_ = D.yuva[s];
    if (eski >= 0) { D.yuva[eski] = var_; D.yuva[s] = p; } else {
    if (var_ !== null) { var b = sonrakiBos(s), g = b > s ? 1 : -1; for (var i = b; i !== s; i -= g) D.yuva[i] = D.yuva[i - g]; }
    D.yuva[s] = p;
    }
    D.secili = -1; D.hedef = sonrakiBos(eski >= 0 ? 0 : s);
  }
  function dokun(p) {
    if (yeri(p) < 0) {
    var kalan = D.yigin.filter(x => yeri(x) < 0), n = kalan[kalan.indexOf(p) + 1], s = D.hedef; if (n == null) n = kalan[0] === p ? null : kalan[0];
    oynat(() => { as(p, s); }, (s + 1) + '. mandala asıldı.');
    if (n != null) odak(kartlar[n].b); else { var o = orta.querySelector('.ks-oku'); if (o) { odak(o); gor(o, 'nearest'); } }
    } else if (D.secili >= 0 && D.secili !== p) { var q = D.secili; oynat(() => { as(q, yeri(p)); }, 'İki sayfa yer değiştirdi.'); odak(kartlar[q].b); }
    else { D.secili = D.secili === p ? -1 : p; ciziver(); soyle(D.secili < 0 ? '' : 'Sayfa seçildi. Oklarla kaydır ya da yer değiştireceği sayfaya dokun.'); odak(kartlar[p].b); }
  }
  function bosaDokun(s) { if (D.secili >= 0) { var q = D.secili; oynat(() => { as(q, s); }, 'Sayfa ' + (s + 1) + '. mandala geçti.'); odak(kartlar[q].b); return; } D.hedef = s; ciziver(); soyle('Sıradaki sayfa ' + (s + 1) + '. mandala asılacak.'); odak(ip.children[s].querySelector('.ks-bos')); }
  function kaydir(p, y) { var h = yeri(p) + y; if (h < 0 || h > 5) return; oynat(() => { as(p, h); D.secili = p; }, 'Sayfa şimdi ' + (h + 1) + '. sırada.'); var b = y < 0 ? kartlar[p].geri : kartlar[p].ileri; odak(b.disabled ? kartlar[p].b : b); }
  // fareyle sürükleme
  a.dinle(document, 'pointermove', e => {
    if (!surukle) return; var x = e.clientX - surukle.x, y = e.clientY - surukle.y;
    if (!surukle.basladi) { if (Math.abs(x) + Math.abs(y) < 8) return; surukle.basladi = true; surukle.k.classList.add('surukle'); }
    surukle.k.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(2deg)'; var u = yuvaBul(e); [].forEach.call(ip.children, l => { l.classList.toggle('ustunde', l === u); });
  });
  function yuvaBul(e) { var h = document.elementFromPoint(e.clientX, e.clientY); return h && h.closest ? h.closest('.at-karisik-sayfalar .ks-yuva') : null; }
  function birak(e, iptal) {
    var s = surukle; surukle = null; if (!s || !s.basladi) return; yut = true; a.sonra(() => { yut = false; }, 0);
    var u = iptal ? null : yuvaBul(e), h = iptal ? null : document.elementFromPoint(e.clientX, e.clientY), yerde = h && h.closest('.ks-yer');
    oynat(() => { s.k.style.transform = ''; s.k.classList.remove('surukle'); if (u) as(s.i, +u.dataset.y); else if (yerde && yeri(s.i) >= 0) { D.hedef = yeri(s.i); D.yuva[yeri(s.i)] = null; D.secili = -1; } }, u ? (+u.dataset.y + 1) + '. mandala asıldı.' : '');
  }
  a.dinle(document, 'pointerup', e => { birak(e); }); a.dinle(document, 'pointercancel', e => { birak(e, true); });
  function sorunlar() { return O.bag.filter(b => yeri(b[0]) > yeri(b[1])); }
  function denetle() {
    var s = sorunlar(); if (!s.length) { okumaAc(false); return; }
    s = s.slice(0, 2); D.notlar = s.map(b => b[2]); D.bak = []; s.forEach(b => { D.bak.push(b[0], b[1]); }); D.secili = -1; ciziver(); soyle('İşaretli sayfalar için küçük bir not var. İstersen yerlerini değiştir, istersen böyle oku.');
    var n = orta.querySelector('h3'); n.tabIndex = -1; odak(n); gor(orta, 'nearest');
  }
  // Duygu ipi: yukarıdan aşağı sayfa sırası, soldan sağa zor > hoş
  function ipCiz(secim) {
    var n = D.yuva.map((p, i) => { var soru = p === O.soru.s, ad = soru ? secim : O.s[p].d, d = ad && DO.duygu(ad); return { ad: ad, kume: d ? d.kume : '', x: d ? 170 + d.hosluk * 118 : 190, y: 54 + i * 48 }; });
    var yol = 'M' + n[0].x + ' 34V' + n[0].y; n.forEach((q, i) => { if (i) { var o = n[i - 1]; yol += 'C' + o.x + ' ' + (o.y + 26) + ' ' + q.x + ' ' + (q.y - 26) + ' ' + q.x + ' ' + q.y; } }); yol += 'v18';
    return '<svg viewBox="0 0 340 322" role="img" aria-label="Duygu ipi, sayfa sırasıyla: ' + n.map(q => q.ad || 'senin seçeceğin duygu').join(', ') + '"><path class="ks-eksen" d="M170 34v282"/><text class="ks-uclar" x="8" y="18">zor gelen</text><text class="ks-uclar" x="332" y="18" text-anchor="end">hoş gelen</text><path class="ks-urgan" d="' + yol + '"/><path class="ks-urgan ic" d="' + yol + '"/>' + n.map((q, i) => { var sol = q.x > 170; return '<g data-kume="' + q.kume + '"><circle class="ks-dugum' + (q.ad ? '' : ' acik') + '" cx="' + q.x + '" cy="' + q.y + '" r="12"/><text class="ks-sayi" x="' + q.x + '" y="' + (q.y + 5) + '" text-anchor="middle">' + (i + 1) + '</text><text class="ks-ad" x="' + (q.x + (sol ? -20 : 20)) + '" y="' + (q.y + 5) + '"' + (sol ? ' text-anchor="end"' : '') + '>' + (q.ad || 'sen seç') + '</text></g>'; }).join('') + '</svg>';
  }
  function okumaAc(serbest) {
    var secim = null, svg = kutu('ks-ipciz'), tepki = el('div', { class: 'ks-tepki', role: 'status' }), ozgur = serbest && sorunlar().length, kalan; okunan[O.id] = 1; a.kaydet({ okunan: okunan }); rafCiz();
    svg.innerHTML = ipCiz(null); kalan = OYKU.filter(o => !okunan[o.id]);
    function kapat() { oku.hidden = true; avlu.hidden = false; ipuclari.hidden = false; ciziver(); soyle(''); }
    var kitap = el('article', { class: 'ks-kitap' }, [el('h3', { tabindex: '-1' }, O.ad)].concat(D.yuva.map((p, i) => el('p', {}, [el('span', { class: 'ks-no', 'aria-hidden': 'true' }, String(i + 1)), O.s[p].m.replace(/[\[\]]/g, '')]))));
    var sorular = el('fieldset', { class: 'ks-soru' }, [el('legend', {}, (D.yuva.indexOf(O.soru.s) + 1) + '. sayfa: ' + O.soru.m), kutu('ks-secenek', Object.keys(O.soru.o).map(d => { return el('label', { 'data-kume': DO.duygu(d).kume }, [el('input', { type: 'radio', name: 'ks-duygu', value: d, onchange: () => { secim = d; svg.innerHTML = ipCiz(d); tepkiYaz(); } }), el('span', { class: 'nokta', 'aria-hidden': 'true' }), d]); }))]);
    function tepkiYaz() {
    bitisSil();
    tepki.replaceChildren(el('p', {}, O.soru.o[secim] + ' Başka bir okur aynı anda başka bir duygu görebilir.'));
    eylem.replaceChildren.apply(eylem, [kalan.length ? dugme('dugme', [a.ikon('wind'), 'Sıradaki öykü: ' + kalan[0].ad], () => { sec(kalan[0]); gor(raf, 'start'); odak(kartlar[D.yigin[0]].b); }) : null, dugme(kalan.length ? 'dugme ikincil ks-bitir' : 'dugme ks-bitir', 'Burada bitir', bitir), geri].filter(Boolean));
    }
    function bitir() {
    var ds = D.yuva.map(p => p === O.soru.s ? secim : O.s[p].d), son = [secim, ds[0] === secim ? ds[1] : ds[0], ds[5]].filter((d, i, l) => l.indexOf(d) === i);
    a.bitir({ baslik: 'Sayfalar ipte', metin: '“' + O.ad + '” öyküsünü kendi sıranla okudun. Bir öyküde duygular tek başına durmaz; biri ötekinin ardından gelir, bazen de yan yana durur. ' + (kalan.length ? 'Rafta okumadığın ' + kalan.length + ' öykü daha var.' : 'Raftaki dört öyküyü de okudun.'), duygular: son, not: 'Karışık Sayfalar, “' + O.ad + '”. Benim sıramda duygular şöyle aktı: ' + ds.join(', ') + '.' });
    }
    var geri = dugme('dugme sade', [a.ikon('undo-2'), 'İpe geri dön'], () => { kapat(); odak(kartlar[D.yuva[0]].b); }), eylem = kutu('at-dugmeler', geri);
    oku.replaceChildren(kitap, kutu('ks-alt', [el('figure', {}, [el('figcaption', {}, 'Duygu ipi'), svg]), kutu('ks-yan', [el('p', { class: 'ks-yorum' }, ozgur ? 'Bu dizilişte zaman ileri geri gidiyor. Bazı öyküler böyle kurulur, parçaları okur birleştirir.' : 'Sıran öyküdeki ipuçlarıyla uyuşuyor. ' + O.yol(yeri) + ' Bu öyküde birden çok sıra olur.'), sorular, tepki, eylem])]));
    bitisSil(); avlu.hidden = true; ipuclari.hidden = true; oku.hidden = false;
    odak(kitap.firstChild); gor(kitap, 'start');
  }
  // öykü seçimi
  function karistir() { var l, i, j, t, y; do { l = [0, 1, 2, 3, 4, 5]; for (i = 5; i; i--) { j = Math.floor(Math.random() * (i + 1)); t = l[i]; l[i] = l[j]; l[j] = t; } y = O.bag.filter(b => l.indexOf(b[0]) > l.indexOf(b[1])).length; } while (y < 2 || l[0] === 0); return l; }
  function rafCiz() { raf.replaceChildren.apply(raf, OYKU.map(o => { return dugme('ks-cilt', [el('strong', {}, o.ad), el('small', {}, okunan[o.id] ? [a.ikon('check'), ' okudun'] : o.kim)], () => { if (o === O && oku.hidden) return; sec(o); odak(raf.children[OYKU.indexOf(o)]); }, { 'aria-pressed': String(o === O) }); })); }
  function sec(o) {
    O = o; D = durum[o.id] || (durum[o.id] = { yuva: [null, null, null, null, null, null], yigin: karistir(), hedef: 0, secili: -1, notlar: [], bak: [] });
    bitisSil(); kartlar = O.s.map(kartYap); oku.hidden = true; avlu.hidden = false; ipuclari.hidden = false; rafCiz(); ciziver(); soyle('');
    if (!a.sakin) D.yigin.forEach((p, i) => { var k = kartlar[p]; if (yeri(p) < 0 && k.animate) k.animate([{ transform: 'translate(-' + (260 + i * 60) + 'px,-' + (150 - i * 12) + 'px) rotate(-38deg)', opacity: 0 }, { transform: 'translate(18px,-10px) rotate(6deg)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: i * 60, easing: 'ease-out', fill: 'backwards' }); });
  }
  sec(OYKU.find(o => !okunan[o.id]) || OYKU[Math.floor(Math.random() * OYKU.length)]);
  return () => { surukle = null; };
  }
});
