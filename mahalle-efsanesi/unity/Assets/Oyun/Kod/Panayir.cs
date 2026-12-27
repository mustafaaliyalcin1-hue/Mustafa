using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Küçük oyunların yerinde duran tezgâhları: teneke standı, güç kulesi, hurdalık köşesi, yıkama yeri, tabelalar.
    public static class Panayir
    {
        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);
        public static void Dunya()
        {
            Mahalle.Dunya.Tabela("FAL BAKILIR", 0x5a2f6f, 0xffe27a, null, Fal.X - .95f, Zemin(Fal.X, Fal.Z) + .62f, Fal.Z + .35f, .9f, .4f, 0);
            foreach (var o in Eglence.L) { if (o is Teneke t) Stand(t.x, t.z - 4.4f); else if (o is GucKulesi g) Kule(g.KX, g.KZ + .32f); else if (o is Hurda h) Hurdalik(h.x, h.z + 3.2f); else if (o is Yikama w) Yikama_(w.x, w.z); }
        }
        /// Çizgili tenteli, arkası perdeli teneke standı; raf 1.02 m'de.
        static void Stand(float x, float z)
        {
            float h = Zemin(x, z); var y = Mahalle.Dunya.Y(x, z); Rk a = 0xd8432f, b = 0xf6f1e4; y.At(x, h, z, 0, () =>
            {
                y.desen = 3; y.Kutu(0, .5f, 0, 2.6f, 1, .5f, 0x9a6236, new Ay { ust = 0xc79a5c }); y.desen = 0; y.Kutu(0, 1, 0, 2.7f, .045f, .6f, 0x7a4a26); y.Kutu(0, 1.45f, -1.35f, 3.8f, 2.9f, .1f, 0x2f5f7a, new Ay { alt = 0x234a60 }); foreach (int e in new[] { 1, -1 }) { y.Kutu(e * 1.9f, 1.45f, -.6f, .1f, 2.9f, 1.6f, 0x3a7090); y.Boru(e * 1.9f, 0, .75f, e * 1.9f, 3, .75f, .05f, b, 6); }
                for (int i = 0; i < 10; i++) { float X = -2 + i * .4f; Rk c = i % 2 == 0 ? a : b; y.Dort(V(X, 2.75f, 1.1f), V(X + .4f, 2.75f, 1.1f), V(X + .4f, 3.3f, -1.4f), V(X, 3.3f, -1.4f), c); y.Dort(V(X, 2.74f, 1.1f), V(X, 3.29f, -1.4f), V(X + .4f, 3.29f, -1.4f), V(X + .4f, 2.74f, 1.1f), c * .65f); y.Dort(V(X, 2.45f, 1.1f), V(X + .4f, 2.45f, 1.1f), V(X + .4f, 2.75f, 1.1f), V(X, 2.75f, 1.1f), c); }
                y.Isik(1, .012f); for (int i = 0; i < 7; i++) y.Kure(-1.8f + i * .6f, 2.38f, 1.1f, .06f, .06f, .06f, 0xffe6a0); y.Isik(0, 0); for (int i = 0; i < 4; i++) { float X = -1.5f + i; Rk c = i % 2 == 0 ? 0xb98a5a : 0xe0a0b8; y.Kure(X, 2.02f, -1.15f, .17f, .2f, .15f, c); y.Kure(X, 2.3f, -1.12f, .13f, .13f, .12f, c); foreach (int e in new[] { 1, -1 }) y.Kure(X + e * .1f, 2.41f, -1.12f, .045f, .045f, .03f, c * .85f); y.Kure(X, 2.28f, -1.01f, .05f, .04f, .03f, 0xf6e6d0); } y.Kutu(0, 1.82f, -1.15f, 3.6f, .05f, .36f, 0x7a4a26);
            });
            KutuEkle(x - 1.95f, z - 1.45f, x + 1.95f, z + .32f, h + 3); Mahalle.Dunya.Tabela("TENEKE DEVİR", 0x7a2f16, 0xffe27a, "Beş top · Ayı hayalî", x, h + 3.65f, z + .9f, 3.4f, .8f, 0);
        }
        /// Güç kulesi: çizgili direk, basamaklı yazılar, tepede çan, önde vurma kütüğü.
        static void Kule(float x, float z)
        {
            float h = Zemin(x, z), B = GucKulesi.BOY + .75f; var y = Mahalle.Dunya.Y(x, z); Rk[] c = { 0x3f7fae, 0x3f9e5a, 0xf2b91f, 0xe0701a, 0xc8202a }; y.At(x, h, z, Mathf.PI, () =>
            {
                y.Kutu(0, .3f, 0, 1.5f, .6f, .8f, 0x7a2f6f, new Ay { ust = 0x9a4a8a }); for (int i = 0; i < 5; i++) { float a = .6f + i * GucKulesi.BOY / 5; y.Kutu(0, a + GucKulesi.BOY / 10, -.05f, .74f, GucKulesi.BOY / 5, .3f, c[i], new Ay { alt = c[i] * .8f }); } y.Kutu(0, .6f + GucKulesi.BOY / 2, .11f, .12f, GucKulesi.BOY, .04f, 0x23252b); foreach (int e in new[] { 1, -1 }) y.Kutu(e * .4f, .6f + GucKulesi.BOY / 2, -.02f, .06f, GucKulesi.BOY, .38f, 0xf6f1e4); y.Isik(.9f, .012f); for (int i = 0; i < 12; i++) foreach (int e in new[] { 1, -1 }) y.Kure(e * .4f, .85f + i * .47f, .19f, .045f, .045f, .045f, 0xffe6a0); y.Isik(0, 0);
                y.Kutu(0, B + .12f, -.05f, 1.1f, .24f, .5f, 0x7a2f6f); y.parlak = .8f; y.Kure(0, B + .55f, .05f, .3f, .28f, .3f, 0xe8b93a); y.Silindir(0, B + .36f, .05f, .32f, .36f, .1f, 16, 0xd8a52c); y.parlak = 0; y.Silindir(0, .16f, 1.05f, .26f, .3f, .32f, 14, 0x8a5a30, new Ay { ust = 0xd8b27a }); y.Boru(0, .1f, .75f, 0, .1f, .4f, .05f, 0x50565e, 6);
            });
            string[] ad = { "SİVRİSİNEK", "ÇIRAK", "HAMAL", "PEHLİVAN", "EFSANE" }; for (int i = 0; i < 5; i++) Yazi.Ekle(ad[i], 1, new Vector3(x + .24f, h + .6f + (i + .5f) * GucKulesi.BOY / 5, z - .105f), Mathf.PI, .1f, .3f, 0xffffff); KutuEkle(x - .78f, z - .42f, x + .78f, z + .42f, h + B); Mahalle.Dunya.Tabela("GÜÇ KULESİ", 0x7a2f6f, 0xffe27a, null, x, h + B + 1.35f, z - .1f, 2.2f, .55f, Mathf.PI);
        }
        /// Settar'ın köşesi: sac çit, hurda yığını, el arabası.
        static void Hurdalik(float x, float z)
        {
            float h = Zemin(x, z); var y = Mahalle.Dunya.Y(x, z); Rk pas = 0xa0673e, gri = 0x9aa0a6; y.At(x, h, z, Mathf.PI, () =>
            {
                y.desen = 8; y.Kutu(0, 1, -.9f, 6, 2, .08f, 0x6f8a8f, new Ay { alt = pas }); y.desen = 0; for (int i = 0; i < 18; i++) { float a = i * 2.4f, r = .12f * i, X = 1.9f + Mathf.Sin(a) * r * .5f, Z = -.1f + Mathf.Cos(a) * r * .22f, Y = .85f - i * .042f; Rk c = i % 3 == 0 ? pas : i % 3 == 1 ? gri : 0x5b6b78; if (i % 4 == 0) y.Simit(X, Y, Z, .26f, .07f, .07f, 14, 6, 0x23252b, new Vector3(a, .4f, 0)); else if (i % 4 == 1) y.Boru(X - .4f, Y, Z, X + .4f, Y + .15f, Z + .1f, .06f, c, 7); else y.Kutu(X, Y, Z, .45f, .3f, .35f, c, new Ay { don = new Vector3(a * .3f, a, a * .2f) }); } y.Kure(1.9f, .1f, -.1f, 1.25f, .6f, .6f, 0x6b5a48, new Ay { s = 9, t = 5 });
                y.Kutu(-1.9f, .62f, 0, 1.5f, .12f, .9f, 0x9a6236, new Ay { ust = 0xb98a5a }); foreach (int e in new[] { 1, -1 }) { y.Simit(-2.1f, .34f, e * .52f, .3f, .045f, .045f, 16, 6, 0x23252b, new Vector3(Mathf.PI / 2, 0, 0)); y.Boru(-1.2f, .62f, e * .35f, -.35f, .85f, e * .35f, .03f, 0x7a5230, 5); y.Kutu(-1.9f, .85f, e * .44f, 1.5f, .34f, .04f, 0x8a5a30); } y.Kutu(-2.1f, .9f, 0, .5f, .4f, .5f, gri); y.Boru(-2.3f, .8f, .1f, -1.3f, 1.1f, -.1f, .05f, pas, 7);
            });
            KutuEkle(x - 3, z + .75f, x + 3, z + 1.05f, h + 2); KutuEkle(x - 3.1f, z - .55f, x - .75f, z + .75f, h + 1.1f); KutuEkle(x + 1.1f, z - .5f, x + 2.8f, z + .75f, h + 1.2f); Mahalle.Dunya.Tabela("SETTAR HURDA", 0x4a3a2a, 0xffc46a, "Paslı ama dürüst", x, h + 2.45f, z + .82f, 3.4f, .8f, Mathf.PI);
        }
        /// Oto yıkama köşesi: su hattı, kova, tabela.
        static void Yikama_(float x, float z)
        {
            float tz = z - 3.6f, h = Zemin(x + 3.4f, z), hx = x + 3.4f; var y = Mahalle.Dunya.Y(x, z); Rk c1 = 0xb9c4c8, c2 = 0xa9b6bb; Mahalle.Dunya.Serit(x - 3.2f, x + 3.2f, z - 5.6f, z - .9f, .045f, (a, b) => ((Mathf.FloorToInt(a / .8f) + Mathf.FloorToInt(b / .8f)) & 1) != 0 ? c1 : c2, .8f, .8f);
            y.At(hx, h, z - .6f, Mathf.PI / 2, () => { y.Kutu(0, .6f, 0, .5f, 1.2f, .4f, 0x1f6f86, new Ay { ust = 0x2b8aa5 }); y.Kutu(0, .85f, .21f, .3f, .3f, .02f, 0xf6f1e4); y.Simit(.32f, .75f, 0, .2f, .04f, .04f, 16, 6, 0xe0701a, new Vector3(0, 0, Mathf.PI / 2)); y.Simit(.37f, .72f, 0, .17f, .04f, .04f, 16, 6, 0xe0701a, new Vector3(0, 0, Mathf.PI / 2)); y.Silindir(-.6f, .17f, .2f, .17f, .13f, .34f, 12, 0x3f7fd0, new Ay { ust = 0xbfe3f2 }); y.Silindir(-.95f, .17f, 0, .17f, .13f, .34f, 12, 0xd8432f, new Ay { ust = 0xffffff }); y.Kure(-.95f, .36f, 0, .13f, .07f, .13f, 0xffffff); });
            KutuEkle(hx - .3f, z - 1.2f, hx + .3f, z - .1f, h + 1.2f); y.Boru(hx, h, z - 1.6f, hx, h + 2.5f, z - 1.6f, .05f, 0x50565e, 6); Mahalle.Dunya.Tabela("OTO YIKAMA", 0x1d5b86, 0xffffff, "İç dış · Vicdan hariç", hx, h + 2.6f, z - 1.52f, 2.4f, .75f, 0); DaireEkle(hx, z - 1.6f, .1f, h + 2);
        }
    }
}
