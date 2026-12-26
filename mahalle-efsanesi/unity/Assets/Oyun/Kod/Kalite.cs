using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Mahalle
{
    /// Görüntü kalitesi. G.ayar.kalite: −1 otomatik, 0 hızlı, 1 orta, 2 güzel. duzey: şu an geçerli olan (öteki dosyalar bunu okur).
    /// Otomatik ayar yedi ince kademe arasında gezer; kare süresini 2 saniyelik pencerelerle ölçer, yükseltme tutmazsa o kademeyi uzun süre denemez.
    public static class Kalite
    {
        public static int duzey = 2;
        public static int kademe;   // 0 en güzel … 6 en hızlı

        struct K
        {
            public int duzey, msaa, harita, parca; public float olcek, golge, uzak; public bool parlama;
            public K(int duzey, float olcek, float golge, float uzak, int msaa, int harita, int parca, bool parlama)
            { this.duzey = duzey; this.olcek = olcek; this.golge = golge; this.uzak = uzak; this.msaa = msaa; this.harita = harita; this.parca = parca; this.parlama = parlama; }
        }
        static readonly K[] TABLO =
        {
            //    düzey ölçek  gölge uzak msaa harita parça bloom
            new K(2, 1.00f, 85, 900, 4, 2048, 2, true),
            new K(2, 1.00f, 70, 900, 2, 2048, 2, true),
            new K(1, 0.90f, 58, 700, 2, 2048, 1, true),
            new K(1, 0.80f, 46, 640, 2, 1024, 1, true),
            new K(0, 0.72f, 36, 520, 1, 1024, 1, false),
            new K(0, 0.62f, 26, 430, 1, 1024, 1, false),
            new K(0, 0.52f, 14, 360, 1, 1024, 1, false),
        };

        static UniversalRenderPipelineAsset boru; static float golge = 85;
        static float son, topla, ara = 1; static int kare, yavas;              // ölçüm penceresi
        static float hedefMs, ilkOrt, yasakBitis, yasakSure; static int enIyi, iyi, dusus, ilkKademe, denenen, denenenKac, yasak;

        public static void Kur()
        {
            boru = UniversalRenderPipeline.asset; Uygula();
            Test.Ekle("kalite", a => { G.ayar.kalite = int.Parse(a[1]); Uygula(); });
            Test.Deger("kalitedz", () => duzey);
            Test.Deger("kademe", () => kademe);
            Test.Ekle("kalitesina", a => Sina(a[1], float.Parse(a[2], System.Globalization.CultureInfo.InvariantCulture)));
        }

        /// Ayar değişince (Ayarlar ekranı) çağrılır.
        public static void Uygula()
        {
            int a = G.ayar != null ? G.ayar.kalite : -1; hedefMs = 21.5f; yasakSure = 45; yasakBitis = 0; yasak = denenen = -1; iyi = dusus = 0;
            Gec(a >= 2 ? 0 : a == 1 ? 2 : a == 0 ? 5 : Test.betik ? 0 : Tahmin(), true); ara = 1;
        }

        /// Otomatikte ilk kademe: aygıta bakıp makul yerden başlar, ölçüm düzeltir.
        static int Tahmin()
        {
            string e = (SystemInfo.graphicsDeviceName ?? "").ToLowerInvariant(); bool tel = Kopru.Dokunmatik(); enIyi = tel ? 1 : 0;
            if (e.Contains("swiftshader") || e.Contains("llvmpipe") || e.Contains("software") || e.Contains("basic render")) return 6;
            if (tel) return e.Contains("apple") ? 2 : 3;
            return e.Contains("intel") ? 2 : 1;
        }

        static void Gec(int k, bool aninda = false)
        {
            kademe = Mathf.Clamp(k, 0, TABLO.Length - 1); var t = TABLO[kademe]; int eski = duzey; duzey = t.duzey; Sifirla(.6f);
            if (boru != null)
            {
                if (boru.renderScale != t.olcek) boru.renderScale = t.olcek;
                if (boru.msaaSampleCount != t.msaa) boru.msaaSampleCount = t.msaa;
                if (boru.mainLightShadowmapResolution != t.harita) boru.mainLightShadowmapResolution = t.harita;
                if (boru.shadowCascadeCount != t.parca) boru.shadowCascadeCount = t.parca;
                if (aninda) { golge = t.golge; boru.shadowDistance = golge; }
            }
            if (Oyun.kam != null) Oyun.kam.farClipPlane = t.uzak;
            if (Oyun.hacim != null && Oyun.hacim.sharedProfile != null && Oyun.hacim.sharedProfile.TryGet<Bloom>(out var b)) b.active = t.parlama;
            if (eski != duzey) Olay.Yay("kalite", duzey);
        }

        static void Sifirla(float bekle) { topla = 0; kare = yavas = 0; ara = Mathf.Max(ara, bekle); }

        public static void Adim(float dt)
        {
            float h = TABLO[kademe].golge;
            if (golge != h && boru != null) { golge = Mathf.MoveTowards(golge, h, dt * 24); boru.shadowDistance = golge; }   // gölge sınırı kayarak değişir
            float simdi = Time.realtimeSinceStartup, ms = (simdi - son) * 1000; son = simdi;
            if (G.ayar == null || G.ayar.kalite >= 0 || Test.betik) return;
            if (ms > 400 || !Application.isFocused) { Sifirla(.8f); return; }                                               // sekme değişti ya da yükleme takılması
            if (ara > 0) { ara -= ms / 1000; return; }
            topla += ms; kare++; if (ms > hedefMs) yavas++;
            if (topla < 2000 || kare < 10) return;
            float ort = topla / kare, oran = yavas / (float)kare; Sifirla(0); Karar(ort, oran, simdi);
        }

        /// Sınama: verilen yükte 4 dakikalık otomatik ayarı kare çizmeden yürütür. gpu: süre çözünürlükle değişir; kilit: hiç değişmez (30 kare kilidi, işlemci darboğazı).
        static void Sina(string tur, float ms)
        {
            Uygula(); enIyi = 0; Gec(2, true);
            for (float z = 1000; z < 1240; z += 2) { var t = TABLO[kademe]; float o = tur == "kilit" ? ms : Mathf.Max(16.7f, 4 + ms * t.olcek * t.olcek * (t.msaa > 2 ? 1.25f : 1)); Karar(o, o > hedefMs ? 1 : 0, z); }
        }

        static void Karar(float ort, float oran, float simdi)
        {
            if (ort > hedefMs && oran > .45f)
            {
                iyi = 0;
                if (denenen == kademe) { yasak = kademe; yasakBitis = simdi + yasakSure; yasakSure = Mathf.Min(900, yasakSure * 2); denenen = -1; }
                if (dusus == 0) { ilkOrt = ort; ilkKademe = kademe; }
                else if (dusus >= 2 && ort > ilkOrt * .92f)
                {   // iki kez indik, süre değişmedi: darboğaz çizim değil (pil tasarrufu 30 kareye kilitler ya da işlemci dolu) → görüntüyü boşuna bozma
                    hedefMs = Mathf.Max(hedefMs, ort * 1.2f); dusus = 0; Gec(Mathf.Min(ilkKademe + 1, kademe)); return;
                }
                if (kademe < TABLO.Length - 1) { dusus++; Gec(kademe + (ort > 42 ? 2 : 1)); }
                return;
            }
            dusus = 0; if (denenen == kademe && ++denenenKac > 4) { denenen = -1; yasakSure = 45; }
            iyi = ort < 18.4f && oran < .08f ? iyi + 1 : 0;
            if (iyi >= 5 && kademe > enIyi && !(kademe - 1 <= yasak && simdi < yasakBitis)) { iyi = 0; denenen = kademe - 1; denenenKac = 0; Gec(kademe - 1); }
        }
    }
}
