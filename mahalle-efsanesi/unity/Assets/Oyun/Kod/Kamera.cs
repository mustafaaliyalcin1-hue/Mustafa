using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// 3. ve 1. şahıs kamera, sahne (konuşma) kamerası, sarsıntı. Açı ve uzaklık yumuşatılır, yer hep onlardan hesaplanır: duvara ve yere girmez.
    public static class Kamera
    {
        public static float yaw, egim = .22f, sars; public static bool sahnede, mac; public static Vector3 macOdak; public static (Vector3 yer, Vector3 hedef, float fov)? sabit; public static bool dip;   // dip: arkada duvar var, kamera oyuncunun dibinde (oyuncu çizilmez)
        static Vector3 sp, sh, kayma, sonOdak, gecP; static Quaternion gecQ; static float sf = 48, el, kol = 1, uzS = 4, yS, sonYaw, sonEgim, gecT, gecS = 1, gazK; static Mod sonMod; static bool ilk = true, sonBir;
        public static bool BirinciSahis => G.ayar.kam == 1 && Oyuncu.mod != Mod.Dusme && !sahnede;
        /// Kamerayı sahneye kilitler: bakan noktadan hedefe, fov derece. SahneBit ile oyuncuya döner. Her karede çağrılabilir.
        public static void Sahne(Vector3 yer, Vector3 hedef, float fov = 48) { sahnede = true; sp = yer; sh = hedef; sf = fov; }
        public static void SahneBit() => sahnede = false;
        /// Oyuncu başka yere konunca: kamera kaymadan arkasına geçer.
        public static void Isinla() { ilk = true; gecT = 0; kayma = default; kol = 1; el = 0; sonYaw = yaw; }
        public static void Kur() { yaw = Oyuncu.yon; }
        static float Yk(float k, float dt) => 1 - Mathf.Exp(-k * dt);
        static void Gecis(Transform t, float sn) { gecT = gecS = sn; gecP = t.position; gecQ = t.rotation; }

        public static void Adim(float dt)
        {
            var c = Oyun.kam; var t = c.transform; if (Girdi.Bas(Tus.Kam) && !G.UiAcik && !sahnede) { G.ayar.kam = G.ayar.kam == 1 ? 3 : 1; G.AyarYaz(); Olay.Yay("kamera"); } sars = Mathf.Max(0, sars - dt * 1.1f); var tit = new Vector3(Mathf.Sin(G.t * 61), Mathf.Cos(G.t * 53), Mathf.Sin(G.t * 47)) * (sars * .2f);
            if (Lunapark.Bindi) { Dip(true); Lunapark.Kam(yaw, egim, out var lp, out var lq); t.SetPositionAndRotation(lp, lq); c.fieldOfView = Mathf.Lerp(c.fieldOfView, Screen.height > Screen.width ? 74 : 62, Yk(6, dt)); c.nearClipPlane = .06f; sonBir = false; return; }
            if (sabit != null)
            {
                Dip(false); var (sy, se, sv) = sabit.Value; t.position = (sy - t.position).sqrMagnitude > 900 ? sy : Vector3.Lerp(t.position, sy, Yk(5, dt)); t.rotation = Quaternion.Slerp(t.rotation, Quaternion.LookRotation(se - t.position), Yk(8, dt)); c.fieldOfView = Mathf.Lerp(c.fieldOfView, sv, Yk(5, dt)); c.nearClipPlane = .2f; sonBir = false; return;
            }
            if (mac)
            {   // halı saha: tribünden, top ile oyuncunun arasına bakar; yön tuşları ekrana göredir
                Dip(false); bool d = Screen.height > Screen.width; float kk = d ? 1.22f : 1; var my = macOdak + new Vector3(0, 11.5f * kk, -14 * kk); t.position = (my - t.position).sqrMagnitude > 400 ? my : Vector3.Lerp(t.position, my, Yk(7, dt)); t.rotation = Quaternion.Slerp(t.rotation, Quaternion.LookRotation(macOdak + Vector3.up * .6f - my), Yk(9, dt)); t.position += tit; c.fieldOfView = Mathf.Lerp(c.fieldOfView, d ? 56 : 45, Yk(6, dt)); c.nearClipPlane = .3f; yaw = 0; egim = .25f; sonBir = false; return;
            }
            if (sahnede)
            {
                Dip(false);
                t.position = Vector3.Lerp(t.position, sp, Yk(5, dt)); var bak = sh - t.position;
                // yatay telefonda konuşma kutusu sağda: bakış, konuşanlar solda kalan boşluğa gelecek kadar döner (kişi sahneleri bunu kendi yapar)
                float kx = Arayuz.kisa && Konusma.acik && !(Kisiler.sahneKisi != null && Kisiler.sahneKam) ? Mathf.Atan((1 - Konusma.BosAlan().center.x * 2) * Mathf.Tan(sf * .5f * Mathf.Deg2Rad) * c.aspect) * Mathf.Rad2Deg : 0; kutuK = Mathf.Lerp(kutuK, kx, Yk(6, dt)); if (kutuK > .05f) bak = Quaternion.AngleAxis(kutuK, Vector3.up) * bak; if (bak.sqrMagnitude > .01f) t.rotation = Quaternion.Slerp(t.rotation, Quaternion.LookRotation(bak), Yk(7, dt)); c.fieldOfView = Mathf.Lerp(c.fieldOfView, sf, Yk(4, dt)); c.nearClipPlane = .12f; Gecis(t, .45f); sonBir = false; return;
            }
            bool sil = Silah.Acik, drb = Silah.Durbun; bool srt = Oyuncu.sirt != null, mo = Oyuncu.mod == Mod.Motor, dus = Oyuncu.mod == Mod.Dusme, bir = BirinciSahis || drb, dik = Screen.height > Screen.width; float v = Oyuncu.hiz;
            // bakış: elle bakınca bir süre karışmaz, sonra arkaya hizalanır
            if (!ilk && (yaw != sonYaw || egim != sonEgim)) el = 1.3f; if (Girdi.bak != default) { float sb = Silah.Durbun ? .22f : Silah.nisan ? .62f : 1; yaw += Girdi.bak.x * sb; egim += Girdi.bak.y * sb; el = 1.3f; } el -= dt;
            if (mo && el < 0)
            {
                float h = Motor.yon + (Motor.drift ? -Motor.driftAci * .55f : Motor.hiz < -1 ? 0 : Motor.don * (Motor.Araba ? .24f : .1f)); yaw += AciFark(yaw, h) * Yk(bir ? 9 : Kar(1.4f, 4.4f, Kis(v / 5, 0, 1)), dt); egim += ((bir ? .2f : dik ? .25f : .2f) - Motor.egim * (bir ? .8f : .4f) - egim) * Yk(2.4f, dt);
            }
            else if (srt && el < 0) { yaw += AciFark(yaw, Oyuncu.yon) * Yk(bir ? 9 : Kar(1.4f, 4.4f, Kis(v / 5, 0, 1)), dt); egim += (.2f - egim) * Yk(2.4f, dt); }
            else if (!mo && !dus && !bir && el < 0 && v > 1 && G.OyuncuOzgur) { float f = AciFark(yaw, Oyuncu.yon); if (Mathf.Abs(f) < 2.2f) yaw += f * Yk(Girdi.mobil ? 1.3f : .55f, dt); }
            egim = Mathf.Clamp(egim, bir ? -1.1f : -.35f, 1.15f); sonYaw = yaw; sonEgim = egim; float cy = Mathf.Cos(egim); var yn = new Vector3(Mathf.Sin(yaw) * cy, -Mathf.Sin(egim), Mathf.Cos(yaw) * cy); var sag = new Vector3(Mathf.Cos(yaw), 0, -Mathf.Sin(yaw));
            // odak: yatayda oyuncuya bağlı, dikeyde yaylı; binip inince ya da düşünce sıçramaz
            if (ilk) { yS = Oyuncu.y; sonMod = Oyuncu.mod; } yS += (Oyuncu.y - yS) * Yk(Oyuncu.havada || Motor.havada && mo ? 7 : 13, dt); yS = Mathf.Clamp(yS, Oyuncu.y - .8f, Oyuncu.y + .8f); if (dus && Oyuncu.y < DENIZ - 1) yS = DENIZ;
            var od = new Vector3(Oyuncu.x, yS + (mo ? Motor.Araba ? 1.5f : 1.35f : dus ? .95f : 1.55f), Oyuncu.z); if (sonMod != Oyuncu.mod) { if (bir) Gecis(t, .3f); else kayma = sonOdak - od; if (kayma.sqrMagnitude > 16) kayma = default; sonMod = Oyuncu.mod; } kayma *= Mathf.Exp(-6 * dt); od += kayma; sonOdak = od;
            if (sonBir != bir && !ilk && gecT <= 0) Gecis(t, .25f); sonBir = bir; Vector3 b; Quaternion q;
            if (bir)
            {
                Dip(drb); float rol = 0; if (mo) { b = Motor.Nokta(Motor.D.goz); rol = -Motor.yatis * .45f; yn.y += Motor.teker * .45f; } else if (srt) b = Oyuncu.n.t.TransformPoint(new Vector3(0, 1.5f, .04f)); else { float f = Oyuncu.s.faz, g = Mathf.Min(1, v / 5); b = Oyuncu.Yer + new Vector3(Mathf.Sin(yaw) * .1f, 1.63f + Mathf.Abs(Mathf.Cos(f)) * .05f * g, Mathf.Cos(yaw) * .1f) + sag * (Mathf.Sin(f) * .025f * g); }
                q = Quaternion.LookRotation(yn) * Quaternion.AngleAxis(rol * Mathf.Rad2Deg, Vector3.forward); b += tit * .5f;
            }
            else
            {
                float uzh = sil ? (Silah.nisan ? 1.9f : 3) * (dik ? 1.2f : 1) : Uzak(mo || srt, dus, dik, v); uzS = ilk ? uzh : Mathf.Lerp(uzS, uzh, Yk(sil ? 8 : 3.5f, dt)); var om = mo || srt || dus || G.icerde ? default : sag * Mathf.Lerp(dik ? 0 : .25f, dik ? .42f : .62f, Silah.cekK); b = od + om - yn * uzS + Vector3.up * .25f;
                if (G.icerde) { Ev.KameraSinir(ref b); kol = 1; }
                else
                {
                    float i = Mathf.Min(Isin(od, b), AgacIsin(od, b)), h = i < 1 ? Mathf.Max(.09f, i - .22f / uzS) : 1; kol = ilk || h < kol ? h : Mathf.Min(h, kol + dt * 1.5f); b = Vector3.Lerp(od, b, kol); if (kol < .42f) b.y += (.42f - kol) * 1.5f; b.y = Mathf.Max(b.y, Yuk(b.x, b.z) + .55f); Tente(ref b);
                }
                Dip((od - b).sqrMagnitude < 1.5f);
                q = Quaternion.LookRotation(Vector3.Lerp((od + om * .5f + yn * 1.6f + Vector3.up * .08f - b).normalized, yn, Silah.cekK)) * Quaternion.AngleAxis(mo && !Motor.Araba ? -Motor.yatis * 3.2f : 0, Vector3.forward); b += tit;
            }
            if (gecT > 0) { gecT -= dt; float u = Mathf.Clamp01(gecT / gecS); u = u * u * (3 - 2 * u); if ((gecP - b).sqrMagnitude < 900) { b = Vector3.Lerp(b, gecP, u); q = Quaternion.Slerp(q, gecQ, u); } }
            t.SetPositionAndRotation(b, q); c.nearClipPlane = bir ? .07f : .12f; gazK = Mathf.Lerp(gazK, mo ? Girdi.gaz * 2 : 0, Yk(3, dt)); float fv = sil && Silah.nisan ? Silah.T.fov + (dik && !drb ? 14 : 0) : Mathf.Min(98, 62 + (mo ? Mathf.Min(16, v * .8f) + gazK : v > 4 ? 3 : 0) + (bir ? 9 : 0) + (dik ? 14 : 0)); c.fieldOfView = ilk ? fv : Mathf.Lerp(c.fieldOfView, fv, Yk(sil ? 11 : 5, dt)); ilk = false;
        }
        static float kutuK;   // konuşma kutusu payı (derece)
        static MeshRenderer oyCiz;
        static void Dip(bool d) { if (dip == d && oyCiz != null) return; dip = d; if (oyCiz == null) oyCiz = Oyuncu.n.go.GetComponent<MeshRenderer>(); oyCiz.shadowCastingMode = d ? UnityEngine.Rendering.ShadowCastingMode.ShadowsOnly : UnityEngine.Rendering.ShadowCastingMode.On; }
        static float Uzak(bool mo, bool dus, bool dik, float v) => (mo ? ((Oyuncu.sirt != null ? Oyuncu.sirtAraba : Motor.Araba) ? 6.3f : 4.6f) + Mathf.Min(1.9f, v * .09f) : dus ? 4.5f : G.icerde ? 3.1f : 4) * (dik ? 1.12f : 1);
        /// Ağaç yaprağının içinden bakma: ağaçlar ince silindir sayılır (sahildeki palmiyeler hariç).
        static float AgacIsin(Vector3 a, Vector3 b)
        {
            float t = 1, dx = b.x - a.x, dz = b.z - a.z, uu = dx * dx + dz * dz; if (uu < .01f) return 1; var l = Dunya.agaclar;
            for (int i = 0; i < l.Count; i++) { float ax = l[i].x - a.x, az = l[i].y - a.z; if (ax > 8 || ax < -8 || az > 8 || az < -8 || l[i].y > 118 || ax * ax + az * az < 1.7f) continue; float k = (ax * dx + az * dz) / uu; if (k < 0 || k > 1.25f) continue; float ex = ax - dx * k, ez = az - dz * k, m = 1.21f - ex * ex - ez * ez; if (m > 0) t = Mathf.Min(t, Mathf.Max(.2f, k - Mathf.Sqrt(m / uu))); }
            return t;
        }
        /// Dükkân tentesinin içinden bakma: cepheye yaklaştıkça alçalır.
        static void Tente(ref Vector3 b)
        {
            if (b.z < 1 || b.z > 19 || b.y < 1.9f) return; foreach (var d in Dukkanlar) { float ux = Mathf.Abs(b.x - d.x) - d.w / 2, uz = (b.z - d.z) * (d.yon > 1 ? -1 : 1); if (ux > 1.5f || uz < -.5f || uz > 3) continue; float e = Mathf.Max(0, Mathf.Max(ux, uz - 1.45f)); b.y = Mathf.Min(b.y, Yuk(d.x, d.z) + 2.12f + e * 1.7f); }
        }
    }
}
