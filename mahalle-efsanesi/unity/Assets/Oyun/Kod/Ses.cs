using UnityEngine;

namespace Mahalle
{
    /// Bütün sesler kodla üretilir (AudioClip.Create). (İlk hâl: sessiz; sahibi doldurur.)
    /// Adlar: tik sec para gider iyi kotu zil unvan adim sicra dustu carp tokat iska cam sik su ye korna dut duduk miyav kanat makas geri basla kalp mesaj kapi alkis
    public static class Ses
    {
        public static void Kur() { }
        /// Sesi çalar. yer verilirse uzaklığa göre kısılır ve sağa/sola yerleşir.
        public static void Cal(string ad, float guc = 1, Vector3? yer = null) { }
        /// Konuşurken çıkan komik mırıltı (sözcük değil). tohum: kişiye özgü ses rengi, sn: süre.
        public static void Mirilti(int tohum, float sn) { }
        /// Oyuncunun motoru: devir 0..1, gaz 0..1, kay (lastik ciyaklaması) 0..1. Her karede çağrılır.
        public static void MotorSesi(bool acik, float devir, float gaz, float kay) { }
        /// Ayarlardaki ses/müzik düzeyi değişince.
        public static void Duzey() { }
        public static void Adim(float dt) { }
    }
}
