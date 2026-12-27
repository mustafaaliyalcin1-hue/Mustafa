using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using UnityEngine;
using Kro = System.Diagnostics.Stopwatch;

namespace Mahalle
{
    /// Bütün sesler kodla üretilir (AudioClip.Create). Üretim karelere bölünür; hazır olmayan ses ilk çağrıda üretilir. Müzik: SesMuzik.cs.
    /// Adlar: tik sec geri para gider zil mesaj iyi kotu unvan basla geriSayim start yazik alkis tezahurat kalp · adim sicra dustu carp tokat iska kapi · cam sik tingir tepsi kase su ye yutkun gurul esne horla
    /// korna korna1 dut duduk siren motorAc motorKapa zincir · tamir boya kriko makas ustura kolonya kepenk kumbara saat · miyav mir kanat marti serce hav horoz
    public static class Ses
    {
        sealed class Tarif
        {
            public string ad; public int cesit, hiz, enCok, son, grup; public float sn, duzey, oyna, ara, menzil, sonT = -9, kullan; public bool ezgi, sirada; public Action<Tuval, int> ciz; public AudioClip[] k;
            public int On => ad == "hece" || sn < .45f ? cesit : 1;   // açılışta hazırlanan çeşit sayısı; kalanı ses kullanıldıkça arkada üretilir
            public bool Dolu { get { foreach (var x in k) if (x != null) return true; return false; } }
        }
        sealed class Kanal { public AudioSource s; public Transform t; public Tarif q; public float v, bas; }   // v: ayar çarpanından önceki düzey
        static readonly Dictionary<string, Tarif> tarif = new Dictionary<string, Tarif>(); static readonly List<Tarif> sira = new List<Tarif>(); static readonly HashSet<string> yok = new HashSet<string>();
        static readonly Kanal[] havuz = new Kanal[14]; static Transform kok; static AudioSource sonda; static float saat, sesK, muzK, yuk, pay = 1; static bool acik; internal static float KayitSn;

        public static void Kur()
        {
            kok = new GameObject("Ses").transform; for (int i = 0; i < havuz.Length; i++) { var s = Kaynak("Efekt" + i); havuz[i] = new Kanal { s = s, t = s.transform, bas = -9 }; }
            for (int i = 0; i < ds.Length; i++) { ds[i] = Kaynak("Dongu" + i); ds[i].loop = true; ds[i].priority = 30; } ds[ARABA].spatialBlend = .8f; mir[0] = Kaynak("Mirilti0"); mir[1] = Kaynak("Mirilti1"); SesMuzik.Kur(Kaynak);
            var bos = AudioClip.Create("sessiz", 22050, 1, 22050, false); bos.SetData(new float[22050], 0); sonda = Kaynak("Sonda"); sonda.clip = bos; sonda.loop = true; sonda.volume = .0001f; sonda.Play();
            Tarifler(); Duzey(); uretim = Uretim(); Olay.Dinle("rutbe", () => Cal("unvan")); Denemeler();
        }
        static AudioSource Kaynak(string ad) { var g = new GameObject(ad); g.transform.SetParent(kok, false); var s = g.AddComponent<AudioSource>(); s.playOnAwake = false; s.spatialBlend = 0; s.dopplerLevel = 0; s.spread = 0; s.rolloffMode = AudioRolloffMode.Linear; s.minDistance = 4000; s.maxDistance = 8000; s.reverbZoneMix = 0; return s; }

        // ---- Çalma
        static Vector3 Odak() => G.basladi && !Acilis.acik ? Oyuncu.Yer : Oyun.kam.transform.position;
        /// Sesi çalar. yer verilirse uzaklığa göre kısılır ve sağa/sola yerleşir. Listede olmayan ad sessizce geçilir.
        public static void Cal(string ad, float guc = 1, Vector3? yer = null)
        {
            if (kok == null || ad == null || guc <= .01f) return; if (ad == "korna" && G.k.motor.korna > 0) ad = "korna1";
            if (!tarif.TryGetValue(ad, out var q)) { if (Test.betik && yok.Add(ad)) Debug.Log("[ses] listede yok: " + ad); return; }
            if (!acik || sesK <= 0 || saat - q.sonT < q.ara) return; float k = 1, b = 0; Vector3 p = default;
            if (yer != null) { p = yer.Value; float d = Vector3.Distance(p, Odak()), u = Mathf.Max(0, d / q.menzil - 3) / 9; k = Mathf.Clamp01((70 * q.menzil - d) / 20) / (1 + u * u); if (k < .02f) return; b = .85f * Mathf.Clamp01((d - 1) / 5); }
            q.sonT = q.kullan = saat; int v = Cesit(q); if (v < 0) return; q.son = v; k /= 1 + .4f * Mathf.Max(0, Yogun() - .6f); var c = Bul(q);
            c.q = q; c.bas = saat; c.v = Mathf.Min(1, q.duzey * Mathf.Min(guc, 1.6f) * k); c.s.clip = q.k[v]; c.s.pitch = 1 + UnityEngine.Random.Range(-q.oyna, q.oyna);
            c.s.spatialBlend = b; if (b > 0) c.t.position = p; c.s.volume = c.v * sesK; c.s.Play(); if (q.ezgi) SesMuzik.Kis(q.k[v].length * .8f);
        }
        /// Hazır çeşitlerden sonuncusu dışında birini seçer; eksik çeşit varsa arkada üretilmek üzere sıraya koyar.
        static int Cesit(Tarif q)
        {
            int n = 0, v = -1, ek = -1; for (int i = 0; i < q.cesit; i++) if (q.k[i] == null) ek = i; else if (i != q.son && UnityEngine.Random.Range(0, ++n) == 0) v = i;
            if (v < 0 && q.k[q.son] != null) v = q.son; if (v < 0) { v = ek; Yap(q, v); if (q.k[v] == null) return -1; ek = q.cesit > 1 ? (v + 1) % q.cesit : -1; }
            if (ek >= 0 && !q.sirada) { q.sirada = true; kuyruk.Enqueue((q, ek)); } return v;
        }
        /// Boş kanal; aynı ses çok üst üste bindiyse onun en eskisi, hiç yer yoksa en kısık olanı.
        static Kanal Bul(Tarif q)
        {
            Kanal bos = null, es = null, az = havuz[0]; int n = 0; foreach (var c in havuz) { if (!c.s.isPlaying) { bos = c; continue; } if (c.q == q) { n++; if (es == null || c.bas < es.bas) es = c; } if (c.v < az.v) az = c; }
            var r = n >= q.enCok ? es : bos ?? az; if (r != bos) r.s.Stop(); return r;
        }
        static float Yogun() { float y = 0; foreach (var c in havuz) if (saat - c.bas < .4f && c.s.isPlaying) y += c.v; return y; }
        /// Ayarlardaki ses/müzik düzeyi değişince.
        public static void Duzey() { sesK = .92f * Mathf.Pow(Mathf.Clamp01(G.ayar.ses), 1.25f); muzK = .8f * Mathf.Pow(Mathf.Clamp01(G.ayar.muzik), 1.1f); if (kok != null) foreach (var c in havuz) c.s.volume = c.v * sesK; }

        public static void Adim(float dt)
        {
            if (kok == null) return; saat += dt; Kilit(dt); UretAdim(); if (!acik) return; bool dur = G.duraklat > 0;
            float y = Yogun(); yuk += (y - yuk) * (1 - Mathf.Exp(-dt * (y > yuk ? 40 : 5))); pay = 1 / (1 + .5f * Mathf.Max(0, yuk - .4f));   // gürültülü anda döngüler ve müzik geri çekilir, toplam kırpılmaz
            MotorAdim(dt, dur); OrtamAdim(dt, dur); MiriltiAdim(dt, dur); SesMuzik.Adim(dt, muzK * pay, dur, G.mesgul > 0 || mirS > 0);
        }
        // Tarayıcı ilk dokunuşa kadar sesi bekletir ve bekleyenleri sonra topluca çalar; bu yüzden ses gerçekten akana kadar hiçbir şey çalınmaz. Sessiz sondanın ilerlemesi sesin aktığını gösterir.
#if UNITY_WEBGL && !UNITY_EDITOR
        static int sondaP = -1, sondaN; static float sondaT, dokT; static bool zorla;
#endif
        static void Kilit(float dt)
        {
#if UNITY_WEBGL && !UNITY_EDITOR
            if (zorla) return; if (!acik && (dokT > 0 || Input.anyKeyDown || Input.touchCount > 0)) { dokT += dt; if (dokT > 2.5f) { zorla = acik = true; return; } }
            sondaT += dt; if (acik && ++sondaN % 6 != 0) return; int p = sonda.timeSamples; if (p != sondaP) { if (sondaP >= 0) acik = true; sondaP = p; sondaT = 0; dokT = 0; } else if (sondaT > .6f) acik = false;
#else
            acik = true;
#endif
        }

        // ---- Üretim
        static readonly Tuval kisa = new Tuval(48000), arka = new Tuval(48000); static readonly Queue<(Tarif q, int v)> kuyruk = new Queue<(Tarif q, int v)>(); static IEnumerator uretim;
        static float sinir = 12 * 1048576f, bellek, uretMs, enUzun; static string ne = "", enUzunAd = ""; static int klipN, hata, adimN, uzunN, anlik; static bool ilk;
        static uint Karma(string s) { uint h = 2166136261; foreach (char c in s) h = (h ^ c) * 16777619; return h; }
        static float Ms(long b) => (Kro.GetTimestamp() - b) * 1000f / Kro.Frequency;
        static void Ciz(Tuval t, Tarif q, int v) { t.Ac(q.sn, Karma(q.ad) + (uint)v * 7919, q.hiz); t.Ertele(); q.ciz(t, v); }
        static void Koy(Tuval t, Tarif q, int v) { if (q.k[v] != null) return; q.k[v] = t.Bitir(q.cesit > 1 ? q.ad + "-" + v : q.ad); Say(q.k[v], q); }
        /// Hemen üretir (ses istendi ama daha hazır değil).
        static void Yap(Tarif q, int v)
        {
            if (q.k[v] != null) return; long b = Kro.GetTimestamp(); try { Ciz(kisa, q, v); while (kisa.Yurut()) { } Koy(kisa, q, v); } catch (Exception e) { hata++; Debug.LogException(e); } anlik++; if (Test.betik && sinir < 1e8f) Debug.Log($"[ses] anında üretildi: {q.ad} {Ms(b):0.0} ms");
        }
        /// Karelere bölerek üretir.
        static IEnumerator Adimla(Tarif q, int v) { if (q.k[v] == null) { Ciz(arka, q, v); yield return null; while (arka.Yurut()) yield return null; Koy(arka, q, v); } q.sirada = false; }
        internal static void Say(AudioClip k, object haric = null) { bellek += k.samples * 4f; klipN++; if (bellek > sinir) Bosalt(haric); }   // tarayıcı klipleri 32 bit tutar
        internal static void Sil(ref AudioClip k) { if (k == null) return; bellek -= k.samples * 4f; klipN--; UnityEngine.Object.Destroy(k); k = null; }
        /// Bellek sınırı aşılırsa en uzun süredir çalınmayan efektler silinir (gerekince yeniden üretilir).
        static void Bosalt(object haric)
        {
            while (bellek > sinir) { Tarif e = null; foreach (var q in sira) if (q != haric && q.ad != "hece" && saat - q.kullan > 4 && q.Dolu && (e == null || q.kullan < e.kullan)) e = q; if (e == null) return; for (int i = 0; i < e.k.Length; i++) Sil(ref e.k[i]); }
        }
        static void UretAdim()
        {
            if (uretim == null) { if (kuyruk.Count > 0) { var i = kuyruk.Dequeue(); ne = i.q.ad; uretim = Adimla(i.q, i.v); } else { int m = SesMuzik.Eksik; if (m < 0) return; ne = "müzik " + m; uretim = SesMuzik.Uret(new Tuval(4000), m); } }
            long b = Kro.GetTimestamp(); float butce = Test.betik ? 14 : G.basladi ? 4 : 6; bool suruyor;
            do { long c = Kro.GetTimestamp(); try { suruyor = uretim.MoveNext(); } catch (Exception e) { hata++; SesMuzik.bozuk = true; Debug.LogException(e); suruyor = false; } float ms = Ms(c); uretMs += ms; adimN++; if (ms > 3) uzunN++; if (ms > enUzun) { enUzun = ms; enUzunAd = ne; } } while (suruyor && Ms(b) < butce);
            if (suruyor) return; uretim = null; if (ilk) return; ilk = true; if (Test.betik) Debug.Log($"[ses] üretim bitti: {klipN} klip, {bellek / 1048576f:0.00} MB (32 bit), {uretMs:0} ms, {adimN} adım, 3 ms üstü {uzunN}, en uzun {enUzun:0.0} ms ({enUzunAd})");
        }
        static IEnumerator Uretim()
        {
            IEnumerator e; foreach (var q in sira) if (q.grup == 0) for (int v = 0; v < q.On; v++) { ne = q.ad; e = Adimla(q, v); while (e.MoveNext()) yield return null; }
            var u = new Tuval(4000); for (int i = 0; i <= YAGMUR; i++) { if (i == ARABA) continue; ne = "d-" + DAD[i]; e = Dongu(u, i); while (e.MoveNext()) yield return null; dk[i] = u.Bitir(ne); Say(dk[i]); yield return null; } dk[ARABA] = dk[EGZ];
            foreach (int m in new[] { Gok.gece > .6f ? 3 : 0, 2, 1 }) { ne = "müzik " + m; e = SesMuzik.Uret(u, m); while (e.MoveNext()) yield return null; }
            foreach (var q in sira) if (q.grup > 0 && bellek + q.sn * q.hiz * 4 < sinir - 3e5f) { ne = q.ad; e = Adimla(q, 0); while (e.MoveNext()) yield return null; }
        }

        // ---- Sürekli dönen sesler: motor ve ortam
        const int ROL = 0, ORTA = 1, YUK = 2, GAZO = 3, GAZY = 4, EGZ = 5, KAY = 6, DENIZ = 7, RUZGAR = 8, CARSI = 9, CIRIK = 10, ARABA = 11, YAGMUR = 12;
        static readonly string[] DAD = { "rolanti", "orta", "yuksek", "gaz-orta", "gaz-yuksek", "egzoz", "kay", "deniz", "ruzgar", "carsi", "cirik", "araba", "yagmur" }; static readonly AudioClip[] dk = new AudioClip[13]; static readonly AudioSource[] ds = new AudioSource[13]; static readonly float[] dv = new float[13];
        static readonly float[] DG = { .511f, .435f, .306f, .397f, .279f, .483f, .174f, .31f, .258f, .314f, .181f, .483f, .3f };   // ölçülerek yazıldı: pay 1 iken her döngü kulağa eşit güçte (−28 dB, A eğrisi)
        static IEnumerator Darbeler(Tuval t, float f, int N, float k, float uz, float his, float duz)
        {
            t.AcN(Mathf.RoundToInt(N * Tuval.SR / f), (uint)(N * 31 + (int)(k * 100))); float T0 = (float)t.n / N / Tuval.SR; for (int i = 0; i < N; i++) { t.Darbe((i + t.R(-duz, duz)) * T0, k * t.R(1 - duz * .5f, 1 + duz * .5f), 1 - i % 2 * duz * 2.5f - t.R(0, duz * 2), uz, his); t.M((i + .47f) * T0, 2650, .006f, .05f); if (i % 4 == 3) yield return null; }
        }
        static IEnumerator Dongu(Tuval t, int i)
        {
            IEnumerator e = null; switch (i)
            {
                case ROL: e = Darbeler(t, 13, 14, 1, 1.25f, .3f, .05f); break;
                case ORTA: e = Darbeler(t, 32, 30, 1.12f, .8f, .24f, .03f); break;
                case YUK: e = Darbeler(t, 72, 64, 1.45f, .5f, .24f, .02f); break;
                case GAZO: e = Darbeler(t, 32, 30, 1.25f, .75f, .45f, .03f); break;
                case GAZY: e = Darbeler(t, 72, 64, 1.7f, .45f, .42f, .02f); break;
                case EGZ: e = Darbeler(t, 32, 30, .72f, 1.3f, .16f, .04f); break;
            }
            if (e != null) { while (e.MoveNext()) yield return null; bool g = i == GAZO || i == GAZY; t.Doyur(g ? 2.8f : i == EGZ ? 2.4f : 1.7f); yield return null; t.Cil(i == EGZ ? 45 : 60, i == ROL ? 4200 : g ? 6500 : i == EGZ ? 1900 : 5000, g ? 950 : i == EGZ ? 230 : 430, i == EGZ ? 6 : 4); yield break; }
            const int R = Tuval.SR; switch (i)
            {
                case KAY: t.AcN((int)(R * 1.2f), 61); for (int q = 0; q < 12; q++) { float z = q * .1f, f = t.R(800, 960); t.T(z, .24f, f, f * t.R(.95f, 1.07f), .5f, .05f, .6f, .5f, .012f, 31); t.H(z, .26f, 1900, 1500, 1.3f, .3f, .06f, .5f); yield return null; } t.Cil(320, 6000); break;
                case DENIZ:
                    t.AcN((int)(R * 6.4f), 71); for (int q = 0; q < 8; q++) { t.H(q * .8f, 1.7f, t.R(300, 420), 330, .6f, .3f, .7f, .45f, 1); yield return null; }
                    for (int q = 0; q < 2; q++) { float z = .3f + q * 3.15f, k = q == 0 ? 1 : .78f; t.H(z, 2.6f, 380, 950, .5f, .62f * k, 1.3f, .52f); yield return null; t.H(z + 1.2f, 2.4f, 2500, 1500, .55f, .34f * k, .45f, .3f); yield return null; t.H(z + 2, 2, 5200, 3600, .6f, .12f * k, .7f, .35f); yield return null; }
                    e = t.Cila(60, 7500, 0, 0, 0, .3f); while (e.MoveNext()) yield return null; break;
                case RUZGAR: t.AcN(R * 5, 81); for (int q = 0; q < 9; q++) { float f = t.R(230, 520); t.H(q * .5556f, 2.2f, f, t.R(230, 560), 2.4f, t.R(.35f, .7f), .9f, .45f); yield return null; t.H(q * .5556f, 1.9f, 1300, 1000, .7f, .07f, .85f, .45f); yield return null; } t.Cil(90, 3500); break;
                case CARSI:
                    t.AcN((int)(R * 5.6f), 91); for (int k = 0; k < 7; k++) { bool ince = k % 3 == 2; float f = ince ? t.R(185, 235) : t.R(98, 140), z = t.R(0, 1); while (z < 5.4f) { int hece = 2 + (int)(t.Z() * 4); for (int q = 0; q < hece; q++) { float s = t.R(.12f, .2f), p = f * t.R(.88f, 1.16f); t.Agiz(z, s + .04f, p, p * 1.05f, p * .93f, (int)(t.Z() * 6.99f), (int)(t.Z() * 6.99f), t.R(.3f, 1), ince ? .85f : 1, .06f, .025f, .5f); z += s; yield return null; } z += t.R(.25f, .9f); } }
                    for (int q = 0; q < 5; q++) { float z = t.R(0, 5.2f); t.M(z, t.R(2300, 2900), .2f, .16f); t.M(z, t.R(5200, 6100), .1f, .07f); } e = t.Cila(150, 2600, 0, 0, .3f, .8f); while (e.MoveNext()) yield return null; break;
                case YAGMUR: t.AcN(R * 3, 111); for (int q = 0; q < 6; q++) { t.H(q * .5f, 1.3f, 1500, 1350, .4f, .4f, .4f, .5f); yield return null; t.H(q * .5f, 1.3f, 4300, 4100, .4f, .3f, .4f, .5f); yield return null; } for (int q = 0; q < 90; q++) { t.M(t.R(0, 2.95f), t.R(900, 3200), t.R(.01f, .03f), t.R(.05f, .16f)); if (q % 20 == 0) yield return null; } t.Cil(160, 7000); break;
                case CIRIK: t.AcN(R * 3 / 2, 101); for (int c = 0; c < 2; c++) for (int q = 0; q < 3 - c; q++) { float z = q * (c == 0 ? .5f : .75f) + c * .21f; for (int p = 0; p < 4; p++) t.T(z + p * .036f, .026f, c == 0 ? 4380 : 3920, c == 0 ? 4330 : 3880, (c == 0 ? .8f : .45f) * (.7f + .1f * p), .006f, 0, .35f); yield return null; } t.Cil(900, 0, 0, 0, .1f, .4f); break;
            }
        }
        /// Döngüyü yumuşakça açar/kapatır.
        static void Don(int i, float h, float p, float dt, float hiz)
        {
            if (dk[i] == null) return; var s = ds[i]; dv[i] += (h - dv[i]) * (1 - Mathf.Exp(-dt * hiz)); if (h < .004f && dv[i] < .004f) { if (dv[i] > 0) { dv[i] = 0; s.Stop(); } return; }
            if (!s.isPlaying) { s.clip = dk[i]; s.volume = 0; s.Play(); } s.pitch = p; s.volume = dv[i] * DG[i] * sesK * pay;
        }

        static bool mAcik, mCalis; static float mDevir, mGaz, mKay, md, mg, mV, mT, mKap = 1; static int mKare = -99;
        /// Oyuncunun motoru: devir 0..1, gaz 0..1, kay (lastik ciyaklaması) 0..1. Her karede çağrılır.
        public static void MotorSesi(bool acik, float devir, float gaz, float kay) { mAcik = acik; mDevir = Mathf.Clamp01(devir); mGaz = Mathf.Clamp01(gaz); mKay = Mathf.Clamp01(kay); mKare = Time.frameCount; }
        static void MotorAdim(float dt, bool dur)
        {
            bool ac = mAcik && Time.frameCount - mKare < 4; if (!dur) { if (ac) { if (mKap > .4f) Cal("motorAc"); mKap = 0; mT += dt; } else { mKap += dt; if (mKap > .07f) { if (mT > .6f) Cal("motorKapa"); mT = 0; } } }
            float h = ac && !dur ? Mathf.Clamp01((mT - .3f) * 4) : 0; mV += (h - mV) * (1 - Mathf.Exp(-dt * 15)); md += (mDevir - md) * (1 - Mathf.Exp(-dt * 18)); mg += (mGaz - mg) * (1 - Mathf.Exp(-dt * 12)); Don(KAY, ac && !dur && mKay > .04f ? .9f * mKay : 0, .9f + .22f * mKay + .02f * Mathf.Sin(saat * 23), dt, 15);
            if (h <= 0 && mV < .002f) { if (mCalis) for (int i = 0; i <= EGZ; i++) ds[i].Stop(); mCalis = false; return; }
            if (!mCalis) { for (int i = 0; i <= EGZ; i++) if (dk[i] == null) return; mCalis = true; for (int i = 0; i <= EGZ; i++) { ds[i].clip = dk[i]; ds[i].volume = 0; ds[i].Play(); } }
            float e = Mathf.Clamp(G.k.motor.egzoz, 0, 3) / 3f, r = 1 - Harita.Yum(.1f, .36f, md), y = Harita.Yum(.44f, .84f, md), f = (13 + 68 * Mathf.Pow(md, 1.15f)) * (1 + .018f * r * Mathf.Sin(saat * 6.7f)) * (1 - .05f * e) * Motor.T.ton, o = Mathf.Sqrt((1 - r) * (1 - y)); r = Mathf.Sqrt(r); y = Mathf.Sqrt(y);
            Mot(ROL, r * .75f, f / 13); Mot(ORTA, o * (.85f - .2f * mg), f / 32); Mot(YUK, y * (.9f - .2f * mg), f / 72); Mot(GAZO, (o + r * .5f) * mg * .75f, f / 32); Mot(GAZY, y * mg * .8f, f / 72); Mot(EGZ, e * (.45f + .45f * mg + .15f * md), f / 32);
        }
        static void Mot(int i, float v, float p) { ds[i].pitch = Mathf.Clamp(p, .3f, 3); ds[i].volume = v * mV * DG[i] * sesK * pay; }

        static float kusT = 2, carT; static int horozGun = -1; static Araba yakin;
        static void OrtamAdim(float dt, bool dur)
        {
            var o = Odak(); float gece = Gok.gece, ic = dur ? 0 : G.icerde ? .2f : 1, sn = dur ? 9 : 1.6f, hz = Oyuncu.mod == Mod.Motor && G.basladi ? Mathf.Clamp01(Oyuncu.hiz / 22) : 0, dn = Harita.Yum(64, 126, o.z), tepe = Harita.Yum(-50, -140, o.z), ca = Harita.Yum(40, 10, Mathf.Abs(o.z - 10)) * Harita.Yum(175, 115, o.x) * Harita.Yum(-110, -62, o.x) * (1 - .88f * gece);
            Don(DENIZ, (.06f + 1.05f * dn) * ic, 1, dt, sn); Don(RUZGAR, (.05f + .75f * tepe + .9f * hz * hz) * ic, .9f + .4f * hz, dt, dur ? 9 : 3); Don(CARSI, .8f * ca * ic, 1, dt, sn); Don(CIRIK, .6f * Harita.Yum(.45f, .9f, gece) * (1 - .6f * dn) * ic, 1, dt, sn);
            Don(YAGMUR, Hava.yagis * (1 - Hava.karPay) * (G.icerde ? .35f : dur ? 0 : 1), 1, dt, sn); carT -= dt; if (carT <= 0) { carT = .3f; yakin = null; float en = 30 * 30; var l = Trafik.arabalar; for (int i = 0; i < l.Count; i++) { float x = l[i].x - o.x, z = l[i].z - o.z, d = x * x + z * z; if (d < en) { en = d; yakin = l[i]; } } }
            float av = 0, ah = 0; if (yakin != null) { float d = Harita.Hip(yakin.x - o.x, yakin.z - o.z); ah = Mathf.Min(1, Mathf.Abs(yakin.v) / 9); av = .95f * Mathf.Clamp01((30 - d) / 12) / (1 + d * d / 90) * (.35f + .65f * ah); ds[ARABA].transform.position = yakin.Yer; } Don(ARABA, av * ic, .62f + .42f * ah, dt, dur ? 9 : 4);
            if (ic < .5f || (kusT -= dt) > 0) return; float a = UnityEngine.Random.Range(0, 6.28f), uz = UnityEngine.Random.Range(8f, 20); var yer = o + new Vector3(Mathf.Sin(a) * uz, 5, Mathf.Cos(a) * uz); kusT = UnityEngine.Random.Range(1.4f, 6);
            if (G.basladi && G.k.saat > 5.5f && G.k.saat < 7.2f && horozGun != G.k.gun) { horozGun = G.k.gun; Cal("horoz", 1, yer); } else if (gece > .5f) { kusT += 5; if (UnityEngine.Random.value < .4f) Cal("hav", .7f, o + new Vector3(Mathf.Sin(a) * 24, 0, Mathf.Cos(a) * 24)); } else if (dn > .3f && UnityEngine.Random.value < dn * .7f) { kusT += 3; Cal("marti", 1, yer); } else Cal("serce", UnityEngine.Random.Range(.6f, 1), yer);
        }

        // ---- Konuşma mırıltısı
        static readonly Dictionary<string, Vector3> SESI = new Dictionary<string, Vector3> {   // ağız (0 kalın, 8 ince), perde, hece süresi
            { "kadir", new Vector3(0, .8f, .135f) }, { "fikret", new Vector3(0, 1.17f, .092f) }, { "nuri", new Vector3(0, 1.06f, .112f) }, { "cemal", new Vector3(0, .92f, .125f) }, { "sevim", new Vector3(8, .9f, .1f) }, { "defne", new Vector3(8, 1.07f, .112f) }, { "selami", new Vector3(0, 1.22f, .1f) }, { "ramazan", new Vector3(0, .87f, .108f) }, { "naim", new Vector3(0, 1.01f, .09f) },
            { "dursun", new Vector3(0, 1.12f, .138f) }, { "hayri", new Vector3(0, .77f, .13f) }, { "ekrem", new Vector3(0, .9f, .1f) }, { "saban", new Vector3(0, .96f, .12f) }, { "tarik", new Vector3(0, .83f, .148f) }, { "riza", new Vector3(0, 1.13f, .087f) }, { "midye", new Vector3(0, .85f, .142f) } };
        static readonly AudioSource[] mir = new AudioSource[2]; static float mirS, mirT, mirUz; static int mirN, mirSon, mirKel; static Vector3 mirK;
        /// Konuşurken çıkan komik mırıltı (sözcük değil). tohum: kişiye özgü ses rengi, sn: süre (0 = sus).
        public static void Mirilti(int tohum, float sn)
        {
            if (sn <= 0 || kok == null) { mirS = 0; return; } bool bulundu = false; foreach (var k in Kisiler.hepsi.Values) if ((k.tohum == tohum || k.id.Length * 7 + k.id[0] == tohum) && SESI.TryGetValue(k.id, out mirK)) { bulundu = true; break; }
            if (!bulundu) { uint h = (uint)tohum * 2654435761u; h ^= h >> 15; mirK = new Vector3((h & 1) * 8, .84f + (h >> 4 & 15) * .026f, .09f + (h >> 9 & 15) * .0035f); } mirS = mirUz = sn; mirT = 0; mirKel = 3;
        }
        static void MiriltiAdim(float dt, bool dur)
        {
            if (mirS <= 0 || dur) return; mirS -= dt; mirT -= dt; if (mirT > 0 || sesK <= 0) return; int i; do i = UnityEngine.Random.Range(0, 8); while (i == mirSon); mirSon = i; var q = tarif["hece"]; int n = (int)mirK.x + i; if (q.k[n] == null) Yap(q, n); if (q.k[n] == null) return;
            float g = mirS / mirUz; bool vurgu = mirKel == 1; var s = mir[mirN ^= 1]; s.clip = q.k[n]; s.pitch = mirK.y * (.93f + .13f * g) * (vurgu ? 1.09f : 1) * UnityEngine.Random.Range(.95f, 1.05f); s.volume = q.duzey * sesK * (vurgu ? 1 : .8f); s.Play();
            mirT = mirK.z * UnityEngine.Random.Range(.85f, 1.2f); if (--mirKel <= 0) { mirKel = UnityEngine.Random.Range(2, 6); mirT += mirK.z * .75f; }
        }

        // ---- Tarifler
        static void E(string ad, int cesit, float sn, float duzey, Action<Tuval, int> ciz, float oyna = .03f, float ara = .05f, int enCok = 2, float menzil = 1, int hiz = Tuval.SR, bool ezgi = false, int grup = 0) { var q = new Tarif { ad = ad, cesit = cesit, sn = sn, duzey = duzey, ciz = ciz, oyna = oyna, ara = ara, enCok = enCok, menzil = menzil, hiz = hiz, ezgi = ezgi, grup = grup, k = new AudioClip[cesit], kullan = grup == 0 ? 0 : -600 }; tarif[ad] = q; sira.Add(q); }
        static readonly float[] IYI = { 294, 370, 440, 587, 294, 392, 494, 587 }, KOTU = { 392, 349, 294, 440, 415, 330 }; static readonly float[] BORU = { 440, 554, 494, 587, 554, 440, 370 };
        // Halay: 128 vuruş, dört ölçülük kendi ezgimiz; davul kasnağı ve zurna sesi kodla
        static void Dum(Tuval t, float z, float g) { t.T(z, .2f, 118, 52, g, .002f, .35f); t.H(z, .04f, 480, 260, .8f, g * .5f, .001f); }
        static void Tek_(Tuval t, float z, float g) { t.H(z, .035f, 2900, 1900, .9f, g * .55f, .0006f); t.Tahta(z, 620, g * .22f); }
        static void HalayOlcu(Tuval t, int k)
        {
            float b = .46875f; Dum(t, 0, 1); Tek_(t, b * .5f, .6f); Tek_(t, b * .75f, .4f); Dum(t, b, .85f); Tek_(t, b * 1.5f, .6f); Dum(t, b * 2, .8f); Tek_(t, b * 2.5f, .5f); Dum(t, b * 3, 1.1f); Tek_(t, b * 3, .8f); if (k == 3) { Tek_(t, b * 3.25f, .5f); Tek_(t, b * 3.5f, .6f); Tek_(t, b * 3.75f, .7f); } else Tek_(t, b * 3.5f, .5f);
            int[][] n = { new[] { 0, 1, 4, 1, 5, 4, 1, -1 }, new[] { 4, 5, 7, 5, 4, 1, 4, -1 }, new[] { 8, 7, 5, 7, 5, 4, 5, -1 }, new[] { 5, 4, 1, 4, 1, -2, 0, -1 } };   // re üstünde hicaz (yarım ses)
            for (int i = 0; i < 8; i++) { int q = n[k][i]; if (q == -1) continue; float f = 587.33f * Mathf.Pow(2, q / 12f), z = i * b * .5f, u = i == 6 ? b * .95f : b * .46f; t.T(z, u, f * .985f, f, .3f, .012f, 2.2f); t.T(z, u, f * 2.01f, f * 2, .1f, .01f, 1.2f); if (i % 3 == 0) t.T(z, .05f, f * 1.12f, f, .16f, .004f, 1.6f); }
            t.Doyur(1.7f); t.Cil(55, 5200, 0, 0, .14f, .4f);
        }
        static void Tarifler()
        {
            // yirmi yenilik
            E("misket", 3, .22f, .5f, (t, v) => { float k = 1 + v * .09f; t.M(0, 2350 * k, .09f, .7f); t.M(0, 4980 * k, .05f, .35f); t.M(.0006f, 7300 * k, .03f, .15f); t.H(0, .008f, 6000, 4800, .9f, .3f, .0003f); }, .06f, .03f, 4, 1.4f);
            E("tasSu", 3, .4f, .55f, (t, v) => { float k = .9f + v * .12f; t.T(0, .12f, 420 * k, 1150 * k, .6f, .004f, .4f); t.H(0, .2f, 2100 * k, 900, .8f, .5f, .002f, .3f); t.T(.09f, .1f, 700 * k, 1500 * k, .25f, .01f, .3f); }, .06f, .05f, 4, 2);
            E("damla", 3, .3f, .5f, (t, v) => { float k = .9f + v * .14f; t.T(0, .09f, 620 * k, 1500 * k, .6f, .006f, .3f); t.T(.08f, .07f, 900 * k, 1900 * k, .3f, .006f, .3f); t.H(0, .06f, 2600, 1500, .9f, .2f, .001f); }, .06f, .05f, 3);
            E("fiskiye", 3, .5f, .42f, (t, v) => { t.H(0, .48f, 3300 + v * 200, 3000, .5f, .55f, .08f, .5f); t.H(0, .48f, 900, 800, .6f, .3f, .08f, .5f); for (int i = 0; i < 12; i++) t.M(t.R(.02f, .4f), t.R(900, 2400), .02f, .12f); }, .04f, .2f, 3);
            E("firca", 3, .2f, .45f, (t, v) => { float k = 1 + v * .1f; t.H(0, .09f, 1800 * k, 3400 * k, .8f, .7f, .02f); t.H(.07f, .1f, 3200 * k, 1700 * k, .8f, .45f, .02f); }, .06f, .05f, 3);
            E("teneke", 3, .5f, .6f, (t, v) => { t.oy = v * .03f; for (int i = 0; i < 4; i++) { float z = i * t.R(.03f, .06f), k = t.R(.85f, 1.2f), g = 1 - i * .2f; t.M(z, 1180 * k, .1f, .5f * g); t.M(z, 2740 * k, .07f, .4f * g); t.M(z, 4350 * k, .04f, .25f * g); t.H(z, .012f, 5200, 3800, .8f, .4f * g, .0004f); } }, .06f, .05f, 4, 1.6f);
            E("gong", 1, 1.9f, .6f, (t, v) => { t.M(0, 523, 1.5f, .7f); t.M(0, 1046, 1.1f, .45f); t.M(0, 1420, .8f, .35f); t.M(0, 2210, .5f, .25f); t.M(0, 3180, .3f, .15f); t.H(0, .02f, 4200, 2600, .8f, .5f, .0004f); }, .01f, .15f, 2, 2.2f);
            E("karpuzTok", 2, .3f, .75f, (t, v) => { float k = 1 + v * .05f; t.T(0, .15f, 168 * k, 108 * k, 1, .0015f, .4f); t.M(0, 236 * k, .12f, .5f); t.H(0, .02f, 700, 380, .8f, .4f, .0006f); t.Doyur(1.4f); }, .02f, .06f, 2);
            E("karpuzTin", 2, .3f, .55f, (t, v) => { float k = 1 + v * .05f; t.M(0, 620 * k, .15f, .9f); t.M(0, 1240 * k, .08f, .4f); t.H(0, .012f, 1900, 1200, .8f, .3f, .0005f); }, .02f, .06f, 2);
            E("karpuzPuf", 2, .3f, .6f, (t, v) => { t.H(0, .12f, 300 - v * 30, 170, .6f, 1, .004f, .3f); t.T(0, .1f, 96, 70, .5f, .004f, .4f); }, .02f, .06f, 2);
            E("sprey", 2, 1.6f, .4f, (t, v) => { t.M(0, 1900, .03f, .3f); t.M(.07f, 2050, .03f, .35f); t.M(.14f, 1850, .03f, .3f); t.H(.24f, .5f, 5200, 4700, .5f, .6f, .02f, .8f); t.H(.8f, .7f, 5000, 5400, .5f, .6f, .02f, .8f); }, .04f, .3f, 1);
            E("deklansor", 1, .28f, .5f, (t, v) => { t.Tek(0, .8f, 1.5f); t.H(.01f, .05f, 3600, 2400, .9f, .3f, .001f); t.Tek(.09f, .6f, 1.1f); t.H(.1f, .06f, 2200, 3400, .9f, .2f, .002f); }, .01f, .1f, 1);
            E("hata", 1, .35f, .35f, (t, v) => { t.Klar(0, .12f, 233, .8f, 0, 0); t.Klar(.15f, .17f, 196, .8f, 0, 0); t.Cil(90, 3000); }, 0, .2f, 1);
            E("mirla", 1, 1.4f, .3f, (t, v) => { for (int i = 0; i < 36; i++) { float z = i * .037f, g = .5f + .5f * Mathf.Sin(i * Mathf.PI / 36); t.H(z, .036f, 260, 190, 1.2f, .7f * g, .006f); t.T(z, .034f, 68, 58, .5f * g, .005f, .8f); } t.Cil(40, 1800); }, .03f, 1, 1);
            E("zafer", 1, 1.6f, .5f, (t, v) => { float[] n = { 440, 554, 659, 880, 659, 880 }, z = { 0, .14f, .28f, .42f, .66f, .8f }; for (int i = 0; i < 6; i++) t.Klar(z[i], i == 5 ? .7f : .16f, n[i], .85f, 0, i == 5 ? 1 : 0); Dum(t, 0, .8f); Dum(t, .42f, .8f); Dum(t, .8f, 1); t.Doyur(1.5f); t.Cil(70, 5200, 0, 0, .12f, .4f); }, 0, .5f, 1, 1.5f);
            E("yumruk", 3, .26f, .7f, (t, v) => { float k = .9f + v * .1f; t.T(0, .12f, 140 * k, 62, 1, .001f, .4f); t.H(0, .06f, 1300 * k, 500, .8f, .8f, .0006f); t.El(.002f, .5f); t.Doyur(1.6f); }, .05f, .05f, 3, 1.3f);
            // arayüz ve ödül
            E("tik", 3, .1f, .27f, (t, v) => { float k = 1 + v * .07f; t.M(0, 1120 * k, .055f, .55f); t.M(0, 2710 * k, .03f, .3f); t.M(.0005f, 640 * k, .05f, .35f); t.H(0, .01f, 3600, 2400, .8f, .25f, .0004f); }, .03f, .03f, 3);
            E("sec", 2, .5f, .261f, (t, v) => { float k = v == 0 ? 1 : 1.122f; t.Tahta(0, 587 * k, .7f); t.Tahta(.07f, 880 * k, 1); t.Cil(60, 0, 0, 0, .1f, .4f); }, .005f);
            E("geri", 1, .5f, .248f, (t, v) => { t.Tahta(0, 523, .8f); t.Tahta(.075f, 392, .9f); t.Cil(60, 0, 0, 0, .1f, .4f); }, .01f);
            E("para", 3, .5f, .375f, (t, v) => { float z = 0; for (int i = 0; i < 3; i++) { t.Madeni(z, t.R(.9f, 1.08f) + i * .05f, 1 - i * .2f); z += t.R(.055f, .085f); } t.Can(.17f, v == 1 ? 1865 : 1760, .4f, .3f); t.Cil(200, 0, 0, 0, .06f, .3f); }, .03f, .06f, 2, 1, 32000);
            E("gider", 2, .55f, .363f, (t, v) => { t.H(0, .1f, 2600, 1500, .8f, .3f, .025f); t.H(.07f, .09f, 3300, 1900, .8f, .24f, .02f); t.Madeni(.13f, .72f + v * .06f, .3f); t.Tahta(.14f, 494, .55f); t.Tahta(.23f, v == 0 ? 370 : 392, .65f); t.Cil(70, 0, 0, 0, .08f, .35f); }, .01f, .06f);
            E("zil", 1, .8f, .281f, (t, v) => { t.Can(0, 1175, .55f, .5f); t.Can(.1f, 1568, .75f, .65f); t.Cil(200, 0, 0, 0, .1f, .5f); }, .004f, .25f, 1);
            E("mesaj", 1, .5f, .275f, (t, v) => { t.T(0, .07f, 330, 900, .6f, .005f, .15f); t.Can(.06f, 1397, .5f, .4f); t.Cil(120, 0, 0, 0, .08f, .35f); }, .01f, .2f, 1);
            E("iyi", 2, 1f, .646f, (t, v) => { for (int i = 0; i < 4; i++) t.Tel(i * .075f, IYI[v * 4 + i], .75f, .8f, .65f); t.Dum(0, .4f); t.Tek(.225f, .35f); t.Def(.225f, .7f); t.Cil(90, 0, 2200, 2, .1f, .5f); }, 0, .15f, 1, 1, Tuval.SR, true);
            E("kotu", 2, 1.2f, .387f, (t, v) => { t.Klar(0, .2f, KOTU[v * 3], .85f, 0, 0, -1); t.Klar(.24f, .2f, KOTU[v * 3 + 1], .85f, 0, 0, -1); t.Klar(.48f, .5f, KOTU[v * 3 + 2], 1, 0, 1.7f, -4); t.Dum(.48f, .5f); t.Cil(80, 6500, 1200, 3, .1f, .5f); }, 0, .2f, 1, 1, Tuval.SR, true);
            // beden
            E("adim", 4, .16f, .259f, (t, v) => { float k = .88f + v * .08f; t.T(0, .07f, 150 * k, 82, .5f, .002f, .4f); t.H(.0005f, .05f, 760 * k, 430, .8f, .75f, .0015f); t.H(.002f, .028f, 1700 * k, 1100, 1, .3f, .001f); t.H(.02f, .06f, 2600 * k, 1800, .9f, .15f, .012f); }, .07f, .09f, 3);
            E("sicra", 2, .26f, .321f, (t, v) => { t.H(0, .22f, 420, v == 0 ? 1500 : 1250, 1.1f, .4f, .06f); t.T(0, .16f, 205, 350, .35f, .012f, .25f); }, .04f, .15f);
            E("kapi", 2, .75f, .95f, (t, v) => { t.M(0, 1900, .03f, .4f); t.M(.02f, 2600, .025f, .3f); if (v == 0) for (int i = 0; i < 16; i++) { float z = .07f + i * .017f; t.M(z, 430 + i * 14, .03f, .16f); t.M(z, 1240 + i * 30, .02f, .08f); } t.T(.4f, .15f, 140, 70, .7f, .002f, .5f); t.H(.4f, .07f, 620, 320, .8f, .9f, .001f); t.M(.4f, 290, .11f, .55f); t.M(.4f, 540, .08f, .45f); t.M(.405f, 870, .05f, .25f); t.Cil(50, 0, 0, 0, .12f, .45f); }, .04f, .15f);
            E("tokat", 3, .42f, .943f, (t, v) => { float k = .88f + v * .12f; t.H(0, .03f, 2300 * k, 1500, .6f, 1, .0006f); t.H(.0005f, .1f, 1250 * k, 800, .9f, .7f, .0008f); t.T(0, .1f, 260, 105, .6f, .001f, .3f); t.H(.085f, .07f, 1300 * k, 900, .9f, .2f, .002f); t.H(.17f, .07f, 1000 * k, 700, .9f, .09f, .003f); t.Cil(70, 9000, 0, 0, .08f, .3f); }, .06f, .07f, 3, 1.3f);
            E("iska", 2, .3f, .438f, (t, v) => { float k = 1 - v * .18f; t.H(0, .15f, 480 * k, 1900 * k, 1.6f, .5f, .08f); t.H(.1f, .15f, 1900 * k, 650 * k, 1.6f, .4f, .03f); }, .06f, .1f);
            E("carp", 3, .55f, .714f, (t, v) => { float k = .9f + v * .11f; t.T(0, .19f, 165, 58, .9f, .0015f, .5f); t.H(0, .13f, 900 * k, 400, .7f, .75f, .0008f); t.M(0, 410 * k, .24f, .35f); t.M(0, 930 * k, .19f, .28f); t.M(0, 1730 * k, .12f, .18f); t.M(0, 2620 * k, .08f, .1f); for (int i = 0; i < 4; i++) { float z = .1f + i * .07f + t.R(0, .03f); t.H(z, .03f, t.R(1300, 2600), 1100, 1, .22f - i * .04f); t.M(z, t.R(900, 2100), .06f, .12f - i * .02f); } t.Cil(45, 0, 0, 0, .07f, .4f); }, .06f, .12f, 2, 1.3f);
            E("dustu", 2, 1.25f, .95f, (t, v) => { t.H(0, .2f, 330, 140, .7f, .5f, .002f, 0, 1); t.T(0, .3f, 135, 45, 1, .002f, .45f); for (int i = 0; i < 6; i++) { float z = .08f + i * .075f + t.R(0, .03f); t.M(z, t.R(700, 1100), .09f, .26f); t.M(z, t.R(1700, 2700), .06f, .18f); t.H(z, .035f, t.R(1500, 3000), 1200, 1, .28f); } float y = .45f, d = .1f, g = 1; for (int i = 0; i < 14; i++) { t.M(y, 540 + v * 60, .12f, .3f * g); t.M(y, 1190 + v * 90, .09f, .22f * g); t.M(y, 1840, .06f, .12f * g); y += d; d *= .87f; g *= .9f; } t.Cil(42, 0, 0, 0, .08f, .4f); }, .03f, .3f, 1);
            // araç
            E("korna", 2, .42f, .457f, (t, v) => { if (v == 0) { t.Kor(0, .3f, 392, .5f); t.Kor(0, .3f, 494, .45f); } else { for (int i = 0; i < 2; i++) { t.Kor(i * .16f, .11f, 415, .5f); t.Kor(i * .16f, .11f, 523, .45f); } } t.Doyur(1.6f); t.Cil(260, 5200, 1500, 5, .07f, .4f); }, .015f, .12f, 1, 1.8f);
            E("korna1", 1, 1.35f, .454f, (t, v) => { for (int i = 0; i < 7; i++) { t.Kor(i * .125f, i == 6 ? .36f : .112f, BORU[i], .5f); t.Kor(i * .125f, i == 6 ? .36f : .112f, BORU[i] * 1.26f, .3f); } t.Doyur(1.6f); t.Cil(260, 5200, 1500, 4, .08f, .45f); }, 0, .5f, 1, 1.8f);
            E("dut", 2, .5f, .408f, (t, v) => { if (v == 0) { t.Kor(0, .34f, 349, .5f); t.Kor(0, .34f, 440, .45f); } else for (int i = 0; i < 2; i++) { t.Kor(i * .17f, .12f, 330, .5f); t.Kor(i * .17f, .12f, 415, .45f); } t.Doyur(1.8f); t.Cil(200, 4200, 1100, 4, .12f, .55f); }, .05f, .2f, 2, 1.8f);
            E("duduk", 2, .75f, .185f, (t, v) => { float z = 0; for (int i = 0; i < 2; i++) { float s = i == 0 ? .15f : v == 0 ? .42f : .26f; t.T(z, s, 2480, 2630, .5f, .02f, .12f, .8f); t.T(z, s, 2519, 2669, .45f, .02f, .12f, .8f); t.H(z, s, 2600, 2700, 2.5f, .18f, .015f, .8f); z += s + .05f; } t.Cil(600, 0, 0, 0, .1f, .6f); }, .02f, .4f, 1, 1.8f);
            E("motorAc", 2, .85f, .95f, (t, v) => { t.oy = v * .04f; for (int i = 0; i < 9; i++) { t.T(i * .045f, .05f, 185, 235, .4f, .006f, 1); t.H(i * .045f, .035f, 1500, 900, 1, .2f, .004f); } float z = .42f; for (int i = 0; i < 7; i++) { t.Darbe(z, 1.1f, .6f + i * .06f, 1.1f, .3f); z += .075f - i * .005f; } t.Doyur(1.7f); t.Cil(55, 4200); }, .03f, .5f, 1);
            E("motorKapa", 2, .8f, .862f, (t, v) => { t.oy = v * .04f; float z = 0; for (int i = 0; i < 5; i++) { t.Darbe(z, 1 - i * .05f, 1 - i * .15f, 1.3f, .24f); z += .085f + i * .035f; } t.H(.52f, .16f, 700, 300, .8f, .14f, .03f); t.Doyur(1.5f); t.Cil(50, 3200); }, .03f, .5f, 1);
            // cam, mutfak
            E("cam", 2, .65f, .639f, (t, v) => { t.H(0, .06f, 5200, 3800, .6f, .7f, .0006f); t.M(0, 1750, .1f, .4f); for (int i = 0; i < 18; i++) { float x = i / 18f; t.M(.4f * x * x, t.R(2300, 9000), t.R(.06f, .26f), t.R(.15f, .45f) * (1 - x * .55f)); } t.Cil(300, 0, 0, 0, .05f, .3f); }, .05f, .1f, 2, 1, 32000);
            E("sik", 2, .4f, .268f, (t, v) => { float k = v == 0 ? 1 : 1.06f; t.Bardak(0, 2093 * k, .7f); t.M(.05f, 3136 * k, .28f, .5f); t.M(.05f, 4186 * k, .2f, .25f); }, .02f, .06f, 2, 1, 32000);
            E("tingir", 3, .22f, .213f, (t, v) => { int n = v == 1 ? 2 : 3; float z = 0; for (int i = 0; i < n; i++) { t.Bardak(z, t.R(2050, 2850), 1 - i * .22f); z += t.R(.03f, .055f); } }, .05f, .1f, 3, 1, 32000);
            E("tepsi", 2, .8f, .472f, (t, v) => { t.M(0, 640, .34f, .4f); t.M(0, 1490, .24f, .3f); t.M(0, 2420, .15f, .18f); for (int i = 0; i < 8; i++) t.Bardak(i * .062f + t.R(0, .04f), t.R(2000, 3000), t.R(.35f, .8f) * (1 - i * .08f)); t.Cil(180, 0, 0, 0, .05f, .3f); }, .04f, .15f, 2, 1, Tuval.SR);
            E("su", 2, 1f, .404f, (t, v) => { for (int i = 0; i < 8; i++) { float f = t.R(330, 620); t.T(i * .1f + t.R(0, .03f), .08f, f, f * t.R(1.5f, 1.9f), .6f, .012f, .1f); } t.H(0, .85f, 1500, 1200, .7f, .1f, .1f, .7f); t.Cil(120, 5000); }, .05f, .2f, 1);
            E("ye", 2, .85f, .604f, (t, v) => { for (int i = 0; i < 4; i++) { float z = i * .19f; for (int q = 0; q < 6; q++) t.H(z + t.R(0, .06f), .01f, t.R(1500, 3800), 1400, 1.1f, t.R(.25f, .7f), .0008f); t.H(z, .08f, 700, 450, 1, .4f, .006f); } t.Cil(110, 6500); }, .06f, .2f, 1);
            // mırıltı heceleri: 0–7 kalın, 8–15 ince ağız
            E("hece", 16, .19f, .305f, (t, v) => { bool ince = v >= 8; float f = ince ? 212 : 122, b = ince ? .85f : 1; int q = v % 8; int[] u0 = { 6, 6, 2, 3, 6, 4, 5, 6 }, u1 = { 0, 1, 0, 5, 4, 0, 2, 3 }; if (q % 3 == 0) t.H(0, .012f, 900, 700, .8f, .22f, .001f); else if (q % 3 == 1) t.H(0, .03f, ince ? 4200 : 3400, 3000, 1, .08f, .008f); t.Agiz(.006f, q % 2 == 0 ? .165f : .14f, f, f * 1.07f, f * .92f, u0[q], u1[q], 1, b, .035f, .018f, .5f, .006f); t.Cil(90, 5200); });

            // ---- Seyrek çalınanlar (bellek elverdikçe önceden, yoksa ilk çağrıda)
            E("serce", 4, .68f, .095f, (t, v) => { float z = 0; for (int i = 0; i < 2 + v % 3; i++) { float f = t.R(2900, 3600), s = t.R(.05f, .08f); t.T(z, s, f, f * t.R(1.2f, 1.42f), .8f, .008f, .08f, .3f); z += s + t.R(.03f, .07f); } if (v > 1) t.T(z, .09f, 4600, 3300, .6f, .01f, .08f, .3f); t.Cil(900, 0, 0, 0, .12f, .6f); }, .08f, .2f, 2, 1.4f, Tuval.SR, false, 1);
            E("marti", 2, 1.15f, .23f, (t, v) => { float z = 0; for (int i = 0; i < (v == 0 ? 3 : 2); i++) { float s = v == 1 && i == 0 ? .5f : .24f, k = 1 - i * .06f; t.Agiz(z, s, 760 * k, 1180 * k, 860 * k, 3, 0, 1 - i * .2f, .55f, .1f, .03f, .5f, .02f); z += s + .06f; } t.Cil(420, 7000, 0, 0, .16f, .9f); }, .06f, .5f, 2, 1.8f, Tuval.SR, false, 1);
            E("hav", 2, .5f, .274f, (t, v) => { for (int i = 0; i < 2 - v; i++) { t.Agiz(i * .23f, .15f, 250, 345, 165, 0, 4, 1, .8f, .3f, .008f, .4f); t.H(i * .23f, .05f, 900, 600, .8f, .3f, .003f); } t.Cil(140, 4000, 0, 0, .2f, .8f); }, .06f, .3f, 2, 1.8f, Tuval.SR, false, 1);
            E("horoz", 1, 1.7f, .321f, (t, v) => { t.Agiz(0, .17f, 500, 590, 570, 6, 5, .8f, .62f, .05f, .02f, .6f); t.Agiz(.2f, .15f, 590, 680, 640, 5, 5, .85f, .62f, .05f, .02f, .6f); t.Agiz(.38f, .95f, 640, 890, 430, 5, 6, 1, .62f, .05f, .03f, .6f, .02f); t.Cil(320, 6000, 0, 0, .16f, .9f); }, .03f, 5, 1, 2, Tuval.SR, false, 1);
            E("miyav", 3, .75f, .336f, (t, v) => { float k = v == 0 ? 1 : v == 1 ? 1.16f : .9f, u = v == 2 ? 1.4f : 1; t.Agiz(0, .27f * u, 470 * k, 620 * k, 760 * k, 3, 0, 1, .54f, .05f, .05f, .8f, .015f); t.Agiz(.23f * u, .28f * u, 750 * k, 650 * k, 430 * k, 0, 6, 1, .54f, .05f, .04f, .45f, .015f); t.Cil(260, 7000, 0, 0, .06f, .4f); }, .05f, .3f, 1, 1.2f, Tuval.SR, false, 1);
            E("mir", 2, 1.4f, .61f, (t, v) => { for (int i = 0; i < 33; i++) { float z = i * .041f, g = .35f + .65f * Mathf.Abs(Mathf.Sin(i * Mathf.PI / 16.5f)); t.T(z, .036f, 96 - v * 9, 66, .4f * g, .005f, 1); t.H(z, .034f, 420, 280, .9f, .5f * g, .006f, 0, 1); t.H(z + .004f, .03f, 760, 520, 1.2f, .4f * g, .006f); } t.Cil(55, 2600); }, .03f, 1.2f, 1, 1, Tuval.SR, false, 1);
            E("kanat", 2, .6f, .521f, (t, v) => { float z = 0; for (int i = 0; i < 9; i++) { t.H(z, .05f, 750, 420, .8f, .5f, .01f); t.H(z + .008f, .035f, 2600, 1900, .9f, .13f, .008f); z += .068f - i * .003f; } t.Cil(140, 5500); }, .06f, .15f, 2, 1, Tuval.SR, false, 1);
            E("unvan", 1, 2.1f, .468f, (t, v) => { t.Klar(0, .2f, 587, .9f, 0, 0); t.Klar(.21f, .1f, 440, .8f, 0, 0); t.Klar(.315f, .1f, 587, .85f, 440, 0); t.Klar(.42f, .2f, 740, .95f, 587); t.Klar(.63f, .1f, 659, .85f, 740, 0); t.Klar(.735f, .1f, 740, .9f, 659, 0); t.Klar(.84f, .78f, 880, 1, 740, 1.3f); for (int q = 0; q < 3; q++) { float z = q * .42f; t.Dum(z, .7f); for (int i = 0; i < 4; i++) t.Tel(z + i * .012f, i == 0 ? 147 : i == 1 ? 220 : i == 2 ? 294 : 370, q == 2 ? 1 : .4f, .4f, .6f, 1); } t.Tek(.21f, .5f); t.Tek(.315f, .45f); t.Tek(.63f, .5f); t.Tek(.735f, .5f); for (int i = 0; i < 9; i++) t.Tek(.95f + i * .052f, .22f + .04f * i); t.Dum(1.42f, .9f); t.El(.84f, .5f); t.El(1.05f, .4f); t.El(1.26f, .4f); t.El(1.42f, .75f); t.Def(.84f, 1.4f); t.Def(1.42f, 1.4f); t.Cil(60, 0, 0, 0, .12f, .7f); }, 0, 1.2f, 1, 1, Tuval.SR, true, 1);
            E("basla", 1, 1f, .95f, (t, v) => { for (int i = 0; i < 7; i++) t.Tek(i * .055f, .24f + i * .08f); t.Dum(.42f, 1); t.El(.42f, .7f); t.Tel(.42f, 294, .55f, .5f); t.Tel(.43f, 440, .55f, .4f); t.Def(.42f, 1); t.Cil(50, 0, 0, 0, .08f, .45f); }, 0, .3f, 1, 1, Tuval.SR, true, 1);
            E("geriSayim", 1, .4f, .438f, (t, v) => { t.Tahta(0, 660, 1); t.M(0, 1320, .2f, .3f); t.Tek(0, .5f); t.Cil(80, 0, 0, 0, .07f, .35f); }, 0, .2f, 1, 1, Tuval.SR, false, 1);
            E("start", 1, .85f, .511f, (t, v) => { t.Kor(0, .42f, 660, .4f); t.Kor(0, .42f, 990, .28f); t.Can(0, 1320, .5f, .6f); t.Dum(0, .9f); t.El(0, .5f); t.Cil(70, 6500, 1600, 2, .1f, .5f); }, 0, .5f, 1, 1, Tuval.SR, false, 1);
            E("yazik", 2, 1.7f, .359f, (t, v) => { t.Klar(0, .4f, v == 0 ? 440 : 466, .9f, 0, .7f, -2.2f); t.Klar(.48f, .85f, v == 0 ? 392 : 349, 1, 0, 1.5f, -5); t.Dum(.48f, .35f); t.Tel(.48f, v == 0 ? 147 : 175, .9f, .35f); t.Cil(80, 6000, 1100, 3, .14f, .7f); }, 0, .5f, 1, 1, Tuval.SR, true, 1);
            E("alkis", 2, 1.9f, .621f, (t, v) => { t.oy = v * .03f; for (int i = 0; i < 85; i++) { float z = t.R(0, 1.7f), g = Mathf.Min(1, z / .12f + .3f) * Mathf.Min(1, (1.8f - z) / .7f), f = t.R(950, 2300); t.H(z, .008f, f * 1.5f, f, .9f, .5f * g, .0005f); t.H(z + .002f, .035f, f, f * .8f, 1.3f, t.R(.3f, .9f) * g, .0008f); } t.Cil(250, 7500, 0, 0, .1f, .6f); }, .02f, .4f, 1, 1.3f, Tuval.SR, false, 1);
            E("tezahurat", 2, 1.9f, .5f, (t, v) => { t.oy = v * .02f; for (int i = 0; i < 15; i++) { float f = t.R(150, 400), z = t.R(0, .25f); t.Agiz(z, t.R(1, 1.45f), f * .85f, f * 1.18f, f * .8f, i % 4 == 0 ? 0 : 1, i % 3 == 0 ? 0 : 1, t.R(.5f, 1), f > 250 ? .84f : 1, .09f, .09f, .6f, .02f); } for (int i = 0; i < 24; i++) t.H(t.R(.1f, 1.6f), .035f, t.R(1000, 2200), 1000, 1.2f, t.R(.3f, .7f), .0008f); t.T(.5f, .5f, 1700, 2500, .4f, .03f, .1f, .6f); t.Cil(140, 7000, 0, 0, .12f, .7f); }, .02f, .8f, 1, 1.5f, Tuval.SR, false, 1);
            E("kalp", 1, 1.3f, .95f, (t, v) => { t.T(0, .13f, 98, 58, 1, .007f, 1); t.T(.17f, .15f, 90, 52, .85f, .007f, 1); t.H(0, .04f, 260, 160, .8f, .2f, .004f, 0, 1); t.Tahta(.24f, 784, .3f); t.Tahta(.35f, 988, .3f); t.Tahta(.46f, 1319, .34f); t.Cil(40, 6000, 0, 0, .16f, .8f); }, 0, .4f, 1, 1, Tuval.SR, false, 1);
            E("tabanca", 3, .6f, .9f, (t, v) => { float k = .94f + v * .06f; t.H(0, .018f, 5200 * k, 2600, .6f, 1.2f, .0003f); t.H(0, .15f, 1500 * k, 380, .6f, 1, .0006f); t.T(0, .12f, 215 * k, 62, 1, .001f, .4f); t.M(.06f, 2900, .05f, .12f); t.Doyur(2.3f); t.Cil(50, 0, 0, 0, .24f, .5f); }, .03f, .05f, 3, 2.6f);
            E("pompali", 2, 1.15f, .97f, (t, v) => { t.H(0, .03f, 4200, 1800, .6f, 1.2f, .0003f); t.H(0, .34f, 950, 210, .6f, 1.25f, .0008f); t.T(0, .24f, 150, 40, 1.2f, .001f, .45f); foreach (float z in new[] { .46f, .6f }) { t.Tek(z, .34f, z > .5f ? 1.15f : .9f); t.H(z, .05f, 2200, 1500, 1, .12f); } t.Doyur(2.5f); t.Cil(38, 0, 0, 0, .28f, .7f); }, .02f, .1f, 2, 3);
            E("taramali", 3, .34f, .84f, (t, v) => { float k = .93f + v * .07f; t.H(0, .014f, 4800 * k, 2600, .6f, 1.1f, .0003f); t.H(0, .1f, 1300 * k, 420, .7f, .9f, .0005f); t.T(0, .08f, 190 * k, 70, .95f, .001f, .4f); t.M(.03f, 1850, .03f, .14f); t.Doyur(2.2f); t.Cil(60, 0, 0, 0, .16f, .3f); }, .03f, .04f, 4, 2.6f);
            E("durbunlu", 2, 1.5f, .97f, (t, v) => { t.H(0, .02f, 6200, 3200, .6f, 1.4f, .0002f); t.H(0, .3f, 1250, 260, .5f, 1.15f, .0005f); t.T(0, .2f, 180, 44, 1.1f, .001f, .4f); t.H(.09f, .7f, 700, 240, .5f, .22f, .05f); foreach (float z in new[] { .72f, .9f }) t.Tek(z, .3f, 1.2f); t.Doyur(2.4f); t.Cil(42, 0, 0, 0, .34f, 1); }, .02f, .2f, 2, 3.4f);
            E("roket", 2, 1.1f, .92f, (t, v) => { t.H(0, .06f, 900, 500, .6f, 1, .001f); t.H(.02f, .85f, 1500, 420, .7f, .85f, .02f, .25f); t.T(0, .2f, 120, 50, .9f, .002f, .4f); t.Doyur(1.9f); t.Cil(45, 0, 0, 0, .2f, .6f); }, .03f, .2f, 2, 3);
            E("patlama", 2, 2.2f, .98f, (t, v) => { t.H(0, .05f, 3200, 900, .6f, 1.3f, .0004f); t.H(0, 1.1f, 620, 70, .5f, 1.5f, .001f, .06f); t.T(0, .7f, 105, 26, 1.5f, .001f, .4f); for (int i = 0; i < 12; i++) t.H(t.R(.18f, 1.4f), .05f, t.R(700, 2200), 500, 1, t.R(.08f, .24f), .0006f); t.Doyur(2.7f); t.Cil(26, 0, 0, 0, .34f, 1.3f); }, .03f, .1f, 3, 5);
            E("silahCek", 2, .3f, .5f, (t, v) => { t.Tek(0, .5f, 1 + v * .1f); t.Tek(.11f, .7f, 1.3f); t.H(.03f, .08f, 2600, 1800, 1, .12f); }, .03f, .08f, 2);
            E("silahDoldur", 2, 1.1f, .5f, (t, v) => { t.Tek(.02f, .5f, .8f); t.H(.05f, .16f, 1500, 2300, 1.2f, .16f, .02f); t.Tek(.46f, .7f, .95f); t.Tek(.74f, .5f, 1.2f); t.Tek(.88f, .75f, 1.4f); }, .02f, .2f, 1);
            E("silahBos", 1, .12f, .42f, (t, v) => { t.Tek(0, .8f, 1.7f); }, .03f, .08f, 1);
            E("sac", 3, .4f, .55f, (t, v) => { float k = .85f + v * .15f; t.M(0, 1240 * k, .14f, .5f); t.M(0, 2310 * k, .1f, .4f); t.M(0, 3920 * k, .07f, .3f); t.H(0, .01f, 5200, 4200, .8f, .4f, .0003f); t.T(.01f, .22f, 3400 * k, 1500, .12f, .002f, .5f); }, .04f, .05f, 3, 1.4f);
            E("tuy", 2, .32f, .4f, (t, v) => { t.H(0, .1f, 900, 420, .8f, .7f, .001f); t.H(.03f, .22f, 2600, 1500, .7f, .18f, .03f); }, .06f, .06f, 3);
            E("tahta", 3, .32f, .62f, (t, v) => { t.Tahta(0, 330 + v * 50, .8f); t.H(0, .03f, 1700, 900, .9f, .6f, .0004f); }, .04f, .04f, 3, 1.8f);
            E("tahtaKalk", 2, .28f, .3f, (t, v) => { t.H(0, .1f, 700, 1300, 1, .3f, .02f); t.Tahta(.1f, 250 + v * 30, .5f); }, .04f, .05f, 2, 1.6f);
            for (int hq = 0; hq < 4; hq++) { int hk = hq; E("halay" + hk, 1, 2.1f, .78f, (t, v) => HalayOlcu(t, hk), 0, .5f, 2); }
            E("inilti", 2, .7f, .24f, (t, v) => { t.Agiz(0, .3f, 620, 880, 700, 3, 5, .8f, .62f, .12f, .05f, .6f, .02f); t.Agiz(.32f, .28f, 700, v == 0 ? 940 : 800, 560, 3, 5, .7f, .62f, .12f, .05f, .5f, .02f); t.Cil(260, 6500, 0, 0, .06f, .4f); }, .05f, .4f, 1, 1, Tuval.SR, false, 1);
            E("gidak", 4, .34f, .3f, (t, v) => { float k = .92f + v * .07f; for (int i = 0; i < (v < 2 ? 1 : 2); i++) t.Agiz(i * .13f, .1f, 420 * k, 760 * k, 520 * k, 0, 1, 1, .5f, .16f, .006f, .35f, .02f); if (v == 3) t.Agiz(.2f, .13f, 600, 1050, 820, 0, 1, 1, .5f, .16f, .01f, .5f, .02f); t.Cil(320, 6500, 0, 0, .05f, .3f); }, .06f, .08f, 3, 1.2f, Tuval.SR, false, 1);
            E("makara", 2, .3f, .2f, (t, v) => { for (int i = 0; i < 7; i++) { float z = i * .04f + t.R(0, .004f); t.M(z, 2300 + v * 160, .018f, .4f); t.H(z, .008f, 4200, 3000, 1, .3f, .0004f); } }, .05f, .22f, 1);
            E("cizirti", 2, .55f, .2f, (t, v) => { t.H(0, .5f, 1800, 3600, .5f, .6f, .02f, .6f); for (int i = 0; i < 6; i++) t.T(t.R(0, .4f), .05f, t.R(700, 2200), t.R(700, 2200), .2f, .005f, .1f); t.Cil(500, 6000); }, .05f, .3f, 1);
            E("ihh", 3, .42f, .32f, (t, v) => { float k = .85f + v * .12f; t.Agiz(0, .34f, 120 * k, 165 * k, 128 * k, 2, 2, 1, 1.05f, .22f, .02f, .55f, .05f); t.Cil(90, 5000, 0, 0, .07f, .3f); }, .05f, .5f, 2, 1, Tuval.SR, false, 1);
            E("davulYalniz", 2, 2, .6f, (t, v) => { float b = .46875f; Dum(t, 0, 1); Tek_(t, b * .5f, .5f); Dum(t, b, .8f); Tek_(t, b * 1.5f, .45f); Tek_(t, b * 2, .6f); Dum(t, b * 2.5f, .7f); Tek_(t, b * 3, .7f); if (v > .5f) Tek_(t, b * 3.5f, .5f); }, .02f, .5f, 1, 1.4f);
            E("kahkaha", 2, 1.3f, .4f, (t, v) => { float k = .92f + v * .2f; for (int i = 0; i < 6; i++) t.Agiz(i * .19f, .15f, (185 - i * 11) * k, (150 - i * 9) * k, (120 - i * 6) * k, 1, 2, 1, .95f - i * .1f, .3f, .012f, .5f, .05f); t.Cil(100, 5200, 0, 0, .08f, .3f); }, .04f, .5f, 1, 1, Tuval.SR, false, 1);
            E("hey", 3, .5f, .7f, (t, v) => { for (int i = 0; i < 5; i++) { float f = t.R(190, 330); t.T(t.R(0, .025f), .26f, f, f * .82f, .32f, .012f, 1.4f); } t.H(0, .2f, 1100, 760, 1.2f, .5f, .02f); t.H(0, .07f, 2600, 2000, 1, .16f, .01f); t.Doyur(1.4f); t.Cil(150, 0, 0, 0, .16f, .3f); }, .05f, .1f, 2);
            E("konvoy", 3, 1.3f, .55f, (t, v) => { float f = new[] { 392f, 440, 349 }[Mathf.Clamp((int)v, 0, 2)]; float[] z = { 0, .2f, .4f, .52f, .64f }, u = { .13f, .13f, .08f, .08f, .3f }; for (int i = 0; i < 5; i++) { t.T(z[i], u[i], f, f, .5f, .008f, 1.8f); t.T(z[i], u[i], f * 1.26f, f * 1.26f, .4f, .008f, 1.6f); } t.Doyur(1.6f); t.Cil(180, 4200); }, .02f, .2f, 3, 3);
            E("gemiRuzgar", 2, 1, .5f, (t, v) => { t.H(0, .9f, 320, 900, .8f, .7f, .35f); t.H(.2f, .6f, 900, 400, 1, .3f, .2f); }, .05f, .4f, 2);
            E("ciglik", 2, 1.3f, .42f, (t, v) => { for (int i = 0; i < 6; i++) { float f = t.R(520, 880), z = t.R(0, .2f); t.T(z, .35f, f * .8f, f * 1.25f, .2f, .06f, .7f); t.T(z + .32f, .5f, f * 1.25f, f * .85f, .2f, .02f, .7f); } t.H(0, .9f, 1900, 1500, 1.6f, .12f, .15f); t.Cil(260, 0, 0, 0, .3f, .6f); }, .05f, .6f, 1);
            E("topVur", 3, .3f, .75f, (t, v) => { t.T(0, .14f, 175 + v * 12, 72, 1, .001f, .45f); t.H(0, .03f, 1100, 500, .8f, .6f, .0006f); t.M(0, 420, .05f, .22f); t.Doyur(1.5f); }, .04f, .06f, 3, 1.8f);
            E("topSek", 2, .22f, .5f, (t, v) => { t.T(0, .1f, 150, 84, .9f, .001f, .4f); t.H(0, .02f, 700, 400, .8f, .3f, .0006f); }, .05f, .06f, 3, 1.4f);
            E("topTel", 2, .7f, .5f, (t, v) => { for (int i = 0; i < 9; i++) t.M(t.R(0, .3f), t.R(1800, 4600), t.R(.05f, .16f), t.R(.08f, .2f)); t.H(0, .06f, 900, 600, .8f, .5f, .001f); t.T(0, .1f, 130, 70, .5f); }, .04f, .1f, 2, 1.6f);
            E("tamIsabet", 1, .9f, .6f, (t, v) => { t.Tahta(0, 380, .7f); t.Can(.02f, 1175, .7f, .7f); t.Can(.09f, 1568, .5f, .6f); }, 0, .06f, 2, 1.8f);
            E("siren", 2, 1.75f, .254f, (t, v) => { for (int i = 0; i < 3; i++) { t.Klar(i * .52f, .25f, 622, .9f, 0, 0); t.Klar(i * .52f + .26f, .25f, 466, .9f, 622, 0, v == 1 && i == 2 ? -4 : 0); } t.Doyur(1.8f); t.Cil(200, 5500, 1300, 4, .1f, .6f); }, .01f, 1.2f, 1, 2.4f, Tuval.SR, false, 1);
            E("kase", 2, .4f, .434f, (t, v) => { t.oy = v * .04f; t.M(0, 1240, .22f, .6f); t.M(0, 2810, .14f, .35f); t.M(0, 4520, .08f, .2f); t.T(0, .06f, 300, 180, .4f, .002f, .3f); t.M(.09f, 1250, .15f, .25f); }, .05f, .1f, 2, 1, Tuval.SR, false, 1);
            E("kumbara", 2, .75f, .507f, (t, v) => { t.oy = v * .04f; for (int i = 0; i < 6; i++) { float z = i * .085f + t.R(0, .025f); t.Madeni(z, t.R(.62f, .8f), .5f); t.M(z, 640, .09f, .4f); t.M(z, 1420, .05f, .2f); } t.Madeni(.56f, .8f, .8f); t.Cil(180, 7500); }, .03f, .2f, 1, 1, Tuval.SR, false, 1);
            E("saat", 2, .95f, .488f, (t, v) => { t.oy = v * .02f; for (int i = 0; i < 4; i++) { float k = i % 2 == 0 ? 1 : .76f; t.M(i * .24f, 1850 * k, .035f, .6f); t.M(i * .24f, 3300 * k, .02f, .3f); t.M(i * .24f, 760 * k, .05f, .35f); t.H(i * .24f, .006f, 4000, 3000, .8f, .2f, .0004f); } t.Cil(150, 0, 0, 0, .06f, .35f); }, .01f, .4f, 1, 1, Tuval.SR, false, 1);
            E("zincir", 2, .8f, .397f, (t, v) => { for (int i = 0; i < 13; i++) { float z = i * .048f + t.R(0, .03f), f = t.R(1700, 2600); t.M(z, f, .07f, t.R(.25f, .6f)); t.M(z, f * 1.83f, .05f, .25f); t.M(z, f * 2.9f, .03f, .14f); t.H(z, .008f, 4500, 3500, .8f, .15f, .0005f); } t.M(.62f, 520, .1f, .4f); t.Cil(200, 0, 0, 0, .05f, .3f); }, .05f, .15f, 2, 1.2f, Tuval.SR, false, 1);
            E("yutkun", 2, .3f, .551f, (t, v) => { float k = 1 + .14f * v; t.T(0, .09f, 390 * k, 165, .6f, .008f, .3f); t.T(.1f, .11f, 210 * k, 520 * k, .5f, .012f, .2f); t.H(.09f, .02f, 1200, 800, 1, .18f, .002f); t.Cil(80, 3500); }, .06f, .2f, 1, 1, Tuval.SR, false, 1);
            E("gurul", 2, .95f, .721f, (t, v) => { for (int i = 0; i < 10; i++) { float z = i * .078f + t.R(0, .03f), f = t.R(95, 160); t.T(z, .13f, f, t.R(80, 220), t.R(.4f, .9f), .02f, 1); t.T(z, .1f, f * 2.6f, f * 3.4f, .3f, .015f, .6f); } t.H(0, .8f, 380, 260, 1.2f, .25f, .1f, .6f); t.Cil(60, 1900); }, .06f, .5f, 1, 1, Tuval.SR, false, 1);
            E("esne", 2, 1.35f, .38f, (t, v) => { float k = v == 0 ? 1 : 1.28f; t.Agiz(0, 1.1f, 175 * k, 320 * k, 135 * k, 0, v == 0 ? 4 : 5, 1, v == 0 ? 1 : .88f, .1f, .2f, .5f, .02f); t.H(0, 1.2f, 1100, 600, .8f, .12f, .35f, .5f); t.Cil(100, 5000); }, .03f, .8f, 1, 1, Tuval.SR, false, 1);
            E("horla", 2, 1.7f, .401f, (t, v) => { t.oy = v * .04f; for (int i = 0; i < 27; i++) { float z = i * .034f, g = Mathf.Sin((i + 1) * Mathf.PI / 28); t.H(z, .036f, 430, 300, 1.6f, .5f * g, .004f); t.T(z, .034f, 104, 84, .5f * g, .004f, 1); } t.H(1, .6f, 1500, 900, 3, .22f, .15f, .3f); t.Cil(60, 3800); }, .03f, 1, 1, 1, Tuval.SR, false, 1);
            // usta işi
            E("tamir", 2, .85f, .865f, (t, v) => { t.oy = v * .04f; for (int i = 0; i < 6; i++) { t.M(i * .06f, 2450, .025f, .4f); t.M(i * .06f, 1300, .03f, .3f); t.H(i * .06f, .01f, 3500, 2500, .9f, .3f, .0005f); } for (int i = 0; i < 2; i++) { float z = .42f + i * .17f; t.M(z, 820, .2f, .5f); t.M(z, 1950, .16f, .42f); t.M(z, 3120, .1f, .25f); t.T(z, .07f, 190, 90, .6f, .001f, .3f); t.H(z, .012f, 2800, 2000, .8f, .5f, .0005f); } t.Cil(70, 0, 0, 0, .07f, .35f); }, .03f, .2f, 2, 1, Tuval.SR, false, 1);
            E("boya", 2, .98f, .24f, (t, v) => { t.oy = v * .05f; for (int i = 0; i < 3; i++) { t.M(i * .06f, 1650, .03f, .5f); t.M(i * .06f, 2900, .02f, .3f); } t.H(.2f, .72f, 5200, 4600, .6f, .5f, .03f, .85f); t.H(.2f, .72f, 1500, 1300, .8f, .12f, .03f, .85f); t.Cil(250); }, .03f, .2f, 1, 1, Tuval.SR, false, 1);
            E("kriko", 2, .85f, .358f, (t, v) => { t.oy = v * .05f; t.M(0, 520, .07f, .5f); t.M(0, 1270, .05f, .3f); t.H(.03f, .75f, 5400, 2500, .6f, .5f, .03f, .3f); t.T(.03f, .6f, 95, 70, .25f, .05f, .8f, .5f); t.Cil(60); }, .03f, .2f, 1, 1, Tuval.SR, false, 1);
            E("makas", 2, .85f, .507f, (t, v) => { t.oy = v * .04f; for (int i = 0; i < 5; i++) { float z = i * .165f; t.H(z, .035f, 4200, 6200, 1.2f, .35f, .012f); t.H(z + .05f, .018f, 6000, 5000, 1.3f, .6f, .0005f); t.M(z + .05f, 3400, .06f, .3f); t.M(z + .05f, 5200, .05f, .24f); } t.Cil(900); }, .04f, .3f, 1, 1, Tuval.SR, false, 1);
            E("ustura", 2, .68f, .299f, (t, v) => { t.oy = v * .05f; for (int i = 0; i < 3; i++) { t.H(i * .2f, .17f, i % 2 == 0 ? 2800 : 5600, i % 2 == 0 ? 6200 : 3000, 1.2f, .5f, .05f); t.M(i * .2f + .1f, 4700, .1f, .07f); } t.Cil(700); }, .04f, .3f, 1, 1, Tuval.SR, false, 1);
            E("kolonya", 2, .7f, .516f, (t, v) => { t.oy = v * .05f; t.T(0, .07f, 420, 720, .4f, .008f, .2f); t.T(.08f, .06f, 500, 860, .35f, .008f, .2f); t.H(.02f, .12f, 3800, 2600, .8f, .18f, .02f); t.El(.27f, .9f); t.El(.45f, .8f); t.Cil(120, 0, 0, 0, .07f, .35f); }, .03f, .3f, 1, 1, Tuval.SR, false, 1);
            E("kepenk", 2, 1.25f, .847f, (t, v) => { t.oy = v * .04f; for (int i = 0; i < 19; i++) { float z = i * .046f; t.M(z, t.R(560, 720), .06f, .3f); t.M(z, t.R(1300, 1700), .045f, .24f); t.H(z, .03f, 2300, 1500, .9f, .3f, .001f); } t.H(0, .9f, 240, 200, .9f, .3f, .1f, .7f); t.T(.9f, .18f, 140, 60, .9f, .001f, .5f); t.M(.9f, 460, .22f, .4f); t.M(.9f, 1130, .16f, .3f); t.H(.9f, .06f, 1200, 700, .8f, .5f, .0008f); t.Cil(50, 0, 0, 0, .1f, .5f); }, .03f, .4f, 1, 1.3f, Tuval.SR, false, 1);
        }

        // ---- Deneme komutları (oyuncuya görünmez)
        static string Yz(float x) => x.ToString("0.000", CultureInfo.InvariantCulture);
        static void Denemeler()
        {
            Test.Deger("sesad", () => tarif.Count); Test.Deger("sesklip", () => klipN); Test.Deger("sesmb", () => bellek / 1048576f); Test.Deger("sesms", () => uretMs); Test.Deger("sesadimms", () => enUzun); Test.Deger("seshazir", () => ilk ? 1 : 0); Test.Deger("sesanlik", () => anlik); Test.Deger("seshata", () => hata + SesMuzik.hata);
            Test.Deger("sesmuzik", () => SesMuzik.Calan); Test.Deger("sesistenen", () => SesMuzik.Aday); Test.Deger("sesmotor", () => mCalis ? 1 : 0); Test.Deger("sesortam", () => dv[DENIZ] + dv[RUZGAR] + dv[CARSI] + dv[CIRIK]); Test.Deger("sesdeniz", () => dv[DENIZ]); Test.Deger("sescirik", () => dv[CIRIK]); Test.Deger("sesmirilti", () => mirS > 0 ? 1 : 0);
            Test.Ekle("sesis", a => G.isAdi = a.Length > 1 ? a[1] : null); Test.Ekle("sesdur", a => G.duraklat += int.Parse(a[1])); Test.Ekle("sesmir", a => Mirilti(int.Parse(a[1]), Test.F(a[2]))); Test.Ekle("sesayar", a => { G.ayar.ses = Test.F(a[1]); G.ayar.muzik = Test.F(a[2]); Duzey(); }); Test.EkleSira("seshepsi", a => Hepsi());
            Test.Ekle("sescal", a => { Debug.Log("[ses] çal " + a[1] + " @" + Yz(KayitSn)); var c = Oyun.kam.transform; Cal(a[1], a.Length > 2 ? Test.F(a[2]) : 1, a.Length > 4 ? Oyuncu.Yer + c.right * Test.F(a[3]) + c.forward * Test.F(a[4]) : (Vector3?)null); });   // sescal ad güç [sağ ön]
#if !UNITY_WEBGL
            Test.EkleSira("sesdok", a => Dok(a[1])); Test.Ekle("seskayit", a => { if (a.Length > 1) Oyun.I.StartCoroutine(Kaydet(a[1])); else kayit = false; });
#endif
        }
        /// Her adı bir kez çalar ve gerçekten çaldığını denetler.
        static IEnumerator Hepsi()
        {
            int iyi = 0; foreach (var q in sira) { saat += 6; Cal(q.ad); bool c = false; foreach (var k in havuz) c |= k.q == q && k.s.isPlaying && k.s.volume > 0; if (c) iyi++; else { hata++; Debug.Log("[ses] çalmadı: " + q.ad); } yield return null; }
            Cal("olmayan-ad"); Cal(null); foreach (var k in havuz) k.s.Stop(); Debug.Log($"[ses] {iyi}/{sira.Count} ad çaldı, anında üretilen {anlik}");
        }
#if !UNITY_WEBGL
        static bool kayit;
        static void Wav(string yol, float[] d, int sr, int kanal)
        {
            using var w = new System.IO.BinaryWriter(System.IO.File.Create(yol)); int b = d.Length * 2; w.Write(0x46464952); w.Write(36 + b); w.Write(0x45564157); w.Write(0x20746d66); w.Write(16); w.Write((short)1); w.Write((short)kanal); w.Write(sr); w.Write(sr * 2 * kanal); w.Write((short)(2 * kanal)); w.Write((short)16); w.Write(0x61746164); w.Write(b); foreach (float x in d) w.Write((short)Mathf.Clamp(Mathf.RoundToInt(x * 32767), -32768, 32767));
        }
        static void Yaz(string kl, AudioClip k) { var d = new float[k.samples]; k.GetData(d, 0); Wav(kl + "/" + k.name + ".wav", d, k.frequency, 1); }
        /// Bütün klipleri WAV olarak yazar.
        static IEnumerator Dok(string kl)
        {
            while (uretim != null || kuyruk.Count > 0) yield return null; System.IO.Directory.CreateDirectory(kl); sinir = 1e9f; var s = new System.Text.StringBuilder(); foreach (var q in sira) { for (int v = 0; v < q.cesit; v++) { Yap(q, v); Yaz(kl, q.k[v]); } s.AppendLine(q.ad + " " + Yz(q.duzey) + " " + Yz(q.sn)); yield return null; }
            for (int m = 0; m < 6; m++) if (!SesMuzik.Var(m)) { var e = SesMuzik.Uret(new Tuval(4000), m); while (e.MoveNext()) { } }
            for (int i = 0; i < ARABA; i++) Yaz(kl, dk[i]); foreach (var k in SesMuzik.Klipler) Yaz(kl, k); System.IO.File.WriteAllText(kl + "/duzey.txt", s.ToString()); System.IO.File.WriteAllLines(kl + "/nota.txt", SesMuzik.nota); Debug.Log($"[ses] döküldü: {klipN} klip");
        }
        /// Oyunun gerçek karışımını (kaynaklar, düzeyler, geçişler) dosyaya kaydeder: seskayit yol … seskayit
        static IEnumerator Kaydet(string yol)
        {
            bool ac = AudioRenderer.Start(); int sr = AudioSettings.outputSampleRate; var l = new List<float>(); kayit = true; while (kayit) { int n = AudioRenderer.GetSampleCountForCaptureFrame() * 2; if (n > 0) { var b = new Unity.Collections.NativeArray<float>(n, Unity.Collections.Allocator.Temp); if (AudioRenderer.Render(b)) for (int i = 0; i < n; i++) l.Add(b[i]); b.Dispose(); } KayitSn = l.Count / 2f / sr; yield return null; }
            AudioRenderer.Stop(); Wav(yol, l.ToArray(), sr, 2); Debug.Log($"[ses] kayıt {ac} {KayitSn:0.0} sn");
        }
#endif
    }
}
