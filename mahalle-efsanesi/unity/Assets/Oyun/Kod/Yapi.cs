using System.Collections.Generic;
using System.Runtime.InteropServices;
using UnityEngine;
using UnityEngine.Rendering;

namespace Mahalle
{
    /// Renk (doğrusal uzayda işlenir). 0xRRGGBB'den kendiliğinden çevrilir.
    public struct Rk
    {
        public float r, g, b;
        public Rk(float r, float g, float b) { this.r = r; this.g = g; this.b = b; }
        static readonly float[] DT = Tablo(256, i => { float c = i / 255f; return c <= 0.04045f ? c / 12.92f : Mathf.Pow((c + 0.055f) / 1.055f, 2.4f); }), ST = Tablo(4097, i => { float c = i / 4096f; return c <= 0.0031308f ? c * 12.92f : 1.055f * Mathf.Pow(c, 1 / 2.4f) - 0.055f; });
        static float[] Tablo(int n, System.Func<int, float> f) { var t = new float[n]; for (int i = 0; i < n; i++) t[i] = f(i); return t; }
        static float D(int v) => DT[v];
        static byte S(float c) { if (c >= 1) return 255; if (c <= 0) return 0; float q = c * 4096; int i = (int)q; return (byte)((ST[i] + (ST[i + 1] - ST[i]) * (q - i)) * 255f + .5f); }
        public static implicit operator Rk(int h) => new Rk(D((h >> 16) & 255), D((h >> 8) & 255), D(h & 255));
        public static Rk operator *(Rk a, float k) => new Rk(a.r * k, a.g * k, a.b * k);
        public static Rk Karis(Rk a, Rk b, float t) => new Rk(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
        public Color32 C32(byte a = 0) => new Color32(S(r), S(g), S(b), a);
        public Color C(float a = 1) { var c = C32(255); return new Color(c.r / 255f, c.g / 255f, c.b / 255f, a); }
    }

    /// Şekil seçenekleri. tx/tz: üst yüz oranı, ox/oz: üst yüz kayması, ust/alt: üst ve alt köşe rengi, don: dönüş (radyan, YXZ).
    public struct Ay
    {
        public float? tx, tz; public float ox, oz; public Rk? ust, alt, yan; public Vector3? don; public bool acik, tabansiz, kirma, yum;
        public int s, t; public float u0, f0; public float? u1, f1;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct Kose { public Vector3 p; public sbyte nx, ny, nz, nw; public Color32 c, e; }

    /// Kabuk halkası: y yükseklik, rx/rz yarıçap, oz öne kayma, k renk; F(a,b): yalnızca o tur aralığı (0 = ön, .25 = +x).
    public struct Hk
    {
        public float y, rx, rz, oz, f0, f1; public Rk k;
        public Hk(float y, float rx, float rz, Rk k, float oz = 0) { this.y = y; this.rx = rx; this.rz = rz; this.k = k; this.oz = oz; f0 = 0; f1 = 1; }
        public Hk F(float a, float b) { f0 = a; f1 = b; return this; }
    }

    /// Köşe renkli, düz gölgeli geometri kurucusu. Bütün modeller bununla çizilir; hazır model yok.
    public sealed class Yapi
    {
        readonly List<Kose> k = new List<Kose>(1024);
        readonly List<int> dz = new List<int>(1536);
        public int kemik = -1;               // ≥0 ise köşeler bu kemiğe bağlanır
        public int desen;                    // gölgelendirici deseni (yalnız durağan): 1 kiremit 2 karo 3 ahşap 4 Arnavut kaldırımı 5 asfalt 6 çim 7 tuğla 8 oluklu sac 9 sıva 10 kum 11 taş
        public float parlak, isima, esik, salin;
        Matrix4x4 m = Matrix4x4.identity; bool mv;
        /// Sokak lambası gibi yerel ışıklar: dünya kurulurken köşe başına hesaplanır.
        public System.Func<Vector3, Vector3, float> lamba;
        public int KoseSayisi => k.Count;
        public int UcgenSayisi => dz.Count / 3;
        public bool Bos => k.Count == 0;

        public static Matrix4x4 Mat(float x, float y, float z, Vector3 r) => Matrix4x4.TRS(new Vector3(x, y, z), Don(r), Vector3.one);
        public static Quaternion Don(Vector3 r) => Quaternion.AngleAxis(r.y * Mathf.Rad2Deg, Vector3.up) * Quaternion.AngleAxis(r.x * Mathf.Rad2Deg, Vector3.right) * Quaternion.AngleAxis(r.z * Mathf.Rad2Deg, Vector3.forward);

        public Yapi At(float x, float y, float z, Vector3 r, System.Action fn) { var e = m; var ev = mv; var yeni = Mat(x, y, z, r); m = mv ? m * yeni : yeni; mv = true; fn(); m = e; mv = ev; return this; }
        public Yapi At(float x, float y, float z, float aci, System.Action fn) => At(x, y, z, new Vector3(0, aci, 0), fn);
        public Yapi At(float x, float y, float z, System.Action fn) => At(x, y, z, Vector3.zero, fn);
        /// Başka bir kurucunun bulunduğu yerde çizim yapmak için dönüşümü kopyalar.
        public void Ayni(Yapi b) { m = b.m; mv = b.mv; }
        public void Sifirla() { m = Matrix4x4.identity; mv = false; }
        public Vector3 Nokta(Vector3 q) => mv ? m.MultiplyPoint3x4(q) : q;
        public Yapi Isik(float guc, float es) { isima = guc; esik = es; return this; }

        static byte B(float v) => (byte)Mathf.Clamp(v * 255f + 0.5f, 0, 255);
        int Kos(Vector3 p, Vector3 n, Color32 c)
        {
            byte x = kemik >= 0 ? (byte)kemik : lamba != null ? (byte)Mathf.Clamp(lamba(p, n) * 127.5f, 0, 255) : (byte)0;
            k.Add(new Kose { p = p, nx = (sbyte)(n.x * 127), ny = (sbyte)(n.y * 127), nz = (sbyte)(n.z * 127), nw = (sbyte)desen, c = c, e = new Color32(x, B(isima), B(esik), B(salin)) });
            return k.Count - 1;
        }
        public void Uc(Vector3 a, Vector3 b, Vector3 c, Rk r1, Rk r2, Rk r3)
        {
            if (mv) { a = m.MultiplyPoint3x4(a); b = m.MultiplyPoint3x4(b); c = m.MultiplyPoint3x4(c); }
            var n = Vector3.Cross(b - a, c - a); float l = n.magnitude; if (l < 1e-9f) return; n /= l; byte p = B(parlak);
            int i = Kos(a, n, r1.C32(p)); Kos(b, n, r2.C32(p)); Kos(c, n, r3.C32(p)); dz.Add(i); dz.Add(i + 1); dz.Add(i + 2);
        }
        public void Uc(Vector3 a, Vector3 b, Vector3 c, Rk r) => Uc(a, b, c, r, r, r);
        /// a→b→c→d çevre; dış yüz cross(b−a, c−a) yönüdür. a,b rengi r; c,d rengi r2.
        public void Dort(Vector3 a, Vector3 b, Vector3 c, Vector3 d, Rk r, Rk r2)
        {
            if (mv) { a = m.MultiplyPoint3x4(a); b = m.MultiplyPoint3x4(b); c = m.MultiplyPoint3x4(c); d = m.MultiplyPoint3x4(d); }
            var n = Vector3.Cross(c - a, d - b); float l = n.magnitude; if (l < 1e-9f) return; n /= l; byte p = B(parlak);
            var c1 = r.C32(p); var c2 = r2.C32(p);
            int i = Kos(a, n, c1); Kos(b, n, c1); Kos(c, n, c2); Kos(d, n, c2);
            dz.Add(i); dz.Add(i + 1); dz.Add(i + 2); dz.Add(i); dz.Add(i + 2); dz.Add(i + 3);
        }
        public void Dort(Vector3 a, Vector3 b, Vector3 c, Vector3 d, Rk r) => Dort(a, b, c, d, r, r);

        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);

        /// Yumuşak gölgeli ızgara yüzey: p[i,j]; i çevre, j alttan üste. Dış yüz = du × dv. Sıfır alanlı üçgenler atlanır.
        public float[] satir;                 // Izgara satırlarının salınımı (göz kapağı)
        public Yapi Izgara(Vector3[,] p, Rk[] rk, bool kapali, bool ters = false, Rk[,] r2 = null)
        {
            int s = p.GetLength(0) - 1, t = p.GetLength(1) - 1, ilk = k.Count; byte pr = B(parlak); Vector3 mer = default; foreach (var q in p) mer += q; mer /= p.Length;
            for (int j = 0; j <= t; j++)
            {
                var c = r2 == null ? rk[Mathf.Min(j, rk.Length - 1)].C32(pr) : default; if (satir != null) salin = satir[j];
                for (int i = 0; i <= s; i++)
                {
                    if (r2 != null) c = r2[i, j].C32(pr);
                    int i0 = i > 0 ? i - 1 : kapali ? s - 1 : 0, i1 = i < s ? i + 1 : kapali ? 1 : s, j0 = j, j1 = j; var o = p[i, j];
                    while (j0 > 0 && (p[i, j0] - o).sqrMagnitude < 1e-7f) j0--; while (j1 < t && (p[i, j1] - o).sqrMagnitude < 1e-7f) j1++;
                    Vector3 du = p[i1, j] - p[i0, j], dv = p[i, j1] - p[i, j0]; if (du.sqrMagnitude < 1e-8f) { int q = j < t - j ? j1 : j0; du = p[i1, q] - p[i0, q]; }
                    var n = Vector3.Cross(du, dv); float l = n.magnitude; n = l > 1e-9f ? n / l : (o - mer).normalized; if (ters) n = -n; if (mv) { o = m.MultiplyPoint3x4(o); n = m.MultiplyVector(n); } Kos(o, n, c);
                }
            }
            for (int j = 0; j < t; j++) for (int i = 0; i < s; i++)
                { int a = ilk + j * (s + 1) + i, b = a + 1, c = b + s + 1, d = a + s + 1; if (ters) { UcD(a, c, b); UcD(a, d, c); } else { UcD(a, b, c); UcD(a, c, d); } }
            if (satir != null) { satir = null; salin = 0; }
            return this;
        }
        void UcD(int a, int b, int c) { Vector3 p = k[a].p, q = k[b].p, r = k[c].p; if (Vector3.Cross(q - p, r - p).sqrMagnitude < 1e-13f) return; dz.Add(a); dz.Add(b); dz.Add(c); }
        static float Us(float v, float e) => e == 1 ? v : (v < 0 ? -1 : 1) * Mathf.Pow(Mathf.Abs(v), e);
        /// Halkalardan yumuşak kabuk (gövde, kol, şapka, bardak…). us: 2 elips, 3–5 yuvarlak köşeli kutu. alt/ust: ucu kapat.
        public Yapi Kabuk(int s, float us, bool alt, bool ust, params Hk[] h)
        {
            int b = alt ? 1 : 0, n = h.Length + b + (ust ? 1 : 0); var p = new Vector3[s + 1, n]; var c = new Rk[n]; float e = 2 / us;
            for (int j = 0; j < h.Length; j++) { var q = h[j]; c[j + b] = q.k; for (int i = 0; i <= s; i++) { float f = (q.f0 + (q.f1 - q.f0) * i / s) * Harita.TAU; p[i, j + b] = V(Us(Mathf.Sin(f), e) * q.rx, q.y, q.oz + Us(Mathf.Cos(f), e) * q.rz); } }
            for (int i = 0; i <= s; i++) { if (alt) p[i, 0] = V(0, h[0].y, h[0].oz); if (ust) p[i, n - 1] = V(0, h[h.Length - 1].y, h[h.Length - 1].oz); }
            if (alt) c[0] = h[0].k; if (ust) c[n - 1] = h[h.Length - 1].k; return Izgara(p, c, h[0].f1 - h[0].f0 > .999f);
        }
        /// Noktalardan geçen, kalınlığı değişen yumuşak boru (xyz yer, w yarıçap).
        public Yapi Hortum(int s, Rk r, bool kapak, params Vector4[] n)
        {
            int t = n.Length, b = kapak ? 1 : 0; var p = new Vector3[s + 1, t + 2 * b]; Vector3 on = default;
            for (int j = 0; j < t; j++)
            {
                Vector3 o = n[j], T = ((Vector3)n[Mathf.Min(j + 1, t - 1)] - (Vector3)n[Mathf.Max(j - 1, 0)]).normalized, u = j == 0 ? Vector3.Cross(Mathf.Abs(T.y) > .8f ? Vector3.forward : Vector3.up, T).normalized : (on - T * Vector3.Dot(on, T)).normalized, v = Vector3.Cross(T, u); on = u;
                for (int i = 0; i <= s; i++) { float f = i * Harita.TAU / s; p[i, j + b] = o + (v * Mathf.Cos(f) - u * Mathf.Sin(f)) * n[j].w; }
            }
            if (kapak) for (int i = 0; i <= s; i++) { p[i, 0] = n[0]; p[i, t + 1] = n[t - 1]; } return Izgara(p, new[] { r }, true);
        }
        /// Yatay simit: R büyük, r küçük yarıçap (düşeyde ry).
        public Yapi Simit(float x, float yy, float z, float R, float r, float ry, int s, int q, Rk c, Vector3 don = default)
        { var p = new Vector3[s + 1, q + 1]; for (int i = 0; i <= s; i++) for (int j = 0; j <= q; j++) { float f = i * Harita.TAU / s, a = -Mathf.PI + j * Harita.TAU / q, u = R + Mathf.Cos(a) * r; p[i, j] = V(Mathf.Sin(f) * u, Mathf.Sin(a) * ry, Mathf.Cos(f) * u); } return At(x, yy, z, don, () => Izgara(p, new[] { c }, true)); }
        /// +z'ye bakan bombeli pul (göz, düğme, amblem). ic > 0 ise ortası delik çember.
        public Yapi Pul(float x, float yy, float z, float rx, float ry, float h, Rk c, int s = 8, float ic = 0)
        {
            byte pr = B(parlak); var c1 = c.C32(pr); int ilk = k.Count; void Ekle(Vector3 p, Vector3 n) { if (mv) { p = m.MultiplyPoint3x4(p); n = m.MultiplyVector(n); } Kos(p, n.normalized, c1); }
            if (ic <= 0) Ekle(V(x, yy, z + h), Vector3.forward); for (int i = 0; i <= s; i++) { float f = i * Harita.TAU / s, a = Mathf.Sin(f), b = Mathf.Cos(f); Ekle(V(x + a * rx, yy + b * ry, z), V(a * h * 14, b * h * 14, 1)); if (ic > 0) Ekle(V(x + a * rx * ic, yy + b * ry * ic, z + h), Vector3.forward); }
            for (int i = 0; i < s; i++) { if (ic <= 0) { dz.Add(ilk); dz.Add(ilk + i + 2); dz.Add(ilk + i + 1); } else { int a = ilk + i * 2; dz.Add(a); dz.Add(a + 1); dz.Add(a + 2); dz.Add(a + 1); dz.Add(a + 3); dz.Add(a + 2); } } return this;
        }

        public Yapi Kutu(float x, float y, float z, float w, float h, float d, Rk r, Ay o = default)
        {
            if (o.don.HasValue) { var q = o.don.Value; o.don = null; return At(x, y, z, q, () => Kutu(0, 0, 0, w, h, d, r, o)); }
            float a = w / 2, b = d / 2, e = a * (o.tx ?? 1), f = b * (o.tz ?? 1), y0 = y - h / 2, y1 = y + h / 2; Rk al = o.alt ?? r;
            Vector3 A = V(x - a, y0, z + b), B = V(x + a, y0, z + b), C = V(x + a, y0, z - b), D = V(x - a, y0, z - b);
            Vector3 E = V(x - e + o.ox, y1, z + f + o.oz), F = V(x + e + o.ox, y1, z + f + o.oz), G = V(x + e + o.ox, y1, z - f + o.oz), H = V(x - e + o.ox, y1, z - f + o.oz);
            Dort(A, B, F, E, al, r); Dort(B, C, G, F, al, r); Dort(C, D, H, G, al, r); Dort(D, A, E, H, al, r);
            Dort(E, F, G, H, o.ust ?? r); if (!o.tabansiz) Dort(D, C, B, A, al);
            return this;
        }
        /// Dikey silindir/koni: r0 alt, r1 üst yarıçap.
        public Yapi Silindir(float x, float y, float z, float r0, float r1, float h, int s, Rk r, Ay o = default)
        {
            if (o.don.HasValue) { var q = o.don.Value; o.don = null; return At(x, y, z, q, () => Silindir(0, 0, 0, r0, r1, h, s, r, o)); }
            float y0 = y - h / 2, y1 = y + h / 2; Rk al = o.alt ?? r;
            for (int i = 0; i < s; i++)
            {
                float a = i / (float)s * Harita.TAU, b = (i + 1) / (float)s * Harita.TAU, sa = Mathf.Sin(a), ca = Mathf.Cos(a), sb = Mathf.Sin(b), cb = Mathf.Cos(b);
                Vector3 A = V(x + sa * r0, y0, z + ca * r0), B = V(x + sb * r0, y0, z + cb * r0), C = V(x + sb * r1, y1, z + cb * r1), E = V(x + sa * r1, y1, z + ca * r1), T = V(x, y1, z);
                if (r1 > 0) Dort(A, B, C, E, al, r); else Uc(A, B, T, al, al, r);
                if (r1 > 0 && !o.acik) Uc(T, E, C, o.ust ?? r);
                if (!o.acik) Uc(V(x, y0, z), B, A, al);
            }
            return this;
        }
        /// Elipsoit. s: dilim, t: halka, u0..u1: dikey aralık (0 tepe, 1 dip), f0..f1: çevre aralığı.
        public Yapi Kure(float x, float y, float z, float rx, float ry, float rz, Rk r, Ay o = default)
        {
            if (o.don.HasValue) { var q = o.don.Value; o.don = null; return At(x, y, z, q, () => Kure(0, 0, 0, rx, ry, rz, r, o)); }
            int s = o.s > 0 ? o.s : 8, t = o.t > 0 ? o.t : 5; float u0 = o.u0, u1 = o.u1 ?? 1, f0 = o.f0, f1 = o.f1 ?? 1; Rk al = o.alt ?? r;
            if (o.yum)
            {
                var g = new Vector3[s + 1, t + 1]; var c = new Rk[t + 1]; for (int j = 0; j <= t; j++) { float th = (u1 + (u0 - u1) * j / t) * Mathf.PI, q = Mathf.Sin(th); c[j] = Rk.Karis(al, r, j / (float)t); for (int i = 0; i <= s; i++) { float ph = (f0 + (f1 - f0) * i / s) * Harita.TAU; g[i, j] = V(x + Mathf.Sin(ph) * q * rx, y + Mathf.Cos(th) * ry, z + Mathf.Cos(ph) * q * rz); } }
                return Izgara(g, c, f1 - f0 > .999f);
            }
            Vector3 P(int i, int j) { float th = (u0 + (u1 - u0) * j / t) * Mathf.PI, ph = (f0 + (f1 - f0) * i / s) * Harita.TAU, q = Mathf.Sin(th); return V(x + Mathf.Sin(ph) * q * rx, y + Mathf.Cos(th) * ry, z + Mathf.Cos(ph) * q * rz); }
            for (int j = 0; j < t; j++)
            {
                Rk k0 = Rk.Karis(r, al, j / (float)t), k1 = Rk.Karis(r, al, (j + 1) / (float)t);
                bool tepe = u0 <= 0 && j == 0, dip = u1 >= 1 && j == t - 1;
                for (int i = 0; i < s; i++)
                {
                    Vector3 A = P(i, j + 1), B = P(i + 1, j + 1), C = P(i + 1, j), E = P(i, j);
                    if (tepe) Uc(A, B, C, k1, k1, k0); else if (dip) Uc(A, C, E, k1, k0, k0); else Dort(A, B, C, E, k1, k0);
                }
            }
            return this;
        }
        /// Üçgen çatı: mahya x boyunca.
        public Yapi Cati(float x, float y, float z, float w, float h, float d, Rk r, Ay o = default)
        {
            if (o.don.HasValue) { var q = o.don.Value; o.don = null; return At(x, y, z, q, () => Cati(0, 0, 0, w, h, d, r, o)); }
            float a = w / 2, b = d / 2, i = o.kirma ? Mathf.Min(a * 0.9f, b * 0.95f) : 0; Rk r2 = o.ust ?? r, yn = o.yan ?? r;
            Vector3 A = V(x - a, y, z + b), B = V(x + a, y, z + b), C = V(x + a, y, z - b), E = V(x - a, y, z - b), M = V(x - a + i, y + h, z), N = V(x + a - i, y + h, z);
            Dort(A, B, N, M, r, r2); Dort(C, E, M, N, r, r2); Uc(B, C, N, yn, yn, r2); Uc(E, A, M, yn, yn, r2); Dort(E, C, B, A, r * 0.5f);
            return this;
        }
        public Yapi Boru(Vector3 a, Vector3 b, float r, Rk c, int s = 5)
        {
            var v = b - a; float l = v.magnitude; if (l < 1e-5f) return this;
            var e = m; var ev = mv; var yeni = Matrix4x4.TRS((a + b) * 0.5f, Quaternion.FromToRotation(Vector3.up, v / l), Vector3.one); m = mv ? m * yeni : yeni; mv = true;
            Silindir(0, 0, 0, r, r, l, s, c, new Ay { acik = r < 0.03f }); m = e; mv = ev; return this;
        }
        public Yapi Boru(float ax, float ay, float az, float bx, float by, float bz, float r, Rk c, int s = 5) => Boru(V(ax, ay, az), V(bx, by, bz), r, c, s);

        static readonly VertexAttributeDescriptor[] Duzen = {
            new VertexAttributeDescriptor(VertexAttribute.Position, VertexAttributeFormat.Float32, 3),
            new VertexAttributeDescriptor(VertexAttribute.Normal, VertexAttributeFormat.SNorm8, 4),
            new VertexAttributeDescriptor(VertexAttribute.Color, VertexAttributeFormat.UNorm8, 4),
            new VertexAttributeDescriptor(VertexAttribute.TexCoord0, VertexAttributeFormat.UNorm8, 4) };

        public Mesh Ag(string ad = "Yapi", float genis = 0)
        {
            var g = new Mesh { name = ad }; int vn = k.Count; if (vn == 0) return g;
            const MeshUpdateFlags F = MeshUpdateFlags.DontValidateIndices | MeshUpdateFlags.DontRecalculateBounds | MeshUpdateFlags.DontNotifyMeshUsers;
            g.SetVertexBufferParams(vn, Duzen); g.SetVertexBufferData(k, 0, 0, vn, 0, F);
            g.indexFormat = vn > 65000 ? IndexFormat.UInt32 : IndexFormat.UInt16;
            g.SetIndices(dz, MeshTopology.Triangles, 0, false); g.RecalculateBounds();
            if (genis > 0) { var b = g.bounds; b.Expand(genis); g.bounds = b; }
            g.UploadMeshData(true); k.Clear(); dz.Clear(); return g;
        }
    }
}
