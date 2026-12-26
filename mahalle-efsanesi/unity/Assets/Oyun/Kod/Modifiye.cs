using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace Mahalle
{
    [Serializable] public class KModifiye { public int harcanan, bakGun, tirasGun, tiras; }

    /// Sahnedeki şeyi parmakla/fareyle çevirme yüzeyi.
    public sealed class SergiYuzey : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IDragHandler
    {
        public Sergi s;
        public void OnPointerDown(PointerEventData e) => s.Tut(true);
        public void OnPointerUp(PointerEventData e) => s.Tut(false);
        public void OnDrag(PointerEventData e) => s.Cevir(e.delta.x / Arayuz.olcek);
    }

    /// Atölye ile berberin ortak ekranı: solda (dik telefonda üstte) çevrilen model, yanında sekmeli kâğıt tezgâh.
    /// Boşluğa sürükle: çevir · 1–9: sekme, aynı sayı: sonraki seçenek · Enter/E: al · Esc: vazgeç.
    public sealed class Sergi
    {
        public sealed class Sekme { public string ikon, ad; public int cok; public Func<int> dolu; public Func<Color32?> renk; }
        public struct Hucre { public string ad, alt; public int? renk; public bool secili, takili, kilit; }
        public readonly Pencere p; public int secili; public float aci, hedef, gorH = 1; static bool ogrendi;
        readonly string ad; readonly Sekme[] sek; readonly Action ciz; readonly Action<int> sekmede; RectTransform panel, sekK, govde, dip, ipucu; Text para; float hiz, gor, salla, en, boy, ipT = 7; bool tutuldu; int paraS;
        float E => gor * gor * (3 - 2 * gor);
        /// Ekranın panelce kapatılan payı (0..1): kamera modeli kalan boşluğun ortasına alır.
        public float SagPay => Arayuz.dikey ? 0 : (en + 24) / Arayuz.boyut.x * E;
        public float AltPay => Arayuz.dikey ? (boy + 14) / Arayuz.boyut.y * E : 0;

        public static bool acik;   // bir tezgâh ekranı açık: trafik kameranın önünden geçerken gizlenir
        public Sergi(string ad, Sekme[] sek, Action ciz, Action<int> sekmede, Action sonraki, Action onay, Action kapaninca)
        {
            this.ad = ad; this.sek = sek; this.ciz = ciz; this.sekmede = sekmede; G.mesgul++; Girdi.FareBirak(); var kok = Arayuz.Kutu(Arayuz.ekranKok, "Sergi"); Arayuz.Doldur(kok);
            var y = Arayuz.Kutu(kok, "Yuzey"); Arayuz.Doldur(y); var im = y.gameObject.AddComponent<Image>(); im.color = new Color(0, 0, 0, 0); y.gameObject.AddComponent<SergiYuzey>().s = this;
            p = new Pencere { kok = kok, g = kok.gameObject.AddComponent<CanvasGroup>(), kapatilir = true, gecis = 1 };   // gecis 1: açılışı ve boyu Arayuz değil bu sınıf yönetir
            acik = true; p.kapaninca = () => { acik = false; Arayuz.boyutDegisti -= Kur; kapaninca(); }; p.tus = t => { if (t == Tus.Geri) return false; if (gorH >= 1 && gor > .9f) onay(); return true; };
            p.rakam = r => { if (gorH < 1 || r > sek.Length) return; Ses.Cal("tik"); if (r - 1 == secili) sonraki(); else Sec(r - 1); }; Arayuz.pencereler.Add(p); Arayuz.boyutDegisti += Kur;
        }
        public void Tut(bool v) { tutuldu = v; if (v) hiz = 0; }
        public void Cevir(float px) { float d = px * -.0085f; aci += d; hedef = aci; hiz = Mathf.Lerp(hiz, d / Mathf.Max(.008f, Time.unscaledDeltaTime), .5f); ogrendi = true; }
        /// Modeli verilen açıya en kısa yoldan döndürür.
        public void Don(float a) { hiz = 0; hedef = aci + Harita.AciFark(aci, a); }
        public void Salla() { salla = 1; Ses.Cal("kotu", .5f); Kopru.Titret(25); }
        public void Sec(int i) { secili = i; sekmede(i); }

        public void Kur()
        {
            if (panel != null) UnityEngine.Object.Destroy(panel.gameObject); if (ipucu != null) UnityEngine.Object.Destroy(ipucu.gameObject); bool d = Arayuz.dikey, k = Arayuz.kisa; var a = Arayuz.alan;
            en = d ? Mathf.Min(a.x - 16, 480) : k ? 372 : 404; boy = Mathf.Min(a.y - 16, d ? 430 : k ? 374 : 470); var z = Arayuz.Panel(p.kok, Arayuz.KAGIT, 16, "Tezgah"); z.raycastTarget = true; panel = z.rectTransform; p.kutu = panel; Yerles();
            var b = Arayuz.Panel(panel, Arayuz.PET, 11, "Levha").rectTransform; UstSerit(b, 6, 6, 46); var t = Arayuz.Metin(b, ad, 17, Arayuz.KREM, Arayuz.baslik, TextAnchor.MiddleLeft); Arayuz.Doldur(t.rectTransform, 14, 0, 140, 0); t.horizontalOverflow = HorizontalWrapMode.Overflow; p.baslik = t;
            para = Arayuz.Metin(b, "", 17, Arayuz.SARI, Arayuz.kalin, TextAnchor.MiddleRight); Arayuz.Doldur(para.rectTransform, 120, 0, 56, 0); paraS = int.MinValue; var x = Arayuz.Dugme(b, null, p.Kapat, Dt.Normal, Ikon.kapat, null, 18); Arayuz.Yer((RectTransform)x.transform, 1, .5f, -1, 0, 44, 44);
            sekK = Arayuz.Kutu(panel, "Sekmeler"); UstSerit(sekK, 8, k ? 54 : 56, k ? 54 : 60); var yl = Arayuz.Yatay(sekK, 2); yl.childForceExpandHeight = true; govde = Arayuz.Kutu(panel, "Govde"); Arayuz.Doldur(govde, 16, k ? 114 : 128, 16, k ? 60 : 68); p.ic = govde; Arayuz.Dikey(govde, k ? 6 : 10); dip = Arayuz.Kutu(panel, "Dip"); Arayuz.Doldur(dip, 12, boy - (k ? 56 : 62), 12, k ? 8 : 12);
            if (!ogrendi && ipT > 0) { var i = Arayuz.Panel(p.kok, Arayuz.Sf(Arayuz.PET3, .82f), 15, "Ipucu"); ipucu = i.rectTransform; if (d) Arayuz.Yer(ipucu, .5f, 0, 0, boy + 20, 218, 32); else Arayuz.Yer(ipucu, 0, 0, (a.x - en - 24) / 2 - 109, 14, 218, 32); Arayuz.Yer(Arayuz.Simge(ipucu, Ikon.tekrar, 16, Arayuz.KREM).rectTransform, 0, .5f, 14, 0, 18, 18); var m = Arayuz.Metin(ipucu, "Sürükleyip çevirebilirsin", 15, Arayuz.KREM, null, TextAnchor.MiddleLeft); Arayuz.Doldur(m.rectTransform, 40, 0, 6, 0); }
            Yenile();
        }
        static void UstSerit(RectTransform r, float yan, float ust, float boy) { r.anchorMin = new Vector2(0, 1); r.anchorMax = Vector2.one; r.pivot = new Vector2(.5f, 1); r.offsetMin = new Vector2(yan, -ust - boy); r.offsetMax = new Vector2(-yan, -ust); }
        void Yerles() { if (panel == null) return; float e = E, q = Mathf.Sin(salla * 26) * salla * 7; if (Arayuz.dikey) Arayuz.Yer(panel, .5f, 0, q, 8 - (1 - e) * (boy + 20), en, boy); else Arayuz.Yer(panel, 1, .5f, -12 + (1 - e) * (en + 24) + q, 0, en, boy); }
        static void Bosalt(RectTransform r) { for (int i = r.childCount - 1; i >= 0; i--) { var c = r.GetChild(i); c.SetParent(null, false); UnityEngine.Object.Destroy(c.gameObject); } }
        /// İçeriği yeniden kurar (seçim ya da para değişince).
        public void Yenile() { if (panel == null) return; Bosalt(govde); Bosalt(dip); Bosalt(sekK); ciz(); for (int i = 0; i < sek.Length; i++) SekmeCiz(i); }
        void SekmeCiz(int i)
        {
            var q = sek[i]; bool s = i == secili, k = Arayuz.kisa; var z = Arayuz.Panel(sekK, s ? Arayuz.PET : new Color32(0, 0, 0, 0), 9, "Sekme"); Arayuz.Olcu(z, 0, -1, 1); Arayuz.Basilsin(z, () => Sec(i)); var r = z.rectTransform; Arayuz.Yer(Arayuz.Simge(r, q.ikon, 21, s ? Arayuz.KREM : Arayuz.PET).rectTransform, .5f, 1, 0, k ? -4 : -6, 24, 22);
            var t = Arayuz.Metin(r, q.ad, 14, s ? Arayuz.KREM : Arayuz.MUR, Arayuz.kalin, TextAnchor.MiddleCenter); t.horizontalOverflow = HorizontalWrapMode.Overflow; Arayuz.Yer(t.rectTransform, .5f, 1, 0, k ? -25 : -29, 60, 17); int n = q.dolu(); var rk = q.renk?.Invoke();
            for (int j = 0; j < q.cok; j++) { var o = Arayuz.Panel(r, j < n ? rk ?? (s ? Arayuz.SARI : Arayuz.PET) : s ? Arayuz.PET2 : Arayuz.H(0xd9c79d), 0, "Im"); o.sprite = Arayuz.Daire(); Arayuz.Yer(o.rectTransform, .5f, 0, (j - (q.cok - 1) / 2f) * 10, k ? 4 : 5, 7, 7); }
            if (!Girdi.mobil) Arayuz.Yer(Arayuz.Metin(r, (i + 1).ToString(), 14, s ? Arayuz.KREM : Arayuz.SOLUK).rectTransform, 0, 1, 5, -3, 12, 16);
        }

        // ---- Gövde parçaları (ciz içinden çağrılır)
        public void Ust(string sol, string sag, Color32? renk = null) { var k = Arayuz.Kutu(govde, "Ust"); Arayuz.Yatay(k, 8); Arayuz.Olcu(Arayuz.Metin(k, sol, 19, Arayuz.MUR, Arayuz.kalin, TextAnchor.MiddleLeft), -1, 24, 1); if (sag != null) Arayuz.Metin(k, sag, 15, renk ?? Arayuz.SOLUK, Arayuz.kalin, TextAnchor.MiddleRight).horizontalOverflow = HorizontalWrapMode.Overflow; }
        public void Hucreler(int n, int sutun, float yuk, Func<int, Hucre> f, Action<int> sec)
        {
            var k = Arayuz.Kutu(govde, "Hucreler"); var g = k.gameObject.AddComponent<GridLayoutGroup>(); g.cellSize = new Vector2(Mathf.Floor((en - 32 - 8 * (sutun - 1)) / sutun), yuk); g.spacing = new Vector2(8, 8); g.constraint = GridLayoutGroup.Constraint.FixedColumnCount; g.constraintCount = sutun;
            for (int i = 0; i < n; i++)
            {
                var h = f(i); int no = i; var z = Arayuz.Panel(k, h.renk.HasValue ? Arayuz.H(h.renk.Value) : h.secili ? Arayuz.PET : Arayuz.KAGIT2, 10, "Hucre"); Arayuz.Basilsin(z, () => sec(no)); var r = z.rectTransform; Color32 y = h.secili ? Arayuz.KREM : Arayuz.MUR;
                if (h.renk.HasValue) { if (h.secili) { Arayuz.Cerceve(r, Arayuz.KAGIT, 12, 1); Arayuz.Cerceve(r, Arayuz.MUR, 12, 4); } if (h.takili) { int v = h.renk.Value; bool acik = ((v >> 16) & 255) * 3 + ((v >> 8) & 255) * 6 + (v & 255) > 1300; Arayuz.Yer(Arayuz.Simge(r, Ikon.tamam, 20, acik ? Arayuz.MUR : Arayuz.KREM).rectTransform, .5f, .5f, 0, 0, 24, 24); } continue; }
                bool iki = h.alt != null; var t = Arayuz.Metin(r, h.ad, 16, y, Arayuz.kalin, TextAnchor.MiddleCenter); Arayuz.Doldur(t.rectTransform, 2, iki ? 4 : 0, 2, iki ? yuk / 2 - 2 : 0);
                if (iki) { var o = Arayuz.Kutu(r, "Alt"); Arayuz.Doldur(o, 2, yuk / 2 - 1, 2, 5); Arayuz.Yatay(o, 4, 0, 0, TextAnchor.MiddleCenter); string ik = h.takili ? Ikon.tamam : h.kilit ? Ikon.kilit : null; if (ik != null) Arayuz.Olcu(Arayuz.Simge(o, ik, 14, h.takili && !h.secili ? Arayuz.YES : y), 15, 15); Arayuz.Metin(o, h.alt, 15, h.secili ? Arayuz.SARI : Arayuz.SOLUK, Arayuz.kalin, TextAnchor.MiddleCenter).horizontalOverflow = HorizontalWrapMode.Overflow; }
            }
        }
        /// Etki çubuğu: önce koyu, kazanç yeşil. a, b: 0..1; yeni null ise tek değer.
        public void Cubuk(string yazi, string eski, string yeni, float a, float b)
        {
            var k = Arayuz.Kutu(govde, "Cubuk"); Arayuz.Dikey(k, 3); var s = Arayuz.Kutu(k, "Yazi"); Arayuz.Yatay(s, 5); Arayuz.Olcu(Arayuz.Metin(s, yazi, 15, Arayuz.SOLUK, null, TextAnchor.MiddleLeft), -1, 19, 1); Arayuz.Metin(s, eski, 15, yeni == null ? Arayuz.MUR : Arayuz.SOLUK, Arayuz.kalin, TextAnchor.MiddleRight).horizontalOverflow = HorizontalWrapMode.Overflow;
            if (yeni != null) { Arayuz.Olcu(Arayuz.Simge(s, Ikon.sag, 14, Arayuz.YES), 15, 15); Arayuz.Metin(s, yeni, 15, Arayuz.YES, Arayuz.kalin, TextAnchor.MiddleRight).horizontalOverflow = HorizontalWrapMode.Overflow; }
            var z = Arayuz.Panel(k, Arayuz.KAGIT2, 4, "Ray"); Arayuz.Olcu(z, -1, 8); void D(float o, Color32 c) { if (o <= 0) return; var q = Arayuz.Panel(z.transform, c, 4).rectTransform; q.anchorMin = Vector2.zero; q.anchorMax = new Vector2(Mathf.Clamp01(o), 1); q.offsetMin = q.offsetMax = Vector2.zero; } if (yeni != null) D(b, Arayuz.YES); D(a, Arayuz.PET);
        }
        public void Soz(string m) => Arayuz.Metin(govde, m, 15, Arayuz.SOLUK);
        /// Dipte yan yana iki düğme: solda sade, sağda ana.
        public void AltIki(string sol, bool solAcik, Action solFn, string sag, bool sagAcik, Action sagFn)
        {
            var a = Arayuz.Dugme(dip, sol, solFn, Dt.Normal, Ikon.oyna, null, 17); var r = (RectTransform)a.transform; r.anchorMin = Vector2.zero; r.anchorMax = new Vector2(.36f, 1); r.offsetMin = Vector2.zero; r.offsetMax = new Vector2(-4, 0); Arayuz.Kapali(a, !solAcik);
            var b = Arayuz.Dugme(dip, sag, sagFn, Dt.Ana, null, null, 17); r = (RectTransform)b.transform; r.anchorMin = new Vector2(.36f, 0); r.anchorMax = Vector2.one; r.offsetMin = new Vector2(4, 0); r.offsetMax = Vector2.zero; Arayuz.Kapali(b, !sagAcik);
        }
        /// Neden alınamıyor: okunaklı kutu.
        public void Neden(string ik, string m) { var z = Arayuz.Panel(govde, Arayuz.KAGIT2, 8, "Neden"); Arayuz.Yatay(z.rectTransform, 9, 10, 7); Arayuz.Olcu(Arayuz.Simge(z.transform, ik, 18, Arayuz.CAY2), 20, 20); Arayuz.Olcu(Arayuz.Metin(z.transform, m, 15, Arayuz.MUR, Arayuz.kalin), -1, -1, 1); }
        public void Alt(string yazi, string sag, bool acik, Action fn) { var b = Arayuz.Dugme(dip, yazi, fn, Dt.Ana, null, sag, 18); Arayuz.Doldur((RectTransform)b.transform); Arayuz.Kapali(b, !acik); }

        public void Adim(float dt)
        {
            if (!tutuldu) { hedef += hiz * dt; hiz *= Mathf.Exp(-dt * 3.2f); aci = Mathf.Lerp(aci, hedef, 1 - Mathf.Exp(-dt * 6)); } gor = Mathf.MoveTowards(gor, gorH, dt * 3.4f); salla = Mathf.MoveTowards(salla, 0, dt * 2.6f); Yerles();
            if (para != null && paraS != G.k.para) { paraS = G.k.para; para.text = G.Tl(paraS); } if (ipucu != null) { ipT -= dt; if (ogrendi || ipT <= 0 || gorH < 1) { UnityEngine.Object.Destroy(ipucu.gameObject); ipucu = null; } }
        }
        /// m çevresindeki en×boy (m) alanı, ekranın boş kalan yerine sığdırır. yan 0: kamera sokak (+z) tarafında.
        public static void Kadraj(Vector3 m, float en, float boy, float yan, float dik, float enCok, float fov, float sagPay, float altPay)
        {
            float th = Mathf.Tan(fov * .5f * Mathf.Deg2Rad), asp = Arayuz.boyut.x / Arayuz.boyut.y, d = Mathf.Clamp(Mathf.Max(boy / (2 * th * (1 - altPay)), en / (2 * th * asp * (1 - sagPay))), .85f, enCok), cd = Mathf.Cos(dik);
            var y = -new Vector3(Mathf.Sin(yan) * cd, Mathf.Sin(dik), Mathf.Cos(yan) * cd); var sag = Vector3.Cross(Vector3.up, y).normalized; var kay = sag * (sagPay * th * asp * d) - Vector3.Cross(y, sag) * (altPay * th * d); Kamera.Sahne(m - y * d + kay, m + kay, fov);
        }
    }

    /// Tezgâhın başına yürüyen usta: ekran açıkken orada çalışır, kapanınca yerine döner.
    public sealed class Usta
    {
        readonly string id; readonly Vector2[] yol; readonly float yon, uz; float u, y, yk; public Poz poz = Poz.Bekle; public PozAyar ayar; public float tempo = 1, yaklas; public Vector3 Yer; public Kisi K => Kisiler.Al(id);
        public Usta(string id, float yon, params Vector2[] yol) { this.id = id; this.yon = yon; this.yol = yol; for (int i = 1; i < yol.Length; i++) uz += Vector2.Distance(yol[i], yol[i - 1]); }
        public void Sifirla() { u = yk = yaklas = 0; }
        public void Adim(float dt, bool ic)
        {
            if (!ic && u <= 0) return; var k = K; if (u <= 0) y = k.bakYon; k.sahipli = true; u = Mathf.MoveTowards(u, ic ? uz : 0, dt * (Modifiye.Hizli ? 40 : 2.8f)); if (!ic && u <= 0) { k.sahipli = false; k.bakYon = y; Yer = k.Yer; return; }
            float q = u; int i = 1; while (i < yol.Length - 1 && q > Vector2.Distance(yol[i], yol[i - 1])) { q -= Vector2.Distance(yol[i], yol[i - 1]); i++; } Vector2 a = yol[i - 1], b = yol[i]; var p = Vector2.Lerp(a, b, q / Vector2.Distance(a, b)); bool yur = ic ? u < uz : true;
            y += Harita.AciFark(y, yur ? Mathf.Atan2(b.x - a.x, b.y - a.y) + (ic ? 0 : Mathf.PI) : yon) * Mathf.Min(1, dt * 9); yk = Mathf.MoveTowards(yk, yur ? 0 : yaklas, dt * 1.4f); k.s.Uygula(yur ? Poz.Yuru : poz, dt * (yur ? 1 : tempo), yur ? new PozAyar { hiz = 2.8f } : ayar);
            Yer = new Vector3(p.x + Mathf.Sin(y) * yk, Harita.Zemin(p.x, p.y), p.y + Mathf.Cos(y) * yk); k.n.Koy(Yer.x, Yer.y, Yer.z, y); k.n.Yaz(dt);
        }
    }

    /// Koşulu tutan sözlerden, hepsi bitene kadar tekrar etmeden seçer; duruma özel olanlar önce gelir.
    public sealed class Muhabbet
    {
        readonly (Func<bool> k, string m)[] l; readonly HashSet<int> dendi = new HashSet<int>(); public int Say => l.Length; public Muhabbet(params (Func<bool>, string)[] l) { this.l = l; } public void Sifirla() => dendi.Clear();
        public string Al() { for (int tur = 0; tur < 2; tur++) { for (int i = 0; i < l.Length; i++) if (l[i].k != null && !dendi.Contains(i) && l[i].k()) { dendi.Add(i); return l[i].m; } int n = 0, s = -1; for (int i = 0; i < l.Length; i++) if (l[i].k == null && !dendi.Contains(i) && UnityEngine.Random.Range(0, ++n) == 0) s = i; if (s >= 0) { dendi.Add(s); return l[s].m; } dendi.Clear(); } return l[0].m; }
    }

    /// Egzozcu Ekrem: hız, fren, lastik, egzoz (3'er kademe), boya, neon, korna. Önizleme G.k'ya hiç yazılmaz; ekran kapanınca Motor.Yenile() eski hâli kurar.
    public static class Modifiye
    {
        const float TX0 = 145.2f, TZ0 = 4.45f, UZAK = 24; static float TX => Motor.Araba ? 146.2f : TX0; static float TZ => Motor.Araba ? 5.5f : TZ0; static float TH => Motor.Araba ? 0 : .1f; const int TAKIM_ITIBAR = 25;
        static readonly string[] ID = { "hiz", "fren", "lastik", "egzoz", "boya", "neon", "korna" }, AD = { "Hız", "Fren", "Lastik", "Egzoz", "Boya", "Neon", "Korna" }, IK = { Ikon.hiz, Ikon.fren, Ikon.disk, Ikon.alev, Ikon.boya, Ikon.isik, Ikon.korna };
        static readonly int[][] FIYAT = { new[] { 150, 400, 900 }, new[] { 150, 350, 800 }, new[] { 150, 350, 750 }, new[] { 150, 400, 900 } }; static readonly int[] RUTBE = { 0, 0, 2, 3 }, DB = { 62, 78, 90, 104 };
        static readonly (string ad, string soz)[][] KADEME = {
            new[] { ("Hava filtresi", "Adı Nefise. Motorun ilk defa burnundan nefes alacak."), ("Geniş karbüratör", "Elimle yıkadım, kuruladım, gece üstünü örttüm."), ("Yarış pistonu", "Buna Hızır dedim. Her yere yetişir, duracağı yere karışmaz.") },
            new[] { ("Delikli disk", "Delikli ama peynir değil. Tutar."), ("Çift kaliper", "İkiz bunlar. Biri tutar, öbürü bırakmaz."), ("Altın disk", "Öyle bir durur ki borcun bile yavaşlar.") },
            new[] { ("Yumuşak hamur", "Hamuru yumuşak, huyu da yumuşak. Kaldırıma vurma, küser."), ("Geniş taban", "Tabanı geniş, gönlü geniş. Virajda sana sarılır."), ("Yarış lastiği", "Yola öyle yapışır ki park ederken helalleşin.") },
            new[] { ("Kısa boru", "Daha bebek. Şimdilik sadece hırıldıyor."), ("Çift çıkış", "Ergenliğe girdi, sesi kalınlaştı. Kapıları çarpıyor."), ("Tam bağırtı", "Mahalle toplantısında adı geçti. Üçüncü madde: “O.”") } };
        static readonly (int renk, string ad, string soz)[] BOYA = {
            (0xc8362b, "Çarşı kırmızısı", "Fabrika rengi. İlk göz ağrısı."), (0x1f6f86, "Petrol mavisi", "Rengi denizden aldım. Denizin haberi yok."), (0xe0a11b, "Taksi sarısı", "El kaldıran olursa durma, herkes müşteri."), (0x3b7a4a, "Kavak yeşili", "Parka bırakma, sularlar."), (0x5a3f86, "Patlıcan moru", "Musakkası da güzel olur."),
            (0x26262b, "Gece siyahı", "Karanlıkta bulamazsan korna çal, sesinden bulursun."), (0xe8e2d2, "Sütlaç beyazı", "Üstüne tarçın istersen beş dakika beklet."), (0xd9628a, "Lokum pembesi", "Laf eden olursa bana yolla. Duymam ama bakarım."), (0xd8501a, "Demli çay", "Cemal görmesin, tahsilata gelir."), (0x5aa6c8, "Bayram mavisi", "Dört kat attım. Üçü motora, biri ayakkabıma.") };
        static readonly (int renk, string ad, string soz)[] NEON = { (0x4a4f57, "Sade gece", "Sokak lambası ne verirse artık."), (0xff2fa0, "Pembe neon", "Neon. Ne o? Neon. Onu soruyorum işte, ne o?"), (0x2fd0ff, "Buz mavisi neon", "Altından dere geçiyor sanırsın. Kediler su içmeye gelir."), (0x6cff3a, "Fıstık yeşili neon", "Kurbağalar peşine takılır. Alışırsın.") };
        static readonly (string ad, string soz)[] KORNA = { ("Fabrika kornası", "Bip der, geçer. Terbiyeli ama silik."), ("Düğün havası", "Basınca herkes gelini arıyor. Dinle bak.") };
        static readonly string[] BITTI = { "Oldu! Bu motor sinirli değil, acelesi var.", "Bas frene, hayatında ilk defa duracaksın.", "Havasını ölçtüm. Senden havalı.", "Duydun mu? Ben bile duydum!", "Kurumadan yaslanma, sen de o renk olursun.", "Neon. Ne o? Neon. Tamam, şimdi anladım.", "Bir bastım, sokağın başında biri halaya durdu." };
        static readonly string[] TESHIS = { "Motorunu dinledim: nefes darlığı var. Merdiven çıkar gibi çalışıyor, hız lazım.", "Fren sesi duydum. Fren değil aslında, dua sesi. Bir baksak iyi olur.", "Lastiklerin fısıldıyor evladım. “Kayıyoruz” diyorlar.", "Egzozunun sesi çıkmıyor. İçine atıyor, hasta olur bu." };
        static readonly string[] BAK = { "Sallantı ayarı kaçmış. Sağa çok sallıyordu, sola da ekledim, dengelendi.", "Bir vida fazlaydı, aldım. Nereden çıktı diye sorma, ben de sormadım.", "Motor iyi. Sen çok kasıyorsun evladım, omuzları bırak.", "Kulağımı dayadım, “iyiyim” dedi. Ya da “Edirneliyim”. İkisi de güzel." };
        static readonly Muhabbet LAF = new Muhabbet(
            (() => Borc.Gecikti, "Kadir'in çekicisi demin geçti. Vitesi üzgün atıyordu, kimi alacağını biliyor."), (() => Borc.Bitti, "“Borç bitti” dediler, “burç bitti” anladım. Üç gün fal baktım sana."), (() => G.k.borc.odenen == 0, "Kadir'den motor almışsın. Kulağıma geldi. Zor geldi ama geldi."), (() => G.k.borc.odenen > 0 && !Borc.Bitti, "Taksit ödüyormuşsun. Motorunun sesinden belli, dik duruyor artık."),
            (() => R == 0, "Sen kimsin? Dur söyleme, motorundan çıkarırım… Çıkaramadım. Kimsin?"), (() => R >= 5, "Çocuklar senin motorun sesini ağzıyla yapıyor. İkinci viteste detone oluyorlar."), (() => R >= 4, "Sana abi diyorlarmış. “Abi” mi “kabi” mi, tam duyamadım ama yakışmış."), (() => R >= 2, "Seni sesinden tanıyorum artık. Kapıyı çalma, duyarım. Duymazsam çal."), (() => G.k.motor.egzoz >= 3, "Dün gece bir ses duydum. Hanım “o senin müşterin” dedi. Gururdan uyuyamadım."), (() => G.k.modifiye.harcanan > 1500, "Senin paranla dükkânın damını yaptırdım. Artık damlamıyor. Sesini özledim."),
            (null, "Hanım “beni hiç dinlemiyorsun” dedi. Galiba öyle dedi."), (null, "Egzoz çocuk gibidir. Susarsa kork, kesin bir şey yapıyordur."), (null, "Adam “arabam ses yapıyor” diye geldi. Dinledim: radyoyu açık unutmuş."), (null, "Doktor “kulağına pamuk tıkama” dedi, ben “tıka” anladım. Altı yıl oldu."), (null, "Hayri'nin motorunu beş sokaktan tanırım. Önce öksürür, sonra özür diler."), (null, "Ustam “motoru dinle, sahibini dinleme” derdi. Sahipleri alındı, motorlar memnun."), (null, "Müşteri “fren sıkmıyor” dedi. Niye sıkılsın, işini seviyor."), (null, "Fikret'e tıraşa gittim. “Kısa mı?” dedi, “kızım yok” dedim. İki saat teselli etti."), (null, "Bu tablayı pideciden aldım, üstünde hâlâ susam var. Motoru çevirdikçe acıkıyorum."));
        static int R => G.Rutbe(G.k.itibar); public static bool Hizli => G.test && !yavas;   // denemede montaj/tıraş anları kısalır

        struct Odak { public Vector3 m; public float en, boy, dik, aci, kx; public Odak(float x, float y, float z, float en, float boy, float dik, float aci, float kx = 0) { m = new Vector3(x, y, z); this.en = en; this.boy = boy; this.dik = dik; this.aci = aci; this.kx = kx; } }
        static readonly Odak[] ODAK = { new Odak(0, .55f, .05f, 1.7f, 1.25f, .2f, -1.25f), new Odak(0, .45f, .4f, 1.35f, 1.05f, .16f, -.72f), new Odak(0, .42f, -.38f, 1.35f, 1.05f, .15f, -2.05f), new Odak(.08f, .45f, -.4f, 1.45f, 1.05f, .2f, -2.05f), new Odak(0, .62f, 0, 2.6f, 1.4f, .22f, -1.05f, .2f), new Odak(0, .5f, 0, 2.6f, 1.35f, .12f, -1.35f, .2f), new Odak(0, .82f, .32f, 1.2f, .95f, .18f, -.6f) };
        static readonly Odak[] ODAKA = { new Odak(0, .8f, .9f, 3.6f, 1.7f, .3f, -.75f), new Odak(.5f, .5f, 1.1f, 2.6f, 1.4f, .16f, -1.05f), new Odak(.4f, .5f, -.6f, 3, 1.4f, .14f, -1.95f), new Odak(0, .5f, -1.4f, 2.8f, 1.4f, .2f, -2.5f), new Odak(0, .75f, 0, 4.7f, 2, .24f, -.95f), new Odak(0, .6f, 0, 4.7f, 1.9f, .12f, -1.25f), new Odak(0, 1.15f, 0, 3.2f, 1.7f, .26f, -.7f) };
        static Odak Od(int i) => Motor.Araba ? ODAKA[i] : ODAK[i]; static Vector3 UstaYer => Motor.Araba ? usta.K.Yer : usta.Yer;
        static readonly Vector3[] TAKMAA = { new Vector3(0, .9f, 1.3f), new Vector3(.75f, .3f, 1.2f), new Vector3(.75f, .3f, -1.2f), new Vector3(-.5f, .28f, -2f), new Vector3(.4f, .8f, 0), new Vector3(.6f, .2f, 0), new Vector3(0, 1.5f, 0) };
        static readonly Vector3[] TAKMA = { new Vector3(0, .45f, .02f), new Vector3(0, .3f, .62f), new Vector3(0, .3f, -.6f), new Vector3(.17f, .36f, -.62f), new Vector3(0, .7f, 0), new Vector3(0, .22f, 0), new Vector3(0, .86f, .5f) };

        static Sergi s; static int sP, sV, aldi; static readonly KMotor on = new KMotor(); static bool degisik; static int kutla; public static bool yavas; static float mT = -1, birik, konT, konfeti, neonT; static int mP, mV; static Odak o; static Nesne tabla; static int anK, anR; static Vector4 anD;
        static readonly Usta usta = new Usta("ekrem", -2.05f, new Vector2(142.6f, 4.6f), new Vector2(142.9f, 5.85f), new Vector2(146.4f, 5.8f), new Vector2(146.72f, 4.75f));

        static int Al(KMotor m, int p) { if (p == 4) { for (int i = 0; i < BOYA.Length; i++) if (BOYA[i].renk == m.renk) return i; return -1; } return p == 0 ? m.hiz : p == 1 ? m.fren : p == 2 ? m.lastik : p == 3 ? m.egzoz : p == 5 ? m.neon : m.korna; }
        static void Yaz(KMotor m, int p, int v) { if (p == 0) m.hiz = v; else if (p == 1) m.fren = v; else if (p == 2) m.lastik = v; else if (p == 3) m.egzoz = v; else if (p == 4) m.renk = BOYA[v].renk; else if (p == 5) m.neon = v; else m.korna = v; }
        static int Cok(int p) => p < 4 ? 3 : p == 4 ? BOYA.Length - 1 : p == 5 ? 3 : 1;
        static int Fiyat(int p, int v) => p < 4 ? v < 1 ? 0 : FIYAT[p][v - 1] : p == 4 ? 150 : v == 0 ? 0 : p == 5 ? 300 : 250;
        static bool Takili(int p, int v) => p < 4 ? v <= Al(G.k.motor, p) : v == Al(G.k.motor, p);
        /// null: alınabilir; değilse oyuncuya yazılacak neden.
        static string Engel(int p, int v, out string ik)
        {
            ik = Ikon.kilit; int f = Fiyat(p, v); if (Takili(p, v)) { ik = Ikon.tamam; return "Bu zaten takılı."; }
            if (p < 4) { int e = Al(G.k.motor, p); if (v > e + 1) return "Önce " + (e + 1) + ". kademe takılacak. Merdiven bu, asansör değil."; var r = G.RUTBE[RUTBE[v]]; if (R < RUTBE[v]) return r.ad + " işi bu: " + r.puan + " itibar ister, sende " + G.k.itibar + " var."; }
            if (G.k.para < f) { ik = Ikon.nakit; return G.Tl(f - G.k.para) + " eksiğin var. Veresiye deme, o tarafım hiç duymuyor."; } return null;
        }
        static bool TakimTamam { get { var m = G.k.motor; return m.hiz >= 3 && m.fren >= 3 && m.lastik >= 3 && m.egzoz >= 3 && m.neon > 0 && m.korna > 0; } }

        public static void Kur()
        {
            var k = Kisiler.Al("ekrem"); k.etiket = () => G.isAdi != null ? null : "Ekrem Usta'yla konuş"; k.konus = Konus; TablaKur();
            Olay.Dinle("oyunBasladi", () => { s = null; mT = -1; degisik = false; kutla = 0; konfeti = 0; usta.Sifirla(); LAF.Sifirla(); }); Olay.Dinle("cekildi", Kapat); Olay.Dinle("bayildi", Kapat);
            Olay.Dinle("numara", v => { int e = G.k.motor.egzoz; if (e > 0 && ((Numara)v).puan >= 4) G.Itibar(e, "egzoz payı"); });
            Telefon.meseleler.Add(() => !G.k.motor.var ? null : Motor.Cekik ? new Satir { ikon = Ikon.motor, ad = "Motorun", alt = "Çekici götürdü. Kadir'in işi, borcunu konuş.", dugme = "Yol tarifi", fn = () => Rehber.Git("kadir") } : new Satir { ikon = Motor.T.ik, ad = Motor.T.ad + ", kullandığın araç", alt = "Hız " + G.k.motor.hiz + " · Fren " + G.k.motor.fren + " · Lastik " + G.k.motor.lastik + " · Egzoz " + G.k.motor.egzoz + (TakimTamam ? ". Takım tamam." : ". Fazlası Ekrem Usta'da."), dugme = "Yol tarifi", fn = () => Rehber.Git("ekrem") });
            TestKur();
        }
        static void Kapat() => s?.p.Kapat();
        static void TablaKur()
        {
            const float TH = .1f, TX = TX0, TZ = TZ0; var y = new Yapi { kemik = 0 }; y.parlak = .3f; y.Silindir(0, TH / 2, 0, 1.06f, 1.04f, TH, 26, 0x5a6068, new Ay { ust = 0x9aa1a8 }); y.Silindir(0, TH + .004f, 0, .8f, .8f, .008f, 26, 0x7f868d, new Ay { ust = 0x868d94 }); for (int i = 0; i < 26; i++) { float a = (i + .5f) * Harita.TAU / 26; y.Kutu(Mathf.Sin(a) * 1.045f, TH / 2, Mathf.Cos(a) * 1.045f, .25f, TH * .9f, .02f, i % 2 == 0 ? 0xe8b92b : 0x232327, new Ay { don = new Vector3(0, a, 0) }); }
            for (int i = 0; i < 9; i++) { float a = i * 2.4f, q = .3f + (i % 4) * .15f; y.Kutu(Mathf.Sin(a) * q, TH + .012f, Mathf.Cos(a) * q, .035f, .008f, .015f, 0xe9d9a8, new Ay { don = new Vector3(0, a * 1.7f, 0) }); }   // pideciden kalan susamlar
            y.parlak = .1f; y.Kutu(0, TH + .1f, -.02f, .17f, .2f, .22f, 0x2f3338, new Ay { tx = .8f, tz = .8f }); tabla = new Nesne("Tabla", y.Ag("Tabla")); tabla.Koy(TX, Harita.Zemin(TX, TZ), TZ, 0);
        }

        // ---- Konuşma
        static string MotorEngeli() => Garaj.Deneme ? "deneme" : !G.k.motor.var ? "yok" : Motor.Cekik ? "cekildi" : Harita.Hip(Motor.x - TX, Motor.z - TZ) > UZAK ? "uzak" : null;
        static string Selam() { if (Borc.Gecikti && !Motor.Cekik) return "Kadir'in taksiti gecikmiş evladım. Önce onu ver, motoru çekerse ben kime egzoz takarım?"; if (MotorEngeli() != null) return G.Sec("Gel evladım. Yüksek sesle gel ama.", "Hoş geldin. Elin boş, kulağım da öyle, denk geldik."); if (TakimTamam) return "Şşş, konuşma. Dinliyorum… Hiçbir derdi yok bunun. İlk defa oluyor."; int e = 0; for (int i = 1; i < 4; i++) if (Al(G.k.motor, i) < Al(G.k.motor, e)) e = i; return TESHIS[e]; }
        static IEnumerator Konus()
        {
            var k = Kisiler.Al("ekrem"); string soz = Selam();
            while (true)
            {
                bool bak = G.k.modifiye.bakGun != G.k.gun; yield return Konusma.Konus(k, soz, "Motoru tablaya alalım", new Secenek("Bir bak hele", bak ? "bedava" : "yarın", !bak, "Bugün baktı. Kulağı dinlensin."), "Nasıl gidiyor usta?", "Kolay gelsin");
                if (Konusma.secim == 0) { yield return Atolye(); yield break; }
                if (Konusma.secim == 1) { if (MotorEngeli() != null) { yield return Aciklama(k); yield break; } G.k.modifiye.bakGun = G.k.gun; Ses.Cal("tamir"); var y = new Vector3(Motor.x, Motor.y + .5f, Motor.z); for (int i = 0; i < 14; i++) Kivilcim(y); G.Itibar(1, "motora bakıldı"); soz = G.Sec(BAK); }
                else if (Konusma.secim == 2) soz = LAF.Al(); else yield break;
            }
        }
        static IEnumerator Aciklama(Kisi k)
        {
            string e = MotorEngeli(); if (e == "deneme") yield return Konusma.Konus(k, "Bu Necmi'nin aracı. Sesinden tanırım, pazarlık yapıyor. Satın al, öyle gel."); else if (e == "yok") yield return Konusma.Konus(k, new[] { "Motorun yok ki evladım. Olmayan motorun sesini ben bile duyamam.", "Kumbara Kadir'den al gel, gerisi bende." });
            else if (e == "cekildi") yield return Konusma.Konus(k, new[] { "Motorunu çekici götürdü. Depodan sesi geldi, seni soruyordu.", "Kadir'e borcunu öde, motoru geri al, sonra gel. Tablayı sıcak tutarım." });
            else yield return Konusma.Konus(k, new[] { "Motor nerede? " + Mathf.RoundToInt(Harita.Hip(Motor.x - TX, Motor.z - TZ) / 10) * 10 + " metre öteden tamir ederim dersem inanma.", "Getir, kapının önüne çek. Tabla hazır." });
        }
        static IEnumerator Atolye()
        {
            var k = Kisiler.Al("ekrem"); if (MotorEngeli() != null) { yield return Aciklama(k); yield break; } if (!G.Isaret("ekrem-hiz")) { G.IsaretKoy("ekrem-hiz"); yield return Konusma.Konus(k, "“Hız” mı dedin, “kız” mı? Kızsa annenle gel. Hızsa çek motoru tablaya."); }
            Ac(); while (s != null) yield return null; Kisiler.sahneKam = true; if (kutla > 0) { kutla = 0; G.Bildir("Takım tamam", "Motorda takılacak bir şey kalmadı. Ekrem Usta biraz üzgün.", Ikon.kupa); Gosterge.NumaraYaz(Borc.Bitti ? "Kavaklıdere'nin en hızlı borçsuzu" : "Kavaklıdere'nin en hızlı borçlusu", "+" + TAKIM_ITIBAR + " itibar"); }
            string m = aldi > 0 ? G.Sec("Yolun açık, sesin çok olsun!", "Kapının önüne indirdim. Üşütme.") : G.Sec("Baktın, sevdin, almadın. Müze gibi kullandın.", "Olsun, motor da biraz hava aldı."); Konusma.Balon(() => UstaYer, m, 3);
        }

        // ---- Atölye ekranı
        static void Ac()
        {
            aldi = 0; mT = -1; sP = 0; sV = 1; Oyuncu.Isinla(143.5f, 4.5f, Mathf.PI / 2); Oyuncu.hedefYon = Mathf.PI / 2; Motor.Getir(TX, TZ, -1.3f); Kisiler.sahneKam = false; o = Od(4); Ses.Cal("kriko"); var l = new Sergi.Sekme[7]; for (int i = 0; i < 7; i++) { int p = i; l[i] = new Sergi.Sekme { ikon = IK[i], ad = AD[i], cok = i < 4 ? 3 : 1, dolu = () => p == 4 ? 1 : Al(G.k.motor, p), renk = p == 4 ? () => (Color32?)Arayuz.H(G.k.motor.renk) : p == 5 ? () => (Color32?)Arayuz.H(NEON[G.k.motor.neon].renk) : (Func<Color32?>)null }; }
            s = new Sergi("EKREM'İN TEZGÂHI", l, Ciz, SekmeSec, () => Sec(sP, sV >= Cok(sP) ? sP < 4 ? 1 : 0 : sV + 1), Satin, Kapandi) { aci = -2.2f }; s.Kur(); int ilk = 0; for (int i = 1; i < 4; i++) if (Al(G.k.motor, i) < Al(G.k.motor, ilk)) ilk = i; s.Sec(ilk);
        }
        static void Kapandi() { s = null; mT = -1; degisik = false; Motor.Getir(145.2f, 5.75f, Mathf.PI / 2); Motor.Yenile(); Ses.Cal("kriko", .7f); }
        static void SekmeSec(int p) { int e = Al(G.k.motor, p); Sec(p, p < 4 ? Mathf.Min(3, e + 1) : p == 4 ? Mathf.Max(0, e) : Mathf.Max(1, e)); }
        /// Seçilen parçayı motorda gösterir (kayda dokunmadan).
        static void Sec(int p, int v)
        {
            if (s == null || mT >= 0) return; bool yeni = p != sP; sP = p; sV = v = Mathf.Clamp(v, 0, Cok(p)); s.secili = p; Onizle(); if (yeni || p > 3) s.Don(Od(p).aci); konT = 1.8f; if (p == 6 && v > 0) { int e = G.k.motor.korna; G.k.motor.korna = v; Ses.Cal("korna"); G.k.motor.korna = e; } s.Yenile();
        }
        static void Onizle()
        {
            var m = G.k.motor; on.tip = m.tip; on.renk = m.renk; on.hiz = m.hiz; on.fren = m.fren; on.lastik = m.lastik; on.egzoz = m.egzoz; on.neon = m.neon; on.korna = m.korna; int g = Al(m, sP); if (sP > 3 || sV > g) Yaz(on, sP, sV); bool d = Al(on, sP) != g || on.renk != m.renk; if (!d && !degisik) return; degisik = d;
            var e = Motor.n.Ag; Motor.n.Ag = Arac.MotorAg(on.renk, Motor.ModAl(on)); if (e != null) UnityEngine.Object.Destroy(e); Motor.n.parla = .12f;
        }
        static string Yuzde(float a) => "%" + Mathf.RoundToInt(a * 100);
        static void Ciz()
        {
            int p = sP, v = sV, e = Al(G.k.motor, p); bool tk = Takili(p, v), kis = Arayuz.kisa; float yuk = kis ? 46 : 54; string n = Engel(p, v, out var ik), soz; bool iki = !kis || n == null || tk;
            if (p < 4)
            {
                var kd = KADEME[p][Mathf.Clamp(v, 1, 3) - 1]; soz = kd.soz; s.Ust(kd.ad, tk ? "takılı" : null, Arayuz.YES); s.Hucreler(3, 3, yuk, i => new Sergi.Hucre { ad = (i + 1) + ". kademe", alt = i < e ? "takılı" : G.Tl(FIYAT[p][i]), secili = i + 1 == v, takili = i < e, kilit = i + 1 > e + 1 || R < RUTBE[i + 1] }, i => Sec(p, i + 1));
                var m = G.k.motor; int y = Mathf.Max(e, v); var a = Motor.Ozellik(m.hiz, m.fren, m.lastik); var b = Motor.Ozellik(p == 0 ? y : m.hiz, p == 1 ? y : m.fren, p == 2 ? y : m.lastik); var c = Motor.Ozellik(3, 3, 3); string Y(string t) => tk ? null : t;
                if (p == 0) { s.Cubuk("Son sürat", Mathf.RoundToInt(a.vmax * 3.6f) + " km/sa", Y(Mathf.RoundToInt(b.vmax * 3.6f) + " km/sa"), a.vmax / c.vmax * .96f, b.vmax / c.vmax * .96f); if (iki) s.Cubuk("Kalkış, 0'dan 50'ye", G.Ondalik(13.9f / a.ivme) + " sn", Y(G.Ondalik(13.9f / b.ivme) + " sn"), a.ivme / c.ivme * .96f, b.ivme / c.ivme * .96f); }
                else if (p == 1) s.Cubuk("60'la giderken duruş", G.Ondalik(139 / a.fren) + " m", Y(G.Ondalik(139 / b.fren) + " m"), a.fren / c.fren * .96f, b.fren / c.fren * .96f);
                else if (p == 2) s.Cubuk("Yol tutuş", Yuzde(a.tut / c.tut), Y(Yuzde(b.tut / c.tut)), a.tut / c.tut, b.tut / c.tut);
                else { s.Cubuk("Bağırtı", DB[e] + " desibel", Y(DB[y] + " desibel"), DB[e] / 110f, DB[y] / 110f); if (iki) s.Cubuk("Her numarada ek itibar", "+" + e, Y("+" + y), e / 3f * .96f, y / 3f * .96f); }
                if (e == 3) soz = "Bundan iyisi icat olmadı. Olsa ben icat ederdim.";
            }
            else if (p == 4) { soz = BOYA[Mathf.Max(0, v)].soz; s.Ust(BOYA[Mathf.Max(0, v)].ad, tk ? "şimdiki renk" : null, Arayuz.YES); s.Hucreler(BOYA.Length, 5, kis ? 44 : 50, i => new Sergi.Hucre { renk = BOYA[i].renk, secili = i == v, takili = i == e }, i => Sec(4, i)); }
            else if (p == 5) { soz = NEON[v].soz; s.Ust(NEON[v].ad, tk && v > 0 ? "takılı" : null, Arayuz.YES); s.Hucreler(4, 4, kis ? 48 : 56, i => i == 0 ? new Sergi.Hucre { ad = "Yok", secili = v == 0 } : new Sergi.Hucre { renk = NEON[i].renk, secili = i == v, takili = i == e }, i => Sec(5, i)); }
            else { soz = KORNA[v].soz; s.Ust(KORNA[v].ad, tk && v > 0 ? "takılı" : null, Arayuz.YES); s.Hucreler(2, 2, yuk, i => new Sergi.Hucre { ad = i == 0 ? "Fabrika" : "Düğün havası", alt = i == e ? "takılı" : i == 0 ? "bedava" : "250 TL", secili = i == v, takili = i == e }, i => Sec(6, i)); }
            if (n != null && !tk) s.Neden(ik, n); else s.Soz(soz); int f = Fiyat(p, v); s.Alt(tk ? "Takılı" : p == 4 ? "Boyat" : v == 0 ? "Söktür" : "Taktır", tk ? null : f == 0 ? "bedava" : G.Tl(f), n == null, Satin);
        }
        static void Satin()
        {
            if (s == null || mT >= 0) return; if (Engel(sP, sV, out _) != null) { s.Salla(); return; } int f = Fiyat(sP, sV); string ad = sP < 4 ? AD[sP] + ": " + KADEME[sP][sV - 1].ad : sP == 4 ? "Boya: " + BOYA[sV].ad : sP == 5 ? NEON[sV].ad : KORNA[sV].ad;
            Yaz(G.k.motor, sP, sV); G.k.modifiye.harcanan += f; aldi++; if (f > 0) G.Para(-f, ad); mP = sP; mV = sV; mT = birik = 0; s.gorH = 0; Ses.Cal(sP == 4 ? "boya" : "tamir"); Olay.Yay("modifiye", ID[sP]);
            if (TakimTamam && !G.Isaret("takim-tamam")) { G.IsaretKoy("takim-tamam"); G.Itibar(TAKIM_ITIBAR, "takım tamam"); kutla = 1; } G.Kaydet();
        }

        // ---- Her kare
        static void Kivilcim(Vector3 y) => Oyun.parca.Ekle(y + UnityEngine.Random.insideUnitSphere * .05f, UnityEngine.Random.insideUnitSphere * 2.1f + Vector3.up * 1.3f, G.Ras(.25f, .5f), .034f, .008f, new Color32(255, (byte)UnityEngine.Random.Range(150, 225), 70, 255), 1, 7, 2);
        static void MontajAdim(float dt)
        {
            float once = mT, son = Modifiye.Hizli ? .1f : 2.1f, orta = Modifiye.Hizli ? .05f : .95f; mT += dt; var y = Motor.n.t.TransformPoint((Motor.Araba ? TAKMAA : TAKMA)[mP]); bool sprey = mP == 4; usta.poz = mT < son * .72f ? Poz.Ic : Poz.Konus; usta.yaklas = mT < son * .72f ? .5f : 0;
            if (mT > .12f && mT < orta + .25f && !Modifiye.Hizli) { birik += dt * (sprey ? 46 : 85); while (birik > 1) { birik -= 1; if (sprey) { var el = UstaYer + new Vector3(-.35f, 1.05f, .1f); var h = Motor.n.t.TransformPoint(new Vector3(G.Ras(-.1f, .1f), G.Ras(.5f, .85f), G.Ras(-.6f, .5f))); Oyun.parca.Ekle(el, (h - el) * 2.6f, .55f, .05f, .34f, Arayuz.H(BOYA[mV].renk), .5f); } else Kivilcim(y); } }
            if (once < orta && mT >= orta) { degisik = false; Motor.Yenile(); Motor.n.parla = .55f; Kamera.sars = .12f; Kopru.Titret(40); if (mP == 6) Ses.Cal("korna"); else if (!sprey) Ses.Cal("tamir", .8f); if (mP == 3 && !Modifiye.Hizli) { var geri = -Motor.n.t.forward; for (int i = 0; i < 16; i++) Oyun.parca.Ekle(Motor.n.t.TransformPoint(Motor.D.egz), geri * G.Ras(.8f, 2.4f) + UnityEngine.Random.insideUnitSphere * .25f, G.Ras(.2f, .9f), .06f, i < 6 ? .16f : .4f, i < 6 ? new Color32(255, 150, 60, 255) : new Color32(120, 118, 116, 255), i < 6 ? .9f : .45f, 0, i < 6 ? 2 : 0); } }
            if (mT < son) return; mT = -1; s.gorH = 1; usta.poz = Poz.Bekle; Konusma.Balon(() => UstaYer, BITTI[mP], 3.2f); Ses.Cal("iyi", .8f);
            if (kutla == 1) { kutla = 2; konfeti = 2.2f; Ses.Cal("unvan"); } Sec(sP, sV);
        }
        /// Yere vuran neon ışığı: sürerken gece, atölyede her zaman.
        static void NeonAdim(float dt)
        {
            int n = s != null ? mT >= 0 ? G.k.motor.neon : on.neon : Motor.Var ? G.k.motor.neon : 0; float g = Mathf.Max(Gok.gece, s != null ? .45f : 0); if (n == 0 || g < .25f || Motor.havada || G.icerde || G.Uzak(Motor.x, Motor.z) > 60) return; if ((neonT -= dt) > 0) return; neonT = .05f;
            Oyun.parca.Ekle(new Vector3(Motor.x, Motor.y + (s != null ? TH : 0) + .05f, Motor.z), new Vector3(Motor.vx, 0, Motor.vz), .2f, Motor.Araba ? 2.1f : 1.15f, Motor.Araba ? 2.1f : 1.15f, Arayuz.H(NEON[n].renk), .3f * g, 0, 3);
        }
        public static void Adim(float dt)
        {
            tabla.Acik = !G.icerde && G.Uzak(TX, TZ) < 110 && !(s != null && Motor.Araba); NeonAdim(dt); if (konfeti > 0) { konfeti -= dt; for (int i = 0; i < 2; i++) Oyun.parca.Ekle(new Vector3(TX + G.Ras(-1.3f, 1.3f), Harita.Zemin(TX, TZ) + 2.6f, TZ + G.Ras(-.4f, 1.2f)), new Vector3(G.Ras(-.4f, .4f), -.3f, G.Ras(-.3f, .3f)), 1.8f, .035f, .035f, Arayuz.H(BOYA[UnityEngine.Random.Range(0, BOYA.Length)].renk), 1, 1.3f); }
            if (s != null && mT < 0) { konT -= dt; usta.poz = konT > 0 ? Poz.Konus : Poz.Bekle; usta.ayar.kol = konT <= 0; usta.yaklas = 0; } usta.Adim(dt, s != null && !Motor.Araba); if (s == null) return; s.Adim(dt); if (mT >= 0) MontajAdim(dt); if (s == null) return;
            float h = Harita.Zemin(TX, TZ), sars = mT >= 0 && mT < 1 ? Mathf.Sin(G.t * 70) * .006f : 0; Motor.x = TX; Motor.z = TZ; Motor.y = h; Motor.yon = s.aci; Motor.n.t.SetPositionAndRotation(new Vector3(TX, h + TH + Mathf.Abs(sars), TZ), Quaternion.Euler(0, s.aci * Mathf.Rad2Deg, sars * 60)); Motor.DurKemik(Motor.n, G.k.motor.tip); Motor.n.Yaz(dt); if (!Motor.Araba) tabla.Koy(TX, h, TZ, s.aci);
            var q = mT >= 0 ? Od(4) : Od(sP); float k = 1 - Mathf.Exp(-dt * 4); o.m = Vector3.Lerp(o.m, q.m, k); o.en = Mathf.Lerp(o.en, q.en, k); o.boy = Mathf.Lerp(o.boy, q.boy, k); o.dik = Mathf.Lerp(o.dik, q.dik, k); o.kx = Mathf.Lerp(o.kx, q.kx, k);
            bool d = Arayuz.dikey; Sergi.Kadraj(Motor.n.t.TransformPoint(o.m) + new Vector3(d ? 0 : o.kx, 0, 0), d ? Mathf.Min(o.en, Motor.Araba ? 3.6f : 1.75f) : o.en, o.boy, Mathf.Sin(G.t * .33f) * .14f, o.dik, Motor.Araba ? 8 : 2.6f, d ? 66 : 48, s.SagPay, s.AltPay);
        }

        // ---- Deneme: modifiye ac | sec <parça> <değer> | al [<parça> <değer>] | kapat | an (hâli ezberle) | cevir <derece> | yavas (kısaltmasız) · Değerler: matolye monizleme mmontaj mayni mhiz mfren mlastik megzoz mrenk mneon mkorna mharcanan mlaf
        static void TestKur()
        {
            int P(string a) => Array.IndexOf(ID, a); Vector4 H() { var m = G.k.motor; return new Vector4(m.hiz + m.fren * 10 + m.lastik * 100 + m.egzoz * 1000, m.renk, m.neon + m.korna * 10, 0); }
            Test.Ekle("modifiye", a =>
            {
                switch (a[1]) { case "ac": Oyun.Baslat(Kisiler.Sahne(Kisiler.Al("ekrem"), Atolye())); break; case "sec": Sec(P(a[2]), int.Parse(a[3])); break; case "kapat": Kapat(); break; case "yavas": yavas = true; break; case "an": anK = Motor.n.Ag.vertexCount; anR = G.k.motor.renk; anD = H(); break; case "cevir": s?.Don(s.aci + Test.F(a[2]) * Mathf.Deg2Rad); break; case "al": if (a.Length > 2) Sec(P(a[2]), int.Parse(a[3])); Satin(); break; }
            });
            Test.Deger("matolye", () => s != null ? 1 : 0); Test.Deger("monizleme", () => degisik ? 1 : 0); Test.Deger("mmontaj", () => mT >= 0 ? 1 : 0); Test.Deger("mayni", () => Motor.n.Ag.vertexCount == anK && G.k.motor.renk == anR && H() == anD && !degisik ? 1 : 0); Test.Deger("mharcanan", () => G.k.modifiye.harcanan); Test.Deger("mlaf", () => LAF.Say); Test.Deger("mbak", () => G.k.modifiye.bakGun == G.k.gun ? 1 : 0); Test.Deger("mrenk", () => Al(G.k.motor, 4));
            foreach (int i in new[] { 0, 1, 2, 3, 5, 6 }) { int p = i; Test.Deger("m" + ID[i], () => Al(G.k.motor, p)); }
        }
    }
}
