using UnityEngine;

namespace GolGecesi
{
    /// İnsan oyuncunun seçili futbolcusunu yönetir (hareket, pas, ara pası, şut, depar, oyuncu değiştirme, kayarak müdahale).
    public class HumanControl
    {
        readonly Match match;
        readonly Team team;
        public bool charging;
        public float charge;          // şut gücü 0..1
        public bool passCharging;
        float lastSwitch;
        Footballer lastOwner;

        public HumanControl(Match m, Team t) { match = m; team = t; }

        public Footballer Controlled => team.controlled;

        public void SetControlled(Footballer f)
        {
            if (team.controlled == f) return;
            if (team.controlled != null) team.controlled.isControlled = false;
            team.controlled = f;
            if (f != null) f.isControlled = true;
            lastSwitch = Time.time;
        }

        Vector3 WorldMove()
        {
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
            return fwd * m.y + right * m.x;
        }

        public void Tick(float dt)
        {
            InputHub.Poll();
            if (!team.human) return;

            var ball = match.ball;
            // otomatik oyuncu değişimi
            if (ball.owner != lastOwner)
            {
                if (ball.owner != null && ball.owner.team == team) SetControlled(ball.owner);
                lastOwner = ball.owner;
            }
            if (team.controlled == null) SetControlled(team.players[10]);
            var c = team.controlled;

            bool defending = ball.owner == null || ball.owner.team != team;
            if (defending && Time.time - lastSwitch > 0.9f && !c.Busy)
            {
                var near = NearestToBallFor();
                if (near != null && near != c)
                {
                    float dn = (near.Pos - ball.Pos).magnitude, dc = (c.Pos - ball.Pos).magnitude;
                    if (dc - dn > 7f || (ball.owner != null && ball.owner.team != team && dc - dn > 3.5f && InputHub.Move.sqrMagnitude < 0.01f))
                        SetControlled(near);
                }
            }

            if (match.state == MatchState.Goal || match.state == MatchState.HalfTime || match.state == MatchState.FullTime)
            {
                charging = false; return;
            }

            Vector3 mv = WorldMove();
            bool sprint = InputHub.Held(InputHub.B.Sprint);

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
                if (InputHub.Down(InputHub.B.Pass)) passCharging = true;
                if (passCharging && (InputHub.Up(InputHub.B.Pass) || InputHub.HeldTime(InputHub.B.Pass) > 0.6f))
                {
                    bool lofted = InputHub.HeldTime(InputHub.B.Pass) > 0.32f;
                    passCharging = false;
                    DoPass(c, mv, false, lofted);
                    return;
                }
                if (InputHub.Down(InputHub.B.Through)) { DoPass(c, mv, true, false); return; }

                // Şut: basılı tut = güç
                if (InputHub.Down(InputHub.B.Shoot)) { charging = true; charge = 0f; }
                if (charging)
                {
                    charge = Mathf.Clamp01(charge + dt / 0.9f);
                    if (InputHub.Up(InputHub.B.Shoot) || !InputHub.Held(InputHub.B.Shoot))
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
                if (InputHub.Down(InputHub.B.Pass) || InputHub.Down(InputHub.B.Switch))
                {
                    var n = NearestToBallFor(c);
                    if (n != null) SetControlled(n);
                }
                if (InputHub.Down(InputHub.B.Shoot) && !c.IsKeeper && Time.time >= c.tackleReadyAt) c.StartSlide();
                if (InputHub.Down(InputHub.B.Through) && ball.owner != null && ball.owner.team != team && Time.time >= c.tackleReadyAt)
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
                if (f == except || f.IsKeeper) continue;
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
