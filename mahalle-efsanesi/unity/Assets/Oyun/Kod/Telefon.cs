using System;
using System.Collections.Generic;

namespace Mahalle
{
    /// Telefon: Harita, Defter (borç, işler, mahalle meseleleri), Para, Bildirimler, Rehber, Ayarlar. (İlk hâl: boş.)
    public static class Telefon
    {
        public static readonly List<Func<Satir>> isler = new List<Func<Satir>>(), meseleler = new List<Func<Satir>>(), rehber = new List<Func<Satir>>();   // null dönen satır gizlenir
        public static bool acik;
        public static void Kur() { }
        /// uyg: null ana ekran, ya da harita defter para bildirim rehber ayar
        public static void Ac(string uyg = null) { }
        public static void Kapat() { }
        public static void Adim(float dt) { }
    }
}
