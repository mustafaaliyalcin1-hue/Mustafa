// KARIŞIM KAZANI — iki duygu şişesi kazana dökülür, renkler akarak karışır.
// duygu: sıvı rengi, sıfat hâli
var D={};'Kaygı,5b86c9,kaygılı;Tedirginlik,86b9d6,tedirgin;Kararsızlık,8d95dc,kararsız;Öfke,e2492a,öfkeli;Yalnızlık,2b5688,yalnız;Özlem,36a398,özlemli;Üzüntü,3a7db8,üzgün;Şefkat,f2a88e,şefkatli;Merak,efb022,meraklı;Heyecan,f67d26,heyecanlı;Hayret,f8e06a,şaşkın;Utanç,ea86a6,mahcup;Suçluluk,8b5587,;Pişmanlık,ad6c69,pişman;Kıskançlık,93b235,kıskanç;Hayal kırıklığı,7b8198,hevesi kırık;Umut,62bf6d,umutlu;Sevinç,ffcb38,sevinçli;Gurur,b5449a,gururlu;Rahatlama,a3dcc5,ferah;Minnettarlık,d8883f,minnettar;Hayranlık,a885e4,'.split(';').forEach(s=>{var p=s.split(',');D[p[0]]=['#'+p[1],p[2]]});
// Tarifler. "#Duygu" altında: ikinci duygu | ad önerileri | sahne | kazanın notu
var T=[],ILK;`#Kaygı
Umut|Titrek umut;Umutlu endişe;Kalp çarpıntılı bekleyiş|Elif seçmelere adını yazdırdı. Listeyi düşündükçe midesi sıkışıyor, ama spor ayakkabısını da çantasından çıkarmıyor.|Kaygı “ya olmazsa” derken umut aynı anda “ya olursa” diyebilir.
Heyecan|Kelebekli telaş;Perde arkası hâli;Kıpır kıpır endişe|Perde birazdan açılacak. Baran’ın elleri soğuk, bir yandan da ilk repliğini söylemek için sabırsızlanıyor.|İkisi de kalbini hızlandırabilir. Aklından geçen cümle hangisinin baskın olduğunu sezdirebilir.
Sevinç|Ürkek mutluluk;Nazar değmesin hâli;Avuçta tutulan sevinç|Zeynep’in kedisi iki gün sonra eve döndü. Zeynep onu kucağından indirmiyor, gözü de açık kalan pencerede.|Sevindiğin şeyi kaybetmekten çekinmek, sevincini daha az gerçek yapmaz.
Şefkat|Koruyucu telaş;Balkon bekçiliği;Pır pır eden sevgi|Kardeşi okula ilk kez tek başına yürüyor. Emir balkondan el salladı, o köşeyi dönene kadar içeri girmedi.|Birini önemsemek, bazen onun adına endişelenmek gibi görünür.
#Tedirginlik
Merak|Kapı aralığı hissi;Temkinli merak;Parmak ucunda keşif|Yeni evin bodrumundan bir tıkırtı geliyor. Asya merdiveni ağır ağır iniyor, her basamakta durup dinliyor.|Tedirginlik adımını yavaşlatır, merak yine de bir adım daha attırır.
Umut|Eşikteki umut;Yeni sayfa ürpertisi;Çekingen umut|Miran yeni okulunun kapısında duruyor. Kimseyi tanımıyor, ama bahçede onun da sevdiği oyun oynanıyor.|Bilmediğin bir yer aynı anda hem yabancı hem davetkâr gelebilir.
Rahatlama|Yanlış alarm;Boşa kasılan omuz;Çözülen düğüm|Öğretmen “Dersten sonra bana uğra” dedi. Meğer unuttuğu şemsiyeyi verecekmiş. Levent kapıdan gülerek çıktı.|Tedirginlik bir anda gitmeyebilir. Bedenin haberi biraz geç alabilir.
#Kararsızlık
Merak|Çatallı merak;Hangisi acaba hâli;İki kapılı istek|İki kitap da ilgisini çekti, alma hakkı bir tane. Ömer birinin ilk sayfasını okuyup ötekine dönüyor.|İki yolu da merak etmek, seçememekten farklı bir şey anlatıyor olabilir.
Özlem|İki yerli yürek;Bölünmüş özlem;Açık bavul|Yazın köye mi gidecek, burada mı kalacak? Berat ninesini özlüyor, arkadaşlarını da şimdiden özlüyor gibi.|Kalbin iki yere birden ait olabilir.
#Öfke
Üzüntü|Kırgınlık;Yanık üzüntü;Boğazda düğüm|En yakın arkadaşı Defne’nin doğum gününü unuttu. Defne telefonu yastığın altına itti, sonra çıkarıp yeniden baktı.|Bazen öfke önde durur, üzüntü arkasında bekler. “Kırgınlık” ikisini birlikte taşır.
Şefkat|Kaşları çatık sevgi;Kızgın kucak;Sert kabuklu şefkat|Kardeşi topun peşinden yola fırladı. Can ona bağırdı, sonra elini hiç bırakmadan karşıya geçirdi.|Kızgınlığın altında korumak istediğin biri olabilir.
Utanç|Kızaran kızgınlık;Kulakları yanan öfke;Çarpılan kapak|Okurken dili sürçtü, arka sıradan gülüşme geldi. Toprak kitabın kapağını sertçe kapattı.|Utanç saklanmak, öfke karşı çıkmak ister. İkisi birden gelince ne yapacağını şaşırabilirsin.
Umut|Kıvılcım;Kolları sıvamış kızgınlık;Değiştirme isteği|Parktaki salıncak aylardır kırık. İpek söylenmeyi bıraktı, belediyeye bir dilekçe yazmaya başladı.|Öfke neyin yanlış olduğunu, umut neyin düzelebileceğini gösterebilir.
Kıskançlık|Ekşi öfke;Kaynayan karşılaştırma;Paylaşılmayan alkış|Ödevi birlikte yaptılar, övgüyü yalnızca arkadaşı aldı. Selin buna kızıyor, o övgüyü kendisi de istiyor.|Burada iki ayrı istek var: adil davranılması ve görülmek.
#Yalnızlık
Özlem|Boş sandalye hissi;Simidin yarısı;Uzak ses|En yakın arkadaşı başka şehre taşındı. Deniz teneffüste yine aynı banka oturuyor, simidini tek başına yiyor.|Yalnızlık “yanımda kimse yok”, özlem “yanımda o yok” der.
Rahatlama|Güzel tenhalık;Kendine kalma;Sessiz ferahlık|Misafirler gitti, ev sustu. Ada odasının kapısını kapatıp halıya uzandı. Biraz ıssız, çokça iyi.|Tek başına kalmak kimi zaman eksiklik, kimi zaman dinlenmedir.
Umut|Boş bırakılan sandalye;Aralık kapı;Tek kişilik umut|Barış yemekhanede tek başına oturuyor. Çantasını karşıdaki sandalyeye koymadı. Belki biri gelir.|Umut bazen küçük bir yer açmak kadar sessizdir.
#Özlem
Sevinç|Gülen hasret;Buruk kavuşma;Telefon sıcaklığı|Dedesinin sesini duyunca Nil’in yüzü güldü. Telefonu kapatınca oda bir an fazla sessiz geldi.|Kısa bir kavuşma özlemi hem dindirebilir hem hatırlatabilir.
Üzüntü|Hüzün;İnce sızı;Arka cam|Eski mahallelerinden geçtiler. Bakkalın yerinde başka bir dükkân vardı. Onur uzun süre arka camdan baktı.|Her özlem üzgün değildir. Geri dönmeyecek şeyleri özlerken üzüntü de gelebilir.
Umut|Takvimdeki çember;Sayılı gün;Yol gözleme|Babası iş için uzakta, cuma günü dönüyor. Hazal takvimde cumayı yuvarlak içine aldı.|Kavuşma günü belli olunca özlemin yanına beklemenin tadı eklenir.
#Üzüntü
Sevinç|Buruk sevinç;Gözü yaşlı gülüş;Güneşli yağmur|Okulun son günü. Sınıf fotoğrafında Elvan da gülüyor. Sonra herkes birbirine biraz daha uzun sarılıyor.|“Buruk”, ağızda kekre bir tat bırakan şeyler için de söylenir. Bu sevincin tadı da öyle.
Şefkat|Birlikte susma;Yumuşak keder;Omuz veren üzüntü|Arkadaşının muhabbet kuşu kaçmış. Tuna ne diyeceğini bilemedi, yanına oturup suyunu uzattı.|Bir başkası için üzülmek, ona yaklaşmanın başlangıcı olabilir.
Rahatlama|Yağmur sonrası;Yorgun hafiflik;İçini dökme|Pelin olanları sonunda ablasına anlattı. Gözleri hâlâ ıslak, ama derin bir nefes alabildi.|Anlatmak üzüntüyü silmeyebilir, yine de taşımayı kolaylaştırabilir.
#Şefkat
Gurur|Göğsü kabaran sevgi;Kanat altından bakış;Uzaktan alkış|Kardeşi bisikleti ilk kez desteksiz sürdü. Ceren arkasından koşmayı bıraktı, durup izledi.|Gurur yalnızca kendi emeğinden gelmez, sevdiğin birinin emeğinden de gelebilir.
Suçluluk|Gecikmiş ilgi;Onarma isteği;Uzatılan el|Koray arkadaşının bütün gün hasta olduğunu akşam öğrendi. Fark etmediğine üzüldü, hemen “Nasılsın?” yazdı.|Suçluluk geriye baktırır, şefkat şimdi ne yapabileceğini düşündürür.
#Merak
Heyecan|Paket açma hâli;Kıpırdayan soru;Keşif telaşı|Mikroskopta sıra ona geldi. Derya gözünü merceğe yaklaştırırken nefesini tuttu.|Merak soruyu sorar, heyecan cevabı bekleyemez.
Utanç|Yarım kalkan parmak;Fısıltılı merak;Sorulamayan soru|Konuyu anlamadı, nedenini çok merak ediyor. Mert’in parmağı yarıya kadar kalktı, sonra saçını düzeltti.|Aynı soruyu içinden geçiren başka biri de olabilir.
Hayret|Gözleri büyüten soru;Bu nasıl oldu hâli;Çözülecek sır|Çektiği gece fotoğrafında hiç görmediği bir ışık çizgisi var. Yağmur ekranı büyütüp yeniden bakıyor.|Hayret bir anda gelir, merak onun ardından araştırmaya başlar.
#Heyecan
Hayal kırıklığı|Sönen balon;Yarım kalan geri sayım;Kapanan perde|Bütün gece kar bekledi. Sabah perdeyi hızla açtı, sokak yalnızca ıslaktı. Poyraz perdeyi yavaşça kapattı.|Heyecanın boyu, düşerken de hissedilir.
#Hayret
Hayranlık|Nefes kesen beğeni;Kapıda kalakalma;Büyülenme|Sessiz sıra arkadaşı müzik odasında bağlama çalıyormuş. Alya kapıda, elinde kitapla kalakaldı.|Tanıdığını sandığın biri seni hâlâ şaşırtabilir.
Sevinç|Kapıdaki sürpriz;Beklenmedik güneş;Gözlerine inanamama|Zil çaldı. Kapıda, haftaya gelecek sandığı kuzeni duruyordu. Aslı önce sustu, sonra çığlık attı.|Beklemediğin güzel şeylerde şaşkınlık, sevincin önünden koşabilir.
#Utanç
Minnettarlık|Mahcup teşekkür;Kısık sesli teşekkür;İyilik ağırlığı|Kantinde parası çıkışmadı, arkasındaki çocuk üstünü tamamladı. Gökçe kısık sesle “Çok sağ ol” dedi.|Yardım almak hem iyi gelebilir hem insanı sıkabilir. İkisi de anlaşılır.
Sevinç|Saklanan gülümseme;Pembe mutluluk;Övgü mahcubiyeti|Öğretmen resmini panoya astı, herkes dönüp baktı. Duru gözlerini kaçırdı, ama gülümsemesini saklayamadı.|Bakışlardan sıkılıp övgüye sevinmek aynı ana sığabilir.
#Suçluluk
Rahatlama|Yerinden kalkan taş;İtiraf ferahlığı;Hafifleyen yük|Vazoyu kendisinin kırdığını akşam yemeğinde söyledi. Daha kimse cevap vermeden Ilgın hafiflediğini fark etti.|Doğruyu söylemek sonucu değiştirmese de saklamanın yükünü azaltabilir.
Sevinç|Gölgeli sevinç;Kısılan sevinç;Yarısı saklı haber|Umay takıma girdi, en yakın arkadaşı giremedi. Haberi verirken sesini alçalttı.|Sevinmen arkadaşını önemsemediğin anlamına gelmez.
#Pişmanlık
Umut|İkinci deneme;Dikişli başlangıç;Gönder tuşu|“Haksızlık ettim, konuşabilir miyiz?” Nazlı mesajı üç kez okudu, sonra gönderdi ve ekrana baktı.|Pişmanlık geçmişte kalan bir şeyi, umut önündeki adımı gösterir.
Gurur|Zor özür;Geç gelen cesaret;Eğilip kalkan baş|Sena özür dilemek için iki gün bekledi. Keşke daha erken olsaydı, diyor. Yine de yapabildiğine seviniyor.|Hatanı görüp adım atmak da emek ister.
#Kıskançlık
Hayranlık|Gıpta;İmrenme;Yıldıza bakma|Arkadaşının çizimleri su gibi akıyor. Bora sayfadan gözünü alamıyor, içinden “Ben de böyle çizebilsem” diyor.|Gıpta, birindeki güzel şeyi onda eksilsin istemeden kendin için de dilemektir.
Suçluluk|Mahcup imrenme;Gizli diken;İçe saklanan “oh”|Rakip gördüğü arkadaşı elenince Doğa içinden “Oh” dedi. Hemen ardından bunu düşündüğü için sıkıldı.|Bir duygunun gelmesi ile ona göre davranmak aynı şey değildir.
Şefkat|Yeni kardeş hâli;Paylaşılan kucak;İki uçlu sevgi|Herkes bebeğin başında. Ela onun minik eline parmağını uzattı, sonra “Bana da bakın” der gibi öksürdü.|Birini sevip onun gördüğü ilgiyi istemek birbirini bozmaz.
#Hayal kırıklığı
Umut|Yamalı umut;Yeni tohum;Bir dahaki sefere|Fidesi soğukta kurudu. Çınar saksıyı kaldırmadı, toprağı havalandırıp yeni bir tohum bıraktı.|Umut, kırıklığın geçmesini beklemeden de filizlenebilir.
Rahatlama|Buruk hafiflik;Bitti gitti hâli;Boşalan cumartesi|Takım elendi. İdil üzgün, ama haftalar sonra ilk kez cumartesi sabahı erken kalkmayacak.|İstediğin şey bile seni yormuş olabilir.
Minnettarlık|Nazik burukluk;Paketteki incelik;Yutkunan teşekkür|Paketten istediği kitap değil, başkası çıktı. Ekin halasının ne kadar aradığını biliyor. “Teşekkür ederim” derken yutkundu.|Hediyeye üzülüp düşünülmüş olmaya sevinebilirsin.
#Sevinç
Minnettarlık|Taşan teşekkür;İki kez sağ ol;Elden ele iyilik|Kaybettiği cüzdanı biri kantine bırakmış, içinde her şey duruyor. Tuğba tanımadığı o kişiye bir not astı.|Sevinç bazen kime gideceğini arar. Teşekkür ona bir adres verir.
#Gurur
Minnettarlık|El birliği kıvancı;Paylaşılan başarı;Teşekkürlü gurur|Bilim fuarında projeleri çok ilgi gördü. Mercan anlatırken sık sık “Bunu Işıl buldu” dedi.|Kendi emeğini görmek, yardım edenleri görmeyi engellemez.
#Hayranlık
Umut|Bir gün ben de;Uzaktaki ışık;Yol gösteren beğeni|Büyük sınıflardan biri tek başına bir oyun yazmış. Nehir oyundan çıkınca defterinin ilk sayfasına “Sahne 1” yazdı.|Hayranlık yukarı baktırır, umut oraya bir merdiven düşünür.
#Kaygı
Merak|Kâğıdın ucundan bakma;Çekingen merak;Ya ne çıkacak hâli|Sınav kâğıtları dağıtılıyor. Kaan kâğıdını ters çevirip sıraya koydu, sonra ucunu azıcık kaldırıp baktı.|Sonucu bilmek istemek ile bilmekten çekinmek aynı anda gelebilir.
#Tedirginlik
Heyecan|İlk gün kıpırtısı;Basamaktaki duraksama;Ürkek sabırsızlık|Kampa ilk kez ailesiz gidiyor. Efe çantasını üç kez kontrol etti, otobüsün kapısında bir an durup öyle bindi.|Yeni bir şeye başlarken geri çekilme ve ileri atılma isteği birlikte gelebilir.
#Kararsızlık
Suçluluk|İki söz arası;Bölünen cumartesi;Hangisine hayır hâli|Aynı güne iki davet düştü: kuzeninin doğum günü ve arkadaşının maçı. Arda ikisine de “Bakarım” dedi, telefonu elinden bırakamıyor.|Seçmek zorlaşır, çünkü birini seçmek ötekini kırmak gibi gelir. Durumu açıkça söylemek yükü hafifletebilir.
#Öfke
Hayal kırıklığı|Bozulan plan;Sönen hevesin öfkesi;Dolaba itilen çanta|Hafta sonu için söz verilen gezi son anda iptal oldu. Yiğit hazırladığı çantayı dolabın dibine itti.|Çok beklediğin bir şey olmayınca kırıklık, öfkenin sesiyle konuşabilir.
Suçluluk|Geri alınamayan söz;Dilin ucundaki özür;Soğuyan kızgınlık|Tartışırken ağzından ağır bir söz çıktı. Melis hâlâ haklı olduğunu düşünüyor, o cümle için ise “Keşke söylemeseydim” diyor.|Haklı olmak ile kırıcı olmak ayrı şeylerdir. İkisini ayırmak özür dilemeyi kolaylaştırabilir.
#Yalnızlık
Kıskançlık|Camın dışı;Davetsiz kalma;Uzaktan izlenen kahkaha|Arkadaşları hafta sonu buluşmuş, fotoğrafları gruba atmışlar. Sude fotoğrafı büyüttü, sonra telefonu ters çevirdi.|Burada istenen şey belki o gün değil, oraya ait olmaktır.
#Özlem
Minnettarlık|Tatlı hatıra;İyi ki dedirten özlem;Saklanan not|Eski öğretmeninin defterine yazdığı notu buldu. İrem notu okudu, katlayıp kalemliğine koydu.|Özlediğin şey sana iyi gelmişse, özlemin içinde bir teşekkür de bulunabilir.
#Üzüntü
Gurur|Başı dik veda;Islak gözlü alkış;Emeğin hatırı|Final maçını kaybettiler. Alp soyunma odasında sessizdi, formasını yine de özenle katladı.|Sonuç üzebilir, verdiğin emek yine de senindir.
#Heyecan
Gurur|Adını duyma anı;Dizleri titreyen kıvanç;Sahne ışığı|Törende adı okundu. Lara sahneye yürürken dizleri titriyordu, belgeyi alırken sırtı dimdikti.|Emeğinin görülmesi hem kalbini hızlandırabilir hem seni dikleştirebilir.
Sevinç|Coşku;Yerinde duramama;Taşan kıpırtı|Yarın sınıfça geziye gidiyorlar. Bade çantasını akşamdan hazırladı, yatakta bir sağa bir sola döndü.|Sevinç olanı kutlar, heyecan olacak olanı bekler. İkisi birleşince yerinde durmak zorlaşır.
#Utanç
Suçluluk|Yere bakan özür;Kızaran pişmanlık;Göz göze gelememe|Şaka diye söylediği söz arkadaşını herkesin içinde kırdı. Kuzey ertesi gün onunla göz göze gelemedi.|Utanç “Ben nasıl biriyim?” diye, suçluluk “Ne yaptım?” diye sorar. İkinci soru onarmak için bir yol gösterebilir.
Rahatlama|Birlikte gülme;Geçen kızarıklık;İnen omuzlar|Sunumda slaytları karıştırdı, bir an dondu. Sonra kendi hâline güldü, sınıf da onunla güldü. Tolga kaldığı yerden devam etti.|Utanç saklandıkça büyüyebilir. Paylaşılınca hafiflediği de olur.
#Kıskançlık
Üzüntü|Buruk bakış;İçe batan karşılaştırma;Kenarda kalma|En yakın arkadaşı yeni biriyle çok iyi anlaşıyor. Yaren onların gülüşmesini izlerken çantasının fermuarıyla oynuyor.|Kıskançlığın altında bazen kaybetme korkusu, bazen de şimdiden özlemek vardır.
#Minnettarlık
Şefkat|Sıcak teşekkür;Çorba buharı;Karşılık verme isteği|Hasta yatarken babaannesi çorba getirdi. Güneş iyileşince ona papatya çayı demledi.|İyilik görmek, iyilik yapma isteğini uyandırabilir.
#Rahatlama
Gurur|Derin nefesli kıvanç;Bitiş çizgisi;Yapabildim hâli|Haftalardır çalıştığı parçayı dinletide hatasız çaldı. Sarp yerine otururken omuzları indi, yüzü aydınlandı.|Zor bir işi bitirince önce yük kalkar, sonra emeğini fark edersin.`.split('\n').forEach(s=>{if(s[0]=='#'){ILK=s.slice(1);return}var p=s.split('|');T.push({a:ILK,b:p[0],ad:p[1].split(';'),soz:p[2],not:p[3]})});
function S(e,k,v){e.setAttribute(k,v)}
function anahtar(a,b){return[a,b].sort().join('+')}
var BAS=['Servis durağında beklerken ','Kantin sırasında ','Karne günü eve giderken ','Akrabalar gelmeden az önce ','Antrenmandan çıkınca ','Telefonu kapattıktan sonra ','Eski bir fotoğrafa bakarken ','Sınıf listesi asıldığında ','Otobüste cam kenarında otururken ','Zil çalmadan hemen önce '];
var M=Math,PS={preventScroll:true},ORAN=[[3,1],[2,1],[1,1],[1,2],[1,3]];

/* Renk: OKLab içinde karışır ki çamurlaşmasın */
function lab(h){var c=[1,3,5].map(i=>M.pow(parseInt(h.substr(i,2),16)/255,2.2)),l=M.cbrt(.4122*c[0]+.5363*c[1]+.0515*c[2]),m=M.cbrt(.2119*c[0]+.6807*c[1]+.1074*c[2]),s=M.cbrt(.0883*c[0]+.2817*c[1]+.63*c[2]);return[.2105*l+.7936*m-.0041*s,1.978*l-2.4286*m+.4506*s,.0259*l+.7828*m-.8087*s]}
function karis(a,b,k){var x=lab(a),y=lab(b),g=1+1.2*k*(1-k),L=x[0]+(y[0]-x[0])*k,A=(x[1]+(y[1]-x[1])*k)*g,B=(x[2]+(y[2]-x[2])*k)*g,l=M.pow(L+.3963*A+.2158*B,3),m=M.pow(L-.1056*A-.0639*B,3),s=M.pow(L-.0895*A-1.2915*B,3);return[4.0767*l-3.3077*m+.231*s,-1.2685*l+2.6098*m-.3413*s,-.0042*l-.7034*m+1.7076*s].map(v=>M.round(255*M.pow(M.max(0,M.min(1,v)),1/2.2)))}

/* Çizimler. Her kümenin şişesi ayrı biçimde: [gövde, sıvı] */
function B(d,r){return '<path d="'+d+'" fill="#'+r+'"/>'}
function C(d,r,w){return '<path d="'+d+'" fill="none" stroke="#'+r+'" stroke-width="'+w+'" stroke-linecap="round"/>'}
var SISE={gerilim:['M19 12v9l-6 9v23q0 4 4 4h14q4 0 4-4V30l-6-9v-9z','M15 34h18v19q0 2-2 2H17q-2 0-2-2z'],ofke:['M20 12v11a17 17 0 1 0 8 0V12z','M9.5 36h29a15 15 0 1 1-29 0z'],bag:['M18 12v8q-10 4-10 14 0 12 16 23 16-11 16-23 0-10-10-14v-8z','M10 34h28q-1 11-14 20.500Q11 45 10 34z'],kesif:['M19 12v14L7 51q-2 6 4 6h26q6 0 4-6L29 26V12z','M15.5 37h17L39 51.500q1 3.5-3 3.500H12q-4 0-3-3.500z'],kendilik:['M19 12v8h-6q-4 0-4 4v29q0 4 4 4h22q4 0 4-4V24q0-4-4-4h-6v-8z','M11 31h26v22q0 2-2 2H13q-2 0-2-2z'],umut:['M19 12v7q0 5-6 11-7 7-5 17 2 10 12 10h8q10 0 12-10 2-10-5-17-6-6-6-11v-7z','M12.5 34h23q4 6 2.5 12-2 9-10 9h-8q-8 0-10-9-1.5-6 2.5-12z']};
function sise(ad,ek){var k=SISE[DO.duygu(ad).kume];return '<path d="'+k[0]+'" fill="#dcefee" fill-opacity=".22" stroke="#dcefee" stroke-width="1.6"/><path class="kk-sivi" d="'+k[1]+'" fill="'+D[ad][0]+'"/><path d="M'+(k==SISE.kesif?'14 47l4-8':'14.5 38v9')+'" stroke="#fff" stroke-opacity=".65" stroke-width="2.2" stroke-linecap="round"/>'+(ek||'')}
function kucuk(ad,ek){return '<svg viewBox="0 0 48 60" aria-hidden="true">'+sise(ad,B('M18 5.500h12l-1.5 8h-9z','b98350')+(ek||''))+'</svg>'}
// Bakır kazan (400x300); p: svg kimlik ön eki
function gecis(id,r){return '<linearGradient id="'+id+'>'+r.split(' ').map(x=>{x=x.split(':');return '<stop offset="'+x[0]+'" stop-color="#'+x[1]+'"/>'}).join('')+'</linearGradient>'}
function kazan(p){
 var v='',i,x,y;for(i=0;i<26;i++){x=84+i*47%236;y=180+i*29%62;if(M.abs(x-200)<128-(y-170)*.7)v+='<ellipse cx="'+x+'" cy="'+y+'" rx="8" ry="6"/>'}
 return '<defs>'+gecis(p+'b"','0:5d2818 .2:b05c30 .36:e8a467 .62:b8622f 1:4f2115')+gecis(p+'a"','0:9a4d2a .34:ffd09a .7:d3824a 1:8a4124')+'<radialGradient id="'+p+'k"><stop stop-color="#ffb347" stop-opacity=".85"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient></defs><ellipse cx="200" cy="272" rx="170" ry="34" fill="url(#'+p+'k)"/><g class="kk-alev" fill="#f47b2a"><path d="M118 284q-16-20 0-46 4 16 12 20 2-10 0-18 20 20 8 44z"/><path d="M262 284q-10-20 4-42 2 10 8 14 6-10 4-22 20 26 6 50z"/>'+B('M178 288q-12-14 2-34 4 10 12 12 4-8 2-16 22 18 12 38z','ffb84d')+'</g>'+
 '<path d="M66 122C44 172 60 228 118 250q82 22 164 0c58-22 74-78 52-128z" fill="url(#'+p+'b)"/><g fill="#3d170d" opacity=".13">'+v+'</g><g fill="none" stroke-linecap="round">'+C('M61 168q139 58 278 0','6b301b',3)+'<path d="M96 183q104 32 208 0" stroke="#ffd9a8" stroke-width="6" stroke-dasharray="0 53"/>'+C('M66 140q-34 2-30 30 4 22 26 12M334 140q34 2 30 30-4 22-26 12','7a3a20',8)+C('M62 138q-31 3-28 30M338 138q29 3 28 26','e39a5f',2.5)+'</g>'+
 '<ellipse cx="200" cy="118" rx="139" ry="51" fill="url(#'+p+'a)"/><ellipse cx="200" cy="119.5" rx="128" ry="43.5" fill="#3a160d"/>'+B('M84 292q-6-26 18-32 26-4 32 14 4 14-6 20zM270 292q-10-16 4-28 20-12 38 2 14 14 4 28zM164 298q-4-20 14-24 26-6 42 4 14 8 8 20z','525d67')+B('M92 272q8-10 26-6-14 2-26 6zM280 270q12-8 26 0-14-2-26 0zM176 282q14-8 36-2-20-2-36 2z','8a959e');
}
function agac(x,o){return '<path transform="translate('+x+') scale('+o+')" d="M-3 0v-12h-12L-9-28h-4L0-56l13 28H9l6 16H3V0z" fill="#33694f"/>'}
function ada(x,y,o){return '<g transform="translate('+x+' '+y+') scale('+o+')">'+B('M-60 0L-40 22l14 6 12 26 14 14 10-22 18-10 12-20L60 0z','343a42')+B('M-62 0q22-13 62-12t62 12q-30 9-62 8t-62-8z','5d8f5a')+agac(-26,.62)+agac(22,.8)+'</g>'}
var ARKA='<defs>'+gecis('kk-g" x2="0" y2="1"','0:0e303d .5:2f6671 .84:d9a37d')+'</defs><path d="M0 0h900v330H0z" fill="url(#kk-g)"/>'+C('M60 40h0M150 24h0M248 58h0M420 14h0M520 46h0M590 20h0M670 70h0M866 84h0M30 110h0','fdf0cf',3)+'<circle cx="748" cy="70" r="36" fill="#f3dfb3"/>'+C('M736 60h0M760 80h0','dcc48f',15)+ada(210,128,.9)+ada(655,150,.62)+ada(300,176,.4)+
 ''+B('M0 250q120-16 250 0t300-2 350 0v82H0z','3f6f4c')+B('M0 268q160-14 330 0t570-4v66H0z','345d42')+C('M40 292q-2-10-8-14m8 14q1-12 6-17M300 268q-2-9-7-12m7 12q2-10 6-13M610 268q-2-9-7-12m7 12q2-10 6-13M664 306q-2-9-7-12m7 12q2-10 6-13','6fa468',2.5)+
 // solda fenerli ağaç, sağda tezgâh ve açık defter
 C('M92 286q12-50 4-96l-26-30M97 214l34-34','4b3022',13)+'<g fill="#d8923f"><circle cx="62" cy="142" r="38"/><circle cx="104" cy="116" r="42"/><circle cx="144" cy="150" r="34"/></g><g fill="#efb35a"><circle cx="54" cy="130" r="22"/><circle cx="102" cy="100" r="25"/><circle cx="146" cy="138" r="18"/></g>'+C('M158 178v18M40 174v24','33231a',2)+'<path d="M149 196h18v22h-18zM31 198h18v22H31z" fill="#ffe3a0" stroke="#6b4429" stroke-width="3" stroke-linejoin="round"/>'+
 C('M704 246v44M856 246v44','4b3022',11)+B('M688 232h184v15H688z','8a5a36')+B('M688 232h184v5H688z','b98350')+B('M712 230q24-12 44-2 22-10 44 2l6-24q-28-10-50 1-24-11-38-1z','f7ecd2')+C('M756 228v-21M722 212q14-4 26 1M720 219q14-4 27 1M764 213q14-5 28-1M764 220q14-5 30-1','a98d5f',1.8);
var KAPAK='<svg viewBox="0 0 320 180"><g transform="scale(.5455) translate(-200)">'+ARKA.replace(/kk-/g,'kkk-')+'</g><g transform="translate(24 3) scale(.68 .59)">'+kazan('kkk-')+'<ellipse cx="200" cy="124" rx="122" ry="38" fill="#7f6fc0"/>'+B('M78 124c0-22 58-38 122-38 60 0 100 14 100 32 0 17-40 28-86 28-36 0-64-9-64-20 0-10 22-17 46-17 20 0 34 5 34 11 0 5-10 8-20 8 8 7-34 6-34-3 0-3 6-7 18-8-22-1-32 5-32 10 0 8 26 13 52 13 38 0 70-9 70-22 0-15-40-25-86-25-54 0-94 13-94 30 0 21 52 34 116 34-80 6-142-11-142-33z','ffcb38')+B('M322 124c0 22-52 38-116 38 70-6 108-20 108-38 0-8-4-14-10-19 12 5 18 12 18 19z','4a7fd0')+'</g>'+C('M117 38q12 12 13 35','ffcb38',5)+C('M203 38q-12 12-13 37','5b86c9',5)+'<g transform="translate(98 28) rotate(118) scale(.9) translate(-24 -34)">'+sise('Sevinç')+'</g><g transform="translate(222 28) rotate(-118) scale(.9) translate(-24 -34)">'+sise('Kaygı')+'</g></svg>';

DO.atolye.ekle({
 id:'karisim-kazani',ad:'Karışım Kazanı',oda:'adlandir',ikon:'flask-conical',sure:'3 dk',sira:7,kapak:KAPAK,ozet:'İki duyguyu kazana dök, çıkan karışıma sahne ve ad bul.',
 kur:(kok,a)=>{
 var el=a.el,kayit=a.yukle({})||{},dizi=v=>Array.isArray(v)?v:[],defter=dizi(kayit.t).filter(x=>x&&D[x.a]&&D[x.b]&&x.ad),denendi=dizi(kayit.d);
 var Y='fdf3df',sec=[],hal='sec',kuyruk=[],bugun=[],kaydir,don=null,elde=false,birik=0;
 function q(s){return kok.querySelector(s)}
 function dugme(sinif,ic,f){return el('button',{type:'button',class:sinif,onclick:f},ic)}
 kok.innerHTML='<p class="giris">Bir anda iki duygu birden gelebilir. Raftan iki şişe seç, kazanda karıştır, çıkan şeye bir ad bul.</p><div class="kk-ocak"><div class="kk-ust"><div class="kk-sahne"><svg class="kk-arka" viewBox="0 0 900 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'+ARKA+'</svg><div class="kk-kazan"><svg viewBox="0 0 400 300" aria-hidden="true">'+kazan('kks-')+'</svg><canvas width="520" height="162" role="img"></canvas><svg class="kk-on" viewBox="0 0 400 300" aria-hidden="true"><g class="kk-buhar">'+C('M150 84q-14-16 0-32t0-34',Y,9)+C('M204 78q14-18 0-36t0-36',Y,9)+C('M252 86q-12-16 0-30t0-30',Y,9)+'</g><path class="kk-akis" fill="none" stroke-width="8" stroke-linecap="round"/><g class="kk-dok"/><g class="kk-kasik"><ellipse rx="17" ry="5" fill="none" stroke="#ffffff90" stroke-width="2"/>'+C('','5a3820',13)+C('','c08a54',9)+'</g></svg></div></div><div class="kk-bar"></div></div><div class="kk-dolap"></div></div>';
 var ocak=q('.kk-ocak'),cv=q('canvas'),bar=q('.kk-bar'),dolap=q('.kk-dolap'),dokG=q('.kk-dok'),akis=q('.kk-akis'),kasikG=q('.kk-kasik').children;
 var durum=el('p',{class:'kk-durum',role:'status'}),sayfa=el('section',{class:'kk-sayfa',hidden:true}),arsiv=el('section',{class:'kk-arsiv'});kok.append(sayfa,arsiv);

 /* Sıvı: küçük bir ızgarada akan iki alan. s: su payı, m: ikinci duygunun payı */
 var N=112,R=N/2-1,F=()=>new Float32Array(N*N),s=F(),m=F(),s2=F(),m2=F(),pal=new Uint8Array(387),SU=[120,163,160],kc=el('canvas',{width:N,height:N}),kx=kc.getContext('2d'),im=kx.createImageData(N,N),cx=cv.getContext('2d'),hiz=.5,kay=0,kayH=0,zaman=0,kasik,kabar=[],suGit;
 function damla(x,y,r,g,v,alan){for(var j=0;j<N;j++)for(var i=0;i<N;i++){var dx=(i-R)/R-x,dy=(j-R)/R-y,u=1-(dx*dx+dy*dy)/r/r;if(u>0)alan[j*N+i]+=(v-alan[j*N+i])*M.min(1,g*u)}}
 function adim(dt){
  zaman+=dt;var ax=.42*M.cos(zaman*.5),ay=.42*M.sin(zaman*.5),bx=.5*M.cos(2.6-zaman*.3),by=.5*M.sin(2.6-zaman*.3),t;
  for(var j=0;j<N;j++)for(var i=0;i<N;i++){
  var k=j*N+i,x=(i-R)/R,y=(j-R)/R,r=x*x+y*y;if(r>1.12)continue;
  var w=hiz*(1.25-r),vx=-y*w,vy=x*w,dx=x-ax,dy=y-ay,g=hiz*1.1/(1+22*(dx*dx+dy*dy));vx+=dy*g;vy-=dx*g;
  dx=x-bx;dy=y-by;g=hiz*1.6/(1+26*(dx*dx+dy*dy));vx-=dy*g;vy+=dx*g;
  dx=x-kasik.x;dy=y-kasik.y;g=1/(1+40*(dx*dx+dy*dy));vx+=kasik.vx*g;vy+=kasik.vy*g;
  x-=vx*dt;y-=vy*dt;r=x*x+y*y;if(r>.96){r=.98/M.sqrt(r);x*=r;y*=r}
  x=x*R+R;y=y*R+R;var ix=x|0,iy=y|0,p=iy*N+ix;x-=ix;y-=iy;var A=(1-x)*(1-y),B=x*(1-y),C=(1-x)*y,E=x*y;
  m2[k]=m[p]*A+m[p+1]*B+m[p+N]*C+m[p+N+1]*E;s2[k]=M.max(0,s[p]*A+s[p+1]*B+s[p+N]*C+s[p+N+1]*E-(suGit?dt*.55:0));
  }
  t=m;m=m2;m2=t;t=s;s=s2;s2=t;
  // İki duygu da kaybolmasın: iki yandan kendi renkleri gelir
  if(sec.length==2&&!kuyruk.length){damla(-.62,.1,.34,dt*2.2,0,m);damla(.62,-.1,.34,dt*2.2,1,m)}
 }
 function ciz(){
  var d=im.data,W=520,H=162,g;
  for(var k=0;k<N*N;k++){var v=(M.max(0,M.min(1,m[k]+kay))*128|0)*3,u=s[k],sag=M.min(k+1,N*N-1),alt=k+N<N*N?k+N:k,is=M.max(-34,M.min(46,(m[k]-m[alt]+(m[sag]-m[k])*.5+(s[k]-s[alt])*.6)*330));for(var c=0;c<3;c++)d[k*4+c]=pal[v+c]*(1-u)+SU[c]*u+is;d[k*4+3]=255}
  kx.putImageData(im,0,0);cx.drawImage(kc,1,1,N-3,N-3,0,0,W,H);
  kabar.forEach(b=>{var r=b.r*M.min(1,b.t*3);cx.beginPath();cx.ellipse(W/2*(1+b.x),H/2*(1+b.y),r,r*.62,0,0,7);cx.fillStyle='#fff3';cx.fill();cx.strokeStyle='#fffa';cx.lineWidth=1.5;cx.stroke()});
  cx.setTransform(W/2,0,0,H/2,W/2,H/2);g=cx.createRadialGradient(0,.1,.72,0,.06,1.02);g.addColorStop(0,'#1e0a0500');g.addColorStop(1,'#1e0a0580');cx.fillStyle=g;cx.fillRect(-1,-1,2,2);cx.resetTransform();
  var x=200+kasik.x*106,y=124+kasik.y*32,yol='M'+x+' '+y+'L'+(152+x*.5)+' '+(y-116);S(kasikG[0],'transform','translate('+x+' '+y+')');S(kasikG[1],'d',yol);S(kasikG[2],'d',yol);
 }
 // Şişe gelir, döker, çekilir
 function dokum(d){
  var y=d.i?-1:1,t=d.t,e=M.min(1,t/.4),z=M.max(0,(t-1.25)/.35),ak=t>.42&&t<1.25,u0=M.max(0,(t-1.05)/.2),u1=M.min(1,(t-.42)/.16);e=e*e*(3-2*e);
  dokG.style.opacity=M.min(1,e*2)*(1-z);S(dokG,'transform','translate('+(200-y*(74+(1-e)*60+z*40))+' '+(40-(1-e)*40-z*34)+') rotate('+y*118*e*(1-z*.6)+') scale(1.15) translate(-24 -34)');
  function n(k){return (200-y*(43-9*M.sqrt(k)))+' '+(56+66*k)}
  S(akis,'d',ak?'M'+n(u0)+'L'+n((u0+u1)/2)+' '+n(u1):'');return ak&&u1>=1;
 }
 function kabarcik(x,y){if(kabar.length>14)return;var c=M.random()*6.3,r=M.random()*(x==null?.75:.2);kabar.push({x:(x||0)+M.cos(c)*r,y:(y||0)+M.sin(c)*r,r:4+M.random()*8,t:0,o:.6+M.random()*1.2})}
 function kare(t,dt){
  var d=kuyruk[0],k,x,y;
  if(d){if(!d.t){dokG.innerHTML=sise(d.ad);S(akis,'stroke',D[d.ad][0])}d.t+=dt;hiz=1.1;
  if(dokum(d)){x=d.i?.28:-.28;damla(x,0,.5,dt*9,d.i,d.i?m:s);if(M.random()<.4)kabarcik(x,0)}
  if(d.t>.9&&!d.i)suGit=true;if(d.t>=1.6){kuyruk.shift();dokG.innerHTML='';barCiz()}
  }else if(don!=null){don+=dt;hiz=2.6;k=M.min(1,dt*14);x=kasik.x;y=kasik.y;kasik.x+=(.52*M.cos(don*6.2)-x)*k;kasik.y+=(.52*M.sin(don*6.2)-y)*k;kasik.vx=(kasik.x-x)*48;kasik.vy=(kasik.y-y)*48;if(M.random()<.12)kabarcik();if(don>2.7)bitti()}
  else{hiz+=(.5-hiz)*M.min(1,dt*1.5);if(!elde){kasik.vx*=.9;kasik.vy*=.9}if(M.random()<.025)kabarcik()}
  kay+=(kayH-kay)*M.min(1,dt*5);kabar=kabar.filter(b=>{b.t+=dt;var w=hiz*.9*dt,x=b.x;b.x-=b.y*w;b.y+=x*w;return b.t<b.o});
  adim(M.min(dt,.034));ciz();
 }
 // Hareket azaltılmışsa sıvı durağan
 function durgun(n){if(sec.length)s.fill(0);if(sec[1])for(var k=0;k<N*N;k++)m[k]=+(k%N>R);hiz=n>20?2:.8;while(n--)adim(.034);ciz()}
 function palet(){var x=D[sec[0]||'Umut'][0],y=sec[1]?D[sec[1]][0]:x;for(var i=0;i<129;i++)pal.set(karis(x,y,i/128),i*3)}
 function sifir(){kuyruk=[];dokG.innerHTML='';S(akis,'d','');kay=kayH=0;m.fill(0);s.fill(sec.length?0:1);suGit=false;kasik={x:.55,y:.1,vx:0,vy:0};palet();if(a.sakin)durgun(1);rafCiz();barCiz()}

 /* Raf */
 var siseler=DO.duygular.map(d=>{var b=dugme('kk-sise',null,()=>sisede(d.ad));b.dataset.ad=d.ad;b.innerHTML=kucuk(d.ad,'<g class="kk-kagit">'+C('M28 15q7 1 8 6','e9dcbd',1.4)+B('M31 20l9-1 3 13-10 2z','f7ecd2')+C('M34.5 25l5-.8M35.3 29l4-.7','8a6a3a',1.3)+'</g>');b.append(el('span',{},d.ad));return b}),bilgi=el('p',{class:'kk-bilgi'});
 dolap.append(el('div',{class:'kk-raf',role:'group','aria-label':'Duygu şişeleri'},siseler.concat(dugme('kk-sise kk-rast',[a.ikon('shuffle'),el('span',{},'Benim yerime iki şişe seç')],()=>{
  var k=T.filter(t=>!denendi.includes(anahtar(t.a,t.b))),t;if(!k.length)k=T;t=k[M.floor(M.random()*k.length)];sec=[];sifir();sisede(t.a);sisede(t.b);
 }))),bilgi);
 function bulunan(){return T.filter(t=>denendi.includes(anahtar(t.a,t.b))).length}
 function tarif(x,y){var k=anahtar(x,y);return T.find(t=>anahtar(t.a,t.b)==k)}
 function rafCiz(){
  siseler.forEach(b=>{var ad=b.dataset.ad,i=sec.includes(ad),h=sec.length==1&&!i&&!!tarif(sec[0],ad);S(b,'aria-pressed',String(i));b.classList.toggle('hazir',h);S(b,'aria-label',ad+(i?', kazanda. Geri almak için bas':h?', hazır tarifi var':''))});
  var n=bulunan();bilgi.textContent=(sec.length?'Seçtiğin şişeyi geri almak için ona bir daha dokun. ':'')+(n?T.length+' hazır tariften '+n+' tanesini buldun.':'Rafta '+T.length+' hazır tarif saklı.')+' Hazır tarifi olmayan ikililerde tarifi sen yazarsın.';
 }
 function sisede(ad){
  if(hal!='sec')return;var i=sec.indexOf(ad);if(i>=0){sec.splice(i,1);sifir();return}
  if(sec.length==2){a.bildir('Kazan iki duygu alıyor. Önce birini geri al.');return}
  i=sec.push(ad)-1;palet();a.nota([262,294,330,392,440][Object.keys(D).indexOf(ad)%5]*(i?1.5:1),1.1,{guc:.06});if(a.sakin)durgun(1);else kuyruk.push({ad:ad,i:i,t:0});rafCiz();barCiz();
 }

 /* Kazanın altındaki şerit */
 function yuva(i){var ad=sec[i],c=el('span',{class:'kk-yuva'+(ad?' dolu':'')});if(ad)c.innerHTML=kucuk(ad);c.append(ad||(i?'İkinci duygu':'İlk duygu'));return c}
 var git=dugme('dugme kk-git','Karıştır',()=>{a.nota(196,2.4,{guc:.05,tur:'triangle'});if(a.sakin){durgun(70);bitti();return}hal='don';don=0;barCiz()});
 function barCiz(){
  var hazir=hal=='sec'&&sec.length==2&&!kuyruk.length,x=sec[0],y=sec[1];ocak.dataset.hal=hal;cv.classList.toggle('kk-tut',hazir&&!a.sakin);S(cv,'aria-label',x?'Kazandaki sıvı: '+sec.join(' ve '):'Kazanda yalnızca su var');git.disabled=!hazir;
  if(hal=='tarif'){
  var yazi=el('strong'),f=()=>{var o=ORAN[+kaydir.value],t=o[0]==o[1]?'Eşit ölçüde '+x+' ve '+y:o[0]+' ölçü '+x+', '+o[1]+' ölçü '+y;yazi.textContent=t;S(kaydir,'aria-valuetext',t);kayH=(kaydir.value-2)*.18;if(a.sakin){kay=kayH;ciz()}};
  kaydir=el('input',{type:'range',min:0,max:4,value:2,'aria-label':'Sende hangisi ağır basardı?',oninput:f});f();bar.replaceChildren(yuva(0),el('div',{class:'kk-tarti'},[el('span',{},'Sende hangisi ağır basardı?'),kaydir,yazi]),yuva(1));return;
  }
  if(!git.isConnected)bar.replaceChildren(el('div',{class:'kk-yuvalar'}),durum,git);
  bar.firstChild.replaceChildren(yuva(0),'+',yuva(1));
  durum.textContent=hal=='don'?'Renkler birbirine dolanıyor.':!x?'Raftan ilk duyguyu seç.':!y?x+' kazanda. İkincisini seç. Kâğıtlı şişelerin hazır tarifi var.':kuyruk.length?'Şişeler boşalıyor.':a.sakin?'Şimdi karıştır.':'Şimdi karıştır. İstersen parmağını kazanın içinde gezdir.';
 }
 // Kaşığı elle çevirme
 a.dinle(cv,'pointerdown',e=>{if(!cv.classList.contains('kk-tut'))return;elde=true;birik=0;cv.setPointerCapture(e.pointerId);surukle(e);e.preventDefault()});
 a.dinle(cv,'pointermove',surukle);['pointerup','pointercancel'].forEach(t=>{a.dinle(cv,t,()=>{elde=false})});
 function surukle(e){
  if(!elde)return;var r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1,u=M.min(1,.8/M.hypot(x,y)),dx=x*u-kasik.x,dy=y*u-kasik.y,h=v=>M.max(-5,M.min(5,v*26));
  kasik={x:x*u,y:y*u,vx:h(dx),vy:h(dy)};birik+=M.hypot(dx,dy);if(birik>11)bitti();
 }

 /* Tarif sayfası */
 function bitti(){
  var x=sec[0],y=sec[1],t=tarif(x,y),k=anahtar(x,y);hal='tarif';don=null;elde=false;kasik.vx=kasik.vy=0;if(!denendi.includes(k)){denendi.push(k);sakla()}
  [392,494,587].forEach((f,i)=>{a.nota(f,1.9,{guc:.05,gecik:i*.12})});
  function kar(p,r){p=p.toLocaleLowerCase('tr');return p+(/[aeıiuü]$/.test(p)?'y':'')+(/([eiöü][^aıou]*|kat)$/.test(p)?'le':'la')+' karışık '+r.toLocaleLowerCase('tr')}
  function sif(p,r){return D[p][1]?D[p][1]+' '+r.toLocaleLowerCase('tr'):kar(p,r)}
  var adlar=t?t.ad:[sif(x,y),sif(y,x),kar(x,y),kar(y,x)].filter((n,i,l)=>l.indexOf(n)==i).slice(0,3).map(DO.buyuk),bos=t?adlar[0]:'Bu tarifi sen yazacaksın';
  var baslik=el('h3',{tabindex:'-1'},bos),alan=el('textarea',{class:'alan',id:'kk-sahne',maxlength:400,rows:t?2:4,placeholder:t?'İstersen bir iki cümleyle yaz':'Neredeydi, ne oldu, ikisi nasıl yan yana geldi?',oninput:()=>degisti()}),kendi=el('input',{type:'text',class:'alan',maxlength:40,id:'kk-kendi',placeholder:'Bir iki sözcük yeter',autocomplete:'off',oninput:()=>{var i=q('[name=kk-ad]:checked');if(i&&kendi.value.trim())i.checked=false;degisti()}});
  function ad(){var i=q('[name=kk-ad]:checked');return kendi.value.trim()||(i?i.value:'')}
  function degisti(){baslik.textContent=ad()||bos;yaz.disabled=false;yaz.lastChild.textContent='Tarif defterime yaz'}
  function kayitli(){return {a:x,b:y,o:+kaydir.value,ad:ad(),soz:alan.value.trim()||(t?t.soz:'')}}
  var yaz=dugme('dugme',[a.ikon('notebook-pen'),el('span',{},'Tarif defterime yaz')],()=>{
  var o=kayitli(),f=z=>z.ad!=o.ad||anahtar(z.a,z.b)!=k;if(!o.ad){a.bildir('Önce karışıma bir ad seç ya da yaz.');kendi.focus();return}
  defter=[o].concat(defter.filter(f)).slice(0,40);bugun=bugun.filter(f).concat(o);sakla();arsivCiz();yaz.disabled=true;yaz.lastChild.textContent='Defterinde';yeni.className='dugme';a.bildir('“'+o.ad+'” tarif defterine yazıldı.');yeni.focus(PS);
  }),yeni=dugme('dugme ikincil','Yeni karışım',()=>{var b=q('.at-bitis');if(b)b.remove();hal='sec';sec=[];sayfa.hidden=true;dolap.hidden=false;sifir();ocak.scrollIntoView({block:'nearest'});siseler[0].focus(PS)}),
  son=dugme('dugme sade','Bugünlük bitir',()=>{
  var l=bugun.length?bugun:ad()?[kayitli()]:[],du=[];l.concat({a:x,b:y}).forEach(z=>{[z.a,z.b].forEach(d=>{if(!du.includes(d))du.push(d)})});
  a.bitir({baslik:'Kazan dinlenmeye geçti',metin:(l.length?'Bugün kazandan çıkanlar: '+l.map(z=>z.ad).join(', ')+'. ':'')+T.length+' hazır tariften '+bulunan()+' tanesini buldun. Bir dahaki sefere “Ne hissettiğimi bilmiyorum” dersen, belki de iki duygu birden gelmiştir.',duygular:du.slice(0,4),not:l.map(z=>z.ad+' ('+z.a+' ve '+z.b+')'+(z.soz?': '+z.soz:'')).join('\n')});
  }),sol=[el('div',{class:'at-dugmeler'},[a.duygu(x),'+',a.duygu(y)]),baslik];
  if(t)sol.push(el('p',{class:'kk-soz'},t.soz),el('p',{class:'kk-not'},t.not),el('label',{for:'kk-sahne'},'Sana da olduysa: senin anın'),alan);
  else{
  sol.push(el('p',{class:'kk-soz'},'Bu ikili için hazır bir tarifim yok. Sence bu iki duygu hangi anda yan yana gelir?'),el('ul',{class:'kk-ipucu'},[x,y].map(d=>el('li',{},[el('strong',{},d+': '),DO.duygu(d).ornek]))),el('label',{for:'kk-sahne'},'Senin sahnen'),alan,dugme('dugme ikincil',[a.ikon('pen-line'),'Bana bir başlangıç ver'],()=>{
   var v=alan.value,l=BAS.filter(b=>b!=v);if(v.trim()&&l.length==BAS.length){a.bildir('Yazdıkların duruyor. Yeni başlangıç için önce alanı boşalt.');return}alan.value=l[M.floor(M.random()*l.length)];alan.focus();
  }));
  }
  sayfa.replaceChildren(el('div',{class:'kk-sol'},sol),el('div',{class:'kk-sag'},[el('fieldset',{},[el('legend',{},t?'Sen buna ne derdin?':'Ad önerileri')].concat(adlar.map((n,i)=>el('label',{},[el('input',{type:'radio',name:'kk-ad',value:n,checked:!!t&&!i,onchange:()=>{kendi.value='';degisti()}}),n])))),el('label',{for:'kk-kendi'},'Ya da kendi adın'),kendi]),el('div',{class:'at-dugmeler kk-alt'},[yaz,yeni,son]));
  sayfa.hidden=false;dolap.hidden=true;a.guvenli(kendi);a.guvenli(alan);barCiz();baslik.focus(PS);bar.scrollIntoView({block:'start',behavior:a.sakin?'auto':'smooth'});
 }

 /* Tarif defteri */
 function sakla(){a.kaydet({t:defter,d:denendi})}
 function damga(z){var x=D[z.a][0],y=D[z.b][0],o=ORAN[z.o]||ORAN[2],k=o[1]/(o[0]+o[1]);return '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="rgb('+karis(x,y,k)+')" stroke="#a8582f" stroke-width="3"/><g fill="none" stroke-linecap="round"><path d="M8 26C7 12 24 5 34 13c8 7 3 18-6 17" stroke="'+x+'" stroke-width="'+(11-6*k)+'"/><path d="M40 22c1 14-16 21-26 13-7-6-4-16 4-17" stroke="'+y+'" stroke-width="'+(5+6*k)+'"/></g></svg>'}
 function arsivCiz(){
  arsiv.hidden=!defter.length;arsiv.replaceChildren(el('h3',{tabindex:'-1'},'Tarif defterin'),el('ul',{},defter.map(z=>{
  var g=el('li'),b=dugme('kk-sil',a.ikon('trash-2'),()=>{defter=defter.filter(d=>d!=z);sakla();arsivCiz();(defter.length?arsiv.firstChild:hal=='tarif'?q('.kk-sayfa h3'):siseler[0]).focus(PS);a.bildir('Tarif silindi.')});S(b,'aria-label',z.ad+' tarifini sil');
  g.innerHTML=damga(z);g.append(el('div',{},[el('strong',{},z.ad),el('small',{},z.a+' ve '+z.b),z.soz?el('p',{},z.soz):null]),b);return g;
  })));
 }
 sifir();arsivCiz();if(!a.sakin)a.kare(kare);
 }
});
