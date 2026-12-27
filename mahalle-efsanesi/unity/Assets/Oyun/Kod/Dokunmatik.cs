using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace Mahalle
{
    /// Telefondaki sanal joystick, bakış alanı ve duruma göre düğmeler. Parmaklar her karede baştan okunur:
    /// listede artık görünmeyen parmağın tuttuğu her şey kendiliğinden bırakılır, bu yüzden hiçbir düğme takılı kalmaz.
    public static class Dokunmatik
    {
        public static Vector2 yon, bak; public static float gaz, fren; public static bool kos, teker, drift, denSol, denSag, ates;   // Girdi okur
        public static float son = -9;               // son dokunuş anı (Girdi.saat)
        /// Eylem düğmelerinin alttan kapladığı yükseklik ve sağdan kapladığı en (birim, güvenli alan içinde; düğmeler gizliyken 0).
        public static float altPay => Acik ? altY : 0; public static float sagPay => Acik ? sagY : 0; static float altY, sagY; static Vector2 boy;

        const int GAZ = 0, FREN = 1, TEKER = 2, DRIFT = 3, KORNA = 4, IN = 5, GERI = 6, ILERI = 7, KOS = 8, ZIPLA = 9, BIN = 10, TOKAT = 11, KACIN = 12, DSOL = 13, DSAG = 14, SILAH = 15, NISAN = 16, ATES = 17, SUT = 18, PAS = 19, HEY = 20, RADYO = 21;
        static readonly (string ad, string ikon, string yazi, bool kayar, bool ana)[] TANIM = {   // kayar: parmak kaydırılarak da basılır · ana: durumun ana eylemi (turuncu)
            ("gaz", Ikon.gaz, "Gaz", true, true), ("fren", Ikon.fren, "Fren", true, false), ("teker", Ikon.teker, "Teker", true, false), ("drift", Ikon.drift, "Drift", true, false), ("korna", Ikon.korna, "Korna", false, false), ("in", Ikon.inn, "İn", false, false), ("geri", Ikon.asagi, "Geri", true, false), ("ileri", Ikon.zipla, "İleri", true, false),
            ("kos", Ikon.kos, "Koş", false, false), ("zipla", Ikon.zipla, "Zıpla", false, false), ("bin", Ikon.motor, "Bin", false, true), ("tokat", Ikon.yumruk, "Yumruk", true, true), ("kacin", Ikon.kacin, "Kaçın", true, false), ("dsol", Ikon.sol, "Dengele", true, false), ("dsag", Ikon.sag, "Dengele", true, false), ("silah", Ikon.nisan, "Silah", false, false), ("nisan", Ikon.hedefNokta, "Nişan", false, false), ("ates", Ikon.alev, "Ateş", true, true), ("sut", Ikon.top, "Şut", true, true), ("pas", Ikon.kacin, "Pas", true, false), ("hey", Ikon.davul, "HEY!", true, true), ("radyo", Ikon.radyo, "Radyo", false, false) };
        // düzen: y yaya, k kavga, c çay tepsisi, m motor, a araba, t tek teker · x sağdan, y alttan (düğme ortası) · c çap
        static readonly (char z, int d, float x, float y, float c)[] YATAY = {
            ('h', HEY, 78, 78, 124), ('v', HEY, 72, 72, 112), ('v', KOS, 62, 178, 78), ('f', SUT, 64, 64, 100), ('f', PAS, 173, 58, 88), ('f', KOS, 58, 168, 72), ('s', ATES, 64, 64, 100), ('s', NISAN, 171, 56, 78), ('s', KOS, 57, 168, 66), ('s', SILAH, 146, 144, 64), ('s', ZIPLA, 248, 46, 60), ('y', SILAH, 236, 46, 60), ('y', KOS, 60, 60, 84), ('y', ZIPLA, 150, 48, 70), ('y', BIN, 66, 160, 84), ('y', TOKAT, 160, 134, 72), ('k', TOKAT, 64, 64, 100), ('k', KACIN, 173, 58, 88), ('k', KOS, 58, 168, 68), ('c', DSAG, 62, 64, 92), ('c', DSOL, 168, 64, 92), ('c', KOS, 58, 164, 66),
            ('m', GAZ, 64, 64, 100), ('m', FREN, 167, 54, 80), ('m', TEKER, 57, 168, 72), ('m', DRIFT, 144, 147, 72), ('m', KORNA, 243, 44, 58), ('m', IN, 226, 120, 58), ('m', RADYO, 306, 44, 54), ('a', RADYO, 218, 112, 54), ('a', GAZ, 64, 64, 100), ('a', FREN, 167, 54, 80), ('a', DRIFT, 66, 174, 84), ('a', KORNA, 243, 44, 58), ('a', IN, 152, 142, 62), ('t', GAZ, 64, 64, 100), ('t', FREN, 167, 54, 80), ('t', TEKER, 57, 168, 72), ('t', ILERI, 144, 147, 72), ('t', GERI, 231, 116, 72) };
        static readonly (char z, int d, float x, float y, float c)[] DIK = {
            ('h', HEY, 76, 78, 118), ('v', HEY, 68, 70, 108), ('v', KOS, 60, 172, 76), ('f', SUT, 60, 62, 96), ('f', PAS, 162, 54, 82), ('f', KOS, 54, 160, 70), ('s', ATES, 60, 62, 96), ('s', NISAN, 160, 54, 76), ('s', KOS, 53, 160, 64), ('s', SILAH, 135, 138, 62), ('s', ZIPLA, 210, 124, 58), ('y', SILAH, 214, 116, 58), ('y', KOS, 56, 60, 82), ('y', ZIPLA, 142, 48, 68), ('y', BIN, 62, 156, 82), ('y', TOKAT, 151, 131, 70), ('k', TOKAT, 60, 62, 96), ('k', KACIN, 162, 54, 82), ('k', KOS, 54, 160, 66), ('c', DSAG, 58, 62, 86), ('c', DSOL, 156, 62, 86), ('c', KOS, 54, 156, 64),
            ('m', GAZ, 58, 62, 94), ('m', FREN, 154, 51, 76), ('m', TEKER, 50, 159, 68), ('m', DRIFT, 131, 136, 68), ('m', KORNA, 201, 121, 56), ('m', IN, 126, 212, 56), ('m', RADYO, 60, 222, 54), ('a', RADYO, 130, 200, 54), ('a', GAZ, 58, 62, 94), ('a', FREN, 154, 51, 76), ('a', DRIFT, 60, 164, 80), ('a', KORNA, 201, 121, 56), ('a', IN, 138, 134, 58), ('t', GAZ, 58, 62, 94), ('t', FREN, 154, 51, 76), ('t', TEKER, 50, 159, 68), ('t', ILERI, 131, 136, 68), ('t', GERI, 208, 118, 66) };

        enum Is : byte { Olu, Arayuz, Cubuk, Bakis, Dugme }
        sealed class Pr { public bool dolu, var_, gazdan; public int id; public Vector2 yer, px; public Is i; public Dg d; public float t; public GameObject ui; }   // parmak
        sealed class Dg { public int no, basan; public bool acik, kayar, ana, koyu; public Vector2 yer; public float cap, g, b; public RectTransform r; public Image z, h; public Text s, m; }   // düğme
        static readonly Pr[] pr = new Pr[16]; static readonly Dg[] dg = new Dg[TANIM.Length]; static RectTransform kok, cub, top; static Image cubZ, cubH, topZ; static Vector2 merkez, alan; static char duzen; static bool silVar, binVar, kosKilit, kosEski; static float gizli, tekT, olc = 1, cubA = -.01f; static float R => 54 * olc;

        public static void Kur()
        {
            for (int i = 0; i < pr.Length; i++) pr[i] = new Pr(); kok = Arayuz.Kutu(Arayuz.dokunKok, "Dugmeler"); Arayuz.Doldur(kok);
            cub = Arayuz.Kutu(kok, "Joystick"); cub.anchorMin = cub.anchorMax = Vector2.zero; cubZ = Resim(cub, Arayuz.Daire(), Arayuz.Sf(Arayuz.PET3, .55f)); cubH = Resim(cub, Halka(), Arayuz.Sf(Arayuz.KREM, .55f)); top = Arayuz.Kutu(kok, "Topuz"); top.anchorMin = top.anchorMax = Vector2.zero; topZ = Resim(top, Arayuz.Daire(), Arayuz.Sf(Arayuz.KREM, .9f));
            for (int i = 0; i < dg.Length; i++)
            {
                var q = TANIM[i]; var d = dg[i] = new Dg { no = i, kayar = q.kayar, ana = q.ana }; d.r = Arayuz.Kutu(kok, q.ad); d.r.anchorMin = d.r.anchorMax = new Vector2(1, 0); d.z = Resim(d.r, Arayuz.Daire(), default); d.h = Resim(d.r, Halka(), default); d.s = Arayuz.Simge(d.r, q.ikon, 28, Arayuz.KREM); d.m = Arayuz.Metin(d.r, q.yazi, 15, Arayuz.KREM, Arayuz.kalin, TextAnchor.MiddleCenter); d.m.horizontalOverflow = HorizontalWrapMode.Overflow; Boya(d, false); d.r.gameObject.SetActive(false);
            }
            Arayuz.boyutDegisti += EkranDegisti; EkranDegisti(); Komutlar();
        }
        static Image Resim(RectTransform u, Sprite s, Color32 c) { var r = Arayuz.Kutu(u, "Resim"); Arayuz.Doldur(r); var i = r.gameObject.AddComponent<Image>(); i.sprite = s; i.color = c; i.raycastTarget = false; return i; }
        static Sprite halka;
        static Sprite Halka() { if (halka != null) return halka; const int N = 128; var t = new Texture2D(N, N, TextureFormat.RGBA32, true) { wrapMode = TextureWrapMode.Clamp }; var p = new Color32[N * N]; for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { float dx = x + .5f - N / 2, dy = y + .5f - N / 2, u = Mathf.Sqrt(dx * dx + dy * dy); p[y * N + x] = new Color32(255, 255, 255, (byte)(Mathf.Clamp01(59.5f - u) * Mathf.Clamp01(u - 55.5f) * 255)); } t.SetPixels32(p); t.Apply(); return halka = Sprite.Create(t, new Rect(0, 0, N, N), new Vector2(.5f, .5f), 100); }   // emaye tabela gibi içten ince çizgi
        static void Boya(Dg d, bool dolu) { d.koyu = dolu; d.z.color = dolu ? Arayuz.KREM : d.ana ? Arayuz.Sf(Arayuz.CAY, .9f) : Arayuz.Sf(Arayuz.PET3, .8f); d.h.color = dolu ? Arayuz.PET3 : Arayuz.Sf(Arayuz.KREM, .5f); d.s.color = d.m.color = dolu ? Arayuz.PET3 : Arayuz.KREM; }

        /// Ekran boyu ya da yönü değişti: basılı her şey bırakılır, düğmeler yeniden yerleşir. Yalnızca çözünürlük değiştiyse (otomatik kalite) parmaklar tutmayı sürdürür.
        public static void EkranDegisti() { if ((boy - Arayuz.boyut).sqrMagnitude > 9) Sifirla(); boy = Arayuz.boyut; olc = Mathf.Clamp(Mathf.Min(Arayuz.boyut.x, Arayuz.boyut.y) / 390, .84f, 1.25f); duzen = '\0'; DuzenSec(0); }
        /// Bütün parmakları bırakır; ekrandaki parmaklar kaldırılıp yeniden değene kadar sayılmaz.
        public static void Sifirla() { foreach (var p in pr) if (p != null && p.dolu && p.i != Is.Arayuz) Oldur(p); kosKilit = false; Bosalt(); }
        static void Bosalt() { yon = bak = default; gaz = fren = 0; kos = teker = drift = denSol = denSag = ates = false; }
        static void Oldur(Pr p) { p.i = Is.Olu; p.d = null; p.gazdan = false; }

        static void DuzenSec(float dt)
        {
            bool mo = Oyuncu.mod == Mod.Motor; tekT = mo && Motor.teker > .22f ? .4f : tekT - dt; char z = mo ? Motor.Araba ? 'a' : tekT > 0 ? 't' : 'm' : G.isAdi == "cay" ? 'c' : Oyuncak.suren != null ? Oyuncak.suren.duzen : Foto.Aktif ? 'h' : Mac.Aktif ? 'f' : Halay.Aktif || Balik.Aktif || Bilek.Aktif ? 'h' : Tavuk.Aktif ? 'v' : Lunapark.Bindi ? 'l' : Kavga.aktif || Kavga.Dostla ? 'k' : Silah.Acik ? 's' : 'y'; bool sv = Silah.Var; bool b = z == 'y' && (Oyuncu.MotorYakin || Oyuncu.sirt != null); if (b) { string bs = Oyuncu.sirt != null ? "İn" : "Bin"; if (dg[BIN].m.text != bs) dg[BIN].m.text = bs; } if (z == duzen && b == binVar && sv == silVar) return; silVar = sv; duzen = z; binVar = b; dg[DRIFT].m.text = z == 'a' ? "El freni" : "Drift"; var sr = Oyuncak.suren; var (hy, hi) = sr != null ? (sr.dugme, sr.dugmeIkon ?? sr.ikon) : Foto.Aktif ? ("Çek", Ikon.foto) : Tavuk.Aktif ? ("Atla", Ikon.kus) : Balik.Aktif ? ("Çek", Ikon.balik) : Bilek.Aktif ? ("Bas", Ikon.bilek) : ("HEY!", TANIM[HEY].ikon); dg[HEY].m.text = hy; dg[HEY].s.text = hi; if (mo) kosKilit = false;
            foreach (var d in dg) d.acik = false; altY = sagY = 0; if (dg[TOKAT].ana != (z == 'k')) { dg[TOKAT].ana = z == 'k'; Boya(dg[TOKAT], dg[TOKAT].koyu); }   // yürürken sade, kavgada ana düğme
            foreach (var q in Arayuz.dikey ? DIK : YATAY)
            {
                if (q.z != z || q.d == BIN && !b || q.d == SILAH && !sv) continue; var d = dg[q.d]; d.acik = true; d.yer = new Vector2(-q.x, q.y) * olc; d.cap = q.c * olc; altY = Mathf.Max(altY, d.yer.y + d.cap / 2); sagY = Mathf.Max(sagY, d.cap / 2 - d.yer.x); d.r.sizeDelta = new Vector2(d.cap, d.cap); d.r.anchoredPosition = d.yer;
                int bk = Mathf.RoundToInt(d.cap * (q.c < 60 ? .36f : .37f)); d.s.fontSize = bk; ((RectTransform)d.s.transform).sizeDelta = new Vector2(bk, bk); ((RectTransform)d.s.transform).anchoredPosition = new Vector2(0, d.cap * .13f); d.m.fontSize = q.d == DSOL || q.d == DSAG ? 15 : q.c >= 90 ? 17 : q.c >= 66 ? 15 : 14; ((RectTransform)d.m.transform).anchoredPosition = new Vector2(0, -d.cap * .22f);
            }
            foreach (var p in pr) if (p != null && p.dolu && p.i == Is.Dugme && !p.d.acik) Oldur(p);   // yeni düzende yeri değişen düğmenin üstünde kalan parmak bir şeye basmaz
        }

        // ---- Parmaklar
        struct Dk { public int id; public Vector2 px; public TouchPhase faz; }
        sealed class Soyut { public int no; public Vector2 px; public bool yeni = true, bitti, iptal; }
        static readonly Dk[] dk = new Dk[32]; static int dn; static readonly List<Soyut> soyut = new List<Soyut>(); static readonly List<RaycastResult> vur = new List<RaycastResult>(); static PointerEventData ped;
        /// Ekrandaki bir düğme ya da pencere bu noktayı örtüyor mu?
        public static bool ArayuzUstunde(Vector2 px) { var e = EventSystem.current; if (e == null) return false; if (ped == null) ped = new PointerEventData(e); ped.position = px; vur.Clear(); e.RaycastAll(ped, vur); return vur.Count > 0; }
        static void Topla()
        {
            dn = 0; int n = Mathf.Min(Input.touchCount, 16); for (int i = 0; i < n; i++) { var q = Input.GetTouch(i); dk[dn++] = new Dk { id = q.fingerId, px = q.position, faz = q.phase }; }
            for (int i = soyut.Count - 1; i >= 0 && dn < dk.Length; i--) { var s = soyut[i]; dk[dn++] = new Dk { id = 1000 + s.no, px = s.px, faz = s.yeni ? TouchPhase.Began : s.bitti ? s.iptal ? TouchPhase.Canceled : TouchPhase.Ended : TouchPhase.Moved }; if (!s.yeni && s.bitti) soyut.RemoveAt(i); s.yeni = false; }
        }
        static bool Acik => Girdi.mobil && G.OyuncuOzgur && !Acilis.acik && !Kamera.sahnede;
        static Vector2 Birim(Vector2 px) => px / Arayuz.olcek - Arayuz.dokunKok.offsetMin;
        static bool Var(Is i) { foreach (var p in pr) if (p.dolu && p.i == i) return true; return false; }
        static Dg Bul(Vector2 yer, float pay, bool kayar) { Dg s = null; float en = pay; foreach (var d in dg) { if (!d.acik || kayar && !d.kayar) continue; float u = (yer - new Vector2(alan.x + d.yer.x, d.yer.y)).magnitude / (d.cap / 2); if (u < en) { en = u; s = d; } } return s; }

        /// Girdi.Adim çağırır: parmakları okur, sonucu bu karede kullanılacak alanlara yazar.
        public static void Oku(float dt)
        {
            Topla(); if (dn > 0) { son = Girdi.saat; Girdi.AygitSec(Aygit.Dokunma); } Bosalt(); if (!Girdi.mobil) return; alan = Arayuz.boyut - Arayuz.dokunKok.offsetMin + Arayuz.dokunKok.offsetMax; DuzenSec(dt); bool ac = Acik; gizli = ac ? 0 : gizli + dt; if (gizli > .25f) foreach (var p in pr) if (p.dolu && p.i > Is.Arayuz) Oldur(p);
            foreach (var p in pr) p.var_ = false;
            for (int i = 0; i < dn; i++)
            {
                var q = dk[i]; Pr p = null; foreach (var o in pr) if (o.dolu && o.id == q.id) { p = o; break; } bool bitti = q.faz == TouchPhase.Ended || q.faz == TouchPhase.Canceled;
                if (p == null || q.faz == TouchPhase.Began) { if (p != null) Birak(p, true); if (bitti) continue; foreach (var o in pr) if (!o.dolu) { p = o; break; } if (p == null) continue; p.dolu = true; p.id = q.id; Basla(p, q.px, ac); }
                else Surdur(p, q.px, ac); p.var_ = true; if (bitti) Birak(p, q.faz == TouchPhase.Canceled);
            }
            foreach (var p in pr) if (p.dolu && !p.var_) Birak(p, true);
            if (ac) Hesapla();
        }
        static void Basla(Pr p, Vector2 px, bool ac)
        {
            p.px = px; p.yer = Birim(px); p.t = Girdi.saat; p.d = null; p.gazdan = false; p.ui = null; p.i = Is.Olu;
            if (ArayuzUstunde(px)) { p.i = Is.Arayuz; if (p.id >= 1000) { p.ui = ExecuteEvents.GetEventHandler<IPointerClickHandler>(vur[0].gameObject); if (p.ui != null) ExecuteEvents.Execute(p.ui, ped, ExecuteEvents.pointerDownHandler); } return; }   // gerçek dokunuşu uGUI kendisi işler, soyut parmağı biz iletiriz
            if (!ac) return; var d = Bul(p.yer, 1.16f, false); if (d != null) { p.i = Is.Dugme; Bas(p, d); } else if (p.yer.x < alan.x * .45f && !Var(Is.Cubuk)) { p.i = Is.Cubuk; merkez = p.yer; } else if (!Var(Is.Bakis)) p.i = Is.Bakis;
        }
        static void Bas(Pr p, Dg d)
        {
            p.d = d; Kopru.Titret(8);
            switch (d.no) { case GAZ: p.gazdan = true; break; case FREN: p.gazdan = false; break; case KOS: kosEski = kosKilit; kosKilit = false; break; case ZIPLA: Girdi.Ver(Tus.Zipla); break; case TOKAT: case ATES: case SUT: case HEY: Girdi.Ver(Tus.Tokat); break; case SILAH: Girdi.Ver(Tus.Silah); break; case RADYO: Girdi.Ver(Tus.Radyo); break; case NISAN: case PAS: case KACIN: Girdi.Ver(Tus.Kacin); break; case KORNA: Girdi.Ver(Tus.Korna); break; case IN: case BIN: Girdi.Ver(Tus.Bin); break; }
        }
        static void Surdur(Pr p, Vector2 px, bool ac)
        {
            var once = p.yer; p.px = px; p.yer = Birim(px); if (!ac) return;
            if (p.i == Is.Bakis || p.i == Is.Dugme && p.d.no == ATES) { var f = p.yer - once; bak += new Vector2(f.x * .0062f, -f.y * .005f) * G.ayar.hassas; }
            else if (p.i == Is.Dugme && p.d.kayar) { var d = Bul(p.yer, 1, true); if (d != null && d != p.d) Bas(p, d); }   // gazdan tek tekere, tokattan kaçmaya kaydırma; boşa kayan parmak düğmesini tutmayı sürdürür
        }
        static void Birak(Pr p, bool iptal)
        {
            p.dolu = false; if (p.i == Is.Dugme && p.d.no == KOS) kosKilit = !iptal && Girdi.saat - p.t < .28f && !kosEski;   // kısa dokunuş koşuyu kilitler, bir daha dokununca açar
            if (p.ui != null) { var u = p.ui; p.ui = null; ped.position = p.px; ExecuteEvents.Execute(u, ped, ExecuteEvents.pointerUpHandler); if (!iptal && ArayuzUstunde(p.px) && ExecuteEvents.GetEventHandler<IPointerClickHandler>(vur[0].gameObject) == u) ExecuteEvents.Execute(u, ped, ExecuteEvents.pointerClickHandler); }
        }
        static void Hesapla()
        {
            bool mo = Oyuncu.mod == Mod.Motor, elGaz = false; kos = kosKilit;
            foreach (var p in pr)
            {
                if (!p.dolu) continue;
                if (p.i == Is.Cubuk) { var f = p.yer - merkez; float u = f.magnitude; if (u > R * 1.35f) { merkez = p.yer - f / u * (R * 1.35f); } float m = Mathf.Clamp01((u / R - .14f) / .78f); if (m > 0) yon = f / u * m; if (mo) { if (Motor.Araba) yon.x = Mathf.Sign(f.x) * Mathf.Clamp01((Mathf.Abs(f.x) / R - .12f) / .7f); yon.x = Mathf.Sign(yon.x) * Mathf.Pow(Mathf.Abs(yon.x), 1.25f); if (Motor.teker > .15f) { denSol |= yon.y < -.5f; denSag |= yon.y > .5f; } } }
                else if (p.i == Is.Dugme) switch (p.d.no) { case GAZ: elGaz = true; gaz = 1; break; case FREN: fren = 1; break; case TEKER: teker = true; gaz = 1; break; case DRIFT: drift = true; if (p.gazdan) gaz = 1; break; case GERI: denSol = true; gaz = 1; break; case ILERI: denSag = true; gaz = 1; break; case DSOL: denSol = true; break; case DSAG: denSag = true; break; case KOS: kos = true; break; case ATES: case SUT: case HEY: ates = true; break; }
            }
            if (fren > 0 && !elGaz) gaz = 0;
        }

        // ---- Görüntü
        public static void Adim(float dt)
        {
            bool ac = Acik; foreach (var d in dg) d.basan = 0; Pr cp = null; foreach (var p in pr) if (p.dolu) { if (p.i == Is.Dugme) p.d.basan++; else if (p.i == Is.Cubuk) cp = p; } if (!ac) cp = null;
            foreach (var d in dg)
            {
                float hg = ac && d.acik ? 1 : 0; bool bs = d.basan > 0 || d.no == KOS && kosKilit || d.no == GAZ && gaz > 0 || d.no == NISAN && Silah.nisan; float hb = bs ? 1 : 0; if (hg == 0 && d.g == 0) continue; if (bs != d.koyu) Boya(d, bs); if (d.g == hg && d.b == hb) continue;
                float eg = d.g; d.g = Mathf.MoveTowards(d.g, hg, dt * 9); d.b = Mathf.MoveTowards(d.b, hb, dt * (bs ? 18 : 9)); if (eg == 0 && d.g > 0) d.r.gameObject.SetActive(true); if (eg != d.g || eg == 0) { d.z.canvasRenderer.SetAlpha(d.g); d.h.canvasRenderer.SetAlpha(d.g); d.s.canvasRenderer.SetAlpha(d.g); d.m.canvasRenderer.SetAlpha(d.g); } float o = (.84f + .16f * d.g) * (1 - .07f * d.b); d.r.localScale = new Vector3(o, o, 1); if (d.g == 0) d.r.gameObject.SetActive(false);
            }
            float ha = !ac ? 0 : cp != null ? 1 : .5f; if (cubA != ha) { cubA = Mathf.MoveTowards(cubA, ha, dt * 8); cubZ.canvasRenderer.SetAlpha(cubA); cubH.canvasRenderer.SetAlpha(cubA); topZ.canvasRenderer.SetAlpha(cubA); if (cub.gameObject.activeSelf != cubA > 0) { cub.gameObject.SetActive(cubA > 0); top.gameObject.SetActive(cubA > 0); } }
            if (cubA <= 0) return; Vector2 m = cp != null ? merkez : new Vector2(Arayuz.dikey ? 86 : 100, Arayuz.dikey ? 92 : 96) * olc, k = cp != null ? Vector2.ClampMagnitude(cp.yer - merkez, R) : default; float c = R * 2 + 14, tc = 54 * olc; if (cub.sizeDelta.x != c) { cub.sizeDelta = new Vector2(c, c); top.sizeDelta = new Vector2(tc, tc); } if (cub.anchoredPosition != m) cub.anchoredPosition = m; if (top.anchoredPosition != m + k) top.anchoredPosition = m + k;
        }

        // ---- Deneme komutları: soyut parmaklar gerçek dokunuşla aynı yoldan geçer. Konum: düğme adı, ya da sol üstten birim (CSS pikseli), % ile oran, + − ile parmağın yerine göre.
        static bool Konum(string[] a, ref int i, Vector2 once, out Vector2 px)
        {
            px = default; string ad = a[i]; int no = Array.FindIndex(TANIM, q => q.ad == ad); if (no >= 0) { i++; var d = dg[no]; if (!d.acik || !Acik) { Debug.Log("[test] KALDI düğme görünmüyor: " + TANIM[no].ad); return false; } px = (new Vector2(alan.x + d.yer.x, d.yer.y) + Arayuz.dokunKok.offsetMin) * Arayuz.olcek; return true; }
            float S(string s, float tam, float o) { float v = Test.F(s.TrimEnd('%').TrimStart('+')); if (s.EndsWith("%")) v *= tam / 100; return s[0] == '+' || s[0] == '-' ? o + v : v; } float h = Screen.height / Arayuz.olcek; px = new Vector2(S(a[i], Screen.width / Arayuz.olcek, once.x / Arayuz.olcek), h - S(a[i + 1], h, h - once.y / Arayuz.olcek)) * Arayuz.olcek; i += 2; return true;
        }
        static Soyut SBas(int no, Vector2 px) { var s = new Soyut { no = no, px = px }; soyut.Add(s); return s; }
        static IEnumerator Git(Soyut s, Vector2 h, float sn) { var b = s.px; for (float t = 0; t < sn; t += Time.deltaTime) { s.px = Vector2.Lerp(b, h, t / sn); yield return null; } s.px = h; }
        static IEnumerator Bekle(float sn) { for (float t = 0; t < sn; t += Time.deltaTime) yield return null; }
        static IEnumerator DokunK(string[] a) { int i = 1; if (!Konum(a, ref i, default, out var px)) yield break; var s = SBas(90, px); yield return Bekle(i < a.Length ? Test.F(a[i]) : .1f); s.bitti = true; yield return null; yield return null; }
        static IEnumerator SurukleK(string[] a) { int i = 1; Konum(a, ref i, default, out var b); Konum(a, ref i, b, out var h); var s = SBas(91, b); yield return null; yield return null; yield return Git(s, h, Test.F(a[i])); if (i + 1 < a.Length) yield return Bekle(Test.F(a[i + 1])); s.bitti = true; yield return null; yield return null; }
        static IEnumerator ParmakK(string[] a)
        {
            int no = int.Parse(a[1]), i = 3; var s = soyut.Find(q => q.no == no); if (a[2] == "bas") { if (Konum(a, ref i, default, out var px)) SBas(no, px); } else if (s == null) Debug.Log("[test] KALDI parmak yok " + no); else if (a[2] == "git") { if (Konum(a, ref i, s.px, out var px)) yield return Git(s, px, i < a.Length ? Test.F(a[i]) : 0); } else { s.bitti = true; s.iptal = a[2] == "iptal"; } yield return null; yield return null;
        }
        static void Komutlar()
        {
            Test.EkleSira("dokun", DokunK);       // dokun gaz 2 · dokun 120 300 0.1
            Test.EkleSira("surukle", SurukleK);   // surukle x0 y0 x1 y1 sn [sonunda bekleme sn]
            Test.EkleSira("parmak", ParmakK);     // parmak 1 bas gaz · parmak 1 git teker 0.2 · parmak 1 git +0 -60 0.1 · parmak 1 kalk · parmak 1 iptal (beklemeden döner, birden çok parmak için)
            Test.Ekle("ekrandondu", a => { boy = default; EkranDegisti(); }); Test.Deger("parmak", () => dn); Test.Deger("altpay", () => altPay);
        }
    }
}
