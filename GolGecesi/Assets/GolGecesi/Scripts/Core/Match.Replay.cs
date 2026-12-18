using UnityEngine;

namespace GolGecesi
{
    /// Gol tekrarı: son saniyeler kaydedilir, golden sonra kale arkası kameradan ağır çekim oynatılır.
    /// Oynatma online istemcinin yolunu kullanır (Footballer.ReplicaApply), böylece animasyonlar da tekrar edilir;
    /// ev sahibinde oynatılınca konumlar istemcilere de gider.
    public partial class Match
    {
        const int RecCap = 720;          // ~12 sn (60 kare/sn)
        const float ReplayBefore = 3.6f, ReplayAfter = 0.8f, ReplaySpeed = 0.6f;

        class RecFrame
        {
            public float t;
            public Vector3 ball; public Quaternion ballRot;
            public readonly Vector3[] pos = new Vector3[22];
            public readonly float[] yaw = new float[22];
            public readonly byte[] st = new byte[22];
            public readonly sbyte[] dive = new sbyte[22];
        }

        RecFrame[] rec;
        int recHead, recCount;
        public bool replaying;
        bool replayPending;
        float replayT, replayFrom, replayTo, goalAt;
        public float replayGoalX;     // golün atıldığı kale (kamera için)

        void Record()
        {
            if (replica || replaying) return;
            if (state == MatchState.HalfTime || state == MatchState.FullTime) return;
            if (state == MatchState.Goal && stateTimer > ReplayAfter + 0.3f) return;
            if (rec == null) { rec = new RecFrame[RecCap]; for (int i = 0; i < RecCap; i++) rec[i] = new RecFrame(); }
            var f = rec[recHead];
            f.t = Time.time;
            f.ball = ball.transform.position; f.ballRot = ball.transform.rotation;
            for (int s = 0; s < 2; s++)
                for (int i = 0; i < 11; i++)
                {
                    var p = teams[s].players[i]; int k = s * 11 + i;
                    f.pos[k] = p.transform.position; f.yaw[k] = p.transform.eulerAngles.y;
                    f.st[k] = (byte)p.state; f.dive[k] = (sbyte)p.diveSide;
                }
            recHead = (recHead + 1) % RecCap;
            recCount = Mathf.Min(recCount + 1, RecCap);
        }

        RecFrame RecAt(int back) => rec[(recHead - 1 - back + RecCap * 2) % RecCap];

        void StartReplay()
        {
            replayPending = false;
            if (rec == null || recCount < 30) return;
            float oldest = RecAt(recCount - 1).t;
            replayFrom = Mathf.Max(oldest, goalAt - ReplayBefore);
            replayTo = Mathf.Min(RecAt(0).t, goalAt + ReplayAfter);
            if (replayTo - replayFrom < 1f) return;
            replaying = true; replayT = 0f;
            replayGoalX = Mathf.Sign(ball.Pos.x);
            ball.rb.isKinematic = true;
            ball.SetOwner(null);
            foreach (var t in teams) foreach (var p in t.players) p.Celebrate(false);
            Say("<size=46>TEKRAR</size>\n<size=24>geçmek için ekrana dokun</size>", (replayTo - replayFrom) / ReplaySpeed + 0.3f);
            ApplyReplay(replayFrom, 0f);
            GameData.T("gol tekrarı başladı");
        }

        void ReplayTick(float dt)
        {
            replayT += dt * ReplaySpeed;
            float t = replayFrom + replayT;
            bool tap = (UnityEngine.InputSystem.Touchscreen.current != null && UnityEngine.InputSystem.Touchscreen.current.primaryTouch.press.wasPressedThisFrame)
                || (UnityEngine.InputSystem.Mouse.current != null && UnityEngine.InputSystem.Mouse.current.leftButton.wasPressedThisFrame);
            bool skip = replayT > 0.4f && (tap || InputHub.Down(InputHub.B.Pass) || InputHub.Down(InputHub.B.Shoot) || InputHub.Down(InputHub.B.Through));
            if (t >= replayTo || skip) { EndReplay(); return; }
            ApplyReplay(t, dt);
        }

        void ApplyReplay(float t, float dt)
        {
            // t'yi çevreleyen iki kare
            RecFrame a = null, b = null;
            for (int back = 0; back < recCount; back++)
            {
                var f = RecAt(back);
                if (f.t <= t) { a = f; b = back > 0 ? RecAt(back - 1) : f; break; }
            }
            if (a == null) return;
            float k = b.t > a.t ? Mathf.Clamp01((t - a.t) / (b.t - a.t)) : 0f;
            Vector3 bp = Vector3.Lerp(a.ball, b.ball, k);
            ball.transform.position = bp; ball.rb.position = bp;
            ball.transform.rotation = Quaternion.Slerp(a.ballRot, b.ballRot, k);
            for (int s = 0; s < 2; s++)
                for (int i = 0; i < 11; i++)
                {
                    int j = s * 11 + i;
                    var p = teams[s].players[i];
                    p.ReplicaApply(Vector3.Lerp(a.pos[j], b.pos[j], k), Mathf.LerpAngle(a.yaw[j], b.yaw[j], k), (PState)b.st[j], b.dive[j], dt);
                }
        }

        /// Test: maçı hemen bitir (maç sonu ekranı çekimi)
        public void TestEnd() { if (state != MatchState.FullTime) EndMatch(); }

        void EndReplay()
        {
            replaying = false;
            Say("", 0.01f);
            ball.rb.isKinematic = false;
            foreach (var t in teams) foreach (var p in t.players) p.SetState(PState.Normal, 0f);
            GameData.T("gol tekrarı bitti");
            StartKickOff(kickoffSide);
        }

    }
}
