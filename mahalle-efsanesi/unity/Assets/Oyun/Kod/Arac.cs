using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// Motorun takılı parçaları (0 = fabrika). hiz 1 açık filtre 2 ön cam 3 yan kaporta · egzoz 1 krom 2 çift 3 yüksek çift megafon · fren 1 büyük disk 2 çift disk+kırmızı kaliper 3 altın disk · lastik 1 geniş 2 renkli şerit 3 dişli · korna 1 çift boru.
    public struct MotorMod { public int tip, hiz, egzoz, fren, lastik, korna; public Rk? neon; public bool karanlik; }

    /// Motor, araba, kedi, güvercin ve küçük eşya modelleri. Hepsi kodla çizilir, gerçek marka yok. +z ileri.
    public static partial class Arac
    {
        public const float TEKR = .29f, ON_Z = .62f, ARKA_Z = -.6f;
        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);
        static readonly Vector3 GIDON = new Vector3(0, .8f, .42f), ON_TEKER = new Vector3(0, .29f, .62f), ARKA_TEKER = new Vector3(0, .29f, -.6f);

        static Hk H(float y, float rx, float rz, Rk k, float oz = 0) => new Hk(y, rx, rz, k, oz);
        static Vector4 N(float x, float y, float z, float r) => new Vector4(x, y, z, r);
        /// Boylamasına yumuşak gövde: halkanın y'si ileri (z), rz'si yüksekliktir; oz eksi = yukarı.
        static void Boy(Yapi y, float yc, float zc, float us, int s, params Hk[] h) => y.At(0, yc, zc, V(Mathf.PI / 2, 0, 0), () => y.Kabuk(s, us, true, true, h));
        /// Tekerin üstünü saran çamurluk; a0–a1 tepeden arkaya doğru (radyan).
        static void Camurluk(Yapi y, Vector3 o, float yr, float w, float a0, float a1, Rk r)
        {
            var p = new Vector3[8, 5]; for (int i = 0; i < 8; i++) for (int j = 0; j < 5; j++) { float a = Mathf.Lerp(a0, a1, i / 7f), x = (j / 2f - 1) * w, q = yr - (j == 0 || j == 4 ? .045f : j == 2 ? 0 : .008f); p[i, j] = o + V(x, Mathf.Cos(a) * q, -Mathf.Sin(a) * q); }
            y.Izgara(p, new[] { r * .75f, r, r * 1.08f, r, r * .75f }, false, true);
        }
        static void Teker(Yapi y, Vector3 o, MotorMod mod, Rk boya, bool on)
        {
            int L = mod.lastik; float g = L > 2 ? .068f : L > 0 ? .062f : .047f; y.At(o.x, o.y, o.z, V(0, 0, Mathf.PI / 2), () =>
            {
                y.Simit(0, 0, 0, TEKR - .055f, .055f, g, 16, 6, 0x1c1c20); y.parlak = .5f; y.Simit(0, 0, 0, .188f, .016f, .04f, 16, 3, L > 1 ? boya : (Rk)0xb9bec4);
                if (L == 2) foreach (int q in IKI) y.Simit(0, q * (g - .004f), 0, .232f, .009f, .006f, 16, 3, 0xf6f2e8); if (L > 2) for (int i = 0; i < 16; i++) { float a = i * Mathf.PI / 8; foreach (int q in IKI) y.At(Mathf.Sin(a) * TEKR, q * .034f, Mathf.Cos(a) * TEKR, a, () => { y.parlak = 0; y.Kutu(0, 0, 0, .05f, .034f, .022f, 0x2b2b30, new Ay { tabansiz = true }); }); }
                y.parlak = .5f; y.Silindir(0, 0, 0, .042f, .042f, .13f, 8, 0x8d9299); for (int i = 0; i < 9; i++) { float a = i * .698f, b = a + (i % 2 == 0 ? .16f : -.16f); y.Boru(Mathf.Sin(a) * .035f, i % 2 == 0 ? .03f : -.03f, Mathf.Cos(a) * .035f, Mathf.Sin(b) * .188f, 0, Mathf.Cos(b) * .188f, .0075f, 0xc9ced4, 3); }
                int F = mod.fren; Rk dr = F > 2 ? 0xe8b83a : 0xc3c8ce; float dy = F > 0 ? .145f : .09f; foreach (int q in IKI) { if (q < 0 && F < 2) continue; y.Silindir(0, q * .052f, 0, dy, dy, .008f, 14, dr); y.Silindir(0, q * .054f, 0, dy * .62f, dy * .62f, .01f, 10, dr * .45f); if (F > 0) for (int i = 0; i < 7; i++) { float a = i * .8976f; y.Kutu(Mathf.Sin(a) * dy * .82f, q * .0545f, Mathf.Cos(a) * dy * .82f, .018f, .008f, .018f, 0x2a2c31, new Ay { tabansiz = true, don = V(0, a, 0) }); } }
                y.parlak = 0;
            });
        }
        static void Govde(Yapi y, Rk r, MotorMod mod)
        {
            Rk k = r * .62f, m = 0x9aa0a8, s = 0x1f1f23, kr = 0xd3d8de, krem = 0xf3ead6; const float P = .55f;
            // motor bloğu: karter, silindir, soğutma kanatları, yan kapaklar
            y.parlak = .35f; y.At(0, .36f, -.03f, () => y.Kabuk(10, 3.6f, true, true, H(-.1f, .07f, .13f, 0x454a52), H(-.065f, .1f, .175f, 0x5b6068), H(.05f, .1f, .165f, 0x6a7078), H(.09f, .066f, .11f, 0x737a83)));
            y.At(0, .5f, .06f, V(.22f, 0, 0), () => { y.Kabuk(8, 3, false, true, H(-.06f, .062f, .07f, 0x5b6068), H(.09f, .062f, .07f, 0x6a7078), H(.115f, .05f, .055f, m)); for (int i = 0; i < 4; i++) y.Kutu(0, -.03f + i * .035f, 0, .17f, .012f, .18f, m); });
            foreach (int q in IKI) y.At(.1f * q, .37f, -.06f, V(0, q * Mathf.PI / 2, 0), () => { y.Pul(0, 0, 0, .092f, .088f, .028f, q > 0 ? (Rk)0xc9ced4 : m, 12); y.Pul(0, 0, .03f, .03f, .03f, .006f, 0x4a4f57, 7); });
            // şasi, arka salıncak, amortisör
            y.parlak = .1f; y.Hortum(6, s, false, N(0, .8f, .4f, .034f), N(0, .62f, .24f, .034f), N(0, .3f, .12f, .03f)); foreach (int q in IKI) y.Hortum(5, s, false, N(.05f * q, .73f, .32f, .02f), N(.075f * q, .69f, -.1f, .02f), N(.08f * q, .66f, -.62f, .02f)); y.parlak = .5f; foreach (int q in IKI) { y.Hortum(5, m, true, N(.075f * q, .4f, -.08f, .026f), N(.095f * q, .29f, -.62f, .024f)); y.Hortum(6, 0xd9b23c, true, N(.115f * q, .32f, -.6f, .022f), N(.112f * q, .5f, -.54f, .034f), N(.1f * q, .67f, -.49f, .022f)); }
            // depo, sele, yan kapaklar
            y.parlak = P; Boy(y, .76f, .19f, 2.5f, 12, H(-.24f, .048f, .036f, k, .02f), H(-.17f, .088f, .075f, r * .9f, .004f), H(-.03f, .12f, .102f, r, -.012f), H(.11f, .13f, .106f, r, -.012f), H(.2f, .104f, .084f, r * .96f, -.004f), H(.24f, .046f, .042f, k, .002f));
            foreach (int q in IKI) { y.At(.127f * q, .765f, .27f, V(0, q * 1.5f, 0), () => y.Pul(0, 0, 0, .105f, .034f, .006f, krem, 10)); y.Kure(.1f * q, .605f, -.31f, .04f, .085f, .165f, r, new Ay { s = 8, t = 5, yum = true, alt = k }); y.At(.139f * q, .615f, -.3f, V(0, q * Mathf.PI / 2, 0), () => y.Pul(0, 0, 0, .05f, .05f, .006f, krem, 10)); }
            y.Silindir(0, .872f, .27f, .032f, .028f, .016f, 9, 0xe4e7ea);
            y.parlak = .12f; Boy(y, .782f, -.27f, 3, 12, H(-.37f, .062f, .026f, 0x211a17, -.05f), H(-.33f, .104f, .05f, 0x2e2420, -.046f), H(-.17f, .124f, .058f, 0x33281f, -.022f), H(-.14f, .124f, .05f, 0x241c18, -.004f), H(.1f, .11f, .048f, 0x2e2420, 0), H(.27f, .07f, .03f, 0x211a17, .004f));
            foreach (int q in IKI) { y.parlak = .2f; y.Hortum(5, 0x33363c, true, N(.1f * q, .3f, .06f, .016f), N(.23f * q, .29f, .06f, .018f)); y.parlak = .5f; y.Hortum(4, m, false, N(.1f * q, .7f, -.4f, .012f), N(.125f * q, .75f, -.64f, .012f), N(.07f * q, .8f, -.74f, .012f), N(0, .8f, -.76f, .012f)); }
            // arka çamurluk, stop, plaka
            y.parlak = P; Camurluk(y, ARKA_TEKER, .352f, .082f, -.35f, 1.25f, r); y.parlak = .2f; y.Hortum(6, s, false, N(0, .65f, -.6f, .03f), N(0, .67f, -.86f, .026f), N(0, .6f, -.905f, .022f), N(0, .47f, -.915f, .016f)); y.Hortum(4, s, false, N(-.12f, .66f, -.82f, .01f), N(.12f, .66f, -.82f, .01f)); y.parlak = .3f; y.Isik(.55f, .012f); y.Kure(0, .675f, -.875f, .058f, .038f, .036f, 0xe02020, new Ay { s = 8, t = 5, yum = true }); y.Isik(0, 0); y.parlak = 0; y.Kutu(0, .555f, -.93f, .2f, .11f, .012f, 0xf4f4f0, new Ay { don = V(.2f, 0, 0) }); y.Kutu(-.078f, .555f, -.934f, .03f, .108f, .012f, 0x2450a8, new Ay { don = V(.2f, 0, 0) });
            foreach (int q in IKI) { y.Isik(.5f, .012f); y.Kure(.115f * q, .66f, -.82f, .026f, .024f, .03f, 0xf09a20, new Ay { s = 6, t = 4, yum = true }); y.Isik(0, 0); }
            // egzoz
            int eg = mod.egzoz; y.parlak = .65f; y.Hortum(7, m, false, N(.06f, .52f, .15f, .024f), N(.1f, .42f, .25f, .026f), N(.135f, .28f, .16f, .027f), N(.15f, .25f, -.12f, .027f));
            if (eg == 0) y.Hortum(8, 0x8b9097, true, N(.15f, .25f, -.1f, .03f), N(.165f, .27f, -.3f, .04f), N(.18f, .32f, -.74f, .038f));
            if (eg == 1) { y.Hortum(9, kr, true, N(.15f, .25f, -.1f, .03f), N(.17f, .28f, -.28f, .052f), N(.19f, .38f, -.84f, .06f)); y.Hortum(9, 0x26262a, true, N(.19f, .38f, -.84f, .046f), N(.191f, .385f, -.862f, .046f)); }
            if (eg == 2) foreach (int q in IKI) { if (q < 0) y.Hortum(7, m, false, N(-.06f, .3f, .1f, .026f), N(-.15f, .25f, -.12f, .027f)); y.Hortum(9, kr, true, N(.15f * q, .25f, -.1f, .03f), N(.172f * q, .29f, -.28f, .06f), N(.2f * q, .41f, -.86f, .07f)); y.Hortum(9, 0xd9a53c, false, N(.2f * q, .41f, -.86f, .074f), N(.203f * q, .423f, -.92f, .074f)); y.Hortum(9, 0x151517, true, N(.2f * q, .411f, -.865f, .05f), N(.202f * q, .418f, -.9f, .05f)); }
            if (eg > 2) foreach (int q in IKI) { if (q < 0) y.Hortum(7, m, false, N(-.06f, .3f, .1f, .026f), N(-.15f, .27f, -.12f, .027f)); y.Hortum(9, 0x5a7fd0, false, N(.15f * q, .25f, -.1f, .03f), N(.18f * q, .4f, -.3f, .04f), N(.2f * q, .55f, -.5f, .046f)); y.Hortum(10, 0xe8c35a, false, N(.2f * q, .55f, -.5f, .048f), N(.22f * q, .66f, -.72f, .07f), N(.24f * q, .77f, -.96f, .105f)); y.Isik(.7f, .001f); y.Hortum(9, 0xff7a2a, true, N(.228f * q, .7f, -.8f, .07f), N(.236f * q, .748f, -.9f, .085f)); y.Isik(0, 0); }
            // hız parçaları: açık filtre, ön cam, yan kaporta
            if (mod.hiz > 0) { y.parlak = .5f; y.Hortum(8, 0xc8302a, true, N(-.09f, .53f, -.03f, .036f), N(-.15f, .54f, -.07f, .05f), N(-.23f, .55f, -.11f, .062f)); y.Hortum(8, kr, true, N(-.228f, .55f, -.109f, .066f), N(-.25f, .553f, -.12f, .06f)); }
            if (mod.hiz > 1) { var p = new Vector3[7, 3]; for (int i = 0; i < 7; i++) for (int j = 0; j < 3; j++) { float a = (i - 3) / 3f; p[i, j] = V(a * (.19f - j * .035f), .93f + j * .15f - a * a * .03f, .62f - a * a * .1f - j * .085f); } y.parlak = .95f; y.Izgara(p, new Rk[] { 0x9fd0e0, 0xc6e8f2, 0xe6f6fa }, false); y.Izgara(p, new Rk[] { 0x7fb0c0, 0xa6c8d2, 0xc6d6da }, false, true); }
            if (mod.hiz > 2) { y.parlak = P; foreach (int q in IKI) { var p = new Vector3[6, 5]; for (int i = 0; i < 6; i++) for (int j = 0; j < 5; j++) { float u = i / 5f, v = j / 4f, z = Mathf.Lerp(.5f, -.12f, u), h = Mathf.Lerp(.4f + u * -.08f, .82f - u * .2f, v); p[i, j] = V(q * (.12f + .085f * Mathf.Sin(v * Mathf.PI) * (1 - u * .35f)), h, z + (v - .5f) * .1f); } y.Izgara(p, new[] { k, r, krem, r, r }, false, q < 0); y.Izgara(p, new[] { k * .5f }, false, q > 0); } }
            y.parlak = 0; if (mod.neon.HasValue) { y.Isik(1, 0); foreach (int q in IKI) y.Boru(.12f * q, .22f, -.3f, .12f * q, .22f, .25f, .018f, mod.neon.Value, 4); y.Isik(0, 0); }
        }
        static void On(Yapi y, Rk r, Vector3 o, MotorMod mod = default)
        {
            Rk m = 0xaeb3ba, s = 0x1f1f23, kr = 0xd9dee3; y.At(o.x, o.y, o.z, () =>
            {
                y.parlak = .55f; foreach (int q in IKI) { y.Hortum(6, m, false, N(.078f * q, .06f, -.02f, .022f), N(.078f * q, -.2f, .08f, .022f), N(.078f * q, -.22f, .088f, .032f), N(.078f * q, -.52f, .205f, .03f)); } y.Kutu(0, .045f, 0, .2f, .03f, .07f, 0x33363c);
                y.Hortum(6, kr, false, N(.33f, .2f, -.14f, .015f), N(.2f, .19f, -.07f, .015f), N(.08f, .11f, .0f, .015f), N(-.08f, .11f, 0, .015f), N(-.2f, .19f, -.07f, .015f), N(-.33f, .2f, -.14f, .015f)); y.parlak = .08f; foreach (int q in IKI) { y.Hortum(7, s, true, N(.45f * q, .2f, -.172f, .022f), N(.44f * q, .2f, -.17f, .028f), N(.33f * q, .2f, -.14f, .025f)); y.parlak = .5f; y.Hortum(4, m, false, N(.33f * q, .205f, -.115f, .008f), N(.44f * q, .185f, -.1f, .006f)); y.parlak = .08f; }
                // far, gösterge, aynalar, sinyaller
                y.parlak = .5f; y.At(0, .02f, .09f, V(Mathf.PI / 2, 0, 0), () => y.Kabuk(12, 2, true, false, H(-.03f, .05f, .05f, r * .8f), H(.01f, .092f, .092f, r), H(.075f, .108f, .108f, r), H(.082f, .11f, .11f, kr), H(.1f, .108f, .108f, kr), H(.103f, .088f, .088f, kr))); y.Isik(.8f, .012f); y.Pul(0, .02f, .186f, .098f, .098f, .024f, 0xfff6cf, 12); y.Isik(0, 0); y.At(0, .14f, .03f, V(-.75f, 0, 0), () => { y.Pul(0, 0, .02f, .055f, .055f, .01f, 0x1b1c20, 10); y.Pul(0, 0, .024f, .06f, .06f, .004f, kr, 10, .84f); }); y.Silindir(0, .125f, .03f, .055f, .055f, .04f, 9, 0x26262a, new Ay { don = V(.8f, 0, 0) });
                foreach (int q in IKI) { y.parlak = .6f; y.Hortum(4, m, false, N(.27f * q, .19f, -.11f, .008f), N(.31f * q, .3f, -.1f, .007f), N(.33f * q, .36f, -.07f, .007f)); y.At(.34f * q, .39f, -.07f, V(.05f, 0, 0), () => { y.Kure(0, 0, 0, .066f, .046f, .02f, 0x22262c, new Ay { s = 9, t = 4, yum = true }); y.At(0, 0, -.012f, V(0, Mathf.PI, 0), () => { y.parlak = .95f; y.Pul(0, 0, .004f, .055f, .037f, .006f, 0xb8d4e2, 9); }); }); y.parlak = .2f; y.Isik(.5f, .012f); y.Kure(.17f * q, .02f, .1f, .032f, .026f, .028f, 0xf09a20, new Ay { s = 7, t = 4, yum = true }); y.Isik(0, 0); }
                y.parlak = .55f; Camurluk(y, V(0, ON_TEKER.y - GIDON.y, ON_TEKER.z - GIDON.z), .325f, .066f, -.75f, .95f, r);
                if (mod.fren > 1) { y.parlak = .4f; foreach (int q in IKI) y.Kure(.078f * q, -.43f, .1f, .026f, .058f, .036f, 0xd0202a, new Ay { s = 7, t = 4, yum = true }); }
                if (mod.korna > 0) { y.parlak = .8f; foreach (int q in IKI) { y.Hortum(9, 0xe6c04c, false, N(.11f * q, .13f, .02f, .016f), N(.115f * q, .135f, .2f, .022f), N(.12f * q, .14f, .29f, .036f), N(.125f * q, .145f, .34f, .066f)); y.Hortum(9, 0x4a3512, true, N(.12f * q, .14f, .27f, .02f), N(.1235f * q, .144f, .325f, .05f)); } }
                y.parlak = 0;
            });
        }
        /// Kemikler: 0 gövde, 1 gidon, 2 ön teker, 3 arka teker.
        public static Mesh MotorAg(Rk r, MotorMod mod)
        {
            if (mod.tip > 0) return CesitAg(r, mod); var y = new Yapi { kemik = 0 }; Govde(y, r, mod); y.kemik = 1; On(y, r, GIDON, mod); y.kemik = 2; Teker(y, ON_TEKER, mod, r, true); y.kemik = 3; Teker(y, ARKA_TEKER, mod, r, false); return y.Ag("Motor", .8f);
        }
        public static void MotorKemik(Matrix4x4[] m, Quaternion govde, float don, float tekerAci, float yay = 0, int tip = 0)
        {
            var dz = Dz(tip); Vector3 ont = OnTek(dz), art = ArTek(dz);
            var g = Matrix4x4.TRS(new Vector3(0, yay, 0), govde, Vector3.one); m[0] = g;
            var e = Matrix4x4.TRS(GIDON, Quaternion.AngleAxis(don * Mathf.Rad2Deg, new Vector3(0, .93f, -.36f)), Vector3.one) * Matrix4x4.Translate(-GIDON); m[1] = g * e; float a = tekerAci * Mathf.Rad2Deg % 360;
            m[2] = m[1] * Matrix4x4.TRS(ont, Quaternion.AngleAxis(a, Vector3.right), Vector3.one) * Matrix4x4.Translate(-ont);
            m[3] = g * Matrix4x4.TRS(art, Quaternion.AngleAxis(a, Vector3.right), Vector3.one) * Matrix4x4.Translate(-art);
        }
        /// Park hâlinde, dünyaya kaynaşık motor.
        public static void MotorSabit(Yapi y, float x, float h, float z, float a, Rk r) => y.At(x, h, z, V(0, a, .12f), () => { Govde(y, r, default); y.At(GIDON.x, GIDON.y, GIDON.z, -.35f, () => On(y, r, Vector3.zero)); foreach (float d in new[] { ON_Z, ARKA_Z }) { y.Simit(0, TEKR, d, TEKR - .055f, .055f, .05f, 14, 5, 0x1a1a1c, V(0, 0, Mathf.PI / 2)); y.Silindir(0, TEKR, d, .185f, .185f, .03f, 12, 0xa9aeb5, new Ay { don = V(0, 0, 1.57f) }); y.Silindir(0, TEKR, d, .045f, .045f, .12f, 7, 0x6a6f76, new Ay { don = V(0, 0, 1.57f) }); } });

        // ---- Arabalar
        public struct Olcu { public float w, l, on, arka; public Olcu(float w, float l, float o, float a) { this.w = w; this.l = l; on = o; arka = a; } }
        public static readonly Dictionary<string, Olcu> Olculer = new Dictionary<string, Olcu> { { "sedan", new Olcu(1.66f, 4.1f, 1.28f, -1.2f) }, { "hb", new Olcu(1.6f, 3.5f, 1.12f, -1.08f) }, { "kamyonet", new Olcu(1.75f, 4.5f, 1.45f, -1.35f) }, { "dolmus", new Olcu(1.95f, 5.4f, 1.75f, -1.6f) }, { "taksi", new Olcu(1.66f, 4.1f, 1.28f, -1.2f) }, { "zabita", new Olcu(1.7f, 4.1f, 1.28f, -1.2f) } };
        static readonly int[] IKI = { 1, -1 };
        static void Kemer(Yapi y, float x, float z)
        {
            int q = x > 0 ? 1 : -1; var p = new Vector3[10, 2]; for (int i = 0; i < 10; i++) { float a = (i / 9f * 2 - 1) * 1.52f; for (int j = 0; j < 2; j++) { float t = j == 0 ? .25f : .392f; p[i, j] = V(x, .31f + Mathf.Cos(a) * t, z + Mathf.Sin(a) * t); } } y.Izgara(p, new Rk[] { 0x0f0f12, 0x17171b }, false, q > 0);
        }
        public static void ArabaGovde(Yapi y, string tip, Rk r)
        {
            var A = Olculer[tip]; float w = A.w, l = A.l, a = w / 2, b = l / 2; Rk cam = 0x33505f, k = r * .6f, ac = r * 1.1f, kr = 0xc6cace, s = 0x1c1c20, krem = 0xf2ead8; const float B = .5f, CM = .9f; Kalip govde; float yf = .67f;
            void Direk(Kalip c, float f, float en, float y0, float y1, Rk rk) { var p = new Vector3[2, 3]; for (int i = 0; i < 2; i++) for (int j = 0; j < 3; j++) p[i, j] = c.N(f + (i - .5f) * en, Mathf.Lerp(y0, y1, j / 2f), .012f); y.Izgara(p, new[] { rk }, false); }
            if (tip == "dolmus")
            {
                govde = new Kalip(6, H(.36f, a * .93f, b * .95f, s), H(.44f, a * .975f, b * .985f, k), H(.7f, a, b, r), H(1.12f, a * .995f, b * .992f, r), H(1.22f, a * .955f, b * .97f, ac)); y.parlak = B; govde.Kabuk(y, 20, true, false);
                var C = new Kalip(5, H(1.2f, a * .945f, b * .96f, cam), H(1.92f, a * .875f, b * .9f, cam * 1.5f)); y.parlak = CM; C.Kabuk(y, 20, false, false); y.parlak = B; y.Kabuk(20, 5, false, true, H(1.9f, a * .885f, b * .908f, krem * .9f), H(1.98f, a * .88f, b * .9f, krem), H(2.06f, a * .8f, b * .84f, krem), H(2.09f, a * .5f, b * .6f, krem));
                foreach (float f in new[] { .1f, .19f, .25f, .31f, .4f, .6f, .69f, .75f, .81f, .9f }) Direk(C, f, .013f, 1.2f, 1.92f, r); govde.Bant(y, 20, .96f, 1.06f, .006f, krem); y.parlak = 0; y.Isik(.6f, .012f); y.Kutu(0, 2.14f, 1.8f, .9f, .2f, .12f, 0xf7d23b); y.Isik(0, 0);
            }
            else if (tip == "kamyonet")
            {
                const float zc = 1.27f, bz = .96f; govde = new Kalip(5, H(.36f, a * .93f, bz * .95f, s, zc), H(.44f, a * .97f, bz * .98f, k, zc), H(.66f, a, bz, r, zc), H(.88f, a * .985f, bz * .98f, r, zc), H(.97f, a * .93f, bz * .93f, ac, zc - .02f), H(1f, a * .85f, bz * .85f, ac, zc - .04f)); y.parlak = B; govde.Kabuk(y, 20, true, true);
                var C = new Kalip(4.2f, H(.97f, a * .89f, .66f, cam, 1.02f), H(1.44f, a * .8f, .46f, cam * 1.5f, .9f)); y.parlak = CM; C.Kabuk(y, 16, false, false); y.parlak = B; y.Kabuk(16, 4.2f, false, true, H(1.42f, a * .81f, .475f, r, .9f), H(1.5f, a * .8f, .47f, ac, .89f), H(1.55f, a * .66f, .37f, ac, .88f)); foreach (float f in new[] { .11f, .27f, .39f, .61f, .73f, .89f }) Direk(C, f, .024f, .97f, 1.44f, r);
                y.parlak = 0; y.Kutu(0, .62f, -.98f, w, .16f, 2.5f, 0x5b4a38); y.parlak = B; foreach (int q in IKI) { y.Kutu(q * w * .48f, .9f, -.98f, .06f, .42f, 2.5f, r, new Ay { alt = k }); y.Kutu(q * w * .49f, 1.12f, -.98f, .08f, .04f, 2.52f, ac); } y.Kutu(0, .9f, -2.2f, w, .42f, .06f, r, new Ay { alt = k }); y.parlak = 0; y.Kutu(-.3f, .92f, -.6f, .7f, .45f, .6f, 0xb98a4a); y.Kutu(.35f, .9f, -1.4f, .7f, .4f, .8f, 0x7d9b52); y.Kutu(-.35f, .95f, -1.6f, .55f, .5f, .5f, 0xc8702c);
            }
            else
            {
                bool hb = tip == "hb"; float co = hb ? -.34f : -.18f, cb = l * (hb ? .33f : .285f), rb = l * (hb ? .245f : .185f), ro = hb ? -.44f : -.24f;
                govde = new Kalip(5, H(.33f, a * .92f, b * .94f, s), H(.41f, a * .97f, b * .98f, k), H(.6f, a, b, r), H(.75f, a * .99f, b * .99f, r), H(.835f, a * .945f, b * .955f, ac), H(.865f, a * .86f, b * .9f, ac)); y.parlak = B; govde.Kabuk(y, 20, true, true);
                var C = new Kalip(4.2f, H(.85f, a * .885f, cb, cam, co), H(1.3f, a * .775f, rb, cam * 1.5f, ro)); y.parlak = CM; C.Kabuk(y, 16, false, false); y.parlak = B; y.Kabuk(16, 4.2f, false, true, H(1.285f, a * .785f, rb * 1.02f, r, ro), H(1.35f, a * .775f, rb * 1.01f, ac, ro), H(1.395f, a * .63f, rb * .8f, ac, ro)); foreach (float f in new[] { .11f, .255f, .39f, .61f, .745f, .89f }) Direk(C, f, .024f, .85f, 1.3f, r);
                govde.Bant(y, 20, .56f, .6f, .006f, kr); foreach (int q in IKI) { y.Hortum(4, s, false, N(q * a * .92f, .88f, .62f, .014f), N(q * a * 1.08f, .95f, .6f, .014f)); y.Kure(q * a * 1.13f, .98f, .59f, .075f, .055f, .04f, r, new Ay { s = 8, t = 5, yum = true }); y.Kutu(q * a * .995f, .76f, -.12f, .02f, .028f, .13f, kr); if (!hb) y.Kutu(q * a * .985f, .76f, -.86f, .02f, .028f, .13f, kr); y.Kutu(q * a, .62f, .5f, .006f, .4f, .014f, k); y.Kutu(q * a, .62f, -.3f, .006f, .4f, .014f, k); }
            }
            // tamponlar, ızgara, plaka, farlar
            y.parlak = .55f; foreach (int q in IKI) { float f0 = q > 0 ? -.17f : .33f, f1 = f0 + .34f; if (q < 0 && tip == "kamyonet") { y.Kutu(0, .46f, -b, w * .98f, .13f, .1f, kr); continue; } var p = new Vector3[11, 4]; for (int i = 0; i < 11; i++) for (int j = 0; j < 4; j++) p[i, j] = govde.N(Mathf.Lerp(f0, f1, i / 10f), .4f + j * .045f, j == 0 || j == 3 ? .01f : .055f); y.Izgara(p, new[] { kr * .5f, kr, kr * 1.1f, kr }, false); }
            y.parlak = .2f; float zf = govde.Z(0, yf); y.Kutu(0, yf, zf - .012f, w * .44f, .15f, .04f, s); y.parlak = .6f; for (int i = 0; i < 3; i++) y.Kutu(0, yf - .045f + i * .045f, zf + .012f, w * .42f, .012f, .01f, kr); y.parlak = 0; y.Kutu(0, .5f, b + .06f, .42f, .1f, .02f, 0xf4f4f0); y.Kutu(0, .5f, -b - .06f, .42f, .1f, .02f, 0xf4f4f0);
            foreach (int q in IKI)
            {
                float x = q * w * .355f, z = govde.Z(x, yf); y.At(x, yf, z, V(0, q * .22f, 0), () => { y.parlak = .6f; y.Pul(0, 0, 0, .15f, .108f, .012f, kr, 12, .8f); y.Isik(.9f, .012f); y.Pul(0, 0, .002f, .124f, .088f, .034f, 0xfff0c0, 12); y.Isik(0, 0); }); y.Isik(.3f, .012f); y.Kure(q * w * .465f, yf, z - .13f, .05f, .05f, .07f, 0xf09a20, new Ay { s = 6, t = 4, yum = true });
                y.Isik(.55f, .012f); if (tip == "kamyonet") y.Kutu(x, .8f, -b - .01f, .2f, .14f, .04f, 0xe01f1f); else y.At(x, yf, -z, V(0, Mathf.PI - q * .22f, 0), () => { y.Pul(0, 0, .004f, .13f, .075f, .022f, 0xe01f1f, 10); y.Pul(0, 0, .024f, .05f, .03f, .01f, 0xf7d9c0, 8); }); y.Isik(0, 0); y.parlak = 0;
                foreach (float t in new[] { A.on, A.arka }) Kemer(y, q * (a + .004f), t);
            }
            if (tip == "taksi") { y.Isik(.7f, .012f); y.At(0, 1.46f, -.24f, () => y.Kabuk(10, 4, false, true, H(-.08f, .24f, .08f, 0xfff3b0), H(.05f, .22f, .07f, 0xfff3b0), H(.075f, .16f, .05f, 0xfff3b0))); y.Isik(0, 0); for (int i = 0; i < 11; i++) foreach (int q in IKI) y.Kutu(q * (a + .003f), .685f + (i % 2) * .055f, -1.3f + i * .26f, .012f, .055f, .13f, s); }
            if (tip == "zabita") { y.parlak = .4f; govde.Bant(y, 20, .63f, .76f, .008f, 0x25406f); y.Isik(.9f, 0); foreach (int q in IKI) y.Kure(.19f * q, 1.45f, -.24f, .17f, .07f, .1f, 0x2f6bff, new Ay { s = 9, t = 5, yum = true }); y.Isik(0, 0); }
            y.parlak = 0;
        }
        public static void ArabaTeker(Yapi y, float x, float z)
        {
            int q = x > 0 ? 1 : -1; y.Simit(x, .31f, z, .222f, .088f, .112f, 16, 6, 0x1b1b1f, V(0, 0, Mathf.PI / 2)); y.At(x + q * .06f, .31f, z, V(0, q * Mathf.PI / 2, 0), () => { y.parlak = .55f; y.Pul(0, 0, 0, .165f, .165f, .045f, 0xc3c8ce, 12); for (int i = 0; i < 5; i++) { float a = i * 1.2566f; y.Pul(Mathf.Sin(a) * .1f, Mathf.Cos(a) * .1f, .024f, .03f, .03f, .003f, 0x2a2c31, 6); } y.Pul(0, 0, .044f, .035f, .035f, .012f, 0xe4e7ea, 7); y.parlak = 0; });
        }
        static readonly Dictionary<(string, int), Mesh> arabalar = new Dictionary<(string, int), Mesh>();
        /// Kemikler: 0 gövde, 1–4 tekerler (ön sağ, ön sol, arka sağ, arka sol).
        public static Mesh ArabaAg(string tip, int renk)
        {
            if (arabalar.TryGetValue((tip, renk), out var g)) return g; var A = Olculer[tip]; var y = new Yapi { kemik = 0 }; ArabaGovde(y, tip, renk);
            for (int i = 0; i < 4; i++) { y.kemik = 1 + i; ArabaTeker(y, (i % 2 == 0 ? 1 : -1) * (A.w / 2 - .1f), i < 2 ? A.on : A.arka); }
            return arabalar[(tip, renk)] = y.Ag("Araba", .6f);
        }
        public static void ArabaKemik(Matrix4x4[] m, string tip, float don, float aci, float yunus, float yatis)
        {
            var A = Olculer[tip]; m[0] = Matrix4x4.TRS(V(0, Mathf.Abs(yunus) * .2f, 0), Quaternion.Euler(yunus * Mathf.Rad2Deg, 0, yatis * Mathf.Rad2Deg), Vector3.one); float a = aci * Mathf.Rad2Deg % 360;
            for (int i = 0; i < 4; i++) { var o = V((i % 2 == 0 ? 1 : -1) * (A.w / 2 - .1f), .31f, i < 2 ? A.on : A.arka); m[1 + i] = Matrix4x4.TRS(o, Quaternion.Euler(0, i < 2 ? don * Mathf.Rad2Deg : 0, 0) * Quaternion.AngleAxis(a, Vector3.right), Vector3.one) * Matrix4x4.Translate(-o); }
        }

        // ---- Hayvanlar. Kedi kemikleri: 0 gövde, 1–4 bacaklar, 5 kafa, 6 kuyruk
        public static Mesh Kedi(Rk r, bool tasma = true)
        {
            var y = new Yapi { kemik = 0 }; Rk k = r * .7f; y.Kure(0, .235f, -.01f, .076f, .088f, .215f, r, new Ay { s = 9, t = 7, yum = true, alt = r * 1.25f }); foreach (float z in new[] { -.1f, .0f, .1f }) y.Kure(0, .262f, z, .068f, .068f, .022f, k, new Ay { s = 8, t = 4, yum = true }); if (tasma) y.Kutu(0, .29f, .2f, .1f, .03f, .06f, 0xc8202a);
            for (int i = 0; i < 4; i++) { y.kemik = 1 + i; y.Kutu(.05f * (i % 2 == 0 ? 1 : -1), .08f, i < 2 ? .13f : -.14f, .045f, .17f, .05f, r, new Ay { alt = k }); }
            y.kemik = 5; y.Kure(0, .36f, .24f, .1f, .09f, .088f, r, new Ay { s = 10, t = 7, yum = true }); foreach (int q in IKI) { y.Kutu(.055f * q, .46f, .24f, .05f, .08f, .03f, k, new Ay { tx = .1f }); y.Isik(.12f, .012f); y.Kutu(.04f * q, .37f, .325f, .025f, .03f, .01f, 0xc6e04a); y.Isik(0, 0); } y.Kutu(0, .335f, .335f, .025f, .02f, .02f, 0xc96a6a);
            y.kemik = 6; y.Boru(0, .28f, -.18f, 0, .5f, -.32f, .024f, k); y.Boru(0, .5f, -.32f, .03f, .6f, -.26f, .022f, k); return y.Ag("Kedi", .4f);
        }
        static readonly Vector3 KUY = new Vector3(0, .28f, -.18f), KAF = new Vector3(0, .32f, .18f);
        public static void KediKemik(Matrix4x4[] m, float faz, float hiz, bool otur, float bak)
        {
            m[0] = otur ? Matrix4x4.TRS(V(0, .03f, 0), Quaternion.Euler(-28, 0, 0), Vector3.one) : Matrix4x4.Translate(V(0, Mathf.Abs(Mathf.Sin(faz)) * .02f * hiz, 0));
            for (int i = 0; i < 4; i++) { var o = V(.05f * (i % 2 == 0 ? 1 : -1), .17f, i < 2 ? .13f : -.14f); float a = otur ? (i < 2 ? 22 : -60) : Mathf.Sin(faz + (i == 0 || i == 3 ? 0 : Mathf.PI)) * 38 * Mathf.Min(1, hiz); m[1 + i] = m[0] * Matrix4x4.TRS(o, Quaternion.Euler(a, 0, 0), Vector3.one) * Matrix4x4.Translate(-o); }
            m[5] = m[0] * Matrix4x4.TRS(KAF, Quaternion.Euler(otur ? 26 : 0, bak * 40, 0), Vector3.one) * Matrix4x4.Translate(-KAF); m[6] = m[0] * Matrix4x4.TRS(KUY, Quaternion.Euler(otur ? 30 : 0, Mathf.Sin(faz * .6f) * 24, 0), Vector3.one) * Matrix4x4.Translate(-KUY);
        }
        /// Güvercin kemikleri: 0 gövde, 1 sağ kanat, 2 sol kanat, 3 baş
        public static Mesh Guvercin(Rk r)
        {
            var y = new Yapi { kemik = 0 }; y.Kure(0, .1f, 0, .07f, .07f, .13f, r, new Ay { s = 8, t = 5, yum = true }); y.Kutu(0, .11f, -.17f, .07f, .015f, .12f, r * .8f); foreach (int q in IKI) y.Kutu(.025f * q, .02f, .02f, .01f, .05f, .01f, 0xc9603a);
            y.kemik = 3; y.Kure(0, .175f, .11f, .042f, .042f, .045f, Rk.Karis(r, 0x2f6a5a, .55f), new Ay { s = 6, t = 4 }); y.Kutu(0, .17f, .165f, .015f, .015f, .04f, 0xe0a040);
            foreach (int q in IKI) { y.kemik = q > 0 ? 1 : 2; y.Kutu(q * .15f, .11f, 0, .2f, .012f, .12f, r); y.Kutu(q * .28f, .11f, -.02f, .1f, .01f, .08f, r * .6f); } return y.Ag("Guvercin", .4f);
        }
        public static void KusKemik(Matrix4x4[] m, float cirp, bool yerde, float gaga)
        {
            m[0] = Matrix4x4.identity; for (int i = 0; i < 2; i++) { int q = i == 0 ? 1 : -1; var o = V(q * .05f, .11f, 0); m[1 + i] = yerde ? Matrix4x4.TRS(V(q * -.05f, .01f, -.02f), Quaternion.Euler(0, q * 78, q * -8), new Vector3(.62f, 1, 1)) : Matrix4x4.TRS(o, Quaternion.Euler(0, 0, q * cirp), Vector3.one) * Matrix4x4.Translate(-o); }
            var b = V(0, .14f, .06f); m[3] = Matrix4x4.TRS(b, Quaternion.Euler(gaga, 0, 0), Vector3.one) * Matrix4x4.Translate(-b);
        }
        /// Çay tepsisi: kemik 0 tepsi, 1–6 bardaklar.
        public static Mesh Tepsi()
        {
            var y = new Yapi { kemik = 0 }; y.parlak = .7f; y.Silindir(0, 0, 0, .2f, .23f, .025f, 14, 0xcfd4d9, new Ay { ust = 0xe6eaee }); y.Boru(.2f, .01f, 0, 0, .36f, 0, .008f, 0xb8bdc3, 4); y.Boru(-.2f, .01f, 0, 0, .36f, 0, .008f, 0xb8bdc3, 4); y.Silindir(0, .38f, 0, .03f, .03f, .015f, 8, 0xb8bdc3, new Ay { don = V(1.57f, 0, 0) });
            for (int i = 0; i < 6; i++) { y.kemik = 1 + i; float x = Mathf.Sin(i * 1.047f) * .125f, z = Mathf.Cos(i * 1.047f) * .125f; y.parlak = .3f; y.Silindir(x, .018f, z, .045f, .05f, .01f, 9, 0xc8202a); y.parlak = .8f; y.Silindir(x, .048f, z, .022f, .018f, .05f, 8, 0xa8320c); y.Silindir(x, .088f, z, .018f, .028f, .035f, 8, 0xd8501a, new Ay { ust = 0xe88a3a }); }
            return y.Ag("Tepsi", .3f);
        }
    }
}
