using UnityEngine;

namespace GolGecesi
{
    /// İnsan oyuncunun seçili futbolcusunu yönetir (hareket, pas, ara pası, şut, depar, oyuncu değiştirme, kayarak müdahale).
    /// Bir takımda birden çok insan olabilir (online 2'ye 2): her biri kendi futbolcusunu kontrol eder.
    public class HumanControl
    {
        readonly Match match;
        public readonly Team team;
        public readonly PadState pad;
        public readonly int slot;          // online yuva (0..3); yerelde 0
        public bool isLocal;
        public Footballer controlled;
        public bool charging;
        public float charge;          // şut gücü 0..1
        public bool passCharging;
        float lastSwitch;
        Footballer lastOwner;

        public HumanControl(Match m, Team t, PadState p, int slot) { match = m; team = t; pad = p; this.slot = slot; }

        public Footballer Controlled => controlled;

        /// Başka bir insanın futbolcusunu alamaz (takım arkadaşı ikisi aynı oyuncuyu yönetmesin).
        public bool SetControlled(Footballer f)
        {
            if (controlled == f) return true;
            if (f != null && f.controller != null && f.controller != this) return false;
            if (controlled != null) { controlled.isControlled = false; controlled.controller = null; }
            controlled = f;
            if (f != null) { f.isControlled = true; f.controller = this; }
            lastSwitch = Time.time;
            return true;
        }

        Footballer FirstFree()
        {
            for (int i = 10; i >= 0; i--) { var f = team.players[i]; if (f.controller == null || f.controller == this) return f; }
            return null;
        }

        public void Tick(float dt)
        {
            var ball = match.ball;
            // otomatik oyuncu değişimi (topu alan takım arkadaşı başka bir insanın değilse ona geç)
            if (ball.owner != lastOwner)
            {
                if (ball.owner != null && ball.owner.team == team && ball.owner.controller == null) SetControlled(ball.owner);
                lastOwner = ball.owner;
            }
            if (controlled == null) SetControlled(FirstFree());
            var c = controlled;
            if (c == null) return;

            bool defending = ball.owner == null || ball.owner.team != team;
            if (defending && Time.time - lastSwitch > 0.9f && !c.Busy)
            {
                var near = NearestToBallFor();
                if (near != null && near != c)
                {
                    float dn = (near.Pos - ball.Pos).magnitude, dc = (c.Pos - ball.Pos).magnitude;
                    if (dc - dn > 7f || (ball.owner != null && ball.owner.team != team && dc - dn > 3.5f && pad.move.sqrMagnitude < 0.01f))
                        SetControlled(near);
                }
            }

            if (match.state == MatchState.Goal || match.state == MatchState.HalfTime || match.state == MatchState.FullTime)
            {
                charging = false; return;
            }

            Vector3 mv = pad.move;
            bool sprint = pad.Held(PadState.Sprint);

            if (c.HasBall)
            {
                if (c.state == PState.Holding)
                {
                    if (mv.sqrMagnitude > 0.05f) c.Face(mv);
                    c.SetMove(Vector3.zero, false);
                    if (match.restartTimer > 9f && match.state != MatchState.Playing) { match.AiTakeRestart(c); return; }
                }
                else c.SetMove(mv, sprint);

                // Pas: kısa bas = yerden pas, uzun bas = havadan orta
                if (pad.Down(PadState.Pass)) passCharging = true;
                if (passCharging && (pad.Up(PadState.Pass) || pad.HeldTime(PadState.Pass) > 0.6f))
                {
                    bool lofted = pad.HeldTime(PadState.Pass) > 0.32f;
                    passCharging = false;
                    DoPass(c, mv, false, lofted);
                    return;
                }
                if (pad.Down(PadState.Through)) { DoPass(c, mv, true, false); return; }

                // Şut: basılı tut = güç
                if (pad.Down(PadState.Shoot)) { charging = true; charge = 0f; }
                if (charging)
                {
                    charge = Mathf.Clamp01(charge + dt / 0.9f);
                    if (pad.Up(PadState.Shoot) || !pad.Held(PadState.Shoot))
                    {
                        charging = false;
                        float side;
                        float zAim = mv.z;
                        if (Mathf.Abs(zAim) > 0.2f) side = Mathf.Clamp(zAim * 1.2f, -1f, 1f);
                        else side = -Mathf.Sign(c.Pos.z + 0.001f) * 0.55f;
                        if (match.state != MatchState.Playing && match.restartType != RestartType.Corner && match.restartType != RestartType.GoalKick)
                        { DoPass(c, mv, false, true); return; }
                        if (match.state == MatchState.Restart && match.restartType == RestartType.Corner)
                        { DoPass(c, mv, false, true); return; }
                        c.Shoot(Mathf.Max(0.25f, charge), side);
                    }
                }
            }
            else
            {
                charging = false; passCharging = false;
                c.SetMove(mv, sprint);
                if (pad.Down(PadState.Pass) || pad.Down(PadState.Switch))
                {
                    var n = NearestToBallFor(c);
                    if (n != null) SetControlled(n);
                }
                if (pad.Down(PadState.Shoot) && !c.IsKeeper && Time.time >= c.tackleReadyAt) c.StartSlide();
                if (pad.Down(PadState.Through) && ball.owner != null && ball.owner.team != team && Time.time >= c.tackleReadyAt)
                {
                    if ((ball.owner.Pos - c.Pos).magnitude < 1.7f)
                    {
                        c.tackleReadyAt = Time.time + 0.8f;
                        float p = 0.5f * c.skill / Mathf.Max(0.3f, ball.owner.skill);
                        match.StandingTackle(c, ball.owner, Random.value < p);
                    }
                }
            }
        }

        Footballer NearestToBallFor(Footballer except = null)
        {
            var ball = match.ball;
            Vector3 bp = ball.owner != null ? ball.owner.Pos : ball.Pos + new Vector3(ball.Vel.x, 0, ball.Vel.z) * 0.5f;
            Footballer best = null; float bd = float.MaxValue;
            foreach (var f in team.players)
            {
                if (f == except || f.IsKeeper || (f.controller != null && f.controller != this)) continue;
                float d = (f.Pos - bp).sqrMagnitude;
                if (d < bd) { bd = d; best = f; }
            }
            return best;
        }

        void DoPass(Footballer c, Vector3 mv, bool through, bool lofted)
        {
            Vector3 pref = mv.sqrMagnitude > 0.05f ? mv : c.transform.forward;
            var target = team.BestPass(c, out _, out bool thr, out bool lob, pref);
            if (target == null)
            {
                // yön verilen yere pas
                c.PassToPoint(c.Pos + pref.normalized * 18f, lofted);
                return;
            }
            c.PassTo(target, through, lofted || (lob && !through));
        }
    }
}
