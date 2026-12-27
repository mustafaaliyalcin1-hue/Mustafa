using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Arkadaşın mahalledeki bedeni ve motoru. Yeri Arkadas'tan gelir; motoru bir Bot olduğu için trafik ona yol verir, yayalar önünden kaçar.
    public sealed class Dost
    {
        public static readonly List<Dost> hepsi = new List<Dost>();
        public readonly Arkadas a; Nesne n; readonly Iskelet s = new Iskelet(); Bot b; int surum = -1; float dusT, yatT, takla, tozT; bool dustu; KopekN kopek;

        public static void Kur()
        {
            Oda.gitti += a => { for (int i = hepsi.Count - 1; i >= 0; i--) if (hepsi[i].a == a) { hepsi[i].Sil(); hepsi.RemoveAt(i); } };
        }
        Dost(Arkadas a) { this.a = a; }
        void Sil() { if (kopek != null) { kopek.n.Sil(); kopek = null; } if (n != null) { Object.Destroy(n.Ag); n.Sil(); n = null; } if (b != null) { Object.Destroy(b.motor.Ag); Object.Destroy(b.surucu.Ag); b.Sil(); b = null; } }
        public static Dost Al(Arkadas a) { for (int i = 0; i < hepsi.Count; i++) if (hepsi[i].a == a) return hepsi[i]; return null; }

        /// Görünüş ve motor: berberde/ustada değiştirdikleri görünür. Üstünü değiştirmemişse kendi oda renginden giyer ki kimin kim olduğu seçilsin.
        void Giydir()
        {
            surum = a.surum; var q = a.b; var g = Insan.Kisi["abi"].Kopya(); g.sacTip = q.st; g.sac = q.g[0]; g.biyik = Mathf.Clamp(q.g[1], 0, 3); g.sakal = Mathf.Clamp(q.g[2], 0, 2); var r = a.Renk; g.ust = q.g[3] == 0x8e2f2b ? (r.r << 16 | r.g << 8 | r.b) : q.g[3];
            if (q.g.Length > 9) Terzi.Giydir(g, q.g[5], q.g[6], q.g[7], q.g[8], q.g[9]); float ex = a.x, ez = a.z, ey = a.yon; Sil(); n = new Nesne("Dost", Insan.Ag(g), s.m) { Acik = false }; int D(int i, int c) => Mathf.Clamp(q.m[i], 0, c); int neon = D(6, 3);
            b = Bot.Yap(q.m[1], g, ex, ez, ey, new MotorMod { tip = q.m.Length > 8 ? D(8, Arac.CESIT - 1) : 0, hiz = D(2, 3), fren = D(3, 3), lastik = D(4, 3), egzoz = D(5, 3), korna = D(7, 3), neon = Motor.NeonRenk(neon) }); b.noktasiz = true; b.Acik = false; if (q.g.Length > 4 && q.g[4] > 0) { kopek = new KopekN(); kopek.n.Acik = false; kopek.x = 9999; }
        }

        /// Sürenler, yürüyenler, düşenler. Oyuncu.Adim'dan önce çağrılır: biri arkadaşının arkasındaysa yerini bu kareden alır. dt 0: dünya durmuş.
        public static void Adim(float dt)
        {
            for (int i = 0; i < Oda.kisiler.Count; i++) { var a = Oda.kisiler[i]; if (!a.tanindi || !a.yerVar) continue; var d = Al(a); if (d == null) hepsi.Add(d = new Dost(a)); if (d.surum != a.surum) d.Giydir(); d.Yerles(dt); }
        }
        void Yerles(float dt)
        {
            bool gor = a.Ortada && !G.icerde && G.basladi, sur = a.mod == OdaMod.Motor; b.motor.Acik = gor && a.Var(Arkadas.MOTORVAR); b.surucu.Acik = b.motor.Acik && sur; n.Acik = gor && !sur; if (!gor) { b.x = 9999; b.vx = b.vz = b.v = 0; return; }
            if (sur) { b.selam = a.Var(Arkadas.SELAM); b.Uzaktan(a.x, a.z, a.yon, a.vx, a.vz, a.don, a.teker, a.yatis, a.Var(Arkadas.HAVADA) ? Mathf.Max(0, a.y - Zemin(a.x, a.z)) : 0, dt); if (a.Var(Arkadas.DRIFT) && dt > 0 && (tozT -= dt) <= 0) { tozT = .05f; Oyuncu.Toz(a.x - Mathf.Sin(a.yon) * .6f, a.y, a.z - Mathf.Cos(a.yon) * .6f, .34f, .8f); } dustu = false; return; }
            if (a.Var(Arkadas.MOTORVAR)) b.Uzaktan(a.mx, a.mz, a.myon, 0, 0, 0, 0, a.Var(Arkadas.YATIK) ? 1.15f : -.15f, 0, dt); else b.x = 9999;
            if (a.mod == OdaMod.Yolcu) return; if (a.mod == OdaMod.Dusme) { Dusme(dt); return; } dustu = false;
            if (a.poz > 0) s.Uygula((Poz)(a.poz - 1), dt, new PozAyar { q = a.pq, y = a.py, hiz = a.Hiz }); else s.Uygula(Poz.Yuru, dt, new PozAyar { hiz = a.Var(Arkadas.HAVADA) ? .6f : a.Hiz, tepsi = a.Var(Arkadas.TEPSI) }); n.Koy(a.x, a.y, a.z, a.yon); n.Yaz(dt);
        }
        /// Arkadaşın köpeği: yayaysa peşinden koşar, motordaysa arkasında oturur (orada biri varsa görünmez).
        void KopekAdim(float dt)
        {
            if (kopek == null) return; bool gor = a.Ortada && !G.icerde && G.basladi && a.mod != OdaMod.Yolcu; if (gor && a.mod == OdaMod.Motor) { bool bos = !a.Var(Arkadas.DOLU) && a.binili == null; foreach (var o in Oda.kisiler) if (o.binili == a.id) bos = false; if (Birlikte.tasiyan == a) bos = false; if (bos && Koltuk(out var p, out var q)) { kopek.n.Acik = true; kopek.Bindir(p, q, Araba, dt); return; } gor = false; }
            kopek.n.Acik = gor; if (!gor) { kopek.x = 9999; return; } if (kopek.x > 9000 || Hip(kopek.x - a.x, kopek.z - a.z) > 30) kopek.Koy(a.x - Mathf.Sin(a.yon) * 1.5f, a.z - Mathf.Cos(a.yon) * 1.5f, a.yon); if (kopek.Izle(a.x, a.z, 1.9f, Mathf.Max(3.4f, a.Hiz + 2.4f), dt)) kopek.Koy(a.x - Mathf.Sin(a.yon) * 1.5f, a.z - Mathf.Cos(a.yon) * 1.5f, a.yon); kopek.Ciz(dt);
        }
        /// Düşüş: havada takla, yerde yatış, sersem kalkış (karşı taraftaki sahnenin sade hâli).
        void Dusme(float dt)
        {
            if (!dustu) { dustu = true; dusT = yatT = takla = 0; } dusT += dt; bool hava = yatT <= 0 && dusT < 2 && (dusT < .25f || a.y > Zemin(a.x, a.z) + .12f); if (hava) takla += 7 * dt; else { yatT += dt; takla = Mathf.Lerp(takla, Mathf.Round(takla / TAU) * TAU, 1 - Mathf.Exp(-16 * dt)); }
            s.Uygula(hava ? Poz.Dus : yatT < .9f ? Poz.Yat : Poz.Sersem, dt, default); var q = Quaternion.AngleAxis(a.yon * Mathf.Rad2Deg, Vector3.up) * Quaternion.AngleAxis(takla * Mathf.Rad2Deg, Vector3.right); n.t.SetPositionAndRotation(new Vector3(a.x, a.y + .62f, a.z) - q * new Vector3(0, .62f, 0), q); n.Yaz(dt);
        }
        /// Arka koltuktakiler: taşıyanın (belki sensin) motoru bu karede yerini aldıktan sonra. Oyuncu.Adim'dan sonra çağrılır.
        public static void Yolcular(float dt)
        {
            for (int i = 0; i < hepsi.Count; i++)
            {
                var d = hepsi[i]; var a = d.a; d.KopekAdim(dt); if (a.mod != OdaMod.Yolcu || !d.n.Acik) continue; Vector3 p; Quaternion q; bool var = true, ar = false;
                if (a.binili == Oda.ben && Oyuncu.mod == Mod.Motor) { p = Motor.Nokta(Motor.D.yolcu); q = Motor.Don; ar = Motor.Araba; } else if (a.binili == null || !(Al(Oda.Al(a.binili)) is Dost t) || !t.Koltuk(out p, out q)) { p = a.Ayak; q = Quaternion.AngleAxis(a.yon * Mathf.Rad2Deg, Vector3.up); var = false; } else ar = t.b.tip == Arac.TOFAS;
                d.s.Uygula(!var ? Poz.Yuru : ar ? Poz.Direksiyon : Poz.Arka, dt, new PozAyar { q = ar ? 1 : 0 }); d.n.t.SetPositionAndRotation(p, q); d.n.Yaz(dt); if (var) { a.x = p.x; a.y = p.y - .06f; a.z = p.z; }
            }
        }
        public bool Araba => b != null && b.tip == Arac.TOFAS;
        /// Motorunun arka koltuğu; motorda değilse false.
        public bool Koltuk(out Vector3 p, out Quaternion q) { p = default; q = Quaternion.identity; if (b == null || a.mod != OdaMod.Motor || !b.motor.Acik) return false; p = b.motor.t.TransformPoint(b.motor.m[0].MultiplyPoint3x4(Arac.Dz(b.tip).yolcu)); q = b.motor.t.rotation * b.motor.m[0].rotation; return true; }
    }
}
