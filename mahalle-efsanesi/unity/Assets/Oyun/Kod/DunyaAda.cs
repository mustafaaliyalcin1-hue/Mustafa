using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Martı Adası: asma köprü, iskele, meydan, beyaz evler, spor alanı, zeytinlik, bağ, bostan, tepe ve deniz feneri. Oyunların yerinde duran eşyası da burada (yerler oyun sınıflarındaki sabitlerle aynı).
    public static partial class Dunya
    {
        /// Bostanın köşesi ve göz boyu; trambolinin, potanın, bowling yolunun ve masanın yeri.
        public const float BOS_X = 136, BOS_Z = 372, BOS_A = 5; public static readonly Vector2 TRAM = new Vector2(253, 314), POTA = new Vector2(254.5f, 275), YOL_B = new Vector2(268, 260), MASA = new Vector2(255, 286), BALON = new Vector2(282, 380), IP = new Vector2(160, 264), MANGAL = new Vector2(230, 238);
        /// Mini golf: üç yolun orta çizgisi; yol GOLF_Z0'dan GOLF_Z1'e, yarım eni 1,4 m. Delikler golf sınıfıyla aynı yerde.
        public static readonly float[] GOLF_X = { 281, 287, 293 }; public const float GOLF_Z0 = 260, GOLF_Z1 = 274, GOLF_W = 1.4f; public static readonly Vector2[] GOLF_D = { new Vector2(281, 272.4f), new Vector2(286.2f, 272.6f), new Vector2(293.7f, 272.4f) };
        static readonly Dukkan[] AdaDukkan = { new Dukkan { id = "adacay", tabela = "MARTI ÇAY BAHÇESİ", alt = "Martı simidini kaparsa sorumlu değiliz", x = 135, z = 284, w = 14, yon = Mathf.PI, d = 10, kat = 1, renk = 0xf3efe4, tab = 0x1f6f8b, yazi = 0xffffff }, new Dukkan { id = "adafirin", tabela = "ADA FIRINI", alt = "Ekmek vapurla gelir, simit bizden", x = 149, z = 284, w = 12, yon = Mathf.PI, d = 10, kat = 2, renk = 0xf6ead2, tab = 0x8a4b1f, yazi = 0xffe9c0 }, new Dukkan { id = "adabalik", tabela = "BALIKÇI DALGIN", alt = "Balığı değil, oltayı unutur", x = 163, z = 284, w = 13, yon = Mathf.PI, d = 10, kat = 2, renk = 0xe4eef2, tab = 0x174a6e, yazi = 0xffffff } };

        static void AdaArazi(Dictionary<int, Yapi> m)
        {
            const float A = 5; float N1(float x, float z) => Mathf.Sin(x * .13f + z * .07f) * Mathf.Cos(z * .11f - x * .05f);
            Rk Kl(float x, float z) { float d = AdaUzak(x, z), h = Taban(x, z), t = Hip(x - TEPE_X, z - TEPE_Z), f = Hip(x - FENER_X, z - FENER_Z); Rk kum = Rk.Karis(0xe9d3a0, 0xb9965f, Yum(-4, 4, d)), ot = Rk.Karis(0x8fae58, 0x71964a, .5f + .5f * N1(x, z)); ot = Rk.Karis(ot, 0xb0a56c, .22f + .2f * N1(z, x)); ot = Rk.Karis(ot, 0x5f8a45, Yum(10, 24, h) * .7f); if (z > 404) ot = Rk.Karis(ot, 0x9a8f7c, Yum(-30, -14, d) * .8f); ot = Rk.Karis(ot, 0x9d9282, Yum(17, 8, f) * .85f); if (t < 5) ot = Rk.Karis(0xb79a68, ot, Yum(3, 5, t)); return Rk.Karis(ot, kum, z > 404 ? Yum(-10, -5, d) : f < 20 ? Yum(-9, -5, d) : Yum(-19, -14, d)); }
            for (float x = 40; x < 385; x += A) for (float z = 215; z < 465; z += A)
                {
                    if (Mathf.Min(AdaUzak(x, z), AdaUzak(x + A, z + A)) > 12) continue; int k = 5000 + Mathf.FloorToInt((x + 330) / 110) + 100 * Mathf.FloorToInt((z + 330) / 110); if (!m.TryGetValue(k, out var y)) m[k] = y = new Yapi { lamba = Lamba }; float d = AdaUzak(x + A / 2, z + A / 2);
                    y.desen = d > -16 ? 10 : 6; float X = x + A, Z = z + A; Vector3 AD = V(x, AraziY(x, Z), Z), BD = V(X, AraziY(X, Z), Z), BC = V(X, AraziY(X, z), z), AC = V(x, AraziY(x, z), z); Rk a = Kl(x, Z), b = Kl(X, Z), c = Kl(X, z), e = Kl(x, z); y.Uc(AD, BD, BC, a, b, c); y.Uc(AD, BC, AC, a, c, e);
                }
        }

        static void Ada()
        {
            var r = new Zar(9091); Kopru_(r); AdaIskele(r); Meydan(r); Koy(r); SporAlani(r); Zeytinlik(r); Bag(r); Bostan(r); Tepe(r); FenerYap(r); AdaKiyi(r);
        }

        // ---- Köprü
        static void Kopru_(Zar r)
        {
            const float X = KOPRU_X, Z0 = 116, Z1 = 246, T0 = 154, T1 = 210, TY = 19.5f; Rk kir = 0xc4452f, bet = 0xb9b2a4, cz = 0xe6e2d4; sd = 5; Serit(X - YOL, X + YOL, Z0, Z1, .05f, Asfalt); sd = 0; foreach (int s in YON) { Serit(Mathf.Min(X + s * YOL, X + s * 6.5f), Mathf.Max(X + s * YOL, X + s * 6.5f), Z0, Z1, .18f, Kaldirim); if (s > 0) Bordur(X + YOL, Z1, X + YOL, Z0); else Bordur(X - YOL, Z0, X - YOL, Z1); }
            for (float z = Z0 + 6; z < Z1 - 6; z += 4.5f) Serit(X - .07f, X + .07f, z, z + 2, .065f, cz);
            for (float z = 122; z < 244; z += 4)
            {
                float a = Kopru(X, z), b = Kopru(X, z + 4), e = -Mathf.Atan2(b - a, 4), L = Hip(4, b - a) + .03f; var y = Y(X, z); y.At(X, (a + b) / 2, z + 2, V(e, 0, 0), () => { y.Kutu(0, -.42f, 0, 13.3f, .8f, L, bet, new Ay { alt = bet * .6f }); foreach (int s in YON) { y.Kutu(s * 6.62f, -.02f, 0, .22f, .5f, L, kir); y.Kutu(s * 6.55f, 1.12f, 0, .1f, .09f, L, kir); y.Kutu(s * 6.55f, .72f, 0, .05f, .05f, L, 0xe8e4d8); y.Kutu(s * 6.55f, .45f, 0, .05f, .05f, L, 0xe8e4d8); foreach (float q in new[] { -1f, 1f }) y.Kutu(s * 6.55f, .65f, q, .08f, 1, .08f, kir); } });
                foreach (int s in YON) KutuEkle(Mathf.Min(X + s * 6.42f, X + s * 6.72f), z, Mathf.Max(X + s * 6.42f, X + s * 6.72f), z + 4, Mathf.Max(a, b) + 1.25f);
            }
            foreach (float z in new[] { 130f, 182f, 234f }) { float h = Kopru(X, z); var y = Y(X, z); y.desen = 11; y.Kutu(X, (h - .8f - 5) / 2, z, 9, h - .8f + 5, 1.5f, bet, new Ay { alt = bet * .55f }); y.Kutu(X, h - 1.2f, z, 12, .8f, 1.9f, bet * .9f); y.desen = 0; }
            foreach (float z in new[] { T0, T1 })
            {
                float h = Kopru(X, z); var y = Y(X, z); foreach (int s in YON) { y.Kutu(X + s * 7.5f, (TY - 5) / 2, z, 1.1f, TY + 5, 1.5f, kir, new Ay { alt = kir * .7f, tx = .8f, tz = .8f }); y.Kutu(X + s * 7.5f, -2.6f, z, 2.6f, 3, 3, bet, new Ay { alt = bet * .6f }); y.Isik(1, .1f); y.Kure(X + s * 7.5f, TY + .3f, z, .24f, .24f, .24f, 0xff5a4a, new Ay { s = 7, t = 5 }); y.Isik(0, 0); }
                y.Kutu(X, h - 1.3f, z, 14, .9f, 1.2f, kir * .85f); y.Kutu(X, h + 7.2f, z, 14.2f, .8f, .9f, kir); y.Kutu(X, TY - 1.2f, z, 13.4f, 1, .9f, kir); foreach (int s in YON) y.Boru(X - s * 6.6f, h + 7.6f, z, X + s * 6.6f, TY - 1.7f, z, .16f, kir * .9f, 5);
            }
            float Kablo(float z) => z < T0 ? Mathf.Lerp(Kopru(X, 124) + 1.2f, TY, Mathf.Pow((z - 122) / (T0 - 122), 1.25f)) : z > T1 ? Mathf.Lerp(Kopru(X, 242) + 1.2f, TY, Mathf.Pow((244 - z) / (244 - T1), 1.25f)) : Mathf.Lerp(8.3f, TY, Mathf.Pow((z - 182) / 28, 2));
            for (float z = 122; z < 244; z += 4) foreach (int s in YON) { float b = Mathf.Min(z + 4, 244); var y = Y(X, z); y.Boru(X + s * 7.1f, Kablo(z), z, X + s * 7.1f, Kablo(b), b, .13f, 0xe8e4d8, 5); if (z > 126 && z < 240) y.Boru(X + s * 7.1f, Kablo(z), z, X + s * 6.75f, Kopru(X, z), z, .035f, 0xd8d4c8, 3); if (((int)z / 4) % 3 == 0) { y.Isik(1, .08f); y.Kure(X + s * 7.1f, Kablo(z) + .2f, z, .12f, .12f, .12f, 0xffe2a0, new Ay { s = 5, t = 3 }); y.Isik(0, 0); } }
            void Pano(float x, float z, float a, string s, string alt) { float h = Zemin(x, z); var y = Y(x, z); y.At(x, h, z, a, () => { foreach (int q in YON) y.Boru(q * 2.1f, 0, -.05f, q * 2.1f, 3.4f, -.05f, .07f, 0x5a4a3a, 6); }); Tabela(s, 0x1f5f8b, 0xffffff, alt, x, h + 2.7f, z, 4.8f, 1.3f, a); foreach (int q in YON) DaireEkle(x + q * 2.1f * Mathf.Cos(a), z, .1f, h + 3.4f); }
            Pano(168, 121.6f, Mathf.PI, "MARTI KÖPRÜSÜ", "Martı Adası 130 m · Martıya simit serbest"); Pano(189, 240.5f, Mathf.PI, "MARTI ADASI", "Nüfus: 214 insan, 9.000 martı"); Pano(166.5f, 240.5f, 0, "MARTI KÖPRÜSÜ", "Mahalleye dönüş. Borçlar orada bekliyor");
        }

        static void AdaIskele(Zar r)
        {
            for (float x = AISK_X0; x < 111.6f; x += .6f) { bool su = x < 96; float h = su ? 0 : Taban(x, AISK_Z) - .04f; Y(x, AISK_Z).Kutu(x, .06f + h, AISK_Z, .52f, .08f, ISKELE_W, r.F() < .5f ? 0xa8713f : 0x96633a); }
            for (float x = AISK_X0 + 1; x < 94; x += 6) foreach (float q in new[] { -2.3f, 2.3f }) { var y = Y(x, AISK_Z); y.Silindir(x, -1.6f, AISK_Z + q, .14f, .14f, 4.6f, 7, 0x6b4a30); if (x < 88) { y.Kutu(x + 3, 1, AISK_Z + q, 6, .1f, .12f, 0x8a5c38); y.Kutu(x + 3, .58f, AISK_Z + q, 6, .05f, .05f, 0x8a5c38); } }
            { var y = Y(98, 281); y.At(99, Yuk(99, 281.5f), 281.5f, () => { y.Kutu(0, 1.2f, 0, 4, 2.4f, 3, 0xf3efe4, new Ay { alt = 0xcfc9ba }); y.Cati(0, 2.4f, 0, 4.6f, 1, 3.6f, 0x2f7fae); y.Kutu(0, 1.4f, -1.52f, 1.6f, 1, .06f, 0x2b4552); y.Kutu(0, .85f, -1.62f, 1.9f, .08f, .4f, 0x8a5c38); }); KutuEkle(97, 280, 101, 283, 4); Tabela("ADA İSKELESİ", 0x2f7fae, 0xffffff, "Vapur gelince vapur gelir", 99, Yuk(99, 281) + 2.15f, 279.9f, 3.4f, .7f, Mathf.PI); }
            void Kayik(float x, float z, float a, Rk k) { var w = Y(x, z); w.At(x, DENIZ + .15f, z, a, () => { w.Kutu(0, .15f, 0, 1.2f, .7f, 3.4f, k, new Ay { tx = 1.35f, tz = 1.15f, ust = 0x7a5230 }); w.Kutu(0, .15f, 2.1f, .7f, .6f, 1, k, new Ay { tx = .8f, tz = .6f, oz = .1f }); w.Kutu(0, .3f, 0, 1.66f, .08f, 3.92f, 0xf2ede0, new Ay { tabansiz = true }); w.Kutu(0, .56f, 0, 1.7f, .08f, .3f, 0xd9b98a); }); }
            Kayik(74, 296, .5f, 0x2f7fc0); Kayik(80, 302, 1.3f, 0xe8b92b); Kayik(70, 250, -.6f, 0xc8402f);
        }

        // ---- Meydan
        static void Meydan(Zar r)
        {
            var b = BlokKutu(4, 6); Rk t1 = 0xd8cdb6, t2 = 0xc6b99e; sd = 11; Serit(b.x0, b.x1, b.z0, b.z1, .06f, (x, z) => ((Mathf.FloorToInt(x / 2.4f) + Mathf.FloorToInt(z / 2.4f)) & 1) != 0 ? t1 : t2, 2.4f, 2.4f); sd = 0; foreach (var d in AdaDukkan) Bina(d.x, d.z, true, d.w, d.d, d.kat, d.renk, true, r, d);
            // dev martı heykeli: "Simit Kapan"
            { var y = Y(146, 268); float h = Zemin(146, 268); y.desen = 11; y.Silindir(146, h + .5f, 268, 2.1f, 1.8f, 1, 10, 0xb9b0a0); y.desen = 0; y.At(146, h + 1, 268, Mathf.PI, () => { y.parlak = .3f; y.Kure(0, 1.75f, 0, .8f, .85f, 1.35f, 0xf6f4ee); y.Kure(0, 2.75f, .95f, .5f, .52f, .52f, 0xffffff); y.Silindir(0, 2.68f, 1.62f, .15f, .02f, .55f, 8, 0xf2b02c, Kay(1.57f, 0, 0)); foreach (int s in YON) { y.Kure(s * .24f, 2.86f, 1.33f, .08f, .09f, .06f, 0x16181c, new Ay { s = 8, t = 6 }); y.Kure(s * .82f, 1.9f, -.25f, .2f, .55f, 1.2f, 0xa9b4bd); y.Boru(s * .3f, .95f, 0, s * .3f, 0, .1f, .08f, 0xf2b02c, 6); y.Kutu(s * .3f, .04f, .25f, .35f, .08f, .5f, 0xf2b02c); } y.Simit(0, 2.62f, 2, .3f, .1f, .1f, 14, 7, 0xb5702c, V(.4f, 0, 0)); y.parlak = 0; }); DaireEkle(146, 268, 2.1f, h + 4); Tabela("SİMİT KAPAN ANITI", 0x4a3f35, 0xffd97a, "1987'den beri aynı simit", 146, h + .55f, 265.9f, 2.6f, .6f, Mathf.PI); }
            foreach (var q in new[] { V(138, 262, 0), V(154, 274, Mathf.PI), V(138, 274, Mathf.PI) }) Bank(q.x, q.y, q.z); foreach (var (x, z) in new[] { (127f, 259f), (169f, 259f), (127f, 278f), (169f, 279f) }) Agac(x, z, 1.05f, 0, r);
            for (int i = 0; i < 3; i++) { float x = 130.5f + i * 3.6f, z = 281; var y = Y(x, z); float h = Zemin(x, z); y.Silindir(x, h + .37f, z, .05f, .07f, .74f, 7, 0x3b3f45); y.Silindir(x, h + .76f, z, .5f, .5f, .05f, 14, 0xf3efe4); foreach (int s in YON) { y.Kutu(x + s * .85f, h + .44f, z, .4f, .06f, .4f, 0x2f7fae); y.Kutu(x + s * 1.03f, h + .72f, z, .05f, .5f, .4f, 0x2f7fae); foreach (int q in YON) y.Boru(x + s * .85f + q * .16f, h, z + .15f, x + s * .85f + q * .16f, h + .44f, z + .15f, .02f, 0x3b3f45, 4); } foreach (int s in YON) y.Silindir(x + s * .2f, h + .83f, z, .04f, .03f, .1f, 7, 0xb3261e); DaireEkle(x, z, .55f, h + 1); }
            // çamaşır ipi gibi asılmış ampuller
            for (int k = 0; k < 2; k++) for (int i = 0; i < 12; i++) { float z = 260 + k * 14, a = 127.4f + i * 3.45f, e = a + 3.45f; float H(float x) => Zemin(x, z) + 4.2f - Mathf.Sin((x - 127.4f) / 41.4f * Mathf.PI) * .9f; var y = Y(a, z); y.Boru(a, H(a), z, e, H(e), z, .018f, 0x2b2724, 3); y.Isik(1, .06f); y.Kure(e, H(e) - .12f, z, .09f, .11f, .09f, new Rk[] { 0xffd27a, 0xff8a6a, 0x8ad0ff, 0xb8f08a }[i % 4], new Ay { s = 6, t = 4 }); y.Isik(0, 0); }
        }
        // ---- Beyaz evler
        static void Koy(Zar r)
        {
            Rk[] bz = { 0xf6f3ea, 0xf1ece0, 0xf8f4e4, 0xe9eff2, 0xf4e9d4 }; foreach (int j in new[] { 6, 7 }) { var b = BlokKutu(5, j); foreach (bool tepe in new[] { true, false }) { float x = b.x0 + .4f, z = tepe ? b.z0 + .3f : b.z1 - .3f; while (x < b.x1 - 8) { float w = 9 + r.F() * 3.5f; if (b.x1 - x - w < 8.6f) w = Mathf.Min(b.x1 - x - .3f, 15); Bina(x + w / 2, z, tepe, w, 9 + r.F() * 2, 1 + r.N(2), r.Sec(bz), r.F() < .35f, r); x += w + 1 + r.F() * 1.6f; } } Bahce(b, r); }
            for (int i = 0; i < 16; i++) { float x = 187 + (i % 8) * 6.2f, z = i < 8 ? 255.4f : 296.7f; if (Dolu_(x, z)) continue; var y = Y(x, z); Saksi(y, x, Zemin(x, z), z, 1.1f, r.Sec<Rk>(0xd8336a, 0xe8689a, 0xb52a6a)); }
        }
        static bool Dolu_(float x, float z) { float a = x, b = z; return Carp(ref a, ref b, .35f) != default; }

        // ---- Spor alanı
        static void SporAlani(Zar r)
        {
            float P(float x, float z) => Zemin(x, z); // basket
            { float X = POTA.x, Z = POTA.y, h = P(X, Z - 5); Rk sa = 0x2f7f8b, cz = 0xf4efe2; Serit(X - 7, X + 7, 257.6f, Z + 1.4f, .07f, sa, 3.5f, 3.6f); void Cz(float a, float b, float c, float d) => Serit(a, b, c, d, .085f, cz, 9, 9); Cz(X - 7, X + 7, 257.6f, 257.7f); Cz(X - 7, X - 6.9f, 257.6f, Z + 1.4f); Cz(X + 6.9f, X + 7, 257.6f, Z + 1.4f); Cz(X - 7, X + 7, Z + 1.3f, Z + 1.4f); Cz(X - 2.4f, X - 2.3f, Z - 4.6f, Z + 1.3f); Cz(X + 2.3f, X + 2.4f, Z - 4.6f, Z + 1.3f); Cz(X - 2.4f, X + 2.4f, Z - 4.6f, Z - 4.5f);
                var y = Y(X, Z); y.At(X, h, Z, () => { y.Boru(0, 0, 1.7f, 0, 3.1f, 1.7f, .1f, 0x3b3f45, 8); y.Boru(0, 3.05f, 1.7f, 0, 3.35f, .5f, .07f, 0x3b3f45, 6); y.Kutu(0, 3.45f, .42f, 1.8f, 1.1f, .06f, 0xf6f4ee); foreach (int s in YON) { y.Kutu(s * .3f, 3.32f, .385f, .05f, .45f, .01f, 0xc8402f); } y.Kutu(0, 3.54f, .385f, .64f, .05f, .01f, 0xc8402f); y.Kutu(0, 3.1f, .385f, .64f, .05f, .01f, 0xc8402f); y.Simit(0, 3.05f, 0, .24f, .02f, .02f, 20, 6, 0xf0642a); y.Kutu(0, 3.05f, .32f, .12f, .05f, .16f, 0xf0642a); for (int i = 0; i < 10; i++) { float a = i * TAU / 10, b = a + .3f; y.Boru(Mathf.Sin(a) * .235f, 3.04f, Mathf.Cos(a) * .235f, Mathf.Sin(b) * .14f, 2.62f, Mathf.Cos(b) * .14f, .008f, 0xf6f4ee, 3); } }); DaireEkle(X, Z + 1.7f, .2f, h + 4); }
            // bowling: iki yol, üstü tente
            { float X = YOL_B.x, Z = YOL_B.y, h = P(X, Z); foreach (float q in new[] { 0f, 3.2f }) { var y = Y(X + q, Z + 8); y.parlak = .35f; for (int i = 0; i < 7; i++) y.Kutu(X + q - .6f + i * .2f, h + .06f, Z + 10, .195f, .12f, 19, i % 2 == 0 ? 0xd9a566 : 0xcf9a5a); y.parlak = 0; foreach (int s in YON) { y.Kutu(X + q + s * .86f, h + .02f, Z + 10, .3f, .05f, 19, 0x3b3f45); y.Kutu(X + q + s * 1.1f, h + .14f, Z + 10, .16f, .28f, 19, 0x7a4a26); } y.Kutu(X + q, h + 1, Z + 20.1f, 2.5f, 2, .3f, 0x5b1f2a); y.Kutu(X + q, h + 2.2f, Z + 19.6f, 2.5f, .5f, 1.4f, 0xc8402f); foreach (int s in YON) y.Kutu(X + q + s * 1.2f, h + 1, Z + 19.3f, .12f, 2, 1.7f, 0x7a4a26); KutuEkle(X + q - 1.25f, Z + 1.4f, X + q + 1.25f, Z + 20.4f, h + .3f); } KutuEkle(X - 1.3f, Z + 18.4f, X + 4.5f, Z + 20.4f, h + 2.5f); Tabela("SOKAK BOWLİNGİ", 0x5b1f2a, 0xffd97a, "Ayakkabı kiralamıyoruz, terlik serbest", X + 1.6f, h + 3.05f, Z + 19, 5.4f, 1, Mathf.PI); foreach (int s in YON) Y(X, Z).Boru(X + 1.6f + s * 2.5f, h, Z + 19.1f, X + 1.6f + s * 2.5f, h + 3.5f, Z + 19.1f, .06f, 0x3b3f45, 6); }
            // masa tenisi
            { float X = MASA.x, Z = MASA.y, h = P(X, Z); var y = Y(X, Z); y.parlak = .3f; y.Kutu(X, h + .75f, Z, 1.53f, .04f, 2.74f, 0x1f5f8b); y.parlak = 0; foreach (float q in new[] { -.75f, 0, .75f }) y.Kutu(X + q, h + .773f, Z, q == 0 ? .012f : .03f, .004f, 2.74f, 0xffffff); foreach (int s in YON) { y.Kutu(X, h + .773f, Z + s * 1.355f, 1.53f, .004f, .03f, 0xffffff); foreach (int q in YON) y.Boru(X + q * .6f, h, Z + s * 1, X + q * .6f, h + .75f, Z + s * 1, .03f, 0x3b3f45, 5); y.Kutu(X + s * .84f, h + .85f, Z, .02f, .17f, .03f, 0x2b2724); } y.Kutu(X, h + .85f, Z, 1.68f, .15f, .012f, 0xe8ecef); y.Kutu(X, h + .925f, Z, 1.68f, .02f, .02f, 0xffffff); KutuEkle(X - .77f, Z - 1.37f, X + .77f, Z + 1.37f, h + 1); Serit(X - 3, X + 3, Z - 4.4f, Z + 4.4f, .07f, 0xb35a3c, 3, 3); }
            // mini golf
            for (int i = 0; i < 3; i++)
            {
                float X = GOLF_X[i], h = P(X, GOLF_Z0), W = GOLF_W, zm = (GOLF_Z0 + GOLF_Z1) / 2; var y = Y(X, zm); y.desen = 6; y.Kutu(X, h + .03f, zm, W * 2, .06f, GOLF_Z1 - GOLF_Z0, 0x4f9a4a); y.desen = 0; foreach (int s in YON) y.Kutu(X + s * (W + .08f), h + .09f, zm, .16f, .18f, GOLF_Z1 - GOLF_Z0 + .32f, 0xf3efe4); foreach (float z in new[] { GOLF_Z0 - .08f, GOLF_Z1 + .08f }) y.Kutu(X, h + .09f, z, W * 2 + .32f, .18f, .16f, 0xf3efe4); var d = GOLF_D[i]; y.Silindir(d.x, h + .064f, d.y, .15f, .15f, .01f, 16, 0x16181c); y.Boru(d.x + .02f, h + .06f, d.y + .1f, d.x + .02f, h + 1.7f, d.y + .1f, .014f, 0xf3efe4, 5); y.Uc(V(d.x + .02f, h + 1.68f, d.y + .1f), V(d.x + .5f, h + 1.5f, d.y + .1f), V(d.x + .02f, h + 1.32f, d.y + .1f), 0xc8402f); y.Uc(V(d.x + .02f, h + 1.32f, d.y + .1f), V(d.x + .5f, h + 1.5f, d.y + .1f), V(d.x + .02f, h + 1.68f, d.y + .1f), 0xc8402f); KutuEkle(X - W - .1f, GOLF_Z0 + .5f, X + W + .1f, GOLF_Z1 + .1f, h + .2f);
                if (i == 1) { y.At(X, h, 267, () => { foreach (int s in YON) y.Kutu(s * .95f, .5f, 0, .9f, 1, .8f, 0xf3efe4); y.Kutu(0, 1.35f, 0, 2.8f, .7f, .8f, 0xf3efe4); y.Silindir(0, 2.1f, 0, 1.1f, .1f, .9f, 8, 0xc8402f); }); }
                if (i == 2) { y.Kutu(X - .5f, h + .16f, 265.2f, 1.8f, .32f, .22f, 0xc8402f); y.Kutu(X + .5f, h + .16f, 269, 1.8f, .32f, .22f, 0x2f7fae); }
            }
            Tabela("MİNİ GOLF", 0x2c6e2f, 0xffffff, "Kibar ol, çimene basma", 287, P(287, 276) + 1.9f, 275.6f, 3.4f, .8f, Mathf.PI); foreach (int s in YON) Y(287, 276).Boru(287 + s * 1.5f, P(287, 276), 275.7f, 287 + s * 1.5f, P(287, 276) + 2.3f, 275.7f, .05f, 0x5a4a3a, 6);
            for (int i = 0; i < 6; i++) Agac(275.5f + i * 4.2f, 292 + r.F() * 2, .9f + r.F() * .3f, r.F() < .4f ? 1 : 0, r); Bank(262.4f, 292, Mathf.PI); Bank(272, 292, Mathf.PI);
        }

        // ---- Zeytinlik ve bağ
        public static readonly List<Vector2> zeytinler = new List<Vector2>();
        static void ZeytinAgac(float x, float z, float b, Zar r)
        {
            float h = Yuk(x, z); var y = Y(x, z); y.Boru(x, h - .2f, z, x + .18f * b, h + 1.1f * b, z + .1f, .2f * b, 0x7a6a55, 7); foreach (int s in YON) y.Boru(x + .18f * b, h + 1 * b, z + .1f, x + s * .85f * b, h + 2 * b, z + s * .35f, .1f * b, 0x7a6a55, 5); y.salin = .05f; for (int i = 0; i < 6; i++) { float a = i * 1.05f + r.F() * .5f, u = i == 0 ? 0 : .95f * b; Rk k = r.Sec<Rk>(0x7f9168, 0x8b9c74, 0x74875f); y.Kure(x + Mathf.Sin(a) * u, h + (2.2f + r.F() * .5f) * b, z + Mathf.Cos(a) * u, .85f * b, .65f * b, .8f * b, k, new Ay { s = 7, t = 5, alt = k * .6f }); } y.salin = 0; DaireEkle(x, z, .28f * b, h + 3); agaclar.Add(V(x, z, b)); zeytinler.Add(new Vector2(x, z));
        }
        static void Zeytinlik(Zar r)
        {
            for (int i = 0; i < 5; i++) for (int j = 0; j < 4; j++) { float x = 128.5f + i * 9.6f + (r.F() - .5f) * 2, z = 312.5f + j * 9.6f + (r.F() - .5f) * 2; if (i == 2 && j == 1) { x = 148; z = 323; } ZeytinAgac(x, z, .95f + r.F() * .35f, r); }
            for (int s = 0; s < 2; s++) for (float x = 124.6f; x < 171; x += 3) { if (s == 0 && x > 144 && x < 151) continue; float z = s == 0 ? 308.6f : 347.4f, h = Yuk(x + 1.5f, z); Y(x, z).Kutu(x + 1.5f, h + .3f, z, 3, .9f, .5f, r.Sec<Rk>(0xb0a48f, 0xa3967f, 0xbdb19b)); KutuEkle(x, z - .25f, x + 3, z + .25f, h + .75f); }
            { float x = 170, z = 330; float h = Yuk(x, z); var y = Y(x, z); y.At(x - 2, h, z, -Mathf.PI / 2, () => { y.Kutu(0, 1.2f, 0, 4, 2.4f, 3, 0xe6ddca); y.Cati(0, 2.4f, 0, 4.5f, .9f, 3.5f, 0xb4603f); y.Kutu(0, .9f, 1.52f, 1.1f, 1.8f, .06f, 0x6b4421); }); KutuEkle(x - 3.5f, z - 2, x - .5f, z + 2, h + 3.4f); }
        }
        static void Bag(Zar r)
        {
            { float X = TRAM.x, Z = TRAM.y, h = Zemin(X, Z); var y = Y(X, Z); y.At(X, h, Z, () => { y.Silindir(0, .74f, 0, 2.1f, 2.1f, .04f, 28, 0x1f2126); y.Simit(0, .76f, 0, 2.3f, .2f, .06f, 30, 6, 0x2f7fae); for (int i = 0; i < 8; i++) { float a = i * TAU / 8; y.Boru(Mathf.Sin(a) * 2.4f, 0, Mathf.Cos(a) * 2.4f, Mathf.Sin(a) * 2.4f, .76f, Mathf.Cos(a) * 2.4f, .05f, 0xb9bec4, 6); } }); Tabela("ZIPLA AMCA", 0xc8501c, 0xffffff, "Düşen kendi düşer", X - 4.2f, h + 1.7f, Z, 2.6f, .8f, Mathf.PI / 2); Y(X - 4.3f, Z).Boru(X - 4.3f, h, Z, X - 4.3f, h + 1.4f, Z, .06f, 0x5a4a3a, 6); }
            for (int j = 0; j < 7; j++) for (float x = 264; x < 295; x += 2.4f) { float z = 311 + j * 5.4f, h = Yuk(x, z), h2 = Yuk(x + 2.4f, z); var y = Y(x, z); y.Boru(x, h, z, x, h + 1.5f, z, .05f, 0x7a5a3a, 5); y.Boru(x, h + 1.4f, z, x + 2.4f, h2 + 1.4f, z, .012f, 0x9aa0a4, 3); y.salin = .04f; Rk k = r.Sec<Rk>(0x5f8a3f, 0x6d9647, 0x547d3a); y.Kure(x + 1.2f, (h + h2) / 2 + 1.1f, z, 1.15f, .5f, .42f, k, new Ay { s = 7, t = 4, alt = k * .6f }); y.salin = 0; foreach (float q in new[] { .6f, 1.7f }) if (r.F() < .7f) y.Kure(x + q, h + .78f, z + .3f, .09f, .15f, .09f, 0x5a2a5e, new Ay { s = 6, t = 4 }); if (x < 264.1f) KutuEkle(264, z - .3f, 296.4f, z + .3f, h + 1.6f); }
        }
        // ---- Bostan
        static void Bostan(Zar r)
        {
            float x0 = 126, x1 = 162, z0 = 364.5f, z1 = 391; for (int i = 0; i < 4; i++) for (int j = 0; j < 2; j++) { float X = BOS_X + i * BOS_A, Z = BOS_Z + j * BOS_A; Serit(X - 1.7f, X + 1.7f, Z - 1.7f, Z + 1.7f, .07f, 0x6a4a30, 1.7f, 1.7f); for (int q = -2; q <= 2; q++) { float h = Yuk(X, Z + q * .7f); Y(X, Z).Kutu(X, h + .1f, Z + q * .7f, 3.3f, .12f, .32f, 0x7a5636, new Ay { tz = .5f }); } }
            for (float x = x0; x < x1; x += 2.5f) foreach (float z in new[] { z0, z1 }) { if (z == z0 && Mathf.Abs(x + 1.25f - 144) < 2.6f) continue; float h = Yuk(x, z), h2 = Yuk(x + 2.5f, z); var y = Y(x, z); y.Boru(x, h, z, x, h + 1, z, .06f, 0x7a5230, 5); foreach (float q in new[] { .45f, .85f }) y.Boru(x, h + q, z, x + 2.5f, h2 + q, z, .035f, 0x9a6a3e, 4); KutuEkle(x, z - .08f, x + 2.5f, z + .08f, h + 1.1f); }
            for (float z = z0; z < z1 - 1; z += 2.65f) foreach (float x in new[] { x0, x1 }) { float h = Yuk(x, z), h2 = Yuk(x, z + 2.65f); var y = Y(x, z); y.Boru(x, h, z, x, h + 1, z, .06f, 0x7a5230, 5); foreach (float q in new[] { .45f, .85f }) y.Boru(x, h + q, z, x, h2 + q, z + 2.65f, .035f, 0x9a6a3e, 4); KutuEkle(x - .08f, z, x + .08f, z + 2.65f, h + 1.1f); }
            { float x = 158, z = 384, h = Yuk(x, z); var y = Y(x, z); y.At(x, h, z, Mathf.PI, () => { y.Boru(0, 0, 0, 0, 1.9f, 0, .05f, 0x7a5230, 5); y.Boru(-.8f, 1.35f, 0, .8f, 1.35f, 0, .045f, 0x7a5230, 5); y.Kutu(0, 1.1f, 0, .55f, .7f, .3f, 0xb3452f); foreach (int s in YON) y.Kutu(s * .55f, 1.34f, 0, .6f, .2f, .2f, 0xb3452f); y.Kure(0, 1.9f, 0, .2f, .23f, .2f, 0xe6d2a0); y.Silindir(0, 2.05f, 0, .36f, .36f, .03f, 12, 0xd9b45a); y.Silindir(0, 2.18f, 0, .2f, .15f, .22f, 10, 0xd9b45a); }); DaireEkle(x, z, .2f, h + 2); }
            { float x = 131, z = 386, h = Yuk(x, z); var y = Y(x, z); y.At(x, h, z, Mathf.PI, () => { y.Kutu(0, 1.1f, 0, 3.4f, 2.2f, 2.6f, 0xa8713f); y.Cati(0, 2.2f, 0, 4, .8f, 3.2f, 0x7a5230); y.Kutu(.4f, .9f, 1.32f, .9f, 1.8f, .06f, 0x5a3a22); }); KutuEkle(x - 1.7f, z - 1.3f, x + 1.7f, z + 1.3f, h + 3); }
        }
        // ---- Tepe, balon alanı
        static void Tepe(Zar r)
        {
            Rk pt = 0xb79a68; for (float z = 358.4f; z < 394; z += 2.4f) { float k = 211 + Mathf.Sin((z - 358) * .11f) * 2.4f; Serit(k - 1.3f, k + 1.3f, z, z + 2.45f, .07f, (x, q) => pt * (.94f + .06f * Mathf.Sin(x * 2 + q)), 1.3f, 1.3f); }
            { float x = TEPE_X, z = 391, h = Yuk(x, z + 1); var y = Y(x, z); for (int i = 0; i < 9; i++) y.Kutu(x - 1.8f + i * .45f, h + .3f, z - 1.6f, .42f, .08f, 5, i % 2 == 0 ? 0xa8713f : 0x96633a); foreach (int s in YON) foreach (float q in new[] { -3.6f, .5f }) y.Boru(x + s * 1.7f, Yuk(x, z + q) - .4f, z + q, x + s * 1.7f, h + .28f, z + q, .09f, 0x6b4a30, 6); }
            { float x = 217, z = 396, h = Yuk(x, z); var y = Y(x, z); y.Boru(x, h, z, x, h + 4.4f, z, .05f, 0xe8e4d8, 6); y.salin = .12f; for (int i = 0; i < 4; i++) y.Boru(x + i * .5f, h + 4.2f - i * .07f, z, x + .5f + i * .5f, h + 4.13f - i * .07f, z, .24f - i * .04f, i % 2 == 0 ? 0xf0642a : 0xf6f4ee, 8); y.salin = 0; DaireEkle(x, z, .1f, h + 4); }
            Tabela("MARTI TEPESİ", 0x5a4a3a, 0xffe9c0, "Rakım yirmi yedi. Kartpostala girer", 205.4f, Yuk(205.4f, 390) + 1.9f, 390, 3.2f, .9f, Mathf.PI); foreach (int s in YON) Y(205, 390).Boru(205.4f + s * 1.3f, Yuk(205.4f, 390) - .2f, 390.1f, 205.4f + s * 1.3f, Yuk(205.4f, 390) + 1.6f, 390.1f, .06f, 0x7a5230, 5); foreach (var (x, z) in new[] { (190f, 380f), (232f, 384f), (184f, 396f), (238f, 398f), (196f, 414f), (228f, 416f), (180f, 372f), (244f, 372f) }) Agac(x, z, 1 + r.F() * .5f, r.F() < .7f ? 1 : 0, r); for (int i = 0; i < 26; i++) { float a = r.F() * TAU, u = 12 + r.F() * 34; Calilik(TEPE_X + Mathf.Sin(a) * u, Mathf.Clamp(TEPE_Z + Mathf.Cos(a) * u, 364, 420), r); }
            { float X = BALON.x, Z = BALON.y; for (int i = 0; i < 40; i++) { float a = i * TAU / 40, b = a + TAU / 40; for (int k = 0; k < 2; k++) { float R0 = k == 0 ? 0 : 5.6f, R1 = k == 0 ? 5.2f : 6; Rk c = k == 0 ? (Rk)0xc9b283 : i % 2 == 0 ? (Rk)0xc8402f : (Rk)0xf6f4ee; Y(X, Z).Dort(Yz(X + Mathf.Sin(a) * R1, Z + Mathf.Cos(a) * R1, .08f), Yz(X + Mathf.Sin(b) * R1, Z + Mathf.Cos(b) * R1, .08f), Yz(X + Mathf.Sin(b) * R0, Z + Mathf.Cos(b) * R0, .08f), Yz(X + Mathf.Sin(a) * R0, Z + Mathf.Cos(a) * R0, .08f), c); } } foreach (var (x, z) in new[] { (266f, 370f), (298f, 372f), (300f, 392f), (268f, 396f) }) Agac(x, z, 1.1f, 0, r); Tabela("BALON ALANI", 0xe8a01c, 0x2b2118, "Yükseklik korkusu iade edilmez", 274, Zemin(274, 367) + 1.8f, 367, 3.2f, .9f, Mathf.PI); foreach (int s in YON) Y(274, 367).Boru(274 + s * 1.3f, Zemin(274, 367), 367.1f, 274 + s * 1.3f, Zemin(274, 367) + 1.5f, 367.1f, .06f, 0x7a5230, 5); }
        }
        // ---- Deniz feneri. Fenerin dönen lambasını oyun sınıfı çizer (FENER_Y: lambanın yüksekliği).
        public const float FENER_BOY = 15.6f;
        static void FenerYap(Zar r)
        {
            const float X = FENER_X, Z = FENER_Z; float h = Yuk(X, Z); var y = Y(X, Z); y.At(X, h, Z, () =>
            {
                y.desen = 11; y.Silindir(0, .3f, 0, 3.4f, 3.2f, 1.2f, 16, 0xb0a48f); y.desen = 0; for (int i = 0; i < 6; i++) { float a = 2.5f - i * .17f, b = a - .17f; y.Silindir(0, .9f + i * 2.2f + 1.1f, 0, a, b, 2.2f, 18, i % 2 == 0 ? 0xf6f3ea : 0xc8202a); } y.Silindir(0, 14.25f, 0, 2.3f, 2.3f, .25f, 18, 0x2b2724); for (int i = 0; i < 16; i++) { float a = i * TAU / 16, b = a + TAU / 16; y.Boru(Mathf.Sin(a) * 2.2f, 14.35f, Mathf.Cos(a) * 2.2f, Mathf.Sin(a) * 2.2f, 15.3f, Mathf.Cos(a) * 2.2f, .025f, 0x2b2724, 4); y.Boru(Mathf.Sin(a) * 2.2f, 15.3f, Mathf.Cos(a) * 2.2f, Mathf.Sin(b) * 2.2f, 15.3f, Mathf.Cos(b) * 2.2f, .03f, 0x2b2724, 4); }
                for (int i = 0; i < 8; i++) { float a = i * TAU / 8; y.Boru(Mathf.Sin(a) * 1.15f, 14.3f, Mathf.Cos(a) * 1.15f, Mathf.Sin(a) * 1.15f, 16.6f, Mathf.Cos(a) * 1.15f, .05f, 0x2b2724, 4); } y.Silindir(0, 17.1f, 0, 1.45f, .1f, 1, 14, 0xc8202a); y.Boru(0, 17.5f, 0, 0, 18.6f, 0, .03f, 0x2b2724, 4); y.At(0, .9f, 0, -Mathf.PI / 2, () => { y.Kutu(0, 1.05f, 2.42f, 1.2f, 2.1f, .2f, 0x174a6e); for (int i = 0; i < 3; i++) y.Kutu(0, -.15f - i * .28f, 3 + i * .35f, 1.8f, .28f, .4f, 0xb9b0a0); foreach (float q in new[] { 5f, 9f }) y.Kutu(0, q, 2.02f - q * .065f, .5f, .8f, .12f, 0x2b4552); });
            }); DaireEkle(X, Z, 3.3f, h + 14); for (float x = 310.4f; x < 323; x += 1.8f) Serit(x, x + 1.8f, 317, 319, .07f, 0xc9b78f, 1.8f, 1); Tabela("FENER BURNU", 0x174a6e, 0xffffff, "Bekçi: Rıfkı. Işık: arada", 316, Zemin(316, 321) + 1.9f, 321, 3, .9f, Mathf.PI); foreach (int s in YON) Y(316, 321).Boru(316 + s * 1.2f, Zemin(316, 321), 321.1f, 316 + s * 1.2f, Zemin(316, 321) + 1.6f, 321.1f, .06f, 0x7a5230, 5);
            for (int i = 0; i < 30; i++) { float a = r.F() * TAU, u = 8 + r.F() * 11, x = X + Mathf.Sin(a) * u, z = Z + Mathf.Cos(a) * u * 1.4f, b = .5f + r.F() * 1.1f; if (x < X + 1) continue; y = Y(x, z); y.desen = 11; y.Kure(x, Mathf.Max(DENIZ, Taban(x, z)) + b * .15f, z, b, b * .75f, b * 1.1f, r.Sec<Rk>(0x8f887c, 0x9d9484, 0x7f796f), new Ay { s = 6, t = 4 }); y.desen = 0; if (AdaUzak(x, z) < -4) DaireEkle(x, z, b * .85f, Taban(x, z) + b); }
        }
        // ---- Kıyı: palmiyeler, şemsiyeler, kayalar
        static void AdaKiyi(Zar r)
        {
            for (float x = 116; x < 306; x += 13.5f) if (Mathf.Abs(x - KOPRU_X) > 15) Agac(x, 242.4f, 1 + r.F() * .25f, 2, r); foreach (var (x, z) in new[] { (108f, 262f), (108f, 292f), (107f, 312f), (106f, 336f), (314f, 262f), (315f, 290f), (314f, 346f) }) Agac(x, z, 1 + r.F() * .3f, 2, r); foreach (var (x, z) in new[] { (112f, 372f), (106f, 384f), (120f, 402f), (150f, 402f), (318f, 366f), (320f, 384f), (306f, 404f), (276f, 410f), (166f, 404f), (256f, 404f) }) Agac(x, z, 1.1f + r.F() * .5f, r.F() < .5f ? 1 : 0, r);
            Rk[] sm = { 0xc8402f, 0x2f7fc0, 0xe8b92b, 0x5fa58c }; for (int q = 0; q < 14; q++) { bool gun = q < 9; float x = gun ? 124 + q * 19.5f + r.F() * 6 : 91 + r.F() * 4, z = gun ? 234.5f + r.F() * 3 : 300 + (q - 9) * 15 + r.F() * 5; if (gun && (Mathf.Abs(x - KOPRU_X) < 14 || Mathf.Abs(x - MANGAL.x) < 7)) continue; var w = Y(x, z); float g = Yuk(x, z); Rk c = sm[q % 4]; w.Boru(x, g, z, x + .15f, g + 2.3f, z, .035f, 0xeeeeee); for (int e = 0; e < 10; e++) { float a = e * .628f, b = a + .628f; Vector3 T = V(x + .15f, g + 2.62f, z), A = V(x + .15f + Mathf.Sin(a) * 1.45f, g + 2.08f, z + Mathf.Cos(a) * 1.45f), B = V(x + .15f + Mathf.Sin(b) * 1.45f, g + 2.08f, z + Mathf.Cos(b) * 1.45f); Rk k = e % 2 == 1 ? c : (Rk)0xf5f0e4; w.Uc(A, B, T, k); w.Uc(B, A, T, k * .6f); } w.Kutu(x + .9f, g + .3f, z + .3f, .7f, .08f, 1.7f, 0xf2ede0, Kay(.05f, .2f, 0)); w.Kutu(x + .9f, g + .13f, z + .3f, .6f, .26f, 1.4f, 0xc9b98f, Kay(.05f, .2f, 0)); }
            for (int i = 0; i < 46; i++) { float a = r.F() * TAU, x = ADA_X + Mathf.Sin(a) * 150, z = ADA_Z + Mathf.Cos(a) * 130, b = .5f + r.F() * 1.3f; for (int k = 0; k < 90 && AdaUzak(x, z) > -3 + r.F(); k++) { x += (ADA_X - x) * .02f; z += (ADA_Z - z) * .02f; } if (z < 396 && !(x > 300 && z > 292 && z < 345) && r.F() < .8f || Mathf.Abs(z - AISK_Z) < 12 && x < 130) continue; var y = Y(x, z); y.desen = 11; y.Kure(x, Mathf.Max(DENIZ, Taban(x, z)) + b * .1f, z, b * 1.2f, b * .8f, b, r.Sec<Rk>(0x8f887c, 0x9d9484, 0x7f796f), new Ay { s = 6, t = 4 }); y.desen = 0; }
        }
    }
}
