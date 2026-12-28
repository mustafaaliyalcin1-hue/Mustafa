using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Hayri Usta'nın durağı: beş yolculu motor taksi vardiyası. Her yolcunun huyu, eşyası, muhabbeti ve bahşiş kuralı ayrı.
    /// Akış: Al (yolcu el sallar) → Bin (yürür, atlar) → Gotur (keyif çubuğu) → Ara (öder, iner, telsiz) … → özet.
    public static class IsTaksi
    {
        public static bool yolcuVar;      // yolcu arkada (oyuncu inemez)
        enum Huy { Sarsma, Hizli, Yavas, Numara, Sessiz, Durma, Korna, Kural, Telefon, Naz, Viraj, Ritim }
        enum Faz { Al, Bin, Gotur, Ara }
        enum Hal { Bekle, Gel, Atla, Arka, In, Ode, Git, Savrul }
        const int KISI = 5; const float TEMEL = 85, METRE = .75f;
        static readonly string[] YOK = { }; static readonly int[] IKI = { 1, -1 };

        sealed class Tip
        {
            public Huy huy; public string ad, al, istek, gorev, telsiz; public Gorunus g; public float tempo = 8, oto = 10;   // tempo: süre hesabı (m/sn) · oto: denemedeki sürüş hızı
            public string[] nereden = YOK, nereye = YOK, bas = YOK, yol = YOK, iyi = YOK, kotu = YOK, son, sonKotu, dus; public int sira;
            public string Laf() => yol[sira++ % yol.Length];
        }
        static readonly Tip[] TIP = {
            new Tip { huy = Huy.Sarsma, ad = "Nezihe Teyze", al = "Teyzeyi al", istek = "Sarsmadan git", tempo = 7, oto = 8.2f, telsiz = "Nezihe Teyze pazardan dönüyor. Sepette otuz yumurta var, sayıp öyle bindi.",
                g = new Gorunus { ten = 0xe9b48e, sac = 0x8b8580, sapka = "esarp", sapkaRenk = 0xc4517a, ust = 0x6d5a78, tip = "kazak", serit = 0xe9dfc9, elbise = true, kilo = 1.3f },
                nereden = new[] { "Manav Naim", "Hamur Akşam Fırını", "Şifa Eczanesi" }, nereye = new[] { "Kestane Sokak", "Dut Sokak", "Yokuşbaşı Sokak", "Çınarlı Sokak", "Teras Sokak", "Zirve Apartmanı" },
                bas = new[] { "Yavaş git evladım. Otuz yumurta var, otuzunu da tanıyorum.", "Tıngır mıngır gidelim. Yumurtalar genç, heyecana gelemez.", "Kaskı eşarbın üstüne tak, saçım bozulmasın." },
                yol = new[] { "Evli misin? Değilsin. Belli, yakan ütüsüz.", "Torunum bilgisayar okudu. Yazıcım hâlâ bozuk.", "Sağdaki balkona selam ver. Vermezsen akşama konuşulursun.", "Bu yokuşu eskiden iki poşetle koşarak çıkardım. Poşetler boştu ama olsun.", "Sana börek yollarım. Tabağı geri getirmezsen kapına gelirim.", "Üç numaranın perdesi yeni. Nereden buldu o parayı, araştırıyorum.", "Pazarcı taze dedi. Sen de tazesin dedim, indirim yaptı." },
                iyi = new[] { "Maşallah, beşik gibi.", "Aferin, damat adayı gibi sürüyorsun.", "Yumurtalar uyudu, ses etme." }, kotu = new[] { "Yumurtalar!", "Biri çatladı, sesini duydum!", "Annenin numarasını ver bakayım sen!", "Oğlum bu sepet, basket topu değil!" },
                son = new[] { "Eline sağlık. Akşama menemen var, kokuyu takip et.", "Hepsini saydım, tamam. Sen de tamamsın." }, sonKotu = new[] { "Yumurtayla bindim, omletle indim." }, dus = new[] { "Yumurtalar gitti, haysiyetim duruyor. Yürürüm ben!" } },
            new Tip { huy = Huy.Hizli, ad = "Damat Volkan", al = "Damadı al", gorev = "Nikâha yetiştir", istek = "Bas gaza", tempo = 10.5f, oto = 15, telsiz = "Takım elbiseli biri bağırıyor. Ya damat ya memur. İkisi de bekletilmez.",
                g = new Gorunus { ten = 0xdba67f, sac = 0x1d1410, ust = 0x17191d, tip = "ceket", ic = 0xffffff, kravat = 0xc8202a, alt = 0x17191d, ayak = 0x0f0f12 },
                nereden = new[] { "Usturacı Fikret", "Terzi İğneci", "Kestane Sokak" }, nereye = new[] { "Zabıta karakolu", "Tombik Kafe", "Sahil iskelesi" },
                bas = new[] { "Nikâha az kaldı! Kendi nikâhım! Bas!", "Gelin dakik, kayınpeder daha dakik. Uçur beni!" },
                yol = new[] { "Yüzük bende. Dur. Yüzük bende mi? Bende. Galiba.", "Berber beş dakika dedi. İki saat eniştesini anlattı.", "Kayınpeder arıyor. Açmıyorum. Kaskla zaten duyulmuyor.", "Evet diyeceğim yeri çalıştım. Aynayla on kere evlendim.", "Halay bensiz başlamış. Halayda yerimi kapmışlardır.", "Şahit eksik. Varınca iki dakikan var mı?", "Kravatı dedem bağladı. Çözülmüyor. Mecbur evleneceğim." },
                iyi = new[] { "Yetişiyoruz! Yetişiyoruz!", "Uç abi, uç! Çocuğa adını vereceğim!", "Saçım bozuldu, umurumda değil!" }, kotu = new[] { "Abi yanımızdan bisiklet geçti!", "Ben burada bekâr kalacağım!", "Nikâh memuru çayını bitirmek üzeredir!" },
                son = new[] { "Yetiştik! Pastanın köşesi senin!" }, sonKotu = new[] { "Geç kaldık. Gelin pastayı tek başına kesmiş." }, dus = new[] { "Damatlık gitti, damat duruyor. Koşarak yetişirim!" } },
            new Tip { huy = Huy.Yavas, ad = "Öğrenci Umut", al = "Öğrenciyi al", gorev = "Sınava götür", istek = "Yavaş git, çalışıyor", tempo = 5.6f, oto = 7.4f, telsiz = "Sınava giden bir öğrenci var. Yavaş git ki yolda iki konu daha bitirsin.",
                g = new Gorunus { ten = 0xe9b48e, sac = 0x2e1d13, sacTip = "kivircik", ust = 0x2f6b73, tip = "kapsonlu", gozluk = 0xcfe3ea, alt = 0x5b6270, ayak = 0xe6e0d4 },
                nereden = new[] { "Dut Sokak", "Çınarlı Sokak", "Kestane Sokak" }, nereye = new[] { "Halı saha", "Kırtasiye Silgi", "Zabıta karakolu" },
                bas = new[] { "Abi yavaş git, son tekrarı yolda yapacağım. İlkini de.", "Otuz iki konu var. İkisini biliyorum. Biri önsöz." },
                yol = new[] { "Fotosentez… Bitki yiyor, güneş ödüyor. Tamam, anladım.", "Bir tren A şehrinden kalkıyor. Niye motorla gitmiyor ki?", "Karekök neydi? Kökü kare olan ağaç. Geç bunu.", "Hoca çalışan yapar dedi. Çalışan kim, onu söylemedi.", "Kopya çekmem ben. Kendi yazımı okuyamıyorum zaten.", "Kırk ikinci sayfayı çeviriyorum, tümseğe girme.", "Boş bırakmak puan götürmüyormuş. En güçlü yanım bu." },
                iyi = new[] { "Oh, bu konu bitti!", "Böyle git abi, dört şık üçe indi.", "Anladım! Dur, unuttum. Yok, anladım!" }, kotu = new[] { "Sayfalar uçuyor! Tarih gitti, tarih!", "Abi yavaş! Paragrafın ortasındaydım!", "Bildiğim tek formül düştü!" },
                son = new[] { "Geçersem senden, kalırsam hocadan. Sağ ol abi." }, sonKotu = new[] { "Ne biliyorsam yola döküldü. Kâğıdı boş veririm, temiz durur." }, dus = new[] { "Notlar gitti. Sınav sözlü olsa bari. Ben yürürüm!" } },
            new Tip { huy = Huy.Numara, ad = "Rıfat Amca", al = "Rıfat Amca'yı al", istek = "Numara istiyor", oto = 12, telsiz = "Rıfat Amca sırada. Yetmiş iki yaşında, kalbi seninkinden sağlam. Drift ister, tek teker ister.",
                g = new Gorunus { ten = 0xc98a60, sac = 0xc9c4bd, sacTip = "kel", biyik = 2, sapka = "kasket", sapkaRenk = 0x6b4421, ust = 0x4f4a44, tip = "yelek", ic = 0xc08a3a, gozluk = 0xe0a11b, alt = 0x3a3530 },
                nereden = new[] { "Çay ocağı", "Park", "Dut Sokak" }, nereye = new[] { "Boş arsa", "Depolar", "Sanayi girişi", "Sahil iskelesi", "Balıkçı barınağı" },
                bas = new[] { "Düz gidersen inerim. Düz yolu kırk yıl memurlukta gördüm.", "Doktor heyecan yasak dedi. Doktoru değiştirdim." },
                yol = new[] { "Kırk yıl muhasebede oturdum. Şimdi sıra virajda.", "Hanım beni kahvede tavla oynuyor sanıyor. Yavaş gidersen haklı çıkacak.", "Dişim takma, gönlüm ferah. Kaldır şu önü!", "Torun beni lunaparka almıyor. Boyum tutuyor, yaşım geçmiş.", "Bu hızla gidersek bastonla kendimi geçerim.", "Frene dokunmadan kaysana. Dokunursan ayıplarım.", "Kahvede anlatacak şey lazım. Geçen haftakini üç kere anlattım." },
                iyi = new[] { "Yihuu! Dişim! Boş ver, yenisini alırım!", "İşte bu! Bunu anlatmazsam çatlarım!", "Bir daha! Bir daha!" }, kotu = new[] { "Uyuyakalmışım, vardık mı?", "Çay bahçesi trenine bindim sanki.", "Nabzım altmış. Utan biraz." },
                son = new[] { "On yaş gençleştim evladım. Kimliği yenilemem lazım." }, sonKotu = new[] { "Minibüs daha heyecanlıydı. En azından kapısı kendi açılıyordu." }, dus = new[] { "Ne düşüş ama! Cüzdan da uçtu, para yok. Eyvallah!" } },
            new Tip { huy = Huy.Sessiz, ad = "Sessiz Adam", al = "Sessiz adamı al", istek = "Bir şey demiyor", oto = 10, telsiz = "Bir adam var, adını söylemedi. Sırtında bir bitki var, onu da söylemedi.",
                g = new Gorunus { ten = 0xd8b89a, sac = 0x15120f, ust = 0x23262b, tip = "ceket", ic = 0x3a3f46, alt = 0x1b1d21, sapka = "kasket", sapkaRenk = 0x23262b, kilo = .94f, burun = 1.25f, biyik = 1 },
                nereye = new[] { "Seyir Sokak", "Teras Sokak", "Sahil iskelesi", "Boş arsa", "Çınarlı Sokak" },
                son = new[] { "On bir yıldır ilk defa konuşuyorum. Eline sağlık.", "Bitki memnun kaldı.", "Ben aslında taksi çağırmamıştım. Ama güzeldi." }, sonKotu = new[] { "Bitki bu konuyu konuşmak istemiyor.", "Otobüs de vardı." }, dus = new[] { "Bitki bunu görmemiş olsun." } },
            new Tip { huy = Huy.Durma, ad = "İsmet Reis", al = "Balıkçıyı al", istek = "Durmadan git", tempo = 9, oto = 11.5f, telsiz = "Barınaktan İsmet Reis. Kasası kafasında, kokusu kendinden önce geliyor.",
                g = new Gorunus { ten = 0xb9784f, sac = 0x6d655c, sakal = 1, biyik = 1, sapka = "bere", sapkaRenk = 0x23416b, ust = 0xe0a11b, tip = "onluk", ic = 0x3d5a80, alt = 0x2c3444, ayak = 0x2c6e2f, kilo = 1.12f, burun = 1.4f },
                nereden = new[] { "Balıkçı barınağı", "Midyeci", "Sahil iskelesi" }, nereye = new[] { "Tombik Kafe", "Döner Durmaz", "Çay ocağı", "Park", "Kestane Sokak" },
                bas = new[] { "Kasa kafamda, sen yola bak. Durma yeter, durunca kokuyor.", "Taze bunlar. Sabah denizdeydiler, hâlâ kabullenemediler." },
                yol = new[] { "Koku mu? Ben almıyorum. Otuz yıldır hiçbir koku almıyorum.", "Bunlar hamsi değil, istavrit. Hamsi deyince alınıyorlar.", "Deniz bugün düzdü. Balık da düz geldi, kavga etmedik.", "Arkamızdan bir kedi geliyor. Üç oldular. Bas sen.", "Öyle büyük bir balık kaçırdım ki deniz beş santim alçaldı.", "Oltayla konuşurum ben. Motorla konuşmam, gururlu alet.", "Bu kasa klima gibi. Yazın buzlu, kışın da buzlu." },
                iyi = new[] { "Oh, rüzgâr iyi! Balık yüzüyorum sanıyor.", "Böyle git, kokuyu arkada bırakıyoruz." }, kotu = new[] { "Durma! Durunca kokuyoruz!", "Kasadan biri bana baktı. Sıkılmış.", "Bas biraz, akşama kalırsa bunlar turşu olur!" },
                son = new[] { "Taze vardık. Akşama gel, kılçığını ben ayıklarım." }, sonKotu = new[] { "Bunlar artık balık değil, hatıra." }, dus = new[] { "Balıklar yola döküldü. Kediler haberi aldı. Kaçtım ben!" } },
            new Tip { huy = Huy.Korna, ad = "Kuşçu Bahri", al = "Kuşçuyu al", istek = "Korna yok, sarsıntı yok", tempo = 7.5f, oto = 9, telsiz = "Bahri'nin kafesinde Paşa var, taklacı. Yarışmaya gidiyorlar. Sakın korna çalma.",
                g = new Gorunus { ten = 0xd99c73, sac = 0x4a2f1c, biyik = 1, ust = 0x4f7350, tip = "yelek", ic = 0xe9dfc9, alt = 0x4a3f35, sapka = "kasket", sapkaRenk = 0x8a7a5c, kilo = 1.1f },
                nereden = new[] { "Kuşçu Dursun", "Kestane Sokak", "Teras Sokak" }, nereye = new[] { "Pati Veteriner", "Seyir Sokak", "Park", "Zirve Apartmanı" },
                bas = new[] { "Paşa ilk defa motora biniyor. Uçuyor ama buna korkuyor, karışma.", "Kornaya basma, Paşa üstüne alınıyor." },
                yol = new[] { "Paşa'nın soy ağacı var. Benim yok. Ağaca da o konuyor zaten.", "Takla rekoru on yedi. Kuşun yani. Ben üçte bırakıyorum.", "Yanında konuşma, her şeyi anlıyor. Geçen gün bana küstü.", "Yemi özel, suyu memba. Ben simitle geziyorum.", "Uçsa daha çabuk varırdı da yükseklik korkusu var.", "Öttü, duydun mu? Virajı güzel aldı diyor.", "Hanım ya ben ya kuş dedi. Kuş da aynısını dedi. Ortada kaldım." },
                iyi = new[] { "Paşa ötüyor! Motoru beğendi.", "Kanadını indirdi. Güveniyor sana." }, kotu = new[] { "Paşa bayıldı! Yok, numara yapıyormuş.", "Tüy döktü, tüy! Yavaş!", "Paşa bunu unutmaz. Kuş hafızası var." },
                son = new[] { "Paşa seni sevdi. Omzuna konmadıysa terbiyesindendir." }, sonKotu = new[] { "Paşa bundan sonra yürüyerek gidecek." }, dus = new[] { "Paşa uçtu! Dur, geri geldi. Biz yürüyoruz, o söylüyor." } },
            new Tip { huy = Huy.Kural, ad = "Memur Nihat", al = "Memuru al", istek = "Kurallara uy", tempo = 8.5f, oto = 11, telsiz = "Nihat Bey belediyeden. Her şeyi not alır. Bir kere beni yazdı, hâlâ okuyor.",
                g = new Gorunus { ten = 0xe9b48e, sac = 0x4b4744, sacTip = "kel", ust = 0x6d7480, tip = "ceket", ic = 0xf0eadc, kravat = 0x4a2f1c, gozluk = 0xcfe3ea, alt = 0x4a4f58, burun = 1.2f },
                nereden = new[] { "Zabıta karakolu", "Çatlak Emlak", "Döner Durmaz" }, nereye = new[] { "Sanayi girişi", "Çay ocağı", "Egzozcu Ekrem", "Depolar" },
                bas = new[] { "Hız sınırı elli. Elli bir için ayrı formum var.", "Ben yokmuşum gibi sürün. Ama varım ve yazıyorum." },
                yol = new[] { "Not düşüyorum: Sürücü terliyor. Devam edin.", "Kaldırım on sekiz santim olmalı. On yedi. Üzüldüm.", "Şu tabela üç derece eğik. Bu gece uyuyamam.", "Kalemim biterse yedeği var. Yedeğin de yedeği var.", "Eşim seni seviyorum dedi. Islak imza istedim.", "Trafik kuralı şiir gibidir. Güzeldir, kimse okumaz.", "Bahşiş yönetmelikte yok. Ama takdir yetkim var." },
                iyi = new[] { "Kusursuz dönüş. Örnek diye dosyalıyorum.", "Kurallara uyuyor. Gözlerim doldu, kayda geçmesin." }, kotu = new[] { "İhlal! Madde dört, bent c!", "Yazdım. Altını da çizdim.", "Bunu kırmızı kalemle yazıyorum!" },
                son = new[] { "Tutanak tertemiz. Çerçeveletip asın." }, sonKotu = new[] { "İki nüsha yazdım. Biri size, biri anneme." }, dus = new[] { "Düşüş, madde dokuz! Yaya olarak devam ediyorum, hakları daha iyi." } },
            new Tip { huy = Huy.Telefon, ad = "Levent Bey", al = "Levent Bey'i al", istek = "Rüzgâr yapma, durma", oto = 9.5f, telsiz = "Levent Bey telefonda. Üç gündür telefonda. Hızlanınca rüzgâr yapıyor, karşı taraf duymuyor.",
                g = new Gorunus { ten = 0xf0c29f, sac = 0x3a2a1c, sacTip = "dik", ust = 0x30455e, tip = "ceket", ic = 0xdfe8f0, kravat = 0xd9a521, alt = 0x30455e, ayak = 0x4a2f1c, kas = 1.3f },
                nereden = new[] { "Çatlak Emlak", "Tombik Kafe", "Zirve Apartmanı" }, nereye = new[] { "Döner Durmaz", "Tombik Kafe", "Şifa Eczanesi", "Park" },
                bas = new[] { "Alo? Evet, makam aracındayım. Şoför bey, sakin lütfen.", "Bir saniye, araca biniyorum. Evet, iki tekerli. Yeni vizyon." },
                yol = new[] { "Zarar etmedik. Kârdan biraz uzaklaştık.", "O dosyayı bana atma. Geçen attığın hâlâ kafamda.", "Evet, ofisteyim. Rüzgâr mı? Klima o, klima.", "Anneciğim toplantıdayım. Yedim anneciğim. Atkım da var.", "Buna sinerji diyoruz. Kimse çalışmıyor ama hep birlikte.", "Ben seni ararım. Hayır, aramam. Ararım dedim işte.", "Büyük düşün. Daha büyük. Yok, o kadar da değil." },
                iyi = new[] { "Şoförüm harika. Evet, kurumsal çalışıyoruz.", "Seni çok net duyuyorum. Keşke duymasam." }, kotu = new[] { "Alo? Alo! Rüzgâr yapma, büyük iş kesiliyor!", "Alo? Tünel mi? Tünel yok ki burada!", "Kesildi! Tam rakamı söylüyordum!" },
                son = new[] { "İş bağlandı! Ne işi bilmiyorum ama bağlandı." }, sonKotu = new[] { "Hat kesildi, şirket battı. Kolay gelsin." }, dus = new[] { "Alo? Evet, piyasalarla birlikte düştük. Yürüyorum." } },
            new Tip { huy = Huy.Naz, ad = "Gelin Sevda", al = "Gelini al", gorev = "Nikâha geç götür", istek = "Acele etme", oto = 6.5f, telsiz = "Gelin Sevda çıktı. Erken varmak istemiyor, adettenmiş. Biraz dolandır.",
                g = new Gorunus { ten = 0xf0c29f, sac = 0x4a2f1c, sacTip = "topuz", ruj = 0xc0344a, ust = 0xf6f1e6, tip = "kazak", ic = 0xffffff, elbise = true, alt = 0xf6f1e6, ayak = 0xe8d8c0, burun = .85f },
                nereden = new[] { "Terzi İğneci", "Pati Veteriner", "Park" }, nereye = new[] { "Tombik Kafe", "Sahil iskelesi", "Zabıta karakolu" },
                bas = new[] { "Sakın acele etme. Gelin dediğin geç gelir, salon kuralı.", "Sayaç bitmeden varma. Damat biraz terlesin." },
                yol = new[] { "Duvak tekere dolanırsa düğün burada biter, haberin olsun.", "Kaynanam davetli listesini yaptı. Ben listede yokum.", "Gelinlik kiralık. Çamur sıçrarsa motor da kiralık olur.", "Altını takan da eniştem, sayan da. Gözün üstünde olsun.", "Kına gecesi üç gün sürdü. Ben ikinci gün eve gittim, fark etmediler.", "Bir çay içsek mi? Geç kalmak emek ister.", "Evet'i uzatacağım. Üç saniye. Salon nefesini tutsun." },
                iyi = new[] { "Güzel, hiç acele etmiyoruz. Volkan terliyordur.", "Duvak ne güzel uçuyor, çektin mi?" }, kotu = new[] { "Yavaş! Duvak gözüme girdi, dünya bembeyaz!", "Bu ne acele? Damat mısın sen?", "Gelinliğe yağ sıçradı! Yok, gölgeymiş. Yavaş!" },
                son = new[] { "Tam vaktinde geç kaldım. Eline sağlık." }, sonKotu = new[] { "Fotoğraflarda gülmeyeceğim. Sebebini arkasına yazarım." }, dus = new[] { "Gelinliğin yarısı çimen. Yürürüm, zaten geç kalmam lazımdı." } },
            new Tip { huy = Huy.Viraj, ad = "Çorbacı Muharrem", al = "Çorbacıyı al", istek = "Virajı yumuşak al", tempo = 7, oto = 7.6f, telsiz = "Muharrem Usta'nın tenceresi dolu, mercimek. Virajda yatarsan asfalt doyar.",
                g = new Gorunus { ten = 0xd39a70, sac = 0x2a1c14, biyik = 2, sapka = "sef", ust = 0xf5f3ee, tip = "onluk", ic = 0x4f7350, alt = 0x33302e, kilo = 1.36f },
                nereden = new[] { "Döner Durmaz", "Tombik Kafe", "Çay ocağı" }, nereye = new[] { "Sanayi girişi", "Egzozcu Ekrem", "Halı saha", "Depolar", "Balıkçı barınağı" },
                bas = new[] { "Tencere ağzına kadar dolu. Virajı çorbaya sorarak al.", "Kırk kişilik mercimek. Dökersen kırk kişiye sen anlatırsın." },
                yol = new[] { "Çorbanın sırrı limon. Limonun sırrını söylemem.", "Kapağı var da küstük, evde kaldı.", "Biri bir gün tuzu az dedi. Dükkânı kapattım, üç gün yürüdüm.", "Soğan ağlatır derler. Beni soğanın fiyatı ağlatıyor.", "Kaşık getirdim. Kırmızıda durursak içeriz.", "Buhar yapıyor, aynan buğulanırsa benden bil.", "Mercimek üç kere yıkanır. Ben bu gömleği iki kere yıkadım." },
                iyi = new[] { "Yüzeyi dümdüz! Böyle viraj alan görmedim.", "Tencere uyuyor, uyandırma." }, kotu = new[] { "Döküldü! Asfalt doydu!", "Sağ bacağım mercimek oldu!", "Yatma, yatma! Çorba bu, sörf değil!" },
                son = new[] { "Dolu geldik. Sana bir kâse ayırdım, kaşık senden." }, sonKotu = new[] { "Bunu artık fincanla dağıtırım." }, dus = new[] { "Kırk kişi aç kaldı, sebebi de belli. Ben yürüyorum!" } },
            new Tip { huy = Huy.Ritim, ad = "Davulcu Şükrü", al = "Davulcuyu al", istek = "Hızını sabit tut", oto = 9, telsiz = "Davulcu Şükrü düğüne gidiyor. Hızını sabit tut, yoksa ritmi kaçıyor.",
                g = new Gorunus { ten = 0xc98a60, sac = 0x1d1410, sacTip = "dik", biyik = 2, ust = 0x8c3b3b, tip = "yelek", ic = 0xf0eadc, alt = 0x222831, kilo = 1.15f, kas = 1.5f },
                nereden = new[] { "Park", "Halı saha", "Yokuşbaşı Sokak" }, nereye = new[] { "Sahil iskelesi", "Tombik Kafe", "Boş arsa", "Halı saha" },
                bas = new[] { "Motorun sesi tam dokuz sekizlik. Sabit tut, üstüne çalacağım.", "Bir hız tut, bozma. Gerisini davul halleder." },
                yol = new[] { "Komşular beni çok sever. Taşınırken alkışladılar.", "Ramazanda bütün mahalleyi ben uyandırırım. Bir tek kendim kalkamam.", "Davulun iki yüzü var, benim bir. O yüzden ona güvenmem.", "Zurnacıyla küsüz. Uzaktan çalıyor, daha güzel oluyor.", "Halay otuz kişiyle başlar, üç kişiyle biter. Biri hep benim.", "Egzozcu Ekrem'le düet yapacağız. Albümün adı Şikâyet Var.", "Güm dedi mi gelin ağlar, tak dedi mi kaynana." },
                iyi = new[] { "Tuttu! Ritim tuttu! Güm tak tak!", "Böyle git, mahalle oynuyor!" }, kotu = new[] { "Ritim kaçtı! Yakala, yakala!", "Gaz verme öyle, halay koşuya döndü!", "Fren yaptın, solo bana kaldı!" },
                son = new[] { "Düğünde seni motorcu kardeşimiz diye anons ettireceğim." }, sonKotu = new[] { "Ritmi yolda düşürdük. Gören olursa haber versin." }, dus = new[] { "Davul yuvarlandı, sesi hâlâ geliyor. Ben peşinden gidiyorum!" } } };
        static readonly string[] DUA = { "Bildiğim bütün duaları okudum, başa döndüm!", "Ön teker nerede? Ön teker nerede!", "Söz, bir daha geç kalmayacağım! İndir şunu!" }, KOKU = { "Öf, bu ne koku!", "Camı kapat, camı!", "Burnum istifa etti!", "Akşama balık mı var, şikâyet mi?", "Geçti mi? Daha geçmedi!" }, ZABITA = { "Arkadaki ışıklar düğün konvoyu mu?", "Bizi mi kovalıyorlar? Ben sadece yolcuyum!" }, BAND = { "Köpürüyor", "Suratı asık", "İdare ediyor", "Memnun", "Keyfi yerinde" };
        static readonly Adres[] EK = { new Adres("Manav Naim", 90, 6), new Adres("Hamur Akşam Fırını", 81, 6), new Adres("Terzi İğneci", -37.8f, 14), new Adres("Kuşçu Dursun", -46, 14), new Adres("Kırtasiye Silgi", -12.4f, 14), new Adres("Pati Veteriner", 30.5f, 6), new Adres("Çatlak Emlak", 106, 6), new Adres("Usturacı Fikret", -34, 6) };
        static readonly Dictionary<string, string> EKLI = new Dictionary<string, string> { { "Çay ocağı", "Çay ocağına" }, { "Tombik Kafe", "Tombik Kafe'ye" }, { "Şifa Eczanesi", "Eczaneye" }, { "Zabıta karakolu", "Karakola" }, { "Döner Durmaz", "Dönerciye" }, { "Halı saha", "Halı sahaya" }, { "Yokuşbaşı Sokak", "Yokuşbaşı'na" }, { "Seyir Sokak", "Seyir Sokak'a" }, { "Çınarlı Sokak", "Çınarlı Sokak'a" }, { "Kestane Sokak", "Kestane Sokak'a" }, { "Dut Sokak", "Dut Sokak'a" }, { "Zirve Apartmanı", "Zirve Apartmanı'na" }, { "Sahil iskelesi", "İskeleye" }, { "Midyeci", "Midyeciye" }, { "Balıkçı barınağı", "Barınağa" }, { "Egzozcu Ekrem", "Egzozcu Ekrem'e" }, { "Sanayi girişi", "Sanayiye" }, { "Boş arsa", "Boş arsaya" }, { "Depolar", "Depolara" }, { "Park", "Parka" }, { "Teras Sokak", "Teras Sokak'a" }, { "Manav Naim", "Manava" }, { "Hamur Akşam Fırını", "Fırına" }, { "Terzi İğneci", "Terziye" }, { "Kuşçu Dursun", "Kuşçuya" }, { "Kırtasiye Silgi", "Kırtasiyeye" }, { "Pati Veteriner", "Veterinere" }, { "Çatlak Emlak", "Emlakçıya" }, { "Usturacı Fikret", "Berbere" } };

        sealed class Sonuc { public string ad, not; public int ucret; public bool tamam; }
        sealed class Yolcu
        {
            public Tip t; public Hal hal; public readonly Iskelet s = new Iskelet(); public Nesne n, esya; public Mesh ag, kask, esyaAg; public bool bit;
            public float x, y, z, yon, bakYon, hiz, sn, q, yan = 1, vx, vz, vy; public Vector3 p0, p1, yer; public readonly Func<Vector3> yerF; public readonly int tohum = UnityEngine.Random.Range(1, 9999);
            public Adres al, hedef; public float hx, hz, kx, kz, dx, dz;                 // hx,hz: hedefin yol kenarı · kx,kz: oradaki kaldırım · dx,dz: giderken yürüdüğü yön
            public float yol, gidilen, kalan, gec, keyif = 62, dolu = 100, ilerleme, durSn, ort, kotuSn, panik, zip, vurT; public int say; public bool degisti, erken, uyari, tuttu, seslendi;
            public float susT, lafT, tepkiT, sayT, sagW, solW; public Vector3 a, b, c, d, eYer, eHiz, sal, salV;   // a,b sağ kol açıları, c,d sol · sal: asılı eşyanın salınımı
            public Yolcu() { yerF = () => yer; }
            public void Ekle(float k) => keyif = Mathf.Clamp(keyif + k, 0, 100);
            public void Sil() { n.Sil(); esya.Sil(); UnityEngine.Object.Destroy(ag); UnityEngine.Object.Destroy(kask); UnityEngine.Object.Destroy(esyaAg); }
        }

        static bool aktif, damat; static Faz faz; static int no, kazanc, zorla = -1; static float araSn, yolTop, keyifTop, kalanYol, olcSn, durmaSn; static Yolcu yc; static Nokta bitirNokta;
        static readonly List<Yolcu> yolcular = new List<Yolcu>(); static readonly List<Sonuc> liste = new List<Sonuc>(); static readonly List<int> torba = new List<int>(), bu = new List<int>(); static readonly Dictionary<string, Adres> adres = new Dictionary<string, Adres>();
        static float v, ivme, yanal, eV, eYon; static bool kaldirim, teker, kayma;       // sürüş duyuları: yolcu ne hissediyor

        public static void Kur()
        {
            MilBul(); foreach (var a in Adresler) adres[a.ad] = a; foreach (var a in EK) adres[a.ad] = a; foreach (var t in TIP) t.sira = UnityEngine.Random.Range(0, 7);
            var h = Kisiler.Al("hayri"); h.konus = Hayri; h.etiket = () => aktif ? "Hayri Usta'ya uğra" : G.isAdi != null ? null : "Hayri Usta ile konuş";
            bitirNokta = Kisiler.NoktaEkle(new Nokta { r = 3.2f, motorda = true, yazi = () => aktif && faz == Faz.Al && durmaSn > 3 && yc != null && G.Uzak(yc.x, yc.z) > 16 ? "Vardiyayı bitir" : null, sahne = Telsizle });
            Telefon.isler.Add(() => new Satir { ikon = Ikon.motor, ad = "Motor taksi", alt = aktif ? $"Vardiyadasın, {Mathf.Min(no + 1, KISI)}. yolcu. Şimdilik {G.Tl(kazanc)}." : Engel() is string e ? "Hayri Usta'nın durağı. " + e + "." : "Hayri Usta'nın durağı. Beş yolcu, bahşişli.", dugme = aktif ? "Bitir" : "Yol tarifi", kapali = aktif ? yolcuVar : G.isAdi != null, fn = () => { if (aktif) { Telefon.Kapat(); Erken(); } else Rehber.Git("durak"); } });
            Olay.Dinle("oyunBasladi", Sifirla); Olay.Dinle("isIptalOldu", o => { if ((string)o == "taksi") Dagil(); });
            Olay.Dinle("cekildi", () => { if (aktif) Isler.Iptal("Motor kilitlendi. Yolcu yürüyerek devam etti, giderken el salladı."); }); Olay.Dinle("bayildi", () => { if (aktif) Isler.Iptal("Uyuyakaldın. Yolcu üstünü örtüp yürüdü."); }); Olay.Dinle("uyudu", o => { if (aktif) Isler.Iptal("Sen uyurken telsiz de sustu."); });
            Olay.Dinle("dustu", () => { if (aktif && yc != null && yolcuVar) Dustu(yc); }); Olay.Dinle("carpti", o => Carpti((float)o)); Olay.Dinle("arabaCarp", () => Carpti(5)); Olay.Dinle("yayaCarp", () => Carpti(4)); Olay.Dinle("numara", o => NumaraOldu((Numara)o)); Olay.Dinle("korna", Korna);
            DenemeKur();
        }
        /// Yeni oyun / kayıttan dönüş: yarım vardiya iz bırakmadan kapanır.
        static void Sifirla() { foreach (var q in yolcular) q.Sil(); yolcular.Clear(); KediBirak(); yc = null; aktif = yolcuVar = damat = false; liste.Clear(); torba.Clear(); bu.Clear(); kazanc = no = 0; zorla = -1; }

        // ---- Hayri Usta
        static readonly string[] SELAM = { "Kırk yıllık durak burası. Kaza sıfır. Yarım olan var, onu saymıyoruz.", "Hoş geldin. Otur diyeceğim, sandalyeyi geçen lodosta kaybettik.", "Telefon susmuyor. Yarısı yolcu, yarısı bizim hanım.", "Motor dediğin at gibidir. Arpa yemez ama küser.", "Geldin mi? Ben de şimdi kapıya bakıyordum. Kapımız yok gerçi." };
        static readonly string[][] HIKAYE = {
            new[] { "Kavak Yokuşu'nun virajında bir kediye yol verdim, sene kaç hatırlamam.", "O kedi hâlâ selam verir. Torunu da verir. Terbiye aileden." },
            new[] { "Kaskımın içine kuş yuva yapmıştı. Yumurtalar açılana kadar işe çıkmadım.", "Üç hafta. Hanım inanmadı, kuşu gösterdim. Kuşa da inanmadı." },
            new[] { "Bir gün hanımı arkaya aldım, yarım saat dert anlattım.", "Meğer kadın ışıklarda inmiş. Ömrümün en huzurlu sohbetiydi." },
            new[] { "Bir kere frenim tutmadı, Sahil Yolu'na kadar indim. Denize beş metre kala tuttu.", "O gün yüzme öğrenmeye karar verdim. Hâlâ kararlıyım." },
            new[] { "Motorda iki şeye güvenme: Yeşil ışığa ve bana bir şey olmaz diyene.", "İkisini de denedim. İkisi de bendim." },
            new[] { "Çeşme Yokuşu'nu geri geri çıktım bir gün, vites takılmıştı.", "Mahalleli moda sandı. Bir hafta herkes geri geri çıktı, bakkal bile." },
            new[] { "Çırağa motoru ısıt dedim. Üstüne battaniye örtmüş.", "Kızamadım. Motor da rahat görünüyordu." },
            new[] { "En büyük bahşişim bir horozdu. Her sabah beşte beni işe o kaldırdı.", "Sonra emekli oldu. Şimdi komşuyu kaldırıyor." },
            new[] { "Telsizi yeni almıştım. On yıl tamam tamam diye konuştum, cevap yok.", "Meğer ikincisini almak gerekiyormuş." },
            new[] { "Tabelada sekiz motor yazar. Yedisi yok. Rekabet olsun diye yazdık.", "Bir ara o yediyle küstük. İnsan yalnız kalınca oluyor." },
            new[] { "Yolcunun biri arkada uyudu. Uyandırmaya kıyamadım, akşama kadar gezdik.", "Uyanınca buraya nasıl geldim dedi. Aynı yerdeydik." },
            new[] { "Yağmurda kayarken frene dokunma derler. Dokunmadım.", "Duvar dokundu. O da usulca, sağ olsun." } };
        static int hikaye = -1;
        /// Vardiya başlatılamıyorsa kısa nedeni; başlatılabiliyorsa null.
        static string Engel() => Garaj.Deneme ? "Deneme turundasın" : !G.k.motor.var ? "Motorun yok" : Motor.Araba ? "Motorla gel" : Motor.Cekik ? "Motorun kilitli" : G.Soguk("taksi") > 0 ? Mathf.CeilToInt(G.Soguk("taksi") * 12) * 5 + " dk sonra" : G.k.uyku < 6 ? "Uykun var" : null;
        static IEnumerator Hayri()
        {
            var H = Kisiler.Al("hayri");
            if (aktif)
            {
                yield return Konusma.Konus(H, "Vardiyanın ortasında ne arıyorsun burada? Yolcu ağaç oldu.", new Secenek("Bu kadar yeter usta", G.Tl(kazanc)), "Gidiyorum hemen"); if (Konusma.secim == 0) Erken(); yield break;
            }
            string soz; if (!G.Isaret("hayri")) { G.IsaretKoy("hayri"); yield return Konusma.Konus(H, "Ben Hayri. Kırk yıldır motordayım, indiğimi pek hatırlamıyorum."); soz = "Yolcu taşırsan paran olur. Taşıyamazsan hikâyen olur, o da bir şey."; } else soz = G.Sec(SELAM);
            string en = Engel(); if (en != null) soz = Garaj.Deneme ? "O Necmi'nin aracı. Önce anahtarı ver, sonra bana gel." : Motor.Araba ? "Burası motor taksi. Arabayla gelirsen adı taksi olur, o zaman ben ne iş yapayım? Motorunu çağır." : !G.k.motor.var ? "Motorun yok ki oğlum. Yolcuyu sırtında mı taşıyacaksın?" : Motor.Cekik ? "Motorunu kilitlemişler. Önce Kadir'le konuş, sonra bana gel." : G.k.uyku < 6 ? "Gözlerin kapalı konuşuyorsun. Önce git uyu." : "Motor sıcak, sen ondan sıcaksın. Bir çay iç, öyle çık.";
            while (true)
            {
                en = Engel(); yield return Konusma.Konus(H, soz, new Secenek("Vardiyaya çık", en ?? "5 yolcu", en != null), "Bu iş nasıl?", "Muhabbet edelim", "Eyvallah usta");
                if (Konusma.secim == 1) { yield return Konusma.Konus(H, new[] { "Sarı işarete git, yolcunun yanında dur, kendi atlar. Kask bizden, dua onlardan.", "Herkesin huyu ayrı. Kimi beşik gibi ister, kimi roket gibi.", "Alttaki çubuk keyfini gösterir. Bahşiş oradan çıkar." }); soz = "Düşersen yolcu yürür gider, para da onunla yürür. Çıkıyor musun?"; }
                else if (Konusma.secim == 2) { if (hikaye < 0) hikaye = UnityEngine.Random.Range(0, HIKAYE.Length); yield return Konusma.Konus(H, HIKAYE[hikaye++ % HIKAYE.Length]); soz = G.Sec("Neyse. İş var mı diyordun?", "Daha çok var bunlardan. Kırk yıl diyorum.", "Bunu hanıma anlatma, o başka türlü biliyor."); }
                else break;
            }
            if (Konusma.secim != 0) yield break;
            if (Oyuncu.mod == Mod.Yaya && Hip(Motor.x - H.x, Motor.z - H.z) > 26)
            {
                yield return Konusma.Konus(H, "Motorun ortada yok. Çırağı yollayayım mı, alıp gelsin?", new Secenek("Çırak getirsin", "ücretsiz"), "Ben alır gelirim");
                if (Konusma.secim != 0) { Hedef.Koy(Motor.x, Motor.z, "Motorun", true); yield break; }
                yield return Arayuz.Perde("Çırak motoru getiriyor", "Anahtarı iki cebinde birden aradı.", 1.3f, DurakKoy);
            }
            yield return Konusma.Konus(H, G.k.is_.taksi == 0 ? "Beş yolcu, sonra çay. Müşterinin huyuna bak, gerisi yol. Haydi bakalım!" : G.Sec("Telsiz açık. Beş yolcu, sonra çay.", "Haydi, yolun açık, freni kapalı olsun.", "Beşini de aynı sayıda geri getir.")); Basla();
        }
        /// Motoru durağın önündeki kaldırıma koyar.
        static void DurakKoy() { float x = DURAK_X - 4.3f, z = DURAK_Z - 1; Carp(ref x, ref z, .6f, Zemin(x, z) + .3f); Motor.Getir(x, z, 0); }
        static IEnumerator Telsizle() { yield return Konusma.Anlat("Hayri Usta, telsizden", no == 0 ? "Daha yolcu almadın. Bırakıyor musun?" : "Bu kadar mı? Sırada daha yolcu var.", new Secenek("Vardiyayı bitir", G.Tl(kazanc)), "Devam ediyorum"); if (Konusma.secim == 0) Erken(); }

        // ---- Vardiya
        static void Basla() { if (aktif || !Isler.Baslat("taksi")) return; aktif = true; no = kazanc = 0; yolTop = keyifTop = durmaSn = 0; damat = false; liste.Clear(); bu.Clear(); Yeni(); }
        static void Erken() { if (!aktif) return; if (yolcuVar || faz == Faz.Bin) { Arayuz.KisaMesaj("Önce yolcuyu bırak, sonra vardiyayı."); return; } Bitir(); }
        /// Torbadan sıradaki tipi, oyuncuya yakın bir alış adresini ve yol bütçesine uyan hedefi seçer.
        static Tip Sec(float x, float z, int kalan, float yolBitti, out Adres al, out Adres h, out float yol)
        {
            if (torba.Count < 5) { var l = new List<int>(); for (int i = 0; i < TIP.Length; i++) if (!torba.Contains(i) && !bu.Contains(i)) l.Add(i); for (int i = l.Count - 1; i > 0; i--) { int k = UnityEngine.Random.Range(0, i + 1), g = l[i]; l[i] = l[k]; l[k] = g; } if (G.k.is_.taksi == 0 && bu.Count == 0) { var ilk = new[] { 0, 1, 3, 4, 9 }; l.RemoveAll(i => Array.IndexOf(ilk, i) >= 0); l.InsertRange(0, ilk); } torba.AddRange(l); foreach (int i in bu) if (!torba.Contains(i)) torba.Add(i); }
            int sec = 0, pencere = G.k.is_.taksi == 0 ? 1 : 4; al = default; float en = 1e9f, f; if (zorla >= 0) { torba.Remove(zorla); torba.Insert(0, zorla); zorla = -1; pencere = 1; }
            for (int i = 0; i < pencere; i++) if (AdresSec(TIP[torba[i]].nereden, x, z, 25, 170, 65, out var a, out f) && f + i * 12 < en) { en = f + i * 12; sec = i; al = a; }
            if (al.ad == null) AdresSec(null, x, z, 28, 900, 65, out al, out _); var t = TIP[torba[sec]]; bu.Add(torba[sec]); torba.RemoveAt(sec);
            float ist = t.huy == Huy.Telefon ? 98 : Kis((545 - yolBitti) / kalan, 92, 240) * G.Ras(.9f, 1.14f); if (!AdresSec(t.nereye, al.x, al.z, 90, 320, ist, out h, out f) || f > 55) if (AdresSec(null, al.x, al.z, 90, 320, ist, out var h2, out _) || AdresSec(null, al.x, al.z, 40, 2000, ist, out h2, out _)) h = h2;
            yol = RotaUz(Rota(al.x, al.z, h.x, h.z)); return t;
        }
        /// Adlar listesinden (null: bütün adresler) yolu az..cok arasında kalan, istenene en yakın adres.
        static bool AdresSec(string[] adlar, float x, float z, float az, float cok, float ist, out Adres sec, out float fark)
        {
            sec = default; fark = 1e9f; var l = new List<Adres>(); if (adlar == null) l.AddRange(adres.Values); else foreach (var s in adlar) if (adres.TryGetValue(s, out var q)) l.Add(q);
            foreach (var a in l) { float u = RotaUz(Rota(x, z, a.x, a.z)); if (u < az || u > cok) continue; float f = Mathf.Abs(u - ist) + G.Ras(0, 14); if (f < fark) { fark = f; sec = a; } } return sec.ad != null;
        }
        /// Adresin önünde kaldırımda boş bir nokta (x,z) ve onun hizasında yolun kenarı (yx,yz).
        static void Kaldirim(Adres a, out float x, out float z, out float yx, out float yz)
        {
            YakinKenar(a.x, a.z, out var p); float dx = a.x - p.x, dz = a.z - p.y, l = Mathf.Max(.01f, Hip(dx, dz)); dx /= l; dz /= l; x = z = yx = yz = 0;
            for (int i = 0; i < 19; i++) { float u = (i % 2 == 0 ? .9f : -.9f) * ((i + 1) / 2); x = p.x + dx * 5.1f + dz * u; z = p.y + dz * 5.1f - dx * u; yx = p.x + dx * 2.7f + dz * u; yz = p.y + dz * 2.7f - dx * u; float qx = x, qz = z, w = YolUzak(x, z); if (w > 4.4f && w < 6 && Carp(ref qx, ref qz, .55f, Zemin(x, z) + .3f) == default) return; }
        }
        static void Yeni()
        {
            var t = Sec(Oyuncu.x, Oyuncu.z, KISI - no, yolTop, out var al, out var h, out float yol); yolTop += yol; var q = yc = new Yolcu { t = t, al = al, hedef = h, yol = yol, say = t.huy == Huy.Sarsma ? 30 : 0 }; if (t.huy == Huy.Kural) q.keyif = 72;
            Kaldirim(h, out q.kx, out q.kz, out q.hx, out q.hz); Kaldirim(al, out q.x, out q.z, out float yx, out float yz); q.y = Zemin(q.x, q.z); q.yon = q.bakYon = Mathf.Atan2(yx - q.x, yz - q.z); q.yer = q.eYer = new Vector3(q.x, q.y, q.z);
            q.ag = Insan.Ag(t.g); var k = t.g.Kopya(); k.sapka = "kask"; k.sapkaRenk = 0xe0a11b; q.kask = Insan.Ag(k); q.n = new Nesne("Yolcu", q.ag, q.s.m); q.esyaAg = EsyaAg(t.huy); q.esya = new Nesne("YolcuEsya", q.esyaAg); yolcular.Add(q);
            faz = Faz.Al; hedefX = yx; hedefZ = yz; hedefAd = al.ad; Hedef.Koy(yx, yz, al.ad); gBaslik = (no + 1) + "/" + KISI + " · " + t.al; olcSn = 0; Arayuz.Mesaj("Hayri Usta, telsizden", t.telsiz, Ikon.korna, 6.5f, null); Ses.Cal("mesaj");
        }
        static float hedefX, hedefZ; static string hedefAd;
        public static void Adim(float dt)
        {
            if (dt <= 0) return; Duyu(dt); for (int i = yolcular.Count - 1; i >= 0; i--) { var q = yolcular[i]; YolcuAdim(q, dt); if (q.bit) { q.Sil(); yolcular.RemoveAt(i); } }
            if (!aktif) return; if (!Motor.Var) { Isler.Iptal("Motor yoksa taksi de yok. Yolcu yürüyerek gitti."); return; }
            bool mo = Oyuncu.mod == Mod.Motor; durmaSn = v < .5f ? durmaSn + dt : 0; bitirNokta.x = Oyuncu.x + Mathf.Sin(Oyuncu.yon) * 3; bitirNokta.z = Oyuncu.z + Mathf.Cos(Oyuncu.yon) * 3;
            if (faz != Faz.Ara && (olcSn -= dt) <= 0) { olcSn = .4f; if (!Hedef.var || Hedef.x != hedefX || Hedef.z != hedefZ) Hedef.Koy(hedefX, hedefZ, hedefAd); kalanYol = Hedef.uzaklik > 0 ? Hedef.uzaklik : RotaUz(Rota(Oyuncu.x, Oyuncu.z, hedefX, hedefZ)); }
            switch (faz)
            {
                case Faz.Al:
                    {
                        var q = yc; float d = G.Uzak(q.x, q.z); if (mo && d < 6 && v < 2) { faz = Faz.Bin; q.hal = Hal.Gel; q.sn = 0; var y = Motor.n.t.InverseTransformPoint(q.yer); q.yan = y.x >= 0 ? 1 : -1; }
                        else if (d < 7 && v > 6 && !q.seslendi && q.t.huy != Huy.Sessiz) { q.seslendi = true; Soyle(q, G.Sec("Hop! Buradayım!", "Beni geçtin, beni!", "El salladık o kadar!"), true); }
                        if (!q.uyari && q.sn > 80) { q.uyari = true; Arayuz.Mesaj("Hayri Usta, telsizden", "Yolcu ağaç oldu, dalında kuş var. Neredesin?", Ikon.korna, 5, null); } if (q.sn > 170 && d > 30) { Kaybet(q, "Beklemekten vazgeçti", null); return; }
                        Yaz(gBaslik, !mo ? "Motorunla gel" : d < 15 ? "Yanında dur" : hedefAd, d < 15 ? -1 : Yuvarla(kalanYol), null); break;
                    }
                case Faz.Bin: Yaz(gBaslik, "Biniyor, bekle", -1, null); if (!mo && !yolcuVar) { faz = Faz.Al; yc.hal = Hal.Bekle; } break;
                case Faz.Gotur: if (!mo) { if (Oyuncu.mod == Mod.Yaya) Kaybet(yc, "Yarı yolda indi", "Sen indin, ben de indim. Demokrasi."); break; } Surus(dt); break;
                case Faz.Ara: Yaz(gBaslik, null, -1, null); if ((araSn -= dt) <= 0 && Oyuncu.mod != Mod.Dusme && G.mesgul == 0) { if (no >= KISI) Bitir(); else Yeni(); } break;
            }
        }
        static void Duyu(float dt) { float n = Hip(Motor.vx, Motor.vz), k = 1 - Mathf.Exp(-dt * 9); ivme += (Mathf.Clamp((n - eV) / dt, -40, 40) - ivme) * k; yanal += (Mathf.Clamp(AciFark(eYon, Motor.yon) / dt * n, -40, 40) - yanal) * k; eV = v = n; eYon = Motor.yon; kaldirim = v > 4.5f && YolUzak(Motor.x, Motor.z) > 4.6f; teker = Motor.teker > .25f; kayma = Motor.kay > .4f && v > 5; }

        // ---- Yolculuk: huy, keyif, muhabbet
        static void YolaCik(Yolcu q)
        {
            faz = Faz.Gotur; q.kalan = q.t.huy == Huy.Naz ? q.yol / 6.2f + 9 : q.yol / q.t.tempo + (q.t.huy == Huy.Hizli ? 9 : 14); q.sn = 0; hedefX = q.hx; hedefZ = q.hz; hedefAd = q.hedef.ad; Hedef.Koy(q.hx, q.hz, q.hedef.ad); olcSn = 0; GBaslik(q);
            if (q.t.huy == Huy.Naz && damat) Soyle(q, "Volkan'ı uçuran sen miydin? Beni yavaş götür, beklesin.", true); else if (q.t.bas.Length > 0) Soyle(q, G.Sec(q.t.bas), true); q.lafT = Mathf.Max(q.lafT, G.t + 6.5f); if (q.t.huy == Huy.Hizli) damat = true; if (q.t.huy == Huy.Durma) KediTopla();
        }
        static void GBaslik(Yolcu q) => gBaslik = (no + 1) + "/" + KISI + " · " + (q.t.gorev ?? (EKLI.TryGetValue(q.hedef.ad, out var s) ? s + " götür" : "Hedef: " + q.hedef.ad));
        static void Surus(float dt)
        {
            var q = yc; q.gidilen += v * dt; q.sayT -= dt; q.panik = Mathf.Max(0, q.panik - dt); float d = Hip(q.hx - Motor.x, q.hz - Motor.z); bool son = d < 22, naz = q.t.huy == Huy.Naz; q.kalan -= dt; HuyAdim(q, dt, son); if (q.t.huy == Huy.Durma) { Koku(q); KediAdim(dt); }
            if (q.t.huy == Huy.Telefon && !q.degisti && q.gidilen > Mathf.Min(45, q.yol * .45f)) AdresDegis(q);
            if (G.t > q.lafT && G.t > q.susT && q.t.huy != Huy.Sessiz) Soyle(q, Zabita.Yildiz >= 1 && UnityEngine.Random.value < .5f ? G.Sec(ZABITA) : q.t.Laf());
            string istek = son ? "Yaklaştın, yavaşla" : q.t.istek; if (naz && q.kalan <= 0) istek = "Artık varabilirsin";
            if (d < 6.5f && v < 1.8f) { if (!naz || q.kalan <= 0) { Vardi(q); return; } istek = "Erken geldin, dolan biraz"; if (!q.erken) { q.erken = true; q.Ekle(-6); Soyle(q, "Erken geldik! Görmesinler, bir tur daha at!", true); } }
            Yaz(gBaslik, istek, Yuvarla(kalanYol), q.kalan > 0 ? Sayac(q.kalan) : naz ? null : "geç"); Gosterge.cubuk = q.t.huy == Huy.Sessiz ? ("Yüzünden belli olmuyor", .5f, Arayuz.SOLUK) : (Cubuk(q), q.keyif / 100, q.keyif >= 60 ? Arayuz.YES : q.keyif >= 40 ? Arayuz.SARI : q.keyif >= 20 ? Arayuz.CAY : Arayuz.KIR);
        }
        static void HuyAdim(Yolcu q, float dt, bool son)
        {
            float k = 0; bool sert = v > 8.3f && ivme < -7.5f, savruk = teker || kaldirim;
            switch (q.t.huy)
            {
                case Huy.Sarsma: k = teker ? -9 : v > 12.5f ? -5 : v > 2.5f ? 2.6f : 0; if (kaldirim) k -= 3; if ((savruk || sert || v > 8 && Mathf.Abs(yanal) > 13) && q.sayT <= 0) Kir(q, UnityEngine.Random.Range(1, 3)); q.keyif = Mathf.Min(q.keyif, 15 + q.say * 3); break;
                case Huy.Hizli: k = teker ? -3 : v > 11.5f ? 4.5f : v > 8 ? 1.2f : son || q.sn < 3 ? 0 : -3.4f; if (teker && q.sayT <= 0) { q.sayT = 5; Soyle(q, G.Sec(DUA), true); } break;
                case Huy.Yavas: if (v < 9.3f) { k = 2.6f; q.ilerleme += dt * (v > 1 ? .4f : .25f); if (q.ilerleme >= 1 && q.say < 8) { q.ilerleme = 0; q.say++; if (q.say % 3 == 0) Tepki(q, true); } } else if (v > 11) { k = -5.5f; if (UnityEngine.Random.value < dt * 5) Oyun.parca.Ekle(q.yer + Vector3.up * 1.4f, new Vector3(G.Ras(-1, 1), 1.6f, G.Ras(-1, 1)), 2.2f, .11f, .09f, Arayuz.BEYAZ, .95f, .7f); } if (savruk) k -= 4; break;
                case Huy.Numara: k = teker || kayma || Motor.havada ? 9 : v > 14 ? 1 : -1.7f; break;
                case Huy.Sessiz: k = savruk || sert || v > 15 ? -4 : v > 3 ? 1.7f : -.3f; break;
                case Huy.Durma: q.durSn = v < 2.5f ? q.durSn + dt : 0; k = q.durSn > 1.3f && !son ? -6 : v > 7 ? 2.7f : .4f; if (savruk) k -= 4; if (UnityEngine.Random.value < dt * (q.durSn > 1.3f ? 9 : 3)) Oyun.parca.Ekle(q.yer + new Vector3(G.Ras(-.2f, .2f), 2.15f, G.Ras(-.2f, .2f)), Vector3.up * .7f, 1.6f, .08f, .32f, Arayuz.H(0x9fb84a), .45f); break;
                case Huy.Korna: k = savruk ? -8 : v > 13.5f ? -4.5f : v > 2.5f ? 2.4f : .2f; if (k < -3 || sert) q.panik = 1; if (sert) k -= 6; break;
                case Huy.Kural: { bool ih = v > 14.4f || savruk || kayma; k = ih ? -5 : v > 2 ? 1.8f : 0; if (ih && q.sayT <= 0) Ihlal(q); break; }
                case Huy.Telefon: k = v > 11.8f ? -4.8f : v < 2.5f && !son && q.sn > 3 ? -3.2f : 2.4f; if (savruk) k -= 4; break;
                case Huy.Naz: k = teker || kayma ? -8 : v > 12 ? -4.5f : q.kalan > 0 ? (son ? -.8f : 2.1f) : q.kalan > -14 ? 1 : -1.6f; if (kaldirim) k -= 3; break;
                case Huy.Viraj: { float dok = Mathf.Max(0, Mathf.Abs(yanal) - 7.5f) * 2.4f + (sert ? 9 : 0) + (teker ? 22 : 0) + (kaldirim ? 9 : 0); q.dolu = Mathf.Max(0, q.dolu - dok * dt); k = dok > 1 ? -6 : v > 2.5f ? 2.3f : 0; if (dok > 1 && UnityEngine.Random.value < dt * 26) Oyun.parca.Ekle(q.esya.t.TransformPoint(new Vector3(G.Ras(-.15f, .15f), -.2f, G.Ras(-.15f, .15f))), new Vector3(G.Ras(-1, 1), 1.2f, G.Ras(-1, 1)), .7f, .05f, .035f, Arayuz.H(0xe08a22), 1, 9); q.keyif = Mathf.Min(q.keyif, q.dolu + 4); break; }
                case Huy.Ritim: q.ort += (v - q.ort) * (1 - Mathf.Exp(-dt * .9f)); q.tuttu = v > 5 && Mathf.Abs(v - q.ort) < 1.35f; k = q.tuttu ? 3.8f : son || q.sn < 4 ? 0 : -1.6f; if (savruk) k -= 4; if (v > 2 && (q.vurT -= dt) <= 0) { q.vurT = q.tuttu ? .42f : G.Ras(.2f, .75f); q.zip = 1; Ses.Cal("carp", .22f, q.yer); } break;
            }
            if (q.kalan < 0 && q.t.huy != Huy.Naz) k -= 1.8f; q.Ekle(k * dt); q.kotuSn = k < -3 ? q.kotuSn + dt : 0; if (q.kotuSn > .4f) Tepki(q, false); else if (k > 2 && q.keyif > 70 && G.t > q.tepkiT + 5) Tepki(q, true);
        }
        static void Kir(Yolcu q, int n) { q.sayT = .9f; n = Mathf.Min(n, q.say); if (n == 0) return; q.say -= n; q.zip = 1; q.Ekle(-3 * n); Ses.Cal("sik", 1, q.yer); for (int i = 0; i < 6; i++) Oyun.parca.Ekle(q.esya.t.position - Vector3.up * .25f, new Vector3(G.Ras(-1.4f, 1.4f), G.Ras(.6f, 2), G.Ras(-1.4f, 1.4f)), .8f, .05f, .03f, i % 2 == 0 ? Arayuz.SARI : Arayuz.BEYAZ, 1, 8); Tepki(q, false); }
        static void Ihlal(Yolcu q) { q.sayT = 2.4f; q.say++; q.Ekle(-4); Ses.Cal("tik", 1, q.yer); Tepki(q, false, true); }
        /// Balonla tepki; aynı anda konuşup durmasın diye aralık bırakır.
        static void Tepki(Yolcu q, bool iyi, bool hemen = false) { if (q.t.huy == Huy.Sessiz || G.t < (hemen ? q.tepkiT - 2.2f : q.tepkiT)) return; q.tepkiT = G.t + 3.6f; Soyle(q, G.Sec(iyi ? q.t.iyi : q.t.kotu), true); }
        static void Soyle(Yolcu q, string m, bool hemen = false) { if (!hemen && G.t < q.susT) return; float sn = Mathf.Clamp(1.5f + m.Length * .045f, 2.2f, 4.6f); q.susT = G.t + sn + .3f; q.lafT = G.t + sn + G.Ras(2.6f, 4.4f); Konusma.Balon(q.yerF, m, sn); Ses.Mirilti(q.tohum, Mathf.Min(1.5f, m.Length * .03f)); }
        static void Carpti(float h)
        {
            if (!aktif || faz != Faz.Gotur || !yolcuVar) return; var q = yc; if (q.t.huy == Huy.Numara && h < 7) { q.Ekle(3); Soyle(q, "Bu da sayılır! Yaz bunu!", true); return; }
            q.Ekle(-Mathf.Min(24, 5 + h * 1.5f)); if (q.t.huy == Huy.Sarsma) { q.sayT = 0; Kir(q, 2 + (int)(h * .6f)); } if (q.t.huy == Huy.Viraj) q.dolu = Mathf.Max(0, q.dolu - 6 - h * 2); if (q.t.huy == Huy.Kural) { Ihlal(q); return; } q.panik = 1.5f; Tepki(q, false, true);
        }
        static void NumaraOldu(Numara n)
        {
            if (!aktif || faz != Faz.Gotur || !yolcuVar) return; var q = yc; if (q.t.huy == Huy.Numara) { q.say++; q.Ekle(Mathf.Min(32, 12 + n.puan * 1.2f)); Tepki(q, true, true); Ses.Cal("alkis", .5f, q.yer); return; }
            if (q.t.huy == Huy.Hizli) { q.Ekle(3); return; } q.Ekle(-7); Tepki(q, false, true);
        }
        static void Korna()
        {
            if (!aktif || faz != Faz.Gotur || !yolcuVar) return; var q = yc; if (q.t.huy == Huy.Korna) { q.Ekle(-15); q.panik = 2.4f; Soyle(q, "Kornaya basma! Paşa not aldı!", true); for (int i = 0; i < 5; i++) Oyun.parca.Ekle(q.esya.t.position - Vector3.up * .3f, new Vector3(G.Ras(-1, 1), G.Ras(.5f, 1.4f), G.Ras(-1, 1)), 1.8f, .06f, .05f, Arayuz.BEYAZ, .95f, .5f); }
            else if (q.t.huy == Huy.Telefon) { q.Ekle(-7); Soyle(q, "Basma şuna! Ofisteyim dedim adama!", true); } else if (q.t.huy == Huy.Kural && q.sayT <= 0) Ihlal(q); else if (q.t.huy == Huy.Ritim) { q.Ekle(2); Soyle(q, "Korna da ritme girdi, helal!"); }
        }
        /// Levent Bey'in toplantısı yolda başka yere alınır: hedef değişir, ücret uzar.
        static void AdresDegis(Yolcu q)
        {
            q.degisti = true; if (!AdresSec(null, Motor.x, Motor.z, 60, 150, 85, out var h, out _) || h.ad == q.hedef.ad) return; float ek = RotaUz(Rota(Motor.x, Motor.z, h.x, h.z)), yeni = Mathf.Min(320, q.gidilen + ek); yolTop += yeni - q.yol; q.yol = Mathf.Max(90, yeni); q.kalan = ek / q.t.tempo + 14; q.hedef = h; Kaldirim(h, out q.kx, out q.kz, out q.hx, out q.hz);
            hedefX = q.hx; hedefZ = q.hz; hedefAd = h.ad; Hedef.Koy(q.hx, q.hz, h.ad); GBaslik(q); olcSn = 0; Ses.Cal("zil", .7f); Soyle(q, "Dur dur! Toplantı yeri değişti: " + h.ad + "!", true);
        }
        static void Vardi(Yolcu q)
        {
            int bah = Mathf.RoundToInt(80 * Mathf.Pow(Mathf.Clamp01((q.keyif - 35) / 65), 1.6f)), sure = q.t.huy == Huy.Naz ? (q.kalan > -12 ? 12 : 0) : q.kalan > 0 ? Mathf.Min(16, Mathf.RoundToInt(q.kalan * .9f)) : 0, top = Mathf.RoundToInt(TEMEL + METRE * q.yol) + bah + sure;
            liste.Add(new Sonuc { ad = q.t.ad, not = NotYaz(q) + (bah > 0 ? ", bahşiş " + bah : ", bahşiş yok"), ucret = top, tamam = true }); kazanc += top; keyifTop += q.keyif; G.Para(top, q.t.ad); Kopru.Titret(25); if (bah > 45) Ses.Cal("iyi");
            for (int i = 0; i < 7; i++) Oyun.parca.Ekle(q.yer + Vector3.up * 1.1f, new Vector3(G.Ras(-.8f, .8f), G.Ras(2, 3.4f), G.Ras(-.8f, .8f)), .8f, .07f, .05f, Arayuz.SARI, 1, 9, 2); Indir(q); Soyle(q, G.Sec(q.keyif >= 52 ? q.t.son : q.t.sonKotu), true); Sirada(1.5f);
        }
        static string NotYaz(Yolcu q)
        {
            switch (q.t.huy)
            {
                case Huy.Sarsma: return q.say == 30 ? "Bütün yumurtalar sağlam" : q.say + "/30 yumurta sağlam"; case Huy.Hizli: return q.kalan > 0 ? "Nikâha yetişti" : "Nikâha geç kaldı"; case Huy.Yavas: return q.say + "/8 konu tekrar etti"; case Huy.Numara: return q.say > 0 ? q.say + " numara gördü" : "Hiç numara görmedi"; case Huy.Sessiz: return "Bir cümle kurdu";
                case Huy.Durma: return q.keyif > 50 ? "Balık taze" : "Balık biraz düşünceli"; case Huy.Korna: return q.keyif > 50 ? "Paşa sakin" : "Paşa tüy döktü"; case Huy.Kural: return q.say == 0 ? "Tutanak tertemiz" : q.say + " ihlal yazdı"; case Huy.Telefon: return q.degisti ? "Yolda adres değiştirdi" : "Telefonu kapatmadı"; case Huy.Naz: return "Tam vaktinde geç kaldı";
                case Huy.Viraj: return "Tencerenin %" + Mathf.RoundToInt(q.dolu) + " kadarı duruyor"; default: return q.keyif > 50 ? "Ritim tuttu" : "Ritim yolda düştü";
            }
        }
        static void Sirada(float sn) { yc = null; yolcuVar = false; KediBirak(); no++; faz = Faz.Ara; araSn = sn; gBaslik = no >= KISI ? "Vardiya tamam" : no + "/" + KISI + " · Sıradaki yolcu"; Hedef.Sil(); }
        /// Yolcu para vermeden ayrılır (düşme, vazgeçme).
        static void Kaybet(Yolcu q, string not, string laf) { liste.Add(new Sonuc { ad = q.t.ad, not = not }); if (yolcuVar) Indir(q); else if (q.hal != Hal.Savrul) { q.hal = Hal.Git; q.sn = 0; q.kx = q.x; q.kz = q.z; } if (laf != null) Soyle(q, laf, true); Ses.Cal("kotu"); Sirada(2.4f); }
        static void Dustu(Yolcu q) { yolcuVar = false; q.hal = Hal.Savrul; q.sn = 0; q.vx = Motor.vx * .55f + G.Ras(-1.5f, 1.5f); q.vz = Motor.vz * .55f + G.Ras(-1.5f, 1.5f); q.vy = 3.2f; q.y += .5f; q.panik = 3; Kaybet(q, "Düştü, yürümeyi seçti", null); }
        /// Arkadaki yolcuyu kaldırım tarafına indirir.
        static void Indir(Yolcu q) { yolcuVar = false; q.hal = Hal.In; q.q = 0; q.sn = 0; q.p0 = q.yer; float fx = Mathf.Cos(Motor.yon), fz = -Mathf.Sin(Motor.yon), s = (q.kx - q.x) * fx + (q.kz - q.z) * fz >= 0 ? .95f : -.95f, px = q.x + fx * s, pz = q.z + fz * s; Carp(ref px, ref pz, .3f, q.y + .3f); q.p1 = new Vector3(px, Zemin(px, pz), pz); }
        /// İş dışarıdan kesildi (motor kilitlendi, iptal): arkadaki iner, bekleyen yürür gider.
        static void Dagil() { if (!aktif) return; aktif = false; KediBirak(); if (yc != null) { if (yolcuVar) Indir(yc); else { yc.hal = Hal.Git; yc.sn = 0; yc.kx = yc.x; yc.kz = yc.z; } Soyle(yc, "Neyse, hava güzel. Yürürüm.", true); } yc = null; yolcuVar = false; }
        static void Bitir()
        {
            int tam = 0; foreach (var s in liste) if (s.tamam) tam++; if (yc != null) { yc.hal = Hal.Git; yc.sn = 0; yc.kx = yc.x; yc.kz = yc.z; yc = null; } aktif = yolcuVar = false; G.Sogut("taksi", 1);
            if (tam == 0) { Isler.Iptal(liste.Count == 0 ? "Tek yolcu almadan döndün. Hayri telsizin fişini çekti." : "Hiçbir yolcu sonuna kadar dayanamadı. Hayri de zor dayanıyor."); return; }
            float ort = keyifTop / tam; int it = Mathf.Max(1, Mathf.RoundToInt((6 + 8 * Kis((ort - 40) / 45, 0, 1)) * tam / KISI)); Isler.Bitir("taksi", kazanc); G.Itibar(it, "Motor taksi");
            string soz = tam == KISI ? (ort > 78 ? "Beşte beş, hepsi güle oynaya! Kırk yılda bir ben, bir de sen." : ort > 55 ? "Fena değil. Seni duvara asarım. Fotoğrafını yani." : "Beşi de indi, buna şükür. Yüzlerine bakmadım, sen de bakma.") : liste.Count < KISI ? "Erken bıraktın. Kalan yolcular bana baktı, ben de göğe baktım." : "Yolcu düşürme hakkı ayda birdir. Bugün ayın kaçı, bir bak bakayım.";
            Oyun.Baslat(Ozet(new List<Sonuc>(liste), kazanc, it, soz));
        }
        static IEnumerator Ozet(List<Sonuc> l, int top, int it, string soz)
        {
            float t = 0; while (t < (G.test ? .1f : .9f) || t < 15 && (G.mesgul > 0 || G.duraklat > 0 || Oyuncu.mod == Mod.Dusme || v > 5)) { t += Time.deltaTime; yield return null; }
            var p = Arayuz.PencereAc("Vardiya bitti", true, 560); bool dar = Arayuz.boyut.x < 520, kisa = Arayuz.kisa; Ses.Cal(l.Count == KISI ? "unvan" : "iyi", .7f); Arayuz.Dikey(Arayuz.Kutu(p.ic, "Bos"), 0);
            foreach (var s in l)
            {
                var r = Arayuz.Kutu(p.ic, "Satir"); Arayuz.Yatay(r, 10, 0, 0); var o = Arayuz.Kutu(r, "Yazi"); if (dar) Arayuz.Dikey(o, 0); else Arayuz.Yatay(o, 10); Arayuz.Olcu(o, -1, -1, 1); var ad = Arayuz.Metin(o, s.ad, 16, Arayuz.MUR, Arayuz.kalin); if (!dar) Arayuz.Olcu(ad, 150); Arayuz.Metin(o, s.not, kisa || dar ? 14 : 15, Arayuz.SOLUK);
                Arayuz.Metin(r, s.ucret > 0 ? "+" + G.Tl(s.ucret) : "0 TL", 16, s.ucret > 0 ? Arayuz.YES : Arayuz.KIR, Arayuz.kalin, TextAnchor.MiddleRight).horizontalOverflow = HorizontalWrapMode.Overflow;
            }
            Arayuz.Olcu(Arayuz.Panel(p.ic, Arayuz.H(0xd9c79d), 0, "Cizgi"), -1, 1); var tr = Arayuz.Kutu(p.ic, "Toplam"); Arayuz.Yatay(tr, 10); Arayuz.Olcu(Arayuz.Metin(tr, "Toplam · itibar +" + it, 17, Arayuz.PET, Arayuz.kalin), -1, -1, 1); Arayuz.Metin(tr, G.Tl(top), 20, Arayuz.PET, Arayuz.baslik, TextAnchor.MiddleRight).horizontalOverflow = HorizontalWrapMode.Overflow;
            Arayuz.Metin(p.ic, "Hayri Usta: " + soz, kisa ? 15 : 16, Arayuz.MUR); Arayuz.Dugme(p.ic, "Eyvallah usta", p.Kapat, Dt.Ana); p.Yenile(); yield return null; if (p.acik) p.Yenile(); if (G.test) { yield return new WaitForSeconds(.2f); p.Kapat(); }
        }

        // ---- Gösterge yazıları (yalnızca değişince yeniden kurulur)
        static string gBaslik, gAlt, gYazi, cYazi; static int gMetre = -2, cBand = -1, cSay = -1; static Yolcu cKim; static readonly string[] SAYI = new string[181];
        static int Yuvarla(float m) => m < 14 ? -1 : Mathf.RoundToInt(m / 10) * 10;
        static string Sayac(float s) { int i = Mathf.Clamp(Mathf.CeilToInt(s), 0, 180); return SAYI[i] ??= i.ToString(); }
        static void Yaz(string b, string alt, int metre, string sayac) { if (!ReferenceEquals(alt, gAlt) || metre != gMetre) { gAlt = alt; gMetre = metre; gYazi = metre < 0 ? alt : alt + " · " + metre + " m"; } Gosterge.gorev = new GorevYazi { sayac = sayac, b = b, a = gYazi }; }
        static string Cubuk(Yolcu q)
        {
            int b = Mathf.Clamp((int)(q.keyif / 20), 0, 4), s = q.t.huy == Huy.Viraj ? Mathf.CeilToInt(q.dolu / 5) * 5 : q.t.huy == Huy.Ritim ? (q.tuttu ? 1 : 0) : q.t.huy == Huy.Durma ? (q.durSn > 1.3f ? 1 : 0) : q.say; if (b == cBand && s == cSay && q == cKim) return cYazi; cBand = b; cSay = s; cKim = q; string e = "";
            switch (q.t.huy) { case Huy.Sarsma: e = " · " + s + "/30 yumurta"; break; case Huy.Yavas: e = " · " + s + "/8 konu"; break; case Huy.Numara: e = s > 0 ? " · " + s + " numara" : ""; break; case Huy.Kural: e = s > 0 ? " · " + s + " ihlal" : " · ihlal yok"; break; case Huy.Viraj: e = " · tencere %" + s; break; case Huy.Ritim: e = s > 0 ? " · ritim tuttu" : " · ritim arıyor"; break; case Huy.Durma: e = s > 0 ? " · koku arttı" : ""; break; }
            return cYazi = BAND[b] + e;
        }

        // ---- Yolcunun canlandırması
        static void Don(Yolcu q, float h, float dt, float hiz) => q.yon += AciFark(q.yon, h) * Mathf.Min(1, dt * hiz);
        static float Yuru(Yolcu q, float hx, float hz, float hizi, float dt) { float dx = hx - q.x, dz = hz - q.z, d = Hip(dx, dz); if (d > .02f) { float a = Mathf.Min(d, hizi * dt); q.x += dx / d * a; q.z += dz / d * a; if (d > .2f) Don(q, Mathf.Atan2(dx, dz), dt, 10); } Carp(ref q.x, ref q.z, .28f, q.y + .3f); q.hiz = d > .1f ? hizi : 0; return d; }
        static void YolcuAdim(Yolcu q, float dt)
        {
            q.sn += dt; var p = Poz.Yuru; PozAyar o = default; bool arkada = false, yerde = true; float u = G.Uzak(q.x, q.z);
            switch (q.hal)
            {
                case Hal.Bekle:
                    Don(q, u < 60 ? Mathf.Atan2(Oyuncu.x - q.x, Oyuncu.z - q.z) : q.bakYon, dt, 7); p = u < 60 && q.t.huy != Huy.Sessiz ? Poz.El : Poz.Bekle;
                    if (u < .9f && u > .01f && Oyuncu.mod == Mod.Motor) { q.x += (q.x - Oyuncu.x) / u * (.9f - u); q.z += (q.z - Oyuncu.z) / u * (.9f - u); } break;
                case Hal.Gel:
                    {
                        var h = Motor.n.t.TransformPoint(new Vector3(.72f * q.yan, 0, -.5f)); float d = Yuru(q, h.x, h.z, Mathf.Clamp(2.5f + v, 2.5f, 5.5f), dt); o.hiz = q.hiz;
                        if (d < .3f || q.sn > 5 && v < 1) { q.hal = Hal.Atla; q.q = 0; q.p0 = Motor.n.t.InverseTransformPoint(q.yer); q.n.Ag = q.kask; yolcuVar = true; Ses.Cal("sicra", .7f, q.yer); }
                        else if (v > 4.5f || d > 9) { q.hal = Hal.Bekle; q.sn = 0; faz = Faz.Al; if (q.t.huy != Huy.Sessiz) Soyle(q, "Hop! Ben daha binmedim!", true); } break;
                    }
                case Hal.Atla: q.q = Mathf.Min(1, q.q + dt / .42f); arkada = true; p = Poz.Arka; break;
                case Hal.Arka: arkada = true; p = Poz.Arka; o.korku = q.t.huy != Huy.Hizli && q.t.huy != Huy.Numara && q.t.huy != Huy.Sessiz && q.t.huy != Huy.Durma && (teker || Motor.havada && v > 6); break;
                case Hal.In: { q.q = Mathf.Min(1, q.q + dt / .4f); var w = Vector3.Lerp(q.p0, q.p1, q.q) + Vector3.up * Mathf.Sin(q.q * Mathf.PI) * .3f; q.x = w.x; q.y = w.y; q.z = w.z; yerde = false; p = q.q < .45f ? Poz.Arka : Poz.Yuru; if (q.q >= 1) { q.hal = Hal.Ode; q.sn = 0; q.n.Ag = q.ag; } break; }
                case Hal.Ode: Don(q, Mathf.Atan2(Oyuncu.x - q.x, Oyuncu.z - q.z), dt, 9); p = Poz.Konus; if (q.sn > 1.9f) { q.hal = Hal.Git; q.sn = 0; } break;
                case Hal.Git:
                    {
                        if (q.dx == 0 && q.dz == 0) { YakinKenar(q.kx, q.kz, out var ek); float ax = q.kx - ek.x, az = q.kz - ek.y, l = Mathf.Max(.01f, Hip(ax, az)), y = Mathf.Sin(Motor.yon) * az / l - Mathf.Cos(Motor.yon) * ax / l > 0 ? -1 : 1; q.dx = az / l * y; q.dz = -ax / l * y; q.q = 0; q.n.Ag = q.ag; }
                        float hizi = q.t.huy == Huy.Hizli ? 4.8f : q.t.huy == Huy.Naz ? 1.5f : 2; if (q.q == 0) { if (Yuru(q, q.kx, q.kz, hizi, dt) < .4f || q.sn > 5) q.q = 1; } else Yuru(q, q.x + q.dx * 3, q.z + q.dz * 3, hizi, dt); o.hiz = q.hiz; if (q.sn > 7 && (u > 42 || !q.n.Gorunuyor) || q.sn > 26) q.bit = true; break;
                    }
                case Hal.Savrul:
                    if (q.vy != 0) { q.vy -= 12 * dt; q.y += q.vy * dt; q.x += q.vx * dt; q.z += q.vz * dt; Carp(ref q.x, ref q.z, .35f, q.y); float yr = Zemin(q.x, q.z); if (q.y <= yr) { q.y = yr; q.vy = 0; q.sn = 0; for (int i = 0; i < 5; i++) Oyun.parca.Ekle(new Vector3(q.x, yr + .15f, q.z), new Vector3(G.Ras(-1.2f, 1.2f), .8f, G.Ras(-1.2f, 1.2f)), .8f, .15f, .4f, Arayuz.H(0xd8d2c6), .5f); } p = Poz.Dus; yerde = false; }
                    else { p = q.sn < 1.1f ? Poz.Yat : Poz.Sersem; if (q.sn > 2.2f) { q.hal = Hal.Git; q.sn = 0; q.kx = q.x; q.kz = q.z; Soyle(q, G.Sec(q.t.dus), true); } } break;
            }
            if (arkada)
            {
                Motor.Arkaya(q.n); if (q.hal == Hal.Atla) { var m = Motor.n.t; float e = q.q * q.q * (3 - 2 * q.q); q.n.t.position = Vector3.Lerp(m.TransformPoint(q.p0), q.n.t.position, e) + Vector3.up * Mathf.Sin(q.q * Mathf.PI) * .34f; if (q.q >= 1) { q.hal = Hal.Arka; YolaCik(q); } } var w = q.n.t.position; q.x = w.x; q.y = w.y; q.z = w.z; q.yon = Motor.yon;
            }
            else { if (yerde) q.y = Zemin(q.x, q.z); q.n.Koy(q.x, q.y, q.z, q.yon); }
            q.yer = new Vector3(q.x, q.y, q.z); bool gor = u < 130 && !G.icerde; q.n.Acik = q.esya.Acik = gor; if (!gor) { q.eYer = q.yer; return; } q.s.Uygula(p, dt, o); Kollar(q, dt); q.n.Yaz(dt); EsyaAdim(q, dt);
        }

        // Kemik dönme merkezleri: Insan.Matrisler'den ölçülür, iskelet değişse de tutar.
        static readonly Vector3[] mil = new Vector3[Insan.KEMIK];
        static void MilBul()
        {
            var a = new Vector3[Insan.KEMIK]; var m = new Matrix4x4[16]; Insan.Matrisler(a, Vector3.zero, m); Vector3 kok = -(Vector3)m[0].GetColumn(3);
            for (int i = 0; i < Insan.KEMIK; i++) { a[i] = new Vector3(Mathf.PI, 0, 0); Insan.Matrisler(a, kok, m); Vector3 q = m[i].GetColumn(3); a[i] = new Vector3(0, Mathf.PI, 0); Insan.Matrisler(a, kok, m); Vector3 w = m[i].GetColumn(3); a[i] = default; mil[i] = new Vector3(w.x, q.y, q.z) * .5f; }
        }
        static Quaternion Aci(Vector3 r) => Quaternion.AngleAxis(r.x * Mathf.Rad2Deg, Vector3.right) * Quaternion.AngleAxis(r.y * Mathf.Rad2Deg, Vector3.up) * Quaternion.AngleAxis(r.z * Mathf.Rad2Deg, Vector3.forward);
        /// Hazır pozun üstüne tek kolu verilen açılara çeker (telefon kulakta, defter elde, burun tutma…). w: 0..1
        static void Kol(Matrix4x4[] m, bool sag, Vector3 ust, Vector3 on, float w)
        {
            int k = sag ? Insan.KOLL : Insan.KOLR, o = sag ? Insan.ONL : Insan.ONR; var g = m[Insan.GOVDE]; Quaternion qk = Quaternion.Slerp(Quaternion.Inverse(g.rotation) * m[k].rotation, Aci(ust), w), qo = Quaternion.Slerp(Quaternion.Inverse(m[k].rotation) * m[o].rotation, Aci(on), w);
            m[k] = g * Matrix4x4.TRS(mil[k], qk, Vector3.one) * Matrix4x4.Translate(-mil[k]); m[o] = m[k] * Matrix4x4.TRS(mil[o], qo, Vector3.one) * Matrix4x4.Translate(-mil[o]);
        }
        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);
        static void Kollar(Yolcu q, float dt)
        {
            bool ar = q.hal == Hal.Arka || q.hal == Hal.Atla, dur = q.hal == Hal.Bekle; float sg = 0, sl = 0, t = G.t; if (q.hal != Hal.Savrul && q.hal != Hal.In) switch (q.t.huy)
                {
                    case Huy.Hizli: if (ar && teker) { sg = sl = 1; q.a = V(-1.15f, 0, -.3f); q.c = V(-1.15f, 0, .3f); q.b = q.d = V(-1.5f + Mathf.Sin(t * 12) * .08f, 0, 0); } else if (!ar && !dur) { sg = 1; q.a = V(-.5f, 0, .05f); q.b = V(-1.1f, 0, 0); } break;
                    case Huy.Yavas: sl = 1; q.c = V(-.72f, 0, .2f); q.d = V(-1.2f, .3f, 0); break;
                    case Huy.Numara: if (ar && (teker || kayma || Motor.havada || v > 12)) { sg = 1; q.a = V(-2.5f + Mathf.Sin(t * 9) * .2f, 0, .35f); q.b = V(-.25f, 0, 0); } break;
                    case Huy.Durma: sl = 1; q.c = V(-2.9f, 0, -.16f); q.d = V(-.3f, 0, .12f); if (ar) { sg = 1; q.a = V(-2.9f, 0, .16f); q.b = V(-.3f, 0, -.12f); } break;
                    case Huy.Kural: sl = 1; q.c = V(-.72f, 0, .22f); q.d = V(-1.15f, .3f, 0); if (!dur) { sg = 1; q.a = V(-.78f, 0, -.28f); q.b = V(-1.25f + Mathf.Sin(t * 11) * .06f, -.35f + Mathf.Sin(t * 7) * .09f, 0); } break;
                    case Huy.Telefon: sg = 1; q.a = V(-1.05f, 0, .42f); q.b = V(-2.5f, 0, -.25f); if (dur) { sl = 1; q.c = V(-2.8f, 0, -.3f - Mathf.Sin(t * 9) * .35f); q.d = V(0, 0, -Mathf.Sin(t * 9) * .3f); } break;
                    case Huy.Ritim: sl = 1; q.zip = Mathf.MoveTowards(q.zip, 0, dt * 6); q.c = V(-.35f, 0, -.75f + q.zip * .35f); q.d = V(-.9f + q.zip * .5f, 0, .5f); break;
                }
            q.sagW = Mathf.MoveTowards(q.sagW, sg, dt * 6); q.solW = Mathf.MoveTowards(q.solW, sl, dt * 6); if (q.sagW > 0) Kol(q.s.m, true, q.a, q.b, q.sagW); if (q.solW > 0) Kol(q.s.m, false, q.c, q.d, q.solW);
        }

        // ---- Eşyalar: her yolcunun yanında taşıdığı şey. Asılı olanlar (sepet, kafes, tencere) ivmeyle salınır.
        static Matrix4x4 Dn(Vector3 o, float x, float y, float z) => Matrix4x4.TRS(o, Quaternion.Euler(x, y, z), Vector3.one) * Matrix4x4.Translate(-o);
        static void EsyaAdim(Yolcu q, float dt)
        {
            var e = q.esya; var T = q.n.t; var m = q.s.m; var h = q.t.huy; bool ar = q.hal == Hal.Arka || q.hal == Hal.Atla, asili = h == Huy.Sarsma || h == Huy.Korna || h == Huy.Viraj; int k = Insan.GOVDE; Vector3 nk = V(0, 1.1f, -.25f);
            if (asili) { if (ar) nk = V(-.5f, 1.24f, .1f); else { k = Insan.ONR; nk = V(-.27f, .8f, .03f); } } else if (h == Huy.Hizli || h == Huy.Numara || h == Huy.Telefon) { k = Insan.ONL; nk = Insan.SAG_EL; } else if (h == Huy.Yavas || h == Huy.Kural) { k = Insan.ONR; nk = Insan.SOL_EL; } else if (h == Huy.Durma) { k = Insan.KAFA; nk = V(0, 1.95f, 0); } else if (h == Huy.Naz) { k = Insan.KAFA; nk = V(0, 1.82f, -.2f); } else if (h == Huy.Ritim) nk = V(-.46f, 1.05f, .04f);
            var po = T.TransformPoint(m[k].MultiplyPoint3x4(nk)); var hz = (po - q.eYer) / dt; if ((po - q.eYer).sqrMagnitude > 9) hz = q.eHiz = default; var iv = (hz - q.eHiz) / dt; q.eHiz = hz; q.eYer = po; iv.y = 0; iv = Vector3.ClampMagnitude(iv, 14); q.salV += ((iv * .07f - q.sal) * 55 - q.salV * 4.5f) * dt; q.sal = Vector3.ClampMagnitude(q.sal + q.salV * dt, .8f);
            e.t.SetPositionAndRotation(po, asili ? Quaternion.FromToRotation(Vector3.up, Vector3.up + q.sal) * Quaternion.AngleAxis(q.yon * Mathf.Rad2Deg, Vector3.up) : T.rotation * m[k].rotation); float t = G.t, s = Mathf.Sin(t * 13), hr = ar ? v : 0;
            switch (h)
            {
                case Huy.Sarsma: q.zip = Mathf.MoveTowards(q.zip, 0, dt * 1.6f); for (int i = 0; i < 10; i++) e.m[1 + i] = i * 3 < q.say ? Matrix4x4.Translate(V(0, Mathf.Abs(Mathf.Sin(t * 19 + i * 1.7f)) * (.012f * Mathf.Min(1, hr / 8) + .09f * q.zip), 0)) : Matrix4x4.Scale(Vector3.zero); break;
                case Huy.Korna: { bool pn = q.panik > 0; float c = pn ? Mathf.Sin(t * 38) * 65 : Mathf.Max(0, Mathf.Sin(t * 1.1f) - .92f) * 500; e.m[1] = Matrix4x4.Translate(V(pn ? Mathf.Sin(t * 17) * .04f : 0, pn ? Mathf.Abs(Mathf.Sin(t * 9)) * .1f : 0, pn ? Mathf.Cos(t * 13) * .03f : 0)); e.m[2] = e.m[1] * Dn(V(.045f, -.37f, 0), 0, 0, c); e.m[3] = e.m[1] * Dn(V(-.045f, -.37f, 0), 0, 0, -c); break; }
                case Huy.Viraj: { var yr = Quaternion.Inverse(e.t.rotation) * q.sal; e.m[1] = Matrix4x4.Translate(V(0, -(1 - q.dolu / 100) * .17f, 0)) * Dn(V(0, -.24f, 0), Mathf.Clamp(yr.z * 40, -14, 14), 0, Mathf.Clamp(-yr.x * 40, -14, 14)); break; }
                case Huy.Durma: for (int i = 0; i < 4; i++) e.m[1 + i] = Dn(V(-.15f + i * .1f, .17f, -.12f), 0, Mathf.Sin(t * (9 + i) + i) * (Mathf.Sin(t * .9f + i * 2) > .3f ? 26 : 4), 0); break;
                case Huy.Naz: { float kl = Mathf.Min(68, hr * 6.5f), ds = Mathf.Sin(t * 9) * (3 + hr * .9f); e.m[1] = Dn(V(0, 0, 0), kl * .7f + 6, 0, ds * .3f); e.m[2] = e.m[1] * Dn(V(0, -.24f, -.02f), kl * .3f + Mathf.Sin(t * 9 - 1) * (2 + hr), 0, ds * .4f); e.m[3] = e.m[2] * Dn(V(0, -.48f, -.03f), Mathf.Sin(t * 9 - 2) * (3 + hr * 1.6f), 0, ds * .5f); break; }
                case Huy.Kural: e.m[1] = Matrix4x4.Translate(V(s * .03f, Mathf.Sin(t * 5) * .05f, 0)); break;
                case Huy.Yavas: e.m[1] = Dn(V(0, -.1f, .02f), 0, Mathf.Max(0, Mathf.Sin(t * (1 + hr * .8f))) * 70, 0); break;
                case Huy.Sessiz: { var yr = Quaternion.Inverse(e.t.rotation) * q.sal; e.m[1] = Dn(V(0, .1f, 0), Mathf.Clamp(yr.z * -45, -20, 20) - Mathf.Min(16, hr), 0, Mathf.Clamp(yr.x * 45, -20, 20) + s * Mathf.Min(3, hr * .25f)); break; }
            }
            e.Yaz(dt);
        }
        static Mesh EsyaAg(Huy h)
        {
            var y = new Yapi { kemik = 0 };
            switch (h)
            {
                case Huy.Sarsma: // hasır sepet, saman, yumurtalar (kemik 1–10)
                    y.Silindir(0, -.37f, 0, .15f, .2f, .18f, 9, 0xc28d4c, new Ay { alt = 0x8a5c2c }); y.Silindir(0, -.4f, 0, .172f, .178f, .025f, 9, 0x8a5c2c); y.Silindir(0, -.285f, 0, .214f, .214f, .03f, 9, 0x8a5c2c); y.Silindir(0, -.266f, 0, .185f, .185f, .012f, 9, 0xdcc07a);
                    foreach (int s in IKI) { y.Boru(.2f * s, -.28f, 0, .14f * s, -.07f, 0, .013f, 0x8a5c2c); y.Boru(.14f * s, -.07f, 0, 0, 0, 0, .013f, 0x8a5c2c); }
                    for (int i = 0; i < 10; i++) { y.kemik = 1 + i; float a = i * 2.4f, r = Mathf.Sqrt((i + .3f) / 10) * .15f; y.Kure(Mathf.Sin(a) * r, -.235f, Mathf.Cos(a) * r, .042f, .054f, .042f, i % 3 == 0 ? 0xe9c9a0 : 0xfaf4ea, new Ay { s = 6, t = 4 }); } break;
                case Huy.Korna: // kafes, içinde taklacı Paşa (1 gövde, 2–3 kanat)
                    y.parlak = .3f; y.Silindir(0, -.5f, 0, .17f, .17f, .035f, 10, 0x2f6b73); y.parlak = .5f; for (int i = 0; i < 10; i++) { float a = i * .6283f, x = Mathf.Sin(a) * .155f, z = Mathf.Cos(a) * .155f; y.Boru(x, -.49f, z, x, -.2f, z, .006f, 0xd9b23c, 4); y.Boru(x, -.2f, z, x * .15f, -.05f, z * .15f, .006f, 0xd9b23c, 4); } y.Silindir(0, -.2f, 0, .162f, .162f, .014f, 10, 0xd9b23c, new Ay { acik = true }); y.Silindir(0, -.03f, 0, .03f, .03f, .05f, 6, 0xd9b23c); y.parlak = 0; y.Boru(-.12f, -.42f, 0, .12f, -.42f, 0, .008f, 0x8a5c2c, 4);
                    y.kemik = 1; y.Kure(0, -.365f, 0, .055f, .055f, .08f, 0xf4f1ea, new Ay { s = 7, t = 4 }); y.Kure(0, -.295f, .05f, .036f, .036f, .038f, 0x8a4b2a, new Ay { s = 6, t = 4 }); y.Kutu(0, -.3f, .095f, .014f, .014f, .03f, 0xe0a040); y.Kutu(0, -.37f, -.1f, .06f, .012f, .09f, 0x8a4b2a); foreach (int s in IKI) { y.kemik = s > 0 ? 2 : 3; y.Kutu(.06f * s, -.36f, -.01f, .02f, .06f, .12f, 0xd8cbb8); } break;
                case Huy.Viraj: // çelik tencere, yüzü (kemik 1) mercimek
                    y.parlak = .6f; y.Silindir(0, -.35f, 0, .175f, .18f, .25f, 12, 0xb9bec4, new Ay { ust = 0x7d3a10 }); y.Silindir(0, -.225f, 0, .192f, .192f, .02f, 12, 0xdfe3e7, new Ay { acik = true }); foreach (int s in IKI) { y.Boru(.185f * s, -.25f, 0, .15f * s, -.05f, 0, .012f, 0x8d9299); y.Boru(.15f * s, -.05f, 0, 0, 0, 0, .012f, 0x8d9299); } y.parlak = .25f; y.kemik = 1; y.Silindir(0, -.236f, 0, .168f, .168f, .035f, 12, 0xe08a22); y.Kure(.05f, -.215f, .04f, .03f, .012f, .03f, 0xb5341c, new Ay { s = 5, t = 3 }); y.Kure(-.06f, -.215f, -.02f, .025f, .01f, .025f, 0x4f8a3a, new Ay { s = 5, t = 3 }); break;
                case Huy.Durma: // buzlu balık kasası, kuyruklar (1–4)
                    y.Kutu(0, .06f, 0, .52f, .12f, .36f, 0x2f7fc0, new Ay { tx = 1.06f, tz = 1.06f }); y.Kutu(0, .125f, 0, .56f, .025f, .39f, 0x1d5b86); y.Kutu(0, .135f, 0, .5f, .025f, .33f, 0xeaf3f7); y.parlak = .5f; for (int i = 0; i < 4; i++) { float x = -.15f + i * .1f; y.kemik = 0; y.Kure(x, .17f, .03f, .042f, .034f, .15f, i % 2 == 0 ? 0x9fb4c0 : 0x7f9aac, new Ay { s = 6, t = 4, alt = 0xe8eef1 }); y.Kutu(x + .025f, .185f, .13f, .014f, .014f, .014f, 0x101418); y.kemik = 1 + i; y.Kutu(x, .175f, -.16f, .014f, .1f, .09f, 0x6d8798, new Ay { tz = .5f }); } break;
                case Huy.Ritim: // davul: ekseni yana bakar, askılı
                    y.At(0, 0, 0, V(0, 0, Mathf.PI / 2), () => { y.Silindir(0, 0, 0, .26f, .26f, .27f, 12, 0xa3231f, new Ay { ust = 0xf3ead6 }); foreach (int s in IKI) { y.Silindir(0, .13f * s, 0, .27f, .27f, .03f, 12, 0xd9b23c, new Ay { acik = true }); y.Silindir(0, .139f * s, 0, .25f, .25f, .006f, 12, 0xf3ead6); } for (int i = 0; i < 8; i++) { float a = i * .785f, b = a + .39f; y.Boru(Mathf.Sin(a) * .268f, .12f, Mathf.Cos(a) * .268f, Mathf.Sin(b) * .268f, -.12f, Mathf.Cos(b) * .268f, .008f, 0xf3ead6, 4); } }); y.Boru(.1f, .22f, 0, .42f, .36f, .02f, .018f, 0x2b2019, 4); break;
                case Huy.Sessiz: // sırtında saksı, büyük yapraklı bitki (kemik 1)
                    y.Silindir(0, 0, -.04f, .1f, .145f, .22f, 9, 0xb5562e, new Ay { ust = 0x3a2a1c }); y.Silindir(0, .1f, -.04f, .158f, .158f, .04f, 9, 0xc96a3c, new Ay { ust = 0x3a2a1c }); foreach (int s in IKI) y.Kutu(.09f * s, .02f, .11f, .03f, .3f, .015f, 0x5a4030); y.kemik = 1;
                    for (int i = 0; i < 9; i++) { float a = i * 2.4f, b = .34f + (i % 3) * .13f, x = Mathf.Sin(a) * .2f, z = -.04f + Mathf.Cos(a) * .16f; y.Boru(0, .1f, -.04f, x, b, z, .011f, 0x4a6b2f, 4); y.Kutu(x * 1.35f, b + .04f, -.04f + (z + .04f) * 1.35f, .17f, .018f, .24f, i % 2 == 0 ? 0x3f7d3a : 0x5a9a45, new Ay { tx = .3f, tz = .8f, don = V(-.55f, a, 0) }); } break;
                case Huy.Naz: // duvak: taç + üç parça tül
                    for (int i = 0; i < 7; i++) y.Kure(-.15f + i * .05f, .06f, .05f - Mathf.Abs(i - 3) * .012f, .026f, .026f, .026f, i % 2 == 0 ? 0xffffff : 0xf0b9c4, new Ay { s = 5, t = 3 }); for (int i = 0; i < 3; i++) { y.kemik = 1 + i; y.Kutu(0, -.12f - i * .24f, -.015f - i * .01f, .34f + i * .07f, .25f, .014f, i % 2 == 0 ? 0xffffff : 0xf3f0ea, new Ay { tx = .85f }); } break;
                case Huy.Hizli: y.At(0, -.02f, .02f, V(1.2f, 0, 0), () => { y.Silindir(0, .07f, 0, .022f, .05f, .16f, 6, 0x4f8a3a); for (int i = 0; i < 8; i++) { float a = i * 2.4f, r = Mathf.Sqrt(i / 8f) * .085f; y.Kure(Mathf.Sin(a) * r, .19f - r * .4f, Mathf.Cos(a) * r, .04f, .036f, .04f, i % 3 == 0 ? 0xffffff : i % 3 == 1 ? 0xd9345a : 0xf0b9c4, new Ay { s = 5, t = 4 }); } }); break;
                case Huy.Numara: y.Boru(0, .1f, .02f, 0, -.76f, .02f, .017f, 0x6b3f1e, 6); y.Boru(0, .1f, .02f, 0, .14f, .08f, .019f, 0x6b3f1e, 6); y.Boru(0, .14f, .08f, 0, .1f, .14f, .019f, 0x6b3f1e, 6); y.Silindir(0, -.77f, .02f, .024f, .02f, .035f, 6, 0x1c1c20); break;
                case Huy.Telefon: y.parlak = .6f; y.Kutu(-.035f, -.03f, .02f, .022f, .18f, .085f, 0x14161a); y.Isik(.5f, 0); y.Kutu(-.049f, -.03f, .02f, .004f, .15f, .07f, 0xbfe0ea); y.Isik(0, 0); break;
                case Huy.Kural: y.Kutu(.03f, -.12f, .04f, .22f, .3f, .014f, 0x8a5c2c); y.Kutu(.03f, -.125f, .05f, .19f, .26f, .008f, 0xfaf6ea); y.Kutu(.03f, .015f, .055f, .09f, .03f, .02f, 0xb9bec4); for (int i = 0; i < 5; i++) y.Kutu(.02f, -.04f - i * .035f, .056f, .13f, .006f, .003f, i == 2 ? 0xc42a2a : 0x4a5a6b); y.kemik = 1; y.Boru(.05f, -.14f, .06f, .12f, -.1f, .16f, .008f, 0xc42a2a, 5); break;
                case Huy.Yavas: y.Kutu(0, -.12f, .03f, .32f, .22f, .02f, 0x1e6fa8); foreach (int s in IKI) y.Kutu(.078f * s, -.12f, .046f, .145f, .2f, .016f, 0xfaf6ea, new Ay { don = V(0, .14f * -s, 0) }); for (int i = 0; i < 4; i++) foreach (int s in IKI) y.Kutu(.078f * s, -.06f - i * .035f, .057f, .1f, .006f, .003f, i == 1 ? 0xe8b92b : 0x6a6f76); y.kemik = 1; y.Kutu(.07f, -.12f, .06f, .14f, .19f, .004f, 0xffffff); break;
            }
            return y.Ag("YolcuEsya", .5f);
        }

        // ---- Balıkçının kokusu: yanından geçilen mahalleli burnunu tutar, kediler peşe takılır
        static readonly HashSet<object> kokladi = new HashSet<object>(); static float kokuT; static readonly List<KediN> pes = new List<KediN>();
        static void Koku(Yolcu q)
        {
            foreach (var k in Kisiler.hepsi.Values) { if (!k.n.Acik || k.konusuyor || k.sahipli || k.gizli) continue; float u = Hip(k.x - q.x, k.z - q.z); if (u > 13) continue; Kol(k.s.m, true, V(-1.25f, 0, -.62f), V(-1.95f, 0, 0), Mathf.Clamp01((13 - u) * .4f)); k.n.Yaz(0); if (u < 10 && G.t > kokuT && kokladi.Add(k)) { kokuT = G.t + 1.5f; var kk = k; Konusma.Balon(() => kk.Yer, G.Sec(KOKU), 2.2f); } }
            foreach (var k in Yayalar.hepsi) { if (k.n == null || k.s == null || !k.n.Acik) continue; float u = Hip(k.x - q.x, k.z - q.z); if (u > 11) continue; Kol(k.s.m, true, V(-1.25f, 0, -.62f), V(-1.95f, 0, 0), Mathf.Clamp01((11 - u) * .4f)); k.n.Yaz(0); if (u < 8 && G.t > kokuT && kokladi.Add(k)) { kokuT = G.t + 1.8f; var kk = k; Konusma.Balon(() => kk.Yer, G.Sec(KOKU), 2.2f); } }
        }
        static void KediTopla() { kokladi.Clear(); foreach (var k in Hayvanlar.kediler) if (pes.Count < 3 && !k.sahipli && G.Uzak(k.x, k.z) < 45) { k.sahipli = true; k.otur = false; pes.Add(k); } }
        static void KediAdim(float dt)
        {
            for (int i = pes.Count - 1; i >= 0; i--)
            {
                var k = pes[i]; float bx = Motor.x - Mathf.Sin(Motor.yon) * (1.9f + i * .8f) + Mathf.Cos(Motor.yon) * (i - 1) * .6f, bz = Motor.z - Mathf.Cos(Motor.yon) * (1.9f + i * .8f) - Mathf.Sin(Motor.yon) * (i - 1) * .6f, dx = bx - k.x, dz = bz - k.z, d = Hip(dx, dz); if (d > 60) { k.sahipli = false; pes.RemoveAt(i); continue; }
                float h = Mathf.Min(7.5f, d * 2); if (d > .05f) { k.x += dx / d * h * dt; k.z += dz / d * h * dt; k.yon += AciFark(k.yon, Mathf.Atan2(dx, dz)) * Mathf.Min(1, dt * 9); } k.hiz = h; k.y = Zemin(k.x, k.z); k.n.Koy(k.x, k.y, k.z, k.yon); Arac.KediKemik(k.n.m, G.t * 17 + i, Mathf.Min(1, h / 3), false, 0); k.n.Yaz(dt);
            }
        }
        static void KediBirak() { foreach (var k in pes) { k.sahipli = false; k.hiz = 0; } pes.Clear(); }

        // ---- Deneme: taksi basla | oto [n] | isinla | tip <0-11> | dus | bitir | cek 0/1 | hesap
        static void DenemeKur()
        {
            Test.Deger("taksi", () => aktif ? 1 : 0); Test.Deger("taksino", () => no); Test.Deger("taksifaz", () => aktif ? (int)faz : -1); Test.Deger("taksikazanc", () => kazanc); Test.Deger("taksiyolcu", () => yolcuVar ? 1 : 0); Test.Deger("taksikeyif", () => yc?.keyif ?? -1); Test.Deger("taksisoguk", () => G.Soguk("taksi")); Test.Deger("taksitamam", () => { int n = 0; foreach (var s in liste) if (s.tamam) n++; return n; });
            Test.Deger("taksinesne", () => { int n = 0; foreach (var r in UnityEngine.Object.FindObjectsByType<MeshRenderer>(FindObjectsInactive.Include, FindObjectsSortMode.None)) if (r.name.StartsWith("Yolcu", StringComparison.Ordinal)) n++; return n; });
            Test.EkleSira("taksi", a =>
            {
                switch (a.Length > 1 ? a[1] : "oto")
                {
                    case "basla": if (!G.k.motor.var || Hip(Motor.x - DURAK_X, Motor.z - DURAK_Z) > 200) G.k.motor.var = true; Basla(); break; case "tip": zorla = int.Parse(a[2]); break; case "dus": Oyuncu.Dus(Motor.vx, Motor.vz, "deneme"); break; case "bitir": Erken(); break; case "cek": G.k.borc.cekildi = a[2] == "1"; if (a[2] == "1") Olay.Yay("cekildi"); break;
                    case "isinla": Motor.Getir(hedefX, hedefZ, faz == Faz.Al && yc != null ? yc.yon + Mathf.PI / 2 : Motor.yon); if (Oyuncu.mod != Mod.Motor) Oyuncu.Bin(); Kamera.yaw = Motor.yon; Kamera.Isinla(); break; case "oto": return Oto(a.Length > 2 ? int.Parse(a[2]) : 99); case "keyif": if (yc != null) yc.keyif = Test.F(a[2]); break; case "hesap": Hesap(); break;
                }
                return null;
            });
        }
        /// Kendi kendine vardiya: hedefe yolu izleyerek sürer, yolcunun huyuna göre hızını seçer.
        static IEnumerator Oto(int n)
        {
            if (!aktif) Basla(); int bitis = liste.Count + n; float t = 0, dur = 0, yan = 0, rx = 1e9f, sx = 0, sz = 0, sk = 0, geri = 0, ilU = 1e9f, ilT = 0; List<Vector2> r = null; int i = 0, ilI = -1;
            while (aktif && liste.Count < bitis && t < 420)
            {
                t += Time.deltaTime; if (Oyuncu.mod == Mod.Yaya && G.OyuncuOzgur) { if (!Oyuncu.MotorYakin) Motor.Getir(Oyuncu.x, Oyuncu.z, Oyuncu.yon); Oyuncu.Bin(); }
                if ((sk += Time.deltaTime) > 2.5f) { if (geri <= 0 && Hip(Motor.x - sx, Motor.z - sz) < 1 && Hip(hedefX - Motor.x, hedefZ - Motor.z) > 5) geri = 1.8f; sx = Motor.x; sz = Motor.z; sk = 0; }
                if (geri > 0) { if ((geri -= Time.deltaTime) <= 0) r = null; Girdi.oto = () => { Girdi.yon = new Vector2(.8f, 0); Girdi.gaz = 0; Girdi.fren = 1; Girdi.teker = Girdi.drift = false; }; }
                else if ((faz == Faz.Al || faz == Faz.Gotur) && Oyuncu.mod == Mod.Motor)
                {
                    if (r == null || rx != hedefX) { rx = hedefX; r = Rota(Motor.x, Motor.z, hedefX, hedefZ); i = Mathf.Min(1, r.Count - 1); } float u = Hip(r[i].x - Motor.x, r[i].y - Motor.z); if (i < r.Count - 1 && u < 5.5f) i++; bool son = i >= r.Count - 2 && Hip(hedefX - Motor.x, hedefZ - Motor.z) < 14; float hx = son ? hedefX : r[i].x, hz = son ? hedefZ : r[i].y, d = Hip(hx - Motor.x, hz - Motor.z), azami = faz == Faz.Gotur ? yc.t.oto : 12; if (i != ilI || d < ilU - 1) { ilI = i; ilU = d; ilT = 0; } else if ((ilT += Time.deltaTime) > 14 && i < r.Count - 1) { Debug.Log($"[test] oto sıkıştı {Motor.x:0},{Motor.z:0}, yola alındı"); Motor.Getir(r[i].x, r[i].y, Mathf.Atan2(r[i + 1].x - r[i].x, r[i + 1].y - r[i].y)); if (Oyuncu.mod != Mod.Motor) Oyuncu.Bin(); ilT = 0; ilU = 1e9f; } dur = v < 1.2f && d > 5 ? dur + Time.deltaTime : Mathf.Max(0, dur - Time.deltaTime * 3); yan = dur > 1.5f ? (dur % 4 < 2.7f ? 1.2f : -1.2f) : Mathf.MoveTowards(yan, 0, Time.deltaTime * 2); bool ilk = i == 1 && !son;
                    float a = Mathf.Atan2(hx - Motor.x, hz - Motor.z) + yan, y = yan; Girdi.oto = () => { float f = AciFark(Motor.yon, a), w = son ? (d < 4 ? 0 : Mathf.Max(2, (d - 3) * .8f)) : Mathf.Max(5, d * .62f); w = Mathf.Min(w, azami); if (Mathf.Abs(f) > .5f) w = Mathf.Min(w, 4); Girdi.yon = new Vector2(Mathf.Clamp(f * 2.2f, -1, 1), 0); Girdi.gaz = Motor.hiz < w ? 1 : 0; Girdi.fren = Motor.hiz > w + 1.2f || w == 0 && Motor.hiz > .3f ? 1 : 0; Girdi.teker = Girdi.drift = false; };
                }
                else Girdi.oto = () => { Girdi.yon = default; Girdi.gaz = 0; Girdi.fren = Motor.hiz > .4f ? 1 : 0; }; yield return null;
            }
            Girdi.oto = null; foreach (var s in liste) Debug.Log($"[test] yolcu {s.ad}: {s.ucret} TL, {s.not}"); Debug.Log($"[test] taksi oto {(t < 420 ? "bitti" : "KALDI süre doldu")} {t:0} sn, {liste.Count} yolcu, {kazanc} TL");
        }
        /// Ücret dengesi: 300 vardiyalık yol dağılımı, dört ayrı keyif düzeyi için toplam kazanç.
        static void Hesap()
        {
            foreach (int kf in new[] { 35, 60, 78, 100 }) { float az = 1e9f, cok = 0, top = 0, enUzun = 0, enKisa = 1e9f; int b = Mathf.RoundToInt(80 * Mathf.Pow(Mathf.Clamp01((kf - 35) / 65f), 1.6f)); for (int s = 0; s < 300; s++) { bu.Clear(); float x = DURAK_X, z = DURAK_Z, yt = 0, k = 0; for (int i = 0; i < KISI; i++) { Sec(x, z, KISI - i, yt, out _, out var h, out float y); yt += y; k += TEMEL + METRE * y + b + (kf > 50 ? 7 : 0); x = h.x; z = h.z; enUzun = Mathf.Max(enUzun, y); enKisa = Mathf.Min(enKisa, y); } az = Mathf.Min(az, k); cok = Mathf.Max(cok, k); top += k; } Debug.Log($"[test] keyif {kf}: en az {az:0}, ortalama {top / 300:0}, en çok {cok:0} TL · yol {enKisa:0}–{enUzun:0} m"); } torba.Clear(); bu.Clear();
        }
    }
}
