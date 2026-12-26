using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Silahçının yanındaki atış yeri: kalkıp inen tahtalar, 40 saniyelik talim, günde üç ödül.
    public static class Poligon
    {
        sealed class Tahta : IVurulan
        {
            public Nesne n; public float x, z, h, ac, hedef, t, faz, gen, kay; public int no; public float X => x + kay; public Vector3 Orta => new Vector3(X, h + 1.5f, z);
            public bool Carp(Vector3 o, Vector3 d, ref float t) { if (ac < .75f || d.z < .05f) return false; float s = (z - o.z) / d.z; if (s < 0 || s >= t) return false; var p = o + d * s; if (Mathf.Abs(p.x - X) > .52f || Mathf.Abs(p.y - h - 1.5f) > .52f) return false; t = s; return true; }
            public void Vur(Vector3 p, Vector3 d, SilahTip s) => Isabet(this, p);
        }
        const float SURE = 40, OX = (Dunya.POL_X0 + Dunya.POL_X1) / 2, OZ = 21.9f; static readonly List<Tahta> l = new List<Tahta>(); static bool yakin; static float sn, cikT; static int puan, vurus, tam; static GorevYazi yazi = new GorevYazi { b = "Poligon talimi" }; static KSilah K => G.k.silah;
        static readonly string[] IYI = { "Bu göz sende, bu mermi bende. Güzel ortaklık.", "Tahtanın ailesine ben haber veririm.", "Sen bunu mahallede anlatma, kıskanırlar." }, ORTA = { "Fena değil. Tahta da fena değil.", "Yarısı hedefe, yarısı kuma. Adalet var.", "Bir daha gel, ikiniz de alışırsınız." }, KOTU = { "Kum yığını teşekkür etti, masajdan memnun.", "Hedef karşıdaydı. Bir dahaki sefere tarif ederim.", "Tahtalar seni sevdi. Hiç incitmedin." };

        public static void Kur()
        {
            var m = Model(); float[] zs = { 31, 31, 31, 39, 39, 47, 47 }, xs = { -6.5f, 0, 6.5f, -4, 4, -6, 5 }; for (int i = 0; i < zs.Length; i++) { var q = new Tahta { no = i, x = OX + xs[i], z = zs[i], h = Zemin(OX + xs[i], zs[i]), faz = i * 1.7f, n = new Nesne("Tahta", m) }; q.n.Acik = false; l.Add(q); }
            Kisiler.NoktaEkle(new Nokta { x = OX, z = OZ - .3f, r = 2.2f, yazi = () => G.isAdi != null || Kavga.aktif ? null : "Atış talimi yap", fn = Baslat }); Olay.Dinle("oyunBasladi", () => { sn = 0; }); Olay.Dinle("isIptalOldu", o => { if (o as string == "poligon") Kapat(); }); Olay.Dinle("dustu", () => { if (G.isAdi == "poligon") Isler.Iptal("Poligonda düşülmez, atılır."); });
            Test.Ekle("poligon", a => { if (a.Length > 1 && a[1] == "bitir") sn = Mathf.Min(sn, .05f); else { Oyuncu.Isinla(OX, OZ, 0); Baslat(); } }); Test.Deger("polpuan", () => puan); Test.Deger("polsn", () => sn); Test.Ekle("poltahta", a => { foreach (var q in l) if (q.hedef > 0 && q.ac > .75f) { var c = Oyun.kam.transform.position; var d = q.Orta - c; Kamera.yaw = Mathf.Atan2(d.x, d.z); Kamera.egim = -Mathf.Atan2(d.y, Hip(d.x, d.z)); return; } });
        }
        static void Baslat()
        {
            if (!Isler.Baslat("poligon")) return; puan = vurus = tam = 0; sn = SURE + 2.4f; cikT = 0; foreach (var q in l) { q.hedef = 0; q.t = 2.4f + q.no * .5f; } if (!Silah.Var) { Silah.odunc = true; K.sarjor[1] = 12; Arayuz.KisaMesaj("Tabanca Şakir'den. Geri vereceksin."); }
            Oyuncu.Isinla(OX, OZ, 0); Silah.Sec(Silah.Sahip(K.secili) && K.secili != 5 ? K.secili : 1); if (!Silah.Acik) for (int i = 1; i < 5 && !Silah.Acik; i++) Silah.Sec(i); Ses.Cal("duduk");
        }
        static void Kapat() { sn = 0; if (Silah.odunc) { Silah.odunc = false; Silah.Kaldir(); } foreach (var q in l) { q.t = 1; q.hedef = 1; } }
        static void Bitir()
        {
            int p = puan; bool rekor = p > K.rekor; if (rekor) K.rekor = p; if (K.gun != G.k.gun) { K.gun = G.k.gun; K.gunluk = 0; } int para = p >= 60 && K.gunluk < 3 ? Mathf.Min(160, p / 2 / 5 * 5) : 0; if (p >= 60) K.gunluk++; Isler.Bitir("poligon", para); if (para > 0) G.Para(para, "Poligon talimi"); Kapat(); var s = Kisiler.Al("sakir");
            G.Bildir(rekor ? "Poligon rekoru: " + p : "Poligon: " + p + " puan", vurus + " tahta, " + tam + " tam isabet" + (para > 0 ? " · +" + G.Tl(para) : K.gunluk > 3 ? " · bugünkü ödüller bitti" : " · ödül 60 puandan başlar"), Ikon.hedefNokta); Ses.Cal(p >= 60 ? "iyi" : "kotu"); if (s != null) Konusma.Balon(s, G.Sec(p >= 200 ? IYI : p >= 60 ? ORTA : KOTU), 3.4f); G.Kaydet();
        }
        static void Isabet(Tahta q, Vector3 p)
        {
            if (q.hedef == 0) return; float u = Hip(p.x - q.X, p.y - q.h - 1.5f); int n = u < .11f ? 10 : u < .24f ? 8 : u < .37f ? 6 : 4; q.hedef = 0; q.t = sn > 0 ? G.Ras(.4f, 1.3f) : 1.6f; Ses.Cal(n == 10 ? "tamIsabet" : "tahta", 1, p); for (int i = 0; i < 7; i++) Oyun.parca.Ekle(p, new Vector3(G.Ras(-1.2f, 1.2f), G.Ras(.4f, 2), G.Ras(-2f, .2f)), .7f, .06f, .05f, new Color32(214, 176, 120, 255), 1, 9);
            var y = p; Konusma.Balon(() => y, n == 10 ? "TAM 10!" : n.ToString(), .8f, true); if (sn <= 0) return; vurus++; if (n == 10) tam++; puan += n + (q.z > 40 ? 4 : q.z > 35 ? 2 : 0);
        }
        public static void Adim(float dt)
        {
            bool y = Hip(Oyuncu.x - OX, Oyuncu.z - 34) < 70 && !G.icerde; if (y != yakin) { yakin = y; foreach (var q in l) { q.n.Acik = y; if (y) { q.hedef = 1; q.t = 0; Silah.hedefler.Add(q); } else Silah.hedefler.Remove(q); } } if (!y) { if (sn > 0) Isler.Iptal("Poligondan uzaklaştın."); return; }
            bool oyn = sn > 0; if (oyn)
            {
                sn -= dt; if (Oyuncu.z > 23.4f || Oyuncu.z < 15 || Oyuncu.x < Dunya.POL_X0 - 1 || Oyuncu.x > Dunya.POL_X1 + 1) { if ((cikT += dt) > 2.5f) { Isler.Iptal("Atış çizgisinden ayrıldın."); return; } } else cikT = 0; yazi.a = sn > SURE ? "Hazır ol" : "Puan " + puan + " · " + Mathf.CeilToInt(sn) + " sn"; Gosterge.gorev = yazi; if (sn <= 0) { Bitir(); return; }
            }
            int ust = 0; foreach (var q in l) if (q.hedef > 0) ust++; float ilerle = oyn ? 1 - sn / SURE : 0; foreach (var q in l)
            {
                q.t -= dt; if (oyn && sn < SURE) { if (q.t <= 0) { if (q.hedef > 0) { q.hedef = 0; q.t = G.Ras(.6f, 1.8f); } else if (ust < 3) { q.hedef = 1; ust++; q.t = G.Ras(2.4f, 3.4f) - ilerle; q.gen = ilerle > .3f && Random.value < .6f ? G.Ras(.8f, 1.7f) : 0; Ses.Cal("tahtaKalk", .5f, q.Orta); } } } else if (!oyn && q.hedef == 0 && q.t <= 0) { q.hedef = 1; q.gen = 0; }
                q.ac = Mathf.MoveTowards(q.ac, q.hedef, dt * (q.hedef > 0 ? 6 : 4.5f)); q.faz += dt * 1.5f; q.kay = Mathf.Lerp(q.kay, Mathf.Sin(q.faz) * q.gen, dt * 5); q.n.t.SetPositionAndRotation(new Vector3(q.X, q.h + .02f, q.z), Quaternion.Euler(88 * (1 - q.ac), 0, 0)); q.n.Yaz(dt);
            }
        }
        static Mesh Model()
        {
            var y = new Yapi { kemik = 0 }; y.Kutu(0, .5f, .05f, .08f, 1, .06f, 0x6a4a2c); y.Kutu(0, .04f, .02f, .7f, .08f, .2f, 0x3a3f44); y.Kutu(0, 1.5f, .03f, 1.04f, 1.04f, .05f, 0xe9dcc0, new Ay { alt = 0xcdbf9f }); y.Kutu(0, 2.03f, .03f, 1.1f, .05f, .08f, 0x6a4a2c); y.Kutu(0, .97f, .03f, 1.1f, .05f, .08f, 0x6a4a2c);
            y.At(0, 0, 0, Mathf.PI, () => { Rk[] c = { 0xf6f0e2, 0x20303a, 0xf6f0e2, 0xc8362b }; float[] r = { .48f, .37f, .24f, .11f }; for (int i = 0; i < 4; i++) y.Pul(0, 1.5f, .004f + i * .004f, r[i], r[i], .006f, c[i], 22); y.Pul(0, 1.5f, .021f, .03f, .03f, .004f, 0xf0c93a, 10); }); return y.Ag("Tahta", 2);
        }
    }
}
