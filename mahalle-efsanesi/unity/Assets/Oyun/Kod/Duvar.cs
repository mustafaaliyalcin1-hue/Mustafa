using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Serbest duvarlar: belediye izinli beş duvara yazı yazılır, renk seçilir; yazı kayıtta kalır.
    public static class Duvar
    {
        const float EN = 4.6f, BOY = 1.9f; public static readonly (float x, float z, float yon, string ad)[] YER = { (-109.5f, 17.4f, 0, "Halı saha duvarı"), (56.6f, 47, -Mathf.PI / 2, "Park duvarı"), (60, 118.2f, 0, "Sahil duvarı"), (152.5f, 40, -Mathf.PI / 2, "Sanayi duvarı"), (316.5f, 104, Mathf.PI, "Lunapark duvarı") };
        static readonly string[] SOZ = { "BORÇ BİTER, EFSANE BİTMEZ", "BU DUVAR DA BİZDEN", "ÇAY DEMLENDİ, NEREDESİN?", "SEVDİM AMA TAKSİTLE", "KEDİYE SOR, O BİLİR", "HİLMİ, VERESİYE VER!", "OKUYAN ÇAY ISMARLAR", "ABİNİZ BURADAYDI", "BURAYA YAZI YAZMAK YASAK" };
        static readonly (string ad, int c)[] RENK = { ("Kırmızı", 0xc8202a), ("Mavi", 0x1f5fa8), ("Turuncu", 0xe0701a), ("Yeşil", 0x2f8a4a), ("Mor", 0x7a3f9a) };
        static readonly MeshRenderer[] cizim = new MeshRenderer[YER.Length]; static KEglence K => G.k.eglence; static float boyaT; static int boyaN; static Rk boyaR;
        public static int Yazili => K.duvar.Count;

        public static void Dunya()
        {
            for (int i = 0; i < YER.Length; i++)
            {
                var q = YER[i]; float h = Zemin(q.x, q.z), s = Mathf.Sin(q.yon), c = Mathf.Cos(q.yon); var y = Mahalle.Dunya.Y(q.x, q.z); y.At(q.x, h, q.z, q.yon, () => { y.desen = 9; y.Kutu(0, BOY / 2 - .1f, 0, EN, BOY + .2f, .22f, 0xf0e9d8); y.desen = 0; y.Kutu(0, BOY + .06f, 0, EN + .16f, .1f, .34f, 0xa84c33); y.Kutu(0, .12f, 0, EN + .02f, .24f, .24f, 0x8f8a80); foreach (int e in new[] { 1, -1 }) y.Kutu(e * EN / 2, BOY / 2, 0, .26f, BOY + .1f, .32f, 0xb1a999); y.Silindir(EN / 2 + .4f, .16f, .3f, .1f, .12f, .28f, 10, 0xd8501a, new Ay { ust = 0xc8202a }); y.Silindir(EN / 2 + .62f, .12f, .1f, .08f, .1f, .22f, 10, 0xb9bec4, new Ay { ust = 0x1f5fa8 }); });
                Yazi.Ekle("SERBEST DUVAR", 1, new Vector3(q.x + s * .13f, h + .13f, q.z + c * .13f), q.yon, .13f, 1.4f, 0xf6f1e4); bool yat = Mathf.Abs(c) > .5f; KutuEkle(q.x - (yat ? EN / 2 : .2f), q.z - (yat ? .2f : EN / 2), q.x + (yat ? EN / 2 : .2f), q.z + (yat ? .2f : EN / 2), h + BOY);
            }
        }
        public static void Kur()
        {
            for (int i = 0; i < YER.Length; i++) { int n = i; var q = YER[i]; Kisiler.NoktaEkle(new Nokta { x = q.x + Mathf.Sin(q.yon) * 1.1f, z = q.z + Mathf.Cos(q.yon) * 1.1f, r = 1.7f, yazi = () => G.isAdi != null || Kavga.aktif || boyaT > 0 ? null : Bul(n) == null ? "Duvara yaz" : "Yazıyı değiştir", fn = () => Ac(n) }); }
            Olay.Dinle("oyunBasladi", Ciz); Test.Ekle("duvaryaz", a => { if (a.Length > 2) Yaz(int.Parse(a[1]), int.Parse(a[2]), a.Length > 3 ? int.Parse(a[3]) : 0); else Ac(int.Parse(a[1])); }); Test.Deger("duvaryaz", () => Yazili);
        }
        static KYazi Bul(int n) { foreach (var d in K.duvar) if (d.no == n) return d; return null; }
        static void Ciz() { for (int i = 0; i < YER.Length; i++) CizBir(i); }
        static void CizBir(int n)
        {
            if (cizim[n] != null) { Object.Destroy(cizim[n].GetComponent<MeshFilter>().sharedMesh); Object.Destroy(cizim[n].gameObject); cizim[n] = null; } var d = Bul(n); if (d == null) return; var q = YER[n]; var g = Yazi.TekAg(SOZ[Mathf.Clamp(d.soz, 0, SOZ.Length - 1)], EN - .5f, .62f, RENK[Mathf.Clamp(d.renk, 0, RENK.Length - 1)].c); if (g == null) return;
            cizim[n] = Cizim.Koy("DuvarYazisi", g, Cizim.yazi1, false, false); cizim[n].transform.SetPositionAndRotation(new Vector3(q.x + Mathf.Sin(q.yon) * .125f, Zemin(q.x, q.z) + 1.08f, q.z + Mathf.Cos(q.yon) * .125f), Quaternion.Euler(0, q.yon * Mathf.Rad2Deg, 2.5f));
        }
        static void Ac(int n)
        {
            int renk = Random.Range(0, RENK.Length); Pencere p = null; void Doldur_()
            {
                p.Bosalt(); Arayuz.Metin(p.ic, "Belediye bu duvarı serbest bıraktı. Yazım hatası da serbest.", 16, Arayuz.SOLUK); Arayuz.Dugme(p.ic, "Boya: " + RENK[renk].ad, () => { renk = (renk + 1) % RENK.Length; Ses.Cal("tik"); Doldur_(); }, Dt.Acik, Ikon.sprey, "Değiştir"); for (int i = 0; i < SOZ.Length; i++) { int s = i; Arayuz.Dugme(p.ic, SOZ[i], () => { p.Kapat(); Yaz(n, s, renk); }, Dt.Normal); } p.Yenile();
            }
            p = Arayuz.PencereAc(YER[n].ad, true, 480); Doldur_();
        }
        static void Yaz(int n, int soz, int renk)
        {
            var d = Bul(n); bool yeni = d == null; if (yeni) K.duvar.Add(d = new KYazi { no = n }); d.soz = soz; d.renk = renk; boyaN = n; boyaR = RENK[renk].c; boyaT = 1.6f; Ses.Cal("sprey"); Oyuncu.ozel = Poz.El; var q = YER[n]; Oyuncu.hedefYon = q.yon + Mathf.PI; if (yeni) { G.Itibar(4, "Duvar yazısı"); if (K.duvar.Count == YER.Length) { G.Para(100, "Beş duvarın beşi"); Arayuz.Mesaj("Bütün duvarlar konuşuyor", "Belediye boya masrafını sana yazdı, sonra 100 TL ödül verdi.", Ikon.sprey, 5, Arayuz.YES); } } Olay.Yay("eglence", "duvar"); G.Kaydet();
        }
        public static void Adim(float dt)
        {
            if (boyaT <= 0) return; var q = YER[boyaN]; float o = 1 - boyaT / 1.6f; var s = new Vector3(-Mathf.Cos(q.yon), 0, Mathf.Sin(q.yon)); var p = new Vector3(q.x + Mathf.Sin(q.yon) * .3f, Zemin(q.x, q.z) + 1.05f + Mathf.Sin(o * 40) * .22f, q.z + Mathf.Cos(q.yon) * .3f) + s * ((o - .5f) * (EN - .8f)); for (int i = 0; i < 2; i++) Oyun.parca.Ekle(p, new Vector3(G.Ras(-.3f, .3f), G.Ras(-.1f, .3f), G.Ras(-.3f, .3f)), .5f, .1f, .3f, boyaR.C32(255), .5f);
            boyaT -= dt; if (boyaT > 0 && Oyuncu.mod == Mod.Yaya) return; boyaT = 0; Oyuncu.ozel = null; Oyuncu.hedefYon = null; CizBir(boyaN); Ses.Cal("iyi", .7f); Arayuz.KisaMesaj(G.Sec("Harfler biraz sarhoş ama mesaj net.", "Boya aktı, sanat dedik.", "Mahalle bunu yarın konuşur."), 1);
        }
    }
}
