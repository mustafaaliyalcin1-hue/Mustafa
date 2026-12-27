using System;
using System.Collections;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace Mahalle
{
    public enum Tus { Etk, Bin, Kam, Tel, Harita, Korna, Tokat, Kacin, Zipla, Geri, Onay, Soz, Silah, Radyo, Hareket }
    /// Son kullanılan giriş aygıtı.
    public enum Aygit { Klavye, Dokunma, Kumanda }

    /// Klavye, fare, dokunma ve kumanda tek yerde toplanır. Başka hiçbir dosya UnityEngine.Input okumaz.
    public static class Girdi
    {
        public static Vector2 yon, bak;             // yon: x sağ, y ileri (−1..1) · bak: bu karedeki bakış farkı (radyan; x sağa +, y aşağı +)
        public static float gaz, fren;              // 0..1
        public static bool kos, teker, drift, denSol, denSag, mobil;   // denSol/denSag: tepside sola/sağa, tek tekerde geriye/öne ağırlık verme
        public static bool ates, nisan, sAtes, sNisan;   // silah: tetik basılı, nişan basılı
        public static int rakam;                    // bu karede basılan 1–9, yoksa 0
        public static Aygit aygit;                  // değişince (mobil ile birlikte) "girdiDegisti" olayı yayılır
        // Deneme betiği bunları doldurur; klavye, dokunma ve kumandayla birleşir.
        public static Vector2 sYon; public static float sGaz, sFren; public static bool sKos, sTeker, sDrift, sDenSol, sDenSag;
        public static Action oto;                   // deneme sürücüsü: her karede çağrılır, alanları doğrudan yazabilir
        public static float saat;                   // Girdi'nin saati: duraklatınca da akar
        const float FARE = .05f; const int OYUN = 1 << (int)Tus.Bin | 1 << (int)Tus.Zipla | 1 << (int)Tus.Tokat | 1 << (int)Tus.Korna | 1 << (int)Tus.Kacin | 1 << (int)Tus.Soz | 1 << (int)Tus.Silah | 1 << (int)Tus.Radyo | 1 << (int)Tus.Hareket;
        static int bas, olu; static bool cift; static float geriSus;   // cift: kumandada A hem Etk hem Onay sayılır, biri kullanılınca ikisi de biter
        static readonly (KeyCode k, Tus t)[] TEK = { (KeyCode.E, Tus.Etk), (KeyCode.F, Tus.Bin), (KeyCode.V, Tus.Kam), (KeyCode.T, Tus.Tel), (KeyCode.Tab, Tus.Tel), (KeyCode.M, Tus.Harita), (KeyCode.H, Tus.Korna), (KeyCode.J, Tus.Tokat), (KeyCode.K, Tus.Kacin), (KeyCode.C, Tus.Soz), (KeyCode.G, Tus.Silah), (KeyCode.B, Tus.Radyo), (KeyCode.N, Tus.Hareket), (KeyCode.Escape, Tus.Geri), (KeyCode.Return, Tus.Onay), (KeyCode.KeypadEnter, Tus.Onay) };
        static readonly KeyCode[] TUT = { KeyCode.W, KeyCode.UpArrow, KeyCode.S, KeyCode.DownArrow, KeyCode.A, KeyCode.LeftArrow, KeyCode.D, KeyCode.RightArrow, KeyCode.LeftShift, KeyCode.RightShift, KeyCode.Space, KeyCode.Q, KeyCode.R };
        const int W = 3, S = 12, A = 48, D = 192, SH = 768, BO = 1024, Q = 2048, R = 4096;

        public static void Kur()
        {
            mobil = Kopru.Dokunmatik(); aygit = mobil ? Aygit.Dokunma : Aygit.Klavye; Input.simulateMouseWithTouches = false; Input.multiTouchEnabled = true; KumandaGiris.Kur();
            Application.focusChanged += v => { if (!v) Sifirla(!Test.betik); }; Olay.Dinle("oyunBasladi", () => Sifirla(false)); Komutlar();
        }
        /// Tuşa bu karede basıldıysa true döner ve basışı tüketir.
        public static bool Bas(Tus t) { int b = 1 << (int)t; if ((bas & b) == 0) return false; bas &= ~b; if (cift && (t == Tus.Etk || t == Tus.Onay)) bas &= ~(1 << (int)Tus.Etk | 1 << (int)Tus.Onay); return true; }
        public static bool Bakti(Tus t) => (bas & 1 << (int)t) != 0;
        public static void Ver(Tus t) => bas |= 1 << (int)t;
        /// Kumandadaki A: etkileşim ve onay birlikte.
        public static void VerA() { Ver(Tus.Etk); Ver(Tus.Onay); cift = true; }

        static readonly string[] KL = { "E", "F", "V", "T", "M", "H", "J", "K", "Boşluk", "Esc", "Enter", "C", "G", "B", "N" }, XB = { "A", "Y", "R3", "Select", "Yukarı", "L3", "X", "B", "LB", "B", "A", "Aşağı", "Sağ", "Sol", "Sol" }, PS = { "Çarpı", "Üçgen", "R3", "Share", "Yukarı", "L3", "Kare", "Yuvarlak", "L1", "Yuvarlak", "Çarpı", "Aşağı", "Sağ", "Sol", "Sol" };
        static readonly string[] EY = { "yuru", "bak", "gaz", "fren", "kos", "teker", "drift", "denge" }, EKL = { "WASD", "Fare", "W", "S", "Shift", "Shift", "Boşluk", "Q/R" }, EXB = { "Sol çubuk", "Sağ çubuk", "RT", "LT", "RB", "RB", "LB", "LB/RB" }, EPS = { "Sol çubuk", "Sağ çubuk", "R2", "L2", "R1", "R1", "L1", "L1/R1" };
        /// Düğme yazılarında gösterilecek tuş adı ("E", kumandada "A", PlayStation'da "Çarpı"). Dokunmatikte boş.
        public static string TusAd(Tus t) => mobil ? "" : (aygit == Aygit.Kumanda ? KumandaGiris.ps ? PS : XB : KL)[(int)t];
        /// Basılı tutulan eylemin tuş adı: yuru bak gaz fren kos teker drift denge. Dokunmatikte boş.
        public static string EylemAd(string e) { int i = mobil ? -1 : Array.IndexOf(EY, e); return i < 0 ? "" : (aygit == Aygit.Kumanda ? KumandaGiris.ps ? EPS : EXB : EKL)[i]; }
        public static void AygitSec(Aygit a) { if (a == aygit) return; aygit = a; mobil = a == Aygit.Dokunma; Cursor.visible = a != Aygit.Kumanda; Olay.Yay("girdiDegisti"); }
        /// Basılı her şeyi bırakır (odak kaybı, yeni oyun). O an basılı duran tuş, bırakılıp yeniden basılana kadar sayılmaz.
        public static void Sifirla(bool ekran = true)
        {
            olu = ~0; bas = rakam = 0; cift = suruk = false; if (ekran) { sYon = default; sGaz = sFren = 0; sKos = sTeker = sDrift = sDenSol = sDenSag = sAtes = sNisan = false; }
            Bosalt(); bak = default; Input.ResetInputAxes(); Dokunmatik.Sifirla(); KumandaGiris.Sifirla();
        }
        static void Bosalt() { yon = default; gaz = fren = 0; kos = teker = drift = denSol = denSag = ates = nisan = false; }

        public static void Adim(float dt)
        {
            saat += dt; bool ui = G.UiAcik || !G.basladi || Acilis.acik; Dokunmatik.Oku(dt); KumandaGiris.Oku(dt, ui); var liste = KumandaGiris.liste;
            if (Input.anyKeyDown)
            {
                for (int i = 0; i < TEK.Length; i++) if (Input.GetKeyDown(TEK[i].k)) Ver(TEK[i].t); if (Input.GetKeyDown(KeyCode.Space)) Ver(ui ? Tus.Onay : Tus.Zipla);
                for (int i = 1; i <= 9; i++) if (Input.GetKeyDown(KeyCode.Alpha0 + i) || Input.GetKeyDown(KeyCode.Keypad0 + i)) rakam = i;
                if (ui && liste == default) { float N(KeyCode k) => Input.GetKeyDown(k) ? 1 : 0; liste = new Vector2(N(KeyCode.RightArrow) - N(KeyCode.LeftArrow), N(KeyCode.UpArrow) - N(KeyCode.DownArrow)); }
                if (!KumandaGiris.basti && saat - Dokunmatik.son > 1.2f) AygitSec(Aygit.Klavye);
            }
            int m = 0; for (int i = 0; i < TUT.Length; i++) { bool b = Input.GetKey(TUT[i]); if (!b || Input.GetKeyDown(TUT[i])) olu &= ~(1 << i); if (b && (olu & 1 << i) == 0) m |= 1 << i; }
            float K(int a) => (m & a) != 0 ? 1 : 0;
            yon = Vector2.ClampMagnitude(new Vector2(K(D) - K(A), K(W) - K(S)) + sYon + Dokunmatik.yon + KumandaGiris.yon, 1); gaz = Mathf.Max(Mathf.Max(K(W), sGaz), Mathf.Max(Dokunmatik.gaz, KumandaGiris.gaz)); fren = Mathf.Max(Mathf.Max(K(S), sFren), Mathf.Max(Dokunmatik.fren, KumandaGiris.fren));
            bool sh = (m & SH) != 0; kos = sh || sKos || Dokunmatik.kos || KumandaGiris.kos; teker = sh || sTeker || Dokunmatik.teker || KumandaGiris.teker; drift = (m & BO) != 0 || sDrift || Dokunmatik.drift || KumandaGiris.drift; denSol = (m & Q) != 0 || sDenSol || Dokunmatik.denSol || KumandaGiris.denSol; denSag = (m & R) != 0 || sDenSag || Dokunmatik.denSag || KumandaGiris.denSag;
            Fare(dt); ates = sAtes || Dokunmatik.ates || KumandaGiris.ates || Input.GetKey(KeyCode.J) || kilitli && Input.GetMouseButton(0); nisan = sNisan || KumandaGiris.nisan || Input.GetKey(KeyCode.K) || kilitli && Input.GetMouseButton(1); if (kilitli && Silah.Acik && Input.mouseScrollDelta.y != 0) Silah.Sira(Input.mouseScrollDelta.y > 0 ? -1 : 1); bak += Dokunmatik.bak + KumandaGiris.bak; Secici.Adim(dt, ui, liste); if (ui && Bakti(Tus.Onay) && Secici.Tikla()) bas &= ~(1 << (int)Tus.Etk | 1 << (int)Tus.Onay);
            oto?.Invoke(); if (saat < geriSus) bas &= ~(1 << (int)Tus.Geri);
            if (!G.OyuncuOzgur) { Bosalt(); bas &= ~OYUN; if (G.UiAcik) bak = default; }
        }
        public static void KareSonu() { bas = rakam = 0; cift = false; bak = default; }

        // ---- Fare: oyuna tıklayınca imleç kilitlenir; pencere açılınca bırakılır, kapanınca geri alınır. Tarayıcı izin vermezse sürükleyerek bakılır.
        static bool iste, kilitli, suruk, serbestti, atladi; static int yoksay, deneme = 99; static float denemeT, birakT, fareOrt, fareTop;
        public static void FareBirak() { Cursor.lockState = CursorLockMode.None; Cursor.visible = aygit != Aygit.Kumanda; Kopru.Imlec(false); kilitli = false; birakT = saat + .3f; }
#if UNITY_WEBGL && !UNITY_EDITOR
        [DllImport("__Internal")] static extern int emscripten_get_pointerlock_status(byte[] d); static readonly byte[] kd = new byte[512];
        static bool GercekKilit() { emscripten_get_pointerlock_status(kd); return kd[0] != 0; }   // Cursor.lockState, tarayıcı kilidi Esc ile bozsa da "kilitli" kalabilir
#else
        static bool GercekKilit() => Cursor.lockState == CursorLockMode.Locked;
#endif
        static void Fare(float dt)
        {
            var f = new Vector2(Input.GetAxisRaw("Mouse X"), -Input.GetAxisRaw("Mouse Y")); float b = f.magnitude;
            if (saat - Dokunmatik.son < 1.2f) fareTop = 0; else if ((fareTop = Mathf.Max(0, fareTop + b - dt * 3)) > 3) { fareTop = 0; AygitSec(Aygit.Klavye); Secici.Kapat(); }
            if (yoksay > 0) { yoksay--; f = default; } else if (b > 12 && b > fareOrt * 8 && !atladi) { atladi = true; f = default; } else atladi = false; fareOrt = Mathf.Lerp(fareOrt, Mathf.Min(b, 40), .25f);   // tek karelik sıçrama atılır
            if (mobil) { if (kilitli) FareBirak(); suruk = serbestti = false; return; }
            bool gercek = GercekKilit(), serbest = G.basladi && !G.UiAcik && !Acilis.acik;
            if (kilitli != gercek) { kilitli = gercek; yoksay = 3; f = default; if (!gercek) { deneme = 99; Cursor.lockState = CursorLockMode.None; if (serbest && G.OyuncuOzgur && saat > birakT) { geriSus = saat + .4f; Acilis.Duraklat(); } } }   // Esc: tarayıcı tuşu göndermeden kilidi bozar
            if (!serbest || G.UiAcik) { if (kilitli) FareBirak(); suruk = serbestti = false; return; }
            if (!serbestti) { serbestti = true; if (iste) { deneme = 0; denemeT = saat; } }
            bool sl = Input.GetMouseButtonDown(0), sg = Input.GetMouseButtonDown(1);
            if (kilitli) { if (sl) Ver(Tus.Tokat); if (sg) Ver(Tus.Kacin); } else if ((sl || sg) && G.OyuncuOzgur && !Dokunmatik.ArayuzUstunde(Input.mousePosition)) { suruk = true; if (sl) { iste = true; deneme = 0; denemeT = saat; } }
            if (suruk && !Input.GetMouseButton(0) && !Input.GetMouseButton(1)) suruk = false;
            if (!kilitli && deneme <= 5 && saat >= denemeT) { bool son = deneme == 5; deneme = son ? 99 : deneme + 1; denemeT = saat + .3f; Cursor.lockState = son ? CursorLockMode.None : CursorLockMode.Locked; if (!son) Kopru.Imlec(true); }
            if (kilitli || suruk) bak += f * (FARE * G.ayar.hassas);
        }

        // ---- Deneme komutları
        static Pencere dp; static int dSecim;
        static void Komutlar()
        {
            Test.Ekle("odak", a => { if (a[1] == "0") Sifirla(true); });   // odak 0 → pencere odağı kaybetmiş gibi
            Test.Ekle("girdi", a => Debug.Log($"[girdi] aygıt {aygit} yön {yon} gaz {gaz} fren {fren} koş {kos} teker {teker} drift {drift} denge {denSol}/{denSag} | kilit {Cursor.lockState}/{kilitli} fare {Input.GetAxisRaw("Mouse X")},{Input.GetAxisRaw("Mouse Y")} yer {Input.mousePosition} | parmak {Input.touchCount} | kumanda {KumandaGiris.bagli} | ekran {Screen.width}x{Screen.height} birim {Arayuz.boyut}"));
            Test.Ekle("denpencere", a => { if (a[1] == "1") { dp = Arayuz.PencereAc("Deneme"); for (int i = 1; i <= 3; i++) { int q = i; Arayuz.Dugme(dp.ic, "Seçenek " + i, () => dSecim = q); } dp.Yenile(); } else dp?.Kapat(); });
            Test.Ekle("dendurum", a => { Kavga.aktif = a[1] == "kavga"; G.isAdi = a[1] == "cay" ? "cay" : null; Motor.teker = a[1] == "teker" ? .5f : 0; });   // dendurum kavga|cay|teker|bos: düğme düzenlerini göstermek için
            Test.Deger("g_hepsi", () => yon.magnitude + gaz + fren + (kos ? 1 : 0) + (teker ? 1 : 0) + (drift ? 1 : 0) + (denSol ? 1 : 0) + (denSag ? 1 : 0)); Test.Deger("g_yon", () => yon.magnitude); Test.Deger("g_yonx", () => yon.x); Test.Deger("g_yony", () => yon.y); Test.Deger("g_gaz", () => gaz); Test.Deger("g_fren", () => fren); Test.Deger("g_kos", () => kos ? 1 : 0);
            Test.Deger("g_teker", () => teker ? 1 : 0); Test.Deger("g_drift", () => drift ? 1 : 0); Test.Deger("g_densol", () => denSol ? 1 : 0); Test.Deger("g_densag", () => denSag ? 1 : 0); Test.Deger("mobil", () => mobil ? 1 : 0); Test.Deger("aygit", () => (int)aygit); Test.Deger("den_secim", () => dSecim); Test.Deger("yaw", () => Kamera.yaw); Test.Deger("fkilit", () => kilitli ? 1 : 0); Test.Ekle("kilitboz", a => Cursor.lockState = CursorLockMode.None);   // kilitboz: tarayıcı kilidi kendiliğinden bozmuş gibi
        }
    }

    /// Oyun kumandası (Xbox/PlayStation standart düzen). Tarayıcıda W3C düzeni doğrudan okunur, tetikler analogdur; masaüstünde InputManager'daki k1–k10 eksenleri.
    public static class KumandaGiris
    {
        const int A = 1, B = 2, X = 4, Y = 8, LB = 16, RB = 32, LT = 64, RT = 128, SEC = 256, START = 512, L3 = 1024, R3 = 2048, YUK = 4096, ASA = 8192, SOL = 16384, SAG = 32768;
        static readonly string[] AD = { "a", "b", "x", "y", "lb", "rb", "lt", "rt", "sec", "start", "l3", "r3", "yuk", "asa", "sol", "sag" }, EK = { "solx", "soly", "sagx", "sagy" };
        public static bool bagli, ps, basti; public static Vector2 yon, bak, liste; public static float gaz, fren, kaydir; public static bool kos, teker, drift, denSol, denSag, ates, nisan;
        static Vector2 sol, sag, sonSol, sonSag, ySol, ySag, sonListe; static float lt, rt, ara; static int d, od; static bool kosKilit, sahte; static int sahteD; static readonly float[] sahteE = new float[6];

        public static void Kur() { Baslat(); Test.EkleSira("kumanda", Dene); }
        public static void Sifirla() { ySol = ySag = default; kosKilit = false; d = ~0; }
        static Vector2 Ic(Vector2 v) { float m = v.magnitude; return m < .17f ? default : v / m * Mathf.Clamp01((m - .17f) / .76f); }   // yuvarlak ölü bölge
        static bool PsMi(string s) { s = s.ToLowerInvariant(); return s.Contains("054c") || s.Contains("sony") || s.Contains("dualsense") || s.Contains("dualshock") || s.Contains("playstation") || s.Contains("wireless controller") && !s.Contains("xbox"); }
        public static void Oku(float dt, bool ui)
        {
            od = d; d = 0; sol = sag = yon = bak = liste = default; lt = rt = gaz = fren = kaydir = 0; kos = teker = drift = denSol = denSag = basti = ates = nisan = false;
            bool v = Application.isFocused && Ham(dt); if (sahte) { v = true; d |= sahteD; sol += new Vector2(sahteE[0], sahteE[1]); sag += new Vector2(sahteE[2], sahteE[3]); lt = Mathf.Max(lt, sahteE[4]); rt = Mathf.Max(rt, sahteE[5]); }
            if (!v) { if (bagli && Application.isFocused) { bagli = false; if (Girdi.aygit == Aygit.Kumanda && G.OyuncuOzgur) Acilis.Duraklat(); } return; }   // kumanda koparsa oyun durur
            bagli = true; if (lt < .06f) lt = 0; if (rt < .06f) rt = 0; if (lt > .5f) d |= LT; if (rt > .5f) d |= RT; sol = Ic(sol); sag = Ic(sag); int y = d & ~od; basti = y != 0;
            if (basti || (sol - sonSol).sqrMagnitude > .004f || (sag - sonSag).sqrMagnitude > .004f) Girdi.AygitSec(Aygit.Kumanda); sonSol = sol; sonSag = sag; if (Girdi.aygit != Aygit.Kumanda) return; bool H(int b) => (d & b) != 0; bool N(int b) => (y & b) != 0;
            if (N(A)) Girdi.VerA(); if (N(START)) Girdi.Ver(Tus.Geri); if (N(SEC)) Girdi.Ver(Tus.Tel);
            if (ui)
            {
                var h = new Vector2((H(SAG) ? 1 : 0) - (H(SOL) ? 1 : 0), (H(YUK) ? 1 : 0) - (H(ASA) ? 1 : 0)); if (h == default && sol.magnitude > .6f) h = Mathf.Abs(sol.x) > Mathf.Abs(sol.y) ? new Vector2(Mathf.Sign(sol.x), 0) : new Vector2(0, Mathf.Sign(sol.y));
                if (h == default) sonListe = h; else if (h != sonListe) { liste = sonListe = h; ara = .38f; } else if ((ara -= dt) <= 0) { liste = h; ara = .13f; } if (N(B)) Girdi.Ver(Tus.Geri); kaydir = sag.y; ySol = ySag = default; return;
            }
            bool mo = Oyuncu.mod == Mod.Motor, cay = G.isAdi == "cay"; ySol = Vector2.Lerp(ySol, sol, 1 - Mathf.Exp(-dt * 24)); yon = ySol.sqrMagnitude < .0004f ? default : ySol; ySag = Vector2.Lerp(ySag, new Vector2(sag.x * Mathf.Abs(sag.x), sag.y * Mathf.Abs(sag.y)), 1 - Mathf.Exp(-dt * 18)); bak = new Vector2(ySag.x * 2.9f, -ySag.y * 1.9f) * (dt * G.ayar.hassas);
            if (N(R3)) Girdi.Ver(Tus.Kam); if (N(YUK)) Girdi.Ver(Tus.Harita); if (N(ASA)) Girdi.Ver(Tus.Soz); if (N(Y)) Girdi.Ver(Tus.Bin);
            if (mo) { if (N(SOL)) Girdi.Ver(Tus.Radyo); kosKilit = false; gaz = rt; fren = lt; teker = H(RB); drift = H(LB); if (N(L3 | B | ASA)) Girdi.Ver(Tus.Korna); if (Motor.teker > .15f) { denSol = yon.y < -.45f; denSag = yon.y > .45f; } }
            else if (Balik.Aktif || Bilek.Aktif || Oyuncak.Sabit) { ates = H(X | A); if (N(X | A)) Girdi.Ver(Tus.Tokat); if (N(B | Y)) Girdi.Ver(Tus.Etk); }
            else if (Mac.Aktif) { kos = rt > .4f || H(RB); ates = H(X | A); if (N(X | A)) Girdi.Ver(Tus.Tokat); if (N(B | Y)) Girdi.Ver(Tus.Kacin); }
            else if (Silah.Acik) { if (N(L3)) kosKilit = !kosKilit; kos = kosKilit || H(RB); ates = rt > .4f || H(X); nisan = lt > .4f; if (N(RT | X)) Girdi.Ver(Tus.Tokat); if (N(SAG)) Girdi.Ver(Tus.Silah); if (N(LB) || N(A) && Kisiler.etkin == null) Girdi.Ver(Tus.Zipla); }
            else { if (N(SOL)) Girdi.Ver(Tus.Hareket); if (N(SAG)) Girdi.Ver(Tus.Silah); if (N(L3)) kosKilit = !kosKilit; kos = rt > .4f || kosKilit || !cay && H(RB); if (cay) { denSol = H(LB); denSag = H(RB); } else if (N(LB) || N(A) && Kisiler.etkin == null) Girdi.Ver(Tus.Zipla); if (N(X)) Girdi.Ver(Tus.Tokat); if (N(B)) Girdi.Ver(Tus.Kacin); }
        }
#if UNITY_WEBGL && !UNITY_EDITOR
        [DllImport("__Internal")] static extern int emscripten_sample_gamepad_data(); [DllImport("__Internal")] static extern int emscripten_get_num_gamepads(); [DllImport("__Internal")] static extern int emscripten_get_gamepad_status(int i, byte[] d);
        static readonly byte[] ham = new byte[1600]; static int secili = -1; static float bekle;   // EmscriptenGamepadEvent: 8 eksen sayısı, 12 düğme sayısı, 16 eksenler, 528 analog, 1040 dijital, 1304 ad
        static void Baslat() { }
        static bool Ham(float dt)
        {
            if (!bagli && (bekle -= dt) > 0) return false; bekle = .5f; if (emscripten_sample_gamepad_data() != 0) return false; int n = Mathf.Min(4, emscripten_get_num_gamepads()), s = -1;
            for (int i = 0; i < n; i++) { if (emscripten_get_gamepad_status(i, ham) != 0) continue; if (s < 0 || i == secili) s = i; for (int q = 0; q < 12; q++) if (BitConverter.ToInt32(ham, 1040 + q * 4) != 0) { s = secili = i; break; } }
            if (s < 0 || emscripten_get_gamepad_status(s, ham) != 0) { secili = -1; return false; } if (!bagli || s != secili) { secili = s; int u = 0; while (u < 63 && ham[1304 + u] != 0) u++; ps = PsMi(System.Text.Encoding.UTF8.GetString(ham, 1304, u)); }
            float E(int i) => (float)BitConverter.ToDouble(ham, 16 + i * 8); sol = new Vector2(E(0), -E(1)); if (BitConverter.ToInt32(ham, 8) >= 4) sag = new Vector2(E(2), -E(3)); for (int i = 0; i < 16; i++) if (i != 6 && i != 7 && BitConverter.ToInt32(ham, 1040 + i * 4) != 0) d |= 1 << i;
            lt = Mathf.Max((float)BitConverter.ToDouble(ham, 528 + 48), BitConverter.ToInt32(ham, 1040 + 24) != 0 ? 1 : 0); rt = Mathf.Max((float)BitConverter.ToDouble(ham, 528 + 56), BitConverter.ToInt32(ham, 1040 + 28) != 0 ? 1 : 0); return true;
        }
#else
        static readonly string[] KE = { "k1", "k2", "k3", "k4", "k5", "k6", "k7", "k8", "k9", "k10" }; static readonly int[] LIN = { A, B, X, Y, LB, RB, SEC, START, 0, L3, R3 }, WIN = { A, B, X, Y, LB, RB, SEC, START, L3, R3, 0 };
        static bool eksen, var_, ltN, rtN; static float sor;
        static void Baslat() { try { foreach (var k in KE) Input.GetAxisRaw(k); eksen = true; } catch (ArgumentException) { eksen = false; } }   // eksenler InputManager.asset'te
        static float Tetik(float v, ref bool n) { if (v < -.5f) n = true; return n ? (v + 1) / 2 : v; }
        static bool Ham(float dt)
        {
            if ((sor -= dt) <= 0) { sor = 2; string ad = null; foreach (var s in Input.GetJoystickNames()) if (!string.IsNullOrEmpty(s)) { ad = s; break; } var_ = ad != null; if (var_) ps = PsMi(ad); } if (!var_) return false;
            bool win = Application.platform == RuntimePlatform.WindowsPlayer || Application.platform == RuntimePlatform.WindowsEditor; var t = win ? WIN : LIN; for (int i = 0; i < t.Length; i++) if (Input.GetKey(KeyCode.JoystickButton0 + i)) d |= t[i]; if (!eksen) return true; float E(int i) => Input.GetAxisRaw(KE[i - 1]);
            sol = new Vector2(E(1), -E(2)); sag = new Vector2(E(4), -E(5)); lt = Tetik(E(win ? 9 : 3), ref ltN); rt = Tetik(E(win ? 10 : 6), ref rtN); float dx = E(win ? 6 : 7), dy = win ? E(7) : -E(8); if (dx > .5f) d |= SAG; if (dx < -.5f) d |= SOL; if (dy > .5f) d |= YUK; if (dy < -.5f) d |= ASA; return true;
        }
#endif
        /// kumanda <düğme|çubuk> <değer> [sn] · kumanda birak: takılı kumanda olmadan sınar. Süre verilmezse basılı kalır.
        static IEnumerator Dene(string[] a)
        {
            if (a[1] == "birak") { sahteD = 0; Array.Clear(sahteE, 0, 6); yield return null; sahte = bagli = false; yield break; } sahte = true; float v = a.Length > 2 ? Test.F(a[2]) : 1, sn = a.Length > 3 ? Test.F(a[3]) : a.Length > 2 ? 0 : .1f; int i = Array.IndexOf(AD, a[1]), e = i == 6 ? 4 : i == 7 ? 5 : Array.IndexOf(EK, a[1]);
            if (e >= 0) sahteE[e] = v; else if (i >= 0) sahteD = v > 0 ? sahteD | 1 << i : sahteD & ~(1 << i); else { Debug.LogError("[test] kumandada yok: " + a[1]); yield break; } if (sn <= 0) yield break; for (float t = 0; t < sn; t += Time.deltaTime) yield return null; if (e >= 0) sahteE[e] = 0; else sahteD &= ~(1 << i); yield return null;
        }
    }

    /// Kumanda ve ok tuşlarıyla arayüzde gezinme: seçili düğmenin çevresine çerçeve çizer; A / Enter tıklar. Bütün pencere, konuşma ve menülerde kendiliğinden çalışır.
    public static class Secici
    {
        static Selectable sec; static RectTransform cer; static bool acik; static float ara; static Selectable[] l = new Selectable[128]; static readonly Vector3[] ks = new Vector3[4]; static readonly List<RaycastResult> vur = new List<RaycastResult>(); static PointerEventData ped;
        static bool Ekransiz => SystemInfo.graphicsDeviceType == UnityEngine.Rendering.GraphicsDeviceType.Null;
        static Rect Alan(Transform t) { ((RectTransform)t).GetWorldCorners(ks); return Rect.MinMaxRect(ks[0].x, ks[0].y, ks[2].x, ks[2].y); }
        static bool Vurur(Vector2 px, Transform t) { if (Ekransiz) return true; ped.position = px; vur.Clear(); EventSystem.current.RaycastAll(ped, vur); return vur.Count > 0 && vur[0].gameObject.transform.IsChildOf(t); }
        static bool Uygun(Selectable s)
        {
            if (s == null || !s.IsActive() || !s.IsInteractable() || s.transition == Selectable.Transition.None) return false; var o = Alan(s.transform).center; var k = s.GetComponentInParent<ScrollRect>(); if (k != null) { var a = Alan(k.transform); if (!a.Contains(o)) return Vurur(a.center, k.transform); } return Vurur(o, s.transform);
        }
        static int Topla() { int n = Selectable.allSelectableCount; if (n > l.Length) l = new Selectable[n * 2]; return Selectable.AllSelectablesNoAlloc(l); }
        static void Varsayilan() { sec = null; float en = float.MaxValue, k = 60 * Arayuz.olcek; int n = Topla(); for (int i = 0; i < n; i++) { if (!Uygun(l[i])) continue; var a = Alan(l[i].transform); float p = a.center.x - a.center.y * 4 + (a.width < k && a.height < k ? 1e5f : 0); if (p < en) { en = p; sec = l[i]; } } }   // en üstteki; kapatma çarpısı en son
        static void Git(Vector2 h)
        {
            if (!Uygun(sec)) { Varsayilan(); return; } if (h.x != 0 && sec is Slider s) { s.value += h.x * (s.maxValue - s.minValue) * .05f; return; } var a = Alan(sec.transform); Selectable y = null; float en = float.MaxValue; int n = Topla();
            for (int i = 0; i < n; i++) { if (l[i] == sec || !Uygun(l[i])) continue; var b = Alan(l[i].transform); var f = b.center - a.center; float il = Vector2.Dot(f, h), yn = h.x != 0 ? Mathf.Abs(f.y) : Mathf.Abs(f.x), ort = h.x != 0 ? (a.height + b.height) / 2 : (a.width + b.width) / 2; if (il < 6) continue; float p = il + Mathf.Max(0, yn - ort) * 3 + yn * .15f; if (p < en) { en = p; y = l[i]; } }
            if (y != null) { sec = y; Ses.Cal("tik", .5f); }
        }
        static ScrollRect Kaydirak() => sec != null ? sec.GetComponentInParent<ScrollRect>() : null;
        static void Goster() { var k = Kaydirak(); if (k == null || k.content == null) return; var v = Alan(k.transform); var a = Alan(sec.transform); float p = 10 * Arayuz.olcek, d = a.yMin < v.yMin + p ? v.yMin + p - a.yMin : a.yMax > v.yMax - p ? v.yMax - p - a.yMax : 0; if (d != 0) k.content.anchoredPosition += new Vector2(0, d / Arayuz.olcek); }
        public static void Kapat() { acik = false; if (cer != null && cer.gameObject.activeSelf) cer.gameObject.SetActive(false); }
        /// Seçili düğmeye tıklar; seçili yoksa false.
        public static bool Tikla() { if (!acik || sec == null || !Uygun(sec)) return false; ExecuteEvents.Execute(sec.gameObject, ped, ExecuteEvents.submitHandler); return true; }
        public static void Adim(float dt, bool ui, Vector2 h)
        {
            if (!ui || Girdi.mobil || EventSystem.current == null) { if (acik) Kapat(); sec = null; return; } if (ped == null) ped = new PointerEventData(EventSystem.current); if (h != default || Girdi.aygit == Aygit.Kumanda) acik = true; if (!acik) return;
            if ((ara -= dt) <= 0) { ara = .15f; if (!Uygun(sec)) Varsayilan(); } if (h != default) { Git(h); if (sec != null) Goster(); }
            float ky = KumandaGiris.kaydir; if (Mathf.Abs(ky) > .2f) { var k = Kaydirak(); if (k != null && k.content != null) { float fz = k.content.rect.height - ((RectTransform)k.transform).rect.height; if (fz > 1) k.verticalNormalizedPosition = Mathf.Clamp01(k.verticalNormalizedPosition + ky * dt * 900 / fz); } }
            if (cer == null) Ciz(); bool v = sec != null; if (cer.gameObject.activeSelf != v) cer.gameObject.SetActive(v); if (!v) return; cer.SetAsLastSibling(); var a = Alan(sec.transform); cer.position = a.center; cer.sizeDelta = a.size / Arayuz.olcek + new Vector2(10, 10);
        }
        static void Ciz()
        {
            const int N = 48; const float R = 14, K = 3.2f; var t = new Texture2D(N, N, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp }; var p = new Color32[N * N]; for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { float dx = Mathf.Max(R - x - .5f, x + .5f - (N - R), 0), dy = Mathf.Max(R - y - .5f, y + .5f - (N - R), 0), u = Mathf.Sqrt(dx * dx + dy * dy); if (dx == 0 && dy == 0) u = Mathf.Max(Mathf.Max(R - Mathf.Min(x + .5f, N - x - .5f), R - Mathf.Min(y + .5f, N - y - .5f)), 0); p[y * N + x] = new Color32(255, 255, 255, (byte)(Mathf.Clamp01(R - u + .5f) * Mathf.Clamp01(u - (R - K) + .5f) * 255)); }
            t.SetPixels32(p); t.Apply(); cer = Arayuz.Kutu(Arayuz.tuval, "Secici"); cer.anchorMin = cer.anchorMax = cer.pivot = new Vector2(.5f, .5f); var i = cer.gameObject.AddComponent<Image>(); i.sprite = Sprite.Create(t, new Rect(0, 0, N, N), new Vector2(.5f, .5f), 100, 0, SpriteMeshType.FullRect, new Vector4(16, 16, 16, 16)); i.type = Image.Type.Sliced; i.fillCenter = false; i.color = Arayuz.CAY; i.raycastTarget = false;
        }
    }
}
