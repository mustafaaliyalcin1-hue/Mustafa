using System.Collections.Generic;
using UnityEngine;

namespace GolGecesi
{
    /// Takım + basit yapay zekâ (diziliş, pres, pas/şut kararı, kaleci).
    public class Team
    {
        public Match match;
        public TeamInfo info;
        public int side;                 // 0 ev sahibi, 1 deplasman
        public int attackDir = 1;        // +1: +X kalesine hücum
        public bool human;
        public readonly List<Footballer> players = new List<Footballer>();
        public Footballer keeper;
        public float aiSkill = 0.6f;     // zorluk + takım gücü
        public float reaction = 0.3f;    // karar aralığı (sn)

        public Team opp => match.teams[1 - side];
        public Vector3 AttackVec => new Vector3(attackDir, 0, 0);
        public Vector3 OwnGoal => new Vector3(-attackDir * Pitch.HalfL, 0, 0);
        public Vector3 OppGoal => new Vector3(attackDir * Pitch.HalfL, 0, 0);

        // 4-4-2 (x: kendi kale 0 .. rakip kale 1, y: -1..1)
        public static readonly Vector2[] Formation =
        {
            new Vector2(0.02f, 0f),
            new Vector2(0.20f, -0.72f), new Vector2(0.17f, -0.25f), new Vector2(0.17f, 0.25f), new Vector2(0.20f, 0.72f),
            new Vector2(0.40f, -0.70f), new Vector2(0.37f, -0.22f), new Vector2(0.37f, 0.22f), new Vector2(0.40f, 0.70f),
            new Vector2(0.58f, -0.18f), new Vector2(0.60f, 0.18f),
        };
        public static readonly Role[] Roles = { Role.GK, Role.DEF, Role.DEF, Role.DEF, Role.DEF, Role.MID, Role.MID, Role.MID, Role.MID, Role.FWD, Role.FWD };
        public static readonly int[] Numbers = { 1, 2, 4, 5, 3, 7, 6, 8, 11, 9, 10 };

        public Vector3 World(float nx, float nz)
        {
            return new Vector3(attackDir * (nx * 2f * Pitch.HalfL - Pitch.HalfL), 0, nz * Pitch.HalfW * 0.88f);
        }

        public float Progress(Vector3 p) => (attackDir * p.x + Pitch.HalfL) / (2f * Pitch.HalfL);

        public Vector3 FormationTarget(Footballer f, bool attacking)
        {
            Vector3 b = match.ball.Pos;
            float bp = Progress(b);
            float nx = attacking ? f.basePos.x * 0.6f + bp * 0.45f + 0.1f
                                 : f.basePos.x * 0.7f + bp * 0.32f - 0.06f;
            switch (f.role)
            {
                case Role.DEF: nx = Mathf.Clamp(nx, 0.07f, attacking ? 0.6f : 0.45f); break;
                case Role.MID: nx = Mathf.Clamp(nx, 0.16f, 0.82f); break;
                case Role.FWD: nx = Mathf.Clamp(nx, 0.32f, 0.9f); break;
            }
            float nz = f.basePos.y * (attacking ? 1.1f : 0.7f) + (b.z / Pitch.HalfW) * 0.25f;
            Vector3 t = World(nx, Mathf.Clamp(nz, -1f, 1f));
            // forvetler ofsayta düşmemeye çalışır
            if (f.role != Role.DEF && attacking)
            {
                float line = opp.OffsideLineX();
                if (attackDir * t.x > attackDir * line - 0.6f) t.x = line - attackDir * 0.8f;
            }
            return t;
        }

        /// Bu takıma karşı ofsayt çizgisi: kendi yarı sahasındaki sondan ikinci oyuncu (x).
        public float OffsideLineX()
        {
            // c = kendi kalesine yakınlık (büyük = daha yakın). Çizgi: en büyük 2. değer.
            float c1 = float.MinValue, c2 = float.MinValue;
            foreach (var p in players)
            {
                float c = -attackDir * p.Pos.x;
                if (c > c1) { c2 = c1; c1 = c; }
                else if (c > c2) c2 = c;
            }
            float cBall = -attackDir * match.ball.Pos.x;
            float cLine = Mathf.Max(c2, 0f, cBall);   // orta çizgiyi ve topu geçemez
            return -attackDir * cLine;
        }

        public Footballer NearestTo(Vector3 p, bool includeKeeper, Footballer except = null)
        {
            Footballer best = null; float bd = float.MaxValue;
            foreach (var f in players)
            {
                if (f == except || (!includeKeeper && f.IsKeeper)) continue;
                float d = (f.Pos - p).sqrMagnitude;
                if (d < bd) { bd = d; best = f; }
            }
            return best;
        }

        // ---------------------------------------------------------------- AI

        public float teamPressUntil;   // insanın "pres iste" isteği (BASKI'yı yukarı kaydır)
        public float keeperRushUntil;  // insanın "kaleci çıkar" isteği (BASKI'yı aşağı kaydır)

        public void Tick(float dt)
        {
            var ball = match.ball;
            var owner = ball.owner;
            bool weHave = owner != null && owner.team == this;
            bool theyHave = owner != null && owner.team != this;

            // Top boşta ise: topa en hızlı ulaşacak oyuncu kovalar
            Footballer chaser = null, cover = null;
            Vector3 chasePoint = ball.Pos;
            if (!weHave)
            {
                float bestT = float.MaxValue;
                foreach (var f in players)
                {
                    if (f.IsKeeper) continue;
                    Vector3 ip = Intercept(f, out float t);
                    if (f.isControlled && human && !GameData.AutoPlay) t *= 0.85f; // insanın oyuncusu varsa ona bırak
                    if (t < bestT) { bestT = t; chaser = f; chasePoint = ip; }
                }
                if (theyHave)
                {
                    float bd = float.MaxValue;
                    foreach (var f in players)
                    {
                        if (f.IsKeeper || f == chaser) continue;
                        float d = (f.Pos - ball.Pos).sqrMagnitude;
                        if (d < bd) { bd = d; cover = f; }
                    }
                }
            }

            foreach (var f in players)
            {
                bool penKeeper = f.IsKeeper && match.penaltyShotId >= 0 && match.penaltyShotId == match.shotId && Time.time < match.penaltyCamUntil;
                if (f.isControlled && human && !GameData.AutoPlay && !penKeeper) continue;
                if (f.Busy || f.state == PState.Kicking) { f.SetMove(Vector3.zero, false); continue; }
                if (f.IsKeeper) { KeeperTick(f, dt); continue; }
                if (match.state == MatchState.Restart || match.state == MatchState.KickOff)
                {
                    if (f.HasBall) { RestartTakerTick(f); continue; }
                    f.MoveTo(match.RestartPosition(f), 0.8f);
                    continue;
                }

                if (f.HasBall) { CarrierTick(f); continue; }

                if (f == chaser)
                {
                    bool close = (f.Pos - chasePoint).magnitude < 12f || !theyHave;
                    if (theyHave && (f.Pos - owner.Pos).magnitude < 4f)
                    {
                        // yaklaşınca kaleye dönük, top sahibinin önünü kes (jockey)
                        Vector3 block = owner.Pos + (OwnGoal - owner.Pos).normalized * 1.3f;
                        f.MoveTo(block, 1f, false);
                    }
                    else f.MoveTo(chasePoint, 1f, close);
                    if (theyHave) TryTackle(f, owner);
                    continue;
                }
                if (f == cover && theyHave && Time.time < teamPressUntil && match.state == MatchState.Playing)
                {
                    // ikili baskı: ikinci oyuncu da top sahibine gider
                    f.MoveTo(owner.Pos + (OwnGoal - owner.Pos).normalized * 0.8f, 1f, true);
                    TryTackle(f, owner);
                    continue;
                }
                if (f == cover && theyHave)
                {
                    Vector3 toGoal = (OwnGoal - owner.Pos).normalized;
                    f.MoveTo(owner.Pos + toGoal * 8f, 0.9f, false);
                    continue;
                }
                if (Time.time < f.runToPassUntil && (ball.owner == null || Time.time < f.runFreeUntil))
                {
                    f.MoveTo(f.aiTarget, 1f, true);
                    continue;
                }
                Vector3 t = FormationTarget(f, weHave);
                // hücumda forvetler/kanatlar arada boşa koşu yapar
                if (weHave && f.role == Role.FWD)
                {
                    float wob = Mathf.Sin(Time.time * 0.7f + f.index * 1.9f);
                    t.z += wob * 6f;
                }
                f.MoveTo(t, 0.9f, (t - f.Pos).magnitude > 10f);
                if (!weHave) f.Face(ball.Pos - f.Pos);
            }
        }

        Vector3 Intercept(Footballer f, out float time)
        {
            var ball = match.ball;
            Vector3 p = ball.Pos, v = ball.Vel; v.y = 0;
            if (ball.owner != null) { p = ball.owner.Pos; v = ball.owner.Velocity; }
            float spd = f.sprintSpeed * 0.95f;
            for (float t = 0; t < 3f; t += 0.1f)
            {
                Vector3 bp = p + v * t * Mathf.Max(0.35f, 1f - t * 0.18f);
                bp.y = 0;
                float d = (bp - f.Pos).magnitude - 0.6f;
                if (d <= spd * t) { time = t; return bp; }
            }
            Vector3 e = p + v * 1.6f; e.y = 0;
            time = 3f + (e - f.Pos).magnitude / spd;
            return e;
        }

        void TryTackle(Footballer def, Footballer carrier)
        {
            if (carrier == null || Time.time < def.tackleReadyAt) return;
            if (GameData.SkillDemo || match.InHands(carrier)) return;   // çalım vitrini: rakip topa girmez
            float d = (def.Pos - carrier.Pos).magnitude;
            if (d > 1.5f) return;
            def.tackleReadyAt = Time.time + Random.Range(1.1f, 1.9f);
            // arkadan gelen müdahale daha zor
            Vector3 toDef = (def.Pos - carrier.Pos).normalized;
            float front = Vector3.Dot(carrier.transform.forward, toDef);
            float p = 0.2f * aiSkill / Mathf.Max(0.3f, carrier.skill) + front * 0.08f + (carrier.Speed > 7f ? -0.04f : 0.03f);
            if (carrier.isControlled && carrier.team.human) p *= 0.9f;
            match.StandingTackle(def, carrier, Random.value < p);
        }

        void RestartTakerTick(Footballer f)
        {
            float wait = match.restartType == RestartType.Penalty ? 2.2f : 1.1f;
            if (match.restartTimer < wait + (human && !GameData.AutoPlay ? 99f : 0f)) return;
            match.AiTakeRestart(f);
        }

        void CarrierTick(Footballer f)
        {
            var ball = match.ball;
            Vector3 goal = OppGoal;
            Vector3 toGoal = goal - f.Pos; toGoal.y = 0;
            float dGoal = toGoal.magnitude;
            float pressure = match.Pressure(f);

            if (Time.time - f.lastDecision > reaction)
            {
                f.lastDecision = Time.time + Random.Range(0f, 0.15f);
                // kendi ceza sahasında baskı altındaysa uzaklaştır
                if (Progress(f.Pos) < 0.16f && pressure > 0.6f) { f.Clear(); return; }

                // şut
                float angle = Mathf.Abs(Mathf.Atan2(Mathf.Abs(f.Pos.z), Mathf.Abs(goal.x - f.Pos.x))) * Mathf.Rad2Deg;
                if (dGoal < 30f && angle < 55f)
                {
                    float chance = dGoal < 14f ? 0.8f : dGoal < 20f ? 0.5f : dGoal < 25f ? 0.25f : 0.1f;
                    chance += pressure * 0.2f;
                    if (Random.value < chance)
                    {
                        float power = Mathf.Clamp01(0.55f + dGoal / 50f + Random.Range(-0.1f, 0.15f));
                        float side = -Mathf.Sign(f.Pos.z + 0.01f) * Random.Range(0.3f, 1f);
                        if (Random.value < 0.3f) side = -side;
                        f.Shoot(Mathf.Min(power, 0.9f), side);
                        return;
                    }
                }

                // pas
                var best = BestPass(f, out float score, out bool through, out bool lofted);
                float dribbleValue = (1f - pressure) * 1.0f + (dGoal < 35f ? 0.3f : 0f);
                float held = Time.time - f.receivedAt;
                bool wantPass = pressure > 0.62f
                                || (score > dribbleValue + 0.9f && held > 0.6f)
                                || (held > 2.5f && score > 0.5f && Random.value < 0.25f);
                if (best != null && wantPass)
                {
                    f.PassTo(best, through, lofted);
                    return;
                }
            }

            // dripling: kaleye doğru, rakiplerden kaçarak
            Vector3 dir = toGoal.normalized;
            if (dGoal > 30f) dir = (dir + new Vector3(0, 0, -f.Pos.z / Pitch.HalfW) * 0.2f).normalized;
            Vector3 baseDir = dir;
            Vector3 perp = new Vector3(-baseDir.z, 0, baseDir.x);
            foreach (var o in opp.players)
            {
                Vector3 to = o.Pos - f.Pos; to.y = 0;
                float d = to.magnitude;
                if (d < 7f && d > 0.01f && Vector3.Dot(to / d, baseDir) > 0.3f)
                {
                    float lat = Vector3.Dot(to, perp);
                    dir -= perp * Mathf.Sign(lat + 0.01f) * (7f - d) / 7f * 1.2f; // rakibin yanından geç
                }
            }
            if (Mathf.Abs(f.Pos.z) > Pitch.HalfW - 3f) dir.z -= Mathf.Sign(f.Pos.z) * 0.8f;
            dir.y = 0;
            f.SetMove(dir.normalized, pressure < 0.8f && dGoal > 10f);
        }

        public Footballer BestPass(Footballer from, out float bestScore, out bool through, out bool lofted, Vector3? prefer = null)
        {
            Footballer best = null; bestScore = float.MinValue; through = false; lofted = false;
            float fromProg = Progress(from.Pos);
            float offLine = opp.OffsideLineX();
            foreach (var m in players)
            {
                if (m == from) continue;
                Vector3 to = m.Pos - from.Pos; to.y = 0;
                float d = to.magnitude;
                if (d < 4f || d > 45f) continue;
                if (m.IsKeeper && fromProg > 0.3f) continue;
                float prog = (Progress(m.Pos) - fromProg) * 2f * Pitch.HalfL;
                float open = 99f; float block = 99f;
                foreach (var o in opp.players)
                {
                    open = Mathf.Min(open, (o.Pos - m.Pos).magnitude);
                    Vector3 ao = o.Pos - from.Pos; ao.y = 0;
                    float proj = Vector3.Dot(ao, to / d);
                    if (proj > 1f && proj < d - 0.5f)
                    {
                        float lat = (ao - to / d * proj).magnitude;
                        block = Mathf.Min(block, lat);
                    }
                }
                bool offside = attackDir * m.Pos.x > attackDir * offLine + 0.3f && attackDir * m.Pos.x > 0;
                if (offside) continue;
                float s = prog * 0.12f + Mathf.Min(open, 9f) * 0.2f - Mathf.Abs(d - 16f) * 0.03f + (Progress(m.Pos) > 0.7f ? 0.6f : 0f);
                if (prog < -2f) s -= 0.8f;                 // geri pas istenmez
                if (m == from.lastPasser && Time.time - from.receivedAt < 3f) s -= 1.5f; // paslaşma döngüsü olmasın
                bool lob = false;
                if (block < 1.8f)
                {
                    if (d > 18f) { lob = true; s -= 0.6f; }
                    else s -= 3f;
                }
                if (prefer.HasValue)
                {
                    float c = Vector3.Dot(prefer.Value.normalized, to / d);
                    s += c * 3f;
                    if (c < 0.2f) s -= 5f;
                }
                bool thr = false;
                if (m.role != Role.DEF && prog > 3f && open > 3f)
                {
                    Vector3 lead = m.Pos + AttackVec * 7f;
                    bool space = true;
                    foreach (var o in opp.players) if ((o.Pos - lead).magnitude < 4f && !o.IsKeeper) { space = false; break; }
                    if (space && attackDir * lead.x < Pitch.HalfL - 4f) { thr = true; s += 0.7f; }
                }
                if (s > bestScore) { bestScore = s; best = m; through = thr; lofted = lob; }
            }
            return best;
        }

        // --------------------------------------------------------- Kaleci

        int lastShotSeen = -1;
        public bool keeperWillSave;

        void KeeperTick(Footballer k, float dt)
        {
            var ball = match.ball;
            Vector3 g = OwnGoal;
            if (k.HasBall)
            {
                if (k.state != PState.Holding) k.SetState(PState.Holding, 99f);
                k.Face(AttackVec);
                if (match.state == MatchState.Playing && match.holdTimer > 1.4f)
                {
                    var best = BestPass(k, out float sc, out bool thr, out bool lob);
                    if (best != null && sc > 0.8f && (best.Pos - k.Pos).magnitude < 30f) k.PassTo(best, false, lob);
                    else k.Clear();
                }
                else if (match.state == MatchState.Restart && match.restartTimer > 1.2f && !(human && !GameData.AutoPlay && k.isControlled))
                {
                    match.AiTakeRestart(k);
                }
                return;
            }

            Vector3 bp = ball.Pos;
            Vector3 v = ball.Vel;
            // şut geliyor mu?
            if (ball.owner == null && attackDir * v.x < -5f)
            {
                float t = (g.x - bp.x) / v.x;
                if (t > 0f && t < 1.6f)
                {
                    float z = bp.z + v.z * t;
                    float y = bp.y + v.y * t - 4.9f * t * t;
                    if (Mathf.Abs(z) < Pitch.GoalHalfW + 1.2f && y < Pitch.GoalH + 0.6f)
                    {
                        if (match.penaltyShotId == match.shotId && match.penaltyShotId >= 0)
                        {
                            // penaltı: kaleci önceden seçtiği yöne atlar
                            lastShotSeen = match.shotId;
                            if (k.state == PState.Normal && match.penaltyDive != 0)
                            {
                                Vector3 pt = new Vector3(g.x + attackDir * 0.4f, 0, match.penaltyDive * (Pitch.GoalHalfW - 0.9f));
                                k.Dive(pt - k.Pos, 7.5f);
                            }
                            return;
                        }
                        if (lastShotSeen != match.shotId)
                        {
                            lastShotSeen = match.shotId;
                            float sp = v.magnitude;
                            float lateral = Mathf.Abs(z - k.Pos.z);
                            float p = 0.55f + aiSkill * 0.4f - Mathf.Max(0, sp - 16f) * 0.022f - lateral * 0.07f - Mathf.Max(0, y - 1.8f) * 0.15f;
                            keeperWillSave = Random.value < Mathf.Clamp(p, 0.12f, 0.94f);
                        }
                        Vector3 target = new Vector3(g.x + attackDir * 0.5f, 0, Mathf.Clamp(z, -Pitch.GoalHalfW, Pitch.GoalHalfW));
                        float need = (target - k.Pos).magnitude;
                        if (keeperWillSave && need > 1.1f && t < 0.55f && k.state == PState.Normal)
                            k.Dive(target - k.Pos, Mathf.Min(need / Mathf.Max(t, 0.15f), 8.5f));
                        else
                            k.MoveTo(target, 1f, true);
                        return;
                    }
                }
            }

            // insan "kaleci çık" dedi: topa / top sahibine koş
            if (Time.time < keeperRushUntil && (ball.owner == null || ball.owner.team != this) && match.state == MatchState.Playing)
            {
                Vector3 tgt = ball.owner != null ? ball.owner.Pos : bp;
                k.MoveTo(tgt, 1f, true);
                if (ball.owner != null) TryTackle(k, ball.owner);
                return;
            }
            // top ceza sahasında boşta ve kaleci en yakınsa çık
            bool inBox = attackDir * bp.x < -Pitch.HalfL + Pitch.BoxDepth && Mathf.Abs(bp.z) < Pitch.BoxHalfW;
            if (inBox && (ball.owner == null || ball.owner.team != this))
            {
                var nearestOwn = NearestTo(bp, true);
                var nearestOpp = opp.NearestTo(bp, false);
                float dk = (k.Pos - bp).magnitude;
                if ((nearestOwn == k || dk < 6f) && (nearestOpp == null || dk < (nearestOpp.Pos - bp).magnitude + 1.5f) && ball.Vel.magnitude < 14f)
                {
                    k.MoveTo(bp, 1f, true);
                    return;
                }
            }

            // açı kapatma
            Vector3 toBall = bp - g; toBall.y = 0;
            float dist = toBall.magnitude;
            float off = Mathf.Lerp(0.8f, 5f, Mathf.InverseLerp(40f, 10f, dist));
            if (dist > 45f) off = 1.5f;
            Vector3 pos = g + toBall.normalized * off;
            pos.z = Mathf.Clamp(pos.z, -Pitch.GoalHalfW - 0.5f, Pitch.GoalHalfW + 0.5f);
            k.MoveTo(pos, 0.8f, false);
            k.Face(bp - k.Pos);
        }
    }
}
