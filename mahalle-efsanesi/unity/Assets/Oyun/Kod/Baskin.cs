using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Şakir'in işi: limandaki konteynere çöken tayfayı kovala. İki dalga, siper al, nişanlarını bozunca vur. Kan yok; vurulan "pes" deyip oturur.
    public static class Baskin
    {
        enum Hal { Yok, Gel, Bekle, Nisan, Ates, Sars, Dus, Otur }
        sealed class Haydut : IVurulan
        {
            public Nesne n, s; public Iskelet i; public Hal hal; public float x, y, z, yon, t, can, hx, hz, v, vx, vz, bek, tep, dY; public int silah, kalan; public Func<Vector3> ayak; public bool Ayakta => hal != Hal.Yok && hal < Hal.Dus;
            public Vector3 Orta => new Vector3(x, y + (Ayakta ? 1.2f : -9), z); public Vector3 Yer => new Vector3(x, y, z);
            public bool Carp(Vector3 o, Vector3 d, ref float t) => Ayakta && Silah.Kap(o, d, x, y, z, .4f, 1.9f, ref t);
            public void Vur(Vector3 p, Vector3 d, SilahTip s) => Vuruldu(this, p, d, s);
        }
        const float MX = 272, MZ = 88; static readonly Vector2[] YER = { new Vector2(262, 92), new Vector2(272, 97), new Vector2(284, 90), new Vector2(293, 86), new Vector2(276, 84), new Vector2(256, 96), new Vector2(267, 87), new Vector2(289, 98), new Vector2(280, 96) };
        static readonly List<Haydut> l = new List<Haydut>(); static Mesh[] ag; static int evre, dalga; static float t, uzT, sahipT, araT; static GorevYazi yazi = new GorevYazi { b = "Depo baskını" };
        static readonly string[] LAF = { "Bu konteyner bizim!", "Şakir'e selam söyle!", "Silahım tutukluk yaptı, bekle!", "Nişan alamıyorum, güneş gözümde!", "Kira mı, ne kirası?", "Abi bir dakika, ayakkabım!" }, PES = { "Pes! Pes dedim!", "Montum! İçi hep tüymüş!", "Ben zaten istifa edecektim.", "Bana parça başı veriyolardı.", "Annem haklıymış.", "Tamam, konteyner sizin!" };
        public static bool Aktif => evre > 0; public static string Teklif => "İş var mı?"; static int Kalan { get { int n = 0; foreach (var h in l) if (h.Ayakta) n++; return n; } }

        public static void Kur()
        {
            Olay.Dinle("oyunBasladi", Temizle); Olay.Dinle("isIptalOldu", o => { if (o as string == "baskin") Dagil(); }); Olay.Dinle("dustu", o => { if (evre == 2 && o as string == "mermi") { Isler.Iptal("Şakir seni dükkâna taşıttı. Taksi parasını o verdi, hatırlatacak."); } });
            Test.Ekle("baskin", a => { if (a[1] == "basla") Baslat(); else if (a[1] == "iptal") Isler.Iptal("Deneme bitti."); else if (a[1] == "git") { Oyuncu.Isinla(270, 66.5f, 0); } else if (a[1] == "bak") { Haydut en = null; float e = 1e9f; foreach (var h in l) if (h.Ayakta && Isin(Oyuncu.Yer + Vector3.up * 1.5f, h.Orta) > .97f) { float u = Hip(h.x - Oyuncu.x, h.z - Oyuncu.z); if (u < e) { e = u; en = h; } } if (en != null) { var c = Oyun.kam.transform.position; var d = en.Orta - c; Kamera.yaw = Mathf.Atan2(d.x, d.z); Kamera.egim = -Mathf.Atan2(d.y, Hip(d.x, d.z)); } } else if (a[1] == "vur") foreach (var h in l) if (h.Ayakta) Vuruldu(h, h.Orta, Vector3.forward, Silah.TIP[4]); });
            Test.Deger("baskin", () => evre); Test.Deger("baskinkalan", () => Kalan); Test.Deger("baskindalga", () => dalga);
        }
        public static IEnumerator Konus(Kisi s, Action<bool> son)
        {
            var K = G.k.silah; if (K.sahip == 0) { yield return Konusma.Konus(s, "İş var ama sende silah yok. Kaşıkla mı gideceksin?", "Haklısın"); yield break; } if (G.isAdi != null) { yield return Konusma.Konus(s, "Elinde iş varken iş mi istenir? Önce onu bitir.", "Tamam abi"); yield break; } float so = G.Soguk("baskin"); if (so > 0) { yield return Konusma.Konus(s, "Limanı daha yeni temizledin. Bırak da biraz kirlensin.", "Tamam abi"); yield break; }
            yield return Konusma.Konus(s, new[] { K.baskin == 0 ? "Limanda bir konteynerim var. İçinde av tüfeği değil, halamın çeyizi." : "Yine çöktüler. Çeyizi taşıdım, şimdi de boş konteyneri beğendiler.", "Dokuz kişi. Git, konteynerleri siper al, hepsini pes ettir. " + G.Tl(Odul) + " senin." }, "Hallederim", "Sonra bakarız"); if (Konusma.secim == 0) { Baslat(); son(true); }
        }
        static int Odul => G.k.silah.baskin == 0 ? 600 : 300;
        static void Baslat() { if (evre > 0 || !Isler.Baslat("baskin")) return; Temizle(); evre = 1; dalga = 0; G.isAdi = "baskin"; Hedef.Koy(MX, 67, "Liman"); Arayuz.Mesaj("Depo baskını", "Limana git. Yaklaşınca silahını çek.", Ikon.nisan, 4, null); }
        static void Temizle() { foreach (var h in l) { h.n.Sil(); h.s.Sil(); Silah.hedefler.Remove(h); } l.Clear(); evre = 0; sahipT = 0; }
        static void Dagil() { if (evre == 0) return; evre = 0; sahipT = 5; Kavga.can = 100; foreach (var h in l) if (h.Ayakta) { h.hal = Hal.Otur; h.t = 0; } }
        static void Getir(int n)
        {
            if (ag == null) { ag = new Mesh[5]; for (int i = 0; i < 5; i++) ag[i] = Insan.Ag(Insan.Baykus(i + 1)); } dalga++; for (int k = 0; k < n; k++)
            {
                var p = YER[(l.Count) % YER.Length]; var h = new Haydut { x = p.x + 3, z = 103.6f, hx = p.x, hz = p.y, can = 60, silah = (l.Count % 3) == 2 ? 3 : 1, hal = Hal.Gel, t = -k * .5f, i = new Iskelet() }; Carp(ref h.x, ref h.z, .35f, 3); h.y = Zemin(h.x, h.z); h.yon = Mathf.PI; h.n = new Nesne("Haydut", ag[l.Count % 5], h.i.m); h.s = new Nesne("HSilah", Silah.Ag(h.silah)); h.ayak = () => h.Yer; l.Add(h); Silah.hedefler.Add(h);
            }
            Ses.Cal("gong"); if (dalga == 2) Arayuz.KisaMesaj("Takviye geldi: beş kişi daha.", 2);
        }
        static void Vuruldu(Haydut h, Vector3 p, Vector3 d, SilahTip s)
        {
            if (!h.Ayakta) return; h.can -= s.id == 1 ? 34 : s.id == 2 ? 15 : s.id == 3 ? 21 : 200; if (h.hal != Hal.Sars) Silah.Tuy(p, d); h.n.parla = .5f; h.vx = d.x * 2; h.vz = d.z * 2; if (h.can > 0) { h.hal = Hal.Sars; h.t = 0; return; }
            float g = s.roket ? 7 : 2.5f + s.tep * 20; h.vx = d.x * g; h.vz = d.z * g; h.hal = Hal.Dus; h.t = 0; h.yon = Mathf.Atan2(-d.x, -d.z); Ses.Cal("dustu", .8f, h.Yer); Olay.Yay("haydutPes");
        }
        public static void Adim(float dt)
        {
            if (evre == 0) { if (sahipT > 0) { foreach (var h in l) HAdim(h, dt); if ((sahipT -= dt) <= 0) { foreach (var h in l) for (int i = 0; i < 6; i++) Oyuncu.Toz(h.x, h.y, h.z, .4f, 1.4f); Temizle(); } } return; }
            float u = Hip(Oyuncu.x - MX, Oyuncu.z - MZ); if (evre == 1) { yazi.a = "Limana git"; Gosterge.gorev = yazi; if (u < 34 && Oyuncu.mod == Mod.Yaya) { evre = 2; t = 0; Hedef.Sil(); Getir(4); Arayuz.KisaMesaj("Konteynerleri siper al. Kırmızı ışık sana nişan aldıklarını gösterir."); } return; }
            t += dt; yazi.a = "Dalga " + dalga + "/2 · Kalan " + Kalan; Gosterge.gorev = yazi; if (u > 62) { if ((uzT += dt) > 5) { Isler.Iptal("Limandan uzaklaştın, çeyiz onlarda kaldı."); return; } } else uzT = 0; foreach (var h in l) { HAdim(h, dt); if (evre != 2) return; }
            if (Kalan > 0) return; if (dalga == 1) { if ((araT += dt) > 1.6f) { araT = 0; Getir(5); } return; } int p = Odul; G.k.silah.baskin++; evre = 0; sahipT = 7; Kavga.can = 100; Isler.Bitir("baskin", p); G.Para(p, "Depo baskını"); G.Itibar(8, "Limanı temizledin"); G.Sogut("baskin", 20); G.Bildir("Liman temiz", "+" + G.Tl(p) + ". Şakir'in halası dua ediyor, çeyiz kurtuldu.", Ikon.kupa); Ses.Cal("zafer"); Zabita.Sifirla(); G.Kaydet();
        }
        static void HAdim(Haydut h, float dt)
        {
            float dx = Oyuncu.x - h.x, dz = Oyuncu.z - h.z, u = Mathf.Max(.1f, Hip(dx, dz)), bak = Mathf.Atan2(dx, dz), v = 0, nk = 0; h.t += dt; h.tep = Mathf.Max(0, h.tep - dt * 7); var goz = Oyuncu.Yer + Vector3.up * 1.25f; bool uyan = Oyuncu.mod != Mod.Dusme && evre == 2; switch (h.hal)
            {
                case Hal.Gel: if (h.t < 0) break; { float gx = h.hx - h.x, gz = h.hz - h.z, m = Hip(gx, gz); if (m < .4f || h.t > 7) { h.hal = Hal.Bekle; h.t = 0; h.bek = G.Ras(.3f, 1.4f); if (UnityEngine.Random.value < .45f && Konusma.BalonSayisi < 2) Konusma.Balon(h.ayak, G.Sec(LAF), 2.2f); break; } v = 4.4f; h.x += gx / m * v * dt; h.z += gz / m * v * dt; bak = Mathf.Atan2(gx, gz); } break;
                case Hal.Bekle: nk = .35f; if (h.t > h.bek && uyan) { if (Isin(h.Orta + Vector3.up * .2f, goz) > .96f) { h.hal = Hal.Nisan; h.t = 0; h.bek = G.Ras(.8f, 1.25f); Ses.Cal("silahCek", .5f, h.Yer); } else { var p = YER[UnityEngine.Random.Range(0, YER.Length)]; h.hx = p.x + G.Ras(-2f, 2); h.hz = p.y + G.Ras(-2f, 2); h.hal = Hal.Gel; h.t = 0; } } break;
                case Hal.Nisan: { nk = 1; var a = h.s.t.TransformPoint(Silah.TIP[h.silah].namlu); Trafik.Isik(a, new Color32(255, 60, 40, 255), .25f + h.t * .3f, .9f); var y = goz - a; for (int k = 0; k < 3; k++) Oyun.parca.Ekle(a + y * UnityEngine.Random.value, default, .05f, .03f, .03f, new Color32(255, 70, 50, 255), .7f, 0, 2); if (h.t > h.bek) { h.hal = Hal.Ates; h.t = 0; h.kalan = h.silah == 3 ? 4 : 1; } break; }
                case Hal.Ates: nk = 1; if (h.t > (h.silah == 3 ? .12f : .05f)) { h.t = 0; Sik(h, goz, u, dx / u, dz / u); if (--h.kalan <= 0) { h.hal = Hal.Bekle; h.bek = G.Ras(1.1f, 2.4f); } } break;
                case Hal.Sars: h.x += h.vx * dt * Mathf.Exp(-h.t * 5); h.z += h.vz * dt * Mathf.Exp(-h.t * 5); if (h.t > .55f) { h.hal = Hal.Bekle; h.t = 0; h.bek = G.Ras(.2f, .7f); } break;
                case Hal.Dus: { float q = Mathf.Max(0, 1 - h.t / .8f); h.x += h.vx * q * dt; h.z += h.vz * q * dt; float w = Mathf.Min(1, h.t / .55f); h.dY = 1.3f * w * (1 - w); if (h.t > 1.5f) { h.hal = Hal.Otur; h.t = 0; h.dY = 0; if (Konusma.BalonSayisi < 3) Konusma.Balon(h.ayak, G.Sec(PES), 2.6f); } break; }
            }
            bool ay = h.Ayakta; if (h.hal != Hal.Otur) Carp(ref h.x, ref h.z, .35f, h.y + .3f); if (ay && u < .9f) { h.x -= dx / u * (.9f - u); h.z -= dz / u * (.9f - u); } h.y += (Zemin(h.x, h.z) - h.y) * Mathf.Min(1, dt * 12); if (ay) h.yon += AciFark(h.yon, bak) * Mathf.Min(1, dt * 9); h.v = Mathf.Lerp(h.v, nk, Mathf.Min(1, dt * 9));
            h.i.Uygula(h.hal == Hal.Sars ? Poz.Sersem : h.hal == Hal.Dus ? Poz.Yat : h.hal == Hal.Otur ? Poz.Otur : Poz.Yuru, dt, new PozAyar { hiz = v }); float ot = h.hal == Hal.Dus ? .1f : h.hal == Hal.Otur ? -.42f : 0; h.n.Koy(h.x, h.y + h.dY + ot, h.z, h.yon); h.s.Acik = ay; if (ay) { Silah.HaydutKol(h.i.m, h.silah, h.v, -Mathf.Atan2(goz.y - h.y - 1.35f, u)); Silah.CizEl(h.s, h.n, h.i.m, Silah.TIP[h.silah], h.yon, -Mathf.Atan2(goz.y - h.y - 1.35f, u), h.v, 0, h.tep, dt); }
            h.n.Yaz(dt); if (h.hal == Hal.Otur && ((int)(G.t * 14) & 1) == 0) for (int k = 0; k < 2; k++) { float a = G.t * 4.5f + k * 3.1f; Oyun.parca.Ekle(new Vector3(h.x + Mathf.Sin(a) * .3f, h.y + 1.45f, h.z + Mathf.Cos(a) * .3f), default, .12f, .045f, .03f, Arayuz.SARI, .9f); }
        }
        static void Sik(Haydut h, Vector3 goz, float u, float dx, float dz)
        {
            var T = Silah.TIP[h.silah]; h.tep = 1; var a = h.s.t.TransformPoint(T.namlu); Ses.Cal(T.ses, .8f, a); Oyun.parca.Ekle(a, default, .07f, .4f, .1f, new Color32(255, 205, 110, 255), .95f, 0, 2); float sans = Mathf.Clamp(1 - u * .021f, .16f, .78f) * (Oyuncu.hiz > 4.5f ? .45f : Oyuncu.hiz > 1.5f ? .75f : 1) * (h.silah == 3 ? .45f : 1); bool acik = Isin(a, goz) > .96f, tut = acik && UnityEngine.Random.value < sans; var e = tut ? goz : goz + new Vector3(G.Ras(-.9f, .9f), G.Ras(-.3f, .9f), G.Ras(-.9f, .9f)) + new Vector3(dx, 0, dz) * 3; var d = (e - a).normalized; float m = Mathf.Min(Vector3.Distance(a, e), Isin(a, e) * Vector3.Distance(a, e)); Silah.Cizgi(a, a + d * m, 0);
            if (tut) { Silah.Tuy(goz, d); Silah.Yaralan(h.silah == 3 ? 8 : 13, dx, dz, null); }
        }
    }
}
