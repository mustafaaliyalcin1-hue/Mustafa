using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem.UI;
#endif

namespace GolGecesi
{
    /// uGUI öğelerini kodla kurmak için küçük yardımcılar.
    public static class UIKit
    {
        public static readonly Color Ink = new Color(0.94f, 0.95f, 0.97f);
        public static readonly Color Dim = new Color(0.62f, 0.66f, 0.74f);
        public static readonly Color PanelC = new Color(0.06f, 0.08f, 0.12f, 0.88f);
        public static readonly Color Btn = new Color(0.14f, 0.17f, 0.23f, 0.95f);
        public static readonly Color Accent = new Color(0.98f, 0.78f, 0.2f);

        static Sprite rounded, circle;

        public static Sprite Rounded
        {
            get
            {
                if (rounded == null) rounded = MakeRounded(64, 18);
                return rounded;
            }
        }

        public static Sprite Circle
        {
            get
            {
                if (circle == null)
                {
                    const int n = 256;
                    var t = new Texture2D(n, n, TextureFormat.RGBA32, false);
                    var px = new Color32[n * n];
                    float c = (n - 1) * 0.5f;
                    for (int y = 0; y < n; y++)
                        for (int x = 0; x < n; x++)
                        {
                            float d = Mathf.Sqrt((x - c) * (x - c) + (y - c) * (y - c));
                            px[y * n + x] = new Color(1, 1, 1, Mathf.Clamp01(c - d));
                        }
                    t.SetPixels32(px); t.Apply();
                    circle = Sprite.Create(t, new Rect(0, 0, n, n), new Vector2(0.5f, 0.5f), 100);
                }
                return circle;
            }
        }

        static Sprite tri;
        /// Yukarı bakan yumuşak kenarlı üçgen (tuş kenarındaki yön okları).
        public static Sprite Triangle
        {
            get
            {
                if (tri == null)
                {
                    const int n = 64;
                    var t = new Texture2D(n, n, TextureFormat.RGBA32, false);
                    var px = new Color32[n * n];
                    for (int y = 0; y < n; y++)
                        for (int x = 0; x < n; x++)
                        {
                            float fy = (y + 0.5f) / n, fx = Mathf.Abs((x + 0.5f) / n - 0.5f);
                            float half = 0.5f * (1f - fy);            // tabanda geniş, tepede sivri
                            float a = Mathf.Clamp01((half - fx) * n * 0.7f) * Mathf.Clamp01(fy * n * 0.7f);
                            px[y * n + x] = new Color(1, 1, 1, a);
                        }
                    t.SetPixels32(px); t.Apply();
                    tri = Sprite.Create(t, new Rect(0, 0, n, n), new Vector2(0.5f, 0.5f), 100);
                }
                return tri;
            }
        }

        static Sprite ring;
        /// Kenarı yumuşak halka (dokunmatik düğme çerçevesi).
        public static Sprite RingSprite
        {
            get
            {
                if (ring == null)
                {
                    const int n = 256;
                    var t = new Texture2D(n, n, TextureFormat.RGBA32, false);
                    var px = new Color32[n * n];
                    float c = (n - 1) * 0.5f, ro = c - 1f, ri = c - 13f;
                    for (int y = 0; y < n; y++)
                        for (int x = 0; x < n; x++)
                        {
                            float d = Mathf.Sqrt((x - c) * (x - c) + (y - c) * (y - c));
                            float a = Mathf.Clamp01(ro - d) * Mathf.Clamp01(d - ri);
                            px[y * n + x] = new Color(1, 1, 1, a);
                        }
                    t.SetPixels32(px); t.Apply();
                    ring = Sprite.Create(t, new Rect(0, 0, n, n), new Vector2(0.5f, 0.5f), 100);
                }
                return ring;
            }
        }

        static Sprite MakeRounded(int size, int radius)
        {
            var t = new Texture2D(size, size, TextureFormat.RGBA32, false);
            t.wrapMode = TextureWrapMode.Clamp;
            var px = new Color32[size * size];
            for (int y = 0; y < size; y++)
                for (int x = 0; x < size; x++)
                {
                    float cx = Mathf.Clamp(x + 0.5f, radius, size - radius);
                    float cy = Mathf.Clamp(y + 0.5f, radius, size - radius);
                    float d = Mathf.Sqrt((x + 0.5f - cx) * (x + 0.5f - cx) + (y + 0.5f - cy) * (y + 0.5f - cy));
                    px[y * size + x] = new Color(1, 1, 1, Mathf.Clamp01(radius - d + 0.5f));
                }
            t.SetPixels32(px); t.Apply();
            return Sprite.Create(t, new Rect(0, 0, size, size), new Vector2(0.5f, 0.5f), 100, 0, SpriteMeshType.FullRect,
                new Vector4(radius, radius, radius, radius));
        }

        public static Canvas Canvas(string name, int order)
        {
            var go = new GameObject(name);
            var c = go.AddComponent<Canvas>();
            c.renderMode = RenderMode.ScreenSpaceOverlay;
            c.sortingOrder = order;
            var s = go.AddComponent<CanvasScaler>();
            s.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            s.referenceResolution = new Vector2(1920, 1080);
            s.matchWidthOrHeight = 0.5f;
            go.AddComponent<ScalerFit>();
            go.AddComponent<GraphicRaycaster>();
            EnsureEventSystem();
            return c;
        }

        public static void EnsureEventSystem()
        {
            if (Object.FindFirstObjectByType<EventSystem>() != null) return;
            var es = new GameObject("EventSystem");
            es.AddComponent<EventSystem>();
#if ENABLE_INPUT_SYSTEM
            es.AddComponent<InputSystemUIInputModule>();
#else
            es.AddComponent<StandaloneInputModule>();
#endif
        }

        public static RectTransform Rect(Transform parent, string name, Vector2 aMin, Vector2 aMax, Vector2 offMin, Vector2 offMax)
        {
            var go = new GameObject(name, typeof(RectTransform));
            var rt = (RectTransform)go.transform;
            rt.SetParent(parent, false);
            rt.anchorMin = aMin; rt.anchorMax = aMax;
            rt.offsetMin = offMin; rt.offsetMax = offMax;
            return rt;
        }

        /// Sabit boyutlu, verilen çapaya göre konumlu kutu.
        public static RectTransform Box(Transform parent, string name, Vector2 anchor, Vector2 pos, Vector2 size)
        {
            var rt = Rect(parent, name, anchor, anchor, Vector2.zero, Vector2.zero);
            rt.pivot = anchor;
            rt.sizeDelta = size;
            rt.anchoredPosition = pos;
            return rt;
        }

        public static Image Panel(RectTransform rt, Color c, bool roundedCorners = true)
        {
            var img = rt.gameObject.AddComponent<Image>();
            img.color = c;
            if (roundedCorners) { img.sprite = Rounded; img.type = Image.Type.Sliced; }
            return img;
        }

        public static Text Label(Transform parent, string text, int size, Color c, TextAnchor anchor = TextAnchor.MiddleCenter, FontStyle style = FontStyle.Normal)
        {
            var rt = Rect(parent, "Yazi", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var t = rt.gameObject.AddComponent<Text>();
            t.font = MaterialLib.Font;
            t.text = text;
            t.fontSize = size;
            t.color = c;
            t.alignment = anchor;
            t.fontStyle = style;
            t.supportRichText = true;
            t.horizontalOverflow = HorizontalWrapMode.Overflow;
            t.verticalOverflow = VerticalWrapMode.Overflow;
            t.raycastTarget = false;
            return t;
        }

        public static Button Button(Transform parent, string name, Vector2 anchor, Vector2 pos, Vector2 size, string label, int fontSize, System.Action onClick, Color? color = null)
        {
            var rt = Box(parent, name, anchor, pos, size);
            var img = Panel(rt, color ?? Btn);
            var b = rt.gameObject.AddComponent<Button>();
            b.targetGraphic = img;
            var cb = b.colors;
            cb.highlightedColor = new Color(1.15f, 1.15f, 1.15f);
            cb.pressedColor = new Color(0.8f, 0.8f, 0.8f);
            cb.selectedColor = new Color(1.1f, 1.1f, 1.1f);
            b.colors = cb;
            Label(rt, label, fontSize, Ink, TextAnchor.MiddleCenter, FontStyle.Bold);
            if (onClick != null) b.onClick.AddListener(() => onClick());
            return b;
        }

        public static void SetLabel(Button b, string text) { b.GetComponentInChildren<Text>().text = text; }
    }
}
