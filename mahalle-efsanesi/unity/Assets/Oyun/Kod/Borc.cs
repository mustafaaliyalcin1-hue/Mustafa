using System;
using UnityEngine;

namespace Mahalle
{
    [Serializable] public class KBorc { public int odenen, vade = 3, ceza; public bool cekildi, uyari; }

    /// Kumbara Kadir'e borç: 5 taksit, gecikme, motorun çekilmesi. (İlk hâl: yalnızca hesap.)
    public static class Borc
    {
        public const int TAKSIT = 1500, TAKSIT_N = 5, VADE_ARA = 2, VADE_SAAT = 20;
        public static bool Bitti => G.k.borc.odenen >= TAKSIT_N;
        public static bool Gecikti => !Bitti && (G.k.borc.vade < G.k.gun || (G.k.borc.vade == G.k.gun && G.k.saat >= VADE_SAAT));
        public static int KalanGun => G.k.borc.vade - G.k.gun;
        public static int Odenecek => TAKSIT + G.k.borc.ceza;
        public static void Kur() { }
        public static void Adim(float dt) { }
    }
}
