using System; using System.Collections; using System.Collections.Generic; using UnityEngine; using static Mahalle.Harita;
namespace Mahalle { public static partial class Film {
    /// Sahnenin Tofaş'ı: durur, elle sürülür (itme sahnesi).
    sealed class Tofas { public Nesne n; public float x, z, yon, aci, hiz, titre; public Tofas(int renk) { n = new Nesne("FilmTofas", Arac.MotorAg(renk, new MotorMod { tip = Arac.TOFAS })); }
        public void Koy(float px, float pz, float a) { x = px; z = pz; yon = a; Ciz(0); }
        public void Ciz(float dt) { x += Mathf.Sin(yon) * hiz * dt; z += Mathf.Cos(yon) * hiz * dt; aci += hiz * dt / .3f; Arac.TofasKemik(n.m, 0, aci, 0, 0, Mathf.Sin(Film.t * 2.2f) * .3f, titre * Mathf.Sin(Film.t * 60) * .006f); n.Koy(x, Zemin(x, z), z, yon); n.Yaz(dt); }
        public Vector3 Nokta(Vector3 v) => n.t.TransformPoint(n.m[0].MultiplyPoint3x4(v)); public Quaternion Don => n.t.rotation * n.m[0].rotation; }
    static Tofas TofasAl(float x, float z, float yon, int renk = 0xe9e7df) { var t = new Tofas(renk); t.Koy(x, z, yon); her.Add(dt => { t.Ciz(dt); return true; }); return t; }
    static readonly Vector3 SURUCU = Arac.Dz(Arac.TOFAS).otur, YOLCU = Arac.Dz(Arac.TOFAS).yolcu;

    /// Müdür: kravatlı turuncu kedi.
    sealed class Mudur { public KediN k; public Nesne kr; public Func<(Vector3 p, float yon)> tasi; public Vector2? yol; public float hiz = 1.1f, y = -99; }
    static Mudur MudurAl(float x, float z, float yon, bool otur = false) {
        var m = new Mudur { k = Hayvanlar.KediEkle(0xe08a34, x, z) }; m.k.yon = yon; m.k.otur = otur; var y = new Yapi { kemik = 0 }; y.At(0, .235f, .212f, new Vector3(-.12f, 0, 0), () => { y.Kutu(0, .028f, .012f, .036f, .026f, .02f, 0x1f3f7a); y.Kutu(0, -.045f, .012f, .044f, .12f, .012f, 0x27509a, new Ay { tx = .6f }); }); m.kr = new Nesne("Kravat", y.Ag("Kravat", .6f), m.k.n.m);
        her.Add(dt => { var k = m.k; if (m.tasi != null) { var (p, a) = m.tasi(); k.x = p.x; k.y = p.y; k.z = p.z; k.yon = a; k.hiz = 0; } else { if (m.yol.HasValue) { float dx = m.yol.Value.x - k.x, dz = m.yol.Value.y - k.z, u = Hip(dx, dz); if (u < .05f) { m.yol = null; k.hiz = 0; } else { k.yon += AciFark(k.yon, Mathf.Atan2(dx, dz)) * Mathf.Min(1, dt * 7); k.hiz = m.hiz; k.x += dx / u * Mathf.Min(u, m.hiz * dt); k.z += dz / u * Mathf.Min(u, m.hiz * dt); k.otur = false; } } k.y = m.y > -90 ? m.y : Basamak.Yer(k.x, k.z); } m.kr.t.SetPositionAndRotation(k.n.t.position, k.n.t.rotation); m.kr.Acik = k.n.Acik; m.kr.Yaz(dt); return true; }); return m; }

    /// Kuşlar: yerde gezer, "uç" deyince dağılır.
    static List<Nesne> kusN; static bool kusUc; static float kusT;
    static void KusKur(float cx, float cz, int kac) { kusN = new List<Nesne>(); kusUc = false; kusT = 0; var yer = new List<Vector3>(); var yn = new List<float>(); for (int i = 0; i < kac; i++) { kusN.Add(new Nesne("FKus", Arac.Guvercin(i % 3 == 0 ? 0xe9e6df : i % 3 == 1 ? 0x8f98a5 : 0x6d7684))); float a = i * 2.4f, r = .35f + (i % 4) * .33f; float x = cx + Mathf.Sin(a) * r, z = cz + Mathf.Cos(a) * r; yer.Add(new Vector3(x, Basamak.Yer(x, z), z)); yn.Add(i * 1.9f); }
        her.Add(dt => { if (kusUc) kusT += dt; for (int i = 0; i < kusN.Count; i++) { var n = kusN[i]; float g = Mathf.Max(0, kusT - i * .05f); var p = yer[i]; float a = yn[i] + (g > 0 ? 0 : Mathf.Sin(Film.t * .7f + i) * .5f); if (g > 0) { p += new Vector3(Mathf.Sin(a) * g * 2.6f + g * 1.5f, g * 2.1f + g * g * .8f, Mathf.Cos(a) * g * 2.2f); } Arac.KusKemik(n.m, g > 0 ? Mathf.Sin(g * 38 + i) * 55 : 0, g <= 0, g > 0 ? 0 : Mathf.Max(0, Mathf.Sin(Film.t * 5 + i * 1.7f)) * 45); n.t.SetPositionAndRotation(p, Quaternion.Euler(g > 0 ? -18 : 0, a * Mathf.Rad2Deg, 0)); n.Yaz(dt); } return true; }); }

    /// Halay ritmi: davul zurna ölçüleri arka arkaya çalar, vurus dans adımlarını sürer.
    static bool halayAcik; static float halayT; static int halayO;
    static void HalayBasla() { halayAcik = true; halayT = 0; halayO = -1; her.Add(dt => { if (!halayAcik) return false; halayT += dt; vurus = halayT / .46875f; int o = Mathf.FloorToInt(halayT / 1.875f); if (o != halayO) { halayO = o; Ses.Cal("halay" + o % 4); } return true; }); }
    static Nesne MasaYap() { var y = new Yapi { kemik = 0 }; Rk t = 0x7a4a26; y.Kutu(0, .7f, 0, .7f, .05f, 1.1f, t); foreach (int a in new[] { 1, -1 }) foreach (int b in new[] { 1, -1 }) y.Kutu(.29f * a, .34f, .48f * b, .06f, .68f, .06f, t * .8f); y.Kutu(.05f, .73f, .36f, .3f, .012f, .22f, 0xf6f1e2); y.Kutu(.07f, .737f, .35f, .28f, .012f, .2f, 0xffffff); y.Silindir(-.18f, .76f, .38f, .035f, .035f, .06f, 8, 0x2a1c14); y.Kure(-.18f, .82f, .38f, .03f, .035f, .03f, 0xb3261e, new Ay { s = 7, t = 5, yum = true }); y.Kutu(.02f, .74f, -.4f, .18f, .03f, .24f, 0x2c5a3a); return new Nesne("Masa", y.Ag("Masa", 1)); }
} }
