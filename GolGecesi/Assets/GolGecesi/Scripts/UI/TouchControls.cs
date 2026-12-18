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
        Image knobImg, baseImg, ringImg;
        Vector2 home;
        static readonly Color JoyRing = new Color(0.35f, 0.95f, 0.5f, 1f);
        /// Dokunulmazken görünmez, parmak sol yarıda nereye değerse orada belirir.
        void SetActiveLook(bool on)
        {
            // sabit joystick yok: dokunulmazken görünmez
            ringImg.color = JoyRing * new Color(1, 1, 1, on ? 0.95f : 0f);
            baseImg.color = new Color(0, 0, 0, on ? 0.22f : 0f);
            knobImg.color = new Color(1, 1, 1, on ? 0.75f : 0f);
        }
        const float Radius = 140f;
        // hareket algılama (eFootball sol taraf): çift dokunma, hızlı kaydırma, basılı tutup kaydırma, yay
        Vector2 downPos, lastPos; float downT, lastUpT = -9f; bool lastWasTap, holdArmed, holdFired, arcFired;
        float maxEarly, arcAcc, moveT = -1f;
        float Scale { get { var cv = GetComponentInParent<Canvas>(); return cv != null && cv.scaleFactor > 0 ? cv.scaleFactor : 1f; } }

        public static TouchJoystick Build(Transform parent)
        {
            var area = UIKit.Rect(parent, "JoystickAlani", new Vector2(0, 0), new Vector2(0.5f, 0.8f), Vector2.zero, Vector2.zero);
            var img = area.gameObject.AddComponent<Image>();
            img.color = new Color(0, 0, 0, 0); // görünmez ama dokunmayı alır
            var j = area.gameObject.AddComponent<TouchJoystick>();
            j.area = area;
            j.baseRt = UIKit.Box(area, "Taban", new Vector2(0, 0), new Vector2(250, 240), new Vector2(320, 320));
            j.baseRt.pivot = new Vector2(0.5f, 0.5f);
            var bi = j.baseRt.gameObject.AddComponent<Image>();
            bi.sprite = UIKit.Circle; bi.color = new Color(0, 0, 0, 0.18f); bi.raycastTarget = false;
            j.baseImg = bi;
            var ring = UIKit.Box(j.baseRt, "Halka", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(320, 320));
            ring.pivot = new Vector2(0.5f, 0.5f);
            var ri = ring.gameObject.AddComponent<Image>();
            ri.sprite = UIKit.RingSprite; ri.color = JoyRing * new Color(1, 1, 1, 0.45f); ri.raycastTarget = false;
            j.ringImg = ri;
            j.knob = UIKit.Box(j.baseRt, "Topuz", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(150, 150));
            j.knob.pivot = new Vector2(0.5f, 0.5f);
            j.knobImg = j.knob.gameObject.AddComponent<Image>();
            j.knobImg.sprite = UIKit.Circle; j.knobImg.color = new Color(1, 1, 1, 0.5f); j.knobImg.raycastTarget = false;
            j.home = j.baseRt.anchoredPosition;
            j.SetActiveLook(false);
            return j;
        }

        public void OnPointerDown(PointerEventData e)
        {
            RectTransformUtility.ScreenPointToLocalPointInRectangle(area, e.position, e.pressEventCamera, out var lp);
            Vector2 p = lp - area.rect.min;
            // kenara çok yakın dokunuşta taban ekrandan taşmasın
            p.x = Mathf.Max(p.x, 170f); p.y = Mathf.Max(p.y, 170f);
            baseRt.anchoredPosition = p;
            SetActiveLook(true);
            float now = Time.unscaledTime;
            if (lastWasTap && now - lastUpT < 0.32f) { InputHub.Push(Gest.LeftDouble); lastWasTap = false; }
            downPos = lastPos = e.position / Scale; downT = now;
            holdArmed = holdFired = arcFired = false; maxEarly = 0; arcAcc = 0; moveT = -1f;
            OnDrag(e);
            InputHub.AnyTouchUsed = true;
        }

        void Track(Vector2 p)
        {
            float now = Time.unscaledTime, t = now - downT;
            Vector2 d = p - downPos;
            if (t < 0.25f) maxEarly = Mathf.Max(maxEarly, d.magnitude);
            else if (!holdArmed && maxEarly < 30f) holdArmed = true;
            // basılı tutup kaydır (çekip kaydır)
            if (holdArmed && !holdFired)
            {
                if (moveT < 0 && d.magnitude > 30f) moveT = now;
                if (moveT >= 0 && d.magnitude > 90f)
                {
                    holdFired = true;
                    if (now - moveT < 0.3f) InputHub.Push(Gest.LeftHoldSwipe, d.normalized);
                }
            }
            // yay: merkez etrafında dönülen açı
            Vector2 a = lastPos - downPos, b = p - downPos;
            if (!arcFired && a.magnitude > 45f && b.magnitude > 45f && t < 0.8f)
            {
                arcAcc += Vector2.SignedAngle(a, b);
                if (Mathf.Abs(arcAcc) > 220f) { arcFired = true; InputHub.Push(Gest.LeftArc, new Vector2(arcAcc < 0 ? 1 : -1, 0)); }
            }
            lastPos = p;
        }

        public void OnDrag(PointerEventData e)
        {
            Track(e.position / Scale);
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
            float now = Time.unscaledTime;
            Vector2 d = e.position / Scale - downPos;
            float t = now - downT;
            lastWasTap = t < 0.25f && d.magnitude < 30f;
            lastUpT = now;
            if (!holdArmed && !arcFired && t < 0.3f && d.magnitude > 90f) InputHub.Push(Gest.LeftSwipe, d.normalized);
            knob.anchoredPosition = Vector2.zero;
            baseRt.anchoredPosition = home;
            SetActiveLook(false);
            InputHub.TouchMove = Vector2.zero;
        }
    }

    /// Büyük yuvarlak dokunmatik düğme (basılı tutulabilir). Parmağın kaydığı küçük sapmalarda bırakmaz.
    public class TouchHoldButton : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IDragHandler
    {
        Vector2 downPos, curPos; float lastDownT = -9f; int taps;
        public InputHub.B button;
        public Text label;
        Image img, ringImg;
        Color baseColor;
        RectTransform rt;
        int pointers;

        Image glowImg;
        readonly System.Collections.Generic.List<Image> arrows = new System.Collections.Generic.List<Image>();
        public static readonly Color Fill = new Color(0.1f, 0.62f, 0.32f, 0.32f);
        static readonly Color Glow = new Color(0.25f, 0.62f, 1f, 1f);

        /// Yarı saydam yeşil yuvarlak tuş, beyaz yazı; kaydırılabilen tuşların kenarında küçük yön okları.
        public static TouchHoldButton Build(Transform parent, InputHub.B b, string text, Vector2 pos, float size, Color c, bool flickArrows = true)
        {
            var rt = UIKit.Box(parent, "Dugme" + b, new Vector2(1, 0), pos, new Vector2(size, size));
            rt.pivot = new Vector2(0.5f, 0.5f);
            // basılınca yanan mavi halka (tuşun biraz dışında)
            var glow = UIKit.Box(rt, "Isik", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(size + 26, size + 26));
            glow.pivot = new Vector2(0.5f, 0.5f);
            var gi = glow.gameObject.AddComponent<Image>();
            gi.sprite = UIKit.RingSprite; gi.color = new Color(Glow.r, Glow.g, Glow.b, 0f); gi.raycastTarget = false;
            var img = rt.gameObject.AddComponent<Image>();
            img.sprite = UIKit.Circle; img.color = c;
            var ring = UIKit.Box(rt, "Halka", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(size, size));
            ring.pivot = new Vector2(0.5f, 0.5f);
            var ri = ring.gameObject.AddComponent<Image>();
            ri.sprite = UIKit.RingSprite; ri.color = new Color(1, 1, 1, 0.5f); ri.raycastTarget = false;
            // iç halka (eFootball tuşları iki halkalı)
            var ring2 = UIKit.Box(rt, "IcHalka", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(size * 0.8f, size * 0.8f));
            ring2.pivot = new Vector2(0.5f, 0.5f);
            var ri2 = ring2.gameObject.AddComponent<Image>();
            ri2.sprite = UIKit.RingSprite; ri2.color = new Color(1, 1, 1, 0.22f); ri2.raycastTarget = false;
            var hb = rt.gameObject.AddComponent<TouchHoldButton>();
            hb.button = b; hb.img = img; hb.ringImg = ri; hb.baseColor = c; hb.rt = rt; hb.glowImg = gi;
            if (flickArrows)
                for (int i = 0; i < 4; i++)
                {
                    float ang = i * 90f;   // yukarı, sol, aşağı, sağ
                    Vector2 dir = Quaternion.Euler(0, 0, ang) * Vector2.up;
                    var ar = UIKit.Box(rt, "Ok" + i, new Vector2(0.5f, 0.5f), dir * (size * 0.5f + 15f), new Vector2(24, 18));
                    ar.pivot = new Vector2(0.5f, 0.5f);
                    ar.localRotation = Quaternion.Euler(0, 0, ang);
                    var ai = ar.gameObject.AddComponent<Image>();
                    ai.sprite = UIKit.Triangle; ai.color = new Color(1, 1, 1, 0.6f); ai.raycastTarget = false;
                    hb.arrows.Add(ai);
                }
            hb.label = UIKit.Label(rt, text, Mathf.RoundToInt(size * 0.17f), Color.white, TextAnchor.MiddleCenter, FontStyle.Bold);
            var sh = hb.label.gameObject.AddComponent<Shadow>();
            sh.effectColor = new Color(0, 0, 0, 0.55f); sh.effectDistance = new Vector2(2, -2);
            return hb;
        }

        float Scale { get { var cv = GetComponentInParent<Canvas>(); return cv != null && cv.scaleFactor > 0 ? cv.scaleFactor : 1f; } }

        public void OnDrag(PointerEventData e) { curPos = e.position / Scale; }

        public void OnPointerDown(PointerEventData e)
        {
            if (pointers == 0)
            {
                downPos = curPos = e.position / Scale;
                float now = Time.unscaledTime;
                taps = now - lastDownT < 0.32f ? taps + 1 : 1;
                lastDownT = now;
                int gb = Gest.ButtonOf(button);
                if (gb >= 0 && taps == 2) InputHub.Push(Gest.DoubleBase + gb);
                if (gb >= 0 && taps == 3) InputHub.Push(Gest.TripleBase + gb);
            }
            pointers++;
            InputHub.TouchHeld[(int)button] = true;
            InputHub.AnyTouchUsed = true;
            var c = baseColor; c.a = Mathf.Min(1f, c.a + 0.2f);
            img.color = c;
            ringImg.color = new Color(0.55f, 0.8f, 1f, 0.95f);
            glowImg.color = Glow;
            rt.localScale = Vector3.one * 0.95f;
        }
        public void OnPointerUp(PointerEventData e)
        {
            pointers = Mathf.Max(0, pointers - 1);
            if (pointers > 0) return;
            // kaydırarak bırakma: yön koduyla birlikte (aynı karede tuş bırakılır)
            Vector2 d = e.position / Scale - downPos;
            int gb = Gest.ButtonOf(button);
            if (gb >= 0 && d.magnitude > 55f)
            {
                int dir = Mathf.Abs(d.y) >= Mathf.Abs(d.x) ? (d.y > 0 ? Gest.Up : Gest.Down) : (d.x < 0 ? Gest.Left : Gest.Right);
                InputHub.Push(Gest.Flick(gb, dir), d.normalized);
            }
            Release();
        }

        void Release()
        {
            pointers = 0;
            InputHub.TouchHeld[(int)button] = false;
            if (img != null) { img.color = baseColor; ringImg.color = new Color(1, 1, 1, 0.5f); glowImg.color = new Color(Glow.r, Glow.g, Glow.b, 0f); rt.localScale = Vector3.one; }
        }

        void OnDisable() { Release(); }

        bool lit;
        /// Mavi halka: tuş dokunmatikle, klavyeyle ya da kumandayla basılıyken yanar.
        void Update()
        {
            bool on = pointers > 0 || InputHub.Held(button);
            if (on == lit) return;
            lit = on;
            glowImg.color = new Color(Glow.r, Glow.g, Glow.b, on ? 1f : 0f);
        }
    }

    /// Penaltıda sağ yarıyı kaydırma alanı (vuran: yön+yükseklik, kaleci: atlama yönü).
    public class TouchSwipePad : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IDragHandler
    {
        Vector2 downPos;
        float Scale { get { var cv = GetComponentInParent<Canvas>(); return cv != null && cv.scaleFactor > 0 ? cv.scaleFactor : 1f; } }
        public void OnPointerDown(PointerEventData e) { downPos = e.position / Scale; InputHub.AnyTouchUsed = true; }
        public void OnDrag(PointerEventData e) { }
        public void OnPointerUp(PointerEventData e)
        {
            Vector2 d = e.position / Scale - downPos;
            if (d.magnitude > 50f) InputHub.Push(Gest.RightSwipe, d.normalized);
        }
    }

    /// eFootball mobil düzenine yakın sağ el kümesi (dört büyük tuş):
    ///  hücumda  Şut · Pas · Ara Pası · Depar   (tuşları kaydırarak bırakmak vuruş biçimini seçer; kenardaki oklar)
    ///  savunmada TOPA KAY · BASKI · DEĞİŞTİR · DEPAR
    public class TouchControls : MonoBehaviour
    {
        TouchHoldButton shoot, pass, through, sprint;
        GameObject swipePad;
        Text hint;
        bool lastAttack = true;
        int lastMode = -1;

        public static TouchControls Build(Transform canvas)
        {
            var root = UIKit.Rect(canvas, "Dokunmatik", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var tc = root.gameObject.AddComponent<TouchControls>();
            TouchJoystick.Build(root);
            var sp = UIKit.Rect(root, "PenaltiAlani", new Vector2(0.5f, 0f), new Vector2(1f, 0.85f), Vector2.zero, Vector2.zero);
            var spi = sp.gameObject.AddComponent<Image>(); spi.color = new Color(1, 1, 1, 0f); // görünmez ama dokunmayı alır
            sp.gameObject.AddComponent<TouchSwipePad>();
            tc.hint = UIKit.Label(sp, "", 34, new Color(1, 1, 1, 0.9f), TextAnchor.MiddleCenter, FontStyle.Bold);
            tc.hint.gameObject.AddComponent<Shadow>().effectDistance = new Vector2(2, -2);
            tc.swipePad = sp.gameObject; sp.gameObject.SetActive(false);
            // eFootball mobil düzeni (kullanıcının fotoğraf ölçüleri, 20:9 ekran): sağ altta 2x2 kare.
            // Sağ alt DEPAR (en büyük, çap ekran yüksekliğinin %24'ü), solunda PAS, Depar'ın üstünde ŞUT, Pas'ın üstünde ARA PASI (%19).
            // Konum sağ alt köşeden ekran yüksekliği birimiyle (1080) verilir; böylece her en-boy oranında aynı durur.
            var g = TouchHoldButton.Fill;
            const float Hh = 1080f, A = 20f / 9f;
            Vector2 P(float x, float yTop) => new Vector2(-(1f - x) * A * Hh, (1f - yTop) * Hh);
            tc.sprint = TouchHoldButton.Build(root, InputHub.B.Sprint, "Depar", P(0.84f, 0.85f), 0.24f * Hh, g, false);
            tc.pass = TouchHoldButton.Build(root, InputHub.B.Pass, "Pas", P(0.72f, 0.86f), 0.19f * Hh, g);
            tc.shoot = TouchHoldButton.Build(root, InputHub.B.Shoot, "Şut", P(0.85f, 0.59f), 0.19f * Hh, g);
            tc.through = TouchHoldButton.Build(root, InputHub.B.Through, "Ara Pası", P(0.75f, 0.64f), 0.19f * Hh, g);
            return tc;
        }

        CanvasGroup cg; bool cgHidden;

        void Update()
        {
            var m = Match.Current;
            if (m == null) return;
            if (cg == null) cg = gameObject.GetComponent<CanvasGroup>() ?? gameObject.AddComponent<CanvasGroup>();
            bool hide = m.replaying || m.state == MatchState.FullTime;
            if (hide != cgHidden) { cgHidden = hide; cg.alpha = hide ? 0f : 1f; cg.blocksRaycasts = !hide; }
            var t = m.LocalTeam;
            bool pen = m.state == MatchState.Restart && m.restartType == RestartType.Penalty;
            int mode = pen ? (m.restartTeam == t ? 2 : 3) : 0;
            if (mode != lastMode)
            {
                lastMode = mode;
                swipePad.SetActive(pen);
                hint.text = mode == 2 ? "PENALTI: sağ tarafı kaydır\nyön seç · yukarı = yüksek" : "KALECİ: atlayacağın yöne kaydır";
                shoot.gameObject.SetActive(!pen); pass.gameObject.SetActive(!pen); through.gameObject.SetActive(!pen);
            }
            // top sahipsizken son dokunan bizsek (çalım, pas yolda) hücum tuşları kalır
            bool attacking = m.ball.owner != null ? m.ball.owner.team == t : m.ball.lastTouch != null && m.ball.lastTouch.team == t;
            if (attacking == lastAttack) return;
            lastAttack = attacking;
            shoot.label.text = attacking ? "Şut" : "Topa\nKay";
            pass.label.text = attacking ? "Pas" : "Baskı";
            through.label.text = attacking ? "Ara Pası" : "Değiştir";
        }
    }
}
