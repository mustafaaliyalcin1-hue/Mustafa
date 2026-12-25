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
        public static void Kur() { }
        public static void Adim(float dt) { }
    }
}
