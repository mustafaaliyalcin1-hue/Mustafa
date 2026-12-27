using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Ayakkabı boyacılığı: fırça sandığın ucuna varınca bas. Üç müşteri, bir dakika; müşteri terlikle bekler.
    public sealed class Boyaci : Oyuncak
    {
        const int LEKE = 9, MUS = 3; static readonly Rk[] RENK = { 0x5a3018, 0x23252b, 0x8f2f22 };
        static readonly string[] SOZ = { "Düğüne gidiyorum, parlasın.", "İş görüşmem var. Ayakkabı konuşacak.", "Kayınpeder gelecek, acele et." }, OH = { "Aynaya ne gerek var!", "Bunu giymeye kıyamam.", "Terlik de rahatmış aslında." };
        Nesne sandik, firca; readonly Nesne[] ayak = new Nesne[MUS], mus = new Nesne[MUS]; readonly Iskelet ms = new Iskelet(); int no, seri, enSeri, son; float faz, cila, sn, gecT, fir;
        public Boyaci() { id = "boyaci"; ad = "Ayakkabı boyacılığı"; alt = "Parkın alt kaldırımında. Fırça uçtayken bas."; ikon = Ikon.firca; basla = "Boya sandığına otur"; x = 12.5f; z = 15; yon = 0; dugme = "Fırçala"; dugmeIkon = Ikon.firca; yarim = "Müşteri terlikle gitti. Terlik senindi."; }
        public override void Kur()
        {
            var y = new Yapi { kemik = 0 }; y.Kutu(0, .17f, 0, .62f, .34f, .3f, 0x8a4f26, new Ay { ust = 0xa8642f }); y.Kutu(0, .4f, .02f, .16f, .12f, .26f, 0xc79a5c); y.parlak = .7f; for (int i = 0; i < 5; i++) { y.Kutu(-.24f + i * .12f, .17f, -.156f, .09f, .2f, .012f, i % 2 == 0 ? 0xf2c14a : 0xd8902f); } foreach (int e in IKI) { y.Silindir(e * .24f, .35f, .04f, .045f, .045f, .08f, 10, e > 0 ? 0x23252b : 0x7a3f1c); y.Silindir(e * .24f, .43f, .04f, .047f, .047f, .02f, 10, 0xd9dde0); } y.parlak = 0; y.Silindir(0, .3f, -.62f, .17f, .19f, .06f, 12, 0x7a5230); foreach (int e in IKI) foreach (int f in IKI) y.Boru(e * .1f, .3f, -.62f + f * .1f, e * .14f, 0, -.62f + f * .14f, .018f, 0x7a5230, 4); sandik = new Nesne("BoyaSandigi", y.Ag("BoyaSandigi", .5f));
            y = new Yapi { kemik = 0 }; y.Kutu(0, .05f, 0, .07f, .04f, .2f, 0x9a6236); y.Kutu(0, .01f, 0, .06f, .05f, .18f, 0x2a211c); firca = new Nesne("BoyaFirca", y.Ag("BoyaFirca", .5f)) { Acik = false };
            var g = new[] { new Gorunus { ten = 0xe6b48f, sac = 0x3a2a1c, biyik = 1, ust = 0x2c3444, tip = "ceket", ic = 0xf6f1e4, kravat = 0xb3261e, alt = 0x2c3444, ayak = 0x4f8fc0 }, new Gorunus { ten = 0xd8a07a, sac = 0x1d1410, sacTip = "dik", ust = 0x6a7f9a, tip = "ceket", ic = 0xffffff, kravat = 0x1e6fa8, alt = 0x3a4048, ayak = 0xe07ab0 }, new Gorunus { ten = 0xe0a57e, sac = 0x8a8478, sakal = 1, biyik = 2, ust = 0x7a5a3a, tip = "yelek", ic = 0xf0eadc, alt = 0x4a3f35, ayak = 0x6fae5a, kilo = 1.2f } };
            for (int n = 0; n < MUS; n++)
            {
                y = new Yapi { kemik = 0, parlak = .55f }; Rk r = RENK[n]; y.Kure(0, .055f, .1f, .062f, .055f, .11f, r); y.Kure(0, .065f, -.06f, .055f, .068f, .085f, r); y.Silindir(0, .12f, -.05f, .045f, .05f, .06f, 10, r, new Ay { ust = 0x1a1512 }); y.Kutu(0, .008f, .02f, .115f, .02f, .31f, 0x1c1916); y.parlak = 0; for (int i = 0; i < 3; i++) y.Boru(-.03f, .115f - i * .008f, .03f + i * .03f, .03f, .115f - i * .008f, .035f + i * .03f, .006f, 0xe8dcc0, 3);
                for (int i = 0; i < LEKE; i++) { y.kemik = 1 + i; float a = i * 2.3f; y.Kure(Mathf.Sin(a) * .045f, .07f + (i % 3) * .018f, -.1f + i * .033f, .026f, .02f, .028f, i % 2 == 0 ? 0xa5865a : 0x8f7248, new Ay { s = 6, t = 4 }); } ayak[n] = new Nesne("BoyaAyakkabi", y.Ag("BoyaAyakkabi", .3f)) { Acik = false }; mus[n] = new Nesne("BoyaMusteri", Insan.Ag(g[n]), ms.m) { Acik = false };
            }
        }
        public override void Dunya(float dt) { sandik.Acik = Gor(x, z, 70); if (!sandik.Acik) return; sandik.Koy(x, Zemin(x, z), z + .62f, 0); sandik.Yaz(dt); }
        protected override void Basladi() { no = seri = enSeri = 0; sn = 62; Yeni(); Arayuz.Mesaj("Boyacı sandığı", "Fırça iki uca varınca " + Tusu + ". Üst üste tutturursan çabuk parlar.", ikon, 5, null); }
        void Yeni() { faz = 0; cila = 0; son = 0; gecT = 0; for (int i = 0; i < MUS; i++) { ayak[i].Acik = mus[i].Acik = i == no; for (int j = 0; j < LEKE; j++) ayak[i].m[1 + j] = Matrix4x4.identity; } firca.Acik = true; Ses.Cal("adim"); Konusma.Balon(Bas_, SOZ[no], 2.2f); }
        System.Func<Vector3> Bas_ => () => new Vector3(x + .1f, Zemin(x, z) - .1f, z + 1.35f);
        protected override void Kapandi() { firca.Acik = false; foreach (var n in ayak) n.Acik = false; foreach (var n in mus) n.Acik = false; }
        protected override void Oyna(float dt)
        {
            float h = Zemin(x, z); if (gecT > 0) { gecT -= dt; if (gecT <= 0) { if (++no >= MUS) { Son(MUS); return; } Yeni(); } }
            else
            {
                sn -= dt; float e = Mathf.Sin(faz); faz += dt * (3 + no * .35f + Mathf.Min(seri, 10) * .09f); float s = Mathf.Sin(faz), u = Mathf.Abs(s); int yan = s > 0 ? 1 : -1; bool uc = u > .74f, bas = oto ? u > .93f && son != yan : Bas(); if (e * s < 0) son = son == yan ? 0 : son;
                if (bas) { if (uc && son != yan) { son = yan; seri++; enSeri = Mathf.Max(enSeri, seri); cila += .062f + Mathf.Min(seri, 8) * .004f; Ses.Cal("firca", .9f); Kopru.Titret(10); ayak[no].parla = .25f; var p = new Vector3(x + s * .06f, h + .56f, z + .72f); for (int i = 0; i < 4; i++) Oyun.parca.Ekle(p, new Vector3(G.Ras(-.5f, .5f), G.Ras(.3f, .9f), G.Ras(-.4f, .2f)), .4f, .035f, .01f, new Color32(255, 240, 190, 255), .9f, 2, 2); } else { seri = 0; cila = Mathf.Max(0, cila - .035f); Ses.Cal("iska", .5f); } }
                fir = s; if (cila >= 1) { cila = 1; gecT = 1.5f; Ses.Cal("para", .9f); Konusma.Balon(Bas_, OH[no], 1.6f); for (int i = 0; i < 12; i++) Oyun.parca.Ekle(new Vector3(x, h + .56f, z + .74f), new Vector3(G.Ras(-1f, 1), G.Ras(.8f, 2), G.Ras(-1f, .4f)), .8f, .06f, .02f, new Color32(255, 222, 110, 255), .95f, 3, 2); } else if (sn <= 0) { Son(no); return; }
                for (int i = 0; i < LEKE; i++) { float k = Mathf.Clamp01(1.05f - (cila * LEKE - i)); ayak[no].m[1 + i] = k <= 0 ? Matrix4x4.zero : k >= 1 ? Matrix4x4.identity : Matrix4x4.identity; if (k < .5f) ayak[no].m[1 + i] = Matrix4x4.zero; }
                Cubuk(uc && son != yan ? "BAS!" : "Fırça", s * .5f + .5f, uc && son != yan ? Arayuz.YES : Arayuz.SARI);
            }
            Yaz("Boya " + (no + 1) + "/" + MUS + " · %" + Mathf.RoundToInt(cila * 100), Mathf.CeilToInt(Mathf.Max(0, sn)) + " saniye" + (seri > 2 ? " · " + seri + " seri" : "")); ayak[no].Koy(x, h + .46f, z + .64f, Mathf.PI * .5f); ayak[no].Yaz(dt); firca.Koy(x + fir * .13f, h + .6f, z + .6f, .5f * Mathf.PI + fir * .3f); firca.Yaz(dt);
            ms.Uygula(gecT > 0 ? Poz.El : Poz.Bekle, dt, new PozAyar { kol = gecT <= 0 }); mus[no].Koy(x + .1f, h, z + 1.45f, Mathf.PI); mus[no].Yaz(dt); Oyuncu.ozel = Poz.Boya; Oyuncu.ozelAyar = new PozAyar { q = fir }; Kam(new Vector3(x + 1.75f, h + 1.35f, z - .75f), new Vector3(x, h + .72f, z + .72f), 46, 62);
        }
        void Son(int n) { int para = n * 28 + (n == MUS ? Mathf.RoundToInt(Mathf.Max(0, sn)) : 0); Q.sayi += n; Rekor(enSeri); Bitir(para, n == MUS ? 5 : n > 0 ? 2 : 0, n == MUS ? "Üç çift, üç ayna" : n + " çift parlattın", n == MUS ? "Erken bitirdiğin her saniyeye bahşiş geldi." : n == 0 ? "Müşteri ayakkabıyı çamurlu daha çok sevdi." : "Kalan müşteri terliğe alıştı, dönmedi.", n > 0); }
    }

    /// Araba yıkama: hortumu gezdir, basılı tut. Çamur lekeleri sıkıldıkça küçülür.
    public sealed class Yikama : Oyuncak
    {
        const int N = 15; const float SURE = 50; Nesne araba, camur, hedef; readonly float[] can = new float[N]; readonly Vector2[] yer = new Vector2[N]; float ax, ay, sn, sesT, bitT; int kalan, renkNo; static readonly int[] RENK = { 0xf2ead8, 0x3f7fae, 0xb3261e }; Mesh[] ag;
        public Yikama() { id = "yikama"; ad = "Araba yıkama"; alt = "Egzozcunun yanındaki boş arsada. Hortum sende."; ikon = Ikon.damla; basla = "Araba yıka"; x = 127.5f; z = 3; yon = Mathf.PI; dugme = "Su sık"; dugmeIkon = Ikon.damla; yarim = "Araba yarım yıkandı. Sağı temiz, solu anı."; }
        const float AZ = -1.2f, YAN = .83f;
        public override void Kur()
        {
            ag = new Mesh[3]; for (int i = 0; i < 3; i++) ag[i] = Arac.ArabaAg("sedan", RENK[i]); araba = new Nesne("YikamaAraba", ag[0]); var y = new Yapi(); for (int i = 0; i < N; i++) { y.kemik = i; Rk c = i % 3 == 0 ? 0x6b4a2a : i % 3 == 1 ? 0x7d5a36 : 0x5c4026; y.Kure(0, 0, 0, .17f, .14f, .045f, c, new Ay { s = 9, t = 6 }); y.Kure(.12f, -.06f, 0, .08f, .07f, .04f, c, new Ay { s = 7, t = 4 }); y.Kure(-.1f, .07f, 0, .07f, .06f, .035f, c * .9f, new Ay { s = 7, t = 4 }); y.Kutu(.03f, -.17f, 0, .03f, .12f, .02f, c); } camur = new Nesne("YikamaCamur", y.Ag("YikamaCamur", 1));
            y = new Yapi { kemik = 0 }; y.Isik(.8f, 0); y.Simit(0, 0, 0, .2f, .016f, .016f, 22, 5, 0x9fe2ff, new Vector3(Mathf.PI / 2, 0, 0)); hedef = new Nesne("YikamaHedef", y.Ag("YikamaHedef", 1)) { Acik = false }; KutuEkle(x - 2.05f, AZ - YAN, x + 2.05f, AZ + YAN, Zemin(x, AZ) + 1.3f); Diz();
        }
        void Diz() { for (int i = 0; i < N; i++) { can[i] = 1; float u = (i % 5 - 2) * .74f + ((i * 7) % 5 - 2) * .06f; yer[i] = new Vector2(u, .36f + i / 5 * .2f + ((i * 3) % 4) * .02f); } kalan = N; }
        protected override void Basladi() { renkNo = (renkNo + 1) % 3; araba.Ag = ag[renkNo]; Diz(); ax = 0; ay = .6f; sn = SURE; bitT = 0; hedef.Acik = true; Arayuz.Mesaj("Oto yıkama", "Yönle nişan al, " + (Girdi.mobil ? "Su sık düğmesini" : Girdi.TusAd(Tus.Tokat) + " tuşunu") + " basılı tut. Çamur dağılana kadar.", ikon, 5, null); }
        protected override void Kapandi() => hedef.Acik = false;
        public override void Dunya(float dt)
        {
            bool g = Gor(x, AZ, 90); araba.Acik = camur.Acik = g; if (!g) return; float h = Zemin(x, AZ); araba.Koy(x, h, AZ, Mathf.PI / 2); araba.Yaz(dt); camur.Koy(x, h, AZ + YAN, 0); for (int i = 0; i < N; i++) camur.m[i] = can[i] <= 0 ? Matrix4x4.zero : Matrix4x4.TRS(new Vector3(yer[i].x, yer[i].y, yer[i].y > .7f ? -.05f : .01f), Quaternion.Euler(0, 0, i * 50), Vector3.one * (.45f + .55f * can[i])); camur.Yaz(dt);
        }
        protected override void Oyna(float dt)
        {
            float h = Zemin(x, AZ); if (bitT > 0) { bitT -= dt; if (bitT <= 0) { Son(); return; } } else sn -= dt; var g = Girdi.yon; bool sik = Girdi.ates && bitT <= 0; if (oto && kalan > 0) { int en = 0; float eu = 99; for (int i = 0; i < N; i++) if (can[i] > 0) { float u = Hip(yer[i].x - ax, yer[i].y - ay); if (u < eu) { eu = u; en = i; } } g = Vector2.ClampMagnitude(new Vector2(-(yer[en].x - ax), yer[en].y - ay) * 6, 1); sik = true; }
            ax = Mathf.Clamp(ax - g.x * dt * 2.3f, -2, 2); ay = Mathf.Clamp(ay + g.y * dt * 1.2f, .22f, 1); var hd = new Vector3(x + ax, h + ay, AZ + YAN + .06f); hedef.t.position = hd; hedef.m[0] = Matrix4x4.Scale(Vector3.one * (1 + Mathf.Sin(t * 7) * .06f)); hedef.Yaz(dt); Oyuncu.ozel = Poz.Kucak;
            if (sik)
            {
                var el = Oyuncu.Yer + new Vector3(-.1f, 1.12f, -.45f); const float SU = .28f; var v = (hd - el) / SU; v.y += .5f * 3 * SU; for (int i = 0; i < 2; i++) Oyun.parca.Ekle(el + v * (i * dt * .5f), v + new Vector3(G.Ras(-.25f, .25f), G.Ras(-.25f, .25f), 0), SU, .035f, .07f, new Color32(150, 215, 255, 255), .75f, 3); Oyun.parca.Ekle(hd, new Vector3(G.Ras(-1.3f, 1.3f), G.Ras(.2f, 1.6f), G.Ras(.5f, 1.6f)), .4f, .06f, .015f, new Color32(215, 240, 255, 255), .8f, 6); if ((sesT -= dt) <= 0) { sesT = .3f; Ses.Cal("fiskiye", .8f); }
                for (int i = 0; i < N; i++) { if (can[i] <= 0 || Hip(yer[i].x - ax, yer[i].y - ay) > .27f) continue; can[i] -= dt / .5f; if (can[i] > 0) continue; can[i] = 0; kalan--; Ses.Cal("damla", .8f); Kopru.Titret(12); for (int e = 0; e < 6; e++) Oyun.parca.Ekle(new Vector3(x + yer[i].x, h + yer[i].y, AZ + YAN + .1f), new Vector3(G.Ras(-.6f, .6f), G.Ras(-.5f, .8f), .5f), .6f, .07f, .03f, new Color32(120, 86, 52, 255), .8f, 5); }
            }
            Yaz("Kalan leke · " + kalan, Mathf.CeilToInt(Mathf.Max(0, sn)) + " saniye"); Cubuk("Temizlik", 1 - kalan / (float)N, Arayuz.YES); Kam(Arayuz.dikey ? new Vector3(x, h + 4.9f, z + 4) : new Vector3(x, h + 3.05f, z + 1.6f), new Vector3(x, h + .7f, AZ + .6f), 46, 62);
            if (kalan == 0 && bitT <= 0) { bitT = 1.1f; araba.parla = .5f; Ses.Cal("iyi"); for (int i = 0; i < 16; i++) Oyun.parca.Ekle(new Vector3(x + G.Ras(-1.8f, 1.8f), h + G.Ras(.4f, 1.3f), AZ + YAN + .15f), Vector3.up * .3f, G.Ras(.5f, 1.1f), .1f, .02f, new Color32(255, 250, 220, 255), .95f, 0, 2); } else if (sn <= 0 && bitT <= 0) Son();
        }
        void Son() { int t0 = N - kalan; bool tam = kalan == 0; int k = Mathf.RoundToInt(Mathf.Max(0, sn)); Q.sayi++; if (tam) Rekor(k); Bitir(tam ? 50 + k * 2 : t0 * 3, tam ? 5 : t0 > 7 ? 2 : 0, tam ? "Pırıl pırıl!" : t0 + " leke gitti", tam ? "Sahibi arabayı tanımadı, yanından geçti." : "Kalan çamur araba kaskosuna sayılıyor.", t0 > 7); if (!tam) Diz(); }
    }
}
