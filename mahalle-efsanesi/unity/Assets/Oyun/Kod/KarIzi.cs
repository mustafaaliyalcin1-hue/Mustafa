using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Karda kalan izler: ayak izleri ve teker çizgileri. Oyuncunun izleri uzun süre kalır; çevredeki yayalar, arabalar ve motorlar da iz bırakır. Kar eriyince izler de gider.
    public static class KarIzi
    {
        /// Parça parça ağ: yalnız yazılan parça yeniden yollanır.
        sealed class Defter
        {
            const int P = 300; readonly int N; readonly Vector3[][] v; readonly Color32[][] c; readonly Mesh[] ag; readonly float[] t, koyu; readonly int[] no; readonly bool[] deg; readonly MeshRenderer[] r; int son = -1, say; readonly float omur; int eski;
            public Defter(int parca, float omur)
            {
                N = parca * P; this.omur = omur; v = new Vector3[parca][]; c = new Color32[parca][]; ag = new Mesh[parca]; r = new MeshRenderer[parca]; deg = new bool[parca]; t = new float[N]; koyu = new float[N]; no = new int[N]; var u = new Vector4[P * 4]; var ix = new int[P * 6];
                for (int i = 0; i < P; i++) { int k = i * 4, q = i * 6; ix[q] = k; ix[q + 1] = k + 1; ix[q + 2] = k + 2; ix[q + 3] = k; ix[q + 4] = k + 2; ix[q + 5] = k + 3; }
                for (int p = 0; p < parca; p++) { v[p] = new Vector3[P * 4]; c[p] = new Color32[P * 4]; ag[p] = new Mesh { name = "KarIzi" }; ag[p].MarkDynamic(); ag[p].vertices = v[p]; ag[p].colors32 = c[p]; ag[p].SetUVs(0, u); ag[p].SetIndices(ix, MeshTopology.Triangles, 0, false); ag[p].bounds = new Bounds(Vector3.zero, Vector3.one * 4000); r[p] = Cizim.Koy("KarIzi", ag[p], Cizim.parca, false, false); r[p].enabled = false; }
                uvs = new Vector4[parca][]; for (int p = 0; p < parca; p++) uvs[p] = new Vector4[P * 4];
            }
            readonly Vector4[][] uvs;
            public int Yeni(bool ayak, float k) { son = (son + 1) % N; int p = son / P, q = son % P * 4; no[son] = ++say; t[son] = omur; koyu[son] = k; var u = uvs[p]; float b = ayak ? 1 : 0; u[q] = new Vector4(-1, -b, 0, 0); u[q + 1] = new Vector4(-1, b, 0, 0); u[q + 2] = new Vector4(1, b, 0, 0); u[q + 3] = new Vector4(1, -b, 0, 0); Renk(son); return son; }
            public int No(int i) => i < 0 ? -1 : no[i];
            public void Kose(int i, Vector3 a, Vector3 b, Vector3 d, Vector3 e) { int p = i / P, q = i % P * 4; var w = v[p]; w[q] = a; w[q + 1] = b; w[q + 2] = d; w[q + 3] = e; deg[p] = true; }
            void Renk(int i) { int p = i / P, q = i % P * 4; byte a = (byte)(235 * koyu[i] * Mathf.Clamp01(t[i] / (omur * .35f)) * guc); var d = c[p]; d[q] = d[q + 1] = d[q + 2] = d[q + 3] = new Color32(104, 118, 142, a); deg[p] = true; }
            /// Eskitme: her çağrıda bir parça.
            public void Eskit(float dt) { int p = eski; eski = (eski + 1) % ag.Length; bool var_ = false; for (int i = p * P; i < (p + 1) * P; i++) { if (t[i] <= 0) continue; t[i] -= dt * ag.Length; if (t[i] <= 0) { int q = i % P * 4; v[p][q] = v[p][q + 1] = v[p][q + 2] = v[p][q + 3] = default; deg[p] = true; } else { Renk(i); var_ = true; } } if (r[p].enabled != var_) r[p].enabled = var_; }
            public void Bas() { for (int p = 0; p < ag.Length; p++) if (deg[p]) { deg[p] = false; ag[p].vertices = v[p]; ag[p].colors32 = c[p]; ag[p].SetUVs(0, uvs[p]); r[p].enabled = true; } }
            public void Sil() { System.Array.Clear(t, 0, N); for (int p = 0; p < ag.Length; p++) { System.Array.Clear(v[p], 0, v[p].Length); deg[p] = true; } Bas(); foreach (var q in r) q.enabled = false; }
            public int Sayi { get { int n = 0; for (int i = 0; i < N; i++) if (t[i] > 0) n++; return n; } }
        }
        sealed class Iz_ { public float x = 1e9f, z; public int ayak = 1; public Vector3 a0, b0, sA, sB; public Vector2 yon; public int dilim = -1, no; public bool bagli; public float boy; public int kare; }
        static Defter ben, el; static readonly Dictionary<object, Iz_[]> kisi = new Dictionary<object, Iz_[]>(); static float guc, eskiT; static readonly object BEN = new object(), TEKER = new object();
        public static int Ayak, Teker; public static bool Var => guc > .15f;

        public static void Kur() { ben = new Defter(6, 240); el = new Defter(8, 90); Olay.Dinle("oyunBasladi", Sil); Test.Deger("karizi", () => ben.Sayi); Test.Deger("karizel", () => el.Sayi); Test.Deger("karayak", () => Ayak); }
        public static void Sil() { ben.Sil(); el.Sil(); kisi.Clear(); Ayak = Teker = 0; }
        static Iz_ Al(object k, int i) { if (!kisi.TryGetValue(k, out var d)) kisi[k] = d = new[] { new Iz_(), new Iz_(), new Iz_(), new Iz_() }; return d[i]; }
        static float H(float x, float z) => Basamak.Yer(x, z) + .03f;
        static bool Karli(float x, float z) => !(z > 122 && Zemin(x, z) < DENIZ + .5f);

        /// Yürüyen birinin adımı: adım boyu hıza göredir, sağ-sol değişir.
        static void Yurudu(object k, Defter d, float x, float z, float yon, float v)
        {
            var o = Al(k, 0); float dx = x - o.x, dz = z - o.z, u = Hip(dx, dz), boy = Mathf.Clamp(3.14f * v / (4.2f + 1.75f * v), .42f, 1.3f); if (u > 6) { o.x = x; o.z = z; return; } if (u < boy) return; o.x = x; o.z = z; o.ayak = -o.ayak; if (!Karli(x, z)) return;
            float s = Mathf.Sin(yon), c = Mathf.Cos(yon), kx = x + c * o.ayak * .11f, kz = z - s * o.ayak * .11f, L = v > 4 ? .24f : .2f; const float W = .1f; Vector3 N(float f, float y) { float px = kx + s * f + c * y, pz = kz + c * f - s * y; return new Vector3(px, H(px, pz), pz); }
            int i = d.Yeni(true, 1); d.Kose(i, N(-L, -W), N(L, -W), N(L, W), N(-L, W)); if (k == BEN) Ayak++;
        }
        /// Tekerin çizgisi: yön değişmedikçe son dilim uzar, böylece az parçayla uzun iz kalır.
        static void Dondu(object k, int teker, Defter d, float x, float z, float yari, float enUzun)
        {
            var o = Al(k, teker); o.kare = G.kare; if (!Karli(x, z)) { o.bagli = false; return; } if (!o.bagli) { o.bagli = true; o.x = x; o.z = z; o.dilim = -1; o.yon = default; return; }
            float dx = x - o.x, dz = z - o.z, u = Hip(dx, dz); if (u > 9) { o.x = x; o.z = z; o.dilim = -1; o.yon = default; return; } if (u < .42f) return; dx /= u; dz /= u; float nx = dz * yari, nz = -dx * yari; Vector3 a = new Vector3(x - nx, H(x - nx, z - nz), z - nz), b = new Vector3(x + nx, H(x + nx, z + nz), z + nz);
            bool duz = o.dilim >= 0 && d.No(o.dilim) == o.no && o.yon.x * dx + o.yon.y * dz > .9995f && o.boy + u < enUzun; if (o.yon == default) { o.a0 = new Vector3(o.x - nx, H(o.x - nx, o.z - nz), o.z - nz); o.b0 = new Vector3(o.x + nx, H(o.x + nx, o.z + nz), o.z + nz); }
            if (!duz) { if (o.dilim >= 0) { o.a0 = o.sA; o.b0 = o.sB; } o.dilim = d.Yeni(false, .8f); o.no = d.No(o.dilim); o.boy = 0; o.yon = new Vector2(dx, dz); Teker++; }
            o.boy += u; d.Kose(o.dilim, o.a0, a, b, o.b0); o.sA = a; o.sB = b; o.x = x; o.z = z;
        }
        static void Kopar(object k) { if (kisi.TryGetValue(k, out var d)) foreach (var o in d) o.bagli = false; }

        public static void Adim(float dt)
        {
            float g = Mathf.Clamp01((Hava.ortu - .3f) / .5f); if (g <= 0) { if (guc > 0) { guc = 0; Sil(); } return; } guc = g; if ((eskiT += dt) > .12f) { ben.Eskit(eskiT); el.Eskit(eskiT); eskiT = 0; } if (G.icerde || g < .15f) { ben.Bas(); el.Bas(); return; }
            // oyuncu
            if (Oyuncu.mod == Mod.Yaya && Oyuncu.sirt == null && !Oyuncu.havada && Oyuncu.hiz > .4f) Yurudu(BEN, ben, Oyuncu.x, Oyuncu.z, Oyuncu.yon, Oyuncu.hiz);
            if (Motor.Var && !Motor.havada && Mathf.Abs(Motor.hiz) + Mathf.Abs(Motor.vx) + Mathf.Abs(Motor.vz) > .3f) { float s = Mathf.Sin(Motor.yon), c = Mathf.Cos(Motor.yon), ar = Motor.D.arka, on = Motor.D.on; if (Motor.Araba) for (int i = 0; i < 2; i++) { float q = (i * 2 - 1) * Motor.D.ara; Dondu(TEKER, i, ben, Motor.x + s * ar + c * q, Motor.z + c * ar - s * q, .1f, 4); if (Motor.drift) Dondu(TEKER, 2 + i, ben, Motor.x + s * on + c * q, Motor.z + c * on - s * q, .1f, 4); } else { Dondu(TEKER, 0, ben, Motor.x + s * ar, Motor.z + c * ar, .075f, 4); if (Motor.drift) Dondu(TEKER, 1, ben, Motor.x + s * on, Motor.z + c * on, .06f, 4); else Al(TEKER, 1).bagli = false; } } else Kopar(TEKER);
            // çevre: her karede bir kısmı
            float ox = Oyuncu.x, oz = Oyuncu.z; int kr = G.kare;
            for (int i = 0; i < Trafik.arabalar.Count; i++) { var a = Trafik.arabalar[i]; if (!a.acik && !a.ozel || a.v < .3f || Hip(a.x - ox, a.z - oz) > 62) { Kopar(a); continue; } float s = Mathf.Sin(a.yon), c = Mathf.Cos(a.yon), w = a.o.w * .5f - .17f; for (int q = 0; q < 2; q++) { float y = (q * 2 - 1) * w; Dondu(a, q, el, a.x + s * a.o.arka + c * y, a.z + c * a.o.arka - s * y, .1f, 5); } }
            for (int i = 0; i < Bot.hepsi.Count; i++) { var b = Bot.hepsi[i]; if (Mathf.Abs(b.v) < .3f || Hip(b.x - ox, b.z - oz) > 60) { Kopar(b); continue; } Dondu(b, 0, el, b.x + Mathf.Sin(b.yon) * b.D.arka, b.z + Mathf.Cos(b.yon) * b.D.arka, .075f, 4); }
            for (int i = kr & 1; i < Yayalar.hepsi.Count; i += 2) { var y = Yayalar.hepsi[i]; if (y.acik && Hip(y.x - ox, y.z - oz) < 40) Yurudu(y, el, y.x, y.z, y.yon, 1.3f); }
            for (int i = 0; i < Oda.kisiler.Count; i++) { var a = Oda.kisiler[i]; if (a.yerVar && a.mod == OdaMod.Yaya && !a.Var(Arkadas.HAVADA) && Hip(a.x - ox, a.z - oz) < 60) Yurudu(a, el, a.x, a.z, a.yon, Mathf.Max(1.3f, a.Hiz)); }
            ben.Bas(); el.Bas();
        }
    }
}
