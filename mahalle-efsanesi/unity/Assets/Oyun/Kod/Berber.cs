using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace Mahalle
{
    /// Usturacı Fikret: saç, renk, bıyık, sakal, ceket. Dükkânın önündeki koltukta tıraş; önizleme kayda yazılmaz, vazgeçince eski hâl döner.
    public static class Berber
    {
        const float KX = -40.4f, KZ = 4.85f, OTUR = .6f; const int KISA = 0, RENK = 1, BIYIK = 2, SAKAL = 3, CEKET = 4;
        static readonly string[] ID = { "sac", "renk", "biyik", "sakal", "ust" }, AD = { "Saç", "Renk", "Bıyık", "Sakal", "Ceket" }, HESAP = { "Saç", "Boya", "Bıyık", "Sakal", "Ceket" }, IK = { Ikon.makas, Ikon.boya, Ikon.kisi, Ikon.pati, Ikon.odul }; static readonly int[] FIYAT = { 80, 100, 40, 50, 120 };
        static readonly (string id, string ad, string yorum)[] SAC = { ("kisa", "Kısa", "Tertemiz oldun. Annen görse kapıyı ilk çalışta açar."), ("dik", "Dik", "Saç dik, sen dik. Rüzgâr seni görünce yön değiştirir."), ("uzun", "Uzun", "Uzattım. Nasıl uzattığımı sorma, meslek sırrı."), ("kivircik", "Kıvırcık", "İçinde kalem kaybedersen bana gel, bulurum."), ("topuz", "Topuz", "Topuz oldu. Kaskı artık iki kişi giydirirsiniz."), ("kel", "Kel", "Kel demiyoruz buna, “dört mevsim” diyoruz. Yazın da parlar.") };
        static readonly (int renk, string ad)[] BOYA = { (0x20140e, "Kömür"), (0x4a2f1c, "Kestane"), (0x7a5330, "Fındık"), (0xc9a050, "Saman"), (0x8a3a1a, "Kızıl"), (0x8b8580, "Kır"), (0x6b1f33, "Vişne"), (0x1f6f86, "Petrol") }, UST = { (0x8e2f2b, "Kiremit"), (0x22406b, "Lacivert"), (0x5d6b3a, "Haki"), (0xc08a3a, "Hardal"), (0x30353f, "Gece"), (0xe8dcc0, "Krem"), (0x1f6f86, "Petrol"), (0x5c4a72, "Mürdüm") };
        static readonly string[] BIY = { "Yok", "İnce", "Pos", "Pala" }, SAK = { "Yok", "Kirli", "Gür" };
        static readonly string[] UNLU = { "Yandan bakınca Nejdet Rüzgârgülü'sün, dizi oyuncusu. Önden komşunun oğlu. Yandan gez.", "Tıpkı Berkay Yeldeğirmeni! Üçüncü bölümde gidiyor ama saçı hiç bozulmuyor.", "Sende Poyraz Kemalettin'in çenesi var, güreşçi. Geri istemiyor, rahat ol.", "Rüstem Gülsuyu'na benziyorsun, düğün şarkıcısı. Tek şarkısı var, onu da unutmuş.", "Haluk Paspaslı mısın sen? Hava durumunu sunardı. Hiç tutturamadı, saçı hep güneşliydi.", "Kaşların Ferhan Çaydanlık, burnun Ferhan'ın abisi. Aile fotoğrafı gibisin." };
        static readonly Muhabbet LAF = new Muhabbet(
            (() => Borc.Gecikti, "Kadir sabah buradaydı, “dipten alın” dedi. Saçını mı seni mi, sormaya çekindim."), (() => Borc.Bitti, "Borcu bitirmişsin! Kadir şu koltukta ağladı. Sevinçten değil, faizden."), (() => G.k.borc.odenen == 0, "Kadir adını deftere tükenmezle yazmış. Kurşun kalemle yazdıklarını affediyor da."), (() => G.k.borc.odenen > 0 && !Borc.Bitti, "Taksitleri ödüyormuşsun. Kadir üzgün, motoru geri almak için yer açmış."),
            (() => R == 0, "Adını hiç duymadım. Ben duymadıysam yoksundur. Otur, var edelim."), (() => R >= 5, "Fotoğrafını duvara asacağım. Rıza'nınkini indirdim, zaten kaskla çektirmiş."), (() => R >= 4, "Sana “abi” diyorlar. İlk ben yaydım, söylemesi ayıp."), (() => R >= 2, "Adın iki koltuk arasında geçiyor artık. Az iş değil."), (() => G.k.defne.asama >= 1, "Defne seni sormuş, “şu motorlu” demiş. Gerisini duyamadım, makas çalışıyordu."),
            (null, "Bu usturayı dedem biledi, babam biledi, ben de biliyorum. Her şeyi biliyorum."), (null, "Nuri'nin defterinde kilitli bir sayfa var. Kimse bilmiyor. Ben de bilmiyorum, öyle diyeyim."), (null, "Selami'nin sattığı koltuk kendi koltuğuymuş. Akşam haberleri ayakta izlemiş."), (null, "Hayri Usta “dökülmüyor, seyreliyor” diyor. Kırk yıldır seyreliyor."), (null, "Zabıta Şaban kendine ceza yazmış. Tutanakta “direndi” yazıyor."), (null, "Dursun'un güvercini dönmedi diye ağladı. Meğer Sevim'in camında poğaça bekliyormuş."), (null, "Ben dedikodu yapmam, haber veririm. Kaynağı kesmem, saçı keserim."), (null, "Cemal çaya su katıyor diyorlar. Çay zaten su. Ama söylemesi bile güzel."), (null, "Ekrem'e “nasıl keseyim?” dedim, “perşembe” dedi. Perşembe kestim."));
        /// Tıraştan sonra yanından geçerken laf atanlar.
        static readonly (string id, string laf)[] ATAN = { ("kadir", "Tıraşa para var, taksite yok mu?"), ("nuri", "Yeni saç ha? Veresiye değildir inşallah."), ("cemal", "Sıhhatler olsun! Çayını yeni saçına göre demledim."), ("sevim", "Maşallah! Dur nazar değmesin, bir poğaça ye."), ("defne", "Saçın değişmiş. Kediler tanımadı, ben tanıdım."), ("selami", "O saça uygun koltuk var bende."), ("dursun", "Kuşlar tepene bakıyor. Yuva sandılar, alınma."), ("hayri", "Sıhhatler olsun. Kaskı düşündün mü peki?"), ("ekrem", "Saçına ne oldu? Ses çıkarmıyor artık."), ("saban", "Bu saça ruhsat sormam. Bu seferlik."), ("ramazan", "Dön bakayım bir! Döner gibi olmuşsun."), ("naim", "Marul gibi olmuşsun! İltifat bu.") };
        static int R => G.Rutbe(G.k.itibar);

        static Sergi s; static readonly KGor on = new KGor(), eski = new KGor(); static int sK; static bool sacVar, yuzVar; static string yorum; static readonly Vector3[] T = new Vector3[11]; static bool otur, kesildi, degisik; static float sagP, altP, aci, birik, bilT, konT, atT; static int kes, atN; static readonly HashSet<string> atti = new HashSet<string>(); static Vector3 odak; static Vector2 kad; static Nesne koltuk; static Rk eskiSac; static Sprite halka; static int anK, anH;
        static readonly Usta usta = new Usta("fikret", Mathf.Atan2(-.68f, .35f), new Vector2(-38.6f, 4.35f), new Vector2(KX + .68f, KZ - .35f));

        static int No((int renk, string ad)[] l, int r) { for (int i = 0; i < l.Length; i++) if (l[i].renk == r) return i; return -1; }
        static int Al(KGor g, int k) => k == KISA ? Array.FindIndex(SAC, q => q.id == g.sacTip) : k == RENK ? No(BOYA, g.sac) : k == BIYIK ? g.biyik : k == SAKAL ? g.sakal : No(UST, g.ust);
        static void Yaz(KGor g, int k, int v) { if (k == KISA) g.sacTip = SAC[v].id; else if (k == RENK) g.sac = BOYA[v].renk; else if (k == BIYIK) g.biyik = v; else if (k == SAKAL) g.sakal = v; else g.ust = UST[v].renk; }
        static int Cok(int k) => k == KISA ? SAC.Length : k == RENK ? BOYA.Length : k == BIYIK ? 4 : k == SAKAL ? 3 : UST.Length;
        static bool Degisti(int k) => Al(on, k) != Al(G.k.gor, k);
        static int Toplam() { int t = 0; for (int i = 0; i < 5; i++) if (Degisti(i)) t += FIYAT[i]; return t; }
        static void Kopyala(KGor a, KGor b) { b.sacTip = a.sacTip; b.sac = a.sac; b.biyik = a.biyik; b.sakal = a.sakal; b.ust = a.ust; b.sapka = a.sapka; b.gozluk = a.gozluk; b.tip = a.tip; b.alt = a.alt; b.taki = a.taki; }

        public static void Kur()
        {
            var k = Kisiler.Al("fikret"); k.etiket = () => G.isAdi != null ? null : "Fikret'le konuş"; k.konus = Konus; KoltukKur(); Harita.DaireEkle(KX, KZ, .34f, Harita.Zemin(KX, KZ) + 1.1f);
            Olay.Dinle("oyunBasladi", () => { s = null; otur = kesildi = degisik = false; kes = atN = 0; atti.Clear(); usta.Sifirla(); LAF.Sifirla(); koltuk.Koy(KX, Harita.Zemin(KX, KZ), KZ, 0); }); Olay.Dinle("bayildi", () => s?.p.Kapat()); TestKur();
        }
        static void KoltukKur()
        {
            var y = new Yapi { kemik = 0 }; Rk deri = 0x9c2a2a, krom = 0xc6cace; y.parlak = .6f; y.Silindir(0, .03f, 0, .3f, .27f, .06f, 14, 0x8d9299, new Ay { ust = krom }); y.Silindir(0, .22f, 0, .06f, .06f, .34f, 10, krom); y.Kutu(0, .15f, .4f, .34f, .03f, .16f, krom); y.Boru(-.12f, .4f, .2f, -.12f, .15f, .38f, .02f, krom, 5); y.Boru(.12f, .4f, .2f, .12f, .15f, .38f, .02f, krom, 5);
            y.parlak = .25f; y.Kutu(0, .44f, .02f, .5f, .11f, .5f, deri, new Ay { alt = deri * .7f }); y.Kutu(0, .78f, -.25f, .46f, .58f, .1f, deri, new Ay { don = new Vector3(-.1f, 0, 0), alt = deri * .75f }); y.Kutu(0, 1.13f, -.29f, .24f, .12f, .09f, deri * 1.1f); foreach (int q in new[] { 1, -1 }) { y.parlak = .6f; y.Boru(.27f * q, .46f, .16f, .27f * q, .66f, .16f, .018f, krom, 5); y.parlak = .2f; y.Kutu(.27f * q, .68f, 0, .07f, .05f, .4f, 0x2a2320); }
            koltuk = new Nesne("BerberKoltugu", y.Ag("Koltuk")); koltuk.Koy(KX, Harita.Zemin(KX, KZ), KZ, 0);
        }

        // ---- Konuşma
        static IEnumerator Konus()
        {
            var k = Kisiler.Al("fikret"); string soz = G.k.modifiye.tiras == 0 ? "Gel gel, koltuk boş, laf bol. Bir yandan ustura bilerim, bir yandan seni." : G.Sec("Koltuk sıcak, dedikodu taze. Hangisinden başlayalım?", "Saçın uzamış. Uzamamış da olabilir, ben hep böyle derim.", "Gel otur. Ustura bileniyor, ben zaten biliyorum."); Ses.Cal("ustura", .7f);
            while (true)
            {
                yield return Konusma.Konus(k, soz, "Tıraş olayım", "Ne var ne yok?", "Beni kime benzettin?", "Kolay gelsin");
                if (Konusma.secim == 0) { yield return Koltuk(); yield break; } if (Konusma.secim == 1) { soz = LAF.Al(); Ses.Cal("ustura", .5f); } else if (Konusma.secim == 2) soz = G.Sec(UNLU); else yield break;
            }
        }
        static IEnumerator Koltuk()
        {
            var k = Kisiler.Al("fikret"); Ac();
            try
            {
                while (s != null) yield return null; if (!kesildi) { Konusma.Balon(() => usta.Yer, G.Sec("Vazgeçmek de bir modeldir, saygı duyarım.", "Olsun, oturduğun yer ısındı."), 2.8f); yield break; }
                bool hizli = Modifiye.Hizli; kes = 1; birik = 0;   // 1: makas
                for (int i = 0; i < 3; i++) { Ses.Cal(sacVar ? "makas" : yuzVar ? "ustura" : "sec"); for (float t = 0; t < (hizli ? .05f : .75f); t += Time.deltaTime) yield return null; if (i == 1) { degisik = false; Oyuncu.GorunusYenile(); } }
                kes = 2; for (int i = 0; i < 2; i++) { Ses.Cal("kolonya"); Oyuncu.n.parla = .3f; Kamera.sars = .1f; if (!hizli) for (int j = 0; j < 12; j++) Oyun.parca.Ekle(Kafa + UnityEngine.Random.insideUnitSphere * .16f, UnityEngine.Random.insideUnitSphere * .8f, .5f, .02f, .12f, new Color32(214, 236, 240, 255), .5f); for (float t = 0; t < (hizli ? .05f : .45f); t += Time.deltaTime) yield return null; }
                kes = 3; var ayna = AynaKur(out var ar, out float yer); for (float t = 0; t < (hizli ? .05f : .45f); t += Time.deltaTime) { float q = 1 - Mathf.Pow(1 - Mathf.Clamp01(t / .45f), 3); ar.anchoredPosition = new Vector2(0, (1 - q) * -yer); yield return null; } ar.anchoredPosition = Vector2.zero; Ses.Cal("iyi", .8f);
                yield return Konusma.Konus(k, yorum, "Eline sağlık usta"); UnityEngine.Object.Destroy(ayna); Konusma.Balon(() => usta.Yer, "Sıhhatler olsun!", 2.4f); atN = 3; atT = 5; atti.Clear();
            }
            finally { Kalk(); }
        }
        static string Yorum() { if (Degisti(KISA)) return SAC[Al(on, KISA)].yorum; if (Degisti(BIYIK)) return on.biyik == 3 ? "Bu bıyık odaya senden önce girer. Selam vermeyi de öğret." : on.biyik == 0 ? "Bıyık gitti, dudağın meydana çıktı. Tanıştırayım." : "Bıyık oturdu. Çay içerken biraz ona da ver."; if (Degisti(SAKAL)) return on.sakal == 0 ? "Pırıl pırıl. Altından çene çıktı, senin miydi bu?" : "Sakal yakıştı. Artık sana yol soran olur."; if (Degisti(RENK)) return "Rengi tuttu. Güneşe çıkınca mahalle gözlük takar."; return "Ceket Terzi İğneci'nin. Camdan uzattı, paça olsa kısaltırdı."; }
        /// El aynası: ortası boş yuvarlak çerçeve; içinden kamera yüzü görür.
        static GameObject AynaKur(out RectTransform r, out float yer)
        {
            if (halka == null) { const int N = 256; var t = new Texture2D(N, N, TextureFormat.RGBA32, true) { wrapMode = TextureWrapMode.Clamp }; var p = new Color32[N * N]; for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { float d = Harita.Hip(x + .5f - N / 2, y + .5f - N / 2), a = Mathf.Clamp01(126.5f - d) * Mathf.Clamp01(d - 107); byte c = (byte)(d < 111 ? 150 : d > 122 ? 205 : 255); p[y * N + x] = new Color32(c, c, c, (byte)(a * 255)); } t.SetPixels32(p); t.Apply(); halka = Sprite.Create(t, new Rect(0, 0, N, N), new Vector2(.5f, .5f), 100); }
            var kok = Arayuz.Kutu(Arayuz.ekranKok, "Ayna"); Arayuz.Doldur(kok); kok.SetAsFirstSibling(); r = Arayuz.Kutu(kok, "Kay"); Arayuz.Doldur(r); float H = Arayuz.boyut.y, cap = Mathf.Min(H * (1 - ALT) * .96f, Arayuz.boyut.x * .9f); yer = H; Color32 agac = Arayuz.H(0x8a5a33);
            var sap = Arayuz.Panel(r, agac, 14, "Sap").rectTransform; sap.anchorMin = sap.anchorMax = new Vector2(.5f, (1 + ALT) / 2); sap.pivot = new Vector2(.5f, 1); sap.anchoredPosition = new Vector2(0, -cap / 2 + 8); sap.sizeDelta = new Vector2(30, 220); var c2 = Arayuz.Kutu(r, "Cerceve"); c2.anchorMin = c2.anchorMax = new Vector2(.5f, (1 + ALT) / 2); c2.sizeDelta = new Vector2(cap, cap); var im = c2.gameObject.AddComponent<Image>(); im.sprite = halka; im.color = agac; im.raycastTarget = false; return kok.gameObject;
        }
        const float ALT = .34f, YAN = .62f;   // YAN: sokak direği kadraja girmesin diye kamera yandan bakar

        // ---- Koltuk ekranı
        static void Ac()
        {
            Kopyala(G.k.gor, on); otur = true; kesildi = degisik = false; kes = 0; Kisiler.sahneKam = false; Oyuncu.hedefYon = null; sagP = altP = 0; eskiSac = G.k.gor.sac; odak = new Vector3(0, .04f, 0); kad = new Vector2(1.1f, .9f); var l = new Sergi.Sekme[5]; for (int i = 0; i < 5; i++) { int k = i; l[i] = new Sergi.Sekme { ikon = IK[i], ad = AD[i], cok = 1, dolu = () => Degisti(k) ? 1 : 0, renk = () => s != null && s.secili == k ? (Color32?)null : Arayuz.CAY }; }
            s = new Sergi("Fikret'in koltuğu", l, Ciz, k => { sK = k; bilT = .1f; s.Don(k == CEKET ? .2f : k == KISA ? .45f : .28f); s.Yenile(); }, () => Sec(sK, (Al(on, sK) + 1) % Cok(sK)), Tamam, () => s = null) { aci = 1.1f }; s.Kur(); s.Sec(0);
        }
        static void Kalk() { otur = false; kes = 0; Oyuncu.ozel = null; if (degisik) { degisik = false; Oyuncu.GorunusYenile(); } Kisiler.sahneKam = true; koltuk.Koy(KX, Harita.Zemin(KX, KZ), KZ, 0); }
        static void Sec(int k, int v)
        {
            if (s == null || v < 0 || v >= Cok(k)) return; bool sek = sK != k; sK = k; s.secili = k; Yaz(on, k, v); Giydir(on); Oyuncu.n.parla = .08f; konT = 1.4f; if (sek) s.Don(k == KISA ? .45f : .28f); s.Yenile();
        }
        /// Görünüşü yalnızca modelde değiştirir; kayıttaki hâl Oyuncu.GorunusYenile() ile döner.
        static void Giydir(KGor q) { degisik = true; var g = Oyuncu.Giyim(q, false, true); var e = Oyuncu.n.Ag; Oyuncu.n.Ag = Insan.Ag(g); if (e != null) UnityEngine.Object.Destroy(e); }
        static void Ciz()
        {
            int k = sK, v = Al(on, k), t = Toplam(), e = Al(G.k.gor, k); bool kis = Arayuz.kisa; string ad = k == KISA ? SAC[Mathf.Max(0, v)].ad + " saç" : k == RENK ? (v < 0 ? "Kendi rengin" : BOYA[v].ad) : k == BIYIK ? (v == 0 ? "Bıyıksız" : BIY[v] + " bıyık") : k == SAKAL ? (v == 0 ? "Sakalsız" : SAK[v] + " sakal") : (v < 0 ? "Kendi ceketin" : UST[v].ad + " ceket");
            s.Ust(ad, Degisti(k) ? G.Tl(FIYAT[k]) : "şimdiki hâlin", Degisti(k) ? (Color32?)Arayuz.MUR : null);
            if (k == RENK || k == CEKET) { var l = k == RENK ? BOYA : UST; s.Hucreler(l.Length, 4, kis ? 44 : 50, i => new Sergi.Hucre { renk = l[i].renk, secili = i == v, takili = i == e }, i => Sec(k, i)); } else s.Hucreler(Cok(k), k == BIYIK ? 4 : 3, kis ? 44 : 50, i => new Sergi.Hucre { ad = k == KISA ? SAC[i].ad : k == BIYIK ? BIY[i] : SAK[i], secili = i == v }, i => Sec(k, i));
            if (t > 0) { string h = ""; for (int i = 0; i < 5; i++) if (Degisti(i)) h += (h == "" ? "" : " · ") + HESAP[i] + " " + FIYAT[i]; if (G.k.para < t) s.Neden(Ikon.nakit, G.Tl(t - G.k.para) + " eksik. Yarım tıraş yapmam: bir kere yaptım, adam şapkacı oldu."); else s.Soz("Hesap: " + h); } else s.Soz(k == CEKET ? "Terzi İğneci'nin emaneti. Satıyorum ama ödünç say." : k == RENK ? "Boya kalıcı. Şaka, bana kadar." : "Seç bakalım. Beğenmezsen parmağını kaldır, eskisi duruyor.");
            s.Alt("Tamamdır", G.Tl(t), t > 0 && G.k.para >= t, Tamam);
        }
        static void Tamam()
        {
            if (s == null) return; int t = Toplam(); if (t == 0 || G.k.para < t) { s.Salla(); return; } var m = G.k.modifiye; kesildi = true; sacVar = Degisti(KISA) || Degisti(RENK); yuzVar = Degisti(BIYIK) || Degisti(SAKAL); yorum = Yorum(); Kopyala(G.k.gor, eski); Kopyala(on, G.k.gor); m.tiras++; G.Para(-t, "Berber Fikret"); if (m.tirasGun != G.k.gun) { m.tirasGun = G.k.gun; G.Itibar(2, "günün tıraşı"); } s.p.Kapat(); G.Kaydet(); Olay.Yay("tiras"); Giydir(eski);   // ödeme ve yeni hâl hemen kayda geçer, makas yalnızca görüntü
        }
        static Vector3 Kafa => new Vector3(KX, Harita.Zemin(KX, KZ) + 1.66f - .88f + OTUR, KZ) + Quaternion.Euler(0, aci * Mathf.Rad2Deg, 0) * new Vector3(0, 0, .04f);

        // ---- Her kare
        public static void Adim(float dt)
        {
            koltuk.Acik = !G.icerde && G.Uzak(KX, KZ) < 90; if (atN > 0) LafAt(dt);
            if (otur) { bool cal = kes == 1 || kes == 2; konT -= dt; bilT -= dt; if (s != null && bilT <= 0) { bilT = 5.5f; Ses.Cal("ustura", .35f); } usta.poz = cal || (bilT > 4.2f && kes == 0) ? Poz.Gard : konT > 0 || kes == 3 ? Poz.Konus : Poz.Bekle; usta.tempo = cal ? 2.4f : 1; usta.yaklas = cal ? .18f : 0; }
            usta.Adim(dt, otur); if (!otur) return; if (s != null) { s.Adim(dt); aci = s.aci; sagP = s.SagPay; altP = s.AltPay; } else { float q = 1 - Mathf.Exp(-dt * 4); aci += Harita.AciFark(aci, kes == 3 ? .12f : .35f) * q; sagP = Mathf.Lerp(sagP, 0, q); altP = Mathf.Lerp(altP, kes == 3 ? ALT : .06f, q); }
            float h = Harita.Zemin(KX, KZ); var don = Quaternion.Euler(0, aci * Mathf.Rad2Deg, 0); Oyuncu.ozel = Poz.Otur; Oyuncu.ozelAyar = new PozAyar { y = OTUR }; Oyuncu.n.t.SetPositionAndRotation(new Vector3(KX, h, KZ), don); Oturt(); Oyuncu.n.Yaz(dt); koltuk.Koy(KX, h, KZ, aci);
            if (kes == 1 && !Modifiye.Hizli) { birik += dt * 42; while (birik > 1) { birik -= 1; Oyun.parca.Ekle(Kafa + new Vector3(G.Ras(-.18f, .18f), G.Ras(.02f, .2f), G.Ras(-.1f, .2f)), new Vector3(G.Ras(-.5f, .5f), G.Ras(0, .7f), G.Ras(-.1f, .6f)), G.Ras(.7f, 1.1f), .03f, .022f, eskiSac.C32(255), 1, 4.2f); } }
            bool ck = s != null && sK == CEKET, yz = s != null && (sK == BIYIK || sK == SAKAL); float w = 1 - Mathf.Exp(-dt * 4); odak = Vector3.Lerp(odak, new Vector3(0, ck ? -.22f : yz ? -.03f : kes == 3 ? .02f : .05f, 0), w); kad = Vector2.Lerp(kad, ck ? new Vector2(1.15f, 1.1f) : yz ? new Vector2(.8f, .62f) : kes == 3 ? new Vector2(.6f, .62f) : new Vector2(.95f, .78f), w);
            Sergi.Kadraj(Kafa + odak, kad.x, kad.y, YAN + Mathf.Sin(G.t * .4f) * .09f, .05f, 2.1f, 48, sagP, altP);
        }
        /// Koltukta oturuş: eller kolçakta, baş kameraya dönük, hafif kıpırtı.
        static void Oturt()
        {
            float t = G.t; T[7] = new Vector3(-1.5f, 0, .1f); T[9] = new Vector3(-1.5f, 0, -.1f); T[8] = T[10] = new Vector3(1.3f, 0, 0); T[1] = new Vector3(-.05f + Mathf.Sin(t * 1.3f) * .012f, 0, 0); T[3] = new Vector3(-.3f, 0, -.16f); T[5] = new Vector3(-.3f, 0, .16f); T[4] = T[6] = new Vector3(-1.05f, 0, 0);
            T[2] = new Vector3(kes == 2 ? -.08f + Mathf.Sin(t * 22) * .03f : .04f, Mathf.Sin(t * .7f) * .07f, kes == 1 ? .1f : Mathf.Sin(t * .5f) * .035f); Insan.Matrisler(T, new Vector3(0, OTUR, 0), Oyuncu.s.m);
        }
        static void LafAt(float dt)
        {
            if ((atT -= dt) > 0 || !G.OyuncuOzgur || G.isAdi != null) return; atT = .5f; foreach (var (id, laf) in ATAN) { var k = Kisiler.Al(id); if (k == null || k.gizli || k.sahipli || atti.Contains(id) || G.Uzak(k.x, k.z) > 5.5f) continue; atti.Add(id); atN--; atT = 9; Konusma.Balon(k, laf, 3); Ses.Mirilti(k.tohum, .8f); return; }
        }

        // ---- Deneme: berber ac | sec <sac|renk|biyik|sakal|ust> <no> | al | kapat | an · Değerler: bacik bonizleme btoplam btiras bayni bsac brenk bbiyik bsakal bust blaf batti
        static void TestKur()
        {
            int Oz() { var g = G.k.gor; return Al(g, 0) + 10 * Al(g, 1) + 100 * g.biyik + 1000 * g.sakal + 10000 * Al(g, 4); }
            Test.Ekle("berber", a => { switch (a[1]) { case "ac": Oyun.Baslat(Kisiler.Sahne(Kisiler.Al("fikret"), Koltuk())); break; case "sec": Sec(Array.IndexOf(ID, a[2]), int.Parse(a[3])); break; case "al": Tamam(); break; case "kapat": s?.p.Kapat(); break; case "an": anK = Oyuncu.n.Ag.vertexCount; anH = Oz(); break; } });
            Test.Deger("bacik", () => otur ? 1 : 0); Test.Deger("bonizleme", () => degisik ? 1 : 0); Test.Deger("btoplam", () => s != null ? Toplam() : 0); Test.Deger("btiras", () => G.k.modifiye.tiras); Test.Deger("bayni", () => Oyuncu.n.Ag.vertexCount == anK && Oz() == anH && !degisik ? 1 : 0); Test.Deger("blaf", () => LAF.Say); Test.Deger("batti", () => atti.Count); for (int i = 0; i < 5; i++) { int k = i; Test.Deger("b" + ID[i], () => Al(G.k.gor, k)); }
        }
    }
}
