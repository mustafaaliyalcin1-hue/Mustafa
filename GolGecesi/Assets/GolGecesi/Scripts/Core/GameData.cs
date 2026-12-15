using UnityEngine;

namespace GolGecesi
{
    /// Hayali takımlar. Gerçek kulüp/lig/oyuncu adı kullanılmaz.
    [System.Serializable]
    public class TeamInfo
    {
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
    public enum GfxLevel { Dusuk, Orta, Yuksek }

    public static class GameData
    {
        static Color H(string hex) { ColorUtility.TryParseHtmlString(hex, out var c); return c; }

        public static readonly TeamInfo[] Teams =
        {
            new TeamInfo("Demirkent Tilkileri", "DMK", H("#E8742C"), H("#1B1B1F"), H("#E8742C"), H("#3FBF6A"), Color.white, 0.62f),
            new TeamInfo("Mavikıyı Spor",       "MVK", H("#2D6FD8"), H("#F2F4F7"), H("#2D6FD8"), H("#F2C230"), Color.white, 0.60f),
            new TeamInfo("Çamlıvadi FK",        "ÇMV", H("#1F8A4C"), H("#F2F4F7"), H("#1F8A4C"), H("#8E44AD"), Color.white, 0.55f),
            new TeamInfo("Ayazlı Gençlik",      "AYZ", H("#F2F4F7"), H("#B3202A"), H("#B3202A"), H("#222831"), H("#B3202A"), 0.58f),
        };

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
        public static bool Sound { get => PlayerPrefs.GetInt("gg.snd", 1) == 1; set => PlayerPrefs.SetInt("gg.snd", value ? 1 : 0); }

        /// Komut satırı: -otomatik (iki takım da yapay zekâ), -cekim <klasör> (kare kare çekim)
        public static bool AutoPlay, MenuOnly, InputTest;
        public static string CaptureDir;
        public static float CaptureSeconds = 30f;
        public static float SimSeconds;   // -sim N: görüntüsüz hızlı maç, istatistik yazar

        public static void ReadArgs()
        {
            var args = System.Environment.GetCommandLineArgs();
            for (int i = 0; i < args.Length; i++)
            {
                if (args[i] == "-otomatik") AutoPlay = true;
                if (args[i] == "-menu") MenuOnly = true;
                if (args[i] == "-girdisinama") InputTest = true;
                if (args[i] == "-cekim" && i + 1 < args.Length) CaptureDir = args[i + 1];
                if (args[i] == "-sim" && i + 1 < args.Length) { float.TryParse(args[i + 1], System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out SimSeconds); AutoPlay = !InputTest && System.Array.IndexOf(args, "-girdisinama") < 0; }
                if (args[i] == "-sure" && i + 1 < args.Length) float.TryParse(args[i + 1], System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out CaptureSeconds);
            }
        }
    }
}
