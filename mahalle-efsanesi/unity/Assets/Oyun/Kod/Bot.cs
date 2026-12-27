using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Sürüş yolu: Harita.Rota'nın köşeli çizgisini sağ şeride kaydırır, köşelerini yumuşatır ve her noktaya virajın kaldırdığı hızı yazar. Botlar ve özel araçlar kullanır; yalnızca gerekince yeniden kurulur.
    public sealed class Guzergah
    {
        const float ADIM = 1.5f, UFUK = 170; const int EN = 240;
        public readonly Vector2[] p = new Vector2[EN]; readonly float[] vs = new float[EN]; public int n, i; public bool kesik; float hx, hz, say;
        static readonly int[] sg = new int[EN]; static readonly List<Vector2> eks = new List<Vector2>(), kose = new List<Vector2>(); static readonly List<Vector4> kutu = new List<Vector4>();
        static Vector2 Sag(Vector2 d) => new Vector2(d.y, -d.x);
        void Koy(Vector2 q, int s) { if (n >= EN) { kesik = true; return; } sg[n] = s; p[n++] = q; }
        void Doldur(Vector2 a, Vector2 b, int s) { int m = Mathf.Max(1, Mathf.RoundToInt((b - a).magnitude / ADIM)); for (int q = 0; q < m && !kesik; q++) { if (n * ADIM > UFUK) { kesik = true; return; } Koy(a + (b - a) * (q / (float)m), s); } }

        /// serit: eksenden sağa · yari: eksenden en çok uzaklık · tur: yumuşatma · yanal: viraj ivmesi · fren: viraj öncesi yavaşlama (m/sn²)
        void Kur(float x, float z, float serit, float yari, int tur, float yanal, float fren)
        {
            var r = Rota(x, z, hx, hz); int m = r.Count; Vector2 bas = r[0], son = r[m - 1]; bool disBas = (bas - r[1]).magnitude > 5, disSon = (son - r[m - 2]).magnitude > 3; n = i = 0; kesik = false; eks.Clear(); kose.Clear(); kutu.Clear();
            for (int q = 1; q < m - 1; q++) if (eks.Count == 0 || (r[q] - eks[eks.Count - 1]).sqrMagnitude > .3f) eks.Add(r[q]);
            int E = eks.Count; if (E < 2) Doldur(bas, son, -1);
            else
            {
                for (int q = 0; q < E; q++)
                {
                    Vector2 d0 = q > 0 ? (eks[q] - eks[q - 1]).normalized : default, d1 = q < E - 1 ? (eks[q + 1] - eks[q]).normalized : default; kose.Add(eks[q] + serit * (q == 0 ? Sag(d1) : q == E - 1 ? Sag(d0) : Vector2.Dot(d0, d1) > .5f ? Sag(d1) : Sag(d0) + Sag(d1)));
                    if (q < E - 1) { Vector2 a = Vector2.Min(eks[q], eks[q + 1]), b = Vector2.Max(eks[q], eks[q + 1]); kutu.Add(new Vector4(a.x - yari, a.y - yari, b.x + yari, b.y + yari)); }
                }
                if (disBas) Doldur(bas, kose[0], -1); for (int q = 0; q < E - 1 && !kesik; q++) Doldur(kose[q], kose[q + 1], q); if (!kesik && disSon) Doldur(kose[E - 1], son, -1);
            }
            if (!kesik) Koy(disSon || E < 2 ? son : kose[E - 1], -1);
            if (!disBas) { var f = bas - p[0]; for (int q = 0; q < n && q * ADIM < 9; q++) p[q] += f * (1 - Yum(0, 9, q * ADIM)); }
            if (!disSon && !kesik) { var f = son - p[n - 1]; for (int q = 0; q < n && q * ADIM < 7; q++) p[n - 1 - q] += f * (1 - Yum(0, 7, q * ADIM)); }
            for (int w = 0; w < tur; w++) { var o = p[0]; for (int k = 1; k < n - 1; k++) { var e = p[k]; var y = o * .25f + e * .5f + p[k + 1] * .25f; o = e; int s = sg[k]; if (s >= 0) { var b = kutu[s]; y.x = Kis(y.x, b.x, b.z); y.y = Kis(y.y, b.y, b.w); } p[k] = y; } }
            vs[n - 1] = kesik ? 12 : 60; for (int k = n - 2; k >= 0; k--)
            {
                float v = 60; if (k > 0) { Vector2 a = p[k] - p[k - 1], b = p[k + 1] - p[k]; float ac = Mathf.Abs(Mathf.Atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y)), u = (a.magnitude + b.magnitude) * .5f; if (ac > .001f) v = Mathf.Clamp(Mathf.Sqrt(yanal * u / ac), 2, 60); }
                vs[k] = Mathf.Min(v, Mathf.Sqrt(vs[k + 1] * vs[k + 1] + 2 * fren * ADIM));
            }
        }
        /// Hedef kaydıysa, yoldan çıkıldıysa ya da görünen yol bittiyse yolu yeniler; en yakın noktayı ilerletir.
        public void Izle(float x, float z, float hx, float hz, float dt, float serit, float yari, int tur, float yanal, float fren)
        {
            say -= dt; float e = 1e9f; int b = i; for (int k = i; k < n && k < i + 14; k++) { float u = (p[k].x - x) * (p[k].x - x) + (p[k].y - z) * (p[k].y - z); if (u < e) { e = u; b = k; } } i = b;
            if (n > 0 && (say > 0 || (Hip(hx - this.hx, hz - this.hz) < 3 && e < 30 && !(kesik && n - i < 40)))) return; this.hx = hx; this.hz = hz; Kur(x, z, serit, yari, tur, yanal, fren); say = .7f;
        }
        public Vector2 Ileri(float m) => p[Mathf.Min(n - 1, i + Mathf.Max(1, Mathf.RoundToInt(m / ADIM)))];
        public float Hiz => Mathf.Min(vs[i], vs[Mathf.Min(n - 1, i + 1)]);
        public bool Bitti => n > 0 && !kesik && i >= n - 2;
    }

    /// Önündekinin çevresinden dolaşma: yolun içinde boş bir yan çizgi seçer, hiçbiri boş değilse hızı keser.
    static class Kacin
    {
        const int EN = 48; static readonly float[] a0 = new float[EN], a1 = new float[EN], ag = new float[EN], av = new float[EN]; static int n; static readonly float[] ADAY = { 0, -.9f, .9f, -1.8f, 1.8f, -2.7f, 2.7f, -3.6f, 3.6f };
        static void Ekle(float dx, float dz, float fx, float fz, float qx, float qz, float hl, float hw, float v, float on, float H)
        {
            float f = dx * fx + dz * fz, l = dx * fz - dz * fx, g = f - hl - on; if (n >= EN || f < -hl * .5f || g > H) return; float vf = qx * fx + qz * fz, vl = qx * fz - qz * fx; if (vf > v + .3f && g > 1) return;
            float l2 = l + vl * Mathf.Clamp(g / Mathf.Max(1.5f, v - vf), 0, 1.4f); a0[n] = Mathf.Min(l, l2) - hw; a1[n] = Mathf.Max(l, l2) + hw; ag[n] = g; av[n] = vf; n++;
        }
        /// ben: atlanacak olan · yari/on: kendi yarı eni ve öne uzunluğu · (hx,hz): hedefteki şey engel sayılmaz · simdi: şu anki kayma. Dönen: sağa kayma (m); sinir: en çok hız.
        public static float Bul(object ben, float x, float z, float fx, float fz, float yari, float on, float v, float hx, float hz, float simdi, out float sinir)
        {
            n = 0; sinir = 99; float H = 3.5f + v * 1.15f;
            for (int i = 0; i < Trafik.arabalar.Count; i++) { var q = Trafik.arabalar[i]; if (q == ben || !q.acik || Hip(q.x - hx, q.z - hz) < 1.6f) continue; float dx = q.x - x, dz = q.z - z; if (dx * dx + dz * dz > (H + 7) * (H + 7)) continue; float c = Mathf.Abs(q.sn * fx + q.cs * fz), s = Mathf.Abs(q.sn * fz - q.cs * fx), a = q.o.l * .5f, b = q.o.w * .5f; Ekle(dx, dz, fx, fz, q.sn * q.v, q.cs * q.v, c * a + s * b, s * a + c * b, v, on, H); }
            for (int i = 0; i < Bot.hepsi.Count; i++) { var q = Bot.hepsi[i]; if (q != ben && Hip(q.x - hx, q.z - hz) > 1.2f) Ekle(q.x - x, q.z - z, fx, fz, q.vx, q.vz, .8f, .42f, v, on, H); }
            if (G.basladi && !G.icerde) { bool mo = Oyuncu.mod == Mod.Motor; if (Hip(Oyuncu.x - hx, Oyuncu.z - hz) > 1.6f) Ekle(Oyuncu.x - x, Oyuncu.z - z, fx, fz, mo ? Motor.vx : Oyuncu.vx, mo ? Motor.vz : Oyuncu.vz, mo ? Motor.Araba ? 2.1f : .9f : .4f, mo ? Motor.Araba ? 1 : .5f : .55f, v, on, H); if (!mo && Motor.Var && Hip(Motor.x - hx, Motor.z - hz) > 1.6f) Ekle(Motor.x - x, Motor.z - z, fx, fz, 0, 0, .8f, .6f, v, on, H); }
            if (n == 0) return 0; float eb = 1e9f, sec = 0, eg = 99, ev = 0, sg = 99, sv = 0;
            for (int k = 0; k < ADAY.Length; k++)
            {
                float o = ADAY[k], b = Mathf.Abs(o) + Mathf.Abs(o - simdi) * .6f, g = 99, gv = 0; for (int j = 0; j < n; j++) if (o + yari + .3f > a0[j] && o - yari - .3f < a1[j] && ag[j] < g) { g = ag[j]; gv = av[j]; }
                if (g < 99) b += 14 + Mathf.Max(0, 12 - g); if (o != 0 && YolUzak(x + fx * 6 + fz * o, z + fz * 6 - fx * o) > 4.3f - yari) b += 9; if (b < eb) { eb = b; sec = o; eg = g; ev = gv; }
            }
            for (int j = 0; j < n; j++) if (simdi + yari + .1f > a0[j] && simdi - yari - .1f < a1[j] && ag[j] < sg) { sg = ag[j]; sv = av[j]; }
            if (eg < 99) sinir = Mathf.Max(0, ev + (eg - 1) * 1.8f); if (sg < 99) sinir = Mathf.Min(sinir, Mathf.Max(eg < 99 ? 0 : 2.2f, sv + sg * 2.4f)); return sec;
        }
    }

    /// Yapay zekâlı motorlu (yarışçı, zabıta, Defne'nin motoru…).
    public class Bot
    {
        public static readonly List<Bot> hepsi = new List<Bot>();
        public float x, y, z, yon, v, vx, vz; public int tip; internal Arac.Duzen D; float arabaDon; public Nesne motor, surucu; public Iskelet s; public Rk harita = 0x8a2fd0;   // harita: haritadaki nokta rengi
        public float hizCarp = 1, serit = 1.5f;      // hizCarp: hız çarpanı (yarışta lastik bant) · serit: yol ekseninden sağa uzaklık
        public bool sinirli, devam, selam, siren, noktasiz;    // sinirli: köşe keser, sert gazlar · devam: RotaSur hedefte yavaşlamaz · selam: el sallar · siren: mavi lamba çakar · noktasiz: haritaya kendi noktasını koyduran (arkadaş motoru)
        public Vector3 Yer => new Vector3(x, y, z); public bool Acik { get => motor.Acik; set { motor.Acik = value; surucu.Acik = value; } }
        readonly Guzergah yol = new Guzergah(); static int sira; int no, takN, surKare = -9; bool dogru; float w, kac, kacH, kacSay, sinir = 99, yat, egim, yunus, yunusV, kalk, tek, gid, geri, geriYon = 1, tak, yolS, cx, cz, hedefV, ehx, ehz, dogruSay, carpSay, ivme, tozSay;

        public static Bot Yap(Rk renk, Gorunus g, float x, float z, float yon, MotorMod mod = default)
        {
            var b = new Bot { x = x, z = z, y = Zemin(x, z), yon = yon, s = new Iskelet(), no = sira++, tip = mod.tip, D = Arac.Dz(mod.tip), cx = x, cz = z, ehx = x, ehz = z }; b.motor = new Nesne("BotMotor", Arac.MotorAg(renk, mod)); b.surucu = new Nesne("BotSurucu", Insan.Ag(g), b.s.m); hepsi.Add(b); b.Ciz(0, 0); return b;
        }
        public void Sil() { hepsi.Remove(this); motor.Sil(); surucu.Sil(); }
        /// Başka yere koyar (yarış çizgisi, sahne).
        public void Isinla(float px, float pz, float a) { x = cx = px; z = cz = pz; yon = a; v = w = vx = vz = kac = kacH = geri = tak = yat = kalk = 0; takN = 0; yol.n = 0; y = Zemin(x, z); Ciz(0, 0); }

        /// Hedefe doğru v hızıyla sürer (engellere çarpar, viraja göre yavaşlar). Hedefte kendiliğinden durmaz.
        public void Sur(float hx, float hz, float hizi, float dt) { if (dt <= 0) return; long o = Trafik.OlcBas(); Yurut(hx, hz, 1e6f, 1e6f, hizi * hizCarp, dt, false); Trafik.OlcBit(o); }
        /// Yolları izleyerek hedefe gider; hedefe varınca durur (devam açıksa hızını kesmez). Hedef hareketliyse arkasından gelir.
        public void RotaSur(float hx, float hz, float hizi, float dt)
        {
            if (dt <= 0) return; long o = Trafik.OlcBas(); float kay = Hip(hx - ehx, hz - ehz) / dt, u = Hip(hx - x, hz - z); ehx = hx; ehz = hz; hedefV += ((kay > 40 ? 0 : kay) - hedefV) * Mathf.Min(1, dt * 5); hizi *= hizCarp; if (!devam) hizi = Mathf.Min(hizi, hedefV + Mathf.Sqrt(15 * Mathf.Max(0, u - .3f)) + (u > .45f ? .7f : 0));
            if (u < 9) { if ((dogruSay -= dt) <= 0) { dogruSay = .35f; dogru = Isin(new Vector3(x, y + .7f, z), new Vector3(hx, Yuk(hx, hz) + .7f, hz)) > .98f; } } else { dogru = false; dogruSay = 0; }
            if (dogru) Yurut(hx, hz, hx, hz, hizi, dt, true);
            else { yol.Izle(x, z, hx, hz, dt, serit, 3.3f, sinirli ? 36 : 12, sinirli ? 10.5f : 7.5f, sinirli ? 9 : 6.5f); var p = yol.Ileri(2.6f + Mathf.Abs(v) * .42f); Yurut(p.x, p.y, hx, hz, Mathf.Min(hizi, yol.Hiz), dt, true); }
            Trafik.OlcBit(o);
        }
        /// Yeri başkası (ağdan gelen arkadaş) belirler; bot yalnızca hızını duyurur ve çizilir. teker: ön kalkış, yatis: sağa yatma (rad), hava: yerden yükseklik.
        public void Uzaktan(float px, float pz, float a, float hx, float hz, float don, float teker, float yatis, float hava, float dt)
        {
            float sn = Mathf.Sin(a), cs = Mathf.Cos(a), e = v; if (dt > 0) { w = AciFark(yon, a) / dt; surKare = G.kare; } x = px; z = pz; yon = a; vx = hx; vz = hz; v = hx * sn + hz * cs; if (dt > 0) ivme += (Mathf.Clamp((v - e) / dt, -16, 14) - ivme) * Mathf.Min(1, dt * 6); uzak = true; kalk = teker; yat = -yatis; havaY = hava; Ciz(don, dt); uzak = false;
        }
        bool uzak; float havaY;
        void Yurut(float tx, float tz, float hx, float hz, float hizi, float dt, bool rota)
        {
            float dx = tx - x, dz = tz - z, L = Mathf.Max(.3f, Hip(dx, dz)), fx = dx / L, fz = dz / L, av = Mathf.Abs(v); surKare = G.kare; carpSay -= dt;
            if ((kacSay -= dt) <= 0) { kacSay = .1f; kacH = Kacin.Bul(this, x, z, fx, fz, .42f, .9f, av, hx, hz, kac, out sinir); } kac = Mathf.MoveTowards(kac, kacH, dt * 5.5f);
            if (kac != 0) { float up = Mathf.Max(L, 4); dx = fx * up + fz * kac; dz = fz * up - fx * kac; L = Hip(dx, dz); }
            float al = AciFark(yon, Mathf.Atan2(dx, dz)), aa = Mathf.Abs(al), sa = aa > 1.4f ? Mathf.Sign(al) : Mathf.Sin(al), yanal = sinirli ? 11.5f : 8, hed = Mathf.Min(hizi, sinir); hed = Mathf.Min(hed, Mathf.Sqrt(yanal * L / (2 * Mathf.Max(.03f, Mathf.Abs(sa))))); if (aa > 1) hed = Mathf.Min(hed, 3); if (geri > 0) { geri -= dt; hed = -2.6f; }
            float ev = v; v += Mathf.Clamp(hed - v, -14 * dt, (sinirli ? 7.8f : 6.2f) * Mathf.Max(.25f, 1 - Mathf.Max(0, v) / 32) * dt); ivme += ((v - ev) / dt - ivme) * Mathf.Min(1, dt * 12);
            float w0 = geri > 0 ? geriYon * 1.7f : av < 1.5f ? (hizi > .1f ? Mathf.Clamp(al * 3, -2.4f, 2.4f) : 0) : 2 * v * sa / L, wm = Mathf.Min(3.1f, yanal * 1.15f / Mathf.Max(1.5f, av)); w += (Mathf.Clamp(w0, -wm, wm) - w) * Mathf.Min(1, dt * 11); yon += w * dt;
            float ox = x, oz = z, sn = Mathf.Sin(yon), cs = Mathf.Cos(yon); x += sn * v * dt; z += cs * v * dt;
            var n = Carp(ref x, ref z, .5f, y + .25f); if (n != default) { float q = sn * n.x + cs * n.y; if (q * v < 0) { if (-q * v > 5) Vur(-q * v); v *= 1 - Mathf.Min(1, Mathf.Abs(q) * dt * 9); if (v > 0) yon += AciFark(yon, Mathf.Atan2(sn - n.x * q, cs - n.y * q)) * Mathf.Min(1, dt * 4); } }
            if (Trafik.It(ref x, ref z, .42f, y, out var c, out var m)) { float q = (sn * v - c.sn * c.v) * m.x + (cs * v - c.cs * c.v) * m.y; if (q < 0) { if (q < -4) { Vur(-q); c.Sars(m.x * q * .02f, m.y * q * .02f); } v *= 1 + Mathf.Max(-1, (sn * m.x + cs * m.y) * .8f); } }
            Itis(sn, cs, dt);
            // Takılma: önce geri gelip döner, olmazsa yolun ilerisine alınır.
            float ger = Hip(x - ox, z - oz) / dt; yolS += ger * dt; if (yolS > 9) { yolS = 0; takN = 0; } if (geri <= 0 && ger < .5f && hizi > 1.5f) tak += dt * (hed > 1.2f ? 1 : .35f); else tak = Mathf.Max(0, tak - dt * 2);
            if (tak > 1.1f) { tak = yolS = 0; geri = .75f; geriYon = aa < .25f ? -geriYon : Mathf.Sign(al); yol.i = 0; if (++takN >= 3 && rota && !dogru) { takN = 0; Kurtar(); } }
            vx = Mathf.Sin(yon) * v; vz = Mathf.Cos(yon) * v; Ciz(Mathf.Clamp(w * 1.6f / Mathf.Max(1.6f, av), -1, 1), dt);
        }
        void Kurtar() { for (int k = Mathf.Min(yol.n - 1, yol.i + 3); k < yol.n; k++) { var p = yol.p[k]; if (Trafik.EnYakin(p.x, p.y, 3.4f) != null || (k < yol.n - 1 && G.Uzak(p.x, p.y) < 1.5f)) continue; var q = yol.p[Mathf.Min(yol.n - 1, k + 1)] - p; x = p.x; z = p.y; if (q != default) yon = Mathf.Atan2(q.x, q.y); v = 1.5f; geri = w = kac = 0; return; } }
        void Vur(float g) { if (carpSay > 0) return; carpSay = .5f; yunusV += .5f; if (G.Uzak(x, z) < 45) Ses.Cal("carp", Mathf.Clamp01(g * .07f), Yer); }
        /// Öbür botlarla ve oyuncuyla omuz omuza hafif itişme.
        void Itis(float sn, float cs, float dt)
        {
            for (int i = 0; i < hepsi.Count; i++) { var q = hepsi[i]; if (q == this) continue; float dx = x - q.x, dz = z - q.z, u = dx * dx + dz * dz; if (u > .92f || u < 1e-5f) continue; u = Mathf.Sqrt(u); float k = (.96f - u) * .5f / u; x += dx * k; z += dz * k; q.x -= dx * k; q.z -= dz * k; if (dx * sn + dz * cs < 0) v = Mathf.Min(v, Mathf.Max(0, q.v) + .5f); if (Mathf.Abs(v - q.v) > 2) Vur(3); }
            if (!G.basladi || G.icerde) return; bool mo = Oyuncu.mod == Mod.Motor; bool ar = mo && Motor.Araba; float ox = 0, oz = 0; if (ar) { float s1 = Mathf.Sin(Motor.yon), c1 = Mathf.Cos(Motor.yon), f = Kis((x - Motor.x) * s1 + (z - Motor.z) * c1, -1.25f, 1.25f); ox = Motor.x + s1 * f - Oyuncu.x; oz = Motor.z + c1 * f - Oyuncu.z; }
            float ex = x - Oyuncu.x - ox, ez = z - Oyuncu.z - oz, e = Hip(ex, ez), r = ar ? 1.25f : mo ? .98f : .78f; if (e > r || e < 1e-3f || Mathf.Abs(Oyuncu.y - y) > 1.2f) return; ex /= e; ez /= e; float a = r - e; x += ex * a * .7f; z += ez * a * .7f; float px = Oyuncu.x - ex * a * .3f, pz = Oyuncu.z - ez * a * .3f; Carp(ref px, ref pz, .4f, y + .3f); Trafik.Kaydir(mo, px - Oyuncu.x, pz - Oyuncu.z);
            float yak = (sn * v - (mo ? Motor.vx : 0)) * ex + (cs * v - (mo ? Motor.vz : 0)) * ez; if (yak < 0) { if (mo && yak < -1.5f) { Motor.vx += ex * yak * .25f; Motor.vz += ez * yak * .25f; Motor.hiz = Motor.vx * Mathf.Sin(Motor.yon) + Motor.vz * Mathf.Cos(Motor.yon); Vur(-yak); Kamera.sars = Mathf.Max(Kamera.sars, .12f); } if (sn * ex + cs * ez < 0) v *= 1 - Mathf.Min(1, dt * 8); }
        }
        /// Arkadaşın Tofaş'ı: gövde viraja göre yalpalar, sürücü koltukta oturur.
        void ArabaCiz(float don, float dt, float uz)
        {
            arabaDon += (don - arabaDon) * Mathf.Min(1, dt * 10); motor.t.SetPositionAndRotation(new Vector3(x, y + (uzak ? havaY : 0), z), Quaternion.Euler(egim * Mathf.Rad2Deg, yon * Mathf.Rad2Deg, 0)); Arac.TofasKemik(motor.m, arabaDon, tek, yunus, Mathf.Clamp(yat, -.09f, .09f), Mathf.Sin(G.t * 5) * Mathf.Min(.6f, Mathf.Abs(v) * .06f)); motor.Yaz(dt);
            s.Uygula(Poz.Direksiyon, dt, new PozAyar { don = don, selam = selam }); surucu.t.SetPositionAndRotation(motor.t.TransformPoint(motor.m[0].MultiplyPoint3x4(D.otur)), motor.t.rotation * motor.m[0].rotation); surucu.Yaz(dt); if (uz > 110 || dt <= 0 || !motor.Acik) return; var il = new Vector3(vx, 0, vz) * dt; float gc = Gok.gece;
            foreach (float q in LAMBA) { if (gc > .3f) Trafik.Isik(motor.t.TransformPoint(D.far + new Vector3(q * D.lamba, 0, 0)) + il, new Color32(255, 226, 170, 255), .3f, gc * .8f); if (ivme < -3 || gc > .3f) Trafik.Isik(motor.t.TransformPoint(D.stop + new Vector3(q * .6f, 0, 0)) + il, new Color32(255, 36, 24, 255), ivme < -3 ? .24f : .15f, ivme < -3 ? .95f : .4f); } if (gc > .3f) Trafik.YerIsik(motor.t.TransformPoint(new Vector3(0, .1f, 7)) + il, motor.t.forward * 4.6f, motor.t.right * 1.9f, new Color32(255, 214, 150, 255), gc * .4f);
        }
        static readonly float[] LAMBA = { -1, 1 };
        /// Motoru ve sürücüyü çizer. Yalnızca bu çağrılıyorsa bot duruyor demektir (don: gidon −1..1).
        public void Ciz(float don, float dt)
        {
            float sn = Mathf.Sin(yon), cs = Mathf.Cos(yon), ds = (x - cx) * sn + (z - cz) * cs, uz = G.Uzak(x, z); cx = x; cz = z; if (Mathf.Abs(ds) < 3) tek = (tek + ds / D.rAr) % TAU; if (dt > 0 && surKare != G.kare) { v = w = vx = vz = 0; ivme *= .8f; }
            if (dt > 0 && !uzak && uz > 140 && ((G.kare + no) & 3) != 0) { motor.t.position = surucu.t.position = new Vector3(x, y, z); surucu.t.position = motor.t.TransformPoint(D.otur); return; }
            float h1 = Zemin(x + sn * .6f, z + cs * .6f), h0 = Zemin(x - sn * .6f, z - cs * .6f), hh = (h0 + h1) * .5f, eg = -Mathf.Atan((h1 - h0) / 1.2f), q = Mathf.Min(1, dt * 16), av = Mathf.Abs(v); if (dt <= 0 || Mathf.Abs(hh - y) > 1.2f) { y = hh; egim = eg; } else { y += (hh - y) * q; egim += (eg - egim) * q; }
            float d = Mathf.Min(dt, .05f); yunusV += ((Mathf.Clamp(-ivme * .006f, -.05f, .07f) - yunus) * 130 - yunusV * 8) * d; yunus = Mathf.Clamp(yunus + yunusV * d, -.12f, .12f); if (!uzak) kalk += ((sinirli && ivme > 4.6f && v > 1.2f && v < 8 ? .24f : 0) - kalk) * Mathf.Min(1, dt * 5); if (!uzak) yat += ((av < .6f ? .07f : -Mathf.Clamp(Mathf.Atan(v * w / 9.81f) * 1.08f, -.74f, .74f)) - yat) * Mathf.Min(1, dt * 9); gid += (don * .32f - gid) * Mathf.Min(1, dt * 10);
            if (tip == Arac.TOFAS) { ArabaCiz(don, dt, uz); return; } var g = Quaternion.Euler((yunus - kalk) * Mathf.Rad2Deg, 0, 0); float yay = .6f * Mathf.Sin(kalk) + (uzak ? .3f * (1 - Mathf.Cos(kalk)) : 0) - Mathf.Abs(yunus) * .22f; motor.t.SetPositionAndRotation(new Vector3(x, y + (uzak ? havaY : 0), z), Quaternion.Euler(egim * Mathf.Rad2Deg, yon * Mathf.Rad2Deg, yat * Mathf.Rad2Deg)); Arac.MotorKemik(motor.m, g, gid, tek, yay, tip); motor.Yaz(dt);
            s.Uygula(Poz.Sur, dt, D.Ekle(new PozAyar { don = don, gaz = Mathf.Clamp01(ivme * .15f), ayak = av < .8f && !(uzak && havaY > .1f), yatis = -yat, teker = kalk, selam = selam, hiz = av })); surucu.t.SetPositionAndRotation(motor.t.TransformPoint(g * D.otur + new Vector3(0, yay, 0)), motor.t.rotation * g); surucu.Yaz(dt);
            if (uz > 110 || dt <= 0 || !motor.Acik) return; var il = new Vector3(vx, 0, vz) * dt; float gc = Gok.gece;   // ışıklar bir kare sonra çizilir: il payı ekle
            if (gc > .3f) { Trafik.Isik(motor.t.TransformPoint(D.far) + il, new Color32(255, 226, 170, 255), .24f, gc * .8f); Trafik.YerIsik(motor.t.TransformPoint(new Vector3(0, .1f, 5)) + il, motor.t.forward * 4.2f, new Vector3(cs, 0, -sn) * 1.35f, new Color32(255, 214, 150, 255), gc * .4f); }
            if (ivme < -3 || gc > .3f) Trafik.Isik(motor.t.TransformPoint(D.stop) + il, new Color32(255, 36, 24, 255), ivme < -3 ? .17f : .1f, ivme < -3 ? .95f : .4f); if (siren && ((int)(G.t * 7) & 1) == 0) Trafik.Isik(motor.t.TransformPoint(new Vector3(.12f, 1.02f, -.7f)) + il, new Color32(50, 110, 255, 255), .5f, .9f);
            if (sinirli && Mathf.Abs(v * w) > 9 && (tozSay -= dt) <= 0) { tozSay = .07f; Oyun.parca.Ekle(new Vector3(x - sn * .6f, y + .12f, z - cs * .6f), new Vector3(G.Ras(-.4f, .4f), .5f, G.Ras(-.4f, .4f)), .5f, .1f, .5f, new Color32(188, 178, 162, 255), .3f); }
        }
    }
}
