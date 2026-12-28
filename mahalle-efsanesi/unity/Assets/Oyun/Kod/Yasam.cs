using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    [Serializable] public class KSayac { public string ad; public int n; }
    /// uyku, bayilma, yemek: kaç kez · boyun: tutulan boynun açılacağı an (G.Simdi) · sayac: sıradaki sohbet, şaka…
    [Serializable] public class KYasam { public int uyku, bayilma, yemek; public float boyun; public List<KSayac> sayac = new List<KSayac>(); }

    /// Zaman, açlık, susuzluk, uyku; yemek yerleri, çeşme, banklar, bayılma.
    public static class Yasam
    {
        public const float SAAT_SN = 36;   // bir oyun saati kaç gerçek saniye
        const float TOK_H = 2.7f, SU_H = 3.6f, UYKU_H = 2.9f, KOS_K = 2.2f, BAY_SN = 12;   // saatte azalma, koşarken çarpan, 0'da bayılma süresi
        /// Yorgunluğun yürüyüşe etkisi (1 = dinç, 0,62 = bitik). Oyuncu yaya hızını bununla çarpar.
        public static float HizCarpani = 1;

        // ---- Zaman ve ihtiyaçlar
        /// Saati ilerletir; geçilen her saat için "saatBasi", gece yarısı önce "yeniGun" yayılır. Hiçbir saat atlanmaz.
        public static void ZamanGec(float saat)
        {
            while (saat > 0)
            {
                var k = G.k; float sinir = Mathf.Floor(k.saat) + 1, kal = sinir - k.saat; if (saat < kal - 1e-4f) { k.saat += saat; return; }
                saat -= kal; if (sinir >= 24) { k.saat = 0; k.gun++; Olay.Yay("yeniGun"); } else k.saat = sinir; Olay.Yay("saatBasi", (int)k.saat);
            }
        }
        /// Tokluk/su/uyku ekler (0–100 arası kalır).
        public static void Ye(float tok, float su, float uyku) { var k = G.k; k.tok = Mathf.Clamp(k.tok + tok, 0, 100); k.su = Mathf.Clamp(k.su + su, 0, 100); k.uyku = Mathf.Clamp(k.uyku + uyku, 0, 100); }
        static void Azalt(float saat, float kat) => Ye(-TOK_H * saat * kat, -SU_H * saat * kat, -UYKU_H * saat * kat);
        static float En => Mathf.Min(G.k.tok, Mathf.Min(G.k.su, G.k.uyku));
        static float bayT, uyariAra; static bool bayiliyor; static readonly int[] duzey = new int[3];
        public static void Adim(float dt)
        {
            if (G.mesgul > 0) return;   // konuşma ve pencerede saat de mide de bekler
            float s = dt / SAAT_SN; ZamanGec(s); Azalt(s, Oyuncu.mod == Mod.Yaya && Oyuncu.hiz > 4.5f ? KOS_K : 1); float en = En;
            HizCarpani = (en <= 0 ? .62f : en < 10 ? .8f : en < 25 ? .92f : 1) * (G.k.yasam.boyun > G.Simdi ? .95f : 1);
            uyariAra -= dt; if (uyariAra <= 0 && !G.kilit) { if (Uyar(0, G.k.tok) || Uyar(1, G.k.su) || Uyar(2, G.k.uyku)) uyariAra = 5; }
            if (en > 0) { bayT = 0; return; } if (G.kilit || G.icerde || bayiliyor || Oyuncu.mod == Mod.Dusme) return;
            int i = G.k.tok <= 0 ? 0 : G.k.su <= 0 ? 1 : 2; if (bayT == 0) { Arayuz.Mesaj("Gözün kararıyor", KARAR[i], Ikon.uyari, 6, Arayuz.KIR); Ses.Cal("kalp"); Kamera.sars = Mathf.Max(Kamera.sars, .12f); }
            bayT += dt; if (bayT > BAY_SN) { bayT = 0; Oyun.Baslat(Bayil(i)); }
        }
        static readonly string[] KARAR = { "Hemen bir şeyler ye.", "Hemen su iç.", "Hemen bir yere uzan." }, IKON = { Ikon.ye, Ikon.su, Ikon.uyku };
        static readonly string[,] UYARI = {   // 25 altı: başlık, metin, balon · 10 altı: başlık, metin, balon
            { "Karnın acıktı", "Miden davul çalıyor. Kafe, döner, fırın: biri mutlaka açık.", "Gurrr...", "Açlıktan bitiyorsun", "Her direk simide benziyor. Bir şeyler ye.", "Simit... simit..." },
            { "Susadın", "Dilin damağına yapıştı. Parktaki çeşme bedava.", "Bir yudum su...", "Susuzluktan bitiyorsun", "Kaldırım göl gibi görünüyor. Su iç.", "Su..." },
            { "Uykun geldi", "Esnemen karşı kaldırıma geçti. Evde ya da bankta uyu.", "Haaaah...", "Ayakta uyuyorsun", "Gerçekten. Şu an. Bir yere uzan.", "Zzz... Ne? Ben mi?" } };
        static bool Uyar(int i, float v)
        {
            int d = v < 10 ? 2 : v < 25 ? 1 : 0; if (v > 35) duzey[i] = 0; if (d <= duzey[i]) return false; duzey[i] = d; int q = (d - 1) * 3;
            Arayuz.Mesaj(UYARI[i, q], UYARI[i, q + 1], IKON[i], 5.2f, d == 2 ? Arayuz.KIR : (Color32?)null); Konusma.Balon(() => Oyuncu.Yer, UYARI[i, q + 2], 2.2f); Ses.Cal(i == 0 ? "gurul" : i == 1 ? "yutkun" : "esne");
            if (i != 1 && Oyuncu.mod == Mod.Yaya && G.isAdi == null) { kolPoz = i == 0 ? KolPoz.Karin : KolPoz.Esne; kolHedef = 1; kolSn = 1.8f; } return true;
        }

        // ---- Tezgâhlar
        /// el: eldeki görüntüsü · renk: içecek/yiyecek rengi · ozel: yenmez, çantaya girer.
        sealed class Urun { public string ad, alt, el, ozel; public int f, tok, su, uyku, renk; public bool Icecek => el == "bardak" || el == "cay" || el == "fincan" || el == "sise"; }
        sealed class Tezgah { public string id, ad, kisi, ikon, ozet, kapali, hitap, rutbe, ikramSoz, veda; public float ac, kap; public Urun ikram; public Urun[] l; public string[] selam, dedi; }
        static Urun U(string ad, string alt, int f, int tok, int su, int uyku, string el, int renk = 0) => new Urun { ad = ad, alt = alt, f = f, tok = tok, su = su, uyku = uyku, el = el, renk = renk };
        const int CAYR = 0xb8420f, AYRAN = 0xf7f5ee;
        static readonly Dictionary<string, Tezgah> TEZGAH = new Dictionary<string, Tezgah> {
            { "bakkal", new Tezgah { ad = "Veresiye Bakkaliyesi", kisi = "nuri", ikon = Ikon.dukkan, ozet = "Ekmek arası, simit, ayran", ac = 7, kap = 24, hitap = "evlat", kapali = "Kasa kapandı, kepenk indi {0}. Gece para sayınca uykum kaçıyor. Sabah 7'de gel.", veda = "Afiyet olsun. Poşet parayla, gülümseme bedava.", l = new[] {
                U("Ekmek arası", "Domatesi Hilmi kesti, kaşarı vicdanı kesti.", 40, 38, 4, 0, "ekmek"), U("Simit", "Susamı sayılı. Hilmi saydı.", 10, 16, 0, 0, "simit"), U("Gofret", "Kâğıdını açınca bütün mahalle ne yediğini bilir.", 15, 9, 0, 6, "dilim", 0x8a4b1e),
                U("Ayran", "Çalkalamadan açan biri vardı, gömleğini hâlâ yıkıyor.", 15, 4, 28, 0, "bardak", AYRAN), U("Şişe su", "Çeşmedekinin şişeye girip para isteyen hâli.", 5, 0, 30, 0, "sise", 0x9fd4e6), new Urun { ad = "Kedi maması", alt = "Balıklı. Hilmi tadına bakmış, tuzunu az bulmuş.", f = 60, ozel = "mama" } } } },
            { "cay", new Tezgah { ad = "Demli Çay Ocağı", kisi = "cemal", ikon = Ikon.cay, ozet = "Çay, oralet, tost", ac = 6, kap = 2, hitap = "yeğenim", kapali = "Semaver uyudu {0}, ben de uyuyorum. Sabah 6'da ikimiz de fokurdarız.", veda = "Afiyet olsun. Bardağı geri getir, takım bozulmasın.", l = new[] {
                U("İnce belli çay", "Tavşan kanı. Tavşan sağ, merak etme.", 10, 0, 14, 8, "cay", CAYR), U("Oralet", "Portakalı hiç görmemiş ama çok duymuş.", 12, 2, 18, 3, "cay", 0xf08a1c), U("Kaşarlı tost", "Emin'in tek yemeği. O yüzden iddialı.", 45, 36, 0, 0, "ekmek"),
                U("Un kurabiyesi", "Yerken konuşma, kar yağar.", 15, 12, 0, 0, "lokma", 0xead9b0), U("Sade kahve", "Kırk yıl hatırı var, taksite bölünmüyor.", 30, 0, 4, 22, "fincan") } } },
            { "kafe", new Tezgah { ad = "Tombik Kafe", kisi = "sevim", ikon = Ikon.cay, ozet = "Menemen, tost, limonata", ac = 7, kap = 22, hitap = "canım", kapali = "Ocağı kapattım {0}, ayaklarım da kapandı. Sabah 7'de menemen var.", ikramSoz = "Dur, limonatanın bir bardağı benden. Arkandan gelenlere söyleme.", rutbe = "Adın çıktı, {0} diyorlar. Bundan sonra sana yüzde {1} indirim.", veda = "Afiyet olsun, tabağı yalama.",
                ikram = U("Limonata", "", 0, 0, 24, 2, "bardak", 0xf3e27a), l = new[] {
                U("Menemen", "Soğanlı mı diye sorma, kavga çıkıyor.", 75, 58, 6, 0, "tava"), U("Tombik tost", "Kaşarı bir metre uzuyor, hesabı uzamıyor.", 50, 42, 0, 0, "ekmek"), U("Serpme kahvaltı", "Tek kişilik. Masaya sığmadı, yan masayla akraba oldunuz.", 90, 80, 18, 6, "tava"),
                U("Limonata", "Sevim Abla'nın gizli tarifi: limon.", 25, 2, 40, 2, "bardak", 0xf3e27a), U("Fallı kahve", "Falında yol çıktı. Motorcusun, normal.", 35, 0, 4, 24, "fincan"), U("Islak kek", "Dünden kaldı, bugün daha bilge.", 30, 22, 3, 5, "dilim", 0x4a2a18) },
                selam = new[] { "Hoş geldin. Ben Sevim. Kafeye Tombik adını tosta bakıp koydular, bana değil.", "Otur şöyle {0}. O sandalye sallanmaz, sallanan müşteridir.", "Çay demlendi, dedikodu da. Hangisini önce alırsın?", "Bugün üç kişi \"sonra öderim\" dedi. Dördüncüsü olma {0}.", "Menemene soğan koyuyorum. İtirazı olan karşı kaldırımda yiyor.", "Geçen gün biri hesabı ödeyip teşekkür etti. Hâlâ etkisindeyim.", "Fincanlar akşama yoruluyor. Fal baktıracaksan gündüz gel." },
                dedi = new[] { "Kadir çocukken kumbarasını kaybetmiş. Elli yıldır mahalleyi sallıyor, belki şıngırdar diye.", "Defne'nin bir kedi derdi var. Hilmi'deki mama boşuna durmuyor, benden duymuş olma.", "Fikret, Naim'in favorisini yanlış kesmiş. Adam iki hafta profilden gezdi.", "Zabıta Şaban düdüğü evde de çalıyormuş. Hanımı ona ceza yazmış.", "Baykuşlar gece toplanıyor, sabah işe geç kalıyor. Hepsi babasının yanında çalışıyor.", "Ramazan benim tosta \"sessiz\" demiş. Dönerine \"başı dönmüş\" dedim, ödeştik." } } },
            { "doner", new Tezgah { ad = "Döner Durmaz", kisi = "ramazan", ikon = Ikon.ye, ozet = "Döner, çorba, ayran", ac = 11, kap = 2, hitap = "koçum", kapali = "Döner durdu {0}, dinleniyor. Sabah 11'de yine döner.", ikramSoz = "Bu ayran benden. Köpüğü bıyık yaparsa fotoğrafını isterim.", rutbe = "Seni {0} diye anlatıyorlar. Adı olanın indirimi olur: yüzde {1}.", veda = "Afiyet olsun, ekmeğe iyi davran.",
                ikram = U("Ayran", "", 0, 2, 22, 0, "bardak", AYRAN), l = new[] {
                U("Yarım ekmek döner", "Turşusu kenarda durur, söze karışmaz.", 65, 52, 0, 0, "ekmek"), U("Tombik ekmek döner", "İki elle tutulur. Üçüncü el lazım oluyor.", 90, 74, 0, 4, "ekmek"), U("Mercimek çorbası", "Limonu sık, derdini anlat, kaşığı bırakma.", 35, 28, 16, 3, "kase", 0xd9902f),
                U("Ayran", "Köpüğü bıyık yapar, bıyığı olana ikinci kat.", 15, 4, 28, 0, "bardak", AYRAN), U("Acı biber turşusu", "Bir ısırık cesaret, kalanı pişmanlık.", 10, 5, -6, 14, "uzun", 0x4f8a2f) },
                selam = new[] { "Ben Ramazan. Bu döner yirmi iki yıldır dönüyor, bir kere başı dönmedi.", "Yarım ekmek mi, tombik mi? Ortasını soran ayran içiyor.", "Yağmurda müşteri gelir, güneşte müşteri gelir. Hava bahane {0}.", "\"Acısı yok\" dediğime bakma. Geçen müşteri üç dil konuşmaya başladı.", "Elektrik kesilince döneri elimizle çeviriyoruz. O gün kollar şampiyon.", "Bıçağı biledim. Öyle ince kesiyor ki lokmayı müşteri arıyor {0}." },
                dedi = new[] { "Kırmızı Kasklılar kaskı yerken de çıkarmıyor. Dürümü siperlikten uzatıyoruz.", "Şaban Amirim hesabı ödedi, fiş istedi. Fişe de tutanak tuttu.", "Kadir borç defteriyle uyuyormuş. Horlayan defter diyenler var.", "Dursun'un güvercini dönere kondu. Kızmadım, zevki varmış.", "Sevim Abla herkesin falına bakar, kendininkini Naim'e okutur. Torpil olmasın diye." } } },
            { "manav", new Tezgah { ad = "Manav Naim", kisi = "naim", ikon = Ikon.dukkan, ozet = "Meyve, nar suyu, çiçek", ac = 7, kap = 21, hitap = "yeğenim", kapali = "Karpuzları yatırdım, üstlerini örttüm {0}. Sabah 7'de uyanırlar.", ikramSoz = "Al şu elmayı, benden. Kurdu çıkarsa o da benden.", rutbe = "Mahallede sana {0} diyorlar. Seçmeyi bilen seçileni de bilir: yüzde {1} indirim.", veda = "Afiyet olsun. Çekirdeği yutma, içinde ağaç çıkar.",
                ikram = U("Elma", "", 0, 9, 5, 0, "meyve", 0xc8303f), l = new[] {
                U("Elma", "Kurtlusu aynı fiyat, içinde misafir var.", 8, 9, 5, 0, "meyve", 0xc8303f), U("Muz", "Kabuğunu yere atma, motorcular küsüyor.", 12, 14, 0, 4, "muz"), U("Karpuz dilimi", "Naim vurdu, dinledi, \"bu konuşuyor\" dedi.", 20, 7, 30, 0, "karpuz"),
                U("Tuzlu salatalık", "Soyuldu, tuzlandı, hâlâ serinkanlı.", 10, 5, 18, 0, "uzun", 0x7fae4a), U("Nar suyu", "Sıkarken Naim'in önlüğü de içti.", 35, 2, 36, 8, "bardak", 0xb01c3a), new Urun { ad = "Bir demet çiçek", alt = "Papatya ağırlıklı. Seviyor, sevmiyor, Naim sayıyor.", f = 80, ozel = "cicek" } },
                selam = new[] { "Ben Naim. Burada her şey seçme. Seçen de benim, karışma.", "Karpuza öyle vurma, kapı mı bu? Açarsa ne diyeceksin?", "Domatesin bugün kalbi kırık. Nazik tut {0}.", "Marulla dertleşiyordum. Cevap vermedi ama yaprak döktü.", "\"Taze mi?\" diye sorma. Biberler alınıyor, acısını sonra çıkarıyor.", "Terazi iki gram fazla gösteriyor. Ben söyledim, o da biliyor {0}." },
                dedi = new[] { "Gece biri sandıktan muz çalmış. Sabah kabuğunu getirip özür diledi.", "Çatlak Emlak deniz gören daire satıyor. Görmek için dürbünü ayrıca satıyor.", "Kadir yarım limon istedi. Öbür yarısına faiz işletecekmiş.", "Defne papatyaya bakıp geçiyor, \"kimse almıyor\" diyor. Demet burada, ben söylemedim say.", "Selami bana ikinci el terazi sattı. Tarttım, hafif geldi." } } },
            { "midye", new Tezgah { ad = "Kaptan'ın Midyesi", kisi = "midye", ikon = Ikon.ye, ozet = "Midye, şalgam", ac = 12, kap = 4, hitap = "tayfa", kapali = "Midye gündüz uyur {0}, gece gezer. Öğlen 12'den sonra gel.", ikramSoz = "Şu tek midye benden. Sayıya dâhil değil, kalbe dâhil.", rutbe = "Adın limana vurmuş: {0}. Sana yüzde {1} indirim, martıya söyleme.", veda = "Afiyet olsun. Kabuğu denize atma, sahibi arıyor.",
                ikram = U("Midye", "", 0, 6, 0, 0, "midye"), l = new[] {
                U("Onluk midye", "Saymayı bırakan kaybeder.", 45, 32, 0, 0, "midye"), U("Yirmilik midye", "Kaptan \"bu çocukta iş var\" dedi.", 85, 64, 4, 3, "midye"), U("Midye tava ekmek", "Tarator akar, gömlek ağlar.", 60, 48, 0, 0, "ekmek"),
                U("Şalgam", "Acılısı göz açar, kulağı da açar.", 20, 0, 26, 10, "bardak", 0x7a1f3a), U("Limonlu soda", "Geğireceksen denize doğru.", 15, 0, 28, 3, "sise", 0xbfe0c8) },
                selam = new[] { "Kaptan derler bana. Gemim yok, tezgâhım var. O da karaya oturdu.", "Saymayı ben yaparım, sen ye. Şaşırırsam deniz tutmuştur.", "Rüzgâr lodosa döndü, limon ekşidi, sen geldin. Hepsi bağlantılı {0}.", "Midyenin kapalısı yenmez, insanın kapalısı anlaşılmaz.", "Martıya aldırma, ortağım. Kârı o yiyor, zararı ben.", "Bir zamanlar okyanus gördüm {0}. Televizyondaydı ama büyük ekrandı." },
                dedi = new[] { "Dün iskelede adam oltayla telefon tuttu. Çalıyordu, açtı, kendi hanımı.", "Kırmızı Rıza gün batımında duygulanıyor. Vizörü buğulanınca anladık.", "Belediye denize şamandıra koydu. Deniz imzalamadı, geri getirdi.", "Depoların orada gece yarış oluyormuş. Ben duymadım, lastikler anlattı.", "Gün batımında iskeleye iki kişi gidiyor, üç kişi dönüyor. Üçüncüsü kedi." } } },
            { "firin", new Tezgah { ad = "Hamur Akşam Fırını", kisi = "hamdi", ikon = Ikon.alev, ozet = "Simit, poğaça, pide", ac = 0, kap = 0, hitap = "evlat", ikramSoz = "Şu simit ilk tepsiden, benden. İlk tepsi hep uğurludur.", rutbe = "Kuyrukta sana {0} diyorlar. Fırıncı kuyruğa inanır: yüzde {1} indirim.", veda = "Afiyet olsun, kırıntıyı güvercine bırak.",
                ikram = U("Simit", "", 0, 14, 0, 0, "simit"), l = new[] {
                U("Sıcak simit", "Fırından yeni çıktı, dünyayı merak ediyor.", 10, 17, 0, 0, "simit"), U("Peynirli poğaça", "Peyniri ortada toplanmış, toplantı var.", 20, 24, 0, 0, "lokma", 0xd99a45), U("Kıymalı pide", "Hamdi kolunu ölçtü, pideyi ona göre kesti.", 65, 54, 0, 0, "ekmek"),
                U("Gece ayranı", "Uyku yapar, demedi deme.", 15, 4, 30, -4, "bardak", AYRAN), U("Bardak çay", "Hamdi'nin kırk yıllık uyku ilacı. Uyutmuyor.", 10, 0, 14, 9, "cay", CAYR) },
                selam = new[] { "Ben Hamdi. Fırın kırk yıldır sönmedi, ben de kırk yıldır uyumadım.", "Gece ekmeği başkadır {0}. Kimse bakmadan kabarır.", "Sabah kuyruk olur, gece muhabbet. İyi saatte geldin.", "Hamur dinleniyor, ben çalışıyorum. Haksızlığı görüyor musun?", "Fırıncıya dört mevsim kış {0}. Üstüm hep beyaz.", "Simidin ortası neden boş biliyor musun? Umudu oradan geçiriyoruz." },
                dedi = new[] { "Gece üçte eczacı ekmek almaya geldi. Nöbetçiymiş, uykusunda gelmiş.", "Baykuşlar gece poğaça alıyor. Sert çocuklar ama dereotlusunu istemiyorlar.", "Zabıta gece devriyesinde burada ısınıyor. Suç oranı düşük, kilo oranı yüksek.", "Kadir bayat ekmeğe pazarlık yaptı. Ekmek bile utandı.", "Emin çayı eskiden burada demlerdi. Hamur uyuyamayınca ayrıldık." } } } };
        /// O yer şu an açık mı? (bakkal cay kafe doner manav midye firin) Fırın hep açıktır.
        public static bool Acik(string yer) { var t = TEZGAH[yer]; float s = G.k.saat; return t.ac == t.kap || (t.ac < t.kap ? s >= t.ac && s < t.kap : s >= t.ac || s < t.kap); }
        static string Saatler(Tezgah t) => t.ac == t.kap ? "gece gündüz açık" : G.SaatYaz(t.ac) + "–" + G.SaatYaz(t.kap);
        static readonly int[] INDIRIM = { 0, 0, 10, 10, 20, 30 };   // rütbeye göre yüzde
        static int Fiyat(Urun u) => u.ozel != null ? u.f : Mathf.CeilToInt(u.f * (100 - INDIRIM[G.Rutbe(G.k.itibar)]) / 100f);
        static KSayac Say(string ad) { foreach (var q in G.k.yasam.sayac) if (q.ad == ad) return q; var y = new KSayac { ad = ad }; G.k.yasam.sayac.Add(y); return y; }
        /// Sıradaki söz; liste bitince ilkini (tanışma) atlayıp başa döner.
        static string Sira(string ad, string[] l) { var s = Say(ad); int i = s.n < l.Length ? s.n : 1 + (s.n - 1) % (l.Length - 1); s.n++; return l[i]; }
        static string Hitap(Tezgah t) => G.Rutbe(G.k.itibar) >= 4 ? "abi" : t.hitap;
        static WaitForSeconds Bek(float sn) => new WaitForSeconds(G.test ? Mathf.Min(sn, .06f) : sn);
        static void TestSec() { if (G.test && Konusma.testSecim.Count == 0) Konusma.testSecim.Enqueue(0); }   // denemede yanıt verilmemişse ilk seçenek

        // ---- Alışveriş
        static readonly List<Urun> sepet = new List<Urun>(); static Vector3 bek;   // bek: alınmış ama daha yenmemiş (tok, su, uyku)
        /// Yeme içme / alışveriş penceresi. yer: bakkal cay kafe doner manav midye firin. Satıcının konuşmasından "yield return" ile çağrılır; saati, indirimi, yemeyi kendisi halleder.
        public static IEnumerator Alisveris(string yer) => Alis(yer, null);
        static bool Var(Urun u) => u.ozel == "mama" ? G.k.defne.mama : u.ozel == "cicek" && G.k.defne.cicek;
        static bool Dolu(Urun u) => u.ozel == null && !(u.tok > 0 && G.k.tok + bek.x < 99) && !(u.su > 0 && G.k.su + bek.y < 99) && !(u.uyku > 0 && G.k.uyku + bek.z < 99);
        static bool Al(Urun u)
        {
            int f = Fiyat(u); if (Var(u) || Dolu(u) || G.k.para < f) { Ses.Cal("kotu", .6f); return false; } G.Para(-f, u.ad);
            if (u.ozel == "mama") G.k.defne.mama = true; else if (u.ozel == "cicek") G.k.defne.cicek = true; else SepeteKoy(u); return true;
        }
        static void SepeteKoy(Urun u) { sepet.Add(u); bek += new Vector3(u.tok, u.su, u.uyku); G.k.yasam.yemek++; }
        static string Etki(Urun u) { string s = ""; void E(string ad, int n) { if (n != 0) s += (s == "" ? "" : "   ") + "<color=" + (n > 0 ? "#2f7a49" : "#b03024") + ">" + ad + (n > 0 ? " +" : " −") + Mathf.Abs(n) + "</color>"; } E("Tokluk", u.tok); E("Su", u.su); E("Uyku", u.uyku); return s; }
        static void Olcer(Transform r, string ik, float v, float ek)
        {
            Arayuz.Olcu(Arayuz.Simge(r, ik, 18, Arayuz.PET), 20, 20); var b = Arayuz.Panel(r, Arayuz.KAGIT2, 5, "Olcer"); Arayuz.Olcu(b, Arayuz.dikey ? 46 : 84, 12);
            void Dol(float o, Color32 c) { var d = Arayuz.Panel(b.transform, c, 5).rectTransform; d.anchorMin = Vector2.zero; d.anchorMax = new Vector2(Mathf.Clamp01(o), 1); d.offsetMin = d.offsetMax = Vector2.zero; }
            if (ek > 0) Dol((v + ek) / 100, Arayuz.YES); Dol(Mathf.Max(.08f, v / 100), v < 25 ? Arayuz.KIR : Arayuz.PET2);
        }
        static IEnumerator Alis(string yer, Urun ikram)
        {
            var t = TEZGAH[yer]; if (!Acik(yer)) { yield return Kapali(t); yield break; }
            sepet.Clear(); bek = Vector3.zero; int ind = INDIRIM[G.Rutbe(G.k.itibar)]; var p = Arayuz.PencereAc(t.ad); Action ciz = null;
            ciz = () =>
            {
                p.Bosalt(); var ust = Arayuz.Kutu(p.ic, "Durum"); Arayuz.Yatay(ust, 7, 0, 2); Olcer(ust, Ikon.ye, G.k.tok, bek.x); Olcer(ust, Ikon.su, G.k.su, bek.y); Olcer(ust, Ikon.uyku, G.k.uyku, bek.z);
                Arayuz.Olcu(Arayuz.Metin(ust, G.Tl(G.k.para), 19, Arayuz.MUR, Arayuz.kalin, TextAnchor.MiddleRight), -1, -1, 1); if (ind > 0) Arayuz.Metin(p.ic, G.RUTBE[G.Rutbe(G.k.itibar)].ad + " indirimi: yüzde " + ind, 15, Arayuz.CAY2, Arayuz.kalin);
                var l = new List<Satir>(); for (int i = 0; i < t.l.Length; i++)
                {
                    var u = t.l[i]; int f = Fiyat(u), kac = 0; foreach (var q in sepet) if (q == u) kac++; bool v = Var(u), d = Dolu(u); string alt = u.alt + (u.ozel != null ? "" : "\n" + Etki(u)); if (!v && !d && G.k.para < f) alt += "\n<color=#b03024>" + G.Tl(f - G.k.para) + " eksik</color>";
                    l.Add(new Satir { ikon = Arayuz.dikey ? null : u.ozel == "mama" ? Ikon.pati : u.ozel == "cicek" ? Ikon.cicek : u.el == "cay" || u.el == "fincan" ? Ikon.cay : u.Icecek ? Ikon.bardak : Ikon.ye, ad = (Girdi.mobil ? "" : i + 1 + ". ") + u.ad + (kac > 0 ? "  ×" + kac : ""), alt = alt, dugme = v ? "Çantanda" : d ? "Doydun" : G.Tl(f), kapali = v || d || G.k.para < f, fn = () => { Al(u); ciz(); } });
                }
                Arayuz.Liste(p.ic, l); if (sepet.Count > 0) Arayuz.Dugme(p.ic, sepet.Count > 1 ? "Hepsini ye, iç" : sepet[0].Icecek ? "İç" : "Ye", p.Kapat); p.Yenile();
            };
            ciz(); p.rakam = n => { if (n <= t.l.Length) { Al(t.l[n - 1]); ciz(); } }; p.tus = q => { if (q == Tus.Geri) return false; p.Kapat(); return true; };
            while (p.acik)
            {
                if (Konusma.testSecim.Count > 0) { int q = Konusma.testSecim.Dequeue(); if (q >= t.l.Length) p.Kapat(); else { Debug.Log("[alış] " + t.l[q].ad + (Al(t.l[q]) ? " alındı" : " kapalı")); ciz(); } } else if (G.test) p.Kapat();
                yield return null;
            }
            if (ikram != null) SepeteKoy(ikram); if (sepet.Count == 0) yield break; yield return Tuket(yer); var k = Kisiler.Al(t.kisi); if (k != null) Konusma.Balon(() => k.Yer, t.veda, 2.6f);
        }
        static IEnumerator Kapali(Tezgah t) { TestSec(); yield return Konusma.Konus(Kisiler.Al(t.kisi), string.Format(t.kapali, Hitap(t)), "Gece açık yer yok mu? (Yol göster)", "İyi geceler."); if (Konusma.secim == 0) Rehber.Git("firin"); }

        /// Sepettekileri gerçekten yer/içer: el ağza gider, lokma küçülür, çubuklar her lokmada artar. E: hızlı bitir.
        static IEnumerator Tuket(string yer)
        {
            bool es = G.kilit, yedi = false; G.kilit = true; float a = Oyuncu.yon, d = Arayuz.dikey ? 2.9f : 2.15f; Vector3 o = Oyuncu.Yer, f = new Vector3(Mathf.Sin(a), 0, Mathf.Cos(a)), s = new Vector3(f.z, 0, -f.x);
            KameraKur(o + f * (d * .82f) + s * (d * .57f) + Vector3.up * 1.6f, o + Vector3.up * 1.36f); int top = 0; for (int i = 0; i < sepet.Count; i++) top += i == 0 ? 3 : 2; Vector3 pay = bek / top; bool hizli = false; float sn = G.test ? .05f : .56f;
            for (int q = 0; q < sepet.Count; q++)
            {
                var u = sepet[q]; yedi |= u.tok >= 5; bool kasik = u.el == "kase" || u.el == "tava"; elde.Ag = ElAg(kasik ? "kasik" : u.el, u.renk); sol.Ag = kasik ? ElAg(u.el, u.renk) : null; eldeVar = true; kolPoz = kasik ? KolPoz.Kase : u.Icecek ? KolPoz.Ic : KolPoz.Ye; kolHedef = 1; kolSn = 0; int n = q == 0 ? 3 : 2;
                for (int i = 0; i < n; i++)
                {
                    bool oldu = false; for (float t = 0; t < sn && !hizli; t += Time.deltaTime)
                    {
                        agiz = Mathf.Sin(Mathf.PI * Mathf.Clamp01(t / sn)); hizli = Girdi.Bas(Tus.Etk) || Girdi.Bas(Tus.Onay); if (!oldu && t > sn * .42f) { oldu = true; Lokma(u, pay); lokma = 1 - (i + 1f) / (n + .6f); }
                        yield return null;
                    }
                    if (!oldu && !hizli) Lokma(u, pay);
                }
                lokma = 1;
            }
            var kal = bek; bek = Vector3.zero; Ye(kal.x, kal.y, kal.z); sepet.Clear(); agiz = 0; kolHedef = 0; eldeVar = false; yield return Bek(.22f); G.kilit = es; if (!es) Kamera.SahneBit();
            Konusma.Balon(() => Oyuncu.Yer, G.Sec("Oh be.", "Ellerine sağlık.", "Dünya düzeldi.", "Tam yerine geldi."), 1.8f); Olay.Yay(yedi ? "yedi" : "icti", yer);
        }
        static void Lokma(Urun u, Vector3 pay)
        {
            if (bek != Vector3.zero) { bek -= pay; Ye(pay.x, pay.y, pay.z); } Ses.Cal(u.Icecek ? "su" : "ye", .8f, null); Vector3 a = Oyuncu.n.t.TransformPoint(new Vector3(0, 1.52f, .2f)); Color32 c = u.Icecek ? new Color32(210, 235, 240, 255) : new Color32(214, 160, 88, 255);
            for (int i = 0; i < 5; i++) Oyun.parca.Ekle(a, Oyuncu.n.t.forward * G.Ras(.1f, .5f) + new Vector3(G.Ras(-.4f, .4f), G.Ras(.1f, .7f), G.Ras(-.4f, .4f)), .55f, .014f, .008f, c, .95f, 4.5f);
        }

        // ---- Esnaf muhabbeti: her gelişte başka söz, dedikodu, rütbeye göre ikram ve indirim
        static IEnumerator Sohbet(string yer)
        {
            var t = TEZGAH[yer]; var k = Kisiler.Al(t.kisi); if (!Acik(yer)) { yield return Kapali(t); yield break; }
            int r = G.Rutbe(G.k.itibar), n = 0; var l = new List<string> { string.Format(Sira(t.kisi + "-selam", t.selam), Hitap(t)) }; var bil = Say(t.kisi + "-indirim"); if (INDIRIM[r] > bil.n) { bil.n = INDIRIM[r]; l.Add(string.Format(t.rutbe, G.RUTBE[r].ad, INDIRIM[r])); }
            bool ikram = r >= 1 && G.Soguk("ikram-" + t.kisi) <= 0; if (ikram) { G.Sogut("ikram-" + t.kisi, 20); l.Add(t.ikramSoz); }
            while (true)
            {
                yield return Konusma.Konus(k, l.ToArray(), "Ne var, ne alayım?", new Secenek(n == 0 ? "Mahallede ne konuşuluyor?" : "Başka?", null, n >= 3), "Sonra uğrarım."); int c = Konusma.secim;
                if (c == 1) { n++; l.Clear(); l.Add(Dedikodu(t)); if (n >= 3) l.Add("Bu kadar. Kalanını kimseden duymadım, uydurmam lazım."); continue; }
                if (c == 0) yield return Alis(yer, ikram ? t.ikram : null); else if (ikram) { sepet.Clear(); bek = Vector3.zero; SepeteKoy(t.ikram); yield return Tuket(yer); } yield break;
            }
        }
        static string Dedikodu(Tezgah t)
        {
            var d = Say(t.kisi + "-gun"); if (d.n != G.k.gun)
            {   // günün lafı: oyuncunun kendi hâli
                d.n = G.k.gun; if (Borc.Gecikti) return "Kadir bugün iki kere senin adını söyledi. İkincisinde kalemin ucu kırıldı."; if (!Borc.Bitti && Borc.KalanGun == 0) return "Kadir sabahtan beri kumbarayı sallıyor. Taksit günün bugün galiba.";
                if (Zabita.Yildiz >= 1) return "Zabıta birini arıyor. Tarif sana benziyor ama biraz daha yakışıklı."; if (G.k.yasam.bayilma > 0 && t.kisi != "midye" && !G.Isaret("laf-" + t.kisi)) { G.IsaretKoy("laf-" + t.kisi); return "Sokakta bayılmışsın diyorlar. Kolonyayı herkes kendi döktü sanıyor."; }
            }
            return Sira(t.kisi + "-dedi", t.dedi);
        }

        // ---- Çeşme
        static string CesmeYazi() => G.isAdi == null || G.isAdi == "taksi" ? "Çeşmeden su iç" : null;
        static IEnumerator Cesme(float a)
        {
            Vector3 b = Oyuncu.Yer, h = new Vector3(CESME_X + Mathf.Sin(a) * 2.44f, 0, CESME_Z + Mathf.Cos(a) * 2.44f), s = new Vector3(Mathf.Cos(a), 0, -Mathf.Sin(a)); G.kilit = true; Oyuncu.hedefYon = a + Mathf.PI;
            for (float t = 0; t < .28f; t += Time.deltaTime) { Oyuncu.x = Mathf.Lerp(b.x, h.x, t / .28f); Oyuncu.z = Mathf.Lerp(b.z, h.z, t / .28f); yield return null; }
            var o = Oyuncu.Yer; float d = Arayuz.dikey ? 4.2f : 2.7f; KameraKur(o + s * d + new Vector3(Mathf.Sin(a), 0, Mathf.Cos(a)) * .5f + Vector3.up * 1.5f, o + Vector3.up * .95f - new Vector3(Mathf.Sin(a), 0, Mathf.Cos(a)) * .35f); Oyuncu.ozel = Poz.Ic; yield return Bek(.4f); float ilk = G.k.su;
            for (int i = 1; i <= 4; i++) { Ses.Cal("su"); G.k.su = Mathf.Max(G.k.su, ilk + (100 - ilk) * i / 4f); var e = Oyuncu.n.t.TransformPoint(new Vector3(0, .85f, .75f)); for (int q = 0; q < 6; q++) Oyun.parca.Ekle(e, new Vector3(G.Ras(-.7f, .7f), G.Ras(.4f, 1.3f), G.Ras(-.7f, .7f)), .6f, .02f, .012f, new Color32(190, 230, 240, 255), .9f, 6); yield return Bek(.42f); }
            Oyuncu.ozel = null; yield return Bek(.25f); G.kilit = false; Oyuncu.hedefYon = null; Kamera.SahneBit(); Arayuz.KisaMesaj(ilk > 95 ? "Miden göle döndü, balık bekliyor." : Sira("cesme", CESME_SOZ)); Olay.Yay("icti", "cesme");
        }
        static readonly string[] CESME_SOZ = { "Buz gibi. Belediyenin en temiz işi bu.", "Kana kana içtin. Bir güvercin kınadı.", "Suyun tadı çocukluk, soğuğu sinüzit.", "Çeşmenin üstünde \"hayrat\" yazıyor. Hayret ettin.", "Suyu içtin, gömleğin de içti." };

        // ---- Uyku
        static readonly string[] BANK_SOZ = { "Bank sert, gökyüzü yumuşak. Ne kadar uzanacaksın?", "Tahtanın biri eksik, gerisini hayal gücün tamamlar. Ne kadar uyursun?", "Manzarası beş yıldızlı, yatağı yarım. Ne kadar kalacaksın?" }, EV_SOZ = { "Yatağın seni çağırıyor. Yayları da arkadan gıcırdıyor.", "Yastık serin tarafını sana ayırmış. Ne kadar uyursun?", "Yorgan kısa ama niyeti uzun. Ne kadar uyursun?" },
            KESTIRME = { "Yüzünde bankın çizgisi çıkmış. Çizgili sana yakıştı.", "Martı bağırınca uyandın. Sana değil, simide bağırıyormuş.", "Rüyanda da borcun vardı. Orada taksit yoktu, peşindi.", "Beş dakika sandın, bir saat olmuş. Zaman da kestirmiş." }, EV_SABAH = { "Mis gibi uyudun. Yastık bile memnun.", "Rüyanda motorun konuştu. Zam istiyor.", "Horoz öttü, bakıştınız, beş dakika daha anlaştınız.", "Damın akan yeri bu gece tatildeydi.", "Yorganla pazarlık ettin. Kaybettin, kalktın." },
            SAKA = { "teyze", "kedi", "zabita", "guvercin", "para", "boyun", "battaniye", "ruya" };
        static (Vector3 yer, float yon)? evYatak; static Vector3 bankYer, bankOn, bankSag; static string sakaSoz; static bool uyudu;
        /// Evdeki yatağın yeri: ust yatağın üstünde kalçanın geleceği nokta, yon ayakların baktığı açı. Uyu(true) karakteri buraya yatırır.
        public static void YatakYeri(Vector3 ust, float yon) => evYatak = (ust, yon);
        /// Uyku sahnesi. ev: yatakta (daha iyi dinlendirir). Süreyi sorar, saati ekranda akıtır, "uyudu" yayar.
        public static IEnumerator Uyu(bool ev) => Uyku(ev, ev && evYatak.HasValue ? evYatak.Value.yer : Oyuncu.Yer, ev && evYatak.HasValue ? evYatak.Value.yon : Oyuncu.yon);
        static IEnumerator Uyku(bool ev, Vector3 yer, float yon)
        {
            var k = G.k; bool gece = k.saat >= 19 || k.saat < 5.5f, tok = k.uyku > 80; float sabah = k.saat < 5.5f ? 7 - k.saat : 31 - k.saat; uyudu = false; TestSec();
            yield return Konusma.Anlat(ev ? "Yatak" : "Bank", ev ? Sira("uyku-ev", EV_SOZ) : Sira("uyku-bank", BANK_SOZ), new Secenek("Bir saat kestir", "1 saat"), new Secenek("Dört saat uyu", tok ? "uykun yok" : "4 saat", tok), new Secenek("Sabaha kadar uyu", gece ? "07:00" : "akşamı bekle", !gece), "Vazgeç");
            int c = Konusma.secim; if (c < 0 || c > 2) yield break; float s = c == 0 ? 1 : c == 1 ? 4 : sabah; bool uzun = s > 3, es = G.kilit; string saka = ev || !uzun ? null : SAKA[Say("saka").n++ % SAKA.Length];
            G.kilit = uyudu = true; Yatir(yer, yon); yield return ZamanAk(saka == "teyze" ? s * .85f : saka == "zabita" ? s * .6f : s, ev);
            if (saka != null) yield return Saka(saka); else sakaSoz = ev ? Sira("sabah", EV_SABAH) : Sira("kestirme", KESTIRME);
            Kaldir(); G.kilit = es; G.k.yasam.uyku++; float h = G.k.saat; Olay.Yay("uyudu", ev); G.Bildir((h >= 5 && h < 11 ? "Günaydın" : "Uyandın") + ", saat " + G.SaatYaz(h), sakaSoz, h >= 6 && h < 19 ? Ikon.gunes : Ikon.uyku);
        }
        /// Saati ekranda akıtır: gök döner, büyük saat yazar, ihtiyaçlar işler. E: hızlandır.
        static IEnumerator ZamanAk(float saat, bool ev)
        {
            float sn = G.test ? .2f : 1.7f + Mathf.Sqrt(saat) * 1.15f, t = 0, gid = 0, ses = .25f; int yazili = -1; G.mesgul++; var p = Arayuz.Panel(Arayuz.ekranKok, Arayuz.H(0x07131c, .16f), 0, "Uyku"); Arayuz.Doldur(p.rectTransform); p.raycastTarget = true; var g = p.gameObject.AddComponent<CanvasGroup>();
            var r = Arayuz.Kutu(p.transform, "Saat"); Arayuz.Yer(r, .5f, 1, 0, Arayuz.kisa ? -26 : -64, 320, 110); Arayuz.Dikey(r, 0, 0, 0, TextAnchor.UpperCenter); var m = Arayuz.Golge(Arayuz.Metin(r, "", Arayuz.dikey || Arayuz.kisa ? 50 : 60, Arayuz.KREM, Arayuz.baslik, TextAnchor.MiddleCenter), 3); Arayuz.Golge(Arayuz.Metin(r, ev ? "Evinde uyuyorsun" : "Bankta uyuyorsun", 17, Arayuz.KREM, Arayuz.kalin, TextAnchor.MiddleCenter), 2);
            while (t < sn)
            {
                float dt = Time.deltaTime; t += Girdi.Bas(Tus.Etk) || Girdi.Bas(Tus.Onay) ? sn * .4f : dt; g.alpha = Mathf.Min(1, Mathf.Min(t * 3, (sn - t) * 4 + .1f)); float o = Yum(0, 1, t / sn) * saat, d = Mathf.Max(0, o - gid); gid = o; ZamanGec(d); Dinlen(d, ev);
                int y = (int)(G.k.saat * 12); if (y != yazili) { yazili = y; m.text = G.SaatYaz(G.k.saat); } ses -= dt; if (ses <= 0) { ses = 1.25f; Ses.Cal("horla", .7f); Konusma.Balon(() => Oyuncu.n.t.TransformPoint(new Vector3(0, -1.3f, -.75f)), G.Sec("Zzz", "Zzzz...", "Horrr"), 1.1f); } yield return null;
            }
            UnityEngine.Object.Destroy(p.gameObject); G.mesgul--;
        }
        /// Uyurken geçen saatin etkisi: bank en çok 86'ya, yatak 100'e kadar dinlendirir; aç uyanılır ama bayılınmaz.
        static void Dinlen(float saat, bool ev) { var k = G.k; float tav = ev ? 100 : 86; if (k.uyku < tav) k.uyku = Mathf.Min(tav, k.uyku + saat * (ev ? 14 : 10)); k.tok = Mathf.Max(Mathf.Min(k.tok, 5), k.tok - saat * 1.2f); k.su = Mathf.Max(Mathf.Min(k.su, 5), k.su - saat * 1.4f); }
        static string BankYazi() => G.isAdi != null || Zabita.Yildiz >= 1 ? null : "Banka uzan";
        static IEnumerator Bank(Vector3 b)
        {
            foreach (var y in Yayalar.hepsi) if (y.acik && Hip(y.x - b.x, y.z - b.y) < .95f) { Arayuz.KisaMesaj("Bank dolu. Sıra da yok, terbiye var."); yield break; }
            float a = b.z, d = Arayuz.dikey ? 5.6f : 3.2f; bankYer = new Vector3(b.x, Zemin(b.x, b.y), b.y); bankOn = new Vector3(Mathf.Sin(a), 0, Mathf.Cos(a)); bankSag = new Vector3(bankOn.z, 0, -bankOn.x); G.kilit = true; Oyuncu.hedefYon = a + Mathf.PI; Kamera.Isinla();
            KameraKur(bankYer + bankOn * d - bankSag * (d * .28f) + Vector3.up * 1.15f, bankYer + Vector3.up * 1.05f); yield return Uyku(false, bankYer + Vector3.up * .45f, a + Mathf.PI / 2);
            G.kilit = false; Oyuncu.hedefYon = null; Kamera.SahneBit(); Yolla(); if (uyudu) { Oyuncu.Isinla(b.x + bankOn.x * .9f, b.y + bankOn.z * .9f, a); G.Kaydet(); }
        }
        /// Uyandırma şakası: teyze börek getirir, kedi göğsünde uyur, zabıta form ister…
        static IEnumerator Saka(string ne)
        {
            TestSec(); float ba = Mathf.Atan2(-bankOn.x, -bankOn.z); Vector3 ya = bankYer + bankOn * 1.05f - bankSag * .35f; switch (ne)
            {
                case "teyze":
                    yield return Konusma.Konus(Gecici("Hacer Teyze", new Gorunus { ten = 0xe9b48e, sac = 0x8b8580, sapka = "esarp", sapkaRenk = 0x3f7f8c, ruj = 0xb0434d, ust = 0x7a4f8f, tip = "kazak", elbise = true, kilo = 1.25f }, ya.x, ya.z, ba, Poz.Ic), "Kalk evladım, üşüteceksin! Al şu böreği. Annen görse beni suçlar.", "Allah razı olsun teyzem.", "Beş dakika daha...");
                    if (Konusma.secim == 0) { Ye(22, 0, 0); Ses.Cal("ye"); sakaSoz = "Börek sıcaktı, öğüt daha sıcaktı."; } else { Ye(0, 0, 4); sakaSoz = "Teyze gitti, börek de gitti."; } break;
                case "kedi":
                    kedi.Acik = true; kediOmur = 1e6f; Ses.Cal("miyav"); yield return Konusma.Anlat("Bank", "Göğsünde bir kedi uyuyor. Kira ödemiyor.", new Secenek("Kıpırdama, uyusun", "1 saat"), "Nazikçe kaldır");
                    if (Konusma.secim == 0) { yield return ZamanAk(1, false); G.Itibar(2, "Kedi hatırı"); sakaSoz = "Kedi bir saat daha uyudu. Sen de mecburen."; } else { Ses.Cal("miyav"); sakaSoz = "Kedi öyle bir baktı ki özür diledin."; } break;
                case "zabita":
                    var z = Gecici("Zabıta Memuru", Insan.Zabita(1), ya.x, ya.z, ba, Poz.Bekle); Ses.Cal("duduk"); yield return Konusma.Konus(z, "Hemşerim, bank oturmak içindir. Yatmak için form dolduracaktın.", "Oturuyordum amirim, bank devrildi.", new Secenek("Cezası neyse öderim", "30 TL", G.k.para < 30));
                    if (Konusma.secim == 0) { yield return Konusma.Konus(z, "Bunu tutanağa yazsam kimse inanmaz. Hadi kalk, ben görmedim."); sakaSoz = "Memur güldüğünü tutanağa yazmadı."; } else { G.Para(-30, "Bank işgaliyesi"); G.Itibar(1, "Dürüstlük"); sakaSoz = "Dürüstlük 30 lira tuttu, makbuzu var."; } break;
                case "guvercin": Ses.Cal("kanat"); for (int i = 0; i < 14; i++) Oyun.parca.Ekle(bankYer + new Vector3(G.Ras(-.8f, .8f), .8f, G.Ras(-.4f, .4f)), new Vector3(G.Ras(-1, 1), G.Ras(.6f, 2), G.Ras(-1, 1)), 1.6f, .05f, .03f, new Color32(225, 225, 230, 255), .9f, .8f); sakaSoz = "Güvercinler üstünde toplantı yapmış. Karar: sen iyi bir banksın."; break;
                case "para": if (G.k.para >= 20) { G.Para(-20, "Bankın yediği"); sakaSoz = "Cebinden 20 lira kaymış, bank yemiş. Çatlağından sesi geliyor."; } else sakaSoz = "Bank cebini yokladı, bir şey bulamadı. Yastık uzattı."; break;
                case "boyun": G.k.yasam.boyun = G.Simdi + 3; Ses.Cal("kotu"); sakaSoz = "Boynun tutuldu. Üç saat boyunca hayata eğik bakacaksın."; break;
                case "battaniye": Ye(0, 0, 6); sakaSoz = "Biri üstüne battaniye örtmüş. Köşesinde \"geri getir\" yazıyor."; break;
                default: sakaSoz = "Rüyanda Kadir kumbarayı salladı, içinden sen düştün."; break;
            }
        }

        // ---- Bayılma: çay ocağının önünde kolonyayla ayılır
        static readonly string[] NEDEN = { "Açlıktan bayıldın", "Susuzluktan bayıldın", "Uykusuzluktan bayıldın" }, NASIHAT = { "Aç karnına kahramanlık olmaz. Bir simit ye, sonra yine kahraman ol.", "Çeşme parkın ortasında bedava akıyor. O bile senden fazla su görüyor.", "İnsan dediğin gece uyur. Bak, sokak lambası bile gündüz uyuyor." },
            AYILT = { "Açtın gözünü! Kolonya bitti, limon sıktık. Limon kokuyorsan ondan.", "Yine mi? Sana bir sandalye ayırdım, bari oturarak bayıl.", "Bu sefer sırayla tokatladık, mahalle rahatladı.", "Kolonyayı artık toptan alıyorum. Ortak olur musun?" }, PERDE = { "Mahalleli koştu: kolonya, soğan, bol nasihat.", "Mahalleli alıştı, kolonyayı hazır tutuyor.", "Mahalleli seni taşırken nöbet listesi yaptı." };
        static IEnumerator Bayil(int i)
        {
            bayiliyor = G.kilit = true; bool motorda = Oyuncu.mod == Mod.Motor; int kac = G.k.yasam.bayilma++; if (G.isAdi != null) Isler.Iptal("Bayılınca iş de bayıldı."); Oyuncu.Dus(Oyuncu.vx, Oyuncu.vz, "bayildi"); Ses.Cal("kotu"); yield return Bek(1.1f); const float X = -7.2f, Z = 5.5f;
            yield return Arayuz.Perde(NEDEN[i], PERDE[kac % PERDE.Length], 2.2f, () =>
            {
                ZamanGec(2); var k = G.k; k.tok = Mathf.Max(k.tok, 35); k.su = Mathf.Max(k.su, 40); k.uyku = Mathf.Max(k.uyku, 35); Oyuncu.Isinla(X, Z, 0); if (motorda && Motor.Var) Motor.Getir(-13, 6.9f, Mathf.PI / 2); Yatir(Oyuncu.Yer, Mathf.PI / 2);
                Gecici("Mahalleli", Insan.Mahalleli(new Zar(7), 0), -8.85f, 6.35f, 2.2f, Poz.Ic); Gecici("Mahalleli", Insan.Mahalleli(new Zar(21), 1), -6.1f, 6.7f, 3.6f, Poz.Ic); float d = Arayuz.dikey ? 1.35f : 1; KameraKur(new Vector3(X + 3.9f * d, Oyuncu.y + 1.75f, Z + .75f), new Vector3(X - .6f, Oyuncu.y + .75f, Z - .3f)); Olay.Yay("bayildi");
            });
            yield return Konusma.Konus(Kisiler.Al("cemal"), new[] { AYILT[kac % AYILT.Length], NASIHAT[i] }); int uc = Mathf.Min(G.k.para, kac == 0 ? 25 : 40); if (uc > 0) G.Para(-uc, "Kolonya parası"); else Arayuz.KisaMesaj("Kolonya parası sonraya kaldı.");
            Kaldir(); Oyuncu.ozel = Poz.Sersem; yield return Bek(1); Oyuncu.ozel = null; G.kilit = bayiliyor = false; Kamera.SahneBit(); Yolla(); G.Kaydet();
        }

        // ---- Görüntü: kollar, eldeki yiyecek, yatış, geçici kişiler. Rehber.Adim karenin sonunda çağırır (Oyuncu.Adim'den sonra).
        enum KolPoz { Ye, Ic, Kase, Esne, Karin, Yat }
        static KolPoz kolPoz; static float kolW, kolHedef, kolSn, agiz, lokma = 1, kediOmur, kediFaz; static bool eldeVar, yatiyor; static Vector3 yatYer; static float yatYon; static Nesne elde, sol, kedi;
        sealed class Gec { public Kisi k; public float omur = -1; } static readonly List<Gec> gecici = new List<Gec>();
        static Vector3 oSag, oSol, dSag, dSol, boyunP;   // eklem yerleri (omuz, dirsek, boyun)
        static void Eklemler()
        {
            var a = new Vector3[Insan.KEMIK]; var m = new Matrix4x4[16]; var kok = new Vector3(0, .88f, 0); Vector3 P(int i) { var q = m[i].MultiplyPoint3x4(Vector3.zero); return new Vector3(q.x / 2, q.y / 2, 0); }
            a[Insan.KOLL].z = a[Insan.KOLR].z = a[Insan.KAFA].z = Mathf.PI; Insan.Matrisler(a, kok, m); oSag = P(Insan.KOLL); oSol = P(Insan.KOLR); boyunP = P(Insan.KAFA); a[Insan.KOLL] = a[Insan.KOLR] = a[Insan.KAFA] = default; a[Insan.ONL].z = a[Insan.ONR].z = Mathf.PI; Insan.Matrisler(a, kok, m); dSag = P(Insan.ONL); dSol = P(Insan.ONR);
        }
        static Quaternion Q(float x, float y, float z) => Quaternion.AngleAxis(x * Mathf.Rad2Deg, Vector3.right) * Quaternion.AngleAxis(y * Mathf.Rad2Deg, Vector3.up) * Quaternion.AngleAxis(z * Mathf.Rad2Deg, Vector3.forward);
        static void Kemik(Matrix4x4[] m, int ust, int k, Vector3 p, Quaternion h, float w) { var q = Quaternion.Slerp((m[ust].inverse * m[k]).rotation, h, w); m[k] = m[ust] * Matrix4x4.TRS(p, q, Vector3.one) * Matrix4x4.Translate(-p); }
        internal static void Kol(Matrix4x4[] m, bool sag, Vector3 ust, Vector3 on, float w)
        {
            float s = sag ? 1 : -1; int u = sag ? Insan.KOLL : Insan.KOLR, a = sag ? Insan.ONL : Insan.ONR; var on0 = (m[u].inverse * m[a]).rotation; Kemik(m, Insan.GOVDE, u, sag ? oSag : oSol, Q(ust.x, ust.y * s, ust.z * s), w); Vector3 p = sag ? dSag : dSol; m[a] = m[u] * Matrix4x4.TRS(p, Quaternion.Slerp(on0, Q(on.x, on.y * s, on.z * s), w), Vector3.one) * Matrix4x4.Translate(-p);
        }
        static readonly Vector3 TUT_U = new Vector3(-.75f, 0, -.2f), TUT_O = new Vector3(-1.35f, 0, -.45f), AGIZ_U = new Vector3(-1.32f, 0, -.4f), AGIZ_O = new Vector3(-1.5f, 0, -.5f), KARIN_U = new Vector3(.08f, 0, -.1f), KARIN_O = new Vector3(-1.15f, 0, -.75f), GER_U = new Vector3(-2.75f, 0, .35f), GER_O = new Vector3(-.35f, 0, 0);
        public static void Son(float dt)
        {
            for (int i = gecici.Count - 1; i >= 0; i--)
            {
                var c = gecici[i]; var k = c.k; if (c.omur > 0) { c.omur -= dt; k.x += Mathf.Sin(k.bakYon) * 1.5f * dt; k.z += Mathf.Cos(k.bakYon) * 1.5f * dt; k.y = Zemin(k.x, k.z); if (c.omur <= 0) { UnityEngine.Object.Destroy(k.n.Ag); k.n.Sil(); gecici.RemoveAt(i); continue; } }
                k.s.Uygula(k.konusuyor ? Poz.Konus : k.poz, dt, k.ayar); k.n.Yaz(dt); k.n.Koy(k.x, k.y, k.z, k.bakYon);
            }
            if (kolSn > 0 && (kolSn -= dt) <= 0) kolHedef = 0; kolW = Mathf.MoveTowards(kolW, kolHedef, dt * 5.5f); bool egri = !yatiyor && Oyuncu.mod == Mod.Yaya && G.k.yasam.boyun > G.Simdi; var n = Oyuncu.n;
            if (yatiyor) n.t.SetPositionAndRotation(yatYer, Quaternion.Euler(0, yatYon * Mathf.Rad2Deg, 0));
            if (kediOmur > 0) { kediOmur -= dt; kediFaz += dt; if (kediOmur <= 0) kedi.Acik = false; else { if (yatiyor) kedi.t.SetPositionAndRotation(n.t.TransformPoint(new Vector3(0, .27f, -.3f)), n.t.rotation * Quaternion.Euler(0, 180, 0)); Arac.KediKemik(kedi.m, kediFaz, 0, true, Mathf.Sin(kediFaz * .7f) * .4f); kedi.Yaz(dt); } }
            bool el = eldeVar && kolW > .35f; elde.Acik = el; sol.Acik = el && kolPoz == KolPoz.Kase; if (kolW <= 0 && !egri) return;
            var m = Oyuncu.s.m; float w = Yum(0, 1, kolW), q = Yum(0, 1, agiz); if (egri) Kemik(m, Insan.GOVDE, Insan.KAFA, boyunP, Q(.05f, .15f, .42f), 1);
            if (kolW > 0) switch (kolPoz)
                {
                    case KolPoz.Esne: Kol(m, false, AGIZ_U, AGIZ_O, w); Kol(m, true, GER_U, GER_O, w); Kemik(m, Insan.GOVDE, Insan.KAFA, boyunP, Q(-.38f, 0, .1f), w); break;
                    case KolPoz.Karin: { float o = Mathf.Sin(G.t * 7) * .12f; Kol(m, true, KARIN_U, KARIN_O + new Vector3(o, 0, 0), w); Kol(m, false, KARIN_U, KARIN_O - new Vector3(o, 0, 0), w); Kemik(m, Insan.GOVDE, Insan.KAFA, boyunP, Q(.4f, 0, 0), w); break; }
                    case KolPoz.Yat: Kol(m, true, KARIN_U, KARIN_O, w); Kol(m, false, KARIN_U, KARIN_O, w); break;
                    default: Kol(m, true, Vector3.Lerp(TUT_U, AGIZ_U, q), Vector3.Lerp(TUT_O, AGIZ_O, q), w); if (kolPoz == KolPoz.Kase) Kol(m, false, TUT_U, TUT_O, w); Kemik(m, Insan.GOVDE, Insan.KAFA, boyunP, Q(kolPoz == KolPoz.Ic ? -.34f * q : .16f - .1f * q, 0, 0), w); break;
                }
            n.Yaz(0); if (!el) return; var yon = n.t.rotation; elde.t.SetPositionAndRotation(n.t.TransformPoint(Insan.KemikNokta(m, Insan.ONL, Insan.SAG_EL)), yon * Quaternion.Euler(kolPoz == KolPoz.Ic ? -62 * q : -18 * q, 0, 0)); elde.t.localScale = Vector3.one * (kolPoz == KolPoz.Ye ? Mathf.Lerp(.45f, 1, lokma) : 1); elde.Yaz(dt);
            if (kolPoz == KolPoz.Kase) { sol.t.SetPositionAndRotation(n.t.TransformPoint(Insan.KemikNokta(m, Insan.ONR, Insan.SOL_EL)), yon); sol.Yaz(dt); }
        }
        static readonly Dictionary<string, Mesh> aglar = new Dictionary<string, Mesh>();
        static Mesh ElAg(string t, int c)
        {
            string ad = t + c; if (aglar.TryGetValue(ad, out var g)) return g; var y = new Yapi { kemik = 0 }; Rk r = c; Ay Don(float a, float b, float d) => new Ay { don = new Vector3(a, b, d) };
            switch (t)
            {
                case "simit": for (int i = 0; i < 10; i++) { float a = i * TAU / 10; y.Kutu(Mathf.Sin(a) * .066f, .07f + Mathf.Cos(a) * .066f, .02f, .048f, .038f, .042f, i % 2 == 0 ? 0xb9702a : 0xd0893a, Don(0, 0, -a)); } break;
                case "ekmek": y.Kutu(0, .03f, .05f, .085f, .045f, .22f, 0xd9a35a, new Ay { tx = .92f }); y.Kutu(0, .06f, .05f, .08f, .02f, .215f, 0x8f4f28); y.Kutu(0, .072f, .05f, .095f, .012f, .2f, 0x6a9a3c); y.Kutu(0, .095f, .05f, .085f, .04f, .22f, 0xe0b06a, new Ay { tx = .7f, tz = .92f }); y.Kutu(0, .058f, .115f, .1f, .115f, .11f, 0xf3ead6); break;
                case "bardak": y.Silindir(0, .035f, .02f, .03f, .036f, .1f, 10, r, new Ay { alt = r * .8f }); y.Silindir(0, .094f, .02f, .036f, .038f, .018f, 10, AYRAN, new Ay { ust = r }); break;
                case "cay": y.Silindir(0, -.012f, .02f, .042f, .055f, .012f, 12, 0xf3efe4); y.parlak = .6f; y.Silindir(0, .013f, .02f, .028f, .019f, .038f, 10, r * .8f); y.Silindir(0, .05f, .02f, .019f, .03f, .038f, 10, r, new Ay { ust = r * 1.4f }); y.parlak = 0; break;
                case "fincan": y.Silindir(0, -.012f, .02f, .042f, .055f, .012f, 12, 0xf3efe4); y.Silindir(0, .018f, .02f, .021f, .034f, .045f, 10, 0xf7f5ee, new Ay { ust = 0x3a2012 }); y.Kutu(.042f, .02f, .02f, .016f, .022f, .008f, 0xf7f5ee); break;
                case "sise": y.parlak = .5f; y.Silindir(0, .04f, .02f, .03f, .03f, .14f, 10, r); y.Silindir(0, .125f, .02f, .03f, .013f, .03f, 10, r); y.Silindir(0, .15f, .02f, .014f, .014f, .02f, 8, 0x2f7fc0); y.parlak = 0; break;
                case "kase": y.Silindir(0, .02f, .06f, .045f, .09f, .055f, 12, 0xf3efe4, new Ay { ust = r }); break;
                case "tava": y.Silindir(0, .015f, .06f, .085f, .1f, .035f, 14, 0x3b3f45, new Ay { ust = 0xe0602a }); for (int i = 0; i < 6; i++) y.Kure(Mathf.Sin(i * 2.4f) * .05f, .035f, .06f + Mathf.Cos(i * 2.4f) * .05f, .024f, .008f, .02f, i % 2 == 0 ? 0xfff3c0 : 0xf2b91f, new Ay { s = 6, t = 3 }); break;
                case "kasik": y.Kutu(0, .01f, .01f, .012f, .008f, .12f, 0xc6cace); y.Kure(0, .012f, -.06f, .017f, .008f, .024f, 0xd9dde0, new Ay { s = 7, t = 4 }); break;
                case "midye": y.Kure(0, .018f, 0, .034f, .015f, .055f, 0x1c2230, new Ay { s = 8, t = 4 }); y.Kure(0, .028f, 0, .026f, .014f, .044f, 0xe8902b, new Ay { s = 7, t = 4 }); break;
                case "meyve": y.Kure(0, .04f, .01f, .047f, .044f, .047f, r, new Ay { s = 9, t = 6, alt = r * .75f }); y.Kutu(0, .092f, .01f, .008f, .026f, .008f, 0x5a3a20); break;
                case "muz": y.Kutu(0, .0f, .03f, .034f, .07f, .034f, 0xe8c33a, Don(.5f, 0, 0)); y.Kutu(0, .06f, .05f, .036f, .07f, .036f, 0xf2d34a); y.Kutu(0, .12f, .035f, .03f, .07f, .03f, 0xfff0c0, Don(-.5f, 0, 0)); break;
                case "karpuz": y.Kutu(0, .065f, .03f, .035f, .11f, .19f, 0xe0403a, new Ay { tz = .12f }); y.Kutu(0, .003f, .03f, .04f, .02f, .2f, 0x2f7a3a, new Ay { ust = 0xcfe3a0 }); break;
                case "uzun": y.Silindir(0, .05f, -.01f, .022f, .012f, .16f, 8, r, new Ay { don = new Vector3(-.5f, 0, 0), alt = r * .7f }); break;
                case "dilim": y.Kutu(0, .03f, .02f, .06f, .05f, .12f, r, new Ay { ust = r * 1.5f }); break;
                default: y.Kure(0, .03f, .01f, .055f, .034f, .055f, r, new Ay { s = 9, t = 5, alt = r * .7f }); break;
            }
            return aglar[ad] = y.Ag("El-" + ad);
        }
        static void Yatir(Vector3 yer, float yon) { yatiyor = true; yatYer = yer - Vector3.up * .04f; yatYon = yon; Oyuncu.ozel = Poz.Yat; Oyuncu.ozelAyar = default; kolPoz = KolPoz.Yat; kolHedef = 1; kolSn = 0; eldeVar = false; }
        static void Kaldir() { if (!yatiyor) return; yatiyor = false; Oyuncu.ozel = null; kolHedef = 0; if (kediOmur > 0) { kediOmur = 6; var p = bankYer + bankSag * 1.3f + bankOn * .5f; kedi.Koy(p.x, Zemin(p.x, p.z), p.z, Mathf.Atan2(bankOn.x, bankOn.z)); } }
        static Kisi Gecici(string ad, Gorunus g, float x, float z, float yon, Poz poz) { var k = new Kisi { id = "gecici", ad = ad, x = x, y = Zemin(x, z), z = z, yon = yon, bakYon = yon, s = new Iskelet(), poz = poz }; k.n = new Nesne(ad, Insan.Ag(g), k.s.m); k.n.Koy(x, k.y, z, yon); gecici.Add(new Gec { k = k }); return k; }
        /// Geçici kişiler sırtını dönüp yürür, birkaç saniye sonra silinir.
        static void Yolla() { int i = 0; foreach (var c in gecici) if (c.omur < 0) { c.omur = 6; c.k.poz = Poz.Yuru; c.k.ayar.hiz = 1.5f; c.k.bakYon += i++ % 2 == 0 ? 1.9f : -1.9f; } }
        static void KameraKur(Vector3 yer, Vector3 hedef) { float q = Isin(hedef, yer); if (q < 1) yer = Vector3.Lerp(hedef, yer, Mathf.Max(.25f, q - .08f)); yer.y = Mathf.Max(yer.y, Zemin(yer.x, yer.z) + .4f); if (G.icerde) return; Kamera.Sahne(yer, hedef); }

        // ---- Kurulum
        static void Sifirla()
        {
            sepet.Clear(); bek = Vector3.zero; bayT = 0; uyariAra = 2; bayiliyor = yatiyor = eldeVar = false; HizCarpani = 1; kolW = kolHedef = kolSn = agiz = 0; lokma = 1; for (int i = 0; i < 3; i++) duzey[i] = 0; foreach (var c in gecici) { UnityEngine.Object.Destroy(c.k.n.Ag); c.k.n.Sil(); } gecici.Clear(); kediOmur = 0; kedi.Acik = elde.Acik = sol.Acik = false;
        }
        public static void Kur()
        {
            Eklemler(); elde = new Nesne("Elde", null); sol = new Nesne("SolElde", null); kedi = new Nesne("UykucuKedi", Arac.Kedi(0xd98a3a)); Sifirla(); Olay.Dinle("oyunBasladi", () => Sifirla()); Olay.Dinle("kaydet", () => { if (bek != Vector3.zero) { var b = bek; bek = Vector3.zero; Ye(b.x, b.y, b.z); } });
            if (Kisiler.Al("hamdi") == null) Kisiler.Ekle("hamdi", "Fırıncı Hamdi", Insan.Kisi["hamdi"], 80.4f, 4.35f, 0);
            foreach (var c in TEZGAH) { string id = c.Key; var t = c.Value; t.id = id; if (t.selam == null) continue; var k = Kisiler.Al(t.kisi); string et = k.ad + " ile konuş"; k.konus = () => Sohbet(id); k.etiket = () => G.isAdi != null ? null : et; Telefon.rehber.Add(() => { bool ac = Acik(id); return new Satir { ikon = t.ikon, ad = t.ad, alt = t.ozet + " · " + (ac ? "" : "kapalı, ") + Saatler(t), dugme = "Yol", fn = () => Rehber.Git(id) }; }); }
            Telefon.rehber.Add(() => new Satir { ikon = Ikon.su, ad = "Park çeşmesi", alt = "Su buz gibi, bedava", dugme = "Yol", fn = () => Rehber.Git("cesme") });
            for (int i = 0; i < 4; i++) { float a = i * Mathf.PI / 2; Kisiler.NoktaEkle(new Nokta { x = CESME_X + Mathf.Sin(a) * 2.6f, z = CESME_Z + Mathf.Cos(a) * 2.6f, r = 1.7f, yazi = CesmeYazi, sahne = () => Cesme(a) }); }
            void BankKoy(Vector3 b) => Kisiler.NoktaEkle(new Nokta { x = b.x + Mathf.Sin(b.z) * .85f, z = b.y + Mathf.Cos(b.z) * .85f, r = 1.5f, yazi = BankYazi, sahne = () => Bank(b) }); foreach (var b in Banklar) BankKoy(b); foreach (var b in SahilBanklar) BankKoy(b);
            // Deneme: yasa 24 [kos] · alis kafe · bank 0 · uyuev · olaysay
            Test.Ekle("yasa", a => { float n = Test.F(a[1]), kat = a.Length > 2 ? KOS_K : 1; for (float t = 0; t < n - 1e-4f; t += .05f) { ZamanGec(.05f); Azalt(.05f, kat); } }); Test.EkleSira("alis", a => Alisveris(a[1])); Test.EkleSira("bank", a => Bank(Banklar[int.Parse(a[1])])); Test.EkleSira("uyuev", a => Uyu(true));
            int sb = 0, yg = 0, sh = 0, son = -1; Olay.Dinle("saatBasi", o => { int h = (int)o; if (son >= 0 && h != (son + 1) % 24) sh++; son = h; sb++; }); Olay.Dinle("yeniGun", () => { yg++; if (G.k.saat != 0) sh++; }); Test.Ekle("olaysay", a => { sb = yg = sh = 0; son = -1; }); Test.Deger("saatbasi", () => sb); Test.Deger("yenigun", () => yg); Test.Deger("sirahata", () => sh);
            Test.Deger("bayilma", () => G.k.yasam.bayilma); Test.Deger("uykusay", () => G.k.yasam.uyku); Test.Deger("yemek", () => G.k.yasam.yemek); Test.Deger("mama", () => G.k.defne.mama ? 1 : 0); Test.Deger("cicek", () => G.k.defne.cicek ? 1 : 0); Test.Deger("hizcarp", () => HizCarpani); Test.Deger("boyun", () => G.k.yasam.boyun > G.Simdi ? 1 : 0);
        }
    }
}
