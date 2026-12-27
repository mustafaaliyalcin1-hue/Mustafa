using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// Hareketler: dans, zeybek, alkış, şınav… N tuşu ya da telefondaki Eğlence. Yürüyünce biter; yakındaki mahalleli karşılık verir, odadaki arkadaşlar da görür.
    public static class Hareket_
    {
        static readonly (string ad, string ikon, Poz poz, float sn, string ses, string[] laf)[] L = {
            ("Oyna", Ikon.muzik, Poz.Dans, 8, "alkis", new[] { "Bu oğlan düğünsüz oynuyor!", "Müzik nerede?", "Ayak doğru, kol ayrı telden." }), ("Zeybek", Ikon.kus, Poz.Zeybek, 9, "davulYalniz", new[] { "Heeyt be!", "Efe gelmiş efe!", "Dizini kırma, taksiti var." }), ("Selam ver", Ikon.el, Poz.El, 3, "hey", new[] { "Aleyküm selam!", "Selam sana da!", "Kime el sallıyor bu?" }), ("Alkışla", Ikon.odul, Poz.Alkis, 5, "alkis", new[] { "Ne yaptım ki?", "Sağ olun, sağ olun.", "Bana mı bu?" }),
            ("Kahkaha at", Ikon.gulen, Poz.Kahkaha, 5, "kahkaha", new[] { "Neye gülüyor bu?", "Bana da anlat!", "Sinirden herhalde." }), ("Omuz silk", Ikon.kisi, Poz.Omuz, 4, "iska", new[] { "Ben de bilmiyorum.", "Kim bilir ki zaten.", "Aynen öyle." }), ("Pazu göster", Ikon.bilek, Poz.Kas, 5, "ihh", new[] { "O kaldırım taşı mı?", "Maşallah, nazar değmesin.", "Kolunda çanta izi var." }), ("Şınav çek", Ikon.yumruk, Poz.Sinav, 9, "ihh", new[] { "Yere ne düşürdün?", "Otuz bir, otuz bir buçuk…", "Kaldırımı mı itiyor?" }) };
        static int no = -1; static float t, lafT, sesT; static float bx, bz; public static bool Aktif => no >= 0; static readonly HashSet<Yaya> duydu = new HashSet<Yaya>();
        public static void Kur() { Olay.Dinle("oyunBasladi", () => no = -1); Olay.Dinle("isBasladi", Birak); Test.Ekle("hareket", a => { if (a.Length > 1) Yap(int.Parse(a[1])); else Ac(); }); Test.Deger("hareket", () => no); }
        static bool Olur => G.OyuncuOzgur && G.isAdi == null && !Kavga.aktif && Oyuncu.mod == Mod.Yaya && Oyuncu.sirt == null && !Lunapark.Bindi && !Foto.Aktif && !Oyuncu.havada;
        public static void Ac()
        {
            if (G.mesgul > 0) return; if (!Olur) { Arayuz.KisaMesaj("Şimdi sırası değil. Önce ayağın yere bassın, işin bitsin.", 2); return; } var p = Arayuz.PencereAc("Hareketler", true, 420); for (int i = 0; i < L.Length; i++) { int n = i; Arayuz.Dugme(p.ic, L[i].ad, () => { p.Kapat(); Yap(n); }, Dt.Normal, L[i].ikon, Girdi.mobil ? null : (i + 1).ToString()); } p.rakam = r => { if (r <= L.Length) { p.Kapat(); Yap(r - 1); } }; p.Yenile();
        }
        static void Yap(int n) { if (Oyuncu.mod != Mod.Yaya || G.isAdi != null) return; Silah.Kaldir(); no = n; t = 0; lafT = .9f; sesT = 0; bx = Oyuncu.x; bz = Oyuncu.z; duydu.Clear(); Oyuncu.ozel = L[n].poz; Oyuncu.ozelAyar = default; Olay.Yay("eglence", "hareket"); var k = G.k.eglence; if (k.hareketGun != G.k.gun) { k.hareketGun = G.k.gun; k.hareket = 0; } }
        public static void Birak() { if (no < 0) return; no = -1; Oyuncu.ozel = null; Oyuncu.ozelAyar = default; }
        public static void Adim(float dt)
        {
            if (no < 0) { if (Girdi.Bas(Tus.Hareket) && G.OyuncuOzgur) Ac(); return; } var q = L[no]; t += dt; if (t > q.sn || Oyuncu.mod != Mod.Yaya || G.isAdi != null || Kavga.aktif || Oyuncu.havada || Harita.Hip(Oyuncu.x - bx, Oyuncu.z - bz) > .7f || Oyuncu.ozel != q.poz) { bool b = Oyuncu.ozel == q.poz; no = -1; if (b) { Oyuncu.ozel = null; Oyuncu.ozelAyar = default; } return; }
            if ((sesT -= dt) <= 0) { sesT = q.poz == Poz.Sinav || q.poz == Poz.Kahkaha ? 1.5f : 3; Ses.Cal(q.ses, .7f); } if ((lafT -= dt) > 0) return; lafT = 1.6f; Yaya y = null; float en = 9; foreach (var p in Yayalar.hepsi) { if (!p.acik || duydu.Contains(p) || p.hal != Yayalar.Hal.Yuru && p.hal != Yayalar.Hal.Dur) continue; float u = G.Uzak(p.x, p.z); if (u < en) { en = u; y = p; } } if (y == null) return;
            duydu.Add(y); if (y.hal == Yayalar.Hal.Yuru && y.soh == null) { y.hal = Yayalar.Hal.Dur; y.sure = 2.2f; } Konusma.Balon(() => y.Yer, G.Sec(q.laf), 1.9f); var k = G.k.eglence; if (k.hareket < 5) { k.hareket++; G.Itibar(1, "Mahalleyi güldürdün"); }
        }
    }
}
