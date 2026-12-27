using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;
using Random = UnityEngine.Random;

namespace Mahalle
{
    /// Kedi. sahipli=true: yerini/hızını başka sistem sürer, burası yalnızca canlandırıp çizer.
    public class KediN
    {
        public Nesne n; public float x, y, z, yon, hiz; public bool sahipli, otur; public Vector3 Yer => new Vector3(x, y, z);
        internal bool benim, gitti; internal int hal; internal float ex, ez, eyon, faz, t, hx, hz, tk, sonY, sonX; internal Func<Vector3> yerF;
    }

    /// Kediler, güvercin sürüleri, martılar ve oyuncunun kuşları.
    public static class Hayvanlar
    {
        public static readonly List<KediN> kediler = new List<KediN>();
        /// Oyuncunun kuşları şu an havada mı; son uçuşta atılan takla sayısı.
        public static bool kusHavada; public static int taklaSay;
        internal static bool olc; internal static double olcT, olcM;
        const int OTUR = 0, YALAN = 1, GERIN = 2, YURU = 3, KAC = 4, UYU = 5, SEV = 6; static float CIZ = 75; static Vector3 kp; static Nokta nk; static KediN sevK; static bool ic;
        static readonly (float x, float z, float yon, int renk)[] KEDI = { (-21.2f, 4.9f, .3f, 0xd98f3e), (31.5f, 5, -.4f, 0xe9e4da), (-4.6f, 4.6f, .2f, 0x8a7358), (20, 33, 1.2f, 0x2a282e), (85.4f, 119.9f, 1.6f, 0x7d8088), (26.4f, 126.5f, .6f, 0xc9a06a), (-27, -101, 2.4f, 0xb9693a), (51, 119.5f, -1, 0x55504c) };
        static readonly string[] MIR = { "Mırrr…", "Mır mır…", "Mırrr. Bir daha.", "Mrrr… Sağ kulak.", "Mır. Tamam, yeter." };

        public static void Kur()
        {
            CIZ = Kalite.duzey == 0 || Girdi.mobil ? 50 : 75; foreach (var (x, z, yon, renk) in KEDI) { var k = KediEkle(renk, x, z); k.sahipli = false; k.benim = true; k.ex = x; k.ez = z; k.yon = k.eyon = yon; k.otur = true; k.t = Random.Range(2f, 9f); k.hal = kediler.Count % 3 == 0 ? UYU : OTUR; }
            nk = Kisiler.NoktaEkle(new Nokta { x = -9999, z = -9999, r = 1.75f, yazi = () => sevK != null ? "Kediyi sev" : null, sahne = () => Sev(sevK) }); KusKur();
            Olay.Dinle("oyunBasladi", () => { foreach (var k in kediler) if (k.benim) { k.sahipli = false; k.x = k.ex; k.z = k.ez; k.y = Zemin(k.x, k.z); k.yon = k.eyon; k.hal = OTUR; k.otur = true; k.hiz = 0; k.t = Random.Range(3f, 9f); } ucT = 0; kusHavada = false; });
            Olay.Dinle("silahSesi", () => { foreach (var s in suruler) if (s.tur < 2 && G.Uzak(s.m.x, s.m.z) < 60) Kalk(s); });
            Olay.Dinle("korna", () => { foreach (var s in suruler) if (s.tur < 2 && G.Uzak(s.m.x, s.m.z) < 17) Kalk(s); }); TestKur();
        }
        public static KediN KediEkle(Rk renk, float x, float z) { var k = new KediN { n = new Nesne("Kedi", Arac.Kedi(renk)), x = x, z = z, y = Zemin(x, z), sahipli = true, faz = x }; k.sonX = x; k.yerF = () => new Vector3(k.x, k.y - 1.25f, k.z); kediler.Add(k); return k; }
        /// Köpek yaklaştı: yakındaki ilk kediyi kaçırır; kaçan varsa true.
        public static bool Urkut(float x, float z, float r, out Vector3 yer) { yer = default; foreach (var k in kediler) { if (!k.benim || k.sahipli || k.hal == KAC || Harita.Hip(k.x - x, k.z - z) > r) continue; KediKac(k, x - k.x, z - k.z); yer = new Vector3(k.hx, k.y, k.hz); return true; } return false; }
        /// KediEkle ile gelen kediyi kaldırır.
        public static void KediSil(KediN k) { if (k == null || k.benim) return; kediler.Remove(k); k.n.Sil(); }
        public static void Adim(float dt) { if (!olc) { AdimIc(dt); return; } long a = System.Diagnostics.Stopwatch.GetTimestamp(); AdimIc(dt); double m = (System.Diagnostics.Stopwatch.GetTimestamp() - a) * 1000.0 / System.Diagnostics.Stopwatch.Frequency; olcT += m; if (m > olcM) olcM = m; }
        static void AdimIc(float dt)
        {
            kp = Oyun.kam.transform.position; if (G.icerde) { if (!ic) { ic = true; for (int i = 0; i < kediler.Count; i++) if (kediler[i].benim) kediler[i].n.Acik = false; for (int i = 0; i < suruler.Count; i++) for (int j = 0; j < suruler[i].n.Length; j++) suruler[i].n[j].Acik = false; sevK = null; nk.x = nk.z = -9999; } for (int i = 0; i < kediler.Count; i++) if (!kediler[i].benim) KediCiz(kediler[i], dt); return; } ic = false;
            for (int i = 0; i < kediler.Count; i++) { var k = kediler[i]; if (k.benim && !k.sahipli) KediAdim(k, dt); KediCiz(k, dt); } KediNokta(); for (int i = 0; i < suruler.Count; i++) SuruAdim(suruler[i], dt);
        }

        // ---- Kediler
        static void Gec(KediN k, int hal, float t) { k.hal = hal; k.t = t; k.otur = hal == OTUR || hal == YALAN || hal == SEV; k.tk = 0; if (hal != YURU && hal != KAC) k.hiz = 0; }
        static void KediAdim(KediN k, float dt)
        {
            float ox = Oyuncu.x - k.x, oz = Oyuncu.z - k.z, d2 = ox * ox + oz * oz; if (d2 > 14000) return; k.t -= dt; bool mo = G.basladi && Oyuncu.mod == Mod.Motor; float v = !G.basladi ? 0 : mo ? Hip(Motor.vx, Motor.vz) : Oyuncu.hiz;
            if (k.gitti || Hip(k.x - k.ex, k.z - k.ez) > 16 && k.hal != KAC) { k.gitti = false; if (d2 > 900) { k.x = k.ex; k.z = k.ez; k.y = Zemin(k.x, k.z); Gec(k, OTUR, 4); } else if (k.hal != YURU) { Gec(k, YURU, 20); k.hx = k.ex; k.hz = k.ez; } }
            if (k.hal != KAC && k.hal != SEV && v > (mo ? 4 : 5.4f) && d2 < (mo ? 40 : 5) && -(ox * (mo ? Motor.vx : Oyuncu.vx) + oz * (mo ? Motor.vz : Oyuncu.vz)) > 0) KediKac(k, ox, oz);
            if (k.hal == YURU || k.hal == KAC)
            {
                float dx = k.hx - k.x, dz = k.hz - k.z, m = Hip(dx, dz), hz = k.hal == KAC ? 5.5f : 1; if (m < .25f || k.t <= 0 || k.tk > 1.2f) { if (k.hal == KAC) Gec(k, OTUR, Random.Range(5f, 9f)); else if (m < .3f && Hip(k.ex - k.x, k.ez - k.z) < .6f) { k.eyon = k.yon; Gec(k, Random.value < .4f ? GERIN : OTUR, Random.Range(2f, 9f)); } else Gec(k, OTUR, Random.Range(4f, 12f)); return; }
                k.yon += AciFark(k.yon, Mathf.Atan2(dx, dz)) * (1 - Mathf.Exp(-dt * 9)); k.hiz = Mathf.MoveTowards(k.hiz, hz, dt * (k.hal == KAC ? 22 : 3)); float ex = k.x, ez = k.z; k.x += Mathf.Sin(k.yon) * k.hiz * dt; k.z += Mathf.Cos(k.yon) * k.hiz * dt; Carp(ref k.x, ref k.z, .15f, k.y + .05f); if (Hip(k.x - ex, k.z - ez) < k.hiz * dt * .3f) k.tk += dt; k.y = Mathf.Lerp(k.y, Zemin(k.x, k.z), 1 - Mathf.Exp(-dt * 16)); return;
            }
            if (k.t > 0) return; float u = Random.value; if (k.hal == UYU) Gec(k, GERIN, 2.2f); else if (u < .3f) Gec(k, YALAN, Random.Range(4f, 8f)); else if (u < .4f) Gec(k, GERIN, 2.2f); else if (u < .6f) Gec(k, UYU, Random.Range(12f, 30f)); else if (u < .82f) Gec(k, OTUR, Random.Range(5f, 12f));
            else { for (int i = 0; i < 6; i++) { float a = Random.value * TAU, r = Random.Range(1f, 2.6f), x = k.ex + Mathf.Sin(a) * r, z = k.ez + Mathf.Cos(a) * r; if (YolUzak(x, z) < 4.2f && z < 112 || !Bos(x, z, .2f)) continue; k.hx = x; k.hz = z; Gec(k, YURU, 7); return; } Gec(k, OTUR, 5); }
        }
        public static bool Bos(float x, float z, float r) { float a = x, b = z; Carp(ref a, ref b, r, Zemin(x, z) + .05f); return Mathf.Abs(a - x) + Mathf.Abs(b - z) < .005f; }
        static void KediKac(KediN k, float ox, float oz) { float a = Mathf.Atan2(-ox, -oz), en = -1; for (int i = 0; i < 7; i++) { float b = a + (i % 2 == 0 ? 1 : -1) * ((i + 1) / 2) * .5f, r = 5, x = k.x + Mathf.Sin(b) * r, z = k.z + Mathf.Cos(b) * r, s = (Bos(x, z, .2f) ? 2 : 0) + (YolUzak(x, z) > 4.2f ? 2 : 0) - i * .1f; if (s > en) { en = s; k.hx = x; k.hz = z; } } Gec(k, KAC, 1.4f); if (G.Uzak(k.x, k.z) < 25) Ses.Cal("miyav", .6f, k.Yer); }
        static void Dn(Matrix4x4[] m, int b, float ox, float oy, float oz, float x, float y = 0, float z = 0) { var o = new Vector3(ox, oy, oz); m[b] = m[b] * Matrix4x4.TRS(o, Quaternion.Euler(x, y, z), Vector3.one) * Matrix4x4.Translate(-o); }
        static void KediCiz(KediN k, float dt)
        {
            if (k.benim && !k.sahipli) { float dx = k.x - kp.x, dz = k.z - kp.z; k.n.Acik = dx * dx + dz * dz < CIZ * CIZ; } else if (k.benim) k.n.Acik = true;
            if (k.sahipli) { k.gitti = k.benim; if (k.y == k.sonY && k.x != k.sonX) k.y = Mathf.Lerp(k.y, Zemin(k.x, k.z), 1 - Mathf.Exp(-dt * 14)); k.sonY = k.y; k.sonX = k.x; } if (!k.n.Acik) return; k.n.Koy(k.x, k.y, k.z, k.yon); k.faz += dt * (1.4f + k.hiz * (k.hiz > 2.5f ? 3.4f : 8)); if (!k.n.Gorunuyor) return; float t = G.t + k.ex * .7f; var m = k.n.m;
            Arac.KediKemik(m, k.faz, k.hiz > .05f ? Mathf.Clamp(k.hiz, .45f, 1.25f) : 0, k.otur, Mathf.Sin(t * .7f) * (k.hiz > .3f ? .2f : 1)); if (k.sahipli) { k.n.Yaz(dt); return; }
            if (k.hal == YALAN) { Dn(m, 1, .05f, .17f, .13f, -62 + Mathf.Sin(t * 6) * 9); Dn(m, 5, 0, .32f, .18f, 24 + Mathf.Sin(t * 6) * 12, 14); }
            else if (k.hal == GERIN || k.hal == UYU)
            {
                bool g = k.hal == GERIN; float u = g ? Mathf.Sin(Mathf.Clamp01(1 - k.t / 2.2f) * Mathf.PI) : 1; var o = new Vector3(0, .17f, -.14f); var b = g ? Matrix4x4.TRS(o, Quaternion.Euler(20 * u, 0, 0), Vector3.one) * Matrix4x4.Translate(-o) : Matrix4x4.TRS(new Vector3(0, -.1f + Mathf.Sin(t * 1.7f) * .004f, 0), Quaternion.identity, new Vector3(1.05f, 1, .97f)); for (int i = 0; i < 7; i++) m[i] = b * m[i];
                for (int q = 0; q < 2; q++) { float x = q == 0 ? .05f : -.05f; Dn(m, 1 + q, x, .17f, .13f, g ? -62 * u : -78); Dn(m, 3 + q, x, .17f, -.14f, g ? -20 * u : 76); } Dn(m, 5, 0, .32f, .18f, g ? -26 * u : 24, g ? 0 : 26); Dn(m, 6, 0, .28f, -.18f, g ? -30 * u : 40, g ? 0 : 60);
            }
            else if (k.hal == SEV) { Dn(m, 5, 0, .32f, .18f, -26 + Mathf.Sin(t * 5) * 7, 0, Mathf.Sin(t * 3.4f) * 16); Dn(m, 6, 0, .28f, -.18f, 0, Mathf.Sin(t * 4) * 25); } k.n.Yaz(dt);
        }
        static void KediNokta()
        {
            if ((G.kare & 7) == 5) { sevK = null; if (G.basladi && G.OyuncuOzgur && Oyuncu.mod == Mod.Yaya && !Kavga.aktif && G.isAdi == null) { float e = 1.75f; for (int i = 0; i < kediler.Count; i++) { var k = kediler[i]; if (!k.benim || k.sahipli || k.hal == KAC || !k.n.Acik) continue; float d = G.Uzak(k.x, k.z); if (d < e) { e = d; sevK = k; } } } }
            if (sevK != null) { nk.x = sevK.x; nk.z = sevK.z; } else nk.x = nk.z = -9999;
        }
        static IEnumerator Sev(KediN k)
        {
            if (k == null || G.kilit) yield break; sevK = null; G.kilit = true; Gec(k, SEV, 4.5f); float a = Mathf.Atan2(k.x - Oyuncu.x, k.z - Oyuncu.z); Oyuncu.hedefYon = a; float t = 0; bool ses = false;
            try { while (t < 2.1f) { t += Time.deltaTime; k.yon += AciFark(k.yon, a + Mathf.PI) * (1 - Mathf.Exp(-Time.deltaTime * 5)); Oyuncu.ozel = t > .25f && t < 1.9f ? Poz.El : (Poz?)null; if (!ses && t > .5f) { ses = true; Ses.Cal("mirla", .8f, k.Yer); Konusma.Balon(k.yerF, MIR[Random.Range(0, MIR.Length)], 1.8f); } yield return null; } }
            finally { Oyuncu.ozel = null; Oyuncu.hedefYon = null; G.kilit = false; } if (G.Soguk("kedisev") <= 0) { G.Sogut("kedisev", 24 - G.k.saat); G.Itibar(1, "Kediyi sevdin"); }
        }

        // ---- Kuşlar: dört kuş tek çizim (4 kemik × 4)
        sealed class Kb { public Vector3 p, v, yer; public float yon, faz, t, R, H, ofs, gaga, takla, boy = 1, yat; public int hal; public bool var = true; }   // hal: 0 yerde, 1 havada, 2 konuyor, 3 kalkacak
        sealed class Suru { public int tur; public Vector3 m; public Nesne[] n; public Kb[] k; public float aci, t, don = .95f; public bool uc; }   // tur: 0 park, 1 cami, 2 martı, 3 oyuncunun kuşları
        static readonly List<Suru> suruler = new List<Suru>(); static Suru oyn; static float ucT, taklaT, sayT; static readonly Matrix4x4[] km = new Matrix4x4[4];
        static readonly Rk[] GUV = { 0x8c93a0, 0x747b8a, 0x9aa0aa, 0x6a6f7c }, OYN = { 0xf0ece2, 0xb5673a, 0x3a3d48, 0x9aa0aa, 0xd9b48a, 0x6a5a78 };
        internal static Mesh KusAg(Rk[] renk, int bas, bool marti)
        {
            var y = new Yapi(); for (int i = 0; i < 4; i++)
            {
                Rk r = marti ? 0xf4f3ee : renk[(bas + i) % renk.Length], kn = marti ? 0xa9b1ba : r, uc = marti ? 0x2b2d33 : r * .6f; int b = i * 4; float g = marti ? 1.55f : 1; y.kemik = b; y.Kure(0, .1f, 0, .07f, .07f, .13f, r, new Ay { s = 7, t = 4 }); y.Kutu(0, .11f, -.17f, .07f, .015f, .12f, marti ? r : r * .8f); for (int q = -1; q <= 1; q += 2) y.Kutu(.025f * q, .02f, .02f, .01f, .05f, .01f, marti ? 0xe0a040 : 0xc9603a);
                y.kemik = b + 3; y.Kure(0, .175f, .11f, .042f, .042f, .045f, marti ? r : Rk.Karis(r, 0x2f6a5a, .55f), new Ay { s = 6, t = 4 }); y.Kutu(0, .17f, .165f, .015f, .015f, marti ? .055f : .04f, 0xe0a040); for (int q = 0; q < 2; q++) { int s = q == 0 ? 1 : -1; y.kemik = b + 1 + q; y.Kutu(s * (.05f + .1f * g), .11f, 0, .2f * g, .012f, .12f, kn); y.Kutu(s * (.05f + .23f * g), .11f, -.02f, .1f * g, .01f, .08f, uc); }
            }
            return y.Ag(marti ? "Marti" : "Guvercin", 60);
        }
        static Suru SuruYap(int tur, int say, Vector3 m, Rk[] renk)
        {
            var s = new Suru { tur = tur, m = m, k = new Kb[say], n = new Nesne[(say + 3) / 4] }; for (int j = 0; j < s.n.Length; j++) { s.n[j] = new Nesne("Kuslar", KusAg(renk, j * 4 + tur, tur == 2)); s.n[j].Koy(m.x, m.y, m.z, 0); s.n[j].go.GetComponent<MeshRenderer>().shadowCastingMode = tur == 2 || Kalite.duzey == 0 ? UnityEngine.Rendering.ShadowCastingMode.Off : UnityEngine.Rendering.ShadowCastingMode.On; for (int b = 0; b < 16; b++) s.n[j].m[b] = Matrix4x4.Scale(Vector3.zero); }
            for (int i = 0; i < say; i++) { var b = s.k[i] = new Kb { faz = Random.value * 9, ofs = i * (tur == 2 ? 2.4f : .21f) + Random.value * .25f, R = tur == 2 ? Random.Range(11f, 20f) : tur == 3 ? Random.Range(6f, 10f) : Random.Range(6.5f, 10.5f), H = tur == 2 ? Random.Range(8f, 14f) : tur == 1 ? Random.Range(12f, 15f) : Random.Range(7f, 11f), yon = Random.value * TAU, t = Random.Range(.5f, 4f), boy = tur == 2 ? 1.5f : 1.15f }; KonYer(s, i); b.p = b.yer; } suruler.Add(s); return s;
        }
        static void KusKur()
        {
            SuruYap(0, 16, new Vector3(CESME_X, Zemin(CESME_X, CESME_Z), CESME_Z), GUV); SuruYap(1, 10, new Vector3(97, Zemin(97, 27.5f), 27.5f), GUV); var m = SuruYap(2, 7, new Vector3(28, 0, 146), GUV); m.don = .5f; for (int i = 0; i < 7; i++) if (i % 3 != 0) { m.k[i].hal = 1; m.k[i].t = Random.Range(8f, 30f); m.k[i].p = Halka(m, m.k[i], 0); }
            oyn = SuruYap(3, 12, new Vector3(Dunya.kumes.x, Dunya.kumes.y - .065f, Dunya.kumes.z), OYN); oyn.don = .8f;
        }
        static Vector3 Halka(Suru s, Kb b, float on) { float a = s.aci + b.ofs + on; return s.m + new Vector3(Mathf.Sin(a) * b.R, b.H + Mathf.Sin(a * 2 + b.ofs) * 1.1f, Mathf.Cos(a) * b.R * (s.tur == 2 ? 1.25f : 1)); }
        /// Kuşun konacağı yeri seçer: meydan, iskele direği ya da kümes tahtası.
        static void KonYer(Suru s, int i)
        {
            var b = s.k[i]; if (s.tur == 3) { b.yer = s.m + new Vector3(-.95f + (i % 6) * .38f, 0, i < 6 ? -.18f : .2f); b.yon = Mathf.PI + (i % 5 - 2) * .3f; return; } if (s.tur == 2) { int d = (i * 5 + Random.Range(0, 2) * 7) % 12; b.yer = new Vector3(28 + (d % 2 == 0 ? 2.3f : -2.3f), 1.05f, 130 + 6 * (d / 2)); b.yon = d % 2 == 0 ? 1.4f : -1.5f; return; }
            for (int q = 0; q < 9; q++) { float a = Random.value * TAU, r = s.tur == 0 ? Random.Range(2.7f, 6) : Random.Range(.4f, 4.4f), x = s.m.x + Mathf.Sin(a) * r, z = s.m.z + Mathf.Cos(a) * r; if (!Bos(x, z, .2f)) continue; if (G.basladi && G.Uzak(x, z) < 4 && q < 8) continue; b.yer = new Vector3(x, Zemin(x, z), z); return; } b.yer = s.m + new Vector3(3, 0, 3);
        }
        static void Kalk(Suru s) { if (s.uc) { s.t = Mathf.Max(s.t, 5); return; } s.uc = true; s.t = Random.Range(8f, 13f); for (int i = 0; i < s.k.Length; i++) { var b = s.k[i]; b.hal = 3; b.t = Random.value * .55f; } if (G.Uzak(s.m.x, s.m.z) < 40) Ses.Cal("kanat", 1, s.m + Vector3.up); }
        /// Oyuncunun kuşları kümesten kalkar, sn saniye takla atarak döner, sonra yerine konar.
        public static void KusUcur(float sn) { ucT = Mathf.Max(3, sn); taklaSay = 0; taklaT = 1.6f; kusHavada = true; if (oyn == null) return; oyn.uc = true; for (int i = 0; i < oyn.k.Length; i++) { var b = oyn.k[i]; if (b.hal == 0) { b.hal = 3; b.t = i * .13f; } else b.hal = 1; } Ses.Cal("kanat", 1, Dunya.kumes); }
        static void SuruAdim(Suru s, float dt)
        {
            float dx = kp.x - s.m.x, dz = kp.z - s.m.z; bool g = dx * dx + dz * dz < (s.tur == 3 ? 8100 : s.tur == 2 ? 19600 : 10000); int say = s.k.Length; if (s.tur == 3) { say = G.k != null && G.k.kus != null ? Mathf.Min(12, G.k.kus.kuslar.Count) : 0; g &= say > 0; if (kusHavada && (ucT -= dt) <= 0 && s.uc) { s.uc = false; for (int i = 0; i < s.k.Length; i++) if (s.k[i].hal != 0) { KonYer(s, i); s.k[i].hal = 2; } } if (!g) { if (ucT <= 0) kusHavada = false; } }
            for (int j = 0; j < s.n.Length; j++) s.n[j].Acik = g && j * 4 < say; if (!g) return; s.aci += dt * s.don; bool mo = G.basladi && Oyuncu.mod == Mod.Motor; float ox = Oyuncu.x, oz = Oyuncu.z, v = mo ? Hip(Motor.vx, Motor.vz) : Oyuncu.hiz, r = mo ? v > 1.5f ? 7 : 2 : v > 3.6f ? 5.5f : v > .5f ? 2.3f : 1; int havada = 0;
            if (s.tur < 2 && s.uc) { s.t -= dt; if (s.t <= 0 && (!G.basladi || G.Uzak(s.m.x, s.m.z) > 8 || s.t < -14)) { s.uc = false; for (int i = 0; i < say; i++) { KonYer(s, i); s.k[i].hal = 2; } } }
            for (int i = 0; i < say; i++)
            {
                var b = s.k[i]; b.t -= dt; if (b.hal == 0)
                {
                    float ax = b.p.x - ox, az = b.p.z - oz, d2 = ax * ax + az * az; if (G.basladi && d2 < r * r && Mathf.Abs(Oyuncu.y - b.p.y) < 3) { if (s.tur < 2) Kalk(s); else if (s.tur == 2 && d2 < 16) { b.hal = 1; b.t = Random.Range(12f, 30f); Ses.Cal("marti", .7f, b.p); } }
                    if (s.tur < 2) { if (b.t <= 0) { b.t = Random.Range(.5f, 3f); b.gaga = Random.value < .6f ? 1 : 0; if (b.gaga == 0) b.yon += Random.Range(-1.6f, 1.6f); } else if (b.gaga == 0 && b.t > .35f && b.t < 1.5f) { float hx = b.p.x + Mathf.Sin(b.yon) * .32f * dt, hz = b.p.z + Mathf.Cos(b.yon) * .32f * dt; if (Hip(hx - s.m.x, hz - s.m.z) < (s.tur == 0 ? 6.4f : 4.8f) && Bos(hx, hz, .14f)) { b.p = new Vector3(hx, Zemin(hx, hz), hz); b.faz += dt * 9; } else b.yon += 2; } Urk(s, b, dt); }
                    else if (s.tur == 2 && b.t <= 0) { b.hal = 1; b.t = Random.Range(14f, 34f); } b.v = Vector3.zero;
                }
                else
                {
                    havada++; if (b.hal == 3) { if (b.t <= 0) { b.hal = 1; b.t = Random.Range(12f, 30f); b.v = new Vector3(Random.Range(-1.5f, 1.5f), 3.2f, Random.Range(-1.5f, 1.5f)); } }
                    else { bool kon = b.hal == 2; Vector3 h = kon ? b.yer : Halka(s, b, .35f), d = h - b.p; float m = d.magnitude, hz = kon ? Mathf.Min(8.5f, .7f + m * 1.5f) : Mathf.Min(s.tur == 2 ? 9 : 11, 2.5f + m * 1.6f); var is_ = m > .001f ? d * (hz / m) : Vector3.zero; float yn = Mathf.Atan2(b.v.x, b.v.z); b.v = Vector3.Lerp(b.v, is_, 1 - Mathf.Exp(-dt * (kon && m < 2 ? 7 : 2.7f))); b.p += b.v * dt; float yy = Mathf.Atan2(b.v.x, b.v.z); b.yat = Mathf.Lerp(b.yat, Mathf.Clamp(AciFark(yn, yy) / Mathf.Max(.001f, dt) * -16, -48, 48), 1 - Mathf.Exp(-dt * 5)); if (b.v.x * b.v.x + b.v.z * b.v.z > .04f && !(kon && m < .5f)) b.yon = yy; float ze = b.yer.y; if (!kon && b.p.y < ze + .1f) b.p.y = ze + .1f; if (kon && m < .09f) { b.p = b.yer; b.hal = 0; b.yat = 0; b.t = Random.Range(.6f, 3f) + (s.tur == 2 ? 14 : 0); } if (s.tur == 2 && !kon && b.t <= 0) { KonYer(s, i); bool dolu = G.basladi && Hip(b.yer.x - ox, b.yer.z - oz) < 7; for (int q = 0; q < say; q++) if (q != i && (s.k[q].hal == 0 || s.k[q].hal == 2) && (s.k[q].yer - b.yer).sqrMagnitude < .5f) dolu = true; if (dolu) b.t = 5; else b.hal = 2; } }
                    b.faz += dt * (b.hal == 2 || b.v.y > .8f ? 24 : s.tur == 2 ? 7 : 17); if (b.takla > 0) b.takla -= dt;
                }
                Kemik(s, i, b);
            }
            if (s.tur == 3 && s.uc && (taklaT -= dt) <= 0) { taklaT = Random.Range(.5f, 1.2f); var b = s.k[Random.Range(0, say)]; if (b.hal == 1 && b.takla <= 0 && b.p.y > s.m.y + 4) { b.takla = 1.1f; taklaSay++; } } if (s.tur == 3 && !s.uc && havada == 0) kusHavada = false; if (s.tur < 2) ucan = s.tur == 0 ? havada : ucan; else if (s.tur == 3) oynUcan = havada;
            if (s.tur == 2 && (sayT -= dt) <= 0) { sayT = Random.Range(7f, 16f); if (havada > 0 && G.Uzak(28, 135) < 60) Ses.Cal("marti", .5f, s.k[1].p); } for (int j = 0; j < s.n.Length; j++) if (s.n[j].Acik && s.n[j].Gorunuyor) s.n[j].Yaz(dt);
        }
        static int ucan, oynUcan;
        /// Yaya yanından geçince kuş yana kaçışır.
        static void Urk(Suru s, Kb b, float dt) { if (((G.kare + (int)(b.ofs * 40)) & 7) != 0) return; var l = Yayalar.hepsi; for (int i = 0; i < l.Count; i++) { float ax = b.p.x - l[i].x, az = b.p.z - l[i].z, m = ax * ax + az * az; if (m > .8f || m < .0001f) continue; b.yon = Mathf.Atan2(ax, az); m = Mathf.Sqrt(m); float x = b.p.x + ax / m * .16f, z = b.p.z + az / m * .16f; if (Bos(x, z, .14f)) b.p = new Vector3(x, Zemin(x, z), z); b.gaga = 0; b.t = .6f; return; } }
        static void Kemik(Suru s, int i, Kb b)
        {
            bool yer = b.hal == 0 || b.hal == 3; float c = s.tur == 2 ? (b.hal == 2 || b.v.y > 1.2f || Mathf.Sin(b.faz * .09f) > .55f ? Mathf.Sin(b.faz) * 32 : 9 + Mathf.Sin(b.faz * .3f) * 4) : b.hal == 1 && b.v.y < .2f && Mathf.Sin(b.faz * .11f + b.ofs * 9) > .72f ? 16 : Mathf.Sin(b.faz) * 56; Arac.KusKemik(km, c, yer, yer ? (b.gaga > 0 && b.t > 0 ? Mathf.Max(0, Mathf.Sin(b.t * 9)) * 62 : Mathf.Sin(b.faz) * 7) : 0);
            Quaternion q; if (yer) q = Quaternion.Euler(0, b.yon * Mathf.Rad2Deg, 0); else { float yt = Mathf.Sqrt(b.v.x * b.v.x + b.v.z * b.v.z), eg = b.hal == 2 && yt < 1.5f ? -28 : -Mathf.Atan2(b.v.y, yt + .6f) * Mathf.Rad2Deg * .7f; q = Quaternion.Euler(eg + (b.takla > 0 ? (1.1f - b.takla) / 1.1f * 720 : 0), b.yon * Mathf.Rad2Deg, b.yat); }
            var K = Matrix4x4.TRS(b.p - s.m, q, Vector3.one * b.boy); var m = s.n[i / 4].m; int o = i % 4 * 4; for (int j = 0; j < 4; j++) m[o + j] = K * km[j];
        }

        // ---- Deneme
        internal static Vector3 TestYer(string ad, out float yon)
        {
            yon = 0; if (ad == "kedi") { KediN e = null; foreach (var k in kediler) if (e == null || G.Uzak(k.x, k.z) < G.Uzak(e.x, e.z)) e = k; yon = e.yon; return e.Yer; } Vector3 t = Vector3.zero; int n = 0; foreach (var s in suruler) if (ad == "marti" ? s.tur == 2 : s.tur != 2 && G.Uzak(s.m.x, s.m.z) < 40) foreach (var b in s.k) if (b.hal == 1 || b.hal == 2) { t += b.p; n++; } return n > 0 ? t / n : Oyuncu.Yer + Vector3.up * 6;
        }
        static void TestKur()
        {
            KediN d = null; Test.Deger("gucan", () => ucan); Test.Deger("oyuncukus", () => oynUcan); Test.Deger("kustakla", () => taklaSay); Test.Deger("kedisay", () => kediler.Count); Test.Deger("kedikac", () => { int n = 0; foreach (var k in kediler) if (k.hal == KAC) n++; return n; });
            Test.Ekle("kediekle", a => { d = KediEkle(0xd98f3e, Oyuncu.x + 1.2f, Oyuncu.z + 1); d.yon = Oyuncu.yon; d.otur = a.Length > 1 && a[1] == "otur"; d.hiz = d.otur ? 0 : 1; }); Test.Ekle("kedisil", a => KediSil(d)); Test.Ekle("kedihal", a => { KediN e = null; foreach (var k in kediler) if (k.benim && (e == null || G.Uzak(k.x, k.z) < G.Uzak(e.x, e.z))) e = k; Gec(e, int.Parse(a[1]), 30); Debug.Log("[kedi] " + e.x + " " + e.z + " " + e.yon); });
            Test.Ekle("kusucur", a => { if (G.k.kus.kuslar.Count == 0) for (int i = 0; i < 6; i++) G.k.kus.kuslar.Add(i); KusUcur(float.Parse(a[1], System.Globalization.CultureInfo.InvariantCulture)); });
        }
    }
}
