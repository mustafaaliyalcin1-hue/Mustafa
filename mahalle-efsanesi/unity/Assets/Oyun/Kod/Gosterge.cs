using UnityEngine;

namespace Mahalle
{
    /// Üst ortadaki görev kutusu: sayac (büyük rakam, boşsa yok), b başlık, a alt satır.
    public struct GorevYazi { public string sayac, b, a; }

    /// Oyun içi göstergeler: para, saat, taksit, ihtiyaçlar, hız, etkileşim düğmesi, numara yazısı, görev kutusu. (İlk hâl: boş.)
    public static class Gosterge
    {
        public static GorevYazi? gorev;          // işler her karede yazar; Oyun her kare başında null yapar
        public static (string ad, float oran, Color32 renk)? cubuk;   // altta tek çubuk (Haysiyet, denge…); her karede yazılır
        public static void Kur() { }
        public static void Goster(bool v) { }
        /// Ortada büyük numara yazısı ("Frensiz drift", "+24 itibar").
        public static void NumaraYaz(string ad, string alt) { }
        public static void Adim(float dt) { }
    }
}
