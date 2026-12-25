using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    public class KediN { public Nesne n; public float x, y, z, yon, hiz; public bool sahipli, otur; public Vector3 Yer => new Vector3(x, y, z); }   // sahipli: başka sistem yönetiyor

    /// Kediler, güvercinler, martılar. (İlk hâl: boş.)
    public static class Hayvanlar
    {
        public static readonly List<KediN> kediler = new List<KediN>();
        public static void Kur() { }
        public static void Adim(float dt) { }
        /// Sahnelerde kullanılacak yeni kedi (Defne'nin Müdür'ü gibi); sahipli döner.
        public static KediN KediEkle(Rk renk, float x, float z) { var k = new KediN { n = new Nesne("Kedi", Arac.Kedi(renk)), x = x, z = z, y = Harita.Zemin(x, z), sahipli = true }; kediler.Add(k); return k; }
        /// Oyuncunun kuşlarını evin üstünde uçurur (sn saniye boyunca).
        public static void KusUcur(float sn) { }
    }
}
