using System;
using UnityEngine;
using static Mahalle.Harita;
using DU = Mahalle.Dunya;

namespace Mahalle
{
    /// Uçan martılar: oyunlar yerini ve hızını yazar, kanadı bu çırpar.
    public sealed class MartiSuru
    {
        public readonly Vector3[] p, v; readonly float[] faz; readonly Nesne[] n; public float boy = 2.1f;
        public MartiSuru(int say) { p = new Vector3[say]; v = new Vector3[say]; faz = new float[say]; n = new Nesne[(say + 3) / 4]; for (int i = 0; i < say; i++) { faz[i] = i * 1.7f; v[i] = Vector3.forward; } for (int i = 0; i < n.Length; i++) n[i] = new Nesne("AdaMarti", Hayvanlar.KusAg(null, 0, true)) { Acik = false }; }
        public bool Acik { set { foreach (var q in n) q.Acik = value; } }
        public void Ciz(float dt)
        {
            for (int g = 0; g < n.Length; g++) { var o = p[g * 4]; n[g].t.position = o; for (int k = 0; k < 4; k++) { int i = g * 4 + k; if (i >= p.Length) { for (int b = 0; b < 4; b++) n[g].m[k * 4 + b] = Matrix4x4.zero; continue; } faz[i] += dt * (9 + v[i].y * 2); float s = Mathf.Sin(faz[i]) * (v[i].y < -1.5f ? .15f : .75f) + .1f; var d = v[i].sqrMagnitude > .01f ? Quaternion.LookRotation(v[i]) : Quaternion.identity; var m = Matrix4x4.TRS(p[i] - o, d, Vector3.one * boy); n[g].m[k * 4] = m; n[g].m[k * 4 + 3] = m; for (int w = 0; w < 2; w++) n[g].m[k * 4 + 1 + w] = m * Matrix4x4.Translate(new Vector3(0, .11f, 0)) * Matrix4x4.Rotate(Quaternion.Euler(0, 0, (w == 0 ? s : -s) * 57)) * Matrix4x4.Translate(new Vector3(0, -.11f, 0)); } n[g].Yaz(dt); }
        }
    }

    /// Vapur: iskele ile ada arasında gider gelir. Bilet alan biner, yolda düdük çaldırır; hangi iskeledeyse oradan binilir.
    public sealed class Vapur : Oyuncak
    {
        const float BEK = 26, YOL_ = 34; static readonly Vector2 A0 = new Vector2(36.2f, 157), A1 = new Vector2(37, 205), A2 = new Vector2(34, 269.4f), A3 = new Vector2(70, 269.4f); Nesne gemi; float zam; int dudukSay; bool biniyor, gitti; int vardigi; float cay; MartiSuru marti; static readonly Vector3 KOLTUK = new Vector3(1.35f, 1.62f, 2.4f);
        public Vapur() { id = "vapur"; ad = "Vapur"; alt = "Mahalle iskelesi ile ada arasında gidip gelir. 15 TL."; ikon = Ikon.dalga; x = 29.4f; z = 157; dugme = "Düdük"; dugmeIkon = Ikon.korna; gezer = true; yarim = "Vapurdan atladın. Kaptan simidini istiyor."; }
        /// 0: mahallede, 1: adada, arası yolda.
        float Yer01 { get { float q = zam % ((BEK + YOL_) * 2); if (q < BEK) return 0; q -= BEK; if (q < YOL_) return Yum(0, 1, q / YOL_); q -= YOL_; if (q < BEK) return 1; return 1 - Yum(0, 1, (q - BEK) / YOL_); } }
        float Kalan { get { float q = zam % (BEK + YOL_); return q < BEK ? BEK - q : BEK + YOL_ - q; } }
        static Vector2 B(float k) { float u = 1 - k; return u * u * u * A0 + 3 * u * u * k * A1 + 3 * u * k * k * A2 + k * k * k * A3; }
        public override void Kur()
        {
            var y = new Yapi { kemik = 0 }; Rk bey = 0xf3efe4, kir = 0xc8402f, tah = 0xa8713f; y.Kutu(0, .35f, 0, 4.6f, 1.7f, 11, bey, new Ay { alt = 0x7a1f1a, tx = 1.04f }); y.Kutu(0, 1.12f, 0, 4.86f, .16f, 11.2f, kir); foreach (int e in IKI) { y.Kutu(0, .35f, e * 6.6f, 3.4f, 1.6f, 2.4f, bey, new Ay { alt = 0x7a1f1a }); y.Kutu(0, .4f, e * 8.1f, 1.7f, 1.4f, 1.2f, bey, new Ay { alt = 0x7a1f1a }); y.Kutu(0, 1.14f, e * 7.1f, 3.5f, .1f, 3.4f, tah); foreach (int f in IKI) { y.Boru(f * 1.7f, 1.1f, e * 5.7f, f * .8f, 1.2f, e * 8.6f, .05f, kir, 5); y.Boru(f * 1.7f, 2, e * 5.7f, f * .8f, 2.1f, e * 8.6f, .04f, 0x3b3f45, 5); } }
            y.Kutu(0, 1.2f, 0, 4.7f, .08f, 11, tah); y.Kutu(0, 2.35f, -1.2f, 3.2f, 2.2f, 5.6f, bey); y.parlak = .7f; foreach (int e in IKI) for (int i = 0; i < 4; i++) { y.Isik(.35f, .3f); y.Kutu(e * 1.61f, 2.6f, -3.2f + i * 1.35f, .04f, .85f, .95f, 0x2b4552); y.Isik(0, 0); } y.parlak = 0; y.Kutu(0, 3.52f, 0, 4.7f, .12f, 10.4f, 0xe6ddca); foreach (int e in IKI) foreach (float q in new[] { -4.9f, 1.9f, 4.9f }) y.Boru(e * 2.2f, 1.2f, q, e * 2.2f, 3.5f, q, .05f, 0x3b3f45, 5);
            y.Kutu(0, 4.4f, -.2f, 2.2f, 1.7f, 2, bey); y.parlak = .7f; foreach (int e in IKI) y.Kutu(0, 4.65f, -.2f + e * 1.01f, 1.9f, .7f, .04f, 0x2b4552); y.parlak = 0; y.Silindir(0, 4.9f, -2.8f, .55f, .65f, 2.7f, 14, 0xf2b91f); y.Silindir(0, 5.9f, -2.8f, .57f, .59f, .5f, 14, 0x23252b); foreach (int e in IKI) { y.Kutu(e * 1.75f, 1.55f, 2.4f, .5f, .1f, 4.4f, tah); y.Kutu(e * 1.98f, 1.9f, 2.4f, .06f, .55f, 4.4f, tah); y.Simit(e * 2.42f, 2, -.2f, .36f, .09f, .09f, 14, 7, 0xf0642a, new Vector3(0, 0, Mathf.PI / 2)); foreach (float q in new[] { .55f, .95f }) y.Kutu(e * 2.3f, 1.2f + q, 0, .05f, .05f, 10.8f, 0xe8e4d8); }
            y.kemik = 1; y.Boru(0, 0, 0, 0, 1.6f, 0, .03f, 0x3b3f45, 4); y.Kutu(.45f, 1.35f, 0, .85f, .5f, .02f, 0xc8202a); y.Kutu(.4f, 1.35f, 0, .2f, .2f, .03f, 0xffffff); gemi = new Nesne("Vapur", y.Ag("Vapur", 2)); marti = new MartiSuru(6);
            void Nk(int yan, float nx, float nz) => Kisiler.NoktaEkle(new Nokta { x = nx, z = nz, r = 2.8f, yazi = () => Aktif || !Olur ? null : Yer01 == yan ? "Vapura bin · 15 TL" : "Vapur " + Mathf.CeilToInt(Beklenen(yan)) + " sn sonra", fn = () => { if (Aktif) return; if (Yer01 != yan) { Arayuz.KisaMesaj("Vapur daha gelmedi. Bekleyen bekletene benzer.", 0); return; } if (G.k.para < 15) { Arayuz.KisaMesaj("Bilet 15 TL. Yüzerek bedava.", 2); return; } if (Kalan < 5) zam -= 5 - Kalan; vardigi = 1 - yan; Basla(); } });
            Nk(0, 29.2f, 157); Nk(1, 70, 274.4f); Test.Deger("vapuryer", () => Yer01); Test.Ekle("vapurzaman", a => { zam = Test.F(a[1]); if (a.Length > 2) vardigi = int.Parse(a[2]); });
        }
        float Beklenen(int yan) { float tur = (BEK + YOL_) * 2, h = yan == 0 ? tur : BEK + YOL_, q = h - zam % tur; return q < 0 ? q + tur : q; }
        public override string Durum => Yer01 == 0 ? "Şu an mahalle iskelesinde. 15 TL." : Yer01 == 1 ? "Şu an ada iskelesinde. 15 TL." : alt;
        public override bool Hazir => true;
        public override void Dunya(float dt)
        {
            zam += dt; float k = Yer01; var c = B(k); var d = (B(Mathf.Min(1, k + .01f)) - B(Mathf.Max(0, k - .01f))).normalized; float a = Mathf.Atan2(d.x, d.y); bool g = Gor(c.x, c.y, 380); gemi.Acik = g; if (!g) return; float y = DalgaY(c.x, c.y) + .25f, hz = k > 0 && k < 1 ? 1 : 0; gemi.t.SetPositionAndRotation(new Vector3(c.x, y, c.y), Quaternion.Euler(Mathf.Sin(Time.time * .9f) * .8f, a * Mathf.Rad2Deg, Mathf.Sin(Time.time * .7f + 1) * 1.2f)); gemi.m[1] = Matrix4x4.TRS(new Vector3(0, 1.1f, -8.2f), Quaternion.Euler(0, 20 + Mathf.Sin(Time.time * 3) * 14, 0), Vector3.one); gemi.Yaz(dt);
            if (G.Uzak(c.x, c.y) < 150 && UnityEngine.Random.value < dt * 5) Oyun.parca.Ekle(gemi.t.TransformPoint(new Vector3(0, 6.4f, -2.8f)), new Vector3(G.Ras(-.3f, .3f), 1.2f, G.Ras(-.3f, .3f)), 2.6f, .4f, 1.6f, new Color32(70, 72, 78, 255), .4f); if (hz > 0 && G.Uzak(c.x, c.y) < 120) for (int e = -1; e < 2; e += 2) if (UnityEngine.Random.value < dt * 14) { bool geri = zam % ((BEK + YOL_) * 2) > BEK + YOL_; Oyun.parca.Ekle(gemi.t.TransformPoint(new Vector3(e * 1.6f, -.1f, geri ? 8 : -8)), new Vector3(G.Ras(-.5f, .5f), .5f, G.Ras(-.5f, .5f)), 1.4f, .4f, 1.3f, new Color32(236, 246, 248, 255), .55f, 1); }
        }
        float gy; protected override void Basladi() { vardigi = Yer01 < .5f ? 1 : 0; gy = gemi.t.eulerAngles.y; G.Para(-15, "Vapur bileti"); cay = 0; dudukSay = 0; gitti = false; biniyor = true; marti.Acik = true; for (int i = 0; i < marti.p.Length; i++) marti.p[i] = gemi.t.TransformPoint(new Vector3(G.Ras(-6, 6), 7, G.Ras(-8, 8))); Kamera.yaw = gemi.t.eulerAngles.y * Mathf.Deg2Rad - (vardigi == 1 ? 1.15f : 2); Arayuz.Mesaj("Vapur kalkıyor", Tusu + ": kaptana düdük çaldırırsın. Kaptan bunun için yaşıyor.", ikon, 5, null); Ses.Cal("gong", .6f); if (oto) zam += Mathf.Max(0, Kalan - 1); }
        protected override void Kapandi() { marti.Acik = false; }
        protected override void Oyna(float dt)
        {
            if (oto && Kalan > 2 && !gitti && Yer01 is 0 or 1) zam += dt * 10; var kp = gemi.t.TransformPoint(KOLTUK); tasi = (kp - gemi.t.up * .42f, gemi.t.rotation * Quaternion.Euler(0, 90, 0)); Oyuncu.ozel = Poz.Otur; if (Yer01 > 0 && Yer01 < 1) gitti = true;
            if (Bas() && cay <= 0) { cay = 1.6f; dudukSay++; Ses.Cal("korna1", 1.2f); Ses.Cal("korna1", .7f, kp + Vector3.right * 30); Kamera.sars = .1f; if (dudukSay == 3) Arayuz.KisaMesaj("Balıkçılar el salladı. O elin parmakları eksikti.", 0); if (dudukSay == 7) Arayuz.KisaMesaj("Kaptan: \"Yeter evladım, düdüğün de canı var.\"", 0); } cay -= dt;
            for (int i = 0; i < marti.p.Length; i++) { float f = t * (.35f + i * .04f) + i * 1.1f; var h = gemi.t.TransformPoint(new Vector3(Mathf.Sin(f) * (5 + i * .6f), 6.2f + Mathf.Sin(f * 2.3f + i) * 1.2f, Mathf.Cos(f) * 8)); var ye = Vector3.Lerp(marti.p[i], h, 1 - Mathf.Exp(-2 * dt)); marti.v[i] = Vector3.Lerp(marti.v[i], (ye - marti.p[i]) / Mathf.Max(dt, .001f), .2f); marti.p[i] = ye; } marti.Ciz(dt); if (UnityEngine.Random.value < dt * .25f) Ses.Cal("marti", .7f, marti.p[0]);
            float gn = gemi.t.eulerAngles.y; Kamera.yaw += Mathf.DeltaAngle(gy, gn) * Mathf.Deg2Rad; gy = gn; float ka = Kamera.yaw; var ar = kp + new Vector3(-Mathf.Sin(ka) * 7.5f, 1.4f + Mathf.Sin(Kamera.egim) * 6, -Mathf.Cos(ka) * 7.5f); ar.y += 6.4f * Yum(5.6f, 2.6f, gemi.t.InverseTransformPoint(ar).x); Kam(ar, kp + new Vector3(0, .7f, 0), 58, 72); Yaz(gitti ? vardigi == 1 ? "Vapur · adaya" : "Vapur · mahalleye" : "Vapur · kalkış bekleniyor", Mathf.CeilToInt(Kalan) + " saniye");
            if (gitti && Yer01 == vardigi) { birak = vardigi == 1 ? new Vector3(72, 276, Mathf.PI / 2) : new Vector3(28.6f, 155, Mathf.PI); Q.sayi++; Bitir(0, 1, vardigi == 1 ? "Martı Adası" : "Mahalle iskelesi", vardigi == 1 ? "Ayağını kaldır, ada kumdur. Vapur yine gelir, borç da." : "Eve döndün. Vapur seni özlemedi, martılar özledi."); }
        }
    }

    /// Köprüde martılara simit atma: nişanı martının önüne koy, at. Martı kaparsa puan.
    public sealed class MartiSimit : Oyuncak
    {
        const int N = 7, HAK = 12; const float UZ = 11; readonly MartiSuru m = new MartiSuru(N); readonly float[] fz = new float[N], hz = new float[N], yk = new float[N], mut = new float[N]; Vector2 nis; Nesne nisan, simit; int hak, kapan, seri; bool ucus; Vector3 sp, sv; float bekT;
        public MartiSimit() { id = "martisimit"; ad = "Martıya simit"; alt = "Martı Köprüsü'nün ortasında. Nişanı martının önüne koy."; ikon = Ikon.simit; basla = "Martılara simit at"; ucret = 10; x = KOPRU_X + 5.4f; z = 182; yon = Mathf.PI / 2; dugme = "At"; dugmeIkon = Ikon.simit; yarim = "Simidi kendin yedin. Martılar not aldı."; }
        public override void Kur() { var y = new Yapi { kemik = 0 }; y.Isik(1, 0); y.Simit(0, 0, 0, .42f, .035f, .035f, 24, 5, 0xfff0a0, new Vector3(0, 0, Mathf.PI / 2)); nisan = new Nesne("MartiNisan", y.Ag("MartiNisan", 1)) { Acik = false }; y = new Yapi { kemik = 0 }; y.Simit(0, 0, 0, .13f, .05f, .05f, 14, 7, 0xb5702c); simit = new Nesne("MartiSimit", y.Ag("MartiSimit", 1)) { Acik = false }; Test.Deger("martikapan", () => kapan); }
        Vector3 P(Vector2 q) => new Vector3(x + UZ, Zemin(x, z) + 1.2f + q.y, z - q.x);
        Vector2 Mk(int i, float tt) => new Vector2(Mathf.Sin(tt * hz[i] + fz[i]) * (6.4f + i * .2f), yk[i] + Mathf.Sin(tt * hz[i] * 2.1f + i) * .8f);
        protected override void Basladi() { nis = new Vector2(0, 1.5f); hak = HAK; kapan = seri = 0; ucus = false; bekT = .4f; for (int i = 0; i < N; i++) { fz[i] = i * 1.9f; hz[i] = G.Ras(.55f, 1.05f) * (i % 2 == 0 ? 1 : -1); yk[i] = -.6f + i * .75f; mut[i] = 0; } m.Acik = nisan.Acik = true; Arayuz.Mesaj("Martılar bekliyor", "Yönle nişan al, " + Tusu + ". Martının önüne at, arkasına değil.", ikon, 5, null); }
        protected override void Kapandi() { m.Acik = nisan.Acik = simit.Acik = false; }
        protected override void Oyna(float dt)
        {
            const float S = .55f; for (int i = 0; i < N; i++) { mut[i] = Mathf.Max(0, mut[i] - dt); var a = P(Mk(i, t)); var h = mut[i] > 0 ? a + Vector3.up * mut[i] * 2.2f : a; m.v[i] = (P(Mk(i, t + .06f)) - a) / .06f; m.p[i] = h; } m.Ciz(dt); bekT -= dt;
            var g = Girdi.yon; bool at = Bas(); if (oto) { int e = 0; float en = 9; for (int i = 0; i < N; i++) { float u = (Mk(i, t + S) - nis).magnitude; if (u < en && mut[i] <= 0) { en = u; e = i; } } g = Vector2.ClampMagnitude((Mk(e, t + S) - nis) * 6, 1); at = en < .3f && bekT < 0; }
            nis += g * dt * 7.5f; nis.x = Mathf.Clamp(nis.x, -7, 7); nis.y = Mathf.Clamp(nis.y, -1.6f, 5.5f); nisan.t.position = P(nis); nisan.Yaz(dt); Oyuncu.ozel = Poz.Firlat; Oyuncu.ozelAyar = new PozAyar { q = ucus || bekT > .1f && hak < HAK ? 1 : .2f };
            if (!ucus && at && bekT <= 0 && hak > 0) { hak--; ucus = true; sp = new Vector3(x + .5f, Zemin(x, z) + 1.6f, z - .25f); var h = P(nis); sv = (h - sp) / S; sv.y += .5f * 9 * S; simit.Acik = true; Ses.Cal("iska", .8f); }
            if (ucus)
            {
                sv.y -= 9 * dt; sp += sv * dt; simit.t.position = sp; simit.m[0] = Matrix4x4.Rotate(Quaternion.Euler(t * 500, t * 300, 0)); simit.Yaz(dt); int al = -1; for (int i = 0; i < N; i++) if (mut[i] <= 0 && (m.p[i] - sp).magnitude < 1.05f) al = i;
                if (al >= 0) { ucus = false; simit.Acik = false; kapan++; seri++; mut[al] = 2.2f; bekT = .25f; Ses.Cal("marti", 1, m.p[al]); Ses.Cal("iyi", .6f); Kopru.Titret(20); Isilti(m.p[al], new Color32(255, 220, 120, 255), 10, 2.4f); if (seri == 3) Arayuz.KisaMesaj("Üçte üç! Martılar seni lider seçti.", 1); }
                else if (sp.y < DENIZ || sp.x > x + UZ + 6) { ucus = false; simit.Acik = false; seri = 0; bekT = .25f; Ses.Cal("damla", .8f, sp); if (UnityEngine.Random.value < .4f) Arayuz.KisaMesaj(G.Sec("Balıklar teşekkür etti.", "O simit denizin oldu.", "Martı baktı, geçti."), 0); }
            }
            float y0 = Zemin(x, z); Kam(new Vector3(x - (Arayuz.dikey ? 3.4f : 2.6f), y0 + 2.5f, z + .9f), new Vector3(x + UZ, y0 + 2.6f, z - nis.x * .12f), 52, 72); Yaz("Martı · " + kapan + " kaptı", hak + " simit kaldı"); if (hak <= 0 && !ucus && bekT < -.3f) { bool r = Rekor(kapan); Q.sayi += kapan; Bitir(kapan * 5, kapan >= 9 ? 5 : kapan >= 5 ? 3 : 1, kapan + " martı doydu", kapan >= 9 ? "Aralarında sana benzeyen biri var, artık akrabasınız." : r ? "Yeni rekorun. Köprüdekiler bozuk para uzattı." : "Kalanı deniz yedi. Deniz seçmez.", kapan >= 4); }
        }
    }

    /// Sürat teknesi: şamandıraların arasından adanın çevresini dolan. En iyi süre saklanır (rekor: saniye).
    public sealed class Tekne : Oyuncak
    {
        static readonly Vector2[] K = { new Vector2(56, 306), new Vector2(60, 352), new Vector2(68, 412), new Vector2(118, 448), new Vector2(176, 460), new Vector2(240, 460), new Vector2(312, 454), new Vector2(350, 404), new Vector2(366, 348), new Vector2(367, 288), new Vector2(350, 226), new Vector2(286, 208), new Vector2(232, 204), new Vector2(178, 204), new Vector2(120, 210), new Vector2(72, 230), new Vector2(50, 262) };
        Nesne tekne, sam; float a, v, sn, yat, gecT; Vector2 p; int no; float SURE => 95;
        public Tekne() { id = "tekne"; ad = "Sürat teknesi"; alt = "Ada iskelesinden. Şamandıraların arasından adayı dolan."; ikon = Ikon.bayrak; basla = "Tekneye atla"; ucret = 20; x = 80; z = 277.6f; yon = 0; dugme = "Gaz"; dugmeIkon = Ikon.gaz; yarim = "Tekne kendi başına iskeleye döndü. Sen yüzdün."; }
        public override string Durum => Q.rekor > 0 ? alt + " En iyin: " + Q.rekor + " saniye." : alt;
        public override void Kur()
        {
            var y = new Yapi { kemik = 0 }; Rk b = 0xf6f4ee, k = 0xd8302a; y.parlak = .5f; y.Kutu(0, .2f, -.6f, 1.9f, .75f, 3.4f, b, new Ay { alt = 0x23252b, tx = 1.12f }); y.Kutu(0, .24f, 1.7f, 1.5f, .68f, 1.5f, b, new Ay { alt = 0x23252b, tx = 1.1f }); y.Kutu(0, .3f, 2.75f, .8f, .55f, .9f, b, new Ay { tx = 1.1f }); y.Kutu(0, .48f, -.3f, 2.2f, .1f, 4.4f, k); y.Kutu(0, .6f, 1.5f, 1.6f, .12f, 1.7f, k); y.Dort(new Vector3(-.85f, .66f, .85f), new Vector3(.85f, .66f, .85f), new Vector3(.7f, 1.15f, .5f), new Vector3(-.7f, 1.15f, .5f), 0x6aa0b4); y.Dort(new Vector3(.85f, .66f, .85f), new Vector3(-.85f, .66f, .85f), new Vector3(-.7f, 1.15f, .5f), new Vector3(.7f, 1.15f, .5f), 0x6aa0b4); y.parlak = 0; y.Kutu(0, .72f, -.75f, 1.5f, .2f, .5f, 0x7a4a26); y.Kutu(0, 1, -1.02f, 1.5f, .5f, .12f, 0x7a4a26); y.Simit(0, .95f, .25f, .19f, .025f, .025f, 14, 5, 0x23252b, new Vector3(1.1f, 0, 0)); y.Kutu(0, .75f, -2.5f, .5f, .9f, .4f, 0x23252b); tekne = new Nesne("Tekne", y.Ag("Tekne", 1));
            y = new Yapi(); for (int i = 0; i < 2; i++) { y.kemik = i; Rk r = i == 0 ? 0xf0642a : 0x2f9e5a; y.Kure(0, 0, 0, .75f, .6f, .75f, r); y.Silindir(0, .1f, 0, .77f, .77f, .16f, 14, 0xf6f4ee); y.Silindir(0, 1.1f, 0, .1f, .45f, 1.6f, 10, r); y.Isik(1, 0); y.Kure(0, 2.05f, 0, .2f, .2f, .2f, i == 0 ? 0xffb08a : 0xa0ffc0); y.Isik(0, 0); } sam = new Nesne("Samandira", y.Ag("Samandira", 30)) { Acik = false }; Test.Deger("teknekapi", () => no);
        }
        public override void Dunya(float dt) { if (Aktif) return; tekne.Acik = Gor(80, 281.6f, 160); if (!tekne.Acik) return; tekne.t.SetPositionAndRotation(new Vector3(80, DalgaY(80, 281.6f) + .2f, 281.6f), Quaternion.Euler(0, -90, Mathf.Sin(Time.time) * 2)); tekne.Yaz(dt); }
        protected override void Basladi() { p = new Vector2(76, 283); a = -Mathf.PI / 2; v = 0; sn = 0; no = 0; yat = 0; gecT = 0; tekne.Acik = sam.Acik = true; Arayuz.Mesaj("Sürat teknesi", (Girdi.mobil ? "Gaz düğmesini" : Girdi.TusAd(Tus.Tokat) + " tuşunu") + " basılı tut, sağ sol ile dön. İki şamandıranın arasından geç.", ikon, 5.5f, null); Ses.Cal("motorAc"); }
        protected override void Kapandi() { sam.Acik = false; Ses.MotorSesi(false, 0, 0, 0); }
        protected override void Oyna(float dt)
        {
            sn += dt; var h = K[no]; bool gaz = Girdi.ates; float don = Girdi.yon.x; if (Girdi.yon.y > .5f) gaz = true; if (oto) { var d = h - p; float f = AciFark(a, Mathf.Atan2(d.x, d.y)); don = Mathf.Clamp(f * 2.4f, -1, 1); gaz = Mathf.Abs(f) < 1.1f || v < 7; }
            v += ((gaz ? 19.5f : 0) - v) * dt * (gaz ? .75f : .55f); a += don * dt * Mathf.Lerp(.5f, 1.35f, Mathf.Clamp01(v / 9)) * Mathf.Clamp01(v / 3); var o = p; p += new Vector2(Mathf.Sin(a), Mathf.Cos(a)) * v * dt; bool kuru = Taban(p.x, p.y) > DENIZ - .5f || p.x > 246 && p.x < 298 && p.y > 169 && p.y < 183 || Mathf.Abs(p.x - KOPRU_X) > 5.5f && Mathf.Abs(p.x - KOPRU_X) < 9.4f && (Mathf.Abs(p.y - 154) < 3 || Mathf.Abs(p.y - 210) < 3) || Mathf.Abs(p.y - AISK_Z) < 4 && p.x > AISK_X0 - 1.5f && p.x < AISK_X1 + 4 || p.y < 150 || p.y > 510 || p.x < -40 || p.x > 470;
            if (kuru) { p = o - new Vector2(Mathf.Sin(a), Mathf.Cos(a)) * .5f; if (v > 4) { Ses.Cal("carp", .8f); Kamera.sars = .3f; Kopru.Titret(60); Arayuz.KisaMesaj(G.Sec("Sığ yere girdin. Kum da şaşırdı.", "Tekne karada gitmiyor, denedik.", "Pervane bir midyeyle tanıştı."), 2); } v *= -.35f; }
            var ko = no == 0 ? new Vector2(76, 283) : K[no - 1]; var yn = (h - ko).normalized; var dk = new Vector2(yn.y, -yn.x); var fk = p - h; float il = Vector2.Dot(fk, yn), yanU = Mathf.Abs(Vector2.Dot(fk, dk)); float gen = 6.4f; if (fk.magnitude < gen + .4f || il > 0 && il < 9 && yanU < gen + 1.5f) { no++; Ses.Cal(no % 4 == 0 ? "alkis" : "iyi", .7f); Kopru.Titret(25); Isilti(new Vector3(h.x, DENIZ + 1, h.y), new Color32(255, 220, 110, 255), 16, 4); if (no >= K.Length) { Son(); return; } }
            yat = Mathf.Lerp(yat, -don * Mathf.Clamp01(v / 12) * 17, dt * 4); var kon = new Vector3(p.x, DalgaY(p.x, p.y) + .2f + Mathf.Clamp01(v / 16) * .22f, p.y); var q = Quaternion.Euler(-Mathf.Clamp01(v / 16) * 7 + Mathf.Sin(t * 7) * v * .05f, a * Mathf.Rad2Deg, yat); tekne.t.SetPositionAndRotation(kon, q); tekne.Yaz(dt); tasi = (kon + q * new Vector3(0, .38f, -.72f), q); Oyuncu.ozel = Poz.Direksiyon; Oyuncu.yon = a;
            if (v > 5) for (int e = -1; e < 2; e += 2) { if (UnityEngine.Random.value < dt * 26) Oyun.parca.Ekle(kon + q * new Vector3(e * .9f, -.1f, -2.2f), q * new Vector3(e * 2.2f, 1.6f, -2) + UnityEngine.Random.insideUnitSphere, .9f, .2f, .75f, new Color32(240, 248, 250, 255), .4f, 6); if (Mathf.Abs(don) > .5f && UnityEngine.Random.value < dt * 20) Oyun.parca.Ekle(kon + q * new Vector3(Mathf.Sign(don) * -1.1f, 0, .4f), q * new Vector3(-Mathf.Sign(don) * 3.4f, 2.4f, 0), .8f, .14f, .4f, new Color32(240, 248, 250, 255), .7f, 8); }
            Ses.MotorSesi(true, .15f + Mathf.Max(0, v) / 22, gaz ? 1 : .2f, 0); sam.t.position = new Vector3(h.x, 0, h.y); for (int i = 0; i < 2; i++) { var s = dk * (i == 0 ? -gen : gen); sam.m[i] = Matrix4x4.TRS(new Vector3(s.x, DalgaY(h.x + s.x, h.y + s.y) + .1f, s.y), Quaternion.Euler(Mathf.Sin(t * 1.6f + i) * 7, 0, Mathf.Cos(t * 1.3f + i) * 7), Vector3.one * 1.25f); } sam.Yaz(dt);
            float uz = (h - p).magnitude; float yo = AciFark(a, Mathf.Atan2(h.x - p.x, h.y - p.y)); Izle(kon, a, 9.5f, 4, dt, 60 + v * .5f, 78, 8); Yaz("Kapı " + (no + 1) + "/" + K.Length + " · " + Mathf.RoundToInt(uz) + " m" + (yo > .7f ? " · sağa" : yo < -.7f ? " · sola" : ""), sn.ToString("0.0") + " saniye"); Cubuk("Hız", v / 19.5f, Arayuz.SARI); if (sn > 240) { Isler.Iptal("Benzin bitti. Kürek vardı, sen attın."); }
        }
        void Son() { int s = Mathf.Max(1, Mathf.RoundToInt(sn)); bool r = Q.rekor == 0 || s < Q.rekor; if (r) Q.rekor = s; Q.sayi++; birak = new Vector3(82, 276, Mathf.PI / 2); bool iyi = sn < SURE; Bitir(iyi ? 60 + Mathf.RoundToInt((SURE - sn) * 2) : 25, iyi ? 5 : 2, s + " saniye", r ? "Adanın çevresini en hızlı dolandığın gün bugün." : iyi ? "Balıklar kenara çekildi, saygıdan." : "Bir ara bir kaplumbağa seni geçti. Yüzerek.", iyi); }
    }

    /// Deniz feneri: gece ışığı kayıkların üstünde tut, kayalara oturmasınlar. Oyun yokken de geceleri lamba döner.
    public sealed class Fener : Oyuncak
    {
        const int N = 3, KAY = 8; Nesne kayik, lamba; readonly Vector2[] p = new Vector2[N]; readonly float[] ac = new float[N], bek = new float[N]; readonly int[] hal = new int[N]; float a, av, sn; int kurtulan, batan, gelen; float Yy => Yuk(FENER_X, FENER_Z) + DU.FENER_BOY;   // hal: 0 yok, 1 geliyor, 2 kurtuldu, 3 oturdu
        public Fener() { id = "fener"; ad = "Deniz feneri"; alt = "Fener Burnu'nda. Işığı kayıkların üstünde tut."; ikon = Ikon.isik; basla = "Fenerin tepesine çık"; x = 322.6f; z = 318; yon = Mathf.PI / 2; dugme = "Projektör"; dugmeIkon = Ikon.isik; yarim = "Feneri bıraktın. Kayıklar birbirine yol soruyor."; }
        public override void Kur()
        {
            var y = new Yapi(); Rk[] c = { 0x2f7fc0, 0xc8402f, 0xe8b92b }; for (int i = 0; i < N; i++) { y.kemik = i; y.Kutu(0, .2f, 0, 1.3f, .8f, 3.6f, c[i], new Ay { tx = 1.3f, tz = 1.12f, ust = 0x7a5230 }); y.Kutu(0, .62f, 0, 1.75f, .1f, 4.1f, 0xf2ede0); y.Kutu(0, 1.1f, -.9f, 1.1f, 1, 1.1f, 0xf2ede0); y.Boru(0, .6f, .8f, 0, 2.9f, .8f, .05f, 0x7a5230); y.Isik(1, 0); y.Kure(0, 3, .8f, .16f, .16f, .16f, 0xffe08a, new Ay { s = 7, t = 5 }); y.Isik(0, 0); } kayik = new Nesne("FenerKayik", y.Ag("FenerKayik", 40)) { Acik = false };
            y = new Yapi { kemik = 0 }; y.Silindir(0, -.9f, 0, .5f, .6f, .5f, 12, 0x3b3f45); y.Isik(1, 0); y.Kure(0, 0, 0, .55f, .6f, .55f, 0xfff0b8, new Ay { s = 14, t = 10 }); y.Isik(0, 0); foreach (int e in IKI) y.Kutu(e * .5f, 0, 0, .08f, 1.2f, .9f, 0x8b9097); lamba = new Nesne("FenerLamba", y.Ag("FenerLamba", 1)); Test.Deger("fenerkurtar", () => kurtulan);
        }
        void Huzme(float ang, float guc, float boy) { var o = new Vector3(FENER_X, Yy, FENER_Z); if (Aktif) { for (int i = 0; i < 36; i++) { float u = 22 + i * 2.5f; Trafik.Isik(new Vector3(FENER_X + Mathf.Sin(ang) * u, DENIZ + .7f, FENER_Z + Mathf.Cos(ang) * u), new Color32(255, 236, 170, 255), 3.4f + u * .055f, guc * .36f); if (i > 2 && i < 16) Trafik.Isik(Vector3.Lerp(o, new Vector3(FENER_X + Mathf.Sin(ang) * 80, DENIZ, FENER_Z + Mathf.Cos(ang) * 80), i / 16f), new Color32(255, 236, 170, 255), 1 + i * .3f, guc * .28f); } Trafik.Isik(o, new Color32(255, 240, 190, 255), 2.4f, guc); return; } var d = new Vector3(Mathf.Sin(ang), -.115f, Mathf.Cos(ang)); for (int i = 1; i <= 22; i++) { float k = i / 22f; Trafik.Isik(o + d * (k * boy), new Color32(255, 236, 170, 255), .8f + k * 7.5f, guc * (1 - k * .75f)); } Trafik.Isik(o, new Color32(255, 240, 190, 255), 5, guc * 3); }
        public override void Dunya(float dt) { bool g = Gor(FENER_X, FENER_Z, 420); lamba.Acik = g; if (!g) return; if (!Aktif) { a += dt * .8f; if (Gok.gece > .3f) Huzme(a, .2f * Gok.gece, 90); } lamba.Koy(FENER_X, Yy, FENER_Z, a); lamba.isik = Gok.gece; lamba.Yaz(dt); }
        protected override void Basladi() { a = Mathf.PI / 2; av = 0; sn = 58; kurtulan = batan = gelen = 0; for (int i = 0; i < N; i++) { hal[i] = 0; bek[i] = i * 4; p[i] = new Vector2(600, 600); } kayik.Acik = true; Arayuz.Mesaj("Bekçi Rıfkı uyuyor", "Sağ sol ile ışığı çevir, kayığın üstünde tut. Yolunu bulan kurtulur.", ikon, 5.5f, null); Ses.Cal("gemiRuzgar", .6f); }
        protected override void Kapandi() { kayik.Acik = false; birak = new Vector3(320.6f, 318, -Mathf.PI / 2); }
        protected override void Oyna(float dt)
        {
            sn -= dt; float don = Girdi.yon.x; int hd = -1; float en = 1e9f; for (int i = 0; i < N; i++) if (hal[i] == 1) { float u = Hip(p[i].x - FENER_X, p[i].y - FENER_Z); if (u < en) { en = u; hd = i; } } if (oto && hd >= 0) don = Mathf.Clamp(AciFark(a, Mathf.Atan2(p[hd].x - FENER_X, p[hd].y - FENER_Z)) * 4 - av * .6f, -1, 1);
            av += (don * 1.5f - av) * dt * 5; a += av * dt; a = Mathf.Clamp(a, .15f, 2.99f); Huzme(a, Mathf.Lerp(.42f, .3f, Gok.gece), 105);
            for (int i = 0; i < N; i++)
            {
                if (hal[i] == 0) { if ((bek[i] -= dt) <= 0 && gelen < KAY && sn > 12) { gelen++; hal[i] = 1; ac[i] = 0; float q = G.Ras(.35f, 2.8f); p[i] = new Vector2(FENER_X + Mathf.Sin(q) * 100, FENER_Z + Mathf.Cos(q) * 100); } }
                else if (hal[i] == 1)
                {
                    var d = new Vector2(FENER_X, FENER_Z) - p[i]; float u = d.magnitude, f = Mathf.Abs(AciFark(a, Mathf.Atan2(-d.x, -d.y))); p[i] += d / u * dt * (4.6f + gelen * .16f); bool isikta = f < .085f + 2.2f / u; ac[i] = Mathf.Clamp(ac[i] + (isikta ? dt / 1.7f : -dt * .12f), 0, 1); if (isikta && UnityEngine.Random.value < dt * 8) Trafik.Isik(new Vector3(p[i].x, 1, p[i].y), new Color32(255, 240, 180, 255), 9, .3f);
                    if (ac[i] >= 1) { hal[i] = 2; bek[i] = 6; kurtulan++; Ses.Cal("korna1", .9f, new Vector3(p[i].x, 0, p[i].y)); Ses.Cal("iyi", .7f); Konusma.Balon(YerF(i), G.Sec("Eyvallah fener!", "Gördük abi, sağ ol!", "Rıfkı abi uyanmış!"), 2); } else if (u < 27) { hal[i] = 3; bek[i] = 3.5f; batan++; Ses.Cal("carp", 1); Kamera.sars = .2f; Konusma.Balon(YerF(i), G.Sec("Kayaya oturduk, çay var mı?", "Karaya vardık sayılır."), 2.4f); }
                }
                else { if (hal[i] == 2) { var d = p[i] - new Vector2(FENER_X, FENER_Z); var yn = new Vector2(d.y, -d.x).normalized * (p[i].y > FENER_Z ? -1 : 1) + d.normalized * .5f; p[i] += yn * dt * 9; } if ((bek[i] -= dt) <= 0) { hal[i] = 0; bek[i] = G.Ras(.5f, 2.5f); } }
                kayik.t.position = new Vector3(FENER_X, 0, FENER_Z); if (hal[i] == 0) kayik.m[i] = Matrix4x4.zero; else { var d = new Vector2(FENER_X, FENER_Z) - p[i]; float yo = Mathf.Atan2(d.x, d.y) + (hal[i] == 2 ? 1.7f : 0); kayik.m[i] = Matrix4x4.TRS(new Vector3(p[i].x - FENER_X, DalgaY(p[i].x, p[i].y) + .1f, p[i].y - FENER_Z), Quaternion.Euler(Mathf.Sin(t * 2 + i) * 4, yo * Mathf.Rad2Deg, hal[i] == 3 ? 22 : Mathf.Sin(t * 1.6f + i) * 5), Vector3.one * 1.5f); }
            }
            kayik.Yaz(dt); var yer = new Vector3(FENER_X - Mathf.Sin(a) * 1.75f, Yuk(FENER_X, FENER_Z) + 14.4f, FENER_Z - Mathf.Cos(a) * 1.75f); tasi = (yer, Quaternion.Euler(0, a * Mathf.Rad2Deg, 0)); Oyuncu.ozel = Poz.Bekle; var ar = new Vector3(FENER_X, Yy, FENER_Z); Kam(ar + new Vector3(-Mathf.Sin(a) * 5.5f, 6.2f, -Mathf.Cos(a) * 5.5f), ar + new Vector3(Mathf.Sin(a) * 40, -13, Mathf.Cos(a) * 40), 56, 74);
            if (hd >= 0) Cubuk("Kayık yolunu buluyor", ac[hd], ac[hd] > .6f ? Arayuz.YES : Arayuz.SARI); Yaz("Fener · " + kurtulan + " kurtuldu" + (batan > 0 ? " · " + batan + " oturdu" : ""), Mathf.CeilToInt(Mathf.Max(0, sn)) + " saniye"); if (sn > 0) return; bool r = Rekor(kurtulan); Q.sayi += kurtulan; Bitir(kurtulan * 11, kurtulan >= 6 ? 6 : kurtulan >= 3 ? 3 : 1, kurtulan + " kayık yolunu buldu", batan == 0 ? "Bekçi Rıfkı uyandı: \"Ben hallettim onları.\"" : r ? "Yeni rekorun. Balıkçılar istavrit bıraktı." : "Kayalarda oturanlar piknik yaptı.", kurtulan >= 3);
        }
        Func<Vector3> YerF(int i) => () => new Vector3(p[i].x, 2.2f, p[i].y);
    }

    /// Havai fişek: roket tepe noktasında yavaşlayınca bas. Tam vaktinde patlayan bütün adayı aydınlatır. Kan değil, renk.
    public sealed class Fisek : Oyuncak
    {
        const int N = 12; Nesne kovan, roket; int no, tam, seri; float bekT, uc, sonF; bool ucuyor, patladi; Vector3 rp, rv; static readonly Color32[] C = { new Color32(255, 90, 80, 255), new Color32(255, 210, 90, 255), new Color32(110, 220, 255, 255), new Color32(150, 255, 140, 255), new Color32(230, 140, 255, 255), new Color32(255, 160, 70, 255) }; const float TEPE_T = 2.15f;
        public Fisek() { id = "fisek"; ad = "Havai fişek"; alt = "Adanın güney kumsalında. Tepede yavaşlayınca patlat."; ikon = Ikon.parilti; basla = "Fişekleri yak"; ucret = 25; x = DU.MANGAL.x; z = DU.MANGAL.y; yon = Mathf.PI; dugme = "Patlat"; dugmeIkon = Ikon.parilti; yarim = "Fişekler nemlendi. Heves de."; }
        public override void Kur()
        {
            var y = new Yapi { kemik = 0 }; for (int i = 0; i < 5; i++) { float q = -1.2f + i * .6f; y.Boru(q, 0, 0, q * 1.12f, .85f, -.12f, .11f, i % 2 == 0 ? 0xc8402f : 0x2f7fae, 9); y.Kutu(q, .06f, 0, .4f, .12f, .4f, 0x7a5230); } kovan = new Nesne("FisekKovan", y.Ag("FisekKovan", 1)); y = new Yapi { kemik = 0 }; y.Silindir(0, 0, 0, .08f, .08f, .5f, 9, 0xe8b92b); y.Silindir(0, .35f, 0, .11f, 0, .2f, 9, 0xd8302a); y.Boru(0, -.2f, .08f, 0, -1, .08f, .012f, 0xa8713f, 3); roket = new Nesne("FisekRoket", y.Ag("FisekRoket", 1)) { Acik = false }; Test.Deger("fisektam", () => tam);
        }
        public override void Dunya(float dt) { kovan.Acik = Gor(x, z, 90); if (!kovan.Acik) return; kovan.Koy(x, Zemin(x, z - 6), z - 6, 0); kovan.Yaz(dt); }
        protected override void Basladi() { no = tam = seri = 0; bekT = 1; ucuyor = false; Arayuz.Mesaj("Havai fişek", "Roket yükselir, tepede yavaşlar. O an " + Tusu + ".", ikon, 5, null); }
        protected override void Kapandi() => roket.Acik = false;
        void Patlat(float k)
        {
            var c = C[no % C.Length]; int n = k > .7f ? 60 : k > .3f ? 26 : 8; float hz = k > .7f ? 11 : k > .3f ? 6 : 2.4f; int cesit = no % 3; for (int i = 0; i < n; i++) { Vector3 d; if (cesit == 1) { float q = i * TAU / n; d = new Vector3(Mathf.Sin(q), Mathf.Cos(q), Mathf.Sin(q * 3) * .25f); } else if (cesit == 2) { float q = i * TAU / n, r = .55f + .45f * Mathf.Abs(Mathf.Sin(q * 2.5f)); d = new Vector3(Mathf.Sin(q) * r, Mathf.Cos(q) * r, 0); } else d = UnityEngine.Random.onUnitSphere; Oyun.parca.Ekle(rp, d * hz, k > .7f ? 2.1f : 1.2f, .55f, .12f, i % 4 == 0 ? new Color32(255, 250, 225, 255) : c, 1, 2.2f, 2); }
            Trafik.Isik(rp, c, 30 * k + 6, .9f); Ses.Cal("patlama", .35f + k * .65f); Kamera.sars = .12f * k;
        }
        protected override void Oyna(float dt)
        {
            bekT -= dt; float h = Zemin(x, z - 6); if (!ucuyor && bekT <= 0) { if (no >= N) { Son(); return; } ucuyor = true; patladi = false; uc = 0; float hz = 1 + (no % 4) * .08f; rp = new Vector3(x + (no % 5 - 2) * .6f, h + 1, z - 6); rv = new Vector3((no % 5 - 2) * 1.1f, 24 * hz, -5); roket.Acik = true; Ses.Cal("roket", .7f); }
            if (ucuyor)
            {
                uc += dt; float c = rv.y; rv.y -= 10.6f * dt; rp += rv * dt; roket.t.SetPositionAndRotation(rp, Quaternion.FromToRotation(Vector3.up, rv)); roket.Yaz(dt); if (!patladi && rv.y > 1) for (int i = 0; i < 2; i++) Oyun.parca.Ekle(rp + Vector3.down * .4f, new Vector3(G.Ras(-.6f, .6f), -3, G.Ras(-.6f, .6f)), .5f, .18f, .05f, new Color32(255, 200, 110, 255), .9f, 2, 2); float y = Mathf.Clamp01(1 - Mathf.Abs(rv.y) / 9.5f); Cubuk(y > .72f ? "ŞİMDİ!" : "Tepeye", rv.y > 0 ? 1 - Mathf.Clamp01(rv.y / 24) : 1, y > .72f ? Arayuz.YES : Arayuz.SARI);
                bool bas = oto ? Mathf.Abs(rv.y) < 1.2f : Bas(); if (bas || rv.y < -8) { ucuyor = false; roket.Acik = false; if (!bas) y = 0; Patlat(y); if (y > .72f) { tam++; seri++; Ses.Cal("alkis", .4f + .1f * Mathf.Min(6, seri)); if (seri % 4 == 0) Arayuz.KisaMesaj(G.Sec("Ada \"oooo\" dedi.", "Bir martı gözlük taktı.", "Muhtar yerinden kalktı."), 1); } else { seri = 0; if (!bas) Arayuz.KisaMesaj("Roket denize düştü. Balıklar kutladı.", 2); } no++; bekT = y > .72f ? .75f : .5f; }
            }
            Oyuncu.ozel = ucuyor ? Poz.El : seri > 0 ? Poz.Alkis : Poz.Bekle; Kam(new Vector3(x + 1.6f, h + 1.2f, z + (Arayuz.dikey ? 6.5f : 5.2f)), new Vector3(x, h + 13, z - 14), 74, 86); Yaz("Fişek · " + tam + " tam", Mathf.Max(0, N - no) + " roket kaldı");
        }
        void Son() { bool r = Rekor(tam); Q.sayi += tam; Bitir(tam * 8, tam >= 10 ? 6 : tam >= 6 ? 4 : 1, tam + "/" + N + " tam vaktinde", tam >= 10 ? "Karşı kıyı alkışladı, sesi iki dakika sonra geldi." : r ? "Yeni rekorun. Gökyüzü teşekkür etti." : "Bazıları utandı, erken söndü.", tam >= 6); }
    }
}
