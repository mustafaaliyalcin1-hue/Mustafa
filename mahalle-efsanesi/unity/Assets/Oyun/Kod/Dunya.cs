using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Kavaklıdere'nin durağan dünyası: arazi, yollar, binalar, lambalar. Bölge bölge birleştirilir.
    public static partial class Dunya
    {
        static readonly Rk[] KIREMIT = { 0xb4553a, 0xa84c33, 0xc0633f, 0x9c4a36 }, DUVAR = { 0xf3e2bd, 0xefbd9b, 0xe9a08a, 0xa9d0bd, 0xb4d3e6, 0xf6d68c, 0xe0a07a, 0xa7c4e0, 0xf0c7c0, 0xd6c6e2, 0xf4ecd8, 0xc4d69c };
        static readonly Rk[] CAMASIR = { 0xf4f1ea, 0xc8303f, 0x3f7fae, 0xe8b93a, 0x7fae6a, 0xe89ab0 };
        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);
        static readonly Dictionary<int, Yapi> parca = new Dictionary<int, Yapi>();
        public static Yapi Y(float x, float z)
        {
            int k = Mathf.FloorToInt((x + 330) / 60) + 50 * Mathf.FloorToInt((z + 330) / 60);
            if (!parca.TryGetValue(k, out var y)) parca[k] = y = new Yapi { lamba = Lamba }; return y;
        }
        // Oyunun kullandığı yerler
        public static Vector3 ates, semaver, kumes; public static readonly List<Vector2> agaclar = new List<Vector2>();

        // ---- Lambalar: önce yerleri belli olur; ışıkları köşelere işlenir
        public struct LambaV { public Vector3 yer; public float h; }
        public static readonly List<LambaV> lambalar = new List<LambaV>(); static readonly Dictionary<int, List<Vector3>> lIzg = new Dictionary<int, List<Vector3>>();
        const float LG = 14;
        static void LambaKaydet(float x, float y, float z, float h)
        {
            var p = V(x, y, z); lambalar.Add(new LambaV { yer = p, h = h }); int a = Mathf.FloorToInt(x / LG), b = Mathf.FloorToInt(z / LG);
            for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { int k = a + i + 1000 * (b + j); if (!lIzg.TryGetValue(k, out var l)) lIzg[k] = l = new List<Vector3>(); l.Add(p); }
        }
        static float Lamba(Vector3 p, Vector3 n)
        {
            if (!lIzg.TryGetValue(Mathf.FloorToInt(p.x / LG) + 1000 * Mathf.FloorToInt(p.z / LG), out var l)) return 0; float t = 0;
            for (int i = 0; i < l.Count; i++) { var d = l[i] - p; float r2 = d.sqrMagnitude; if (r2 > 196) continue; float r = Mathf.Sqrt(r2), nl = Vector3.Dot(n, d) / (r + .01f) * .88f + .12f; if (nl <= 0) continue; float c = 1 - r2 / 196; t += 3.7f * nl * c * c / (1 + r2 * .042f); }
            return Mathf.Min(2, t);
        }
        public static float LambaNokta(Vector3 p) => Lamba(p + V(0, 1, 0), Vector3.up) * .9f;

        // ---- Şeritler: yol, kaldırım, çizgi
        static Vector3 Yz(float x, float z, float dy) => V(x, Yuk(x, z) + dy, z);
        static int sd;   // Serit'in deseni
        public static void Serit(float x0, float x1, float z0, float z1, float dy, System.Func<float, float, Rk> k, float adx = 2.6f, float adz = 2.7f)
        {
            int n = Mathf.Max(1, Mathf.CeilToInt((x1 - x0) / adx - .01f)), m = Mathf.Max(1, Mathf.CeilToInt((z1 - z0) / adz - .01f));
            for (int i = 0; i < n; i++) for (int q = 0; q < m; q++)
                { float a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, c = z0 + (z1 - z0) * q / m, d = z0 + (z1 - z0) * (q + 1) / m; var y = Y(a, c); y.desen = sd; y.Dort(Yz(a, d, dy), Yz(b, d, dy), Yz(b, c, dy), Yz(a, c, dy), k((a + b) / 2, (c + d) / 2)); y.desen = 0; }
        }
        static void Serit(float x0, float x1, float z0, float z1, float dy, Rk k, float adx = 3, float adz = 4) => Serit(x0, x1, z0, z1, dy, (x, z) => k, adx, adz);
        static readonly Rk ASF = 0x54555b, KL1 = 0xbdb5a6, KL2 = 0xb1a999;
        static Rk Asfalt(float x, float z) => ASF * (.93f + .07f * Mathf.Sin(x * .7f + z * 1.3f) + .05f * Mathf.Sin(x * .19f - z * .27f));
        static Rk Kaldirim(float x, float z) => ((Mathf.RoundToInt(x / 2.6f) + Mathf.RoundToInt(z / 2.6f)) & 1) != 0 ? KL1 : KL2;
        /// Dikey bordür; (x0,z0)→(x1,z1) yönünün SAĞ yanına bakar.
        static void Bordur(float x0, float z0, float x1, float z1, float alt = .02f, float ust = .18f, bool boya = true)
        {
            float L = Hip(x1 - x0, z1 - z0); int n = Mathf.Max(1, Mathf.CeilToInt(L / 2.6f));
            for (int i = 0; i < n; i++)
            {
                float ax = x0 + (x1 - x0) * i / n, az = z0 + (z1 - z0) * i / n, bx = x0 + (x1 - x0) * (i + 1) / n, bz = z0 + (z1 - z0) * (i + 1) / n; Rk k = !boya ? (Rk)0x98907f : i % 2 == 1 ? (Rk)0xd8d2c5 : (Rk)0x8a8780;
                Y((ax + bx) / 2, (az + bz) / 2).Dort(Yz(bx, bz, alt), Yz(ax, az, alt), Yz(ax, az, ust), Yz(bx, bz, ust), k * .85f, k);
            }
        }

        // ---- Ağaçlar ve küçük eşya
        static readonly Rk[] YAPRAK = { 0x5d8a43, 0x6c9647, 0x4f7d45, 0x7e9a3f };
        public static void Agac(float x, float z, float b, int tip, Zar r, bool carp = true)
        {
            float h = Zemin(x, z), t = r.F() * 6; var y = Y(x, z);
            y.At(x, h, z, t, () =>
            {
                if (tip == 1) { y.Silindir(0, .5f * b, 0, .16f * b, .13f * b, 1.2f * b, 6, 0x6b4d35); y.salin = .12f; y.Kure(0, 3.4f * b, 0, .85f * b, 3 * b, .85f * b, 0x3f6b42, new Ay { s = 7, t = 6, alt = 0x254a32 }); }
                else if (tip == 2)
                {
                    y.Boru(0, 0, 0, .35f * b, 3.6f * b, 0, .16f * b, 0x8a6a48, 6); y.salin = .3f;
                    for (int i = 0; i < 9; i++) { float a = i * .698f; y.At(.35f * b, 3.65f * b, 0, a, () => { y.Kutu(0, .12f * b, .55f * b, .3f * b, .04f, 1.1f * b, 0x5c8a3f, new Ay { don = V(-.15f, 0, 0) }); y.Kutu(0, -.08f * b, 1.35f * b, .22f * b, .04f, .8f * b, 0x4a7a37, new Ay { don = V(.6f, 0, 0) }); }); }
                    for (int i = 0; i < 3; i++) y.Kure(.35f * b + Mathf.Sin(i * 2.1f) * .16f, 3.45f * b, Mathf.Cos(i * 2.1f) * .16f, .11f, .12f, .11f, 0x6b4a2b, new Ay { s = 5, t = 3 });
                }
                else
                {
                    Rk g = YAPRAK[r.N(4)]; y.Silindir(0, 1.05f * b, 0, .2f * b, .13f * b, 2.3f * b, 6, 0x6e4f38, new Ay { alt = 0x553b29 }); y.Boru(0, 1.8f * b, 0, .6f * b, 2.7f * b, .1f, .07f * b, 0x6e4f38); y.salin = .2f;
                    y.Kure(0, 3.2f * b, 0, 1.35f * b, 1.15f * b, 1.35f * b, g, new Ay { s = 8, t = 5, alt = g * .5f }); y.Kure(.8f * b, 2.8f * b, .3f * b, .85f * b, .75f * b, .85f * b, g * 1.1f, new Ay { s = 7, t = 4, alt = g * .5f }); y.Kure(-.7f * b, 2.9f * b, -.45f * b, .9f * b, .8f * b, .9f * b, g * .92f, new Ay { s = 7, t = 4, alt = g * .46f }); y.Kure(.1f * b, 3.9f * b, -.2f * b, .8f * b, .6f * b, .8f * b, g * 1.2f, new Ay { s = 7, t = 4, alt = g * .8f });
                }
                y.salin = 0;
            });
            if (carp) DaireEkle(x, z, .28f * b, h + 3); agaclar.Add(new Vector2(x, z));
        }
        static void Calilik(float x, float z, Zar r) { Rk g = r.Sec<Rk>(0x567d40, 0x668a45, 0x4a7340); var y = Y(x, z); y.salin = .06f; y.Kure(x, Yuk(x, z) + .35f, z, .7f + r.F() * .4f, .6f, .6f + r.F() * .4f, g, new Ay { s = 7, t = 4, alt = g * .5f }); y.salin = 0; }
        static void Saksi(Yapi y, float x, float h, float z, float b, Rk cicek) { y.Silindir(x, h + .2f * b, z, .16f * b, .22f * b, .4f * b, 8, 0xb4553a, new Ay { alt = 0x8a3f2a }); y.salin = .05f; y.Kure(x, h + .55f * b, z, .27f * b, .26f * b, .27f * b, 0x4f7d45, new Ay { s = 7, t = 4, alt = 0x33582f }); for (int i = 0; i < 6; i++) y.Kure(x + Mathf.Sin(i * 2.4f) * .2f * b, h + (.6f + (i % 3) * .07f) * b, z + Mathf.Cos(i * 2.4f) * .2f * b, .06f * b, .055f * b, .06f * b, cicek, new Ay { s = 5, t = 3 }); y.salin = 0; }
        static void Bank(float x, float z, float a)
        {
            float h = Zemin(x, z); var y = Y(x, z);
            y.At(x, h, z, a, () => { for (int i = 0; i < 3; i++) y.Kutu(0, .46f, -.16f + i * .16f, 1.8f, .05f, .13f, 0xa8713f); for (int i = 0; i < 2; i++) y.Kutu(0, .7f + i * .17f, -.29f - i * .04f, 1.8f, .13f, .04f, 0xa8713f, new Ay { don = V(-.18f, 0, 0) }); foreach (float q in new[] { .72f, -.72f }) { y.Kutu(q, .22f, 0, .08f, .44f, .42f, 0x3b3f45); y.Kutu(q, .7f, -.32f, .06f, .5f, .05f, 0x3b3f45, new Ay { don = V(-.18f, 0, 0) }); } });
            KutuEkle(x - .7f, z - .3f, x + .7f, z + .3f, h + .9f);
        }
        static readonly List<Vector3> direkler = new List<Vector3>();
        struct LambaPlan { public float x, z, dx, dz; }
        static readonly List<LambaPlan> lPlan = new List<LambaPlan>();
        static void LambaHazirla()
        {
            foreach (var k in Kenarlar)
            {
                bool kopru = !k.yatay && k.j == KIYI_J; float L = k.yatay ? k.x1 - k.x0 : k.z1 - k.z0; int s = (k.i + k.j) % 2 == 1 ? 1 : -1;
                foreach (float t in kopru ? new[] { .12f, .31f, .5f, .69f, .88f } : k.yatay ? new[] { .22f, .5f, .78f } : new[] { .35f, .72f })
                {
                    var p = k.yatay ? new LambaPlan { x = k.x0 + L * t, z = k.z0 + s * 4.5f, dx = 0, dz = -s } : new LambaPlan { x = k.x0 + s * 4.5f, z = k.z0 + L * t, dx = -s, dz = 0 };
                    lPlan.Add(p); float h = Zemin(p.x, p.z); LambaKaydet(p.x + p.dx * 1.6f, h + 5.8f, p.z + p.dz * 1.6f, h);
                }
            }
            LambaKaydet(ISKELE_X, 5, ISKELE_Z1 - 2.6f, .1f);
        }
        static void LambaDiz()
        {
            foreach (var p in lPlan)
            {
                float x = p.x, z = p.z, h = Zemin(x, z); var y = Y(x, z); y.Silindir(x, h + .3f, z, .16f, .12f, .6f, 7, 0x3a3f46); y.Silindir(x, h + 3.1f, z, .085f, .06f, 5.4f, 6, 0x50565e); y.Boru(x, h + 5.7f, z, x + p.dx * 1.5f, h + 6, z + p.dz * 1.5f, .045f, 0x50565e); float ax = Mathf.Abs(p.dx), az = Mathf.Abs(p.dz);
                y.Kutu(x + p.dx * 1.6f, h + 5.98f, z + p.dz * 1.6f, .34f + ax * .3f, .1f, .34f + az * .3f, 0x3a3f46); y.Isik(1, .012f); y.Kutu(x + p.dx * 1.6f, h + 5.9f, z + p.dz * 1.6f, .26f + ax * .24f, .06f, .26f + az * .24f, 0xffd58a); y.Isik(0, 0); DaireEkle(x, z, .14f, h + 6); direkler.Add(V(x, h + 5.75f, z));
            }
            // direkler arası teller
            var pt = new List<Vector3>(); for (int i = 0; i < direkler.Count - 1; i++)
            {
                Vector3 a = direkler[i], b = direkler[i + 1]; float d = Hip(a.x - b.x, a.z - b.z); if (d > 32 || (Mathf.Abs(a.x - b.x) > .1f && Mathf.Abs(a.z - b.z) > .1f)) continue;
                foreach (float o in new[] { 0, -.35f }) for (int q = 0; q < 6; q++) for (int u = 0; u < 2; u++) { float t = (q + u) / 6f; var p = Vector3.Lerp(a, b, t); p.y += o - Mathf.Sin(t * Mathf.PI) * .7f; pt.Add(p); }
            }
            Cizgiler(pt, 0x2b2b30);
        }
        public static void Cizgiler(List<Vector3> pt, Rk renk)
        {
            var g = new Mesh { name = "Teller" }; g.SetVertices(pt); var c = new Color32[pt.Count]; var nn = new Vector3[pt.Count]; var u = new Vector4[pt.Count]; var ix = new int[pt.Count]; var r = renk.C32(); for (int i = 0; i < ix.Length; i++) { ix[i] = i; c[i] = r; nn[i] = Vector3.up; }
            g.colors32 = c; g.normals = nn; g.SetUVs(0, u); g.SetIndices(ix, MeshTopology.Lines, 0); Cizim.Koy("Teller", g, Cizim.yuzey, false, false);
        }

        // ---- Tabela: pano + çerçeve + yazı
        public static void Tabela(string yazi, Rk zemin, Rk renk, string alt, float x, float yy, float z, float w, float h, float a, bool duvar = false)
        {
            var y = Y(x, z); if (!duvar)
            {
                y.Isik(.3f, .012f); y.At(x, yy, z, a, () => { y.Kutu(0, 0, -.05f, w, h, .1f, zemin, new Ay { alt = zemin * .82f }); float e = h * .07f, t = h * .028f; foreach (int q in new[] { 1, -1 }) { y.Kutu(0, q * (h / 2 - e), .004f, w - e * 2, t, .01f, renk * .75f); y.Kutu(q * (w / 2 - e), 0, .004f, t, h - e * 2 - t, .01f, renk * .75f); } }); y.Isik(0, 0);
            }
            float nx = Mathf.Sin(a), nz = Mathf.Cos(a), o = duvar ? .02f : .02f; var m = V(x + nx * o, yy, z + nz * o);
            Yazi.Ekle(yazi, 0, m + V(0, alt != null ? h * .14f : 0, 0), a, h * (alt != null ? .5f : .58f), w - h * .42f, renk, .75f, duvar ? .03f : 0); if (alt != null) Yazi.Ekle(alt, 1, m - V(0, h * .27f, 0), a, h * .25f, w - h * .42f, renk, .6f, duvar ? .03f : 0);
        }
        static void Levha(float x, float z, float a, string ad)
        {
            float h = Zemin(x, z); var y = Y(x, z); y.Boru(x, h, z, x, h + 2.9f, z, .035f, 0x8b9097); y.At(x, h + 2.72f, z, a, () => { y.parlak = .4f; y.Kutu(0, 0, 0, 1.75f, .44f, .04f, 0xf3efe4); y.Kutu(0, 0, 0, 1.68f, .37f, .05f, 0x1c3f8f); y.parlak = 0; });
            for (int s = 0; s < 2; s++) { float b = a + s * Mathf.PI; Yazi.Ekle(ad, 1, V(x + Mathf.Sin(b) * .035f, h + 2.72f, z + Mathf.Cos(b) * .035f), b, .24f, 1.5f, 0xffffff, .25f); } DaireEkle(x, z, .06f, h + 3);
        }

        // ---- Binalar. Yerel: ön +z, genişlik x
        static void Pencere(Yapi y, float X, float Yy, Zar r, float w = 1.15f, float h = 1.3f)
        {
            Rk krem = 0xf1ece0; float a = w / 2, b = h / 2; y.Dort(V(X - a - .09f, Yy - b - .09f, .025f), V(X + a + .09f, Yy - b - .09f, .025f), V(X + a + .09f, Yy + b + .09f, .025f), V(X - a - .09f, Yy + b + .09f, .025f), krem);
            y.parlak = .75f; if (r.F() < .7f) y.Isik(.42f, .06f + r.F() * .93f); y.Dort(V(X - a, Yy - b, .045f), V(X + a, Yy - b, .045f), V(X + a, Yy + b, .045f), V(X - a, Yy + b, .045f), 0x2b4552, 0x5f7f8d); y.Isik(0, 0); y.parlak = 0;
            y.Kutu(X, Yy, .05f, .05f, h, .03f, krem, new Ay { tabansiz = true }); y.Kutu(X, Yy - b - .12f, .1f, w + .3f, .07f, .2f, 0xd8d0c0); float q = r.F();
            if (q < .16f) { for (int i = 0; i < 3; i++) { y.Kutu(X - .32f + i * .32f, Yy - b - .01f, .14f, .2f, .15f, .14f, 0xb4553a, new Ay { tx = 1.2f }); y.Kure(X - .32f + i * .32f, Yy - b + .14f, .14f, .12f, .1f, .1f, new Rk[] { 0xc8303f, 0xe89ab0, 0x5d8a43 }[i], new Ay { s = 5, t = 3 }); } }
            else if (q < .27f) { y.Kutu(X + a + .5f, Yy - .3f, .16f, .66f, .46f, .3f, 0xe4e4df); y.Kutu(X + a + .42f, Yy - .3f, .315f, .34f, .34f, .02f, 0x8b8f93); }
            else if (q < .4f) { Rk p = r.Sec<Rk>(0x4f6f5f, 0x7a4a3a, 0x4f6478, 0xe6ddca); foreach (int s in new[] { 1, -1 }) y.Kutu(X + s * (a + .3f), Yy, .05f, .42f, h + .1f, .05f, p, new Ay { alt = p * .85f }); }
        }
        public struct BinaBilgi { public float h0, HH, zc; }
        static BinaBilgi Bina(float ox, float oz, bool tepe, float w, float d, int kat, Rk dv, bool kirma, Zar r, Dukkan dk = null)
        {
            float a = tepe ? Mathf.PI : 0; int s = tepe ? 1 : -1; const float K = 2.85f; float zc = oz + s * d / 2, h0 = Zemin(ox, oz - s * .8f), HH = (dk != null ? 3.3f : 3) + (kat - 1) * K; var y = Y(ox, zc); KutuEkle(ox - w / 2, zc - d / 2, ox + w / 2, zc + d / 2, h0 + HH + 1.2f);
            float KY(int f) => (f > 0 ? HH - (kat - f) * K : 0) + 1.65f;
            y.At(ox, h0, zc, a, () =>
            {
                y.desen = 11; y.Kutu(0, -1.6f, 0, w + .1f, 4.1f, d + .1f, dv * .5f, new Ay { ust = dv * .7f }); y.desen = dk == null && Mathf.Abs((int)(ox * 3.7f + oz)) % 5 == 0 ? 7 : 9; y.Kutu(0, .45f + (HH - .45f) / 2, 0, w, HH - .45f, d, dv, new Ay { alt = dv * .76f, tabansiz = true }); y.desen = 0;
                for (int f = 1; f < kat; f++) y.Kutu(0, HH - (kat - f) * K, 0, w + .12f, .14f, d + .12f, dv * 1.12f);
                int n = Mathf.Max(2, Mathf.FloorToInt(w / 2.9f)), bs = r.N(n); float ad = w / n; bool bal = kat > 1 && r.F() < .85f; Rk br = r.Sec<Rk>(0xc8d0d6, 0x7f8f6a, 0xa85d3f, 0x4f6f86, 0xe6ddca);
                y.At(0, 0, d / 2, () =>
                {
                    for (int f = dk != null ? 1 : 0; f < kat; f++) for (int i = 0; i < n; i++)
                        {
                            float X = -w / 2 + ad * (i + .5f), Yy = KY(f);
                            if (f == 0 && i == bs) { y.Kutu(X, 1.2f, .03f, 1.25f, 2.4f, .08f, 0xf1ece0); Rk kp = r.Sec<Rk>(0x6b3f2a, 0x2f5563, 0x5a5f66, 0x7a2f2f); y.Kutu(X, 1.15f, .06f, 1.02f, 2.2f, .08f, kp, new Ay { alt = kp * .75f }); y.Kutu(X + .36f, 1.1f, .115f, .06f, .14f, .04f, 0xd9b23c); y.Kutu(X, .1f, .5f, 1.6f, .3f, .9f, 0xb9b2a4); y.Kutu(X, 2.6f, .45f, 1.8f, .1f, .9f, dv * .7f); y.Isik(.8f, .012f); y.Kutu(X, 2.5f, .3f, .2f, .08f, .2f, 0xffdf9a); y.Isik(0, 0); continue; }
                            Pencere(y, X, Yy, r); var asil = y; if (dk != null && f == 1) y = new Yapi();   // tabela kuşağında balkon/çamaşır yok (zar sırası bozulmasın diye boşa çizilir)
                            if (bal && f > 0 && (i == bs || (i == bs + 1 && w > 11)))
                            {
                                float yb = Yy - 1.62f; y.Kutu(X, yb, .55f, ad * .96f, .12f, 1.1f, 0xd8d0c0, new Ay { alt = 0x9b9385 }); y.Kutu(X, yb + .5f, 1.06f, ad * .96f, .8f, .05f, br, new Ay { alt = br * .8f }); foreach (int q in new[] { 1, -1 }) y.Kutu(X + q * ad * .47f, yb + .5f, .55f, .05f, .8f, 1.05f, br, new Ay { alt = br * .8f });
                                if (r.F() < .5f) { y.salin = .05f; for (int c = 0; c < 4; c++) if (r.F() < .8f) y.Kutu(X - ad * .33f + c * ad * .22f, yb + .62f, 1.14f, ad * .17f, .5f + r.F() * .2f, .03f, r.Sec(CAMASIR)); y.salin = 0; } else if (r.F() < .4f) Saksi(y, X + ad * .3f, yb + .06f, .8f, .9f, r.Sec<Rk>(0xc8303f, 0xe89ab0, 0xf0cf4a));
                            }
                            y = asil;
                        }
                    if (dk != null) Vitrin(y, w, dk, r);
                });
                void Yan(float rx, float W, float D, float ara) => y.At(0, 0, 0, rx, () => y.At(0, 0, D / 2, () => { int c = Mathf.Max(1, Mathf.FloorToInt(W / ara)); for (int f = 0; f < kat; f++) for (int i = 0; i < c; i++) if (r.F() < .7f) Pencere(y, -W / 2 + W / c * (i + .5f), KY(f), r, .95f, 1.15f); }));
                Yan(Mathf.PI, w, d, 4); Yan(-Mathf.PI / 2, d, w, 5); Yan(Mathf.PI / 2, d, w, 5);
                if (kirma)
                {
                    Rk k = r.Sec(KIREMIT); bool tek = dk != null && kat == 1; float cz = tek ? -.4f : 0, cd = tek ? d + .1f : d + .9f; y.desen = 1; y.Cati(0, HH, cz, w + .9f, 1.5f + d * .1f, cd, k, new Ay { kirma = true, ust = k * 1.2f }); y.desen = 0; y.Kutu(0, HH - .06f, cz, w + .92f, .13f, cd + .02f, 0xe6ddca); if (tek) { y.Kutu(0, 3.95f, d / 2 - .16f, w + .12f, 1.35f, .32f, dv * 1.03f, new Ay { alt = dv * .92f }); y.Kutu(0, 4.66f, d / 2 - .16f, w + .3f, .12f, .46f, 0xe6ddca); } y.Kutu(w * .22f, HH + 1.5f, -d * .2f, .6f, 1.6f, .5f, 0xb9a58c); y.Kutu(w * .22f, HH + 2.35f, -d * .2f, .75f, .12f, .65f, 0x8d7a64);
                    if (r.F() < .6f) y.At(-w * .18f, HH + .95f + d * .02f, d * .24f, V(.46f, 0, 0), () => { y.parlak = .7f; y.Kutu(0, .12f, .2f, 1.9f, .07f, 1.3f, 0x22364a); y.parlak = .3f; y.Silindir(0, .45f, -.55f, .27f, .27f, 2, 9, 0xe4e6e8, new Ay { don = V(0, 0, 1.57f) }); y.parlak = 0; });
                }
                else
                {
                    y.Kutu(0, HH + .02f, 0, w + .2f, .1f, d + .2f, 0xa39c90); Rk p = dv * .92f; y.Kutu(0, HH + .4f, d / 2, w + .2f, .8f, .18f, p, new Ay { ust = 0xd8d0c0 }); y.Kutu(0, HH + .4f, -d / 2, w + .2f, .8f, .18f, p, new Ay { ust = 0xd8d0c0 }); y.Kutu(w / 2, HH + .4f, 0, .18f, .8f, d, p, new Ay { ust = 0xd8d0c0 }); y.Kutu(-w / 2, HH + .4f, 0, .18f, .8f, d, p, new Ay { ust = 0xd8d0c0 });
                    if (r.F() < .8f) { float X = (r.F() - .5f) * w * .5f; y.Silindir(X, HH + 1.05f, -d * .2f, .55f, .55f, 1.2f, 9, r.Sec<Rk>(0x3f7fae, 0xe4e6e8, 0xc8702c)); y.Silindir(X, HH + .25f, -d * .2f, .6f, .6f, .4f, 6, 0x777777); }
                    if (r.F() < .7f) { float X = (r.F() - .5f) * w * .6f; y.At(X, HH + .9f, d * .2f, V(-.7f, r.F() * 2 - 1, 0), () => y.Silindir(0, 0, 0, .08f, .5f, .16f, 10, 0xd8dadc, new Ay { ust = 0xc3c6c9 })); y.Boru(X, HH, d * .2f, X, HH + .9f, d * .2f, .035f, 0x555555); }
                    if (r.F() < .35f) { foreach (int q in new[] { 1, -1 }) y.Boru(q * w * .32f, HH, 0, q * w * .32f, HH + 1.9f, 0, .035f, 0x777777); y.Boru(-w * .32f, HH + 1.85f, 0, w * .32f, HH + 1.85f, 0, .01f, 0xdddddd, 3); y.salin = .1f; for (int c = 0; c < 6; c++) y.Kutu(-w * .27f + c * w * .11f, HH + 1.45f, 0, w * .085f, .75f, .03f, CAMASIR[(c * 5 + 1) % 6]); y.salin = 0; }
                }
            });
            if (dk != null) { float tw = Mathf.Min(w - .6f, 9); Tabela(dk.tabela, dk.tab, dk.yazi, dk.alt, ox, h0 + 3.24f, oz - s * .2f, tw, 1.14f, a); }
            return new BinaBilgi { h0 = h0, HH = HH, zc = zc };
        }
        /// Dükkân cephesi: camekân, raflarda mallar, kapı; tabelanın ÜSTÜNDE dar çizgili tente (alt kenarı 3,84 m: kamerayı ve yazıyı kapatmaz).
        static void Vitrin(Yapi y, float w, Dukkan t, Zar r)
        {
            float x0 = -w / 2 + .5f, x1 = w / 2 - 2.1f; Rk ark = t.id == "eczane" ? 0xd4e6de : t.id == "berber" ? 0xc9d6e0 : t.id == "vet" ? 0x9fd0c0 : t.id == "kafe" ? 0xf0cfae : t.id == "emlak" || t.id == "zabita" ? 0xb9c4cf : 0x6e5338; y.Kutu(0, 1.45f, .02f, w - .5f, 2.6f, .05f, 0x3b3632);
            y.Isik(ark.g > .25f ? .15f : .45f, .034f); y.Dort(V(x0, .55f, .05f), V(x1, .55f, .05f), V(x1, 2.45f, .05f), V(x0, 2.45f, .05f), ark * .6f, ark); var asil = y; if (Mal(y, t, x0, x1)) y = new Yapi();   // kendi malını çizen dükkânda genel raf boşa gider (zar sırası aynı kalsın)
            for (int s = 0; s < 3; s++) { float yy = .78f + s * .56f; y.Isik(.35f, .034f); y.Dort(V(x0, yy - .05f, .058f), V(x1, yy - .05f, .058f), V(x1, yy, .058f), V(x0, yy, .058f), 0x8a6a48); for (float X = x0 + .12f; X < x1 - .3f;) { float g = .16f + r.F() * .2f, h = .16f + r.F() * .24f; Rk c = r.Sec<Rk>(0xc8402f, 0xe8b92b, 0x2f7fc0, 0x5d8a43, 0xf3ead6, 0xb0434d, 0x355d7c, 0xe8902b); y.Isik(.55f, .034f); y.Dort(V(X, yy, .066f), V(X + g, yy, .066f), V(X + g, yy + h, .066f), V(X, yy + h, .066f), c * .8f, c); X += g + .04f + r.F() * .08f; } } y = asil;
            y.Isik(.55f, .034f); y.parlak = .5f; y.Dort(V(w / 2 - 1.75f, .15f, .06f), V(w / 2 - .65f, .15f, .06f), V(w / 2 - .65f, 2.3f, .06f), V(w / 2 - 1.75f, 2.3f, .06f), 0x5a4430, 0x7a5f42); y.Isik(0, 0); y.parlak = 0;
            for (int i = 0; i <= 3; i++) y.Kutu(x0 + (x1 - x0) * i / 3, 1.5f, .08f, .08f, 2, .06f, 0xe6ddca); y.Kutu((x0 + x1) / 2, .4f, .12f, x1 - x0 + .1f, .5f, .16f, t.tab, new Ay { alt = t.tab * .75f }); y.Kutu(w / 2 - 1.2f, .02f, .4f, 1.6f, .16f, .8f, 0xb9b2a4); y.Kutu(w / 2 - .85f, 1.15f, .1f, .05f, .3f, .05f, 0xd9b23c); foreach (float X in new[] { w / 2 - 1.8f, w / 2 - .6f }) y.Kutu(X, 1.25f, .08f, .09f, 2.3f, .06f, 0xe6ddca);
            int m = Mathf.RoundToInt(w / .8f); float q = w / m; y.salin = .012f; for (int i = 0; i < m; i++) { float X = -w / 2 + q * i; Rk k = i % 2 == 1 ? t.tab : (Rk)0xf3ead6; y.Dort(V(X, 4, .82f), V(X + q, 4, .82f), V(X + q, 4.14f, .06f), V(X, 4.14f, .06f), k); y.Dort(V(X, 3.84f, .82f), V(X + q, 3.84f, .82f), V(X + q, 4, .82f), V(X, 4, .82f), k * .9f); y.Dort(V(X, 4.13f, .05f), V(X + q, 4.13f, .05f), V(X + q, 3.99f, .81f), V(X, 3.99f, .81f), k * .8f); y.Dort(V(X + q, 3.84f, .81f), V(X, 3.84f, .81f), V(X, 4, .81f), V(X + q, 4, .81f), k * .7f); } y.salin = 0;
            y.Kutu(0, 3.24f, .06f, Mathf.Min(w - .4f, 9.3f), 1.34f, .12f, 0x2b2724);
        }
        /// Camekânda dükkânın kendi malı. Dönüş false: genel raf çizilsin.
        static bool Mal(Yapi y, Dukkan t, float x0, float x1)
        {
            float L = x1 - x0; Rk[] rk = { 0xd8432f, 0xf0bd2f, 0x3f8fd0, 0x6fa84c, 0xf0902b, 0xc0508a }; float X(int i, int n) => x0 + L * (i + .5f) / n;
            void Raf(float yy, Rk k) { y.Isik(.2f, .034f); y.Kutu((x0 + x1) / 2, yy - .03f, .09f, L, .05f, .08f, k, new Ay { tabansiz = true }); y.Isik(.26f, .034f); }
            void Top(float a, float b, float rx, float ry, Rk k, int s = 6) => y.Kure(a, b, .1f, rx, ry, .07f, k, new Ay { s = s, t = 4, yum = true, alt = k * .6f, f0 = -.25f, f1 = .25f });
            void Pano(float a, float b, float gw, float gh, Rk k, float z = .066f) => y.Dort(V(a - gw / 2, b - gh / 2, z), V(a + gw / 2, b - gh / 2, z), V(a + gw / 2, b + gh / 2, z), V(a - gw / 2, b + gh / 2, z), k * .88f, k);
            y.Isik(.26f, .034f); bool cizdi = true;
            switch (t.id)
            {
                case "silahci": // duvarda tüfekler, altta fişek kutuları
                    Pano((x0 + x1) / 2, 1.62f, L, 1.55f, 0x4a5a48); for (int s = 0; s < 3; s++) for (int i = 0; i < 3; i++) { float a = X(i, 3), b = 1.05f + s * .48f; Rk m = (i + s) % 2 == 0 ? 0x23262b : 0x3a3f46; Pano(a + .1f, b, 1.1f, .06f, m, .09f); Pano(a - .5f, b - .05f, .42f, .13f, s == 1 ? 0x2a2d33 : 0x7a4a26, .092f); Pano(a - .05f, b - .02f, .4f, .12f, m, .094f); Pano(a - .02f, b - .13f, .07f, .16f, m, .092f); if ((i + s) % 3 == 0) Pano(a + .05f, b + .1f, .34f, .055f, 0x15171a, .095f); }
                    Raf(.72f, 0x6e5338); for (int i = 0; i < 12; i++) { float a = X(i, 12); Pano(a, .8f, .24f, .15f, rk[(i * 5) % 6] * .8f, .1f); Pano(a, .8f, .18f, .04f, 0xf3ead6, .102f); } break;
                case "kadir": // kumbaralar ve bozuk para
                    for (int s = 0; s < 2; s++) { float b = .78f + s * .84f; Raf(b, 0x8a6a48); for (int i = 0; i < 6; i++) { float a = X(i, 6) + s * .2f; if ((i + s) % 3 == 2) { for (int e = 0; e < 5; e++) Pano(a + (e % 2) * .02f, b + .035f + e * .055f, .22f, .045f, 0xf0c23a, .08f + e * .001f); Pano(a + .28f, b + .06f, .2f, .1f, 0xe0ab2a, .08f); } else { Rk k = (i + s) % 3 == 0 ? 0xf08fa0 : rk[(i * 2 + s) % 6]; Top(a, b + .22f, .22f, .17f, k, 8); y.Pul(a + .02f, b + .2f, .17f, .06f, .045f, .02f, k * 1.25f, 8); foreach (int q in new[] { 1, -1 }) { y.Uc(V(a + q * .1f - .04f, b + .35f, .14f), V(a + q * .1f + .04f, b + .35f, .14f), V(a + q * .13f, b + .44f, .12f), k * .8f); Pano(a + q * .1f, b + .04f, .06f, .09f, k * .7f, .12f); y.Pul(a + q * .075f + .02f, b + .26f, .165f, .014f, .016f, .004f, 0x1c1410, 5); } } } } break;
                case "berber": // aynalar, koltuklar, şişeler
                    for (int i = 0; i < 4; i++) { float a = X(i, 4); Pano(a, 1.75f, 1.0f, 1.05f, 0x6b4a30); Pano(a, 1.75f, .88f, .93f, 0xeaf6fb, .07f); y.Uc(V(a - .3f, 1.4f, .072f), V(a - .1f, 1.4f, .072f), V(a + .2f, 2.1f, .072f), 0xffffff); y.Kutu(a, .93f, .12f, .56f, .12f, .12f, 0xb3261e); y.Kutu(a, 1.22f, .1f, .5f, .5f, .08f, 0xc8302a, new Ay { tx = .85f }); Pano(a, .72f, .08f, .3f, 0xc6cace, .09f); for (int e = 0; e < 3; e++) Pano(a + .62f + e * .1f, 1.36f, .07f, .2f + (e % 2) * .06f, rk[(i + e * 2) % 6], .08f); } break;
                case "cay": // ince belli bardaklar, çaydanlıklar
                    for (int s = 0; s < 3; s++) { float b = .74f + s * .56f; Raf(b, 0x9a7650); for (int i = 0; i < 13; i++) { float a = X(i, 13); if (s == 2 && i % 3 == 1) { Top(a, b + .15f, .14f, .13f, i % 2 == 0 ? 0xd9dde2 : 0xc8302a, 7); Pano(a, b + .3f, .05f, .05f, 0x1f1a18, .1f); continue; } Pano(a, b + .02f, .22f, .025f, 0xf7f3ea, .1f); y.Dort(V(a - .05f, b + .04f, .1f), V(a + .05f, b + .04f, .1f), V(a + .035f, b + .13f, .1f), V(a - .035f, b + .13f, .1f), 0xb83a10); y.Dort(V(a - .035f, b + .13f, .1f), V(a + .035f, b + .13f, .1f), V(a + .06f, b + .23f, .1f), V(a - .06f, b + .23f, .1f), 0xd8561c, 0xf0904a); } } break;
                case "kafe": // pastalar, sarkıt lambalar
                    for (int s = 0; s < 2; s++) { float b = .74f + s * .6f; Raf(b, 0xc08a5a); for (int i = 0; i < 8; i++) { float a = X(i, 8); Rk k = new Rk[] { 0xf4b8c4, 0x7a4326, 0xfff0d0, 0xb8dcc0 }[(i + s) % 4]; Pano(a, b + .03f, .44f, .03f, 0xffffff, .1f); Pano(a, b + .13f, .36f, .17f, k, .1f); Pano(a, b + .2f, .37f, .05f, 0xfffaf0, .102f); y.Pul(a, b + .26f, .1f, .035f, .035f, .02f, 0xd8202a, 6); if ((i + s) % 3 == 0) { Pano(a, b + .3f, .25f, .13f, k * .9f, .1f); y.Pul(a, b + .4f, .1f, .035f, .035f, .02f, 0xd8202a, 6); } } } for (int i = 0; i < 4; i++) { float a = X(i, 4); Pano(a, 2.33f, .015f, .24f, 0x2b2724, .09f); y.Isik(1, .012f); y.Kure(a, 2.16f, .1f, .1f, .1f, .06f, 0xffd890, new Ay { s = 6, t = 4, yum = true, f0 = -.25f, f1 = .25f }); y.Isik(.26f, .034f); } break;
                case "vet": // patiler, kedi siluetleri
                    for (int i = 0; i < 5; i++) { float a = X(i, 5); if (i % 2 == 0) { y.Pul(a, 1.36f, .07f, .24f, .2f, .02f, 0xffffff, 12); for (int e = 0; e < 4; e++) y.Pul(a + (e - 1.5f) * .19f, 1.68f + (e % 3 == 0 ? 0 : .11f), .07f, .085f, .11f, .02f, 0xffffff, 8); } else { Rk k = i == 1 ? 0xe08a3a : 0x4a4f57; Top(a, .95f, .26f, .4f, k, 8); Top(a, 1.5f, .2f, .18f, k, 8); foreach (int q in new[] { 1, -1 }) { y.Uc(V(a + q * .12f - .07f, 1.6f, .13f), V(a + q * .12f + .07f, 1.6f, .13f), V(a + q * .15f, 1.8f, .1f), k); y.Pul(a + q * .075f, 1.52f, .165f, .034f, .04f, .01f, 0xd8f07a, 7); y.Pul(a + q * .075f, 1.52f, .176f, .014f, .03f, .004f, 0x17140f, 5); } } } break;
                case "spot": // ikinci el eşya
                    for (int i = 0; i < 6; i++) { float a = X(i, 6); if (i % 3 == 0) { y.Kutu(a, 1.45f, .1f, .8f, 1.75f, .12f, 0xf1efe8, new Ay { alt = 0xc9c6bc }); Pano(a, 1.75f, .78f, .02f, 0x8d8a80, .165f); Pano(a + .3f, 1.55f, .05f, .3f, 0x8d9299, .17f); Pano(a + .3f, 2, .05f, .25f, 0x8d9299, .17f); } else if (i % 3 == 1) { y.Kutu(a, 1, .1f, .85f, .85f, .12f, 0xe4e6e8, new Ay { alt = 0xb9bec4 }); y.Pul(a, .98f, .165f, .28f, .28f, .02f, 0x8d9299, 12); y.Pul(a, .98f, .18f, .21f, .21f, .02f, 0x3f6a80, 12); Pano(a, 1.35f, .8f, .06f, 0x5a6068, .165f); y.Kutu(a, 1.75f, .1f, .5f, .4f, .1f, 0x7a4a30); y.Pul(a - .08f, 1.75f, .155f, .13f, .13f, .01f, 0xe8d9b0, 9); } else { y.Kutu(a, 1.1f, .1f, 1, .6f, .12f, 0x2b2724); y.Isik(.8f, .034f); Pano(a - .08f, 1.12f, .7f, .46f, 0x7fc4e0, .166f); y.Isik(.26f, .034f); y.Kutu(a, .67f, .1f, 1.1f, .2f, .1f, 0x8a5c38); y.Boru(a, 1.4f, .1f, a - .25f, 1.75f, .1f, .01f, 0xc6cace, 3); y.Boru(a, 1.4f, .1f, a + .25f, 1.75f, .1f, .01f, 0xc6cace, 3); Top(a + .3f, 2.1f, .18f, .16f, 0xe8b93a); } } break;
                case "doner": // dönerler, ekmek arası
                    for (int i = 0; i < 3; i++) { float a = X(i, 3); y.Isik(.9f, .012f); Pano(a, 1.55f, .95f, 1.5f, 0xff8a3a); y.Isik(.26f, .034f); y.At(a, 0, .12f, () => y.Kabuk(8, 2, true, true, new Hk(.95f, .13f, .07f, 0x7a3f1f), new Hk(1.2f, .24f, .09f, 0x9c5a2e), new Hk(1.7f, .33f, .1f, 0xb06a34), new Hk(2.05f, .36f, .1f, 0xc8843a), new Hk(2.15f, .28f, .09f, 0xd8a050))); Pano(a, .72f, 1.3f, .1f, 0xc6cace, .1f); for (int e = 0; e < 3; e++) Top(a + (e - 1) * .4f, .84f, .17f, .08f, 0xe0a860); } break;
                case "firin": // ekmekler, simitler
                    for (int s = 0; s < 3; s++) { float b = .74f + s * .56f; Raf(b, 0xb98a5a); for (int i = 0; i < 9; i++) { float a = X(i, 9); if (s == 1) y.Pul(a, b + .2f, .1f, .19f, .19f, .03f, i % 2 == 0 ? 0xc8843a : 0xb8702a, 12, .5f); else Top(a, b + .12f, .27f, .12f, (i + s) % 2 == 0 ? 0xe0a050 : 0xd08a3c, 7); } } break;
                case "manav": // meyve rafları
                    for (int s = 0; s < 3; s++) { float b = .74f + s * .56f; Raf(b, 0xa8713f); for (int i = 0; i < 14; i++) { float a = X(i, 14); Rk k = new Rk[] { 0xd8302a, 0xf0902b, 0x7ab84a, 0xf4cf3a, 0x7a3a80, 0xe8604a }[(i / 3 + s * 2) % 6]; Top(a, b + .11f, .13f, .12f, k, 5); if (i % 3 != 2) Top(a + L / 28, b + .28f, .12f, .11f, k * 1.1f, 5); } } break;
                case "emlak": // ilanlar
                    for (int s = 0; s < 3; s++) for (int i = 0; i < 9; i++) { float a = X(i, 9), b = .87f + s * .6f; Pano(a, b, .62f, .5f, 0xffffff); Pano(a, b + .07f, .54f, .28f, rk[(i * 5 + s) % 6], .07f); y.Uc(V(a - .16f, b + .05f, .074f), V(a + .16f, b + .05f, .074f), V(a, b + .19f, .074f), 0xf7f3ea); Pano(a, b, .24f, .1f, 0xf7f3ea, .074f); Pano(a - .05f, b - .15f, .4f, .035f, 0x3b3f45, .07f); } break;
                case "zabita": // pano ve evrak
                    for (int i = 0; i < 8; i++) { float a = X(i, 8); Pano(a, 1.75f, .7f, .85f, i % 3 == 0 ? 0xf7e9a0 : 0xffffff); for (int e = 0; e < 5; e++) Pano(a - .04f * (e % 2), 2.02f - e * .13f, .5f - (e % 3) * .1f, .03f, 0x4a5260, .07f); y.Kutu(a, .95f, .1f, .8f, .4f, .1f, i % 2 == 0 ? 0x25406f : 0x4a6a9c); Pano(a, .98f, .2f, .06f, 0xe8c14a, .155f); } break;
                case "kus": // kafesler
                    for (int i = 0; i < 6; i++) { float a = X(i, 6), b = 1.0f + (i % 2) * .35f; y.Pul(a, b + .45f, .06f, .46f, .55f, .01f, 0xf3e6c4, 12); Pano(a, b - .02f, 1.0f, .08f, 0xb8862a, .1f); Pano(a, b + .16f, .8f, .02f, 0x7a5230, .08f); Top(a - .12f, b + .3f, .15f, .13f, new Rk[] { 0xf4d03a, 0x7fc4e0, 0xffffff, 0x8ec46a }[i % 4], 7); Top(a + .02f, b + .42f, .075f, .075f, new Rk[] { 0xf4d03a, 0x7fc4e0, 0xffffff, 0x8ec46a }[i % 4], 6); y.Uc(V(a + .09f, b + .39f, .14f), V(a + .17f, b + .41f, .14f), V(a + .09f, b + .45f, .14f), 0xe07a20); y.Pul(a + .04f, b + .44f, .17f, .012f, .014f, .003f, 0x17140f, 5); for (int e = -4; e <= 4; e++) { float u = e / 4.5f; Pano(a + u * .46f, b + .02f + .5f * Mathf.Sqrt(1 - u * u), .014f, Mathf.Sqrt(1 - u * u), 0xd9a53c, .19f); } } break;
                case "terzi": // askıda gömlekler, kumaş topları
                    y.Boru(x0 + .1f, 2.3f, .1f, x1 - .1f, 2.3f, .1f, .02f, 0xc6cace, 4); for (int i = 0; i < 8; i++) { float a = X(i, 8); Rk k = rk[(i * 5 + 1) % 6]; y.Dort(V(a - .27f, 1.28f, .09f), V(a + .27f, 1.28f, .09f), V(a + .25f, 2.12f, .09f), V(a - .25f, 2.12f, .09f), k * .8f, k); foreach (int q in new[] { 1, -1 }) { var p = V(a + q * .25f, 2.12f, .085f); var u = V(a + q * .46f, 1.72f, .085f); var o = V(a + q * .33f, 1.64f, .085f); var n = V(a + q * .25f, 1.88f, .085f); if (q > 0) y.Dort(n, o, u, p, k * .75f, k * .9f); else y.Dort(p, u, o, n, k * .9f, k * .75f); y.Uc(V(a + (q > 0 ? 0 : -.09f), 2.12f, .095f), V(a + (q > 0 ? .09f : 0), 2.12f, .095f), V(a, 1.96f, .095f), 0xf7f3ea); } for (int e = 0; e < 4; e++) Pano(a, 1.7f - e * .1f, .025f, .025f, 0xf7f3ea, .096f); Pano(a, .75f, .5f, .14f, k * 1.1f, .09f); Pano(a + .04f, .9f, .46f, .13f, rk[(i + 3) % 6], .09f); } break;
                case "eczane": // ilaç rafları, haç
                    for (int s = 0; s < 3; s++) { float b = .74f + s * .56f; Raf(b, 0xffffff); for (int i = 0; i < 16; i++) { float a = X(i, 16), g = .2f + (i * 7 % 3) * .06f, q = .2f + (i * 5 % 4) * .05f; Rk k = new Rk[] { 0xffffff, 0x3aa86a, 0xf7f3ea, 0x3f8fd0, 0xffffff, 0xe8604a }[(i * 5 + s) % 6]; Pano(a, b + q / 2, g, q, k); Pano(a, b + q * .55f, g, q * .22f, (i + s) % 2 == 0 ? 0x3aa86a : 0xd8432f, .07f); } } y.Isik(1, .012f); Pano((x0 + x1) / 2, 1.55f, .9f, .3f, 0x1fae5a, .1f); Pano((x0 + x1) / 2, 1.55f, .3f, .9f, 0x1fae5a, .101f); break;
                default: cizdi = false; break;
            }
            y.Isik(0, 0); return cizdi;
        }
        static void Sira(float x0, float x1, float z, bool tepe, int j, Zar r)
        {
            float x = x0 + .4f; while (x < x1 - 8) { float w = 9 + r.F() * 4.5f; if (x1 - x - w < 8.6f) w = Mathf.Min(x1 - x - .3f, 15); int kat = 1 + r.N(4) + (j < 2 ? 0 : 1); Bina(x + w / 2, z, tepe, w, 10.5f + r.F() * 2.5f, kat, r.Sec(DUVAR), r.F() < .62f, r); x += w + .9f + r.F() * 1.6f; }
        }
        struct BlokK { public float x0, x1, z0, z1; }
        static BlokK BlokKutu(int i, int j) => new BlokK { x0 = VX[i] + IC, x1 = VX[i + 1] - IC, z0 = HZ[j] + IC, z1 = HZ[j + 1] - IC };
        static void Bahce(BlokK b, Zar r) { float z = (b.z0 + b.z1) / 2; for (int i = 0; i < 7; i++) { float x = b.x0 + 3 + r.F() * (b.x1 - b.x0 - 6), zz = z + (r.F() - .5f) * 8; if (r.F() < .55f) Agac(x, zz, .8f + r.F() * .5f, r.F() < .25f ? 1 : 0, r); else Calilik(x, zz, r); } }

        // ---- Arazi
        static float AraziY(float x, float z) { float d = YolUzak(x, z); if (Koprude(x, z)) d = 99; return Taban(x, z) - .14f * (1 - Yum(IC - 1.2f, IC + 2.8f, d)); }
        static void Arazi()
        {
            var xs = new List<float>(); var zs = new List<float>(); for (float x = -420; x <= 780;) { xs.Add(x); x += x < -160 || x >= 525 ? 20 : 5; } for (float z = -420; z <= 215;) { zs.Add(z); z += z < -180 ? 20 : 5; }
            float N1(float x, float z) => Mathf.Sin(x * .13f + z * .07f) * Mathf.Cos(z * .11f - x * .05f);
            Rk Kl(float x, float z)
            {
                if (z > 124 && x < 560) return Rk.Karis(0xe2c98f, 0xb9965f, Yum(130, 146, z)); bool ic = x > -150 && x < 516 && z > -172, s = x > 118 && x < 262 && ic && z > -44; Rk k;
                if (s) k = Rk.Karis(0xa3937a, 0x8f8069, .5f + .5f * N1(x, z)); else { k = Rk.Karis(0x86a052, 0x6d8f48, .5f + .5f * N1(x, z)); k = ic ? Rk.Karis(k, 0xb5a67c, .28f + .2f * N1(z, x)) : Rk.Karis(k, 0x4c7148, Yum(6, 30, Yuk(x, z)) * .8f); } return k;
            }
            var m = new Dictionary<int, Yapi>(); var hs = new float[xs.Count, zs.Count]; var ks = new Rk[xs.Count, zs.Count]; for (int i = 0; i < xs.Count; i++) for (int j = 0; j < zs.Count; j++) { hs[i, j] = AraziY(xs[i], zs[j]); ks[i, j] = Kl(xs[i], zs[j]); }
            for (int i = 0; i < xs.Count - 1; i++) for (int j = 0; j < zs.Count - 1; j++)
                {
                    float a = xs[i], b = xs[i + 1], c = zs[j], d = zs[j + 1]; int k = a < -160 || a >= 525 || c < -180 ? -1 : Mathf.FloorToInt((a + 330) / 110) + 100 * Mathf.FloorToInt((c + 330) / 110); if (!m.TryGetValue(k, out var y)) m[k] = y = new Yapi { lamba = Lamba };
                    y.desen = c >= 123 ? 10 : a >= 115 && c > -46 && a < 262 ? 10 : 6; Vector3 AD = V(a, hs[i, j + 1], d), BD = V(b, hs[i + 1, j + 1], d), BC = V(b, hs[i + 1, j], c), AC = V(a, hs[i, j], c); y.Uc(AD, BD, BC, ks[i, j + 1], ks[i + 1, j + 1], ks[i + 1, j]); y.Uc(AD, BC, AC, ks[i, j + 1], ks[i + 1, j], ks[i, j]);
                }
            AdaArazi(m); foreach (var y in m.Values) if (!y.Bos) Cizim.Koy("Arazi", y.Ag("Arazi"), Cizim.yuzey, false);
        }
        static void Yollar(Zar eskiZar)
        {
            var yeniZar = new Zar(2027); var adaZar = new Zar(6061);   // yeni sokaklar eski mahallenin zar sırasını bozmasın
            Rk CZ = 0xe6e2d4, YM = 0x3f4045; System.Func<float, float, Rk> tas = (x, z) => Rk.Karis(0x8b8178, 0x9a8c7c, .5f + .5f * Mathf.Sin(x * .4f + z * .23f));
            foreach (var k in Kenarlar)
            {
                bool X = k.yatay, ada = k.j >= ADA_J; if (!X && k.j == KIYI_J) continue; var r = ada ? adaZar : k.i > ESKI || k.i == ESKI && (X || k.j < 2) ? yeniZar : eskiZar; float L = X ? k.x1 - k.x0 : k.z1 - k.z0; bool arnavut = ada || (X ? k.j < 2 : k.j < 2 && k.i > 0); sd = arnavut ? 4 : 5; if (X) Serit(k.x0 + YOL, k.x1 - YOL, k.z0 - YOL, k.z0 + YOL, .05f, arnavut ? tas : Asfalt); else Serit(k.x0 - YOL, k.x0 + YOL, k.z0 + YOL, k.z1 - YOL, .05f, arnavut ? tas : Asfalt); sd = 0;
                if (!arnavut) for (float t = 9; t < L - 9; t += 4.5f) if (X) Serit(k.x0 + t, k.x0 + t + 2, k.z0 - .07f, k.z0 + .07f, .065f, CZ); else Serit(k.x0 - .07f, k.x0 + .07f, k.z0 + t, k.z0 + t + 2, .065f, CZ);
                if (r.F() < .75f && !arnavut) { float t = 12 + r.F() * (L - 26), o = (r.F() - .5f) * 4; if (X) Serit(k.x0 + t, k.x0 + t + 2.6f, k.z0 + o, k.z0 + o + 1.5f, .06f, YM); else Serit(k.x0 + o, k.x0 + o + 1.5f, k.z0 + t, k.z0 + t + 2.6f, .06f, YM); }
                if (r.F() < .6f) { float t = 14 + r.F() * (L - 28), px = X ? k.x0 + t : k.x0 + 1.6f, pz = X ? k.z0 - 1.6f : k.z0 + t, h = Yuk(px, pz) + .058f; Y(px, pz).Silindir(px, h, pz, .42f, .42f, .012f, 12, 0x6a6c72, new Ay { ust = 0x7a7c82 }); }
            }
            for (int i = 0; i < VX.Length; i++) for (int j = 0; j < HZ.Length; j++)
                {
                    if (!DugumVar(i, j)) continue; float x = VX[i], z = HZ[j]; bool ts = j < 2 || j >= ADA_J; sd = ts ? 4 : 5; Serit(x - YOL, x + YOL, z - YOL, z + YOL, .05f, ts ? tas : Asfalt); sd = 0; if (ts) continue; Rk yg = 0xe6e2d4;
                    for (int q = -3; q <= 3; q++) { if (DugumVar(i + 1, j)) Serit(x + 5.2f, x + 7.4f, z + q * 1.05f - .28f, z + q * 1.05f + .28f, .066f, yg); if (DugumVar(i - 1, j)) Serit(x - 7.4f, x - 5.2f, z + q * 1.05f - .28f, z + q * 1.05f + .28f, .066f, yg); }
                }
            // kaldırımlar: her bloğun yola bakan kenarları
            sd = 2;
            for (int i = -1; i < VX.Length; i++) for (int j = -1; j < HZ.Length; j++)
                {
                    bool L = i >= 0, R = i < VX.Length - 1, U = j >= 0, D = j < HZ.Length - 1, sol = L && U && D && j != KIYI_J && DugumVar(i, j) && DugumVar(i, j + 1), sag = R && U && D && j != KIYI_J && DugumVar(i + 1, j) && DugumVar(i + 1, j + 1), ust = U && L && R && DugumVar(i, j) && DugumVar(i + 1, j), alt = D && L && R && DugumVar(i, j + 1) && DugumVar(i + 1, j + 1);
                    float x0 = L ? VX[i] : -999, x1 = R ? VX[i + 1] : 999, z0 = U ? HZ[j] : -999, z1 = D ? HZ[j + 1] : 999;
                    if (ust) { Serit(x0 + YOL, x1 - YOL, z0 + YOL, z0 + IC, .18f, Kaldirim); Bordur(x0 + YOL, z0 + YOL, x1 - YOL, z0 + YOL); Bordur(x1 - IC, z0 + IC, x0 + IC, z0 + IC, -.25f, .18f, false); }
                    if (alt) { Serit(x0 + YOL, x1 - YOL, z1 - IC, z1 - YOL, .18f, Kaldirim); Bordur(x1 - YOL, z1 - YOL, x0 + YOL, z1 - YOL); Bordur(x0 + IC, z1 - IC, x1 - IC, z1 - IC, -.25f, .18f, false); }
                    float za = ust ? z0 + IC : z0 + YOL, zb = alt ? z1 - IC : z1 - YOL;
                    if (sol) { Serit(x0 + YOL, x0 + IC, za, zb, .18f, Kaldirim); Bordur(x0 + YOL, z1 - YOL, x0 + YOL, z0 + YOL); Bordur(x0 + IC, za, x0 + IC, zb, -.25f, .18f, false); }
                    if (sag) { Serit(x1 - IC, x1 - YOL, za, zb, .18f, Kaldirim); Bordur(x1 - YOL, z0 + YOL, x1 - YOL, z1 - YOL); Bordur(x1 - IC, zb, x1 - IC, za, -.25f, .18f, false); }
                    if (!ust && !sol && !sag && !alt) for (int q = 0; q < 4; q++) { int a = i + (q & 1), b = j + (q >> 1), sx = (q & 1) == 0 ? 1 : -1, sz = (q >> 1) == 0 ? 1 : -1; if (!DugumVar(a, b)) continue; float X = VX[a], Z = HZ[b]; Serit(Mathf.Min(X + sx * YOL, X + sx * IC), Mathf.Max(X + sx * YOL, X + sx * IC), Mathf.Min(Z + sz * YOL, Z + sz * IC), Mathf.Max(Z + sz * YOL, Z + sz * IC), .18f, Kaldirim); }
                }
            for (int i = 0; i < VX.Length; i++) { if (i == 5) continue; Serit(VX[i] - YOL, VX[i] + YOL, HZ[5] + YOL, 118.2f, .18f, Kaldirim); Bordur(VX[i] + YOL, HZ[5] + YOL, VX[i] - YOL, HZ[5] + YOL); }   // sahilde yolların bittiği yer
            foreach (int e in new[] { ADA_I0, ADA_I1 }) { int s = e == ADA_I0 ? -1 : 1; float X = VX[e], Z = HZ[ADA_J]; Serit(Mathf.Min(X + s * YOL, X + s * IC), Mathf.Max(X + s * YOL, X + s * IC), Z - IC, Z - YOL, .18f, Kaldirim); }   // adanın iki güney köşesi
            sd = 0;
            // kasisler
            foreach (var (x, z, X) in new[] { (-31f, 10f, true), (28f, 10f, true), (0f, -20f, false), (88f, -98f, true) }) for (int q = -4; q < 4; q++) { Rk k = (q & 1) != 0 ? 0xe8b92b : 0x26262a; if (X) Y(x, z).Kutu(x, Yuk(x, z + q + .5f) + .07f, z + q + .5f, .7f, .1f, 1, k, new Ay { tx = .4f }); else Y(x, z).Kutu(x + q + .5f, Yuk(x, z) + .07f, z, 1, .1f, .7f, k, new Ay { tz = .4f }); }
            // sokak levhaları
            for (int i = 0; i < VX.Length; i++) for (int j = 0; j < HZ.Length; j++) { if (!DugumVar(i, j) || (i + j) % 2 == 1) continue; string a = null, b = null; foreach (var k in Kenarlar) { if (k.yatay && k.j == j && (k.i == i || k.i == i - 1)) a = SokakAdi(k); if (!k.yatay && k.i == i && (k.j == j || k.j == j - 1) && k.j != KIYI_J) b = SokakAdi(k); } if (a != null) Levha(VX[i] + 5.6f, HZ[j] - 5.6f, 0, a); if (b != null) Levha(VX[i] - 5.6f, HZ[j] + 5.6f, Mathf.PI / 2, b); }
        }

        public static IEnumerator Kur(System.Action<float, string> ilerle)
        {
            var r = new Zar(1987); ucgen = 0; Test.Deger("ucgen", () => ucgen); Test.Deger("insanucgen", () => Insan.EnCokUcgen()); LambaHazirla(); ilerle(.05f, "Yokuşlar yığılıyor"); yield return null; Arazi(); ilerle(.2f, "Asfalt dökülüyor"); yield return null; Yollar(r); ilerle(.35f, "Lambalar takılıyor"); yield return null; LambaDiz();
            for (int i = 0; i < 6; i++) for (int j = 0; j < 5; j++)
                {
                    if (!BlokVar(i, j)) continue; var b = BlokKutu(i, j); if (Blok(i, j) != null) continue; float zk = b.z0 + .3f, zg = b.z1 - .3f; if (!(j == 3 && i == 1)) Sira(b.x0, b.x1, zk, true, j, r);
                    if (i == 1 && j == 0) { Sira(b.x0, EV_X - 9, zg, false, j, r); Sira(EV_X + 9, b.x1, zg, false, j, r); } else if (!(j == 2 && i >= 1 && i <= 3)) Sira(b.x0, b.x1, zg, false, j, r); Bahce(b, r); if (j == 4 || j == 2) { ilerle(.38f + i * .05f, "Komşular yerleşiyor"); yield return null; }
                }
            foreach (var d in Dukkanlar) Bina(d.x, d.z, d.yon > 1, d.w, d.d, d.kat, d.renk, d.kat <= 2, r, d); ilerle(.7f, "Kepenkler açılıyor"); yield return null; Carsi(r); Park(r); ilerle(.78f, "Çay demleniyor"); yield return null; Resmi(r); HaliSaha(r); Evim(r); Sanayi(r); ilerle(.8f, "Yeni Mahalle kuruluyor"); yield return null; Dogu(); ilerle(.84f, "Adaya köprü kuruluyor"); yield return null; Ada(); ilerle(.88f, "Deniz dolduruluyor"); yield return null; Sahil(r); Ufuk(r); ilerle(.92f, "Boya kuruyor"); yield return null;
            int say = 0; foreach (var y in parca.Values) { if (y.Bos) continue; ucgen += y.UcgenSayisi; Cizim.Koy("Bolge", y.Ag("Bolge"), Cizim.yuzey); if (++say % 14 == 0) yield return null; } parca.Clear(); Yazi.Bas(); Haleler(); yield return null;
        }
        public static int ucgen;
        /// Lamba başlarının gece halesi: kameraya dönük, gölgelendiricide yanıp söner.
        static void Haleler()
        {
            int n = lambalar.Count; var v = new Vector3[n * 4]; var u = new Vector4[n * 4]; var c = new Color32[n * 4]; var ix = new int[n * 6]; for (int i = 0; i < n; i++) { for (int q = 0; q < 4; q++) { v[i * 4 + q] = lambalar[i].yer; c[i * 4 + q] = new Color32(255, 190, 110, 60); u[i * 4 + q] = new Vector4(q == 0 || q == 1 ? -1 : 1, q == 1 || q == 2 ? 1 : -1, 2, 1.5f); } int k = i * 6, w = i * 4; ix[k] = w; ix[k + 1] = w + 1; ix[k + 2] = w + 2; ix[k + 3] = w; ix[k + 4] = w + 2; ix[k + 5] = w + 3; }
            var g = new Mesh { name = "Hale" }; g.vertices = v; g.SetUVs(0, u); g.colors32 = c; g.triangles = ix; g.bounds = new Bounds(Vector3.zero, Vector3.one * 2000); Cizim.Koy("Hale", g, Cizim.parca, false, false);
        }
    }
}
