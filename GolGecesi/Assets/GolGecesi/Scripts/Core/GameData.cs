using UnityEngine;

namespace GolGecesi
{
    /// Hayali takımlar. Gerçek kulüp/lig/oyuncu adı kullanılmaz.
    [System.Serializable]
    public enum KitPattern { Duz, Cubuklu, Yarim, Yatay }

    public class TeamInfo
    {
        public KitPattern pattern = KitPattern.Duz;
        public Color shirt2;            // desen / kol rengi
        public TeamInfo Kit(KitPattern p, Color c2) { pattern = p; shirt2 = c2; return this; }

        public string name;
        public string shortName;
        public Color shirt;
        public Color shorts;
        public Color socks;
        public Color keeper;
        public Color number;
        public float rating; // 0..1, yapay zekâ gücüne eklenir

        public TeamInfo(string name, string shortName, Color shirt, Color shorts, Color socks, Color keeper, Color number, float rating)
        {
            this.name = name; this.shortName = shortName; this.shirt = shirt; this.shorts = shorts;
            this.socks = socks; this.keeper = keeper; this.number = number; this.rating = rating;
        }
    }

    public enum Difficulty { Kolay, Orta, Zor }
    public enum CamMode { TV, Yakin }
    /// Maç berabere biterse: berabere kalsın, altın gol uzatması (sonra penaltı) ya da doğrudan seri penaltı
    public enum DrawRule { Berabere, AltinGol, Penaltilar }
    public enum GfxLevel { Dusuk, Orta, Yuksek }

    public static class GameData
    {
        static Color H(string hex) { ColorUtility.TryParseHtmlString(hex, out var c); return c; }

        // Süper Lig kulüpleri (kullanıcı istedi). Yalnızca isim + forma renkleri; arma/logo yok. Amedspor eklenmeyecek.
        // Oyuncu adları hayalîdir. (Mağazada yayımlamak için kulüplerden lisans gerekir.)
        public static readonly TeamInfo[] Teams =
        {
            //            ad                         kısa    forma           şort            tozluk          kaleci          numara          güç
            new TeamInfo("Galatasaray",            "GS",   H("#A90432"), H("#A90432"), H("#FDB913"), H("#2B2B2B"), H("#FDB913"), 0.80f).Kit(KitPattern.Yarim, H("#FDB913")),
            new TeamInfo("Fenerbahçe",             "FB",   H("#FFE100"), H("#0A2463"), H("#0A2463"), H("#2E8B57"), H("#0A2463"), 0.79f).Kit(KitPattern.Cubuklu, H("#0A2463")),
            new TeamInfo("Beşiktaş",               "BJK",  H("#F5F5F5"), H("#141414"), H("#141414"), H("#E8742C"), H("#141414"), 0.75f),
            new TeamInfo("Trabzonspor",            "TS",   H("#7A1430"), H("#7A1430"), H("#5DA9E9"), H("#F2C230"), H("#5DA9E9"), 0.72f).Kit(KitPattern.Yarim, H("#5DA9E9")),
            new TeamInfo("Başakşehir",             "İBFK", H("#F26522"), H("#0B2A5B"), H("#F26522"), H("#3FBF6A"), H("#0B2A5B"), 0.66f),
            new TeamInfo("Samsunspor",             "SAM",  H("#E30A17"), H("#F5F5F5"), H("#E30A17"), H("#222831"), Color.white, 0.64f),
            new TeamInfo("Göztepe",                "GÖZ",  H("#FFD200"), H("#D71920"), H("#D71920"), H("#1D4E89"), H("#D71920"), 0.62f).Kit(KitPattern.Yarim, H("#D71920")),
            new TeamInfo("Kasımpaşa",              "KAS",  H("#1A2C5B"), H("#1A2C5B"), H("#F5F5F5"), H("#F2C230"), Color.white, 0.60f).Kit(KitPattern.Yatay, H("#F5F5F5")),
            new TeamInfo("Konyaspor",              "KON",  H("#00843D"), H("#F5F5F5"), H("#00843D"), H("#222831"), Color.white, 0.61f),
            new TeamInfo("Antalyaspor",            "ANT",  H("#E2001A"), H("#F5F5F5"), H("#F5F5F5"), H("#1D4E89"), Color.white, 0.60f),
            new TeamInfo("Kayserispor",            "KAY",  H("#FFD100"), H("#C8102E"), H("#C8102E"), H("#222831"), H("#C8102E"), 0.58f).Kit(KitPattern.Cubuklu, H("#C8102E")),
            new TeamInfo("Alanyaspor",             "ALN",  H("#F7941D"), H("#00843D"), H("#F7941D"), H("#222831"), H("#00843D"), 0.60f),
            new TeamInfo("Çaykur Rizespor",        "RİZ",  H("#007A3D"), H("#0057A8"), H("#007A3D"), H("#F2C230"), Color.white, 0.59f),
            new TeamInfo("Gaziantep FK",           "GFK",  H("#C8102E"), H("#141414"), H("#C8102E"), H("#F2C230"), Color.white, 0.59f),
            new TeamInfo("Eyüpspor",               "EYP",  H("#5B2C83"), H("#FFD200"), H("#5B2C83"), H("#2E8B57"), H("#FFD200"), 0.60f),
            new TeamInfo("Kocaelispor",            "KOC",  H("#00843D"), H("#141414"), H("#141414"), H("#F2C230"), Color.white, 0.58f),
            new TeamInfo("Gençlerbirliği",         "GNÇ",  H("#C8102E"), H("#141414"), H("#141414"), H("#F5F5F5"), Color.white, 0.57f).Kit(KitPattern.Yarim, H("#141414")),
            new TeamInfo("Fatih Karagümrük",       "FKG",  H("#C8102E"), H("#141414"), H("#C8102E"), H("#1D4E89"), Color.white, 0.57f).Kit(KitPattern.Cubuklu, H("#141414")),
        };

        /// İki forma birbirine çok benziyorsa deplasman takımı ikinci formasını giyer.
        public static TeamInfo AwayKit(TeamInfo home, TeamInfo away)
        {
            float Dist(Color a, Color b) => Mathf.Abs(a.r - b.r) + Mathf.Abs(a.g - b.g) + Mathf.Abs(a.b - b.b);
            if (Dist(home.shirt, away.shirt) > 0.55f) return away;
            bool light = away.shirt.grayscale > 0.6f;
            Color alt = light ? new Color(0.1f, 0.11f, 0.14f) : new Color(0.96f, 0.96f, 0.96f);
            if (Dist(home.shirt, alt) < 0.55f) alt = new Color(0.12f, 0.2f, 0.45f);
            return new TeamInfo(away.name, away.shortName, alt, alt, away.socks, away.keeper,
                alt.grayscale > 0.6f ? away.shirt : Color.white, away.rating);
        }

        static readonly string[] FirstNames = { "Arda", "Bora", "Cem", "Deniz", "Emre", "Ferit", "Göktuğ", "Halil", "İlker", "Kaan", "Levent", "Mert",
            "Nazım", "Oğuz", "Rıza", "Selim", "Tarık", "Umut", "Volkan", "Yiğit", "Zafer", "Batu", "Ozan", "Sarp", "Egemen", "Koray", "Çağan", "Doruk" };
        static readonly string[] LastNames = { "Akdoğan", "Balkaya", "Cevizli", "Demirtaşlı", "Erkol", "Fındıkçı", "Gürsoylu", "Harmancı", "Ilgaz", "Karaçam",
            "Leventoğlu", "Mermerci", "Narlı", "Oranlı", "Pekkan", "Sarıyıldız", "Tepeören", "Ulusoylu", "Yamaçlı", "Zeytinci", "Karayel", "Akıncıoğlu" };

        public static string PlayerName(int teamIdx, int number)
        {
            int a = (teamIdx * 7919 + number * 104729) & 0x7fffffff;
            int b = (teamIdx * 31337 + number * 7) & 0x7fffffff;
            return FirstNames[a % FirstNames.Length] + " " + LastNames[b % LastNames.Length];
        }

        // Ayarlar (PlayerPrefs)
        public static int HomeTeam { get => PlayerPrefs.GetInt("gg.home", 0); set => PlayerPrefs.SetInt("gg.home", value); }
        public static int AwayTeam { get => PlayerPrefs.GetInt("gg.away", 1); set => PlayerPrefs.SetInt("gg.away", value); }
        public static Difficulty Diff { get => (Difficulty)PlayerPrefs.GetInt("gg.diff", 1); set => PlayerPrefs.SetInt("gg.diff", (int)value); }
        public static CamMode Cam { get => (CamMode)PlayerPrefs.GetInt("gg.cam", 0); set => PlayerPrefs.SetInt("gg.cam", (int)value); }
        public static GfxLevel Gfx
        {
            get => (GfxLevel)PlayerPrefs.GetInt("gg.gfx", Application.isMobilePlatform ? 1 : 2);
            set => PlayerPrefs.SetInt("gg.gfx", (int)value);
        }
        /// Maç süresi (gerçek dakika, iki devre toplamı)
        public static int MatchMinutes { get => PlayerPrefs.GetInt("gg.min", 4); set => PlayerPrefs.SetInt("gg.min", value); }
        public static bool Replay { get => PlayerPrefs.GetInt("gg.tekrar", 1) == 1; set => PlayerPrefs.SetInt("gg.tekrar", value ? 1 : 0); }
        public static DrawRule Draw { get => (DrawRule)PlayerPrefs.GetInt("gg.beraber", 0); set => PlayerPrefs.SetInt("gg.beraber", (int)value); }
        public static bool Sound { get => PlayerPrefs.GetInt("gg.snd", 1) == 1; set => PlayerPrefs.SetInt("gg.snd", value ? 1 : 0); }

        /// Komut satırı: -otomatik (iki takım da yapay zekâ), -cekim <klasör> (kare kare çekim)
        public static bool Showcase;   // -vitrin: oyuncuya yakın tanıtım kamerası
        public static bool AutoPlay, MenuOnly, InputTest;
        public static bool ControlsDemo;
        public static bool SkillDemo;       // -calimlar: girdi testinde yalnızca çalımlar, rakip müdahale etmez (çekim)    // -kontroller: menüde Kontroller ekranını sekme sekme göster (çekim)
        public static string TestRestart;   // -durantop penalti|serbest|korner|penaltikaleci: girdi testinde duran top kur
        /// Girdi testi günlüğü
        public static void T(string s) { if (InputTest) Debug.Log($"[HAREKET] {Time.time:0.00} " + s); }
        public static string CaptureDir;
        public static float CaptureSeconds = 30f;
        public static float SimSeconds;
        public static bool LocalHost, LocalJoin;   // -yerelhost / -yerelkatil: hizmetsiz doğrudan online testi
        public static int AutoStartPlayers;
        public static bool OneVsOne;   // -bire1: online testinde 1'e 1 oda
        public static bool RealTime;
        public static bool CloudHost; public static string CloudJoin; // -odakur / -odakatil KOD: gerçek oda testi                // -gercekzaman: çekimde zamanı sabitleme (ağ testi)        // -otobasla N: odada N kişi olunca ev sahibi başlatır   // -sim N: görüntüsüz hızlı maç, istatistik yazar

        public static void ReadArgs()
        {
            var list = new System.Collections.Generic.List<string>(System.Environment.GetCommandLineArgs());
            // tarayıcıda test bayrakları adres satırından: ?odakur&otobasla=2&girdisinama
            string url = Application.absoluteURL ?? "";
            int q = url.IndexOf('?');
            if (q >= 0)
                foreach (var kv in url.Substring(q + 1).Split('&'))
                {
                    var parts = kv.Split('=');
                    if (parts[0] == "oda" || parts[0].Length == 0) continue;
                    list.Add("-" + parts[0]);
                    if (parts.Length > 1) list.Add(System.Uri.UnescapeDataString(parts[1]));
                }
            var args = list.ToArray();
            for (int i = 0; i < args.Length; i++)
            {
                if (args[i] == "-otomatik") AutoPlay = true;
                if (args[i] == "-menu") MenuOnly = true;
                if (args[i] == "-vitrin") Showcase = true;
                if (args[i] == "-ilkel") FootballerBody.ForcePrimitive = true;
                if (args[i] == "-yakin") PlayerPrefs.SetInt("gg.cam", 1);
                if (args[i] == "-girdisinama") InputTest = true;
                if (args[i] == "-calimlar") { SkillDemo = true; InputTest = true; }
                if (args[i] == "-kontroller") { ControlsDemo = true; MenuOnly = true; }
                if (args[i] == "-durantop" && i + 1 < args.Length) { TestRestart = args[i + 1]; InputTest = true; }
                if (args[i] == "-beraberlik" && i + 1 < args.Length) Draw = args[i + 1] == "altin" ? DrawRule.AltinGol : args[i + 1] == "penalti" ? DrawRule.Penaltilar : DrawRule.Berabere;
                if (args[i] == "-yerelhost") LocalHost = true;
                if (args[i] == "-bire1") OneVsOne = true;
                if (args[i] == "-gercekzaman") RealTime = true;
                if (args[i] == "-odakur") CloudHost = true;
                if (args[i] == "-odakatil" && i + 1 < args.Length) CloudJoin = args[i + 1];
                if (args[i] == "-yerelkatil") LocalJoin = true;
                if (args[i] == "-otobasla" && i + 1 < args.Length) int.TryParse(args[i + 1], out AutoStartPlayers);
                if (args[i] == "-cekim" && i + 1 < args.Length) CaptureDir = args[i + 1];
                if (args[i] == "-sim" && i + 1 < args.Length) { float.TryParse(args[i + 1], System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out SimSeconds); AutoPlay = !InputTest && System.Array.IndexOf(args, "-girdisinama") < 0; }
                if (args[i] == "-sure" && i + 1 < args.Length) float.TryParse(args[i + 1], System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out CaptureSeconds);
            }
        }
    }
}
