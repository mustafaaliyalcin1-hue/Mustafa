using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    [Serializable] public class KYaris { public int kazanma, gun, bugun; public float enIyiBaykus, enIyiKask; }

    /// Sokak yarışları. (İlk hâl: boş.)
    public static class Yaris
    {
        public static bool aktif;
        /// cete: "baykus" ya da "kask"; bitince(sıra) 1 = kazandı, 0 = yarıda kaldı.
        public static void Baslat(string cete, Action<int> bitince) { }
        public static void Kur() { }
        public static void Adim(float dt) { }
    }
}
