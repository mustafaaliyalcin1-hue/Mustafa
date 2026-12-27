using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    [Serializable] public class KTerzi { public List<string> dolap = new List<string>(); }

    /// Terzi İğneci: şapka, gözlük, üst, pantolon, takı. Alınan parça dolapta kalır, sonra bedava giyilir. Odadaki arkadaşlar da üstündekini görür.
    public static class Terzi
    {
        const float X = -36.2f, Z = 12.5f; struct Mal { public string ad, id; public int renk, tl; public Mal(string ad, string id, int renk, int tl) { this.ad = ad; this.id = id; this.renk = renk; this.tl = tl; } }
        static readonly string[] AD = { "Şapka", "Gözlük", "Üst", "Pantolon", "Takı" }, IK = { Ikon.tac, Ikon.gozluk, Ikon.gomlek, Ikon.makas, Ikon.hediye };
        static readonly Mal[][] MAL = {
            new[] { new Mal("Yok", null, 0, 0), new Mal("Kasket", "kasket", 0x5a5148, 60), new Mal("Bere", "bere", 0x7a2f2f, 50), new Mal("Hasır", "hasir", 0xe2c27c, 80), new Mal("Pilot", "deri", 0x6b452b, 140), new Mal("Kaptan", "kaptan", 0x1d2f52, 160), new Mal("Aşçı", "sef", 0xf5f3ee, 90) },
            new[] { new Mal("Yok", null, 0, 0), new Mal("Numaralı", "g", 0xcfe3ea, 60), new Mal("Güneş", "g", 0x26262b, 110), new Mal("Sarı cam", "g", 0xf0c93a, 130) },
            new[] { new Mal("Ceket", "ceket", 0, 0), new Mal("Yelek", "yelek", 0, 90), new Mal("Kazak", "kazak", 0, 80), new Mal("Kapşonlu", "kapsonlu", 0, 120), new Mal("Tulum", "tulum", 0, 150) },
            new[] { new Mal("Lacivert kot", null, 0x2b3852, 0), new Mal("Gece", null, 0x26282e, 70), new Mal("Kahve", null, 0x5b3d28, 70), new Mal("Bej", null, 0xd9cbb0, 70), new Mal("Haki", null, 0x5d6b3a, 70), new Mal("Bordo", null, 0x7a2530, 80), new Mal("Mürdüm", null, 0x4b3577, 80), new Mal("Bembeyaz", null, 0xeeeae0, 90) },
            new[] { new Mal("Yok", null, 0, 0), new Mal("Zincir", "zincir", 0, 200), new Mal("Küpe", "kupe", 0, 90), new Mal("Havlu", "havlu", 0, 40), new Mal("Kalem", "kalem", 0, 10) } };
        static readonly string[] SOZ = { "Bu şapka senden önce iki kişiyi muhtar yaptı.", "Bu gözlükle bakınca borçlar küçülüyor. Uzaklaşıyor da olabilir.", "Omuzdan otursun, gerisi gelir.", "Paçayı almadım, sen büyürsün.", "Takma diyen olursa benden selam söyle." };
        static Kisi igneci; static Sergi s; static readonly int[] on = new int[5]; static int sK; static bool acik; static float sagP, altP; static Vector2 kad; static float odY; static KTerzi K => G.k.terzi;

        static int Al(KGor g, int k) => Mathf.Clamp(k == 0 ? g.sapka : k == 1 ? g.gozluk : k == 2 ? g.tip : k == 3 ? g.alt : g.taki, 0, MAL[k].Length - 1);
        static bool Bizde(int k, int v) => MAL[k][v].tl == 0 || K.dolap.Contains(k + ":" + v); static int Toplam() { int t = 0; for (int i = 0; i < 5; i++) if (!Bizde(i, on[i])) t += MAL[i][on[i]].tl; return t; }
        static bool Degisti() { for (int i = 0; i < 5; i++) if (on[i] != Al(G.k.gor, i)) return true; return false; }
        /// Kıyafeti görünüşe işler. Ağdan gelen sayılar da buradan geçer, sınır dışı olan sıfır sayılır.
        public static void Giydir(Gorunus g, int sapka, int gozluk, int tip, int alt, int taki, bool sapkasiz = false)
        {
            int D(int k, int v) => v < 0 || v >= MAL[k].Length ? 0 : v; var a = MAL[0][D(0, sapka)]; if (!sapkasiz && a.id != null) { g.sapka = a.id; g.sapkaRenk = a.renk; } var b = MAL[1][D(1, gozluk)]; if (b.id != null) g.gozluk = b.renk; g.tip = MAL[2][D(2, tip)].id; g.alt = MAL[3][D(3, alt)].renk; string t = MAL[4][D(4, taki)].id; if (t != null) g.ek = string.IsNullOrEmpty(g.ek) ? t : g.ek + " " + t;
        }

        public static void Kur()
        {
            igneci = Kisiler.Ekle("igneci", "Terzi İğneci", new Gorunus { ten = 0xe0b08a, sac = 0x7a756c, sacTip = "tac", biyik = 1, gozluk = 0xcfe3ea, ust = 0x6f3b72, tip = "yelek", ic = 0xf0eadc, kravat = 0xd9a521, alt = 0x33302e, kilo = .95f, burun = 1.35f, ek = "kalem" }, -34.4f, 15.2f, Mathf.PI); igneci.etiket = () => G.isAdi != null ? null : "Terzi İğneci'yle konuş"; igneci.konus = Konus;
            Olay.Dinle("oyunBasladi", () => { s = null; acik = false; }); Olay.Dinle("bayildi", () => s?.p.Kapat()); Test.Ekle("terzi", a => { switch (a[1]) { case "ac": Oyun.Baslat(Kisiler.Sahne(igneci, Tezgah())); break; case "sec": Sec(int.Parse(a[2]), int.Parse(a[3])); break; case "sekme": s?.Sec(int.Parse(a[2])); break; case "al": Tamam(); break; case "kapat": s?.p.Kapat(); break; } }); Test.Deger("terzi", () => acik ? 1 : 0); Test.Deger("terzitoplam", () => s != null ? Toplam() : 0); Test.Deger("sapka", () => G.k.gor.sapka); Test.Deger("gozluk", () => G.k.gor.gozluk); Test.Deger("dolap", () => K.dolap.Count);
        }
        static IEnumerator Konus()
        {
            string soz = K.dolap.Count == 0 ? "Hoş geldin evladım. Üstündeki ceketi tanıdım, ben diktim. Pantolona karışmam, onu dikene Allah sabır versin." : G.Sec("Ayna orada, iltifat benden.", "Yeni kumaş geldi. Kumaş da kendini yeni sanıyor.", "Paça kısaltılır, laf uzatılır. Hangisi?"); while (true)
            {
                yield return Konusma.Konus(igneci, soz, "Şunlara bir bakayım", "Ne var ne yok?", "Kolay gelsin"); if (Konusma.secim == 0) { yield return Tezgah(); yield break; } if (Konusma.secim != 1) yield break;
                soz = G.Sec("Kadir'in yeleğini ben diktim. Cebi altı tane, hepsi taksit için.", "Berber Fikret ceketlerimi satıyor, bana “ödünç” diyor. Ben de ona saç gösteriyorum, yok ki.", "Zabıta Şaban üniformasını daralttırdı. Şimdi eğilemiyor, ceza yazamıyor.", "Pehlivan Cabbar'a gömlek dikemiyoruz. Kolu kumaşı reddediyor.", "Düğün konvoyundaki gelinliği gördün mü? Yarısı perdeydi. Güzel perdeydi ama.");
            }
        }
        static IEnumerator Tezgah() { Ac(); while (s != null) yield return null; Kapan(); }
        static void Ac()
        {
            for (int i = 0; i < 5; i++) on[i] = Al(G.k.gor, i); acik = true; Kisiler.sahneKam = false; sagP = altP = 0; kad = new Vector2(1.4f, 1.9f); odY = .95f; var l = new Sergi.Sekme[5]; for (int i = 0; i < 5; i++) { int k = i; l[i] = new Sergi.Sekme { ikon = IK[i], ad = AD[i], cok = 1, dolu = () => on[k] != Al(G.k.gor, k) ? 1 : 0, renk = () => s != null && s.secili == k ? (Color32?)null : Arayuz.CAY }; }
            s = new Sergi("Terzi İğneci", l, Ciz, k => { sK = k; s.Don(k == 4 ? .15f : .3f); s.Yenile(); }, () => Sec(sK, (on[sK] + 1) % MAL[sK].Length), Tamam, () => s = null) { aci = .9f }; s.Kur(); s.Sec(0);
        }
        static void Kapan() { acik = false; Oyuncu.ozel = null; Oyuncu.hedefYon = null; Oyuncu.GorunusYenile(); Kisiler.sahneKam = true; Kamera.yaw = 0; }
        static void Sec(int k, int v)
        {
            if (s == null || v < 0 || v >= MAL[k].Length) return; sK = k; s.secili = k; on[k] = v; var g = Oyuncu.Giyim(G.k.gor, true); Giydir(g, on[0], on[1], on[2], on[3], on[4]); var e = Oyuncu.n.Ag; Oyuncu.n.Ag = Insan.Ag(g); if (e != null) UnityEngine.Object.Destroy(e); Oyuncu.n.parla = .08f; Ses.Cal("tik"); s.Yenile();
        }
        static void Ciz()
        {
            int k = sK, v = on[k], t = Toplam(); bool kis = Arayuz.kisa; var m = MAL[k][v]; s.Ust(m.ad, Bizde(k, v) ? v == Al(G.k.gor, k) ? "üstünde" : "dolabında" : G.Tl(m.tl), Bizde(k, v) ? (Color32?)null : Arayuz.MUR);
            if (k == 3) s.Hucreler(MAL[k].Length, 4, kis ? 44 : 50, i => new Sergi.Hucre { renk = MAL[k][i].renk, secili = i == v, takili = i == Al(G.k.gor, k) }, i => Sec(k, i)); else s.Hucreler(MAL[k].Length, k == 2 || k == 0 ? kis ? 4 : 3 : k == 4 ? 3 : 2, 50, i => new Sergi.Hucre { ad = MAL[k][i].ad, alt = i == Al(G.k.gor, k) ? "üstünde" : Bizde(k, i) ? "senin" : MAL[k][i].tl + " TL", takili = i == Al(G.k.gor, k), secili = i == v }, i => Sec(k, i));
            if (t > G.k.para) s.Neden(Ikon.nakit, G.Tl(t - G.k.para) + " eksik. Yarım ceket satmıyorum, denedim, kimse almadı."); else if (!kis || k == 3) s.Soz(SOZ[k]); s.Alt(t > 0 ? "Al ve giy" : "Giy", t > 0 ? G.Tl(t) : null, Degisti() && t <= G.k.para, Tamam);
        }
        static void Tamam()
        {
            if (s == null) return; int t = Toplam(); if (!Degisti() || G.k.para < t) { s.Salla(); return; } for (int i = 0; i < 5; i++) if (!Bizde(i, on[i])) K.dolap.Add(i + ":" + on[i]); var g = G.k.gor; g.sapka = on[0]; g.gozluk = on[1]; g.tip = on[2]; g.alt = on[3]; g.taki = on[4]; if (t > 0) { G.Para(-t, "Terzi İğneci"); G.Itibar(2, "Yeni kıyafet"); } Ses.Cal("iyi"); s.p.Kapat(); Oda.Duyur(); G.Kaydet(); Olay.Yay("giyindi"); Konusma.Balon(igneci, G.Sec("Maşallah! Vitrine koysam satılırsın.", "Güle güle eskit. Eskitince yine gel.", "Bu mahalle bu şıklığa hazır değil."), 2.8f);
        }
        public static void Adim(float dt)
        {
            if (!acik) return; float h = Harita.Zemin(X, Z), aci = s != null ? s.aci : .3f; if (s != null) { s.Adim(dt); sagP = s.SagPay; altP = s.AltPay; } Oyuncu.x = X; Oyuncu.z = Z; Oyuncu.vx = Oyuncu.vz = 0; Oyuncu.yon = Mathf.PI + aci; Oyuncu.hedefYon = Oyuncu.yon; Oyuncu.ozel = Poz.Bekle; Oyuncu.ozelAyar = default; bool bas = sK == 0 || sK == 1; float w = 1 - Mathf.Exp(-dt * 4); kad = Vector2.Lerp(kad, bas ? new Vector2(1.25f, 1.1f) : sK == 4 ? new Vector2(1.25f, 1.15f) : new Vector2(1.4f, 1.95f), w); odY = Mathf.Lerp(odY, bas ? 1.62f : sK == 4 ? 1.4f : .95f, w);
            Sergi.Kadraj(new Vector3(X, h + odY, Z), kad.x, kad.y, Mathf.PI + Mathf.Sin(G.t * .4f) * .06f, .06f, 4.6f, 44, sagP, altP);
        }
    }
}
