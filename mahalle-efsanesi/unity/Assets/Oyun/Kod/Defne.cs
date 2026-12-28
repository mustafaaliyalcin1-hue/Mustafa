using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    [Serializable]
    public class KDefne
    {
        public int asama, puan, sonKonusma, sonHediye, sonGun; public bool mama, cicek, kedi; public List<int> cevap = new List<int>();   // cevap: konu × 10 + seçilen
        public int gorev, yer = 2, kacis, hediyeTur, hediyeTekrar, davetGun, bulusmaGun, turGun, kutuGun, destekGun, mesajGun, mesajNo, haberGun, haberTur, kavgaGun, sevGun; public bool kirgin, kavgaGalip; public float kx, kz;   // gorev: 0 konuşulmadı, 1 aranıyor, 2 kucakta, 3 teslim
        public List<int> cevapGun = new List<int>(), anilan = new List<int>();
    }

    /// Defne'nin sözleri: sohbet konuları, karta düşen notlar, günler sonra hatırlattıkları, mesajlar.
    static class DefneSoz
    {
        public sealed class Cevap { public int p; public string y, nt, an; public string[] c; }   // y: oyuncunun sözü · c: karşılığı · nt: karttaki satır · an: ileride hatırlatması
        public sealed class Konu { public string[] ac; public Cevap[] s; }
        static Cevap C(int p, string y, string nt, string an, params string[] c) => new Cevap { p = p, y = y, nt = nt, an = an, c = c };
        static Konu K(string a, string b, params Cevap[] s) => new Konu { ac = b == null ? new[] { a } : new[] { a, b }, s = s };
        public static Cevap Al(int kod) => KONU[Mathf.Clamp(kod / 10, 0, KONU.Length - 1)].s[Mathf.Clamp(kod % 10, 0, 2)];
        public static readonly Konu[] KONU = {
            K("İçeride bir kangal var. Adı Fıstık, kilosu yetmiş.", "Kulağına bakacağım. Tasmayı tutacak bir gönüllü arıyorum.",
                C(4, "Ver tasmayı, köpekten korkmam.", "Köpekten korkmuyormuş. Kapının dışından söyledi.", "Hani köpekten korkmuyordun? Dün bir fino havlamış, direğin arkasına geçmişsin. Hilmi anlattı, canlandırmalı.", "Güzel. Tasma burada, Fıstık orada.", "Sen hâlâ dışarıdasın. Fark ettin mi?"),
                C(10, "Ben uzaktan moral vereyim.", "Köpekten çekiniyor. Saklamıyor.", "Fıstık taburcu oldu, selamı var. Uzaktan gönderdi, sen öyle seviyorsun.", "Dürüst adam. Fıstık da iğneyi görünce aynısını söyledi."),
                C(6, "Yetmiş kilo köpek olmaz, o eşektir.", "Kangalı eşek sandı.", "Fıstık'ın sahibi 'Eşek diyen kim?' diye sordu. Adını vermedim. Motorunu tarif ettim.", "Ben de ilk gün öyle dedim. İkimize de küstü.")),
            K("Duvarda 'haftanın bahanesi' köşem var. Bu haftaki: 'Kedim az yiyor, havadan kilo aldı.' On bir kilo kedi.", null,
                C(10, "Benim göbek de havadan.", "Göbeği havadanmış. Takipte.", "Göbek nasıl? Bu hafta hava fazla temizdi.", "Sende hava bol, onu biliyoruz. Göbeğe sonraki muayenede bakarız."),
                C(6, "Hayvanı üzmeseydin.", "Kedilerin kalbini kırmıyor.", null, "Üzmedim. Tartı üzdü. Ben yalnızca rakamı yüksek sesle okudum."),
                C(0, "Şişman kedi sağlıklıdır.", "Şişman kedi sağlıklıymış. Duvara astım.", "'Şişman kedi sağlıklıdır' sözün duvarda birinci oldu. Müdür altına patisini bastı.", "Bunu duvara asıyorum. Altına da 'Yapmayın' yazıyorum.")),
            K("Gece üçte telefon çaldı. 'Doktor hanım, muhabbet kuşum konuşmuyor.'", "Dedim ki beyefendi, saat üç. Ben de konuşmuyorum.",
                C(10, "Kuş haklı.", "Kuşların uyku hakkını savundu.", "Muhabbet kuşu konuştu. İlk sözü 'Kapat ışığı' olmuş. Sana hak verdi.", "Kuş haklı. Faturayı sahibine kestim, kuşa indirim yaptım."),
                C(2, "Telefonu kapat, uyu.", "Telefonu kapatmamı söyledi. Kapatmadım.", null, "Kapatamam. Kırk boş telefondan biri sahiden acil çıkıyor.", "O biri için açık duruyor."),
                C(6, "Beni arasan ben konuşurdum.", "Gece üçte de konuşuyormuş.", "Dün gece üçte telefon çalmadı. Ara diye söylemiyorum, haber veriyorum.", "Ondan eminim. Kuşun derdi az konuşmak, seninki değil.")),
            K("Her yeni gelen soruyor: 'Niye insan doktoru olmadın?'", null,
                C(10, "İnsan ısırır çünkü.", "İnsanların ısırdığını biliyor.", "Bugün biri yine sordu. 'İnsan ısırır' dedim. Cümleyi senden aldım, telif ödemem.", "Bak bu. İki yıldır kuramadığım cümle bu."),
                C(3, "Sahi, niye olmadın?", "Herkesin sorduğunu sordu. Ama dinledi.", null, "Kedi, ağrısını internette okuyup gelmiyor. Geliyor, oturuyor, bakıyor.", "Gerisini ben buluyorum. Güzel bir şey, bulmak."),
                C(4, "Olsaydın keşke, belim ağrıyor.", "Beli ağrıyor. Motordan.", "Belin nasıl? Ata verdiğim egzersizi sana da yazdım. Dört ayak üstünde yapılıyor.", "Ata bakıyorum, sana da bakarım. Reçete: motordan in, biraz yürü.")),
            K("Motorunun sesini üç köpek tanıyor artık. Ben dördüncüyüm.", "Kaskın nerede?",
                C(-4, "Saçım bozuluyor.", "Saçı bozulmasın diye kasksız. (Altı çizili.)", "Saçın bugün de çok güzel. Keşke bir kaskın altında olsaydı.", "Saç uzuyor. Kafa uzamıyor, baktım."),
                C(10, "Haklısın, takacağım.", "Kask takacakmış. Kontrol edilecek.", "Kask takacaktın. Kask motorda, kafan burada. İkisini bir araya getirelim.", "Bu kadar kolay mıydı? Şüphelendim.", "Yarın kontrol ederim. Ben her şeyi iki kere kontrol ederim."),
                C(5, "Kaskı motor takıyor.", "Kaskı motor takıyormuş.", null, "Motor senden akıllı. Onu da karta yazdım, ayrı satıra.")),
            K("Kadir'e borcun varmış. Mahallede bilmeyen iki kişi kaldı, biri yeni doğdu.", null,
                C(10, "Ödüyorum. Dört taksit.", "Borcu var. 'Ödüyorum' diyor, 'öderim' demiyor.", "'Ödüyorum' demiştin. Kaçıncıdayız? Sormuyorum, sayıyorum.", "'Ödüyorum' dedin, 'öderim' demedin. Arada bir dükkân kapatacak kadar fark var."),
                C(6, "Motoru sevdim, ne yapayım.", "Sevince hesap yapmıyor.", null, "Anlıyorum. Ben de bu dükkânı görünce aynı cümleyi kurdum.", "Kira sözleşmesinde hâlâ bir damla leke var. Çay diyorum."),
                C(-2, "Borç yiğidin kamçısıdır.", "Kamçıdan söz etti. Uyarıldı.", "Kamçı ne durumda, yiğit?", "Kamçıyı atlarda bile yasakladık.")),
            K("Annem her akşam altıda arıyor: 'Yedin mi?'", "Yedim desem inanmıyor. Yemedim desem otobüse biniyor.",
                C(10, "Peki, yedin mi?", "Yemek yiyip yemediğimi sordu.", "Öğlen yedim. Tam porsiyon. Soracaksın diye söylüyorum.", "Yarım simit.", "Tamam. Sen annemle hiç tanışma."),
                C(2, "'Yedim' de, geç.", "Anneye karşı taktik önerdi. Tutmadı.", null, "Dedim. Menüyü sordu."),
                C(7, "Beni de arasa ya.", "Annem arasın istiyor. Ne istediğini bilmiyor.", "Anneme senden söz ettim. 'Zayıf mı?' dedi. Artık dönüşü yok.", "Dikkat et, arar. Geçen yıl kapıcının papağanını besledi, kuş kapıdan geçmiyor.")),
            K("Müdür bugün üç kişiyi içeri almadı. İkisi hastaydı, biri belediyeden.", null,
                C(6, "Belediyeden geleni niye?", "Müdür'ün kararlarını sorguluyor.", null, "Evrakı eksikmiş. Eksik sayfayı Müdür yemişti."),
                C(10, "Ona bir yardımcı lazım.", "Müdür'e yardımcı aradı. Buldu.", null, "Var. Benim."),
                C(4, "Bana iyi davranıyor ama.", "Müdür'ün gözdesi olduğunu sanıyor.", "Müdür'ün gözdesiydin hani? Dün selenin üstünde uyumuş. Tüyünü motorla taşıyorsun.", "Sana kadro verdi. Maaşı yok, tüyü var.")),
            K("Pazar sabahı altıda denize giriyorum. Kimse yok, martılar bile esniyor.", null,
                C(9, "Yüzme bilmem ki ben.", "Yüzme bilmiyor. Söyledi.", "Belediye yüzme kursu açmış. On yaş altı ama konuşurum, boyunu saklarız.", "Bunu söyleyen ilk abisin. Diğerleri 'su soğuk' deyip kıyıda kalıyor."),
                C(5, "Ben de gelirim.", "Pazar altıda gelecekmiş. Martılar bekliyor.", "Pazar altıda gelecektin. Martılar yoklama aldı, yoksun.", "Sabahın altısı.", "Yüzünün hâlini görsen sen de gelmezdin."),
                C(0, "Su soğuktur.", "Su soğukmuş. Girmeden biliyor.", null, "Soğuk. O yüzden kimse yok, o yüzden güzel.")),
            K("Dün yetmiş yaşında bir amca sana 'Buyur abi' dedi. Nasıl oluyor bu iş?", null,
                C(10, "Ben de bilmiyorum, alıştım.", "Niye 'abi' olduğunu bilmiyor. İyi işaret.", null, "En azından dürüstsün. Bilenler bağırarak konuşuyor."),
                C(2, "Saygıdan.", "Amca saygıdan demiş. (Gözlüğü evdeymiş.)", null, "Gözlüğünü evde unutmuş. Kapıdaki bisiklete de 'abi' dedi."),
                C(3, "Sen de diyebilirsin.", "'Abi' densin istedi. Faturada denecek.", "Bak ne buldum: 'Sayın Abi' adına fatura. Sıfır lira. Saklarsın.", "Derim. Faturada: 'Sayın Abi'.")),
            K("Sabah kanadı iyileşen bir martıyı saldım. Altı hafta baktım.", "Arkasına bile dönmedi.",
                C(10, "Üzüldün mü?", "'Üzüldün mü' diye sordu.", "O martı yine geldi. Bu sefer tostumu aldı. Tamamen iyileşmiş.", "Biraz.", "Öğlen biri simidimi kaptı. Kanadından tanıdım, geçti."),
                C(-1, "Nankör.", "Martıya nankör dedi.", null, "Değil. Dönüp bakmıyorsa iyileşmiştir."),
                C(6, "Belki yolu karıştırdı.", "Martının yön duygusundan şüpheli.", null, "Martı karıştırmaz. Sen geçen iki kere önümden geçip çarşıyı sordun.")),
            K("Sevim Abla falıma baktı. Bir yol çıktı, bir de 'kısa boylu, gri, huysuz bir erkek'.", null,
                C(10, "O Müdür.", "Faldaki adamı teşhis etti: kedi.", null, "Evet. Yirmi lira verdim, bana kedimi anlattı."),
                C(6, "Ben huysuz değilim.", "Fala itiraz etti.", null, "Gri de değilsin. İlk elemede kaldın."),
                C(2, "Fala inanma.", "Fala inanmıyor.", "Sevim Abla söyledi, sen de fincan kapatmışsın. 'İnanma' diyen sendin.", "İnanmıyorum. Kahvesi güzel.")),
            K("Bulmacada takıldım. Üç harf: 'Çok konuşur, az dinler.'", null,
                C(10, "Abi.", "Bulmacayı çözdü. Kendini yazdı.", null, "Yazdım. Tuttu.", "Yukarıdan aşağı da 'motor' çıktı. Kim hazırlıyor bunu?"),
                C(4, "Kuş.", "Kuşlara haksızlık etti.", null, "Kuş dinler. Dursun'a sor, üç saat anlatır, kuşlar susar."),
                C(0, "Bulmaca sevmem.", "Bulmaca sevmiyor. Bulmaca onu soruyor.", null, "O da seni sormuyordu zaten. Dur bakayım. Sormuş.")) };
        public static readonly string[] SELAM = { "Hoş geldin. Müdür seni saat dokuza yazmıştı, geciktin.", "Gel. Elim iki dakikalığına boş.", "Motorunu duydum. Üç köpek ayağa kalktı, ben kalkmadım.", "Bugün beş hasta, bir ısırık. Isıran hasta değildi.", "Kapı açık. Yani sana değil, genel olarak." },
            SELAM3 = { "Kontrole mi geldin? Nabzın kapıda hızlanmış.", "Motorunu iki sokak önceden duydum. Rekorum bu.", "Müdür sandalyeni bırakmıyor. Paylaşın.", "Geldin, iyi. İki elin boş, daha iyi." },
            YINE = { "Yine mi sen? Şikâyet etmiyorum, kayda geçiyorum.", "İçeride iguana var, ikimizden de yavaş. Dinliyorum.", "Bir daha gelirsen sana aşı takvimi çıkarırım." }, BASKA = { "Başka?", "Dinliyorum. Bir elim mama kabında.", "Sırada ne var?" }, CIKIS = { "Güle güle. Kask.", "Hadi, yavaş.", "Müdür de selam söyledi. Söylemedi ama söylerdi." },
            BOS = { "Bugün konu yok, çay var. İçelim, konu gelir.", "Beş dakika hiçbir şey anlatma. Güzel oluyor, denedim." },
            MESAJ = { "Müdür bugün sandalyene oturdu. Kalkmıyor. Ayakta kalacaksın.", "Bugün bir kaplumbağa geldi. Randevusu dündü.", "Kartına yeni not: 'Güldürüyor. Yan etkisi araştırılıyor.'", "Fıstık, yetmiş kilo, iğneden korktu. Yalnız değilsin.", "Cama motor sesine baktım, sen değilmişsin. Bir bakış borçlusun.", "Radyoda 'yokuşta trafik yavaş' dediler. Sen neredeydin?", "Akşam mercimek çorbası yaptım. Kötü oldu. Gel, yarısı senin suçun olsun.", "Kaskını tak. Bu mesaj otomatik değil.", "Bir papağan 'abi' demeyi öğrenmiş. Bütün gün seni çağırdı.", "Bugün kimse ısırmadı. Kutluyorum: simit.", "Hilmi Amca 'Sizinki geçti' dedi. 'Sizinki' senmişsin, haberin olsun.", "Hava bozacak gibi. Motoru brandanın altına çek. Kendini de.", "Annem aradı. 'O çocuk yedi mi?' dedi. Yedin mi?", "Bulmacada dört harf: 'Akşam uğrar.' Boş bıraktım, belki uğrarsın." };
    }

    /// Müdür: Defne'nin huysuz, kravatlı kedisi. Saklanır, koşana ve kornaya kaçar, kucakta taşınır, sonra dükkânın önünde uyur.
    public static class Mudur
    {
        public enum Hal { Yok, Sakli, Kac, Kucak, Uyku }
        const float BX = 26, BZ = 121, BR = 36, MX = 28.5f, MZ = 4.5f;   // ipucu bölgesi · minderi
        public static Hal hal; public static float tedirgin; public static bool sus;   // sus: işi biz iptal ediyoruz
        static KediN k; static Nesne ag, minder; static Nokta kucak; static readonly Vector3[] YER = new Vector3[3]; static Vector3 hedef; static float faz, lafT, sesT, kacT, takT, bak; static bool duyuldu;
        static KDefne D => G.k.defne; public static Vector3 Yer => k.Yer; static readonly Func<Vector3> yerF = () => k.n.t.position - Vector3.up * (hal == Hal.Kucak ? .8f : 1.35f);
        static readonly string[] YERAD = { "Palmiyenin altına çekildi.", "Banka kuruldu, makam sandı.", "Balık ağına oturdu, kokuyu denetliyor.", "Az ileride surat asıyor." }, SINIR = { "Tss.", "Yavaş. Randevusuz.", "Kapıyı çalsaydın." }, KIZGIN = { "Yavaş! Evraklar uçuyor!", "İstifa mektubum hazır.", "Bunu üst makama yazacağım." },
            YAYA = { "Bu kucak yönetmeliğe aykırı.", "Patilerim yere değmesin. Protokol.", "Kimin imzasıyla taşınıyorum?", "Güneş gözüme geliyor. Güneşi çek.", "Öğle arasındayım.", "Kolun sert. Not ettim." }, MOTORDA = { "Makam aracı bu mu?", "Şoför, camı kapat.", "Rüzgâr kravatımı bozdu.", "Güzergâhı onaylamadım." };
        public static Color32 Renk(float o) => o > .6f ? Arayuz.YES : o > .3f ? Arayuz.SARI : Arayuz.KIR;
        static Vector3 YerAl() => D.yer < 3 ? YER[Mathf.Clamp(D.yer, 0, 2)] : new Vector3(D.kx, Zemin(D.kx, D.kz), D.kz);
        static void Laf(string s, float sn = 2.4f) => Konusma.Balon(yerF, s, sn);

        public static void Kur()
        {
            Vector3 T(float x, float z, float y) => new Vector3(x, Zemin(x, z) + y, z); var b = new Vector3(-2, 120.4f, 0); float e = 1e9f; foreach (var q in SahilBanklar) if (Mathf.Abs(q.x + 2) < e) { e = Mathf.Abs(q.x + 2); b = q; }
            float px = 54.5f, pz = 121.7f; Carp(ref px, ref pz, .4f, Zemin(px, pz)); YER[0] = T(px, pz, 0); YER[1] = T(b.x, b.y, .49f); YER[2] = T(19.2f, 126, .3f);
            k = Hayvanlar.KediEkle(0x7d8088, YER[2].x, YER[2].z); k.n.Ag = Model(); k.n.Acik = false; ag = new Nesne("BalikAgi", AgModel()); ag.Koy(19.2f, Zemin(19.2f, 126), 126, .5f); DaireEkle(19.2f, 126, .55f, Zemin(19.2f, 126) + .3f); minder = new Nesne("Minder", MinderModel()); minder.Koy(MX, Zemin(MX, MZ), MZ, 0);
            kucak = Kisiler.NoktaEkle(new Nokta { r = 1.9f, yazi = () => hal == Hal.Sakli ? "Müdür'ü kucakla" : null, fn = Al }); Kisiler.NoktaEkle(new Nokta { x = MX, z = MZ, r = 1.3f, yazi = () => hal == Hal.Uyku && G.isAdi == null ? "Müdür'ü sev" : null, fn = Sev });
            Olay.Dinle("korna", () => { if (hal == Hal.Sakli && G.Uzak(k.x, k.z) < 25) Kac(); else if (hal == Hal.Kucak) { tedirgin = Mathf.Min(1, tedirgin + .35f); Laf("Korna mı? Tutanak tutuyorum."); } });
            Olay.Dinle("carpti", o => { if (o is float s && s > 3) Urk(12); }); Olay.Dinle("dustu", () => Urk(12)); Olay.Dinle("tokat", () => { if (hal == Hal.Sakli) Urk(8); }); Olay.Dinle("isIptalOldu", o => { if (!sus && (string)o == "kedi" && hal == Hal.Kucak) Firla(); });
            Olay.Dinle("bayildi", () => { if (hal == Hal.Kucak) { Firla(); D.yer = 2; hedef = YER[2]; Koy(hedef); hal = Hal.Sakli; } });
        }
        static void Urk(float r) { if (hal == Hal.Kucak) Firla(); else if (hal == Hal.Sakli && G.Uzak(k.x, k.z) < r) Kac(); }
        static void Koy(Vector3 p) { k.x = p.x; k.y = p.y; k.z = p.z; }
        /// Kayıttaki göreve göre kediyi yerine koyar (yeni oyun, yükleme).
        public static void Yenile()
        {
            var d = D; tedirgin = 0; duyuldu = false; lafT = 4; sesT = 2; if (d.asama > 0) d.gorev = 3; hal = d.gorev == 1 ? Hal.Sakli : d.gorev == 2 ? Hal.Kucak : d.gorev == 3 ? Hal.Uyku : Hal.Yok; if (hal == Hal.Sakli) Koy(YerAl()); else if (hal == Hal.Uyku) Minderde();
            if (hal == Hal.Kucak) { Isler.Baslat("kedi"); Hedef.Koy(26.6f, 6, "Defne"); }
        }
        static void Minderde() { Koy(new Vector3(MX, Zemin(MX, MZ) + .12f, MZ)); k.yon = .9f; }
        public static void Basla() { D.gorev = 1; D.yer = 2; Yenile(); if (G.isAdi == null) Izle(); }
        public static void Izle() { if (D.yer < 3) Hedef.Koy(BX, 117, "Müdür'ün izi", true); else Hedef.Koy(D.kx, D.kz, "Müdür", true); }
        /// Teslim edilince kucaktan iner, minderine yürür.
        public static void Teslim() { D.gorev = 3; D.kedi = true; Birak(); Koy(new Vector3(Oyuncu.x, Zemin(Oyuncu.x, Oyuncu.z), Oyuncu.z)); hedef = new Vector3(MX, 0, MZ); hal = Hal.Kac; kacT = takT = 0; }
        static void Birak() { if (Oyuncu.ozel == Poz.Kucak) Oyuncu.ozel = null; }
        static void Al()
        {
            if (!Isler.Baslat("kedi")) { Arayuz.KisaMesaj("Elin dolu. Önce işini bitir."); return; } hal = Hal.Kucak; D.gorev = 2; tedirgin = .15f; lafT = 5; Ses.Cal("miyav", 1, k.Yer); Kopru.Titret(25); Laf("Randevun var mı?"); Hedef.Koy(26.6f, 6, "Defne"); Arayuz.KisaMesaj("Müdür kucağında. Motorla gideceksen yavaş."); G.Kaydet();
        }
        static void Sev() { bool ilk = D.sevGun != G.k.gun; D.sevGun = G.k.gun; bak = .8f; Ses.Cal("miyav", .7f, k.Yer); Laf(ilk ? G.Sec("On saniye. Sayıyorum.", "Kulağın arkası. Hayır, öbürü.", "Bu seferlik izin verildi.", "Formunu sonra doldurursun.") : G.Sec("Bugünlük kontenjan doldu.", "Elini çek, mesaideyim.")); }
        /// Kucaktan atlar; yakındaki bir kaldırıma kaçıp küser.
        static void Firla() { Koy(new Vector3(Oyuncu.x, Oyuncu.y + .5f, Oyuncu.z)); D.gorev = 1; Birak(); if (G.isAdi == "kedi") { sus = true; Isler.Iptal(null); sus = false; } Kac(true); Izle(); }
        static void Kac(bool kucaktan = false)
        {
            var d = D; d.kacis++; tedirgin = 0; kacT = takT = 0; hal = Hal.Kac; Ses.Cal("miyav", 1.2f, k.Yer); Laf(kucaktan ? "İstifa ediyorum!" : "Mesai bitti!", 1.6f); if (d.yer < 3 && !kucaktan) d.yer = (d.yer + 2) % 3; else if (YakinYer(k.x, k.z, out var p)) { d.yer = 3; d.kx = p.x; d.kz = p.y; } else d.yer = 2;
            hedef = YerAl(); Arayuz.KisaMesaj((kucaktan ? "Müdür kucaktan atladı. " : "Müdür kaçtı. ") + YERAD[d.yer]); for (int i = 0; i < 6; i++) Oyun.parca.Ekle(new Vector3(k.x, k.y + .1f, k.z), new Vector3(G.Ras(-1f, 1f), .8f, G.Ras(-1f, 1f)), .5f, .08f, .3f, new Color32(205, 190, 155, 255), .5f);
        }
        /// Yakında, kaldırımda, engelsiz bir nokta (kedi asla ulaşılmaz yere gitmez).
        static bool YakinYer(float x, float z, out Vector2 p)
        {
            float a0 = Mathf.Atan2(x - Oyuncu.x, z - Oyuncu.z) + 1; for (int r = 0; r < 4; r++) for (int i = 0; i < 14; i++) { float a = a0 + (i % 2 == 0 ? 1 : -1) * ((i + 1) / 2) * .45f, u = 9 + r * 2.5f, px = x + Mathf.Sin(a) * u, pz = z + Mathf.Cos(a) * u, yu = YolUzak(px, pz), qx = px, qz = pz; if (yu < 4.5f || yu > 5.9f || Carp(ref qx, ref qz, .5f, Zemin(px, pz)) != default) continue; p = new Vector2(px, pz); return true; }
            p = default; return false;
        }

        public static void Adim(float dt)
        {
            if (G.kare % 12 == 0) { ag.Acik = !G.icerde && G.Uzak(19, 126) < 130; minder.Acik = !G.icerde && G.Uzak(MX, MZ) < 80; if (ag.Acik) ag.Yaz(.2f); if (minder.Acik) minder.Yaz(.2f); }
            float u = G.Uzak(k.x, k.z); if (D.gorev == 1 && !G.icerde) Haritada(u); bool ac = hal != Hal.Yok && !G.icerde && (u < 110 || hal == Hal.Kucak); k.n.Acik = ac; if (!ac) return;
            lafT -= dt; int d = 0; float v = 0, bh = 0;
            if (hal == Hal.Sakli) { d = 1; Sakla(dt, u); bh = u < 14 ? Mathf.Clamp(AciFark(k.yon, Mathf.Atan2(Oyuncu.x - k.x, Oyuncu.z - k.z)), -1, 1) : Mathf.Sin(G.t * .5f) * .6f; faz += dt * 2; }
            else if (hal == Hal.Kac) { v = D.gorev == 3 ? 2.2f : 8.6f; Kos(dt, v); faz += dt * (D.gorev == 3 ? 9 : 19); }
            else if (hal == Hal.Kucak) { d = Oyuncu.mod == Mod.Motor ? 1 : 3; Tasi(dt); if (hal != Hal.Kucak) return; bh = Mathf.Sin(G.t * .7f); faz += dt * 3; }
            else { d = 2; faz += dt * 1.3f; bh = bak = Mathf.Max(0, bak - dt * .5f); if (u < 9 && lafT <= 0 && !G.UiAcik) { lafT = G.Ras(14, 24); Laf(G.Sec("Zzz… reddedildi.", "Zzz… yarın gel.", "Zzz… imza.")); } }
            Kemik(d, v, bh); k.hiz = v; k.otur = d == 1; if (hal != Hal.Kucak) k.n.Koy(k.x, k.y, k.z, k.yon); k.n.Yaz(dt);
        }
        static void Haritada(float u)
        {
            if (D.yer < 3 && u > 24) { for (int i = 0; i < 18; i++) { float a = i * TAU / 18; MiniHarita.ekNokta.Add((BX + Mathf.Sin(a) * BR, BZ + Mathf.Cos(a) * BR, Arayuz.SARI)); } } else MiniHarita.ekNokta.Add((k.x, k.z, Arayuz.SARI));
            if (G.isAdi == null && u < 75) Gosterge.gorev = new GorevYazi { b = "Müdür'ü bul", a = u < 14 ? "Yürüyerek yaklaş. Koşma, korna çalma." : D.yer < 3 ? "İskele civarı: ağ, bank, palmiye." : "Az ileride, kaldırımda." };
        }
        static void Sakla(float dt, float u)
        {
            var h = YerAl(); float q = 1 - Mathf.Exp(-dt * 9); k.x += (h.x - k.x) * q; k.z += (h.z - k.z) * q; k.y += (h.y - k.y) * q; kucak.x = k.x; kucak.z = k.z; float v = Oyuncu.hiz; bool mo = Oyuncu.mod == Mod.Motor;
            float art = mo ? (u < 7.5f && v > 1 ? 1.4f : -.3f) : u < 8 && v > 3.6f ? 1.7f : u < 6 && Oyuncu.havada ? 1.2f : u < 5 && v > .6f ? .13f : -.35f; tedirgin = Mathf.Clamp01(tedirgin + art * dt); if (u < 12) k.yon += AciFark(k.yon, Mathf.Atan2(Oyuncu.x - k.x, Oyuncu.z - k.z)) * Mathf.Min(1, dt * 2);
            if (u < 14 && G.isAdi == null) { Gosterge.cubuk = ("Müdür'ün sabrı", 1 - tedirgin, Renk(1 - tedirgin)); if (tedirgin > .3f && lafT <= 0) { lafT = 2.2f; Laf(G.Sec(SINIR), 1.6f); } }
            if ((sesT -= dt) <= 0) { sesT = G.Ras(6, 10); if (u < 45) Ses.Cal("miyav", .8f, k.Yer); if (!duyuldu && u < 38) { duyuldu = true; Arayuz.KisaMesaj("Yakından bir miyav geldi. Resmî bir miyav."); } }
            if (tedirgin >= 1) Kac();
        }
        static void Kos(float dt, float v)
        {
            kacT += dt; float dx = hedef.x - k.x, dz = hedef.z - k.z, l = Hip(dx, dz); if (l > 62 && kacT > 2 || kacT > 14) { k.x = hedef.x; k.z = hedef.z; l = 0; }
            if (l < 1.05f) { lafT = 1.5f; if (D.gorev == 3) { hal = Hal.Uyku; Minderde(); lafT = 6; } else hal = Hal.Sakli; return; }
            float ox = k.x, oz = k.z; k.yon += AciFark(k.yon, Mathf.Atan2(dx, dz)) * Mathf.Min(1, dt * 11); k.x += dx / l * v * dt; k.z += dz / l * v * dt; if (takT < .45f) Carp(ref k.x, ref k.z, .14f, k.y + .1f); takT = Hip(k.x - ox, k.z - oz) < v * dt * .45f ? takT + dt : Mathf.Max(0, takT - dt * .4f); k.y += (Zemin(k.x, k.z) - k.y) * (1 - Mathf.Exp(-dt * 12));
        }
        static void Tasi(float dt)
        {
            if (Oyuncu.mod == Mod.Dusme) { Firla(); return; } bool mo = Oyuncu.mod == Mod.Motor; float v = Oyuncu.hiz, art = mo ? (v > 9 ? .12f + (v - 9) * .06f : -.12f) + (Motor.teker > .15f ? .7f : 0) + (Motor.drift ? .5f : 0) : v > 3.6f ? .08f : -.15f; tedirgin = Mathf.Clamp(tedirgin + art * dt, 0, mo ? 1 : .7f); if (tedirgin >= 1) { Firla(); return; }
            Gosterge.cubuk = ("Müdür'ün sabrı", 1 - tedirgin, Renk(1 - tedirgin)); Gosterge.gorev = new GorevYazi { b = "Müdür'ü Defne'ye götür", a = mo ? "Yavaş sür. Hızlanırsan atlar." : "Kucağında homurdanıyor." }; k.x = Oyuncu.x; k.y = Oyuncu.y; k.z = Oyuncu.z; k.yon = Oyuncu.yon;
            if (mo) { Birak(); Vector3 u = Motor.Araba ? Motor.D.yolcu + new Vector3(0, .62f, .16f) : Motor.D.otur + new Vector3(0, .77f, .36f), o = Motor.Nokta(u); k.n.t.SetPositionAndRotation(o, Quaternion.LookRotation(Motor.Nokta(u + Vector3.forward) - o, Motor.Nokta(u + Vector3.up) - o)); }
            else { Oyuncu.ozel = Poz.Kucak; Oyuncu.ozelAyar = new PozAyar { hiz = v }; var m = Oyuncu.s.m; var e = (Insan.KemikNokta(m, Insan.ONL, Insan.SAG_EL) + Insan.KemikNokta(m, Insan.ONR, Insan.SOL_EL)) * .5f; k.n.t.SetPositionAndRotation(Oyuncu.n.t.TransformPoint(e + new Vector3(0, -.1f, -.03f)), Oyuncu.n.t.rotation * Quaternion.Euler(0, 72, 0)); }
            if (lafT <= 0 && !G.UiAcik && !G.kilit) { lafT = G.Ras(6, 10); Laf(G.Sec(tedirgin > .5f ? KIZGIN : mo ? MOTORDA : YAYA)); Ses.Cal("miyav", .5f, k.Yer); }
        }

        // ---- Model: kemikler 0 gövde, 1–4 bacaklar, 5 kafa, 6 kuyruk
        static readonly Vector3 KAF = new Vector3(0, .31f, .19f), KUY = new Vector3(0, .28f, -.2f); static Matrix4x4 Don(Vector3 o, float ax, float ay = 0, float az = 0) => Matrix4x4.TRS(o, Quaternion.Euler(ax, ay, az), Vector3.one) * Matrix4x4.Translate(-o);
        static void Kemik(int d, float v, float b)   // d: 0 ayakta, 1 oturur, 2 uyur, 3 kucakta
        {
            var m = k.n.m; float g = Mathf.Min(1, v / 3), s = Mathf.Sin(faz); m[0] = d == 1 ? Matrix4x4.TRS(new Vector3(0, .03f, 0), Quaternion.Euler(-28, 0, 0), Vector3.one) : d == 2 ? Matrix4x4.Translate(new Vector3(0, -.11f + s * .005f, 0)) : Matrix4x4.TRS(new Vector3(0, Mathf.Abs(s) * .05f * g, 0), Quaternion.Euler(s * 7 * g, 0, 0), Vector3.one);
            for (int i = 0; i < 4; i++) { float a = d == 1 ? (i < 2 ? 24 : -60) : d == 2 ? -79 : d == 3 ? (i < 2 ? -26 : 34) + s * 7 : Mathf.Sin(faz + (i < 2 ? 0 : 2.4f) + (i % 2) * .5f) * 46 * g; m[1 + i] = m[0] * Don(new Vector3(i % 2 == 0 ? .06f : -.06f, .18f, i < 2 ? .13f : -.14f), a); }
            m[5] = m[0] * Don(KAF, d == 1 ? 26 : d == 2 ? 24 : -6, b * 48, d == 2 ? 12 : 0); m[6] = m[0] * Don(KUY, d == 1 ? 30 : d == 2 ? -72 : 0, d == 2 ? 55 : 0, 0) * Don(KUY, 0, 0, Mathf.Sin(faz * .8f) * (d == 2 ? 4 : 20));
        }
        static Mesh Model()
        {
            var y = new Yapi { kemik = 0 }; Rk r = 0x7d8088, kr = 0x565963, b = 0xf1ebde, kv = 0xb3261e; y.Kutu(0, .25f, -.01f, .22f, .19f, .43f, r, new Ay { tx = .78f, alt = b }); foreach (float z in new[] { -.16f, -.05f, .06f }) y.Kutu(0, .335f, z, .165f, .03f, .04f, kr); y.Kutu(0, .24f, .205f, .14f, .15f, .05f, b); y.Kutu(0, .3f, .24f, .05f, .035f, .025f, kv * .8f); y.Kutu(0, .225f, .24f, .058f, .12f, .018f, kv, new Ay { tx = .5f });
            for (int i = 0; i < 4; i++) { y.kemik = 1 + i; float x = i % 2 == 0 ? .06f : -.06f, z = i < 2 ? .13f : -.14f; y.Kutu(x, .12f, z, .055f, .12f, .06f, r); y.Kutu(x, .03f, z + .008f, .058f, .06f, .075f, b); }
            y.kemik = 5; y.Kure(0, .385f, .25f, .118f, .108f, .102f, r, new Ay { s = 9, t = 6 }); y.Kutu(0, .35f, .335f, .085f, .05f, .04f, b, new Ay { tx = .8f }); y.Kutu(0, .378f, .358f, .028f, .02f, .016f, 0xc96a6a);
            foreach (int q in new[] { 1, -1 }) { y.Kutu(.066f * q, .495f, .245f, .06f, .085f, .035f, kr, new Ay { tx = .1f }); y.Isik(.1f, .012f); y.Kutu(.045f * q, .4f, .343f, .04f, .024f, .012f, 0xe6b93a); y.Isik(0, 0); y.Kutu(.045f * q, .398f, .35f, .012f, .022f, .008f, 0x1c1a18); y.Kutu(.048f * q, .425f, .345f, .062f, .014f, .016f, kr * .6f, new Ay { don = new Vector3(0, 0, .32f * q) }); y.Kutu(.09f * q, .345f, .34f, .09f, .005f, .005f, b); }
            y.kemik = 6; y.Boru(0, .28f, -.2f, 0, .48f, -.35f, .034f, r, 6); y.Boru(0, .48f, -.35f, .03f, .6f, -.29f, .032f, kr, 6); return y.Ag("Mudur", .5f);
        }
        static Mesh AgModel()
        {
            var y = new Yapi { kemik = 0 }; y.Kure(0, 0, 0, .95f, .34f, .78f, 0x3a8f86, new Ay { s = 11, t = 5, u1 = .5f, alt = 0x1f5a58 }); y.Kure(.62f, 0, .28f, .5f, .22f, .42f, 0x2f7d78, new Ay { s = 9, t = 4, u1 = .5f, alt = 0x1f5a58 }); for (int i = 0; i < 9; i++) { float a = i * .7f, q = .55f + (i % 3) * .16f; y.Kure(Mathf.Sin(a) * q, .3f - q * .26f, Mathf.Cos(a) * q * .8f, .065f, .065f, .065f, i % 2 == 0 ? 0xe8762b : 0xf2ede0, new Ay { s = 6, t = 4 }); float c = a + .7f; y.Boru(Mathf.Sin(a) * .8f, .13f, Mathf.Cos(a) * .64f, Mathf.Sin(c) * .8f, .15f, Mathf.Cos(c) * .64f, .014f, 0xd9c9a0, 4); }
            y.Kutu(-1.25f, .15f, -.1f, .62f, .3f, .44f, 0x2f6fb0, new Ay { alt = 0x24548a }); y.Kutu(-1.25f, .29f, -.1f, .54f, .05f, .36f, 0x9fb4bd); return y.Ag("BalikAgi");
        }
        static Mesh MinderModel() { var y = new Yapi { kemik = 0 }; y.Silindir(0, .05f, 0, .38f, .35f, .1f, 12, 0x2f7f6b, new Ay { ust = 0x3f9a83 }); y.Silindir(0, .11f, 0, .3f, .27f, .03f, 12, 0xf2e6c8); y.Silindir(.56f, .04f, .14f, .1f, .13f, .07f, 10, 0xc8402f); y.Silindir(.56f, .08f, .14f, .1f, .1f, .012f, 10, 0x7a4f2a); return y.Ag("Minder"); }
    }

    /// Defne: veteriner. Kayıp kediyle tanışma, günlük sohbet ve hediye, iskelede gün batımı, sonrası. "Hayır" her adımda geçerli ve cezasız.
    public static class Defne
    {
        enum Tur { Yok, Bekle, Bin, Yol, Sahne }
        const float EVX = 26.6f, EVZ = 4.4f, SY = -1.1f; static readonly Vector3 P0 = new Vector3(27, .1f, 150), ILERI = new Vector3(Mathf.Sin(SY), 0, Mathf.Cos(SY)), SAG = new Vector3(Mathf.Cos(SY), 0, -Mathf.Sin(SY));   // iskeledeki kasalar güneşe bakar
        static readonly (float x, float z, string ad, string b, string a)[] VARIS = { (28, 116.8f, "Sahil iskelesi", "İskeleye", "Yumuşak sür. Defne arkada."), (0, -147, "Yokuşun başı", "Yokuşun başına", "Defne ışıklara bakacak."), (88, -94, "Yavruların yeni evi", "Yavruları götür", "Sarsma, hızlanma.") };   // tip: 0 buluşma, 1 gezme, 2 yavru kedi kutusu
        static Kisi K; static Mesh normal, kaskli; static Nesne kasa, kutu; static Nokta durNk; static Tur tur; static int tip, sahne; static float keyif, durT, uzT, binT, korkuT, lafT, gunH, yas, yasH, pyon; static Vector3 p, yer, binYer;
        static KDefne D => G.k.defne; static int C => Konusma.secim; static int Gun => G.k.gun; static bool Vakit => G.k.saat >= 17 && G.k.saat < 19.6f;

        public static void Kur()
        {
            K = Kisiler.Al("defne"); K.konus = Konus; K.etiket = Etiket; normal = K.n.Ag; var g = Insan.Kisi["defne"].Kopya(); g.sapka = "kask"; g.sapkaRenk = 0x2f7f6b; kaskli = Insan.Ag(g); kasa = new Nesne("BalikKasasi", KasaModel()) { Acik = false }; kutu = new Nesne("YavruKutusu", KutuModel()) { Acik = false }; Mudur.Kur(); Telefon.meseleler.Add(Mesele);
            durNk = Kisiler.NoktaEkle(new Nokta { r = 3, motorda = true, yazi = () => tur == Tur.Yol && durT > 1.2f ? (tip == 2 ? "Teslimatı bırak" : "Defne'yle konuş") : null, sahne = Durak });
            Olay.Dinle("oyunBasladi", () => { Birak(); Mudur.Yenile(); }); Olay.Dinle("yeniGun", YeniGun); Olay.Dinle("saatBasi", () => { var d = D; if (d.asama == 3 && d.mesajGun != Gun && G.k.saat >= 11 + Gun % 7) { d.mesajGun = Gun; G.Bildir("Defne", DefneSoz.MESAJ[(d.mesajNo++ * 5 + 2) % DefneSoz.MESAJ.Length], Ikon.sohbet); } });
            Olay.Dinle("kavgaBitti", o => { D.kavgaGun = Gun; D.kavgaGalip = o is bool b && b; }); Olay.Dinle("carpti", o => { float s = o is float f ? f : 4; if (s > 1.5f) Sars(Mathf.Clamp(s * .03f, .05f, .25f), "O duvar elli yıldır orada."); }); Olay.Dinle("arabaCarp", () => Sars(.15f, "Tanışıyor muydunuz?")); Olay.Dinle("yayaCarp", () => Sars(.22f, "Dur. İn, özür dile, bin.")); Olay.Dinle("korna", () => { if (tur == Tur.Yol) Soyle("Kimi çağırıyorsun?"); });
            Olay.Dinle("dustu", () => { if (tur != Tur.Yol && tur != Tur.Bin) return; keyif = Mathf.Max(0, keyif - .4f); tur = Tur.Bekle; float a = Motor.yon + 1.57f; p = yer = new Vector3(Motor.x + Mathf.Sin(a) * 1.5f, 0, Motor.z + Mathf.Cos(a) * 1.5f); Carp(ref p.x, ref p.z, .4f); yer = p; lafT = 0; Soyle(tip == 2 ? "Mİİİ!" : "İyiyim. Kask da iyi. Gururunu sonra ararız."); });
            Olay.Dinle("bayildi", Yarim); Olay.Dinle("isIptalOldu", o => { if (!Mudur.sus && ((string)o == "bulusma" || (string)o == "kedi")) Yarim(); });
            Test.EkleSira("defne", Komut); Test.Deger("defne", () => D.asama); Test.Deger("defnepuan", () => D.puan); Test.Deger("defnekonu", () => D.cevap.Count); Test.Deger("defnetur", () => (int)tur); Test.Deger("defnemesaj", () => D.mesajNo); Test.Deger("keyif", () => keyif * 100); Test.Deger("kedigorev", () => D.gorev); Test.Deger("kedihal", () => (int)Mudur.hal); Test.Deger("kedikac", () => D.kacis);
        }
        static void Yarim() { if (tur == Tur.Yok || tur == Tur.Sahne) return; Birak(); if (G.isAdi == "bulusma" || G.isAdi == "kedi") Iptal(); }
        static void Iptal() { Mudur.sus = true; Isler.Iptal(null); Mudur.sus = false; }
        static void Puan(int n) => D.puan = Mathf.Clamp(D.puan + n, 0, 200);
        static void Asama(int a, int itibar, string neden) { D.asama = a; G.Itibar(itibar, neden); Olay.Yay("defneAsama", a); Ses.Cal("iyi"); }
        static void YeniGun() { var d = D; if (d.asama == 0 || d.sonGun == 0) return; int f = Gun - d.sonGun; if (f < 3 || f % 3 != 0) return; Puan(-10); d.kirgin = true; G.Bildir("Defne", G.Sec("Müdür sandalyeni kiraya verdi. Üç gün bekledi, söyleyeyim dedim.", "Kapıda motor sesi yok. Köpekler rahat, ben alışıyorum."), Ikon.sohbet); }
        static IEnumerator S(params string[] l) => Konusma.Konus(K, l);
        static IEnumerator Sor(string l, params Secenek[] s) => Konusma.Konus(K, l, s);
        static IEnumerator Sus(float sn) { yield return new WaitForSeconds(G.test ? .05f : sn); }

        // ---- Telefon ve etiket
        static string Etiket() { var d = D; if (tur != Tur.Yok || (G.isAdi != null && G.isAdi != "kedi")) return null; if (d.asama == 0) return d.gorev == 0 ? "Veterinerle konuş" : d.gorev == 2 ? "Müdür'ü teslim et" : "Müdür'ü sor"; return d.asama == 2 && Vakit && d.bulusmaGun != Gun ? "Defne'yi al" : "Defne ile konuş"; }
        static Satir Mesele()
        {
            var d = D; bool ara = d.asama == 0 && d.gorev == 1; string s = d.asama == 0 ? (d.gorev == 0 ? "Pati Veteriner'in önünde biri kedi arıyor." : ara ? "Müdür iskele civarında. Yürüyerek yaklaş, koşma." : "Müdür kucağında. Sarsmadan kliniğe götür.") : d.asama == 1 ? (d.puan >= 60 ? "Bir teklifi var, uğra." : d.sonKonusma == Gun ? "Bugünlük tamam. Yarın yine uğra." : "Bugün uğramadın. Kartın açık duruyor.") : d.asama == 2 ? (d.bulusmaGun == Gun ? "Bugün olmadı. Yarın 17.00'den sonra yine dene." : "17.00–19.30 arası motorla al, iskeleye gidin.") : Gun - d.turGun >= 5 ? "Akşam yokuşun başına çıkmak istiyor." : d.destekGun == Gun ? "Bugün uğradın. Müdür de fark etti." : "Bir uğra, tostun yarısı senin.";
            return new Satir { ikon = d.asama == 3 ? Ikon.kalp : Ikon.pati, ad = d.asama == 0 ? "Kayıp kedi" : "Defne", alt = s, f = d.asama == 0 ? null : d.asama == 1 ? "Tanıdık" : d.asama == 2 ? "Yakın" : "Sevgili", dugme = "Yol tarifi", fn = () => { if (ara) Telefon.YolTarifi(26, 117, "Müdür'ün izi"); else Telefon.YolTarifi(EVX, 6, "Defne"); } };
        }

        // ---- Tanışma
        static IEnumerator Konus() => D.asama > 0 ? Ugra() : D.gorev == 2 ? Teslim() : D.gorev == 1 ? Arama() : Tanisma();
        static IEnumerator Tanisma()
        {
            yield return S("Kapalıyız. Daha doğrusu açığız da ben dışarıdayım, çünkü kedi de dışarıda."); yield return Sor("Gri, tombul, kravatlı. Adı Müdür. Boyu otuz santim, bakışı iki metre.", "Bulurum ben onu.", "Kedi niye kravatlı?", "Şimdi olmaz, işim var."); int c = C;
            if (c == 1) { yield return S("Tasması o. Başkasını taktırmadı, denedik.", "Masada üç tırmık, bende iki."); yield return Sor("Görürsen haber ver, yeter.", "Bulup getiririm.", "Şimdi olmaz."); c = C == 0 ? 0 : 2; }
            if (c == 2) { yield return S("Olur. Görürsen 'Müdür Bey' de. 'Pisi pisi' denince alınıyor."); yield break; }
            yield return S("Sahile indi, iskele tarafına. Balık kokusuna gider, sonra kokuyu beğenmez.", "Yürüyerek yaklaş. Koşana kaçar, korna çalana küser."); Mudur.Basla();
        }
        static IEnumerator Arama() { yield return Sor("Yok mu hâlâ? Sorun değil, o da bizi bulamıyor.", "Nerelere bakayım?", "Aramayı bıraktım."); if (C == 1) yield return S("Canın sağ olsun. Acıkınca döner, dönünce azar işitir. Ben yani."); else { yield return S("Ağların üstü, sahildeki bank, palmiye gölgesi.", "Yüksek ve rahat ne varsa makam sayıyor."); if (G.isAdi == null) Mudur.Izle(); } }
        static IEnumerator Teslim()
        {
            var d = D; yield return S("Müdür Bey. Toplantı nasıl geçti?"); Konusma.Balon(() => new Vector3(Oyuncu.x, Oyuncu.y + .1f, Oyuncu.z), "Verimsiz.", 2.4f); yield return Sor("Sen de tek parçasın. Onu getirenin genelde kolu sarılı oluyor.", "Anlaştık biz onunla.", "Tırmaladı ama geçer.", "Ücretini konuşalım mı?");
            yield return S(C == 0 ? "Öyle sanırsın. Üstünde tüyüyle geziyorsun, artık personelisin." : C == 1 ? "Göster. Bu çizik değil, imza. İşe alınmışsın." : "Konuşalım: teşekkür ederim. KDV dahil."); yield return S("Ben Defne. Her gelene kart açarım, sana da açtım.", "Adı: Abi. Türü: karışık. Huyu: zamanla yazarız.");
            Mudur.Teslim(); d.puan = 10; d.sonGun = Gun; Isler.Bitir("kedi", 0); Asama(1, 20, "Müdür'ü buldun"); G.Bildir("Pati Veteriner", "Hasta kartın açıldı. Günde bir uğra, bir satır daha yazılsın.", Ikon.pati); G.Kaydet();
        }

        // ---- Günlük ziyaret
        static IEnumerator Ugra()
        {
            var d = D; bool ilk = d.sonGun != Gun; d.sonGun = Gun; string sz = G.Sec(!ilk ? DefneSoz.YINE : d.asama == 3 ? DefneSoz.SELAM3 : DefneSoz.SELAM); int h = HaberNe();
            if (d.kirgin) { d.kirgin = false; yield return Sor(d.asama == 3 ? "Üç gün. Mesaj atmayı biliyorsun, gördüm." : "Üç gündür yoktun. Kartını arşive kaldırıyordum.", "Haklısın, haber vermeliydim.", "Borç, harç, koşturdum.", "Özledin yani?"); Puan(C == 0 ? 5 : C == 1 ? 2 : -2); yield return S(C == 0 ? "Vermeliydin. Bitti, uzatmıyorum." : C == 1 ? "Biliyorum. Bir mesaj otuz saniye. Sen yokuşu otuz saniyede çıkıyorsun." : "Müdür seni sordu. Sonra uyudu. Sırayla gidiyor."); }
            else if (h > 0 && (d.haberTur != h || Gun - d.haberGun > 2)) { d.haberTur = h; d.haberGun = Gun; yield return Haber(h); }
            else if (ilk) for (int i = 0; i < d.cevap.Count; i++) { var c = DefneSoz.Al(d.cevap[i]); if (c.an == null || Gun - d.cevapGun[i] < 2 || d.anilan.Contains(d.cevap[i])) continue; d.anilan.Add(d.cevap[i]); yield return S(c.an); break; }
            if (d.asama == 3 && d.destekGun != Gun) yield return Destek(); if (Teklif) yield return Davet();
            while (true)
            {
                var l = new List<Secenek>(); var kod = new List<int>(); void E(int q, Secenek s) { l.Add(s); kod.Add(q); } bool bugun = d.sonHediye == Gun, denendi = d.bulusmaGun == Gun;
                if (d.sonKonusma != Gun) E(0, "Sohbet edelim"); else E(1, "Kartıma bakayım"); if (d.mama || d.cicek) E(2, new Secenek("Sana bir şey getirdim", bugun ? "yarın" : null, bugun, "Bugünkünü verdin, yarın."));
                if (d.asama == 2) E(3, new Secenek("İskeleye gidelim", denendi ? "yarın" : Vakit ? null : "17.00–19.30", denendi || !Vakit, denendi ? "Bugün gittiniz. Yarın yine." : "Beşte kapatıyor.")); else if (d.asama == 3 && Gun - d.turGun >= 5) E(4, new Secenek("Akşam bir tur atalım mı?", Vakit ? null : "17.00–19.30", !Vakit, "Beşte kapatıyor.")); else if (d.asama == 1 && d.puan >= 60) E(5, "Şu iskele teklifi…"); else if (d.kutuGun == 0 ? Gun > 1 : Gun - d.kutuGun >= 5) E(6, "Yardım lazım mı?");
                E(9, "Kolay gelsin"); yield return Konusma.Konus(K, sz, l.ToArray()); int c = kod[Mathf.Clamp(C, 0, kod.Count - 1)]; if (c == 9) break;
                if (c == 0) yield return Sohbet(); else if (c == 1) yield return Kart(); else if (c == 2) yield return Hediye(); else if (c == 5) yield return Davet(); else { yield return Cikis(c == 3 ? 0 : c == 4 ? 1 : 2); if (tur != Tur.Yok) yield break; } if (Teklif) yield return Davet(); sz = G.Sec(DefneSoz.BASKA);
            }
            Konusma.Balon(K, G.Sec(DefneSoz.CIKIS), 2.2f); G.Kaydet();
        }
        static bool Teklif => D.asama == 1 && D.puan >= 60 && D.davetGun != Gun;
        static int HaberNe() => Motor.Cekik ? 1 : Borc.Gecikti ? 2 : D.kavgaGun > 0 && Gun - D.kavgaGun <= 1 ? 3 : Zabita.Yildiz >= 1 ? 4 : 0;
        static IEnumerator Haber(int h)
        {
            if (h == 1) { yield return Sor("Motorunu kilitlemişler. Çarşı ikiye ayrıldı: üzülenler, bir de öğle uykusu uyuyanlar.", "Açtıracağım.", "Sen hangi taraftasın?"); Puan(C == 1 ? 4 : 2); yield return S(C == 0 ? "Açtırırsın. Bu arada yürümek de iyi geliyor, rengin düzelmiş." : "Üzülenler. Ama uykumu aldım, onu da söyleyeyim."); }
            else if (h == 2) { yield return Sor("Kadir'in adamı kapıdan iki kere geçti, selam verdi. O adam selam vermez.", "Taksit gecikti, biliyorum.", "Hallediyorum.", "Kim Kadir?"); Puan(C == 0 ? 3 : C == 1 ? 0 : -4); yield return S(C == 0 ? "Bilmen iyi. Önce onu kapat, sohbet bekler." : C == 1 ? "Tamam. Hallettiğin gün söyle, çay benden." : "Bıyığı kapıdan önce giren adam. Yalan söyleyeceksen çalışıp gel."); }
            else if (h == 3) { bool gl = D.kavgaGalip; D.kavgaGun = 0; yield return Sor("Yanağında beş parmak izi var. Kedi değil, tanıyorum.", "Bir daha bulaşmam.", "Onlar başlattı.", gl ? "Ama kazandım." : "Yanağımla karşı koydum."); Puan(C == 0 ? 4 : C == 1 ? -2 : gl ? -3 : 3); yield return S(C == 0 ? "Kurşun kalemle yazıyorum. Tutarsan üstünden geçerim." : C == 1 ? "Kediler de öyle der. Sonunda ikisinin de tüyü eksik olur." : gl ? "Öbürü de karşı eczanede aynısını söylüyormuş." : "Buz var, tut. Konuşma, önce tut."); }
            else yield return S("Zabıta Şaban birini arıyor: 'Hızlı, gürültülü, iz bırakıyor.' Kirpi sandım.");
        }
        static IEnumerator Sohbet()
        {
            var d = D; d.sonKonusma = Gun; int n = 0; while (n < DefneSoz.KONU.Length && d.cevap.Exists(q => q / 10 == n)) n++; if (n == DefneSoz.KONU.Length) { yield return S(G.Sec(DefneSoz.BOS)); Puan(3); yield break; }
            var k = DefneSoz.KONU[n]; yield return Konusma.Konus(K, k.ac, k.s[0].y, k.s[1].y, k.s[2].y); int c = Mathf.Clamp(C, 0, 2); var s = k.s[c]; d.cevap.Add(n * 10 + c); d.cevapGun.Add(Gun); Puan(s.p); yield return S(s.c); Arayuz.Mesaj("Kartına yazdı", s.nt, Ikon.defter, 4, null);
        }
        static IEnumerator Kart()
        {
            var d = D; var w = Arayuz.PencereAc("Hasta kartı", true, 600); Arayuz.Metin(w.ic, "Adı: Abi. Türü: karışık.\nDurumu: " + (d.asama == 3 ? "taburcu edilmedi." : d.asama == 2 ? "yakından izleniyor." : "ayakta takip."), 17, Arayuz.MUR, Arayuz.kalin);
            var l = new List<Satir>(); for (int i = d.cevap.Count - 1; i >= 0; i--) l.Add(new Satir { ad = DefneSoz.Al(d.cevap[i]).nt, f = d.cevapGun[i] + ". gün", fRenk = Arayuz.SOLUK }); Arayuz.Liste(w.ic, l); w.Yenile(); if (G.test) { yield return null; w.Kapat(); } while (w.acik) yield return null;
        }
        static IEnumerator Hediye()
        {
            var d = D; int t = d.mama ? 1 : 2; if (d.mama && d.cicek) { yield return Sor("İki elin de arkanda. Sırayla.", "Kedi maması", "Çiçek"); t = C + 1; } if (t == 1) d.mama = false; else d.cicek = false; d.sonHediye = Gun; d.hediyeTekrar = d.hediyeTur == t ? d.hediyeTekrar + 1 : 0; d.hediyeTur = t; int r = Mathf.Min(2, d.hediyeTekrar); string im = "defne-hediye-" + t; bool ilk = !G.Isaret(im); G.IsaretKoy(im); Ses.Cal(r == 2 ? "kotu" : "iyi");
            if (r == 2) yield return S("Üst üste üç oldu. Bir şeyi sevince depo kurmana gerek yok.", "Bir dahakine eli boş gel. Ciddiyim, sohbet yeter."); else if (t == 1) yield return S(r == 1 ? new[] { "Yine mama. Müdür sana maaş bağlamayı düşünüyor." } : ilk ? new[] { "Müdür'e mi, bana mı?", "Ona iletirim. Teşekkür etmez, üstüne alınma." } : new[] { "Müdür kokusunu aldı, mesaiyi bıraktı. Sağ ol." });
            else yield return S(r == 1 ? new[] { "Yine çiçek. Sabah bir müşteri nikâh var sandı." } : ilk ? new[] { "Papatya. Zambak olsaydı kapıdan sokmazdım, kediye zehir.", "Vazom yok, beherim var. Daha bilimsel duruyor." } : new[] { "Geçenki hâlâ canlı. Ben bitkiden anlamam, kendi çabasıyla." }); Puan(r == 0 ? 10 : r == 1 ? 3 : 0);
        }
        static IEnumerator Davet()
        {
            D.davetGun = Gun; yield return S("Hesap yaptım: altı gün klinik, bir gün deniz. Oran kötü."); yield return Sor("Bir akşam beşten sonra iskeleye gidelim mi? Güneş bedava batıyor.", "Gidelim. Beşte kapındayım.", "Martılar da gelecek mi?", "Bu aralar kafam dolu.");
            if (C == 2) { yield return S("Olur. Deniz kalkmıyor, ben de. Kafan boşalınca söylersin."); yield break; } yield return S(C == 0 ? "Kaskla. Ve yavaş. Arkada oturup puan vereceğim." : "Simit götürürsen evet. Beşten sonra, kaskla, yavaş."); Asama(2, 25, "Defne'nin daveti");
        }
        static IEnumerator Destek()
        {
            D.destekGun = Gun; int i = Gun % 5; yield return S(i == 0 ? "Tostun yarısını ayırdım. Müdür denetledi, kenarı eksik." : i == 1 ? "Otur iki dakika. Gözlerin nöbetten çıkmış gibi." : i == 2 ? "Annem dolma yollamış. Kırk tane. Ben bir kişiyim." : i == 3 ? "Çay var. Emin'inki değil, benimki. Şikâyet yok." : "Şuraya yaslan. Beş dakika dünyayı Müdür yönetsin."); Yasam.Ye(i == 0 ? 22 : i == 2 ? 30 : 6, i == 3 ? 28 : 10, i == 1 || i == 4 ? 18 : 6); Ses.Cal(i == 3 ? "su" : "ye"); Arayuz.KisaMesaj("Moralin yerine geldi", 1); G.Itibar(2, "Moral");
        }

        // ---- Birlikte çıkış: buluşma, gezme, yavru kedi kutusu
        static IEnumerator Cikis(int t)
        {
            if (!Motor.Var) { yield return S(Motor.Cekik ? "Motorun kilitli. Önce onu açtır, gerisi bekler." : "Motor yok ortada. Yürürsek güneş bizi beklemez."); yield break; } if (t < 2 && !Borc.Bitti && !Borc.Gecikti && Borc.KalanGun == 0) { yield return S("Bugün vade günün. Önce Kadir, sonra deniz.", "Öde, gel. Deniz yarın da ıslak."); yield break; }
            yield return t == 0 ? Sor("Dükkân Müdür'e emanet. Kaskım hazır, sen de yavaşa hazır mısın?", "Hazırım, gidelim.", "Bugün olmasın.") : t == 1 ? Sor("Yokuşun başına çıkalım. Dükkânın ışığını açık mı bıraktım, yukarıdan bakacağım.", "Atla.", "Bugün olmasın.") : Sor("Üç yavrunun yeni evi hazır, Çınarlı Sokak'ta. Kutuyla gidecekler, sarsmadan.", "Kuş gibi götürürüm.", "Bugün olmasın.");
            if (C == 1) { yield return S(t == 0 ? "Olmasın. Güneş yarın da batıyor, sordum." : t == 1 ? "Olmasın. Işık da bekler, fatura da." : "Olmasın. Üçü de uyuyor zaten."); yield break; } if (!Isler.Baslat(t == 2 ? "kedi" : "bulusma")) { yield return S("Elinde yarım iş var. Bitir, gel."); yield break; } yield return S(t == 2 ? "Kuş gibi değil, kedi gibi. Yumuşak." : "Motoru yanaştır, ben kaskla kavga ediyorum."); Basla(t);
        }
        static void Basla(int t) { tip = t; tur = Tur.Bekle; sahne = 0; keyif = t < 2 && Borc.Gecikti ? .75f : .9f; durT = uzT = 0; lafT = 1; yas = yasH = 0; if (t < 2) { K.sahipli = true; K.n.Ag = kaskli; p = new Vector3(K.x, K.y, K.z); pyon = K.bakYon; yer = new Vector3(EVX, 0, 5.4f); } else p = yer = new Vector3(25.2f, 0, 5.4f); if (Oyuncu.mod != Mod.Motor && G.Uzak(Motor.x, Motor.z) > 9) Hedef.Koy(Motor.x, Motor.z, "Motorun", true); }
        /// Çıkış bitti: herkes yerine döner.
        static void Birak() { tur = Tur.Yok; sahne = 0; gunH = yas = yasH = 0; kasa.Acik = kutu.Acik = false; K.sahipli = false; K.n.Ag = normal; K.x = EVX; K.z = EVZ; K.y = Zemin(EVX, EVZ); K.yon = K.bakYon = 0; if (Oyuncu.ozel == Poz.Otur || Oyuncu.ozel == Poz.Bekle) Oyuncu.ozel = null; Oyuncu.hedefYon = null; }
        static void Soyle(string s) { if (lafT > 0) return; lafT = 3.6f; if (tip < 2) Konusma.Balon(K, s, 2.6f); else { Ses.Cal("miyav", .4f, p); Konusma.Balon(() => p, "Mİİİ!", 1.4f); } }
        static void Sars(float n, string s) { if (tur != Tur.Yol) return; keyif = Mathf.Max(0, keyif - n); korkuT = .9f; lafT = 0; Soyle(s); }

        public static void Adim(float dt)
        {
            Mudur.Adim(dt); if (tur == Tur.Yok) return; bool biz = tip < 2; var n = biz ? K.n : kutu; float v = Mathf.Abs(Motor.hiz); lafT -= dt; korkuT -= dt; if (!biz) n.Acik = true;
            if (tur == Tur.Bekle)
            {
                bool mo = Oyuncu.mod == Mod.Motor; Ayakta(n, dt, yer.x - p.x, yer.z - p.z); Gosterge.gorev = new GorevYazi { b = mo ? (biz ? "Defne'nin yanına yanaş" : "Kutunun yanına yanaş") : "Motora bin", a = VARIS[tip].ad }; if (mo && v < 1.6f && !G.kilit && Hip(Motor.x - p.x, Motor.z - p.z) < 4.2f) { tur = Tur.Bin; binT = 0; binYer = p; }
                uzT = G.Uzak(p.x, p.z) > 80 ? uzT + dt : 0; if (uzT > 25) { G.Bildir("Defne", biz ? "Kapıda bekledim, Müdür'le dertleştik. Başka güne." : "Yavrular geri uyudu. Başka güne.", Ikon.sohbet); Yarim(); return; }
            }
            else if (tur == Tur.Bin) { Arkada(n, dt); binT += dt / .5f; float s = Mathf.SmoothStep(0, 1, binT); n.t.SetPositionAndRotation(Vector3.Lerp(binYer, n.t.position, s) + Vector3.up * Mathf.Sin(s * Mathf.PI) * .4f, Quaternion.Slerp(Quaternion.Euler(0, pyon0 * Mathf.Rad2Deg, 0), n.t.rotation, s)); if (binT >= 1) { tur = Tur.Yol; Hedef.Koy(VARIS[tip].x, VARIS[tip].z, VARIS[tip].ad); Ses.Cal("sec"); lafT = 0; Soyle("Tutundum. Hızlanırsan ceketinden tutunurum, düğmeleri düşün."); } }
            else if (tur == Tur.Yol)
            {
                Arkada(n, dt); var h = VARIS[tip]; float e = 0, cok = biz ? 15 : 12.5f; string l = null; if (Motor.teker > .15f) { e = -.17f; l = "Ön teker nereye gitti?"; } else if (Motor.havada && Motor.havaSn > .3f) { e = -.35f; l = "Uçak bileti almadım ben."; } else if (Motor.drift || Motor.kay > .55f) { e = -.13f; l = "Lastik bağırıyor. Ben şimdilik bağırmıyorum."; } else if (v > cok) { e = -.03f - (v - cok) * .012f; l = "Ambulans mıyız biz?"; } else if (v > 3) e = .013f;
                keyif = Mathf.Clamp01(keyif + e * dt); if (l != null) { if (v <= cok || e < -.1f) korkuT = .5f; Soyle(l); } else if (biz && lafT < -9 && v > 4 && keyif > .5f) Soyle(G.Sec("Fırının önünden yavaş geç. Koku bedava.", "Arkada oturunca mahalle daha güzelmiş.", "Güzel. Karta 'kullanabiliyor' yazdım.", "Kadir el salladı. Sen sallama, elin gazda kalsın."));
                Gosterge.cubuk = (biz ? "Keyif" : "Kutunun huzuru", keyif, Mudur.Renk(keyif)); Gosterge.gorev = new GorevYazi { b = h.b, a = h.a }; durT = v < .4f ? durT + dt : 0; durNk.x = Motor.x; durNk.z = Motor.z;
                if (keyif > 0 && v < 1.5f && Oyuncu.mod == Mod.Motor && Hip(Motor.x - h.x, Motor.z - h.z) < 8 && !G.kilit) { tur = Tur.Sahne; sahne = 0; Oyun.Baslat(tip == 0 ? Iskele() : tip == 1 ? Tepe() : KutuVar()); }
            }
            else if (sahne == 0) Arkada(n, dt); else if (sahne == 1) Oturus(dt); else Ayakta(n, dt, yer.x - p.x, yer.z - p.z);
            if (gunH > 0 && G.k.saat < gunH) Yasam.ZamanGec(Mathf.Min(gunH - G.k.saat, dt * .06f)); if (biz) { K.x = p.x; K.y = p.y; K.z = p.z; K.bakYon = pyon; } n.Yaz(dt); if (kasa.Acik) kasa.Yaz(dt);
            if ((tur == Tur.Yol || tur == Tur.Bekle) && keyif <= 0) { sahne = tur == Tur.Yol ? 0 : 3; tur = Tur.Sahne; Oyun.Baslat(Erken()); }
        }
        static float pyon0;
        static void Arkada(Nesne n, float dt) { Motor.Arkaya(n); p = new Vector3(Motor.x, Motor.y, Motor.z); pyon = Motor.yon; if (tip < 2) K.s.Uygula(Motor.YolcuPoz, dt, Motor.YolcuAyar(new PozAyar { korku = korkuT > 0 })); else KutuKemik(.76f); }
        static void Ayakta(Nesne n, float dt, float dx, float dz)
        {
            float l = Hip(dx, dz), a = sahne == 2 ? 0 : Mathf.Atan2(Oyuncu.x - p.x, Oyuncu.z - p.z); bool yu = tip < 2 && l > .12f && sahne != 2; if (yu) { float s = Mathf.Min(l, 1.9f * dt) / l; p.x += dx * s; p.z += dz * s; a = Mathf.Atan2(dx, dz); } p.y = Zemin(p.x, p.z); pyon += AciFark(pyon, a) * Mathf.Min(1, dt * 6); pyon0 = tip < 2 ? pyon : 0; n.Koy(p.x, p.y, p.z, pyon0); if (tip < 2) K.s.Uygula(yu ? Poz.Yuru : K.konusuyor && sahne != 2 ? Poz.Konus : Poz.Bekle, dt, new PozAyar { hiz = yu ? 1.9f : 0 }); else KutuKemik(0);
        }
        static void KutuKemik(float y) { for (int i = 0; i < 4; i++) kutu.m[i] = Matrix4x4.Translate(new Vector3(0, y + (i > 0 ? Mathf.Max(-.05f, Mathf.Sin(G.t * 2.4f + i * 2.1f) * .06f) : 0), 0)); }

        // ---- İskelede yan yana
        static void Oturus(float dt)
        {
            var a = P0 + SAG * .3f; p = a; pyon = SY; yas = Mathf.MoveTowards(yas, yasH, dt * .7f); float q = Mathf.SmoothStep(0, 1, yas); K.n.Koy(a.x, a.y, a.z, SY); K.s.Uygula(Poz.Otur, dt, new PozAyar { y = .5f }); Oyuncu.ozel = Poz.Otur; Oyuncu.ozelAyar = new PozAyar { y = .5f }; Oyuncu.hedefYon = SY;
            Bas(K.s.m, K.konusuyor ? -32 : -8, 0); Bas(Oyuncu.s.m, K.konusuyor ? 30 : 6, 0); if (q > 0) { Yasla(K.s.m, 15 * q, 20 * q); Yasla(Oyuncu.s.m, -3 * q, -7 * q); El(K.s.m, false, Vector3.Lerp(new Vector3(-.24f, .74f, .3f), new Vector3(-.28f, .7f, .33f), q), q); El(Oyuncu.s.m, true, new Vector3(.32f, .67f, .32f), q); } Oyuncu.n.Yaz(0);
        }
        static void Bas(Matrix4x4[] m, float yaw, float z) { var b = m[Insan.GOVDE].MultiplyPoint3x4(new Vector3(0, 1.45f, 0)); m[Insan.KAFA] = Matrix4x4.Translate(b) * Matrix4x4.Rotate(Quaternion.Euler(0, yaw, z)) * Matrix4x4.Translate(-b) * m[Insan.KAFA]; }
        /// Üst gövdeyi yana yatırır; bas: başın ek eğimi (derece, + sola).
        static void Yasla(Matrix4x4[] m, float aci, float bas) { var c = m[Insan.KOK].MultiplyPoint3x4(new Vector3(0, .9f, 0)); var r = Matrix4x4.Translate(c) * Matrix4x4.Rotate(Quaternion.Euler(0, 0, aci)) * Matrix4x4.Translate(-c); for (int i = Insan.GOVDE; i <= Insan.ONR; i++) m[i] = r * m[i]; Bas(m, 0, bas); }
        /// Bir eli karakterin kendi uzayındaki noktaya uzatır (iki kemikli kol).
        static void El(Matrix4x4[] m, bool sag, Vector3 h, float q)
        {
            float s = sag ? 1 : -1, A = .271f, B = .28f; int u = sag ? Insan.KOLL : Insan.KOLR, o = sag ? Insan.ONL : Insan.ONR; Vector3 om = new Vector3(.235f * s, 1.35f, 0), di = new Vector3(.255f * s, 1.08f, 0), el = new Vector3(.255f * s, .8f, .01f), O = m[Insan.GOVDE].MultiplyPoint3x4(om), v = Vector3.Lerp(m[o].MultiplyPoint3x4(el), h, q) - O; float l = Mathf.Clamp(v.magnitude, .1f, A + B - .01f); v.Normalize();
            float c = (A * A + l * l - B * B) / (2 * A * l); Vector3 yn = Vector3.ProjectOnPlane(new Vector3(.35f * s, -1, -.4f), v).normalized, E = O + v * (c * A) + yn * (Mathf.Sqrt(Mathf.Max(0, 1 - c * c)) * A), H = O + v * l; m[u] = Matrix4x4.Translate(O) * Matrix4x4.Rotate(Quaternion.FromToRotation(di - om, E - O)) * Matrix4x4.Translate(-om); m[o] = Matrix4x4.Translate(E) * Matrix4x4.Rotate(Quaternion.FromToRotation(el - di, H - E)) * Matrix4x4.Translate(-di);
        }
        /// 0 arkadan güneşe · 1 önden ikisi · 2 Defne yakın
        static void Cekim(int c, bool kes = false)
        {
            float u = Arayuz.dikey ? 1.5f : 1, al = Arayuz.dikey ? -.3f : -.2f; Vector3 y, h; if (c == 0) { y = P0 - ILERI * 3.3f * u + SAG * .75f + Vector3.up * 1.7f; h = P0 + ILERI * 5 + Vector3.up * .55f; } else if (c == 1) { y = P0 + ILERI * 2.7f * u - SAG * .55f + Vector3.up * 1.4f; h = P0 + Vector3.up * (.95f + al); } else { y = P0 + ILERI * 1.75f * u - SAG * .85f + Vector3.up * 1.35f; h = P0 + SAG * .26f + Vector3.up * (1.08f + al); }
            if (kes) Oyun.kam.transform.SetPositionAndRotation(y, Quaternion.LookRotation(h - y)); Kamera.Sahne(y, h, 46);
        }
        static IEnumerator Iskele()
        {
            var d = D; G.kilit = true; lafT = 0; Soyle(keyif > .5f ? "Geldik. Dizlerim de geldi." : "Geldik. Dizlerim arkadan geliyor."); yield return Sus(1.1f); float ek = Mathf.Max(0, 18.6f - G.k.saat); int top = 0;
            yield return Arayuz.Perde("Sahil iskelesi", ek > .4f ? "Simit bitti, güneş inmeye başladı." : "Güneş tam yerinde.", 1.4f, () => { Motor.Dur(); Oyuncu.In(true); Motor.Getir(22.5f, 117.2f, 1.2f); if (ek > 0) Yasam.ZamanGec(ek); var o = P0 - SAG * .3f; Oyuncu.Isinla(o.x, o.z, SY); sahne = 1; K.n.Ag = normal; kasa.Koy(P0.x, P0.y, P0.z, SY); kasa.Acik = true; Hedef.Sil(); Gosterge.Goster(false); Cekim(0, true); });
            yield return Sus(1.6f); gunH = 19; yield return S("Müdür de buraya kaçmıştı. Zevki var kerata.", "Sağdaki kasa çipura, soldaki palamut. Sen palamutsun."); Cekim(2); int en = -1; for (int i = 0; i < d.cevap.Count; i++) if (en < 0 || DefneSoz.Al(d.cevap[i]).p < DefneSoz.Al(d.cevap[en]).p) en = i;
            if (en >= 0) { yield return Konusma.Konus(K, new[] { "Kartını da getirdim. " + d.cevapGun[en] + ". gün şöyle yazmışım:", "\"" + DefneSoz.Al(d.cevap[en]).nt + "\" Hâlâ arkasında mısın?" }, "Arkasındayım.", "Düzeltebilir miyiz?", "Onu ben demedim."); top += C == 0 ? 12 : C == 1 ? 15 : -8; yield return S(C == 0 ? "Güzel. Sözünü taşıyan az, motor taşıyan çok." : C == 1 ? "Tükenmezle yazdım. Altına not düşerim: 'Fikrini değiştirebiliyor.' Bu iyi bir not." : "İmzan var. Müdür şahit."); }
            else { yield return Sor("Kartın neredeyse boş. Bir şey söyle de yazayım.", "Çayı iki şekerli içerim.", "Yükseklikten korkarım.", "Ben kusursuzum."); top += C == 0 ? 12 : C == 1 ? 15 : -8; yield return S(C == 0 ? "Önemli bilgi. Emin duymasın, bire indirdi o." : C == 1 ? "Ön tekeri kaldıran adam. Yazdım: 'Çelişkili.'" : "'Kusursuz' yazdım. Yanına üç ünlem koydum."); }
            gunH = 19.4f; Cekim(1); yield return S("Dükkânı açtığım ilk hafta kimse gelmedi. İkinci hafta biri geldi, adres sordu."); yield return Sor("Kapatmayı düşündüm. Elim kepenge gitti.", "Niye kapatmadın?", "Adresi tarif ettin mi bari?", "Ben olsam kapatırdım."); top += C == 0 ? 15 : C == 1 ? 12 : 0; if (C == 0) yield return S("Üçüncü hafta Müdür girdi. Randevusuz.", "Hâlâ çıkmadı. Ben de çıkmadım."); else if (C == 1) yield return S("Ettim. Yanlış etmişim, iki gün sonra geri geldi.", "Kucağında tavşanla. İlk hastam öyle oldu."); else yield return S("Biliyorum. Ondan senin borcun var, benim dükkânım.");
            gunH = 19.8f; Cekim(0); yield return Sor("Şimdi bak, güneş iniyor. Bu kısmı genelde biri konuşup bozuyor.", "(Sus. Denize bak.)", "Ben sustum, midem konuşuyor.", "Gözlerin denizden güzel."); int s = C; top += s == 0 ? 15 : s == 1 ? 10 : -8; if (s == 0) { yield return Sus(3); yield return S("Bak. Oluyormuş."); } else yield return S(s == 1 ? "Duydum. Martılar da duydu, sıraya girdiler." : "Bunu kaç kişiye söyledin? Deniz bile yüzünü çevirdi.");
            bool iyi = keyif * 50 + top >= 40, dost = false; Debug.Log($"[defne] buluşma keyif {keyif:0.00} söz {top} → {(iyi ? "iyi" : "olmadı")}"); Cekim(1);
            if (iyi) { yield return Sor("Ben bu akşamı sevdim. Sen de sevdiysen yarın da ederiz.", "Sevdim. Yarın da, öbür gün de.", "Sevdim. Karta ne yazacaksın?", "Güzeldi ama arkadaş kalalım."); dost = C == 2; if (dost) yield return S("Olur. Arkadaşlık az buz şey değil, Müdür'ün bir tane bile yok."); else { yield return S(C == 0 ? "Ağır ol. Öbür gün üç kısırlaştırma var." : "'Taburcu edilmedi.'"); yasH = 1; gunH = 20; Ses.Cal("kalp"); yield return Sus(1.6f); yield return S("Omzun sert. Olsun, onu karta yazmıyorum."); Cekim(0); yield return Sus(4); } }
            else yield return S("Bugün olmadı. Dünya batmadı, yalnızca güneş battı.", keyif < .45f ? "Dizlerim hâlâ yokuşta. Yarın yavaş gel, bir daha deneriz." : "Yorgun muydun, neydin? Yarın bir daha deneriz.");
            d.bulusmaGun = Gun; bool oldu = iyi && !dost; yield return Arayuz.Perde(oldu ? "Dönüş yolu kısa geldi" : "Eve dönüş", oldu ? "Kask saçını bozdu. Kimse şikâyet etmedi." : "Kapıda el salladı. İyi işaret.", 1.7f, Donus);
            G.kilit = false; if (oldu) { d.turGun = Gun - 2; d.mesajGun = Gun; Isler.Bitir("bulusma", 0); Asama(3, 40, "Defne'yle iskele"); G.Bildir("Defne", "Eve vardım. Sen vardın mı? Motorun sesinden anladım, yine de soruyorum.", Ikon.kalp); } else Iptal(); G.Kaydet();
        }
        static void Donus() { Birak(); Kamera.SahneBit(); Gosterge.Goster(true); Motor.Dur(); Oyuncu.In(true); Motor.Getir(23, 7.3f, 1.57f); Oyuncu.Isinla(24.4f, 5.5f, .9f); Yasam.ZamanGec(.4f); }
        static IEnumerator Erken()
        {
            G.kilit = true; float t = 0; while ((Oyuncu.mod == Mod.Dusme || Mathf.Abs(Motor.hiz) > 1.5f) && t < 6) { t += Time.deltaTime; yield return null; } Motor.Dur(); if (tip < 2) { Kamera.Sahne(Motor.Nokta(new Vector3(1.7f, 1.6f, 2.3f)), Motor.Nokta(new Vector3(0, 1.05f, -.3f))); yield return Sor("Şurada ineyim ben. Kızgın değilim, dizlerim kızgın.", "Özür dilerim, coştum.", "O kadar hızlı değildim ki."); yield return S(C == 0 ? "Biliyorum. Yarın coşmadan bir daha deneriz." : "Onu dizlerime anlat. Yarın bir daha deneriz."); } else yield return Konusma.Anlat("Kutu", "Üç yavru birden itiraz ediyor. Kutuyu Defne'ye geri götürdün, üçü de sağlam, ikisi küs.");
            if (tip == 0) D.bulusmaGun = Gun; else if (tip == 1) D.turGun = Gun - 4; else D.kutuGun = Gun; yield return Arayuz.Perde(tip < 2 ? "Defne yürüyerek döndü" : "Yavrular kliniğe döndü", tip < 2 ? "Köşede dönüp el salladı. İyi işaret." : "Haftaya yine denersin.", 1.5f, () => { if (tip == 2) Donus(); else { Birak(); Kamera.SahneBit(); } }); G.kilit = false; Iptal(); G.Kaydet();
        }
        static IEnumerator Durak()
        {
            G.kilit = true; if (tip == 2) yield return Konusma.Anlat("Kutu", "İçeriden üç ayrı itiraz geliyor.", "Yola devam", "Kutuyu geri götür"); else yield return Sor(G.Sec("Durduk. Manzara için mi, benzin için mi?", "Bir şey mi oldu?"), "Bir nefeslik.", "Bugün burada bırakalım mı?"); bool son = C == 1; durT = 0; if (!son) { G.kilit = false; yield break; }
            tur = Tur.Sahne; sahne = 0; if (tip < 2) yield return S("Olur. Söylemen iyi, ben tahmin sevmem.", "Buradan yürürüm. Başka gün yine deneriz."); yield return Arayuz.Perde(tip < 2 ? "Defne yürüyerek döndü" : "Kutu kliniğe döndü", "Başka gün de olur.", 1.3f, () => { if (tip == 2) Donus(); else Birak(); }); G.kilit = false; Iptal();
        }
        static IEnumerator Tepe()
        {
            G.kilit = true; yield return Arayuz.Perde("Yokuşun başı", "Mahalle ayaklarının altında.", 1.2f, () => { Motor.Dur(); Oyuncu.In(true); Motor.Getir(4.6f, -145.2f, 2.2f); if (G.k.saat < 19.7f) Yasam.ZamanGec(19.7f - G.k.saat); Oyuncu.Isinla(-.55f, -146.6f, 0); Oyuncu.hedefYon = 0; p = yer = new Vector3(.35f, 0, -146.6f); pyon = 0; sahne = 2; K.n.Ag = normal; Hedef.Sil(); Gosterge.Goster(false); float h = Zemin(0, -147), u = Arayuz.dikey ? 1.4f : 1; var y = new Vector3(1.3f, h + 2.2f, -147 - 4.2f * u); var b = new Vector3(0, h - 1.6f, -128); Oyun.kam.transform.SetPositionAndRotation(y, Quaternion.LookRotation(b - y)); Kamera.Sahne(y, b, 50); });
            yield return Sus(1.5f); yield return Sor("Şu yeşil ışık benim dükkân. Açık bırakmışım.", "İnip kapatalım mı?", "Güzel duruyor ama."); yield return S(C == 0 ? "Kapatalım. Yavaş inelim ama, acelesi yok." : "Duruyor. Faturaya 'manzara' yazarım."); yasH = 1; yield return S("Çantada iki sandviç var. Biri sende, biri bende, kenarlar Müdür'e."); Yasam.Ye(20, 8, 4); Puan(8); D.turGun = Gun; yield return Sus(2);
            yield return Arayuz.Perde("Işık kapandı", "Müdür karanlıkta kaldığını tutanağa geçirdi.", 1.4f, Donus); G.kilit = false; Isler.Bitir("bulusma", 0); G.Itibar(8, "Defne'yle gezinti");
        }
        static IEnumerator KutuVar()
        {
            G.kilit = true; yield return Konusma.Anlat("Yeni ev sahibi", keyif > .5f ? "Üçü de uyuyor, uyandırmadan getirmişsin. Biri şimdiden terliğimi sahiplendi." : "Üçü de sağlam, biraz şaşkın. Biri terliğimin içine girdi, çıkmıyor."); D.kutuGun = Gun; Puan(keyif > .5f ? 12 : 7); Birak(); G.kilit = false; Isler.Bitir("kedi", 90); G.Para(90, "Yavru kedi teslimatı"); G.Itibar(8, "Üç yavruya yuva"); G.Bildir("Defne", "Üç fotoğraf geldi: kedi, kedi, terlik. Eline sağlık.", Ikon.pati);
        }
        static Mesh KasaModel()
        {
            var y = new Yapi { kemik = 0 }; foreach (int q in new[] { 1, -1 }) { Rk c = q > 0 ? 0xa8713f : 0x2f6fb0; float x = q * .31f; y.Kutu(x, .2f, 0, .44f, .36f, .36f, c * .4f); for (int i = 0; i < 3; i++) foreach (int s in new[] { 1, -1 }) { y.Kutu(x, .07f + i * .14f, s * .2f, .5f, .1f, .025f, c); y.Kutu(x + s * .24f, .07f + i * .14f, 0, .025f, .1f, .4f, c * .9f); } y.Kutu(x, .41f, 0, .52f, .03f, .42f, c * 1.1f); }
            y.Kutu(0, .012f, .78f, .42f, .012f, .3f, 0xe9dfc8); for (int k = 0; k < 2; k++) for (int e = 0; e < 8; e++) { float a = e * .785f; y.Kutu((k - .5f) * .19f + Mathf.Sin(a) * .06f, .04f, .78f + Mathf.Cos(a) * .06f, .055f, .04f, .036f, 0xc8843a, new Ay { don = new Vector3(0, a, 0) }); } return y.Ag("BalikKasasi");
        }
        static Mesh KutuModel()
        {
            var y = new Yapi { kemik = 0 }; Rk c = 0xb98a4a; y.Kutu(0, .15f, 0, .48f, .3f, .4f, c, new Ay { ust = 0x4a3320 }); foreach (int q in new[] { 1, -1 }) { y.Kutu(q * .3f, .31f, 0, .16f, .015f, .4f, c * 1.15f, new Ay { don = new Vector3(0, 0, -.5f * q) }); y.Kutu(0, .16f, q * .203f, .12f, .08f, .005f, 0x2f7f6b); }
            Rk[] r = { 0xe0a15a, 0x3a3a40, 0xefe6d6 }; for (int i = 0; i < 3; i++) { y.kemik = 1 + i; float x = (i - 1) * .14f; y.Kure(x, .34f, .02f + (i % 2) * .05f, .062f, .058f, .055f, r[i], new Ay { s = 7, t = 5 }); foreach (int q in new[] { 1, -1 }) { y.Kutu(x + q * .034f, .4f, .02f + (i % 2) * .05f, .03f, .045f, .02f, r[i] * .8f, new Ay { tx = .1f }); y.Kutu(x + q * .022f, .35f, .075f + (i % 2) * .05f, .014f, .018f, .008f, 0x1c1a18); } } return y.Ag("YavruKutusu", .3f);
        }

        // ---- Deneme: defne asama|puan|vade|keyif n · mama · cicek · kedi [yer] · yanas uzaklık · yakala · kos · korna · sars · tur tip
        static IEnumerator Komut(string[] a)
        {
            var d = D; int n = a.Length > 2 ? (int)Test.F(a[2]) : 0; switch (a[1])
            {
                case "asama": d.asama = n; d.gorev = n > 0 ? 3 : 0; d.sonGun = Gun; Mudur.Yenile(); break; case "puan": d.puan = n; break; case "vade": G.k.borc.vade = n; break; case "keyif": keyif = n / 100f; break; case "mama": d.mama = true; break; case "cicek": d.cicek = true; break; case "kedi": Mudur.Basla(); if (a.Length > 2) { d.yer = n; Mudur.Yenile(); } break; case "korna": Olay.Yay("korna"); break; case "sars": keyif = 0; break;
                case "yanas": { var q = Mudur.Yer; YakinKenar(q.x, q.z, out var o); float l = Mathf.Max(.1f, Hip(o.x - q.x, o.y - q.z)); Oyuncu.Isinla(q.x + (o.x - q.x) / l * n, q.z + (o.y - q.z) / l * n, Mathf.Atan2(q.x - o.x, q.z - o.y)); } break;
                case "yakala": return Yaklas(false); case "kos": return Yaklas(true); case "tur": if (Isler.Baslat(n == 2 ? "kedi" : "bulusma")) Basla(n); break; default: Debug.LogError("[test] defne " + a[1] + "?"); break;
            }
            return null;
        }
        static IEnumerator Yaklas(bool kos)
        {
            float t = 0; int kc = D.kacis; Girdi.oto = () => { var y = Mudur.Yer; Kamera.yaw = Mathf.Atan2(y.x - Oyuncu.x, y.z - Oyuncu.z); Girdi.yon = new Vector2(0, 1); Girdi.kos = kos; }; while (t < 14 && D.kacis == kc && Mudur.hal == Mudur.Hal.Sakli && G.Uzak(Mudur.Yer.x, Mudur.Yer.z) > 1.45f) { t += Time.deltaTime; yield return null; }
            Girdi.oto = null; if (!kos && Mudur.hal == Mudur.Hal.Sakli) { yield return null; Girdi.Ver(Tus.Etk); yield return null; }
        }
    }
}
