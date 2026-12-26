using System;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    [Serializable] public class KHalay { public int gun = -1, gunluk, rekor; }

    /// Davulcu Duran'ın halayı: çeşmenin etrafında halka, her ölçünün sonunda HEY! Çubuk dolunca basılır; tutturdukça halka coşar, bahşiş artar.
    public static class Halay
    {
        const float VUR = .46875f, OLCU = VUR * 4, HR = 4.35f, ARA = .262f; const int OLCUSAY = 24, KISI = 9; static bool aktif; static float t, aci, sonHey; static int olcu, tam, iyi, seri, enSeri, no; static bool basti; static readonly Nesne[] n = new Nesne[KISI]; static readonly Iskelet[] s = new Iskelet[KISI]; static Nesne davul, mendil; static GorevYazi yazi; static float davT; static KHalay K => G.k.halay; public static bool Aktif => aktif;
        static readonly string[] GUZEL = { "Hey maşallah!", "Diz kır, diz!", "Yer gök inlesin!", "Omuz omuza!" }, KACTI = { "Ayağıma bastın!", "Ritim sende değil galiba.", "Sağa sağa! Öbür sağa!" };

        public static void Kur()
        {
            davul = new Nesne("Davul", DavulAg()); var y = new Yapi { kemik = 0 }; y.Kutu(0, .12f, 0, .24f, .24f, .015f, 0xf7f4ec); mendil = new Nesne("Mendil", y.Ag("Mendil", 1)); mendil.Acik = false; var d = Kisiler.Al("duran"); if (d != null) { d.etiket = () => aktif || G.isAdi != null ? null : "Halaya katıl"; d.konus = () => Konus(d); }
            Olay.Dinle("oyunBasladi", Kapat); Olay.Dinle("isIptalOldu", o => { if (o as string == "halay") Kapat(); }); Test.Ekle("halay", a => { if (a.Length > 1 && a[1] == "oto") oto = true; else if (a.Length > 1 && a[1] == "bitir") t = OLCUSAY * OLCU; else Basla(); }); Test.Deger("halay", () => aktif ? 1 : 0); Test.Deger("halaytam", () => tam); Test.Deger("halayseri", () => enSeri);
        }
        static bool oto;
        static System.Collections.IEnumerator Konus(Kisi d)
        {
            yield return Konusma.Konus(d, K.rekor > 0 ? "Geçen " + K.rekor + " hey üst üste bastın. Geç başa, mendil sende." : "Davul bende, zurna bizim oğlanda, bacak sende. Halaya var mısın?", "Çal ustam", "Dizim ağrıyor"); if (Konusma.secim == 0) sonra = true; else Konusma.Balon(d, "Diz bahane, ritim şahane.", 2);
        }
        static bool sonra;
        static void Basla()
        {
            if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true); if (!Isler.Baslat("halay")) return; aktif = true; t = -OLCU; olcu = -1; tam = iyi = seri = enSeri = 0; basti = false; sonHey = 9; aci = Mathf.PI; Silah.Kaldir();
            if (n[0] == null) { Rk[] ten = { 0xe0a57e, 0xc18a62, 0xd3a27d }, ust = { 0x8a3b4a, 0x3d6a8a, 0xc98a2f, 0x4f7f58, 0x6d5a96, 0xb3561e, 0x2f6f73, 0xd9b04a, 0x7a2f2f }; string[] sac = { "kisa", "topuz", "kel", "at", "tac", "uzun" }; for (int i = 0; i < KISI; i++) { bool k = i % 6 == 1 || i % 6 == 3 || i % 6 == 5; s[i] = new Iskelet(); n[i] = new Nesne("Halayci", Insan.Ag(new Gorunus { ten = ten[i % 3], sac = i % 4 == 2 ? 0x8a8580 : 0x2a1c14, sacTip = sac[i % 6], ust = ust[i], tip = i % 3 == 0 ? "yelek" : "kazak", elbise = k && i % 2 == 1, biyik = k ? 0 : 1 + i % 3, kilo = 1 + (i % 3) * .14f, ruj = k ? (Rk?)(Rk)0xc23a4a : null }), s[i].m); } }
            foreach (var q in n) q.Acik = true; mendil.Acik = true; Arayuz.Mesaj("Halay başlıyor", "Çubuk dolduğu an " + (Girdi.mobil ? "HEY! düğmesine dokun." : Girdi.TusAd(Tus.Tokat) + " ya da " + Girdi.TusAd(Tus.Zipla) + " bas."), Ikon.davul, 5, null);
        }
        static void Kapat() { sonra = oto = false; if (!aktif) return; aktif = false; foreach (var q in n) if (q != null) q.Acik = false; mendil.Acik = false; Oyuncu.ozel = null; Oyuncu.hedefYon = null; Kamera.sabit = null; Kamera.Isinla(); Oyuncu.Isinla(CESME_X, CESME_Z - 6.2f, 0); }

        public static void Adim(float dt)
        {
            var d = Kisiler.Al("duran"); if (d != null && !d.gizli) { float u = G.Uzak(d.x, d.z); davul.Acik = u < 90; if (u < 90) { davul.Koy(d.x, d.y, d.z, d.yon); davul.Yaz(dt); if (!aktif && G.mesgul == 0 && G.basladi && (davT -= dt) < 0) { davT = OLCU * (u < 26 ? 1 : 1.2f); if (u < 26 && G.k.saat > 9 && G.k.saat < 22) Ses.Cal("davulYalniz", .35f, d.Yer); } } } if (sonra && G.mesgul == 0) { sonra = false; Basla(); }
            if (!aktif) return; if (Oyuncu.mod != Mod.Yaya) { Isler.Iptal("Halay dağıldı. Mendil yerde kaldı."); return; }
            float e = t; t += dt; sonHey += dt; int o = Mathf.FloorToInt(t / OLCU); float q = t / OLCU - o, vu = t / VUR; if (o != olcu) { if (olcu >= 0 && !basti) Kacir(); basti = false; olcu = o; if (o >= OLCUSAY) { Bitir(d); return; } Ses.Cal("halay" + (o < 0 ? 0 : o % 4)); }
            // HEY: ölçünün dördüncü vuruşu
            float hed = (o + .75f) * OLCU, fark = t - hed; bool bas = Girdi.Bas(Tus.Tokat) | Girdi.Bas(Tus.Zipla); if (oto && fark >= 0 && e < hed) bas = true; if (bas && !basti && o >= 0)
            {
                float f = Mathf.Abs(fark); if (f < .24f) { basti = true; bool tm = f < .1f; if (tm) tam++; else iyi++; seri++; enSeri = Mathf.Max(enSeri, seri); sonHey = 0; Ses.Cal("hey"); Kopru.Titret(25); Konusma.Balon(() => Oyuncu.Yer, tm ? "HEY!" : "hey", .7f, tm); if (seri % 5 == 0) { Ses.Cal("alkis", .7f); Yaris.Konfeti(Oyuncu.Yer); Konusma.Balon(d, G.Sec(GUZEL), 1.6f); } } else if (fark < -.24f && fark > -VUR * 2) { basti = true; Kacir(); }
            }
            aci += dt * (seri > 9 ? .2f : .13f) * (Mathf.Sin(vu * Mathf.PI / 2) > -.2f ? 1 : -.7f); float zip = Mathf.Max(0, 1 - sonHey * 3.2f), diz = Mathf.Pow(Mathf.Max(0, Mathf.Sin(vu * Mathf.PI)), 2) * .09f; int ay = Mathf.FloorToInt(vu) & 1; float tk = Mathf.Max(0, Mathf.Sin((vu - Mathf.Floor(vu)) * Mathf.PI));
            Vector3 Yer(int i) { float a = aci - i * ARA; return new Vector3(CESME_X + Mathf.Sin(a) * HR, 0, CESME_Z + Mathf.Cos(a) * HR); }
            void Oyna(Matrix4x4[] m, int i) { Oyuncu.BukM(m, ay == 0 ? 7 : 9, -.62f * tk); Oyuncu.BukM(m, ay == 0 ? 8 : 10, .5f * tk); }
            for (int i = 0; i < KISI; i++) { var p = Yer(i + 1); float a = aci - (i + 1) * ARA, zz = Zemin(p.x, p.z); s[i].faz = vu * Mathf.PI; s[i].Uygula(Poz.Dans, dt, default); Oyna(s[i].m, i); n[i].Koy(p.x, zz + diz + (seri > 0 ? zip * .22f : 0), p.z, a + Mathf.PI); n[i].Yaz(dt); }
            var b = Yer(0); Oyuncu.x = b.x; Oyuncu.z = b.z; Oyuncu.vx = Oyuncu.vz = 0; Oyuncu.ozel = Poz.Dans; Oyuncu.hedefYon = aci + Mathf.PI; s0 = zip; var el = Oyuncu.n.t.TransformPoint(new Vector3(-.62f, 1.62f, 0)); mendil.t.SetPositionAndRotation(el, Quaternion.Euler(0, G.t * 300, Mathf.Sin(G.t * 9) * 35)); mendil.Yaz(dt);
            float ka = Mathf.PI + Mathf.Sin(t * .11f) * .5f; bool dik = Arayuz.dikey; float ku = dik ? 11.5f : 8.8f; float cy = Zemin(CESME_X, CESME_Z); Kamera.sabit = (new Vector3(CESME_X + Mathf.Sin(ka) * ku, cy + (dik ? 5 : 3.5f), CESME_Z + Mathf.Cos(ka) * ku), new Vector3(CESME_X, cy + 1.2f, CESME_Z), dik ? 62 : 50); Kamera.yaw = ka + Mathf.PI;
            yazi.b = "Halay · " + (OLCUSAY - Mathf.Max(0, o)) + " ölçü"; yazi.a = seri > 1 ? "Üst üste " + seri + " hey" : "Hey deme sırası sende"; Gosterge.gorev = yazi; float dol = Mathf.Clamp01(1 + fark / OLCU / .75f); Gosterge.cubuk = (basti ? "Tamam" : "HEY!", basti ? 0 : fark > .24f ? 0 : dol, Mathf.Abs(fark) < .12f ? Arayuz.KIR : Arayuz.SARI);
        }
        static float s0; public static float Zip => aktif ? s0 : 0;
        static void Kacir() { if (olcu < 1) return; if (seri > 2) { Ses.Cal("kotu", .4f); Konusma.Balon(n[0] == null ? (Func<Vector3>)(() => Oyuncu.Yer) : () => n[0].Yer, G.Sec(KACTI), 1.3f); } seri = 0; }
        static void Bitir(Kisi d)
        {
            int p = tam * 5 + iyi * 3; if (K.gun != G.k.gun) { K.gun = G.k.gun; K.gunluk = 0; } int para = K.gunluk < 2 ? p : p / 5; K.gunluk++; bool rek = enSeri > K.rekor; if (rek) K.rekor = enSeri; Isler.Bitir("halay", para); if (para > 0) G.Para(para, "Halay bahşişi"); G.Itibar(tam + iyi > 14 ? 4 : 1, "Halay başı"); Ses.Cal("alkis"); int ts = tam, tp = tam + iyi; Kapat(); if (d != null) Konusma.Balon(d, tp > 18 ? "Davul patlayacaktı, sen durmadın!" : tp > 9 ? "Eh, düğünde idare eder." : "Sen en iyisi alkış tut.", 3);
            G.Bildir(rek && enSeri > 4 ? "Halay rekoru: " + enSeri : "Halay bitti", tp + " hey, " + ts + " tanesi tam yerinde. " + (para > 0 ? "Alnına " + G.Tl(para) + " yapıştırdılar." : "Alnına bir şey yapışmadı."), Ikon.davul); G.Kaydet();
        }
        static Mesh DavulAg()
        {
            var y = new Yapi { kemik = 0 }; y.At(0, 1.02f, .42f, new Vector3(0, 0, Mathf.PI / 2), () => { y.Silindir(0, -.24f, 0, .36f, .36f, .48f, 16, 0x8a3b22, new Ay { ust = 0xf3ead4 }); y.Silindir(0, -.27f, 0, .375f, .375f, .05f, 16, 0xf2b91f, new Ay { ust = 0xf3ead4 }); y.Silindir(0, .22f, 0, .375f, .375f, .05f, 16, 0xf2b91f, new Ay { ust = 0xf3ead4 }); });
            for (int i = 0; i < 9; i++) { float a = i * Mathf.PI * 2 / 9, b = a + Mathf.PI / 9; y.Boru(-.22f, 1.02f + Mathf.Cos(a) * .37f, .42f + Mathf.Sin(a) * .37f, .22f, 1.02f + Mathf.Cos(b) * .37f, .42f + Mathf.Sin(b) * .37f, .011f, 0xf3ead4, 4); } y.Boru(-.2f, 1.3f, .3f, .12f, 1.5f, .02f, .02f, 0x2f7fae, 5); return y.Ag("Davul", 1);
        }
    }

    /// Düğün konvoyu: süslü gelin arabası ve arkasındaki üç araba kornayla mahalleyi turlar. Önünü kesersen ya da kornayla eşlik edersen zarf düşer.
    public static class Dugun
    {
        const int SAYI = 4; static readonly Araba[] a = new Araba[SAYI]; static Nesne sus; static bool var_, zarf, eslik; static float bek = 170, t, korT, kesT, hx, hz, uzT; static int korna, durak; static readonly (float x, float z)[] hed = new (float, float)[3]; public static bool Var => var_;
        static readonly string[] KES = { "Yol kesen de var ha! Al zarfı, çekil!", "Damat cebini boşalttı, buyur!", "Gelin ağlıyor, al şunu da geçelim!" }, KOR = { "Sağ ol abi! Darısı başına!", "Bas bas, düğün var!", "Eyvallah kardeşim, akşam pilava gel!" };
        public static void Kur() { sus = new Nesne("GelinSusu", SusAg()); sus.Acik = false; Olay.Dinle("oyunBasladi", Sil); Olay.Dinle("korna", Kornala); Test.Ekle("dugun", x => { if (x.Length > 1 && x[1] == "sil") Sil(); else if (x.Length > 1 && x[1] == "kes") { if (var_) Oyuncu.Isinla(a[0].x + Mathf.Sin(a[0].yon) * 9, a[0].z + Mathf.Cos(a[0].yon) * 9, a[0].yon + Mathf.PI); } else { Sil(); Baslat(true); } }); Test.Deger("dugun", () => var_ ? 1 : 0); Test.Deger("dugunv", () => var_ ? a[0].v : -1); Test.Deger("dugunuzak", () => var_ ? G.Uzak(a[0].x, a[0].z) : -1); Test.Deger("dugunzarf", () => zarf ? 1 : 0); }
        static void Sil() { if (var_) foreach (var c in a) c?.Sil(); var_ = false; for (int i = 0; i < SAYI; i++) a[i] = null; if (sus != null) sus.Acik = false; bek = G.Ras(330, 560); }
        static void Baslat(bool test = false)
        {
            if (!Zabita.YerBul(test ? 24 : 55, test ? 45 : 95, out float x, out float z, out float y)) { bek = 6; return; } int[] r = { 0xf6f4ee, 0x7a2f2f, 0x2f3f56, 0xb9c4c9 }; string[] tp = { "sedan", "hb", "sedan", "dolmus" }; for (int i = 0; i < SAYI; i++) a[i] = Trafik.Ozel(tp[i], r[i], x - Mathf.Sin(y) * i * 7.5f, z - Mathf.Cos(y) * i * 7.5f, y);
            var_ = sus.Acik = true; zarf = eslik = false; korna = durak = 0; t = kesT = uzT = 0; var p = Harita.Adresler; hed[0] = (Oyuncu.x, Oyuncu.z); for (int k = 1; k < 3; k++) { var q = p[UnityEngine.Random.Range(0, p.Length)]; hed[k] = (q.x, q.z); } if (Hip(x - Oyuncu.x, z - Oyuncu.z) < 60) G.Bildir("Düğün konvoyu", "Kornalar bizim sokağa geliyor. Önünü kesenin eli boş dönmez.", Ikon.kalp);
        }
        static void Kornala()
        {
            if (!var_ || eslik) return; float u = 99; foreach (var c in a) u = Mathf.Min(u, G.Uzak(c.x, c.z)); if (u > 26) return; var b = a[korna % SAYI]; korna++; Ses.Cal("konvoy", .7f, b.Yer); if (korna < 3) { Konusma.Balon(() => b.Yer + Vector3.up * .4f, G.Sec(KOR), 1.8f); return; } eslik = true; G.Para(25, "Konvoya eşlik bahşişi"); G.Itibar(2, "Konvoya korna çaldın"); Konusma.Balon(() => b.Yer + Vector3.up * .4f, "Bu şoför düğün görmüş! Al bahşişi!", 2.6f); Ses.Cal("iyi");
        }
        public static void Adim(float dt)
        {
            if (!var_) { if (G.test || G.k.saat < 11 || G.k.saat > 21 || G.isAdi != null || G.icerde || Zabita.Yildiz >= 1) return; if ((bek -= dt) <= 0) Baslat(); return; }
            t += dt; var o = a[0]; float ux = Oyuncu.x - o.x, uz = Oyuncu.z - o.z, on = ux * Mathf.Sin(o.yon) + uz * Mathf.Cos(o.yon), yan = Mathf.Abs(ux * Mathf.Cos(o.yon) - uz * Mathf.Sin(o.yon)), u = Hip(ux, uz); bool kes = on > 0 && on < 9.5f && yan < 2.1f && Oyuncu.hiz < 3 && !zarf; if (kes) { kesT += dt; if (kesT > .9f && o.v < .6f) { zarf = true; int p = Mathf.RoundToInt(G.Ras(6, 16)) * 10; G.Para(p, "Konvoy zarfı"); Ses.Cal("iyi"); Konusma.Balon(() => o.Yer + Vector3.up * .4f, G.Sec(KES), 3); Yaris.Konfeti(o.Yer); Olay.Yay("konvoyZarf"); } } else kesT = 0;
            var (tx, tz) = hed[durak]; if (durak < 2 && Hip(o.x - tx, o.z - tz) < (durak == 0 ? 16 : 10)) { durak++; (tx, tz) = hed[durak]; } bool vardi = o.RotaSur(tx, tz, kes || zarf && kesT > 0 ? 0 : 7.5f, dt); for (int i = 1; i < SAYI; i++) { var b = a[i - 1]; var c = a[i]; float ar = Hip(b.x - c.x, b.z - c.z) - (b.o.l + c.o.l) * .5f; c.RotaSur(b.x - Mathf.Sin(b.yon) * 1.5f, b.z - Mathf.Cos(b.yon) * 1.5f, Mathf.Clamp((ar - 1.9f) * 1.6f, 0, 10), dt); }
            sus.t.SetPositionAndRotation(o.n.t.position, o.n.t.rotation); sus.Yaz(dt); if (u < 90 && (korT -= dt) <= 0) { korT = G.Ras(.7f, 1.5f); Ses.Cal("konvoy", .5f, a[UnityEngine.Random.Range(0, SAYI)].Yer); } uzT = u > 100 ? uzT + dt : 0; if (vardi && durak == 2 && u > 45 || uzT > 4 && t > 20 || t > 240 && u > 45) Sil();
        }
        static Mesh SusAg()
        {
            var o = Arac.Olculer["sedan"]; var y = new Yapi { kemik = 0 }; float l = o.l * .5f, h = 1.02f; Rk k = 0xd8325a, b = 0xfff4f4; foreach (int e in new[] { 1, -1 }) y.Boru(e * .06f, h - .28f, l + .02f, e * .56f, h + .06f, l - 1.25f, .028f, k, 5); void Cicek(float x, float yy, float z, float r) { for (int i = 0; i < 6; i++) { float a = i * Mathf.PI / 3; y.Kure(x + Mathf.Cos(a) * r, yy, z + Mathf.Sin(a) * r, r * .8f, r * .5f, r * .8f, i % 2 == 0 ? k : b, new Ay { s = 6, t = 4 }); } y.Kure(x, yy + r * .3f, z, r * .7f, r * .5f, r * .7f, 0xf2d04a, new Ay { s = 6, t = 4 }); }
            Cicek(0, h - .02f, l - .85f, .17f); foreach (int e in new[] { 1, -1 }) { Cicek(e * .5f, h + .02f, l - 1.15f, .1f); } y.Kutu(0, .78f, -l - .03f, 1.15f, .3f, .03f, b); for (int i = 0; i < 4; i++) { float x = -.45f + i * .3f; y.Boru(x, .5f, -l - .02f, x * 1.3f, .1f, -l - .5f - i % 2 * .25f, .008f, 0x8a8f96, 3); y.Silindir(x * 1.3f, .05f, -l - .52f - i % 2 * .25f, .05f, .05f, .12f, 7, 0xb9c4c9); }
            return y.Ag("GelinSusu", 1);
        }
    }
}
