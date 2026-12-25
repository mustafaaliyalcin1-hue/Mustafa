using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// 3. ve 1. şahıs kamera, sahne (konuşma) kamerası, sarsıntı.
    public static class Kamera
    {
        public static float yaw, egim = .22f, sars; public static bool sahnede; static Vector3 sp, sh; static float el; static Vector3 p;
        public static bool BirinciSahis => G.ayar.kam == 1 && Oyuncu.mod != Mod.Dusme && !sahnede;
        /// Kamerayı sahneye kilitler: bakan noktadan hedefe. SahneBit ile oyuncuya döner.
        public static void Sahne(Vector3 yer, Vector3 hedef) { sahnede = true; sp = yer; sh = hedef; }
        public static void SahneBit() => sahnede = false;
        public static void Isinla() => p = default;
        public static void Kur() { yaw = Oyuncu.yon; }
        public static void Adim(float dt)
        {
            var c = Oyun.kam; var t = c.transform; if (Girdi.Bas(Tus.Kam) && !G.UiAcik) { G.ayar.kam = G.ayar.kam == 1 ? 3 : 1; Olay.Yay("kamera"); }
            if (sahnede) { t.position = Vector3.Lerp(t.position, sp, 1 - Mathf.Exp(-dt * 5)); t.rotation = Quaternion.Slerp(t.rotation, Quaternion.LookRotation(sh - t.position), 1 - Mathf.Exp(-dt * 7)); c.fieldOfView = Mathf.Lerp(c.fieldOfView, 48, dt * 4); p = t.position; return; }
            if (Girdi.bak != default) { yaw += Girdi.bak.x; egim = Mathf.Clamp(egim + Girdi.bak.y, -.35f, 1.15f); el = 1.3f; } el -= dt; bool mo = Oyuncu.mod == Mod.Motor; if (mo && el < 0) yaw += AciFark(yaw, Motor.yon) * Mathf.Min(1, dt * 3.6f);
            float cy = Mathf.Cos(egim); var yn = new Vector3(Mathf.Sin(yaw) * cy, -Mathf.Sin(egim), Mathf.Cos(yaw) * cy); var h = Oyuncu.Yer + Vector3.up * (mo ? 1.35f : 1.55f);
            if (BirinciSahis) { t.position = h; t.rotation = Quaternion.LookRotation(yn); return; }
            var b = h - yn * (mo ? 5.2f : 4.1f) + Vector3.up * .25f; if (!G.icerde) { b = Vector3.Lerp(h, b, Mathf.Max(.14f, Isin(h, b) - .03f)); b.y = Mathf.Max(b.y, Zemin(b.x, b.z) + .35f); } else Ev.KameraSinir(ref b); if (p == default || (p - b).sqrMagnitude > 600) p = b; p = Vector3.Lerp(p, b, 1 - Mathf.Exp(-dt * 14)); sars = Mathf.Max(0, sars - dt * 1.1f);
            t.position = p + new Vector3(Mathf.Sin(G.t * 61), Mathf.Cos(G.t * 53), Mathf.Sin(G.t * 47)) * sars * .22f; t.rotation = Quaternion.LookRotation(h + yn * 1.5f - p); c.fieldOfView = Mathf.Lerp(c.fieldOfView, 62 + (mo ? Mathf.Min(16, Oyuncu.hiz * .8f) : 0) + (Screen.height > Screen.width ? 12 : 0), dt * 5);
        }
    }
}
