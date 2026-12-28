using System;
using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;
using Random = UnityEngine.Random;

namespace Mahalle
{
    /// Sokaktaki mahalleli. Sokakta değilken yeri (-9999, -9999).
    public class Yaya
    {
        public Nesne n; public Iskelet s; public float x, y, z, yon; public Vector3 Yer => new Vector3(x, y, z);
        internal int no, h = -1, d = 1, sonra = -1, yi, yn, jest, jestS, tip, esyaTur; internal bool kadin, yasli, acik, yolda, gir, doner, onceGecit, golge = true; internal Yayalar.Hal hal, hedefHal;
        internal float t, sure, v, vx, vz, hiz0, faz, mola, kis, kay, yavas = 1, selamT, lafT, omuzT, tk, yoksay, teh, gorT, pozT, bekT, durT, bakT, konusT, jestT, yanitT, ara, tSon, dY, sT, ot, u2, dx, dz, dT; internal float yanT, panT; internal int yanS = 1;
        internal string yanit; internal string[] dusSoz; internal Yayalar.Nok nok; internal Yayalar.Soh soh; internal Nesne esya; internal MeshRenderer r; internal Func<Vector3> yerF;
        internal readonly Vector2[] yol = new Vector2[5]; internal readonly Vector3[] a = new Vector3[Insan.KEMIK]; internal Vector3 kok = new Vector3(0, .88f, 0);
    }

    /// Mahalle halkı: kaldırım ağında yürür, vitrine bakar, sohbet eder, banka oturur; oyuncuya ve motora tepki verir.
    /// Olaylar: "yayaCarp" (oyuncunun motoru çarptı), "yayaTokat", "yayaKacti" (hepsinde veri Yaya).
    public static class Yayalar
    {
        public static readonly List<Yaya> hepsi = new List<Yaya>();
        /// Şu an sokakta olan yaya sayısı.
        public static int Sayi { get; private set; }
        internal enum Hal { Yuru, Git, Dur, Sohbet, Otur, Kac, Dus }
        internal sealed class Hat { public float x, z, dx, dz, L, e0, e1, orta, yol; public int a, b, R; public bool gecit, hazir, kapali; public float[] sr, lo, hi; public readonly List<Nok> nok = new List<Nok>(); }   // kaldırım parçası a→b; e: sağa uzaklık, yol: caddenin yönü
        internal sealed class Nok { public float x, z, yon, t; public int tur, hat, gn; public string id; public readonly Vector2[] g = new Vector2[4]; public Yaya p; public Nok es; }   // durulacak yer: 1 vitrin, 2 bank, 3 manzara
        internal sealed class Soh { public Yaya a, b; public string[] d; public int i; public float t, sure, bek; public bool fis, sesli; }
        const float KAL = 5.1f, AD = .5f, EN = .15f; const int SK = 32;
        static readonly List<Hat> hat = new List<Hat>(170); static readonly List<Vector2> dug = new List<Vector2>(); static readonly List<List<int>> komsu = new List<List<int>>(); static readonly List<Nok> nokta = new List<Nok>(); static readonly Soh[] soh = new Soh[6];
        static float CIZ = 130, ox, oz, selamG, numG, korG, geceG, tekG, kavG, araH; static Vector3 kp, pencere; static int hedefN, sira, yakin, hatS; static bool doldur = true, nokHazir, ic; static Nokta nk; static Yaya lafY; static Func<Vector3> oyF, penF;
        static int duvar, takili, tekrar, kacan, dusen; static bool dikkat = true, olc; static double olcT, olcM; static int olcN;
        static float Saat => G.k != null ? G.k.saat : 14; static bool Gece { get { float s = Saat; return s < 6 || s >= 23; } }

        // ---- Sözler
        static string[] L(string s) { var l = s.Split('|'); for (int i = 0; i < l.Length; i++) l[i] = l[i].Trim(); return l; }
        static string[][] D(string s) { var l = s.Split('·'); var o = new string[l.Length][]; for (int i = 0; i < l.Length; i++) { o[i] = l[i].Split('/'); for (int j = 0; j < o[i].Length; j++) o[i][j] = o[i][j].Trim(); } return o; }
        static readonly string[][] SELAM = {
            L("Hoş geldin delikanlı.|Sen kimin oğluydun evladım?|Yeni taşındın galiba, belli oluyor.|Kadir'den motor alan çocuk bu mu?|Selam verdik, borçlu çıkmayalım."),
            L("Kolay gelsin bizim oğlan.|Ooo, bizim oğlan da buradaymış!|Yemek yedin mi sen bugün?|Geç kalma, annen merak eder.|Bizim oğlan büyümüş."),
            L("Selam delikanlı.|Ceket yakışmış, kimin?|Motor güzel, yavaşı da var mı?|Eyvallah delikanlı.|Bir çayımı içersin artık."),
            L("Naber birader?|Yolun açık olsun birader.|Dün seni konuştuk birader, iyi konuştuk.|Birader, bizim kapı sıkışıyor, bir bakarsın.|Eksik olma birader."),
            L("Buyur abi, sen geç.|Saygılar abi.|Ben senden büyüğüm ama sen abisin.|Abi bir emrin var mı? Yoksa gidiyorum.|Kaldırım senin abi, ben kenardan."),
            L("Efsane geçiyor, toparlanın!|Türkünü ezberledik, nakaratı atlıyoruz.|Seni görünce ceket kendi ilikleniyor.|Torunlara seni anlatıyorum, biraz abartıyorum.|Fotoğraf çektirsek ayıp olur mu?|Muhtar olsan oyum hazır.") };
        static readonly float[] OLAS = { .35f, .45f, .55f, .65f, .85f, 1 };
        static readonly string[][] KONU = D("Asansör yine bozuk./Bozuk değil, emekli oldu.·Bizim oğlan yazılımcı oldu./Geçmiş olsun, evden çıkıyor mu?·Sular kesilecekmiş./Sen duşa girince hep öyle diyorlar.·Kapıcı nerede bu saatte?/O da bizi arıyormuş.·Gaz faturası geldi./Okumadan battaniye al.·Spotçu'da bizim koltuğu gördüm./Sattın ya./Olsun, özlemişim.·Dün gece bir motor geçti./Geçmedi, içimizden geçti.·Diyete başladım./Elindeki ne?/Son simit. Her gün son.·Komşu yine matkap açtı./Evde duvar kaldı mı ki?·Kaldırımı yenileyeceklermiş./Üç ay önce yenilediler./Alışmayalım diye.·Turşu kurdum./Biliyoruz, apartman kokladı.·Sevim Abla fal baktı./Ne çıktı?/Hesap çıktı.·Hava güzel./Güzel ama güven olmaz.·Dursun kuşuyla küsmüş./Kim haklı?/Kuş.·Hilmi veresiye vermiyor./Tabelada yazıyor./Ben onu isim sandım.·Telefon şarj olmuyor./Prizi açtın mı?/…Ben bir eve gideyim.·Emlakçı 'deniz görüyor' dedi./Görüyor mu?/Deniz bizi görmüyor.·Yeni damat çok sessiz./Sıra gelmemiştir.·Ekmek mi aldın?/Üç aldım, eve ikisi varır.·Fikret ne anlattı?/Saçım bitti, hikâye bitmedi.·Merdiveni kim yıkadı?/Kayan bilir.·Düğüne gidiyor musunuz?/Davetiye gelmedi./Bize de. Yemek güzelmiş.·Çayı açık içiyorum artık./Emin duymasın, kovar.·Kedi yine koltuğa oturmuş./Kira da vermiyor.·Otobüs kaçta?/Kaçtı.·Yokuş gittikçe dikleşiyor./Yokuş aynı, sen değiştin.");
        static readonly string[][] BORC = D("Kadir bunu soruyormuş./Kadir herkesi sorar. Bunu bağırarak soruyor.·Taksit gecikmiş diyorlar./Yürüyüşünden belli.·Motoru kilitleyecekler buna./Kilit pembe diyorlar./O zaman yakışır.·Selam verme, borç ister./Telefonla konuşuyorum ben./Telefon elinde değil ki.·Kadir defteri açmış./Kalem kırmızı mıymış?/Kırmızı bitmiş, yenisini almış.·Bak, hiçbir şey olmamış gibi yürüyor./Olmuş, olmuş. Sol ayağa bak.");
        static readonly string[] SUS = L("…Hava da ne güzel, değil mi?|…Domatesten konuşuyorduk, evet.|Aa, sen miydin? Hiç bahsetmedik.|Biz de tam gidiyorduk. Dur, gitmiyoruz."),
            TEK = L("Ocağı kapattım mı ben?|Ne alacaktım ben çarşıdan?|Bu anahtar hangi kapınındı?|On bin adım dediler, yarısını yokuş yedi.|Fırının önünden geçtim, iradem geçemedi.|Hapşırdım, üç balkon çok yaşa dedi.|Kaldırımı sökmüşler, yine aynısını koymuşlar.|Yeni ayakkabı vuruyor, eskisi hiç vurmazdı.|Çorabın teki yok. Evden mi çıkıyor bunlar?|Şapkamı bulamadım, kafamda buldum.|Üç kilo verdim. Sonra geri verdiler.|Bugün işim yok, yetişemiyorum.|Saatim durmuş, ben yürüyorum."),
            YOKUS = L("Bu yokuşu buraya kim koydu?|İnerken ev yakın, çıkarken şehir dışı.|Yokuş bitmedi, ben bittim.|Karpuzu düşürdüm, sahilden alacağım."),
            SAHIL = L("Deniz bugün iyi çalışıyor.|Martı simidi aldı, üstüne bir de bağırdı.|İyot iyi geliyor. Çekirdekle daha iyi.|Şu tekne bizim olacaktı. Olmadı, el sallıyorum.|Ayakkabıma kum doldu, sahili eve taşıyorum."),
            PARK = L("Güvercinler beni tanıdı. Borcum yoktur inşallah.|Bu ağacı ben dikmedim ama diktim diyorum.|Salıncağa bineceğim, kimse bakmasın.|Çeşmeden içtim, gençleştim. Üstüm ıslandı."),
            SANAYI = L("Usta 'beş dakika' demişti. Dündü.|Egzozu Ekrem'e yaptırdım, komşular taşındı.|Cıvata arttı. Araba yürüyor, kurcalamıyorum."),
            CARSI = L("Herkesi selamladım, alacağımı unuttum.|Naim domatese dokundurmuyor, uzaktan seviyoruz.|Emin'in çayı demli, bardağı dar.|Poşet paralı, kollarım bedava.|Dönerciye bakma, dön geç. Dönemedim."),
            SABAH = L("Ekmek sıcak, yol uzun. Köşesi dayanamadı.|Alarm çaldı, ben de ona baktım.|Günaydın diyeceğim de kime?"), AKSAM = L("Akşam oldu, öğleni hâlâ sindirmedim.|Işıklar yandı, bizim fatura da.|Şu saatte çay iyi gider. Sabah da gidiyordu."), GECE = L("Uyku tutmadı, sokağı tuttum.|Bu saatte bir ben, bir sokak lambası.|Ayak sesimden kendim korktum."),
            TEKERI = L("Helal olsun be!|Ön teker izne çıktı!|Şaha kalktı, şaha!|Bir daha yap, çekemedim!|Tek tekere yarım yakıt, akıllıca."), TEKERK = L("İkinci teker süs mü evladım?|İndir onu, boynum tutuldu!|Annen görse terlik de havada!|Öbür tekerin parasını da verdin, kullan!"),
            DRIFTI = L("Asfalta imza attı!|Vay, yengeç gibi yan yan!|Virajı ütüledi be!|Lastik ağladı, ben alkışladım."), DRIFTK = L("Yazık değil mi o lastiğe?|Yolu çizdin, boyasını kim yapacak?|Duman oldu ortalık, çamaşır astık!|Düz gitmeyi bilmiyor musun sen?"),
            UCUSI = L("Uçtu uçtu, motor uçtu!|Vallahi kuşlar yol verdi!|İnişi de iyiydi ha!"), UCUSK = L("Yere in de konuşalım!|Uçacaksan bilet al!|Yol aşağıda evladım, aşağıda!"),
            KACIS = L("Oha, yavaş!|Kaldırım burası, pist değil!|Terliğin teki nerede?|Kalbim ağzıma geldi, yuttum!|Plakanı aldım! Kalem yok ama aldım!|Freni göstereyim mi?|Ay içim çıktı, geri girdi!|Azıcık daha yaklaş, nüfusa alalım!|Yaya var, yaya!|Ben zıplamayı bırakmıştım!|Motor sende, akıl nerede?"),
            CARP = L("Belim! Daha yeni yaptırmıştım!|Ben iyiyim, limonlar değil!|Şikâyetçiyim! Önce bir kalkayım.|Gömlek ütülüydü be!|Yer de sertmiş arkadaş!|Tamam, bugün erken yatıyorum.|Gözlüğüm nerede? Takmıyordum.|Poşet gitti, moral gitti!|Ehliyeti kuponla mı verdiler?|Bu kaldırımın sigortası var mı?"),
            TOKAT = L("Ne vuruyorsun kardeşim?|Bunu babam bile atmadı!|Yanağım delil, sildirmem!|Ekmek almaya çıktım ben ya!|Elin de ağırmış, cüzdanın öyle mi?|Haksız tokat bu! İadesi yok mu?|Yanlış adam! Doğrusu da yok!|Şapkam değil, gururum düştü!"),
            OMUZ = L("Omzum kapı mı kardeşim?|Yavaş, içinde yumurta var!|Pardon demek bedava, biliyor musun?|Kaldırım geniş, telaş dar.|Çarptın, bari selam ver.|Acelen varsa dün çıksaydın."), KORNA = L("Duyduk, duyduk!|Kulağım çınladı, sen mi andın?|Kornan var, sabrın yok!|Kaldırımdayım, şeridinde değil!"),
            PENCERE = L("Sustur şunu, bebek yeni uyudu!|Saat kaç, haberin var mı?|Yarın işe gideceğiz be!|Motor değil tansiyon aleti!|Geliyorum aşağı! Terliğimi bulursam!|Rüyamdan geçtin, dön geri!|Kedi bile uyandı!|Mahalle uyuyor, sen uyumuyorsun!|Egzozun horluyor, doktora götür!"), GECEYAYA = L("Gece gece motor mu olur?|Bu saatte bu ses, ayıp vallahi.|Sessiz vitesi yok mu bunun?|Bütün sokak uyandı, hayırlı olsun."),
            KARSI = L("Geç kardeşim geç, ben burada yaşlanırım.|Yaya geçidi süs olsun diye mi?|Bir, iki, üç… Yok, geçemedim.|Karşıda evim var, görüyorum."), SEYIR = L("Ayırsak mı? Az daha bakalım.|Kavga var, çay söyleyin!|Ben ayırırdım, ceketim yeni.|Şapşap sesi buraya geldi!|İkisi de haklı, uzaktan öyle."),
            BANK = L("Bir oturdum, kalkmak yarına kaldı.|Bu bank benden eski, benden sağlam.|Dizim yağmuru bilir, yağmur dizimi bilmez.|Şu yolu otuz yıldır seyrederim, sonu yok.|Emekliyim evladım, acelem hiç yok.|Oturmanın da yorgunluğu var.|Gölge kayıyor, ben de kayıyorum."),
            ARA = L("Alo? Çekmiyor… Köşede çekiyordu.|Yoldayım anne. Hangi yol mu?|Konum attım. Yanlış attım. Oraya git.|Sesin kesiliyor, iyi ki kesiliyor.|Sen kapat… Yok sen kapat… Kapatmış."), MESAJ = L("Günaydın yazdım, kırk kişi cevap verdi.|Aile grubundan çıkamıyorum, kapı yok.|Şarj yüzde iki, ben de öyle.|Kim bu 'Dayı 3'?"),
            ACILIS = L("Kolay gelsin.|Naber, ne var ne yok?|Hayırdır, dalmışsın.|Selam olsun.|Nasıl gidiyor komşu?|Bereketli günler."), CEVAP = L("İyiyim diyeceğim de uzun hikâye.|İyiyim de dizim aynı fikirde değil.|Ayakta duruyoruz. Bank dolu.|Sağ ol, sen sordun ya yeter.|İdare ediyoruz. O da bizi idare ediyor.|Kötü olsam da iyiyim derim.|Bir çay içsek düzelirim.|Yürüyorum ama içim koşuyor.|Haber yok. Olsa ilk ben uydururdum."),
            CSABAH = L("Daha uyanmadım, öğlen bir daha sor.|Ekmek aldım, köşesi gitti."), CAKSAM = L("Akşam oldu, hâlâ öğlen yemeğini düşünüyorum."), CGECE = L("Bu saatte dışarıda iki kişi var, ben haklıyım."), CBORC = L("Benden duyma, Kadir seni arıyor. Herkesten duy."), CYUKSEK = L("Senin hatrın için iyiyim abi.|Sen sordun ya, tansiyonum düzeldi."), CDUSUK = L("Sen önce kendine bak, üstün başın toz.|Tanışıyor muyuz? Neyse, iyiyim."), CMOTOR = L("Motor senin mi? Faizi kimin?"), CSAHIL = L("Denize bakıyorum, o da bana."), CPARK = L("Oturacaktım, kuşlar toplantı yapıyor.");
        static readonly Dictionary<string, string> VITRIN = new Dictionary<string, string> { { "kadir", "Faize bakma, fena bakıyor." }, { "berber", "Saçı mı kestirsem, hikâyeyi mi dinlesem?" }, { "bakkal", "Veresiye yokmuş. Bakmak da mı yok?" }, { "kafe", "Kahvaltı serpme, hesap toplama." }, { "vet", "Kedi benden bakımlı." }, { "spot", "Bu koltuk bizim değil miydi?" }, { "doner", "Dönüyor… hâlâ dönüyor." }, { "firin", "Bir ekmek alacağım, yarısı yolda biter." }, { "manav", "Dokunmuyorum abi, bakıyorum." }, { "emlak", "Deniz görüyormuş. Dürbünle." }, { "kus", "Kuş bana baktı, ben kuşa. Kim müşteri belli değil." }, { "terzi", "Paça kısaltacaktım, boyum uzar diye bekliyorum." }, { "eczane", "Başım ağrıyordu, fiyata bakınca geçti." }, { "kirtasiye", "Silgi alacağım, hatam çok." }, { "zabita", "Bir şey yapmadım, sadece bakıyorum." }, { "cay", "Çay içmeyeceğim. İki tane söyledim." } };
        static readonly string[] son = new string[24]; static readonly int[] sonS = new int[24]; static int sonI, sozSay; static string sonSoz;
        static int Eski(string s) { int y = 0; for (int j = 0; j < son.Length; j++) if (ReferenceEquals(son[j], s) && sonS[j] > y) y = sonS[j]; return y; }
        static void Not(string s) { if (ReferenceEquals(s, sonSoz)) tekrar++; sonSoz = s; sonI = (sonI + 1) % son.Length; son[sonI] = s; sonS[sonI] = ++sozSay; }
        static string Soz(string[] l) { int en = 0, ey = int.MaxValue; for (int q = 0; q < 9; q++) { int i = Random.Range(0, l.Length), y = Eski(l[i]); if (y < ey) { ey = y; en = i; } if (y == 0) break; } Not(l[en]); return l[en]; }
        static string[] Konu(string[][] l) { int en = 0, ey = int.MaxValue; for (int q = 0; q < 9; q++) { int i = Random.Range(0, l.Length), y = Eski(l[i][0]); if (y < ey) { ey = y; en = i; } if (y == 0) break; } Not(l[en][0]); return l[en]; }
        static bool Parkta(float x, float z) => x > 6 && x < 50 && z > 16 && z < 56; static bool Carsida(float x, float z) => z > -6 && z < 17 && x > -62 && x < 118;
        static string[] Baglam(float x, float z) { float s = Saat, u = Random.value; if (u < .3f) { if (Gece) return GECE; if (s < 10) return SABAH; if (s >= 18) return AKSAM; } if (u < .75f) return z > 104 ? SAHIL : Parkta(x, z) ? PARK : Carsida(x, z) ? CARSI : x > 118 && z > -44 ? SANAYI : YOKUS; return TEK; }
        static string[] Cevap(Yaya p) { float u = Random.value, s = Saat; int r = G.Rutbe(G.k.itibar); if (u < .3f) { if (Mahalle.Borc.Gecikti) return CBORC; if (r >= 4) return CYUKSEK; if (r == 0) return CDUSUK; } if (u < .55f) { if (Gece) return CGECE; if (s < 10) return CSABAH; if (s >= 18) return CAKSAM; if (p.z > 104) return CSAHIL; if (Parkta(p.x, p.z)) return CPARK; if (Motor.Var && G.Uzak(Motor.x, Motor.z) < 7) return CMOTOR; } return CEVAP; }
        static void Soyle(Yaya p, string s, float sn = 2.2f) { Konusma.Balon(p.yerF, s, sn); Ses.Mirilti(40 + p.no * 3 + (p.kadin ? 1 : 0), Mathf.Min(1.5f, .3f + s.Length * .025f)); if (p.konusT < 1.3f) p.konusT = 1.3f; }

        // ---- Kuruluş
        public static void Kur()
        {
            bool az = Kalite.duzey == 0 || Girdi.mobil; CIZ = az ? 85 : 130; var ag = new[] { PosetAg(false), PosetAg(true), BastonAg(), TelefonAg() }; for (int i = 0; i < soh.Length; i++) soh[i] = new Soh();
            for (int i = 0; i < (az ? 26 : 32); i++)
            {
                var g = Insan.Mahalleli(new Zar((uint)(7919 * i + 17)), i); var s = new Iskelet(); for (int q = 0; q < s.m.Length; q++) s.m[q] = Matrix4x4.identity;
                var p = new Yaya { no = i, s = s, n = new Nesne("Yaya", Insan.Ag(g), s.m), kadin = i % 3 == 1, x = -9999, z = -9999, faz = i * 1.3f }; p.yasli = p.kadin ? g.sapka == "esarp" && i % 2 == 0 : g.sapka == "kasket" || g.sacTip == "kel";
                p.esyaTur = p.yasli && !p.kadin && i % 2 == 0 ? 2 : i % 4 == 1 ? 1 : 3; p.hiz0 = p.yasli ? .92f + (i % 5) * .03f : 1.18f + (i * 7 % 9) * .04f; p.kis = ((i * 5) % 7 - 3) * .05f; p.r = p.n.go.GetComponent<MeshRenderer>();
                p.esya = new Nesne("YayaEsya", p.esyaTur == 1 ? ag[i % 8 < 4 ? 0 : 1] : ag[p.esyaTur], s.m) { Acik = false }; p.esya.go.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                p.yerF = () => new Vector3(p.x, p.y + p.dY - (p.hal == Hal.Otur ? .38f * p.ot : p.hal == Hal.Dus ? .7f : 0), p.z); p.n.Acik = false; hepsi.Add(p);
            }
            oyF = () => Oyuncu.Yer; penF = () => pencere; nk = Kisiler.NoktaEkle(new Nokta { x = -9999, z = -9999, r = 2.1f, yazi = () => lafY != null ? "Hâl hatır sor" : null, fn = LafAt });
            Olay.Dinle("oyunBasladi", () => { for (int i = 0; i < hat.Count; i++) hat[i].hazir = false; nokHazir = false; doldur = true; selamG = 5; tekG = 6; });
            Olay.Dinle("tokat", (object o) => { if (o is Vector3 v) TokatYe(v.x, v.z); }); Olay.Dinle("numara", (object o) => { if (o is Numara q) NumaraGor(q.tur); }); Olay.Dinle("korna", () => KornaDuy()); TestKur();
        }
        static Mesh PosetAg(bool file)
        {
            var y = new Yapi { kemik = 11 }; float x = -.255f; if (file) { y.Kure(x, .58f, .03f, .11f, .15f, .09f, 0x6f9a4c, new Ay { s = 8, t = 5 }); foreach (var (a, b) in new[] { (-.05f, .7f), (.05f, .71f), (0, .74f) }) y.Kure(x + a, b, .04f, .05f, .05f, .05f, 0xe8902b, new Ay { s = 6, t = 4 }); }
            else { y.Kutu(x, .56f, .03f, .2f, .27f, .11f, 0xf2efe6); y.Kutu(x, .57f, .087f, .12f, .1f, .004f, 0xc8202a); y.Boru(x + .05f, .6f, .02f, x + .13f, .93f, .03f, .034f, 0xd9a05a, 6); y.Kure(x - .05f, .71f, .03f, .05f, .05f, .05f, 0x5d8a43, new Ay { s = 6, t = 4 }); }
            y.Boru(x - .07f, .69f, .03f, x, .79f, .03f, .008f, 0xded8c8, 4); y.Boru(x + .07f, .69f, .03f, x, .79f, .03f, .008f, 0xded8c8, 4); return y.Ag("Poset");
        }
        static Mesh BastonAg() { var y = new Yapi { kemik = 11 }; y.Boru(.255f, .8f, .03f, .255f, .0f, .07f, .016f, 0x6b4426, 6); y.Boru(.255f, .8f, -.04f, .255f, .8f, .1f, .021f, 0x4a2f1c, 6); y.Silindir(.255f, .02f, .07f, .022f, .022f, .05f, 6, 0x222222); return y.Ag("Baston"); }
        static Mesh TelefonAg() { var y = new Yapi { kemik = Insan.ONL }; y.Kutu(.245f, .73f, .07f, .068f, .135f, .014f, 0x1c1f26); y.Kutu(.245f, .732f, .078f, .058f, .115f, .003f, 0x9fd6ff); return y.Ag("Telefon"); }

        // ---- Kaldırım ağı
        static int Kose(int i, int j, int sx, int sz) => (i * HZ.Length + j) * 4 + (sx > 0 ? 2 : 0) + (sz > 0 ? 1 : 0);
        static int DugEkle(float x, float z) { dug.Add(new Vector2(x, z)); komsu.Add(new List<int>(6)); return dug.Count - 1; }
        static void HatEkle(int a, int b, float x0, float z0, float x1, float z1, float e0, float e1, float orta = 0, float yol = 0, bool gecit = false) { float u = Hip(x1 - x0, z1 - z0); hat.Add(new Hat { x = x0, z = z0, dx = (x1 - x0) / u, dz = (z1 - z0) / u, L = u, e0 = e0, e1 = e1, orta = orta, yol = yol, a = a, b = b, gecit = gecit }); komsu[a].Add(hat.Count - 1); komsu[b].Add(hat.Count - 1); }
        static void HatEkle(int a, int b, float e0, float e1, float orta = 0, float yol = 0) => HatEkle(a, b, dug[a].x, dug[a].y, dug[b].x, dug[b].y, e0, e1, orta, yol);
        static void AgKur()
        {
            for (int i = 0; i < VX.Length; i++) for (int j = 0; j < HZ.Length; j++) for (int q = 0; q < 4; q++) DugEkle(VX[i] + (q > 1 ? KAL : -KAL), HZ[j] + (q % 2 == 1 ? KAL : -KAL));
            int gS = DugEkle(28, HZ[3] + KAL), gN = DugEkle(28, HZ[4] - KAL), gW = DugEkle(VX[2] + KAL, 36), gE = DugEkle(VX[3] - KAL, 36), isk = DugEkle(28, HZ[5] + KAL), isu = DugEkle(28, 162.6f), pS = DugEkle(28, 31.6f), pE = DugEkle(32.4f, 36), pN = DugEkle(28, 40.4f), pW = DugEkle(23.6f, 36);
            foreach (var k in Kenarlar) for (int s = -1; s <= 1; s += 2)
                {
                    float yol = k.yatay ? s : -s; bool sahil = k.yatay && k.j == 5 && s > 0; float du = sahil ? 2.5f : 1.02f, e0 = yol > 0 ? -du : -1.32f, e1 = yol > 0 ? 1.32f : du, orta = sahil ? -1.1f : 0;
                    int a = k.yatay ? Kose(k.i, k.j, 1, s) : Kose(k.i, k.j, s, 1), b = k.yatay ? Kose(k.i + 1, k.j, -1, s) : Kose(k.i, k.j + 1, s, -1);
                    int o = k.yatay && k.i == 2 ? (k.j == 3 && s > 0 ? gS : k.j == 4 && s < 0 ? gN : sahil ? isk : -1) : !k.yatay && k.j == 3 ? (k.i == 2 && s > 0 ? gW : k.i == 3 && s < 0 ? gE : -1) : -1;
                    if (o >= 0) { HatEkle(a, o, e0, e1, orta, yol); HatEkle(o, b, e0, e1, orta, yol); } else HatEkle(a, b, e0, e1, orta, yol);
                }
            foreach (var k in Kenarlar) for (int u = 0; u < 2; u++)   // karşıdan karşıya: her yol ağzında bir geçit
                {
                    int i = k.i + (k.yatay ? u : 0), j = k.j + (k.yatay ? 0 : u), q = u == 0 ? 1 : -1; float c = q * 6.3f;
                    if (k.yatay) HatEkle(Kose(i, j, q, -1), Kose(i, j, q, 1), VX[i] + c, HZ[j] - KAL, VX[i] + c, HZ[j] + KAL, -.9f, .9f, 0, 0, true); else HatEkle(Kose(i, j, -1, q), Kose(i, j, 1, q), VX[i] - KAL, HZ[j] + c, VX[i] + KAL, HZ[j] + c, -.9f, .9f, 0, 0, true);
                }
            for (int i = 1; i < VX.Length - 1; i++) { int a = Kose(i, 5, -1, 1), b = Kose(i, 5, 1, 1); if (komsu[a].Count > 0 && komsu[b].Count > 0) HatEkle(a, b, VX[i] - KAL, 119.1f, VX[i] + KAL, 119.1f, -.8f, .8f, 0, 0, i == 5); }
            HatEkle(gS, pS, -1.2f, 1.2f); HatEkle(gN, pN, -1.2f, 1.2f); HatEkle(gW, pW, -1.2f, 1.2f); HatEkle(gE, pE, -1.2f, 1.2f); HatEkle(pS, pE, -.5f, 1); HatEkle(pE, pN, -.5f, 1); HatEkle(pN, pW, -.5f, 1); HatEkle(pW, pS, -.5f, 1); HatEkle(isk, isu, -1.8f, 1.8f);
        }
        static readonly Vector2[] MASA = { new Vector2(-15.5f, 5), new Vector2(-9.6f, 5), new Vector2(9.5f, 5), new Vector2(16.3f, 5) };
        /// Burada r yarıçaplı biri duramaz mı? (duvar, direk, tezgâh, masa)
        static bool Dolu(float x, float z, float r)
        {
            float a = x, b = z; Carp(ref a, ref b, r, Zemin(x, z) + .05f); if (Mathf.Abs(a - x) + Mathf.Abs(b - z) > .004f) return true; if (z > 6.5f || z < 2.5f) return false;
            for (int i = 0; i < MASA.Length; i++) if (Hip(x - MASA[i].x, z - MASA[i].y) < .65f + r) return true; return z < 4.55f + r && (x > -30 - r && x < -26.5f + r || x > 89.4f - r && x < 94.5f + r);
        }
        static bool KisiYakin(float x, float z, float r) { foreach (var k in Kisiler.hepsi.Values) if (!k.gizli && Hip(k.x - x, k.z - z) < r) return true; return false; }
        static void Yer(Hat h, float t, float e, out float x, out float z) { x = h.x + h.dx * t + h.dz * e; z = h.z + h.dz * t - h.dx * e; }
        static int Satir(Hat h, float t, int d) => Mathf.Clamp(Mathf.RoundToInt(t / AD), 0, h.R - 1) + (d > 0 ? 0 : h.R);
        static float Izd(Hat h, float x, float z) => (x - h.x) * h.dx + (z - h.z) * h.dz;
        static float[] mal = new float[SK], once = new float[SK]; static readonly bool[] bos = new bool[150 * SK]; static readonly byte[] geri = new byte[150 * SK];
        /// Parçanın engelsiz yürüme çizgisini iki yön için bulur (en az maliyetli yol) ve iki yanındaki boşluğu saklar.
        static void Hazirla(Hat h)
        {
            if (h.hazir) return; h.hazir = true; h.kapali = false; int R = h.R = Mathf.Min(149, Mathf.CeilToInt(h.L / AD) + 1), K = Mathf.Min(SK, Mathf.FloorToInt((h.e1 - h.e0) / EN) + 1); if (h.sr == null) { h.sr = new float[R * 2]; h.lo = new float[R * 2]; h.hi = new float[R * 2]; }
            for (int r = 0; r < R; r++)
            {
                float t = Mathf.Min(h.L, r * AD), x, z; bool tem = true; for (float e = h.e0 + .3f; ; e += .5f) { Yer(h, t, Mathf.Min(e, h.e1), out x, out z); if (Dolu(x, z, .6f)) { tem = false; break; } if (e >= h.e1 - .3f) break; }
                for (int k = 0; k < K; k++) { if (tem) { bos[r * SK + k] = true; continue; } Yer(h, t, h.e0 + k * EN, out x, out z); bos[r * SK + k] = !Dolu(x, z, .3f); }
            }
            for (int y = 0; y < 2; y++)
            {
                float te = h.orta + (y == 0 ? 1 : -1) * Mathf.Min(.42f, (h.e1 - h.e0) * .22f); int s = 0;
                for (int r = 0; r < R; r++)
                {
                    for (int k = 0; k < K; k++)
                    {
                        float e = h.e0 + k * EN, c = (bos[r * SK + k] ? 0 : 1e5f) + 1.2f * (e - te) * (e - te) + (e * h.yol > .95f ? 5 : 0); if (r == 0) { mal[k] = c; continue; }
                        float en = 1e18f; int eb = k; for (int q = Mathf.Max(0, k - 2); q <= Mathf.Min(K - 1, k + 2); q++) { float u = once[q] + .35f * (q - k) * (q - k); if (u < en) { en = u; eb = q; } } mal[k] = en + c; geri[r * SK + k] = (byte)eb;
                    }
                    var g = once; once = mal; mal = g;
                }
                for (int k = 1; k < K; k++) if (once[k] < once[s]) s = k; if (once[s] >= 1e5f) h.kapali = true;
                for (int r = R - 1; r >= 0; r--)
                {
                    int ix = y * R + r, a = s, b = s; bool ken = (h.e0 + s * EN) * h.yol > .95f; while (a > 0 && bos[r * SK + a - 1] && (ken || (h.e0 + (a - 1) * EN) * h.yol < 1)) a--; while (b < K - 1 && bos[r * SK + b + 1] && (ken || (h.e0 + (b + 1) * EN) * h.yol < 1)) b++;
                    h.sr[ix] = h.e0 + s * EN; h.lo[ix] = h.e0 + a * EN; h.hi[ix] = h.e0 + b * EN; if (r > 0) s = geri[r * SK + s];
                }
            }
        }
        static float Kesis(Hat h, Hat q, int d) { float uc = d > 0 ? h.L : 0, pay = h.dx * q.dz - h.dz * q.dx; if (Mathf.Abs(pay) < .25f) return uc; float t = -((h.x - q.x) * q.dz - (h.z - q.z) * q.dx) / pay; return Mathf.Abs(t - uc) < 2.2f ? Kis(t, 0, h.L) : uc; }
        static void SonraSec(Yaya p)
        {
            var h = hat[p.h]; var l = komsu[p.d > 0 ? h.b : h.a]; int sec = -1; for (int dene = 0; dene < 4; dene++)
            {
                float top = 0; sec = -1; for (int i = 0; i < l.Count; i++) { if (l[i] == p.h || hat[l[i]].kapali) continue; var w = hat[l[i]]; float a = w.gecit ? (h.gecit ? .1f : .5f) : Kis(Agirlik(w.x + w.dx * w.L * .5f, w.z + w.dz * w.L * .5f), .35f, 3); top += a; if (Random.value * top < a) sec = l[i]; }
                if (sec < 0) break; Hazirla(hat[sec]); if (!hat[sec].kapali) break; sec = -1;
            }
            p.sonra = sec; p.tSon = sec < 0 ? (p.d > 0 ? h.L - .6f : .6f) : Kesis(h, hat[sec], p.d);
        }
        static void NokKur()
        {
            nokHazir = true; for (int i = 0; i < hepsi.Count; i++) if (hepsi[i].acik) Gizle(hepsi[i]); nokta.Clear(); for (int i = 0; i < hat.Count; i++) hat[i].nok.Clear();
            foreach (var d in Dukkanlar) for (int q = 0; q < 2; q++) { float lx = q == 0 ? -1.4f : -.2f, sn = Mathf.Sin(d.yon), cs = Mathf.Cos(d.yon), x = d.x + cs * lx + sn * .98f, z = d.z - sn * lx + cs * .98f; if (Dolu(x, z, .3f) || KisiYakin(x, z, 1.4f)) continue; var n = new Nok { tur = 1, id = d.id, x = x, z = z, yon = d.yon + Mathf.PI, gn = 1 }; n.g[0] = new Vector2(x, z); Bagla(n); }
            foreach (var b in Banklar) BankEkle(b); foreach (var b in SahilBanklar) BankEkle(b);
            for (int i = 0; i < 14; i++) { bool isk = i < 6; float x = isk ? 28 + (i % 2 == 0 ? 1.95f : -1.95f) : -96.5f + (i - 6) * 40, z = isk ? 133 + i * 4.4f : 123.1f; if (Dolu(x, z, .3f)) continue; var n = new Nok { tur = 3, id = "deniz", x = x, z = z, yon = isk ? (i % 2 == 0 ? 1.57f : -1.57f) : 0, gn = 1 }; n.g[0] = new Vector2(x, z); Bagla(n); }
        }
        static void BankEkle(Vector3 b)
        {
            float sn = Mathf.Sin(b.z), cs = Mathf.Cos(b.z); Vector2 W(float lx, float lz) => new Vector2(b.x + cs * lx + sn * lz, b.y - sn * lx + cs * lz); Nok once = null;
            for (int q = -1; q <= 1; q += 2) { var o = W(q * .42f, .07f); if (KisiYakin(o.x, o.y, .75f)) continue; var n = new Nok { tur = 2, id = "bank", x = o.x, z = o.y, yon = b.z, gn = 4 }; n.g[0] = W(q * 1.4f, -.2f); n.g[1] = W(q * 1.3f, .85f); n.g[2] = W(q * .42f, .74f); n.g[3] = o; if (!Bagla(n)) continue; if (once != null) { n.es = once; once.es = n; } once = n; }
        }
        static bool Acik(float ax, float az, float bx, float bz) { int k = Mathf.Max(1, Mathf.CeilToInt(Hip(bx - ax, bz - az) / .35f)); for (int i = 0; i <= k; i++) if (Dolu(Mathf.Lerp(ax, bx, i / (float)k), Mathf.Lerp(az, bz, i / (float)k), .27f)) return false; return true; }
        /// Durulacak yeri en yakın kaldırım parçasına, arası açık olan noktadan bağlar.
        static bool Bagla(Nok n)
        {
            float en = 13, et = 0; int eh = -1; bool on = false; for (int i = 0; i < hat.Count; i++)
            {
                var h = hat[i]; if (h.gecit) continue; float t0 = Kis(Izd(h, n.x, n.z), .8f, h.L - .8f), m = Hip(h.x + h.dx * t0 - n.x, h.z + h.dz * t0 - n.z); if (m >= en) continue; Hazirla(h); if (h.kapali) continue;
                for (int q = 0; q < 9; q++)
                {
                    float t = t0 + (q % 2 == 0 ? -1 : 1) * ((q + 1) / 2) * 1.1f; if (t < .6f || t > h.L - .6f) continue; Yer(h, t, h.sr[Satir(h, t, 1)], out float ax, out float az); bool o = n.tur == 2 && (ax - n.x) * Mathf.Sin(n.yon) + (az - n.z) * Mathf.Cos(n.yon) > .8f; var g = n.g[o ? 2 : 0];
                    if (Acik(ax, az, g.x, g.y)) { en = m; eh = i; et = t; on = o; break; }
                }
            }
            if (eh < 0) return false; if (on) { n.g[0] = n.g[2]; n.g[1] = n.g[3]; n.gn = 2; } n.hat = eh; n.t = et; nokta.Add(n); hat[eh].nok.Add(n); return true;
        }

        // ---- Yoğunluk: kimse göz önünde belirmez, kaybolmaz
        static float Agirlik(float x, float z)
        {
            float s = Saat; if (z > 104) return s >= 16 && s < 22 ? 5 : s >= 9 && s < 16 ? 2 : .6f; if (Parkta(x, z)) return s >= 9 && s < 20 ? 3 : .35f;
            if (Carsida(x, z)) return s >= 8 && s < 20 ? 6 : s >= 20 && s < 23 ? 2.5f : .6f; if (x > 118 && z > -44) return s >= 8 && s < 18 ? 1.1f : .15f; return s >= 7 && s < 21 ? 1.4f : .8f;
        }
        static int EtkinN() { float s = Saat; return Mathf.RoundToInt(hepsi.Count * (Gece ? .22f : s < 7.5f ? .45f : s < 9 ? .75f : s < 20 ? 1 : s < 22 ? .75f : .45f)); }
        static bool Gorunur(float x, float y, float z)
        {
            float dx = x - kp.x, dz = z - kp.z; if (dx * dx + dz * dz > CIZ * CIZ) return false; var k = new Vector3(x, y + 1, z); var v = Oyun.kam.WorldToViewportPoint(k); if (v.z <= 0) return dx * dx + dz * dz < 4; float pay = .1f + 1.1f / v.z; if (v.x < -pay || v.x > 1 + pay || v.y < -2 * pay || v.y > 1 + 2 * pay) return false;
            return Isin(kp, k) > .985f || Isin(kp, k + Vector3.up * .8f) > .985f;
        }
        static void Gizle(Yaya p) { Birak(p); p.acik = false; p.x = p.z = -9999; p.hal = Hal.Yuru; p.yolda = false; p.n.Acik = false; p.esya.Acik = false; if (lafY == p) lafY = null; }
        static void Yerles(Yaya p, int hi, int d, float x, float z, float yon) { Birak(p); p.acik = true; p.h = hi; p.d = d; p.x = x; p.z = z; p.y = Zemin(x, z); p.yon = yon; p.hal = Hal.Yuru; p.jest = p.jestS = 0; p.jestT = p.durT = p.tk = p.kay = p.vx = p.vz = p.dY = p.teh = p.ot = p.yanitT = p.konusT = 0; p.yavas = 1; p.yolda = false; p.pozT = -9; p.gorT = G.t; p.mola = Random.Range(1f, 18f); p.dT = 0; p.v = p.hiz0; SonraSec(p); }
        static bool YerSec(Yaya p, bool serbest)
        {
            float v = G.basladi && Oyuncu.mod == Mod.Motor ? Hip(Motor.vx, Motor.vz) : 0, r0 = serbest ? 5 : v > 6 ? 55 + v : 30, r1 = serbest ? 62 : v > 6 ? 150 : 95, en = -1, et = 0, ex = 0, ez = 0; int eh = -1; Nok eno = null; bool otur = nokta.Count > 0 && Random.value < (Gece ? .08f : .3f);
            for (int i = 0; i < (serbest ? 60 : 24); i++)
            {
                float x, z, t = 0, w = 1; int hi; Nok n = null; if (otur) { n = nokta[Random.Range(0, nokta.Count)]; if (n.p != null) continue; hi = n.hat; x = n.x; z = n.z; } else { hi = Random.Range(0, hat.Count); var h = hat[hi]; if (h.gecit || h.kapali || h.L < 5) continue; t = Random.Range(1.5f, h.L - 1.5f); x = h.x + h.dx * t; z = h.z + h.dz * t; w = h.L / 40; }
                float dx = x - ox, dz = z - oz, m = Hip(dx, dz); if (m < r0 || m > r1) continue; w *= Agirlik(x, z); if (v > 6) w *= (dx * Motor.vx + dz * Motor.vz) / (m * v) > .3f ? 3 : .15f; float a = Mathf.Pow(Random.value, 1 / Mathf.Max(.02f, w)); if (a > en) { en = a; eh = hi; et = t; ex = x; ez = z; eno = n; }
            }
            if (eh < 0) return false; int d = Random.value < .5f ? 1 : -1; var q = hat[eh]; Hazirla(q); if (q.kapali) return false; if (eno == null) Yer(q, et, q.sr[Satir(q, et, d)], out ex, out ez); if (!serbest && Gorunur(ex, Zemin(ex, ez), ez)) return false;
            for (int i = 0; i < hepsi.Count; i++) { var o = hepsi[i]; if (o.acik && o != p && Hip(o.x - ex, o.z - ez) < .85f) return false; }
            Yerles(p, eh, d, ex, ez, eno != null ? eno.yon : Mathf.Atan2(q.dx * d, q.dz * d)); if (eno != null) { p.nok = eno; eno.p = p; Vardi(p); p.ot = 1; p.v = 0; } return true;
        }
        static void Yonet(Yaya p)
        {
            bool ol = p.no < hedefN; if (!p.acik) { if (ol) YerSec(p, false); return; } if (Gorunur(p.x, p.y, p.z)) { p.gorT = G.t; return; } if (!ol) { Gizle(p); return; }
            float d = Hip(p.x - ox, p.z - oz); if (d > 135 || d > 72 && G.t - p.gorT > 2 && yakin < hedefN * .6f) YerSec(p, false);
        }
        static void Doldur()
        {
            for (int i = 0; i < hepsi.Count; i++) { var p = hepsi[i]; if (p.acik && p.no < hedefN && Hip(p.x - ox, p.z - oz) < 60) continue; if (p.acik) Gizle(p); if (p.no < hedefN) for (int q = 0; q < 4 && !YerSec(p, true); q++) { } }
            if (Gece) return; int cift = 0; for (int i = 0; i < 120 && cift < 2; i++)
            {
                int hi = Random.Range(0, hat.Count); var h = hat[hi]; if (h.gecit || h.L < 5) continue; float t = Random.Range(2f, h.L - 2), m = Hip(h.x + h.dx * t - ox, h.z + h.dz * t - oz); if (m < 6 || m > 26) continue; Hazirla(h); if (h.kapali) continue; Yaya a = null, b = null;
                for (int q = 0; q < hepsi.Count && b == null; q++) { var p = hepsi[q]; if (p.acik && p.hal == Hal.Yuru && p.soh == null) { if (a == null) a = p; else b = p; } } if (b != null && SohbetKur(a, b, hi, t, true)) cift++;
            }
        }

        // ---- Yürüme
        static float cK, cY;
        static void Bir(Yaya p, float sn, float cs, float x, float z, float r) { float dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz > 5.8f) return; float f = dx * sn + dz * cs, l = dx * cs - dz * sn, m = Mathf.Abs(l); if (f < -.15f || m > r) return; cK -= (l >= 0 ? 1 : -1) * (r - m + .14f) * (1.45f - f * .35f); if (f < 1 && m < .42f) cY = Mathf.Min(cY, f < .64f ? .1f : .55f); }
        static void Cevre(Yaya p)
        {
            cK = 0; cY = 1; if (p.yoksay > 0) return; float sn = Mathf.Sin(p.yon), cs = Mathf.Cos(p.yon); for (int i = 0; i < hepsi.Count; i++) { var q = hepsi[i]; if (q != p && q.acik && q.hal != Hal.Otur) Bir(p, sn, cs, q.x, q.z, .56f); }
            if (!G.basladi || p.u2 > 30) return; bool mo = Oyuncu.mod == Mod.Motor; Bir(p, sn, cs, Oyuncu.x, Oyuncu.z, mo ? 1 : .75f); if (!mo && Motor.Var) { if (Motor.Araba) for (int q = -1; q <= 1; q++) Bir(p, sn, cs, Motor.x + Mathf.Sin(Motor.yon) * q * 1.3f, Motor.z + Mathf.Cos(Motor.yon) * q * 1.3f, 1.35f); else Bir(p, sn, cs, Motor.x, Motor.z, .95f); }
        }
        static void Don(Yaya p, float a, float k) => p.yon += AciFark(p.yon, a) * (1 - Mathf.Exp(-k));
        static void Adimla(Yaya p, float hx, float hz, float hiz, float dt)
        {
            float dx = hx - p.x, dz = hz - p.z;
            // Bir eşyaya dayanıp kaldıysa sırayla sağından ve solundan dolanmayı dener.
            if (p.yanT > 0) p.yanT -= dt; else if (p.tk > .9f && hiz > p.hiz0 * .25f) { p.yanS = -p.yanS; p.yanT = 1.3f; }
            if (dx * dx + dz * dz > .0004f) { float f = AciFark(p.yon, Mathf.Atan2(dx, dz) + (p.yanT > 0 ? p.yanS * 1.35f : 0)); p.yon += Mathf.Clamp(f * 7 * dt, -5.5f * dt, 5.5f * dt); hiz *= Mathf.Clamp(1.3f - Mathf.Abs(f) * .6f, .15f, 1); }
            p.v = Mathf.MoveTowards(p.v, hiz, dt * 3.4f); float ex = p.x, ez = p.z; p.x += Mathf.Sin(p.yon) * p.v * dt; p.z += Mathf.Cos(p.yon) * p.v * dt; if (p.yoksay <= 0) for (int i = 0; i < hepsi.Count; i++) { var q = hepsi[i]; if (q == p || !q.acik) continue; float ax = p.x - q.x, az = p.z - q.z, m = ax * ax + az * az; if (m > .19f || m < 1e-5f) continue; m = Mathf.Sqrt(m); float it = (.44f - m) * Mathf.Min(1, dt * 7) / m; p.x += ax * it; p.z += az * it; }
            Carp(ref p.x, ref p.z, .26f, p.y + .1f); float g = Hip(p.x - ex, p.z - ez); p.tk = p.v > .1f && g < p.v * dt * .35f || hiz < p.hiz0 * .25f ? p.tk + dt : Mathf.Max(0, p.tk - dt * 2);
        }
        static bool GecisOlur(Hat h)
        {
            float cx = h.x + h.dx * h.L * .5f, cz = h.z + h.dz * h.L * .5f; if (!Trafik.GecisGuvenli(cx, cz, 3.8f)) return false; if (Oyuncu.mod == Mod.Motor && Gelen(cx, cz, Motor.x, Motor.z, Motor.vx, Motor.vz)) return false;
            for (int i = 0; i < Bot.hepsi.Count; i++) { var b = Bot.hepsi[i]; if (Gelen(cx, cz, b.x, b.z, b.vx, b.vz)) return false; } return true;
        }
        static bool Gelen(float cx, float cz, float x, float z, float vx, float vz) { float v = Hip(vx, vz); if (v < 3) return false; float dx = cx - x, dz = cz - z, f = (dx * vx + dz * vz) / v; return f > -3 && f / v < 3.6f && Mathf.Abs(dx * vz - dz * vx) / v < 5.5f; }
        static void Yuru(Yaya p, float dt)
        {
            if (Kavga.aktif && p.u2 < 200 && !p.yolda) { KavgaIzle(p, dt); return; } if (p.durT > 0) { p.durT -= dt; p.v = Mathf.MoveTowards(p.v, 0, dt * 5); if (p.doner) Don(p, Mathf.Atan2(Oyuncu.x - p.x, Oyuncu.z - p.z), dt * 5); return; }
            var h = hat[p.h]; Hazirla(h); int d = p.d; float t = Izd(h, p.x, p.z), hiz = p.hiz0 * p.yavas * (p.panT > 0 ? 3 : 1); p.panT -= dt; if (d * (p.tSon - t) < .3f) { Gec(p); return; }
            if (h.gecit)
            {
                float u = d > 0 ? t : h.L - t; if (u > 9.1f) p.yolda = false; else if (p.yolda) hiz = p.hiz0 * 1.22f * Mathf.Max(.4f, p.yavas);
                else if (u > .6f)
                {
                    p.bekT += dt; p.v = Mathf.MoveTowards(p.v, 0, dt * 5); p.tk = 0; Don(p, Mathf.Atan2(h.dx * d, h.dz * d), dt * 5); if ((p.sT -= dt) > 0) return; p.sT = .25f; if (GecisOlur(h)) { p.yolda = true; p.bekT = 0; return; }
                    if (p.bekT > 13) { p.bekT = 0; if (p.u2 < 130 && Konusma.BalonSayisi < 2) Soyle(p, Soz(KARSI)); p.d = -d; SonraSec(p); } return;
                }
            }
            else if ((p.mola -= dt) <= 0 && (p.sT -= dt) <= 0) { p.sT = .3f; if (MolaVer(p, h, t)) return; }
            Cevre(p); p.yavas = Mathf.MoveTowards(p.yavas, cY, dt * 3.5f); p.kay += (Kis(cK, -1.1f, 1.1f) * d - p.kay) * (1 - Mathf.Exp(-dt * 3.8f)); float ta = Kis(t + d * 1.05f, 0, h.L); int r = Satir(h, ta, d); Yer(h, ta, Kis(h.sr[r] + p.kis + p.kay, h.lo[r], h.hi[r]), out float hx, out float hz); Adimla(p, hx, hz, hiz, dt);
            if (p.tk > 1.4f && p.yoksay <= 0) p.yoksay = 2.5f; if (p.tk > 3.4f) { p.tk = 0; p.d = -d; SonraSec(p); }
        }
        static void Gec(Yaya p)
        {
            var h = hat[p.h]; int dg = p.d > 0 ? h.b : h.a, s = p.sonra; p.kay = 0; p.bekT = 0; p.sT = 0; if (s < 0) { p.d = -p.d; SonraSec(p); return; } Hazirla(hat[s]); p.h = s; p.d = hat[s].a == dg ? 1 : -1; p.yolda = false; SonraSec(p);
        }
        static bool MolaVer(Yaya p, Hat h, float t)
        {
            for (int i = 0; i < h.nok.Count; i++) { var n = h.nok[i]; if (n.p != null || Mathf.Abs(n.t - t) > .9f || n.tur == 1 && (Saat < 7 || Saat > 22)) continue; if (Random.value > (n.tur == 2 ? p.yasli ? .8f : .45f : .4f)) { p.mola = 2.5f; return false; } if (!Acik(p.x, p.z, n.g[0].x, n.g[0].y)) continue; p.nok = n; n.p = p; p.yn = Mathf.Max(1, n.gn - 1); for (int q = 0; q < p.yn; q++) p.yol[q] = n.g[q]; p.yi = 0; p.t = 0; p.hal = Hal.Git; p.hedefHal = n.tur == 2 ? Hal.Otur : Hal.Dur; return true; }
            if (t < 2.5f || t > h.L - 2.5f) return false; bool fis = Mahalle.Borc.Gecikti && p.u2 < 150;
            for (int i = 0; i < hepsi.Count; i++) { var q = hepsi[i]; if (q == p || !q.acik || q.hal != Hal.Yuru || q.h != p.h || q.durT > 0 || q.soh != null) continue; float tq = Izd(h, q.x, q.z); if (Mathf.Abs(tq - t) < 6.5f && Random.value < (fis ? .8f : .3f) && SohbetKur(p, q, p.h, (t + tq) * .5f, false)) return true; }
            if (p.esyaTur != 3 || Random.value > .05f || Gece) return false; int r = Satir(h, t + p.d * .8f, p.d); float e = h.yol > 0 ? h.lo[r] + .1f : h.hi[r] - .1f; Yer(h, t + p.d * .8f, Kis(e, h.orta - .8f, h.orta + .8f), out float x, out float z); if (Dolu(x, z, .28f)) return false; p.yol[0] = new Vector2(x, z); p.yn = 1; p.yi = 0; p.t = 0; p.hal = Hal.Git; p.hedefHal = Hal.Dur; p.tip = Random.value < .6f ? 4 : 5; return true;
        }
        static void Git(Yaya p, float dt)
        {
            p.t += dt; var q = p.yol[p.yi]; float m = Hip(q.x - p.x, q.y - p.z); bool u = p.yi == p.yn - 1; if (m < (u ? .13f : .3f)) { if (++p.yi >= p.yn) { p.v *= .4f; Vardi(p); } return; } if (p.t > 16 || p.tk > 5) { Birak(p); Yola(p); return; } Adimla(p, q.x, q.y, Mathf.Min(p.hiz0, u ? .3f + m * 1.7f : 9), dt); if (p.tk > 1.4f && p.yoksay <= 0) p.yoksay = 2.5f;
        }
        /// Gittiği yere vardı: durur, oturur ya da yola döner.
        static void Vardi(Yaya p)
        {
            p.t = 0; p.tk = 0; var n = p.nok; if (n != null) { p.tip = n.tur; p.hal = n.tur == 2 ? Hal.Otur : Hal.Dur; p.gir = true; p.ot = 0; p.sure = n.tur == 2 ? Random.Range(22f, 60f) : Random.Range(6f, 15f); return; }
            if (p.soh != null) { p.hal = Hal.Sohbet; return; } if (p.hedefHal == Hal.Dur) { p.hal = Hal.Dur; p.sure = Random.Range(7f, 16f); p.jest = p.tip == 4 ? 8 : 9; p.jestT = p.sure; return; } Yola(p);
        }
        static void Yola(Yaya p) { p.hal = Hal.Yuru; p.hedefHal = Hal.Yuru; p.mola = Random.Range(9f, 26f); p.tk = 0; p.durT = 0; p.tip = 0; if (p.jest >= 8) { p.jest = 0; p.jestT = 0; } }
        static void Birak(Yaya p) { if (p.nok != null) { p.nok.p = null; p.nok = null; } if (p.soh != null) SohBitir(p.soh, p); }
        static void Otur(Yaya p, float dt)
        {
            var n = p.nok; if (n == null) { Yola(p); return; } var on = n.g[n.gn - 2]; p.v = 0; p.ot = Mathf.MoveTowards(p.ot, p.gir ? 1 : 0, dt * 1.7f); float u = Yum(0, 1, p.ot); p.x = Mathf.Lerp(on.x, n.x, u); p.z = Mathf.Lerp(on.y, n.z, u); Don(p, n.yon, dt * 7);
            if (p.gir) { p.sure -= dt; if (p.sure <= 0 && p.soh == null) { p.gir = false; return; } var e = n.es?.p; if (p.soh == null && p.ot >= 1 && e != null && e.hal == Hal.Otur && e.ot >= 1 && e.soh == null && e.no < p.no) SohAc(p, e); return; }
            if (p.ot > 0) return; int k = 0; for (int i = n.gn - 3; i >= 0; i--) p.yol[k++] = n.g[i]; var h = hat[n.hat]; Yer(h, n.t, h.sr[Satir(h, n.t, p.d)], out float x, out float z); if (!Acik(n.g[0].x, n.g[0].y, x, z)) Yer(h, n.t, h.sr[Satir(h, n.t, 1)], out x, out z); p.yol[k++] = new Vector2(x, z); p.yn = k; p.yi = 0; p.t = 0; p.nok = null; n.p = null; p.hal = Hal.Git; p.hedefHal = Hal.Yuru;
        }

        // ---- Sohbet
        static Soh SohAc(Yaya a, Yaya b) { for (int i = 0; i < soh.Length; i++) if (soh[i].a == null) { var s = soh[i]; s.a = a; s.b = b; a.soh = b.soh = s; s.d = null; s.i = 0; s.t = Random.Range(.4f, 1.5f); s.sure = Random.Range(16f, 45f); s.bek = 0; s.fis = s.sesli = false; return s; } return null; }
        static void SohBitir(Soh s, Yaya haric = null) { var a = s.a; var b = s.b; s.a = s.b = null; if (a != null) { a.soh = null; if (a != haric && (a.hal == Hal.Sohbet || a.hal == Hal.Git)) Yola(a); } if (b != null) { b.soh = null; if (b != haric && (b.hal == Hal.Sohbet || b.hal == Hal.Git)) Yola(b); } }
        static bool SohbetKur(Yaya a, Yaya b, int hi, float t, bool isinla)
        {
            var h = hat[hi]; if (t < 1.6f || t > h.L - 1.6f) return false; int r1 = Satir(h, t - .5f, 1), r2 = Satir(h, t + .5f, 1); float e = h.yol > 0 ? Mathf.Max(h.lo[r1], h.lo[r2]) + .1f : h.yol < 0 ? Mathf.Min(h.hi[r1], h.hi[r2]) - .1f : Random.value < .5f ? h.e0 + .3f : h.e1 - .3f; Yer(h, t - .48f, e, out float ax, out float az); Yer(h, t + .48f, e, out float bx, out float bz); if (Dolu(ax, az, .28f) || Dolu(bx, bz, .28f)) return false;
            for (int i = 0; i < hepsi.Count; i++) { var q = hepsi[i]; if (q != a && q != b && q.acik && (Hip(q.x - ax, q.z - az) < .95f || Hip(q.x - bx, q.z - bz) < .95f)) return false; } var s = SohAc(a, b); if (s == null) return false; if (!isinla && Izd(h, a.x, a.z) > Izd(h, b.x, b.z)) { var g = a; a = b; b = g; }
            if (isinla) { float yn = Mathf.Atan2(bx - ax, bz - az); s.a = s.b = null; a.soh = b.soh = null; Yerles(a, hi, 1, ax, az, yn); Yerles(b, hi, -1, bx, bz, yn + Mathf.PI); s = SohAc(a, b); a.hal = b.hal = Hal.Sohbet; a.v = b.v = 0; return true; }
            a.yol[0] = new Vector2(ax, az); b.yol[0] = new Vector2(bx, bz); a.yn = b.yn = 1; a.yi = b.yi = 0; a.t = b.t = 0; a.hal = b.hal = Hal.Git; a.hedefHal = b.hedefHal = Hal.Sohbet; return true;
        }
        static void SohAdim(float dt)
        {
            for (int j = 0; j < soh.Length; j++)
            {
                var s = soh[j]; if (s.a == null) continue; Yaya a = s.a, b = s.b; if (a.hal == Hal.Git || b.hal == Hal.Git) { if ((s.bek += dt) > 9) SohBitir(s); continue; } s.sure -= dt; s.t -= dt; float m = Mathf.Min(a.u2, b.u2);
                if (s.fis && s.sesli && m < 6 && G.basladi) { var k = a.u2 < b.u2 ? a : b; s.fis = false; s.d = null; s.t = 3.6f; a.jest = b.jest = 0; a.jestT = b.jestT = 0; a.bakT = b.bakT = 2.5f; Soyle(k, Soz(SUS)); continue; } if (s.t > 0) continue;
                if (s.d == null || s.i >= s.d.Length) { if (s.sure <= 0 || Kavga.aktif && m < 200) { SohBitir(s); continue; } s.fis = G.basladi && Mahalle.Borc.Gecikti && m > 9 && m < 130 && Random.value < .7f; s.sesli = m < 170 && Konusma.BalonSayisi < 2 && G.OyuncuOzgur; s.d = Konu(s.fis ? BORC : KONU); s.i = 0; s.t = s.sesli ? Random.Range(.3f, 2.2f) : .2f; if (s.fis && s.sesli) { a.bakT = 1.2f; b.bakT = 1.6f; } continue; }
                var ko = (s.i & 1) == 0 ? a : b; string l = s.d[s.i++]; float sn = Mathf.Max(1.8f, 1 + l.Length * .052f); s.t = sn + .25f; if (s.sesli && m < 260 && Konusma.BalonSayisi < 3) Soyle(ko, l, sn); ko.konusT = sn; if (s.fis) { ko.jest = 6; ko.jestT = sn; }
            }
        }

        // ---- Motor, omuz, tokat
        static bool Yaklasan(Yaya p, float mx, float mz, float vx, float vz, out float yan) { yan = 0; float v = Hip(vx, vz); if (v < 4.5f) return false; float dx = p.x - mx, dz = p.z - mz, f = (dx * vx + dz * vz) / v; yan = (dx * vz - dz * vx) / v; return f > -.3f && f / v < 1.05f && Mathf.Abs(yan) < 1.15f; }
        static void Yakinlik(Yaya p, float dt)
        {
            if (p.hal == Hal.Dus || p.hal == Hal.Otur || !G.basladi) return; p.omuzT -= dt; float dx = p.x - Oyuncu.x, dz = p.z - Oyuncu.z;
            if (Oyuncu.mod == Mod.Motor)
            {
                float sn = Mathf.Sin(Motor.yon), cs = Mathf.Cos(Motor.yon), ax = p.x - Motor.x, az = p.z - Motor.z, f = ax * sn + az * cs, l = ax * cs - az * sn, ky = Motor.Araba ? 1.25f : .85f, kr = Motor.Araba ? 1.08f : .64f, q = f - Mathf.Clamp(f, -ky, ky), m = Hip(q, l), v = Hip(Motor.vx, Motor.vz);
                if (m < kr && Mathf.Abs(Motor.y - p.y) < 1.2f && !(p.hal == Hal.Kac && p.t < .5f)) { if (v > 3.2f) { Carpildi(p); return; } float it = kr - m, u = m < .01f ? 1 : 1 / m; p.x += (sn * q + cs * l) * u * it; p.z += (cs * q - sn * l) * u * it; Carp(ref p.x, ref p.z, .26f, p.y + .1f); }
                if (p.hal != Hal.Kac && dikkat) { if (Yaklasan(p, Motor.x, Motor.z, Motor.vx, Motor.vz, out float yan)) { if ((p.teh += dt) > .1f + (p.no % 7) * .03f) { Kac(p, Motor.vx, Motor.vz, yan); return; } } else p.teh = Mathf.Max(0, p.teh - dt); }
            }
            else if (Oyuncu.mod == Mod.Yaya)
            {
                float m = Hip(dx, dz); if (m < .56f && Mathf.Abs(Oyuncu.y - p.y) < 1) { float u = m < .01f ? 0 : 1 / m; if (Oyuncu.hiz > 4.2f && p.omuzT <= 0) { p.omuzT = 4; p.vx = dx * u * 2.6f; p.vz = dz * u * 2.6f; p.jest = 10; p.jestT = 1.6f; if (p.hal == Hal.Yuru) { p.durT = 1.7f; p.doner = true; } p.bakT = 2.5f; Ses.Cal("carp", .3f, p.Yer); if (Konusma.BalonSayisi < 3) Soyle(p, Soz(OMUZ)); } else { p.x += dx * u * (.56f - m); p.z += dz * u * (.56f - m); Carp(ref p.x, ref p.z, .26f, p.y + .1f); } }
            }
            if (p.hal != Hal.Kac) for (int i = 0; i < Bot.hepsi.Count; i++) { var b = Bot.hepsi[i]; if (Mathf.Abs(b.x - p.x) < 15 && Yaklasan(p, b.x, b.z, b.vx, b.vz, out float y)) { Kac(p, b.vx, b.vz, y); return; } }
        }
        static void Kac(Yaya p, float vx, float vz, float yan)
        {
            Birak(p); float v = Hip(vx, vz), rx = vz / v, rz = -vx / v; int q = Mathf.Abs(yan) < .15f ? (p.no % 2 == 0 ? 1 : -1) : yan > 0 ? 1 : -1; if (Dolu(p.x + rx * q * 1.3f, p.z + rz * q * 1.3f, .27f) && !Dolu(p.x - rx * q * 1.4f, p.z - rz * q * 1.4f, .27f)) q = -q;
            p.hal = Hal.Kac; p.t = 0; p.teh = 0; p.vx = rx * q * 4.3f; p.vz = rz * q * 4.3f; p.v = 0; p.jest = 0; p.jestT = 0; p.durT = 0; kacan++; if (p.u2 < 900) Ses.Cal("sicra", .5f, p.Yer); Olay.Yay("yayaKacti", p);
        }
        static void KacAdim(Yaya p, float dt)
        {
            float e = p.t; p.t += dt; if (p.t < .44f) { p.x += p.vx * dt; p.z += p.vz * dt; Carp(ref p.x, ref p.z, .26f, p.y + .1f); float u = p.t / .44f; p.dY = 1.4f * u * (1 - u); return; } p.dY = 0; p.vx = p.vz = 0;
            if (e < .44f) { p.jest = 3; p.jestT = 1.7f; p.bakT = 2; if (Konusma.BalonSayisi < 3 && p.u2 < 700) Soyle(p, Soz(KACIS)); } if (p.t < 1.9f) Don(p, Mathf.Atan2(Oyuncu.x - p.x, Oyuncu.z - p.z), dt * 8); else Yola(p);
        }
        static void Carpildi(Yaya p) { p.dusSoz = CARP; Dusur(p, Motor.vx * .55f, Motor.vz * .55f); Motor.vx *= .55f; Motor.vz *= .55f; Motor.hiz *= .55f; Ses.Cal("dustu", 1, p.Yer); Kamera.sars = Mathf.Max(Kamera.sars, .25f); Kopru.Titret(40); Olay.Yay("yayaCarp", p); G.Itibar(-3, "Yayaya çarptın"); }
        static void TokatYe(float x, float z)
        {
            Yaya en = null; float e = 1.6f; for (int i = 0; i < hepsi.Count; i++) { var p = hepsi[i]; if (!p.acik || p.hal == Hal.Dus || p.hal == Hal.Otur) continue; float m = Hip(p.x - x, p.z - z); if (m < e) { e = m; en = p; } } if (en == null) return;
            float dx = en.x - Oyuncu.x, dz = en.z - Oyuncu.z, u = Mathf.Max(.2f, Hip(dx, dz)); en.dusSoz = TOKAT; Dusur(en, dx / u * 2.4f, dz / u * 2.4f); Olay.Yay("yayaTokat", en); G.Itibar(-4, "Vatandaşa tokat attın");
        }
        static readonly string[] KARSILIK = L("Sen kime vuruyorsun be!|Ben sakin adamım ama bugün değil!|Tutmayın beni!|Ekmek almaya çıktım, olay buldum!|Şimdi ayıp ettin!|Gel buraya gel!|Annem görmesin, çabuk bitirelim!|Gözlüğüm olsa çıkarırdım!"), KARSILIK_K = L("Sen kime el kaldırıyorsun!|Çantamın ağırlığını bilmiyorsun!|Terliğim ayağımda, şanslısın!|Gel bakayım buraya!|Oğlum yaşındasın, utan!"), KARSILIK_Y = L("Bastonum yok ama yumruğum var!|Ben askerde boksördüm evlat!|Dizim tutmaz ama elim tutar!"), ARKADAS = L("Arkadaşıma mı vurdun!|İki kişiyiz, saydın mı?|Tut şu poşeti, geliyorum!");
        /// Yumruk yiyen yayayı kavgaya sokar: yaya yerini aynı görünüşte bir rakibe bırakır. Sohbet ettiği kişi de çoğu zaman karışır. Kimse yoksa boş liste.
        internal static List<Rakip> Satas(float x, float z)
        {
            var l = new List<Rakip>(); Yaya en = null; float e = 1.15f; foreach (var p in hepsi) { if (!p.acik || p.hal == Hal.Dus) continue; float m = Hip(p.x - x, p.z - z); if (m < e) { e = m; en = p; } } if (en == null) return l; Yaya es = en.soh == null ? null : en.soh.a == en ? en.soh.b : en.soh.a;
            void Kat(Yaya p, string[] laf) { l.Add(new Rakip { g = null, ag = p.n.Ag, can = p.yasli ? 40 : 48 + p.no % 4 * 7, x = p.x, z = p.z, yon = p.yon, sokak = true, ilk = p == en, laf = Soz(laf) }); Gizle(p); }
            Kat(en, en.yasli ? KARSILIK_Y : en.kadin ? KARSILIK_K : KARSILIK); if (es != null && es.acik && Random.value < .7f) Kat(es, ARKADAS); return l;
        }
        internal static bool Yakinda(float x, float z, float r) { foreach (var p in hepsi) if (p.acik && p.hal != Hal.Dus && Hip(p.x - x, p.z - z) < r) return true; return false; }
        /// Yayaya tokat/çarpma: komik düşer, biraz sonra söylenerek kalkar.
        public static void Dusur(Yaya y, float vx, float vz)
        {
            if (y == null || !y.acik || y.hal == Hal.Dus) return; Birak(y); float m = Hip(vx, vz); if (m > 6.5f) { vx *= 6.5f / m; vz *= 6.5f / m; } y.hal = Hal.Dus; y.t = 0; y.vx = vx; y.vz = vz; y.v = 0; y.jest = y.jestS = 0; y.jestT = 0; y.durT = 0; y.yanitT = 0; if (m > .3f) y.yon = Mathf.Atan2(-vx, -vz); dusen++; if (y.dusSoz == null) y.dusSoz = CARP;
            if (y.esyaTur == 1 && y.u2 < 1600) for (int i = 0; i < 7; i++) Oyun.parca.Ekle(new Vector3(y.x, y.y + .8f, y.z), new Vector3(vx * .4f + Random.Range(-1.6f, 1.6f), Random.Range(2f, 4f), vz * .4f + Random.Range(-1.6f, 1.6f)), 1.3f, .09f, .09f, i % 3 == 0 ? new Color32(240, 205, 60, 255) : i % 3 == 1 ? new Color32(120, 170, 70, 255) : new Color32(235, 145, 40, 255), 1, 9);
        }
        /// Kurşun ya da patlama: düşer, kalkınca söylenir ve koşarak uzaklaşır.
        internal static void Vuruldu(Yaya y, float vx, float vz, string[] soz) { if (y == null || !y.acik || y.hal == Hal.Dus) return; y.dusSoz = soz; Dusur(y, vx, vz); y.panT = 14; }
        static readonly string[] PANIK = L("Yere yatın! Ben kalkıyorum!|Ekmek kaldı, ekmek!|Düğün mü var, savaş mı?|Kaçın! Önce ben!|Ben bir şey görmedim!|Terliğim kaldı orada!|Anneee!|Balkondakiler, içeri!");
        /// Silah sesi: r metre içindekiler ters yöne koşar.
        internal static void Panik(float x, float z, float r)
        {
            int laf = 0; for (int i = 0; i < hepsi.Count; i++)
            {
                var p = hepsi[i]; if (!p.acik || p.hal == Hal.Dus || p.hal == Hal.Kac || Hip(p.x - x, p.z - z) > r) continue; bool yeni = p.panT <= 0; p.panT = Random.Range(5f, 9f); if (p.hal != Hal.Yuru) { Birak(p); p.ot = 0; Yola(p); } p.durT = p.jestT = 0; p.jest = 0; p.mola = 20;
                if (!yeni) continue; if (!p.yolda && Mathf.Sin(p.yon) * (p.x - x) + Mathf.Cos(p.yon) * (p.z - z) < 0) { p.d = -p.d; SonraSec(p); } if (laf < 2 && Konusma.BalonSayisi < 3 && p.u2 < 900 && Random.value < .5f) { laf++; Soyle(p, Soz(PANIK)); }
            }
        }
        static void DusAdim(Yaya p, float dt)
        {
            float e = p.t; p.t += dt; if (p.t < .75f) { float k = 1 - p.t / .8f; p.x += p.vx * k * dt; p.z += p.vz * k * dt; Carp(ref p.x, ref p.z, .3f, p.y + .1f); } float u = Mathf.Min(1, p.t / .55f); p.dY = 1.7f * u * (1 - u); if (e < .55f && p.t >= .55f && p.u2 < 900) { Ses.Cal("dustu", .6f, p.Yer); Oyun.parca.Ekle(p.Yer + Vector3.up * .15f, Vector3.up * .4f, .6f, .3f, .9f, new Color32(200, 188, 165, 255), .4f); }
            if (p.t > 2.7f) Don(p, Mathf.Atan2(Oyuncu.x - p.x, Oyuncu.z - p.z), dt * 6); if (e < 3 && p.t >= 3) { p.jest = 3; p.jestT = 2; if (p.u2 < 700 && Konusma.BalonSayisi < 3) Soyle(p, Soz(p.dusSoz), 2.6f); p.dusSoz = null; } if (p.t > 5.1f) { p.vx = p.vz = p.dY = 0; Yola(p); }
        }

        // ---- Oyuncuya ve çevreye tepki
        static bool Bos(Yaya p, float r2) => p.acik && p.u2 < r2 && !p.yolda && p.durT <= 0 && p.jestT <= 0 && p.hal != Hal.Kac && p.hal != Hal.Dus && p.hal != Hal.Git;
        static void Dikil(Yaya p, float sn, int jest, float jsn) { p.bakT = sn + .5f; p.jest = jest; p.jestT = jsn; if (p.hal == Hal.Yuru) { p.durT = sn; p.doner = true; } }
        static void Tepkiler(float dt)
        {
            selamG -= dt; numG -= dt; korG -= dt; geceG -= dt; tekG -= dt; kavG -= dt; if (!G.basladi || Konusma.acik || Kamera.sahnede) return; int bal = Konusma.BalonSayisi; bool mo = Oyuncu.mod == Mod.Motor;
            if (selamG <= 0 && bal < 2 && G.OyuncuOzgur && !Kavga.aktif && (mo ? Mathf.Abs(Motor.hiz) < 4 : Oyuncu.mod == Mod.Yaya && Oyuncu.hiz < 5))
            {
                int r = G.Rutbe(G.k.itibar); selamG = .3f; for (int i = 0; i < hepsi.Count; i++) { var p = hepsi[i]; if (!Bos(p, 18) || p.selamT > 0 || p.hal != Hal.Yuru && p.hal != Hal.Otur || p.soh != null) continue; float dx = Oyuncu.x - p.x, dz = Oyuncu.z - p.z; if (dx * Mathf.Sin(p.yon) + dz * Mathf.Cos(p.yon) < Mathf.Sqrt(p.u2) * .3f) continue; if (Random.value > OLAS[r]) { p.selamT = 25; continue; } Selam(p, r); selamG = Random.Range(5f, 9f); break; }
            }
            if (tekG <= 0) { tekG = Random.Range(7f, 15f); if (bal == 0 && G.OyuncuOzgur && !Kavga.aktif) TekBasina(); }
            if (Kavga.aktif && kavG <= 0 && bal < 2) { kavG = Random.Range(5f, 9f); for (int i = 0; i < hepsi.Count; i++) { var p = hepsi[(i + G.kare) % hepsi.Count]; if (p.acik && p.hal == Hal.Yuru && p.u2 < 190) { Soyle(p, Soz(SEYIR)); break; } } }
            if (geceG <= 0 && mo && Gece && Mathf.Abs(Motor.hiz) > 5 && bal < 2) GeceSes();
        }
        static void Selam(Yaya p, int r)
        {
            p.selamT = 75; if (r == 5) { Dikil(p, 3.6f, p.esyaTur == 2 ? 0 : 4, 1.7f); p.jestS = p.esyaTur == 2 ? 0 : 1; } else if (r >= 3) Dikil(p, r == 4 ? 2.2f : 0, p.esyaTur == 2 ? 0 : 1, 1.7f); else { p.bakT = 2.4f; if (Random.value < .4f && p.esyaTur != 2) { p.jest = 1; p.jestT = 1.4f; } } Soyle(p, Soz(SELAM[r]));
        }
        static void TekBasina()
        {
            Yaya en = null; float e = 110; for (int i = 0; i < hepsi.Count; i++) { var p = hepsi[i]; if (Bos(p, e) && p.soh == null && Gorunur(p.x, p.y, p.z)) { e = p.u2; en = p; } else if (p.acik && p.hal == Hal.Dur && p.jest >= 8 && p.u2 < e) { e = p.u2; en = p; } } if (en == null) return;
            if (en.hal == Hal.Dur && en.jest == 8) Soyle(en, Soz(MESAJ)); else if (en.hal == Hal.Dur && en.jest == 9) Soyle(en, Soz(ARA)); else if (en.hal == Hal.Dur && en.nok != null && VITRIN.TryGetValue(en.nok.id ?? "", out var v) && Eski(v) == 0) { Not(v); Soyle(en, v); } else Soyle(en, Soz(en.hal == Hal.Otur && Random.value < .7f ? BANK : Baglam(en.x, en.z)));
        }
        static void NumaraGor(string tur)
        {
            if (numG > 0 || !G.basladi) return; numG = 5; int soz = 0; bool alk = false; string[] iyi = tur == "drift" ? DRIFTI : tur == "ucus" ? UCUSI : TEKERI, kotu = tur == "drift" ? DRIFTK : tur == "ucus" ? UCUSK : TEKERK;
            for (int g = 0; g < 2; g++) for (int i = 0; i < hepsi.Count; i++) { var p = hepsi[i]; if (!Bos(p, g == 0 ? 200 : 800)) continue; bool sev = (p.no * 7 + G.k.gun * 3) % 10 < 6; Dikil(p, 2.4f, sev ? 2 : 3, 2.3f); if (sev && !alk) { alk = true; Ses.Cal("alkis", .5f, p.Yer); } if (soz < 2 && Konusma.BalonSayisi < 3) { soz++; Soyle(p, Soz(sev ? iyi : kotu)); } }
        }
        static void KornaDuy() { if (korG > 0 || !G.basladi) return; Yaya en = null; float e = 110; for (int i = 0; i < hepsi.Count; i++) { var p = hepsi[i]; if (Bos(p, e) && p.hal == Hal.Yuru) { e = p.u2; en = p; } } if (en == null) return; korG = 6; Dikil(en, 1.6f, 3, 1.4f); if (Konusma.BalonSayisi < 2) Soyle(en, Soz(KORNA)); }
        /// Gece motor sesi: önce yakındaki yaya, yoksa bir pencere söylenir.
        static void GeceSes()
        {
            geceG = Random.Range(12f, 20f); for (int i = 0; i < hepsi.Count; i++) { var p = hepsi[i]; if (Bos(p, 500) && Random.value < .6f) { Dikil(p, 1.8f, 3, 1.7f); Soyle(p, Soz(GECEYAYA)); return; } }
            for (int q = 0; q < 8; q++) { float a = Oyuncu.yon + (q % 2 == 0 ? 1 : -1) * Random.Range(.4f, 1.3f); Vector3 b = new Vector3(Oyuncu.x, Oyuncu.y + 3.6f, Oyuncu.z), s = b + new Vector3(Mathf.Sin(a), 0, Mathf.Cos(a)) * 19; float f = Isin(b, s); if (f > .97f || f < .2f) continue; pencere = Vector3.Lerp(b, s, f - .02f) - Vector3.up * 1.9f; Konusma.Balon(penF, Soz(PENCERE), 2.6f); Ses.Mirilti(90 + q, .9f); return; } geceG = 2;
        }
        static void KavgaIzle(Yaya p, float dt) { p.bakT = .5f; p.durT = 0; float dx = p.x - Oyuncu.x, dz = p.z - Oyuncu.z, m = Mathf.Max(.1f, Mathf.Sqrt(dx * dx + dz * dz)); Don(p, Mathf.Atan2(-dx, -dz), dt * 6); p.v = m < 4.4f ? 1.1f : 0; if (p.v > 0) { p.x += dx / m * p.v * dt; p.z += dz / m * p.v * dt; Carp(ref p.x, ref p.z, .26f, p.y + .1f); } else if (p.jestT <= 0) { p.jest = p.no % 3 == 0 ? 2 : 11; p.jestT = 2; } }
        static void NoktaAdim()
        {
            if ((G.kare & 7) == 3)
            {
                lafY = null; if (G.basladi && G.OyuncuOzgur && Oyuncu.mod == Mod.Yaya && !Kavga.aktif && G.isAdi == null) { float e = 4.6f; for (int i = 0; i < hepsi.Count; i++) { var p = hepsi[i]; if (Bos(p, e) && p.lafT <= 0 && p.n.Acik) { e = p.u2; lafY = p; } } if (lafY != null) { foreach (var k in Kisiler.hepsi.Values) if (!k.gizli && k.konus != null && G.Uzak(k.x, k.z) < 3) { lafY = null; break; } for (int i = 0; lafY != null && i < Kisiler.noktalar.Count; i++) { var q = Kisiler.noktalar[i]; if (q != nk && !q.ic && q.kisi == null && G.Uzak(q.x, q.z) < q.r + .3f) lafY = null; } } }
            }
            if (lafY != null) { nk.x = lafY.x; nk.z = lafY.z; } else nk.x = nk.z = -9999;
        }
        static void LafAt()
        {
            var p = lafY; if (p == null || !p.acik) return; lafY = null; p.lafT = 45; p.selamT = 60; Konusma.Balon(oyF, Soz(ACILIS), 1.5f); Ses.Mirilti(3, .7f); p.yanit = Soz(Cevap(p)); p.yanitT = 1.3f; Dikil(p, 4.2f, 0, 0); selamG = Mathf.Max(selamG, 5); if (G.Soguk("lafat") <= 0) { G.Sogut("lafat", 3.5f); G.Itibar(1, "Hâl hatır sordun"); }
        }

        // ---- Her kare
        public static void Adim(float dt) { if (!olc) { AdimIc(dt); return; } long a = System.Diagnostics.Stopwatch.GetTimestamp(); AdimIc(dt); double m = (System.Diagnostics.Stopwatch.GetTimestamp() - a) * 1000.0 / System.Diagnostics.Stopwatch.Frequency; olcT += m; olcN++; if (m > olcM) olcM = m; }
        static bool yok;   // yalnız deneme: sokak boş
        static void AdimIc(float dt)
        {
            if (yok) { foreach (var p in hepsi) if (p.acik) { p.acik = false; p.n.Acik = false; p.esya.Acik = false; } return; }
            if (hat.Count == 0) AgKur(); if (!nokHazir) NokKur(); var kt = Oyun.kam.transform; kp = kt.position; float ex = ox, ez = oz; if (G.basladi) { ox = Oyuncu.x; oz = Oyuncu.z; } else { var f = kt.forward; ox = kp.x + f.x * 22; oz = kp.z + f.z * 22; }
            if (G.icerde) { if (!ic) { ic = true; for (int i = 0; i < hepsi.Count; i++) { hepsi[i].n.Acik = false; hepsi[i].esya.Acik = false; } lafY = null; nk.x = nk.z = -9999; } return; } ic = false;
            hedefN = EtkinN(); if (Hip(ox - ex, oz - ez) > 25) doldur = true; if (doldur) { doldur = false; Doldur(); } else { sira = (sira + 1) % hepsi.Count; Yonet(hepsi[sira]); }
            if ((araH -= dt) <= 0) { araH = .1f; for (int q = 0; q < 12; q++) { hatS = (hatS + 1) % hat.Count; var h = hat[hatS]; if (!h.hazir && Hip(h.x + h.dx * h.L * .5f - ox, h.z + h.dz * h.L * .5f - oz) < 110) { Hazirla(h); break; } } }   // yaklaşılan sokaklar önceden, azar azar
            Tepkiler(dt); SohAdim(dt); NoktaAdim(); int say = 0; yakin = 0;
            for (int i = 0; i < hepsi.Count; i++)
            {
                var p = hepsi[i]; if (!p.acik) continue; say++; float dx = p.x - ox, dz = p.z - oz; p.u2 = dx * dx + dz * dz; if (p.u2 < 4900) yakin++; p.ara += dt; int ad = p.u2 < 484 || p.hal == Hal.Dus || p.hal == Hal.Kac ? 1 : p.u2 < 3600 ? 2 : 3; if ((G.kare + p.no) % ad != 0) continue; float q = Mathf.Min(p.ara, .16f); p.ara = 0; Hareket(p, q); if (p.acik) Ciz(p);
            }
            Sayi = say; if (G.test && (G.kare & 7) == 0) Denetle(dt * 8);
        }
        static void Hareket(Yaya p, float dt)
        {
            p.selamT -= dt; p.lafT -= dt; p.yoksay -= dt; p.bakT -= dt; p.konusT -= dt; if (p.jestT > 0 && (p.jestT -= dt) <= 0) { p.jest = p.jestS; p.jestT = p.jestS > 0 ? 1.8f : 0; p.jestS = 0; } if (p.yanitT > 0 && (p.yanitT -= dt) <= 0) { Soyle(p, p.yanit); p.jest = 5; p.jestT = 1.8f; }
            if (p.u2 < 400) Yakinlik(p, dt);
            switch (p.hal)
            {
                case Hal.Yuru: Yuru(p, dt); break; case Hal.Git: Git(p, dt); break; case Hal.Otur: Otur(p, dt); break; case Hal.Kac: KacAdim(p, dt); break; case Hal.Dus: DusAdim(p, dt); break;
                case Hal.Dur: p.v = Mathf.MoveTowards(p.v, 0, dt * 4); if (p.nok != null && p.bakT <= 0) Don(p, p.nok.yon, dt * 5); if ((p.sure -= dt) <= 0) { Birak(p); Yola(p); } break;
                case Hal.Sohbet: p.v = Mathf.MoveTowards(p.v, 0, dt * 4); if (p.soh == null) { Yola(p); break; } var e = p.soh.a == p ? p.soh.b : p.soh.a; Don(p, Mathf.Atan2(e.x - p.x, e.z - p.z), dt * 5); break;
            }
            if (p.hal != Hal.Dus && p.hal != Hal.Kac && (p.vx != 0 || p.vz != 0)) { p.x += p.vx * dt; p.z += p.vz * dt; float k = Mathf.Exp(-dt * 6); p.vx *= k; p.vz *= k; if (Mathf.Abs(p.vx) + Mathf.Abs(p.vz) < .05f) p.vx = p.vz = 0; if (p.hal != Hal.Otur) Carp(ref p.x, ref p.z, .26f, p.y + .1f); }
            p.y = p.pozT < 0 ? Zemin(p.x, p.z) : Mathf.Lerp(p.y, Zemin(p.x, p.z), 1 - Mathf.Exp(-dt * 14)); float am = Mathf.Min(.95f, p.v * .5f); if (p.v > .05f) p.faz += (4.2f + 1.75f * p.v) * dt; else p.faz = Mathf.Lerp(p.faz, Mathf.Round(p.faz / Mathf.PI) * Mathf.PI, Mathf.Min(1, dt * 6));
        }

        // ---- Çizim
        const int KOK = Insan.KOK, GOV = Insan.GOVDE, KAF = Insan.KAFA, KL = Insan.KOLL, OL = Insan.ONL, KR = Insan.KOLR, OR = Insan.ONR, BL = Insan.BACL, AL = Insan.ALTL, BR = Insan.BACR, AR = Insan.ALTR; static readonly Vector3[] T = new Vector3[Insan.KEMIK]; static Vector3 V(float x, float y = 0, float z = 0) => new Vector3(x, y, z);
        static bool Perde(Yaya p) { var h = Kisiler.sahneKisi != null ? Kisiler.sahneKisi.Yer : Oyuncu.Yer; float ax = h.x - kp.x, az = h.z - kp.z, u = Mathf.Clamp01(((p.x - kp.x) * ax + (p.z - kp.z) * az) / Mathf.Max(.01f, ax * ax + az * az)); return u < .97f && Hip(kp.x + ax * u - p.x, kp.z + az * u - p.z) < .8f; }
        static void Ciz(Yaya p)
        {
            float kx = p.x - kp.x, kz = p.z - kp.z, k2 = kx * kx + kz * kz; bool g = k2 < CIZ * CIZ && !(k2 < .3f && Mathf.Abs(kp.y - p.y - 1.1f) < 1.2f) && !(Kamera.sahnede && k2 < 100 && Perde(p)); p.n.Acik = g; p.esya.Acik = g && k2 < 1600 && (p.esyaTur == 3 ? p.jest == 8 || p.jest == 9 : p.esyaTur == 2 ? p.jest != 1 && p.jest != 2 : p.hal != Hal.Dus); if (!g) return;
            p.n.Koy(p.x, p.y + p.dY, p.z, p.yon); bool go = k2 < 1900; if (go != p.golge) { p.golge = go; p.r.shadowCastingMode = go ? UnityEngine.Rendering.ShadowCastingMode.On : UnityEngine.Rendering.ShadowCastingMode.Off; } if (p.pozT >= 0 && !p.n.Gorunuyor) return;
            float ara = p.pozT < 0 ? 1 : G.t - p.pozT; p.pozT = G.t; PozVer(p, Mathf.Min(ara, .2f), ara > .3f); p.n.Yaz(ara); if (p.esya.Acik) { p.esya.Koy(p.x, p.y + p.dY, p.z, p.yon); p.esya.Yaz(ara); }
        }
        static void PozVer(Yaya p, float dt, bool ani)
        {
            for (int i = 0; i < T.Length; i++) T[i] = Vector3.zero; var k = V(0, .88f); float s = Mathf.Sin(p.faz), c = Mathf.Cos(p.faz), z = G.t + p.no * 1.7f, am = p.v < .05f ? 0 : Mathf.Min(.95f, 1.95f * p.v / (4.2f + 1.75f * p.v)), hz = 13; bool yuk = p.esyaTur == 1; T[GOV] = V(.02f + Mathf.Sin(z * 1.6f) * .012f + am * .06f + (p.yasli ? .11f : 0), s * am * .1f); T[KAF] = V(p.yasli ? -.06f : 0, Mathf.Sin(z * .37f) * .22f);
            if (p.hal == Hal.Dus)
            {
                hz = 15; float t = p.t; if (t < .55f) { T[KOK].x = -1.45f * t / .55f; k.y = Mathf.Lerp(.88f, .3f, t / .55f); float q = Mathf.Sin(t * 26) * .45f; T[KL] = V(-2.3f + q, 0, .6f); T[KR] = V(-2.3f - q, 0, -.6f); T[BL].x = -.7f + q; T[BR].x = -.7f - q; T[AL].x = T[AR].x = .7f; }
                else if (t < 1.55f) { T[KOK].x = -1.5f; k.y = .17f; T[KL] = V(-.2f, 0, 1.25f); T[KR] = V(-.2f, 0, -1.25f); T[BL] = V(-.12f, 0, .18f); T[BR] = V(-.5f, 0, -.16f); T[AR].x = .9f; T[KAF].y = Mathf.Sin(t * 7) * .3f; }
                else if (t < 2.55f) { k.y = .16f; T[KOK].x = -.12f; T[GOV].x = .3f; T[BL] = V(-1.42f, 0, .16f); T[BR] = V(-1.3f, 0, -.16f); T[AL].x = .12f; T[AR].x = .5f; T[KL] = V(-2.1f, 0, .25f); T[OL] = V(-1.95f, -.3f); T[KR] = V(.45f, 0, -.35f); T[KAF] = V(.2f, Mathf.Sin(t * 9) * .22f); }
                else { hz = 7; T[GOV].x = Mathf.Max(0, .5f - (t - 2.55f)); }
            }
            else if (p.hal == Hal.Kac && p.t < .5f) { hz = 24; T[KL] = V(-2.5f, 0, .5f); T[KR] = V(-2.5f, 0, -.5f); T[BL] = V(-.7f, 0, .25f); T[BR] = V(.25f, 0, -.25f); T[AL].x = 1; T[AR].x = 1.1f; T[GOV].x = .12f; }
            else
            {
                T[BL].x = -s * am; T[BR].x = s * am; float kn = am * .85f; T[AL].x = Mathf.Max(0, c) * kn + am * .1f; T[AR].x = Mathf.Max(0, -c) * kn + am * .1f; k.y = .88f + Mathf.Abs(c) * .03f * am - am * .02f; T[KL] = V(s * am * .72f, 0, .06f); T[KR] = V(-s * am * .72f, 0, -.06f); T[OL].x = -.18f - am * .35f; T[OR].x = -.18f - am * .35f;
                if (yuk) { T[KR] = V(-s * am * .16f, 0, -.09f); T[OR].x = -.1f; } else if (p.esyaTur == 2) { T[KL] = V(-.3f + s * am * .35f, 0, .08f); T[OL].x = -.42f; } else if (p.yasli && !p.kadin) { T[KL] = V(.42f, 0, .02f); T[KR] = V(.42f, 0, -.02f); T[OL] = V(-.1f, 0, -.8f); T[OR] = V(-.1f, 0, .8f); }
                if (p.hal == Hal.Otur) { float u = Yum(0, 1, p.ot); k.y = Mathf.Lerp(.88f, .55f, u); T[BL] = V(-1.5f * u, 0, .07f); T[BR] = V(-1.5f * u, 0, -.07f); T[AL].x = 1.45f * u; T[AR].x = (p.no % 3 == 0 ? 1.2f : 1.5f) * u; T[GOV].x = Mathf.Lerp(.3f, -.05f + (p.yasli ? .16f : 0), u); T[KL] = V(-.6f, 0, .1f); T[KR] = V(-.6f, 0, -.1f); T[OL] = V(-.55f, -.35f); T[OR] = V(-.55f, .35f); }
                else if (p.hal == Hal.Dur && p.tip == 1) { T[GOV].x += .07f; T[KAF].x = .08f; if (p.no % 2 == 0 && !yuk) { T[KL] = V(-.95f, 0, .05f); T[OL] = V(-2.05f, -.35f); } }
                else if (p.hal == Hal.Sohbet && p.konusT <= 0 && p.jest == 0) { if (p.no % 3 == 0) { T[KL] = V(.18f, 0, .62f); T[OL] = V(-.2f, 0, -1.35f); T[KR] = V(.18f, 0, -.62f); T[OR] = V(-.2f, 0, 1.35f); } T[KAF].x = Mathf.Max(0, Mathf.Sin(z * 3.2f)) * .12f; }
                int j = p.jest; if (j == 0 && p.konusT > 0 && p.v < .3f) j = 5; float q = Mathf.Sin(z * 13);
                switch (j)
                {
                    case 1: T[KL] = V(-2.7f, 0, .35f + Mathf.Sin(z * 11) * .3f); T[OL] = V(-.25f); break;
                    case 2: T[KL] = V(-.95f, 0, .05f); T[KR] = V(-.95f, 0, -.05f); { float u = .67f + q * .18f; T[OL] = V(-1.1f, -u); T[OR] = V(-1.1f, u); } break;
                    case 3: T[KL] = V(-2.2f + q * .25f, 0, .15f); T[OL] = V(-1.1f - q * .4f); T[GOV].x += .08f; T[KAF].y = Mathf.Sin(z * 5) * .1f; break;
                    case 4: T[KL] = V(-.62f); T[KR] = V(-.62f); T[OL] = V(-1.65f + q * .06f, -.75f); T[OR] = V(-1.65f - q * .06f, .75f); T[KAF].x = .3f; break;
                    case 5: T[KL] = V(-.7f + Mathf.Sin(z * 3.1f) * .35f, 0, .1f); T[OL] = V(-1.1f + Mathf.Sin(z * 4.3f) * .3f); if (!yuk) { T[KR] = V(-.3f + Mathf.Sin(z * 2.3f) * .18f, 0, -.08f); T[OR] = V(-.7f + Mathf.Sin(z * 3.7f) * .2f); } T[KAF].x = Mathf.Sin(z * 5.1f) * .07f; break;
                    case 6: T[GOV].x = .24f; T[KL] = V(-1.05f, 0, .1f); T[OL] = V(-2, -.5f); break;
                    case 8: T[KL] = V(-.55f); T[OL] = V(-1.55f + q * .02f, -.35f); T[KAF] = V(.42f); if (!yuk && p.no % 2 == 0) { T[KR] = V(-.5f); T[OR] = V(-1.5f, .7f); } break;
                    case 9: T[KL] = V(-.65f, 0, .35f); T[OL] = V(-2.45f, -.1f); T[KAF] = V(.04f, Mathf.Sin(z * .9f) * .3f, -.08f); if (!yuk) T[KR] = V(-.25f + Mathf.Sin(z * 2.6f) * .3f, 0, -.15f); break;
                    case 10: T[KR] = V(-.95f); T[OR] = V(-1.85f, .95f); T[GOV].y += .15f; break;
                    case 11: T[KL] = V(.18f, 0, .62f); T[OL] = V(-.2f, 0, -1.35f); T[KR] = V(.18f, 0, -.62f); T[OR] = V(-.2f, 0, 1.35f); break;
                }
                float ba = 0; bool bak = false; if (p.soh != null && p.bakT <= 0) { var e = p.soh.a == p ? p.soh.b : p.soh.a; ba = Mathf.Atan2(e.x - p.x, e.z - p.z); bak = p.hal == Hal.Sohbet || p.hal == Hal.Otur; } else if (G.basladi && (p.bakT > 0 || p.u2 < 14 && p.no % 3 != 0 && j < 8)) { ba = Mathf.Atan2(Oyuncu.x - p.x, Oyuncu.z - p.z); bak = true; }
                if (bak) { float f = AciFark(p.yon, ba); if (Mathf.Abs(f) < 2) T[KAF].y = Kis(f, -1, 1); }
            }
            float us = ani ? 1 : 1 - Mathf.Exp(-dt * hz); for (int i = 0; i < T.Length; i++) p.a[i] = Vector3.LerpUnclamped(p.a[i], T[i], us); p.kok = Vector3.LerpUnclamped(p.kok, k, us); var m = p.s.m; Insan.Matrisler(p.a, p.kok, m); if (!p.esya.Acik || p.esyaTur == 3) return;
            if (yuk) m[11] = Matrix4x4.Translate(Insan.KemikNokta(m, OR, Insan.SOL_EL) - Insan.SOL_EL); else m[11] = p.jest == 3 ? m[OL] : Matrix4x4.Translate(Insan.KemikNokta(m, OL, Insan.SAG_EL) - Insan.SAG_EL);
        }

        // ---- Deneme
        static void Denetle(float dt)
        {
            for (int i = 0; i < hepsi.Count; i++)
            {
                var p = hepsi[i]; if (!p.acik || p.hal == Hal.Otur || p.hal == Hal.Dus || p.hal == Hal.Git && p.yi == 0 && p.t < .5f) { p.dT = 0; continue; }   // oturan ve banktan yeni kalkan sayılmaz
                float a = p.x, b = p.z; Carp(ref a, ref b, .2f, p.y + .1f); if (Hip(a - p.x, b - p.z) > .07f) { duvar++; if (duvar < 6) Debug.Log("[yaya] duvarda " + p.no + " " + p.hal + " " + p.x.ToString("0.0") + " " + p.z.ToString("0.0")); }
                if (p.hal != Hal.Yuru && p.hal != Hal.Git || p.durT > 0 || Kavga.aktif || p.hal == Hal.Yuru && hat[p.h].gecit && !p.yolda) { p.dT = 0; continue; } if (p.dT == 0) { p.dx = p.x; p.dz = p.z; } p.dT += dt; if (p.dT < 10) continue; if (Hip(p.x - p.dx, p.z - p.dz) < .9f) { takili++; Debug.Log("[yaya] takılı " + p.no + " " + p.hal + " " + p.x.ToString("0.0") + " " + p.z.ToString("0.0") + " tk " + p.tk.ToString("0.0") + " v " + p.v.ToString("0.0")); } p.dT = 0;
            }
        }
        static int Say(Hal h) { int n = 0; for (int i = 0; i < hepsi.Count; i++) if (hepsi[i].acik && hepsi[i].hal == h) n++; return n; }
        static float Sf(string s) => float.Parse(s, System.Globalization.CultureInfo.InvariantCulture);
        static Yaya Biri(float x, float z, float yon) { Yaya p = null; for (int i = 0; i < hepsi.Count && p == null; i++) if (hepsi[i].acik && (hepsi[i].hal == Hal.Yuru || hepsi[i].hal == Hal.Dur)) p = hepsi[i]; if (p == null) return null; int hi = 0; float e = 1e9f; for (int i = 0; i < hat.Count; i++) { var h = hat[i]; if (h.gecit) continue; float t = Kis(Izd(h, x, z), 0, h.L), m = Hip(h.x + h.dx * t - x, h.z + h.dz * t - z); if (m < e) { e = m; hi = i; } } Hazirla(hat[hi]); Yerles(p, hi, 1, x, z, yon); return p; }
        static void TestKur()
        {
            Test.Deger("yayasay", () => Sayi); Test.Deger("yayayakin", () => yakin); Test.Deger("yayaduvar", () => duvar); Test.Deger("yayatakili", () => takili); Test.Deger("yayatekrar", () => tekrar); Test.Deger("yayakac", () => kacan); Test.Deger("yayadus", () => dusen); Test.Deger("yayasoz", () => sozSay);
            Test.Deger("yayasohbet", () => Say(Hal.Sohbet)); Test.Deger("yayaoturan", () => Say(Hal.Otur)); Test.Deger("yayakapali", () => { int n = 0; foreach (var h in hat) if (h.hazir && h.kapali) n++; return n; }); Test.Deger("yayanokta", () => nokta.Count);
            Test.Ekle("yayayok", a => yok = a.Length < 2 || a[1] == "1"); Test.Ekle("yayadikkat", a => dikkat = a.Length < 2 || a[1] == "1"); Test.Ekle("yayakoy", a => { var p = Biri(Sf(a[1]), Sf(a[2]), a.Length > 3 ? Sf(a[3]) : 0); if (p != null) { p.hal = Hal.Dur; p.sure = 90; p.v = 0; } });
            Test.Ekle("yayaonu", a => { float m = Sf(a[1]), sn = Mathf.Sin(Motor.yon), cs = Mathf.Cos(Motor.yon); var p = Biri(Motor.x + sn * m, Motor.z + cs * m, Motor.yon + (a.Length > 2 ? Sf(a[2]) : Mathf.PI)); if (p != null) { p.hal = Hal.Dur; p.sure = 90; p.v = 0; } });
            Test.Ekle("yayakam", a =>   // yayakam <sohbet|otur|kac|dus|dur|yakin|kedi|kus|marti> uzaklık yükseklik açı°
            {
                Vector3 h = Oyuncu.Yer; float yn = Oyuncu.yon; if (a[1] == "kedi" || a[1] == "kus" || a[1] == "marti") h = Hayvanlar.TestYer(a[1], out yn); else { Yaya en = null; foreach (var q in hepsi) if (q.acik && (a[1] == "yakin" || q.hal.ToString().ToLowerInvariant() == a[1]) && (en == null || q.u2 < en.u2)) en = q; if (en != null) { h = en.Yer; yn = en.yon; if (en.soh != null) { var o = en.soh.a == en ? en.soh.b : en.soh.a; h = (en.Yer + o.Yer) * .5f; } } }
                float u = Sf(a[2]), y = Sf(a[3]), c = yn + Sf(a[4]) * Mathf.Deg2Rad; Test.kamera = true; var b = h + new Vector3(Mathf.Sin(c) * u, y, Mathf.Cos(c) * u); Oyun.kam.transform.SetPositionAndRotation(b, Quaternion.LookRotation(h + Vector3.up * (a[1] == "kedi" ? .2f : a[1] == "kus" || a[1] == "marti" ? 0 : 1) - b));
            });
            Test.Ekle("yayatokat", a => { float x = Oyuncu.x + Mathf.Sin(Oyuncu.yon) * 1.1f, z = Oyuncu.z + Mathf.Cos(Oyuncu.yon) * 1.1f; Biri(x, z, Oyuncu.yon + Mathf.PI); Olay.Yay("tokat", new Vector3(x, Oyuncu.y + 1, z)); });
            Test.Ekle("yayasoyle", a => { Yaya p = null; float e = 1e9f; foreach (var q in hepsi) if (q.acik && q.u2 < e) { e = q.u2; p = q; } if (p != null) Selam(p, a.Length > 1 ? int.Parse(a[1]) : G.Rutbe(G.k.itibar)); });
            Test.Ekle("yayasahne", a =>
            {
                if (a[1] == "sohbet") { int hi = 0; float e = 1e9f, et = 0; for (int i = 0; i < hat.Count; i++) { var h = hat[i]; if (h.gecit || h.L < 5) continue; float t = Kis(Izd(h, Oyuncu.x, Oyuncu.z), 2, h.L - 2), m = Hip(h.x + h.dx * t - Oyuncu.x, h.z + h.dz * t - Oyuncu.z); if (m < e) { e = m; hi = i; et = t; } } Hazirla(hat[hi]); Yaya x = null, y = null; foreach (var p in hepsi) if (p.acik && p.hal == Hal.Yuru) { if (x == null) x = p; else if (y == null) y = p; } bool ol = false; for (int q = 0; q < 14 && !ol; q++) ol = SohbetKur(x, y, hi, et + (q % 2 == 0 ? q : -q) * .45f, true); Debug.Log("[yaya] sohbet " + ol + " " + x.x + " " + x.z); return; }
                int tur = a[1] == "bank" ? 2 : a[1] == "vitrin" ? 1 : 3; float en = 1e9f; Nok n = null; foreach (var q in nokta) if (q.tur == tur && q.p == null && G.Uzak(q.x, q.z) < en) { en = G.Uzak(q.x, q.z); n = q; } if (n == null) return; var k = Biri(n.x, n.z, n.yon); if (k == null) return; k.nok = n; n.p = k; k.h = n.hat; Vardi(k); k.ot = 1; k.v = 0; k.sure = 60; Debug.Log("[yaya] " + a[1] + " " + n.x + " " + n.z + " " + n.yon);
            });
            Test.Ekle("yayaolc", a => { if (!olc) { olc = Hayvanlar.olc = true; olcT = olcM = Hayvanlar.olcT = Hayvanlar.olcM = 0; olcN = 0; return; } olc = Hayvanlar.olc = false; Debug.Log("[yaya] ortalama " + (olcT / Mathf.Max(1, olcN)).ToString("0.000") + " ms, en çok " + olcM.ToString("0.00") + " ms; hayvan " + (Hayvanlar.olcT / Mathf.Max(1, olcN)).ToString("0.000") + " / " + Hayvanlar.olcM.ToString("0.00") + " ms; kare " + olcN + ", sokakta " + Sayi); });
        }
    }
}
