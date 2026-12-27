using System.Collections; using UnityEngine; using static Mahalle.Harita;
namespace Mahalle { public static partial class Film {
    // ---- 1. Galeri
    static IEnumerator B3_1()
    {
        Sahne(166, 15, 11.2f); YayaYok(true); TrafikYok(true); var tf = TofasAl(167.4f, 7.2f, PI2); var necmi = Al("necmi", 165.6f, 5.1f, .9f); var abi = Al("abi", 169.3f, 5.2f, -PI2); Bakis(abi, necmi); yield return B(1);
        K(new Vector3(162.8f, 1.5f, 11.8f), new Vector3(167.3f, .95f, 6.6f), 40, new Vector3(164.2f, 1.35f, 11.6f), null, 6); Ac("b3_1"); Kimlik("Galerici Necmi", "Oto alım satım"); yield return B(.7f); yield return Soz(necmi, "Bu araba doktordan.", .25f, "gosterSol"); abi.bak = () => tf.Nokta(new Vector3(0, .8f, .5f)); Yuz(abi, 16); yield return Soz(abi, "Az mı kullanmış?", .2f, "cene"); abi.bak = () => necmi.Yuz; Yuz(necmi, -14); yield return Soz(necmi, "Hiç kullanmamış.", .4f, "kavus"); yield return Soz(necmi, "Hep itmiş.", .55f, "omuz");
        K(new Vector3(167.4f, 1.55f, 12.0f), new Vector3(167.4f, 1.0f, 5.6f), 34, null, null, 5); yield return Soz(abi, "Değişen parça var mı?", .2f); Yuz(necmi, 12); yield return Soz(necmi, "Değişen yok. Eksik var.", .35f, "bel"); Yuz(abi, -12, 1.8f); yield return Soz(abi, "Ne eksik?", .25f); Yuz(necmi, -6, 1.75f); yield return Soz(necmi, "Binince görürsün.", .5f, "evet"); Dur();
        // araba tek başına: bölüm adı
        Bosalt(); yield return B(.2f); K(new Vector3(172.3f, .55f, 9.6f), new Vector3(168.2f, .75f, 7.2f), 34, new Vector3(171.6f, .5f, 9.9f), null, 5); Devam(); Kart("Doktordan Temiz", "3. Bölüm"); yield return B(1.0f); tf.titre = 1; Ses.Cal("motorAc", 1); yield return B(2.2f); Kapat();
    }

    // ---- 2. Deneme turu: oyunun gerçek sürüşü, iki kafadar içeride
    static void Bin2(out Akt abi, out Akt necmi) { gizliOyuncu = true; abi = Al("abi", 0, 0); necmi = Al("necmi", 0, 0); foreach (var a in new[] { abi, necmi }) { a.sabitY = true; a.poz = Poz.Direksiyon; } necmi.ay = new PozAyar { q = 1 }; var A = abi; A.tasi = () => { A.ay.don = Motor.don; return (Motor.Nokta(Motor.D.otur), Motor.Don); }; necmi.tasi = () => (Motor.Nokta(Motor.D.yolcu), Motor.Don); }
    static void Kaput(float yan, float fov = 38) { KamF(u => (Motor.Nokta(new Vector3(yan, 1.42f, 2.02f - u * .025f)), Motor.Nokta(new Vector3(yan * .15f, 1.09f, -.15f)), fov)); }
    static IEnumerator B3_2()
    {
        Sahne(170, 9, 11.6f, true); YayaYok(false); Bindir(Arac.TOFAS, 176, 8.2f, PI2, 9); Bin2(out var abi, out var necmi); yield return null; Sur(10, (232, 8.2f), (290, 8.2f), (360, 8.2f)); abi.bak = necmi.bak = () => Motor.Nokta(new Vector3(0, 1.22f, 1.5f)); yield return B(.7f);
        Takip(MYer, () => Motor.yon, new Vector3(3.1f, 1.25f, 4.6f), new Vector3(0, .8f, .3f), 40, 9); Ac("b3_2"); yield return B(1.8f); Kaput(.12f); yield return Soz(abi, "Sağa çekiyor bu.", .2f); yield return Soz(necmi, "Evi o tarafta.", .45f, "gosterYan"); for (int i = 0; i < 3; i++) { Ses.Cal(i == 1 ? "teneke" : "tingir", 1); Motor.vy = 0; Sars(.8f, .25f); yield return B(.24f); } yield return Soz(abi, "Bu ses ne?", .2f); Kaput(-.45f, 34); yield return Soz(necmi, "Teyp bozuk. Kendi söylüyor.", .4f, "omuz"); Dur();
        Bindir(Arac.TOFAS, 262, 8.2f, PI2, 15); gizliOyuncu = true; yield return null; Sur(19, (300, 8.2f), (360, 8.2f), (425, 8.2f)); KamF(u => (new Vector3(300, .7f, 11.6f), MYer() + Vector3.up * .8f, 36)); Devam(); yield return B(2.0f); necmi.ay.korku = true; Kaput(.1f); yield return Soz(abi, "Fren tutmuyor!", .15f); Kaput(-.4f, 34); yield return Soz(necmi, "Kornaya bas! Onlar dursun!", .2f);
        Takip(MYer, () => Motor.yon, new Vector3(-1.4f, 1.6f, -4.6f), new Vector3(0, .9f, 4), 52, 8); for (int i = 0; i < 4; i++) { Ses.Cal("korna", 1); yield return B(i % 2 == 0 ? .28f : .5f); } yield return B(.5f); Kapat(); SurBirak();
    }

    // ---- 3. Zabıta: korna muayenesi
    static IEnumerator B3_3()
    {
        Sahne(66, 6, 12.4f); YayaYok(true); TrafikYok(true); var tf = TofasAl(52, 11.4f, PI2); var saban = Al("saban", 68, 11.6f, -PI2); var abi = Al("abi", 0, 0); var necmi = Al("necmi", 0, 0); foreach (var a in new[] { abi, necmi }) { a.sabitY = true; a.poz = Poz.Direksiyon; } necmi.ay = new PozAyar { q = 1, korku = true }; abi.tasi = () => (tf.Nokta(SURUCU), tf.Don); necmi.tasi = () => (tf.Nokta(YOLCU), tf.Don); abi.bak = necmi.bak = () => saban.Yuz; saban.jest = "duduk"; yield return B(1);
        K(new Vector3(69.4f, 1.2f, 13.9f), new Vector3(66.4f, 1.1f, 11.5f), 40); Ac("b3_3"); Ses.Cal("duduk", 1); tf.hiz = 11; yield return B(.55f); saban.jest = "bekle"; Ses.Cal("duduk", 1); yield return B(.25f); her.Add(dt => { float k = 65.35f - tf.x; tf.hiz = k > 0 ? Mathf.Min(tf.hiz, Mathf.Sqrt(Mathf.Max(0, k) * 2 * 14)) : 0; if (k < .03f) { tf.hiz = 0; return false; } return true; }); yield return B(1.5f); Ses.Cal("fiskiye", .6f); necmi.ay.korku = false; saban.jest = "";
        Yuz(saban, 14, 1.9f); yield return B(.5f); yield return Soz(saban, "Az daha tutanağa ben geçiyordum.", .35f, "yaz"); KamF(u => (tf.Nokta(new Vector3(.4f, 1.42f, 2.05f - u * .025f)), tf.Nokta(new Vector3(.06f, 1.09f, -.15f)), 38)); yield return Soz(abi, "Fren testi yapıyorduk.", .25f); Yuz(saban, -10); yield return Soz(saban, "Sonuç?", .3f, "bel"); KamF(u => (tf.Nokta(new Vector3(-.4f, 1.42f, 2.0f - u * .025f)), tf.Nokta(new Vector3(-.08f, 1.09f, -.15f)), 36)); yield return Soz(necmi, "Korna sağlam.", .45f, "omuz");
        Yuz(saban, 8, 1.8f); yield return Soz(saban, "Bir de ben duyayım.", .3f, "kulak"); saban.jest = "kulak"; K(new Vector3(68.9f, 1.5f, 15.8f), new Vector3(66.5f, 1.0f, 11.5f), 40, new Vector3(68.7f, 1.45f, 15.2f), null, 4); Ses.Cal("konvoy", 1); yield return B(1.0f); Ses.Cal("konvoy", 1); yield return B(1.0f); saban.jest = ""; Yuz(saban, 0, 1.7f, 1.52f, 1.46f, 28, .35f); yield return B(1.0f); Kapat();
    }

    // ---- 4. Halay, sonra itme
    static IEnumerator B3_4()
    {
        Sahne(66, 2, 12.6f); YayaYok(true); TrafikYok(true); var tf = TofasAl(74.5f, 12.6f, PI2); string[] kim = { "saban", "abi", "ramazan", "necmi", "duran", "sevim", "cemal" }; var ek = new Akt[kim.Length]; for (int i = 0; i < kim.Length; i++) { ek[i] = Al(kim[i], 63.6f + i * 1.12f, 8.6f, 0); ek[i].poz = Poz.Dans; ek[i].halay = true; int q = i; } HalayBasla(); her.Add(dt => { if (!halayAcik) return false; float vu = vurus; foreach (var a in ek) { a.x -= dt * .42f * (Mathf.Sin(vu * PI2) > -.2f ? 1 : -.7f); a.zip = Mathf.Pow(Mathf.Max(0, Mathf.Sin(vu * Mathf.PI)), 2) * .09f; } return true; }); yield return B(1.875f * 2 - .02f);
        K(new Vector3(64.0f, 1.3f, 14.9f), new Vector3(66.4f, 1.05f, 8.6f), 46, new Vector3(67.6f, 1.45f, 14.7f), null, 6); Ac("b3_4"); yield return B(1.4f); Ses.Cal("hey", 1); yield return B(1.0f); K(new Vector3(61.0f, 1.5f, 11.6f), new Vector3(64.2f, 1.25f, 8.6f), 34); ek[1].bak = () => ek[0].Yuz; ek[0].bak = () => ek[1].Yuz; yield return Soz(ek[1], "Şaban abi, ceza ne oldu?", .15f); yield return Soz(ek[0], "Halaydan sonra!", .3f); foreach (var a in ek) a.bak = null; K(new Vector3(61.5f, 3.4f, 14.3f), new Vector3(66, .9f, 8.7f), 52, new Vector3(68.5f, 4.0f, 14.3f), null, 5); Ses.Cal("hey", 1); yield return B(1.5f); Ses.Cal("hey", 1); yield return B(1.2f); Dur(); halayAcik = false;
        // akşam: itme
        Bosalt(); foreach (var a in ek) a.halay = false; Sahne(100, 2, 18.1f); tf.Koy(90, 11.8f, PI2); var abi = Al("abi", 87.2f, 11.8f, PI2); var necmi = Al("necmi", 0, 0); necmi.sabitY = true; necmi.poz = Poz.Direksiyon; necmi.tasi = () => (tf.Nokta(SURUCU), tf.Don); abi.jest = "it"; tf.hiz = 1.0f; her.Add(dt => { if (abi.jest != "it") return false; abi.yol = new Vector2(tf.x + 30, 11.8f); abi.yolHiz = 1.0f; abi.x = tf.x - 2.62f; return true; }); yield return B(1);
        KamF(u => (tf.Nokta(new Vector3(-3.4f - u * .1f, 1.5f, 2.7f)), tf.Nokta(new Vector3(0, .85f, -.7f)), 44)); Devam(); Isaret("aksam"); yield return B(1.6f); KamF(u => (abi.Yer + new Vector3(1.75f, 1.66f, -1.8f), abi.Yer + new Vector3(.2f, 1.2f, 0), 38)); abi.bak = () => necmi.Yuz; yield return Soz(abi, "Çalışmıyor bu!", .3f); necmi.bak = () => tf.Nokta(new Vector3(.3f, 1.3f, 2.2f)); KamF(u => (tf.Nokta(new Vector3(-.15f, 1.44f, 1.95f)), tf.Nokta(new Vector3(-.2f, 1.1f, -.2f)), 38)); yield return Soz(necmi, "Bak, aynı doktora benzedin.", .6f);
        var kp = new Vector3(tf.x - 6.5f, 1.5f, 15.4f); KamF(u => (kp + new Vector3(u * .3f, u * .22f, 0), tf.n.t.position + new Vector3(-.7f, .9f, -1.9f), 34)); Isaret("son"); yield return B(6.0f); Kapat();
    }
} }
