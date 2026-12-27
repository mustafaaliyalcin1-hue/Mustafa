using System;
using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    [Serializable] public class KKopek { public bool var; public string ad = ""; public int salam, sopa, gun = -1, gunluk; }

    /// Bir köpeğin bedeni: verilen noktayı izler, oturur, koşar. Hem senin köpeğin hem odadaki arkadaşlarınki bununla yürür.
    public sealed class KopekN
    {
        public readonly Nesne n = new Nesne("Kopek", Kopek.Ag()); public float x, y, z, yon, hiz, faz, kuy, bakis, takili, durT; public bool otur; public Vector3 Yer => new Vector3(x, y, z); public Func<Vector3> balon;
        public KopekN() { balon = () => new Vector3(x, y - .9f, z); }
        public void Koy(float px, float pz, float a) { x = px; z = pz; yon = a; y = Basamak.Yer(x, z); hiz = takili = 0; }
        /// Hedefe koşar, dur kadar yaklaşınca oturur. Arada bir engele takılıp geride kalırsa true döner (çağıran yanına alır).
        public bool Izle(float hx, float hz, float dur, float enHiz, float dt)
        {
            if (dt <= 0) return false; float dx = hx - x, dz = hz - z, u = Hip(dx, dz), v = u > dur * (hiz > .3f ? 1 : 1.35f) ? Mathf.Clamp((u - dur) * 1.9f + 1.1f, 0, enHiz) : 0; hiz = Mathf.MoveTowards(hiz, v, dt * (v > hiz ? 14 : 22));
            if (u > .4f) yon += AciFark(yon, Mathf.Atan2(dx, dz)) * (1 - Mathf.Exp(-dt * (hiz > .3f ? 9 : 3))); float ex = x, ez = z; if (hiz > .05f) { x += Mathf.Sin(yon) * hiz * dt; z += Mathf.Cos(yon) * hiz * dt; Carp(ref x, ref z, .24f, y + .3f); }
            float g = Hip(x - ex, z - ez); takili = hiz > 1 && g < hiz * dt * .35f ? takili + dt : Mathf.Max(0, takili - dt * 2); y = Mathf.Lerp(y, Basamak.Yer(x, z), 1 - Mathf.Exp(-dt * 16)); durT = hiz < .2f ? durT + dt : 0; otur = durT > .9f; return takili > 1.1f || u > 34;
        }
        public void Ciz(float dt)
        {
            faz += dt * (3 + hiz * 2.7f); kuy += dt * (otur ? 9 : 15); Kopek.Kemik(n.m, faz, Mathf.Min(1.25f, hiz * .3f), otur, bakis, kuy, hiz < .2f && !otur); n.Koy(x, y, z, yon); n.Yaz(dt);
        }
        /// Motorun arkasında ya da Tofaş'ın yan koltuğunda oturur.
        public void Bindir(Vector3 p, Quaternion q, bool araba, float dt) { hiz = 0; otur = true; kuy += dt * 12; Kopek.Kemik(n.m, 0, 0, true, bakis, kuy, false); n.t.SetPositionAndRotation(p + q * new Vector3(0, araba ? .36f : .7f, araba ? .02f : -.04f), q); n.Yaz(dt); x = p.x; z = p.z; y = p.y; }
    }

    /// Parktaki sokak köpeği: üç dilim salamla dost olur, adını sen koyarsın. Peşinden gelir, motora biner, sopa getirir, kavgada paça ısırır, kedileri kovalar.
    public static class Kopek
    {
        const float EVX = 21.2f, EVZ = 35.6f; const int UCRET = 10; enum Hal { Izle, Kos, Getir, Isir, Kedi } static KopekN k; static Hal hal; static KKopek K => G.k.kopek; static float t, sevT, sopaT, isirT, kediT, havT, cigT, hx, hz, durT; static bool bindi; static Nokta nk; static Nesne sopa; static Vector3 sopaB, sopaH; static float sopaU = -1; static bool agizda;
        static readonly string[] ADLAR = { "Karabaş", "Paşa", "Zeytin", "Fındık", "Duman", "Müdür" }, SEV = { "Hav!", "Hıhıhıh...", "Hav hav!" }, PACA = { "Paçam! Paçam!", "Köpek ısırdı, sayılmaz!", "Pantolon yeniydi!", "Alın şunu üstümden!" };
        public static bool Var => K.var; public static int Tur => K.var ? 1 : 0; public static string Ad => K.ad;

        public static void Kur()
        {
            k = new KopekN(); var y = new Yapi { kemik = 0 }; y.Boru(-.21f, 0, 0, .2f, .02f, 0, .022f, 0x8a5c38, 6); y.Boru(.05f, .01f, 0, .13f, .09f, .03f, .012f, 0x8a5c38, 5); sopa = new Nesne("Sopa", y.Ag("Sopa", 1)) { Acik = false };
            nk = new Nokta { x = EVX, z = EVZ, r = 1.9f, zayif = true, yazi = Yazi, fn = Bas }; Kisiler.NoktaEkle(nk); Olay.Dinle("oyunBasladi", Basla); Olay.Dinle("silahSesi", () => { if (K.var && !bindi) Hav(.7f); });
            Test.Ekle("kopek", a => { if (a.Length > 1 && a[1] == "al") Sahiplen(a.Length > 2 ? a[2] : ADLAR[0]); else if (a.Length > 1 && a[1] == "yanina") Oyuncu.Isinla(k.x + 1.2f, k.z, -Mathf.PI / 2); else if (a.Length > 1 && a[1] == "bas") Bas(); else if (a.Length > 1 && a[1] == "sopa") SopaAt(); }); Test.Deger("kopek", () => Tur); Test.Deger("kopeksalam", () => K.salam); Test.Deger("kopekuzak", () => G.Uzak(k.x, k.z)); Test.Deger("kopeksopa", () => K.sopa); Test.Deger("kopekbindi", () => bindi ? 1 : 0); Test.Deger("isirdi", () => isirdi);
        }
        static int isirdi;
        static void Basla() { hal = Hal.Izle; bindi = agizda = false; sopaU = -1; sopa.Acik = false; sevT = sopaT = isirT = kediT = cigT = 0; isirdi = 0; if (K.var) Yanina(); else k.Koy(EVX, EVZ, 1.2f); }
        /// Oyuncunun arkasında boş bir yere alır.
        static void Yanina() { float a = Kamera.yaw + Mathf.PI, r = 3.2f, x = Oyuncu.x + Mathf.Sin(a) * r, z = Oyuncu.z + Mathf.Cos(a) * r; if (Basamak.Iskelede(Oyuncu.x, Oyuncu.z)) { x = Kis(x, ISKELE_X - 2, ISKELE_X + 2); } else Carp(ref x, ref z, .3f, Zemin(x, z) + .3f); if (Hip(x - Oyuncu.x, z - Oyuncu.z) > 5) { x = Oyuncu.x; z = Oyuncu.z; } k.Koy(x, z, Kamera.yaw); }
        static void Hav(float guc = .8f) { if (havT > 0) return; havT = .7f; Ses.Cal("hav", guc, k.Yer); Konusma.Balon(k.balon, G.Sec(SEV), .9f); }
        static bool Musait => Oyuncu.mod == Mod.Yaya && Oyuncu.sirt == null && !Kavga.aktif && G.isAdi == null && !Lunapark.Bindi;

        static string Yazi()
        {
            if (!Musait || bindi || hal != Hal.Izle || sevT > 0) return null; if (!K.var) return cigT > 0 ? null : "Köpeğe salam ver · " + UCRET + " TL"; if (durT < .7f) return null; return sopaT > 0 ? "Sopayı at" : K.ad + "'" + Ek(K.ad) + " sev";
        }
        /// Belirtme eki: Karabaş'ı, Müdür'ü, Paşa'yı.
        public static string Ek(string s) { char u = 'a'; foreach (char c in s.ToLowerInvariant()) if ("aıoueiöü".IndexOf(c) >= 0) u = c; string e = "aı".IndexOf(u) >= 0 ? "ı" : "ei".IndexOf(u) >= 0 ? "i" : "ou".IndexOf(u) >= 0 ? "u" : "ü"; return "aıoueiöü".IndexOf(char.ToLowerInvariant(s[s.Length - 1])) >= 0 ? "y" + e : e; }
        static void Bas()
        {
            if (K.var) { if (sopaT > 0) SopaAt(); else { sevT = 1.5f; k.otur = true; Ses.Cal("inilti", .7f, k.Yer); Konusma.Balon(k.balon, G.Sec("Hıhıhıh...", "Hav!", "Hrrr... (mutlu)"), 1.4f); } return; }
            if (G.k.para < UCRET) { Arayuz.KisaMesaj("Salam " + UCRET + " TL. Köpek de veresiye almıyor.", 2); return; } G.Para(-UCRET, "Köpeğe salam"); K.salam++; cigT = 2.2f; Ses.Cal("para", .5f); Hav(); if (K.salam < 3) Arayuz.KisaMesaj(K.salam == 1 ? "Yuttu, çiğnemedi bile. Sana bakıyor." : "Kuyruk pervane gibi. Bir dilim daha ister.", 1);
            else Oyun.Baslat(AdKoy());
        }
        static System.Collections.IEnumerator AdKoy()
        {
            for (float s = 0; s < .9f; s += Time.deltaTime) yield return null; string ad = null; var p = Arayuz.PencereAc("Bu köpek artık senin", true, 440, () => Sahiplen(ad ?? ADLAR[0])); Arayuz.Metin(p.ic, "Üç dilim salam bir ömür sadakat ediyor. Adı ne olsun?", 17, Arayuz.MUR); foreach (var q in ADLAR) { string s = q; Arayuz.Dugme(p.ic, s, () => { ad = s; p.Kapat(); }, Dt.Normal, Ikon.pati); } p.Yenile();
        }
        static void Sahiplen(string ad) { K.var = true; K.ad = ad; K.salam = 3; G.Itibar(5, ad + " artık senin"); G.Bildir(ad + " peşinde", "Motora biner, sopa getirir, kavgada paçaya dalar. Kediler haberdar edildi.", Ikon.pati); Ses.Cal("iyi"); hal = Hal.Izle; G.Kaydet(); Oda.Duyur(); Olay.Yay("kopekAlindi"); }

        // ---- Sopa
        static void SopaAt()
        {
            sopaT = 0; float a = Oyuncu.yon, u = 9; for (; u > 3; u -= 1) if (Hayvanlar.Bos(Oyuncu.x + Mathf.Sin(a) * u, Oyuncu.z + Mathf.Cos(a) * u, .3f)) break; sopaB = Oyuncu.Yer + Vector3.up * 1.6f; hx = Oyuncu.x + Mathf.Sin(a) * u; hz = Oyuncu.z + Mathf.Cos(a) * u; sopaH = new Vector3(hx, Basamak.Yer(hx, hz) + .04f, hz); sopaU = 0; agizda = false; sopa.Acik = true; hal = Hal.Kos; t = 0; Ses.Cal("iska", .8f); Hav(); Oyuncu.ozel = Poz.Tokat; Oyuncu.ozelAyar = new PozAyar { q = .7f }; atisT = .3f;
        }
        static float atisT;
        static void Getirdi()
        {
            hal = Hal.Izle; sopa.Acik = false; sopaU = -1; agizda = false; K.sopa++; sopaT = 7; if (K.gun != G.k.gun) { K.gun = G.k.gun; K.gunluk = 0; } Ses.Cal("sec"); int r = UnityEngine.Random.Range(0, 7);
            if (K.gunluk < 4 && r < 2 && !G.test) { K.gunluk++; int p = UnityEngine.Random.Range(1, 5) * 5; G.Para(p, K.ad + " buldu"); Arayuz.KisaMesaj("Sopanın yanında " + G.Tl(p) + " getirdi. Nereden bulduğunu sorma.", 1); } else if (r == 2) Arayuz.KisaMesaj("Sopa yerine Kadir'in terliğini getirdi. Geri götürmeyeceğiz.", 1); else if (r == 3) Arayuz.KisaMesaj("Aynı sopa mı, emin değiliz. O emin.", 1); else Konusma.Balon(k.balon, "Hav!", 1.2f);
            if (K.sopa % 5 == 0) G.Itibar(1, K.ad + " sopa getirdi");
        }

        public static void Adim(float dt)
        {
            sevT -= dt; sopaT -= dt; isirT -= dt; kediT -= dt; havT -= dt; cigT -= dt; durT = Oyuncu.hiz < .3f ? durT + dt : 0; if (atisT > 0 && (atisT -= dt) <= 0 && Oyuncu.ozel == Poz.Tokat) Oyuncu.ozel = null; bool ic = G.icerde; float u = G.Uzak(k.x, k.z); k.n.Acik = !ic && u < 110; if (ic) { bindi = false; return; }
            if (!K.var) { nk.x = k.x; nk.z = k.z; if (u > 110) return; k.otur = u > 3.4f || cigT > 0; k.yon += AciFark(k.yon, u < 9 ? Mathf.Atan2(Oyuncu.x - k.x, Oyuncu.z - k.z) : 1.2f) * (1 - Mathf.Exp(-dt * 4)); k.bakis = Mathf.Sin(G.t * .7f) * .3f; k.Ciz(dt); if (u < 7 && u > 2 && G.OyuncuOzgur && K.salam < 3 && (hatT -= dt) < 0) { hatT = 11; Ses.Cal("inilti", .5f, k.Yer); Konusma.Balon(k.balon, G.Sec("Hav?", "Mırr... yok, hav.", "(salama bakıyor)"), 1.6f); } return; }
            bool mo = Oyuncu.mod == Mod.Motor; if (mo && hal != Hal.Izle) { hal = Hal.Izle; sopa.Acik = false; sopaU = -1; }
            if (mo) { bool yer = !Motor.YolcuVar && !Motor.yatik; if (!yer) { bindi = false; k.n.Acik = false; k.x = 9999; return; } if (!bindi) { bindi = true; Hav(); } k.n.Acik = Kamera.sabit != null || G.ayar.kam != 1 || !Motor.Araba; k.bakis = Mathf.Sin(G.t * .9f) * .5f; k.Bindir(Motor.Nokta(Motor.D.yolcu), Motor.Don, Motor.Araba, dt); return; }
            if (bindi) { bindi = false; Yanina(); } if (k.x > 9000 || u > 60) Yanina(); nk.x = k.x; nk.z = k.z; k.bakis = 0;
            if (sevT > 0 && Musait) { Oyuncu.ozel = Poz.Ic; Oyuncu.hedefYon = Mathf.Atan2(k.x - Oyuncu.x, k.z - Oyuncu.z); Oyuncu.vx = Oyuncu.vz = 0; k.hiz = 0; k.yon += AciFark(k.yon, Mathf.Atan2(Oyuncu.x - k.x, Oyuncu.z - k.z)) * (1 - Mathf.Exp(-dt * 8)); if (sevT - dt <= 0) { sevT = 0; sopaT = 8; Oyuncu.ozel = null; Oyuncu.hedefYon = null; Kopru.Titret(20); } k.Ciz(dt); return; } else if (Oyuncu.ozel == Poz.Ic && Oyuncu.hedefYon != null && sevT > -.2f && sevT < 0) { Oyuncu.ozel = null; Oyuncu.hedefYon = null; }
            t += dt; bool kac;
            // kavga: ayakta kalan rakibin paçası
            if (Kavga.aktif && hal != Hal.Isir && isirT <= 0 && Kavga.PacaYeri(k.x, k.z, out _)) { hal = Hal.Isir; t = 0; sopa.Acik = false; Hav(); }
            switch (hal)
            {
                case Hal.Isir:
                    if (!Kavga.aktif || t > 5 || !Kavga.PacaYeri(k.x, k.z, out var r)) { hal = Hal.Izle; isirT = 3; break; } k.Izle(r.x, r.z, .5f, 8.5f, dt); if (Hip(r.x - k.x, r.z - k.z) < 1 && Kavga.Paca(k.x, k.z, G.Sec(PACA))) { hal = Hal.Izle; isirT = G.Ras(6, 9); isirdi++; Ses.Cal("hav", .9f, k.Yer); } break;
                case Hal.Kos: k.Izle(hx, hz, .35f, 9, dt); if (Hip(hx - k.x, hz - k.z) < .9f && sopaU >= 1 || t > 4) { hal = Hal.Getir; agizda = true; t = 0; } break;
                case Hal.Getir: k.Izle(Oyuncu.x, Oyuncu.z, 1.3f, 7, dt); if (G.Uzak(k.x, k.z) < 1.9f) Getirdi(); else if (t > 9) { hal = Hal.Izle; sopa.Acik = false; sopaU = -1; } break;
                case Hal.Kedi: k.Izle(hx, hz, .5f, 7.5f, dt); if (t > 1.3f) hal = Hal.Izle; break;
                default:
                    float hizli = Mathf.Max(3.4f, Oyuncu.hiz + 2.4f); kac = k.Izle(Oyuncu.x, Oyuncu.z, G.isAdi == "mac" || G.isAdi == "halay" ? 7 : 1.9f, hizli, dt); if (kac && u > 7) Yanina();
                    if (kediT <= 0 && (G.kare & 15) == 0 && !Kavga.aktif && Hayvanlar.Urkut(k.x, k.z, 3.2f, out var c)) { kediT = 14; hal = Hal.Kedi; t = 0; hx = c.x; hz = c.z; Hav(1); } if (Zabita.Yildiz >= 1 && (zabT -= dt) < 0) { zabT = G.Ras(3, 6); Hav(); } break;
            }
            k.Ciz(dt); if (sopaU >= 0 && sopa.Acik) { if (agizda) { var q = Quaternion.AngleAxis(k.yon * Mathf.Rad2Deg, Vector3.up); sopa.t.SetPositionAndRotation(k.Yer + q * new Vector3(0, .56f, .58f), q); } else { sopaU = Mathf.Min(1, sopaU + dt * 1.7f); var p = Vector3.Lerp(sopaB, sopaH, sopaU); p.y += Mathf.Sin(sopaU * Mathf.PI) * 2.2f; sopa.t.SetPositionAndRotation(p, Quaternion.Euler(0, 40, sopaU * 900)); } sopa.Yaz(dt); }
        }
        static float hatT = 2, zabT;

        // ---- Model: kırma bekçi köpeği; kum rengi, yüzü karanlık, kuyruğu kıvrık. Kemikler: 0 gövde, 1–4 bacak, 5 baş, 6 kuyruk
        static readonly int[] IKI = { 1, -1 }; static readonly Vector3 KAF = new Vector3(0, .5f, .27f), KUY = new Vector3(0, .48f, -.31f); static Mesh ag;
        public static Mesh Ag()
        {
            if (ag != null) return ag; Rk r = 0xd6a869, koyu = 0x3a2a20, acik = 0xeed9b0; var y = new Yapi { kemik = 0 }; y.Kure(0, .43f, -.02f, .145f, .155f, .345f, r, new Ay { s = 12, t = 9, yum = true, alt = acik }); y.Kure(0, .45f, .17f, .155f, .17f, .17f, r, new Ay { s = 12, t = 8, yum = true, alt = acik }); y.Kure(0, .4f, .25f, .1f, .12f, .1f, acik, new Ay { s = 9, t = 6, yum = true }); y.Boru(0, .46f, .22f, 0, .6f, .33f, .098f, r, 9); y.Simit(0, .545f, .285f, .104f, .021f, .021f, 14, 5, 0xc8202a, new Vector3(.62f, 0, 0)); y.Kure(0, .455f, .372f, .024f, .024f, .01f, 0xf2b91f, new Ay { s = 8, t = 5 });
            for (int i = 0; i < 4; i++) { bool on = i < 2; float x = .085f * (i % 2 == 0 ? 1 : -1), z = on ? .19f : -.23f; y.kemik = 1 + i; if (!on) y.Kure(x, .36f, z, .062f, .11f, .095f, r, new Ay { s = 8, t = 6, yum = true }); y.Silindir(x, .185f, z + (on ? 0 : -.015f), .036f, .05f, .31f, 7, r, new Ay { alt = acik }); y.Kure(x, .035f, z + .022f, .044f, .035f, .06f, acik, new Ay { s = 7, t = 5, yum = true }); }
            y.kemik = 5; y.Kure(0, .665f, .37f, .115f, .108f, .125f, r, new Ay { s = 12, t = 9, yum = true }); y.Kure(0, .63f, .485f, .062f, .054f, .1f, koyu, new Ay { s = 10, t = 7, yum = true }); y.Kure(0, .662f, .575f, .024f, .019f, .018f, 0x15110f, new Ay { s = 7, t = 5 }); y.Kutu(0, .583f, .505f, .036f, .012f, .085f, 0xe07a7a, new Ay { don = new Vector3(.25f, 0, 0) });
            foreach (int q in IKI) { y.Kure(.052f * q, .7f, .468f, .02f, .022f, .014f, 0x120d0b, new Ay { s = 7, t = 5 }); y.Isik(.25f, .01f); y.Kure(.047f * q, .708f, .481f, .006f, .006f, .005f, 0xffffff, new Ay { s = 5, t = 4 }); y.Isik(0, 0); y.Kure(.052f * q, .738f, .455f, .022f, .009f, .012f, acik, new Ay { s = 6, t = 4 }); y.Kutu(.108f * q, .7f, .345f, .03f, .135f, .085f, koyu, new Ay { don = new Vector3(0, 0, .3f * q), tx = .7f }); }
            y.kemik = 6; Vector3 a = KUY; for (int i = 1; i <= 7; i++) { float s = i * .42f; var b = KUY + new Vector3(0, Mathf.Sin(s * .8f) * .2f + i * .008f, -.16f + Mathf.Cos(s * .95f) * .16f - .02f * i * (i < 4 ? 1 : .4f)); y.Boru(a, b, .042f - i * .003f, i > 4 ? koyu : r, 7); a = b; } return ag = y.Ag("Kopek", .5f);
        }
        public static void Kemik(Matrix4x4[] m, float faz, float hiz, bool otur, float bak, float kuy, bool dik)
        {
            m[0] = otur ? Matrix4x4.TRS(new Vector3(0, -.09f, .02f), Quaternion.Euler(-34, 0, 0), Vector3.one) : Matrix4x4.TRS(new Vector3(0, Mathf.Abs(Mathf.Sin(faz)) * .045f * hiz, 0), Quaternion.Euler(Mathf.Sin(faz * 2) * 3 * hiz, 0, 0), Vector3.one);
            for (int i = 0; i < 4; i++) { bool on = i < 2; var o = new Vector3(.085f * (i % 2 == 0 ? 1 : -1), .36f, on ? .19f : -.23f); float a = otur ? on ? 30 : -52 : Mathf.Sin(faz + (i == 0 || i == 3 ? 0 : Mathf.PI)) * 36 * Mathf.Min(1, hiz); m[1 + i] = m[0] * Matrix4x4.TRS(o, Quaternion.Euler(a, 0, 0), Vector3.one) * Matrix4x4.Translate(-o); }
            m[5] = m[0] * Matrix4x4.TRS(KAF, Quaternion.Euler((otur ? 30 : 0) + Mathf.Sin(kuy * .2f) * 3, bak * 45, Mathf.Sin(kuy * .11f) * (otur || dik ? 9 : 3)), Vector3.one) * Matrix4x4.Translate(-KAF); m[6] = m[0] * Matrix4x4.TRS(KUY, Quaternion.Euler(otur ? 34 : 0, Mathf.Sin(kuy) * 32, 0), Vector3.one) * Matrix4x4.Translate(-KUY);
        }
    }
}
