using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Lunaparkın dönen aletleri: dönme dolap, atlıkarınca, korsan gemisi. Kapıda E ile binilir, içinden bakılır; yine E ile erken inilir.
    public static class Lunapark
    {
        const int KAB = 10, AT = 8, UCRET = 20; const float R = 12.3f; static Nesne dolap, atli, gemi; static float dA, aA, gA, gF, genlik = .45f, t, eY; static int bin = -1, no; static Vector3 D, A, G_; static float gorT;
        static readonly Rk[] RENK = { 0xd8432f, 0xf2b91f, 0x2f7fae, 0x4f9a4a, 0xe07ab0 }; static readonly int[] YON = { 1, -1 }; public static bool Bindi => bin >= 0;
        static readonly string[][] INIS = { new[] { "Yukarıdan evini gördün. Çatı akıyormuş.", "Borçlar yukarıdan küçük görünüyor. Aşağıda yine aynı.", "Mahallenin tamamını gördün, dedikodusu eksik kaldı." }, new[] { "At hiç yorulmadı, sen yoruldun.", "Yarışı kazanan yok, herkes aynı ata biniyor." }, new[] { "Miden gemide kaldı, sonra alırsın.", "Kaptan sensin demişlerdi. Dümen çiziktirmeymiş.", "Bağırdın ama kimse duymadı, herkes bağırıyordu." } };

        public static void Kur()
        {
            D = Dunya.DOLAP; D.y += Zemin(D.x, D.z); A = Dunya.ATLI; A.y = Zemin(A.x, A.z) + .3f; G_ = Dunya.GEMI; G_.y = Zemin(G_.x, G_.z) + 7; dolap = new Nesne("Dolap", Dolap()); atli = new Nesne("Atlikarinca", Atli()); gemi = new Nesne("Gemi", Gemi());
            Kapi(0, D.x, D.z - 5.2f, "Dönme dolaba bin"); Kapi(1, A.x, A.z - 6.6f, "Atlıkarıncaya bin"); Kapi(2, G_.x, G_.z - 3.4f, "Gemiye bin"); Olay.Dinle("oyunBasladi", () => bin = -1); Test.Ekle("lunapark", a => Bin(a.Length > 1 ? int.Parse(a[1]) : 0)); Test.Deger("lunapark", () => bin); Test.Deger("gemiaci", () => gA);
        }
        static void Kapi(int k, float x, float z, string ad) => Kisiler.NoktaEkle(new Nokta { x = x, z = z, r = 2.6f, yazi = () => bin == k ? "İn" : bin >= 0 || G.isAdi != null || Kavga.aktif || Oyuncu.sirt != null || Oyuncu.mod != Mod.Yaya || Zabita.Yildiz >= 1 ? null : ad + " · " + UCRET + " TL", fn = () => { if (bin == k) In(); else if (G.k.para < UCRET) Arayuz.KisaMesaj("Bilet " + UCRET + " TL. Cebinde o kadar yok.", 2); else { G.Para(-UCRET, "Lunapark bileti"); Bin(k); } } });
        static void Bin(int k)
        {
            if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true); Silah.Kaldir(); bin = k; t = 0; eY = Zemin(Oyuncu.x, Oyuncu.z); Kamera.egim = .12f; Ses.Cal("gong", .6f); if (k == 0) { float en = 9; for (int i = 0; i < KAB; i++) { float f = Mathf.Abs(AciFark(dA + i * Mathf.PI * 2 / KAB, -Mathf.PI / 2)); if (f < en) { en = f; no = i; } } Kamera.yaw = -Mathf.PI * .62f; } else if (k == 1) { no = 0; float en = 99; for (int i = 0; i < AT; i++) { var q = At(i); float u = Hip(q.x - Oyuncu.x, q.z - Oyuncu.z); if (u < en) { en = u; no = i; } } Kamera.yaw = aA + no * Mathf.PI * 2 / AT + Mathf.PI / 2; } else Kamera.yaw = -Mathf.PI / 2;
            Arayuz.KisaMesaj("Etrafa bakabilirsin. Erken inmek için " + (Girdi.mobil ? "İn'e dokun." : Girdi.TusAd(Tus.Etk) + "."), 1);
        }
        static void In() { int k = bin; bin = -1; Kamera.Isinla(); Arayuz.KisaMesaj(G.Sec(INIS[k]), 1); Olay.Yay("lunapark"); }
        static Vector3 Kabin(int i) { float a = dA + i * Mathf.PI * 2 / KAB; return new Vector3(D.x + Mathf.Cos(a) * R, D.y + Mathf.Sin(a) * R, D.z); }
        static Vector3 At(int i) { float a = aA + i * Mathf.PI * 2 / AT; return new Vector3(A.x + Mathf.Sin(a) * 4, A.y + .85f + Mathf.Sin(G.t * 2.4f + i * 1.9f) * .28f, A.z + Mathf.Cos(a) * 4); }

        static float haberT, haber2T;
        public static void Adim(float dt)
        {
            if (!G.test && haber2T < 70 && G.OyuncuOzgur && (haber2T += dt) >= 70 && !G.Isaret("yeni-eglence")) { G.IsaretKoy("yeni-eglence"); G.Bildir("Mahalleye eğlence geldi", "Parkta bilek masası ve bir köpek, iskelede olta, çiftlikte kaçak tavuk, terzide kıyafet. Araçlarda radyo da var.", Ikon.radyo); }
            if (!G.test && haberT < 20 && G.OyuncuOzgur && (haberT += dt) >= 20 && !G.Isaret("yeni-dogu")) { G.IsaretKoy("yeni-dogu"); G.Bildir("Mahalle doğuya büyüdü", "Silahçı Şakir, lunapark ve rampalar orada. Halı sahada maç, parkta halay var.", Ikon.donmeDolap); }
            t += dt; dA = Mathf.Repeat(dA + dt * Mathf.PI * 2 / 46, Mathf.PI * 2); aA = Mathf.Repeat(aA + dt * .62f, Mathf.PI * 2); genlik = Mathf.MoveTowards(genlik, bin == 2 ? t < 15 ? 1.12f : .3f : .42f, dt * .11f); float ea = gF; gF += dt * 1.55f; gA = Mathf.Sin(gF) * genlik; if (bin == 1) Kamera.yaw += dt * .62f;
            if (bin == 2 && Mathf.Sin(ea) * Mathf.Sin(gF) < 0) { Ses.Cal("gemiRuzgar", Mathf.Clamp01(genlik)); if (genlik > .8f) Ses.Cal("ciglik", .8f); } if (bin >= 0 && (t > (bin == 0 ? 46 : bin == 1 ? 21 : 19) || Oyuncu.mod != Mod.Yaya)) In();
            float ux = Oyuncu.x - 330, uz = Oyuncu.z - 86, u = Hip(ux, uz); bool v = u < 330; dolap.Acik = v; atli.Acik = gemi.Acik = u < 200; if (!v) return; gorT -= dt;
            dolap.Koy(D.x, D.y, D.z, 0); dolap.m[0] = Matrix4x4.Rotate(Quaternion.Euler(0, 0, dA * Mathf.Rad2Deg)); for (int i = 0; i < KAB; i++) { var q = Kabin(i) - D; dolap.m[1 + i] = Matrix4x4.TRS(q, Quaternion.Euler(0, 0, Mathf.Sin(G.t * 1.3f + i) * 2.4f), Vector3.one); } dolap.Yaz(dt);
            if (u < 200) { atli.Koy(A.x, A.y, A.z, aA); for (int i = 0; i < AT; i++) atli.m[1 + i] = Matrix4x4.Translate(new Vector3(0, Mathf.Sin(G.t * 2.4f + i * 1.9f) * .28f, 0)); atli.Yaz(dt); gemi.t.SetPositionAndRotation(G_, Quaternion.Euler(0, 0, gA * Mathf.Rad2Deg)); gemi.Yaz(dt); }
            if (Gok.gece > .35f && u < 260) for (int i = 0; i < KAB; i++) { Rk c = RENK[i % 5]; Trafik.Isik(Kabin(i) + Vector3.back * 1.3f, c.C32(255), 1.5f, Gok.gece * (.55f + .3f * Mathf.Sin(G.t * 4 + i * 1.3f))); }
        }
        /// Kamera: binilen aletin içinden bakış.
        public static void Kam(float yaw, float egim, out Vector3 p, out Quaternion q)
        {
            q = Quaternion.Euler(egim * Mathf.Rad2Deg, yaw * Mathf.Rad2Deg, 0); if (bin == 0) { p = Kabin(no) + new Vector3(0, -.78f, 0); }
            else if (bin == 1) { p = At(no) + new Vector3(0, 1.42f, 0); } else { var d = Quaternion.Euler(0, 0, gA * Mathf.Rad2Deg); p = G_ + d * new Vector3(2.7f, -3.55f, 0); q = d * q; }
            float g = Mathf.Min(1, t / .7f); if (g < 1) p = Vector3.Lerp(new Vector3(Oyuncu.x, eY + 1.7f, Oyuncu.z), p, g * g * (3 - 2 * g));
        }

        // ---- Modeller
        static Mesh Dolap()
        {
            var y = new Yapi { kemik = 0 }; int n = KAB * 2; foreach (float z in new[] { -1.15f, 1.15f }) for (int i = 0; i < n; i++)
                {
                    float a = i * Mathf.PI * 2 / n, b = (i + 1) * Mathf.PI * 2 / n; Vector3 p = new Vector3(Mathf.Cos(a) * R, Mathf.Sin(a) * R, z), q = new Vector3(Mathf.Cos(b) * R, Mathf.Sin(b) * R, z); y.Boru(p, q, .13f, 0xf4efe2, 5); y.Boru(p * .62f + Vector3.forward * z * .38f, q * .62f + Vector3.forward * z * .38f, .08f, 0xe07ab0, 4); if (i % 2 == 0) y.Boru(new Vector3(0, 0, z), p, .09f, 0xf4efe2, 4); y.Isik(.9f, .25f); y.Kure(p.x, p.y, z * 1.12f, .17f, .17f, .17f, RENK[i % 5], new Ay { s = 6, t = 4 }); y.Isik(0, 0);
                }
            for (int i = 0; i < KAB; i++) { float a = i * Mathf.PI * 2 / KAB; var p = new Vector3(Mathf.Cos(a) * R, Mathf.Sin(a) * R, 0); y.Boru(p + Vector3.back * 1.2f, p + Vector3.forward * 1.2f, .08f, 0x4a4f57, 5); } y.Boru(0, 0, -1.7f, 0, 0, 1.7f, .75f, 0xf2b91f, 12);
            for (int i = 0; i < KAB; i++)
            {
                y.kemik = 1 + i; Rk c = RENK[i % 5]; foreach (int e in YON) { foreach (int q in YON) y.Boru(e * .82f, -2.05f, q * .72f, e * .5f, -.28f, q * .45f, .035f, 0x4a4f57, 4); y.Kutu(e * .85f, -1.72f, 0, .07f, .72f, 1.5f, c); y.Kutu(0, -1.72f, e * .75f, 1.7f, .72f, .07f, c); y.Kutu(e * .55f, -1.74f, 0, .4f, .1f, 1.36f, 0x8a5c38); }
                y.Kutu(0, -2.08f, 0, 1.76f, .1f, 1.56f, 0x5a5f66); y.Silindir(0, -.3f, 0, 1.12f, .1f, .42f, 8, c, new Ay { ust = 0xf4efe2 }); y.Silindir(0, -.36f, 0, 1.14f, 1.14f, .08f, 8, 0xf4efe2);
            }
            return y.Ag("Dolap", 1);
        }
        static Mesh Atli()
        {
            var y = new Yapi { kemik = 0 }; y.Silindir(0, 0, 0, 5.1f, 5.1f, .16f, 24, 0xe8c48a); y.Silindir(0, .16f, 0, .75f, .75f, 3.3f, 12, 0x7a2f6f); for (int i = 0; i < 12; i++) { float a = i * Mathf.PI / 6; y.Isik(.8f, .25f); y.Kure(Mathf.Sin(a) * 5.35f, 3.62f, Mathf.Cos(a) * 5.35f, .13f, .13f, .13f, 0xffe9a8, new Ay { s = 6, t = 4 }); y.Isik(0, 0); y.At(0, 0, 0, a, () => { y.Kutu(0, 3.72f, 5.28f, 2.76f, .42f, .1f, i % 2 == 0 ? (Rk)0xd8432f : (Rk)0xf4efe2); y.Kutu(0, 1.7f, .78f, .3f, 1.3f, .04f, 0xf2d98a); }); }
            y.Silindir(0, 3.85f, 0, 5.5f, .35f, 1.7f, 12, 0xd8432f, new Ay { ust = 0xf2b91f }); y.Kure(0, 5.75f, 0, .32f, .32f, .32f, 0xf2b91f);
            for (int i = 0; i < AT; i++)
            {
                float a = i * Mathf.PI * 2 / AT; Rk g = new Rk[] { 0xf6f1e4, 0x8a5c38, 0x3a3f46, 0xd9b98a }[i % 4], c = RENK[i % 5]; y.kemik = 0; y.At(Mathf.Sin(a) * 4, 0, Mathf.Cos(a) * 4, a + Mathf.PI / 2, () => y.Boru(0, .1f, 0, 0, 3.8f, 0, .035f, 0xf2d98a, 6)); y.kemik = 1 + i;
                y.At(Mathf.Sin(a) * 4, .85f, Mathf.Cos(a) * 4, a + Mathf.PI / 2, () =>
                {
                    y.Kure(0, .2f, 0, .27f, .29f, .62f, g); y.Boru(0, .3f, .42f, 0, .86f, .72f, .15f, g, 8); y.Kure(0, .92f, .84f, .13f, .15f, .27f, g); y.Kutu(0, .75f, .5f, .06f, .52f, .16f, c); foreach (int e in YON) { y.Boru(e * .15f, .1f, .42f, e * .17f, -.32f, .72f, .055f, g, 5); y.Boru(e * .17f, -.32f, .72f, e * .17f, -.62f, .5f, .045f, g, 5); y.Boru(e * .15f, .1f, -.42f, e * .17f, -.3f, -.7f, .06f, g, 5); y.Boru(e * .17f, -.3f, -.7f, e * .17f, -.6f, -.86f, .045f, g, 5); y.Kure(e * .1f, .98f, .92f, .03f, .035f, .03f, 0x1a1a1a, new Ay { s = 5, t = 3 }); }
                    y.Boru(0, .32f, -.55f, 0, -.05f, -.86f, .07f, c, 5); y.Kutu(0, .48f, -.05f, .44f, .08f, .5f, c, new Ay { ust = 0xf2b91f });
                });
            }
            return y.Ag("Atlikarinca", 1);
        }
        static Mesh Gemi()
        {
            var y = new Yapi { kemik = 0 }; foreach (int e in YON) foreach (int q in YON) y.Boru(0, 0, e * 1.35f, q * 2.4f, -4.4f, e * 1.02f, .09f, 0xf4efe2, 6); y.Boru(0, 0, -1.6f, 0, 0, 1.6f, .22f, 0xf2b91f, 10); const int N = 12;
            for (int i = 0; i < N; i++)
            {
                float a = i / (float)N * 2 - 1, b = (i + 1) / (float)N * 2 - 1, m = (a + b) / 2; float Yk(float u) => -5.45f + u * u * 1.35f; float dy = Yk(b) - Yk(a), dx = (b - a) * 4.1f, el = Mathf.Sqrt(dx * dx + dy * dy) + .06f, w = 1.12f * (1 - m * m * m * m * .55f);
                y.At(m * 4.1f, Yk(m), 0, new Vector3(0, 0, Mathf.Atan2(dy, dx)), () => { y.Kutu(0, 0, 0, el, .16f, w * 1.7f, 0x6b3f22); foreach (int e in YON) { y.Kutu(0, .3f, e * w, el, .62f, .1f, 0x8a4f2a); y.Kutu(0, .64f, e * w, el, .1f, .18f, 0xf2b91f); y.Kutu(0, .28f, e * (w + .055f), el, .16f, .03f, 0xd8432f); } });
                if (i % 2 == 1 && i < N - 1 || i == 0) y.At(m * 4.1f, Yk(m) + .42f, 0, new Vector3(0, 0, Mathf.Atan2(dy, dx)), () => { y.Kutu(0, 0, 0, .42f, .1f, w * 1.75f, 0xb98a5a); });
            }
            foreach (int e in YON) { y.Boru(e * 4.1f, -4.1f, 0, e * 4.75f, -2.9f, 0, .16f, 0x6b3f22, 7); y.Kure(e * 4.8f, -2.75f, 0, .26f, .26f, .26f, 0xf2b91f); } return y.Ag("Gemi", 1);
        }
    }
}
