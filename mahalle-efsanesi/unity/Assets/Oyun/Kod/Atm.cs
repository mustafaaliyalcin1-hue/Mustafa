using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// Yastıkbank'ın iki ATM'si: biri çarşıda, biri sanayide. Kodu bilen 1.000 TL çeker, odadaki arkadaşın hesabına sınırsız para gönderilir.
    public static class Atm
    {
        public const int HEDIYE = 1000; const string KOD = "belespara23";
        public static readonly Vector2[] YER = { new Vector2(-30.9f, 3.86f), new Vector2(158.35f, 3.66f) };
        static Pencere pen; static string yazi; static bool iyi, havale; static int cekilen; const string HOS = "Kodun varsa yaz, para gelsin. İstersen arkadaşının hesabına yolla.";
        static readonly string[] BAKIYE = {
            "Hesabın cebinle aynı yer. Şubeye gerek kalmadı.", "Fişini yazdırmadım, kâğıda yazık.", "Yastığın altındakini saymadım, o seninle yastık arasında.", "Faiz işledi: bir selam, iki temenni.", "Saydım, bir daha saydım. Artmadı." };
        static readonly string[] YANLIS = { "Bu kodu tanımadım. Kod da beni tanımadı.", "Yanlış kod. Makine güldü ama belli etmedi.", "Böyle bir kod yok. Olsa ben kullanırdım." };
        static readonly string[] TAMAM = { "Kod doğru. 1.000 TL geldi, bedavaya. Kimseye söyleme.", "1.000 TL daha geldi. Makine göz kırptı.", "Yine mi? Olsun, 1.000 TL senin.", "Paralar sıcak, yeni basılmış gibi. Gibi." };

        public static void Kur()
        {
            foreach (var p in YER) Kisiler.NoktaEkle(new Nokta { x = p.x, z = p.y + .5f, r = 1.5f, yazi = () => G.isAdi != null ? null : "ATM'yi kullan", fn = Ac });
            Oda.yazildi += (tur, deger) => { if (tur == "atm") Gir(deger); }; Olay.Dinle("oyunBasladi", () => { pen = null; cekilen = 0; });
            Test.Ekle("atm", a => { if (a[1] == "ac") Ac(); else if (a[1] == "kapat") pen?.Kapat(); else if (a[1] == "bakiye") Bakiye(); else if (a[1] == "havale") Havale(); else if (a[1] == "gonder") { var q = Oda.Al(a[2]); int n = int.Parse(a[3]); if (Birlikte.ParaVer(q, n)) Gitti(q, n); } else Gir(string.Join(" ", a, 2, a.Length - 2)); }); Test.Deger("atm", () => pen != null && pen.acik ? 1 : 0);   // atm ac · atm kod beleşpara23 · atm havale · atm gonder <kişi> <tutar> · atm kapat
        }
        public static void Ac() { if (pen != null && pen.acik) return; Kopru.OdaKomut("hazirla", ""); yazi = HOS; iyi = havale = false; pen = Arayuz.PencereAc("Yastıkbank ATM", true, 440, () => pen = null); pen.ParaGoster(); Ses.Cal("sec"); Ciz(); }
        static void Ciz()
        {
            if (pen == null || !pen.acik) return; pen.Bosalt(); var k = Arayuz.Panel(pen.ic, Arayuz.PET, 12, "Ekran"); Arayuz.Dikey(k.rectTransform, 4); k.GetComponent<UnityEngine.UI.VerticalLayoutGroup>().padding = new RectOffset(16, 16, 14, 14);
            Arayuz.Metin(k.transform, yazi, 17, iyi ? Arayuz.H(0xffd97a) : Arayuz.KREM, Arayuz.kalin);
            if (havale)
            {
                var l = new List<Satir>(); foreach (var a in Oda.kisiler) if (a.tanindi) { var q = a; l.Add(new Satir { ikon = Ikon.kisi, ad = a.ad, alt = G.RUTBE[a.rutbe].ad, dugme = "Gönder", fn = () => Birlikte.TutarSor(q, n => Gitti(q, n)) }); }
                if (l.Count > 0) Arayuz.Liste(pen.ic, l); else Arayuz.Dugme(pen.ic, "Arkadaşlarla oyna", () => { pen.Kapat(); OdaEkran.Ac(); }, Dt.Ana, Ikon.kisi, null, 19); Arayuz.Dugme(pen.ic, "Geri", () => Yaz(HOS, false), Dt.Acik, Ikon.geri);
            }
            else { Arayuz.Dugme(pen.ic, "Kod yaz", () => Kopru.YaziAc("atm", ""), Dt.Ana, Ikon.para, null, 19); Arayuz.Dugme(pen.ic, "Hesaba para gönder", Havale, Dt.Acik, Ikon.kisi); Arayuz.Dugme(pen.ic, "Bakiye sor", Bakiye, Dt.Acik); }
            pen.Yenile();
        }
        static void Yaz(string y, bool guzel) { yazi = y; iyi = guzel; havale = false; Ciz(); }
        static void Havale() { bool var = false; foreach (var a in Oda.kisiler) var |= a.tanindi; Ses.Cal("tik"); Yaz(var ? "Kimin hesabına? Üst sınır yok, ne yazarsan gider." : "Odada kimse yok. Arkadaşını çağır, hesabına istediğin kadar yolla.", false); havale = true; Ciz(); }
        static void Gitti(Arkadas a, int n) => Yaz(G.Tl(n) + " yola çıktı. Alıcı: " + a.ad + ". Dekont yok, söz var.", true);
        static void Bakiye() { Ses.Cal("tik"); Yaz("Hesabında " + G.Tl(G.k.para) + " var. " + G.Sec(BAKIYE), false); }
        /// Büyük küçük harf, boşluk ve ş/s farkı önemsizdir. Kod her yazıldığında para gelir.
        static void Gir(string kod)
        {
            if (pen == null || !pen.acik) return; string s = ""; foreach (char c in (kod ?? "").ToLowerInvariant()) if (c == 'ş') s += 's'; else if (char.IsLetterOrDigit(c)) s += c;
            iyi = s == KOD; if (!iyi) { Ses.Cal("hata"); Yaz(G.Sec(YANLIS), false); return; } G.Para(HEDIYE, "ATM"); Kopru.Titret(30); G.Kaydet(); Yaz(TAMAM[Mathf.Min(cekilen++, TAMAM.Length - 1)], true);
        }
    }
}
