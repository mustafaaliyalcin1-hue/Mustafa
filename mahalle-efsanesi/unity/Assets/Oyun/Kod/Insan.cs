using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// Bir karakterin görünüşü. Boş renkler varsayılana düşer.
    public sealed class Gorunus
    {
        public Rk ten = 0xe0a57e, sac = 0x2a1c14, ust = 0x3d5a80, ic = 0xe8e4da, alt = 0x2c3444, ayak = 0x2a211c, sapkaRenk = 0x5a5148, goz = 0x2b1a10;
        public Rk? ruj, kravat, serit, gozluk, kasRenk;
        public string sacTip = "kisa", sapka, tip = "kazak";   // sacTip: kisa uzun kel dik at topuz kivircik · sapka: kasket bere esarp kask zabita sef · tip: ceket yelek kazak onluk kapsonlu
        public int biyik, sakal; public float kilo = 1, burun = 1, kas = 1;
        public bool elbise, kisaKol, fosfor, kizgin, vizor;
        public Gorunus Kopya() => (Gorunus)MemberwiseClone();
    }

    /// Tek çizimlik, 11 kemikli low-poly karakter geometrisi. +z ileri, ayaklar y=0.
    public static class Insan
    {
        public const int KOK = 0, GOVDE = 1, KAFA = 2, KOLL = 3, ONL = 4, KOLR = 5, ONR = 6, BACL = 7, ALTL = 8, BACR = 9, ALTR = 10, KEMIK = 11;
        static readonly int[] Ust = { -1, KOK, GOVDE, GOVDE, KOLL, GOVDE, KOLR, KOK, BACL, KOK, BACR };
        static readonly Vector3[] Yer = { new Vector3(0, .88f, 0), new Vector3(0, .04f, 0), new Vector3(0, .52f, 0), new Vector3(.235f, .43f, 0), new Vector3(.02f, -.27f, 0), new Vector3(-.235f, .43f, 0), new Vector3(-.02f, -.27f, 0), new Vector3(.105f, 0, 0), new Vector3(0, -.42f, 0), new Vector3(-.105f, 0, 0), new Vector3(0, -.42f, 0) };
        static readonly Vector3[] Bagli = BagliHesap();
        static Vector3[] BagliHesap() { var b = new Vector3[KEMIK]; for (int i = 0; i < KEMIK; i++) b[i] = Yer[i] + (Ust[i] >= 0 ? b[Ust[i]] : Vector3.zero); return b; }

        public static Mesh Ag(Gorunus g)
        {
            var y = new Yapi(); float kl = g.kilo; Rk ten = g.ten, ust = g.ust, ic = g.ic, alt = g.alt, ayak = g.ayak, sac = g.sac, kas = g.kasRenk ?? g.sac; bool el = g.elbise;
            Vector3 R(float x, float yy, float z) => new Vector3(x, yy, z);
            y.kemik = KOK; y.Kutu(0, .92f, 0, .34f * kl, .2f, .22f * kl, el ? ust : alt, new Ay { tx = 1.02f });
            if (el) y.Silindir(0, .7f, 0, .3f * kl, .19f * kl, .5f, 9, ust, new Ay { alt = ust * .75f });
            else y.Kutu(0, .985f, 0, .345f * kl, .035f, .225f * kl, 0x2b2019);
            foreach (int s in new[] { 1, -1 })
            {
                y.kemik = s > 0 ? BACL : BACR; y.Kutu(.105f * s, .67f, 0, .17f, .46f, .19f, el ? ten : alt, new Ay { tx = 1.08f, tz = 1.12f });
                y.kemik = s > 0 ? ALTL : ALTR; y.Kutu(.105f * s, .27f, 0, .14f, .44f, .155f, el ? ten : alt, new Ay { tx = 1.18f, tz = 1.18f, alt = el ? ten : alt * .82f });
                y.Kutu(.105f * s, .05f, .045f, .145f, .09f, .29f, ayak, new Ay { tz = .8f, oz = -.025f }); y.Kutu(.105f * s, .012f, .045f, .157f, .026f, .305f, 0xe9e4da);
            }
            // gövde
            y.kemik = GOVDE; bool onluk = g.tip == "onluk", ceketli = g.tip == "ceket" || g.tip == "yelek"; Rk gk = onluk ? ic : ust;
            float sk = Mathf.Sqrt(kl); y.Kutu(0, 1.19f, 0, .36f * kl, .48f, .23f * kl, gk, new Ay { tx = 1.16f / sk, tz = .96f / sk, alt = gk * .8f });
            if (kl > 1.12f) y.Kure(0, 1.1f, .05f, .2f * kl, .19f, .17f * kl, gk, new Ay { s = 9, t = 5 });
            float on = .115f * kl + (kl > 1.12f ? .06f : 0);
            if (ceketli)
            {
                y.Kutu(0, 1.24f, on - .008f, .13f, .38f, .03f, ic, new Ay { tx = 1.4f }); if (g.kravat.HasValue) y.Kutu(0, 1.25f, on + .012f, .045f, .3f, .015f, g.kravat.Value, new Ay { tx = .6f });
                y.Kutu(.085f, 1.27f, on + .006f, .05f, .3f, .02f, ust * .72f, new Ay { don = R(0, 0, -.16f) }); y.Kutu(-.085f, 1.27f, on + .006f, .05f, .3f, .02f, ust * .72f, new Ay { don = R(0, 0, .16f) });
                y.Kutu(-.12f, 1.12f, on, .07f, .015f, .015f, ust * .6f); y.Kutu(.12f, 1.12f, on, .07f, .015f, .015f, ust * .6f);
            }
            if (onluk) { y.Kutu(0, 1.1f, on + .005f, .3f * kl, .52f, .025f, ust, new Ay { tx = .75f }); y.Kutu(0, .84f, on * .9f + .01f, .33f * kl, .3f, .025f, ust, new Ay { alt = ust * .8f }); y.Kutu(0, .98f, on + .02f, .16f, .1f, .015f, ust * .78f); }
            if (g.tip == "kazak") { y.Kutu(0, .99f, 0, .37f * kl, .06f, .24f * kl, ust * .68f); if (g.serit.HasValue) y.Kutu(0, 1.24f, 0, .405f * sk, .07f, .238f * sk, g.serit.Value); }
            if (g.tip == "kapsonlu") { y.Kure(0, 1.42f, -.1f, .16f, .1f, .1f, ust * .8f, new Ay { s = 7, t = 4 }); y.Kutu(0, 1.08f, on, .22f, .12f, .03f, ust * .78f, new Ay { tx = .8f }); foreach (int s in new[] { 1, -1 }) y.Kutu(.04f * s, 1.33f, on, .012f, .14f, .012f, 0xf3ead6); }
            if (g.tip == "yelek") for (int i = 0; i < 3; i++) y.Kutu(.03f, 1.04f + i * .08f, on + .008f, .018f, .018f, .012f, 0xd9b23c);
            if (g.fosfor) { y.Kutu(0, 1.12f, 0, .385f * kl, .05f, .245f * kl, 0xe9f25a); y.Kutu(0, 1.28f, 0, .405f * kl, .05f, .245f * kl, 0xe9f25a); }
            y.Kutu(0, 1.45f, 0, .12f, .1f, .12f, ten * .88f);
            y.Kutu(0, 1.425f, .005f, .2f, .05f, .17f, onluk || ceketli ? ic : ust * .8f, new Ay { tx = .75f, tz = .85f });
            // kollar
            Rk kr = g.tip == "yelek" || onluk ? ic : ust;
            foreach (int s in new[] { 1, -1 })
            {
                y.kemik = s > 0 ? KOLL : KOLR; y.Kutu(.245f * s, 1.24f, 0, .11f, .32f, .12f, kr, new Ay { tx = 1.2f, tz = 1.2f, alt = kr * .88f });
                y.kemik = s > 0 ? ONL : ONR; y.Kutu(.255f * s, .99f, 0, .092f, .26f, .1f, g.kisaKol ? ten : kr, new Ay { tx = 1.12f, tz = 1.12f });
                y.Kutu(.255f * s, .83f, .01f, .085f, .11f, .1f, ten, new Ay { tx = .95f }); y.Kutu(.215f * s, .85f, .05f, .03f, .06f, .04f, ten);
            }
            // kafa
            y.kemik = KAFA; const float cy = 1.66f;
            y.Kure(0, cy, 0, .175f, .2f, .18f, ten, new Ay { s = 12, t = 8 }); y.Kutu(0, cy - .11f, .035f, .21f, .14f, .2f, ten, new Ay { tx = 1.15f, tz = 1.1f, alt = ten * .9f });
            y.Kutu(.178f, cy - .01f, -.01f, .035f, .08f, .055f, ten * .9f); y.Kutu(-.178f, cy - .01f, -.01f, .035f, .08f, .055f, ten * .9f);
            y.Kutu(0, cy - .025f, .19f, .05f * g.burun, .085f, .07f * g.burun, ten * .92f, new Ay { tx = .55f, tz = .4f, oz = -.02f });
            foreach (int s in new[] { 1, -1 })
            {
                y.parlak = .5f; y.Kutu(.068f * s, cy + .03f, .165f, .062f, .056f, .02f, 0xfbf8f2); y.Kutu(.064f * s, cy + .026f, .178f, .03f, .038f, .012f, g.goz); y.parlak = 0;
                y.Kutu(.07f * s, cy + .082f, .17f, .08f, .02f * g.kas, .03f, kas, new Ay { don = R(0, 0, (g.kizgin ? .28f : -.08f) * s) });
                if (g.ruj.HasValue) y.Kutu(.068f * s, cy + .064f, .175f, .068f, .01f, .02f, 0x1d120d);
                if (g.biyik > 0) y.Kutu(.044f * s, cy - .085f, .165f, .095f * (g.biyik > 1 ? 1.25f : 1), .036f, .04f, kas, new Ay { don = R(0, .25f * s, (g.biyik > 1 ? .22f : -.18f) * s) });
            }
            y.Kutu(0, cy - .118f, .148f, .075f, .018f, .02f, g.ruj ?? 0x8d4438);
            if (g.sakal > 0) y.Kure(0, cy - .08f, .02f, .185f, .17f, .185f, sac * (g.sakal == 1 ? 1.3f : 1), new Ay { s = 10, t = 4, u0 = .56f, u1 = 1 });
            if (g.gozluk.HasValue) { y.parlak = .8f; foreach (int s in new[] { 1, -1 }) { y.Kutu(.07f * s, cy + .03f, .19f, .092f, .066f, .012f, g.gozluk.Value); y.Kutu(.15f * s, cy + .04f, .1f, .01f, .014f, .18f, 0x1a1a1a); } y.Kutu(0, cy + .04f, .192f, .05f, .012f, .012f, 0x1a1a1a); y.parlak = 0; }
            Sac(y, g, cy, R);
            return y.Ag("Insan", 1.4f);
        }

        static void Sac(Yapi y, Gorunus g, float cy, System.Func<float, float, float, Vector3> R)
        {
            Rk sac = g.sac; string st = g.sacTip, sp = g.sapka;
            if (st != "kel" && sp != "esarp" && sp != "kask")
            {
                y.Kure(0, cy + .03f, -.018f, .19f, .2f, .192f, sac, new Ay { s = 11, t = 4, u0 = 0, u1 = sp != null ? .5f : .42f }); y.Kure(0, cy, -.03f, .186f, .19f, .18f, sac, new Ay { s = 7, t = 4, u0 = .3f, u1 = .72f, f0 = .25f, f1 = .75f });
                if (sp == null)
                {
                    if (st == "kisa") y.Kutu(0, cy + .17f, .1f, .25f, .07f, .14f, sac, new Ay { tx = .85f, don = R(.25f, 0, 0) });
                    if (st == "dik") for (int i = 0; i < 7; i++) y.Kutu((i % 3 - 1) * .075f, cy + .235f, .1f - (i / 3) * .09f, .06f, .14f, .06f, sac, new Ay { tx = .2f, tz = .2f, don = R(.35f, 0, 0) });
                    if (st == "at") { y.Kutu(0, cy + .16f, .1f, .3f, .08f, .16f, sac, new Ay { tx = .8f, don = R(.3f, 0, .12f) }); y.Kure(0, cy + .05f, -.24f, .06f, .075f, .07f, sac, new Ay { s = 6, t = 4 }); y.Kutu(0, cy + .06f, -.205f, .07f, .05f, .03f, 0xd8501a); y.Kutu(0, cy - .12f, -.27f, .1f, .3f, .08f, sac, new Ay { tx = 1.1f, don = R(.12f, 0, 0) }); }
                    if (st == "uzun") { y.Kutu(0, cy + .16f, .1f, .3f, .08f, .16f, sac, new Ay { tx = .8f, don = R(.3f, 0, -.12f) }); y.Kutu(0, cy - .12f, -.11f, .36f, .36f, .16f, sac, new Ay { tx = .95f }); }
                    if (st == "topuz") { y.Kutu(0, cy + .16f, .09f, .3f, .07f, .16f, sac, new Ay { tx = .8f, don = R(.3f, 0, 0) }); y.Kure(0, cy + .22f, -.1f, .09f, .085f, .09f, sac, new Ay { s = 7, t = 5 }); }
                    if (st == "kivircik") for (int i = 0; i < 14; i++) { float a = i * 2.4f, q = Mathf.Sqrt(i / 14f); y.Kure(Mathf.Sin(a) * q * .17f, cy + .21f - q * .1f, Mathf.Cos(a) * q * .15f - .02f, .075f, .07f, .075f, i % 2 == 1 ? sac : sac * 1.25f, new Ay { s = 5, t = 3 }); }
                }
            }
            Rk r = g.sapkaRenk;
            if (sp == "kasket") { y.Silindir(0, cy + .15f, -.01f, .205f, .19f, .07f, 10, r); y.Kutu(0, cy + .12f, .2f, .22f, .025f, .13f, r * .7f, new Ay { tx = .85f }); y.Silindir(0, cy + .195f, 0, .19f, .1f, .03f, 10, r * 1.12f); }
            if (sp == "bere") { y.Kure(0, cy + .05f, -.01f, .2f, .2f, .2f, r, new Ay { s = 10, t = 4, u1 = .48f }); y.Silindir(0, cy + .06f, -.01f, .207f, .207f, .06f, 10, r * .72f); y.Kure(0, cy + .27f, -.01f, .045f, .045f, .045f, 0xefe9dc, new Ay { s = 5, t = 4 }); }
            if (sp == "zabita") { y.Silindir(0, cy + .13f, 0, .195f, .195f, .06f, 10, 0x16233f); y.Silindir(0, cy + .19f, .01f, .2f, .25f, .07f, 10, 0x25406f); y.Kutu(0, cy + .11f, .2f, .24f, .02f, .12f, 0x0d1424, new Ay { tx = .85f, don = R(.2f, 0, 0) }); y.Kutu(0, cy + .17f, .215f, .06f, .06f, .02f, 0xe8c14a); }
            if (sp == "sef") { y.Silindir(0, cy + .16f, 0, .18f, .18f, .1f, 10, 0xf5f3ee); y.Kure(0, cy + .26f, 0, .22f, .11f, .22f, 0xf5f3ee, new Ay { s = 9, t = 4 }); }
            if (sp == "esarp")
            {
                y.Kure(0, cy + .02f, -.03f, .215f, .225f, .21f, r, new Ay { s = 10, t = 6, f0 = .16f, f1 = .84f }); y.Kure(0, cy + .03f, -.01f, .205f, .222f, .215f, r, new Ay { s = 10, t = 3, u1 = .33f }); y.Kutu(0, cy - .2f, .06f, .26f, .1f, .2f, r, new Ay { tx = .85f }); y.Kutu(0, cy - .28f, -.1f, .3f, .16f, .14f, r * .85f, new Ay { tx = .8f });
                for (int i = 0; i < 6; i++) y.Kutu(Mathf.Sin(i * 1.05f) * .2f, cy + .1f + (i % 2) * .05f, -.05f - Mathf.Abs(Mathf.Cos(i * 1.05f)) * .13f, .03f, .03f, .03f, 0xf5e6c8);
            }
            if (sp == "kask")
            {
                y.parlak = .55f; y.Kure(0, cy + .03f, -.01f, .235f, .24f, .24f, r, new Ay { s = 12, t = 5, u1 = .58f }); y.Kure(0, cy, -.02f, .232f, .24f, .235f, r, new Ay { s = 7, t = 3, u0 = .5f, u1 = .75f, f0 = .2f, f1 = .8f }); y.Kutu(0, cy + .135f, .2f, .32f, .05f, .13f, r * .7f, new Ay { tx = .85f }); y.Kutu(0, cy + .24f, 0, .06f, .03f, .36f, 0xf3efe4);
                if (g.vizor) y.Kutu(0, cy + .03f, .215f, .29f, .12f, .03f, 0x1a2230, new Ay { tx = 1.05f }); y.parlak = 0;
            }
        }

        // ---- Rastgele mahalleli
        static readonly Rk[] TEN = { 0xe9b48e, 0xd99c73, 0xc98a60, 0xf0c29f, 0xb9784f }, SAC = { 0x1d1410, 0x2e1d13, 0x4a2f1c, 0x6b4a2b, 0x8b8580, 0xc9c4bd };
        static readonly Rk[] UST = { 0x3d5a80, 0x8c3b3b, 0x4f7350, 0xc08a3a, 0x5c4a72, 0x2f6b73, 0xa85d3f, 0x6d7480, 0xb9a06f, 0x30353f }, ALT = { 0x2c3444, 0x4a3f35, 0x5b6270, 0x222831, 0x6b5a45 };
        public static Gorunus Mahalleli(Zar r, int i)
        {
            bool kadin = i % 3 == 1, yasli = r.F() < .3f; var g = new Gorunus { ten = r.Sec(TEN), sac = yasli ? SAC[4 + r.N(2)] : SAC[r.N(4)], ust = r.Sec(UST), alt = r.Sec(ALT) };
            if (kadin)
            {
                g.sacTip = r.Sec("uzun", "at", "topuz", "uzun"); g.ruj = 0xb0434d; if (r.F() < .4f) { g.sapka = "esarp"; g.sapkaRenk = r.Sec<Rk>(0xc4517a, 0x3f7f8c, 0xb98a2f, 0x7a4f8f, 0xd8cdb8); }
                g.tip = r.Sec("kazak", "ceket", "kazak"); g.elbise = r.F() < .45f; g.kilo = 1 + r.F() * .22f; g.burun = .85f; return g;
            }
            g.sacTip = yasli && r.F() < .5f ? "kel" : r.Sec("kisa", "kisa", "dik", "kivircik"); g.biyik = r.F() < .5f ? 1 : 0; g.sakal = r.F() < .25f ? 1 : 0;
            g.sapka = yasli && r.F() < .65f ? "kasket" : r.F() < .1f ? "bere" : null; if (g.sapka == "bere") g.sapkaRenk = 0x7a2f2f; g.tip = r.Sec("ceket", "kazak", "yelek", "kapsonlu", "kazak");
            if (r.F() < .4f) g.serit = 0xe9dfc9; g.kilo = 1 + r.F() * r.F() * .5f; g.burun = .9f + r.F() * .5f; return g;
        }
        public static readonly Dictionary<string, Gorunus> Kisi = new Dictionary<string, Gorunus> {
            { "abi", new Gorunus { ten = 0xdfa57c, sac = 0x20140e, sacTip = "dik", ust = 0x8e2f2b, tip = "ceket", ic = 0xf0eadc, alt = 0x2b3852, ayak = 0xe6e0d4, kas = 1.4f, burun = 1.15f } },
            { "kadir", new Gorunus { ten = 0xd8a079, sac = 0x4b4744, biyik = 2, ust = 0x4c2036, tip = "yelek", ic = 0xf3ecd9, kravat = 0xd9a521, alt = 0x2b2028, kilo = 1.42f, kas = 1.6f, burun = 1.4f, kizgin = true } },
            { "nuri", new Gorunus { ten = 0xe2ab86, sac = 0x8d8780, sacTip = "kel", biyik = 1, ust = 0x2d6a4f, tip = "onluk", ic = 0xd9cfae, alt = 0x4a3f35, kilo = 1.2f, gozluk = 0xcfe3ea, burun = 1.3f } },
            { "cemal", new Gorunus { ten = 0xc98f66, sac = 0x2a1c14, biyik = 1, sapka = "kasket", sapkaRenk = 0x6b5b49, ust = 0xefe6d2, tip = "onluk", ic = 0x7a2f16, alt = 0x332b26, burun = 1.2f } },
            { "fikret", new Gorunus { ten = 0xe0a984, sac = 0x151010, sacTip = "dik", sakal = 1, ust = 0xe9eef0, tip = "kazak", serit = 0x1d5b86, alt = 0x22303f } },
            { "hayri", new Gorunus { ten = 0xb97d55, sac = 0xa8a29a, biyik = 2, ust = 0xe0a11b, tip = "yelek", ic = 0x4a5a6b, alt = 0x3a4048, kilo = 1.15f, kas = 1.5f, burun = 1.3f } },
            { "sevim", new Gorunus { ten = 0xefc09c, sac = 0x7a3420, sacTip = "topuz", ruj = 0xc0344a, ust = 0x0f6b63, tip = "onluk", ic = 0xf0c7b4, elbise = true, kilo = 1.18f, burun = .9f } },
            { "defne", new Gorunus { ten = 0xedb992, sac = 0x5a2a18, sacTip = "at", ruj = 0xb93f52, goz = 0x2f5c3c, ust = 0x5fa58c, tip = "ceket", ic = 0xfff8ea, alt = 0x33445c, ayak = 0xd9d2c4, burun = .8f } },
            { "selami", new Gorunus { ten = 0xd69d74, sac = 0x6d5a48, sacTip = "kivircik", biyik = 1, ust = 0xcf6a12, tip = "kazak", serit = 0xf2d9a8, alt = 0x4a3f35, kilo = 1.25f } },
            { "dursun", new Gorunus { ten = 0xd8a27a, sac = 0xb9b3aa, sapka = "bere", sapkaRenk = 0x355d7c, sakal = 1, ust = 0x73624c, tip = "yelek", ic = 0xc9d2cf, alt = 0x46403a } },
            { "ekrem", new Gorunus { ten = 0xc18a62, sac = 0x231a14, sakal = 1, ust = 0x2f4f86, tip = "kazak", serit = 0xd8a021, alt = 0x2f4f86, kilo = 1.2f, kas = 1.5f } },
            { "saban", new Gorunus { ten = 0xdba67f, sac = 0x2b2019, biyik = 1, sapka = "zabita", ust = 0x25406f, tip = "kazak", fosfor = true, alt = 0x16233f, kilo = 1.15f } },
            { "tarik", new Gorunus { ten = 0xd3a27d, sac = 0xe8e3d6, sacTip = "dik", ust = 0x4b3577, tip = "kapsonlu", alt = 0x1e1b2b, gozluk = 0xf0c93a, kasRenk = 0x2b2019 } },
            { "riza", new Gorunus { ten = 0xcf9468, sac = 0x2b1a12, biyik = 2, sapka = "kask", sapkaRenk = 0xc8202a, ust = 0x2a2a2e, tip = "ceket", ic = 0xc8202a, alt = 0x26262b, kilo = 1.12f } },
            { "midye", new Gorunus { ten = 0xc08457, sac = 0x1d1410, sacTip = "kivircik", biyik = 1, ust = 0xe8e4da, tip = "onluk", ic = 0x1f5f8b, alt = 0x2c3444 } },
            { "ramazan", new Gorunus { ten = 0xcf9468, sac = 0x2a1c14, biyik = 2, sapka = "sef", ust = 0xf5f3ee, tip = "onluk", ic = 0xa31621, alt = 0x33302e, kilo = 1.3f, burun = 1.15f } },
            { "naim", new Gorunus { ten = 0xd39a70, sac = 0x3a2a1c, biyik = 1, ust = 0x2c6e2f, tip = "onluk", ic = 0xe9d9b0, alt = 0x4a3f35, kilo = 1.3f, sapka = "kasket", sapkaRenk = 0xd9cfae } },
            { "zeki", new Gorunus { ten = 0xe0a984, sac = 0x5a4030, sakal = 1, ust = 0xf5f3ee, tip = "onluk", ic = 0xa31621, alt = 0x2c3444, sapka = "sef", kilo = 1.35f } },
            { "hamdi", new Gorunus { ten = 0xe9b48e, sac = 0x8b8580, biyik = 1, ust = 0x6b4421, tip = "onluk", ic = 0xf5f3ee, alt = 0x4a3f35, sapka = "sef" } },
        };
        public static Gorunus Baykus(int i) => new Gorunus { ten = TEN[i % 5], sac = 0x1d1410, sacTip = new[] { "kisa", "dik", "kivircik" }[i % 3], ust = i % 2 == 1 ? 0x4b3577 : 0x3a2a5e, tip = "kapsonlu", alt = 0x1e1b2b, gozluk = i % 2 == 1 ? (Rk?)(Rk)0xf0c93a : null, sakal = i % 3 == 1 ? 1 : 0, kizgin = true, kilo = 1 + (i % 3) * .1f };
        public static Gorunus Kaskli(int i) => new Gorunus { ten = TEN[(i + 2) % 5], sac = 0x1d1410, sapka = "kask", vizor = i % 2 == 1, sapkaRenk = 0xc8202a, ust = i % 2 == 1 ? 0x2a2a2e : 0x7c1a1f, tip = "ceket", ic = 0xe8e4da, alt = 0x26262b, biyik = i % 2, kizgin = true, kilo = 1 + (i % 2) * .15f };
        public static Gorunus Zabita(int i) => new Gorunus { ten = TEN[i % 5], sac = 0x2b2019, biyik = i % 2, sapka = "zabita", ust = 0x25406f, tip = "kazak", fosfor = true, alt = 0x16233f, kilo = 1.05f + (i % 3) * .12f };

        // ---- Kemik matrisleri: açı (radyan, XYZ sırası) → mesh uzayı matrisi
        static readonly Matrix4x4[] gecici = new Matrix4x4[KEMIK];
        public static void Matrisler(Vector3[] aci, Vector3 kok, Matrix4x4[] cikis)
        {
            for (int i = 0; i < KEMIK; i++)
            {
                var a = aci[i] * Mathf.Rad2Deg; var q = Quaternion.AngleAxis(a.x, Vector3.right) * Quaternion.AngleAxis(a.y, Vector3.up) * Quaternion.AngleAxis(a.z, Vector3.forward);
                var yerel = Matrix4x4.TRS(i == 0 ? kok : Yer[i], q, Vector3.one); gecici[i] = i == 0 ? yerel : gecici[Ust[i]] * yerel;
                cikis[i] = gecici[i] * Matrix4x4.Translate(-Bagli[i]);
            }
        }
        /// Bir kemiğe bağlı noktanın (ör. el) mesh uzayındaki yeri.
        public static Vector3 KemikNokta(Matrix4x4[] m, int kemik, Vector3 bagliNokta) => m[kemik].MultiplyPoint3x4(bagliNokta);
        public static readonly Vector3 SAG_EL = new Vector3(.255f, .78f, .03f), SOL_EL = new Vector3(-.255f, .78f, .03f), TEPE = new Vector3(0, 1.95f, 0);
    }

    public enum Poz { Yuru, Sur, Arka, Otur, Yat, Dus, Tokat, Gard, Sersem, Konus, Bekle, Dans, El, Ic, Tasi, Kucak }

    public struct PozAyar { public float hiz, gaz, teker, yatis, don, q, y; public bool tepsi, ayak, selam, korku, icer, kol, sol; }

    /// Poz hesaplayıcı: hedef açıları yazar, yumuşatarak uygular. Kodla canlandırma; hazır animasyon yok.
    public sealed class Iskelet
    {
        public readonly Matrix4x4[] m = new Matrix4x4[16];
        readonly Vector3[] a = new Vector3[Insan.KEMIK]; Vector3 kok = new Vector3(0, .88f, 0); public float faz;
        static readonly Vector3[] T = new Vector3[Insan.KEMIK];
        const int KOK = 0, GOVDE = 1, KAFA = 2, KOLL = 3, ONL = 4, KOLR = 5, ONR = 6, BACL = 7, ALTL = 8, BACR = 9, ALTR = 10;
        static float S(float x) => Mathf.Sin(x); static float C(float x) => Mathf.Cos(x);
        public Iskelet() { faz = Random.value * 6; for (int i = 0; i < 16; i++) m[i] = Matrix4x4.identity; }

        // Karakterin sağı artık +x: KOLL/ONL (+x) SAĞ kol, KOLR/ONR (−x) SOL kol.
        public void Uygula(Poz ad, float dt, in PozAyar o)
        {
            for (int i = 0; i < T.Length; i++) T[i] = default;
            float y = .88f, kz = 0, hiz = 12, v = o.hiz;
            switch (ad)
            {
                case Poz.Yuru:
                    {
                        float kos = Mathf.Clamp01((v - 2.4f) / 3), g = Mathf.Min(1, v / 1.2f); if (v > .1f) faz += dt * (4.4f + v * 1.45f); float s = S(faz), c = C(faz), ad_ = (.5f + kos * .42f) * g;
                        T[BACL].x = -s * ad_ - kos * .15f; T[BACR].x = s * ad_ - kos * .15f; T[ALTL].x = Mathf.Max(0, c) * (.75f + kos * .75f) * g + .04f; T[ALTR].x = Mathf.Max(0, -c) * (.75f + kos * .75f) * g + .04f;
                        T[KOLL].x = s * (.45f + kos * .5f) * g; T[KOLR].x = -s * (.45f + kos * .5f) * g; T[ONL].x = T[ONR].x = -.2f - kos * 1.25f; T[KOLL].z = .1f; T[KOLR].z = -.1f;
                        T[GOVDE].x = .03f + kos * .2f; T[GOVDE].y = s * .12f * g; T[KOK].y = -s * .08f * g; T[KAFA].x = -kos * .14f; T[KAFA].y = -s * .05f; y += Mathf.Abs(c) * (.03f + kos * .045f) * g - kos * .03f; hiz = 18;
                        if (v < .1f) { faz += dt * 1.6f; float t = faz; T[GOVDE].x = S(t) * .015f; T[KOLL].z = .1f + S(t) * .02f; T[KOLR].z = -.1f - S(t) * .02f; T[KAFA].y = S(t * .37f) * .3f; T[ONL].x = T[ONR].x = -.12f; }
                        if (o.tepsi) { T[KOLL].x = -1.35f; T[ONL].x = -.35f; T[KOLL].z = .25f; T[KOLR].x *= .5f; }
                        break;
                    }
                case Poz.Tasi: goto case Poz.Yuru;
                case Poz.Sur:
                    y = .74f; T[KOK].x = .02f; T[GOVDE].x = .22f + o.gaz * .06f - o.teker * .5f; T[KAFA].x = -.18f + o.teker * .3f; T[KAFA].y = o.don * .4f; T[GOVDE].z = -o.yatis * .3f; T[BACL].x = T[BACR].x = -1.22f; T[ALTL].x = T[ALTR].x = 1.3f; T[BACL].z = .28f; T[BACR].z = -.28f;
                    T[KOLL].x = -1.05f + o.don * .22f; T[KOLR].x = -1.05f - o.don * .22f; T[ONL].x = T[ONR].x = -.22f; T[KOLL].z = .22f; T[KOLR].z = -.22f;
                    if (o.ayak) { T[BACR].x = -.55f; T[ALTR].x = .5f; T[BACR].z = -.5f; }
                    if (o.selam) { faz += dt * 9; T[KOLR].x = -2.7f; T[KOLR].z = -.4f - S(faz) * .3f; }
                    hiz = 14; break;
                case Poz.Arka:
                    y = .8f; T[GOVDE].x = .1f; T[BACL].x = T[BACR].x = -1.25f; T[ALTL].x = T[ALTR].x = 1.35f; T[BACL].z = .38f; T[BACR].z = -.38f; T[KOLL].x = T[KOLR].x = -.95f; T[ONL].x = T[ONR].x = -.7f; T[ONL].y = -.5f; T[ONR].y = .5f;
                    if (o.korku) { faz += dt * 16; T[KOLL].x = -2.6f + S(faz) * .2f; T[KOLR].x = -2.6f - S(faz) * .2f; T[ONL].x = T[ONR].x = -.3f; }
                    break;
                case Poz.Otur:
                    faz += dt; y = o.y > 0 ? o.y : .5f; T[BACL].x = T[BACR].x = -1.5f; T[ALTL].x = T[ALTR].x = 1.45f; T[BACL].z = .12f; T[BACR].z = -.12f; T[GOVDE].x = .06f + S(faz) * .02f; T[KOLL].x = T[KOLR].x = -.5f; T[ONL].x = T[ONR].x = -.8f; T[KAFA].y = S(faz * .5f) * .4f;
                    if (o.icer) { float q = Mathf.Max(0, S(faz * .8f)); T[KOLL].x = -.7f - q * .7f; T[ONL].x = -.9f - q * 1.1f; T[KAFA].x = -q * .25f; }
                    break;
                case Poz.Yat: faz += dt * 1.4f; y = .16f; T[KOK].x = -1.57f; T[KOLL].z = .5f; T[KOLR].z = -.5f; T[KOLR].x = -2.6f; T[ONR].x = -1.2f; T[ALTR].x = .6f; T[BACR].x = -.4f; T[GOVDE].x = S(faz) * .03f; break;
                case Poz.Dus: faz += dt * 14; y = .55f; T[KOLL].x = -2.4f + S(faz) * .8f; T[KOLR].x = -2.4f + C(faz) * .8f; T[KOLL].z = .7f; T[KOLR].z = -.7f; T[BACL].x = -.9f + S(faz * 1.1f) * .7f; T[BACR].x = -.2f + C(faz) * .7f; T[ALTL].x = 1; T[ALTR].x = .6f; hiz = 25; break;
                case Poz.Tokat:
                    {
                        float q = o.q, s = o.sol ? -1 : 1, p = q < .35f ? q / .35f : 1, b = q < .35f ? 0 : Mathf.Min(1, (q - .35f) / .25f); int K1 = s > 0 ? KOLL : KOLR, O1 = s > 0 ? ONL : ONR, K2 = s > 0 ? KOLR : KOLL, O2 = s > 0 ? ONR : ONL;
                        T[K1].x = -1.35f; T[K1].z = s * (1.5f * p - 2.3f * b); T[O1].x = -.15f; T[GOVDE].y = s * (.6f * p - 1.3f * b); T[KAFA].y = -s * (.3f * p - .7f * b); T[BACL].x = -.3f; T[BACR].x = .25f; T[ALTR].x = .3f; hiz = 30; T[K2].x = -.6f; T[O2].x = -1.6f; break;
                    }
                case Poz.Gard:
                    faz += dt * 5; y = .85f + S(faz) * .015f; T[GOVDE].x = .12f; T[KOLL].x = T[KOLR].x = -1; T[ONL].x = T[ONR].x = -1.4f; T[KOLL].z = .15f; T[KOLR].z = -.15f; T[BACL].x = -.35f; T[ALTL].x = .4f; T[BACR].x = .25f; T[ALTR].x = .3f;
                    if (v > .3f) { T[BACL].x += S(faz * 2) * .4f; T[BACR].x -= S(faz * 2) * .4f; }
                    break;
                case Poz.Sersem: faz += dt * 6; T[GOVDE].z = S(faz) * .25f; T[GOVDE].x = .2f + C(faz) * .1f; T[KAFA].z = C(faz) * .4f; T[KOLL].z = .5f; T[KOLR].z = -.5f; T[BACL].x = S(faz) * .2f; T[BACR].x = -S(faz) * .2f; break;
                case Poz.Konus: faz += dt * 3.2f; T[KOLL].x = -.7f - S(faz) * .35f; T[ONL].x = -1.1f + S(faz * 1.7f) * .3f; T[KOLR].x = -.2f; T[ONR].x = -.4f - Mathf.Max(0, S(faz * .6f)) * .8f; T[KAFA].x = S(faz * 1.3f) * .08f; T[KAFA].y = S(faz * .7f) * .15f; T[KOLL].z = .15f; T[KOLR].z = -.12f; T[GOVDE].y = S(faz * .8f) * .06f; break;
                case Poz.Bekle:
                    faz += dt * 1.5f; T[KOLL].z = .1f; T[KOLR].z = -.1f; T[ONL].x = T[ONR].x = -.15f; T[GOVDE].x = S(faz) * .02f; T[KAFA].y = S(faz * .45f) * .45f;
                    if (o.kol) { T[KOLL].x = T[KOLR].x = -.75f; T[ONL].x = T[ONR].x = -1.35f; T[ONL].y = -.9f; T[ONR].y = .9f; }
                    break;
                case Poz.Dans: faz += dt * 7; T[KOLL].z = 1.5f; T[KOLR].z = -1.5f; T[ONL].z = .5f + S(faz) * .3f; T[ONR].z = -.5f + S(faz) * .3f; T[GOVDE].z = S(faz) * .12f; T[BACL].x = -Mathf.Max(0, S(faz)) * .7f; T[ALTL].x = Mathf.Max(0, S(faz)) * .9f; T[BACR].x = -Mathf.Max(0, -S(faz)) * .7f; T[ALTR].x = Mathf.Max(0, -S(faz)) * .9f; y += Mathf.Abs(C(faz)) * .04f; break;
                case Poz.El: faz += dt * 9; T[KOLL].x = -2.8f; T[KOLL].z = .3f + S(faz) * .35f; T[ONL].z = S(faz) * .3f; T[KOLR].z = -.1f; break;
                case Poz.Ic: faz += dt * 3; y = .8f; T[GOVDE].x = .95f; T[KAFA].x = .1f; T[KOLL].x = T[KOLR].x = -1.5f; T[ONL].x = T[ONR].x = -.5f; T[BACL].x = -.35f; T[BACR].x = -.1f; T[ALTL].x = .4f; T[ALTR].x = .25f; break;
                case Poz.Kucak: // kucağında kedi: iki kol önde
                    {
                        faz += dt * (v > .1f ? 4.4f + v * 1.45f : 1.6f); float s = S(faz), g = Mathf.Min(1, v / 1.2f); T[BACL].x = -s * .5f * g; T[BACR].x = s * .5f * g; T[ALTL].x = Mathf.Max(0, C(faz)) * .75f * g; T[ALTR].x = Mathf.Max(0, -C(faz)) * .75f * g;
                        T[KOLL].x = T[KOLR].x = -.8f; T[ONL].x = T[ONR].x = -.9f; T[ONL].y = -.8f; T[ONR].y = .8f; T[KAFA].x = .2f; hiz = 14; break;
                    }
            }
            float u = dt > 0 ? 1 - Mathf.Exp(-hiz * dt) : 1; for (int i = 0; i < T.Length; i++) a[i] += (T[i] - a[i]) * u;
            kok.y += (y - kok.y) * u; kok.z += (kz - kok.z) * u; Insan.Matrisler(a, kok, m);
        }
    }
}
