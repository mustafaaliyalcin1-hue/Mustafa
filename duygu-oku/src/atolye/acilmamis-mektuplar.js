// AÇILMAMIŞ MEKTUPLAR — iki uçtan yazılmış altı mektup; her çift bir resmin iki yarısını tamamlar.
// Çizimlerde kısa yazım (f: fill, s: stroke, ~n: dolgusuz, ~l ~j: yuvarlak uç)
var KIS = [[/<p /g, '<path '],[/<c /g, '<circle '],[/ f="/g, ' fill="'],[/ s="/g, ' stroke="'],[/ w="/g, ' stroke-width="'],[/ ~n/g, ' fill="none"'],[/ ~l/g, ' stroke-linecap="round"'],[/ ~j/g, ' stroke-linecap="round" stroke-linejoin="round"']];
function ac(s) {return KIS.reduce((t, k) => t.replace(k[0],k[1]), s);}
// Baş: x,y merkez, r yarıçap, o:{sac,kasket,yon(-1|1),gozluk,uzun}
function bas(x, y, r, o) {
 var k = r / 10, d = o.yon || 1, s = '<g transform="translate('+x+' '+y+') scale('+k * d+' '+k+')">';
 if (o.uzun) s += '<p d="M-9-3q-7 6-5 17 5 2 8-2z" f="'+o.sac+'"/>';
 s += '<c r="10" f="'+(o.ten || '#e9b98f')+'"/><p d="M-10.4 2Q-12-11 0-11.6 9-11.5 10-3 3-3-1-6.5-4-1-7-1-8 0-8 3z" f="'+o.sac+'"/><c cx="-6.5" cy="2.5" r="2" f="'+(o.ten || '#e9b98f')+'"/>';
 if (o.kasket) s += '<p d="M-11-3Q-11-14 0-14 10-14 10.5-4.5z" f="'+o.kasket+'"/><p d="M4-6q9 0 13 3-6 1.5-13 .5z" f="#1e4a80"/>';
 s += '<c cx="2.5" cy="0" r="1.15" f="#33231c"/><c cx="7.2" cy="0" r="1.1" f="#33231c"/>';
 if (o.gozluk) s += '<g ~n s="#4a4038" w=".9"><c cx="2" cy="0" r="3"/><c cx="8" cy="0" r="2.6"/><p d="M-1-.5l-6 0"/></g><p d="M.5 4.2q4.5-2 8.5 0" s="'+o.sac+'" w="2.2" ~n ~l/>';
 s += '<p d="M3 6q2.5 '+(o.dudak == null ? 1.6 : o.dudak)+' 4.5 0" s="#8d4a38" w="1" ~n ~l/>';
 return s+'</g>';
}
function mizika(x, y, k, aci) {return '<g transform="translate('+x+' '+y+') rotate('+(aci || 0)+') scale('+k+')"><rect x="-17" y="-6" width="34" height="12" rx="3" f="#cfd6d8"/><rect x="-17" y="-2.5" width="34" height="5" f="#8c3b2e"/><p d="M-13-2v4M-9-2v4M-5-2v4M-1-2v4M3-2v4M7-2v4M11-2v4" s="#f3e3c4" w="1.6"/><p d="M-14-4.5h28" s="#fff" w="1" opacity=".7"/></g>';}
function ceviz(x, y) {return '<g transform="translate('+x+' '+y+')"><ellipse rx="6" ry="5" f="#a87443"/><p d="M-6 0Q0-2 6 0M-3-3q2 3 0 6M3-3q-2 3 0 6" s="#74491f" ~n/></g>';}
function kavanoz(x, y, k) {return '<g transform="translate('+x+' '+y+') scale('+(k || 1)+')"><p d="M-11-26h22v4q4 3 4 8V0q0 3-3 3h-24q-3 0-3-3v-14q0-5 4-8z" f="#dcebea" opacity=".85"/><p d="M-13-9h26V0q0 1-1 1h-24q-1 0-1-1z" f="#c9983d"/><p d="M-12-9q3-4 7-2 4-4 8 0 5-3 9 2z" f="#e0b558"/><rect x="-12" y="-30" width="24" height="5" rx="1.5" f="#7b5a3a"/></g>';}
/* Üç resim: sol yarı Kenan’ın, sağ yarı Halil’in mektubuyla açılır */
var RESIM = [
 // İstasyon
 '<rect width="320" height="200" f="#cfe3e6"/><c cx="196" cy="42" r="17" f="#f7d58a"/><p d="M0 104q50-34 98-14t92-12 130 16v70H0z" f="#9dbfa5"/><p d="M0 122q70-20 150-6t170-8v60H0z" f="#7fa787"/>' +
 '<p d="M0 158h320v42H0z" f="#c9b48f"/><p d="M0 158h320" s="#a48c63" w="3"/>' +
 '<p d="M0 54h128q12 0 12 12v82H0z" f="#2f6b57"/><p d="M0 47h126q10 0 13 8H0z" f="#24503f"/><p d="M0 128h140" s="#e6c27a" w="3"/><p d="M0 148h140v7H0z" f="#2b2f33"/><g f="#40464b"><c cx="28" cy="156" r="9"/><c cx="112" cy="156" r="9"/></g><g f="#9aa3a8"><c cx="28" cy="156" r="3"/><c cx="112" cy="156" r="3"/></g>' +
 '<rect x="8" y="68" width="42" height="42" rx="4" f="#f3dfae"/><p d="M29 68v42" s="#24503f" w="3"/><rect x="66" y="66" width="56" height="46" rx="4" f="#f3dfae"/>' +
 '<p d="M76 112q1-17 18-17t19 17z" f="#d7763c"/>'+bas(96, 84, 12,{sac:'#4b2e1d', dudak:.2})+'<p d="M66 112h56v5H66z" f="#24503f"/><p d="M108 113l12-10" s="#d7763c" w="7" ~l/><c cx="121" cy="102" r="4" f="#e9b98f"/>' +
 '<p d="M190 82l44-22 40 22v78h-84z" f="#b98a5a"/><p d="M184 84l50-27 46 27-3 6-43-24-47 24z" f="#7a4530"/><p d="M204 92v68M218 92v68M246 92v68M260 92v68" s="#9d7144" w="2"/><rect x="216" y="112" width="32" height="48" f="#7f5733"/><p d="M216 112l32 48M248 112l-32 48" s="#a67a4c" w="3"/>' +
 '<p d="M283 162v-16M294 162v-16" s="#46525e" w="8"/><p d="M276 150q-2-30 12-30t13 30z" f="#e8e0cd"/><p d="M279 130l-5-14" s="#e8e0cd" w="6" ~l/><c cx="273" cy="113" r="3.5" f="#e9b98f"/>'+bas(287, 108, 12,{sac:'#2f221b', kasket:'#2f6fb7', yon:-1, dudak:0})+'<p d="M278 165h9M290 165h9" s="#3a2c22" w="5" ~l/>',
 // Mızıka ve kavanoz
 '<rect width="168" height="200" f="#dbe7e2"/><rect x="156" width="164" height="200" f="#5d4a45"/><rect x="24" y="18" width="104" height="84" f="#f4ecd8"/><rect x="30" y="24" width="92" height="72" f="#bfe0ea"/><p d="M30 66h92v30H30z" f="#3e8fa3"/><p d="M36 74h16M66 80h20M94 72h16M48 88h22" s="#8cc6d0" w="2" ~l/><p d="M84 62h22l-5 8H88z" f="#fff"/><p d="M95 60V40l12 19z" f="#e9804f"/><p d="M46 38q5-5 9 0 5-5 9 0" s="#5b7f8b" w="2" ~n/><p d="M76 24v72" s="#f4ecd8" w="4"/>' +
 '<rect x="254" y="22" width="48" height="56" f="#3b2f2f"/><rect x="258" y="26" width="40" height="48" f="#26385a"/><p d="M278 26v48M258 50h40" s="#3b2f2f" w="3"/><g f="#eef3f7"><c cx="266" cy="36" r="1.6"/><c cx="288" cy="42" r="1.6"/><c cx="270" cy="62" r="1.6"/><c cx="290" cy="64" r="1.6"/></g>' +
 '<c cx="222" cy="112" r="78" f="#f2b85c" opacity=".2"/><p d="M192 150q0-38 26-38t27 38z" f="#7d8f5a"/>'+bas(219, 96, 16,{sac:'#2f221b', kasket:'#2f6fb7', yon:1, dudak:0}) +
 '<p d="M0 142h320v58H0z" f="#9a6a3f"/><p d="M0 142h320v6H0z" f="#b98553"/>' +
 '<p d="M52 118l74-7 5 24-76 6z" f="#c4552f"/><p d="M52 118l74-7 1 5-74 7z" f="#e58a58"/><p d="M30 144h108l-7 32H38z" f="#d3643a"/><p d="M30 144h108l-2 7H32z" f="#7c2f1b"/><p d="M48 163q10-9 20 0t20 0 20 0" s="#f5d9a6" w="3" ~n/>'+mizika(86, 139, 1.35, -6)+'<c cx="50" cy="183" r="5" f="#2f7f96"/><c cx="64" cy="187" r="5" f="#d79a2b"/><p d="M118 183q12-10 14 0t14-2" s="#ee9ab8" w="4" ~n ~l/>' +
 '<p d="M203 144q8-10 18-2M241 144q-8-9-16-2" s="#7d8f5a" w="9" ~n ~l/><c cx="215" cy="146" r="5" f="#e9b98f"/><c cx="231" cy="146" r="5" f="#e9b98f"/>'+ceviz(223, 150) + ceviz(196, 172) + ceviz(210, 178) + ceviz(186, 180)+'<p d="M236 178q5-7 10 0zM250 182q5-7 10 0z" f="#8a5a2f"/>'+kavanoz(282, 166, 1.15),
 // Söğüt
 '<rect width="320" height="200" f="#f6cf9b"/><p d="M0 60h320v60H0z" f="#f2b88b"/><c cx="236" cy="82" r="22" f="#f9e3a8"/><p d="M0 112q60-22 128-8t192-10v70H0z" f="#8fa577"/><p d="M0 134q90-14 170-4t150-8v78H0z" f="#6d8f62"/><p d="M320 126q-60 4-100 20t-72 16q-10 2-8 6 60 4 100-10t80-16z" f="#dcc08d"/>' +
 '<p d="M0 176q50-9 100 0t110 0 110-2v26H0z" f="#4d93a0"/><p d="M16 186h30M70 190h40M136 186h26M200 191h44M272 186h30" s="#9accd1" w="2" ~l/>' +
 '<p d="M96 168q8-30 2-62-4-20-18-34l10-5q12 10 17 23 5-16 18-22l7 7q-15 12-17 32-2 34 10 61z" f="#6b4a30"/><ellipse cx="108" cy="122" rx="5.5" ry="9" f="#33211a"/>' +
 '<p d="M20 58Q22 22 66 20q30-24 64-2 44 0 46 38-12 14-34 8-34 14-64 2-32 14-58-8z" f="#5f8f55"/><g s="#6fa05f" w="5" ~l ~n><p d="M26 56q-8 34-2 66M42 62q-6 36 0 72M60 62q-4 22-2 40M146 62q6 30 2 62M162 58q8 32 4 70M130 64q4 20 2 34"/></g><g s="#82b46f" w="3" ~l ~n><p d="M34 60q-6 40 0 62M52 62q-6 24-2 46M154 60q8 32 3 52"/></g>' +
 '<p d="M52 166q-2-28 13-28t15 28z" f="#d7763c"/><p d="M58 166h30l8-1" s="#46525e" w="9" ~l ~n/>'+bas(67, 126, 12,{sac:'#4b2e1d', dudak:0})+'<p d="M68 148l11-14" s="#c4662f" w="6" ~l/>'+mizika(82, 132, .5, 0) +
 '<g class="am-ses" f="#7a3d2a"><p d="M120 90v-16l10-3v16a4 3 0 1 1-2-2.5v-9l-6 2v12a4 3 0 1 1-2-2z"/><p d="M182 74v-13l2 0q6 4 4 9-1-4-4-5v9a3.5 2.8 0 1 1-2-2z"/><p d="M206 56v-12l8-2v12a3.5 2.6 0 1 1-2-2v-6l-4 1v9a3.5 2.6 0 1 1-2-2z"/></g>' +
 '<p d="M138 158q12-8 24 0l2 6h-28z" f="#9c9c94"/><p d="M144 154q0-6 6-6t6 6z" f="#d79c55"/>' +
 '<g transform="translate(268 0)"><p d="M4 128l-14 12-10-2M6 128l8 12 12 4" s="#46525e" w="7" ~j ~n/><p d="M-6 126q-2-28 8-30 12 2 10 32z" f="#e8e0cd"/><p d="M0 104l-14 8-6-6M6 104l12 8 6-7" s="#e8e0cd" w="6" ~j ~n/><c cx="-21" cy="105" r="3" f="#e9b98f"/><c cx="25" cy="104" r="3" f="#e9b98f"/>'+bas(-1, 86, 12,{sac:'#2f221b', kasket:'#2f6fb7', yon:-1, dudak:2})+'</g>'
];
var YIRTIK = 'L158 22L167 46L155 70L166 96L156 122L167 148L158 174L164 200';
var RES_AD = ['Tren penceresinden bakan Kenan ve deponun arkasında duran mavi kasketli Halil','Teneke kutudaki mızıka ve ceviz kırıp kavanozda para biriktiren Halil','Söğüdün altında mızıka çalan Kenan ve patikadan koşan Halil'];
var SORU = ['O sabah istasyonda ne oldu?','Mızıka nereye gitti?','Söğüdün altında kim vardı?'];
var CEVAP = ['O sabah ikisi de istasyondaydı. Kenan peronu taradı, Halil deponun arkasından ona baktı. Akılları aynı yerdeydi.','Mızıka aslında hiç kaybolmamıştı. Kenan haberi hemen yazdı. Halil, haber açmadığı bir zarfın içinde dururken para biriktirdi.','O akşam çalan Kenan’dı. Halil sesi duyup koştu, az farkla kaçırdı. Buluşma saati kapalı zarfın içinde yazılıydı.'];
/* ---------- Mektuplar: {n|…} işaretli yerler ipucu satırlarıdır ---------- */
var M = [
 {k:'Kenan', t:'9 Eylül 1971', yer:'İzmir', p:['Sevgili Halil,','İzmir’e vardık. Evimiz üçüncü katta. Mutfak penceresinden denizin bir parmak kadarı görünüyor. Annem “Buna da şükür,” diyor.','Burada herkes çok hızlı yürüyor. Okulda beni pencere kenarına oturttular, yanımdaki yer boş. {0|Öğretmen “Birazdan biri gelir oturur,” dedi, ben de “Acelesi yok,” dedim.}','{1|Tren kalkarken başımı pencereden çıkarıp peronun sonuna kadar baktım.} Uyuyakalmışsındır. Sen zaten horozdan sonra kalkarsın. {2|Neyse, önemli değil.}','Mızıka sende kaldı. İyi oldu, bizim havayı unutmazsın.','{4|Dere nasıl? Söğüdün dalı suya değdi mi?} {3|Cevabını bekliyorum.}'],
  d:[['Özlem',0,'Yanındaki yerin dolmasını istemiyor. O yer, aklında hâlâ Halil’in yeri olabilir.'],['Hayal kırıklığı',1,'Peronun sonuna kadar baktığına göre birini görmeyi beklemiş.'],['Umut',3,'Kırıldıysa bile kapıyı açık bırakıyor. Bir cevap geleceğine inanıyor.'],['Öfke',2,'Bu da olur. “Önemli değil” bazen önemli olan bir şeyin üstünü örter. Yine de mektubun geri kalanı kızgından çok kırgın duruyor.'],['Merak',4,'Küçük şeyleri soruyor. Bıraktığı yerin onsuz nasıl olduğunu bilmek istiyor.']]},
 {k:'Halil', t:'21 Eylül 1971', yer:'Kasaba', p:['Kenan,','Mektubun geldi. {0|Zarfın üstündeki yazını daha uzaktan tanıdım.} Postacı “Arkadaşından haber var!” diye seslendi. “Sonra bakarım,” dedim. Hâlâ bakmadım.','Zarfı masanın gözüne koydum. {1|Akşamları çıkarıp ışığa tutuyorum, sonra yine yerine koyuyorum.}','İstasyona gelmedim sanıyorsundur. Geldim. {2|Deponun arkasındaydım. Tren gözden kaybolana kadar çıkmadım.}','Sana bir şey söylemem gerek. {3|Ama kalem oraya gelince duruyor.}','{4|Burada havalar iyi.} Dere biraz azaldı.','Bu mektubu yarın postaya veririm.'],
  d:[['Utanç',2,'Oraya kadar gelmiş ama görünmek istememiş. İnsan bazen birinin gözüne bakmaya çekinir.'],['Suçluluk',3,'Söyleyemediği bir şey var ve bunun ağırlığını taşıyor. Ne olduğunu başka bir mektupta yazmış olabilir.'],['Kaygı',1,'İçinde ne yazdığını hem bilmek istiyor hem de bundan çekiniyor.'],['Özlem',0,'Bir el yazısını uzaktan tanımak, onu ne kadar iyi bildiğini gösteriyor.'],['Rahatlama',4,'Böyle okunabilir, sesi sakin. Ama zor bir cümlenin hemen ardından havadan söz etmesi, konuyu değiştirmek istediğini de düşündürüyor.']]},
 {k:'Kenan', t:'14 Kasım 1971', yer:'İzmir', p:['Sevgili Halil,','{0|Bil bakalım ne buldum!} Dün Nermin’in teneke kutusunu düşürdüm. İçinden iki bilye, bir kurdele, bir de bizim mızıka çıktı.','Meğer yola çıkmadan bir gün önce söğütle vedalaşmaya gitmiş, mızıkayı kovukta görmüş, unuttuk sanıp almış. Bana söylemeye de çekinmiş. {1|Yüzü kıpkırmızı oldu, kızamadım.}','{2|Sen şimdi onu her yerde aramışsındır. Boşuna yorulma, sağ salim burada.}','Geçen mektuba cevap gelmedi. {3|Postacıya iki kere sordum.} Bizim sokağı bulamıyorlar herhâlde. Bu sefer adresi büyük büyük yazdım.','Yanıma bir çocuk oturdu, adı Rıfat. İyi çocuk. {4|Ama ıslık çalmayı bilmiyor.}'],
  d:[['Sevinç',0,'Haberi verirken yerinde duramıyor. Bu sevinci ilk Halil’le paylaşmak istemiş.'],['Şefkat',2,'Halil’in nasıl üzüldüğünü tahmin edip onu rahatlatmaya çalışıyor.'],['Kaygı',3,'Sokağı suçluyor ama iki kere sorması, sessizliğin onu düşündürdüğünü gösteriyor.'],['Özlem',4,'Rıfat’ta eksik olan ıslık değil belki. Kenan yeni arkadaşını eskisiyle karşılaştırıyor.'],['Öfke',1,'Aklına gelmiş olabilir. Kendisi “kızamadım” diyor. Kardeşinin yüzünü görünce öfkesi yer bulamamış gibi.']]},
 {k:'Halil', t:'6 Şubat 1972', yer:'Kasaba', p:['Kenan,','İkinci mektubun da geldi, onu da açmadım. {0|Adresi kocaman yazmışsın. Kızgın olduğun harflerden belli.}','O yüzden lafı dolandırmıyorum. {1|Mızıkanı kaybettim.} Bizim havayı öğrenip tren kalkarken çalacaktım. Akşam annem seslenince söğüdün kovuğuna bıraktım, döndüğümde yoktu. {2|Hava kararana kadar aradım. Dereye bile girdim.}','{3|Okuldan sonra Hasan amcanın dükkânında ceviz kırıyorum. Kavanozda on yedi lira oldu.} Çarşıdaki mızıka kırk lira. Yazın tamamlarım.','Onu alınca bu mektubu da yanına koyup yollayacağım. {4|Elim boş yazmak istemiyorum.}'],
  d:[['Suçluluk',1,'Beş aydır söyleyemediği şey iki sözcükmüş. Emanete sahip çıkamadığını düşünüyor.'],['Pişmanlık',2,'O akşamı aklında yeniden yaşıyor. Mızıkayı kovuğa hiç bırakmamış olmayı diliyor gibi.'],['Umut',3,'Bir planı var. Her ceviz onu Kenan’a biraz daha yaklaştırıyor.'],['Kaygı',0,'Büyük harfleri öfke sanıyor. Harflerin neden büyük olduğunu Kenan’ın kasım mektubu anlatıyor.'],['Utanç',4,'Mızıka yerine gelmeden Kenan’ın karşısına çıkamayacağını düşünüyor. Oysa Kenan’ın beklediği bir mızıka mıydı?']]},
 {k:'Kenan', t:'3 Temmuz 1972', yer:'İzmir', p:['Halil,','{0|Bu üçüncü mektup.} Belki taşındınız, belki yazmayı sevmiyorsun. Belki de başka bir şey var.','Sana bir şey itiraf edeyim. Tren hareket edince deponun köşesinde mavi bir kasket gördüm. O kasketi kasabada bir tek sen takardın. {1|Anneme “Gözüme toz kaçtı,” dedim.}','Neden saklandığını çok düşündüm, bulamadım. {2|Ama orada olduğunu bilmek bana yetti.}','Ağustosun yirmisinde dayımın köyüne giderken kasabada bir iki saat duracağız. {3|Saat beşte söğüdün altında olurum, mızıkayı da getiririm.} Gelirsen konuşuruz. {4|Gelmezsen bizim havayı çalar dönerim. Küsmem.}'],
  d:[['Üzüntü',1,'Gözüne kaçan toz değildi belki. Annesine söyleyemediğini şimdi Halil’e söylüyor.'],['Hayal kırıklığı',0,'İlk iki mektupta “Sevgili Halil” diyordu, burada yalnızca “Halil”. Beklemek onu yormuş.'],['Şefkat',4,'Halil’i sıkıştırmıyor. Gelmese de ona kızmayacağını baştan söylüyor.'],['Umut',3,'Bir gün, bir saat ve bir yer veriyor. Halil’in gelebileceğine hâlâ inanıyor.'],['Minnettarlık',2,'İnce bir iz bu. Halil saklanmış olsa da oraya geldiği için Kenan’ın içinde sıcak bir yer kalmış.']]},
 {k:'Halil', t:'22 Ağustos 1972', yer:'Kasaba', p:['Kenan,','Üçüncü mektubun temmuzda geldi. {0|Zarf inceydi. İnce zarflar bana veda gibi gelir.} Açamadım.','Evvelsi gün dükkânda ceviz kırarken dere tarafından bir mızıka sesi duydum. Bizim hava. {1|Sonunu tıpkı senin gibi uzatıyordu.}','{2|Çekici bırakıp koştum.} Vardığımda söğüdün altında kimse yoktu. Çimen yeni yatmıştı. {3|Taşın üstünde ikiye bölünmüş bir ekmek duruyordu, yarısı yenmemişti.}','Başka biriydi herhâlde. {4|Sen olsan haber verirdin.}','Kavanozda otuz sekiz lira var. İki lira kaldı.'],
  d:[['Özlem',1,'Birinin bir ezgiyi nasıl bitirdiğini hatırlıyor. Bu kadar küçük bir şeyi ancak çok özlediğinde duyarsın.'],['Umut',2,'Hiç düşünmeden koşmuş. Ayakları, aklından önce karar vermiş.'],['Kaygı',0,'Kötü bir haber okumaktansa hiç okumamayı seçiyor. Oysa zarfın içinde bir davet vardı.'],['Hayal kırıklığı',3,'Ekmeğin öbür yarısı birine ayrılmış gibi. Halil bunu görmüş ama kime ayrıldığını yazamamış.'],['Pişmanlık',4,'Bunu henüz bilmiyor. Haber verilmişti. Belki pişmanlık, zarfı açtığı gün gelecek.']]}
];
var UC = {
 dede: {ad:'Halil Dede’den Kenan’a', bas:['Sevgili Kenan, mektuplarını bugün okudum.','Kenan, o sabah istasyondaydım. Deponun arkasındaki bendim.','Sevgili Kenan, sana elli yıl geç kalmış bir cevap yazıyorum.'], soz:'İlk hangi satırı anlatmak isterdi? Özür mü dilerdi, soru mu sorardı, mızıkadan mı söz ederdi?'},
 defne: {ad:'Defne’den Kenan’a', bas:['Merhaba, siz beni tanımıyorsunuz. Ben Halil’in torunuyum.','Merhaba, dedemin sandığında size yazılmış üç mektup buldum.','Merhaba, dedem sizden gelen mektupları bugün ilk kez okudu.'], soz:'Dedesi adına mı konuşurdu, yoksa yalnızca bulduklarını mı anlatırdı? Neyi dedesine bırakırdı?'},
 ben: {ad:'Kendi adıma, birine', bas:['Sana bir süredir yazmak istediğim bir şey var.','Bunu yüzüne söyleyemedim, o yüzden yazıyorum.','Aramız neden soğudu, tam bilmiyorum. Bildiğim kadarını yazayım.'], soz:'Göndermek zorunda değilsin. Söylemesi zor olan cümleyi en sona da bırakabilirsin.'}
};
var PUL = ['<p d="M4 25h24l-5 7H9z" f="#b5472f"/><p d="M16 23V8l9 14z" f="#2f6f8f"/><p d="M14 23V12L7 22z" f="#d79a2b"/>','','<p d="M6 32h20M12 32l2-18h4l2 18z" f="#c9482f" s="#7c2f1b"/><p d="M12 14h8l-4-6z" f="#7c2f1b"/><p d="M20 12l8-3M20 14l8 2" s="#d79a2b" w="2"/>','','<p d="M4 18q6-9 12 0 6-9 12 0-6-4-12 3-6-7-12-3z" f="#3d6d86"/><p d="M4 30q6-5 12 0t12 0" s="#3d8f9c" w="3" ~n/>',''];
var ZEMIN = '<svg class="am-cati" viewBox="0 0 900 230" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="am-gun" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#ffe2a6" stop-opacity=".62"/><stop offset="1" stop-color="#ffd58c" stop-opacity="0"/></linearGradient></defs><rect width="900" height="230" f="#4a332a"/><p d="M0 0h900L450-130z" f="#38261f"/><g s="#3d2a22" w="3"><p d="M0 40h900M0 82h900M0 124h900M0 166h900"/></g><g f="#6a4837"><p d="M196 230V0h24v230zM676 230V0h24v230z"/><p d="M0 52L250-20h60L0 92zM900 52L650-20h-60L900 92z"/></g><p d="M0 92L310-20M900 92L590-20" s="#2f1f19" w="3"/>' +
 '<c cx="450" cy="66" r="50" f="#6a4837"/><c cx="450" cy="66" r="41" f="#ffe7b4"/><p d="M412 82q20-16 38-4t38-6q-6 34-38 35-30-2-38-25z" f="#b9cf9f"/><p d="M450 25v82M409 66h82" s="#6a4837" w="7"/><p d="M424 40L230 230h330L482 92z" f="url(#am-gun)"/>' +
 '<p d="M40 230v-58h74v58zM114 230v-36h46v36z" f="#8b6543"/><p d="M40 186h74M77 172v58M114 206h46" s="#5f4229" w="3"/>' +
 // sandık
 '<p d="M566 170q52-20 104 0v-28q-52-28-104 0z" f="#7d4a2c"/><p d="M566 172h104v58H566z" f="#8f5733"/><p d="M566 172h104v9H566z" f="#4c2c1b"/><p d="M584 174v56M652 174v56" s="#c99a4e" w="6"/><rect x="606" y="186" width="24" height="20" rx="2" f="#d9b364"/><p d="M590 172l8-22 34 7-5 15z" f="#f1e3c1"/><p d="M622 172l2-18 30 4-3 14z" f="#d6b88b"/>' +
 // Defne
 '<p d="M318 228q-2-54 28-54t30 54z" f="#c25a3c"/><p d="M356 192l28 6 6-6" s="#c25a3c" w="13" ~j ~n/><p d="M380 178l34-9 7 23-34 9z" f="#f6ead0"/><p d="M380 178l21 9 13-18" ~n s="#c2a878" w="2"/><c cx="391" cy="194" r="6" f="#e2ad83"/>'+bas(349, 154, 23,{sac:'#3a241a', uzun:1, ten:'#e2ad83'}) +
 '</svg>';
var SON_RESIM = '<svg viewBox="0 0 640 230" role="img" aria-label="Lambanın altında masada oturan Halil Dede ve Defne. Masada açık mektuplar, bir kavanoz ve yeni bir mızıka duruyor."><rect width="640" height="230" f="#41504d"/><c cx="318" cy="96" r="150" f="#f4c878" opacity=".28"/><c cx="318" cy="96" r="92" f="#f8d890" opacity=".3"/><p d="M318 0v34" s="#22302e" w="4"/><p d="M284 62q4-30 34-30t34 30z" f="#c25a3c"/><ellipse cx="318" cy="63" rx="13" ry="6" f="#fff0c4"/>' +
 '<rect x="36" y="26" width="96" height="84" f="#2b3836"/><rect x="42" y="32" width="84" height="72" f="#26385a"/><p d="M84 32v72M42 68h84" s="#2b3836" w="5"/><c cx="106" cy="50" r="7" f="#f3e6bd"/><p d="M520 40h84v58h-84z" f="#d9c49a"/><p d="M526 46h72v46h-72z" f="#8fb0a4"/><p d="M526 82q20-16 38-4t34-6v20h-72z" f="#5f8f55"/>' +
 '<p d="M168 190q-4-76 48-76t52 76z" f="#5c6b52"/><p d="M204 116l12 22 12-22" f="#efe6d2"/>'+bas(217, 88, 29,{sac:'#d9d6cd', gozluk:1, ten:'#dcab84', dudak:1.5}) +
 '<p d="M398 190q-2-62 38-62t42 62z" f="#c25a3c"/>'+bas(434, 104, 26,{sac:'#3a241a', uzun:1, yon:-1, ten:'#e2ad83', dudak:2.4}) +
 '<p d="M70 178h500v52H70z" f="#8a5a36"/><p d="M60 172h520v10H60z" f="#a87246"/><p d="M178 178q26-22 62-10" s="#5c6b52" w="20" ~l ~n/><c cx="250" cy="169" r="9" f="#dcab84"/><p d="M244 134l52 7-7 36-52-7z" f="#f7ecd2"/><p d="M252 145l34 5M251 153l34 5M249 161l22 3" s="#5d7396" w="2"/><p d="M462 176q-16-16-40-10" s="#c25a3c" w="17" ~l ~n/><c cx="414" cy="168" r="8" f="#e2ad83"/><p d="M306 178l6-15h66l8 15z" f="#4a332a"/><p d="M312 163h66l-3-9h-60z" f="#7b4a2f"/>'+mizika(346, 166, 1.35, 0) + kavanoz(526, 170, 1.2)+'<p d="M104 176l8-9 48 3-4 9zM118 168l12-7 44 7-8 8z" f="#f1e3c1" s="#cdb789"/></svg>';
var KAPAK = '<svg viewBox="0 0 320 180"><defs><linearGradient id="am-kg" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#ffe2a6" stop-opacity=".7"/><stop offset="1" stop-color="#ffd58c" stop-opacity="0"/></linearGradient></defs><rect width="320" height="180" f="#4a332a"/><p d="M0 26h320M0 54h320M0 82h320M0 110h320" s="#3b2820" w="2"/><p d="M0 34L92 0h34L0 52zM320 34L228 0h-34l126 52z" f="#6a4837"/><c cx="160" cy="36" r="27" f="#6a4837"/><c cx="160" cy="36" r="21" f="#ffe7b4"/><p d="M160 15v42M139 36h42" s="#6a4837" w="4"/><p d="M146 24L52 180h208L178 48z" f="url(#am-kg)"/><p d="M0 134h320v46H0z" f="#7a5438"/><p d="M0 134h320M0 156h320" s="#5f3f2a" w="2"/>' +
 '<p d="M84 92q76-34 152 0V72q-76-42-152 0z" f="#7d4a2c"/><p d="M84 94h152v58H84z" f="#9a5f38"/><p d="M84 94h152v8H84z" f="#4c2c1b"/><p d="M106 96v56M214 96v56" s="#d1a152" w="7"/><rect x="147" y="110" width="26" height="22" rx="3" f="#dcb766"/><c cx="160" cy="119" r="3" f="#4c2c1b"/><p d="M160 119v7" s="#4c2c1b" w="3"/>' +
 '<g transform="rotate(-12 128 78)"><p d="M100 60h56v36h-56z" f="#f3e6c6"/><p d="M100 60l28 21 28-21" ~n s="#c2a878" w="2"/></g><g transform="rotate(9 196 78)"><p d="M170 58h54v36h-54z" f="#d6b88b"/><p d="M170 58l27 20 27-20" ~n s="#a5814f" w="2"/></g><p d="M84 94h152v8H84z" f="#4c2c1b"/>' +
 '<g transform="translate(26 116) rotate(-6)"><p d="M8 8L42-14 76 8z" f="#e4d2a8"/><p d="M16-14h52v40H16z" f="#fffaf0"/><p d="M23-5h36M23 2h38M23 9h30" s="#5d7396" w="2"/><p d="M8 8h68v42H8z" f="#f3e6c6"/><p d="M8 50l27-24h14l27 24M8 8l28 20h12L76 8" ~n s="#c2a878" w="2"/></g>' +
 '<g transform="translate(224 126) rotate(7)"><p d="M0 0h70v42H0z" f="#f7f0df"/><p d="M0 0h70v42H0zM4 4v34h62V4z" f="#b5472f" fill-rule="evenodd"/><p d="M8 0h9l-4 4H6zM26 0h9l-4 4h-7zM44 0h9l-4 4h-7zM8 42h9l-4-4H6zM26 42h9l-4-4h-7zM44 42h9l-4-4h-7z" f="#2f5f8f"/><rect x="48" y="8" width="14" height="16" f="#3e8fa3"/><p d="M10 18h26M10 25h32M10 32h20" s="#5d7396" w="2"/></g>'+mizika(160, 164, 1.25, -4)+'</svg>';
function karistir(d) {for (var i = d.length - 1; i > 0; i--) {var j = Math.floor(Math.random() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t;} return d;}
function kimden(m) {return m.k === 'Kenan' ? 'Kenan’dan Halil’e' : 'Halil’den Kenan’a';}
DO.atolye.ekle({
 id:'acilmamis-mektuplar', ad:'Açılmamış Mektuplar', oda: 'oku', ikon: 'mail', sure: '5 dk', sira: 3, kapak: ac(KAPAK),
 ozet: 'Tavan arasında altı kapalı zarf. İki arkadaş, yarım kalmış bir hikâye.',
 kur: function (kok, a) {
  var el = a.el, S = a.yukle(null), BOS = () => ({dizi: karistir([0, 1, 2, 3, 4, 5]), sira: [],sec: {},uc: 'dede', yazi: ''});
  if (!S || !S.dizi || !S.sira || !S.sec) S = BOS();
  var kutu = el('div',{class:'am-kutu'}), oku = el('article',{class:'am-oku', hidden: true}), duyuru = el('p',{class:'gizli-metin', role:'status'});
  kok.append(kutu, oku, duyuru);
  function dugme(sinif, f, ic) {return el('button',{type:'button', class:'dugme '+sinif, onclick: f},ic);}
  function kaydet() {a.kaydet(S);}
  function okundu(i) {return S.sira.includes(i);}
  function odak(d) {d.focus({preventScroll: true});}
  function kaydir(d, b) {d.scrollIntoView({block: b, behavior: a.sakin ? 'auto' : 'smooth'});}
  function tepe() {var g = kok.parentElement; if (g) g.scrollTop = 0;}
  /* ---- Kutu görünümü ---- */
  function zarf(i, n) {
   var m = M[i],ok = okundu(i), kn = m.k === 'Kenan';
   return el('button',{type:'button', class:'am-zarf '+(kn ? 'am-kn' : 'am-hl') + (ok ? ' am-acik' : ''), 'data-i': i, style: '--d:'+[-2.2, 1.4, -.8, 1.8, -1.5, 2][n]+'deg', onclick: () => mektup(i)},[
    el('span',{class:'am-pul','aria-hidden': 'true', html: ac('<svg viewBox="0 0 60 48">'+(kn ? '<p d="M26 2h32v40H26z" f="#f8f1dd" s="#b9a77d"/><g transform="translate(26 2)">'+PUL[i]+'</g><g ~n s="#3b3a44" w="1.5" opacity=".7"><c cx="19" cy="26" r="13"/><c cx="19" cy="26" r="8"/><p d="M32 22q6-4 11 0t11 0M32 28q6-4 11 0t11 0"/></g>' : '<p d="M26 4h30v38H26z" ~n s="#6d4c27" w="1.5" stroke-dasharray="4 4"/>')+'</svg>')}),
    el('strong',{},kimden(m)), el('span',{},m.t), el('small',{},ok ? [a.ikon('check'), 'Okundu'] : kn ? 'Damgalı, ağzı kapalı' : 'Pulsuz, gönderilmemiş')]);
  }
  function resim(p) {
   var kn = okundu(p * 2), hl = okundu(p * 2 + 1), tam = kn && hl, id = 'am-r'+p;
   function yari(sol, belli) {
    var yol = (sol ? 'M0 0H164' : 'M320 0H164')+YIRTIK+(sol ? 'H0z' : 'H320z'), k = id + (sol ? 's' : 'g');
    return ac('<g class="am-yari" transform="translate('+(tam ? 0 : sol ? -5 : 5)+' 0)">'+(belli ? '<clipPath id="'+k+'"><p d="'+yol+'"/></clipPath><g clip-path="url(#'+k+')">'+RESIM[p]+'</g><p d="'+yol+'" ~n s="#fffaf0" w="'+(tam ? 1.5 : 4)+'"/>' : '<p d="'+yol+'" f="#efe3c6" s="#a8926a" w="2" stroke-dasharray="7 6"/><g transform="translate('+(sol ? 80 : 242)+' 100)" ~n s="#a8926a" w="3"><p d="M-26-17h52v34h-52zM-26-17L0 4l26-21"/></g>')+'</g>');
   }
  var f = el('figure',{class:'am-resim'});
   f.innerHTML = '<svg viewBox="-8 -4 336 208" role="img" aria-label="'+(tam ? RES_AD[p] : kn || hl ? 'Yarısı çizilmiş bir resim' : 'Henüz boş duran yırtık bir resim')+'">'+yari(true, kn) + yari(false, hl)+'</svg>';
   f.append(el('figcaption',{},[el('strong',{},SORU[p]), el('span',{},tam ? CEVAP[p] : kn || hl ? 'Yarısı belirdi. Öbür yarısı '+(kn ? 'Halil’in' : 'Kenan’ın')+' bir mektubunda.' : 'İki mektup, iki yarım resim.')]));
   if (p === 2 && tam) f.append(dugme('ikincil am-cal', () => cal(f), [a.ikon('volume-2'), 'Bizim havayı dinle']));
   return f;
  }
  // Özgün ezgi
  function cal(f) {
   if (f.classList.contains('am-calar')) return; f.classList.add('am-calar'); var t = .05;
   [[392, .4],[440, .4],[494, .7],[440, .35],[392, .4],[330, .75],[370, .4],[392, .4],[440, .7],[370, .4],[330, .5],[294, .45],[330, 2.4]].forEach(n => {a.nota(n[0],n[1] + .15,{tur: 'square', guc: .022, gecik: t}); a.nota(n[0] * 1.004, n[1] + .15,{tur: 'triangle', guc: .11, gecik: t}); t += n[1];});
   a.sonra(() => {a.bildir('Son ses uzuyor. Kenan hep böyle bitirirdi.');},(t - 2.4) * 1000); a.sonra(() => {f.classList.remove('am-calar');},t * 1000);
  }
  function kutuCiz() {
   var n = S.sira.length, alan = el('div',{class:'am-tavan'}); alan.innerHTML = ac(ZEMIN);
   alan.append(el('div',{class:'am-zarflar', role:'group','aria-label': 'Altı zarf'},(n === 6 ? [0, 1, 2, 3, 4, 5] : S.dizi).map(zarf)));
   kutu.replaceChildren(el('p',{class:'giris'},'Defne tavan arasındaki sandıkta altı zarf buldu. Hiçbirinin ağzı açılmamıştı. “Okuyabilir miyim?” diye sordu. Halil Dede biraz sustu. “Oku,” dedi. “Ben açamadım.”'),
    el('p',{},el('strong',{},n === 0 ? 'İstediğin zarftan başla. Doğru bir sıra yok.' : n < 6 ? n+' zarf açıldı, '+(6 - n)+' zarf bekliyor. Sıradakini sen seç.' : 'Bütün zarflar açıldı. Defne onları tarih sırasına dizdi: soldan sağa, eskiden yeniye. İstersen birine yeniden bak.')), alan,
    el('section',{class:'am-defter'},[el('h3',{},'Defne’nin defteri'), el('p',{class:'soluk'},'Defne okuduğu her mektuptan sonra yarım bir resim çiziyor. Öbür yarısı, karşı uçtan yazılmış mektupta.'), el('div',{class:'am-resimler'},[0, 1, 2].map(resim))]));
   if (n === 6) kutu.append(S.son ? son() : el('div',{class:'at-dugmeler am-orta'},dugme('am-gotur', () => {S.son = true; kaydet(); kutuCiz(); var s = kutu.querySelector('.am-son'); odak(s); kaydir(s, 'start');},'Mektupları Halil Dede’ye götür')));
   if (n && !S.son) kutu.append(el('div',{class:'at-dugmeler am-orta'},dugme('sade am-bastan', () => {S = BOS(); kaydet(); kutuCiz(); tepe(); odak(kutu.querySelector('.am-zarf'));},[a.ikon('rotate-ccw'), 'Zarfları kapat, baştan oku'])));
  }
  /* ---- Mektup görünümü ---- */
  function satir(p, isaret) {
   var d = el('p'), re = /\{(\d)\|([^}]+)\}/g, son = 0, x;
   while ((x = re.exec(p))) {if (x.index > son) d.append(p.slice(son, x.index)); var s = el('span',{class:'am-iz'},x[2]); isaret[x[1]] = s; d.append(s); son = re.lastIndex;}
   d.append(p.slice(son)); return d;
  }
  function mektup(i) {
   var m = M[i],iz = {},kn = m.k === 'Kenan', ilk = !okundu(i), secim = S.sec[i] || (S.sec[i] = []);
   if (ilk) {S.sira.push(i);} kaydet();
   var baslik = el('h3',{tabindex: '-1'},kimden(m)), govde = el('div',{class:'am-metin'},m.p.map(p => satir(p, iz)));
   govde.append(el('p',{class:'am-imza'},m.k));
   var kagit = el('div',{class:'am-kagit '+(kn ? 'am-kn' : 'am-hl')},[el('p',{class:'am-tarih'},m.yer+', '+m.t), govde]);
   var cep = el('div',{class:'am-cep '+(kn ? 'am-kn' : 'am-hl'), 'aria-hidden': 'true', html: '<svg viewBox="0 0 400 70" preserveAspectRatio="none"><path d="M0 0L170 46q30 12 60 0L400 0v70H0zM0 70L165 34M400 70L235 34"/></svg>'});
   var yorum = el('ul',{class:'liste am-yorum','aria-live': 'polite'}), sayac = el('p',{class:'kucuk soluk am-say'});
   function yorumCiz(yeni) {
    Object.keys(iz).forEach(k => iz[k].classList.remove('am-belli'));
    yorum.replaceChildren.apply(yorum, secim.map(ad => {
     var d = m.d.find(x => x[0] === ad), du = DO.duygu(ad); if (d) iz[d[1]].classList.add('am-belli');
     return el('li',{'data-kume': du.kume, class: ad === yeni ? 'am-yeni' : null},[el('strong',{},ad), d ? el('q',{},iz[d[1]].textContent.replace(/“/g, '‘').replace(/”/g, '’')) : null, el('span',{},d ? d[2] : 'Bunu sen ekledin. Mektupta hangi satır sana bunu düşündürdü? O satıra bir daha bak.')]);
    }));
    var b = DO.$$('.am-belli', govde).length; sayac.textContent = b === 0 ? 'Bu mektupta beş iz saklı. Henüz hiçbiri belirmedi.' : b < 5 ? 'Beş izden '+b+' tanesi belirdi. Belirmeyen satırlarda da bir duygu olabilir.' : 'Beş izin hepsi belirdi. Sence '+m.k+' en çok hangisini saklamaya çalışıyor?';
   }
   function degis(ad, var_) {var k = secim.indexOf(ad); if (var_ && k < 0) secim.unshift(ad); if (!var_ && k >= 0) secim.splice(k, 1); kaydet(); yorumCiz(ad);}
   var cipler = el('div',{class:'am-cipler'}), dig = el('select',{class:'alan','aria-label': 'Listede olmayan bir duygu ekle', onchange: () => {if (!dig.value) return; var ad = dig.value; cip(ad, true); degis(ad, true); digCiz();}});
   function cip(ad, sec) {cipler.append(el('label',{class:'am-cip','data-kume': DO.duygu(ad).kume},[el('input',{type:'checkbox', name:'am-d', value: ad, checked: sec, onchange: e => {degis(ad, e.target.checked);}}), el('span',{class:'nokta','aria-hidden': 'true'}), ad]));}
   function digCiz() {var v = DO.$$('input', cipler).map(x => x.value); dig.replaceChildren(el('option',{value:''},'Başka bir duygu düşünüyorum…')); DO.duygular.forEach(d => {if (v.indexOf(d.ad) < 0) dig.append(el('option',{value: d.ad},d.ad));});}
   m.d.map(d => d[0]).concat(secim.filter(ad => !m.d.some(d => d[0] === ad))).forEach(ad => cip(ad, secim.includes(ad))); digCiz();
   oku.replaceChildren(el('div',{class:'am-bas'},[dugme('sade', () => kapat(i, ilk), [a.ikon('arrow-left'), 'Sandığa dön']), baslik]),
    el('div',{class:'am-iki'},[el('div',{class:'am-sayfa'},[kagit, cep]),
     el('div',{class:'am-soru'},[el('fieldset',{},[el('legend',{},m.k+' bu satırların arkasında ne saklıyor olabilir?'), el('p',{class:'soluk'},'Doğru ya da yanlış yok; birden çok duygu seçebilirsin. Seçtiğin duygunun izi mektupta sarıyla belirir.'), cipler]), dig, sayac, yorum,
      dugme('am-koy', () => kapat(i, ilk), 'Mektubu zarfına koy')])]));
   yorumCiz(); kutu.hidden = true; oku.hidden = false; tepe(); odak(baslik);
  }
  function kapat(i, ilk) {
   oku.hidden = true; oku.replaceChildren(); kutu.hidden = false; kutuCiz(); tepe();
   var z = kutu.querySelector('.am-zarf[data-i="'+i+'"]'); odak(z);
   var p = i >> 1, tam = okundu(p * 2) && okundu(p * 2 + 1);
   if (ilk && tam) {a.bildir('Bir resmin iki yarısı buluştu.'); duyuru.textContent = SORU[p]+' '+CEVAP[p]; var r = kutu.querySelectorAll('.am-resim')[p]; r.classList.add('am-simdi'); a.sonra(() => {if (r.isConnected) kaydir(r, 'center');},350);}
   else if (ilk) duyuru.textContent = 'Defne yarım bir resim çizdi: '+SORU[p];
  }
  /* ---- Son ---- */
  function son() {
   var u = UC[S.uc] ? S.uc : 'dede', soz = el('p',{class:'soluk'}), alan = el('textarea',{class:'alan', id:'am-yazi', rows: '5', maxlength: '1200', oninput: () => {S.yazi = alan.value; kaydet();}}); alan.value = S.yazi || '';
   var bn = 0, hepsi = [].concat.apply([], Object.keys(UC).map(k => UC[k].bas));
   // Öneri, yazının başındaki eski önerinin yerine geçer; öğrencinin yazdığına dokunmaz
   var ornek = dugme('ikincil am-ornek', () => {var b = UC[u].bas[bn], v = alan.value, e = hepsi.find(x => v.indexOf(x) === 0); if (e) v = v.slice(e.length).replace(/^[ \n]+/, ''); alan.value = b + (v ? '\n'+v : ' '); S.yazi = alan.value; kaydet(); alan.focus(); alan.setSelectionRange(alan.value.length, alan.value.length);});
   var baska = dugme('sade', () => {bn = (bn + 1) % UC[u].bas.length; ucCiz(); duyuru.textContent = 'Öneri: '+UC[u].bas[bn];},[a.ikon('refresh-cw'), 'Başka bir başlangıç öner']);
   function ucCiz() {soz.textContent = UC[u].soz; ornek.textContent = '“'+UC[u].bas[bn]+'” diye başla';}
   var s = el('section',{class:'am-son', tabindex: '-1','aria-label': 'Halil Dede’nin masası'},[el('div',{class:'am-masa', html: ac(SON_RESIM)}), el('div',{class:'am-anlati'},[
    el('p',{},'Defne altı mektubu tarih sırasıyla masaya dizdi. Halil Dede gözlüğünü taktı. Kenan’ın üç mektubunu, yazılmalarından elli yılı aşkın bir zaman sonra ilk kez okudu. Mızıkanın bulunduğu satırda durdu, bir daha okudu.'),
    el('p',{},'Uzun süre bir şey demedi. Sonra sandığın dibinden küçük bir kutu çıkardı. İçinde hiç çalınmamış bir mızıka vardı.'), el('p',{},'“Kalk Defne,” dedi. “Bize bir zarf bul.”')]),
    el('h3',{},'Yedinci mektup'), el('fieldset',{class:'am-uclar'},[el('legend',{},'Bu mektup kimden olsun? Yazmak isteğe bağlı.')].concat(Object.keys(UC).map(k => el('label',{class:'am-cip'},[el('input',{type:'radio', name:'am-uc', value: k, checked: k === u, onchange: () => {u = S.uc = k; bn = 0; kaydet(); ucCiz();}}), UC[k].ad])))), soz,
    el('label',{class:'am-yazlab', for: 'am-yazi'},'Mektubun'), alan, el('div',{class:'at-dugmeler'},[ornek, baska]), el('div',{class:'at-dugmeler'},[dugme('am-bitir', () => {bitis(u, alan.value.trim());},[a.ikon('mail'), 'Zarfı kapat'])])]);
   ucCiz(); a.sonra(() => {if (alan.isConnected) a.guvenli(alan);},0); return s;
  }
  function bitis(u, yazi) {
   var say = {},ilk = M[S.sira[0]].k, obur = ilk === 'Kenan' ? 'Halil' : 'Kenan'; Object.keys(S.sec).forEach(i => {S.sec[i].forEach(d => {say[d] = (say[d] || 0) + 1;});});
   var hep = Object.keys(say).sort((x, y) => say[y] - say[x]), uc = hep.slice(0, 3); if (!uc.length) uc = ['Özlem','Pişmanlık','Umut'];
   a.bitir({baslik: yazi ? 'Yedinci zarf kapandı' : 'Son zarf boş kaldı, olur', metin: (hep.length ? 'Satırların arkasında en çok '+hep.slice(0, 2).join(' ve ').toLocaleLowerCase('tr')+' sezdin. ' : '')+'Kenan da Halil de birbirini özledi, ama ikisi de karşısındakinin ne düşündüğünü yalnızca tahmin etti. Zarf kapalı kaldıkça tahmin, gerçeğin yerini aldı. Okumaya '+(ilk === 'Kenan' ? 'Kenan’ın' : 'Halil’in')+' mektubuyla başladın. '+obur + (obur === 'Kenan' ? '’dan' : '’den')+' başlasaydın, belki ilk ona hak verirdin. Zarfları yeniden kapatıp öbür uçtan da okuyabilirsin.', duygular: uc,
    not: yazi ? 'Yedinci mektup ('+UC[u].ad+'): '+yazi : hep.length ? 'Açılmamış Mektuplar’da satırların arkasında sezdiklerim: '+hep.join(', ')+'.' : 'Açılmamış Mektuplar: Halil ve Kenan’ın altı mektubunu okudum.'});
   a.kaydet(null);
  }
  kutuCiz();
}
});
