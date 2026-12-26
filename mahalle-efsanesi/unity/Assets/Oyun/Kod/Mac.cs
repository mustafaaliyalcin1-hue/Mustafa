using System;
using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    [Serializable] public class KMac { public int mac, galip, gol, gun = -1, gunluk; }

    /// Halı sahada 5'e 5 maç: sen bir oyuncusun, takım kendi oynar. Top kafesten sekmez, taç yok. Şut basılı tutulur, pas tek dokunuş, top rakipteyken şut tuşu kapar.
    public static class Mac
    {
        enum Ev { Yok, Santra, Oyun, Gol, Son }
        sealed class Adam { public bool ben, kaleci; public int tk, rol; public Nesne n; public Iskelet s; public float x, z, yon, vx, vz, bek, tek = 1, tut, faz, dal, dalY; public string ad; public Func<Vector3> ayak; }
        const float OX = -95, OZ = 36, YX = 20, YZ = 12, KX = 21.6f, KZ = 13.6f, R = .17f, SURE = 120; static readonly List<Adam> l = new List<Adam>(); static Adam ben, sahip, sonV; static readonly Adam[] basan = new Adam[2]; static readonly int[] skor = new int[2];
        static Ev ev; static Vector3 p, v; static float h, t, sn, guc, faz, golT, pasIste, direkT; static bool kurtar, basili, oto; static int golcuTk, benGol; static Nesne top, golge, halka; static Quaternion don = Quaternion.identity; static Vector3 odak; static GorevYazi yazi; static int yaziA = -1; static KMac K => G.k.mac;
        public static bool Aktif => ev != Ev.Yok; public static float Yavas => sahip == ben && ben != null ? .76f : 1; const string BIZ = "Kavaklı", ONLAR = "Yokuşbaşı";
        static readonly string[] AD = { "Duvar Kâmil", "Koşmaz Kemal", "Çalım Samet", "Topçu Veli" }, AD2 = { "Eldivensiz Rıfat", "Baba Orhan", "Rüzgâr İdris", "Paslı Nuh", "Kırık Selim" };
        static readonly string[] GOLUM = { "Gol! Annem görse inanmaz!", "Bunu düğünde anlatırım!", "Kale küçüldü galiba!" }, GOLYE = { "Kaleci uyuyor muydu, göz mü kırpıyordu?", "Ofsayttı! Halı sahada bile ofsayttı!", "Güneş gözüme girdi. Gece ama girdi." }, IST = { "Boştayım!", "Buraya, buraya!", "At şunu artık!" };

        public static void Kur()
        {
            Kisiler.NoktaEkle(new Nokta { x = -95, z = 21.2f, r = 2.6f, yazi = () => G.isAdi != null || Kavga.aktif || Oyuncu.sirt != null ? null : "Maç yap", fn = Baslat }); Olay.Dinle("oyunBasladi", Kapat); Olay.Dinle("isIptalOldu", o => { if (o as string == "mac") Kapat(); });
            Test.Ekle("mac", a => { if (a.Length < 2) { Baslat(); return; } if (a[1] == "bitir") sn = Mathf.Min(sn, .05f); else if (a[1] == "oto") oto = a.Length < 3 || a[2] == "1"; else if (a[1] == "gol") { sahip = null; p = new Vector3(OX + (a[2] == "0" ? 18 : -18), h + .4f, OZ + 1.2f); v = new Vector3(a[2] == "0" ? 14 : -14, 1, 0); kurtar = false; sonV = a[2] == "0" ? ben : l[l.Count - 1]; } else if (a[1] == "top") { sahip = ben; } else Baslat(); });
            Test.Deger("mac", () => (int)ev); Test.Deger("macbiz", () => skor[0]); Test.Deger("maconlar", () => skor[1]); Test.Deger("macsn", () => sn); Test.Deger("macsahip", () => sahip == null ? -1 : sahip == ben ? 9 : sahip.tk); Test.Deger("topx", () => p.x - OX);
        }
        static void Baslat()
        {
            if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true); if (!Isler.Baslat("mac")) return; h = Zemin(OX, OZ); Yap(); skor[0] = skor[1] = benGol = 0; sn = SURE; Kamera.mac = true; odak = new Vector3(OX, h, OZ); Dizil(0); yaziA = -1; Oyuncu.GorunusYenile();
            Arayuz.Mesaj(BIZ + " - " + ONLAR, Girdi.mobil ? "Sağa hücum. Şut'u basılı tut, bırakınca vurursun. Top onlardaysa Şut kapar." : "Sağa hücum. " + Girdi.TusAd(Tus.Tokat) + " basılı tut, bırak: şut. " + Girdi.TusAd(Tus.Kacin) + ": pas. Top onlardaysa " + Girdi.TusAd(Tus.Tokat) + " kapar.", Ikon.top, 6, null);
        }
        static void Kapat()
        {
            if (ev == Ev.Yok) return; ev = Ev.Yok; Kamera.mac = false; Kamera.Isinla(); Oyuncu.GorunusYenile(); foreach (var a in l) if (!a.ben) a.n.Acik = false; top.Acik = golge.Acik = halka.Acik = false; sahip = null; guc = 0; oto = false; if (Oyuncu.mod == Mod.Yaya) Oyuncu.Isinla(-95, 20.4f, Mathf.PI);
        }
        static void Yap()
        {
            if (l.Count > 0) { foreach (var a in l) if (!a.ben) a.n.Acik = true; top.Acik = golge.Acik = halka.Acik = true; return; }
            Rk[] ten = { 0xe0a57e, 0xc18a62, 0xd3a27d, 0xa8744f }; string[] sac = { "kisa", "kivircik", "dik", "kel" }; Mesh Fr(int i, Rk ust, Rk serit, Rk alt) => Insan.Ag(new Gorunus { ten = ten[i % 4], sac = i % 2 == 0 ? 0x231a14 : 0x4a3020, sacTip = sac[i % 4], ust = ust, kisaKol = true, ek = "cizgi", serit = serit, alt = alt, ayak = 0xf2efe6, biyik = i == 1 ? 2 : 0, sakal = i == 2 ? 1 : 0, kilo = i == 1 ? 1.25f : 1 });
            var m = new[] { Fr(0, 0xe2b32c, 0x1d1d1d, 0x23262b), Fr(1, 0x2456a6, 0xf4f1e6, 0xf0ece0), Fr(2, 0x2456a6, 0xf4f1e6, 0xf0ece0), Fr(0, 0x2456a6, 0xf4f1e6, 0xf0ece0), Fr(3, 0x3b9a54, 0x1d1d1d, 0x23262b), Fr(1, 0xc8322c, 0x2a1512, 0x2b2024), Fr(2, 0xc8322c, 0x2a1512, 0x2b2024), Fr(3, 0xc8322c, 0x2a1512, 0x2b2024) };
            ben = new Adam { ben = true, rol = 9, ad = "Sen" }; l.Add(ben); for (int i = 0; i < 4; i++) l.Add(new Adam { tk = 0, rol = i, kaleci = i == 0, ad = AD[i], n = null, s = new Iskelet() }); for (int i = 0; i < 5; i++) l.Add(new Adam { tk = 1, rol = i, kaleci = i == 0, ad = AD2[i], s = new Iskelet() });
            foreach (var a in l) { if (a.ben) { a.ayak = () => Oyuncu.Yer; continue; } var q = a; a.n = new Nesne(a.ad, m[a.tk == 0 ? a.rol : 4 + (a.rol > 3 ? 1 : a.rol)], a.s.m); a.ayak = () => new Vector3(q.x, h, q.z); a.faz = a.rol * 1.3f + a.tk; }
            var y = new Yapi { kemik = 0 }; y.Kure(0, 0, 0, R, R, R, 0xf6f4ec, new Ay { s = 12, t = 8 }); for (int i = 0; i < 12; i++) { float u = i / 11f * 2 - 1, a = i * 2.4f, c = Mathf.Sqrt(1 - u * u); var d = new Vector3(Mathf.Cos(a) * c, u, Mathf.Sin(a) * c) * (R * .8f); y.Kure(d.x, d.y, d.z, R * .3f, R * .3f, R * .3f, 0x20262c, new Ay { s = 6, t = 4 }); } top = new Nesne("Top", y.Ag("Top", 1));
            y = new Yapi { kemik = 0 }; y.Silindir(0, 0, 0, .2f, .2f, .004f, 14, 0x1f3a1c); golge = new Nesne("TopGolge", y.Ag("TopGolge", 1)); y = new Yapi { kemik = 0 }; y.Isik(.5f, .01f); y.Simit(0, 0, 0, .52f, .035f, .01f, 22, 4, 0xf2b91f); halka = new Nesne("Halka", y.Ag("Halka", 1));
        }
        /// Maçtayken üstündekinin yerine takım forması.
        public static Gorunus Forma(Gorunus g) { if (ev == Ev.Yok) return g; g = g.Kopya(); g.tip = "kazak"; g.kisaKol = true; g.ek = "cizgi"; g.serit = 0xf4f1e6; g.ust = 0x2456a6; g.alt = 0xf0ece0; g.ayak = 0xf2efe6; g.elbise = g.fosfor = false; return g; }
        static void Dizil(int tk)
        {
            foreach (var a in l)
            {
                float yn = a.tk == 0 ? -1 : 1, x = a.kaleci ? YX - .8f : a.rol == 1 ? 11 : a.rol == 4 ? 4 : 7, z = a.kaleci ? 0 : a.rol == 1 ? 0 : a.rol == 2 ? 6 : a.rol == 3 ? -6 : 2; if (a.ben) { x = tk == 0 ? .7f : 5.4f; z = 0; } if (a.tk == 1 && tk == 1 && a.rol == 4) { x = .7f; z = 0; }
                a.x = OX + yn * x; a.z = OZ + z; a.yon = a.tk == 0 ? Mathf.PI / 2 : -Mathf.PI / 2; a.vx = a.vz = a.bek = a.tut = a.dal = 0; if (a.ben) Oyuncu.Isinla(a.x, a.z, a.yon);
            }
            p = new Vector3(OX, h + R, OZ); v = default; sahip = null; sonV = null; ev = Ev.Santra; t = 0; guc = 0; golcuTk = tk; Kamera.yaw = 0;
        }
        static float Uz(Adam a, float x, float z) => Hip(a.x - x, a.z - z);
        static Adam EnYakin(int tk, float x, float z, Adam haric, bool kal) { Adam e = null; float en = 1e9f; foreach (var a in l) if (a.tk == tk && a != haric && (kal || !a.kaleci)) { float u = Uz(a, x, z); if (u < en) { en = u; e = a; } } return e; }

        // ---- Vuruşlar
        static void Vur(Adam a, Vector3 hv, bool sut) { sahip = null; sonV = a; v = hv; a.bek = .4f; a.tek = 0; p.y = Mathf.Max(p.y, h + R + .02f); Ses.Cal("topVur", sut ? 1 : .55f, a.ben ? null : p as Vector3?); if (sut) { var kl = l.Find(q => q.kaleci && q.tk != a.tk); float u = Mathf.Abs(OX + (a.tk == 0 ? YX : -YX) - a.x), kose = Mathf.Abs(p.z + v.z * u / Mathf.Max(4, Mathf.Abs(v.x)) - OZ); kurtar = UnityEngine.Random.value < Mathf.Clamp((a.ben ? .86f : a.tk == 0 ? .7f : .58f) + (u - 8) * .024f - kose * .14f - (Hip(v.x, v.z) - 14) * .022f, .15f, .95f); } }
        static void Sut(Adam a, float g, float yon)
        {
            float yn = a.tk == 0 ? 1 : -1, gx = OX + yn * YX, dx = gx - p.x, s = Mathf.Sin(yon), c = Mathf.Cos(yon), hiz = 12 + 9.5f * g; Vector3 d; if (s * yn > .35f && Mathf.Abs(dx) > .5f) { float z = p.z + c / Mathf.Abs(s) * Mathf.Abs(dx) - OZ; z = Mathf.Abs(z) < 6.5f ? Mathf.Clamp(z, -1.62f, 1.62f) : z; if (!a.ben) z += G.Ras(-1.5f, 1.5f); d = new Vector3(dx, 0, OZ + z - p.z).normalized; } else d = new Vector3(s, 0, c); float sr = Mathf.Abs(dx) / hiz; Vur(a, d * hiz + Vector3.up * Mathf.Clamp(5.5f * sr + (.35f + g * 1.15f) / Mathf.Max(.25f, sr), 1.2f, 6.4f), true);
        }
        static void Pas(Adam a, Adam b) { if (b == null || b == a) return; float hx = b.x + b.vx * .35f - p.x, hz = b.z + b.vz * .35f - p.z, u = Mathf.Max(.5f, Hip(hx, hz)), g = Mathf.Clamp(u * 1.2f + 4.5f, 7, 17); a.yon = Mathf.Atan2(hx, hz); Vur(a, new Vector3(hx / u * g, u > 11 ? 3 : .4f, hz / u * g), false); }
        static Adam PasSec(Adam a, bool yonlu)
        {
            Adam e = null; float en = -1e9f, yn = a.tk == 0 ? 1 : -1; foreach (var b in l) { if (b.tk != a.tk || b == a || b.kaleci) continue; float dx = b.x - a.x, dz = b.z - a.z, u = Hip(dx, dz); if (u < 2) continue; var r = EnYakin(1 - a.tk, b.x, b.z, null, false); float pu = Mathf.Min(4, Uz(r, b.x, b.z)) * 1.1f + dx * yn * .22f - u * .12f + G.Ras(0, 1.2f) + (b.ben ? 1.6f : 0); if (yonlu) pu = Mathf.Cos(AciFark(a.yon, Mathf.Atan2(dx, dz))) * 7 - u * .1f; if (pu > en) { en = pu; e = b; } } return e;
        }
        static void Kap(Adam a, float sans)
        {
            if (a.bek > 0 || sahip == null) return; a.bek = a.ben ? .75f : .55f; if (sahip.kaleci || UnityEngine.Random.value > sans) return; var e = sahip; e.bek = .85f; sahip = a; a.tut = 0; Ses.Cal("topVur", .7f, p); if (a.ben || e.ben) Kopru.Titret(30);
        }

        // ---- Her kare
        public static void Adim(float dt)
        {
            if (ev == Ev.Yok) return; if (Oyuncu.mod == Mod.Dusme) { Isler.Iptal("Maçta yere serildin. Hakem de güldü."); return; } t += dt; direkT -= dt; Kamera.yaw = 0; ben.x = Oyuncu.x = Mathf.Clamp(Oyuncu.x, OX - KX + .3f, OX + KX - .3f); ben.z = Oyuncu.z = Mathf.Clamp(Oyuncu.z, OZ - KZ + .3f, OZ + KZ - .3f); ben.vx = Oyuncu.vx; ben.vz = Oyuncu.vz; ben.yon = Oyuncu.yon; ben.bek -= dt; ben.tek += dt; ben.tut += dt;
            if (ev == Ev.Santra) { p = new Vector3(OX, h + R, OZ); if (t > 1.3f) { ev = Ev.Oyun; t = 0; Ses.Cal("duduk"); sahip = golcuTk == 0 ? ben : l.Find(q => q.tk == 1 && q.rol == 4); sahip.tut = 0; } }
            else if (ev == Ev.Oyun) { sn -= dt; if (sn <= 0) { ev = Ev.Son; t = 0; Ses.Cal("duduk"); Ses.Cal(skor[0] > skor[1] ? "tezahurat" : "alkis"); } }
            else if (ev == Ev.Gol && t > 3) Dizil(golcuTk == 0 ? 1 : 0); else if (ev == Ev.Son && t > 2.6f) { Bitir(); return; }
            if (ev == Ev.Oyun) { Sen(dt); for (int k = 0; k < 2; k++) basan[k] = Basan(k); } foreach (var a in l) if (!a.ben) AdamAdim(a, dt); TopAdim(dt);
            top.t.SetPositionAndRotation(p, don); top.Yaz(dt); golge.Koy(p.x, h + .062f, p.z, 0); golge.t.localScale = Vector3.one * Mathf.Max(.35f, 1 - (p.y - h) * .22f); golge.Yaz(dt); halka.Koy(Oyuncu.x, h + .075f, Oyuncu.z, 0); halka.Yaz(dt);
            var f = Vector3.Lerp(new Vector3(p.x, h, p.z), Oyuncu.Yer, Arayuz.dikey ? .55f : .4f); f.x = Mathf.Clamp(f.x, OX - 14, OX + 14); f.z = Mathf.Clamp(f.z, OZ - 7, OZ + 5); odak = Vector3.Lerp(odak, f, 1 - Mathf.Exp(-4 * dt)); Kamera.macOdak = odak;
            int s = Mathf.Max(0, Mathf.CeilToInt(sn)), kd = s * 1000 + skor[0] * 40 + skor[1]; if (kd != yaziA) { yaziA = kd; yazi.b = BIZ + " " + skor[0] + " - " + skor[1] + " " + ONLAR; yazi.a = s / 60 + ":" + (s % 60).ToString("00"); } Gosterge.gorev = yazi; if (guc > 0) Gosterge.cubuk = ("Şut gücü", guc, guc > .85f ? Arayuz.KIR : Arayuz.SARI);
        }
        static Adam Basan(int k) { Adam e = null; float en = 1e9f; foreach (var a in l) { if (a.tk != k || a.kaleci || a.ben) continue; float u = Uz(a, p.x + v.x * .3f, p.z + v.z * .3f) + (a.bek > .3f ? 3 : 0) - (a == basan[k] ? .6f : 0); if (u < en) { en = u; e = a; } } if (k == 0 && (sahip == ben || Uz(ben, p.x, p.z) < Mathf.Min(en, 5) && (sahip == null || sahip.tk == 1))) return null; return e; }
        static void Sen(float dt)
        {
            if (oto) Oto(); bool tut = Girdi.ates, bas = Girdi.Bas(Tus.Tokat), pas = Girdi.Bas(Tus.Kacin); pasIste -= dt; float yon = Girdi.yon.magnitude > .3f ? Mathf.Atan2(Girdi.yon.x, Girdi.yon.y) : Oyuncu.yon, u = Uz(ben, p.x, p.z);
            if (sahip == ben) { if (bas) basili = true; if (basili && (tut || bas)) guc = Mathf.Min(1, guc + dt * 1.5f + (guc == 0 ? .12f : 0)); else if (basili) { Sut(ben, guc, yon); guc = 0; basili = false; } if (pas && sahip == ben) { Pas(ben, PasSec(ben, true)); guc = 0; basili = false; } return; }
            guc = 0; basili = false; if (bas) { if (sahip == null && u < 1.7f && p.y < h + 1.9f) Sut(ben, .55f, yon); else if (sahip != null && sahip.tk == 1 && u < 2.1f) { ben.tek = .1f; Kap(ben, sahip.tut < .7f ? .2f : .46f); } }
            else if (sahip != null && sahip.tk == 1 && u < .95f && UnityEngine.Random.value < dt * 1.6f) Kap(ben, 1); if (pas && pasIste <= 0 && sahip != null && sahip.tk == 0) { pasIste = .8f; Konusma.Balon(ben.ayak, G.Sec(IST), 1.2f); Pas(sahip, ben); }
        }
        static void AdamAdim(Adam a, float dt)
        {
            a.bek -= dt; a.tek += dt; a.faz += dt; float yn = a.tk == 0 ? 1 : -1, hx = a.x, hz = a.z, hiz = 0, bak = Mathf.Atan2(p.x - a.x, p.z - a.z), ut = Uz(a, p.x, p.z); bool oy = ev == Ev.Oyun, dans = ev == Ev.Gol && a.tk == golcuTk || ev == Ev.Son && skor[a.tk] > skor[1 - a.tk]; float gx = OX + yn * YX;
            if (!oy) { if (ev == Ev.Gol && !dans) { hx = OX - yn * 8; hiz = 1.2f; } }
            else if (a.kaleci)
            {
                float kx = OX - yn * (YX - .7f); hx = kx; hz = OZ + Mathf.Clamp((p.z - OZ) * .4f, -1.6f, 1.6f); hiz = 3; bool gelen = sahip == null && v.x * -yn > 5 && Mathf.Abs(p.x - kx) < 15;
                if (sahip == a) { a.tut += dt; hx = a.x; hz = a.z; bak = yn * Mathf.PI / 2; if (a.tut > 1) Pas(a, PasSec(a, false)); } else if (gelen) { float sr = (kx - p.x) / v.x, z = p.z + v.z * sr - OZ; if (Mathf.Abs(z) < 3.4f) { hz = OZ + Mathf.Clamp(z, -2.1f, 2.1f) * (kurtar ? 1 : .5f); hiz = kurtar ? 8 : 3.4f; if (sr < .32f && a.dal <= 0 && Mathf.Abs(hz - a.z) > .35f) { a.dal = .8f; a.dalY = Mathf.Sign(hz - a.z); } } }
                else if ((sahip == null && Hip(v.x, v.z) < 7 || sahip != null && sahip.tk != a.tk) && Hip(p.x - kx, p.z - OZ) < 4.6f) { hx = p.x; hz = p.z; hiz = 4.6f; if (sahip != null && Uz(a, sahip.x, sahip.z) < 1.15f) Kap(a, .7f); }
            }
            else if (sahip == a)
            {
                a.tut += dt; var r = EnYakin(1 - a.tk, a.x, a.z, null, false); float ru = Uz(r, a.x, a.z), m = Hip(gx - a.x, OZ - a.z); hx = gx - yn * 3; hz = OZ + Mathf.Sin(a.faz) * 3; hiz = a.tk == 0 ? 4.5f : 4.7f; if (ru < 2.6f && (r.x - a.x) * yn > -.3f) hz = a.z + (a.z > r.z ? 4 : -4); if (Mathf.Abs(hz - OZ) > 11) hz = OZ; bak = Mathf.Atan2(hx - a.x, hz - a.z);
                if (m < 11.5f && a.tut > .45f && UnityEngine.Random.value < dt * (m < 7.5f ? 5 : 1.9f)) Sut(a, G.Ras(.15f, .7f), Mathf.Atan2(gx - a.x, OZ + G.Ras(-1.6f, 1.6f) - a.z)); else if ((ru < 1.9f || a.tut > 2.8f) && a.tut > .35f && UnityEngine.Random.value < dt * 4.2f) Pas(a, PasSec(a, false));
            }
            else if (a == basan[a.tk] && !(sahip != null && sahip.tk == a.tk)) { hx = p.x + v.x * .22f; hz = p.z + v.z * .22f; hiz = a.tk == 0 ? 5.3f : 5; if (sahip != null && sahip.tk != a.tk && Uz(a, sahip.x, sahip.z) < 1.05f) Kap(a, sahip.ben ? sahip.tut < .8f ? .12f : .5f : .42f); }
            else
            {
                bool bizde = sahip != null && sahip.tk == a.tk; float bx = p.x - OX; switch (a.rol) { case 1: float ya = bizde ? .62f : bx * yn < -2 ? .8f : .42f; hx = OX + Mathf.Lerp(-yn * YX, bx, ya); hz = OZ + (p.z - OZ) * (ya > .7f ? .8f : .45f); break; case 2: hx = p.x + yn * (bizde ? 6 : -2.5f); hz = OZ + 6.6f + Mathf.Sin(a.faz * .5f) * 2; break; case 3: hx = p.x + yn * (bizde ? 5 : -3); hz = OZ - 6.6f + Mathf.Sin(a.faz * .6f) * 2; break; default: hx = p.x - yn * (bizde ? 4 : 5); hz = OZ + (p.z - OZ) * .5f + 3 * Mathf.Sin(a.faz * .4f); break; }
                hx = Mathf.Clamp(hx, OX - 17.5f, OX + 17.5f); hz = Mathf.Clamp(hz, OZ - 11, OZ + 11); float m = Hip(hx - a.x, hz - a.z); hiz = m > 5 ? 5 : m > 1.2f ? 3.4f : 0;
            }
            float dx = hx - a.x, dz = hz - a.z, d = Hip(dx, dz); if (d < .12f) hiz = 0; hiz = Mathf.Min(hiz, d / Mathf.Max(.02f, dt)); float k = 1 - Mathf.Exp(-8 * dt); a.vx += (d > 0 ? dx / d * hiz : 0) * k - a.vx * k; a.vz += (d > 0 ? dz / d * hiz : 0) * k - a.vz * k; foreach (var b in l) { if (b == a) continue; float ex = a.x - b.x, ez = a.z - b.z, u = Hip(ex, ez); if (u < .75f && u > .01f) { float it = (.75f - u) * Mathf.Min(1, dt * 12); a.x += ex / u * it; a.z += ez / u * it; } }
            a.x = Mathf.Clamp(a.x + a.vx * dt, OX - KX + .3f, OX + KX - .3f); a.z = Mathf.Clamp(a.z + a.vz * dt, OZ - KZ + .3f, OZ + KZ - .3f); float hv = Hip(a.vx, a.vz); if (hv > .8f && !a.kaleci) bak = Mathf.Atan2(a.vx, a.vz); a.yon += AciFark(a.yon, bak) * Mathf.Min(1, dt * 10);
            a.s.Uygula(dans ? Poz.Dans : a.kaleci && hv < 2 && sahip != a ? Poz.Gard : Poz.Yuru, dt, new PozAyar { hiz = hv }); Tekme(a.s.m, a.tek); if (sahip == a && a.kaleci) { p = new Vector3(a.x + Mathf.Sin(a.yon) * .35f, h + 1.05f, a.z + Mathf.Cos(a.yon) * .35f); } a.dal -= dt; float dl = a.dal > 0 ? Mathf.Sin(Mathf.Clamp01(1 - a.dal / .8f) * Mathf.PI) : 0; a.n.Koy(a.x, h + .05f + dl * .35f, a.z, a.yon);
            if (dl > 0) a.n.t.rotation = Quaternion.AngleAxis(a.dalY * dl * 72, Vector3.right) * a.n.t.rotation; a.n.Yaz(dt);
        }
        /// Vuran ayağın savrulması (q: vuruştan beri geçen saniye).
        static void Tekme(Matrix4x4[] m, float q) { if (q > .36f) return; float a = q < .08f ? .6f * q / .08f : Mathf.Lerp(-1.25f, 0, (q - .08f) / .28f); Oyuncu.BukM(m, 7, a); Oyuncu.BukM(m, 8, q < .08f ? .8f : .15f); }
        public static void Pozla(Matrix4x4[] m) { if (ev != Ev.Yok) Tekme(m, ben.tek); }

        static void TopAdim(float dt)
        {
            float ex = p.x - OX, ez = p.z - OZ; if (sahip != null)
            {
                if (!sahip.kaleci) { float hv = Hip(sahip.vx, sahip.vz); faz += dt * (2 + hv * 1.6f); float u = .5f + .3f * Mathf.Abs(Mathf.Sin(faz)) * Mathf.Min(1, hv / 4); var q = new Vector3(sahip.x + Mathf.Sin(sahip.yon) * u, h + R + .05f, sahip.z + Mathf.Cos(sahip.yon) * u); var e = p; p = Vector3.Lerp(p, q, 1 - Mathf.Exp(-18 * dt)); Cevir(p - e); v = new Vector3(sahip.vx, 0, sahip.vz); } else v = default;
            }
            else
            {
                if (ev == Ev.Santra) return; var e = p; v.y -= 11 * dt; p += v * dt; float yer = h + R + .05f; if (p.y < yer) { p.y = yer; if (v.y < -1.6f) { v.y *= -.56f; Ses.Cal("topSek", Mathf.Clamp01(-v.y * .12f), p); } else v.y = 0; float s = Mathf.Exp(-dt * .85f); v.x *= s; v.z *= s; } Cevir(p - e);
                float dx = p.x - OX, dz = p.z - OZ; if (Mathf.Abs(dx) > KX - R) { p.x = OX + Mathf.Sign(dx) * (KX - R); v.x *= -.55f; Tel(); } if (Mathf.Abs(dz) > KZ - R) { p.z = OZ + Mathf.Sign(dz) * (KZ - R); v.z *= -.62f; Tel(); }
            }
            float x = p.x - OX, z = p.z - OZ, y = p.y - h; if (Mathf.Abs(x) > YX && Mathf.Abs(ex) <= YX && ev == Ev.Oyun)
            {
                bool direk = sahip == null && (Mathf.Abs(Mathf.Abs(z) - 2) < .13f && y < 2.3f || Mathf.Abs(y - 2.2f) < .13f && Mathf.Abs(z) < 2.1f); if (direk) { p.x = OX + Mathf.Sign(x) * (YX - .05f); v.x *= -.6f; if (direkT <= 0) { direkT = 1; Ses.Cal("sac", 1, p); var q = p; Konusma.Balon(() => q, "DİREK!", 1, true); } } else if (Mathf.Abs(z) < 2 && y < 2.2f) { Gol(x > 0 ? 0 : 1); return; }
            }
            else if (Mathf.Abs(x) > YX && ev != Ev.Gol && ev != Ev.Son && Mathf.Abs(z) < 2.1f && y < 2.3f) { p.z = OZ + (z >= 0 ? 2.15f : -2.15f); if (v.z * z < 0) v.z *= -.4f; }
            if (ev == Ev.Gol && Mathf.Abs(x) > YX) { p.x = OX + Mathf.Clamp(x, -21, 21); v *= Mathf.Exp(-6 * dt); } if (ev != Ev.Oyun || sahip != null || y > 2.4f) return;
            Adam en = null; float eu = 1e9f, hz = v.magnitude; foreach (var a in l) { if (a.bek > 0) continue; float u = Uz(a, p.x, p.z), r = a.kaleci ? kurtar || hz < 7 ? 1.15f : .4f : y > 1.2f ? 0 : (a.ben ? 1 : .75f) * (hz > 13 ? .6f : 1); if (u < r && u < eu) { eu = u; en = a; } } if (en == null) return; sahip = en; en.tut = 0; if (en.kaleci && hz > 8) { Ses.Cal("topVur", .8f, p); Konusma.Balon(en.ayak, en.tk == 0 ? "Bende!" : "Hop, tuttum!", 1.3f); }
        }
        static void Cevir(Vector3 d) { d.y = 0; float u = d.magnitude; if (u > .0005f) don = Quaternion.AngleAxis(u / R * Mathf.Rad2Deg, Vector3.Cross(Vector3.up, d / u)) * don; }
        static void Tel() { if (Hip(v.x, v.z) > 2.5f) Ses.Cal("topTel", Mathf.Clamp01(Hip(v.x, v.z) * .07f), p); }
        static void Gol(int tk)
        {
            skor[tk]++; ev = Ev.Gol; t = 0; golcuTk = tk; sahip = null; guc = 0; bool benim = tk == 0 && sonV == ben; if (benim) { benGol++; K.gol++; } Ses.Cal(tk == 0 ? "tezahurat" : "kotu"); Ses.Cal("duduk", .7f); Kamera.sars = .25f; Kopru.Titret(80); if (tk == 0) Yaris.Konfeti(new Vector3(OX + YX, h, OZ)); var q = new Vector3(OX + (tk == 0 ? 14 : -14), h + 1.5f, OZ); Konusma.Balon(() => q, "GOOOL!", 2.4f, true); bool ken = sonV != null && sonV.tk != tk;
            Arayuz.Mesaj(benim ? "Golü sen attın" : (sonV?.ad ?? "Biri") + (ken ? " kendi kalesine attı" : " attı"), benim ? G.Sec(GOLUM) : tk == 0 ? "Asist sayılmaz ama alkış serbest." : G.Sec(GOLYE), Ikon.kale, 2.8f, null);
        }
        static void Bitir()
        {
            int f = skor[0] - skor[1]; if (G.test) Debug.Log("[mac] " + skor[0] + "-" + skor[1] + " benim gol " + benGol); K.mac++; if (f > 0) K.galip++; if (K.gun != G.k.gun) { K.gun = G.k.gun; K.gunluk = 0; } int para = K.gunluk < 3 ? (f > 0 ? 150 + benGol * 10 : f == 0 ? 50 : 0) : f > 0 ? 30 : 0; if (f >= 0) K.gunluk++; string s = skor[0] + " - " + skor[1]; Isler.Bitir("mac", para); if (para > 0) G.Para(para, "Halı saha maçı"); G.Itibar(f > 0 ? 6 : f == 0 ? 1 : -1, f > 0 ? "Maçı aldınız" : f == 0 ? "Maç berabere" : "Maçı verdiniz");
            G.Bildir(f > 0 ? "Maç sizin: " + s : f == 0 ? "Berabere: " + s : "Maç onların: " + s, (benGol > 0 ? benGol + " gol senden. " : "") + (f > 0 ? "Kaybeden saha parasını ödedi, " + G.Tl(para) + " sana kaldı." : f == 0 ? "Ayranlar ortak, " + G.Tl(para) + " sana düştü." : "Ayranı onlar içti, sen baktın."), f > 0 ? Ikon.kupa : Ikon.top); if (f > 0) Ses.Cal("zafer"); Kapat(); G.Kaydet();
        }
        static void Oto()
        {
            float hx, hz; if (sahip == ben) { hx = OX + 18; hz = OZ + (ben.z > OZ ? 1 : -1) * 2; float m = Hip(OX + YX - ben.x, OZ - ben.z); if (m < 10 || guc > 0) { Girdi.sAtes = guc < .5f; if (guc <= 0) Girdi.Ver(Tus.Tokat); } else Girdi.sAtes = false; } else { Girdi.sAtes = false; hx = p.x + v.x * .25f; hz = p.z + v.z * .25f; if (sahip != null && sahip.tk == 1 && Uz(ben, p.x, p.z) < 1.8f) Girdi.Ver(Tus.Tokat); } var d = new Vector2(hx - ben.x, hz - ben.z); Girdi.sYon = d.magnitude > .3f ? d.normalized : default; Girdi.sKos = true;
        }
    }
}
