using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace GolGecesi
{
    /// Klavye + oyun kumandası + dokunmatik düğmeleri tek yerde birleştirir.
    public static class InputHub
    {
        public enum B { Pass, Through, Shoot, Sprint, Switch, Pause, Camera, Lofted, Count }

        public static Vector2 Move;
        static readonly bool[] held = new bool[(int)B.Count];
        static readonly bool[] prev = new bool[(int)B.Count];
        static readonly float[] downAt = new float[(int)B.Count];

        // Dokunmatik kontroller bunları yazar
        public static Vector2 TouchMove;
        public static readonly bool[] TouchHeld = new bool[(int)B.Count];
        public static bool AnyTouchUsed;

        static int lastFrame = -1;

        public static bool Held(B b) => held[(int)b];
        public static bool Down(B b) => held[(int)b] && !prev[(int)b];
        public static bool Up(B b) => !held[(int)b] && prev[(int)b];
        public static float HeldTime(B b) => held[(int)b] || prev[(int)b] ? Time.unscaledTime - downAt[(int)b] : 0f;

        public static void Poll()
        {
            if (lastFrame == Time.frameCount) return;
            lastFrame = Time.frameCount;
            for (int i = 0; i < held.Length; i++) prev[i] = held[i];
            Vector2 mv = Vector2.zero;
            bool[] h = new bool[(int)B.Count];

#if ENABLE_INPUT_SYSTEM
            var kb = Keyboard.current;
            if (kb != null)
            {
                if (kb.wKey.isPressed || kb.upArrowKey.isPressed) mv.y += 1;
                if (kb.sKey.isPressed || kb.downArrowKey.isPressed) mv.y -= 1;
                if (kb.dKey.isPressed || kb.rightArrowKey.isPressed) mv.x += 1;
                if (kb.aKey.isPressed || kb.leftArrowKey.isPressed) mv.x -= 1;
                h[(int)B.Pass] |= kb.jKey.isPressed || kb.eKey.isPressed;
                h[(int)B.Through] |= kb.kKey.isPressed || kb.rKey.isPressed;
                h[(int)B.Shoot] |= kb.lKey.isPressed || kb.spaceKey.isPressed;
                h[(int)B.Sprint] |= kb.leftShiftKey.isPressed || kb.rightShiftKey.isPressed;
                h[(int)B.Switch] |= kb.qKey.isPressed;
                h[(int)B.Lofted] |= kb.iKey.isPressed || kb.fKey.isPressed;
                h[(int)B.Pause] |= kb.escapeKey.isPressed || kb.pKey.isPressed;
                h[(int)B.Camera] |= kb.cKey.isPressed;
            }
            var gp = Gamepad.current;
            if (gp != null)
            {
                Vector2 s = gp.leftStick.ReadValue();
                if (s.magnitude > 0.15f) mv += s;
                mv += gp.dpad.ReadValue();
                // eFootball / PES düzeni: X/A pas, ○/B şut, △/Y ara pası, □/X orta, R1/RT depar, L1 değiştir
                h[(int)B.Pass] |= gp.buttonSouth.isPressed;
                h[(int)B.Through] |= gp.buttonNorth.isPressed;
                h[(int)B.Shoot] |= gp.buttonEast.isPressed;
                h[(int)B.Lofted] |= gp.buttonWest.isPressed;
                h[(int)B.Switch] |= gp.leftShoulder.isPressed;
                h[(int)B.Sprint] |= gp.rightTrigger.ReadValue() > 0.3f || gp.rightShoulder.isPressed;
                h[(int)B.Pause] |= gp.startButton.isPressed;
                h[(int)B.Camera] |= gp.selectButton.isPressed;
            }
#else
            mv.x = Input.GetAxisRaw("Horizontal");
            mv.y = Input.GetAxisRaw("Vertical");
            h[(int)B.Pass] |= Input.GetKey(KeyCode.J) || Input.GetKey(KeyCode.E) || Input.GetKey(KeyCode.JoystickButton0);
            h[(int)B.Through] |= Input.GetKey(KeyCode.K) || Input.GetKey(KeyCode.R) || Input.GetKey(KeyCode.JoystickButton3);
            h[(int)B.Shoot] |= Input.GetKey(KeyCode.L) || Input.GetKey(KeyCode.Space) || Input.GetKey(KeyCode.JoystickButton1);
            h[(int)B.Sprint] |= Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.JoystickButton5);
            h[(int)B.Switch] |= Input.GetKey(KeyCode.Q) || Input.GetKey(KeyCode.JoystickButton4);
            h[(int)B.Lofted] |= Input.GetKey(KeyCode.I) || Input.GetKey(KeyCode.F) || Input.GetKey(KeyCode.JoystickButton2);
            h[(int)B.Pause] |= Input.GetKey(KeyCode.Escape) || Input.GetKey(KeyCode.P);
            h[(int)B.Camera] |= Input.GetKey(KeyCode.C);
#endif
            if (TouchMove.sqrMagnitude > 0.0001f) mv += TouchMove;
            for (int i = 0; i < h.Length; i++) h[i] |= TouchHeld[i];

            Move = Vector2.ClampMagnitude(mv, 1f);
            for (int i = 0; i < held.Length; i++)
            {
                if (h[i] && !held[i]) downAt[i] = Time.unscaledTime;
                held[i] = h[i];
            }
        }

        public static void ClearAll()
        {
            for (int i = 0; i < held.Length; i++) { held[i] = prev[i] = false; TouchHeld[i] = false; }
            Move = TouchMove = Vector2.zero;
        }
    }
}
