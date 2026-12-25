using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    [Serializable] public class KDefne { public int asama, puan, sonKonusma, sonHediye, sonGun; public bool mama, cicek, kedi; public List<int> cevap = new List<int>(); }

    /// Defne ile tanışma ve ilk 3 aşama. (İlk hâl: boş.)
    public static class Defne
    {
        public static void Kur() { }
        public static void Adim(float dt) { }
    }
}
