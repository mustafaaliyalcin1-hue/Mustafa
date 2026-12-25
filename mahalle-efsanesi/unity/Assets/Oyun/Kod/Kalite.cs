using UnityEngine;

namespace Mahalle
{
    /// Görüntü kalitesi: hızlı / orta / güzel / otomatik (kare hızına göre çözünürlük). (İlk hâl: boş.)
    public static class Kalite
    {
        public static int duzey = 2;   // 0 hızlı, 1 orta, 2 güzel
        public static void Kur() { }
        /// Ayarlar değişince çağrılır.
        public static void Uygula() { }
        public static void Adim(float dt) { }
    }
}
