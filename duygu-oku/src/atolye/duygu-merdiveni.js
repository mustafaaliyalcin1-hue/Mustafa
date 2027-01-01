// DUYGU MERDİVENİ: sözcükler hafiften güçlüye dizilir, kedi gezer.
var KEDI = '<path d="M17 57Q3 55 5 42q1-8 7-7" fill="none" stroke="#c9702a" stroke-width="6"/><path d="M13 60q-3-26 16-31 17 1 18 31z" fill="#e58a3c"/><path d="M35 33q10 9 9 27h-9q3-14 0-27z" fill="#fbe6c8"/><path d="M16 47q6-1 9 2M18 40q6 0 8 3" stroke="#c9702a" stroke-width="2.6" fill="none"/><path d="M27 15l1-13 10 7zM43 9l9-7 1 13z" fill="#e58a3c"/><ellipse cx="40" cy="20" rx="14.5" ry="12.5" fill="#e58a3c"/><path d="M33 26q4-5 8-2 5-3 8 2-2 6-8 6t-8-6z" fill="#fbe6c8"/><path d="M40 8v5M36 9l1 4M44 9l-1 4" stroke="#c9702a" stroke-width="2"/><ellipse cx="34.5" cy="19.5" rx="2" ry="2.8" fill="#2a1d12"/><ellipse cx="46.5" cy="19.5" rx="2" ry="2.8" fill="#2a1d12"/><path d="M39 24h4l-2 2.4z" fill="#a4483a"/><path d="M41 26.4q-1 2.4-3.4 1.8M41 26.4q1 2.4 3.4 1.8" stroke="#7a4a2a" stroke-width="1.2" fill="none"/><ellipse cx="33" cy="60" rx="6" ry="3" fill="#f3a35c"/><ellipse cx="43" cy="60" rx="5.6" ry="3" fill="#fbe6c8"/>';
function dalga(x, y, g, t, b) { var d = 'M' + x + ' ' + y + 'q' + b / 2 + ' ' + -g * 2 + ' ' + b + ' 0'; for (var u = b; u < t; u += b) d += 't' + b + ' 0'; return d; }
var KAPAK = '<svg viewBox="0 0 320 180" stroke-linecap="round"><defs><linearGradient id="dm-kg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2a55"/><stop offset="1" stop-color="#7f86b5"/></linearGradient></defs><rect width="320" height="180" fill="url(#dm-kg)"/><circle cx="58" cy="42" r="17" fill="#f7e4b0"/><path d="M112 22v0M206 36v0M24 80v0M188 16v0M96 68v0" stroke="#f7e4b0" stroke-width="3"/><path d="M30 60q2-10 13-9 5-9 16-5 10-3 13 6 9 0 10 8z" fill="#aab2d6"/><path d="M0 132q30-16 66-6t70-4v60H0z" fill="#3c5a78"/>' +
  [0, 1, 2, 3, 4].map(function (i) { var x = 34 + i * 48, y = 142 - i * 22; return '<path d="M' + x + ' ' + y + 'H320v' + (i ? 24 : 34) + 'H' + x + 'z" fill="' + ['#bfae86', '#c5b48c', '#cbbb94', '#d2c29c', '#d9caa6'][i] + '"/><path d="' + dalga(x + 10, y + 14, 1 + i * 1.7, i < 4 ? 170 - i * 34 : 72, 17 - i * 1.6) + '" fill="none" stroke="#8a5a2b" stroke-width="2.2"/><path d="M' + (x - 4) + ' ' + (y - 1) + 'H320v6H' + (x - 4) + 'z" fill="#f0e4c6"/>'; }).join('') +
  '<path d="M300 53V16" stroke="#5a3b22" stroke-width="3"/><path d="M300 17l-28 8 28 9z" fill="#e2694a"/><path d="M0 167q50-8 100 0t100 0 120 0v13H0z" fill="#214a3d"/><path d="M14 166l3-9 3 9M250 166l3-8 3 8M262 167l2-6 3 6" stroke="#4f8a68" stroke-width="2.4" fill="none"/><g transform="translate(129 29) scale(.76)">' + KEDI + '</g></svg>';
var BULUT = 'M10 44q-6-14 9-17 3-16 20-13 10-13 25-3 17-3 18 13 12 5 4 20z';
var RESIM = {
  kaygi: '<path d="' + BULUT + '" fill="#a9c0d2"/><path d="M14 60h66q14 0 14-10t-10-9-6 11M30 74h84q14 0 13 11t-12 8-4-10M6 88h54q10 0 9 8t-9 6" fill="none" stroke="#dbe7ef" stroke-width="4"/>',
  ofke: '<path d="M4 106q40-14 48-54h32q10 40 50 54z" fill="#2e1522"/><path d="M52 52h32q2 14 8 24-5 7-9-2-4-6-6 2 1 18-5 18t-5-20q-3-8-7-1-4 12-10 6 2-14 2-27z" fill="#ff9d42"/><path d="M58 40q-14-8-4-18 4-14 18-8 14-4 14 8 10 8-2 16-14 6-26 2z" fill="#e9b9a4"/>',
  uzuntu: '<path d="' + BULUT + '" transform="translate(14 2) scale(1.15)" fill="#b7c7d3"/><path d="M34 66l-5 14M56 64l-7 20M78 66l-5 14M100 62l-6 18M44 92l-3 9M68 92l-4 11M90 90l-3 9" stroke="#d5e6f1" stroke-width="4"/>',
  sevinc: '<path d="M78 6l26 34-38 38-20-44z" fill="#f6c445"/><path d="M78 6l-32 28 58 6z" fill="#e2694a"/><path d="M78 6L66 78M46 34l58 6" stroke="#7a3d20" stroke-width="2"/><path d="M66 78q-22 4-20 14t-22 12" fill="none" stroke="#f8efdc" stroke-width="2.5"/>',
  hayret: '<path d="M96 26L4 78M100 38L22 96M88 18L16 50" stroke="#c9c2ec" stroke-width="5" opacity=".75"/><path d="M106 6l6 15 16 1-12 11 4 16-14-9-14 9 4-16-12-11 16-1z" fill="#ffe08a"/><path d="M24 20v0M60 10v0M70 94v0" stroke="#f7e4b0" stroke-width="5"/>',
  utanc: '<circle cx="74" cy="40" r="32" fill="#f9dfb0"/><path d="M60 37q5-5 9 0M80 37q5-5 9 0" stroke="#8a5a45" stroke-width="3" fill="none"/><circle cx="58" cy="46" r="5" fill="#ee9d88"/><circle cx="92" cy="46" r="5" fill="#ee9d88"/><path d="M14 96q-8-20 12-24 6-20 30-15 16-14 34 0 24-2 24 18 14 6 6 21z" fill="#e9c3cf"/>',
  ozlem: '<path d="M20 74h92q-6 18-24 20-8 14-22 14T44 94q-18-4-24-20z" fill="#5b4a3c"/><path d="M14 74q8-10 26-8 24-6 44 0 22-4 34 8z" fill="#4f8a68"/><path d="M44 40h40v28H44z" fill="#e9d9b8"/><path d="M38 42l26-22 26 22z" fill="#a4483a"/><path d="M50 48h12v11H50z" fill="#ffd76b"/><path d="M69 48h10v20H69z" fill="#7a4a2a"/><path d="M56 48v11M50 53.500h12" stroke="#7a4a2a" stroke-width="1.6"/><path d="M76 26v-12h7v18z" fill="#8a5a45"/><path d="M80 10q-5-6 2-10" stroke="#cfdbe4" stroke-width="3" fill="none"/>',
  merak: '<path d="M88 72l28 28" stroke="#8a4f2a" stroke-width="11"/><circle cx="62" cy="46" r="38" fill="#0c2c33"/><path d="M40 56l12-22 20 8 14-12" stroke="#9fd3c0" stroke-width="1.8" fill="none"/><g fill="#ffe08a"><circle cx="40" cy="56" r="4"/><circle cx="52" cy="34" r="3.2"/><circle cx="72" cy="42" r="4.4"/><circle cx="86" cy="30" r="3"/><circle cx="66" cy="66" r="2.2"/></g><circle cx="62" cy="46" r="38" fill="none" stroke="#e8d3a2" stroke-width="7"/>',
  kiskanc: '<path d="M98 106V62" stroke="#7a4a2a" stroke-width="8"/><circle cx="98" cy="40" r="29" fill="#4f8a68"/><circle cx="76" cy="56" r="16" fill="#4f8a68"/><circle cx="120" cy="55" r="15" fill="#4f8a68"/><g fill="#f08a5d"><circle cx="86" cy="34" r="5"/><circle cx="106" cy="50" r="5"/><circle cx="112" cy="27" r="5"/><circle cx="76" cy="58" r="4.500"/></g><path d="M4 106V72l7-8 7 8v34zM24 106V72l7-8 7 8v34zM44 106V72l7-8 7 8v34z" fill="#e9d9b8"/><path d="M0 84h62" stroke="#c5b48c" stroke-width="5"/>'
};
// s: [sözcük, anlam, örnek, örnek] hafiften güçlüye · f: komşu iki sözcüğün farkı · g: gök renkleri · d: defter sözcükleri
var M = [
  { id: 'kaygi', ad: 'Kaygı', k: 'gerilim',d:['Kaygı','Tedirginlik'],g:['#16304f','#5f8bab'],s:[
  ['tedirginlik','Ne olacağını bilemeyince gelen hafif huzursuzluk.','Servis başka bir yoldan gidince Elif tedirgin oldu, camdan tabelaları okumaya başladı.','Kapı beklenmedik bir saatte çalınca evde kısa bir tedirginlik oldu.'],
  ['endişe','Belli bir konuda kötü bir sonuç çıkabileceğini düşünmek.','Dedesi telefonu açmayınca Kerem endişelendi, biraz sonra yeniden aradı.','Nehir, yağmur yüzünden serginin ertelenmesinden endişe ediyordu.'],
  ['kaygı','Kötü bir ihtimalin zihinde dönüp durması ve içini sıkıştırması.','Sunum haftaya olduğu hâlde Arda her gece aynı kaygıyla yatağa girdi.','Yeni okulda arkadaş bulamama kaygısı, Zeynep’in aklından bütün yaz çıkmadı.'],
  ['telaş','Yetişme ya da düzeltme derdiyle elin ayağın birbirine dolaşması.','Zil çaldığında Baran telaşla çantasını topladı, kalemliği sırada kaldı.','Misafirler erken gelince mutfakta bir telaş başladı.'],
  ['panik','Ani ve güçlü bir korkuyla ne yapacağını düşünememek.','Kalabalıkta kardeşini göremeyen Defne paniğe kapıldı, bir an hangi yöne gideceğini bilemedi.','Dosyanın silindiğini sanan Emir panikle bütün tuşlara bastı.']],
  f: ['Tedirginlikte neyin ters gideceği çoğu zaman belli değildir. Endişenin ise bir konusu vardır: sınav, hava, geciken biri.','Çok yakınlar, sözlükte biri ötekiyle açıklanır. Kaygı çoğu metinde daha uzun sürer ve içe daha çok yerleşir.','Kaygı içeride, sessizce sürebilir. Telaş dışarıdan görünür: hızlanan eller, yarım kalan işler. Kimi zaman derin bir kaygı, küçük bir telaştan ağır basar.','Telaşlı biri acele eder ama bir işin peşindedir. Panikte düşünmek zorlaşır, kişi bir an ne yapacağını bilemeyebilir.'],
  son: '“Kaygılıyım” yerine “biraz tedirginim” ya da “telaşlandım” dediğinde karşındaki seni daha iyi anlayabilir. Kaygı ağır gelirse güvendiğin bir yetişkinle konuşabilirsin.' },
  { id: 'ofke', ad: 'Öfke', k: 'ofke',d:['Öfke'],g:['#3a1c2e','#c06a4e'],s:[
  ['hoşnutsuzluk','Bir durumu beğenmemek, içten içe onaylamamak.','Maç saati değişince takımda bir hoşnutsuzluk oldu ama kimse bunu yüksek sesle söylemedi.','“Yine mi aynı oyun?” dedi Selin. Sesinde küçük bir hoşnutsuzluk vardı.'],
  ['sinirlenme','Canını sıkan bir şeye o anda tepki duymak.','Kalemin ucu üçüncü kez kırılınca Ozan sinirlendi, kalemi sıraya bıraktı.','Bağlantı durmadan kopunca Ece sinirlenip bilgisayarı kapattı.'],
  ['kızgınlık','Birine ya da bir olaya kızıp bunu içinde taşımak.','Kardeşi defterini izinsiz alınca Mert’in kızgınlığı akşama kadar sürdü.','Duru’nun sesinde kızgınlık vardı: “Bana da sorabilirdin.”'],
  ['öfke','Haksızlık ya da engellenme karşısında yükselen güçlü kızgınlık.','Suçun haksız yere arkadaşına yüklendiğini görünce Azra’nın içinde bir öfke kabardı.','Emek verdikleri pano yırtılınca sınıfta büyük bir öfke yükseldi.'],
  ['hiddet','Söze ve sese taşan, zor dizginlenen öfke.','Komşuları hiddetle pencereyi açtı, sesi bütün sokakta duyuldu.','Kaptan hiddetle ayağa kalktı, sonra bir an durup nefes aldı ve yerine oturdu.']],
  f: ['Hoşnutsuzluk çoğu zaman sessiz bir “beğenmedim” gibidir. Sinirlenmede içindeki gerilim o anda yükselir, sesine ya da hareketine yansıyabilir.','Sinirlenme bir anda parlayıp sönebilir. Kızgınlık genellikle birine ya da bir olaya yöneliktir ve daha uzun kalabilir. Sıraları cümleye bağlıdır.','Öfke sözcüğü çoğunlukla daha güçlü bir duyguyu, özellikle haksızlık karşısındakini anlatır.','Sözlükte ikisi eş anlamlı sayılacak kadar yakındır. Öfke içeride de kalabilir. Hiddet denince daha çok dışa taşan, sese yansıyan bir öfke akla gelir.'],
  son: '“Kızdım” demeden önce basamağına bakabilirsin: küçük bir hoşnutsuzluk mu, büyüyen bir öfke mi? Alt basamaklardayken konuşmak çoğu zaman daha kolaydır.' },
  { id: 'uzuntu', ad: 'Üzüntü', k: 'bag',d:['Üzüntü'],g:['#1d3448','#6d8ea3'],s:[
  ['burukluk','Güzel bir şeyin içine karışan ince üzüntü.','Takım kazandı ama sakatlanan arkadaşları sahada olmadığı için sevinçlerinde bir burukluk vardı.','Mezuniyet günü herkes gülüyordu, yine de Naz’ın içinde bir burukluk vardı.'],
  ['hüzün','Ağır ağır gelen, sessiz ve dalgın üzüntü.','Yazlığın kepenkleri kapanırken İpek’in içine bir hüzün çöktü.','Sonbaharın ilk yağmurunda boş bahçeye bakmak Can’a hüzün verdi.'],
  ['üzüntü','İstemediği bir olay karşısında insanın içinin sızlaması.','Gezinin iptal edildiğini duyunca Yağmur’un üzüntüsü sesine yansıdı.','Kırılan kupa annesinin hediyesiydi, Tuna bunu üzüntüyle anlattı.'],
  ['keder','Derin ve uzun süren üzüntü.','Köpeği öldükten sonra Umut’un kederi haftalarca sürdü, ablası her akşam yanında oturdu.','Eski evini bırakmak zorunda kalan ninenin kederi, anlattığı her anıda duyuluyordu.'],
  ['kahır','İnsanın taşımakta zorlandığı derin üzüntü ve acı.','Bahçesi yangında yok olan çiftçi, kahrından günlerce konuşmadı.','Mektupta tek bir satır vardı: “Köyden ayrılmanın kahrını kimseye anlatamadım.”']],
  f: ['Burukluk çoğu zaman bir sevincin yanına ilişir. Hüzün kendi başına da gelir, insanı durgunlaştırır. İkisi de sessizdir, sıraları kolayca değişebilir.','Hüznün belli bir nedeni olmayabilir; bir mevsim, bir ezgi yeter. Üzüntü çoğunlukla bir olaya bağlıdır. Derin bir hüzün, küçük bir üzüntüden ağır da olabilir.','Üzüntü küçük şeyler için de söylenir, büyük şeyler için de. Keder deyince daha derin ve uzun süren bir üzüntü anlaşılır.','Keder yıllarca sessizce taşınabilir. Kahır, insanı ezen, gücünü zorlayan bir acıyı anlatır. Çok yakınlar, anlatanın sesine göre yerleri değişebilir.'],
  son: 'Üzüntünün pek çok tonu var, hepsine hemen bir ad bulman da gerekmiyor. Ağır gelen bir üzüntüyü tek başına taşımak zorunda değilsin, güvendiğin bir yetişkinle konuşabilirsin.' },
  { id: 'sevinc', ad: 'Sevinç', k: 'umut',d:['Sevinç'],g:['#1d5b86','#8fb9c4'],s:[
  ['hoşnutluk','Olan bitenden memnun olmak.','Sırasını pencere yanına taşıyan Esra hoşnutlukla dışarı baktı.','Çorba tam istediği gibi olmuştu, dedesi hoşnutluğunu başını sallayarak belli etti.'],
  ['keyif','Yaptığı şeyin tadını çıkaran, rahat sevinç.','Burak, yağmurun sesini dinleyerek keyifle kitabını okudu.','Cumartesi kahvaltısı uzadıkça uzadı, herkesin keyfi yerindeydi.'],
  ['neşe','Gülüşe, sese ve harekete yansıyan iç açıklığı.','Asya eve neşeyle girdi, ayakkabılarını çıkarırken şarkı mırıldanıyordu.','Kuzenler gelince evin neşesi yerine geldi.'],
  ['sevinç','İstenen bir şey gerçekleşince duyulan güçlü mutluluk.','Listede adını gören Yiğit sevinçle arkadaşına sarıldı.','Kayıp kedi bulununca bütün apartman sevinç içinde kaldı.'],
  ['coşku','İçine sığmayan, çevreye yayılan büyük sevinç.','Son sayıyla birlikte tribün coşkuyla ayağa fırladı.','Bayram sabahı çocukların coşkusu sokağın öbür ucundan duyuluyordu.']],
  f: ['Hoşnutluk “böyle iyi” demeye benzer. Keyifte bir de tadını çıkarma vardır. İkisi de dingin duygulardır, hangisinin ağır bastığı kişiye göre değişir.','Keyif sessizce, insanın kendi içinde de yaşanır. Neşe çoğu zaman dışarıdan fark edilir: şaka, şarkı, kıpırtı.','Neşe bir neden olmadan da gelebilir, bütün güne yayılabilir. Sevinç çoğunlukla bir habere ya da olaya bağlıdır ve birden yükselir.','Sevinç tek başına, usulca da yaşanır. Coşkuda duygu kabına sığmaz, insanı harekete geçirir ve kalabalıkta kolayca yayılır.'],
  son: 'Sevincin sessizi de var, sokağa taşanı da. Bugün küçük bir hoşnutluk yakaladıysan onu da adıyla anabilirsin.' },
  { id: 'hayret', ad: 'Hayret', k: 'kesif',d:['Hayret'],g:['#1b1f4b','#6f68ac'],s:[
  ['yadırgama','Alışık olmadığın bir şeyi garip bulmak.','Taşındıkları evin sessizliğini Melis ilk gece yadırgadı.','Öğretmenini markette görünce Eren önce biraz yadırgadı, sonra selam verdi.'],
  ['şaşkınlık','Beklemediğin bir şeyle karşılaşınca ne diyeceğini kestirememek.','Kapıda dayısını gören Pelin’in şaşkınlığı birkaç saniye sürdü.','Öykünün sonunda sandığın boş çıkması sınıfta bir şaşkınlık yarattı.'],
  ['hayret','Olağan dışı bir şeye “Nasıl olur?” diyerek bakmak.','Doruk, kardeşinin tek başına kurduğu köprüye hayretle baktı.','Kuru toprağın ortasında açan çiçeği görünce gezgin hayret etti.'],
  ['afallama','Şaşkınlıktan ne yapacağını bilememek.','Adı birinci diye okununca Sude afalladı, bir an yerinden kalkamadı.','Topun kendi kalesine gittiğini gören kaleci afalladı.'],
  ['donakalma','Şaşkınlıktan kıpırdayamadan kalmak.','Perde beklenmedik anda açılınca Berk sahnenin ortasında donakaldı.','Ormanda karşısına geyik çıkınca Lale donakaldı, geyik de ona bakıyordu.']],
  f: ['Yadırgama hafif bir “alışık değilim” duygusudur, uzun da sürebilir. Şaşkınlık beklenmedik bir anda gelir ve genellikle daha belirgindir.','Sözlükte hayret de bir tür şaşkınlıktır. Hayrette çoğu zaman olağan dışı bulma, bazen de hayran kalma vardır. Yerleri cümleye göre değişebilir.','Hayret eden kişi bakar, sorar, düşünür. Afallayan kişi ise bir an ne yapacağını, ne diyeceğini bulamaz.','Afallama bir bocalama anıdır. Donakalmada beden de durur. İkisi de çok kısa sürebilir ve arka arkaya gelebilir.'],
  son: 'Yadırgamadan donakalmaya pek çok durak gördün. Okuduğun bir öyküde “şaşırdı” yazan yere bunlardan birini koyup cümlenin nasıl değiştiğine bakabilirsin.' },
  { id: 'utanc', ad: 'Utanç', k: 'kendilik',d:['Utanç'],g:['#3d2a50','#b9788a'],s:[
  ['çekinme','Nasıl karşılanacağını bilemeyip bir adım geride durmak.','Havva sorunun yanıtını biliyordu ama parmak kaldırmaya çekindi.','Yeni komşularının kapısını tek başına çalmaya çekinen Kuzey, keki annesiyle götürdü.'],
  ['mahcubiyet','Küçük bir aksilik ya da fazla ilgi yüzünden sıkılmak.','Ödünç aldığı kitabı geç getiren İrem mahcubiyetle özür diledi.','Herkes onu alkışlayınca Hasan’ın yüzüne tatlı bir mahcubiyet yerleşti.'],
  ['utanç','Başkalarının seni nasıl gördüğünü düşünüp göz önünde olmak istememek.','Şakasının arkadaşını üzdüğünü anlayan Ege, utancından başını kaldıramadı.','Provada repliğini karıştırdığı için duyduğu utanç, Beren’in aklından bütün gün çıkmadı.'],
  ['yerin dibine girme','Çok utanıp o an ortadan kaybolmak istemek.','Mikrofonun açık kaldığını fark edince Kemal yerin dibine girdi.','Arkadaşı sanıp hiç tanımadığı birine el sallayan Derya yerin dibine girdi.']],
  f: ['Çekinme çoğunlukla bir şeyi yapmadan önce gelir: “Sorsam mı?” Mahcubiyet genellikle olaydan sonra belirir. Biri önce, biri sonra geldiği için sıraları tartışılabilir.','Mahcubiyet daha hafiftir, bir özür ya da bir gülümsemeyle dağılabilir. Utanç insanı daha çok içine kapatır ve daha uzun kalabilir.','Bu deyim utancın en yoğun anını anlatır. O an uzun sürmeyebilir: yerin dibine giren kişi akşam olayı gülerek anlatabilir.'],
  son: 'Herkes zaman zaman mahcup olur ya da utanır. Hangi basamakta olduğunu söyleyebilmek, bu duyguyu biriyle paylaşmayı kolaylaştırabilir.' },
  { id: 'ozlem', ad: 'Özlem', k: 'bag',d:['Özlem'],g:['#12263f','#4a7891'],s:[
  ['aklına düşme','Birini ya da bir yeri birdenbire hatırlamak.','Sokakta mısır kokusu duyunca Zehra’nın aklına eski mahallesi düştü.','Radyoda o türkü çalınca Onur’un aklına halası düştü.'],
  ['eksikliğini duyma','Yanında olmayanın bıraktığı boşluğu fark etmek.','Masada bir sandalye boştu, herkes ağabeyinin eksikliğini duyuyordu.','Turnuvada Mina’nın eksikliğini en çok kaleci duydu.'],
  ['özlem','Uzakta olanı yeniden görmek istemek.','Başka şehre taşınan arkadaşına duyduğu özlemle Nil uzun bir mektup yazdı.','Defterin arasından çıkan fotoğraf, Arın’ın içinde köye karşı bir özlem uyandırdı.'],
  ['hasret','Uzun süren ayrılığın büyüttüğü özlem.','Babaları aylardır gemideydi, evde hasretle dönüş gününü bekliyorlardı.','Yıllar sonra köyüne dönen dede, çeşmeden hasretle su içti.'],
  ['burnunda tütme','Çok özlemek, yokluğunu her an duymak.','Yurtta kalan Selim’in burnunda evlerinin balkonu tütüyordu.','Kış uzadıkça ninesinin bahçesi Ada’nın burnunda tüttü.']],
  f: ['Aklına düşen şey gelip geçebilir, hatta seni gülümsetebilir. Eksikliğini duymakta ise bir boşluk vardır, “Keşke burada olsa” dedirtir.','Eksiklik çoğu zaman onsuz kalınan bir anda fark edilir. Özlemde yeniden kavuşma isteği öne çıkar. İkisi birlikte de yaşanır.','Sözlükte hasret ile özlem birbirini karşılar. Hasret genellikle daha uzun ayrılıklar için söylenir, bu yüzden kulağa daha ağır gelebilir.','Hasret uzun sürer. Burnunda tütmek ise özlemin yoğunluğunu anlatır, iki günlük ayrılıkta bile söylenebilir. Hangisinin üstte duracağını cümle belirler.'],
  son: 'Bu merdivenin her basamağında sevilen bir şeyin izi var. Aklına kim ya da neresi düştüyse ona bir iki satır yazmak da bir yol.' },
  { id: 'merak', ad: 'Merak', k: 'kesif',d:['Merak'],g:['#0f3b3c','#5d9a83'],s:[
  ['ilgi','Dikkatini isteyerek bir şeye yöneltmek.','Taylan, öğretmeninin getirdiği renkli taşlara ilgiyle baktı.','Kuş gözlemi Sena’nın ilgisini çekti, broşürü çantasına koydu.'],
  ['merak','Bilmediğin bir şeyi öğrenmek, anlamak istemek.','İçinde ne olduğunu merak eden Poyraz, kutuyu hafifçe salladı.','Harita son sayfada yarım kalıyordu. Işıl merakla öbür defteri açtı.'],
  ['aklına takılma','Bir sorunun zihninden çıkmaması.','“Gölgenin rengi var mı?” sorusu bütün akşam Rüya’nın aklına takıldı.','Çeşmenin üstündeki eski tarih Alp’in aklına takıldı, ertesi gün kütüphaneye gitti.'],
  ['meraktan çatlama','Çok merak edip beklemekte zorlanmak.','Sonuç zarfı masada duruyordu, Ceren meraktan çatlıyordu.','“Bir haberim var ama yarın söylerim,” dedi Cem. Deniz meraktan çatladı.']],
  f: ['İlgi bir şeye yaklaşmak, ona zaman ayırmaktır. Merakta bir soru vardır ve yanıtını ister. Bir konuya duyulan ilgi yıllarca da sürebilir.','Merak yanıtı bulunca dinebilir ya da unutulabilir. Aklına takılan soru ise sen başka işle uğraşırken de geri gelir.','Aklına takılan şey günlerce, usulca sürebilir. Meraktan çatlarken beklemek zorlaşır, yanıtı hemen istersin. Biri uzun, öteki yoğundur.'],
  son: 'Küçük bir ilgi bazen uzun bir merakın ilk basamağıdır. Bugünlerde aklına takılan bir soru varsa onu da defterine yazabilirsin.' },
  { id: 'kiskanc', ad: 'Kıskançlık', k: 'kendilik',d:['Kıskançlık','Hayranlık'],g:['#22344c','#7f9a86'],s:[
  ['imrenme','Başkasında gördüğün güzel bir şeyi kendin için de istemek.','Lara, arkadaşının rahatça yüzdüğünü görünce imrendi, o yaz kursa yazıldı.','Vitrindeki bisiklete imrenerek bakan Tolga, harçlığını biriktirmeye başladı.'],
  ['gıpta','Birinin başardığına ya da sahip olduğuna, ona kötülük istemeden özenmek.','Sınıf, Elçin’in sakin sunumunu gıptayla izledi.','“Sabrına gıpta ediyorum,” dedi teyzesi, Bora’nın maketine bakarken.'],
  ['kıskançlık','Başkasında olanın sende olmamasına ya da sevdiğin birinin ilgisini paylaşmaya içerlemek.','Yakın arkadaşı teneffüste başkasıyla oynayınca Miray’ın içinde bir kıskançlık kıpırdadı.','Kardeşine alınan hediyeyi görünce Kaan kıskançlığını saklayamadı, odasına gitti.'],
  ['çekememe','Başkasının iyi bir şeye kavuşmasına katlanamamak.','Öyküdeki tüccar, komşusunun dükkânı dolunca bunu çekemedi, günlerce selam vermedi.','Eski kaptan, yeni kaptanın alkışlanmasını bir süre çekemedi, sonra gidip elini sıktı.']],
  f: ['İkisi de “bende de olsa” demeye benzer ve çok yakındır. İmrenme çoğu zaman bir şeye, gıpta ise daha çok birinin başarısına ya da özelliğine duyulur. Sıraları cümleye göre değişebilir.','Gıptada karşındakinin iyiliğine bir itiraz yoktur, içine hayranlık da karışabilir. Kıskançlıkta ise içerleme vardır, insanın içi sıkışır.','Kıskanan kişi çoğu zaman “Bende neden yok?” diye düşünür. Çekememede karşıdakinin sevinci bile ağır gelir. Kıskançlık da çok yoğun yaşanabilir, bu yüzden yerleri tartışılabilir.'],
  son: 'İmrenmek ya da kıskanmak herkesin başına gelir, bu seni kötü biri yapmaz. Duygunun adını koymak, onunla ne yapacağına karar vermeyi kolaylaştırabilir.' }
];
var UFUK = '<svg class="dm-ufuk" stroke-linecap="round" viewBox="0 0 900 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M330 40v0M420 96v0M520 30v0M610 70v0M700 26v0M250 150v0M830 60v0" stroke="#fdf1cf" stroke-width="4" opacity=".85"/><path d="M-10 330q60-34 130-14t140-8 160 10v150H-10z" fill="#0e2433" opacity=".28"/><path d="M-10 384q90-30 190-8t240-6v100H-10z" fill="#0e2433" opacity=".3"/></svg>';
function karistir(n) { var d = [], i, j, t; for (i = 0; i < n; i++) d.push(i); do { for (i = n - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = d[i]; d[i] = d[j]; d[j] = t; } } while (d.every(function (x, q) { return x === q; })); return d; }

DO.atolye.ekle({
  id: 'duygu-merdiveni', ad: 'Duygu Merdiveni', oda: 'adlandir', ikon: 'chart-no-axes-column-increasing', sure: '3 dk', sira: 1, kapak: KAPAK,
  ozet: 'Yakın sözcükleri hafiften güçlüye diz, kediyle basamakları gez.',
  kur: function (kok, a) {
  var el = a.el, kayit = a.yukle({}) || {}, ara = {}, L, n, yer, havuz, sec, mod, simdi, ornek, yakin = null, basD = [], tasD = [];
  if (typeof kayit !== 'object' || Array.isArray(kayit)) kayit = {};
  var ilk = M.filter(function (m) { return !kayit[m.id]; })[0] || M[Math.floor(Math.random() * M.length)];

  function kaydir(e) { e.scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' }); }
  function tak(b, s, v) { b.classList.toggle(s, v); }
  function dug(sinif, ic, f) { return el('button', { type: 'button', class: 'dugme ' + sinif, onclick: f }, ic); }
  var secici = el('fieldset', { class: 'dm-secici' }, [el('legend', { class: 'gizli-metin' }, 'Merdiven seç'), el('div', { class: 'dm-serit' }, M.map(function (m) {
    return el('label', { 'data-kume': m.k, 'data-m': m.id }, [el('input', { type: 'radio', name: 'dm-m', value: m.id, checked: m === ilk, onchange: function () { kur(m); } }), el('span', {}, [el('i', { class: 'nokta', 'aria-hidden': 'true' }), m.ad])]);
  }))]);
  var gok = el('div', { class: 'dm-gok' }), durum = el('p', { class: 'dm-durum', role: 'status' }), taslar = el('div', { class: 'dm-taslar', role: 'group', 'aria-label': 'Dizilecek sözcükler' });
  var gez = dug('dm-gez', [a.ikon('footprints'), 'Merdiveni gez'], basla);
  var degis = dug('dm-koyu', [a.ikon('arrow-up-down'), 'Sırayı değiştir'], function () { diz(); basD[0].focus(); });
  var sahne = el('div', { class: 'dm-sahne' }, [gok, el('div', { class: 'dm-yer' }, [durum, taslar, gez, degis])]);
  var P = { no: el('p', { class: 'kucuk soluk' }), ad: el('h3', { tabindex: '-1' }), oz: el('p', {}), orn: el('p', { class: 'dm-ornek' }), fAd: el('h4', {}), fSoz: el('p', {}), fEk: el('strong') };
  var baska = dug('sade dm-baska', [a.ikon('refresh-cw'), 'Başka bir örnek'], function () { ornek = 3 - ornek; P.orn.textContent = L.s[yer[simdi]][1 + ornek]; });
  var takas = dug('ikincil', [a.ikon('arrow-up-down'), 'İkisinin yerini değiştir'], function () { var t = yer[simdi]; yer[simdi] = yer[simdi + 1]; yer[simdi + 1] = t; bitisSil(); goster(simdi); P.ad.focus({ preventScroll: true }); });
  var fark = el('div', { class: 'dm-fark' }, [P.fAd, P.fSoz, P.fEk, takas]);
  var alan = el('textarea', { class: 'alan', id: 'dm-cumle', rows: '2', maxlength: '240' }), gecen = el('p', { class: 'kucuk soluk' });
  var yakinD = el('div', { class: 'dm-serit dm-yakin' }), yakinK = el('fieldset', { class: 'dm-secici' }, [el('legend', {}, 'Bugünlerde sana en yakın basamak hangisi? Seçmek zorunda değilsin.'), yakinD]);
  var kendi = el('div', { class: 'dm-kendi' }, [yakinK, el('label', { for: 'dm-cumle' }, 'İstersen bu merdivenden bir sözcük seç, onunla kendi cümleni kur.'), alan, gecen]);
  var geri = dug('ikincil', [a.ikon('arrow-down'), 'İn'], function () { goster(simdi - 1); });
  var ileri = dug('', [], function () { if (simdi < n - 1) goster(simdi + 1); else tamam(); });
  var yaprak = el('section', { class: 'dm-yaprak', 'aria-label': 'Basamağın sözcüğü' }, [P.no, P.ad, P.oz, P.orn, baska, fark, kendi, el('div', { class: 'at-dugmeler dm-gezinme' }, [geri, ileri])]);
  var masa = el('div', { class: 'dm-masa' }, [sahne, yaprak]);
  kok.append(el('p', { class: 'giris' }, 'Hafif sözcüğü alta, güçlü olanı üste koy. Herkesin sırası farklı olabilir.'), secici, masa);
  a.guvenli(alan);

  function basamakResmi(i) { var o = i / (n - 1), d = dalga(0, 33, 2 + o * 7, 900, 30 - o * 9), ek = [150 + i * 37 % 90, 330 + i * 61 % 120, 560 + i * 47 % 110, 770]; return '<svg class="dm-tas" stroke-linecap="round" viewBox="0 0 900 62" preserveAspectRatio="xMinYMid slice"><path d="' + ek.map(function (x) { return 'M' + x + ' 10v52'; }).join('') + '" stroke="#a8976f" stroke-width="2"/><path d="' + d + '" fill="none" stroke="#8a5a2b" stroke-width="2.6"/></svg>'; }
  function kur(m) {
    if (L) ara[L.id] = { yer: yer, havuz: havuz };
    alan.value = ''; yakin = null; L = m; n = m.s.length; var h = ara[m.id]; yer = h ? h.yer : m.s.map(function () { return null; }); havuz = h ? h.havuz : karistir(n);
    kok.dataset.kume = m.k; sahne.setAttribute('style', '--n:' + n + ';--g1:' + m.g[0] + ';--g2:' + m.g[1]);
    gok.innerHTML = UFUK + '<svg class="dm-resim" stroke-linecap="round" viewBox="0 0 140 110" aria-hidden="true">' + RESIM[m.id] + '</svg><span class="dm-bayrak" aria-hidden="true"><span>en güçlü</span></span>';
    basD = m.s.map(function (x, i) { var b = el('button', { type: 'button', class: 'dm-bas', style: '--i:' + i, 'data-i': i, onclick: function (e) { dokunBas(i, e.detail === 0); }, onkeydown: function (e) { var y = { ArrowUp: i + 1, ArrowRight: i + 1, ArrowDown: i - 1, ArrowLeft: i - 1 }[e.key]; if (y == null || !basD[y]) return; e.preventDefault(); basD[y].focus(); } }); b.innerHTML = basamakResmi(i); b.append(el('span', { class: 'dm-soz' })); if (!i) b.append(' ', el('small', { 'aria-hidden': 'true' }, 'en hafif')); surukle(b, function () { return mod === 'diz' ? yer[i] : null; }, true); return b; });
    gok.append.apply(gok, basD);
    var k = el('span', { class: 'dm-kedi', 'aria-hidden': 'true' }); k.innerHTML = '<svg viewBox="0 0 64 64" stroke-linecap="round">' + KEDI + '</svg>'; gok.append(k);
    tasD = []; havuz.forEach(function (w) { var b = el('button', { type: 'button', class: 'dm-soz-tas', 'data-w': w, onclick: function (e) { dokunTas(w, e.detail === 0); } }, m.s[w][0]); surukle(b, function () { return w; }); tasD[w] = b; });
    taslar.replaceChildren.apply(taslar, havuz.map(function (w) { return tasD[w]; }));
    kedi(0); isaretle(); diz();
    var et = secici.querySelector('[data-m=' + m.id + ']'), s = secici.querySelector('.dm-serit'); et.querySelector('input').checked = true; s.scrollLeft = et.offsetLeft - (s.clientWidth - et.offsetWidth) / 2;
  }
  function isaretle() { M.forEach(function (m) { var s = secici.querySelector('[data-m=' + m.id + '] span'); if (kayit[m.id] && !s.querySelector('.ikon')) s.append(a.ikon('footprints'), el('span', { class: 'gizli-metin' }, ', gezdin')); }); }
  function kedi(i) { var k = gok.querySelector('.dm-kedi'); if (k.style.getPropertyValue('--i') === String(i)) return; k.style.setProperty('--i', i); if (!a.sakin) { k.classList.remove('dm-zipla'); void k.offsetWidth; k.classList.add('dm-zipla'); } }

  function bitisSil() { var e = kok.querySelector('.at-bitis'); if (e) e.remove(); }
  function diz() { bitisSil(); mod = 'diz'; sec = null; masa.classList.remove('dm-geziyor'); ciz(); soyle(); }
  function sirasi(i) { return (i + 1) + '. basamak' + (i ? i === n - 1 ? ', en güçlü' : '' : ', en hafif'); }
  function kalan() { return yer.filter(function (w) { return w == null; }).length; }
  function dolu() { return yer.every(function (w) { return w != null; }); }
  function soyle(m) { durum.textContent = m || (dolu() ? 'Hepsi yerinde. İstersen iki sözcüğü sırayla seçip yerlerini değiştir.' : 'Bir sözcük seç, anlamını oku, sonra bir basamağa yerleştir.'); }
  function ciz() {
    basD.forEach(function (b, i) {
    var w = yer[i], s = b.querySelector('.dm-soz'), ad = w == null ? (i + 1) + '. basamak' : L.s[w][0]; s.textContent = ad; tak(b, 'dm-bos', w == null); tak(b, 'dm-secili', w != null && w === sec); tak(b, 'dm-hedef', sec != null && w !== sec);
    var su = mod === 'gez' && i === simdi; tak(b, 'dm-simdi', su); if (su) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    b.setAttribute('aria-label', w == null ? sirasi(i) + ': boş' : ad + (i ? ', ' : ', en hafif, ') + (i + 1) + '. basamak' + (i && i === n - 1 ? ', en güçlü' : '') + (w === sec ? ', seçili' : ''));
    });
    tasD.forEach(function (b, w) { b.hidden = yer.indexOf(w) >= 0; b.setAttribute('aria-pressed', String(sec === w)); });
    taslar.hidden = dolu(); gez.hidden = mod !== 'diz' || !dolu(); degis.hidden = mod !== 'gez'; yaprak.hidden = mod !== 'gez';
  }
  function sececek(w) { sec = w; ciz(); soyle(w == null ? '' : DO.buyuk(L.s[w][0]) + ': ' + L.s[w][1]); }
  function dokunTas(w, klavye) { if (sec === w) { sececek(null); return; } sececek(w); if (klavye) { var b = yer.indexOf(null); if (b >= 0) basD[b].focus(); } }
  function dokunBas(i, klavye) {
    if (mod === 'gez') { goster(i); return; }
    if (sec == null) { if (yer[i] != null) sececek(yer[i]); else soyle('Burası boş. Önce aşağıdan bir sözcük seç.'); return; }
    koy(sec, i, klavye);
  }
  function koy(w, i, klavye) {
    var e = yer.indexOf(w), es = yer[i]; if (e !== i) { yer[i] = w; if (e >= 0) yer[e] = es; a.nota(262 * Math.pow(2, [0, 2, 4, 7, 9][i] / 12), .7, { tur: 'triangle', guc: .07 }); } sec = null; kedi(i); ciz();
    soyle(e === i || dolu() ? '' : DO.buyuk(L.s[w][0]) + ' ' + (i + 1) + '. basamakta. ' + (kalan() > 1 ? kalan() + ' sözcük kaldı.' : 'Son sözcüğü de yerleştir.'));
    if (klavye) { var s = havuz.filter(function (x) { return yer.indexOf(x) < 0; })[0]; if (s != null) tasD[s].focus(); else gez.focus(); }
  }
  // Sürükleme
  function surukle(b, hangi, fare) {
    var x0, y0, g = null, w = null, id = null;
    function hedef(e) { var h = document.elementFromPoint(e.clientX, e.clientY); h = h && h.closest('.dm-bas'); return h && gok.contains(h) ? +h.dataset.i : null; }
    function isik(i) { basD.forEach(function (q, j) { tak(q, 'dm-ustunde', j === i); }); }
    function bit() { if (g) g.remove(); g = null; id = null; isik(null); b.classList.remove('dm-tasiniyor'); }
    b.addEventListener('pointerdown', function (e) { if (e.button || (fare && e.pointerType !== 'mouse')) return; w = hangi(); if (w == null) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; b.setPointerCapture(id); });
    b.addEventListener('pointermove', function (e) {
    if (e.pointerId !== id) return;
    if (!g) { if (Math.hypot(e.clientX - x0, e.clientY - y0) < 7) return; sececek(w); g = el('span', { class: 'dm-soz-tas dm-hayalet', 'aria-hidden': 'true' }, L.s[w][0]); kok.append(g); b.classList.add('dm-tasiniyor'); }
    g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px'; isik(hedef(e));
    });
    b.addEventListener('pointerup', function (e) { if (e.pointerId !== id) return; if (!g) { id = null; return; } var h = hedef(e); bit(); b.addEventListener('click', dur, { capture: true, once: true }); a.sonra(function () { b.removeEventListener('click', dur, true); }, 60); if (h != null) koy(w, h); else sececek(null); });
    b.addEventListener('pointercancel', bit); a.kapaninca(bit);
    function dur(e) { e.stopImmediatePropagation(); e.preventDefault(); }
  }

  function basla() { mod = 'gez'; sec = null; masa.classList.add('dm-geziyor'); goster(0); P.ad.focus({ preventScroll: true }); kaydir(masa); }
  function goster(i) {
    if (simdi !== i || !ornek) ornek = 1 + Math.floor(Math.random() * 2); simdi = i; var x = L.s[yer[i]], son = i === n - 1; ciz(); kedi(i);
    durum.textContent = (i + 1) + '. basamak, ' + x[0] + '. Basamaklara dokunarak da gezebilirsin.';
    P.no.textContent = sirasi(i); P.ad.textContent = DO.buyuk(x[0]); P.oz.textContent = x[1]; P.orn.textContent = x[1 + ornek];
    fark.hidden = son; kendi.hidden = !son; if (son) yakinCiz(); var od = document.activeElement === geri; geri.disabled = !i; if (od && !i) ileri.focus({ preventScroll: true }); ileri.replaceChildren(son ? a.ikon('check') : a.ikon('arrow-up'), son ? 'Gezintiyi bitir' : 'Bir basamak çık');
    if (!son) farkYaz(yer[i], yer[i + 1]);
    var g = kayit[L.id], ayni = Array.isArray(g) && g.length === n && g.join() !== yer.join(); gecen.hidden = !ayni; if (ayni) gecen.textContent = 'Geçen sefer şöyle dizmiştin: ' + g.map(function (w) { return (L.s[w] || [''])[0]; }).join(', ') + '.';
  }
  function yakinCiz() {
    yakinD.replaceChildren.apply(yakinD, yer.concat(-1).map(function (w) { var yok = w < 0;
      return el('label', {}, [el('input', { type: 'radio', name: 'dm-y', checked: yok ? yakin == null : yakin === w, onchange: function () { yakin = yok ? null : w; } }), el('span', {}, yok ? 'Şimdilik hiçbiri' : L.s[w][0])]); }));
  }
  function farkYaz(p, q) {
    var x = L.s[p], y = L.s[q], d = q - p, ek = '';
    P.fAd.textContent = 'Bir üstte: ' + y[0];
    P.fSoz.textContent = Math.abs(d) === 1 ? L.f[Math.min(p, q)] : y[1];
    if (d === -1) ek = 'Sen “' + y[0] + '” sözcüğünü daha güçlü duydun. Bu da olur, ikisi yakın komşu.';
    else if (d < -1) ek = 'Tanımlardaki ipuçları “' + x[0] + '” sözcüğünün daha güçlü olabileceğini düşündürüyor. Aklındaki cümle farklıysa sıran kalabilir.';
    else if (d > 1) ek = 'Bu iki basamağın arası biraz açık. Merdivendeki başka bir sözcük de araya girebilir.';
    P.fEk.textContent = ek; takas.hidden = d > 0;
  }
  function tamam() {
    kayit[L.id] = yer.slice(); a.kaydet(kayit); isaretle(); var sira = yer.map(function (w) { return L.s[w][0]; }).join(', '), c = alan.value.trim();
    var ayri = yer.filter(function (w, i) { return w !== i; }).length, y = yakin == null ? '' : L.s[yakin][0];
    var kiyas = ayri ? ayri + ' sözcüğü tanımlardaki ipuçlarından farklı bir basamağa koydun. Bu yanlış değil, aklındaki cümleye göre sıra değişir.' : 'Sıran tanımlardaki ipuçlarıyla aynı yönde.';
    var b = a.bitir({ baslik: 'Merdivenin tepesindesin', metin: 'Senin sıran, hafiften güçlüye: ' + sira + '. ' + kiyas + (y ? ' Bugünlerde sana en yakın basamak: ' + y + '.' : ''), duygular: L.d, not: L.ad + ' merdivenim, hafiften güçlüye: ' + sira + '.' + (y ? ' Bana en yakın basamak: ' + y + '.' : '') + (c ? ' Cümlem: ' + c : '') });
    b.querySelector('p').after(el('p', {}, L.son));
    var s = M[(M.indexOf(L) + 1) % M.length], sat = b.querySelectorAll('.at-dugmeler');
    sat[sat.length - 1].prepend(dug('ikincil', [a.ikon('arrow-right'), 'Sıradaki merdiven: ' + s.ad], function () { kur(s); kok.querySelector('.dm-serit input:checked').focus({ preventScroll: true }); kaydir(secici); }));
  }
  kur(ilk);
  }
});
