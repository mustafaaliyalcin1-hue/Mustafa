using System;
using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    public enum Tus { Etk, Bin, Kam, Tel, Harita, Korna, Tokat, Kacin, Zipla, Geri, Onay }

    /// Klavye, fare, dokunma ve kumanda tek yerde toplanır. Başka hiçbir dosya UnityEngine.Input okumaz.
    public static class Girdi
    {
        public static Vector2 yon, bak;             // yon: x sağ, y ileri (−1..1) · bak: bu karedeki bakış farkı (radyan; x sağa +, y aşağı +)
        public static float gaz, fren;              // 0..1
        public static bool kos, teker, drift, denSol, denSag, mobil;
        public static int rakam;                    // bu karede basılan 1–9, yoksa 0
        // Ekrandaki düğmeler ve deneme betiği bunları doldurur; klavyeyle birleşir.
        public static Vector2 sYon; public static float sGaz, sFren; public static bool sKos, sTeker, sDrift, sDenSol, sDenSag;
        public static Action oto;                   // deneme sürücüsü: her karede çağrılır, alanları doğrudan yazabilir
        static readonly HashSet<Tus> bas = new HashSet<Tus>();

        public static void Kur() { mobil = Kopru.Dokunmatik(); }
        /// Tuşa bu karede basıldıysa true döner ve basışı tüketir.
        public static bool Bas(Tus t) => bas.Remove(t);
        public static bool Bakti(Tus t) => bas.Contains(t);
        public static void Ver(Tus t) => bas.Add(t);
        /// Düğme yazılarında gösterilecek tuş adı ("E", kumandada "A"). Dokunmatikte boş.
        public static string TusAd(Tus t) => mobil ? "" : t == Tus.Etk ? "E" : t == Tus.Bin ? "F" : t == Tus.Tel ? "T" : t == Tus.Kam ? "V" : t == Tus.Harita ? "M" : t == Tus.Korna ? "H" : t == Tus.Tokat ? "J" : t == Tus.Kacin ? "K" : t == Tus.Zipla ? "Boşluk" : t == Tus.Geri ? "Esc" : "Enter";
        public static void FareBirak() { Cursor.lockState = CursorLockMode.None; Cursor.visible = true; }
        static float E(KeyCode a, KeyCode b) => Input.GetKey(a) || Input.GetKey(b) ? 1 : 0;
        static void T(KeyCode k, Tus t) { if (Input.GetKeyDown(k)) bas.Add(t); }
        public static void Adim(float dt)
        {
            T(KeyCode.E, Tus.Etk); T(KeyCode.F, Tus.Bin); T(KeyCode.V, Tus.Kam); T(KeyCode.T, Tus.Tel); T(KeyCode.Tab, Tus.Tel); T(KeyCode.M, Tus.Harita); T(KeyCode.H, Tus.Korna); T(KeyCode.J, Tus.Tokat); T(KeyCode.K, Tus.Kacin); T(KeyCode.Space, Tus.Zipla); T(KeyCode.Escape, Tus.Geri); T(KeyCode.Return, Tus.Onay);
            for (int i = 1; i <= 9; i++) if (Input.GetKeyDown(KeyCode.Alpha0 + i) || Input.GetKeyDown(KeyCode.Keypad0 + i)) rakam = i;
            float x = E(KeyCode.D, KeyCode.RightArrow) - E(KeyCode.A, KeyCode.LeftArrow) + sYon.x, y = E(KeyCode.W, KeyCode.UpArrow) - E(KeyCode.S, KeyCode.DownArrow) + sYon.y; yon = Vector2.ClampMagnitude(new Vector2(x, y), 1);
            gaz = Mathf.Max(E(KeyCode.W, KeyCode.UpArrow), sGaz); fren = Mathf.Max(E(KeyCode.S, KeyCode.DownArrow), sFren); bool sh = Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift); kos = sh || sKos; teker = sh || sTeker; drift = Input.GetKey(KeyCode.Space) || sDrift; denSol = Input.GetKey(KeyCode.Q) || sDenSol; denSag = Input.GetKey(KeyCode.R) || sDenSag;
            if (Input.GetMouseButton(0) || Cursor.lockState == CursorLockMode.Locked) bak += new Vector2(Input.GetAxis("Mouse X"), -Input.GetAxis("Mouse Y")) * .05f * G.ayar.hassas;
            oto?.Invoke();
            if (!G.OyuncuOzgur) { yon = default; gaz = fren = 0; kos = teker = drift = denSol = denSag = false; foreach (var t in new[] { Tus.Bin, Tus.Zipla, Tus.Tokat, Tus.Korna, Tus.Kacin }) bas.Remove(t); if (G.UiAcik) bak = default; }
        }
        public static void KareSonu() { bas.Clear(); rakam = 0; bak = default; }
    }
}
