using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// Kavgadaki rakip.
    public class Rakip { public string ad; public Gorunus g; public float can = 60, x, z; public Kisi kisi; }

    /// Tokatlı, kansız, komik kavga. (İlk hâl: boş.)
    public static class Kavga
    {
        public static bool aktif; public static float can = 100;   // can: oyuncunun Haysiyet çubuğu
        /// Kavgayı başlatır; bitince(true) oyuncu kazandı.
        public static void Baslat(List<Rakip> r, Action<bool> bitince) { }
        public static void Kur() { }
        public static void Adim(float dt) { }
    }
}
