using UnityEngine;

namespace GolGecesi
{
    public enum Role { GK, DEF, MID, FWD }
    public enum PState { Normal, Kicking, Sliding, Diving, Holding, Celebrating, Down }

    public static class Pitch
    {
        public const float HalfL = 52.5f;   // 105 m
        public const float HalfW = 34f;     // 68 m
        public const float GoalHalfW = 3.66f;
        public const float GoalH = 2.44f;
        public const float BoxDepth = 16.5f, BoxHalfW = 20.16f;
    }

    /// Bir futbolcu: hareket + temel aksiyonlar. Kararı Team (yapay zekâ) ya da HumanControl verir.
    public class Footballer : MonoBehaviour
    {
        public Match match;
        public Team team;
        public int index, number;
        public Role role;
        public Vector2 basePos;        // dizilişte normalize konum (x: 0 kendi kale .. 1 rakip kale, y: -1..1 genişlik)
        public string displayName;
        public float skill = 0.6f;
        public float runSpeed = 6.3f, sprintSpeed = 8.3f, accel = 16f;
        public FootballerBody body;

        public Vector3 Velocity;
        public float Speed => new Vector3(Velocity.x, 0, Velocity.z).magnitude;
        public PState state = PState.Normal;
        public bool isControlled;      // insan oyuncunun seçili oyuncusu
        public HumanControl controller; // onu yöneten insan (yoksa null)
        public float tackleReadyAt, stunUntil, lastDecision;
        public Vector3 aiTarget;       // yapay zekâ hedef noktası

        Vector3 desiredDir;
        bool wantSprint;
        Vector3 faceDir = Vector3.forward;
        float stateTime, stateEnd;
        Vector3 slideDir;

        public bool IsKeeper => role == Role.GK;
        public bool HasBall => match.ball.owner == this;
        public Vector3 Pos => transform.position;
        public bool Busy => state == PState.Sliding || state == PState.Diving || state == PState.Down || Time.time < stunUntil;

        public void SetMove(Vector3 dir, bool sprint)
        {
            dir.y = 0;
            desiredDir = dir.sqrMagnitude > 1 ? dir.normalized : dir;
            wantSprint = sprint;
        }

        public void MoveTo(Vector3 p, float urgency = 1f, bool sprint = false)
        {
            Vector3 d = p - Pos; d.y = 0;
            float dist = d.magnitude;
            if (dist < 0.35f) { SetMove(Vector3.zero, false); return; }
            float k = Mathf.Clamp01(dist / 2.5f) * urgency;
            SetMove(d / dist * k, sprint && dist > 4f);
        }

        public void Face(Vector3 dir) { dir.y = 0; if (dir.sqrMagnitude > 0.001f) faceDir = dir.normalized; }

        public void Teleport(Vector3 p, Vector3 face)
        {
            p.y = 0; transform.position = p; Velocity = Vector3.zero; desiredDir = Vector3.zero;
            Face(face); transform.rotation = Quaternion.LookRotation(faceDir);
            state = PState.Normal;
        }

        public void SetState(PState s, float duration)
        {
            state = s; stateTime = 0; stateEnd = duration;
            body?.OnState(s);
        }

        public void Step(float dt)
        {
            stateTime += dt;
            if (state != PState.Normal && state != PState.Holding && state != PState.Celebrating && stateTime >= stateEnd)
            {
                state = PState.Normal; body?.OnState(state);
            }

            float max = IsKeeper ? 7f : (wantSprint ? sprintSpeed : runSpeed);
            if (HasBall) max *= wantSprint ? 0.9f : 0.85f;
            if (Time.time < stunUntil) max *= 0.35f;

            switch (state)
            {
                case PState.Sliding:
                    Velocity = slideDir * Mathf.Lerp(9.5f, 0f, Mathf.Clamp01(stateTime / 0.75f));
                    break;
                case PState.Diving:
                    Velocity = Vector3.MoveTowards(Velocity, Vector3.zero, 9f * dt);
                    break;
                case PState.Down:
                case PState.Holding:
                    Velocity = Vector3.MoveTowards(Velocity, Vector3.zero, 20f * dt);
                    break;
                case PState.Kicking:
                    Velocity = Vector3.MoveTowards(Velocity, desiredDir * max * 0.4f, accel * dt);
                    break;
                default:
                    Velocity = Vector3.MoveTowards(Velocity, desiredDir * max, accel * dt);
                    break;
            }

            Vector3 p = transform.position + Velocity * dt;
            p.x = Mathf.Clamp(p.x, -Pitch.HalfL - 4f, Pitch.HalfL + 4f);
            p.z = Mathf.Clamp(p.z, -Pitch.HalfW - 4f, Pitch.HalfW + 4f);
            p.y = 0;
            transform.position = p;

            if (state == PState.Normal || state == PState.Kicking || state == PState.Holding || state == PState.Celebrating)
            {
                Vector3 look = Speed > 0.6f && state != PState.Holding ? Velocity : faceDir;
                if (desiredDir.sqrMagnitude > 0.04f && HasBall) look = desiredDir;
                look.y = 0;
                if (look.sqrMagnitude > 0.0001f)
                {
                    faceDir = look.normalized;
                    float turn = HasBall ? 540f : 760f;
                    transform.rotation = Quaternion.RotateTowards(transform.rotation, Quaternion.LookRotation(faceDir), turn * dt);
                }
            }
            body?.Tick(dt, Speed, wantSprint);
        }

        public int diveSide;

        /// Online istemci: konum/yön/durum ev sahibinden gelir; yalnızca görüntü güncellenir.
        public void ReplicaApply(Vector3 p, float yaw, PState st, int dive, float dt)
        {
            p.y = 0;
            if (dt > 0.0001f)
            {
                Vector3 v = (p - transform.position) / dt;
                if (v.sqrMagnitude > 400f) v = Vector3.zero; // ışınlanma
                Velocity = Vector3.Lerp(Velocity, v, 1f - Mathf.Exp(-dt * 12f));
            }
            transform.position = p;
            transform.rotation = Quaternion.Euler(0, yaw, 0);
            if (st != state)
            {
                if (st == PState.Diving) { diveSide = dive; body?.Dive(dive); }
                state = st;
                body?.OnState(st);
            }
            body?.Tick(dt, Speed, Speed > 7f);
        }

        // ---------------- Aksiyonlar ----------------

        void DoKick(Vector3 vel)
        {
            Vector3 flat = new Vector3(vel.x, 0, vel.z);
            if (flat.sqrMagnitude > 0.01f) { Face(flat); transform.rotation = Quaternion.LookRotation(faceDir); }
            match.ball.Kick(this, vel);
            SetState(PState.Kicking, 0.3f);
        }

        static float GroundPassSpeed(float d) => Mathf.Clamp(Mathf.Sqrt(150f + 5f * d), 12f, 27f);

        public void PassTo(Footballer target, bool through, bool lofted = false)
        {
            Vector3 from = match.ball.Pos;
            Vector3 aim = target.Pos;
            float d0 = Vector3.Distance(from, aim);
            float sp = GroundPassSpeed(d0);
            float t = d0 / (sp * 0.8f);
            if (through)
            {
                // ara pası: hücum yönünde boş alana
                aim += team.AttackVec * (5f + d0 * 0.12f) + target.Velocity * 0.5f;
                aim.x = Mathf.Clamp(aim.x, -Pitch.HalfL + 2f, Pitch.HalfL - 2f);
                aim.z = Mathf.Clamp(aim.z, -Pitch.HalfW + 2f, Pitch.HalfW - 2f);
                target.aiTarget = aim;
                target.runToPassUntil = Time.time + 2.5f;
            }
            else aim += target.Velocity * t * 0.8f;
            target.lastPasser = this;
            PassToPoint(aim, lofted);
            match.OnPass(this, target);
        }

        public float runToPassUntil;
        public Footballer lastPasser;
        public float receivedAt;

        public void PassToPoint(Vector3 aim, bool lofted)
        {
            Vector3 from = match.ball.Pos;
            Vector3 d = aim - from; d.y = 0;
            float dist = d.magnitude;
            Vector3 dir = dist > 0.01f ? d / dist : transform.forward;
            float err = (1f - skill) * 4f * Mathf.Deg2Rad * (match.Pressure(this) + 0.4f);
            dir = Quaternion.Euler(0, Random.Range(-err, err) * Mathf.Rad2Deg, 0) * dir;
            Vector3 vel;
            if (lofted)
            {
                float h = 9f + dist * 0.28f;
                float T = dist / (h * 0.93f);
                float vy = 9.81f * T * 0.5f;
                vel = dir * h + Vector3.up * vy;
            }
            else
            {
                vel = dir * GroundPassSpeed(dist) + Vector3.up * 0.6f;
            }
            DoKick(vel);
        }

        /// power 0..1, aimSide -1..1 (kalenin hangi tarafı)
        public void Shoot(float power, float aimSide, float aimHeight = -1f)
        {
            Vector3 goal = team.OppGoal;
            Vector3 from = match.ball.Pos;
            float zAim = Mathf.Clamp(aimSide, -1f, 1f) * (Pitch.GoalHalfW - 0.45f);
            float pressure = match.Pressure(this);
            float spread = Mathf.Lerp(0.4f, 1.6f, pressure) * (1.3f - skill) * (0.6f + power);
            Vector3 target = new Vector3(goal.x, 0, goal.z + zAim + Random.Range(-spread, spread));
            float ty = aimHeight >= 0 ? aimHeight : Mathf.Lerp(0.25f, 1.7f, power * power);
            if (power > 0.93f) ty += Random.Range(0.4f, 2.2f); // fazla güç: üstten gidebilir
            ty += Random.Range(-0.3f, 0.5f) * (1.2f - skill);
            Vector3 d = target - from; d.y = 0;
            float dist = d.magnitude;
            float speed = Mathf.Lerp(16f, 31f, power);
            float T = dist / (speed * 0.97f);
            float vy = (ty - from.y + 0.5f * 9.81f * T * T) / T;
            vy = Mathf.Min(vy, 12f);
            DoKick(d / Mathf.Max(dist, 0.01f) * speed + Vector3.up * vy);
            match.OnShot(this);
        }

        public void Clear()
        {
            // uzağa vur (savunma)
            Vector3 dir = (team.AttackVec * 2f + new Vector3(0, 0, Random.Range(-1f, 1f))).normalized;
            DoKick(dir * 22f + Vector3.up * 9f);
        }

        public void StartSlide()
        {
            if (Busy || state == PState.Kicking) return;
            slideDir = Speed > 1f ? new Vector3(Velocity.x, 0, Velocity.z).normalized : transform.forward;
            SetState(PState.Sliding, 1.05f);
            tackleReadyAt = Time.time + 1.4f;
            match.snd?.Play(GameAudio.Clip.Slide, 0.7f);
        }

        public bool IsSlideActive => state == PState.Sliding && stateTime < 0.65f;

        public void Dive(Vector3 dir, float speed)
        {
            dir.y = 0;
            Velocity = dir.normalized * speed;
            SetState(PState.Diving, 0.9f);
            diveSide = Vector3.Dot(dir, transform.right) > 0 ? 1 : -1;
            body?.Dive(diveSide);
        }

        public void Stun(float sec) { stunUntil = Time.time + sec; }

        public void Celebrate(bool on)
        {
            if (on) { state = PState.Celebrating; body?.OnState(state); }
            else if (state == PState.Celebrating) { state = PState.Normal; body?.OnState(state); }
        }
    }
}
