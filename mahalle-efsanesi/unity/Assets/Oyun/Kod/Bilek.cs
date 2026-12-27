using System;
using System.Collections;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    [Serializable] public class KBilek { public int kademe, gun = -1, gunluk, galibiyet; }

    /// Parktaki bilek masası: beş rakip, sırayla. Rakip bastırırken dayan, nefes alırken bas; boşuna basan kolunu yorar. Bahis yok, iddia var.
    public static class Bilek
    {
        struct Rk_ { public string ad, soz, yendi, yenildi; public int odul; public Gorunus g; }
        static readonly Rk_[] RAKIP = {
            new Rk_ { ad = "Çırak Sefa", odul = 30, soz = "Abi ben aslında çay getirmiştim.", yendi = "Tepsi tutan kol bu abi!", yenildi = "Yarın yine çay getireyim mi?", g = new Gorunus { ten = 0xe0a57e, sac = 0x2a1c14, sacTip = "dik", ust = 0x3d8a6a, tip = "kazak", alt = 0x2c3444, kilo = .92f } },
            new Rk_ { ad = "Postacı Rüştü", odul = 50, soz = "Yirmi yıl mektup taşıdım. Hepsi hafifti gerçi.", yendi = "İadeli taahhütlü yenildin!", yenildi = "Adreste bulunamadım yaz.", g = new Gorunus { ten = 0xd3a27d, sac = 0x6a6660, sapka = "kasket", sapkaRenk = 0x22406b, biyik = 1, ust = 0x2f5f9a, tip = "ceket", ic = 0xf0eadc, alt = 0x22406b, burun = 1.2f } },
            new Rk_ { ad = "Hamal Bekir", odul = 80, soz = "Sabah buzdolabı taşıdım. Bu daha kolay.", yendi = "Buzdolabı senden ağırdı.", yenildi = "Belim olsa kazanırdım.", g = new Gorunus { ten = 0xc08a62, sac = 0x1d1410, sakal = 2, biyik = 2, ust = 0x8a5c38, tip = "yelek", ic = 0xc9d2cf, alt = 0x3a4048, kilo = 1.22f, kas = 1.6f } },
            new Rk_ { ad = "Fırıncı Muhsin", odul = 120, soz = "Günde üç yüz hamur açıyorum. Sen üç yüz birsin.", yendi = "Mayan tutmamış!", yenildi = "Hamur gibi oldum.", g = new Gorunus { ten = 0xe9b48e, sac = 0x4a2f1c, biyik = 2, sapka = "sef", ust = 0xf5f3ee, tip = "onluk", ic = 0xd8432f, alt = 0x4a3f35, kilo = 1.36f, kas = 1.5f } },
            new Rk_ { ad = "Pehlivan Cabbar", odul = 250, soz = "Bu masayı ben kurdum. Masa da benden korkuyor.", yendi = "Yaş altmış, bilek yirmi!", yenildi = "Masa kaydı. Ama aferin sana.", g = CABBAR } };
        static Gorunus CABBAR => new Gorunus { ten = 0xc58d62, sac = 0x9a958c, sacTip = "kel", biyik = 3, ust = 0x7a2f2f, tip = "yelek", ic = 0xf0eadc, alt = 0x2a211c, kilo = 1.42f, kas = 1.75f, burun = 1.3f, kizgin = true };
        const float MX = 37.4f, MZ = 39.2f, OTUR = .5f, ARA = .58f; static bool aktif, oto; static int no; static float t, denge, yorgun, uyusT, fazT, sn, otoT, bitT = -1; static bool bastirir, sonra; static Nesne masa, rakip; static readonly Iskelet rs = new Iskelet(); static GorevYazi yazi; static Kisi cabbar; static KBilek K => G.k.bilek; public static bool Aktif => aktif;

        public static void Kur()
        {
            float h = Zemin(MX, MZ); masa = new Nesne("BilekMasasi", MasaAg()); masa.Koy(MX, h, MZ, 0); KutuEkle(MX - 1.15f, MZ - .45f, MX + 1.15f, MZ + .45f, h + .8f); rakip = new Nesne("BilekRakip", Insan.Ag(RAKIP[0].g), rs.m) { Acik = false }; cabbar = Kisiler.Ekle("cabbar", "Pehlivan Cabbar", CABBAR, MX + .2f, MZ + 1.25f, Mathf.PI); cabbar.etiket = () => aktif || G.isAdi != null ? null : "Bilek masası"; cabbar.konus = Konus;
            Kisiler.NoktaEkle(new Nokta { x = MX - 1.4f, z = MZ - .3f, r = 1.5f, yazi = () => aktif || G.isAdi != null || Kavga.aktif || cabbar.gizli ? null : "Bilek güreşi", sahne = () => Kisiler.Sahne(cabbar, Konus()) });
            Olay.Dinle("oyunBasladi", Kapat); Olay.Dinle("isIptalOldu", o => { if (o as string == "bilek") Kapat(); }); Test.Ekle("bilek", a => { if (a.Length > 1 && a[1] == "oto") { oto = true; otoHiz = a.Length > 2 ? Test.F(a[2]) : 7; } else { no = a.Length > 1 ? int.Parse(a[1]) : Sira; Basla(); } }); Test.Deger("bilek", () => aktif ? 1 : 0); Test.Deger("bilekkademe", () => K.kademe); Test.Deger("bilekdenge", () => denge);
        }
        static float otoHiz = 7; static int Sira => Mathf.Min(K.kademe, RAKIP.Length - 1);
        static IEnumerator Konus()
        {
            int s = Sira; bool hep = K.kademe >= RAKIP.Length; yield return Konusma.Konus(cabbar, hep ? "Şampiyon geldi! Kiminle ısınmak istersin? Beni sayma, dirseğim izinde." : K.kademe == 0 ? "Bilek masasına hoş geldin. Beş kişi var, sonuncusu benim. Kaybeden çay ısmarlar, kazanan ikramiye alır." : "Sıradaki " + (s == 4 ? "benim. Kolunu esnet, vedalaş." : RAKIP[s].ad + ". Hazır mısın?"), "Otur bakalım", "Kolum ağrıyor"); if (Konusma.secim == 0) { no = hep ? UnityEngine.Random.Range(1, RAKIP.Length) : s; sonra = true; } else Konusma.Balon(cabbar, "Ağrı bahane, bilek şahane.", 2);
        }
        static void Basla()
        {
            if (!Isler.Baslat("bilek")) return; if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true); Silah.Kaldir(); aktif = true; t = -2.2f; denge = .5f; yorgun = uyusT = 0; bastirir = true; fazT = 1; sn = 40; bitT = -1; var e = rakip.Ag; rakip.Ag = Insan.Ag(RAKIP[no].g); if (e != null) UnityEngine.Object.Destroy(e); rakip.Acik = true; if (no == 4) cabbar.gizli = true; Oyuncu.Isinla(MX - ARA, MZ, Mathf.PI / 2);
            Konusma.Balon(BALON, RAKIP[no].soz, 2.4f); Arayuz.Mesaj(RAKIP[no].ad, "Bastırırken dayan, nefes alırken " + (Girdi.mobil ? "Bas düğmesine" : Girdi.TusAd(Tus.Tokat) + " ya da " + Girdi.TusAd(Tus.Zipla) + " tuşuna") + " peş peşe bas.", Ikon.bilek, 5, null); Ses.Cal("gong", .8f);
        }
        static readonly Func<Vector3> BALON = () => new Vector3(MX + ARA + .1f, Zemin(MX, MZ) - .3f, MZ);
        static void Kapat() { oto = sonra = false; if (cabbar != null) cabbar.gizli = false; if (!aktif) return; aktif = false; rakip.Acik = false; Oyuncu.ozel = null; Oyuncu.hedefYon = null; Kamera.sabit = null; Kamera.Isinla(); if (Oyuncu.mod == Mod.Yaya) Oyuncu.Isinla(MX - 1.6f, MZ - .9f, .6f); }

        public static void Adim(float dt)
        {
            float uz = G.Uzak(MX, MZ); masa.Acik = uz < 80 && !G.icerde; if (masa.Acik) masa.Yaz(dt); if (sonra && G.mesgul == 0) { sonra = false; Basla(); } if (!aktif) return; if (Oyuncu.mod != Mod.Yaya) { Isler.Iptal("Masadan kalktın, çaylar senden."); return; }
            t += dt; bool bas = Girdi.Bas(Tus.Tokat) | Girdi.Bas(Tus.Zipla); if (oto && !bastirir && (otoT -= dt) <= 0) { otoT = 1 / otoHiz; bas = true; } Color32 renk = Arayuz.SARI; string b = "Hazır ol", a = "Eller birleşti"; float titre = 0;
            if (bitT >= 0) { bitT += dt; denge = Mathf.MoveTowards(denge, denge > .5f ? 1 : 0, dt * 2); b = denge > .5f ? "Masaya yapıştı!" : "Kolun masada"; a = null; if (bitT > 1.7f) { Bitir(denge > .5f); return; } }
            else if (t >= 0)
            {
                if (t - dt < 0) { Ses.Cal("duduk"); b = "BAŞLA!"; } sn -= dt; fazT -= dt; uyusT -= dt; yorgun = Mathf.Max(0, yorgun - dt * .5f); if (fazT <= 0) { bastirir = !bastirir; fazT = bastirir ? 1 + no * .08f : (1.55f - no * .09f) * G.Ras(.85f, 1.15f); if (bastirir) { Ses.Cal("ihh", 1, BALON()); Kopru.Titret(20); if (UnityEngine.Random.value < .35f) Konusma.Balon(BALON, G.Sec("Hııığh!", "Hah şöyle!", "Geliyor!"), .9f); } }
                denge -= (bastirir ? .085f + no * .02f : .022f + no * .01f) * dt; if (bas) { Kamera.sars = Mathf.Max(Kamera.sars, .03f); if (uyusT > 0) { } else if (bastirir) { denge += .006f; yorgun += .17f; } else denge += .05f; if (yorgun > 1) { yorgun = 0; uyusT = 1.1f; Ses.Cal("kotu", .4f); Konusma.Balon(() => Oyuncu.Yer - Vector3.up * .4f, "Kolum uyuştu!", 1.1f); } } titre = bastirir ? .05f : .02f;
                b = uyusT > 0 ? "Kolun uyuştu" : bastirir ? "DAYAN" : "BAS! BAS!"; a = RAKIP[no].ad + " · " + Mathf.CeilToInt(Mathf.Max(0, sn)) + " sn"; renk = uyusT > 0 || bastirir ? Arayuz.KIR : Arayuz.YES; if (denge >= 1 || denge <= 0 || sn <= 0) { denge = Mathf.Clamp01(denge); bitT = 0; Ses.Cal("carp"); Kamera.sars = .35f; Kopru.Titret(80); Konusma.Balon(BALON, denge > .5f ? RAKIP[no].yenildi : RAKIP[no].yendi, 2.2f); }
            }
            yazi.b = b; yazi.a = a; Gosterge.gorev = yazi; Gosterge.cubuk = (b, denge, renk); float egri = (denge - .5f) * 2 + Mathf.Sin(G.t * 31) * titre, h = Zemin(MX, MZ);
            Oyuncu.x = MX - ARA; Oyuncu.z = MZ; Oyuncu.vx = Oyuncu.vz = 0; Oyuncu.yon = Mathf.PI / 2; Oyuncu.hedefYon = Mathf.PI / 2; Oyuncu.ozel = Poz.Bilek; Oyuncu.ozelAyar = new PozAyar { q = egri, y = OTUR }; Oyuncu.n.t.SetPositionAndRotation(new Vector3(MX - ARA, h, MZ), Quaternion.Euler(0, 90, 0)); egim = egri; rs.Uygula(Poz.Bilek, dt, new PozAyar { q = -egri, y = OTUR }); Pozla(rs.m, false); rakip.Koy(MX + ARA, h, MZ, -Mathf.PI / 2); rakip.Yaz(dt);
            bool dik = Arayuz.dikey; float sal = Mathf.Sin(t * .5f) * .25f; Kamera.sabit = (new Vector3(MX + sal, h + 1.75f, MZ - (dik ? 4 : 2.75f)), new Vector3(MX, h + (dik ? .8f : .95f), MZ), dik ? 52 : 46); Kamera.yaw = 0;
        }
        static float egim;
        /// Sağ eller masanın ortasında kenetli, dirsekler masada; sol el masa kenarına tutunur. egim: kazandıkça kollar karşıya yatar.
        public static void Pozla(Matrix4x4[] m, bool ben)
        {
            int k = ben ? 1 : -1; const float MASA = .765f, DIR = .17f, KOL = .3f; float a = Mathf.Clamp(egim, -1.04f, 1.04f) * 1.32f, h = Mathf.Sqrt(KOL * KOL - DIR * DIR); var el = new Vector3(-k * Mathf.Sin(a) * h, MASA + .02f + Mathf.Cos(a) * h, ARA - .012f);
            Insan.KolUzat(m, true, new Vector3(.03f, MASA, ARA - DIR), el); Insan.KolUzat(m, false, new Vector3(-.34f, MASA, .3f), new Vector3(-.12f, MASA + .02f, .42f));
        }
        static void Bitir(bool kazandi)
        {
            var r = RAKIP[no]; bool ilk = kazandi && no == K.kademe; if (K.gun != G.k.gun) { K.gun = G.k.gun; K.gunluk = 0; } int p = !kazandi ? 0 : ilk ? r.odul : K.gunluk < 3 ? 15 + no * 5 : 0; if (kazandi) { K.galibiyet++; K.gunluk++; if (ilk) K.kademe++; } Isler.Bitir("bilek", p); if (p > 0) G.Para(p, r.ad + "'" + Kopek.Ek(r.ad) + " yendin"); else if (!kazandi && G.k.para >= 5) G.Para(-5, "Çaylar senden"); if (kazandi) { G.Itibar(ilk ? 3 + no * 2 : 1, "Bilek güreşi"); Ses.Cal("alkis"); Yaris.Konfeti(Oyuncu.Yer); } else Ses.Cal("kotu"); Kapat();
            G.Bildir(ilk && no == 4 ? "Bilek şampiyonu" : kazandi ? r.ad + " devrildi" : r.ad + " kazandı", ilk && no == 4 ? "Cabbar'ı yendin. Masanın bir ayağına adını kazıdılar, yanlış yazdılar." : ilk ? "Sıradaki rakip: " + RAKIP[Mathf.Min(4, no + 1)].ad + "." : kazandi ? "Bileğin yerinde." : "Çaylar senden. Bastırırken basma, kolun uyuşuyor.", Ikon.bilek); G.Kaydet(); Olay.Yay("bilekBitti", kazandi);
        }
        static Mesh MasaAg()
        {
            var y = new Yapi { kemik = 0 }; Rk t = 0x9a6236; y.Kutu(0, .7f, 0, .86f, .07f, .74f, t, new Ay { alt = t * .7f }); y.Silindir(0, .36f, 0, .09f, .07f, .64f, 10, 0x4a4f57); y.Silindir(0, .03f, 0, .3f, .26f, .06f, 14, 0x4a4f57); foreach (int q in new[] { 1, -1 }) { y.Silindir(0, .745f, q * .17f, .1f, .1f, .025f, 12, 0xc8202a); y.Kutu(q * .37f, .745f, 0, .04f, .02f, .6f, 0xf2b91f); y.Silindir(q * .66f, .2f, 0, .17f, .15f, .4f, 12, 0x6b4a30, new Ay { ust = 0xc8202a }); y.Silindir(q * .66f, .41f, 0, .19f, .19f, .05f, 12, 0xc8202a); }
            y.Kutu(0, 1.7f, 1.95f, 2.3f, .5f, .05f, 0x7a2f2f); y.Kutu(0, 1.7f, 1.92f, 2.16f, .38f, .02f, 0xf3ead4); foreach (int q in new[] { 1, -1 }) y.Kutu(q * 1.05f, .85f, 1.98f, .08f, 1.7f, .08f, 0x6b4a30); for (int i = 0; i < 5; i++) { y.Kutu((i - 2) * .4f, 1.66f, 1.9f, .1f, .2f, .02f, 0xd8a079); y.Kure((i - 2) * .4f, 1.79f, 1.9f, .075f, .07f, .02f, 0xd8a079, new Ay { s = 8, t = 6 }); } return y.Ag("BilekMasasi", 1);
        }
    }
}
