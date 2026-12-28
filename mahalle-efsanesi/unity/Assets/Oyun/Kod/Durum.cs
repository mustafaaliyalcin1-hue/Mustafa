using System;
using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    // ---- Kaydedilen veri (JsonUtility). Her sistemin alt sınıfı (KBorc, KDefne…) o sistemin kendi dosyasında durur.
    [Serializable] public class KBildirim { public int g; public float s; public string b, m, t; public bool y; }
    [Serializable] public class KHesap { public int g; public float s; public int n; public string neden; }
    [Serializable] public class KSoguk { public string ad; public float saat; }
    [Serializable] public class KMotor { public int tip; public bool var; public float x = -43.6f, z = 6.1f, yon = 1.5708f; public int renk = 0x5aa6c8, hiz, fren, lastik, egzoz, neon, korna; }
    [Serializable] public class KGor { public string sacTip = "dik"; public int sac = 0x20140e, biyik, sakal, ust = 0x8e2f2b, sapka, gozluk, tip, alt, taki; }
    [Serializable] public class KRekor { public float drift, teker, ucus; }
    [Serializable] public class Kayit
    {
        public int v = 1, uyum, gun = 1, para = 180, itibar; public float saat = 8.2f, tok = 78, su = 82, uyku = 92, ox = -44, oz = 5.2f, oyon = .4f;
        public KMotor motor = new KMotor(); public KGor gor = new KGor(); public KRekor rekor = new KRekor();
        public List<KBildirim> bildirim = new List<KBildirim>(); public List<KHesap> hesap = new List<KHesap>(); public List<KSoguk> soguk = new List<KSoguk>(); public List<string> isaret = new List<string>();
        public KYasam yasam = new KYasam(); public KBorc borc = new KBorc(); public KRehber rehber = new KRehber(); public KIs is_ = new KIs(); public KDefne defne = new KDefne(); public KZabita zabita = new KZabita(); public KCete cete = new KCete(); public KYaris yaris = new KYaris(); public KEv ev = new KEv(); public KKus kus = new KKus(); public KModifiye modifiye = new KModifiye(); public KGaraj garaj = new KGaraj(); public KRampa rampa = new KRampa(); public KSilah silah = new KSilah(); public KKopek kopek = new KKopek(); public KBalik balik = new KBalik(); public KTavuk tavuk = new KTavuk(); public KBilek bilek = new KBilek(); public KTerzi terzi = new KTerzi(); public int radyo; public KMac mac = new KMac(); public KHalay halay = new KHalay(); public KEglence eglence = new KEglence();
    }
    [Serializable] public class Ayar { public float ses = .8f, muzik = .35f, hassas = 1; public int kalite = -1, kam = 3; public string ad = "", oda = ""; }   // kalite: −1 otomatik, 0 hızlı, 1 orta, 2 güzel · kam: 3 arkadan, 1 kendi gözün

    public struct Hareket { public int n; public string neden; }                       // "para" ve "itibar" olaylarının verisi
    public struct Numara { public string ad, tur; public int puan; public float deger; }  // "numara" olayı: drift, teker, ucus

    /// Ortak durum. Oyun saati yalnızca G.dt / G.t ile akar.
    public static class G
    {
        public static Kayit k = new Kayit(); public static Ayar ayar = new Ayar();
        public static float t, dt; public static int kare;
        public static bool basladi;      // menü geçildi, oyun oynanıyor
        public static int mesgul;        // >0: konuşma/pencere açık; dünya akar, oyuncu girdisi kesik
        public static int duraklat;      // >0: telefon/duraklatma; dünya durur
        public static bool kilit;        // sahne: oyuncu kıpırdamaz
        public static bool icerde;       // evin içinde
        public static bool test;         // deneme betiği çalışıyor: uzun beklemeler kısalır
        public static string isAdi;      // o an süren iş ("raf", "cay", "taksi", "yaris", "kavga", "bulusma") ya da null
        public static bool UiAcik => mesgul > 0 || duraklat > 0;
        public static bool OyuncuOzgur => basladi && mesgul == 0 && duraklat == 0 && !kilit;

        const string AD = "mahalle-efsanesi:kayit", AYAR = "mahalle-efsanesi:ayar"; public static bool kilitKayit;
        public static bool KayitVar() { var s = Kopru.Oku(AD); return !string.IsNullOrEmpty(s) && s.Contains("\"v\":1"); }
        public static void AyarOku() { var s = Kopru.Oku(AYAR); if (!string.IsNullOrEmpty(s)) try { JsonUtility.FromJsonOverwrite(s, ayar); } catch { ayar = new Ayar(); } }
        public static void AyarYaz() => Kopru.Yaz(AYAR, JsonUtility.ToJson(ayar));
        public static void Yukle(bool yeni) { k = new Kayit { uyum = 1 }; if (yeni) return; var s = Kopru.Oku(AD); if (string.IsNullOrEmpty(s)) return; try { k = new Kayit(); JsonUtility.FromJsonOverwrite(s, k); Uyarla(); } catch (Exception e) { Debug.LogWarning("Kayıt okunamadı: " + e.Message); k = new Kayit { uyum = 1 }; } }
        /// Eski kayıt (5 taksit, fabrika rengi kırmızı) → yeni düzen: ödenenler sayılır, son taksit kalmışsa yine bir taksit kalır, boyanmamış motor yeni fabrika rengini alır.
        static void Uyarla()
        {
            if (k.uyum >= 1) return; k.uyum = 1; int n = Borc.TAKSIT_N; if (k.borc.odenen >= 5) k.borc.odenen = n; else if (k.borc.odenen >= n) k.borc.odenen = n - 1;
            void Boya(KMotor m) { if (m != null && m.tip == 0 && m.renk == 0xc8362b) m.renk = 0x5aa6c8; } Boya(k.motor); Boya(k.garaj.asil); foreach (var m in k.garaj.l) Boya(m);
        }
        public static bool Kaydet() { if (!basladi || kilitKayit) return false; Olay.Yay("kaydet"); Kopru.Yaz(AD, JsonUtility.ToJson(k)); return true; }
        public static void Sil() => Kopru.Sil(AD);

        public static readonly (int puan, string ad, string soz)[] RUTBE = {
            (0, "Yeni Yetme", ""), (60, "Bizim Oğlan", "Çaycı artık adını biliyor."), (170, "Delikanlı", "Bakkal veresiyeyi düşünüyor (vermiyor ama düşünüyor)."), (340, "Birader", "Teyzeler camdan selam veriyor."),
            (620, "Abi", "Artık herkes sana \"abi\" diyor. Senden büyükler bile."), (1100, "Mahalle Efsanesi", "Hakkında türkü yakıldı. Nakaratı biraz zayıf.") };
        public static int Rutbe(int n) { int r = 0; for (int i = 0; i < RUTBE.Length; i++) if (n >= RUTBE[i].puan) r = i; return r; }

        public static void Para(int n, string neden) { if (n == 0) return; k.para += n; k.hesap.Insert(0, new KHesap { g = k.gun, s = k.saat, n = n, neden = neden }); if (k.hesap.Count > 40) k.hesap.RemoveAt(40); Olay.Yay("para", new Hareket { n = n, neden = neden }); }
        public static void Itibar(int n, string neden)
        {
            int e = Rutbe(k.itibar); k.itibar = Mathf.Max(0, k.itibar + n); int y = Rutbe(k.itibar); Olay.Yay("itibar", new Hareket { n = n, neden = neden });
            if (y > e) { Bildir("Yeni unvan: " + RUTBE[y].ad, RUTBE[y].soz, Ikon.odul); Olay.Yay("rutbe", y); }
        }
        public static void Bildir(string baslik, string metin = "", string ikon = null) { var b = new KBildirim { g = k.gun, s = k.saat, b = baslik, m = metin, t = ikon ?? Ikon.zil, y = true }; k.bildirim.Insert(0, b); if (k.bildirim.Count > 40) k.bildirim.RemoveAt(40); Olay.Yay("bildirim", b); }

        // ---- Bekleme süreleri (oyun saati cinsinden)
        public static float Simdi => k.gun * 24 + k.saat;
        public static float Soguk(string id) { foreach (var q in k.soguk) if (q.ad == id) return Mathf.Max(0, q.saat - Simdi); return 0; }
        public static void Sogut(string id, float saat) { foreach (var q in k.soguk) if (q.ad == id) { q.saat = Simdi + saat; return; } k.soguk.Add(new KSoguk { ad = id, saat = Simdi + saat }); }
        /// Bir defalık olaylar için kalıcı işaret.
        public static bool Isaret(string ad) => k.isaret.Contains(ad);
        public static void IsaretKoy(string ad) { if (!k.isaret.Contains(ad)) k.isaret.Add(ad); }

        // ---- Yazı yardımcıları
        public static string Sayi(int n) { var s = Mathf.Abs(n).ToString(); for (int i = s.Length - 3; i > 0; i -= 3) s = s.Insert(i, "."); return (n < 0 ? "−" : "") + s; }
        public static string Tl(int n) => Sayi(n) + " TL";
        public static string SaatYaz(float s) { s = ((s % 24) + 24) % 24; int d = (int)((s % 1) * 60 / 5) * 5; return ((int)s).ToString("00") + ":" + d.ToString("00"); }
        public static string Ondalik(float f) => ((int)f) + "," + (int)(Mathf.Abs(f) * 10 % 10);
        /// İşaret daha önce konmamışsa koyar ve true döner (bir kerelik ödüller).
        public static bool IsaretKoyduysa(string s) { if (Isaret(s)) return false; IsaretKoy(s); return true; }
        public static T Sec<T>(params T[] a) => a[UnityEngine.Random.Range(0, a.Length)];
        public static float Ras(float a, float b) => UnityEngine.Random.Range(a, b);
        public static float Uzak(float x, float z) => Harita.Hip(Oyuncu.x - x, Oyuncu.z - z);
    }

    /// Sistemler arası haberleşme. Olay adları SOZLESME.md'de.
    public static class Olay
    {
        static readonly Dictionary<string, List<Action<object>>> d = new Dictionary<string, List<Action<object>>>();
        public static void Dinle(string ad, Action<object> f) { if (!d.TryGetValue(ad, out var l)) d[ad] = l = new List<Action<object>>(); l.Add(f); }
        public static void Dinle(string ad, Action f) => Dinle(ad, _ => f());
        public static void Yay(string ad, object veri = null) { if (!d.TryGetValue(ad, out var l)) return; for (int i = 0; i < l.Count; i++) try { l[i](veri); } catch (Exception e) { Debug.LogException(e); } }
    }
}
