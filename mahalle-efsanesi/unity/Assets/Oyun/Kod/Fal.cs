using System.Collections;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Tombik Kafe'nin önünde kahve falı: günde bir, çıkan o gün gerçekten çıkar.
    public static class Fal
    {
        public const float X = 17.4f, Z = 6.6f; const int UCRET = 25; static KEglence K => G.k.eglence; static Kisi nermin; static Nesne masa;
        static readonly Gorunus NERMIN = new Gorunus { ten = 0xe6b48f, sac = 0x7a2f1c, sacTip = "topuz", ust = 0x6f3b72, tip = "yelek", ic = 0xf0c7b4, alt = 0x4a2f5a, ruj = 0xb3263a, elbise = true, sapka = "bere", sapkaRenk = 0xc79a2c };
        /// Kısmet açıksa küçük oyunların parası bir buçuk katı.
        public static int Kat(int para) => K.kismetGun == G.k.gun ? para * 3 / 2 : para;
        public static bool Baktirdi => K.falGun == G.k.gun;

        public static void Kur()
        {
            float h = Zemin(X, Z); var y = new Yapi { kemik = 0 }; y.Silindir(0, .36f, 0, .035f, .05f, .7f, 8, 0x3a2f2a); y.Silindir(0, .02f, 0, .22f, .26f, .04f, 14, 0x3a2f2a); y.Silindir(0, .73f, 0, .42f, .42f, .04f, 20, 0xf6f1e4, new Ay { ust = 0xb0303f }); y.parlak = .5f; foreach (float e in new[] { -.16f, .16f }) { y.Silindir(e, .755f, .05f, .075f, .075f, .012f, 14, 0xf6f4ee); y.Silindir(e, .79f, .05f, .034f, .044f, .06f, 12, 0xf6f4ee, new Ay { ust = 0x3a1f12 }); y.Simit(e + .05f, .79f, .05f, .016f, .005f, .005f, 8, 4, 0xf6f4ee, new Vector3(Mathf.PI / 2, 0, 0)); } y.parlak = 0; y.Silindir(0, .24f, .72f, .19f, .2f, .06f, 12, 0x8a4f26); foreach (int e in new[] { 1, -1 }) foreach (int f in new[] { 1, -1 }) y.Boru(e * .12f, .24f, .72f + f * .12f, e * .15f, 0, .72f + f * .15f, .018f, 0x8a4f26, 4); y.Kutu(.5f, .3f, -.3f, .5f, .6f, .04f, 0x2a1c14, new Ay { don = new Vector3(-.18f, .5f, 0) });
            masa = new Nesne("FalMasasi", y.Ag("FalMasasi", .5f)); masa.Koy(X, h, Z, Mathf.PI / 2); DaireEkle(X, Z, .45f, h + .8f); nermin = Kisiler.Ekle("nermin", "Falcı Nermin", NERMIN, X + .72f, Z, -Mathf.PI / 2); nermin.poz = Poz.Otur; nermin.ayar = new PozAyar { y = .3f }; nermin.etiket = () => G.isAdi != null ? null : Baktirdi ? "Falcı Nermin" : "Kahve falı · " + UCRET + " TL"; nermin.konus = Konus;
            Test.Ekle("fal", a => { no = a.Length > 1 ? int.Parse(a[1]) : -1; if (a.Length > 2) Cikar(no); }); Test.Deger("fal", () => Baktirdi ? 1 : 0);
        }
        static int no = -1;
        public static void Adim(float dt) { masa.Acik = !G.icerde && G.Uzak(X, Z) < 60; if (masa.Acik) masa.Yaz(dt); }
        static readonly string[] FINCAN = { "Fincanın dibi apaydınlık. Bugün elini neye atsan para. Misket, simit, ayakkabı… Kısmetin açık, bir buçuk kat açık.", "Yerde bir cüzdan görüyorum. Sahibi de arıyor, vicdanın da.", "Şurada kara bir bulut var. Şemsiyen yoksa ıslanırsın, varsa kaybedersin.", "Bembeyaz bir şey yağıyor. Un değil, kar. Bu mevsimde mi? Fal mevsim bilmez.", "Küçük, yuvarlak, parlak bir şey. Gazoz kapağı gibi. Sana yerini söyleyeyim, kulağını ver.", "Üç vakte kadar uyuyacaksın. Yüzün gözün düşmüş evladım. Bu kahve seni ayağa diker." };
        static IEnumerator Konus()
        {
            if (Baktirdi) { yield return Konusma.Konus(nermin, "Bugünlük fincanın kapandı. Telve de dinlenir yavrum, yarın gel."); yield break; }
            yield return Konusma.Konus(nermin, "Gel otur yavrum. Kahveni iç, fincanı kapat, gerisini telveye bırak. Yirmi beş lira, çıkmazsa sana ayıp olur.", "İçeyim bakalım", "Ben falıma razıyım"); if (Konusma.secim != 0) yield break; if (G.k.para < UCRET) { yield return Konusma.Konus(nermin, "Fincanda para görünmüyor. Cebinde de görünmüyor."); yield break; }
            G.Para(-UCRET, "Kahve falı"); K.falGun = G.k.gun; Yasam.Ye(0, -3, 8); Ses.Cal("kase"); int f = no >= 0 ? no : Random.Range(0, FINCAN.Length); if (f == 4 && Kapak.Bitti) f = 0; no = -1; yield return Konusma.Konus(nermin, new[] { G.Sec("Hmm… Fincan konuşuyor, sus da duyalım.", "Aman aman, neler varmış burada."), FINCAN[f] });
            if (f == 1) { yield return Konusma.Anlat("Yerdeki cüzdan", "Masanın dibinde gerçekten bir cüzdan duruyor. İçinde 70 TL, bir vesikalık, üç de fiş.", "Kafeye teslim et", "Cebe at"); if (Konusma.secim == 0) { G.Itibar(8, "Cüzdanı teslim ettin"); G.Para(20, "Cüzdan sahibinin teşekkürü"); Arayuz.Mesaj("Sahibi geldi", "Sarıldı, 20 TL verdi, vesikalığı da hediye etti.", Ikon.kalp, 4, Arayuz.YES); } else { G.Para(70, "Bulunmuş cüzdan"); G.Itibar(-6, "Cüzdanı cebe attın"); Arayuz.Mesaj("Cepte 70 TL", "Nermin fincana bir daha baktı, sana bakmadı.", Ikon.uyari, 4, null); } }
            else Cikar(f); Olay.Yay("eglence", "fal"); G.Kaydet();
        }
        static void Cikar(int f)
        {
            switch (f)
            {
                case 0: K.kismetGun = G.k.gun; Arayuz.Mesaj("Kısmetin açıldı", "Bugün Eğlence'deki oyunlar bir buçuk kat para veriyor.", Ikon.parilti, 5, Arayuz.YES); break;
                case 2: Hava.Sec(Hava.YAGMUR); break; case 3: Hava.Sec(Hava.KAR); break; case 4: Kapak.Ipucu(); break;
                case 5: Yasam.Ye(0, 0, 45); Arayuz.Mesaj("Gözün açıldı", "Kahve değil, elektrik. Uykun kaçtı, bir süre dönmez.", Ikon.simsek, 4, Arayuz.YES); break;
            }
        }
    }
}
