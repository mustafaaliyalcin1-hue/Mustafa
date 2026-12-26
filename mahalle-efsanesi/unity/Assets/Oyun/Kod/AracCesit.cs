using UnityEngine;

namespace Mahalle
{
    /// Galerideki öbür motorlar ve Tofaş. Çizimlerin hepsi bizim, hiçbirinde marka ya da logo yok.
    public static partial class Arac
    {
        public const int EMEKTAR = 0, MOBILET = 1, SKUTER = 2, CROSS = 3, CHOPPER = 4, YARIS = 5, TOFAS = 6, CESIT = 7;

        /// Bir aracın ölçüleri: teker yerleri, oturuş, sürücünün duruş payları, lamba ve egzoz yerleri.
        public sealed class Duzen
        {
            public float on = ON_Z, arka = ARKA_Z, rOn = TEKR, rAr = TEKR, gOn = .047f, gAr = .047f, ara, lamba;   // ara: arabada tekerlerin yarı aralığı · lamba: farların yarı aralığı
            public Vector3 otur = new Vector3(0, .06f, -.2f), yolcu = new Vector3(0, .06f, -.56f), egz = new Vector3(.18f, .37f, -.95f), far = new Vector3(0, .84f, .68f), stop = new Vector3(0, .7f, -.93f), goz = new Vector3(0, 1.5f, -.16f);
            public float egil, bacak, diz, acik, kol;
            public PozAyar Ekle(PozAyar o) { o.egil = egil; o.bacak = bacak; o.diz = diz; o.acik = acik; o.kol_ = kol; return o; }
            Vector3 el; bool elVar;
            /// Sürücünün sağ avucu, gidon eksenine göre. Gidonlar buna göre çizilir: el her motorda tutamağa denk gelir.
            public Vector3 El { get { if (!elVar) { elVar = true; var s = new Iskelet(); s.Uygula(Poz.Sur, 0, Ekle(default)); el = otur + Insan.KemikNokta(s.m, 4, new Vector3(.268f, .79f, .02f)) - GIDON; } return el; } }
        }
        public static readonly Duzen[] DUZEN = {
            new Duzen(),
            new Duzen { on = .6f, arka = -.56f, gOn = .034f, gAr = .036f, egil = -.1f, far = new Vector3(0, .86f, .6f), stop = new Vector3(0, .62f, -.92f), egz = new Vector3(.12f, .24f, -.9f) },
            new Duzen { on = .62f, arka = -.56f, rOn = .225f, rAr = .225f, gOn = .055f, gAr = .06f, otur = new Vector3(0, .05f, -.24f), egil = -.16f, bacak = .06f, diz = -.1f, acik = -.17f, far = new Vector3(0, .95f, .53f), stop = new Vector3(0, .62f, -.86f), egz = new Vector3(.2f, .24f, -.8f) },
            new Duzen { on = .7f, arka = -.64f, rOn = .335f, rAr = .315f, gOn = .046f, gAr = .058f, otur = new Vector3(0, .14f, -.18f), yolcu = new Vector3(0, .15f, -.52f), acik = -.06f, egz = new Vector3(.17f, .74f, -.86f), far = new Vector3(0, .95f, .62f), stop = new Vector3(0, .83f, -.98f), goz = new Vector3(0, 1.58f, -.14f) },
            new Duzen { on = .92f, arka = -.64f, rOn = .31f, rAr = .3f, gOn = .038f, gAr = .092f, otur = new Vector3(0, -.05f, -.3f), yolcu = new Vector3(0, .03f, -.6f), egil = -.3f, bacak = -.14f, diz = -.5f, acik = .06f, kol = -.22f, egz = new Vector3(.2f, .24f, -1.05f), far = new Vector3(0, .82f, .62f), stop = new Vector3(0, .6f, -1), goz = new Vector3(0, 1.4f, -.3f) },
            new Duzen { on = .66f, arka = -.62f, rOn = .29f, rAr = .295f, gOn = .055f, gAr = .078f, otur = new Vector3(0, .1f, -.24f), yolcu = new Vector3(0, .17f, -.58f), egil = .42f, bacak = -.12f, diz = .42f, acik = -.05f, kol = .1f, egz = new Vector3(.2f, .5f, -.84f), far = new Vector3(0, .78f, .82f), stop = new Vector3(0, .86f, -.96f), goz = new Vector3(0, 1.45f, .02f) },
            new Duzen { on = 1.24f, arka = -1.2f, rOn = .3f, rAr = .3f, gOn = .085f, gAr = .085f, ara = .72f, lamba = .58f, otur = new Vector3(-.37f, -.1f, -.12f), yolcu = new Vector3(.37f, -.1f, -.12f), egz = new Vector3(-.5f, .28f, -2.12f), far = new Vector3(0, .66f, 2.08f), stop = new Vector3(0, .68f, -2.1f), goz = new Vector3(-.37f, 1.23f, -.02f) } };
        public static Duzen Dz(int tip) => DUZEN[tip >= 0 && tip < CESIT ? tip : 0];

        // ---- Ortak parçalar
        /// Her boyda tel ya da döküm jantlı teker.
        static void TekerCes(Yapi y, Vector3 o, float R, float g, MotorMod mod, Rk boya, int jant, Rk jr)
        {
            int L = mod.lastik; g *= L > 2 ? 1.3f : L > 0 ? 1.2f : 1; float k = R - .055f, j = R - .1f, dy = Mathf.Min(j * .8f, mod.fren > 0 ? .15f : .1f); y.At(o.x, o.y, o.z, V(0, 0, Mathf.PI / 2), () =>
            {
                y.Simit(0, 0, 0, k, .055f, g, 18, 6, 0x1c1c20); y.parlak = .5f; y.Simit(0, 0, 0, j, .016f, g * .8f, 18, 3, L > 1 ? boya : jr);
                if (L == 2) foreach (int q in IKI) y.Simit(0, q * (g - .004f), 0, k, .009f, .006f, 18, 3, 0xf6f2e8);
                if (L > 2 || jant == 3) for (int i = 0; i < 18; i++) { float a = i * Mathf.PI / 9; foreach (int q in IKI) y.At(Mathf.Sin(a) * R, q * g * .62f, Mathf.Cos(a) * R, a, () => { y.parlak = 0; y.Kutu(0, 0, 0, .055f, g * .62f, .03f, 0x2b2b30, new Ay { tabansiz = true }); }); }
                y.parlak = .5f; y.Silindir(0, 0, 0, .04f, .04f, Mathf.Max(.11f, g * 1.7f), 8, 0x8d9299);
                if (jant == 1) for (int i = 0; i < 5; i++) { float a = i * 1.2566f, b = a + .2f; foreach (int q in IKI) y.Boru(Mathf.Sin(a) * .03f, q * .022f, Mathf.Cos(a) * .03f, Mathf.Sin(b) * j, q * .012f, Mathf.Cos(b) * j, .019f, jr, 4); }
                else if (jant == 2) { y.Silindir(0, 0, 0, j, j, g * .9f, 14, jr); for (int i = 0; i < 6; i++) { float a = i * 1.047f; foreach (int q in IKI) y.Silindir(Mathf.Sin(a) * j * .6f, q * g * .46f, Mathf.Cos(a) * j * .6f, .022f, .022f, .006f, 7, 0x3a3e44); } }
                else for (int i = 0; i < 14; i++) { float a = i * .4488f, b = a + (i % 2 == 0 ? .2f : -.2f); y.Boru(Mathf.Sin(a) * .035f, i % 2 == 0 ? .03f : -.03f, Mathf.Cos(a) * .035f, Mathf.Sin(b) * j, 0, Mathf.Cos(b) * j, .0055f, 0xd2d6db, 3); }
                int F = mod.fren; Rk dr = F > 2 ? 0xe8b83a : 0xc3c8ce; foreach (int q in IKI) { if (q < 0 && F < 2) continue; float d = q * (g * .5f + .03f); y.Silindir(0, d, 0, dy, dy, .008f, 14, dr); y.Silindir(0, d + q * .002f, 0, dy * .6f, dy * .6f, .01f, 10, dr * .45f); } y.parlak = 0;
            });
        }
        /// Karter ve kanatlı silindir. b: büyüklük, e: silindirin öne eğikliği.
        static void Blok(Yapi y, float h, float z, float b, float e, Rk m)
        {
            y.parlak = .35f; y.At(0, h, z, () => y.Kabuk(10, 3.6f, true, true, H(-.1f * b, .07f * b, .13f * b, 0x454a52), H(-.065f * b, .1f * b, .175f * b, 0x5b6068), H(.05f * b, .1f * b, .165f * b, 0x6a7078), H(.09f * b, .066f * b, .11f * b, 0x737a83)));
            y.At(0, h + .06f * b, z + .07f * b, V(e, 0, 0), () => { y.Kabuk(8, 3, false, true, H(0, .06f * b, .068f * b, 0x5b6068), H(.17f * b, .06f * b, .068f * b, 0x6a7078), H(.2f * b, .05f * b, .055f * b, m)); for (int i = 0; i < 5; i++) y.Kutu(0, (.045f + i * .03f) * b, 0, .17f * b, .011f, .18f * b, m); });
            foreach (int q in IKI) y.At(.1f * b * q, h + .01f, z - .03f * b, V(0, q * Mathf.PI / 2, 0), () => y.Pul(0, 0, 0, .09f * b, .086f * b, .028f, q > 0 ? (Rk)0xc9ced4 : m, 12));
        }
        static void Stop(Yapi y, float h, float z, float w, float sin, bool plaka = true)
        {
            y.parlak = .3f; y.Isik(.55f, .012f); y.Kure(0, h, z, w, .034f, .032f, 0xe02020, new Ay { s = 8, t = 5, yum = true }); foreach (int q in IKI) y.Kure(sin * q, h - .01f, z + .03f, .025f, .022f, .028f, 0xf09a20, new Ay { s = 6, t = 4, yum = true }); y.Isik(0, 0); y.parlak = 0; if (!plaka) return;
            y.Kutu(0, h - .115f, z - .05f, .2f, .11f, .012f, 0xf4f4f0, new Ay { don = V(.2f, 0, 0) }); y.Kutu(-.078f, h - .115f, z - .054f, .03f, .108f, .012f, 0x2450a8, new Ay { don = V(.2f, 0, 0) });
        }
        /// Egzoz: 0 düz, 1 krom, 2 çift, 3 yüksek çift megafon (her motorda aynı dil). a: motordan çıkış, b: uç; x sağ yandır.
        static void Egzoz(Yapi y, int eg, Vector3 a, Vector3 orta, Vector3 b, float r, Rk ham)
        {
            y.parlak = .65f; foreach (int q in IKI)
            {
                if (q < 0 && eg < 2) continue; Vector4 P(Vector3 v, float s) => new Vector4(v.x * q, v.y, v.z, s); var yon = (b - orta).normalized; y.Hortum(7, 0x9aa0a8, false, P(a, .024f), P(Vector3.Lerp(a, orta, .5f) + V(.02f, -.03f, .02f), .026f), P(orta, .027f)); Rk k = eg == 0 ? ham : eg < 3 ? (Rk)0xd3d8de : 0xe8c35a; float s1 = r * (eg == 0 ? 1 : eg == 1 ? 1.25f : 1.4f), s2 = eg > 2 ? r * 2.2f : s1; var u = b + (eg > 2 ? V(.03f, .1f, -.06f) : default);
                y.Hortum(9, k, true, P(orta, .029f), P(Vector3.Lerp(orta, u, .25f), s1), P(u, s2)); y.Hortum(9, eg == 2 ? (Rk)0xd9a53c : k * .8f, false, P(u, s2 * 1.05f), P(u + yon * .03f, s2 * 1.05f)); y.Hortum(9, 0x151517, true, P(u, s2 * .78f), P(u + yon * .026f, s2 * .78f)); if (eg > 2) { y.Isik(.7f, .001f); y.Hortum(9, 0xff7a2a, true, P(u, s2 * .6f), P(u + yon * .028f, s2 * .6f)); y.Isik(0, 0); }
            }
            y.parlak = 0;
        }
        static void Neon(Yapi y, MotorMod mod, float x, float h, float z0, float z1) { y.parlak = 0; if (!mod.neon.HasValue) return; y.Isik(1, 0); foreach (int q in IKI) y.Boru(x * q, h, z0, x * q, h, z1, .018f, mod.neon.Value, 4); y.Isik(0, 0); }
        /// İki yandan da görünen ince sac.
        static void Sac(Yapi y, Vector3[,] p, Rk[] r, Rk ic) { y.Izgara(p, r, false); y.Izgara(p, new[] { ic }, false, true); }
        /// Çatal, gidon, ayna, far. tur: araç tipi; tutamaklar sürücünün eline göre yerleşir.
        static void OnCesit(Yapi y, Rk r, MotorMod mod, int tur, Vector3 o)
        {
            var d = DUZEN[tur]; Vector3 e = d.El, a = V(0, d.rOn - GIDON.y, d.on - GIDON.z); Rk m = 0xaeb3ba, s = 0x1f1f23, kr = 0xd9dee3; bool cr = tur == CROSS, ch = tur == CHOPPER, yr = tur == YARIS, sk = tur == SKUTER; float cx = d.gOn + .034f, cr2 = tur == MOBILET ? .017f : ch || cr || yr ? .027f : .021f;
            y.At(o.x, o.y, o.z, () =>
            {
                // çatal
                y.parlak = .55f; Vector3 u = V(0, .06f, -.03f); foreach (int q in IKI) { var k = Vector3.Lerp(u, a, .55f); y.Hortum(6, cr ? (Rk)0xe0a62a : ch ? kr : m, false, N(cx * q, u.y, u.z, cr2), N(cx * q, k.y, k.z, cr2)); y.Hortum(6, sk || yr ? s : ch ? kr : m * .8f, true, N(cx * q, k.y + .02f, k.z - .01f, cr2 * 1.35f), N(cx * q, a.y, a.z, cr2 * 1.35f)); } y.Kutu(0, .045f, -.02f, cx * 2 + .05f, .03f, .07f, 0x33363c); y.Kutu(0, -.1f, a.z * .22f - .02f, cx * 2 + .05f, .028f, .06f, 0x33363c);
                // gidon borusu ve tutamaklar
                float w = Mathf.Abs(e.x); Vector3 t = V(w - .08f, e.y, e.z + .02f), ic = yr ? V(.1f, .03f, 0) : ch ? V(.1f, .12f, .02f) : V(.08f, .1f, 0), k2 = ch ? V(.2f, e.y + .01f, .03f) : cr ? V(.17f, e.y - .03f, .0f) : yr ? V(.16f, e.y * .6f + .02f, e.z * .35f) : V(.2f, e.y - .01f, e.z * .4f);
                y.parlak = .5f; foreach (int q in IKI) { y.Hortum(6, cr ? (Rk)0x2b2b30 : kr, false, N(ic.x * q, ic.y, ic.z, .0145f), N(k2.x * q, k2.y, k2.z, .0145f), N(t.x * q, t.y, t.z, .0145f), N((w + .02f) * q, e.y, e.z, .0145f)); y.parlak = .08f; y.Hortum(7, s, true, N((w + .055f) * q, e.y, e.z - .004f, .021f), N(w * q, e.y, e.z, .028f), N((w - .075f) * q, e.y, e.z + .02f, .024f)); y.parlak = .5f; y.Hortum(4, m, false, N((w - .08f) * q, e.y + .004f, e.z + .045f, .008f), N((w + .03f) * q, e.y - .01f, e.z + .06f, .006f)); } y.Hortum(5, cr ? (Rk)0x2b2b30 : kr, false, N(-ic.x, ic.y, ic.z, .015f), N(ic.x, ic.y, ic.z, .015f));
                if (cr) { y.parlak = .1f; y.Kure(0, e.y - .03f, .01f, .1f, .03f, .03f, r, new Ay { s = 8, t = 5, yum = true }); y.Boru(-.17f, e.y - .03f, 0, .17f, e.y - .03f, 0, .01f, 0x2b2b30); foreach (int q in IKI) { var p = new Vector3[4, 3]; for (int i = 0; i < 4; i++) for (int j = 0; j < 3; j++) p[i, j] = V(q * (w - .12f + i * .06f), e.y - .06f + j * .06f, e.z + .1f - Mathf.Abs(i - 1.5f) * .02f); Sac(y, p, new[] { r }, 0x2b2b30); } }
                // aynalar
                if (!cr) foreach (int q in IKI) { float ax = yr ? .24f : w - .1f, ay = yr ? .2f : e.y + .17f, az = yr ? .2f : e.z + .06f; y.parlak = .6f; y.Hortum(4, ch ? kr : s, false, N(ax * .86f * q, yr ? .1f : e.y, az - (yr ? .02f : .03f), .008f), N(ax * q, ay - .03f, az, .007f)); y.At(ax * 1.04f * q, ay, az, () => { if (ch) y.Kure(0, 0, 0, .05f, .05f, .018f, kr, new Ay { s = 9, t = 4, yum = true }); else y.Kure(0, 0, 0, .066f, .044f, .02f, yr ? r : (Rk)0x22262c, new Ay { s = 9, t = 4, yum = true }); y.At(0, 0, -.012f, V(0, Mathf.PI, 0), () => { y.parlak = .95f; y.Pul(0, 0, .004f, ch ? .042f : .055f, .036f, .006f, 0xb8d4e2, 9); }); }); }
                // far ve gösterge
                void Far(float h, float z, float b, Rk kap) { y.parlak = .5f; y.At(0, h, z, V(Mathf.PI / 2, 0, 0), () => y.Kabuk(12, 2, true, false, H(-b, b * .5f, b * .5f, kap * .8f), H(-b * .4f, b * .95f, b * .95f, kap), H(b * .2f, b * 1.1f, b * 1.1f, kap), H(b * .3f, b * 1.1f, b * 1.1f, kr), H(b * .35f, b * .9f, b * .9f, kr))); y.Isik(.8f, .012f); y.Pul(0, h, z + b * .3f, b * .96f, b * .96f, .02f, 0xfff6cf, 12); y.Isik(0, 0); }
                if (tur == MOBILET) Far(.03f, .11f, .072f, r); if (ch) { Far(.0f, .16f, .085f, kr); y.parlak = .7f; y.Hortum(5, kr, false, N(0, .02f, -.02f, .014f), N(0, .0f, .1f, .014f)); }
                if (sk) { y.parlak = .55f; y.Kure(0, .13f, .0f, .15f, .1f, .12f, r, new Ay { s = 12, t = 7, yum = true, alt = r * .7f }); Far(.12f, .1f, .07f, r); Boy(y, -.16f, -.02f, 3, 8, H(-.05f, .07f, .3f, r * .85f), H(.05f, .07f, .3f, r)); }
                if (cr) { y.parlak = .2f; y.At(0, .06f, .13f, V(-.28f, 0, 0), () => { y.Kutu(0, 0, 0, .23f, .27f, .03f, 0xf4f1ea, new Ay { tx = .8f }); y.Kutu(0, .085f, .017f, .2f, .05f, .006f, r); y.Isik(.8f, .012f); y.parlak = .6f; y.Kutu(0, -.05f, .02f, .13f, .1f, .02f, 0xfff6cf); y.Isik(0, 0); }); }
                if (tur == MOBILET || ch || cr) { y.parlak = .4f; y.At(0, ch ? .15f : .13f, .02f, V(-.75f, 0, 0), () => { y.Pul(0, 0, 0, .046f, .046f, .02f, kr, 10); y.Pul(0, 0, .018f, .036f, .036f, .008f, 0x1b1c20, 10); }); }
                if (ch) foreach (int q in IKI) { y.Isik(.5f, .012f); y.Kure(.16f * q, -.04f, .12f, .024f, .024f, .03f, 0xf09a20, new Ay { s = 7, t = 4, yum = true }); y.Isik(0, 0); }
                // ön çamurluk
                y.parlak = .55f; float R = d.rOn; if (sk) { Camurluk(y, a, R + .045f, .1f, -1.05f, 1f, r); foreach (int q in IKI) { var p = new Vector3[8, 2]; for (int i = 0; i < 8; i++) for (int j = 0; j < 2; j++) { float w2 = Mathf.Lerp(-1.05f, 1, i / 7f), c = R + (j == 0 ? -.05f : .005f); p[i, j] = a + V(q * .1f, Mathf.Cos(w2) * c, -Mathf.Sin(w2) * c); } Sac(y, p, new[] { r * .8f, r }, r * .5f); } }
                else if (cr) { var p = new Vector3[7, 5]; for (int i = 0; i < 7; i++) for (int j = 0; j < 5; j++) { float v = i / 6f, x = (j / 2f - 1) * Mathf.Lerp(.062f, .035f, v); p[i, j] = V(x, -.075f + Mathf.Sin(v * 2.4f) * .05f - v * .09f - Mathf.Abs(j - 2) * .012f, Mathf.Lerp(-.04f, .62f, v)); } Sac(y, p, new[] { r * .8f, r, r * 1.1f, r, r * .8f }, r * .5f); }
                else Camurluk(y, a, R + .034f, d.gOn + .022f, yr ? -.55f : ch ? -.25f : -.75f, yr ? 1.15f : ch ? 1.2f : .95f, r);
                if (mod.fren > 1) { y.parlak = .4f; foreach (int q in IKI) y.Kure(cx * q, a.y + .1f, a.z - .06f, .026f, .055f, .036f, 0xd0202a, new Ay { s = 7, t = 4, yum = true }); }
                if (mod.korna > 0) { y.parlak = .8f; float kh = yr ? -.06f : sk ? .02f : .1f, kz = yr ? .22f : .02f; foreach (int q in IKI) y.Hortum(9, 0xe6c04c, true, N(.13f * q, kh, kz, .016f), N(.135f * q, kh, kz + .16f, .022f), N(.14f * q, kh + .01f, kz + .24f, .036f), N(.145f * q, kh + .015f, kz + .29f, .062f)); }
                // mobiletin ekmek sepeti
                if (tur == MOBILET) { y.parlak = 0; Rk hs = 0xc79a5a; y.At(0, .09f, .31f, () => { y.Kutu(0, .0f, 0, .34f, .2f, .25f, hs, new Ay { tx = 1.12f, tz = 1.12f, alt = hs * .7f, ust = 0x4a3520 }); for (int i = 0; i < 3; i++) y.Kutu(0, -.06f + i * .055f, 0, .365f + i * .014f, .012f, .27f + i * .012f, hs * .72f, new Ay { tabansiz = true }); y.Kutu(0, .1f, 0, .4f, .022f, .3f, hs * 1.15f, new Ay { ust = hs * .9f }); foreach (float q in new[] { -.09f, .02f, .11f }) y.At(q, .15f, q * .3f, V(.5f + q, q * 2, .1f), () => y.Kure(0, 0, 0, .045f, .15f, .045f, 0xd99a4a, new Ay { s = 8, t = 6, yum = true, alt = 0xb87830 })); }); y.Boru(-.1f, .02f, .05f, -.12f, -.0f, .22f, .009f, m); y.Boru(.1f, .02f, .05f, .12f, 0, .22f, .009f, m); }
                y.parlak = 0;
            });
        }

        // ---- Gövdeler
        static void GovdeCesit(Yapi y, Rk r, MotorMod mod) { switch (mod.tip) { case MOBILET: Mobilet(y, r, mod); break; case SKUTER: Skuter(y, r, mod); break; case CROSS: Cross(y, r, mod); break; case CHOPPER: Chopper(y, r, mod); break; case YARIS: Yarislik(y, r, mod); break; } }
        /// Hız kademeleri: açık filtre, çift filtre, turbo borusu.
        static void Filtre(Yapi y, int hz, float x, float h, float z) { if (hz < 1) return; y.parlak = .5f; foreach (int q in IKI) { if (q > 0 && hz < 2) continue; y.Hortum(8, 0xc8302a, true, N(x * q, h, z, .034f), N((x + .06f) * q, h + .01f, z - .04f, .048f), N((x + .13f) * q, h + .02f, z - .08f, .058f)); y.Hortum(8, 0xd3d8de, true, N((x + .128f) * q, h + .02f, z - .079f, .062f), N((x + .15f) * q, h + .023f, z - .09f, .056f)); } if (hz > 2) y.Hortum(8, 0xe8b83a, false, N(-x, h - .02f, z + .05f, .03f), N(-x - .07f, h - .08f, z + .1f, .04f), N(-x - .03f, h - .16f, z + .16f, .036f)); }

        static void Mobilet(Yapi y, Rk r, MotorMod mod)
        {
            Rk k = r * .62f, m = 0x9aa0a8, s = 0x1f1f23, krem = 0xf3ead6; y.parlak = .5f;
            y.Hortum(9, r, true, N(0, .82f, .4f, .04f), N(0, .7f, .34f, .046f), N(0, .5f, .2f, .06f), N(0, .43f, .02f, .066f), N(0, .46f, -.16f, .06f), N(0, .6f, -.26f, .044f), N(0, .74f, -.27f, .026f));   // boyundan sele altına inen sac gövde
            Boy(y, .6f, .08f, 2.6f, 10, H(-.2f, .05f, .05f, k), H(-.1f, .075f, .075f, r), H(.08f, .078f, .08f, r), H(.17f, .05f, .055f, r, -.02f), H(.2f, .03f, .035f, k, -.02f)); foreach (int q in IKI) y.At(.078f * q, .605f, .06f, V(0, q * 1.5f, 0), () => y.Pul(0, 0, 0, .09f, .03f, .006f, krem, 10)); y.Silindir(0, .69f, .12f, .028f, .025f, .02f, 9, 0xe4e7ea);
            Blok(y, .3f, .02f, .72f, 1.1f, m); foreach (int q in IKI) { y.parlak = .3f; y.Boru(.08f * q, .3f, -.02f, .17f * q, .3f + q * .1f, -.02f, .011f, m); y.Kutu(.21f * q, .3f + q * .1f, -.02f, .1f, .022f, .06f, s); y.parlak = .1f; y.Hortum(5, 0x33363c, true, N(.07f * q, .24f, .13f, .013f), N(.2f * q, .235f, .14f, .015f)); }
            y.parlak = .5f; y.Kutu(.085f, .3f, -.28f, .02f, .1f, .5f, r, new Ay { alt = k }); foreach (int q in IKI) { y.Hortum(5, m, true, N(.06f * q, .33f, -.1f, .02f), N(.075f * q, .29f, -.58f, .019f)); y.Hortum(6, 0x2b2b30, true, N(.085f * q, .3f, -.55f, .018f), N(.085f * q, .46f, -.5f, .027f), N(.08f * q, .62f, -.46f, .018f)); y.Hortum(5, k, false, N(.05f * q, .66f, -.25f, .016f), N(.08f * q, .64f, -.5f, .016f), N(.08f * q, .65f, -.86f, .014f)); }
            // yaylı sele, arka bagaj
            y.parlak = .12f; Boy(y, .8f, -.27f, 2.6f, 12, H(-.17f, .1f, .035f, 0x3a2a20, -.02f), H(-.1f, .125f, .046f, 0x5b3d28, -.012f), H(.02f, .1f, .044f, 0x5b3d28), H(.14f, .045f, .03f, 0x3a2a20, .008f)); y.parlak = .5f; foreach (int q in IKI) for (int i = 0; i < 4; i++) y.Simit(.07f * q, .69f + i * .018f, -.38f, .024f, .006f, .006f, 8, 3, m); y.Boru(0, .7f, -.27f, 0, .77f, -.27f, .02f, m);
            for (int i = 0; i < 4; i++) y.Boru(-.1f, .665f, -.52f - i * .1f, .1f, .665f, -.52f - i * .1f, .009f, m); foreach (int q in IKI) y.Boru(.1f * q, .665f, -.48f, .1f * q, .665f, -.86f, .011f, m); y.parlak = .12f; Boy(y, .72f, -.62f, 4, 10, H(-.18f, .1f, .03f, 0x3a2a20), H(-.15f, .115f, .042f, 0x5b3d28), H(.13f, .115f, .042f, 0x5b3d28), H(.16f, .1f, .03f, 0x3a2a20));
            y.parlak = .5f; Camurluk(y, V(0, .29f, -.56f), .335f, .06f, -.75f, 1.35f, r); Stop(y, .6f, -.89f, .045f, .1f); Egzoz(y, mod.egzoz, V(.05f, .36f, .16f), V(.11f, .2f, .06f), V(.13f, .24f, -.78f), .03f, 0x8b9097); Filtre(y, mod.hiz, .06f, .42f, -.06f); Neon(y, mod, .1f, .17f, -.3f, .25f); y.parlak = 0;
        }

        static void Skuter(Yapi y, Rk r, MotorMod mod)
        {
            Rk k = r * .62f, m = 0x9aa0a8, s = 0x1f1f23, krem = 0xf6efdf; y.parlak = .58f;
            // ön göğüs siperi: dışı boyalı, içi krem
            var p = new Vector3[9, 7]; for (int i = 0; i < 9; i++) for (int j = 0; j < 7; j++) { float u = i / 4f - 1, v = j / 6f, en = Mathf.Lerp(.17f, .235f, Mathf.Sin(v * 2.2f)); p[i, j] = V(u * en, Mathf.Lerp(.24f, .84f, v) - u * u * (v > .7f ? .05f : 0), Mathf.Lerp(.36f, .44f, 1 - v) - u * u * .1f + .02f); } y.Izgara(p, new[] { r * .85f, r }, false, true); y.Izgara(p, new[] { krem }, false); for (int j = 0; j < 6; j++) foreach (int i in new[] { 0, 8 }) y.Boru(p[i, j], p[i, j + 1], .013f, 0xd9dee3, 5); for (int i = 0; i < 8; i++) y.Boru(p[i, 6], p[i + 1, 6], .013f, 0xd9dee3, 5);
            y.Kutu(0, .66f, .3f, .28f, .2f, .1f, krem, new Ay { alt = krem * .8f, don = V(.13f, 0, 0) }); y.Kutu(0, .7f, .247f, .22f, .015f, .01f, krem * .6f); y.Kure(0, .73f, .245f, .016f, .016f, .012f, m, new Ay { s = 6, t = 4 }); y.Hortum(7, k, false, N(0, .3f, .4f, .045f), N(0, .8f, .4f, .04f));
            // basamak
            y.Kutu(0, .2f, .1f, .36f, .07f, .5f, r, new Ay { alt = k, tz = .96f }); y.parlak = .05f; y.Kutu(0, .24f, .1f, .3f, .012f, .44f, 0x2b2b30); for (int i = 0; i < 5; i++) y.Kutu(-.12f + i * .06f, .25f, .1f, .012f, .01f, .42f, 0x45464c, new Ay { tabansiz = true });
            // tombul arka gövde
            y.parlak = .58f; Boy(y, .46f, -.44f, 2.7f, 16, H(-.43f, .05f, .05f, k, -.09f), H(-.38f, .13f, .11f, r, -.07f), H(-.22f, .195f, .19f, r, -.02f), H(.02f, .205f, .22f, r, 0), H(.2f, .17f, .215f, r, .005f), H(.27f, .15f, .2f, k, .005f)); foreach (int q in IKI) { var c = new Vector3[8, 2]; for (int i = 0; i < 8; i++) for (int j = 0; j < 2; j++) { float z = Mathf.Lerp(.18f, -.36f, i / 7f), t = Mathf.InverseLerp(.18f, -.36f, z); c[i, j] = V(q * (Mathf.Lerp(.178f, .15f, Mathf.Abs(t - .3f) * 1.3f) + .038f - t * t * .045f), .46f + (j - .5f) * .035f + t * .06f, -.44f + z); } y.Izgara(c, new[] { krem }, false, q > 0); y.Kutu(.19f * q, .36f, -.5f, .02f, .012f, .16f, k); y.Kutu(.19f * q, .33f, -.5f, .02f, .012f, .16f, k); }
            y.parlak = .12f; Boy(y, .745f, -.42f, 3, 12, H(-.38f, .08f, .03f, 0x241c18, -.02f), H(-.32f, .135f, .055f, 0x6a3d2a, -.018f), H(-.02f, .14f, .06f, 0x6a3d2a, -.006f), H(.04f, .14f, .052f, 0x4a2a1e, 0), H(.24f, .13f, .055f, 0x6a3d2a), H(.31f, .08f, .035f, 0x4a2a1e)); y.parlak = .6f; y.Hortum(6, 0xd9dee3, false, N(.13f, .7f, -.7f, .011f), N(.13f, .78f, -.86f, .011f), N(-.13f, .78f, -.86f, .011f), N(-.13f, .7f, -.7f, .011f));
            // motor takımı ve arka çamurluk
            y.parlak = .4f; y.Kure(.11f, .25f, -.5f, .07f, .1f, .2f, 0x7a8087, new Ay { s = 10, t = 6, yum = true }); y.Kure(-.1f, .25f, -.48f, .06f, .085f, .17f, 0x5b6068, new Ay { s = 9, t = 6, yum = true }); y.At(.18f, .25f, -.5f, V(0, Mathf.PI / 2, 0), () => { for (int i = 0; i < 5; i++) y.Kutu(-.06f + i * .03f, 0, 0, .012f, .1f, .008f, 0x33363c); }); y.parlak = .5f; Camurluk(y, V(0, .225f, -.56f), .27f, .085f, .1f, 1.5f, k); Stop(y, .55f, -.86f, .07f, .12f); y.Boru(-.1f, .2f, -.1f, -.19f, .03f, -.18f, .012f, m);
            Egzoz(y, mod.egzoz, V(.06f, .22f, -.2f), V(.13f, .15f, -.35f), V(.2f, .24f, -.76f), .042f, 0x6a7078); Filtre(y, mod.hiz, .15f, .34f, -.3f); if (mod.hiz > 1) { y.parlak = .95f; var c = new Vector3[7, 3]; for (int i = 0; i < 7; i++) for (int j = 0; j < 3; j++) { float a = (i - 3) / 3f; c[i, j] = V(a * (.17f - j * .03f), .99f + j * .12f - a * a * .03f, .5f - a * a * .08f - j * .05f); } y.Izgara(c, new Rk[] { 0x9fd0e0, 0xc6e8f2, 0xe6f6fa }, false); y.Izgara(c, new Rk[] { 0x7fb0c0, 0xa6c8d2, 0xc6d6da }, false, true); } Neon(y, mod, .15f, .15f, -.12f, .32f); y.parlak = 0;
        }

        static void Cross(Yapi y, Rk r, MotorMod mod)
        {
            Rk k = r * .6f, m = 0x9aa0a8, s = 0x1f1f23, ak = 0xf4f1ea; y.parlak = .2f; y.Hortum(6, 0x2b2e34, false, N(0, .84f, .4f, .036f), N(0, .62f, .28f, .036f), N(0, .34f, .16f, .032f)); foreach (int q in IKI) { y.Hortum(5, 0x2b2e34, false, N(.05f * q, .8f, .34f, .024f), N(.07f * q, .72f, -.08f, .024f), N(.07f * q, .4f, -.18f, .024f)); y.Hortum(5, 0x2b2e34, false, N(.06f * q, .74f, -.1f, .016f), N(.05f * q, .84f, -.7f, .014f)); }
            Blok(y, .4f, .0f, 1f, .12f, m); y.parlak = .5f; foreach (int q in IKI) y.Hortum(6, 0xb9bec4, true, N(.07f * q, .4f, -.16f, .03f), N(.095f * q, .33f, -.64f, .026f)); y.Hortum(8, 0x33363c, false, N(.02f, .46f, -.24f, .03f), N(.02f, .72f, -.16f, .03f)); for (int i = 0; i < 6; i++) y.Simit(.02f, .49f + i * .035f, -.23f + i * .011f, .042f, .009f, .009f, 9, 3, 0xe8b92b);
            // depo, uzun düz sele, yan kanatlar
            y.parlak = .5f; Boy(y, .84f, .17f, 2.6f, 12, H(-.2f, .06f, .05f, k, .0f), H(-.1f, .085f, .085f, r), H(.08f, .095f, .1f, r, -.012f), H(.17f, .06f, .06f, r, -.01f), H(.2f, .035f, .035f, k)); y.Silindir(0, .945f, .2f, .032f, .03f, .025f, 9, 0x2b2b30);
            foreach (int q in IKI)
            {
                var p = new Vector3[6, 4]; for (int i = 0; i < 6; i++) for (int j = 0; j < 4; j++) { float u = i / 5f, v = j / 3f; p[i, j] = V(q * (.1f + .055f * Mathf.Sin(u * 2.6f) + v * .006f), Mathf.Lerp(Mathf.Lerp(.72f, .5f, u), Mathf.Lerp(.9f, .74f, u), v), Mathf.Lerp(.0f, .42f, u) - (1 - v) * .05f); } Sac(y, p, new[] { ak, r, r, r }, k); if (q > 0) { } y.parlak = .3f; y.Kutu(.115f * q, .62f, .3f, .05f, .24f, .1f, 0x2b2b30, new Ay { don = V(.2f, 0, 0) }); y.parlak = .5f;
                var c = new Vector3[5, 3]; for (int i = 0; i < 5; i++) for (int j = 0; j < 3; j++) { float u = i / 4f, v = j / 2f; c[i, j] = V(q * (.115f - u * .035f + Mathf.Sin(v * 3.1f) * .012f), Mathf.Lerp(Mathf.Lerp(.56f, .72f, u), Mathf.Lerp(.82f, .86f, u), v), Mathf.Lerp(-.16f, -.6f, u)); } Sac(y, c, new[] { ak, ak, r }, 0xb0aca0);
            }
            y.parlak = .08f; Boy(y, .885f, -.26f, 4, 12, H(-.38f, .06f, .024f, 0x1c1c20, -.02f), H(-.34f, .085f, .036f, 0x26262b, -.018f), H(.1f, .092f, .04f, 0x26262b, .0f), H(.32f, .07f, .036f, 0x1c1c20, -.012f)); y.Kutu(0, .926f, -.44f, .15f, .008f, .02f, r);
            { var p = new Vector3[7, 5]; for (int i = 0; i < 7; i++) for (int j = 0; j < 5; j++) { float v = i / 6f, x = (j / 2f - 1) * Mathf.Lerp(.085f, .06f, v); p[i, j] = V(x, .845f + v * .075f - v * v * .05f - Mathf.Abs(j - 2) * .013f, Mathf.Lerp(-.48f, -1.06f, v)); } y.parlak = .5f; y.Izgara(p, new[] { r * .8f, r, r * 1.1f, r, r * .8f }, false, true); y.Izgara(p, new[] { k }, false); }
            Stop(y, .835f, -.96f, .05f, .09f, false); y.Kutu(0, .72f, -.95f, .18f, .1f, .012f, 0xf4f4f0, new Ay { don = V(-.35f, 0, 0) });
            foreach (int q in IKI) { y.parlak = .3f; y.Hortum(5, 0x8d9299, true, N(.09f * q, .34f, .04f, .014f), N(.23f * q, .32f, .06f, .017f)); }
            Egzoz(y, mod.egzoz, V(.05f, .58f, .1f), V(.14f, .54f, .1f), V(.16f, .74f, -.78f), .046f, 0xc3c8ce); Filtre(y, mod.hiz, .1f, .56f, -.1f); Neon(y, mod, .12f, .27f, -.25f, .2f); y.parlak = 0;
        }

        static void Chopper(Yapi y, Rk r, MotorMod mod)
        {
            Rk k = r * .55f, m = 0x9aa0a8, s = 0x1f1f23, kr = 0xdde2e7; y.parlak = .35f; y.Hortum(7, s, false, N(0, .8f, .4f, .036f), N(0, .58f, .34f, .036f), N(0, .24f, .26f, .032f), N(0, .2f, -.3f, .03f)); y.Hortum(7, s, false, N(0, .8f, .38f, .034f), N(0, .66f, -.1f, .034f), N(0, .5f, -.34f, .03f), N(0, .22f, -.34f, .028f)); foreach (int q in IKI) { y.Hortum(6, s, false, N(.06f * q, .46f, -.3f, .024f), N(.13f * q, .3f, -.64f, .024f)); y.Hortum(6, s, false, N(.05f * q, .24f, -.3f, .022f), N(.13f * q, .29f, -.64f, .022f)); }
            // V ikiz motor
            y.parlak = .5f; y.At(0, .3f, -.02f, () => y.Kabuk(12, 3.2f, true, true, H(-.1f, .09f, .2f, 0x6a7078), H(-.06f, .125f, .26f, 0x8d949c), H(.05f, .125f, .24f, 0x9aa0a8), H(.1f, .08f, .15f, 0xb4bac1))); foreach (int q in IKI) y.At(0, .36f, .02f, V(q * .42f, 0, 0), () => { y.Silindir(0, .16f, 0, .072f, .072f, .24f, 10, 0x5b6068); for (int i = 0; i < 6; i++) y.Silindir(0, .07f + i * .032f, 0, .105f, .105f, .013f, 12, kr); y.Kure(0, .29f, 0, .092f, .05f, .092f, kr, new Ay { s = 10, t = 6, yum = true }); });
            foreach (int q in IKI) y.At(.13f * q, .3f, -.08f, V(0, q * Mathf.PI / 2, 0), () => { y.Pul(0, 0, 0, .13f, .1f, .03f, kr, 14); y.Pul(0, 0, .03f, .05f, .05f, .008f, 0x4a4f57, 9); }); y.At(-.15f, .5f, .02f, V(0, -Mathf.PI / 2, 0), () => { y.Pul(0, 0, 0, .1f, .1f, .05f, mod.hiz > 0 ? (Rk)0xc8302a : kr, 14); y.Pul(0, 0, .05f, .06f, .06f, .01f, mod.hiz > 1 ? (Rk)0xe8b83a : 0x33363c, 12); });
            // damla depo, alçak sele, geniş arka çamurluk
            y.parlak = .62f; Boy(y, .735f, .14f, 2.3f, 14, H(-.3f, .035f, .025f, k, .05f), H(-.2f, .085f, .06f, r, .03f), H(-.02f, .135f, .1f, r, .0f), H(.13f, .145f, .105f, r, -.01f), H(.22f, .1f, .075f, r, -.012f), H(.255f, .045f, .04f, k, -.01f)); foreach (int q in IKI) { y.At(.14f * q, .75f, .2f, V(0, q * 1.45f, 0), () => { y.Pul(0, 0, 0, .1f, .04f, .006f, 0xf0a02a, 10); y.Pul(q * -.05f, .012f, .002f, .08f, .022f, .006f, 0xffd45a, 9); }); y.Kure(.1f * q, .46f, -.34f, .05f, .09f, .12f, r, new Ay { s = 9, t = 6, yum = true, alt = k }); } y.Silindir(0, .85f, .18f, .036f, .034f, .02f, 10, kr); y.At(0, .835f, .08f, V(-1.3f, 0, 0), () => { y.Pul(0, 0, 0, .05f, .05f, .02f, kr, 12); y.Pul(0, 0, .018f, .04f, .04f, .006f, 0xf4f1ea, 12); });
            y.parlak = .14f; Boy(y, .665f, -.36f, 3, 12, H(-.18f, .15f, .06f, 0x1c1614, -.05f), H(-.1f, .175f, .056f, 0x2a201c, -.02f), H(.04f, .15f, .045f, 0x2a201c), H(.16f, .08f, .03f, 0x1c1614, .008f)); Boy(y, .72f, -.68f, 3, 10, H(-.13f, .08f, .03f, 0x1c1614, .02f), H(-.09f, .11f, .046f, 0x2a201c, .01f), H(.09f, .11f, .046f, 0x2a201c), H(.12f, .08f, .03f, 0x1c1614));
            y.parlak = .62f; Camurluk(y, V(0, .3f, -.64f), .37f, .125f, -.35f, 1.5f, r); foreach (int q in IKI) y.Hortum(5, kr, false, N(.12f * q, .5f, -.52f, .013f), N(.13f * q, .78f, -.78f, .013f), N(.09f * q, 1.12f, -.9f, .013f), N(0, 1.16f, -.91f, .013f)); y.parlak = .14f; y.At(0, 1.0f, -.85f, V(-.3f, 0, 0), () => y.Kure(0, 0, 0, .095f, .1f, .03f, 0x2a201c, new Ay { s = 10, t = 6, yum = true })); Stop(y, .56f, -.99f, .06f, .15f);
            foreach (int q in IKI) { y.parlak = .5f; y.Hortum(6, kr, false, N(.08f * q, .26f, .26f, .015f), N(.24f * q, .27f, .36f, .017f)); y.parlak = .1f; y.Kutu(.24f * q, .285f, .36f, .1f, .024f, .14f, s); y.parlak = .3f; Rk der = 0x3a2a20; y.Kutu(.2f * q, .5f, -.62f, .08f, .2f, .28f, der, new Ay { tx = .9f, alt = der * .7f }); y.Kutu(.243f * q, .56f, -.62f, .012f, .08f, .26f, der * 1.3f); foreach (float z in new[] { -.56f, -.68f }) y.Kutu(.25f * q, .5f, z, .012f, .1f, .025f, 0xd3b05a); }
            // iki uzun krom boru
            int eg = mod.egzoz; y.parlak = .75f; for (int i = 0; i < 2; i++) foreach (int q in IKI) { if (q < 0 && eg < 2) continue; float h = .2f + i * .085f, z0 = i == 0 ? .16f : -.06f, z1 = -1.02f + i * .1f, s1 = .03f + Mathf.Min(eg, 2) * .005f; Rk c = eg > 2 ? 0xe8c35a : kr; y.Hortum(9, c, false, N(.09f * q, .52f, z0 + .03f, .026f), N(.17f * q, .42f, z0 + .05f, .028f), N(.19f * q, h + .04f, z0 - .04f, s1), N(.19f * q, h, z0 - .16f, s1), N(.19f * q, h, z1 + .12f, s1), N(.2f * q, h + (eg > 2 ? .06f : .01f), z1, s1 * (eg > 2 ? 2 : 1.35f))); y.Hortum(9, 0x151517, true, N(.195f * q, h, z1 + .06f, s1 * .8f), N(.2f * q, h + (eg > 2 ? .056f : .01f), z1 + .012f, s1 * (eg > 2 ? 1.8f : 1.1f))); }
            Neon(y, mod, .14f, .13f, -.3f, .28f); y.parlak = 0;
        }

        static void Yarislik(Yapi y, Rk r, MotorMod mod)
        {
            Rk k = r * .55f, m = 0x9aa0a8, s = 0x1f1f23, ak = 0xf6f4ee; Blok(y, .37f, -.05f, 1.05f, .5f, m); y.parlak = .3f; foreach (int q in IKI) { y.Hortum(6, 0x33363c, false, N(.05f * q, .78f, .36f, .032f), N(.12f * q, .66f, .06f, .034f), N(.09f * q, .42f, -.18f, .034f)); y.Hortum(6, 0xb9bec4, true, N(.08f * q, .4f, -.16f, .032f), N(.11f * q, .3f, -.62f, .03f)); y.Hortum(5, 0x8d9299, true, N(.1f * q, .4f, -.24f, .014f), N(.22f * q, .4f, -.24f, .017f)); }
            // yan karenaj: iki renkli, kıvrımlı
            y.parlak = .62f; foreach (int q in IKI)
            {
                var p = new Vector3[9, 7]; for (int i = 0; i < 9; i++) for (int j = 0; j < 7; j++) { float u = i / 8f, v = j / 6f, z = Mathf.Lerp(.68f, -.2f, u) + (v - .5f) * Mathf.Lerp(.24f, -.12f, u), alt = Mathf.Lerp(.44f, .2f, Yumusak(u * 1.6f)), ust = Mathf.Lerp(.92f, .74f, u); p[i, j] = V(q * (Mathf.Lerp(.07f, .185f, Yumusak(u * 2.2f)) * (1 - .55f * (1 - v) * (1 - v)) + .012f * Mathf.Sin(v * 9)), Mathf.Lerp(alt, ust, v), z); }
                y.Izgara(p, new[] { ak, ak, s, r, r, r, r }, false, q < 0); y.Izgara(p, new[] { k }, false, q > 0); y.parlak = .1f; for (int i = 0; i < 3; i++) y.Kutu(q * .19f, .56f - i * .05f, .1f - i * .03f, .012f, .018f, .14f, s, new Ay { don = V(-.3f, 0, 0) }); y.parlak = .62f;
            }
            y.Kutu(0, .21f, .1f, .2f, .05f, .5f, ak, new Ay { alt = ak * .7f, tz = 1.1f });
            // burun, çekik farlar, cam
            Boy(y, .79f, .62f, 2.6f, 12, H(-.16f, .17f, .13f, r, .0f), H(.02f, .15f, .12f, r, .01f), H(.14f, .1f, .08f, r, .03f), H(.2f, .035f, .03f, r * .9f, .045f)); foreach (int q in IKI) y.At(.082f * q, .8f, .735f, V(.28f, q * .62f, q * .28f), () => { y.parlak = .8f; y.Kutu(0, 0, 0, .13f, .05f, .02f, s); y.Isik(.9f, .012f); y.Kutu(0, 0, .009f, .115f, .036f, .012f, 0xf2f8ff); y.Isik(0, 0); }); y.parlak = .3f; y.Kutu(0, .72f, .76f, .1f, .03f, .06f, s);
            { var p = new Vector3[7, 4]; for (int i = 0; i < 7; i++) for (int j = 0; j < 4; j++) { float a = (i - 3) / 3f; p[i, j] = V(a * (.15f - j * .022f), .9f + j * .058f - a * a * .05f, .7f - j * .1f - a * a * .12f); } y.parlak = .95f; y.Izgara(p, new Rk[] { 0x35434d, 0x5b7480, 0x8fb0bc, 0xbcd6de }, false); y.Izgara(p, new Rk[] { 0x2b363e, 0x4a5f69, 0x7a99a4, 0xa2bec7 }, false, true); }
            // yüksek depo, çift sele, sivri kuyruk
            y.parlak = .62f; Boy(y, .84f, .12f, 2.6f, 14, H(-.23f, .08f, .05f, k, .02f), H(-.14f, .105f, .085f, r, .01f), H(.02f, .15f, .12f, r, -.005f), H(.14f, .14f, .1f, r, .0f), H(.22f, .08f, .06f, k, .01f)); y.Kutu(0, .957f, .1f, .05f, .008f, .26f, ak); y.Silindir(0, .945f, .16f, .034f, .032f, .024f, 10, 0x2b2b30);
            y.parlak = .1f; Boy(y, .845f, -.28f, 3.4f, 12, H(-.17f, .11f, .036f, 0x1c1c20, -.03f), H(-.1f, .13f, .046f, 0x26262b, -.01f), H(.06f, .11f, .042f, 0x26262b), H(.15f, .07f, .03f, 0x1c1c20, .01f)); Boy(y, .965f, -.58f, 3.4f, 10, H(-.13f, .06f, .025f, 0x1c1c20, -.015f), H(-.08f, .085f, .036f, 0x26262b), H(.1f, .1f, .036f, 0x26262b, .01f)); y.parlak = .62f;
            Boy(y, .86f, -.62f, 2.6f, 12, H(-.36f, .025f, .02f, r, -.1f), H(-.28f, .06f, .045f, r, -.075f), H(-.06f, .115f, .075f, r, -.02f), H(.2f, .125f, .085f, r, .03f), H(.25f, .1f, .06f, k, .035f)); foreach (int q in IKI) y.Kutu(.105f * q, .87f, -.66f, .01f, .03f, .24f, ak, new Ay { don = V(.2f, q * .16f, 0) });
            y.parlak = .3f; Camurluk(y, V(0, .295f, -.62f), .33f, .088f, -.5f, .35f, s); Stop(y, .9f, -.955f, .06f, .1f, false); y.Boru(0, .84f, -.8f, 0, .62f, -.94f, .014f, s); y.Kutu(0, .6f, -.95f, .18f, .1f, .012f, 0xf4f4f0, new Ay { don = V(.2f, 0, 0) });
            Egzoz(y, mod.egzoz, V(.06f, .3f, .1f), V(.15f, .28f, -.26f), V(.19f, .5f, -.76f), .052f, 0x3a3e44); if (mod.hiz > 0) { y.parlak = .5f; foreach (int q in IKI) y.Hortum(8, 0xc8302a, true, N(.1f * q, .72f, .5f, .03f), N(.13f * q, .73f, .62f, .042f), N(.135f * q, .73f, .66f, .046f)); } if (mod.hiz > 1) { y.parlak = .5f; y.Kutu(0, 1.06f, -.92f, .34f, .014f, .1f, r); foreach (int q in IKI) y.Boru(.1f * q, .93f, -.86f, .12f * q, 1.05f, -.92f, .01f, s); } if (mod.hiz > 2) foreach (int q in IKI) y.Kutu(.2f * q, .5f, .5f, .08f, .012f, .12f, ak, new Ay { don = V(.15f, 0, q * .2f) }); Neon(y, mod, .13f, .15f, -.2f, .3f); y.parlak = 0;
        }
        static float Yumusak(float t) { t = Mathf.Clamp01(t); return t * t * (3 - 2 * t); }

        // ---- Tofaş: köşeli sedan. Camları açık, içi görünür. Kemikler: 0 gövde, 1 direksiyon, 2–5 tekerler (ön sağ, ön sol, arka sağ, arka sol), 6 başını sallayan köpek.
        const float TW = 1.64f, TL = 4.06f; static readonly Vector3 DIR = new Vector3(-.37f, .97f, .3f), KOPEK = new Vector3(.3f, .93f, -1.0f);
        static void TofasGovde(Yapi y, Rk r, MotorMod mod)
        {
            float a = TW / 2, b = TL / 2; Rk k = r * .58f, ac = r * 1.1f, s = 0x1b1b1f, gr = 0x4a4d53, kr = 0xc9ced3, dos = 0x6b2f2a, dos2 = 0x4c211e; const float B = .5f, KH = .86f;
            y.parlak = B; new Kalip(9, H(.3f, a * .92f, b * .94f, s), H(.38f, a * .98f, b * .985f, k), H(.46f, a, b, r), H(.72f, a, b, r), H(.82f, a * .985f, b * .985f, r), H(KH, a * .95f, b * .965f, ac)).Kabuk(y, 28, true, true);
            // kaput ve bagaj kapağı, kapı çizgileri, kuşak, kollar
            y.Kutu(0, KH + .008f, 1.32f, 1.34f, .035f, 1.12f, ac, new Ay { tx = .97f, tz = .97f }); y.Kutu(0, KH + .03f, 1.32f, .5f, .03f, 1.05f, ac, new Ay { tx = .9f, tz = .96f }); y.Kutu(0, KH + .004f, -1.62f, 1.36f, .03f, .62f, ac, new Ay { tx = .97f, tz = .96f }); y.parlak = 0; foreach (int q in IKI) { foreach (float z in new[] { .74f, -.2f, -1.02f }) y.Kutu(q * (a + .001f), .62f, z, .008f, .44f, .014f, k); y.Kutu(q * (a + .006f), .575f, 0, .02f, .055f, TL * .93f, s); y.parlak = .6f; y.Kutu(q * (a + .012f), .575f, 0, .012f, .012f, TL * .92f, kr); foreach (float z in new[] { -.08f, -.9f }) y.Kutu(q * (a + .004f), .745f, z, .024f, .028f, .13f, kr); y.parlak = 0; }
            // direkler ve tavan
            y.parlak = B; float y1 = 1.445f; foreach (int q in IKI)
            {
                y.Hortum(4, r, false, N(.735f * q, KH - .01f, .76f, .036f), N(.625f * q, y1, .2f, .034f)); y.Hortum(4, r, false, N(.75f * q, KH - .01f, -.24f, .034f), N(.645f * q, y1, -.26f, .034f)); y.Hortum(4, r, false, N(.735f * q, KH - .01f, -1.26f, .036f), N(.625f * q, y1, -.86f, .036f));
                Vector3 p0 = V(.76f * q, KH - .01f, -1.24f), p1 = V(.765f * q, KH - .01f, -1.0f), p2 = V(.65f * q, y1, -.72f), p3 = V(.645f * q, y1, -.86f); if (q > 0) { y.Dort(p1, p0, p3, p2, r, r); y.Dort(p0, p1, p2, p3, k, k); } else { y.Dort(p0, p1, p2, p3, r, r); y.Dort(p1, p0, p3, p2, k, k); }
                y.parlak = .6f; y.Hortum(4, kr, false, N(.765f * q, KH + .006f, .74f, .014f), N(.78f * q, KH + .006f, -.25f, .014f), N(.765f * q, KH + .006f, -1.26f, .014f)); y.parlak = B;
            }
            y.Hortum(4, r, false, N(-.735f, KH, .76f, .03f), N(.735f, KH, .76f, .03f)); y.Hortum(4, r, false, N(-.735f, KH, -1.26f, .03f), N(.735f, KH, -1.26f, .03f)); y.Kabuk(24, 8, true, true, H(y1 - .035f, .675f, .56f, k, -.33f), H(y1, .69f, .575f, r, -.33f), H(y1 + .035f, .675f, .56f, r, -.33f), H(y1 + .06f, .6f, .49f, ac, -.33f)); y.parlak = .6f; foreach (int q in IKI) y.Boru(.69f * q, y1 + .004f, .22f, .69f * q, y1 + .004f, -.88f, .011f, kr);
            // içerisi: döşeme, koltuklar, göğüs, ayna, nazar boncuğu, arka camda mendil kutusu
            y.parlak = .05f; y.Kutu(0, KH + .012f, -.26f, 1.42f, .016f, 1.96f, 0x26262a); foreach (int q in IKI) { y.Kutu(.37f * q, 1.0f, -.42f, .48f, .38f, .13f, dos, new Ay { tx = .84f, tz = .7f, alt = dos2 }); y.Kutu(.37f * q, 1.0f, -.35f, .26f, .32f, .02f, 0xcdb58a, new Ay { don = V(-.09f, 0, 0) }); y.Kutu(.37f * q, 1.26f, -.44f, .24f, .13f, .09f, dos, new Ay { tx = .85f }); y.Boru(.37f * q, 1.15f, -.44f, .37f * q, 1.24f, -.44f, .02f, kr); y.Kutu(.72f * q, KH + .02f, -.1f, .06f, .05f, 1.5f, 0x3a2a24); } y.Kutu(0, .95f, -.98f, 1.26f, .2f, .14f, dos, new Ay { alt = dos2, don = V(-.15f, 0, 0) }); y.Kutu(0, KH + .02f, -1.13f, 1.34f, .03f, .24f, 0x3a2a24);
            y.parlak = .15f; y.Kutu(0, .905f, .56f, 1.4f, .1f, .34f, 0x1d1d21, new Ay { tz = .8f }); y.Kutu(-.37f, .955f, .5f, .4f, .06f, .2f, 0x141417, new Ay { tz = .7f }); y.Isik(.35f, .012f); foreach (float q in new[] { -.45f, -.29f }) y.At(q, .945f, .397f, V(0, Mathf.PI, 0), () => y.Pul(0, 0, 0, .05f, .03f, .006f, 0xe6f0d8, 10)); y.Isik(0, 0); y.Kutu(.05f, .925f, .39f, .2f, .05f, .012f, gr); y.Kutu(.37f, .92f, .39f, .34f, .06f, .01f, 0x2b2b30); y.Boru(0, KH, .12f, .02f, .99f, .1f, .012f, gr); y.Kure(.02f, 1.0f, .1f, .032f, .032f, .032f, 0x7a2f16, new Ay { s = 8, t = 6, yum = true });
            y.Kutu(0, 1.36f, .2f, .22f, .06f, .025f, 0x1b1b1f); y.Boru(0, 1.33f, .19f, 0, 1.22f, .19f, .004f, 0xc8202a, 3); y.At(0, 1.19f, .19f, () => { y.parlak = .7f; y.Pul(0, 0, 0, .036f, .036f, .014f, 0x1c4fb0, 12); y.Pul(0, 0, .013f, .022f, .022f, .004f, 0xf4f6fa, 10); y.Pul(0, 0, .016f, .011f, .011f, .003f, 0x151517, 8); y.At(0, 0, 0, Mathf.PI, () => { y.Pul(0, 0, 0, .036f, .036f, .014f, 0x1c4fb0, 12); y.Pul(0, 0, .013f, .022f, .022f, .004f, 0xf4f6fa, 10); y.Pul(0, 0, .016f, .011f, .011f, .003f, 0x151517, 8); }); }); y.parlak = 0; y.Kutu(-.3f, .945f, -1.13f, .26f, .1f, .14f, 0xe89ab0, new Ay { alt = 0xd07a92 }); y.Kutu(-.3f, 1.02f, -1.13f, .1f, .06f, .03f, 0xffffff, new Ay { tx = .5f });
            // ön yüz
            y.parlak = .25f; y.Kutu(0, .68f, b - .005f, 1.5f, .2f, .05f, s); y.parlak = .6f; for (int i = 0; i < 4; i++) y.Kutu(0, .615f + i * .043f, b + .022f, .74f, .012f, .012f, kr); y.Kutu(0, .775f, b + .02f, 1.5f, .016f, .014f, kr); foreach (int q in IKI) { y.Kutu(.565f * q, .68f, b + .015f, .34f, .165f, .02f, kr); y.Isik(.9f, .012f); y.Kutu(.545f * q, .68f, b + .025f, .28f, .14f, .022f, 0xfff3cc); y.Kutu(.748f * q, .68f, b + .004f, .075f, .15f, .03f, 0xf09a20); y.Isik(0, 0); }
            y.parlak = .2f; foreach (int q in IKI) { float z = q * (b + .05f); y.Kutu(0, .44f, z, TW + .03f, .13f, .15f, 0x2a2b30, new Ay { alt = 0x1b1b1f }); y.Kutu(0, .455f, z + q * .078f, TW + .02f, .035f, .012f, kr); foreach (int w in IKI) y.Kutu(w * (a + .012f), .44f, q * (b - .16f), .05f, .125f, .44f, 0x2a2b30); } y.parlak = 0; y.Kutu(0, .44f, b + .135f, .46f, .1f, .012f, 0xf4f4f0); y.Kutu(-.21f, .44f, b + .137f, .04f, .1f, .012f, 0x2450a8); y.Kutu(0, .68f, -b - .012f, .46f, .1f, .012f, 0xf4f4f0); y.Kutu(.21f, .68f, -b - .014f, .04f, .1f, .012f, 0x2450a8);
            // arka yüz, çamurluk paçaları
            y.parlak = .4f; foreach (int q in IKI) { y.Kutu(.56f * q, .69f, -b + .005f, .4f, .17f, .05f, s); y.Isik(.55f, .012f); y.Kutu(.62f * q, .69f, -b - .006f, .25f, .14f, .04f, 0xd81c1c); y.Kutu(.45f * q, .725f, -b - .006f, .07f, .07f, .04f, 0xf09a20); y.Kutu(.45f * q, .65f, -b - .006f, .07f, .065f, .04f, 0xf2f2ea); y.Isik(0, 0); y.parlak = 0; y.Kutu(q * .71f, .25f, -1.62f, .2f, .22f, .016f, 0xc8202a); y.Kutu(q * .71f, .25f, -1.63f, .12f, .05f, .01f, 0xffffff); y.parlak = .4f; foreach (float z in new[] { DUZEN[TOFAS].on, DUZEN[TOFAS].arka }) Kemer(y, q * (a + .004f), z); } y.Kutu(0, .815f, -b + .0f, .1f, .03f, .02f, kr);
            // dış aynalar
            foreach (int q in IKI) { y.parlak = .3f; y.Boru(.76f * q, KH + .02f, .62f, .87f * q, .95f, .6f, .014f, s); y.Kutu(.92f * q, .975f, .6f, .16f, .1f, .05f, s); y.parlak = .95f; y.Kutu(.92f * q, .975f, .573f, .135f, .078f, .006f, 0xb8d4e2); }
            // egzoz, modifiye parçaları
            int eg = mod.egzoz; y.parlak = .6f; foreach (int q in IKI) { if (q > 0 && eg < 2) continue; float s1 = eg == 0 ? .034f : eg == 1 ? .05f : eg == 2 ? .055f : .075f, dz = -b - (eg == 0 ? .04f : .12f); y.Hortum(9, eg > 2 ? 0xe8c35a : eg > 0 ? (Rk)0xd3d8de : 0x7a8087, false, N(.5f * q, .27f, -1.5f, .03f), N(.5f * q, .27f, -1.85f, s1), N(.5f * q, .28f, dz, s1 * (eg > 2 ? 1.3f : 1.05f))); y.Hortum(9, 0x151517, true, N(.5f * q, .272f, -1.9f, s1 * .8f), N(.5f * q, .28f, dz + .014f, s1 * (eg > 2 ? 1.15f : .86f))); }
            y.parlak = B; if (mod.hiz > 0) { y.Kutu(0, KH + .085f, 1.28f, .42f, .08f, .5f, r, new Ay { tx = .85f, tz = .7f }); y.parlak = 0; y.Kutu(0, KH + .083f, 1.525f, .3f, .045f, .02f, s); y.parlak = B; }
            if (mod.hiz > 1) { y.Kutu(0, 1.06f, -1.88f, 1.44f, .03f, .2f, r, new Ay { don = V(-.12f, 0, 0) }); foreach (int q in IKI) { y.Kutu(.5f * q, .97f, -1.86f, .04f, .18f, .12f, s); y.Kutu(.72f * q, 1.06f, -1.88f, .02f, .1f, .24f, r); } y.Kutu(0, .355f, b + .1f, TW, .04f, .2f, s); }
            if (mod.hiz > 2) foreach (float x in new[] { -.13f, .13f }) { y.Kutu(x, KH + .048f, 1.32f, .13f, .008f, 1.02f, 0xffffff); y.Kutu(x, y1 + .062f, -.33f, .13f, .008f, .94f, 0xffffff); y.Kutu(x, KH + .021f, -1.62f, .13f, .008f, .58f, 0xffffff); }
            if (mod.korna > 0) { y.parlak = .8f; foreach (int q in IKI) y.Hortum(9, 0xe6c04c, true, N(.2f * q, y1 + .11f, -.3f, .02f), N(.2f * q, y1 + .115f, -.02f, .026f), N(.2f * q, y1 + .12f, .08f, .045f), N(.2f * q, y1 + .125f, .14f, .08f)); y.Kutu(0, y1 + .08f, -.2f, .5f, .04f, .05f, s); }
            Neon(y, mod, .7f, .2f, -.85f, .88f); y.parlak = 0;
        }
        static void TofasTeker(Yapi y, float x, float z, MotorMod mod, Rk boya)
        {
            int q = x > 0 ? 1 : -1, L = mod.lastik; float g = L > 2 ? .125f : L > 0 ? .112f : .092f, R = .3f; y.Simit(x, R, z, .215f, .085f, g, 18, 6, 0x1b1b1f, V(0, 0, Mathf.PI / 2)); if (L == 2) y.Simit(x + q * (g - .004f), R, z, .215f, .008f, .012f, 18, 3, 0xf6f2e8, V(0, 0, Mathf.PI / 2));
            y.At(x + q * (g * .55f), R, z, V(0, q * Mathf.PI / 2, 0), () =>
            {
                y.parlak = .6f; if (L == 0) { y.Pul(0, 0, 0, .16f, .16f, .03f, 0x8d9299, 14); y.Pul(0, 0, .028f, .1f, .1f, .03f, 0xd3d8dd, 12); for (int i = 0; i < 8; i++) { float a = i * .7854f; y.Pul(Mathf.Sin(a) * .13f, Mathf.Cos(a) * .13f, .026f, .013f, .02f, .003f, 0x2a2c31, 6); } }
                else { Rk j = L == 2 ? boya : L > 2 ? 0xe0b040 : (Rk)0xd3d8dd; y.Pul(0, 0, -.02f, .165f, .165f, .01f, 0x2a2c31, 14); y.Simit(0, 0, .02f, .16f, .014f, .02f, 16, 4, j, V(Mathf.PI / 2, 0, 0)); int n = L > 2 ? 5 : 4; for (int i = 0; i < n; i++) y.At(0, 0, .015f, V(0, 0, i * Harita.TAU / n), () => y.Kutu(0, .08f, 0, .06f, .16f, .035f, j, new Ay { tx = .6f })); y.Pul(0, 0, .03f, .035f, .035f, .02f, j * .8f, 8); }
                if (mod.fren > 1) y.Kutu(.1f, .06f, -.012f, .05f, .1f, .02f, mod.fren > 2 ? 0xe8b83a : 0xd0202a); y.parlak = 0;
            });
        }
        static void Direksiyon(Yapi y) => y.At(DIR.x, DIR.y, DIR.z, V(.5236f, 0, 0), () => { y.parlak = .2f; y.Simit(0, 0, 0, .185f, .017f, .017f, 18, 6, 0x141417, V(Mathf.PI / 2, 0, 0)); y.Pul(0, 0, -.01f, .05f, .05f, .03f, 0x26262b, 10); for (int i = 0; i < 3; i++) { float a = 1.571f + i * 1.571f; y.Boru(0, 0, 0, Mathf.Sin(a) * .18f, Mathf.Cos(a) * .18f, 0, .012f, 0x8d9299, 4); } y.parlak = 0; });
        static void Kopecik(Yapi y, bool bas)
        {
            y.At(KOPEK.x, KOPEK.y - .04f, KOPEK.z - .13f, () => { Rk t = 0xb9763a; if (!bas) { y.Kure(0, .03f, 0, .06f, .055f, .09f, t, new Ay { s = 8, t = 6, yum = true }); foreach (int q in IKI) y.Kure(.035f * q, .0f, .06f, .02f, .02f, .035f, t, new Ay { s = 6, t = 4 }); } else { y.Kure(0, .11f, .05f, .05f, .046f, .052f, t * 1.1f, new Ay { s = 9, t = 6, yum = true }); y.Kure(0, .098f, .1f, .024f, .02f, .024f, 0xe9d2a8, new Ay { s = 7, t = 5 }); y.Kure(0, .105f, .124f, .009f, .008f, .007f, 0x151517, new Ay { s = 5, t = 4 }); foreach (int q in IKI) { y.Kure(.05f * q, .1f, .035f, .013f, .036f, .024f, t * .6f, new Ay { s = 6, t = 4 }); y.Kure(.02f * q, .125f, .092f, .007f, .009f, .006f, 0x151517, new Ay { s = 5, t = 4 }); } } });
        }

        // ---- Ağ ve kemikler
        static Vector3 OnTek(Duzen d) => new Vector3(0, d.rOn, d.on); static Vector3 ArTek(Duzen d) => new Vector3(0, d.rAr, d.arka);
        static readonly int[] JANT = { 0, 0, 2, 3, 0, 1 }; static readonly Rk[] JRENK = { 0xb9bec4, 0xc3c8ce, 0xe4e0d2, 0xd9a53c, 0xdde2e7, 0x26262b };
        static Mesh CesitAg(Rk r, MotorMod mod)
        {
            var d = DUZEN[mod.tip]; var y = new Yapi { kemik = 0 }; if (mod.tip == TOFAS)
            {
                TofasGovde(y, r, mod); Kopecik(y, false); y.kemik = 1; Direksiyon(y); for (int i = 0; i < 4; i++) { y.kemik = 2 + i; TofasTeker(y, (i % 2 == 0 ? 1 : -1) * d.ara, i < 2 ? d.on : d.arka, mod, r); } y.kemik = 6; Kopecik(y, true); return y.Ag("Tofas", .8f);
            }
            GovdeCesit(y, r, mod); y.kemik = 1; OnCesit(y, r, mod, mod.tip, GIDON); y.kemik = 2; TekerCes(y, OnTek(d), d.rOn, d.gOn, mod, r, JANT[mod.tip], JRENK[mod.tip]); y.kemik = 3; TekerCes(y, ArTek(d), d.rAr, d.gAr, mod, r, mod.tip == CHOPPER ? 2 : JANT[mod.tip], JRENK[mod.tip]); return y.Ag("Motor", .8f);
        }
        /// Tofaş'ın kemikleri. don −1..1 direksiyon, aci teker dönüşü, yunus öne eğilme, yatis sağa yatma (rad), sal: köpeğin başı.
        public static void TofasKemik(Matrix4x4[] m, float don, float aci, float yunus, float yatis, float sal, float titre = 0)
        {
            var d = DUZEN[TOFAS]; m[0] = Matrix4x4.TRS(V(0, titre, 0), Quaternion.Euler(yunus * Mathf.Rad2Deg, 0, -yatis * Mathf.Rad2Deg), Vector3.one); m[1] = m[0] * Matrix4x4.TRS(DIR, Quaternion.AngleAxis(don * 90, V(0, .5f, -.866f)), Vector3.one) * Matrix4x4.Translate(-DIR); float a = aci * Mathf.Rad2Deg % 360;
            for (int i = 0; i < 4; i++) { var o = V((i % 2 == 0 ? 1 : -1) * d.ara, d.rOn, i < 2 ? d.on : d.arka); m[2 + i] = Matrix4x4.TRS(o, Quaternion.Euler(0, i < 2 ? don * 30 : 0, 0) * Quaternion.AngleAxis(a, Vector3.right), Vector3.one) * Matrix4x4.Translate(-o); }
            m[6] = m[0] * Matrix4x4.TRS(KOPEK, Quaternion.Euler(sal * 26, 0, sal * 7), Vector3.one) * Matrix4x4.Translate(-KOPEK);
        }
        /// Galeride duran, dünyaya kaynaşık araç.
        public static void SabitArac(Yapi y, int tip, float x, float h, float z, float a, Rk r)
        {
            if (tip == EMEKTAR) { MotorSabit(y, x, h, z, a, r); return; } var d = DUZEN[tip]; var mod = new MotorMod { tip = tip }; y.At(x, h, z, V(0, a, tip == TOFAS ? 0 : .1f), () =>
            {
                if (tip == TOFAS) { TofasGovde(y, r, mod); Kopecik(y, false); Kopecik(y, true); Direksiyon(y); for (int i = 0; i < 4; i++) TofasTeker(y, (i % 2 == 0 ? 1 : -1) * d.ara, i < 2 ? d.on : d.arka, mod, r); return; }
                GovdeCesit(y, r, mod); OnCesit(y, r, mod, tip, GIDON); TekerCes(y, OnTek(d), d.rOn, d.gOn, mod, r, JANT[tip], JRENK[tip]); TekerCes(y, ArTek(d), d.rAr, d.gAr, mod, r, tip == CHOPPER ? 2 : JANT[tip], JRENK[tip]);
            });
        }
    }
}
