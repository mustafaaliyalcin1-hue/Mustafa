using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.UI;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Gidilecek yer: haritada rota, dünyada işaret. Tek hedef vardır.
    public static class Hedef
    {
        public static bool var; public static float x, z; public static string ad; public static bool elle, rehber; public static List<Vector2> rota; public static float uzaklik;   // uzaklik: yol boyu (m)
        /// Doğruysa rota yeniden hesaplanmaz ve kısaltılmaz: çağıran (yarış) listeyi kendi yazar. Koy ve Sil false yapar.
        public static bool sabitRota;
        static float bekle; static Vector2 bas;   // bekle: yeniden hesaba kalan süre · bas: üstünde gidilen yol parçasının başı

        /// is: iş hedefi (oyuncu haritadan değiştiremez) · elle: haritadan/telefondan seçildi · rehber: başlangıç rehberi
        public static void Koy(float hx, float hz, string hAd, bool el = false, bool rh = false)
        {
            bool ayni = var && !sabitRota && rota != null && hAd == ad && Hip(hx - x, hz - z) < 1.5f; var = true; x = hx; z = hz; ad = hAd; elle = el; rehber = rh; sabitRota = false; if (!ayni) Hesapla();
        }
        public static void Sil() { var = false; rota = null; elle = rehber = sabitRota = false; uzaklik = 0; }

        static void Hesapla()
        {
            MiniHarita.Konum(out float px, out float pz); bekle = 1; float d = Hip(x - px, z - pz);
            if (d < 26 && Isin(new Vector3(px, Yuk(px, pz) + 1, pz), new Vector3(x, Yuk(x, z) + 1, z)) >= 1) { rota = rota ?? new List<Vector2>(); rota.Clear(); rota.Add(new Vector2(px, pz)); rota.Add(new Vector2(x, z)); } else rota = Harita.Rota(px, pz, x, z);
            bas = rota[0]; uzaklik = RotaUz(rota);
        }
        /// Noktanın doğru parçasına uzaklığı.
        public static float ParcaUzak(Vector2 p, Vector2 a, Vector2 b) { var d = b - a; float l = d.sqrMagnitude, t = l < 1e-4f ? 0 : Mathf.Clamp01(Vector2.Dot(p - a, d) / l); return Vector2.Distance(p, a + d * t); }

        public static void Adim(float dt)
        {
            if (!var) return; MiniHarita.Konum(out float px, out float pz); var p = new Vector2(px, pz); float d = Hip(x - px, z - pz); bekle -= dt;
            if (elle && !G.icerde && d < (Oyuncu.mod == Mod.Motor ? 6 : 3.6f)) { string a = ad; Sil(); Ses.Cal("iyi"); Arayuz.KisaMesaj("Vardın: " + a, 1); Kopru.Titret(25); return; }
            if (rota == null || rota.Count < 2) { if (!sabitRota && bekle <= 0) Hesapla(); uzaklik = d; return; } if (sabitRota) { uzaklik = d; return; }
            // geçilen noktalar listeden düşer: rota hep oyuncudan başlar
            while (rota.Count > 2 && (Vector2.Distance(p, rota[1]) < 4.5f || ParcaUzak(p, rota[1], rota[2]) < 7.2f)) { bas = rota[1]; rota.RemoveAt(1); }
            rota[0] = p; uzaklik = RotaUz(rota); if (bekle <= 0 && ParcaUzak(p, bas, rota[1]) > 9) Hesapla();
        }
    }

    /// Kâğıt şehir planı: şekiller bir kez hesaplanır; küçük harita için dokuya basılır, telefondaki büyük haritada ağ olarak çizilir.
    public static class Plan
    {
        public const float X0 = -160, Z0 = -182, EN = 690, BOY = 652; const int W = 1380, H = 1304; const float P = W / EN;
        public struct Sekil { public float a, b, c, d, w; public Color32 r; public byte t; public bool yalnizBuyuk; }   // t: 0 dikdörtgen (a,b)–(c,d) · 1 daire (a,b) yarıçap c · 2 çizgi (a,b)–(c,d) kalınlık w
        public static readonly List<Sekil> l = new List<Sekil>(2600); public static Texture2D doku, atlas; static Color32[] px;
        public static Vector2 UV(float x, float z) => new Vector2((x - X0) / EN, (z - Z0) / BOY);
        static Color32 R(int c, float a = 1) => Arayuz.H(c, a);
        static void K(float x0, float z0, float x1, float z1, Color32 r, bool b = false) => l.Add(new Sekil { a = Mathf.Min(x0, x1), b = Mathf.Min(z0, z1), c = Mathf.Max(x0, x1), d = Mathf.Max(z0, z1), r = r, yalnizBuyuk = b });
        static void D(float x, float z, float rad, Color32 r) => l.Add(new Sekil { a = x, b = z, c = rad, r = r, t = 1 });
        static void C(float x0, float z0, float x1, float z1, float w, Color32 r) => l.Add(new Sekil { a = x0, b = z0, c = x1, d = z1, w = w, r = r, t = 2 });
        static void Bina(float x0, float z0, float x1, float z1, Color32 r, Color32 kenar) { K(x0 - .5f, z0 - .5f, x1 + .5f, z1 + .5f, kenar); K(x0, z0, x1, z1, r); }

        public static void Kur()
        {
            float t0 = Time.realtimeSinceStartup; var r = new Zar(7); Color32 kara = R(0xf0e4c6), kum = R(0xf4dfa8), deniz = R(0x9fcdd4), sig = R(0xbfe0e0), yol = R(0xfffdf6), ana = R(0xffe08f), kal = R(0xcdbb95);
            K(-900, -900, 1000, 133.5f, R(0xdcdfb8)); K(-134.2f, -156.2f, 124.2f, 125, kara); K(111, -50.2f, 500.2f, 125, kara); K(233.8f, -156.2f, 500.2f, 125, kara); Egriler();
            K(-900, 124, 1000, 134.5f, kum); K(-900, 133.5f, 1000, 1200, deniz); K(-900, 133.5f, 1000, 137.5f, sig); for (int i = 0; i < 230; i++) { float x = r.Ar(-170, 540), z = r.Ar(142, 465), w = r.Ar(3, 8); if (Mathf.Abs(x + w / 2 - ISKELE_X) < 14 && z < 175 || z > 205 && AdaUzak(x + w / 2, z) < 14) continue; C(x, z, x + w, z, .8f, sig); C(x + w * .45f, z + 2.2f, x + w * 1.3f, z + 2.2f, .8f, sig); }
            K(-124, 118, 490, 124, R(0xe4d8bb)); K(ISKELE_X - 3, 122, ISKELE_X + 3, ISKELE_Z1 + .5f, R(0x8f6a42)); K(ISKELE_X - 2.4f, 122, ISKELE_X + 2.4f, ISKELE_Z1, R(0xc79b66)); D(ISKELE_X, ISKELE_Z1 - 2.6f, 2.3f, R(0xfffdf6)); D(ISKELE_X, ISKELE_Z1 - 2.6f, 1.6f, R(0xc42a2a));
            Ada_(sig, 5); Ada_(kum, 0); Ada_(R(0xdcdfb8), -13); K(AISK_X0, AISK_Z - 3, 96, AISK_Z + 3, R(0x8f6a42)); K(AISK_X0, AISK_Z - 2.4f, 96, AISK_Z + 2.4f, R(0xc79b66)); K(111.8f, 243.8f, 310.2f, 360.2f, kara); Egriler(228, 436); D(TEPE_X, TEPE_Z, 16, R(0xb4d08e)); D(FENER_X, FENER_Z, 8, R(0xc9bfa8)); D(FENER_X, FENER_Z, 3.4f, R(0xfffdf6)); D(FENER_X, FENER_Z, 2.2f, R(0xc42a2a)); K(124, 364, 164, 392, R(0xc9a873)); D(282, 380, 13, R(0xe6cf9c));
            for (int i = 0; i < VX.Length - 1; i++) for (int j = 0; j < HZ.Length - 1; j++) { string b = Blok(i, j); if (b == null) continue; K(VX[i] + IC, HZ[j] + IC, VX[i + 1] - IC, HZ[j + 1] - IC, b == "park" ? R(0xbcd898) : b == "halisaha" ? R(0xd3dfae) : b == "arsa" || b == "pist" ? R(0xe6cf9c) : b == "tarla" ? R(0xd9cf7e) : b == "ciftlik" || b == "koru" ? R(0xb4d08e) : b == "lunapark" ? R(0xf0c6d2) : b == "otel" || b == "site" ? R(0xd6dfb8) : b == "resmi" || b == "adakoy" ? kara : b == "zeytin" || b == "bag" ? R(0xb4d08e) : b == "adameydan" ? R(0xeadbb0) : b == "adaspor" ? R(0xd6dfb8) : R(0xdfd5c2)); }
            Color32 cz = R(0xf3f8ea); K(-116, 23, -74, 49, R(0x8fc07a)); foreach (var (x0, z0, x1, z1) in new[] { (-115f, 24f, -75f, 24f), (-115f, 48f, -75f, 48f), (-115f, 24f, -115f, 48f), (-75f, 24f, -75f, 48f), (-95f, 24f, -95f, 48f), (-115f, 31f, -109f, 31f), (-115f, 41f, -109f, 41f), (-109f, 31f, -109f, 41f), (-75f, 31f, -81f, 31f), (-75f, 41f, -81f, 41f), (-81f, 31f, -81f, 41f) }) C(x0, z0, x1, z1, .5f, cz); D(-95, 36, 3.2f, cz); D(-95, 36, 2.7f, R(0x8fc07a));
            Color32 pt = R(0xeadbb0); K(26.4f, 16.2f, 29.6f, 55.8f, pt); K(6.2f, 34.4f, 49.8f, 37.6f, pt); K(22, 30, 34, 42, pt); K(36, 40, 48, 53, R(0xe6c98c)); K(186, 20, 232, 54, R(0xd8c294));
            foreach (var k in Kenarlar) K(k.x0 - IC, k.z0 - IC, k.x1 + IC, k.z1 + IC, kal); foreach (var k in Kenarlar) K(k.x0 - YOL, k.z0 - YOL, k.x1 + YOL, k.z1 + YOL, yol); foreach (var k in Kenarlar) if (k.yatay && (k.j == 3 || k.j == 5)) K(k.x0 - YOL, k.z0 - YOL + .5f, k.x1 + YOL, k.z1 + YOL - .5f, ana); else if (!k.yatay && k.j == KIYI_J) { K(k.x0 - IC - .8f, 125, k.x0 + IC + .8f, 238, R(0x8a7a62)); K(k.x0 - IC + .2f, 124, k.x0 + IC - .2f, 240, kal); K(k.x0 - YOL + .5f, k.z0 + YOL, k.x0 + YOL - .5f, k.z1 - YOL, ana); }
            Binalar(r); foreach (var d in Dukkanlar) { Rk t = d.tab; bool g = d.yon < 1; Bina(d.x - d.w / 2, g ? d.z - d.d : d.z, d.x + d.w / 2, g ? d.z : d.z + d.d, Rk.Karis(t, 0xffffff, .38f).C32(255), Rk.Karis(t, 0x2b2118, .25f).C32(255)); }
            Bina(EV_X - EV_W / 2, EV_Z - EV_D, EV_X + EV_W / 2, EV_Z, R(0x6fb3ad), R(0x2f6f6b)); Bina(DURAK_X - 1.4f, DURAK_Z - 2.4f, DURAK_X + 1.6f, DURAK_Z + 2.4f, R(0xf2b91f), R(0x8a6410)); foreach (var a in Dunya.agaclar) if ((a.y < 119 || a.y > 205) && a.x > X0 && a.x < X0 + EN) { D(a.x, a.y, 1.7f, R(0x7fa862)); D(a.x - .25f, a.y + .25f, 1.15f, R(0x9cc47c)); }
            D(CESME_X, CESME_Z, 2.7f, R(0xfffdf6)); D(CESME_X, CESME_Z, 2, R(0x5fb0c4)); D(97, 39, 5.4f, R(0x5f747e)); D(97, 39, 4.8f, R(0x9db4bf)); D(97, 39, .9f, R(0xf2b91f)); D(105.6f, 34.5f, 1.3f, R(0xfffdf6)); D(105.6f, 34.5f, .8f, R(0x5f747e));
            for (int i = 1; i < 8; i++) { float x = X0 + EN * i / 8; K(x - 1.6f, -900, x, 1200, R(0x5a4426, .07f), true); K(x, -900, x + .5f, 1200, R(0xffffff, .45f), true); } for (int i = 1; i < 6; i++) { float z = Z0 + BOY * i / 6 + 7; K(-900, z - 1.6f, 1000, z, R(0x5a4426, .07f), true); K(-900, z, 1000, z + .5f, R(0xffffff, .45f), true); }
            float t1 = Time.realtimeSinceStartup; px = new Color32[W * H]; for (int i = 0; i < l.Count; i++) if (!l[i].yalnizBuyuk) Bas(l[i]); doku = new Texture2D(W, H, TextureFormat.RGBA32, true) { name = "Plan", wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Trilinear, anisoLevel = 1 }; doku.SetPixels32(px); doku.Apply(true, true); px = null; Atlas();
            Debug.Log($"[mahalle] plan: {l.Count} şekil, hesap {(t1 - t0) * 1000:0} ms, çizim {(Time.realtimeSinceStartup - t1) * 1000:0} ms");
        }
        /// Eş yükselti eğrileri (3 m arayla): yokuşu gösterir.
        static void Ada_(Color32 r, float b) { float w = ADA_W + b, d = ADA_D + b, c = ADA_R; K(ADA_X - w + c, ADA_Z - d, ADA_X + w - c, ADA_Z + d, r); K(ADA_X - w, ADA_Z - d + c, ADA_X + w, ADA_Z + d - c, r); foreach (int e in new[] { -1, 1 }) foreach (int f in new[] { -1, 1 }) D(ADA_X + e * (w - c), ADA_Z + f * (d - c), c, r); }
        static void Egriler(float Z0 = Plan.Z0, float Z1 = 100)
        {
            const float A = 6; int n = (int)(EN / A), m = (int)((Z1 - Z0) / A); var h = new float[n + 1, m + 1]; for (int i = 0; i <= n; i++) for (int j = 0; j <= m; j++) h[i, j] = Taban(X0 + i * A, Z0 + j * A); var p = new Vector2[4]; int s = 0; var renk = R(0xa08a55, .3f);
            void Ke(float x0, float z0, float a, float x1, float z1, float b) { if (a < 0 != b < 0 && s < 4) { float t = a / (a - b); p[s++] = new Vector2(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t); } }
            for (float L = 3; L < 34; L += 3) for (int i = 0; i < n; i++) for (int j = 0; j < m; j++) { float a = h[i, j] - L, b = h[i + 1, j] - L, c = h[i + 1, j + 1] - L, d = h[i, j + 1] - L, x = X0 + i * A, z = Z0 + j * A; s = 0; Ke(x, z, a, x + A, z, b); Ke(x + A, z, b, x + A, z + A, c); Ke(x + A, z + A, c, x, z + A, d); Ke(x, z + A, d, x, z, a); if (s >= 2) C(p[0].x, p[0].y, p[1].x, p[1].y, .6f, renk); }
        }
        // ---- Bina tabanları: çarpışma kutuları tepeden aşağı ışınla taranır, aynı yükseklikteki kareler birleştirilir
        static float Tepe(float x, float z) => Isin(new Vector3(x, 62, z), new Vector3(x, -18, z));
        static float Ara(float ic, float dis, float sabit, bool yatay, float q) { for (int i = 0; i < 5; i++) { float o = (ic + dis) / 2; if (Tepe(yatay ? o : sabit, yatay ? sabit : o) == q) ic = o; else dis = o; } return ic; }
        static void Binalar(Zar r)
        {
            int[] ev = { 0xdcb48e, 0xe3c19d, 0xd3a681 }, is_ = { 0xc4b7a4, 0xb9b3a8, 0xccb99c };
            for (int bi = 0; bi < VX.Length - 1; bi++) for (int bj = 0; bj < HZ.Length - 1; bj++)
                {
                    if (!BlokVar(bi, bj)) continue; string blok = Blok(bi, bj); float x0 = VX[bi] + IC + .3f, z0 = HZ[bj] + IC + .3f; int n = (int)(VX[bi + 1] - IC - x0), m = (int)(HZ[bj + 1] - IC - z0); var t = new float[n * m]; bool sanayi = blok == "sanayi" || blok == "depo" || blok == "arsa" || blok == "liman" || blok == "poligon";
                    for (int j = 0; j < m; j++) for (int i = 0; i < n; i++) { float x = x0 + i, z = z0 + j, q = Tepe(x, z); t[j * n + i] = q < 1 && 62 - 80 * q - Yuk(x, z) > 2.4f ? q : -1; }
                    for (int j = 0; j < m; j++) for (int i = 0; i < n; i++)
                        {
                            float q = t[j * n + i]; if (q < 0) continue; int a = i, b = j; while (a + 1 < n && t[j * n + a + 1] == q) a++; for (bool dolu = true; dolu && b + 1 < m;) { for (int c = i; c <= a && dolu; c++) dolu = t[(b + 1) * n + c] == q; if (dolu) b++; } for (int v = j; v <= b; v++) for (int c = i; c <= a; c++) t[v * n + c] = -1;
                            if (a - i < 2 || b - j < 2) continue; float xm = x0 + (i + a) * .5f, zm = z0 + (j + b) * .5f; Bina(Ara(x0 + i, x0 + i - 1, zm, true, q) + .15f, Ara(z0 + j, z0 + j - 1, xm, false, q) + .15f, Ara(x0 + a, x0 + a + 1, zm, true, q) - .15f, Ara(z0 + b, z0 + b + 1, xm, false, q) - .15f, R(sanayi ? is_[r.N(3)] : ev[r.N(3)]), R(sanayi ? 0x93887a : 0xb0855f));
                        }
                }
        }
        // ---- Dokuya basma (kenarları yumuşak)
        static void Pk(int i, Color32 r, float k) { k *= r.a / 255f; if (k <= .004f) return; if (k > .995f) { px[i] = r; return; } var e = px[i]; px[i] = new Color32((byte)(e.r + (r.r - e.r) * k), (byte)(e.g + (r.g - e.g) * k), (byte)(e.b + (r.b - e.b) * k), 255); }
        static void Bas(in Sekil s)
        {
            float x0, y0, x1, y1, yk = s.t == 1 ? s.c : s.w / 2; if (s.t == 0) { x0 = s.a; y0 = s.b; x1 = s.c; y1 = s.d; } else if (s.t == 1) { x0 = s.a - yk; x1 = s.a + yk; y0 = s.b - yk; y1 = s.b + yk; } else { x0 = Mathf.Min(s.a, s.c) - yk; x1 = Mathf.Max(s.a, s.c) + yk; y0 = Mathf.Min(s.b, s.d) - yk; y1 = Mathf.Max(s.b, s.d) + yk; }
            x0 = (x0 - X0) * P; x1 = (x1 - X0) * P; y0 = (y0 - Z0) * P; y1 = (y1 - Z0) * P; yk *= P; if (s.t != 0) { x0--; y0--; x1++; y1++; } int i0 = Mathf.Max(0, Mathf.FloorToInt(x0)), i1 = Mathf.Min(W, Mathf.CeilToInt(x1)), j0 = Mathf.Max(0, Mathf.FloorToInt(y0)), j1 = Mathf.Min(H, Mathf.CeilToInt(y1)); var a = new Vector2((s.a - X0) * P, (s.b - Z0) * P); var b = new Vector2((s.c - X0) * P, (s.d - Z0) * P);
            int a0 = Mathf.Max(0, Mathf.CeilToInt(x0)), a1 = Mathf.Min(W, Mathf.FloorToInt(x1));
            for (int j = j0; j < j1; j++) { float cy = s.t == 0 ? Mathf.Min(j + 1, y1) - Mathf.Max(j, y0) : 0; bool tam = cy > .995f && s.r.a == 255 && a1 > a0; for (int i = i0; i < i1; i++) { if (tam && i == a0) { for (int o = j * W; i < a1; i++) px[o + i] = s.r; if (i >= i1) break; } Pk(j * W + i, s.r, s.t == 0 ? cy * (Mathf.Min(i + 1, x1) - Mathf.Max(i, x0)) : s.t == 1 ? Mathf.Clamp01(yk + .5f - Hip(i + .5f - a.x, j + .5f - a.y)) : Mathf.Clamp01(yk + .5f - Hedef.ParcaUzak(new Vector2(i + .5f, j + .5f), a, b))); } }
        }
        // ---- Harita işaretleri (tek doku, 8 hücre): dolu, daire, çizgi kesiti, ok, ok kenarı, iğne, iğne kenarı, üçgen
        public const int DOLU = 0, DAIRE = 1, CIZGI = 2, OK = 3, OKK = 4, IGNE = 5, IGNEK = 6, UCGEN = 7;
        static float Cokgen(Vector2 p, Vector2[] v) { float d = 1e9f; bool ic = false; for (int i = 0, j = v.Length - 1; i < v.Length; j = i++) { d = Mathf.Min(d, Hedef.ParcaUzak(p, v[i], v[j])); if (v[i].y > p.y != v[j].y > p.y && p.x < (v[j].x - v[i].x) * (p.y - v[i].y) / (v[j].y - v[i].y) + v[i].x) ic = !ic; } return ic ? -d : d; }
        static void Atlas()
        {
            const int N = 64; var q = new Color32[N * 8 * N]; Vector2 V(float x, float y) => new Vector2(x, y); var ok = new[] { V(0, 25), V(19, -20), V(0, -10), V(-19, -20) }; var uc = new[] { V(0, 25), V(17, -15), V(0, -7), V(-17, -15) }; var ig = new[] { V(0, -25), V(13.4f, 2), V(-13.4f, 2) };
            for (int h = 0; h < 8; h++) for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { var p = V(x + .5f - 32, y + .5f - 32); float d = h == DOLU ? -9 : h == DAIRE ? p.magnitude - 28 : h == CIZGI ? Mathf.Abs(p.y) - 28 : h == OK || h == OKK ? Cokgen(p, ok) - (h == OKK ? 5 : 0) : h == UCGEN ? Cokgen(p, uc) - 5 : Mathf.Min(Vector2.Distance(p, V(0, 9)) - 15, Cokgen(p, ig)) - (h == IGNEK ? 5 : 0); q[y * N * 8 + h * N + x] = new Color32(255, 255, 255, (byte)(255 * Mathf.Clamp01(.5f - d))); }
            atlas = new Texture2D(N * 8, N, TextureFormat.RGBA32, true) { name = "HaritaIsaret", wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Trilinear }; atlas.SetPixels32(q); atlas.Apply(true, true);
        }
        public static Sprite Isaret(int h) => Sprite.Create(atlas, new Rect(h * 64, 0, 64, 64), new Vector2(.5f, .5f), 100, 0, SpriteMeshType.FullRect);
        /// Harita çerçevesi: emaye tabela gibi petrol halka, içinde ince krem çizgi.
        public static Sprite Cerceve()
        {
            const int N = 256; var q = new Color32[N * N]; Color32 a = Arayuz.PET, b = Arayuz.KREM; for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { float d = Hip(x + .5f - 128, y + .5f - 128), k = Mathf.Clamp01(d - 115.5f); Color32 c = Color32.Lerp(b, a, k); c.a = (byte)(255 * Mathf.Min(Mathf.Clamp01(127.5f - d), Mathf.Clamp01(d - 110.5f))); q[y * N + x] = c; }
            var t = new Texture2D(N, N, TextureFormat.RGBA32, true) { name = "HaritaCerceve", wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Trilinear }; t.SetPixels32(q); t.Apply(true, true); return Sprite.Create(t, new Rect(0, 0, N, N), new Vector2(.5f, .5f), 100, 0, SpriteMeshType.FullRect);
        }
    }

    /// Harita üstüne çizen arayüz parçası: işaretleri ve çizgileri tek ağda toplar.
    public abstract class HaritaKalem : MaskableGraphic
    {
        public override Texture mainTexture => Plan.atlas;
        /// h: atlas hücresi, b: hücrenin yarım boyu, aci: saat yönünde dönüş (0 yukarı).
        public static void Damga(VertexHelper v, int h, float x, float y, float b, Color32 r, float aci = 0)
        {
            float s = Mathf.Sin(aci) * b, c = Mathf.Cos(aci) * b, u0 = h / 8f, u1 = u0 + .125f; int n = v.currentVertCount; v.AddVert(new Vector3(x - c - s, y + s - c), r, new Vector2(u0, 0)); v.AddVert(new Vector3(x - c + s, y + s + c), r, new Vector2(u0, 1)); v.AddVert(new Vector3(x + c + s, y - s + c), r, new Vector2(u1, 1)); v.AddVert(new Vector3(x + c - s, y - s - c), r, new Vector2(u1, 0)); v.AddTriangle(n, n + 1, n + 2); v.AddTriangle(n, n + 2, n + 3);
        }
        public static void Daire(VertexHelper v, float x, float y, float r, Color32 k) => Damga(v, Plan.DAIRE, x, y, r * 32 / 28f, k);
        public static void Nokta(VertexHelper v, float x, float y, float r, Color32 k, Color32 kenar) { Daire(v, x, y, r + 1.6f, kenar); Daire(v, x, y, r, k); }
        public static void Serit(VertexHelper v, float ax, float ay, float bx, float by, float w, Color32 r)
        {
            float dx = bx - ax, dy = by - ay, l = Hip(dx, dy); if (l < .01f) return; w *= 32 / 56f / l; float nx = -dy * w, ny = dx * w; const float U = 2.5f / 8; int n = v.currentVertCount; v.AddVert(new Vector3(ax - nx, ay - ny), r, new Vector2(U, 0)); v.AddVert(new Vector3(ax + nx, ay + ny), r, new Vector2(U, 1)); v.AddVert(new Vector3(bx + nx, by + ny), r, new Vector2(U, 1)); v.AddVert(new Vector3(bx - nx, by - ny), r, new Vector2(U, 0)); v.AddTriangle(n, n + 1, n + 2); v.AddTriangle(n, n + 2, n + 3);
        }
        public static void Dolu(VertexHelper v, float x0, float y0, float x1, float y1, Color32 r) { var u = new Vector2(.5f / 8, .5f); int n = v.currentVertCount; v.AddVert(new Vector3(x0, y0), r, u); v.AddVert(new Vector3(x0, y1), r, u); v.AddVert(new Vector3(x1, y1), r, u); v.AddVert(new Vector3(x1, y0), r, u); v.AddTriangle(n, n + 1, n + 2); v.AddTriangle(n, n + 2, n + 3); }
        /// Rota çizgisi; R > 0 ise o yarıçaplı dairenin dışı kesilir.
        public static void Rota(VertexHelper v, Func<Vector2, Vector2> E, float w, Color32 renk, Color32 kenar, float R = 0)
        {
            var r = Hedef.rota; if (!Hedef.var || r == null) return;
            for (int gec = 0; gec < 2; gec++) { float k = gec == 0 ? w + 3 : w; Color32 c = gec == 0 ? kenar : renk; Vector2 a; int i0 = 1; if (Hedef.sabitRota) { MiniHarita.Konum(out float px, out float pz); a = E(new Vector2(px, pz)); i0 = 0; } else a = E(r[0]); for (int i = i0; i < r.Count; i++) { Vector2 b = E(r[i]), p = a, q = b; if (R <= 0 || Kirp(ref p, ref q, R)) { Serit(v, p.x, p.y, q.x, q.y, k, c); if (q == b && i < r.Count - 1) Daire(v, b.x, b.y, k / 2, c); } a = b; } }
        }
        static bool Kirp(ref Vector2 p, ref Vector2 q, float R) { var d = q - p; float a = d.sqrMagnitude, b = Vector2.Dot(p, d), c = p.sqrMagnitude - R * R, k = b * b - a * c; if (a < 1e-5f || k <= 0) return false; k = Mathf.Sqrt(k); float t0 = Mathf.Max(0, (-b - k) / a), t1 = Mathf.Min(1, (-b + k) / a); if (t0 >= t1) return false; Vector2 o = p; p = o + d * t0; if (t1 < 1) q = o + d * t1; return true; }
        public static void Oyuncu(VertexHelper v, float x, float y, float b, float aci) { Damga(v, Plan.OKK, x, y, b, Arayuz.BEYAZ, aci); Damga(v, Plan.OK, x, y, b, Arayuz.PET, aci); }
        public static void Igne(VertexHelper v, float x, float y, float b) { Damga(v, Plan.IGNEK, x, y + b * .8f, b, Arayuz.BEYAZ); Damga(v, Plan.IGNE, x, y + b * .8f, b, Arayuz.CAY); Daire(v, x, y + b * 1.08f, b * .19f, Arayuz.BEYAZ); }
    }
    /// Plan dokusunun oyuncu çevresindeki yuvarlak parçası, kameranın yönüne dönük.
    public sealed class HaritaDaire : MaskableGraphic
    {
        public override Texture mainTexture => Plan.doku;
        protected override void OnPopulateMesh(VertexHelper v)
        {
            v.Clear(); const int N = 48; float R = rectTransform.rect.width / 2 - 3; Color32 r = color; v.AddVert(Vector3.zero, r, U(0, 0)); for (int i = 0; i <= N; i++) { float a = i * TAU / N, x = Mathf.Sin(a) * R, y = Mathf.Cos(a) * R; v.AddVert(new Vector3(x, y), r, U(x, y)); if (i > 0) v.AddTriangle(0, i, i + 1); }
        }
        static Vector2 U(float x, float y) { float c = Mathf.Cos(MiniHarita.aci), s = Mathf.Sin(MiniHarita.aci), k = MiniHarita.olcek; return Plan.UV(MiniHarita.ox + (x * c + y * s) / k, MiniHarita.oz + (y * c - x * s) / k); }
    }
    /// Küçük haritanın üstündeki rota, kişiler, motor, rakipler, hedef ve oyuncu oku.
    public sealed class MiniUst : HaritaKalem
    {
        static readonly Func<Vector2, Vector2> E = MiniHarita.Ekran;
        protected override void OnPopulateMesh(VertexHelper v)
        {
            v.Clear(); float R = MiniHarita.cap / 2 - 8; Color32 kr = Arayuz.KREM, bz = Arayuz.BEYAZ, pet = Arayuz.PET; Rota(v, E, 4, Arayuz.CAY, bz, R);
            void N(float x, float z, float r, Color32 k, Color32 ke) { var p = MiniHarita.Ekran(new Vector2(x, z)); if (p.sqrMagnitude < (R - r) * (R - r)) Nokta(v, p.x, p.y, r, k, ke); }
            foreach (var k in Kisiler.hepsi.Values) if (!k.gizli && MiniHarita.Ikonu(k.id) == null) N(k.x, k.z, 2.4f, Arayuz.PET2, kr); foreach (var q in MiniHarita.simge) if (q.acik) Nokta(v, q.p.x, q.p.y, q.r, q.renk, kr); foreach (var q in MiniHarita.nokta) N(q.x, q.z, 3.4f, q.renk, bz); foreach (var b in Bot.hepsi) if (!b.noktasiz) N(b.x, b.z, 4, b.harita.C32(255), bz);
            if (Hedef.var) { var p = MiniHarita.Ekran(new Vector2(Hedef.x, Hedef.z)); float m = p.magnitude; if (m < R - 5) Igne(v, p.x, p.y, 13); else { p *= (R - 7) / m; float a = Mathf.Atan2(p.x, p.y); Damga(v, Plan.UCGEN, p.x, p.y, 11, bz, a); Damga(v, Plan.UCGEN, p.x, p.y, 7.6f, Arayuz.CAY, a); } }
            Oyuncu(v, 0, 0, 13, (G.icerde ? 0 : Mahalle.Oyuncu.yon) - MiniHarita.aci);
        }
    }

    /// Köşedeki yuvarlak harita, yanındaki telefon/duraklat düğmeleri ve 3B hedef işareti.
    public static class MiniHarita
    {
        /// Haritada geçici nokta (kedi, rakip…): her karede eklenir, kare sonunda silinir.
        public static readonly List<(float x, float z, Color32 renk)> ekNokta = new List<(float, float, Color32)>(), nokta = new List<(float, float, Color32)>();   // nokta: son oynanan karedeki ek noktalar (telefondaki harita da çizer)
        public static float cap = 140, olcek = 1, ox, oz, aci;   // aci: haritanın yukarısı (kameranın yönü)
        /// Ekranın üstünden, küçük harita bölgesinin altına kadar olan uzaklık (birim). Altına konacak her şey buradan başlasın.
        public static float AltY => 10 + cap + (cap < 120 ? 27 : 20);
        public sealed class Smg { public string kisi, ik; public Text t; public Vector2 p; public float r; public Color32 renk; public bool acik; }
        public static readonly List<Smg> simge = new List<Smg>(); static RectTransform kok; static CanvasGroup grup, sokakG; static HaritaDaire daire; static MiniUst ust; static Text uzakYazi, sokakYazi, rozetYazi; static RectTransform sokak, rozet, tel, dur, uzak; static float yaricap = 40, sayac, sokakT, yeniT; static string sokakAd, sokakYeni; static int okunmamis = -1;

        /// Oyuncunun haritadaki yeri (evin içindeyken evin önü).
        public static void Konum(out float x, out float z) { if (G.icerde) { x = EV_X; z = EV_Z + 2; } else { x = Oyuncu.x; z = Oyuncu.z; } }
        public static Vector2 Ekran(Vector2 d) { float c = Mathf.Cos(aci), s = Mathf.Sin(aci), x = d.x - ox, z = d.y - oz; return new Vector2(x * c - z * s, x * s + z * c) * olcek; }
        /// Haritada simgeyle gösterilen kişilerin simgesi; öbürleri küçük nokta (null).
        public static string Ikonu(string id) { switch (id) { case "nuri": return Ikon.dukkan; case "cemal": return Ikon.cay; case "hayri": return Ikon.motor; case "kadir": return Ikon.para; case "ekrem": return Ikon.anahtar; case "necmi": return Ikon.araba; case "sakir": return Ikon.nisan; case "duran": return Ikon.davul; default: return null; } }
        static readonly string[] METRE = new string[700];
        /// "85 m" (50 m'den sonra 5'er 5'er); yazılar saklanır, her karede bellek ayrılmaz.
        public static string Metre(float m) { int n = Mathf.Clamp(m < 50 ? Mathf.RoundToInt(m) : Mathf.RoundToInt(m / 5) * 5, 0, 3400), i = n < 50 ? n : 40 + n / 5; return METRE[i] ?? (METRE[i] = G.Sayi(n) + " m"); }

        public static void Kur()
        {
            Plan.Kur(); kok = Arayuz.Kutu(Arayuz.hudKok, "MiniHarita"); grup = kok.gameObject.AddComponent<CanvasGroup>(); T Ek<T>(string ad) where T : MaskableGraphic { var r = Arayuz.Kutu(kok, ad); Arayuz.Doldur(r); r.gameObject.AddComponent<CanvasRenderer>(); var g = r.gameObject.AddComponent<T>(); g.raycastTarget = false; return g; }
            daire = Ek<HaritaDaire>("Plan"); daire.raycastTarget = true; var d = daire.gameObject.AddComponent<Button>(); d.transition = Selectable.Transition.None; d.onClick.AddListener(() => Telefon.Ac("harita")); ust = Ek<MiniUst>("Ust"); var c = Ek<Image>("Cerceve"); c.sprite = Plan.Cerceve();
            foreach (var (k, i) in new[] { ("", Ikon.ev), ("ekrem", ""), ("necmi", ""), ("sakir", ""), ("duran", ""), ("kadir", ""), ("hayri", ""), ("cemal", ""), ("nuri", ""), ("*", Ikon.motor) }) { var t = Arayuz.Simge(kok, i == "" ? Ikonu(k) : i, 12, Arayuz.KREM); simge.Add(new Smg { kisi = k, ik = t.text, t = t, renk = k == "" ? Arayuz.H(0x2f6f6b) : Arayuz.PET }); }
            uzak = Arayuz.Panel(kok, Arayuz.PET3, 6, "Uzaklik").rectTransform; uzakYazi = Arayuz.Metin(uzak, "", 14, Arayuz.KREM, Arayuz.kalin, TextAnchor.MiddleCenter); Arayuz.Doldur(uzakYazi.rectTransform); uzakYazi.horizontalOverflow = HorizontalWrapMode.Overflow;
            tel = (RectTransform)Arayuz.Dugme(kok, null, () => Telefon.Ac(), Dt.Normal, Ikon.tel, null, 19).transform; dur = (RectTransform)Arayuz.Dugme(kok, null, () => { if (G.OyuncuOzgur) Acilis.Duraklat(); }, Dt.Normal, Ikon.dur, null, 19).transform; foreach (var b in new[] { tel, dur }) b.GetComponent<Image>().color = Arayuz.PET;
            var rz = Arayuz.Kutu(tel, "Rozet").gameObject.AddComponent<Image>(); rz.sprite = Arayuz.Daire(); rz.color = Arayuz.KIR; rz.raycastTarget = false; rozet = rz.rectTransform; Arayuz.Olcu(rozet).ignoreLayout = true; Arayuz.Yer(rozet, 1, 1, 7, 7, 22, 22); rozetYazi = Arayuz.Metin(rozet, "", 14, Arayuz.BEYAZ, Arayuz.kalin, TextAnchor.MiddleCenter); Arayuz.Doldur(rozetYazi.rectTransform); rozetYazi.horizontalOverflow = HorizontalWrapMode.Overflow;
            var s = Arayuz.Panel(kok, Arayuz.H(0xf3efe4), 6, "Sokak"); sokak = s.rectTransform; sokakG = s.gameObject.AddComponent<CanvasGroup>(); sokakG.alpha = 0; Arayuz.Doldur(Arayuz.Panel(sokak, Arayuz.H(0x1c3f8f), 5).rectTransform, 1.5f, 1.5f, 1.5f, 1.5f); sokakYazi = Arayuz.Metin(sokak, "", 14, Arayuz.BEYAZ, Arayuz.kalin, TextAnchor.MiddleCenter); Arayuz.Doldur(sokakYazi.rectTransform); sokakYazi.horizontalOverflow = HorizontalWrapMode.Overflow;
            Duzen(); Arayuz.boyutDegisti += Duzen; HedefIsareti.Kur(); Olay.Dinle("oyunBasladi", () => { sokakAd = sokakYeni = null; sokakT = 0; okunmamis = -1; nokta.Clear(); });
            Test.Deger("hedefUzak", () => Hedef.uzaklik); Test.Deger("hedefElle", () => Hedef.elle ? 1 : 0); Test.Deger("rotaNokta", () => Hedef.rota?.Count ?? 0); Test.Deger("rotaIlkUzak", () => Hedef.rota == null ? -1 : Hip(Hedef.rota[0].x - Oyuncu.x, Hedef.rota[0].y - Oyuncu.z)); Test.Deger("isaret", () => HedefIsareti.durum); Test.Deger("okunmamis", () => Okunmamis());
            Test.Ekle("hedef", a => { if (a[1] == "sil") Hedef.Sil(); else if (a.Length > 2) Hedef.Koy(Test.F(a[1]), Test.F(a[2]), a.Length > 3 ? a[3] : "Deneme", a.Length <= 4 || a[4] != "is"); else Rehber.Git(a[1]); });   // hedef bakkal · hedef x z [ad] [is] · hedef sil
        }
        static void Duzen() { cap = Arayuz.dikey || Arayuz.kisa ? 108 : 140; Arayuz.Yer(kok, 1, 1, -12, -10, cap, cap); Arayuz.Yer(tel, 0, 1, -54, 0, 46, 46); Arayuz.Yer(dur, 0, 1, -54, -54, 46, 46); }
        public static int Okunmamis() { int n = 0; foreach (var b in G.k.bildirim) if (b.y) n++; return n; }

        public static void Adim(float dt)
        {
            if (G.duraklat == 0) { nokta.Clear(); nokta.AddRange(ekNokta); if (G.basladi) Hedef.Adim(dt); } ekNokta.Clear(); HedefIsareti.Adim(dt);
            bool gor = G.basladi && G.mesgul == 0 && !Acilis.acik && !Kamera.sahnede && !Foto.Aktif; grup.alpha = Mathf.MoveTowards(grup.alpha, gor ? 1 : 0, dt * 7); grup.blocksRaycasts = gor && G.duraklat == 0; if (grup.alpha <= 0 || (G.duraklat > 0 && grup.alpha >= 1 && Time.frameCount % 8 != 0)) return;
            Konum(out ox, out oz); var f = Oyun.kam.transform.forward; if (f.x * f.x + f.z * f.z > .01f) aci = Mathf.Atan2(f.x, f.z); yaricap += ((Oyuncu.mod == Mod.Motor ? 56 + Mathf.Min(30, Oyuncu.hiz * 1.7f) : cap < 120 ? 36 : 42) - yaricap) * Mathf.Min(1, dt * 1.6f); olcek = (cap / 2 - 6) / yaricap; float R = cap / 2 - 8;
            foreach (var q in simge)
            {
                float x, z; q.acik = true; if (q.kisi == "") { x = EV_X; z = EV_Z - 3; } else if (q.kisi == "*") { x = Motor.x; z = Motor.z; q.acik = Motor.Var && Oyuncu.mod != Mod.Motor && G.basladi; } else { var k = Kisiler.Al(q.kisi); if (k == null) { q.acik = false; continue; } x = k.x; z = k.z; q.acik = !k.gizli; }
                q.p = Ekran(new Vector2(x, z)); float m = q.p.magnitude; q.r = cap < 120 ? 8 : 8.6f; if (q.kisi == "*") { if (m > R - 9) q.p *= (R - 9) / m; if (m < 14) q.acik = false; } else if (m > R - 8) q.acik = false; if (q.t.enabled != q.acik) q.t.enabled = q.acik; if (q.acik) q.t.rectTransform.anchoredPosition = q.p;
            }
            daire.canvasRenderer.SetColor(Gece()); daire.SetVerticesDirty(); ust.SetVerticesDirty(); bool dis = false; if (Hedef.var) { var p = Ekran(new Vector2(Hedef.x, Hedef.z)); float m = p.magnitude; dis = m >= R - 5; if (dis) { string s = Metre(Hedef.uzaklik); if (!ReferenceEquals(uzakYazi.text, s)) { uzakYazi.text = s; uzak.sizeDelta = new Vector2(uzakYazi.preferredWidth + 11, 19); } uzak.anchoredPosition = p * ((R - 24 - (uzak.sizeDelta.x / 2 - 9) * Mathf.Abs(p.x) / m) / m); } } if (uzak.gameObject.activeSelf != dis) uzak.gameObject.SetActive(dis);
            if ((sayac -= dt) <= 0) { sayac = .25f; int n = Okunmamis(); if (n != okunmamis) { okunmamis = n; rozet.gameObject.SetActive(n > 0); rozetYazi.text = n > 9 ? "9+" : n.ToString(); } string y = G.icerde ? "Evin" : YerAdi(Oyuncu.x, Oyuncu.z); if (y != sokakYeni) { sokakYeni = y; yeniT = 0; } else if (y != sokakAd && (yeniT += .25f) > .4f) { sokakAd = y; sokakT = 4; sokakYazi.text = y; Arayuz.Yer(sokak, 1, 0, 0, cap < 120 ? -21 : -14, Mathf.Max(96, sokakYazi.preferredWidth + 22), 25); } }
            sokakT -= dt; sokakG.alpha = Mathf.Clamp01(Mathf.Min(sokakT * 2.5f, (4 - sokakT) * 6));
        }
        /// Haritanın gece rengi: kâğıt, sokak lambası altındaymış gibi kararır.
        public static Color Gece() => Color.Lerp(Color.white, new Color(.62f, .68f, .83f), Gok.gece);
    }

    /// Hedefin üstünde dönen ok, yerde halka; görünmüyorsa ekran kenarında yön oku ve uzaklık.
    public static class HedefIsareti
    {
        public static int durum;   // 0 yok · 1 dünyada görünüyor · 2 duvar arkasında (iğne) · 3 ekran dışında (kenar oku)
        static Nesne ok, halka; static RectTransform kok; static Image ucgen, ucgenK, igne, igneK; static Text yazi; static CanvasGroup grup; static float isinT, buyume; static bool arkada; static Vector2 son;
        public static void Kur()
        {
            var y = new Yapi { kemik = 0 }; Rk on = 0xf2b91f, yan = 0xd8501a; y.Isik(.2f, 0); y.Silindir(0, .44f, 0, 0, .74f, .88f, 4, on, new Ay { ust = yan }); y.Silindir(0, 1.22f, 0, .3f, .3f, .72f, 4, on, new Ay { ust = yan, alt = yan }); ok = new Nesne("HedefOk", y.Ag("HedefOk"));
            y = new Yapi { kemik = 0 }; y.Isik(.24f, 0); const int N = 40; Vector3 H(float r, int i, float h) => new Vector3(Mathf.Sin(i * TAU / N) * r, h, Mathf.Cos(i * TAU / N) * r); for (int i = 0; i < N; i++) { y.Dort(H(1.5f, i, .05f), H(1.5f, i + 1, .05f), H(1.34f, i + 1, .05f), H(1.34f, i, .05f), on); y.Dort(H(1.5f, i, 0), H(1.5f, i + 1, 0), H(1.5f, i + 1, .05f), H(1.5f, i, .05f), yan); } halka = new Nesne("HedefHalka", y.Ag("HedefHalka")); foreach (var n in new[] { ok, halka }) { n.go.GetComponent<MeshRenderer>().shadowCastingMode = ShadowCastingMode.Off; n.Acik = false; }
            kok = Arayuz.Kutu(Arayuz.hudKok, "HedefYon"); kok.SetAsFirstSibling(); grup = kok.gameObject.AddComponent<CanvasGroup>(); grup.alpha = 0; grup.blocksRaycasts = false; Image I(int h, float b, Color32 r) { var i = Arayuz.Kutu(kok, "Isaret").gameObject.AddComponent<Image>(); i.sprite = Plan.Isaret(h); i.color = r; i.raycastTarget = false; i.rectTransform.sizeDelta = new Vector2(b, b); return i; }
            ucgenK = I(Plan.UCGEN, 38, Arayuz.KREM); ucgen = I(Plan.UCGEN, 27, Arayuz.CAY); igneK = I(Plan.IGNEK, 46, Arayuz.KREM); igne = I(Plan.IGNE, 46, Arayuz.CAY); yazi = Arayuz.Metin(kok, "", 17, Arayuz.KREM, Arayuz.kalin, TextAnchor.MiddleCenter); yazi.horizontalOverflow = HorizontalWrapMode.Overflow; yazi.rectTransform.sizeDelta = new Vector2(90, 22); var o = yazi.gameObject.AddComponent<Outline>(); o.effectColor = Arayuz.PET3; o.effectDistance = new Vector2(1.3f, 1.3f);
        }
        public static void Adim(float dt)
        {
            bool v = Hedef.var && G.basladi && !G.icerde && !Acilis.acik && !Mac.Aktif && !Foto.Aktif; ok.Acik = halka.Acik = v; if (!v) { grup.alpha = 0; durum = 0; buyume = 0; return; }
            float x = Hedef.x, z = Hedef.z, y = Zemin(x, z), u = G.Uzak(x, z), t = G.t; if (son.x != x || son.y != z) { son = new Vector2(x, z); buyume = 0; isinT = 0; } buyume = Mathf.Min(1, buyume + dt * 3.5f); float b = Mathf.Clamp(u / 24, .6f, 5.4f) * Yum(.8f, 3, u) * (1 - (1 - buyume) * (1 - buyume)); var c = Oyun.kam.transform; var tepe = new Vector3(x, y + 2.7f + Mathf.Min(9, u * .07f) + Mathf.Sin(t * 2.4f) * .13f * b, z);
            ok.t.SetPositionAndRotation(tepe, Quaternion.Euler(0, t * 70 % 360, 0)); ok.t.localScale = Vector3.one * Mathf.Max(.001f, b); halka.t.SetPositionAndRotation(new Vector3(x, y + .07f, z), Quaternion.FromToRotation(Vector3.up, new Vector3(Yuk(x - 1, z) - Yuk(x + 1, z), 2, Yuk(x, z - 1) - Yuk(x, z + 1)))); halka.t.localScale = Vector3.one * (buyume * (1 + Mathf.Sin(t * 2.4f) * .05f)); if (G.kare % 8 == 0) { ok.Yaz(dt * 8); halka.Yaz(dt * 8); }
            // ekrandaki yön işareti: hedef elips içindeyse üstünde, değilse kenarda
            var orta = tepe + Vector3.up * (b * .8f); var yer = c.InverseTransformPoint(orta); var kam = Oyun.kam; float tan = Mathf.Tan(kam.fieldOfView * Mathf.Deg2Rad / 2); Vector2 bo = Arayuz.boyut, e; if (yer.z > .3f) e = new Vector2(yer.x / (yer.z * tan * kam.aspect), yer.y / (yer.z * tan)); else e = new Vector2(yer.x, -Mathf.Abs(yer.x) * .35f - .2f).normalized * 9;
            float ex = 1 - 60 / (bo.x / 2), ey = 1 - (Arayuz.dikey ? 216 : Arayuz.kisa ? 78 : 112) / (bo.y / 2), k = Hip(e.x / ex, e.y / ey); bool dis = Mathf.Abs(e.x) > 1 - 34 / (bo.x / 2) || e.y > 1 - (Arayuz.dikey ? 130 : 46) / (bo.y / 2) || e.y < -1 + 60 / (bo.y / 2); if ((isinT -= dt) <= 0) { isinT = .2f; arkada = Isin(c.position, orta) < 1; } durum = dis ? 3 : arkada ? 2 : 1; if (k > 1 && durum != 1) e /= k; var yerE = new Vector2(e.x * bo.x / 2, e.y * bo.y / 2); if (durum == 1) yerE.y += b * 1.1f / Mathf.Max(1, yer.z * tan) * bo.y / 2 + 14; if (durum != 1 && Dokunmatik.altPay > 0 && yerE.x > bo.x / 2 - Dokunmatik.sagPay - 20 && yerE.y < -bo.y / 2 + Dokunmatik.altPay + 34) yerE.y = -bo.y / 2 + Dokunmatik.altPay + 34; kok.anchoredPosition = yerE;
            bool gor = u > 5 && G.mesgul == 0 && !Kamera.sahnede && !Oyuncak.Sabit; grup.alpha = Mathf.MoveTowards(grup.alpha, gor ? 1 : 0, dt * 6); ucgen.enabled = ucgenK.enabled = durum == 3; igne.enabled = igneK.enabled = durum == 2; if (durum == 3) { var q = Quaternion.Euler(0, 0, -Mathf.Atan2(yerE.x, yerE.y) * Mathf.Rad2Deg); ucgen.rectTransform.localRotation = ucgenK.rectTransform.localRotation = q; yazi.rectTransform.anchoredPosition = -yerE.normalized * new Vector2(42, 28); } else yazi.rectTransform.anchoredPosition = new Vector2(0, durum == 2 ? -28 : 0);
            string s = MiniHarita.Metre(Hedef.uzaklik); if (!ReferenceEquals(yazi.text, s)) yazi.text = s;
        }
    }
}
