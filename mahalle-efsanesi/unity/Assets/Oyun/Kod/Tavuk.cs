using System;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    [Serializable] public class KTavuk { public int gun = -1, gunluk, rekor; }

    /// Hasan Emmi'nin çiftliği: kümesin kapısı açık kalmış. Bir dakikada dokuz tavuk yakalanır; Kabadayı Horoz kümesini vermeye niyetli değildir.
    public static class Tavuk
    {
        sealed class T_ { public Nesne n; public float x, z, y, yon, hiz, faz, kacT, yorT, h, vy, bekT, gez = 99; public bool alindi; public Vector3 b; public float ucT = -1; }
        const int SAYI = 9; const float SURE = 60, X0 = 451.5f, X1 = 478.5f, Z0 = -84.8f, Z1 = -65.2f, KX = 476.4f, KZ = -67.2f; static readonly T_[] l = new T_[SAYI]; static T_ horoz; static Nesne kumes; static bool aktif, oto; static float sn, atT = -1, topT, seT, gagaT, laf; static int al; static GorevYazi yazi; static Kisi hasan; static KTavuk K => G.k.tavuk; public static bool Aktif => aktif;
        static readonly (float x, float z)[] INEK = { (460, -78), (466, -72), (472, -80), (456, -70) }; static readonly Rk[] RENK = { 0xf4efe2, 0xa8602f, 0x3a3230 }; static readonly string[] YAKALA = { "GIDAAAK!", "Gıt gıt!", "GIDAK!" };

        public static void Kur()
        {
            hasan = Kisiler.Ekle("hasan", "Hasan Emmi", new Gorunus { ten = 0xc58d62, sac = 0xd8d4cc, sacTip = "tac", biyik = 3, sapka = "kasket", sapkaRenk = 0x5a5148, ust = 0x4f6b4a, tip = "yelek", ic = 0xefe6d2, alt = 0x4a3f35, ayak = 0x2a211c, kilo = 1.15f, burun = 1.3f }, 463, -61.6f, 0); hasan.etiket = () => aktif || G.isAdi != null ? null : "Hasan Emmi'yle konuş"; hasan.konus = Konus;
            for (int i = 0; i < SAYI; i++) l[i] = new T_ { n = new Nesne("Tavuk", Ag(RENK[i % 3], false), new Matrix4x4[16]) }; horoz = new T_ { n = new Nesne("Horoz", Ag(0xb5431f, true), new Matrix4x4[16]) }; kumes = new Nesne("Kumes", KumesAg()); kumes.Koy(KX, Zemin(KX, KZ), KZ, -2.3f); KutuEkle(KX - 1.2f, KZ - 1, KX + 1.2f, KZ + 1, Zemin(KX, KZ) + 1.7f); Dagit();
            Telefon.isler.Add(() => new Satir { ikon = Ikon.kus, ad = "Tavuk toplama", alt = "Hasan Emmi'nin çiftliği, tanesi 10 TL" + (K.rekor > 0 ? ". Rekorun " + K.rekor : ""), dugme = "Yol tarifi", fn = () => Rehber.Git("ciftlik") });
            Olay.Dinle("oyunBasladi", () => { Kapat(false); Dagit(); }); Olay.Dinle("isIptalOldu", o => { if (o as string == "tavuk") Kapat(true); }); Test.Ekle("tavuk", a => { if (a.Length > 1 && a[1] == "oto") oto = true; else if (a.Length > 1 && a[1] == "bitir") sn = .05f; else Basla(); }); Test.Deger("tavuk", () => aktif ? 1 : 0); Test.Deger("tavukal", () => al); Test.Deger("tavukrekor", () => K.rekor); Test.Deger("gagaladi", () => gagaN);
        }
        static int gagaN;
        static System.Collections.IEnumerator Konus()
        {
            yield return Konusma.Konus(hasan, K.rekor >= SAYI ? "Horoz seni sordu evladım. İyi niyetle sormadı. Tavuklar yine dışarıda, var mısın?" : K.rekor > 0 ? "Geçen " + K.rekor + " tavuk tuttun. Kalanlar arkandan güldü. Bir daha?" : "Kümesin kapısını açık unutmuşum evladım. Tavuklar çayırda, horoz da başlarında. Bir dakikada toplarsan tanesine 10 TL veririm.", "Toplayayım emmi", "Horoz bana bakıyor");
            if (Konusma.secim == 0) sonra = true; else Konusma.Balon(hasan, "O herkese öyle bakar. Bana da.", 2.4f);
        }
        static bool sonra;
        static void Dagit() { for (int i = 0; i < SAYI; i++) { var q = l[i]; q.alindi = false; q.ucT = -1; for (int d = 0; d < 20; d++) { q.x = UnityEngine.Random.Range(X0 + 2, X1 - 5); q.z = UnityEngine.Random.Range(Z0 + 2, Z1 - 5); if (!InekVar(q.x, q.z, 1.6f)) break; } q.y = Zemin(q.x, q.z); q.yon = i; q.kacT = q.yorT = 0; q.bekT = i * .4f; q.h = q.vy = 0; } horoz.x = 470; horoz.z = -69; horoz.y = Zemin(470, -69); horoz.yorT = 0; }
        static bool InekVar(float x, float z, float r) { foreach (var i in INEK) if (Hip(i.x - x, i.z - z) < r) return true; return false; }
        static void Basla()
        {
            if (!Isler.Baslat("tavuk")) return; if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true); Silah.Kaldir(); Dagit(); aktif = true; sn = SURE + 1.6f; al = gagaN = 0; atT = -1; seT = 0; gagaT = 3; Oyuncu.Isinla(464, -67.6f, Mathf.PI); Ses.Cal("horoz"); Arayuz.Mesaj("Tavuklar kaçıyor", "Peşinden koş, yaklaşınca " + (Girdi.mobil ? "Atla'ya dokun." : Girdi.TusAd(Tus.Tokat) + " ile atla.") + " Horozdan uzak dur.", Ikon.kus, 5, null);
        }
        static void Kapat(bool cik) { sonra = oto = false; if (!aktif) return; aktif = false; Oyuncu.ozel = null; atT = -1; seT = 0; if (cik && Oyuncu.mod == Mod.Yaya) Oyuncu.Isinla(463, -59.7f, Mathf.PI); }
        static void Bitir()
        {
            if (K.gun != G.k.gun) { K.gun = G.k.gun; K.gunluk = 0; } bool hep = al >= SAYI, rek = al > K.rekor; int p = al * 10 + (hep ? 40 + Mathf.RoundToInt(Mathf.Max(0, sn)) : 0); if (K.gunluk >= 3) p /= 5; K.gunluk++; if (rek) K.rekor = al; int n = al; Isler.Bitir("tavuk", p); if (p > 0) G.Para(p, "Hasan Emmi'nin tavukları"); G.Itibar(hep ? 5 : n > 4 ? 2 : 1, "Tavuk topladın"); Ses.Cal(n > 4 ? "alkis" : "kotu", .8f); Kapat(true);
            Konusma.Balon(hasan, hep ? "Hepsini toplamış! Horoz istifa etti." : n > 5 ? "Aferin evladım. Kalanlar akşama kendileri döner." : n > 0 ? "Yarım kümes, tam umut." : "Tavuklar seni sevdi. Hiç korkmadılar.", 3.4f); G.Bildir(hep ? "Kümes tamam" : n + " tavuk kümeste", (p > 0 ? "Hasan Emmi " + G.Tl(p) + " verdi." : "Eller boş, üst baş tüy.") + (gagaN > 0 ? " Horoz " + gagaN + " kez gagaladı." : ""), Ikon.kus); G.Kaydet(); Olay.Yay("tavukBitti");
        }

        public static void Adim(float dt)
        {
            if (sonra && G.mesgul == 0) { sonra = false; Basla(); } float u = G.Uzak(465, -75); bool v = u < 95 && !G.icerde; kumes.Acik = v; if (v) kumes.Yaz(dt); foreach (var q in l) q.n.Acik = v; horoz.n.Acik = v; if (!v) { if (aktif) Isler.Iptal("Tavuklar arkandan baktı."); return; } if (dt <= 0) return;
            if (aktif) Oyna(dt); for (int i = 0; i < SAYI; i++) Yuru(l[i], i, dt); Horoz(dt);
        }
        static void Oyna(float dt)
        {
            if (Oyuncu.mod != Mod.Yaya) { Isler.Iptal("Horoz kazandı."); return; } sn -= dt; if (sn <= 0 || al >= SAYI) { Bitir(); return; } if (Oyuncu.x < X0 - 6 || Oyuncu.x > X1 + 6 || Oyuncu.z < Z0 - 5) { Isler.Iptal("Çayırdan çıktın, tavuklar kendi aralarında kutladı."); return; } Oyuncu.x = Kis(Oyuncu.x, X0 - .5f, X1 + .5f);
            if (seT > 0) { seT -= dt; Oyuncu.ozel = seT > 0 ? Poz.Sersem : (Poz?)null; } T_ y = null; float en = 99; foreach (var q in l) { if (q.alindi) continue; float d = G.Uzak(q.x, q.z); if (d < en) { en = d; y = q; } } if (oto && y != null && seT <= 0) { Kamera.yaw = Mathf.Atan2(y.x - Oyuncu.x, y.z - Oyuncu.z); Girdi.sYon = new Vector2(0, 1); Girdi.sKos = true; if (en < 2) Girdi.Ver(Tus.Tokat); }
            if (atT < 0 && seT <= 0 && (Girdi.Bas(Tus.Tokat))) { atT = 0; float a = y != null && en < 3.4f && Mathf.Abs(AciFark(Oyuncu.yon, Mathf.Atan2(y.x - Oyuncu.x, y.z - Oyuncu.z))) < 1.1f ? Mathf.Atan2(y.x - Oyuncu.x, y.z - Oyuncu.z) : Oyuncu.yon; Oyuncu.yon = a; Oyuncu.It(Mathf.Sin(a) * 7.4f, Mathf.Cos(a) * 7.4f, .26f); Ses.Cal("sicra"); }
            if (atT >= 0) { atT += dt; Oyuncu.ozel = atT < .3f ? Poz.Dus : Poz.Yat; if (atT > .3f && atT - dt <= .3f) { Oyuncu.Toz(Oyuncu.x, Oyuncu.y, Oyuncu.z, .4f, 1); Ses.Cal("carp", .3f); } if (atT > .62f) { atT = -1; Oyuncu.ozel = null; } }
            if (y != null && (en < .62f || atT >= 0 && atT < .34f && en < 1.25f)) Yakala(y); yazi.b = "Tavuk · " + al + " / " + SAYI; yazi.a = Mathf.CeilToInt(Mathf.Min(SURE, sn)) + " saniye"; Gosterge.gorev = yazi;
        }
        static void Yakala(T_ q) { q.alindi = true; q.ucT = 0; q.b = new Vector3(q.x, q.y + .3f, q.z); al++; Ses.Cal("gidak", 1, q.b); Ses.Cal("sec", .6f); Tuy(q.b, 9); var b = q.b; Konusma.Balon(() => b - Vector3.up, G.Sec(YAKALA), .9f, true); Kopru.Titret(30); }
        static void Tuy(Vector3 p, int n) { for (int i = 0; i < n; i++) Oyun.parca.Ekle(p, new Vector3(G.Ras(-1.8f, 1.8f), G.Ras(.8f, 2.6f), G.Ras(-1.8f, 1.8f)), G.Ras(.8f, 1.5f), .07f, .05f, new Color32(250, 246, 236, 255), .95f, 2.2f); }

        static void Yuru(T_ q, int i, float dt)
        {
            if (q.alindi)   // kümese uçar
            {
                if (q.ucT < 1) { q.ucT = Mathf.Min(1, q.ucT + dt / .95f); var h = new Vector3(KX - .7f, Zemin(KX, KZ) + .7f, KZ - .6f); var p = Vector3.Lerp(q.b, h, q.ucT); p.y += Mathf.Sin(q.ucT * Mathf.PI) * 3.4f; Kemik(q.n.m, 0, 0, G.t * 46, 0); q.n.t.SetPositionAndRotation(p, Quaternion.Euler(0, G.t * 520, 0)); q.n.Yaz(dt); } else q.n.Acik = false; return;
            }
            float dx = q.x - Oyuncu.x, dz = q.z - Oyuncu.z, u = Hip(dx, dz); q.yorT -= dt; q.bekT -= dt; float v = 0, a = q.yon; bool kac = aktif && u < 5.2f && q.yorT <= 0;
            if (kac) { q.kacT += dt; v = u < 2.6f ? 5.3f : 4.1f; a = Mathf.Atan2(dx, dz) + Mathf.Sin(G.t * 3.1f + i * 2.1f) * .75f; if (q.kacT > 2.1f + i % 3 * .5f) { q.kacT = 0; q.yorT = 1.35f; } if (u < 2.4f && q.h <= 0 && UnityEngine.Random.value < dt * 1.1f) { q.vy = 3.1f; Ses.Cal("gidak", .8f, q.n.Yer); } }
            else if (q.yorT > 0) { v = 1.5f; a = Mathf.Atan2(dx, dz); } else { q.kacT = Mathf.Max(0, q.kacT - dt); if (q.bekT < 0) { q.bekT = G.Ras(1.2f, 3.6f); q.gez = UnityEngine.Random.value < .55f ? G.Ras(-3, 3) : 99; } if (q.gez < 90) { v = .8f; a = q.gez; } }
            q.hiz = Mathf.MoveTowards(q.hiz, v, dt * 16); float px = q.x + Mathf.Sin(a) * 1.2f, pz = q.z + Mathf.Cos(a) * 1.2f; if (px < X0 || px > X1 || pz < Z0 || pz > Z1 || Hip(px - KX, pz - KZ) < 1.7f || InekVar(px, pz, 1.1f)) { float m = Mathf.Atan2(465 - q.x, -75 - q.z); a = kac ? Mathf.LerpAngle(a * Mathf.Rad2Deg, m * Mathf.Rad2Deg, .62f) * Mathf.Deg2Rad : m; if (q.gez < 90) q.gez = m; }
            q.yon += AciFark(q.yon, a) * (1 - Mathf.Exp(-dt * (kac ? 11 : 4))); q.x = Kis(q.x + Mathf.Sin(q.yon) * q.hiz * dt, X0, X1); q.z = Kis(q.z + Mathf.Cos(q.yon) * q.hiz * dt, Z0, Z1); q.vy -= 9 * dt; q.h = Mathf.Max(0, q.h + q.vy * dt); if (q.h <= 0) q.vy = 0; q.y = Zemin(q.x, q.z); q.faz += dt * (2 + q.hiz * 6); Kemik(q.n.m, q.faz, Mathf.Min(1, q.hiz * .4f), kac || q.h > 0 ? G.t * 40 : 0, q.hiz < .2f ? Mathf.Max(0, Mathf.Sin(G.t * 1.3f + i * 1.7f)) : 0); q.n.Koy(q.x, q.y + q.h, q.z, q.yon); q.n.Yaz(dt);
        }
        static void Horoz(float dt)
        {
            var q = horoz; float dx = Oyuncu.x - q.x, dz = Oyuncu.z - q.z, u = Hip(dx, dz); gagaT -= dt; laf -= dt; q.yorT -= dt; float v = 0, a = q.yon; bool sal = aktif && gagaT <= 0 && q.yorT <= 0; if (sal) { q.kacT += dt; v = 4.7f; a = Mathf.Atan2(dx, dz); if (q.kacT > 5) { q.kacT = 0; q.yorT = 2.2f; } if (laf < 0) { laf = 9; Ses.Cal("horoz", .8f, q.n.Yer); Konusma.Balon(() => new Vector3(q.x, q.y - 1.1f, q.z), G.Sec("Kümes benim!", "Ü-ÜRÜ-ÜÜ!", "Gel buraya!"), 1.6f); } }
            else { if ((q.bekT -= dt) < 0) { q.bekT = G.Ras(1.5f, 4); q.gez = UnityEngine.Random.value < .6f ? G.Ras(-3, 3) : 99; } if (q.gez < 90) { v = 1; a = q.gez; } float px = q.x + Mathf.Sin(a) * 1.5f, pz = q.z + Mathf.Cos(a) * 1.5f; if (px < X0 || px > X1 || pz < Z0 || pz > Z1 || Hip(px - KX, pz - KZ) < 1.8f) q.gez = a = Mathf.Atan2(465 - q.x, -75 - q.z); }
            q.hiz = Mathf.MoveTowards(q.hiz, v, dt * 9); q.yon += AciFark(q.yon, a) * (1 - Mathf.Exp(-dt * 6)); q.x = Kis(q.x + Mathf.Sin(q.yon) * q.hiz * dt, X0, X1); q.z = Kis(q.z + Mathf.Cos(q.yon) * q.hiz * dt, Z0, Z1); q.y = Zemin(q.x, q.z); q.faz += dt * (2 + q.hiz * 5); Kemik(q.n.m, q.faz, Mathf.Min(1, q.hiz * .4f), sal ? G.t * 26 : 0, 0); q.n.Koy(q.x, q.y, q.z, q.yon); q.n.Yaz(dt);
            if (!sal || u > .85f || seT > 0 || Oyuncu.mod != Mod.Yaya) return; gagaN++; gagaT = 5.5f; q.kacT = 0; seT = .75f; atT = -1; Ses.Cal("tokat", .7f, q.n.Yer); Tuy(Oyuncu.Yer + Vector3.up, 7); Oyuncu.n.parla = .4f; Kamera.sars = .3f; Kopru.Titret(70); Oyuncu.It(dx / Mathf.Max(.1f, u) * 4, dz / Mathf.Max(.1f, u) * 4, .16f); if (al > 0) { al--; foreach (var w in l) if (w.alindi) { w.alindi = false; w.ucT = -1; w.x = Kis(Oyuncu.x + 1.5f, X0, X1); w.z = Kis(Oyuncu.z + 1, Z0, Z1); w.h = .9f; w.vy = 2; w.yorT = 0; w.n.Acik = true; break; } } Konusma.Balon(() => Oyuncu.Yer, al > 0 ? "Biri kaçtı!" : "Ayy!", 1.2f);
        }

        // ---- Modeller: kemikler 0 gövde, 1 sağ kanat, 2 sol kanat, 3 baş, 4 sağ bacak, 5 sol bacak
        static readonly int[] IKI = { 1, -1 }; static readonly Vector3 BOY = new Vector3(0, .33f, .13f);
        static Mesh Ag(Rk r, bool h)
        {
            float o = h ? 1.28f : 1; var y = new Yapi { kemik = 0 }; y.At(0, 0, 0, () => { }); Rk k = r * .72f; y.Kure(0, .29f * o, 0, .115f * o, .12f * o, .17f * o, r, new Ay { s = 11, t = 8, yum = true, alt = r * 1.1f }); y.Kure(0, .33f * o, .1f * o, .08f * o, .11f * o, .08f * o, r, new Ay { s = 9, t = 7, yum = true });
            for (int i = 0; i < (h ? 6 : 3); i++) { float e = (i - (h ? 2.5f : 1)) * .028f; Rk c = h ? i % 2 == 0 ? (Rk)0x1f4f4a : (Rk)0x2a2a3a : k; if (h) { y.Boru(e, .35f * o, -.14f * o, e * 1.5f, .58f * o, -.26f * o, .022f, c, 5); y.Boru(e * 1.5f, .58f * o, -.26f * o, e * 1.8f, .5f * o, -.4f * o, .019f, c, 5); } else y.Boru(e, .33f, -.13f, e * 1.6f, .46f, -.22f, .03f, c, 6); }
            y.kemik = 3; y.Boru(new Vector3(0, .34f, .12f) * o, new Vector3(0, .47f, .17f) * o, .05f * o, h ? 0xe0a13a : r, 8); y.Kure(0, .5f * o, .185f * o, .054f * o, .054f * o, .058f * o, h ? 0xe0a13a : r, new Ay { s = 9, t = 7, yum = true }); y.Kutu(0, .492f * o, .255f * o, .026f * o, .026f * o, .055f * o, 0xf0a52a, new Ay { tx = .5f }); for (int i = 0; i < 3; i++) y.Kure(0, (.557f + (i == 1 ? .012f : 0)) * o, (.15f + i * .034f) * o, .012f * o, (h ? .04f : .024f) * o, .02f * o, 0xd8302a, new Ay { s = 7, t = 5 }); y.Kure(0, .452f * o, .236f * o, .014f, (h ? .036f : .02f) * o, .014f, 0xd8302a, new Ay { s = 6, t = 5 }); foreach (int q in IKI) { y.Kure(q * .048f * o, .512f * o, .205f * o, .011f, .011f, .009f, 0x15110f, new Ay { s = 6, t = 4 }); if (h) y.Kutu(q * .046f * o, .532f * o, .21f * o, .02f, .009f, .04f, 0x3a1a10, new Ay { don = new Vector3(.45f, 0, 0) }); }
            foreach (int q in IKI) { y.kemik = q > 0 ? 1 : 2; y.Kure(q * .115f * o, .31f * o, -.01f * o, .026f * o, .08f * o, .125f * o, k, new Ay { s = 8, t = 6, yum = true }); y.kemik = q > 0 ? 4 : 5; y.Boru(q * .05f * o, .2f * o, 0, q * .05f * o, .02f, .01f, .012f * o, 0xf0a52a, 5); foreach (float e in new[] { -.5f, 0, .5f }) y.Boru(q * .05f * o, .015f, 0, q * .05f * o + Mathf.Sin(e) * .07f * o, .012f, Mathf.Cos(e) * .07f * o, .008f * o, 0xf0a52a, 4); }
            return y.Ag("Tavuk", .5f);
        }
        static void Kemik(Matrix4x4[] m, float faz, float hiz, float kanat, float gaga)
        {
            m[0] = Matrix4x4.TRS(new Vector3(0, Mathf.Abs(Mathf.Sin(faz)) * .03f * hiz, 0), Quaternion.Euler(gaga * 26, 0, Mathf.Sin(faz) * 7 * hiz), Vector3.one); for (int i = 0; i < 2; i++) { int q = i == 0 ? 1 : -1; var o = new Vector3(q * .1f, .37f, 0); m[1 + i] = m[0] * Matrix4x4.TRS(o, Quaternion.Euler(0, 0, q * (kanat > 0 ? 55 + Mathf.Sin(kanat) * 45 : 0)), Vector3.one) * Matrix4x4.Translate(-o); o = new Vector3(q * .05f, .2f, 0); m[4 + i] = Matrix4x4.TRS(o, Quaternion.Euler(Mathf.Sin(faz + i * Mathf.PI) * 42 * hiz, 0, 0), Vector3.one) * Matrix4x4.Translate(-o); }
            m[3] = m[0] * Matrix4x4.TRS(BOY + new Vector3(0, 0, Mathf.Sin(faz * 2) * .03f * hiz), Quaternion.Euler(gaga * 62, 0, 0), Vector3.one) * Matrix4x4.Translate(-BOY);
        }
        static Mesh KumesAg()
        {
            var y = new Yapi { kemik = 0 }; Rk t = 0xa8713f; y.Kutu(0, .75f, 0, 2, 1, 1.6f, t, new Ay { alt = t * .7f }); foreach (int q in IKI) foreach (int e in IKI) y.Kutu(q * .9f, .13f, e * .7f, .12f, .26f, .12f, 0x6b4a30); y.At(0, 1.25f, 0, () => { foreach (int e in IKI) y.Kutu(0, .2f, e * .44f, 2.3f, .07f, 1.08f, 0xb5431f, new Ay { don = new Vector3(e * .5f, 0, 0) }); }); y.Kutu(0, 1.32f, 0, 1.96f, .3f, .7f, t * .95f);
            y.Kutu(0, .68f, .81f, .5f, .66f, .03f, 0x2a1c14); y.Kutu(.42f, .68f, .95f, .04f, .66f, .4f, 0x8a5c38, new Ay { don = new Vector3(0, .5f, 0) }); y.Kutu(0, .2f, 1.15f, .42f, .04f, .85f, 0x8a5c38, new Ay { don = new Vector3(.42f, 0, 0) }); foreach (int q in IKI) y.Kutu(q * .68f, .85f, .81f, .32f, .3f, .03f, 0xefe0b0); y.Kutu(0, 1.24f, .83f, 1.1f, .2f, .03f, 0xf3ead4); return y.Ag("Kumes", 1);
        }
    }
}
