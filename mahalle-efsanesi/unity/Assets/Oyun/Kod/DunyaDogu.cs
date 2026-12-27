using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Yeni Mahalle: haritanın doğusu (6. sütundan sonrası). Silahçı ve poligon, liman, site, lunapark, rampa parkı, otel, köy, tarlalar.
    public static partial class Dunya
    {
        /// Poligon: atış çizgisi POL_Z0, hedefler +z'ye doğru, son duvar POL_Z1.
        public const float POL_X0 = 271.5f, POL_X1 = 297, POL_Z0 = 21, POL_Z1 = 54;
        /// Lunapark: dönme dolabın göbeği, atlıkarınca, gemi.
        public static readonly Vector3 DOLAP = new Vector3(345, 16.2f, 91), ATLI = new Vector3(321, 0, 95), GEMI = new Vector3(320, 0, 78);

        static void Dogu()
        {
            var r = new Zar(4242); foreach (var d in YeniDukkanlar) Bina(d.x, d.z, d.yon > 1, d.w, d.d, d.kat, d.renk, d.kat <= 2, r, d);
            for (int i = ESKI; i < VX.Length - 1; i++) for (int j = 0; j < HZ.Length - 1; j++) if (Blok(i, j) == null)
                    { var b = BlokKutu(i, j); float zk = b.z0 + .3f, zg = b.z1 - .3f; Sira(b.x0, b.x1, zk, true, j, r); if (j != 2) Sira(b.x0, b.x1, zg, false, j, r); else if (i == 6) Sira(289.6f, b.x1, zg, false, j, r); else if (i == 9) Sira(469.5f, b.x1, zg, false, j, r); Bahce(b, r); }
            PoligonYeri(r); Liman(r); Site(BlokKutu(7, 3), r, 3); Site(BlokKutu(7, 2), r, 11); LunaparkYeri(r); Eglence.Dunya(); Pist(r); Otel(r); Tarla(BlokKutu(7, 0), 0x7d9a3a, 0xc9a83a, r); Tarla(BlokKutu(8, 1), 0x9aa23a, 0xe0c24a, r); Tarla(BlokKutu(9, 0), 0x5f8f3f, 0x6fa84c, r); Ciftlik(r); Koru(r);
        }

        /// Yüksek apartman. Pencereler tek dörtgen: çok katlı olsa da ucuz.
        static void Kule(float x, float z, float w, float d, int kat, Rk dv, Rk serit, Zar r)
        {
            const float K = 2.9f; float h = Zemin(x, z), H = kat * K + .5f; var y = Y(x, z); KutuEkle(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h + H + 1);
            y.At(x, h, z, () =>
            {
                y.desen = 11; y.Kutu(0, -1, 0, w + .3f, 3.2f, d + .3f, dv * .45f, new Ay { ust = dv * .6f }); y.desen = 9; y.Kutu(0, .6f + (H - .6f) / 2, 0, w, H - .6f, d, dv, new Ay { alt = dv * .74f, tabansiz = true }); y.desen = 0;
                for (int f = 2; f < kat; f += 3) y.Kutu(0, f * K + .5f, 0, w + .16f, .3f, d + .16f, serit); y.Kutu(0, H + .3f, 0, w + .3f, .6f, d + .3f, serit * .9f, new Ay { ust = 0xa39c90 }); y.Kutu(w * .18f, H + 1.5f, 0, 3, 2.2f, 3, dv * .9f); y.Silindir(-w * .22f, H + 1.3f, d * .1f, .7f, .7f, 1.4f, 9, 0xd8dadc);
                for (int s = 0; s < 4; s++)
                {
                    bool on = s % 2 == 0; float W = on ? w : d, D = (on ? d : w) / 2; y.At(0, 0, 0, s * 1.570796f, () =>
                    {
                        int n = Mathf.Max(2, Mathf.FloorToInt(W / 3)); float a = W / n; for (int f = 0; f < kat; f++) for (int i = 0; i < n; i++)
                            {
                                float X = -W / 2 + a * (i + .5f), b = f * K + 2.1f; bool bal = on && (i == 0 || i == n - 1) && f > 0; if (f == 0 && s == 0 && i == n / 2) { y.Kutu(X, 1.3f, D + .05f, 2.2f, 2.6f, .1f, 0x3a4a52); y.Isik(.9f, .012f); y.Kutu(X, 2.9f, D + .6f, 2.8f, .14f, 1.3f, 0xffe6b0); y.Isik(0, 0); continue; }
                                y.Dort(V(X - .78f, b - .8f, D + .015f), V(X + .78f, b - .8f, D + .015f), V(X + .78f, b + .8f, D + .015f), V(X - .78f, b + .8f, D + .015f), 0xf1ece0); y.parlak = .75f; if (r.F() < .6f) y.Isik(.42f, .06f + r.F() * .93f); y.Dort(V(X - .66f, b - .68f, D + .03f), V(X + .66f, b - .68f, D + .03f), V(X + .66f, b + .68f, D + .03f), V(X - .66f, b + .68f, D + .03f), 0x2b4552, 0x6b8c9a); y.Isik(0, 0); y.parlak = 0;
                                if (bal) { y.Kutu(X, b - 1.35f, D + .6f, a * .92f, .12f, 1.2f, 0xd8d0c0); y.Kutu(X, b - .85f, D + 1.17f, a * .92f, .85f, .05f, serit, new Ay { alt = serit * .8f }); }
                            }
                    });
                }
            });
        }
        static void Site(BlokK b, Zar r, int tohum)
        {
            Rk[] dv = { 0xefe2c6, 0xd9e3e8, 0xf0cfb4, 0xdfe6cf }, sr = { 0xc8602c, 0x2f6f8f, 0x8f3a3a, 0x5a7a3a }; float ox = (b.x0 + b.x1) / 2, oz = (b.z0 + b.z1) / 2; int n = 0; foreach (float q in new[] { -1f, 1 }) foreach (float e in new[] { -1f, 1 }) { int t = (n * 7 + tohum) % 4; Kule(ox + q * 15.5f, oz + e * 12, 14, 11, 7 + (n * 5 + tohum) % 6, dv[t], sr[(t + n) % 4], r); n++; }
            Rk c1 = 0xc9bfae, c2 = 0xbab09f; Serit(ox - 5.5f, ox + 5.5f, b.z0, b.z1, .05f, (x, z) => ((Mathf.FloorToInt(x / 1.5f) + Mathf.FloorToInt(z / 1.5f)) & 1) != 0 ? c1 : c2, 1.6f, 3); for (int i = 0; i < 4; i++) { float z = b.z0 + 5 + i * 9.5f; Agac(ox + (i % 2 == 0 ? 3.6f : -3.6f), z, .9f, i % 2, r); }
            // çocuk parkı: kaydırak ve salıncak
            var y = Y(ox, oz); float h = Zemin(ox, oz); y.Kutu(ox - 2.5f, h + 1.1f, oz, 1.2f, 2.2f, 1.2f, 0xf0b93a, new Ay { alt = 0xc8901c }); y.Dort(V(ox - 3.05f, h + 2.2f, oz + .6f), V(ox - 1.95f, h + 2.2f, oz + .6f), V(ox - 1.95f, h + .15f, oz + 3.2f), V(ox - 3.05f, h + .15f, oz + 3.2f), 0xd8432f); y.Dort(V(ox - 3.05f, h + .15f, oz + 3.2f), V(ox - 1.95f, h + .15f, oz + 3.2f), V(ox - 1.95f, h + 2.2f, oz + .6f), V(ox - 3.05f, h + 2.2f, oz + .6f), 0xd8432f); KutuEkle(ox - 3.1f, oz - .6f, ox - 1.9f, oz + 1.6f, h + 2);
            foreach (int q in YON) { y.Boru(ox + 2.6f + q * 1.6f, h, oz - 1, ox + 2.6f + q * 1.6f, h + 2.4f, oz, .05f, 0x3f7fae); y.Boru(ox + 2.6f + q * 1.6f, h, oz + 1, ox + 2.6f + q * 1.6f, h + 2.4f, oz, .05f, 0x3f7fae); y.Boru(ox + 2.6f + q * .8f, h + 2.4f, oz, ox + 2.6f + q * .8f, h + .55f, oz + .1f, .015f, 0x555555, 3); y.Kutu(ox + 2.6f + q * .8f, h + .52f, oz + .1f, .5f, .05f, .22f, 0xc8302a); } y.Boru(ox + 1, h + 2.4f, oz, ox + 4.2f, h + 2.4f, oz, .05f, 0x3f7fae);
        }

        /// Silahçının yanındaki açık poligon: saçaklı atış çizgisi, kum yığını, yan duvarlar. Hedefleri Silah.cs oynatır.
        static void PoligonYeri(Zar r)
        {
            float ox = (POL_X0 + POL_X1) / 2, h = Zemin(ox, 30); Rk k1 = 0xb9a884, k2 = 0xae9d79; Serit(POL_X0, POL_X1, 16.4f, 55.4f, .05f, (x, z) => z < 22.5f ? (((Mathf.FloorToInt(x) + Mathf.FloorToInt(z)) & 1) != 0 ? (Rk)0x9b958a : (Rk)0x8f897e) : ((Mathf.FloorToInt(x / 3) * 5 + Mathf.FloorToInt(z / 3) * 3) % 4) != 0 ? k1 : k2, 2, 2);
            foreach (float x in new[] { POL_X0, POL_X1 }) { for (float z = 23; z < 55; z += 8) { var w = Y(x, z); w.desen = 7; w.Kutu(x, h + 1.4f, z + 4, .3f, 2.8f, 8, 0xb0704c); w.desen = 0; w.Kutu(x, h + 2.86f, z + 4, .42f, .12f, 8, 0xd8d0c0); } KutuEkle(x - .15f, 23, x + .15f, 55.4f, h + 2.9f); }
            var y = Y(ox, 54); y.Kutu(ox, h + 1.9f, 55.5f, 25.5f, 3.8f, .3f, 0x8f897e); for (int i = 0; i < 10; i++) y.Kure(POL_X0 + 1.3f + i * 2.55f, h + .1f, 54.2f, 2, 1.9f + (i * 7 % 3) * .25f, 1.3f, 0xcdb27c, new Ay { s = 8, t = 5, alt = 0x9a8152 }); KutuEkle(POL_X0, 53.6f, POL_X1, 55.7f, h + 3.8f);
            // saçak ve beş atış yeri
            foreach (float x in new[] { POL_X0 + .3f, ox - 4.2f, ox + 4.2f, POL_X1 - .3f }) { Y(x, 20).Silindir(x, h + 1.6f, 23, .09f, .09f, 3.2f, 7, 0x4a3a2a); Y(x, 20).Silindir(x, h + 1.45f, 18.4f, .09f, .09f, 2.9f, 7, 0x4a3a2a); DaireEkle(x, 23, .1f, h + 3); DaireEkle(x, 18.4f, .1f, h + 3); }
            for (int i = 0; i < 10; i++) { float x = POL_X0 + 1.275f + i * 2.55f; Y(x, 21).Kutu(x, h + 3.2f, 20.7f, 2.53f, .1f, 5.6f, i % 2 == 0 ? 0x44603f : 0x52704a, Kay(-.06f, 0, 0)); }
            for (int i = 0; i < 5; i++) { float x = POL_X0 + 2.75f + i * 5; var w = Y(x, 23); w.Kutu(x, h + .95f, 22.9f, 3f, .1f, .7f, 0x7a5230); foreach (int q in YON) w.Kutu(x + q * 1.35f, h + .46f, 22.9f, .12f, .92f, .6f, 0x5a3c22); KutuEkle(x - 1.5f, 22.55f, x + 1.5f, 23.25f, h + 1); w.Kutu(x + 1.2f, h + 1.07f, 22.9f, .3f, .14f, .2f, i % 2 == 0 ? 0xc8302a : 0x2f6f8f); Yazi.Ekle((i + 1).ToString(), 0, V(x, h + 2.75f, 18.1f), Mathf.PI, .6f, 1, 0xffd34d, .75f, .02f); }
            Tabela("POLİGON", 0x26332b, 0xffd34d, "Şakir'den sıkı atış", ox, h + 3.95f, 17.7f, 8, 1.35f, Mathf.PI); Varil(POL_X0 + 1.2f, 25, 0xb3261e); Varil(POL_X1 - 1.2f, 25, 0x2f6fa8);
            // arka bahçe: silahçının deposu
            Konteyner(252, 47, false, 0x4c6a5a); Konteyner(252, 50.4f, false, 0x355d7c); Agac(259, 50, 1.1f, 0, r); Agac(249, 38, 1, 1, r); Agac(264, 40, .9f, 0, r);
        }
        static void Liman(Zar r)
        {
            Rk a1 = 0x8d8a82, a2 = 0x807d76; Serit(246.4f, 297.6f, 68.4f, 105.6f, .04f, (x, z) => ((Mathf.FloorToInt(x / 4) + Mathf.FloorToInt(z / 4)) & 1) != 0 ? a1 : a2, 4, 4); Hangar(259, 68.8f, 22, 14, true, r, 2, "LİMAN AMBARI", 0x174a6e, 0xffffff, "Balık kokusu bedava"); Rk[] k = { 0xb3561e, 0x355d7c, 0x4c6a5a, 0x7a2f2f, 0xd8a021, 0x4b3577 };
            for (int i = 0; i < 6; i++) { float x = 251 + i * 8.4f, z = 101.5f; Konteyner(x, z, false, k[i]); if (i % 3 != 1) Konteyner(x, z, false, (Rk)k[(i + 2) % 6] * 1.15f, 2.5f); if (i % 3 == 0) Konteyner(x, z, false, k[(i + 4) % 6], 5); } for (int i = 0; i < 3; i++) { Konteyner(279 + i * 6.8f, 82, true, k[(i * 2 + 1) % 6]); if (i == 1) Konteyner(279 + i * 6.8f, 82, true, k[4], 2.5f); }
            // vinç
            var y = Y(289, 94); float h = Zemin(289, 94); Rk s = 0xe8b92b; foreach (float q in new[] { -4f, 4 }) foreach (float e in new[] { -2.4f, 2.4f }) { y.Boru(289 + q, h, 94 + e, 289 + q * .55f, h + 15, 94 + e * .6f, .22f, s, 6); DaireEkle(289 + q, 94 + e, .4f, h + 14); } y.Kutu(289, h + 5, 91.8f, 7.4f, .25f, .25f, s); y.Kutu(289, h + 5, 96.2f, 7.4f, .25f, .25f, s); y.Kutu(289, h + 15.2f, 94, 5.4f, .7f, 3.8f, s * .9f); y.Kutu(289, h + 16.6f, 96, 2.2f, 2, 2.2f, 0xf2ede0); y.Kutu(289, h + 17.9f, 104, 1, 1, 34, s, new Ay { alt = s * .7f }); y.Kutu(289, h + 17.6f, 86.6f, 2.4f, 1.8f, 2.6f, 0x5a5f66); y.Boru(289, h + 21.5f, 95, 289, h + 18.3f, 119, .05f, 0x333333, 4); y.Boru(289, h + 15.4f, 95, 289, h + 21.6f, 95, .2f, s, 6); y.Boru(289, h + 17.6f, 113, 289, h + 9.5f, 113, .04f, 0x333333, 4); y.Kutu(289, h + 8.3f, 113, 2.4f, 2.4f, 5.6f, 0xb3261e);
            // açıkta bekleyen yük gemisi
            var g = Y(272, 176); g.At(272, DENIZ, 176, 1.571f, () => { g.Kutu(0, 2.2f, 0, 8, 5.4f, 44, 0x8f2a22, new Ay { tx = 1.12f, tz = 1.05f, alt = 0x5a1a16 }); g.Kutu(0, 5, 0, 9, .5f, 46.4f, 0xf2ede0); g.Kutu(0, 9, -17, 7, 8, 7, 0xf2ede0, new Ay { alt = 0xd8d0c0 }); g.Isik(.6f, .3f); g.Kutu(0, 11.4f, -13.4f, 6, 1.1f, .1f, 0x2b4552); g.Isik(0, 0); g.Silindir(0, 15, -18, 1.1f, .9f, 4.4f, 10, 0x1d5b86); for (int i = 0; i < 10; i++) g.Kutu(i % 2 == 0 ? -2 : 2, 6.5f + (i % 3 == 0 ? 2.5f : 0), -9 + (i / 2) * 6.3f, 3.8f, 2.5f, 6, k[i % 6]); }); Yazi.Ekle("SALLANTI", 0, V(262, DENIZ + 3.6f, 171.4f), Mathf.PI, 1.7f, 12, 0xffffff, .4f, .02f);
        }
        static void LunaparkYeri(Zar r)
        {
            Rk p1 = 0xd9b9a0, p2 = 0xcba88f; Serit(310.4f, 359.6f, 68.4f, 105.6f, .05f, (x, z) => ((Mathf.FloorToInt(x / 2) + Mathf.FloorToInt(z / 2)) & 1) != 0 ? p1 : p2, 2.6f, 2.6f); Rk[] c = { 0xe0503a, 0xf0c93a, 0x3f9e8a, 0x4f7fd0, 0xe07ab0 };
            // kapı
            float h = Zemin(326.3f, 69); var y = Y(326.3f, 69); foreach (int q in YON) { for (int i = 0; i < 6; i++) y.Silindir(326.3f + q * 5, h + .4f + i * .8f, 69, .45f, .45f, .8f, 10, i % 2 == 0 ? (Rk)0xe0503a : (Rk)0xf4efe2); y.Isik(.8f, .012f); y.Kure(326.3f + q * 5, h + 5.3f, 69, .6f, .6f, .6f, 0xf0c93a); y.Isik(0, 0); DaireEkle(326.3f + q * 5, 69, .5f, h + 5); } Tabela("BALON LUNAPARK", 0x7a2f6f, 0xffe27a, "Dönen dönene", 326.3f, h + 5, 68.9f, 9.4f, 1.6f, Mathf.PI);
            // dönme dolabın ayakları ve binme yeri
            float hx = DOLAP.x, hz = DOLAP.z, hy = Zemin(hx, hz); var w = Y(hx, hz); foreach (int e in YON) { foreach (int q in YON) { w.Boru(hx + q * 6, hy, hz + e * 3, hx, hy + DOLAP.y, hz + e * 1.7f, .22f, 0xf4efe2, 7); DaireEkle(hx + q * 6, hz + e * 3, .3f, hy + 4); } w.Boru(hx - 3, hy + DOLAP.y / 2, hz + e * 2.35f, hx + 3, hy + DOLAP.y / 2, hz + e * 2.35f, .12f, 0xe07ab0); } w.Boru(hx, hy + DOLAP.y, hz - 2.2f, hx, hy + DOLAP.y, hz + 2.2f, .4f, 0x4a4f57, 10); w.Kutu(hx, hy + .2f, hz, 6, .4f, 3.4f, 0x8a5c38, new Ay { ust = 0xb98a5a }); KutuEkle(hx - 3, hz - 1.7f, hx + 3, hz + 1.7f, hy + 1.2f);
            Tabela("DÖNME DOLAP", 0x4f3a8c, 0xffffff, "Yukarıda çığlık serbest", hx, hy + 1.3f, hz - 3.4f, 3.6f, .9f, Mathf.PI); foreach (int q in YON) w.Kutu(hx + q * 1.5f, hy + .45f, hz - 3.45f, .1f, .9f, .1f, 0x5a3c22);
            // atlıkarınca kaidesi, geminin ayakları
            float ah = Zemin(ATLI.x, ATLI.z); var a = Y(ATLI.x, ATLI.z); a.Silindir(ATLI.x, ah + .15f, ATLI.z, 5.4f, 5.4f, .3f, 24, 0x7a2f6f, new Ay { ust = 0xd9b98a }); DaireEkle(ATLI.x, ATLI.z, 5.3f, ah + 4); float gh = Zemin(GEMI.x, GEMI.z); var g = Y(GEMI.x, GEMI.z); foreach (int e in YON) foreach (int q in YON) { g.Boru(GEMI.x + q * 3, gh, GEMI.z + e * 2, GEMI.x, gh + 7, GEMI.z + e * 2, .16f, 0x3f7fae, 7); DaireEkle(GEMI.x + q * 3, GEMI.z + e * 2, .25f, gh + 3); } g.Boru(GEMI.x, gh + 7, GEMI.z - 2.1f, GEMI.x, gh + 7, GEMI.z + 2.1f, .14f, 0x4a4f57); KutuEkle(GEMI.x - 4.6f, GEMI.z - 1.8f, GEMI.x + 4.6f, GEMI.z + 1.8f, gh + 3);
            // çadır büfeler
            void Cadir(float x, float z, float aci, Rk k, string ad, Rk yz) { float hh = Zemin(x, z); var t = Y(x, z); t.At(x, hh, z, aci, () => { t.Kutu(0, .55f, 0, 3.2f, 1.1f, 2, k, new Ay { alt = k * .75f }); t.Kutu(0, 1.13f, .1f, 3.4f, .08f, 2.3f, 0xf4efe2); foreach (int q in YON) foreach (int e in YON) t.Boru(q * 1.5f, 1.1f, e * .9f, q * 1.5f, 2.7f, e * .9f, .04f, 0xf4efe2, 5); for (int i = 0; i < 8; i++) { float X = -1.8f + i * .45f; Rk b = i % 2 == 0 ? k : (Rk)0xf4efe2; t.Dort(V(X, 2.6f, 1.3f), V(X + .45f, 2.6f, 1.3f), V(X + .45f, 3.3f, 0), V(X, 3.3f, 0), b); t.Dort(V(X + .45f, 2.6f, -1.3f), V(X, 2.6f, -1.3f), V(X, 3.3f, 0), V(X + .45f, 3.3f, 0), b); t.Dort(V(X, 2.32f, 1.31f), V(X + .45f, 2.32f, 1.31f), V(X + .45f, 2.6f, 1.31f), V(X, 2.6f, 1.31f), b * .9f); } t.Isik(1, .012f); t.Kure(0, 2.35f, .3f, .1f, .1f, .1f, 0xffe2a0, new Ay { s = 6, t = 4 }); t.Isik(0, 0); }); Yazi.Ekle(ad, 0, V(x + Mathf.Sin(aci) * 1.03f, hh + .62f, z + Mathf.Cos(aci) * 1.03f), aci, .42f, 2.9f, yz, .6f, .02f); KutuEkle(x - 1.8f, z - 1.8f, x + 1.8f, z + 1.8f, hh + 3); }
            Cadir(338.5f, 72.6f, Mathf.PI, 0xe0503a, "PAMUK ŞEKER", 0xffffff); Cadir(345, 72.6f, Mathf.PI, 0x3f9e8a, "MISIR", 0xffffff); Cadir(354, 75, -1.571f, 0x4f7fd0, "GAZOZ", 0xffffff);
            // ışıklı ip: direkten direğe ampuller
            var dr = new[] { V(312, 0, 70), V(326, 0, 86), V(334, 0, 104), V(358, 0, 104), V(358, 0, 70), V(340, 0, 78) }; for (int i = 0; i < dr.Length; i++) { var p = dr[i]; float hh = Zemin(p.x, p.z); Y(p.x, p.z).Silindir(p.x, hh + 2.6f, p.z, .07f, .06f, 5.2f, 6, 0x50565e); DaireEkle(p.x, p.z, .1f, hh + 5); dr[i].y = hh + 5.1f; } for (int i = 0; i < dr.Length; i++) { Vector3 A = dr[i], B = dr[(i + 1) % dr.Length]; int n = Mathf.RoundToInt((B - A).magnitude / 1.3f); Vector3 on = A; for (int q = 1; q <= n; q++) { float t = q / (float)n; var p = Vector3.Lerp(A, B, t) - V(0, Mathf.Sin(t * Mathf.PI) * .8f, 0); var u = Y(p.x, p.z); u.Boru(on, p, .012f, 0x333333, 3); if (q < n) { u.Isik(1, .012f); u.Kutu(p.x, p.y - .1f, p.z, .13f, .16f, .13f, c[(i + q) % 5]); u.Isik(0, 0); } on = p; } }
            Agac(313, 103, 1, 2, r); Agac(356.5f, 90, 1, 2, r); Bank(331, 80, 1.571f); Bank(331, 90, 1.571f);
        }
        /// Rampa parkı: iki blokluk toprak alan, lastik yığınları, küçük tribün. Rampaların kendisi Rampa.cs'tedir.
        static void Pist(Zar r)
        {
            Rk a1 = 0xb08d5e, a2 = 0xa28053; foreach (int i in new[] { 8, 9 }) { var b = BlokKutu(i, 3); Serit(b.x0 + .2f, b.x1 - .2f, b.z0 + .2f, b.z1 - .2f, .05f, (x, z) => ((Mathf.FloorToInt(x / 3) * 7 + Mathf.FloorToInt(z / 3) * 3) % 5) < 3 ? a1 : a2, 3, 3); }
            Rampa.Dunya(); foreach (var (x, z, n) in new[] { (374f, 18f, 3), (376f, 17.6f, 2), (374.4f, 54, 4), (438f, 18f, 3), (486f, 18, 4), (485.5f, 53.8f, 3), (483.6f, 54.2f, 2), (422f, 54f, 2) }) Lastik(x, z, n);
            float h = Zemin(462, 53); for (int s = 0; s < 3; s++) { var y = Y(462, 54); y.Kutu(462, h + .3f + s * .45f, 52.4f + s * .9f, 16, .12f, .85f, 0xa8713f); y.Kutu(462, h + .15f + s * .45f, 52.8f + s * .9f, 16, .3f + s * .1f, .1f, 0x7a5230); } KutuEkle(454, 51.9f, 470, 55.2f, h + 1.4f); Tabela("RAMPA PARKI", 0x1c1f26, 0xf2b91f, "Uçan kendi sorumluluğunda uçar", 407, Zemin(407, 17) + 3.4f, 17, 8, 1.5f, Mathf.PI); foreach (int q in YON) { Y(407, 17).Silindir(407 + q * 3.6f, Zemin(407, 17) + 1.4f, 17.1f, .08f, .08f, 2.9f, 6, 0x50565e); DaireEkle(407 + q * 3.6f, 17.1f, .1f, 3); }
        }
        static void Otel(Zar r)
        {
            Serit(372.4f, 423.6f, 68.4f, 105.6f, .04f, (x, z) => ((Mathf.FloorToInt(x / 2) + Mathf.FloorToInt(z / 2)) & 1) != 0 ? (Rk)0xe0d6c2 : (Rk)0xd4c9b4, 3, 3); Kule(398, 77, 30, 13, 9, 0xf4efe2, 0x2f8fa8, r); float h = Zemin(398, 97); Tabela("DENİZ OTEL", 0x174a6e, 0xffffff, "Denizi görür, deniz de sizi", 398, h + 4.6f, 70.35f, 9, 1.5f, Mathf.PI);
            var y = Y(398, 97); y.Kutu(398, h + .12f, 97, 17, .3f, 9, 0xf4efe2); y.parlak = .8f; y.Isik(.35f, .034f); y.Dort(V(390.6f, h + .29f, 100.4f), V(405.4f, h + .29f, 100.4f), V(405.4f, h + .29f, 93.6f), V(390.6f, h + .29f, 93.6f), 0x3fb4c8, 0x7fd8e0); y.Isik(0, 0); y.parlak = 0; KutuEkle(389.5f, 92.5f, 406.5f, 101.5f, h + .6f);
            for (int i = 0; i < 6; i++) { float x = 383 + i * 6, z = 104; var w = Y(x, z); w.Kutu(x, h + .3f, z, .7f, .1f, 1.7f, 0xf2ede0); w.Kutu(x, h + .5f, z + .8f, .7f, .08f, .6f, 0xf2ede0, Kay(-.7f, 0, 0)); } foreach (float x in new[] { 376f, 382, 414, 420 }) { Agac(x, 100, 1.1f, 2, r); Agac(x, 88, 1.1f, 2, r); }
        }
        static void Tarla(BlokK b, Rk ek, Rk ust, Zar r)
        {
            Rk t1 = 0x8a6a44, t2 = 0x7c5e3b; Serit(b.x0 + 1, b.x1 - 1, b.z0 + 1, b.z1 - 1, .03f, (x, z) => (Mathf.FloorToInt(z / 1.1f) & 1) != 0 ? t1 : t2, 5, 1.1f);
            for (float z = b.z0 + 3; z < b.z1 - 3; z += 2.2f) for (float x = b.x0 + 3; x < b.x1 - 6; x += 3.2f) { float bx = x + r.F() * .6f, h = Yuk(bx + 1.4f, z), k = .5f + r.F() * .5f; var y = Y(bx, z); y.salin = .06f; y.Kutu(bx + 1.4f, h + k / 2, z, 2.9f, k, .7f, ek * (.85f + r.F() * .3f), new Ay { ust = ust, tx = .96f, tz = .6f, alt = ek * .5f, tabansiz = true }); y.salin = 0; }
            // korkuluk
            float ox = (b.x0 + b.x1) / 2 + 1.1f, oz = (b.z0 + b.z1) / 2 + 1.1f, hh = Yuk(ox, oz); var w = Y(ox, oz); w.Boru(ox, hh, oz, ox, hh + 2.1f, oz, .05f, 0x7a5230); w.Boru(ox - .9f, hh + 1.5f, oz, ox + .9f, hh + 1.5f, oz, .05f, 0x7a5230); w.Kutu(ox, hh + 1.35f, oz, .6f, .8f, .3f, 0xc8432f); w.Kure(ox, hh + 2.1f, oz, .2f, .23f, .2f, 0xe0c08a); w.Silindir(ox, hh + 2.32f, oz, .42f, .42f, .05f, 10, 0xb98a3a); w.Silindir(ox, hh + 2.45f, oz, .24f, .16f, .25f, 10, 0xb98a3a);
        }
        static void Ciftlik(Zar r)
        {
            float h = Zemin(452, -56); Hangar(452, -50.6f, 18, 12, false, r, 2, "HASAN EMMİ", 0x7a2f1f, 0xffe9c0, "Süt, yumurta, nasihat"); Sira(464, 487, -50.5f, false, 1, r); Rk samanA = 0xe0bd5a, samanB = 0xc9a040;
            for (int i = 0; i < 9; i++) { float x = 442 + (i % 3) * 1.7f + (i / 3) * .4f, z = -82 + (i / 3) * 1.6f, hh = Yuk(x, z); Y(x, z).Silindir(x, hh + .7f, z, .72f, .72f, 1.3f, 12, samanA, new Ay { don = V(0, 0, 1.571f), alt = samanB }); } KutuEkle(441, -83, 447.6f, -77.8f, h + 1.4f);
            void Inek(float x, float z, float a, Rk k) { float hh = Zemin(x, z); var y = Y(x, z); y.At(x, hh, z, a, () => { y.Kutu(0, 1, 0, .7f, .75f, 1.6f, 0xf4efe6, new Ay { alt = 0xd8d0c4 }); y.Kutu(.05f, 1.1f, .2f, .72f, .5f, .6f, k); y.Kutu(-.04f, 1.05f, -.5f, .71f, .4f, .35f, k); y.Kutu(0, 1.45f, 1.05f, .42f, .42f, .6f, 0xf4efe6); y.Kutu(0, 1.32f, 1.38f, .36f, .24f, .16f, 0xe8a9a0); foreach (int q in YON) { y.Kutu(q * .3f, 1.62f, .9f, .22f, .1f, .08f, k); y.Kutu(q * .14f, 1.76f, .95f, .06f, .18f, .06f, 0xe0d0a8); foreach (int e in YON) y.Kutu(q * .24f, .32f, e * .6f, .15f, .64f, .15f, 0xf4efe6, new Ay { alt = 0x3a3430 }); } y.Boru(0, 1.3f, -.8f, 0, .6f, -.95f, .03f, 0xf4efe6, 4); }); DaireEkle(x, z, .8f, hh + 1.6f); }
            Inek(460, -78, .4f, 0x3a3230); Inek(466, -72, 2.2f, 0x8a5a34); Inek(472, -80, -1, 0x3a3230); Inek(456, -70, 1.7f, 0x8a5a34);
            // çit
            for (float x = 450; x < 480; x += 3) foreach (float z in new[] { -86f, -64 }) { float a = Yuk(x, z), b = Yuk(x + 3, z); var y = Y(x, z); y.Kutu(x, a + .6f, z, .14f, 1.2f, .14f, 0x8a6a48); y.Boru(x, a + .95f, z, x + 3, b + .95f, z, .05f, 0xa8835a, 4); y.Boru(x, a + .55f, z, x + 3, b + .55f, z, .05f, 0xa8835a, 4); } KutuEkle(450, -86.1f, 480, -85.9f, h + 1.4f); KutuEkle(450, -64.1f, 480, -63.9f, h + 1.4f);
            // traktör
            { float x = 441, z = -66, hh = Zemin(x, z); var y = Y(x, z); y.At(x, hh, z, .5f, () => { y.parlak = .4f; y.Kutu(0, 1.05f, .7f, .8f, .7f, 1.7f, 0xc8302a, new Ay { alt = 0x8f1d1a }); y.parlak = 0; y.Kutu(0, .95f, -.5f, 1, .5f, 1.1f, 0x3a3f46); y.Kutu(0, 1.4f, -.7f, .6f, .12f, .5f, 0x26262a); y.Kutu(0, 1.7f, -.95f, .6f, .6f, .1f, 0x26262a); foreach (int q in YON) { y.Silindir(q * .75f, .8f, -.7f, .8f, .8f, .4f, 16, 0x1f1f22, Kay(0, 0, 1.571f)); y.Silindir(q * .77f, .8f, -.7f, .42f, .42f, .42f, 12, 0xe8b92b, Kay(0, 0, 1.571f)); y.Silindir(q * .55f, .42f, 1.2f, .42f, .42f, .26f, 12, 0x1f1f22, Kay(0, 0, 1.571f)); foreach (int e in YON) y.Boru(q * .5f, 1.2f, -.2f - (e > 0 ? 0 : 1.1f), q * .5f, 2.5f, -.2f - (e > 0 ? 0 : 1.1f), .04f, 0x26262a, 4); } y.Kutu(0, 2.52f, -.75f, 1.3f, .08f, 1.5f, 0xc8302a); y.Silindir(.3f, 1.9f, 1.2f, .05f, .05f, 1, 7, 0x26262a); }); DaireEkle(x, z, 1.5f, hh + 2.4f); }
        }
        static void Koru(Zar r)
        {
            var b = BlokKutu(8, 0); for (int i = 0; i < 26; i++) { float x = b.x0 + 3 + r.F() * (b.x1 - b.x0 - 6), z = b.z0 + 3 + r.F() * (b.z1 - b.z0 - 6); if (Hip(x - 398, z + 124) < 8) continue; Agac(x, z, 1.1f + r.F() * .7f, r.F() < .7f ? 1 : 0, r); }
            foreach (var (x, z, a) in new[] { (394f, -124f, .3f), (402f, -121f, 1.2f), (398.5f, -129f, -.4f) }) { float h = Zemin(x, z); var y = Y(x, z); y.At(x, h, z, a, () => { y.Kutu(0, .78f, 0, 1.9f, .08f, .8f, 0xa8713f); foreach (int q in YON) { y.Kutu(0, .45f, q * .75f, 1.9f, .07f, .32f, 0x96633a); y.Kutu(q * .7f, .4f, 0, .1f, .78f, 1.3f, 0x7a5230); } }); DaireEkle(x, z, 1, h + .9f); }
        }
    }
}
