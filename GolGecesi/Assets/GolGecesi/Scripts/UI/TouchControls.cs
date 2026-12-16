using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace GolGecesi
{
    /// Solda büyük sanal joystick (görünür durur; sol yarıda nereye dokunulursa oraya gelir).
    public class TouchJoystick : MonoBehaviour, IPointerDownHandler, IDragHandler, IPointerUpHandler
    {
        public RectTransform baseRt, knob;
        RectTransform area;
        Image knobImg;
        Vector2 home;
        const float Radius = 140f;

        public static TouchJoystick Build(Transform parent)
        {
            var area = UIKit.Rect(parent, "JoystickAlani", new Vector2(0, 0), new Vector2(0.48f, 0.8f), Vector2.zero, Vector2.zero);
            var img = area.gameObject.AddComponent<Image>();
            img.color = new Color(0, 0, 0, 0); // görünmez ama dokunmayı alır
            var j = area.gameObject.AddComponent<TouchJoystick>();
            j.area = area;
            j.baseRt = UIKit.Box(area, "Taban", new Vector2(0, 0), new Vector2(250, 240), new Vector2(320, 320));
            j.baseRt.pivot = new Vector2(0.5f, 0.5f);
            var bi = j.baseRt.gameObject.AddComponent<Image>();
            bi.sprite = UIKit.Circle; bi.color = new Color(0, 0, 0, 0.22f); bi.raycastTarget = false;
            var ring = UIKit.Box(j.baseRt, "Halka", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(320, 320));
            ring.pivot = new Vector2(0.5f, 0.5f);
            var ri = ring.gameObject.AddComponent<Image>();
            ri.sprite = UIKit.RingSprite; ri.color = new Color(1, 1, 1, 0.35f); ri.raycastTarget = false;
            j.knob = UIKit.Box(j.baseRt, "Topuz", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(150, 150));
            j.knob.pivot = new Vector2(0.5f, 0.5f);
            j.knobImg = j.knob.gameObject.AddComponent<Image>();
            j.knobImg.sprite = UIKit.Circle; j.knobImg.color = new Color(1, 1, 1, 0.5f); j.knobImg.raycastTarget = false;
            j.home = j.baseRt.anchoredPosition;
            return j;
        }

        public void OnPointerDown(PointerEventData e)
        {
            RectTransformUtility.ScreenPointToLocalPointInRectangle(area, e.position, e.pressEventCamera, out var lp);
            Vector2 p = lp - area.rect.min;
            // kenara çok yakın dokunuşta taban ekrandan taşmasın
            p.x = Mathf.Max(p.x, 170f); p.y = Mathf.Max(p.y, 170f);
            baseRt.anchoredPosition = p;
            knobImg.color = new Color(1, 1, 1, 0.75f);
            OnDrag(e);
            InputHub.AnyTouchUsed = true;
        }

        public void OnDrag(PointerEventData e)
        {
            RectTransformUtility.ScreenPointToLocalPointInRectangle(baseRt, e.position, e.pressEventCamera, out var lp);
            Vector2 v = Vector2.ClampMagnitude(lp, Radius);
            knob.anchoredPosition = v;
            Vector2 m = v / Radius;
            float mag = m.magnitude;
            // küçük ölü bölge, sonra hızlı tepki (yarım itiş = koşu hızının çoğu)
            InputHub.TouchMove = mag < 0.1f ? Vector2.zero : m / mag * Mathf.Clamp01((mag - 0.1f) / 0.6f);
        }

        public void OnPointerUp(PointerEventData e)
        {
            knob.anchoredPosition = Vector2.zero;
            baseRt.anchoredPosition = home;
            knobImg.color = new Color(1, 1, 1, 0.5f);
            InputHub.TouchMove = Vector2.zero;
        }
    }

    /// Büyük yuvarlak dokunmatik düğme (basılı tutulabilir). Parmağın kaydığı küçük sapmalarda bırakmaz.
    public class TouchHoldButton : MonoBehaviour, IPointerDownHandler, IPointerUpHandler
    {
        public InputHub.B button;
        public Text label;
        Image img, ringImg;
        Color baseColor;
        RectTransform rt;
        int pointers;

        public static TouchHoldButton Build(Transform parent, InputHub.B b, string text, Vector2 pos, float size, Color c)
        {
            var rt = UIKit.Box(parent, "Dugme" + b, new Vector2(1, 0), pos, new Vector2(size, size));
            rt.pivot = new Vector2(0.5f, 0.5f);
            var img = rt.gameObject.AddComponent<Image>();
            img.sprite = UIKit.Circle; img.color = c;
            var ring = UIKit.Box(rt, "Halka", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(size, size));
            ring.pivot = new Vector2(0.5f, 0.5f);
            var ri = ring.gameObject.AddComponent<Image>();
            ri.sprite = UIKit.RingSprite; ri.color = new Color(1, 1, 1, 0.55f); ri.raycastTarget = false;
            var hb = rt.gameObject.AddComponent<TouchHoldButton>();
            hb.button = b; hb.img = img; hb.ringImg = ri; hb.baseColor = c; hb.rt = rt;
            hb.label = UIKit.Label(rt, text, Mathf.RoundToInt(size * 0.17f), Color.white, TextAnchor.MiddleCenter, FontStyle.Bold);
            var sh = hb.label.gameObject.AddComponent<Shadow>();
            sh.effectColor = new Color(0, 0, 0, 0.6f); sh.effectDistance = new Vector2(2, -2);
            return hb;
        }

        public void OnPointerDown(PointerEventData e)
        {
            pointers++;
            InputHub.TouchHeld[(int)button] = true;
            InputHub.AnyTouchUsed = true;
            var c = baseColor; c.a = Mathf.Min(1f, c.a + 0.3f);
            img.color = c;
            ringImg.color = Color.white;
            rt.localScale = Vector3.one * 0.94f;
        }
        public void OnPointerUp(PointerEventData e) { pointers = Mathf.Max(0, pointers - 1); if (pointers == 0) Release(); }

        void Release()
        {
            pointers = 0;
            InputHub.TouchHeld[(int)button] = false;
            if (img != null) { img.color = baseColor; ringImg.color = new Color(1, 1, 1, 0.55f); rt.localScale = Vector3.one; }
        }

        void OnDisable() { Release(); }
    }

    /// eFootball "Klasik" düzenine yakın sağ el kümesi:
    ///  hücumda  ŞUT (en büyük) · PAS · ARA PAS · ORTA · DEPAR
    ///  savunmada KAYARAK · BASKI (basılı tut) · İKİLİ BASKI (basılı tut) · DEĞİŞTİR · DEPAR
    public class TouchControls : MonoBehaviour
    {
        TouchHoldButton shoot, pass, through, lofted, sprint;
        bool lastAttack = true;

        public static TouchControls Build(Transform canvas)
        {
            var root = UIKit.Rect(canvas, "Dokunmatik", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var tc = root.gameObject.AddComponent<TouchControls>();
            TouchJoystick.Build(root);
            var cShoot = new Color(0.86f, 0.22f, 0.2f, 0.5f);
            var cPass = new Color(0.16f, 0.46f, 0.92f, 0.5f);
            var cThr = new Color(0.12f, 0.66f, 0.42f, 0.5f);
            var cLob = new Color(0.55f, 0.3f, 0.85f, 0.5f);
            var cDash = new Color(0.95f, 0.65f, 0.12f, 0.45f);
            // konumlar sağ alt köşeye göre (1920x1080 referans)
            tc.shoot = TouchHoldButton.Build(root, InputHub.B.Shoot, "ŞUT", new Vector2(-195, 205), 250, cShoot);
            tc.pass = TouchHoldButton.Build(root, InputHub.B.Pass, "PAS", new Vector2(-445, 150), 220, cPass);
            tc.through = TouchHoldButton.Build(root, InputHub.B.Through, "ARA PAS", new Vector2(-425, 390), 195, cThr);
            tc.lofted = TouchHoldButton.Build(root, InputHub.B.Lofted, "ORTA", new Vector2(-185, 465), 195, cLob);
            tc.sprint = TouchHoldButton.Build(root, InputHub.B.Sprint, "DEPAR", new Vector2(-670, 125), 180, cDash);
            return tc;
        }

        void Update()
        {
            var m = Match.Current;
            if (m == null) return;
            var t = m.LocalTeam;
            bool attacking = m.ball.owner != null && m.ball.owner.team == t;
            if (attacking == lastAttack) return;
            lastAttack = attacking;
            shoot.label.text = attacking ? "ŞUT" : "KAYARAK";
            pass.label.text = attacking ? "PAS" : "BASKI";
            through.label.text = attacking ? "ARA PAS" : "İKİLİ\nBASKI";
            lofted.label.text = attacking ? "ORTA" : "DEĞİŞTİR";
        }
    }
}
