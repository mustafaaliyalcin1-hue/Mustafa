using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    public enum Mod { Yaya, Motor, Dusme }

    /// Oyuncu karakteri: yürüme, koşma, zıplama, düşme, motora binme/inme.
    public static class Oyuncu
    {
        public static float x, y, z, yon, vx, vz, vy, hiz; public static Mod mod; public static bool havada;
        public static Nesne n; public static Iskelet s; public static Poz? ozel; public static PozAyar ozelAyar; public static float? hedefYon;   // ozel: sahnelerde zorla poz · hedefYon: zorla dönüş
        public static Vector3 Yer => new Vector3(x, y, z);
        public static bool MotorYakin => Motor.Var && mod == Mod.Yaya && !G.icerde && G.Uzak(Motor.x, Motor.z) < 2.3f;
        public static Gorunus GorunusAl() { var g = Insan.Kisi["abi"].Kopya(); var q = G.k.gor; g.sacTip = q.sacTip; g.sac = q.sac; g.biyik = q.biyik; g.sakal = q.sakal; g.ust = q.ust; return g; }
        public static void GorunusYenile() { var e = n.Ag; n.Ag = Insan.Ag(GorunusAl()); if (e != null) Object.Destroy(e); }

        public static void Kur()
        {
            x = G.k.ox; z = G.k.oz; yon = G.k.oyon; y = Zemin(x, z); s = new Iskelet(); n = new Nesne("Oyuncu", Insan.Ag(GorunusAl()), s.m); Motor.Kur();
            Olay.Dinle("kaydet", () => { if (!G.icerde) { G.k.ox = x; G.k.oz = z; G.k.oyon = yon; } G.k.motor.x = Motor.x; G.k.motor.z = Motor.z; G.k.motor.yon = Motor.yon; });
        }
        /// Oyuncuyu yaya olarak başka yere koyar (sahne geçişleri).
        public static void Isinla(float px, float pz, float a = 0) { x = px; z = pz; y = G.icerde ? Ev.ZEMIN : Zemin(x, z); yon = a; vx = vz = vy = hiz = 0; havada = false; mod = Mod.Yaya; Kamera.yaw = a; Kamera.Isinla(); }
        public static void Bin() { mod = Mod.Motor; Ses.Cal("sec"); Olay.Yay("bindi"); }
        /// Motordan iner; hızlıysa inmez ve false döner.
        public static bool In(bool zorla = false)
        {
            if (mod != Mod.Motor) return true; if (!zorla && IsTaksi.yolcuVar) { Arayuz.KisaMesaj("Yolcun var, önce onu bırak."); return false; } if (!zorla && Mathf.Abs(Motor.hiz) > 5) { Arayuz.KisaMesaj("Önce yavaşla abi, uçmayalım."); return false; }
            mod = Mod.Yaya; x = Motor.x - Mathf.Cos(Motor.yon) * .85f; z = Motor.z + Mathf.Sin(Motor.yon) * .85f; Carp(ref x, ref z, .32f, y); y = Zemin(x, z); yon = Motor.yon; vx = vz = Motor.vx = Motor.vz = Motor.hiz = 0; Olay.Yay("indi"); return true;
        }
        /// Komik düşüş: kısa süre savrulur, sersemler, kalkar.
        public static void Dus(float hx, float hz, string neden) { if (mod == Mod.Dusme) return; bool mo = mod == Mod.Motor; mod = Mod.Dusme; vx = hx * .75f; vz = hz * .75f; dusT = 0; Kamera.sars = .5f; Ses.Cal("dustu"); Olay.Yay("dustu", neden); }
        static float dusT;
        public static void Adim(float dt)
        {
            Motor.Adim(dt);
            if (mod == Mod.Yaya)
            {
                float l = G.OyuncuOzgur ? Girdi.yon.magnitude : 0, hz = l * (Girdi.kos ? 6.1f : 2.9f), a = Kamera.yaw + Mathf.Atan2(Girdi.yon.x, Girdi.yon.y), q = Mathf.Min(1, dt * 11); vx += (Mathf.Sin(a) * hz - vx) * q; vz += (Mathf.Cos(a) * hz - vz) * q; x += vx * dt; z += vz * dt; if (G.icerde) Ev.Carp(ref x, ref z, .32f); else Carp(ref x, ref z, .32f, y + .3f); hiz = Hip(vx, vz);
                if (hedefYon != null) yon += AciFark(yon, hedefYon.Value) * Mathf.Min(1, dt * 12); else if (hiz > .3f) yon += AciFark(yon, Mathf.Atan2(vx, vz)) * Mathf.Min(1, dt * 12); y = G.icerde ? Ev.ZEMIN : Zemin(x, z);
                if (ozel != null) s.Uygula(ozel.Value, dt, ozelAyar); else s.Uygula(Poz.Yuru, dt, new PozAyar { hiz = hiz, tepsi = G.isAdi == "cay" }); n.Koy(x, y, z, yon);
            }
            else if (mod == Mod.Dusme) { dusT += dt; vx *= 1 - dt * 2; vz *= 1 - dt * 2; x += vx * dt; z += vz * dt; Carp(ref x, ref z, .4f, y); y = Zemin(x, z); s.Uygula(dusT < .6f ? Poz.Dus : dusT < 1.7f ? Poz.Yat : Poz.Sersem, dt, default); n.Koy(x, y, z, yon); if (dusT > 2.6f) { mod = Mod.Yaya; vx = vz = 0; Olay.Yay("kalkti"); } }
            else { x = Motor.x; z = Motor.z; y = Motor.y; yon = Motor.yon; hiz = Mathf.Abs(Motor.hiz); s.Uygula(Poz.Sur, dt, new PozAyar { don = Motor.don, gaz = Girdi.gaz, ayak = hiz < 1 }); n.t.SetPositionAndRotation(Motor.n.t.TransformPoint(new Vector3(0, .06f, -.2f)), Motor.n.t.rotation); if (Girdi.Bas(Tus.Korna)) { Ses.Cal("korna"); Olay.Yay("korna"); } if (G.OyuncuOzgur && Girdi.Bas(Tus.Bin)) In(); }
            n.Yaz(dt);
        }
    }

    /// Oyuncunun motoru. (İlk hâl: basit sürüş; sahibi gerçek fiziği yazar: tek teker, frensiz drift, uçuş.)
    public static class Motor
    {
        public static float x, y, z, yon, vx, vz, hiz, don, teker, kay, tekerSn, driftPuan; public static bool havada, frenli; public static Nesne n;   // teker: ön kalkış açısı (rad) · kay: 0..1 kayma
        public static bool Var => G.k.motor.var && !G.k.borc.cekildi;
        public static void Kur() { x = G.k.motor.x; z = G.k.motor.z; yon = G.k.motor.yon; y = Yuk(x, z); n = new Nesne("Motor", null); Yenile(); }
        static readonly Rk?[] NEON = { null, 0xff2fa0, 0x2fd0ff, 0x6cff3a };
        /// Arka koltuktaki yolcuyu motorla birlikte yerleştirir (taksi müşterisi, Defne). Poz.Arka ile kullanılır.
        public static void Arkaya(Nesne yolcu) => yolcu.t.SetPositionAndRotation(n.t.TransformPoint(new Vector3(0, .06f, -.56f)), n.t.rotation);
        /// Renk/parça değişince ağı yeniden kurar.
        public static void Yenile() { var q = G.k.motor; var e = n.Ag; n.Ag = Arac.MotorAg(q.renk, new MotorMod { hiz = q.hiz, egzoz = q.egzoz, fren = q.fren, lastik = q.lastik, neon = NEON[Mathf.Clamp(q.neon, 0, 3)] }); if (e != null) Object.Destroy(e); }
        public static void Getir(float px, float pz, float a) { x = px; z = pz; yon = a; vx = vz = hiz = teker = 0; y = Zemin(x, z); }
        public static void Adim(float dt)
        {
            bool bin = Oyuncu.mod == Mod.Motor; float gz = bin ? Girdi.gaz : 0, fr = bin ? Girdi.fren : 0; don += ((bin ? Girdi.yon.x : 0) - don) * Mathf.Min(1, dt * 9); hiz += (gz * 7 - fr * 13 * Mathf.Sign(hiz) - hiz * .35f) * dt; if (!bin) hiz *= 1 - Mathf.Min(1, dt * 4);
            yon += don * Mathf.Clamp(hiz / 4, -1, 1) * 1.8f * dt; vx = Mathf.Sin(yon) * hiz; vz = Mathf.Cos(yon) * hiz; x += vx * dt; z += vz * dt; if (Carp(ref x, ref z, .5f, y + .25f) != default) hiz *= .6f; y = Zemin(x, z);
            n.Acik = Var; n.t.SetPositionAndRotation(new Vector3(x, y, z), Quaternion.Euler(0, yon * Mathf.Rad2Deg, bin ? -don * Mathf.Min(.6f, Mathf.Abs(hiz) * .04f) * Mathf.Rad2Deg : 8)); tek += hiz * dt / Arac.TEKR; Arac.MotorKemik(n.m, Quaternion.identity, don * .3f, tek); n.Yaz(dt);
        }
        static float tek;
    }
}
