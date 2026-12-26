using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using static Mahalle.Harita;

namespace Mahalle
{
    [Serializable] public class KSilah { public int sahip, secili = 1, rekor, gun = -1, gunluk, baskin; public int[] sarjor = new int[6], yedek = new int[6]; }

    /// Bir silah çeşidi. sac: saçılma (derece) · tep: tepme · dol: doldurma süresi · namlu: ağızdaki nokta (kabza 0,0,0; ileri +z).
    public sealed class SilahTip { public int id, fiyat, mermi, paket, sarjor, sacma = 1; public string ad, soz, ses, ik = Ikon.nisan; public float ara, menzil, sac, tep, dol, fov = 42; public bool oto, uzun, durbun, roket; public Vector3 namlu; }

    /// Merminin değebileceği görev hedefi (poligon tahtası, haydut).
    public interface IVurulan { Vector3 Orta { get; } bool Carp(Vector3 o, Vector3 d, ref float t); void Vur(Vector3 p, Vector3 d, SilahTip s); }

    /// Silahlar: çekme, nişan, ateş, doldurma, Silahçı Şakir'in tezgâhı. Kan yok; vurulan düşer, söylenir, kaçar.
    public static class Silah
    {
        public static readonly SilahTip[] TIP = { null,
            new SilahTip { id = 1, ad = "Tabanca", soz = "Küçük, hafif, lafı kısa. Her cebe sığar.", fiyat = 400, mermi = 30, paket = 24, sarjor = 12, ara = .2f, menzil = 90, sac = .5f, tep = .022f, dol = 1.1f, ses = "tabanca", namlu = new Vector3(0, .085f, .23f) },
            new SilahTip { id = 2, ad = "Pompalı", soz = "Yakından selam verir, uzaktan duyulur.", fiyat = 900, mermi = 40, paket = 12, sarjor = 6, ara = .78f, menzil = 42, sac = 3.4f, sacma = 8, tep = .075f, dol = 1.7f, uzun = true, ses = "pompali", namlu = new Vector3(0, .085f, .84f) },
            new SilahTip { id = 3, ad = "Taramalı", soz = "Çok konuşur, durmaz. Halam gibi.", fiyat = 1600, mermi = 60, paket = 60, sarjor = 30, ara = .1f, menzil = 120, sac = 1.1f, tep = .014f, dol = 1.6f, oto = true, uzun = true, ses = "taramali", namlu = new Vector3(0, .07f, .76f) },
            new SilahTip { id = 4, ad = "Dürbünlü tüfek", soz = "Karşı mahalledeki çayın demini görürsün.", fiyat = 2400, mermi = 50, paket = 10, sarjor = 5, ara = 1.2f, menzil = 420, sac = .04f, tep = .07f, dol = 2, fov = 13, uzun = true, durbun = true, ses = "durbunlu", namlu = new Vector3(0, .075f, 1.04f) },
            new SilahTip { id = 5, ad = "Roketatar", soz = "Sinek için değil. Defalarca söyledim.", fiyat = 4000, mermi = 120, paket = 3, sarjor = 1, ara = .5f, menzil = 220, sac = .3f, tep = .11f, dol = 1.9f, uzun = true, roket = true, ik = Ikon.roket, ses = "roket", namlu = new Vector3(0, .16f, .72f) } };
        static KSilah K => G.k.silah; public static bool odunc;   // poligonda silahı olmayana verilen tabanca
        public static bool Sahip(int i) => (K.sahip & 1 << i) != 0 || odunc && i == 1; public static bool Var => K.sahip != 0 || odunc;
        static int no; public static bool Acik => no > 0; public static SilahTip T => TIP[no]; public static readonly List<IVurulan> hedefler = new List<IVurulan>();
        /// Nişan gücü (kamera ve poz için, 0..1), silah çekik gücü.
        public static float nisK, cekK; public static bool nisan; public static bool Durbun => no > 0 && T.durbun && nisan && nisK > .6f; static bool nisKilit;
        static float bek, basT, dolT, atesT = 9, tepK, tepG, sacK, hizK, hedK, vurT, sucT, panT, yolT, agT, balT, seciT, doG; static Nesne el, roketN; static readonly Mesh[] ag = new Mesh[6]; static Vector3 roketP, roketV; static float roketT; static bool hedefte;
        public static int atilan, isabet; static Kisi Sakir => Kisiler.Al("sakir"); static readonly List<(Kisi k, float t)> sersem = new List<(Kisi, float)>();

        public static void Kur()
        {
            el = new Nesne("Silah", null); el.Acik = false; roketN = new Nesne("Roket", RoketAg()); roketN.Acik = false; UiKur();
            var s = Sakir; if (s != null) { s.konus = Konus; Olay.Dinle("oyunBasladi", () => s.konus = Konus); }
            Olay.Dinle("oyunBasladi", () => { odunc = false; Kaldir(); roketN.Acik = false; roketT = 0; sersem.Clear(); if (K.sarjor == null || K.sarjor.Length < 6) K.sarjor = new int[6]; if (K.yedek == null || K.yedek.Length < 6) K.yedek = new int[6]; });
            Test.Ekle("silah", a => { if (a[1] == "ver") { for (int i = 1; i < 6; i++) if (a.Length < 3 || a[2] == "hepsi" || int.Parse(a[2]) == i) Al(i); } else if (a[1] == "sec") Sec(int.Parse(a[2])); else if (a[1] == "ac") Tezgah(); else if (a[1] == "kapat") pen?.Kapat(); else if (a[1] == "al") { int i = int.Parse(a[2]); Sat(TIP[i], Sahip(i)); } else if (a[1] == "bak") { var q = new Vector3(Test.F(a[2]), Test.F(a[3]), Test.F(a[4])); Bak(q); } else Kaldir(); });   // silah ver [1-5] · silah sec 3 · silah bak x y z · silah ac · silah kaldir
            Test.Deger("silah", () => no); Test.Deger("sarjor", () => no > 0 ? K.sarjor[no] : -1); Test.Deger("yedek", () => no > 0 ? K.yedek[no] : -1); Test.Deger("isabet", () => isabet); Test.Deger("atilan", () => atilan); Test.Deger("nisan", () => nisK); Test.Deger("doluyor", () => dolT > 0 ? 1 : 0);
        }
        static void Bak(Vector3 q) { var c = Oyuncu.Yer + Vector3.up * 1.6f; var d = q - c; Kamera.yaw = Mathf.Atan2(d.x, d.z); Kamera.egim = -Mathf.Atan2(d.y, Hip(d.x, d.z)); }

        // ---- Çekme, değiştirme
        static bool IsUygun => G.isAdi == null || G.isAdi == "poligon" || G.isAdi == "baskin";
        static bool Uygun => Oyuncu.mod == Mod.Yaya && Oyuncu.sirt == null && !G.icerde && IsUygun && !Kavga.aktif && G.basladi;
        public static void Kaldir() { if (no == 0 && !el.Acik) return; no = 0; el.Acik = false; nisan = nisKilit = false; dolT = basT = 0; Oyuncu.hedefYon = null; }
        public static void Sec(int i) { if (i < 1 || i > 5 || !Sahip(i) || !Uygun) return; if (no == i) return; no = K.secili = i; el.Ag = ag[i] != null ? ag[i] : ag[i] = Model(i); dolT = 0; bek = .3f; atesT = 9; seciT = 1.4f; nisKilit = false; Ses.Cal("silahCek"); if (K.sarjor[i] == 0) Doldur(); }
        /// Fare tekerleği: sahip olunan silahlar arasında gezer.
        public static void Sira(int y) { if (no > 0) for (int i = 1; i < 5; i++) { int q = ((no - 1 + y * i) % 5 + 5) % 5 + 1; if (Sahip(q)) { Sec(q); return; } } }
        /// Silah tuşu: çeker; hemen bir daha basılırsa sıradakine geçer; beklenip basılırsa kaldırır.
        static void Dugme()
        {
            if (!Var) { Arayuz.KisaMesaj("Silahın yok. Silahçı Şakir, Yeni Mahalle Caddesi'nde."); return; }
            if (no == 0) { int s = K.secili; if (!Sahip(s)) for (s = 1; s < 6 && !Sahip(s);) s++; Sec(s); return; }
            if (seciT > 0) for (int i = 1; i < 5; i++) { int q = (no - 1 + i) % 5 + 1; if (Sahip(q)) { Sec(q); return; } } Ses.Cal("silahCek", .6f); Kaldir();
        }

        public static void Adim(float dt)
        {
            if (no > 0 && !Uygun) Kaldir(); if (!Uygun) { if (G.OyuncuOzgur && Girdi.Bas(Tus.Silah)) Arayuz.KisaMesaj(Kavga.aktif ? "Kavgada yumruk konuşur." : Oyuncu.mod == Mod.Motor ? "İki elin gidonda. Önce in." : "Şimdi silah zamanı değil."); }
            else if (G.OyuncuOzgur) { if (Girdi.Bas(Tus.Silah)) Dugme(); else if (Girdi.rakam > 0 && Var) Sec(Girdi.rakam); }
            bek -= dt; basT -= dt; atesT += dt; seciT -= dt; vurT -= dt; sucT -= dt; panT -= dt; yolT -= dt; balT -= dt; float g = tepG * (1 - Mathf.Exp(-9 * dt)); Kamera.egim += g * .8f; tepG -= g; tepK = Mathf.Max(0, tepK - dt * 7); sacK = Mathf.Max(0, sacK - dt * 5);
            for (int i = sersem.Count - 1; i >= 0; i--) { var (k, t) = sersem[i]; t -= dt; if (t <= 0) { if (k.poz == Poz.Sersem) { k.poz = Poz.Bekle; k.ayar = default; } sersem.RemoveAt(i); } else sersem[i] = (k, t); }
            CanAdim(dt); RoketAdim(dt); if (no > 0 && G.OyuncuOzgur) Kullan(dt); else nisan = false; bool dn = no > 0 && (nisan || atesT < .9f); cekK = Mathf.MoveTowards(cekK, no > 0 ? 1 : 0, dt * 6); nisK = Mathf.MoveTowards(nisK, dn ? 1 : 0, dt * (dn ? 9 : 4)); hizK = Mathf.MoveTowards(hizK, nisan && no > 0 ? 1 : 0, dt * 6);
            if (no > 0) { if (dn) { Oyuncu.hedefYon = Kamera.yaw; hedK = 1; } else if (hedK > 0) { hedK = 0; Oyuncu.hedefYon = null; } } else hedK = 0; UiCiz(dt);
        }
        static void Kullan(float dt)
        {
            if (Girdi.Bas(Tus.Kacin) && Girdi.mobil) nisKilit = !nisKilit; nisan = (Girdi.nisan || nisKilit) && dolT <= 0; if (Girdi.Bas(Tus.Tokat)) basT = .16f;
            if (dolT > 0) { dolT -= dt; if (dolT <= 0) { int b = Mathf.Min(T.sarjor - K.sarjor[no], Sinirsiz ? 999 : K.yedek[no]); K.sarjor[no] += b; if (!Sinirsiz) K.yedek[no] -= b; Ses.Cal("silahCek", .8f); } return; }
            if (bek > 0 || !(basT > 0 || T.oto && Girdi.ates)) return; basT = 0; if (atesT > .9f && nisK < .5f) { atesT = .3f; bek = .07f; basT = .16f; return; }   // önce silah doğrulur, sonra patlar
            if (K.sarjor[no] <= 0) { if (!Doldur()) { Ses.Cal("silahBos"); bek = .35f; if (balT <= 0) { balT = 3; Arayuz.KisaMesaj("Mermi bitti. Şakir'de var, bedava değil.", 2); } } return; } Ates();
        }
        static bool Sinirsiz => G.isAdi == "poligon";
        static bool Doldur() { if (K.yedek[no] <= 0 && !Sinirsiz || dolT > 0) return false; dolT = T.dol; Ses.Cal("silahDoldur"); return true; }

        // ---- Ateş
        public enum Ne { Yok, Duvar, Yer, Yaya, Kisi, Araba, Dost, Memur, Gorev }
        public struct Iz { public Ne ne; public float t; public Vector3 p; public object o; }
        /// Dik silindire (kişi) ışın.
        public static bool Kap(Vector3 o, Vector3 d, float x, float y, float z, float r, float boy, ref float t)
        {
            float a = d.x * d.x + d.z * d.z; if (a < 1e-5f) return false; float ex = o.x - x, ez = o.z - z, b = ex * d.x + ez * d.z, c = ex * ex + ez * ez - r * r, k = b * b - a * c; if (k < 0) return false; float s = (-b - Mathf.Sqrt(k)) / a; if (s < 0 || s >= t) return false; float h = o.y + d.y * s - y; if (h < 0 || h > boy) return false; t = s; return true;
        }
        static bool Kutu(Vector3 o, Vector3 d, Araba c, ref float t)
        {
            float s = Mathf.Sin(c.yon), k = Mathf.Cos(c.yon), ex = o.x - c.x, ez = o.z - c.z; if (ex * ex + ez * ez > (t + 4) * (t + 4)) return false; var a = new Vector3(ex * k - ez * s, o.y - c.y - .75f, ex * s + ez * k); var v = new Vector3(d.x * k - d.z * s, d.y, d.x * s + d.z * k); var y = new Vector3(.9f, .75f, c.tip == "dolmus" ? 2.6f : 2.1f); float t0 = 0, t1 = t;
            for (int i = 0; i < 3; i++) { if (Mathf.Abs(v[i]) < 1e-5f) { if (Mathf.Abs(a[i]) > y[i]) return false; continue; } float p = (-y[i] - a[i]) / v[i], q = (y[i] - a[i]) / v[i]; if (p > q) (p, q) = (q, p); t0 = Mathf.Max(t0, p); t1 = Mathf.Min(t1, q); if (t0 > t1) return false; } if (t0 <= 0 || t0 >= t) return false; t = t0; return true;
        }
        public static Iz Tara(Vector3 o, Vector3 d, float menzil)
        {
            var r = new Iz { t = Isin(o, o + d * menzil) * menzil }; if (r.t < menzil - .01f) r.ne = Ne.Duvar; float son = Mathf.Min(r.t, 260);
            if (d.y < .15f) for (float t = 1.2f; t < son; t += t < 40 ? .8f : 2.5f) { var q = o + d * t; if (q.y < Mathf.Max(DENIZ, Zemin(q.x, q.z))) { for (int i = 0; i < 5; i++) { t -= .3f / (i + 1); q = o + d * t; if (q.y > Mathf.Max(DENIZ, Zemin(q.x, q.z))) break; } r.ne = Ne.Yer; r.t = t; break; } }
            foreach (var y in Yayalar.hepsi) if (y.acik && y.hal != Yayalar.Hal.Dus && Kap(o, d, y.x, y.y, y.z, .36f, 1.85f, ref r.t)) { r.ne = Ne.Yaya; r.o = y; }
            foreach (var k in Kisiler.hepsi.Values) if (!k.gizli && !k.sahipli && Kap(o, d, k.x, k.y, k.z, .36f, k.oturur ? 1.3f : 1.85f, ref r.t)) { r.ne = Ne.Kisi; r.o = k; }
            foreach (var c in Trafik.arabalar) if (c.acik && Kutu(o, d, c, ref r.t)) { r.ne = Ne.Araba; r.o = c; }
            foreach (var a in Oda.kisiler) if (a.Ortada && Kap(o, d, a.x, a.y, a.z, .45f, 1.85f, ref r.t)) { r.ne = Ne.Dost; r.o = a; }
            if (Zabita.HedefTara(o, d, ref r.t)) r.ne = Ne.Memur; foreach (var h in hedefler) if (h.Carp(o, d, ref r.t)) { r.ne = Ne.Gorev; r.o = h; } r.p = o + d * r.t; return r;
        }
        static Vector3 Namlu => el.t.TransformPoint(T.namlu); static bool Poligonda => Oyuncu.x > Dunya.POL_X0 && Oyuncu.x < Dunya.POL_X1 && Oyuncu.z > 16 && Oyuncu.z < 55; static bool Serbest => Poligonda || G.isAdi == "baskin";
        static Vector3 Goz(out Vector3 d) { var t = Oyun.kam.transform; d = t.forward; return t.position + d * Mathf.Max(0, Vector3.Dot(Oyuncu.Yer + Vector3.up * 1.4f - t.position, d) + .35f); }
        /// Nişana en yakın hedefe küçük yardım: telefonda belirgin, farede çok az.
        static Vector3 Yardim(Vector3 o, Vector3 d)
        {
            float en = Mathf.Cos((T.durbun && nisan ? .35f : Girdi.mobil ? 6.5f : Girdi.aygit == Aygit.Kumanda ? 5 : 1.4f) * Mathf.Deg2Rad), m = T.menzil; var s = d; void Bk(Vector3 p) { var v = p - o; float u = v.magnitude; if (u < .5f || u > m) return; v /= u; float c = Vector3.Dot(v, d); if (c > en && Isin(o, p) > .98f) { en = c; s = v; } }
            foreach (var h in hedefler) Bk(h.Orta); if (hedefler.Count == 0 && G.isAdi == null) { foreach (var y in Yayalar.hepsi) if (y.acik && y.hal != Yayalar.Hal.Dus) Bk(y.Yer + Vector3.up * 1.15f); foreach (var a in Oda.kisiler) if (a.Ortada) Bk(new Vector3(a.x, a.y + 1.15f, a.z)); } return s;
        }
        static void Ates()
        {
            K.sarjor[no]--; bek = T.ara; bool ilk = atesT > .4f; atesT = 0; atilan++; var o = Goz(out var d); d = Yardim(o, d); var n = Namlu; tepK = 1; Ses.Cal(T.ses); Kamera.sars = Mathf.Max(Kamera.sars, .05f + T.tep * 2.2f); Kopru.Titret(T.sacma > 1 || T.roket ? 40 : 15);
            Oyun.parca.Ekle(n, d * .6f, .07f, .34f + T.tep * 2.5f, .1f, new Color32(255, 205, 110, 255), .95f, 0, 2); for (int i = 0; i < 3; i++) Oyun.parca.Ekle(n + d * .05f, d * G.Ras(1.2f, 2.6f) + Vector3.up * G.Ras(.1f, .5f), G.Ras(.3f, .6f), .05f, .26f, new Color32(214, 208, 196, 255), .3f);
            if (!T.roket) Oyun.parca.Ekle(el.t.TransformPoint(new Vector3(.03f, .08f, .04f)), Oyuncu.n.t.right * G.Ras(1.4f, 2.2f) + Vector3.up * G.Ras(1.4f, 2.2f), .7f, .03f, .03f, T.sacma > 1 ? new Color32(190, 50, 36, 255) : new Color32(226, 178, 74, 255), 1, 9.8f);
            float sc = T.sac * (nisan ? .45f : 1) * (1 + sacK * .5f) + (Oyuncu.hiz > 1 && !nisan ? .8f : 0); if (T.durbun && !nisan) sc = 2.2f; sacK = Mathf.Min(3, sacK + (T.oto ? .55f : 1)); Kamera.egim -= T.tep; tepG += T.tep; Kamera.yaw += G.Ras(-.25f, .25f) * T.tep;
            if (Oda.Acik && yolT <= 0) { yolT = .28f; Oda.Yolla("ates", null, no, Mathf.RoundToInt(Mathf.Atan2(d.x, d.z) * 100) + "," + Mathf.RoundToInt(d.y * 100)); }
            if (T.roket) { roketP = n; roketV = (o + d * T.menzil - n).normalized * 38; roketT = 6; roketN.Acik = true; Duyuldu(true); return; }
            object son = null; for (int i = 0; i < T.sacma; i++) { var q = Quaternion.LookRotation(d); var r = UnityEngine.Random.insideUnitCircle * Mathf.Tan(sc * Mathf.Deg2Rad); var v = q * new Vector3(r.x, r.y, 1).normalized; var iz = Tara(o, v, T.menzil); Cizgi(n, iz.p, i); Degdi(iz, v, ref son); } Duyuldu(ilk);
        }
        internal static void Cizgi(Vector3 a, Vector3 b, int i) { float u = Vector3.Distance(a, b); int n = i == 0 ? Mathf.Clamp((int)(u / 2.2f), 2, 12) : 2; for (int k = 0; k < n; k++) Oyun.parca.Ekle(Vector3.Lerp(a, b, (k + G.Ras(.1f, .9f)) / n), (b - a) / Mathf.Max(1, u) * 9, .06f, .035f, .05f, new Color32(255, 226, 160, 255), .55f, 0, 2); }
        /// Silah sesini mahalle duyar: yayalar kaçışır, zabıta kulak kabartır. Poligonda ve baskında kimse şaşırmaz.
        static void Duyuldu(bool ilk) { if (Serbest) return; if (panT <= 0) { panT = .6f; Yayalar.Panik(Oyuncu.x, Oyuncu.z, 32); } Olay.Yay("silahSesi", Oyuncu.Yer); if (sucT <= 0 && ilk) { sucT = 7; Zabita.Suc(.5f, "Mahallede silah sesi var"); } }

        static readonly string[] VURULDU = { "Ceketim! Daha taksiti bitmedi!", "Vuruldum! Gururumdan!", "Yedim yedim, bir daha atma!", "Bu ne biçim selam!", "Ben yoldan geçiyodum ya!", "Çelik yelek almıştım, evde kaldı!", "Anne! Adam ateş ediyo!", "Şemsiyemi delseydin bari!" };
        static readonly string[] KISI = { "Ayıp ama! Ben seni böyle mi büyüttüm?", "Dükkânın camı pahalı, bana sık bari!", "Başım dönüyo, iki tane sensin.", "Bir dahakine kapıyı çal!", "Önlüğüm! Yeni ütülemiştim!" }, KAPORTA = { "Kaportam!", "Daha yeni boyattım!", "Kasko bunu yazmıyo!", "Araba bu, tenekeci değil!" };
        static void Degdi(in Iz z, Vector3 d, ref object son)
        {
            switch (z.ne)
            {
                case Ne.Duvar: Toz(z.p, d, 5, new Color32(196, 184, 164, 255)); break;
                case Ne.Yer: if (z.p.y < DENIZ + .05f) for (int i = 0; i < 7; i++) Oyun.parca.Ekle(z.p, new Vector3(G.Ras(-.7f, .7f), G.Ras(1.5f, 4), G.Ras(-.7f, .7f)), .7f, .07f, .12f, new Color32(214, 240, 248, 255), .7f, 9.8f); else Toz(z.p, -Vector3.up, 6, Motor.TozRenk(z.p.x, z.p.z)); break;
                case Ne.Gorev: isabet++; Vurdum(); ((IVurulan)z.o).Vur(z.p, d, T); break;
                case Ne.Yaya: if (son == z.o) break; son = z.o; isabet++; Vurdum(); YayaVur((Yaya)z.o, d, 2.2f + T.tep * 26); break;
                case Ne.Kisi: if (son == z.o) break; son = z.o; Vurdum(); KisiVur((Kisi)z.o); break;
                case Ne.Memur: Vurdum(); Tuy(z.p, d); Zabita.Vur(new Vector3(z.p.x, 0, z.p.z), true); Zabita.Suc(1.5f, "Memura ateş ettin"); break;
                case Ne.Araba: { var c = (Araba)z.o; Vurdum(); for (int i = 0; i < 4; i++) Oyun.parca.Ekle(z.p, new Vector3(G.Ras(-2f, 2), G.Ras(.5f, 3), G.Ras(-2f, 2)) - d * 1.5f, G.Ras(.15f, .35f), .05f, .02f, new Color32(255, 210, 120, 255), 1, 9, 2); if (son == z.o) break; son = z.o; Ses.Cal("sac", .8f, z.p); ArabaVur(c); break; }
                case Ne.Dost: if (son == z.o) break; son = z.o; { var a = (Arkadas)z.o; Vurdum(); Tuy(z.p, d); Oda.Yolla("mermi", a.id, no); break; }
            }
        }
        static void Vurdum() { vurT = .22f; }
        static void Toz(Vector3 p, Vector3 d, int n, Color32 c) { for (int i = 0; i < n; i++) Oyun.parca.Ekle(p, new Vector3(G.Ras(-.8f, .8f), G.Ras(.1f, 1.1f), G.Ras(-.8f, .8f)) - d * .7f, G.Ras(.25f, .6f), .05f, .2f, c, .55f, 1.5f); }
        /// Montun içinden çıkan tüyler: isabetin kansız gösterimi.
        public static void Tuy(Vector3 p, Vector3 d) { for (int i = 0; i < 12; i++) Oyun.parca.Ekle(p, new Vector3(G.Ras(-1.4f, 1.4f), G.Ras(.3f, 1.9f), G.Ras(-1.4f, 1.4f)) + d * .8f, G.Ras(.8f, 1.7f), .05f, .075f, i % 3 == 0 ? new Color32(214, 205, 190, 255) : new Color32(250, 247, 238, 255), .95f, .9f); Ses.Cal("tuy", .8f, p); }
        static void YayaVur(Yaya y, Vector3 d, float g) { Tuy(new Vector3(y.x, y.y + 1.2f, y.z), d); Yayalar.Vuruldu(y, d.x * g, d.z * g, VURULDU); if (!Serbest) { Zabita.Suc(1, "Vatandaşa ateş ettin"); G.Itibar(-5, "Vatandaşa ateş ettin"); } }
        static void KisiVur(Kisi k)
        {
            if (k.id == "defne") { Konusma.Balon(k, "Ciddi misin sen?", 2.2f); Ses.Cal("kotu", .6f); return; } Tuy(k.Yer + Vector3.up * 1.2f, default); Konusma.Balon(k, k.id == "sakir" ? "Bana, sattığım malla ha?" : G.Sec(KISI), 2.6f); if (k.oturur || k.poz != Poz.Bekle && k.poz != Poz.Sersem) return; for (int i = 0; i < sersem.Count; i++) if (sersem[i].k == k) { sersem[i] = (k, 2.6f); return; }
            k.poz = Poz.Sersem; sersem.Add((k, 2.6f)); if (!Serbest) { Zabita.Suc(1, k.ad + " şikâyetçi"); G.Itibar(-6, "Esnafa ateş ettin"); }
        }
        static void ArabaVur(Araba c) { c.sok = Mathf.Max(c.sok, 1.8f); c.n.parla = .2f; c.yunusV += .7f; if (balT <= 0) { balT = 2.4f; var q = c; Konusma.Balon(() => q.Yer + Vector3.up * .4f, G.Sec(KAPORTA), 2); Ses.Cal("korna", .7f, c.Yer); } if (!Serbest) Zabita.Suc(.6f, "Arabaya ateş ettin"); }

        // ---- Roket ve patlama
        static void RoketAdim(float dt)
        {
            if (roketT <= 0) return; roketT -= dt; float u = roketV.magnitude * dt; var d = roketV.normalized; var z = Tara(roketP, d, u + .1f); roketP += roketV * dt; roketV += Vector3.down * 1.6f * dt; roketN.t.SetPositionAndRotation(roketP, Quaternion.LookRotation(roketV)); roketN.Yaz(dt); Oyun.parca.Ekle(roketP - d * .5f, -d * 2, .1f, .3f, .12f, new Color32(255, 176, 70, 255), .9f, 0, 2); for (int i = 0; i < 2; i++) Oyun.parca.Ekle(roketP - d * G.Ras(.3f, 1), new Vector3(G.Ras(-.3f, .3f), G.Ras(0, .4f), G.Ras(-.3f, .3f)), G.Ras(.7f, 1.3f), .12f, .5f, new Color32(226, 220, 208, 255), .4f);
            if (z.ne != Ne.Yok || roketT <= 0) { roketT = 0; roketN.Acik = false; if (z.ne == Ne.Gorev) ((IVurulan)z.o).Vur(z.p, d, TIP[5]); Patla(z.ne != Ne.Yok ? z.p : roketP, true); }
        }
        /// Çizgi film patlaması: çevredekiler savrulur, kimseye bir şey olmaz.
        public static void Patla(Vector3 p, bool benim)
        {
            Ses.Cal("patlama", 1, Hip(p.x - Oyuncu.x, p.z - Oyuncu.z) < 60 ? p : null as Vector3?); float ub = Vector3.Distance(p, Oyuncu.Yer); Kamera.sars = Mathf.Max(Kamera.sars, Mathf.Clamp(1.1f - ub * .018f, .1f, .9f)); Kopru.Titret(120); bool su = p.y < DENIZ + .3f;
            Oyun.parca.Ekle(p + Vector3.up * .5f, default, .22f, 2.5f, 7, new Color32(255, 214, 130, 255), 1, 0, 2); for (int i = 0; i < 16; i++) { float a = i * .3927f; Oyun.parca.Ekle(p + Vector3.up * .4f, new Vector3(Mathf.Sin(a) * G.Ras(3, 7), G.Ras(1, 6), Mathf.Cos(a) * G.Ras(3, 7)), G.Ras(.3f, .6f), 1, .3f, su ? new Color32(220, 242, 250, 255) : i % 2 == 0 ? new Color32(255, 150, 40, 255) : new Color32(255, 206, 80, 255), 1, 3, su ? 0 : 2); }
            for (int i = 0; i < 20; i++) Oyun.parca.Ekle(p + new Vector3(G.Ras(-1f, 1), G.Ras(.2f, 1.5f), G.Ras(-1f, 1)), new Vector3(G.Ras(-2.2f, 2.2f), G.Ras(1, 4.2f), G.Ras(-2.2f, 2.2f)), G.Ras(1.1f, 2.3f), .8f, G.Ras(1.8f, 3), su ? new Color32(214, 236, 244, 255) : i % 3 == 0 ? new Color32(92, 86, 80, 255) : new Color32(150, 142, 132, 255), .6f); Oyun.parca.Ekle(p + Vector3.up * .06f, default, 6, 3, 3.6f, new Color32(40, 36, 32, 255), su ? 0 : .5f, 0, 1);
            const float R = 7.5f; if (ub < 5.2f && Oyuncu.mod != Mod.Dusme && !G.icerde) { float dx = Oyuncu.x - p.x, dz = Oyuncu.z - p.z, u = Mathf.Max(.3f, Hip(dx, dz)); Oyuncu.Dus(dx / u * (15 - ub * 1.6f), dz / u * (15 - ub * 1.6f), "patlama"); if (benim) Arayuz.KisaMesaj("Biraz uzağa sıkman gerekiyordu.", 2); }
            if (!benim) return; int say = 0; foreach (var y in Yayalar.hepsi) { if (!y.acik || y.hal == Yayalar.Hal.Dus) continue; float dx = y.x - p.x, dz = y.z - p.z, u = Hip(dx, dz); if (u > R) continue; u = Mathf.Max(.3f, u); Yayalar.Vuruldu(y, dx / u * 6.4f, dz / u * 6.4f, VURULDU); say++; }
            foreach (var k in Kisiler.hepsi.Values) if (!k.gizli && !k.sahipli && k.id != "defne" && Hip(k.x - p.x, k.z - p.z) < R) KisiVur(k); foreach (var c in Trafik.arabalar) if (c.acik && Hip(c.x - p.x, c.z - p.z) < R + 1) { ArabaVur(c); c.sok = 4; c.zip = 3.6f; c.yatisV += G.Ras(-2f, 2); }
            foreach (var a in Oda.kisiler) if (a.Ortada && Hip(a.x - p.x, a.z - p.z) < R) Oda.Yolla("mermi", a.id, 5); for (int i = hedefler.Count - 1; i >= 0; i--) { var h = hedefler[i]; var o = h.Orta; if (Vector3.Distance(o, p) < R) h.Vur(o, (o - p).normalized, TIP[5]); } if (Motor.Var && Hip(Motor.x - p.x, Motor.z - p.z) < R && Oyuncu.mod != Mod.Motor) Motor.Devril("patlama");
            if (!Serbest) { Yayalar.Panik(p.x, p.z, 45); Zabita.Suc(say > 0 ? 2 : 1.5f, "Mahalleyi ayağa kaldırdın"); }
        }

        // ---- Odadaki arkadaşlar
        /// Arkadaşın ateşi: ses, namlu ışığı ve iz.
        public static void DostAtes(Arkadas a, int g, string s)
        {
            if (g < 1 || g > 5 || !a.Ortada || G.icerde || a.Uzak > 160) return; var q = (s ?? "").Split(','); if (q.Length < 2 || !int.TryParse(q[0], out int ya) || !int.TryParse(q[1], out int dy)) return; float yw = ya / 100f, h = Mathf.Clamp(dy / 100f, -1, 1), c = Mathf.Sqrt(1 - h * h); var d = new Vector3(Mathf.Sin(yw) * c, h, Mathf.Cos(yw) * c); var n = new Vector3(a.x, a.y + 1.3f, a.z) + d * .8f;
            Ses.Cal(TIP[g].ses, .9f, n); Oyun.parca.Ekle(n, d, .07f, .45f, .1f, new Color32(255, 205, 110, 255), .95f, 0, 2); float u = Isin(n, n + d * TIP[g].menzil) * TIP[g].menzil; for (float t = 1; t < u; t += .6f) { var p = n + d * t; if (p.y < Zemin(p.x, p.z)) { u = t; break; } } var son = n + d * Mathf.Min(u, 120); Cizgi(n, son, 0); if (g == 5) Patla(son, false); else Toz(son, d, 4, new Color32(196, 184, 164, 255));
        }
        /// Arkadaşın mermisi bana geldi: tüyler uçar, Haysiyet düşer, bitince yere serilirsin.
        public static void DostVurdu(Arkadas a, int g)
        {
            if (g < 1 || g > 5 || G.icerde || G.isAdi != null || Kavga.aktif || Oyuncu.mod == Mod.Dusme || a.Uzak > TIP[g].menzil + 20) return; float dx = Oyuncu.x - a.x, dz = Oyuncu.z - a.z, u = Mathf.Max(.3f, Hip(dx, dz)); Tuy(Oyuncu.Yer + Vector3.up * 1.2f, new Vector3(dx / u, 0, dz / u)); Yaralan(g == 5 ? 100 : g == 4 ? 60 : g == 2 ? 45 : g == 1 ? 20 : 26, dx / u, dz / u, a.ad + " seni devirdi. Montun delindi.");
        }
        /// Haysiyet kaybı (baskında ve arkadaş ateşinde ortak). Sıfırlanınca oyuncu düşer, true döner.
        public static bool Yaralan(float g, float dx, float dz, string soz)
        {
            canT = 6; Kavga.can -= g; Oyuncu.n.parla = .45f; Kamera.sars = Mathf.Max(Kamera.sars, .3f); Kopru.Titret(60); Ses.Cal("yumruk", .7f); if (Kavga.can > 0) return false; Kavga.can = 100; canT = 0; if (soz != null) Arayuz.KisaMesaj(soz, 2); Oyuncu.Dus(dx * 6, dz * 6, "mermi"); return true;
        }
        static float canT; public static void CanAdim(float dt) { if (canT <= 0 || Kavga.aktif) return; canT -= dt; if (canT < 3) Kavga.can = Mathf.Min(100, Kavga.can + dt * 30); if (canT <= 0) { Kavga.can = 100; return; } Gosterge.cubuk = ("Haysiyet", Kavga.can / 100, Kavga.can > 35 ? Arayuz.SARI : Arayuz.KIR); }

        // ---- Duruş: kollar silahı tutar, silah bakılan yeri gösterir
        static readonly Vector3 TU = new Vector3(-1.42f, -.2f, 0), TO = new Vector3(-.12f, 0, 0), TSU = new Vector3(-1.36f, -.62f, 0), TSO = new Vector3(-.2f, 0, 0), TIU = new Vector3(-.28f, 0, .1f), TIO = new Vector3(-.55f, -.2f, 0);
        static readonly Vector3 UU = new Vector3(-.72f, -.12f, .16f), UO = new Vector3(-1.5f, -.3f, 0), USU = new Vector3(-1.4f, -.66f, 0), USO = new Vector3(-.16f, 0, 0), UIU = new Vector3(-.3f, 0, .12f), UIO = new Vector3(-1.05f, -.45f, 0), UISU = new Vector3(-.78f, -.6f, 0), UISO = new Vector3(-.75f, -.2f, 0);
        /// Oyuncunun pozundan sonra çağrılır.
        public static void Pozla(Matrix4x4[] m, float dt)
        {
            if (no == 0) { if (el.Acik) el.Acik = false; return; } float k = nisK, e = Mathf.Clamp(Kamera.egim, -.9f, .8f) * k; k = k * k * (3 - 2 * k); var ek = new Vector3(e * .9f, 0, 0); float dl = dolT > 0 ? Mathf.Sin(Mathf.Clamp01(1 - dolT / T.dol) * Mathf.PI) : 0;
            Vector3 L(Vector3 a, Vector3 b) => Vector3.Lerp(a, b, k); if (T.uzun) { Yasam.Kol(m, true, L(UIU, UU) + ek, L(UIO, UO), cekK); Yasam.Kol(m, false, L(UISU, USU) + ek + new Vector3(.45f * dl, 0, 0), L(UISO, USO) - new Vector3(.9f * dl, 0, 0), cekK); } else { Yasam.Kol(m, true, L(TIU, TU) + ek, L(TIO, TO) - new Vector3(.5f * dl, 0, 0), cekK); Yasam.Kol(m, false, TSU + ek + new Vector3(.6f * dl, 0, 0), TSO - new Vector3(.8f * dl, 0, 0), Mathf.Max(k, dl) * cekK); }
            CizEl(el, Oyuncu.n, m, T, Kamera.yaw, Kamera.egim, k, dl, tepK, dt); el.Acik = !Durbun && !Kamera.dip;
        }
        public static void HaydutKol(Matrix4x4[] m, int g, float k, float egim)
        {
            var ek = new Vector3(Mathf.Clamp(egim, -.6f, .6f) * k, 0, 0); if (TIP[g].uzun) { Yasam.Kol(m, true, Vector3.Lerp(UIU, UU, k) + ek, Vector3.Lerp(UIO, UO, k), 1); Yasam.Kol(m, false, Vector3.Lerp(UISU, USU, k) + ek, Vector3.Lerp(UISO, USO, k), 1); } else { Yasam.Kol(m, true, Vector3.Lerp(TIU, TU, k) + ek, Vector3.Lerp(TIO, TO, k), 1); Yasam.Kol(m, false, TSU + ek, TSO, k); }
        }
        /// Silahı sağ ele yerleştirir (oyuncu ve haydutlar ortak kullanır).
        public static void CizEl(Nesne s, Nesne n, Matrix4x4[] m, SilahTip T, float yaw, float egim, float k, float dl, float tep, float dt)
        {
            var h = n.t.TransformPoint(Insan.KemikNokta(m, Insan.ONL, Insan.SAG_EL)); float gy = Mathf.Atan2(n.t.forward.x, n.t.forward.z) * Mathf.Rad2Deg; var ind = Quaternion.Euler(T.uzun ? 28 : 62, gy - (T.uzun ? 34 : 8), 0); var nis = Quaternion.Euler(egim * Mathf.Rad2Deg - tep * (T.oto ? 2 : 7), yaw * Mathf.Rad2Deg, 0); var q = Quaternion.Slerp(ind, nis, k) * Quaternion.Euler(-26 * dl, 0, 24 * dl); s.t.SetPositionAndRotation(h - q * Vector3.forward * (tep * (T.oto ? .025f : .06f)), q); s.Yaz(dt);
        }

        // ---- Göstergeler: nişangâh, mermi, dürbün
        static RectTransform ui, cub, dur; static readonly RectTransform[] kol = new RectTransform[4]; static readonly Image[] kolR = new Image[4]; static Text mermi, isX; static string mermiS; static RectTransform[] durYan; static CanvasGroup uiG;
        static void UiKur()
        {
            dur = Arayuz.Kutu(Arayuz.balonKok, "Durbun"); Arayuz.Yer(dur, 0, 0, 0, 0, 0, 0); durYan = new RectTransform[4]; const int N = 256; var t = new Texture2D(N, N, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp }; var p = new Color32[N * N]; for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { float u = Hip(x - 127.5f, y - 127.5f) / 128; p[y * N + x] = new Color32(6, 9, 12, (byte)(255 * Mathf.Clamp01((u - .9f) * 22))); } t.SetPixels32(p); t.Apply();
            var o = Arayuz.Kutu(dur, "Mercek"); Arayuz.Yer(o, .5f, .5f, 0, 0, 100, 100); var im = o.gameObject.AddComponent<Image>(); im.sprite = Sprite.Create(t, new Rect(0, 0, N, N), new Vector2(.5f, .5f)); im.raycastTarget = false; durYan[0] = o; durYan[1] = Arayuz.Panel(dur, new Color32(6, 9, 12, 255), 0).rectTransform; durYan[2] = Arayuz.Panel(dur, new Color32(6, 9, 12, 255), 0).rectTransform;
            foreach (int q in new[] { 0, 1 }) { var c = Arayuz.Panel(dur, new Color32(10, 14, 18, 220), 0).rectTransform; Arayuz.Yer(c, .5f, .5f, 0, 0, q == 0 ? 1.4f : 100, q == 0 ? 100 : 1.4f); if (q == 0) durYan[3] = c; else cub = c; } dur.gameObject.SetActive(false);
            ui = Arayuz.Kutu(Arayuz.balonKok, "Nisangah"); Arayuz.Yer(ui, 0, 0, 0, 0, 0, 0); uiG = ui.gameObject.AddComponent<CanvasGroup>(); uiG.blocksRaycasts = false; for (int i = 0; i < 4; i++) { bool y = i < 2; var a = Arayuz.Panel(ui, Arayuz.H(0x0d2839, .75f), 0); Arayuz.Yer(a.rectTransform, .5f, .5f, 0, 0, y ? 13 : 5, y ? 5 : 13); var b = Arayuz.Panel(a.transform, Arayuz.KREM, 0); Arayuz.Yer(b.rectTransform, .5f, .5f, 0, 0, y ? 11 : 3, y ? 3 : 11); kol[i] = a.rectTransform; kolR[i] = b; }
            isX = Arayuz.Simge(ui, Ikon.kapat, 26, Arayuz.CAY); ((RectTransform)isX.transform).anchoredPosition = Vector2.zero; var m = Arayuz.Panel(ui, Arayuz.H(0x0d2839, .8f), 8, "Mermi"); Arayuz.Yer(m.rectTransform, .5f, .5f, 0, -58, 96, 28); mermi = Arayuz.Metin(m.transform, "", 16, Arayuz.KREM, Arayuz.kalin, TextAnchor.MiddleCenter); Arayuz.Doldur(mermi.rectTransform); ui.gameObject.SetActive(false);
        }
        static void UiCiz(float dt)
        {
            bool g = no > 0 && G.OyuncuOzgur && !Kamera.sahnede, d = g && Durbun; if (dur.gameObject.activeSelf != d) dur.gameObject.SetActive(d); if (ui.gameObject.activeSelf != g) ui.gameObject.SetActive(g); if (!g) return; var orta = new Vector2(Screen.width, Screen.height) / (2 * Arayuz.olcek) - Arayuz.balonKok.offsetMin; ui.anchoredPosition = orta;
            if (d) { dur.anchoredPosition = orta; float w = Screen.width / Arayuz.olcek, h = Screen.height / Arayuz.olcek, c = Mathf.Min(w, h); durYan[0].sizeDelta = new Vector2(c, c); durYan[3].sizeDelta = new Vector2(1.4f, c * .9f); cub.sizeDelta = new Vector2(c * .9f, 1.4f); bool yt = w > h; float y = (yt ? w - h : h - w) / 2 + 2; for (int i = 0; i < 2; i++) { float s = i == 0 ? 1 : -1; Arayuz.Yer(durYan[1 + i], .5f, .5f, yt ? s * (c / 2 + y / 2 - 1) : 0, yt ? 0 : s * (c / 2 + y / 2 - 1), yt ? y : w, yt ? h : y); } }
            if ((agT -= dt) <= 0) { agT = .08f; var o = Goz(out var v); var z = Tara(o, v, T.menzil); hedefte = z.ne == Ne.Gorev || z.ne == Ne.Dost || z.ne == Ne.Yaya || z.ne == Ne.Kisi || z.ne == Ne.Memur; } float a = d ? 0 : dolT > 0 ? .25f : 1, r = 9 + (nisan ? 0 : 6) + sacK * 5 + Mathf.Min(6, Oyuncu.hiz * 1.4f) + (T.sacma > 1 ? 8 : 0); doG = Mathf.Lerp(doG, r, 1 - Mathf.Exp(-14 * dt)); Color32 rn = hedefte ? Arayuz.CAY : Arayuz.KREM;
            kol[0].anchoredPosition = new Vector2(-doG, 0); kol[1].anchoredPosition = new Vector2(doG, 0); kol[2].anchoredPosition = new Vector2(0, doG); kol[3].anchoredPosition = new Vector2(0, -doG); for (int i = 0; i < 4; i++) { kolR[i].color = rn; kol[i].localScale = Vector3.one * (a > 0 ? 1 : 0); } isX.canvasRenderer.SetAlpha(Mathf.Clamp01(vurT * 6)); isX.transform.localScale = Vector3.one * (1 + vurT);
            string s2 = dolT > 0 ? "Doluyor" : seciT > 0 ? T.ad : Sinirsiz ? K.sarjor[no] + " / bol" : K.sarjor[no] + " / " + K.yedek[no]; if (s2 != mermiS) { mermiS = s2; mermi.text = s2; ((RectTransform)mermi.transform.parent).sizeDelta = new Vector2(Mathf.Max(74, s2.Length * 9.4f + 22), 28); }
        }

        // ---- Silahçı Şakir
        static readonly string[] SELAM = { "Hoş geldin. Parmağını tetikten, gözünü raftan ayırma.", "Buyur. Pazarlık yok, garanti var, iade yok.", "Yine sen. Mermi mi bitti, akıl mı?", "Kapıdaki zili duydun mu? Ben duymadım, kulak gitti." };
        static readonly string[] SOZ = { "Silah şakaya gelmez. Ben gelirim, adım Şakir.", "Poligonda sık, mahallede sıkma. Zabıtanın kulağı keskin.", "Roketatarı balkonda deneyen oldu. Balkon artık yok.", "Dürbünden kendi evine bakma. Bulaşıkları görürsün." };
        static IEnumerator Konus()
        {
            string s; if (!G.Isaret("sakir")) { G.IsaretKoy("sakir"); G.IsaretKoy("tanis-sakir"); yield return Konusma.Konus(Sakir, new[] { "Ben Silahçı Şakir. Beş çeşit var, hepsi pırıl pırıl.", "Yan taraf poligon. Silahın yoksa da gel, tabanca benden." }); s = "Ne bakmıştın?"; } else s = G.Sec(SELAM);
            while (true) { yield return Konusma.Konus(Sakir, s, "Silahlara bakalım", Baskin.Teklif, "Anlat bakalım", "Kolay gelsin"); int c = Konusma.secim; if (c == 0) { Tezgah(); while (pen != null) yield return null; yield break; } if (c == 1) { bool ol = false; yield return Baskin.Konus(Sakir, v => ol = v); if (ol) yield break; s = "Acelesi yok. Var aslında ama yok."; } else if (c == 2) s = G.Sec(SOZ); else yield break; }
        }
        static Pencere pen;
        static void Al(int i) { K.sahip |= 1 << i; K.secili = i; K.sarjor[i] = TIP[i].sarjor; K.yedek[i] += TIP[i].paket * 2; }
        static void Tezgah() { if (pen != null && pen.acik) return; pen = Arayuz.ListePenceresi("Şakir'in tezgâhı", Satirlar, "Silahı alana iki paket mermi hediye. " + (Girdi.mobil ? "Silah düğmesiyle çekersin." : Girdi.TusAd(Tus.Silah) + " ile çekersin.")); var e = pen.kapaninca; pen.kapaninca = () => { pen = null; e?.Invoke(); }; pen.ParaGoster(); }
        static IEnumerable<Satir> Satirlar(Pencere p)
        {
            for (int i = 1; i < 6; i++)
            {
                var t = TIP[i]; bool s = (K.sahip & 1 << i) != 0; int f = s ? t.mermi : t.fiyat; bool az = G.k.para < f; yield return new Satir { ikon = t.ik, ad = t.ad, alt = s ? "Yanında " + (K.sarjor[t.id] + K.yedek[t.id]) + " mermi" : t.soz, f = G.Tl(f), dugme = s ? t.paket + " mermi" : "Satın al", kapali = az, fn = () => Sat(t, s) };
            }
        }
        static void Sat(SilahTip t, bool mermi)
        {
            int f = mermi ? t.mermi : t.fiyat; if (G.k.para < f) { Ses.Cal("hata"); return; } G.Para(-f, mermi ? t.ad + " mermisi" : t.ad); if (mermi) K.yedek[t.id] += t.paket; else { Al(t.id); G.Bildir(t.ad + " senin", t.soz, t.ik); Olay.Yay("silahAlindi", t.id); } Ses.Cal(mermi ? "silahDoldur" : "silahCek"); G.Kaydet();
        }

        // ---- Modeller (kabza 0,0,0 · ileri +z)
        static readonly Rk CEL = 0x2b2f34, CEL2 = 0x43494f, SIY = 0x1b1d20, AHS = 0x7a4a26, AHS2 = 0x5e3719, YSL = 0x55613c, PIR = 0xb99544;
        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);
        public static Mesh Ag(int i) => ag[i] != null ? ag[i] : ag[i] = Model(i);
        /// Vitrindeki, duvardaki silahlar için de kullanılır.
        public static void Ciz(Yapi y, int i)
        {
            Ay E(float x) => new Ay { don = V(x, 0, 0) }; y.parlak = .45f; switch (i)
            {
                case 1: y.Kutu(0, .088f, .07f, .042f, .046f, .3f, CEL2, new Ay { ust = CEL2 * 1.25f }); y.Kutu(0, .055f, .06f, .037f, .03f, .24f, CEL); y.Boru(0, .092f, .2f, 0, .092f, .23f, .012f, SIY, 7); y.parlak = .1f; y.Kutu(0, -.012f, -.03f, .038f, .13f, .062f, AHS, E(.22f)); y.parlak = .45f; y.Kutu(0, .012f, .06f, .012f, .01f, .075f, CEL); y.Kutu(0, .03f, .095f, .012f, .045f, .01f, CEL); y.Kutu(0, .036f, .052f, .009f, .03f, .012f, SIY, E(-.3f)); y.Kutu(0, .118f, -.06f, .02f, .012f, .012f, SIY); y.Kutu(0, .118f, .2f, .008f, .012f, .012f, SIY); for (int k = 0; k < 4; k++) y.Kutu(0, .09f, -.05f + k * .014f, .045f, .034f, .006f, SIY); break;
                case 2: y.Kutu(0, .06f, .06f, .052f, .088f, .27f, CEL2, new Ay { ust = CEL2 * 1.2f }); y.Boru(0, .085f, .18f, 0, .085f, .84f, .019f, CEL, 9); y.Boru(0, .043f, .18f, 0, .043f, .72f, .02f, CEL, 8); y.Kutu(0, .064f, .72f, .03f, .06f, .02f, SIY); y.parlak = .12f; y.Kutu(0, .043f, .47f, .062f, .058f, .2f, AHS); for (int k = 0; k < 6; k++) y.Kutu(0, .043f, .39f + k * .032f, .066f, .06f, .01f, AHS2); y.Kutu(0, .03f, -.13f, .046f, .075f, .16f, AHS, E(-.28f)); y.Kutu(0, -.005f, -.3f, .048f, .13f, .26f, AHS, E(-.1f)); y.Kutu(0, -.012f, -.43f, .05f, .14f, .025f, SIY, E(-.1f)); y.parlak = .45f; y.Kutu(0, .0f, .02f, .013f, .01f, .1f, CEL); y.Kutu(.028f, .07f, .09f, .006f, .035f, .09f, SIY); y.Kutu(0, .11f, .82f, .008f, .016f, .01f, PIR); break;
                case 3: y.Kutu(0, .062f, .08f, .05f, .085f, .34f, CEL2, new Ay { ust = CEL2 * 1.2f }); y.Kutu(0, .068f, .37f, .056f, .062f, .26f, CEL); for (int k = 0; k < 5; k++) y.Kutu(0, .068f, .28f + k * .045f, .06f, .03f, .014f, SIY); y.Boru(0, .07f, .5f, 0, .07f, .72f, .012f, CEL2, 8); y.Boru(0, .07f, .7f, 0, .07f, .76f, .019f, SIY, 8); y.Kutu(0, .11f, .1f, .026f, .014f, .32f, SIY); y.Kutu(0, .135f, .05f, .03f, .04f, .07f, CEL); y.Kutu(0, .12f, .55f, .01f, .05f, .014f, CEL); y.parlak = .15f; y.Kutu(0, -.02f, -.01f, .038f, .13f, .055f, SIY, E(.3f)); y.Kutu(0, -.04f, .145f, .034f, .11f, .068f, SIY, E(-.12f)); y.Kutu(0, -.135f, .172f, .034f, .1f, .066f, SIY, E(-.32f)); y.Kutu(0, .06f, -.16f, .036f, .045f, .16f, CEL); y.Kutu(0, .035f, -.3f, .044f, .13f, .16f, SIY); y.Kutu(0, .03f, -.385f, .048f, .145f, .02f, CEL2); break;
                case 4: y.parlak = .12f; y.Kutu(0, .035f, .18f, .052f, .06f, .62f, AHS, new Ay { ust = AHS * 1.15f }); y.Kutu(0, .02f, -.14f, .046f, .085f, .18f, AHS, E(-.26f)); y.Kutu(0, -.01f, -.33f, .05f, .14f, .26f, AHS, E(-.08f)); y.Kutu(0, .066f, -.3f, .044f, .03f, .16f, AHS2); y.Kutu(0, -.016f, -.465f, .052f, .15f, .024f, SIY, E(-.08f)); y.parlak = .5f; y.Kutu(0, .072f, .07f, .044f, .044f, .26f, CEL2); y.Boru(0, .075f, .18f, 0, .075f, 1.0f, .0145f, CEL, 9); y.Boru(0, .075f, .96f, 0, .075f, 1.04f, .021f, SIY, 8); y.Boru(0, .148f, -.07f, 0, .148f, .24f, .021f, SIY, 10); y.Boru(0, .148f, .22f, 0, .148f, .31f, .034f, SIY, 11); y.Boru(0, .148f, -.13f, 0, .148f, -.06f, .029f, SIY, 11); y.Pul(0, .148f, .312f, .029f, .029f, .004f, 0x5fa8c8, 10); foreach (float z in new[] { .0f, .16f }) y.Kutu(0, .115f, z, .022f, .04f, .03f, CEL); y.Boru(.02f, .08f, .0f, .085f, .05f, -.02f, .008f, CEL2, 6); y.Kure(.09f, .047f, -.022f, .015f, .015f, .015f, SIY); y.Kutu(0, -.005f, .02f, .012f, .01f, .1f, CEL); y.Kutu(0, .0f, .12f, .036f, .06f, .09f, CEL); break;
                case 5: y.parlak = .2f; y.Boru(0, .16f, -.55f, 0, .16f, .5f, .058f, YSL, 12); foreach (float z in new[] { -.5f, -.12f, .3f, .48f }) y.Boru(0, .16f, z - .02f, 0, .16f, z + .02f, .066f, YSL * .72f, 12); y.At(0, .16f, -.6f, V(-Mathf.PI / 2, 0, 0), () => y.Silindir(0, 0, 0, .06f, .1f, .14f, 12, YSL * .6f)); y.Boru(0, .16f, .5f, 0, .16f, .58f, .03f, CEL, 8); y.At(0, .16f, .64f, V(Mathf.PI / 2, 0, 0), () => { y.Silindir(0, -.03f, 0, .03f, .075f, .08f, 12, 0x7a2f24); y.Silindir(0, .09f, 0, .075f, .02f, .17f, 12, 0x8f3a2a); }); y.Kutu(0, .03f, .0f, .04f, .14f, .055f, AHS, E(.18f)); y.Kutu(0, .04f, .3f, .04f, .13f, .055f, AHS, E(.1f)); y.Kutu(0, .06f, .05f, .012f, .012f, .1f, CEL); y.Kutu(0, .08f, .0f, .045f, .05f, .16f, CEL); y.Boru(-.07f, .2f, .05f, -.07f, .2f, .22f, .022f, SIY, 8); y.Kutu(-.06f, .18f, .13f, .04f, .03f, .04f, CEL); break;
            }
            y.parlak = 0;
        }
        static Mesh Model(int i) { var y = new Yapi { kemik = 0 }; Ciz(y, i); return y.Ag("Silah" + i, 1); }
        static Mesh RoketAg() { var y = new Yapi { kemik = 0 }; y.At(0, 0, 0, V(Mathf.PI / 2, 0, 0), () => { y.Silindir(0, 0, 0, .035f, .07f, .16f, 10, 0x7a2f24); y.Silindir(0, .17f, 0, .07f, .015f, .18f, 10, 0x8f3a2a); y.Silindir(0, -.25f, 0, .03f, .03f, .36f, 8, CEL2); }); for (int i = 0; i < 4; i++) y.At(0, 0, -.4f, V(0, 0, i * Mathf.PI / 2), () => y.Kutu(0, .07f, 0, .01f, .1f, .1f, CEL)); return y.Ag("Roket", 1); }
    }
}
