using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using static Mahalle.Harita;
using Rnd = UnityEngine.Random;

namespace Mahalle
{
    /// Kavgadaki rakip. kisi: adı olan biri dövüşecekse (durduğu yerden başlar) · yoksa g görünüşüyle yenisi çıkar; x ve z ikisi de 0 ise oyuncunun önüne dizilir.
    public class Rakip { public string ad; public Gorunus g; public float can = 60, x, z, yon; public Kisi kisi; public Mesh ag; public bool sokak, ilk; public string laf; }   // ag: hazır görünüş (yayadan) · sokak: sataşınca çıkan kavga · ilk: ilk yumruğu yedi · laf: açılış sözü

    /// Yumruklu, kansız, çizgi film gibi kavga: eli kalkanı bekle, sıyrıl, boşluğunda vur; üçüncü vuruş Osmanlı tokadıdır. Sokakta herkese sataşılabilir (Bos). Rastgele basan bloka çarpar.
    public static class Kavga
    {
        public static bool aktif; public static float can = 100;   // can: oyuncunun Haysiyet çubuğu
        public static int Kalan { get { int n = 0; foreach (var e in erler) if (e.hal < Hal.Uc) n++; return n; } }

        enum Hal { Don, Yaklas, Kalk, Vur, Geri, Sersem, Uc, Otur, Kalkis, Git }
        sealed class Er
        {
            public bool yum; public Rakip r; public Nesne n; public Iskelet s; public Hal hal; public float x, y, z, yon, h, vx, vy, vz, don, can, enCok, t, sure, faz, w, v; public bool sol, sinirli, ani, vurdu, firsat, zincir, kutla; public int saldiri;
            public RectTransform ui, dolu, halka, disk; public Image halkaR, diskR; public Text el; public string simge;
            public Vector3 Yer => new Vector3(x, y + h, z); public bool Acik => hal >= Hal.Vur && hal <= Hal.Sersem;
        }
        // Süreler (sn) ve güçler. VURT: elin değdiği an · DOKUNMAZ: sıyrılırken tokat yemezsin · TAM: tam zamanında sayılan aralık
        const float VURT = .15f, SON = .36f, DOKUNMAZ = .34f, TAM = .25f, KACSN = .42f, KACMA = 25; static readonly float[] GUC = { 11, 13, 19 }; const float YENEN = 15;
        static readonly List<Er> erler = new List<Er>(); static Action<bool> bitince; static bool bitiyor; static Er hedef, sonEr; static int seri, tuttu, agirNo, sonuc = -1; static bool tVur, tSol, tTokat; static Poz Hamle => tTokat ? Poz.Tokat : Poz.Yumruk;
        static float tT = -1, tBek, tKuy, seriT, ipT, tutT, kGec = 9, kBek, kKuy, kYan, sT, siraT, cephe, mx, mz, gT, otur, sonCan; static bool kamBir; static string baslik, ipucu;

        static readonly string[] HAZIR = { "Geliyo!", "Kolla kendini!", "Yanağını hazırla!", "Al bakalım!", "Bu sana gelsin!" }, TUTTU = { "Tuttum!", "Yemezler!", "Elin boş kaldı!" }, ISKA = { "Iska mı?", "Nereye gitti bu?", "Rüzgâr yaptım!" };
        static readonly string[] YEDI = { "Yanağım!", "Ayıp oluyo ama!", "Kulağım çınladı!", "Bu sayılmaz!", "Anneme söylicem!" }, OTURDU = { "Ben biraz oturayım.", "Dünya mı dönüyor, ben mi?", "Tamam abi, sen haklısın.", "Kaç parmak? Altı.", "Bana bir su..." };
        static readonly string[] ATTI = { "Nasıl, tuzu yerinde mi?", "Bir tane daha?", "Eline değil yüzüne sağlık!" }, KACTI = { "Bunu kimseye anlatma!", "Ocakta yemeğim vardı!", "Ben zaten gidiyordum!" }, GULDU = { "Haysiyeti yerden topla!", "Selam söyle!", "Yarın yine gel!" };
        /// Mahallelinin adama göre cevabı: yumruğu yiyince lafı yapıştırıp kavgaya girer (Defne hariç; o yalnızca bakar).
        static readonly Dictionary<string, string> LAF = new Dictionary<string, string> { { "kadir", "O eli taksite yazarım." }, { "nuri", "Veresiye tokat da yok!" }, { "cemal", "Çayı dökeceksin, sakin!" }, { "defne", "Ciddi misin sen?" }, { "sevim", "Oklava getireyim mi yavrum?" }, { "hayri", "Kırk yıldır kimse beceremedi evladım." }, { "ramazan", "Ben günde iki yüz kere döndürüyorum, sen kimsin?" }, { "naim", "Karpuza da böyle vuruyorlar, hep yanlış!" }, { "fikret", "Yüzler bana lazım, dağıtma!" }, { "saban", "Memura el kalktı! Tutanak!" }, { "dursun", "Kuşları ürküttün!" }, { "ekrem", "Torna gibi elim var, deneme." }, { "selami", "İkinci el tokat almıyorum." }, { "midye", "Limonu gözüne sıkarım!" } };

        public static void Kur()
        {
            Olay.Dinle("oyunBasladi", Temizle); Olay.Dinle("dustu", () => { if (!aktif) { tT = -1; Oyuncu.ozel = null; } });
            Test.Deger("can", () => can); Test.Deger("kavga", () => aktif ? 1 : 0); Test.Deger("kavgasonuc", () => sonuc); Test.Deger("rakip", () => erler.Count); Test.Deger("kalan", () => Kalan);
            Test.Deger("elkalkti", () => Tehdit()?.t > .22f ? 1 : 0); Test.Deger("ucan", () => { foreach (var e in erler) if (e.hal == Hal.Uc && e.h > .5f) return 1; return 0; }); Test.Deger("siyrildi", () => aktif && kGec < .25f && kGec > .08f ? 1 : 0);
            // kavga oto 0.8 [kişi] · kavga rastgele [kişi] · kavga bos [kişi] (hiç basmaz) · kavga kac [kişi] · kavga kisi <id> [beceri]
            Test.Ekle("kavga", a => { if (a[1] == "kisi") { otoB = a.Length > 3 ? Test.F(a[3]) : -3; Baslat(new List<Rakip> { new Rakip { kisi = Kisiler.Al(a[2]) } }, null); if (otoB > -3) Girdi.oto = Oto; return; } int i = a[1] == "oto" ? 3 : 2; otoB = a[1] == "oto" ? Test.F(a[2]) : a[1] == "rastgele" ? -1 : a[1] == "kac" ? -2 : -3; if (!aktif) Baslat(Deneme(a.Length > i ? int.Parse(a[i]) : 3), null); if (otoB > -3) Girdi.oto = Oto; });
            Test.Ekle("onune", a => { var k = Kisiler.Al(a[1]); float u = a.Length > 2 ? Test.F(a[2]) : 1.05f, y = k.yon; Oyuncu.x = k.x + Mathf.Sin(y) * u; Oyuncu.z = k.z + Mathf.Cos(y) * u; Oyuncu.y = Zemin(Oyuncu.x, Oyuncu.z); Oyuncu.yon = Kamera.yaw = Mathf.Atan2(k.x - Oyuncu.x, k.z - Oyuncu.z); });   // onune <kişi id> [uzaklık]: tam karşısına geçer
            Test.Ekle("cetedurum", a => { foreach (var k in Kisiler.hepsi.Values) if (Cete.CetesiyleGel(k) != null) Debug.Log("[test] " + k.id + " " + k.x.ToString("0.0") + "," + k.z.ToString("0.0") + (k.gizli ? " gizli" : "") + (k.sahipli ? " sahipli" : "") + (k.konusuyor ? " konuşuyor" : "")); Debug.Log("[test] ben " + Oyuncu.x.ToString("0.0") + "," + Oyuncu.z.ToString("0.0") + " kilit " + G.kilit + " meşgul " + G.mesgul); });
            Test.Deger("onumde", () => Yakin ? 1 : 0); Test.Deger("sersem", () => sT > 0 ? 1 : 0);
            Test.EkleSira("kavgaolc", a => Olc(Test.F(a[1]), int.Parse(a[2]), int.Parse(a[3])));   // kavgaolc 0.8 3 10: denge ölçümü (−1 rastgele basar)
        }
        static void Temizle()
        {
            KamGeri(); foreach (var e in erler) Kaldir(e); erler.Clear(); aktif = bitiyor = false; bitince = null; can = 100; tT = -1; sT = tBek = kBek = tKuy = kKuy = otur = 0; kGec = 9; seri = 0; hedef = sonEr = null; agirNo++; Time.timeScale = 1;
        }
        static void Kaldir(Er e) { UiSil(e); var k = e.r.kisi; if (k != null) { k.sahipli = false; if (e.r.sokak) { k.x = k.ilkX; k.z = k.ilkZ; k.y = Zemin(k.x, k.z); k.yon = k.bakYon = k.ilkYon; } return; } var m = e.n.Ag; e.n.Sil(); if (e.r.ag == null) UnityEngine.Object.Destroy(m); }
        static void UiSil(Er e) { if (e.ui != null) UnityEngine.Object.Destroy(e.ui.gameObject); e.ui = null; }

        /// Kavgayı başlatır; bitince(true) oyuncu kazandı. "kavga" işini kendisi açar ve kapatır; kaybın parasını ve itibarını keser, kazancı çağıran verir.
        public static void Baslat(List<Rakip> r, Action<bool> son)
        {
            if (aktif || r == null || r.Count == 0 || G.icerde) { son?.Invoke(false); return; }
            Temizle(); aktif = true; bitince = son; Isler.Baslat("kavga"); if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true); gT = 0; siraT = 1; ipT = 9; tuttu = 0; mx = Oyuncu.x; mz = Oyuncu.z; if (G.ayar.kam == 1) { kamBir = true; G.ayar.kam = 3; } float ox = 0, oz = 0;   // birinci şahıs kavgada dışarı çıkar, sonunda döner
            for (int i = 0; i < r.Count; i++)
            {
                var q = r[i]; var e = new Er { r = q, can = q.can, enCok = q.can, faz = Rnd.value * 6 };
                if (q.kisi != null) { var k = q.kisi; k.sahipli = true; k.gizli = false; e.n = k.n; e.s = k.s; e.x = k.x; e.z = k.z; e.yon = k.bakYon; }
                else { e.s = new Iskelet(); e.n = new Nesne(q.ad ?? "Rakip", q.ag != null ? q.ag : Insan.Ag(q.g ?? Insan.Baykus(i)), e.s.m); e.x = q.x; e.z = q.z; if (q.x == 0 && q.z == 0) { float a = Kamera.yaw + (i - (r.Count - 1) * .5f) * .55f; e.x = Oyuncu.x + Mathf.Sin(a) * 5; e.z = Oyuncu.z + Mathf.Cos(a) * 5; } Carp(ref e.x, ref e.z, .32f, Zemin(e.x, e.z) + .3f); e.yon = Mathf.Atan2(Oyuncu.x - e.x, Oyuncu.z - e.z); }
                e.y = Zemin(e.x, e.z); e.n.Acik = true; UiKur(e); erler.Add(e); ox += e.x; oz += e.z; if (q.laf != null) Soyle(e, q.laf, 2.2f); if (q.ilk) { float dx = e.x - Oyuncu.x, dz = e.z - Oyuncu.z, u = Mathf.Max(.1f, Hip(dx, dz)); e.hal = Hal.Sersem; e.t = 0; e.sure = .9f; e.zincir = true; e.can -= GUC[0]; e.vx = dx / u * 2.4f; e.vz = dz / u * 2.4f; e.n.parla = .45f; seri = 1; seriT = 1; }
            }
            cephe = Mathf.Atan2(ox / r.Count - Oyuncu.x, oz / r.Count - Oyuncu.z); string lider = r[0].ad ?? r[0].kisi?.ad; baslik = lider == null ? r.Count == 1 ? "Kavga" : r.Count + " kişiyle kavga" : r.Count == 1 ? lider : lider + " ve " + (r.Count - 1) + " kişi";
            ipucu = Girdi.mobil ? "Eli kalkınca Kaçın, sonra Yumruk" : "Eli kalkınca " + Girdi.TusAd(Tus.Kacin) + " ile sıyrıl, sonra " + Girdi.TusAd(Tus.Tokat) + " ile vur"; Ses.Cal("gong"); Ses.Cal("sec");
        }

        // ---- Her kare
        public static void Adim(float dt)
        {
            if (!aktif) { BosTokat(dt); if (!aktif && erler.Count > 0) Dagil(dt); return; }
            if (erler.Count == 0) { Gosterge.cubuk = ("Haysiyet", can / 100, Arayuz.SARI); return; }   // yalnızca ekran düzeni denemesi
            gT += dt; bool dur = G.mesgul > 0 || Oyuncu.mod == Mod.Dusme || (G.kilit && !bitiyor); float ox = 0, oz = 0, yakin = 99; int n = 0;
            foreach (var e in erler) if (e.hal < Hal.Uc) { ox += e.x; oz += e.z; n++; yakin = Mathf.Min(yakin, Hip(e.x - Oyuncu.x, e.z - Oyuncu.z)); }
            if (n > 0) cephe += AciFark(cephe, Mathf.Atan2(ox / n - Oyuncu.x, oz / n - Oyuncu.z)) * Mathf.Min(1, dt * 1.6f) + Mathf.Sin(gT * .45f) * .3f * dt;
            if (!bitiyor && !dur) { Ben(dt); Sirala(dt, n); }
            for (int i = 0, sira = 0; i < erler.Count; i++) { var e = erler[i]; ErAdim(e, e.hal < Hal.Uc ? sira++ : 0, n, dt, dur); }
            for (int i = 0; i < erler.Count; i++) for (int j = i + 1; j < erler.Count; j++) { Er a = erler[i], b = erler[j]; float dx = b.x - a.x, dz = b.z - a.z, u = Hip(dx, dz); if (u < .95f && u > .01f && a.h <= 0 && b.h <= 0) { float q = (.95f - u) * .5f / u; if (a.hal < Hal.Otur) { a.x -= dx * q; a.z -= dz * q; } if (b.hal < Hal.Otur) { b.x += dx * q; b.z += dz * q; } } }
            if (!bitiyor)
            {
                if (yakin < 4.5f) { mx = Mathf.MoveTowards(mx, Oyuncu.x, dt * 1.4f); mz = Mathf.MoveTowards(mz, Oyuncu.z, dt * 1.4f); }
                if (Oyuncu.mod == Mod.Motor && Oyuncu.hiz < 3.5f && yakin < 1.7f) { Oyuncu.In(true); foreach (var e in erler) if (e.hal < Hal.Uc) { Soyle(e, "İn bakalım aşağı!"); break; } }
                if (Hip(Oyuncu.x - mx, Oyuncu.z - mz) > KACMA) { bitiyor = true; Oyun.Baslat(Bitis(false, true)); }
            }
            Gosterge.cubuk = ("Haysiyet", can / 100, can > 35 ? Arayuz.SARI : Arayuz.KIR); if ((ipT -= dt) > 0 || bitiyor) Gosterge.gorev = new GorevYazi { b = baslik, a = bitiyor ? null : ipucu };
            BenCiz(dt); Goz(dt); foreach (var e in erler) UiCiz(e);
        }
        static void Ben(float dt)
        {
            tBek -= dt; kBek -= dt; sT -= dt; kGec += dt; tKuy -= dt; kKuy -= dt; if ((seriT -= dt) <= 0) seri = 0; if (Girdi.Bas(Tus.Tokat)) tKuy = .2f; if (Girdi.Bas(Tus.Kacin)) kKuy = .12f; if (Oyuncu.mod != Mod.Yaya) { tT = -1; return; }
            if (kKuy > 0 && kBek <= 0 && sT <= 0 && (tT < 0 || tVur)) Siyril(); else if (tKuy > 0 && tT < 0 && tBek <= 0 && sT <= 0 && kGec > KACSN * .55f)
            {
                tKuy = 0; tT = 0; tVur = false; tSol = !tSol; hedef = Sec(3.3f); tTokat = seri >= 2 || hedef != null && hedef.firsat; Ses.Cal("iska", .55f); if (hedef != null) { float dx = hedef.x - Oyuncu.x, dz = hedef.z - Oyuncu.z, u = Mathf.Max(.01f, Hip(dx, dz)), v = Mathf.Clamp((u - 1.1f) / VURT, 0, 6); Oyuncu.It(dx / u * v, dz / u * v, VURT); }
            }
            if (tT < 0) return; tT += dt; if (!tVur && tT >= VURT) { tVur = true; Carpisma(); } if (tT > SON) tT = -1;
        }
        static void Siyril()
        {
            kKuy = 0; kGec = 0; tT = -1; var e = Tehdit(); kBek = e != null ? .8f : 1.25f; e ??= Sec(5); float x = Girdi.yon.x, y = Girdi.yon.y, a; if (Hip(x, y) > .3f) a = Kamera.yaw + Mathf.Atan2(x, y); else { float q = e != null ? Mathf.Atan2(Oyuncu.x - e.x, Oyuncu.z - e.z) : Oyuncu.yon + Mathf.PI; a = q + (Rnd.value < .5f ? 1.1f : -1.1f); }
            Oyuncu.It(Mathf.Sin(a) * 6.2f, Mathf.Cos(a) * 6.2f, .24f); kYan = Mathf.Sin(AciFark(Oyuncu.yon, a)) >= 0 ? 1 : -1; Ses.Cal("sicra", .7f); Toz(Oyuncu.Yer, 4);
        }
        static Er PacaEr(float x, float z) { Er s = null; float en = 1e9f; foreach (var e in erler) { if (e.hal >= Hal.Uc || e.hal == Hal.Sersem) continue; float u = Hip(e.x - x, e.z - z); if (u < en) { en = u; s = e; } } return s; }
        /// Köpeğin dalacağı paça: ayakta kalan rakiplerin en yakını.
        public static bool PacaYeri(float x, float z, out Vector3 p) { var e = aktif && !bitiyor && gT > 2.5f ? PacaEr(x, z) : null; p = e != null ? e.Yer : default; return e != null; }
        /// Köpek paçayı kaptı: rakip sersemler, haysiyetinden biraz gider.
        public static bool Paca(float x, float z, string laf) { var e = aktif && !bitiyor ? PacaEr(x, z) : null; if (e == null || e.can <= 0) return false; e.can = Mathf.Max(1, e.can - 7); e.n.parla = .4f; e.hal = Hal.Sersem; e.t = 0; e.sure = 1.1f; e.zincir = true; e.vx = e.vz = 0; Soyle(e, laf, 1.6f); return true; }
        static Er Tehdit() { foreach (var e in erler) if (e.hal == Hal.Kalk || e.hal == Hal.Vur) return e; return null; }
        /// Tokadın hedefi: en yakın; dengesi bozuk olan öne geçer.
        static Er Sec(float r) { Er s = null; float en = 1e9f; foreach (var e in erler) { if (e.hal >= Hal.Uc) continue; float u = Hip(e.x - Oyuncu.x, e.z - Oyuncu.z); if (u > r) continue; u -= e.firsat ? 3 : e.Acik ? 1 : 0; if (u < en) { en = u; s = e; } } return s; }
        static void Carpisma()
        {
            var e = hedef; float dx = 0, dz = 0, u = 99; if (e != null) { dx = e.x - Oyuncu.x; dz = e.z - Oyuncu.z; u = Mathf.Max(.01f, Hip(dx, dz)); dx /= u; dz /= u; } if (e == null || e.hal >= Hal.Uc || u > 1.95f) { tBek = .24f; seri = 0; return; }
            var p = new Vector3(e.x, e.y + 1.55f, e.z);
            if (e.hal == Hal.Kalk) { e.can -= 2; e.n.parla = .5f; Ses.Cal("tokat", .5f, p); Etki(p, dx, dz, .6f); if (e.can <= 0) Devir(e, dx, dz); return; }   // eli havadayken durmaz, yalnızca sızlar
            if (!e.Acik)   // gardı kapalı: elini tutar ve karşılık verir; üst üste ikincide karşılık anında gelir
            {
                Ses.Cal("carp", .45f, p); Etki(p, dx, dz, .4f); tBek = .55f; kBek = Mathf.Max(kBek, .55f); seri = 0; if (G.t - tutT > 3.5f) tuttu = 0; tutT = G.t; tuttu++; if (tuttu > 1 || Rnd.value < .6f) Soyle(e, G.Sec(TUTTU), 1.1f); if (Tehdit() != null) return;
                foreach (var r in erler) if (r.hal == Hal.Yaklas) r.hal = Hal.Don; e.hal = Hal.Yaklas; e.t = 0; e.sinirli = true; if (tuttu > 1) { tuttu = 0; e.ani = true; ipT = 5; } return;
            }
            tuttu = 0; if (!e.zincir) seri = 0; int q = Mathf.Min(seri, 2); bool sert = q == 2 || e.firsat, tk = tTokat; float g = GUC[q] * (e.firsat ? 1.6f : 1); e.firsat = false; seri = q == 2 || !e.zincir ? 0 : seri + 1; seriT = 1; if (q == 2) tBek = .42f; e.can -= g; e.n.parla = .45f; Vurus(tk, sert ? 1 : .85f, p); Etki(p, dx, dz, sert ? 1.25f : .9f); Kamera.sars = Mathf.Max(Kamera.sars, sert ? .4f : .2f); Kopru.Titret(sert ? 45 : 25);
            if (e.can <= 0) { Devir(e, dx, dz); return; } var y = e.Yer; Konusma.Balon(() => y, tk ? "ŞLAAAP!" : G.Sec(KUT), .8f, true); if (Rnd.value < .35f) Soyle(e, G.Sec(YEDI)); Agir(.12f, sert ? .07f : .035f);
            e.hal = Hal.Sersem; e.t = 0; e.sure = !e.zincir ? .3f : q == 2 ? .5f : .85f; if (q == 2) e.zincir = false; e.vx = dx * (q == 2 ? 6.5f : 1.6f); e.vz = dz * (q == 2 ? 6.5f : 1.6f);
        }
        /// Son tokat: rakip topaç gibi dönerek uçar, düştüğü yere oturur.
        static void Devir(Er e, float dx, float dz)
        {
            e.can = 0; e.hal = Hal.Uc; e.t = 0; e.h = .02f; e.vx = dx * 5; e.vz = dz * 5; e.vy = 5; e.don = 0; e.w = 0; e.firsat = false; can = Mathf.Min(100, can + 5); var y = e.Yer; Konusma.Balon(() => y, tTokat ? "OSMANLI TOKADI!" : "KÜÜÜT!", 1.1f, true); Vurus(tTokat, 1, y); Kamera.sars = Mathf.Max(Kamera.sars, .55f); Kopru.Titret(90); Agir(.25f, .5f); siraT = Mathf.Max(siraT, .9f);
            if (Kalan == 0 && !bitiyor) { bitiyor = true; Oyun.Baslat(Bitis(true, false)); }
        }
        static readonly string[] KUT = { "PAT!", "KÜT!", "GÜM!", "PATA!" };
        static void Vurus(bool tokat, float guc, Vector3 p) { if (tokat) Ses.Cal("tokat", guc, p); else { Ses.Cal("carp", guc * .8f, p); Ses.Cal("tokat", guc * .35f, p); } }
        static void Yedim(Er e, float dx, float dz)
        {
            can -= YENEN; sT = .42f; seri = 0; tT = -1; Oyuncu.It(dx * 4.2f, dz * 4.2f, .16f); Kamera.sars = Mathf.Max(Kamera.sars, .42f); Kopru.Titret(70); var p = Oyuncu.Yer; Vurus(!e.yum, 1, p); Oyuncu.n.parla = .45f; Etki(p + Vector3.up * 1.55f, dx, dz, 1); Konusma.Balon(() => p, e.yum ? G.Sec(KUT) : "ŞLAP!", .8f, true); if (Rnd.value < .4f) Soyle(e, G.Sec(ATTI));
            if (can <= 0) { can = 0; bitiyor = true; otur = .001f; Agir(.25f, .5f); Oyun.Baslat(Bitis(false, false)); }
        }
        /// Sırayla saldırırlar: biri bitmeden öteki başlamaz.
        static void Sirala(float dt, int n)
        {
            if (n == 0) return; foreach (var e in erler) if (e.hal >= Hal.Yaklas && e.hal <= Hal.Vur) return; if ((siraT -= dt) > 0) return; Er s = null; float en = 1e9f;
            foreach (var e in erler) if (e.hal == Hal.Don) { float p = Hip(e.x - Oyuncu.x, e.z - Oyuncu.z) + Rnd.value * 3 + (e == sonEr ? 2.5f : 0); if (p < en) { en = p; s = e; } }
            if (s == null) return; s.hal = Hal.Yaklas; s.t = 0; sonEr = s; siraT = G.Ras(.5f, 1) + (n == 1 ? .35f : 0);
        }
        static void ErAdim(Er e, int i, int n, float dt, bool dur)
        {
            float dx = Oyuncu.x - e.x, dz = Oyuncu.z - e.z, u = Mathf.Max(.01f, Hip(dx, dz)), bak = Mathf.Atan2(dx, dz), hx = e.x, hz = e.z, hizi = 0, ex = e.x, ez = e.z; dx /= u; dz /= u; if (dur && e.hal < Hal.Uc) { e.hal = Hal.Don; Ciz(e, dt, 0); return; } e.t += dt;
            switch (e.hal)
            {
                case Hal.Don: { if (bitiyor) break; float a = cephe + (i - (n - 1) * .5f) * (n > 2 ? 1 : 1.25f) + Mathf.Sin(gT * .8f + i * 2.1f) * .4f, R = 2.95f + (i & 1) * .4f; hx = Oyuncu.x + Mathf.Sin(a) * R; hz = Oyuncu.z + Mathf.Cos(a) * R; hizi = Hip(e.x - mx, e.z - mz) > 13 && u > 9 ? 0 : u > 6 ? 5 : 2.3f; break; }
                case Hal.Yaklas: hx = Oyuncu.x; hz = Oyuncu.z; hizi = u > 1.25f ? 4.4f : 0; if (u < 1.4f) { e.hal = Hal.Kalk; e.t = 0; e.sure = e.ani ? .28f : e.sinirli ? .5f : G.Ras(.62f, .98f); e.sinirli = e.ani = false; e.sol = Rnd.value < .5f; e.yum = Rnd.value < .65f; e.saldiri++; if (Rnd.value < .6f) Soyle(e, G.Sec(HAZIR), 1, .85f); Ses.Cal("tik", .5f, e.Yer); } else if (e.t > 2.8f) e.hal = Hal.Don; break;
                case Hal.Kalk: hx = Oyuncu.x; hz = Oyuncu.z; hizi = u > 1.3f ? 2.1f : 0; if (e.t >= e.sure) { e.hal = Hal.Vur; e.t = 0; e.vurdu = false; Ses.Cal("iska", .7f, e.Yer); } break;
                case Hal.Vur:
                    if (!e.vurdu && e.t >= VURT)
                    {
                        e.vurdu = true; bool uygun = Oyuncu.mod == Mod.Yaya && !bitiyor; if (uygun && kGec < DOKUNMAZ) { bool tam = kGec <= TAM; if (Rnd.value < .5f) Soyle(e, G.Sec(ISKA)); if (tam) { e.hal = Hal.Sersem; e.t = 0; e.sure = 1.45f; e.firsat = e.zincir = true; e.vx = Mathf.Sin(e.yon) * 2; e.vz = Mathf.Cos(e.yon) * 2; tBek = 0; Agir(.28f, .4f); Ses.Cal("iyi", .7f); } else { e.hal = Hal.Geri; e.t = 0; e.sure = .55f; } }
                        else if (uygun && u < 1.95f) { Yedim(e, dx, dz); e.hal = Hal.Don; } else { e.hal = Hal.Geri; e.t = 0; e.sure = .5f; }
                    }
                    break;
                case Hal.Geri: if (e.t > e.sure) e.hal = Hal.Don; break;
                case Hal.Sersem: if (e.t > e.sure) { e.hal = Hal.Don; e.firsat = e.zincir = false; } break;
                case Hal.Uc:
                    e.w = Mathf.Min(1, e.w + dt * 12); e.don += 17 * dt; e.x += e.vx * dt; e.z += e.vz * dt; e.vy -= 13 * dt; e.h += e.vy * dt;
                    if (e.h <= 0) { e.h = 0; e.hal = Hal.Otur; e.t = 0; Ses.Cal("dustu", 1, e.Yer); Toz(e.Yer, 9); Kamera.sars = Mathf.Max(Kamera.sars, .25f); Soyle(e, G.Sec(OTURDU), 2.6f, -.7f); } break;
                case Hal.Otur: { e.w = 1; float q = Mathf.Max(0, 1 - e.t * 1.6f); e.don += 13 * q * q * dt; e.x += e.vx * q * .5f * dt; e.z += e.vz * q * .5f * dt; if (((int)(G.t * 18) & 1) == 0 && u < 20) for (int k = 0; k < 3; k++) { float a = G.t * 4.5f + k * 2.1f; Oyun.parca.Ekle(new Vector3(e.x + Mathf.Sin(a) * .3f, e.y + 1.18f + Mathf.Sin(a * 2) * .04f, e.z + Mathf.Cos(a) * .3f), default, .12f, .045f, .03f, Arayuz.SARI, .95f); } break; }
                case Hal.Kalkis: e.w = Mathf.Max(0, 1 - e.t * 2.2f); e.don = Mathf.MoveTowards(e.don % TAU, 0, dt * 8); break;
            }
            if (e.hal < Hal.Uc)
            {
                float mdx = hx - e.x, mdz = hz - e.z, ml = Hip(mdx, mdz); if (ml > .05f && hizi > 0) { float s = Mathf.Min(hizi * dt, ml); e.x += mdx / ml * s; e.z += mdz / ml * s; } if (e.hal == Hal.Sersem) { float q = Mathf.Exp(-e.t * 6); e.x += e.vx * q * dt; e.z += e.vz * q * dt; }
                if (u < .9f && Oyuncu.mod == Mod.Yaya) { e.x -= dx * (.9f - u); e.z -= dz * (.9f - u); } if (e.hal != Hal.Sersem && e.hal != Hal.Geri) e.yon += AciFark(e.yon, bak) * Mathf.Min(1, dt * (e.hal == Hal.Vur ? 3 : 11));
            }
            if (e.hal != Hal.Kalkis) Carp(ref e.x, ref e.z, .32f, e.y + .3f); float v = dt > 0 ? Hip(e.x - ex, e.z - ez) / dt : 0; Ciz(e, dt, v);
        }
        static void Ciz(Er e, float dt, float v)
        {
            e.v += (v - e.v) * Mathf.Min(1, dt * 10); e.y += (Zemin(e.x, e.z) - e.y) * Mathf.Min(1, dt * 16); var o = new PozAyar { hiz = e.v, sol = e.sol }; Poz p = e.v > 3.6f ? Poz.Yuru : Poz.Gard; if (e.hal == Hal.Kalk) { p = e.yum ? Poz.Yumruk : Poz.Tokat; o.q = .35f * Mathf.Min(1, e.t / .2f); } else if (e.hal == Hal.Vur) { p = e.yum ? Poz.Yumruk : Poz.Tokat; o.q = .35f + .5f * Mathf.Min(1, e.t / (VURT * 1.3f)); } else if (e.hal == Hal.Sersem || (e.hal == Hal.Geri && e.t < .4f)) p = Poz.Sersem; else if (e.hal >= Hal.Otur) p = e.hal == Hal.Git ? Poz.Yuru : Poz.Bekle; if (e.kutla) p = Poz.Dans;
            e.s.Uygula(p, dt, o); if (e.w > 0) Durus(e.s.m, e.hal == Hal.Uc ? 0 : 1, G.t + e.faz, e.w, 1); if (e.hal == Hal.Otur && e.t < .14f) Durus(e.s.m, 0, G.t + e.faz, 1 - e.t / .14f, 1); if (e.hal == Hal.Kalk) { float q = Mathf.Min(1, e.t / .2f) * .16f; for (int i = 1; i < 7; i++) e.s.m[i] = Matrix4x4.Translate(new Vector3(0, .02f, -q)) * e.s.m[i]; }
            e.n.t.SetPositionAndRotation(e.Yer, Quaternion.Euler(0, (e.yon + e.don) * Mathf.Rad2Deg, 0)); e.n.Yaz(dt); var k = e.r.kisi; if (k != null) { k.x = e.x; k.y = e.y; k.z = e.z; k.bakYon = e.yon; }
        }
        static void BenCiz(float dt)
        {
            if (otur > 0) { otur += dt; Oyuncu.ozel = Poz.Bekle; Oyuncu.ozelAyar = default; Durus(Oyuncu.s.m, 1, G.t, otur < 50 ? Mathf.Min(1, otur * 6) : Mathf.Max(0, 1 - (otur - 50) * 2.2f), 1); Oyuncu.n.Yaz(0); return; }
            if (Oyuncu.mod != Mod.Yaya) { Oyuncu.ozel = null; Oyuncu.hedefYon = null; return; } var t = tT >= 0 ? hedef : Tehdit() ?? Sec(9); bool kos = !bitiyor && Girdi.kos && Girdi.yon.magnitude > .3f && tT < 0 && sT <= 0 && kGec > KACSN;
            if (kos) { Oyuncu.ozel = null; Oyuncu.hedefYon = null; return; } Oyuncu.hedefYon = t != null && t.hal < Hal.Uc ? Mathf.Atan2(t.x - Oyuncu.x, t.z - Oyuncu.z) : (float?)null;
            if (bitiyor && Kalan == 0) { Oyuncu.ozel = Poz.Bekle; Oyuncu.ozelAyar = new PozAyar { kol = true }; } else if (sT > 0) { Oyuncu.ozel = Poz.Sersem; Oyuncu.ozelAyar = default; } else if (tT >= 0) { Oyuncu.ozel = Hamle; Oyuncu.ozelAyar = new PozAyar { q = Mathf.Min(1, .12f + tT / SON * .9f), sol = tSol }; } else { Oyuncu.ozel = Poz.Gard; Oyuncu.ozelAyar = new PozAyar { hiz = Oyuncu.hiz }; }
            if (kGec < KACSN) { Durus(Oyuncu.s.m, 2, G.t, Mathf.Min(1, Mathf.Min(kGec * 14, (KACSN - kGec) * 7)), kYan); Oyuncu.n.Yaz(0); }
        }
        /// Insan.cs'te olmayan duruşlar, iskeletin üstüne w ağırlığıyla karışır. 0 havada dönme · 1 yerde oturma (yanağını tutar) · 2 sıyrılma (yan: 1 sağa)
        static readonly Vector3[] T = new Vector3[Insan.KEMIK]; static readonly Matrix4x4[] M = new Matrix4x4[Insan.KEMIK];
        static void Durus(Matrix4x4[] m, int tur, float f, float w, float yan)
        {
            const int KOK = 0, GOV = 1, KAF = 2, KS = 3, OS = 4, KL = 5, OL = 6, BS = 7, AS = 8, BL = 9, AL = 10; var kok = new Vector3(0, .88f, 0); for (int i = 0; i < T.Length; i++) T[i] = default;
            if (tur == 0) { kok.y = .95f; T[KOK] = new Vector3(-1.15f, 0, .25f * Mathf.Sin(f * 9)); T[GOV].x = .3f; T[KS].z = 2.1f + .3f * Mathf.Sin(f * 21); T[KL].z = -2.1f - .3f * Mathf.Cos(f * 21); T[BS] = new Vector3(-1.1f + .35f * Mathf.Sin(f * 17), 0, .35f); T[BL] = new Vector3(-.3f + .35f * Mathf.Cos(f * 17), 0, -.35f); T[AS].x = 1; T[AL].x = .6f; T[KAF] = new Vector3(.4f, 0, .3f); }
            else if (tur == 1) { kok.y = .17f; T[KOK].x = -.1f; T[GOV] = new Vector3(.12f + .04f * Mathf.Sin(f * 1.7f), 0, .07f * Mathf.Sin(f * 2.1f)); T[BS] = new Vector3(-1.45f, 0, .34f); T[BL] = new Vector3(-1.36f, 0, -.38f); T[AS].x = .06f; T[AL].x = .3f; T[KS] = new Vector3(-1.05f, 0, .12f); T[OS] = new Vector3(-2.15f, 0, -.35f); T[KL] = new Vector3(.5f, 0, -.4f); T[OL].x = -.12f; T[KAF] = new Vector3(.08f, .3f * Mathf.Sin(f * .9f), .22f * Mathf.Sin(f * 2.4f)); }
            else { kok.y = .7f; kok.x = .1f * yan; T[KOK].z = -.12f * yan; T[GOV] = new Vector3(-.3f, 0, -.5f * yan); T[KAF].z = .25f * yan; T[BS].x = T[BL].x = -.75f; T[AS].x = T[AL].x = 1.2f; T[BS].z = .3f; T[BL].z = -.3f; T[KS] = new Vector3(-.7f, 0, .9f); T[KL] = new Vector3(-.7f, 0, -.9f); T[OS].x = T[OL].x = -1.1f; }
            Insan.Matrisler(T, kok, M); for (int i = 0; i < M.Length; i++) { if (w >= .999f) { m[i] = M[i]; continue; } Matrix4x4 a = m[i], b = M[i], r = default; for (int q = 0; q < 16; q++) r[q] = a[q] + (b[q] - a[q]) * w; m[i] = r; }
        }
        /// Olağan takip kamerası kalır (Kamera.Sahne düğmeleri ve göstergeleri gizler); yalnızca yönü yavaşça rakiplerin ortasına, hafif yandan döner.
        static void Goz(float dt)
        {
            if (Oyuncu.mod == Mod.Motor) return; float ox = 0, oz = 0, en = 99; Er son = null; bool ayakta = Kalan > 0; foreach (var e in erler) if (e.hal >= Hal.Uc && (son == null || e.t < son.t)) son = e;
            foreach (var e in erler) { if (ayakta ? e.hal >= Hal.Uc : e != son) continue; float dx = e.x - Oyuncu.x, dz = e.z - Oyuncu.z, u = Mathf.Max(.1f, Hip(dx, dz)), k = e.hal == Hal.Kalk || e.hal == Hal.Vur ? 1.6f : 1; ox += dx / u * k; oz += dz / u * k; en = Mathf.Min(en, u); }
            if (en < 8 && Hip(ox, oz) > .3f) { float f = AciFark(Kamera.yaw, Mathf.Atan2(ox, oz) + .36f); if (Mathf.Abs(f) > .2f) Kamera.yaw += f * (1 - Mathf.Exp(-dt * 2)); } Kamera.egim += (.3f - Kamera.egim) * (1 - Mathf.Exp(-dt * 2));
        }
        static void KamGeri() { if (kamBir) G.ayar.kam = 1; kamBir = false; }
        /// Ağır çekim: oran hızında sn gerçek saniye.
        static void Agir(float oran, float sn) { agirNo++; Oyun.Baslat(AgirAkis(oran, sn, agirNo)); }
        static IEnumerator AgirAkis(float o, float sn, int no) { Time.timeScale = o; for (float t = 0; t < sn && no == agirNo; t += Time.deltaTime / Mathf.Max(.01f, Time.timeScale)) yield return null; if (no == agirNo) Time.timeScale = 1; }
        static void Soyle(Er e, string s, float sn = 1.5f, float yuk = .16f) => Konusma.Balon(() => e.Yer + Vector3.up * yuk, s, sn);
        static void Etki(Vector3 p, float dx, float dz, float g) { var q = Oyun.parca; q.Ekle(p, default, .13f, .1f, .5f * g, Arayuz.KREM, .75f); for (int i = 0; i < 9; i++) q.Ekle(p, new Vector3(dx * 2.6f + G.Ras(-2.4f, 2.4f), G.Ras(.4f, 3.4f), dz * 2.6f + G.Ras(-2.4f, 2.4f)) * g, G.Ras(.25f, .5f), .07f * g, .02f, (i & 1) == 0 ? Arayuz.SARI : Arayuz.KREM, 1, 7); }
        static void Toz(Vector3 p, int n) { for (int i = 0; i < n; i++) Oyun.parca.Ekle(p + new Vector3(G.Ras(-.3f, .3f), .12f, G.Ras(-.3f, .3f)), new Vector3(G.Ras(-1.7f, 1.7f), G.Ras(.2f, .9f), G.Ras(-1.7f, 1.7f)), G.Ras(.5f, .9f), .12f, .4f, new Color32(206, 192, 165, 255), .5f); }

        // ---- Bitiş
        static IEnumerator Bitis(bool kazandi, bool kacti)
        {
            sonuc = kazandi ? 1 : 0; sonCan = can; if (kazandi) { yield return new WaitForSeconds(G.test ? .5f : 1.1f); G.kilit = true; Ses.Cal("alkis"); Gosterge.NumaraYaz("Kavga sende kaldı", "Haysiyet " + Mathf.CeilToInt(can) + "/100"); yield return new WaitForSeconds(G.test ? .3f : 1.7f); }
            else if (kacti) { G.Itibar(-6, "Kavgadan kaçtın"); Gosterge.NumaraYaz("Tabana kuvvet", "Haysiyet yarı yolda kaldı"); Ses.Cal("kotu"); foreach (var e in erler) if (e.hal < Hal.Uc) Soyle(e, G.Sec(GULDU), 2); }
            else
            {
                G.kilit = true; Ses.Cal("dustu"); Toz(Oyuncu.Yer, 9); foreach (var e in erler) if (e.hal < Hal.Uc) { e.hal = Hal.Don; e.kutla = true; Soyle(e, G.Sec(GULDU), 2.4f); } yield return new WaitForSeconds(.45f); Ses.Cal("kotu"); int n = Mathf.Min(G.k.para, Mathf.Min(100, Mathf.CeilToInt(Mathf.Max(0, G.k.para) * .035f) * 10));
                Gosterge.NumaraYaz("Haysiyet sıfır", n > 0 ? "Kargaşada cebinden " + G.Tl(n) + " düştü" : "Cebinde düşecek para bile yoktu"); if (n > 0) G.Para(-n, "Kavgada düşürdün"); G.Itibar(-6, "Kaybedilen kavga"); yield return new WaitForSeconds(G.test ? .4f : 2.3f); otur = 50; yield return new WaitForSeconds(.45f);
            }
            foreach (var e in erler) { UiSil(e); e.kutla = false; if (e.hal >= Hal.Uc) { e.hal = Hal.Kalkis; e.t = 0; } } yield return new WaitForSeconds(.5f);
            for (int i = erler.Count - 1; i >= 0; i--) { var e = erler[i]; if (e.r.kisi != null && !e.r.sokak) { e.r.kisi.sahipli = false; erler.RemoveAt(i); continue; } e.hal = Hal.Git; e.t = -.25f * i; e.w = 0; e.don = 0; e.sol = kazandi; if (kazandi && i == 0) Soyle(e, G.Sec(KACTI), 2.2f); }
            otur = 0; tT = -1; Oyuncu.ozel = null; Oyuncu.hedefYon = null; if (!kacti) G.kilit = false; KamGeri(); aktif = bitiyor = false; if (G.isAdi == "kavga") Isler.Bitir("kavga", 0); var f = bitince; bitince = null; Olay.Yay("kavgaBitti", kazandi); f?.Invoke(kazandi);
        }
        /// Kavga bitti: yenilen koşarak, yenen yürüyerek uzaklaşır; gözden kaybolunca silinir.
        static void Dagil(float dt)
        {
            for (int i = erler.Count - 1; i >= 0; i--)
            {
                var e = erler[i]; e.t += dt; float dx = e.x - Oyuncu.x, dz = e.z - Oyuncu.z, u = Mathf.Max(.01f, Hip(dx, dz)), v = e.t < 0 ? 0 : e.sol ? 5.4f : 2.1f; if (e.r.kisi != null) { if (!Don(e, dt)) erler.RemoveAt(i); continue; } if (u > 40 || G.icerde || e.t > 16 || (e.t > 4 && !e.n.Gorunuyor)) { Kaldir(e); erler.RemoveAt(i); continue; }
                float a = Mathf.Atan2(dx, dz) + Mathf.Sin(e.faz) * .6f, ex = e.x, ez = e.z; e.x += Mathf.Sin(e.yon) * v * dt; e.z += Mathf.Cos(e.yon) * v * dt; var c = Carp(ref e.x, ref e.z, .32f, e.y + .3f); if (c != default) a = Mathf.Atan2(c.x + Mathf.Sin(a) * .7f, c.y + Mathf.Cos(a) * .7f); e.yon += AciFark(e.yon, a) * Mathf.Min(1, dt * 7); Ciz(e, dt, dt > 0 ? Hip(e.x - ex, e.z - ez) / dt : 0);
            }
        }

        /// Sataşılan mahalleli dükkânının önüne döner; varınca (ya da yol uzayınca) yerini alır ve false döner.
        static bool Don(Er e, float dt)
        {
            var k = e.r.kisi; float dx = k.ilkX - e.x, dz = k.ilkZ - e.z, u = Hip(dx, dz); if (u < .3f || e.t > 9 || G.Uzak(e.x, e.z) > 45 || G.icerde) { Kaldir(e); return false; }
            float ex = e.x, ez = e.z, v = e.t < 0 ? 0 : Mathf.Min(2.4f, u / Mathf.Max(.01f, dt)); e.x += dx / u * v * dt; e.z += dz / u * v * dt; Carp(ref e.x, ref e.z, .3f, e.y + .3f); e.yon += AciFark(e.yon, Mathf.Atan2(dx, dz)) * Mathf.Min(1, dt * 8); Ciz(e, dt, dt > 0 ? Hip(e.x - ex, e.z - ez) / dt : 0); return true;
        }

        // ---- Sokakta: kime vurursan karşılık verir. Mahalleli, çete, yaya, zabıta, odadaki arkadaşın.
        static bool Hazir => Oyuncu.mod == Mod.Yaya && Oyuncu.sirt == null && !G.icerde && G.OyuncuOzgur && !Isler.Kucuk && !Lunapark.Bindi; static float yakinT, dostT; static bool yakin_; static int dostSeri; static float dostSeriT;
        /// Önünde sataşılacak biri var (düğme yazısı için, saniyede 5 kez bakılır).
        public static bool Yakin => yakin_ && !aktif && Hazir && !Silah.Acik;
        /// Bir arkadaşınla dövüşüyorsun: kaçma düğmesi açık, Haysiyet çubuğu görünür.
        public static bool Dostla => dostT > 0;
        static void Onum(out Vector3 p, out float sx, out float sz, float u) { sx = Mathf.Sin(Oyuncu.yon); sz = Mathf.Cos(Oyuncu.yon); p = new Vector3(Oyuncu.x + sx * u, Oyuncu.y, Oyuncu.z + sz * u); }
        static Kisi KisiBul(Vector3 p, float r) { foreach (var k in Kisiler.hepsi.Values) if (!k.gizli && !k.sahipli && !k.konusuyor && Hip(k.x - p.x, k.z - p.z) < r) return k; return null; }
        static Arkadas DostBul(Vector3 p, float r) { foreach (var a in Oda.kisiler) if (a.Ortada && a.mod == OdaMod.Yaya && Hip(a.x - p.x, a.z - p.z) < r) return a; return null; }
        static void BosTokat(float dt)
        {
            kGec += dt; kBek -= dt; if (dostSeriT > 0 && (dostSeriT -= dt) <= 0) dostSeri = 0; if (dostT > 0) { dostT -= dt; if (dostT < 5) can = Mathf.Min(100, can + dt * 14); Gosterge.cubuk = ("Haysiyet", can / 100, can > 35 ? Arayuz.SARI : Arayuz.KIR); if (dostT <= 0) can = 100; }
            if ((yakinT -= dt) <= 0) { yakinT = .2f; yakin_ = false; if (Hazir) { Onum(out var q, out _, out _, .8f); yakin_ = KisiBul(q, 1) != null || Yayalar.Yakinda(q.x, q.z, 1) || DostBul(q, 1) != null; } }
            if (sT > 0) { sT -= dt; if (Oyuncu.mod != Mod.Yaya || sT <= 0) { sT = 0; if (Oyuncu.ozel == Poz.Sersem) Oyuncu.ozel = null; } return; }
            if (dostT > 0 && Hazir && kBek <= 0 && Girdi.Bas(Tus.Kacin)) { kGec = 0; kBek = .9f; float a = Hip(Girdi.yon.x, Girdi.yon.y) > .3f ? Kamera.yaw + Mathf.Atan2(Girdi.yon.x, Girdi.yon.y) : Oyuncu.yon + Mathf.PI; Oyuncu.It(Mathf.Sin(a) * 6.2f, Mathf.Cos(a) * 6.2f, .24f); Ses.Cal("sicra", .7f); Toz(Oyuncu.Yer, 4); }
            if (tT < 0) { if (!Girdi.Bakti(Tus.Tokat) || !Hazir || Oyuncu.havada || Oyuncu.ozel != null) return; Girdi.Bas(Tus.Tokat); tT = 0; tVur = false; tSol = !tSol; tTokat = dostSeri >= 2; Ses.Cal("iska", .7f); }
            if (!G.OyuncuOzgur || Oyuncu.mod != Mod.Yaya) { tT = -1; Oyuncu.ozel = null; return; } tT += dt; Oyuncu.ozel = Hamle; Oyuncu.ozelAyar = new PozAyar { q = Mathf.Min(1, .12f + tT / SON * .9f), sol = tSol }; if (tT > SON) { tT = -1; Oyuncu.ozel = null; return; }
            if (tVur || tT < VURT) return; tVur = true; Onum(out var p, out float sx, out float sz, .85f); Vector3 yz = p + Vector3.up * 1.5f;
            var d = DostBul(p, 1.15f); if (d != null) { bool tk = tTokat; dostSeri = tk ? 0 : dostSeri + 1; dostSeriT = 1.2f; dostT = Mathf.Max(dostT, 6); Vurdum(p, yz, sx, sz, tk); Oda.Yolla("yumruk", d.id, tk ? 2 : 1); return; }
            if (Zabita.Vur(p)) { Vurdum(p, yz, sx, sz, false); return; } var k = KisiBul(p, 1);
            if (k != null && k.id == "defne") { Konusma.Balon(k, LAF["defne"], 2.2f); Ses.Cal("kotu", .6f); return; }
            if (G.isAdi != null) { if (k != null) Konusma.Balon(k, "İşine bak, sonra dövüşürüz.", 2.2f); else if (Yayalar.Yakinda(p.x, p.z, 1.05f)) { Vurdum(p, yz, sx, sz, false); Zabita.Suc(.6f, "Yayaya vurdun"); } Olay.Yay("tokat", p); return; }   // iş üstündeyken kavga çıkmaz, yaya yalnızca düşer
            List<Rakip> l; if (k != null)
            {
                l = new List<Rakip>(); string s = LAF.TryGetValue(k.id, out var h) ? h : null; var ct = Cete.CetesiyleGel(k); if (ct == null) l.Add(new Rakip { kisi = k, can = k.id == "sevim" || k.id == "hayri" ? 85 : 62, sokak = true, ilk = true, laf = s ?? "Hoop, elini indir!" });
                else foreach (var u in ct) l.Add(new Rakip { kisi = u, can = 58, sokak = true, ilk = u == k, laf = u == k ? "Bana vurdu! Bana!" : null }); Zabita.Suc(k.id == "saban" ? 1 : .6f, k.id == "saban" ? "Memura el kaldırdın" : k.ad + " dayak yedi diye şikâyet var");
            }
            else { l = Yayalar.Satas(p.x, p.z); if (l.Count > 0) { Zabita.Suc(.6f, "Yayaya sataştın"); G.Itibar(-3, "Durduk yere sataştın"); } }
            if (l.Count == 0) { Olay.Yay("tokat", p); return; } Vurdum(p, yz, sx, sz, false); tT = -1; Oyuncu.ozel = null; Olay.Yay("tokat", p); Baslat(l, v => { if (v) G.Itibar(l.Count > 1 ? 5 : 2, "Sokak kavgası"); });
        }
        static void Vurdum(Vector3 p, Vector3 yz, float sx, float sz, bool tk) { Vurus(tk, 1, p); Etki(yz, sx, sz, tk ? 1.25f : 1); Konusma.Balon(() => p, tk ? "ŞLAAAP!" : G.Sec(KUT), .8f, true); Kamera.sars = Mathf.Max(Kamera.sars, tk ? .4f : .25f); Kopru.Titret(35); }
        /// Odadaki arkadaşın yumruğu bana geldi. guc 1 yumruk, 2 tokat.
        public static void DostVurdu(Arkadas a, int guc)
        {
            if (aktif || !Hazir || G.isAdi != null || a.mod != OdaMod.Yaya || a.Uzak > 4) return; dostT = 9; if (kGec < DOKUNMAZ + .1f) { Konusma.Balon(() => Oyuncu.Yer, "Yemedim!", 1); return; }
            float dx = Oyuncu.x - a.x, dz = Oyuncu.z - a.z, u = Mathf.Max(.1f, Hip(dx, dz)); dx /= u; dz /= u; bool tk = guc == 2; can -= tk ? 22 : 13; var p = Oyuncu.Yer; Vurus(tk, 1, p); Etki(p + Vector3.up * 1.5f, dx, dz, 1); Konusma.Balon(() => p, tk ? "ŞLAAAP!" : G.Sec(KUT), .8f, true); Oyuncu.n.parla = .45f; Kamera.sars = Mathf.Max(Kamera.sars, .4f); Kopru.Titret(70); tT = -1;
            if (can > 0) { Oyuncu.It(dx * 4.2f, dz * 4.2f, .16f); sT = .3f; Oyuncu.ozel = Poz.Sersem; Oyuncu.ozelAyar = default; return; } can = 100; dostT = 0; sT = 0; Oyuncu.ozel = null; Oda.Yolla("nakavt", a.id); Arayuz.KisaMesaj(a.ad + " seni yere serdi.", 2); Oyuncu.Dus(dx * 6, dz * 6, "yumruk");
        }

        // ---- Baş üstü çubuklar: el simgesinin çevresindeki halka kapanınca tokat gelir
        static void UiKur(Er e)
        {
            e.ui = Arayuz.Yer(Arayuz.Kutu(Arayuz.balonKok, "Rakip"), 0, 0, 0, 0, 0, 0); var p = Arayuz.Panel(e.ui, Arayuz.H(0x0d2839, .9f), 5); Arayuz.Yer(p.rectTransform, .5f, .5f, 0, 0, 62, 10); e.dolu = Arayuz.Panel(p.transform, Arayuz.CAY, 3).rectTransform; e.dolu.anchorMin = Vector2.zero; e.dolu.anchorMax = Vector2.one; e.dolu.offsetMin = new Vector2(2, 2); e.dolu.offsetMax = new Vector2(-2, -2);
            Image D(Color32 c, float b) { var i = Arayuz.Kutu(e.ui, "Daire").gameObject.AddComponent<Image>(); i.sprite = Arayuz.Daire(); i.color = c; i.raycastTarget = false; Arayuz.Yer(i.rectTransform, .5f, .5f, 0, 32, b, b); return i; }
            e.halkaR = D(Arayuz.H(0xf2b91f, .55f), 40); e.halka = e.halkaR.rectTransform; e.diskR = D(Arayuz.CAY, 40); e.disk = e.diskR.rectTransform; e.el = Arayuz.Simge(e.disk, Ikon.el, 23, Arayuz.KREM); e.simge = Ikon.el; e.el.rectTransform.anchoredPosition = Vector2.zero; e.ui.gameObject.SetActive(false);
        }
        static void UiCiz(Er e)
        {
            if (e.ui == null) return; bool g = e.hal < Hal.Uc && !bitiyor && G.mesgul == 0 && Arayuz.Ekrana(e.Yer + Vector3.up * 2.12f, out var p); if (e.ui.gameObject.activeSelf != g) e.ui.gameObject.SetActive(g); if (!g) return; Arayuz.Ekrana(e.Yer + Vector3.up * 2.12f, out p); e.ui.anchoredPosition = p; e.dolu.anchorMax = new Vector2(Mathf.Clamp01(e.can / e.enCok), 1);
            bool kalk = e.hal == Hal.Kalk || (e.hal == Hal.Vur && !e.vurdu); bool gor = kalk || e.firsat; if (e.disk.gameObject.activeSelf != gor) { e.disk.gameObject.SetActive(gor); e.halka.gameObject.SetActive(gor); } if (!gor) return; string s = e.firsat ? Ikon.tokat : Ikon.el; if (s != e.simge) { e.simge = s; e.el.text = s; }
            if (e.firsat) { e.diskR.color = Arayuz.YES; e.halka.localScale = Vector3.one * (1.15f + .15f * Mathf.Sin(G.t * 14)); e.halkaR.color = Arayuz.H(0xfff3d6, .45f); return; } float kal = e.hal == Hal.Kalk ? e.sure - e.t + VURT : VURT - e.t; bool simdi = kal < .3f; e.diskR.color = simdi ? Arayuz.KIR : Arayuz.CAY; e.halkaR.color = simdi ? Arayuz.H(0xfff3d6, .8f) : Arayuz.H(0xf2b91f, .5f); e.halka.localScale = Vector3.one * (1 + Mathf.Clamp01(kal / 1.1f) * 1.7f);
        }

        // ---- Deneme sürücüsü
        static float otoB, otoT; static int otoNo; static bool otoK;
        static List<Rakip> Deneme(int n) { var l = new List<Rakip>(); for (int i = 0; i < n; i++) l.Add(new Rakip { ad = i == 0 ? "Deneme Baykuş" : null, g = Insan.Baykus(i) }); return l; }
        static void Oto()
        {
            if (!aktif) { Girdi.oto = null; Girdi.yon = default; return; } if (otoB == -2) { Girdi.yon = new Vector2(0, -1); Girdi.kos = true; return; } otoT -= Time.deltaTime;
            if (otoB < 0) { if (otoT <= 0) { otoT = G.Ras(.12f, .3f); float q = Rnd.value; if (q < .6f) Girdi.Ver(Tus.Tokat); else if (q < .9f) Girdi.Ver(Tus.Kacin); } return; }
            var e = Tehdit(); if (e != null) { int no = e.saldiri * 10 + erler.IndexOf(e); if (no != otoNo) { otoNo = no; otoK = Rnd.value < otoB; } float kal = e.hal == Hal.Kalk ? e.sure - e.t + VURT : VURT - e.t; if (otoK && kal < .16f && kal > 0 && !e.vurdu) Girdi.Ver(Tus.Kacin); return; }
            foreach (var q in erler) if (q.Acik && q.hal != Hal.Vur && Hip(q.x - Oyuncu.x, q.z - Oyuncu.z) < 3.2f && tT < 0) { Girdi.Ver(Tus.Tokat); break; }
        }
        static IEnumerator Olc(float b, int n, int adet)
        {
            int kaz = 0; float sn = 0, kc = 0; for (int i = 0; i < adet; i++) { bool bit = false; float t0 = G.t; int say = n; Baslat(Deneme(say), v => { bit = true; if (v) { kaz++; kc += sonCan; } }); otoB = b; Girdi.oto = Oto; while (!bit) yield return null; sn += G.t - t0; yield return null; }
            Debug.Log("[test] kavga ölçümü: beceri " + b.ToString("0.0") + " · " + n + " rakip · kazandı " + kaz + "/" + adet + " · ortalama " + (sn / adet).ToString("0") + " sn · kalan haysiyet " + (kaz > 0 ? kc / kaz : 0).ToString("0"));
        }
    }
}
