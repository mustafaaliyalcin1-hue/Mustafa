using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// l: kapıda duran öbür araçların · asil/deneme: deneme turunda kendi aracın burada bekler.
    [Serializable] public class KGaraj { public List<KMotor> l = new List<KMotor>(); public KMotor asil = new KMotor { var = false }; public bool deneme; }

    /// Bir araç çeşidinin künyesi: çarpanlar Emektar'a göredir. don: dönüş · teker: ön kaldırma · arazi: toprakta, kumda kayıpsızlık · ton: motor sesinin inceliği.
    public sealed class AracTip
    {
        public int id, fiyat, renk; public string ad, tur, soz, bin, ik; public float hiz = 1, ivme = 1, fren = 1, tut = 1, don = 1, teker = 1, arazi, ton = 1; public bool Araba => id == Arac.TOFAS;
    }

    /// Garaj ve "Doktordan Temiz" galerisi: motor çeşitleri, tek araba Tofaş, ücretsiz deneme turu, sahip olduklarını çağırma. Kullandığın araç her zaman G.k.motor'dur.
    public static class Garaj
    {
        public static readonly AracTip[] TIP = {
            new AracTip { id = Arac.EMEKTAR, ad = "Emektar", tur = "Mahalle motoru", ik = Ikon.motor, bin = "Motora bin", renk = 0xc8362b, soz = "Kadir'den taksitle. Eski ama seni tanıyor." },
            new AracTip { id = Arac.MOBILET, ad = "Pat Pat", tur = "Mobilet", ik = Ikon.sepet, bin = "Mobilete bin", fiyat = 400, renk = 0x2f8f7a, hiz = .74f, ivme = .74f, fren = .85f, tut = .97f, don = 1.14f, teker = .85f, ton = 1.45f, soz = "Sepetindeki ekmek fiyata dâhil. Yokuşta sen ona yardım edersin." },
            new AracTip { id = Arac.SKUTER, ad = "Vızvız", tur = "Skuter", ik = Ikon.simsek, bin = "Skutere bin", fiyat = 900, renk = 0xe2a52c, hiz = .92f, ivme = 1.08f, tut = 1.05f, don = 1.22f, teker = .85f, ton = 1.25f, soz = "Arı gibi vızıldar, bal yapmaz. Dar sokakta kimse yetişemez." },
            new AracTip { id = Arac.CROSS, ad = "Keçi", tur = "Kros motoru", ik = Ikon.dag, bin = "Krosa bin", fiyat = 1600, renk = 0x2f9a48, hiz = .98f, ivme = 1.25f, fren = .95f, tut = .97f, don = 1.1f, teker = 1.18f, arazi = .8f, ton = 1.14f, soz = "Kum, çim, toprak ayırmaz. Çamurluğu havada, burnu daha da havada." },
            new AracTip { id = Arac.CHOPPER, ad = "Ağır Abi", tur = "Çopır", ik = Ikon.alev, bin = "Çopıra bin", fiyat = 2200, renk = 0x7a1f2a, hiz = 1.08f, ivme = 1.02f, fren = .92f, tut = 1.05f, don = .8f, teker = .8f, ton = .68f, soz = "Yavaş döner, geç cevap verir. Ama geçerken herkes çayını masaya bırakır." },
            new AracTip { id = Arac.YARIS, ad = "Ok", tur = "Yarış motoru", ik = Ikon.hiz, bin = "Yarış motoruna bin", fiyat = 3200, renk = 0x2b55c8, hiz = 1.24f, ivme = 1.3f, fren = 1.2f, tut = 1.12f, don = .96f, teker = 1.05f, ton = 1.1f, soz = "Selam vermeye kalmadan öbür mahalledesin. Selamı dönüşte verirsin." },
            new AracTip { id = Arac.TOFAS, ad = "Tofaş", tur = "Araba", ik = Ikon.araba, bin = "Tofaş'a bin", fiyat = 3500, renk = 0xe9e7df, hiz = 1.14f, ivme = .84f, fren = .92f, tut = 1.05f, ton = .78f, soz = "Mahallenin tek Tofaş'ı. Arkadaki köpek ne desen kafa sallar." } };
        static KGaraj K => G.k.garaj; public static bool Deneme => K.deneme; public static AracTip T => TIP[Mathf.Clamp(G.k.motor.tip, 0, TIP.Length - 1)];
        /// Sahip olunan aracın kaydı (kullanılan ya da kapıda duran); yoksa null.
        public static KMotor Bul(int tip) { var b = K.deneme ? K.asil : G.k.motor; if (b.var && b.tip == tip) return b; foreach (var q in K.l) if (q.tip == tip) return q; return null; }
        public static bool Sahip(int tip) => Bul(tip) != null; public static int Say { get { int n = 0; for (int i = 0; i < TIP.Length; i++) if (Sahip(i)) n++; return n; } }

        // ---- Araç değiştirme
        /// Şu an araç değiştirilemiyorsa kısa nedeni.
        public static string Engel(int tip) => K.deneme ? "Önce deneme turunu bitir." : G.isAdi != null ? "Önce işini bitir." : Kavga.aktif ? "Kavganın ortasındasın." : G.k.zabita.yildiz >= 1 ? "Zabıta peşinde, sonra." : G.icerde ? "Dışarı çık, öyle iste." : Oyuncu.sirt != null || Oyuncu.mod == Mod.Dusme ? "Şimdi olmaz." : Oyuncu.mod == Mod.Motor && (Mathf.Abs(Motor.hiz) > 5 || Motor.havada || Motor.YolcuVar) ? "Önce dur ve in." : tip == Arac.EMEKTAR && G.k.borc.cekildi ? "Kadir'de, zincirli." : null;
        static void Tak(KMotor yeni) { var e = G.k.motor; e.x = Motor.x; e.z = Motor.z; e.yon = Motor.yon; K.l.Remove(yeni); if (!K.l.Contains(e)) K.l.Add(e); G.k.motor = yeni; yeni.var = true; Motor.Yenile(); }
        /// Kapıda duran aracı yanına getirtir.
        public static bool Getirt(int tip)
        {
            var m = Bul(tip); if (m == null) return false; string en = Engel(tip); if (en != null) { Arayuz.KisaMesaj(en); return false; } if (Oyuncu.mod == Mod.Motor && !Oyuncu.In(true)) return false; if (m != G.k.motor) Tak(m); var p = YanYer(out float a); Motor.Getir(p.x, p.y, a); Ses.Cal("motorAc"); Olay.Yay("aracDegisti", tip); G.Kaydet();
            Arayuz.KisaMesaj(tip == Arac.TOFAS ? "Necmi'nin çırağı getirdi. Koltuğu kendine göre ayarlamış." : G.Sec("Necmi'nin çırağı getirdi. Dönüşte yürüyecek.", "Kapına çekildi. Anahtar üstünde, çırak yolda.")); return true;
        }
        /// Oyuncunun çevresinde aracın sığacağı boş yer; yol doğrultusunda durur.
        static Vector2 YanYer(out float a)
        {
            Harita.YakinKenar(Oyuncu.x, Oyuncu.z, out var k); float dx = k.x - Oyuncu.x, dz = k.y - Oyuncu.z; bool yatay = Mathf.Abs(dx) + Mathf.Abs(dz) > .4f ? Mathf.Abs(dz) > Mathf.Abs(dx) : Harita.YolUzak(Oyuncu.x + 4, Oyuncu.z) < 1; a = yatay ? Mathf.PI / 2 : 0; bool ar = Motor.Araba; float s = Mathf.Sin(a), c = Mathf.Cos(a), r = ar ? .95f : .7f, ilk = Mathf.Atan2(dx, dz);
            for (float u = ar ? 2.1f : 1.7f; u < 13; u += .9f) for (int i = 0; i < 12; i++)
                {
                    float w = ilk + (i % 2 == 0 ? 1 : -1) * ((i + 1) / 2) * .5236f, x = Oyuncu.x + Mathf.Sin(w) * u, z = Oyuncu.z + Mathf.Cos(w) * u, h = Harita.Zemin(x, z); if (Mathf.Abs(h - Oyuncu.y) > .7f || h < Harita.DENIZ + .5f || Trafik.EnYakin(x, z, 3.6f) != null || Harita.Isin(new Vector3(Oyuncu.x, Oyuncu.y + 1, Oyuncu.z), new Vector3(x, h + 1, z)) < .99f) continue;
                    bool bos = true; for (int j = -1; j <= 1 && bos; j++) { float q = (ar ? 1.3f : .6f) * j, px = x + s * q, pz = z + c * q, ox = px, oz = pz; Harita.Carp(ref px, ref pz, r, h + .3f); bos = Harita.Hip(px - ox, pz - oz) < .02f; } if (bos) return new Vector2(x, z);
                }
            return new Vector2(Oyuncu.x + s * 2, Oyuncu.z + c * 2);
        }
        /// Kadir'in motoru, o an hangi araçta olursan ol (çekici ve zincir sahneleri).
        public static Mesh KadirinAgi() { var q = Bul(Arac.EMEKTAR) ?? new KMotor(); return Arac.MotorAg(q.renk, Motor.ModAl(q)); }

        // ---- Deneme turu
        const float SURE = 90; static float sn; static bool don, uyar; static int denTip; static GorevYazi yazi; static int yaziSn = -1;
        static void DenemeBasla(int tip, int renk)
        {
            Kapat(); var e = G.k.motor; e.x = Motor.x; e.z = Motor.z; e.yon = Motor.yon; K.asil = e; K.deneme = true; sn = SURE; don = uyar = false; denTip = tip; yaziSn = -1; G.k.motor = new KMotor { var = true, tip = tip, renk = renk }; Motor.Yenile(); Motor.Getir(DX, 6.2f, Mathf.PI / 2); Oyuncu.Isinla(DX, 7.6f, Mathf.PI / 2); Oyuncu.Bin(); Kamera.yaw = Mathf.PI / 2; Kamera.Isinla();
            Arayuz.KisaMesaj(TIP[tip].ad + " senin. " + (int)SURE + " saniyeliğine.", 2);
        }
        static void DenemeBitir() { if (!K.deneme) return; K.deneme = false; if (K.asil.tip >= 0 && K.asil.var) G.k.motor = K.asil; K.asil = new KMotor { var = false }; Motor.Yenile(); Motor.Getir(G.k.motor.x, G.k.motor.z, G.k.motor.yon); }
        /// Çekici gelirse, bayılınca: anahtar hemen geri gider.
        public static void DenemeKes() { if (!K.deneme) return; if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true); DenemeBitir(); }
        static IEnumerator Donus()
        {
            don = true; G.kilit = true; yield return Arayuz.Perde("Deneme turu bitti", "Necmi anahtarı aldı, gülümsemeni sana bıraktı.", 1.3f, () => { DenemeKes(); Oyuncu.Isinla(NX + 1.5f, NZ + 1.6f, -2.3f); }); G.kilit = false; don = false; int tip = denTip; yield return Kisiler.Sahne(N, Ekran(tip));
        }
        static void DenemeAdim(float dt)
        {
            if (!K.deneme) return; bool say = G.isAdi == null && G.OyuncuOzgur && !G.icerde && !don; if (say) sn -= dt; int q = Mathf.Max(0, Mathf.CeilToInt(sn)); if (q != yaziSn) { yaziSn = q; yazi = new GorevYazi { b = "Deneme turu: " + T.ad, a = "Anahtar " + q + " saniye daha sende" }; if (q == 10 && !uyar) { uyar = true; Ses.Cal("tik"); } }
            if (G.isAdi == null) Gosterge.gorev = yazi; if (sn <= 0 && say && Oyuncu.mod != Mod.Dusme && !Motor.havada && G.k.zabita.yildiz < 1 && !Kavga.aktif && Oyuncu.sirt == null) Oyun.Baslat(Donus());
        }

        // ---- Galeri: Ekrem'in yanındaki arsa
        public const float NX = 163.4f, NZ = 4.5f, DX = 168.6f, DZ = 5.1f; static Kisi N => Kisiler.Al("necmi"); static Nesne vit, tof; static Engel[] tofE; static Sergi s; const float TX = 169.6f, TZ = .3f; static int sT, sR; static bool aldi; static float en_, boy_;
        static readonly int[] RENK = { 0xc8362b, 0x1f6f86, 0x26262b, 0x5a3f86 }; static int Renk(int tip, int i) => i == 0 ? TIP[tip].renk : RENK[i - 1];
        static readonly string[] SELAM = { "Hoş geldin! Hepsi doktordan. Doktor gözlüksüzdü ama doktordu.", "Gel, bakması bedava. Dokunması da. Kokusunu sayıyorum.", "Bunların hepsi tek elden. Çok elli bir abiydi ama tekti.", "Boyasız, değişensiz, pişmanlıksız. Son ikisi sana bağlı." };
        static readonly string[] LAF = {
            "Bir müşteri “bu kaç yapar?” dedi. “Bir tane yapar” dedim, “ikincisi için ayrı ödersin.”", "Tofaş'ı satmaya kıyamıyorum. Her gün satıyorum, her gün kıyamıyorum.", "Kilometresi düşük. Çünkü sayaç da benim gibi, belli bir yerden sonra saymayı bıraktı.", "Pazarlık olur mu? Olur. Sen fiyatı söylersin, ben gülerim, benim dediğim olur.",
            "Doktordan temiz diyorum, inanmıyorlar. Doktor burada oturuyordu, motoru sattı, yürüyerek gitti.", "Ekrem'in sesi buraya geliyor. Ben “ucuz” diyorum, müşteri “uçuş” anlıyor.", "Şu Ok'u alan çocuk üç saniyede sokağın sonundaydı. Parayı vermeyi unuttu, hatırlattım." };
        public static void Kur()
        {
            var k = N; tof = new Nesne("SatilikTofas", Arac.MotorAg(TIP[Arac.TOFAS].renk, new MotorMod { tip = Arac.TOFAS })); float th = Harita.Zemin(TX, TZ); tof.Koy(TX, th + .05f, TZ, .22f); tofE = new Engel[3]; for (int i = 0; i < 3; i++) tofE[i] = Harita.DaireEkle(TX + .22f * (i - 1) * 1.2f, TZ + (i - 1) * 1.2f, .86f, th + 1.4f);
            k.etiket = () => G.isAdi != null ? null : K.deneme ? "Necmi'ye anahtarı ver" : "Necmi'nin galerisine bak"; k.konus = Konus; k.laflar = new[] { "Doktordan temiz! Doktor da temizdi!", "Gel gel, tekme atma, lastiği üzülür.", "Bakmak bedava, bakıp gitmek ayıp.", "Tofaş'ın camını sildim, içi göründü.", "Takas olur. Dertle takas olmaz." };
            Olay.Dinle("oyunBasladi", () => { s = null; don = false; if (vit != null) vit.Acik = false; if (K.deneme) DenemeBitir(); for (int i = K.l.Count - 1; i >= 0; i--) if (K.l[i].tip == G.k.motor.tip) K.l.RemoveAt(i); haberT = 25; }); Olay.Dinle("bayildi", () => { Kapat(); DenemeKes(); }); Olay.Dinle("cekildi", Kapat); TestKur();
        }
        static void Kapat() => s?.p.Kapat();
        static IEnumerator Konus()
        {
            if (K.deneme) { sn = 0; int t = denTip; DenemeKes(); yield return Konusma.Konus(N, "Anahtar geldi, araç da geldi. Bugün şanslıyım.", "Bir daha bakayım", "Kolay gelsin"); if (Konusma.secim == 0) yield return Ekran(t); yield break; }
            string soz; if (!G.Isaret("necmi")) { G.IsaretKoy("necmi"); G.IsaretKoy("tanis-necmi"); yield return Konusma.Konus(N, new[] { "Ben Galerici Necmi. Beş çeşit motorum, bir tane Tofaş'ım var. Tofaş bir tane, çünkü ikincisi kıskanıyor.", "Beğendiğini al götür. Alamıyorsan da dene, deneme turu benden." }); soz = "Hangisinin önünde durursan onun kokusu daha güzel gelir."; } else soz = G.Sec(SELAM);
            while (true) { yield return Konusma.Konus(N, soz, "Araçlara bakalım", "Anlat bakalım abi", "Kolay gelsin"); if (Konusma.secim == 0) { yield return Ekran(-1); yield break; } if (Konusma.secim == 1) soz = G.Sec(LAF); else yield break; }
        }
        static IEnumerator Ekran(int ilk)
        {
            Ac(ilk); while (s != null) yield return null; Kisiler.sahneKam = true; if (K.deneme) yield break; Konusma.Balon(N, aldi ? G.Sec("Hayırlı olsun! Geri getirme, küserim.", "Güle güle sür. Ağlama, ben ağlıyorum yeter.") : G.Sec("Düşün taşın. Taşınma işini de yaparım, araç var.", "Bakan çok, alan yok. Ben de bakıyorum zaten."), 3);
        }
        static void Ac(int ilk)
        {
            if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true); aldi = false; if (Harita.Hip(Motor.x - DX, Motor.z - DZ) < 5) Motor.Getir(160.2f, 6.2f, Mathf.PI / 2); Oyuncu.Isinla(NX + 1.5f, NZ + .7f, Mathf.PI / 2); Oyuncu.hedefYon = Mathf.PI / 2; Kisiler.sahneKam = false; if (vit == null) vit = new Nesne("Vitrin", null); vit.Acik = true;
            var l = new Sergi.Sekme[6]; for (int i = 0; i < 6; i++) { int t = i + 1; l[i] = new Sergi.Sekme { ikon = TIP[t].ik, ad = TIP[t].ad, cok = 1, dolu = () => Sahip(t) ? 1 : 0 }; } sT = 0; en_ = 0; s = new Sergi("DOKTORDAN TEMİZ", l, Ciz, i => Sec(i + 1, 0), () => Sec(sT, (sR + 1) % 5), Al, () => { s = null; vit.Acik = false; Oyuncu.hedefYon = null; }) { aci = -2.4f }; s.Kur(); int b = ilk > 0 ? ilk : 6; if (ilk <= 0) for (int t = 1; t < 7; t++) if (!Sahip(t)) { b = t; break; } s.Sec(b - 1);
        }
        static void Sec(int tip, int renk)
        {
            if (s == null) return; bool yeni = tip != sT; sT = tip; sR = renk; s.secili = tip - 1; var m = Bul(tip); var e = vit.Ag; vit.Ag = m != null ? Arac.MotorAg(m.renk, Motor.ModAl(m)) : Arac.MotorAg(Renk(tip, renk), new MotorMod { tip = tip }); if (e != null) UnityEngine.Object.Destroy(e); vit.parla = .1f; if (yeni) s.Don(tip == Arac.TOFAS ? -.8f : -1.05f); s.Yenile();
        }
        static void Ciz()
        {
            if (sT == 0) return; var t = TIP[sT]; var m = Bul(sT); bool kis = Arayuz.kisa; var o = Motor.Ozellik(m?.hiz ?? 0, m?.fren ?? 0, m?.lastik ?? 0, sT); s.Ust(t.ad + ", " + t.tur.ToLowerInvariant(), m != null ? "senin" : G.Tl(t.fiyat), m != null ? Arayuz.YES : Arayuz.MUR); s.Soz(t.soz);
            s.Cubuk("Son sürat", Mathf.RoundToInt(o.vmax * 3.6f) + " km/sa", null, o.vmax / 33, 0); s.Cubuk("Kalkış, 0'dan 50'ye", G.Ondalik(13.9f / o.ivme) + " sn", null, o.ivme / 14.5f, 0); if (!kis && !Arayuz.dikey) s.Cubuk("Dar sokakta dönüş", t.don > 1.1f ? "kıvrak" : t.don < .9f ? "ağır" : "normal", null, t.don / 1.35f, 0);
            if (m == null) s.Hucreler(5, 5, kis ? 34 : 44, i => new Sergi.Hucre { renk = Renk(sT, i), secili = i == sR }, i => Sec(sT, i));
            if (m != null) { bool alt = m == G.k.motor; s.Alt(alt ? "Kapının önünde" : "Bunu getir", null, !alt && Engel(sT) == null, Al); return; } int ek = t.fiyat - G.k.para; bool gec = Borc.Gecikti; s.AltIki("Dene", !K.deneme && Engel(-1) == null, () => DenemeBasla(sT, Renk(sT, sR)), gec ? "Önce taksit" : ek > 0 ? G.Tl(ek) + " eksik" : "Satın al", !gec && ek <= 0, Al);
        }
        static void Al()
        {
            if (s == null || sT == 0) return; var t = TIP[sT]; var m = Bul(sT); if (m != null) { if (m == G.k.motor || Engel(sT) != null) { s.Salla(); return; } int tip = sT; Kapat(); Tak(m); Motor.Getir(DX, 6.2f, Mathf.PI / 2); Ses.Cal("motorAc"); Olay.Yay("aracDegisti", tip); G.Kaydet(); return; }
            if (G.k.para < t.fiyat || Borc.Gecikti) { s.Salla(); return; } G.Para(-t.fiyat, t.ad + ", " + t.tur.ToLowerInvariant()); aldi = true; m = new KMotor { var = true, tip = sT, renk = Renk(sT, sR) }; Kapat(); Tak(m); Motor.Getir(DX, 6.2f, Mathf.PI / 2); G.Itibar(sT == Arac.TOFAS ? 40 : 15, t.ad + " alındı"); Ses.Cal(sT == Arac.TOFAS ? "unvan" : "iyi"); G.Bildir(t.ad + " artık senin", "Öbürleri galeride bekler. Telefondaki Garaj'dan istediğini çağır.", t.ik); Olay.Yay("aracAlindi", sT); Olay.Yay("aracDegisti", sT); G.Kaydet();
        }
        /// Galerideki Tofaş tektir: satılınca ya da denemeye çıkınca yeri boş kalır.
        static void TofAdim(float dt)
        {
            bool var = !Sahip(Arac.TOFAS) && !(K.deneme && denTip == Arac.TOFAS) && !(s != null && sT == Arac.TOFAS); foreach (var e in tofE) e.ust = var ? tof.Yer.y + 1.4f : -999; tof.Acik = var && !G.icerde && G.Uzak(TX, TZ) < 130; if (!tof.Acik) return; Motor.DurKemik(tof, Arac.TOFAS); tof.Yaz(dt);
        }
        static float haberT = 25;
        public static void Adim(float dt)
        {
            DenemeAdim(dt); TofAdim(dt); if (G.basladi && !G.Isaret("galeri-haber") && !Test.betik && G.OyuncuOzgur && G.isAdi == null && !Rehber.Suruyor && (haberT -= dt) <= 0) { G.IsaretKoy("galeri-haber"); G.Bildir("Sanayide yeni galeri", "Necmi beş çeşit motor ve mahallenin tek Tofaş'ını getirmiş. Deneme turu bedava, Ekrem Usta'nın yanında.", Ikon.araba); }
            if (s == null) return; s.Adim(dt); if (s == null) return; var t = TIP[sT]; bool ar = t.Araba, d = Arayuz.dikey; float h = Harita.Zemin(DX, DZ), k = 1 - Mathf.Exp(-dt * 5), en = ar ? 4.9f : 2.6f, boy = ar ? 2.1f : 1.5f; if (en_ == 0) { en_ = en; boy_ = boy; } en_ = Mathf.Lerp(en_, en, k); boy_ = Mathf.Lerp(boy_, boy, k);
            vit.Koy(DX, h, DZ, s.aci); Motor.DurKemik(vit, sT); vit.Yaz(dt); Sergi.Kadraj(new Vector3(DX, h + (ar ? .72f : .62f), DZ), en_, boy_, Mathf.Sin(G.t * .33f) * .12f, d ? .45f : .2f, 9, d ? 66 : 48, s.SagPay, s.AltPay);
        }

        // ---- Deneme: garaj ac [tip] · sec tip renk · al · dene · kapat · ver tip · getir tip · bitir
        static void TestKur()
        {
            Test.Deger("tip", () => G.k.motor.tip); Test.Deger("garaj", () => Say); Test.Deger("galeri", () => s != null ? sT : 0); Test.Deger("deneme", () => K.deneme ? 1 : 0); Test.Deger("araba", () => Motor.Araba ? 1 : 0);
            Test.Ekle("garaj", a => { int t = a.Length > 2 ? int.Parse(a[2]) : 0; switch (a[1]) { case "ac": Oyun.Baslat(Kisiler.Sahne(N, Ekran(t))); break; case "sec": Sec(t, a.Length > 3 ? int.Parse(a[3]) : 0); break; case "al": Al(); break; case "dene": DenemeBasla(sT, Renk(sT, sR)); break; case "kapat": Kapat(); break; case "ver": { var m = Bul(t); if (m == null) { m = new KMotor { var = true, tip = t, renk = a.Length > 3 ? Convert.ToInt32(a[3], 16) : TIP[t].renk }; } if (m != G.k.motor) Tak(m); break; } case "getir": Getirt(t); break; case "bitir": sn = 0; break; } });
        }
    }
}
