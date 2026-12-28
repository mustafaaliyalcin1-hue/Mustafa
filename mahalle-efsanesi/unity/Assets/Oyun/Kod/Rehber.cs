using System;
using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// adim: sıradaki adım (0..7) · yapilan: sırasından önce yapılanlar (bit) · gercek: atlamadan yapılan sayısı · kapali: oyuncu kapattı.
    [Serializable] public class KRehber { public int adim, yapilan, gercek; public bool kapali; }

    /// Başlangıç rehberi (7 adım), bilinen yerler, boşta kalana hafif öneri.
    public static class Rehber
    {
        public static readonly Dictionary<string, (float x, float z, string ad)> yerler = new Dictionary<string, (float, float, string)> {
            { "kopek", (21.2f, 36.8f, "Parktaki köpek") }, { "bilek", (36, 37.6f, "Bilek masası") }, { "terzi", (-36.2f, 13.2f, "Terzi İğneci") }, { "balik", (27, 139.4f, "İskelede balık") }, { "ciftlik", (463, -59.4f, "Hasan Emmi'nin çiftliği") }, { "pullu", (449.4f, 6.6f, "Balıkçı Pullu") },
            { "silahci", (267.6f, 13.6f, "Silahçı Şakir") }, { "saha", (-95, 20.6f, "Halı saha") }, { "duran", (34.4f, 29, "Davulcu Duran") }, { "lunapark", (326.3f, 66, "Lunapark") }, { "rampa", (404, 6, "Rampa parkı") }, { "bakkal", (-23, 6, "Bakkal Hilmi") }, { "kafe", (12.8f, 6, "Tombik Kafe") }, { "durak", (7.4f, 20.3f, "Motor taksi durağı") }, { "cay", (-7.9f, 6, "Çay ocağı") }, { "cesme", (28, 38.8f, "Çeşme") }, { "kadir", (-47, 6, "Kumbara Kadir") }, { "defne", (26.6f, 6, "Defne") }, { "ekrem", (142.6f, 6.2f, "Egzozcu Ekrem") }, { "galeri", (Garaj.NX, 6.2f, "Oto galeri") }, { "atm", (Atm.YER[0].x, 6, "ATM") },
            { "selami", (41, 6, "Spotçu Selami") }, { "dursun", (-51, 14, "Kuşçu Dursun") }, { "fikret", (-38.6f, 6, "Berber") }, { "tarik", (207, 37, "Baykuşlar") }, { "riza", (-61, 120, "Kırmızı Kasklılar") }, { "ev", (-31, -102.6f, "Evin") }, { "zabita", (68, 14, "Zabıta") }, { "doner", (67, 6, "Dönerci Ramazan") }, { "manav", (95.6f, 6, "Manav Naim") }, { "midye", (90.4f, 119.6f, "Midyeci Kaptan") }, { "firin", (80.4f, 6, "Hamur Akşam Fırını") } };

        /// b: tek cümlelik iş · a/am: alt satır (klavye/dokunmatik) · yer: hedef (null: motor) · olay+veri: neyle biter · bit: bitince söylenen.
        sealed class Adm { public string b, a, am, yer, olay, veri, bit; }
        static readonly Adm[] L = {
            new Adm { b = "Motoruna bin", a = "Yanına git, F'ye bas", am = "Yanına git, Bin'e dokun", olay = "bindi", bit = "Motor senin, taksiti de senin." },
            new Adm { b = "Hilmi'nin raflarını diz", a = "İlk paran bakkalda bekliyor", yer = "bakkal", olay = "isBitti", veri = "raf", bit = "İlk maaş! Hilmi'nin eli cebine gitti, tarihî an." },
            new Adm { b = "Karnını doyur", a = "Tombik Kafe'de bir şeyler ye", yer = "kafe", olay = "yedi", bit = "Tok karnına dünya daha az eğri." },
            new Adm { b = "Çeşmeden su iç", a = "Parkın ortasında, bedava", yer = "cesme", olay = "icti", bit = "Mahallenin tek veresiyesiz suyu." },
            new Adm { b = "Hayri Usta'dan yolcu al", a = "Motor taksi durağı, parkın köşesi", yer = "durak", olay = "isBitti", veri = "taksi", bit = "Artık arkandan konuşan biri var: yolcu." },
            new Adm { b = "Emin'in çaylarını dağıt", a = "Tepsi çay ocağında", yer = "cay", olay = "isBitti", veri = "cay", bit = "Dökmediysen ustasın, döktüysen tecrübelisin." },
            new Adm { b = "Kumbara Kadir'e uğra", a = "Taksit gününü ağzından duy", yer = "kadir", olay = "ziyaret", veri = "kadir", bit = "Kadir gülümsedi. Ya da dişini gösterdi." } };
        /// Rehber sürüyor mu (bitmedi, kapatılmadı).
        public static bool Suruyor => !G.k.rehber.kapali && G.k.rehber.adim < L.Length;
        static bool hazir, koydum, vardi, sus; static float bosluk, bos, esik; static int oneri, oneriSay;

        public static void Kur()
        {
            Olay.Dinle("oyunBasladi", () => { hazir = koydum = vardi = sus = false; bosluk = bos = 0; esik = 90; yaziAdim = -1; });
            Olay.Dinle("bindi", () => Oldu("bindi", null)); Olay.Dinle("yedi", () => Oldu("yedi", null)); Olay.Dinle("icti", () => Oldu("icti", null)); Olay.Dinle("isBitti", o => Oldu("isBitti", o as string)); Olay.Dinle("ziyaret", o => Oldu("ziyaret", o as string)); Olay.Dinle("taksit", () => Oldu("ziyaret", "kadir"));
            Olay.Dinle("isBasladi", () => { koydum = vardi = sus = false; bos = 0; }); Olay.Dinle("para", () => bos = 0); Olay.Dinle("ziyaret", () => bos = 0);
            Telefon.meseleler.Add(() => !Suruyor ? null : new Satir { ikon = Ikon.bayrak, ad = "Başlangıç rehberi " + (G.k.rehber.adim + 1) + "/" + L.Length, alt = L[G.k.rehber.adim].b, dugme = "Adımı atla", fn = Atla });
            Telefon.meseleler.Add(() => !Suruyor ? null : new Satir { ad = "Rehber susun", alt = "Mahalleyi kendin keşfet", dugme = "Kapat", fn = Kapat });
            // Deneme: rehber atla|kapat|bastan · isyap raf 40 (işi başlatıp bitirir) · olayyay ziyaret kadir
            Test.Ekle("rehber", a => { if (a[1] == "atla") Atla(); else if (a[1] == "kapat") Kapat(); else Bastan(); }); Test.Ekle("isyap", a => { int n = int.Parse(a[2]); if (Isler.Baslat(a[1])) { G.Para(n, "Deneme işi"); Isler.Bitir(a[1], n); } }); Test.Ekle("isbas", a => Isler.Baslat(a[1])); Test.Ekle("olayyay", a => Olay.Yay(a[1], a.Length > 2 ? a[2] : null));
            Test.Deger("rehber", () => G.k.rehber.adim); Test.Deger("rehberyazi", () => Yazi() != null ? 1 : 0); Test.Deger("rehberhedef", () => Hedef.var && Hedef.rehber ? 1 : 0); Test.Deger("oneri", () => oneriSay);
        }
        /// Yolu gösterir; iş sürüyorsa göstermez, uyarır.
        public static void Git(string id) { if (G.isAdi != null) { Arayuz.KisaMesaj("Önce elindeki işi bitir."); return; } var y = yerler[id]; Hedef.Koy(y.x, y.z, y.ad, true); }
        /// Sıradaki adımı yapılmış sayar.
        public static void Atla() { if (!Suruyor) return; G.k.rehber.yapilan |= 1 << G.k.rehber.adim; Ilerle(); }
        public static void Kapat() { G.k.rehber.kapali = true; if (Hedef.var && Hedef.rehber) Hedef.Sil(); Arayuz.KisaMesaj("Rehber sustu. Mahalle konuşmaya devam ediyor."); }
        public static void Bastan() { G.k.rehber = new KRehber(); koydum = vardi = sus = false; }

        static void Oldu(string olay, string veri)
        {
            var r = G.k.rehber; if (!Suruyor) return; for (int i = r.adim; i < L.Length; i++)
            {
                var a = L[i]; if (a.olay != olay || (a.veri != null && a.veri != veri) || (r.yapilan & (1 << i)) != 0) continue;
                r.yapilan |= 1 << i; r.gercek++; if (i == r.adim) { G.Itibar(3, "Rehber"); Ses.Cal("iyi"); Arayuz.Mesaj(a.b + ": tamam", a.bit, Ikon.tamam, 4.4f, Arayuz.YES); } break;
            }
            Ilerle();
        }
        static void Ilerle()
        {
            var r = G.k.rehber; int e = r.adim; while (r.adim < L.Length && (r.yapilan & (1 << r.adim)) != 0) r.adim++; if (r.adim == e) return; if (Hedef.var && Hedef.rehber) Hedef.Sil(); koydum = vardi = sus = false;
            if (r.adim < L.Length) return; if (r.gercek >= 4) { G.Para(75, "Hoş geldin harçlığı"); G.Itibar(10, "Mahalleyi öğrendin"); Ses.Cal("alkis"); } G.Bildir("Mahalle senin", "Yolları, esnafı, borcunu öğrendin. Gerisi telefondaki Defter'de.", Ikon.bayrak); G.Kaydet();
        }

        static int yaziAdim = -1, hedefM; static bool yaziMob; static string hedefAd; static GorevYazi yazi, hedefYazi;
        /// Rehberin şu anki adımı ya da elle seçilen hedef (gösterge yazar); yoksa null. İş sürerken susar.
        public static GorevYazi? Yazi()
        {
            if (G.isAdi != null || !G.basladi) return null;
            if (Hedef.var && Hedef.elle) { int m = Mathf.RoundToInt((Hedef.uzaklik > 0 ? Hedef.uzaklik : G.Uzak(Hedef.x, Hedef.z)) / 5) * 5; if (m != hedefM || hedefAd != Hedef.ad) { hedefM = m; hedefAd = Hedef.ad; hedefYazi = new GorevYazi { b = hedefAd, a = m + " m yol" }; } return hedefYazi; }
            if (!hazir || !Suruyor) return null; int n = G.k.rehber.adim; if (yaziAdim != n || yaziMob != Girdi.mobil) { yaziAdim = n; yaziMob = Girdi.mobil; yazi = new GorevYazi { b = L[n].b, a = n + 1 + "/" + L.Length + " · " + (yaziMob && L[n].am != null ? L[n].am : L[n].a) }; } return yazi;
        }
        public static void Adim(float dt)
        {
            Yasam.Son(dt); if (!hazir) { bosluk = G.mesgul > 0 || G.kilit ? 0 : bosluk + dt; if (bosluk < (G.Isaret("tanitim") ? .5f : 2.5f)) return; hazir = true; }
            if (Suruyor) HedefBak(); else Oner(dt);
        }
        /// Adımın hedefini koyar; varınca kaldırır, uzaklaşınca yeniden gösterir. Oyuncu elle hedef seçtiyse ya da sildiyse karışmaz.
        static void HedefBak()
        {
            if (G.isAdi != null || G.icerde) return; if (Hedef.var && !Hedef.rehber) { koydum = false; return; }
            var a = L[G.k.rehber.adim]; var y = a.yer != null ? yerler[a.yer == "kafe" && !Yasam.Acik("kafe") ? "firin" : a.yer] : Motor.Var ? (Motor.x, Motor.z, "Motorun") : yerler["kadir"]; float u = G.Uzak(y.Item1, y.Item2);
            if (Hedef.var) { if (u < 3.2f) { Hedef.Sil(); koydum = false; vardi = true; } return; } if (koydum) { koydum = false; sus = true; } if (sus || (vardi && u < 26) || u < 3.2f) return; vardi = false; koydum = true; Hedef.Koy(y.Item1, y.Item2, y.Item3, false, true);
        }

        // ---- Rehber bitince: boşta kalana arada bir hafif öneri
        static readonly (string b, string m, string ikon, Func<bool> uygun)[] ONERI = {
            ("Taksit paran hazır", "Kadir kumbarayı şimdiden sallıyor.", Ikon.para, () => !Borc.Bitti && G.k.para >= Borc.Odenecek && Borc.KalanGun <= 1), ("Çay ocağında iş var", "Emin tepsiyi hazırlamış, yola bakıyor.", Ikon.cay, () => G.Soguk("cay") <= 0 && Yasam.Acik("cay")), ("Hilmi'nin rafları karışmış", "Dizene para var, karıştırana laf.", Ikon.paket, () => G.Soguk("raf") <= 0 && Yasam.Acik("bakkal")),
            ("Parkta bir köpek bekliyor", "Üç dilim salama ömürlük dost olur.", Ikon.pati, () => !Kopek.Var), ("İskelede balık vuruyor", "Olta orada duruyor, sahibi çoktan vazgeçmiş.", Ikon.balik, () => G.k.saat > 6 && G.k.saat < 21), ("Bilek masası boş kaldı", "Pehlivan Cabbar parkta rakip arıyor.", Ikon.bilek, () => G.k.bilek.kademe < 5 && G.k.saat > 8 && G.k.saat < 22), ("Tavuklar yine kaçmış", "Hasan Emmi tanesine 10 TL veriyor. Horoz hariç.", Ikon.kus, () => G.k.tavuk.gun != G.k.gun && Motor.Var), ("Dolabın tek ceketlik", "Terzi İğneci'de şapka, gözlük, pantolon var.", Ikon.gomlek, () => G.k.terzi.dolap.Count == 0 && G.k.para >= 200),
            ("Durakta yolcu birikmiş", "Hayri Usta telefona bakmaktan yoruldu.", Ikon.motor, () => Motor.Var), ("Necmi'nin galerisi açık", "Deneme turu bedava. Tofaş da orada, köpeği kafa sallıyor.", Ikon.araba, () => Garaj.Say < 3 && !Garaj.Deneme), ("Defne yine birini arıyor", "Veterinerin önünde. Aradığı patili olabilir.", Ikon.pati, () => G.k.defne.asama == 0 && G.k.saat > 9 && G.k.saat < 20), ("Uykun geliyor", "Evin tepede. Parktaki bank da bedava.", Ikon.uyku, () => G.k.uyku < 45 && (G.k.saat > 20 || G.k.saat < 5)), ("Gece acıkana fırın var", "Hamdi Usta kırk yıldır uyumuyor.", Ikon.alev, () => G.k.tok < 50 && !Yasam.Acik("kafe")) };
        static void Oner(float dt)
        {
            if (G.isAdi != null || Hedef.var || G.mesgul > 0 || G.kilit || G.icerde || Zabita.Yildiz >= 1 || (Oyuncu.mod == Mod.Motor && Oyuncu.hiz > 8)) { bos = 0; return; } bos += dt; if (bos < (G.test ? 4 : esik)) return; bos = 0; esik = 220;
            for (int i = 0; i < ONERI.Length; i++) { var o = ONERI[oneri++ % ONERI.Length]; if (!o.uygun()) continue; oneriSay++; Arayuz.Mesaj(o.b, o.m, o.ikon, 5, null); return; }
        }
    }
}
