// SÖZCÜKTEN ŞİİR — tahta harflerle akrostiş, mıknatıs sözcüklerle buzdolabı şiiri, sonunda resimli sayfa.
var KALIP = ['<path d="M72.5 24c7 4 7 12 0 16c-7-4-7-12 0-16z" fill="#1f6b52"/>', '<path d="M74.5 56c4 6 6.5 8.5 6.5 11.5a6.5 6.5 0 0 1-13 0c0-3 2.5-5.5 6.5-11.5z" fill="#2b5f8c"/>', '<path d="M76.5 88.5l2.7 5.8 6.3.7-4.7 4.2 1.3 6.2-5.6-3.2-5.6 3.2 1.3-6.2-4.7-4.2 6.3-.7z" fill="#a8432a"/>', '<path d="M83 122a8.5 8.5 0 1 0 2 14a10 10 0 0 1-2-14z" fill="#6b3f75"/>'];
var KAPAK = '<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#5b3b26"/><g stroke="#4a2f1d" stroke-width="2" fill="none"><path d="M0 34h320M0 82h320M0 130h320"/></g>' +
  '<path d="M60 18l128-7 9 154-128 7z" fill="#3f2817" opacity=".55"/><path d="M56 14l128-7 9 154-128 7z" fill="#fbf4e3"/><g stroke="#d9cdb0" stroke-width="1.4"><path d="M92 43l84-4.6M94 76l84-4.6M96 109l84-4.6M98 142l84-4.6"/></g>' +
  '<g fill="none" stroke="#33413f" stroke-width="3" stroke-linecap="round"><path d="M96 36q6-8 11-1t11-1 11-1 11-1 10-2"/><path d="M98 69q7-9 12-1t12-1 12-1 9-1 10-1 9-1"/><path d="M100 102q6-8 11-1t11-1 9-1"/><path d="M102 135q6-9 12-1t12-1 10-1 10-1 8-1"/></g>' +
  KALIP.map(function (k, i) { var x = 59 + i * 2, y = 19 + i * 33; return '<g transform="rotate(-3 ' + (x + 13) + ' ' + (y + 15) + ')"><rect x="' + x + '" y="' + (y + 2) + '" width="27" height="27" rx="3" fill="#a96f3c"/><rect x="' + x + '" y="' + y + '" width="27" height="25" rx="3" fill="#dba765"/>' + k + '</g>'; }).join('') +
  '<g transform="translate(214 16)"><rect x="3" y="4" width="92" height="180" rx="12" fill="#3f2817" opacity=".5"/><rect width="92" height="180" rx="12" fill="#bcd8cd"/><path d="M0 44h92" stroke="#8fb3a5" stroke-width="3"/><rect x="8" y="16" width="6" height="20" rx="3" fill="#eef3f0" stroke="#7f9f93"/><rect x="8" y="54" width="6" height="44" rx="3" fill="#eef3f0" stroke="#7f9f93"/><path d="M44 28h30l-6 9H50z" fill="#fdfaf2"/><path d="M59 10v18H47z" fill="#e8693b"/><g fill="#fffdf6" stroke="#9db5ab"><rect x="24" y="60" width="26" height="14" rx="2" transform="rotate(-4 37 67)"/><rect x="54" y="59" width="30" height="14" rx="2" transform="rotate(3 69 66)"/><rect x="26" y="84" width="38" height="14" rx="2" transform="rotate(2 45 91)"/><rect x="24" y="109" width="20" height="14" rx="2"/><rect x="48" y="108" width="34" height="14" rx="2" transform="rotate(-4 65 115)"/></g><g stroke="#33413f" stroke-width="2.6" stroke-linecap="round"><path d="M29 68l15-1M60 66l18 1M32 91l26 1M29 116h10M54 116l22-2"/></g></g>' +
  '<g transform="translate(150 150) rotate(-24)"><path d="M0 0h72v11H0z" fill="#e9a72f"/><path d="M0 3.7h72v3.6H0z" fill="#f6c763"/><path d="M0 0l-15 5.5L0 11z" fill="#f1dcb5"/><path d="M-10 3.7l-5 1.8 5 1.8z" fill="#2b2620"/><path d="M72 0h7v11h-7z" fill="#b9c4c0"/><path d="M79 0h6q4 5.5 0 11h-6z" fill="#d9705c"/></g></svg>';

// Her duygu için: h = akrostiş harfleri (yazılmazsa adın kendisi), o = örnek dizeler, m = o duyguya yakışan mıknatıslar
var SOZLER = {
  'Kaygı': { o: 'Kapıda durmuşum, elim kolda|Aklım benden önce girmiş içeri|Ya olmazsa diyor durmadan|Gözüm saatte, saat yerinde|Islık çalsam belki biri eşlik eder', m: 'kaygı,düğüm,diken,gölge,~ya olmazsa,~kıpır kıpır,!bekle/bekler,!çarp/çarpar' },
  'Tedirginlik': { o: 'Tanımadığım bir koridor|Ekmeğimi bile yavaş yiyorum|Dinliyorum, kim nasıl gülüyor|İsmimi soracaklar birazdan|Rafta boş bir yer var mı bana|Gözlerim çıkışı ezberledi|İki adım ileri, bir adım geri|Neyse ki cam kenarı boş|Liman gibi bir sıra buldum|İçimdeki düğüm hâlâ orada|Kendi ipini arıyor usulca', m: 'tedirginlik,eşik/eşiğ,fısıltı,gıcırtı,~belirsiz,~temkinli,!kımılda/kımıldar,!dinle/dinler' },
  'Kararsızlık': { o: 'Kırmızı mı giysem, mavi mi|Adımım havada kaldı|Rüzgâr iki yandan esiyor|Ağacın iki dalı var, ikisi de güzel|Rahat edemiyorum hiçbirinde|Sorsam herkes başka şey söyler|Irmak bile burada çatallanıyor|Zar atsam zara inanmam|Listeler yaptım, listeler yırttım|Işıklar yandı, hâlâ düşünüyorum|Kalem elimde bekliyor', m: 'kararsızlık,kavşak/kavşağ,terazi,sarkaç/sarkac,~ya da,~hangisi,!düşün/düşünür,!sallan/sallanır' },
  'Öfke': { o: 'Önce kulaklarım ısındı|Fırtına kapıyı itti|Kelimeler sıraya girmedi|Ellerimi cebime koydum, bekledim', m: 'öfke,kıvılcım,fırtına,volkan,haksızlık,~artık,!gürle/gürler,!yan/yanar' },
  'Yalnızlık': { o: 'Yan yana on sandalye, biri benim|Adımı söyleyen yok bugün|Lambanın altında gölgem uzuyor|Ne anlatsam yarım kalıyor|Islanmış bir salıncak gibiyim|Zil çalınca herkes dağılıyor|Laf arasında bir göz bana değdi|Işık sızdı sanki aralıktan|Küçük bir selam bile yer açıyor', m: 'yalnızlık,salıncak/salıncağ,boşluk/boşluğ,yankı,~kimse,~tek başına,!otur/oturur,!bekle/bekler' },
  'Özlem': { o: 'Ödünç aldığım kitabın duruyor hâlâ|Zarfın üstünde eski sokağımız|Leylaklar açtı, haberin yok|Elma ağacına kimse çıkmıyor|Mesafe dediğin, sesinin gecikmesi', m: 'özlem,zarf,fotoğraf,koku,~uzakta,~eskisi gibi,!özle/özler,!çağır/çağırır' },
  'Üzüntü': { o: 'Üşüyen bir serçe kondu içime|Zaman ağır yürüdü bütün gün|Ütüsüz gömleğim gibi buruşuğum|Ne desem eksik, sustum|Tabağımda soğudu çorba|Üstüme biri usulca battaniye örttü', m: 'üzüntü,mendil,serçe,boğaz,~buruk,~eksik,!ağla/ağlar,!burkul/burkulur' },
  'Şefkat': { o: 'Şalını ikiye katlayıp uzattın|Elin omzumda, acelesi yok|Fincanı da sıcacık koydun önüme|Konuşmadık, gerek kalmadı|Ağır bir çantayı bölüşür gibi|Taşıdık o akşamı birlikte', m: 'şefkat/şefkat/e,şal,battaniye,~sıcacık,~yumuşacık,~yanındayım,!sar/sarar,!okşa/okşar' },
  'Merak': { o: 'Mavi kutunun içinde ne var|Eğilip baksam görür müyüm|Rafların arkasında bir tıkırtı|Anahtar deliği kadar bir dünya|Kapıyı aralayan yine ben', m: 'merak,soru,harita,büyüteç/büyütec,~neden,~nasıl,!ara/arar,!kurcala/kurcalar' },
  'Heyecan': { o: 'Hazırladım çantamı üç kere|Erkenden uyandı ayaklarım|Yastığım bile kıpır kıpır|Ekmek boğazımdan geçmiyor|Camdan baktım, otobüs geldi|Ayakkabımın bağı yine çözük|Nefesim benden önce koştu', m: 'heyecan,kelebek/kelebeğ,davul,~kıpır kıpır,~az kaldı,!zıpla/zıplar,!çarp/çarpar' },
  'Hayret': { o: 'Hiç konuşmayan Defne şarkı söyledi|Ağzımız açık kaldı sırada|Yer yerinden oynadı sanki|Rüzgâr bile durup dinledi|Elimdeki kalem düştü|Tık sesi hepimizi güldürdü', m: 'hayret,perde,şimşek/şimşeğ,~birden,~meğer,~ağzı açık,!şaşır/şaşırır,!bak/bakar' },
  'Utanç': { o: 'Unuttum sözümü tam ortasında|Tahta büyüdü, ben küçüldüm|Ateş bastı kulaklarımı|Nereye baksam bir çift göz|Çok geçmeden herkes önüne döndü', m: 'utanç/utanc,yanak/yanağ,bakış,~kıpkırmızı,~keşke,~görünmez,!saklan/saklanır,!kızar/kızarır' },
  'Suçluluk': { o: 'Senin kalemin benim çantamda|Uykum kaçtı, yastık taş gibi|Çizdim, sildim, yine çizdim|Lafı ağzımda çevirdim durdum|Uzun geldi okul yolu|Lütfen dedim, bir dinler misin|Uzattım kalemi avucumda|Kapı aralandı, içeri girdim', m: 'suçluluk,yük,özür/özr,düğüm,~ağır,~benim yüzümden,~içim rahat değil,!söyle/söyler,!onar/onarır' },
  'Pişmanlık': { o: 'Pencereden seslensem duyar mısın|İki söz fazla söyledim dün|Şimdi olsa susardım|Merdivende kaldı gülüşün|Arkandan bakakaldım|Ne çok geri sardım o anı|Lastik top gibi döndü sözüm bana|Işığın yanıyor, gördüm|Kapını çalmaya geliyorum', m: 'pişmanlık,silgi,iz,kırıntı,~keşke,~dün,!dön/döner,!sil/siler' },
  'Kıskançlık': { o: 'Kocaman alkışladılar seni|Islık çalanlar bile vardı|Sevindim de, burkuldum da|Kendi resmim köşede kaldı|Ah, biri de ona baksa|Ne tuhaf, iki duygu bir cebimde|Çıkarıp masaya koydum|Lafı dolandırmadım, söyledim|Işıltın güzel, dedim|Keşke bana da öğretsen', m: 'kıskançlık,ayna,diken,alkış,~neden ben değil,~benim de,!iste/ister,!karşılaştır/karşılaştırır' },
  'Hayal kırıklığı': { h: 'KIRIK', o: 'Koşarak baktım listeye|Islak camda yazı gibi dağıldı adım|Rafa kaldırdım yeni ayakkabıları|Ilık bir çay koydu biri önüme|Kaldığım yere bir işaret bıraktım', m: '~hayal kırıklığı,hayal/hayal/e,balon,söz,cam,~sönmüş,~oysa,!sön/söner,!umut et/umut eder/umut ed' },
  'Umut': { o: 'Ufak bir filiz çıktı saksıdan|Mevsim daha kış oysa|Unutmuştum suladığımı|Toprak unutmamış', m: 'umut/umud,filiz,ışık/ışığ,saksı,~yarın,~belki,!filizlen/filizlenir,!dene/dener' },
  'Sevinç': { o: 'Sokağın başında göründün|Ellerim havaya kalktı kendiliğinden|Vapur düdüğü gibi bağırdım|İki basamak birden indim|Nar gibi dağıldı gülüşüm|Çarşı pazar duydu geldiğini', m: 'sevinç/sevinc,kahkaha,uçurtma,~cıvıl cıvıl,~pır pır,~sonunda,!gül/güler,!sarıl/sarılır' },
  'Gurur': { o: 'Gece boyu uğraştım bu köprüyle|Ufacık çubuklar, bir tüp yapıştırıcı|Rüzgâr üfledi, yıkılmadı|Usulca bir bilye yürüttüm üstünden|Rayına oturmuş gibi geçti', m: 'gurur,emek/emeğ,zirve,basamak/basamağ,~kendi ellerimle,~başardım,!yüksel/yükselir,!göster/gösterir' },
  'Rahatlama': { o: 'Rafa koydum ağır kitabı|Açtım pencereyi sonuna kadar|Hırkamı astım, nefesim genişledi|Akşam güneşi halıda|Telaş kapının dışında kaldı|Limonlu çayım ılıdı|Ayaklarım kendi evini buldu|Masada boş bir sayfa|Acelesi yok, dursun', m: 'rahatlama,yaprak/yaprağ,hırka,meltem,~hafiflemiş,~ağır ağır,!gevşe/gevşer,!süzül/süzülür' },
  'Minnettarlık': { o: 'Merdivende çantamı tuttun|İki basamak bile sormadan|Ne çok şeydi senin için az olan|Not kâğıdını bölüştün benimle|Ekmeğin büyük yanını verdin|Tanımazdım seni o zaman|Teşekkürüm gecikti biraz|Avucumda bir kavanoz reçel|Rengi kayısı, kapağı bez|Lezzeti yazdan kalma|Işığa tut, güneşi görürsün|Küçük bir şey, senin için', m: 'minnettarlık,iyilik,armağan,avuç/avuc,~teşekkürler,~sayende,~iyi ki,!paylaş/paylaşır,!uzat/uzatır' },
  'Hayranlık': { o: 'Harfler elinde dans ediyor|Arkandan bakıyorum sessizce|Yavaşça dönüyor fırçanın ucu|Renkler birbirine karışmadan duruyor|Acele etmiyorsun hiç|Ne kadar çalıştın kim bilir|Lekeyi bile çiçeğe çevirdin|Isındı içim bakarken|Kendi defterimi açtım sonra', m: 'hayranlık,sahne,fırça,ışıltı,usta,~gözlerim parlak,!izle/izler,!öğren/öğrenir' }
};

// Dize başı önerileri. Ğ ile sözcük başlamaz; orada içinde ğ geçen başlangıçlar durur.
var BASLAR = {
  A: 'Akşam olunca|Ağır bir kapı|Avucumda|Ansızın|Aynı sokakta|Adımı söyleseler', B: 'Bir sabah|Belki de|Bulutların altında|Bana sorarsan|Biraz daha|Bahçede unutulmuş', C: 'Cebimde|Camın arkasında|Ceketimin kolunda|Cıvıl cıvıl|Cevabı bilmeden|Canım isterse',
  'Ç': 'Çok eski bir|Çantamın dibinde|Çatıda bir kedi|Çekmecede|Çimenler ıslak|Çay soğurken', D: 'Dün gece|Denize doğru|Duvarın dibinde|Dilimin ucunda|Derin bir nefes|Durup dururken', E: 'Eskiden|Elimde kalan|En sevdiğim|Evin önünde|Ellerim|Erken kalkan bir',
  F: 'Fısıltıyla|Fark ettim ki|Fırtınadan sonra|Fener gibi|Fırından yeni çıkmış|Fotoğrafta', G: 'Gözümü kapatınca|Gece boyunca|Gökyüzü|Güneş çekilirken|Geri dönüp|Gizli bir', 'Ğ': 'Dağın ardında|Yağmur dinince|Doğduğum sokak|Ağaç gölgesinde|Soğuk bir sabah',
  H: 'Her şeye rağmen|Hafif bir rüzgâr|Hâlâ aklımda|Hiç kimse bilmezken|Haritada olmayan|Hangi yoldan', I: 'Islak bir sokakta|Işıklar sönünce|Irmak gibi|Ihlamur kokusu|Issız bir|Ilık bir akşam', 'İ': 'İçimde bir|İlk kez|İki adım ötede|İnce bir ip|İster inan|İskelede',
  J: 'Jöle gibi titreyen|Jetonla çalışan eski bir|Jaluziden sızan|Jimnastik salonunda', K: 'Kapının önünde|Kimse görmeden|Küçücük bir|Karanlıkta|Kuşlar havalanınca|Kendi kendime', L: 'Lambanın altında|Liman uzakta|Lacivert bir|Leylek gibi|Laf arasında|Limon kokulu',
  M: 'Merdivenin başında|Mavi bir|Mektubun arkasında|Martılar|Mutfaktan gelen|Masanın üstünde', N: 'Ne zaman|Nefesim|Nereden geldiğini|Nihayet|Nehir gibi|Nar tanesi', O: 'Okul yolunda|O gün|Odamın köşesinde|Orada bir|Omzumda|Oysa', 'Ö': 'Önce sessizlik|Öğle güneşinde|Öyle bir an ki|Ötede bir ses|Öykünün sonunda|Özenle katlanmış',
  P: 'Pencerenin önünde|Parmak uçlarımda|Paslı bir anahtar|Pusula şaşırdı|Patikanın sonunda|Perde aralanınca', R: 'Rüzgârın götürdüğü|Rengi solmuş|Rafın en üstünde|Rüyamda|Radyoda eski bir|Rastladım', S: 'Sessizce|Sabaha karşı|Sana anlatmadığım|Sokağın sonunda|Sanki|Susunca', 'Ş': 'Şimdi|Şehrin ışıkları|Şemsiyemin altında|Şaşkın bir|Şurada dursun|Şarkının ortasında',
  T: 'Tam o sırada|Tozlu bir|Trenin penceresinden|Tek başıma|Tepeden bakınca|Taşların arasında', U: 'Uzaktan|Uçurtmamın ipi|Unuttuğum|Uykumun arasında|Usulca|Uzun bir yolun', 'Ü': 'Üstünde yıldızlar|Üç adım sonra|Üşüyen ellerim|Üzüm asmasının altında|Ürkek bir|Ütüsüz bir bulut',
  V: 'Vapurun arkasında|Ve sonra|Vakit geçerken|Vazgeçmeden|Var gibi yok gibi|Vadinin dibinde', Y: 'Yarın belki|Yağmurdan önce|Yastığımın altında|Yavaşça|Yolun yarısında|Yaprak gibi', Z: 'Zil çalınca|Zaman durmuş gibi|Zarfın içinde|Zeytin dalında|Zor bir günün ardından|Zıplayarak'
};
var ILHAM = ['“{d}” bir eşya olsaydı evin neresinde dururdu?', 'Bu sözcüğün bir sesi olsa nasıl çıkardı?', 'Bu dizede bir renk geçsin.', '“{d}” bir hayvan olsa nasıl yürürdü?', 'Duyguyu adıyla söylemeden göster: eller ne yapıyor?', 'Bu dizeye bir koku koy.', 'Günün hangi saatindesin? Işık nasıl?', 'Bu dize bir soru olabilir.', 'Birine sesleniyormuş gibi yaz: “sen” de.', 'Küçücük bir ayrıntı seç: düğme, kırıntı, damla.', 'Bir benzetme dene: … gibi.', '“{d}” kapıyı çalsa ona ne derdin?', 'Bir şeyi tersine çevir: taş yüzsün, kuş yürüsün.', '“{d}” hava durumu olsaydı gökyüzü nasıl olurdu?', 'Bu dizede bir ses duyulsun: tıkırtı, uğultu, fısıltı.', 'Bedeninde nerede duruyor? Boğazda mı, midede mi, avuçta mı?', 'Bu dizeyi tek bir sözcükle bitirmeyi dene.', 'Bir yer adı koy: merdiven, durak, balkon.', 'Son dizede küçük bir değişiklik olsun: bir şey açılsın ya da dinsin.'];
// Buzdolabı için kuruluş fikirleri
var FIKIR = ['Bir yer, bir eylem ve “gibi” ile başla: sokak · bekler · gibi.', 'Aynı sözcüğü iki satırın başına koy; şiir kendiliğinden ritim bulur.', 'İlk satır bir soru olsun, son satır onu yanıtlamasın.', 'Bir duygu mıknatısı seç, yanına hiç yakışmayacak bir eşya koy.', 'Her satırda en çok üç mıknatıs kullan. Azı da yeter.', 'Bir eylemin zamanını değiştir: “bekler” yerine “bekledi” ne söylüyor?', '“ben” ile başla, “biz” ile bitir.', 'Bir rengi, bir sesi ve bir saati aynı şiire sığdır.', 'Bir satırı tek mıknatısla bırak; boşluk da şiirin parçasıdır.'];

// Mıknatıslar. "ad/yumuşamış/ünlü" isim, "!kök/geniş zaman/yumuşamış" eylem, "~söz" ek almayan parça
var KUTU = {
  doga: 'deniz,gece,rüzgâr,yağmur,gök/göğ,bulut,yıldız,güneş,taş,yaprak/yaprağ,kuş,kar,ırmak/ırmağ,toprak/toprağ,ağaç/ağac,dalga,gölge,çiçek/çiçeğ,ada,tohum,sis,kıyı,ateş,damla',
  gunluk: 'sokak/sokağ,pencere,kapı,masa,defter,kalem,mektup/mektub,anahtar,çanta,sandalye,merdiven,lamba,ekmek/ekmeğ,çay,fincan,şemsiye,saat/saat/e,tren,vapur,ayakkabı,cep/ceb,kitap/kitab,ayna,ev,yol',
  ben: 'el,göz,ses,yüz,kalp/kalb/e,omuz/omz,nefes,gülüş,isim/ism,söz,adım,arkadaş,çocuk/çocuğ,uyku,rüya,sır/sırr,sabah,akşam,yaz,kış,zaman,an',
  eylem: '!bekle/bekler,!dur/durur,!sus/susar,!git/gider/gid,!gel/gelir,!uyu/uyur,!uyan/uyanır,!ak/akar,!uç/uçar,!düş/düşer,!büyü/büyür,!sakla/saklar,!ara/arar,!bul/bulur,!unut/unutur,!hatırla/hatırlar,!gülümse/gülümser,!konuş/konuşur,!yürü/yürür,!koş/koşar,!aç/açar,!kal/kalır,!dön/döner,!parla/parlar,!üşü/üşür,!sığ/sığar,!taşı/taşır',
  nasil: '~sessiz,~uzak,~küçük,~ağır,~hafif,~eski,~yeni,~sıcak,~ılık,~ince,~derin,~mavi,~kırmızı,~sarı,~yarım,~tek,~ıslak,~uzun,~karanlık,~parlak,~usulca,~yavaşça,~birlikte',
  bag: '~bir,~ve,~ama,~gibi,~kadar,~için,~ile,~belki,~yine,~hâlâ,~şimdi,~sonra,~önce,~her,~hiç,~çok,~biraz,~ben,~sen,~biz,~bu,~o,~var,~yok,~değil,~oysa,~içimde'
};
var GRUP = [['avuc', 'Bir avuç'], ['duygu', 'Duygu'], ['doga', 'Doğa'], ['gunluk', 'Eşya, yer'], ['ben', 'Beden, zaman'], ['eylem', 'Eylem'], ['nasil', 'Nasıl'], ['bag', 'Bağlayan'], ['kendi', 'Benimkiler']];
var OLCU = { 0: ['Serbest', 'Dizeler istediği kadar uzar.'], 7: ['7’li', 'Mânilerin ölçüsü. Çoğu kez 4+3 diye okunur.'], 8: ['8’li', 'Halk şiirinde sevilir. Çoğu kez 4+4 diye okunur.'], 11: ['11’li', 'Koşmaların ölçüsü. 6+5 ya da 4+4+3 diye okunur.'] };
var DURAK = { 7: 4, 8: 4, 11: 6 }, SATIR = 6;

/* Türkçe: hece ve ekler */
var UNLU = /[aeıioöuüâîû]/;
function doldur(yer, d) { yer.replaceChildren.apply(yer, d); }
function kucuk(s) { return s.toLocaleLowerCase('tr'); }
function buyuk(s) { return s.toLocaleUpperCase('tr'); }
function heceSay(s) { return (kucuk(s).match(/[aeıioöuüâîû]/g) || []).length; }
// Her ünlü bir hece kurar; ünlüden hemen önceki ünsüz o heceye geçer
function hecele(soz) {
  var k = kucuk(soz), yer = [], i; for (i = 0; i < k.length; i++) if (UNLU.test(k[i])) yer.push(i);
  if (yer.length < 2) return [soz];
  var son = 0, par = [];
  for (i = 1; i < yer.length; i++) { var bol = yer[i] - yer[i - 1] > 1 ? yer[i] - 1 : yer[i]; par.push(soz.slice(son, bol)); son = bol; }
  par.push(soz.slice(son)); return par;
}
function heceliYaz(s) { return s.trim().split(/\s+/).map(function (w) { return hecele(w).join('-'); }).join('  '); }
function sonUnlu(s) { for (var i = s.length - 1; i >= 0; i--) if (UNLU.test(s[i])) return s[i].replace('â', 'a').replace('î', 'i').replace('û', 'u'); return 'e'; }
function A2(u) { return 'aıou'.indexOf(u) >= 0 ? 'a' : 'e'; }
function I4(u) { return { a: 'ı', 'ı': 'ı', o: 'u', u: 'u', e: 'i', i: 'i', 'ö': 'ü', 'ü': 'ü' }[u]; }
function sert(s) { return /[fstkçşhp]$/.test(s); }
function unluBiter(s) { return UNLU.test(s.slice(-1)); }
function coz(s) {
  if (s[0] === '~') return { t: 's', k: s.slice(1) };
  var p = s.replace('!', '').split('/'); if (s[0] === '!') return { t: 'f', k: p[0], g: p[1], y: p[2] || p[0] };
  return { t: 'n', k: p[0], y: p[1] || p[0].replace(/(l[ıiuü])k$/, '$1ğ'), u: p[2] };
}
function isim(c, m) {
  var w = c.k, y = c.y, u = c.u || sonUnlu(w);
  if (m.c) { w = y = w + 'l' + A2(u) + 'r'; u = sonUnlu(w); }
  if (m.b) { w = y = unluBiter(w) ? w + 'm' : y + I4(u) + 'm'; u = sonUnlu(w); }
  var v = unluBiter(w), d = sert(w) ? 't' : 'd', a = A2(u), i = I4(u);
  switch (m.h) { case 'i': return v ? w + 'y' + i : y + i; case 'e': return v ? w + 'y' + a : y + a; case 'de': return w + d + a; case 'den': return w + d + a + 'n'; case 'in': return v ? w + 'n' + i + 'n' : y + i + 'n'; case 'le': return w + (v ? 'y' : '') + 'l' + a; }
  return w;
}
function eylem(c, m) {
  var k = c.k, a = A2(sonUnlu(k)), i = I4(sonUnlu(k)), olm = k + 'm' + a, z = m.z || 'er';
  if (z === 'er') return m.o ? olm + 'z' : c.g;
  if (z === 'di') return m.o ? olm + 'd' + I4(a) : k + (sert(k) ? 't' : 'd') + i;
  if (z === 'ecek') return (m.o ? olm + 'y' : c.y + (unluBiter(k) ? 'y' : '')) + a + 'c' + a + 'k';
  if (m.o) return k + 'm' + i + 'yor';
  if (/[ae]$/.test(k)) { var kisa = k.slice(0, -1); return kisa + I4(sonUnlu(kisa)) + 'yor'; }
  return unluBiter(k) ? k + 'yor' : c.y + i + 'yor';
}
function yazi(m) { var c = coz(m.s); return c.t === 'n' ? isim(c, m) : c.t === 'f' ? eylem(c, m) : c.k; }
function karistir(d) { d = d.slice(); for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; } return d; }

/* Sayfa çizimleri (1080 x 1350) */
var G = 1080, Y = 1350;
function zar(t) { return function () { t = (t * 16807) % 2147483647; return t / 2147483647; }; }
function dolu(c, renk, ciz) { c.fillStyle = renk; c.beginPath(); ciz(); c.fill(); }
function cizgi(c, renk, kal, ciz) { c.strokeStyle = renk; c.lineWidth = kal; c.lineCap = c.lineJoin = 'round'; c.beginPath(); ciz(); c.stroke(); }
function kut(c, renk, x, y, w, h) { c.fillStyle = renk; c.fillRect(x, y, w, h); }
function cok(c, renk, n) { dolu(c, renk, function () { for (var i = 0; i < n.length; i += 2) c.lineTo(n[i], n[i + 1]); }); }
function daire(c, renk, x, y, r) { dolu(c, renk, function () { c.arc(x, y, r, 0, 7); }); }
function gecis(c, d, y1) { var g = c.createLinearGradient(0, 0, 0, y1 || Y); d.forEach(function (r, i) { g.addColorStop(i / (d.length - 1), r); }); return g; }
function dalga(c, renk, y, gen, yuk, kay) { dolu(c, renk, function () { c.moveTo(-gen, Y); c.lineTo(-gen, y); for (var x = -gen + kay; x < G + gen * 2; x += gen) c.quadraticCurveTo(x + gen / 2, y - yuk, x + gen, y); c.lineTo(G + gen, Y); }); }
function yaprakCiz(c, renk, x, y, aci, b) { c.save(); c.translate(x, y); c.rotate(aci); dolu(c, renk, function () { c.moveTo(0, 0); c.quadraticCurveTo(b * .5, -b * .38, b, 0); c.quadraticCurveTo(b * .5, b * .38, 0, 0); }); cizgi(c, 'rgba(255,255,255,.35)', 2, function () { c.moveTo(b * .1, 0); c.lineTo(b * .8, 0); }); c.restore(); }
function cicek(c, renk, x, y, r) { for (var i = 0; i < 5; i++) { var a = i * 1.2566 - .5; daire(c, renk, x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .48); } daire(c, '#e9b23c', x, y, r * .34); }
function dal(c, x, y, yon, dik) {
  c.save(); c.translate(x, y); c.scale(yon, dik);
  cizgi(c, '#5f7a4b', 6, function () { c.moveTo(0, 0); c.bezierCurveTo(90, 40, 210, 60, 380, 36); }); cizgi(c, '#5f7a4b', 5, function () { c.moveTo(40, 18); c.bezierCurveTo(70, 90, 78, 190, 50, 300); });
  [[70, 30, -.7, 78], [120, 44, .75, 84], [180, 52, -.6, 80], [240, 54, .6, 74], [300, 48, -.5, 66], [350, 40, .4, 56], [58, 70, .3, 74], [70, 130, 2.7, 62], [74, 180, .5, 70], [68, 230, 2.5, 58], [56, 280, .9, 56]].forEach(function (v, i) { yaprakCiz(c, i % 3 ? '#7d9a5f' : '#a3b77c', v[0], v[1], v[2], v[3]); });
  cicek(c, '#c9627f', 150, 92, 34); cicek(c, '#d98a4e', 34, 44, 40); cicek(c, '#c9627f', 384, 36, 28); cicek(c, '#d98a4e', 48, 308, 26); c.restore();
}
var SAYFA = {
  gece: { ad: 'Gece adası', yazi: '#f8efdc', vurgu: '#ffcf7d', kutu: [120, 120, 840, 715], ciz: function (c) {
    var r = zar(77), i; c.fillStyle = gecis(c, ['#101f3b', '#1d3a5e', '#3f6480']); c.fillRect(0, 0, G, Y);
    for (i = 0; i < 90; i++) daire(c, 'rgba(255,240,205,' + (.25 + r() * .55).toFixed(2) + ')', r() * G, r() * 960, 1 + r() * 2.4);
    daire(c, '#f6e3b4', 930, 130, 52); daire(c, '#152947', 908, 116, 46);
    dolu(c, '#5a4334', function () { c.moveTo(250, 1092); c.lineTo(830, 1092); c.quadraticCurveTo(770, 1160, 690, 1180); c.quadraticCurveTo(640, 1250, 580, 1262); c.quadraticCurveTo(545, 1310, 520, 1262); c.quadraticCurveTo(440, 1246, 400, 1184); c.quadraticCurveTo(300, 1160, 250, 1092); });
    dolu(c, '#6f5441', function () { c.moveTo(250, 1092); c.lineTo(830, 1092); c.quadraticCurveTo(700, 1140, 560, 1136); c.quadraticCurveTo(360, 1140, 250, 1092); });
    dolu(c, '#4e7d5b', function () { c.moveTo(232, 1094); c.quadraticCurveTo(380, 1030, 560, 1044); c.quadraticCurveTo(730, 1030, 848, 1094); c.quadraticCurveTo(700, 1122, 540, 1112); c.quadraticCurveTo(380, 1124, 232, 1094); });
    kut(c, '#e9d7b4', 560, 976, 130, 92); cok(c, '#a8503a', [542, 980, 625, 916, 708, 980]); kut(c, '#ffcf7d', 580, 1000, 32, 30); kut(c, '#6b4630', 638, 1006, 32, 62);
    cizgi(c, '#6b4630', 16, function () { c.moveTo(400, 1064); c.quadraticCurveTo(406, 1010, 396, 960); }); daire(c, '#3f6b50', 396, 930, 62); daire(c, '#4e7d5b', 356, 958, 44); daire(c, '#5c8d67', 432, 950, 46);
    cizgi(c, '#d8c79c', 4, function () { c.moveTo(770, 1080); c.lineTo(770, 1010); c.lineTo(792, 1010); }); daire(c, 'rgba(255,207,125,.25)', 792, 1030, 40); daire(c, '#ffcf7d', 792, 1030, 13);
  } },
  defter: { ad: 'Defter yaprağı', yazi: '#22313f', vurgu: '#a63d24', kutu: [200, 130, 780, 960], cizgili: true, ciz: function (c) {
    kut(c, '#fbf5e6', 0, 0, G, Y); cizgi(c, '#d98f86', 3, function () { c.moveTo(160, 0); c.lineTo(160, Y); }); [190, 675, 1160].forEach(function (y) { daire(c, '#d5c8a8', 74, y + 3, 27); daire(c, '#6d5a45', 74, y, 25); });
  }, son: function (c) {
    c.save(); c.translate(690, 1262); c.rotate(-.16); kut(c, 'rgba(90,70,40,.18)', 6, 14, 300, 34); kut(c, '#e0a02c', 0, 0, 270, 38); kut(c, '#f3c35f', 0, 12, 270, 14); cok(c, '#f1dcb5', [0, 0, -52, 19, 0, 38]); cok(c, '#22313f', [-36, 13, -52, 19, -36, 25]); kut(c, '#b9c4c0', 270, 0, 26, 38); kut(c, '#d9705c', 296, 0, 34, 38); c.restore();
  } },
  kiyi: { ad: 'Kıyı', yazi: '#143c4a', vurgu: '#a3401f', kutu: [120, 120, 840, 800], ciz: function (c) {
    c.fillStyle = gecis(c, ['#f7ecd6', '#f3efe2', '#d5e6e2'], 1000); c.fillRect(0, 0, G, Y); daire(c, '#f4c988', 860, 1010, 92);
    dalga(c, '#93c0bd', 1058, 180, 34, 40); dalga(c, '#5f9da0', 1112, 220, 38, -30);
    c.save(); c.translate(470, 1140); c.rotate(-.06); cok(c, '#fffaf0', [-120, -40, 120, -40, 80, 24, -80, 24]); cok(c, '#e8dcc2', [0, -40, 120, -40, 80, 24]); cok(c, '#fffaf0', [0, -140, 0, -40, -64, -40]); cok(c, '#dfd0b0', [0, -140, 64, -40, 0, -40]); c.restore();
    dalga(c, '#367a83', 1176, 200, 34, 60); dalga(c, '#235a66', 1262, 260, 30, 0);
  } },
  bahce: { ad: 'Bahçe', yazi: '#2d3a27', vurgu: '#94304f', kutu: [190, 250, 740, 830], ciz: function (c) { kut(c, '#fbf3e4', 0, 0, G, Y); cizgi(c, '#dccfae', 4, function () { c.rect(56, 56, G - 112, Y - 112); }); dal(c, 56, 62, 1, 1); dal(c, G - 56, Y - 62, -1, -1); } }
};

// o: { sayfa, baslik, imza, satirlar:[{ m:'dize', h:'baş harf' } | { mik:['söz', ...] }] }
function sayfaCiz(tuval, o) {
  var c = tuval.getContext('2d'), S = SAYFA[o.sayfa], K = S.kutu, x = K[0], gen = K[2], ust = K[1], yuk = K[3] - (o.imza ? 70 : 0), b, sira, ara, sig;
  function yf(boy, kal) { return (kal || 520) + ' ' + boy + 'px Literata, Georgia, serif'; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, G, Y); c.textBaseline = 'alphabetic'; c.textAlign = 'left'; S.ciz(c);
  var bas = 0; if (o.baslik) { bas = 76; do { bas -= 2; c.font = yf(bas, 700); } while (c.measureText(o.baslik).width > gen && bas > 30); }
  var basYuk = bas ? bas * 1.75 : 0;
  // Yazıyı sığan en büyük boyda satırlara böl
  for (b = 60; b >= 22; b -= 2) {
    sira = []; ara = o.mik ? b * 2.1 : b * 1.62;
    o.satirlar.forEach(function (d) {
      var ilk = true, w = 0, p = [];
      if (d.mik) { c.font = yf(b, 600); d.mik.forEach(function (s) { var g = c.measureText(s).width + b * .9; if (p.length && w + g > gen) { sira.push({ p: p, bos: !ilk }); ilk = false; p = []; w = 0; } p.push([s, w, g]); w += g + b * .32; }); if (p.length) sira.push({ p: p, bos: !ilk }); return; }
      var harf = d.h && buyuk(d.m.charAt(0)) === d.h ? d.m.charAt(0) : '', hw = 0, metin = harf ? d.m.slice(1) : d.m;
      if (harf) { c.font = yf(b * 1.35, 800); hw = c.measureText(buyuk(harf)).width + b * .04; } c.font = yf(b); var sat = '';
      function koy() { sira.push({ harf: ilk ? harf : '', hw: ilk ? hw : b * .9, t: sat }); ilk = false; }
      metin.split(' ').forEach(function (s, i) { var y = i ? sat + ' ' + s : s; if (sat && c.measureText(y).width + (ilk ? hw : b * .9) > gen) { koy(); sat = s; } else sat = y; }); koy();
    });
    sig = sira.length * ara + basYuk <= yuk && sira.every(function (s) { return !s.p || s.p[s.p.length - 1][1] + s.p[s.p.length - 1][2] <= gen + 1; }); if (sig) break;
  }
  var top = sira.length * ara + basYuk, y = S.cizgili ? ust + basYuk : ust + Math.max(0, (yuk - top) * .42) + basYuk;
  if (S.cizgili) cizgi(c, '#b9cbd8', 2, function () { for (var i = 1, q = y + ara * .74 + b * .22; q < Y - 40; i++, q += ara) { c.moveTo(0, q); c.lineTo(G, q); } });
  if (S.son) S.son(c);
  if (bas) { c.fillStyle = S.vurgu; c.font = yf(bas, 700); c.fillText(o.baslik, x, y - basYuk + bas * .9); }
  sira.forEach(function (s, i) {
    var by = y + i * ara + ara * .74;
    if (s.p) { s.p.forEach(function (m, j) { var gx = x + m[1], h = b * 1.62, gy = by - b * 1.14; c.save(); c.translate(gx + m[2] / 2, gy + h / 2); c.rotate((((i * 7 + j * 5) % 5) - 2) * .009); kut(c, 'rgba(20,30,35,.28)', -m[2] / 2 + 3, -h / 2 + 5, m[2], h); kut(c, '#fffdf6', -m[2] / 2, -h / 2, m[2], h); c.strokeStyle = '#cfc6b0'; c.lineWidth = 1.5; c.strokeRect(-m[2] / 2, -h / 2, m[2], h); c.fillStyle = '#25302d'; c.font = yf(b, 600); c.textAlign = 'center'; c.fillText(m[0], 0, b * .33); c.restore(); }); return; }
    if (s.harf) { c.font = yf(b * 1.35, 800); c.fillStyle = S.vurgu; c.fillText(buyuk(s.harf), x, by); }
    c.font = yf(b); c.fillStyle = S.yazi; c.fillText(s.t, x + s.hw, by);
  });
  if (o.imza) { c.font = yf(34, 500); c.fillStyle = S.yazi; c.textAlign = 'right'; c.fillText(o.imza, x + gen, S.cizgili ? Math.min(y + sira.length * ara + ara * .74, 1190) : Math.min(ust + K[3], y + sira.length * ara + 62)); }
}

DO.atolye.ekle({
  id: 'akrostis', ad: 'Sözcükten Şiir', oda: 'uret', ikon: 'feather', sure: '5 dk', sira: 8, kapak: KAPAK,
  ozet: 'Bir duygu sözcüğünün harflerinden ya da mıknatıslardan kısa bir şiir kur.',
  kur: function (kok, a) {
  var el = a.el, v = a.yukle(null) || {}, sec = null, odakSatir = 0, avuc = [], surukle = null, tiklama = 0, sayfada = false;
  var D = { mod: v.mod === 'mik' ? 'mik' : 'harf', soz: v.bitti ? '' : v.soz || '', dize: v.dize || {}, kapi: Array.isArray(v.kapi) && v.kapi.length === SATIR ? v.kapi : bosKapi(), satir: v.satir || 0, olcu: OLCU[v.olcu] ? +v.olcu : 0, grup: 'avuc', konu: v.konu || 'Umut', kendi: v.kendi || [], sayfa: SAYFA[v.sayfa] ? v.sayfa : 'gece', baslik: v.baslik || {}, imza: v.imza || '' };
  function bosKapi() { var d = []; for (var i = 0; i < SATIR; i++) d.push([]); return d; }
  function odak(e) { if (e) e.focus({ preventScroll: true }); }
  function sakla(bitti) { D.bitti = !!bitti; a.kaydet(D); }
  function dugme(cls, ic, f, oz) { return el('button', Object.assign({ type: 'button', class: cls, onclick: f }, oz || {}), ic); }
  // Siler; hemen ardından aynı düğme geri getirir
  function silDugmesi(ad, al, uygula) {
    var eski = null, b = dugme('dugme sade', null, function () { var e = eski, v = e ? null : al(); if (!e && !v) return; uygula(e); eski = v; sakla(); yaz(); });
    function yaz() { b.replaceChildren(eski ? a.ikon('undo-2') : a.ikon('eraser'), eski ? 'Geri getir' : ad); } b.sifirla = function () { if (eski) { eski = null; yaz(); } }; yaz(); return b;
  }
  function harfler() { var s = SOZLER[D.soz]; return Array.from(s && s.h || buyuk(D.soz)); }
  function dizeler() { return D.dize[D.soz] || (D.dize[D.soz] = harfler().map(function () { return ''; })); }

  /* Üst: giriş ve iki yol */
  var alan = el('div', { class: 'ak-alan' });
  function yol(id, ad, soz, svg) { return el('label', { class: 'ak-yol' }, [el('input', { type: 'radio', name: 'ak-mod', value: id, checked: D.mod === id, onchange: function () { D.mod = id; sec = null; sakla(); ciz(); } }), el('span', { class: 'ak-yol-res', 'aria-hidden': 'true', html: svg }), el('span', {}, [el('strong', {}, ad), el('small', {}, soz)])]); }
  var yollar = el('fieldset', { class: 'ak-yollar' }, [el('legend', { class: 'gizli-metin' }, 'Şiiri nasıl kuracaksın?'),
    yol('harf', 'Harf harf', 'Akrostiş: her harf bir dize başlatır.', '<svg viewBox="0 0 44 44"><rect x="5" y="4" width="16" height="16" rx="2" fill="#dba765"/><rect x="5" y="24" width="16" height="16" rx="2" fill="#dba765"/><path d="M13 7v9M9.5 16h7M9 28l4 9 4-9" stroke="#4a2c14" stroke-width="2.4" fill="none"/><path d="M26 13h14M26 33h11" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'),
    yol('mik', 'Buzdolabı şiiri', 'Mıknatıs sözcükleri yan yana diz.', '<svg viewBox="0 0 44 44"><rect x="6" y="2" width="32" height="40" rx="5" fill="#bcd8cd" stroke="#6f9486" stroke-width="1.5"/><path d="M6 14h32" stroke="#6f9486" stroke-width="1.5"/><g fill="#fffdf6" stroke="#6f9486"><path d="M12 19h11v6H12zM26 18h9v6h-9zM14 30h18v6H14z"/></g></svg>')]);
  var haber = el('p', { class: 'gizli-metin', role: 'status' }), giris = el('p', { class: 'giris' }, 'Bir sözcük seç, harflerini alt alta diz, her harften bir dize çıkar. İstersen dolabın kapağındaki mıknatıslarla da yazabilirsin.');
  kok.append(giris, yollar, haber, alan);

  function ciz() { sayfada = false; giris.hidden = yollar.hidden = false; if (D.mod === 'mik') dolapCiz(); else if (D.soz) tezgahCiz(); else kasaCiz(); }

  /* Sözcük kasası */
  function sozSec(ad) { D.soz = ad; odakSatir = 0; sakla(); ciz(); var t = alan.querySelector('.ak-dize textarea'); odak(t); alan.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' }); }
  function kasaCiz() {
    var giris = el('input', { class: 'alan', id: 'ak-kendi', maxlength: 12, autocomplete: 'off', placeholder: 'örneğin: deniz' });
    function kendi(e) { e.preventDefault(); var s = kucuk(giris.value).replace(/[^a-zçğıöşüâîû]/g, ''); if (heceSay(s) < 1 || s.length < 2) { a.bildir('En az iki harfli bir sözcük yaz.'); giris.focus(); return; } var ad = buyuk(s.charAt(0)) + s.slice(1); sozSec(ad); }
    var form = el('form', { class: 'ak-kendi', onsubmit: kendi }, [el('label', { for: 'ak-kendi' }, 'Ya da kendi sözcüğün (en çok 12 harf)'), el('div', { class: 'ak-yanyana' }, [giris, dugme('dugme ikincil', 'Harfleri diz', null, { type: 'submit' })])]);
    var kasa = el('div', { class: 'ak-kasa', role: 'group', 'aria-label': 'Duygu sözcükleri çekmecesi' }, DO.duygular.map(function (d) {
      var var_ = (D.dize[d.ad] || []).some(function (x) { return x.trim(); }), h = SOZLER[d.ad].h;
      return dugme('ak-goz', [el('span', { class: 'ak-goz-ad', 'data-kume': d.kume }, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), d.ad]), el('span', { class: 'ak-kulp', 'aria-hidden': 'true' }), el('small', {}, var_ ? 'dizelerin burada' : h ? 'KIRIK: 5 harf' : d.ad.length + ' harf')], function () { sozSec(d.ad); });
    }));
    alan.replaceChildren(el('h3', {}, 'Çekmeceden bir sözcük çek'), kasa, form); a.guvenli(giris);
  }

  /* Akrostiş tezgâhı */
  function olcuSec(degisti) {
    var ack = el('p', { class: 'kucuk soluk' }, OLCU[D.olcu][1]);
    return el('div', { class: 'ak-olcu' }, [el('fieldset', {}, [el('legend', {}, 'Hece ölçüsü')].concat([0, 7, 8, 11].map(function (n) { return el('label', {}, [el('input', { type: 'radio', name: 'ak-olcu', value: n, checked: D.olcu === n, onchange: function () { D.olcu = n; ack.textContent = OLCU[n][1]; sakla(); degisti(); } }), el('span', {}, OLCU[n][0])]); }))), ack]);
  }
  function boncuk(yer, say) {
    var n = Math.min(26, Math.max(say, D.olcu)), d = []; for (var i = 0; i < n; i++) d.push(el('i', { class: (i < say ? 'dolu' : '') + (D.olcu && i >= D.olcu ? ' fazla' : '') + (D.olcu && i === DURAK[D.olcu] ? ' durak' : '') })); doldur(yer, d);
  }
  function heceYazi(s) { var n = heceSay(s); return D.olcu ? n + ' / ' + D.olcu + ' hece' : n + ' hece'; }
  function tezgahCiz() {
    var H = harfler(), Z = dizeler(), satirlar = [], not = el('li', { class: 'ak-not' }), notHarf = '', onerSira = [], ilerleme = el('p', { class: 'ak-ilerleme' });
    function ilerle() { var n = Z.filter(function (x) { return x && x.trim(); }).length; ilerleme.textContent = n === H.length ? 'Bütün harfler doldu. Baştan sona bir kez sesli oku, sonra sayfasını tasarla.' : n ? H.length + ' dizeden ' + n + ' tanesi yazıldı. Sırayla gitmen gerekmiyor; iki dize sayfa için yeter.' : 'İstediğin harften başla. Takılırsan sarı nottaki dize başlarına dokun.'; }
    var ol = el('ol', { class: 'ak-dizeler' }, H.map(function (h, i) {
      var say = el('span', { class: 'ak-say', id: 'ak-say-' + i }), bon = el('span', { class: 'ak-boncuk', 'aria-hidden': 'true' });
      var t = el('textarea', { rows: 1, maxlength: 90, spellcheck: 'false', 'aria-label': (i + 1) + '. dize, ' + h + ' harfi', 'aria-describedby': 'ak-say-' + i, placeholder: h === 'Ğ' ? 'içinde ğ geçen bir dize' : h + ' ile başlasın' });
      t.value = Z[i] || '';
      function boy() { t.style.height = 'auto'; t.style.height = Math.max(44, t.scrollHeight) + 'px'; }
      function yenile() { say.textContent = heceYazi(t.value); boncuk(bon, heceSay(t.value)); boy(); }
      t.addEventListener('input', function () { if (/\n/.test(t.value)) t.value = t.value.replace(/\s*\n\s*/g, ' '); Z[i] = t.value; sakla(); yenile(); notMetin(); ilerle(); });
      t.addEventListener('focus', function () { odakSatir = i; notKoy(); });
      t.addEventListener('keydown', function (e) { if (e.key !== 'Enter') return; e.preventDefault(); if (satirlar[i + 1]) satirlar[i + 1].t.focus(); });
      var li = el('li', { class: 'ak-dize' }, [el('span', { class: 'ak-harf', 'aria-hidden': 'true', style: '--i:' + i + ';--d:' + ((i * 37) % 5 - 2) * .8 + 'deg' }, h), el('span', { class: 'ak-yaz' }, [t, el('span', { class: 'ak-alt' }, [bon, say])])]);
      satirlar.push({ t: t, li: li, yenile: yenile, h: h }); return li;
    }));
    /* Yapışkan not: yazılan dizenin altına gelir */
    var cipler = el('div', { class: 'ak-cipler' }), ilham = el('p', { class: 'ak-ilham' }), bol = el('p', { class: 'ak-bol' }), ipucu = el('p', { class: 'ak-ipucu' }), notBas = el('strong', {});
    function ilhamYaz() { ilham.textContent = ILHAM[Math.floor(Math.random() * ILHAM.length)].replace('{d}', D.soz); }
    function onerYaz() {
      var s = satirlar[odakSatir], hepsi = (BASLAR[s.h] || '').split('|').filter(Boolean); if (notHarf !== s.h || onerSira.length < 4) { onerSira = karistir(hepsi); notHarf = s.h; }
      var d = onerSira.splice(0, 4); notBas.textContent = s.h === 'Ğ' ? 'Ğ ile sözcük başlamaz. İçinde ğ geçen bir başlangıç seçebilirsin:' : hepsi.length ? s.h + ' için dize başları' : s.h + ' için hazır başlangıç yok. Aklına ilk gelen sözcüğü dene.';
      doldur(cipler, d.map(function (x) { return dugme('ak-cip', x + ' …', function () { var t = s.t, z = t.value.trim(); t.value = (z ? x + ' ' + z.charAt(0).toLocaleLowerCase('tr') + z.slice(1) : x + ' ').slice(0, 90); t.dispatchEvent(new Event('input')); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }); }).concat(hepsi.length > 4 ? [dugme('ak-cip ak-baska', [a.ikon('refresh-cw'), 'Başka'], function () { onerYaz(); ilhamYaz(); })] : []));
    }
    function notMetin() {
      var s = satirlar[odakSatir], m = s.t.value.trim(), n = heceSay(m), ilk = buyuk((m.match(/[a-zçğıöşüâîûA-ZÇĞİÖŞÜÂÎÛ]/) || [''])[0]), p = [];
      bol.hidden = !m; bol.textContent = m ? heceliYaz(m) : '';
      if (m && s.h !== 'Ğ' && ilk && ilk.replace('Â', 'A').replace('Î', 'İ').replace('Û', 'U') !== s.h) p.push('Bu dize ' + ilk + ' ile başlıyor. Akrostişte ' + s.h + ' okunsun istersen başına ' + s.h + ' ile başlayan bir sözcük ekle.');
      if (D.olcu && m) p.push(n < D.olcu ? D.olcu + ' heceye ' + (D.olcu - n) + ' hece kaldı.' : n === D.olcu ? 'Tam ' + D.olcu + ' hece. Bir de sesli oku, nerede duruyorsun?' : (n - D.olcu) + ' hece uzun. Bir sözcüğü kısaltabilir ya da böyle bırakabilirsin.');
      ipucu.hidden = !p.length; ipucu.textContent = p.join(' ');
    }
    not.append(notBas, cipler, ilham, bol, ipucu);
    function notKoy() { var s = satirlar[odakSatir]; if (s.li.nextSibling !== not) { s.li.after(not); onerYaz(); ilhamYaz(); } satirlar.forEach(function (q) { q.li.classList.toggle('acik', q === s); }); notMetin(); }

    var ornekVar = SOZLER[D.soz], ornek = el('div', { class: 'ak-ornek', id: 'ak-ornek', hidden: true }, ornekVar ? [el('p', { class: 'kucuk' }, 'Başka birinin elinden çıkmış bir “' + D.soz + '”. Seninki bambaşka olabilir.'), el('p', { class: 'ak-ornek-siir' }, ornekVar.o.split('|').reduce(function (d, x) { return d.concat([el('b', {}, x.charAt(0)), x.slice(1), el('br')]); }, []))] : null);
    var ornekD = ornekVar ? dugme('dugme sade', [a.ikon('book-open'), 'Bir örnek oku'], function () { ornek.hidden = !ornek.hidden; ornekD.setAttribute('aria-expanded', String(!ornek.hidden)); }, { 'aria-expanded': 'false', 'aria-controls': 'ak-ornek' }) : null;
    var sil = silDugmesi('Dizeleri sil', function () { return Z.some(Boolean) && Z; }, function (eski) { Z = D.dize[D.soz] = eski || Z.map(function () { return ''; }); satirlar.forEach(function (s, i) { s.t.value = Z[i]; s.yenile(); }); notMetin(); ilerle(); });
    ol.addEventListener('input', sil.sifirla);
    var yaprak = el('div', { class: 'ak-yaprak' }, ol);
    alan.replaceChildren(el('div', { class: 'ak-ust' }, [el('h3', {}, D.soz), dugme('dugme ikincil', [a.ikon('undo-2'), 'Başka sözcük'], function () { D.soz = ''; sakla(); ciz(); odak(alan.querySelector('.ak-goz')); })]),
      olcuSec(function () { satirlar.forEach(function (s) { s.yenile(); }); notMetin(); }), el('div', { class: 'ak-tezgah' }, yaprak), ilerleme,
      el('div', { class: 'at-dugmeler' }, [dugme('dugme', [a.ikon('palette'), 'Sayfasını tasarla'], sayfayaGec), ornekD, sil]), ornek);
    satirlar.forEach(function (s) { a.guvenli(s.t); s.yenile(); }); odakSatir = Math.min(odakSatir, H.length - 1); notKoy(); ilerle();
  }

  /* Buzdolabı */
  function avucDoldur() { function al(g, n) { return karistir(KUTU[g].split(',')).slice(0, n); } avuc = karistir(al('doga', 3).concat(al('gunluk', 3), al('ben', 2), al('eylem', 4), al('nasil', 3), al('bag', 4))); }
  function grupSozleri() { return D.grup === 'avuc' ? avuc : D.grup === 'duygu' ? SOZLER[D.konu].m.split(',') : D.grup === 'kendi' ? D.kendi.map(function (x) { return '~' + x; }) : KUTU[D.grup].split(','); }
  var kapiD, ekD, tepsiD;
  function dolapCiz() {
    if (!avuc.length) avucDoldur();
    kapiD = el('div', { class: 'ak-raflar' }); ekD = el('div', { class: 'ak-ek' }); tepsiD = el('div', { class: 'ak-tepsi' });
    var temizle = silDugmesi('Kapağı boşalt', function () { return varMi() && D.kapi; }, function (eski) { D.kapi = eski || bosKapi(); D.satir = 0; sec = null; dolapYenile(); });
    function varMi() { return D.kapi.some(function (r) { return r.length; }); }
    dolapYenile = function () { if (varMi()) temizle.sifirla(); raflarCiz(); ekCiz(); };
    var fikirNo = Math.floor(Math.random() * FIKIR.length), fikirM = el('span', {}, FIKIR[fikirNo]);
    alan.replaceChildren(el('p', { class: 'soluk' }, 'Bir satır seç, tepsiden mıknatıslara dokun. Kapaktaki bir mıknatısa dokunursan ekini, zamanını ve yerini değiştirebilirsin.'),
      el('p', { class: 'ak-fikir' }, [el('span', {}, [el('strong', {}, 'Fikir: '), fikirM]), dugme('ak-cip ak-baska', [a.ikon('refresh-cw'), 'Başka fikir'], function () { fikirNo = (fikirNo + 1) % FIKIR.length; fikirM.textContent = FIKIR[fikirNo]; haber.textContent = FIKIR[fikirNo]; })]),
      el('div', { class: 'ak-dolap' }, [el('div', { class: 'ak-buzluk', 'aria-hidden': 'true', html: '<span class="ak-kol"></span><svg viewBox="0 0 80 60"><g transform="rotate(-5 40 30)"><path d="M14 8h52v42H14z" fill="#fffdf6"/><path d="M18 12h44v28H18z" fill="#7fb0b4"/><path d="M18 32q11-7 22 0t22 0v8H18z" fill="#2f6f79"/><path d="M31 28h20l-4 7H35z" fill="#fffaf0"/><path d="M41 15v12h-9z" fill="#e8693b"/></g><circle cx="40" cy="8" r="5" fill="#c9423a"/></svg>' }), el('span', { class: 'ak-kol ak-kol2', 'aria-hidden': 'true' }), kapiD]),
      ekD, tepsiD, el('div', { class: 'at-dugmeler' }, [dugme('dugme', [a.ikon('palette'), 'Sayfasını tasarla'], sayfayaGec), temizle]));
    dolapYenile(); tepsiCiz();
  }
  var dolapYenile = function () {};
  function egim(i, j) { return '--d:' + (((i * 7 + j * 5) % 5) - 2) * .7 + 'deg'; }
  function raflarCiz() {
    doldur(kapiD, D.kapi.map(function (r, i) {
      var acik = D.satir === i, soz = r.map(yazi).join(' ');
      return el('div', { class: 'ak-raf' + (acik ? ' acik' : ''), 'data-r': i }, [
        dugme('ak-no', acik ? a.ikon('pencil') : String(i + 1), function () { D.satir = i; sec = null; sakla(); dolapYenile(); odak(kapiD.children[i].firstChild); }, { 'aria-pressed': String(acik), 'aria-label': (i + 1) + '. satıra yaz' }),
        el('div', { class: 'ak-sira' }, r.length ? r.map(function (m, j) { var s = sec && sec[0] === i && sec[1] === j; return dugme('ak-mik', yazi(m), function () { if (Date.now() - tiklama < 250) return; sec = s ? null : [i, j]; D.satir = i; dolapYenile(); odakla(i, j); }, { 'data-i': i, 'data-j': j, 'aria-pressed': String(!!s), style: egim(i, j) }); }) : acik ? el('span', { class: 'ak-bosluk' }, 'Mıknatıslar buraya') : null),
        el('span', { class: 'ak-rafsay' }, r.length ? heceSay(soz) + ' hece' : '')]);
    }));
  }
  function odakla(i, j) { var b = kapiD.querySelector('[data-i="' + i + '"][data-j="' + j + '"]'); odak(b); }
  function koy(s) { var r = D.kapi[D.satir]; if (r.length >= 9) { a.bildir('Bu satır doldu. Başka bir satır seçebilirsin.'); return; } r.push({ s: s }); sec = null; sakla(); dolapYenile(); haber.textContent = yazi({ s: s }) + ' ' + (D.satir + 1) + '. satıra kondu.'; }
  function tasi(di, dj) {
    var i = sec[0], j = sec[1], m = D.kapi[i][j], hi = i + di, hj = di ? D.kapi[hi].length : j + dj; D.kapi[i].splice(j, 1); D.kapi[hi].splice(hj, 0, m); sec = [hi, hj]; D.satir = hi; sakla(); dolapYenile(); haber.textContent = yazi(m) + ' ' + (hi + 1) + '. satırda ' + (hj + 1) + '. sıraya geçti.';
  }
  function ekCiz() {
    ekD.hidden = !sec; if (!sec) { ekD.replaceChildren(); return; }
    var i = sec[0], j = sec[1], m = D.kapi[i][j], c = coz(m.s), secenek = [];
    function sek(ad, deg, secili, uygula) { var y = yazi(Object.assign({}, m, deg)); return dugme('ak-sekil', [el('strong', {}, y), el('small', {}, ad)], function () { uygula(); sakla(); raflarCiz(); var n = Array.prototype.indexOf.call(ekD.querySelectorAll('.ak-sekil'), this); ekCiz(); var b = ekD.querySelectorAll('.ak-sekil')[n]; odak(b); }, { 'aria-pressed': String(secili) }); }
    if (c.t === 'n') {
      secenek.push(sek('çokluk', { c: 1 }, !!m.c, function () { m.c = !m.c; }), sek('benim', { b: 1 }, !!m.b, function () { m.b = !m.b; }));
      [['i', 'neyi, kimi'], ['e', 'nereye, kime'], ['de', 'nerede, kimde'], ['den', 'nereden, kimden'], ['in', 'neyin, kimin'], ['le', 'ne ile, kiminle']].forEach(function (h) { var s = m.h === h[0]; secenek.push(sek(h[1], { h: h[0] }, s, function () { m.h = s ? '' : h[0]; })); });
    } else if (c.t === 'f') {
      [['er', 'geniş zaman'], ['iyor', 'şimdiki zaman'], ['di', 'geçmiş zaman'], ['ecek', 'gelecek zaman']].forEach(function (z) { secenek.push(sek(z[1], { z: z[0] }, (m.z || 'er') === z[0], function () { m.z = z[0]; })); });
      secenek.push(sek('olumsuz', { o: 1 }, !!m.o, function () { m.o = !m.o; }));
    }
    function ok(ik, ad, kapali, f) { return dugme('ak-ok', ik, function () { f(); var b = ekD.querySelector('[aria-label="' + ad + '"]'); if (b && !b.disabled) odak(b); else if (sec) odakla(sec[0], sec[1]); }, { 'aria-label': ad, disabled: kapali }); }
    ekD.replaceChildren(el('div', { class: 'ak-ek-ust' }, [el('p', {}, ['Seçili mıknatıs: ', el('strong', {}, yazi(m))]), el('div', { class: 'ak-oklar' }, [
      ok(a.ikon('arrow-left'), 'Sola al', j === 0, function () { tasi(0, -1); }), ok(a.ikon('arrow-right'), 'Sağa al', j === D.kapi[i].length - 1, function () { tasi(0, 1); }), ok(a.ikon('arrow-up'), 'Üst satıra al', i === 0, function () { tasi(-1, 0); }), ok(a.ikon('arrow-down'), 'Alt satıra al', i === SATIR - 1, function () { tasi(1, 0); }),
      dugme('ak-ok ak-genis', [a.ikon('x'), 'Kapaktan al'], function () { D.kapi[i].splice(j, 1); sec = null; sakla(); dolapYenile(); odak(kapiD.children[i].firstChild); haber.textContent = yazi(m) + ' kapaktan alındı.'; })])]),
      secenek.length ? el('div', { class: 'ak-sekiller', role: 'group', 'aria-label': 'Sözcüğün biçimi' }, secenek) : el('p', { class: 'kucuk soluk' }, 'Bu parça ek almıyor; yerini değiştirebilirsin.'));
  }
  function tepsiCiz() {
    var sozler = grupSozleri(), ust = null;
    if (D.grup === 'avuc') ust = dugme('dugme sade', [a.ikon('shuffle'), 'Yeni avuç'], function () { avucDoldur(); tepsiCiz(); odak(tepsiD.querySelector('.ak-tepsi-ust button')); });
    if (D.grup === 'duygu') ust = el('label', { class: 'ak-konu' }, ['Hangi duygu?', el('select', { class: 'alan', onchange: function () { D.konu = this.value; sakla(); tepsiCiz(); odak(tepsiD.querySelector('select')); } }, DO.duygular.map(function (d) { return el('option', { value: d.ad, selected: d.ad === D.konu }, d.ad); }))]);
    var gir = null; if (D.grup === 'kendi') {
      gir = el('input', { class: 'alan', id: 'ak-yeni', maxlength: 24, autocomplete: 'off' });
      ust = el('form', { class: 'ak-kendi', onsubmit: function (e) { e.preventDefault(); var s = gir.value.trim().replace(/\s+/g, ' ').replace(/^[~!]+/, ''); if (!s) { gir.focus(); return; } if (D.kendi.indexOf(s) < 0) D.kendi.push(s); if (D.kendi.length > 24) D.kendi.shift(); sakla(); tepsiCiz(); odak(tepsiD.querySelector('#ak-yeni')); } }, [el('label', { for: 'ak-yeni' }, 'Boş mıknatısa bir sözcük yaz'), el('div', { class: 'ak-yanyana' }, [gir, dugme('dugme ikincil', [a.ikon('plus'), 'Ekle'], null, { type: 'submit' })])]);
    }
    tepsiD.replaceChildren(el('div', { class: 'ak-gruplar', role: 'group', 'aria-label': 'Mıknatıs kutuları' }, GRUP.map(function (g) { return dugme('ak-grup', g[1], function () { D.grup = g[0]; tepsiCiz(); odak(tepsiD.querySelector('[data-g="' + g[0] + '"]')); }, { 'aria-pressed': String(D.grup === g[0]), 'data-g': g[0] }); })),
      ust ? el('div', { class: 'ak-tepsi-ust' }, ust) : '',
      el('div', { class: 'ak-sozler' }, sozler.length ? sozler.map(function (s, i) { return dugme('ak-mik', yazi({ s: s }), function () { if (Date.now() - tiklama < 250) return; koy(s); }, { 'data-s': s, style: egim(i, 2) }); }) : el('p', { class: 'ak-tepsi-bos' }, 'Yazdığın mıknatıslar burada durur.')));
    if (gir) a.guvenli(gir);
  }
  /* Sürükleme (dokunarak yerleştirmeye ek) */
  function hedef(x, y) {
    var r = document.elementsFromPoint(x, y).map(function (e) { return e.closest('.ak-raf'); }).find(Boolean); if (!r) return null;
    var m = Array.from(r.querySelectorAll('.ak-mik')).filter(function (b) { return b !== surukle.kaynak; }), n = m.findIndex(function (b) { var k = b.getBoundingClientRect(); return y < k.bottom && x < k.left + k.width / 2 || y < k.top; }); return { r: +r.dataset.r, n: n < 0 ? m.length : n, raf: r, once: n < 0 ? null : m[n], son: m[m.length - 1] };
  }
  function izSil() { kok.querySelectorAll('.ak-iz').forEach(function (e) { e.classList.remove('ak-iz', 'sonra'); }); kok.querySelectorAll('.ak-raf.ustunde').forEach(function (e) { e.classList.remove('ustunde'); }); }
  a.dinle(alan, 'pointerdown', function (e) { var b = e.target.closest('.ak-mik'); if (!b || e.button || (b.dataset.s && e.pointerType === 'touch')) return; surukle = { kaynak: b, x: e.clientX, y: e.clientY }; });
  a.dinle(window, 'pointermove', function (e) {
    if (!surukle) return; var s = surukle; if (!s.g) { if (Math.hypot(e.clientX - s.x, e.clientY - s.y) < 7) return; var k = s.kaynak.getBoundingClientRect(); s.dx = s.x - k.left; s.dy = s.y - k.top; s.g = el('span', { class: 'ak-mik ak-ucan', 'aria-hidden': 'true' }, s.kaynak.textContent); alan.append(s.g); s.kaynak.classList.add('gidiyor'); }
    e.preventDefault(); var o = alan.getBoundingClientRect(); s.g.style.left = e.clientX - s.dx - o.left + 'px'; s.g.style.top = e.clientY - s.dy - o.top + 'px'; izSil(); var h = hedef(e.clientX, e.clientY); if (h) { h.raf.classList.add('ustunde'); if (h.once) h.once.classList.add('ak-iz'); else if (h.son) h.son.classList.add('ak-iz', 'sonra'); }
  }, { passive: false });
  function birak(e) {
    if (!surukle) return; var s = surukle, h = s.g && e.type === 'pointerup' ? hedef(e.clientX, e.clientY) : null; surukle = null; if (!s.g) return; tiklama = Date.now(); s.g.remove(); s.kaynak.classList.remove('gidiyor'); izSil(); if (!h) return;
    var m; if (s.kaynak.dataset.s) m = { s: s.kaynak.dataset.s }; else { var i = +s.kaynak.dataset.i, j = +s.kaynak.dataset.j; if (h.r !== i && D.kapi[h.r].length >= 9) return; m = D.kapi[i].splice(j, 1)[0]; }
    if (D.kapi[h.r].length >= 9) { a.bildir('Bu satır doldu. Başka bir satır seçebilirsin.'); return; } D.kapi[h.r].splice(h.n, 0, m); D.satir = h.r; sec = null; sakla(); dolapYenile();
  }
  a.dinle(window, 'pointerup', birak); a.dinle(window, 'pointercancel', birak);

  /* Sayfa */
  function siir() {
    if (D.mod === 'mik') return D.kapi.filter(function (r) { return r.length; }).map(function (r) { return { mik: r.map(yazi) }; });
    var H = harfler(); return dizeler().map(function (m, i) { return { m: m.trim().replace(/\s+/g, ' '), h: H[i] }; }).filter(function (d) { return d.m; });
  }
  function duzMetin() { return siir().map(function (d) { return d.mik ? d.mik.join(' ') : d.m; }); }
  function sayfayaGec() {
    var s = siir(); if (s.length < (D.mod === 'mik' ? 1 : 2)) { a.bildir(D.mod === 'mik' ? 'Önce kapağa birkaç mıknatıs koy.' : 'Önce en az iki dize yaz. Sırayla gitmen gerekmiyor.'); return; }
    sayfada = true; giris.hidden = yollar.hidden = true; var anahtar = D.mod === 'mik' ? '*' : D.soz, tuval = el('canvas', { width: G, height: Y, role: 'img', class: 'ak-tuval' });
    if (D.baslik[anahtar] == null) D.baslik[anahtar] = D.mod === 'mik' ? '' : D.soz;
    function boya() { if (!sayfada) return; sayfaCiz(tuval, { sayfa: D.sayfa, baslik: D.baslik[anahtar].trim(), imza: D.imza.trim(), satirlar: s, mik: D.mod === 'mik' }); tuval.setAttribute('aria-label', SAYFA[D.sayfa].ad + ' sayfasında şiirin: ' + duzMetin().join(' / ')); }
    var secici = el('fieldset', { class: 'ak-sec' }, [el('legend', {}, 'Sayfa')].concat(Object.keys(SAYFA).map(function (k) { return el('label', { class: 'ak-' + k }, [el('input', { type: 'radio', name: 'ak-sayfa', value: k, checked: D.sayfa === k, onchange: function () { D.sayfa = k; sakla(); boya(); } }), el('span', { class: 'ak-renk', 'aria-hidden': 'true' }), SAYFA[k].ad]); })));
    function kutu(ad, id, deger, uz, yaz) { var i = el('input', { class: 'alan', id: id, maxlength: uz, autocomplete: 'off', value: deger, oninput: function () { yaz(this.value); sakla(); boya(); } }); return el('p', { class: 'ak-kutu' }, [el('label', { for: id }, ad), i]); }
    var bas = kutu('Başlık', 'ak-baslik', D.baslik[anahtar], 32, function (x) { D.baslik[anahtar] = x; }), im = kutu('İmza (istersen)', 'ak-imza', D.imza, 24, function (x) { D.imza = x; });
    var h3 = el('h3', { tabindex: '-1' }, 'Şiirine bir sayfa seç');
    alan.replaceChildren(h3, el('div', { class: 'ak-masa' }, [tuval, el('div', { class: 'ak-ayar' }, [secici, bas, im])]),
      el('div', { class: 'at-dugmeler' }, [dugme('dugme', [a.ikon('download'), 'Resim olarak indir'], function () { a.png(tuval, 'siirim-' + kucuk(anahtar === '*' ? 'buzdolabi' : anahtar).replace(/[^a-zçğıöşü]+/g, '-')); }), dugme('dugme ikincil', [a.ikon('pencil'), 'Dizelere dön'], function () { ciz(); odak(alan.querySelector(D.mod === 'mik' ? '.ak-raf.acik .ak-no' : '.ak-dize.acik textarea')); alan.scrollIntoView({ block: 'nearest', behavior: 'auto' }); }), dugme('dugme ikincil', 'Bitir', son)]));
    a.guvenli(bas.lastChild); a.guvenli(im.lastChild); boya(); odak(h3); kok.scrollIntoView({ block: 'start', behavior: 'auto' });
    if (document.fonts && document.fonts.load) document.fonts.load('700 40px Literata', 'aığşİ').then(boya, function () {});
  }
  // Şiirin içinde adı geçen duygular (seçilen sözcük en başta); kapanışta deftere eklenebilir
  function gecenDuygular(metin, ilk) {
    var t = ' ' + kucuk(metin), d = ilk ? [ilk] : [];
    DO.duygular.forEach(function (x) { var c = coz(SOZLER[x.ad].m.split(',')[0]); if (d.indexOf(x.ad) < 0 && (t.indexOf(' ' + c.k) >= 0 || c.y && t.indexOf(' ' + c.y) >= 0)) d.push(x.ad); });
    return d.slice(0, 3);
  }
  function son() {
    var m = duzMetin(), mik = D.mod === 'mik', ad = !mik && DO.duygu(D.soz) ? D.soz : '', n = mik ? 0 : harfler().length, d = gecenDuygular(m.join(' '), ad); sakla(true);
    var metin = mik ? m.length + ' satırlık bir buzdolabı şiiri kurdun. Dağınık sözcükler yan yana gelince yeni bir şey söyledi.' : '“' + D.soz + '” sözcüğü ' + m.length + ' dizeye açıldı.' + (m.length < n ? ' Boş kalan harfler seni bekler; istediğin zaman çekmeceden yeniden açabilirsin.' : '');
    if (!d.length) metin += ' Şiirinde hangi duygu gizli? Adını koymak istersen duygu defterine bakabilirsin.';
    a.bitir({ baslik: 'Şiirin hazır', metin: metin + ' Bir kez de sesli oku; kulağına takılan yeri değiştirebilirsin.', duygular: d, not: 'Şiirim' + (ad ? ' (' + ad + ')' : '') + ': ' + m.join(' / ') });
  }
  ciz();
  return function () { sayfada = false; surukle = null; };
  }
});
