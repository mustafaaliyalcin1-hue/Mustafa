using System.Collections; using UnityEngine; using static Mahalle.Harita;
namespace Mahalle { public static partial class Film {
    // ---- 1. Veterinerin önü · Müdür'ün gelişi ve bölüm adı
    static IEnumerator B2_1()
    {
        Sahne(24, 14, 8.8f); YayaYok(true); var defne = Al("defne", 26.6f, 4.9f, .5f); var abi = Al("abi", 19.6f, 6.0f, PI2); defne.bak = () => new Vector3(33, 1.4f, 12); yield return B(1);
        if (dik) K(new Vector3(22.0f, 1.6f, 10.2f), new Vector3(25.7f, 1.2f, 5.0f), 38, new Vector3(22.3f, 1.55f, 9.9f), null, 5); else K(new Vector3(22.6f, 1.6f, 9.6f), new Vector3(26.0f, 1.25f, 5.0f), 36, new Vector3(23.2f, 1.55f, 9.2f), null, 5); abi.Git(24.4f, 5.9f, 2.4f); Ac("b2_1"); defne.jest = "duduk"; yield return B(.4f); yield return Soz(defne, "Müdür! Müdüüür!", .35f, null, 1.7f);
        abi.Don(defne); defne.jest = ""; defne.Don(abi); Bakis(abi, defne); Ikili(abi, defne, -1, 2.8f, 1.5f, 32, .25f, 14); Kimlik("Defne", "Veteriner"); yield return Soz(abi, "Beni mi çağırdın?", .2f, "omuz"); Yuz(defne, 12); yield return Soz(defne, "Sen müdür müsün?", .25f); Yuz(abi, -14); yield return Soz(abi, "Olabilirdim.", .45f, "bel");
        Omuz(abi, defne, 1); yield return Soz(defne, "Kedim kayıp. Adı Müdür.", .25f); Yuz(abi, 10); yield return Soz(abi, "Kediye niye Müdür dedin?", .2f); Yuz(defne, -14, 1.8f); yield return Soz(defne, "Bütün gün oturuyor,", .1f); yield return Soz(defne, "kimseyi beğenmiyor.", .45f, "kavus"); Dur();
        // Müdür yürüyor
        Bosalt(); Sahne(40, 16, 8.9f); var m = MudurAl(52, 5.2f, -PI2); m.yol = new Vector2(38, 5.2f); m.hiz = 1.05f; yield return B(1.2f); Vector3 MY() => m.k.Yer; KamF(u => (MY() + new Vector3(-1.55f - u * .05f, .3f, .75f), MY() + new Vector3(0, .27f, 0), 32)); dofUz = 1.7f; Devam(); Kart("Müdür Kayıp", "2. Bölüm"); yield return B(1.7f);
        KamF(u => (MY() + new Vector3(-.4f, .42f, 1.5f), MY() + new Vector3(-.05f, .28f, 0), 30)); dofUz = 1.5f; yield return B(1.7f); Kapat();
    }

    // ---- 2. Soruşturma
    static IEnumerator B2_2()
    {
        // berber
        Sahne(-36, 14, 10.4f); YayaYok(true); TrafikYok(true); var fikret = Al("fikret", -38.6f, 4.7f, 0); var abi = Al("abi", -37.4f, 6.1f, -2.4f); Bakis(abi, fikret); yield return B(.8f);
        Omuz(fikret, abi, -1, 32); Ac("b2_2"); yield return Soz(abi, "Müdür'ü gördün mü?", .15f, "omuz"); Yuz(fikret, 14); Kimlik("Usturacı Fikret", "Berber"); yield return Soz(fikret, "Geldi. Koltuğa oturdu.", .2f); yield return Soz(fikret, "Modelleri beğenmedi, gitti.", .35f, "hayir"); Dur(); fikret.acik = false;
        // dönerci
        Sahne(66, 15, 11.6f); var ram = Al("ramazan", 67, 4.7f, 0); abi.Koy(68.3f, 6.1f, -2.4f); Bakis(abi, ram); yield return B(.8f); Yuz(ram, -14); Devam(); Kimlik("Dönerci Ramazan", "Döner Durmaz"); yield return Soz(ram, "On dakika dönere baktı.", .2f, "cene"); yield return Soz(ram, "Utandım, verdim.", .3f, "cok"); Yuz(abi, 12); yield return Soz(abi, "Parasını ödedi mi?", .2f); Yuz(ram, 10, 1.75f); yield return Soz(ram, "İstedim. Bir daha baktı.", .45f, "omuz"); Dur(); ram.acik = false;
        // kuşçu
        Sahne(-50, 8, 13.2f); var dur = Al("dursun", -51, 15.2f, Mathf.PI); abi.Koy(-49.7f, 13.9f, -.75f); Bakis(abi, dur); KusKur(-51.6f, 12.6f, 9); yield return B(.8f); K(new Vector3(-48.6f, 1.5f, 10.2f), new Vector3(-50.6f, 1.05f, 14.4f), 38, new Vector3(-48.8f, 1.45f, 10.5f), null, 5); Devam(); Kimlik("Kuşçu Dursun", "Güvercinci"); yield return Soz(abi, "Buradan kedi geçti mi?", .15f);
        Yuz(dur, 12); dur.jest = "duduk"; yield return Soz(dur, "Şşt! Yavaş söyle, kuşlar duyacak.", .15f); K(new Vector3(-48.0f, 1.2f, 9.6f), new Vector3(-51.0f, 1.6f, 14.2f), 44, new Vector3(-48.0f, 1.2f, 9.6f), new Vector3(-50.6f, 2.6f, 14.0f), 1.6f); yield return B(.25f); kusUc = true; Ses.Cal("kanat", 1); dur.jest = ""; dur.bak = abi.bak = () => new Vector3(-49.5f, 6, 13); yield return B(1.35f); Bakis(abi, dur); Yuz(dur, 6); yield return Soz(dur, "Duydular.", .5f, "cok"); Dur(); dur.acik = false; foreach (var n in kusN) n.Acik = false;
        // zabıta
        Sahne(66, 8, 14.6f); var saban = Al("saban", 68, 15.2f, Mathf.PI); abi.Koy(66.8f, 13.9f, .75f); Bakis(abi, saban); yield return B(.8f); Yuz(saban, 14); Devam(); Kimlik("Zabıta Şaban", "Kanun adamı"); yield return Soz(saban, "Kimlik sordum, esnedi.", .25f, "bel"); Yuz(saban, -8, 1.7f); yield return Soz(saban, "Tutanağa yazdım: şüpheli, uykulu.", .5f, "yaz"); Kapat();
    }

    // ---- 3. Kadir'in önü: toplantı
    static IEnumerator B2_3()
    {
        Sahne(-44, 15, 16.2f); Motor.Getir(-75, 8, 0); YayaYok(true); TrafikYok(true); var kadir = Al("kadir", -46.4f, 5.2f, PI2); var abi = Al("abi", -36.5f, 6.2f, -PI2); var masa = MasaYap(); masa.Koy(-44.9f, Zemin(-44.9f, 5.2f), 5.2f, 0); masa.Yaz(0); float my = Zemin(-44.9f, 5.2f) + .725f; var m = MudurAl(-44.95f, 5.15f, -PI2, true); m.y = my; kadir.jest = "bagla"; kadir.bak = () => m.k.Yer + Vector3.up * .35f; yield return B(1);
        abi.Git(-42.9f, 6.2f, 1.9f); K(new Vector3(-41.2f, 1.7f, 8.9f), new Vector3(-45.2f, 1.05f, 5.4f), 38, new Vector3(-42.0f, 1.55f, 8.5f), null, 5); Ac("b2_3"); yield return B(1.6f); yield return Soz(kadir, "Haklısınız Müdür Bey.", .15f); yield return Soz(kadir, "Tabii Müdür Bey.", .35f);
        abi.Don(kadir); abi.bak = () => kadir.Yuz; Yuz(abi, 8); yield return Soz(abi, "Kadir Abi?", .25f, "omuz"); Yuz(kadir, -12); kadir.bak = () => abi.Yuz; yield return Soz(kadir, "Şşt. Toplantıdayız.", .3f, "bekle"); kadir.jest = "bagla"; Omuz(kadir, abi, -1, 34); yield return Soz(abi, "Konu ne?", .2f);
        Yuz(kadir, 16, 1.8f); yield return Soz(kadir, "Faizler. Müdür Bey yüksek buldu.", .4f, "bagla"); kadir.jest = "bagla"; Yuz(abi, -10, 1.7f, 1.52f, 1.45f, 30, .3f); yield return B(.35f); yield return Soz(abi, "Benimki de insin mi?", .35f, "yalvar"); abi.bak = () => m.k.Yer + Vector3.up * .35f; kadir.bak = () => m.k.Yer + Vector3.up * .35f;
        K(new Vector3(-46.35f, my + .42f, 5.55f), new Vector3(-44.95f, my + .3f, 5.15f), 26, new Vector3(-46.15f, my + .42f, 5.5f), null, 4); dofUz = 1.4f; yield return B(1.5f); Ses.Cal("miyav", 1, m.k.Yer + Vector3.up * .3f); yield return B(1.15f); kadir.bak = () => abi.Yuz; abi.bak = () => kadir.Yuz; Yuz(kadir, 4, 1.7f); yield return B(.3f); yield return Soz(kadir, "İnmesin dedi.", .55f, "omuz");
        kadir.jest = "bagla"; if (dik) K(new Vector3(-40.6f, 1.7f, 9.0f), new Vector3(-45.0f, 1.0f, 5.0f), 42, new Vector3(-40.8f, 1.65f, 8.8f), null, 5); else K(new Vector3(-42.6f, 1.45f, 9.2f), new Vector3(-44.6f, 1.05f, 5.6f), 40, new Vector3(-42.9f, 1.42f, 8.7f), null, 5); abi.jest = "cok"; yield return B(1.5f); Kapat(); masa.Sil();
    }

    // ---- 4. Geri dönüş
    static IEnumerator B2_4()
    {
        Sahne(24, 14, 17.2f); YayaYok(true); TrafikYok(true); var defne = Al("defne", 26.6f, 4.9f, -.3f); var abi = Al("abi", 17.8f, 6.0f, PI2); abi.poz = Poz.Kucak; var m = MudurAl(18, 6, 0); m.tasi = () => { float a = abi.yon; return (abi.Yer + new Vector3(Mathf.Sin(a) * .34f + Mathf.Cos(a) * .1f, .8f, Mathf.Cos(a) * .34f - Mathf.Sin(a) * .1f), a - PI2 * .9f); }; m.k.otur = true; defne.bak = () => abi.Yuz; yield return B(1);
        abi.Git(24.9f, 6.0f, 1.9f); if (dik) K(new Vector3(28.2f, 1.45f, 8.8f), new Vector3(22.3f, 1.1f, 6.4f), 40, new Vector3(27.5f, 1.4f, 8.6f), new Vector3(22.8f, 1.1f, 5.9f), 5); else K(new Vector3(28.2f, 1.45f, 8.8f), new Vector3(23.6f, 1.1f, 5.7f), 40, new Vector3(27.5f, 1.4f, 8.6f), null, 5); Ac("b2_4"); yield return B(3.3f); abi.Don(defne); defne.Don(abi); abi.bak = () => defne.Yuz; defne.bak = () => m.k.Yer + Vector3.up * .3f; Yuz(defne, 14); yield return Soz(defne, "Müdür! Neredeydin sen?", .25f, "yalvar"); Omuz(defne, abi, -1, 32); yield return Soz(abi, "Toplantıdaydı.", .3f); defne.bak = () => abi.Yuz; Yuz(defne, -10, 1.8f); yield return Soz(defne, "Kediye sordum.", .45f, "bel");
        abi.bak = () => m.k.Yer + Vector3.up * .35f; Yuz(abi, 16, 1.95f, 1.62f, 1.3f, 32); yield return B(.7f); Ses.Cal("miyav", 1, m.k.Yer); yield return B(1.1f); defne.bak = () => abi.Yuz; Yuz(defne, 8, 1.8f); yield return Soz(defne, "Toplantıdaymış.", .55f, "omuz");
        abi.bak = () => defne.Yuz; if (dik) K(new Vector3(25.3f, 1.9f, 11.6f), new Vector3(25.35f, .05f, 5.45f), 44, new Vector3(25.25f, 2.1f, 12.2f), null, 6); else K(new Vector3(23.4f, 1.6f, 10.4f), new Vector3(24.1f, 1.1f, 5.4f), 38, new Vector3(22.8f, 1.8f, 11.4f), new Vector3(23.6f, 1.1f, 5.4f), 6); Isaret("son"); yield return B(5.6f); Kapat();
    }
} }
