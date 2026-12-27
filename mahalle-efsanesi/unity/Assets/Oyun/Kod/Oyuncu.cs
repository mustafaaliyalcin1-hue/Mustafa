using System.Collections;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    public enum Mod { Yaya, Motor, Dusme }

    /// Zemini izler: yokuşta birebir, kaldırım ve iskele basamağında yumuşak (yaya) ya da yaylı (motorun tekeri).
    public struct Basamak
    {
        public float fark, hiz; float ex, ez, eh; bool var;
        /// Kasisler (x, z, yol doğuya mı uzanıyor). İlk dördünü dünya çizer, ötekileri Motor; hızlı geçen uçar.
        public static readonly (float x, float z, bool X)[] KASIS = { (-31, 10, true), (28, 10, true), (0, -20, false), (88, -98, true), (-62, -66, false), (56, -118, false), (118, -66, false), (-128, -20, false), (0, -122, false) };
        public static bool Iskelede(float x, float z) => Mathf.Abs(x - ISKELE_X) < ISKELE_W / 2 && z > 124 && z < ISKELE_Z1 || Mathf.Abs(z - AISK_Z) < ISKELE_W / 2 && x > AISK_X0 && x < AISK_X1 && Taban(x, z) < .08f;
        /// Basılan yükseklik: Harita.Zemin + kasis.
        public static float Yer(float x, float z)
        {
            float h = Zemin(x, z) + Rampa.Ek(x, z); foreach (var k in KASIS) { float a = Mathf.Abs(k.X ? x - k.x : z - k.z); if (a < .35f && Mathf.Abs(k.X ? z - k.z : x - k.x) < 4) h += .07f * Mathf.Min(1, (.35f - a) * 5); } return h;
        }
        void Git(float x, float z) { float h = Yer(x, z); if (var && !(Iskelede(ex, ez) && Iskelede(x, z))) fark -= h - eh - (Rampa.Yer(x, z) - Rampa.Yer(ex, ez)); ex = x; ez = z; eh = h; var = true; }
        public float Izle(float x, float z, float dt, float k = 14) { Git(x, z); fark *= Mathf.Exp(-k * dt); return eh + fark; }
        /// yuk: üstündeki yük (eksi: çöker, artı: uzar)
        public float Yayla(float x, float z, float dt, float yuk) { Git(x, z); hiz += ((yuk - fark) * 300 - hiz * 15) * dt; fark = Kis(fark + hiz * dt, -.11f, .3f); return eh + fark; }
        public void Sifirla() { fark = hiz = 0; var = false; }
    }

    /// Oyuncu karakteri: yürüme, koşma, zıplama, düşme, motora binme/inme.
    public static class Oyuncu
    {
        public static float x, y, z, yon, vx, vz, vy, hiz; public static Mod mod; public static bool havada;
        public static Nesne n; public static Iskelet s; public static Poz? ozel; public static PozAyar ozelAyar; public static float? hedefYon; public static System.Func<(Vector3 p, Quaternion q)> sirt;   // ozel: sahnelerde zorla poz · hedefYon: zorla dönüş · sirt: arkadaşının motorunda arka koltuk
        public static Vector3 Yer => new Vector3(x, y, z);
        public static bool SelamVar => selam > 0; public static void SelamVer() => selam = 1.2f;
        public static bool MotorYakin => Motor.Var && mod == Mod.Yaya && sirt == null && !G.icerde && (Motor.Araba ? ArabaYakin : G.Uzak(Motor.x, Motor.z) < 2.3f);
        static bool ArabaYakin { get { float dx = x - Motor.x, dz = z - Motor.z, s = Mathf.Sin(Motor.yon), c = Mathf.Cos(Motor.yon); return Mathf.Abs(dx * c - dz * s) < 2.5f && Mathf.Abs(dx * s + dz * c) < 3.1f; } }
        public static Gorunus GorunusAl() => Giyim(G.k.gor);
        /// Kayıttaki saç, sakal ve kıyafetten görünüş. yalin: kıyafetsiz (terzi önizlemesi) · sapkasiz: berber koltuğu.
        public static Gorunus Giyim(KGor q, bool yalin = false, bool sapkasiz = false) { var g = Insan.Kisi["abi"].Kopya(); g.sacTip = q.sacTip; g.sac = q.sac; g.biyik = q.biyik; g.sakal = q.sakal; g.ust = q.ust; if (!yalin) Terzi.Giydir(g, q.sapka, q.gozluk, q.tip, q.alt, q.taki, sapkasiz); return g; }
        public static void GorunusYenile() { var e = n.Ag; n.Ag = Insan.Ag(Mac.Forma(GorunusAl())); if (e != null) Object.Destroy(e); }
        static float itSn, silk, korun, zipla, yerSn, inis, sonAdim, selam, zipK, ayakK, tozSn; static Basamak bas;

        public static void Kur()
        {
            x = G.k.ox; z = G.k.oz; yon = G.k.oyon; y = Basamak.Yer(x, z); s = new Iskelet(); n = new Nesne("Oyuncu", Insan.Ag(GorunusAl()), s.m); Motor.Kur(); Olay.Dinle("kaydet", Kaydet);
            Olay.Dinle("oyunBasladi", () =>
            {
                itSn = silk = korun = zipla = selam = 0; deniz = 0; Motor.Sifirla(); if (!Motor.Var) return; if (Zemin(Motor.x, Motor.z) < DENIZ + .3f) Motor.Kiyiya(Motor.x);
                if (G.Uzak(Motor.x, Motor.z) < .6f) { var p = InisYeri(); x = p.x; z = p.y; y = Basamak.Yer(x, z); }
            });
        }
        static void Kaydet()
        {
            if (!G.icerde) { var p = deniz > 0 ? new Vector2(kx, kz) : mod == Mod.Motor ? InisYeri() : new Vector2(x, z); G.k.ox = p.x; G.k.oz = p.y; G.k.oyon = yon; }
            G.k.motor.x = Motor.x; G.k.motor.z = Motor.z; G.k.motor.yon = Motor.yon;
        }
        /// Oyuncuyu yaya olarak başka yere koyar (sahne geçişleri).
        public static void Isinla(float px, float pz, float a = 0)
        {
            if (mod == Mod.Motor) Motor.Dur(); x = px; z = pz; y = G.icerde ? Ev.ZEMIN : Basamak.Yer(x, z); yon = a; vx = vz = vy = hiz = 0; havada = false; mod = Mod.Yaya; sirt = null; gecT = itSn = silk = 0; deniz = 0; bas.Sifirla(); Kamera.yaw = a; Kamera.Isinla();
        }
        /// Kısa itiş (kaçınma, savrulma): sn boyunca verilen hızla gider, yürüme girdisi işlemez.
        public static void It(float hx, float hz, float sn) { if (mod != Mod.Yaya) return; vx = hx; vz = hz; itSn = sn; }

        // ---- Binme, inme
        static float gecT, gecS; static Vector3 gecP; static Quaternion gecQ;
        static void Gecis(float sn) { gecT = gecS = sn; gecP = n.t.position; gecQ = n.t.rotation; }
        static void Yerlestir(Vector3 p, Quaternion q, float dt, float kavis = .25f)
        {
            if (gecT <= 0 || (gecP - p).sqrMagnitude > 25) { gecT = 0; n.t.SetPositionAndRotation(p, q); return; }
            gecT = Mathf.Max(0, gecT - dt); float u = 1 - gecT / gecS; u = u * u * (3 - 2 * u); p = Vector3.Lerp(gecP, p, u); p.y += Mathf.Sin(u * Mathf.PI) * kavis; n.t.SetPositionAndRotation(p, Quaternion.Slerp(gecQ, q, u));
        }
        public static void Bin()
        {
            if (mod == Mod.Motor) return; if (G.isAdi == "cay") { Arayuz.KisaMesaj("Tepsiyle motora binilmez. Cemal görse kalbine iner."); return; }
            Gecis(.42f); mod = Mod.Motor; sirt = null; havada = false; vx = vz = vy = hiz = itSn = silk = 0; deniz = 0; Motor.Bindi(); Ses.Cal("sec"); Olay.Yay("bindi");
        }
        /// Motordan iner; hızlıysa ya da yolcu varsa inmez ve false döner. zorla: her durumda indirir.
        public static bool In(bool zorla = false)
        {
            if (mod != Mod.Motor) return true;
            if (!zorla) { if (Motor.YolcuVar) { Arayuz.KisaMesaj("Yolcun var, önce onu bırak."); return false; } if (Mathf.Abs(Motor.hiz) > 5 || Motor.havada || Motor.teker > .2f) { Arayuz.KisaMesaj(Motor.Araba ? "Önce dur abi, kapı uçmasın." : "Önce yavaşla abi, uçmayalım."); return false; } }
            Gecis(.38f); var p = InisYeri(); mod = Mod.Yaya; x = p.x; z = p.y; y = Basamak.Yer(x, z); yon = Motor.yon; vx = vz = vy = hiz = 0; havada = false; bas.Sifirla(); Motor.Dur(); Olay.Yay("indi"); return true;
        }
        static readonly Vector2[] INIS = { new Vector2(-.85f, -.1f), new Vector2(.85f, -.1f), new Vector2(-.85f, -1), new Vector2(.85f, -1), new Vector2(0, -1.5f), new Vector2(0, 1.6f), new Vector2(-1.6f, 0), new Vector2(1.6f, 0) };
        static readonly Vector2[] INIS_A = { new Vector2(-1.35f, -.1f), new Vector2(1.35f, -.1f), new Vector2(-1.35f, -1.4f), new Vector2(1.35f, -1.4f), new Vector2(0, -2.7f), new Vector2(0, 2.7f), new Vector2(-2, .8f), new Vector2(2, .8f) };   // Tofaş: kapıdan
        /// Motorun yanında ayak basılabilir yer: duvarın, arabanın, denizin içi olmaz.
        static Vector2 InisYeri()
        {
            float si = Mathf.Sin(Motor.yon), co = Mathf.Cos(Motor.yon), ed = 1e9f; var en = new Vector2(Motor.x, Mathf.Min(Motor.z, Basamak.Iskelede(Motor.x, Motor.z) ? 999 : 123));
            foreach (var q in Motor.Araba ? INIS_A : INIS)
            {
                float px = Motor.x + co * q.x + si * q.y, pz = Motor.z - si * q.x + co * q.y, sx = px, sz = pz; Carp(ref sx, ref sz, .34f, Motor.y + .3f); float h = Zemin(px, pz);
                bool ok = Hip(sx - px, sz - pz) < .05f && Mathf.Abs(h - Motor.y) < .7f && h > DENIZ + .5f && Isin(new Vector3(Motor.x, Motor.y + .6f, Motor.z), new Vector3(px, Motor.y + .6f, pz)) > .99f;
                if (ok) foreach (var a in Trafik.arabalar) { float dx = px - a.x, dz = pz - a.z, s1 = Mathf.Sin(a.yon), c1 = Mathf.Cos(a.yon); if (Mathf.Abs(dx * s1 + dz * c1) < 3.1f && Mathf.Abs(dx * c1 - dz * s1) < 1.35f) { ok = false; break; } }
                if (ok) return new Vector2(px, pz); float d = Hip(sx - Motor.x, sz - Motor.z); if (d > (Motor.Araba ? 1.2f : .3f) && d < ed && Zemin(sx, sz) > DENIZ + .5f) { ed = d; en = new Vector2(sx, sz); }
            }
            return en;
        }

        public static void Adim(float dt)
        {
            Motor.Adim(dt); if (korun > 0) korun -= dt;
            if (sirt != null && mod == Mod.Yaya) SirtAdim(dt); else if (mod == Mod.Yaya) YayaAdim(dt); else if (mod == Mod.Dusme) DusAdim(dt); else SurAdim(dt);
            if (mod == Mod.Yaya && sirt == null) { Silah.Pozla(s.m, dt); Mac.Pozla(s.m); if (Bilek.Aktif) Bilek.Pozla(s.m, true); } if (Kamera.BirinciSahis) s.m[Insan.KAFA] = Matrix4x4.Translate(new Vector3(0, 0, -.42f)) * s.m[Insan.KAFA];   // kendi gözünden bakarken baş geride kalır (gölgesi bozulmaz)
            n.Yaz(dt);
        }

        // ---- Arkadaşın arkasında
        public static void SirtaBin(System.Func<(Vector3 p, Quaternion q)> f) { if (mod != Mod.Yaya) return; Gecis(.42f); sirt = f; havada = false; vx = vz = vy = hiz = itSn = silk = 0; }
        /// Arka koltuktan yana iner.
        public static void SirttanIn()
        {
            if (sirt == null) return; sirt = null; Gecis(.38f); float c = Mathf.Cos(yon), s = Mathf.Sin(yon), ex = x, ez = z, ey = y; bool oldu = false;
            foreach (float q in new[] { -1.1f, 1.1f }) { float px = ex + c * q - s * .3f, pz = ez - s * q - c * .3f, sx = px, sz = pz; Carp(ref sx, ref sz, .34f, ey + .3f); if (Hip(sx - px, sz - pz) < .1f && Mathf.Abs(Zemin(px, pz) - ey) < .8f) { x = px; z = pz; oldu = true; break; } }
            if (!oldu) { x = ex - s * 1.3f; z = ez - c * 1.3f; for (int i = 0; i < 4; i++) Carp(ref x, ref z, .34f, ey + .3f); } y = Basamak.Yer(x, z); vx = vz = vy = hiz = 0; havada = false; bas.Sifirla();
        }
        public static bool sirtAraba;   // arkadaşın aracı Tofaş: arkada değil yan koltukta
        static void SirtAdim(float dt)
        {
            var (p, q) = sirt(); float ex = x, ez = z; x = p.x; z = p.z; y = p.y - .06f; var f = q * Vector3.forward; yon = Mathf.Atan2(f.x, f.z); if (dt > 0) { float k = Mathf.Min(1, dt * 8); float ax = (x - ex) / dt, az = (z - ez) / dt; if (Hip(ax, az) < 45) { vx += (ax - vx) * k; vz += (az - vz) * k; } }
            hiz = Hip(vx, vz); s.Uygula(sirtAraba ? Poz.Direksiyon : Poz.Arka, dt, new PozAyar { q = sirtAraba ? 1 : 0 }); Yerlestir(p, q, dt, sirtAraba ? .06f : .25f); Ses.MotorSesi(true, .15f + hiz / 24, hiz > 1 ? .5f : .1f, 0);
        }

        // ---- Yaya
        static Vector2 Engel(float r) { if (G.icerde) { Ev.Carp(ref x, ref z, r); return default; } var c = Carp(ref x, ref z, r, y + .3f); if (Motor.Araba && Motor.Var && mod == Mod.Yaya && Mathf.Abs(Motor.y - y) < 1.4f && Motor.GovdedenIt(ref x, ref z, r)) Carp(ref x, ref z, r, y + .3f); return c; }
        public static float kayma;   // istenen hız ile gerçek hız arasındaki fark (karda büyür)
        static float YerH(float px, float pz) => G.icerde ? Ev.ZEMIN : Basamak.Yer(px, pz);
        static void YayaAdim(float dt)
        {
            if (Oyuncak.tasi != null) { var tq = Oyuncak.tasi.Value; x = tq.p.x; y = tq.p.y; z = tq.p.z; vx = vz = vy = hiz = 0; havada = false; gecT = 0; s.Uygula(ozel ?? Poz.Bekle, dt, ozelAyar); Yerlestir(tq.p, tq.q, dt); return; }
            bool tepsi = G.isAdi == "cay", yor = G.k.uyku < 8 || G.k.tok < 4 || G.k.su < 4, ozgur = G.OyuncuOzgur && itSn <= 0 && !Lunapark.Bindi && !Halay.Aktif && !Balik.Aktif && !Oyuncak.Sabit && !Foto.Aktif, kos = Girdi.kos && !yor && ozgur && !Silah.nisan;
            float l = ozgur ? Mathf.Min(1, Girdi.yon.magnitude) * (Silah.nisan ? .75f : 1) : 0, hv = l * (tepsi ? kos ? 4.2f : 2.7f : kos ? 6.1f : 2.9f) * Mac.Yavas * OdaEbe.Hiz * (yor ? .75f : 1), a = Kamera.yaw + Mathf.Atan2(Girdi.yon.x, Girdi.yon.y), ex = x, ez = z;
            if (itSn > 0) itSn -= dt; else { float q = 1 - Mathf.Exp(-dt * (havada ? 2.2f : (l > 0 ? 9 : 13) * Mathf.Lerp(.12f, 1, Yum(.3f, 1, Hava.Tutus)))); kayma = Hip(Mathf.Sin(a) * hv - vx, Mathf.Cos(a) * hv - vz); vx += (Mathf.Sin(a) * hv - vx) * q; vz += (Mathf.Cos(a) * hv - vz) * q; }
            x += vx * dt; z += vz * dt; var nn = Engel(.32f); if (nn != default) { float k = vx * nn.x + vz * nn.y; if (k < 0) { vx -= nn.x * k; vz -= nn.y * k; } }
            if (!G.icerde && YerH(x, z) - y > .6f) { if (YerH(ex, z) - y <= .6f) x = ex; else if (YerH(x, ez) - y <= .6f) z = ez; else { x = ex; z = ez; } }   // iskele yanı gibi: tırmanılmaz
            hiz = Hip(vx, vz); if (hiz < .02f) hiz = 0;
            if (hedefYon != null) yon += AciFark(yon, hedefYon.Value) * Mathf.Min(1, dt * 12); else if (Kamera.BirinciSahis && ozgur) yon += AciFark(yon, Kamera.yaw) * Mathf.Min(1, dt * 20); else if (hiz > .3f && itSn <= 0) yon += AciFark(yon, Mathf.Atan2(vx, vz)) * Mathf.Min(1, dt * 12);
            // zıplama: basış ve kenar için küçük hoşgörü
            zipla = ozgur && Girdi.Bas(Tus.Zipla) ? .14f : zipla - dt; yerSn = havada ? yerSn - dt : .1f; float h = YerH(x, z);
            if (zipla > 0 && yerSn > 0) { havada = true; vy = 4.9f; zipla = yerSn = 0; Ses.Cal("sicra", .7f); }
            if (havada) { vy -= 14 * dt; y += vy * dt; if (y <= h) { y = h; havada = false; inis = Mathf.Clamp01(-vy / 6); vy = 0; bas.Sifirla(); Ses.Cal("adim"); for (int i = 0; i < 6; i++) Toz(x, h, z, .28f, 1.4f); } }
            else if (y - h > .6f) { havada = true; vy = 0; yerSn = 0; } else y = G.icerde ? h : bas.Izle(x, z, dt);
            if (!G.icerde && !havada && h < DENIZ - .4f) { Dus(vx, vz + 1.5f, "deniz"); return; }

            if (ozel != null) s.Uygula(ozel.Value, dt, ozelAyar); else s.Uygula(Poz.Yuru, dt, new PozAyar { hiz = havada ? .6f : hiz, tepsi = tepsi });
            zipK = Motor.Yak(zipK, havada && ozel == null ? 1 : 0, 13, dt); inis = Mathf.Max(0, inis - dt * 4.5f);
            if (zipK > .02f) { Buk(7, -.85f * zipK); Buk(8, 1.15f * zipK); Buk(9, -.2f * zipK); Buk(10, .7f * zipK); if (!tepsi) { Buk(3, -.45f * zipK, .75f * zipK); Buk(5, -.45f * zipK, -.75f * zipK); } }
            if (inis > 0) { float e = Mathf.Sin(inis * Mathf.PI) * .5f; Buk(7, -e); Buk(8, e * 1.9f); Buk(9, -e); Buk(10, e * 1.9f); Buk(1, e * .5f); var t = Matrix4x4.Translate(new Vector3(0, -e * .16f, 0)); for (int i = 0; i < Insan.KEMIK; i++) s.m[i] = t * s.m[i]; }
            if (silk > 0) { silk = hiz > .5f || ozel != null ? 0 : silk - dt; float g = Mathf.Min(1, Mathf.Min(silk * 5, (1.2f - silk) * 5)), t = Mathf.Sin(G.t * 21); Buk(1, .3f * g, 0, t * .05f * g); Buk(3, (-.55f + t * .3f) * g, -.35f * g); Buk(5, (-.55f - t * .3f) * g, .35f * g); if ((tozSn -= dt) <= 0) { tozSn = .11f; Oyun.parca.Ekle(new Vector3(x, y + G.Ras(.5f, 1.2f), z), new Vector3(G.Ras(-.6f, .6f), .1f, G.Ras(-.6f, .6f)), .6f, .08f, .3f, new Color32(206, 192, 165, 255), .4f); } }
            float ad = Mathf.Floor((s.faz - 1.57f) / Mathf.PI); if (ad != sonAdim && !havada && hiz > .8f && ozel == null) { Ses.Cal("adim", hiz > 4 ? .75f : .45f); int zt = G.icerde ? 0 : Motor.ZeminTur(x, z); if (!G.icerde && (hiz > 4.4f || zt == 2)) for (int i = 0; i < (zt == 0 ? 2 : 4); i++) Toz(x, y, z, zt == 0 ? .16f : .24f, .7f); } sonAdim = ad;
            Yerlestir(new Vector3(x, y, z), Quaternion.AngleAxis(yon * Mathf.Rad2Deg, Vector3.up), dt);
        }
        public static void Toz(float px, float h, float pz, float b, float guc) => Oyun.parca.Ekle(new Vector3(px + G.Ras(-.12f, .12f), h + .06f, pz + G.Ras(-.12f, .12f)), new Vector3(G.Ras(-guc, guc), G.Ras(.2f, .8f), G.Ras(-guc, guc)), G.Ras(.4f, .8f), b * .5f, b * 1.9f, Motor.TozRenk(px, pz), .34f);

        // ---- Hazır pozun üstüne ek büküm: eklemi ve altındakileri karakter uzayında döndürür (x: öne +, z: yana)
        static readonly Vector3[] EKLEM = { new Vector3(0, .88f, 0), new Vector3(0, .92f, 0), new Vector3(0, 1.44f, 0), new Vector3(.235f, 1.35f, 0), new Vector3(.255f, 1.08f, 0), new Vector3(-.235f, 1.35f, 0), new Vector3(-.255f, 1.08f, 0), new Vector3(.105f, .88f, 0), new Vector3(.105f, .46f, 0), new Vector3(-.105f, .88f, 0), new Vector3(-.105f, .46f, 0) };
        static readonly int[] SON = { 10, 6, 2, 4, 4, 6, 6, 8, 8, 10, 10 };
        static void Buk(int k, float ax, float az = 0, float ay = 0) { var p = s.m[k].MultiplyPoint3x4(EKLEM[k]); var r = Matrix4x4.Translate(p) * Matrix4x4.Rotate(Quaternion.Euler(ax * Mathf.Rad2Deg, ay * Mathf.Rad2Deg, az * Mathf.Rad2Deg)) * Matrix4x4.Translate(-p); for (int i = k; i <= SON[k]; i++) s.m[i] = r * s.m[i]; }

        internal static void BukM(Matrix4x4[] m, int k, float ax) { var p = m[k].MultiplyPoint3x4(EKLEM[k]); var r = Matrix4x4.Translate(p) * Matrix4x4.Rotate(Quaternion.Euler(ax * Mathf.Rad2Deg, 0, 0)) * Matrix4x4.Translate(-p); for (int i = k; i <= SON[k]; i++) m[i] = r * m[i]; }

        // ---- Motorun üstünde
        static void SurAdim(float dt)
        {
            x = Motor.x; z = Motor.z; y = Motor.y; yon = Motor.yon; vx = Motor.vx; vz = Motor.vz; hiz = Mathf.Abs(Motor.hiz); if (selam > 0) selam -= dt; bool yer = !Motor.havada && Motor.teker < .1f;
            if (ozel != null) s.Uygula(ozel.Value, dt, ozelAyar); else s.Uygula(Motor.Araba ? Poz.Direksiyon : Poz.Sur, dt, Motor.D.Ekle(new PozAyar { don = Motor.don, gaz = Girdi.gaz, teker = Motor.teker, yatis = Motor.yatis * 1.1f, ayak = hiz < 1 && yer && gecT <= 0, selam = selam > 0 })); bool ar = Motor.Araba;
            ayakK = Motor.Yak(ayakK, Motor.drift ? Mathf.Sign(Motor.driftAci) * Mathf.Min(1, Mathf.Abs(Motor.driftAci) * 1.8f) : 0, 9, dt); float ka = Mathf.Abs(ayakK);   // drift: iç ayak dışarı, gövde ters yana
            if (ka > .02f && ozel == null && !ar) { int b = ayakK > 0 ? 7 : 9; Buk(b, .35f * ka, .75f * ayakK); Buk(b + 1, -.85f * ka); Buk(1, .06f * ka, .22f * ayakK); }
            zipK = Motor.Yak(zipK, Motor.havada ? 1 : 0, 9, dt); if (zipK > .02f && ozel == null && !ar) { Buk(1, .25f * zipK); var t = Matrix4x4.Translate(new Vector3(0, .1f * zipK, -.05f * zipK)); for (int i = 0; i < 7; i++) s.m[i] = t * s.m[i]; }
            Yerlestir(Motor.Nokta(Motor.D.otur), Motor.Don, dt, ar ? .06f : .38f);
            if (Girdi.Bas(Tus.Korna)) { Ses.Cal("korna"); if (hiz < 9) selam = .8f; Olay.Yay("korna"); } if (G.OyuncuOzgur && Girdi.Bas(Tus.Bin)) In();
        }

        // ---- Düşme: savrulur, seker, yatar, sersem kalkar, üstünü silker. Deniz alırsa geri yollar.
        static float dusT, yatT, takla, taklaH, kx, kz, denizT, gx, gz; static int sek, deniz; static bool denizMotor;
        /// Komik düşüş: kısa süre savrulur, sersemler, ≈2,6 sn'de kalkar.
        public static void Dus(float hx, float hz, string neden)
        {
            if (mod == Mod.Dusme || korun > 0 && neden != "deniz") return; bool mo = mod == Mod.Motor; if (mo && Motor.Araba && neden != "deniz" && neden != "bayildi") { Motor.Tosla(Mathf.Max(3, Hip(hx, hz)), Motor.Nokta(new Vector3(0, .5f, 1.8f))); return; } float v = Hip(hx, hz); takla = 0; taklaH = 6.5f + Mathf.Min(4, v * .2f);
            if (mo) { var p = n.t.position; x = p.x; z = p.z; y = p.y + .1f; yon = Motor.yon; if (neden == "teker") { takla = -Motor.teker; taklaH = -taklaH; } Motor.Devril(neden); Gecis(.12f); }
            sirt = null; mod = Mod.Dusme; vx = hx * .75f; vz = hz * .75f; vy = 3.4f + Mathf.Min(24, v) * .16f; dusT = yatT = denizT = 0; sek = 0; deniz = neden == "deniz" ? 1 : 0; denizMotor = mo; if (deniz == 1) KiyiBul(); havada = false; ozel = null; silk = 0;
            Kamera.sars = Mathf.Max(Kamera.sars, .5f); Ses.Cal("dustu"); Kopru.Titret(60); Olay.Yay("dustu", neden);
        }
        static void DusAdim(float dt)
        {
            dusT += dt; if (deniz > 0) { DenizAdim(dt); return; }
            if (yatT <= 0)
            {
                vy -= 13 * dt; y += vy * dt; x += vx * dt; z += vz * dt; var nn = Engel(.35f); if (nn != default) { float k = vx * nn.x + vz * nn.y; if (k < 0) { vx -= nn.x * k * 1.4f; vz -= nn.y * k * 1.4f; if (k < -3) { Ses.Cal("carp", .6f); Kamera.sars = Mathf.Max(Kamera.sars, .25f); } } }
                takla += taklaH * dt; s.Uygula(Poz.Dus, dt, default); float h = YerH(x, z); if (!G.icerde && h < DENIZ - .35f && y < DENIZ) { deniz = 1; denizT = 0; denizMotor = false; KiyiBul(); return; }
                if (y <= h && vy < 0) { y = h; for (int i = 0; i < 8; i++) Toz(x, h, z, .34f, 2); if (vy < -3 && sek < 2) { sek++; vy *= -.38f; vx *= .6f; vz *= .6f; Ses.Cal("carp", .5f); } else { yatT = dt; bas.Sifirla(); } }
            }
            else
            {
                yatT += dt; float q = Mathf.Exp(-4.5f * dt); vx *= q; vz *= q; x += vx * dt; z += vz * dt; Engel(.35f); y = G.icerde ? Ev.ZEMIN : bas.Izle(x, z, dt); takla = Motor.Yak(takla, Mathf.Round(takla / TAU) * TAU, 16, dt); bool yat = dusT < 1.75f || yatT < .5f; s.Uygula(yat ? Poz.Yat : Poz.Sersem, dt, default);
                if ((tozSn -= dt) <= 0) { tozSn = .06f; var b = n.t.TransformPoint(Insan.KemikNokta(s.m, Insan.KAFA, new Vector3(0, 1.8f, 0))); float a = G.t * 7; Oyun.parca.Ekle(b + new Vector3(Mathf.Sin(a) * .3f, .22f, Mathf.Cos(a) * .3f), default, .3f, .06f, .02f, new Color32(255, 214, 90, 255), .9f, 0, 2); }   // başında dönen yıldızlar
                if (dusT > 2.6f && yatT > .9f) { mod = Mod.Yaya; vx = vz = vy = 0; korun = .7f; silk = 1.2f; Olay.Yay("kalkti"); }
            }
            hiz = Hip(vx, vz); TaklaKoy(dt);
        }
        static void TaklaKoy(float dt) { var q = Quaternion.AngleAxis(yon * Mathf.Rad2Deg, Vector3.up) * Quaternion.AngleAxis(takla * Mathf.Rad2Deg, Vector3.right); Yerlestir(new Vector3(x, y + .62f, z) - q * new Vector3(0, .62f, 0), q, dt, 0); }
        static void KiyiBul() { var k = Kiyi(x, z); kx = k.x; kz = k.y; } static Vector2 Acik_() { var d = z < 184 ? new Vector2(0, 1) : new Vector2(x - kx, z - kz); return d.sqrMagnitude < .5f ? new Vector2(0, -1) : d.normalized; }   // Acik_: kıyıdan denize yön
        static void DenizAdim(float dt)
        {
            denizT += dt; s.Uygula(Poz.Dus, dt, default);
            if (deniz == 1) { vy -= 13 * dt; var ac = Acik_(); float hz_ = Mathf.Max(0, 3 - (vx * ac.x + vz * ac.y)); x += (vx + ac.x * hz_) * dt; z += (vz + ac.y * hz_) * dt; y += vy * dt; takla += taklaH * dt; if (y < DENIZ + .1f || denizT > 2) { deniz = 2; denizT = 0; Sicrat(x, z, 26); Ses.Cal("su"); Kamera.sars = .4f; if (z < 184) { gx = x; gz = Mathf.Max(z, 134); } else { float u = Mathf.Max(14, Hip(x - kx, z - kz)); gx = kx + ac.x * u; gz = kz + ac.y * u; } } }
            else if (deniz == 2) { y = DENIZ - 3; if (denizT > .55f) { deniz = 3; denizT = 0; Sicrat(gx, gz, 18); Ses.Cal("su", .8f); if (denizMotor) Motor.Kiyiya(kx + 1.7f, kz); } }
            else
            {
                float u = Mathf.Min(1, denizT / 1.1f), yy = Basamak.Yer(kx, kz); x = Kar(gx, kx, u); z = Kar(gz, kz, u); y = Kar(DENIZ, yy, u) + Mathf.Sin(u * Mathf.PI) * 3.4f; takla += 9 * dt; Damla(new Vector3(x, y + .7f, z), 1);
                if (u >= 1) { deniz = 0; y = yy; vx = vz = 0; vy = 0; yatT = dt; dusT = 1; sek = 2; bas.Sifirla(); Sicrat(x, z, 8, yy); Ses.Cal("carp", .6f); Kamera.sars = .3f; Arayuz.KisaMesaj(denizMotor ? "Deniz seni almadı. Motoru da almadı." : "Deniz seni almadı, geri yolladı."); }
            }
            hiz = Hip(vx, vz); TaklaKoy(dt);
        }
        public static void Damla(Vector3 p, float guc) => Oyun.parca.Ekle(p, new Vector3(G.Ras(-1.4f, 1.4f) * guc, G.Ras(.5f, 2) * guc, G.Ras(-1.4f, 1.4f) * guc), .7f, .06f, .03f, new Color32(214, 238, 244, 255), .85f, 9);
        public static void Sicrat(float px, float pz, int kac, float h = DENIZ) { for (int i = 0; i < kac; i++) { float a = i * 2.4f, g = G.Ras(.6f, 2.6f); Oyun.parca.Ekle(new Vector3(px, h + .1f, pz), new Vector3(Mathf.Sin(a) * g, G.Ras(2.5f, 6.5f), Mathf.Cos(a) * g), 1.1f, .16f, .07f, new Color32(226, 244, 248, 255), .85f, 10); } for (int i = 0; i < 3; i++) Oyun.parca.Ekle(new Vector3(px, h + .05f, pz), default, .8f + i * .25f, .3f, 1.6f + i * .8f, new Color32(235, 248, 250, 255), .5f, 0, 1); }
    }

    /// Asfaltta kalan lastik izi: tek ağ, eskiyen solar, dolunca en eskisinin üstüne yazar.
    public sealed class LastikIzi
    {
        const int N = 260; const float OMUR = 26; readonly Vector3[] v = new Vector3[N * 4]; readonly Color32[] c = new Color32[N * 4]; readonly float[] t = new float[N], koyu = new float[N]; readonly Mesh ag; int son; Vector3 es, ea, ep; bool bagli, degisti; float say;
        public LastikIzi()
        {
            var u = new Vector4[N * 4]; var ix = new int[N * 6]; for (int i = 0; i < N; i++) { int k = i * 4, q = i * 6; u[k] = u[k + 1] = new Vector4(-1, 0, 0, 0); u[k + 2] = u[k + 3] = new Vector4(1, 0, 0, 0); ix[q] = k; ix[q + 1] = k + 1; ix[q + 2] = k + 2; ix[q + 3] = k; ix[q + 4] = k + 2; ix[q + 5] = k + 3; }
            ag = new Mesh { name = "Iz" }; ag.MarkDynamic(); ag.vertices = v; ag.colors32 = c; ag.SetUVs(0, u); ag.SetIndices(ix, MeshTopology.Triangles, 0, false); ag.bounds = new Bounds(Vector3.zero, Vector3.one * 4000); Cizim.Koy("LastikIzi", ag, Cizim.parca, false, false);
        }
        public void Kopar() => bagli = false;
        /// p: tekerin yere değdiği nokta, yan: yarı genişlik (yere yatık), k: koyuluk 0..1
        public void Ekle(Vector3 p, Vector3 yan, float k)
        {
            if (bagli && (p - ep).sqrMagnitude < .06f) return; Vector3 a = p - yan, b = p + yan;
            if (bagli && (p - ep).sqrMagnitude < 4) { son = (son + 1) % N; int q = son * 4; v[q] = es; v[q + 1] = a; v[q + 2] = b; v[q + 3] = ea; t[son] = OMUR; koyu[son] = k; Renk(son); degisti = true; }
            es = a; ea = b; ep = p; bagli = true;
        }
        void Renk(int i) { byte s = (byte)(200 * koyu[i] * Mathf.Clamp01(t[i] / 9)); int q = i * 4; c[q] = c[q + 1] = c[q + 2] = c[q + 3] = new Color32(14, 14, 16, s); }
        public void Adim(float dt)
        {
            say += dt; if (say > .2f) { for (int i = 0; i < N; i++) if (t[i] > 0) { t[i] -= say; if (t[i] <= 0) { int q = i * 4; v[q] = v[q + 1] = v[q + 2] = v[q + 3] = default; } if (t[i] < 9) { Renk(i); degisti = true; } } say = 0; }
            if (degisti) { degisti = false; ag.vertices = v; ag.colors32 = c; }
        }
        public void Sil() { for (int i = 0; i < N; i++) t[i] = 0; System.Array.Clear(v, 0, v.Length); bagli = false; degisti = true; }
    }

    /// Oyuncunun motoru: vites, süspansiyon, yatma, tek teker, frensiz drift, uçuş, devrilme ve numara puanları.
    public static partial class Motor
    {
        public static float x, y, z, yon, vx, vz, hiz, don, teker, kay, tekerSn, driftPuan; public static bool havada, frenli; public static Nesne n;   // teker: ön kalkış açısı (rad) · kay: 0..1 kayma
        public static float vy, yatis, burun, devir, driftAci, havaSn, egim, yan, tekerHiz, sonHam; public static int vites = 1, numaraSay, sonPuan; public static bool drift, yatik, patinaj;   // yatis: sağa yatma · yan: tek tekerde yana kaçış −1..1 · yatik: yerde devrik · devir 0..1 · patinaj: yerinde lastik yakma
        /// Kadir'in motoru çekildiyse ve başka araca geçilmediyse
        public static bool Cekik => G.k.borc.cekildi && G.k.motor.tip == 0; public static bool Var => G.k.motor.var && !Cekik;
        public static AracTip T = Garaj.TIP[0]; public static Arac.Duzen D = Arac.DUZEN[0]; public static bool Araba;   // kullanılan aracın künyesi ve ölçüleri
        static int arkaKare = -9; public static bool YolcuVar => IsTaksi.yolcuVar || G.kare - arkaKare < 3;
        /// Modifiye düzeylerinin gerçek etkisi: en yüksek hız (m/s), ivme, fren (m/s²), yanal tutuş. Sürüş de bunu kullanır.
        public static (float vmax, float ivme, float fren, float tut) Ozellik(int hiz, int fren, int lastik, int tip = -1) { var t = tip < 0 ? T : Garaj.TIP[tip]; return ((18.5f + hiz * 2.6f) * t.hiz, (7.2f + hiz * 1.3f) * t.ivme, (13 + fren * 3.5f) * t.fren, (8.5f + lastik * 1.6f) * t.tut); }
        public static float Yak(float a, float h, float k, float dt) => a + (h - a) * (1 - Mathf.Exp(-k * dt));

        const float YC = 10.5f, DENGE = .95f; static float ON => D.on; static float AR => -D.arka; static Vector3 ONT => new Vector3(0, D.rOn, D.on); static Vector3 ART => new Vector3(0, D.rAr, D.arka);
        static float toparla, kayYon, vitesKes, sonVx, sonVz, sonHiz, tek, tekOn, yatisV, yanV, burunV, gidon = -.5f, binSn, ivmeS, carpSn, devBekle, devYon, devDon, cir, dumanB, egzozB, tozB, eg; static int zem; static bool farAcik; static Basamak on, ar; static LastikIzi iz, izOn;
        static readonly Rk?[] NEON = { null, 0xff2fa0, 0x2fd0ff, 0x6cff3a };

        public static void Kur()
        {
            SurucuKur(); n = new Nesne("Motor", null); iz = new LastikIzi(); izOn = new LastikIzi(); Yenile(); Getir(G.k.motor.x, G.k.motor.z, G.k.motor.yon); KasisCiz();
            Test.Deger("mx", () => x); Test.Deger("mz", () => z); Test.Deger("myon", () => yon); Test.Deger("mhiz", () => hiz); Test.Deger("kay", () => kay); Test.Deger("numara", () => numaraSay); Test.Deger("ham", () => sonHam); Test.Deger("numpuan", () => sonPuan); Test.Deger("yatik", () => yatik ? 1 : 0); Test.Deger("ucuyor", () => havada || Oyuncu.havada ? 1 : 0);
            Test.Deger("rdrift", () => G.k.rekor.drift); Test.Deger("rteker", () => G.k.rekor.teker); Test.Deger("rucus", () => G.k.rekor.ucus); Test.Deger("driftorani", () => hamFrensiz / Mathf.Max(.01f, hamFrenli)); Test.Ekle("motorvar", a => G.k.motor.var = a[1] == "1");
            Test.EkleSira("tekeroto", a => TekerOto(Test.F(a[1]))); Test.EkleSira("driftoto", a => DriftOto(Test.F(a[1]), a.Length > 2)); Test.EkleSira("rastsur", a => RastSur(Test.F(a[1]), a.Length > 2 ? int.Parse(a[2]) : 7));
        }
        /// Dünyanın çizdiği dördün dışındaki kasisler.
        static void KasisCiz()
        {
            var y = new Yapi { lamba = (p, _) => Dunya.LambaNokta(p) }; for (int i = 4; i < Basamak.KASIS.Length; i++) { var (kx, kz, X) = Basamak.KASIS[i]; for (int q = -4; q < 4; q++) { Rk k = (q & 1) != 0 ? 0xe8b92b : 0x26262a; if (X) y.Kutu(kx, Yuk(kx, kz + q + .5f) + .07f, kz + q + .5f, .7f, .1f, 1, k, new Ay { tx = .4f }); else y.Kutu(kx + q + .5f, Yuk(kx + q + .5f, kz) + .07f, kz, 1, .1f, .7f, k, new Ay { tz = .4f }); } }
            Cizim.Koy("Kasis", y.Ag("Kasis"), Cizim.yuzey, false);
        }
        /// Gövdeye bağlı noktanın dünyadaki yeri ve gövdenin dönüşü (yaylanma, şahlanma, yatma dâhil).
        public static Vector3 Nokta(Vector3 yerel) => n.t.TransformPoint(n.m[0].MultiplyPoint3x4(yerel)); public static Quaternion Don => n.t.rotation * n.m[0].rotation;
        /// Arka koltuktaki yolcuyu motorla birlikte yerleştirir (taksi müşterisi, Defne). Poz.Arka ile, her karede; çağrıldığı sürece oyuncu inemez.
        public static void Arkaya(Nesne yolcu) { arkaKare = G.kare; yolcu.t.SetPositionAndRotation(Nokta(D.yolcu), Don); }
        /// Yolcunun oturuşu: motorda arkada sarılır, Tofaş'ta yan koltuğa kurulur.
        public static Poz YolcuPoz => Araba ? Poz.Direksiyon : Poz.Arka; public static PozAyar YolcuAyar(PozAyar a = default) { a.q = Araba ? 1 : 0; return a; }
        /// Renk/parça değişince ağı yeniden kurar.
        public static Rk? NeonRenk(int i) => NEON[Mathf.Clamp(i, 0, 3)];
        public static MotorMod ModAl(KMotor q) => new MotorMod { tip = Mathf.Clamp(q.tip, 0, Arac.CESIT - 1), hiz = q.hiz, egzoz = q.egzoz, fren = q.fren, lastik = q.lastik, korna = q.korna, neon = NeonRenk(q.neon) };
        public static void Yenile() { var q = G.k.motor; T = Garaj.T; D = Arac.Dz(T.id); Araba = T.Araba; var e = n.Ag; n.Ag = Arac.MotorAg(q.renk, ModAl(q)); if (e != null) Object.Destroy(e); }
        public static void Getir(float px, float pz, float a) { x = px; z = pz; yon = a; y = Basamak.Yer(x, z); yatik = false; Dur(); yatis = Oyuncu.mod == Mod.Motor || Araba ? 0 : -.15f; burun = don = yanEg = 0; on.Sifirla(); ar.Sifirla(); iz.Kopar(); izOn.Kopar(); }
        /// Olduğu yerde durdurur; yarım kalan numara yanar.
        public static void Dur() { vx = vz = vy = hiz = sonHiz = sonVx = sonVz = 0; teker = tekerHiz = tekerSn = yan = yanV = 0; if (havada) y = Basamak.Yer(x, z); havada = drift = patinaj = false; kay = toparla = driftPuan = driftAci = havaSn = ivmeS = 0; vites = 1; ArabaSifir(); }
        public static void Sifirla() { System.Array.Clear(gecmis, 0, gecmis.Length); numaraSay = sonPuan = 0; iz.Sil(); izOn.Sil(); }
        public static void Bindi() { Dur(); yatik = false; binSn = 0; }
        /// Motor devrilir ve kendi başına kayıp durur ("teker": önce sürücüsüz biraz gider).
        public static void Devril(string neden) { if (yatik) return; if (Araba) { Dur(); return; } float t = teker; bool h = havada; float hx = vx, hz = vz, hy = vy; Dur(); vx = hx; vz = hz; vy = hy; havada = h; teker = t; yatik = true; devBekle = neden == "teker" ? .8f : 0; devYon = Mathf.Abs(yatis) > .08f ? Mathf.Sign(yatis) : Random.value < .5f ? -1 : 1; devDon = devYon * Mathf.Min(3.2f, Hip(vx, vz) * .22f); }
        /// Denizden çıkan motor sahile devrik bırakılır.
        public static void Kiyiya(float px, float pz = 121.3f) { float kx = Kis(px, -120, 452), kz = pz > 184 ? pz : 121.3f; for (int i = 0; i < 4; i++) Carp(ref kx, ref kz, .8f, Zemin(kx, kz) + .3f); Getir(kx, kz, Araba ? Mathf.PI / 2 : G.Ras(0, 6)); if (Araba) return; yatik = true; devBekle = 0; devYon = 1; yatis = 1.15f; }

        static readonly float[] ZHIZ = { 1, .74f, .5f, .92f, 1 }, ZTUT = { 1, .8f, .6f, .9f, .95f }; static readonly Color32[] ZTOZ = { new Color32(205, 200, 190, 255), new Color32(168, 146, 104, 255), new Color32(226, 201, 143, 255), new Color32(163, 147, 122, 255), new Color32(176, 160, 138, 255) };
        /// 0 asfalt/kaldırım, 1 çim, 2 kum, 3 sanayi toprağı, 4 iskele
        public static int ZeminTur(float px, float pz) => Basamak.Iskelede(px, pz) ? 4 : Koprude(px, pz) ? 0 : pz > 205 ? YolUzak(px, pz) <= IC ? 0 : AdaUzak(px, pz) > -17 ? 2 : px > 124 && px < 172 && pz > 254 && pz < 298 ? 0 : 1 : pz > 124 ? 2 : pz > 112 ? 0 : YolUzak(px, pz) <= IC ? 0 : px > 118 && pz > -44 ? 3 : 1;
        public static Color32 TozRenk(float px, float pz) => G.icerde ? ZTOZ[0] : ZTOZ[ZeminTur(px, pz)];

        public static void Adim(float dt)
        {
            bool bin = Oyuncu.mod == Mod.Motor; if (!Var) { if (bin) Oyuncu.In(true); n.Acik = false; Sus(); return; } n.Acik = true; if (G.icerde) { Sus(); return; }
            if (hiz != sonHiz && vx == sonVx && vz == sonVz) { vx = Mathf.Sin(yon) * hiz; vz = Mathf.Cos(yon) * hiz; }   // başka sistem yalnızca hızı değiştirmişse
            float gz = bin ? Girdi.gaz : 0, fr = bin ? Girdi.fren : 0; binSn += dt; if (carpSn > 0) carpSn -= dt; if (bin && binSn < .3f) gz = 0; if (bin && !G.OyuncuOzgur) { gz = 0; fr = hiz > .4f ? .7f : 0; }
            int kac = !bin && !havada && Hip(vx, vz) < .05f ? 1 : Mathf.Max(1, Mathf.CeilToInt(dt / .0171f)); for (int i = 0; i < kac; i++) if (Araba) ArabaFizik(dt / kac, gz, fr); else Fizik(dt / kac, gz, fr);
            if (float.IsNaN(x + y + z + yon + vx + vz)) { Debug.LogError("[motor] sayı bozuldu"); Getir(G.k.motor.x, G.k.motor.z, 0); }
            DonOlc(dt); if (Araba) ArabaGoster(dt, gz); else Goster(dt, gz, fr); Etki(dt, Oyuncu.mod == Mod.Motor, gz, fr); sonHiz = hiz; sonVx = vx; sonVz = vz;
        }
        static void Sus() { Ses.MotorSesi(false, 0, 0, 0); if (farAcik) { farAcik = false; Gok.FarKapat(); } }

        // ---- Fizik (küçük adımlarla)
        static void Fizik(float dt, float gz, float fr)
        {
            bool bin = Oyuncu.mod == Mod.Motor; float ex = x, ez = z, v = Hip(vx, vz), eh = hiz; don = Yak(don, bin ? Girdi.yon.x : 0, Kar(12, 8, Kis(v / 20, 0, 1)), dt); if (vitesKes > 0) vitesKes -= dt; patinaj = false;
            if (yatik) { float s = Mathf.Max(0, v - (devBekle > 0 ? 1.2f : havada ? 0 : 7) * dt); if (v > 0) { vx *= s / v; vz *= s / v; } teker = Mathf.Max(0, teker - 3.6f * dt); if (devBekle > 0) devBekle -= dt; else { yon += devDon * dt; devDon *= Mathf.Exp(-1.8f * dt); } }
            else if (havada) { yon += don * .8f * dt; burunV += ((gz > .1f ? .9f : 0) + (bin && Girdi.teker ? .9f : 0) - fr * 1.6f - .35f - burunV * 1.2f) * dt; burun += burunV * dt; }
            else if (drift) Kayma(dt, bin, gz, fr); else Surus(dt, bin, gz, fr);
            x += vx * dt; z += vz * dt; if (bin || v > .05f) Carpis(dt); Dikey(dt, ex, ez); hiz = vx * Mathf.Sin(yon) + vz * Mathf.Cos(yon); ivmeS = Yak(ivmeS, Kis((hiz - eh) / dt, -16, 14), 14, dt);
            bin = Oyuncu.mod == Mod.Motor; float hy = yatik ? devBekle > 0 ? 0 : devYon * 1.15f : !bin ? -.15f : drift ? kayYon * (.2f + .32f * Mathf.Abs(driftAci)) + don * .12f : don * Mathf.Min(.76f, Mathf.Abs(hiz) * .052f) + (teker > .2f ? yan * .42f : 0); yatisV += ((hy - yatis) * 125 - yatisV * 18.5f) * dt; yatis += yatisV * dt;
        }
        static float Vm() => Ozellik(G.k.motor.hiz, 0, 0).vmax * Mathf.Lerp(ZHIZ[zem], 1, T.arazi) * (YolcuVar ? .95f : 1) * (teker > .1f ? .88f : 1);
        static float Cekis(float v, float vm) => Ozellik(G.k.motor.hiz, 0, 0).ivme * 1.3f * Mathf.Max(0, 1 - Mathf.Pow(Mathf.Max(0, v) / vm, 1.7f)) * (vitesKes > 0 ? .2f : 1);
        public static float kayan;   // yana kayış hızı (m/s)
        static void Surus(float dt, bool bin, float gz, float fr)
        {
            var q = G.k.motor; var A = Ozellik(q.hiz, q.fren, q.lastik); float fx = Mathf.Sin(yon), fz = Mathf.Cos(yon), vf = vx * fx + vz * fz, vl = vx * fz - vz * fx; zem = ZeminTur(x, z); float vm = Vm(); eg = (Rampa.Yer(x + fx * .3f, z + fz * .3f) - Rampa.Yer(x - fx, z - fz)) / 1.3f; egim = Yak(egim, eg, 8, dt);
            float yk = Hava.Tutus, yf = Hava.Fren; if (gz > 0) vf += Cekis(vf, vm) * gz * (vf < 0 ? 2.2f : 1) * Mathf.Lerp(1, yk, .5f) * dt;
            if (fr > 0) { if (vf > .3f && !(gz > .5f && vf < 1.2f)) vf = Mathf.Max(0, vf - A.fren * yf * fr * dt); else if (gz > .5f) { patinaj = true; vf *= Mathf.Exp(-30 * dt); yon += don * 2.3f * dt; } else vf = Mathf.Max(-3.2f, vf - 5 * fr * dt); }
            else if (gz <= 0) vf -= Mathf.Sign(vf) * Mathf.Min(Mathf.Abs(vf), (1.6f + Mathf.Abs(vf) * .06f) * dt);
            if (vf > vm) vf -= (vf - vm) * 2.2f * dt; if (!bin) vf *= Mathf.Max(0, 1 - dt * 4); else if (Mathf.Abs(vf) > .15f) vf -= eg * 6.5f * dt;
            if (bin && Girdi.drift && vf > 6 && Mathf.Abs(don) > .15f && teker < .1f) { if (toparla <= 0) { driftPuan = 0; frenli = false; } toparla = 0; drift = true; kayYon = Mathf.Sign(don); ar.hiz -= .5f; vx = fx * vf + fz * vl; vz = fz * vf - fx * vl; return; }
            yon += don * Kis(vf / 4.2f, -1, 1) * Kar(2.35f, 1.12f + q.lastik * .08f, Kis((Mathf.Abs(vf) - 4) / 16, 0, 1)) * T.don * (1 - Mathf.Min(.75f, teker * 1.1f)) * dt;
            float tut = A.tut * Mathf.Lerp(ZTUT[zem], 1, T.arazi) * Mathf.Lerp(yk * yk, yk, .3f), gec = .14f; if (toparla > 0) { toparla -= dt; tut = Kar(tut, 3.2f, Kis(toparla / .42f, 0, 1)); gec = .45f; if (toparla <= 0) DriftBit(); }
            float e = vl; vl *= Mathf.Exp(-tut * dt); vf += Mathf.Sign(vf) * Mathf.Abs(e - vl) * gec; kayan = Mathf.Abs(vl); kay = Yak(kay, toparla > 0 || yk < .82f && kayan > 1.6f ? Kis(kayan / 7, 0, 1) : 0, 12, dt); vx = fx * vf + fz * vl; vz = fz * vf - fx * vl; if (bin) TekerAdim(dt, vf, gz, fr);
        }
        /// Drift: burnun gidişe göre açısı direksiyonla ayarlanır, gidiş yönü o açıya göre döner. Fren dokunulursa ödül yarıya iner.
        static void Kayma(float dt, bool bin, float gz, float fr)
        {
            var q = G.k.motor; float s = Hip(vx, vz), yv = Mathf.Atan2(vx, vz), b = AciFark(yv, yon), sb = Mathf.Sin(b), sx = Mathf.Sin(yv), sz = Mathf.Cos(yv); zem = ZeminTur(x, z); eg = (Yuk(x + sx, z + sz) - Yuk(x - sx, z - sz)) * .5f; egim = Yak(egim, eg, 8, dt);
            float yk = Hava.Tutus; s += (Cekis(s, Vm()) * gz * (.3f + .7f * Mathf.Cos(b)) - 1.1f * yk - (6.4f - q.lastik * .7f) * yk * sb * sb - (gz > 0 ? 0 : 1.6f) - eg * 6.5f) * dt; if (fr > 0) { frenli = true; s -= Ozellik(0, q.fren, 0).fren * .8f * Hava.Fren * fr * dt; } s = Mathf.Max(.1f, s);
            yv += Kis(b / .8f, -1.15f, 1.15f) * (Kar(2.25f, 1.15f, Kis((s - 5) / 15, 0, 1)) + q.lastik * .08f) * ZTUT[zem] * Mathf.Lerp(1, yk, .55f) * dt;
            float ic = don * kayYon, hed = ic > -.2f ? kayYon * Kar(.34f, .98f + fr * .2f, Kis(ic, 0, 1)) : kayYon * ic * .85f; b += Kis((hed - b) * 6, -3.7f, 3.7f) * dt; if (b * kayYon < -.1f) kayYon = -kayYon;
            yon = yv + b; vx = Mathf.Sin(yv) * s; vz = Mathf.Cos(yv) * s; driftAci = b; float ab = Mathf.Abs(b); kay = Yak(kay, Kis(ab / .8f, 0, 1), 14, dt); if (ab > .16f) driftPuan += s * ab * 14 * dt; if (s < 3.4f || !bin || !Girdi.drift) { drift = false; driftAci = 0; toparla = .42f; }
        }
        static float hamFrensiz, hamFrenli;
        static void DriftBit() { float p = driftPuan; driftPuan = toparla = 0; if (p < 70) return; float h = Mathf.Min(12.5f, p / 22); if (frenli) hamFrenli = h; else hamFrensiz = h * 2; Odul(frenli ? "Drift" : "Frensiz drift", "drift", frenli ? h : h * 2, frenli ? p : p * 2, frenli ? "frene dokundun · " : ""); }
        /// Tek teker: ~0,95 radyanda denge noktası. Önü gaz + tuş kaldırır; gazı kesmek, fren indirir; yana kaçışı denSol/denSag (biraz da direksiyon) toplar.
        static void TekerAdim(float dt, float vf, float gz, float fr)
        {
            bool cek = Girdi.teker && gz > .05f && vf > 1.6f && toparla <= 0; if (cek) tekerHiz += 9.2f * T.teker * gz * (teker < .1f ? 1.3f : 1 - teker * .5f) * (YolcuVar ? 1.12f : 1) * dt; if (teker <= 0 && tekerHiz <= 0) { tekerHiz = 0; yan = yanV = 0; return; }
            tekerHiz += (-6.1f * (1 - teker / DENGE) + (cek ? 0 : gz > .05f ? 1.1f : -2.4f) - fr * 9) * dt; tekerHiz -= tekerHiz * 2.6f * dt; teker += tekerHiz * dt;
            if (teker > .28f)
            {
                tekerSn += dt; float zor = Kis((tekerSn - 1.8f) / 5, 0, 1); yanV += (yan * 2.4f + (Mathf.PerlinNoise(G.t * .9f, 3.7f) - .5f) * (1 + 11 * zor) + ((Girdi.denSag ? 1 : 0) - (Girdi.denSol ? 1 : 0)) * 6 + don * 3 - yanV * 2.6f) * dt; yan += yanV * dt; yon += yan * .35f * dt; tekerHiz += (Mathf.PerlinNoise(7.1f, G.t * 1.1f) - .5f) * 3.4f * zor * dt;
                if (Gosterge.cubuk == null) Gosterge.cubuk = ("Denge", Kis(teker / 1.38f, 0, 1), Mathf.Abs(teker - .8f) < .24f && Mathf.Abs(yan) < .55f ? Arayuz.YES : teker > 1.04f || Mathf.Abs(yan) > .55f ? Arayuz.KIR : Arayuz.SARI);
            }
            if (teker > 1.38f || Mathf.Abs(yan) > 1) { float si = Mathf.Sin(yon), co = Mathf.Cos(yon), y1 = teker > 1.38f ? 0 : Mathf.Sign(yan) * 3; Oyuncu.Dus(si * vf * .5f + co * y1, co * vf * .5f - si * y1, "teker"); return; }
            if (teker <= 0) { if (tekerHiz < -1.6f) { Kamera.sars = Mathf.Max(Kamera.sars, .16f); on.hiz -= .8f; Ses.Cal("carp", .35f); } float t = tekerSn; teker = tekerHiz = tekerSn = yan = yanV = 0; if (t > 1) Odul("Tek teker", "teker", t * t * 1.6f + t * 2, t, G.Ondalik(t) + " sn · "); }
        }
        static void Carpis(float dt)
        {
            float fx = Mathf.Sin(yon), fz = Mathf.Cos(yon); Vector2 nn = default;
            for (int i = 0; i < 2; i++) { float u = i == 0 ? ON - .1f : .1f - AR, px = x + fx * u, pz = z + fz * u, ox = px, oz = pz; var m = Carp(ref px, ref pz, .33f, Mathf.Max(y, Rampa.Ek(px, pz) > 0 ? Rampa.Yer(px, pz) : y) + .25f); if (m == default) continue; float dx = px - ox, dz = pz - oz; x += dx; z += dz; nn += m; yon += (i == 0 ? .7f : -.7f) * Kis(dx * fz - dz * fx, -.12f, .12f); }   // önden itilen burun duvardan döner
            if (nn == default) return; nn.Normalize(); float k = vx * nn.x + vz * nn.y; if (k >= 0) return; float sert = -k, hx = vx, hz = vz; bool sinir = x < SX0 + 1.2f || x > SX1 - 1.2f || z < SZ0 + 1.2f; k *= sert > 2.5f ? 1.25f : 1; vx -= nn.x * k; vz -= nn.y * k; if (yatik) return;
            if (sert > 2.5f && !sinir && Oyuncu.mod == Mod.Motor)
            {
                if (carpSn <= 0) { carpSn = .35f; Ses.Cal("carp", Mathf.Min(1, .4f + sert * .06f)); Kamera.sars = Mathf.Max(Kamera.sars, Mathf.Min(.45f, sert * .05f)); Kopru.Titret(30); for (int i = 0; i < 5; i++) Kivilcim(new Vector3(x - nn.x * .4f, y + .5f, z - nn.y * .4f)); Olay.Yay("carpti", sert); }
                if (sert > 4) { driftPuan = 0; drift = false; toparla = 0; } if (sert > 9.5f) { Oyuncu.Dus(hx * .6f, hz * .6f, "duvar"); return; }
            }
            float tx = -nn.y, tz = nn.x; if (tx * fx + tz * fz < 0) { tx = -tx; tz = -tz; } float f = AciFark(yon, Mathf.Atan2(tx, tz)); if (Mathf.Abs(f) < 1.1f) yon += f * Mathf.Min(1, dt * 5);
        }
        static void Dikey(float dt, float ex, float ez)
        {
            float h = Basamak.Yer(x, z), v = Hip(vx, vz), fx = Mathf.Sin(yon), fz = Mathf.Cos(yon), re = Rampa.Ek(ex, ez), rs = Rampa.Ek(x, z), yV = Basamak.Iskelede(x, z) ? 0 : (Yuk(x, z) - Yuk(ex, ez) + (re - rs > .4f ? 0 : rs - re)) / dt;
            bool dudak = !havada && v > 3 && re > .5f && vx * fx + vz * fz > 0 && Rampa.Ek(x + fx * ON, z + fz * ON) < .1f; if (dudak) { vy = Mathf.Max(yV, rampaV); Firla(0); rampaSn = .16f; Rampa.Kalkti(x, z); Ses.Cal("carp", .3f); } rampaV = rs > .1f ? yV : 0; rampaSn -= dt;
            if (!havada)
            {
                vy = yV; if (y - h > .55f) Firla(0);
                else if (v > 4) foreach (var k in Basamak.KASIS) { float a0 = k.X ? ex - k.x : ez - k.z, a1 = k.X ? x - k.x : z - k.z; if (a0 * a1 > 0 || a0 == a1 || Mathf.Abs(k.X ? z - k.z : x - k.x) > 4.2f) continue; float d = Mathf.Abs(k.X ? vx : vz); if (d > 6.5f) Firla(d * (Araba ? .13f : .2f + T.arazi * .06f)); else ar.hiz -= .4f; Ses.Cal("carp", .3f); break; }
            }
            if (havada)
            {
                havaSn += dt; vy -= YC * dt; y += vy * dt; if (rampaSn > 0) { y = Mathf.Max(y, h); return; } if (y > h || vy > yV) return; y = h; havada = false; float inis = yV - vy, f = burun - Mathf.Atan(eg), t = havaSn; havaSn = 0; vy = yV; on.Sifirla(); ar.Sifirla(); on.hiz = ar.hiz = -Mathf.Min(1.9f, inis * .3f); cir = .3f; Kamera.sars = Mathf.Max(Kamera.sars, Mathf.Min(.35f, inis * .045f)); Ses.Cal("carp", Mathf.Min(.8f, inis * .12f)); if (inis > 2) for (int i = 0; i < 10; i++) Oyuncu.Toz(x, h, z, .34f, 2.2f);
                if (Oyuncu.mod != Mod.Motor) return; bool kotu = !Araba && (Mathf.Abs(f) > .95f || inis > 14); if (!(z > 131 && DENIZ - h > .22f)) Rampa.Indi(x, z, !kotu); if (Araba) { burun = Mathf.Atan(eg); if (inis > 5) Tosla(inis * .7f, new Vector3(x, y + .2f, z)); } else if (kotu) { Oyuncu.Dus(vx * .7f, vz * .7f, "ucus"); return; } if (f > .3f && !Araba) { teker = f; tekerHiz = 0; } else on.fark = f * .6f; bool temiz = Mathf.Abs(f) < .24f && Mathf.Abs(don) < .6f;
                if (t >= .5f) Odul("Uçuş", "ucus", t * 12 * (temiz ? 1.5f : 1), t, G.Ondalik(t) + (temiz ? " sn, pamuk gibi iniş · " : " sn · "));
            }
            else
            {
                float yk = Oyuncu.mod == Mod.Motor ? -.014f : 0, a = on.Yayla(x + fx * ON, z + fz * ON, dt, yk + Kis(ivmeS * .0046f, -.075f, .035f)), b = ar.Yayla(x - fx * AR, z - fz * AR, dt, yk + Kis(-ivmeS * .0042f, -.06f, .045f)); y = (a * AR + b * ON) / (ON + AR); burun = Mathf.Atan2(a - b, ON + AR);
            }
            // deniz: sığlıkta su sıçrar, derinde motor teslim olur
            if (z > 131 && !Basamak.Iskelede(x, z)) { float der = DENIZ - h; if (der > 0 && y < DENIZ + .3f) { float s = Mathf.Exp(-dt * der * 5); vx *= s; vz *= s; if (v > 2) Oyuncu.Damla(new Vector3(x, DENIZ + .1f, z), 1.2f); if (der > .22f) { Rampa.Indi(x, z, true); if (Oyuncu.mod == Mod.Motor) Oyuncu.Dus(vx, vz, "deniz"); else if (Oyuncu.mod == Mod.Yaya) { var ky = Kiyi(x, z); Kiyiya(ky.x, ky.y); } else { vx = vz = 0; } } } }
        }
        static float rampaV, rampaSn;
        static void Firla(float guc) { havada = true; havaSn = 0; vy += guc; y += .02f; burunV = guc * .06f; }

        // ---- Numara ödülü: peş peşe ve aynı yerde tekrar gittikçe az kazandırır
        static readonly (string tur, float x, float z, float t)[] gecmis = new (string, float, float, float)[8]; static int gecSira;
        static void Odul(string ad, string tur, float ham, float deger, string alt)
        {
            string id = "num-" + tur; float yor = G.Soguk(id); int ayni = 0; foreach (var q in gecmis) if (q.tur == tur && G.t - q.t < 300 && Hip(q.x - x, q.z - z) < 35) ayni++; gecSira = (gecSira + 1) % gecmis.Length; gecmis[gecSira] = (tur, x, z, G.t); G.Sogut(id, Mathf.Min(6, yor + 1.2f));
            sonHam = ham; int p = Mathf.Clamp(Mathf.RoundToInt(Mathf.Min(25, ham) * Mathf.Pow(.55f, ayni) / (1 + yor * .35f)), 1, 25); var r = G.k.rekor; float e = tur == "drift" ? r.drift : tur == "teker" ? r.teker : r.ucus; bool rek = deger > e && e > 0; if (deger > e) { if (tur == "drift") r.drift = deger; else if (tur == "teker") r.teker = deger; else r.ucus = deger; }
            sonPuan = p; numaraSay++; G.Itibar(p, ad); Gosterge.NumaraYaz(ad, (rek ? "Yeni rekor · " : "") + alt + "+" + p + " itibar" + (ayni > 1 ? " · bu sokak ezberledi" : "")); Ses.Cal(rek || p >= 16 ? "alkis" : "iyi", .7f); Kopru.Titret(25); Olay.Yay("numara", new Numara { ad = ad, tur = tur, puan = p, deger = deger });
        }

        // ---- Görüntü, duman, iz, ses, far
        static void Goster(float dt, float gz, float fr)
        {
            bool bin = Oyuncu.mod == Mod.Motor; float v = Hip(vx, vz); var q = Quaternion.AngleAxis(yon * Mathf.Rad2Deg, Vector3.up) * Quaternion.AngleAxis(-burun * Mathf.Rad2Deg, Vector3.right) * Quaternion.AngleAxis(-yatis * Mathf.Rad2Deg, Vector3.forward); var p = new Vector3(x, y + Mathf.Max(0, Mathf.Abs(yatis) - .8f) * .24f, z);
            if (teker > 0) { var w = Quaternion.AngleAxis(-teker * Mathf.Rad2Deg, Vector3.right); p += q * (ART - w * ART); q *= w; } n.t.SetPositionAndRotation(p, q);
            gidon = Yak(gidon, drift ? Kis(-driftAci * .8f, -.62f, .62f) : bin ? don * Kar(.5f, .15f, Kis(v / 14, 0, 1)) : yatik ? devYon * .55f : -.5f, 14, dt); tek += (hiz + (patinaj ? 16 : drift && gz > 0 ? 7 : 0)) * dt / D.rAr; tekOn += (teker > .05f || havada ? hiz * .5f : hiz) * dt / D.rOn;
            float ti = bin ? Kar(1, .25f, Kis(v / 8, 0, 1)) * (1 + gz) : 0; Arac.MotorKemik(n.m, Quaternion.Euler(Mathf.Sin(G.t * 71) * .14f * ti, 0, Mathf.Sin(G.t * 83) * .26f * ti), gidon, tek, Mathf.Sin(G.t * 97) * .0016f * ti, T.id);
            float o = havada || teker > .05f ? .045f : on.fark, r = havada ? .04f : ar.fark; n.m[2] = Matrix4x4.Translate(new Vector3(0, -o, 0)) * n.m[1] * Matrix4x4.TRS(ONT, Quaternion.AngleAxis(tekOn * Mathf.Rad2Deg % 360, Vector3.right), Vector3.one) * Matrix4x4.Translate(-ONT); n.m[3] = Matrix4x4.Translate(new Vector3(0, -r, 0)) * n.m[3]; n.Yaz(dt);   // tekerler yerde kalır, gövde yaylanır
        }
        static void Kivilcim(Vector3 p) => Oyun.parca.Ekle(p, new Vector3(vx * .4f + G.Ras(-2, 2), G.Ras(1, 3.5f), vz * .4f + G.Ras(-2, 2)), .45f, .035f, .012f, new Color32(255, 190, 80, 255), 1, 9, 2);
        static readonly float[] VITES = { .27f, .5f, .76f, 1.06f };
        static void Etki(float dt, bool bin, float gz, float fr)
        {
            float v = Hip(vx, vz), fx = Mathf.Sin(yon), fz = Mathf.Cos(yon), ob = Mathf.Max(0, hiz) / Ozellik(G.k.motor.hiz, 0, 0).vmax; bool kayan = drift || toparla > .12f || patinaj, sert = fr > .8f && hiz > 9;
            // vites ve devir
            if (gz > 0 && vites < 4 && ob > VITES[vites - 1] * .97f && !havada) { vites++; vitesKes = .13f; if (G.k.motor.egzoz > 0) for (int i = 0; i < 3; i++) Oyun.parca.Ekle(Nokta(D.egz), new Vector3(-fx * 2, .3f, -fz * 2), .09f, .12f, .05f, new Color32(255, 150, 60, 255), .9f, 0, 2); } else if (vites > 1 && ob < VITES[vites - 2] * .7f) vites--;
            float dh = !bin ? 0 : patinaj ? .93f : havada && gz > 0 ? 1 : Mathf.Max(gz > .3f ? .36f : .13f + Mathf.Sin(G.t * 9) * .012f, .12f + ob / VITES[vites - 1] * .72f + gz * .1f + kay * .14f); devir = Yak(devir, Mathf.Min(1, dh), vitesKes > 0 ? 22 : 10, dt); if (cir > 0) cir -= dt;
            float ks = patinaj ? .85f : drift || toparla > 0 ? kay * Kis(v / 8, 0, 1) : sert ? .35f : cir > 0 ? cir : 0; Ses.MotorSesi(bin, devir, gz, bin ? ks : 0);
            // lastik izi ve duman
            var ark = new Vector3(x - fx * AR, 0, z - fz * AR); ark.y = Basamak.Yer(ark.x, ark.z) + .025f; var yanV3 = new Vector3(fz, 0, -fx) * .085f; bool asf = zem == 0 || zem == 3; Vector3 ay = Araba ? new Vector3(fz, 0, -fx) * D.ara : default, ark2 = ark - ay; ark += ay; if (Araba) { kayan |= elF && v > 3; ark.y = Basamak.Yer(ark.x, ark.z) + .025f; ark2.y = Basamak.Yer(ark2.x, ark2.z) + .025f; }
            if (Araba) { if ((kayan || patinaj || sert) && !havada && asf) { iz.Ekle(ark, yanV3, .8f); izOn.Ekle(ark2, yanV3, .8f); } else { iz.Kopar(); izOn.Kopar(); } } else if ((kayan && kay > .15f || patinaj || sert) && !havada && asf) iz.Ekle(ark, yanV3 * (drift ? 1.25f : 1), sert && !kayan ? .45f : .85f); else iz.Kopar();
            if (Araba) { } else if (drift && Mathf.Abs(driftAci) > .3f && !havada && asf) { var p = new Vector3(x + fx * ON, 0, z + fz * ON); p.y = Basamak.Yer(p.x, p.z) + .025f; izOn.Ekle(p, yanV3 * .7f, .4f); } else izOn.Kopar(); iz.Adim(dt); izOn.Adim(dt);
            if (kayan && !havada) { dumanB += dt * (patinaj ? 34 : 14 + 34 * kay); while (dumanB > 1) { dumanB--; var c = asf ? new Color32(226, 222, 214, 255) : ZTOZ[zem]; Oyun.parca.Ekle((Araba && Random.value < .5f ? ark2 : ark) + new Vector3(G.Ras(-.1f, .1f), .1f, G.Ras(-.1f, .1f)), new Vector3(vx * .22f + G.Ras(-.7f, .7f), G.Ras(.35f, 1.1f), vz * .22f + G.Ras(-.7f, .7f)), G.Ras(.7f, 1.3f), .16f, G.Ras(.6f, 1), c, .34f); } }
            else if ((zem == 1 || zem == 2) && v > 3.5f && !havada) { tozB += dt * v * 1.4f; while (tozB > 1) { tozB--; Oyuncu.Toz(ark.x, ark.y, ark.z, .3f, .8f); } }
            if (yatik && devBekle <= 0 && v > 2.2f && !havada) { Kivilcim(new Vector3(x, y + .1f, z)); if (asf) iz.Ekle(new Vector3(x, Basamak.Yer(x, z) + .025f, z), yanV3 * .5f, .4f); }
            if (!bin) { if (farAcik) { farAcik = false; Gok.FarKapat(); } return; }
            egzozB += dt * (4 + gz * 13); if (egzozB > 1) { egzozB = 0; Oyun.parca.Ekle(Nokta(D.egz), new Vector3(vx * .5f - fx * 1.1f + G.Ras(-.2f, .2f), .45f, vz * .5f - fz * 1.1f + G.Ras(-.2f, .2f)), .55f + gz * .3f, .035f, .17f + gz * .13f, new Color32(150, 148, 146, 255), .16f + gz * .16f); }
            if (fr > .05f && binSn > .4f) for (int i = Araba ? -1 : 0; i < 2; i += 2) Oyun.parca.Ekle(Nokta(D.stop + new Vector3(i * .6f, 0, 0)), new Vector3(vx, 0, vz), .07f, Araba ? .26f : .17f, .14f, new Color32(255, 40, 26, 255), .8f, 0, 2);   // fren lambası
            if (Gok.gece > .35f) { farAcik = true; var p = Nokta(D.far + new Vector3(0, Araba ? .45f : 0, 0)); Gok.Far(p, (Don * new Vector3(0, Araba ? -.16f : -.11f, 1)).normalized, Yum(.35f, .6f, Gok.gece) * (Araba ? 2.1f : 1.25f)); for (int i = Araba ? -1 : 0; i < 2; i += 2) Oyun.parca.Ekle(Nokta(D.far + new Vector3(i * D.lamba, 0, 0)), new Vector3(vx, 0, vz), .06f, Araba ? .3f : .2f, .2f, new Color32(255, 236, 190, 255), .4f, 0, 2); } else if (farAcik) { farAcik = false; Gok.FarKapat(); }
        }

        // ---- Deneme sürücüleri: tekeroto sn · driftoto sn [fren] · rastsur sn [tohum]
        static IEnumerator TekerOto(float sn)
        {
            Girdi.oto = () => { bool k = tekerSn < sn; Girdi.yon = default; Girdi.gaz = k && teker < 1.02f ? 1 : 0; Girdi.fren = teker > 1.16f ? .6f : 0; Girdi.teker = k && teker < .78f - tekerHiz * .3f; Girdi.drift = false; Girdi.denSol = yan + yanV * .4f > .1f; Girdi.denSag = yan + yanV * .4f < -.1f; };
            int e = numaraSay; float t = 0; while (t < sn + 7 && numaraSay == e && Oyuncu.mod == Mod.Motor) { t += Time.deltaTime; yield return null; } Girdi.oto = null;
        }
        static IEnumerator DriftOto(float sn, bool fren)
        {
            float t = -99, son = 0; Girdi.oto = () => { Girdi.yon = new Vector2(t >= 0 && t < sn ? -1 : 0, 0); Girdi.gaz = t < sn ? 1 : 0; Girdi.drift = t >= 0 && t < sn; Girdi.teker = false; Girdi.fren = fren && t > sn * .5f && t < sn * .5f + .04f ? .05f : 0; };
            while (t < sn + .9f && son < 9 && Oyuncu.mod == Mod.Motor) { son += Time.deltaTime; if (t < 0) { if (hiz > 10) t = 0; } else t += Time.deltaTime; yield return null; } Girdi.oto = null;
        }
        /// Rastgele girdili sürüş: sayı bozulması, duvara gömülme, yerden kopma, takılma arar.
        static IEnumerator RastSur(float sn, int tohum)
        {
            var r = new Zar((uint)tohum); float t = 0, sec = 0, ax = x, az = z, dur = 0, gz = 1, fr = 0, yol = 0; int dusus = 0; bool tk = false, dr = false, eDus = false; Vector2 d = default; string hata = null; if (Oyuncu.mod != Mod.Motor) Oyuncu.Bin();
            Girdi.oto = () => { Girdi.yon = d; Girdi.gaz = gz; Girdi.fren = fr; Girdi.teker = tk; Girdi.drift = dr; };
            while (t < sn && hata == null)
            {
                float dt = Time.deltaTime; t += dt; sec -= dt; yol += Mathf.Abs(hiz) * dt; if (sec <= 0) { sec = r.Ar(.3f, 1.5f); d.x = r.Ol(.35f) ? 0 : r.Ar(-1, 1); fr = r.Ol(.12f) ? 1 : 0; gz = fr > 0 ? 0 : r.Ol(.85f) ? 1 : 0; tk = r.Ol(.15f); dr = r.Ol(.35f); if (dur > 2) { gz = r.Ol(.4f) ? 1 : 0; fr = 1 - gz; sec = 1.4f; } }
                bool du = Oyuncu.mod == Mod.Dusme; if (du && !eDus) dusus++; eDus = du; if (Oyuncu.mod == Mod.Yaya) { if (!Oyuncu.MotorYakin) Oyuncu.Isinla(x, z, yon); Oyuncu.Bin(); }
                if (Hip(x - ax, z - az) > 1.5f || du) { ax = x; az = z; dur = 0; } else dur += dt; if (dur > 14) hata = "takıldı"; if (float.IsNaN(x + y + z + yon + vx + vz + Oyuncu.x + Oyuncu.y)) hata = "NaN";
                float px = x, pz = z; Carp(ref px, ref pz, .15f, y + .25f); if (Hip(px - x, pz - z) > .12f) hata = "duvarın içinde"; if (!havada && Mathf.Abs(y - Zemin(x, z)) > .45f) hata = "yerden koptu"; if (!havada && Mathf.Abs(hiz) > 45) hata = "çok hızlı"; yield return null;
            }
            Girdi.oto = null; Debug.Log($"[test] {(hata == null ? "GEÇTİ" : "KALDI")} rastsur {t:0} sn, {yol:0} m, {dusus} düşüş, {numaraSay} numara {hata} ({x:0.0},{y:0.0},{z:0.0})");
        }
    }
}
