using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    [Serializable] public class KEv { public List<string> esya = new List<string>(); }

    /// Oyuncunun gecekondusu: içerisi, yatak, eşya yerleştirme. (İlk hâl: boş.)
    public static class Ev
    {
        public const float ZEMIN = 200;   // evin içi dünyanın 200 m üstünde kurulur
        /// Ev içi çarpışma (Oyuncu, G.icerde iken Harita.Carp yerine bunu çağırır) ve kameranın odada tutulması.
        public static void Carp(ref float x, ref float z, float r) { }
        public static void KameraSinir(ref Vector3 p) { }
        public static void Kur() { }
        public static void Adim(float dt) { }
    }
}
