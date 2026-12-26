using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Demli Cemal: tepsiyle çay taşıma. Askılı tepsi oyuncunun elinde sarkaç gibi sallanır; yürüyüş yatıştırır, koşu azdırır.
    /// Birim: 1 = dökülme eşiği. sal/salV: hızlanma, fren, dönüş, kaldırım ve zıplamanın salınımı (dünya x,z) · yat/yatV: koşarken yavaşça bir yana kaçan denge (oyuncunun sağı +), Q/R ile toparlanır.
    public static class IsCay
    {
        public const float YURU = 2.7f, KOS = 4.7f;      // tepsiyle yürüme ve koşma hızı (Oyuncu kullanır)
        const int KAPI = 3, UCRET = 27, SOGUK = 13, IKRAMIYE = 40, TESELLI = 15, BAHSIS = 19;
        const float SURE = 130, SAP = .375f, ACI = .6f, W2 = 27;   // SAP: tepsiden tutulan halkaya · ACI: eşikteki yatma (rad) · W2: sarkaç (yerçekimi/boy)
        const float CAY_X = -7.9f, CAY_Z = 6;

        // ---- Kapılar. g boşsa adı olan mahalleli (Kisiler), doluysa bu işe özel müşteri.
        sealed class Kapi
        {
            public string id, ad; public float x, z, yon; public Func<Gorunus> g; public bool otur; public string[] laf;
            public Kisi kisi; public Nesne n; public Iskelet s; public float y, bak, t, on, oz, par; public int aldi; public bool salla; public Poz eski; public readonly Vector3[] el = new Vector3[2]; public readonly float[] yudum = new float[2];   // t: teslimden beri (−1 bekliyor) · on,oz: oyuncunun duracağı yer · par: yürüyerek varış süresi
            public Vector3 Yer => kisi != null ? kisi.Yer : new Vector3(x, y, z);
        }
        static Kapi K(string id, params string[] laf) => new Kapi { id = id, laf = laf };
        static Kapi M(string id, string ad, float x, float z, float yon, bool otur, Func<Gorunus> g, params string[] laf) => new Kapi { id = id, ad = ad, x = x, z = z, yon = yon, otur = otur, g = g, laf = laf };
        static readonly Kapi[] KAPILAR = {
            K("kadir", "Çayı deftere yazma. Ben yazarım, ben her şeyi yazarım.", "Kumbaraya atar gibi bırak, şıngırdasın."),
            K("fikret", "Çabuk ver, müşterinin yüzünün yarısı bitti.", "Çaylar geldi, usturayı bırakıyorum. Kıpırdama amca."),
            K("nuri", "Veresiye çay oluyor mu? Oluyorsa bana öğretme.", "Sayıyorum: bir, iki. Tamam, dükkânda eksik yok."),
            K("sevim", "Kafemde çay var ama Cemal'inki dedikodusuyla geliyor.", "Çaydan fal olmaz ama ver, yine de bakarım."),
            K("defne", "Biri bana, biri Müdür'e. Şaka, Müdür süt içiyor.", "Kendini yakmadın değil mi? Ben kedi bakıyorum, abi değil."),
            K("selami", "Bu bardak antika mı? İkisini alana ne yaparsın?", "Tepsiyi de bırak, vitrine koyarım. Az kullanılmış derim."),
            K("ramazan", "Döner döndü, çay döndü, bir sen dönmedin.", "Ver ver. Ocak başında adam buharlaşıyor."),
            K("naim", "Şunun rengine bak, karpuz gibi! Kesmeden belli.", "Seçme çay mı bu? Bende de seçme yok, hepsi seçme."),
            K("dursun", "Yavaş gel, kuşlar ürküyor. Ben de ürküyorum.", "Güvercinle yollatacaktım, sen daha hızlısın."),
            K("hayri", "Direksiyon başında çay içilmez. Motorda direksiyon yok, ver.", "Durakta çay bitince telefon da çalmaz. Bak, çalar şimdi."),
            K("saban", "Bu tepsinin ruhsatı var mı? Tamam tamam, bırak.", "Kaldırıma döktüysen söyle. Tutanağı ben yazarım, sen imzalarsın."),
            M("terzi", "Terzi Makbule", -36, 15.6f, Mathf.PI, false, () => new Gorunus { ten = 0xe9b48e, sac = 0x8b8580, sacTip = "topuz", ruj = 0xb0434d, gozluk = 0xcfe3ea, ust = 0x6f3b72, elbise = true, kilo = 1.2f, burun = .9f }, "İki elim de iğneli, şuraya bırak. Orası pantolon, öbür yana.", "Paçan çay olmuş. Getir, kısaltırız, leke gider."),
            M("eczane", "Eczacı Sedat", -23, 15.6f, Mathf.PI, false, () => new Gorunus { ten = 0xe0a984, sac = 0x8b8580, sacTip = "kel", gozluk = 0xcfe3ea, biyik = 1, ust = 0xf2f4f3, tip = "ceket", ic = 0x9fc7c0, alt = 0x39424e }, "Günde üç bardak, tok karnına. Reçeteyi kendime yazdım.", "Nöbetçiyim. Uyandırdığın iyi oldu."),
            M("kirtasiye", "Kırtasiyeci Leman", -10.4f, 15.6f, Mathf.PI, false, () => new Gorunus { ten = 0xf0c29f, sac = 0x4a2f1c, sacTip = "at", ruj = 0xb0434d, ust = 0x1e6fa8, tip = "yelek", ic = 0xfff3d6, alt = 0x5b4a3a, burun = .85f }, "Fotokopisini çeksem ikinci bardağa gerek kalmazdı.", "Defterlere damlatma. Çayı silen silgi daha çıkmadı."),
            M("firin", "Fırıncı Hamdi", 83.4f, 4.35f, 0, false, () => Insan.Kisi["hamdi"], "Ekmek sıcak, çay sıcak, ben sıcak. Pencereyi aç.", "Yanına simit vereyim mi? Vermem, sayılı."),
            M("emlak", "Emlakçı Çetin", 104, 4.35f, 0, false, () => new Gorunus { ten = 0xd99c73, sac = 0x1d1410, sacTip = "dik", ust = 0x23416b, tip = "ceket", kravat = 0xffd34d, alt = 0x23416b, kilo = 1.15f }, "Deniz gören bardak bu. Aidatı da yok.", "Bu çaya bakan çok, acele karar vereyim."),
            M("ihsan", "İhsan Amca", 18, 30, .6f, true, () => new Gorunus { ten = 0xc98a60, sac = 0xa8a29a, biyik = 2, sapka = "kasket", ust = 0x4f4a44, tip = "yelek", ic = 0xd9d2c4, alt = 0x3a3530, kilo = 1.1f }, "Otuz yıldır bu banktayım. Kalkarsam yerimi kaparlar.", "Doktor şekeri yasakladı. Sen görmedin, ben yemedim."),
            M("munevver", "Münevver Teyze", 38, 30, -.6f, true, () => new Gorunus { ten = 0xe9b48e, sapka = "esarp", sapkaRenk = 0x3f7f8c, ruj = 0xb0434d, ust = 0x7a4f8f, elbise = true, kilo = 1.3f, burun = .9f }, "Bir ilmek daha, evladım... Hah, kaçtı ilmek. Ver çayı.", "Sana da yelek öreyim mi? Cemal'inki de benden."),
            M("kazim", "Damacı Kazım", 28, 50.5f, Mathf.PI, true, () => new Gorunus { ten = 0xd99c73, sac = 0xc9c4bd, sacTip = "kel", sakal = 1, ust = 0x5a6a5a, tip = "yelek", alt = 0x3a3530 }, "Dur, hamlemi düşünüyorum. Geçen salıdan beri.", "Rakibim kalktı gitti. Onun çayını da ben içerim."),
            M("orhan", "Kaleci Orhan", -95, 16.4f, Mathf.PI, false, () => new Gorunus { ten = 0xcf9468, sac = 0x1d1410, sacTip = "kivircik", ust = 0xe0a11b, serit = 0x222831, alt = 0x222831, kilo = 1.25f }, "Devre arasına yetişti! 14-2 öndeyiz. Yani öndeler.", "Eldivenle bardak tutulmuyor. Zaten topu da tutamıyorum.") };
        static readonly string[] L_SOGUK = { "Bu ne, çay mı, hatıra mı?", "Soğumuş bu. İki buz at, limonata derim.", "Sıcaktı diyorsun yani. Bir zamanlar.", "Yarım sıcaklık, yarım ücret. Adalet." }, L_EKSIK = { "Bir bardak mı? İki kaşık ver bari.", "Öbür bardak nerede? Kaldırım mı içti?", "Eksik ama sağ gelmiş, ona da şükür." }, L_TABAK = { "Yarısı tabakta ama olsun, tabaktan da içilir.", "Bu bardak yarı dolu mu, yarı boş mu? Cemal'e sor.", "Çayın yolculuğu zor geçmiş belli." }, L_HIZLI = { "Dumanı üstünde! Uçarak mı geldin?", "Daha telefonu kapatmadım, çay geldi.", "Bu ne hız? Al şu bahşişi, bir nefes al." };
        static readonly string[,] L_SEKER = { { "Şekeri nerede bunun?", "Cebimde abi. Biraz ufalandı." }, { "Kaç şeker attın?", "Atmadım, yolda düşürdüm." }, { "Ben şekersiz demiştim.", "Şekersiz zaten, şeker yanında duruyor." }, { "Karıştırdın mı bunu?", "Yol karıştırdı." }, { "Bu tavşan kanı mı?", "Cemal Abi'ye göre mecazen." }, { "Açık mı, demli mi?", "Kapalı getirdim, dökülmesin diye." } };
        static readonly string[] L_DOKTU = { "Eyvah!", "Sıcak sıcak sıcak!", "Gitti bardak!", "Cemal görmedi, değil mi?", "O zaten çatlaktı.", "Kaldırım da çay içsin." }, L_GECEN = { "Koşma evladım, çay o!", "Bize yok mu?", "Bu çocuk ya çaycı ya hırsız.", "Şekeri düşürdün! Şaka şaka.", "Dökersen basma, kayarsın.", "Yavaş! Çayın demi kaçıyor." }, L_CARPTI = { "Önüne bak, üstüm başım çay!", "Az kalsın demleniyordum.", "Çarptın, bari bir bardak ver." };

        // ---- Durum
        static bool aktif, veda, bekliyor, tBirak, eskiHavada, soguduMu, secili; static readonly Kapi[] sec = new Kapi[KAPI]; static int kapi, kalan, teslim, kirik, ucret, bahsis, sonuc; static float sure, bacak, bitT, vedaT, buyuk, inis;
        static float hvx, hvz, hiz, ox, oy, oz, yat, yatV, zt, f1, f2, bek, damT, cinT, cevT, korkuT, lafT, buharT, dokulen, gost, tyon, cevapT, dikey; static string cevap, son; static Vector2 sal, salV, T, sag, ile; static Vector2? zorla;
        static Nesne tepsi; static Mesh ag; static Vector3 el, tYer, tHiz; static Vector3 EL3 = new Vector3(.45f, 1.36f, .25f), EL1 = new Vector3(.27f, 1.60f, .47f);   // elin yeri: üçüncü / birinci şahıs
        static readonly int[] hal = new int[6], kim = new int[6]; static readonly Vector2[] YUVA = new Vector2[6], kay = new Vector2[6], kayV = new Vector2[6]; static readonly Vector3[] bYer = new Vector3[6], bHiz = new Vector3[6], bDonH = new Vector3[6]; static readonly Quaternion[] bDon = new Quaternion[6]; static readonly float[] bT = new float[6]; static Vector2 calk, calkV; static float kalk;   // hal: 0 tepside, 1 müşteriye geçiyor, 2 müşteride, 3 düşüyor, 4 yok
        static readonly int[] once = { -1, -1, -1 }; static GorevYazi yazi; static int yzSn = -9, yzK = -9;
        static readonly Color32 CAM = Arayuz.H(0xe9f1f2), CAYR = Arayuz.H(0xb4440f), LEKE = Arayuz.H(0x6b3414), BUHAR = Arayuz.H(0xffffff);
        static string Soz(string[] l) { string q = l[UnityEngine.Random.Range(0, l.Length)]; if (q == son) q = l[(Array.IndexOf(l, q) + 1) % l.Length]; return son = q; }

        public static void Kur()
        {
            for (int i = 0; i < 6; i++) YUVA[i] = new Vector2(Mathf.Sin(i * 1.0472f), Mathf.Cos(i * 1.0472f)) * .125f; for (int i = 0; i < 4; i++) EKLEM[i] = Eklem(i == 0 ? Insan.KOLL : i == 1 ? Insan.ONL : i == 2 ? Insan.KOLR : Insan.ONR);
            var c = Kisiler.Al("cemal"); c.konus = Cemal; c.etiket = () => aktif ? "Tepsiyi geri ver" : "Demli Cemal'le konuş";
            Olay.Dinle("oyunBasladi", () => { aktif = bekliyor = false; sonuc = 0; Temizle(); }); Olay.Dinle("isIptalOldu", o => { if ((string)o == "cay" && aktif) IptalOldu(); });
            Olay.Dinle("bindi", () => { if (!aktif) return; Birak(1.4f); Isler.Iptal("Tepsiyle motora binilmez. Cemal görse kalbine iner."); }); Olay.Dinle("dustu", () => { if (aktif && !tBirak) { Birak(2.6f); bitT = 2.6f; Hedef.Sil(); } });
            Olay.Dinle("bayildi", () => { if (aktif) { Birak(1); Isler.Iptal("Tepsiyle birlikte yere serildin. Çaylar seni ayıltmaya yetmedi."); } }); Olay.Dinle("uyudu", () => { if (aktif) Isler.Iptal("Uyuyakaldın. Çaylar buz, Cemal buz gibi."); });
            Telefon.isler.Add(() => aktif ? new Satir { ikon = Ikon.cay, ad = "Çay taşıma", alt = $"Tepsi elinde: {Mathf.Min(kapi + 1, KAPI)}. kapı, {kalan} bardak", dugme = "Bırak", fn = () => { Isler.Iptal("Tepsiyi yarı yolda bıraktın. Cemal deftere değil, gönlüne yazdı."); Telefon.Kapat(); } }
                : new Satir { ikon = Ikon.cay, ad = "Çay taşıma", alt = "Demli Cemal · 6 bardak, 3 kapı. " + (G.Soguk("cay") > 0 ? "Yeni dem: " + Kalan() + "." : "Tepsi hazır."), dugme = "Yol tarifi", fn = () => { Rehber.Git("cay"); Telefon.Kapat(); } });
            TestKur();
        }
        static string Kalan() { float s = G.Soguk("cay"); return s < .5f ? "birazdan" : Mathf.CeilToInt(s) + " saat sonra"; }

        // ---- Cemal
        static readonly string[][] SOHBET = {
            new[] { "Açık çay içen adam cümlesini de yarım bırakır.", "Demli içen kavga etmez. Ağzı zaten acıdır, acısı yeter." }, new[] { "İnsan dediğin demlik gibidir: altta su kaynar, üstte yüz gülümser.", "Sen üst demliğe aldanma. Kadir'in altı hep yanar." },
            new[] { "Üç şeker atan üzgündür, beş şeker atan borçludur.", "Kadir'in müşterileri bende şekerlik bırakmadı." }, new[] { "Çay on beş dakikada demlenir, adam otuz yılda.", "Arada ocağı kısanlar oluyor. Onlara 'daha genç' diyoruz." },
            new[] { "Sen motorla gidiyorsun, ben demle gidiyorum.", "Sonunda ikimiz de bu masadayız. Kim kazandı?" }, new[] { "Bardağın beli niye ince, bilir misin? Tutacak yeri olsun diye.", "İnsanın da tutulacak bir yeri olmalı. Seninki cüzdan değil, belli." },
            new[] { "Kaşığı bardağın üstüne koyarsan 'yeter' demektir. Hayatta da koymasını bileceksin.", "Ben bir kere koydum. Hanım yine doldurdu." }, new[] { "Tavşan kanı çayı herkes ister, tavşana soran yok.", "(Uzun uzun demliğe baktı.) Tavşan falan yok, o bir renk. Korkma." },
            new[] { "İlk bardak susuzluk, ikincisi sohbet, üçüncüsü inattır.", "Dördüncüyü içen eve gitmek istemiyordur. Sormam, yanına su koyarım." }, new[] { "Soğuyan çay ısıtılmaz, yenisi konur. Küslük de böyledir.", "Selami'yle altı ay küstük, sonra yeni demlik aldım. Ondan aldım." },
            new[] { "Demliğin kapağını ikide bir açmayacaksın. Evladın da öyle.", "Ama altı yanıyorsa açılır. Yangın sigortam yok." }, new[] { "Poşet çay içeni yargılamam.", "(Uzun bir sessizlik oldu.)", "Yargıladım." } }; static int sohbet = -2;
        static string Selam()
        {
            if (sonuc != 0) { int s = sonuc; sonuc = 0; return s == 2 ? "Altıda altı yapan geldi. Masalar ayağa kalkmıyor ama içlerinden kalkıyorlar." : s == 1 ? "Kaldırım yine çay istedi, vermedim. Seni sordu." : "Bardaklar eksik döndü ama sen tam döndün. O da kâr."; }
            if (Motor.Cekik) return "Motorunu götürmüşler. Otur, taban dediğin de dinlenmek ister."; if (G.k.saat >= 21 || G.k.saat < 5) return "Bu saatte çay içen ya âşıktır ya borçlu. Sende ikisinin de rengi var.";
            return Soz(new[] { "Dem yeni, laf eski. Buyur.", "Yüzün açık çay gibi. Uyumadın mı sen?", "Tepsi askıda, çay demde. Bacaklar sağlam mı?", "Gel. Ocak yanıyor, dünya da yanıyor, ama bizde çay var." });
        }
        static IEnumerator Cemal()
        {
            var C = Kisiler.Al("cemal"); if (aktif) { yield return Konusma.Konus(C, "Ne oldu, yol mu uzadı, kol mu kısaldı?", "Tepsiyi geri ver", "Yok, yola devam."); if (Konusma.secim == 0) Isler.Iptal("Tepsiyi geri verdin. Cemal çayları kendine doldurdu, hepsini."); yield break; }
            var m = G.Isaret("cay-tanis") ? new[] { Selam() } : new[] { "Hoş geldin. Adım Cemal, işim dem: altı bardak, üç kapı, iki dakika.", "Dökmeden götür, bardağına 27 lira vereyim. Dökersen ikimiz de yanarız." }; G.IsaretKoy("cay-tanis");
            while (true)
            {
                bool so = G.Soguk("cay") > 0, ism = G.isAdi != null; yield return Konusma.Konus(C, m, new Secenek("Tepsiyi ver", so ? Kalan() : ism ? "elinde iş var" : "6 bardak, 3 kapı", so || ism), "Bir çay içeyim", "Muhabbet edelim", "Hayırlı işler."); int c = Konusma.secim;
                if (c == 0) { if (G.k.is_.cay < 2) yield return Konusma.Konus(C, new[] { "Yürürsen tepsi uslu durur, koşarsan savrulur. Ani durma, ani dönme.", Girdi.mobil ? "Savrulunca Dengele düğmesiyle karşı yana it. Hadi, çay beklemez." : "Sağa savrulursa Q, sola savrulursa R. Hadi, çay beklemez." }); else yield return Konusma.Konus(C, Soz(new[] { "Al bakalım. Kaldırım çay istemez, unutma.", "Altı girdi, altı çıksın.", "Tepsi sende, dua bende." })); bekliyor = true; yield break; }
                if (c == 1) { yield return Yasam.Alisveris("cay"); yield break; }
                if (c != 2) yield break; if (sohbet == -2) { sohbet = UnityEngine.Random.Range(0, SOHBET.Length); if (!G.Isaret("cay-okudu")) { G.IsaretKoy("cay-okudu"); yield return Oku(C); m = new[] { "Başka bir arzun?" }; continue; } }
                sohbet = (sohbet + 1) % SOHBET.Length; yield return Konusma.Konus(C, SOHBET[sohbet]); m = new[] { "Başka bir arzun?" };
            }
        }
        static IEnumerator Oku(Kisi C)
        {
            yield return Konusma.Konus(C, "Çayını nasıl içersin? Söyle, seni okuyayım.", "Demli, şekersiz", "Açık, üç şeker", "Soğuk içerim");
            yield return Konusma.Konus(C, Konusma.secim == 0 ? new[] { "Acıya alışıksın. Ya çok gördün ya Kadir'e borçlandın.", "İkisi aynı kapıya çıkar. O kapı da kırk adım ötede." } : Konusma.secim == 1 ? new[] { "Sen hayattan sürpriz değil, meyve suyu istiyorsun.", "Kızmadım. Ama bunu başka yerde söyleme." } : new[] { "(Cemal bezini omzundan indirdi.)", "Evladım, kim üzdü seni?" });
        }

        // ---- İşin akışı
        static bool Uygun(Kapi k) { if (k.g == null) { var q = Kisiler.Al(k.id); if (q == null || q.gizli || q.sahipli) return false; k.kisi = q; k.ad = q.ad; k.x = q.x; k.z = q.z; k.yon = q.yon; return true; } if (k.otur) foreach (var y in Yayalar.hepsi) if (Hip(y.x - k.x, y.z - k.z) < 1.2f) return false; return true; }
        static void KapiSec()
        {
            float iyi = secili && Uygun(KAPILAR[once[0]]) && Uygun(KAPILAR[once[1]]) && Uygun(KAPILAR[once[2]]) ? -1 : 1e9f; int a = 0, b = 1, c = 2, N = KAPILAR.Length; if (iyi < 0) { a = once[0]; b = once[1]; c = once[2]; } secili = false;
            for (int d = 0; d < 400 && iyi > 0; d++)
            {
                int i = UnityEngine.Random.Range(0, N), j = UnityEngine.Random.Range(0, N), k = UnityEngine.Random.Range(0, N); if (i == j || j == k || i == k || !Uygun(KAPILAR[i]) || !Uygun(KAPILAR[j]) || !Uygun(KAPILAR[k])) continue; Kapi p = KAPILAR[i], q = KAPILAR[j], r = KAPILAR[k];
                float u1 = Hip(p.x - CAY_X, p.z - CAY_Z), u2 = Hip(q.x - p.x, q.z - p.z), u3 = Hip(r.x - q.x, r.z - q.z), t = u1 + u2 + u3, ceza = Mathf.Max(0, 155 - t) + Mathf.Max(0, t - 250) + (Mathf.Min(u1, Mathf.Min(u2, u3)) < 22 ? 40 : 0); foreach (int o in once) if (o == i || o == j || o == k) ceza += 12; if (ceza < iyi) { iyi = ceza; a = i; b = j; c = k; }
            }
            once[0] = a; once[1] = b; once[2] = c; float x = CAY_X, z = CAY_Z;
            for (int i = 0; i < KAPI; i++)
            {
                var k = sec[i] = KAPILAR[once[i]]; k.t = -1; k.aldi = 0; k.salla = false; k.bak = k.yon; float ux = 1.45f; if (k.g != null) { k.y = Zemin(k.x, k.z); if (!k.otur) { Carp(ref k.x, ref k.z, .34f, k.y + .3f); k.y = Zemin(k.x, k.z); } k.s = new Iskelet(); k.n = new Nesne(k.ad, Insan.Ag(k.g()), k.s.m); }
                k.on = k.x + Mathf.Sin(k.yon) * ux; k.oz = k.z + Mathf.Cos(k.yon) * ux; k.par = Hip(k.on - x, k.oz - z) / YURU + 5; x = k.on; z = k.oz;
            }
        }
        static void Basla()
        {
            if (!Isler.Baslat("cay")) { Arayuz.KisaMesaj("Önce elindeki işi bitir."); return; }
            Temizle(); KapiSec(); if (ag == null) ag = TepsiAg(); tepsi = new Nesne("Tepsi", ag); aktif = true; kapi = teslim = kirik = ucret = bahsis = 0; kalan = 6; sure = SURE; bacak = bitT = 0; buyuk = 1; soguduMu = false;
            for (int i = 0; i < 6; i++) { hal[i] = 0; kay[i] = kayV[i] = default; } sal = salV = T = calk = calkV = default; yat = yatV = hvx = hvz = dokulen = kalk = inis = 0; bek = 1.5f; gost = 1; f1 = G.Ras(0, 6); f2 = G.Ras(0, 6); ox = Oyuncu.x; oy = Oyuncu.y; oz = Oyuncu.z; tyon = Oyuncu.yon; el = EL3; korkuT = 2; lafT = 3; zorla = null; yzK = -9;
            G.Sogut("cay", 2.5f); Ses.Cal("cam", .4f); Ses.Cal("sec"); Hedefle();
        }
        static void Hedefle() { var k = sec[kapi]; bacak = 0; Hedef.Koy(k.on, k.oz, k.ad); }
        static void Teslim(Kapi k)
        {
            int n = Mathf.Min(2, Mathf.CeilToInt(kalan / (float)(KAPI - kapi))), v = 0; bool so = soguduMu; for (int i = 0; i < 6 && v < n; i++) if (hal[i] == 0) { hal[i] = 1; kim[i] = kapi * 2 + v; bT[i] = -v * .75f; v++; }
            kalan -= n; teslim += n; k.aldi = n; k.t = 0; int p = n * (so ? SOGUK : UCRET), b = so ? 0 : Mathf.RoundToInt(BAHSIS * Mathf.Clamp01((k.par - bacak) / k.par / .42f)); ucret += p; bahsis += b; string l; cevap = null; float z = UnityEngine.Random.value;
            if (so) l = Soz(L_SOGUK); else if (n == 1) l = Soz(L_EKSIK); else if (dokulen > .5f) { l = Soz(L_TABAK); dokulen = 0; } else if (b > 13 && z < .45f) l = Soz(L_HIZLI); else if (z < .72f) l = Soz(k.laf); else { int q = UnityEngine.Random.Range(0, L_SEKER.GetLength(0)); l = L_SEKER[q, 0]; cevap = L_SEKER[q, 1]; cevapT = 1.4f; }
            Konusma.Balon(() => k.Yer, l, 3.2f); Ses.Mirilti(k.id.Length * 7 + k.id[0], .8f); Arayuz.KisaMesaj($"{n} bardak {p} TL" + (b > 0 ? $", bahşiş {b} TL" : ""), 1); Ses.Cal("iyi", .7f); Kopru.Titret(20); if (Test.betik) Debug.Log($"[çay] teslim {k.ad}: {n} bardak {p}+{b} TL, {bacak:0} sn (yürüyüş {k.par:0}), kalan süre {sure:0} · {l}");
            sal *= .3f; salV *= .3f; yat *= .3f; yatV = 0; kapi++; if (kapi >= KAPI || kalan <= 0) { bitT = 1.5f; Hedef.Sil(); } else Hedefle();
        }
        /// Ödeme ve özet. Hiç teslim yoksa Cemal'in tesellisi.
        static void Bitti()
        {
            aktif = false; veda = true; vedaT = 0; G.Sogut("cay", 2.5f); int ik = teslim == 6 ? IKRAMIYE : 0, n = ucret + bahsis + ik; sonuc = teslim == 6 ? 2 : teslim == 0 ? 1 : 3;
            if (Test.betik) Debug.Log($"[çay] bitti: {teslim} teslim, {kirik} kırık, {ucret}+{bahsis}+{ik} = {n} TL, kalan süre {sure:0}");
            if (teslim == 0) { Ses.Cal("kotu"); G.Para(TESELLI, "Cemal'in tesellisi"); G.Bildir("Demli Cemal", "(Uzun uzun iç çekti.) Canın sağ olsun. Al şu 15 lirayı, bir simit ye.", Ikon.cay); Isler.Iptal(null); G.Kaydet(); return; }
            G.Para(n, "Çay taşıma"); G.Itibar(soguduMu ? 6 : 6 + teslim, "Çay taşıma"); string h = $"{teslim} bardak {ucret}" + (bahsis > 0 ? $", bahşiş {bahsis}" : "") + (ik > 0 ? $", dökmeme payı {ik}" : "") + $": {G.Tl(n)}. ";
            G.Bildir("Demli Cemal", h + (soguduMu ? "Soğuk çayı 'buzlu' diye savundum, bir daha savunmam." : teslim == 6 ? Soz(new[] { "Altıda altı! Çırağım olsan ocağı sana bırakırdım.", "Bir damla yok. Tepsi ağladı mutluluktan." }) : teslim > 3 ? "Kalanı kaldırım içti, ona da afiyet olsun." : "Bardak da para, biliyorsun. Neyse, yine gel."), Ikon.cay);
            if (teslim == 6) { Gosterge.NumaraYaz("Altıda altı", "Tek damla yere düşmedi"); Ses.Cal("alkis", .6f); } Isler.Bitir("cay", n);
        }
        static void IptalOldu() { aktif = false; bitT = 0; G.Sogut("cay", 2.5f); if (ucret > 0) G.Para(ucret + bahsis, "Çay taşıma, yarım iş"); if (tBirak || kapi > 0) { veda = true; vedaT = 0; } else Temizle(); G.Kaydet(); }
        static void Temizle()
        {
            veda = tBirak = false; tepsi?.Sil(); tepsi = null; for (int i = 0; i < KAPI; i++) { var k = sec[i]; if (k == null) continue; SallaBirak(k); if (k.n != null) { var m = k.n.Ag; k.n.Sil(); UnityEngine.Object.Destroy(m); k.n = null; k.s = null; } k.kisi = null; sec[i] = null; }
        }
        /// Tepsi elden gider: bardaklar havada, tepsi yerde.
        static void Birak(float guc) { if (tBirak || tepsi == null) return; tBirak = true; tYer = tepsi.t.position; tHiz = new Vector3(hvx * .6f, 1 + guc, hvz * .6f); for (int i = 0; i < 6; i++) if (hal[i] == 0) { var r = UnityEngine.Random.insideUnitCircle; Firlat(i, tHiz + new Vector3(r.x * 1.8f, G.Ras(.2f, 1.4f), r.y * 1.8f)); kirik++; } kalan = 0; Kamera.sars = Mathf.Max(Kamera.sars, .3f); Konusma.Balon(() => Oyuncu.Yer, "Bardaklar!", 1.6f); }

        public static void Adim(float dt)
        {
            if (bekliyor && G.mesgul == 0 && !G.kilit) { bekliyor = false; Basla(); }
            if (!aktif) { if (veda) { vedaT += dt; buyuk = tBirak ? 1 : Mathf.Max(0, buyuk - dt * 4); Musteriler(dt); Ciz(dt); bool uz = true; foreach (var k in sec) if (k.t >= 0 && G.Uzak(k.x, k.z) < 32) uz = false; if (vedaT > 25 || (vedaT > 3 && uz)) Temizle(); } return; }
            if (G.icerde) { Isler.Iptal("Tepsiyi eve götürdün. Cemal çırak yollayıp aldırdı."); return; }
            bool ozgur = G.mesgul == 0 && !G.kilit; if (cevap != null && (cevapT -= dt) <= 0) { var q = cevap; cevap = null; Konusma.Balon(() => Oyuncu.Yer, q, 2.2f); }
            if (!tBirak) { Fizik(dt); if (ozgur) Cevre(dt); } Musteriler(dt); Ciz(dt); Buhar(dt);
            if (bitT > 0) { if ((bitT -= dt) <= 0) Bitti(); return; }
            var h = sec[kapi]; float u; if (ozgur) { bacak += dt; Sure(dt); if ((u = Hip(Oyuncu.x - h.on, Oyuncu.z - h.oz)) < 1.9f && hiz < (u < 1.1f ? 3 : 1.4f) && !Oyuncu.havada && Oyuncu.mod == Mod.Yaya) { Teslim(h); return; } }
            // gösterge
            int sn = Mathf.CeilToInt(sure), a = kapi * 10 + kalan + (soguduMu ? 100 : 0); if (sn != yzSn) { yzSn = sn; yazi.sayac = sn > 0 ? sn.ToString() : null; } if (a != yzK) { yzK = a; yazi.b = h.ad + " çay bekliyor"; yazi.a = (soguduMu ? "Çay soğudu, yarım ücret · " : "") + $"{kapi + 1}/{KAPI} kapı · {kalan} bardak"; yazi.sayac = sn > 0 ? sn.ToString() : null; } Gosterge.gorev = yazi;
            gost = Mathf.MoveTowards(gost, Mathf.Clamp01(1.03f - Mathf.Abs(yat) - Mathf.Sqrt(sal.sqrMagnitude + salV.sqrMagnitude / W2) * .85f), dt * 2.6f); bool mb = Girdi.mobil; Gosterge.cubuk = (yat > .3f ? mb ? "Sağa savruluyor" : "Sağa savruluyor: Q" : yat < -.3f ? mb ? "Sola savruluyor" : "Sola savruluyor: R" : "Tepsi dengesi", gost, gost > .5f ? Arayuz.YES : gost > .25f ? Arayuz.SARI : Arayuz.KIR);
        }
        static void Sure(float dt)
        {
            float e = sure; sure = Mathf.Max(0, sure - dt); if (e > 30 && sure <= 30) { Arayuz.KisaMesaj("Çayların dumanı azalıyor."); Ses.Cal("saat"); } if (sure < 10 && sure > 0 && (int)e != (int)sure) Ses.Cal("tik", .6f);
            if (e > 0 && sure <= 0) { soguduMu = true; Arayuz.KisaMesaj("Çaylar soğudu. Bundan sonrası yarım ücret.", 2); Ses.Cal("kotu"); }
        }

        // ---- Tepsi fiziği
        static Vector2 Rnd() => UnityEngine.Random.insideUnitCircle.normalized;
        static void Sars(float j) => salV += (sal.sqrMagnitude > .015f ? sal.normalized : Rnd()) * j;
        static void Cin(float g) { if (cinT > 0) return; cinT = .14f; Ses.Cal("tingir", g); }
        static void Fizik(float dt)
        {
            float dx = Oyuncu.x - ox, dz = Oyuncu.z - oz, dy = Oyuncu.y - oy; ox = Oyuncu.x; oz = Oyuncu.z; oy = Oyuncu.y; if (dt < 1e-4f) return; if (dx * dx + dz * dz > 1.4f) { hvx = hvz = 0; return; }
            float q = 1 - Mathf.Exp(-dt * 26), ax = (dx / dt - hvx) * q, az = (dz / dt - hvz) * q, c = Mathf.Cos(Oyuncu.yon), n = Mathf.Sin(Oyuncu.yon); hvx += ax; hvz += az; hiz = Hip(hvx, hvz); salV.x -= ax * .7f; salV.y -= az * .7f; sag = new Vector2(c, -n); ile = new Vector2(n, c); bool hv = Oyuncu.havada; cinT -= dt;
            if (hv) { if (!eskiHavada) Sars(.9f); inis = Mathf.Max(inis, -Oyuncu.vy); } else if (eskiHavada) { Sars(.82f * Mathf.Clamp(inis, 1.5f, 7) * (.7f + hiz * .16f)); inis = 0; Cin(.7f); } else if (Mathf.Abs(dy / dt - dikey) > .8f) Sars(Mathf.Min(4, Mathf.Abs(dy / dt - dikey)) * .35f * (.6f + hiz / 6)); eskiHavada = hv; dikey = dy / dt;
            float f = Oyuncu.s.faz, A = hiz < .4f ? 0 : 1.5f + Mathf.Max(0, hiz - 2.5f) * 3.6f, kos = Mathf.Clamp01((hiz - 3.1f) / 1.3f); salV += (sag * Mathf.Sin(f) + ile * (.5f * Mathf.Sin(2 * f))) * (A * dt);
            bool tut = Girdi.denSag && Girdi.denSol; int u = (Girdi.denSag ? 1 : 0) - (Girdi.denSol ? 1 : 0); zt += dt; yatV += ((Mathf.Lerp(-7, 2.2f, kos) - (tut ? 10 : 0)) * yat + Mathf.Lerp(.35f, 0.45f, kos) * (Mathf.Sin(zt * 1.7f + f1) + Mathf.Sin(zt * 2.9f + f2)) + 3.2f * u) * dt; yatV *= Mathf.Exp(-(Mathf.Lerp(3, 2.4f, kos) + (tut ? 4 : 0)) * dt); yat += yatV * dt;
            salV -= sal * (W2 * dt); salV *= Mathf.Exp(-(tut ? 4.5f : Mathf.Lerp(2.1f, 1.3f, kos)) * dt); salV = Vector2.ClampMagnitude(salV, 9); sal += salV * dt; T = sag * (yat + Vector2.Dot(sal, sag)) + ile * (Vector2.Dot(sal, ile) * .9f); if (zorla != null) { T = sag * zorla.Value.x + ile * zorla.Value.y; return; }
            float m = T.magnitude; bek -= dt; if (kalan <= 0 || bitT > 0) return; if (m > 1 && bek <= 0) Dok(-T / m); else if (m > .74f && (damT -= dt) <= 0) { damT = .2f; dokulen += .1f; Damla(tepsi.t.position + Vector3.up * .1f, -T / m, 3); Ses.Cal("sik", .35f); }
        }
        /// En alçak kenardaki bardak gider. d: alçak kenarın dünya yönü.
        static void Dok(Vector2 d)
        {
            var l = Yerel(d); int e = -1; float m = -9; for (int i = 0; i < 6; i++) if (hal[i] == 0) { float q = Vector2.Dot(YUVA[i] + kay[i], l); if (q > m) { m = q; e = i; } } if (e < 0) return;
            Firlat(e, new Vector3(hvx * .7f + d.x * 1.2f, 1, hvz * .7f + d.y * 1.2f)); Damla(bYer[e], d, 7); kirik++; kalan--; dokulen += .25f; bek = .85f; yat *= .45f; yatV *= -.3f; sal *= .5f; salV *= .35f; Ses.Cal("sik"); Kamera.sars = Mathf.Max(Kamera.sars, .2f); Kopru.Titret(45); Konusma.Balon(() => Oyuncu.Yer, Soz(L_DOKTU), 1.6f); if (kalan <= 0) { bitT = 1.8f; Hedef.Sil(); }
        }
        static void Firlat(int i, Vector3 v) { hal[i] = 3; var o = new Vector3(YUVA[i].x + kay[i].x, .03f, YUVA[i].y + kay[i].y); bYer[i] = tepsi.t.TransformPoint(o); bDon[i] = tepsi.t.rotation; bHiz[i] = v; bDonH[i] = UnityEngine.Random.insideUnitSphere * 620; }
        static void Damla(Vector3 p, Vector2 d, int n) { for (int i = 0; i < n; i++) Oyun.parca.Ekle(p + UnityEngine.Random.insideUnitSphere * .05f, new Vector3(d.x * G.Ras(.4f, 1.6f) + hvx * .5f, G.Ras(.6f, 1.7f), d.y * G.Ras(.4f, 1.6f) + hvz * .5f), G.Ras(.35f, .6f), .022f, .01f, CAYR, .95f, 9); }
        static void Kir(int i, float y)
        {
            hal[i] = 4; var p = bYer[i]; p.y = y + .03f; Ses.Cal("cam", 1, p); for (int q = 0; q < 9; q++) { var r = UnityEngine.Random.insideUnitCircle; Oyun.parca.Ekle(p, new Vector3(r.x * 1.8f, G.Ras(.8f, 2.4f), r.y * 1.8f), G.Ras(.4f, .7f), .02f, .012f, q % 3 == 0 ? Arayuz.KIR : CAM, .95f, 9); } Damla(p, default, 8); Oyun.parca.Ekle(p - Vector3.up * .012f, default, 9, .1f, .3f, LEKE, .75f, 0, 1);
        }
        static void Buhar(float dt) { if (soguduMu || tBirak || (buharT -= dt) > 0) return; buharT = .16f; int i = UnityEngine.Random.Range(0, 6); if (hal[i] == 0) Oyun.parca.Ekle(tepsi.t.TransformPoint(new Vector3(YUVA[i].x, .12f, YUVA[i].y)), new Vector3(hvx * .55f, .32f, hvz * .55f), .8f, .018f, .075f, BUHAR, .2f * Mathf.Clamp01(sure / 60 + .25f)); }
        /// Yaya, kedi ve korna irkiltir.
        static void Cevre(float dt)
        {
            if ((cevT -= dt) > 0) return; cevT = .08f; korkuT -= .08f; lafT -= .08f; float x = Oyuncu.x, z = Oyuncu.z;
            foreach (var y in Yayalar.hepsi) { float dx = x - y.x, dz = z - y.z, d = dx * dx + dz * dz; if (d > 25) continue; if (d < .72f && korkuT <= 0 && hiz > .6f) { Urk(dx, dz, 1.6f + hiz * .22f, 3); var q = y; Konusma.Balon(() => q.Yer, Soz(L_CARPTI), 2); break; } if (hiz > 4 && lafT <= 0) { lafT = 10; var q = y; Konusma.Balon(() => q.Yer, Soz(L_GECEN), 2.4f); } }
            if (korkuT > 0) return; foreach (var k in Hayvanlar.kediler) { float dx = x - k.x, dz = z - k.z; if (dx * dx + dz * dz < 1.7f && hiz > 1) { Urk(dx, dz, 2.2f, 6); Ses.Cal("miyav", 1, k.Yer); Konusma.Balon(() => Oyuncu.Yer, "Pisi, ayağımın altı yol değil!", 1.8f); return; } }
            foreach (var a in Trafik.arabalar) { float dx = x - a.x, dz = z - a.z, d = dx * dx + dz * dz; if (d < 42 && a.v > 4 && (d < 9 || YolUzak(x, z) < 4)) { Urk(dx, dz, 2.4f, 7); Ses.Cal("dut", 1, a.Yer); Konusma.Balon(() => Oyuncu.Yer, "Kornaya basma, çay var!", 1.8f); return; } }
        }
        static void Urk(float dx, float dz, float j, float ara) { korkuT = ara; salV += new Vector2(dx, dz).normalized * j; Kamera.sars = Mathf.Max(Kamera.sars, .08f); Cin(.8f); }

        // ---- Görüntü
        static Quaternion Egik(Vector2 v) => Quaternion.AngleAxis(v.magnitude * Mathf.Rad2Deg, new Vector3(v.y, 0, -v.x));   // yukarıyı v yönüne |v| radyan yatırır
        static Vector2 Yerel(Vector2 d) { float c = Mathf.Cos(tyon), n = Mathf.Sin(tyon); return new Vector2(d.x * c - d.y * n, d.x * n + d.y * c); }
        static void Ciz(float dt)
        {
            if (tepsi == null) return; Vector2 tl = default;
            if (tBirak) { tHiz.y -= 9.8f * dt; tYer += tHiz * dt; float g = Zemin(tYer.x, tYer.z) + .015f; if (tYer.y < g) { tYer.y = g; if (tHiz.y < -1.2f) Ses.Cal("carp", .5f, tYer); tHiz = new Vector3(tHiz.x * .4f, tHiz.y < -1 ? -tHiz.y * .3f : 0, tHiz.z * .4f); } tepsi.t.SetPositionAndRotation(tYer, Quaternion.Slerp(tepsi.t.rotation, Quaternion.AngleAxis(tyon * Mathf.Rad2Deg, Vector3.up), dt * 5)); }
            else if (aktif)
            {
                var o = Oyuncu.n; float m = T.magnitude, th = Mathf.Min(1.2f, m) * ACI; var d = m > .001f ? T / m : default; el = Vector3.Lerp(el, (Kamera.BirinciSahis ? EL1 : EL3) + new Vector3(Mathf.Max(0, -Vector2.Dot(T, sag)) * .1f, 0, 0), 1 - Mathf.Exp(-dt * 9)); var e = el; e.y += (o.m[Insan.GOVDE].MultiplyPoint3x4(new Vector3(0, .92f, 0)).y - .92f) * .6f; e = KolUzat(o.m, 0, e, new Vector3(.7f, -.8f, -.35f)); o.Yaz(0);
                tyon += AciFark(tyon, Oyuncu.yon) * Mathf.Min(1, dt * 9); var r = Egik(d * -th) * Quaternion.AngleAxis(tyon * Mathf.Rad2Deg, Vector3.up); tepsi.t.SetPositionAndRotation(o.t.TransformPoint(e) - r * new Vector3(0, SAP, 0), r); tl = Yerel(d) * th;
            }
            calkV += ((tl * 1.3f - calk) * 150 - calkV * 5) * dt; calk += calkV * dt; calk = Vector2.ClampMagnitude(calk, .42f); kalk = Mathf.Lerp(kalk, Oyuncu.havada && aktif ? .03f : 0, 1 - Mathf.Exp(-dt * 16)); var ters = tepsi.t.worldToLocalMatrix; tepsi.m[0] = Matrix4x4.TRS(new Vector3(0, SAP * (1 - buyuk), 0), Quaternion.identity, Vector3.one * buyuk); float et = tl.magnitude / ACI;
            for (int i = 0; i < 6; i++)
            {
                var o = new Vector3(YUVA[i].x, .012f, YUVA[i].y); Matrix4x4 m; var su = calk;
                switch (hal[i])
                {
                    case 0:
                        if (et > .3f) kayV[i] += tl / (et * ACI) * (-(et - .3f) * (1.5f + (i * 37 % 5) * .12f) * dt); kayV[i] *= Mathf.Exp(-dt * (et > .3f ? 3 : 14)); kay[i] += kayV[i] * dt; if (et < .3f) kay[i] *= 1 - Mathf.Min(1, dt * .7f); if (kay[i].sqrMagnitude > .0013f) { if (kayV[i].sqrMagnitude > .0016f) Cin(.35f); kay[i] = kay[i].normalized * .036f; kayV[i] *= -.2f; }
                        m = Matrix4x4.TRS(o + new Vector3(kay[i].x, kalk * (.6f + i % 3 * .3f), kay[i].y), Egik(calkV * .012f), Vector3.one); break;
                    case 1: { bT[i] += dt / .42f; var k = sec[kim[i] / 2]; int h = kim[i] & 1; float u = Mathf.Clamp01(bT[i]); u = u * u * (3 - 2 * u); if (bT[i] >= 1) { hal[i] = 2; Cin(.5f); } m = ters * Matrix4x4.TRS(Vector3.Lerp(tepsi.t.TransformPoint(o), k.el[h], u) + Vector3.up * Mathf.Sin(u * Mathf.PI) * .16f, Quaternion.Slerp(tepsi.t.rotation, Quaternion.identity, u), Vector3.one); break; }
                    case 2: { var k = sec[kim[i] / 2]; int h = kim[i] & 1; m = ters * Matrix4x4.TRS(k.el[h], (k.kisi != null ? k.kisi.n : k.n).t.rotation * Quaternion.AngleAxis(-58 * k.yudum[h], Vector3.right), Vector3.one); su = default; break; }
                    case 3: { bHiz[i].y -= 9.8f * dt; bYer[i] += bHiz[i] * dt; bDon[i] = Quaternion.Euler(bDonH[i] * dt) * bDon[i]; float g = Zemin(bYer[i].x, bYer[i].z); if (bYer[i].y <= g + .02f) Kir(i, g); m = ters * Matrix4x4.TRS(bYer[i], bDon[i], Vector3.one); break; }
                    default: m = Matrix4x4.zero; break;
                }
                if (hal[i] == 4) { tepsi.m[1 + i] = tepsi.m[7 + i] = Matrix4x4.zero; continue; } var t0 = Matrix4x4.Translate(-o); tepsi.m[1 + i] = m * t0; var s = new Vector3(0, .081f - Mathf.Min(.016f, dokulen * .006f), 0); tepsi.m[7 + i] = hal[i] == 3 ? Matrix4x4.zero : m * Matrix4x4.TRS(s, Egik(su * (.8f + i % 3 * .2f)), Vector3.one) * Matrix4x4.Translate(-(o + new Vector3(0, .081f, 0)));
            }
            tepsi.Yaz(dt);
        }
        static void SallaBirak(Kapi k) { if (k.salla && k.kisi != null && k.kisi.poz == Poz.El) k.kisi.poz = k.eski; k.salla = false; }
        /// Bekleyen el sallar; çayını alan yudumlar.
        static void Musteriler(float dt)
        {
            for (int i = 0; i < KAPI; i++)
            {
                var k = sec[i]; if (k == null) continue; float u = G.Uzak(k.x, k.z); bool sira = aktif && i == kapi && u < 45 && k.t < 0;
                if (k.kisi != null) { if (sira && !k.salla) { k.salla = true; k.eski = k.kisi.poz; k.kisi.poz = Poz.El; } else if (!sira) SallaBirak(k); }
                else { k.n.Acik = u < 110 && !G.icerde; if (u > 75) { k.n.Koy(k.x, k.y, k.z, k.bak); continue; } float h = !k.otur && u < 8 ? Mathf.Atan2(Oyuncu.x - k.x, Oyuncu.z - k.z) : k.yon; k.bak += AciFark(k.bak, h) * Mathf.Min(1, dt * 5); k.s.Uygula(k.otur ? Poz.Otur : k.t >= 0 && k.t < 2.4f ? Poz.Konus : sira ? Poz.El : Poz.Bekle, dt, new PozAyar { y = .54f }); k.n.Koy(k.x, k.y, k.z, k.bak); }
                var n = k.kisi != null ? k.kisi.n : k.n; if (k.t >= 0 && u < 60) { k.t += dt; for (int h = 0; h < k.aldi; h++) { float q = h == 0 ? 1 : -1, c = Mathf.Repeat(k.t * .21f - .3f + h * .5f, 1), y = k.t < 2.2f ? 0 : Yum(0, .16f, c) * (1 - Yum(.34f, .5f, c)); k.yudum[h] = y; var g = Vector3.Lerp(n.m[Insan.GOVDE].MultiplyPoint3x4(new Vector3(.17f * q, 1.16f, .32f)), n.m[Insan.KAFA].MultiplyPoint3x4(new Vector3(.03f * q, 1.45f, .27f)), y); k.el[h] = n.t.TransformPoint(KolUzat(n.m, h * 2, g, new Vector3(.5f * q, -1, -.2f)) + new Vector3(-.02f * q, -.01f, .03f)); } n.Yaz(0); }
                else if (k.kisi == null) n.Yaz(dt);
            }
        }
        static readonly Vector3[] EKLEM = new Vector3[4];   // sağ omuz, sağ dirsek, sol omuz, sol dirsek (bağlı duruşta)
        static Vector3 Eklem(int k)
        {
            var a = new Vector3[Insan.KEMIK]; var m = new Matrix4x4[16]; var r = new Vector3(0, .88f, 0); Insan.Matrisler(a, r, m); Vector4 t0 = m[k].GetColumn(3); a[k] = new Vector3(0, 0, Mathf.PI); Insan.Matrisler(a, r, m); var t1 = m[k].GetColumn(3) - t0; a[k] = new Vector3(Mathf.PI, 0, 0); Insan.Matrisler(a, r, m); var t2 = m[k].GetColumn(3) - t0; return new Vector3(t1.x, t1.y, t2.z) * .5f;
        }
        /// İki kemikli kol: eli (ağ uzayı) hedefe götürür, dirseği verilen yana büker. i: 0 sağ, 2 sol. Elin vardığı yeri döner.
        static Vector3 KolUzat(Matrix4x4[] m, int i, Vector3 hedef, Vector3 dirsek)
        {
            Vector3 o0 = EKLEM[i], d0 = EKLEM[i + 1], e0 = i == 0 ? Insan.SAG_EL : Insan.SOL_EL, o = m[Insan.GOVDE].MultiplyPoint3x4(o0), f = hedef - o; float a = (d0 - o0).magnitude, b = (e0 - d0).magnitude, u = Mathf.Clamp(f.magnitude, .1f, a + b - .004f); f.Normalize(); hedef = o + f * u; float p = (a * a - b * b + u * u) / (2 * u);
            var d = o + f * p + Vector3.ProjectOnPlane(dirsek, f).normalized * Mathf.Sqrt(Mathf.Max(0, a * a - p * p)); m[i == 0 ? Insan.KOLL : Insan.KOLR] = Matrix4x4.TRS(o, Quaternion.FromToRotation(d0 - o0, d - o), Vector3.one) * Matrix4x4.Translate(-o0); m[i == 0 ? Insan.ONL : Insan.ONR] = Matrix4x4.TRS(d, Quaternion.FromToRotation(e0 - d0, hedef - d), Vector3.one) * Matrix4x4.Translate(-d0); return hedef;
        }
        /// Askılı tepsi. Kemikler: 0 tepsi, 1–6 bardak + tabak + kaşık, 7–12 bardaktaki çayın yüzü (dalgalanır).
        static Mesh TepsiAg()
        {
            var y = new Yapi { kemik = 0, parlak = .6f }; Rk sap = 0xa9afb6; y.Silindir(0, 0, 0, .2f, .228f, .024f, 18, 0xcfd4d9, new Ay { ust = 0xe2e6ea, alt = 0x9aa0a7 }); y.Silindir(0, .0125f, 0, .186f, .186f, .002f, 18, 0xb9c0c7, new Ay { ust = 0xc3cad0 });
            for (int i = 0; i < 3; i++) { float a = (.5f + i * 2) * 1.0472f, s = Mathf.Sin(a), c = Mathf.Cos(a); y.Boru(s * .216f, .008f, c * .216f, s * .01f, .335f, c * .01f, .0055f, sap, 5); } for (int i = 0; i < 8; i++) { float a = i * .7854f, b = a + .7854f; y.Boru(Mathf.Sin(a) * .026f, .361f + Mathf.Cos(a) * .026f, 0, Mathf.Sin(b) * .026f, .361f + Mathf.Cos(b) * .026f, 0, .0055f, sap, 5); }
            for (int i = 0; i < 6; i++)
            {
                float x = YUVA[i].x, z = YUVA[i].y, a = i * 1.0472f; y.kemik = 1 + i; y.parlak = .35f; y.Silindir(x, .0165f, z, .034f, .05f, .008f, 12, 0xc8202a, new Ay { ust = 0xc8202a, alt = 0xe8e2d6 }); y.Silindir(x, .021f, z, .041f, .041f, .001f, 12, 0xf6f1e6);
                y.parlak = .85f; y.Silindir(x, .0305f, z, .019f, .0265f, .018f, 10, 0xa8340c, new Ay { alt = 0x6e1f06 }); y.Silindir(x, .0505f, z, .0265f, .0175f, .022f, 10, 0xc04a14, new Ay { alt = 0xa8340c }); y.Silindir(x, .0755f, z, .0175f, .0265f, .028f, 10, 0xe07a34, new Ay { alt = 0xc04a14, acik = true }); y.Silindir(x, .0955f, z, .0265f, .029f, .012f, 10, 0xf4e9dd, new Ay { acik = true });
                y.parlak = .6f; y.At(x, .0235f, z, a + .5f, () => { y.Kutu(.036f, 0, 0, .006f, .0025f, .06f, 0xc6ccd2); y.Kutu(.036f, .0005f, .034f, .012f, .004f, .014f, 0xc6ccd2); }); y.parlak = 0; y.At(x, .0265f, z, a - 1.2f, () => { y.Kutu(.033f, 0, .004f, .01f, .009f, .01f, 0xffffff); y.Kutu(.031f, 0, -.009f, .01f, .009f, .01f, 0xf3f0ea, new Ay { don = new Vector3(0, .5f, 0) }); });
                y.kemik = 7 + i; y.parlak = .9f; y.Silindir(x, .0915f, z, .0245f, .0262f, .003f, 10, 0xc85a1c, new Ay { ust = 0xd9691f, alt = 0x8f2c0a });
            }
            return y.Ag("CayTepsisi", 2);
        }

        // ---- Deneme komutları: cay baslat [kapı kapı kapı] | oto yuru/kos/dikkatli | sure N | dok | dus | birak | yatir sağ ileri | el x y z | kam sağ yukarı ileri | kapi (sıradaki kapının önüne ışınlar) | durum
        static void TestKur()
        {
            Test.Deger("cayis", () => aktif ? 1 : 0); Test.Deger("caybardak", () => kalan); Test.Deger("cayteslim", () => teslim); Test.Deger("caykirik", () => kirik); Test.Deger("caykapi", () => kapi); Test.Deger("caysure", () => sure); Test.Deger("caysoguk", () => G.Soguk("cay")); Test.Deger("caydenge", () => gost); Test.Deger("caykazanc", () => ucret + bahsis);
            Test.EkleSira("cay", p =>
            {
                switch (p.Length > 1 ? p[1] : "durum")
                {
                    case "baslat": if (G.isAdi != null) Isler.Iptal(null); if (Oyuncu.mod != Mod.Yaya) Oyuncu.In(true); Oyuncu.Isinla(CAY_X, CAY_Z + .4f, 0); if (p.Length > 4) { for (int i = 0; i < 3; i++) once[i] = Mathf.Max(0, Array.FindIndex(KAPILAR, q => q.id == p[2 + i])); secili = true; } Basla(); string s = ""; float t = 0, x = CAY_X, z = CAY_Z; for (int i = 0; i < KAPI; i++) { t += Hip(sec[i].on - x, sec[i].oz - z); x = sec[i].on; z = sec[i].oz; s += sec[i].ad + ", "; } Debug.Log($"[çay] kapılar: {s}{t:0} m"); break;
                    case "oto": return Oto(p.Length > 2 ? p[2] : "yuru");
                    case "sure": sure = Test.F(p[2]); break;
                    case "dok": Dok(Rnd()); break;
                    case "dus": Oyuncu.Dus(hvx, hvz, "deneme"); break;
                    case "birak": Isler.Iptal("Deneme."); break;
                    case "yatir": zorla = p.Length > 3 ? new Vector2(Test.F(p[2]), Test.F(p[3])) : (Vector2?)null; break;
                    case "el": EL3 = el = new Vector3(Test.F(p[2]), Test.F(p[3]), Test.F(p[4])); break;
                    case "kapi": { var k = sec[Mathf.Min(kapi, KAPI - 1)]; Oyuncu.Isinla(k.on, k.oz, k.yon + Mathf.PI); } break;
                    case "kam": { Test.kamera = true; var o = Oyuncu.n.t; var h = p.Length > 5 ? o.TransformPoint(new Vector3(0, Test.F(p[5]), .8f)) : tepsi.t.position + Vector3.up * .1f; var w = o.TransformPoint(new Vector3(Test.F(p[2]), Test.F(p[3]), Test.F(p[4]))); Oyun.kam.transform.SetPositionAndRotation(w, Quaternion.LookRotation(h - w)); } break;
                    default: Debug.Log($"[çay] aktif {aktif} kapı {kapi} kalan {kalan} teslim {teslim} kırık {kirik} süre {sure:0} denge {gost:0.00} yat {yat:0.00} sal {sal.magnitude:0.00} para {ucret}+{bahsis}" + (aktif && kapi < KAPI ? $" hedef {sec[kapi].ad} {sec[kapi].on:0.0},{sec[kapi].oz:0.0}" : "")); break;
                }
                return null;
            });
        }
        /// Kendi kendine teslimat: yuru (güvenli), dikkatli (koşar, dengeler, kapıdan önce yavaşlar), kos (dümdüz koşar).
        static IEnumerator Oto(string tur)
        {
            bool kos = tur != "yuru", dik = tur == "dikkatli"; float t = 0, dur = 0, yan = 0, yon = Oyuncu.yon, enAz = 1;
            Girdi.oto = () =>
            {
                if (!aktif || kapi >= KAPI || bitT > 0) { Girdi.yon = default; return; } var k = sec[kapi]; float dx = k.on - Oyuncu.x, dz = k.oz - Oyuncu.z, u = Hip(dx, dz); if (Hip(k.on - DURAK_X, k.oz - DURAK_Z) < 3.5f && Oyuncu.x > DURAK_X) { dx = DURAK_X - 1.5f - Oyuncu.x; dz = DURAK_Z - 4 - Oyuncu.z; } bool cr = k.oz < 17 && Oyuncu.z < 17 && Mathf.Abs(dx) > 7; float h = Mathf.Atan2(cr ? Mathf.Sign(dx) * 9 : dx, cr ? (k.oz < 10 ? 7 : 13) - Oyuncu.z : dz) + yan;
                yon = tur == "kos" ? h : yon + Mathf.Clamp(AciFark(yon, h), -1, 1) * Mathf.Min(1, G.dt * 3.2f); Kamera.yaw = yon; Girdi.yon = u < 1.25f ? default : new Vector2(0, 1); Girdi.kos = kos && (!dik || (u > 7 && Mathf.Abs(AciFark(yon, h)) < .7f)); if (dik) { Girdi.denSol = yat > .15f; Girdi.denSag = yat < -.15f; }
            };
            while (aktif && t < 260) { enAz = Mathf.Min(enAz, gost); dur = hiz < .4f && kapi < KAPI && Hip(sec[kapi].on - Oyuncu.x, sec[kapi].oz - Oyuncu.z) > 1.9f ? dur + Time.deltaTime : Mathf.Max(0, dur - Time.deltaTime * .7f); yan = dur > .8f ? (dur % 6 < 3.2f ? 1.3f + dur * .08f : -1.3f - dur * .08f) : Mathf.MoveTowards(yan, 0, Time.deltaTime * 1.6f); if ((int)(t / 20) != (int)((t + Time.deltaTime) / 20) && dur > 1) Debug.Log($"[çay] oto takılı {Oyuncu.x:0.0},{Oyuncu.z:0.0} hedef {sec[Mathf.Min(kapi, KAPI - 1)].on:0.0},{sec[Mathf.Min(kapi, KAPI - 1)].oz:0.0} yön {yon:0.0} yan {yan:0.0} dur {dur:0}"); t += Time.deltaTime; yield return null; }
            Girdi.oto = null; Debug.Log($"[çay] oto {tur}: {t:0} sn, teslim {teslim}, kırık {kirik}, en düşük denge {enAz:0.00}");
        }
    }
}
