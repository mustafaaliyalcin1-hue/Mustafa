using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Trafikteki araba.
    public class Araba
    {
        public Nesne n; public string tip; public float x, y, z, yon, v, ivme; public bool ozel, siren; public Vector3 Yer => new Vector3(x, y, z);   // ozel: hikâye aracı, trafiğe karışmaz · siren: mavi tepe lambası çakar
        internal Arac.Olcu o; internal bool acik = true, kav, dolmus, gecer, cikisDolu, durdu; internal int no, a, b, c, har, hakD = -1, hakH, yasak = -1, surKare = -9, engelTur;
        internal float t, L, x0, z0, dx, dz, sy, tdur, cizgi = 99, istekT = -1, vm = 8, on, sn, cs = 1, yan, yanH, ya, durus, engelT, kornaT = 1.6f, sok, durT = -1, durSay, birik, aci, don, yunus, yunusV, yatis, yatisV, w, acele, selek, gx, gz, engelL, engelR, zip, zipY; internal Araba engel;
        internal void Sars(float ix, float iz) { yunusV -= (ix * sn + iz * cs) * 9; yatisV -= (ix * cs - iz * sn) * 9; }

        // ---- Özel araç: yolu kendi direksiyonuyla izler (arka dingil yolu, bisiklet modeli)
        readonly Guzergah yol = new Guzergah(); float kac, kacH, kacSay, sinir = 99, eg, geri, tak, yolS; int takN;
        /// Özel aracı yolları izleyerek hedefe sürer; varıp durunca true döner. Her karede çağrılır.
        public bool RotaSur(float hx, float hz, float hizi, float dt)
        {
            surKare = G.kare; float u = Hip(hx - x, hz - z); if (dt <= 0) return u < 1.5f && v < .3f; long ol = Trafik.OlcBas(); float ev = v, ox = x, oz = z;
            if (u < 1.5f || (u < 4 && yol.Bitti && v < .8f)) { v = Mathf.MoveTowards(v, 0, 9 * dt); eg = Mathf.MoveTowards(eg, 0, dt); w = eg * v; yon += w * dt; x += Mathf.Sin(yon) * v * dt; z += Mathf.Cos(yon) * v * dt; ivme = (v - ev) / dt; yol.n = yol.i = 0; Trafik.Ciz(this, dt); Trafik.OlcBit(ol); return v < .3f; }
            float ax = x + sn * o.arka, az = z + cs * o.arka; yol.Izle(ax, az, hx, hz, dt, 1.6f, 3.1f, 14, 3.4f, 3.4f); var p = yol.Ileri(3.4f + Mathf.Abs(v) * .4f); float ex = p.x - ax, ez = p.y - az, l = Mathf.Max(.5f, Hip(ex, ez)), fx = ex / l, fz = ez / l;
            if ((kacSay -= dt) <= 0) { kacSay = .12f; kacH = Kacin.Bul(this, x, z, fx, fz, o.w * .5f, o.l * .5f, Mathf.Abs(v), hx, hz, kac, out sinir); } kac = Mathf.MoveTowards(kac, kacH, dt * 2.2f); if (kac != 0) { float up = Mathf.Max(l, 5); ex = fx * up + fz * kac; ez = fz * up - fx * kac; l = Hip(ex, ez); }
            float al = AciFark(yon, Mathf.Atan2(ex, ez)), aa = Mathf.Abs(al), hed = Mathf.Min(Mathf.Min(hizi, yol.Hiz), Mathf.Min(sinir, Mathf.Sqrt(6 * Mathf.Max(0, u - .4f)) + .4f)); if (aa > .9f) hed = Mathf.Min(hed, 2.6f); if (geri > 0) { geri -= dt; hed = -2.2f; }
            eg = Mathf.MoveTowards(eg, Mathf.Clamp(geri > 0 ? -Mathf.Sign(al) * .3f : 2 * (aa > 1.4f ? Mathf.Sign(al) : Mathf.Sin(al)) / l, -.31f, .31f), dt * 1.3f); v += Mathf.Clamp(hed - v, -8 * dt, 3.4f * dt); w = eg * v; yon += w * dt; sn = Mathf.Sin(yon); cs = Mathf.Cos(yon); ax += sn * v * dt; az += cs * v * dt; x = ax - sn * o.arka; z = az - cs * o.arka;
            for (int q = -1; q <= 1; q += 2) { float r = o.w * .5f - .08f, e = (o.l * .5f - r) * q, px = x + sn * e, pz = z + cs * e, qx = px, qz = pz; if (Carp(ref px, ref pz, r, y + .4f) != default) { x += px - qx; z += pz - qz; v *= 1 - Mathf.Min(1, dt * 2.5f); } }
            float ger = Hip(x - ox, z - oz) / dt; yolS += ger * dt; if (yolS > 12) { yolS = 0; takN = 0; } if (geri <= 0 && ger < .35f && hizi > .8f) tak += dt * (hed > .7f ? 1 : .3f); else tak = Mathf.Max(0, tak - dt);
            if (tak > 1.6f) { tak = yolS = 0; if (++takN < 4) geri = 1.2f; else { takN = 0; for (int k = Mathf.Min(yol.n - 1, yol.i + 4); k < yol.n; k++) { var s = yol.p[k]; if (Trafik.EnYakin(s.x, s.y, 5, this) != null || G.Uzak(s.x, s.y) < 4) continue; var d = yol.p[Mathf.Min(yol.n - 1, k + 1)] - s; if (d != default) yon = Mathf.Atan2(d.x, d.y); x = s.x; z = s.y; v = eg = kac = 0; break; } } yol.n = yol.i = 0; }
            ivme = (v - ev) / dt; Trafik.Ciz(this, dt); Trafik.OlcBit(ol); return false;
        }
        public void Sil() { Trafik.arabalar.Remove(this); n.Sil(); }
    }

    /// Şeritte giden arabalar, kavşak sırası, dolmuş, farlar, oyuncuyla temas. Arabalar arka dingilleriyle şerit–kavis–şerit zincirini izler; sayı ve yer oyuncunun çevresine göre, görünmezken ayarlanır.
    public static class Trafik
    {
        public static readonly List<Araba> arabalar = new List<Araba>();
        const float SER = 1.95f, KR = 7, CIZGI = 7.9f; const int KN = 16;
        static readonly (string tip, int renk)[] CESIT = { ("sedan", 0xb9c4c9), ("taksi", 0xf2b91f), ("hb", 0xc8402f), ("dolmus", 0x2f7fae), ("kamyonet", 0xe8e2d2), ("sedan", 0x7a2f2f), ("hb", 0xe8d08a), ("sedan", 0x3f5f4a), ("taksi", 0xf2b91f), ("hb", 0x4f7fa8), ("sedan", 0xe8e2d2), ("kamyonet", 0x4c6a5a), ("hb", 0x6d5a96), ("sedan", 0x2f3f56), ("kamyonet", 0xb3561e), ("hb", 0x5fa58c) };
        static readonly string[] SOFOR = { "Yürü be birader!", "Ehliyeti çekilişten mi aldın?", "Kardeş burası yol, poz verme yeri değil.", "Selektör yaptım, göz kırptım sandı!", "Kök salma abi, ağaç olacaksın!", "Kornam da yoruldu, ben de.", "Heykelini dikelim, tam da ortaya!", "Dörtlüyü yakar geçerim ha!", "Evde çorba soğuyor, çorba!", "Çekil abi, sinyal bile verdim!", "Park ettin de haberin mi yok?", "Bir adım at, gerisi gelir." };
        static readonly string[] CARPTI = { "Kaportaaam!", "Dur dur, tutanak tutalım! Kalemin var mı?", "Bu çizik eskiden de vardı ama olsun!", "Boyası yeniydi! On sene önce yeniydi!", "Arabanın değil, gönlümün kapısı göçtü.", "Taksiti bitmedi daha, taksiti!", "Sigortan var mı? Benim yok da." }, DOLAS = { "Neyse, ben dolanırım.", "Sen keyfine bak, geçiyorum.", "Yol sende kalsın, ben kaldırımı sevdim." };
        static readonly string[] KORNA = { "Kornana kuvvet!", "Duyduk duyduk, mahalle duydu!", "Tamam gidiyorum, ezme beni!", "Güvercinler kalktı, tebrikler." }, DOLMUS = { "Sahil, sahil! Ayakta yer çok!", "Arkaya doğru ilerleyelim gençler!", "Bir kişi daha alır, nefesinizi tutun.", "Kapıya yaslanma, kapı sana yaslanır!", "Para üstünü inerken alırsınız, inşallah." }, VURMA = { "Arabaya vurma, tek sağlam yeri orası!", "Yavaş! O kapı zaten zor kapanıyor." };
        static readonly int[] HAT = { 13, 23, 33, 43, 44, 45, 35, 25, 15, 14 }, YX = { 1, -1, 0, 0 }, YZ = { 0, 0, 1, -1 };   // HAT: dolmuşun turu
        static readonly (float x, float z, bool X)[] KASIS = { (-31, 10, true), (28, 10, true), (0, -20, false), (88, -98, true) };   // Dunya.Yollar'daki kasisler
        public struct Durak { public int a, b; public float t, x, z; } public static readonly List<Durak> duraklar = new List<Durak>();   // dolmuş durakları (x,z: levha)
        static readonly Vector2[,] KP = new Vector2[16, KN + 1]; static readonly float[,] KA = new float[16, KN + 1], KS = new float[16, KN + 1]; static readonly float[] KH = new float[16]; static readonly int[] KT = new int[16]; static readonly bool[,] CAK = new bool[16, 16];   // kavşak kavisleri: nokta, açı, yol; hız; sağ +1 sol −1; çakışanlar
        static float mx, mz, balonT, kornaT, carpT, yogT; static int yogI; static bool yarisE; static readonly Plane[] duz = new Plane[6];

        static int Yn(int a, int b) { int d = b - a; return d == 10 ? 0 : d == -10 ? 1 : d == 1 ? 2 : 3; }
        static void Kavisler()
        {
            for (int g = 0; g < 4; g++) for (int c = 0; c < 4; c++)
                {
                    int h = g * 4 + c; Vector2 d = new Vector2(YX[g], YZ[g]), e = new Vector2(YX[c], YZ[c]), r = new Vector2(d.y, -d.x), re = new Vector2(e.y, -e.x); int s = Mathf.RoundToInt(Vector2.Dot(e, r)); KT[h] = s; KH[h] = s > 0 ? 3.7f : s < 0 ? 4.9f : 8.4f; float el = s > 0 ? 3.3f : s < 0 ? 5.2f : KR * 2 / 3;
                    Vector2 p0 = r * SER - d * KR, p3 = e * KR + re * SER, p1 = p0 + d * el, p2 = p3 - e * el; for (int i = 0; i <= KN; i++) { float t = i / (float)KN, u = 1 - t; var p = u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3; var q = u * u * (p1 - p0) + 2 * u * t * (p2 - p1) + t * t * (p3 - p2); KP[h, i] = p; KA[h, i] = Mathf.Atan2(q.x, q.y); KS[h, i] = i == 0 ? 0 : KS[h, i - 1] + (p - KP[h, i - 1]).magnitude; }
                }
            for (int a = 0; a < 16; a++) for (int b = a + 1; b < 16; b++) { if (a / 4 == b / 4) continue; bool v = false; for (int i = 0; i <= KN && !v; i++) for (int j = 0; j <= KN && !v; j++) for (int q = 0; q < 9 && !v; q++) { float u = q % 3 * 1.45f, w = q / 3 * 1.45f; var p = KP[a, i] + new Vector2(Mathf.Sin(KA[a, i]), Mathf.Cos(KA[a, i])) * u - KP[b, j] - new Vector2(Mathf.Sin(KA[b, j]), Mathf.Cos(KA[b, j])) * w; v = p.sqrMagnitude < 4; } CAK[a, b] = CAK[b, a] = v; }
        }
        static Araba Yeni(string tip, int renk, bool ozel) { var o = Arac.Olculer[tip]; var a = new Araba { n = new Nesne(ozel ? "Ozel" : "Araba", Arac.ArabaAg(tip, renk)), tip = tip, ozel = ozel, o = o, on = o.l * .5f - o.arka, dolmus = tip == "dolmus", no = arabalar.Count }; arabalar.Add(a); return a; }
        public static void Kur()
        {
            Kavisler(); DurakKur(); IsikKur(); mx = Oyuncu.x; mz = Oyuncu.z; foreach (var (tip, renk) in CESIT) { var c = Yeni(tip, renk, false); c.vm = c.dolmus ? 8 : tip == "kamyonet" ? 7.2f : G.Ras(7.4f, 10); Kapat(c); } Dagit();
            Olay.Dinle("oyunBasladi", () => { yarisE = false; carpT = balonT = kornaT = 0; mx = Oyuncu.x; mz = Oyuncu.z; Dagit(); }); Olay.Dinle("korna", KornaDuy); Olay.Dinle("tokat", v => { if (!(v is Vector3 p)) return; var c = EnYakin(p.x, p.z, 3); if (c == null || c.v > 1) return; float a = p.x, b = p.z; if (!It(ref a, ref b, .5f, p.y - 1.2f, out c, out var m)) return; c.Sars(-m.x * .06f, -m.y * .06f); Ses.Cal("carp", .4f, c.Yer); Bagir(c, VURMA, 2.4f); }); Denemeler();
        }
        /// Hikâye aracı (kilitçi, zabıta arabası…): trafiğe karışmaz, çağıran sürer (RotaSur) ve siler (Sil). tip: sedan hb kamyonet dolmus taksi zabita
        public static Araba Ozel(string tip, int renk, float x, float z, float yon) { var a = Yeni(tip, renk, true); a.x = x; a.z = z; a.yon = yon; Ciz(a, 0); return a; }

        // ---- Yardımcılar
        /// (x,z)'ye r metreden yakın en yakın araba; yoksa null.
        public static Araba EnYakin(float x, float z, float r, Araba haric = null) { Araba e = null; r *= r; for (int i = 0; i < arabalar.Count; i++) { var c = arabalar[i]; if (!c.acik || c == haric) continue; float u = (c.x - x) * (c.x - x) + (c.z - z) * (c.z - z); if (u < r) { r = u; e = c; } } return e; }
        /// Dikdörtgenin içinde ya da kıyısında araba var mı (köşe sırası önemsiz)?
        public static bool Dolu(float x0, float z0, float x1, float z1) { if (x0 > x1) (x0, x1) = (x1, x0); if (z0 > z1) (z0, z1) = (z1, z0); for (int i = 0; i < arabalar.Count; i++) { var c = arabalar[i]; if (!c.acik) continue; float a = Mathf.Abs(c.sn), b = Mathf.Abs(c.cs), ex = (a * c.o.l + b * c.o.w) * .5f, ez = (b * c.o.l + a * c.o.w) * .5f; if (c.x + ex > x0 && c.x - ex < x1 && c.z + ez > z0 && c.z - ez < z1) return true; } return false; }
        /// Yaya bu noktada yola inebilir mi: sn saniye içinde gelen araba yoksa true.
        public static bool GecisGuvenli(float x, float z, float sn = 2.6f) { for (int i = 0; i < arabalar.Count; i++) { var c = arabalar[i]; if (!c.acik) continue; float dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz > 1600) continue; float s, l; if (c.ozel) { s = dx * c.sn + dz * c.cs - c.o.arka; l = dx * c.cs - dz * c.sn; } else Yolda(c, x, z, out s, out l); if (Mathf.Abs(l) < 4.6f && s > -1 && s < c.on + 1.5f + c.v * sn) return false; } return true; }
        /// Daireyi arabaların dışına iter. Değdiyse true; n: arabadan dışarı yön.
        public static bool It(ref float x, ref float z, float r, float y, out Araba c, out Vector2 n)
        {
            c = null; n = default; for (int i = 0; i < arabalar.Count; i++) { var q = arabalar[i]; if (!q.acik) continue; float dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz > 16 || y > q.y + (q.dolmus ? 2 : 1.25f)) continue; float f = dx * q.sn + dz * q.cs, l = dx * q.cs - dz * q.sn, pf = q.o.l * .5f + r - Mathf.Abs(f), pl = q.o.w * .5f + r - Mathf.Abs(l); if (pf <= 0 || pl <= 0) continue; if (pf < pl) { float s = f < 0 ? -1 : 1; n = new Vector2(q.sn * s, q.cs * s); pl = pf; } else { float s = l < 0 ? -1 : 1; n = new Vector2(q.cs * s, -q.sn * s); } x += n.x * pl; z += n.y * pl; c = q; return true; } return false;
        }
        internal static void Kaydir(bool mo, float dx, float dz) { var d = new Vector3(dx, 0, dz); if (mo) { Motor.x += dx; Motor.z += dz; Motor.n.t.position += d; } Oyuncu.x += dx; Oyuncu.z += dz; Oyuncu.n.t.position += d; }
        static void Bagir(Araba c, string[] l, float sn) { if (balonT > 0 || !G.basladi || G.Uzak(c.x, c.z) > 32) return; balonT = 2.3f; string m = l[Random.Range(0, l.Length)]; Konusma.Balon(() => c.Yer, m, sn); }
        static void Dut(Araba c, float g = .75f) { c.selek = .45f; if (kornaT > 0 || G.Uzak(c.x, c.z) > 60) return; kornaT = .5f; Ses.Cal("dut", g, c.Yer); }
        static void KornaDuy() { for (int i = 0; i < arabalar.Count; i++) { var c = arabalar[i]; float dx = c.x - Oyuncu.x, dz = c.z - Oyuncu.z, f = dx * Mathf.Sin(Oyuncu.yon) + dz * Mathf.Cos(Oyuncu.yon); if (!c.acik || c.ozel || f < 0 || f > 14 || Mathf.Abs(dx * Mathf.Cos(Oyuncu.yon) - dz * Mathf.Sin(Oyuncu.yon)) > 2.4f) continue; c.acele = 5; if (Random.value < .6f) Bagir(c, KORNA, 2.2f); return; } }

        // ---- Şerit ve yer
        static void SeritKur(Araba c, int a, int b, float t)
        {
            int g = Yn(a, b); float ax = VX[a / 10], az = HZ[a % 10], u = Mathf.Abs(VX[b / 10] - ax) + Mathf.Abs(HZ[b % 10] - az); c.a = a; c.b = b; c.dx = YX[g]; c.dz = YZ[g]; c.sy = Mathf.Atan2(c.dx, c.dz); c.x0 = ax + c.dx * KR + c.dz * SER; c.z0 = az + c.dz * KR - c.dx * SER; c.L = u - 2 * KR; c.t = t; c.kav = false; c.tdur = c.L + KR - CIZGI - c.on; c.istekT = -1; c.yasak = -1; Sonraki(c);
            c.durT = -1; c.durSay = 0; if (c.dolmus) for (int i = 0; i < duraklar.Count; i++) if (duraklar[i].a == a && duraklar[i].b == b && duraklar[i].t > t + 3) c.durT = duraklar[i].t;
        }
        static int HatYeri(int d) { for (int i = 0; i < HAT.Length; i++) if (HAT[i] == d) return i; return -1; }
        /// Kavşakta nereye döneceğini seçer (dolmuş hattını izler, öbürleri oyuncunun çevresinde kalmaya çalışır).
        static void Sonraki(Araba c)
        {
            var l = Komsu(c.b); int en = -1, h = c.dolmus ? HatYeri(c.b) : -1; float ep = -1; if (h >= 0 && HAT[(h + 1) % HAT.Length] != c.a && HAT[(h + 1) % HAT.Length] != c.yasak) en = HAT[(h + 1) % HAT.Length];
            else for (int i = 0; i < l.Length; i++) { int m = l[i]; if (m == c.a || m == c.yasak) continue; int q = Yn(c.a, c.b) * 4 + Yn(c.b, m); float p = Random.value * (KT[q] == 0 ? 1.5f : KT[q] > 0 ? 1.1f : .9f), u = Hip(VX[m / 10] - mx, HZ[m % 10] - mz); if (u > 75 && u > Hip(VX[c.b / 10] - mx, HZ[c.b % 10] - mz)) p *= .4f; if (c.dolmus) p = 1 / (1 + Mathf.Abs(HZ[m % 10] - 61) + Mathf.Max(0, Mathf.Abs(VX[m / 10] - 28) - 90)); if (p > ep) { ep = p; en = m; } }
            if (en < 0) en = l[0] != c.a || l.Length == 1 ? l[0] : l[1]; c.c = en; c.har = Yn(c.a, c.b) * 4 + Yn(c.b, en);
        }
        static void Konum(Araba c, float dt)
        {
            float px, pz, a; if (!c.kav) { px = c.x0 + c.dx * c.t; pz = c.z0 + c.dz * c.t; a = c.sy; } else { int h = c.har, i = 1; while (i < KN && KS[h, i] < c.t) i++; float q = (c.t - KS[h, i - 1]) / Mathf.Max(1e-4f, KS[h, i] - KS[h, i - 1]); var p = Vector2.LerpUnclamped(KP[h, i - 1], KP[h, i], q); px = VX[c.b / 10] + p.x; pz = HZ[c.b % 10] + p.y; a = KA[h, i - 1] + AciFark(KA[h, i - 1], KA[h, i]) * q; }
            px += Mathf.Cos(a) * c.yan; pz -= Mathf.Sin(a) * c.yan; a += c.ya; c.w = dt > 0 ? AciFark(c.yon, a) / dt : 0; c.yon = a; c.x = px - Mathf.Sin(a) * c.o.arka; c.z = pz - Mathf.Cos(a) * c.o.arka;
        }
        /// Noktanın arabanın yolundaki yeri: s arka dingilden ileri, l sağa (m). Kavşağı ve çıkış şeridini de izler.
        static void Yolda(Araba c, float px, float pz, out float s, out float l)
        {
            float bas = -c.t; if (!c.kav) { float ex = px - c.x0, ez = pz - c.z0, f = ex * c.dx + ez * c.dz; s = f - c.t; l = ex * c.dz - ez * c.dx; if (f <= c.L) return; bas = c.L - c.t; }
            int h = c.har, k = 0; float qx = px - VX[c.b / 10], qz = pz - HZ[c.b % 10], e = 1e9f; for (int i = 0; i <= KN; i++) { float ux = qx - KP[h, i].x, uz = qz - KP[h, i].y, u = ux * ux + uz * uz; if (u < e) { e = u; k = i; } } qx -= KP[h, k].x; qz -= KP[h, k].y; float sn = Mathf.Sin(KA[h, k]), cs = Mathf.Cos(KA[h, k]); s = bas + KS[h, k] + qx * sn + qz * cs; l = qx * cs - qz * sn;
        }

        // ---- Kavşak sırası: önce gelen geçer; yolları kesişmeyenler birlikte geçebilir; çıkışı dolu olan girmez
        static bool HakVer(Araba c)
        {
            c.cikisDolu = false; for (int i = 0; i < arabalar.Count; i++) { var q = arabalar[i]; if (q != c && q.acik && !q.ozel && !q.kav && q.a == c.b && q.b == c.c && q.v < 3 && q.t - q.o.l * .5f - q.o.arka < c.on + 2.2f) c.cikisDolu = true; } if (c.cikisDolu) return false; bool zor = c.durus > 33;
            for (int i = 0; i < arabalar.Count; i++)
            {
                var q = arabalar[i]; if (q == c || !q.acik) continue; if (q.ozel) { if (q.v > 1 && Gelen(c, q.x, q.z, q.sn * q.v, q.cs * q.v)) return false; continue; } if (q.hakD == c.b) { if (q.hakH / 4 != c.har / 4 && CAK[c.har, q.hakH] && !(zor && q.v < .2f && !q.kav)) return false; }
                else if (!zor && !q.kav && q.b == c.b && q.istekT >= 0 && q.istekT < c.istekT && q.cizgi < 3 && !q.cikisDolu && q.sok <= 0 && (q.engelTur == 0 || q.engelTur == 5) && q.har / 4 != c.har / 4 && CAK[c.har, q.har]) return false;
            }
            if (G.basladi && !G.icerde && Oyuncu.mod == Mod.Motor && Gelen(c, Motor.x, Motor.z, Motor.vx, Motor.vz)) return false; for (int i = 0; i < Bot.hepsi.Count; i++) { var q = Bot.hepsi[i]; if (Gelen(c, q.x, q.z, q.vx, q.vz)) return false; } return true;
        }
        /// Kavşağa hızla gelen motora yol ver (arkamızdan gelen sayılmaz).
        static bool Gelen(Araba c, float x, float z, float vx, float vz) { float dx = VX[c.b / 10] - x, dz = HZ[c.b % 10] - z, u = Mathf.Max(Mathf.Abs(dx), Mathf.Abs(dz)), vv = vx * vx + vz * vz; if (vv < 3 || u > 34) return false; if (u < 6) return true; float ax = x - c.x, az = z - c.z; if (ax * c.sn + az * c.cs < 0 && Mathf.Abs(ax * c.cs - az * c.sn) < 3) return false; return dx * vx + dz * vz > 0 && u < Mathf.Sqrt(vv) * 1.5f && (Mathf.Abs(dx) < 4.5f || Mathf.Abs(dz) < 4.5f); }

        // ---- Sürüş
        static float gap, gv; static int gt; static Araba ga; static float gl, gr;
        static void Engel(Araba c, float px, float pz, float r, float pay, float vx, float vz, int tur, Araba q, float H)
        {
            Yolda(c, px, pz, out float s, out float l); s -= c.on + r; if (tur == 2 && q == null && !c.gecer && s > 1 && vx * vx + vz * vz < 1) s = Mathf.Max(1, s - 1.3f); if (s < -1.2f || s > H || s >= gap) return; if (Mathf.Abs(l - (s > 1.6f ? c.yanH : c.yan)) > c.o.w * .5f + r + pay) return; gap = s; gv = vx * c.sn + vz * c.cs; gt = tur; ga = q; gl = l; gr = r; c.gx = px; c.gz = pz;
        }
        static void Sur(Araba c, float dt)
        {
            float H = 9 + c.v * 2.4f, k = c.kav ? 0 : c.L - c.t, vd = c.vm * Hava.Yavas, hv = KH[c.har], h2 = (H + 6) * (H + 6); gap = 99; gv = 0; gt = 0; ga = null; if (c.acele > 0) { c.acele -= dt; vd *= 1.35f; } vd = Mathf.Min(vd, c.kav ? hv : Mathf.Sqrt(hv * hv + 4 * Mathf.Max(0, k - .5f)));
            foreach (var q in KASIS) if (Mathf.Abs(q.x - c.x) + Mathf.Abs(q.z - c.z) < 24) { Yolda(c, q.x, q.z, out float s, out float l); if (Mathf.Abs(l) < 3 && s > -.7f) vd = Mathf.Min(vd, Mathf.Sqrt(11 + 4 * Mathf.Max(0, s - c.on - .8f))); }
            // önündekiler: araba, oyuncu, motor, bot, yaya
            for (int i = 0; i < arabalar.Count; i++) { var q = arabalar[i]; if (q == c || !q.acik) continue; float ex = q.x - c.x, ez = q.z - c.z; if (ex * ex + ez * ez > h2 || ex * c.sn + ez * c.cs < -2 || (q.engel == c && c.no < q.no && c.durus > 3)) continue; float r = q.o.w * .5f, e = q.o.l * .5f - r, a = q.sn * q.v, b = q.cs * q.v; int tr = q.ozel || q.sok > 4 ? 2 : 1; for (int j = -1; j <= 1; j++) Engel(c, q.x + q.sn * e * j, q.z + q.cs * e * j, r, .14f, a, b, tr, q, H); }
            if (G.basladi && !G.icerde)
            {
                bool mo = Oyuncu.mod == Mod.Motor; float ex = Oyuncu.x - c.x, ez = Oyuncu.z - c.z, vx = mo ? Motor.vx : Oyuncu.vx, vz = mo ? Motor.vz : Oyuncu.vz; if (ex * ex + ez * ez < h2 && ex * c.sn + ez * c.cs > -1 && Oyuncu.y < c.y + 2.5f) { Engel(c, Oyuncu.x, Oyuncu.z, mo ? .5f : .35f, .35f, vx, vz, 2, null, H); if (mo && Motor.Araba) foreach (float q in ARB) Engel(c, Motor.x + Mathf.Sin(Motor.yon) * q, Motor.z + Mathf.Cos(Motor.yon) * q, .8f, .2f, vx, vz, 2, null, H); if (vx * vx + vz * vz > .3f) Engel(c, Oyuncu.x + vx * .6f, Oyuncu.z + vz * .6f, mo ? .5f : .35f, .3f, vx, vz, 2, null, H); }
                if (!mo && Motor.Var) { ex = Motor.x - c.x; ez = Motor.z - c.z; if (ex * ex + ez * ez < h2 && ex * c.sn + ez * c.cs > -1) { if (Motor.Araba) foreach (float q in ARB) Engel(c, Motor.x + Mathf.Sin(Motor.yon) * q, Motor.z + Mathf.Cos(Motor.yon) * q, .8f, .2f, 0, 0, 2, null, H); else Engel(c, Motor.x, Motor.z, .6f, .25f, 0, 0, 2, null, H); } }
            }
            for (int i = 0; i < Bot.hepsi.Count; i++) { var q = Bot.hepsi[i]; float ex = q.x - c.x, ez = q.z - c.z; if (ex * ex + ez * ez < h2 && ex * c.sn + ez * c.cs > -1) { Engel(c, q.x, q.z, .5f, .3f, q.vx, q.vz, 2, null, H); if (q.v > 2) Engel(c, q.x + q.vx * .7f, q.z + q.vz * .7f, .5f, .2f, q.vx, q.vz, 2, null, H); } }
            for (int i = 0; i < Yayalar.hepsi.Count; i++) { var q = Yayalar.hepsi[i]; float ex = q.x - c.x, ez = q.z - c.z; if (ex * ex + ez * ez > h2 || ex * c.sn + ez * c.cs < 0) continue; float e = c.v > .01f ? 1.1f : 1.6f, yx = Mathf.Sin(q.yon), yz = Mathf.Cos(q.yon), yl = yx * c.cs - yz * c.sn, l = ex * c.cs - ez * c.sn; if (l > -4.3f && l < 2.3f && (l < 0 ? yl > .5f : yl < -.5f)) Engel(c, q.x + yx * e, q.z + yz * e, .3f, 1, 0, 0, 3, null, H); Engel(c, q.x, q.z, .3f, .25f, 0, 0, 3, null, H); }
            c.engel = ga; c.engelL = gl; c.engelR = gr; if (gt == 2) gap -= 1.1f;
            // kavşak çizgisi
            if (!c.kav && c.hakD != c.b) { c.cizgi = c.tdur - c.t; if (c.cizgi < 4 + c.v * .8f + c.v * c.v * .2f) { if (c.istekT < 0) c.istekT = G.t; if (HakVer(c) || c.cizgi < -1.6f) { c.hakD = c.b; c.hakH = c.har; } else if (c.cizgi + 1.7f < gap) { gap = Mathf.Max(.2f, c.cizgi + 1.7f); gv = 0; gt = 5; } } }
            // dolmuş durağı
            if (c.durT >= 0) { float s = c.durT - c.t; if (s < 10 && !c.gecer) c.yanH = .4f; if (s < H && s + 1.7f < gap) { gap = Mathf.Max(.2f, s + 1.7f); gv = 0; gt = 6; } if (s < .9f && c.v < .2f) { if (c.durSay == 0) { Bagir(c, DOLMUS, 3); if (G.Uzak(c.x, c.z) < 40) Ses.Cal("kapi", .5f, c.Yer); } c.durSay += dt; if (c.durSay > 5) { c.durT = -1; c.yanH = 0; } } }
            c.engelTur = gt; if (c.sok > 0) { c.sok -= dt; vd = 0; }
            // duran engel: korna, söylenme, sonra yanından dolaşma
            if (gt == 2 && c.v < .5f && gap < 4 && gv < 1) { c.engelT += dt; if (c.engelT > c.kornaT) { c.kornaT = c.engelT + G.Ras(3.2f, 6); Dut(c); Bagir(c, SOFOR, 2.6f); } if (c.engelT > 6 && !c.gecer && k > 13) { float ge = c.o.w * .5f + gr + .46f, sol = gl - ge, sag = gl + ge; if (sol >= -2.1f && (sol > -sag || sag > 1.1f)) { c.yanH = sol; c.gecer = true; } else if (sag <= 1.1f) { c.yanH = sag; c.gecer = true; } if (c.gecer) Bagir(c, DOLAS, 2.2f); } }
            else if (c.v > 1.5f) { c.engelT = 0; c.kornaT = G.Ras(1.3f, 2.2f); } if (gt == 2 && gv < -3 && gap < 16 && c.selek <= 0) Dut(c);
            if (c.gecer) { vd = Mathf.Min(vd, 3); Yolda(c, c.gx, c.gz, out float s, out _); if (s < -2.2f || k < 8) { c.gecer = false; c.yanH = 0; } }
            // akıllı takip (IDM)
            float iv = vd <= .01f ? -7 : c.v > vd ? Mathf.Max(-4, (vd - c.v) * 2.4f) : 2.5f * (1 - Mathf.Pow(c.v / vd, 4)); if (gap < 90) { float g = Mathf.Max(.12f, gap), sy = 1.9f + Mathf.Max(0, c.v * .95f + c.v * (c.v - gv) * .18f); iv = Mathf.Min(iv, 2.5f * (1 - sy * sy / (g * g))); } if (gap < 1.9f && c.v < .25f) iv = -7;
            c.ivme = Mathf.Clamp(iv, -9.5f, 2.5f); float v1 = Mathf.Max(0, c.v + c.ivme * dt), ds = (c.v + v1) * .5f * dt; if (v1 == 0) c.ivme = 0; c.v = v1; c.durus = c.v > .5f || gt == 6 || c.sok > 0 ? 0 : c.durus + dt;
            float ey = c.yan; c.yan = Mathf.MoveTowards(c.yan, c.yanH, ds * (c.gecer ? .75f : .5f)); if (ds > 1e-4f) c.ya += (Mathf.Atan((c.yan - ey) / ds) - c.ya) * Mathf.Min(1, ds * 1.5f);
            if (c.durus > 30 && gt == 5 && c.yasak < 0) { c.yasak = c.c; Sonraki(c); }
            c.t += ds; if (!c.kav && c.t >= c.L) { c.t -= c.L; c.kav = true; c.hakD = c.b; c.hakH = c.har; } else if (c.kav && c.t >= KS[c.har, KN]) { float f = c.t - KS[c.har, KN]; int e = c.b; SeritKur(c, c.b, c.c, f); c.hakD = e; } else if (!c.kav && c.hakD == c.a && c.t > 1.4f) c.hakD = -1;
            Konum(c, dt); Ciz(c, dt);
        }
        static float YolY(float x, float z, bool ozel) { float h = ozel ? Zemin(x, z) : Yuk(x, z) + .05f; foreach (var q in KASIS) { float u = q.X ? Mathf.Abs(x - q.x) : Mathf.Abs(z - q.z), d = q.X ? Mathf.Abs(z - q.z) : Mathf.Abs(x - q.x); if (u < .6f && d < 4) h += .075f * (1 - Yum(.15f, .6f, u)); } return h; }
        /// Arabayı yolun eğimine oturtur; yaylanma, direksiyon, tekerlek ve ışıklar.
        internal static void Ciz(Araba c, float dt)
        { if (Sergi.acik || !c.n.Acik) { var k = Oyun.kam.transform.position; c.n.Acik = !(Sergi.acik && (c.x - k.x) * (c.x - k.x) + (c.z - k.z) * (c.z - k.z) < 90); }
            var o = c.o; float sn = c.sn = Mathf.Sin(c.yon), cs = c.cs = Mathf.Cos(c.yon), wb = o.on - o.arka, h0 = YolY(c.x + sn * o.arka, c.z + cs * o.arka, c.ozel), h1 = YolY(c.x + sn * o.on, c.z + cs * o.on, c.ozel), hr = Yuk(c.x + cs * .8f, c.z - sn * .8f), hl = Yuk(c.x - cs * .8f, c.z + sn * .8f); c.y = h0 - (h1 - h0) * o.arka / wb; Vector3 f = new Vector3(sn, (h1 - h0) / wb, cs), r = new Vector3(cs, (hr - hl) / 1.6f, -sn), yer = new Vector3(c.x, c.y, c.z); if (c.zip != 0 || c.zipY > 0) { c.zip -= 13 * dt; c.zipY += c.zip * dt; if (c.zipY <= 0) { c.zipY = c.zip = 0; c.yunusV = 1.6f; Ses.Cal("carp", .6f, yer); } yer.y += c.zipY; } c.n.t.SetPositionAndRotation(yer, Quaternion.LookRotation(f, Vector3.Cross(f, r)));
            float hy = Mathf.Clamp(-c.ivme * .0085f, -.045f, .065f), hy2 = Mathf.Clamp(c.v * c.w * .011f, -.07f, .07f); if (dt > .07f) { c.yunus = hy; c.yatis = hy2; } else { c.yunusV += ((hy - c.yunus) * 95 - c.yunusV * 6.2f) * dt; c.yunus = Mathf.Clamp(c.yunus + c.yunusV * dt, -.13f, .13f); c.yatisV += ((hy2 - c.yatis) * 95 - c.yatisV * 6.2f) * dt; c.yatis = Mathf.Clamp(c.yatis + c.yatisV * dt, -.13f, .13f); }
            c.aci = (c.aci + c.v * dt / .31f) % TAU; if (Mathf.Abs(c.v) > .3f) c.don += (Mathf.Clamp(Mathf.Atan(wb * c.w / c.v), -.62f, .62f) - c.don) * Mathf.Min(1, dt * 7); c.selek -= dt; float u = Hip(c.x - mx, c.z - mz); if (dt > 0 && u > 60 && !c.n.Gorunuyor) return;
            Arac.ArabaKemik(c.n.m, c.tip, c.don, c.aci, c.yunus, c.yatis); c.n.Yaz(dt); if (u > 130 || dt <= 0) return; var kam = Oyun.kam.transform.position - yer; Isiklar(c, yer, f, r, kam.x * sn + kam.z * cs, kam.x * cs - kam.z * sn);
        }
        static void Isiklar(Araba c, Vector3 y, Vector3 f, Vector3 r, float onde, float sagda)
        {
            float w = c.o.w, l = c.o.l * .5f, gc = Gok.gece; bool fr = c.ivme < -.9f || (c.v < .12f && c.durSay == 0), cak = (int)(G.t * 3.1f + c.no * .37f) % 2 == 0; y.y += .68f; Vector3 a = y - f * (l + .03f), b = y + f * (l + .03f);
            if (onde < 1) { if (fr || gc > .3f) { float g = fr ? .95f : .4f, d = fr ? .24f : .15f; var k = new Color32(255, 30, 20, 255); Isik(a + r * (w * .38f), k, d, g); Isik(a - r * (w * .38f), k, d, g); } } else if (gc > .3f || c.selek > 0) { float g = c.selek > 0 ? 1 : gc * .85f; var k = new Color32(255, 232, 184, 255); Isik(b + r * (w * .36f), k, c.selek > 0 ? .42f : .3f, g); Isik(b - r * (w * .36f), k, c.selek > 0 ? .42f : .3f, g); }
            if (gc > .3f) YerIsik(y + f * (l + 4.4f) - Vector3.up * .57f, f * 4.6f, r * 1.75f, new Color32(255, 216, 156, 255), gc * .42f);
            int s = c.ozel ? 0 : c.durT >= 0 && c.durT - c.t < 12 ? 1 : c.kav || c.L - c.t < 19 ? KT[c.har] : 0; bool dort = c.sok > 0; if (cak && (s != 0 || dort)) { var k = new Color32(255, 150, 20, 255); if (dort || s > 0) { Isik(a + r * (w * .47f), k, .17f, .9f); Isik(b + r * (w * .47f), k, .17f, .9f); } if (dort || s < 0) { Isik(a - r * (w * .47f), k, .17f, .9f); Isik(b - r * (w * .47f), k, .17f, .9f); } }
            if (c.siren) { bool q = (int)(G.t * 7) % 2 == 0; y.y += .82f; Isik(y - f * .2f + r * (q ? .22f : -.22f), new Color32(50, 110, 255, 255), .55f, .95f); }
        }

        // ---- Işıklar: tek ağ, her karede yeniden dolar (kaynaşan ışık malzemesi: Cizim.parca)
        const int IN = 180; static readonly Vector3[] iv_ = new Vector3[IN * 4]; static readonly Color32[] ic_ = new Color32[IN * 4]; static readonly Vector4[] iu_ = new Vector4[IN * 4]; static int isay, isayE; static Mesh iag;
        static void IsikKur() { iag = new Mesh { name = "TrafikIsik" }; iag.MarkDynamic(); var ix = new int[IN * 6]; for (int i = 0; i < IN; i++) { int k = i * 4, q = i * 6; ix[q] = k; ix[q + 1] = k + 1; ix[q + 2] = k + 2; ix[q + 3] = k; ix[q + 4] = k + 2; ix[q + 5] = k + 3; } iag.vertices = iv_; iag.colors32 = ic_; iag.SetUVs(0, iu_); iag.SetIndices(ix, MeshTopology.Triangles, 0, false); iag.bounds = new Bounds(Vector3.zero, Vector3.one * 4000); Cizim.Koy("TrafikIsik", iag, Cizim.parca, false, false); }
        static Vector4 Uv(int q, float boy) => new Vector4(q < 2 ? -1 : 1, q == 1 || q == 2 ? 1 : -1, 1, boy);
        /// Kameraya dönük ışık noktası (far, stop, siren). Yanacağı her karede yeniden çağrılır. guc 0..1
        public static void Isik(Vector3 p, Color32 renk, float boy, float guc) { if (isay >= IN || guc < .02f) return; int k = isay++ * 4; renk.a = (byte)(255 * Mathf.Min(1, guc)); for (int q = 0; q < 4; q++) { iv_[k + q] = p; ic_[k + q] = renk; iu_[k + q] = Uv(q, boy); } }
        /// Yola düşen ışık lekesi: merkez, ileri ve sağ yarı boylar.
        public static void YerIsik(Vector3 p, Vector3 ileri, Vector3 sag, Color32 renk, float guc) { if (isay >= IN || guc < .02f) return; int k = isay++ * 4; renk.a = (byte)(255 * Mathf.Min(1, guc)); for (int q = 0; q < 4; q++) { ic_[k + q] = renk; iu_[k + q] = Uv(q, 0); } iv_[k] = p - sag - ileri; iv_[k + 1] = p - sag + ileri; iv_[k + 2] = p + sag + ileri; iv_[k + 3] = p + sag - ileri; }
        static void IsikBas() { if (isay == 0 && isayE == 0) return; for (int k = isay * 4; k < isayE * 4; k++) { iv_[k] = default; ic_[k] = default; iu_[k] = default; } iag.vertices = iv_; iag.colors32 = ic_; iag.SetUVs(0, iu_); isayE = isay; isay = 0; }

        // ---- Yoğunluk: sayı saate, kaliteye, yarışa göre; araba yalnızca görünmezken konur, kaldırılır, taşınır
        static void Kapat(Araba c) { c.acik = false; c.n.Acik = false; c.hakD = -1; c.istekT = -1; c.v = 0; c.engel = null; }
        static bool YarisVar => Yaris.aktif || G.isAdi == "yaris";
        static bool yok; static int HedefSayi() { if (yok) return 0; float s = G.k.saat, g = s >= 23 || s < 6 ? .36f : s >= 21 || s < 7 ? .7f : 1; int n = Kalite.duzey <= 0 ? 10 : Kalite.duzey == 1 ? 13 : 16; return Mathf.Max(4, Mathf.RoundToInt(n * g * (YarisVar ? .34f : 1))); }
        static bool Gorunur(float x, float z)
        {
            var p = new Vector3(x, Yuk(x, z) + 1, z); if (!GeometryUtility.TestPlanesAABB(duz, new Bounds(p, new Vector3(6, 3, 6)))) return false; var k = Oyun.kam.transform.position; if ((k - p).sqrMagnitude > 270 * 270) return false; p.y += .6f; if (Isin(k, p) > .96f) return true; p.x += 2.4f; p.z += 2.4f; if (Isin(k, p) > .96f) return true; p.x -= 4.8f; p.z -= 4.8f; return Isin(k, p) > .96f;
        }
        static bool Yerlestir(Araba c, float r0, float r1, bool gizli, int deneme)
        {
            for (int q = 0; q < deneme; q++)
            {
                var k = Kenarlar[Random.Range(0, Kenarlar.Count)]; int a = Dgm(k.i, k.j), b = k.yatay ? a + 10 : a + 1; if (Random.value < .5f) (a, b) = (b, a); if (c.dolmus && q < deneme * .7f) { int h = HatYeri(a); if (h < 0 || HAT[(h + 1) % HAT.Length] != b) continue; }
                int g = Yn(a, b); float u = Mathf.Abs(VX[b / 10] - VX[a / 10]) + Mathf.Abs(HZ[b % 10] - HZ[a % 10]), t = Random.Range(1f, u - 2 * KR - 11), x = VX[a / 10] + YX[g] * (KR + t) + YZ[g] * SER, z = HZ[a % 10] + YZ[g] * (KR + t) - YX[g] * SER, m = Hip(x - mx, z - mz); if (m < r0 || m > r1 || EnYakin(x, z, 13, c) != null) continue; bool dolu = false; for (int i = 0; i < Bot.hepsi.Count; i++) if (Hip(Bot.hepsi[i].x - x, Bot.hepsi[i].z - z) < 16) dolu = true; if (dolu || (gizli && Gorunur(x, z))) continue;
                Sifirla(c, a, b, t); c.v = c.vm * .7f; return true;
            }
            return false;
        }
        static void Sifirla(Araba c, int a, int b, float t) { c.hakD = -1; c.engel = null; c.gecer = false; c.yan = c.yanH = c.ya = c.durus = c.engelT = c.sok = c.birik = c.yunus = c.yunusV = c.yatis = c.yatisV = c.don = 0; SeritKur(c, a, b, t); c.acik = true; c.n.Acik = true; Konum(c, 0); Ciz(c, 0); }
        static void Dagit() { int n = HedefSayi(); for (int i = 0; i < arabalar.Count; i++) if (!arabalar[i].ozel) Kapat(arabalar[i]); for (int i = 0; i < arabalar.Count; i++) { var c = arabalar[i]; if (c.ozel) continue; if (n-- > 0) Yerlestir(c, i < 6 ? 16 : 24, i < 6 ? 70 : 115, false, 140); } }
        static void Yogunluk(float dt)
        {
            bool y = YarisVar; if (y && !yarisE) for (int i = 0; i < arabalar.Count; i++) if (!arabalar[i].ozel && G.Uzak(arabalar[i].x, arabalar[i].z) < 48) Kapat(arabalar[i]); yarisE = y;
            if ((yogT -= dt) > 0 || arabalar.Count == 0) return; yogT = .12f; yogI = (yogI + 1) % arabalar.Count; var c = arabalar[yogI]; if (c.ozel) return; int n = 0; for (int i = 0; i < arabalar.Count; i++) if (arabalar[i].acik && !arabalar[i].ozel) n++; int hed = HedefSayi(); if (!c.acik && n >= hed) return; if (c.acik && n <= hed && Hip(c.x - mx, c.z - mz) < 90 && c.durus < 36) return;
            GeometryUtility.CalculateFrustumPlanes(Oyun.kam, duz); if (!c.acik) { Yerlestir(c, y ? 60 : 44, y ? 130 : 96, true, 18); return; } if (Hip(c.x - mx, c.z - mz) < 30 || Gorunur(c.x, c.z)) return; if (n > hed) Kapat(c); else Yerlestir(c, 44, 92, true, 14);
        }

        public static void Adim(float dt)
        {
            long ol = OlcBas(); if (G.basladi) { if (!G.icerde) { mx = Oyuncu.x; mz = Oyuncu.z; } } else { var k = Oyun.kam.transform.position; mx = k.x; mz = k.z; } balonT -= dt; kornaT -= dt; carpT -= dt; Yogunluk(dt);
            for (int i = 0; i < arabalar.Count; i++)
            {
                var c = arabalar[i]; if (!c.acik) continue; if (c.ozel) { if (c.surKare < G.kare - 1) { c.v = c.ivme = c.w = 0; Ciz(c, dt); } continue; } float ex = c.x - mx, ez = c.z - mz, d = dt;
                if (ex * ex + ez * ez > 140 * 140) { c.birik += dt; if (((G.kare + c.no) & 3) != 0) { if (c.n.Gorunuyor) c.n.t.position += c.n.t.forward * (c.v * dt); continue; } d = c.birik; c.birik = 0; } Sur(c, d);
            }
            OyuncuCarp(); IsikBas(); if (izle) Izle(dt); OlcBit(ol);
        }

        // ---- Oyuncuyla temas: araba hareketli dikdörtgendir, içinde kalınmaz
        static bool Cikar(ref float x, ref float z, float r, float y, out Araba c, out Vector2 n)
        {
            if (!It(ref x, ref z, r, y, out c, out n)) return false; for (int q = 0; q < 3; q++) { Harita.Carp(ref x, ref z, r, y + .25f); float a = x, b = z; if (!It(ref a, ref b, r - .01f, y, out _, out _)) return true; x = a; z = b; }
            for (int s = 1; s >= -1; s -= 2) for (int f = -1; f <= 1; f++) { float e = c.o.w * .5f + r + .06f, a = c.x - c.cs * e * s + c.sn * f * 1.6f, b = c.z + c.sn * e * s + c.cs * f * 1.6f, a1 = a, b1 = b; Harita.Carp(ref a1, ref b1, r, y + .25f); if (Hip(a1 - a, b1 - b) < .02f && !It(ref a1, ref b1, r, y, out _, out _)) { x = a; z = b; return true; } } return true;   // sıkıştı: arabanın yanındaki ilk boş yere
        }
        static readonly float[] ARB = { 0, 1.22f, -1.22f };   // Tofaş: üç daire
        static void OyuncuCarp()
        {
            if (!G.basladi || G.icerde || Oyuncu.sirt != null) return; bool mo = Oyuncu.mod == Mod.Motor; bool ar = mo && Motor.Araba; float ox = Oyuncu.x, oz = Oyuncu.z, y = Oyuncu.y; if (ar) foreach (float q in ARB) { float tx = Oyuncu.x + Mathf.Sin(Motor.yon) * q, tz = Oyuncu.z + Mathf.Cos(Motor.yon) * q, ax = tx, az = tz; if (It(ref ax, ref az, Motor.ARABA_R, y, out _, out _)) { ox = tx; oz = tz; break; } } float x = ox, z = oz;
            if (Cikar(ref x, ref z, ar ? Motor.ARABA_R : mo ? .46f : .34f, y, out var c, out var n))
            {
                float cx = c.sn * c.v, cz = c.cs * c.v, vx = mo ? Motor.vx : Oyuncu.vx, vz = mo ? Motor.vz : Oyuncu.vz, rv = (vx - cx) * n.x + (vz - cz) * n.y; Kaydir(mo, x - ox, z - oz); c.durdu = true;
                if (rv < 0 && Oyuncu.mod != Mod.Dusme)
                {
                    float g = -rv; c.Sars(n.x * rv * .012f, n.y * rv * .012f); bool dus = ar ? false : mo ? g > 9.5f : g > 4.2f && c.v > 3;
                    if (dus) { Oyuncu.Dus(n.x * g * .55f + cx * .4f, n.y * g * .55f + cz * .4f, "araba"); if (mo) { Motor.vx = n.x * 2; Motor.vz = n.y * 2; Motor.hiz *= -.12f; } }
                    else if (mo) { Motor.vx -= n.x * rv * 1.35f; Motor.vz -= n.y * rv * 1.35f; Motor.hiz = Motor.vx * Mathf.Sin(Motor.yon) + Motor.vz * Mathf.Cos(Motor.yon); if (g > 1.5f) Kamera.sars = Mathf.Max(Kamera.sars, Mathf.Min(.4f, g * .04f)); } else { Oyuncu.vx -= n.x * rv; Oyuncu.vz -= n.y * rv; }
                    if (carpT <= 0 && (dus || g > (mo ? 2.2f : 3))) { carpT = 1; carpSay++; c.n.parla = .22f; c.sok = dus || ar && g > 7 ? 4 : 1.8f; Ses.Cal("carp", Mathf.Clamp01(.35f + g * .05f), c.Yer); balonT = 0; Bagir(c, CARPTI, 3); if (dus) Dut(c, 1); for (int i = 0; i < (dus ? 9 : 4); i++) Oyun.parca.Ekle(new Vector3(x - n.x * .4f, y + .6f, z - n.y * .4f), new Vector3(n.x * 2 + G.Ras(-2, 2), G.Ras(1, 3), n.y * 2 + G.Ras(-2, 2)), .5f, .05f, .02f, new Color32(255, 214, 120, 255), .9f, 9, 2); Olay.Yay("arabaCarp", c); }
                }
                if (n.x * cx + n.y * cz > 0) c.v *= .4f;
            }
            if (!mo && Motor.Var) { x = ox = Motor.x; z = oz = Motor.z; if (Cikar(ref x, ref z, .5f, Motor.y, out c, out _)) { Motor.x = x; Motor.z = z; Motor.n.t.position += new Vector3(x - ox, 0, z - oz); c.v *= .3f; } }
        }

        // ---- Dolmuş durakları: levha ve yoldaki sarı çizgiler tek ağda
        static void DurakKur()
        {
            var y = new Yapi { lamba = (p, _) => Dunya.LambaNokta(p) }; foreach (var (a, b, oran) in new[] { (13, 23, .3f), (23, 33, .62f), (43, 44, .5f), (45, 35, .5f), (35, 25, .55f), (14, 13, .5f) })
            {
                int g = Yn(a, b); float dx = YX[g], dz = YZ[g], L = Mathf.Abs(VX[b / 10] - VX[a / 10]) + Mathf.Abs(HZ[b % 10] - HZ[a % 10]) - 2 * KR, ax = VX[a / 10] + dx * KR, az = HZ[a % 10] + dz * KR, t = -1;
                for (int q = 0; q < 26 && t < 0; q++) { float u = L * oran + (q % 2 == 0 ? q : -q) * .7f; if (u < 9 || u > L - 12) continue; float px = ax + dx * u + dz * 4.75f, pz = az + dz * u - dx * 4.75f, qx = px, qz = pz; if (Harita.Carp(ref qx, ref qz, .6f, Yuk(px, pz) + .5f) == default) t = u; } if (t < 0) continue;
                float x = ax + dx * t + dz * 4.75f, z = az + dz * t - dx * 4.75f, h = Zemin(x, z), yn = Mathf.Atan2(dx, dz); DaireEkle(x, z, .07f, h + 2.8f); duraklar.Add(new Durak { a = a, b = b, t = t - 3, x = x, z = z });
                y.At(x, h, z, yn, () => { y.Boru(0, 0, 0, 0, 2.75f, 0, .035f, 0x8b9097); y.Isik(.22f, .012f); y.Kutu(0, 2.42f, 0, .66f, .66f, .035f, 0xf3efe4); y.Kutu(0, 2.42f, 0, .59f, .59f, .05f, 0x1c4f9c); foreach (int s in new[] { 1, -1 }) { float f = s * .03f; y.Kutu(s * .13f, 2.42f, f, .075f, .4f, .015f, 0xffffff); y.Kutu(s * .02f, 2.585f, f, .2f, .07f, .015f, 0xffffff); y.Kutu(s * .02f, 2.255f, f, .2f, .07f, .015f, 0xffffff); y.Kutu(s * -.12f, 2.42f, f, .075f, .27f, .015f, 0xffffff); } y.Kutu(0, 1.97f, 0, .6f, .17f, .04f, 0xe8b92b); y.Isik(0, 0); });
                void Cizgi(float t0, float t1, float o0, float o1) { float a1 = ax + dx * t0 + dz * o0, b1 = az + dz * t0 - dx * o0, a2 = ax + dx * t1 + dz * o1, b2 = az + dz * t1 - dx * o1, l = Mathf.Min(a1, a2), r = Mathf.Max(a1, a2), d = Mathf.Min(b1, b2), u = Mathf.Max(b1, b2); Vector3 N(float X, float Z) => new Vector3(X, Yuk(X, Z) + .068f, Z); y.Dort(N(l, u), N(r, u), N(r, d), N(l, d), 0xe8b92b); }
                for (int q = 0; q < 6; q++) Cizgi(t - 5.4f + q * 1.35f, t - 4.5f + q * 1.35f, 2.75f, 2.87f); Cizgi(t - 5.5f, t - 5.38f, 2.75f, 3.9f); Cizgi(t + 2.4f, t + 2.52f, 2.75f, 3.9f);
            }
            if (!y.Bos) Cizim.Koy("Duraklar", y.Ag("Duraklar"), Cizim.yuzey);
        }

        // ---- Ölçüm ve deneme komutları (oyuncuya görünmez)
        static bool izle, olc; static long olcT, olcK; static int olcN, olcF, carpSay; static float izSn, izOrt, enBekle, enSapma, icerde; static double olcEn; static Araba dA; static int varan, ozelVar;
        internal static long OlcBas() => olc ? System.Diagnostics.Stopwatch.GetTimestamp() : 0;
        internal static void OlcBit(long b) { if (!olc || b == 0) return; long d = System.Diagnostics.Stopwatch.GetTimestamp() - b; if (olcF != G.kare) { olcF = G.kare; olcEn = System.Math.Max(olcEn, olcK); olcK = 0; olcN++; } olcT += d; olcK += d; }
        static void Izle(float dt)
        {
            int n = 0; for (int i = 0; i < arabalar.Count; i++) { var c = arabalar[i]; if (!c.acik || c.ozel) continue; if (c.v > .6f) n++; enBekle = Mathf.Max(enBekle, c.durus); if (!c.kav && !c.gecer) { float s = Mathf.Abs((c.x + c.sn * c.o.arka - c.x0) * c.dz - (c.z + c.cs * c.o.arka - c.z0) * c.dx); if (c.t > 1 && s < 30) enSapma = Mathf.Max(enSapma, s); } } izOrt += n * dt; izSn += dt;
            if (G.basladi && !G.icerde) { float x = Oyuncu.x, z = Oyuncu.z; if (It(ref x, ref z, .2f, Oyuncu.y, out _, out _)) icerde++; }
        }
        static float Ara(Araba c) { if (c == null) return 99; float dx = Oyuncu.x - c.x, dz = Oyuncu.z - c.z, f = Mathf.Max(0, Mathf.Abs(dx * c.sn + dz * c.cs) - c.o.l * .5f), l = Mathf.Max(0, Mathf.Abs(dx * c.cs - dz * c.sn) - c.o.w * .5f); return Hip(f, l); }
        static void Denemeler()
        {
            Test.Deger("trafikacik", () => { int n = 0; foreach (var c in arabalar) if (c.acik && !c.ozel) n++; return n; }); Test.Deger("trafikort", () => izSn > 0 ? izOrt / izSn : 0); Test.Deger("trafikbekle", () => enBekle); Test.Deger("trafiksapma", () => enSapma); Test.Deger("trafikic", () => icerde); Test.Deger("trafikcarp", () => carpSay); Test.Deger("trafikms", () => olcN > 0 ? (float)(olcT * 1000.0 / System.Diagnostics.Stopwatch.Frequency / olcN) : 99);
            Test.Deger("onhiz", () => dA?.v ?? 99); Test.Deger("onara", () => Ara(dA)); Test.Deger("ongecti", () => dA != null && (Oyuncu.x - dA.x) * dA.sn + (Oyuncu.z - dA.z) * dA.cs < -2 ? 1 : 0); Test.Deger("botvaran", () => varan); Test.Deger("ozelvardi", () => ozelVar); Test.Deger("ozelsay", () => { int n = 0; foreach (var c in arabalar) if (c.ozel) n++; return n; }); Test.Deger("yakinaraba", () => { var c = EnYakin(Oyuncu.x, Oyuncu.z, 300); return c == null ? 300 : G.Uzak(c.x, c.z); });
            Test.Ekle("trafikyok", a => { yok = a.Length < 2 || a[1] == "1"; if (yok) foreach (var c in arabalar) if (!c.ozel) Kapat(c); }); Test.Ekle("trafikizle", a => { izle = a.Length < 2 || a[1] != "0"; izSn = izOrt = enBekle = enSapma = icerde = 0; });
            Test.EkleSira("trafikolc", a => Olc(a.Length > 1 ? Test.F(a[1]) : 10));                               // trafikolc 10 → 10 sn ölçer, yazar
            Test.Ekle("trafikyaz", a => { foreach (var c in arabalar) if (c.acik) Debug.Log($"[trafik] {c.no} {c.tip} {c.x:0.0},{c.z:0.0} {c.a}>{c.b}>{c.c} {(c.kav ? "kavşak" : "şerit")} t {c.t:0.0}/{c.L:0.0} v {c.v:0.0} engel {c.engelTur} hak {c.hakD} duruş {c.durus:0}"); });
            Test.Ekle("arabakoy", a => { float uz = Test.F(a[1]); dA = null; var k = YakinKenar(Oyuncu.x, Oyuncu.z, out _); int p = Dgm(k.i, k.j), q = k.yatay ? p + 10 : p + 1; float yv = k.yatay ? Oyuncu.z - k.z0 : k.x0 - Oyuncu.x; if (yv > 0) (p, q) = (q, p); int g = Yn(p, q); float t = (Oyuncu.x - VX[p / 10]) * YX[g] + (Oyuncu.z - HZ[p % 10]) * YZ[g] - KR + uz; foreach (var c in arabalar) if (!c.ozel && c.tip == (a.Length > 3 ? a[3] : "sedan")) { dA = c; break; } foreach (var c in arabalar) if (!c.ozel && c != dA && G.Uzak(c.x, c.z) < 70) Kapat(c); Sifirla(dA, p, q, t); dA.v = dA.vm * .8f; if (a.Length > 2 && a[2] == "dur") { dA.v = 0; dA.sok = 25; } });   // arabakoy -30 → oyuncunun şeridinde 30 m arkadan gelen araba · arabakoy 30 dur → önünde duran
            Test.EkleSira("botkos", a => BotKos(a.Length > 1 && a[1] == "sinirli")); Test.EkleSira("ozelkos", a => OzelKos(a[1], Test.F(a[2]), Test.F(a[3]), Test.F(a[4]), Test.F(a[5]), a.Length > 6 ? Test.F(a[6]) : 9));   // ozelkos kamyonet x z hx hz [hız]
            Test.Ekle("botkoy", a => { var b = Bot.Yap(0x2f6fa8, Insan.Baykus(1), Test.F(a[1]), Test.F(a[2]), Test.F(a[3]), new MotorMod { egzoz = 1 }); denek.Add(b); }); Test.Ekle("botsil", a => { foreach (var b in denek) b.Sil(); denek.Clear(); }); Test.EkleSira("botgit", a => BotGit(Test.F(a[1]), Test.F(a[2]), Test.F(a[3]), Test.F(a[4]))); Test.Ekle("dolmusakam", a => { foreach (var c in arabalar) if (c.dolmus) { Kamera.sahnede = false; Test.kamera = true; float s = Mathf.Sin(c.yon), k = Mathf.Cos(c.yon); var p = c.Yer + new Vector3(s * 7.5f - k * 4.5f, 2.6f, k * 7.5f + s * 4.5f); Oyun.kam.transform.SetPositionAndRotation(p, Quaternion.LookRotation(c.Yer + Vector3.up * 1.1f - p)); } }); Test.Ekle("dolmusdurakta", a => { foreach (var c in arabalar) if (c.dolmus) { var d = duraklar[int.Parse(a[1])]; Sifirla(c, d.a, d.b, d.t - 8); c.v = 4; } });
        }
        static readonly List<Bot> denek = new List<Bot>();
        static IEnumerator Olc(float sn) { olc = true; olcT = olcK = olcN = 0; olcEn = 0; float t = 0; while (t < sn) { t += Time.deltaTime; yield return null; } olc = false; double k = 1000.0 / System.Diagnostics.Stopwatch.Frequency; int n = 0; foreach (var c in arabalar) if (c.acik) n++; Debug.Log($"[trafik] {n} araba, {Bot.hepsi.Count} bot: ortalama {olcT * k / Mathf.Max(1, olcN):0.000} ms, en çok {olcEn * k:0.00} ms ({olcN} kare)"); }
        static IEnumerator BotGit(float hx, float hz, float hiz, float sn) { float t = 0; while (t < sn) { foreach (var b in denek) b.RotaSur(hx, hz, hiz, G.dt); t += Time.deltaTime; yield return null; } }
        static IEnumerator BotKos(bool sin)
        {
            varan = 0; var l = new List<Bot>(); var g = new[] { new Vector2(30, 8.4f), new Vector2(116, 60), new Vector2(30, 113.5f), new Vector2(-64, 40), new Vector2(-60, -60), new Vector2(-20, -42.5f) }; var h = new int[3]; for (int i = 0; i < 3; i++) l.Add(Bot.Yap(new Rk[] { 0xc8202a, 0x4b3577, 0x2f7fc0 }[i], Insan.Kaskli(i), -50 + i * 2.4f, 8.5f + i % 2 * 1.6f, Mathf.PI / 2)); foreach (var b in l) b.sinirli = sin; float t = 0, yol = 0, enV = 0; Vector2 e = new Vector2(l[0].x, l[0].z);
            while (t < 200 && varan < 3) { for (int i = 0; i < 3; i++) { if (h[i] >= g.Length) { l[i].Ciz(0, G.dt); continue; } var p = g[h[i]]; l[i].devam = h[i] < g.Length - 1; l[i].RotaSur(p.x, p.y, sin ? 16 : 12, G.dt); enV = Mathf.Max(enV, l[i].v); if (Hip(p.x - l[i].x, p.y - l[i].z) < (h[i] < g.Length - 1 ? 5 : 1.6f)) if (++h[i] == g.Length) varan++; } yol += Hip(l[0].x - e.x, l[0].z - e.y); e = new Vector2(l[0].x, l[0].z); t += Time.deltaTime; yield return null; }
            Debug.Log($"[trafik] botlar: varan {varan}/3, {t:0} sn, ilk botun yolu {yol:0} m, en hızlı {enV:0.0} m/sn" + (varan < 3 ? $" · kalan: {l[0].x:0},{l[0].z:0} ({h[0]}) {l[1].x:0},{l[1].z:0} ({h[1]}) {l[2].x:0},{l[2].z:0} ({h[2]})" : "")); foreach (var b in l) b.Sil();
        }
        static IEnumerator OzelKos(string tip, float x, float z, float hx, float hz, float hiz) { ozelVar = 0; var a = Ozel(tip, 0x3f6f8a, x, z, Mathf.PI / 2); float t = 0; while (t < 120 && !a.RotaSur(hx, hz, hiz, G.dt)) { t += Time.deltaTime; yield return null; } ozelVar = t < 120 ? 1 : 0; Debug.Log($"[trafik] özel {tip}: {(ozelVar == 1 ? "vardı" : "VARAMADI")} {a.x:0.0},{a.z:0.0} ({t:0} sn)"); a.Sil(); }
    }
}
