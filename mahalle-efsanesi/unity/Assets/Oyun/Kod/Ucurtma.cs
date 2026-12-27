using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Kumsalda uçurtma: yönle sür, ipi çekince yükselir. Rüzgâr karışır, havadaki halkalardan geçir.
    public sealed class Ucurtma : Oyuncak
    {
        const float SURE = 50, UZ = 19; const int K = 7; Nesne ucurtma, ip, halka; readonly Vector3[] kuy = new Vector3[K]; Vector2 p, v, hal, ruz; float sn, yerde, ruzT, halT, parla; int gecti; Vector2 ruzH;
        public Ucurtma() { id = "ucurtma"; ad = "Uçurtma"; alt = "Kumsalda, ipi hazır. Halkalardan geçir."; ikon = Ikon.ucurtma; basla = "Uçurtma uçur"; x = 107; z = 129.5f; yon = 0; dugme = "İpi çek"; dugmeIkon = Ikon.gaz; yarim = "Uçurtma ipiyle birlikte gitti. Geri gelir, rüzgâr dürüsttür."; }
        public override void Kur()
        {
            var y = new Yapi { kemik = 0 }; Vector3 u = new Vector3(0, .95f, 0), a = new Vector3(0, -1.15f, 0), so = new Vector3(-.78f, .2f, 0), sa = new Vector3(.78f, .2f, 0), o = new Vector3(0, .2f, .1f); Rk k = 0xd8302a, s = 0xf2b91f, m = 0x2f7fae, w = 0xf6f4ee; y.Isik(.25f, 0);
            foreach (var (b, c, d, r) in new[] { (u, sa, o, k), (sa, a, o, s), (a, so, o, m), (so, u, o, w) }) { y.Uc(b, c, d, r, r, r); y.Uc(c, b, d, r * .85f, r * .85f, r * .85f); } y.Isik(0, 0); y.Boru(u, a, .018f, 0x7a5230, 4); y.Boru(so, sa, .018f, 0x7a5230, 4);
            for (int i = 0; i < K; i++) { y.kemik = 1 + i; Rk r = i % 2 == 0 ? k : s; y.Kutu(-.14f, 0, 0, .24f, .15f, .02f, r); y.Kutu(.14f, 0, 0, .24f, .15f, .02f, r * .85f); y.Boru(0, 0, 0, 0, .5f, 0, .012f, 0xf6f4ee, 3); } ucurtma = new Nesne("Ucurtma", y.Ag("Ucurtma", 6));
            y = new Yapi { kemik = 0 }; y.Isik(.3f, 0); y.Boru(0, 0, 0, 0, 0, 1, 1, 0xffffff, 3); ip = new Nesne("UcurtmaIp", y.Ag("UcurtmaIp", 30)); y = new Yapi { kemik = 0 }; y.Isik(.9f, 0); y.Simit(0, 0, 0, 1.9f, .1f, .1f, 26, 6, 0xffd24a, new Vector3(Mathf.PI / 2, 0, 0)); halka = new Nesne("UcurtmaHalka", y.Ag("UcurtmaHalka", 1)); Acik(false);
        }
        void Acik(bool a) { ucurtma.Acik = a || dekor; ip.Acik = a; halka.Acik = a; } bool dekor;
        Vector3 Hava_(Vector2 q) => new Vector3(x + q.x, Zemin(x, z) + 2.5f + q.y, z + UZ + q.y * .2f);
        protected override void Basladi() { p = new Vector2(0, 3); v = new Vector2(0, 6); sn = SURE; gecti = 0; yerde = 0; ruz = ruzH = default; ruzT = 2; parla = 0; YeniHalka(); for (int i = 0; i < K; i++) kuy[i] = Hava_(p) + Vector3.down * (1.2f + i * .5f); Acik(true); Arayuz.Mesaj("Uçurtma havada", "Yönle sür, " + Tusu + " ile ipi çekip yükselt. Rüzgâra güvenme.", ikon, 5, null); }
        protected override void Kapandi() { dekor = false; Acik(false); }
        void YeniHalka() { var e = p; do hal = new Vector2(G.Ras(-11f, 11f), G.Ras(4f, 14.5f)); while ((hal - e).magnitude < 6); halT = 8; }

        protected override void Oyna(float dt)
        {
            sn -= dt; if ((ruzT -= dt) <= 0) { ruzT = G.Ras(1.6f, 3.4f); ruzH = new Vector2(G.Ras(-7f, 7f), G.Ras(-2.5f, 3)); if (Mathf.Abs(ruzH.x) > 4.5f) Ses.Cal("gemiRuzgar", .5f); } ruz = Vector2.Lerp(ruz, ruzH, dt * 1.6f);
            var g = Girdi.yon; bool cek = Girdi.ates; if (oto) { var f = hal - p - v * .45f; g = Vector2.ClampMagnitude(f * .5f, 1); cek = f.y > .5f; }
            v += (g * 21 + ruz + new Vector2(0, (cek ? 8 : 0) - 4.5f) - v * 1.55f) * dt; p += v * dt; if (Mathf.Abs(p.x) > 15) { p.x = Mathf.Sign(p.x) * 15; v.x = 0; } if (p.y > 17.5f) { p.y = 17.5f; v.y = Mathf.Min(0, v.y); }
            if (p.y < -1.2f) { p.y = -1.2f; v = default; if (yerde == 0) { Ses.Cal("carp", .4f); Arayuz.KisaMesaj(G.Sec("Uçurtma denize selam verdi.", "Çakıldı. Rüzgâr özür dilemedi."), 2); } yerde += dt; if (yerde > 1) { yerde = 0; v = new Vector2(0, 11); } } else if (p.y > 0) yerde = 0;
            if ((halT -= dt) < 0) { YeniHalka(); Ses.Cal("iska", .5f); } if ((hal - p).magnitude < 1.85f) { gecti++; sn += Mathf.Max(0, 1.6f - gecti * .1f); parla = 1; Ses.Cal(gecti % 5 == 0 ? "alkis" : "iyi", .7f); Kopru.Titret(25); var q = Hava_(hal); for (int i = 0; i < 14; i++) { float a = i * TAU / 14; Oyun.parca.Ekle(q + new Vector3(Mathf.Sin(a), Mathf.Cos(a), 0) * 1.9f, new Vector3(Mathf.Sin(a), Mathf.Cos(a), 0) * 3, .7f, .25f, .05f, new Color32(255, 214, 90, 255), .9f, 2, 2); } YeniHalka(); }
            parla = Mathf.Max(0, parla - dt * 2); Yaz("Uçurtma · " + gecti + " halka", Mathf.CeilToInt(Mathf.Max(0, sn)) + " saniye"); Cubuk("Halka", halT / 8, halT < 2.5f ? Arayuz.KIR : Arayuz.SARI); Ciz(dt); if (sn > 0) return;
            bool rek = Rekor(gecti); Q.sayi += gecti; Bitir(gecti * 6, gecti >= 12 ? 6 : gecti >= 7 ? 4 : 2, gecti + " halka", gecti >= 12 ? "Martılar arkana takıldı, seni lider seçtiler." : rek ? "Yeni rekorun. İpi sarıp kenara koydun." : "Rüzgâr bugün nazlıydı.", gecti >= 5);
        }
        void Ciz(float dt)
        {
            var k = Hava_(p); var q = Quaternion.Euler(-14 + v.y * 1.6f, 0, -v.x * 4.2f); ucurtma.Koy(k.x, k.y, k.z, 0); ucurtma.m[0] = Matrix4x4.TRS(default, q, Vector3.one); var on = k + q * new Vector3(0, -1.15f, 0);
            for (int i = 0; i < K; i++) { kuy[i] += new Vector3(ruz.x * .25f + Mathf.Sin(t * 5 - i) * .8f, -3.2f, .8f) * dt; var d = kuy[i] - on; float u = d.magnitude; if (u > .52f) kuy[i] = on + d / u * .52f; d = on - kuy[i]; ucurtma.m[1 + i] = Matrix4x4.TRS(kuy[i] - k, Quaternion.FromToRotation(Vector3.up, d.sqrMagnitude > .001f ? d : Vector3.up), Vector3.one); on = kuy[i]; }
            ucurtma.Yaz(dt); Oyuncu.ozel = Poz.Kucak; var el = Oyuncu.Yer + new Vector3(0, 1.25f, .45f); var l = k - el; ip.t.position = el; ip.m[0] = Matrix4x4.TRS(default, Quaternion.LookRotation(l), new Vector3(.016f, .016f, l.magnitude)); ip.Yaz(dt);
            var h = Hava_(hal); float b = 1 + Mathf.Sin(t * 5) * .04f; halka.t.position = h; halka.m[0] = Matrix4x4.Scale(new Vector3(b, b, b)); halka.parla = .15f + parla; halka.Yaz(dt); float y0 = Zemin(x, z); Kam(new Vector3(x + p.x * .12f, y0 + 2.1f, z - (Arayuz.dikey ? 9 : 6.2f)), new Vector3(x + p.x * .35f, y0 + 6.2f + p.y * .28f, z + UZ), 58, 78);
        }
    }
}
