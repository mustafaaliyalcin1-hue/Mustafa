using System.Collections; using UnityEngine; using static Mahalle.Harita;
namespace Mahalle { public static partial class Film {
    static Vector3 OYer() => new Vector3(Oyuncu.x, Oyuncu.y, Oyuncu.z);
    static void Balonlar(bool v) => Arayuz.balonKok.GetComponent<CanvasGroup>().alpha = v ? 1 : 0;
    /// Tanıtım çekiminin ortak hazırlığı: oyuncu serbest, zabıta ve para derdi yok.
    static IEnumerator THazir(float x, float z, float saat) { Sahne(x, z, saat, true); Km("zabitayok"); G.k.para = 5000; yield return B(.4f); }

    // ---- Açılış: kapıda bekleyen Kadir
    static IEnumerator T_giris()
    {
        Sahne(-30, 14, 6.75f); YayaYok(true); yield return B(1); K(new Vector3(-86, 11.5f, 9.5f), new Vector3(-40, 5.2f, 9.2f), 40, new Vector3(-79, 8.2f, 9.5f), null, 4.5f); Ac("t_giris"); Isaret("sokak"); Ses.Cal("horoz", .9f, new Vector3(-70, 4, 9)); yield return B(4); Dur();
        float kx = EV_X - EV_W / 2 + EV_W / 3 * (new Zar(5).N(3) + .5f); Sahne(EV_X, EV_Z + 9, 7.1f); var abi = Al("abi", kx, EV_Z + 1.15f, 0); var kadir = Al("kadir", kx + 1.5f, EV_Z + 1.9f, -PI2); kadir.jest = "bagla"; kadir.bak = () => abi.Yuz; abi.poz = Poz.Kas; yield return B(1);
        Yuz(abi, 14, 2.3f, 1.55f, 1.4f, 32, .05f); kadir.acik = false; Devam(); Isaret("kapi"); Ses.Cal("kapi", .8f); yield return B(1.7f); abi.poz = Poz.Bekle; kadir.acik = true; Ikili(abi, kadir, -1, 3.1f, 1.45f, 34, .2f); Isaret("kadir"); yield return B(.35f); yield return Soz(kadir, "Günaydın.", .3f); abi.Don(kadir); abi.bak = () => kadir.Yuz; yield return B(.3f); Yuz(abi, -12); yield return Soz(abi, "Kadir abi! Ne zamandır buradasın?", .25f);
        Yuz(kadir, 12); yield return Soz(kadir, "Dünden beri.", .4f); Yuz(abi, 12, 1.85f); yield return Soz(abi, "Taksit yarın değil miydi?", .25f, "omuz"); Yuz(kadir, -8, 1.75f); yield return Soz(kadir, "Yarın için geldim. Erken kalktım.", .55f, "evet"); Isaret("bakis"); Yuz(abi, 4, 1.55f, 1.52f, 1.46f, 28, .3f); abi.bak = null; yield return B(1.4f); Kapat();
    }

    // ---- Kavga: çarşının ortasında, oyunun gerçek dövüşü
    static IEnumerator T_kavga()
    {
        yield return THazir(20, 9, 12); YayaYok(false); Km("kavga oto 1 3"); yield return B(1.2f); Balonlar(true); OyunKam(); Ac("t_kavga"); Isaret("kavga"); yield return B(5);
        KamF(u => { var o = OYer(); float a = Oyuncu.yon; var s = new Vector3(Mathf.Cos(a), 0, -Mathf.Sin(a)); return (o + s * 3.1f + Vector3.up * 1.25f + new Vector3(Mathf.Sin(a), 0, Mathf.Cos(a)) * .9f, o + Vector3.up * 1.2f + new Vector3(Mathf.Sin(a), 0, Mathf.Cos(a)) * .7f, 40); }); Isaret("yandan"); yield return B(5); Balonlar(false); Kapat();
    }

    // ---- Motorlar, Tofaş, rampa, yarış
    static IEnumerator T_motor()
    {
        yield return THazir(60, 118, 10); YayaYok(false); Bindir(Arac.CHOPPER, 20, 113.8f, PI2, 14); Sur(17, (90, 113.8f), (160, 113.8f), (240, 113.8f)); Takip(MYer, () => Motor.yon, new Vector3(3.4f, .85f, 2.6f), new Vector3(0, .8f, .2f), 42, 9); yield return B(.8f); Ac("t_motor"); Isaret("chopper"); yield return B(2.4f); Dur();
        Bindir(Arac.YARIS, 0, 8.2f, PI2, 16, 0x2f8f5b); Sur(24, (70, 8.2f), (150, 8.2f), (260, 8.2f)); Takip(MYer, () => Motor.yon, new Vector3(-.7f, 1.0f, -3.4f), new Vector3(0, .95f, 4), 58, 12); yield return B(.6f); Devam(); Isaret("carsi"); yield return B(2.4f); Dur();
        Bindir(Arac.CROSS, 383, 36, PI2, 19); Sur(22, (430, 36), (470, 36), (520, 36)); KamF(u => (new Vector3(433.5f, 1.1f, 32.2f), Vector3.Lerp(new Vector3(424, 2.2f, 36), MYer() + Vector3.up * .6f, .85f), 52)); yield return B(.75f); Devam(); Isaret("rampa"); Time.timeScale = 1; yield return B(1.1f); Time.timeScale = .4f; yield return B(1.0f); Time.timeScale = 1; yield return B(1.0f); Dur();
        Bindir(Arac.TOFAS, 176, 8.2f, PI2, 14, 0xb3261e); Sur(17, (240, 8.2f), (300, 8.2f), (380, 8.2f)); Takip(MYer, () => Motor.yon, new Vector3(-3.6f, .75f, 4.4f), new Vector3(0, .7f, .2f), 42, 9); yield return B(.7f); Devam(); Isaret("tofas"); yield return B(2.4f); Dur(); SurBirak(); if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true); Kapat();
    }

    // ---- Halı saha: gol, sonra sevinç
    static IEnumerator T_mac()
    {
        yield return THazir(-95, 20.4f, 16.5f); Km("mac"); Km("mac oto 1"); yield return B(7); OyunKam(); yield return B(.4f); Ac("t_mac"); Isaret("mac"); yield return B(3.5f); Dur(); KamF(u => (new Vector3(-95 + 25.5f, 1.15f, 38.4f), new Vector3(-95 + 12, 1.1f, 36.4f), 50)); yield return B(.3f); Devam(); Isaret("gol"); yield return B(.5f); Km("mac gol 0"); yield return B(.5f); Time.timeScale = .5f; yield return B(.8f); Time.timeScale = 1; yield return B(3); Kapat();
    }
    static IEnumerator T_halay()
    {
        yield return THazir(34.4f, 28.9f, 15); YayaYok(false); Km("halay"); Km("halay oto"); yield return B(5); KamF(u => { float a = u * .22f - .5f; var o = new Vector3(34.4f, Zemin(34.4f, 30), 32.5f); return (o + new Vector3(Mathf.Sin(a) * 9, 1.6f, -Mathf.Cos(a) * 9), o + Vector3.up * 1.1f, 44); }); Ac("t_halay"); Isaret("halay"); yield return B(4); Dur(); OyunKam(); yield return B(.3f); Devam(); Isaret("halay2"); yield return B(3); Kapat();
    }

    // ---- Ada: vapur, balon, paraşüt, tekne, eşek
    static IEnumerator T_ada()
    {
        yield return THazir(28, 130, 11); Km("vapur oto"); yield return B(13); OyK(new Vector3(9, 4.2f, 12), new Vector3(0, 1.6f, 0), 46); yield return B(.6f); Ac("t_ada"); Isaret("vapur"); yield return B(3); Dur(); Isler.Iptal(null); yield return B(.5f); Bosalt();
        G.k.saat = 17.6f; Km("ucanbalon oto"); yield return B(20); KamF(u => { float a = u * .12f + .6f; var o = OYer(); return (o + new Vector3(Mathf.Sin(a) * 15, 1.5f, Mathf.Cos(a) * 15), o + Vector3.up * 3, 50); }); yield return B(.3f); Devam(); Isaret("balon"); yield return B(3.2f); Dur(); Isler.Iptal(null); yield return B(.5f);
        G.k.saat = 12; Km("parasut oto"); yield return B(10); OyK(new Vector3(-3.4f, 2.6f, -5.5f), new Vector3(0, .6f, 6), 62); yield return B(.4f); Devam(); Isaret("parasut"); yield return B(3.2f); Dur(); Isler.Iptal(null); yield return B(.5f);
        Km("tekne oto"); yield return B(7); OyK(new Vector3(3.6f, 1.5f, 5.2f), new Vector3(0, .7f, 0), 48); yield return B(.4f); Devam(); Isaret("tekne"); yield return B(2.6f); Dur(); Isler.Iptal(null); yield return B(.5f);
        Km("esek oto"); yield return B(6); OyK(new Vector3(2.4f, 1.3f, 3.4f), new Vector3(0, 1.1f, 0), 42); yield return B(.4f); Devam(); Isaret("esek"); yield return B(2.6f); Kapat();
    }

    // ---- Kar: yerde kalan izler, yağmur
    static IEnumerator T_kar()
    {
        yield return THazir(-30, 9, 15.6f); YayaYok(false); HavaKoy(3); yield return B(3); Bindir(Arac.EMEKTAR, -70, 8.2f, PI2, 11); HavaKoy(3); Sur(12, (-10, 8.2f), (60, 7.0f), (120, 8.2f)); KamF(u => (new Vector3(-36 + u * .5f, 4.6f, 3.4f), Vector3.Lerp(new Vector3(-34, .4f, 8), MYer(), .8f), 48)); yield return B(1.4f); Ac("t_kar"); Isaret("kar"); yield return B(3.4f); Takip(MYer, () => Motor.yon, new Vector3(.9f, 2.5f, -5.4f), new Vector3(0, .5f, 4), 52, 8); Isaret("kar2"); yield return B(2.6f); Dur();
        Sahne(28, 44, 22.3f, true); Bindir(Arac.TOFAS, -10, 113.8f, PI2, 12, 0xe9e7df); HavaKoy(2); Sur(14, (60, 113.8f), (130, 113.8f), (200, 113.8f)); Takip(MYer, () => Motor.yon, new Vector3(2.6f, .8f, 4.4f), new Vector3(0, .7f, 0), 44, 8); yield return B(1); Devam(); Isaret("yagmur"); yield return B(3); SurBirak(); Kapat();
    }

    // ---- Arkadaşlar: aynı mahallede altı kişi
    static IEnumerator T_dost()
    {
        yield return THazir(28, 27, 16.8f); YayaYok(true); G.ayar.ad = "Abi"; Km("odagir"); yield return B(.6f); string[] id = { "a", "b", "c", "d", "e" }, ad = { "Ece", "Mert", "Naz", "Umut", "Bora" }; for (int i = 0; i < 5; i++) { Km($"dost ekle {id[i]} {ad[i]} {i}"); float x = (i - 2) * 1.25f + (i >= 2 ? .65f : -.65f) * 0; Km($"dost yer {id[i]} 0 {(i % 2 == 0 ? "-0.5" : "-1.3")} {((i < 2 ? i - 2.6f : i - 1.4f) * 1.15f).ToString("0.00", System.Globalization.CultureInfo.InvariantCulture)} 0 0"); } Oyuncu.yon = 0; yield return B(1.5f); foreach (var q in id) Km($"dost poz {q} {(int)Poz.Dans}"); Km("hareket 0"); yield return B(1); Balonlar(true); OyK(new Vector3(.8f, 1.5f, 6.4f), new Vector3(0, 1.05f, 0), 42); yield return B(.4f); Ac("t_dost"); Isaret("dans"); yield return B(4); Dur(); Balonlar(false);
        // yan yana sürüş
        Bindir(Arac.SKUTER, -40, 113.8f, PI2, 11); Sur(11.5f, (40, 113.8f), (120, 113.8f), (200, 113.8f)); foreach (var q in id) Km($"dost poz {q} -1"); for (int i = 0; i < 5; i++) Km($"dost arac {id[i]} {new[] { 3, 4, 5, 1, 0 }[i]}"); her.Add(dt => { for (int i = 0; i < 5; i++) Km($"dost yer {id[i]} 1 {new[] { 2.6f, -2.8f, 5.4f, -5.8f, -.4f }[i].ToString("0.0", System.Globalization.CultureInfo.InvariantCulture)} {new[] { -1.5f, -1.4f, .2f, .4f, -3.0f }[i].ToString("0.0", System.Globalization.CultureInfo.InvariantCulture)} 0 11.5"); return true; }); yield return B(2.5f); Balonlar(true); Takip(MYer, () => Motor.yon, new Vector3(4.2f, 2.1f, 9.5f), new Vector3(-1, .7f, 0), 46, 7); yield return B(.5f); Devam(); Isaret("surus"); yield return B(3.6f); Balonlar(false); SurBirak(); Kapat();
    }

    /// Bir küçük oyundan kısa parça: komutla başlatır, bek kadar ilerletir, sn kadar çeker. kam yoksa oyunun kendi kamerası.
    static IEnumerator Parca(string ad, string komut, float bek, float sn, System.Action kam = null, float saat = 13) { G.k.saat = saat; G.kilit = false; gizliOyuncu = false; foreach (var q in komut.Split('+')) { Km(q); yield return B(.25f); } if (kam == null) OyunKam(); yield return B(bek); if (kam != null) { kam(); yield return B(.35f); } Devam(); Isaret(ad); yield return B(sn); Dur(); Isler.Iptal(null); yield return B(.5f); }

    // ---- İşler
    static IEnumerator T_is()
    {
        yield return THazir(-10, 9, 10); YayaYok(false); Ac("t_is"); Dur(); OyunKam();
        yield return Parca("cay", "cay baslat+cay oto yuru", 2.2f, 2.6f, () => OyK(new Vector3(1.25f, 1.45f, 2.5f), new Vector3(0, 1.05f, 0), 40, 9), 10);
        yield return Parca("simit", "git 60 6.2 1.57+simit oto", 2.5f, 2.6f, () => OyK(new Vector3(-1.4f, 1.3f, 3.3f), new Vector3(0, 1.35f, 0), 42, 9), 10.5f);
        yield return Parca("boyaci", "boyaci oto", 4, 2.4f); yield return Parca("yikama", "yikama oto", 1.6f, 2.4f, () => OyK(new Vector3(-2.6f, 1.5f, 3.6f), new Vector3(.4f, 1.0f, .8f), 46)); yield return Parca("zeytin", "zeytin oto", 3, 2.4f); yield return Parca("tavuk", "tavuk+tavuk oto", 1.2f, 4, () => OyK(new Vector3(.8f, 1.7f, 4.6f), new Vector3(0, .7f, -.6f), 46, 6)); Kapat();
    }

    // ---- İşten kaytarmak
    static IEnumerator T_bos()
    {
        yield return THazir(250, 270, 13); YayaYok(false); Ac("t_bos"); Dur(); OyunKam();
        yield return Parca("dondurma", "dondurma oto", 3, 2.8f); yield return Parca("bowling", "bowling oto", 4.8f, 3.2f); yield return Parca("basket", "basket oto", 2.6f, 2.6f, () => OyK(new Vector3(-2.2f, 1.2f, 2.6f), new Vector3(.4f, 1.7f, 0), 50)); yield return Parca("ip", "ip oto", 4, 2.6f); yield return Parca("sektir", "sektir oto", 3, 2.4f);
        yield return Parca("balik", "balik+balik oto", 5, 4); yield return Parca("teneke", "teneke oto", 2.4f, 2.6f); yield return Parca("trambolin", "trambolin oto", 4, 2.6f, () => KamF(u => { var o = OYer(); return (new Vector3(o.x + 3.6f, Zemin(o.x, o.z) + 1.0f, o.z + 5.2f), new Vector3(o.x, Mathf.Max(o.y + .6f, Zemin(o.x, o.z) + 1.8f), o.z), 52); }));
        yield return Parca("ucurtma", "ucurtma oto", 7, 2.4f, null, 17.4f); Km("git 326 74 .6"); G.k.saat = 20.6f; yield return B(.6f); K(new Vector3(318, 2.2f + Zemin(318, 70), 70), new Vector3(343, 8.5f, 90), 56, new Vector3(321, 2.4f + Zemin(320, 71), 72), null, 5); gizliOyuncu = true; yield return B(1); Devam(); Isaret("lunapark"); yield return B(3); Kapat();
    }

    // ---- Son: havai fişek altında taksit
    static IEnumerator T_son()
    {
        float mx = Dunya.MANGAL.x, mz = Dunya.MANGAL.y;
        yield return THazir(mx, mz, 21.4f); YayaYok(true); Km("fisek oto"); yield return B(1); gizliOyuncu = true; var abi = Al("abi", mx - .55f, mz + 1.2f, Mathf.PI); var kadir = Al("kadir", mx + .75f, mz + 1.2f, Mathf.PI); kadir.jest = "bagla"; abi.bak = () => new Vector3(mx, 16, mz - 26); kadir.bak = () => new Vector3(mx, 16, mz - 26); yield return B(1.5f);
        K(new Vector3(mx + .3f, 1.05f + abi.y, mz + 5.6f), new Vector3(mx + .1f, 3.6f + abi.y, mz - 6), 52, new Vector3(mx + .2f, 1.05f + abi.y, mz + 5.0f), null, 8); Ac("t_son"); Isaret("fisek"); yield return B(6.5f); K(new Vector3(mx + .1f, abi.y + 1.5f, mz - 1.9f), new Vector3(mx + .1f, abi.y + 1.38f, mz + 1.2f), 40, new Vector3(mx + .1f, abi.y + 1.5f, mz - 1.7f), null, 8); Isaret("ikili"); yield return B(1.2f); yield return Soz(kadir, "Güzel gün geçirdin.", .25f); yield return Soz(abi, "Çok güzeldi abi.", .5f); kadir.bak = () => abi.Yuz; yield return Soz(kadir, "Taksit?", .4f); Isaret("taksit"); abi.bak = () => kadir.Yuz; yield return B(1.4f); Kapat();
    }
} }
