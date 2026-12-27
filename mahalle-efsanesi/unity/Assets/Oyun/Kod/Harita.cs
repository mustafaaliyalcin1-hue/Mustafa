using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    public sealed class Dukkan
    {
        public string id, tabela, alt;
        public float x, z, w, d = 12, yon;   // yon: cephenin baktığı açı (0 = +z, kuzey/deniz)
        public int kat;
        public Rk renk, tab, yazi;
        public float OnX(float uz) => x + Mathf.Sin(yon) * uz;
        public float OnZ(float uz) => z + Mathf.Cos(yon) * uz;
    }

    public sealed class Kenar { public int i, j; public bool yatay; public float x0, z0, x1, z1; }
    public struct Adres { public string ad; public float x, z; public Adres(string a, float x, float z) { ad = a; this.x = x; this.z = z; } }

    public sealed class Engel { public bool daire; public float x0, z0, x1, z1, x, z, r, ust; }

    /// Kavaklıdere'nin planı: yükseklik, yollar, dükkânlar, adresler, çarpışma, yol tarifi.
    /// x doğu, z kuzey (deniz +z'de). Yön açısı radyan: ileri = (sin a, cos a).
    public static class Harita
    {
        public static readonly float[] VX = { -128, -62, 0, 56, 118, 178, 240, 304, 366, 430, 494 };
        public static readonly float[] HZ = { -150, -98, -44, 10, 62, 112, 250, 302, 354 };
        public const float YOL = 4f, IC = 6.2f, DENIZ = -1.7f;
        public const float SX0 = -146, SX1 = 512, SZ0 = -168, SZ1 = 136;
        /// Martı Adası: 5. satır ile 6. satır arası denizdir, yalnız köprü (x = KOPRU_X) bağlar. ADA_J adanın ilk yol satırı.
        public const int KIYI_J = 5, ADA_J = 6, ADA_I0 = 4, ADA_I1 = 7; public const float KOPRU_X = 178, KOPRU_W = 6.6f, ADA_X = 211, ADA_Z = 330, ADA_W = 128, ADA_D = 102, ADA_R = 42, ADA_SZ1 = 462;
        public const float TEPE_X = 211, TEPE_Z = 398, FENER_X = 327, FENER_Z = 318, AISK_X0 = 60, AISK_X1 = 100, AISK_Z = 276;   // Martı Tepesi · deniz feneri · ada iskelesi (batıya uzanır)
        public const float TAU = Mathf.PI * 2f;

        public static float Kis(float v, float a, float b) => v < a ? a : v > b ? b : v;
        public static float Yum(float a, float b, float x) { float t = Kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
        public static float Kar(float a, float b, float t) => a + (b - a) * t;
        public static float AciFark(float a, float b) { float d = (b - a) % TAU; if (d > Mathf.PI) d -= TAU; if (d < -Mathf.PI) d += TAU; return d; }
        public static float Hip(float x, float z) => Mathf.Sqrt(x * x + z * z);

        /// Adanın kıyısına işaretli uzaklık: içeride eksi. Su çizgisi ≈ −4.
        public static float AdaUzak(float x, float z) { float a = Mathf.Abs(x - ADA_X) - ADA_W + ADA_R, b = Mathf.Abs(z - ADA_Z) - ADA_D + ADA_R; return Hip(Mathf.Max(a, 0), Mathf.Max(b, 0)) + Mathf.Min(Mathf.Max(a, b), 0) - ADA_R + 4 * Mathf.Sin(x * .047f + .6f) * Mathf.Cos(z * .052f) + 2 * Mathf.Sin((x + z) * .11f); }
        public static bool Adada(float x, float z) => z > 205 && AdaUzak(x, z) < 0;
        /// Köprünün tabliyesi (yoksa −99).
        public static float Kopru(float x, float z) => z > 112 && z < 250 && Mathf.Abs(x - KOPRU_X) < KOPRU_W ? 6.2f * Mathf.Min(Yum(118, 172, z), Yum(246, 192, z)) : -99;
        public static bool Koprude(float x, float z) => z > 122 && z < 244 && Mathf.Abs(x - KOPRU_X) < KOPRU_W;
        /// Basılan yerin yüksekliği: arazi ya da köprü.
        public static float Yuk(float x, float z) { float h = Taban(x, z); return z > 112 && z < 250 ? Mathf.Max(h, Kopru(x, z)) : h; }
        static float AdaYuk(float x, float z)
        {
            float d = AdaUzak(x, z); if (d > 10) return -4.2f; float t = Hip(x - TEPE_X, z - TEPE_Z), f = Hip(x - FENER_X, z - FENER_Z), h = .2f + 6 * Yum(306, 350, z) + 21 * Yum(56, 0, t); return Kar(-4.2f, h, Yum(10, -16, d)) + (f < 17 ? 5.5f * Yum(17, 5, f) : 0);
        }
        /// Köprüsüz arazi (deniz dibi dâhil).
        public static float Taban(float x, float z)
        {
            if (z > 205 && x > 40 && x < 382) return AdaYuk(x, z);
            float t = Yum(6, -152, z);
            float h = 23 * t * (0.82f + 0.18f * Mathf.Sin(x * 0.021f + 1.1f)) * (1 - 0.75f * Yum(122, 186, x));
            h -= Yum(121, 150, z) * 4.2f;
            float dis = Mathf.Max(Yum(-150, -300, x), Mathf.Max(Yum(516, 680, x), Yum(-172, -320, z)));
            if (dis > 0) h += dis * (34 + 14 * Mathf.Sin(x * 0.024f) + 12 * Mathf.Cos(z * 0.031f + 2) + 6 * Mathf.Sin((x + z) * 0.07f)) * (1 - Yum(105, 150, z));
            return h;
        }

        public static bool DugumVar(int i, int j) => i >= 0 && j >= 0 && i < VX.Length && j < HZ.Length && (j >= ADA_J ? i >= ADA_I0 && i <= ADA_I1 : i <= 4 || i >= ESKI || j >= 2);
        /// (i,j) ile (i,j+1) arasında yol var mı? Denizi yalnız köprü geçer.
        public static bool DikYol(int i, int j) => DugumVar(i, j) && DugumVar(i, j + 1) && (j != KIYI_J || i == 5);
        /// Bu sütundan doğusu Yeni Mahalle (DunyaDogu.cs).
        public const int ESKI = 6;
        /// Blokta yapı var mı? (tepedeki 4. ve 5. sütun boş yamaçtır)
        public static bool BlokVar(int i, int j) => i >= 0 && j >= 0 && i < VX.Length - 1 && j < HZ.Length - 1 && j != KIYI_J && (j >= ADA_J ? i >= ADA_I0 && i < ADA_I1 : i < 4 || i >= ESKI || j >= 2);
        public static readonly List<Kenar> Kenarlar = new List<Kenar>();

        /// En yakın yol eksenine uzaklık (kare köşeli; kavşak ve kaldırım köşeleri için).
        public static float YolUzak(float x, float z)
        {
            float e = 1e9f;
            for (int q = 0; q < Kenarlar.Count; q++)
            {
                var k = Kenarlar[q];
                float dx = Mathf.Max(Mathf.Max(k.x0 - x, 0), x - k.x1), dz = Mathf.Max(Mathf.Max(k.z0 - z, 0), z - k.z1), d = Mathf.Max(dx, dz);
                if (d < e) e = d;
            }
            return e;
        }

        public const float ISKELE_X = 28, ISKELE_W = 5, ISKELE_Z1 = 168;

        public static float Zemin(float x, float z)
        {
            float h = Yuk(x, z), d = YolUzak(x, z);
            if (d <= YOL) return h + 0.05f;
            if (d <= IC || (z > 112 && z < 122 && x > -128 && x < 494)) return h + 0.05f + 0.13f * Kis((d - YOL) / 0.25f, 0, 1);
            if (Mathf.Abs(x - ISKELE_X) < ISKELE_W / 2 && z > 124 && z < ISKELE_Z1) return Mathf.Max(h, 0.1f);
            if (Mathf.Abs(z - AISK_Z) < ISKELE_W / 2 && x > AISK_X0 && x < AISK_X1) return Mathf.Max(h + .02f, .1f);
            return h + 0.02f;
        }

        // ---- Bloklar
        static readonly Dictionary<int, string> bloklar = new Dictionary<int, string> {
            { 203, "park" }, { 3, "halisaha" }, { 402, "sanayi" }, { 502, "sanayi" }, { 403, "sanayi" }, { 503, "arsa" }, { 404, "depo" }, { 504, "depo" }, { 303, "resmi" },
            { 603, "poligon" }, { 604, "liman" }, { 702, "site" }, { 703, "site" }, { 704, "lunapark" }, { 803, "pist" }, { 903, "pist" }, { 804, "otel" }, { 700, "tarla" }, { 801, "tarla" }, { 900, "tarla" }, { 901, "ciftlik" }, { 800, "koru" },
            { 406, "adameydan" }, { 506, "adakoy" }, { 606, "adaspor" }, { 407, "zeytin" }, { 507, "adakoy" }, { 607, "bag" } };
        public static string Blok(int i, int j) => bloklar.TryGetValue(i * 100 + j, out var s) ? s : null;

        // ---- Dükkânlar: 0 = denize (+z) bakar, π = tepeye bakar
        static Dukkan D(string id, string tabela, float x, float z, bool g, float w, int kat, int renk, int tab, int yazi, string alt = null)
            => new Dukkan { id = id, tabela = tabela, x = x, z = z, yon = g ? 0 : Mathf.PI, w = w, kat = kat, renk = renk, tab = tab, yazi = yazi, alt = alt };
        public static readonly Dukkan[] Dukkanlar = {
            D("kadir", "KUMBARA FİNANS", -49.4f, 3.4f, true, 12, 2, 0xc9b38c, 0x5b1f2a, 0xffd97a, "Tefeci değiliz, abiniz"),
            D("berber", "USTURACI FİKRET", -37, 3.4f, true, 11.6f, 3, 0xd9dbd0, 0x1d5b86, 0xffffff, "Berber · Saç, sakal, dedikodu"),
            D("bakkal", "VERESİYE BAKKALİYESİ", -24.6f, 3.4f, true, 12, 2, 0xe3c9a0, 0xb3261e, 0xfff3d6, "Veresiyemiz yoktur"),
            D("cay", "DEMLİ ÇAY OCAĞI", -12.4f, 3.4f, true, 11.4f, 1, 0xa9c0a6, 0x7a2f16, 0xffe2a8, "Açık çay satılmaz"),
            D("kafe", "TOMBİK KAFE", 13.2f, 3.4f, true, 13, 2, 0xf0c7b4, 0x0f6b63, 0xfff6e0, "Kahvaltı · Tost · Fal"),
            D("vet", "PATİ VETERİNER", 27.8f, 3.4f, true, 14, 3, 0xcfe0e6, 0x2f7f6b, 0xffffff, "Kedi önce gelir"),
            D("spot", "SPOTÇU SELAMİ", 42.4f, 3.4f, true, 14, 2, 0xd8c3a5, 0xcf6a12, 0xffffff, "İkinci el eşya · İlk el pazarlık"),
            D("doner", "DÖNER DURMAZ", 68, 3.4f, true, 11.5f, 2, 0xeed9b6, 0xa31621, 0xffe9a8, "Dönmezse para yok"),
            D("firin", "HAMUR AKŞAM FIRINI", 81, 3.4f, true, 13, 2, 0xe8d8c0, 0x6b4421, 0xffe9c0, "Sıcak ekmek her saat"),
            D("manav", "MANAV NAİM", 94, 3.4f, true, 12, 1, 0xc7d3a4, 0x2c6e2f, 0xffffff, "Seçme! Hepsi seçme"),
            D("emlak", "ÇATLAK EMLAK", 106, 3.4f, true, 11, 4, 0xd6cfc4, 0x23416b, 0xffd34d, "Deniz görür (çatıdan)"),
            D("kus", "KUŞÇU DURSUN", -50, 16.6f, false, 11, 2, 0xcdd6da, 0x355d7c, 0xffffff, "Taklacı · Posta · Yem"),
            D("terzi", "TERZİ İĞNECİ", -37.8f, 16.6f, false, 12, 3, 0xe6d3c6, 0x6f3b72, 0xffffff, "Paça kısaltılır, laf uzatılır"),
            D("eczane", "ŞİFA ECZANESİ", -25, 16.6f, false, 12, 3, 0xdfe6de, 0xb01c2e, 0xffffff, "Nöbetçi (eczacı uyuyor)"),
            D("kirtasiye", "KIRTASİYE SİLGİ", -12.4f, 16.6f, false, 11.6f, 2, 0xefdca0, 0x1e6fa8, 0xffffff, "Fotokopi · Kaplık · Umut"),
            D("zabita", "ZABITA KARAKOLU", 72, 16.6f, false, 17, 2, 0xc5ced8, 0x24406e, 0xffffff, "Kavaklıdere Belediyesi"),
        };
        /// Yeni Mahalle'nin dükkânları: ilki silahçıdır (id), kalanı sokağa renk katar. Eski listeye eklenmez: eski mahallenin zar sırası değişmesin.
        public static readonly Dukkan[] YeniDukkanlar = {
            D("silahci", "SİLAHÇI ŞAKİR", 263, 16.6f, false, 14, 2, 0xb9a58a, 0x26332b, 0xffd34d, "Av · Poligon · Söz dinlemeyene satılmaz"),
            D("nalbur", "NALBUR VİDA", 254, 3.4f, true, 13, 2, 0xe0cfae, 0xc8501c, 0xffffff, "Bir vida eksiğiniz bizde"),
            D("kebap", "KEBAPÇI ŞİŞKO", 268.4f, 3.4f, true, 13, 3, 0xe9c9a4, 0x8f1d1d, 0xffe27a, "Közde patlıcan bedava"),
            D("oyuncak", "OYUNCAKÇI TOPAÇ", 282.6f, 3.4f, true, 13, 2, 0xc9dcea, 0x2b6fb3, 0xffffff, "Dokunan alır"),
            D("mobilya", "MOBİLYACI ÇEKYAT", 380.6f, 3.4f, true, 15, 2, 0xd9c7b2, 0x5a3f2a, 0xffe9c0, "Taksitle uyuyun"),
            D("lastik", "KASKÇI BAŞIBÜTÜN", 397.4f, 3.4f, true, 13, 2, 0xd4d9de, 0x1c1f26, 0xf2b91f, "Kafana göre"),
            D("tatli", "TATLICI ŞERBET", 414, 3.4f, true, 13, 3, 0xf3dcc0, 0xa3341f, 0xfff0d0, "Kaymaksız çıkmayın"),
            D("balik", "BALIKÇI PULLU", 446, 3.4f, true, 14, 2, 0xcfe0e4, 0x174a6e, 0xffffff, "Taze değilse sormayın"),
            D("cigkofte", "ÇİĞKÖFTECİ ACIMAZ", 462, 3.4f, true, 13, 2, 0xe8cdb2, 0xb3261e, 0xffffff, "Acı bizim işimiz") };
        public static Dukkan Dk(string id) { foreach (var d in Dukkanlar) if (d.id == id) return d; return null; }

        public const float EV_X = -31, EV_Z = -104.6f, EV_W = 10, EV_D = 8;         // oyuncunun gecekondusu (denize bakar)
        public const float EKREM_X = 148, EKREM_Z = 3.2f, EKREM_W = 22, EKREM_D = 16;
        public const float DURAK_X = 9.6f, DURAK_Z = 21.5f;
        public const float CESME_X = 28, CESME_Z = 36;
        public static readonly Vector3[] Banklar = { new Vector3(18, 30, .6f), new Vector3(38, 30, -.6f), new Vector3(18, 43, 2.4f), new Vector3(38, 43, -2.4f), new Vector3(28, 50.5f, Mathf.PI), new Vector3(12.5f, 46, 1.57f) };
        public static readonly List<Vector3> SahilBanklar = new List<Vector3>();

        public static readonly Adres[] Adresler = {
            new Adres("Çay ocağı", -12, 6), new Adres("Tombik Kafe", 13, 6), new Adres("Şifa Eczanesi", -25, 14), new Adres("Zabıta karakolu", 72, 14),
            new Adres("Döner Durmaz", 68, 6), new Adres("Halı saha", -95, 14), new Adres("Yokuşbaşı Sokak", -90, -94), new Adres("Seyir Sokak", 30, -146),
            new Adres("Çınarlı Sokak", 88, -94), new Adres("Kestane Sokak", 30, -48), new Adres("Dut Sokak", -95, -48), new Adres("Zirve Apartmanı", 88, -146),
            new Adres("Sahil iskelesi", 28, 116.5f), new Adres("Midyeci", 88, 116.5f), new Adres("Balıkçı barınağı", -96, 116.5f), new Adres("Egzozcu Ekrem", 148, 6),
            new Adres("Sanayi girişi", 122, -20), new Adres("Boş arsa", 210, 14), new Adres("Depolar", 208, 58), new Adres("Park", 28, 58), new Adres("Teras Sokak", -28, -146),
            new Adres("Silahçı Şakir", 264, 14), new Adres("Lunapark", 326, 66), new Adres("Rampa Parkı", 398, 14), new Adres("Bulut Sitesi", 335, 14), new Adres("Deniz Otel", 398, 66), new Adres("Liman", 272, 66),
            new Adres("Değirmen Sokak", 398, -40), new Adres("Köy meydanı", 272, -94), new Adres("Hasan Emmi'nin çiftliği", 462, -48), new Adres("Çamlı Koru", 398, -146), new Adres("Yeni Mahalle sahili", 460, 116.5f),
            new Adres("Ada meydanı", 148, 254), new Adres("Ada spor alanı", 272, 254), new Adres("Zeytinlik", 148, 306), new Adres("Ada köyü", 209, 306), new Adres("Martı Tepesi", 211, 358), new Adres("Fener Burnu", 300, 324) };

        static readonly string[] SokakX = { "Kavak Yokuşu", "Demirci Yokuşu", "Çeşme Yokuşu", "Asma Yokuşu", "Tepe Yokuşu", "Torna Sokak", "Kaynak Sokak", "Balon Sokak", "Rampa Sokak", "Harman Sokak", "Gündoğdu Sokak" };
        static readonly string[] SokakZ = { "Seyir Sokak", "Yokuşbaşı Sokak", "Kestane Sokak", "Kavaklıdere Çarşısı", "Park Sokak", "Sahil Yolu" }, SokakD = { "Harman Yolu", "Köy Yolu", "Değirmen Sokak", "Yeni Mahalle Caddesi", "Lunapark Caddesi", "Sahil Yolu" };
        static readonly string[] SokakA = { "Martı Kordonu", "Zeytin Sokak", "Tepe Altı Sokak" }, SokakB = { "Yosun Sokak", "Kiremit Yokuşu", "Palamut Yokuşu", "Fener Sokak" };
        public static string SokakAdi(Kenar k) => k.j == KIYI_J && !k.yatay ? "Martı Köprüsü" : k.j >= ADA_J ? k.yatay ? SokakA[k.j - ADA_J] : SokakB[k.i - ADA_I0] : k.yatay ? (k.i >= ESKI ? SokakD : SokakZ)[k.j] : SokakX[k.i];

        public static string YerAdi(float x, float z)
        {
            if (z > 121 && Mathf.Abs(x - KOPRU_X) < 8 && z < 246) return "Martı Köprüsü"; if (z > 205) { if (Hip(x - TEPE_X, z - TEPE_Z) < 32) return "Martı Tepesi"; if (Hip(x - FENER_X, z - FENER_Z) < 18) return "Fener Burnu"; if (AdaUzak(x, z) > -16) return "Martı Adası Sahili"; }
            else if (z > 121) return x > 246 ? "Yeni Mahalle Sahili" : x > 120 ? "Sanayi Sahili" : "Kavaklıdere Sahili";
            float en = 9; string ad = null;
            foreach (var k in Kenarlar)
            {
                float d = k.yatay ? (x >= k.x0 && x <= k.x1 ? Mathf.Abs(z - k.z0) : 99) : (z >= k.z0 && z <= k.z1 ? Mathf.Abs(x - k.x0) : 99);
                if (d < en - 0.5f) { en = d; ad = SokakAdi(k); }
            }
            if (ad != null && x > 122 && z < 100 && ad.StartsWith("Kav")) return "Sanayi Çarşısı";
            if (ad != null) return ad;
            for (int i = 0; i < VX.Length - 1; i++) for (int j = 0; j < HZ.Length - 1; j++) if (x > VX[i] && x < VX[i + 1] && z > HZ[j] && z < HZ[j + 1])
                    switch (Blok(i, j)) { case "park": return "Kavaklı Park"; case "halisaha": return "Halı Saha"; case "sanayi": case "depo": return "Sanayi"; case "arsa": return "Boş Arsa"; case "poligon": return "Şakir'in Poligonu"; case "liman": return "Liman"; case "site": return "Bulut Sitesi"; case "lunapark": return "Lunapark"; case "pist": return "Rampa Parkı"; case "otel": return "Deniz Otel"; case "tarla": return "Tarlalar"; case "ciftlik": return "Hasan Emmi'nin Çiftliği"; case "koru": return "Çamlı Koru"; case "adameydan": return "Ada Meydanı"; case "adakoy": return "Ada Köyü"; case "adaspor": return "Ada Spor Alanı"; case "zeytin": return "Zeytinlik"; case "bag": return "Üzüm Bağı"; default: return "Arka Bahçeler"; }
            if (z > 205) return z > 358 ? x < 176 ? "Ada Bostanı" : x > 246 ? "Balon Alanı" : "Martı Tepesi" : "Martı Adası";
            return "Mahalle Dışı";
        }

        // ---- Yol tarifi (ızgara üzerinde en kısa yol)
        public static int Dgm(int i, int j) => i * 10 + j;
        public static Vector2 DKonum(int n) => new Vector2(VX[n / 10], HZ[n % 10]);
        static readonly Dictionary<int, int[]> komsular = new Dictionary<int, int[]>();
        public static int[] Komsu(int n)
        {
            if (komsular.TryGetValue(n, out var r)) return r;
            int i = n / 10, j = n % 10; var l = new List<int>();
            if (DugumVar(i + 1, j)) l.Add(Dgm(i + 1, j)); if (DugumVar(i - 1, j)) l.Add(Dgm(i - 1, j));
            if (DikYol(i, j)) l.Add(Dgm(i, j + 1)); if (j > 0 && DikYol(i, j - 1)) l.Add(Dgm(i, j - 1));
            return komsular[n] = l.ToArray();
        }
        public static Kenar YakinKenar(float x, float z, out Vector2 p)
        {
            float e = 1e9f; Kenar r = null; p = default;
            foreach (var k in Kenarlar) { float px = Kis(x, k.x0, k.x1), pz = Kis(z, k.z0, k.z1), d = Hip(px - x, pz - z); if (d < e) { e = d; r = k; p = new Vector2(px, pz); } }
            return r;
        }
        public static List<Vector2> Rota(float x, float z, float hx, float hz)
        {
            var a = YakinKenar(x, z, out var pa); var b = YakinKenar(hx, hz, out var pb);
            var yol = new List<Vector2> { new Vector2(x, z), pa };
            if (a != b)
            {
                var uz = new Dictionary<int, float>(); var on = new Dictionary<int, int>(); var acik = new List<int>();
                int a2 = a.yatay ? Dgm(a.i + 1, a.j) : Dgm(a.i, a.j + 1), b2 = b.yatay ? Dgm(b.i + 1, b.j) : Dgm(b.i, b.j + 1);
                foreach (int n in new[] { Dgm(a.i, a.j), a2 }) { var p = DKonum(n); uz[n] = Mathf.Abs(p.x - pa.x) + Mathf.Abs(p.y - pa.y); acik.Add(n); }
                while (acik.Count > 0)
                {
                    int n = acik[0]; foreach (int m in acik) if (uz[m] < uz[n]) n = m;
                    acik.Remove(n); var p = DKonum(n);
                    foreach (int m in Komsu(n)) { var q = DKonum(m); float u = uz[n] + Mathf.Abs(p.x - q.x) + Mathf.Abs(p.y - q.y); if (!uz.TryGetValue(m, out float e) || e > u) { uz[m] = u; on[m] = n; if (!acik.Contains(m)) acik.Add(m); } }
                }
                int son = -1; float eb = 1e9f;
                foreach (int n in new[] { Dgm(b.i, b.j), b2 }) { var p = DKonum(n); float u = uz[n] + Mathf.Abs(p.x - pb.x) + Mathf.Abs(p.y - pb.y); if (u < eb) { eb = u; son = n; } }
                int yer = yol.Count; for (int n = son; ;) { yol.Insert(yer, DKonum(n)); if (!on.TryGetValue(n, out n)) break; }
            }
            yol.Add(pb); yol.Add(new Vector2(hx, hz));
            return yol;
        }
        public static float RotaUz(List<Vector2> r) { float t = 0; for (int i = 1; i < r.Count; i++) t += Vector2.Distance(r[i], r[i - 1]); return t; }

        // ---- Çarpışma: eksene paralel kutular + daireler, ızgaralı arama
        const float G8 = 12;
        static readonly Dictionary<int, List<Engel>> izg = new Dictionary<int, List<Engel>>();
        static int Hucre(float x, float z) => Mathf.FloorToInt(x / G8) + 1000 * Mathf.FloorToInt(z / G8);
        static void Ekle(Engel o, float x0, float z0, float x1, float z1)
        {
            for (int a = Mathf.FloorToInt(x0 / G8); a <= Mathf.FloorToInt(x1 / G8); a++) for (int b = Mathf.FloorToInt(z0 / G8); b <= Mathf.FloorToInt(z1 / G8); b++)
                { int h = a + 1000 * b; if (!izg.TryGetValue(h, out var l)) izg[h] = l = new List<Engel>(); l.Add(o); }
        }
        public static Engel KutuEkle(float x0, float z0, float x1, float z1, float ust = 99) { var o = new Engel { x0 = x0, z0 = z0, x1 = x1, z1 = z1, ust = ust }; Ekle(o, x0 - 1, z0 - 1, x1 + 1, z1 + 1); return o; }
        public static Engel DaireEkle(float x, float z, float r, float ust = 99) { var o = new Engel { daire = true, x = x, z = z, r = r, ust = ust }; Ekle(o, x - r - 1, z - r - 1, x + r + 1, z + r + 1); return o; }

        /// Konumu engellerden dışarı iter; çarpılan yüzeyin normali (yoksa sıfır).
        public static Vector2 Carp(ref float px, ref float pz, float r, float y = -99)
        {
            Vector2 n = default;
            if (izg.TryGetValue(Hucre(px, pz), out var l)) for (int q = 0; q < l.Count; q++)
                {
                    var o = l[q]; if (y > o.ust) continue;
                    if (o.daire) { float dx = px - o.x, dz = pz - o.z, d = Hip(dx, dz), t = o.r + r; if (d < t) { float u = d < 1e-4f ? 1 : d; px = o.x + dx / u * t; pz = o.z + dz / u * t; n = new Vector2(dx / u, dz / u); } }
                    else
                    {
                        float cx = Kis(px, o.x0, o.x1), cz = Kis(pz, o.z0, o.z1), dx = px - cx, dz = pz - cz, d = Hip(dx, dz);
                        if (d == 0)
                        {
                            float a = px - o.x0, b = o.x1 - px, c = pz - o.z0, e = o.z1 - pz, m = Mathf.Min(Mathf.Min(a, b), Mathf.Min(c, e));
                            if (m == a) { px = o.x0 - r; n = new Vector2(-1, 0); } else if (m == b) { px = o.x1 + r; n = new Vector2(1, 0); } else if (m == c) { pz = o.z0 - r; n = new Vector2(0, -1); } else { pz = o.z1 + r; n = new Vector2(0, 1); }
                        }
                        else if (d < r) { px = cx + dx / d * r; pz = cz + dz / d * r; n = new Vector2(dx / d, dz / d); }
                    }
                }
            if (px < SX0) { px = SX0; n = new Vector2(1, 0); } if (px > SX1) { px = SX1; n = new Vector2(-1, 0); } if (pz < SZ0) { pz = SZ0; n = new Vector2(0, 1); }
            if (pz > SZ1 && pz < ISKELE_Z1 + 20 && Mathf.Abs(px - ISKELE_X) < ISKELE_W / 2 + 0.6f) { px = Kis(px, ISKELE_X - ISKELE_W / 2 + r, ISKELE_X + ISKELE_W / 2 - r); if (pz > ISKELE_Z1 - 1) { pz = ISKELE_Z1 - 1; n = new Vector2(0, -1); } }
            // açık deniz: kıyıdan uzaklaşan zaten suya düşer; bu yalnız uçanlar için dış sınır
            if (pz > SZ1) { float ds = pz > 200 ? AdaUzak(px, pz) - 26 : -1; if (pz > ADA_SZ1) { pz = ADA_SZ1; n = new Vector2(0, -1); } if (ds > 0 && px < ADA_X - 90) { px += Mathf.Min(ds, 2); n = new Vector2(1, 0); } else if (ds > 0 && px > ADA_X + 90) { px -= Mathf.Min(ds, 2); n = new Vector2(-1, 0); } }
            return n;
        }

        /// Denize düşenin çıkacağı en yakın kıyı.
        public static Vector2 Kiyi(float x, float z, float r = .7f)
        {
            float kx, kz; if (z < 184) { kx = Kis(x, -118, 450); kz = 119.6f; if (Mathf.Abs(kx - 88) < 4) kx = 93.5f; }
            else { kx = x; kz = z; float dx = ADA_X - x, dz = ADA_Z - z, u = Mathf.Max(1, Hip(dx, dz)); for (int i = 0; i < 200 && (Taban(kx, kz) < -.35f || AdaUzak(kx, kz) > -10); i++) { kx += dx / u; kz += dz / u; } }
            for (int i = 0; i < 4; i++) Carp(ref kx, ref kz, r, Zemin(kx, kz) + .3f); return new Vector2(kx, kz);
        }

        static readonly HashSet<Engel> gorulen = new HashSet<Engel>();
        /// Işın–kutu: kamera ve görüş için. 0..1 arası en yakın çarpma oranı.
        public static float Isin(Vector3 a, Vector3 b)
        {
            float t = 1; Vector3 d = b - a; gorulen.Clear(); int n = Mathf.CeilToInt(Hip(d.x, d.z) / 5) + 1;
            for (int i = 0; i <= n; i++)
            {
                if (!izg.TryGetValue(Hucre(a.x + d.x * i / n, a.z + d.z * i / n), out var l)) continue;
                for (int q = 0; q < l.Count; q++)
                {
                    var o = l[q]; if (o.daire || !gorulen.Add(o)) continue;
                    float g = 0, c = 1;
                    if (Dilim(a.x, d.x, o.x0 - .15f, o.x1 + .15f, ref g, ref c) && Dilim(a.z, d.z, o.z0 - .15f, o.z1 + .15f, ref g, ref c) && Dilim(a.y, d.y, -50, o.ust, ref g, ref c) && g <= c && g < t) t = g;
                }
            }
            return t;
        }
        static bool Dilim(float p, float d, float lo, float hi, ref float a, ref float b)
        {
            if (Mathf.Abs(d) < 1e-6f) return p >= lo && p <= hi;
            float u = (lo - p) / d, v = (hi - p) / d; if (u > v) { float g = u; u = v; v = g; }
            if (u > a) a = u; if (v < b) b = v; return true;
        }

        static Harita()
        {
            for (int i = 0; i < VX.Length; i++) for (int j = 0; j < HZ.Length; j++)
                {
                    if (!DugumVar(i, j)) continue;
                    if (DugumVar(i + 1, j)) Kenarlar.Add(new Kenar { i = i, j = j, yatay = true, x0 = VX[i], z0 = HZ[j], x1 = VX[i + 1], z1 = HZ[j] });
                    if (DikYol(i, j)) Kenarlar.Add(new Kenar { i = i, j = j, yatay = false, x0 = VX[i], z0 = HZ[j], x1 = VX[i], z1 = HZ[j + 1] });
                }
            for (float x = -110; x < 488; x += 27) if (Mathf.Abs(x - ISKELE_X) > 6) SahilBanklar.Add(new Vector3(x, 120.4f, 0));
        }
    }

    /// Tekrarlanabilir rastgele sayı.
    public sealed class Zar
    {
        uint t; public Zar(uint tohum) { t = tohum; }
        public float F() { unchecked { t += 0x6D2B79F5; uint r = (t ^ (t >> 15)) * (1 | t); r = (r + (r ^ (r >> 7)) * (61 | r)) ^ r; return ((r ^ (r >> 14)) & 0xffffff) / 16777216f; } }
        public float Ar(float a, float b) => a + (b - a) * F();
        public int N(int n) => Mathf.Min(n - 1, (int)(F() * n));
        public T Sec<T>(params T[] a) => a[N(a.Length)];
        public bool Ol(float p) => F() < p;
    }
}
