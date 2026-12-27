using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Hurda toplama: hurdacı liste verir, altı parça sokaklara saçılmış. Yürüyerek ya da araçla topla, sanayiye götür.
    public sealed class Hurda : Oyuncak
    {
        const int N = 6; const float SURE = 210; static readonly string[] AD = { "Eski radyatör", "Soba borusu", "Bisiklet tekeri", "Dipsiz tencere", "Ütü (1974)", "Yarım çamaşır kazanı" }; static readonly Gorunus SETTAR = new Gorunus { ten = 0xc89468, sac = 0x2a1c14, sapka = "kasket", sapkaRenk = 0x5a5148, biyik = 2, sakal = 1, ust = 0x6f6a3a, tip = "yelek", ic = 0xc9bda2, alt = 0x4a4238, kilo = 1.1f };
        readonly Nesne[] p = new Nesne[N]; readonly Vector2[] yer = new Vector2[N]; readonly bool[] alindi = new bool[N]; int kac; float sn, hedT; Kisi settar;
        public Hurda() { id = "hurda"; ad = "Hurda toplama"; alt = "Hurdacı Settar sanayide. Altı parça, sokak sokak."; ikon = Ikon.hurda; basla = null; x = 160; z = 34.2f; gezer = motorlu = true; duzen = 'y'; yarim = "Hurdalar yerinde kaldı. Paslanmaya devam ediyorlar."; }
        public override void Kur()
        {
            settar = Kisiler.Ekle("settar", "Hurdacı Settar", SETTAR, x, z + 1.7f, Mathf.PI); settar.etiket = () => Aktif ? kac >= N ? "Hurdayı teslim et" : "Hurdacı Settar" : G.isAdi != null ? null : "Hurda işi"; settar.konus = Konus;
            for (int i = 0; i < N; i++) { var y = new Yapi { kemik = 0, parlak = .35f }; Parca(y, i); p[i] = new Nesne("Hurda" + i, y.Ag("Hurda" + i, .5f)) { Acik = false }; } Test.Ekle("hurdagit", a => { int i = Yakin(); if (i >= 0) Oyuncu.Isinla(yer[i].x, yer[i].y, 0); else Oyuncu.Isinla(x, z, 0); }); Test.Deger("hurdakac", () => kac);
        }
        static void Parca(Yapi y, int i)
        {
            Rk pas = 0xa0673e, gri = 0x9aa0a6; switch (i)
            {
                case 0: for (int k = 0; k < 7; k++) y.Kutu(-.36f + k * .12f, .34f, 0, .085f, .56f, .13f, 0xd9d4c4); y.Boru(-.42f, .1f, 0, .42f, .1f, 0, .03f, pas); y.Boru(-.42f, .58f, 0, .42f, .58f, 0, .03f, pas); break;
                case 1: y.Boru(-.45f, .12f, 0, .15f, .12f, 0, .11f, gri, 10); y.Boru(.15f, .12f, 0, .15f, .5f, 0, .11f, gri, 10); y.Boru(-.2f, .12f, 0, -.16f, .12f, 0, .125f, pas, 10); break;
                case 2: y.Simit(0, .34f, 0, .32f, .03f, .03f, 22, 6, 0x2a2c30, new Vector3(Mathf.PI / 2 - .25f, 0, 0)); for (int k = 0; k < 10; k++) { float a = k * TAU / 10; y.Boru(0, .34f, 0, Mathf.Sin(a) * .3f, .34f + Mathf.Cos(a) * .3f, Mathf.Cos(a) * .07f, .007f, 0xd9dde0, 3); } y.Kure(0, .34f, 0, .04f, .04f, .05f, gri); break;
                case 3: y.Silindir(0, .16f, 0, .24f, .21f, .3f, 14, 0xc9ced3, new Ay { ust = 0x3a3f46 }); y.Simit(0, .31f, 0, .24f, .018f, .018f, 18, 5, 0xe6e9ec); foreach (int e in IKI) y.Boru(e * .23f, .24f, 0, e * .33f, .24f, 0, .02f, 0x2a2c30); break;
                case 4: y.Kutu(0, .06f, 0, .17f, .08f, .34f, gri, new Ay { tx = .8f, tz = .75f }); y.Kutu(0, .24f, -.02f, .05f, .05f, .26f, 0x7a4a26); y.Boru(0, .1f, -.12f, 0, .24f, -.13f, .018f, 0x2a2c30); y.Boru(0, .1f, .1f, 0, .24f, .09f, .018f, 0x2a2c30); break;
                default: y.Silindir(0, .22f, 0, .34f, .32f, .42f, 16, 0xb8733a, new Ay { ust = 0x4a2f1c }); y.Simit(0, .43f, 0, .34f, .02f, .02f, 20, 5, 0xd9924f); y.Kutu(.2f, .3f, .2f, .16f, .14f, .16f, pas); break;
            }
        }
        System.Collections.IEnumerator Konus()
        {
            if (Aktif) { if (kac < N) yield return Konusma.Konus(settar, "Daha " + (N - kac) + " parça var evlat. Hurda ayağa gelmez, ayak hurdaya gider."); else { int s = (int)sn; int para = 90 + s / 2; Q.sayi += N; Rekor(s); Bitir(para, 6, "Hurda tartıldı", "Terazi biraz eğriydi ama senin tarafına eğriydi."); } yield break; }
            yield return Konusma.Konus(settar, Q.toplam == 0 ? "Hurdacııı! Sesim gitti, gel sen topla. Altı parça yerini söyledim, araçla gitsen de olur." : "Yine mi sen? Hurda seni özlemiş. Altı parça daha var.", "Topla bakalım", "Şimdi olmaz"); if (Konusma.secim == 0) basT = .1f;
        }
        float basT; public override void Dunya(float dt) { if (basT > 0 && G.mesgul == 0 && (basT -= dt) <= 0) Basla(); }
        protected override void Basladi()
        {
            kac = 0; sn = SURE; hedT = 0; for (int i = 0; i < N; i++) { alindi[i] = false; yer[i] = Bul(i); var q = yer[i]; p[i].Koy(q.x, Zemin(q.x, q.y), q.y, G.Ras(0f, 6)); p[i].Acik = true; } Arayuz.Mesaj("Altı parça hurda", "Üstünde ışık yanan parçalara yaklaş. Bitince Settar'a dön.", ikon, 5, null);
        }
        /// Yaya kaldırımında, öncekilerden uzak boş bir nokta.
        Vector2 Bul(int n)
        {
            Vector2 son = new Vector2(x, z - 8); for (int d = 0; d < 200; d++) { var k = Kenarlar[Random.Range(0, Kenarlar.Count)]; if (!k.yatay && k.j == KIYI_J) continue; float t = G.Ras(.2f, .8f), yan = Random.value < .5f ? 5.4f : -5.4f; Vector2 a = Uc(k, 0), b = Uc(k, 1), c = Vector2.Lerp(a, b, t); var dik = (b - a).normalized; c += new Vector2(dik.y, -dik.x) * yan; float u = (c - new Vector2(x, z)).magnitude; if (u < 25 || u > 190 - d * .2f) continue; bool ok = true; for (int i = 0; i < n; i++) if ((yer[i] - c).magnitude < 32) ok = false; float px = c.x, pz = c.y; if (!ok || Carp(ref px, ref pz, .6f) != default) continue; return c; } return son + new Vector2(n * 1.2f - 3, 0);
        }
        static Vector2 Uc(Kenar k, int e) => k.yatay ? new Vector2(VX[k.i + e], HZ[k.j]) : new Vector2(VX[k.i], HZ[k.j + e]);
        protected override void Kapandi() { foreach (var n in p) n.Acik = false; Hedef.Sil(); }
        int Yakin() { int en = -1; float eu = 1e9f; for (int i = 0; i < N; i++) if (!alindi[i]) { float u = G.Uzak(yer[i].x, yer[i].y); if (u < eu) { eu = u; en = i; } } return en; }
        protected override void Oyna(float dt)
        {
            sn -= dt; Yaz(kac < N ? "Hurda · " + kac + "/" + N : "Settar'a götür", Mathf.CeilToInt(Mathf.Max(0, sn)) + " saniye"); bool m = Oyuncu.mod == Mod.Motor; if ((hedT -= dt) <= 0) { hedT = 1; int e = Yakin(); if (e >= 0) Hedef.Koy(yer[e].x, yer[e].y, AD[e]); else Hedef.Koy(x, z, "Hurdacı Settar"); }
            for (int i = 0; i < N; i++)
            {
                if (alindi[i]) continue; float u = G.Uzak(yer[i].x, yer[i].y); p[i].Acik = u < 90; if (u < 90) { p[i].parla = .12f + .12f * Mathf.Sin(t * 5); p[i].Yaz(dt); if (Random.value < dt * 5) Oyun.parca.Ekle(Yer(yer[i].x + G.Ras(-.4f, .4f), yer[i].y + G.Ras(-.4f, .4f), .3f), Vector3.up * 1.4f, 1.2f, .12f, .03f, new Color32(255, 220, 110, 255), .9f, 0, 2); }
                if (u > (m ? 3.4f : 1.5f)) continue; alindi[i] = true; p[i].Acik = false; kac++; hedT = 0; Ses.Cal("teneke", 1); Ses.Cal("iyi", .5f); Kopru.Titret(30); Arayuz.KisaMesaj(AD[i] + " alındı. " + (kac < N ? N - kac + " kaldı." : "Hepsi tamam!"), 1);
            }
            if (sn <= 0) { Q.sayi += kac; Bitir(kac * 9, kac > 2 ? 2 : 0, "Süre doldu", kac + " parçayı yoldan geçen eskiciye sattın. Settar duymasın.", false); }
        }
    }
}
