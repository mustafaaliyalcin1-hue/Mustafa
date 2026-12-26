using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using static Mahalle.Harita;

namespace Mahalle
{
    /// esya: evdeki eşyalar ("yatak2" = yatak yerinde 2. seviye) · yeni: alındı, evde daha görülmedi · dolap/mola: son atıştırma ve koltuk günü
    [Serializable] public class KEv { public List<string> esya = new List<string>(), yeni = new List<string>(); public int dolap, mola, giris; public bool saray; }

    /// Selami'nin sattığı eşya: ad, fiyat, "tek sahibinden" masalı, etkisi.
    public sealed class Esya { public readonly string ad, masal, etki; public readonly int tl; public Esya(string ad, int tl, string masal, string etki) { this.ad = ad; this.tl = tl; this.masal = masal; this.etki = etki; } }

    /// Oyuncunun gecekondusu: içerisi, yatak, sekiz eşya yeri, Spotçu Selami. Oda dünyanın 200 m üstünde, evin tam tepesinde durur; oda konumları ortaya göredir (+z kapı, deniz).
    public static class Ev
    {
        public const float ZEMIN = 200;   // evin içi dünyanın 200 m üstünde kurulur
        const float GX = 4.8f, GZ = 3.8f, H = 2.9f, PI = Mathf.PI, OX = EV_X, OZ = EV_Z - 4;
        static readonly float KX = EV_X - EV_W / 2 + EV_W / 3 * (new Zar(5).N(3) + .5f);   // dış kapı (Dunya.Bina ile aynı zar)
        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);
        static Vector3 W(float x, float y, float z) => new Vector3(OX + x, ZEMIN + y, OZ + z);
        static readonly int[] IKI = { 1, -1 };

        // ---- Sekiz yer ve eşyaları (sırayla yükselir)
        sealed class Yeri { public string id, ad, ikon; public Vector3 yer; public float yon; public Esya[] l; }
        static readonly Yeri[] YER = {
            new Yeri { id = "yatak", ad = "Yatak", ikon = Ikon.yatak, yer = V(-3.72f, 0, -3.05f), yon = PI / 2, l = new[] {
                new Esya("Gıcırdak somya", 160, "Tek sahibinden. Adam yirmi yıl hiç dönmeden yatmış, sağ yanı sıfır.", "Uykuda +8 dinlenme"), new Esya("Ceviz karyola", 280, "Marangoz kaynanasına yapmış. Gıcırdasın diye uğraşmış, başaramamış.", "Uykuda +16 dinlenme"), new Esya("Pirinç saray yatağı", 480, "Paşadan kalma. Paşa lakabı, kendisi belediyede fen işlerindeydi.", "Uykuda +25 dinlenme") } },
            new Yeri { id = "koltuk", ad = "Koltuk", ikon = Ikon.koltuk, yer = V(-1.08f, 0, .5f), yon = -PI / 2, l = new[] {
                new Esya("Çiçekli çekyat", 120, "Tek sahibinden. Naylonunu on iki sene çıkarmamış, ben üzülerek çıkardım.", "Günde bir mola: +8 uyku"), new Esya("Kadife kanepe", 260, "Öğretmen hanımdan. Üstünde yalnızca sınav kâğıdı oturmuş, hepsi geçmiş.", "Günde bir mola: +13 uyku"), new Esya("Varaklı salon koltuğu", 450, "Düğün salonundan. Dört yüz gelin oturdu, hepsi hâlâ evli.", "Günde bir mola: +18 uyku") } },
            new Yeri { id = "masa", ad = "Masa", ikon = Ikon.cay, yer = V(2.3f, 0, -.15f), yon = 0, l = new[] {
                new Esya("Formika masa", 80, "Bir ayağı kısa ama gazetesi yanında, hafta sonu eki dahil.", "Evde atıştırma +8 doyurur"), new Esya("Ceviz yemek masası", 240, "Sahibi vardı, misafiri yoktu. Dantelini ağlaya ağlaya verdi.", "Evde atıştırma +16 doyurur") } },
            new Yeri { id = "hali", ad = "Halı", ikon = Ikon.resim, yer = V(-2.55f, 0, .5f), yon = 0, l = new[] {
                new Esya("Yörük kilimi", 110, "Dokuyan nine her motife bir dert işlemiş. Baklavalar gelin, zikzaklar damat.", "Ayağın üşümez, itibarın artar"), new Esya("El dokuması halı", 320, "Tek sahibinden, misafire bastırmamış. Uçuyor dediler, denedim, nazlı.", "Gelen ayakkabısını çıkarır") } },
            new Yeri { id = "tv", ad = "Televizyon", ikon = Ikon.tv, yer = V(-4.42f, 0, .5f), yon = PI / 2, l = new[] {
                new Esya("Tüplü televizyon", 140, "Yandan vurunca açılır, üstten vurunca küser. Biblo köpek hediyem.", "On kanal, hepsi karlı"), new Esya("Düz ekran televizyon", 420, "Eski sahibi hep aynı kanalı izlemiş. Öbür kanallar sıfır kilometre.", "Görüntü net, programlar aynı") } },
            new Yeri { id = "dolap", ad = "Buzdolabı", ikon = Ikon.ye, yer = V(4.3f, 0, -3.4f), yon = 0, l = new[] {
                new Esya("Vızıltılı mini dolap", 160, "Sesi ninni, içi kutup. Eski sahibi içine yalnızca ümit koymuş.", "Günde bir bedava atıştırma: +24"), new Esya("Çift kapılı buzdolabı", 380, "Işığı sönüyor mu diye üç sene nöbet tutmuş sahibi. Cevabı sır.", "Günde bir bedava atıştırma: +38") } },
            new Yeri { id = "lamba", ad = "Lamba ve çiçek", ikon = Ikon.lamba, yer = V(0, 0, 0), yon = 0, l = new[] {
                new Esya("Püsküllü abajur", 60, "Püskülleri sayılı. Kadın her bayram sayarmış: doksan altı.", "Akşamları ev ısınır"), new Esya("Deve tabanı", 90, "Beş ev değiştirdi, hepsinde ev sahibinden uzun kaldı. Tenekesi hediyem.", "Seninle konuşmaz, dinler"), new Esya("Düğün salonu avizesi", 260, "Altında dört yüz çift oynadı, tek kristali düşmedi.", "Ev ışıl ışıl olur") } },
            new Yeri { id = "duvar", ad = "Duvar süsü", ikon = Ikon.cicek, yer = V(0, 0, 0), yon = 0, l = new[] {
                new Esya("Geyikli duvar halısı", 90, "Geyik de tek sahibinden. Gözleri seni takip eder, kira sormaz.", "Duvardaki çiviyi mutlu eder"), new Esya("Guguklu saat", 170, "Kuşu dakiktir. Emekli olurken kıdem tazminatı istemiş.", "Saat başı haber verir"), new Esya("Yağlı boya portren", 300, "Ressam seni görmedi, ben anlattım. Bıyığı cömert tuttu.", "Gören ayağa kalkar") } } };
        static readonly float[] YUST = { .23f, .5f, .56f, .62f }, OTUR = { .5f, .56f, .62f, .63f }; static readonly int[] DIN = { 0, 8, 16, 25 }, MOLA = { 3, 8, 13, 18 }, DOY = { 5, 24, 38 }, SU = { 0, 8, 16 };
        static readonly int[] sv = new int[8]; static int Dolu { get { int n = 0; foreach (int s in sv) if (s > 0) n++; return n; } }
        public static string Ad { get { int n = Dolu; return n >= 8 ? "Kavaklıdere Sarayı" : n >= 6 ? "Tapusu Yolda Köşk" : n >= 3 ? "Yarı Kalıcı Krallık" : "Geçici Krallık"; } }
        static int Sira(string id) { for (int i = 0; i < 8; i++) if (id.StartsWith(YER[i].id, StringComparison.Ordinal)) return i; return -1; }
        static Esya Sirada(int i) => sv[i] < YER[i].l.Length ? YER[i].l[sv[i]] : null;
        static int Fiyat(Esya e) => Mathf.RoundToInt(e.tl * (1 - ind) / 5) * 5;

        // ---- Çarpışma ve kamera
        static readonly List<Vector4> engel = new List<Vector4>(); static bool oturuyor, gecis; static float kol = 1;
        static void EngelKur()
        {
            engel.Clear(); void E(float x0, float z0, float x1, float z1) => engel.Add(new Vector4(x0, z0, x1, z1));
            E(-GX, -GZ, -2.6f, -2.42f); E(-.28f, -GZ, .48f, -2.82f); E(1, -GZ, 3.72f, -3.12f); E(3.86f, -GZ, GX, sv[5] == 0 ? -3.1f : -3); E(4.18f, -.1f, GX, 1.3f); E(-GX, -.2f, -4.1f, 1.2f); E(3.14f, 1.74f, 3.46f, 2.06f);
            if (sv[1] == 0) E(-1.32f, -.18f, -.84f, 1.18f); else E(-1.52f, -.52f, -.62f, 1.52f); if (sv[2] == 0) E(1.98f, -.42f, 2.62f, .12f); else E(1.6f, -.55f, 3, .25f); if (sv[6] >= 1) E(-GX, 2.9f, -4, GZ); if (sv[6] >= 2) E(-3.4f, 3.05f, -2.8f, GZ);
        }
        /// Ev içi çarpışma (Oyuncu, G.icerde iken Harita.Carp yerine bunu çağırır) ve kameranın odada tutulması.
        public static void Carp(ref float x, ref float z, float r)
        {
            if (oturuyor) return; float a = x - OX, b = z - OZ;
            for (int t = 0; t < 2; t++)
            {
                for (int i = 0; i < engel.Count; i++)
                {
                    var o = engel[i]; float cx = Kis(a, o.x, o.z), cz = Kis(b, o.y, o.w), dx = a - cx, dz = b - cz, d = Hip(dx, dz); if (d >= r) continue; if (d > 1e-4f) { a = cx + dx / d * r; b = cz + dz / d * r; continue; }
                    float s = a - o.x, g = o.z - a, k = b - o.y, u = o.w - b, m = Mathf.Min(Mathf.Min(s, g), Mathf.Min(k, u)); if (m == g) a = o.z + r; else if (m == u) b = o.w + r; else if (m == s) a = o.x - r; else b = o.y - r;
                }
                a = Kis(a, -GX + r, GX - r); b = Kis(b, -GZ + r, GZ - r);
            }
            x = OX + a; z = OZ + b;
        }
        static void Dilim(float a, float v, float lo, float hi, ref float t) { if (v > 1e-4f) t = Mathf.Min(t, (hi - a) / v); else if (v < -1e-4f) t = Mathf.Min(t, (lo - a) / v); }
        /// Yüksek dolaba (kutu) kadar olan oranı bulur; kamera dolabın içine girmesin.
        static void Yuksek(Vector3 a, Vector3 d, float x0, float z0, float x1, float z1, float h, ref float t)
        {
            float g = 0, c = 1; for (int i = 0; i < 3; i++) { float p = i == 0 ? a.x : i == 1 ? a.y : a.z, v = i == 0 ? d.x : i == 1 ? d.y : d.z, lo = (i == 0 ? x0 : i == 1 ? 0 : z0) - .2f, hi = (i == 0 ? x1 : i == 1 ? h : z1) + .2f; if (Mathf.Abs(v) < 1e-5f) { if (p < lo || p > hi) return; continue; } float u = (lo - p) / v, w = (hi - p) / v; if (u > w) { float q = u; u = w; w = q; } g = Mathf.Max(g, u); c = Mathf.Min(c, w); }
            if (g <= c && g > 0) t = Mathf.Min(t, g);
        }
        public static void KameraSinir(ref Vector3 p)
        {
            Vector3 h = Oyuncu.Yer + Vector3.up * 1.6f, d = p - h, a = h - W(0, 0, 0); float t = 1; Dilim(a.x, d.x, -GX + .24f, GX - .24f, ref t); Dilim(a.z, d.z, -GZ + .24f, GZ - .24f, ref t); Dilim(a.y, d.y, .3f, H - .24f, ref t);
            Yuksek(a, d, 4.18f, -.1f, GX, 1.3f, 2.2f, ref t); if (sv[5] == 2) Yuksek(a, d, 3.86f, -GZ, GX, -3, 1.85f, ref t); t = Mathf.Max(0, t); kol = t < kol ? t : Mathf.MoveTowards(kol, t, Time.deltaTime * 1.6f);
            p = h + d * kol; float u = d.magnitude * kol; if (u < 1.6f) p.y = Mathf.Min(ZEMIN + H - .22f, p.y + (1.6f - u) * .55f);
        }

        // ---- İç mekân ışığı: Gok her karede dünyayı yazar, çizimden hemen önce oda ışığı üstüne yazılır
        static readonly int OU = Shader.PropertyToID("_OrtamUst"), OO = Shader.PropertyToID("_OrtamOrta"), OA = Shader.PropertyToID("_OrtamAlt");
        static void IcIsik(ScriptableRenderContext c, Camera k)
        {
            if (!G.icerde) return; float g = Gok.gece, q = 1 + .09f * sv[6]; Shader.SetGlobalVector(OU, Vector4.Lerp(new Vector4(.7f, .66f, .58f, 1), new Vector4(.52f, .4f, .26f, 1) * q, g)); Shader.SetGlobalVector(OO, Vector4.Lerp(new Vector4(.6f, .56f, .49f, 1), new Vector4(.47f, .355f, .23f, 1) * q, g)); Shader.SetGlobalVector(OA, Vector4.Lerp(new Vector4(.52f, .47f, .39f, 1), new Vector4(.4f, .29f, .18f, 1) * q, g));
            var l = Gok.gunes; l.transform.rotation = Quaternion.LookRotation(new Vector3(-.36f, -.8f, -.48f)); l.color = Color.Lerp(new Color(1, .95f, .86f), new Color(1, .8f, .55f), g); l.intensity = Mathf.Lerp(.85f, .8f * q, g);
        }

        // ---- Kuruluş
        static Transform kok, akrep, yelkovan, guguk; static readonly MeshRenderer[] es = new MeshRenderer[8]; static MeshRenderer ekran, cam; static readonly Mesh[] ekAg = new Mesh[4]; static float camSaat = -9, damla = 1, damlaS, tvT, ekT, gugT; static bool tvAcik; static int tvNo;
        static readonly Dictionary<string, (float x, float z, float a)> icYer = new Dictionary<string, (float, float, float)>();
        static void N(string ad, float x, float z, float r, float a, Func<string> yazi, Func<IEnumerator> sahne, Action fn = null) { icYer[ad] = (x, z, a); Kisiler.NoktaEkle(new Nokta { x = OX + x, z = OZ + z, r = r, ic = true, yazi = yazi, sahne = sahne, fn = fn }); }
        public static void Kur()
        {
            Kisiler.NoktaEkle(new Nokta { x = KX, z = EV_Z + .9f, r = 2.1f, yazi = () => G.isAdi != null ? null : "Eve gir", sahne = Gir }); N("kapi", 0, 3.1f, 1.15f, 0, () => "Dışarı çık", Cik); N("yatak", -3.4f, -1.95f, 1.1f, PI, () => "Yatağa uzan", Yat); N("koltuk", -1.95f, .5f, .9f, PI / 2, () => sv[1] == 0 ? "Kasaya otur" : "Koltuğa otur", Otur); N("tv", -3.6f, .5f, .95f, -PI / 2, () => tvAcik ? "Televizyonu kapat" : "Televizyonu aç", null, TvBas);
            N("dolap", 4.2f, -2.5f, 1, PI, () => G.k.ev.dolap == G.k.gun ? "Dolaba bak" : "Bir şeyler atıştır", null, Atistir); N("ayna", 4.2f, 2.45f, .95f, PI / 2, () => "Aynaya bak", null, () => Soz(4.6f, 2.45f, Sirayla(AYNA, ref aynaS), 1.9f)); N("gardirop", 3.75f, .6f, .9f, PI / 2, () => "Gardırobu aç", null, () => { Ses.Cal("kapi", .5f); Soz(4.4f, .6f, Sirayla(GARDIROP, ref garS), 2); });
            N("pencere", 2.5f, -2.65f, .95f, PI, () => "Pencereden bak", null, () => Soz(2.5f, -3.6f, G.Sec(Gok.gece > .5f ? GECE : GUNDUZ), 2.1f)); N("takvim", 1.02f, -2.6f, .72f, PI, () => "Takvime bak", null, Takvim); N("soba", .1f, -2.4f, .72f, PI, () => "Sobaya bak", null, () => Soz(.1f, -3.1f, Sirayla(SOBA, ref sobaS), 1.6f));
            var k = Kisiler.Al("selami"); k.konus = Selami; k.etiket = () => "Selami'nin eşyalarına bak"; Olay.Dinle("oyunBasladi", Yukle); Olay.Dinle("saatBasi", () => { if (G.icerde && sv[7] >= 2 && kok != null) { gugT = 1.7f; Ses.Cal("duduk", .35f); Soz(-.42f, -3.7f, "Guguk! Saat " + G.SaatYaz(G.k.saat), 2.2f, 1.7f); } });
            RenderPipelineManager.beginCameraRendering += IcIsik; Telefon.meseleler.Add(Mesele);
            for (int i = 0; i < 8; i++) { int q = i; Test.Deger(YER[i].id, () => sv[q]); } Test.Deger("evdolu", () => Dolu); Test.Deger("evyeni", () => G.k.ev.yeni.Count); Test.Deger("saray", () => G.k.ev.saray ? 1 : 0); Test.Deger("tvacik", () => tvAcik ? 1 : 0);
            Test.Ekle("ev", a => { switch (a[1]) { case "kapi": Oyuncu.Isinla(KX, EV_Z + 1.6f, PI); break; case "git": { var y = icYer[a[2]]; Oyuncu.Isinla(OX + y.x, OZ + y.z, y.a); } break; case "yer": Oyuncu.Isinla(OX + Test.F(a[2]), OZ + Test.F(a[3]), Test.F(a[4])); break; case "kumes": Oyuncu.Isinla(Dunya.kumes.x, Dunya.kumes.z + 1.7f, PI); break; case "al": Al(Sira(a[2])); break;
                case "hepsi": for (int i = 0; i < 8; i++) while (sv[i] < Mathf.Min(int.Parse(a[2]), YER[i].l.Length) && Al(i)) { } if (a.Length > 3) G.k.ev.yeni.Clear(); break; } });
        }
        static void Yukle()
        {
            for (int i = 0; i < 8; i++) sv[i] = 0; foreach (var id in G.k.ev.esya) { int i = Sira(id); if (i >= 0) sv[i] = Mathf.Clamp(id[id.Length - 1] - '0', 0, YER[i].l.Length); }
            gecis = oturuyor = tvAcik = false; pazGun = 0; ind = 0; EngelKur(); if (kok == null) return; for (int i = 0; i < 8; i++) Koy(i); kok.gameObject.SetActive(false);
        }
        static string Sirayla(string[] l, ref int n) => l[n++ % l.Length]; static int aynaS, garS, sobaS;
        static void Soz(float x, float z, string s, float h = 1.9f, float sn = 3.6f) { var p = W(x, h - 1.9f, z); Konusma.Balon(() => p, s, sn); }

        // ---- Giriş, çıkış, yerleşme
        static IEnumerator Gir()
        {
            if (gecis) yield break; if (Zabita.Yildiz >= 1) { Arayuz.KisaMesaj("Önce zabıtayı atlat. Eve götürürsen çay ikram etmek gerekir."); yield break; }
            var e = G.k.ev; gecis = true; G.kilit = true; Ses.Cal("kapi"); bool ilk = e.giris++ == 0, yeni = e.yeni.Count > 0; yield return Arayuz.Perde(Ad, ilk ? "Tek göz oda. Kirası yok, akan yeri var." : yeni ? "Hamal Rıfkı uğramış, anahtarı paspasın altına koymuş." : null, ilk || yeni ? 1.1f : .15f, Iceri); yield return Yerlestir(); G.kilit = false; gecis = false;
        }
        static void Iceri()
        {
            if (kok == null) Kabuk(); G.k.ox = KX; G.k.oz = EV_Z + 1.6f; G.k.oyon = 0; G.icerde = true; kol = 1; kok.gameObject.SetActive(true); foreach (var id in G.k.ev.yeni) { int i = Sira(id); if (i >= 0) es[i].gameObject.SetActive(false); }
            Manzara(); Oyuncu.Isinla(OX, OZ + 2.75f, PI); Kamera.egim = .3f; G.Kaydet();
        }
        static IEnumerator Cik()
        {
            if (gecis) yield break; gecis = true; G.kilit = true; Ses.Cal("kapi"); yield return Arayuz.Perde(YerAdi(KX, EV_Z + 4), "Saat " + G.SaatYaz(G.k.saat), .15f, () => { G.icerde = false; TvKapat(); kok.gameObject.SetActive(false); Oyuncu.Isinla(KX, EV_Z + 1.6f, 0); Kamera.egim = .2f; G.Kaydet(); }); G.kilit = false; gecis = false;
        }
        static IEnumerator Yerlestir()
        {
            var l = G.k.ev.yeni; if (l.Count == 0) yield break; var s = new List<int>(); foreach (var id in l) { int i = Sira(id); if (i >= 0 && !s.Contains(i)) s.Add(i); } l.Clear(); foreach (int i in s) es[i].gameObject.SetActive(false);
            foreach (int i in s)
            {
                if (es[i] == null) yield break; var t = es[i].transform; var o = YER[i].yer; float h = i >= 6 ? .4f : 1.2f; es[i].gameObject.SetActive(true); for (float q = 0; q < .26f; q += Time.deltaTime) { float a = q / .26f; t.localPosition = o + Vector3.up * (h * (1 - a * a)); yield return null; if (t == null) yield break; }
                t.localPosition = o; Ses.Cal("dustu", .5f); Kamera.sars = .22f; Kopru.Titret(18); var m = i == 6 ? V(-4.2f, .1f, 3.1f) : i == 7 ? V(-1.45f, 1.3f, -3.6f) : o + V(0, .06f, 0); for (int n = 0; n < 9; n++) { float a = n * TAU / 9; Oyun.parca.Ekle(W(m.x + Mathf.Sin(a) * .5f, m.y, m.z + Mathf.Cos(a) * .5f), V(Mathf.Sin(a) * 1.1f, .45f, Mathf.Cos(a) * 1.1f), .7f, .08f, .3f, new Color32(214, 196, 164, 255), .5f); }
                for (float q = 0; q < .24f; q += Time.deltaTime) { float a = q / .24f, b = Mathf.Sin(a * PI * 2) * (1 - a) * .1f; t.localScale = V(1 + b * .5f, 1 - b, 1 + b * .5f); yield return null; if (t == null) yield break; } t.localScale = Vector3.one;
            }
            int son = s[s.Count - 1]; var y = son == 6 ? V(-3.8f, 0, 3) : son == 7 ? V(-1.45f, 0, -3.4f) : YER[son].yer; Soz(y.x, y.z, G.Sec(NOT), 1.9f, 4); G.Kaydet();
        }
        public static void Adim(float dt)
        {
            if (!G.icerde || kok == null) return; if (Mathf.Abs(G.k.saat - camSaat) > .35f) Manzara();
            damla -= dt; if (damla <= 0) { damla = 2.4f; damlaS = .72f; Oyun.parca.Ekle(W(3.3f, H - .06f, 1.9f), Vector3.zero, .74f, .022f, .022f, new Color32(150, 190, 205, 255), .9f, 9.4f); } if (damlaS > 0 && (damlaS -= dt) <= 0) { Ses.Cal("su", .1f, W(3.3f, 0, 1.9f)); Oyun.parca.Ekle(W(3.3f, .33f, 1.9f), Vector3.zero, .5f, .02f, .13f, new Color32(200, 224, 232, 255), .6f, 0, 1); }
            if (tvAcik) { tvT -= dt; if (tvT <= 0) { tvT = 4.4f; var l = sv[4] == 0 ? HAYAL : TVP; Soz(-4.3f, .5f, l[tvNo++ % l.Length], sv[4] == 2 ? 1.6f : 1.45f, 4.1f); } ekT -= dt; if (ekT <= 0 && sv[4] > 0) { ekT = G.Ras(.25f, 1.1f); ekran.GetComponent<MeshFilter>().sharedMesh = ekAg[UnityEngine.Random.Range(0, 4)]; } }
            if (sv[7] >= 2) { float s = G.k.saat; akrep.localRotation = Quaternion.Euler(0, 0, s % 12 * 30); yelkovan.localRotation = Quaternion.Euler(0, 0, s % 1 * 360); gugT = Mathf.Max(0, gugT - dt); guguk.localPosition = V(-.42f, 2.13f, -3.72f + (gugT > 0 ? .15f + Mathf.Sin(gugT * 14) * .03f : 0)); }
        }

        // ---- Evde yapılanlar
        static IEnumerator Yat()
        {
            if (gecis) yield break; gecis = true; int u = G.k.yasam.uyku; G.kilit = true; TvKapat(); Yasam.YatakYeri(W(-3.62f, YUST[sv[0]], -3.05f), PI / 2); Kamera.Sahne(W(-1.5f, 2.05f, Arayuz.dikey ? .4f : -1), W(-3.6f, .5f, -3), 54); yield return Yasam.Uyu(true); G.kilit = false; Kamera.SahneBit(); gecis = false;
            if (G.k.yasam.uyku == u) yield break; if (DIN[sv[0]] > 0) Yasam.Ye(0, 0, DIN[sv[0]]); Oyuncu.Isinla(OX - 3.3f, OZ - 1.95f, 0); G.Kaydet();
        }
        static IEnumerator Otur()
        {
            if (gecis) yield break; gecis = oturuyor = true; G.kilit = true; float a = -PI / 2; Oyuncu.x = OX - (sv[1] == 0 ? 1.08f : 1.2f); Oyuncu.z = OZ + .5f; Oyuncu.vx = Oyuncu.vz = 0; Oyuncu.yon = a; Oyuncu.hedefYon = a; Oyuncu.ozelAyar = new PozAyar { y = OTUR[sv[1]] }; Oyuncu.ozel = Poz.Otur; Kamera.Sahne(W(-3.7f, 1.75f, Arayuz.dikey ? 3 : 2.5f), W(-1.3f, .85f, .5f), 52);
            if (!tvAcik) TvBas(); bool ilk = G.k.ev.mola != G.k.gun; if (ilk) { G.k.ev.mola = G.k.gun; Yasam.Ye(0, 0, MOLA[sv[1]]); Arayuz.KisaMesaj("Mola verdin: uyku +" + MOLA[sv[1]], 1); } else Arayuz.KisaMesaj(G.Sec("Oturmak bedava, dinlenmek günde bir kere.", "Koltuk seni özlemiş ama yorgunluğun kalmamış."));
            for (float t = 0; t < (G.test ? .3f : 6) && !(t > .4f && (Girdi.Bas(Tus.Etk) || Girdi.Bas(Tus.Geri) || Girdi.Bas(Tus.Onay))); t += Time.deltaTime) yield return null;
            Oyuncu.ozel = null; Oyuncu.hedefYon = null; oturuyor = false; Kamera.SahneBit(); Oyuncu.Isinla(OX - 1.95f, OZ + .5f, a); G.kilit = false; gecis = false;
        }
        static void TvBas() { Ses.Cal(sv[4] == 0 ? "tik" : "basla", .5f); if (tvAcik) { TvKapat(); return; } tvAcik = true; tvT = .3f; ekT = 0; ekran.gameObject.SetActive(sv[4] > 0); }
        static void TvKapat() { tvAcik = false; if (ekran != null) ekran.gameObject.SetActive(false); }
        static void Atistir()
        {
            var e = G.k.ev; int s = sv[5]; if (e.dolap == G.k.gun) { Soz(4.2f, -3.2f, s == 0 ? "Soğan yerinde. Göz göze geldiniz." : G.Sec("Bugünlük bu kadar. Dolap da insan.", "Işık yandı. İçeride yine aynı şeyler var.", "Açıp bakmak bedava, bakınca doymak yok."), 1.95f); return; }
            e.dolap = G.k.gun; Yasam.Ye(DOY[s] + sv[2] * 8, SU[s], 0); Ses.Cal("ye"); Arayuz.KisaMesaj("Tokluk +" + (DOY[s] + sv[2] * 8), 1); Soz(4.2f, -3.2f, s == 0 ? "Soğan ekmek. Şef kendini aşmış." : G.Sec("Dünden kalan dolma. Bugün daha iyi.", "Annenin kavanozu. Etiketinde 'bitirme' yazıyor.", "Peynir, zeytin, biraz da gurur."), 1.95f);
        }
        static void Takvim() { int g = Borc.KalanGun; Soz(1.02f, -3.6f, (Borc.Bitti ? "Taksit günü yok. Takvim de rahatlamış. " : g > 1 ? "Taksite " + g + " gün var. " : g == 1 ? "Taksit yarın. Yaprak titriyor. " : g == 0 ? "Taksit bugün, saat 20.00. " : "Taksit geçmiş. Takvim yüzüne bakmıyor. ") + "Günün sözü: " + SOZ[G.k.gun % SOZ.Length], 2, 5); }

        // ---- Spotçu Selami
        static int pazGun, laf, hamal, alinan; static float ind; static List<Satir> satirlar;
        static IEnumerator Selami()
        {
            var k = Kisiler.Al("selami"); string soz = G.Sec("Buyur, bakmak bedava. Dokunmak pazarlık sayılır.", "Tam zamanında geldin. Eşyalar da seni soruyordu.", "Evin nasıl? Hâlâ eko yapıyor mu?");
            if (!G.Isaret("selami")) { G.IsaretKoy("selami"); yield return Konusma.Konus(k, "Hoş geldin! Burada her eşya tek sahibinden. Sahipleri de hep ağlayarak verdi."); soz = "Senin evi duydum, duvarlar birbirine küsmüş. Gel, barıştıralım."; }
            while (true)
            {
                bool p = pazGun == G.k.gun; yield return Konusma.Konus(k, soz, "Eşyalara bak", new Secenek("Pazarlık et", p ? "yarın yine" : null, p), "İki laf edelim", "Kolay gelsin"); int c = Konusma.secim;
                if (c == 0) { alinan = 0; yield return Magaza(); soz = alinan > 0 ? HAMAL[hamal++ % HAMAL.Length] : G.Sec("Düşün, taşın. Taşınmak da bende.", "Almadın ama güzel baktın. O da bir şey."); }
                else if (c == 1) { pazGun = G.k.gun; float r = UnityEngine.Random.value; ind = r < .3f ? .15f : r < .85f ? .1f : 0; soz = ind > .12f ? "Gözlerin rahmetli amcama benziyor. Amcam yok ama yüzde on beş, bugünlük." : ind > 0 ? "Yüzde otuz mu? Kalp dayanır, kasa dayanmaz. Hadi yüzde on, bugünlük." : "Sen pazarlık değil hakaret ettin, ama nazikçe. Bugün fiyat fiyattır."; Ses.Cal(ind > 0 ? "iyi" : "kotu"); }
                else if (c == 2) soz = LAF[laf++ % LAF.Length]; else yield break;
            }
        }
        static IEnumerator Magaza()
        {
            var p = Arayuz.ListePenceresi("Spotçu Selami", _ => satirlar = Satirlar(), ind > 0 ? "Bugün sana yüzde " + Mathf.RoundToInt(ind * 100) + " indirim. Duyan duymasın." : "Taşıma bedava, hamalın lafı ücretli.");
            while (p.acik) { if (Konusma.testSecim.Count > 0) { int q = Konusma.testSecim.Dequeue(); if (q >= 8) p.Kapat(); else if (satirlar[q].fn != null && !satirlar[q].kapali) satirlar[q].fn(); else Debug.Log("[ev] kapalı: " + satirlar[q].ad); } yield return null; }
        }
        static List<Satir> Satirlar()
        {
            var l = new List<Satir>(); for (int i = 0; i < 8; i++) { int q = i; var e = Sirada(i); if (e == null) { l.Add(new Satir { ikon = YER[i].ikon, ad = YER[i].ad, alt = "En iyisi sende. Dükkânda bile yok.", f = "Tamam", fRenk = Arayuz.YES }); continue; } int f = Fiyat(e); bool yok = G.k.para < f; l.Add(new Satir { ikon = YER[i].ikon, ad = e.ad, alt = e.masal + " " + e.etki + ".", f = G.Tl(f), fRenk = yok ? Arayuz.KIR : Arayuz.MUR, dugme = "Al", kapali = yok, fn = () => Al(q) }); } return l;
        }
        static bool Al(int i)
        {
            var n = Sirada(i); if (n == null) return false; int f = Fiyat(n); if (G.k.para < f) return false; var e = G.k.ev; G.Para(-f, n.ad); sv[i]++; string id = YER[i].id + sv[i]; e.esya.RemoveAll(q => Sira(q) == i); e.esya.Add(id); e.yeni.Add(id); alinan++; EngelKur(); if (kok != null) Koy(i); G.Itibar(2 + n.tl / 75, n.ad);
            if (!e.saray && Dolu == 8) { e.saray = true; G.Itibar(40, "Ev döşendi"); G.Bildir("Artık Kavaklıdere Sarayı", "Evin sekiz köşesi de dolu. Mahalleli gezi düzenliyor, girişte galoş var.", Ikon.ev); Olay.Yay("evDosendi"); } if (G.icerde && !gecis) Oyun.Baslat(Yerlestir()); G.Kaydet(); return true;
        }
        static Satir Mesele()
        {
            Esya u = null; for (int i = 0; i < 8; i++) { var e = Sirada(i); if (e != null && (u == null || (sv[i] == 0 && e.tl < u.tl))) u = e; }
            return new Satir { ikon = Ikon.ev, ad = "Ev: " + Ad, alt = Dolu + "/8 köşe döşendi. " + (u == null ? "Eksiği yok, fazlası var." : "Selami'de sıradaki: " + u.ad + ", " + G.Tl(Fiyat(u)) + "."), dugme = "Yol tarifi", fn = () => { Telefon.Kapat(); Rehber.Git(u == null ? "ev" : "selami"); } };
        }

        // ---- Sözler
        static readonly string[] HAMAL = { "Hamal Rıfkı yola çıktı. Yokuşu görünce \"burada da güzel duruyor\" dedi, ikna ettik.", "Rıfkı yokuşta üç mola verir. Dördüncüde emekliliğini ister, o yüzden üç.", "Eşya evde sayılır. Rıfkı önden gitti, dizi arkadan geliyor.", "Rıfkı sırtladı. Yolda biri \"kaça\" derse satabilir, acele et.", "Kapın kapalıymış, pencereden selam verip bırakmış. Kibar hamaldır." },
            NOT = { "Rıfkı'nın notu: \"Bu yokuşa teleferik lazım.\"", "Rıfkı'nın notu: \"Çayını içtim, hakkını helal et.\"", "Rıfkı'nın notu: \"Düzgün koydum. Eğri duran ev.\"", "Rıfkı'nın notu: \"Kapıdan geçmedi, ikna ettim.\"" },
            LAF = { "Dükkânda bir tek ben sıfırım. O da motoru değişik.", "Bir adam sattığı koltuğu özlemiş. Oturttum, saatlik yazdım.", "Antika ile eski arasındaki fark, satan adamın kaşıdır.", "Şu saat günde iki kere doğru. Sende o bile yok, alınma.", "Kadir'e kasa sattım. İçinden kendi faturası çıktı, ona da faiz yazmış.", "Ekrem egzoz getirdi, vazo diye sattım. Karanfili koyunca bağırıyor.", "İkinci el diyorlar, ayıp. Benimkiler tecrübeli.", "Geçen hafta kendi masamı sattım. Hesabı dizimde tutuyorum.", "Yeni eşya insanı tanımaz. Eskisi üzmez, alışmış.", "Bu sandalye bir düğünü anlatıyor, sus da dinle... Neyse, utandı." },
            AYNA = { "Aynadaki sana bakıyor. İlk o kaçırdı gözünü.", "Çatlak aynada değil diyorsun. Ayna aksini savunuyor.", "Saçın iyi, kaşın iyi, borcun belli olmuyor.", "Bıyık bıraksan mı? Ayna çekimser.", "Prova: \"Abi ben hallederim.\" Ayna inandı.", "Şu ışıkta efsane, şu ışıkta kiracı." },
            GARDIROP = { "İçeride bir gömlek, üç askı, bir umut.", "Güve bile \"burada yiyecek yok\" yazıp gitmiş.", "Takım elbisen duruyor. Düğün bekliyor, sen de.", "Kapağı yine elinde kaldı. Taktın, kimse görmedi.", "Kışlıklar, yazlıklar, hiç giyilmeyecekler." },
            SOBA = { "Çaydanlık hep üstünde. Bu evin kaloriferi de çaycısı da bu.", "Köz var. İçine patates atsan şölen.", "Soba çıtırdadı. Katılıyor.", "Borusu yamuk ama duruşu dik." },
            GUNDUZ = { "Deniz görünüyor. Ev alırken bunu yazmamışlardı, çünkü almadın.", "Karşı teyze de sana bakıyor. El salladın, perdeyi çekti.", "Martı pervaza kondu, kira sordu.", "Çarşı buradan maket gibi. Borcun da küçük görünüyor." }, GECE = { "Mahallenin ışıkları yanmış. Birinde televizyon, birinde kavga, birinde ikisi.", "Yıldızlar bedava. Kadir duymasın.", "Uzaktan bir motor sesi. Seninki değil, seninki öksürür." },
            SOZ = { "Erken kalkan yol alır, geç kalkan motor alır.", "Damlaya damlaya kova dolar.", "Komşu komşunun matkabına muhtaçtır.", "Bugünün işini yarına, yarının borcunu Kadir'e.", "Az laf çok çay.", "Sabrın sonu taksittir." },
            HAYAL = { "Kanal Hayal: bu akşam çok güzel bir film var. Sen çekiyorsun.", "Karton ekran net. Çünkü hep aynı görüntü.", "Hava durumu: içeride parçalı akıntılı.", "Reklam yok. Bu televizyonun en iyi yanı bu." },
            TVP = { "Damat Evde Kaldı, 412. bölüm: damat hâlâ evde.", "Ana haber: Kavaklıdere'de tek tekerde bir motor görüldü. Öbür teker aranıyor.", "Hava durumu: parçalı bulutlu, bütünüyle umutlu.", "Martı belgeseli: simitle imtihan. Bu bölümde simit kaybediyor.", "Kim Bir Çay İster: büyük ödül demli.", "Yemekteyim Dönmeyeceğim: yarışmacı tencereyi de yedi.", "Spor: hava 14-2, maç 0-0.", "Alo Belediye canlı yayında. Hatta 1.204. sıradasınız.", "Kapıyı Çek, final: kahraman kapıyı çeker, kapı itilir.", "Mahalle Postası: güvercinler sabah uçunca daha çok takla atıyormuş." };

        // ---- Oda: duvar, zemin, mutfak, soba… (yalnızca içeri bakan yüzler; gölge düşürmez, eşyalar düşürür)
        static Rk Ton(Vector3 p, Rk r, int tur) { float q = 1; if (tur != 2) q *= 1 - .24f * Mathf.Exp((Mathf.Abs(p.x) - GX) * 2.6f); if (tur != 1) q *= 1 - .24f * Mathf.Exp((Mathf.Abs(p.z) - GZ) * 2.6f); if (tur != 0) q *= (1 - .2f * Mathf.Exp(-p.y * 3)) * (1 - .24f * Mathf.Exp((p.y - H) * 2.6f)); return r * q; }
        /// Köşelere doğru kararan dörtgen. tur: 0 zemin/tavan, 1 ön/arka duvar, 2 yan duvar
        static void D4(Yapi y, Vector3 a, Vector3 b, Vector3 c, Vector3 d, Rk r, int tur) { Rk A = Ton(a, r, tur), C = Ton(c, r, tur); y.Uc(a, b, c, A, Ton(b, r, tur), C); y.Uc(a, c, d, A, C, Ton(d, r, tur)); }
        static void DuvarOr(Yapi y, Vector3 a, Vector3 b, int tur, float isik)
        {
            float[] h = { 0, .12f, 1.12f, 1.17f, 2, H }; Rk[] k = { 0x6b5138, 0x8fb8a4, 0x5f8a78, 0xf2e8d2, 0xf0e6cf }; const int n = 10;
            for (int i = 0; i < n; i++) for (int j = 0; j < 5; j++) { Vector3 u = Vector3.Lerp(a, b, i / (float)n), v = Vector3.Lerp(a, b, (i + 1f) / n); D4(y, u + Vector3.up * h[j], v + Vector3.up * h[j], v + Vector3.up * h[j + 1], u + Vector3.up * h[j + 1], k[j] * isik, tur); }
        }
        static void Leke(Yapi y, Vector3 o, Vector3 u, Vector3 v, float b, Rk k) { for (int i = 0; i < 9; i++) { float a = i * TAU / 9, c = (i + 1) * TAU / 9, r = b * (.72f + .28f * Mathf.Sin(i * 2.4f)), s = b * (.72f + .28f * Mathf.Sin((i + 1) % 9 * 2.4f)); y.Uc(o, o + u * (Mathf.Cos(a) * r) + v * (Mathf.Sin(a) * r * .7f), o + u * (Mathf.Cos(c) * s) + v * (Mathf.Sin(c) * s * .7f), k); } }
        static void PencereKur(Yapi y, float x, float yon) => y.At(x, 1.74f, yon == 0 ? -GZ : GZ, yon, () =>
        {
            Rk c = 0xe9dfc8; foreach (int q in IKI) { y.Kutu(q * .71f, 0, .05f, .09f, 1.12f, .1f, c); y.Kutu(0, q * .53f, .05f, 1.5f, .09f, .1f, c); } y.Kutu(0, 0, .04f, .05f, 1, .06f, c); y.Kutu(0, .12f, .04f, 1.36f, .045f, .06f, c); y.Kutu(0, -.6f, .11f, 1.66f, .05f, .22f, 0xd8c9a8);
            y.Boru(-.98f, .72f, .1f, .98f, .72f, .1f, .014f, 0x7a4f35, 5); foreach (int q in IKI) for (int i = 0; i < 4; i++) { y.Kutu(q * (.94f - i * .085f), .07f - i * .015f, .1f + (i % 2) * .03f, .09f, 1.28f + i * .03f, .03f, i % 2 == 0 ? 0xd9694f : (Rk)0xc85a42, new Ay { alt = 0xb0492f }); y.Kutu(q * (.94f - i * .085f), .3f - i * .33f, .125f + (i % 2) * .03f, .04f, .04f, .01f, 0xf6e6b8, new Ay { don = V(0, 0, .78f) }); }
        });
        static void Kabuk()
        {
            kok = new GameObject("EvIci").transform; kok.SetParent(Cizim.kok, false); kok.position = W(0, 0, 0); var y = new Yapi(); var r = new Zar(77);
            for (int i = 0; i < 19; i++) for (float x0 = -GX; x0 < GX - .01f;) { float z0 = -GZ + i * .4f, x1 = x0 + 1.4f + r.F() * 2.2f; if (GX - x1 < .6f) x1 = GX; D4(y, V(x0 + .006f, 0, z0 + .39f), V(x1, 0, z0 + .39f), V(x1, 0, z0), V(x0 + .006f, 0, z0), (Rk)0xb0844f * (.84f + r.F() * .26f), 0); y.Dort(V(x0, -.002f, z0 + .4f), V(x1, -.002f, z0 + .4f), V(x1, -.002f, z0 + .38f), V(x0, -.002f, z0 + .38f), 0x54391f); x0 = x1; }
            for (int i = 0; i < 8; i++) for (int j = 0; j < 6; j++) { float a = -GX + i * GX / 4, b = -GZ + j * GZ / 3, c = a + GX / 4, d = b + GZ / 3; D4(y, V(a, H, b), V(c, H, b), V(c, H, d), V(a, H, d), 0xeadfc6, 0); }
            DuvarOr(y, V(-GX, 0, -GZ), V(GX, 0, -GZ), 1, 1); DuvarOr(y, V(GX, 0, GZ), V(-GX, 0, GZ), 1, .92f); DuvarOr(y, V(-GX, 0, GZ), V(-GX, 0, -GZ), 2, .97f); DuvarOr(y, V(GX, 0, -GZ), V(GX, 0, GZ), 2, .94f); foreach (float x in new[] { -3.6f, -1.2f, 1.2f, 3.6f }) y.Kutu(x, H - .07f, 0, .16f, .14f, GZ * 2, 0x8a6440, new Ay { alt = 0x6b4a2e });
            // lekeler, çatlaklar, akan yer ve kovası
            Vector3 sag = Vector3.right, ust = Vector3.up, on = Vector3.forward; Leke(y, V(-3.9f, 2.42f, -GZ + .006f), sag, ust, .5f, 0xe0cda4); Leke(y, V(-3.8f, 2.46f, -GZ + .009f), sag, ust, .3f, 0xd2ba8a); Leke(y, V(-GX + .006f, 1.9f, 2.3f), -on, ust, .42f, 0xe2d0a8); Leke(y, V(GX - .006f, 2.3f, -1.7f), on, ust, .46f, 0xddc99e); Leke(y, V(3.3f, H - .006f, 1.9f), sag, on, .62f, 0xd8c294); Leke(y, V(3.3f, H - .01f, 1.9f), sag, on, .34f, 0xbfa36c);
            y.Boru(.62f, 2.88f, -GZ + .01f, .8f, 2.35f, -GZ + .01f, .007f, 0xa89a80, 3); y.Boru(.8f, 2.35f, -GZ + .01f, .7f, 1.95f, -GZ + .01f, .005f, 0xa89a80, 3); y.parlak = .4f; y.Silindir(3.3f, .15f, 1.9f, .11f, .15f, .3f, 10, 0x4f86a8, new Ay { ust = 0x9fc6d4, alt = 0x35607c }); y.parlak = 0;
            // kapı, paspas, askı, ayakkabılar
            y.Kutu(0, 1.06f, GZ - .02f, 1.14f, 2.14f, .06f, 0xe6d9bd); for (int i = -2; i <= 2; i++) y.Kutu(i * .19f, 1.03f, GZ - .06f, .18f, 2, .05f, i % 2 == 0 ? 0x86593a : (Rk)0x7a4f33); foreach (float h in new[] { .4f, 1.6f }) y.Kutu(0, h, GZ - .095f, .92f, .12f, .03f, 0x6b4329); y.parlak = .6f; y.Kure(-.38f, 1.02f, GZ - .12f, .04f, .04f, .04f, 0xd9b23c, new Ay { s = 7, t = 5 }); y.parlak = 0; y.Kutu(0, .012f, 3.1f, .95f, .02f, .5f, 0x9a6a3e); for (int i = 0; i < 4; i++) y.Kutu(-.33f + i * .22f, .024f, 3.1f, .05f, .004f, .4f, 0x6b4421);
            y.Kutu(1.35f, 1.72f, GZ - .03f, 1, .1f, .05f, 0x7a4f33); for (int i = 0; i < 4; i++) y.Boru(1 + i * .24f, 1.7f, GZ - .05f, 1 + i * .24f, 1.72f, GZ - .14f, .012f, 0xd9b23c, 4); y.Kutu(1.24f, 1.3f, GZ - .13f, .46f, .78f, .13f, 0x8e2f2b, new Ay { tx = .62f, alt = 0x6e2220 }); y.Kutu(1.72f, 1.62f, GZ - .13f, .24f, .14f, .2f, 0x5a5148, new Ay { tx = .8f });
            foreach (float x in new[] { -.86f, -.7f }) y.Kutu(x, .05f, 3.55f, .11f, .1f, .28f, 0x3a2c22, new Ay { tz = .75f, oz = .03f }); foreach (float x in new[] { -1.12f, -1 }) y.Kutu(x, .025f, 3.5f, .1f, .04f, .26f, 0x3f7fae);
            PencereKur(y, 2.5f, 0); PencereKur(y, -2.75f, PI); PencereKur(y, 3.1f, PI);
            // soba
            y.Kutu(.1f, .012f, -3.2f, .86f, .02f, .8f, 0x9aa3a8); foreach (int q in IKI) foreach (int w in IKI) y.Boru(.1f + q * .17f, 0, -3.2f + w * .17f, .1f + q * .15f, .2f, -3.2f + w * .15f, .022f, 0x26262a, 5); y.parlak = .25f; y.Silindir(.1f, .5f, -3.2f, .25f, .27f, .62f, 12, 0x43434b, new Ay { alt = 0x2b2b30 }); y.Silindir(.1f, .83f, -3.2f, .31f, .31f, .045f, 12, 0x34343a); y.Boru(.1f, .85f, -3.32f, .1f, 2.42f, -3.32f, .06f, 0x55555e, 8); y.Boru(.1f, 2.4f, -3.32f, .1f, 2.4f, -GZ, .06f, 0x55555e, 8); y.Silindir(.1f, 2.4f, -GZ + .02f, .11f, .11f, .03f, 10, 0x6d6d76, new Ay { don = V(PI / 2, 0, 0) });
            y.parlak = 0; y.Kutu(.1f, .5f, -2.94f, .24f, .2f, .05f, 0x232327); y.Isik(.75f, 0); for (int i = 0; i < 3; i++) y.Kutu(.03f + i * .07f, .5f, -2.91f, .035f, .13f, .012f, 0xff8a34); y.Isik(0, 0); y.parlak = .7f; y.Silindir(.02f, .93f, -3.14f, .11f, .09f, .15f, 10, 0xc9d0d4); y.Silindir(.02f, 1.06f, -3.14f, .075f, .06f, .1f, 9, 0xdbe1e4); y.Kure(.02f, 1.13f, -3.14f, .02f, .02f, .02f, 0x26262a); y.Boru(-.08f, .92f, -3.1f, -.17f, 1.01f, -3.06f, .016f, 0xc9d0d4, 5); y.Boru(.12f, 1, -3.14f, .2f, .94f, -3.14f, .012f, 0x26262a, 4); y.parlak = 0;
            y.Silindir(.72f, .14f, -3.5f, .11f, .15f, .28f, 9, 0x6d7278); for (int i = 0; i < 5; i++) y.Kure(.72f + Mathf.Sin(i * 2.4f) * .07f, .28f, -3.5f + Mathf.Cos(i * 2.4f) * .07f, .05f, .04f, .05f, 0x1e1e22, new Ay { s = 5, t = 3 }); for (int i = 0; i < 5; i++) y.Boru(-.62f + (i % 3) * .11f + (i / 3) * .055f, .06f + (i / 3) * .1f, -3.72f, -.62f + (i % 3) * .11f + (i / 3) * .055f, .06f + (i / 3) * .1f, -3.3f, .05f, i % 2 == 0 ? 0x8a6440 : (Rk)0x7a5535, 7);
            // takvim
            y.Kutu(1.02f, 1.66f, -GZ + .012f, .36f, .5f, .015f, 0xf9f4e8); y.Kutu(1.02f, 1.84f, -GZ + .022f, .36f, .14f, .01f, 0xc42a2a); for (int i = 0; i < 5; i++) for (int j = 0; j < 4; j++) y.Kutu(1.16f - i * .07f, 1.72f - j * .075f, -GZ + .022f, .04f, .035f, .006f, i == 4 ? 0xc42a2a : (Rk)0x8b8072); y.Kutu(1.02f, 1.94f, -GZ + .02f, .02f, .02f, .03f, 0x555555);
            // mutfak: tezgâh, eviye, ocak, tüp, raf
            y.Kutu(2.55f, .42f, -3.5f, 2.24f, .84f, .56f, 0xcdb58c, new Ay { alt = 0x9c8258 }); for (int i = 0; i < 15; i++) y.Kutu(1.5f + i * .15f, .42f, -3.2f + (i % 2) * .02f, .15f, .74f, .02f, i % 2 == 0 ? 0x6f9fb0 : (Rk)0x5f8fa2, new Ay { alt = 0x4d7888 }); y.parlak = .25f; y.Kutu(2.55f, .87f, -3.46f, 2.34f, .06f, .68f, 0xdcd6c8); y.parlak = .6f; y.Kutu(2.95f, .895f, -3.44f, .58f, .02f, .44f, 0xaab4ba); y.Kutu(2.95f, .9f, -3.44f, .48f, .02f, .34f, 0x6c777e); y.Boru(2.95f, .9f, -3.72f, 2.95f, 1.14f, -3.72f, .018f, 0xc9d0d4, 6); y.Boru(2.95f, 1.14f, -3.72f, 2.95f, 1.1f, -3.54f, .016f, 0xc9d0d4, 6); y.parlak = 0;
            y.Kutu(1.95f, .935f, -3.46f, .56f, .07f, .42f, 0x2f3036); foreach (int q in IKI) y.Silindir(1.95f + q * .14f, .975f, -3.46f, .09f, .09f, .015f, 9, 0x55575e); y.parlak = .4f; y.Silindir(2.09f, 1.05f, -3.46f, .11f, .12f, .13f, 11, 0xc0392b, new Ay { ust = 0x8e2a20 }); y.Silindir(1.2f, .3f, -3.45f, .16f, .16f, .5f, 11, 0x3f7fae, new Ay { alt = 0x2c5f86 }); y.Silindir(1.2f, .6f, -3.45f, .1f, .06f, .12f, 9, 0x3f7fae); y.parlak = 0; for (int i = 0; i < 3; i++) { y.Silindir(3.36f + i * .1f, .95f, -3.62f, .032f, .036f, .1f, 8, i == 1 ? 0xc8702c : (Rk)0xdfeaec); }
            // gardırop, bavul, ayna
            y.At(4.48f, 0, .6f, -PI / 2, () => { y.Kutu(0, 1.02f, 0, 1.4f, 1.96f, .6f, 0x8f623c, new Ay { alt = 0x6e4727 }); y.Kutu(0, 2.03f, .02f, 1.5f, .08f, .68f, 0x7a4f2f); y.Kutu(0, .05f, 0, 1.42f, .1f, .62f, 0x5a3a22); foreach (int q in IKI) { y.At(q * .35f, 1.05f, .31f, V(0, 0, q > 0 ? .022f : 0), () => { y.Kutu(0, 0, 0, .64f, 1.76f, .03f, 0xa3734a, new Ay { alt = 0x855932 }); y.Kutu(0, .42f, .02f, .46f, .7f, .012f, 0x8f623c); y.Kutu(0, -.45f, .02f, .46f, .7f, .012f, 0x8f623c); y.Kure(-q * .27f, 0, .04f, .025f, .025f, .025f, 0xd9b23c, new Ay { s = 6, t = 4 }); }); } y.Kutu(-.2f, 2.2f, -.02f, .7f, .26f, .42f, 0x7a2f2f, new Ay { alt = 0x5a2020 }); y.Kutu(-.2f, 2.2f, .2f, .12f, .05f, .02f, 0xd9b23c); foreach (int q in IKI) y.Kutu(-.2f + q * .22f, 2.2f, -.02f, .05f, .268f, .43f, 0x4a2a20); });
            y.At(GX - .03f, 1.5f, 2.45f, -PI / 2, () => { y.Kutu(0, 0, 0, .66f, 1.16f, .05f, 0xb98a3a, new Ay { alt = 0x8f6626 }); y.parlak = .9f; y.Kutu(0, 0, .02f, .54f, 1.04f, .03f, 0xa9c4cc, new Ay { alt = 0x8aa8b2 }); y.parlak = 0; y.Boru(-.27f, .3f, .037f, .02f, .12f, .037f, .004f, 0xf4fafb, 3); y.Boru(.02f, .12f, .037f, .1f, -.12f, .037f, .004f, 0xf4fafb, 3); y.Boru(.02f, .12f, .037f, .2f, .22f, .037f, .003f, 0xf4fafb, 3); });
            Cizim.Koy("Oda", y.Ag("Oda"), Cizim.yuzey, false, true, kok); ekran = Cizim.Koy("Ekran", null, Cizim.yuzey, false, false, kok); cam = Cizim.Koy("Manzara", null, Cizim.yuzey, false, false, kok);
            Transform El(string ad, Action<Yapi> f, Vector3 p) { var q = new Yapi(); f(q); var t = Cizim.Koy(ad, q.Ag(ad), Cizim.yuzey, false, false, kok).transform; t.localPosition = p; return t; }
            akrep = El("Akrep", q => q.Kutu(0, .03f, 0, .016f, .07f, .006f, 0x1e1712), V(-.42f, 1.93f, -3.628f)); yelkovan = El("Yelkovan", q => q.Kutu(0, .045f, 0, .01f, .1f, .006f, 0x1e1712), V(-.42f, 1.93f, -3.62f)); guguk = El("Guguk", q => { q.Kure(0, 0, 0, .035f, .035f, .05f, 0xf0c93a, new Ay { s = 7, t = 5 }); q.Kutu(0, 0, .055f, .014f, .014f, .03f, 0xd8501a); }, V(-.42f, 2.13f, -3.72f)); for (int i = 0; i < 8; i++) Koy(i);
        }
        // Pencerelerin dışı: gök, deniz, damlar. Saatle yeniden boyanır.
        static readonly (float s, Rk tepe, Rk ufuk, Rk deniz)[] GOK = { (0, (Rk)0x0d1838, (Rk)0x27335e, (Rk)0x12304a), (5, (Rk)0x0d1838, (Rk)0x27335e, (Rk)0x12304a), (6.5f, (Rk)0x6f96cc, (Rk)0xf6c39a, (Rk)0x4a7f98), (8.5f, (Rk)0x5fa8e0, (Rk)0xd9edf0, (Rk)0x2f8fa6), (16.5f, (Rk)0x64a6da, (Rk)0xeedfc0, (Rk)0x2f87a0), (18.8f, (Rk)0x5a6cb0, (Rk)0xf79a5c, (Rk)0x6a6f98), (20.5f, (Rk)0x26315f, (Rk)0x9a5a7a, (Rk)0x2a3a62), (22, (Rk)0x0d1838, (Rk)0x27335e, (Rk)0x12304a), (24, (Rk)0x0d1838, (Rk)0x27335e, (Rk)0x12304a) };
        static void Manzara()
        {
            float s = camSaat = G.k.saat; int i = 0; while (i < GOK.Length - 2 && s >= GOK[i + 1].s) i++; var a = GOK[i]; var b = GOK[i + 1]; float t = Mathf.Clamp01((s - a.s) / (b.s - a.s)), g = s < 5.5f || s > 20 ? 1 : 0; Rk tepe = Rk.Karis(a.tepe, b.tepe, t), ufuk = Rk.Karis(a.ufuk, b.ufuk, t), dn = Rk.Karis(a.deniz, b.deniz, t); var y = new Yapi(); y.Isik(.24f, 0);
            void Ciz(float x, float yon, int n) => y.At(x, 1.74f, yon == 0 ? -GZ : GZ, yon, () =>
            {
                void S(float h0, float h1, Rk p, Rk q, float x0 = -.68f, float x1 = .68f, float z = .012f) => y.Dort(V(x0, h0, z), V(x1, h0, z), V(x1, h1, z), V(x0, h1, z), p, q); S(-.18f, .12f, ufuk, Rk.Karis(ufuk, tepe, .5f)); S(.12f, .5f, Rk.Karis(ufuk, tepe, .5f), tepe); S(-.34f, -.18f, dn, Rk.Karis(dn, ufuk, .35f)); float is_ = g > 0 ? .3f : .85f;
                for (int q = 0; q < 5; q++) { float m = -.56f + q * .28f, h = -.3f + ((q * 3 + n) % 4) * .035f; Rk w = Dv[(q + n) % 4]; S(-.5f, h, w * (is_ * .8f), w * is_, m - .13f, m + .13f, .016f); y.Uc(V(m - .16f, h, .02f), V(m + .16f, h, .02f), V(m, h + .085f, .02f), (Rk)0xb4553a * is_); if (g > 0 && (q + n) % 2 == 0) { y.Isik(1, 0); S(h - .1f, h - .05f, 0xffc35a, 0xffd98a, m - .03f, m + .03f, .021f); y.Isik(.24f, 0); } }
            });
            Ciz(2.5f, 0, 0); Ciz(-2.75f, PI, 1); Ciz(3.1f, PI, 2); var f = cam.GetComponent<MeshFilter>(); if (f.sharedMesh != null) UnityEngine.Object.Destroy(f.sharedMesh); f.sharedMesh = y.Ag("Manzara");
        }
        static readonly Rk[] Dv = { 0xe7d8bd, 0xe9cdb8, 0xc9d3c4, 0xd8dbe0 };

        // ---- Eşya modelleri (+z ön yüz). 0: yoksul hâli
        static void Koy(int i)
        {
            if (es[i] != null) { UnityEngine.Object.Destroy(es[i].GetComponent<MeshFilter>().sharedMesh); UnityEngine.Object.Destroy(es[i].gameObject); } var y = new Yapi(); int s = sv[i];
            switch (i) { case 0: Yatak(y, s); break; case 1: Koltuk(y, s); break; case 2: Masa(y, s); break; case 3: Hali(y, s); break; case 4: Tv(y, s); EkranKur(s); break; case 5: Dolap(y, s); break; case 6: Lamba(y, s); break; default: Duvar(y, s); break; }
            es[i] = Cizim.Koy(YER[i].id, y.Ag(YER[i].id), Cizim.yuzey, i != 3, true, kok); var t = es[i].transform; t.localPosition = YER[i].yer; t.localRotation = Quaternion.Euler(0, YER[i].yon * Mathf.Rad2Deg, 0); if (i == 7) foreach (var q in new[] { akrep, yelkovan, guguk }) q.gameObject.SetActive(s >= 2);
        }
        static readonly Rk[] EK = { 0x4f9fd0, 0xe0a04a, 0x6fae6a, 0xc86a8a };
        static void EkranKur(int s)
        {
            ekran.GetComponent<MeshFilter>().sharedMesh = null; for (int i = 0; i < 4; i++) if (ekAg[i] != null) { UnityEngine.Object.Destroy(ekAg[i]); ekAg[i] = null; } ekran.gameObject.SetActive(tvAcik && s > 0); if (s == 0) return; float w = s == 1 ? .25f : .64f, h = s == 1 ? .2f : .36f, x = s == 1 ? -.1f : 0, k = s == 1 ? .68f : .92f, z = s == 1 ? .272f : .04f;
            for (int i = 0; i < 4; i++) { var y = new Yapi(); y.Isik(.42f, 0); void S(float x0, float y0, float x1, float y1, Rk p, Rk q, float d) => y.Dort(V(x + x0 * w, k + y0 * h, z + d), V(x + x1 * w, k + y0 * h, z + d), V(x + x1 * w, k + y1 * h, z + d), V(x + x0 * w, k + y1 * h, z + d), p, q); S(-1, -1, 1, 1, EK[i], EK[(i + 1) % 4], 0); S(-1, -1, 1, -.45f, 0x2c4a3a, 0x4f7a4a, .002f); S(-.55f + i * .25f, -.7f, -.25f + i * .25f, .2f, 0x3a2c44, 0x5a4468, .004f); S(-.5f + i * .25f, .2f, -.3f + i * .25f, .55f, 0xe2ab86, 0xe9b894, .004f); S(.35f, -.6f, .75f, -.1f + i * .2f, 0xc8303f, 0xe8b93a, .003f); S(-1, -1, 1, -.8f, 0xf4f1ea, 0xf4f1ea, .005f); ekAg[i] = y.Ag("Ekran"); }
            ekran.GetComponent<MeshFilter>().sharedMesh = ekAg[0]; ekran.transform.localPosition = YER[4].yer; ekran.transform.localRotation = Quaternion.Euler(0, 90, 0);
        }
        const int ALTIN = 0xd9a83a;
        static void Yatak(Yapi y, int s)
        {
            float u = YUST[s]; Rk yor = s == 1 ? 0x3f6f9a : s == 2 ? 0x8e2f3a : (Rk)0x5b3a86;
            if (s == 0)
            {
                y.Kutu(0, .08f, 0, 1.15f, .16f, 1.95f, 0xd9c9a6, new Ay { alt = 0xa8946c }); for (int a = -2; a <= 2; a++) y.Kutu(a * .23f, .163f, 0, .06f, .006f, 1.95f, 0x6f87a0); Rk[] P = { 0xb7654a, 0xd9a441, 0x4f7f78, 0x8e4a5e, 0x6f87a0, 0xe0cfa4 };
                for (int a = 0; a < 4; a++) for (int b = 0; b < 5; b++) y.Kutu(-.435f + a * .29f, .195f, -.2f + b * .28f, .287f, .07f, .277f, P[(a * 3 + b * 2 + a * b) % 6], new Ay { tx = .9f, tz = .9f }); y.Kure(.02f, .24f, -.7f, .3f, .09f, .18f, 0xf3ecdc, new Ay { s = 9, t = 5, alt = 0xd8cdb4 }); return;
            }
            y.Kutu(0, u - .14f, 0, 1.14f, .2f, 1.88f, 0xece3cc, new Ay { alt = 0xc9bb98 }); y.Kutu(0, u - .05f, .3f, 1.24f, .16f, 1.32f, yor, new Ay { tx = .95f, alt = yor * .65f }); y.Kutu(0, u + .03f, -.34f, 1.18f, .03f, .24f, 0xf6efdf); foreach (int q in s == 1 ? new[] { 0 } : IKI) y.Kure(q * .29f, u + .07f, -.72f, s == 1 ? .32f : .26f, .09f, .17f, s == 3 ? 0xe8c87a : (Rk)0xf6efdf, new Ay { s = 9, t = 5, alt = 0xd8cdb4 });
            if (s == 1) { Rk d = 0x7d8d84; foreach (int q in IKI) { y.Boru(q * .59f, 0, -.97f, q * .59f, 1.06f, -.97f, .025f, d, 6); y.Boru(q * .59f, 0, .97f, q * .59f, .8f, .97f, .025f, d, 6); y.Boru(q * .59f, .3f, -.97f, q * .59f, .3f, .97f, .022f, d, 5); } for (int a = -2; a <= 2; a++) { y.Boru(a * .2f, .3f, -.97f, a * .2f, 1.04f, -.97f, .011f, d, 4); y.Boru(a * .2f, .3f, .97f, a * .2f, .78f, .97f, .011f, d, 4); for (int b = -3; b <= 3; b++) y.Silindir(a * .22f, .26f, b * .28f, .035f, .035f, .1f, 6, 0x5a645e); y.Kutu(0, u + .032f, -.1f + (a + 2) * .24f, 1.16f, .006f, .07f, 0xdfe7ea); } y.Boru(-.59f, 1.05f, -.97f, .59f, 1.05f, -.97f, .022f, d, 6); y.Boru(-.59f, .79f, .97f, .59f, .79f, .97f, .022f, d, 6); }
            if (s == 2) { Rk t = 0x7a4a2c; y.parlak = .2f; y.Kutu(0, .62f, -.99f, 1.36f, 1.1f, .08f, t, new Ay { alt = t * .75f }); y.Kutu(0, 1.21f, -.99f, 1.1f, .12f, .1f, t * 1.2f, new Ay { tx = .55f }); y.Kutu(0, .72f, -.94f, 1.02f, .5f, .03f, t * 1.25f); y.Kutu(0, .4f, .99f, 1.36f, .62f, .08f, t, new Ay { alt = t * .75f }); y.Kutu(0, .42f, 1.04f, 1.02f, .3f, .02f, t * 1.25f); foreach (int q in IKI) { y.Kutu(q * .63f, .3f, 0, .06f, .2f, 1.9f, t); foreach (int w in IKI) y.Kure(q * .64f, w > 0 ? .76f : 1.22f, w * .99f, .055f, .055f, .055f, t * 1.3f, new Ay { s = 7, t = 5 }); } y.parlak = 0; y.Kutu(0, u + .034f, .8f, 1.18f, .012f, .1f, 0xe8c87a); y.Kutu(0, u + .034f, -.12f, 1.18f, .012f, .06f, 0xe8c87a); }
            if (s == 3) { y.parlak = .65f; foreach (int q in IKI) foreach (int w in IKI) { y.Boru(q * .62f, 0, w * .98f, q * .62f, 2.08f, w * .98f, .03f, ALTIN, 7); y.Kure(q * .62f, 2.12f, w * .98f, .06f, .06f, .06f, ALTIN, new Ay { s = 8, t = 5 }); } foreach (int w in IKI) y.Boru(-.62f, 2.03f, w * .98f, .62f, 2.03f, w * .98f, .02f, ALTIN, 6); foreach (int q in IKI) y.Boru(q * .62f, 2.03f, -.98f, q * .62f, 2.03f, .98f, .02f, ALTIN, 6); for (int a = -2; a <= 2; a++) y.Boru(a * .2f, .5f, .98f, a * .2f, .86f, .98f, .014f, ALTIN, 5); y.Boru(-.62f, .86f, .98f, .62f, .86f, .98f, .022f, ALTIN, 6); y.parlak = 0; y.Kutu(0, .98f, -.97f, 1.16f, .86f, .07f, 0x6b4796, new Ay { tx = .85f, alt = 0x4a2f70 }); for (int a = 0; a < 6; a++) y.Kure(-.36f + (a % 3) * .36f, .84f + (a / 3) * .26f, -.93f, .022f, .022f, .015f, ALTIN, new Ay { s = 6, t = 4 }); foreach (int q in IKI) foreach (int w in IKI) { y.Kutu(q * .62f, 1.5f, w * .9f, .13f, 1.04f, .2f, 0xf7edd8, new Ay { tx = 1.5f, tz = 1.6f }); y.Kutu(q * .62f, .55f, w * .9f, .24f, .86f, .3f, 0xf7edd8, new Ay { tx = .5f, tz = .62f, alt = 0xe2d3b4 }); y.Kutu(q * .62f, .98f, w * .9f, .15f, .06f, .22f, ALTIN); } for (int a = 0; a < 4; a++) y.Kutu(0, u + .034f, -.12f + a * .3f, 1.17f, .01f, .045f, ALTIN); }
        }
        static void Koltuk(Yapi y, int s)
        {
            if (s == 0) { foreach (int q in IKI) { y.Kutu(q * .34f, .15f, 0, .62f, .3f, .44f, 0xb3362a, new Ay { alt = 0x8a261c }); for (int a = 0; a < 2; a++) y.Kutu(q * .34f, .1f + a * .12f, .223f, .5f, .05f, .008f, 0x6e1a14); y.Kutu(q * .34f, .16f, .226f, .2f, .07f, .008f, 0xf3ead6); } y.Kutu(-.05f, .345f, 0, 1.24f, .1f, .5f, 0xd9a441, new Ay { tx = .94f, tz = .9f, alt = 0xa8762a }); for (int a = -1; a <= 1; a++) y.Kutu(-.05f + a * .36f, .397f, 0, .12f, .006f, .12f, 0xb7654a, new Ay { don = V(0, .78f, 0) }); return; }
            if (s == 1)
            {
                Rk k = 0xc8702c; y.Kutu(0, .17f, 0, 1.86f, .2f, .8f, 0x6b4a2f, new Ay { alt = 0x4a3220 }); y.Kutu(0, .37f, .05f, 1.84f, .22f, .76f, k, new Ay { tz = .96f, alt = k * .7f }); y.Kutu(0, .7f, -.33f, 1.84f, .56f, .2f, k * .92f, new Ay { don = V(-.17f, 0, 0), alt = k * .65f }); y.Kutu(0, .485f, .05f, .012f, .006f, .72f, k * .55f); foreach (int q in IKI) { y.Kutu(q * .97f, .4f, .02f, .09f, .5f, .84f, 0x8f623c, new Ay { alt = 0x6e4727 }); y.Kutu(q * .97f, .67f, .04f, .13f, .05f, .84f, 0xa3734a); }
                for (int a = 0; a < 12; a++) { float X = -.78f + (a % 6) * .31f, Z = -.12f + (a / 6) * .28f; Rk c = a % 2 == 0 ? 0xf6e0a8 : (Rk)0x7a3a1c; y.Kutu(X, .485f, Z + (a % 2) * .06f, .1f, .008f, .1f, c, new Ay { don = V(0, .78f, 0) }); y.At(X, .56f + (a / 6) * .24f, -.215f - (a / 6) * .042f, V(-.17f, 0, 0), () => y.Kutu(0, 0, 0, .1f, .1f, .012f, c, new Ay { don = V(0, 0, .78f) })); } return;
            }
            if (s == 2)
            {
                Rk k = 0x2f7355; y.parlak = .12f; y.Kutu(0, .26f, 0, 1.9f, .22f, .84f, k * .75f, new Ay { alt = k * .5f }); for (int a = -1; a <= 1; a++) { y.Kutu(a * .55f, .45f, .07f, .54f, .18f, .7f, k, new Ay { tx = .95f, tz = .95f, alt = k * .72f }); y.Kutu(a * .55f, .76f, -.27f, .54f, .5f, .2f, k * 1.08f, new Ay { don = V(-.14f, 0, 0), tx = .92f, alt = k * .75f }); } y.Kutu(0, .66f, -.38f, 1.92f, .66f, .14f, k * .85f, new Ay { tx = .97f, alt = k * .55f });
                foreach (int q in IKI) { y.Kutu(q * .93f, .42f, .02f, .2f, .48f, .84f, k * .9f, new Ay { alt = k * .6f }); y.Silindir(q * .93f, .67f, .02f, .125f, .125f, .86f, 10, k * 1.1f, new Ay { don = V(PI / 2, 0, 0), ust = k * .8f }); y.Boru(q * .82f, 0, .34f, q * .8f, .17f, .32f, .03f, ALTIN, 6); y.Kutu(q * .62f, .66f, -.04f, .36f, .36f, .12f, 0xe0b04a, new Ay { don = V(-.35f, q * .3f, .2f * q), tx = .92f, alt = 0xb8862c }); } y.parlak = 0; return;
            }
            Rk kr = 0xf4ead4; y.parlak = .5f; y.Kutu(0, .84f, -.37f, 2, .94f, .1f, ALTIN, new Ay { tx = .84f, alt = 0xa87a22 }); y.Kutu(0, 1.33f, -.37f, .6f, .14f, .08f, ALTIN, new Ay { tx = .3f }); y.Kure(0, 1.44f, -.37f, .07f, .07f, .05f, 0xf0c95a, new Ay { s = 8, t = 5 }); y.Kutu(0, .29f, .4f, 1.92f, .12f, .07f, ALTIN, new Ay { alt = 0xa87a22 }); foreach (int q in IKI) { y.Kutu(q * .95f, .3f, 0, .08f, .14f, .82f, ALTIN); y.Boru(q * .95f, .3f, .38f, q * .97f, .72f, .3f, .035f, ALTIN, 7); y.Boru(q * .97f, .72f, .34f, q * .93f, .76f, -.34f, .04f, ALTIN, 7); y.Kure(q * .97f, .73f, .37f, .06f, .06f, .06f, 0xf0c95a, new Ay { s = 8, t = 5 }); y.Boru(q * .88f, .26f, .38f, q * .95f, 0, .43f, .035f, ALTIN, 6); y.Boru(q * .88f, .26f, -.34f, q * .92f, 0, -.38f, .035f, ALTIN, 6); y.Kure(q * .8f, 1.29f, -.37f, .05f, .05f, .05f, 0xf0c95a, new Ay { s = 7, t = 5 }); }
            y.parlak = .1f; y.Kutu(0, .44f, .04f, 1.82f, .22f, .74f, kr, new Ay { tx = .97f, tz = .95f, alt = kr * .72f }); y.Kutu(0, .86f, -.31f, 1.66f, .7f, .1f, kr, new Ay { tx = .86f, alt = kr * .75f }); for (int a = 0; a < 8; a++) y.Kure(-.6f + (a % 4) * .4f, .76f + (a / 4) * .24f, -.255f, .022f, .022f, .014f, ALTIN, new Ay { s = 6, t = 4 }); foreach (int q in IKI) y.Kutu(q * .62f, .7f, -.08f, .36f, .36f, .12f, 0x8e2f3a, new Ay { don = V(-.35f, q * .3f, .15f * q), tx = .92f, alt = 0x6a1f28 }); y.parlak = 0;
        }
        static void CayBardak(Yapi y, float x, float h, float z) { y.Silindir(x, h + .006f, z, .05f, .055f, .012f, 9, 0xf6efdf); y.parlak = .6f; y.Silindir(x, h + .045f, z, .024f, .02f, .06f, 8, 0xa8320c); y.Silindir(x, h + .085f, z, .02f, .03f, .025f, 8, 0xe8b48a); y.parlak = 0; }
        static void Tabure(Yapi y, float x, float z, Rk k) { y.parlak = .3f; y.Silindir(x, .46f, z, .17f, .18f, .06f, 11, k, new Ay { alt = k * .7f }); for (int i = 0; i < 4; i++) { float a = i * PI / 2 + .78f; y.Boru(x + Mathf.Sin(a) * .11f, .44f, z + Mathf.Cos(a) * .11f, x + Mathf.Sin(a) * .18f, 0, z + Mathf.Cos(a) * .18f, .014f, 0xc6cace, 5); } y.parlak = 0; }
        static void Sandalye(Yapi y, float x, float z, float a, Rk k) => y.At(x, 0, z, a, () => { foreach (int q in IKI) { y.Boru(q * .17f, 0, .17f, q * .16f, .44f, .15f, .022f, k, 6); y.Boru(q * .17f, 0, -.19f, q * .17f, .98f, -.2f, .022f, k, 6); } y.Kutu(0, .46f, 0, .42f, .05f, .4f, k * 1.15f); y.Kutu(0, .49f, .01f, .36f, .03f, .34f, 0x8e2f3a); y.Kutu(0, .92f, -.2f, .38f, .1f, .03f, k * 1.2f); for (int i = -1; i <= 1; i++) y.Kutu(i * .1f, .68f, -.195f, .035f, .4f, .02f, k); });
        static void Masa(Yapi y, int s)
        {
            if (s == 0) { for (int a = 0; a < 3; a++) { y.Kutu(0, .09f + a * .16f, .235f, .62f, .12f, .02f, 0xc09358); y.Kutu(0, .09f + a * .16f, -.235f, .62f, .12f, .02f, 0xb1854b); foreach (int q in IKI) y.Kutu(q * .3f, .09f + a * .16f, 0, .02f, .12f, .46f, 0xa87d45); y.Kutu(0, .49f, -.17f + a * .17f, .64f, .02f, .15f, 0xcb9d60); } y.Kutu(0, .22f, 0, .56f, .4f, .42f, 0x4a3420); y.Kutu(-.04f, .505f, .02f, .44f, .008f, .32f, 0xece6d6, new Ay { don = V(0, .25f, 0) }); y.At(-.04f, .512f, .02f, .25f, () => { y.Kutu(0, 0, -.12f, .38f, .004f, .04f, 0x2b2a28); for (int a = 0; a < 5; a++) y.Kutu(-.1f, 0, -.06f + a * .035f, .17f, .004f, .014f, 0x8d8a82); y.Kutu(.1f, 0, .02f, .16f, .004f, .14f, 0xa8a59c); }); CayBardak(y, .18f, .51f, -.08f); y.parlak = .4f; y.Silindir(.62f, .2f, .28f, .16f, .16f, .4f, 11, 0xb8c0c4, new Ay { ust = 0xd8dee0 }); y.Silindir(.62f, .2f, .28f, .164f, .164f, .2f, 11, 0xd8a021, new Ay { acik = true }); y.parlak = 0; return; }
            if (s == 1) { y.parlak = .3f; y.Kutu(0, .74f, 0, 1.24f, .045f, .76f, 0xa9d0d8); y.Kutu(0, .735f, 0, 1.262f, .026f, .782f, 0xc6cace); foreach (int q in IKI) foreach (int w in IKI) y.Boru(q * .52f, .72f, w * .3f, q * .58f, q > 0 && w > 0 ? .03f : 0, w * .35f, .018f, 0xc6cace, 6); y.parlak = 0; y.Kutu(.58f, .015f, .35f, .16f, .03f, .12f, 0xece6d6); for (int a = 0; a < 7; a++) y.Kutu(-.5f + a * .16f, .764f, Mathf.Sin(a * 2.3f) * .24f, .09f, .003f, .012f, 0xd9eef2, new Ay { don = V(0, a, 0) }); Tabure(y, -.3f, .62f, 0xc8303f); Tabure(y, .3f, -.6f, 0xe0a030); y.Silindir(-.2f, .775f, .05f, .13f, .15f, .02f, 12, 0xf6efdf); y.Kutu(-.2f, .81f, .05f, .16f, .06f, .09f, 0xc98a42, new Ay { tx = .8f }); CayBardak(y, .18f, .765f, .12f); return; }
            Rk c = 0x7a4826; y.parlak = .3f; y.Kutu(0, .75f, 0, 1.44f, .06f, .86f, c * 1.2f, new Ay { alt = c }); y.Kutu(0, .67f, 0, 1.28f, .1f, .7f, c * .85f); foreach (int q in IKI) foreach (int w in IKI) { y.Silindir(q * .58f, .33f, w * .3f, .03f, .05f, .62f, 8, c); y.Kure(q * .58f, .46f, w * .3f, .06f, .06f, .06f, c * 1.2f, new Ay { s = 8, t = 5 }); y.Kure(q * .58f, .04f, w * .3f, .045f, .04f, .045f, c, new Ay { s = 7, t = 4 }); } y.parlak = 0;
            y.Kutu(0, .785f, 0, .56f, .008f, .56f, 0xfaf5e9, new Ay { don = V(0, .785f, 0) }); for (int a = 0; a < 12; a++) y.Kutu(Mathf.Sin(a * TAU / 12) * .34f, .784f, Mathf.Cos(a * TAU / 12) * .34f, .09f, .006f, .09f, 0xf3ecdc, new Ay { don = V(0, a, 0) }); y.parlak = .3f; y.Silindir(0, .83f, 0, .09f, .19f, .08f, 12, 0x3f7fae, new Ay { ust = 0x2c5f86 }); y.parlak = 0; for (int a = 0; a < 5; a++) y.Kure(Mathf.Sin(a * 1.26f) * .09f, .9f, Mathf.Cos(a * 1.26f) * .09f, .06f, .058f, .06f, a % 2 == 0 ? 0xf09a20 : (Rk)0xc8303f, new Ay { s = 7, t = 5 }); y.Kure(0, .95f, 0, .06f, .058f, .06f, 0x7fae4a, new Ay { s = 7, t = 5 }); CayBardak(y, -.45f, .782f, .2f); CayBardak(y, .45f, .782f, -.2f); Sandalye(y, -.35f, .68f, PI, c); Sandalye(y, .35f, -.68f, 0, c);
        }
        static void Hali(Yapi y, int s)
        {
            void K(float x, float z, float w, float d, Rk c, int kat, float a = 0) => y.Kutu(x, .008f + kat * .003f, z, w, .006f, d, c, new Ay { don = V(0, a, 0), tabansiz = true });
            void Sacak(float w, float d, Rk c) { int n = Mathf.RoundToInt(d / .07f); for (int i = 0; i < n; i++) foreach (int q in IKI) K(q * (w / 2 + .04f), -d / 2 + (i + .5f) * d / n, .09f, .02f, c, 0); }
            if (s == 0) { y.At(.35f, 0, .1f, .13f, () => { K(0, 0, 1.7f, 1.1f, 0x9c6a55, 0); for (int a = -3; a <= 3; a++) K(a * .22f, 0, .07f, 1.1f, a % 2 == 0 ? 0xc9a878 : (Rk)0x6f7f78, 1); K(.42f, .2f, .3f, .22f, 0xa87f4e, 2, .3f); K(.36f, .28f, .16f, .14f, 0xa87f4e, 2, .8f); K(-.78f, -.46f, .22f, .2f, 0xa87f4e, 2, .4f); K(-.3f, -.2f, .22f, .2f, 0x4f7f78, 3, .1f); Sacak(1.7f, 1.1f, 0xd8c8a4); }); return; }
            if (s == 1) { K(0, 0, 2.6f, 1.8f, 0x9c3426, 0); foreach (int q in IKI) { K(q * 1.18f, 0, .1f, 1.8f, 0xe8c87a, 1); K(q * 1.05f, 0, .08f, 1.8f, 0x24425c, 1); K(0, q * .82f, 2, .07f, 0xe8c87a, 1); } for (int a = -2; a <= 2; a++) { Rk c = a % 2 == 0 ? 0x24425c : (Rk)0x2f6b57; K(a * .42f, 0, .38f, .38f, c, 1, .785f); K(a * .42f, 0, .25f, .25f, 0xf0dcb0, 2, .785f); K(a * .42f, 0, .13f, .13f, 0xc8502f, 3, .785f); foreach (int q in IKI) { K(a * .42f + .21f, q * .42f, .2f, .2f, 0xe0a040, 1, .785f); K(a * .42f + .21f, q * .42f, .1f, .1f, 0x7a1f1a, 2, .785f); } } Sacak(2.6f, 1.8f, 0xf0e4c8); return; }
            K(0, 0, 3.3f, 2.5f, 0x5e141b, 0); K(0, 0, 3.14f, 2.34f, 0xd9a85a, 1); K(0, 0, 3.06f, 2.26f, 0x1d3650, 2); K(0, 0, 2.62f, 1.82f, 0xd9a85a, 3); K(0, 0, 2.54f, 1.74f, 0x8c222b, 4); for (int a = 0; a < 11; a++) foreach (int q in IKI) K(-1.4f + a * .28f, q * 1.02f, .12f, .12f, a % 2 == 0 ? 0xe8c87a : (Rk)0xc8502f, 3, .785f); for (int a = 0; a < 7; a++) foreach (int q in IKI) K(q * 1.42f, -.84f + a * .28f, .12f, .12f, a % 2 == 0 ? 0xe8c87a : (Rk)0xc8502f, 3, .785f);
            float[] b = { 1.05f, .92f, .72f, .5f, .28f }; Rk[] R = { 0xd9a85a, 0x1d3650, 0xc8502f, 0xf0dcb0, 0x1d3650 }; for (int a = 0; a < 5; a++) K(0, 0, b[a], b[a], R[a], 5 + a, .785f); foreach (int q in IKI) { foreach (int w in IKI) { K(q * 1.05f, w * .66f, .36f, .3f, 0x1d3650, 5); K(q * 1.05f, w * .66f, .18f, .18f, 0xd9a85a, 6, .785f); } K(q * .92f, 0, .26f, .26f, 0xe8c87a, 5, .785f); K(q * .92f, 0, .14f, .14f, 0x1d3650, 6, .785f); } Sacak(3.3f, 2.5f, 0xf0e4c8);
        }
        static void Tv(Yapi y, int s)
        {
            if (s == 0) { for (int a = 0; a < 3; a++) y.Kutu(0, .08f + a * .145f, 0, .78f, .11f, .46f, 0xc09358, new Ay { alt = 0x9a7240 }); y.Kutu(0, .22f, 0, .72f, .38f, .42f, 0x4a3420); Rk k = 0xc99b62, m = 0x2b2622; y.Kutu(0, .73f, 0, .74f, .56f, .42f, k, new Ay { alt = k * .75f }); y.Kutu(-.08f, .73f, .213f, .5f, .42f, .006f, 0xefe4c8); foreach (int q in IKI) { y.Kutu(-.08f + q * .25f, .73f, .218f, .014f, .43f, .006f, m); y.Kutu(-.08f, .73f + q * .21f, .218f, .51f, .014f, .006f, m); y.Kutu(.27f, .73f + q * .08f, .214f, .07f, .07f, .008f, m, new Ay { don = V(0, 0, .3f) }); y.Kutu(-.08f + q * .07f, .79f, .218f, .035f, .05f, .006f, m); y.Kutu(-.08f + q * .1f, .665f, .218f, .05f, .014f, .006f, m, new Ay { don = V(0, 0, q * .7f) }); y.Boru(q * .04f, 1, 0, q * .3f, 1.36f, -.05f, .007f, 0x8b9095, 4); } y.Kutu(-.08f, .648f, .218f, .16f, .014f, .006f, m); y.Kutu(.1f, 1.012f, .02f, .3f, .006f, .08f, 0xb98a50); return; }
            if (s == 1) { Rk k = 0x7a4a2c; y.Kutu(0, .3f, 0, .92f, .05f, .52f, k * .8f); foreach (int q in IKI) foreach (int w in IKI) y.Boru(q * .38f, .29f, w * .19f, q * .43f, 0, w * .22f, .022f, k * .7f, 6); y.parlak = .25f; y.Kutu(0, .66f, 0, .86f, .66f, .5f, k, new Ay { alt = k * .75f }); y.Kutu(-.1f, .68f, .252f, .58f, .48f, .02f, 0x2a2622); y.parlak = .75f; y.Kutu(-.1f, .68f, .262f, .5f, .4f, .012f, 0x3d4a48, new Ay { alt = 0x2a3432 }); y.parlak = .4f; foreach (int q in IKI) y.Silindir(.32f, .78f + q * .07f, .265f, .04f, .04f, .03f, 9, 0xd8c08a, new Ay { don = V(PI / 2, 0, 0) }); y.parlak = 0; for (int a = 0; a < 5; a++) y.Kutu(.32f, .5f + a * .03f, .254f, .14f, .012f, .01f, 0x2a1a10); y.Kutu(0, .995f, .03f, .5f, .008f, .5f, 0xfaf5e9); for (int a = 0; a < 6; a++) y.Kutu(-.21f + a * .085f, .97f, .283f, .06f, .05f, .008f, 0xfaf5e9, new Ay { don = V(0, 0, .78f) }); foreach (int q in IKI) y.Boru(-.2f, 1, -.1f, -.2f + q * .26f, 1.42f, -.14f, .007f, 0xc6cace, 4); y.Kutu(.16f, 1.05f, .04f, .07f, .08f, .15f, 0xf3ead6); y.Kure(.16f, 1.12f, .12f, .045f, .045f, .05f, 0xf3ead6, new Ay { s = 7, t = 5 }); foreach (int q in IKI) y.Kutu(.16f + q * .04f, 1.11f, .1f, .015f, .06f, .03f, 0x6b4421); return; }
            Rk c = 0x4a3526; y.parlak = .2f; y.Kutu(0, .26f, 0, 1.66f, .36f, .44f, c, new Ay { alt = c * .7f }); y.Kutu(0, .45f, 0, 1.72f, .035f, .48f, c * 1.4f); for (int a = -1; a <= 1; a++) { y.Kutu(a * .54f, .26f, .225f, .5f, .28f, .02f, c * 1.25f); y.Kutu(a * .54f, .3f, .24f, .16f, .02f, .02f, ALTIN); } foreach (int q in IKI) y.Kutu(q * .7f, .04f, 0, .06f, .08f, .36f, 0x1d1510); y.Kutu(0, .5f, 0, .5f, .025f, .24f, 0x17181b); y.Kutu(0, .55f, -.02f, .08f, .1f, .04f, 0x17181b); y.parlak = .6f; y.Kutu(0, .92f, 0, 1.36f, .8f, .05f, 0x17181b); y.Kutu(0, .92f, .026f, 1.3f, .74f, .008f, 0x23282d); y.parlak = 0; y.Silindir(.68f, .53f, .06f, .05f, .06f, .12f, 8, 0xb4553a); y.Kure(.68f, .66f, .06f, .09f, .1f, .09f, 0x5d8a43, new Ay { s = 7, t = 4 });
        }
        static void Dolap(Yapi y, int s)
        {
            if (s == 0) { Rk k = 0x8f623c; foreach (int q in IKI) foreach (int w in IKI) y.Kutu(q * .31f, .66f, w * .21f, .05f, 1.32f, .05f, k); foreach (float h in new[] { .3f, .78f, 1.3f }) y.Kutu(0, h, 0, .7f, .04f, .48f, k * 1.1f); for (int a = 1; a < 7; a++) { y.Boru(-.3f + a * .086f, .32f, .22f, -.3f + a * .086f, 1.28f, .22f, .004f, 0x9aa6a4, 3); y.Boru(-.29f, .32f + a * .137f, .22f, .29f, .32f + a * .137f, .22f, .004f, 0x9aa6a4, 3); } y.Kutu(0, .8f, -.2f, .6f, .98f, .02f, 0x6e4727); y.Kure(-.1f, .87f, 0, .08f, .07f, .08f, 0xb8743a, new Ay { s = 8, t = 5 }); y.Boru(-.1f, .93f, 0, -.09f, .99f, 0, .01f, 0xd9b87a, 4); y.Kutu(.13f, .85f, .02f, .16f, .09f, .12f, 0xc98a42, new Ay { tx = .8f }); y.Silindir(.02f, .4f, 0, .07f, .07f, .16f, 9, 0xbfd8dc); y.Kutu(0, 1.36f, 0, .4f, .08f, .3f, 0xe8d8b0); return; }
            if (s == 1) { Rk k = 0xefe6cf; y.parlak = .4f; y.Kutu(0, .5f, 0, .64f, .94f, .6f, k, new Ay { alt = k * .8f, tx = .98f }); y.Kutu(0, .8f, .305f, .6f, .28f, .03f, k * 1.05f); y.Kutu(0, .34f, .305f, .6f, .58f, .03f, k * 1.05f, new Ay { alt = k * .85f }); foreach (float h in new[] { .76f, .52f }) y.Boru(.24f, h - .06f, .34f, .24f, h + .06f, .34f, .014f, 0xb0b8bc, 6); y.Kutu(-.16f, .86f, .325f, .14f, .035f, .01f, 0xc8303f); y.parlak = 0; foreach (int q in IKI) y.Kutu(q * .26f, .02f, .2f, .05f, .05f, .05f, 0x26262a); y.Kutu(-.12f, 1.07f, 0, .32f, .2f, .2f, 0xb3362a, new Ay { alt = 0x8a261c }); y.Silindir(-.18f, 1.07f, .105f, .06f, .06f, .012f, 9, 0x2a2622, new Ay { don = V(PI / 2, 0, 0) }); y.Kutu(-.05f, 1.1f, .105f, .1f, .04f, .01f, 0xf6e0a8); y.Boru(-.24f, 1.16f, 0, -.32f, 1.44f, 0, .005f, 0xc6cace, 3); y.Kutu(-.16f, .4f, .323f, .12f, .15f, .006f, 0xf6e6a0, new Ay { don = V(0, 0, .08f) }); return; }
            Rk c = 0xcfd8dc; y.parlak = .5f; y.Kutu(0, .93f, 0, .84f, 1.82f, .68f, c, new Ay { alt = c * .82f }); y.Kutu(0, 1.5f, .345f, .8f, .62f, .035f, c * 1.08f); y.Kutu(0, .62f, .345f, .8f, 1.1f, .035f, c * 1.08f, new Ay { alt = c * .9f }); y.Boru(.32f, 1.28f, .39f, .32f, 1.68f, .39f, .018f, 0x8b969c, 6); y.Boru(.32f, .72f, .39f, .32f, 1.12f, .39f, .018f, 0x8b969c, 6); y.parlak = 0; Rk[] M = { 0xc8303f, 0xe8b93a, 0x3f7fae, 0x5d8a43, 0xe89ab0, 0xd8501a }; for (int a = 0; a < 6; a++) y.Kutu(-.26f + (a % 3) * .15f, 1.42f + (a / 3) * .16f + (a % 2) * .03f, .37f, .055f, .055f, .02f, M[a], new Ay { don = V(0, 0, a) }); y.Kutu(-.14f, .92f, .367f, .2f, .25f, .006f, 0xf9f4e8, new Ay { don = V(0, 0, -.06f) }); for (int a = 0; a < 4; a++) y.Kutu(-.14f, .99f - a * .045f, .372f, .14f, .012f, .004f, 0x5a6a80); y.Kutu(-.14f, 1.04f, .374f, .04f, .04f, .015f, 0xc8303f); y.Silindir(.1f, 1.93f, 0, .16f, .2f, .16f, 11, 0xb98a4a, new Ay { ust = 0x8f6a34 }); y.Kutu(-.22f, 1.9f, 0, .26f, .12f, .3f, 0x6f9fb0);
        }
        static void Lamba(Yapi y, int s)
        {
            const float X = -.3f, Z = .3f; y.Boru(X, H, Z, X, s == 3 ? 2.5f : 2.32f, Z, .008f, 0x2a2622, 4);
            if (s < 3) { y.Silindir(X, 2.3f, Z, .025f, .025f, .07f, 7, 0x2a2622); y.Isik(1, .012f); y.Kure(X, 2.21f, Z, .055f, .065f, .055f, 0xfff0c4, new Ay { s = 9, t = 6 }); y.Isik(0, 0); y.Kutu(X + .02f, 2.45f, Z, .04f, .05f, .03f, 0xd8d0b8); }
            else { y.parlak = .6f; for (int a = 0; a < 12; a++) { float b = a * TAU / 12, c = (a + 1) * TAU / 12; y.Boru(X + Mathf.Sin(b) * .46f, 2.34f, Z + Mathf.Cos(b) * .46f, X + Mathf.Sin(c) * .46f, 2.34f, Z + Mathf.Cos(c) * .46f, .018f, ALTIN, 5); y.Boru(X + Mathf.Sin(b) * .22f, 2.2f, Z + Mathf.Cos(b) * .22f, X + Mathf.Sin(c) * .22f, 2.2f, Z + Mathf.Cos(c) * .22f, .012f, ALTIN, 5); if (a % 2 == 0) y.Boru(X, 2.5f, Z, X + Mathf.Sin(b) * .46f, 2.34f, Z + Mathf.Cos(b) * .46f, .009f, ALTIN, 4); y.Kutu(X + Mathf.Sin(b) * .46f, 2.25f, Z + Mathf.Cos(b) * .46f, .03f, .12f, .03f, 0xe6f3f6, new Ay { tx = .3f, tz = .3f }); y.Kutu(X + Mathf.Sin(b) * .22f, 2.12f, Z + Mathf.Cos(b) * .22f, .026f, .11f, .026f, 0xe6f3f6, new Ay { tx = .3f, tz = .3f }); } y.Kure(X, 2.5f, Z, .08f, .08f, .08f, ALTIN, new Ay { s = 9, t = 6 }); y.Kure(X, 2.12f, Z, .06f, .08f, .06f, 0xe6f3f6, new Ay { s = 8, t = 5 }); y.parlak = 0; for (int a = 0; a < 6; a++) { float b = a * TAU / 6; y.Kutu(X + Mathf.Sin(b) * .46f, 2.4f, Z + Mathf.Cos(b) * .46f, .03f, .09f, .03f, 0xf9f4e8); y.Isik(1, .012f); y.Kure(X + Mathf.Sin(b) * .46f, 2.47f, Z + Mathf.Cos(b) * .46f, .028f, .04f, .028f, 0xfff0c4, new Ay { s = 7, t = 5 }); y.Isik(0, 0); } }
            if (s >= 1) { const float a = -4.3f, b = 3.3f; y.parlak = .4f; y.Silindir(a, .03f, b, .19f, .16f, .06f, 12, ALTIN); y.Boru(a, .05f, b, a, 1.42f, b, .018f, ALTIN, 7); y.Kure(a, .7f, b, .04f, .05f, .04f, ALTIN, new Ay { s = 8, t = 5 }); y.parlak = 0; y.Isik(.4f, .012f); y.Silindir(a, 1.55f, b, .3f, .17f, .34f, 14, 0xe07a52, new Ay { alt = 0xf2b47a, acik = true }); y.Isik(0, 0); for (int c = 0; c < 22; c++) { float d = c * TAU / 22; y.Kutu(a + Mathf.Sin(d) * .3f, 1.34f, b + Mathf.Cos(d) * .3f, .018f, .1f, .018f, 0xf0cf7a); } }
            if (s >= 2) { const float a = -3.1f, b = 3.42f; y.Kutu(a, .21f, b, .36f, .42f, .36f, 0x3f7a4a, new Ay { alt = 0x2c5a35 }); y.Kutu(a, .23f, b - .183f, .28f, .2f, .01f, 0xf0cf4a); y.Kutu(a, .23f, b - .19f, .12f, .12f, .008f, 0x4f6a2c, new Ay { don = V(0, 0, .78f) }); y.Kutu(a, .425f, b, .32f, .02f, .32f, 0x4a3420); for (int c = 0; c < 11; c++) { float d = c * 2.4f, h = .75f + (c % 4) * .2f, u = .2f + (c % 3) * .08f, px = a + Mathf.Sin(d) * u, pz = b + Mathf.Min(.1f, Mathf.Cos(d) * u); y.Boru(a, .42f, b, px, h, pz, .012f, 0x4f7a3a, 4); Rk k = c % 2 == 0 ? 0x4f8a45 : (Rk)0x3f7540; y.At(px, h, pz, V(.5f, d, 0), () => { y.Kutu(0, 0, .11f, .2f, .012f, .26f, k, new Ay { tx = .9f }); y.Kutu(0, 0, .26f, .13f, .012f, .1f, k * 1.1f, new Ay { tx = .5f }); foreach (int q in IKI) y.Kutu(q * .11f, 0, .1f, .07f, .012f, .1f, k * 1.05f, new Ay { don = V(0, q * .5f, 0) }); }); } }
        }
        static void Duvar(Yapi y, int s)
        {
            const float Z = -GZ; if (s == 0) { y.Kutu(-1.45f, 1.76f, Z + .003f, .92f, .7f, .006f, 0xfbf4e4); y.Kutu(-1.45f, 2.14f, Z + .03f, .02f, .02f, .06f, 0x55585c); y.Boru(-1.45f, 2.13f, Z + .05f, -1.4f, 1.98f, Z + .02f, .004f, 0x8d7a5a, 3); return; }
            y.At(-1.45f, 1.76f, Z, () =>
            {
                void K(float a, float b, float w, float h, Rk c, int kat, float r = 0) => y.Kutu(a, b, .012f + kat * .006f, w, h, .012f, c, new Ay { don = V(0, 0, r) }); K(0, 0, 1.6f, 1.02f, 0x7c1f26, 0); K(0, 0, 1.48f, .9f, 0xe8c87a, 1); Rk[] g = { 0x6d5a86, 0xb06a72, 0xe08a5a, 0xf2b46a }; for (int a = 0; a < 4; a++) K(0, .355f - a * .15f, 1.42f, .15f, g[a], 2); K(0, -.32f, 1.42f, .2f, 0x3f5f3c, 2); K(.4f, .12f, .2f, .2f, 0xfbe3a0, 3, .4f); K(-.35f, -.16f, .7f, .22f, 0x55724a, 3, .12f); K(.42f, -.2f, .6f, .2f, 0x4a6842, 3, -.1f);
                foreach (float a in new[] { -.6f, .62f, .5f }) { K(a, -.12f, .035f, .3f, 0x3a2818, 4); for (int b = 0; b < 3; b++) K(a, -.06f + b * .1f, .22f - b * .055f, .1f, 0x2c4a34, 5); }
                void Geyik(float x, float b, int q, bool boy) { Rk k = 0x6b3f20; K(x, b, .26f, .12f, k, 6); foreach (float a in new[] { -.1f, -.06f, .07f, .11f }) K(x + a, b - .13f, .022f, .17f, k * .8f, 6); K(x + q * .14f, b + .1f, .05f, .16f, k, 6, -q * .5f); K(x + q * .2f, b + .18f, .1f, .055f, k * 1.15f, 7); K(x - q * .14f, b + .04f, .04f, .05f, 0xf3ead6, 7); if (boy) foreach (int w in IKI) { K(x + q * .17f + w * .035f, b + .27f, .014f, .16f, 0xe8c87a, 7, -w * .4f); K(x + q * .17f + w * .08f, b + .3f, .012f, .08f, 0xe8c87a, 7, w * .5f); } } Geyik(-.16f, -.1f, 1, true); Geyik(.24f, -.18f, -1, false); for (int a = 0; a < 20; a++) K(-.76f + a * .08f, -.55f, .02f, .1f, 0xe8c87a, 0);
            });
            if (s >= 2) { const float x = -.42f; Rk k = 0x7a4826; y.Kutu(x, 1.97f, Z + .08f, .32f, .4f, .16f, k, new Ay { alt = k * .8f }); y.Cati(x, 2.17f, Z + .1f, .46f, .16f, .26f, 0x5a3218, new Ay { ust = 0x8f5a36 }); y.Kutu(x, 2.13f, Z + .162f, .09f, .09f, .01f, 0x2a1a10); y.Silindir(x, 1.93f, Z + .165f, .115f, .115f, .012f, 14, 0xf9f1dc, new Ay { don = V(PI / 2, 0, 0) }); for (int a = 0; a < 12; a++) y.Kutu(x + Mathf.Sin(a * TAU / 12) * .098f, 1.93f + Mathf.Cos(a * TAU / 12) * .098f, Z + .174f, .012f, .012f, .004f, 0x1e1712); foreach (int q in IKI) { y.Boru(x + q * .07f, 1.77f, Z + .08f, x + q * .07f, 1.45f + q * .08f, Z + .08f, .004f, ALTIN, 3); y.Silindir(x + q * .07f, 1.4f + q * .08f, Z + .08f, .012f, .026f, .11f, 7, 0x5a3218); y.Kutu(x + q * .19f, 2.05f, Z + .12f, .05f, .12f, .02f, 0x4f8a45, new Ay { don = V(0, 0, q * .5f) }); } }
            if (s >= 3) y.At(-GX, 1.98f, .5f, PI / 2, () =>
            {
                y.parlak = .5f; y.Kutu(0, 0, .03f, 1, 1.16f, .06f, ALTIN, new Ay { alt = 0xa87a22 }); foreach (int q in IKI) foreach (int w in IKI) y.Kure(q * .48f, w * .56f, .05f, .06f, .06f, .04f, 0xf0c95a, new Ay { s = 8, t = 5 }); y.parlak = 0; y.Kutu(0, 0, .055f, .84f, 1, .02f, 0x4a6a5a, new Ay { alt = 0x2c4238 }); y.Kutu(0, -.33f, .075f, .62f, .32f, .02f, 0x8e2f2b, new Ay { tx = .62f }); y.Kutu(0, -.28f, .088f, .16f, .22f, .01f, 0xf0eadc, new Ay { tx = 1.3f }); y.Kutu(0, -.12f, .08f, .13f, .14f, .02f, 0xc98f66); y.Kure(0, .1f, .07f, .17f, .21f, .05f, 0xdfa57c, new Ay { s = 12, t = 7 });
                for (int a = -3; a <= 3; a++) y.Kutu(a * .05f, .29f - Mathf.Abs(a) * .014f, .095f, .055f, .13f, .03f, 0x20140e, new Ay { tx = .25f }); foreach (int q in IKI) { y.Kutu(q * .17f, .16f, .09f, .04f, .16f, .03f, 0x20140e); y.Kutu(q * .065f, .15f, .125f, .055f, .04f, .012f, 0xfbf8f2); y.Kutu(q * .06f, .147f, .132f, .024f, .032f, .01f, 0x2b1a10); y.Kutu(q * .068f, .195f, .126f, .085f, .022f, .012f, 0x20140e, new Ay { don = V(0, 0, -q * .2f) }); y.Kutu(q * .075f, .015f, .13f, .15f, .045f, .016f, 0x20140e, new Ay { don = V(0, 0, q * .28f), tx = .8f }); y.Kutu(q * .16f, .055f, .128f, .035f, .07f, .014f, 0x20140e, new Ay { don = V(0, 0, -q * .3f), tx = .4f }); } y.Kutu(0, .08f, .13f, .045f, .09f, .03f, 0xc98f66, new Ay { tx = .6f }); y.Kutu(0, -.045f, .125f, .07f, .016f, .01f, 0x8d4438); y.Kutu(0, -.52f, .07f, .3f, .06f, .02f, 0xf0c95a);
            });
        }
    }
}
