using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// Trafikteki araba.
    public class Araba
    {
        public Nesne n; public string tip; public float x, y, z, yon, v; public bool ozel; public Vector3 Yer => new Vector3(x, y, z);   // ozel: hikâye aracı, trafiğe karışmaz
        /// Özel aracı yolları izleyerek hedefe sürer; varınca true döner. Her karede çağrılır.
        public bool RotaSur(float hx, float hz, float hizi, float dt) { x = Mathf.MoveTowards(x, hx, hizi * dt); z = Mathf.MoveTowards(z, hz, hizi * dt); y = Harita.Yuk(x, z); n.Koy(x, y, z, yon); Arac.ArabaKemik(n.m, tip, 0, 0, 0, 0); n.Yaz(dt); return Harita.Hip(hx - x, hz - z) < 1; }
        public void Sil() { Trafik.arabalar.Remove(this); n.Sil(); }
    }

    /// Şeritte giden arabalar, kavşak geçişleri, oyuncuyla temas. (İlk hâl: boş.)
    public static class Trafik
    {
        public static readonly List<Araba> arabalar = new List<Araba>();
        public static void Kur() { }
        /// Hikâye aracı (çekici, zabıta arabası…): trafiğe karışmaz, çağıran sürer (RotaSur) ve siler (Sil). tip: sedan hb kamyonet dolmus taksi zabita
        public static Araba Ozel(string tip, int renk, float x, float z, float yon) { var a = new Araba { n = new Nesne("Ozel", Arac.ArabaAg(tip, renk)), tip = tip, x = x, z = z, y = Harita.Yuk(x, z), yon = yon, ozel = true }; a.n.Koy(x, a.y, z, yon); arabalar.Add(a); return a; }
        public static void Adim(float dt) { }
    }
}
