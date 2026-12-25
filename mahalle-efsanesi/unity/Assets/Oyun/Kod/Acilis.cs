using UnityEngine;

namespace Mahalle
{
    /// Açılış menüsü: devam et / yeni oyun / ayarlar; arkada mahallede gezen kamera. (İlk hâl: doğrudan başlar.)
    public static class Acilis
    {
        public static bool acik;
        public static void Kur() { }
        public static void Ac() { Oyun.Basla(!G.KayitVar()); }
        public static void Adim(float dt) { }
    }
}
