using System;

namespace Mahalle
{
    [Serializable] public class KIs { public int raf, cay, taksi, rafRekor, toplam; }

    /// İşlerin ortak başlat/bitir kaydı.
    public static class Isler
    {
        /// Kendi ekranı ve düğmesi olan küçük oyunlar: bu sırada kavga, silah ve köpek numarası çıkmaz.
        public static bool Kucuk => Oyuncak.suren != null || G.isAdi is "halay" or "mac" or "balik" or "tavuk" or "bilek" or "cay" or "ebe";
        public static bool Baslat(string ad) { if (G.isAdi != null) return false; G.isAdi = ad; Olay.Yay("isBasladi", ad); return true; }
        /// kazanc: ödenen para. Sayaçları işler, hedefi siler, kaydeder.
        public static void Bitir(string ad, int kazanc) { if (G.isAdi == ad) G.isAdi = null; Hedef.Sil(); var q = G.k.is_; if (ad == "raf") q.raf++; else if (ad == "cay") q.cay++; else if (ad == "taksi") q.taksi++; q.toplam += kazanc; Olay.Yay("isBitti", ad); G.Kaydet(); }
        /// Yarım kalan iş: bildirim yazar, sayaç artmaz.
        public static void Iptal(string neden) { if (G.isAdi == null) return; string a = G.isAdi; G.isAdi = null; Hedef.Sil(); Olay.Yay("isIptalOldu", a); if (neden != null) G.Bildir("İş yarım kaldı", neden, Ikon.uyari); }
    }
}
