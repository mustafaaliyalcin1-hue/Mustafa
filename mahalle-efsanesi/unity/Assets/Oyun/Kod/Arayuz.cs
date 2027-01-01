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
    public class Satir { public string ikon, ad, alt, f, dugme; public Color32? fRenk; public bool kapali, acik; public Action fn; }   // acik: düğme ana eylem değil, sakin renkte

    /// Açık pencere. ic: içerik (dikey yerleşim, kaydırılır). Yenile(): içerik değişince boyu ayarlar.
    public class Pencere
    {
        public RectTransform kok, kutu, ic; public Text baslik; public bool acik = true; public Action kapaninca; public Func<Tus, bool> tus; public Action<int> rakam; public bool kapatilir;
        internal CanvasGroup g; internal RectTransform alan; internal GameObject cizgi; internal Text para; internal float gecis, istenen, sonEn = -1; internal bool yenilendi; int paraS = int.MinValue;

        public void Kapat() { if (!acik) return; acik = false; Arayuz.pencereler.Remove(this); G.mesgul--; Arayuz.Sondur(this); kapaninca?.Invoke(); }
        public void Bosalt() { for (int i = ic.childCount - 1; i >= 0; i--) { var c = ic.GetChild(i); c.SetParent(null, false); UnityEngine.Object.Destroy(c.gameObject); } }
        /// Başlıkta oyuncunun parasını gösterir (alışveriş). ListePenceresi satırlarda "TL" görürse kendisi açar.
        public void ParaGoster() { if (para != null) return; para = Arayuz.Metin(kutu, "", 15, Arayuz.MUR, Arayuz.kalin, TextAnchor.MiddleRight, "Para"); para.horizontalOverflow = HorizontalWrapMode.Overflow; ParaYaz(); }
        internal void ParaYaz() { if (para == null || paraS == G.k.para) return; paraS = G.k.para; para.text = "<color=#6b5c49>Cebinde</color> " + G.Tl(paraS); }
        public void Yenile()
        {
            if (kutu == null) return; yenilendi = true; if (sonEn >= 0 && Mathf.Abs(kutu.sizeDelta.x - sonEn) > .5f) istenen = kutu.sizeDelta.x;
            Vector2 a = Arayuz.alan; float en = sonEn = Mathf.Min(istenen, a.x - (Arayuz.dikey ? 16 : 24)); bool dar = en < 460; int yan = dar ? 16 : 20; kutu.sizeDelta = new Vector2(en, kutu.sizeDelta.y);
            var v = ic.GetComponent<VerticalLayoutGroup>(); if (v != null && v.padding.left == v.padding.right && (v.padding.left == 16 || v.padding.left == 20) && v.padding.left != yan) v.padding = new RectOffset(yan, yan, v.padding.top, v.padding.bottom);
            // Başlık: sığmazsa punto küçülür; para yazısı genişte sağda, darda başlığın altında
            float ust = para != null && dar ? 80 : 62, pw = 0; if (para != null) { ParaYaz(); pw = Arayuz.YaziEn(para); } float sag = kapatilir ? 62 : yan, bos = en - yan - sag - (para != null && !dar ? pw + 20 : 0);
            Arayuz.Daralt(baslik, bos, 22, 17); var b = baslik.rectTransform; b.offsetMin = new Vector2(yan, -57); b.offsetMax = new Vector2(-(en - yan - bos), -13);
            if (para != null) { para.alignment = dar ? TextAnchor.MiddleLeft : TextAnchor.MiddleRight; if (dar) Arayuz.Yer(para.rectTransform, 0, 1, yan, -54, pw, 20); else Arayuz.Yer(para.rectTransform, 1, 1, -sag - 4, -13, pw, 44); }
            Arayuz.Doldur(alan, 0, ust, 0, 3); ((RectTransform)cizgi.transform).anchoredPosition = new Vector2(0, -ust); LayoutRebuilder.ForceRebuildLayoutImmediate(ic);
            // Dik telefonda üstte kısa mesajlara bir şerit kalır
            float pay = Arayuz.dikey ? 52 : 10, cok = a.y - pay - 10, tam = Mathf.Ceil(ic.rect.height) + ust + 3, boy = Mathf.Min(tam, cok), bosluk = (a.y - boy) / 2;
            kutu.sizeDelta = new Vector2(en, boy); kutu.anchoredPosition = new Vector2(0, Mathf.Round(bosluk < pay ? bosluk - pay : 0)); cizgi.SetActive(tam > cok + .5f);
        }
    }

    /// Düğme durumu: basınca küçülür, kapalıyken yazısı okunur kalır, klavye/kumanda ile gezilir.
    public sealed class DugmeHal : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IPointerExitHandler
    {
        internal Button b; internal Slider surgu; internal Image zemin; internal bool sonra; bool basili, kapali; float s = 1; Color32 z0; Text[] yz; Color32[] yr;
        internal bool Basilir => isActiveAndEnabled && (b != null ? b.IsInteractable() : surgu != null && surgu.IsInteractable());
        public void OnPointerDown(PointerEventData e) { Arayuz.GezBirak(); if (b == null || e.button != PointerEventData.InputButton.Left || !Basilir) return; basili = true; Arayuz.Canlan(this); }
        public void OnPointerUp(PointerEventData e) => basili = false;
        public void OnPointerExit(PointerEventData e) => basili = false;
        void OnDisable() { basili = false; s = 1; transform.localScale = Vector3.one; }
        internal void Vur() { s = .92f; transform.localScale = new Vector3(s, s, 1); Arayuz.Canlan(this); }
        internal bool Adim(float dt) { float h = basili ? .94f : 1; s = Mathf.Lerp(s, h, 1 - Mathf.Exp(-dt * 26)); if (Mathf.Abs(s - h) < .003f) s = h; transform.localScale = new Vector3(s, s, 1); return !basili && s == 1; }
        internal void Kapat(bool v)
        {
            if (kapali == v) return; kapali = v;
            if (v) { bool koyu = Arayuz.KoyuZemin(transform.parent); z0 = zemin.color; if (z0.a > 10) zemin.color = koyu ? Arayuz.Sf(Arayuz.PET2, .5f) : Arayuz.H(0xe2d3ae); yz = GetComponentsInChildren<Text>(true); yr = new Color32[yz.Length]; for (int i = 0; i < yz.Length; i++) { yr[i] = yz[i].color; yz[i].color = koyu ? Arayuz.Sf(Arayuz.KREM, .62f) : Arayuz.SOLUK; } }
            else { zemin.color = z0; for (int i = 0; i < yz.Length; i++) if (yz[i] != null) yz[i].color = yr[i]; }
        }
    }

    /// Liste satırı dizgisi: simge · ad ve alt yazı · fiyat · düğme. Yer daralınca fiyat düğmenin üstüne geçer, yazı ezilmez.
    public sealed class SatirDizgi : LayoutGroup
    {
        internal RectTransform ikon, orta, f, dugme; Image vurgu; bool ust; const float ARA = 12, DIK = 10;
        internal void Vurgula(bool v) { if (v && vurgu == null) { vurgu = Arayuz.Panel(transform, Arayuz.KAGIT2, 9, "Vurgu"); vurgu.gameObject.AddComponent<LayoutElement>().ignoreLayout = true; Arayuz.Doldur(vurgu.rectTransform, -8, 2, -8, 2); vurgu.transform.SetAsFirstSibling(); } if (vurgu != null) vurgu.enabled = v; }
        static float En(RectTransform r) => r == null ? 0 : Mathf.Ceil(LayoutUtility.GetPreferredWidth(r));
        static float Boy(RectTransform r) => r == null ? 0 : Mathf.Ceil(LayoutUtility.GetPreferredHeight(r));
        public override void CalculateLayoutInputHorizontal() { base.CalculateLayoutInputHorizontal(); SetLayoutInputForAxis(120, 320, 1, 0); }
        public override void SetLayoutHorizontal()
        {
            float en = rectTransform.rect.width, x = 0, ef = En(f), ed = En(dugme), eo = En(orta); if (ikon != null) { SetChildAlongAxis(ikon, 0, 0, 28); x = 28 + ARA; }
            float kalan = en - x - (ef > 0 ? ef + 16 : 0) - (ed > 0 ? ed + ARA : 0); ust = ef > 0 && ed > 0 && kalan < Mathf.Min(eo, 200); if (ust) kalan = en - x - Mathf.Max(ef, ed) - 14;
            SetChildAlongAxis(orta, 0, x, Mathf.Max(40, kalan)); if (dugme != null) SetChildAlongAxis(dugme, 0, en - ed, ed); if (f != null) SetChildAlongAxis(f, 0, ust || ed == 0 ? en - ef : en - ed - ARA - ef, ef);
        }
        public override void CalculateLayoutInputVertical() { float hf = Boy(f), hd = Boy(dugme), h = Mathf.Max(ikon != null ? 28 : 0, Mathf.Max(Boy(orta), ust ? hf + 3 + hd : Mathf.Max(hf, hd))) + DIK * 2; SetLayoutInputForAxis(h, h, 0, 1); }
        public override void SetLayoutVertical()
        {
            float b = rectTransform.rect.height, hf = Boy(f), hd = Boy(dugme), ho = Boy(orta); SetChildAlongAxis(orta, 1, Mathf.Round((b - ho) / 2), ho); if (ikon != null) SetChildAlongAxis(ikon, 1, Mathf.Round((b - 28) / 2), 28);
            if (ust) { float y = Mathf.Round((b - hf - 3 - hd) / 2); SetChildAlongAxis(f, 1, y, hf); SetChildAlongAxis(dugme, 1, y + hf + 3, hd); } else { if (f != null) SetChildAlongAxis(f, 1, Mathf.Round((b - hf) / 2), hf); if (dugme != null) SetChildAlongAxis(dugme, 1, Mathf.Round((b - hd) / 2), hd); }
        }
    }

    /// Arayüz takımı: tuval, renkler, yazı tipleri, düğme/panel/liste/pencere kurucuları. 1 birim = 1 CSS pikseli.
    public static class Arayuz
    {
        // Emaye sokak tabelası: koyu petrol + krem, demli çay vurgusu
        public static readonly Color32 PET = H(0x143a52), PET2 = H(0x1d4f6d), PET3 = H(0x0d2839), KREM = H(0xfff3d6), KAGIT = H(0xf7ecd2), KAGIT2 = H(0xebdcb8), MUR = H(0x2b2118), CAY = H(0xd8501a), CAY2 = H(0xb83f10), SARI = H(0xf2b91f), YES = H(0x3b8a57), KIR = H(0xc42a2a), SOLUK = H(0x6b5c49), BEYAZ = H(0xffffff);
        static readonly Color32 KAZANC = H(0x2a6b42);
        public static Color32 H(int c, float a = 1) => new Color32((byte)(c >> 16), (byte)(c >> 8), (byte)c, (byte)(a * 255));
        public static Color32 Sf(Color32 c, float a) { c.a = (byte)(a * 255); return c; }
        public static Font baslik, govde, kalin, ikon;
        public static RectTransform tuval, dokunKok, balonKok, hudKok, ekranKok, mesajKok, perdeKok;   // arkadan öne; hepsi güvenli alana oturur (perde hariç)
        public static float olcek = 1; public static Vector2 boyut, alan; public static bool dikey, kisa;       // boyut: ekran, birim · alan: güvenli alan · dikey: telefon dik · kisa: yatay telefon
        public static event Action boyutDegisti; public static readonly List<Pencere> pencereler = new List<Pencere>(); static readonly List<Pencere> sonenler = new List<Pencere>(); static CanvasScaler sc; static Canvas kokTuval; static int hw, hh; static Vector4 guvenli;

        public static void Kur()
        {
            baslik = Resources.Load<Font>("Yazi/Baslik"); govde = Resources.Load<Font>("Yazi/Govde"); kalin = Resources.Load<Font>("Yazi/Kalin"); ikon = Resources.Load<Font>("Yazi/Ikon");
            var g = new GameObject("Arayuz", typeof(RectTransform), typeof(Canvas), typeof(CanvasScaler), typeof(GraphicRaycaster)); kokTuval = g.GetComponent<Canvas>(); kokTuval.renderMode = RenderMode.ScreenSpaceOverlay; kokTuval.pixelPerfect = true; sc = g.GetComponent<CanvasScaler>(); sc.uiScaleMode = CanvasScaler.ScaleMode.ConstantPixelSize; tuval = (RectTransform)g.transform;
            var e = new GameObject("Olaylar", typeof(EventSystem), typeof(StandaloneInputModule)); e.GetComponent<EventSystem>().sendNavigationEvents = false; dokunKok = Kutu(tuval, "Dokunmatik"); balonKok = Kutu(tuval, "Balonlar"); hudKok = Kutu(tuval, "Gosterge"); ekranKok = Kutu(tuval, "Ekranlar"); mesajKok = Kutu(tuval, "Mesajlar"); perdeKok = Kutu(tuval, "Perde"); Doldur(perdeKok);
            // Her katman kendi tuvalinde: joystick ya da balon kıpırdayınca bütün arayüz yeniden kurulmaz
            AltTuval(dokunKok, true, false); AltTuval(balonKok, false, false); AltTuval(hudKok, true); AltTuval(ekranKok, true); AltTuval(mesajKok, false); AltTuval(perdeKok, true); Boyutla();
            Olay.Dinle("bildirim", o => { var b = (KBildirim)o; Ses.Cal("zil"); if (b.b == null || !b.b.StartsWith("Yeni unvan", StringComparison.Ordinal)) Mesaj(b.b, b.m, b.t, 5.2f, null); });   // unvanı tabela gösterir
            Olay.Dinle("para", o => { var p = (Hareket)o; MesajKoy(ParaYazi(p.n, p.neden), null, null, 2.8f, p.n > 0 ? KAZANC : KIR, p.neden ?? "", p.n); Ses.Cal(p.n > 0 ? "para" : "gider"); });
        }
        internal static void AltTuval(RectTransform r, bool dokunulur, bool keskin = true) { var c = r.gameObject.AddComponent<Canvas>(); if (!keskin) { c.overridePixelPerfect = true; c.pixelPerfect = false; } if (dokunulur) r.gameObject.AddComponent<GraphicRaycaster>(); }
        static void Boyutla()
        {
            hw = Screen.width; hh = Screen.height; float w = hw < 64 ? 1280 : hw, h = hh < 64 ? 720 : hh, d = Kopru.Dpr(); Vector2 css = new Vector2(w, h) / d; float ek = Mathf.Clamp(Mathf.Min(css.x / 1280, css.y / 720), 1, 1.6f); if (Girdi.mobil) ek = 1; olcek = d * ek; sc.scaleFactor = olcek; kokTuval.scaleFactor = olcek; boyut = new Vector2(w, h) / olcek; dikey = h > w; kisa = !dikey && boyut.y < 560;
            guvenli = Kopru.Guvenli(); var gv = guvenli / ek; alan = new Vector2(boyut.x - gv.x - gv.z, boyut.y - gv.y - gv.w); foreach (var r in new[] { dokunKok, balonKok, hudKok, ekranKok, mesajKok }) Doldur(r, gv.x, gv.y, gv.z, gv.w); boyutDegisti?.Invoke(); for (int i = 0; i < pencereler.Count; i++) if (pencereler[i].yenilendi) pencereler[i].Yenile(); bolgeT = 0; bolge = -1;
        }
        static readonly Tus[] PENTUS = { Tus.Geri, Tus.Etk, Tus.Onay };
        /// Her karede: ekran boyu, pencere tuşları ve geçişleri, düğme tepkisi, kısa mesajlar.
        public static void Adim(float dt)
        {
            if (Screen.width != hw || Screen.height != hh || ((G.kare & 63) == 0 && Kopru.Guvenli() != guvenli)) Boyutla();
            if (pencereler.Count > 0)
            {
                var p = pencereler[pencereler.Count - 1]; p.ParaYaz(); if (Girdi.rakam > 0) p.rakam?.Invoke(Girdi.rakam);
                foreach (var t in PENTUS) if (p.acik && Girdi.Bas(t)) { if (gezAktif && t != Tus.Geri && secili != null) Tikla(); else if (!(p.tus?.Invoke(t) ?? false) && t == Tus.Geri && p.kapatilir) p.Kapat(); }
            }
            else if (gezAktif && secili != null && (Girdi.Bas(Tus.Onay) || Girdi.Bas(Tus.Etk))) Tikla();
            if (gezAktif) GezAdim(); for (int i = canli.Count - 1; i >= 0; i--) if (canli[i] == null || canli[i].Adim(dt)) canli.RemoveAt(i);
            for (int i = 0; i < pencereler.Count; i++) { var p = pencereler[i]; if (p.gecis >= 1 || p.kok == null) continue; if (!p.yenilendi) p.Yenile(); p.gecis = Mathf.Min(1, p.gecis + dt / .13f); float q = 1 - p.gecis, s = 1 - .05f * q * q; p.g.alpha = Mathf.Min(1, p.gecis * 1.7f); p.kutu.localScale = new Vector3(s, s, 1); }
            for (int i = sonenler.Count - 1; i >= 0; i--) { var p = sonenler[i]; if (p.kok == null) { sonenler.RemoveAt(i); continue; } p.gecis = Mathf.Min(p.gecis, 1) - dt / .11f; if (p.gecis <= 0) { UnityEngine.Object.Destroy(p.kok.gameObject); sonenler.RemoveAt(i); } else { p.g.alpha = p.gecis; float s = .96f + .04f * p.gecis; p.kutu.localScale = new Vector3(s, s, 1); } }
            if (mesajlar.Count > 0) MesajAdim(dt);
        }
        internal static void Sondur(Pencere p) { if (p.kok == null) return; p.kok.name = "Kapanan"; p.g.blocksRaycasts = p.g.interactable = false; sonenler.Add(p); bolgeT = 0; }

        // ---- Kurucular
        public static RectTransform Kutu(Transform ust, string ad = "Kutu") { var g = new GameObject(ad, typeof(RectTransform)); var r = (RectTransform)g.transform; r.SetParent(ust, false); return r; }
        public static void Doldur(RectTransform r, float sol = 0, float ust = 0, float sag = 0, float alt = 0) { r.anchorMin = Vector2.zero; r.anchorMax = Vector2.one; r.pivot = new Vector2(.5f, .5f); r.offsetMin = new Vector2(sol, alt); r.offsetMax = new Vector2(-sag, -ust); }
        /// Köşeye/kenara sabitler: capa (0,0 sol alt · 1,1 sağ üst) hem çapa hem pivottur; x,y içeri doğru uzaklık değil, doğrudan konumdur.
        public static RectTransform Yer(RectTransform r, float cx, float cy, float x, float y, float en, float boy) { r.anchorMin = r.anchorMax = r.pivot = new Vector2(cx, cy); r.anchoredPosition = new Vector2(x, y); r.sizeDelta = new Vector2(en, boy); return r; }
        // Yuvarlak köşeli zemin ve çerçeve. Birim başına piksel yüksek tutulur: yoksa Image en az 80 birim yer ister, kutular gereksiz büyür.
        static Sprite yuvarlak, cerceve, daire, dilim;
        static Sprite Yuv(bool bos)
        {
            const int N = 96, R = 40, K = 10; var t = new Texture2D(N, N, TextureFormat.RGBA32, true) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Trilinear }; var p = new Color32[N * N];
            for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { float dx = Mathf.Max(R - x - .5f, x + .5f - (N - R), 0), dy = Mathf.Max(R - y - .5f, y + .5f - (N - R), 0), d = R - Mathf.Sqrt(dx * dx + dy * dy), a = Mathf.Clamp01(d + .5f) * (bos ? Mathf.Clamp01(K - d + .5f) : 1); p[y * N + x] = new Color32(255, 255, 255, (byte)(a * 255)); }
            t.SetPixels32(p); t.Apply(true); return Sprite.Create(t, new Rect(0, 0, N, N), new Vector2(.5f, .5f), 4000, 0, SpriteMeshType.FullRect, new Vector4(R, R, R, R));
        }
        public static Sprite Daire() { if (daire != null) return daire; const int N = 128; var t = new Texture2D(N, N, TextureFormat.RGBA32, true) { wrapMode = TextureWrapMode.Clamp }; var p = new Color32[N * N]; for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { float dx = x + .5f - N / 2, dy = y + .5f - N / 2, a = Mathf.Clamp01(N / 2 - 1 - Mathf.Sqrt(dx * dx + dy * dy) + .5f); p[y * N + x] = new Color32(255, 255, 255, (byte)(a * 255)); } t.SetPixels32(p); t.Apply(); return daire = Sprite.Create(t, new Rect(0, 0, N, N), new Vector2(.5f, .5f), 100); }
        /// Köşeleri yuvarlatılmış düz renk panel. yari 0: köşeli.
        public static Image Panel(Transform ust, Color32 renk, float yari = 9, string ad = "Panel") { var r = Kutu(ust, ad); var i = r.gameObject.AddComponent<Image>(); i.color = renk; i.raycastTarget = false; if (yari > 0) { i.sprite = yuvarlak != null ? yuvarlak : yuvarlak = Yuv(false); i.type = Image.Type.Sliced; i.pixelsPerUnitMultiplier = 1 / yari; } return i; }
        /// İçi boş yuvarlak çerçeve (çizgi kalınlığı yari/4); üstünü doldurur, yerleşimi etkilemez. tasma: dışarı taşma (eksi: içeri).
        public static Image Cerceve(Transform ust, Color32 renk, float yari = 8, float tasma = 0) { var r = Kutu(ust, "Cerceve"); r.gameObject.AddComponent<LayoutElement>().ignoreLayout = true; var i = r.gameObject.AddComponent<Image>(); i.color = renk; i.raycastTarget = false; i.sprite = cerceve != null ? cerceve : cerceve = Yuv(true); i.type = Image.Type.Sliced; i.fillCenter = false; i.pixelsPerUnitMultiplier = 1 / yari; Doldur(r, -tasma, -tasma, -tasma, -tasma); return i; }
        public static Text Metin(Transform ust, string s, int boy, Color32 renk, Font f = null, TextAnchor hiza = TextAnchor.UpperLeft, string ad = "Metin") { var r = Kutu(ust, ad); var t = r.gameObject.AddComponent<Text>(); t.font = f ?? govde; t.fontSize = boy; t.color = renk; t.alignment = hiza; t.text = s; t.raycastTarget = false; t.horizontalOverflow = HorizontalWrapMode.Wrap; t.verticalOverflow = VerticalWrapMode.Overflow; t.supportRichText = true; t.lineSpacing = f == baslik ? .95f : 1; return t; }
        public static Text Simge(Transform ust, string s, int boy, Color32 renk) { var t = Metin(ust, s, boy, renk, ikon, TextAnchor.MiddleCenter, "Simge"); t.horizontalOverflow = HorizontalWrapMode.Overflow; ((RectTransform)t.transform).sizeDelta = new Vector2(boy, boy); return t; }
        /// Yazının tek satırda kaplayacağı en · verilen ende tutacağı boy · ene sığana dek punto küçültme.
        public static float YaziEn(Text t) => Mathf.Ceil(t.preferredWidth) + 1;
        public static float YaziBoy(Text t, float en) => Mathf.Ceil(t.cachedTextGeneratorForLayout.GetPreferredHeight(t.text, t.GetGenerationSettings(new Vector2(en, 0))) / t.pixelsPerUnit);
        public static void Daralt(Text t, float en, int cok, int az) { t.fontSize = cok; float w = t.preferredWidth; if (w > en) t.fontSize = Mathf.Max(az, Mathf.FloorToInt(cok * en / w)); }
        /// Yazıya sert alt gölge (başlık ve gösterge yazıları).
        public static T Golge<T>(T g, float d = 2, Color32? renk = null) where T : Graphic { var s = g.gameObject.AddComponent<Shadow>(); s.effectColor = renk ?? new Color32(0, 0, 0, 130); s.effectDistance = new Vector2(0, -d); return g; }
        public static LayoutElement Olcu(Component c, float en = -1, float boy = -1, float esnek = -1) { var l = c.GetComponent<LayoutElement>() ?? c.gameObject.AddComponent<LayoutElement>(); if (en >= 0) l.preferredWidth = l.minWidth = en; if (boy >= 0) l.preferredHeight = l.minHeight = boy; if (esnek >= 0) l.flexibleWidth = esnek; return l; }
        public static VerticalLayoutGroup Dikey(RectTransform r, float ara = 8, int yan = 0, int dik = 0, TextAnchor hiza = TextAnchor.UpperLeft) { var v = r.gameObject.AddComponent<VerticalLayoutGroup>(); v.spacing = ara; v.padding = new RectOffset(yan, yan, dik, dik); v.childAlignment = hiza; v.childControlWidth = v.childControlHeight = true; v.childForceExpandHeight = false; v.childForceExpandWidth = true; return v; }
        public static HorizontalLayoutGroup Yatay(RectTransform r, float ara = 8, int yan = 0, int dik = 0, TextAnchor hiza = TextAnchor.MiddleLeft) { var v = r.gameObject.AddComponent<HorizontalLayoutGroup>(); v.spacing = ara; v.padding = new RectOffset(yan, yan, dik, dik); v.childAlignment = hiza; v.childControlWidth = v.childControlHeight = true; v.childForceExpandHeight = v.childForceExpandWidth = false; return v; }
        public static void Sigdir(RectTransform r, bool en, bool boy) { var f = r.gameObject.AddComponent<ContentSizeFitter>(); f.horizontalFit = en ? ContentSizeFitter.FitMode.PreferredSize : ContentSizeFitter.FitMode.Unconstrained; f.verticalFit = boy ? ContentSizeFitter.FitMode.PreferredSize : ContentSizeFitter.FitMode.Unconstrained; }
        /// Düğme: en az 44 birim yüksek (uzun yazıda büyür); basınca hafif küçülür, tık sesi çıkarır. sag: sağa yaslı ek yazı (fiyat gibi).
        public static Button Dugme(Transform ust, string yazi, Action fn, Dt tip = Dt.Normal, string ik = null, string sag = null, int boy = 17)
        {
            Color32 z = tip == Dt.Ana ? CAY : tip == Dt.Acik ? KAGIT2 : tip == Dt.Kirmizi ? KIR : tip == Dt.Bos ? new Color32(0, 0, 0, 0) : PET2, y = tip == Dt.Acik || tip == Dt.Bos ? MUR : KREM; var p = Panel(ust, z, 9, "Dugme"); var r = p.rectTransform; Yatay(r, 9, yazi == null ? 8 : 16, 8, yazi == null || sag == null ? TextAnchor.MiddleCenter : TextAnchor.MiddleLeft); var l = r.gameObject.AddComponent<LayoutElement>(); l.minHeight = Mathf.Max(44, Mathf.Round(boy * 2.6f)); l.minWidth = 44;
            if (ik != null) Olcu(Simge(r, ik, boy + 4, y), boy + 5, boy + 5); if (yazi != null) { var m = Metin(r, yazi, boy, y, kalin, ik == null && sag == null ? TextAnchor.MiddleCenter : TextAnchor.MiddleLeft); if (sag != null) Olcu(m, -1, -1, 1); }
            if (sag != null) { var s = Metin(r, sag, boy - 1, tip == Dt.Acik ? CAY2 : SARI, kalin, TextAnchor.MiddleRight); s.horizontalOverflow = HorizontalWrapMode.Overflow; Olcu(s, YaziEn(s)); }
            return Basilsin(p, fn);
        }
        /// Paneli düğme yapar (basınca küçülme, tık sesi, klavyeyle gezinme).
        public static Button Basilsin(Image p, Action fn)
        {
            p.raycastTarget = true; var b = p.gameObject.AddComponent<Button>(); var c = b.colors; c.highlightedColor = new Color(1.12f, 1.12f, 1.12f); c.pressedColor = new Color(.86f, .86f, .86f); c.selectedColor = Color.white; c.disabledColor = new Color(1, 1, 1, .8f); c.fadeDuration = .05f; b.colors = c; var nv = b.navigation; nv.mode = Navigation.Mode.None; b.navigation = nv;
            b.onClick.AddListener(() => { Ses.Cal("tik"); fn?.Invoke(); }); var h = p.gameObject.AddComponent<DugmeHal>(); h.b = b; h.zemin = p; return b;
        }
        /// Düğmeyi kapatır/açar. Kapalı düğme soluk ama okunur.
        public static void Kapali(Button b, bool v) { b.interactable = !v; if (b.TryGetComponent<DugmeHal>(out var h)) h.Kapat(v); else { var g = b.GetComponent<CanvasGroup>() ?? b.gameObject.AddComponent<CanvasGroup>(); g.alpha = v ? .6f : 1; } }
        internal static bool KoyuZemin(Transform t) { for (; t != null; t = t.parent) if (t.TryGetComponent<Image>(out var i) && i.color.a > .5f) { Color c = i.color; return c.r * .3f + c.g * .59f + c.b * .11f < .45f; } return true; }
        static readonly List<DugmeHal> canli = new List<DugmeHal>(); internal static void Canlan(DugmeHal h) { if (!canli.Contains(h)) canli.Add(h); }
        /// Dikey kaydırılan alan; ic'e ekle. İçerik boyu kendiliğinden ölçülür; sığmazsa sağda ince kaydırma çubuğu çıkar.
        public static ScrollRect Kaydirak(Transform ust, out RectTransform ic, float ara = 0, int yan = 0, int dik = 0)
        {
            var k = Kutu(ust, "Kaydirak"); var i = k.gameObject.AddComponent<Image>(); i.color = new Color(0, 0, 0, 0); k.gameObject.AddComponent<RectMask2D>(); ic = Kutu(k, "Icerik"); ic.anchorMin = new Vector2(0, 1); ic.anchorMax = Vector2.one; ic.pivot = new Vector2(.5f, 1); ic.offsetMin = ic.offsetMax = Vector2.zero; Dikey(ic, ara, yan, dik); Sigdir(ic, false, true); var s = k.gameObject.AddComponent<ScrollRect>(); s.content = ic; s.viewport = k; s.horizontal = false; s.movementType = ScrollRect.MovementType.Clamped; s.scrollSensitivity = 30;
            var c = Panel(k, Sf(SOLUK, .2f), 2.5f, "Cubuk"); c.raycastTarget = true; c.raycastPadding = new Vector4(-6, 0, -4, 0); var cr = c.rectTransform; cr.anchorMin = new Vector2(1, 0); cr.anchorMax = Vector2.one; cr.pivot = new Vector2(1, .5f); cr.sizeDelta = new Vector2(5, -12); cr.anchoredPosition = new Vector2(yan >= 14 ? -5 : -1, 0); var t = Panel(cr, Sf(SOLUK, .85f), 2.5f, "Tutamak"); t.raycastTarget = true; Doldur(t.rectTransform);
            var sb = c.gameObject.AddComponent<Scrollbar>(); sb.transition = Selectable.Transition.None; sb.handleRect = t.rectTransform; sb.direction = Scrollbar.Direction.BottomToTop; s.verticalScrollbar = sb; s.verticalScrollbarVisibility = ScrollRect.ScrollbarVisibility.AutoHide; return s;
        }
        public static Slider Surgu(Transform ust, float en, float az, float cok, float deger, Action<float> fn) { var r = Kutu(ust, "Surgu"); Olcu(r, -1, 44, 1); var z = Panel(r, KAGIT2, 4); z.rectTransform.anchorMin = new Vector2(0, .5f); z.rectTransform.anchorMax = new Vector2(1, .5f); z.rectTransform.sizeDelta = new Vector2(0, 8); var hit = r.gameObject.AddComponent<Image>(); hit.color = new Color(0, 0, 0, 0); var d = Panel(r, CAY, 4); Doldur(d.rectTransform); d.rectTransform.anchorMin = new Vector2(0, .5f); d.rectTransform.anchorMax = new Vector2(0, .5f); d.rectTransform.sizeDelta = new Vector2(0, 8); var al = Kutu(r, "Alan"); Doldur(al, 13, 0, 13, 0); var t = Kutu(al, "Tutamak"); var ti = t.gameObject.AddComponent<Image>(); ti.sprite = Daire(); ti.color = CAY; t.sizeDelta = new Vector2(26, 0); ti.preserveAspect = true; var s = r.gameObject.AddComponent<Slider>(); s.fillRect = d.rectTransform; s.handleRect = t; s.targetGraphic = ti; s.minValue = az; s.maxValue = cok; s.value = deger; s.onValueChanged.AddListener(v => fn(v)); r.gameObject.AddComponent<DugmeHal>().surgu = s; return s; }

        /// Satır listesi kurar (ince çizgiyle ayrılmış). Boşsa kısa bir açıklama yazar.
        public static void Liste(Transform ust, IEnumerable<Satir> l)
        {
            var k = Kutu(ust, "Liste"); Dikey(k, 0); int n = 0; foreach (var s in l)
            {
                if (n++ > 0) Olcu(Panel(k, H(0xd9c79d), 0, "Cizgi"), -1, 1); var r = Kutu(k, "Satir"); var d = r.gameObject.AddComponent<SatirDizgi>(); if (s.ikon != null) d.ikon = Simge(r, s.ikon, 24, PET).rectTransform;
                d.orta = Kutu(r, "Orta"); Dikey(d.orta, 2); Metin(d.orta, s.ad, 17, MUR, kalin); if (!string.IsNullOrEmpty(s.alt)) Metin(d.orta, s.alt, 15, SOLUK); if (s.f != null) { var f = Metin(r, s.f, 17, s.fRenk ?? MUR, kalin, TextAnchor.MiddleRight); f.horizontalOverflow = HorizontalWrapMode.Overflow; d.f = f.rectTransform; }
                if (s.dugme != null) { var b = Dugme(r, s.dugme, s.fn, s.kapali || s.acik ? Dt.Acik : Dt.Ana, null, null, 15); Kapali(b, s.kapali); d.dugme = (RectTransform)b.transform; }
            }
            if (n == 0) Metin(k, "Burada henüz bir şey yok.", 15, SOLUK);
        }
        /// Ortada kâğıt pencere açar; dünya akar ama oyuncu girdisi kesilir. İçeriği ic'e ekleyip Yenile() çağır.
        public static Pencere PencereAc(string ad, bool kapatilir = true, float en = 760, Action kapaninca = null)
        {
            G.mesgul++; Girdi.FareBirak(); var p = new Pencere { kapaninca = kapaninca, kapatilir = kapatilir, istenen = en }; p.kok = Kutu(ekranKok, "Pencere"); Doldur(p.kok); p.g = p.kok.gameObject.AddComponent<CanvasGroup>(); p.g.alpha = 0; var z = p.kok.gameObject.AddComponent<Image>(); z.color = H(0x091823, .55f); var k = Panel(p.kok, KAGIT, 16, "Kagit"); k.raycastTarget = true; p.kutu = k.rectTransform; Yer(p.kutu, .5f, .5f, 0, 0, Mathf.Min(en, alan.x - (dikey ? 16 : 24)), 200); p.sonEn = p.kutu.sizeDelta.x;
            p.baslik = Metin(p.kutu, ad, 22, PET, baslik, TextAnchor.MiddleLeft); var b = p.baslik.rectTransform; b.anchorMin = new Vector2(0, 1); b.anchorMax = Vector2.one; b.pivot = new Vector2(.5f, 1); b.offsetMin = new Vector2(20, -57); b.offsetMax = new Vector2(-64, -13); if (kapatilir) { var x = Dugme(p.kutu, null, p.Kapat, Dt.Bos, Ikon.kapat, null, 20); x.GetComponent<DugmeHal>().sonra = true; UnityEngine.Object.Destroy(x.GetComponent<LayoutElement>()); var xr = Yer((RectTransform)x.transform, 1, 1, -10, -12, 46, 46); xr.pivot = new Vector2(.5f, .5f); xr.anchoredPosition = new Vector2(-33, -35); }
            var s = Kaydirak(p.kutu, out p.ic, 8, 20, 2); p.ic.GetComponent<VerticalLayoutGroup>().padding = new RectOffset(20, 20, 4, 18); p.alan = (RectTransform)s.transform; Doldur(p.alan, 0, 62, 0, 3); var c = Panel(p.kutu, H(0xd9c79d), 0, "Cizgi").rectTransform; c.anchorMin = new Vector2(0, 1); c.anchorMax = Vector2.one; c.pivot = new Vector2(.5f, 1); c.sizeDelta = new Vector2(0, 1); p.cizgi = c.gameObject; c.gameObject.SetActive(false); seciliSira = 0; pencereler.Add(p); bolgeT = 0; return p;
        }
        /// Liste penceresi: uret her tıklamadan sonra yeniden çağrılır; kaydırma ve seçim yerinde kalır.
        public static Pencere ListePenceresi(string ad, Func<Pencere, IEnumerable<Satir>> uret, string ust = null)
        {
            var p = PencereAc(ad); Action ciz = null; ciz = () =>
            {
                float y = p.ic.anchoredPosition.y; var l = new List<Satir>(uret(p)); if (!p.acik) return; p.Bosalt(); if (ust != null) Metin(p.ic, ust, 16, SOLUK); foreach (var s in l) { if ((s.f != null && s.f.Contains("TL")) || (s.dugme != null && s.dugme.Contains("TL"))) p.ParaGoster(); var f = s.fn; if (f != null) s.fn = () => { f(); if (p.acik) ciz(); }; }
                Liste(p.ic, l); p.Yenile(); p.ic.anchoredPosition = new Vector2(0, Mathf.Clamp(y, 0, Mathf.Max(0, p.ic.rect.height - p.alan.rect.height)));
            }; ciz(); return p;
        }

        // ---- Klavye/kumanda ile gezinme. Girdi yön tuşuna basılınca Gez'i çağırır; Onay ya da E seçileni tıklar. Pencere, konuşma, telefon ve menüdeki bütün Arayuz düğmelerinde çalışır.
        static bool gezAktif; static DugmeHal secili; static int seciliSira; static GameObject secCer; static SatirDizgi secSatir; static readonly List<DugmeHal> aday = new List<DugmeHal>();
        public static bool Geziliyor => gezAktif && secili != null; internal static int SeciliSira => Geziliyor ? seciliSira : -1;
        static Transform GezKok() { if (pencereler.Count > 0) return pencereler[pencereler.Count - 1].kutu; for (int i = ekranKok.childCount - 1; i >= 0; i--) { var c = ekranKok.GetChild(i); if (c.gameObject.activeInHierarchy && c.name != "Kapanan") return c; } return null; }
        static bool Adaylar() { aday.Clear(); var k = GezKok(); if (k == null) return false; k.GetComponentsInChildren(false, aday); for (int i = aday.Count - 1; i >= 0; i--) if (!aday[i].Basilir) aday.RemoveAt(i); return aday.Count > 0; }
        /// dx: sağ +1 · dy: yukarı +1. Seçim yoksa ilk düğmeyi seçer; sürgüde sağ/sol değeri değiştirir.
        public static void Gez(int dx, int dy)
        {
            if (!Adaylar()) { GezBirak(); return; } int s = secili != null ? aday.IndexOf(secili) : -1; if (!gezAktif || s < 0) { gezAktif = true; int ilk = 0; while (ilk < aday.Count - 1 && aday[ilk].sonra) ilk++; Sec(ilk); return; }
            if (secili.surgu != null && dx != 0) { var q = secili.surgu; q.value += dx * (q.maxValue - q.minValue) * .05f; return; }
            Vector3 o = Orta(secili); float en = 1e9f; int b = -1; for (int i = 0; i < aday.Count; i++) { if (i == s) continue; Vector3 d = (Orta(aday[i]) - o) / olcek; float ileri = d.x * dx + d.y * dy, yan = Mathf.Abs(d.x * dy) + Mathf.Abs(d.y * dx); if (ileri < 6) continue; float p = ileri + yan * (dy != 0 ? .6f : 3); if (p < en) { en = p; b = i; } } if (b >= 0) { Ses.Cal("tik", .5f); Sec(b); }
        }
        static readonly Vector3[] kose = new Vector3[4]; static Vector3 Orta(DugmeHal h) { ((RectTransform)h.transform).GetWorldCorners(kose); return (kose[0] + kose[2]) / 2; }
        static void Sec(int i)
        {
            if (secCer != null) UnityEngine.Object.Destroy(secCer); if (secSatir != null) secSatir.Vurgula(false); secili = aday[i]; seciliSira = i; var r = (RectTransform)secili.transform; secCer = Cerceve(r, KoyuZemin(r.parent) ? SARI : PET, 12, 4).gameObject; if (r.parent.TryGetComponent(out secSatir)) { secSatir.Vurgula(true); r = (RectTransform)r.parent; }
            var s = r.GetComponentInParent<ScrollRect>(); if (s == null) return; var v = s.viewport; r.GetWorldCorners(kose); float ust = v.InverseTransformPoint(kose[1]).y - v.rect.yMax + 6, alt = v.rect.yMin + 6 - v.InverseTransformPoint(kose[0]).y, k = ust > 0 ? -ust : alt > 0 ? alt : 0; if (k != 0) { s.StopMovement(); s.content.anchoredPosition = new Vector2(0, Mathf.Clamp(s.content.anchoredPosition.y + k, 0, Mathf.Max(0, s.content.rect.height - v.rect.height))); }
        }
        static void GezAdim() { var k = GezKok(); if (k == null) { GezBirak(); return; } if (secili == null || !secili.isActiveAndEnabled || !secili.transform.IsChildOf(k)) { secili = null; if (Adaylar()) Sec(Mathf.Clamp(seciliSira, 0, aday.Count - 1)); } }
        static void Tikla() { var h = secili; if (h == null || h.b == null || !h.Basilir) return; h.Vur(); h.b.onClick.Invoke(); }
        internal static void GezBirak() { if (!gezAktif && secili == null) return; gezAktif = false; secili = null; if (secCer != null) UnityEngine.Object.Destroy(secCer); if (secSatir != null) secSatir.Vurgula(false); secSatir = null; }

        // ---- Kısa mesajlar: sağdan kayar, içeriğe göre daralır, aynısı birleşir; açık pencere ve konuşmadan kaçar.
        sealed class Ms { public string ad; public int tutar; public RectTransform r; public CanvasGroup g; public Image z; public Text b, m, ik; public float t, gir, y, hy, en, boy, vur; public bool yeni = true; }
        static readonly List<Ms> mesajlar = new List<Ms>(); static int bolge = -1; static float bolgeT, bX, bUst, bEn, bBoy; internal static int MesajSay => mesajlar.Count; internal static int MesajTutar => mesajlar.Count > 0 ? mesajlar[mesajlar.Count - 1].tutar : 0;
        /// Mesaj sütununun üst kenarı (güvenli alanın üstünden). Gosterge, mini haritaya ve görev kutusuna göre ayarlar.
        public static float mesajUst = 162;
        public static void Mesaj(string b, string m, string ik, float sn, Color32? renk) => MesajKoy(b, m, ik, sn, renk, null, 0);
        /// tur: 0 bilgi, 1 kazanç (yeşil), 2 kayıp (kırmızı)
        public static void KisaMesaj(string m, int tur = 0) => Mesaj(m, null, null, 2.8f, tur == 1 ? KAZANC : tur == 2 ? KIR : MUR);
        static string ParaYazi(int n, string neden) => (n > 0 ? "+" : "–") + G.Tl(Mathf.Abs(n)) + (string.IsNullOrEmpty(neden) ? "" : " · " + neden);
        static void MesajKoy(string b, string m, string ik, float sn, Color32? renk, string neden, int tutar)
        {
            string ad = neden != null ? (tutar > 0 ? "+" : "-") + neden : b + "|" + m; sn = Mathf.Max(sn, 1.4f + .045f * (b.Length + (m?.Length ?? 0)));
            foreach (var x in mesajlar) if (x.ad == ad && x.t > .2f) { if (neden != null) { x.tutar += tutar; x.b.text = ParaYazi(x.tutar, neden); } x.t = Mathf.Max(x.t, sn); x.vur = 1; MesajOlc(x); Diz(); return; }
            BolgeYenile(); var p = Panel(mesajKok, KAGIT, 9, "Mesaj"); var q = new Ms { ad = ad, tutar = tutar, r = p.rectTransform, z = p, g = p.gameObject.AddComponent<CanvasGroup>(), t = sn }; q.g.alpha = 0; if (ik != null) { q.ik = Simge(q.r, ik, 20, CAY); Yer(q.ik.rectTransform, 0, 1, 11, -8, 22, 22); } q.b = Metin(q.r, b, 15, renk ?? MUR, kalin); if (!string.IsNullOrEmpty(m)) q.m = Metin(q.r, m, 14, MUR); mesajlar.Add(q); MesajOlc(q); Diz();
        }
        static void MesajOlc(Ms q) { float sol = q.ik != null ? 41 : 13, w = Mathf.Min(bEn - sol - 13, Mathf.Max(YaziEn(q.b), q.m != null ? YaziEn(q.m) : 0)), h = YaziBoy(q.b, w); Yer(q.b.rectTransform, 0, 1, sol, -8, w, h); if (q.m != null) { float hm = YaziBoy(q.m, w); Yer(q.m.rectTransform, 0, 1, sol, -9 - h, w, hm); h += hm + 1; } q.en = sol + w + 13; q.boy = Mathf.Max(h, q.ik != null ? 22 : 0) + 17; q.z.color = bolge == 2 ? KAGIT2 : KAGIT; Yer(q.r, 1, 1, q.r.anchoredPosition.x, q.r.anchoredPosition.y, q.en, q.boy); }
        static void MesajSil(int i) { if (mesajlar[i].r != null) UnityEngine.Object.Destroy(mesajlar[i].r.gameObject); mesajlar.RemoveAt(i); }
        /// Sığmayan eskiler gider, kalanlar alt alta dizilir. Üst şeritte ve pencere başlığında yalnızca son mesaj durur.
        static void Diz() { float top = -6; foreach (var q in mesajlar) top += q.boy + 6; while (mesajlar.Count > 1 && (bolge > 0 || mesajlar.Count > 3 || top > bBoy)) { top -= mesajlar[0].boy + 6; MesajSil(0); } float y = bUst; foreach (var q in mesajlar) { q.hy = bolge > 0 ? bUst + Mathf.Max(0, Mathf.Round((bBoy - q.boy) / 2)) : y; y += q.boy + 6; } }
        static void BolgeYenile() { bolgeT = .12f; float en = bEn, x = bX, u = bUst; int b = BolgeBul(); if (b == bolge && en == bEn && x == bX && u == bUst) return; bool atla = b != bolge; bolge = b; foreach (var q in mesajlar) { MesajOlc(q); if (atla) q.yeni = true; } Diz(); }
        /// 0: mini haritanın altındaki sütun · 1: ekranın üst şeridi · 2: pencerenin başlık satırı
        static int BolgeBul()
        {
            bX = 12; bUst = mesajUst; bEn = Mathf.Min(dikey ? 270 : 320, alan.x * .72f); bBoy = kisa ? 96 : dikey ? 240 : 300; if (!Engel(out float x0, out float y0, out float x1)) return 0;
            if (y0 >= bUst + 44) { bBoy = Mathf.Min(bBoy, y0 - bUst - 8); return 0; } if (alan.x - x1 >= 200) { bEn = Mathf.Min(bEn, alan.x - x1 - 24); return 0; }
            float en = Mathf.Min(440, alan.x - 24); if (y0 < 42 && pencereler.Count > 0) { var p = pencereler[pencereler.Count - 1]; float sol = x0 + 34 + YaziEn(p.baslik), sag = x1 - 70 - (p.para != null ? YaziEn(p.para) + 12 : 0); if (sag - sol >= 150) { bX = alan.x - sag; bEn = sag - sol; bUst = y0 + 12; bBoy = 46; return 2; } }
            bEn = en; bUst = y0 >= 42 ? 2 : 4; bBoy = y0 >= 42 ? y0 - 4 : 38; return 1;
        }
        /// Açık pencere/konuşma/telefon kâğıdının kapladığı yer (birim, sol üstten). ekranKok'taki her panel sayılır; tam ekran karartma sayılmaz.
        static bool Engel(out float x0, out float y0, out float x1)
        {
            x0 = y0 = 1e9f; x1 = -1e9f; mesajKok.GetWorldCorners(kose); float sol = kose[1].x, ust = kose[1].y; bool v = false; for (int i = 0; i < ekranKok.childCount; i++) { var c = (RectTransform)ekranKok.GetChild(i); if (!c.gameObject.activeInHierarchy || c.name == "Kapanan") continue; bool dolu = c.TryGetComponent<Image>(out var im) && im.color.a > .5f; if (dolu && Kat(c, sol, ust, ref x0, ref y0, ref x1)) { v = true; continue; } for (int j = 0; j < c.childCount; j++) { var q = (RectTransform)c.GetChild(j); if (q.gameObject.activeInHierarchy && q.TryGetComponent<Image>(out im) && im.color.a > .5f && Kat(q, sol, ust, ref x0, ref y0, ref x1)) v = true; } } return v;
        }
        static bool Kat(RectTransform r, float sol, float ust, ref float x0, ref float y0, ref float x1) { r.GetWorldCorners(kose); float a = (kose[1].x - sol) / olcek, b = (ust - kose[1].y) / olcek, c = (kose[3].x - sol) / olcek, d = (ust - kose[3].y) / olcek; if (c - a > alan.x * .985f && d - b > alan.y * .97f) return false; x0 = Mathf.Min(x0, a); y0 = Mathf.Min(y0, b); x1 = Mathf.Max(x1, c); return true; }
        static void MesajAdim(float dt)
        {
            bolgeT -= dt; if (bolgeT <= 0) BolgeYenile(); bool silindi = false;
            for (int i = mesajlar.Count - 1; i >= 0; i--)
            {
                var q = mesajlar[i]; q.t -= dt; if (q.t <= 0 || q.r == null) { MesajSil(i); silindi = true; continue; } q.gir = Mathf.Min(1, q.gir + dt / .2f); q.vur = Mathf.Max(0, q.vur - dt / .24f); float k = 1 - q.gir, e = 1 - k * k * k, cik = Mathf.Clamp01(q.t / .2f); q.y = q.yeni ? q.hy : Mathf.Lerp(q.y, q.hy, 1 - Mathf.Exp(-dt * 16)); if (Mathf.Abs(q.y - q.hy) < .3f) q.y = q.hy; q.yeni = false;
                float x = bolge == 1 ? -(alan.x - q.en) / 2 : -bX, s = 1 + .05f * Mathf.Sin(q.vur * Mathf.PI), al = Telefon.acik ? 0 : Mathf.Min(e * 1.4f, cik); var yer = new Vector2(Mathf.Round(x + (1 - e) * (bolge == 0 ? q.en + 20 : 40) + (1 - cik) * 24), -Mathf.Round(q.y)); if (q.r.anchoredPosition != yer) q.r.anchoredPosition = yer; if (q.g.alpha != al) q.g.alpha = Mathf.Min(1, al); if (q.r.localScale.x != s) q.r.localScale = new Vector3(s, s, 1);
            }
            if (silindi) Diz();
        }

        static Sprite Dilim() { if (dilim != null) return dilim; const int N = 32; var t = new Texture2D(4, N, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Repeat, filterMode = FilterMode.Point }; var p = new Color32[4 * N]; for (int y = 0; y < N; y++) for (int x = 0; x < 4; x++) p[y * 4 + x] = y < 2 ? H(0x06121b) : y < 4 ? H(0x1c3d52) : H(0x0e2737); t.SetPixels32(p); t.Apply(); return dilim = Sprite.Create(t, new Rect(0, 0, 4, N), new Vector2(.5f, .5f), 100, 0, SpriteMeshType.FullRect); }
        /// Dükkân kepengi gibi yukarıdan iner, yazıyı gösterir, sonra kalkar; ekran tam kapalıyken arada() çalışır.
        public static IEnumerator Perde(string b, string alt, float sn = 1.6f, Action arada = null)
        {
            G.mesgul++; var p = Panel(perdeKok, BEYAZ, 0, "Perde"); p.raycastTarget = true; p.sprite = Dilim(); p.type = Image.Type.Tiled; var r = p.rectTransform; Doldur(r); var ray = Panel(r, SARI, 0, "Ray").rectTransform; ray.anchorMin = Vector2.zero; ray.anchorMax = new Vector2(1, 0); ray.pivot = new Vector2(.5f, 1); ray.sizeDelta = new Vector2(0, 7); ray.anchoredPosition = Vector2.zero;
            var k = Kutu(r, "Yazi"); k.anchorMin = new Vector2(.08f, .5f); k.anchorMax = new Vector2(.92f, .5f); k.sizeDelta = Vector2.zero; Dikey(k, 12, 0, 0, TextAnchor.MiddleCenter); Sigdir(k, false, true); Golge(Metin(k, b, dikey ? 26 : 32, KREM, baslik, TextAnchor.MiddleCenter), 3); if (!string.IsNullOrEmpty(alt)) Metin(k, alt, 18, KREM, null, TextAnchor.MiddleCenter);
            float h = boyut.y + 10; r.anchoredPosition = new Vector2(0, h); for (float t = 0; t < .4f; t += Time.deltaTime) { float q = 1 - t / .4f; r.anchoredPosition = new Vector2(0, Mathf.Round(h * q * q)); yield return null; } r.anchoredPosition = Vector2.zero; try { arada?.Invoke(); } catch (Exception e) { Debug.LogException(e); }
            yield return new WaitForSeconds(G.test ? .1f : sn); for (float t = 0; t < .4f; t += Time.deltaTime) { float q = t / .4f; r.anchoredPosition = new Vector2(0, Mathf.Round(h * q * q)); yield return null; } UnityEngine.Object.Destroy(p.gameObject); G.mesgul--;
        }
        /// Dünya noktasını hudKok içindeki birim konuma çevirir; kameranın arkasındaysa false.
        public static bool Ekrana(Vector3 dunya, out Vector2 yer) { var s = Oyun.kam.WorldToScreenPoint(dunya); yer = new Vector2(s.x, s.y) / olcek; return s.z > 0; }
    }
}
