using System;
using System.Collections;
using UnityEngine;

namespace Mahalle
{
    [Serializable] public class KYasam { public int uyku, bayilma; }

    /// Zaman, açlık, susuzluk, uyku; yemek yerleri, çeşme, banklar. (İlk hâl: yalnızca saat.)
    public static class Yasam
    {
        public const float SAAT_SN = 36;   // bir oyun saati kaç gerçek saniye
        public static void Kur() { }
        /// Saati ilerletir; "saatBasi" ve "yeniGun" olaylarını yayar.
        public static void ZamanGec(float saat) { var k = G.k; int e = (int)k.saat; k.saat += saat; while (k.saat >= 24) { k.saat -= 24; k.gun++; Olay.Yay("yeniGun"); } if ((int)k.saat != e) Olay.Yay("saatBasi", (int)k.saat); }
        /// Tokluk/su/uyku ekler (0–100 arası kalır).
        public static void Ye(float tok, float su, float uyku) { var k = G.k; k.tok = Mathf.Clamp(k.tok + tok, 0, 100); k.su = Mathf.Clamp(k.su + su, 0, 100); k.uyku = Mathf.Clamp(k.uyku + uyku, 0, 100); }
        /// Yeme içme / alışveriş penceresi. yer: bakkal cay kafe doner manav midye. Satıcının konuşmasından "yield return" ile çağrılır.
        public static IEnumerator Alisveris(string yer) { yield break; }
        /// Uyku sahnesi. ev: yatakta (daha iyi dinlendirir).
        public static IEnumerator Uyu(bool ev) { yield break; }
        public static void Adim(float dt) { ZamanGec(dt / SAAT_SN); }
    }
}
