using System; using System.Collections; using System.Collections.Generic; using UnityEngine; using static Mahalle.Harita;
namespace Mahalle { public static partial class Film {
    /// Gerçek motorla/arabayla sürüş: verilen noktalardan geçer (yalnızca gaz, fren, direksiyon; oyunun kendi fiziği).
    static bool surBitti; static Action surEk;
    static void Sur(float hiz, params (float x, float z)[] r) { int i = 0; surBitti = false; Girdi.oto = () => {
        if (i >= r.Length) { surBitti = true; Girdi.yon = default; Girdi.gaz = 0; Girdi.fren = Motor.hiz > .6f ? .7f : 0; Girdi.teker = Girdi.drift = false; return; }
        float dx = r[i].x - Motor.x, dz = r[i].z - Motor.z, u = Hip(dx, dz); if (u < Mathf.Max(3.2f, Motor.hiz * .42f)) { i++; if (i >= r.Length) return; dx = r[i].x - Motor.x; dz = r[i].z - Motor.z; }
        float f = AciFark(Motor.yon, Mathf.Atan2(dx, dz)), v = hiz; if (i < r.Length - 1) { float d2 = Mathf.Abs(AciFark(Mathf.Atan2(dx, dz), Mathf.Atan2(r[i + 1].x - r[i].x, r[i + 1].z - r[i].z))); if (d2 > .5f) v = Mathf.Min(v, Mathf.Max(6.5f, u * .75f)); } if (Mathf.Abs(f) > .55f) v = Mathf.Min(v, 6);
        Girdi.yon = new Vector2(Mathf.Clamp(f * 2.4f, -1, 1), 0); Girdi.gaz = Motor.hiz < v ? 1 : 0; Girdi.fren = Motor.hiz > v + 1.5f ? 1 : 0; Girdi.teker = Girdi.drift = Girdi.kos = false; surEk?.Invoke(); }; }
    static void SurBirak() { Girdi.oto = null; surEk = null; Girdi.yon = default; Girdi.gaz = Girdi.fren = 0; Girdi.teker = Girdi.drift = false; }
    /// Aracı verir ve oyuncuyu üstüne koyar. hiz: ilk hız (sahne hareketle başlasın).
    static void Bindir(int tip, float x, float z, float yon, float hiz = 0, int renk = -1) { gizliOyuncu = false; G.kilit = false; if (G.k.motor.tip != tip || renk >= 0) { G.k.motor.tip = tip; G.k.motor.renk = renk >= 0 ? renk : Garaj.TIP[tip].renk; Motor.Yenile(); } G.k.motor.var = true; if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true); Oyuncu.Isinla(x + 1, z, yon); Motor.Getir(x, z, yon); Oyuncu.Bin(); Motor.hiz = hiz; Motor.vx = Mathf.Sin(yon) * hiz; Motor.vz = Mathf.Cos(yon) * hiz; }
    static Vector3 MYer() => new Vector3(Motor.x, Motor.y, Motor.z);
} }
