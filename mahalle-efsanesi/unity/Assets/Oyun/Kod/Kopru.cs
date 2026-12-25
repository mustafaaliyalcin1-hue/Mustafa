using System.Runtime.InteropServices;
using UnityEngine;

namespace Mahalle
{
    /// Tarayıcı köprüsü: localStorage, dokunmatik mi, titreşim, güvenli alan. Tarayıcı dışında yedekleri çalışır.
    public static class Kopru
    {
#if UNITY_WEBGL && !UNITY_EDITOR
        [DllImport("__Internal")] static extern void MK_Yaz(string k, string v);
        [DllImport("__Internal")] static extern string MK_Oku(string k);
        [DllImport("__Internal")] static extern void MK_Sil(string k);
        [DllImport("__Internal")] static extern int MK_Dokunmatik();
        [DllImport("__Internal")] static extern float MK_Dpr();
        [DllImport("__Internal")] static extern float MK_Guvenli(int i);
        [DllImport("__Internal")] static extern void MK_Titret(int ms);
        [DllImport("__Internal")] static extern string MK_Adres();
        [DllImport("__Internal")] static extern void MK_TamEkran();
        [DllImport("__Internal")] static extern void MK_Hazir();
        [DllImport("__Internal")] static extern void MK_Ilerleme(float o, string s);
        [DllImport("__Internal")] static extern void MK_Imlec(int kilit);
        public static void Yaz(string k, string v) => MK_Yaz(k, v);
        public static string Oku(string k) => MK_Oku(k);
        public static void Sil(string k) => MK_Sil(k);
        public static bool Dokunmatik() => MK_Dokunmatik() != 0;
        public static float Dpr() => Mathf.Max(1, MK_Dpr());
        public static Vector4 Guvenli() => new Vector4(MK_Guvenli(0), MK_Guvenli(1), MK_Guvenli(2), MK_Guvenli(3));
        public static void Titret(int ms) => MK_Titret(ms);
        public static string Adres() => MK_Adres();
        public static void TamEkran() => MK_TamEkran();
        public static void Hazir() => MK_Hazir();
        public static void Ilerleme(float o, string s) => MK_Ilerleme(o, s);
        public static void Imlec(bool kilit) => MK_Imlec(kilit ? 1 : 0);
        public const bool Tarayici = true;
#else
        public static void Yaz(string k, string v) { PlayerPrefs.SetString(k, v); PlayerPrefs.Save(); }
        public static string Oku(string k) => PlayerPrefs.GetString(k, "");
        public static void Sil(string k) => PlayerPrefs.DeleteKey(k);
        static string Arg(string ad) { var a = System.Environment.GetCommandLineArgs(); for (int i = 0; i < a.Length - 1; i++) if (a[i] == ad) return a[i + 1]; return ""; }
        public static bool Dokunmatik() => Arg("-dokunmatik") == "1";
        public static float Dpr() => float.TryParse(Arg("-dpr"), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var d) ? d : 1;
        public static Vector4 Guvenli() => Vector4.zero;
        public static void Titret(int ms) { }
        public static string Adres() => Arg("-adres");
        public static void TamEkran() => Screen.fullScreen = !Screen.fullScreen;
        public static void Hazir() { }
        public static void Ilerleme(float o, string s) { }
        public static void Imlec(bool kilit) { }
        public const bool Tarayici = false;
#endif
    }
}
