using System.Collections; using UnityEngine; using static Mahalle.Harita;
namespace Mahalle { public static partial class Film {
    static Nesne SaksiYap() { var y = new Yapi { kemik = 0 }; y.Silindir(0, .16f, 0, .19f, .24f, .32f, 12, 0xb5532f); y.Silindir(0, .31f, 0, .26f, .26f, .06f, 12, 0xa14626); y.Silindir(0, .33f, 0, .22f, .22f, .02f, 10, 0x3a2a1c); for (int i = 0; i < 7; i++) { float a = i * .9f, r = i == 0 ? 0 : .13f; y.Boru(0, .34f, 0, Mathf.Sin(a) * r, .62f + (i % 3) * .05f, Mathf.Cos(a) * r, .012f, 0x3f7a3a, 4); y.Kure(Mathf.Sin(a) * r, .66f + (i % 3) * .05f, Mathf.Cos(a) * r, .06f, .055f, .06f, i % 2 == 0 ? 0xd8432f : 0xf2b91f, new Ay { s = 7, t = 5, yum = true }); y.Kure(Mathf.Sin(a + .5f) * .15f, .46f, Mathf.Cos(a + .5f) * .15f, .09f, .03f, .06f, 0x4f8a45, new Ay { s = 6, t = 4, yum = true }); } return new Nesne("Saksi", y.Ag("Saksi", .8f)); }
    static Nesne OltaYap() { var y = new Yapi { kemik = 0 }; y.Boru(0, 0, 0, 0, 1.15f, 1.9f, .014f, 0x6a4a2a, 5); y.Boru(0, 1.15f, 1.9f, 0, -2.2f, 3.1f, .004f, 0xe8e8e8, 3); return new Nesne("Olta", y.Ag("Olta", 4)); }

    // ---- 1. Bakkalın önü, sabah · Kadir'in gelişi ve bölüm adı
    static IEnumerator B1_1()
    {
        Sahne(-34, 14, 7.7f); var abi = Al("abi", -31.5f, 5.7f, PI2); var nuri = Al("nuri", -23, 4.6f, 0); nuri.bak = () => abi.Yuz; yield return B(1.2f);
        K(new Vector3(-37, 3.0f, 9.6f), new Vector3(-22, 1.9f, 5.2f), 40, new Vector3(-34.5f, 2.2f, 9.2f), null, 5); abi.Git(-23.3f, 6.0f, 2.5f); Ac("b1_1"); Ses.Cal("horoz"); yield return B(3.9f);
        abi.Don(nuri); Bakis(abi, nuri); Ikili(nuri, abi, 1, 2.8f, 1.5f, 32, .25f, 30); Kimlik("Veresiye Nuri", "Bakkal"); yield return B(.5f);
        yield return Soz(nuri, "Kadir seni soruyordu."); if (dik) YayaYok(true); Omuz(nuri, abi, -1); yield return Soz(abi, "Ne diye soruyordu?", .15f, "omuz"); Yuz(nuri, 14); yield return Soz(nuri, "Adınla.", .55f, "kavus");
        Yuz(abi, -24); yield return Soz(abi, "Eyvah. Bugün ne?", .1f, "alin"); Yuz(nuri, -12, 1.6f); yield return Soz(nuri, "Taksit.", .5f); Yuz(abi, 14, 1.5f, 1.52f, 1.46f, 28, .3f); abi.jest = ""; yield return B(.9f); Dur();
        abi.acik = nuri.acik = false; Sahne(-40, 20, 9.4f); var kadir = Al("kadir", -39, 6.4f, PI2); kadir.jest = "bel"; kadir.Git(-20, 6.4f, 1.55f); yield return B(1.6f);
        Vector3 KY() => kadir.Yer; KamF(u => (KY() + new Vector3(1.75f + u * .1f, .2f, .75f), KY() + new Vector3(.1f, .27f, 0), 34)); Devam(); Kart("Taksit Günü", "1. Bölüm"); Time.timeScale = .5f; yield return B(.95f);
        KamF(u => (KY() + new Vector3(3.0f + u * .1f, 1.15f, -.75f), KY() + new Vector3(0, 1.32f, 0), 30)); dofUz = 3; yield return B(1.1f); Time.timeScale = 1; Kapat();
    }

    // ---- 2. Çay ocağı: saksının arkasında
    static IEnumerator B1_2()
    {
        Sahne(-8, 16, 9.8f); YayaYok(true); TrafikYok(true); var cemal = Al("cemal", -7.9f, 4.7f, 0); var abi = Al("abi", -8.6f, 6.2f, Mathf.PI); var kadir = Al("kadir", 3, 5.4f, -PI2); Bakis(abi, cemal); var saksi = SaksiYap(); saksi.Koy(-11.2f, Zemin(-11.2f, 6.5f), 6.5f, 0); saksi.Yaz(0); yield return B(1);
        Ikili(cemal, abi, 1, 2.8f, 1.5f, 32); Ac("b1_2"); Kimlik("Demli Cemal", "Çaycı"); yield return B(.35f); yield return Soz(abi, "Kadir gelirse ben yokum.", .2f, "yalvar"); Yuz(cemal, 14); yield return Soz(cemal, "Olur. Nerede yoksun?", .25f); Yuz(abi, 20); yield return Soz(abi, "Burada.", .3f, "omuz"); Yuz(cemal, -10); yield return Soz(cemal, "Not aldım.", .3f, "evet");
        // küçücük saksı, koca adam
        abi.bak = null; abi.Koy(-9.6f, 5.75f, -PI2); abi.Git(-11.2f, 5.72f, 2.6f); K(new Vector3(-11.0f, .95f, 10.7f), new Vector3(-10.9f, .74f, 6.2f), 34, new Vector3(-11.0f, .9f, 10.0f), null, 4); yield return B(1.0f); abi.Don(0); abi.poz = Poz.Comel; yield return B(1.35f);
        // Kadir öteki yönden gelir: önde saksı, arkada Kadir
        kadir.Koy(-1.6f, 5.55f, -PI2); kadir.Git(-6.3f, 5.75f, 1.7f); cemal.bak = () => kadir.Yuz; abi.bak = () => kadir.Yuz; K(new Vector3(-13.6f, 1.05f, 7.5f), new Vector3(-9.6f, .98f, 5.75f), 40, new Vector3(-13.45f, 1.0f, 7.4f), null, 5); yield return B(2.7f);
        kadir.Don(cemal); kadir.bak = () => cemal.Yuz; Yuz(kadir, 16); Kimlik("Kumbara Kadir", "Taksitçi"); yield return Soz(kadir, "Bizim oğlan geçti mi buradan?", .2f, "bel"); Yuz(cemal, 12); yield return Soz(cemal, "Geçmedi.", .35f, "hayir"); yield return Soz(cemal, "Saksının arkasında da yok.", .3f, "gosterYanSol");
        abi.bak = () => cemal.Yuz; K(new Vector3(-11.5f, .8f, 9.0f), new Vector3(-11.2f, .88f, 5.9f), 30); yield return B(1.15f);
        kadir.bak = () => abi.Yuz; Yuz(kadir, 34, 1.9f); yield return Soz(kadir, "Saksıyı sordum mu ben?", .3f); Yuz(cemal, 10); yield return Soz(cemal, "Sormadın. Bilgi olsun.", .25f, "omuz");
        kadir.bak = () => cemal.Yuz; Yuz(kadir, 12, 1.9f); yield return Soz(kadir, "Anladım. İki çay ver.", .25f, "bel"); yield return Soz(kadir, "Biri saksıya.", .35f, "gosterYan");
        K(new Vector3(-10.9f, .82f, 8.9f), new Vector3(-11.2f, .9f, 5.9f), 30, new Vector3(-10.95f, .84f, 8.5f), null, 4); yield return B(.7f); yield return Soz(abi, "Benimki açık olsun.", .55f);
        if (dik) K(new Vector3(-14.5f, 1.65f, 8.7f), new Vector3(-8.5f, 1.0f, 5.1f), 42, null, null, 4); else K(new Vector3(-9.0f, 1.5f, 10.7f), new Vector3(-8.9f, 1.05f, 5.5f), 38, null, null, 4); kadir.bak = () => abi.Yuz; cemal.bak = () => abi.Yuz; abi.bak = () => kadir.Yuz; yield return B(1.5f); abi.poz = Poz.Bekle; yield return B(.35f); abi.bak = null; abi.Git(-17, 6.6f, 6.5f); yield return B(.95f); Kapat();
    }

    // ---- 3. Kaçış: oyunun gerçek motoru
    static IEnumerator B1_3()
    {
        Sahne(-2, 9, 10.2f, true); YayaYok(false); Bindir(0, 2, 8.4f, PI2, 0); yield return B(.3f); Sur(17, (60, 8.4f), (118, 8.4f)); surEk = () => { Girdi.teker = Motor.x < 19 && Motor.hiz > 3 && Motor.teker < .5f; };
        KamF(u => (new Vector3(17, .6f, 10.6f), Vector3.Lerp(new Vector3(5, 1.1f, 8.4f), MYer() + Vector3.up * .9f, Mathf.Clamp01(u * 3)), 36)); Ac("b1_3"); Ses.Cal("motorAc"); yield return B(2.7f); Dur();
        Bindir(0, 58, 8.4f, PI2, 14); yield return null; Sur(17, (112, 8.4f), (118, 20), (118, 60)); Takip(MYer, () => Motor.yon, new Vector3(1.1f, 1.2f, -2.9f), new Vector3(0, .98f, 3), 48, 8); Devam(); yield return B(2.9f); Dur();
        Bindir(0, 96, 113.6f, -PI2, 16); yield return null; Sur(19, (30, 113.6f), (4, 113.6f)); KamF(u => (new Vector3(74, 1.0f, 107.5f), MYer() + Vector3.up * .85f, 36)); Devam(); yield return B(2.6f); Kapat(); SurBirak();
    }

    // ---- 4. İskele, akşam
    static IEnumerator B1_4()
    {
        Sahne(24, 118, 17.6f); YayaYok(true); Motor.Getir(25.4f, 121.6f, .2f); Motor.n.Acik = true; float ix = ISKELE_X; var abi = Al("abi", ix, 126, 0); var kadir = Al("kadir", ix + .2f, 139.6f, 0); kadir.jest = "olta"; var olta = OltaYap(); olta.Koy(ix + .42f, kadir.y + 1.05f, 140.0f, 0); olta.Yaz(0); yield return B(1);
        abi.Git(ix - .2f, 137.4f, 3.6f); if (dik) K(new Vector3(ix + 1.7f, kadir.y + 2.1f, 122.9f), new Vector3(ix + .1f, kadir.y + 1.0f, 137), 36, new Vector3(ix + 1.5f, kadir.y + 1.9f, 126.5f), null, 5); else K(new Vector3(ix + 5.8f, kadir.y + 1.9f, 131.5f), new Vector3(ix, kadir.y + 1.1f, 137.5f), 40, new Vector3(ix + 5.2f, kadir.y + 1.7f, 133f), null, 5); Ac("b1_4"); yield return B(3.5f);
        abi.Don(0); Yuz(abi, 24, 2.0f, 1.5f, 1.36f, 32); abi.jest = "egil"; yield return B(.4f); yield return Soz(abi, "Oh be. Burada bulamaz.", .4f);
        K(new Vector3(ix + 1.0f, kadir.y + 1.62f, 136.0f), new Vector3(ix + .12f, kadir.y + 1.36f, 139.6f), 30); dofUz = 3.6f; yield return Soz(kadir, "Balık da öyle demişti.", .25f); abi.jest = ""; olta.Acik = false; kadir.jest = ""; kadir.donus = 3.2f; kadir.Don(abi); Bakis(abi, kadir); yield return B(.9f);
        Yuz(abi, -14, 1.6f, 1.52f, 1.46f, 30, .25f); yield return B(.75f); yield return Soz(abi, "Sen nasıl geldin buraya?", .2f, "omuz"); abi.Don(kadir); Omuz(abi, kadir, 1, 32, .9f); yield return Soz(kadir, "Dolmuşla.", .3f, "kavus"); yield return Soz(kadir, "Parasını da borcuna yazdım.", .35f, "yaz");
        Yuz(abi, 14, 1.7f); yield return Soz(abi, "Kaç lira yazdın?", .2f); Yuz(kadir, -12, 1.8f); yield return Soz(kadir, "Geliş on beş.", .45f); yield return Soz(kadir, "Dönüşte beraberiz.", .5f);
        Ikili(abi, kadir, 1, 3.3f, 1.5f, 34, .25f, -28); yield return Soz(abi, "Bari bir çay içseydik.", .3f, "cok"); yield return Soz(kadir, "İçtik ya. Onu da yazdım.", .7f); if (dik) K(new Vector3(ix + 4.2f, kadir.y + 2.2f, 133.6f), new Vector3(ix, kadir.y - .25f, 138.5f), 40, new Vector3(ix + 5.6f, kadir.y + 3.0f, 130.8f), new Vector3(ix, kadir.y - .5f, 138.5f), 6); else K(new Vector3(ix + 7.5f, kadir.y + 3.1f, 128), new Vector3(ix + 1.5f, kadir.y + 1.0f, 139), 40, new Vector3(ix + 9.5f, kadir.y + 4.2f, 124), null, 6); Isaret("son"); yield return B(5.6f); Kapat(); olta.Sil();
    }
    const float PI2 = Mathf.PI / 2;
} }
