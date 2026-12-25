using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// Trafikteki araba.
    public class Araba { public Nesne n; public string tip; public float x, y, z, yon, v; public Vector3 Yer => new Vector3(x, y, z); }

    /// Şeritte giden arabalar, kavşak geçişleri, oyuncuyla temas. (İlk hâl: boş.)
    public static class Trafik
    {
        public static readonly List<Araba> arabalar = new List<Araba>();
        public static void Kur() { }
        public static void Adim(float dt) { }
    }
}
