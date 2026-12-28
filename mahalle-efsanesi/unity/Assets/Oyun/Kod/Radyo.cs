using System;
using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// Araçtaki teyp: iki müzik istasyonu, bir de haber. Parçalar SesMuzik'te kodla bestelenir; sunucular mahalleyi takip eder.
    public static class Radyo
    {
        struct Ist { public string ad, alt; public int hava, tohum; public float ara; public Func<string>[] soz; }
        static Func<string>[] L(params string[] a) => Array.ConvertAll(a, s => (Func<string>)(() => s));
        static readonly Ist[] IST = {
            new Ist { ad = "Oynak FM", alt = "Göbek garantili oyun havaları", hava = 4, tohum = 31, ara = 52, soz = L("Sıradaki parça, bagajında davul taşıyan bütün şoförlere gelsin.", "Dinleyicimiz soruyor: “Kırmızıda oynanır mı?” Oynanır, geçilmez.", "Bu parçayı duyup omzu oynamayan varsa omzuna baktırsın.", "İstek hattımız açık. Tek istek kaldı: kısın.", "Reklam: Veresiye Hilmi. Bugün al, yarın al, öbür gün konuşuruz.", "Az önce çalan parça bizim değildi, komşunun düğünüydü.", "Davulcu Duran stüdyoda! Stüdyo artık yok, kapıdan yayındayız.") },
            new Ist { ad = "Dert FM", alt = "Damarın radyosu", hava = 5, tohum = 77, ara = 58, soz = L("Bu parça, taksiti gecikenlere gelsin. Yani herkese.", "Dinleyicimiz yazmış: “Motoru sattım, kaskı duruyor.” Kaska da bir parça çalalım.", "Camları kapatın. Dışarıdakiler mutlu, onları üzmeyelim.", "Bir kahve, bir pencere, bir de ödenmemiş fatura. Şairin dediği gibi: ödeyin.", "Reklam: Kumbara Kadir. Derdinize dert katar, on iki taksitle.", "Yolun sağındaki ağaca dikkat. O da yalnız.", "Şarkı bitince hayat devam ediyor, o yüzden şarkıyı uzattık.") },
            new Ist { ad = "Mahalle Haber", alt = "Duyduk, doğrulamadık", hava = 0, tohum = 12, ara = 26, soz = Haber() } };
        static Func<string>[] Haber()
        {
            var l = new List<Func<string>>(L("Son dakika: Bakkal Hilmi defterin ikinci cildine başladı.", "Zabıta Şaban bugün kendi aracına ceza yazdı, itiraz etti, reddetti.", "Hava durumu: Sahil esintili, yokuş yukarı ter, yokuş aşağı dua.", "Hasan Emmi'nin horozu yine kaçtı. Görenlerin yaklaşmaması rica olunur.", "Spor: Halı sahadaki maç beşte bitti. Skor değil, saat.", "Kayıp ilanı: Sol tek terlik aranıyor. Son görülen yer iskele.", "Kuşçu Dursun'un güvercinleri grev yaptı. Talepleri: daha çok buğday, daha az nasihat.", "Trafik: Çarşıda yoğunluk var. Sebebi Selami'nin yola koyduğu koltuk.", "Pehlivan Cabbar bilek masasında yeni rakip arıyor. Eskileri fizik tedavide."));
            l.Add(() => Zabita.Yildiz >= 1 ? "Zabıta bir sürücüyü kovalıyor. Sürücü şu an radyo dinliyormuş. Ayıp." : null); l.Add(() => Borc.Gecikti ? "Kumbara Kadir gecikmiş taksitleri okuyor. Listede bir isim var, tanırsınız." : null); l.Add(() => Borc.Bitti ? "İnanılmaz ama gerçek: Biri Kadir'e borcunu bitirdi. Uzmanlar şaşkın." : null); l.Add(() => Kopek.Var ? Kopek.Ad + " adlı köpek mahallede salam fiyatlarını yükseltti." : null); l.Add(() => G.Rutbe(G.k.itibar) >= 4 ? "Mahallenin yeni abisi motorla görüldü. Selam verdik, almış." : null); l.Add(() => G.k.balik.rekor > 2 ? "İskelede " + G.k.balik.rekorAd + " tutan genç, kollarını açarak röportaj verdi." : null); l.Add(() => G.k.bilek.kademe >= 5 ? "Bilek masasında şampiyon değişti. Masa da değişti, kırılmış." : null); return l.ToArray();
        }
        static float t, gir; static int son = -1; static int Ses_ => G.k.radyo; static bool Aracta => Oyuncu.mod == Mod.Motor && !G.icerde; public static int Sayi => IST.Length;
        /// Çalınacak hava (SesMuzik sırası); radyo kapalıysa −1.
        public static int Hava => G.basladi && Ses_ > 0 && Ses_ <= IST.Length && Aracta && !Acilis.acik ? IST[Ses_ - 1].hava : -1;
        public static string Ad(int i) => i <= 0 || i > IST.Length ? "Kapalı" : IST[i - 1].ad;

        public static void Kur()
        {
            Telefon.isler.Add(() => new Satir { ikon = Ikon.radyo, ad = "Araç radyosu", alt = Ses_ == 0 ? "Kapalı. " + (Girdi.mobil ? "Araçtaki Radyo düğmesiyle de açılır." : "Araçta " + Girdi.TusAd(Tus.Radyo) + " ile de açılır.") : IST[Ses_ - 1].alt, f = Ad(Ses_), dugme = "Değiştir", fn = () => Sec((Ses_ + 1) % (IST.Length + 1)) });
            Olay.Dinle("oyunBasladi", () => { t = 9; gir = 0; }); Test.Ekle("radyo", a => Sec(int.Parse(a[1]))); Test.Deger("radyo", () => Ses_); Test.Deger("radyohava", () => Hava); Test.Deger("radyosoz", () => sozN);
        }
        static int sozN;
        public static void Sec(int i) { G.k.radyo = i; Ses.Cal("cizirti"); t = 7; Arayuz.Mesaj(i == 0 ? "Radyo kapandı" : Ad(i), i == 0 ? "Motorun kendi sesi de fena değil." : IST[i - 1].alt, Ikon.radyo, 3, null); }
        public static void Adim(float dt)
        {
            if (!Aracta) { gir = 0; return; } if (Girdi.Bas(Tus.Radyo) && G.OyuncuOzgur) Sec((Ses_ + 1) % (IST.Length + 1)); gir += dt; if (Motor.Araba && gir > 1.2f && G.OyuncuOzgur && !G.test && G.IsaretKoyduysa("tofas-radyo") && Ses_ == 0) { Sec(1); return; }
            if (Ses_ == 0 || !G.OyuncuOzgur || (t -= dt) > 0) return; var q = IST[Ses_ - 1]; t = q.ara * G.Ras(.8f, 1.25f); for (int i = 0; i < 8; i++) { int n = UnityEngine.Random.Range(0, q.soz.Length); string s = n == son ? null : q.soz[n](); if (s == null) continue; son = n; sozN++; Arayuz.Mesaj(q.ad, s, Ikon.radyo, 5.5f, null); Ses.Mirilti(q.tohum, 2.4f); return; }
        }
    }
}
