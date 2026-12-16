using UnityEngine;

namespace GolGecesi
{
    /// Bir insan oyuncunun o anki kumanda durumu: dünya düzleminde hareket yönü + basılı tuşlar.
    /// Yerel oyuncu için InputHub'dan, online oyuncu için ağdan gelen girdiden doldurulur.
    public class PadState
    {
        public const int Pass = 1 << 0, Through = 1 << 1, Shoot = 1 << 2, Sprint = 1 << 3, Switch = 1 << 4, Lofted = 1 << 5;
        public Vector3 move;            // dünya düzleminde (x, z), boyu ≤ 1
        public int held, prev;
        readonly float[] downAt = new float[8];

        public bool Held(int b) => (held & b) != 0;
        public bool Down(int b) => (held & b) != 0 && (prev & b) == 0;
        public bool Up(int b) => (held & b) == 0 && (prev & b) != 0;
        public float HeldTime(int b) => (held & b) != 0 || (prev & b) != 0 ? Time.time - downAt[Bit(b)] : 0f;

        static int Bit(int b) { int i = 0; while (b > 1) { b >>= 1; i++; } return i; }

        public void Set(Vector3 mv, int h)
        {
            prev = held;
            for (int i = 0; i < 8; i++) if ((h & (1 << i)) != 0 && (held & (1 << i)) == 0) downAt[i] = Time.time;
            held = h;
            mv.y = 0;
            move = Vector3.ClampMagnitude(mv, 1f);
        }

        public void Clear() { held = prev = 0; move = Vector3.zero; }

        /// Yerel girdiyi (klavye, kumanda, dokunmatik) kamera yönüne göre dünya düzlemine çevirir.
        public static void ReadLocal(out Vector3 worldMove, out int mask)
        {
            InputHub.Poll();
            Vector2 m = InputHub.Move;
            var cam = Camera.main;
            Vector3 fwd = Vector3.forward, right = Vector3.right;
            if (cam != null)
            {
                fwd = cam.transform.forward; fwd.y = 0;
                if (fwd.sqrMagnitude < 0.01f) fwd = cam.transform.up;
                fwd.y = 0; fwd.Normalize();
                right = new Vector3(fwd.z, 0, -fwd.x);
            }
            worldMove = fwd * m.y + right * m.x;
            mask = 0;
            if (InputHub.Held(InputHub.B.Pass)) mask |= Pass;
            if (InputHub.Held(InputHub.B.Through)) mask |= Through;
            if (InputHub.Held(InputHub.B.Shoot)) mask |= Shoot;
            if (InputHub.Held(InputHub.B.Sprint)) mask |= Sprint;
            if (InputHub.Held(InputHub.B.Switch)) mask |= Switch;
            if (InputHub.Held(InputHub.B.Lofted)) mask |= Lofted;
        }
    }
}
