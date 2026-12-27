using System;
using UnityEngine;

namespace Mahalle
{
    /// Hava durumu: açık, bulutlu, yağmur, kar, sis. Birkaç oyun saatinde bir kendiliğinden değişir; ışığı Gok, kar örtüsünü ve ıslaklığı Yuzey.shader, taneleri Yagis.shader çizer.
    public static class Hava
    {
        public const int ACIK = 0, BULUT = 1, YAGMUR = 2, KAR = 3, SIS = 4;
        static readonly (string ad, string ikon, string baslik, string[] laf)[] AD = {
            ("Açık", Ikon.gunes, "Hava açtı", new[] { "Çamaşırı asanlar haklı çıktı.", "Güneş geldi, gölge pahalandı." }), ("Bulutlu", Ikon.bulut, "Hava kapandı", new[] { "Bulutlar toplandı, konuyu bilmiyoruz.", "Dizim ağrıyordu zaten, diyen diyene." }),
            ("Yağmurlu", Ikon.yagmur, "Yağmur başladı", new[] { "Balkondaki çamaşır ikinci kez yıkanıyor.", "Şemsiyesi olan ödünç vermiyor." }), ("Karlı", Ikon.kar, "Kar yağıyor", new[] { "Okullar tatil mi diye soran var. Yaşı kırk iki.", "Mahalle beyaza boyandı, boyacı masum." }), ("Sisli", Ikon.bulut, "Sis bastı", new[] { "Karşı kaldırım görünmüyor. Kadir de görünmüyor, fena değil.", "Göz gözü görmüyor, dedikodu sürüyor." }) };
        public static int hal; public static string Ad => AD[hal].ad; public static string Simge => AD[hal].ikon;
        /// Yumuşak geçen değerler: gök kapalılığı, yağış gücü, kar payı, sis, yerdeki kar, ıslaklık.
        public static float kapali, yagis, karPay, sis, ortu, islak; static float degisim, lafT; static MeshRenderer c; static readonly int HV = Shader.PropertyToID("_Hava");
        static float Simdi => G.k.gun * 24 + G.k.saat;

        public static void Kur()
        {
            if (Cizim.yagis != null) { const int N = 2200; var z = new System.Random(5); var v = new Vector3[N * 4]; var u = new Vector4[N * 4]; var ix = new int[N * 6]; for (int i = 0; i < N; i++) { var p = new Vector3((float)z.NextDouble(), (float)z.NextDouble(), (float)z.NextDouble()); float r = (float)z.NextDouble(); for (int k = 0; k < 4; k++) { v[i * 4 + k] = p; u[i * 4 + k] = new Vector4(k == 0 || k == 3 ? -1 : 1, k < 2 ? 0 : 1, i / (float)N, r); } int q = i * 6, b = i * 4; ix[q] = b; ix[q + 1] = b + 1; ix[q + 2] = b + 2; ix[q + 3] = b; ix[q + 4] = b + 2; ix[q + 5] = b + 3; } var g = new Mesh { name = "Yagis" }; g.vertices = v; g.SetUVs(0, u); g.triangles = ix; g.bounds = new Bounds(Vector3.zero, Vector3.one * 5000); c = Cizim.Koy("Yagis", g, Cizim.yagis, false, false); c.enabled = false; }
            Olay.Dinle("oyunBasladi", () => { hal = 0; kapali = yagis = karPay = sis = ortu = islak = 0; degisim = Simdi + 5; }); Test.Ekle("hava", a => { Sec(int.Parse(a[1])); if (a.Length > 2) { Hedefler(out kapali, out yagis, out karPay, out sis); ortu = hal == KAR ? 1 : 0; islak = hal == YAGMUR ? 1 : 0; } }); Test.Deger("hava", () => hal); Test.Deger("ortu", () => ortu); Test.Deger("islak", () => islak);
        }
        public static void Sec(int h)
        {
            degisim = Simdi + UnityEngine.Random.Range(5f, 8f); if (h == hal) { Arayuz.KisaMesaj("Hava zaten " + AD[h].ad.ToLower() + ".", 0); return; } hal = h; lafT = 5; Arayuz.Mesaj(AD[h].baslik, G.Sec(AD[h].laf), AD[h].ikon, 4, null);
        }
        public static void Sonraki() => Sec((hal + 1) % AD.Length);
        static void Hedefler(out float k, out float y, out float kp, out float s) { k = hal == ACIK ? 0 : hal == BULUT ? .75f : hal == SIS ? .7f : hal == KAR ? .8f : 1; y = hal == YAGMUR || hal == KAR ? 1 : 0; kp = hal == KAR ? 1 : hal == YAGMUR ? 0 : karPay; s = hal == SIS ? 1 : hal == YAGMUR ? .16f : hal == KAR ? .26f : 0; }
        public static void Adim(float dt)
        {
            if (!G.test && Simdi > degisim) { int z = UnityEngine.Random.Range(0, 100), h = z < 48 ? ACIK : z < 66 ? BULUT : z < 84 ? YAGMUR : z < 91 ? KAR : SIS; if (h == hal) degisim = Simdi + 3; else Sec(h); }
            Hedefler(out var k, out var y, out var kp, out var s); float a = 1 - Mathf.Exp(-dt * .55f); kapali += (k - kapali) * a; sis += (s - sis) * a; yagis = Mathf.MoveTowards(yagis, y, dt * .22f); if (yagis < .05f || Mathf.Abs(kp - karPay) < .01f) karPay = kp; else if (y > 0) { yagis = Mathf.MoveTowards(yagis, 0, dt * .6f); }
            ortu = Mathf.MoveTowards(ortu, hal == KAR && yagis > .3f ? 1 : 0, dt * (hal == KAR ? .045f : hal == YAGMUR ? .1f : .03f)); islak = Mathf.MoveTowards(islak, hal == YAGMUR && yagis > .3f ? 1 : ortu > .02f && hal != KAR ? .6f : 0, dt * (hal == YAGMUR ? .09f : .03f));
            if (lafT > 0 && (lafT -= dt) <= 0 && yagis > .1f) { Yaya e = null; float en = 16; foreach (var p in Yayalar.hepsi) if (p.acik) { float u = G.Uzak(p.x, p.z); if (u < en) { en = u; e = p; } } if (e != null) Konusma.Balon(() => e.Yer, karPay > .5f ? G.Sec("Kar topu atan olursa eve kaçarım!", "Atkımı kim aldı?") : G.Sec("Eyvah, çamaşırlar!", "Saçımı yeni yaptırmıştım!", "Şemsiye gene evde."), 2.4f); lafT = UnityEngine.Random.Range(18f, 34); }
        }
        /// Her karede (telefon açıkken de): gölgelendiricilere yazar.
        public static void Yaz(Vector3 kam) { bool ic = G.icerde; Shader.SetGlobalVector(HV, ic ? Vector4.zero : new Vector4(ortu, islak, yagis, karPay)); if (c == null) return; bool v = !ic && yagis > .01f; if (c.enabled != v) c.enabled = v; if (v) c.transform.position = kam; }
        public static Satir Satir() => new Satir { ikon = Simge, ad = "Hava: " + Ad, alt = "Kendi kendine de değişir. Beğenmezsen çevir.", dugme = "Değiştir", fn = Sonraki };
    }
}
