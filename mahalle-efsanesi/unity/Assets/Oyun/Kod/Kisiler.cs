using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Adı olan mahalleli.
    public class Kisi
    {
        public string id, ad; public float x, y, z, yon, bakYon; public Nesne n; public Iskelet s; public Poz poz = Poz.Bekle; public PozAyar ayar; public bool gizli, sahipli, konusuyor;   // sahipli: başka sistem yönetiyor (kavga, yürüyüş)
        public Func<string> etiket;         // düğme yazısı; null dönerse etkileşim yok
        public Func<IEnumerator> konus;     // E'ye basınca çalışan sahne
        public Vector3 Yer => new Vector3(x, y, z);
    }
    /// "E ile kullan" noktası. yazi null dönerse gizlidir.
    public class Nokta { public float x, z, r = 1.7f;  public Func<string> yazi; public Func<IEnumerator> sahne; public Action fn; public bool motorda, ic; public Kisi kisi; }

    public static class Kisiler
    {
        public static readonly Dictionary<string, Kisi> hepsi = new Dictionary<string, Kisi>(); public static readonly List<Nokta> noktalar = new List<Nokta>(); public static Nokta etkin;   // etkin: o an gösterilen nokta
        public static Kisi Al(string id) => hepsi.TryGetValue(id, out var k) ? k : null;
        public static Nokta NoktaEkle(Nokta n) { noktalar.Add(n); return n; }
        static readonly (string id, string ad, float x, float z, float yon)[] LISTE = {
            ("kadir", "Kumbara Kadir", -47, 4.35f, 0), ("fikret", "Usturacı Fikret", -38.6f, 4.35f, 0), ("nuri", "Veresiye Nuri", -23, 4.35f, 0), ("cemal", "Demli Cemal", -7.9f, 4.3f, 0), ("sevim", "Sevim Abla", 12.8f, 4.35f, 0), ("defne", "Defne", 26.6f, 4.4f, 0), ("selami", "Spotçu Selami", 41, 4.35f, 0), ("ramazan", "Dönerci Ramazan", 67, 4.35f, 0), ("naim", "Manav Naim", 95.6f, 4.35f, 0), ("dursun", "Kuşçu Dursun", -51, 15.6f, Mathf.PI), ("hayri", "Hayri Usta", DURAK_X - 1, DURAK_Z - 1.2f, -Mathf.PI / 2), ("ekrem", "Egzozcu Ekrem", 142.6f, 4.6f, 0), ("saban", "Zabıta Şaban", 68, 15.6f, Mathf.PI), ("tarik", "Puhu Tarık", 207.6f, 36.2f, -1.2f), ("riza", "Kırmızı Rıza", -61, 122, Mathf.PI), ("midye", "Midyeci Kaptan", 90.4f, 121.4f, Mathf.PI) };
        public static void Kur()
        {
            foreach (var (id, ad, x, z, a) in LISTE) Ekle(id, ad, Insan.Kisi[id], x, z, a);
        }
        /// Yeni kişi ve konuşma noktası ekler (çete üyesi, müşteri…). engel: içinden geçilmesin.
        public static Kisi Ekle(string id, string ad, Gorunus g, float x, float z, float yon, bool engel = true)
        {
            var k = new Kisi { id = id, ad = ad, x = x, z = z, y = Zemin(x, z), yon = yon, bakYon = yon, s = new Iskelet() }; k.n = new Nesne(ad, Insan.Ag(g), k.s.m); hepsi[id] = k; if (engel) DaireEkle(x, z, .3f, k.y + 1.8f);
            noktalar.Add(new Nokta { x = x, z = z, r = 2.5f, kisi = k, yazi = () => k.gizli || k.sahipli || k.konus == null ? null : k.etiket != null ? k.etiket() : k.ad + " ile konuş", sahne = () => Sahne(k, k.konus()) }); return k;
        }
        /// Konuşma sahnesi: kamera omuz üstüne geçer, oyuncu kilitlenir, bitince geri döner.
        public static IEnumerator Sahne(Kisi k, IEnumerator ic)
        {
            float dx = k.x - Oyuncu.x, dz = k.z - Oyuncu.z, l = Mathf.Max(.01f, Hip(dx, dz)), a = dx / l, b = dz / l; G.kilit = true; Oyuncu.hedefYon = Mathf.Atan2(a, b); Kamera.Sahne(new Vector3(Oyuncu.x - a * 1.5f + b * 1.15f, k.y + 1.95f, Oyuncu.z - b * 1.5f - a * 1.15f), new Vector3(k.x - a * .25f, k.y + 1.42f, k.z - b * .25f));
            yield return ic; G.kilit = false; Oyuncu.hedefYon = null; Kamera.SahneBit();
        }
        /// Yakındaki noktayı seçer; E'ye basılınca çalıştırır. F: motora bin.
        public static void Etkilesim()
        {
            etkin = null; if (!G.OyuncuOzgur || Oyuncu.mod == Mod.Dusme) return; if (Oyuncu.MotorYakin && Girdi.Bas(Tus.Bin)) { Oyuncu.Bin(); return; } float e = 1e9f; foreach (var n in noktalar) { if (n.ic != G.icerde || (Oyuncu.mod == Mod.Motor && !n.motorda)) continue; float d = n.kisi != null ? G.Uzak(n.kisi.x, n.kisi.z) : G.Uzak(n.x, n.z); if (d < n.r && d < e && n.yazi() != null) { e = d; etkin = n; } }
            if (etkin != null && Girdi.Bas(Tus.Etk)) { var n = etkin; etkin = null; if (n.sahne != null) Oyun.Baslat(n.sahne()); else n.fn?.Invoke(); }
        }
        public static void Adim(float dt)
        {
            foreach (var k in hepsi.Values) { float u = G.Uzak(k.x, k.z); k.n.Acik = !k.gizli && !G.icerde && u < 120; if (!k.n.Acik || k.sahipli) continue; float h = u < 4.5f ? Mathf.Atan2(Oyuncu.x - k.x, Oyuncu.z - k.z) : k.yon; k.bakYon += AciFark(k.bakYon, h) * Mathf.Min(1, dt * 5); if (u < 60) { k.s.Uygula(k.konusuyor ? Poz.Konus : k.poz, dt, k.ayar); k.n.Yaz(dt); } k.n.Koy(k.x, k.y, k.z, k.bakYon); }
        }
    }
}
