using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using UnityEngine;

namespace Mahalle
{
    /// Ses tuvali: klipler önce bu diziye çizilir, sonra AudioClip olur. dongu açıkken taşan kuyruk başa sarar (dikişsiz döngü).
    public sealed class Tuval
    {
        public const int SR = 22050;
        public float[] a; public int n, sr = SR; public bool dongu; public float oy; uint r = 1; bool cilali, ertele; readonly List<Action> sira = new List<Action>(); int sirada;   // oy: çeşitlerde M ve H perdesi bu oranda oynar
        static readonly float[] SIN = new float[2049], kd = new float[1400]; static readonly Dictionary<int, float[]> tablo = new Dictionary<int, float[]>();
        static Tuval() { for (int i = 0; i <= 2048; i++) SIN[i] = Mathf.Sin(i * Mathf.PI / 1024); }
        public Tuval(int boy) { a = new float[boy]; }
        static float S(float f) { f = (f - (int)f) * 2048; int i = (int)f; return SIN[i] + (SIN[i + 1] - SIN[i]) * (f - i); }
        static uint Kar(uint r) { r ^= r << 13; r ^= r >> 17; r ^= r << 5; return r; }
        public float Z() { r = Kar(r); return (r >> 8) / 16777216f; }
        public float R(float x, float y) => x + (y - x) * Z();
        float Gur() { r = Kar(r); return (int)r * 4.656613e-10f; }
        public Tuval Ac(float sn, uint tohum, int hiz = SR) { sr = hiz; return Hazirla(Mathf.RoundToInt(sn * hiz), tohum, false); }
        public Tuval AcN(int uz, uint tohum) { sr = SR; return Hazirla(uz, tohum, true); }
        Tuval Hazirla(int uz, uint tohum, bool don) { n = uz; dongu = don; cilali = ertele = false; oy = 0; if (a == null || a.Length < n) a = new float[n]; Array.Clear(a, 0, n); r = tohum * 2654435761u | 1; Z(); Z(); Z(); return this; }
        int Yer(float t) { int j = (int)(t * sr); if (j < 0) j = dongu ? j + n : 0; return dongu && j >= n ? j % n : j; }

        /// Yumuşak başlar; tut=0 ise vurmalı söner, değilse süresinin o oranına kadar durur, sonra kapanır.
        struct Zarf
        {
            int k; readonly int at, t1; readonly float ia, ib, inv, q; float e; readonly bool vur;
            public Zarf(int uz, int atak, float tut) { k = 0; at = Math.Max(1, atak); ia = 1f / at; inv = 1f / uz; vur = tut <= 0; e = 1; q = Mathf.Exp(-5f / uz); t1 = Math.Min(uz - 1, Math.Max(at, (int)(uz * tut))); ib = 1f / (uz - t1); }
            public float Al() { float v; if (vur) { v = e * (1 - k * inv); e *= q; } else if (k < t1) v = 1; else { float x = (k - t1) * ib; v = 1 - x * x * (3 - 2 * x); } if (k < at) { float y = k * ia; v *= y * y * (3 - 2 * y); } k++; return v; }
        }

        // ---- Sıra: tarifin çizgileri önce sıraya yazılır, sonra Yurut() her çağrıda birini çizer; böylece üretim karelere bölünür.
        public void Ertele() { sira.Clear(); sirada = 0; ertele = true; }
        public bool Yurut() { ertele = false; if (sirada >= sira.Count) return false; sira[sirada++](); return true; }
        void Sira(Action c) { if (ertele) sira.Add(c); else c(); }
        public void M(float t, float f, float t60, float v) { if (oy > 0) { f *= R(1 - oy, 1 + oy); t += R(0, oy * .05f); v *= R(1 - oy * 4, 1 + oy * 2); } Sira(() => M0(t, f, t60, v)); }
        public void H(float t, float sn, float f0, float f1, float q, float v, float atak = .001f, float tut = 0, int tip = 0) { if (oy > 0) { float k = R(1 - oy * 2, 1 + oy * 2); f0 *= k; f1 *= k; t += R(0, oy * .1f); v *= R(1 - oy * 3, 1 + oy * 2); } Sira(() => H0(t, sn, f0, f1, q, v, atak, tut, tip)); }
        public void T(float t, float sn, float f0, float f1, float v, float atak = .004f, float h = .25f, float tut = 0, float vib = 0, float vibHz = 6) => Sira(() => T0(t, sn, f0, f1, v, atak, h, tut, vib, vibHz));
        public void Tel(float t, float f, float sn, float v, float parlak = .5f, int tel = 2) => Sira(() => Tel0(t, f, sn, v, parlak, tel));
        public void Klar(float t, float sn, float f, float v, float onceki = 0, float vib = 1, float son = 0) => Sira(() => Klar0(t, sn, f, v, onceki, vib, son));
        public void Agiz(float t, float sn, float f0, float f1, float f2, int u0, int u1, float v, float boy = 1, float nefes = .05f, float atak = .02f, float tut = .55f, float titre = .012f) => Sira(() => Agiz0(t, sn, f0, f1, f2, u0, u1, v, boy, nefes, atak, tut, titre));
        public void Cil(float hp, float lp = 0, float pf = 0, float db = 0, float oran = 0, float sn = .4f) => Sira(() => Cil0(hp, lp, pf, db, oran, sn));
        public void Doyur(float k) => Sira(() => Doyur0(k));

        // ---- Çizgiler
        /// Sönen tek ton (çan, tahta, cam, metal). t60: duyulmaz olma süresi.
        void M0(float t, float f, float t60, float v)
        {
            if (f >= sr * .46f) return; int j = Yer(t), uz = (int)(t60 * 1.08f * sr); float w = 2 * Mathf.PI * f / sr, q = Mathf.Exp(-6.9078f / (t60 * sr)), c = 2 * q * Mathf.Cos(w), q2 = q * q, y1 = 0, y2 = -v * Mathf.Sin(w) / q;
            for (int i = 0; i < uz; i++, j++) { if (j >= n) { if (!dongu) return; j -= n; } float y = c * y1 - q2 * y2; y2 = y1; y1 = y; a[j] += y; }
        }
        /// Kayan ton f0→f1. h: üst armonikler (0 saf, 1 parlak), vib: titreme oranı.
        void T0(float t, float sn, float f0, float f1, float v, float atak, float h, float tut, float vib, float vibHz)
        {
            int j = Yer(t), uz = (int)(sn * sr); if (uz < 8) return; var z = new Zarf(uz, (int)(atak * sr), tut); float faz = 0, f = f0 / sr, q = Mathf.Pow(f1 / f0, 1f / uz), en = Mathf.Max(f0, f1), h2 = en * 2 < sr * .47f ? h * .6f : 0, h3 = en * 3 < sr * .47f ? h * .35f : 0, h4 = en * 4 < sr * .47f ? h * h * .3f : 0, vf = 0, vd = vibHz / sr;
            for (int i = 0; i < uz; i++, j++)
            {
                if (j >= n) { if (!dongu) return; j -= n; }
                float y = S(faz); if (h2 > 0) y += h2 * S(faz * 2); if (h3 > 0) y += h3 * S(faz * 3); if (h4 > 0) y += h4 * S(faz * 4);
                a[j] += y * v * z.Al(); float d = f; if (vib > 0) { d *= 1 + vib * S(vf); vf += vd; if (vf >= 1) vf -= 1; } faz += d; if (faz >= 1) faz -= 1; f *= q;
            }
        }
        /// Süzülmüş hışırtı, f0→f1 kayar. tip: 0 bant, 1 alçak geçiren, 2 yüksek geçiren.
        void H0(float t, float sn, float f0, float f1, float q, float v, float atak, float tut, int tip)
        {
            int j = Yer(t), uz = (int)(sn * sr); if (uz < 8) return; var z = new Zarf(uz, (int)(atak * sr), tut); float i1 = 0, i2 = 0, a1 = 0, a2 = 0, a3 = 0, k = 1 / q, dz = 1, f = f0, qq = Mathf.Pow(f1 / f0, 32f / uz); uint s = r;
            for (int i = 0; i < uz; i++, j++)
            {
                if ((i & 31) == 0) { float fc = Mathf.Min(f, sr * .44f), g = Mathf.Tan(Mathf.PI * fc / sr); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; dz = v * (tip == 0 ? Mathf.Min(5, 1 / Mathf.Sqrt(Mathf.PI * fc * k / sr)) : tip == 1 ? Mathf.Min(5, 1 / Mathf.Sqrt(2.2f * fc / sr)) : 1); f *= qq; }
                if (j >= n) { if (!dongu) break; j -= n; }
                s = Kar(s); float x = (int)s * 4.656613e-10f, v3 = x - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2;
                a[j] += (tip == 0 ? v1 * k : tip == 1 ? v2 : x - k * v1 - v2) * dz * z.Al();
            }
            r = s;
        }
        /// Tezeneli tel (bağlama): Karplus–Strong, hafif akortsuz çift tel.
        void Tel0(float t, float f, float sn, float v, float parlak, int tel)
        {
            for (int s = 0; s < tel; s++)
            {
                int j = Yer(t + s * .0035f), uz = (int)(sn * sr), k = 0; float P = sr / (f * (1 + (s - (tel - 1) * .5f) * .0022f)), sm = .5f - .32f * parlak; int L = (int)(P - sm - .3f); if (L < 6 || L > kd.Length) return; float d = P - sm - L, c = (1 - d) / (1 + d), g = Mathf.Pow(10, -3f / (f * Mathf.Max(.15f, sn * 1.15f)));
                float lp = 0, sk = .25f + .7f * parlak, ort = 0, eb = 1e-6f; for (int i = 0; i < L; i++) { lp += (Gur() - lp) * sk; kd[i] = lp; ort += lp; } ort /= L; int p = Math.Max(1, L / 6); for (int i = L - 1; i >= 0; i--) { float q = kd[i] - ort - (i >= p ? (kd[i - p] - ort) * .8f : 0); kd[i] = q; eb = Mathf.Max(eb, Mathf.Abs(q)); }
                float v0 = v / (eb * tel), x1 = 0, ap = 0, ax = 0; int son = Math.Max(1, (int)(Mathf.Min(.05f, sn * .3f) * sr)); float si = 1f / son;
                for (int i = 0; i < uz; i++, j++)
                {
                    if (j >= n) { if (!dongu) break; j -= n; }
                    float x = kd[k], y = g * ((1 - sm) * x + sm * x1), o = c * y + ax - c * ap; x1 = x; ax = y; ap = o; kd[k] = o; if (++k >= L) k = 0; a[j] += x * v0 * (uz - i < son ? (uz - i) * si : 1);
                }
            }
            H(t, .007f, 3600, 2400, .8f, v * .16f, .0004f);
        }
        static readonly float[] KLA = { 1, .05f, .62f, .07f, .40f, .08f, .24f, .08f, .15f, .05f, .09f, .04f, .05f, .02f, .03f }; static readonly int[] NH = { 3, 5, 7, 9, 12, 15, 20, 28, 40 };
        int Nh(float f) { int m = (int)(sr * .43f / f), q = NH[0]; for (int i = 0; i < NH.Length; i++) if (NH[i] <= m) q = NH[i]; return q; }
        /// Tek devirlik dalga. tur 0: klarnet parlak, 1: klarnet koyu, 2: gırtlak.
        static float[] Tablo(int tur, int nh)
        {
            int ad = tur * 100 + nh; if (tablo.TryGetValue(ad, out var d)) return d; d = new float[1025]; float en = 1e-6f;
            for (int h = 1; h <= nh; h++) { float g = tur == 2 ? Mathf.Pow(h, -1.1f) : h <= KLA.Length ? KLA[h - 1] * (tur == 1 ? Mathf.Exp(-.42f * (h - 1)) : 1) : 0; if (g > 0) for (int i = 0; i < 1024; i++) d[i] += g * S(h * i / 1024f + (tur == 2 ? h * h * .035f : 0)); }
            for (int i = 0; i < 1024; i++) en = Mathf.Max(en, Mathf.Abs(d[i])); for (int i = 0; i < 1024; i++) d[i] /= en; d[1024] = d[0]; return tablo[ad] = d;
        }
        /// Klarnet. onceki>0: o notadan kayarak gelir. son: bitişte kaç yarım ses kayar.
        void Klar0(float t, float sn, float f, float v, float onceki, float vib, float son)
        {
            int j = Yer(t), uz = (int)((sn + .025f) * sr), nh = Nh(f * 1.1f); if (uz < 64) return; float[] p = Tablo(0, nh), k = Tablo(1, nh); bool bag = onceki > 0; uint s = r;
            float at = 1f / ((bag ? .014f : .028f) * sr), bi = 1f / (Mathf.Min(.06f, sn * .4f) * sr), kay = bag ? Mathf.Log(onceki / f, 2) * 12 : -.6f, ks = Mathf.Exp(-16 / (.021f * sr)), vf = 0, vd = (5.2f + Z() * .5f) * 16 / sr, nef = 0, faz = 0, fr = 0, inv = 1f / uz, b = .5f;
            for (int i = 0; i < uz; i++, j++)
            {
                if (j >= n) { if (!dongu) break; j -= n; }
                if ((i & 15) == 0) { float ts = i * inv, vo = vib * .2f * Mathf.Clamp01(((float)i / sr - .13f) * 4.5f), q = ts < .45f ? 0 : (ts - .45f) / .55f; fr = f / sr * Mathf.Pow(2, (kay + vo * S(vf) + son * q * q) / 12); vf += vd; if (vf >= 1) vf -= 1; kay *= ks; b = .36f + .3f * v + .12f * S(ts * .5f); }
                float z = Mathf.Min(1, i * at) * Mathf.Min(1, (uz - i) * bi); z = z * z * (3 - 2 * z); float x = faz * 1024; int m = (int)x; x -= m; float y1 = p[m] + (p[m + 1] - p[m]) * x, y2 = k[m] + (k[m + 1] - k[m]) * x; s = Kar(s); nef += ((int)s * 4.656613e-10f - nef) * .3f;
                a[j] += (y2 + (y1 - y2) * b + nef * .07f) * v * z; faz += fr; if (faz >= 1) faz -= 1;
            }
            r = s;
        }
        static readonly float[] UNLU = { 720, 1250, 2550, 530, 1780, 2550, 390, 1450, 2400, 290, 2250, 2950, 480, 880, 2450, 430, 1480, 2250, 330, 760, 2300 }, FG = { 1, .62f, .3f }; readonly float[] fs = new float[18];
        /// Ağız: gırtlak dalgası üç biçimlendiriciden geçer. Perde f0→f1→f2, ünlü u0→u1 (0 a, 1 e, 2 ı, 3 i, 4 o, 5 ö, 6 u), boy: 1 erkek, .85 kadın, .5 kedi.
        void Agiz0(float t, float sn, float f0, float f1, float f2, int u0, int u1, float v, float boy, float nefes, float atak, float tut, float titre)
        {
            int j = Yer(t), uz = (int)(sn * sr); if (uz < 64) return; var z = new Zarf(uz, (int)(atak * sr), tut); float[] p = Tablo(2, Nh(Mathf.Max(f0, Mathf.Max(f1, f2)) * 1.06f)); Array.Clear(fs, 0, 18); float faz = 0, fr = 0, inv = 1f / uz, vf = Z(), jit = 0;
            for (int i = 0; i < uz; i++, j++)
            {
                if (j >= n) { if (!dongu) return; j -= n; }
                if ((i & 31) == 0)
                {
                    float x = i * inv, u = x * x * (3 - 2 * x), f = f0 * (1 - x) * (1 - 2 * x) + f1 * 4 * x * (1 - x) + f2 * x * (2 * x - 1); jit += (Gur() - jit) * .2f; fr = f * (1 + titre * S(vf) + titre * .8f * jit) / sr; vf += 5.6f * 32 / sr; if (vf >= 1) vf -= 1;
                    for (int q = 0; q < 3; q++) { float fc = Mathf.Min(sr * .44f, Mathf.Lerp(UNLU[u0 * 3 + q], UNLU[u1 * 3 + q], u) / boy), g = Mathf.Tan(Mathf.PI * fc / sr), k = (70 + fc * .055f) / fc, a1 = 1 / (1 + g * (g + k)); int w = q * 6; fs[w + 2] = a1; fs[w + 3] = g * a1; fs[w + 4] = g * g * a1; fs[w + 5] = k * FG[q]; }
                }
                float y = faz * 1024; int m = (int)y; y = p[m] + (p[m + 1] - p[m]) * (y - m) + nefes * Gur(); float top = 0;
                for (int w = 0; w < 18; w += 6) { float v3 = y - fs[w + 1], v1 = fs[w + 2] * fs[w] + fs[w + 3] * v3, v2 = fs[w + 1] + fs[w + 3] * fs[w] + fs[w + 4] * v3; fs[w] = 2 * v1 - fs[w]; fs[w + 1] = 2 * v2 - fs[w + 1]; top += v1 * fs[w + 5]; }
                a[j] += top * v * z.Al(); faz += fr; if (faz >= 1) faz -= 1;
            }
        }

        // ---- Çalgılar ve nesneler
        public void Tahta(float t, float f, float v) { M(t, f, .42f, v); M(t, f * 3.93f, .11f, v * .22f); M(t, f * 9.2f, .04f, v * .07f); H(t, .008f, 1900, 1200, .8f, v * .12f, .0005f); }
        public void Can(float t, float f, float v, float uz) { M(t, f, uz, v * .6f); M(t, f * 1.004f, uz * .9f, v * .35f); M(t, f * 2.76f, uz * .45f, v * .3f); M(t, f * 5.4f, uz * .2f, v * .14f); }
        public void Madeni(float t, float k, float v) { M(t, 2870 * k, .22f, v * .5f); M(t, 4630 * k, .2f, v * .42f); M(t, 5940 * k, .15f, v * .34f); M(t, 7350 * k, .12f, v * .24f); M(t, 9280 * k, .08f, v * .16f); H(t, .006f, 6000, 5000, .7f, v * .25f, .0003f); }
        public void Bardak(float t, float f, float v) { M(t, f, .2f, v * .6f); M(t, f * 2.32f, .13f, v * .4f); M(t, f * 4.1f, .06f, v * .2f); H(t, .004f, 6500, 5500, .8f, v * .2f, .0003f); }
        public void Kor(float t, float sn, float f, float v) { T(t, sn, f, f * .996f, v, .009f, 1, .86f); T(t, sn, f * 1.006f, f, v * .6f, .012f, 1, .86f); }
        public void Dum(float t, float v) { T(t, .3f, 168, 72, v, .002f, .3f); M(t, 151, .12f, v * .35f); H(t, .02f, 700, 350, .7f, v * .3f, .0008f); }
        public void Tek(float t, float v, float k = 1) { M(t, 905 * k, .07f, v * .42f); M(t, 1480 * k, .055f, v * .36f); M(t, 2350 * k, .04f, v * .26f); M(t, 3480 * k, .03f, v * .16f); H(t, .018f, 3800, 2600, .7f, v * .42f, .0005f); }
        public void Ka(float t, float v) { M(t, 520, .045f, v * .35f); M(t, 1130, .035f, v * .25f); H(t, .014f, 1900, 1300, .8f, v * .35f, .0006f); }
        public void El(float t, float v) { for (int i = 0; i < 3; i++) H(t + i * .011f, .013f, 1550, 1250, 1.1f, v * .5f, .0006f); H(t + .03f, .09f, 1350, 1000, 1.2f, v * .55f, .001f); }
        public void Def(float t, float v) { M(t, 5230, .09f, v * .14f); M(t, 6870, .07f, v * .11f); M(t, 8120, .06f, v * .09f); H(t, .05f, 7600, 6600, 1, v * .2f, .001f); }
        public void Bas(float t, float f, float sn, float v) { M(t, f, sn * 1.4f, v); M(t, f * 2, sn * .95f, v * .55f); M(t, f * 3, sn * .6f, v * .34f); M(t, f * 4, sn * .4f, v * .18f); M(t, f * 5, sn * .3f, v * .1f); }
        /// Tek silindirli motorun bir ateşlemesi.
        public void Darbe(float t, float k, float v, float uz, float his) { M(t, 92 * k, .07f * uz, v * .75f); M(t, 186 * k, .05f * uz, v * .8f); M(t, 372 * k, .034f * uz, v * .7f); M(t, 760 * k, .018f * uz, v * .5f); H(t, .012f, 1500 * k, 900 * k, .8f, v * his, .0005f); }

        // ---- Bitirme: süzgeç, yankı, doyurma, klip
        struct Biq
        {
            float b0, b1, b2, a1, a2, z1, z2; public float Al(float x) { float y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; return y; }
            /// tip 0 alçak, 1 yüksek geçiren, 2 tepe (db)
            public static Biq Yap(int tip, float f, float q, float db, float sr)
            {
                float w = 2 * Mathf.PI * Mathf.Min(f, sr * .45f) / sr, c = Mathf.Cos(w), s = Mathf.Sin(w) / (2 * q), A = Mathf.Pow(10, db / 40), a0; var b = new Biq();
                if (tip == 0) { a0 = 1 + s; b.b0 = b.b2 = (1 - c) / 2 / a0; b.b1 = (1 - c) / a0; b.a1 = -2 * c / a0; b.a2 = (1 - s) / a0; }
                else if (tip == 1) { a0 = 1 + s; b.b0 = b.b2 = (1 + c) / 2 / a0; b.b1 = -(1 + c) / a0; b.a1 = -2 * c / a0; b.a2 = (1 - s) / a0; }
                else { a0 = 1 + s / A; b.b0 = (1 + s * A) / a0; b.b1 = b.a1 = -2 * c / a0; b.b2 = (1 - s * A) / a0; b.a2 = (1 - s / A) / a0; }
                return b;
            }
        }
        static readonly int[] YU = { 509, 613, 701, 839, 113, 37 }; readonly float[][] yd = new float[6][]; readonly int[] yk = new int[6]; readonly float[] yg = new float[4], ys = new float[4]; Biq c1, c2, c3; bool cL, cP, cY; float cO;
        int Kurul(float hp, float lp, float pf, float db, float oran, float sn)
        {
            cilali = true; c1 = Biq.Yap(1, Mathf.Max(22, hp), .707f, 0, sr); cL = lp > 0; if (cL) c2 = Biq.Yap(0, lp, .707f, 0, sr); cP = pf > 0; if (cP) c3 = Biq.Yap(2, pf, .9f, db, sr); cY = oran > 0; cO = oran;
            if (cY) for (int q = 0; q < 6; q++) { int u = (int)(YU[q] * (sr / 22050f)); if (yd[q] == null || yd[q].Length != u) yd[q] = new float[u]; else Array.Clear(yd[q], 0, u); yk[q] = 0; if (q < 4) { yg[q] = Mathf.Pow(10, -3f * u / (sr * sn)); ys[q] = 0; } }
            return dongu ? -Mathf.Min(n, (int)(Mathf.Max(.25f, sn) * sr)) : 0;
        }
        void Isle(int bas, int son)
        {
            Biq b1 = c1, b2 = c2, b3 = c3;
            for (int i = bas; i < son; i++)
            {
                int j = i < 0 ? i + n : i; float x = b1.Al(a[j]); if (cP) x = b3.Al(x); if (cL) x = b2.Al(x);
                if (cY)
                {
                    float w = 0; for (int q = 0; q < 4; q++) { var d = yd[q]; int k = yk[q]; float o = d[k]; ys[q] += (o - ys[q]) * .55f; d[k] = x + ys[q] * yg[q] + 1e-12f; yk[q] = ++k >= d.Length ? 0 : k; w += o; }
                    for (int q = 4; q < 6; q++) { var d = yd[q]; int k = yk[q]; float o = d[k], v = w + .5f * o; d[k] = v; w = o - .5f * v; yk[q] = ++k >= d.Length ? 0 : k; } x += w * cO;
                }
                if (i >= 0) a[j] = x;
            }
            c1 = b1; c2 = b2; c3 = b3;
        }
        /// Bütün tuval: yüksek geçiren hp, alçak geçiren lp, tepe pf/db, yankı oran/sn (0 = yok).
        void Cil0(float hp, float lp, float pf, float db, float oran, float sn) => Isle(Kurul(hp, lp, pf, db, oran, sn), n);
        public IEnumerator Cila(float hp, float lp, float pf, float db, float oran, float sn) { for (int i = Kurul(hp, lp, pf, db, oran, sn); i < n; i += 9000) { Isle(i, Math.Min(n, i + 9000)); yield return null; } }
        float Tepe() { float m = 0; for (int i = 0; i < n; i++) { float x = a[i] < 0 ? -a[i] : a[i]; if (x > m) m = x; } return m; }
        /// Yumuşak doyurma (sıcaklık). k 1..3
        void Doyur0(float k) { float m = Tepe(); if (m <= 0) return; float g = k / m; for (int i = 0; i < n; i++) { float x = a[i] * g; a[i] = x * (27 + x * x) / (27 + 9 * x * x); } }
        public AudioClip Bitir(string ad, float tepe = .9f)
        {
            if (!cilali) Cil(28); float m = Tepe();
            if (!dongu) { int s = n; float e = m * .0015f; while (s > 200 && Mathf.Abs(a[s - 1]) < e) s--; n = Math.Min(n, s + sr / 300); int b = Math.Max(1, sr / 1500), c = Math.Min(n / 3, sr / 70); for (int i = 0; i < b; i++) a[i] *= (float)i / b; for (int i = 0; i < c; i++) a[n - 1 - i] *= (float)i / c; m = Tepe(); }
            if (m > 0) { m = tepe / m; for (int i = 0; i < n; i++) a[i] *= m; } var k = AudioClip.Create(ad, n, 1, sr, false); k.SetData(new ReadOnlySpan<float>(a, 0, n), 0); return k;
        }
    }

    /// Mahalle müziği: dört özgün hava. Her hava aynı anda dönen üç şerittir (ritim+bas, ezgi, karşı ezgi); şeritler dört ölçüde bir açılıp kapanır, havalar ölçü başında değişir.
    public static class SesMuzik
    {
        sealed class Hava
        {
            public string ad, duzen, vur, def, bas, arp, a, b; public int birim, vurus, ro; public int[] mak; public float kok, kokBas, yanki; public bool aKlar; public float[] g; public readonly AudioClip[] k = new AudioClip[3];   // birim: sekizliğin örnek sayısı · duzen: dörder ölçü; 1 ritim, a, b, c hepsi, - sus
            public int Olcu => birim * vurus; public bool Hazir => k[0] != null && k[1] != null && k[2] != null | b == null; public void Sil() { for (int i = 0; i < 3; i++) Ses.Sil(ref k[i]); }
        }
        static readonly int[] HICAZ = { 0, 1, 4, 5, 7, 8, 10 }, NIKRIZ = { 0, 2, 3, 6, 7, 9, 10 }, HICAZKAR = { 0, 1, 4, 5, 7, 8, 11 }, KURDI = { 0, 1, 3, 5, 7, 8, 10 };
        static readonly Hava GEZ = new Hava
        {
            ad = "gezinti", birim = 3640, vurus = 9, ro = 4, mak = HICAZ, kok = 293.66f, kokBas = 73.42f, aKlar = true, yanki = .17f, duzen = "11aabbccaab1----", g = new[] { .551f, .389f, .692f },
            vur = "D.k.T.k.D.k.T.k.t. D.k.T.kkD.k.T.t.k. D.k.T.k.D.d.T.k.t. D.k.T.k.D.tkTkTkTk", def = "..z...z...z...z.z. ..z...z...z...z.z. ..z...z...z...z.z. ..z...z...z.......",
            bas = "0,0,2 7,4,2 0,6,3 | 0,0,2 0,4,2 -2,6,3 | 5,0,2 5,4,2 0,6,3 | 0,0,2 -2,4,2 0,6,3",
            a = "4:2 3 4 5:2 4 3 2 3:2^ 2 1 2:2 0:3 2 3 4:2 5 4 6:2 5 4:4~ r:2 3 2 1 7:2 6 5 6:2 5 4 3 4:2^ 3 2 3:2 2 1 2 1 2 3:2 2 1 0 1 2 1:2 0:4~ r:3", b = "0 0 4 4 3 3 2 1 2 3 3 5 4 3 2 1:1.5 0:.5 1 2 3 4 5 6 5 4 3 2 1 2 1 0:2 r 0:.5 0:.5 0 r"
        };
        static readonly Hava IS = new Hava
        {
            ad = "is", birim = 5512, vurus = 4, ro = 4, mak = NIKRIZ, kok = 293.66f, kokBas = 73.42f, aKlar = false, yanki = .13f, duzen = "11aabbaaccbb", g = new[] { .588f, .617f, .404f },
            vur = "D.Tk.kTk D.k.T.kk D.Tk.kTk D.k.TkTk", def = "..z...z. ..z.E.z. ..z...z. ..z.E.zz", bas = "0,0,1 7,2,1 | 0,0,1 0,2,.6 7,3,1 | -2,0,1 0,2,1 | 7,0,1 7,2,.6 -2,3,.8",
            a = "0:.5 1:.5 2 4 2 3:.5 2:.5 1 0:2 0:.5 1:.5 2 4 5 4:3 r 6 5:.5 4:.5 5 4 3:.5 4:.5 3 2:2 1:.5 2:.5 3 2 1 0:2 4:.5 4:.5 0", b = "7:1.5 6:.5 5 4 5:.5 4:.5 3 4:2~ 2:.5 3:.5 4 3 2 1 2:.5 1:.5 0:2"
        };
        static readonly Hava KOV = new Hava
        {
            ad = "kovala", birim = 2470, vurus = 9, ro = 4, mak = HICAZKAR, kok = 293.66f, kokBas = 73.42f, aKlar = true, yanki = .11f, duzen = "aabbaacc", g = new[] { .547f, .357f, .583f },
            vur = "D.tkT.tkD.tkT.T.T. D.tkT.tkD.tkT.T.T. D.tkT.tkD.tkT.T.T. D.tkD.tkD.TkTkTkTk", def = "z...z...z...z.z.z. z...z...z...z.z.z. z...z...z...z.z.z. z...z...z...E.E.E.",
            bas = "0,0,1 0,1,1 0,2,1 0,4,1 0,5,1 7,6,1 5,7,1 4,8,1 | 0,0,1 0,1,1 0,2,1 0,4,1 0,5,1 7,6,1 8,7,1 7,8,1 | 5,0,1 5,1,1 5,2,1 5,4,1 5,5,1 4,6,1 1,7,1 0,8,1 | 0,0,1 0,2,1 1,4,1 1,5,1 0,6,3",
            a = "7 7 6 7 8 7 6 5 4 5 4 3 4 5 4 3 2 1 2 3 4 4 5 4 6 5 4 3:2 2 3 4:2 r 4 4 7 8 9:2 8 7 8 7 6 5 6 7:2 6 5 4 3 2 1 2 3 2 4 3 2 1 2 1 1 0:3~ r 0 0 0", b = "0 0 0 1 2 1 0 0 0 0 0 0 3 4 3 2 1 2 4 4 4 5 4 3 4 3 2 1 2 1 0 0 r 0:.5 0:.5 0 0"
        };
        static readonly Hava GEC = new Hava
        {
            ad = "gece", birim = 5072, vurus = 9, ro = 2, mak = KURDI, kok = 220, kokBas = 110, aKlar = true, yanki = .26f, duzen = "11aa11aa----", g = new[] { .735f, .661f, 0f },
            vur = "D.......T...k.t... D...k...T...T.k.k.", def = "....z.......z..... ....z.......z.....", bas = "0,0,3.5 0,4,1.5 7,6,2.5 | 0,0,3.5 -2,4,1.5 0,6,2.5", arp = "0 4 7 4 7 8 7 4 7 0 4 7 4 6 4 7 4 0",
            a = "4:4 3:2 4:3 3:3 2 1:2 3:3 2:2 3 4:3 3 2 1 1:6~ r:3 7:4 6:2 4:3 6:2^ 5 3:3 1:3 2:2 4:2 3 2 3 2 1 1:2 0:4~ r:3"
        };
        static readonly Hava OYN = new Hava   // Oynak FM: çiftetelli yürüyüşü, hicaz
        {
            ad = "oynak", birim = 4900, vurus = 4, ro = 4, mak = HICAZ, kok = 293.66f, kokBas = 73.42f, aKlar = true, yanki = .12f, duzen = "1aabbaaccbb1", g = new[] { .6f, .4f, .6f },
            vur = "D.TkD.T. D.TkD.Tk D.TkD.T. D.TkTkTk", def = "..z...z. ..z...z. ..z...z. ..z.E.zz", bas = "0,0,1 7,1,.8 0,2,1 7,3,.8 | 0,0,1 5,1,.8 0,2,1 4,3,.8 | -2,0,1 5,1,.8 -2,2,1 1,3,.8 | 0,0,1 7,1,.8 0,2,.8 7,3,.8",
            a = "7:.5 8:.5 7 5 4 5:.5 4:.5 5 7 5 4:.5 5:.5 4 3 2 3:.5 2:.5 1 0 r 0:.5 1:.5 2 3 4 4 5:.5 4:.5 3 2 1:.5 2:.5 3 2 1 0:2~ r 0:.5 0:.5", b = "0:.5 2:.5 4 4:.5 5:.5 4 7:.5 5:.5 4 3:.5 2:.5 1 2:.5 3:.5 4 5 4 3:.5 2:.5 1 0:2"
        };
        static readonly Hava DRT = new Hava   // Dert FM: ağır, kürdi, klarnet iç çeker
        {
            ad = "dert", birim = 8800, vurus = 4, ro = 4, mak = KURDI, kok = 220, kokBas = 55, aKlar = true, yanki = .28f, duzen = "1aabbaacc", g = new[] { .62f, .62f, .4f },
            vur = "D..kT..k D..kT.kk D..kT..k D.kkT.k.", def = "....z... ....z..z ....z... ....z.zz", bas = "0,0,1.8 7,2,1.6 | -2,0,1.8 5,2,1.6 | -4,0,1.8 3,2,1.6 | 0,0,1.8 7,2,1.6", arp = "0 2 4 2 -1 1 3 1 -2 0 2 0 0 2 4 2",
            a = "4:3 3 2:2 3:2 1:3 2 0:4~ 0:2 2:2 4:2 5:2 4:1.5 3:.5 2 1 0:3~ r", b = "7:2 6:2 5:2 4:2 3 2 1 2 0:3 r"
        };
        static readonly Hava[] H = { GEZ, IS, KOV, GEC, OYN, DRT };
        public static readonly List<string> nota = new List<string>(); public static int hata;   // yalnızca deneme: çalınan notalar
        public static IEnumerable<AudioClip> Klipler { get { foreach (var h in H) foreach (var k in h.k) if (k != null) yield return k; } }

        // ---- Besteyi tuvale çizer
        static float F(string s) => float.Parse(s, CultureInfo.InvariantCulture);
        static float Hz(Hava h, int d) { int o = Mathf.FloorToInt(d / 7f); return h.kok * Mathf.Pow(2, o + h.mak[d - o * 7] / 12f); }
        static IEnumerator Ezgi(Tuval t, Hava h, string s, bool klar, float guc, bool sade, int olcu)
        {
            float pos = 0, on = 0, B = h.birim / (float)Tuval.SR; int sonD = 99;
            foreach (string w0 in s.Split(' '))
            {
                string w = w0; char ek = w[w.Length - 1]; if (ek == '^' || ek == '~') w = w.Substring(0, w.Length - 1); else ek = ' '; int i = w.IndexOf(':'); float uz = i < 0 ? 1 : F(w.Substring(i + 1)), z = pos * B, sn = uz * B; if (w[0] == 'r') { pos += uz; on = 0; sonD = 99; continue; }
                int d = int.Parse(i < 0 ? w : w.Substring(0, i), CultureInfo.InvariantCulture); float f = Hz(h, d), ust = Hz(h, d + 1), v = guc * ((int)pos % h.vurus % 2 == 0 && pos == (int)pos && (int)pos % h.vurus < 8 ? 1 : .82f) * t.R(.94f, 1.05f); bool ayni = d == sonD;
                if (Test.betik && !sade) nota.Add(string.Format(CultureInfo.InvariantCulture, "{0} {1} {2:0.0000} {3:0.0000} {4:0.00}", h.ad, olcu == 8 ? "a" : "b", z, sn, f));
                if (klar)
                {
                    float ses = sn * (uz <= 1 && ayni ? .7f : .93f);
                    if (ek == '^') { t.Klar(z, .055f, ust, v * .7f, 0, 0); t.Klar(z + .05f, ses - .05f, f, v, ust); }
                    else if (ek == '~') { t.Klar(z, .075f, f, v, on, 0); t.Klar(z + .07f, .07f, ust, v * .9f, f, 0); t.Klar(z + .14f, ses - .14f, f, v, ust, 1.25f); }
                    else t.Klar(z + t.R(-.004f, .005f), ses, f, v, !ayni && on > 0 && uz <= 2 ? on : 0); on = f;
                }
                else
                {
                    t.Tel(z + t.R(-.003f, .004f), f, Mathf.Min(1.1f, sn * 1.5f + .15f), v, sade ? .35f : .55f); if (!sade) { for (float q = 1; q < uz - .01f; q++) t.Tel(z + q * B, f, .4f, v * .5f, .5f); if ((int)pos % h.vurus % 2 == 0 && pos == (int)pos) t.Tel(z + .004f, h.kok * .5f, .45f, v * .28f, .3f, 1); }
                }
                sonD = d; pos += uz; yield return null;
            }
            if (Mathf.Abs(pos - olcu * h.vurus) > .001f) { hata++; Debug.Log("[ses] ölçü tutmuyor: " + h.ad + " " + olcu + " → " + pos); }
        }
        static IEnumerator Vur(Tuval t, Hava h, string s, float g)
        {
            int i = 0; foreach (char c in s)
            {
                if (c == ' ') continue; float z = i * h.birim * .5f / Tuval.SR + (i % 2 == 1 ? t.R(0, .004f) : 0), v = g * t.R(.9f, 1.06f); i++;
                switch (c) { case 'D': t.Dum(z, v); break; case 'd': t.Dum(z, v * .55f); break; case 'T': t.Tek(z, v * .8f); break; case 't': t.Tek(z, v * .42f, 1.05f); break; case 'k': t.Ka(z, v * .4f); break; case 'z': t.Def(z, v * .8f); break; case 'E': t.El(z, v * .55f); break; default: continue; }
                yield return null;
            }
            if (i != h.ro * h.vurus * 2) { hata++; Debug.Log("[ses] vuruş sayısı tutmuyor: " + h.ad + " " + i); }
        }
        static IEnumerator Baslar(Tuval t, Hava h) { int o = 0; foreach (string w in h.bas.Split(' ')) { if (w == "|") { o++; continue; } var p = w.Split(','); t.Bas((o * h.vurus + F(p[1])) * h.birim / Tuval.SR, h.kokBas * Mathf.Pow(2, F(p[0]) / 12), F(p[2]) * h.birim / Tuval.SR * .9f, .62f); yield return null; } }
        /// Bir havanın bütün şeritlerini parça parça üretir.
        public static IEnumerator Uret(Tuval t, int no)
        {
            var h = H[no]; IEnumerator e; t.AcN(h.Olcu * h.ro, (uint)no * 77 + 5); e = Vur(t, h, h.vur, 1); while (e.MoveNext()) yield return null; e = Vur(t, h, h.def, .5f); while (e.MoveNext()) yield return null; e = Baslar(t, h); while (e.MoveNext()) yield return null;
            if (h.arp != null) { e = Ezgi(t, h, h.arp, false, .42f, true, h.ro); while (e.MoveNext()) yield return null; } e = t.Cila(45, 0, 0, 0, .07f, .45f); while (e.MoveNext()) yield return null; t.Doyur(1.9f); yield return null; h.k[0] = t.Bitir("m-" + h.ad + "-ritim"); Ses.Say(h.k[0]); yield return null;
            for (int q = 1; q < 3; q++)
            {
                string s = q == 1 ? h.a : h.b; if (s == null) continue; bool kl = q == 1 == h.aKlar; int ol = q == 1 ? 8 : 4; t.AcN(h.Olcu * ol, (uint)(no * 77 + q * 13)); e = Ezgi(t, h, s, kl, .85f, false, ol); while (e.MoveNext()) yield return null;
                e = kl ? t.Cila(130, 7200, 1250, 2.5f, h.yanki, .95f) : t.Cila(110, 8200, 2100, 2, h.yanki * .8f, .7f); while (e.MoveNext()) yield return null; h.k[q] = t.Bitir("m-" + h.ad + (q == 1 ? "-a" : "-b")); Ses.Say(h.k[q]); yield return null;
            }
        }

        // ---- Çalma
        static readonly AudioSource[] s = new AudioSource[6]; static readonly float[] v = new float[6]; static int tk, tur, sonPos; static Hava calan, aday; static float adayT, kis = 1, kisT, sonme; static double eskiBit; static bool eski, hizali, kapali; internal static bool bozuk;
        public static int Calan => Array.IndexOf(H, calan); public static int Aday => Array.IndexOf(H, aday); public static bool Var(int m) => H[m].Hazir;
        public static void Kur(Func<string, AudioSource> yap) { for (int i = 0; i < 6; i++) { s[i] = yap("Muzik" + i); s[i].loop = true; s[i].priority = 5; } }
        /// Kısa ezgili efektler çalarken müzik çekilir.
        public static void Kis(float sn) => kisT = Mathf.Max(kisT, sn);
        static Hava Sec()
        {
            if (!G.basladi || Acilis.acik) return Gok.gece > .6f ? GEC : GEZ; int rd = Radyo.Hava; if (rd >= 0) return H[rd]; string i = G.isAdi; if (i == "yaris" || i == "kavga" || Kavga.aktif || Yaris.aktif || Zabita.Yildiz >= 1) return KOV; if (i == "bulusma") return GEC; if (i != null) return IS; return Gok.gece > (calan == GEC ? .4f : .6f) ? GEC : GEZ;
        }
        static Hava Esi(Hava h) => h == GEZ ? GEC : h == GEC ? GEZ : h == OYN ? DRT : h == DRT ? OYN : null;
        /// Üretilmesi gereken hava (-1: yok). Gezinti ile gece bellekte birlikte durmaz: eskisi söner, silinir, sonra yenisi üretilir.
        public static int Eksik { get { if (aday == null || aday.Hazir || kapali || bozuk) return -1; var e = Esi(aday); return e != null && e.k[0] != null ? -1 : Aday; } }
        static float Pay(char c, int i) => c == '-' ? 0 : i == 0 ? 1 : i == 1 ? c == 'a' ? 1 : c == 'c' ? .8f : 0 : c == 'b' ? 1 : c == 'c' ? .55f : 0;
        static void Baslat(Hava p, float gec)
        {
            if (Test.betik) Debug.Log("[ses] müzik " + (calan == null ? "-" : calan.ad) + " → " + p.ad + " @" + (Ses.KayitSn + gec).ToString("0.000", CultureInfo.InvariantCulture)); eski = calan != null; eskiBit = AudioSettings.dspTime + gec; tk ^= 1; calan = p; tur = sonPos = 0; hizali = false;
            for (int i = 0; i < 3; i++) { int q = tk * 3 + i; s[q].Stop(); s[q].clip = p.k[i]; v[q] = Pay(p.duzen[0], i); s[q].volume = 0; if (p.k[i] != null) s[q].PlayDelayed(gec); }
        }
        static void Sus(int t) { for (int i = 0; i < 3; i++) { v[t * 3 + i] = 0; s[t * 3 + i].Stop(); } }
        static void Kapat() { Sus(0); Sus(1); calan = null; eski = false; sonme = 0; }
        public static void Adim(float dt, float duzey, bool dur, bool konus)
        {
            var p = Sec(); if (p != aday) { aday = p; adayT = 0; } adayT += dt; kisT -= dt; float hk = (dur ? .45f : 1) * (konus ? .42f : 1) * (G.icerde ? .7f : 1) * (kisT > 0 ? .35f : 1); kis += (hk - kis) * (1 - Mathf.Exp(-dt * (hk < kis ? 8 : 2.2f)));
            kapali = duzey <= .0005f; if (kapali) { if (calan != null) Kapat(); return; }
            var es = Esi(p); bool birak = !p.Hazir && es != null && es.k[0] != null && adayT > 1; if (birak && calan != es && !eski) { es.Sil(); birak = false; }
            sonme = Mathf.Clamp01(sonme + (birak && calan == es ? dt : -dt * 2) / 1.6f); if (sonme >= 1) { Kapat(); es.Sil(); return; }
            if (calan == null) { if (!p.Hazir) return; Baslat(p, .06f); }
            else if (p != calan && !eski && p.Hazir && adayT > (p == KOV ? .12f : .8f)) { int o = calan.Olcu; float kalan = (o - s[tk * 3].timeSamples % o) / (float)Tuval.SR; if (kalan < .09f) kalan += o / (float)Tuval.SR; Baslat(p, kalan); }
            var m = s[tk * 3]; int pos = m.timeSamples, L = calan.Olcu * calan.ro; if (pos < sonPos - L / 2) tur++; sonPos = pos; char c = calan.duzen[(int)(((long)tur * L + pos + 1100) / (calan.Olcu * 4)) % calan.duzen.Length];
            if (!hizali && pos > 9000) { hizali = true; for (int i = 1; i < 3; i++) { var q = s[tk * 3 + i]; if (q.clip != null && Mathf.Abs(q.timeSamples - m.timeSamples) > 140) q.timeSamples = m.timeSamples; } }
            for (int i = 0; i < 3; i++) { int q = tk * 3 + i; float h = Pay(c, i); v[q] += (h - v[q]) * (1 - Mathf.Exp(-dt * (h > v[q] ? 45 : c == '-' ? 2.2f : 9))); s[q].volume = v[q] * calan.g[i] * kis * duzey * (1 - sonme); }
            if (!eski) return; int et = tk ^ 1; bool bit = AudioSettings.dspTime > eskiBit - .015; float top = 0; for (int i = 0; i < 3; i++) { int q = et * 3 + i; if (bit) { v[q] *= Mathf.Exp(-dt * 16); s[q].volume *= Mathf.Exp(-dt * 16); } top += v[q]; } if (bit && top < .01f) { Sus(et); eski = false; }
        }
    }
}
