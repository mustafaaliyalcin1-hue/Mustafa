using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    [Serializable] public class KZabita { public float yildiz; public int ceza; }

    /// Zabıta ve aranma yıldızı (0–3). (İlk hâl: boş.)
    public static class Zabita
    {
        public static float Yildiz => G.k.zabita.yildiz;
        /// Suç bildirir: puan yıldız ekler, neden ekranda yazar.
        public static void Suc(float puan, string neden) { }
        public static void Sifirla() => G.k.zabita.yildiz = 0;
        public static void Kur() { }
        public static void Adim(float dt) { }
    }
}
