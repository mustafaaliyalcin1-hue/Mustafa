using System;
using System.Collections.Generic;

namespace Mahalle
{
    [Serializable] public class KRehber { public int adim; }

    /// Başlangıç rehberi (7 adım) ve bilinen yerler. (İlk hâl: yalnızca yerler.)
    public static class Rehber
    {
        public static readonly Dictionary<string, (float x, float z, string ad)> yerler = new Dictionary<string, (float, float, string)> {
            { "bakkal", (-23, 6, "Bakkal Nuri") }, { "kafe", (12.8f, 6, "Tombik Kafe") }, { "durak", (7.4f, 20.3f, "Motor taksi durağı") }, { "cay", (-7.9f, 6, "Çay ocağı") }, { "cesme", (28, 38.8f, "Çeşme") }, { "kadir", (-47, 6, "Kumbara Kadir") }, { "defne", (26.6f, 6, "Defne") }, { "ekrem", (142.6f, 6.2f, "Egzozcu Ekrem") },
            { "selami", (41, 6, "Spotçu Selami") }, { "dursun", (-51, 14, "Kuşçu Dursun") }, { "fikret", (-38.6f, 6, "Berber") }, { "tarik", (207, 37, "Baykuşlar") }, { "riza", (-61, 120, "Kırmızı Kasklılar") }, { "ev", (-31, -102.6f, "Evin") }, { "zabita", (68, 14, "Zabıta") }, { "doner", (67, 6, "Dönerci Ramazan") }, { "manav", (95.6f, 6, "Manav Naim") }, { "midye", (90.4f, 119.6f, "Midyeci Kaptan") } };
        public static void Kur() { }
        /// Yolu gösterir; iş sürüyorsa göstermez, uyarır.
        public static void Git(string id) { if (G.isAdi != null) { Arayuz.KisaMesaj("Önce elindeki işi bitir."); return; } var y = yerler[id]; Hedef.Koy(y.x, y.z, y.ad, true); }
        /// Rehberin şu anki adımı (gösterge yazar); yoksa null.
        public static GorevYazi? Yazi() => null;
        public static void Adim(float dt) { }
    }
}
