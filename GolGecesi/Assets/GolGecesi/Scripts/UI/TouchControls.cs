using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace GolGecesi
{
    /// Solda sanal joystick (dokunulan yerde belirir), sağda Şut / Pas / Ara Pası / Depar.
    public class TouchJoystick : MonoBehaviour, IPointerDownHandler, IDragHandler, IPointerUpHandler
    {
        public RectTransform baseRt, knob;
        RectTransform area;
        Vector2 home;
        const float Radius = 110f;

        public static TouchJoystick Build(Transform parent)
        {
            var area = UIKit.Rect(parent, "JoystickAlani", new Vector2(0, 0), new Vector2(0.45f, 0.75f), Vector2.zero, Vector2.zero);
            var img = area.gameObject.AddComponent<Image>();
            img.color = new Color(0, 0, 0, 0); // görünmez ama dokunmayı alır
            var j = area.gameObject.AddComponent<TouchJoystick>();
            j.area = area;
            j.baseRt = UIKit.Box(area, "Taban", new Vector2(0, 0), new Vector2(170, 170), new Vector2(240, 240));
            j.baseRt.pivot = new Vector2(0.5f, 0.5f);
            var bi = j.baseRt.gameObject.AddComponent<Image>();
            bi.sprite = UIKit.Circle; bi.color = new Color(1, 1, 1, 0.12f); bi.raycastTarget = false;
            j.knob = UIKit.Box(j.baseRt, "Topuz", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(110, 110));
            j.knob.pivot = new Vector2(0.5f, 0.5f);
            var ki = j.knob.gameObject.AddComponent<Image>();
            ki.sprite = UIKit.Circle; ki.color = new Color(1, 1, 1, 0.45f); ki.raycastTarget = false;
            j.home = j.baseRt.anchoredPosition;
            return j;
        }

        public void OnPointerDown(PointerEventData e)
        {
            RectTransformUtility.ScreenPointToLocalPointInRectangle(area, e.position, e.pressEventCamera, out var lp);
            baseRt.anchoredPosition = lp - area.rect.min;
            OnDrag(e);
            InputHub.AnyTouchUsed = true;
        }

        public void OnDrag(PointerEventData e)
        {
            RectTransformUtility.ScreenPointToLocalPointInRectangle(baseRt, e.position, e.pressEventCamera, out var lp);
            Vector2 v = Vector2.ClampMagnitude(lp, Radius);
            knob.anchoredPosition = v;
            Vector2 m = v / Radius;
            InputHub.TouchMove = m.magnitude < 0.12f ? Vector2.zero : m;
        }

        public void OnPointerUp(PointerEventData e)
        {
            knob.anchoredPosition = Vector2.zero;
            baseRt.anchoredPosition = home;
            InputHub.TouchMove = Vector2.zero;
        }
    }

    public class TouchHoldButton : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IPointerExitHandler
    {
        public InputHub.B button;
        public Text label;
        Image img;
        Color baseColor;

        public static TouchHoldButton Build(Transform parent, InputHub.B b, string text, Vector2 pos, float size, Color c)
        {
            var rt = UIKit.Box(parent, "Dugme" + b, new Vector2(1, 0), pos, new Vector2(size, size));
            rt.pivot = new Vector2(0.5f, 0.5f);
            var img = rt.gameObject.AddComponent<Image>();
            img.sprite = UIKit.Circle; img.color = c;
            var hb = rt.gameObject.AddComponent<TouchHoldButton>();
            hb.button = b; hb.img = img; hb.baseColor = c;
            hb.label = UIKit.Label(rt, text, (int)(size * 0.2f), Color.white, TextAnchor.MiddleCenter, FontStyle.Bold);
            return hb;
        }

        public void OnPointerDown(PointerEventData e)
        {
            InputHub.TouchHeld[(int)button] = true;
            InputHub.AnyTouchUsed = true;
            img.color = baseColor * 1.35f;
        }
        public void OnPointerUp(PointerEventData e) { Release(); }
        public void OnPointerExit(PointerEventData e) { if (!e.dragging) return; }

        void Release()
        {
            InputHub.TouchHeld[(int)button] = false;
            img.color = baseColor;
        }

        void OnDisable() { Release(); }
    }

    public class TouchControls : MonoBehaviour
    {
        TouchHoldButton shoot, pass, through, sprint;

        public static TouchControls Build(Transform canvas)
        {
            var root = UIKit.Rect(canvas, "Dokunmatik", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var tc = root.gameObject.AddComponent<TouchControls>();
            TouchJoystick.Build(root);
            var c1 = new Color(0.85f, 0.25f, 0.2f, 0.55f);
            var c2 = new Color(0.2f, 0.5f, 0.9f, 0.55f);
            var c3 = new Color(0.2f, 0.7f, 0.45f, 0.55f);
            var c4 = new Color(0.9f, 0.7f, 0.2f, 0.5f);
            tc.shoot = TouchHoldButton.Build(root, InputHub.B.Shoot, "ŞUT", new Vector2(-170, 190), 190, c1);
            tc.pass = TouchHoldButton.Build(root, InputHub.B.Pass, "PAS", new Vector2(-360, 120), 150, c2);
            tc.through = TouchHoldButton.Build(root, InputHub.B.Through, "ARA PAS", new Vector2(-330, 300), 140, c3);
            tc.sprint = TouchHoldButton.Build(root, InputHub.B.Sprint, "DEPAR", new Vector2(-150, 390), 130, c4);
            return tc;
        }

        void Update()
        {
            var m = Match.Current;
            if (m == null) return;
            var t = m.teams[0];
            bool attacking = m.ball.owner != null && m.ball.owner.team == t;
            shoot.label.text = attacking ? "ŞUT" : "KAYARAK";
            pass.label.text = attacking ? "PAS" : "DEĞİŞTİR";
            through.label.text = attacking ? "ARA PAS" : "MÜDAHALE";
        }
    }
}
