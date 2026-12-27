using System;
using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    [Serializable] public class KBalik { public int gun = -1, gunluk, toplam, kova, tl; public float rekor; public string rekorAd = ""; public List<string> gorulen = new List<string>(); }

    /// İskelede olta: at, şamandıra batınca çek, misinayı koparmadan yorarak getir. Tutulanlar kovada birikir; midyeciye ucuza, Balıkçı Pullu'ya değerine satılır.
    public static class Balik
    {
        struct Tur { public string ad, soz; public float en, cok, tl, guc; public int pay; public Rk renk; }   // tl: kilo fiyatı · guc: ne kadar asılır · pay: çıkma ağırlığı
        static readonly Tur[] TUR = {
            new Tur { ad = "İstavrit", en = .15f, cok = .45f, tl = 60, guc = .25f, pay = 26, renk = 0x8fa6b0 }, new Tur { ad = "Mezgit", en = .3f, cok = .8f, tl = 45, guc = .35f, pay = 18, renk = 0xc9b98f }, new Tur { ad = "Lüfer", en = .5f, cok = 1.6f, tl = 48, guc = .6f, pay = 13, renk = 0x5f8296 },
            new Tur { ad = "Palamut", en = 1, cok = 3, tl = 28, guc = .7f, pay = 10, renk = 0x3f5f7a }, new Tur { ad = "Levrek", en = 1.5f, cok = 4, tl = 32, guc = .85f, pay = 7, renk = 0x9aa4a0 }, new Tur { ad = "Kalkan", en = 3, cok = 7, tl = 30, guc = 1, pay = 3, renk = 0x6b5a42 },
            new Tur { ad = "Sol tek terlik", guc = .1f, pay = 5, renk = 0x2f7fae, soz = "Sağ teki de buralarda olmalı." }, new Tur { ad = "Sağ tek terlik", guc = .1f, pay = 3, renk = 0x2f7fae, soz = "Numarası tutmuyor, zaten ıslak." }, new Tur { ad = "Şişede mektup", guc = .1f, pay = 3, renk = 0x5fa58c, soz = "İçinde “üç yumurta, bir ekmek” yazıyor. Alışveriş listesiymiş." },
            new Tur { ad = "Paslı tencere", guc = .5f, pay = 4, renk = 0x8a5a3a, soz = "Kumbara Kadir bunu taksitle satmış, ikinci taksitte denize atmışlar." }, new Tur { ad = "Selami'nin sandalyesi", guc = .9f, pay = 2, renk = 0xa8713f, soz = "Etiketi üstünde: “Az kullanılmış”. Doğru, burada kullanan yok." } };
        enum Hal { Yok, Hazir, Ucar, Suda, Vurdu, Cek, Goster } static Hal hal; static float t, bek, ger, yol, kopT, gevT, dalT, kg, ucu; static Tur b; static Nesne olta, misina, saman, av, kova; static readonly List<Mesh> avAg = new List<Mesh>(); static Vector3 su, uc; static GorevYazi yazi; static bool oto; static int tutulan, cop;
        const float X = ISKELE_X - 1.75f, Z = 139.4f; static KBalik K => G.k.balik; public static bool Aktif => hal != Hal.Yok; static readonly Nokta pullu = new Nokta { x = 449.4f, z = 5.9f, r = 2.1f };

        public static void Kur()
        {
            var y = new Yapi { kemik = 0 }; y.Boru(0, 0, -.35f, 0, 0, .3f, .02f, 0x2a2320, 6); y.Boru(0, 0, .3f, 0, 0, 1.4f, .013f, 0xb5803f, 5); y.Boru(0, 0, 1.4f, 0, .02f, 2.5f, .007f, 0xd9b36a, 4); y.Silindir(0, -.055f, .12f, .045f, .045f, .05f, 10, 0x8d9299, new Ay { don = new Vector3(0, 0, Mathf.PI / 2) }); y.Kutu(.05f, -.055f, .12f, .05f, .015f, .015f, 0x2a2320); olta = new Nesne("Olta", y.Ag("Olta", 1));
            y = new Yapi { kemik = 0 }; y.Boru(0, 0, 0, 0, 0, 1, .004f, 0xf4f1e6, 3); misina = new Nesne("Misina", y.Ag("Misina", 9)); y = new Yapi { kemik = 0 }; y.Kure(0, .03f, 0, .075f, .075f, .075f, 0xf6f4ee, new Ay { s = 10, t = 7 }); y.Kure(0, .055f, 0, .078f, .06f, .078f, 0xd8302a, new Ay { s = 10, t = 6 }); y.Boru(0, .1f, 0, 0, .24f, 0, .012f, 0xd8302a, 5); saman = new Nesne("Samandira", y.Ag("Samandira", 1)); foreach (var q in TUR) avAg.Add(AvAg(q)); av = new Nesne("Av", avAg[0]);
            y = new Yapi { kemik = 0 }; y.Silindir(0, .19f, 0, .17f, .21f, .38f, 14, 0x2f7fae, new Ay { ust = 0x79c4d4 }); y.Simit(0, .38f, 0, .21f, .014f, .014f, 14, 5, 0xe6eaee); y.Boru(-.21f, .36f, 0, -.12f, .55f, 0, .01f, 0xe6eaee, 4); y.Boru(-.12f, .55f, 0, .12f, .55f, 0, .01f, 0xe6eaee, 4); y.Boru(.12f, .55f, 0, .21f, .36f, 0, .01f, 0xe6eaee, 4); kova = new Nesne("Kova", y.Ag("Kova", 1)); Gizle();
            Kisiler.NoktaEkle(new Nokta { x = X, z = Z, r = 2, yazi = () => Aktif ? hal == Hal.Goster ? null : "Oltayı topla" : G.isAdi != null || Kavga.aktif || Zabita.Yildiz >= 1 ? null : "Balık tut", fn = () => { if (Aktif) Topla(); else Basla(); } }); pullu.yazi = () => K.tl > 0 && G.isAdi == null ? "Balıkları Pullu'ya sat · " + G.Tl(Deger(true)) : null; pullu.fn = () => Sat(true); Kisiler.NoktaEkle(pullu);
            Telefon.isler.Add(() => new Satir { ikon = Ikon.balik, ad = "Balık tutma", alt = K.kova > 0 ? "Kovada " + K.kova + " balık, Pullu " + G.Tl(Deger(true)) + " verir" : "İskelede olta hazır, balık değerine satılır", dugme = "Yol tarifi", fn = () => Rehber.Git(K.kova > 0 ? "pullu" : "balik") });
            Olay.Dinle("oyunBasladi", Kapat); Olay.Dinle("isIptalOldu", o => { if (o as string == "balik") Kapat(); }); Test.Ekle("balik", a => { if (a.Length > 1 && a[1] == "oto") oto = true; else if (a.Length > 1 && a[1] == "topla") Topla(); else if (a.Length > 1 && a[1] == "sat") Sat(a.Length > 2); else if (a.Length > 1 && a[1] == "tur") zorla = int.Parse(a[2]); else { Oyuncu.Isinla(X, Z, -Mathf.PI / 2); Basla(); } });
            Test.Deger("balik", () => (int)hal); Test.Deger("balikkova", () => K.kova); Test.Deger("baliktl", () => K.tl); Test.Deger("baliktutulan", () => tutulan + cop); Test.Deger("balikger", () => ger);
        }
        static int zorla = -1;
        static void Gizle() { olta.Acik = misina.Acik = saman.Acik = av.Acik = false; }
        static void Basla()
        {
            if (!Isler.Baslat("balik")) return; if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true); Silah.Kaldir(); hal = Hal.Hazir; t = 0; tutulan = cop = 0; olta.Acik = misina.Acik = saman.Acik = true; if (K.gun != G.k.gun) { K.gun = G.k.gun; K.gunluk = 0; } Arayuz.Mesaj("Olta sende", Girdi.mobil ? "Şamandıra batınca Çek'e bas. Misina kızarınca bırak." : Girdi.TusAd(Tus.Tokat) + " ile at, batınca basılı tut. Misina kızarınca bırak.", Ikon.balik, 5.5f, null);
        }
        static void Kapat() { oto = false; if (hal == Hal.Yok) return; hal = Hal.Yok; Gizle(); Oyuncu.ozel = null; Oyuncu.hedefYon = null; Kamera.sabit = null; Kamera.Isinla(); }
        static void Topla()
        {
            if (!Aktif) return; int n = tutulan; bool oto_ = oto; Isler.Bitir("balik", 0); Kapat(); Kamera.yaw = 0; if (n == 0 || K.kova == 0) { Arayuz.KisaMesaj(cop > 0 ? "Balık yok ama deniz temizlendi." : "Bugün balıklar tatilde.", 0); if (cop > 0) G.Itibar(1, "Denizi temizledin"); return; } if (oto_) return;
            var p = Arayuz.PencereAc("Kova: " + K.kova + " balık", true, 460); Arayuz.Metin(p.ic, "Midyeci hemen alır ama kasap terazisi kullanır. Balıkçı Pullu değerini verir, dükkânı doğu çarşısında.", 16, Arayuz.SOLUK); Arayuz.Dugme(p.ic, "Midyeciye ver", () => { p.Kapat(); Sat(false); }, Dt.Normal, Ikon.nakit, G.Tl(Deger(false))); Arayuz.Dugme(p.ic, "Pullu'ya götür", () => { p.Kapat(); Hedef.Koy(pullu.x, pullu.z, "Balıkçı Pullu", true); Arayuz.KisaMesaj("Kova sende. Buz erimeden yetiş, erise de yetiş.", 1); }, Dt.Ana, Ikon.motor, G.Tl(Deger(true)));
            Arayuz.Dugme(p.ic, "Kedilere dağıt", () => { p.Kapat(); int k = K.kova; K.kova = K.tl = 0; G.Itibar(Mathf.Min(8, 2 + k), "Sahil kedilerini doyurdun"); Ses.Cal("miyav"); Arayuz.KisaMesaj("Kediler seni muhtar seçti.", 1); G.Kaydet(); }, Dt.Acik, Ikon.kedi); p.Yenile();
        }
        static int Deger(bool pullu_) => Mathf.RoundToInt(K.tl * (pullu_ ? 1.5f : 1)); static void Sat(bool pullu_) { int p = Deger(pullu_), n = K.kova; if (p <= 0) return; K.kova = K.tl = 0; G.Para(p, pullu_ ? "Balıkçı Pullu" : "Midyeciye balık"); Ses.Cal("para"); Arayuz.KisaMesaj(pullu_ ? n + " balık, " + G.Tl(p) + ". Pullu “bunlar benden taze” dedi." : "Midyeci " + n + " balığı aldı, tartmadı bile.", 1); if (pullu_) { G.Itibar(3, "Balıkçı Pullu'nun tedarikçisi"); Hedef.Sil(); } Olay.Yay("balikSatildi"); G.Kaydet(); }
        static Tur Cek() { if (zorla >= 0) { var z = TUR[zorla]; zorla = -1; return z; } int top = 0; foreach (var q in TUR) top += q.pay; int r = UnityEngine.Random.Range(0, top); foreach (var q in TUR) { if (r < q.pay) return q; r -= q.pay; } return TUR[0]; }

        public static void Adim(float dt)
        {
            float u = G.Uzak(X, Z); kova.Acik = u < 70 && !G.icerde; if (kova.Acik) { kova.Koy(X + .75f, Basamak.Yer(X, Z), Z + .7f, .4f); kova.Yaz(dt); } if (!Aktif) return; if (Oyuncu.mod != Mod.Yaya) { Isler.Iptal("Olta iskelede kaldı."); return; }
            t += dt; bool bas = Girdi.Bas(Tus.Tokat) | Girdi.Bas(Tus.Zipla), tut = Girdi.ates || oto && ger < .62f; if (oto) bas = hal == Hal.Hazir && t > .4f || hal == Hal.Vurdu && t > .15f; Oyuncu.x = X; Oyuncu.z = Z; Oyuncu.vx = Oyuncu.vz = 0; Oyuncu.ozel = Poz.Kucak; Oyuncu.hedefYon = -Mathf.PI / 2; float egik = .55f; string ip; (string, float, Color32)? cub = null;
            switch (hal)
            {
                case Hal.Hazir: ip = "Oltayı at"; yol = 0; if (bas) { hal = Hal.Ucar; t = 0; su = new Vector3(X - G.Ras(6.2f, 8), DENIZ, Z + G.Ras(-1.4f, 1.6f)); Ses.Cal("iska", .7f); Ses.Cal("makara"); } break;
                case Hal.Ucar: ip = "Rastgele!"; egik = t < .25f ? 1.5f : .3f; if (t > .85f) { hal = Hal.Suda; t = 0; bek = G.test ? 1.2f : G.Ras(2.2f, 6.5f); dalT = G.Ras(.8f, 2); Ses.Cal("su", .5f, su); Oyuncu.Sicrat(su.x, su.z, 5); b = Cek(); } break;
                case Hal.Suda: ip = "Şamandıraya bak, batınca çek"; if ((dalT -= dt) < 0) { dalT = G.Ras(1.1f, 2.6f); ucu = 1; } if (bas && t > .4f) { hal = Hal.Hazir; t = 0; Arayuz.KisaMesaj("Erken çektin. Balık daha merhaba diyordu.", 2); } else if (t > bek) { hal = Hal.Vurdu; t = 0; Ses.Cal("su", .8f, su); Oyuncu.Sicrat(su.x, su.z, 7); Kopru.Titret(60); } break;
                case Hal.Vurdu: ip = "ÇEK!"; cub = ("ÇEK!", 1 - t / 1.15f, Arayuz.KIR); if (bas || Girdi.ates && t > .1f) { hal = Hal.Cek; t = 0; ger = .3f; yol = 0; gevT = kopT = 0; kg = b.tl > 0 ? Mathf.Lerp(b.en, b.cok, Mathf.Pow(UnityEngine.Random.value, 1.7f)) : 1; Ses.Cal("makara"); } else if (t > 1.15f) { hal = Hal.Hazir; t = 0; Arayuz.KisaMesaj(G.Sec("Yemi yedi, teşekkür etmeden gitti.", "Bu sefer o seni denedi."), 2); } break;
                case Hal.Cek:
                    {
                        float as_ = Mathf.Max(0, Mathf.Sin(t * 2.3f) + Mathf.Sin(t * 1.1f + 2) * .6f - .25f) * b.guc; ger += (tut ? .3f + as_ * .75f : -.62f + as_ * .35f) * dt; if (tut) { yol += dt * (.2f - b.guc * .075f) * (as_ > .5f ? .55f : 1); if ((ucu -= dt) < 0) { ucu = .24f; Ses.Cal("makara", .5f + ger * .5f); } } else yol = Mathf.Max(0, yol - dt * .035f * b.guc);
                        kopT = ger >= 1 ? kopT + dt : 0; gevT = ger <= .02f ? gevT + dt : 0; ger = Mathf.Clamp01(ger); ip = ger > .8f ? "Bırak, misina kopacak!" : ger < .15f ? "Gevşedi, sar!" : Mathf.CeilToInt((1 - yol) * 12) + " metre kaldı"; cub = ("Misina", ger, ger > .8f ? Arayuz.KIR : ger > .55f ? Arayuz.SARI : Arayuz.YES); egik = .45f + ger * .35f + Mathf.Sin(t * 19) * .02f * as_; if (ger > .8f) Kamera.sars = Mathf.Max(Kamera.sars, .05f);
                        if (kopT > .3f) { hal = Hal.Hazir; t = 0; Ses.Cal("kotu", .6f); Arayuz.KisaMesaj(G.Sec("Misina koptu. Balık iğneyi küpe niyetine taktı.", "Koptu! Kaçan balık büyük olur, bu da büyüktü."), 2); } else if (gevT > 1.3f) { hal = Hal.Hazir; t = 0; Arayuz.KisaMesaj("İğneden kurtuldu, el salladı.", 2); } else if (yol >= 1) Tuttun();
                    } break;
                default: ip = "Kovada " + K.kova + " balık"; egik = 1.1f; if (t > 2.3f) { hal = Hal.Hazir; t = 0; av.Acik = false; } break;
            }
            if (!Aktif) return; yazi.b = tutulan > 0 ? "Balık tutma · Kovada " + K.kova : "Balık tutma"; yazi.a = ip; Gosterge.gorev = yazi; if (cub.HasValue) Gosterge.cubuk = cub; Ciz(dt, egik);
        }
        static void Tuttun()
        {
            hal = Hal.Goster; t = 0; int no = Array.FindIndex(TUR, q => q.ad == b.ad); av.Ag = avAg[no]; av.Acik = true; Ses.Cal("su", .8f, su); Oyuncu.Sicrat(X - 1.6f, Z, 9); bool ilk = !K.gorulen.Contains(b.ad); if (ilk) K.gorulen.Add(b.ad); K.toplam++; Kopru.Titret(40);
            if (b.tl <= 0) { cop++; Ses.Cal("kotu", .4f); Arayuz.Mesaj(b.ad, b.soz, Ikon.cop, 4.2f, null); if (ilk) G.Itibar(1, "Denizden " + b.ad.ToLowerInvariant()); if (K.gorulen.Contains("Sol tek terlik") && K.gorulen.Contains("Sağ tek terlik") && G.IsaretKoyduysa("cift-terlik")) { G.Para(75, "Terliğin sahibi çıktı"); G.Bildir("Çift tamamlandı", "Sol tek, sağ tekini buldu. Sahibi 75 TL yolladı, ayağı üşümüş.", Ikon.hediye); } return; }
            tutulan++; K.kova++; K.gunluk++; int tl = Mathf.Max(5, Mathf.RoundToInt(b.tl * kg * (K.gunluk > 14 ? .4f : 1))); K.tl += tl; bool rek = kg > K.rekor; if (rek) { K.rekor = kg; K.rekorAd = b.ad; } Ses.Cal(kg > 2 || rek && K.toplam > 3 ? "alkis" : "iyi", .8f); Arayuz.Mesaj(b.ad + " · " + kg.ToString("0.0").Replace('.', ',') + " kilo", rek && K.toplam > 1 ? "En büyük balığın bu. Anlatırken kollarını biraz daha aç." : ilk ? "Defterine yeni balık." : K.gunluk > 14 ? "Bugün çok tuttun, fiyatlar düştü." : "Kovaya girdi, " + G.Tl(tl) + " eder.", Ikon.balik, 3.4f, null); if (rek && kg > 3) Yaris.Konfeti(Oyuncu.Yer); Olay.Yay("balikTutuldu", b.ad);
        }
        static void Ciz(float dt, float egik)
        {
            float y0 = Oyuncu.y; ucA = Mathf.Lerp(ucA, egik, 1 - Mathf.Exp(-dt * 9)); var el = Oyuncu.n.t.TransformPoint(Insan.KemikNokta(Oyuncu.n.m, Insan.ONL, Insan.SAG_EL)); var q = Quaternion.Euler(-ucA * Mathf.Rad2Deg * .8f, -90 + (hal == Hal.Cek ? Mathf.Sin(t * 1.7f) * 9 : 0), 0); olta.t.SetPositionAndRotation(el, q); olta.Yaz(dt); uc = el + q * new Vector3(0, .02f, 2.5f); Vector3 s; bool suda = hal == Hal.Suda || hal == Hal.Vurdu || hal == Hal.Cek;
            if (hal == Hal.Ucar) { float k = Mathf.Clamp01((t - .25f) / .6f); s = Vector3.Lerp(uc, su, k) + Vector3.up * Mathf.Sin(k * Mathf.PI) * 1.6f; } else if (suda) { ucu = hal == Hal.Suda ? Mathf.MoveTowards(ucu, 0, dt * 3) : ucu; s = su + Vector3.up * (Mathf.Sin(G.t * 2.2f) * .03f - (hal == Hal.Vurdu ? .2f + Mathf.Sin(t * 24) * .05f : hal == Hal.Suda ? ucu * .07f : .1f)); if (hal == Hal.Cek) { s = Vector3.Lerp(su, new Vector3(X - 1.7f, DENIZ, Z), yol) + new Vector3(0, -.08f, Mathf.Sin(t * 3.1f) * .7f * b.guc * (1 - yol)); if ((kopukT -= dt) < 0) { kopukT = .16f; Oyuncu.Sicrat(s.x, s.z, 1); } } } else s = uc + Vector3.down * (hal == Hal.Goster ? .75f : .55f) + new Vector3(0, 0, Mathf.Sin(G.t * 2.4f) * .05f);
            saman.Acik = hal != Hal.Goster; saman.t.SetPositionAndRotation(s, Quaternion.Euler(suda ? Mathf.Sin(G.t * 1.9f) * 9 : 0, 0, suda ? Mathf.Sin(G.t * 1.4f) * 9 : 0)); saman.Yaz(dt); var d = s - uc; float u = Mathf.Max(.02f, d.magnitude); misina.t.SetPositionAndRotation(uc, Quaternion.LookRotation(d)); misina.t.localScale = new Vector3(1, 1, u); misina.Yaz(dt);
            if (hal == Hal.Goster) { float o = b.tl > 0 ? Mathf.Clamp(.55f + Mathf.Sqrt(kg) * .42f, .6f, 1.7f) : 1; av.t.localScale = Vector3.one * o; av.t.SetPositionAndRotation(s, Quaternion.Euler(0, G.t * 70, Mathf.Sin(G.t * 11) * (b.tl > 0 ? 13 : 3))); av.Yaz(dt); }
            bool dik = Arayuz.dikey; bool go = hal == Hal.Goster; Kamera.sabit = (new Vector3(X + (go ? -2.6f : 2.4f), y0 + (go ? 2.1f : 2.7f), Z - (dik ? 3.9f : 3.3f)), new Vector3(X - (go ? .9f : 3.6f), y0 + (go ? 1.75f : .25f), Z + (go ? .2f : .3f)), dik ? 66 : 50); Kamera.yaw = -Mathf.PI / 2;
        }
        static float ucA = .5f, kopukT;

        /// Tutulan şeyin modeli: ağzından asılı durur, aşağı doğru uzar.
        static Mesh AvAg(Tur q)
        {
            var y = new Yapi { kemik = 0 }; Rk r = q.renk; if (q.tl > 0)
            {
                bool yassi = q.ad == "Kalkan"; float en = yassi ? .2f : .062f, kal = yassi ? .045f : .036f; y.parlak = .5f; y.Kure(0, -.24f, 0, en, .22f, kal, r, new Ay { s = 12, t = 10, yum = true }); y.Kure(0, -.25f, -.006f, en * .8f, .2f, kal * 1.02f, 0xe6eaee, new Ay { s = 12, t = 9, yum = true }); y.Uc(new Vector3(0, -.42f, 0), new Vector3(-.1f, -.57f, 0), new Vector3(.1f, -.57f, 0), r * .8f); y.Uc(new Vector3(0, -.42f, 0), new Vector3(.1f, -.57f, 0), new Vector3(-.1f, -.57f, 0), r * .8f);
                for (int k = -1; k < 2; k += 2) { var a = new Vector3(k * en * .9f, -.2f, 0); var c = new Vector3(k * en * .8f, -.33f, 0); var d = new Vector3(k * (en + .055f), -.31f, 0); y.Uc(a, c, d, r * .75f); y.Uc(c, a, d, r * .75f); y.Kure(k * en * .4f, -.1f, kal * .8f, .013f, .013f, .008f, 0x15110f, new Ay { s = 6, t = 4 }); }
            }
            else if (q.ad.EndsWith("terlik")) { int s = q.ad[0] == 'S' && q.ad[1] == 'o' ? 1 : -1; y.Kutu(0, -.2f, 0, .11f, .3f, .03f, r, new Ay { ust = 0xf6f4ee }); y.Kutu(0, -.12f, .03f, .115f, .09f, .035f, s > 0 ? 0xf2b91f : 0xd8432f); }
            else if (q.ad[0] == 'Ş') { y.parlak = .8f; y.Silindir(0, -.26f, 0, .055f, .055f, .24f, 10, r); y.Silindir(0, -.1f, 0, .055f, .02f, .09f, 10, r); y.Silindir(0, -.03f, 0, .02f, .02f, .05f, 8, 0xa8713f); y.parlak = 0; y.Kutu(0, -.26f, .054f, .06f, .12f, .01f, 0xf3ead4); }
            else if (q.ad[0] == 'P') { y.Silindir(0, -.25f, 0, .16f, .17f, .2f, 14, r, new Ay { ust = 0x3a2a20 }); foreach (int k in new[] { 1, -1 }) y.Kutu(k * .2f, -.2f, 0, .07f, .025f, .06f, 0x2a2320); y.Kure(.05f, -.3f, .15f, .05f, .04f, .02f, 0x4f7f58, new Ay { s = 7, t = 5 }); }
            else { y.Kutu(0, -.45f, 0, .4f, .04f, .4f, r); y.Kutu(0, -.2f, -.19f, .4f, .46f, .03f, r * .9f); foreach (int k in new[] { 1, -1 }) foreach (int e in new[] { 1, -1 }) y.Kutu(k * .17f, -.66f, e * .17f, .04f, .4f, .04f, r * .8f); y.Kutu(0, -.2f, -.17f, .16f, .1f, .01f, 0xffe14a); }
            return y.Ag("Av", .6f);
        }
    }
}
