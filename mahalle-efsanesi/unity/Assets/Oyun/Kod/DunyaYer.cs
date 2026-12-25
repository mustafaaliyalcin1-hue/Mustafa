using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Kavaklıdere'nin özel yerleri: çarşı, park, taksi durağı, cami, halı saha, ev, sanayi, arsa, sahil, ufuk.
    public static partial class Dunya
    {
        static Ay Kay(float x, float y, float z) => new Ay { don = V(x, y, z) };
        static readonly int[] YON = { 1, -1 };
        static void Carsi(Zar r)
        {
            var y = Y(-24, 4);
            void Kasa(float x, float z, Rk k, Rk m) { float h = Zemin(x, z); var w = Y(x, z); w.Kutu(x, h + .3f, z, .95f, .3f, .6f, 0xa8713f, Kay(.3f, 0, 0)); w.Kutu(x, h + .12f, z - .15f, .8f, .26f, .4f, 0x7a5230); for (int q = 0; q < 8; q++) w.Kure(x - .33f + (q % 4) * .22f, h + .5f - (q / 4) * .1f, z - .1f + (q / 4) * .24f, .11f, .1f, .11f, q % 3 != 0 ? k : m, new Ay { s = 6, t = 4 }); }
            Kasa(-29.4f, 4.2f, 0xd8431f, 0xe86a2a); Kasa(-28.2f, 4.2f, 0xe8b92b, 0xf0cf4a); Kasa(-27, 4.2f, 0x5d8a43, 0x79a852); Rk[] m1 = { 0xc8202a, 0x6b3a78, 0xe8902b, 0x79a852 }, m2 = { 0xe0463a, 0x87519a, 0xf0b04a, 0x98c060 }; for (int q = 0; q < 4; q++) Kasa(90 + q * 1.3f, 4.2f, m1[q], m2[q]);
            float hd = Zemin(-19.6f, 4); y.parlak = .3f; y.Kutu(-19.6f, hd + .9f, 4, .9f, 1.8f, .7f, 0x2f7fc0, new Ay { alt = 0x1f5a8c }); y.Isik(.5f, .034f); y.Kutu(-19.6f, hd + 1, 4.36f, .74f, 1.3f, .03f, 0xbfe0ea); y.Isik(0, 0); y.parlak = 0; Yazi.Ekle("BUZ GİBİ", 0, V(-19.6f, hd + 1.72f, 4.37f), 0, .13f, .8f, 0xffffff); KutuEkle(-20.1f, 3.6f, -19.1f, 4.4f, 2);
            void Masa(float x, float z, int n)
            {
                float h = Zemin(x, z); var w = Y(x, z); w.Silindir(x, h + .28f, z, .05f, .05f, .56f, 5, 0x555555); w.Silindir(x, h + .04f, z, .22f, .16f, .05f, 8, 0x555555); w.Silindir(x, h + .58f, z, .38f, .38f, .05f, 12, 0xb3261e, new Ay { ust = 0xc8402f }); DaireEkle(x, z, .34f, h + .7f);
                for (int q = 0; q < n; q++) { float a = q * TAU / n + .6f; w.Kutu(x + Mathf.Sin(a) * .72f, h + .38f, z + Mathf.Cos(a) * .72f, .32f, .06f, .32f, 0xa8713f); w.Kutu(x + Mathf.Sin(a) * .72f, h + .18f, z + Mathf.Cos(a) * .72f, .26f, .36f, .26f, 0x7a5230, new Ay { tx = .9f, tz = .9f }); }
                w.parlak = .6f; for (int q = 0; q < 2; q++) { w.Silindir(x + q * .22f - .1f, h + .612f, z + .1f - q * .15f, .05f, .055f, .012f, 9, 0xf3efe4); w.Silindir(x + q * .22f - .1f, h + .655f, z + .1f - q * .15f, .022f, .03f, .08f, 8, 0xc8501a, new Ay { ust = 0xe88a3a }); } w.parlak = 0;
            }
            Masa(-15.5f, 5, 3); Masa(-9.6f, 5, 3); Masa(9.5f, 5, 3); Masa(16.3f, 5, 3);
            var s = Y(-6.9f, 4.1f); float hh = Zemin(-6.9f, 4.1f); s.parlak = .75f; s.Silindir(-6.9f, hh + .5f, 4.1f, .16f, .24f, .5f, 11, 0xd9a53c); s.Silindir(-6.9f, hh + .85f, 4.1f, .2f, .16f, .3f, 11, 0xe8bb52); s.Silindir(-6.9f, hh + 1.1f, 4.1f, .1f, .12f, .18f, 8, 0xc8202a); s.Boru(-6.9f, hh + .5f, 4.32f, -6.9f, hh + .5f, 4.46f, .025f, 0xd9a53c); s.parlak = 0; s.Kutu(-6.9f, hh + .12f, 4.1f, .6f, .28f, .6f, 0x7a5230); semaver = V(-6.9f, hh + 1.2f, 4.1f); DaireEkle(-6.9f, 4.1f, .35f, 2);
            // berber direği
            var p = Y(-32.9f, 3.8f); float ph = Zemin(-32.9f, 4); p.parlak = .4f; p.Isik(.4f, .012f); p.Silindir(-32.9f, ph + 1.5f, 3.8f, .13f, .13f, .9f, 10, 0xf5f3ee); for (int q = 0; q < 6; q++) p.At(-32.9f, ph + 1.14f + q * .15f, 3.8f, V(.22f, 0, 0), () => p.Silindir(0, 0, 0, .137f, .137f, .055f, 10, q % 2 == 1 ? 0xc8202a : 0x1d5b86, new Ay { acik = true })); p.Isik(0, 0); p.Silindir(-32.9f, ph + 2.02f, 3.8f, .16f, .16f, .1f, 10, 0xc6cace); p.Silindir(-32.9f, ph + .98f, 3.8f, .16f, .16f, .1f, 10, 0xc6cace); p.parlak = 0;
            // fırın: simit tablası · dönerci: döner · emlak: ilanlar · kuşçu: kafesler · kırtasiye: toplar
            { float h = Zemin(77.6f, 4.3f); var w = Y(77.6f, 4.3f); w.Kutu(77.6f, h + .45f, 4.3f, 1.3f, .9f, .7f, 0x8a5c38, new Ay { alt = 0x6b4421 }); w.Kutu(77.6f, h + .93f, 4.3f, 1.4f, .06f, .8f, 0xf3ead6); for (int q = 0; q < 10; q++) { float sx = 77.1f + (q % 5) * .25f, sz = 4.15f + (q / 5) * .3f; for (int e = 0; e < 6; e++) { float a = e * 1.047f; w.Kutu(sx + Mathf.Sin(a) * .07f, h + .985f, sz + Mathf.Cos(a) * .07f, .075f, .045f, .045f, 0xc8843a, Kay(0, a, 0)); } } KutuEkle(76.9f, 3.9f, 78.3f, 4.7f, h + 1); }
            { float h = Zemin(64.4f, 4.2f); var w = Y(64.4f, 4.2f); w.Kutu(64.4f, h + .5f, 4.2f, .9f, 1, .8f, 0xc6cace, new Ay { alt = 0x8d9299 }); w.Boru(64.4f, h + 1, 4.2f, 64.4f, h + 2.1f, 4.2f, .02f, 0x8d9299); w.Silindir(64.4f, h + 1.5f, 4.2f, .13f, .27f, .8f, 11, 0x9c5a2e, new Ay { alt = 0x7a3f1f, ust = 0xc8843a }); w.Isik(.9f, .001f); w.Kutu(64.4f, h + 1.5f, 3.85f, .5f, .9f, .04f, 0xff7a2a); w.Isik(0, 0); KutuEkle(63.9f, 3.8f, 64.9f, 4.6f, h + 2); }
            for (int q = 0; q < 3; q++) { float x = -53.4f + q * 1.1f, z = 15.9f, h = Zemin(x, z), b = h + .75f + (q % 2) * .5f; var w = Y(x, z); w.Kutu(x, b - .35f, z, .1f, .7f, .1f, 0x7a5230); w.Kutu(x, b, z, .7f, .05f, .5f, 0xa8713f); w.Kutu(x, b + .62f, z, .72f, .05f, .52f, 0xa8713f); for (int e = 0; e < 8; e++) { float a = -.33f + e * .094f; w.Boru(x + a, b, z - .24f, x + a, b + .6f, z - .24f, .008f, 0xd9b23c, 3); w.Boru(x + a, b, z + .24f, x + a, b + .6f, z + .24f, .008f, 0xd9b23c, 3); } w.Kure(x, b + .16f, z, .07f, .08f, .11f, new Rk[] { 0xe8e4da, 0x8e96a3, 0xb98a5a }[q], new Ay { s = 6, t = 4 }); DaireEkle(x, z, .35f, h + 1.4f); }
            { float x = -16.6f, z = 15.8f, h = Zemin(x, z); var w = Y(x, z); w.At(x, h, z, () => { for (int q = 0; q < 9; q++) w.Kure((q % 3) * .27f - .27f, .55f + (q / 3) * .24f, (q % 2) * .12f, .13f, .13f, .13f, new Rk[] { 0xc8202a, 0xe8b92b, 0x2f7fc0, 0x5d8a43 }[q % 4], new Ay { s = 7, t = 5 }); w.Kutu(0, .2f, 0, .95f, .4f, .6f, 0x1e6fa8); }); DaireEkle(x, z, .5f, h + 1); }
            // saksılar ve çarşı süsleri: karşıdan karşıya flamalar
            foreach (var (x, z, c) in new[] { (7.3f, 4.6f, 0xc8303f), (18.9f, 4.6f, 0xe89ab0), (-44f, 4.4f, 0xf0cf4a), (33.8f, 4.5f, 0xe89ab0), (-31.6f, 15.6f, 0xc8303f), (-19.6f, 15.5f, 0xffffff), (101.3f, 4.5f, 0xc8303f) }) { Saksi(Y(x, z), x, Zemin(x, z), z, 1.35f, c); DaireEkle(x, z, .32f, Zemin(x, z) + 1); }
            Rk[] fl = { 0xc8202a, 0xf3ead6, 0xe8b92b, 0x1f6f86 }; var ip = new List<Vector3>();
            for (float x = -52; x < 112; x += 13.5f)
            {
                if (Mathf.Abs(x) < 7 || Mathf.Abs(x - 56) < 7) continue; Vector3 a = V(x - 2, Zemin(x, 4) + 6.3f, 3.5f), b = V(x + 2.5f, Zemin(x, 16) + 6.5f, 16.5f); int n = 15; Vector3 F(float t) { var u = Vector3.Lerp(a, b, t); u.y -= Mathf.Sin(t * Mathf.PI) * 1.05f; return u; }
                var w = Y(x, 10); w.salin = .22f; for (int i = 0; i < n; i++) { Vector3 c = F((i + .12f) / n), d = F((i + .88f) / n), e = (c + d) / 2 - V(0, .5f, 0); Rk k = fl[i % 4]; w.Uc(c, d, e, k, k, k * .85f); w.Uc(d, c, e, k, k, k * .85f); } w.salin = 0; for (int i = 0; i < 8; i++) { ip.Add(F(i / 8f)); ip.Add(F((i + 1) / 8f)); }
            }
            Cizgiler(ip, 0x3a3a3f);
        }
        static void Park(Zar r)
        {
            var b = BlokKutu(2, 3); var y = Y(28, 36); float h = Yuk(28, 36); Rk p1 = 0xcdbb98, p2 = 0xc2af8a; void Yol(float x0, float z0, float x1, float z1) => Serit(x0, x1, z0, z1, .04f, (x, z) => ((Mathf.FloorToInt(x) + Mathf.FloorToInt(z)) & 1) != 0 ? p1 : p2, 1.6f, 1.6f);
            Yol(26.4f, b.z0, 29.6f, 30); Yol(26.4f, 42, 29.6f, b.z1); Yol(b.x0, 34.4f, 22, 37.6f); Yol(34, 34.4f, b.x1, 37.6f); Yol(22, 30, 34, 42);
            y.At(CESME_X, h, CESME_Z, () =>
            {
                y.Silindir(0, .25f, 0, 2, 2, .5f, 14, 0xc9c0ae, new Ay { ust = 0xd9d1c0, alt = 0xa89f8d }); y.parlak = .9f; y.Silindir(0, .47f, 0, 1.75f, 1.75f, .1f, 14, 0x5fb0c4, new Ay { ust = 0x79c4d4 }); y.parlak = 0; y.Kutu(0, 1.2f, 0, 1, 2, 1, 0xddd3bf, new Ay { alt = 0xb8ad98 }); y.Kutu(0, 2.2f, 0, 1.25f, .14f, 1.25f, 0xc9c0ae); y.Cati(0, 2.26f, 0, 1.5f, .75f, 1.5f, 0x8d4a35, new Ay { kirma = true, ust = 0xb4654a });
                for (int q = 0; q < 4; q++) y.At(0, 0, 0, q * 1.5708f, () => { y.parlak = .3f; y.Kutu(0, 1.3f, .51f, .6f, 1, .04f, 0x1f6f86); y.Kutu(0, 1.3f, .535f, .42f, .8f, .02f, 0xe8e0cc); for (int e = 0; e < 4; e++) y.Kutu((e % 2 - .5f) * .18f, 1.45f + (e / 2) * .18f, .548f, .09f, .09f, .01f, e % 3 == 0 ? 0xc8402f : 0x1f6f86, Kay(0, 0, .785f)); y.parlak = .6f; y.Boru(0, 1.2f, .5f, 0, 1.15f, .78f, .035f, 0xd9a53c); y.Boru(0, 1.14f, .78f, 0, .5f, .9f, .018f, 0xbfe6ef, 4); y.parlak = 0; });
            }); DaireEkle(CESME_X, CESME_Z, 2.05f, h + 2.8f);
            foreach (var q in Banklar) Bank(q.x, q.y, q.z); bool BankYakin(float x, float z) { foreach (var q in Banklar) if (Hip(q.x - x, q.y - z) < 2.2f) return true; return false; }
            for (int q = 0; q < 30; q++) { float x = b.x0 + 2 + r.F() * 39, z = b.z0 + 2 + r.F() * 35; if (Mathf.Abs(x - 28) < 3 || Mathf.Abs(z - 36) < 3 || Hip(x - 28, z - 36) < 9 || BankYakin(x, z) || (x < 17 && z < 31) || (x > 34 && z > 38)) continue; Agac(x, z, .9f + r.F() * .7f, r.F() < .2f ? 1 : 0, r); }
            foreach (var (x, z, c) in new[] { (23f, 31f, 0xc8303f), (33f, 31f, 0xf0cf4a), (23f, 41f, 0xe89ab0), (33f, 41f, 0xffffff) }) Saksi(Y(x, z), x, Zemin(x, z), z, 1.5f, c);
            for (int q = 0; q < 70; q++) { float x = b.x0 + 1 + r.F() * 41, z = b.z0 + 1 + r.F() * 38; if (Mathf.Abs(x - 28) < 2.4f || Mathf.Abs(z - 36) < 2.4f || Hip(x - 28, z - 36) < 8.6f || (x > 35 && z > 39)) continue; var w = Y(x, z); float g = Yuk(x, z); w.salin = .06f; Rk c = r.Sec<Rk>(0xffffff, 0xf0cf4a, 0xe89ab0, 0xc8303f); for (int e = 0; e < 3; e++) w.Kure(x + r.F() * .5f, g + .16f, z + r.F() * .5f, .05f, .05f, .05f, c, new Ay { s = 5, t = 3 }); for (int e = 0; e < 3; e++) w.Kutu(x + r.F() * .5f, g + .08f, z + r.F() * .5f, .05f, .2f, .05f, 0x5d8a43, new Ay { tx = .1f }); w.salin = 0; }
            // çocuk parkı
            Serit(36, 48, 40, 53, .035f, 0xd9b36a, 4, 4); float oh = Yuk(42, 46); y = Y(42, 46);
            y.At(42, oh, 46, () =>
            {
                foreach (float q in new[] { -1.6f, 1.6f }) { y.Boru(q, 0, -.8f, q, 2.3f, 0, .05f, 0xc8202a); y.Boru(q, 0, .8f, q, 2.3f, 0, .05f, 0xc8202a); } y.Boru(-1.6f, 2.3f, 0, 1.6f, 2.3f, 0, .05f, 0xe8b92b); foreach (float q in new[] { -.7f, .7f }) { y.Boru(q - .2f, 2.3f, 0, q - .2f, .55f, .1f, .012f, 0x777777, 3); y.Boru(q + .2f, 2.3f, 0, q + .2f, .55f, .1f, .012f, 0x777777, 3); y.Kutu(q, .53f, .1f, .5f, .05f, .25f, 0x2f7fc0); }
                y.Kutu(-3.6f, 1.7f, -3, .8f, .06f, .9f, 0xe8b92b); foreach (float q in new[] { -.35f, .35f }) { y.Boru(-3.6f + q, 0, -3.4f, -3.6f + q, 2.4f, -3.4f, .04f, 0x2f7fc0); y.Boru(-3.6f + q, 0, -2.6f, -3.6f + q, 1.7f, -2.6f, .04f, 0x2f7fc0); } y.Kutu(-3.6f, .95f, -1.55f, .7f, .05f, 2.6f, 0xc8402f, Kay(.62f, 0, 0)); foreach (float q in new[] { -.36f, .36f }) y.Kutu(-3.6f + q, 1.02f, -1.55f, .04f, .2f, 2.6f, 0xe8b92b, Kay(.62f, 0, 0));
                y.Kutu(3.5f, .5f, -3.5f, 3, .07f, .3f, 0x5d8a43, Kay(0, 0, .16f)); y.Kutu(3.5f, .25f, -3.5f, .2f, .5f, .3f, 0xc8202a);
            });
            KutuEkle(40.2f, 45.4f, 43.8f, 46.6f, oh + 2.5f); KutuEkle(37.9f, 42.2f, 38.9f, 46, oh + 2.4f);
            // motor taksi durağı (yola, −x'e bakar)
            float dh = Zemin(DURAK_X, DURAK_Z); var k = Y(DURAK_X, DURAK_Z);
            k.At(DURAK_X, dh, DURAK_Z, -Mathf.PI / 2, () =>
            {
                k.Kutu(0, .06f, .3f, 4.6f, .14f, 3.4f, 0xb9b2a4); k.Kutu(0, 1.3f, -.9f, 4.2f, 2.4f, .1f, 0xe0a11b, new Ay { alt = 0xb8800f }); foreach (float q in new[] { -2.05f, 2.05f }) { k.Kutu(q, 1.3f, -.2f, .1f, 2.4f, 1.4f, 0xe0a11b, new Ay { alt = 0xb8800f }); k.Boru(q, .1f, 1.5f, q, 2.6f, 1.5f, .06f, 0x2b2724); }
                k.Kutu(0, 2.68f, .3f, 4.8f, .14f, 3.6f, 0x2b2724); k.Isik(1, .012f); k.Kutu(0, 2.58f, .3f, 1.6f, .05f, .14f, 0xfff0c8); k.Isik(0, 0); k.Kutu(0, .5f, -.55f, 3.4f, .1f, .5f, 0xa8713f); foreach (float q in new[] { -1.4f, 1.4f }) k.Kutu(q, .28f, -.55f, .1f, .4f, .4f, 0x555555); k.parlak = .6f; k.Kutu(1.2f, .75f, -.55f, .3f, .4f, .3f, 0xd9a53c); k.parlak = 0; k.Kutu(-.7f, 1.75f, -.84f, 1.1f, .75f, .03f, 0x2e4a3a); for (int q = 0; q < 4; q++) k.Kutu(-.7f, 1.98f - q * .15f, -.82f, .8f - (q % 2) * .2f, .03f, .01f, 0xe8e4da);
            });
            KutuEkle(DURAK_X + .5f, DURAK_Z - 2.2f, DURAK_X + 1.1f, DURAK_Z + 2.2f, dh + 2.6f); Tabela("KAVAKLI MOTOR TAKSİ", 0xe0a11b, 0x1f1a14, "Hayri Usta · Kask bizden, dua sizden", DURAK_X - 1.6f, dh + 3.2f, DURAK_Z, 4.8f, .95f, -Mathf.PI / 2);
            foreach (var (q, c) in new[] { (-3.6f, 0x2f7fc0), (-5f, 0x5d8a43) }) { float mz = DURAK_Z + 8 + q; Arac.MotorSabit(k, DURAK_X - .6f, Zemin(DURAK_X - .6f, mz), mz, -1.4f, c); DaireEkle(DURAK_X - .6f, mz, .6f, dh + 1); }
        }
        static void Resmi(Zar r)
        {
            const float x = 97, z = 39; float h = Yuk(x, z) + .1f; var y = Y(x, z); Rk t = 0xded6c4, k = 0x7f939c, m1 = 0xcfc7b6, m2 = 0xc3baa8; Serit(82, 111, 22, 56, .05f, (a, b) => ((Mathf.FloorToInt(a / 2) + Mathf.FloorToInt(b / 2)) & 1) != 0 ? m1 : m2, 2.4f, 2.4f);
            y.At(x, h, z, () =>
            {
                y.Kutu(0, 3, 0, 13, 6, 13, t, new Ay { alt = t * .78f }); y.Kutu(0, 6.05f, 0, 13.4f, .3f, 13.4f, t * 1.08f); y.Silindir(0, 6.7f, 0, 5.4f, 5, 1.6f, 16, t * .95f); y.parlak = .25f; y.Kure(0, 7.4f, 0, 5, 4, 5, k, new Ay { s = 18, t = 6, u1 = .5f, alt = 0x5f747e }); y.Boru(0, 11.3f, 0, 0, 12.5f, 0, .07f, 0xd9a53c); foreach (float q in new[] { -4.6f, 4.6f }) foreach (float w in new[] { -4.6f, 4.6f }) y.Kure(q, 6.1f, w, 1.7f, 1.5f, 1.7f, k, new Ay { s = 12, t = 4, u1 = .5f }); y.parlak = 0;
                y.Kutu(0, 1.6f, -6.55f, 2.2f, 3.2f, .15f, 0x6b3f2a); for (int f = 0; f < 4; f++) y.At(0, 0, 0, f * 1.5708f, () => { foreach (float q in new[] { -4f, 4f }) { y.Kutu(q, 3, 6.51f, 1.4f, 2.6f, .06f, t * 1.12f); y.parlak = .5f; y.Isik(.5f, .034f); y.Kutu(q, 3, 6.55f, 1, 2.2f, .04f, 0x2f6f86, new Ay { ust = 0x4f97ab }); y.Isik(0, 0); y.parlak = 0; } });
                y.At(8.6f, 0, -4.5f, () => { y.Kutu(0, 1.5f, 0, 2, 3, 2, t, new Ay { alt = t * .78f }); y.Silindir(0, 9, 0, .75f, .65f, 12.5f, 12, 0xe8e1d2); y.Silindir(0, 13, 0, 1.0f, 1.2f, .5f, 12, t); y.Isik(.9f, .012f); y.Silindir(0, 13.32f, 0, 1.1f, 1.1f, .1f, 12, 0xffe2a0); y.Isik(0, 0); y.Silindir(0, 16.2f, 0, .6f, .55f, 2.2f, 12, 0xe8e1d2); y.Silindir(0, 18.6f, 0, .75f, 0, 2.6f, 12, 0x5f747e); });
            });
            KutuEkle(x - 6.5f, z - 6.5f, x + 6.5f, z + 6.5f, h + 9); KutuEkle(x + 7.6f, z - 5.5f, x + 9.6f, z - 3.5f, h + 18); Agac(85, 50, 1.3f, 1, r); Agac(108, 52, 1.3f, 1, r); Agac(86, 27, 1.2f, 0, r); foreach (float q in new[] { 66f, 72, 78 }) Agac(q, 48, 1, 0, r); Sira(62.5f, 82, 55.5f, false, 3, r);
        }
        static void HaliSaha(Zar r)
        {
            const float x = -95, z = 36; var y = Y(x, z); Rk c1 = 0x4f9148, c2 = 0x5aa052, cz = 0xeef2e6; Serit(x - 21, x + 21, z - 13, z + 13, .05f, (a, _) => (Mathf.FloorToInt((a + 500) / 4) & 1) != 0 ? c1 : c2, 4, 4); void Cz(float a, float b, float c, float d) => Serit(a, c, b, d, .07f, cz, 6, 6);
            Cz(x - 20, z - 12.1f, x + 20, z - 12); Cz(x - 20, z + 12, x + 20, z + 12.1f); Cz(x - 20, z - 12, x - 19.9f, z + 12); Cz(x + 19.9f, z - 12, x + 20, z + 12); Cz(x - .06f, z - 12, x + .06f, z + 12); foreach (int s in YON) { float a = x + s * 20, b = x + s * 14; Cz(Mathf.Min(a, b), z - 5.05f, Mathf.Max(a, b), z - 4.95f); Cz(Mathf.Min(a, b), z + 4.95f, Mathf.Max(a, b), z + 5.05f); Cz(b - .05f, z - 5, b + .05f, z + 5); }
            for (int i = 0; i < 20; i++) { float a = i * .314f, b = a + .314f; float X = x + Mathf.Sin(a + .157f) * 3, Z = z + Mathf.Cos(a + .157f) * 3; y.At(X, Yuk(X, Z) + .075f, Z, a + .157f, () => y.Kutu(0, 0, 0, .98f, .01f, .1f, cz)); }
            float h = Yuk(x, z); Rk dr = 0x4c6a5a, bz = 0xf4f1ea;
            foreach (int q in YON) { float X = x + q * 20; y.Boru(X, h, z - 2, X, h + 2.2f, z - 2, .05f, bz); y.Boru(X, h, z + 2, X, h + 2.2f, z + 2, .05f, bz); y.Boru(X, h + 2.2f, z - 2, X, h + 2.2f, z + 2, .05f, bz); y.Boru(X, h + 2.2f, z - 2, X + q * 1.2f, h, z - 2, .05f, bz); y.Boru(X, h + 2.2f, z + 2, X + q * 1.2f, h, z + 2, .05f, bz); }
            for (float a = -22; a <= 22; a += 5.5f) foreach (int q in YON) { if (q < 0 && Mathf.Abs(a) < 3) continue; y.Boru(x + a, h, z + q * 14, x + a, h + 3.6f, z + q * 14, .05f, dr); }
            foreach (float e in new[] { .05f, 1.2f, 2.4f, 3.6f }) { y.Boru(x - 22, h + e, z + 14, x + 22, h + e, z + 14, .025f, dr, 3); y.Boru(x - 22, h + e, z - 14, x - 2.75f, h + e, z - 14, .025f, dr, 3); y.Boru(x + 2.75f, h + e, z - 14, x + 22, h + e, z - 14, .025f, dr, 3); foreach (int q in YON) y.Boru(x + q * 22, h + e, z - 14, x + q * 22, h + e, z + 14, .025f, dr, 3); }
            var ag = new List<Vector3>(); for (float a = -22; a < 22; a += .5f) for (int q = 0; q < 2; q++) { if (q == 1 && a > -3 && a < 2.6f) continue; float Z = z + (q == 0 ? 14 : -14); ag.Add(V(x + a, h, Z)); ag.Add(V(x + a, h + 3.6f, Z)); } for (float e = .4f; e < 3.6f; e += .4f) { ag.Add(V(x - 22, h + e, z + 14)); ag.Add(V(x + 22, h + e, z + 14)); } Cizgiler(ag, 0x6f8a7c);
            foreach (float a in new[] { -22f, 22 }) foreach (int q in YON) { y.Boru(x + a, h, z + q * 13.6f, x + a, h + 7.5f, z + q * 13.6f, .09f, 0x50565e, 6); y.Isik(1, .012f); y.Kutu(x + a - Mathf.Sign(a) * .3f, h + 7.4f, z + q * 13.4f, .5f, .4f, 1, 0xfff6d8); y.Isik(0, 0); }
            KutuEkle(x - 22, z + 13.9f, x + 22, z + 14.1f, h + 3.6f); KutuEkle(x - 22, z - 14.1f, x - 3, z - 13.9f, h + 3.6f); KutuEkle(x + 3, z - 14.1f, x + 22, z - 13.9f, h + 3.6f); KutuEkle(x - 22.1f, z - 14, x - 21.9f, z + 14, h + 3.6f); KutuEkle(x + 21.9f, z - 14, x + 22.1f, z + 14, h + 3.6f);
            Tabela("ÇAMUR ARENA HALI SAHA", 0x2c6e2f, 0xffffff, "Krampon şart, yetenek değil", x, h + 3.7f, z - 14.15f, 7, 1.3f, Mathf.PI); for (int q = 0; q < 5; q++) if (q != 2) Agac(x - 24 + q * 12, 17.8f, .9f, q % 2, r);
        }
        public static float evH;
        static void Evim(Zar r)
        {
            float x = EV_X, z = EV_Z; var y = Y(x, z); var b = Bina(x, z, false, EV_W, EV_D, 1, 0x9fc4c0, true, new Zar(5)); float h = evH = b.h0; Tabela("GEÇİCİ KRALLIK", 0x6b4421, 0xffe9c0, null, x, h + 2.75f, z + .16f, 2.6f, .42f, 0);
            foreach (int q in YON) { y.Kutu(x + q * 7.6f, h + .5f, z - 3.6f, .16f, 1.1f, 8, 0xd9cbb0, new Ay { alt = 0xa89a80 }); KutuEkle(x + q * 7.6f - .1f, z - 7.6f, x + q * 7.6f + .1f, z + .4f, h + 1.1f); }
            y.At(x + 6.2f, h, z - 3, () => { y.Kutu(0, 1.1f, 0, 2, 2.2f, 2, 0xa8713f, new Ay { alt = 0x7a5230 }); y.Kutu(0, 2.9f, 0, 2.0f, 1.2f, 2.0f, 0x6d7f86); for (int q = -3; q <= 3; q++) foreach (float w in new[] { 1.05f, -1.05f }) y.Boru(q * .32f, 2.3f, w, q * .32f, 3.5f, w, .025f, 0x7a5230, 3); y.Cati(0, 3.55f, 0, 2.6f, .7f, 2.6f, 0x355d7c, new Ay { kirma = true, ust = 0x4b7ba0 }); y.Kutu(0, 2.3f, 1.5f, 2.2f, .07f, .8f, 0xa8713f); });
            KutuEkle(x + 5.2f, z - 4, x + 7.2f, z - 2, h + 4); kumes = V(x + 6.2f, h + 2.4f, z - 1.5f); Agac(x - 6.4f, z - 5, 1, 0, r); Saksi(y, x - 3.2f, h, z + .7f, 1.2f, 0xc8303f); Saksi(y, x + 3.6f, h, z + .7f, 1, 0xf0cf4a);
        }
        // ---- Sanayi
        static void Hangar(float x, float z, float w, float d, bool tepe, Zar r, int kapi = 2, string ad = null, int zemin = 0, int renk = 0, string alt = null)
        {
            float a = tepe ? Mathf.PI : 0; int s = tepe ? 1 : -1; const float hh = 5; float zc = z + s * d / 2, h0 = Zemin(x, z - s); var y = Y(x, zc); Rk k = r.Sec<Rk>(0x8c9aa3, 0xa08a6c, 0x7e938a, 0x9c7566); KutuEkle(x - w / 2, zc - d / 2, x + w / 2, zc + d / 2, h0 + hh + 1.5f);
            y.At(x, h0, zc, a, () =>
            {
                y.Kutu(0, -1.2f, 0, w + .1f, 3.2f, d + .1f, 0x6e6a64); y.Kutu(0, hh / 2 + .3f, 0, w, hh - .6f, d, k, new Ay { alt = k * .7f, tabansiz = true }); y.Cati(0, hh, 0, w + .7f, 1.7f, d + .7f, 0x7d5e52, new Ay { yan = k * .9f, ust = 0x97705f }); for (int i = -4; i <= 4; i++) y.Kutu(i * w / 9, hh / 2 + .3f, d / 2 + .02f, .06f, hh - .6f, .05f, k * .82f);
                for (int i = 0; i < kapi; i++) { float X = (i - (kapi - 1) / 2f) * w / kapi, W = w / kapi; y.Kutu(X, 1.7f, d / 2 + .03f, W - 2.2f, 3.4f, .1f, 0x2a2826); y.Isik(.5f, .034f); y.Dort(V(X - W / 2 + 1.3f, .3f, d / 2 + .09f), V(X + W / 2 - 1.3f, .3f, d / 2 + .09f), V(X + W / 2 - 1.3f, 2.4f, d / 2 + .09f), V(X - W / 2 + 1.3f, 2.4f, d / 2 + .09f), 0x3a332c, 0x4a4036); y.Isik(0, 0); for (int q = 0; q < 6; q++) y.Kutu(X, 3.35f - q * .22f - (i > 0 ? .3f : 0), d / 2 + .1f, W - 2.3f, .19f, .06f, q % 2 == 1 ? 0xb9bec4 : 0xa4a9b0); y.Kutu(X - 1.2f, .7f, d / 2 + .2f, .9f, 1.3f, .5f, 0xb3261e, new Ay { alt = 0x7a1a14 }); for (int q = 0; q < 4; q++) y.Kutu(X - 1.2f, .3f + q * .28f, d / 2 + .46f, .7f, .03f, .02f, 0xc6cace); }
                foreach (int q in YON) { y.Boru(q * (w / 2 - .5f), 4.6f, d / 2, q * (w / 2 - .5f), 4.8f, d / 2 + .7f, .03f, 0x50565e); y.Isik(1, .012f); y.Silindir(q * (w / 2 - .5f), 4.72f, d / 2 + .75f, .16f, .05f, .14f, 8, 0xffd58a); y.Isik(0, 0); }
            });
            if (ad != null) Tabela(ad, zemin, renk, alt, x, h0 + 4.45f, z - s * .2f, 8.2f, 1.5f, a);
        }
        static void Lastik(float x, float z, int n) { var y = Y(x, z); float h = Zemin(x, z); for (int i = 0; i < n; i++) { y.Silindir(x + (i % 2) * .05f, h + .12f + i * .23f, z, .36f, .36f, .22f, 11, i % 2 == 1 ? 0x1c1c1f : 0x26262a, new Ay { acik = i < n - 1 }); if (i == n - 1) y.Silindir(x + (i % 2) * .05f, h + .235f + i * .23f, z, .2f, .2f, .01f, 9, 0x0e0e10); } DaireEkle(x, z, .4f, h + n * .23f); }
        static void Varil(float x, float z, Rk k) { var y = Y(x, z); float h = Zemin(x, z); y.Silindir(x, h + .45f, z, .3f, .3f, .9f, 11, k, new Ay { alt = k * .75f }); foreach (float q in new[] { .3f, .6f }) y.Silindir(x, h + q, z, .315f, .315f, .04f, 11, k * .7f); DaireEkle(x, z, .32f, h + .9f); }
        static void Konteyner(float x, float z, bool a, Rk k, float h1 = 0) { var y = Y(x, z); float h = Zemin(x, z) + h1; y.At(x, h, z, a ? Mathf.PI / 2 : 0, () => { y.Kutu(0, 1.25f, 0, 6, 2.5f, 2.4f, k, new Ay { alt = k * .78f }); for (int i = -7; i <= 7; i++) foreach (int q in YON) y.Kutu(i * .4f, 1.25f, q * 1.21f, .14f, 2.3f, .05f, k * .82f); foreach (int q in YON) { y.Boru(3.03f, .2f, q * .35f, 3.03f, 2.3f, q * .35f, .03f, 0xc6cace, 4); y.Kutu(3.02f, 1.25f, q * .6f, .02f, 2.2f, 1, k * .9f); } }); if (h1 == 0) KutuEkle(x - (a ? 1.2f : 3), z - (a ? 3 : 1.2f), x + (a ? 1.2f : 3), z + (a ? 3 : 1.2f), h + 5); }
        static void Sanayi(Zar r)
        {
            Hangar(EKREM_X, EKREM_Z, EKREM_W, EKREM_D, false, r, 2, "EGZOZCU EKREM", 0xd8a021, 0x1f2f52, "Modifiye · Bağırtı · Neon"); Hangar(135, -37.5f, 20, 13, true, r, 2, "KAYNAKÇI KIVILCIM", 0x30353f, 0xffb03a, "Gözlüksüz bakma"); Hangar(161, -37.5f, 21, 14, true, r, 2, "LASTİKÇİ PATLAK", 0x1c1c20, 0xe8e4da, "İsmimiz sizi korkutmasın"); Hangar(198, -37.5f, 22, 14, true, r, 2, "KAPORTACI ÇEKİÇ", 0x7a2f2f, 0xffffff, "Eskisinden yamuk olmaz"); Hangar(223, -37.5f, 20, 13, true, r);
            Hangar(200, 3.2f, 24, 15, false, r, 2, "HURDACI HÜSNÜ", 0x4c6a5a, 0xf2e6c8, "Demir, bakır, eski sevda"); Hangar(224, 3.2f, 18, 14, false, r, 1); Hangar(136, 16.8f, 20, 14, true, r, 2, "TORNACI TOPAÇ", 0x355d7c, 0xffffff, "Milimi milimine (aşağı yukarı)"); Hangar(160, 16.8f, 20, 14, true, r); Hangar(136, 55.2f, 22, 14, false, r); Hangar(161, 55.2f, 20, 14, false, r, 2, "MARANGOZ TALAŞ", 0x6b4421, 0xffe9c0, "Tahtadan anlarız");
            Rk[] vk = { 0x2f6fa8, 0xb3261e, 0xd8a021, 0x4c6a5a }; for (int q = 0; q < 14; q++) { float x = 126 + (q * 37 % 104), z = -20 + ((q * 7) % 5) * 1.6f; if (Mathf.Abs(x - 178) < 9) continue; if (q % 3 == 0) Lastik(x, z, 3 + q % 4); else Varil(x, z, vk[q % 4]); } Lastik(139, 4.8f, 4); Lastik(156.5f, 4.8f, 4);
            // boş arsa: Baykuşlar'ın yeri
            float h = Yuk(210, 36); var y = Y(210, 36); Rk a1 = 0x8d8272, a2 = 0x7c7264; Serit(186, 232, 20, 54, .03f, (a, b) => ((Mathf.FloorToInt(a / 3) * 7 + Mathf.FloorToInt(b / 3) * 3) % 4) != 0 ? a1 : a2, 3, 3); Konteyner(190, 24, true, 0x4b3577); Konteyner(228, 50, false, 0xb3561e); Konteyner(228, 47.4f, false, 0x355d7c); Konteyner(228.6f, 48.8f, false, 0x4c6a5a, 2.5f);
            foreach (var (x, z, a, t, c) in new[] { (196f, 50f, .4f, "sedan", 0x8a6a5a), (218f, 26f, 1.9f, "hb", 0x6f8a86) }) { var w = Y(x, z); w.At(x, h - .12f, z, V(0, a, .05f), () => Arac.ArabaGovde(w, t, c)); DaireEkle(x, z, 1.7f, h + 1.4f); }
            Varil(210, 38, 0x4a4038); ates = V(210, h + .95f, 38); Lastik(207.5f, 39, 2); Lastik(212.6f, 38.6f, 2); Lastik(210.6f, 35.4f, 2); y.Kutu(210, h + 1.2f, 55.4f, 40, 2.4f, .25f, 0xa39c90, new Ay { alt = 0x857e73 }); KutuEkle(190, 55.2f, 230, 55.6f, h + 2.4f); Tabela("BAYKUŞLAR UYUMAZ", 0, 0x5a3f9c, "gündüz uyuruz ama", 210, h + 1.3f, 55.27f, 11, 2.1f, Mathf.PI, true);
            Hangar(134, 68.8f, 21, 15, true, r, 1); Hangar(161, 68.8f, 21, 15, true, r, 1, "DEPO 7", 0x30353f, 0xffffff, "İçinde ne var sorma"); Hangar(199, 68.8f, 21, 15, true, r, 1); Hangar(224, 68.8f, 21, 15, true, r, 1);
            foreach (var (x, z, k, a) in new[] { (130, 100, 0xb3561e, false), (138, 100, 0x355d7c, false), (146, 99, 0x4c6a5a, true), (166, 100, 0x7a2f2f, false), (190, 100, 0xd8a021, false), (212, 99, 0x4b3577, true), (226, 100, 0x355d7c, false) }) { Konteyner(x, z, a, k); if (x % 3 != 0) Konteyner(x, z, a, (Rk)k * 1.3f, 2.5f); }
        }
        static void Sahil(Zar r)
        {
            Rk k1 = 0xcfc6b3, k2 = 0xb9c0c0; Serit(-124, 236, 118.2f, 124, .18f, (x, z) => ((Mathf.FloorToInt(x / 3 + 90) + Mathf.FloorToInt(z / 2)) & 1) != 0 ? k1 : k2, 3, 2); Bordur(236, 124, -124, 124, -.5f, .18f, false); foreach (var b in SahilBanklar) Bank(b.x, b.y, b.z); for (float x = -121; x < 234; x += 13.5f) if (Mathf.Abs(x - 28) > 6) Agac(x, 122.6f, 1.05f + r.F() * .25f, 2, r);
            const float sx = ISKELE_X, s1 = ISKELE_Z1; var y = Y(sx, 145); for (float z = 124; z < s1; z += .6f) y.Kutu(sx, .06f, z, ISKELE_W, .08f, .52f, r.F() < .5f ? 0xa8713f : 0x96633a); for (float z = 130; z < s1; z += 6) foreach (float q in new[] { -2.3f, 2.3f }) { y.Silindir(sx + q, -1.6f, z, .14f, .14f, 4.6f, 7, 0x6b4a30); y.Kutu(sx + q, 1, z, .12f, .1f, 6, 0x8a5c38); y.Kutu(sx + q, .58f, z, .05f, .05f, 6, 0x8a5c38); }
            var f = Y(sx, s1); f.At(sx, .1f, s1 - 2.6f, () => { f.Silindir(0, 2.2f, 0, 1.1f, .75f, 4.4f, 12, 0xf2ede0); foreach (float q in new[] { .9f, 2.5f }) f.Silindir(0, q, 0, 1.1f - q * .072f + .025f, 1.1f - (q + .7f) * .072f + .025f, .7f, 12, 0xc8202a); f.Silindir(0, 4.5f, 0, 1, 1, .15f, 12, 0x2b2724); f.Isik(1, .012f); f.Silindir(0, 4.92f, 0, .5f, .5f, .7f, 9, 0xfff0b8); f.Isik(0, 0); f.Silindir(0, 5.6f, 0, .85f, 0, .8f, 12, 0xc8202a); }); DaireEkle(sx, s1 - 2.6f, 1.1f, 6);
            void Kayik(float x, float z, float a, Rk k) { var w = Y(x, z); w.At(x, DENIZ + .15f, z, a, () => { w.Kutu(0, .15f, 0, 1.2f, .7f, 3.4f, k, new Ay { tx = 1.35f, tz = 1.15f, ust = 0x7a5230 }); w.Kutu(0, .15f, 2.1f, .7f, .6f, 1, k, new Ay { tx = .8f, tz = .6f, oz = .1f }); w.Kutu(0, .3f, 0, 1.66f, .08f, 3.92f, 0xf2ede0, new Ay { tabansiz = true }); w.Kutu(0, .56f, 0, 1.7f, .08f, .3f, 0xd9b98a); w.Kutu(0, .9f, -.9f, 1, .9f, .9f, 0xf2ede0); w.parlak = .7f; w.Kutu(0, 1.05f, -.44f, .8f, .35f, .02f, 0x2b4552); w.parlak = 0; w.Boru(0, .5f, 1, 0, 2.3f, 1, .03f, 0x7a5230); }); }
            Kayik(-96, 144, .6f, 0x2f7fc0); Kayik(-88, 148, 1.2f, 0xc8402f); Kayik(-104, 149, -.4f, 0xe8b92b); Kayik(36, 146, .1f, 0x5d8a43); Kayik(20, 152, .2f, 0xf2ede0);
            // midyeci
            var m = Y(88, 121); float h = Zemin(88, 121.4f); m.At(88, h, 121.6f, Mathf.PI, () => { m.Kutu(0, .8f, 0, 2.6f, .7f, 1.1f, 0x1f5f8b, new Ay { alt = 0x174a6e }); m.Kutu(0, 1.2f, .05f, 2.7f, .08f, 1.2f, 0xe6eaee); m.parlak = .5f; for (int q = 0; q < 18; q++) m.Kure(-1.1f + (q % 9) * .27f, 1.28f, -.15f + (q / 9) * .3f, .12f, .06f, .09f, 0x23242c, new Ay { s = 6, t = 3 }); m.parlak = 0; for (int q = 0; q < 4; q++) m.Kure(.9f + (q % 2) * .14f, 1.3f, .4f + (q / 2) * .12f, .07f, .06f, .06f, 0xf0cf4a, new Ay { s = 5, t = 3 }); foreach (int q in YON) { m.Silindir(q * .95f, .3f, 0, .3f, .3f, .1f, 11, 0x26262a, Kay(0, 0, 1.57f)); m.Boru(q * 1.2f, 1.2f, -.4f, q * 1.2f, 2.5f, -.4f, .03f, 0xdddddd); } m.Kutu(0, 2.55f, 0, 3, .1f, 1.7f, 0xe8b92b); for (int q = 0; q < 6; q++) m.Kutu(-1.25f + q * .5f, 2.42f, .86f, .5f, .2f, .02f, q % 2 == 1 ? 0xe8b92b : 0xf3ead6); m.Isik(1, .012f); m.Kutu(0, 2.45f, 0, .3f, .08f, .3f, 0xffe2a0); m.Isik(0, 0); });
            Tabela("MİDYE DÜNYASI", 0x1f5f8b, 0xffe14a, "Limon bizden", 88, h + 2.98f, 120.72f, 3, .66f, Mathf.PI); KutuEkle(86.6f, 121, 89.4f, 122.2f, h + 2.6f);
            Rk[] sm = { 0xc8402f, 0x2f7fc0, 0xe8b92b, 0x5fa58c }; for (int q = 0; q < 13; q++) { float x = -112 + q * 26 + r.F() * 8, z = 128 + r.F() * 3; if (Mathf.Abs(x - 28) < 8) continue; var w = Y(x, z); float g = Yuk(x, z); Rk c = sm[q % 4]; w.Boru(x, g, z, x + .15f, g + 2.3f, z, .035f, 0xeeeeee); for (int e = 0; e < 10; e++) { float a = e * .628f, b = a + .628f; Vector3 T = V(x + .15f, g + 2.62f, z), A = V(x + .15f + Mathf.Sin(a) * 1.45f, g + 2.08f, z + Mathf.Cos(a) * 1.45f), B = V(x + .15f + Mathf.Sin(b) * 1.45f, g + 2.08f, z + Mathf.Cos(b) * 1.45f); Rk k = e % 2 == 1 ? c : (Rk)0xf5f0e4; w.Uc(A, B, T, k); w.Uc(B, A, T, k * .6f); } w.Kutu(x + .9f, g + .3f, z + .3f, .7f, .08f, 1.7f, 0xf2ede0, Kay(.05f, .2f, 0)); w.Kutu(x + .75f, g + .55f, z - .55f, .7f, .08f, .7f, 0xf2ede0, Kay(-.9f, .2f, 0)); w.Kutu(x + .9f, g + .13f, z + .3f, .6f, .26f, 1.4f, 0xc9b98f, Kay(.05f, .2f, 0)); }
            // Kırmızı Kasklılar'ın duvarı
            { float g = Yuk(-62, 124); var w = Y(-62, 124); w.Kutu(-62, g + .9f, 124.2f, 9, 2.2f, .3f, 0xc9c0ae, new Ay { alt = 0xa89f8d }); Tabela("KIRMIZI KASKLILAR", 0, 0xc8202a, "BU SAHİL BİZİM (belediyenin)", -62, g + 1.1f, 124.04f, 8.6f, 1.7f, Mathf.PI, true); KutuEkle(-66.5f, 124, -57.5f, 124.4f, 2.4f); foreach (var (q, c) in new[] { (-70f, 0xc8202a), (-68.4f, 0x26262b), (-55.5f, 0xc8202a) }) { Arac.MotorSabit(Y(q, 121), q, Zemin(q, 121.5f), 121.5f, .5f, c); DaireEkle(q, 121.5f, .6f, 1.2f); } }
        }
        static void Ufuk(Zar r)
        {
            for (int q = 0; q < 120; q++) { float a = Mathf.PI + r.F() * Mathf.PI, R = 250 + r.F() * 90, x = 55 + Mathf.Cos(a) * R * 1.25f, z = -20 + Mathf.Sin(a) * R, h = Yuk(x, z), w = 9 + r.F() * 8, k = 7 + r.F() * 16; var y = Y(x, z); Rk c = Rk.Karis(DUVAR[r.N(12)], 0x9fb4bd, .3f); y.Kutu(x, h + k / 2 - 3, z, w, k + 6, w, c, new Ay { ust = 0xb06a50, alt = c * .7f, tabansiz = true }); for (int e = 0; e < 5; e++) { y.Isik(.5f, .06f + r.F() * .9f); y.Kutu(x + (r.F() - .5f) * w * .7f, h + 2 + r.F() * (k - 4), z + w / 2, 1, 1.2f, .1f, 0x4a5f6a); } y.Isik(0, 0); }
            for (int q = 0; q < 170; q++) { float x = -330 + r.F() * 780, z = -190 - r.F() * 130; Rk c = (Rk)0x4c7148 * (.8f + r.F() * .4f); Y(x, z).Silindir(x, Yuk(x, z) + 3.4f, z, 2.2f, 0, 7, 5, c * 1.2f, new Ay { alt = c * .7f }); }
            for (int q = 0; q < 70; q++) { bool s = q % 2 == 1; float x = s ? -155 - r.F() * 60 : 266 + r.F() * 60, z = -165 + r.F() * 270; Agac(x, z, 1.2f + r.F(), r.F() < .3f ? 1 : 0, r, false); }
        }
    }
}
