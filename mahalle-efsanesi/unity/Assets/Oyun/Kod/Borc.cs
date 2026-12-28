using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Ödenmiş taksit. tur: 0 gününde, 1 erken, 2 geç.
    [Serializable] public class KOdeme { public int g, tutar, tur; public float s; }
    /// gecikme: bu vadenin cezası yazıldı · ek: "bir gün daha" hakkı kullanıldı · mesaj: giden hatırlatmalar (bit) · cevap, motorAd: açılıştaki seçimler · cekildi: motor olduğu yerde kilitli · cekSaat: kilitlendiği an (G.Simdi) · yerinde, kx, kz, kyon: kilitli motorun yeri (yoksa Kadir'in önü)
    [Serializable] public class KBorc
    {
        public int odenen, vade = 3, ceza; public bool cekildi, uyari;
        public bool gecikme, ek; public int mesaj, cevap, motorAd, mazeret, sohbet, ortak, ortakMesaj, otopark, gecN, cekN, kazanc, gider; public bool yerinde; public float cekSaat, kx, kz, kyon; public List<KOdeme> odeme = new List<KOdeme>();
    }

    /// Kumbara Kadir'e borç: açılış, taksit, hatırlatma, gecikme, kumbara kilidi, final.
    /// Her şey saat olayına değil duruma bakılarak denetlenir: uyku ya da yükleme saati atlatsa da hiçbir şey kaçmaz, ceza iki kez yazılmaz.
    public static class Borc
    {
        public const int TAKSIT = 1600, TAKSIT_N = 4, VADE_ARA = 3, VADE_SAAT = 20;
        const int GEC = 150, CEKME = 250, EK = 50, ERKEN = 50, OTOPARK = 25, CEZA_UST = 500; const float CEKME_GEC = 24 - VADE_SAAT + 9;   // vadeden kaç saat sonra kilit takılır (ertesi gün 09.00)
        public static bool Bitti => G.k.borc.odenen >= TAKSIT_N;
        public static bool Gecikti => !Bitti && (G.k.borc.vade < G.k.gun || (G.k.borc.vade == G.k.gun && G.k.saat >= VADE_SAAT));
        public static int KalanGun => G.k.borc.vade - G.k.gun;
        public static int Odenecek => TAKSIT + G.k.borc.ceza;
        /// Vadeye kalan oyun saati (geçtiyse eksi).
        public static float KalanSaat => (G.k.borc.vade - G.k.gun) * 24 + VADE_SAAT - G.k.saat;
        /// Oyuncunun açılışta motora verdiği ad.
        public static string MotorAd => AD[Mathf.Clamp(G.k.borc.motorAd, 0, 2)];
        /// "Bir gün daha ver" istenebilir mi (oyun boyu bir kez, vadeye bir gün kala).
        public static bool Uzatilir => !Bitti && !B.ek && !B.cekildi && KalanGun <= 1;
        static KBorc B => G.k.borc; static Kisi Kd => Kisiler.Al("kadir");

        // ---- Metinler. '*' ile başlayan satırda kumbara şıngırdar.
        static readonly string[] AD = { "Kıymetli", "Şimşek", "Taksit" }, AD_I = { "Kıymetli'yi", "Şimşek'i", "Taksit'i" };
        static readonly string[] CEVAP = { "", "Söz verdin, yazdım. Sözün faizi olmaz, ayıbı olur.", "Bir kereye mahsus bir gün uzatırım, 50 liraya. Kalbim geniş ama tek kişilik.", "Konuşmuyorum, danışıyorum. Senin için \"cebi delik, gözü pek\" dedi." };
        static readonly string[] ILK = { "", "Söz veren adam geldi! Defterde iki satırın var: biri borç, biri söz.", "\"Ya geciksem\" diye soran adam! Cevabı çerçevelettim, duvarda.", "Bereket sana kırgın. \"Kumbarayla mı konuşuyorsun\" yüzüne sorulur mu?" };
        static readonly string[] ODEDI = { "Bir gitti, üç kaldı. Bereket ilk lokmasını yuttu, afiyet olsun.", "İki oldu. Bu sokakta yarıyı bulan ilk kişisin.", "Üç... Elim titredi, kaşeyi ters basıyordum. Bir tane kaldı.", "" };
        static readonly string[] MAZ = { "O martıyı tanırım, bana da simit borcu var. Bir gün sana, bir gün ona.", "Dünü yaşayana yarını veririm. Saatin tamiri senden, duygusu benden.", "Bana da \"iyi çocuk\" dedi. Rüyada kefil oldu, geri dönemem." };
        static readonly string[] MAZ_SON = { "", "Cüzdanı martıdan almışsın, sevindim. Selamımı söyleseydin.", "Saatin yine çalışıyor, takvimin de. Böyle devam.", "Bereket dün rüyama girdi, \"demedim mi ben\" dedi." };
        /// Hatırlatmalar [taksit][bir gün önce, vade sabahı, 3 saat kala, vade anı]: mesaj kısalır, fotoğraf konuşur.
        static readonly string[][] HATIR = {
            new[] { "İyi günler dilerim. Yarın 20.00'de ilk randevumuz var, {0}. (Foto: Bereket, yeni silinmiş, gülümsüyor.)", "Günaydın. Bu akşam 20.00, {0}. Çayı demledim. (Foto: Bereket, takvimin önünde.)", "Üç saat kaldı. (Foto: Bereket, saate bakıyor.)", "\"Eyvah.\" (Foto: Bereket, siyah beyaz.)" },
            new[] { "Rahatsız etmek istemezdim, ediyorum. Yarın ikinci taksit, {0}. (Foto: Bereket, papyonlu.)", "Bugün 20.00, {0}. Papyonu ütüledik. (Foto: ütü.)", "Üç saat. (Foto: papyon, biraz gevşemiş.)", "\"Hımm.\" (Foto: yerde bir papyon.)" },
            new[] { "Sondan bir önceki: yarın, {0}. Duygulanıyorum, belli etmiyorum. (Foto: Bereket, bulanık; el titremiş.)", "Bugün. 20.00. (Foto: mendil.)", "3 saat. (Foto: ikinci mendil.)", "\"Olmadı.\" (Foto: boş mendil kutusu.)" },
            new[] { "Yarın son taksit, {0}. Otuz yıldır bu mesajı yazamamıştım, nasıl biter bilmiyorum. (Foto: Bereket, bavuluyla.)", "Bugün son. (Foto: Bereket, kapıda.)", "3. (Foto: kapı.)", "\"...\" (Foto yok. Telefonu elinden düşürmüş.)" } };
        static readonly string[][] LAF = {
            new[] { "Dün gece Bereket'i tarttım: iki kilo yüz gram, umut dâhil.", "Umudu çıkardım, bir kilo dokuz yüz. Umut ağır şeymiş." },
            new[] { "Bana tefeci diyorlar. Ben yalnızca gülümseyen bir takvimim.", "*Bak, Bereket de güldü. Ya da içinde düğme var." },
            new[] { "Çayı şekersiz içerim. Günde bir küp, yılda 365 küp eder.", "O küplerden bir oda bir salon ev çıkar. Yağmurda erir ama." },
            new[] { "Biri bir kere borcunu bozuk parayla ödedi. Üç gün saydım.", "Hayatımın en güzel üç günüydü." },
            new[] { "Faiz mi? Ayıp o kelime. Biz ona \"dostluk payı\" diyoruz.", "Senin payın sıfır: 6.400 aldın, 6.400 ödersin. Demek seni seviyorum." },
            new[] { "Selam bedava diye herkese veriyorum, sonra deftere yazıyorum.", "Bana dört selam borçlusun. Acelesi yok, taksit yaparız." },
            new[] { "Kilit taktırırken hep özür dilerim. Muharrem \"bana değil motora söyle\" diyor.", "Söyledim. Motor affetti, sahibi hâlâ düşünüyor." },
            new[] { "Rüyamda zengin olmuşum. Sabaha kadar para üstü aradım.", "*Uyanınca Bereket'e sarıldım. Soğuktu ama iyi geldi." },
            new[] { "Hilmi veresiye vermez, ben peşin almam. Aynı sokakta iki ayrı okul.", "Onun talebesi aç, benimki borçlu. Mezuniyet töreni ortak." },
            new[] { "Evlenmeyi düşündüm, davetiyede harf başına para istediler.", "\"Gel\" yazdırdım. Kimse nereye geleceğini anlamadı." },
            new[] { "Emekli olunca dükkânı Bereket'e bırakacağım.", "*Duydun mu? Heyecanlandı. Vergi kısmını henüz söylemedim." } };
        static readonly string[][] ORTAK = {
            new[] { "Tabelayı değiştiriyorum: \"Kumbara ve Ortağı\". Ortağı küçük yazdım, harf parası." },
            new[] { "Bir iş buldum ortak: ikimiz de para koymuyoruz, kârı bölüşüyoruz.", "Kâr yok ama bölüşmesi çok zevkli." },
            new[] { "Sana yeni bir kredi... Şaka şaka. Elim alışkanlıktan deftere gitti." },
            new[] { "*Bereket bomboş, sallayınca ses yok. Geceleri ben şıngırdıyorum, uyusun diye." },
            new[] { "Ortaklar toplantısı her sabah dokuzda. Gündem çay, karar bir çay daha." },
            new[] { "Muharrem işsiz kaldı, seni soruyor. \"Geciktiği günler ne güzeldi\" diyor." },
            new[] { "Düğmeyi çerçevelettim. Çerçeve 40 lira, düğme iki kuruş.", "Hayatımda ilk kez hesap yapmadım. Bir tuhaf oldum, oturdum." } };
        static readonly string[] ORTAK_M = { "Günaydın ortak. Borcun yok, yine de yazdım. (Foto: Bereket, boş ve hafif.)", "Bugün kimse borç sormadı. Sen iyi misin? (Foto: Bereket, pencerede.)", "Tabela geldi: \"Kumbara ve Ort\". Gerisi sığmadı. (Foto: tabela, yarım.)" }; static readonly int[] ORTAK_G = { 1, 3, 6 };
        static readonly string[] MIRIL = { "Bereket, 1.600 artı 1.600? Aferin kızım.", "Üşüdün mü? Şalını getireyim.", "Kim salladı seni? Dürüst ol.", "On kuruş eksik... Yok, buldum, cebimde uyumuş.", "Bu ay hiç kilo almadın, üzülüyorum." };

        // ---- Kurulum
        const float KX = -47.85f, KZ = 4.3f, CX = -51.4f, CZ = 4.9f, MX = -43.6f, MZ = 6.1f;   // kumbara sehpası · zincirli motor · açılışta motorun yeri
        static Nesne kum, zin, kop; static Engel engel; static Nokta kilitN; static Mesh cekiciAg;
        static bool sahne, atla, eskiTest, dur, ozet, odendi, bagli, takili, kalGit; static int soruN; static GameObject atlaDug; static float den, sal, kumEl, kumTers, konfeti, konB, yas, yasB, cekT, tekA, kalT, lafT = 8; static Araba cek;
        public static void Kur()
        {
            var k = Kd; k.konus = Konus; k.etiket = () => Bitti ? "Ortağınla konuş" : B.cekildi ? "Kilidi açtır" : Gecikti ? "Geciken taksidi konuş" : KalanGun <= 0 ? "Bugünkü taksidi konuş" : "Kumbara Kadir'le konuş";
            kum = new Nesne("Kumbara", KumbaraAg()); kum.Koy(KX, Zemin(KX, KZ), KZ, 0); DaireEkle(KX, KZ, .22f, k.y + 1); zin = new Nesne("Zincir", ZincirAg()); kop = new Nesne("CekilenMotor", null); zin.Acik = kop.Acik = false; engel = DaireEkle(CX, CZ, .75f, -999);
            Kisiler.NoktaEkle(kilitN = new Nokta { x = CX, z = CZ + .4f, r = 1.8f, yazi = () => bagli ? "Kilidi yokla" : null, fn = () => { Ses.Cal("zincir"); Arayuz.KisaMesaj(G.Sec("Zincir dört kat. Kadir işini ciddiye alıyor.", "Kilit kumbara biçiminde. Bozuk para atınca açılmıyor, denemişler.", "Battaniye tam oturmuş. Motor senden rahat.")); } });
            Kisiler.NoktaEkle(new Nokta { x = KX, z = KZ, r = 1.05f, yazi = () => "Bereket'i salla", fn = () => { Sallan(1.1f); Konusma.Balon(() => Kd.Yer, G.Sec("Sallama, midesi bulanıyor.", "Yavaş! İçinde duygular var.", "Bir tur daha yaparsan kira yazarım."), 2.6f); } });
            Olay.Dinle("oyunBasladi", o => Basla(o is bool b && b)); Olay.Dinle("para", o => { var h = (Hareket)o; if (h.n > 0) B.kazanc += h.n; else B.gider -= h.n; }); Telefon.meseleler.Add(Mesele);
            void D(string ad, Func<float> f) => Test.Deger(ad, f); D("odenen", () => B.odenen); D("vade", () => B.vade); D("ceza", () => B.ceza); D("cekildi", () => B.cekildi ? 1 : 0); D("gecikti", () => Gecikti ? 1 : 0); D("ek", () => B.ek ? 1 : 0); D("uzat", () => Uzatilir ? 1 : 0); D("odenecek", () => Odenecek); D("bitti", () => Bitti ? 1 : 0); D("ozet", () => ozet ? 1 : 0); D("tanitim", () => G.Isaret("tanitim") ? 1 : 0); D("cevap", () => B.cevap); D("motorad", () => B.motorAd); D("motorvar", () => Motor.Var ? 1 : 0); D("motoryakin", () => Oyuncu.MotorYakin ? 1 : 0); D("borcsahne", () => sahne ? 1 : 0); D("cekici", () => cek != null ? 1 : 0); D("fabrikarengi", () => G.k.motor.renk == Garaj.TIP[0].renk ? 1 : 0); D("kilituzak", () => B.cekildi ? G.Uzak(B.yerinde ? B.kx : CX, B.yerinde ? B.kz : CZ) : -1);
            // borc acilis · atla · ileri (tek satır) · defter · ozet · is raf / is (iş sürüyormuş gibi) · dur (borç denetimini kapatır/açar) · eski <ödenen> (5 taksitli eski kayıt gibi yapar; kayit;yukle ile uyarlanır)
            Test.Ekle("borc", a => { switch (a[1]) { case "acilis": G.k.isaret.Remove("tanitim"); Oyun.Baslat(AcilisSahne()); break; case "atla": Atla(); break; case "ileri": Arayuz.ekranKok.Find("Konusma")?.GetComponent<Button>()?.onClick.Invoke(); break; case "defter": Defter(); break; case "ozet": Ozet(); break; case "is": G.isAdi = a.Length > 2 ? a[2] : null; break; case "dur": dur = !dur; break; case "eski": G.k.uyum = 0; G.k.motor.renk = 0xc8362b; B.odenen = int.Parse(a[2]); break; } });
        }
        static void Basla(bool yeni)
        {
            CekiciSil(); KalabalikSil(); PozGeri(); if (atla) G.test = eskiTest; sahne = atla = ozet = bagli = takili = false; soruN = 0; kumEl = kumTers = konfeti = yas = sal = 0; den = .3f; zin.Acik = kop.Acik = false; kop.Ag = null; engel.ust = -999; G.k.motor.var = true; if (yeni) Motor.Getir(MX, MZ, Mathf.PI / 2);
            if (G.Isaret("tanitim")) return; if (Test.betik) G.IsaretKoy("tanitim"); else Oyun.Baslat(AcilisSahne());   // deneme betiğinde açılış oynamaz (borc acilis ile oynatılır)
        }
        /// Telefon > Defter > Mahalle meseleleri. Tutarı ve tarihi telefon zaten yazıyor; burada yalnızca yapılacak iş var.
        static Satir Mesele()
        {
            if (Bitti) return null; Satir S(string ik, string ad, string alt) => new Satir { ikon = ik, ad = ad, alt = alt, dugme = "Yol", fn = () => { Telefon.Kapat(); Rehber.Git("kadir"); } };
            if (B.cekildi) return S(Ikon.kilit, MotorAd + " kilitli", G.k.motor.tip != 0 ? "Para denkleşince Kadir'e öde, kilidi açtır. O zamana kadar öbür aracın var." : "Raf ve çay işi yaya da olur. Para denkleşince Kadir'e öde, kilidi açtır."); if (Gecikti) return S(Ikon.uyari, "Sabah 9'da kilitçi geliyor", B.ek ? "Ondan önce Kadir'e uğra." : "Ondan önce öde ya da bir gün daha iste."); return Uzatilir ? S(Ikon.takvim, "Kadir'in bir günlük iyiliği", "Sıkışırsan bir kez uzatır, 50 TL yazar.") : null;
        }

        // ---- Zaman: hatırlatma, gecikme, kilit
        static void Ceza(int n) => B.ceza = Mathf.Min(CEZA_UST, B.ceza + n);
        static void Denetle()
        {
            var b = B; if (Bitti) { if (b.ortakMesaj < ORTAK_M.Length && b.odeme.Count > 0 && G.Isaret("borcBitti")) { int g = b.odeme[b.odeme.Count - 1].g + ORTAK_G[b.ortakMesaj]; if (G.k.gun > g || (G.k.gun == g && G.k.saat >= 10)) G.Bildir("Ortağın Kadir", ORTAK_M[b.ortakMesaj++], Ikon.sohbet); } return; }
            if (b.cekildi) { int n = (int)((G.Simdi - b.cekSaat) / 24); while (b.otopark < n) { b.otopark++; int e = b.ceza; Ceza(OTOPARK); if (b.ceza > e && b.ceza >= CEZA_UST) G.Bildir("Kumbara Kadir", "Ceza " + G.Tl(CEZA_UST) + " oldu, burada duruyorum. Daha fazlası Bereket'e ağır gelir.", Ikon.takvim); else if (b.otopark == 1) G.Bildir("Kumbara Kadir", "Motorun iyi. Günlük kilit kirası " + G.Tl(OTOPARK) + ", battaniye hediyem. (Foto: kilit, gülümsüyor.)", Ikon.takvim); } return; }
            float q = KalanSaat; if (q <= 0 && !b.gecikme) { b.gecikme = true; b.gecN++; b.mesaj = 15; Ceza(GEC); if (q > -CEKME_GEC) { G.Bildir("Taksit gecikti: +" + G.Tl(GEC), "Kadir: " + HATIR[b.odenen][3] + " Sabah 9'a kadar ödemezsen kilitçi geliyor.", Ikon.uyari); Ses.Cal("kotu"); } G.Kaydet(); }
            if (q <= -CEKME_GEC) { if (Uygun(q)) Cek(); return; } if (q <= 0) return;
            int a = q <= 3 ? 2 : G.k.gun == b.vade && G.k.saat >= 8 ? 1 : G.k.gun == b.vade - 1 && G.k.saat >= 10 ? 0 : -1; if (a < 0 || (b.mesaj & 1 << a) != 0) return; b.mesaj |= (2 << a) - 1; G.Bildir("Kumbara Kadir", string.Format(HATIR[b.odenen][a], G.Tl(Odenecek)), a == 2 ? Ikon.uyari : Ikon.takvim);
        }
        /// Kilitçi iş, yarış, kavga, buluşma ortasında gelmez; bitmesini bekler.
        static bool Uygun(float q) => G.isAdi == null && !Kavga.aktif && !Yaris.aktif && !IsTaksi.yolcuVar && !Motor.havada && !Kamera.sahnede && Oyuncu.ozel == null && Oyuncu.mod != Mod.Dusme && (G.k.zabita.yildiz < 1 || q < -CEKME_GEC - 1);
        static void Cek() { Garaj.DenemeKes(); if (G.k.motor.tip != 0) { CekYaz(); CekBildir(); return; } YakinKenar(Motor.x, Motor.z, out var p); if (!G.icerde && (Oyuncu.mod == Mod.Motor || G.Uzak(Motor.x, Motor.z) < 26) && Hip(Motor.x - p.x, Motor.z - p.y) < 14) Oyun.Baslat(CekSahne()); else { if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true); CekYaz(); CekBildir(); } }
        static void CekYaz() { var b = B; b.cekildi = true; b.yerinde = G.k.motor.tip == 0; if (b.yerinde) KilitYeri(); kop.Ag = null; b.cekN++; b.cekSaat = G.Simdi; b.otopark = 0; b.mesaj = 15; Ceza(CEKME); Olay.Yay("cekildi"); G.Kaydet(); }
        static void CekBildir() { G.Bildir(MotorAd + " kilitlendi", "Açtırmak için Kadir'e " + G.Tl(Odenecek) + " öde. " + (G.k.motor.tip != 0 ? "O zamana kadar öbür aracınla idare et." : Garaj.Say > 1 ? "Telefondaki Garaj'dan öbür aracını çağırabilirsin." : "O zamana kadar raf ve çay işi yaya da olur."), Ikon.kilit); Ses.Cal("kotu"); }

        // ---- Sahne yardımcıları (Esc ya da "Atla" ile geçilir)
        static void SahneAc() { sahne = true; atla = false; G.kilit = true; G.mesgul++; var d = Arayuz.Dugme(Arayuz.ekranKok, Girdi.mobil ? "Atla" : "Atla (Esc)", Atla, Dt.Normal, null, null, 15); Arayuz.Yer((RectTransform)d.transform, 1, 1, -12, -12, Girdi.mobil ? 84 : 116, 44); atlaDug = d.gameObject; }
        static void SahneKapa() { if (!sahne) return; if (atla) { G.test = eskiTest; Konusma.testSecim.Clear(); } atla = sahne = false; soruN = 0; G.mesgul--; if (atlaDug != null) UnityEngine.Object.Destroy(atlaDug); }
        static void Atla() { if (!sahne || atla) return; atla = true; eskiTest = G.test; G.test = true; if (soruN > 0) Konusma.testSecim.Enqueue(soruN - 1); }
        static IEnumerator Bekle(float sn) { if (G.test) sn *= .2f; for (float t = 0; t < sn && !atla; t += G.dt) yield return null; }
        /// kim: Kisi ya da ad. Atlanıyorsa hiçbir şey göstermez.
        static IEnumerator Soz(object kim, string m, params Secenek[] s) { if (atla) yield break; soruN = s.Length; yield return kim is Kisi k ? Konusma.Konus(k, m, s) : Konusma.Anlat((string)kim, m, s); soruN = 0; }
        static void Kam(Vector3 yer, Vector3 hedef, bool kes = false)
        {
            if (Arayuz.dikey) yer = hedef + (yer - hedef) * 1.4f; float o = Isin(hedef, yer); if (o < 1) yer = Vector3.Lerp(hedef, yer, Mathf.Max(.25f, o - .06f)); yer.y = Mathf.Max(yer.y, Zemin(yer.x, yer.z) + .4f); Kamera.Sahne(yer, hedef); if (kes) Oyun.kam.transform.SetPositionAndRotation(yer, Quaternion.LookRotation(hedef - yer));
        }
        static IEnumerator Gez(Vector3 a, Vector3 ha, Vector3 b, Vector3 hb, float sn) { if (G.test) sn *= .2f; for (float t = 0; t < sn && !atla; t += G.dt) { float q = Yum(0, 1, t / sn); Kam(Vector3.Lerp(a, b, q), Vector3.Lerp(ha, hb, q), true); yield return null; } }
        static void KamKonus(bool kes = false) { var k = Kd; float dx = k.x - Oyuncu.x, dz = k.z - Oyuncu.z, l = Mathf.Max(.01f, Hip(dx, dz)), a = dx / l, b = dz / l; Kam(V(Oyuncu.x - a * 1.7f + b * 1.2f, k.y + 1.9f, Oyuncu.z - b * 1.7f - a * 1.2f), V(k.x - a * .25f, k.y + 1.34f, k.z - b * .25f), kes); }
        static void KamKumbara() { float y = Kd.y; Kam(V(KX - .15f, y + 1.4f, KZ + 1.75f), V(KX + .28f, y + 1.06f, KZ)); }
        static void Sallan(float sn = .8f) { sal = sn; Ses.Cal("kumbara", 1, kum.Yer); Ses.Cal("para", .35f, kum.Yer); }
        static void SahneBitir() { Oyuncu.ozel = null; Oyuncu.hedefYon = null; G.kilit = false; Kamera.SahneBit(); SahneKapa(); }

        // ---- Açılış
        static IEnumerator AcilisSahne()
        {
            SahneAc(); var k = Kd; float y = k.y; Oyuncu.Isinla(-46.3f, 6.1f, Mathf.PI); Motor.Getir(MX, MZ, Mathf.PI / 2); Oyuncu.hedefYon = Mathf.Atan2(k.x - Oyuncu.x, k.z - Oyuncu.z); var m = V(MX, y, MZ); Ses.Cal("basla");
            yield return Gez(m + V(2.5f, .6f, 1.7f), m + V(.2f, .55f, 0), m + V(-.4f, 1.3f, 3.6f), m + V(-1.2f, .85f, -.6f), 2.4f); KamKonus(true);
            yield return Soz(k, "Hayırlı olsun! Anahtar sende, defter bende. Motor yakıştı, borç da yakışır.");
            if (!atla) { KamKumbara(); Sallan(1.4f); } yield return Soz(k, "6.400 lira, dört taksit: 1.600'er. Küsurat çıkmayınca kumbaram Bereket sevinçten şıngırdıyor.");
            KamKonus(); yield return Soz(k, "İlk taksit 3. gün, saat 20.00. 20.01'i sevmem; o dakika benden bir şey saklıyor.");
            yield return Soz(k, "Gecikirsen kızmam, 150 lira kadar üzülürüm. Sabah 9'da hâlâ üzgünsem motora kumbara kilidi taktırırım.", "Günü gününe öderim.", "Ya bir gün geciksem?", "Sen kumbarayla mı konuşuyorsun?");
            if (!atla) { B.cevap = Konusma.secim + 1; if (B.cevap == 3) { KamKumbara(); Sallan(); } yield return Soz(k, CEVAP[B.cevap]); KamKonus(); }
            yield return Soz(k, "Deftere \"mavi motor\" yazamam, gücenir. Adı ne olsun?", AD[0], AD[1], AD[2]); if (!atla) { B.motorAd = Konusma.secim; Konusma.Balon(() => Kd.Yer, AD_I[B.motorAd] + " üşütme! İş lazımsa Bakkal Hilmi'ye uğra.", 5); }
            G.IsaretKoy("tanitim"); SahneBitir(); Kamera.yaw = Mathf.Atan2(MX - Oyuncu.x, MZ - Oyuncu.z); Kamera.egim = .2f; G.Bildir("Motor senin, borç da", "İlk taksit 3. gün saat 20.00: " + G.Tl(TAKSIT) + ". Hesabın telefondaki Defter'de.", Ikon.motor); G.Kaydet();
        }

        // ---- Kadir'le konuşma
        static string Selam()
        {
            var b = B; int eksik = Odenecek - G.k.para; string od = G.Tl(Odenecek), yol = " Eksiğin " + G.Tl(eksik) + "; Hilmi'nin rafı, Emin'in tepsisi yaya işi.";
            if (Bitti) return G.Sec("Ortak! Gel, sana borç yazamıyorum, elim boşta kaldı.", "Yüzün ak, defterin beyaz. Bakmaya kıyamıyorum.", "Senin gibisi otuz yılda bir geldi. O da sendin.");
            if (b.cekildi) return eksik > 0 ? MotorAd + " kilitli ama üstünü örttüm." + yol : G.Sec("Anahtar cebimde, ısınıyor. " + od + " ver, kilidi açtırayım; battaniye sende kalsın.", "Zincir biraz fazla oldu, indirimdeydi. " + od + " gelince hepsini söktürürüm.");
            if (Gecikti) return (b.cevap == 1 ? "\"Günü gününe\" demiştin, altını çizmiştim. " : "Geldin ya, gerisi rakam. ") + "Gecikmesiyle " + od + ".";
            if (KalanGun <= 0) return eksik > 0 ? "Bugün son gün, saat 20.00." + yol : G.Sec("Bugün o gün. Gömleğimi ütüledim, Bereket'in de tozunu aldım.", "Saat 20.00'ye kadar buradayım. Sonra da buradayım ama yüzüm düşük.");
            if (KalanGun == 1) return G.Sec("Yarın 20.00. Ben acele ettirmem, takvim ettirir.", "Bereket bu gece heyecandan uyumaz. Kapağını aralık bırakıyorum, hava alsın.");
            if (b.cevap > 0 && !G.Isaret("kadirIlk")) { G.IsaretKoy("kadirIlk"); return ILK[b.cevap]; }
            return G.Sec("Hoş geldin. Bereket seni sordu; yani ben sordum, o onayladı.", "Oturmuş kuruş ayırıyordum. Kuruş kalktı ama alışkanlık işte.", "Sıradaki taksit " + b.vade + ". gün, 20.00. Şimdilik rahatız, rahatlık ücretsiz.");
        }
        static IEnumerator Konus()
        {
            var k = Kd; var b = B; if (Bitti && !G.Isaret("borcBitti")) { yield return Final(k); yield break; } string m = Selam(); bool laf = false;
            while (true)
            {
                int od = Odenecek; var l = new List<Secenek>(); var f = new List<int>(); void Ekle(int n, Secenek s) { f.Add(n); l.Add(s); }
                if (!Bitti) Ekle(1, new Secenek(b.cekildi ? "Borcu öde, kilidi açtır" : b.odenen + 1 + ". taksidi öde", G.Tl(od), G.k.para < od - (!b.cekildi && KalanGun >= 1 ? ERKEN : 0))); if (Uzatilir) Ekle(2, new Secenek("Bir gün daha ver", "+" + G.Tl(EK))); Ekle(3, Bitti ? "Özete bakalım" : "Defteri görelim"); if (l.Count < 3 && !laf) Ekle(4, "İki laf edelim"); Ekle(0, Bitti ? "Görüşürüz ortak" : "Sonra uğrarım");
                yield return Konusma.Konus(k, m, l.ToArray()); int c = f[Mathf.Clamp(Konusma.secim, 0, f.Count - 1)];
                if (c == 0) yield break;
                if (c == 1) { yield return Ode(k); if (odendi) yield break; m = "Olsun, vazgeçmek de bir hesaptır. Başka?"; }
                if (c == 2) { yield return Uzat(k); if (b.ek) yield break; m = "Peki, bir gün cebimde dursun. Başka?"; }
                if (c == 3) { var p = Bitti ? Ozet() : Defter(); while (p.acik) yield return null; m = "Yazım güzeldir, bilirim. Başka?"; }
                if (c == 4) { yield return Laf(k); laf = true; m = "Neyse, işine bakalım."; }
            }
        }
        static IEnumerator Laf(Kisi k) { var b = B; var l = Bitti ? ORTAK[b.ortak++ % ORTAK.Length] : LAF[b.sohbet++ % LAF.Length]; foreach (var s in l) { bool z = s[0] == '*'; if (z) { KamKumbara(); Sallan(1); } else KamKonus(); yield return Konusma.Konus(k, z ? s.Substring(1) : s); } KamKonus(); }
        static IEnumerator Uzat(Kisi k)
        {
            var b = B; yield return Konusma.Konus(k, "Bir gün mü? Bereket'e bir sebep söylemem lazım, boş laf sevmez.", "Cüzdanımı martı kaptı.", "Saatim durmuş, hâlâ dünü yaşıyorum.", "Bereket rüyamda \"acele etme\" dedi.", "Vazgeçtim."); int c = Konusma.secim; if (c > 2) yield break;
            b.ek = true; b.mazeret = c + 1; b.vade++; b.gecikme = false; Ceza(EK); b.mesaj = KalanGun >= 1 ? 1 : 3; G.Kaydet(); KamKumbara(); Sallan(1.2f); yield return Konusma.Konus(k, MAZ[c]); KamKonus(); yield return Konusma.Konus(k, "Yeni vade " + b.vade + ". gün, 20.00; " + G.Tl(Odenecek) + ". Bir daha isteme, bu iyilikten bende bir taneydi.");
        }
        static IEnumerator Ode(Kisi k)
        {
            var b = B; odendi = false; bool cekik = b.cekildi, gec = cekik || Gecikti, erken = !gec && KalanGun >= 1; int t = Odenecek, itb = cekik ? 5 : gec ? 10 : 25, n = b.odenen; if (n == TAKSIT_N - 1) itb = 0;
            if (erken)
            {
                if (Test.betik && Konusma.testSecim.Count == 0) Konusma.secim = 0; else yield return Konusma.Konus(k, "Erken geldin, gözüm doldu. Elli lira mı düşeyim, mahalleye iyi laf mı yayayım?", new Secenek("Elli lirayı düş", G.Tl(t - ERKEN)), new Secenek("İyi laf yay", "+15 itibar", G.k.para < t), "Vazgeçtim");
                if (Konusma.secim == 2) yield break; if (Konusma.secim == 0) t -= ERKEN; else itb += 15;
            }
            if (G.k.para < t) yield break; KamKumbara(); yield return Bekle(.35f); for (int i = 0; i < 9; i++) { Bozuk(Oyuncu.Yer + V(0, 1.12f, 0) + (k.Yer - Oyuncu.Yer).normalized * .35f, V(KX, k.y + 1.1f, KZ), .5f); if (i > 1) Sallan(.35f); yield return Bekle(.1f); }
            G.Para(-t, n + 1 + ". taksit" + (b.ceza > 0 ? " ve gecikmesi" : "")); b.odeme.Add(new KOdeme { g = G.k.gun, s = G.k.saat, tutar = t, tur = gec ? 2 : erken ? 1 : 0 }); b.odenen++; b.ceza = b.mesaj = b.otopark = 0; b.gecikme = false; b.vade = Mathf.Max(b.vade, G.k.gun) + VADE_ARA; if (cekik) { b.cekildi = b.yerinde = false; CekiciSil(); kop.Acik = false; if (G.k.motor.tip == 0) Motor.Getir(Kis(Oyuncu.x + 1.7f, -50, -42), 6.6f, Mathf.PI / 2); }
            if (itb > 0) G.Itibar(itb, erken ? "Erken taksit" : "Taksit"); Ses.Cal("iyi"); Olay.Yay("taksit", b.odenen); if (cekik) Olay.Yay("geriAlindi"); G.Kaydet(); odendi = true; yield return Bekle(.4f);
            { var p = Defter(n); bool ge = false; p.tus = _ => ge = true; var d = p.kok.gameObject.AddComponent<Button>(); d.transition = Selectable.Transition.None; d.onClick.AddListener(() => ge = true); yield return KaseVur(p); float q = 0, u = G.test ? .2f : 1.7f; while (q < u && !ge && p.acik) { q += Time.deltaTime; yield return null; } p.Kapat(); }
            if (Bitti) { yield return Final(k); yield break; } KamKonus(); if (b.mazeret > 0 && !G.Isaret("mazeret")) { G.IsaretKoy("mazeret"); yield return Konusma.Konus(k, MAZ_SON[b.mazeret]); }
            yield return Konusma.Konus(k, (cekik ? "Muharrem kilidi açtı, " + MotorAd + " yanında. Battaniye sende kalsın." : ODEDI[n]) + " Sıradaki " + b.vade + ". gün, 20.00.");
        }
        static void Bozuk(Vector3 a, Vector3 b, float s) { var v = (b - a) / s; v.y += 4.5f * s; Oyun.parca.Ekle(a, v * (1 + .2f * s), s, .05f, .05f, Arayuz.SARI, 1, 9); }

        // ---- Defter, kaşe, özet
        static RectTransform kase;
        /// Borç defteri penceresi. yeni ≥ 0: o satırın kaşesi sonradan vurulur (KaseVur).
        public static Pencere Defter(int yeni = -1)
        {
            var b = B; var p = Arayuz.PencereAc("Kadir'in defteri", yeni < 0, 540); kase = null; Arayuz.Metin(p.ic, MotorAd + ", " + G.Tl(TAKSIT * TAKSIT_N) + ", dört taksit", 16, Arayuz.SOLUK);
            for (int i = 0; i < TAKSIT_N; i++)
            {
                Arayuz.Olcu(Arayuz.Panel(p.ic, Arayuz.H(0xd9c79d), 0, "Cizgi"), -1, 1); var r = Arayuz.Kutu(p.ic, "Taksit"); Arayuz.Yatay(r, 10); Arayuz.Olcu(r, -1, Arayuz.kisa ? 38 : 44); bool od = i < b.odenen, sira = i == b.odenen; var o = i < b.odeme.Count ? b.odeme[i] : null; Color32 rk = od || sira ? Arayuz.MUR : Arayuz.SOLUK;
                Arayuz.Olcu(Arayuz.Metin(r, (i + 1).ToString(), 20, od || sira ? Arayuz.PET : Arayuz.SOLUK, Arayuz.baslik, TextAnchor.MiddleCenter), 24); var y = Arayuz.Kutu(r, "Yazi"); Arayuz.Dikey(y, 0); Arayuz.Olcu(y, -1, -1, 1);
                Arayuz.Metin(y, od ? G.Tl(o?.tutar ?? TAKSIT) : sira && b.ceza > 0 ? G.Tl(TAKSIT) + " + " + b.ceza : G.Tl(TAKSIT), 17, rk, Arayuz.kalin); Arayuz.Metin(y, od ? (o != null ? o.g + ". gün, " + G.SaatYaz(o.s) : "Ödendi") : sira && b.cekildi ? "Motor kilitte bekliyor" : sira && Gecikti ? "Gecikti" : b.vade + (i - b.odenen) * VADE_ARA + ". gün, saat 20.00'ye kadar", 14, sira && Gecikti ? Arayuz.KIR : Arayuz.SOLUK);
                if (od) { int t = o?.tur ?? 0; Color32 c = t == 1 ? Arayuz.YES : t == 2 ? Arayuz.KIR : Arayuz.PET2; var k = Arayuz.Kutu(r, "Kase"); Arayuz.Olcu(k, 112, 32); Arayuz.Doldur(Arayuz.Panel(k, c, 7).rectTransform); Arayuz.Doldur(Arayuz.Panel(k, Arayuz.KAGIT, 5).rectTransform, 2.5f, 2.5f, 2.5f, 2.5f); Arayuz.Doldur(Arayuz.Metin(k, t == 1 ? "ERKEN" : t == 2 ? "GEÇ OLDU" : "ÖDENDİ", 14, c, Arayuz.baslik, TextAnchor.MiddleCenter).rectTransform); k.localRotation = Quaternion.Euler(0, 0, i % 2 == 0 ? -5 : 4); if (i == yeni) { kase = k; k.gameObject.AddComponent<CanvasGroup>().alpha = 0; } }
                else if (sira) Arayuz.Metin(r, "Sırada", 15, Arayuz.CAY2, Arayuz.kalin, TextAnchor.MiddleRight).horizontalOverflow = HorizontalWrapMode.Overflow;
            }
            if (!Arayuz.kisa) Arayuz.Metin(p.ic, b.cekN > 0 ? "Not: Kilit parasını yazarken elim titredi." : b.gecN > 0 ? "Not: Gecikti ama geldi. Gelmeyenler var." : b.ek ? "Not: Bir gün uzattım. Bereket biliyor." : b.cevap == 1 ? "Not: \"Günü gününe\" dedi. Altı çizili." : "Not: Kalem benim, borç onun.", 15, Arayuz.SOLUK); p.Yenile(); return p;
        }
        static IEnumerator KaseVur(Pencere p)
        {
            if (kase == null) yield break; var k = kase; var g = k.GetComponent<CanvasGroup>(); yield return Bekle(.4f); for (float t = 0; t < 1; t += Time.deltaTime / .14f) { if (k == null) yield break; float s = Mathf.Lerp(2.8f, 1, t * t); k.localScale = V(s, s, 1); g.alpha = t; yield return null; }
            if (k == null) yield break; k.localScale = Vector3.one; g.alpha = 1; Ses.Cal("kase"); Kopru.Titret(45); for (float t = 0; t < 1; t += Time.deltaTime / .22f) { if (!p.acik) yield break; p.kutu.anchoredPosition = V(Mathf.Sin(t * 30) * 5 * (1 - t), -6 * (1 - t), 0); yield return null; } if (p.acik) p.kutu.anchoredPosition = default;
        }
        /// Borç bitince açılan oynanış özeti (Kadir'den sonra da bakılır).
        public static Pencere Ozet()
        {
            var b = B; var k = G.k; var q = k.is_; ozet = true; var p = Arayuz.PencereAc("Borç bitti", true, 660, () => ozet = false);
            var r = Arayuz.Panel(p.ic, Arayuz.PET, 12, "Ruhsat").rectTransform; Arayuz.Dikey(r, 0, 18, Arayuz.kisa ? 8 : 12); Arayuz.Metin(r, "Motor ruhsatı", 14, Arayuz.KAGIT2); Arayuz.Metin(r, MotorAd, 25, Arayuz.SARI, Arayuz.baslik); Arayuz.Metin(r, "Sahibi: " + G.RUTBE[G.Rutbe(k.itibar)].ad + ". Borcu: yok.", 16, Arayuz.KREM);
            var l = new[] { (k.gun.ToString(), "gün sürdü"), (G.Tl(b.kazanc), "kazandın"), (G.Ondalik(k.rekor.teker) + " sn", "en uzun tek teker"), (G.Sayi(Mathf.RoundToInt(k.rekor.drift)), "en iyi drift puanı"), (q.raf.ToString(), "raf dizdin"), (q.cay.ToString(), "tepsi taşıdın"), (q.taksi.ToString(), "yolcu götürdün"), (b.cekN > 0 ? b.cekN.ToString() : b.gecN.ToString(), b.cekN > 0 ? "kez kilitlendi" : "kez geciktin") }; int sut = Arayuz.dikey ? 2 : 4;
            for (int i = 0; i < l.Length; i += sut) { var s = Arayuz.Kutu(p.ic, "Sira"); Arayuz.Yatay(s, 8).childForceExpandWidth = true; for (int j = i; j < i + sut; j++) { var h = Arayuz.Panel(s, Arayuz.KAGIT2, 9, "Hucre").rectTransform; Arayuz.Dikey(h, 0, 11, Arayuz.kisa ? 6 : 9); Arayuz.Olcu(h, 10, -1, 1); Arayuz.Metin(h, l[j].Item1, 18, Arayuz.PET, Arayuz.baslik); Arayuz.Metin(h, l[j].Item2, 14, Arayuz.SOLUK); } }
            if (!Arayuz.kisa) Arayuz.Metin(p.ic, "Kadir'in notu: Düğme bende kaldı, helal et.", 15, Arayuz.SOLUK); Arayuz.Dugme(p.ic, "Mahalleye dön", p.Kapat, Dt.Ana); p.Yenile(); return p;
        }

        // ---- Kilit sahnesi: Muharrem gelir, motoru kaldırıma çektirip kumbara kilidini takar, boş döner
        static void CekiciSil() { cek?.Sil(); cek = null; }
        static void KopKoy(Vector3 p, Quaternion q, float dt) { kop.Acik = true; if (kop.Ag == null) kop.Ag = Garaj.KadirinAgi(); kop.t.SetPositionAndRotation(p, q); Arac.MotorKemik(kop.m, Quaternion.identity, 0, 0); kop.Yaz(dt); }
        /// Kilitli motorun yeri: yoldaysa en yakın kaldırıma alınır, trafiğin içinde kalmaz.
        static void KilitYeri()
        {
            var b = B; float x = Motor.x, z = Motor.z, yon = Motor.yon; for (int i = 0; i < 3 && YolUzak(x, z) < YOL + .5f; i++) { var e = YakinKenar(x, z, out var p); if (e.yatay) { z = p.y + (z >= p.y ? 1 : -1) * (YOL + 1.1f); yon = z >= p.y ? Mathf.PI / 2 : -Mathf.PI / 2; } else { x = p.x + (x >= p.x ? 1 : -1) * (YOL + 1.1f); yon = x >= p.x ? Mathf.PI : 0; } }   // kilit ve baba hep yol tarafında
            Carp(ref x, ref z, .75f, Zemin(x, z) + .3f); b.kx = x; b.kz = z; b.kyon = yon;
        }
        static void CekiciKoy(Vector3 p, float yon, float v, float yunus) { float s = Mathf.Sin(yon) * 1.4f, c = Mathf.Cos(yon) * 1.4f, h1 = Yuk(p.x + s, p.z + c), h0 = Yuk(p.x - s, p.z - c); cek.x = p.x; cek.z = p.z; cek.y = (h0 + h1) / 2 + .05f; cek.yon = yon; cek.v = v; cek.n.t.SetPositionAndRotation(V(p.x, cek.y, p.z), Quaternion.Euler(-Mathf.Atan2(h1 - h0, 2.8f) * Mathf.Rad2Deg, yon * Mathf.Rad2Deg, 0)); tekA += v * G.dt / .31f; Arac.ArabaKemik(cek.n.m, "kamyonet", 0, tekA, yunus, 0); cek.n.Yaz(G.dt); }
        static void Toz(Vector3 p, int n) { for (int i = 0; i < n; i++) Oyun.parca.Ekle(p + V(G.Ras(-.5f, .5f), .1f, G.Ras(-.5f, .5f)), V(G.Ras(-1, 1), G.Ras(.2f, .9f), G.Ras(-1, 1)), .8f, .12f, .4f, Arayuz.H(0xcbb893), .45f); }
        static IEnumerator CekSahne()
        {
            SahneAc(); Ses.Cal("dut"); float t = 0; if (Oyuncu.mod == Mod.Motor) Arayuz.KisaMesaj("Kilitçi selektör yapıyor, kenara yanaşıyorsun.");
            while (Oyuncu.mod == Mod.Motor && (Mathf.Abs(Motor.hiz) > .5f || Motor.havada) && t < 4) { t += G.dt; float f = Mathf.Exp(-3.2f * G.dt); Motor.hiz *= f; Motor.vx *= f; Motor.vz *= f; yield return null; } if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true);
            var M = V(Motor.x, Zemin(Motor.x, Motor.z), Motor.z); var mq = Quaternion.Euler(0, Motor.yon * Mathf.Rad2Deg, 8); CekYaz(); KopKoy(M, mq, 0);   // durum hemen yazıldı; bundan sonrası yalnızca görüntü
            // kilitçinin yolu: motor yoldaysa öbür şeritten, kaldırımdaysa yakın şeritten gelir
            var e = YakinKenar(M.x, M.z, out var p); bool h = e.yatay; float of = h ? M.z - p.y : M.x - p.x, sr = Mathf.Abs(of) < YOL ? (of >= 0 ? -1.9f : 1.9f) : Mathf.Sign(of) * 1.9f; var eks = V(p.x, 0, p.y); var D = h ? V(sr < 0 ? 1 : -1, 0, 0) : V(0, 0, sr > 0 ? 1 : -1); float Boy(Vector3 d) { float u = 6; while (u < 32 && YolUzak(eks.x + d.x * (u + 2), eks.z + d.z * (u + 2)) < .5f) u += 2; return u; }
            if (Boy(-D) < 14 && Boy(D) > Boy(-D)) D = -D; float L = Boy(-D), L2 = Boy(D), yon = Mathf.Atan2(D.x, D.z), v = 0, uz = -L; Vector3 T = eks + (h ? V(0, 0, sr) : V(sr, 0, 0)) + D, n = V(M.x - T.x, 0, M.z - T.z), ust = Vector3.up; n -= D * Vector3.Dot(n, D); n = n.sqrMagnitude < .01f ? Vector3.Cross(ust, D) : n.normalized;
            cek = Trafik.Ozel("kamyonet", 0xf2b91f, T.x - D.x * L, T.z - D.z * L, yon); cek.n.Ag = cekiciAg ??= CekiciAg(); CekiciKoy(T - D * L, yon, 0, 0);
            if (G.Uzak(M.x, M.z) < 10) { float ox = B.kx + D.x * 1.7f, oz = B.kz + D.z * 1.7f; Carp(ref ox, ref oz, .32f, M.y + .3f); Oyuncu.Isinla(ox, oz, Mathf.Atan2(-D.x - n.x * .4f, -D.z - n.z * .4f));   // kaldırımda, kilitlenecek yerin yanında
            } Oyuncu.hedefYon = Mathf.Atan2(T.x - D.x * 9 - Oyuncu.x, T.z - D.z * 9 - Oyuncu.z);
            Kam(M + n * 2.3f + D * 4.4f + ust * 1.5f, M - D * 5 + ust * .9f, true); while (uz < -.02f && !atla) { v = Mathf.Min(10, Mathf.Sqrt(9 * -uz) + .3f); uz = Mathf.Min(0, uz + v * G.dt); CekiciKoy(T + D * uz, yon, v, v < 9 && v > 1 ? .025f : 0); KopKoy(M, mq, G.dt); yield return null; } CekiciKoy(T, yon, 0, 0);
            Ses.Cal("dut", .8f, T); Oyuncu.hedefYon = Mathf.Atan2(T.x - Oyuncu.x, T.z - Oyuncu.z); Kam(M + n * 2.1f - D * 4.9f + ust * 2.1f, (M + T) / 2 + ust * 1.2f - D * .4f); int c = 0; const string MU = "Kilitçi Muharrem", MS = "Kusura bakma abim, emir Kadir Bey'den. \"İncitme, üstünü de ört\" dedi. Bir yere gitmiyor, burada duracak.";
            if (Test.betik && Konusma.testSecim.Count == 0) yield return Soz(MU, MS); else { yield return Soz(MU, MS, "Ört bari, sabahları üşüyor.", "Yedek anahtarı var mı?"); c = Konusma.secim; }
            Oyuncu.ozel = Poz.Sersem; var K = V(B.kx, Zemin(B.kx, B.kz), B.kz); var kq = Quaternion.Euler(0, B.kyon * Mathf.Rad2Deg, 0); float sn = G.test ? .4f : 1.5f; Ses.Cal("dut", .4f, T); if (!atla) Kam(Vector3.Lerp(K, T, .62f) - D * 3.4f + ust * 1.8f, K * .6f + M * .4f + ust * .6f, true);
            for (float q = 0; q < 1 && !atla; q += G.dt / sn) { float a = Yum(0, .9f, q); var g = Vector3.Lerp(M, K, a); g.y = Zemin(g.x, g.z) + Mathf.Abs(Mathf.Sin(q * 16)) * .04f * (1 - q); KopKoy(g, Quaternion.Slerp(mq, kq, a) * Quaternion.Euler(0, 0, Mathf.Sin(q * 24) * 5 * (1 - q)), G.dt); yield return null; }
            KopKoy(K, kq, G.dt); takili = true; Ses.Cal("zincir", 1, K); Kopru.Titret(35); Toz(K, 10); if (!atla) { Kam(K - n * 1.9f - D * 2.2f + ust * 1.3f, K + D * .3f + ust * .6f, true); yield return Bekle(.9f); Konusma.Balon(() => cek != null ? cek.Yer : T, c == 1 ? "Var abim, o da Kadir Bey'de!" : "Örttüm abim, gidonunu da sardım!", 3.4f); yield return Bekle(.7f); }
            Oyuncu.ozel = Poz.El; var ky = M + n * 1.7f - D * 3.4f + ust * 1.75f; Kam(ky, T + ust * 1.1f, true); yield return Bekle(.5f); Ses.Cal("dut", .8f, T); v = uz = 0; while (uz < L2 && !atla) { v = Mathf.Min(9, v + 3.4f * G.dt); uz += v * G.dt; CekiciKoy(T + D * uz, yon, v, v < 8 ? -.02f : 0); Oyuncu.hedefYon = Mathf.Atan2(cek.x - Oyuncu.x, cek.z - Oyuncu.z); Kam(ky, cek.Yer + ust * 1.1f); yield return null; }
            takili = false; cekT = 0; SahneBitir(); Kamera.yaw = yon; CekBildir();
        }

        // ---- Final
        class Komsu { public Nesne n; public Iskelet s; public float x, y, z, yon; public int yan; public Poz p; } static readonly List<Komsu> kal = new List<Komsu>(); static readonly List<(Kisi k, Poz p)> eski = new List<(Kisi, Poz)>();
        static readonly Color32[] RENK = { Arayuz.KIR, Arayuz.SARI, Arayuz.YES, Arayuz.PET2, Arayuz.KREM, Arayuz.CAY };
        static void KalabalikSil() { foreach (var q in kal) q.n.Sil(); kal.Clear(); kalGit = false; }
        static void PozGeri() { foreach (var (k, p) in eski) k.poz = p; eski.Clear(); }
        static void Topla()
        {
            KalabalikSil(); var r = new Zar(4117); for (int i = 0; i < 10; i++) { int q = i % 2 == 0 ? 1 : -1, j = i / 2; float x = -46.7f + (q > 0 ? 3.3f + j * .78f : -2.9f - j * .8f), z = 4.55f + (j + (q > 0 ? 0 : 1)) % 2 * 1.15f; var s = new Iskelet(); kal.Add(new Komsu { s = s, n = new Nesne("Komsu", Insan.Ag(Insan.Mahalleli(r, i)), s.m), x = x, z = z, y = Zemin(x, z), yon = Mathf.Atan2(-46.7f - x, 6.4f - z), yan = q, p = i % 3 == 0 ? Poz.Dans : i % 3 == 1 ? Poz.El : Poz.Konus }); }
            foreach (var k in Kisiler.hepsi.Values) if (k.id != "kadir" && !k.sahipli && Hip(k.x + 47, k.z - 5) < 34) { eski.Add((k, k.poz)); k.poz = eski.Count % 2 == 0 ? Poz.El : Poz.Dans; }
        }
        static IEnumerator Final(Kisi k)
        {
            SahneAc(); float y = k.y; var ky = V(Oyuncu.x - k.x, 0, Oyuncu.z - k.z).normalized; Vector3 yuz = k.Yer + V(0, 1.6f, 0), sag = V(ky.z, 0, -ky.x); KamKonus(); yield return Soz(k, "Dördüncü taksit... Dur, bir daha sayayım. Dört. Bitti mi yani?");
            yas = 99; Kam(yuz + ky * 1.35f + sag * .35f + V(0, .12f, 0), yuz, true); yield return Soz(k, "Ağlamıyorum, gözüme bozukluk kaçtı. Otuz yıldır bu defteri sonuna getiren olmadı.");
            k.poz = Poz.Kucak; Kam(k.Yer + ky * 2.6f + sag * 1.2f + V(0, 1.75f, 0), k.Yer + V(0, 1.15f, 0) + ky * .3f); for (float q = 0; q < 1 && !atla; q += G.dt / (G.test ? .1f : .6f)) { kumEl = Yum(0, 1, q); yield return null; } kumEl = 1; yield return Soz(k, "Gel kızım Bereket, vakit geldi. Derin nefes al, ver. Ver dedim.");
            for (float q = 0; q < 1 && !atla; q += G.dt / (G.test ? .1f : .45f)) { kumTers = Yum(0, 1, q); yield return null; } kumTers = 1; for (int i = 0; i < 26 && !atla; i++) { var c = kum.t.TransformPoint(kum.m[1].MultiplyPoint3x4(V(0, 1.07f, 0))); for (int j = 0; j < 3; j++) Oyun.parca.Ekle(c, V(G.Ras(-.9f, .9f), G.Ras(-.4f, .5f), G.Ras(-.9f, .9f)), .7f, .05f, .05f, Arayuz.SARI, 1, 8); sal = .3f; if (i % 3 == 0) Ses.Cal("para", .7f, c); yield return Bekle(.06f); }
            if (!G.Isaret("borcBitti")) { G.IsaretKoy("borcBitti"); G.Para(200, "Bereket'in içinden"); G.Itibar(150, "Borç bitti"); G.Kaydet(); }
            for (float q = 0; q < 1 && !atla; q += G.dt / (G.test ? .1f : .7f)) { kumTers = 1 - Yum(0, .6f, q); kumEl = 1 - Yum(.4f, 1, q); yield return null; } kumTers = kumEl = 0; k.poz = Poz.Bekle; yield return Soz(k, "200 lira ile bir düğme çıktı. Lira senin, düğme bana hatıra.");
            Topla(); konfeti = 9; Ses.Cal("alkis"); Ses.Cal("unvan"); Kopru.Titret(120); Oyuncu.ozel = Poz.Dans; Oyuncu.hedefYon = .15f; k.poz = Poz.El; Konusma.Balon(() => kal.Count > 0 ? kal[0].n.Yer : k.Yer, "Helal olsun!", 3); Konusma.Balon(() => kal.Count > 3 ? kal[3].n.Yer : k.Yer, "Kadir ağlıyor, çekin çekin!", 3.6f);
            yield return Gez(V(-44.4f, y + 1.7f, 10.6f), V(-46.8f, y + 1.35f, 4.9f), V(-46.6f, y + 2.5f, 13.4f), V(-46.8f, y + 1.35f, 4.9f), 3.8f); yield return Soz(k, "Duyduk duymadık demeyin: borcunu bitirdi! " + MotorAd + " de ruhsatı da onun."); Ses.Cal("alkis"); yield return Bekle(1.4f);
            yas = 0; SahneKapa(); G.Bildir("Borç bitti!", "Motor artık yalnızca senin. Kavaklıdere bunu konuşur.", Ikon.kupa); var p = Ozet(); while (p.acik) yield return null; Oyuncu.ozel = null; Oyuncu.hedefYon = null; k.poz = Poz.Bekle; PozGeri(); kalGit = true; kalT = 0;
        }

        // ---- Her kare
        public static void Adim(float dt)
        {
            if (sahne && !atla && Girdi.Bas(Tus.Geri)) Atla(); var k = Kd; float u = G.Uzak(KX, KZ); bool yakin = !G.icerde && u < 100;
            if ((den -= dt) <= 0) { den = .3f; if (!dur && !sahne && G.mesgul == 0 && !G.kilit) Denetle(); }
            // kumbara: konuşurken şıngırdar, finalde Kadir'in kucağında
            kum.Acik = yakin; sal = Mathf.Max(0, sal - dt); if (yakin && u < 45)
            {
                float g = Mathf.Min(1, sal * 4), f = G.t * 30; var p = V(0, .93f + Mathf.Abs(Mathf.Sin(f * .5f)) * .06f * g, 0); var q = Quaternion.Euler(0, 0, Mathf.Sin(f) * 12 * g); if (kumEl > 0) { var c = k.Yer + V(Mathf.Sin(k.bakYon) * .42f, 1.24f + kumTers * .22f, Mathf.Cos(k.bakYon) * .42f) - kum.Yer; p = Vector3.Lerp(p, c + V(0, Mathf.Sin(f) * .03f * g, 0), kumEl); q = Quaternion.Euler(kumTers * 180, k.bakYon * Mathf.Rad2Deg * kumEl, 0) * q; }
                kum.m[1] = Matrix4x4.TRS(p, q, Vector3.one) * Matrix4x4.Translate(V(0, -.93f, 0)); kum.Yaz(dt); if ((lafT -= dt) < 0) { lafT = G.Ras(16, 28); if (u < 14 && u > 3 && G.OyuncuOzgur) { Konusma.Balon(() => Kd.Yer, G.Sec(MIRIL), 3); Sallan(.8f); } }
            }
            // kilitçi işini bitirip gider; motor olduğu yerde (eski kayıtta ya da garajdaysa Kadir'in önünde) kilitli durur
            if (cek != null && !sahne) { cekT += dt; bool vardi = cek.RotaSur(-118, 12, 11, dt); if (vardi || G.Uzak(cek.x, cek.z) > 60 || cekT > 80) CekiciSil(); }
            float bx = B.yerinde ? B.kx : CX, bz = B.yerinde ? B.kz : CZ, bu = G.Uzak(bx, bz); bool bg = B.cekildi && (!sahne || takili), bYakin = !G.icerde && bu < 100;
            if (bg != bagli) { bagli = bg; if (bg) { kilitN.x = bx; kilitN.z = bz + (B.yerinde ? 0 : .4f); if (engel.x != bx || engel.z != bz) engel = DaireEkle(bx, bz, .75f, -999); engel.ust = Zemin(bx, bz) + 1.1f; } else { engel.ust = -999; kop.Acik = false; } }
            zin.Acik = bagli && bYakin; if (bagli) { if (!bYakin) kop.Acik = false; else if (bu < 50 || !kop.Acik) { var p = V(bx, Zemin(bx, bz), bz); var q = Quaternion.Euler(0, B.yerinde ? B.kyon * Mathf.Rad2Deg : -90, 0); KopKoy(p, q, dt); zin.t.SetPositionAndRotation(p, q); zin.Yaz(dt); } }
            if (kal.Count > 0) { if (kalGit) kalT += dt; foreach (var q in kal) { if (kalGit) { q.yon = q.yan * Mathf.PI / 2; q.x += q.yan * 1.6f * dt; q.y = Zemin(q.x, q.z); } q.s.Uygula(kalGit ? Poz.Yuru : q.p, dt, new PozAyar { hiz = kalGit ? 1.6f : 0 }); q.n.Koy(q.x, q.y, q.z, q.yon); q.n.Yaz(dt); } if (kalT > 12 && kalGit) KalabalikSil(); }
            if (konfeti > 0) { konfeti -= dt; konB += dt * 110; while (konB > 1) { konB--; Oyun.parca.Ekle(V(-46.7f + G.Ras(-5.5f, 5.5f), k.y + G.Ras(3.4f, 5), 6.4f + G.Ras(-1, 3)), V(G.Ras(-1, 1), G.Ras(-.6f, .4f), G.Ras(-1, 1)), G.Ras(1.8f, 2.8f), .055f, .055f, RENK[UnityEngine.Random.Range(0, RENK.Length)], 1, 1.6f); } }
            if (yas > 0) { yasB += dt * 16; while (yasB > 1) { yasB--; float s = Mathf.Sin(k.bakYon), c = Mathf.Cos(k.bakYon), w = UnityEngine.Random.value < .5f ? .07f : -.07f; Oyun.parca.Ekle(k.Yer + V(s * .2f + c * w, 1.68f, c * .2f - s * w), V(s * .45f + c * w * 4, .55f, c * .45f - s * w * 4), .6f, .026f, .02f, Arayuz.H(0x8fd0ee), .95f, 5); } }
        }

        // ---- Modeller
        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z); static readonly int[] IKI = { 1, -1 };
        /// Bereket: dantelli sehpada pembe kumbara. Kemik 0 sehpa, 1 kumbara (merkezi y=.93).
        static Mesh KumbaraAg()
        {
            var y = new Yapi { kemik = 0 }; Rk p = 0xe58a96, kp = 0xc96a78, t = 0x8a5c38, dn = 0xf7f1e4; foreach (int a in IKI) foreach (int c in IKI) y.Boru(a * .17f, 0, c * .17f, a * .11f, .7f, c * .11f, .022f, t); y.Silindir(0, .3f, 0, .15f, .15f, .02f, 8, t); y.Silindir(0, .71f, 0, .19f, .2f, .04f, 12, 0xa8713f); y.Silindir(0, .738f, 0, .23f, .21f, .014f, 14, dn);
            for (int i = 0; i < 10; i++) { float a = i * .628f; y.Kutu(Mathf.Sin(a) * .226f, .7f, Mathf.Cos(a) * .226f, .09f, .07f, .01f, dn, new Ay { don = V(0, a, 0), alt = 0xe3d5b8 }); }
            y.kemik = 1; y.parlak = .55f; y.Kure(0, .93f, 0, .155f, .145f, .2f, p, new Ay { s = 12, t = 8, alt = kp }); y.Silindir(0, .935f, .2f, .062f, .054f, .07f, 9, kp, new Ay { don = V(1.57f, 0, 0) }); y.parlak = 0; y.Boru(0, .95f, -.19f, .035f, 1, -.235f, .011f, kp, 4); y.Boru(.035f, 1, -.235f, -.01f, 1.035f, -.215f, .011f, kp, 4); y.Kutu(0, 1.073f, -.01f, .024f, .012f, .11f, 0x3a1a20);
            foreach (int q in IKI) { y.Kutu(q * .021f, .937f, .239f, .014f, .024f, .008f, 0x7a3a44); y.Kutu(q * .075f, .99f, .158f, .028f, .036f, .02f, 0x2b1a10); y.Kutu(q * .078f, .998f, .168f, .01f, .012f, .008f, 0xffffff); y.Kutu(q * .09f, 1.075f, .085f, .075f, .085f, .03f, kp, new Ay { tx = .2f, don = V(-.25f, 0, -q * .35f) }); foreach (int c in IKI) y.Silindir(q * .078f, .782f, c * .1f, .034f, .04f, .08f, 7, kp); y.Kutu(.095f + q * .03f, 1.125f, .08f, .05f, .05f, .02f, 0xc42a2a, new Ay { tx = .5f, don = V(0, 0, q * 1.57f) }); }
            return y.Ag("Kumbara", 1.6f);
        }
        /// Zincir, kumbara biçimli kilit, battaniye ve bağlandığı baba; motorun yerel uzayında.
        static Mesh ZincirAg()
        {
            var y = new Yapi { kemik = 0, parlak = .5f }; void Z(Vector3 a, Vector3 b, float sark = 0) { int n = Mathf.Max(1, Mathf.CeilToInt((b - a).magnitude / .072f)); var e = Quaternion.LookRotation(b - a).eulerAngles * Mathf.Deg2Rad; for (int i = 0; i <= n; i++) { float t = i / (float)n; var p = Vector3.Lerp(a, b, t); p.y -= Mathf.Sin(t * Mathf.PI) * sark; bool c = i % 2 == 0; y.Kutu(p.x, p.y, p.z, c ? .055f : .02f, c ? .02f : .055f, .095f, c ? 0xb4bac2 : 0x8d939b, new Ay { don = V(e.x, e.y, 0) }); } }
            Z(V(.68f, .5f, .95f), V(.08f, .3f, .82f), .14f); Z(V(.08f, .3f, .82f), V(-.1f, .3f, .78f)); Z(V(-.1f, .3f, .78f), V(-.2f, .55f, .25f)); foreach (float z in new[] { .3f, .06f }) { Z(V(.2f, .32f, z), V(.17f, .87f, z)); Z(V(.17f, .87f, z), V(-.17f, .87f, z)); Z(V(-.17f, .87f, z), V(-.2f, .32f, z)); } Z(V(.2f, .5f, .06f), V(.13f, .36f, -.62f), .08f); Z(V(.13f, .36f, -.62f), V(-.13f, .36f, -.62f));
            y.parlak = .7f; y.Kure(.27f, .55f, .18f, .085f, .11f, .15f, 0xe58a96, new Ay { s = 10, t = 7, alt = 0xc96a78 }); y.Silindir(.27f, .555f, .335f, .042f, .038f, .05f, 8, 0xc96a78, new Ay { don = V(1.57f, 0, 0) }); foreach (int q in IKI) { y.Kutu(.27f + q * .045f, .655f, .26f, .045f, .05f, .02f, 0xc96a78, new Ay { tx = .2f }); y.Kutu(.27f + q * .03f, .595f, .315f, .016f, .02f, .014f, 0x2b1a10); } foreach (float z in new[] { .11f, .25f }) y.Boru(.235f, .64f, z, .235f, .75f, z, .016f, 0x8d939b); y.Boru(.235f, .75f, .1f, .235f, .75f, .26f, .016f, 0x8d939b); y.parlak = 0; y.Kutu(.353f, .55f, .17f, .008f, .055f, .022f, 0x2b1a10);
            Rk b1 = 0x9c3a3a, b2 = 0xf0e2c0; y.Kutu(0, .845f, -.32f, .36f, .04f, .62f, b1); foreach (int q in IKI) y.Kutu(q * .185f, .72f, -.32f, .03f, .28f, .62f, b1, new Ay { alt = 0x7c2a2a }); for (int i = 0; i < 4; i++) { float z = -.56f + i * .16f; y.Kutu(0, .868f, z, .364f, .006f, .045f, b2); foreach (int q in IKI) y.Kutu(q * .202f, .725f, z, .006f, .27f, .045f, b2); }
            y.Silindir(.68f, .28f, .95f, .08f, .07f, .56f, 9, 0x5b1f2a); y.Kure(.68f, .58f, .95f, .085f, .07f, .085f, 0xd9a521, new Ay { s = 9, t = 5 }); return y.Ag("Zincir", .4f);
        }
        /// Kilitçi Muharrem'in sarı kamyoneti: kasada dev anahtar, kapıda kumbara. Tekerlek yerleri kamyonetle aynı (Arac.ArabaKemik).
        static Mesh CekiciAg()
        {
            var o = Arac.Olculer["kamyonet"]; float w = o.w; var y = new Yapi { kemik = 0 }; Rk r = 0xf2b91f, k = 0xc08a10, s = 0x1c1c20, b = 0x5b1f2a, kr = 0xc6cace, pm = 0xe58a96; y.Kutu(0, .5f, -.15f, w * .82f, .16f, 4.3f, s);
            y.parlak = .5f; y.Kutu(0, .88f, 1.4f, w, .74f, 1.6f, r, new Ay { alt = k, tz = .96f }); y.parlak = .85f; y.Kutu(0, 1.52f, 1.22f, w * .94f, .62f, 1.2f, 0x2b3d48, new Ay { tx = .88f, tz = .76f, oz = -.07f }); y.parlak = .5f; y.Kutu(0, 1.86f, 1.13f, w * .84f, .07f, .96f, r); foreach (int q in IKI) y.Kutu(q * w * .44f, 1.52f, 1.05f, .05f, .62f, .1f, r, new Ay { don = V(0, 0, q * .1f) });
            y.Isik(1, 0); y.Kutu(0, 1.96f, 1.1f, .8f, .13f, .2f, 0xff8a1f); y.Isik(0, 0); y.parlak = 0; y.Kutu(0, .7f, -.95f, w, .12f, 2.75f, 0x8a8f96, new Ay { alt = 0x5c6067, ust = 0x747a82 }); foreach (int q in IKI) { y.Kutu(q * w * .49f, .8f, -.95f, .06f, .14f, 2.75f, b); for (int i = 0; i < 5; i++) y.Kutu(q * (w * .49f + .032f), .8f, -2.05f + i * .55f, .006f, .1f, .22f, r); y.parlak = .4f; y.Kure(q * w * .5f, .95f, 1.35f, .03f, .13f, .18f, pm, new Ay { s = 10, t = 6 }); y.Kure(q * w * .5f, .97f, 1.54f, .04f, .05f, .05f, 0xc96a78, new Ay { s = 7, t = 4 }); foreach (float z in new[] { 1.26f, 1.44f }) y.Kutu(q * w * .5f, .81f, z, .05f, .07f, .05f, pm); y.parlak = 0; y.Kutu(q * w * .54f, 1.22f, 1.95f, .14f, .2f, .06f, s); }
            y.parlak = .6f; for (int i = 0; i < 12; i++) { float a0 = i * .5236f, a1 = a0 + .5236f; y.Boru(0, 1.55f + Mathf.Cos(a0) * .36f, -.35f + Mathf.Sin(a0) * .36f, 0, 1.55f + Mathf.Cos(a1) * .36f, -.35f + Mathf.Sin(a1) * .36f, .075f, 0xd9a521, 6); } y.Boru(0, 1.4f, -.66f, 0, 1.02f, -2.0f, .075f, 0xd9a521, 6); foreach (float t in new[] { .74f, .92f }) y.Kutu(0, Mathf.Lerp(1.4f, 1.02f, t) - .15f, Mathf.Lerp(-.66f, -2f, t), .09f, .26f, .11f, 0xd9a521); y.parlak = 0;   // kasada dev anahtar
            y.parlak = .5f; y.Kutu(0, .5f, 2.24f, w * .98f, .16f, .12f, kr); y.Kutu(0, .5f, -2.36f, w * .98f, .12f, .08f, kr); y.parlak = 0; y.Kutu(0, .82f, 2.2f, w * .5f, .2f, .05f, s); y.Kutu(0, .56f, 2.31f, .42f, .1f, .02f, 0xf4f4f0); foreach (int q in IKI) { y.Isik(.9f, .012f); y.Kutu(q * w * .37f, .82f, 2.2f, .26f, .18f, .06f, 0xfff0c0); y.Isik(.55f, .012f); y.Kutu(q * w * .4f, .62f, -2.36f, .22f, .1f, .05f, 0xe01f1f); y.Isik(0, 0); }
            for (int i = 0; i < 4; i++) { y.kemik = 1 + i; float x = (i % 2 == 0 ? 1 : -1) * (w / 2 - .1f), z = i < 2 ? o.on : o.arka; y.Silindir(x, .31f, z, .31f, .31f, .22f, 12, 0x18181b, new Ay { don = V(0, 0, 1.57f) }); y.parlak = .5f; y.Silindir(x, .31f, z, .18f, .18f, .24f, 8, 0xb9bec4, new Ay { don = V(0, 0, 1.57f) }); y.parlak = 0; } return y.Ag("Cekici", .8f);
        }
    }
}
