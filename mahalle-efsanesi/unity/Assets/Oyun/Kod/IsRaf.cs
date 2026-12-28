using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;
using static Mahalle.Arayuz;

namespace Mahalle
{
    /// Veresiye Hilmi'nin bakkalı: konuşma sahnesi ve 45 saniyelik raf dizme oyunu.
    /// Ürünler, kedi ve Hilmi'nin yüzü tek renkli çokgenlerle çizilir (Sekil); her raf ayrı bir ağdır, yalnızca değişince yeniden kurulur.
    public static class IsRaf
    {
        static Oynanis o; static readonly List<int> torba = new List<int>(); static string sonSelam; static int sonOdeme;   // o: süren oyun, yoksa null

        public static void Kur()
        {
            var N = Kisiler.Al("nuri"); N.konus = Hilmi; N.etiket = () => G.isAdi == "cay" || G.isAdi == "kavga" || o != null ? null : "Hilmi'yle konuş";
            Olay.Dinle("oyunBasladi", () => { o = null; torba.Clear(); }); Olay.Dinle("bayildi", () => o?.Birak());
            Telefon.isler.Add(() => { float s = G.Soguk("raf"); int r = G.k.is_.rafRekor; return new Satir { ikon = Ikon.paket, ad = "Raf dizme", alt = "Veresiye Hilmi'nin bakkalı, 45 saniye. " + (s > 0 ? "Yeni koli " + SogukYaz(s) + "." : r > 0 ? "Koli hazır, rekorun " + r + " ürün." : "Koli hazır, 20–330 TL."), dugme = "Yol tarifi", fn = () => { Telefon.Kapat(); Rehber.Git("bakkal"); } }; });
            Test.Deger("rafHal", () => o?.hal ?? 0); Test.Deger("rafDogru", () => o?.dogru ?? 0); Test.Deger("rafYanlis", () => o?.yanlis ?? 0); Test.Deger("rafSeri", () => o?.seri ?? 0); Test.Deger("rafOnay", () => o?.onay != null ? 1 : 0); Test.Deger("rafKedi", () => o?.kd ?? 0);
            Test.Deger("rafSoguk", () => G.Soguk("raf")); Test.Deger("rafRekor", () => G.k.is_.rafRekor); Test.Deger("rafKez", () => G.k.is_.raf); Test.Deger("rafOdeme", () => sonOdeme);
            Test.Ekle("raf", Dene);   // raf ac · oto 0.9 [sn] · dur · koy 2 · dogru 5 · yanlis 2 · sure 3 · kedi · hepsi · cam · indirim · cik · birak · devam · al
        }
        public static void Adim(float dt) => o?.Adim(dt);
        /// Raf oyununu açar; başka iş sürüyorsa false.
        public static bool Basla() { if (o != null || !Isler.Baslat("raf")) return false; o = new Oynanis(); return true; }
        static IEnumerator Ac() { float t = 0; do { t += Time.deltaTime; yield return null; } while ((G.kilit || G.mesgul > 0) && t < 3); Basla(); }
        static string SogukYaz(float s) => s < 1 ? "birazdan" : Mathf.CeilToInt(s) + " saat sonra";
        static void Dene(string[] a)
        {
            string k = a.Length > 1 ? a[1] : "ac"; float n = a.Length > 2 ? Test.F(a[2]) : 1; if (o == null && (k == "ac" || k == "oto")) Basla(); if (o == null) { Debug.Log("[test] raf oyunu açık değil"); return; }
            switch (k) { case "oto": o.oto = a.Length > 2 ? n : .9f; if (a.Length > 3) o.otoHiz = Test.F(a[3]); break; case "dur": o.oto = -1; break; case "koy": o.Koy((int)n - 1); break; case "dogru": o.Yap((int)n, true); break; case "yanlis": o.Yap((int)n, false); break; case "sure": o.sure = n; break; case "kedi": o.KediGel(); break; case "hepsi": o.HepsiniAc(); break; case "cam": o.Zorla(true); break; case "indirim": o.Zorla(false); break; case "cik": o.Carpi(); break; case "birak": o.Birak(); break; case "devam": o.OnayKapat(); break; case "al": o.Al(); break; }
        }

        // ================================================================ Hilmi
        static IEnumerator Hilmi()
        {
            var N = Kisiler.Al("nuri"); string s;
            if (!G.Isaret("nuri")) { G.IsaretKoy("nuri"); yield return Konusma.Konus(N, new[] { "…peşin… hrrr… Hı? Uyumuyordum, gözüm kapalı hesap yapıyordum.", "Ben Hilmi. Şu veresiye defteri de ailenin büyüğü; yanında yüksek sesle \"yaz\" deme." }); s = "Koli geldi, belim gelmedi: 45 saniyede ürünleri doğru rafa diz, paranı al."; }
            else s = Selam();
            while (true)
            {
                float sg = G.Soguk("raf"); bool dolu = G.isAdi != null, zab = G.k.zabita.yildiz >= 1;
                yield return Konusma.Konus(N, s, new Secenek("Raf dizeyim", dolu ? "elinde iş var" : zab ? "zabıta peşinde" : sg > 0 ? SogukYaz(sg) : "45 saniye", dolu || zab || sg > 0), "Alışveriş", "Muhabbet", "Kolay gelsin.");
                int c = Konusma.secim; if (c == 0) { Oyun.Baslat(Ac()); yield break; }
                if (c == 1) { yield return Yasam.Alisveris("bakkal"); yield break; }
                if (c != 2) { Konusma.Balon(() => N.Yer, G.Sec("Peşin gel, yine gel.", "Kapıyı çekme, menteşe kırık.", "Hrrr…", "Güle güle. Bunu da yazdım."), 2.4f); yield break; }
                yield return Konusma.Konus(N, Muhabbet()); s = G.Sec("Başka? Konuşmak bedava, bak onu indirimden veriyorum.", "Neyse, laf rafı doldurmuyor.", "Lafı çok uzattık. Laf parayla olsa zengindim.", "Ee, başka ne vardı?");
            }
        }
        /// Karşılama: saat, unvan, borç, cep ve rafların durumuna göre; aynı söz üst üste gelmez.
        static string Selam()
        {
            var k = G.k; float s = k.saat; int r = G.Rutbe(k.itibar); var l = new List<string>(); void E(params string[] a) => l.AddRange(a);
            if (k.zabita.yildiz >= 1) return "Arkandaki üniformalı bey müşteri mi? Değilse önce onu atlat."; if (Motor.Cekik) E("Motoru kilitlemişler. Rafa yürüyerek de ulaşılıyor, üzülme.", "Motorsuz kalmışsın. Kolinin tekeri de yok, bak dimdik duruyor.");
            if (s >= 6 && s < 10) E("Günaydın. Ekmek sıcak, ben daha ısınmadım.", "Erkencisin. Defteri açtım, gözümü daha açmadım."); else if (s >= 10 && s < 16) E("…yazmam… hrrr… Hı! Uyumuyordum, sayım yapıyordum. İçimden.", "Bu saatte para da uyur, ben de. Buyur."); else if (s >= 16 && s < 21) E("Akşam ekmeği yarım saate gelir. Yarım saat dediğim, dündü.", "Akşamüstü herkes \"yaz deftere\" der. Kalemi sakladım."); else E("Gece açığım çünkü kepenk inmiyor. Buyur.", "Bu saatte gelen ya açtır ya borçlu. Hangisisin?");
            E(r <= 1 ? "Kimlerdensin? Defterde adın yok, iyiye işaret." : r == 2 ? "Sana veresiye düşünüyorum. Vermiyorum ama düşünüyorum." : r == 3 ? "Hoş geldin birader. Sandalye yok ama hoş geldin." : r == 4 ? "Abi hoş geldin. Fiyat aynı, saygı bedava." : "Efsane dükkâna girdi! Şu camın önünde biraz dur, müşteri gelsin.");
            if (Borc.Bitti) E("Borcu kapatmışsın. Deftere bakıp bakıp duygulandım."); else if (Borc.Gecikti) E("Kadir seni sordu. \"Görmedim\" dedim, onu da deftere yazdım: bir yalan."); else if (Borc.KalanGun == 0) E("Kadir'in taksiti bugünmüş. Bende para yok ama koli çok.");
            if (k.para < 40) E("Cebinden rüzgâr sesi geliyor. Koli dizersen diner."); if (G.Soguk("raf") > 0) E("Rafları yeni dizdin. Bırak, millet biraz dağıtsın."); if (k.is_.rafRekor >= 30) E("Rafları öyle diziyorsun ki müşteri bozmaya kıyamıyor. Satış düştü.");
            string q; int d = 0; do q = l[UnityEngine.Random.Range(0, l.Count)]; while (q == sonSelam && ++d < 9); return sonSelam = q;
        }
        static readonly string[][] LAF = {
            new[] { "Veresiye olur mu diyeceksin, gözünden okudum.", "(Duvardaki tabelayı gösterdi: \"Veresiyemiz yoktur.\") (Altındakini de: \"Üstteki tabela ciddidir.\")" }, new[] { "Bu defterde kırk yıllık borç var. Üçü taşındı, ikisi belediye başkanı oldu.", "Taşınanlardan umudum var." },
            new[] { "Kedim Kuruş, dükkânın muhasebecisidir.", "Fareyi yakalar, faturayı yer." }, new[] { "Bir gün uyumadım, üç müşteri geldi. Ertesi gün uyudum, dört müşteri geldi.", "Demek ki uyurken daha ucuz görünüyorum." },
            new[] { "Çocuk gazozun fiyatını sordu, söyledim. \"Bakması?\" dedi.", "O günden beri bakması bedava." }, new[] { "Kadir bana da borç teklif etti. Faizi duyunca uykum kaçtı.", "Benim uykum kaçmaz evladım. O gün kaçtı." },
            new[] { "Köşeye süpermarket açılacakmış. Kapısı kendi kendine açılıyormuş.", "Benimki de açılıyor. Menteşe kırık." }, new[] { "Sevim benden bir bardak un aldı. Yıl bin dokuz yüz doksan sekiz.", "Kek yapmış, bana getirmedi. Sayfa on iki." },
            new[] { "Defteri bir kere kaybettim, mahalle üç gün bayram etti.", "Meğer başımın altındaymış. Yastık diye yatıyordum." }, new[] { "İndirim yapacaktım. Etiketi yazarken elim titredi.", "\"Yüzde iki\" yazmışım. O bile ağır geldi." },
            new[] { "Terazim doğru tartar, yanlış okuyan benim.", "Geçen birine yarım kilo peynir yerine teraziyi verdim." }, new[] { "Emin çayı yazıyor, ben şekeri yazıyorum. Yirmi yıldır ödeşemedik.", "Ödeşirsek konuşacak şeyimiz kalmaz." },
            new[] { "Dün biri peşin para uzattı. Elim ayağıma dolaştı.", "Kasanın anahtarını bulana kadar adam emekli oldu." }, new[] { "Gece rafları dinlerim. Cips hışırdar, gazoz fısıldar.", "Nohut hiç konuşmaz. En güvendiğim odur." } };
        static string[] Muhabbet() { if (torba.Count == 0) for (int i = 0; i < LAF.Length; i++) torba.Insert(UnityEngine.Random.Range(0, torba.Count + 1), i); int q = torba[0]; torba.RemoveAt(0); return LAF[q]; }

        // ================================================================ Vektör çizim
        static float px = 1; static readonly Sekil gec = new Sekil();   // px: bir ekran pikseli kaç birim · gec: geçici çizim
        /// Dışbükey düz renk çokgenler topluluğu. Bir kez kurulur; Bas ile istenen yere, boya, açıya basılır. Kenarı bir piksel yumuşar.
        sealed class Sekil
        {
            readonly List<Vector2> p = new List<Vector2>(), n = new List<Vector2>(); readonly List<Color32> c = new List<Color32>(); readonly List<int> u = new List<int>(); static readonly Vector2[] q = new Vector2[64]; static int k;
            public Sekil Sil() { p.Clear(); n.Clear(); c.Clear(); u.Clear(); return this; }
            void Kapat(int renk, float alfa)
            {
                var r = H(renk, alfa); var s0 = r; s0.a = 0; int b = p.Count; float al = 0; for (int i = 0; i < k; i++) { var e = q[i]; var g = q[(i + 1) % k]; al += e.x * g.y - g.x * e.y; } float s = al >= 0 ? 1 : -1;
                for (int i = 0; i < k; i++) { Vector2 m = q[i], d1 = (m - q[(i + k - 1) % k]).normalized, d2 = (q[(i + 1) % k] - m).normalized, n1 = new Vector2(d1.y, -d1.x) * s, n2 = new Vector2(d2.y, -d2.x) * s, nn = (n1 + n2) / Mathf.Max(.35f, 1 + Vector2.Dot(n1, n2)); p.Add(m); n.Add(nn * -.5f); c.Add(r); p.Add(m); n.Add(nn * .5f); c.Add(s0); }
                for (int i = 1; i < k - 1; i++) { u.Add(b); u.Add(b + i * 2); u.Add(b + i * 2 + 2); } for (int i = 0; i < k; i++) { int a = b + i * 2, d = b + (i + 1) % k * 2; u.Add(a); u.Add(a + 1); u.Add(d + 1); u.Add(a); u.Add(d + 1); u.Add(d); }
            }
            static void Kose(float x, float y, float r, float a0) { if (r <= 0) { q[k++] = new Vector2(x, y); return; } int m = r < 4 ? 2 : 4; for (int i = 0; i <= m; i++) { float a = (a0 + 90f * i / m) * Mathf.Deg2Rad; q[k++] = new Vector2(x + Mathf.Cos(a) * r, y + Mathf.Sin(a) * r); } }
            /// Dikdörtgen (sol alt köşe, en, boy). r: köşe yarıçapı, ra: alt köşeler farklıysa.
            public void D(float x, float y, float en, float boy, int renk, float r = 0, float alfa = 1, float ra = -1) { if (ra < 0) ra = r; k = 0; Kose(x + en - ra, y + ra, ra, -90); Kose(x + en - r, y + boy - r, r, 0); Kose(x + r, y + boy - r, r, 90); Kose(x + ra, y + ra, ra, 180); Kapat(renk, alfa); }
            /// Elips (merkez, yarıçaplar).
            public void E(float x, float y, float rx, float ry, int renk, float alfa = 1) { int m = rx + ry < 9 ? 10 : rx + ry < 40 ? 18 : 32; k = 0; for (int i = 0; i < m; i++) { float a = i * Mathf.PI * 2 / m; q[k++] = new Vector2(x + Mathf.Cos(a) * rx, y + Mathf.Sin(a) * ry); } Kapat(renk, alfa); }
            /// Dışbükey çokgen: x,y,x,y…
            public void P(int renk, params float[] xy) { k = 0; for (int i = 0; i < xy.Length; i += 2) q[k++] = new Vector2(xy[i], xy[i + 1]); Kapat(renk, 1); }
            public void Pa(float alfa, int renk, params float[] xy) { k = 0; for (int i = 0; i < xy.Length; i += 2) q[k++] = new Vector2(xy[i], xy[i + 1]); Kapat(renk, alfa); }
            /// Kalın çizgi.
            public void L(float x0, float y0, float x1, float y1, float kal, int renk, float alfa = 1) { var d = new Vector2(x1 - x0, y1 - y0).normalized * kal * .5f; float ux = d.x * .5f, uy = d.y * .5f; k = 4; q[0] = new Vector2(x0 - ux + d.y, y0 - uy - d.x); q[1] = new Vector2(x1 + ux + d.y, y1 + uy - d.x); q[2] = new Vector2(x1 + ux - d.y, y1 + uy + d.x); q[3] = new Vector2(x0 - ux - d.y, y0 - uy + d.x); Kapat(renk, alfa); }
            /// ak: beyaza çalma (parlama) · renk ≥ 0: tek renge boyar.
            public void Bas(VertexHelper vh, float x, float y, float sx, float sy, float aci = 0, float alfa = 1, float ak = 0, int renk = -1)
            {
                int b = vh.currentVertCount; float co = Mathf.Cos(aci), si = Mathf.Sin(aci);
                for (int i = 0; i < p.Count; i++) { float a = p[i].x * sx + n[i].x * px, e = p[i].y * sy + n[i].y * px; var r = c[i]; if (renk >= 0) { r.r = (byte)(renk >> 16); r.g = (byte)(renk >> 8); r.b = (byte)renk; } if (ak > 0) { r.r += (byte)((255 - r.r) * ak); r.g += (byte)((255 - r.g) * ak); r.b += (byte)((255 - r.b) * ak); } if (alfa < 1) r.a = (byte)(r.a * alfa); vh.AddVert(new Vector3(x + a * co - e * si, y + a * si + e * co), r, Vector4.zero); }
                for (int i = 0; i < u.Count; i += 3) vh.AddTriangle(b + u[i], b + u[i + 1], b + u[i + 2]);
            }
        }
        [RequireComponent(typeof(CanvasRenderer))] sealed class Cizer : MaskableGraphic { public Action<VertexHelper> ciz; protected override void OnPopulateMesh(VertexHelper vh) { vh.Clear(); ciz?.Invoke(vh); } }
        sealed class Dokun : MonoBehaviour, IPointerDownHandler, IDragHandler, IPointerUpHandler { public Action<PointerEventData> bas, sur, birak; public void OnPointerDown(PointerEventData e) => bas(e); public void OnDrag(PointerEventData e) => sur(e); public void OnPointerUp(PointerEventData e) => birak(e); }
        static void Ger(RectTransform r) { r.anchorMin = Vector2.zero; r.anchorMax = Vector2.one; r.pivot = Vector2.zero; r.offsetMin = r.offsetMax = Vector2.zero; }   // tam kaplar, köken sol altta
        static Cizer CizerKoy(Transform ust, string ad, Action<VertexHelper> f) { var r = Kutu(ust, ad); Ger(r); var c = r.gameObject.AddComponent<Cizer>(); c.raycastTarget = false; c.ciz = f; return c; }
        static int Ton(int c, float k) { int r = c >> 16, g = c >> 8 & 255, b = c & 255; if (k <= 1) { r = (int)(r * k); g = (int)(g * k); b = (int)(b * k); } else { k = Mathf.Min(1, k - 1); r += (int)((255 - r) * k); g += (int)((255 - g) * k); b += (int)((255 - b) * k); } return r << 16 | g << 8 | b; }   // k<1 koyu, k>1 açık
        static bool Acik(int c) => (c >> 16) * .3f + (c >> 8 & 255) * .59f + (c & 255) * .11f > 150;

        // ================================================================ Ürünler
        static readonly string[] KAT = { "Bakliyat", "Temizlik", "Atıştırmalık", "İçecek", "Süt" }, KATK = { "bakliyat", "temizlik", "atıştırmalık", "içecek", "süt" }; static readonly int[] KATRENK = { 0xd39a2b, 0x2f86c4, 0xc8452f, 0x3f9b62, 0x9cc7da };
        enum Bic { Kutu, Yatik, Poset, Kese, Sise, Cam, Bidon, Sprey, Kap, Kavanoz, Teneke, Icecek, Karton }
        /// a gövde, b etiket, v kapak/şerit rengi. Çizim uzayı: taban ortası (0,0), en uzun ürün ≈ 100 birim. t*: marka yazısının yeri.
        sealed class Urun
        {
            public int kat, a, b, v; public string ad, tur, amb; public Bic bic; public float en, boy, tx, ty, tw, th; public bool koyuYazi; Sekil s;
            public bool Cam => bic == Bic.Cam || bic == Bic.Kavanoz; public Sekil S => s ?? (s = Ciz(this));   // Cam: kırılacak
            public void Et(float x, float y, float w, float h, int zemin) { tx = x; ty = y; tw = w; th = h; koyuYazi = Acik(zemin); }
        }
        static Urun U(int kat, string ad, string tur, Bic bic, int a, int b, int v, string amb) => new Urun { kat = kat, ad = ad, tur = tur, bic = bic, a = a, b = b, v = v, amb = amb };
        static readonly Urun[] URUN = {
            U(0, "Tırıvırı", "Makarna", Bic.Poset, 0xf0c23a, 0xfff6dd, 0xc8401f, "makarna"), U(0, "Dişkıran", "Nohut", Bic.Poset, 0xdcb671, 0x6b3f1d, 0xc8401f, "nohut"), U(0, "Lapamaz", "Pirinç", Bic.Poset, 0xf4f1e6, 0x2f7f5b, 0x2f7f5b, "pirinc"), U(0, "Mahcup", "Fasulye", Bic.Kese, 0xd8c7a0, 0x8a2f24, 0x8a2f24, "fasulye"),
            U(0, "Firari", "Mercimek", Bic.Poset, 0xdb6a32, 0xfff0d0, 0x7a2a12, "mercimek"), U(0, "Tozduman", "Un", Bic.Kese, 0xf6efe0, 0x2b5a86, 0xd9a02c, "basak"), U(0, "Teketek", "Bezelye", Bic.Kavanoz, 0x6fa544, 0xfff6dd, 0x3b6e2c, "bezelye"),
            U(1, "Köpürdek", "Deterjan", Bic.Bidon, 0x2f7fc0, 0xffffff, 0xf2b91f, "kopuk"), U(1, "Renkkaçtı", "Çamaşır Suyu", Bic.Bidon, 0xeef3f6, 0x1f5fa8, 0x1f5fa8, "tisort"), U(1, "Kaydırak", "Sabun", Bic.Yatik, 0xe58fb0, 0xfff5f8, 0x4f9d7b, "sabun"), U(1, "Aynagöz", "Cam Suyu", Bic.Sprey, 0x7fc4e0, 0xffffff, 0xc8402f, "yildiz"),
            U(1, "Emgeç", "Sünger", Bic.Yatik, 0x3a9a63, 0xfff6dd, 0xf2c230, "sunger"), U(1, "Tozol", "Toz Deterjan", Bic.Kutu, 0x2aa39a, 0xffffff, 0xe8542a, "yildiz"), U(1, "Burundireği", "Kolonya", Bic.Cam, 0xe9d36a, 0xfff6dd, 0x8a6a1d, "damla"),
            U(2, "Çıtırcan", "Cips", Bic.Poset, 0xd8342a, 0xf7c62f, 0xfff3d6, "cips"), U(2, "Ufalan", "Bisküvi", Bic.Yatik, 0x8a4b1e, 0xf3ddaf, 0xd8a04a, "biskuvi"), U(2, "Kıtırdak", "Kraker", Bic.Kutu, 0xe07b1f, 0xfff3d6, 0x7a3a0c, "kraker"), U(2, "Dilyakan", "Çekirdek", Bic.Poset, 0x2c2c33, 0xf2b91f, 0xf2b91f, "aycicegi"),
            U(2, "Cepteeriyen", "Çikolata", Bic.Yatik, 0x5a2b1a, 0xe8c06a, 0xd9a441, "cikolata"), U(2, "Yapıştık", "Sakız", Bic.Kutu, 0xef7fa8, 0xffffff, 0x3aa0a0, "balon"), U(2, "Kaşıkbende", "Fıstık Ezmesi", Bic.Kavanoz, 0xb9773a, 0xfff3d6, 0xc8402f, "fistik"),
            U(3, "Fışkırık", "Gazoz", Bic.Cam, 0x3f9b62, 0xfff6dd, 0xf2b91f, "gazoz"), U(3, "Hıçkırık", "Kola", Bic.Icecek, 0x7d1a20, 0xfff3d6, 0xf2b91f, "kola"), U(3, "Ekşisurat", "Limonata", Bic.Cam, 0xf4dc4f, 0x2e7d46, 0xf4f1e6, "limon"), U(3, "Lekekalır", "Vişne Suyu", Bic.Karton, 0x8c1230, 0x3b8a57, 0xfff3d6, "visne"),
            U(3, "Gayet Islak", "Su", Bic.Sise, 0xa9dcf0, 0x1f6fb0, 0x1f6fb0, "damla"), U(3, "Burukgülüş", "Portakal Suyu", Bic.Karton, 0xf3a23a, 0x3b8a57, 0xfff3d6, "portakal"), U(3, "Yüzekşiten", "Şalgam", Bic.Cam, 0x6c1d4a, 0xf3e3c0, 0x2b2118, "salgam"),
            U(4, "Möögünlük", "Süt", Bic.Karton, 0xf7fafb, 0x3f8fd0, 0xd8342a, "inek"), U(4, "Titrek", "Yoğurt", Bic.Kap, 0xf7f7f2, 0x2f86c4, 0x2f86c4, "yogurt"), U(4, "Delikanlı", "Kaşar", Bic.Yatik, 0xf2c14a, 0xc8402f, 0xc8402f, "peynir"), U(4, "Susatan", "Beyaz Peynir", Bic.Teneke, 0xdfe5e8, 0x1d5b86, 0xf2b91f, "kup"),
            U(4, "Kaygan", "Tereyağı", Bic.Yatik, 0xf8e9b0, 0x2f7f5b, 0x2f7f5b, "tereyagi"), U(4, "Bıyıklı", "Kaymak", Bic.Kavanoz, 0xfdf6e6, 0x8a5a2b, 0xd8a04a, "biyik") };

        static Sekil Ciz(Urun u)
        {
            var s = new Sekil(); int a = u.a, b = u.b, v = u.v, ko = Ton(a, .72f); const int AK = 0xffffff; float ax = 0, ay = 26, ao = 1;
            switch (u.bic)
            {
                case Bic.Kutu: u.en = 64; u.boy = 92; s.P(ko, 22, 0, 32, 7, 32, 92, 22, 85); s.P(Ton(a, 1.3f), -31, 84, 23, 84, 32, 92, -21, 92); s.D(-31, 0, 54, 86, a, 1); s.D(-31, 44, 54, 30, b); s.D(-31, 40, 54, 3, v); s.D(-31, 75, 54, 3, v); s.E(-4, 20, 17, 17, b); s.D(-28, 3, 2.5f, 80, AK, 0, .25f); u.Et(-4, 59, 50, 22, b); ax = -4; ay = 20; break;
                case Bic.Yatik: u.en = 88; u.boy = 50; s.P(ko, 34, 0, 44, 6, 44, 50, 34, 44); s.P(Ton(a, 1.3f), -44, 43, 35, 43, 44, 50, -34, 50); s.D(-44, 0, 79, 44, a, 1); s.D(-44, 9, 79, 26, b); s.D(-44, 6, 79, 2.5f, v); s.D(-44, 36, 79, 2.5f, v); s.E(20, 22, 15, 15, Ton(b, 1.25f)); s.D(-42, 2, 2, 40, AK, 0, .25f); u.Et(-19, 22, 46, 20, b); ax = 20; ay = 22; ao = .9f; break;
                case Bic.Poset: u.en = 68; u.boy = 96; s.P(a, -29, 5, 29, 5, 33, 22, 34, 48, 32, 72, 29, 88, -29, 88, -32, 72, -34, 48, -33, 22); s.D(-30, 86, 60, 10, Ton(a, .84f)); s.D(-30, 0, 60, 8, Ton(a, .84f)); for (int i = -4; i <= 4; i++) { s.L(i * 6.4f, 88, i * 6.4f, 94, 1.3f, Ton(a, .66f)); s.L(i * 6.4f, 2, i * 6.4f, 6, 1.3f, Ton(a, .66f)); }
                    s.Pa(.1f, 0, 26, 10, 31, 24, 32, 48, 30, 74, 27, 85, 23, 85, 24, 48); s.D(-28, 52, 56, 25, b, 4); s.D(-28, 48.5f, 56, 2.5f, v); s.E(0, 27, 18, 18, b); s.Pa(.3f, AK, -27, 14, -24, 14, -25, 82, -28, 82); u.Et(0, 64.5f, 53, 20, b); ay = 27; break;
                case Bic.Kese: u.en = 64; u.boy = 88; s.P(a, -29, 0, 29, 0, 31, 10, 31, 76, -31, 76, -31, 10); s.Pa(.08f, 0, 20, 0, 29, 0, 31, 10, 31, 76, 22, 76); s.D(-31, 74, 62, 14, Ton(a, .87f), 1); s.D(-31, 72.5f, 62, 2, Ton(a, .7f)); for (int i = -3; i <= 3; i++) s.L(i * 8 - 2, 81, i * 8 + 2, 81, 1.6f, v); s.D(-27, 44, 54, 23, b, 2); u.Et(0, 55.5f, 50, 18, b); ay = 22; ao = 1.15f; break;
                case Bic.Sise: u.en = 42; u.boy = 97; s.D(-19, 0, 38, 60, a, 5); s.P(a, -19, 56, 19, 56, 16, 68, 8, 78, 7, 88, -7, 88, -8, 78, -16, 68); s.D(-19, 52, 38, 2, Ton(a, .82f)); s.D(-19, 9, 38, 2, Ton(a, .82f)); s.D(-9, 86, 18, 11, v, 2); s.D(-19, 16, 38, 32, b); s.D(-14, 3, 4, 52, AK, 2, .4f); u.Et(0, 40, 36, 12, b); ay = 26; ao = .72f; break;
                case Bic.Cam: u.en = 44; u.boy = 98; s.D(-20, 0, 40, 52, a, 8, 1, 4); s.P(a, -20, 45, 20, 45, 17, 58, 8, 70, 6.5f, 91, -6.5f, 91, -8, 70, -17, 58); s.D(-8.5f, 89, 17, 9, v, 2); s.D(-20, 8, 40, 34, b); s.D(-7, 74, 14, 9, b); s.D(-15, 4, 4, 44, AK, 2, .45f); s.D(-4, 70, 2, 18, AK, 1, .45f); s.D(11, 4, 5, 44, 0, 2, .08f); u.Et(0, 34, 38, 12, b); ay = 19; ao = .74f; break;
                case Bic.Bidon: u.en = 56; u.boy = 95; s.D(-27, 0, 54, 64, a, 10, 1, 6); s.P(a, -27, 53, 27, 53, 27, 60, 22, 74, 8, 82, -14, 82, -24, 70); s.D(8, 57, 10, 17, Ton(a, .6f), 5); s.D(-15, 80, 20, 15, v, 3); s.D(-15, 84, 20, 2, Ton(v, .75f)); s.D(-22, 9, 44, 42, b, 5); s.D(-24.5f, 8, 3, 48, AK, 1.5f, .35f); u.Et(0, 42, 41, 13, b); ay = 23; ao = .95f; break;
                case Bic.Sprey: u.en = 50; u.boy = 84; s.D(-18, 0, 36, 56, a, 8, 1, 5); s.D(-7, 53, 14, 13, Ton(a, .82f)); s.P(Ton(v, .72f), -13, 66, -9, 49, -5, 49, -5, 66); s.D(-27, 70, 7, 7, Ton(v, .7f), 1); s.P(v, -22, 64, 13, 64, 16, 72, 8, 84, -22, 81); s.D(-18, 8, 36, 38, b); s.D(-14, 3, 3.5f, 46, AK, 1.5f, .4f); u.Et(0, 38, 34, 12, b); ay = 21; ao = .85f; break;
                case Bic.Kap: u.en = 70; u.boy = 65; s.P(a, -23, 0, 23, 0, 31, 54, -31, 54); s.P(b, -24.5f, 10, 24.5f, 10, 29.4f, 43, -29.4f, 43); s.D(-34, 52, 68, 9, v, 3); s.D(-32, 59, 64, 5, Ton(v, 1.25f), 2); s.Pa(.35f, AK, -20, 3, -17, 3, -24, 51, -27, 51); u.Et(0, 36, 52, 12, b); ay = 20; ao = .8f; break;
                case Bic.Kavanoz: u.en = 56; u.boy = 76; s.D(-22, 56, 44, 9, Ton(a, 1.35f)); s.D(-27, 0, 54, 60, a, 12, 1, 6); s.D(-25, 62, 50, 14, v, 3); for (int i = -3; i <= 3; i++) s.L(i * 6.6f, 64, i * 6.6f, 73, 1.4f, Ton(v, .78f)); s.D(-27, 10, 54, 37, b); s.D(-22, 5, 4, 50, AK, 2, .4f); u.Et(0, 39, 50, 13, b); ay = 22; ao = .85f; break;
                case Bic.Teneke: u.en = 54; u.boy = 77; s.E(0, 7, 26, 6.5f, Ton(a, .7f)); s.D(-26, 7, 52, 63, a); s.D(-26, 12, 52, 51, b); s.D(-26, 12, 52, 3, v); s.D(-26, 60, 52, 3, v); s.D(-19, 7, 5, 63, AK, 0, .28f); s.D(15, 7, 11, 63, 0, 0, .12f); s.E(0, 70, 26, 6.5f, Ton(a, .82f)); s.E(0, 70.6f, 22, 4.8f, Ton(a, 1.4f)); u.Et(0, 51, 48, 13, b); ay = 31; ao = 1.05f; break;
                case Bic.Icecek: u.en = 42; u.boy = 77; s.P(Ton(a, .65f), -15, 0, 15, 0, 19, 7, -19, 7); s.D(-19, 6, 38, 61, a); s.P(0xb9c2c8, -19, 66, 19, 66, 15, 74, -15, 74); s.E(0, 74, 15, 3.6f, 0xe9eef0); s.D(-19, 32, 38, 19, b); s.D(-19, 29, 38, 2, v); s.D(-19, 52, 38, 2, v); s.D(-14, 7, 4, 59, AK, 0, .28f); s.D(12, 7, 7, 59, 0, 0, .14f); u.Et(0, 41.5f, 36, 15, b); ay = 17; ao = .7f; break;
                case Bic.Karton: u.en = 58; u.boy = 91; s.P(Ton(a, .78f), 16, 0, 29, 6, 29, 69, 16, 63); s.P(Ton(a, .68f), 15, 62, 29, 68, 18, 83, 11, 83); s.D(-27, 0, 44, 64, a); s.P(Ton(a, .92f), -27, 62, 17, 62, 12, 83, -22, 83); s.D(-23, 81, 41, 10, Ton(a, .85f), 1); s.E(-5, 72, 6, 5, v); s.D(-27, 0, 44, 10, b); s.D(-27, 11, 44, 2, v); s.E(-5, 29, 15.5f, 15.5f, Acik(a) ? Ton(b, 1.2f) : 0xfff3d6); s.D(-24.5f, 12, 2.5f, 48, AK, 1, .3f); u.Et(-5, 53, 42, 14, a); ax = -5; ay = 29; ao = .95f; break;
            }
            Amblem(s, u.amb, ax, ay, ao); return s;
        }
        static readonly float[] SERP = { -10, -6, -4, -9, 3, -7, 9, -3, -8, 1, -1, -1, 6, 4, -4, 7, 2, 9 };
        /// Etiketteki küçük resim (yarıçap ≈ 14 birim).
        static void Amblem(Sekil s, string ad, float x, float y, float o)
        {
            void E(float a, float b, float rx, float ry, int r, float al = 1) => s.E(x + a * o, y + b * o, rx * o, ry * o, r, al); void D(float a, float b, float w, float h, int r, float ko = 0) => s.D(x + a * o, y + b * o, w * o, h * o, r, ko * o); void L(float a, float b, float c, float d, float k, int r) => s.L(x + a * o, y + b * o, x + c * o, y + d * o, k * o, r);
            void P(int r, params float[] q) { for (int i = 0; i < q.Length; i++) q[i] = q[i] * o + (i % 2 == 0 ? x : y); s.P(r, q); } void B(float a, float b, float r, int d, int c) { E(a, b, r, r, d); E(a, b, r - 1.6f, r - 1.6f, c); E(a - r * .3f, b + r * .35f, r * .24f, r * .2f, 0xffffff); }
            const int KY = 0x2b2118, YE = 0x3f8f45;
            switch (ad)
            {
                case "makarna": for (int i = 0; i < 3; i++) for (int j = 0; j < 4; j++) L(-12 + j * 6, i * 7 - 9 + j % 2 * 4, -6 + j * 6, i * 7 - 9 + (j + 1) % 2 * 4, 3.2f, i == 1 ? 0xc97a14 : 0xe39a24); break;
                case "nohut": for (int i = 0; i < 18; i += 2) E(SERP[i] * 1.05f, SERP[i + 1], 4.8f, 4.4f, i % 4 == 0 ? 0xd9ae62 : 0xecd09a); break;
                case "pirinc": for (int i = 0; i < 18; i += 2) L(SERP[i], SERP[i + 1] - 2, SERP[i] + (i % 4 == 0 ? 3 : -2), SERP[i + 1] + 3, 3, 0xffffff); break;
                case "fasulye": E(-5, 0, 9, 8.5f, 0xfff4e2); E(5, 1, 9, 8.5f, 0xfff4e2); E(-5, 2, 1.7f, 2.2f, KY); E(4, 2, 1.7f, 2.2f, KY); E(-9, -2.5f, 2.6f, 1.7f, 0xe8887c); E(8, -2.5f, 2.6f, 1.7f, 0xe8887c); L(-2.5f, -4, 2, -4, 1.4f, KY); break;
                case "mercimek": for (int i = 0; i < 18; i += 2) E(SERP[i] * 1.1f, SERP[i + 1], 4, 3.2f, i % 4 == 0 ? 0xe0552a : 0xb93c16); break;
                case "basak": L(0, -14, 0, 9, 2, 0xc98a1c); for (int i = 0; i < 4; i++) { E(-4, -4 + i * 4.6f, 3.6f, 2.6f, 0xd9a02c); E(4, -4 + i * 4.6f, 3.6f, 2.6f, 0xe8b84a); } E(0, 14, 2.4f, 3.8f, 0xe8b84a); break;
                case "bezelye": E(0, 0, 15, 7.5f, 0x3b6e2c); E(-8, 0, 4.4f, 4.4f, 0x9ad662); E(0, 0, 5, 5, 0x9ad662); E(8, 0, 4.4f, 4.4f, 0x9ad662); break;
                case "kopuk": B(-6, -3, 8, 0x4aa3dc, 0xd8f0fb); B(7, 3, 6, 0x4aa3dc, 0xd8f0fb); B(-1, 10, 4.4f, 0x4aa3dc, 0xd8f0fb); B(9, -8, 3.6f, 0x4aa3dc, 0xd8f0fb); break;
                case "tisort": P(0xf4f7f8, -7, 9, -15, 3, -11, -3, -5, 1); P(0xef8b86, 7, 9, 15, 3, 11, -3, 5, 1); D(-7, -10, 7.5f, 19, 0xf4f7f8); D(0, -10, 7, 19, 0xef8b86); E(0, 9, 3.4f, 2, 0x1f5fa8); break;
                case "sabun": D(-13, -8, 26, 14, 0xe884a8, 5); D(-9.5f, -4.5f, 19, 7, 0xf9c9da, 3); B(8, 9, 3.8f, 0x4aa3dc, 0xd8f0fb); B(0, 11, 2.8f, 0x4aa3dc, 0xd8f0fb); break;
                case "yildiz": P(0x2f9fd0, 0, 15, 3.4f, 0, 0, -15, -3.4f, 0); P(0x2f9fd0, 15, 0, 0, 3.4f, -15, 0, 0, -3.4f); P(0x7cc8ea, 9, 14, 10.4f, 9, 9, 4, 7.6f, 9); P(0x7cc8ea, 14, 9, 9, 10.4f, 4, 9, 9, 7.6f); break;
                case "sunger": D(-13, -9, 26, 17, 0xf7d23e, 3); E(-7, 2, 2.6f, 2.2f, 0xd3a51a); E(1, -3, 3, 2.6f, 0xd3a51a); E(8, 3, 2.2f, 2, 0xd3a51a); E(-6, -5, 1.8f, 1.6f, 0xd3a51a); E(8, -5, 1.6f, 1.6f, 0xd3a51a); break;
                case "damla": P(0x3a8fd0, 0, 16, -8.4f, 0, 8.4f, 0); E(0, -3, 9.4f, 9.4f, 0x3a8fd0); P(0xd8f0fb, 0, 12, -6, 0, 6, 0); E(0, -3, 7.2f, 7.2f, 0xd8f0fb); E(-2.6f, -4, 1.8f, 3, 0xffffff); break;
                case "cips": E(-5, -3, 10.5f, 7.5f, 0xb8680f); E(-5, -2, 9, 6, 0xffe27a); E(6, 5, 9.5f, 7, 0xb8680f); E(6, 6, 8, 5.4f, 0xffe27a); E(-7, -2, 2, 1.2f, 0xe0a52a); E(4, 6, 2, 1.2f, 0xe0a52a); break;
                case "biskuvi": E(0, 0, 13.5f, 13.5f, 0xa9662a); E(0, 0, 11.8f, 11.8f, 0xdca45e); for (int i = 0; i < 6; i++) E(Mathf.Cos(i * 1.047f) * 6.5f, Mathf.Sin(i * 1.047f) * 6.5f, 1.4f, 1.4f, 0x8a5522); E(0, 0, 1.4f, 1.4f, 0x8a5522); break;
                case "kraker": P(0xb9772a, 0, 15, 15, 0, 0, -15, -15, 0); P(0xeab963, 0, 12.4f, 12.4f, 0, 0, -12.4f, -12.4f, 0); E(0, 0, 1.6f, 1.6f, 0x9a6020); E(-5, 0, 1.6f, 1.6f, 0x9a6020); E(5, 0, 1.6f, 1.6f, 0x9a6020); E(0, 5, 1.6f, 1.6f, 0x9a6020); E(0, -5, 1.6f, 1.6f, 0x9a6020); break;
                case "aycicegi": for (int i = 0; i < 12; i++) L(Mathf.Cos(i * .5236f) * 6, Mathf.Sin(i * .5236f) * 6, Mathf.Cos(i * .5236f) * 13.5f, Mathf.Sin(i * .5236f) * 13.5f, 3.8f, i % 2 == 0 ? 0xe0701a : 0xc8571a); E(0, 0, 7.5f, 7.5f, 0x3a2012); break;
                case "cikolata": D(-13, -9, 26, 18, 0x3f1c10, 2); for (int i = 0; i < 3; i++) for (int j = 0; j < 2; j++) D(-12 + i * 8.2f, -8 + j * 8.2f, 7.4f, 7.4f, 0x85472c, 1); break;
                case "balon": E(0, 1, 13, 13, 0xf26a9c); E(-4.5f, 6, 3.6f, 2.8f, 0xffffff, .75f); D(-3, -15, 6, 4, 0xf26a9c, 1); break;
                case "fistik": E(-4, -4.5f, 8.5f, 8, 0xb9772f); E(4, 5, 7.5f, 7.5f, 0xb9772f); E(-4, -4.5f, 6.8f, 6.4f, 0xdcaa62); E(4, 5, 5.8f, 5.8f, 0xdcaa62); E(-5, -5, 1.2f, 1.2f, 0xb9772f); E(-1, -2, 1.2f, 1.2f, 0xb9772f); E(4, 6, 1.2f, 1.2f, 0xb9772f); break;
                case "gazoz": E(-6, -6, 6, 6, 0x3f9b62); E(5, -2, 7.5f, 7.5f, 0x3f9b62); E(-3, 7, 4.5f, 4.5f, 0x3f9b62); E(8, 11, 3, 3, 0x3f9b62); E(3, 0, 2, 2, 0xffffff, .8f); E(-7, -5, 1.6f, 1.6f, 0xffffff, .8f); break;
                case "kola": E(-10, -2, 4, 4, 0xf6d8c8); E(0, 2, 5.5f, 5.5f, 0xf6d8c8); E(10, -3, 4.5f, 4.5f, 0xf6d8c8); E(-3, -9, 3, 3, 0xf6d8c8); E(6, -10, 2.4f, 2.4f, 0xf6d8c8); break;
                case "limon": E(0, -1, 13, 9.5f, 0xf2cf2a); E(13, -1, 3, 3, 0xf2cf2a); E(-3, 3, 4.5f, 2.4f, 0xfdf3b0); E(-8, 9, 6, 3, 0x7cc46a); break;
                case "visne": L(-6, 0, 2, 13, 1.8f, 0x2f6b34); L(7, -2, 2, 13, 1.8f, 0x2f6b34); E(-6, -5, 7.4f, 7.4f, 0xd0203a); E(7, -7, 7, 7, 0xb3142c); E(8, 12, 6, 3, 0x4fae52); E(-8, -3, 2, 1.8f, 0xffffff, .7f); break;
                case "portakal": E(0, -1, 12.5f, 12.5f, 0xf08a24); E(-4, 4, 3.4f, 2.6f, 0xffd09a); E(5, 13, 6, 2.8f, YE); L(0, 10, 0, 14, 2, 0x6b4a22); break;
                case "salgam": L(0, 8, -6, 16, 3, YE); L(0, 8, 6, 16, 3, YE); L(0, 8, 0, 17, 3, YE); E(0, -2, 11, 11, 0xf6eef4); E(0, 3, 10.4f, 6.4f, 0x9a3f86); L(0, -12, 0, -16, 2, 0xe2d2de); break;
                case "inek": E(-13, 5, 4.6f, 2.8f, 0x2b2b30); E(13, 5, 4.6f, 2.8f, 0xffffff); E(0, 0, 12, 12, 0xffffff); E(-6, 5, 5.4f, 5.4f, 0x2b2b30); E(-4.5f, 2.5f, 1.8f, 2.2f, 0x9fb6c2); E(4.5f, 2.5f, 1.8f, 2.2f, 0x2b2b30); E(0, -6, 8, 5.4f, 0xf2a9b4); E(-3, -6, 1.3f, 1.6f, 0xa35563); E(3, -6, 1.3f, 1.6f, 0xa35563); break;
                case "yogurt": E(0, -4, 15, 7.5f, 0xdbe8f0); E(0, -2, 14, 7, 0xffffff); E(1, 4, 8.5f, 5, 0xffffff); E(3, 9, 4, 4, 0xffffff); L(-7, 0, 5, 0, 1.6f, 0xc6d9e4); break;
                case "peynir": P(0xfbe08c, -14, 2, 14, 2, 8, 11, -6, 11); D(-14, -9, 28, 12, 0xf2bd3a); E(-7, -3, 3, 2.8f, 0xc98d1c); E(3, -5, 2.2f, 2, 0xc98d1c); E(9, -1, 2.6f, 2.2f, 0xc98d1c); E(1, 6, 2.4f, 1.6f, 0xe0b84e); break;
                case "kup": D(-13, -10, 12, 12, 0xffffff, 1); D(1, -10, 12, 12, 0xeef3f6, 1); D(-6, 3, 12, 11, 0xffffff, 1); L(-13, -9, -2, -9, 1.6f, 0xbccdd8); L(2, -9, 12, -9, 1.6f, 0xbccdd8); L(-5, 4, 5, 4, 1.6f, 0xbccdd8); break;
                case "tereyagi": P(0xfdf0b4, -14, 3, 14, 3, 10, 10, -10, 10); D(-14, -8, 28, 12, 0xf6d256, 1); D(5, -8, 1.6f, 12, 0xcfa62c); D(9, -8, 1.6f, 12, 0xcfa62c); break;
                case "biyik": E(-6, -1, 7.5f, 4.6f, 0xfff3d6); E(6, -1, 7.5f, 4.6f, 0xfff3d6); E(-13, 3, 3.6f, 3, 0xfff3d6); E(13, 3, 3.6f, 3, 0xfff3d6); break;
            }
        }
        // ---- Hilmi'nin yüzü (0 uyku, 1 ayık, 2 kızgın, 3 memnun), kedi Kuruş, ortak küçük şekiller
        static Sekil[] YUZ; static Sekil KEDI, KUYRUK, YUVARLAK, KIYMIK, KIRILIR, BANT, YUZDE, ZET;
        static Sekil Yuz(int h)
        {
            var s = new Sekil(); const int TEN = 0xe2ab86, SAC = 0x8d8780, KY = 0x2b2118; float g = h == 0 ? -4 : 0; s.E(0, 0, 50, 50, 0x2a6488); s.P(0xd9cfae, -18, -46.5f, 18, -46.5f, 34, -36.5f, 22, -22, -22, -22, -34, -36.5f); s.P(0x2d6a4f, -18, -46.5f, 18, -46.5f, 13, -24, -13, -24); s.E(-28, 1, 6, 8, 0xd79a75); s.E(28, 1, 6, 8, 0xd79a75); s.E(0, 4, 28, 32, TEN); s.E(-26, 9, 4.6f, 10, SAC); s.E(26, 9, 4.6f, 10, SAC); s.E(-8, 29, 7, 2.6f, 0xf6d0b2);
            for (int i = -1; i <= 1; i += 2) { s.E(i * 11, 6 + g, 10, 9.5f, 0x3a3530); s.E(i * 11, 6 + g, 8.2f, 7.8f, 0xdcebf0); if (h == 0) { s.L(i * 11 - 5, 5, i * 11, 2.5f, 2, KY); s.L(i * 11, 2.5f, i * 11 + 5, 5, 2, KY); } else if (h == 3) { s.L(i * 11 - 5, 4, i * 11, 8.5f, 2.2f, KY); s.L(i * 11, 8.5f, i * 11 + 5, 4, 2.2f, KY); s.E(i * 19, -7, 5, 3.4f, 0xe88f78, .7f); } else s.E(i * 11 - (h == 2 ? i * 2 : 0), 6, 2.8f, 3.4f, KY); if (h == 2) s.L(i * 4, 13, i * 19, 20, 4, SAC); else s.L(i * 6, h == 3 ? 21 : 18 + g, i * 17, h == 3 ? 21 : 16 + g, 3.4f, SAC); }
            s.L(-3, 7 + g, 3, 7 + g, 2, 0x3a3530); s.E(0, -4, 6.6f, 8, 0xd08f6a); if (h == 2) s.E(0, -22, 7, 4.5f, 0x7a2a22); else if (h == 3) s.E(0, -20, 8, 5, 0x7a2a22); s.E(-7, -14, 9, 5, SAC); s.E(7, -14, 9, 5, SAC); s.E(-14, h == 3 ? -11 : -17, 4, 3, SAC); s.E(14, h == 3 ? -11 : -17, 4, 3, SAC); return s;
        }
        static void Hazirla()
        {
            if (YUZ != null) return; YUZ = new[] { Yuz(0), Yuz(1), Yuz(2), Yuz(3) }; foreach (var u in URUN) _ = u.S; const int TR = 0xe39a45, KO = 0xb8702a, AC = 0xfbe9cf, KY = 0x2b2118;
            YUVARLAK = new Sekil(); YUVARLAK.E(0, 0, 1, 1, 0xffffff); KIYMIK = new Sekil(); KIYMIK.P(0xffffff, -1, -.7f, 1.1f, -.3f, -.2f, 1); ZET = new Sekil(); ZET.L(-1, 1, 1, 1, .5f, 0xfff3d6); ZET.L(1, 1, -1, -1, .5f, 0xfff3d6); ZET.L(-1, -1, 1, -1, .5f, 0xfff3d6);
            KIRILIR = new Sekil(); KIRILIR.D(-14, -14, 28, 28, 0xc42a2a, 5); KIRILIR.P(0xffffff, -7, 9, 7, 9, 4, -1, -4, -1); KIRILIR.D(-1.2f, -7, 2.4f, 7, 0xffffff); KIRILIR.D(-6, -10, 12, 2.8f, 0xffffff, 1); KIRILIR.L(1, 9, -1.5f, 4, 1.8f, 0xc42a2a); KIRILIR.L(-1.5f, 4, 1.5f, 0, 1.8f, 0xc42a2a);
            BANT = new Sekil(); BANT.D(-.5f, -.5f, 1, 1, 0xf2b91f); YUZDE = new Sekil(); YUZDE.E(0, 0, 15, 15, 0xb8860b); YUZDE.E(0, 0, 13.6f, 13.6f, 0xf2b91f); YUZDE.E(-4.5f, 4.5f, 3.4f, 3.4f, KY); YUZDE.E(4.5f, -4.5f, 3.4f, 3.4f, KY); YUZDE.L(-5.5f, -6.5f, 5.5f, 6.5f, 2.4f, KY); YUZDE.E(-4.5f, 4.5f, 1.4f, 1.4f, 0xf2b91f); YUZDE.E(4.5f, -4.5f, 1.4f, 1.4f, 0xf2b91f);
            KUYRUK = new Sekil(); float[] ky = { 0, 0, 13, 1, 24, 8, 29, 20, 25, 32 }; for (int i = 0; i < 8; i += 2) { KUYRUK.L(ky[i], ky[i + 1], ky[i + 2], ky[i + 3], 9, i == 4 ? KO : TR); KUYRUK.E(ky[i + 2], ky[i + 3], 4.5f, 4.5f, i == 6 ? AC : TR); }
            var k = KEDI = new Sekil(); k.E(0, 25, 23, 27, TR); k.D(-22, 0, 44, 14, TR, 7); k.L(14, 36, 22, 34, 4, KO); k.L(15, 27, 23, 24, 4, KO); k.E(-5, 24, 11, 17, AC); k.D(-15, 0, 10, 20, TR, 5); k.D(-3, 0, 10, 20, TR, 5); k.E(-10, 3, 6, 3.6f, AC); k.E(2, 3, 6, 3.6f, AC);
            k.P(TR, -24, 66, -21, 92, -6, 80); k.P(TR, 0, 80, 13, 92, 16, 66); k.P(0xf0a9a0, -20, 74, -19, 86, -11, 79); k.P(0xf0a9a0, 5, 79, 11, 86, 12, 74); k.E(-4, 63, 21, 18, TR); k.E(-4, 56, 11, 8, AC); k.L(-4, 80, -4, 72, 3.4f, KO); k.L(-11, 78, -10, 72, 3, KO); k.L(3, 78, 2, 72, 3, KO);
            k.E(-12, 65, 4.4f, 5, 0x5fae5a); k.E(4, 65, 4.4f, 5, 0x5fae5a); k.E(-12, 65, 1.7f, 4, KY); k.E(4, 65, 1.7f, 4, KY); k.P(0xd8707a, -6.5f, 60, -1.5f, 60, -4, 57); k.L(-4, 57, -8, 54, 1.4f, KY); k.L(-4, 57, 0, 54, 1.4f, KY); k.L(-14, 58, -29, 61, 1, 0xfff3d6); k.L(-14, 55, -28, 53, 1, 0xfff3d6); k.L(6, 58, 21, 61, 1, 0xfff3d6); k.L(6, 55, 20, 53, 1, 0xfff3d6);
        }

        // ================================================================ Oyun içi sözler
        /// AZAR[ürünün türü][yanlış raf]
        static readonly string[][] AZAR = {
            new[] { "", "Nohutla yer silinmez. Denedim, takır tukur.", "Kuru fasulyeyi çerez diye yiyen dişçi arıyor.", "Makarna içilmez. Pipet bulsan da içilmez.", "Onu süte katarsan sütlaç olur. Rafta değil!" }, new[] { "Deterjanlı pilav mı yapacağız?", "", "Sabunu gofret sanan çıkar, köpürür.", "O içilmez! Hıçkırınca balon çıkar.", "Onu sütün yanına koyma, beyazlar karışır!" },
            new[] { "Cipsi tencereye mi koyacağız?", "Bisküviyle cam silinmez, kırıntı kalır.", "", "Çikolata içilir ama ağustosta.", "İnek kraker vermez evladım." }, new[] { "Gazozla pilav haşlanmaz, kabarır gider.", "Limonatayla silersen yer seni bırakmaz.", "Suyu çerez tabağına nasıl dökeceğiz?", "", "O şişe inekten çıkmadı." },
            new[] { "Peyniri nohudun yanına koyma, küser.", "Yoğurtla silersen buzlu cam olur.", "Tereyağı çerez değil, yiyen kalkamıyor.", "Kaşarı pipetle mi içecekler?", "" } };
        static readonly string[] HORLA = { "hrrr… peşin… hrrr…", "…deftere yazma… hrrr…", "…yüzde iki… yok, yüzde bir…", "hrrr… bozuk yok…" }, OVGU = { "Hmm. Elin yatkın.", "Bir gözümü açtım. İkincisi pahalı.", "Çırağa \"gelme\" diye haber yolladım.", "Adını deftere yıldızla yazdım. Kurşun kalemle.", "Süpermarket bunu görse kapısını kapatır.", "Uykum kaçtı! Maşallah!" };

        // ================================================================ Oyun
        sealed class Esya { public Urun u; public bool indirim; }
        sealed class Konan { public Urun u; public bool indirim; public float t, sure, x, dy, ax, ay, ao, zip; public int kazanc; }   // rafta duran; t < sure iken elden rafa uçuyor
        sealed class Dusen { public Urun u; public float ax, ay, ao, x, y, t, yon, vy, aci; }                                     // yanlış rafta devrilen
        sealed class Raf { public int kat, isikRenk, sari = -1; public bool acik, tam; public readonly List<Konan> l = new List<Konan>(); public float isik, ortu = -1, salla, goster, tw; public Cizer c; public Image tz, bz, nz; public Text ty; public Rect r; }
        struct Toz { public Vector2 p, v; public float t, om, b, a, va; public int renk; public bool kiymik; }
        sealed class Ucan { public Text y; public float t = 9; public Vector2 p; }

        /// Bir raf oyunu: pencere, girdi, kurallar, çizim. hal: 1 hazır (süre ilk üründe başlar), 2 oyun, 3 süre bitti, 4 sonuç, 5 kapandı.
        sealed class Oynanis
        {
            const int YOK = -99; public int hal = 1, dogru, yanlis, seri, enSeri, indirimN, kd; public float oto = -1, otoHiz = 1.1f, sure = 45; public RectTransform onay;
            readonly Pencere pen; readonly RectTransform kok; readonly CanvasGroup gr; readonly Raf[] raf = new Raf[5]; readonly List<Esya> sira = new List<Esya>(); readonly List<Dusen> dusen = new List<Dusen>(); readonly Toz[] toz = new Toz[80]; readonly Ucan[] ucan = new Ucan[6]; readonly List<CanvasGroup> satir = new List<CanvasGroup>();
            readonly Cizer zemin, ust; readonly Text sureY, paraY, marka, adY, turY, sozY, seriN, seriY; readonly Image soz, cubZ, cub; readonly Button carpi; readonly bool ilk; readonly int enCok; readonly Sekil koliA = new Sekil(), koliO = new Sekil(), ortu = new Sekil(); RectTransform fis, kase; Text topY;
            float GW, GH, eskiOlcek, so, eh, kx, kw, koliUst, elX, elY, elO, elBas, nx, ny, nb, cx, cy; bool dik; float t, gecen, elT, elS, bitT, sozT, otoT, sarsT, kizT, kT, kX, kIt, kediAn, sonT, seriZip, sureZip, anlat;
            int bekler = -1, sozOn, nHal, tut = YOK, uzer = -1, sonSn = 99, sonPara = -1, tozI, ucI, indAra, camAra, kRaf, kediN, maske, odeme; Vector2 isaret, elP; Urun son1, son2; bool camDedi, indDedi;

            public Oynanis()
            {
                Hazirla(); int rt = G.Rutbe(G.k.itibar); ilk = G.k.is_.raf == 0; enCok = ilk && rt < 1 ? 4 : 5; int bas = rt >= 3 ? 4 : 3; kediAn = G.Ras(14, 18);
                pen = PencereAc("Raf dizme", false, 100, () => { o = null; if (maske != 0) Oyun.kam.cullingMask = maske; }); pen.kutu.gameObject.SetActive(false); pen.tus = Tusla; pen.rakam = n => Koy(n - 1);
                kok = Kutu(pen.kok, "RafOyunu"); Ger(kok); gr = kok.gameObject.AddComponent<CanvasGroup>(); gr.alpha = 0; var z = Panel(kok, PET, 0, "Duvar"); z.raycastTarget = true; Doldur(z.rectTransform, -400, -400, -400, -400); zemin = CizerKoy(kok, "Zemin", Zemin);
                int[] sr = { 0, 1, 3, 2, 4 }; if (!ilk) for (int i = 4; i > 0; i--) { int j = UnityEngine.Random.Range(0, i + 1); (sr[i], sr[j]) = (sr[j], sr[i]); }
                for (int i = 0; i < 5; i++) { var r = raf[i] = new Raf { kat = sr[i], acik = i < bas }; r.c = CizerKoy(kok, "Raf", vh => RafCiz(vh, r)); for (int j = 0; j < 2; j++) { var u = Bul(r.kat, false); son2 = son1; son1 = u; r.l.Add(new Konan { u = u, t = 9 }); } }
                for (int i = 0; i < 5; i++) { var r = raf[i]; r.tz = Panel(kok, KAGIT, 4, "Tabela"); r.bz = Panel(r.tz.transform, H(KATRENK[r.kat]), 2, "Bant"); r.ty = Metin(r.tz.transform, "", 16, MUR, kalin, TextAnchor.MiddleLeft); r.ty.horizontalOverflow = HorizontalWrapMode.Overflow; if (!Girdi.mobil) { r.nz = Panel(r.tz.transform, PET, 3, "No"); Doldur(Metin(r.nz.transform, (i + 1).ToString(), 15, KREM, kalin, TextAnchor.MiddleCenter).rectTransform); } }
                ust = CizerKoy(kok, "Ust", UstCiz); Text Y(int boy, Color32 c, Font f, TextAnchor h) { var q = Metin(kok, "", boy, c, f, h); q.horizontalOverflow = HorizontalWrapMode.Overflow; return q; }
                adY = Y(16, SOLUK, kalin, TextAnchor.MiddleCenter); turY = Y(24, MUR, kalin, TextAnchor.MiddleCenter); marka = Y(12, MUR, baslik, TextAnchor.MiddleCenter); cubZ = Panel(kok, PET3, 6, "Sure"); cub = Panel(cubZ.transform, KREM, 6, "Dolu"); sureY = Y(34, KREM, baslik, TextAnchor.MiddleLeft); paraY = Y(21, SARI, baslik, TextAnchor.MiddleRight);
                seriN = Golge(Y(34, SARI, baslik, TextAnchor.MiddleLeft), 2); seriY = Y(15, KREM, kalin, TextAnchor.MiddleLeft); soz = Panel(kok, KAGIT, 10, "Soz"); sozY = Metin(soz.transform, "", 15, MUR, govde, TextAnchor.MiddleLeft); Doldur(sozY.rectTransform, 12, 3, 10, 3); for (int i = 0; i < 6; i++) { ucan[i] = new Ucan { y = Golge(Y(20, SARI, baslik, TextAnchor.MiddleCenter), 2) }; ucan[i].y.enabled = false; }
                var d = Kutu(kok, "Dokun"); Ger(d); var di = d.gameObject.AddComponent<Image>(); di.color = new Color(0, 0, 0, 0); di.canvasRenderer.cullTransparentMesh = true; var dk = d.gameObject.AddComponent<Dokun>(); dk.bas = Bas; dk.sur = e => { if (e.pointerId == tut) isaret = Yerel(e); }; dk.birak = Birakti; carpi = Dugme(kok, null, Carpi, Dt.Normal, Ikon.kapat, null, 20);
                for (int i = 0; i < 3; i++) sira.Add(Yeni()); if (!ilk) otoT = .4f; Yerlestir(); elP = new Vector2(elX, elY - 60); elS = elO * .6f; EldeYaz(); SeriYaz(); Ses.Cal("sec");
                Soyle(Girdi.mobil ? "Ürünü rafına sürükle ya da rafa dokun. Süre ilk üründe başlar." : "Ürünü rafına sürükle, rafa tıkla ya da numarasına bas. Süre ilk üründe başlar.", 1, 600, 0);
            }

            // ---------------- Yerleşim (dik telefon: raflar üstte, koli altta · yatay: raflar solda, koli sağda)
            static void Otur(Component c, float x, float y, float w, float h) => Yer((RectTransform)c.transform, 0, 0, x, y, w, h);
            void Yerlestir()
            {
                GW = kok.rect.width; GH = kok.rect.height; eskiOlcek = olcek; px = 1.1f / olcek; dik = GW < GH; bool kis = dik || GH < 560; float rx, rw, ra, ru, sx, sy, sw, sh, kh;
                if (dik)
                {
                    float B = Mathf.Clamp(GH * .3f, 214, 300), y = GH - 54; Otur(sureY, 12, y, 66, 46); Otur(cubZ, 80, y + 17, GW - 80 - 54 - 96, 12); Otur(paraY, GW - 54 - 100, y, 94, 46); Otur(carpi, GW - 50, y, 46, 46); nb = 60; nx = 39; ny = y - 36; sx = 76; sw = GW - 86; sh = 58; sy = y - 65; rx = 20; rw = GW - 40; ru = sy - 16; ra = B + 6; elBas = B;
                    kw = Mathf.Min(300, GW * .74f); kh = B * .4f; kx = (GW - kw) / 2; koliUst = 10 + kh; elX = GW / 2; elY = koliUst + 7; elO = (B - elY - 8) / 100; Otur(seriN, GW - 104, B - 42, 92, 36); Otur(seriY, GW - 134, B - 60, 122, 18); seriN.alignment = seriY.alignment = TextAnchor.MiddleRight; cx = GW - 12; cy = B - 84;
                }
                else
                {
                    float CW = Mathf.Clamp(GW * .28f, 232, 372), x0 = GW - CW, tb = kis ? 40 : 58, y = GH - 6 - tb; Otur(sureY, 14, y, 70, tb); Otur(cubZ, 88, y + tb / 2 - 6, x0 - 88 - 128, 12); Otur(paraY, x0 - 124, y, 108, tb); Otur(carpi, GW - 52, GH - 52, 46, 46); nb = kis ? 56 : 96; nx = x0 + 4 + nb / 2; ny = GH - 8 - nb / 2; sx = x0 + 2; sw = CW - 12; sh = kis ? 60 : 80; sy = GH - 8 - nb - 7 - sh;
                    rx = 24; rw = x0 - 24 - 24; ru = y - 10; ra = 8; elBas = x0 - 6; kw = CW * .84f; kh = kis ? 78 : 142; kx = x0 + (CW - kw) / 2 - 5; koliUst = 10 + kh; elX = kx + kw / 2; elY = koliUst + 7; elO = Mathf.Clamp((sy - elY - 12) / 100, .8f, 2.3f); float sb = x0 + nb + 14; Otur(seriN, sb, GH - 44, 100, 36); Otur(seriY, sb, GH - 62, 140, 18); seriN.alignment = seriY.alignment = TextAnchor.MiddleLeft; cx = sb; cy = kis ? -1 : GH - 90;
                }
                Otur(soz, sx, sy, sw, sh); sozY.fontSize = kis ? 15 : 17; float rh = (ru - ra) / 5; eh = Mathf.Clamp(rh * .3f, 21, 36); so = (rh - eh - 6) / 100; for (int i = 0; i < 5; i++) { var r = raf[i]; r.r = new Rect(rx, ru - rh * (i + 1), rw, rh); r.ty.fontSize = Mathf.Clamp((int)eh - 6, 15, 22); Tabela(r); Diz(r); r.c.SetVerticesDirty(); }
                // koli: arka yüz + kapaklar, sonra ön yüz + etiket
                float u = koliUst, w = kw, lw = w * .8f, lh = kh - 25, lx = kx + (w - lw) / 2; koliA.Sil(); koliA.P(0xa87840, kx + 6, u - 3, kx + w - 6, u - 3, kx + w + 8, u + 22, kx - 8, u + 22); koliA.P(0x5a3b21, kx + 3, u - 8, kx + w - 3, u - 8, kx + w - 10, u + 9, kx + 10, u + 9);
                koliO.Sil(); koliO.D(kx, 10, w, kh, 0xc99a5f, 3); koliO.D(kx + w / 2 - 10, 10, 20, kh, 0xe2c793, 0, .7f); koliO.D(kx - 5, u - 11, w + 10, 12, 0xdcb27a, 2); koliO.D(kx - 5, u - 11, w + 10, 2.5f, 0xa87840); koliO.D(lx, 17, lw, lh, 0xfff8e8, 4); for (int i = 0; i < 2; i++) { float ox = kx + w - 14 - i * 9; koliO.P(0x8a5f33, ox - 3.5f, 23, ox + 3.5f, 23, ox, 29); koliO.D(ox - 1, 17, 2, 7, 0x8a5f33); }
                Otur(turY, lx, 18, lw, lh * .6f); Otur(adY, lx, 17 + lh * .57f, lw, lh * .38f); turY.fontSize = kis ? 24 : 36; adY.fontSize = kis ? 15 : 20; float ow = rw - 4, oh = rh - eh - 5; ortu.Sil(); ortu.D(-ow / 2, -oh / 2, ow, oh, 0xcda36a, 2); for (float x = -ow / 2 + ow / 6; x < ow / 2 - 9; x += ow / 6) ortu.D(x, -oh / 2 + 2, 1.6f, oh - 4, 0xb5884e); ortu.D(-ow / 2 + 8, oh / 2 - 12, 34, 10, 0xf0e2bd, 1, .8f); ortu.D(ow / 2 - 42, oh / 2 - 12, 34, 10, 0xf0e2bd, 1, .8f);
                zemin.SetVerticesDirty(); Marka();
            }
            void Tabela(Raf r) { r.ty.text = r.acik ? KAT[r.kat] : "Sayım var"; r.ty.color = r.acik ? MUR : SOLUK; r.bz.enabled = r.acik; float no = r.nz != null ? eh - 3 : 0, w = r.tw = r.ty.preferredWidth + no + 28; Otur(r.tz, r.r.x + 6, r.r.y + 1, w, eh - 2); Otur(r.bz, 0, 0, 8, eh - 2); if (r.nz != null) Otur(r.nz, 13, 3, eh - 8, eh - 8); Doldur(r.ty.rectTransform, 15 + no, 0, 4, 0); r.sari = -1; }
            /// Ürünleri yan yana dizer; sıra dolunca öne yeni sıra açar.
            void Diz(Raf r) { float x = 6; int s = 0; foreach (var k in r.l) { float w = k.u.en * so; if (x + w > r.r.width - 4) { s++; x = 6 + (s % 2) * 16 * so * 2; } k.x = x + w / 2; k.dy = -s * 2.5f; x += w + 3; } if (s > 0 && !r.tam) { r.tam = true; if (hal == 2) { Soyle("Raf doldu! Yıllardır böyle görmemiştim.", 3, 2.2f, 1); foreach (var k in r.l) k.zip = .3f + k.x / r.r.width * .35f; Ses.Cal("alkis", .5f); } } }

            // ---------------- Girdi
            Vector2 Yerel(PointerEventData e) { RectTransformUtility.ScreenPointToLocalPointInRectangle(kok, e.position, null, out var q); return q; }
            int RafBul(Vector2 p) { for (int i = 0; i < 5; i++) { var r = raf[i].r; if (p.x > r.x - 14 && p.x < r.xMax + 14 && p.y >= r.y && p.y < r.yMax + (i == 0 ? 60 : 0)) return i; } return -1; }
            bool ElBolge(Vector2 p) => dik ? p.y < elBas : p.x > elBas;
            void Bas(PointerEventData e) { if (hal > 2) return; var p = Yerel(e); if (ElBolge(p) || (bekler < 0 && Vector2.Distance(p, elP + new Vector2(0, 45 * elS)) < 50 * elS)) { if (bekler >= 0) bekler = -1; tut = e.pointerId; isaret = p; Ses.Cal("tik", .5f); } else { int i = RafBul(p); if (i >= 0) { tut = YOK; Koy(i); } } }
            void Birakti(PointerEventData e) { if (e.pointerId != tut) return; isaret = Yerel(e); int i = ElBolge(isaret) && uzer < 0 ? -1 : UzerRaf(); tut = YOK; if (i >= 0) Koy(i); }
            int UzerRaf() => RafBul(isaret + new Vector2(0, Girdi.mobil ? 30 + sira[0].u.boy * so * .55f : 0));
            bool Tusla(Tus q) { if (q == Tus.Geri) { if (onay != null) OnayKapat(); else Carpi(); } else if (hal == 4) Al(); else if (onay != null) OnayKapat(); return true; }

            // ---------------- Kurallar
            int Ham() => dogru * 6 + enSeri * 3 - yanlis * 5 + indirimN * 6; int Odeme() => Mathf.Clamp(Ham(), 20, 330); int Yarim() => dogru >= 4 ? Mathf.Min(60, dogru * 3) : 0;
            Urun Bul(int kat, bool cam) { Urun b = null; for (int tur = 0; tur < 2 && b == null; tur++) { int n = 0; foreach (var u in URUN) if (u.kat == kat && u.Cam == cam && (tur > 0 || (u != son1 && u != son2)) && UnityEngine.Random.Range(0, ++n) == 0) b = u; } return b; }
            Esya Yeni(int kat = -1)
            {
                int n = sira.Count, d = 0; if (kat < 0) do { var r = raf[UnityEngine.Random.Range(0, 5)]; kat = r.acik ? r.kat : -1; } while (kat < 0 || (n > 1 && ++d < 12 && sira[n - 1].u.kat == kat && sira[n - 2].u.kat == kat));
                bool cam = false, ind = false; if (gecen > 10 && ++camAra > 5 && UnityEngine.Random.value < .4f) { cam = true; camAra = 0; } else if (gecen > 5 && ++indAra > 4 && UnityEngine.Random.value < .35f) { ind = true; indAra = 0; }
                var u = Bul(kat, cam); son2 = son1; son1 = u; return new Esya { u = u, indirim = ind };
            }
            int Dogrusu() { for (int i = 0; i < 5; i++) if (raf[i].kat == sira[0].u.kat) return i; return 0; }
            /// Eldeki ürünü i. rafa koyar. Kedi varsa önce onu indirir; cam ürün ilk dokunuşta rafın önünde bekler.
            public void Koy(int i)
            {
                if (hal > 2 || onay != null || i < 0 || i > 4) return; var r = raf[i]; var e = sira[0];
                if (!r.acik) { r.salla = .3f; Ses.Cal("iska", .5f); Soyle("Orada sayım var, elleme.", 1, 1.6f, 1); return; }
                if ((kd == 1 || kd == 2) && kRaf == i) { KediIndir(); return; }
                if (e.u.Cam && bekler != i) { bekler = i; tut = YOK; Ses.Cal("tik", .7f); Kopru.Titret(10); return; }
                if (hal == 1) { hal = 2; Ses.Cal("basla", .7f); sozT = 0; } bekler = -1; tut = YOK; int once = Ham();
                if (r.kat == e.u.kat)
                {
                    dogru++; seri++; enSeri = Mathf.Max(enSeri, seri); if (e.indirim) indirimN++; var k = new Konan { u = e.u, indirim = e.indirim, sure = Mathf.Max(.06f, .12f - seri * .003f), ax = elP.x, ay = elP.y, ao = elS, kazanc = Ham() - once }; r.l.Add(k); Diz(r); seriZip = 1; r.isik = .55f; r.isikRenk = 0x9fe08a;
                    if (seri % 5 == 0) { Soyle(OVGU[Mathf.Min(OVGU.Length - 1, seri / 5 - 1)], 3, 2.4f, 1); Ses.Cal("iyi", .7f); Sac(new Vector2(dik ? cx - 30 : cx + 20, dik ? cy + 40 : ny + nb * .2f), 12, 0xf2b91f, 150); }
                }
                else
                {
                    yanlis++; seri = 0; sure -= 1; sureZip = 1; sarsT = .28f; kizT = .5f; r.isik = 1; r.isikRenk = 0xe0453a; Soyle(AZAR[e.u.kat][r.kat], 2, 2.8f, 2); Ses.Cal("kotu", .7f); Ses.Cal(e.u.Cam ? "cam" : "carp", .8f); Kopru.Titret(60); Uc("–1 sn", new Vector2(sureY.rectTransform.anchoredPosition.x + 40, sureY.rectTransform.anchoredPosition.y - 6), 0xff8a6a, 20);
                    float x = Mathf.Clamp(elP.x, r.r.x + 50, r.r.xMax - 50); if (e.u.Cam) { for (int j = 0; j < 16; j++) TozEkle(new Vector2(x, r.r.y + eh + 12), new Vector2(G.Ras(-170, 170), G.Ras(60, 320)), .8f, G.Ras(3, 8), j % 3 == 0 ? e.u.b : Ton(e.u.a, 1.25f), true); } else dusen.Add(new Dusen { u = e.u, ax = elP.x, ay = elP.y, ao = elS, x = x, y = r.r.y + eh, yon = x > r.r.center.x ? -1 : 1 });
                    foreach (var q in raf) if (q.kat == e.u.kat) q.goster = 1;
                }
                SeriYaz(); sira.RemoveAt(0); sira.Add(Yeni()); elT = 0; elP = new Vector2(elX + kw * .33f, koliUst - 20); elS = elO * .6f; EldeYaz();
            }
            /// Ürün rafa oturdu: tok ses, toz, komşular hoplar, kazanç uçar.
            void Kondu(Raf r, Konan k)
            {
                float x = r.r.x + k.x, y = r.r.y + eh + k.dy; Ses.Cal("adim", 1); Ses.Cal(k.indirim ? "para" : "tik", Mathf.Min(1, .45f + seri * .025f)); Kopru.Titret(12); for (int j = 0; j < 5; j++) TozEkle(new Vector2(x + G.Ras(-1f, 1) * k.u.en * so * .5f, y + 2), new Vector2(G.Ras(-60, 60), G.Ras(8, 40)), .35f, G.Ras(2, 4.5f), 0xe9dcc0, false);
                foreach (var q in r.l) if (q != k && Mathf.Abs(q.x - k.x) < 110 * so && q.zip <= 0) q.zip = .2f; Uc("+" + k.kazanc, new Vector2(x, y + k.u.boy * so + 6), k.kazanc > 9 ? 0xf2b91f : 0xfff3d6, k.kazanc > 9 ? 24 : 19);
            }
            void RafAc(int i) { var r = raf[i]; if (r.acik) return; r.acik = true; r.ortu = 0; r.goster = 1.2f; Tabela(r); r.c.SetVerticesDirty(); if (hal <= 2) sira[1] = Yeni(r.kat); Soyle("Sayım bitti, " + KATK[r.kat] + " rafı da açık.", 1, 2.4f, 2); Ses.Cal("makas", .7f); }
            public void HepsiniAc() { for (int i = 0; i < 5; i++) RafAc(i); }
            public void KediGel() { int i, d = 0; do i = UnityEngine.Random.Range(0, 5); while ((!raf[i].acik || i == bekler) && ++d < 40); if (!raf[i].acik) return; kd = 1; kT = 0; kRaf = i; kIt = 2.6f; kediN++; var r = raf[i].r; kX = r.x + r.width * G.Ras(.55f, .8f); if (hal <= 2) sira[1] = Yeni(raf[i].kat); Soyle("Kuruş rafa çıktı! Dokun da insin.", 2, 2.8f, 3); Ses.Cal("miyav"); }
            void KediIndir() { kd = 3; kT = 0; Ses.Cal("miyav", .8f); Ses.Cal("iska", .6f); Kopru.Titret(20); Uc("Pışt!", new Vector2(kX, raf[kRaf].r.y + eh + 100 * so), 0xfff3d6, 22); Soyle(G.Sec("Aferin. O tartıya da çıkıyor, bir kilo peynir sanıyorum.", "Kuruş'un maaşı yok, o yüzden iş çıkarıyor."), 1, 2.2f, 1); }
            void Soyle(string m, int h, float sn, int on) { if (sozT > .35f && on < sozOn) return; sozY.text = m; sozY.color = MUR; nHal = h; sozT = sn; sozOn = on; }
            void EldeYaz() { var e = sira[0]; turY.text = e.indirim ? "Adı neydi?" : e.u.tur; adY.text = e.indirim ? "İndirimli: iki sayılır" : e.u.Cam ? "Cam! İki kez dokun" : e.u.ad; adY.color = e.indirim ? CAY2 : e.u.Cam ? KIR : SOLUK; if (e.u.Cam && !camDedi) { camDedi = true; Soyle("O cam! İki kez dokun, yavaş koy.", 1, 3, 2); } if (e.indirim && !indDedi) { indDedi = true; Soyle("Etiket adını kapatmış. Bilirsen iki sayarım, kârım gider.", 1, 3, 2); } Marka(); }
            void Marka() { if (sira.Count == 0) return; var e = sira[0]; string m = e.indirim ? "İndirim" : e.u.ad; float w = (e.indirim ? 62 : e.u.tw) * elO, h = e.u.th * elO; marka.text = m; marka.color = e.indirim || e.u.koyuYazi ? MUR : KREM; marka.fontSize = Mathf.Clamp((int)Mathf.Min(h * .8f, w / (m.Length * .74f)), 6, 40); var r = marka.rectTransform; r.anchorMin = r.anchorMax = Vector2.zero; r.pivot = new Vector2(.5f, .5f); r.sizeDelta = new Vector2(w, h); }
            void SeriYaz() { seriN.text = seri > 1 ? seri.ToString() : ""; seriY.text = seri < 2 ? "" : seri < 5 ? "seri" : seri < 10 ? "elin ısındı" : seri < 20 ? "elin hızlandı" : "elin görünmüyor"; }
            public void Yap(int n, bool d) { for (int i = 0; i < n && hal <= 2; i++) { int b = dogru + yanlis, g = 0, q = Dogrusu(); if (!d) { int y = UnityEngine.Random.Range(0, 5); while (y == q || !raf[y].acik) y = (y + 1) % 5; q = y; } while (dogru + yanlis == b && g++ < 4) Koy(q); } }
            public void Zorla(bool cam) { son1 = son2 = null; sira[0] = new Esya { u = Bul(sira[0].u.kat, cam), indirim = !cam }; EldeYaz(); }

            // ---------------- Her kare
            public void Adim(float dt)
            {
                if (GW != kok.rect.width || GH != kok.rect.height || eskiOlcek != olcek) Yerlestir(); if (gr.alpha < 1) { gr.alpha += dt * 6; if (gr.alpha >= 1 && maske == 0) { maske = Oyun.kam.cullingMask; Oyun.kam.cullingMask = 0; } }   // ekranı kapladık: arkadaki dünya çizilmesin
                if (onay != null) return; t += dt;
                if (hal == 2)
                {
                    gecen += dt; sure -= dt; int ac = 0; foreach (var r in raf) if (r.acik) ac++; if (ac < enCok && (ac == 3 ? dogru >= 7 || gecen > 13 : dogru >= 17 || gecen > 24)) RafAc(ac); if (kd == 0 && gecen > kediAn && sure > 5 && kediN < (enCok > 4 ? 2 : 1)) { KediGel(); kediAn = gecen + G.Ras(13, 18); }
                    if (sure <= 0) { sure = 0; hal = 3; tut = YOK; bekler = -1; Ses.Cal("duduk", .8f); Kopru.Titret(90); Soyle("Süre bitti, elini çek! Çok yakışmış.", 1, 5, 9); }
                }
                int sn = Mathf.CeilToInt(sure); if (sn != sonSn) { sonSn = sn; sureY.text = sn.ToString(); bool son = sn <= 10; sureY.color = son ? H(0xff8a5c) : KREM; cub.color = son ? CAY : KREM; if (hal == 2 && son) { sureZip = 1; Ses.Cal("tik", .5f + (10 - sn) * .05f); if (sn == 10) { Soyle("Müşteri geliyor, acele!", 2, 2, 3); Ses.Cal("dut", .6f); } } }
                var cr = cub.rectTransform; cr.anchorMin = Vector2.zero; cr.anchorMax = new Vector2(Mathf.Clamp01(sure / 45), 1); cr.offsetMin = cr.offsetMax = Vector2.zero; int pr = Mathf.Clamp(Ham(), 0, 330); if (hal < 4 && pr != sonPara) { sonPara = pr; paraY.text = G.Tl(pr); }
                if (oto >= 0 && hal <= 2) OtoAdim(dt); if (hal == 3 && (bitT += dt) > .9f) Sonuc(); if (hal == 4) { SonucAdim(dt); return; } if (hal > 4) return;
                // eldeki ürün: yerinde salınır, parmağı izler ya da (camsa) rafın önünde bekler
                var e = sira[0]; elT += dt; float hO = elO, hz = 17 + Mathf.Min(14, seri); var h = new Vector2(elX, elY + Mathf.Sin(t * 3.2f) * 2.5f); int uz = -1;
                if (tut != YOK) { uz = UzerRaf(); bool el = ElBolge(isaret) && uz < 0; hO = el ? elO * .92f : Mathf.Max(so * 1.3f, .5f); h = isaret + new Vector2(0, Girdi.mobil ? 30 : -e.u.boy * hO * .5f); hz = 34; } else if (bekler >= 0) { var r = raf[bekler].r; hO = so * 1.15f; h = new Vector2(r.center.x, r.y + eh + 7 + Mathf.Sin(t * 7) * 3); }
                float q = 1 - Mathf.Exp(-hz * dt); elP += (h - elP) * q; elS += (hO - elS) * q; uzer = uz;
                for (int i = 0; i < 5; i++) RafAdim(raf[i], i, dt);
                for (int i = dusen.Count - 1; i >= 0; i--) { var d = dusen[i]; d.t += dt; if (d.t > .12f) { d.aci = Mathf.Min(1.57f, (d.t - .12f) * 8); if (d.t > .3f) d.x += d.yon * 190 * dt; if (d.t > .5f) { d.vy -= 1700 * dt; d.y += d.vy * dt; d.aci = 1.57f + (d.t - .5f) * 7; } } if (d.y < -120) dusen.RemoveAt(i); }
                if (kd > 0) KediAdim(dt); for (int i = 0; i < toz.Length; i++) if (toz[i].t > 0) { toz[i].t -= dt; toz[i].v.y -= (toz[i].kiymik ? 900 : 60) * dt; toz[i].p += toz[i].v * dt; toz[i].a += toz[i].va * dt; }
                foreach (var u in ucan) if (u.t < .9f) { u.t += dt; var r = u.y.rectTransform; r.anchoredPosition = u.p + new Vector2(0, 40 * (1 - (1 - u.t) * (1 - u.t))); r.localScale = Vector3.one * (1 + .5f * Mathf.Max(0, 1 - u.t * 8)); var c = u.y.color; c.a = Mathf.Clamp01((.9f - u.t) * 4); u.y.color = c; if (u.t >= .9f) u.y.enabled = false; }
                if (sozT > 0 && (sozT -= dt) <= 0) { sozOn = 0; if (hal == 2) { nHal = 0; sozY.text = HORLA[UnityEngine.Random.Range(0, HORLA.Length)]; sozY.color = SOLUK; } } kizT -= dt; seriZip = Mathf.Max(0, seriZip - dt * 6); sureZip = Mathf.Max(0, sureZip - dt * 5); seriN.transform.localScale = Vector3.one * (1 + seriZip * .28f); sureY.transform.localScale = Vector3.one * (1 + sureZip * .16f);
                if (sarsT > 0) { sarsT = Mathf.Max(0, sarsT - dt); kok.anchoredPosition = new Vector2(Mathf.Sin(t * 70), Mathf.Cos(t * 58) * .5f) * sarsT * 26; }
                var mr = marka.rectTransform; float pz = Zip(elT); mr.anchoredPosition = elP + new Vector2(e.u.tx, e.u.ty) * elS * pz; mr.localScale = Vector3.one * (elS / elO * pz); mr.localRotation = e.indirim ? Quaternion.Euler(0, 0, 8) : Quaternion.identity; ust.SetVerticesDirty();
            }
            static float Zip(float x) { if (x >= .2f) return 1; x /= .2f; float c = x - 1; return 1 + 2.7f * c * c * c + 1.7f * c * c; }   // hafif taşarak büyür
            void RafAdim(Raf r, int i, float dt)
            {
                bool k = false; if (r.isik > 0) { r.isik = Mathf.Max(0, r.isik - dt * 3); k = true; } if (r.goster > 0) r.goster -= dt; if (r.ortu >= 0 && r.ortu < 1.5f) r.ortu += dt; if (r.salla > 0) { r.salla -= dt; k = true; } for (int j = 0; j < r.l.Count; j++) { var q = r.l[j]; if (q.zip > 0) { q.zip -= dt; k = true; } if (q.t > .8f) continue; float b = q.t; q.t += dt; if (b < q.sure && q.t >= q.sure) Kondu(r, q); k = true; } if (k) r.c.SetVerticesDirty();
                bool ip = ilk && hal == 1 && t > .8f && r.kat == sira[0].u.kat; int s = i == uzer || i == bekler ? 1 : (r.goster > 0 || ip) && t % .3f < .16f ? 1 : 0; if (s != r.sari) { r.sari = s; r.tz.color = s == 1 ? SARI : r.acik ? KAGIT : KAGIT2; r.c.SetVerticesDirty(); }
            }
            void KediAdim(float dt)
            {
                kT += dt; if (kd == 1 && kT > .4f) { kd = 2; kT = 0; raf[kRaf].isik = .3f; raf[kRaf].isikRenk = 0xfff3d6; Ses.Cal("adim", .8f); } if (kd == 3 && kT > .6f) { kd = 0; return; } if (kd != 2) return;
                kIt -= dt; if (kIt <= 0) { kIt = 2.2f; var l = raf[kRaf].l; if (l.Count > 0) { var k = l[l.Count - 1]; if (k.t < .3f) return; l.RemoveAt(l.Count - 1); dusen.Add(new Dusen { u = k.u, ax = raf[kRaf].r.x + k.x, ay = raf[kRaf].r.y + eh, ao = so, x = raf[kRaf].r.x + k.x, y = raf[kRaf].r.y + eh, yon = 1, t = .12f }); raf[kRaf].c.SetVerticesDirty(); Ses.Cal("carp", .5f); Soyle("Kuruş bir tane devirdi. İndir şunu!", 2, 2, 2); } }
            }
            void OtoAdim(float dt)
            {
                otoT -= dt; if (otoT > 0) return; otoT = otoHiz * G.Ras(.8f, 1.2f); int d = Dogrusu(); if ((kd == 1 || kd == 2) && (kRaf == d || UnityEngine.Random.value < .4f)) { Koy(kRaf); otoT = .3f; return; }
                if (bekler >= 0) { Koy(bekler); return; } if (UnityEngine.Random.value >= oto) { int y = UnityEngine.Random.Range(0, 5); while (y == d || !raf[y].acik) y = (y + 1) % 5; d = y; } Koy(d); if (bekler >= 0) otoT = .28f;
            }
            void TozEkle(Vector2 p, Vector2 v, float om, float b, int renk, bool kiymik) { tozI = (tozI + 1) % toz.Length; toz[tozI] = new Toz { p = p, v = v, t = om, om = om, b = b, renk = renk, kiymik = kiymik, a = G.Ras(0, 6), va = G.Ras(-9, 9) }; }
            void Sac(Vector2 p, int n, int renk, float h) { for (int i = 0; i < n; i++) { float a = i * 6.283f / n; TozEkle(p, new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * h * G.Ras(.6f, 1), .5f, G.Ras(2.5f, 5), renk, false); } }
            void Uc(string m, Vector2 p, int renk, int boy) { ucI = (ucI + 1) % 6; var u = ucan[ucI]; u.t = 0; u.p = p; u.y.enabled = true; u.y.text = m; u.y.fontSize = boy; u.y.color = H(renk); var r = u.y.rectTransform; r.anchorMin = r.anchorMax = Vector2.zero; r.pivot = new Vector2(.5f, .5f); r.sizeDelta = new Vector2(120, 30); r.anchoredPosition = p; }

            // ---------------- Çizim
            void Zemin(VertexHelper vh)
            {
                var s = gec.Sil(); for (float x = 24; x < GW; x += 48) s.D(x, 0, 1, GH, 0x1d4f6d, 0, .5f); for (float y = GH - 24; y > 0; y -= 48) s.D(0, y, GW, 1, 0x1d4f6d, 0, .5f); var a = raf[0].r; var b = raf[4].r; float tx = a.x - 11, tw = a.width + 22; s.D(tx, b.y - 4, 9, a.yMax - b.y + 12, 0x7a5230, 2); s.D(tx + tw - 9, b.y - 4, 9, a.yMax - b.y + 12, 0x7a5230, 2);
                foreach (var q in raf) { var r = q.r; s.D(r.x - 3, r.y + eh, r.width + 6, r.height - eh, 0x0f3349); s.D(r.x - 3, r.yMax - 6, r.width + 6, 6, 0x092231); s.D(r.x - 6, r.y, r.width + 12, eh, 0xb9854a, 1); s.D(r.x - 6, r.y + eh - 3.5f, r.width + 12, 3.5f, 0xdcb27a); s.D(r.x - 6, r.y, r.width + 12, 2.5f, 0x8a5f33); for (float x = r.x + 168; x < r.xMax - 34; x += 82) { s.D(x, r.y + 5, 28, eh - 11, 0xfff6e2, 1.5f); s.D(x + 4, r.y + 7.5f, 20, Mathf.Max(3, eh * .2f), 0xc42a2a, 0, .75f); s.D(x + 4, r.y + eh - 10, 12, 1.8f, 0x2b2118, 0, .5f); } }
                s.D(tx - 3, a.yMax + 2, tw + 6, 7, 0xb9854a, 2); float ux = dik ? -60 : elBas - 2; s.D(ux, -60, GW - ux + 60, 72, 0x8a5f33); s.D(ux, 9, GW - ux + 60, 4, 0xb9854a); s.Bas(vh, 0, 0, 1, 1);
            }
            void RafCiz(VertexHelper vh, Raf r)
            {
                float x = r.r.x, y = r.r.y + eh, w = r.r.width, h = r.r.height - eh; if (r.isik > 0 || r.sari == 1) { gec.Sil().D(x - 3, y, w + 6, h, r.isik > 0 ? r.isikRenk : 0xf2b91f, 0, r.isik > 0 ? Mathf.Min(1, r.isik) * .55f : .2f); gec.Bas(vh, 0, 0, 1, 1); }
                foreach (var k in r.l) { if (k.t < k.sure) continue; float b = k.t - k.sure, sy = 1, ak = 0, hop = k.zip > 0 && k.zip < .3f ? Mathf.Sin(k.zip / .3f * Mathf.PI) * 7 * so * 1.6f : 0; if (b < .5f) { sy = 1 - .3f * Mathf.Cos(b * 26) * Mathf.Exp(-b * 9); ak = Mathf.Max(0, .5f - b * 4); } k.u.S.Bas(vh, x + k.x, y + k.dy + hop, so * (2 - sy), so * sy, 0, 1, ak); if (k.indirim) YUZDE.Bas(vh, x + k.x + k.u.en * so * .3f, y + k.dy + hop + k.u.boy * so * .8f, so * .85f, so * .85f); }
                if (!r.acik) ortu.Bas(vh, x + w / 2 + (r.salla > 0 ? Mathf.Sin(r.salla * 60) * 4 : 0), y + h / 2, 1, 1);
            }
            void UstCiz(VertexHelper vh)
            {
                float q = Mathf.Min(1, elT / .16f), s2 = elO * .6f; koliA.Bas(vh, 0, 0, 1, 1); if (hal < 4) for (int j = 2; j > 0; j--) sira[j].u.S.Bas(vh, kx + kw * (j == 1 ? .84f : .16f), koliUst - 26 * elO - (1 - q) * 40, s2, s2, j == 1 ? -.07f : .08f); koliO.Bas(vh, 0, 0, 1, 1);
                foreach (var r in raf) { if (r.ortu >= 0 && r.ortu < 1.4f) ortu.Bas(vh, r.r.center.x + r.ortu * 30, r.r.y + eh + (r.r.height - eh) / 2 - r.ortu * r.ortu * 1500, 1, 1, -r.ortu * .9f); foreach (var k in r.l) if (k.t < k.sure) { float u = k.t / k.sure; k.u.S.Bas(vh, Mathf.Lerp(k.ax, r.r.x + k.x, u), Mathf.Lerp(k.ay, r.r.y + eh + k.dy, u) + Mathf.Sin(u * Mathf.PI) * 14, Mathf.Lerp(k.ao, so, u), Mathf.Lerp(k.ao, so, u), (1 - u) * .15f); } }
                if (kd > 0) { var r = raf[kRaf].r; float o2 = (r.height - eh) * .0112f, x = kX, y = r.y + eh, a = 0; if (kd == 1) { float u = kT / .4f; x += (1 - u) * 150; y += Mathf.Sin(u * Mathf.PI) * 40 - (1 - u) * 90; a = (1 - u) * .5f; } else if (kd == 3) { x += kT * 260; y += kT * 260 - kT * kT * 1900; a = -kT * 1.2f; } KUYRUK.Bas(vh, x + 16 * o2, y + 7 * o2, o2, o2, Mathf.Sin(t * 4) * .22f + a); KEDI.Bas(vh, x, y, o2, o2 * (1 + Mathf.Sin(t * 3) * .015f), a); }
                foreach (var d in dusen) { float u = Mathf.Min(1, d.t / .12f), o2 = Mathf.Lerp(d.ao, so, u), y = Mathf.Lerp(d.ay, d.y, u) + Mathf.Abs(Mathf.Sin(d.aci)) * d.u.en * so * .45f; d.u.S.Bas(vh, Mathf.Lerp(d.ax, d.x, u), y, o2, o2, -d.yon * d.aci); }
                var e = sira[0]; float z = Zip(elT) * elS; if (hal == 1 && ilk && tut == YOK && t > .9f) { float u = (t - .9f) % 1.7f / 1.1f; if (u < 1) { u = u * u * (3 - 2 * u); var r = raf[Dogrusu()].r; e.u.S.Bas(vh, Mathf.Lerp(elX, r.x + r.width * .62f, u), Mathf.Lerp(elY, r.y + eh, u), Mathf.Lerp(elO, so, u), Mathf.Lerp(elO, so, u), 0, .6f); } }   // ilk oyunda: hayalet ürün yolu gösterir
                if (hal < 3) { e.u.S.Bas(vh, elP.x, elP.y, z, z); if (e.indirim) BANT.Bas(vh, elP.x + e.u.tx * z, elP.y + e.u.ty * z, 74 * z, 21 * z, .14f); if (e.u.Cam) KIRILIR.Bas(vh, elP.x + e.u.en * .5f * z, elP.y + e.u.boy * .86f * z, z * .9f, z * .9f, Mathf.Sin(t * 6) * .12f); }
                for (int i = 0; i < toz.Length; i++) if (toz[i].t > 0) { ref var p = ref toz[i]; (p.kiymik ? KIYMIK : YUVARLAK).Bas(vh, p.p.x, p.p.y, p.b, p.b, p.kiymik ? p.a : 0, Mathf.Min(1, p.t / p.om * 2), 0, p.renk); }
                float ko = nb / 100; YUZ[nHal].Bas(vh, nx + (kizT > 0 ? Mathf.Sin(t * 60) * 2.5f : 0), ny + (nHal == 0 ? Mathf.Sin(t * 1.6f) * 1.2f : 0), ko, ko); if (nHal == 0) for (int i = 0; i < 3; i++) { float u = (t * .45f + i / 3f) % 1; ZET.Bas(vh, nx + nb * .3f + u * 16, ny + nb * .28f + u * nb * .4f, 2.4f + u * 3.4f, 2.4f + u * 3.4f, .15f, (1 - u) * Mathf.Min(1, u * 5)); }
                if (cy > 0 && seri > 1) { int n = Mathf.Min(seri, 25), gr5 = (n + 4) / 5; float x = dik ? cx - gr5 * 26 + 4 : cx; gec.Sil(); for (int i = 0; i < n; i++) { float gx = x + i / 5 * 26; if (i % 5 < 4) gec.L(gx + i % 5 * 5, cy, gx + i % 5 * 5 + 1, cy + 17, 2.2f, 0xfff3d6); else gec.L(gx - 3, cy + 3, gx + 19, cy + 14, 2.2f, 0xf2b91f); } gec.Bas(vh, 0, 0, 1, 1); }   // çetele
            }

            // ---------------- Çıkış, sonuç
            RectTransform Kagit(string ad, float en) { var z = Panel(kok, H(0x07131c, .62f), 0, ad); z.raycastTarget = true; Doldur(z.rectTransform, -400, -400, -400, -400); var p = Panel(z.transform, KAGIT, 12, "Kagit"); p.raycastTarget = true; Yer(p.rectTransform, .5f, .5f, 0, 0, Mathf.Min(en, GW - 20), 100); return p.rectTransform; }
            public void Carpi()
            {
                if (hal == 4) { Al(); return; } if (hal > 2 || onay != null) return; if (dogru + yanlis == 0) { Birak(); return; } tut = YOK; int n = Yarim(); var p = Kagit("Onay", 380); Dikey(p, 10, 22, 20); Sigdir(p, false, true); onay = (RectTransform)p.parent;
                Metin(p, "Yarıda mı bırakıyorsun?", 21, PET, baslik); Metin(p, n > 0 ? "Hilmi şimdiye kadarki için " + G.Tl(n) + " verir. Yeni koli bir süre gelmez." : "Bu kadar için para çıkmaz. Yeni koli bir süre gelmez.", 16, MUR); Dugme(p, "Devam edeyim", OnayKapat, Dt.Ana); Dugme(p, n > 0 ? "Bırak, " + G.Tl(n) + " al" : "Bırak", Birak, Dt.Acik);
            }
            public void OnayKapat() { if (onay == null) return; UnityEngine.Object.Destroy(onay.gameObject); onay = null; }
            /// Oyunu yarıda keser: yaptığı kadarının küçük karşılığı ödenir, kısa bekleme başlar. Hiç dokunulmadıysa iz bırakmaz.
            public void Birak()
            {
                if (hal == 4) { Al(); return; } if (hal == 5) return; hal = 5; int n = Yarim(); bool iz = dogru + yanlis > 0; pen.Kapat(); if (iz) G.Sogut("raf", 1.5f); sonOdeme = n; if (n > 0) G.Para(n, "Yarım raf"); Isler.Iptal(iz ? "Hilmi yarım koliye baktı, sana baktı, deftere bir şey yazdı." : null); G.Kaydet();
            }
            void FisSatiri(RectTransform ust, string ad, int n, int x)
            {
                bool ek = x < 0 && n > 0; var r = Kutu(ust, "FisSatiri"); Yatay(r, 8); Olcu(r, -1, 25); Olcu(Metin(r, ad, 17, MUR, null, TextAnchor.MiddleLeft), -1, -1, 1); Olcu(Metin(r, n + " × " + Mathf.Abs(x), 15, SOLUK, null, TextAnchor.MiddleRight), 58); Olcu(Metin(r, (ek ? "–" : "") + n * Mathf.Abs(x), 18, ek ? KIR : MUR, kalin, TextAnchor.MiddleRight), 52); var g = r.gameObject.AddComponent<CanvasGroup>(); g.alpha = 0; satir.Add(g);
            }
            void Sonuc()
            {
                hal = 4; sonT = 0; odeme = Odeme(); int eski = G.k.is_.rafRekor, ham = Ham(); bool rekor = eski > 0 && dogru > eski, yat = GH < 470; marka.enabled = false; float en = Mathf.Min(yat ? 680 : 410, GW - 20); fis = Kagit("Sonuc", en); fis.GetComponent<Image>().pixelsPerUnitMultiplier = 10; RectTransform sol = fis, sag = fis;
                if (yat) { Yatay(fis, 28, 22, 16); sol = Kutu(fis, "Sol"); Dikey(sol, 4); Olcu(sol, (en - 72) * .5f); sag = Kutu(fis, "Sag"); Dikey(sag, 8); Olcu(sag, (en - 72) * .5f); } else Dikey(fis, 5, 22, 18); Sigdir(fis, false, true);
                Metin(sol, "Koli bitti", 25, PET, baslik); FisSatiri(sol, "Doğru raf", dogru, 6); FisSatiri(sol, "En uzun seri", enSeri, 3); if (indirimN > 0) FisSatiri(sol, "İndirimli", indirimN, 6); FisSatiri(sol, "Yanlış raf", yanlis, -5); if (ham != odeme) Metin(sol, ham < 20 ? "Hilmi 20 TL'nin altını veremedi, utandı." : "Hilmi'nin kesesi 330 TL'de bitiyor.", 14, SOLUK);
                Olcu(Panel(sol, H(0xd9c79d), 0, "Cizgi"), -1, 2); var tr = Kutu(sol, "Toplam"); Yatay(tr, 8); Olcu(tr, -1, 40); Olcu(Metin(tr, "Toplam", 19, MUR, kalin, TextAnchor.MiddleLeft), -1, -1, 1); topY = Metin(tr, "0 TL", 30, CAY2, baslik, TextAnchor.MiddleRight); topY.horizontalOverflow = HorizontalWrapMode.Overflow; sonPara = 0;
                int fark = eski - dogru; string rk = eski == 0 ? "İlk rekorun: " + dogru + " ürün." : rekor ? "Eski rekorun " + eski + " üründü." : fark == 0 ? "Rekorunla aynı: " + eski + " ürün." : "Rekorun " + eski + " ürün" + (fark <= 5 ? ", " + fark + " ürün kalmış." : "."); int yz = yanlis >= 8 || dogru < 14 ? 2 : dogru >= 26 ? 3 : 1;
                string sz = yanlis >= 8 ? "Raflar dizildi mi, karıştırıldı mı? Sayınca anlarız." : dogru >= 38 ? "Süpermarket açsam seni müdür yapardım. Açmam ama yapardım." : dogru >= 26 ? "Eline sağlık. Dükkân ilk defa dükkâna benzedi." : dogru >= 14 ? "Fena değil. Nohutla deterjanı ayırman bile yeter." : "Çırak daha hızlıydı. Çırak dediğim de amcam.";
                Metin(sag, rk, 16, rekor ? YES : SOLUK, kalin); var nr = Kutu(sag, "Hilmi"); Yatay(nr, 10); var yk = Kutu(nr, "Yuz"); Olcu(yk, 50, 50); CizerKoy(yk, "Yuz", vh => YUZ[yz].Bas(vh, 25, 25, .5f, .5f)); Olcu(Metin(nr, sz, 16, MUR, null, TextAnchor.MiddleLeft), 100, -1, 1); Dugme(sag, "Parayı al", Al, Dt.Ana, Ikon.nakit, null, 18);
                float fw = fis.sizeDelta.x; var tirtik = CizerKoy(fis, "Tirtik", vh => { gec.Sil(); for (float x = 0; x < fw - 6; x += 12) gec.P(0xf7ecd2, x, 1, x + 12, 1, x + 6, -7); gec.Bas(vh, 0, 0, 1, 1); }); tirtik.gameObject.AddComponent<LayoutElement>().ignoreLayout = true;
                if (rekor) { var k = Panel(fis, KIR, 8, "Kase"); kase = k.rectTransform; k.gameObject.AddComponent<LayoutElement>().ignoreLayout = true; Yer(kase, 1, 1, -14, 10, 160, 42); kase.pivot = new Vector2(.5f, .5f); kase.anchoredPosition = new Vector2(yat ? -(en - 72) * .5f - 100 : -92, -24); var i = Panel(kase, KAGIT, 6, "Ic"); Doldur(i.rectTransform, 3, 3, 3, 3); Doldur(Metin(kase, "Yeni rekor", 20, KIR, baslik, TextAnchor.MiddleCenter).rectTransform); kase.localRotation = Quaternion.Euler(0, 0, 7); kase.localScale = Vector3.zero; }
                fis.localScale = Vector3.one * .9f; Ses.Cal("alkis", dogru >= 26 ? .8f : .3f);
            }
            void SonucAdim(float dt)
            {
                sonT += dt; fis.localScale = Vector3.one * Mathf.Min(1, fis.localScale.x + dt * .8f); for (int i = 0; i < satir.Count; i++) if (sonT > .25f + i * .17f && satir[i].alpha < 1) { if (satir[i].alpha == 0) Ses.Cal("tik", .7f); satir[i].alpha = Mathf.Min(1, satir[i].alpha + dt * 9); }
                float b = .35f + satir.Count * .17f, q = Mathf.Clamp01((sonT - b) / .6f); int n = Mathf.RoundToInt(odeme * (1 - (1 - q) * (1 - q))); if (n != sonPara) { sonPara = n; topY.text = G.Tl(n); }
                if (kase != null && sonT > b + .6f) { if (kase.localScale.x == 0) { kase.localScale = Vector3.one * 2.4f; Ses.Cal("carp", .8f); Ses.Cal("unvan", .6f); Kopru.Titret(40); } kase.localScale = Vector3.one * Mathf.Max(1, kase.localScale.x - dt * 9); } if (G.test && sonT > .2f) Al();
            }
            /// Parayı alır: ödeme, itibar, bekleme, rekor, kayıt.
            public void Al()
            {
                if (hal != 4) return; hal = 5; pen.Kapat(); var k = G.k.is_; k.rafRekor = Mathf.Max(k.rafRekor, dogru); G.Sogut("raf", 3); sonOdeme = odeme; G.Para(odeme, "Raf dizme"); G.Itibar(6 + Mathf.Min(6, dogru / 6), "Raf dizme"); Isler.Bitir("raf", odeme); var N = Kisiler.Al("nuri"); Konusma.Balon(() => N.Yer, G.Sec("Üç saate yeni koli gelir. Ben o ara uyurum.", "Parayı say. Ben saydım, içim acıdı.", "Raflar güzel oldu. Müşteri girmesin bir süre."), 3.4f);
            }
        }
    }
}
