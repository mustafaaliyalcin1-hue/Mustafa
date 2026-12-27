using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// Bir karakterin görünüşü. Boş renkler varsayılana düşer.
    public sealed class Gorunus
    {
        public Rk ten = 0xe0a57e, sac = 0x2a1c14, ust = 0x3d5a80, ic = 0xe8e4da, alt = 0x2c3444, ayak = 0x2a211c, sapkaRenk = 0x5a5148, goz = 0x2b1a10;
        public Rk? ruj, kravat, serit, gozluk, kasRenk;
        public string sacTip = "kisa", sapka, tip = "kazak";   // sacTip: kisa uzun kel tac dik at topuz kivircik · sapka: kasket bere esarp kask zabita sef kaptan hasir deri · tip: ceket yelek kazak onluk kapsonlu tulum · biyik: 1 ince 2 gür 3 pala · sakal: 1 kirli 2 gür
        public int biyik, sakal; public float kilo = 1, burun = 1, kas = 1;
        public bool elbise, kisaKol, fosfor, kizgin, vizor;
        public string ek = "";   // süsler: zincir kalem havlu kupe usta(gözlük) guvercin cizgi uzunsakal baykus
        public Gorunus Kopya() => (Gorunus)MemberwiseClone();
    }

    /// Halkalarla tanımlı yumuşak yüzey: kumaş, saç, sakal ve yüz parçaları bunun üstüne oturur.
    public sealed class Kalip
    {
        readonly Hk[] h; readonly float us, e;
        public Kalip(float us, params Hk[] h) { this.us = us; e = 2 / us; this.h = h; }
        public Hk Al(float y) { int i = 0; while (i < h.Length - 2 && y > h[i + 1].y) i++; Hk a = h[i], b = h[i + 1]; float t = Mathf.Clamp01((y - a.y) / (b.y - a.y)); return new Hk(y, Mathf.Lerp(a.rx, b.rx, t), Mathf.Lerp(a.rz, b.rz, t), a.k, Mathf.Lerp(a.oz, b.oz, t)); }
        static float Us(float v, float e) => (v < 0 ? -1 : 1) * Mathf.Pow(Mathf.Abs(v), e);
        /// f: tur (0 ön, .25 = +x), sis: yüzeyden dışarı pay.
        public Vector3 N(float f, float y, float sis) { var q = Al(y); float a = f * Harita.TAU; return new Vector3(Us(Mathf.Sin(a), e) * (q.rx + sis), y, q.oz + Us(Mathf.Cos(a), e) * (q.rz + sis)); }
        public float Z(float x, float y) { var q = Al(y); float t = Mathf.Clamp01(Mathf.Abs(x) / q.rx); return q.oz + q.rz * Mathf.Pow(1 - Mathf.Pow(t, us), 1 / us); }
        public void Kabuk(Yapi y, int s, bool alt, bool ust) => y.Kabuk(s, us, alt, ust, h);
        // Kumaş satırları gövde halkalarına denk gelsin: alttaki yüzey kumaşı delmesin
        float[] Sira(float y0, float y1) { var l = new List<float> { y0 }; foreach (var q in h) if (q.y > y0 + .004f && q.y < y1 - .004f) l.Add(q.y); l.Add(y1); return l.ToArray(); }
        /// Ön yüze oturan kumaş: altta sol/sağ kenar l0,r0 · üstte l1,r1.
        public void Yama(Yapi y, float y0, float y1, float l0, float r0, float l1, float r1, float sis, Rk c, int nx, int ny)
        {
            var sy = Sira(y0, y1); ny = sy.Length - 1; var p = new Vector3[nx + 1, ny + 1]; for (int i = 0; i <= nx; i++) for (int j = 0; j <= ny; j++) { float yy = sy[j], t = (yy - y0) / (y1 - y0), x = Mathf.Lerp(Mathf.Lerp(l0, l1, t), Mathf.Lerp(r0, r1, t), i / (float)nx); p[i, j] = new Vector3(x, yy, Z(x, yy) + sis); } y.Izgara(p, new[] { c }, false);
        }
        /// Çepeçevre bant.
        public void Bant(Yapi y, int s, float y0, float y1, float sis, Rk c) { var sy = Sira(y0, y1); int n = sy.Length - 1; var p = new Vector3[s + 1, n + 1]; for (int i = 0; i <= s; i++) for (int j = 0; j <= n; j++) p[i, j] = N(i / (float)s, sy[j], sis); y.Izgara(p, new[] { c }, true); }
    }

    /// Tek çizimlik, 11 kemikli low-poly karakter geometrisi. +z ileri, ayaklar y=0.
    public static class Insan
    {
        public const int KOK = 0, GOVDE = 1, KAFA = 2, KOLL = 3, ONL = 4, KOLR = 5, ONR = 6, BACL = 7, ALTL = 8, BACR = 9, ALTR = 10, KEMIK = 11;
        static readonly int[] Ust = { -1, KOK, GOVDE, GOVDE, KOLL, GOVDE, KOLR, KOK, BACL, KOK, BACR };
        static readonly Vector3[] Yer = { new Vector3(0, .88f, 0), new Vector3(0, .04f, 0), new Vector3(0, .52f, 0), new Vector3(.235f, .43f, 0), new Vector3(.02f, -.27f, 0), new Vector3(-.235f, .43f, 0), new Vector3(-.02f, -.27f, 0), new Vector3(.105f, 0, 0), new Vector3(0, -.42f, 0), new Vector3(-.105f, 0, 0), new Vector3(0, -.42f, 0) };
        static readonly Vector3[] Bagli = BagliHesap();
        static Vector3[] BagliHesap() { var b = new Vector3[KEMIK]; for (int i = 0; i < KEMIK; i++) b[i] = Yer[i] + (Ust[i] >= 0 ? b[Ust[i]] : Vector3.zero); return b; }

        static readonly int[] YON = { 1, -1 };
        static Vector3 R(float x, float yy, float z) => new Vector3(x, yy, z);
        static Vector4 N4(float x, float yy, float z, float r) => new Vector4(x, yy, z, r);
        static Hk H(float y, float rx, float rz, Rk k, float oz = 0) => new Hk(y, rx, rz, k, oz);
        public static Mesh Ag(Gorunus g) { var y = new Yapi(); Ciz(y, g); return y.Ag("Insan", 1.4f); }
        /// Deneme için: en kalabalık karakterin üçgen sayısı.
        public static int EnCokUcgen() { int n = 0; foreach (var g in Kisi.Values) { var y = new Yapi(); Ciz(y, g); n = Mathf.Max(n, y.UcgenSayisi); } return n; }

        static void Ciz(Yapi y, Gorunus g)
        {
            float kl = g.kilo, sk = Mathf.Sqrt(kl), gb = Mathf.Clamp01((kl - 1.05f) / .37f), kb = 1 + (kl - 1) * .4f; string ek = g.ek ?? "";
            bool el = g.elbise, kadin = g.ruj.HasValue || el, onluk = g.tip == "onluk", tulum = g.tip == "tulum", ceket = g.tip == "ceket", yelek = g.tip == "yelek";
            Rk ten = g.ten, ust = g.ust, ic = g.ic, alt = g.alt, ayak = g.ayak, gk = onluk || tulum ? ic : ust, kr = yelek || onluk || tulum ? ic : ust;
            // kalça, etek
            y.kemik = KOK;
            if (el) y.Kabuk(12, 2.1f, false, false, H(.5f, .02f, .02f, ust * .3f), H(.475f, .24f * kl, .205f * kl, ust * .4f), H(.468f, .262f * kl, .225f * kl, ust * .8f), H(.64f, .232f * kl, .196f * kl, ust * .9f), H(.82f, .196f * kl, .15f * kl, ust), H(.95f, .165f * kl, .118f * kl, ust));
            else y.Kabuk(8, 2.4f, true, false, H(.8f, .075f * kl, .07f * kl, alt * .85f), H(.838f, .15f * kl, .11f * kl, alt * .92f), H(.95f, .166f * kl, .118f * kl, alt, .01f * gb));
            foreach (int s in YON)
            {
                float lx = .105f * s * (1 + (kl - 1) * .35f), lb = el ? .8f : kb; Rk ba = el ? ten : alt;
                y.kemik = s > 0 ? BACL : BACR; y.At(lx, 0, 0, () => y.Kabuk(7, 2.2f, true, false, H(.42f, .036f * lb, .04f * lb, ba * .9f), H(.472f, .066f * lb, .07f * lb, ba * .92f), H(.67f, .078f * lb, .085f * lb, ba), H(.87f, .088f * lb, .099f * lb, ba), H(.93f, .055f * lb, .065f * lb, ba)));
                y.kemik = s > 0 ? ALTL : ALTR; float bi = el ? .04f : .064f * kb;
                y.At(lx, 0, 0, () =>
                {
                    y.Kabuk(7, 2.2f, false, true, H(.078f, bi, bi * 1.1f, ba * .74f), H(.3f, .06f * lb, .066f * lb, ba * .94f, -.006f), H(.45f, .064f * lb, .068f * lb, ba * .92f), H(.502f, .036f * lb, .04f * lb, ba * .92f));
                    y.parlak = .18f; y.Kabuk(8, 2.7f, true, false, H(0, .062f, .126f, 0xe9e4da, .045f), H(.027f, .066f, .131f, 0xf3efe6, .045f), H(.0275f, .06f, .123f, ayak * .9f, .043f), H(.072f, .056f, .1f, ayak * 1.15f, .031f), H(.112f, .045f, .054f, ayak, -.002f)); y.parlak = 0;
                });
            }
            // gövde
            float bel = kadin ? .9f : 1, om = kadin ? .93f : 1; y.kemik = GOVDE;
            var T = new Kalip(2.5f, H(.885f, .174f * kl, .127f * kl, gk * .78f, .012f * gb), H(.97f, .172f * kl * bel, (.122f + .008f * gb) * kl, gk * .86f, .022f * gb), H(1.07f, .168f * kl * bel, (.117f + .018f * gb) * kl, gk * .94f, .032f * gb), H(1.18f, .18f * sk * (1 + .12f * gb), (.12f + .012f * gb) * kl * (kadin ? 1.07f : 1), gk, .022f * gb + (kadin ? .01f : 0)),
                H(1.285f, .19f * sk * om, .121f * sk, gk * 1.02f, kadin ? .008f : .003f), H(1.365f, .172f * sk * om, .102f * sk, gk * 1.04f, -.006f), H(1.41f, .112f * sk, .08f, gk * 1.04f, -.008f), H(1.44f, .06f, .058f, gk, -.004f));
            T.Kabuk(y, 12, false, false); y.Kabuk(8, 2, false, false, H(1.39f, .062f * sk, .062f, ten * .82f), H(1.5f, .06f * sk, .064f, ten * .9f));
            if (ek.Contains("cizgi")) for (int i = 0; i < 3; i++) T.Bant(y, 12, 1.0f + i * .115f, 1.05f + i * .115f, .004f, g.serit ?? (Rk)0xf3efe4);
            else if (g.serit.HasValue && !ceket) T.Bant(y, 12, 1.19f, 1.255f, .004f, g.serit.Value);
            if (ceket || yelek)
            {
                float d = yelek ? 1.12f : 1.04f; T.Yama(y, d, 1.415f, -.012f, .012f, -.066f, .066f, .005f, ic, 2, 4);
                if (g.kravat.HasValue) { T.Yama(y, d + .02f, 1.37f, -.024f, .024f, -.013f, .013f, .009f, g.kravat.Value, 1, 3); T.Yama(y, 1.365f, 1.4f, -.015f, .015f, -.02f, .02f, .013f, g.kravat.Value * .85f, 1, 1); }
                foreach (int s in YON) { T.Yama(y, d, 1.4f, s > 0 ? .012f : -.026f, s > 0 ? .026f : -.012f, s > 0 ? .055f : -.115f, s > 0 ? .115f : -.055f, .01f, ust * .7f, 1, 3); T.Yama(y, 1.0f, 1.014f, s > 0 ? .06f : -.125f, s > 0 ? .125f : -.06f, s > 0 ? .06f : -.125f, s > 0 ? .125f : -.06f, .005f, ust * .55f, 2, 1); }
                y.parlak = .5f; for (int i = 0; i < (yelek ? 3 : 2); i++) { float by = .96f + i * .065f; y.Pul(.012f, by, T.Z(.012f, by) + .004f, .011f, .011f, .005f, yelek ? 0xe0b83c : 0x2a211c, 6); } y.parlak = 0;
                if (ceket && g.serit.HasValue) T.Bant(y, 12, .885f, .925f, .005f, g.serit.Value);
            }
            else if (!onluk) T.Bant(y, 12, .884f, .93f, .005f, ust * .66f);
            if (ek.Contains("zincir")) { y.parlak = .7f; y.Hortum(4, 0xe8bd3f, false, N4(.014f, 1.05f, T.Z(.014f, 1.05f) + .008f, .005f), N4(.06f, 1.012f, T.Z(.06f, 1.012f) + .012f, .005f), N4(.12f, 1.035f, T.Z(.12f, 1.035f) + .008f, .005f)); y.parlak = 0; }
            if (onluk || tulum)
            {
                var q = T.Al(.985f); T.Yama(y, .97f, 1.31f, -.135f * kl, .135f * kl, -.09f, .09f, .011f, ust, 6, 4); T.Bant(y, 12, .955f, .99f, .011f, ust * .72f); T.Yama(y, 1.02f, 1.09f, -.06f, .06f, -.055f, .055f, .014f, ust * .8f, 2, 1);
                foreach (int s in YON) y.Hortum(4, ust * .85f, false, N4(.084f * s, 1.3f, T.Z(.084f, 1.3f) + .008f, .011f), N4(.092f * s, 1.385f, .062f, .011f), N4(.085f * s, 1.415f, -.01f, .011f), N4(.05f * s, 1.33f, -.112f * sk, .011f));
                if (onluk) { y.kemik = KOK; y.Kabuk(8, 2.4f, false, false, H(.62f, q.rx + .024f, q.rz + .03f, ust * .78f, q.oz * .5f + .006f).F(-.2f, .2f), H(.8f, q.rx + .02f, q.rz + .022f, ust * .9f, q.oz * .8f + .004f).F(-.2f, .2f), H(.985f, q.rx + .01f, q.rz + .01f, ust, q.oz).F(-.2f, .2f)); y.kemik = GOVDE; }
                else T.Bant(y, 12, .884f, .96f, .006f, ust);
            }
            if (g.tip == "kapsonlu") { y.Kure(0, 1.405f, -.085f, .15f * sk, .072f, .095f, ust * .82f, new Ay { s = 9, t = 5, yum = true }); T.Yama(y, 1.0f, 1.12f, -.12f, .12f, -.085f, .085f, .012f, ust * .8f, 3, 1); foreach (int s in YON) y.Hortum(3, 0xf3ead6, false, N4(.036f * s, 1.39f, T.Z(.036f, 1.39f) + .008f, .006f), N4(.04f * s, 1.25f, T.Z(.04f, 1.25f) + .008f, .006f)); }
            if (g.fosfor) { T.Bant(y, 12, .97f, 1.33f, .007f, 0xdcec3e); T.Bant(y, 12, 1.03f, 1.07f, .011f, 0xe4e8ea); T.Bant(y, 12, 1.19f, 1.23f, .011f, 0xe4e8ea); }
            y.Kabuk(9, 2, false, false, H(1.392f, .1f, .088f, (onluk || ceket || yelek || tulum ? ic : ust) * .95f), H(1.448f, .076f, .074f, onluk || ceket || yelek || tulum ? ic : ust * .8f, .002f));
            if (ek.Contains("havlu")) { var p = new Vector3[2, 6]; Vector2[] yol = { new Vector2(1.14f, .142f), new Vector2(1.28f, .14f), new Vector2(1.405f, .07f), new Vector2(1.43f, 0), new Vector2(1.4f, -.08f), new Vector2(1.2f, -.14f) }; for (int j = 0; j < 6; j++) { p[0, j] = R(.085f, yol[j].x, yol[j].y); p[1, j] = R(.185f, yol[j].x - (j > 0 && j < 5 ? .014f : 0), yol[j].y); } y.Izgara(p, new Rk[] { 0xc8402f, 0xf7f3ea, 0xf7f3ea, 0xf7f3ea, 0xf7f3ea, 0xc8402f }, false); }
            if (ek.Contains("guvercin")) { y.Kure(.215f, 1.49f, -.01f, .05f, .052f, .092f, 0xdfe3e8, new Ay { s = 7, t = 5, yum = true, alt = 0x9aa3ae }); y.Kure(.215f, 1.55f, .06f, .032f, .034f, .034f, 0x5f8a82, new Ay { s = 6, t = 4, yum = true }); y.Kutu(.215f, 1.545f, .1f, .012f, .012f, .03f, 0xe0a040, new Ay { tx = .4f }); y.Kutu(.215f, 1.485f, -.12f, .055f, .014f, .1f, 0x8e96a3); }
            // kollar ve eller
            foreach (int s in YON)
            {
                float kx = (kl - 1) * .05f * s, ka = (1 + (kl - 1) * .35f) * (kadin ? .87f : 1), on = g.kisaKol ? .86f : 1; Rk ok = g.kisaKol ? ten : kr;
                y.kemik = s > 0 ? KOLL : KOLR; y.At(.236f * s + kx, 1.35f, 0, R(0, 0, .06f * s), () => y.Kabuk(7, 2.1f, true, true, H(-.312f, .026f * ka, .028f * ka, kr * .86f), H(-.275f, .049f * ka, .052f * ka, kr * .88f), H(-.13f, .058f * ka, .061f * ka, kr * .96f), H(.022f, .07f * ka, .073f * ka, kr * 1.04f), H(.064f, .036f * ka, .042f * ka, kr * 1.04f)));
                y.kemik = s > 0 ? ONL : ONR; y.At(.255f * s + kx, 1.08f, 0, () =>
                {
                    y.Kabuk(7, 2.1f, false, true, H(-.222f, .042f * ka * on, .045f * ka * on, ok * .78f), H(-.2f, .044f * ka * on, .047f * ka * on, ok * .92f), H(0, .05f * ka * on, .053f * ka * on, ok * .92f), H(.036f, .026f * ka, .028f * ka, ok * .9f));
                    if (ceket && g.serit.HasValue) y.Kabuk(7, 2.1f, false, false, H(-.225f, .046f * ka, .049f * ka, g.serit.Value), H(-.195f, .048f * ka, .051f * ka, g.serit.Value));
                });
                y.At(.255f * s + kx * .6f, 0, .004f, () => { y.Kabuk(6, 2.4f, true, false, H(.722f, .013f, .024f, ten * .9f, .018f), H(.75f, .026f, .044f, ten * .96f, .016f), H(.805f, .031f, .051f, ten, .009f), H(.872f, .027f, .032f, ten * .95f)); y.Hortum(4, ten * .98f, true, N4(-.006f * s, .832f, .04f, .015f), N4(-.016f * s, .795f, .066f, .015f), N4(-.014f * s, .765f, .07f, .008f)); });
            }
            y.kemik = KAFA; y.At(0, 1.66f, 0, () => Kafa(y, g, ek, kadin)); y.kemik = 0;
        }

        // Kafa kendi uzayında: (0,0,0) = kafa ortası
        static void Kafa(Yapi y, Gorunus g, string ek, bool kadin)
        {
            Rk ten = g.ten, sac = g.sac, kas = g.kasRenk ?? g.sac; float cg = 1 + (g.kilo - 1) * .22f, b = g.burun; string sp = g.sapka, st = g.sacTip; Rk al = Rk.Karis(ten, 0xd8604a, .1f);
            var B = new Kalip(2.25f, H(-.21f, .074f * cg, .072f, ten * .9f, .04f), H(-.172f, .134f * cg, .13f, ten * .96f, .027f), H(-.095f, .177f * cg, .17f, al, .012f), H(0, .197f, .19f, ten, .003f), H(.08f, .194f, .19f, ten, 0), H(.155f, .16f, .162f, ten * 1.02f, -.003f), H(.205f, .09f, .092f, ten * 1.03f, -.006f), H(.224f, .03f, .03f, ten * 1.03f, -.008f));
            if (st == "kel" && sp == null) y.parlak = .12f; B.Kabuk(y, 12, true, true); y.parlak = 0;
            Vector4 P(float x, float dy, float r, float pay) => N4(x, dy, B.Z(x, dy) + pay, r);
            if (!(st == "uzun" && sp == null) && sp != "esarp" && sp != "kask") foreach (int s in YON) y.Kure(.2f * s, -.008f, -.012f, .022f, .044f, .03f, ten * .92f, new Ay { s = 5, t = 4, yum = true });
            // gözler: ak, göz bebeği, ışıltı, kırpan kapak
            float faz = .5f + .5f * Mathf.Repeat(g.ust.r * 7.3f + g.alt.b * 13.1f + g.sac.g * 31.7f + g.burun * 3.1f + g.kilo * 5.7f, 1);
            foreach (int s in YON)
            {
                float ex = .071f * s, ey = .028f; y.At(ex, ey, B.Z(ex, ey) - .002f, R(-.04f, .27f * s, 0), () =>
                {
                    y.parlak = .35f; y.Pul(0, 0, 0, .038f, kadin ? .046f : .043f, .012f, 0xfdfbf6, 10); y.Pul(-.005f * s, -.003f, .0085f, .023f, .029f, .005f, g.goz, 9); y.parlak = 0; y.Pul(.007f, .009f, .0136f, .0078f, .009f, .0015f, 0xffffff, 5);
                    var p = new Vector3[5, 3]; for (int i = 0; i < 5; i++) { float u = (i - 2) / 2f, q = 1 - u * u, e = g.kizgin ? u * s * .01f - .008f : 0; p[i, 0] = R(u * .041f, .029f - .013f * u * u + e, .004f + .004f * q); p[i, 1] = R(u * .043f, .04f - .016f * u * u + e * .6f, .0045f + .0118f * q); p[i, 2] = R(u * .045f, .053f - .02f * u * u, -.005f); }
                    y.satir = new[] { .7f, .37f, 0f }; y.esik = faz; y.Izgara(p, new Rk[] { kadin ? (Rk)0x1d120d : ten * .62f, ten * .9f, ten }, false); y.esik = 0;
                });
                float ks = g.kas * (kadin ? .72f : 1); y.Hortum(4, kas, true, P(.024f * s, g.kizgin ? .07f : .086f, .0085f * ks, .004f), P(.068f * s, .1f, .0115f * ks, .005f), P(.118f * s, g.kizgin ? .104f : .083f, .0045f * ks, .003f));
                if (kadin || g.kilo > 1.15f) y.At(.114f * s, -.058f, B.Z(.114f, -.058f) - .001f, R(.12f, .56f * s, 0), () => y.Pul(0, 0, 0, .034f, .025f, .003f, Rk.Karis(ten, 0xe0503f, .24f), 7));
            }
            y.Hortum(6, Rk.Karis(ten, 0xd0503a, .08f), true, P(0, .04f, .01f, -.006f), P(0, 0, .017f * b, .006f), P(0, -.034f, .027f * b, .014f * b + .004f), P(0, -.056f, .013f * b, .012f * b));
            Rk du = g.ruj ?? Rk.Karis(ten * .5f, 0x9c2f28, .45f); float gu = g.kizgin ? -.008f : .011f, da = kadin ? 1.35f : 1; y.Hortum(4, du, true, P(-.044f, -.123f + gu, .003f, .001f), P(-.016f, -.125f, .0078f * da, .001f), P(.016f, -.125f, .0078f * da, .001f), P(.044f, -.123f + gu, .003f, .001f));
            // bıyık: 1 ince, 2 gür, 3 palabıyık (uçları kıvrık) · sakal: 1 kirli, 2 gür
            if (g.biyik > 0) foreach (int s in YON)
                if (g.biyik == 1) y.Hortum(5, kas, true, P(.003f * s, -.083f, .011f, .008f), P(.042f * s, -.091f, .0135f, .007f), P(.075f * s, -.107f, .004f, .003f));
                else if (g.biyik == 2) y.Hortum(5, kas, true, P(.002f * s, -.084f, .018f, .011f), P(.045f * s, -.094f, .023f, .011f), P(.086f * s, -.116f, .018f, .004f), P(.1f * s, -.14f, .005f, .001f));
                else y.Hortum(5, kas, true, P(.002f * s, -.084f, .017f, .012f), P(.05f * s, -.096f, .023f, .014f), P(.1f * s, -.094f, .016f, .018f), P(.138f * s, -.058f, .009f, .03f), P(.13f * s, -.026f, .003f, .036f));
            if (g.sakal > 0) Sakal(y, B, g.sakal == 1 ? Rk.Karis(ten, sac, .5f) : sac, ek.Contains("uzunsakal") ? .17f : g.sakal == 1 ? 0 : .04f, g.sakal == 1 ? .004f : .02f);
            if (g.gozluk.HasValue)
            {
                Rk ca = g.gozluk.Value; bool seffaf = ca.b > .5f; foreach (int s in YON)
                { float gz = B.Z(.072f, .028f) + .021f; y.At(.072f * s, .026f, gz, R(0, .16f * s, 0), () => { y.parlak = .5f; y.Pul(0, 0, 0, .053f, .051f, .004f, 0x241c18, 12, .8f); y.parlak = .8f; if (!seffaf) y.Pul(0, 0, -.001f, .046f, .044f, .004f, ca, 9); y.parlak = 0; }); y.Hortum(3, 0x241c18, false, N4(.122f * s, .035f, gz - .012f, .0055f), N4(.2f * s, .03f, .03f, .0055f), N4(.205f * s, .02f, -.03f, .0055f)); }
                y.Hortum(3, 0x241c18, false, N4(-.022f, .036f, B.Z(0, .03f) + .023f, .005f), N4(.022f, .036f, B.Z(0, .03f) + .023f, .005f));
            }
            Sac(y, g, B, kadin);
            if (sp != null) Sapka(y, g, B, sp);
            if (ek.Contains("usta")) { float gz = B.Z(.062f, .13f) + .034f; B.Bant(y, 14, .108f, .138f, .034f, 0x2a211c); foreach (int s in YON) y.At(.06f * s, .125f, gz, R(-.25f, .2f * s, 0), () => { y.parlak = .5f; y.Pul(0, 0, 0, .053f, .044f, .012f, 0x9a7a42, 9, .72f); y.parlak = .85f; y.Pul(0, 0, .004f, .042f, .034f, .004f, 0x5fa0b0, 8); y.parlak = 0; }); }
            if (ek.Contains("kalem")) y.Hortum(5, 0xe8b02b, true, N4(.212f, .045f, .09f, .008f), N4(.216f, .03f, -.07f, .008f));
            if (ek.Contains("kupe")) { y.parlak = .7f; foreach (int s in YON) y.Pul(.207f * s, -.072f, -.004f, .02f, .024f, .006f, 0xe8bd3f, 9, .62f); y.parlak = 0; }
        }
        static void Sakal(Yapi y, Kalip B, Rk c, float uz, float kal)
        {
            const int s = 10, t = 4; var p = new Vector3[s + 1, t + 1]; for (int i = 0; i <= s; i++)
            {
                float f = -.285f + .57f * i / s, k = Mathf.Abs(f) / .285f, u = k * k * (3 - 2 * k), yu = Mathf.Lerp(-.148f, .005f, u), yb = Mathf.Lerp(-.205f - uz, -.12f, k * k); p[i, 0] = R(0, -.212f - uz * 1.12f, .045f);
                for (int j = 1; j <= t; j++) { float v = (j - 1) / (t - 1f); p[i, j] = B.N(f, Mathf.Lerp(yb, yu, v), Mathf.Lerp(kal, .002f, v * v)); }
            }
            y.Izgara(p, new[] { c * .75f, c * .85f, c, c * 1.08f, c * .95f }, false);
        }
        // Saç çizgisi: önden (0) arkaya (8) kafa yüksekliği
        static readonly float[] KISA = { .124f, .128f, .1f, -.045f, .036f, -.05f, -.12f, -.137f, -.14f }, KADIN = { .13f, .118f, .06f, -.02f, .012f, -.05f, -.11f, -.12f, -.12f }, KASK = { .082f, .078f, .05f, -.085f, -.105f, -.115f, -.125f, -.13f, -.13f }, ESARP = { .112f, .092f, -.05f, -.19f, -.24f, -.24f, -.24f, -.24f, -.24f }, DERI = { .108f, .106f, .07f, -.09f, -.12f, -.09f, -.125f, -.135f, -.135f };
        /// Kafayı saran yumuşak kabuk (saç, kask, eşarp). sis(i, tur, yükselti): kalınlık.
        static void Kabuklu(Yapi y, Kalip B, Rk c, float[] ke, System.Func<int, float, float, float> sis, float tepe, int t = 4, float tel = .09f, bool agiz = false, Rk? serit = null, float ust = .224f, float yan = 0)
        {
            const int s = 16; int o = agiz ? 1 : 0; bool kapat = ust > .2f; var p = new Vector3[s + 1, t + 1 + o]; var r = new Rk[s + 1, t + 1 + o];
            for (int i = 0; i <= s; i++)
            {
                float f = i / (float)s, k0 = ke[i <= 8 ? i : 16 - i] - (i > 0 && i < 4 ? yan : 0);
                for (int j = 0; j <= t; j++)
                {
                    float u = j / (float)t, v = 1 - Mathf.Pow(1 - u, 1.5f), q = sis(i, f, u); var P = B.N(f, Mathf.Lerp(k0, ust, v), q); P.y += q * v * .85f; if (kapat && j == t) P = R(0, ust + tepe, -.008f);
                    p[i, j + o] = P; r[i, j + o] = (serit.HasValue && i % 8 == 0 ? serit.Value : c) * ((.86f + .26f * u) * (i % 2 == 0 ? 1 - tel : 1 + tel));
                }
                if (agiz) { p[i, 0] = B.N(f, k0 + .006f, .002f); r[i, 0] = c * .22f; }
            }
            y.Izgara(p, null, true, false, r);
        }
        static void Sac(Yapi y, Gorunus g, Kalip B, bool kadin)
        {
            Rk c = g.sac; string st = g.sacTip; bool sapkali = g.sapka != null; if (st == "kel" || g.sapka == "esarp" || g.sapka == "kask") return; float On(float f) => Mathf.Max(0, Mathf.Cos(f * Harita.TAU));
            if (st == "tac") { var p = new Vector3[11, 4]; for (int i = 0; i <= 10; i++) { float f = .19f + .062f * i, k = Mathf.Abs(i - 5) / 5f; for (int j = 0; j < 4; j++) p[i, j] = B.N(f, Mathf.Lerp(Mathf.Lerp(-.135f, -.03f, k * k), .075f, j / 3f), j == 0 ? .006f : j == 3 ? .002f : .02f); } y.Izgara(p, new[] { c * .85f, c, c * 1.1f, c }, false); return; }
            if (sapkali) { Kabuklu(y, B, c, kadin ? KADIN : KISA, (i, f, u) => .008f, 0, 2, .09f, false, null, .12f); if (st == "uzun") Arka(); return; }
            if (st == "kisa") Kabuklu(y, B, c, KISA, (i, f, u) => .006f + Mathf.Pow(u, .6f) * (.022f + .026f * Mathf.Max(0, Mathf.Cos((f - .07f) * Harita.TAU))), .024f);
            if (st == "dik")
            {
                Kabuklu(y, B, c, KISA, (i, f, u) => .006f + Mathf.Pow(u, .7f) * (.024f + .05f * On(f) * On(f)) + (i % 2) * .005f * u, .038f);
                for (int i = 0; i < 5; i++) { float x = (i - 2) * .05f; y.Hortum(5, c * (1 + (i % 2) * .16f), false, N4(x, .2f, .07f - Mathf.Abs(x) * .3f, .036f), N4(x * 1.15f, .265f, .12f - Mathf.Abs(x) * .4f, .027f), N4(x * 1.5f + .012f, .315f - Mathf.Abs(x) * .3f, .125f, .003f)); }
            }
            if (st == "kivircik") Kabuklu(y, B, c, KISA, (i, f, u) => .012f + Mathf.Sqrt(u) * .046f + ((i + (int)(u * 5 + .5f)) % 2) * .024f, .07f, 5, .16f);
            if (st == "uzun") { Kabuklu(y, B, c, KADIN, (i, f, u) => .01f + .026f * Mathf.Sqrt(u), .03f, 5, .09f, false, null, .224f, .03f); Arka(); }
            if (st == "at" || st == "topuz") Kabuklu(y, B, c, KADIN, (i, f, u) => .008f + .018f * Mathf.Sqrt(u) + .012f * On(f) * u, .02f, 5, .09f, false, null, .224f, .034f);
            if (st == "at") { y.Hortum(7, c, true, N4(0, .1f, -.18f, .034f), N4(0, .115f, -.265f, .054f), N4(.006f, 0, -.33f, .06f), N4(.012f, -.15f, -.31f, .044f), N4(.02f, -.27f, -.25f, .006f)); y.Simit(0, .105f, -.215f, .036f, .014f, .014f, 9, 4, 0xf08a2a, R(1.45f, 0, 0)); }
            if (st == "topuz") { y.Kure(0, .222f, -.105f, .098f, .09f, .098f, c * 1.06f, new Ay { s = 9, t = 6, yum = true, alt = c * .8f }); y.Simit(0, .185f, -.09f, .066f, .012f, .012f, 9, 4, g.ust, R(-.45f, 0, 0)); }
            if ((g.ek ?? "").Contains("baykus")) foreach (int s in YON) y.Hortum(5, c * 1.1f, false, N4(.1f * s, .17f, .02f, .05f), N4(.142f * s, .27f, .01f, .034f), N4(.175f * s, .35f, -.015f, .003f));
            void Arka() => y.Kabuk(10, 2.3f, true, true, H(-.3f, .13f, .05f, c * .74f, -.1f), H(-.18f, .188f, .086f, c * .88f, -.094f), H(-.04f, .212f, .122f, c, -.074f), H(.07f, .2f, .13f, c * 1.05f, -.055f));
        }
        static void Siper(Yapi y, float yy, float R0, float uz, float dus, Rk c)
        {
            var p = new Vector3[7, 2]; var q = new Vector3[7, 2]; for (int i = 0; i < 7; i++) { float a = (i - 3) / 3f, b = a * 1.05f, L = uz * Mathf.Sqrt(Mathf.Max(.02f, 1 - a * a * .97f)); p[i, 0] = R(Mathf.Sin(b) * R0, yy, Mathf.Cos(b) * R0); p[i, 1] = p[i, 0] + R(Mathf.Sin(b) * L * .4f, -dus * L / uz - a * a * .01f, L); for (int j = 0; j < 2; j++) q[i, j] = p[i, j] - R(0, .008f, 0); }
            y.Izgara(p, new[] { c, c * 1.15f }, false, true); y.Izgara(q, new[] { c * .45f }, false);
        }
        static void Sapka(Yapi y, Gorunus g, Kalip B, string sp)
        {
            Rk r = g.sapkaRenk;
            if (sp == "kasket") { y.Kabuk(12, 2.1f, false, true, H(.092f, .202f, .204f, r * .72f), H(.115f, .212f, .216f, r * .8f, .002f), H(.165f, .222f, .232f, r, .01f), H(.215f, .18f, .2f, r * 1.1f, .014f), H(.24f, .08f, .09f, r * 1.12f, .012f)); Siper(y, .108f, .205f, .1f, .03f, r * .66f); y.Kure(0, .245f, .012f, .018f, .01f, .018f, r * .7f, new Ay { s = 6, t = 3, yum = true }); }
            if (sp == "bere") { y.Kabuk(12, 2, false, true, H(.08f, .206f, .204f, r * .9f), H(.15f, .198f, .198f, r), H(.215f, .145f, .148f, r * 1.08f, -.006f), H(.25f, .06f, .06f, r * 1.1f, -.01f)); y.Kabuk(12, 2, true, false, H(.056f, .206f, .204f, r * .6f), H(.062f, .22f, .218f, r * .74f), H(.112f, .219f, .217f, r * .8f), H(.122f, .2f, .2f, r * .7f)); y.Kure(0, .272f, -.01f, .046f, .044f, .046f, 0xefe9dc, new Ay { s = 6, t = 4, yum = true }); }
            if (sp == "zabita" || sp == "kaptan")
            {
                bool ka = sp == "kaptan"; Rk us = ka ? 0xf5f3ee : 0x2c4a80, ba = ka ? 0x1d2f52 : 0x16233f; y.Kabuk(12, 2.1f, false, true, H(.085f, .202f, .204f, ba), H(.14f, .204f, .206f, ba * 1.1f), H(.142f, .206f, .208f, us * .8f), H(.192f, .252f, .256f, us, .008f), H(.214f, .244f, .25f, us * 1.08f, .01f), H(.228f, .12f, .125f, us * 1.08f, .01f)); Siper(y, .098f, .204f, .095f, .04f, 0x10131c);
                y.parlak = .6f; y.Pul(0, .15f, .222f, .03f, .034f, .012f, 0xe8c14a, 8); y.parlak = 0;
            }
            if (sp == "sef") y.Kabuk(12, 2.1f, false, true, H(.09f, .202f, .204f, 0xe4e0d6), H(.2f, .2f, .202f, 0xf5f3ee), H(.215f, .206f, .208f, 0xd9d5ca), H(.265f, .252f, .252f, 0xfbf9f4, -.004f), H(.325f, .24f, .24f, 0xfffdf8, -.012f), H(.362f, .13f, .13f, 0xfffdf8, -.016f));
            if (sp == "hasir") y.Kabuk(16, 2, false, true, H(.092f, .2f, .202f, r * .55f), H(.086f, .33f, .345f, r * .7f), H(.094f, .334f, .35f, r * 1.05f), H(.112f, .208f, .212f, r * .9f), H(.114f, .206f, .21f, 0x9c2f24), H(.142f, .2f, .204f, 0x9c2f24), H(.144f, .2f, .204f, r), H(.215f, .17f, .178f, r * 1.1f), H(.24f, .08f, .084f, r * 1.1f));
            if (sp == "deri") { y.parlak = .15f; Kabuklu(y, B, r, DERI, (i, f, u) => .02f + .006f * u, .03f, 5, .04f, true); y.parlak = 0; }
            if (sp == "esarp")
            {
                Kabuklu(y, B, r, ESARP, (i, f, u) => .02f + .012f * u, .034f, 6, .1f, true); y.Kabuk(10, 2.2f, false, true, H(-.33f, .175f, .13f, r * .7f, -.004f), H(-.262f, .15f, .13f, r * .9f, .006f), H(-.2f, .1f, .105f, r * .95f, .014f));
                for (int i = 0; i < 7; i++) { float f = .16f + i * .113f; var p = B.N(f, .06f + (i % 2) * .07f, .031f); y.At(p.x, p.y, p.z, R(-.15f - (i % 2) * .4f, f * Harita.TAU, 0), () => y.Pul(0, 0, 0, .02f, .02f, .003f, 0xf7e9cc, 5)); }
            }
            if (sp == "kask")
            {
                y.parlak = .5f; Kabuklu(y, B, r, KASK, (i, f, u) => .042f, .05f, 5, 0, true, 0xf6f2e8); y.parlak = 0;
                if (g.vizor) { var p = new Vector3[9, 3]; for (int i = 0; i < 9; i++) for (int j = 0; j < 3; j++) p[i, j] = B.N((i - 4) * .042f, -.035f + j * .062f, .047f + (j == 1 ? .008f : 0)); y.parlak = .85f; y.Izgara(p, new Rk[] { 0x141a26, 0x2a3850, 0x1a2230 }, false); y.parlak = 0; }
                else Siper(y, .1f, .228f, .075f, .012f, r * .62f);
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
            g.sacTip = yasli && r.F() < .5f ? "tac" : r.Sec("kisa", "kisa", "dik", "kivircik"); g.biyik = r.F() < .5f ? 1 : 0; g.sakal = r.F() < .25f ? 1 : 0;
            g.sapka = yasli && r.F() < .65f ? "kasket" : r.F() < .1f ? "bere" : null; if (g.sapka == "bere") g.sapkaRenk = 0x7a2f2f; g.tip = r.Sec("ceket", "kazak", "yelek", "kapsonlu", "kazak");
            if (r.F() < .4f) g.serit = 0xe9dfc9; g.kilo = 1 + r.F() * r.F() * .5f; g.burun = .9f + r.F() * .5f; return g;
        }
        public static readonly Dictionary<string, Gorunus> Kisi = new Dictionary<string, Gorunus> {
            { "abi", new Gorunus { ten = 0xdfa57c, sac = 0x20140e, sacTip = "dik", ust = 0x8e2f2b, tip = "ceket", ic = 0xf0eadc, alt = 0x2b3852, ayak = 0xe6e0d4, kas = 1.4f, burun = 1.15f, serit = 0xf0e4c8 } },
            { "kadir", new Gorunus { ten = 0xd8a079, sac = 0x4b4744, biyik = 3, ek = "zincir", ust = 0x4c2036, tip = "yelek", ic = 0xf3ecd9, kravat = 0xd9a521, alt = 0x2b2028, kilo = 1.42f, kas = 1.6f, burun = 1.4f, kizgin = true } },
            { "nuri", new Gorunus { ten = 0xe2ab86, sac = 0x8d8780, sacTip = "tac", ek = "kalem", biyik = 1, ust = 0x2d6a4f, tip = "onluk", ic = 0xd9cfae, alt = 0x4a3f35, kilo = 1.2f, gozluk = 0xcfe3ea, burun = 1.3f } },
            { "cemal", new Gorunus { ek = "havlu", ten = 0xc98f66, sac = 0x2a1c14, biyik = 1, sapka = "kasket", sapkaRenk = 0x6b5b49, ust = 0xefe6d2, tip = "onluk", ic = 0x7a2f16, alt = 0x332b26, burun = 1.2f } },
            { "fikret", new Gorunus { ten = 0xe0a984, sac = 0x151010, sacTip = "dik", sakal = 2, ust = 0xe9eef0, tip = "kazak", serit = 0x1d5b86, alt = 0x22303f } },
            { "hayri", new Gorunus { ek = "usta", sapka = "deri", sapkaRenk = 0x6b452b, ten = 0xb97d55, sac = 0xa8a29a, biyik = 2, ust = 0xe0a11b, tip = "yelek", ic = 0x4a5a6b, alt = 0x3a4048, kilo = 1.15f, kas = 1.5f, burun = 1.3f } },
            { "sevim", new Gorunus { ek = "kupe", ten = 0xefc09c, sac = 0x7a3420, sacTip = "topuz", ruj = 0xc0344a, ust = 0x0f6b63, tip = "onluk", ic = 0xf0c7b4, elbise = true, kilo = 1.18f, burun = .9f } },
            { "defne", new Gorunus { ten = 0xedb992, sac = 0x5a2a18, sacTip = "at", ruj = 0xb93f52, goz = 0x2f5c3c, ust = 0x5fa58c, tip = "ceket", ic = 0xfff8ea, alt = 0x33445c, ayak = 0xd9d2c4, burun = .8f } },
            { "selami", new Gorunus { ek = "cizgi", ten = 0xd69d74, sac = 0x6d5a48, sacTip = "kivircik", biyik = 1, ust = 0xcf6a12, tip = "kazak", serit = 0xf2d9a8, alt = 0x4a3f35, kilo = 1.25f } },
            { "dursun", new Gorunus { ten = 0xd8a27a, sac = 0xb9b3aa, sapka = "bere", sapkaRenk = 0x355d7c, sakal = 2, ek = "uzunsakal guvercin", ust = 0x73624c, tip = "yelek", ic = 0xc9d2cf, alt = 0x46403a } },
            { "duran", new Gorunus { ten = 0xb98058, sac = 0x1d1410, biyik = 3, sapka = "kasket", sapkaRenk = 0x3a2a3f, ust = 0xb5303a, tip = "yelek", ic = 0xf6f1e4, alt = 0x26262b, ayak = 0x1a1a1a, kilo = 1.1f, serit = 0xf2b91f } },
            { "sakir", new Gorunus { ten = 0xc99470, sac = 0x5a5550, biyik = 3, ek = "usta", ust = 0x7a6a45, tip = "yelek", ic = 0x3f5a3a, alt = 0x4a4436, ayak = 0x3a2a1c, kilo = 1.22f, kas = 1.35f, burun = 1.2f } },
            { "ekrem", new Gorunus { ten = 0xc18a62, sac = 0x231a14, sakal = 1, ek = "usta", ust = 0x2f4f86, tip = "tulum", ic = 0xd8a021, alt = 0x2f4f86, kilo = 1.2f, kas = 1.5f } },
            { "necmi", new Gorunus { ten = 0xd3a27d, sac = 0x3a2a1c, sacTip = "kivircik", biyik = 2, ek = "zincir", ust = 0xe4d3a8, tip = "ceket", ic = 0xb5303a, alt = 0x5b3d28, ayak = 0xf2efe6, gozluk = 0x3a2a1c, kilo = 1.18f, kas = 1.3f, burun = 1.25f } },
            { "saban", new Gorunus { ten = 0xdba67f, sac = 0x2b2019, biyik = 1, sapka = "zabita", ust = 0x25406f, tip = "kazak", fosfor = true, alt = 0x16233f, kilo = 1.15f } },
            { "tarik", new Gorunus { ek = "baykus", ten = 0xd3a27d, sac = 0xe8e3d6, sacTip = "dik", ust = 0x4b3577, tip = "kapsonlu", alt = 0x1e1b2b, gozluk = 0xf0c93a, kasRenk = 0x2b2019 } },
            { "riza", new Gorunus { ten = 0xcf9468, sac = 0x2b1a12, biyik = 3, sapka = "kask", sapkaRenk = 0xc8202a, ust = 0x2a2a2e, tip = "ceket", ic = 0xc8202a, alt = 0x26262b, kilo = 1.12f } },
            { "midye", new Gorunus { ten = 0xc08457, sac = 0x1d1410, sacTip = "kivircik", biyik = 1, sapka = "kaptan", ek = "cizgi", ust = 0xe8e4da, tip = "onluk", ic = 0x1f5f8b, alt = 0x2c3444 } },
            { "ramazan", new Gorunus { ten = 0xcf9468, sac = 0x2a1c14, biyik = 2, sapka = "sef", ust = 0xf5f3ee, tip = "onluk", ic = 0xa31621, alt = 0x33302e, kilo = 1.3f, burun = 1.15f } },
            { "naim", new Gorunus { ten = 0xd39a70, sac = 0x3a2a1c, biyik = 1, ust = 0x2c6e2f, tip = "onluk", ic = 0xe9d9b0, alt = 0x4a3f35, kilo = 1.3f, sapka = "hasir", sapkaRenk = 0xe2c27c } },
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
        /// Kolu iki eklemle uzatır: dirsek ve el karakterin kendi uzayında. Hazır pozdan sonra, çizimden önce çağrılır.
        public static void KolUzat(Matrix4x4[] m, bool sag, Vector3 dirsek, Vector3 el)
        {
            int k = sag ? KOLL : KOLR, o = k + 1; Vector3 om = Bagli[k], di = Bagli[o], ha = sag ? SAG_EL : SOL_EL, p = m[GOVDE].MultiplyPoint3x4(om);
            m[k] = Matrix4x4.TRS(p, Quaternion.FromToRotation(di - om, dirsek - p), Vector3.one) * Matrix4x4.Translate(-om); p = m[k].MultiplyPoint3x4(di); m[o] = Matrix4x4.TRS(p, Quaternion.FromToRotation(ha - di, el - p), Vector3.one) * Matrix4x4.Translate(-di);
        }
        public static Vector3 KemikNokta(Matrix4x4[] m, int kemik, Vector3 bagliNokta) => m[kemik].MultiplyPoint3x4(bagliNokta);
        public static readonly Vector3 SAG_EL = new Vector3(.255f, .78f, .03f), SOL_EL = new Vector3(-.255f, .78f, .03f), TEPE = new Vector3(0, 1.95f, 0);
    }

    public enum Poz { Yuru, Sur, Arka, Otur, Yat, Dus, Tokat, Gard, Sersem, Konus, Bekle, Dans, El, Ic, Tasi, Kucak, Yumruk, Direksiyon, Bilek, Comel, Sektir, Firlat, Tabla, Boya, Balyoz, Alkis, Sinav, Zeybek, Kahkaha, Omuz, Kas, Asili }

    public struct PozAyar { public float hiz, gaz, teker, yatis, don, q, y, egil, bacak, diz, acik, kol_; public bool tepsi, ayak, selam, korku, icer, kol, sol; }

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
                        T[GOVDE].x = .03f + kos * .2f; T[GOVDE].y = s * .12f * g; T[KOK].y = -s * .08f * g; T[KAFA].x = -kos * .14f; T[KAFA].y = -s * .05f; T[KOK].z = c * .035f * g; T[GOVDE].z = -c * .055f * g; y += Mathf.Abs(c) * (.03f + kos * .045f) * g - kos * .03f; hiz = 18;
                        if (v < .1f) { faz += dt * 1.6f; float t = faz; T[GOVDE].x = S(t) * .015f; T[KOLL].z = .1f + S(t) * .02f; T[KOLR].z = -.1f - S(t) * .02f; T[KAFA].y = S(t * .37f) * .3f; T[ONL].x = T[ONR].x = -.12f; }
                        if (ad == Poz.Tabla) { T[KOLL].x = T[KOLR].x = -2.62f; T[ONL].x = T[ONR].x = -.62f; T[KOLL].z = .34f; T[KOLR].z = -.34f; T[GOVDE].x = .02f; T[GOVDE].z *= .4f; T[KAFA] = default; }
                        if (o.tepsi) { T[KOLL].x = -1.35f; T[ONL].x = -.35f; T[KOLL].z = .25f; T[KOLR].x *= .5f; }
                        break;
                    }
                case Poz.Tasi: case Poz.Tabla: goto case Poz.Yuru;
                case Poz.Sur:
                    y = .74f; T[KOK].x = .02f; T[GOVDE].x = .22f + o.gaz * .06f - o.teker * .5f; T[KAFA].x = -.18f + o.teker * .3f; T[KAFA].y = o.don * .4f; T[GOVDE].z = -o.yatis * .3f; T[BACL].x = T[BACR].x = -1.22f; T[ALTL].x = T[ALTR].x = 1.3f; T[BACL].z = .28f; T[BACR].z = -.28f;
                    T[KOLL].x = -1.05f + o.don * .22f; T[KOLR].x = -1.05f - o.don * .22f; T[ONL].x = T[ONR].x = -.22f; T[KOLL].z = .22f; T[KOLR].z = -.22f;
                    T[GOVDE].x += o.egil; T[KAFA].x -= o.egil * .8f; T[BACL].x += o.bacak; T[BACR].x += o.bacak; T[ALTL].x += o.diz; T[ALTR].x += o.diz; T[BACL].z += o.acik; T[BACR].z -= o.acik; T[KOLL].x += o.kol_; T[KOLR].x += o.kol_;   // aracın duruş payları
                    if (o.ayak) { T[BACR].x = -.55f; T[ALTR].x = .5f; T[BACR].z = -.5f; }
                    if (o.selam) { faz += dt * 9; T[KOLR].x = -2.7f; T[KOLR].z = -.4f - S(faz) * .3f; }
                    hiz = 14; break;
                case Poz.Arka:
                    y = .8f; T[GOVDE].x = .1f; T[BACL].x = T[BACR].x = -1.25f; T[ALTL].x = T[ALTR].x = 1.35f; T[BACL].z = .38f; T[BACR].z = -.38f; T[KOLL].x = T[KOLR].x = -.95f; T[ONL].x = T[ONR].x = -.7f; T[ONL].y = -.5f; T[ONR].y = .5f;
                    if (o.korku) { faz += dt * 16; T[KOLL].x = -2.6f + S(faz) * .2f; T[KOLR].x = -2.6f - S(faz) * .2f; T[ONL].x = T[ONR].x = -.3f; }
                    break;
                case Poz.Bilek:   // bilek güreşi: dirsek masada; q > 0 sen bastırıyorsun
                    faz += dt * 5; y = o.y > 0 ? o.y : .5f; T[BACL].x = T[BACR].x = -1.45f; T[ALTL].x = T[ALTR].x = 1.4f; T[BACL].z = .22f; T[BACR].z = -.22f; T[GOVDE].x = .42f; T[GOVDE].z = -o.q * .2f; T[KAFA].x = -.34f + S(faz) * .03f; T[KAFA].z = -o.q * .15f; T[KOLL].x = -.72f; T[KOLL].z = -.12f; T[ONL].x = -1.5f; T[ONL].z = o.q * 1.05f; T[KOLR].x = -.6f; T[KOLR].z = -.1f; T[ONR].x = -1.15f; hiz = 16; break;
                case Poz.Otur:
                    faz += dt; y = o.y > 0 ? o.y : .5f; T[BACL].x = T[BACR].x = -1.5f; T[ALTL].x = T[ALTR].x = 1.45f; T[BACL].z = .12f; T[BACR].z = -.12f; T[GOVDE].x = .06f + S(faz) * .02f; T[KOLL].x = T[KOLR].x = -.5f; T[ONL].x = T[ONR].x = -.8f; T[KAFA].y = S(faz * .5f) * .4f;
                    if (o.icer) { float q = Mathf.Max(0, S(faz * .8f)); T[KOLL].x = -.7f - q * .7f; T[ONL].x = -.9f - q * 1.1f; T[KAFA].x = -q * .25f; }
                    break;
                case Poz.Direksiyon:   // araba: koltukta, eller direksiyonda; q > 0: yolcu
                    y = .5f; T[BACL].x = T[BACR].x = -1.7f; T[ALTL].x = T[ALTR].x = .38f; T[BACL].z = .1f; T[BACR].z = -.1f; T[GOVDE].x = -.08f; T[GOVDE].z = -o.yatis * .5f; T[KAFA].x = .06f; T[KAFA].y = o.don * .45f;
                    if (o.q > 0) { faz += dt; T[KOLL].x = T[KOLR].x = -.5f; T[ONL].x = T[ONR].x = -.8f; T[KAFA].y = S(faz * .5f) * .5f; if (o.korku) { faz += dt * 15; T[KOLL].x = -2.5f + S(faz) * .2f; T[KOLR].x = -2.5f - S(faz) * .2f; } break; }
                    { float d = o.don, k = d * d; T[KOLL] = new Vector3(-1.23f + .6f * d - .1f * k, -.14f - .12f * d, -.12f + .09f * d - .06f * k); T[KOLR] = new Vector3(-1.23f - .6f * d - .1f * k, .14f - .12f * d, .12f + .09f * d + .06f * k); T[ONL].x = -1 - .8f * d + .3f * k; T[ONR].x = -1 + .8f * d + .3f * k; } if (o.selam) { faz += dt * 9; T[KOLR].x = -1.5f; T[KOLR].z = -1.25f; T[ONR].x = -.3f - S(faz) * .5f; } hiz = 14; break;
                case Poz.Yat: faz += dt * 1.4f; y = .16f; T[KOK].x = -1.57f; T[KOLL].z = .5f; T[KOLR].z = -.5f; T[KOLR].x = -2.6f; T[ONR].x = -1.2f; T[ALTR].x = .6f; T[BACR].x = -.4f; T[GOVDE].x = S(faz) * .03f; break;
                case Poz.Dus: faz += dt * 14; y = .55f; T[KOLL].x = -2.4f + S(faz) * .8f; T[KOLR].x = -2.4f + C(faz) * .8f; T[KOLL].z = .7f; T[KOLR].z = -.7f; T[BACL].x = -.9f + S(faz * 1.1f) * .7f; T[BACR].x = -.2f + C(faz) * .7f; T[ALTL].x = 1; T[ALTR].x = .6f; hiz = 25; break;
                case Poz.Tokat:
                    {
                        float q = o.q, s = o.sol ? -1 : 1, p = q < .35f ? q / .35f : 1, b = q < .35f ? 0 : Mathf.Min(1, (q - .35f) / .25f); int K1 = s > 0 ? KOLL : KOLR, O1 = s > 0 ? ONL : ONR, K2 = s > 0 ? KOLR : KOLL, O2 = s > 0 ? ONR : ONL;
                        T[K1].x = -1.35f; T[K1].z = s * (1.5f * p - 2.3f * b); T[O1].x = -.15f; T[GOVDE].y = s * (.6f * p - 1.3f * b); T[KAFA].y = -s * (.3f * p - .7f * b); T[BACL].x = -.3f; T[BACR].x = .25f; T[ALTR].x = .3f; hiz = 30; T[K2].x = -.6f; T[O2].x = -1.6f; break;
                    }
                case Poz.Yumruk:   // q: 0–.35 geri çekme, sonra omuzdan düz çıkış
                    {
                        float q = o.q, s = o.sol ? -1 : 1, p = q < .35f ? q / .35f : 1, b = q < .35f ? 0 : Mathf.Min(1, (q - .35f) / .2f), g = q < .35f ? p : 1 - b; int K1 = s > 0 ? KOLL : KOLR, O1 = s > 0 ? ONL : ONR, K2 = s > 0 ? KOLR : KOLL, O2 = s > 0 ? ONR : ONL;
                        y = .84f; T[K1].x = .55f * g - 1.62f * b; T[K1].z = s * (.35f * g - .2f * b); T[O1].x = -2.05f * g - .04f * b; T[GOVDE].y = s * (.55f * g - .75f * b); T[GOVDE].x = .05f + .2f * b; T[KAFA].y = -s * (.45f * g - .65f * b); T[K2].x = -1.05f; T[K2].z = -s * .2f; T[O2].x = -1.75f; T[BACL].x = -.45f; T[ALTL].x = .45f; T[BACR].x = .4f; T[ALTR].x = .25f; hiz = 32; break;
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
                case Poz.Comel:   // tek diz yerde; q: sağ el ileri
                    faz += dt * 1.5f; y = .46f; T[BACL].x = -1.57f; T[ALTL].x = 1.57f; T[BACL].z = .15f; T[BACR].x = -.05f; T[ALTR].x = 1.62f; T[GOVDE].x = .35f + S(faz) * .015f; T[KAFA].x = -.05f; T[KOLL].x = -.85f - o.q * .45f; T[ONL].x = -.55f + o.q * .3f; T[KOLR].x = -.75f; T[ONR].x = -.85f; T[ONR].y = .5f; hiz = 16; break;
                case Poz.Sektir:   // top sektirme; q: 1 vuruş anı, sol: hangi ayak
                    {
                        int b1 = o.sol ? BACR : BACL, a1 = o.sol ? ALTR : ALTL, b2 = o.sol ? BACL : BACR, a2 = o.sol ? ALTL : ALTR; faz += dt * 3; T[b1].x = -.18f - o.q * .85f; T[a1].x = .3f + o.q * .15f; T[b2].x = .04f; T[a2].x = .14f; T[KOLL].z = .75f + o.q * .3f; T[KOLR].z = -.75f - o.q * .3f; T[KOLL].x = T[KOLR].x = -.25f; T[ONL].x = T[ONR].x = -.45f; T[GOVDE].x = .1f; T[KAFA].x = .32f; y = .86f; hiz = 24; break;
                    }
                case Poz.Firlat:   // q: 0–.45 geri çekme, sonrası bırakma
                    {
                        float p = Mathf.Clamp01(o.q / .45f), b = o.q > .45f ? 1 : 0; T[KOLL].x = b > 0 ? -1.75f : -.6f + p * 1.35f; T[KOLL].z = b > 0 ? 0 : .35f * p; T[ONL].x = b > 0 ? -.08f : -.5f - p * .7f; T[GOVDE].y = b > 0 ? -.4f : .5f * p; T[GOVDE].x = b > 0 ? .24f : -.05f * p; T[KAFA].y = -T[GOVDE].y * .8f; T[KOLR].x = b > 0 ? .3f : -.7f * p; T[ONR].x = -.4f; T[BACL].x = b > 0 ? .3f : .15f; T[ALTL].x = .25f; T[BACR].x = -.4f; T[ALTR].x = .3f; y = .85f; hiz = b > 0 ? 30 : 14; break;
                    }
                case Poz.Boya:   // taburede ayakkabı fırçalama; q: −1..1 fırçanın yeri
                    y = .36f; T[BACL].x = T[BACR].x = -1.42f; T[ALTL].x = T[ALTR].x = 1.3f; T[BACL].z = .42f; T[BACR].z = -.42f; T[GOVDE].x = .42f; T[GOVDE].z = -o.q * .05f; T[KAFA].x = .12f; T[KOLL].x = T[KOLR].x = -.78f; T[ONL].x = T[ONR].x = -.55f; T[KOLL].z = -.12f + o.q * .22f; T[KOLR].z = .12f + o.q * .22f; hiz = 26; break;
                case Poz.Balyoz:   // q: 0 tokmak omuzda, 1 indirdi
                    faz += dt * 2; T[KOLL].x = T[KOLR].x = Mathf.Lerp(-2.5f, -.85f, o.q); T[ONL].x = T[ONR].x = Mathf.Lerp(-1.1f, -.1f, o.q); T[KOLL].z = -.22f; T[KOLR].z = .22f; T[GOVDE].x = Mathf.Lerp(-.16f + S(faz) * .02f, .72f, o.q); T[KAFA].x = Mathf.Lerp(-.25f, -.2f, o.q); T[BACL].x = -.42f; T[ALTL].x = .35f + o.q * .3f; T[BACR].x = .3f; T[ALTR].x = .25f; T[BACL].z = .15f; T[BACR].z = -.15f; y = .85f - o.q * .1f; hiz = 28; break;
                case Poz.Alkis: faz += dt * 13; T[KOLL].x = T[KOLR].x = -.95f; T[ONL].x = T[ONR].x = -.75f; T[ONL].y = -.62f - S(faz) * .3f; T[ONR].y = .62f + S(faz) * .3f; T[KOLL].z = .12f; T[KOLR].z = -.12f; T[GOVDE].x = .05f; T[KAFA].y = S(faz * .11f) * .3f; hiz = 26; break;
                case Poz.Sinav: { faz += dt * 4; float p = .5f - .5f * C(faz), e = 1.18f + .2f * p; y = .37f - .16f * p; T[KOK].x = e; T[KOLL].x = T[KOLR].x = -e + .95f * p; T[ONL].x = T[ONR].x = -1.3f * p; T[KOLL].z = .18f; T[KOLR].z = -.18f; T[KAFA].x = -.55f; hiz = 16; break; }
                case Poz.Zeybek: { faz += dt * 2.6f; float s = S(faz), k = Mathf.Max(0, S(faz * .5f + 2)); T[KOLL].z = 1.72f + s * .12f; T[KOLR].z = -1.72f + s * .12f; T[ONL].z = .35f; T[ONR].z = -.35f; T[KOLL].x = T[KOLR].x = -.15f; T[GOVDE].z = s * .1f; T[GOVDE].y = S(faz * .5f) * .45f; T[KAFA].y = -S(faz * .5f) * .3f; float a1 = Mathf.Max(0, s), a2 = Mathf.Max(0, -s); T[BACL].x = -a1 * 1.15f - k * .5f; T[ALTL].x = a1 * 1.25f + k * .95f; T[BACR].x = -a2 * 1.15f - k * .5f; T[ALTR].x = a2 * 1.25f + k * .95f; y = .88f - k * .1f; hiz = 10; break; }
                case Poz.Kahkaha: faz += dt * 15; T[GOVDE].x = .32f + S(faz) * .07f; T[KAFA].x = -.5f + S(faz + 1) * .1f; T[KOLL].x = T[KOLR].x = -.55f; T[ONL].x = T[ONR].x = -1.25f; T[ONL].y = -.75f; T[ONR].y = .75f; T[BACL].x = T[BACR].x = -.25f; T[ALTL].x = T[ALTR].x = .45f; y = .84f + S(faz) * .012f; hiz = 20; break;
                case Poz.Omuz: { faz += dt * 3; float k = .6f + .4f * S(faz); T[KOLL].z = .42f * k; T[KOLR].z = -.42f * k; T[KOLL].x = T[KOLR].x = -.35f; T[ONL].x = T[ONR].x = -1.35f; T[ONL].y = .85f * k; T[ONR].y = -.85f * k; T[KAFA].z = .26f * k; T[KAFA].x = -.08f; break; }
                case Poz.Kas: { faz += dt * 2.4f; float k = .5f + .5f * S(faz); T[KOLL].z = 1.5f; T[KOLR].z = -1.5f; T[ONL].z = 1.45f + .4f * k; T[ONR].z = -1.45f - .4f * k; T[GOVDE].y = S(faz * .5f) * .3f; T[KAFA].y = S(faz * .5f) * .5f; T[BACL].z = .14f; T[BACR].z = -.14f; T[GOVDE].x = -.06f; break; }
                case Poz.Asili: faz += dt * 2; T[KOLL].x = T[KOLR].x = -2.55f; T[KOLL].z = .3f + S(faz) * .04f; T[KOLR].z = -.3f - S(faz) * .04f; T[ONL].x = T[ONR].x = -.35f; T[BACL].x = -.95f; T[BACR].x = -.85f; T[ALTL].x = 1.1f; T[ALTR].x = 1; T[KAFA].x = .12f; break;   // yelken kanat iplerinde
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
