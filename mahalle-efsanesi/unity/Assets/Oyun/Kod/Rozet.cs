using System;
using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// Rozetler (kayıttaki sayaçlardan) ve her gün değişen üç küçük iş.
    public static class Rozet
    {
        sealed class Rz { public string id, ad, alt, ikon; public Func<int> f; public int h; public Rz(string id, string ad, string alt, string ikon, int h, Func<int> f) { this.id = id; this.ad = ad; this.alt = alt; this.ikon = ikon; this.h = h; this.f = f; } }
        sealed class GIs { public string ad, ikon; public int n; public Func<int> f; public GIs(string ad, string ikon, int n, Func<int> f) { this.ad = ad; this.ikon = ikon; this.n = n; this.f = f; } }
        static KEglence K => G.k.eglence; static KOyn O(string id) => K.Al(id); const int ODUL = 40, HEPSI = 100;
        static readonly Rz[] L = {
            new Rz("misket", "Misket Kralı", "25 misket kazan", Ikon.misket, 25, () => O("misket").sayi), new Rz("ucurtma", "Rüzgârın Yeğeni", "Uçurtmayı bir kere uçur", Ikon.ucurtma, 1, () => O("ucurtma").toplam), new Rz("sektir", "Top Cambazı", "Topu 20 kere sektir", Ikon.top, 20, () => O("sektir").rekor), new Rz("tas", "Deniz Bizden Korksun", "Taşı 7 kere sektir", Ikon.dalga, 7, () => O("tas").rekor),
            new Rz("zil", "Zil Hırsızı", "Yakalanmadan 15 zile bas", Ikon.zil, 15, () => O("zil").sayi), new Rz("simit", "Simit Baronu", "50 simit sat", Ikon.simit, 50, () => O("simit").sayi), new Rz("boya", "Parlatan Adam", "12 çift ayakkabı boya", Ikon.firca, 12, () => O("boyaci").sayi), new Rz("yikama", "Köpük Ustası", "5 araba yıka", Ikon.damla, 5, () => O("yikama").sayi),
            new Rz("hurda", "Paslı Eller", "18 hurda topla", Ikon.hurda, 18, () => O("hurda").sayi), new Rz("teneke", "Teneke Avcısı", "On tenekeyi bir oyunda devir", Ikon.hedefNokta, 10, () => O("teneke").rekor), new Rz("kule", "Çanı Çalan", "Güç kulesinde çanı çal", Ikon.cekic, 1, () => O("kule").sayi), new Rz("karpuz", "Karpuz Fısıldayan", "3 olgun karpuz bul", Ikon.karpuz, 3, () => O("karpuz").sayi),
            new Rz("dondurma", "Eli Çabuk", "10 külah kap", Ikon.dondurma, 10, () => O("dondurma").sayi), new Rz("duvar", "Duvar Şairi", "Beş duvara da yaz", Ikon.sprey, 5, () => K.duvar.Count), new Rz("foto", "Mahalle Fotoğrafçısı", "Sekiz yerin de fotoğrafını çek", Ikon.foto, 8, () => K.foto.Count), new Rz("kapak", "Kapak Koleksiyoncusu", "20 gazoz kapağını bul", Ikon.gazoz, 20, () => K.kapak.Count),
            new Rz("balik", "Oltanın Ucu", "10 balık tut", Ikon.balik, 10, () => G.k.balik.toplam), new Rz("gol", "Halı Sahanın On Numarası", "10 gol at", Ikon.top, 10, () => G.k.mac.gol), new Rz("bilek", "Demir Bilek", "3 bilek güreşi kazan", Ikon.bilek, 3, () => G.k.bilek.galibiyet), new Rz("yaris", "Asfaltın Ağlayanı", "3 yarış kazan", Ikon.bayrak, 3, () => G.k.yaris.kazanma),
            new Rz("kopek", "Dört Ayaklı Dost", "Bir köpeğin güvenini kazan", Ikon.pati, 1, () => G.k.kopek.var ? 1 : 0), new Rz("baskin", "Limanın Sahibi", "Bir liman baskınını bitir", Ikon.nisan, 1, () => G.k.silah.baskin), new Rz("borc", "Kadir'in Kâbusu", "Borcun tamamını öde", Ikon.cuzdan, Borc.TAKSIT_N, () => G.k.borc.odenen), new Rz("efsane", "Mahalle Efsanesi", "En yüksek unvana çık", Ikon.odul, 1100, () => G.k.itibar),
            new Rz("vapur", "İskele Kaptanı", "4 kere vapura bin", Ikon.dalga, 4, () => O("vapur").sayi), new Rz("tekne", "Köpük Bırakan", "Ada turunu 95 saniyenin altında bitir", Ikon.bayrak, 1, () => O("tekne").rekor is > 0 and < 95 ? 1 : 0), new Rz("marti", "Martıların Abisi", "30 martı besle", Ikon.kus, 30, () => O("martisimit").sayi), new Rz("fener", "Fener Bekçisi", "12 kayığa yol göster", Ikon.isik, 12, () => O("fener").sayi),
            new Rz("gok", "Göklerin Sahibi", "Balonla 12 halka topla", Ikon.bulut, 12, () => O("ucanbalon").sayi), new Rz("parasut", "Yumuşak İniş", "Paraşütte 100 puan yap", Ikon.dag, 100, () => O("parasut").rekor), new Rz("hazine", "Kumun Altındaki", "10 hazine bul", Ikon.pusula, 10, () => O("hazine").sayi), new Rz("bostan", "Toprak Ağası", "30 kasa sebze topla", Ikon.cicek, 30, () => O("bostan").sayi),
            new Rz("trambolin", "Takla Paşası", "Trambolinde 60 takla at", Ikon.zipla, 60, () => O("trambolin").sayi), new Rz("basket", "Pota Dostu", "Bir oyunda 9 basket at", Ikon.top, 9, () => O("basket").rekor), new Rz("golf", "Rüzgâr Abi", "Mini golfü 7 vuruşta bitir", Ikon.bayrak, 93, () => O("golf").rekor), new Rz("tenis", "Cengiz'in Korkusu", "Cengiz'i 3 kere yen", Ikon.kupa, 3, () => O("masatenisi").sayi) };
        static readonly GIs[] IS = {
            new GIs("Bir el misket oyna", Ikon.misket, 1, () => O("misket").toplam), new GIs("5 simit sat", Ikon.simit, 5, () => O("simit").sayi), new GIs("3 çift ayakkabı boya", Ikon.firca, 3, () => O("boyaci").sayi), new GIs("Bir araba yıka", Ikon.damla, 1, () => O("yikama").sayi), new GIs("6 hurda topla", Ikon.hurda, 6, () => O("hurda").sayi), new GIs("10 teneke devir", Ikon.hedefNokta, 10, () => O("teneke").sayi),
            new GIs("Manavda karpuz seç", Ikon.karpuz, 1, () => O("karpuz").toplam), new GIs("3 külah kap", Ikon.dondurma, 3, () => O("dondurma").sayi), new GIs("3 zile basıp kaç", Ikon.zil, 3, () => O("zil").sayi), new GIs("Uçurtma uçur", Ikon.ucurtma, 1, () => O("ucurtma").toplam), new GIs("Denizde taş sektir", Ikon.dalga, 1, () => O("tas").toplam), new GIs("Güç kulesine vur", Ikon.cekic, 1, () => O("kule").toplam),
            new GIs("2 balık tut", Ikon.balik, 2, () => G.k.balik.toplam), new GIs("Halı sahada gol at", Ikon.top, 1, () => G.k.mac.gol), new GIs("Bir gazoz kapağı bul", Ikon.gazoz, 1, () => K.kapak.Count), new GIs("Bir iş bitir (raf, çay, taksi)", Ikon.canta, 1, () => G.k.is_.toplam),
            new GIs("Vapura bin", Ikon.dalga, 1, () => O("vapur").sayi), new GIs("Köprüde 5 martı besle", Ikon.kus, 5, () => O("martisimit").sayi), new GIs("Eşekle gez", Ikon.pati, 1, () => O("esek").toplam), new GIs("5 basket at", Ikon.top, 5, () => O("basket").sayi), new GIs("Mini golf oyna", Ikon.bayrak, 1, () => O("golf").toplam), new GIs("Saklambaçta 4 çocuk bul", Ikon.gozluk, 4, () => O("saklambac").sayi),
            new GIs("6 gazete dağıt", Ikon.liste, 6, () => O("gazete").sayi), new GIs("6 kasa sebze topla", Ikon.cicek, 6, () => O("bostan").sayi), new GIs("Tepeden paraşütle atla", Ikon.dag, 1, () => O("parasut").toplam), new GIs("İp atla", Ikon.kos, 1, () => O("ip").toplam) };
        static float t;

        public static void Kur()
        {
            Olay.Dinle("oyunBasladi", () => { t = 1; if (K.isGun != G.k.gun || K.isNo.Length != 3) YeniGun(); }); Test.Deger("rozet", () => K.rozet.Count); Test.Deger("gunisi", () => { int n = 0; foreach (var b in K.isBitti) if (b) n++; return n; }); Test.Ekle("gunisi", a => { int i = int.Parse(a[1]); K.isNo[i] = int.Parse(a[2]); K.isBas[i] = IS[K.isNo[i]].f(); K.isBitti[i] = false; });
        }
        static void YeniGun()
        {
            var z = new System.Random(G.k.gun * 7919 + 13); K.isGun = G.k.gun; K.isTam = 0; K.isNo = new int[3]; K.isBas = new int[3]; K.isBitti = new bool[3]; for (int i = 0; i < 3; i++) { int q; do q = z.Next(IS.Length); while (Array.IndexOf(K.isNo, q, 0, i) >= 0 || q == 14 && Kapak.Bitti); K.isNo[i] = q; K.isBas[i] = IS[q].f(); }
        }
        static int Ilerleme(int i) => Mathf.Clamp(IS[K.isNo[i]].f() - K.isBas[i], 0, IS[K.isNo[i]].n);
        public static void Adim(float dt)
        {
            if ((t -= dt) > 0) return; t = 1.5f; if (K.isGun != G.k.gun) YeniGun(); if (G.mesgul > 0 || Oyuncak.suren != null) return;
            for (int i = 0; i < 3; i++) if (!K.isBitti[i] && Ilerleme(i) >= IS[K.isNo[i]].n) { K.isBitti[i] = true; G.Para(ODUL, "Günün işi"); G.Itibar(2, "Günün işi"); Ses.Cal("iyi"); Arayuz.Mesaj("Günün işi tamam", IS[K.isNo[i]].ad + ": " + ODUL + " TL.", Ikon.liste, 4, Arayuz.YES); if (Array.TrueForAll(K.isBitti, b => b) && K.isTam == 0) { K.isTam = 1; G.Para(HEPSI, "Günün üç işi"); G.Itibar(5, "Günün üç işi"); G.Bildir("Günün üç işi de bitti", HEPSI + " TL daha aldın. Yarın yeni üç iş var.", Ikon.liste); } G.Kaydet(); return; }
            foreach (var r in L) { if (r.f() < r.h || K.rozet.Contains(r.id)) continue; K.rozet.Add(r.id); G.Itibar(3, "Rozet"); Ses.Cal("alkis", .8f); Arayuz.Mesaj("Yeni rozet: " + r.ad, r.alt + ". Göğsüne takıldı, görünmüyor ama ağır.", Ikon.madalya, 5, Arayuz.YES); G.Kaydet(); return; }
        }
        public static string Ozet => K.rozet.Count + "/" + L.Length;
        public static List<Satir> Isler_() { if (K.isGun != G.k.gun || K.isNo.Length != 3) YeniGun(); var l = new List<Satir>(); for (int i = 0; i < 3; i++) { var q = IS[K.isNo[i]]; bool b = K.isBitti[i]; l.Add(new Satir { ikon = b ? Ikon.tamam : q.ikon, ad = q.ad, alt = b ? "Bitti, " + ODUL + " TL cebinde." : Ilerleme(i) + "/" + q.n + " · " + ODUL + " TL" }); } return l; }
        public static List<Satir> Rozetler() { var l = new List<Satir>(); foreach (var r in L) { bool v = K.rozet.Contains(r.id); l.Add(new Satir { ikon = v ? r.ikon : Ikon.kilit, ad = r.ad, alt = v ? r.alt + "." : r.alt + ". " + Mathf.Min(r.f(), r.h) + "/" + r.h }); } l.Sort((a, b) => (a.ikon == Ikon.kilit).CompareTo(b.ikon == Ikon.kilit)); return l; }
    }
}
