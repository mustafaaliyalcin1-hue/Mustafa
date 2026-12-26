using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using static Mahalle.Harita;

namespace Mahalle
{
    [Serializable] public class KYaris { public int kazanma, gun, bugun; public float enIyiBaykus, enIyiKask; }

    /// Yarıştaki rakip: motoru, huyu, güzergâhtaki yeri.
    public sealed class Yarisci { public Bot b; public Uye u; public float s, serit, seritH, taban, viraj = 1, sure = -1, dal, dalT = 9, tak, laf, yavas, takS; public bool onde; public float Sira => sure >= 0 ? 100000 - sure : s; }

    /// Bir yarışın yolu: düğümlerden geçen, köşeleri yuvarlatılmış çizgi. s: çizgi boyunca metre.
    public sealed class Tur
    {
        public readonly string id, ad; public readonly int[] d; public readonly Vector2[] p, n; public readonly float[] c, v, ks; public readonly float bitis;   // n: sağa bakan dik · c: birikimli uzunluk · v: köşe hız sınırı · ks: düğümlerin s değeri
        const float R = 11, GERI = 16;
        public Tur(string id, string ad, params int[] d)
        {
            this.id = id; this.ad = ad; this.d = d; var l = new List<Vector2>(); int N = d.Length; ks = new float[N];
            void Duz(Vector2 a, Vector2 b) { float u = Vector2.Distance(a, b); int k = Mathf.Max(1, Mathf.CeilToInt(u / 3)); for (int i = 1; i <= k; i++) l.Add(Vector2.Lerp(a, b, i / (float)k)); }
            Vector2 on = K(0) - Yon(1) * GERI; l.Add(on);
            for (int i = 1; i < N - 1; i++)
            {
                Vector2 g = Yon(i), h = Yon(i + 1), q = K(i); if (Vector2.Dot(g, h) > .9f) continue; Vector2 a = q - g * R, b = q + h * R; Duz(on, a);
                for (int e = 1; e <= 8; e++) { float t = e / 8f, w = 1 - t; l.Add(w * w * a + 2 * w * t * q + t * t * b); } on = b;
            }
            Duz(on, K(N - 1) + Yon(N - 1) * 46); p = l.ToArray(); int m = p.Length; n = new Vector2[m]; c = new float[m]; v = new float[m];
            for (int i = 0; i < m; i++) { var t = (p[Mathf.Min(m - 1, i + 1)] - p[Mathf.Max(0, i - 1)]).normalized; n[i] = new Vector2(t.y, -t.x); if (i > 0) c[i] = c[i - 1] + Vector2.Distance(p[i], p[i - 1]); }
            for (int i = 0; i < m; i++) { v[i] = 60; if (i == 0 || i == m - 1) continue; Vector2 a = p[i] - p[i - 1], b = p[i + 1] - p[i]; float k = Vector2.Angle(a, b) * Mathf.Deg2Rad / ((a.magnitude + b.magnitude) / 2); if (k > .01f) v[i] = Mathf.Sqrt(14 / k); }
            for (int i = m - 2; i >= 0; i--) v[i] = Mathf.Min(v[i], Mathf.Sqrt(v[i + 1] * v[i + 1] + 2 * 8 * (c[i + 1] - c[i])));
            for (int i = 0; i < N; i++) ks[i] = i == 0 ? GERI : Izdus(K(i).x, K(i).y, ks[i - 1], ks[i - 1] + 90, out _); bitis = ks[N - 1] - 7;
        }
        public Vector2 K(int i) => DKonum(d[i]);
        /// i. düğüme gelinen yön.
        public Vector2 Yon(int i) => (K(i) - K(i - 1)).normalized;
        /// i. düğümde dönüş: −1 sola, 0 düz, 1 sağa.
        public int Donus(int i) { if (i <= 0 || i >= d.Length - 1) return 0; Vector2 a = Yon(i), b = Yon(i + 1); float q = a.y * b.x - a.x * b.y; return q > .5f ? 1 : q < -.5f ? -1 : 0; }
        int Bul(float s) { int a = 0, b = c.Length - 1; while (b - a > 1) { int m = (a + b) / 2; if (c[m] <= s) a = m; else b = m; } return a; }
        public Vector2 Nokta(float s, out Vector2 dik) { s = Mathf.Clamp(s, 0, c[c.Length - 1] - .01f); int i = Bul(s); float t = (s - c[i]) / Mathf.Max(.01f, c[i + 1] - c[i]); dik = Vector2.Lerp(n[i], n[i + 1], t).normalized; return Vector2.Lerp(p[i], p[i + 1], t); }
        public float Aci(float s) { Nokta(s, out var q); return Mathf.Atan2(-q.y, q.x); }
        public float Hiz(float s) => v[Bul(Mathf.Clamp(s, 0, c[c.Length - 1] - .01f))];
        /// Noktanın [s0, s1] aralığındaki izdüşümü (m). yan: çizgiye uzaklık.
        public float Izdus(float x, float z, float s0, float s1, out float yan)
        {
            float e = 1e9f, r = s0; var q = new Vector2(x, z); int i = Bul(Mathf.Max(0, s0)), son = c.Length - 1;
            for (; i < son && c[i] <= s1; i++) { Vector2 a = p[i], ab = p[i + 1] - a; float t = Mathf.Clamp01(Vector2.Dot(q - a, ab) / Mathf.Max(.0001f, ab.sqrMagnitude)), u = (a + ab * t - q).sqrMagnitude; if (u < e) { e = u; r = c[i] + ab.magnitude * t; } }
            yan = Mathf.Sqrt(e); return Mathf.Clamp(r, s0, s1);
        }
    }

    /// Sokak yarışları: ızgara, geri sayım, kapılar, rakipler, canlı sıra, sonuç kartı.
    public static class Yaris
    {
        public static bool aktif;                     // ızgaraya dizilişten sonuç kartına kadar
        public static int sira = 1, kapi = 1;         // canlı sıra (1–4) · sıradaki kapı
        public static float sure; public static Tur tur; public static readonly List<Yarisci> rakipler = new List<Yarisci>();
        public const int GIRIS = 100, GUNDE = 2, IKINCI = 100;
        public static int Odul(string cete) => G.k.cete.kask >= 4 ? 350 : 300;
        public static int Kalan => G.k.yaris.gun == G.k.gun ? Mathf.Max(0, GUNDE - G.k.yaris.bugun) : GUNDE;
        /// Yarışa girilemiyorsa kısa nedeni (düğmede yazar), girilebiliyorsa null.
        public static string Engel => !Motor.Var || Motor.Araba ? "motor lazım" : Garaj.Deneme ? "deneme turundasın" : Kalan == 0 ? "bugün bitti" : G.k.para < GIRIS ? "100 TL gerek" : G.k.zabita.yildiz >= 1 ? "zabıta peşinde" : G.isAdi != null ? "işin var" : null;
        static readonly Tur BAYKUS = new Tur("baykus", "Gece Turu", 53, 63, 64, 54, 55, 45, 44, 43, 42, 52, 53), KASK = new Tur("kask", "Kıyı Turu", 15, 5, 4, 3, 13, 12, 11, 21, 22, 23, 24, 25, 15);
        public static Tur TurAl(string cete) => cete == "kask" ? KASK : BAYKUS;
        static int faz, oturum; static float os, ters, dur, disari, hiz0; static bool kilitledim, dost; static int dostYer, dostN = 4; static Action<int> bitti; static readonly List<Yarisci> giden = new List<Yarisci>();   // faz: 0 yok, 1 ızgara, 2 yarış, 3 bitti

        /// cete: "baykus" ya da "kask"; bitince(sıra) 1 = kazandı, 0 = yarıda kaldı.
        public static void Baslat(string cete, Action<int> bitince)
        {
            if (Engel != null || !Isler.Baslat("yaris")) { bitince?.Invoke(0); return; }
            Supur(); var k = G.k.yaris; if (k.gun != G.k.gun) { k.gun = G.k.gun; k.bugun = 0; } k.bugun++; G.Para(-GIRIS, "Yarış girişi"); tur = TurAl(cete); bitti = bitince; aktif = true; faz = 1; sira = 1; kapi = 1; sure = 0; Oyun.Baslat(Akis(++oturum));
        }
        /// Arkadaşlarla yarış: botsuz, girişsiz; yer: ızgaradaki sıram, n: kaç kişi. Sonuçları OdaYaris toplar.
        public static bool DostBaslat(string cete, int yer, int n)
        {
            if (aktif || !Motor.Var || !Isler.Baslat("yaris")) return false; Supur(); tur = TurAl(cete); bitti = null; aktif = dost = true; dostYer = yer; dostN = n; faz = 1; sira = 1; kapi = 1; sure = 0; Oyun.Baslat(Akis(++oturum)); return true;
        }
        static void DostDiz()
        {
            float s = dostYer < 2 ? 10 : dostYer < 4 ? 5.4f : .8f; var p = tur.Nokta(s, out var n) + n * (dostYer % 2 == 0 ? -1.7f : 1.7f); float a = tur.Aci(s); kapi = 1; os = s; ters = dur = disari = 0; Oyuncu.Isinla(p.x, p.y, a); Motor.Getir(p.x, p.y, a); Oyuncu.Bin(); Kilit(true); Kapilar(); HedefYaz();
        }
        static IEnumerator Akis(int ot)
        {
            yield return Arayuz.Perde(tur.ad, dost ? dostN + " kişi, tek tur. Kaybeden çayları söyler." : "Üç rakip, tek tur. Birinciye " + G.Tl(Odul(tur.id)) + ".", 1.1f, () => { if (ot == oturum) { if (dost) DostDiz(); else Diz(); } }); if (ot != oturum) yield break;
            for (int i = 3; i > 0; i--) { Buyuk(i.ToString(), 1); Ses.Cal("geri"); Kopru.Titret(20); if (i == 2) Kamera.SahneBit(); yield return new WaitForSeconds(G.test ? .25f : .95f); if (ot != oturum) yield break; }
            Buyuk("BAŞLA!", 1.1f); Ses.Cal("basla"); Kopru.Titret(60); Kilit(false); faz = 2; sure = 0;
        }
        static void Kilit(bool v) { if (kilitledim == v) return; kilitledim = v; G.kilit = v; if (!v) Kamera.SahneBit(); }
        /// Izgara: ilk yarışta ön sırada, sonrakilerde arkada başlarsın.
        static void Diz()
        {
            bool ilk = G.k.yaris.kazanma == 0; float[] ss = { 10, 10, 5.4f, 5.4f }, ln = { -1.7f, 1.7f, -1.7f, 1.7f }; int ben = ilk ? 1 : 3, q = 0; var kadro = Cete.Kadro(tur.id); kapi = 1; os = ss[ben]; ters = dur = disari = 0;
            for (int i = 0; i < 4; i++)
            {
                var p = tur.Nokta(ss[i], out var n) + n * ln[i]; float a = tur.Aci(ss[i]);
                if (i == ben) { Oyuncu.Isinla(p.x, p.y, a); Motor.Getir(p.x, p.y, a); Oyuncu.Bin(); continue; }
                var u = kadro[q]; u.k.gizli = true; var b = Bot.Yap(u.motor, u.g, p.x, p.y, a, u.mod); b.harita = u.motor; b.sinirli = true; rakipler.Add(new Yarisci { b = b, u = u, s = ss[i], serit = ln[i], seritH = ln[i], taban = (ilk ? 14 : 15.9f + G.k.motor.hiz * .4f) * Mathf.Lerp(1, Motor.T.hiz, .75f) + (2 - q) * .6f, viraj = (ilk ? .86f : 1) + (2 - q) * .03f, dalT = 7 + q * 5, onde = true }); q++;
            }
            Cete.YarisDuzeni(tur.id, true); Kilit(true); var o = tur.Nokta(8, out var nn); var ileri = new Vector2(-nn.y, nn.x); var kp = o + ileri * 9.5f - nn * 4.2f; Kamera.Sahne(new Vector3(kp.x, Zemin(kp.x, kp.y) + 1.5f, kp.y), new Vector3(o.x, Zemin(o.x, o.y) + .9f, o.y)); Kapilar(); HedefYaz();
        }

        // ---- Kapılar: sıradaki parlak ve oklu, ondan sonraki sade
        static Nesne kp1, kp2, kpSon, cizgi; static string kpRenk;
        static void KapiKur()
        {
            if (kpRenk == tur.id) return; KapiSil(); kpRenk = tur.id; Rk r = tur.id == "kask" ? 0xd8262c : 0x6a45b8, ac = tur.id == "kask" ? 0xfff3d6 : 0xf2c53a; kp1 = new Nesne("Kapi", KapiAg(r, ac, 0)); kp2 = new Nesne("KapiSonraki", KapiAg(r, ac, 1)); kpSon = new Nesne("KapiBitis", KapiAg(r, ac, 2));
            var y = new Yapi { kemik = 0 }; for (int i = 0; i < 8; i++) for (int j = 0; j < 2; j++) y.Kutu(-3.5f + i, .01f, j * .5f - .25f, 1, .02f, .5f, (i + j) % 2 == 0 ? 0xf4f1ea : 0x1c1c20); cizgi = new Nesne("Cizgi", y.Ag("Cizgi"));
        }
        static void KapiSil() { kp1?.Sil(); kp2?.Sil(); kpSon?.Sil(); cizgi?.Sil(); kp1 = kp2 = kpSon = cizgi = null; kpRenk = null; }
        /// tur 0: sıradaki (oklu, ışıklı), 1: sonraki (yalnız direk), 2: bitiş (damalı). Kemik 1: ok.
        static Mesh KapiAg(Rk r, Rk ac, int tur)
        {
            var y = new Yapi { kemik = 0 }; foreach (int q in new[] { 1, -1 }) { y.Silindir(q * 4.75f, .12f, 0, .34f, .3f, .24f, 10, 0x2b2724); for (int i = 0; i < 6; i++) { if (tur != 1) y.Isik(.55f, .012f); y.Silindir(q * 4.75f, .5f + i * .8f, 0, .1f, .1f, .8f, 8, i % 2 == 0 ? r : ac, new Ay { acik = true }); y.Isik(0, 0); } y.Kure(q * 4.75f, 5.05f, 0, .17f, .17f, .17f, ac, new Ay { s = 8, t = 5 }); }
            if (tur == 1) return y.Ag("Kapi1"); y.Boru(-4.75f, 4.9f, 0, 4.75f, 4.9f, 0, .05f, 0x2b2724, 6);
            for (int i = 0; i < 12; i++) { float x = -4.2f + i * .76f; if (Mathf.Abs(x) < 1.9f) continue; Rk k = i % 2 == 0 ? r : ac; y.Isik(.4f, .012f); y.Uc(new Vector3(x - .3f, 4.86f, 0), new Vector3(x + .3f, 4.86f, 0), new Vector3(x, 4.3f, 0), k); y.Uc(new Vector3(x + .3f, 4.86f, 0), new Vector3(x - .3f, 4.86f, 0), new Vector3(x, 4.3f, 0), k); y.Isik(0, 0); }
            y.Kutu(0, 4.55f, 0, 3.4f, 1.5f, .12f, 0x1f1a24); y.Kutu(0, 4.55f, 0, 3.55f, 1.65f, .08f, r);
            if (tur == 2) { y.Isik(.6f, 0); for (int i = 0; i < 8; i++) for (int j = 0; j < 3; j++) if ((i + j) % 2 == 0) y.Kutu(-1.4f + i * .4f, 4.15f + j * .4f, 0, .4f, .4f, .15f, 0xf4f1ea); y.Isik(0, 0); }
            else { y.kemik = 1; y.Isik(1, 0); y.Kutu(-.25f, 0, 0, .95f, .26f, .2f, ac); foreach (int q in new[] { 1, -1 }) y.Kutu(.35f, q * .17f, 0, .78f, .24f, .2f, ac, new Ay { don = new Vector3(0, 0, q * -.72f) }); y.Isik(0, 0); }
            return y.Ag("Kapi" + tur, .6f);
        }
        static void KapiKoy(Nesne g, int i) { var a = tur.Yon(i); var q = tur.K(i) - a * 7; g.Acik = true; g.Koy(q.x, Yuk(q.x, q.y), q.y, Mathf.Atan2(a.x, a.y)); }
        static void Kapilar()
        {
            KapiKur(); int son = tur.d.Length - 1; kp1.Acik = kp2.Acik = kpSon.Acik = false; if (kapi < son) { KapiKoy(kp1, kapi); if (kapi + 1 < son) KapiKoy(kp2, kapi + 1); } if (kapi >= son - 1) KapiKoy(kpSon, son);
            var q = tur.Nokta(12.5f, out _); cizgi.Acik = kapi <= 1; cizgi.Koy(q.x, Zemin(q.x, q.y) + .01f, q.y, tur.Aci(12.5f));
        }
        static void KapiYaz(float dt)
        {
            if (kp1 == null) return; float bas = 1 + Mathf.Sin(G.t * 7) * .09f; int y = tur.Donus(kapi); kp1.m[1] = Matrix4x4.TRS(new Vector3(0, 4.55f, 0), Quaternion.Euler(0, 0, y > 0 ? 0 : y < 0 ? 180 : 90), new Vector3(bas, bas, 1)); if (kp1.Acik) kp1.Yaz(dt); if (kp2.Acik) kp2.Yaz(dt); if (kpSon.Acik) kpSon.Yaz(dt); if (cizgi.Acik) cizgi.Yaz(dt);
        }
        static readonly List<Vector2> yol = new List<Vector2>();
        /// Hedefi sıradaki kapıya koyar; haritada turun kalanı görünür.
        static void HedefYaz() { var q = tur.K(kapi); Hedef.Koy(q.x, q.y, kapi == tur.d.Length - 1 ? "Bitiş" : "Kapı " + kapi); yol.Clear(); for (int i = kapi - 1; i < tur.d.Length; i++) yol.Add(tur.K(i)); Hedef.rota = yol; Hedef.sabitRota = true; }

        // ---- Yarış döngüsü
        public static void Adim(float dt)
        {
            GidenAdim(dt); BuyukAdim(dt); if (faz == 0) return; KapiYaz(dt);
            if (faz == 1) { foreach (var y in rakipler) y.b.Ciz(0, dt); return; }
            if (faz == 2) { sure += dt; OyuncuAdim(dt); if (faz == 0) return; }
            else { Motor.vx *= 1 - dt; Motor.vz *= 1 - dt; Motor.hiz *= 1 - dt; }
            foreach (var y in rakipler) RakipAdim(y, dt); Sirala(); Yazilar();
        }
        static void OyuncuAdim(float dt)
        {
            int son = tur.d.Length - 1; os = tur.Izdus(Oyuncu.x, Oyuncu.z, kapi == 1 ? 0 : tur.ks[kapi - 1] - 12, tur.ks[kapi] + 2, out float yan); var h = tur.K(kapi); float u = Hip(h.x - Oyuncu.x, h.y - Oyuncu.z);
            if (kapi == son) { var a = tur.Yon(son); var g = h - a * 7; if ((Oyuncu.x - g.x) * a.x + (Oyuncu.z - g.y) * a.y >= 0 && u < 14) { Bitis(); return; } }
            else if (u < 10.5f) { kapi++; Ses.Cal("sec"); Kopru.Titret(18); Kapilar(); HedefYaz(); }
            if (!Hedef.var) HedefYaz(); bool mo = Oyuncu.mod == Mod.Motor; tur.Nokta(os, out var n); float ile = Motor.vx * -n.y + Motor.vz * n.x;
            ters = mo && ile < -2.5f ? ters + dt : 0; dur = mo && Oyuncu.hiz < 1.6f ? dur + dt : 0; disari = yan > 13 ? disari + dt : 0;
        }
        static bool Yardim => faz == 2 && Oyuncu.mod == Mod.Motor && (dur > 2.2f || ters > 1.6f || disari > 1.5f);
        /// Oyuncuyu en son geçtiği kapıya, motorun üstüne koyar.
        public static void SonKapiyaDon() { if (faz != 2) return; float s = kapi == 1 ? 10 : tur.ks[kapi - 1] + 7; Koy(s); }
        static void Koy(float s) { var p = tur.Nokta(s, out _); float a = tur.Aci(s); Oyuncu.Isinla(p.x, p.y, a); Motor.Getir(p.x, p.y, a); Oyuncu.Bin(); ters = dur = disari = 0; }

        static void RakipAdim(Yarisci y, float dt)
        {
            var b = y.b; y.s = tur.Izdus(b.x, b.z, Mathf.Max(0, y.s - 2), y.s + 16, out float yan); if (y.sure < 0 && y.s >= tur.bitis && faz >= 2) { y.sure = sure; if (Test.betik) Debug.Log($"[yarış] {y.u.k.ad} {sure:0.0} sn, ort {tur.bitis / sure:0.0} m/sn, takılma {takilma}"); } float son = tur.c[tur.c.Length - 1];
            float fark = os - y.s, h = y.taban * (olc ? 1 : 1 + (G.k.yaris.kazanma == 0 ? Mathf.Clamp(fark / 60, -.22f, .04f) : Mathf.Clamp(fark / 65, -.13f, .12f))); if (y.sure >= 0) h = Mathf.Clamp((son - 14 - y.s) * .5f, 0, 12);
            y.dalT -= dt; if (y.dalT < 0 && y.sure < 0) { y.dalT = 13 + UnityEngine.Random.value * 9; y.seritH = G.Ras(-1.9f, 1.9f); if (y.u.dal != null) { y.dal = 1.5f; Laf(y, G.Sec(y.u.dal)); } } if (y.dal > 0) { y.dal -= dt; h *= .78f; }
            y.serit = Mathf.MoveTowards(y.serit, SeritSec(y), dt * 4.5f); float ile = 4.5f + b.v * .45f; var p = tur.Nokta(y.s + ile, out var n); p += n * y.serit; b.Sur(p.x, p.y, Mathf.Min(h, tur.Hiz(y.s + b.v * .1f) * y.viraj), dt);
            if (y.s > y.takS + 4 || y.sure >= 0) { y.takS = y.s; y.tak = 0; } else y.tak += dt; if (Test.betik && faz == 2 && y.sure < 0 && sure > 3) { y.yavas = b.v < 4 ? y.yavas + dt : 0; if (y.yavas > 1 && y.yavas - dt <= 1) { var c = Trafik.EnYakin(b.x, b.z, 9); Debug.Log($"[yarış] YAVAŞ {y.u.k.ad} t {sure:0.0} yer {b.x:0.0},{b.z:0.0} v {b.v:0.0} s {y.s:0} serit {y.serit:0.0} yan {yan:0.0} araba {(c == null ? "yok" : $"{c.tip} {c.x - b.x:0.0},{c.z - b.z:0.0} v{c.v:0.0}")} oyuncu {G.Uzak(b.x, b.z):0}"); } } if (y.tak > 2.6f || yan > 16) { y.tak = 0; takilma++; float ys = y.s + 9; for (int i = 0; i < 6; i++, ys += 4) { var e = tur.Nokta(ys, out _); if (Trafik.EnYakin(e.x, e.y, 3.2f) == null) break; } var q = tur.Nokta(ys, out _); b.Isinla(q.x, q.y, tur.Aci(ys)); b.v = 8; }
            if (y.laf > 0) y.laf -= dt; bool onde = y.s > os; if (onde != y.onde) { if (Mathf.Abs(y.s - os) > 2.5f) { y.onde = onde; if (y.sure < 0 && faz == 2 && y.laf <= 0) Laf(y, onde ? G.Sec(y.u.gecti) : G.Sec(y.u.gecildi)); } }
        }
        /// Öndeki arabanın yanından geçecek şerit (yoldan çıkmadan).
        static float SeritSec(Yarisci y)
        {
            float ana = y.seritH; var b = y.b; var p = tur.Nokta(y.s, out var n); for (int i = 0; i < Trafik.arabalar.Count; i++)
            {
                var a = Trafik.arabalar[i]; float dx = a.x - b.x, dz = a.z - b.z, f = dx * -n.y + dz * n.x; if (f < -2 || f > 24) continue; float ya = (a.x - p.x) * n.x + (a.z - p.y) * n.y; if (Mathf.Abs(ya) > 4.6f || Mathf.Abs(ya - ana) > 2.2f) continue; ana = ya > 0 ? ya - 2.25f : ya + 2.25f;
            }
            return Mathf.Clamp(ana, -3.2f, 3.2f);
        }
        static void Laf(Yarisci y, string s) { y.laf = 6; Konusma.Balon(() => y.b.Yer, s, 2.2f); }
        static void Sirala() { if (dost && faz >= 2) OdaYaris.Yol(os); if (faz != 2) return; int r = 1; if (dost) r = OdaYaris.Sira(os); else foreach (var y in rakipler) if (y.Sira > os) r++; if (r != sira) { if (r < sira) { Ses.Cal(r == 1 ? "iyi" : "tik"); if (r == 1 && sure > 4) Buyuk("Öndesin!", .9f, 54); } sira = r; } }

        // ---- Bitiş
        static void Bitis()
        {
            if (dost) { DostBitis(); return; }
            faz = 3; if (Test.betik) Debug.Log($"[yarış] oyuncu {sure:0.0} sn, rakip yerleri {rakipler[0].s - os:0} {rakipler[1].s - os:0} {rakipler[2].s - os:0} m"); int s = 1; foreach (var y in rakipler) if (y.sure >= 0) s++; sira = s; os = tur.ks[tur.d.Length - 1]; Hedef.Sil(); Ses.Cal(s == 1 ? "alkis" : s == 2 ? "iyi" : "kotu"); Buyuk(s + ". oldun", 1.6f, 72); if (s == 1) Konfeti(Oyuncu.Yer);
            var k = G.k.yaris; ref float en = ref k.enIyiBaykus; if (tur.id == "kask") en = ref k.enIyiKask; bool rekor = en <= 0 || sure < en; float eski = en; if (rekor) en = sure; int od = s == 1 ? Odul(tur.id) : s == 2 ? IKINCI : 0; if (od > 0) G.Para(od, s == 1 ? "Yarış birinciliği" : "Yarış ikinciliği"); if (s == 1) { G.Itibar(k.kazanma == 0 ? 30 : 20, "Yarış birinciliği"); k.kazanma++; } else if (s == 2) G.Itibar(8, "Yarış ikinciliği"); Oyun.Baslat(Sonuc(oturum, s, sure, od, rekor && eski > 0));
        }
        static void DostBitis()
        {
            faz = 3; os = tur.ks[tur.d.Length - 1]; OdaYaris.Yol(os); sira = OdaYaris.Bitirdi(sure); Hedef.Sil(); Ses.Cal(sira == 1 ? "iyi" : "sec"); Buyuk(sira + ". geçtin", 1.6f, 72); ref float en = ref G.k.yaris.enIyiBaykus; if (tur.id == "kask") en = ref G.k.yaris.enIyiKask; bool rekor = en > 0 && sure < en; if (en <= 0 || rekor) en = sure; int ot = oturum;
            Oyun.Baslat(OdaYaris.Sonuc(tur.ad, rekor, () => { if (ot != oturum) return; Kapat(); Isler.Bitir("yaris", 0); }));
        }
        public static void Konfeti(Vector3 p) { for (int i = 0; i < 40; i++) Oyun.parca.Ekle(p + new Vector3(G.Ras(-3, 3), G.Ras(1.5f, 3.5f), G.Ras(-3, 3)), new Vector3(G.Ras(-2, 2), G.Ras(2, 5), G.Ras(-2, 2)), 2.2f, .09f, .07f, G.Sec<Color32>(Arayuz.SARI, Arayuz.CAY, Arayuz.KREM, Arayuz.PET2), 1, 5); }
        static IEnumerator Sonuc(int ot, int s, float t, int od, bool rekor)
        {
            yield return new WaitForSeconds(G.test ? .3f : 1.7f); if (ot != oturum) yield break; bool kapandi = false; bool kisa = Arayuz.kisa; string derece = s == 1 ? "Birinci oldun" : s == 2 ? "İkinci oldun" : s + ". oldun"; var p = Arayuz.PencereAc(kisa ? tur.ad + ": " + derece : tur.ad, true, 460, () => kapandi = true); p.tus = q => { p.Kapat(); return true; };
            var l = new List<(string ad, float t, bool ben)> { ("Sen", t, true) }; foreach (var y in rakipler) l.Add((y.u.k.ad, y.sure >= 0 ? y.sure : t + Mathf.Max(.4f, (tur.bitis - y.s) / 13), false)); l.Sort((a, b) => a.t.CompareTo(b.t));
            if (!kisa) Arayuz.Metin(p.ic, derece, 27, Arayuz.CAY2, Arayuz.baslik); if (!kisa) Arayuz.Metin(p.ic, s == 1 ? "Mahallede bunu yarın bakkal bile konuşur." : s == 2 ? "Birinciliğe bir motor boyu kaldı." : "Yol uzun değildi, sen kısa kaldın.", 16, Arayuz.SOLUK);
            var satir = new List<Satir>(); for (int i = 0; i < l.Count; i++) satir.Add(new Satir { ikon = l[i].ben ? Ikon.motor : i == 0 ? Ikon.kupa : Ikon.bayrak, ad = (i + 1) + ". " + l[i].ad, f = Zaman(l[i].t), fRenk = l[i].ben ? Arayuz.CAY2 : Arayuz.MUR }); Arayuz.Liste(p.ic, satir);
            Arayuz.Metin(p.ic, (rekor ? "Yeni en iyi süren: " : "En iyi süren: ") + Zaman(tur.id == "kask" ? G.k.yaris.enIyiKask : G.k.yaris.enIyiBaykus) + (od > 0 ? (kisa ? "   Ödül: " : "\nÖdül: ") + G.Tl(od) : ""), 16, Arayuz.MUR, Arayuz.kalin); Arayuz.Dugme(p.ic, "Devam", p.Kapat, Dt.Ana); p.Yenile();
            float g = 0; while (!kapandi) { g += Time.deltaTime; if (G.test && g > .5f) p.Kapat(); yield return null; } if (ot != oturum) yield break;
            var f = bitti; Kapat(); Isler.Bitir("yaris", od); Olay.Yay("yarisBitti", s); f?.Invoke(s);
        }
        public static string Zaman(float t) { int d = (int)(t / 60), o = Mathf.RoundToInt(t * 10) - d * 600; return d + ":" + (o / 10).ToString("00") + "," + o % 10; }
        /// Yarışı kapatır: kapılar gizlenir, rakipler evlerine döner.
        static void Kapat()
        {
            if (dost) OdaYaris.Kapandi(); oturum++; faz = 0; aktif = dost = false; dostN = 4; bitti = null; Kilit(false); if (kp1 != null) kp1.Acik = kp2.Acik = kpSon.Acik = cizgi.Acik = false; if (oto) { Girdi.oto = null; oto = false; } UyariYaz(null); if (tBuyuk != null) tBuyuk.gameObject.SetActive(false); giden.AddRange(rakipler); rakipler.Clear(); foreach (var y in giden) y.dalT = 14;
        }
        /// Evine dönen rakipleri hemen siler, üyeleri yerlerine koyar.
        public static void Supur() { foreach (var y in giden) y.b.Sil(); giden.Clear(); foreach (var y in rakipler) y.b.Sil(); rakipler.Clear(); Cete.YarisDuzeni(null, false); }
        static void GidenAdim(float dt)
        {
            for (int i = giden.Count - 1; i >= 0; i--) { var y = giden[i]; y.dalT -= dt; y.b.RotaSur(y.u.ex, y.u.ez, 12, dt); if (Hip(y.b.x - y.u.ex, y.b.z - y.u.ez) < 7 || y.dalT < 0 || G.Uzak(y.b.x, y.b.z) > 90) { y.b.Sil(); giden.RemoveAt(i); y.u.k.gizli = false; if (giden.Count == 0) Cete.YarisDuzeni(null, false); } }
        }
        static void Iptal() { if (!aktif) return; var f = bitti; bool d = dost; Kapat(); if (d) return; Olay.Yay("yarisBitti", 0); f?.Invoke(0); }
        public static void Birak() { if (aktif && faz == 2) Isler.Iptal(dost ? "Yarışı yarıda bıraktın. Çaylar sende." : "Yarışı yarıda bıraktın. Giriş parası rüzgârda kaldı."); }

        // ---- Göstergeler
        static readonly string[] SIRA = new string[49]; static string SiraYaz(int s, int n) { int i = Mathf.Clamp(s, 1, 6) * 7 + Mathf.Clamp(n, 0, 6); return SIRA[i] ?? (SIRA[i] = s + "/" + n); } static string altYazi = ""; static int altAn = -1;
        static void Yazilar()
        {
            int an = (int)sure * 100 + kapi; if (an != altAn) { altAn = an; int d = (int)sure; altYazi = $"Kapı {kapi}/{tur.d.Length - 1} · {d / 60}:{d % 60:00}"; } Gosterge.gorev = new GorevYazi { sayac = SiraYaz(sira, dostN), b = tur.ad, a = altYazi };
            UyariYaz(faz == 2 && ters > 1 ? "Ters yön, geri dön" : null);
        }
        static Text tBuyuk; static float bT, bS; static RectTransform uyari; static Text uyariT;
        static void Buyuk(string s, float sn, int boy = 110)
        {
            if (tBuyuk == null) { tBuyuk = Arayuz.Golge(Arayuz.Metin(Arayuz.hudKok, "", 110, Arayuz.KREM, Arayuz.baslik, TextAnchor.MiddleCenter, "Yaris"), 4); tBuyuk.horizontalOverflow = HorizontalWrapMode.Overflow; Arayuz.Yer(tBuyuk.rectTransform, .5f, .5f, 0, 70, 380, 140); }
            tBuyuk.gameObject.SetActive(true); tBuyuk.text = s; tBuyuk.fontSize = Mathf.RoundToInt(boy * (Arayuz.dikey || Arayuz.kisa ? .72f : 1)); bT = bS = sn;
        }
        static void BuyukAdim(float dt) { if (tBuyuk == null || bT <= 0) return; bT -= dt; float g = bS - bT, o = 1 + Mathf.Max(0, .16f - g) * 4.5f; tBuyuk.transform.localScale = new Vector3(o, o, 1); var c = tBuyuk.color; c.a = Mathf.Clamp01(bT * 5); tBuyuk.color = c; if (bT <= 0) tBuyuk.gameObject.SetActive(false); }
        static void UyariYaz(string s)
        {
            if (s == null) { if (uyari != null && uyari.gameObject.activeSelf) uyari.gameObject.SetActive(false); return; }
            if (uyari == null) { var p = Arayuz.Panel(Arayuz.hudKok, Arayuz.KIR, 9, "TersYon"); uyari = p.rectTransform; Arayuz.Yer(uyari, .5f, .5f, 0, 56, 10, 48); Arayuz.Yatay(uyari, 10, 18, 8, TextAnchor.MiddleCenter); Arayuz.Sigdir(uyari, true, false); Arayuz.Olcu(Arayuz.Simge(uyari, Ikon.drift, 24, Arayuz.KREM), 26, 26); uyariT = Arayuz.Metin(uyari, "", 19, Arayuz.KREM, Arayuz.kalin, TextAnchor.MiddleLeft); uyariT.horizontalOverflow = HorizontalWrapMode.Overflow; }
            uyariT.text = s; if (!uyari.gameObject.activeSelf) uyari.gameObject.SetActive(true);
        }

        // ---- Kurulum ve deneme
        static bool oto, olc; static int takilma; static float otoT;   // olc: yalnızca rakiplerin süresi ölçülür (lastik bant kapalı)
        public static void Kur()
        {
            Olay.Dinle("oyunBasladi", () => { oturum++; faz = 0; aktif = false; kilitledim = false; bitti = null; if (oto) { Girdi.oto = null; oto = false; } Supur(); KapiSil(); UyariYaz(null); if (tBuyuk != null) tBuyuk.gameObject.SetActive(false); });
            Olay.Dinle("isIptalOldu", o => { if ((string)o == "yaris") Iptal(); });
            Olay.Dinle("kalkti", () => { if (faz == 2) Koy(Mathf.Max(4, os)); });
            Kisiler.NoktaEkle(new Nokta { r = 9, motorda = true, yazi = () => Yardim ? "Son kapıya dön" : faz == 2 && Oyuncu.mod == Mod.Yaya ? "Yarışı bırak" : null, fn = () => { if (Oyuncu.mod == Mod.Yaya) Birak(); else SonKapiyaDon(); } });
            Test.Deger("sira", () => sira); Test.Deger("kapi", () => kapi); Test.Deger("yaris", () => faz); Test.Deger("sure", () => sure); Test.Deger("kazanma", () => G.k.yaris.kazanma); Test.Deger("bugun", () => G.k.yaris.bugun);
            Test.Ekle("yaris", a => { if (a[1] == "pes") { Birak(); return; } if (a[1] == "kapi") { SonKapiyaDon(); return; } olc = a[1] == "olc"; takilma = 0; if (a.Length > 2) Cete.YarisaGir(a[2]); if (a[1] == "oto") Oto(a.Length > 3 ? Test.F(a[3]) : 18); });
        }
        /// Deneme sürücüsü: oyuncuyu yalnızca Girdi üzerinden güzergâhta sürer.
        static void Oto(float hiz)
        {
            oto = true; Girdi.oto = () =>
            {
                if (faz != 2) { Girdi.gaz = 0; Girdi.yon = default; return; } otoT = Oyuncu.hiz < 1.5f || ters > 1.6f ? otoT + Time.deltaTime : 0; if (otoT > 3) { otoT = 0; Debug.Log($"[yarış] oto takıldı, son kapıya: yer {Oyuncu.x:0.0},{Oyuncu.z:0.0} mod {Oyuncu.mod} kapı {kapi} os {os:0} t {sure:0.0} yıkık {Motor.yatik}"); SonKapiyaDon(); return; } float v = Motor.hiz; var p = tur.Nokta(os + 4.5f + v * .42f, out var n); float f = AciFark(Motor.yon, Mathf.Atan2(p.x - Motor.x, p.y - Motor.z)), h = Mathf.Min(hiz, tur.Hiz(os + v * .1f) * 1.12f); if (Mathf.Abs(f) > .6f) h = Mathf.Min(h, 7);
                Girdi.yon = new Vector2(Mathf.Clamp(f * 2.6f, -1, 1), 0); Girdi.gaz = v < h ? 1 : 0; Girdi.fren = v > h + 1.5f ? 1 : 0; Girdi.teker = Girdi.drift = false;
            };
        }
    }
}
