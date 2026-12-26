using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;
using Hal = Mahalle.KisiCan.Hal;

namespace Mahalle
{
    [Serializable] public class KCete { public int baykus, kask; public int baykusGun, kaskGun; public int baris; }   // 0 yabancı · 1 tanış · 2 saygı · 3 yarışa davetli · 4 dost; Gun: son ilerleme günü; baris 2: barıştılar

    /// Çete üyesi: kişisi, yeri, motoru, lafları.
    public sealed class Uye
    {
        public string cete, durt, etiket; public int no; public Kisi k; public Gorunus g; public Rk motor; public MotorMod mod; public float ex, ez, ey, eyon, sure; public bool uyur, otur; public Poz poz = Poz.Bekle; public (Hal, float)[] dongu;
        public string[] laf, yabanci, tanis, dost, satas, dal, gecti, gecildi;   // laf: yanından geçerken · dal: yarışta dalınca · satas: öbür çeteye yaklaşınca
    }

    /// İki mahalle çetesi: Baykuşlar (gece, boş arsa) ve Kırmızı Kasklılar (sahil). İlişki, tokat, yarış daveti, sataşma, barış.
    public static class Cete
    {
        public static readonly List<Uye> uyeler = new List<Uye>(); public const int TANIS = 60, KAVGA = 170, YARIS = 200, CAY = 80; static readonly string[] DURUM = { "yabancı", "tanış", "saygı", "yarışa davetli", "dost" };
        static KCete C => G.k.cete; static Kisi tarik, riza, vedat; static Nesne park; static bool parkGizli, gece; static int nobet = -1; static float tik, atesT, haberT;
        static bool Gece => G.k.saat >= 19 || G.k.saat < 4; static bool B(string c) => c != "kask"; static Kisi Lider(string c) => B(c) ? tarik : riza;
        public static int Asama(string c) => B(c) ? C.baykus : C.kask;
        public static bool Baris => C.baris == 2;
        /// Gece Baykuş dostluğu: zabıtayı haber verirler, yıldız çabuk söner.
        public static bool Gozcu => C.baykus >= 4 && Gece;
        /// Öbür çeteyle yakınsın, bununla değilsin: laf atarlar.
        static bool Kizgin(string c) => !Baris && Asama(c) < 4 && Asama(B(c) ? "kask" : "baykus") >= 2;
        static void AsamaYaz(string c, int n) { if (B(c)) { C.baykus = n; C.baykusGun = G.k.gun; } else { C.kask = n; C.kaskGun = G.k.gun; } Yerlestir(); G.Kaydet(); }
        /// Yarışan ve dövüşen üç üye.
        public static List<Uye> Kadro(string c) { var l = new List<Uye>(3); foreach (var u in uyeler) if (B(u.cete) == B(c)) l.Add(u); return l; }

        // ---- Üyeler
        static readonly (Hal, float)[] UYKU = { (Hal.Uyukla, 9) }, NOBET = { (Hal.Gerin, 2.4f), (Hal.Uyukla, 5), (Hal.Kasi, 2), (Hal.Dur, 3) };
        static readonly string[] MIRIL = { "Zzz... varili kim söndürdü... zzz...", "Mmm... beş dakika daha...", "Zzz... tık... zzz...", "Hrrr... baykuş uyumaz... hrrr..." }, UYKUDA = { "Zzz... uyumuyorum. Gözüm içeriden açık.", "Nöbet bende değil. Rüyam bende.", "Hı? Akşam mı oldu? Olmadıysa olmadı." }, BARIS = { "Kasklılarla Baykuşlar aynı semavere bakıyor. Semaver utandı.", "Barış iyi şey. Tek kötü yanı çok çay içiliyor.", "Artık küs değiliz. Sataşacak kimse kalmadı, sıkıldık." };
        static void UyeKur()
        {
            Uye U(string c, string id, string ad, string durt, int gor, float x, float z, float yon, Rk motor, params (Hal, float)[] dongu)
            {
                var g = B(c) ? Insan.Baykus(gor) : Insan.Kaskli(gor); var k = Kisiler.Ekle(id, ad, g, x, z, yon); var u = new Uye { cete = c, no = uyeler.Count % 3, durt = durt, k = k, g = g, motor = motor, mod = new MotorMod { tip = B(c) ? (uyeler.Count % 3 == 1 ? Arac.CHOPPER : 0) : uyeler.Count % 3 == 1 ? Arac.YARIS : uyeler.Count % 3 == 2 ? Arac.CROSS : 0, hiz = 1, egzoz = 1 }, ex = x, ez = z, eyon = yon, dongu = dongu };
                k.renk = Arayuz.H(B(c) ? 0x4b3577 : 0x8f1a20); k.konus = () => Sohbet(u); k.etiket = () => u.etiket; uyeler.Add(u); return u;
            }
            var a = U("baykus", "orhan", "Kukumav Orhan", "Orhan'ı dürt", 0, 212.6f, 38.6f, -1.8f, 0x5a3f9c, (Hal.Dur, 6), (Hal.Gok, 3), (Hal.Kasi, 2), (Hal.Dur, 4)); a.otur = true;
            a.laf = new[] { "Düşünüyorum. Bitince haber veririm.", "Lastik eski, ben eskiyim. Anlaşıyoruz.", "Yıldızlara bakma, onlar da bana bakıyor.", "g|Gece uzun. Allah'tan biz de uzunuz." }; a.yabanci = new[] { "Bir şey düşünüyordum. Sen geldin, düşünce gitti.", "Tarık abi konuşur, ben susarım. Çok iyi susarım." }; a.tanis = new[] { "Tokadını üç gece düşündüm. Hâlâ acıyor.", "Yarışta düşünmem yasak. Bir kere düşündüm, kendimi denizde buldum." }; a.dost = new[] { "Seni de düşündüm. İyi çıktın.", "Varilin başında yerin var. Ateş yerini biliyor." };
            a.satas = new[] { "Kırmızı kask takanın düşüncesi havasız kalır.", "Sahile gidip geliyormuşsun. Deniz derin, onlar değil." }; a.dal = new[] { "Bir dakika, nereye gidiyorduk?", "Şu yıldız dün de orada mıydı?" }; a.gecti = new[] { "Geçtim. Neden geçtim, onu düşünüyorum.", "Ben acele etmiyorum, yol acele ediyor!" }; a.gecildi = new[] { "Geç tabii. Varmak da geçici.", "Hız nedir ki?" };
            a = U("baykus", "cengo", "Yarasa Cengo", "Cengo'yu dürt", 1, 211.1f, 37.1f, -.885f, 0x1e1b2b, (Hal.Ovus, 6), (Hal.Dur, 2.5f), (Hal.Ovus, 5), (Hal.Gok, 2.5f));
            a.laf = new[] { "Tık tık. Önümde biri var. Sensin.", "Gözüm kapalı yürürüm. Duvarlar beni tanır.", "Sonarım açık, sessiz gelme.", "g|Karanlıkta görürüm. Görmediğimi de söylemem." }; a.yabanci = new[] { "Tık tık... Ayakkabının bağı çözük. Ya da sen ağaçsın.", "Yaklaşma, sonarım karışıyor." }; a.tanis = new[] { "Tokadını sonardan gördüm. Kaçamadım ama gördüm.", "Yarışta far açmam. Duyarım, giderim." }; a.dost = new[] { "Seni yüz metreden tanıyorum. Egzozun hapşırıyor.", "Tık tık. Bu dost sesi." };
            a.satas = new[] { "Tık tık... kırmızı bir hıyanet duyuyorum.", "Kaskın içinde sonar çalışmaz. Akıl da." }; a.dal = new[] { "Tık tık... burada duvar mı vardı?", "Sonar martı gösteriyor!" }; a.gecti = new[] { "Tık tık, solundayım!", "Görmeden geçtim!" }; a.gecildi = new[] { "Sonar seni araba sandı!", "Rüzgâr mıydı o?" };
            a = U("baykus", "sefa", "Esnek Sefa", "Sefa'yı dürt", 2, 206.3f, 40.8f, 2.22f, 0x8a7ab8, (Hal.Gerin, 2.6f), (Hal.Uyukla, 4), (Hal.Kol, 5), (Hal.Gerin, 2.4f), (Hal.Dur, 3));
            a.laf = new[] { "Haaah... pardon. Ne diyordun?", "Ben esnersem sen de esnersin. Bak, başladın.", "Uykum yok. Haaah... hiç yok.", "s|Haaah... günaydın, iyi geceler." }; a.yabanci = new[] { "Haaah... bana değil, Tarık abiye... haaah... git.", "Bugün yedi kişi esnettim. Sekizinci sensin." }; a.tanis = new[] { "Kavgada esnedim, tokadı ondan yedim.", "Yarış on dakika sürse uyurum. Bir dakika sürüyor, idare ediyorum." }; a.dost = new[] { "Sen gelince uykum kaçıyor abi. İyi manada... haaah.", "Abi bir sen varsın, bir de yastık." };
            a.satas = new[] { "Kasklılar mı? Haaah... adlarını duyunca uykum geldi.", "Kırmızıya bakamıyorum, gözümü açıyor." }; a.dal = new[] { "Haaah... uyumuşum!", "Beş dakika daha... aa, yol!" }; a.gecti = new[] { "Haaah... geçtim galiba.", "Uyurken bile hızlıyım!" }; a.gecildi = new[] { "Rüyamda sen arkadaydın!", "Haaah... git, yetişirim." };
            a = U("kask", "vedat", "Vizör Vedat", null, 1, -64.3f, 123.1f, Mathf.PI, 0x26262b, (Hal.Kol, 8), (Hal.Dur, 2), (Hal.Kol, 6), (Hal.Kasi, 1.8f)); vedat = a.k;
            a.laf = new[] { "Vizörüm buğulu. Seni belediye sandım.", "Rıza abi bir şey dedi. Çevirisi yolda.", "Buğu geçici, duruş kalıcı.", "g|Gece mi oldu, vizör mü karardı? Ben de bilmiyorum." }; a.yabanci = new[] { "Kim geldi? Sesin yakından. Direk değilsin, değil mi?", "Rıza abiyi ben çeviririm. Yarısı bilgi, yarısı tahmin." }; a.tanis = new[] { "Tokadı kim attı, göremedim. Sen miydin?", "Yarışta önümü görmem. Rakibim de beni görmez, eşitiz." }; a.dost = new[] { "Geldiğini buğudan anladım. Dost buğusu başka.", "Rıza abi seni övdü. Ya da hapşırdı. İkisi de güzel." };
            a.satas = new[] { "Mor bir şey görüyorum. Buğu değilse sensin.", "Baykuşlarla gezenin göz altına bavul konur." }; a.dal = new[] { "Vizör buğulandı, hakkını helal et!", "Sağ hangisiydi?" }; a.gecti = new[] { "Geçtim mi? Kim geçti?", "Buğu yol verdi!" }; a.gecildi = new[] { "Önümden bulut geçti!", "Görmedim, sayılmaz!" };
            a = U("kask", "sami", "Cilalı Sami", null, 2, -54.55f, 121.15f, -1.45f, 0xc8202a, (Hal.Tezgah, 7), (Hal.Sil, 4), (Hal.Tezgah, 6), (Hal.Kol, 3));
            a.laf = new[] { "Parmak izi bırakma. Motorun da onuru var.", "Cilada yüzümü görüyorum. İkimiz de yakışıklıyız.", "Tozla aramda dava var.", "m|O motora en son ne zaman bez değdi?" }; a.yabanci = new[] { "Oraya basma, orası cila. Şurası da cila.", "Bu motor yürümüyor. Parlıyor, yeter." }; a.tanis = new[] { "Tokat atarken cilaya dikkat ettin. Eksik olma.", "Yarıştan önce siliyorum, yarıştan sonra ağlıyorum." }; a.dost = new[] { "Bir kat da sana süreyim mi abi? Motora canım, motora.", "Adını cilayla yazdım. Kurudu, silinmez." };
            a.satas = new[] { "Üstün varil isi kokuyor. Yaklaşma, cila küser.", "Baykuşların motoru mat. Karakteri de." }; a.dal = new[] { "Dur, çamur mu sıçradı?", "Leke gördüm, dönüp bakacağım!" }; a.gecti = new[] { "Cila sürtünmeyi azaltıyor!", "Parladım, geçtim!" }; a.gecildi = new[] { "Toz kaldırma, yeni sildim!", "Geç ama çizme!" };
            a = U("kask", "nedim", "Vınvın Nedim", null, 4, -70.17f, 121.37f, .5f, 0xe8e4da, (Hal.Dur, 5)); a.poz = Poz.Sur; a.ey = .06f; a.otur = true;
            a.laf = new[] { "Vııın... vın vın. Rölantideyim.", "Benzin pahalı. Sesini ben yapıyorum.", "Dııt dıt! Korna da benden.", "g|Gece kısık vınlıyorum. Komşu hakkı." }; a.yabanci = new[] { "Vın vın... Dur, vites atıyorum. Buyur.", "Motor çalışıyor mu diye sorma. Duymuyor musun?" }; a.tanis = new[] { "Tokattan beri üçüncü viteste dilim dolanıyor.", "Yarışta gerçek motora biniyorum. Ses yine benden." }; a.dost = new[] { "Sana özel ses yaptım abi: vıııın, abi, vın.", "Senin egzozu taklit edemiyorum. Saygımdan." };
            a.satas = new[] { "Vın... ıyy, baykuş tüyü. Boğazıma kaçtı.", "Mor giyenin motoru küser. Benimki söyledi." }; a.dal = new[] { "Vın... öhö, boğazıma sinek kaçtı!", "Dur, yakıt bitti. Nefesim yani." }; a.gecti = new[] { "Vıııın! Duydun mu o sesi?", "Dıt dıt, yol ver!" }; a.gecildi = new[] { "Vın... stop etti.", "Sesim seni geçti, sayılır!" };
        }
        static string[] Ekle(string[] a, string[] b) { var r = new string[a.Length + b.Length]; a.CopyTo(r, 0); b.CopyTo(r, a.Length); return r; }
        /// Üyeyi yerine koyar: Baykuşlar gündüz nöbetleşe uyur.
        static void Yerles(Uye u)
        {
            var k = u.k; bool b = B(u.cete), g = Gece; u.uyur = b && !g && u.no != nobet; bool yat = u.uyur && !u.otur; k.x = u.ex; k.z = u.ez; k.yon = k.bakYon = u.eyon; k.y = Zemin(u.ex, u.ez) + u.ey; k.sahipli = false; k.poz = yat ? Poz.Yat : u.poz; k.ayar = default; k.oturur = u.otur || yat; k.dongu = u.uyur ? UYKU : b && !g ? NOBET : u.dongu; k.adimNo = 0;
            u.etiket = u.uyur ? u.durt : k.ad + " ile konuş"; k.laflar = u.uyur ? MIRIL : Kizgin(u.cete) ? Ekle(u.laf, u.satas) : Baris ? Ekle(u.laf, BARIS) : u.laf;
        }
        static void Yerlestir() { if (barisFaz != 0 || Yaris.aktif || Kavga.aktif) return; foreach (var u in uyeler) if (u != satU && !yuruyen.Contains(u)) Yerles(u); }
        /// Yarış başlarken park etmiş motorlar kalkar; bitince üyeler ve motorlar yerine döner.
        public static void YarisDuzeni(string c, bool basla) { if (basla) { parkGizli = B(c); if (satU != null) SatSil(); return; } parkGizli = false; foreach (var u in uyeler) { if (u == satU) continue; u.k.gizli = false; } }

        // Kavgadan sonra herkes kendi yerine yürür
        static readonly List<Uye> yuruyen = new List<Uye>();
        /// Sataşılan çeteciyse (lider ya da üye) yakındaki arkadaşları da kavgaya girer (en çok 3 kişi); çeteden değilse null.
        public static List<Kisi> CetesiyleGel(Kisi k)
        {
            string c = k.id == "tarik" ? "baykus" : k.id == "riza" ? "kask" : null; if (c == null) foreach (var u in uyeler) if (u.k == k) c = u.cete; if (c == null) return null; var l = new List<Kisi> { k };
            void Kat(Kisi q) { if (q != null && q != k && l.Count < 3 && !q.gizli && !q.sahipli && !q.konusuyor && Hip(q.x - k.x, q.z - k.z) < 14) l.Add(q); }
            foreach (var u in Kadro(c)) Kat(u.k); Kat(Lider(c)); return l;
        }
        static void EveYolla(string c) { foreach (var u in Kadro(c)) if (Hip(u.k.x - u.ex, u.k.z - u.ez) > .3f && !yuruyen.Contains(u)) { u.k.sahipli = true; u.sure = 0; yuruyen.Add(u); } else Yerles(u); }
        static void YuruAdim(float dt)
        {
            for (int i = yuruyen.Count - 1; i >= 0; i--)
            {
                var u = yuruyen[i]; var k = u.k; u.sure += dt; float dx = u.ex - k.x, dz = u.ez - k.z, d = Hip(dx, dz); if (d < .2f || u.sure > 16 || G.Uzak(k.x, k.z) > 70) { yuruyen.RemoveAt(i); Yerles(u); continue; }
                k.bakYon += AciFark(k.bakYon, Mathf.Atan2(dx, dz)) * Mathf.Min(1, dt * 8); float v = Mathf.Min(1.8f, .5f + d); k.x += dx / d * v * dt; k.z += dz / d * v * dt; k.y = Zemin(k.x, k.z); k.s.Uygula(Poz.Yuru, dt, new PozAyar { hiz = v }); k.n.Koy(k.x, k.y, k.z, k.bakYon); k.n.Yaz(dt);
            }
        }

        // ---- Konuşmalar
        static IEnumerator De(Kisi k, string s, params Secenek[] o) { var ic = Konusma.Konus(k, s, o); return Kisiler.sahneKisi == null || Kisiler.sahneKisi == k ? ic : Kisiler.Sahne(k, ic); }
        static void Sonra(Action f) { IEnumerator A() { while (Kisiler.sahneKisi != null || G.kilit || G.mesgul > 0) yield return null; yield return null; f(); } Oyun.Baslat(A()); }
        static IEnumerator Sohbet(Uye u)
        {
            if (u.uyur) { yield return Konusma.Konus(u.k, G.Sec(UYKUDA), "Uyu, uyu."); yield break; } int a = Asama(u.cete);
            yield return Konusma.Konus(u.k, Kizgin(u.cete) ? G.Sec(u.satas) : Baris && G.Ras(0, 1) < .5f ? G.Sec(BARIS) : G.Sec(a == 0 ? u.yabanci : a < 3 ? u.tanis : u.dost), "Sizinle iş nasıl yürür?", "Eyvallah."); if (Konusma.secim == 0) yield return Konusma.Konus(u.k, Gerek(u.cete), "Anladım.");
        }
        /// Sıradaki adımda ne gerektiği: telefon satırında ve üyelerin ağzında.
        static string Gerek(string c)
        {
            bool b = B(c); int i = G.k.itibar; string yer = b ? " Boş arsa, 19.00'dan sonra." : " Sahil, kırmızı duvar.", l = b ? "Puhu Tarık" : "Kırmızı Rıza"; switch (Asama(c))
            {
                case 0: return i < TANIS ? $"{l} adını duymamış. İtibarın {TANIS} olsun (şimdi {i})." : (b ? "Tarık'ın üç sorusundan ikisini bil." : "Rıza'nın üç lafından ikisini çöz.") + yer;
                case 1: return i < KAVGA ? $"Tokat meydanı için itibarın {KAVGA} olsun (şimdi {i})." : "Tokat kavgasını kazan, seni saysınlar." + yer;
                case 2: return i < YARIS ? $"Yarış daveti için itibarın {YARIS} olsun (şimdi {i})." : !Motor.Var || Motor.Araba ? "Yarış daveti için motorun altında olsun." : l + " seni yarışa çağıracak." + yer;
                case 3: return $"{Yaris.TurAl(c).ad} birincisi ol. Giriş {Yaris.GIRIS} TL, bugün {Yaris.Kalan} hak." + (b ? " 19.00'dan sonra." : ""); default: return Baris ? "Barış çayı içildi. Mahallede sözün geçiyor." : b ? "Sözün geçiyor: gece zabıtayı sana haber verirler." : $"Sözün geçiyor: yarış birinciliği sana {Yaris.Odul(c)} TL.";
            }
        }
        static string Saat(float s) => Mathf.CeilToInt(s) + " saat sonra";
        static IEnumerator LiderKonus(string c)
        {
            bool b = B(c); var l = Lider(c); int a = Asama(c); if (!G.Isaret("cete." + c)) G.IsaretKoy("cete." + c);
            if (b && !Gece) { yield return Konusma.Konus(l, G.Sec("Gözlerimi dinlendiriyorum. Yedi yıldır.", "Uyumuyorum. Karanlığı prova ediyorum."), "Kaçta ayılırsınız?", "Dinlendir abi."); if (Konusma.secim == 0) yield return Konusma.Konus(l, new[] { "Baykuşa gündüz iş sorulmaz. 19.00'dan sonra gel, ateş de ayık olur.", Gerek(c) }, "Akşam gelirim."); yield break; }
            if (Kizgin(c)) yield return Konusma.Konus(l, b ? G.Sec("Üstünde kırmızı boya kokusu var. Neyse, ateş herkesi ısıtır.", "Kasklılarla geziyormuşsun. Gece duyar, biz geceyiz.") : G.Sec("Vizörden mor görünüyorsun. İnşallah vizördendir.", "Baykuşlarla oturmuşsun. Göz altından belli."));
            yield return a == 0 ? Tanis(c, b, l) : a == 1 ? Dovus(c, b, l) : a == 2 ? Davet(c, b, l) : Dost(c, b, l, a);
        }
        // İddia: ilk cevap doğrudur, ekranda karışık durur
        static readonly (string s, string[] c)[] SORU = { ("Gece neden karanlık?", new[] { "Gündüz biraz dinlensin diye.", "Güneş battığı için.", "Elektrikler kesilmiş." }), ("Ateş üşür mü?", new[] { "Yalnız kalırsa üşür.", "Hayır, kendisi sıcak.", "Üstüne hırka örtelim." }), ("Boş arsa boş mudur?", new[] { "Biz oturduysak doludur.", "Tapuya sormak lazım.", "Evet, adı üstünde." }), ("Varil mi ateşi tutar, ateş mi varili?", new[] { "İkisi de bırakamaz.", "Varil tutar, kenarı var.", "Eldivenle ben tutarım." }), ("Horoz ötmezse sabah olur mu?", new[] { "Olur, ama kimse inanmaz.", "Olur, saat var.", "Horozu dürteriz." }), ("Uyku mu bizi bırakır, biz mi uykuyu?", new[] { "Önce esneyen kaybeder.", "Kahve içince geçer.", "Ben sekiz saat uyurum." }) };
        static readonly (string s, string[] c)[] KASKCA = { ("\"B shl bzm!\"", new[] { "Bu sahil bizim!", "Bu şalgam bozuk!", "Bu su hâlâ buz!" }), ("\"Kskm hç çkrmm.\"", new[] { "Kaskımı hiç çıkarmam.", "Kuskusu hiç karıştırmam.", "Köşküme hiç çağırmam." }), ("\"Mrt smdm çld!\"", new[] { "Martı simidimi çaldı!", "Murat semtime geldi!", "Mart sonunda açıldı!" }), ("\"Bygm ksk sgmyr.\"", new[] { "Bıyığım kaska sığmıyor.", "Bugün köşke gidiyoruz.", "Bahçem kışın susmuyor." }), ("\"Dn kskl dş ldm.\"", new[] { "Dün kaskla duş aldım.", "Dün kışlık diş aldım.", "Denizde kaşık düşürdüm." }), ("\"Çy pptl çyrm.\"", new[] { "Çayı pipetle içiyorum.", "Çayır papatya dolu.", "Çoğu pilotla uçuyorum." }) };
        static IEnumerator Tanis(string c, bool b, Kisi l)
        {
            bool az = G.k.itibar < TANIS; float s = G.Soguk("cete." + c); if (!b) { yield return Konusma.Konus(l, az ? "\"Hmf! Sn kmsn?\"" : "\"Hş gldn! Trcmn vr m?\""); yield return De(vedat, az ? "\"Sen kimsin\" diyor. Adını duymuş olsa ben de duyardım." : "\"Hoş geldin, tercüman var mı\" diyor. Tercüman benim, ama bugün izinliyim."); }
            string m = b ? az ? "Kimsin? Cevap verme. Adın daha bu varile gelmemiş." : s > 0 ? "Derinlik hemen dolmuyor. Biraz bekle, yine gel." : "Adın buraya kadar yürümüş, yorulmuş. Bizde kapı yok, soru var: üçte ikisini bil, oturursun." : az ? "Yni: tbrn ltmş lsn! İtibarın altmış olsun yani." : s > 0 ? "Kulağın dinlensin. Kask da dinleniyor." : "Üç laf edeceğim. İkisini anla, bizdensin. Kask içi Türkçedir, sesli harf az.";
            yield return Konusma.Konus(l, m, new Secenek(b ? "Sor bakalım" : "Konuş, çözerim", az ? "itibar " + TANIS : s > 0 ? Saat(s) : "3 soru, 2 doğru", az || s > 0, az ? "İtibarın " + TANIS + " olunca seni dinlerler." : "İki saat ara vermen gerek."), "Eyvallah."); if (Konusma.secim != 0) yield break;
            var q = b ? SORU : KASKCA; int ok = 0, ilk = G.test ? 0 : UnityEngine.Random.Range(0, q.Length); string tepki = b ? "Kural şu: Doğru cevap değil, derin cevap kazanır." : null; bool son = false;
            for (int i = 0; i < 3 && !son; i++)
            {
                var (sr, cv) = q[(ilk + i * 2) % q.Length]; int kay = G.test ? 0 : UnityEngine.Random.Range(0, 3); var o = new Secenek[4]; for (int j = 0; j < 3; j++) o[j] = cv[(j + kay) % 3]; o[3] = "Pes ettim."; yield return Konusma.Konus(l, tepki == null ? new[] { sr } : new[] { tepki, sr }, o); son = Konusma.secim == 3; bool d = !son && (Konusma.secim + kay) % 3 == 0; if (d) ok++; Ses.Cal(d ? "iyi" : "kotu");
                tepki = d ? b ? G.Sec("Hmm. Varil bile ısındı.", "Derin. Düşen çıkamaz.", "Bunu bir yere yazın. Kalem yok, aklınıza yazın.") : G.Sec("Oh be! Sonunda biri anladı.", "Vedat, sen izinlisin.", "Bu çocukta kulak var.") : b ? G.Sec("Bunu takvim de bilirdi.", "Sığ. Ayak bileğime gelmedi.", "Ateş söndü sandım, cevabınmış.") : G.Sec("Öyle demedim. Öyle desem kaskımı yerdim.", "Ben ne dedim, sen ne duydun?", "Yanlış. Vedat da böyle başlamıştı.");
            }
            if (ok >= 2) { G.Itibar(10, b ? "Baykuş sohbeti" : "Kaskça sınavı"); AsamaYaz(c, 1); yield return Konusma.Konus(l, new[] { tepki, b ? "Otur. Kül sağda, felsefe solda." : "Seni sevdim. Bunu net söyledim, duydun mu?", Gerek(c) }, "Eyvallah."); } else { G.Sogut("cete." + c, 2); yield return Konusma.Konus(l, new[] { tepki, b ? "Bu gece derinliğe hazır değilsin. İki saat sonra yine gel." : "Kulağını temizlet, iki saat sonra yine gel." }, "Gelirim."); }
        }
        static IEnumerator Dovus(string c, bool b, Kisi l)
        {
            bool az = G.k.itibar < KAVGA; float s = G.Soguk("cete." + c); string kapali = az ? "itibar " + KAVGA : s > 0 ? Saat(s) : G.isAdi != null ? "işin var" : null, neden = az ? "İtibarın " + KAVGA + " olunca tokat meydanı açılır." : s > 0 ? "Yanağın dinlensin." : "Önce elindeki işi bitir.";
            string m = az ? b ? "Felsefen iyi, elin ne durumda bilmiyoruz. İtibarın 170 olsun, tokat konuşuruz." : "Duymak tamam, vurmak ayrı. İtibarın 170 olsun, tokat meydanı açılsın." : s > 0 ? b ? "Yanağın daha kızarık. Kırmızıyı sevmeyiz, solunca gel." : "Yanağın kask rengi olmuş. Yakışmış ama dinlen." : b ? "Söz bitti, el konuşacak. Kaç kişiyle tokatlaşırsın?" : "Kask var diye güvenmiyoruz, yanak açıkta. Kaç kişiyle tokatlaşırsın?";
            yield return Konusma.Konus(l, m, new Secenek("Bir kişiyle", kapali ?? "+20 itibar", kapali != null, neden), new Secenek("İki kişiyle", kapali ?? "+25 itibar", kapali != null, neden), new Secenek("Üçüyle birden", kapali ?? "+30 itibar", kapali != null, neden), "Elim ağrıyor, sonra."); int q = Konusma.secim; if (q < 3) Sonra(() => KavgaBaslat(c, q + 1));
        }
        static void KavgaBaslat(string c, int n)
        {
            if (G.isAdi != null || Kavga.aktif) return; if (satU != null) SatSil(); var l = new List<Rakip>(); var kd = Kadro(c); for (int i = 0; i < n; i++) { var u = kd[(i + G.k.gun) % 3]; u.k.poz = Poz.Bekle; u.k.oturur = false; u.k.y = Zemin(u.k.x, u.k.z); l.Add(new Rakip { ad = u.k.ad, g = u.g, can = 46 + i * 7, x = u.k.x, z = u.k.z, kisi = u.k }); }
            Kavga.Baslat(l, v => KavgaSonu(c, n, v)); if (!Kavga.aktif) { EveYolla(c); Arayuz.KisaMesaj("Meydan kapalı, tokat ertelendi."); }
        }
        static void KavgaSonu(string c, int n, bool kazandi)
        {
            bool b = B(c); EveYolla(c); if (!kazandi) { G.Sogut("cete." + c, 2); Konusma.Balon(Lider(c), b ? "Tokadın uykulu. İki saat dinlen, gel." : "Kaska vurdun, kask kazandı. İki saat sonra gel.", 4); return; }
            G.Itibar(15 + n * 5, "Tokat meydanı"); if (Asama(c) < 2) AsamaYaz(c, 2); Konusma.Balon(Lider(c), b ? "Elin uyku kaçırıyor. Bizde bu iltifattır." : "Tokadın kaskımı çınlattı. Helal!", 4); G.Bildir(b ? "Baykuşlar seni saydı" : "Kasklılar seni saydı", Gerek(c), Ikon.kupa);
        }
        static string Kural(string c) => $"Giriş {Yaris.GIRIS} TL, günde {Yaris.GUNDE} yarış. Birinci {Yaris.Odul(c)} TL alır, ikinci {Yaris.IKINCI}.";
        static IEnumerator Davet(string c, bool b, Kisi l)
        {
            bool az = G.k.itibar < YARIS, yok = !Motor.Var || Motor.Araba; yield return Konusma.Konus(l, b ? "Gece Turu var. Tek tur, üç rakip, sıfır uyku." : "Kıyı Turu var. Bizim sahil, bizim kapılar, senin cesaret.", new Secenek("Kuralları anlat", az ? "itibar " + YARIS : yok ? "motor lazım" : null, az || yok, az ? "İtibarın " + YARIS + " olunca çağırırlar." : "Yarışa motorla gelinir."), "Sonra bakarız."); if (Konusma.secim != 0) yield break;
            yield return Konusma.Konus(l, new[] { b ? "Boş arsanın köşesinden çık, mor kapıları sırayla geç, yine buraya dön. Yolu şaşıran düşünsün." : "Kırmızı kapıları sırayla geç. Yokuşu çık, çarşıdan in, sahile dön.", Kural(c) }, "Varım.", "Biraz düşüneyim."); if (Konusma.secim != 0) yield break; AsamaYaz(c, 3);
            yield return Konusma.Konus(l, b ? "Adın listeye yazıldı. Liste karanlıkta, okuyamıyoruz." : "Ydm sn! Yazdım seni yani.", new Secenek("Yarışa gir", Yaris.Engel ?? Yaris.GIRIS + " TL", Yaris.Engel != null, Yaris.Engel), "Motoru ısıtayım."); if (Konusma.secim == 0) Sonra(() => YarisaGir(c));
        }
        static IEnumerator Dost(string c, bool b, Kisi l, int a)
        {
            string e = Yaris.Engel; bool iki = C.baykus >= 4 && C.kask >= 4 && C.baris == 0; string m = a == 3 ? b ? "Kapılar dikildi, motorlar uyanık. Kazan, mahallede sözün geçsin." : "Motorlar cilalandı. Kazan, sahilde sözün geçsin." : Baris ? b ? "Gel abi. Kasklılar bardak göndermiş, içinde vida var." : "Abim! Baykuşlar uykusunu bize de bulaştırdı." : b ? "Gel abi. Varilin rüzgâr almayan tarafı senin." : "Abim gelmiş! Vedat, sandalye getir. Sandalyemiz yok, motor getir.";
            yield return Konusma.Konus(l, m, new Secenek("Yarışa gir", e ?? Yaris.GIRIS + " TL", e != null, e), a == 3 ? "Kuralları hatırlat" : "Dostluğun faydası ne?", iki ? "Öbürleriyle barışın artık" : "En iyi sürem kaç?", "Eyvallah."); int q = Konusma.secim;
            if (q == 0) Sonra(() => YarisaGir(c)); else if (q == 1) yield return Konusma.Konus(l, a == 3 ? "Kapıları sırayla geç, son kapıda ilk ol. " + Kural(c) : b ? "Gece zabıta kıpırdasa ilk biz öteriz. Haber sana gelir, yıldızın da çabuk söner." : "Bizden sayılırsın. Yarış birinciliği sana artık " + Yaris.Odul(c) + " TL.", "Sağ olun.");
            else if (q == 2 && iki) yield return Konusma.Konus(l, b ? "Onlar bize üç yıl önce laf etti. Ne dediklerini hatırlamıyoruz ama kırıldık. Halı sahaya gelsinler, bakarız." : "Bnlr smvrm dvrd! Semaverimi devirdiler! Halı sahaya gelirlerse konuşurum.", "Halı sahada buluşalım."); else if (q == 2) { float t = b ? G.k.yaris.enIyiBaykus : G.k.yaris.enIyiKask; yield return Konusma.Konus(l, t <= 0 ? "Yok ki. Önce bir bitir, sonra övün." : (b ? "Taşa yazdım: " : "Kaska kazıdım: ") + Yaris.Zaman(t) + ".", "Daha da düşer."); }
            if (q == 2 && iki && G.isAdi == null) Hedef.Koy(SAHA_X, SAHA_G, "Halı saha", true);
        }
        public static void YarisaGir(string c) => Yaris.Baslat(c, s => YarisSonu(c, s));
        static void YarisSonu(string c, int s)
        {
            bool b = B(c); if (s < 1) return; if (s > 1 || Asama(c) != 3) { Konusma.Balon(Lider(c), s == 1 ? b ? "Yine sen. Gece alıştı." : "Yn sn! Yine sen!" : b ? "Kaybetmek de bir yoldur. Uzun olanı." : "Olsun, motorun güzel durdu.", 4); return; }
            AsamaYaz(c, 4); Ses.Cal("unvan"); G.Bildir(b ? "Baykuşlarda sözün geçiyor" : "Kasklılarda sözün geçiyor", Gerek(c), Ikon.kupa); if (C.baykus >= 4 && C.kask >= 4 && C.baris == 0) G.Bildir("İki dost, tek küslük", "Baykuşlar ile Kasklılar hâlâ küs. İkisini halı sahada buluştur.", Ikon.kisi);
        }

        // ---- Barış Çayı: halı sahada iki çete. barisFaz 0 yok · 1 konuşma · 2 tek teker iddiası · 3 final
        const float SAHA_X = -95, SAHA_Z = 36, SAHA_G = 18; static int barisFaz, tekAn = -1; static string tekYazi = "";
        static void Topla(bool v)
        {
            if (!v) { foreach (var l in new[] { tarik, riza }) { l.x = l.ilkX; l.z = l.ilkZ; l.yon = l.bakYon = l.ilkYon; l.y = Zemin(l.x, l.z); l.poz = Poz.Bekle; } foreach (var u in uyeler) Yerles(u); return; }
            if (satU != null) SatSil(); yuruyen.Clear(); void Koy(Kisi k, float x, float z, float a) { k.x = SAHA_X + x; k.z = SAHA_Z + z; k.y = Zemin(k.x, k.z); k.yon = k.bakYon = a; k.poz = Poz.Bekle; k.oturur = k.sahipli = k.gizli = false; k.ayar = default; }
            Koy(tarik, -1.9f, 0, 1.75f); Koy(riza, 1.9f, 0, -1.75f); foreach (var u in uyeler) { u.uyur = false; bool b = B(u.cete); Koy(u.k, (b ? -1 : 1) * (u.no == 1 ? 3.9f : 3.3f), -1.5f + u.no * 1.6f, b ? 1.6f : -1.6f); u.k.dongu = u.poz == Poz.Bekle && !u.otur ? u.dongu : KisiCan.GENEL; u.k.adimNo = 0; }
        }
        static IEnumerator BarisAkis()
        {
            if (!Isler.Baslat("baris")) yield break; barisFaz = 1; if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true);
            yield return Arayuz.Perde("Barış Çayı", "İki çete, bir orta saha, sıfır top.", 1.5f, () => { Topla(true); Oyuncu.Isinla(SAHA_X, SAHA_Z - 2.6f, 0); }); int sec = 2; yield return Kisiler.Sahne(tarik, Ac());
            IEnumerator Ac()
            {
                yield return De(tarik, "Küslüğü maçla çözecektik. Top yok, hakem yok, uyku yok."); yield return De(riza, "\"Tp mrt gtrd!\""); yield return De(vedat, "\"Topu martı götürdü\" diyor. Dün simidini de o götürmüştü.");
                yield return De(tarik, "Maç olmaz. Bu küslüğü nasıl bitireceksin?", new Secenek("Çaylar benden, konuşun", CAY + " TL", G.k.para < CAY, "Sekiz bardak çay " + CAY + " TL."), new Secenek("Üç saniye tek teker giderim, barışırsınız", "motorla", !Motor.Var || Motor.Araba, "Motorun lazım."), "Bugün olmadı, dağılın."); sec = Konusma.secim;
                if (sec == 0) { G.Para(-CAY, "Barış çayı"); yield return De(riza, "Pptm yok! Pipetim yok!", "Biri pipet bulsun."); } else if (sec == 1) yield return De(tarik, "Ön teker üç saniye havada kalsın. Yer çekimi barışırsa biz de barışırız.", "Başlıyorum.");
            }
            if (sec == 2) { Isler.Iptal("Küslük bir gün daha sürdü. İki taraf da haklı çıktı."); yield break; } if (sec == 1) { barisFaz = 2; tekAn = -1; if (G.Uzak(Motor.x, Motor.z) > 32) Motor.Getir(SAHA_X + 5, 14.5f, Mathf.PI / 2); yield break; } yield return Final(false);
        }
        static void TekerAdim()
        {
            float t = Oyuncu.mod == Mod.Motor ? Mathf.Min(3, Motor.tekerSn) : 0; int o = (int)(t * 10); if (o != tekAn) { tekAn = o; tekYazi = G.Ondalik(o / 10f) + "/3"; } Gosterge.gorev = new GorevYazi { sayac = tekYazi, b = "Tek teker iddiası", a = "Mahallede 3 saniye ön teker havada" }; if (t >= 3) { barisFaz = 3; Ses.Cal("alkis"); Oyun.Baslat(Final(true)); }
        }
        static IEnumerator Final(bool teker)
        {
            barisFaz = 3; if (teker) yield return new WaitForSeconds(G.test ? .2f : 1.4f); while (Oyuncu.mod == Mod.Dusme) yield return null; if (G.isAdi != "baris") yield break; if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true);
            yield return Arayuz.Perde(teker ? "Yer çekimi barıştı" : "Çaylar geldi", teker ? "Sıra iki çetede." : "Sekiz bardak, bir pipet.", 1.2f, () => { Topla(true); Oyuncu.Isinla(SAHA_X, SAHA_Z - 2.6f, 0); }); yield return Kisiler.Sahne(riza, Ic());
            IEnumerator Ic()
            {
                yield return De(riza, "\"Bn bnlr çy çğrdm!\""); yield return De(vedat, "\"Ben bunları çaya çağırdım\" diyor. Üç yıl önce, \"Çaya gelin\" demiş."); yield return De(tarik, "Çaya mı? Biz \"Kaya gelin\" duyduk. Kaya kaya geldik."); yield return De(riza, "Semaverimi devirdiniz!");
                yield return De(tarik, "Kayarken durulmuyor. Demek üç yıl bir harfe küsmüşüz.", "Suç kaskta, küslük bitti.", "Semaver parasını bölüşün.", "Çay soğuyor, sarılın."); yield return De(riza, Konusma.secim == 0 ? "Kaskı çıkarayım o zaman... Yok, vazgeçtim. Saçım gizli bilgi." : "Tamam! Ama bir dahakine mektup yazacağım. Büyük harfle."); yield return De(tarik, "Barışmak esnemek gibiymiş. Biri başlayınca hepsi yapıyor.");
            }
            tarik.poz = riza.poz = Poz.Dans; foreach (var u in uyeler) u.k.poz = u.no == 1 ? Poz.El : Poz.Dans; Ses.Cal("alkis"); Yaris.Konfeti(new Vector3(SAHA_X, Oyuncu.y, SAHA_Z)); C.baris = 2; G.Itibar(60, "İki çeteyi barıştırdın"); G.Para(250, "Kaskta toplanan"); G.Bildir("Barış Çayı içildi", "Rıza'nın yedek kaskı elden ele gezdi, içinden 250 TL çıktı. Bir de vida.", Ikon.kupa);
            yield return new WaitForSeconds(G.test ? .3f : 4.2f); barisFaz = 0; Isler.Bitir("baris", 250); yield return Arayuz.Perde("Herkes evine", "Baykuşlar varile, Kasklılar sahile.", 1, () => Topla(false));
        }

        // ---- Sataşma: küsen çeteden biri motorla yanından geçer, lafını atıp evine döner
        static Bot sat; static Uye satU; static float satT = 80, satSn; static bool satDedi;
        static void SatSil() { sat?.Sil(); sat = null; if (satU != null) { var u = satU; satU = null; u.k.gizli = false; Yerles(u); } satT = 150; }
        static void SatasAdim(float dt)
        {
            if (sat != null)
            {
                satSn += dt; float d = G.Uzak(sat.x, sat.z); if (!satDedi) { sat.RotaSur(Oyuncu.x, Oyuncu.z, 15, dt); if (d < 8) { satDedi = true; var s = sat; Konusma.Balon(() => s.Yer, G.Sec(satU.satas), 3.4f); Ses.Cal("korna", .5f, sat.Yer); } } else sat.RotaSur(satU.ex, satU.ez, 14, dt);
                if (satSn > 50 || (satDedi && d > 70) || G.icerde || Yaris.aktif || Kavga.aktif) SatSil(); return;
            }
            if ((satT -= dt) > 0) return; satT = 12; string c = Kizgin("kask") && (!Kizgin("baykus") || !Gece || G.Ras(0, 1) < .5f) ? "kask" : Kizgin("baykus") && Gece ? "baykus" : null; if (c == null || G.isAdi != null || !G.OyuncuOzgur || G.icerde || Yaris.aktif || Kavga.aktif || barisFaz != 0 || yuruyen.Count > 0) return;
            var u = Kadro(c)[UnityEngine.Random.Range(0, 3)]; if (G.Uzak(u.ex, u.ez) < 60) return; int bas = UnityEngine.Random.Range(0, 42); for (int q = 0; q < 42; q++) { int i = (q + bas) % 7, j = (q + bas) / 7 % 6; if (!DugumVar(i, j)) continue; float x = VX[i], z = HZ[j], d = G.Uzak(x, z); if (d < 42 || d > 85) continue; satU = u; u.k.gizli = true; satSn = 0; satDedi = false; sat = Bot.Yap(u.motor, u.g, x, z, Mathf.Atan2(Oyuncu.x - x, Oyuncu.z - z), u.mod); sat.harita = u.motor; sat.sinirli = true; sat.devam = true; return; }
        }

        // ---- Varil ateşi: gece alev ve kıvılcım, gündüz ince duman
        static void AtesAdim(float dt)
        {
            var p = Dunya.ates; if (p == default || G.Uzak(p.x, p.z) > 75) return; bool g = Gece; atesT += dt * (g ? 34 : 4); for (; atesT > 1; atesT--)
            {
                float r = UnityEngine.Random.value; var y = p + new Vector3(G.Ras(-.17f, .17f), 0, G.Ras(-.17f, .17f)); if (!g || r < .1f) Oyun.parca.Ekle(y, new Vector3(G.Ras(.1f, .5f), G.Ras(.8f, 1.3f), G.Ras(-.2f, .2f)), 2.6f, .2f, 1.1f, new Color32(92, 86, 84, 255), g ? .16f : .2f); else if (r < .2f) Oyun.parca.Ekle(y, new Vector3(G.Ras(-.5f, .5f), G.Ras(1.6f, 3), G.Ras(-.5f, .5f)), 1.1f, .045f, .02f, new Color32(255, 190, 90, 255), 1, 0, 2);
                else Oyun.parca.Ekle(y, new Vector3(G.Ras(-.14f, .14f), G.Ras(.9f, 1.9f), G.Ras(-.14f, .14f)), G.Ras(.3f, .6f), G.Ras(.24f, .38f), .05f, r < .5f ? new Color32(255, 206, 96, 255) : new Color32(255, 118, 32, 255), .85f, 0, 2);
            }
            if (!g) return; float t = .8f + Mathf.PerlinNoise(G.t * 5, 1.3f) * .4f; Trafik.Isik(p + Vector3.up * .35f, new Color32(255, 150, 60, 255), 1.25f * t, .36f * t); Trafik.YerIsik(new Vector3(p.x, Yuk(p.x, p.z) + .06f, p.z), new Vector3(0, 0, 5.2f), new Vector3(5.2f, 0, 0), new Color32(255, 150, 70, 255), .55f * t);
            if (G.Uzak(p.x, p.z) > 45) return; Isit(tarik.n, t); foreach (var u in uyeler) if (B(u.cete)) Isit(u.k.n, t); Isit(Oyuncu.n, t);
        }
        /// Ateşin ışığı yakındakinin üstüne düşer (kişi bu karede çizildikten sonra çağrılır).
        static void Isit(Nesne n, float t) { if (!n.Acik) return; var y = n.t.position; float d = Hip(y.x - Dunya.ates.x, y.z - Dunya.ates.z); if (d > 8) return; float e = n.isik; n.isik = Mathf.Max(e, .95f * t * (1 - d / 8)); n.Yaz(0); n.isik = e; }

        static Satir Mesele(string c) { bool b = B(c); if (Asama(c) == 0 && G.k.itibar < 30 && !G.Isaret("cete." + c)) return null; return new Satir { ikon = b ? Ikon.kisi : Ikon.motor, ad = (b ? "Baykuşlar: " : "Kırmızı Kasklılar: ") + DURUM[Mathf.Clamp(Asama(c), 0, 4)], alt = Gerek(c), dugme = "Yol tarifi", fn = () => Rehber.Git(b ? "tarik" : "riza") }; }
        static bool BarisVar => C.baykus >= 4 && C.kask >= 4 && C.baris == 0;
        public static void Kur()
        {
            tarik = Kisiler.Al("tarik"); riza = Kisiler.Al("riza"); UyeKur(); tarik.konus = () => LiderKonus("baykus"); riza.konus = () => LiderKonus("kask"); float h = Zemin(210.2f, 43.3f); var y = new Yapi { kemik = 0 }; foreach (var (x, z, a, r) in new[] { (208.3f, 43, 2.7f, 0x1e1b2b), (210.2f, 43.4f, 3.1f, 0x5a3f9c), (212.1f, 43.1f, 3.5f, 0x8a7ab8) }) { Arac.MotorSabit(y, x - 210.2f, Zemin(x, z) - h, z - 43.3f, a, r); DaireEkle(x, z, .6f, h + 1); }
            park = new Nesne("BaykusMotor", y.Ag("BaykusMotor")); park.Koy(210.2f, h, 43.3f, 0); park.Yaz(0); Telefon.meseleler.Add(() => Mesele("baykus")); Telefon.meseleler.Add(() => Mesele("kask"));
            Telefon.meseleler.Add(() => !BarisVar ? null : new Satir { ikon = Ikon.cay, ad = "Barış Çayı", alt = "İki çeteyi halı sahada buluştur. Çay parası " + CAY + " TL ya da sağlam bir tek teker.", dugme = "Yol tarifi", fn = () => { if (G.isAdi == null) Hedef.Koy(SAHA_X, SAHA_G, "Halı saha", true); } });
            Kisiler.NoktaEkle(new Nokta { x = SAHA_X, z = SAHA_G, r = 4, yazi = () => BarisVar && G.isAdi == null ? "İki çeteyi çağır" : null, sahne = BarisAkis }); Kisiler.NoktaEkle(new Nokta { x = SAHA_X, z = SAHA_Z, r = 4, yazi = () => barisFaz == 2 ? "Çayla bitir (" + CAY + " TL)" : null, fn = () => { if (G.k.para < CAY) { Arayuz.KisaMesaj("Sekiz çay " + CAY + " TL eder."); return; } G.Para(-CAY, "Barış çayı"); Oyun.Baslat(Final(false)); } });
            Olay.Dinle("oyunBasladi", () => { barisFaz = 0; yuruyen.Clear(); sat?.Sil(); sat = null; satU = null; satT = 80; parkGizli = false; tik = 0; haberT = 0; gece = Gece; nobet = (int)(G.k.saat / 3) % 3; foreach (var u in uyeler) Yerles(u); });
            Olay.Dinle("isIptalOldu", o => { if ((string)o != "baris") return; barisFaz = 0; Topla(false); });
            Test.Deger("baykus", () => C.baykus); Test.Deger("kask", () => C.kask); Test.Deger("baris", () => C.baris); Test.Deger("barisfaz", () => barisFaz); Test.Deger("uyuyan", () => { int n = 0; foreach (var u in uyeler) if (u.uyur) n++; return n; }); Test.Deger("satas", () => sat != null ? satDedi ? 2 : 1 : 0); Test.Deger("donen", () => yuruyen.Count);
            Test.Ekle("cete", a => { string q = a[1]; if (q == "baris") Oyun.Baslat(BarisAkis()); else if (q == "satas") satT = 0; else if (q == "kavga") KavgaSonu(a[2], 2, a[3] == "1"); else if (q == "dovus") KavgaBaslat(a[2], int.Parse(a[3])); else if (q == "gerek") Debug.Log("[çete] " + Gerek(a[2])); else AsamaYaz(q, int.Parse(a[2])); });
        }
        public static void Adim(float dt)
        {
            if (!G.icerde) AtesAdim(dt); YuruAdim(dt); SatasAdim(dt); if (barisFaz == 2) TekerAdim(); if (barisFaz == 0) foreach (var u in uyeler) if (u.k.poz != Poz.Bekle && !u.k.sahipli) u.k.bakYon = u.eyon;   // yatan ve motorda oturan dönmez
            park.Acik = !parkGizli && !G.icerde && G.Uzak(210, 43) < 130; if (park.Acik && (G.kare & 7) == 0) park.Yaz(dt * 8); if ((tik -= dt) > 0) return; tik = 1; Zabita.gozcu = Gozcu;
            int nb = (int)(G.k.saat / 3) % 3; if (Gece != gece || nb != nobet) { gece = Gece; nobet = nb; Yerlestir(); }
            if (G.isAdi == null && G.k.itibar >= TANIS && !G.Isaret("cete.duyuldu")) { G.IsaretKoy("cete.duyuldu"); G.Bildir("Adın iki çeteye ulaştı", "Boş arsada Baykuşlar (19.00'dan sonra), sahilde Kırmızı Kasklılar seni merak ediyor.", Ikon.kisi); }
            if (!Gozcu || (haberT -= 1) > 0 || G.icerde || Yaris.aktif) return; float en = 80; foreach (var b in Bot.hepsi) if (b.siren) en = Mathf.Min(en, G.Uzak(b.x, b.z)); foreach (var a in Trafik.arabalar) if (a.siren) en = Mathf.Min(en, G.Uzak(a.x, a.z)); if (en < 80) { haberT = 75; Arayuz.KisaMesaj("Baykuş öttü: zabıta " + Mathf.RoundToInt(en / 10) * 10 + " metrede."); Ses.Cal("mesaj"); }
        }
    }
}
