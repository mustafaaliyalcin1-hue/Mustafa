using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Text;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using Debug = UnityEngine.Debug;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Çekimde oynayan karakter: oyundaki görünüş ve pozlarla, ama yönetmenin dediğini yapar.
    public sealed class Akt
    {
        public string id; public Nesne n, agiz; public Iskelet s = new Iskelet(); public float x, y, z, yon, hedefYon, hiz; public Poz poz = Poz.Bekle; public PozAyar ay; public Vector2? yol; public float yolHiz = 1.5f, donus = 7;
        public Func<Vector3> bak; public float konus, agizF; public int tohum; public bool acik = true, sabitY; public string jest = ""; float ag; public Func<(Vector3 p, Quaternion q)> tasi; public bool halay; public float zip;
        public Vector3 Yer => new Vector3(x, y, z); public Vector3 Yuz => n.t.TransformPoint(s.m[Insan.KAFA].MultiplyPoint3x4(new Vector3(0, 1.56f, .04f)));
        static readonly Vector3 KAFA0 = new Vector3(0, 1.44f, 0), AGIZ = new Vector3(0, 1.528f, .153f);
        public Akt(string id, Gorunus g, float x, float z, float yon)
        {
            this.id = id; n = new Nesne("Akt_" + id, Insan.Ag(g), s.m); s.son = Jest; this.yon = hedefYon = yon; tohum = id.Length * 7 + id[0]; Koy(x, z, yon);
            var b = new Yapi { kemik = Insan.KAFA }; b.Kutu(0, 1.528f, .153f, .078f, .052f, .022f, 0x3a1210); b.Kutu(0, 1.545f, .163f, .056f, .013f, .006f, 0xf3ede2); b.Kutu(0, 1.51f, .162f, .042f, .014f, .006f, 0xb85a52); agiz = new Nesne("AktAgiz", b.Ag("Agiz", 1.4f)) { Acik = false };
        }
        public void Koy(float px, float pz, float a) { x = px; z = pz; yon = hedefYon = a; yol = null; if (!sabitY) y = Basamak.Yer(x, z); hiz = 0; s.Uygula(poz, 0, ay); }
        public void Don(float a) { yol = null; hedefYon = a; }
        public void Don(Akt b) => Don(b.Yer);
        public void Don(Vector3 b) { yol = null; hedefYon = Mathf.Atan2(b.x - x, b.z - z); }
        public void Git(float px, float pz, float v = 1.5f) { yol = new Vector2(px, pz); yolHiz = v; }
        /// Pozun üstüne eklenen el, baş hareketleri (T: hedef açılar).
        void Jest(Vector3[] T)
        {
            const int GO = Insan.GOVDE, K = Insan.KAFA, KL = Insan.KOLL, OL = Insan.ONL, KR = Insan.KOLR, OR = Insan.ONR; float t = Film.t;
            switch (jest)
            {
                case "goster": T[KL] = new Vector3(-1.5f, 0, .1f); T[OL] = new Vector3(-.08f, 0, 0); break;                                             // sağ elle ileriyi göster
                case "gosterSol": T[KR] = new Vector3(-1.5f, 0, -.1f); T[OR] = new Vector3(-.08f, 0, 0); break;
                case "gosterYan": T[KL] = new Vector3(-.5f, 0, 1.25f); T[OL] = new Vector3(-.2f, 0, 0); break;                                             // sağ yana
                case "gosterYanSol": T[KR] = new Vector3(-.5f, 0, -1.25f); T[OR] = new Vector3(-.2f, 0, 0); break;
                case "bel": T[KL] = new Vector3(.28f, 0, .82f); T[OL] = new Vector3(-.25f, 0, -1.55f); T[KR] = new Vector3(.28f, 0, -.82f); T[OR] = new Vector3(-.25f, 0, 1.55f); break;   // eller belde
                case "kavus": T[KL] = new Vector3(-.5f, 0, .2f); T[OL] = new Vector3(-1.25f, 0, -1.15f); T[KR] = new Vector3(-.6f, 0, -.2f); T[OR] = new Vector3(-1.4f, 0, 1.15f); break;  // kolları kavuştur
                case "omuz": { float k = .5f + .5f * Mathf.Sin(t * 5); T[KL] = new Vector3(-.35f, 0, .3f + .12f * k); T[OL] = new Vector3(-1.3f, .8f, 0); T[KR] = new Vector3(-.35f, 0, -.3f - .12f * k); T[OR] = new Vector3(-1.3f, -.8f, 0); T[K].z = .14f; break; }                         // omuz silk
                case "alin": T[KL] = new Vector3(-1.35f, 0, .05f); T[OL] = new Vector3(-2.0f, 0, -.62f); T[K].x = .3f; break;                               // eli alnında
                case "cene": T[KL] = new Vector3(-.62f, 0, .05f); T[OL] = new Vector3(-2.3f, 0, -.62f); T[KR] = new Vector3(-.5f, 0, -.1f); T[OR] = new Vector3(-1.35f, 0, 1.1f); break;     // çenesini tut
                case "hayir": T[K].y = Mathf.Sin(t * 9) * .32f; break;
                case "evet": T[K].x = .1f + Mathf.Sin(t * 8) * .16f; break;
                case "yalvar": T[KL] = new Vector3(-.75f, 0, 0); T[KR] = new Vector3(-.75f, 0, 0); T[OL] = new Vector3(-1.35f + .08f * Mathf.Sin(t * 6), 0, -.62f); T[OR] = new Vector3(-1.35f + .08f * Mathf.Sin(t * 6), 0, .62f); T[GO].x += .12f; break;
                case "bekle": T[KL] = new Vector3(-1.35f, 0, .1f); T[OL] = new Vector3(-.75f, 0, 0); break;                                                  // dur işareti
                case "yaz": T[KL] = new Vector3(-.72f, 0, -.1f); T[OL] = new Vector3(-1.05f + Mathf.Sin(t * 13) * .06f, 0, -.5f + Mathf.Sin(t * 5) * .1f); T[KR] = new Vector3(-.6f, 0, 0); T[OR] = new Vector3(-1.1f, 0, .55f); T[K].x = .32f; break;       // deftere yaz
                case "duduk": T[KL] = new Vector3(-1.1f, 0, .02f); T[OL] = new Vector3(-2.05f, 0, -.66f); break;
                case "kulak": T[KL] = new Vector3(-1.2f, 0, .75f); T[OL] = new Vector3(-2.1f, 0, 0); T[K].z = -.2f; break;
                case "telefon": T[KL] = new Vector3(-.9f, 0, .35f); T[OL] = new Vector3(-2.2f, -.1f, 0); break;
                case "egil": T[GO].x += .5f; T[K].x -= .25f; break;
                case "bagla": T[KL] = new Vector3(-.12f, 0, .1f); T[OL] = new Vector3(-.75f, 0, -.72f); T[KR] = new Vector3(-.12f, 0, -.1f); T[OR] = new Vector3(-.75f, 0, .72f); T[K].x = .3f; T[GO].x += .1f; break;   // eller önde bağlı, saygı duruşu
                case "it": T[KL] = T[KR] = new Vector3(-1.45f, 0, 0); T[OL] = T[OR] = new Vector3(-.12f, 0, 0); T[GO].x = .55f; T[K].x = -.35f; break;                                  // araba it
                case "olta": T[KL] = new Vector3(-.75f, 0, -.05f); T[OL] = new Vector3(-.55f, 0, -.25f); T[KR] = new Vector3(-.95f, 0, .1f); T[OR] = new Vector3(-.4f, 0, .4f); break;
                case "cok": T[K].x = .42f; T[GO].x += .12f; break;                                                                                           // başı önde
            }
            if (konus > 0) { T[K].x += Mathf.Sin(t * 7.3f + tohum) * .05f; T[K].z += Mathf.Sin(t * 3.1f + tohum) * .05f; if (jest == "" && (poz == Poz.Bekle)) { float a = Mathf.Sin(t * 3.4f + tohum), b = Mathf.Max(0, Mathf.Sin(t * 2.1f + tohum)); T[KL].x = -.45f - .3f * a; T[OL].x = -1.2f + .3f * Mathf.Sin(t * 5.1f); T[KL].z = .18f; T[KR].x = -.2f - .35f * b; T[OR].x = -.5f - .7f * b; } }
            float hy = 0, hp = 0; if (bak != null) { var h = bak() - (Yer + Vector3.up * 1.5f); float d = Hip(h.x, h.z); hy = Mathf.Clamp(AciFark(yon, Mathf.Atan2(h.x, h.z)), -1.15f, 1.15f); hp = Mathf.Clamp(-Mathf.Atan2(h.y, d), -.6f, .6f); if (jest != "hayir") T[K].y = T[K].y * .25f + hy * .72f; else T[K].y += hy * .72f; T[GO].y += hy * .22f; T[K].x += hp; }
        }
        public void Adim(float dt)
        {
            if (yol.HasValue) { float dx = yol.Value.x - x, dz = yol.Value.y - z, u = Hip(dx, dz); if (u < .06f) { yol = null; hiz = 0; } else { float a = Mathf.Atan2(dx, dz); hedefYon = a; float f = Mathf.Abs(AciFark(yon, a)); hiz = Mathf.MoveTowards(hiz, yolHiz * Mathf.Clamp01(1.4f - f), dt * 7); float ad = Mathf.Min(u, hiz * dt); x += dx / u * ad; z += dz / u * ad; } } else hiz = Mathf.MoveTowards(hiz, 0, dt * 9);
            yon += AciFark(yon, hedefYon) * (1 - Mathf.Exp(-donus * dt)); if (!sabitY) { float h = Basamak.Yer(x, z); y = Mathf.Abs(h - y) > .6f ? h : Mathf.Lerp(y, h, 1 - Mathf.Exp(-14 * dt)); }
            var p = yol.HasValue || hiz > .15f ? poz == Poz.Kucak ? Poz.Kucak : Poz.Yuru : poz; var o = ay; if (p == Poz.Yuru || p == Poz.Kucak) o.hiz = hiz; if (halay) { s.faz = Film.vurus * Mathf.PI; } s.Uygula(p, dt, o); if (halay) { int hy = Mathf.FloorToInt(Film.vurus) & 1; float tk = Mathf.Max(0, Mathf.Sin((Film.vurus - Mathf.Floor(Film.vurus)) * Mathf.PI)); Oyuncu.BukM(s.m, hy == 0 ? 7 : 9, -.62f * tk); Oyuncu.BukM(s.m, hy == 0 ? 8 : 10, .5f * tk); } n.Acik = acik; if (acik) { if (tasi != null) { var (tp, tq) = tasi(); n.t.SetPositionAndRotation(tp, tq); x = tp.x; y = tp.y; z = tp.z; yon = hedefYon = tq.eulerAngles.y * Mathf.Deg2Rad; } else n.Koy(x, y + zip, z, yon); n.Yaz(dt); }
            float hedef = 0; if (konus > 0) { konus -= dt; agizF += dt; hedef = .25f + .75f * Mathf.Abs(Mathf.Sin(agizF * 15.5f)) * (.55f + .45f * Mathf.Sin(agizF * 6.1f)); } ag = Mathf.Lerp(ag, hedef, 1 - Mathf.Exp(-26 * dt)); agiz.Acik = acik && ag > .06f; if (agiz.Acik) { agiz.m[Insan.KAFA] = s.m[Insan.KAFA] * Matrix4x4.TRS(AGIZ, Quaternion.identity, new Vector3(1 - ag * .2f, ag, 1)) * Matrix4x4.Translate(-AGIZ); agiz.t.SetPositionAndRotation(n.t.position, n.t.rotation); agiz.Yaz(dt); }
        }
        public void Sil() { n.Sil(); agiz.Sil(); }
    }

    /// Film motoru: kamera, kayıt (görüntü + oyunun gerçek sesi), olay günlüğü (altyazı ve kesmeler kurguda buradan okunur).
    public static partial class Film
    {
        public static float t, sahneT, ortam = .4f, vurus, mir = 2.3f; public static readonly List<Akt> akt = new List<Akt>(); static readonly List<Func<float, bool>> her = new List<Func<float, bool>>(); public static string klasor = "."; public static bool dik;
        // ---- kamera
        static Func<float, (Vector3 p, Vector3 h, float fov)> kam; static float kamT, el = 1, odak = -1; static DepthOfField dof; static Vector3 sonP; static float sarsT, sarsG;
        public static void Kur() { Test.EkleSira("film", a => Oyna(a)); Test.Ekle("filmklasor", a => klasor = a[1]); }
        static float Fov(float f) => dik ? 2 * Mathf.Atan(Mathf.Tan(f * Mathf.Deg2Rad / 2) * 1.42f) * Mathf.Rad2Deg : f;
        /// Sabit ya da yavaşça kayan çekim.
        static void K(Vector3 p, Vector3 h, float fov = 34, Vector3? p2 = null, Vector3? h2 = null, float sn = 6, float fov2 = 0) { Vector3 a = p, b = p2 ?? p, c = h, d = h2 ?? h; float f2 = fov2 > 0 ? fov2 : fov; KamF(u => { float k = Mathf.Clamp01(u / sn); k = k * k * (3 - 2 * k) * .35f + k * .65f; return (Vector3.Lerp(a, b, k), Vector3.Lerp(c, d, k), Mathf.Lerp(fov, f2, k)); }); }
        static void KamF(Func<float, (Vector3, Vector3, float)> f) { kam = f; kamT = 0; odak = -1; dofUz = 0; Kes(); }
        static float dofUz;
        /// Aktörün yüzüne göre çekim: aci° (0 önden, +sağından), uz metre, ky kamera yüksekliği, by bakılan yükseklik, it: içeri yavaş yaklaşma (metre).
        static void Yuz(Akt a, float aci, float uz = 1.95f, float ky = 1.52f, float by = 1.43f, float fov = 30, float it = .14f, float kay = 0) { float r = a.hedefYon + aci * Mathf.Deg2Rad; if (a.bak != null) { var g = a.bak() - a.Yer; r += Mathf.Clamp(AciFark(a.hedefYon, Mathf.Atan2(g.x, g.z)), -1.1f, 1.1f) * .6f; } var o = a.Yer; if (a.yol.HasValue) o = new Vector3(a.yol.Value.x, a.y, a.yol.Value.y); Vector3 D(float u) => o + new Vector3(Mathf.Sin(r) * u, ky, Mathf.Cos(r) * u); var yan = new Vector3(Mathf.Cos(r), 0, -Mathf.Sin(r)); K(D(uz), o + Vector3.up * by, fov, D(uz - it) + yan * kay, null, 5); dofUz = uz; }
        /// a'nın omzunun üstünden b'ye (yan: +1 sağ omuz, −1 sol omuz).
        static void Omuz(Akt a, Akt b, int yan = 1, float fov = 30, float geri = 1.0f, float it = .12f) { var d = b.Yer - a.Yer; d.y = 0; float u = d.magnitude; d /= u; var s = new Vector3(d.z, 0, -d.x) * yan; var p = a.Yer - d * geri + s * .52f + Vector3.up * 1.68f; var h = b.Yer + Vector3.up * 1.47f - s * .06f; K(p, h, fov, p + d * it, h, 5); dofUz = u + geri; }
        /// İkili çekim: iki kişiye yandan.
        static void Ikili(Akt a, Akt b, int yan = 1, float uz = 2.6f, float ky = 1.5f, float fov = 34, float kay = .25f, float don = 0) { var o = (a.Yer + b.Yer) / 2; var d = b.Yer - a.Yer; d.y = 0; float L = d.magnitude / 2; d.Normalize(); var s = new Vector3(d.z, 0, -d.x) * yan; if (dik) { fov = Mathf.Max(fov, 40); float T = Mathf.Tan(fov * Mathf.Deg2Rad / 2) * 1.42f * 9 / 16, c = Mathf.Cos(don * Mathf.Deg2Rad), si = Mathf.Sin(don * Mathf.Deg2Rad); uz = (L * c + .44f) / T + L * Mathf.Abs(si); kay = 0; s = s * c + d * si; } K(o + s * uz + Vector3.up * ky - d * kay, o + Vector3.up * 1.22f, fov, o + s * (uz - .1f) + Vector3.up * ky + d * kay, null, 6); dofUz = uz; }
        /// Hareketli hedefi izleyen kamera: ofs hedefin yönüne göre (sağ, yukarı, ileri).
        static void Takip(Func<Vector3> yer, Func<float> yon, Vector3 ofs, Vector3 bakOfs, float fov = 42, float yumus = 5, float donYumus = 4) { Vector3 p = default, h = default; float a = 0; bool ilk = true; KamF(u => { var o = yer(); float y = yon(); if (ilk) { a = y; } a += AciFark(a, y) * (1 - Mathf.Exp(-donYumus * dtS)); var q = Quaternion.Euler(0, a * Mathf.Rad2Deg, 0); var hp = o + q * ofs; var hh = o + q * bakOfs; if (ilk) { p = hp; h = hh; ilk = false; } p = Vector3.Lerp(p, hp, 1 - Mathf.Exp(-yumus * dtS)); h = Vector3.Lerp(h, hh, 1 - Mathf.Exp(-yumus * 1.6f * dtS)); return (p, h, fov); }); }
        static void Sars(float g, float sn = .35f) { sarsG = g; sarsT = sn; }
        static float dtS; static bool oyunKam;
        /// Oyunun kendi kamerası (küçük oyunlarda açıyı oyun verir).
        static void OyunKam() { kam = null; oyunKam = true; Kamera.Isinla(); Kes(); }
        /// Oyunun deneme komutunu hemen çalıştırır (kuyruk film sürerken doludur). "git x z yön" da burada.
        static void Km(string s) { var a = s.Split(' '); if (a[0] == "git") { Oyuncu.Isinla(Test.F(a[1]), Test.F(a[2]), a.Length > 3 ? Test.F(a[3]) : 0); return; } var ek = (Dictionary<string, Func<string[], IEnumerator>>)typeof(Test).GetField("ek", System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.NonPublic).GetValue(null); if (!ek.TryGetValue(a[0], out var f)) { Debug.LogError("[film] komut yok: " + a[0]); return; } var e = f(a); if (e != null) Oyun.I.StartCoroutine(e); }
        /// Oyuncunun yönüne göre duran kamera (sağ, yukarı, ileri).
        static void OyK(Vector3 ofs, Vector3 bak, float fov = 40, float yumus = 6) => Takip(() => new Vector3(Oyuncu.x, Oyuncu.y, Oyuncu.z), () => Oyuncu.yon, ofs, bak, fov, yumus, 3);
        /// Oyunun ana döngüsünden, oyun kamerasının yerine çağrılır.
        public static void Adim(float dt)
        {
            if (!calisiyor) return; dtS = dt; t += dt; if (yayasiz) DevriyeGizle(); for (int i = her.Count - 1; i >= 0; i--) if (!her[i](dt)) her.RemoveAt(i); foreach (var a in akt) a.Adim(dt); if (kam == null) { if (dof != null) dof.active = false; if (oyunKam) Kamera.Adim(dt); return; }
            var (p, h, f) = kam(kamT); kamT += dt; float e = el * .011f * Mathf.Clamp(f / 34, .5f, 1.4f); Vector3 N(float s) => new Vector3(Mathf.PerlinNoise(t * .55f, s) - .5f, Mathf.PerlinNoise(t * .62f, s + 9) - .5f, Mathf.PerlinNoise(t * .5f, s + 20) - .5f);
            float uz = (h - p).magnitude; p += N(3) * e * 1.6f; h += N(40) * e * uz * 1.5f; if (sarsT > 0) { sarsT -= dt; float g = sarsG * Mathf.Clamp01(sarsT * 4); h += new Vector3(Mathf.Sin(t * 71), Mathf.Sin(t * 83 + 1), Mathf.Sin(t * 67 + 2)) * g * uz * .03f; }
            foreach (var a in akt) if (a.acik && a.tasi == null && Hip(a.x - p.x, a.z - p.z) < .95f) { a.n.Acik = false; a.agiz.Acik = false; } Oyun.kam.transform.SetPositionAndRotation(p, Quaternion.LookRotation(h - p)); Oyun.kam.fieldOfView = Fov(f); Oyun.kam.nearClipPlane = .08f; if (dof != null) { dof.active = dofUz > 0 && dofUz < 9; if (dof.active) { dof.gaussianStart.value = dofUz * 1.6f + 1.2f; dof.gaussianEnd.value = dofUz * 1.6f + 13; } }
        }
        // ---- kayıt
        static bool calisiyor, kayit, sesAcik; static Process ff; static Texture2D doku; static List<float> ses = new List<float>(); static StringBuilder olay = new StringBuilder(); static int kareNo; static string adi; static byte[] tampon;
        static int FPS => Mathf.RoundToInt(1 / Time.captureDeltaTime); static float KT => kareNo * Time.captureDeltaTime;
        static string J(string s) => "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\""; static string Sy(float f) => f.ToString("0.###", CultureInfo.InvariantCulture);
        static void Not(string tur, string ek) { if (kayit) olay.Append(olay.Length > 0 ? ",\n" : "").Append("{\"t\":" + Sy(KT) + ",\"tur\":" + J(tur) + ek + "}"); }
        static void Kes() => Not("kes", ""); public static void Isaret(string ad) => Not("isaret", ",\"ad\":" + J(ad));
        static void Ac(string ad)
        {
            adi = ad; kareNo = 0; olay.Clear(); ses.Clear(); int w = Screen.width, h = Screen.height; doku = new Texture2D(w, h, TextureFormat.RGB24, false); tampon = new byte[w * h * 3];
            ff = Process.Start(new ProcessStartInfo("/usr/local/bin/ffmpeg", $"-y -loglevel error -f rawvideo -pix_fmt rgb24 -s {w}x{h} -r {FPS} -i - -vf vflip,format=yuv420p -c:v libx264 -preset veryfast -crf 13 -g 15 -colorspace bt709 -color_primaries bt709 -color_trc bt709 \"{klasor}/{ad}.mp4\"") { UseShellExecute = false, RedirectStandardInput = true }); Devam();
        }
        static void Devam() { kayit = true; Test.cekiyor = true; Not("kes", ""); }
        static void Dur() { kayit = false; Test.cekiyor = false; }
        static void Kapat()
        {
            Dur(); ff.StandardInput.BaseStream.Flush(); ff.StandardInput.Close(); ff.WaitForExit(); int sr = AudioSettings.outputSampleRate; using (var b = new BinaryWriter(File.Create($"{klasor}/{adi}.wav"))) { int n = ses.Count * 2; b.Write(Encoding.ASCII.GetBytes("RIFF")); b.Write(36 + n); b.Write(Encoding.ASCII.GetBytes("WAVEfmt ")); b.Write(16); b.Write((short)1); b.Write((short)2); b.Write(sr); b.Write(sr * 4); b.Write((short)4); b.Write((short)16); b.Write(Encoding.ASCII.GetBytes("data")); b.Write(n); foreach (float v in ses) b.Write((short)(Mathf.Clamp(v, -1, 1) * 32767)); }
            File.WriteAllText($"{klasor}/{adi}.json", $"{{\"ad\":{J(adi)},\"kare\":{kareNo},\"fps\":{FPS},\"olay\":[\n{olay}\n]}}"); Debug.Log($"[film] {adi} {kareNo} kare {Time.realtimeSinceStartup - bas:0} sn");
        }
        static IEnumerator SesTopla()
        {
            AudioRenderer.Start(); while (true) { int n = AudioRenderer.GetSampleCountForCaptureFrame() * 2; if (n > 0) { var b = new Unity.Collections.NativeArray<float>(n, Unity.Collections.Allocator.Temp); if (AudioRenderer.Render(b) && kayit) for (int i = 0; i < n; i++) ses.Add(b[i]); b.Dispose(); } yield return null; }
        }
        static IEnumerator KareTopla()
        {
            var son = new WaitForEndOfFrame(); while (true) { yield return son; if (!kayit || !Oyun.kam.enabled) continue; doku.ReadPixels(new Rect(0, 0, doku.width, doku.height), 0, 0, false); doku.GetRawTextureData<byte>().CopyTo(tampon); ff.StandardInput.BaseStream.Write(tampon, 0, tampon.Length); kareNo++; }
        }
        // ---- yönetmen yardımcıları
        static float bas; static readonly Dictionary<string, Akt> kadro = new Dictionary<string, Akt>();
        /// Karakteri sahneye alır (oyundaki aslı gizlenir).
        static Akt Al(string id, float x, float z, float yon = 0) { if (!kadro.TryGetValue(id, out var a)) { a = new Akt(id, id == "abi" ? Oyuncu.GorunusAl() : Insan.Kisi[id], x, z, yon); if (Kisiler.hepsi.TryGetValue(id, out var k)) { k.gizli = true; k.sahipli = true; k.n.Acik = false; a.tohum = k.tohum; } kadro[id] = a; akt.Add(a); } a.acik = true; a.poz = Poz.Bekle; a.ay = default; a.jest = ""; a.bak = null; a.konus = 0; a.donus = 7; a.tasi = null; a.halay = false; a.zip = 0; a.Koy(x, z, yon); return a; }
        static Akt Fig(string id, Gorunus g, float x, float z, float yon = 0) { if (!kadro.TryGetValue(id, out var a)) { a = new Akt(id, g, x, z, yon); kadro[id] = a; akt.Add(a); } a.acik = true; a.Koy(x, z, yon); return a; }
        static void Bosalt() { foreach (var a in akt) { a.acik = false; a.n.Acik = false; a.agiz.Acik = false; } }
        static WaitForSeconds B(float sn) => new WaitForSeconds(sn);
        static float SozSn(string m) => Mathf.Clamp(.62f + m.Length * .056f, 1.15f, 4.6f);
        /// Konuşma: ağız oynar, karakterin oyundaki mırıltı sesi çıkar, altyazı günlüğe yazılır.
        static IEnumerator Soz(Akt a, string metin, float ek = .22f, string jest = null, float sn = 0) { if (sn <= 0) sn = SozSn(metin); if (jest != null) a.jest = jest; a.konus = sn * .82f; Ses.Mirilti(a.tohum, sn * .8f); Not("soz", ",\"kim\":" + J(a.id) + ",\"m\":" + J(metin) + ",\"sn\":" + Sy(sn)); yield return B(sn + ek); if (jest != null && a.jest == jest) a.jest = ""; }
        static void Bakis(Akt a, Akt b) { a.bak = () => b.Yuz; b.bak = () => a.Yuz; }
        static void Kart(string ad, string alt = "") => Not("kart", ",\"ad\":" + J(ad) + ",\"alt\":" + J(alt));
        static void Kimlik(string ad, string alt) => Not("kimlik", ",\"ad\":" + J(ad) + ",\"alt\":" + J(alt));
        /// Gerçek oyuncuyu (ve motoru) gizleyip sahneye yakın tutar: dünya onun çevresinde yaşar.
        static void Sahne(float x, float z, float saat, bool oyuncu = false) { G.k.saat = saat; HavaKoy(0); if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true); Oyuncu.Isinla(x, z, 0); G.kilit = !oyuncu; gizliOyuncu = !oyuncu; kam = null; }
        static bool gizliOyuncu; static int havaN;
        /// Hava: 0 açık, 1 bulut, 2 yağmur, 3 kar, 4 sis; hemen yerleşir ve değişmez.
        static void HavaKoy(int n) { havaN = n; Hava.hal = n; Hava.kapali = n == 0 ? 0 : n == 1 ? .75f : n == 4 ? .7f : n == 3 ? .8f : 1; Hava.yagis = n == 2 || n == 3 ? 1 : 0; Hava.karPay = n == 3 ? 1 : 0; Hava.sis = n == 4 ? 1 : n == 2 ? .16f : n == 3 ? .26f : 0; Hava.ortu = n == 3 ? 1 : 0; Hava.islak = n == 2 ? 1 : 0; typeof(Hava).GetField("degisim", System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.NonPublic).SetValue(null, 1e9f); }
        static bool yayasiz; static readonly System.Reflection.FieldInfo devriyeF = typeof(Zabita).GetField("yaya", System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.NonPublic);
        /// Yayalar kapalıyken oyunun yürüyen devriyesi de gizlenir (sahnede iki zabıta olmasın).
        static void DevriyeGizle() { var m = devriyeF.GetValue(null); if (m != null && m.GetType().GetField("n", (System.Reflection.BindingFlags)60).GetValue(m) is Nesne n) n.Acik = false; }
        static void YayaYok(bool v) { yayasiz = v; YayaYok2(v); }
        static void YayaYok2(bool v) => typeof(Yayalar).GetField("yok", System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.NonPublic).SetValue(null, v);
        static void TrafikYok(bool v) { typeof(Trafik).GetField("yok", System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.NonPublic).SetValue(null, v); if (v) foreach (var c in Trafik.arabalar) if (!c.ozel) { c.acik = false; c.n.Acik = false; } }
        static IEnumerator Oyna(string[] a)
        {
            // film <sahne> [çıktı adı]
            bas = Time.realtimeSinceStartup; dik = Screen.height > Screen.width; Test.kamera = true; Test.tembel = true; calisiyor = true; Gosterge.Goster(false); foreach (var r in new[] { Arayuz.hudKok, Arayuz.mesajKok, Arayuz.dokunKok, Arayuz.balonKok }) { var g = r.GetComponent<CanvasGroup>(); if (g == null) g = r.gameObject.AddComponent<CanvasGroup>(); g.alpha = 0; }
            var boru = UniversalRenderPipeline.asset; boru.msaaSampleCount = Screen.height < 700 ? 1 : 2; boru.shadowDistance = 60; G.ayar.ses = 1; G.ayar.muzik = 0; G.k.rehber.kapali = true; G.k.tok = G.k.su = G.k.uyku = 100; her.Add(dt => { G.k.tok = G.k.su = G.k.uyku = 95; if (gizliOyuncu) Oyuncu.n.Acik = false; else Oyuncu.n.Acik = true; return true; });
            var pr = Oyun.hacim.profile; if (!pr.TryGet(out dof)) dof = pr.Add<DepthOfField>(true); dof.mode.Override(DepthOfFieldMode.Gaussian); dof.gaussianMaxRadius.Override(1.1f); dof.highQualitySampling.Override(true); dof.active = false;
            Oyun.I.StartCoroutine(SesTopla()); Oyun.I.StartCoroutine(KareTopla()); yield return null;
            var m = typeof(Film).GetMethod(a[1], System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Public); if (m == null) { Debug.LogError("[film] sahne yok " + a[1]); yield break; }
            var e = (IEnumerator)m.Invoke(null, null); var yig = new Stack<IEnumerator>(); yig.Push(e);
            while (yig.Count > 0) { object c = null; try { if (!yig.Peek().MoveNext()) { yig.Pop(); continue; } c = yig.Peek().Current; } catch (Exception x) { Debug.LogException(x); break; } if (c is IEnumerator i) yig.Push(i); else yield return c; }
            if (ff != null && !ff.HasExited) Kapat();
        }
    }
}
