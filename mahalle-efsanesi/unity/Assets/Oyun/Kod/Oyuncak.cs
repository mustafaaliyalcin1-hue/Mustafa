using System;
using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// gun, gunluk: o gün kaç kez oynandı · toplam: bitirilen · rekor: en iyi · sayi: biriken (misket, simit, teneke…)
    [Serializable] public class KOyn { public string id; public int gun = -1, gunluk, toplam, rekor, sayi; }
    [Serializable] public class KYazi { public int no, soz, renk; }
    [Serializable] public class KEglence
    {
        public List<KOyn> oyn = new List<KOyn>(); public List<int> kapak = new List<int>(); public List<string> rozet = new List<string>(), foto = new List<string>(); public List<KYazi> duvar = new List<KYazi>();
        public int falGun = -1, kismetGun = -1, isGun = -1, isTam, hareketGun = -1, hareket; public int[] isNo = new int[0], isBas = new int[0]; public bool[] isBitti = new bool[0];
        public KOyn Al(string id) { for (int i = 0; i < oyn.Count; i++) if (oyn[i].id == id) return oyn[i]; var q = new KOyn { id = id }; oyn.Add(q); return q; }
    }

    /// Küçük oyunların ortak iskeleti: başlama noktası, ücret, iş kaydı, sabit duruş, kamera, güç çubuğu, ödül. Yeni oyun: alanları kurucuda doldur, Basladi/Oyna/Kapandi yaz, Eglence.L'ye ekle.
    public abstract class Oyuncak
    {
        public string id, ad, alt, ikon, basla, dugme = "Bas", dugmeIkon, yarim = "Yarıda bıraktın.";   // basla: noktadaki düğme yazısı (null: noktası yok) · yarim: motora binince ya da düşünce
        public float x, z, r = 2.1f, yon; public int ucret; public bool gezer, motorlu; public char duzen = 'h';   // gezer: serbest yürür · motorlu: araçta da sürer · duzen: telefondaki düğmeler (h büyük düğme, v düğme + koş, y normal)
        public static Oyuncak suren; public static bool oto; public static bool Sabit => suren != null && !suren.gezer;
        public bool Aktif => suren == this; public KOyn Q => G.k.eglence.Al(id);
        protected float t, guc, gucF; bool basili; int yatay; GorevYazi yazi; string basYazi;

        public virtual void Kur() { }
        /// Her karede, oyun sürmese de: modeller ve uzaklık.
        public virtual void Dunya(float dt) { }
        public virtual bool Hazir => true;
        protected virtual void Basladi() { }
        protected abstract void Oyna(float dt);
        protected virtual void Kapandi() { }
        /// Telefondaki satırın alt yazısı.
        public virtual string Durum { get { var q = Q; return q.rekor > 0 ? alt + " Rekor: " + q.rekor + "." : alt; } }

        internal void Bagla()
        {
            Kur(); if (basla != null) { basYazi = ucret > 0 ? basla + " · " + ucret + " TL" : basla; Kisiler.NoktaEkle(new Nokta { x = x, z = z, r = r, yazi = () => Aktif ? "Bırak" : Olur ? basYazi : null, fn = () => { if (Aktif) Isler.Iptal(yarim); else Basla(); } }); }
            Test.Ekle(id, a => { if (a.Length > 1 && a[1] == "birak") Isler.Iptal(null); else { if (!Aktif) Basla(); oto = a.Length > 1 && a[1] == "oto"; } }); Test.Deger(id, () => Aktif ? 1 : 0); Test.Deger(id + "top", () => Q.toplam); Test.Deger(id + "rekor", () => Q.rekor); Test.Deger(id + "sayi", () => Q.sayi);
        }
        public bool Olur => suren == null && G.isAdi == null && !Kavga.aktif && Zabita.Yildiz < 1 && Oyuncu.sirt == null && !Lunapark.Bindi && Hazir;
        public void Basla()
        {
            if (suren != null || G.isAdi != null) return; if (G.k.para < ucret) { Arayuz.KisaMesaj(ucret + " TL lazım. Cebin aynı fikirde değil.", 2); Ses.Cal("kotu", .5f); return; }
            if (!Isler.Baslat(id)) return; if (ucret > 0) G.Para(-ucret, ad); if (Oyuncu.mod == Mod.Motor && !motorlu) Oyuncu.In(true); Silah.Kaldir(); Hareket_.Birak(); suren = this; t = guc = gucF = 0; basili = false; yatay = 0; if (!gezer) Oyuncu.Isinla(x, z, yon); Basladi();
        }
        internal void Yurut(float dt)
        {
            if (Oyuncu.mod == Mod.Dusme && !motorlu || Oyuncu.mod == Mod.Motor && !motorlu || G.icerde) { Isler.Iptal(yarim); return; }
            t += dt; if (!gezer) { Oyuncu.x = x; Oyuncu.z = z; Oyuncu.vx = Oyuncu.vz = 0; Oyuncu.hedefYon = yon; } Oyna(dt);
        }
        internal void Kapat() { if (!Aktif) return; suren = null; oto = false; Kapandi(); Oyuncu.ozel = null; Oyuncu.ozelAyar = default; Oyuncu.hedefYon = null; if (Kamera.sabit != null) { Kamera.sabit = null; Kamera.yaw = yon; Kamera.egim = .2f; Kamera.Isinla(); } }

        // ---- Oyunların kullandığı araçlar
        protected void Yaz(string b, string a = null) { yazi.b = b; yazi.a = a; Gosterge.gorev = yazi; }
        protected static void Cubuk(string ad, float o, Color32 renk) => Gosterge.cubuk = (ad, Mathf.Clamp01(o), renk);
        protected static void Kam(Vector3 yer, Vector3 bak, float fov, float dikFov) => Kamera.sabit = (yer, bak, Arayuz.dikey ? dikFov : fov);
        protected static bool Bas() => Girdi.Bas(Tus.Tokat) | Girdi.Bas(Tus.Zipla);
        protected static string Tusu => Girdi.mobil ? suren.dugme + " düğmesi" : Girdi.TusAd(Tus.Tokat);
        /// Sol ya da sağ yön yeni basıldıysa −1 ya da 1.
        protected int Yatay() { int n = Girdi.yon.x > .5f ? 1 : Girdi.yon.x < -.5f ? -1 : Mathf.Abs(Girdi.yon.x) < .25f ? 0 : yatay; if (n == yatay) return 0; yatay = n; return n; }
        /// Basılı tuttukça güç dolar ve boşalır; bırakıldığı karede true. sn: dolma süresi · hedef: denemede bırakılacak güç.
        protected bool Gucle(float dt, float sn, float hedef)
        {
            bool tut = oto ? gucF < hedef : Girdi.ates; if (tut) { if (!basili) { basili = true; gucF = 0; } gucF += dt / sn; guc = Mathf.PingPong(gucF, 1); return false; }
            if (!basili) { guc = 0; return false; } basili = false; gucF = 0; return true;
        }
        /// Ödülü verir ve kapatır. Aynı oyun günde beşten fazla oynanınca para ve itibar azalır.
        protected void Bitir(int para, int itibar, string baslik, string metin, bool iyi = true)
        {
            var q = Q; if (q.gun != G.k.gun) { q.gun = G.k.gun; q.gunluk = 0; } q.gunluk++; q.toplam++; if (q.gunluk > 5) { para = para * 2 / 5; itibar /= 2; } para = Fal.Kat(para);
            Isler.Bitir(id, para); Kapat(); if (para > 0) G.Para(para, ad); if (itibar > 0) G.Itibar(itibar, ad); Ses.Cal(iyi ? "alkis" : "kotu", .8f); Arayuz.Mesaj(baslik, metin, ikon, 5, iyi ? Arayuz.YES : (Color32?)null); Olay.Yay("eglence", id); G.Kaydet();
        }
        /// Yeni rekorsa kaydeder.
        protected bool Rekor(int n) { var q = Q; if (n <= q.rekor) return false; q.rekor = n; return true; }
        protected static Vector3 Yer(float px, float pz, float h = 0) => new Vector3(px, Zemin(px, pz) + h, pz);
        protected static bool Gor(float px, float pz, float u) => !G.icerde && G.Uzak(px, pz) < u;
        protected static readonly int[] IKI = { 1, -1 };
        /// Yere yatık ince halka.
        protected static void Cember(Yapi y, float r, float en, float h, Rk c) { for (int i = 0; i < 28; i++) { float a = i * TAU / 28, b = (i + 1) * TAU / 28; Vector3 P(float q, float u) => new Vector3(Mathf.Sin(q) * u, h, Mathf.Cos(q) * u); y.Dort(P(a, r + en), P(b, r + en), P(b, r), P(a, r), c); } }
    }

    /// Yirmi yeniliğin listesi, telefondaki "Eğlence" sayfası ve ortak döngüsü.
    public static class Eglence
    {
        public static readonly Oyuncak[] L = { new Misket(), new Ucurtma(), new TopSektir(), new TasSektir(), new Zil(), new Simit(), new Boyaci(), new Yikama(), new Hurda(), new Teneke(), new GucKulesi(), new Karpuz(), new Dondurma() };
        static float haberT;

        /// Yerinde duran modeller ve tabelalar; mahalle kurulurken çağrılır.
        public static void Dunya() { Panayir.Dunya(); Duvar.Dunya(); }
        public static void Kur()
        {
            foreach (var o in L) o.Bagla(); Fal.Kur(); Duvar.Kur(); Hareket_.Kur(); Foto.Kur(); Hava.Kur(); Kapak.Kur(); Rozet.Kur();
            Olay.Dinle("oyunBasladi", () => { haberT = 0; Oyuncak.suren?.Kapat(); }); Olay.Dinle("isIptalOldu", o => { if (Oyuncak.suren != null && Oyuncak.suren.id == o as string) Oyuncak.suren.Kapat(); });
        }
        public static void Adim(float dt)
        {
            if (Oyuncak.suren != null && G.isAdi != Oyuncak.suren.id) Oyuncak.suren.Kapat(); foreach (var o in L) o.Dunya(dt); Oyuncak.suren?.Yurut(dt); Fal.Adim(dt); Duvar.Adim(dt); Hareket_.Adim(dt); Foto.Adim(dt); Hava.Adim(dt); Kapak.Adim(dt); Rozet.Adim(dt); if (sonra != null) { var f = sonra; sonra = null; f(); }
            if (!G.test && haberT < 100 && G.OyuncuOzgur && (haberT += dt) >= 100 && !G.Isaret("yeni-yirmi")) { G.IsaretKoy("yeni-yirmi"); G.Bildir("Mahalleye yirmi yeni şey geldi", "Hepsi telefondaki Eğlence uygulamasında: misket, uçurtma, simit tablası, kahve falı ve gerisi.", Ikon.hediye); }
        }
        /// Telefon kapanınca yapılacak iş (pencere, fotoğraf modu).
        static Action sonra; static Satir S(string ikon, string ad, string alt, string dugme, Action fn, bool kapat = false) => new Satir { ikon = ikon, ad = ad, alt = alt, dugme = dugme, fn = kapat ? () => { sonra = fn; Telefon.Kapat(); } : fn };
        public static List<Satir> Mahalle()
        {
            int d = 0; float en = 1e9f; for (int i = 0; i < Duvar.YER.Length; i++) { bool var_ = G.k.eglence.duvar.Exists(q => q.no == i); float u = G.Uzak(Duvar.YER[i].x, Duvar.YER[i].z) + (var_ ? 1000 : 0); if (u < en) { en = u; d = i; } } var w = Duvar.YER[d]; string t = Girdi.TusAd(Tus.Hareket);
            return new List<Satir> { S(Ikon.kupa, "Kahve falı", Fal.Baktirdi ? "Bugünün falı bakıldı. Nermin yarın yine orada." : "Falcı Nermin, Tombik Kafe'nin önü. Çıkan o gün çıkar.", "Yol tarifi", () => Telefon.YolTarifi(Fal.X, Fal.Z + .9f, "Falcı Nermin")), S(Ikon.sprey, "Duvara yaz", Duvar.Yazili + "/" + Duvar.YER.Length + " serbest duvar yazıldı. En yakını: " + w.ad + ".", "Yol tarifi", () => Telefon.YolTarifi(w.x + Mathf.Sin(w.yon) * 1.6f, w.z + Mathf.Cos(w.yon) * 1.6f, w.ad)),
                S(Ikon.muzik, "Hareketler", "Dans, zeybek, alkış, şınav." + (t != "" ? " Kısayolu: " + t + "." : ""), "Aç", Hareket_.Ac, true), S(Ikon.foto, "Fotoğraf modu", Foto.Durum, "Aç", Foto.Ac, true), Hava.Satir(), new Satir { ikon = Ikon.gazoz, ad = "Gazoz kapakları", alt = Kapak.Durum } };
        }
        /// Telefondaki satır: sürüyorsa bırakma, değilse yol tarifi.
        public static Satir Satir(Oyuncak o) => o.Aktif ? new Satir { ikon = o.ikon, ad = o.ad, alt = "Şu an sürüyor.", dugme = "Bırak", fn = () => { Isler.Iptal(o.yarim); Telefon.Kapat(); } } : new Satir { ikon = o.ikon, ad = o.ad, alt = o.Durum, dugme = "Yol tarifi", fn = () => Telefon.YolTarifi(o.x, o.z, o.ad) };
    }
}
