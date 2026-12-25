using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// Gidilecek yer: haritada rota, dünyada işaret. Tek hedef vardır.
    public static class Hedef
    {
        public static bool var; public static float x, z; public static string ad; public static bool elle, rehber; public static List<Vector2> rota; public static float uzaklik;   // uzaklik: yol boyu (m)
        /// is: iş hedefi (oyuncu haritadan değiştiremez) · elle: haritadan/telefondan seçildi · rehber: başlangıç rehberi
        public static void Koy(float hx, float hz, string hAd, bool el = false, bool rh = false) { var = true; x = hx; z = hz; ad = hAd; elle = el; rehber = rh; rota = Harita.Rota(Oyuncu.x, Oyuncu.z, x, z); }
        public static void Sil() { var = false; rota = null; elle = rehber = false; }
    }
    /// Köşedeki yuvarlak harita ve 3B hedef işareti. (İlk hâl: boş.)
    public static class MiniHarita
    {
        /// Haritada geçici nokta (kedi, rakip…): her karede eklenir, kare sonunda silinir.
        public static readonly List<(float x, float z, Color32 renk)> ekNokta = new List<(float, float, Color32)>();
        public static void Kur() { }
        public static void Adim(float dt) { ekNokta.Clear(); }
    }
}
