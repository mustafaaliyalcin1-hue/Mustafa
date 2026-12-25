using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// Kaldırımdaki mahalleli.
    public class Yaya { public Nesne n; public Iskelet s; public float x, y, z, yon; public Vector3 Yer => new Vector3(x, y, z); }

    /// Yürüyen, duran, kaçan, düşen mahalleliler. (İlk hâl: boş.)
    public static class Yayalar
    {
        public static readonly List<Yaya> hepsi = new List<Yaya>();
        public static void Kur() { }
        public static void Adim(float dt) { }
        /// Yayaya tokat/çarpma: komik düşer. Olay: "yayaCarp".
        public static void Dusur(Yaya y, float vx, float vz) { }
    }
}
