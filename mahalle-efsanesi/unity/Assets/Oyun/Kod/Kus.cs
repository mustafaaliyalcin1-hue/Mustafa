using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    [Serializable] public class KKus { public List<int> kuslar = new List<int>(); public int yem, gun, rekor; }

    /// Güvercin: Dursun'dan alınır, kümeste durur, uçurulur. (İlk hâl: boş.)
    public static class Kus
    {
        public static void Kur() { }
        public static void Adim(float dt) { }
    }
}
