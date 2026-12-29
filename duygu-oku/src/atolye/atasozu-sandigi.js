// ATASÖZÜ SANDIĞI: sandıktaki keselerden iki yüzlü atasözü kartları çıkar.
// [ad, kumaş]
var KESE = [['Sabır', '#2f8088'], ['Öfke', '#c4532f'], ['Dostluk', '#dd9a2e'], ['Umut', '#5b934c'], ['Emek', '#7d5ea8'], ['Kendin', '#c5608a']];
// [kese, id, söz, anlam, [duygu, neden iyi gelir] x3, işe yaramadığı an, onun yerine]
var SOZ = [
[0, 'selamet','Sabrın sonu selamettir.','Zor bir bekleyişe dayanan kişi sonunda rahata kavuşur.',[['Kaygı','Beklemenin de bir sonu olduğunu hatırlatır.'],['Heyecan','Günleri sayarken acele etmene gerek olmadığını söyler.'],['Hayal kırıklığı','İlk seferde olmayan şeye biraz daha zaman tanır.']],'Defne’nin eşyaları her gün izinsiz karıştırılıyor. Ona “Sabret” demek bunu durdurmaz.','Bunu öğretmene birlikte anlatalım mı?'],
[0, 'koruk','Sabırla koruk helva olur, dut yaprağı atlas.','Sabreden kişi, olmayacak gibi görünen işleri bile başarabilir. Koruk ham üzüm, atlas ipek kumaştır.',[['Umut','Henüz ham olan bir işin olgunlaşabileceğini düşündürür.'],['Kararsızlık','Hemen sonuç görmeden de bir yolda kalabileceğini söyler.'],['Kıskançlık','Başkasının bitmiş işine bakarken seninkinin sürdüğünü hatırlatır.']],'Emir üç haftadır aynı yöntemle çalışıyor ama konu hâlâ karışık. Beklemek yetmez, yolu değiştirmek gerekebilir.','Bunu başka türlü anlatan birini bulalım mı?'],
[0, 'damla','Damlaya damlaya göl olur.','Küçük şeyler birike birike büyür.',[['Kaygı','Gözünde büyüyen bir işi küçük parçalara bölmene yardım eder.'],['Gurur','Her gün yaptığın azıcık şeyin de emek olduğunu gösterir.'],['Öfke','Küçük kırgınlıkları göle dönmeden konuşmayı akla getirir.']],'Elif’in ödevi yarın teslim edilecek ve henüz başlamadı. Damla damla ilerleyecek zaman yok.','En önemli bölümden başla, gerisini öğretmeninle konuş.'],
[0, 'acele','Acele işe şeytan karışır.','Aceleyle yapılan işte hata çok olur.',[['Heyecan','Kıpır kıpırken bir an durup bakmanı hatırlatır.'],['Öfke','O mesajı göndermeden önce bir nefeslik ara verdirir.'],['Kararsızlık','Hemen karar vermek zorunda olmadığını söyler.']],'Bahçede biri düştü. Uzun uzun düşünmenin değil, hemen bir yetişkine haber vermenin sırası.','Ben yanında kalayım, sen öğretmeni çağır.'],
[1, 'kalkan','Öfkeyle kalkan zararla oturur.','Öfkesine kapılıp davranan kişi sonunda kendisi zarar görür.',[['Öfke','Kalkmadan önce bir an durmanı, sonra konuşmanı sağlar.'],['Pişmanlık','Dün olanı silmez ama yarın için bir ipucu verir.'],['Kıskançlık','İçin sıkışırken ağzından kırıcı bir söz çıkmasını yavaşlatır.']],'Baran’ın hakkı üçüncü kez yendi. “Kızma, sus” demek haksızlığın üstünü örter. Öfkelenmek yasak değil.','Kızmanı anlıyorum. Ne istediğini birlikte söyleyelim.'],
[1, 'sirke','Keskin sirke küpüne zarar.','Sert ve öfkeli kişi en çok kendini yıpratır. Küp, sirkenin saklandığı toprak kaptır.',[['Öfke','Kızgınlığı günlerce taşımanın seni de yorduğunu fark ettirir.'],['Kıskançlık','Durmadan kıyaslamanın önce senin gününü ekşittiğini söyler.'],['Suçluluk','Kendine çok sert davrandığında biraz yumuşamanı hatırlatır.']],'Zeynep kırıldığını ilk kez söyleyebildi. Ona “Keskin sirke” demek, duygusunu dinlemeden onu susturur.','Seni bu kadar kızdıran neydi?'],
[1, 'yilan','Tatlı dil yılanı deliğinden çıkarır.','Yumuşak ve güzel sözle en inatçı kişi bile yumuşayabilir.',[['Öfke','İsteğini bağırmadan da söyleyebileceğini hatırlatır.'],['Tedirginlik','Zor bir konuşmaya hangi sözle başlayacağını düşündürür.'],['Suçluluk','Özür dilerken önce sesini yumuşatmayı akla getirir.']],'Seni inciten birine hep güzel konuşmak zorunda değilsin. Bazen tatlı dil değil, açık bir “Hayır” gerekir.','Bunu istemiyorum. Dur.'],
[1, 'ruzgar','Rüzgâr eken fırtına biçer.','Başkasına kötülük eden, karşılığında daha büyüğüyle karşılaşabilir.',[['Öfke','“Ben de ona yapayım” demeden önce sonrasını düşündürür.'],['Pişmanlık','Küçük bir şakanın nasıl büyüdüğünü anlamana yardım eder.'],['Merak','Bir tartışmanın ilk esintisini aramanı sağlar.']],'Mira’nın başına kötü bir şey geldi, üstelik bunda payı yok. “Demek ki hak etmiş” demek haksız ve kırıcı olur.','Bu senin suçun değil. Yanındayım.'],
[2, 'karagun','Dost kara günde belli olur.','Gerçek arkadaş, işler kötü gittiğinde de yanında olandır.',[['Minnettarlık','Zor gününde yanına geleni fark ettirir.'],['Yalnızlık','Kalabalığı değil, yanında kalan bir kişiyi düşündürür.'],['Şefkat','Zorlanan bir arkadaşa “Buradayım” demenin değerini gösterir.']],'Arkadaşın o gün aramadı, çünkü olanlardan haberi yoktu. Tek bir güne bakıp dostluğu silmek için erken olabilir.','Dün zor bir gündü, sana anlatmak isterdim.'],
[2, 'aci','Dost acı söyler.','Gerçek arkadaş, hoşuna gitmese de iyiliğin için doğruyu söyler.',[['Utanç','Uyarının seni küçültmek için söylenmemiş olabileceğini hatırlatır.'],['Öfke','Kızdığın sözün içinde işine yarayan bir şey olup olmadığına baktırır.'],['Minnettarlık','Dişindeki maydanozu usulca söyleyen arkadaşının kıymetini bildirir.']],'Arda herkesin önünde Nil’in resmiyle alay etti, sonra “Dost acı söyler” dedi. Doğruyu söylemek ile kırmak aynı şey değil.','Fikrini duymak isterim ama baş başayken ve kırmadan.'],
[2, 'gul','Gülü seven dikenine katlanır.','İnsan sevdiği şey için onun zorluklarını da göze alır.',[['Hayal kırıklığı','Sevdiğin bir uğraşın sıkıcı yanları da olabileceğini söyler.'],['Şefkat','Huysuz gününde bile kardeşini sevdiğini hatırlatır.'],['Özlem','Uzakta bir arkadaşın olmasının hem zor hem değerli yanını gösterir.']],'Bir arkadaşın seni sürekli küçümsüyor. Birini sevmek, seni inciten davranışa katlanmak demek değildir.','Arkadaşlığımız önemli ama benimle böyle konuşma.'],
[2, 'el','Bir elin nesi var, iki elin sesi var.','İnsan tek başına yapamadığını başkalarıyla birlikte yapabilir.',[['Yalnızlık','Birinden yardım isteyebileceğini hatırlatır.'],['Kaygı','Yükün bölüşülünce küçülebileceğini söyler.'],['Sevinç','Birlikte yapılan işin neşesini anlatır.']],'Can grup ödevinin hepsini yapıyor, ötekiler izliyor. İş bölüşülmeden bu söz boşta kalır.','Kim hangi bölümü alıyor, yazalım mı?'],
[3, 'gun','Gün doğmadan neler doğar.','Hiç beklemediğin bir anda umut veren bir şey olabilir.',[['Umut','Bugün kapalı görünen kapıya yarın yeniden baktırır.'],['Üzüntü','Bu akşamki ağırlığın hep aynı kalmayabileceğini söyler.'],['Kaygı','Gece büyüyen düşüncelere sabaha kadar ara verdirir.']],'Asya çok üzgün ve anlatmak istiyor. Hemen “Yarın geçer” dersen anlatacakları yarım kalır.','Anlat, dinliyorum. Acelemiz yok.'],
[3, 'yokus','Her yokuşun bir inişi, her inişin bir yokuşu vardır.','Zor günlerin ardından rahat günler, rahat günlerin ardından zor günler gelebilir.',[['Üzüntü','Zor dönemin yolun tamamı değil, bir parçası olduğunu söyler.'],['Sevinç','Güzel bir günün tadını o gün çıkarmanı hatırlatır.'],['Rahatlama','Yokuşu geride bıraktığını fark edip soluklanmanı sağlar.']],'Kerem uzun zamandır kendini kötü hissediyor. Böyle bir yokuşta tek başına beklemesi gerekmez.','Bunu güvendiğin bir yetişkinle konuşalım, ben de gelirim.'],
[3, 'hayir','Her işte bir hayır vardır.','Kötü bir olaydan bile iyi bir şey çıkabilir.',[['Hayal kırıklığı','İptal olan planın yerine ne koyabileceğini düşündürür.'],['Kararsızlık','Seçmediğin yola takılmadan yürümene yardım eder.'],['Merak','Beklenmedik bir değişikliğe “Bakalım ne çıkacak?” diye baktırır.']],'Ece’nin çok sevdiği kedisi kayboldu. Şimdi iyi bir yan aramak, üzüntüsünü küçümsemek gibi gelebilir.','Çok üzgünüm. İlanı birlikte hazırlayalım mı?'],
[3, 'zarar','Zararın neresinden dönülse kârdır.','Kötü giden bir işi geç de olsa bırakmak, sürdürmekten iyidir.',[['Pişmanlık','“Geç kaldım” yerine “Buradan döneyim” dedirtir.'],['Suçluluk','Özür dilemek için hâlâ zamanın olabileceğini hatırlatır.'],['Rahatlama','Yürümeyen bir planı bırakınca gelen hafifliği anlatır.']],'Derya gitara iki hafta önce başladı, parmakları daha alışmadı. Zorlanmak zarar demek değildir.','Biraz daha dene, sonra yeniden düşünürüz.'],
[4, 'demir','İşleyen demir ışıldar.','Çalışan kişi gelişir, becerisi canlı kalır.',[['Gurur','Tekrar ettikçe açılan becerini fark ettirir.'],['Umut','Ara verdiğin bir şeye yeniden başlamana yardım eder.'],['Kaygı','Düşünüp durmak yerine küçük bir işe girişmeni sağlar.']],'Ada üç gündür geç saatlere kadar çalışıyor ve çok yorgun. İnsan demir değildir, dinlenmesi gerekir.','Bugünlük bırak. Dinlenmek de işin parçası.'],
[4, 'bagdat','Sora sora Bağdat bulunur.','Soran kişi en uzak yeri de bulur, bilmediği işi de öğrenir.',[['Utanç','Soru sormanın ayıp değil, bir yol bulma biçimi olduğunu söyler.'],['Merak','Aklındaki soruyu içinde tutmamanı sağlar.'],['Tedirginlik','Yeni bir yerde birine danışabileceğini hatırlatır.']],'Kuzey soru sorunca bazı arkadaşları gülüyor. “Sor işte” demek yetmez, rahatça sorabileceği bir ortam gerekir.','Gel, birlikte soralım.'],
[4, 'kervan','Kervan yolda düzülür.','Bir işe başlandıktan sonra eksikler yolda tamamlanır.',[['Kararsızlık','Her şey hazır olmadan da ilk adımı atabileceğini söyler.'],['Kaygı','“Ya eksik kalırsa?” sorusuna “Yolda tamamlarız” der.'],['Heyecan','Hevesin tazeyken başlamana yardım eder.']],'Sınıf doğa yürüyüşüne çıkıyor ama kimse suyu ve ilk yardım çantasını düşünmemiş. Güvenlik yola bırakılmaz.','Çıkmadan önce listeye birlikte bakalım.'],
[4, 'yemek','Emek olmadan yemek olmaz.','Bir şeyi elde etmek için çalışmak gerekir.',[['Gurur','Sonucun arkasındaki emeğini görmeni sağlar.'],['Hayranlık','Beğendiğin işin ardındaki çalışmayı fark ettirir.'],['Kıskançlık','“Keşke bende olsa” duygusunu “Nasıl yapmış?” sorusuna çevirir.']],'Toprak çok çalıştı ama takıma seçilemedi. Bu sözü duyarsa emeğinin görülmediğini düşünebilir.','Ne kadar uğraştığını gördüm.'],
[5, 'hatasiz','Hatasız kul olmaz.','Herkes hata yapabilir.',[['Utanç','Karıştırdığın bir cevabın seni anlatmaya yetmediğini söyler.'],['Suçluluk','Kendine yüklenmek yerine hatayı onarmaya yer açar.'],['Şefkat','Başkasının hatasına da biraz yumuşak bakmanı sağlar.']],'Selin ödünç aldığı kitabı kaybetti ve bu sözü söyleyip geçti. Söz, özrün ve onarmanın yerini tutmaz.','Kitabını kaybettim, özür dilerim. Nasıl telafi edebilirim?'],
[5, 'parmak','Beş parmağın beşi bir olmaz.','Aynı topluluğun, hatta aynı ailenin içinde bile herkes birbirinden farklı olabilir.',[['Kıskançlık','Kardeşin gibi olmak zorunda olmadığını hatırlatır.'],['Hayal kırıklığı','Arkadaşının senin gibi davranmayabileceğini fark ettirir.'],['Gurur','Sana özgü olanı saklamadan sevmeni sağlar.']],'Oyunda Rüya’ya hep daha az sıra veriliyor. Farklı olmak, hakkının da az olması anlamına gelmez.','Herkesin sırası eşit olsun.'],
[5, 'tavuk','Komşunun tavuğu komşuya kaz görünür.','Başkasının elindeki, insana kendininkinden daha değerli görünür.',[['Kıskançlık','Bir şeyin uzaktan, olduğundan büyük görünebileceğini söyler.'],['Minnettarlık','Kendi bahçendeki güzel şeylere de dönüp baktırır.'],['Hayranlık','Birini beğenirken kendini küçültmemeni hatırlatır.']],'Deniz’in evde ders çalışabileceği sessiz bir köşesi gerçekten yok. “Sana öyle geliyor” demek ihtiyacını görmemek olur.','Neye ihtiyacın var? Birlikte bir yol arayalım.'],
[5, 'dusen','Kendi düşen ağlamaz.','Kendi zararına kendisi yol açan kişinin yakınmaya hakkı yoktur.',[['Pişmanlık','“Bunu ben seçtim” deyip sonraki adımı düşünmene yardım eder.'],['Öfke','Suçu hemen başkasında aramadan önce seni durdurur.'],['Kararsızlık','Seçmeden önce sonucunu göze alıp almadığını sordurur.']],'Poyraz bisikletten kendi dikkatsizliğiyle düştü ve ağlıyor. Hata kendisinin de olsa insan üzülebilir, ağlayabilir.','İyi misin? Kalkmana yardım edeyim.']
];
// Kısa çizim dili: "renk yol", "renk@x,y,r ..." daireler, "-renkKALINLIK" çizgi, "+" dolu çizgi, "*" saydamlık, "(" ")" grup, "%" rozet, "$" lale
var RENK = {r:'c4532f',l:'234a63',s:'e2a63c',y:'5b934c',b:'8a5530',w:'fffdf6',m:'4f9aa8',p:'dd86a4',n:'dfa477',g:'8fb45a',z:'4a7d3d',q:'8fa7b3',t:'e8b48c',u:'a9693f',A:'9a5a2e',K:'6e3b1b',D:'4b2610',G:'d3a04a',P:'e2b35c',T:'1f5a63',Y:'f3dfb2',O:'e08a62',N:'12313f',M:'0c2430',B:'2b5f78',C:'1c4a5c',E:'ffe9b4',F:'382011',R:'a8432a',V:'7d5ea8',I:'ffcf7d',H:'fbf3e0'};
function ciz(s) {
 return s.split('|').map(t => {
  var k = t[0], v = t.slice(1), n = v.split(','), m, x, i;
  if (k === '(') return '<g transform="' + v + '">'; if (k === ')') return '</g>';
  if (k === '%') { for (x = '', i = 0; i < 8; i++) x += '(rotate(' + i * 45 + ')|P M0 0Q12-19 0-38Q-12-19 0 0|)|'; return ciz('(translate(' + n[0] + ' ' + n[1] + ') scale(' + n[2] / 38 + ')|-Y3@0,0,44|' + x + 'Y@0,0,6.5|)'); }
  if (k === '$') return ciz('(translate(' + n[0] + ' ' + n[1] + ') scale(' + n[2] + ')|-' + n[4] + '3 M0 34V4M0 30Q-16 28-17 10Q-3 12 0 30Q3 12 17 10Q16 28 0 30|' + n[3] + ' M0 6Q-17 2-13-24Q-6-16-4-10L0-28L4-10Q6-16 13-24Q17 2 0 6z|)');
  m = /^([-+]?)(\w)([\d.]*)(?::([\d,]+))?(!?)(?:\*([\d.]+))?([ @])(.*)$/.exec(t); x = '#' + RENK[m[2]];
  x = ' fill="' + (m[1] === '-' ? 'none' : x) + '"' + (m[1] ? ' stroke="' + x + '" stroke-width="' + m[3] + '"' + (m[5] ? '' : ' stroke-linecap="round"') : '') + (m[4] ? ' stroke-dasharray="' + m[4] + '"' : '') + (m[6] ? ' opacity="' + m[6] + '"' : '') + '/>';
  return m[7] === ' ' ? '<path d="' + m[8] + '"' + x : m[8].split(' ').map(c => { c = c.split(','); return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '"' + x; }).join('');
 }).join('');
}
// Kumaş desenleri ve kanaviçe bandı (o: id ön eki)
function desenler(o) {
 return '<defs>' + ['-Y2 M0 6q4-6 8 0t8 0M0 14q4-6 8 0t8 0', '-Y2 M0 4l4 5 4-5 4 5 4-5M0 12l4 5 4-5 4 5 4-5', 'Y@4,4,2.4 12,12,2.4', 'Y M8 2q6 5 0 12-6-7 0-12zM0 10q5 4 0 10M16 10q-5 4 0 10', '-Y1.8 M4 0v16M12 0v16M0 8h16', '-Y1.8 M8 1l6 7-6 7-6-7z|Y@8,8,1.8'].map((x, i) => {
  var p = '" patternUnits="userSpaceOnUse" width="'; return '<pattern id="' + o + 'd' + i + p + '16" height="16"><g opacity=".65">' + ciz(x) + '</g></pattern><pattern id="' + o + 'b' + i + p + '28" height="14"><path d="M14 0l7 7-7 7-7-7zM0 3l4 4-4 4zM28 3l-4 4 4 4z" fill="' + KESE[i][1] + '"/>' + ciz('Y M14 4l3 3-3 3-3-3z') + '</pattern>';
 }).join('') + '</defs>';
}
function kese(i, o) {
 var g = 'M27 42C6 58 4 104 50 104S94 58 73 42Z" fill="', k = KESE[i];
 return '<path d="M29 40Q24 26 14 19q13 2 20-6 8 7 16-3 8 10 16 3 7 8 20 6-10 7-15 21z" fill="' + k[1] + '"/><path d="M38 38q-2-12-6-18M50 38V18M62 38q2-12 6-18" stroke="#0006" stroke-width="2" fill="none"/><path d="' + g + k[1] + '"/><path d="' + g + 'url(#' + o + 'd' + i + ')"/><path d="M73 42q21 16 14 44-7 15-28 17 22-20 14-61z" fill="#0003"/>' + ciz('-Y8 M29 40H71|-Y3 M50 40q-14 6-12 20M50 40q12 6 11 24|Y@38,61,3.5 61,65,3.5');
}
var CIZ = {
selamet: 's*.35 M42 26h36q0 22-15 33 15 12 15 35H42q0-23 15-35-15-11-15-33z|s M46 38h28q-4 12-14 20-10-8-14-20zM60 72q12 8 16 22H44q4-14 16-22z|-l4 M60 58v14M42 26q0 22 15 33-15 12-15 35M78 26q0 22-15 33 15 12 15 35|b M34 18h52v9H34zM34 93h52v9H34z',
koruk: '-b4 M60 14q-2 12 2 24|y M62 30q8-18 34-12 0 24-22 26-8 0-12-6z|g@42,46,11 62,48,11 80,54,10 50,64,11 69,68,11 58,83,11 61,99,9|w*.7@39,43,2.6 59,45,2.6 47,61,2.6 66,65,2.6 55,80,2.6',
damla: 'm M60 10q13 18 13 27a13 13 0 0 1-26 0q0-9 13-27z|m*.65 M34 34q7 10 7 15a7 7 0 0 1-14 0q0-5 7-15zM88 28q7 10 7 15a7 7 0 0 1-14 0q0-5 7-15z|l M10 88a50 19 0 0 0 100 0a50 19 0 0 0-100 0z|m M16 86a44 15 0 0 0 88 0a44 15 0 0 0-88 0z|-w4 M36 85q24-10 48 0M46 91q14-5 28 0',
acele: 'm M4 98q8-13 32-11 20-8 36 0 14 1 20 11z|(rotate(-68 66 60)|r M42 34h46l-5 46q-1 7-8 7H55q-7 0-8-7z|-r4 M86 44q17-1 15 13t-18 12|w M42 34h46l-1 9H43z|)|-l4*.6 M98 26h16M104 40h12M20 34h18M10 48h20',
kalkan: 'l*.25 M10 102h100v5H10z|b M12 94h52v8H12zM56 38h42v7H56zM56 80h42v7H56z|s M54 34h11v60H54z|b M12 84h7v12h-7z|r M34 30q14 14 12 27a13 13 0 0 1-26 0q0-7 6-12 0 7 5 7 6-8 3-22z|s M33 50q7 6 6 12a6 6 0 0 1-12 0q0-6 6-12z',
sirke: 'b M46 18h28v10H46z|r M48 27h24q0 9 12 17 12 10 9 30-4 28-22 32H49q-18-4-22-32-3-20 9-30 12-8 12-17z|-s4 M31 60q29 12 58 0M31 70q29 12 58 0|-w4 M72 74l-7 9 8 6-6 13|m M66 106q20-7 40 0 3 6-20 6t-20-6zM97 80q6 9 6 13a6 6 0 0 1-12 0q0-4 6-13z',
yilan: 'l M10 106q0-26 28-26t28 26z|-y15 M38 98q0-22 20-24 26-2 24-20-2-14-18-14-14 0-15-11|-s4:1,10 M44 82q14-9 28-12 11-6 9-18|y M35 24a13 9.5 0 0 0 26 0a13 9.5 0 0 0-26 0z|w@44,22,3|l@43.5,22,1.5|-r3 M36 27l-10 3m0 0l-5-2m5 2l-4 4|-z4 M100 106V74|y M100 98q-12 0-13-11 12 0 13 11z|p@100,60,7 91,67,7 109,67,7 95,77,7 105,77,7|s@100,69,5.5',
ruzgar: '-m6 M20 24h66q12 0 12-9t-10-7M26 40h72M36 55h52q14 0 14 10t-12 9M42 70h34M48 84h20|b M8 104q26-9 52-5t52 4v9H8z|-z4 M26 102q-1-16 12-24|y M36 80q2-14 18-13-2 14-18 13zM30 90Q16 88 16 76q14 1 14 14z',
karagun: '-m4 M14 34l-4 12M30 12l-4 12M98 10l-4 12M108 36l-4 12M12 66l-4 12M112 68l-4 12|r M16 58q2-38 44-38t44 38q-8-8-15 0-7-8-14 0-7-8-15 0-8-8-15 0-7-8-14 0-7-8-15 0z|-l4 M60 14v66q0 8-7 8t-7-7|s M22 82h13v14h11q3 0 3 5v5H22z|y M74 82h13v14h11q3 0 3 5v5H74z|m*.5 M12 108h96v4H12z',
aci: 'w M20 14h80q10 0 10 10v52q0 10-10 10H58L38 106V86H20q-10 0-10-10V24q0-10 10-10z|-l4 M20 14h80q10 0 10 10v52q0 10-10 10H58L38 106V86H20q-10 0-10-10V24q0-10 10-10z|r M74 34q16 6 6 22Q68 76 34 72q24-6 28-24 2-14 12-14z|-z4 M76 36q2-8 10-10|y M66 38q6-10 18 1-4 5-9 3-5 1-9-4z|-w3 M74 46q-2 12-14 18',
gul: '-z4 M60 112Q56 86 60 56|y M58 88q-22 2-26-16 22-2 26 16zM60 78q4-18 26-14-4 18-26 14z|b M59 100l-9-4 8-4zM58 72l-8-5 9-3zM60 94l9-2-8-5z|r@60,36,25|p M60 15a21 21 0 0 1 20 26q-9-2-13-10 1-10-7-16z|-w3 M60 28q9 0 9 8t-10 8-10-9q1-14 14-13t14 16M42 32q-2 20 18 22',
el: '(translate(46 72) rotate(-14)|+t9 M-14-6L-22-34M-5-10L-8-42M5-10L6-42M14-6L19-34M-12 14L-26 4|t M-4-14h8a14 14 0 0 1 14 14v10a14 14 0 0 1-14 14h-8a14 14 0 0 1-14-14v-10a14 14 0 0 1 14-14z|)|(translate(80 74) rotate(14)|+u9 M-14-6L-19-34M-5-10L-6-42M5-10L8-42M14-6L22-34M12 14L26 4|u M-4-14h8a14 14 0 0 1 14 14v10a14 14 0 0 1-14 14h-8a14 14 0 0 1-14-14v-10a14 14 0 0 1 14-14z|)|l M22 98l28-5 3 14-28 6zM74 94l27 5-3 14-27-6z|-r4 M62 8v11M42 10l5 9M82 10l-5 9',
gun: 'l M12 12h96v66H12z|r*.85 M12 58h96v20H12z|s@62,74,19|-s4 M62 46v-7M42 53l-5-6M82 53l5-6M34 68l-8-2M90 68l8-2|w@28,24,2 48,20,1.6 66,28,1.6|w M88 18a10 10 0 1 0 8 15 9 9 0 0 1-8-15z|y M12 80q24-16 50-3t46-3v34H12z|b M12 96q36-12 96 0v12H12z',
yokus: 'y M6 106q16-4 30-32t30-28 26 28 22 32z|-w3:1,9 M20 100q12-8 24-28 10-16 22-16t20 18q8 18 18 26|(rotate(-42 34 62)|-l4@20,60,9 46,60,9|-l2.6 M20 60l8-14h13l5 14M28 46l6 14h-14M34 60l7-14M41 46l-1-6h6M25 42h7|)|s@94,26,11',
hayir: '-z4 M60 64V30|y M60 54q-18 0-20-14 18-2 20 14zM60 48q2-14 20-14-2 14-20 14z|p@60,13,8 49,21,8 71,21,8 53,33,8 67,33,8|s@60,24,6.5|b M34 62h52l-3 9H37z|r M30 60h60v12H30zM36 72h48l-7 34H43z|-w4 M58 60l-6 13 9 8-7 11 5 14|r M92 98l14 3-6 9-13-3z',
zarar: '-l22! M34 112V54q0-26 26-26t26 26v24|-w3:1,9 M34 110V54q0-26 26-26t26 26v18|r M68 76h36L86 104z|y M8 112q0-13 9-13t9 13zM98 58q0-16 9-16t9 16z|b M15 104h4v8h-4zM105 52h4v12h-4z',
demir: '-l20 M38 98q-20-28-12-52 9-24 34-24t34 24q8 24-12 52|-q14 M38 98q-20-28-12-52 9-24 34-24t34 24q8 24-12 52|l@26,62,3 33,80,3 33,40,3 49,26,3 71,26,3 87,40,3 94,62,3 87,80,3|s M60 48l4 12 12 4-12 4-4 12-4-12-12-4 12-4zM104 10l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM14 14l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
bagdat: 's*.65 M4 104V84h12q0-14 14-20 14 6 14 20h10v20zM66 104V88h8q0-18 16-26 16 8 16 26h10v16zM28 54h4v12h-4zM88 52h4v12h-4z|l*.3 M4 102h112v6H4z|b M55 10h9v98h-9z|r M36 14h50l11 8-11 8H36z|m M82 36H34l-11 8 11 8h48z|-w4 M46 22h32M42 44h30',
kervan: 's*.55 M4 100q30-14 60-6t52 0v14H4z|b M22 60q2-10 14-13 4-19 14-19t15 19q9 2 13-4 3-20 13-24 8-3 14 3l3 6q0 4-5 4h-9q-3 26-15 34l-2 34h-7l-3-27H40l-4 27h-7l-1-28q-6 4-6 14h-3q-1-14 3-26z|r M37 46q13 8 28 1l3 16q-17 8-33 0z|-s4 M37 58q15 7 30 0|l@97,25,1.8|-r3 M94 34l-8 8|s@84,50,3.5',
yemek: '-b4*.5 M42 38q-7-8 0-15t0-15M60 38q-7-8 0-15t0-15M78 38q-7-8 0-15t0-15|s M20 52h80v6H20z|r M16 52h88q-2 42-32 48v6H48v-6Q18 94 16 52z|-w4 M28 68l8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8',
hatasiz: 'w M20 14h62l14 14v80H20z|-l4 M20 14h62l14 14v80H20zM82 14v14h14|-m3 M32 38h38M32 52h52M32 82h22M32 95h30|-r3 M32 67l5-5 5 9 5-9 5 9 5-9 5 9 5-9 4 6|(rotate(42 88 78)|s M80 52h16v38H80z|p M80 42q0-5 5-5h6q5 0 5 5v6H80z|l M80 47h16v6H80z|w M80 90h16l-8 15z|l M85 99.500h6L88 105z|)',
parmak: '-r13 M40 66L31 34|-s13 M53 60L49 19|-y13 M67 60L69 15|-m13 M80 66L88 27|-p13 M46 86L20 64|u M36 62q24-10 50 0 4 22-6 36-20 10-34 0-10-14-10-36z|l M42 96h40v14H42z|-w3 M50 78q12-7 26 0',
tavuk: 'l*.16 M52 92Q24 92 24 66q-1-14 8-24 5-7 1-14-3-7-12-4L10 26q2-14 18-15 15 0 17 14 1 9-2 17 20 10 44-3l18-9q8 52-26 60z|s M52 70q-3-18 9-19 10 0 11 11 10 6 18 0l12-9q6 32-20 38-25 3-30-21z|r M55 53q-3-8 3-7 1-6 6-3 5-2 5 4 4 1 1 6zM55 66q5 1 4 7t-6 2z|b M53 58l-10 5 10 3z|l@60,59,2|-b3 M72 78q12 4 18-8M70 91v14m-6 0h11M82 90v15m-6 0h11|y M8 106h104v4H8z',
dusen: 'l*.25 M14 100h92v5H14z|(rotate(-24 60 60)|n M25 42h70a19 19 0 0 1 0 38h-70a19 19 0 0 1 0-38z|w M41 42h38v38H41z|b*.55@50,52,2.4 60,52,2.4 70,52,2.4 50,70,2.4 60,70,2.4 70,70,2.4 60,61,2.4 20,61,2.2 30,61,2.2 90,61,2.2 100,61,2.2|)|-r4 M22 22l8 9M44 10l3 11M10 42l11 3'
};
var KAPAKIC = 'K M40 172L16 40Q16 12 48 12H672Q704 12 704 40L680 172z|T M58 172L38 48Q38 32 56 32H664Q682 32 682 48L662 172z|-P2.5:9,7 M76 160L60 60Q60 50 72 50H648Q660 50 660 60L644 160z|%360,104,38|$250,100,1.15,O,Y|$470,100,1.15,O,Y|$150,104,0.95,Y,P|$570,104,0.95,Y,P',
ONTAHTA = 'D M44 186h54l-7 26H51zM622 186h54l-7 26h-40z|A M22 0H698V184q0 8-8 8H30q-8 0-8-8z|K M22 0H698V16H22z|-K2*.55 M22 74q180-6 340 0t336-2M22 134q200 5 330 0t346 3|K M124 34H296V172H124zM424 34H596V172H424z|T M134 44H286V162H134zM434 44H586V162H434z|%210,103,44|%510,103,44|$360,142,1,r,Y|G M62 0h26v192H62zM632 0h26v192h-26zM328 0h64v50q0 14-14 14h-36q-14 0-14-14z|D@75,36,4.5 75,104,4.5 75,172,4.5 645,36,4.5 645,104,4.5 645,172,4.5 360,30,7|D M357 32h6l3 18h-12z',
DISKAPAK = 'K M14 132V62Q14 12 78 12H642Q706 12 706 62V132z|A M26 122V64Q26 24 80 24H640Q694 24 694 64V122z|-K2*.6 M28 72q170-5 330 0t334-2|%210,74,34|%510,74,34|G M62 14h26v118H62zM632 14h26v118h-26zM340 74h40v58h-40z|D@75,50,4.5 75,106,4.5 645,50,4.5 645,106,4.5 360,92,4.5',
ODASI = 'N M0 0h900v560h-900z|M M0 0h900v14L450 70 0 14z|-M3 M75 0v470M180 0v470M285 0v470M390 0v470M510 0v470M615 0v470M720 0v470M825 0v470|K M0 24L450-60 900 24v26L450-32 0 50z|(translate(0 18)|K@450,138,86|B@450,138,72|C M382 162q34-24 68-6t68-8a72 72 0 0 1-136 14z|E M482 92a28 28 0 1 0 18 44 24 24 0 0 1-18-44z|E@412,104,2.5 430,136,2 446,92,2|-K7 M450 64v148M376 138h148|)|D M0 470h900v90H0z|-F3 M0 500h900M0 532h900|R M60 494H840l36 46H24z|-Y4:16,10 M84 502H816l20 26H64z|K M14 214h118v9H14z|u M34 158q0-8 9-8h16q9 0 9 8v56H34z|K M40 142h22v10H40z|V M80 176h15v38H80z|s M97 168h13v46H97z|y M112 180h12v34h-12z|-b3 M838 60v64|I M816 128h44l6 46q-28 12-56 0z|K M812 128h52l-10-10h-32zM808 174q30 12 60 0l-4 11q-26 9-52 0z';
var KAPAK = '<svg viewBox="0 0 320 180">' + desenler('ak-') + '<svg width="320" height="180" viewBox="140 46 620 349" preserveAspectRatio="xMidYMid slice">' + ciz(ODASI) + '</svg>' + ciz('D M0 150H320V180H0z|R M8 160h304l8 14H0z|K M58 72l6-32q1-7 9-7h174q8 0 9 7l6 32z|T M70 72l5-26q1-5 6-5h158q5 0 6 5l5 26z|F M54 70h212v44H54z|(rotate(-9 132 50)|H M104 12h56v78h-56z|r M104 17h56v7h-56zM104 80h56v5h-56z|-b3*.5 M114 60h36M118 68h28|m M132 30q8 8 8 14a8 8 0 0 1-16 0q0-6 8-14z|)|(rotate(8 186 46)|l M160 6h58v82h-58z|P M160 11h58v7h-58zM160 77h58v5h-58z|E M194 28a11 11 0 1 0 8 16 9 9 0 0 1-8-16z|-q3 M171 60h36M176 68h26|)') +
 [[0, 58, 62], [4, 214, 62], [3, 98, 68], [2, 136, 70], [5, 174, 68]].map(z => '<svg x="' + z[1] + '" y="' + z[2] + '" width="50" height="56" viewBox="0 0 100 112">' + kese(z[0], 'ak-') + '</svg>').join('') + '<svg x="46" y="106" width="228" height="67" viewBox="0 0 720 212">' + ciz(ONTAHTA) + '</svg></svg>';
var BASLA = [['Hatırlama', 'Bu sözü şu zaman hatırlamak isterim: '], ['Bir anım', 'Bana şu anı hatırlattı: '], ['Kendi sözüm', 'Ben olsam şöyle derdim: ']];
DO.atolye.ekle({
 id: 'atasozu-sandigi', ad: 'Atasözü Sandığı', oda: 'adlandir', ikon: 'scroll-text', sure: '3 dk', sira: 3, kapak: KAPAK,
 ozet: 'Bir söz ne zaman iyi gelir, ne zaman yetmez? Kartı çevir, bak.',
 kur: function (kok, a) {
  var el = a.el, ham = a.yukle({}) || {}, gor = dizi(ham.gor), cep = dizi(ham.cep).filter(c => c && bul(c.id));
  var acik = false, bakilan = [], secilen = [], yeni = {}, taslak = {}, sonKese = 0;
  function dizi(x) { return Array.isArray(x) ? x : []; }
  function bul(id) { return SOZ.find(s => s[1] === id); }
  function sakla() { a.kaydet({ gor: gor, cep: cep }); }
  function kutu(s, ic, ad) { return el(ad || 'div', { class: s }, ic); }
  function dugme(s, f, ic, ek) { return el('button', Object.assign({ type: 'button', class: s, onclick: f }, ek), ic); }
  function svg(vb, ic, s) { return el('div', { html: '<svg viewBox="0 0 ' + vb + '" aria-hidden="true" focusable="false" class="' + (s || '') + '">' + ic + '</svg>' }).firstChild; }
  function resim(id) { return svg('120 120', ciz(CIZ[id])); }
  function keseSvg(i) { return svg('100 112', kese(i, 'as-')); }
  function odak(e) { e.focus({ preventScroll: true }); }
  function basa() { if (kok.parentNode) kok.parentNode.scrollTop = 0; }
  function bitisSil() { var b = kok.querySelector('.at-bitis'); if (b) b.remove(); }
  var durum = el('p', { class: 'gizli-metin', role: 'status' }), giris = kutu('giris', null, 'p');
  var keseler = el('div', { class: 'as-keseler', role: 'group', 'aria-label': 'Keseler' }, KESE.map((k, i) => { return dugme('as-kese', () => { cek(i); }, [keseSvg(i), k[0]], { 'aria-label': k[0] + ' kesesinden bir söz çek' }); }));
  var acD = dugme('dugme', () => { sandik(true); }, 'Sandığı aç'), bitD = dugme('dugme', kapat, 'Sandığı kapat'), oda = svg('900 560', ciz(ODASI), 'as-oda'); oda.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  var sandikD = kutu('as-sandik', [svg('720 172', ciz(KAPAKIC), 'as-ic'), kutu('as-orta', [keseler, svg('720 132', ciz(DISKAPAK), 'as-dis')]), svg('720 212', ciz(ONTAHTA))]), sahne = kutu('as-sahne', [oda, sandikD]);
  sandikD.addEventListener('click', () => { if (!acik) sandik(true); });
  var cepD = kutu('as-cep', null, 'section'), sandikYer = kutu('as-yer', [sahne, kutu('at-dugmeler as-dd', [acD, bitD]), cepD]), kartYer = kutu('as-yer');
  kok.innerHTML = '<svg class="as-tanim" width="0" height="0" aria-hidden="true">' + desenler('as-') + '</svg>'; kok.append(giris, sandikYer, kartYer, durum);
  function sandik(v, sessiz) {
   acik = v; sahne.classList.toggle('acik', v); keseler.inert = !v; acD.hidden = v; bitD.hidden = !v || !bakilan.length;
   giris.textContent = v ? 'Bir kese seç, içinden bir atasözü çıksın.' : 'Bu sandıkta eski sözler var. Hiçbiri her gün, herkese iyi gelmez. Bakalım sana ne çıkacak?';
   if (!v || sessiz) return;
   bitisSil(); [196, 247, 330].forEach((h, i) => { a.nota(h, .9, { guc: .06, tur: 'triangle', gecik: i * .13 }); });
   durum.textContent = 'Sandık açıldı. İçinde altı kese var.'; a.sonra(() => { odak(keseler.firstChild); }, 60);
  }
  // Önce görülmemiş söz; kese bitince (son görülen hariç) yeniden karışır
  function cek(i) {
   var hepsi = SOZ.filter(s => s[0] === i), kal = hepsi.filter(s => gor.indexOf(s[1]) < 0), s;
   if (!kal.length) { var son = gor.filter(g => bul(g) && bul(g)[0] === i).pop(); gor = gor.filter(g => g === son || bul(g) && bul(g)[0] !== i); kal = hepsi.filter(x => x[1] !== son); }
   s = kal[Math.floor(Math.random() * kal.length)]; gor.push(s[1]); sakla(); a.nota(392, .7, { guc: .05 }); kart(s);
  }
  function don() { kartYer.replaceChildren(); kartYer.hidden = true; sandikYer.hidden = giris.hidden = false; cepCiz(); sandik(true, true); basa(); odak(keseler.children[sonKese]); }
  function kart(s) {
   sonKese = s[0]; var once = cep.find(c => c.id === s[1]), t = taslak[s[1]] || (taslak[s[1]] = { d: once ? once.d : '', y: once ? once.y : '' }), ters;
   var neden = el('p', { class: 'as-neden', role: 'status' }), cipler = s[4].map(d => d[0]).concat('Bana iyi gelmez').map((ad, i) => {
    var du = DO.duygu(ad); return dugme('as-cip', () => { t.d = ad; a.nota(330 + i * 40, .5, { guc: .04 }); sec(); }, [du ? kutu('nokta', null, 'span') : null, ad], { 'data-kume': du ? du.kume : null });
   });
   function sec() {
    cipler.forEach(c => { c.setAttribute('aria-pressed', String(c.textContent === t.d)); });
    var x = s[4].find(d => d[0] === t.d); if (x && secilen.indexOf(x[0]) < 0) secilen.push(x[0]);
    neden.textContent = x ? x[1] : t.d ? 'Bu da olur. Kartı çevir, belki nedenini öbür yüzde bulursun.' : 'Birine dokun, sözün o duyguya ne dediğini gör.';
   }
   function yuzYap(sinif, ic) { function bant() { return el('div', { class: 'as-bant', html: '<svg width="100%" height="14" aria-hidden="true"><rect width="100%" height="14" fill="url(#as-b' + s[0] + ')"/></svg>' }); } return kutu('as-yuz ' + sinif, [bant(), ic, bant()]); }
   function baslik(m) { return el('h3', { class: 'as-soz', tabindex: '-1' }, m); }
   var onB = baslik(s[2]), arkaB = baslik('Peki ne zaman işe yaramaz?');
   var on = yuzYap('as-on', kutu('as-govde', [kutu('as-resim', resim(s[1])), kutu('as-yazi', [onB, el('p', {}, s[3])]), kutu('as-soru', [el('h4', { id: 'as-soru' }, 'Hangi duygudayken bu söz sana iyi gelirdi?'), el('div', { class: 'as-cipler', role: 'group', 'aria-labelledby': 'as-soru' }, cipler), neden])]));
   var arka = yuzYap('as-arka', kutu('as-govde2', [kutu('as-kucuk', s[2], 'p'), arkaB, kutu('as-an', s[5], 'p'), el('p', {}, 'O anda şöyle demek daha iyi gelebilir:'), kutu('as-balon', '“' + s[6] + '”', 'p')]));
   var cevir = dugme('dugme', () => { yuz(!ters); }), cift = kutu('as-cift', [on, arka]), geri = dugme('dugme sade', don, 'Başka kese seç'), bak = dugme('dugme', () => { bak.hidden = true; yaz.hidden = false; alan.focus({ preventScroll: true }); yaz.scrollIntoView({ block: 'center', behavior: a.sakin ? 'auto' : 'smooth' }); }, 'Kendi durumuma bak', { hidden: true });
   var alan = el('textarea', { class: 'alan', id: 'as-yaz', rows: '3', maxlength: '400', placeholder: 'Bir cümle yeter. Boş da bırakabilirsin.', oninput: () => { t.y = alan.value; } }); alan.value = t.y;
   var yaz = kutu('as-yaz', [el('label', { for: 'as-yaz' }, 'Bu söz sana ne zaman yarar, ne zaman yaramaz?'),
    el('div', { class: 'as-cipler', role: 'group', 'aria-label': 'Cümleye başla' }, BASLA.map(b => { return dugme('as-basla', () => { var v = alan.value.trim(); t.y = alan.value = (v ? v + '\n' : '') + b[1]; alan.focus(); alan.setSelectionRange(t.y.length, t.y.length); }, b[0]); })), alan,
    kutu('at-dugmeler', [dugme('dugme', cebe, once ? 'Cebindekini güncelle' : 'Cebime koy'), dugme('dugme ikincil', don, 'Sandığa geri koy')])], 'section'); yaz.hidden = true;
   function yuz(v) {
    ters = v; cift.classList.toggle('ters', v); on.inert = v; arka.inert = !v; cevir.replaceChildren(a.ikon('refresh-cw'), v ? 'Öbür yüzüne bak' : 'Kartı çevir');
    if (v) { if (bakilan.indexOf(s[1]) < 0) bakilan.push(s[1]); bak.hidden = !yaz.hidden; geri.hidden = true; cevir.className = 'dugme ikincil'; a.nota(294, .8, { guc: .05 }); }
    odak(v ? arkaB : onB);
   }
   function cebe() {
    var y = alan.value.trim(); BASLA.forEach(b => { if (y === b[1].trim()) y = ''; }); t.y = y;
    cep = cep.filter(c => c.id !== s[1]); cep.unshift({ id: s[1], d: t.d, y: y }); yeni[s[1]] = 1; sakla(); a.nota(494, .8, { guc: .05 }); a.bildir('Söz cebinde.'); don();
   }
   kartYer.replaceChildren(kutu('as-nereden', [keseSvg(s[0]), KESE[s[0]][0] + ' kesesinden çıktı'], 'p'), cift, kutu('at-dugmeler as-dd', [cevir, geri, bak]), yaz);
   a.guvenli(alan); bitisSil(); sandikYer.hidden = giris.hidden = true; kartYer.hidden = false; sec(); yuz(false); if (!a.sakin) { cift.classList.add('gel'); a.sonra(() => { cift.classList.remove('gel'); }, 700); } basa();
  }
  function cepCiz() {
   cepD.hidden = !cep.length;
   cepD.replaceChildren(el('h3', {}, 'Cebindeki sözler'), kutu('as-ip', cep.map(c => {
    var s = bul(c.id);
    return el('li', { style: '--k:' + KESE[s[0]][1] }, [resim(c.id), el('div', {}, [el('strong', {}, s[2]), c.y ? kutu('as-benim', c.y, 'p') : null, DO.duygu(c.d) ? el('small', {}, 'Seçtiğin duygu: ' + c.d) : null]),
     kutu('as-is', [dugme('dugme sade', () => { kart(s); }, 'Kartı aç', { 'aria-label': 'Kartı aç: ' + s[2] }), dugme('dugme sade', () => { cep = cep.filter(x => x !== c); delete taslak[c.id]; delete yeni[c.id]; sakla(); cepCiz(); durum.textContent = 'Söz sandığa döndü.'; odak(cepD.querySelector('button') || (acik ? keseler.firstChild : acD)); }, 'Çıkar', { 'aria-label': 'Çıkar: ' + s[2] })])]);
   }), 'ul'));
  }
  function kapat() {
   sandik(false); acD.hidden = true; a.nota(196, 1, { guc: .06, tur: 'triangle' }); var y = cep.filter(c => yeni[c.id]);
   a.bitir({ baslik: 'Sandık kapandı', metin: (bakilan.length === 1 ? 'Bir söze' : bakilan.length + ' söze') + ' iki yüzünden baktın. Bir atasözü bir gün tam yerine oturur, başka bir gün yetmez. Hangisi olduğuna sen karar verirsin.', duygular: secilen.slice(-4), not: y.map(c => '“' + bul(c.id)[2] + '”' + (c.y ? '\n' + c.y : '')).join('\n\n') });
   bakilan = []; secilen = []; yeni = {};
  }
  kartYer.hidden = true; cepCiz(); sandik(false);
 }
});
