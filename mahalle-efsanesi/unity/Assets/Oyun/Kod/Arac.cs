using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// Motorun takılı parçaları (0 = fabrika). hiz, egzoz 0–3; neon rengi; boya.
    public struct MotorMod { public int hiz, egzoz, fren, lastik; public Rk? neon; public bool karanlik; }

    /// Motor, araba, kedi, güvercin ve küçük eşya modelleri. Hepsi kodla çizilir, gerçek marka yok. +z ileri.
    public static class Arac
    {
        public const float TEKR = .29f, ON_Z = .62f, ARKA_Z = -.6f;
        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);
        static readonly Vector3 GIDON = new Vector3(0, .8f, .42f), ON_TEKER = new Vector3(0, .29f, .62f), ARKA_TEKER = new Vector3(0, .29f, -.6f);

        static void Teker(Yapi y, Vector3 o)
        {
            const int s = 14; y.At(o.x, o.y, o.z, V(0, 0, Mathf.PI / 2), () =>
            {
                y.Silindir(0, 0, 0, TEKR, TEKR, .1f, s, 0x1a1a1c, new Ay { acik = true }); y.Silindir(0, .05f, 0, TEKR, TEKR * .74f, .012f, s, 0x26262a, new Ay { acik = true }); y.Silindir(0, -.05f, 0, TEKR * .74f, TEKR, .012f, s, 0x26262a, new Ay { acik = true });
                y.parlak = .5f; y.Silindir(0, 0, 0, .055f, .055f, .13f, 6, 0x8d9299); y.Silindir(0, .035f, 0, .12f, .12f, .008f, 10, 0xb9bec4); y.parlak = 0;
            });
            y.parlak = .5f; for (int i = 0; i < 6; i++) { float a = i * Mathf.PI / 3; y.Kutu(o.x, o.y + Mathf.Sin(a) * .13f, o.z + Mathf.Cos(a) * .13f, .03f, .026f, .2f, 0xb9bec4, new Ay { don = V(-a, 0, 0) }); }
            y.parlak = 0;
        }
        static void Govde(Yapi y, Rk r, MotorMod mod)
        {
            Rk k = r * .7f, m = 0x9aa0a8, s = 0x1f1f23; float P = .55f;
            y.parlak = .35f; y.Kutu(0, .4f, -.02f, .2f, .22f, .3f, 0x5b6068); for (int i = 0; i < 4; i++) y.Kutu(0, .32f + i * .055f, .03f, .25f, .018f, .28f, m); y.Silindir(.12f, .38f, -.05f, .085f, .085f, .05f, 9, m, new Ay { don = V(0, 0, 1.57f) }); y.Silindir(-.12f, .38f, -.05f, .075f, .075f, .05f, 9, 0xc9ced4, new Ay { don = V(0, 0, 1.57f) });
            y.parlak = .1f; y.Boru(0, .78f, .42f, 0, .5f, .05f, .035f, s); y.Boru(.07f, .62f, -.5f, .05f, .72f, .3f, .02f, s); y.Boru(-.07f, .62f, -.5f, -.05f, .72f, .3f, .02f, s); y.Boru(0, .3f, .1f, 0, .72f, .4f, .028f, s);
            y.parlak = .5f; y.Boru(.09f, .29f, -.6f, .07f, .4f, -.1f, .024f, m); y.Boru(-.09f, .29f, -.6f, -.07f, .4f, -.1f, .024f, m); y.Boru(.11f, .3f, -.62f, .09f, .66f, -.5f, .028f, 0xd9b23c, 7); y.Boru(-.11f, .3f, -.62f, -.09f, .66f, -.5f, .028f, 0xd9b23c, 7);
            // depo, sele, yan kapaklar
            y.parlak = P; y.Kutu(0, .75f, .2f, .25f, .2f, .42f, r, new Ay { tx = .68f, tz = .78f, alt = k }); y.Kutu(0, .75f, .205f, .257f, .05f, .34f, 0xf3ead6, new Ay { tx = .92f }); y.Kutu(0, .86f, .24f, .08f, .02f, .08f, 0xe4e7ea);
            y.parlak = .08f; y.Kutu(0, .765f, -.27f, .25f, .1f, .62f, 0x2a211d, new Ay { tx = .85f, tz = .97f }); y.Kutu(0, .825f, -.52f, .2f, .05f, .12f, 0x2a211d, new Ay { tx = .8f }); for (int i = 0; i < 4; i++) y.Kutu(0, .8f, -.08f - i * .11f, .215f, .035f, .012f, 0x4a3b33);
            foreach (int q in new[] { 1, -1 }) { y.parlak = P; y.Kutu(.105f * q, .62f, -.3f, .045f, .17f, .36f, r, new Ay { tz = .8f, oz = -.03f, alt = k }); y.Kutu(.13f * q, .64f, -.28f, .012f, .05f, .2f, 0xf3ead6); y.parlak = .2f; y.Kutu(.17f * q, .29f, .06f, .12f, .025f, .06f, 0x33363c); y.Boru(.13f * q, .72f, -.62f, .13f * q, .72f, -.42f, .014f, m); }
            // arka çamurluk, stop, plaka
            y.parlak = P; y.Kutu(0, .63f, -.72f, .15f, .025f, .4f, r, new Ay { don = V(-.35f, 0, 0) }); y.parlak = 0; y.Isik(.55f, .012f); y.Kutu(0, .7f, -.88f, .12f, .07f, .04f, 0xe02020); y.Isik(0, 0); y.Kutu(0, .57f, -.9f, .2f, .11f, .015f, 0xf4f4f0); y.Kutu(-.075f, .57f, -.909f, .03f, .11f, .004f, 0x2450a8);
            int eg = mod.egzoz; y.parlak = .6f; y.Boru(.13f, .33f, .12f, .16f, .27f, -.2f, .026f, m, 6); y.Boru(.16f, .27f, -.2f, .18f, .34f + eg * .05f, -.78f - eg * .05f, .036f + eg * .01f, eg > 0 ? 0xd3d8de : 0x8b9097, 8); if (eg > 1) y.Boru(-.16f, .27f, -.2f, -.18f, .44f, -.88f, .052f, 0xd3d8de, 8);
            if (mod.hiz > 1) { y.parlak = .9f; y.Kutu(0, .95f, .47f, .28f, .24f, .03f, 0xbfe0ea, new Ay { tx = .6f, don = V(-.5f, 0, 0) }); }
            if (mod.hiz > 2) { y.parlak = P; foreach (int q in new[] { 1, -1 }) y.Kutu(.14f * q, .5f, .2f, .03f, .28f, .4f, r, new Ay { tz = .6f, alt = k }); }
            y.parlak = 0; if (mod.neon.HasValue) { y.Isik(1, 0); foreach (int q in new[] { 1, -1 }) y.Boru(.12f * q, .22f, -.3f, .12f * q, .22f, .25f, .018f, mod.neon.Value, 4); y.Isik(0, 0); }
        }
        static void On(Yapi y, Rk r, Vector3 o)
        {
            Rk m = 0xaeb3ba, s = 0x1f1f23; y.At(o.x, o.y, o.z, () =>
            {
                y.parlak = .5f; y.Boru(.075f, .02f, 0, .075f, -.51f, .2f, .026f, m, 6); y.Boru(-.075f, .02f, 0, -.075f, -.51f, .2f, .026f, m, 6); y.Kutu(0, .04f, 0, .2f, .03f, .06f, 0x33363c);
                y.Boru(.34f, .2f, -.14f, .08f, .12f, 0, .016f, m); y.Boru(-.34f, .2f, -.14f, -.08f, .12f, 0, .016f, m); y.parlak = .05f; y.Boru(.44f, .2f, -.17f, .33f, .2f, -.14f, .025f, s, 6); y.Boru(-.44f, .2f, -.17f, -.33f, .2f, -.14f, .025f, s, 6);
                y.parlak = .4f; y.Silindir(0, .02f, .13f, .1f, .085f, .11f, 10, 0xe8e3d4, new Ay { don = V(1.57f, 0, 0) }); y.parlak = .3f; y.Isik(.8f, .012f); y.Silindir(0, .02f, .19f, .082f, .082f, .02f, 10, 0xfff6cf, new Ay { don = V(1.57f, 0, 0) }); y.Isik(0, 0); y.Silindir(.0f, .15f, 0, .05f, .05f, .04f, 9, 0x26262a, new Ay { don = V(1.1f, 0, 0) });
                y.parlak = .7f; foreach (int q in new[] { 1, -1 }) { y.Boru(.26f * q, .18f, -.1f, .3f * q, .36f, -.06f, .009f, m, 4); y.Kutu(.31f * q, .39f, -.055f, .1f, .065f, .02f, 0x22262c); y.Isik(.5f, .012f); y.Kutu(.19f * q, .02f, .1f, .05f, .04f, .04f, 0xf09a20); y.Isik(0, 0); }
                y.parlak = .55f; y.Kutu(0, -.2f, .2f, .13f, .02f, .36f, r, new Ay { don = V(.22f, 0, 0), tx = .9f }); y.parlak = 0;
            });
        }
        /// Kemikler: 0 gövde, 1 gidon, 2 ön teker, 3 arka teker.
        public static Mesh MotorAg(Rk r, MotorMod mod)
        {
            var y = new Yapi { kemik = 0 }; Govde(y, r, mod); y.kemik = 1; On(y, r, GIDON); y.kemik = 2; Teker(y, ON_TEKER); y.kemik = 3; Teker(y, ARKA_TEKER); return y.Ag("Motor", .8f);
        }
        public static void MotorKemik(Matrix4x4[] m, Quaternion govde, float don, float tekerAci, float yay = 0)
        {
            var g = Matrix4x4.TRS(new Vector3(0, yay, 0), govde, Vector3.one); m[0] = g;
            var e = Matrix4x4.TRS(GIDON, Quaternion.AngleAxis(don * Mathf.Rad2Deg, new Vector3(0, .93f, -.36f)), Vector3.one) * Matrix4x4.Translate(-GIDON); m[1] = g * e; float a = tekerAci * Mathf.Rad2Deg % 360;
            m[2] = m[1] * Matrix4x4.TRS(ON_TEKER, Quaternion.AngleAxis(a, Vector3.right), Vector3.one) * Matrix4x4.Translate(-ON_TEKER);
            m[3] = g * Matrix4x4.TRS(ARKA_TEKER, Quaternion.AngleAxis(a, Vector3.right), Vector3.one) * Matrix4x4.Translate(-ARKA_TEKER);
        }
        /// Park hâlinde, dünyaya kaynaşık motor.
        public static void MotorSabit(Yapi y, float x, float h, float z, float a, Rk r) => y.At(x, h, z, V(0, a, .12f), () => { Govde(y, r, default); y.At(GIDON.x, GIDON.y, GIDON.z, -.35f, () => On(y, r, Vector3.zero)); foreach (float d in new[] { ON_Z, ARKA_Z }) { y.Silindir(0, TEKR, d, TEKR, TEKR, .09f, 11, 0x1a1a1c, new Ay { don = V(0, 0, 1.57f) }); y.Silindir(0, TEKR, d, .17f, .17f, .1f, 8, 0xa9aeb5, new Ay { don = V(0, 0, 1.57f) }); } });

        // ---- Arabalar
        public struct Olcu { public float w, l, on, arka; public Olcu(float w, float l, float o, float a) { this.w = w; this.l = l; on = o; arka = a; } }
        public static readonly Dictionary<string, Olcu> Olculer = new Dictionary<string, Olcu> { { "sedan", new Olcu(1.66f, 4.1f, 1.28f, -1.2f) }, { "hb", new Olcu(1.6f, 3.5f, 1.12f, -1.08f) }, { "kamyonet", new Olcu(1.75f, 4.5f, 1.45f, -1.35f) }, { "dolmus", new Olcu(1.95f, 5.4f, 1.75f, -1.6f) }, { "taksi", new Olcu(1.66f, 4.1f, 1.28f, -1.2f) }, { "zabita", new Olcu(1.7f, 4.1f, 1.28f, -1.2f) } };
        static readonly int[] IKI = { 1, -1 };
        public static void ArabaGovde(Yapi y, string tip, Rk r)
        {
            var A = Olculer[tip]; float w = A.w, l = A.l; Rk cam = 0x2b3d48, k = r * .68f, kr = 0xc6cace, s = 0x1c1c20; float B = .5f, CM = .85f; Rk krem = 0xf2ead8;
            if (tip == "dolmus")
            {
                y.parlak = B; y.Kutu(0, .82f, 0, w, .85f, l, r, new Ay { alt = k, tz = .98f }); y.parlak = CM; y.Kutu(0, 1.6f, -.1f, w * .97f, .75f, l * .92f, cam, new Ay { tx = .93f, tz = .93f }); y.parlak = B; y.Kutu(0, 2.02f, -.12f, w * .92f, .12f, l * .87f, krem);
                foreach (float z in new[] { -2f, -1.1f, -.2f, .75f }) foreach (int q in IKI) y.Kutu(q * w * .47f, 1.6f, z, .06f, .76f, .12f, r, new Ay { don = V(0, 0, q * .06f) });
                y.Kutu(0, 1f, 0, w + .02f, .1f, l * .96f, krem); y.parlak = 0; y.Isik(.6f, .012f); y.Kutu(0, 2.16f, 1.7f, .9f, .2f, .12f, 0xf7d23b); y.Isik(0, 0);
            }
            else if (tip == "kamyonet")
            {
                y.parlak = B; y.Kutu(0, .68f, 1.25f, w, .62f, 1.9f, r, new Ay { alt = k, tz = .96f }); y.parlak = CM; y.Kutu(0, 1.24f, .98f, w * .94f, .56f, 1.2f, cam, new Ay { tx = .88f, tz = .72f, oz = -.1f }); y.parlak = B; y.Kutu(0, 1.54f, .86f, w * .84f, .07f, .9f, r); y.parlak = 0; y.Kutu(0, .62f, -1, w, .16f, 2.5f, 0x5b4a38);
                foreach (int q in IKI) y.Kutu(q * w * .48f, .9f, -1, .06f, .42f, 2.5f, r); y.Kutu(0, .9f, -2.22f, w, .42f, .06f, r); y.Kutu(-.3f, .92f, -.6f, .7f, .45f, .6f, 0xb98a4a); y.Kutu(.35f, .9f, -1.4f, .7f, .4f, .8f, 0x7d9b52); y.Kutu(-.35f, .95f, -1.6f, .55f, .5f, .5f, 0xc8702c);
            }
            else
            {
                bool hb = tip == "hb"; y.parlak = B; y.Kutu(0, .62f, 0, w, .5f, l, r, new Ay { alt = k, tz = .95f, tx = .97f }); y.parlak = 0; y.Kutu(0, .4f, 0, w * .98f, .14f, l * .97f, s);
                y.parlak = CM; y.Kutu(0, 1.1f, hb ? -.32f : -.18f, w * .92f, .5f, l * (hb ? .62f : .52f), cam, new Ay { tx = .84f, tz = hb ? .74f : .68f, oz = hb ? -.1f : -.05f }); y.parlak = B; y.Kutu(0, 1.37f, hb ? -.42f : -.23f, w * .79f, .06f, l * (hb ? .47f : .37f), r);
                foreach (int q in IKI) { y.Kutu(q * w * .43f, 1.1f, -.2f, .05f, .5f, .09f, r, new Ay { don = V(0, 0, q * .14f) }); y.Kutu(q * w * .5f, .72f, -.05f, .02f, .035f, l * .8f, kr); y.Kutu(q * w * .53f, 1, .62f, .12f, .1f, .06f, s); y.Kutu(q * w * .487f, .8f, -.05f, .02f, .03f, .14f, kr); y.Kutu(q * w * .487f, .8f, .6f, .02f, .03f, .14f, kr); }
            }
            y.parlak = .5f; y.Kutu(0, .47f, l / 2, w * .98f, .14f, .1f, kr); y.Kutu(0, .47f, -l / 2, w * .98f, .14f, .1f, kr); y.parlak = 0; y.Kutu(0, .68f, l / 2 - .02f, w * .5f, .16f, .05f, s); y.Kutu(0, .55f, l / 2 + .045f, .42f, .1f, .02f, 0xf4f4f0); y.Kutu(0, .55f, -l / 2 - .045f, .42f, .1f, .02f, 0xf4f4f0);
            foreach (int q in IKI) { y.Isik(.9f, .012f); y.Kutu(q * w * .36f, .68f, l / 2 + .01f, .26f, .15f, .04f, 0xfff0c0); y.Isik(.55f, .012f); y.Kutu(q * w * .38f, .68f, -l / 2 - .01f, .22f, .14f, .04f, 0xe01f1f); y.Isik(0, 0); y.Kutu(q * w * .47f, .68f, l / 2 - .03f, .06f, .12f, .06f, 0xf09a20); }
            if (tip == "taksi") { y.Isik(.7f, .012f); y.Kutu(0, 1.48f, -.2f, .5f, .16f, .16f, 0xfff3b0); y.Isik(0, 0); for (int i = 0; i < 10; i++) foreach (int q in IKI) y.Kutu(q * (w * .5f + .002f), .84f + (i % 2) * .06f, -1.3f + i * .27f, .02f, .06f, .135f, s); }
            if (tip == "zabita") { y.parlak = .4f; y.Kutu(0, .74f, 0, w + .012f, .2f, l * .8f, 0x25406f); y.Isik(.9f, 0); y.Kutu(.2f, 1.46f, -.2f, .34f, .11f, .18f, 0x2f6bff); y.Kutu(-.2f, 1.46f, -.2f, .34f, .11f, .18f, 0x2f6bff); y.Isik(0, 0); }
            y.parlak = 0;
        }
        static void ArabaTeker(Yapi y, float x, float z) { y.Silindir(x, .31f, z, .31f, .31f, .22f, 12, 0x18181b, new Ay { don = V(0, 0, 1.57f) }); y.parlak = .5f; y.Silindir(x, .31f, z, .18f, .18f, .24f, 8, 0xb9bec4, new Ay { don = V(0, 0, 1.57f) }); for (int i = 0; i < 3; i++) y.Kutu(x, .31f, z, .245f, .3f, .035f, 0x6a6f76, new Ay { don = V(i * 1.047f, 0, 0) }); y.parlak = 0; }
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
            var y = new Yapi { kemik = 0 }; Rk k = r * .7f; y.Kutu(0, .24f, 0, .15f, .16f, .4f, r, new Ay { tx = .8f }); foreach (float z in new[] { -.1f, .02f, .12f }) y.Kutu(0, .3f, z, .135f, .05f, .035f, k); if (tasma) y.Kutu(0, .29f, .2f, .1f, .03f, .06f, 0xc8202a);
            for (int i = 0; i < 4; i++) { y.kemik = 1 + i; y.Kutu(.05f * (i % 2 == 0 ? 1 : -1), .08f, i < 2 ? .13f : -.14f, .045f, .17f, .05f, r, new Ay { alt = k }); }
            y.kemik = 5; y.Kure(0, .36f, .24f, .1f, .095f, .09f, r, new Ay { s = 8, t = 5 }); foreach (int q in IKI) { y.Kutu(.055f * q, .46f, .24f, .05f, .08f, .03f, k, new Ay { tx = .1f }); y.Isik(.12f, .012f); y.Kutu(.04f * q, .37f, .325f, .025f, .03f, .01f, 0xc6e04a); y.Isik(0, 0); } y.Kutu(0, .335f, .335f, .025f, .02f, .02f, 0xc96a6a);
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
            var y = new Yapi { kemik = 0 }; y.Kure(0, .1f, 0, .07f, .07f, .13f, r, new Ay { s = 7, t = 4 }); y.Kutu(0, .11f, -.17f, .07f, .015f, .12f, r * .8f); foreach (int q in IKI) y.Kutu(.025f * q, .02f, .02f, .01f, .05f, .01f, 0xc9603a);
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
