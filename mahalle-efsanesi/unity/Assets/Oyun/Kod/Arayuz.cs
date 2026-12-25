using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace Mahalle
{
    public enum Dt { Normal, Ana, Acik, Kirmizi, Bos }   // düğme türü

    /// Liste satırı: simge, başlık, alt yazı, sağdaki yazı, düğme.
    public class Satir { public string ikon, ad, alt, f, dugme; public Color32? fRenk; public bool kapali; public Action fn; }

    /// Açık pencere. ic: içerik (dikey yerleşim, kaydırılır). Yenile(): içerik değişince boyu ayarlar.
    public class Pencere
    {
        public RectTransform kok, kutu, ic; public Text baslik; public bool acik = true; public Action kapaninca; public Func<Tus, bool> tus; public Action<int> rakam; public bool kapatilir;
        public void Kapat() { if (!acik) return; acik = false; Arayuz.pencereler.Remove(this); G.mesgul--; UnityEngine.Object.Destroy(kok.gameObject); kapaninca?.Invoke(); }
        public void Bosalt() { for (int i = ic.childCount - 1; i >= 0; i--) { var c = ic.GetChild(i); c.SetParent(null, false); UnityEngine.Object.Destroy(c.gameObject); } }
        public void Yenile() { LayoutRebuilder.ForceRebuildLayoutImmediate(ic); float en = Mathf.Min(kutu.sizeDelta.x, Arayuz.boyut.x - 24), boy = Mathf.Min(ic.rect.height + 76, Arayuz.boyut.y - 20); kutu.sizeDelta = new Vector2(en, boy); }
    }

    /// Arayüz takımı: tuval, renkler, yazı tipleri, düğme/panel/liste/pencere kurucuları. 1 birim = 1 CSS pikseli.
    public static class Arayuz
    {
        // Emaye sokak tabelası: koyu petrol + krem, demli çay vurgusu
        public static readonly Color32 PET = H(0x143a52), PET2 = H(0x1d4f6d), PET3 = H(0x0d2839), KREM = H(0xfff3d6), KAGIT = H(0xf7ecd2), KAGIT2 = H(0xebdcb8), MUR = H(0x2b2118), CAY = H(0xd8501a), CAY2 = H(0xb83f10), SARI = H(0xf2b91f), YES = H(0x3b8a57), KIR = H(0xc42a2a), SOLUK = H(0x6b5c49), BEYAZ = H(0xffffff);
        public static Color32 H(int c, float a = 1) => new Color32((byte)(c >> 16), (byte)(c >> 8), (byte)c, (byte)(a * 255));
        public static Color32 Sf(Color32 c, float a) { c.a = (byte)(a * 255); return c; }
        public static Font baslik, govde, kalin, ikon;
        public static RectTransform tuval, dokunKok, balonKok, hudKok, ekranKok, mesajKok, perdeKok;   // arkadan öne; hepsi güvenli alana oturur (perde hariç)
        public static float olcek = 1; public static Vector2 boyut; public static bool dikey, kisa;       // boyut: birim cinsinden · dikey: telefon dik · kisa: yatay telefon
        public static event Action boyutDegisti; public static readonly List<Pencere> pencereler = new List<Pencere>(); static CanvasScaler sc; static int sw, sh;

        public static void Kur()
        {
            baslik = Resources.Load<Font>("Yazi/Baslik"); govde = Resources.Load<Font>("Yazi/Govde"); kalin = Resources.Load<Font>("Yazi/Kalin"); ikon = Resources.Load<Font>("Yazi/Ikon");
            var g = new GameObject("Arayuz", typeof(RectTransform), typeof(Canvas), typeof(CanvasScaler), typeof(GraphicRaycaster)); var c = g.GetComponent<Canvas>(); c.renderMode = RenderMode.ScreenSpaceOverlay; c.pixelPerfect = false; sc = g.GetComponent<CanvasScaler>(); sc.uiScaleMode = CanvasScaler.ScaleMode.ConstantPixelSize; tuval = (RectTransform)g.transform;
            var e = new GameObject("Olaylar", typeof(EventSystem), typeof(StandaloneInputModule)); e.GetComponent<EventSystem>().sendNavigationEvents = false; dokunKok = Kutu(tuval, "Dokunmatik"); balonKok = Kutu(tuval, "Balonlar"); hudKok = Kutu(tuval, "Gosterge"); ekranKok = Kutu(tuval, "Ekranlar"); mesajKok = Kutu(tuval, "Mesajlar"); perdeKok = Kutu(tuval, "Perde"); Doldur(perdeKok); Boyutla();
            Olay.Dinle("bildirim", o => { var b = (KBildirim)o; Mesaj(b.b, b.m, b.t, 5.2f, null); Ses.Cal("zil"); }); Olay.Dinle("para", o => { var p = (Hareket)o; KisaMesaj((p.n > 0 ? "+" : "−") + G.Tl(Mathf.Abs(p.n)) + (string.IsNullOrEmpty(p.neden) ? "" : " · " + p.neden), p.n > 0 ? 1 : 2); Ses.Cal(p.n > 0 ? "para" : "gider"); });
        }
        static void Boyutla()
        {
            sw = Screen.width; sh = Screen.height; float d = Kopru.Dpr(); Vector2 css = new Vector2(sw, sh) / d; float ek = Mathf.Clamp(Mathf.Min(css.x / 1280, css.y / 720), 1, 1.6f); if (Girdi.mobil) ek = 1; olcek = d * ek; sc.scaleFactor = olcek; boyut = new Vector2(sw, sh) / olcek; dikey = sh > sw; kisa = !dikey && boyut.y < 560;
            var gv = Kopru.Guvenli() / ek; foreach (var r in new[] { dokunKok, balonKok, hudKok, ekranKok, mesajKok }) Doldur(r, gv.x, gv.y, gv.z, gv.w); boyutDegisti?.Invoke();
        }
        /// Her karede: ekran boyu, pencere tuşları, mesaj kutuları.
        public static void Adim(float dt)
        {
            if (Screen.width != sw || Screen.height != sh) Boyutla();
            if (pencereler.Count > 0) { var p = pencereler[pencereler.Count - 1]; if (Girdi.rakam > 0) p.rakam?.Invoke(Girdi.rakam); foreach (var t in new[] { Tus.Geri, Tus.Etk, Tus.Onay }) if (p.acik && Girdi.Bas(t) && !(p.tus?.Invoke(t) ?? false) && t == Tus.Geri && p.kapatilir) p.Kapat(); }
            for (int i = mesajlar.Count - 1; i >= 0; i--) { var m = mesajlar[i]; m.t -= dt; m.g.alpha = Mathf.Min(1, Mathf.Min(m.t * 4, (m.s - m.t) * 7)); if (m.t <= 0) { UnityEngine.Object.Destroy(m.g.gameObject); mesajlar.RemoveAt(i); } }
        }

        // ---- Kurucular
        public static RectTransform Kutu(Transform ust, string ad = "Kutu") { var g = new GameObject(ad, typeof(RectTransform)); var r = (RectTransform)g.transform; r.SetParent(ust, false); return r; }
        public static void Doldur(RectTransform r, float sol = 0, float ust = 0, float sag = 0, float alt = 0) { r.anchorMin = Vector2.zero; r.anchorMax = Vector2.one; r.pivot = new Vector2(.5f, .5f); r.offsetMin = new Vector2(sol, alt); r.offsetMax = new Vector2(-sag, -ust); }
        /// Köşeye/kenara sabitler: capa (0,0 sol alt · 1,1 sağ üst) hem çapa hem pivottur; x,y içeri doğru uzaklık değil, doğrudan konumdur.
        public static RectTransform Yer(RectTransform r, float cx, float cy, float x, float y, float en, float boy) { r.anchorMin = r.anchorMax = r.pivot = new Vector2(cx, cy); r.anchoredPosition = new Vector2(x, y); r.sizeDelta = new Vector2(en, boy); return r; }
        static Sprite yuvarlak, daire, golge;
        static Sprite Yuv() { if (yuvarlak != null) return yuvarlak; const int N = 96, R = 40; var t = new Texture2D(N, N, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp }; var p = new Color32[N * N]; for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { float dx = Mathf.Max(R - x - .5f, x + .5f - (N - R), 0), dy = Mathf.Max(R - y - .5f, y + .5f - (N - R), 0), a = Mathf.Clamp01(R - Mathf.Sqrt(dx * dx + dy * dy) + .5f); p[y * N + x] = new Color32(255, 255, 255, (byte)(a * 255)); } t.SetPixels32(p); t.Apply(); return yuvarlak = Sprite.Create(t, new Rect(0, 0, N, N), new Vector2(.5f, .5f), 100, 0, SpriteMeshType.FullRect, new Vector4(R, R, R, R)); }
        public static Sprite Daire() { if (daire != null) return daire; const int N = 128; var t = new Texture2D(N, N, TextureFormat.RGBA32, true) { wrapMode = TextureWrapMode.Clamp }; var p = new Color32[N * N]; for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { float dx = x + .5f - N / 2, dy = y + .5f - N / 2, a = Mathf.Clamp01(N / 2 - 1 - Mathf.Sqrt(dx * dx + dy * dy) + .5f); p[y * N + x] = new Color32(255, 255, 255, (byte)(a * 255)); } t.SetPixels32(p); t.Apply(); return daire = Sprite.Create(t, new Rect(0, 0, N, N), new Vector2(.5f, .5f), 100); }
        /// Köşeleri yuvarlatılmış düz renk panel. yari 0: köşeli.
        public static Image Panel(Transform ust, Color32 renk, float yari = 9, string ad = "Panel") { var r = Kutu(ust, ad); var i = r.gameObject.AddComponent<Image>(); i.color = renk; i.raycastTarget = false; if (yari > 0) { i.sprite = Yuv(); i.type = Image.Type.Sliced; i.pixelsPerUnitMultiplier = 40 / yari; } return i; }
        public static Text Metin(Transform ust, string s, int boy, Color32 renk, Font f = null, TextAnchor hiza = TextAnchor.UpperLeft, string ad = "Metin") { var r = Kutu(ust, ad); var t = r.gameObject.AddComponent<Text>(); t.font = f ?? govde; t.fontSize = boy; t.color = renk; t.alignment = hiza; t.text = s; t.raycastTarget = false; t.horizontalOverflow = HorizontalWrapMode.Wrap; t.verticalOverflow = VerticalWrapMode.Overflow; t.supportRichText = true; t.lineSpacing = f == baslik ? .95f : 1; return t; }
        public static Text Simge(Transform ust, string s, int boy, Color32 renk) { var t = Metin(ust, s, boy, renk, ikon, TextAnchor.MiddleCenter, "Simge"); t.horizontalOverflow = HorizontalWrapMode.Overflow; ((RectTransform)t.transform).sizeDelta = new Vector2(boy, boy); return t; }
        /// Yazıya sert alt gölge (başlık ve gösterge yazıları).
        public static T Golge<T>(T g, float d = 2, Color32? renk = null) where T : Graphic { var s = g.gameObject.AddComponent<Shadow>(); s.effectColor = renk ?? new Color32(0, 0, 0, 130); s.effectDistance = new Vector2(0, -d); return g; }
        public static LayoutElement Olcu(Component c, float en = -1, float boy = -1, float esnek = -1) { var l = c.GetComponent<LayoutElement>() ?? c.gameObject.AddComponent<LayoutElement>(); if (en >= 0) l.preferredWidth = l.minWidth = en; if (boy >= 0) l.preferredHeight = l.minHeight = boy; if (esnek >= 0) l.flexibleWidth = esnek; return l; }
        public static VerticalLayoutGroup Dikey(RectTransform r, float ara = 8, int yan = 0, int dik = 0, TextAnchor hiza = TextAnchor.UpperLeft) { var v = r.gameObject.AddComponent<VerticalLayoutGroup>(); v.spacing = ara; v.padding = new RectOffset(yan, yan, dik, dik); v.childAlignment = hiza; v.childControlWidth = v.childControlHeight = true; v.childForceExpandHeight = false; v.childForceExpandWidth = true; return v; }
        public static HorizontalLayoutGroup Yatay(RectTransform r, float ara = 8, int yan = 0, int dik = 0, TextAnchor hiza = TextAnchor.MiddleLeft) { var v = r.gameObject.AddComponent<HorizontalLayoutGroup>(); v.spacing = ara; v.padding = new RectOffset(yan, yan, dik, dik); v.childAlignment = hiza; v.childControlWidth = v.childControlHeight = true; v.childForceExpandHeight = v.childForceExpandWidth = false; return v; }
        public static void Sigdir(RectTransform r, bool en, bool boy) { var f = r.gameObject.AddComponent<ContentSizeFitter>(); f.horizontalFit = en ? ContentSizeFitter.FitMode.PreferredSize : ContentSizeFitter.FitMode.Unconstrained; f.verticalFit = boy ? ContentSizeFitter.FitMode.PreferredSize : ContentSizeFitter.FitMode.Unconstrained; }
        /// Düğme: en az 44 birim yüksek; basınca hafif küçülür, tık sesi çıkarır. sag: sağa yaslı ek yazı (fiyat gibi).
        public static Button Dugme(Transform ust, string yazi, Action fn, Dt tip = Dt.Normal, string ik = null, string sag = null, int boy = 17)
        {
            Color32 z = tip == Dt.Ana ? CAY : tip == Dt.Acik ? KAGIT2 : tip == Dt.Kirmizi ? KIR : tip == Dt.Bos ? new Color32(0, 0, 0, 0) : PET2, y = tip == Dt.Acik || tip == Dt.Bos ? MUR : KREM; var p = Panel(ust, z, 9, "Dugme"); p.raycastTarget = true; var r = p.rectTransform; Yatay(r, 9, yazi == null ? 8 : 16, 8, yazi == null || sag == null ? TextAnchor.MiddleCenter : TextAnchor.MiddleLeft); Olcu(r, -1, Mathf.Max(44, boy * 2.6f));
            if (ik != null) Olcu(Simge(r, ik, boy + 4, y), boy + 5, boy + 5); if (yazi != null) { var m = Metin(r, yazi, boy, y, kalin, TextAnchor.MiddleLeft); if (sag != null) Olcu(m, -1, -1, 1); } if (sag != null) Metin(r, sag, boy - 1, tip == Dt.Acik ? CAY2 : SARI, kalin, TextAnchor.MiddleRight).horizontalOverflow = HorizontalWrapMode.Overflow;
            var b = r.gameObject.AddComponent<Button>(); var c = b.colors; c.highlightedColor = new Color(1.12f, 1.12f, 1.12f); c.pressedColor = new Color(.82f, .82f, .82f); c.selectedColor = Color.white; c.disabledColor = new Color(1, 1, 1, .45f); c.fadeDuration = .05f; b.colors = c; b.onClick.AddListener(() => { Ses.Cal("tik"); fn?.Invoke(); }); return b;
        }
        /// Düğmeyi kapatır/açar; yazısı da solar.
        public static void Kapali(Button b, bool v) { b.interactable = !v; var g = b.GetComponent<CanvasGroup>() ?? b.gameObject.AddComponent<CanvasGroup>(); g.alpha = v ? .5f : 1; }
        /// Dikey kaydırılan alan; ic'e ekle. İçerik boyu kendiliğinden ölçülür.
        public static ScrollRect Kaydirak(Transform ust, out RectTransform ic, float ara = 0, int yan = 0, int dik = 0) { var k = Kutu(ust, "Kaydirak"); var i = k.gameObject.AddComponent<Image>(); i.color = new Color(0, 0, 0, 0); k.gameObject.AddComponent<RectMask2D>(); ic = Kutu(k, "Icerik"); ic.anchorMin = new Vector2(0, 1); ic.anchorMax = Vector2.one; ic.pivot = new Vector2(.5f, 1); ic.offsetMin = ic.offsetMax = Vector2.zero; Dikey(ic, ara, yan, dik); Sigdir(ic, false, true); var s = k.gameObject.AddComponent<ScrollRect>(); s.content = ic; s.viewport = k; s.horizontal = false; s.movementType = ScrollRect.MovementType.Clamped; s.scrollSensitivity = 30; return s; }
        public static Slider Surgu(Transform ust, float en, float az, float cok, float deger, Action<float> fn) { var r = Kutu(ust, "Surgu"); Olcu(r, -1, 40, 1); var z = Panel(r, KAGIT2, 4); z.rectTransform.anchorMin = new Vector2(0, .5f); z.rectTransform.anchorMax = new Vector2(1, .5f); z.rectTransform.sizeDelta = new Vector2(0, 8); var hit = r.gameObject.AddComponent<Image>(); hit.color = new Color(0, 0, 0, 0); var d = Panel(r, CAY, 4); Doldur(d.rectTransform); d.rectTransform.anchorMin = new Vector2(0, .5f); d.rectTransform.anchorMax = new Vector2(0, .5f); d.rectTransform.sizeDelta = new Vector2(0, 8); var al = Kutu(r, "Alan"); Doldur(al, 13, 0, 13, 0); var t = Kutu(al, "Tutamak"); var ti = t.gameObject.AddComponent<Image>(); ti.sprite = Daire(); ti.color = CAY; t.sizeDelta = new Vector2(26, 0); ti.preserveAspect = true; var s = r.gameObject.AddComponent<Slider>(); s.fillRect = d.rectTransform; s.handleRect = t; s.targetGraphic = ti; s.minValue = az; s.maxValue = cok; s.value = deger; s.onValueChanged.AddListener(v => fn(v)); return s; }

        /// Satır listesi kurar (ince çizgiyle ayrılmış). Boşsa kısa bir açıklama yazar.
        public static void Liste(Transform ust, IEnumerable<Satir> l)
        {
            int n = 0; foreach (var s in l)
            {
                if (n++ > 0) Olcu(Panel(ust, H(0xd9c79d), 0, "Cizgi"), -1, 1); var r = Kutu(ust, "Satir"); Yatay(r, 12, 0, 11); if (s.ikon != null) Olcu(Simge(r, s.ikon, 24, PET), 28, 28);
                var o = Kutu(r, "Orta"); Dikey(o, 1); Olcu(o, -1, -1, 1); Metin(o, s.ad, 17, MUR, kalin); if (!string.IsNullOrEmpty(s.alt)) Metin(o, s.alt, 15, SOLUK); if (s.f != null) { var f = Metin(r, s.f, 17, s.fRenk ?? MUR, kalin, TextAnchor.MiddleRight); f.horizontalOverflow = HorizontalWrapMode.Overflow; }
                if (s.dugme != null) { var b = Dugme(r, s.dugme, s.fn, s.kapali ? Dt.Acik : Dt.Ana, null, null, 15); Kapali(b, s.kapali); }
            }
            if (n == 0) Metin(ust, "Burada henüz bir şey yok.", 15, SOLUK);
        }
        /// Ortada kâğıt pencere açar; dünya akar ama oyuncu girdisi kesilir. İçeriği ic'e ekleyip Yenile() çağır.
        public static Pencere PencereAc(string ad, bool kapatilir = true, float en = 760, Action kapaninca = null)
        {
            G.mesgul++; Girdi.FareBirak(); var p = new Pencere { kapaninca = kapaninca, kapatilir = kapatilir }; p.kok = Kutu(ekranKok, "Pencere"); Doldur(p.kok); var z = p.kok.gameObject.AddComponent<Image>(); z.color = H(0x091823, .55f); var k = Panel(p.kok, KAGIT, 16, "Kagit"); k.raycastTarget = true; p.kutu = k.rectTransform; Yer(p.kutu, .5f, .5f, 0, 0, Mathf.Min(en, boyut.x - 24), 200);
            p.baslik = Metin(p.kutu, ad, 22, PET, baslik, TextAnchor.MiddleLeft); var b = p.baslik.rectTransform; b.anchorMin = new Vector2(0, 1); b.anchorMax = Vector2.one; b.pivot = new Vector2(.5f, 1); b.offsetMin = new Vector2(20, -58); b.offsetMax = new Vector2(-64, -14); if (kapatilir) { var x = Dugme(p.kutu, null, p.Kapat, Dt.Bos, Ikon.kapat, null, 20); UnityEngine.Object.Destroy(x.GetComponent<LayoutElement>()); Yer((RectTransform)x.transform, 1, 1, -10, -12, 46, 46); }
            var s = Kaydirak(p.kutu, out p.ic, 8, 20, 2); Doldur((RectTransform)s.transform, 0, 62, 0, 14); pencereler.Add(p); return p;
        }
        /// Liste penceresi: uret her tıklamadan sonra yeniden çağrılsın diye Yenile verir.
        public static Pencere ListePenceresi(string ad, Func<Pencere, IEnumerable<Satir>> uret, string ust = null) { var p = PencereAc(ad); Action ciz = null; ciz = () => { p.Bosalt(); if (ust != null) Metin(p.ic, ust, 16, SOLUK); var l = new List<Satir>(uret(p)); foreach (var s in l) { var f = s.fn; if (f != null) s.fn = () => { f(); if (p.acik) ciz(); }; } Liste(p.ic, l); p.Yenile(); }; ciz(); return p; }

        // ---- Sağ üstteki kısa mesajlar ve bildirimler
        class Ms { public CanvasGroup g; public float t, s; } static readonly List<Ms> mesajlar = new List<Ms>(); static RectTransform msKok;
        public static void Mesaj(string b, string m, string ik, float sn, Color32? renk)
        {
            if (msKok == null) { msKok = Kutu(mesajKok, "Liste"); Yer(msKok, 1, 1, -12, -136, 320, 10); Dikey(msKok, 7, 0, 0, TextAnchor.UpperRight).childForceExpandWidth = false; Sigdir(msKok, false, true); }
            while (mesajlar.Count >= 3) { UnityEngine.Object.Destroy(mesajlar[0].g.gameObject); mesajlar.RemoveAt(0); } var p = Panel(msKok, KAGIT, 9, "Mesaj"); var g = p.gameObject.AddComponent<CanvasGroup>(); Yatay(p.rectTransform, 10, 13, 9, TextAnchor.UpperLeft); if (ik != null) Olcu(Simge(p.transform, ik, 20, CAY), 22, 22); var o = Kutu(p.transform, "Yazi"); Dikey(o, 0); Metin(o, b, 15, renk ?? MUR, kalin); if (!string.IsNullOrEmpty(m)) Metin(o, m, 14, MUR); mesajlar.Add(new Ms { g = g, t = sn, s = sn });
        }
        /// tur: 0 bilgi, 1 kazanç (yeşil), 2 kayıp (kırmızı)
        public static void KisaMesaj(string m, int tur = 0) => Mesaj(m, null, null, 2.8f, tur == 1 ? YES : tur == 2 ? KIR : MUR);

        /// Ekranı karartır, yazıyı gösterir; ekran tam karanlıkken arada() çalışır.
        public static IEnumerator Perde(string b, string alt, float sn = 1.6f, Action arada = null)
        {
            G.mesgul++; var p = Panel(perdeKok, H(0x07131c), 0, "Perde"); p.raycastTarget = true; Doldur(p.rectTransform); var g = p.gameObject.AddComponent<CanvasGroup>(); var k = Kutu(p.transform, "Yazi"); k.anchorMin = new Vector2(.08f, .5f); k.anchorMax = new Vector2(.92f, .5f); k.sizeDelta = Vector2.zero; Dikey(k, 12, 0, 0, TextAnchor.MiddleCenter); Sigdir(k, false, true); Metin(k, b, 32, KREM, baslik, TextAnchor.MiddleCenter); if (!string.IsNullOrEmpty(alt)) Metin(k, alt, 18, KREM, null, TextAnchor.MiddleCenter);
            for (float t = 0; t < .4f; t += Time.deltaTime) { g.alpha = t / .4f; yield return null; } g.alpha = 1; arada?.Invoke(); yield return new WaitForSeconds(G.test ? .1f : sn); for (float t = 0; t < .4f; t += Time.deltaTime) { g.alpha = 1 - t / .4f; yield return null; } UnityEngine.Object.Destroy(p.gameObject); G.mesgul--;
        }
        /// Dünya noktasını hudKok içindeki birim konuma çevirir; kameranın arkasındaysa false.
        public static bool Ekrana(Vector3 dunya, out Vector2 yer) { var s = Oyun.kam.WorldToScreenPoint(dunya); yer = new Vector2(s.x, s.y) / olcek; return s.z > 0; }
    }
}
