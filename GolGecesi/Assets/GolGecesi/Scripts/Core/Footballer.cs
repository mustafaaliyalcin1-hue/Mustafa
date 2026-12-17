using UnityEngine;

namespace GolGecesi
{
    public enum Role { GK, DEF, MID, FWD }
    public enum PState { Normal, Kicking, Sliding, Diving, Holding, Celebrating, Down }
    /// Pas biçimi: Normal (yerden), High (yukarı kaydır: yüksek), Driven (aşağı kaydır: düz/hızlı yüksek),
    /// Stunning (dudak uçuklatan yerden), StunningHigh (dudak uçuklatan havadan, falsolu)
    public enum PassStyle { Normal, High, Driven, Stunning, StunningHigh }
    /// Şut biçimi: Normal, Chip (aşırtma), Placed (kontrollü/plase), Stunning (dudak uçuklatan, falsolu)
    public enum ShotKind { Normal, Chip, Placed, Stunning }
    public enum Skill { SharpTouch, DoubleTouch, Roulette, SoleRoll, DragBack, SoleTurn, Elastico, Sombrero, Rainbow, Scissors, FakeShot, FineTouch }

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

            if (Time.time < stopUntil) desiredDir = Vector3.zero;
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
                    if (Time.time < stopUntil) Velocity = Vector3.MoveTowards(Velocity, Vector3.zero, 40f * dt);
                    else if (Evading && desiredDir.sqrMagnitude < 0.01f) { } // çalım hızı korunur
                    else Velocity = Vector3.MoveTowards(Velocity, desiredDir * max, accel * (Evading ? 0.45f : 1f) * dt);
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

        public void PassTo(Footballer target, bool through, bool lofted = false) => PassTo(target, through, lofted, lofted ? PassStyle.High : PassStyle.Normal);

        public void PassTo(Footballer target, bool through, bool lofted, PassStyle style)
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
            PassToPoint(aim, lofted, style);
            match.OnPass(this, target);
        }

        public float runToPassUntil;
        public float runFreeUntil;     // top takım arkadaşındayken de koş (duvar pası, pas ver koş, orta)
        public Footballer lastPasser;
        public float receivedAt;

        public void PassToPoint(Vector3 aim, bool lofted) => PassToPoint(aim, lofted, lofted ? PassStyle.High : PassStyle.Normal);

        public void PassToPoint(Vector3 aim, bool lofted, PassStyle style)
        {
            if (isControlled) GameData.T($"pas {style} yüksek={lofted} mesafe={(aim - Pos).magnitude:0.0}");
            Vector3 from = match.ball.Pos;
            Vector3 d = aim - from; d.y = 0;
            float dist = d.magnitude;
            Vector3 dir = dist > 0.01f ? d / dist : transform.forward;
            bool stunning = style == PassStyle.Stunning || style == PassStyle.StunningHigh;
            if (style == PassStyle.High || style == PassStyle.Driven || style == PassStyle.StunningHigh) lofted = true;
            if (style == PassStyle.Stunning) lofted = false;
            float err = (1f - skill) * 4f * Mathf.Deg2Rad * (match.Pressure(this) + 0.4f) * (stunning ? 0.3f : 1f);
            dir = Quaternion.Euler(0, Random.Range(-err, err) * Mathf.Rad2Deg, 0) * dir;
            Vector3 vel;
            if (lofted)
            {
                // yatay hız: yüksek pas yavaş ve yüksek, düz pas hızlı ve alçak
                float k = style == PassStyle.Driven ? 1.45f : style == PassStyle.StunningHigh ? 1.3f : 1f;
                float h = (9f + dist * 0.28f) * k;
                float T = dist / (h * 0.93f);
                float vy = 9.81f * T * 0.5f;
                vel = dir * h + Vector3.up * vy;
                if (style == PassStyle.StunningHigh)
                {
                    // falso: dışarı açıp içeri kıvır
                    Vector3 side = new Vector3(dir.z, 0, -dir.x) * (Random.value < 0.5f ? 1f : -1f);
                    float off = Mathf.Min(3f, dist * 0.08f);
                    vel += side * (2f * off / T) * 0.5f;
                    DoKick(vel);
                    match.ball.SetCurve(-side * (2f * off / (T * T)) * 2f, T);
                    return;
                }
            }
            else
            {
                vel = dir * GroundPassSpeed(dist) * (stunning ? 1.22f : 1f) + Vector3.up * 0.6f;
            }
            DoKick(vel);
        }

        /// power 0..1, aimSide -1..1 (kalenin hangi tarafı)
        public void Shoot(float power, float aimSide, float aimHeight = -1f) => Shoot(power, aimSide, aimHeight, ShotKind.Normal);

        public void Shoot(float power, float aimSide, float aimHeight, ShotKind kind)
        {
            if (isControlled) GameData.T($"şut {kind} güç={power:0.00} yön={aimSide:0.00}");
            Vector3 goal = team.OppGoal;
            Vector3 from = match.ball.Pos;
            float zAim = Mathf.Clamp(aimSide, -1f, 1f) * (Pitch.GoalHalfW - 0.45f);
            float pressure = match.Pressure(this);
            float spread = Mathf.Lerp(0.4f, 1.6f, pressure) * (1.3f - skill) * (0.6f + power);
            if (kind == ShotKind.Placed) spread *= 0.45f;
            if (kind == ShotKind.Stunning) spread *= 0.55f;
            Vector3 target = new Vector3(goal.x, 0, goal.z + zAim + Random.Range(-spread, spread));
            float ty = aimHeight >= 0 ? aimHeight : Mathf.Lerp(0.25f, 1.7f, power * power);
            if (power > 0.93f && kind == ShotKind.Normal) ty += Random.Range(0.4f, 2.2f); // fazla güç: üstten gidebilir
            ty += Random.Range(-0.3f, 0.5f) * (1.2f - skill);
            float speed = Mathf.Lerp(16f, 31f, power);
            switch (kind)
            {
                case ShotKind.Chip: speed = Mathf.Lerp(10f, 14f, power); ty = Mathf.Min(ty, 1.9f) + 0.3f; break;   // aşırtma: yavaş, yüksek kavis
                case ShotKind.Placed: speed = Mathf.Lerp(14f, 22f, power); ty = Mathf.Clamp(ty * 0.6f, 0.2f, 1.4f); break;
                case ShotKind.Stunning: speed = Mathf.Lerp(22f, 33f, power); ty = Mathf.Clamp(ty, 0.6f, 2.1f); break;
            }
            Vector3 d = target - from; d.y = 0;
            float dist = d.magnitude;
            float T = dist / (speed * 0.97f);
            if (kind == ShotKind.Chip)
            {
                // kavis: tepe noktası kalecinin üstünden (en az 3 m)
                float vyc = (ty - from.y + 0.5f * 9.81f * T * T) / T;
                float apex = from.y + vyc * vyc / 19.62f;
                if (apex < 3.2f) { speed *= 0.85f; T = dist / (speed * 0.97f); }
            }
            float vy = (ty - from.y + 0.5f * 9.81f * T * T) / T;
            vy = Mathf.Min(vy, kind == ShotKind.Chip ? 16f : 12f);
            Vector3 dir = d / Mathf.Max(dist, 0.01f);
            if (kind == ShotKind.Stunning)
            {
                // falso: kale dışına doğru açıp içeri kıvırır
                Vector3 side = new Vector3(dir.z, 0, -dir.x);
                float sgn = Mathf.Sign(Vector3.Dot(side, new Vector3(0, 0, -target.z)) + 0.001f);
                float off = 1.6f;
                DoKick(dir * speed - side * sgn * (off / T) + Vector3.up * vy);
                match.ball.SetCurve(side * sgn * (2f * off / (T * T)), T);
            }
            else DoKick(dir * speed + Vector3.up * vy);
            match.OnShot(this);
        }

        // ---------------- Çalımlar (depar ile) ----------------
        public float evadeUntil, stopUntil;
        public bool Evading => Time.time < evadeUntil;

        /// Ani duruş: oyuncu ve top durur.
        public void SuddenStop()
        {
            GameData.T("ani duruş");
            Velocity = Vector3.zero; desiredDir = Vector3.zero;
            stopUntil = Time.time + 0.3f;
        }

        void Touch(Vector3 vel, float repick)
        {
            match.ball.Kick(this, vel);
            match.ball.NoPickupFor(this, repick);
        }

        /// dir: dünya yönü (sol tarafın kaydırıldığı yön)
        public void DoSkill(Skill sk, Vector3 dir)
        {
            if (!HasBall || Busy || state == PState.Kicking) return;
            GameData.T("çalım " + sk);
            dir.y = 0; dir = dir.sqrMagnitude > 0.01f ? dir.normalized : transform.forward;
            Vector3 fwd = transform.forward, right = transform.right;
            float side = Mathf.Sign(Vector3.Dot(dir, right) + 0.0001f);
            switch (sk)
            {
                case Skill.SharpTouch:   // keskin dokunuş: topu ileri it, arkasından depar
                    Face(dir); transform.rotation = Quaternion.LookRotation(dir);
                    Touch(dir * 9.5f + Vector3.up * 0.4f, 0.32f);
                    Velocity = dir * Mathf.Max(Speed, 6f);
                    body?.Feint(0);
                    break;
                case Skill.FineTouch:    // incelikli top sürme: kısa, yumuşak dokunuş, top ayakta kalır
                    Face(dir); transform.rotation = Quaternion.LookRotation(dir);
                    Touch(dir * 4.2f, 0.12f);
                    Velocity = dir * 3.6f;
                    break;
                case Skill.DoubleTouch:  // çift vuruş: yana hızlı iki dokunuş
                    Touch(dir * 5.5f + fwd * 2.5f, 0.22f);
                    Velocity = (dir * 6.5f + fwd * 2f);
                    evadeUntil = Time.time + 0.5f; body?.Feint(side);
                    BeatNearest(0.35f);
                    break;
                case Skill.Roulette:     // Marsilya dönüşü: topla birlikte dönerek yana çıkış
                    Velocity = dir * 4.5f;
                    evadeUntil = Time.time + 0.8f; body?.Spin(side);
                    BeatNearest(0.45f);
                    break;
                case Skill.SoleRoll:     // SL çalım: tabanla yana çekiş
                    Velocity = dir * 4.8f;
                    evadeUntil = Time.time + 0.55f; body?.Feint(side);
                    BeatNearest(0.3f);
                    break;
                case Skill.DragBack:     // topu çek kapan: geri çekip dur
                    Velocity = -fwd * 2.2f; stopUntil = Time.time + 0.35f;
                    evadeUntil = Time.time + 0.45f; body?.Feint(0);
                    BeatNearest(0.25f);
                    break;
                case Skill.SoleTurn:     // topa basarak dönüş: 180°
                    Face(-fwd); transform.rotation = Quaternion.LookRotation(-fwd);
                    Velocity = -fwd * 3f;
                    evadeUntil = Time.time + 0.6f; body?.Spin(side);
                    break;
                case Skill.Elastico:     // dış & iç: bir yana gösterip diğer yana
                    Velocity = dir * 5.5f;
                    evadeUntil = Time.time + 0.6f; body?.Feint(-side);
                    BeatNearest(0.5f);
                    break;
                case Skill.Sombrero:     // topu rakibin üstünden aşırt
                    Touch(fwd * 4.2f + Vector3.up * 5.2f, 0.25f);
                    evadeUntil = Time.time + 0.9f; body?.OnState(PState.Kicking);
                    BeatNearest(0.4f);
                    break;
                case Skill.Rainbow:      // gökkuşağı: topu arkadan başın üstünden öne
                    Touch(fwd * 6.2f + Vector3.up * 6.4f, 0.45f);
                    Velocity = fwd * Mathf.Max(Speed, 5.5f);
                    evadeUntil = Time.time + 1f; body?.OnState(PState.Kicking);
                    BeatNearest(0.45f);
                    break;
                case Skill.Scissors:     // makas / vücut çalımı: bir yana göster
                    evadeUntil = Time.time + 0.5f; body?.Feint(side);
                    BeatNearest(0.35f);
                    break;
                case Skill.FakeShot:     // tuzak çalım: şut çeker gibi yap, kes
                    stopUntil = Time.time + 0.2f;
                    evadeUntil = Time.time + 0.6f; body?.OnState(PState.Kicking);
                    BeatNearest(0.55f);
                    break;
            }
        }

        /// En yakın rakip yakınsa ve aldanırsa kısa süre yanlış ayağa basar.
        void BeatNearest(float baseChance)
        {
            Footballer best = null; float bd = 3.2f;
            foreach (var o in team.opp.players)
            {
                float d = (o.Pos - Pos).magnitude;
                if (d < bd) { bd = d; best = o; }
            }
            if (best == null || best.IsKeeper) return;
            if (Random.value < baseChance + skill * 0.35f - best.skill * 0.25f) best.Stun(0.55f);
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
