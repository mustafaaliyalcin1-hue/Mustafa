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
        internal bool kamGizli; internal MeshRenderer cizer;   // kameranın dibine girince çizilmez
        public string id, ad; public float x, y, z, yon, bakYon; public Nesne n; public Iskelet s; public Poz poz = Poz.Bekle; public PozAyar ayar; public bool gizli, sahipli, konusuyor;   // sahipli: başka sistem yönetiyor (kavga, yürüyüş)
        public Func<string> etiket;         // düğme yazısı; null dönerse etkileşim yok
        public Func<IEnumerator> konus;     // E'ye basınca çalışan sahne
        public Vector3 Yer => new Vector3(x, y, z);
        // Canlılık: poz Bekle'de kaldıkça "dongu" oynar; laflar yaklaşınca atılır ("g|metin" gibi koşullu olabilir, bkz. Kisiler.Kosul)
        public string[] laflar; public (KisiCan.Hal h, float sn)[] dongu = KisiCan.GENEL; public bool oturur, cana; public float kamH = .08f, el = 1; public Color32 renk = Arayuz.PET, yazi = Arayuz.KREM; public int tohum;
        internal readonly KisiCan can = new KisiCan(); internal Engel engel; internal Nesne esya; internal bool esyaOku, ilgi, hazir; internal float ilkX, ilkZ, ilkYon, birik, adimT, lafT, selamT, konusT, gecis; internal int adimNo, sonLaf = -1, sonKare = -1, sira; internal uint lafMaske; internal string etiketV; internal Func<Vector3> ayakF;
    }
    /// "E ile kullan" noktası. yazi null dönerse gizlidir.
    public class Nokta { public float x, z, r = 1.7f;  public Func<string> yazi; public Func<IEnumerator> sahne; public Action fn; public bool motorda, ic, zayif; public Kisi kisi; }

    /// Kişinin iş ve konuşma hareketleri: hedef açıları yazar, yumuşatıp kemiklere çevirir (Iskelet'in hazır pozlarının yanında).
    public sealed class KisiCan
    {
        public enum Hal { Dur, Kol, Sil, Say, Oku, Uyukla, Havlu, Gok, Selam, Duduk, Tezgah, Ovus, Kasi, Gerin, Saat }
        public static readonly (Hal, float)[] GENEL = { (Hal.Dur, 5), (Hal.Kol, 5), (Hal.Dur, 3), (Hal.Kasi, 1.8f) };
        const int KOK = 0, GOVDE = 1, KAFA = 2, KOLL = 3, ONL = 4, KOLR = 5, ONR = 6, BACL = 7, ALTL = 8, BACR = 9, ALTR = 10; static readonly Vector3[] T = new Vector3[Insan.KEMIK];
        readonly Vector3[] a = new Vector3[Insan.KEMIK]; Vector3 kok = new Vector3(0, .88f, 0); public float faz = UnityEngine.Random.value * 9; public readonly Matrix4x4[] eski = new Matrix4x4[Insan.KEMIK];
        static float S(float x) => Mathf.Sin(x); static float C(float x) => Mathf.Cos(x); static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);
        /// konus: 0 susuyor, >0 el kol oynatma gücü · bak: oyuncuya kafa açısı · bakG: bakış gücü 0..1 · dinle: karşısındakini dinliyor
        public void Uygula(Hal h, float dt, bool otur, float konus, float bak, float bakG, bool dinle, Matrix4x4[] m)
        {
            for (int i = 0; i < T.Length; i++) T[i] = default; faz += dt; float f = faz, y = .88f, hiz = 8; T[KOLL].z = .1f; T[KOLR].z = -.1f; T[ONL].x = T[ONR].x = -.16f; T[GOVDE].x = S(f * 1.5f) * .02f;
            switch (h)
            {
                case Hal.Dur: T[KAFA].y = S(f * .6f) * .4f; T[KOK].y = S(f * .31f) * .07f; break;
                case Hal.Kol: T[KOLL] = V(-.5f, -.95f, .12f); T[ONL].x = -1.42f; T[KOLR] = V(-.64f, .95f, -.12f); T[ONR].x = -1.42f; T[KAFA].y = S(f * .5f) * .35f; T[GOVDE].x -= .04f; break;
                case Hal.Sil: { float d = f * 7; T[KOLR] = V(-.5f, .62f, -.08f); T[ONR].x = -1.32f; T[KOLL] = V(-.52f + S(d) * .07f, -.72f + C(d) * .1f, .08f); T[ONL].x = -1.34f + S(d) * .12f; T[KAFA].x = .3f; T[KAFA].y = -.08f; if (f % 6.5f > 5.2f) { T[KOLR].x = -1.2f; T[ONR].x = -1.1f; T[KAFA].x = -.06f; } hiz = 15; break; }
                case Hal.Say: { float p = Mathf.Max(0, S(f * 9)); T[KOLR] = V(-.38f, .66f, -.06f); T[ONR].x = -1.42f; T[KOLL] = V(-.4f, -.74f + p * .2f, .06f); T[ONL].x = -1.42f + p * .16f; T[KAFA].x = f % 7 > 6 ? -.04f : .36f; hiz = 18; break; }
                case Hal.Uyukla: case Hal.Oku:
                    T[KOLL] = V(-.75f, -.25f, .12f); T[ONL].x = -1.05f; T[KOLR] = V(-.75f, .25f, -.12f); T[ONR].x = -1.05f; T[KAFA].x = .2f; T[KAFA].y = S(f * .9f) * .16f; T[GOVDE].x = .05f;
                    if (h == Hal.Uyukla) { float q = f % 4.4f / 4.4f, e = q < .86f ? Yum(.08f, .86f, q) : 0; T[KAFA].x = q < .86f ? .2f + .55f * e : -.14f; T[KAFA].y = 0; T[KAFA].z = e * .16f; T[GOVDE].x += .12f * e; hiz = q < .86f ? 6 : 24; } break;
                case Hal.Havlu: { float q = f % 1.5f / 1.5f, v = q < .5f ? Yum(0, .5f, q) : 1 - Yum(.5f, .62f, q); T[KOLL] = V(-.75f - 1.55f * v, -.2f, .28f); T[ONL].x = -.45f - 1.15f * v; T[GOVDE].y = -.22f + .36f * v; T[KOLR] = V(-.35f, .5f, -.1f); T[ONR].x = -1; T[KAFA].x = .06f; hiz = 20; break; }
                case Hal.Gok: T[KOLL] = V(-1.95f, -.7f, .35f); T[ONL].x = -1.6f; T[KAFA].x = -.42f; T[KAFA].y = S(f * .55f) * .45f; T[GOVDE].x = -.08f; hiz = 6; break;
                case Hal.Selam: T[KOLL] = V(-2.5f, 0, .42f + S(f * 9) * .28f); T[ONL] = V(-.35f, 0, S(f * 9) * .35f); T[KAFA].z = -.06f; hiz = 12; break;
                case Hal.Duduk: T[KOLL] = V(-1, -.95f, .25f); T[ONL].x = -2.1f; if (f % 2.2f < 1.5f) { T[KOLR] = V(-1.5f, 0, -.15f); T[ONR].x = -.1f; } T[GOVDE].x = -.04f; hiz = 12; break;
                case Hal.Tezgah: { float d = f * 2.6f; T[GOVDE].x = .3f; T[GOVDE].y = S(f * .9f) * .22f; T[KOLL] = V(-.72f - S(d) * .2f, -.12f, .12f); T[ONL].x = -.55f - C(d) * .2f; T[KOLR] = V(-.72f + S(d) * .2f, .12f, -.12f); T[ONR].x = -.55f + C(d) * .2f; T[KAFA].x = .18f; break; }
                case Hal.Ovus: { float d = f * 8; T[KOLL] = V(-.45f + S(d) * .05f, -.8f, .06f); T[ONL].x = -1.3f + S(d) * .12f; T[KOLR] = V(-.45f - S(d) * .05f, .8f, -.06f); T[ONR].x = -1.3f - S(d) * .12f; T[KAFA].y = S(f * .7f) * .25f; hiz = 16; break; }
                case Hal.Kasi: T[KOLL] = V(-2.25f + S(f * 11) * .07f, -.55f, .5f); T[ONL].x = -1.95f; T[KAFA].z = .14f; T[KAFA].x = .06f; hiz = 12; break;
                case Hal.Gerin: T[KOLL] = V(-2.95f, 0, .3f); T[KOLR] = V(-2.95f, 0, -.3f); T[ONL].x = T[ONR].x = -.35f; T[GOVDE].x = -.14f; T[KAFA].x = -.28f; hiz = 5; break;
                case Hal.Saat: T[KOLR] = V(-.72f, .8f, -.1f); T[ONR].x = -1.5f; T[KAFA].x = .4f; T[KAFA].y = -.16f; break;
            }
            if (otur) { y = .5f; T[BACL] = V(-1.5f, 0, .14f); T[BACR] = V(-1.5f, 0, -.14f); T[ALTL].x = T[ALTR].x = 1.45f; if (h == Hal.Dur) { T[KOLL] = V(-.5f, -.1f, .08f); T[KOLR] = V(-.5f, .1f, -.08f); T[ONL].x = T[ONR].x = -.74f; } T[GOVDE].x += .05f; T[KOK].y = 0; }
            if (konus > 0)
            {   // bir sağ elle anlatır, bir iki elini açar; ikisi arasında yumuşak gider gelir
                float w = Yum(-.25f, .25f, S(f * .9f)), g = konus; T[KOLL] = Vector3.Lerp(V(-.75f - S(f * 3.1f) * .32f * g, -.3f, .1f), V(-.55f - S(f * 3.3f) * .16f * g, .2f, .3f), w); T[ONL].x = Mathf.Lerp(-1.2f + S(f * 4.7f) * .32f * g, -1.05f - S(f * 3.3f) * .22f * g, w); T[KOLR] = Vector3.Lerp(V(otur ? -.5f : -.12f, 0, -.1f), V(-.55f - S(f * 3.3f) * .16f * g, -.2f, -.3f), w); T[ONR].x = Mathf.Lerp(otur ? -.74f : -.25f, -1.05f - S(f * 3.3f) * .22f * g, w);
                T[KAFA].x = S(f * 5.3f) * .05f + .02f; T[KAFA].y = S(f * 1.7f) * .1f; T[KAFA].z = S(f * 1.1f) * .05f; T[GOVDE].y = S(f * 1.3f) * .07f; hiz = 13;
            }
            else if (dinle) { T[KAFA].x = Mathf.Max(0, S(f * 1.6f) - .6f) * .28f; T[KAFA].z = S(f * .5f) * .05f; }
            if (bakG > 0) { T[KAFA].y = Mathf.Lerp(T[KAFA].y, Mathf.Clamp(bak, -.95f, .95f) + (konus > 0 ? T[KAFA].y : 0), bakG); if (konus <= 0) T[KAFA].x *= 1 - bakG * .8f; }
            float u = dt > 0 ? 1 - Mathf.Exp(-hiz * dt) : 1; for (int i = 0; i < T.Length; i++) a[i] += (T[i] - a[i]) * u; kok.y += (y - kok.y) * u; Insan.Matrisler(a, kok, m);
        }
    }

    public static class Kisiler
    {
        public static readonly Dictionary<string, Kisi> hepsi = new Dictionary<string, Kisi>(); public static readonly List<Nokta> noktalar = new List<Nokta>(); public static Nokta etkin;   // etkin: o an gösterilen nokta
        public static string etkinYazi;            // etkin noktanın düğme yazısı (hazır; her karede yeniden üretilmez)
        public static Kisi sahneKisi;              // süren konuşma sahnesinin kişisi, yoksa null
        public static bool sahneKam = true;        // sahnede kamerayı kendin yöneteceksen false yap (Kamera.Sahne'yi sen çağırırsın); her yeni sahnede yeniden true olur
        public static Kisi Al(string id) => hepsi.TryGetValue(id, out var k) ? k : null;
        public static Nokta NoktaEkle(Nokta n) { noktalar.Add(n); return n; }
        static readonly (string id, string ad, float x, float z, float yon)[] LISTE = {
            ("kadir", "Kumbara Kadir", -47, 4.35f, 0), ("fikret", "Usturacı Fikret", -38.6f, 4.35f, 0), ("nuri", "Veresiye Hilmi", -23, 4.35f, 0), ("cemal", "Demli Emin", -7.9f, 4.3f, 0), ("sevim", "Sevim Abla", 12.8f, 4.35f, 0), ("defne", "Defne", 26.6f, 4.4f, 0), ("selami", "Spotçu Selami", 41, 4.35f, 0), ("ramazan", "Dönerci Ramazan", 67, 4.35f, 0), ("naim", "Manav Naim", 95.6f, 4.35f, 0), ("dursun", "Kuşçu Dursun", -51, 15.6f, Mathf.PI), ("hayri", "Hayri Usta", DURAK_X - 1, DURAK_Z - 1.2f, -Mathf.PI / 2), ("ekrem", "Egzozcu Ekrem", 142.6f, 4.6f, 0), ("sakir", "Silahçı Şakir", 267.6f, 15.1f, Mathf.PI), ("duran", "Davulcu Duran", 34.4f, 30.6f, Mathf.PI), ("necmi", "Galerici Necmi", Garaj.NX, Garaj.NZ, 0), ("saban", "Zabıta Şaban", 68, 15.6f, Mathf.PI), ("tarik", "Puhu Tarık", 207.6f, 36.2f, -1.2f), ("riza", "Kırmızı Rıza", -61, 122, Mathf.PI), ("midye", "Midyeci Kaptan", 90.4f, 121.4f, Mathf.PI) };
        static int zincir, ziyaret, red; static Nesne agizN; static readonly Vector3 AGIZ = new Vector3(0, 1.528f, .153f);
        public static void Kur()
        {
            foreach (var (id, ad, x, z, a) in LISTE) Ekle(id, ad, Insan.Kisi[id], x, z, a); OzellikKur(); EsyaKur();
            Olay.Dinle("oyunBasladi", () => { sahneKisi = null; ilerliyor = false; etkin = null; etkinYazi = null; lafAra = 2; foreach (var k in hepsi.Values) { k.x = k.ilkX; k.z = k.ilkZ; k.y = Zemin(k.x, k.z); k.yon = k.bakYon = k.ilkYon; k.poz = Poz.Bekle; k.ayar = default; k.gizli = k.sahipli = k.konusuyor = k.ilgi = false; k.lafT = k.selamT = k.konusT = 0; k.n.Koy(k.x, k.y, k.z, k.yon); } });
            Olay.Dinle("ziyaret", () => ziyaret++); DenemeKur();
        }
        /// Yeni kişi ve konuşma noktası ekler (çete üyesi, müşteri…). engel: içinden geçilmesin.
        public static Kisi Ekle(string id, string ad, Gorunus g, float x, float z, float yon, bool engel = true)
        {
            var k = new Kisi { id = id, ad = ad, x = x, z = z, y = Zemin(x, z), yon = yon, bakYon = yon, ilkX = x, ilkZ = z, ilkYon = yon, s = new Iskelet(), etiketV = ad + " ile konuş", sira = hepsi.Count }; int t = 17; foreach (char c in id) t = (t * 31 + c) & 0x3ff; k.tohum = t; k.adimNo = t % 7; k.ayakF = () => Tepe(k) - Vector3.up * 1.98f;
            k.n = new Nesne(ad, Insan.Ag(g), k.s.m); k.n.Koy(x, k.y, z, yon); if (hepsi.TryGetValue(id, out var e)) Sil(e); hepsi[id] = k; if (engel) k.engel = DaireEkle(x, z, .3f, k.y + 1.8f);
            noktalar.Add(new Nokta { x = x, z = z, r = 2.5f, kisi = k, yazi = () => { if (k.gizli || k.sahipli || k.konus == null) return null; var y = k.etiket != null ? k.etiket() : k.etiketV; return y == null ? null : Oyuncu.mod == Mod.Motor ? "İn ve konuş" : y; }, sahne = () => Sahne(k, k.konus()) }); return k;
        }
        /// Sonradan eklenen kişiyi kaldırır (engeli ve konuşma noktasıyla birlikte).
        public static void Sil(string id) { if (hepsi.TryGetValue(id, out var k)) { hepsi.Remove(id); Sil(k); } }
        static void Sil(Kisi k) { k.n.Sil(); k.esya?.Sil(); if (k.engel != null) k.engel.ust = -999; noktalar.RemoveAll(n => n.kisi == k); if (etkin?.kisi == k) etkin = null; }
        static Vector3 KafaNokta(Kisi k, float h) => k.n.t.TransformPoint(Insan.KemikNokta(k.s.m, Insan.KAFA, new Vector3(0, h, 0)));
        /// Başının tepesi (dünya konumu; oturuyorsa alçalır).
        public static Vector3 Tepe(Kisi k) => KafaNokta(k, 1.95f);
        public static Vector3 Yuz(Kisi k) => KafaNokta(k, 1.66f);

        // ---- Sahne: aynı anda tek konuşma sahnesi; içeride hata olsa da kilit ve kamera geri döner
        static bool ilerliyor;
        /// Konuşma sahnesi: kamera omuz üstüne geçer, oyuncu kilitlenir, bitince geri döner.
        public static IEnumerator Sahne(Kisi k, IEnumerator ic)
        {
            if (sahneKisi != null) { if (!ilerliyor) { red++; Debug.Log("[kişi] sahne sürüyor, " + k.id + " beklesin"); yield break; } var e = sahneKisi; SahneAc(k); yield return ic; SahneAc(e); yield break; }   // sahnenin içinden çağrılırsa yalnızca kamera öbür kişiye geçer
            int m0 = G.mesgul, p0 = Arayuz.pencereler.Count; bool hata = false; G.kilit = true; sahneKam = true; SahneAc(k); yakT = 1.1f; Olay.Yay("ziyaret", k.id); var yg = new Stack<IEnumerator>(); if (ic != null) yg.Push(ic);
            while (yg.Count > 0)
            {
                object c = null; bool var_ = false; ilerliyor = true; try { var_ = yg.Peek().MoveNext(); if (var_) c = yg.Peek().Current; } catch (Exception e) { Debug.LogException(e); hata = true; } ilerliyor = false;
                if (hata) break; if (!var_) { yg.Pop(); continue; } if (c is IEnumerator i) { yg.Push(i); continue; } yield return c;
            }
            if (hata) { foreach (var i in yg) try { (i as IDisposable)?.Dispose(); } catch (Exception e) { Debug.LogException(e); } Konusma.Kes(); while (Arayuz.pencereler.Count > p0) Arayuz.pencereler[Arayuz.pencereler.Count - 1].Kapat(); if (G.mesgul > m0) G.mesgul = m0; }
            sahneKisi = null; G.kilit = false; Oyuncu.hedefYon = null; Kamera.SahneBit();
        }
        static void SahneAc(Kisi k) { sahneKisi = k; sahneT = 0; KameraSec(k); KameraSur(0); }

        // ---- Sahne kamerası: konuşanın çevresindeki adaylardan önü açık, oyuncunun kafasının yüzü örtmediği, son seferkinden farklı olanı seçer
        static readonly float[] KF = { 30, -30, 44, -44, 60, -60, 17, -17 }, KU = { 2.75f, 2.3f, 1.85f }; static float kA, kD, sahneT, yakT; static Vector3 yuz;
        static float Dog(float px, float pz, Vector3 a, Vector3 b) { float dx = b.x - a.x, dz = b.z - a.z, t = Kis(((px - a.x) * dx + (pz - a.z) * dz) / Mathf.Max(.001f, dx * dx + dz * dz), 0, 1); return Hip(px - a.x - dx * t, pz - a.z - dz * t); }
        static void KameraSec(Kisi k)
        {
            var y = Yuz(k); float al = Mathf.Atan2(Oyuncu.x - k.x, Oyuncu.z - k.z), l = Kis(G.Uzak(k.x, k.z), 1.25f, 2.05f), en = -1e9f, hy = Mathf.Atan(Mathf.Tan(24 * Mathf.Deg2Rad) * Oyun.kam.aspect) * Mathf.Rad2Deg; int eni = 0; bool dik = Arayuz.dikey; var ob = new Vector3(k.x + Mathf.Sin(al) * l, Oyuncu.y + (Oyuncu.mod == Mod.Motor ? 1.4f : 1.64f), k.z + Mathf.Cos(al) * l);
            for (int i = 0; i < KF.Length; i++) for (int j = 0; j < KU.Length; j++)
                {
                    float a = al + KF[i] * Mathf.Deg2Rad, D = KU[j] * (dik ? 1.06f : 1), pu = -j * .7f - Mathf.Abs(Mathf.Abs(KF[i]) - 34) * .022f + G.Ras(0, .7f); var p = new Vector3(k.x + Mathf.Sin(a) * D, 0, k.z + Mathf.Cos(a) * D); p.y = Mathf.Max(y.y + k.kamH, Zemin(p.x, p.z) + .5f);
                    if (Isin(y, p) < .995f) pu -= 30; float t = Vector3.Angle(y - p, ob - p), ro = Mathf.Atan(.25f / Vector3.Distance(ob, p)) * Mathf.Rad2Deg, yr = Mathf.Atan(.2f / D) * Mathf.Rad2Deg; if (t < ro + yr + 3) pu -= 9; if (t - ro < hy) { if (ro > 12) pu -= (ro - 12) * .4f; if (!dik && t > hy * .5f) pu += 1.1f; }
                    if (YolUzak(p.x, p.z) < 3.1f) pu -= 1.6f; if (i == k.sonKare) pu -= 2.4f; if (Motor.Var && Oyuncu.mod != Mod.Motor && Dog(Motor.x, Motor.z, y, p) < .7f) pu -= 1.4f;
                    foreach (var q in hepsi.Values) if (q != k && !q.gizli && Mathf.Abs(q.x - k.x) < 6 && Dog(q.x, q.z, y, p) < .45f) pu -= 5; foreach (var q in Dunya.agaclar) if (Mathf.Abs(q.x - k.x) < 6 && Mathf.Abs(q.y - k.z) < 6 && Dog(q.x, q.y, y, p) < .5f) pu -= 5;
                    if (pu > en) { en = pu; eni = i; kA = a; kD = D; }
                }
            k.sonKare = eni; yuz = y;
        }
        static void KameraSur(float dt)
        {
            var k = sahneKisi; if (k == null) return; sahneT += dt; if (yakT > 0 && Oyuncu.mod == Mod.Yaya) { yakT -= dt; Yaklas(k); }
            if (!sahneKam || (sahneT > 1.4f && !(Konusma.acik && (Konusma.konusan == k || Konusma.konusan == null)))) return; yuz = Vector3.Lerp(yuz, Yuz(k), 1 - Mathf.Exp(-dt * 4)); var kam = Oyun.kam;
            float D = kD * (1 - .11f * Mathf.SmoothStep(0, 1, sahneT / 8)); var p = new Vector3(k.x + Mathf.Sin(kA) * D, 0, k.z + Mathf.Cos(kA) * D); p.y = Mathf.Max(yuz.y + k.kamH, Zemin(p.x, p.z) + .5f); var d = yuz - p; float L = d.magnitude, a0 = Mathf.Atan2(d.x, d.z), e0 = d.y / L;
            // yüz, kutudan artan alanın ortasına düşsün: hedef ekran noktasından kameranın bakış açısını geri hesapla
            var b = Konusma.BosAlan(); float tv = Mathf.Tan(kam.fieldOfView * .5f * Mathf.Deg2Rad), nx = b.center.x * 2 - 1, ny = (b.y + b.height * .55f) * 2 - 1; if (!Arayuz.kisa && !Arayuz.dikey) nx -= .13f * Mathf.Sign(Mathf.Cos(a0) * (Oyuncu.x - p.x) - Mathf.Sin(a0) * (Oyuncu.z - p.z)); float u = nx * tv * kam.aspect, v = ny * tv;
            float te = Mathf.Asin(Mathf.Clamp(Mathf.Sqrt(1 + u * u + v * v) * e0 / Mathf.Sqrt(1 + v * v), -1, 1)) - Mathf.Atan(v), ps = a0 - Mathf.Atan2(u, Mathf.Cos(te) - v * Mathf.Sin(te)); Kamera.Sahne(p, p + new Vector3(Mathf.Cos(te) * Mathf.Sin(ps), Mathf.Sin(te), Mathf.Cos(te) * Mathf.Cos(ps)) * L);
        }
        /// Sahne açılırken oyuncu konuşma uzaklığına yürür (uzaksa yaklaşır, burnunun dibindeyse yarım adım geri).
        static void Yaklas(Kisi k) { float dx = k.x - Oyuncu.x, dz = k.z - Oyuncu.z, u = Mathf.Max(.01f, Hip(dx, dz)), h = u > 2.1f ? 2.6f : u < 1.15f ? -1.3f : 0; Oyuncu.hedefYon = Mathf.Atan2(dx, dz); if (h == 0) { if (sahneT > .5f) yakT = 0; return; } Oyuncu.vx = dx / u * h; Oyuncu.vz = dz / u * h; }

        // ---- Etkileşim
        /// Yakındaki noktayı seçer; E'ye basılınca çalıştırır. F: motora bin.
        public static void Etkilesim()
        {
            if (!G.OyuncuOzgur || Oyuncu.mod == Mod.Dusme || Oyuncu.sirt != null || Silah.nisan || Halay.Aktif || Mac.Aktif) { etkin = null; etkinYazi = null; return; } if (Oyuncu.MotorYakin && Girdi.Bas(Tus.Bin)) { etkin = null; etkinYazi = null; Oyuncu.Bin(); return; }
            bool mo = Oyuncu.mod == Mod.Motor, inilir = mo && Mathf.Abs(Motor.hiz) < 3 && !IsTaksi.yolcuVar && G.isAdi != "yaris"; if ((G.kare & 3) == 0 || etkin == null || Girdi.Bakti(Tus.Etk) || !Uygun(etkin, mo, inilir, out _)) SecYap(mo, inilir);
            if (etkin == null || !Girdi.Bas(Tus.Etk)) return; var n = etkin; etkin = null; etkinYazi = null; if (mo && !n.motorda && !Oyuncu.In()) return;
            try { if (n.sahne != null) Oyun.Baslat(n.sahne()); else n.fn?.Invoke(); } catch (Exception e) { Debug.LogException(e); }
        }
        static bool Uygun(Nokta n, bool mo, bool inilir, out float d)
        {
            d = 1e9f; if (n.ic != G.icerde) return false; bool inip = mo && !n.motorda; if (inip && (!inilir || n.kisi == null)) return false; float r = n.r + (inip ? 1 : 0) + (n == etkin ? .25f : 0); d = n.kisi != null ? G.Uzak(n.kisi.x, n.kisi.z) : G.Uzak(n.x, n.z); return d < r;
        }
        static void SecYap(bool mo, bool inilir)
        {
            Nokta en = null; string eny = null; float e = 1e9f; for (int i = 0; i < noktalar.Count; i++)
            {
                var n = noktalar[i]; if (!Uygun(n, mo, inilir, out float d)) continue; float dx = (n.kisi != null ? n.kisi.x : n.x) - Oyuncu.x, dz = (n.kisi != null ? n.kisi.z : n.z) - Oyuncu.z, a = Mathf.Atan2(dx, dz), f = Mathf.Min(Mathf.Abs(AciFark(Oyuncu.yon, a)), Mathf.Abs(AciFark(Kamera.yaw, a)));
                bool arka = f > 1.85f && d > .8f; if (arka && n.kisi != null && d > 2) continue; float p = d + f * .45f + (arka ? 3 : 0) - (n == etkin ? .35f : 0) + (n.zayif ? 9 : 0); if (p >= e) continue;   // arkadaki ancak önde kimse yokken; etkin olan küçük bir üstünlükle titremez
                string y = null; try { y = n.yazi?.Invoke(); } catch (Exception x) { Debug.LogException(x); } if (y == null) continue; e = p; en = n; eny = y;
            }
            etkin = en; etkinYazi = eny;
        }

        // ---- Canlılık
        static float lafAra;
        static bool AyarBos(in PozAyar o) => o.hiz == 0 && o.gaz == 0 && o.teker == 0 && o.yatis == 0 && o.don == 0 && o.q == 0 && o.y == 0 && !(o.tepsi || o.ayak || o.selam || o.korku || o.icer || o.kol || o.sol);
        public static void Adim(float dt)
        {
            lafAra -= dt; bool agizV = false; foreach (var k in hepsi.Values)
            {
                float u = G.Uzak(k.x, k.z); bool ac = !k.gizli && !G.icerde && u < 120; k.n.Acik = ac; bool kg = ac && u < 6 && !Kamera.sahnede && !k.konusuyor && (Oyun.kam.transform.position - new Vector3(k.x, k.y + 1.45f, k.z)).sqrMagnitude < 1.6f; if (kg != k.kamGizli) { k.kamGizli = kg; if (k.cizer == null) k.cizer = k.n.go.GetComponent<MeshRenderer>(); k.cizer.enabled = !kg; } if (k.engel != null) k.engel.ust = ac && Mathf.Abs(k.x - k.ilkX) + Mathf.Abs(k.z - k.ilkZ) < .6f ? k.y + 1.8f : k.gizli || ac ? -999 : k.engel.ust; if (!ac || k.sahipli) { if (k.esya != null) k.esya.Acik = false; k.hazir = true; continue; }
                k.birik += dt; k.lafT -= dt; int kad = k == sahneKisi || u < 6 ? 1 : u > 45 || !k.n.Gorunuyor ? 9 : u > 18 ? 3 : 1; if ((G.kare + k.sira) % kad != 0) continue; float d = k.birik; k.birik = 0;   // uzaklığa göre üç kademe
                float ha = Mathf.Atan2(Oyuncu.x - k.x, Oyuncu.z - k.z); bool e = k.ilgi; k.ilgi = u < (e ? 5.2f : 4.5f) && Oyuncu.mod != Mod.Dusme; if (k.ilgi && !e) { if (k.cana) k.selamT = 1.5f; k.adimT = Mathf.Min(k.adimT, 2.5f); }
                float h = k.ilgi || k.konusuyor ? ha : k.yon; if (k.oturur) h = k.yon + Mathf.Clamp(AciFark(k.yon, h), -.5f, .5f); k.bakYon += AciFark(k.bakYon, h) * (1 - Mathf.Exp(-d * 5)); if (u < 6.5f) LafAt(k, u);
                if (u < 60)
                {
                    bool hz = k.poz != Poz.Bekle || !AyarBos(k.ayar); if (hz != k.hazir) { k.hazir = hz; Array.Copy(k.s.m, k.can.eski, Insan.KEMIK); k.gecis = .22f; }
                    k.selamT -= d; k.konusT -= d; k.adimT -= d; if (k.adimT <= 0) { k.adimNo = (k.adimNo + 1) % k.dongu.Length; k.adimT = k.dongu[k.adimNo].sn * G.Ras(.8f, 1.25f); }
                    bool soz = k.konusuyor ? Konusma.akiyor && Konusma.konusan == k : k.konusT > 0; var hal = k.konusuyor ? (k.dongu[0].h == KisiCan.Hal.Kol ? KisiCan.Hal.Kol : KisiCan.Hal.Dur) : k.selamT > 0 ? KisiCan.Hal.Selam : k.ilgi && k.dongu[k.adimNo].h == KisiCan.Hal.Uyukla ? KisiCan.Hal.Kasi : k.dongu[k.adimNo].h;
                    if (hz) k.s.Uygula(k.konusuyor && k.poz == Poz.Bekle ? Poz.Konus : k.poz, d, k.ayar); else k.can.Uygula(hal, d, k.oturur, soz ? k.el : 0, AciFark(k.bakYon, ha), k.konusuyor ? 1 : u < 7 ? .8f : 0, k.konusuyor, k.s.m);
                    if (k.gecis > 0) { k.gecis -= d; float w = Mathf.Clamp01(k.gecis / .22f); for (int i = 0; i < Insan.KEMIK; i++) { Matrix4x4 a = k.s.m[i], b = k.can.eski[i]; for (int q = 0; q < 16; q++) a[q] += (b[q] - a[q]) * w; k.s.m[i] = a; } }
                    if (k.esya != null) { bool v = u < 26 && !hz && (!k.esyaOku || hal == KisiCan.Hal.Oku || hal == KisiCan.Hal.Uyukla); v &= !k.kamGizli; k.esya.Acik = v; if (v) { k.esya.Koy(k.x, k.y, k.z, k.bakYon); k.esya.Yaz(d); } }
                    if (soz && k.konusuyor && Konusma.agiz > .05f) { agizV = true; agizN.Acik = true; agizN.m[Insan.KAFA] = k.s.m[Insan.KAFA] * Matrix4x4.TRS(AGIZ, Quaternion.identity, new Vector3(1 - Konusma.agiz * .22f, Konusma.agiz, 1)) * Matrix4x4.Translate(-AGIZ); agizN.Koy(k.x, k.y, k.z, k.bakYon); agizN.Yaz(d); }
                    k.n.Yaz(d);
                }
                k.n.Koy(k.x, k.y, k.z, k.bakYon);
            }
            if (!agizV) agizN.Acik = false; KameraSur(dt);
        }
        /// Laf koşulu: s sabah, g gece, b vade geldi/geçti, c motor kilitlendi, t borç bitti, z zengin, f parasız, a aç, u uykusuz, r rütbe ≥ Birader, 0 yeni yetme, d Defne'yle yakın, m motorda, y zabıta peşinde, k kuşu var
        public static bool Kosul(char c)
        {
            var k = G.k; float s = k.saat; switch (c)
            {
                case 's': return s >= 6 && s < 10.5f; case 'g': return s >= 21 || s < 5.5f; case 'b': return !Borc.Bitti && !k.borc.cekildi && Borc.KalanGun <= 0; case 'c': return Motor.Cekik; case 't': return Borc.Bitti; case 'z': return k.para >= 2000; case 'f': return k.para < 40;
                case 'a': return k.tok < 30; case 'u': return k.uyku < 30; case 'r': return G.Rutbe(k.itibar) >= 3; case '0': return G.Rutbe(k.itibar) == 0; case 'd': return k.defne.asama >= 2; case 'm': return Oyuncu.mod == Mod.Motor; case 'y': return Zabita.Yildiz >= 1; case 'k': return k.kus.kuslar.Count > 0; default: return true;
            }
        }
        static int Agirlik(Kisi k, int i) { string s = k.laflar[i]; if (i == k.sonLaf || (k.lafMaske >> i & 1) != 0) return 0; return s.Length > 2 && s[1] == '|' ? (Kosul(s[0]) ? 3 : 0) : 1; }
        static void LafAt(Kisi k, float u)
        {
            if (k.lafT > 0 || lafAra > 0 || k.laflar == null || k.konusuyor || !G.OyuncuOzgur || G.isAdi == "yaris" || G.isAdi == "kavga" || Oyuncu.mod == Mod.Dusme || u > (Oyuncu.mod == Mod.Motor ? 6.5f : 4.6f) || Oyuncu.hiz > 9 || Konusma.BalonVar(k.ayakF())) return;
            for (int tur = 0; tur < 2; tur++)
            {
                int t = 0; for (int i = 0; i < k.laflar.Length; i++) t += Agirlik(k, i); if (t == 0) { k.lafMaske = 0; continue; } int z = UnityEngine.Random.Range(0, t); for (int i = 0; i < k.laflar.Length; i++) { z -= Agirlik(k, i); if (z >= 0) continue; string s = k.laflar[i]; if (s.Length > 2 && s[1] == '|') s = s.Substring(2); k.sonLaf = i; k.lafMaske |= 1u << i; k.lafT = 40; lafAra = 3.2f; k.konusT = 1.4f; Konusma.Balon(k, s, 3); Ses.Mirilti(k.tohum, Mathf.Min(1.2f, s.Length * .018f)); return; }
            }
        }
        static void OzellikKur()
        {
            void O(string id, int renk, int yazi, float kamH, float el, bool cana, (KisiCan.Hal, float)[] d, params string[] l) { var k = hepsi[id]; k.renk = Arayuz.H(renk); k.yazi = Arayuz.H(yazi); k.kamH = kamH; k.el = el; k.cana = cana; k.dongu = d; k.laflar = l; if (id == "sevim" || id == "defne") k.tohum += 1000; }   // tohum ≥ 1000: kadın sesi
            const KisiCan.Hal Dur = KisiCan.Hal.Dur, Kol = KisiCan.Hal.Kol, Sil = KisiCan.Hal.Sil, Say = KisiCan.Hal.Say, Oku = KisiCan.Hal.Oku, Uyu = KisiCan.Hal.Uyukla, Hav = KisiCan.Hal.Havlu, Gok = KisiCan.Hal.Gok, Sel = KisiCan.Hal.Selam, Dud = KisiCan.Hal.Duduk, Tez = KisiCan.Hal.Tezgah, Ovu = KisiCan.Hal.Ovus, Kas = KisiCan.Hal.Kasi, Ger = KisiCan.Hal.Gerin, Sa = KisiCan.Hal.Saat;
            O("kadir", 0x5b1f2a, 0xffd97a, -.2f, .8f, false, new[] { (Kol, 4f), (Say, 8f), (Sa, 2.4f), (Say, 6f) }, "Selam faizsiz, gerisi faizli.", "Ben kimseyi sıkıştırmam. Takvim sıkıştırır.", "Bu yeleğin dört cebi var. Biri seninki.", "Kumbaramın kulağı var, para sesini duyar.", "b|Vade geldi. Ben zaten buradayım.", "b|Geciken borç hamur gibidir, kabarır.", "z|Cebin şişmiş. Şişlik tehlikelidir, indirelim.", "f|Cebinden rüzgâr sesi geliyor evladım.", "c|Kilidinin anahtarı bende misafir. Çayını bile veriyorum.", "t|Borcun bitti. Konuşacak konumuz da bitti, üzüldüm.", "g|Gece para sayılmaz derler. Fısıltıyla sayıyorum.", "r|Sana abi diyorlarmış. Taksite de saygı bekleriz.", "0|Yeni yüz, taze borç. Hoş geldin.");
            O("nuri", 0xb3261e, 0xfff3d6, .1f, .9f, false, new[] { (Oku, 7f), (Uyu, 8.8f), (Kas, 2f), (Oku, 6f), (Ger, 2.6f) }, "Veresiye yok. Selam peşin.", "Uyumuyordum. Göz kapaklarımı dinlendiriyordum.", "Bulmacayı sen çöz, kalemi ben satayım.", "Ekmek taze. Dünkü de tazeydi, dün.", "s|İlk müşteriyle pazarlık yapmam. Sonuncuyla da.", "g|Kapatıyorum diyeli iki saat oldu.", "f|Paran yoksa vitrine bak, bedava. Camı elleme.", "r|Sana veresiye defteri açtım. Boş dursun, hoş duruyor.", "a|Karnının sesine kedi kaçtı. Bir bisküvi al.", "0|Seni çıkaramadım. Aynaya doğru yürü, bakayım.");
            O("cemal", 0x7a2f16, 0xffe2a8, .1f, 1, true, new[] { (Sil, 9f), (Dur, 2f), (Sil, 6.5f), (Ger, 2.8f) }, "Çay demini aldı, sen hâlâ almadın.", "Bu bardağı üç gündür siliyorum. Leke değil, desenmiş.", "Açık çay isteyeni kapıdan çeviririm. Kapı yok, yine çeviririm.", "Semaver dedemden kaldı. Fokurtusu da onun.", "g|Gece çayı uyku kaçırır. Kaçanlar burada toplanıyor.", "s|Sabahın ilk bardağı bu. Kaşık bile uyanmadı.", "b|Kadir seni sordu. Çayını karıştıra karıştıra sordu.", "u|Gözlerin çay tabağı gibi olmuş. Bir demli şart.", "r|Abi çayın hazır. Parası da hazırsa tamamız.", "0|Adını bilmiyorum daha. Çayını biliyorum, demli.");
            O("fikret", 0x1d5b86, 0xffffff, .1f, 1.1f, true, new[] { (Hav, 4.5f), (Dur, 3f), (Kol, 4f), (Hav, 3f), (Kas, 1.8f) }, "Saçın bana bir şey diyor. İmdat diyor.", "Dedikodu yapmam. Haber geçerim.", "Dün birini tıraş ettim, aynada kendine selam verdi.", "Kulak üstü mü, hayat üstü mü alayım?", "g|Bu saatte tıraş olanın ya düğünü vardır ya derdi.", "z|Taze para kokusu aldım. Kolonya tutayım.", "r|Adın dükkânda geçti. Üç yıkamada çıkmaz artık.", "d|Defne seni sormuş. İyi çocuktur dedim, idare et.", "0|Yeni müşterinin kulağı kızarır. Korkma, saymayı biliyorum.");
            O("sevim", 0x0f6b63, 0xfff6e0, .06f, 1.1f, true, new[] { (Dur, 3f), (Sel, 2.2f), (Tez, 5f), (Kol, 3.5f) }, "Gel kuzum, tost makinesi ısındı.", "Fincanı kapat, falına bakayım. Kapatmazsan da bakarım.", "Zayıflamışsın. Zayıflamadıysan da otur, ye.", "Falında yol var. Normal, sokaktasın.", "a|Yüzün solmuş yavrum. O yüze menemen yakışır.", "s|Kahvaltı öğlene kadar, laf akşama kadar.", "g|Bu saatte aç gezilmez, tok gezilir.", "d|Pencere kenarını size ayırdım. Defne'nin haberi yok daha.", "b|Kadir geçti, bir kaşı çatıktı. Onu sen çatmışsın.", "r|Hesabı sonra konuşuruz dedim. Konuşuruz, ödersin.");
            O("defne", 0x2f7f6b, 0xffffff, .05f, .7f, false, new[] { (Dur, 5f), (Sa, 2f), (Dur, 4f), (Kol, 4f), (Sel, 1.8f) }, "Kediler seni onayladı. Ben hâlâ düşünüyorum.", "Müdür bugün huysuz. Yani bugün de.", "Bir serçe getirdiler. Kanadı iyi, morali bozuk.", "Sokak kedisi diye bir şey yok. Evi büyük kedi var.", "m|Kaskın nerede? Kafanın yedek parçası yok.", "g|Geç oldu. Kediler evine döndü, çoğu benim evime.", "s|Kahvemi içmeden kimseyi sevmem. Kediler hariç.", "y|Zabıta seni arıyormuş. Ben kedi arıyorum, fark bu.", "r|Herkes sana abi diyor. Ben demem, bil.", "d|Bu akşam gün batımı güzel olacakmış. Bilgi olsun.");
            O("selami", 0xb85a0e, 0xffffff, .1f, 1.2f, true, new[] { (Tez, 5f), (Kol, 4f), (Kas, 2f), (Ovu, 3f), (Sel, 2f) }, "İkinci el ama birinci kalite. Üçüncü sahibi olursun.", "Bu koltuk antika. Dün antika oldu.", "Pazarlık yapalım. Ben ağlarım, sen gülersin.", "Sehpanın üç ayağı var ama karakteri sağlam.", "z|Cebin dolu, evin boş. Burada bir hikâye görüyorum.", "f|Koltuğu denemek bedava. Beş dakika.", "g|Gece indirimi var. Çizikler gece görünmüyor.", "r|Senin oturduğun sandalyeyi iki katına satarım artık.", "0|Yeni taşındın galiba. Boş ev yankı yapar, bilirim.");
            O("ramazan", 0xa31621, 0xffe9a8, .1f, 1.1f, true, new[] { (Ovu, 5f), (Tez, 5f), (Kol, 3f), (Sel, 2f) }, "Döner dönüyor. Dünya da ondan öğrendi.", "Acılı mı, acısız mı? Yüzünden okuyorum, acılı.", "Turşu ikram. Turşunun suyu ticari sır.", "Dönmezse para yok dedim, döndü. Para yine yok.", "a|Karnının sesini usta sandım, cevap verdim.", "g|Gece dürümü ayrıdır. Şahidi olmaz.", "s|Sabah döner yenmez diyorlar. Döner bunu bilmiyor.", "r|Abiye çift lavaş. Tek lavaş yakışmaz.", "f|Paran yoksa kokusu bedava. Derin çek.");
            O("naim", 0x2c6e2f, 0xffffff, .1f, 1.3f, true, new[] { (Tez, 6f), (Sel, 2.4f), (Kol, 3f), (Tez, 4f) }, "Seçme diyorum, hepsi seçme! Ben seçtim.", "Karpuz kabak çıkarsa kabak diye satarım.", "Domatesi sıkma, elini uzat, tanışın.", "Maydanoz ikram. Lafı yumuşatır.", "s|Sabah hale gittim. Halimi hatırımı soran olmadı.", "g|Patlıcanlar uyudu, sessiz konuş.", "a|Rengin limon gibi. Al bir elma, denge olsun.", "b|Kadir geçti. Üzümleri tek tek saydı.", "r|Abiye kasanın üstünden değil, gönlümden.");
            O("dursun", 0x355d7c, 0xffffff, .08f, .9f, false, new[] { (Gok, 9f), (Dur, 2f), (Gok, 6f), (Sel, 2f) }, "Şşş. Yukarıda toplantı var.", "Şu takla atan benimki. Şımarık, alkış bekliyor.", "Kuş giderse küsme. Yemi bitince döner.", "Hava güzel. Kuşlar onayladı.", "g|Kuşlar tünedi. Ben de boynumu indireyim.", "s|Önce horoz uyanır, sonra ben. Bazen yarışıyoruz.", "k|Senin kuş sana selam söyledi. Kendi dilinde.", "r|Adın göklerde geçiyor. Güvercinler dedikoducu.", "0|Yavaş yürü, kuşlar yabancı ayak sevmez.");
            O("hayri", 0xe0a11b, 0x1f1a14, .3f, 1, true, new[] { (Dur, 7f), (Sa, 2.4f), (Dur, 5f), (Kas, 2f), (Kol, 5f) }, "Otur evladım. Motor durur, laf yürür.", "Kırk yıldır bu sandalyedeyim. Sandalye emekli oldu, ben çalışıyorum.", "Telefon çalmıyor. Demek herkes yerinde memnun.", "Kask bizden, dua sizden.", "m|Rölantisi öksürüyor garibin. Ihlamur ver.", "c|Motorsuz kalmışsın. Ayakkabının tabanına sağlık.", "g|Gece müşterisi az konuşur, çok bahşiş verir.", "s|Sabah motor nazlı olur. Önce hâlini hatırını sor.", "r|Senin yaşında ben de efsaneydim. Kimse duymadı.", "y|Zabıta seni sordu. Görmedim dedim, gözlüğüm yoktu."); hepsi["hayri"].oturur = true;
            O("duran", 0xb5303a, 0xfff4e0, .1f, 1, false, new[] { (Kol, 5f), (Tez, 5f), (Kas, 2f) }, "Dum teka dum tek! Dizlerin nerede senin?", "Zurnacı düğüne kaçtı, ağzımla idare ediyorum.", "Bu davul üç düğün, bir boşanma gördü.", "Komşu cam açtı, demek ki ses gidiyor.", "z|Cebin şişkin, alnına yapıştıralım.", "g|Gece çalmam. Çalarsam da duymadım de.");
            O("sakir", 0x3f5a3a, 0xf3ead4, .1f, .85f, false, new[] { (Sil, 7f), (Kol, 4f), (Tez, 4f), (Kas, 2f) }, "Şarjörü çıkar, öyle selam ver.", "Yan tarafta poligon var. Tahtalar kimseyi dava etmez.", "Av mevsimi değil. Av da yok zaten, kedi var.", "Barut kokusunu severim, parfüm niyetine.", "z|Cebin dolu. Roketatara bakar mısın, bakma.", "f|Paran yoksa parmağınla dıkşın yap, bedava.", "y|Zabıtayı buraya getirme, vitrin yeni silindi.");
            O("ekrem", 0x2f4f86, 0xffffff, .1f, 1.1f, false, new[] { (Sil, 6f), (Tez, 5f), (Kas, 2f), (Kol, 4f) }, "O egzoz değil, boğaz ağrısı. Getir bakayım.", "On üçlük anahtar yine kayıp. On dörtlük üzülüyor.", "Elim yağlı, tokalaşmayalım. Gönülden tokalaştık.", "Vida arttıysa motor hafiflemiştir.", "m|Motorun beni görünce titredi. Sağlıklı titreme değil bu.", "c|Motor yok, sen varsın. Sana egzoz takamam.", "z|Paran var, motorun boynu bükük. Yazık değil mi?", "g|Gece çalışırım. Komşular da benimle çalışır, mecburen.", "r|Motorunu sesinden tanıyorlar. Eserim sokakta geziyor.");
            O("saban", 0x24406e, 0xffffff, -.08f, .9f, false, new[] { (Kol, 5f), (Dud, 2.2f), (Dur, 3f), (Sa, 2.4f), (Dud, 2.2f) }, "Düdüğüm yeni. Denemek için sebep arıyorum.", "Ceza yazmayı sevmem. Kalemim seviyor.", "Tutanak tuttum: Hava açık, mahalle şüpheli.", "Kaldırım yayanındır. Yayalar da benim.", "m|O motorun farı, kornası, vicdanı çalışıyor mu?", "y|Seni birine benzettim. Kendine.", "g|Gece devriyesi. Kediler kurala uyuyor, örnek al.", "s|Günaydın. Günün ilk uyarısı bedava.", "r|Unvanın büyümüş. Benimki hâlâ düdük kadar.", "0|Seni deftere yazmadım daha. Yerini ayırdım.");
            O("tarik", 0x4b3577, 0xfff3d6, -.18f, .55f, false, new[] { (Kol, 7f), (Dur, 3f), (Kol, 6f), (Ovu, 3f) }, "Baykuş gece öter, gündüz dinler. Dinliyorum.", "Gözlük karanlık için değil. Karanlık gözlük için.", "Burası boş arsa değil. Biz varız, dolu.", "Ateşe bak. O da kimseye hesap vermiyor.", "g|Gece bizim mesaimiz. Kart basmıyoruz.", "s|Sabah mı oldu? Bana haber verilmedi.", "m|Motorunun sesi ürkek. Biraz gece görmesi lazım.", "y|Zabıtayı peşinden getirme. Varilin başı dolu.", "r|Adın varilin başında geçti. İyi geçti.", "0|Kimsin? Cevap verme, öğreniriz.");
            O("riza", 0x8f1a20, 0xfff3d6, -.18f, .9f, false, new[] { (Kol, 6f), (Ovu, 3f), (Kol, 5f), (Sa, 2.2f) }, "Kask kırmızı, bıyık siyah. Gerisi teferruat.", "Kaskımı çıkarmam. Saçım gizli bilgi.", "Sahil bizim pistimiz. Martılar bariyer.", "Hız sorulmaz, görülür. Yetişirsen tabii.", "m|O motorla mı geldin? Cesaretini takdir ettim.", "c|Motorun yok, kaskın yok. Sen düpedüz yayasın.", "g|Gece sahil serin. Biz sıcak asfalt severiz.", "y|Arkanda düdük sesi var. Müzik sanmıştım.", "r|Adını duyduk. Kaskın altından zor duyulur, yine de duyduk.", "0|Adın yok, kaskın yok. Yavaş yavaş.");
            O("midye", 0x1f5f8b, 0xffffff, .1f, 1.2f, true, new[] { (Tez, 7f), (Sel, 2f), (Dur, 3f), (Gok, 3f) }, "Limon sık, dünya düzelsin.", "Bir tane yer giderim diyen on yedide duruyor.", "Gemim yok ama kaptanım. Tezgâh zaten su alıyor.", "Martıyla anlaştık. O bakar, ben satarım.", "a|Deniz havası acıktırır. Deniz benden yana.", "g|Gece midyesi sessiz olur. Kabuğuna çekilir.", "s|Kahvaltıda midye yiyen tek müşterimsin. Olacaksın yani.", "f|Midye kabuğu para yerine geçmiyor. Denediler.", "r|Abiye en irisi. Ufaklar büyüsün de gelsin.");
        }
        /// Küçük eşyalar: Emin'in bardağı ve bezi, Kadir'in paraları, Hilmi'nin gazetesi, Fikret'in havlusu, Hayri'nin sandalyesi; konuşanın ağzı.
        static void EsyaKur()
        {
            Vector3 V(float x, float y, float z) => new Vector3(x, y, z); void E(string id, string ad, Yapi y) => hepsi[id].esya = new Nesne(ad, y.Ag(ad, 1.4f), hepsi[id].s.m) { Acik = false }; var a = new Yapi { kemik = Insan.ONR, parlak = .6f }; a.Silindir(-.25f, .75f, .07f, .027f, .036f, .11f, 8, 0xdfe8e6, new Ay { don = V(Mathf.PI / 2, 0, 0) }); a.parlak = 0; a.kemik = Insan.ONL; a.Kutu(.235f, .75f, .06f, .13f, .11f, .04f, 0xf3efe4, new Ay { tx = .8f }); E("cemal", "Bardak", a);
            var p = new Yapi { kemik = Insan.ONR }; p.Kutu(-.21f, .735f, .055f, .18f, .09f, .016f, 0x8fae7c); p.Kutu(-.21f, .735f, .066f, .18f, .09f, .005f, 0xc6d6ad); p.kemik = Insan.ONL; p.Kutu(.2f, .74f, .06f, .17f, .085f, .006f, 0xb4caa0); E("kadir", "Para", p);
            var g = new Yapi { kemik = Insan.GOVDE }; g.At(0, 1.33f, .5f, V(.3f, 0, 0), () => { foreach (int s in new[] { 1, -1 }) g.At(.135f * s, 0, 0, V(0, .16f * s, 0), () => { g.Kutu(0, 0, 0, .27f, .36f, .008f, 0xece6d6); g.Kutu(0, .12f, .007f, .21f, .04f, .004f, 0x3a3632); for (int i = 0; i < 4; i++) g.Kutu(0, .06f - i * .055f, .007f, .21f, .016f, .004f, i == 1 ? 0x8a8478 : 0xb5ae9e); }); }); E("nuri", "Gazete", g); hepsi["nuri"].esyaOku = true;
            var h = new Yapi { kemik = Insan.ONL }; h.Kutu(.255f, .6f, .03f, .12f, .36f, .024f, 0xf7f5f0, new Ay { alt = 0xdfe5e8 }); h.Kutu(.255f, .47f, .03f, .122f, .035f, .027f, 0x1d5b86); E("fikret", "Havlu", h);
            var t = new Yapi(); t.Kutu(0, .37f, 0, .44f, .05f, .42f, 0xa8713f, new Ay { ust = 0xc08a52 }); foreach (int q in new[] { 1, -1 }) { t.Kutu(.18f * q, .18f, .17f, .04f, .36f, .04f, 0x7a5230); t.Kutu(.18f * q, .42f, -.18f, .04f, .84f, .04f, 0x7a5230); } for (int i = 0; i < 2; i++) t.Kutu(0, .6f + i * .15f, -.18f, .34f, .07f, .025f, 0xa8713f); var hy = hepsi["hayri"]; var sn = new Nesne("Sandalye", t.Ag("Sandalye", 1)); sn.Koy(hy.x, hy.y, hy.z, hy.yon); sn.Yaz(0);
            var b = new Yapi { kemik = Insan.KAFA }; b.Kutu(0, 1.528f, .153f, .078f, .052f, .022f, 0x3a1210); b.Kutu(0, 1.545f, .163f, .056f, .013f, .006f, 0xf3ede2); b.Kutu(0, 1.51f, .162f, .042f, .014f, .006f, 0xb85a52); agizN = new Nesne("Agiz", b.Ag("Agiz", 1.4f)) { Acik = false };
        }

        // ---- Deneme komutları: kdene <kişi> <kisa|uzun|dort|uzundort|zincir|hata> · kkisi x z yön · laf <kişi>
        sealed class DenemeHatasi : Exception { public DenemeHatasi() : base("sahne içinde bilerek hata") { } }
        static float YuzDenet() { var k = sahneKisi; if (k == null) return -1; var v = Oyun.kam.WorldToViewportPoint(Yuz(k)); if (v.z <= 0) return 0; var b = Konusma.BosAlan(); float r = .1f / (v.z * Mathf.Tan(Oyun.kam.fieldOfView * .5f * Mathf.Deg2Rad)); return v.y - r > b.yMin - .01f && v.y + r < 1.01f && v.x > b.xMin && v.x < b.xMax ? 1 : 0; }
        static void DenemeKur()
        {
            Test.Deger("sahne", () => sahneKisi != null ? 1 : 0); Test.Deger("yuz", YuzDenet); Test.Deger("zincir", () => zincir); Test.Deger("ziyaret", () => ziyaret); Test.Deger("sahnered", () => red); Test.Deger("etkinkisi", () => etkin?.kisi != null ? etkin.kisi.sira : -1);
            Test.Ekle("kdene", a => { var k = hepsi[a[1]]; Konusma.sinama = true; if (sahneKisi == null) Oyuncu.Isinla(k.x + Mathf.Sin(k.yon) * 1.65f, k.z + Mathf.Cos(k.yon) * 1.65f, k.yon + Mathf.PI); Oyun.Baslat(Sahne(k, DenemeSahne(k, a[2]))); }); Test.Ekle("kkisi", a => { var k = Ekle("deneme", "Deneme Dayı", Insan.Kisi["hayri"], Test.F(a[1]), Test.F(a[2]), Test.F(a[3])); k.konus = () => DenemeSahne(k, "zincir"); }); Test.Ekle("kkisisil", a => Sil("deneme"));
            Test.Ekle("laf", a => { var k = hepsi[a[1]]; k.lafT = lafAra = 0; }); Test.Ekle("hal", a => { var k = hepsi[a[1]]; int i = int.Parse(a[2]); k.adimNo = i % k.dongu.Length; k.adimT = 30; k.lafT = 99; });
        }
        static IEnumerator DenemeSahne(Kisi k, string tur)
        {
            const string UZUN = "Bak evladım, bu mahallede her şeyin bir usulü var. Selam verirsin, çay içersin, borcunu ödersin. Geçen sene biri sırayı şaşırdı: önce çayı içti, sonra selam verdi, borcu hâlâ bende duruyor. Sen öyle yapma. Önce şu motoru kaldırımdan çek, sonra oturur uzun uzun konuşuruz. Zaman dediğin nedir ki, akşama kadar buradayım.";
            if (tur == "kisa") yield return Konusma.Konus(k, "Hoş geldin. Çay demini aldı, sen de otur, bir nefes al."); else if (tur == "uzun") yield return Konusma.Konus(k, UZUN);
            else if (tur == "dort") yield return Konusma.Konus(k, "Raflar darmadağın. Dün gece deprem oldu sandım, meğer bizim çırakmış.", new Secenek("Rafları dizeyim", "45 saniye"), new Secenek("Bir şişe su ver", "15 TL"), new Secenek("Kedi maması al", "9.000 TL", true), "Kolay gelsin.");
            else if (tur == "uzundort") yield return Konusma.Konus(k, UZUN, new Secenek("Tamam, motoru hemen çekiyorum ama çayı demli isterim", "3 saat sonra", true), new Secenek("Borcun bir kısmını şimdi vereyim, kalanını sonra konuşalım", "1.500 TL", G.k.para < 1500), new Secenek("Bana sırayı bir daha anlat, defterime yazacağım", "bedava"), "Benim acelem var, sonra uğrarım.");
            else if (tur == "zincir") { for (int i = 0; i < 3; i++) { yield return Konusma.Konus(k, i == 0 ? "Bir." : i == 1 ? "İki, şaştı." : "Üç, bitti."); zincir++; } } else if (tur == "hata") { yield return Konusma.Konus(k, "Birazdan bir şey kopacak."); G.mesgul++; yield return null; throw new DenemeHatasi(); }
        }
    }
}
