using System.Collections.Generic;
using UnityEngine;

namespace GolGecesi
{
    public enum MatchState { KickOff, Playing, Restart, Goal, HalfTime, FullTime }
    public enum RestartType { KickOff, ThrowIn, Corner, GoalKick, FreeKick, Penalty }

    /// Maç yöneticisi: oyuncuları oluşturur, kuralları, süreyi, skoru ve topla etkileşimi yönetir.
    /// Online/yerel insan oyuncu yuvası.
    public struct HumanSlot { public int side, slot; public bool local; public PadState pad; }

    public partial class Match : MonoBehaviour
    {
        public Team[] teams = new Team[2];
        public Ball ball;
        public GameAudio snd;
        public HumanControl humanControl;               // bu cihazın oyuncusu (yoksa null)
        public readonly List<HumanControl> humans = new List<HumanControl>();
        public PadState localPad = new PadState();
        public bool replica;            // online istemci: kendisi simüle etmez, ev sahibinin karelerini gösterir
        public bool online;
        public Team LocalTeam => humanControl != null ? humanControl.team : teams[0];
        public Footballer LocalControlled => humanControl?.controlled;
        public MatchState state = MatchState.KickOff;
        public int[] score = new int[2];
        public float clock;            // oyun saniyesi (0..5400)
        public int half = 1;
        public int shotId;
        // istatistik
        public int[] shots = new int[2], passes = new int[2], tackles = new int[2], saves = new int[2];
        public float[] possession = new float[2];
        public float[] zone = new float[5];
        public float restartTimer, holdTimer, stateTimer;
        public RestartType restartType;
        public Team restartTeam;
        public Vector3 restartPos;
        public bool paused;
        public string lastEvent = "";
        public float lastEventTime = -10f;
        public System.Action<string, float> OnMessage;  // metin, süre
        public System.Action OnFullTime;
        public System.Action PreTick;                    // online ev sahibi: uzak girdileri işler
        public System.Action<string, float> OnSayNet;    // online ev sahibi: yazıyı istemcilere yollar

        float gameRate;                 // oyun sn / gerçek sn
        int kickoffSide;
        Footballer lastHolder;

        public static Match Current;

        public void Setup(TeamInfo home, TeamInfo away, Ball b, GameAudio au, List<HumanSlot> slots = null, bool replicaMode = false)
        {
            replica = replicaMode;
            online = slots != null;
            if (slots == null)
            {
                slots = new List<HumanSlot>();
                if (!GameData.AutoPlay) slots.Add(new HumanSlot { side = 0, slot = 0, local = true });
            }
            Current = this;
            ball = b; snd = au;
            float diff = GameData.Diff == Difficulty.Kolay ? 0.35f : GameData.Diff == Difficulty.Orta ? 0.6f : 0.85f;
            for (int s = 0; s < 2; s++)
            {
                var t = new Team { match = this, info = s == 0 ? home : away, side = s, attackDir = s == 0 ? 1 : -1 };
                t.human = slots.Exists(h => h.side == s);
                t.aiSkill = t.human ? 0.6f : Mathf.Clamp01(diff + (t.info.rating - 0.6f));
                if (GameData.AutoPlay) t.aiSkill = 0.6f + (t.info.rating - 0.6f);
                t.reaction = Mathf.Lerp(0.55f, 0.18f, t.aiSkill);
                teams[s] = t;
                for (int i = 0; i < 11; i++)
                {
                    var go = new GameObject($"{t.info.shortName}_{Team.Numbers[i]}");
                    go.transform.SetParent(transform);
                    var f = go.AddComponent<Footballer>();
                    f.match = this; f.team = t; f.index = i; f.number = Team.Numbers[i];
                    f.role = Team.Roles[i]; f.basePos = Team.Formation[i];
                    f.displayName = GameData.PlayerName(System.Array.FindIndex(GameData.Teams, x => x.name == t.info.name), f.number);
                    f.skill = Mathf.Clamp01(t.aiSkill * 0.6f + 0.3f + Random.Range(-0.08f, 0.08f));
                    float pace = Random.Range(-0.4f, 0.5f) + (f.role == Role.FWD ? 0.35f : 0f) + (f.role == Role.DEF ? -0.15f : 0f);
                    f.runSpeed += pace * 0.6f; f.sprintSpeed += pace;
                    if (!t.human && t.aiSkill < 0.45f) { f.sprintSpeed -= 0.5f; f.runSpeed -= 0.3f; }
                    f.body = FootballerBody.Build(go, t.info, f.IsKeeper, f.number);
                    t.players.Add(f);
                    if (f.IsKeeper) t.keeper = f;
                }
            }
            gameRate = 5400f / (GameData.MatchMinutes * 60f);
            foreach (var h in slots)
            {
                var hc = new HumanControl(this, teams[h.side], h.local ? localPad : (h.pad ?? new PadState()), h.slot) { isLocal = h.local };
                humans.Add(hc);
                if (h.local) humanControl = hc;
            }
            if (replica) { ball.rb.isKinematic = true; ball.rb.interpolation = RigidbodyInterpolation.None; return; }
            ball.rb.isKinematic = false; ball.rb.interpolation = RigidbodyInterpolation.Interpolate;
            Ball.OnKick += OnBallKick;
            StartKickOff(0);
        }

        void OnDestroy()
        {
            Ball.OnKick -= OnBallKick;
            if (Current == this) Current = null;
        }

        void OnBallKick(Footballer by, float speed)
        {
            snd?.Play(GameAudio.Clip.Kick, Mathf.Clamp01(speed / 25f) * 0.9f + 0.1f);
        }

        // ------------------------------------------------------------ Döngü

        void Update()
        {
            if (replica) return;
            float dt = Mathf.Min(Time.deltaTime, 0.05f);
            if (paused) return;
            if (replaying) { ReplayTick(dt); return; }
            stateTimer += dt;

            switch (state)
            {
                case MatchState.Playing:
                    if (shootout) { ShootoutWatch(); break; }
                    clock += dt * gameRate;
                    if (StoppageOver(false)) { if (half == 1) EndHalf(); else EndMatch(); return; }
                    break;
                case MatchState.KickOff:
                case MatchState.Restart:
                    // uzatma bitti ve top dışarı çıktı / gol oldu: düdük
                    if (!shootout && StoppageOver(true)) { if (half == 1) EndHalf(); else EndMatch(); return; }
                    restartTimer += dt;
                    if (ball.owner == null) { state = MatchState.Playing; stateTimer = 0; }
                    break;
                case MatchState.Goal:
                    if (goldenGoal && stateTimer > 3.5f) { EndMatch(); return; }
                    if (replayPending && stateTimer > 1.6f) { StartReplay(); if (replaying) return; }
                    if (stateTimer > 4.2f) { foreach (var t in teams) foreach (var p in t.players) p.Celebrate(false); StartKickOff(kickoffSide); }
                    break;
                case MatchState.HalfTime:
                    if (shootout) { if (stateTimer > soPause) NextShootoutKick(); }
                    else if (half >= 2) { if (stateTimer > 3.5f) { half = 3; ResetStoppage(); StartKickOff(Random.Range(0, 2)); } }
                    else if (stateTimer > 3.5f) StartSecondHalf();
                    break;
                case MatchState.FullTime:
                    break;
            }

            if (ball.owner != null && ball.owner == lastHolder) holdTimer += dt; else holdTimer = 0;
            if (ball.owner != null && state == MatchState.Playing) possession[ball.owner.team.side] += dt;
            if (state == MatchState.Playing) zone[Mathf.Clamp((int)((ball.Pos.x + Pitch.HalfL) / (2f * Pitch.HalfL) * 5f), 0, 4)] += dt;
            lastHolder = ball.owner;

            PreTick?.Invoke();
            if (humanControl != null) { PadState.ReadLocal(out var mv, out int mask); localPad.Set(mv, mask); localPad.gests.AddRange(PadState.LocalGests); }
            foreach (var h in humans) h.Tick(dt);
            if (state != MatchState.Goal && state != MatchState.HalfTime && state != MatchState.FullTime)
            {
                teams[0].Tick(dt);
                teams[1].Tick(dt);
            }
            else
            {
                foreach (var t in teams) foreach (var p in t.players)
                    if (p.state != PState.Celebrating) p.SetMove(Vector3.zero, false);
            }
            foreach (var t in teams) foreach (var p in t.players) p.Step(dt);
            Separate();
            if (state == MatchState.Playing) KeeperHandsRule();
            if ((state == MatchState.KickOff || state == MatchState.Restart) && ball.owner != null) EnforceRestartRules();
            if (state == MatchState.Playing) BallInteractions();
            if (state == MatchState.Playing && stateTimer > 0.25f) CheckBallOut();
            Record();
        }

        /// IFAB mesafeleri (otomatik): duran top kullanılana kadar rakip, insan yönetse bile yaklaşamaz.
        ///  santra: herkes kendi yarısında, rakip orta yuvarlağın dışında (9,15 m)
        ///  korner: rakip toptan en az 9,15 m · taç: rakip en az 2 m · kale vuruşu: rakip ceza sahası dışında
        public const float IfabDist = 9.15f;
        void EnforceRestartRules()
        {
            foreach (var t in teams)
                foreach (var p in t.players)
                {
                    if (p == ball.owner) continue;
                    Vector3 q = p.Pos; Vector3 q0 = q;
                    bool opp = t != restartTeam;
                    if (state == MatchState.Restart && restartType == RestartType.Penalty)
                    {
                        float gx = restartTeam.attackDir * Pitch.HalfL;   // savunan kalenin çizgisi
                        if (opp && p.IsKeeper)
                        {
                            q.x = gx - restartTeam.attackDir * 0.3f;          // kaleci çizgide
                            q.z = Mathf.Clamp(q.z, -Pitch.GoalHalfW + 0.3f, Pitch.GoalHalfW - 0.3f);
                        }
                        else
                        {
                            float edge = gx - restartTeam.attackDir * (Pitch.BoxDepth + 1f);
                            if ((q.x - edge) * restartTeam.attackDir > 0) q.x = edge;   // ceza sahası dışı
                            q = OutsideCircle(q, restartPos, IfabDist + 0.15f);
                        }
                    }
                    else if (state == MatchState.KickOff)
                    {
                        // kendi yarı sahası (santrayı kullanan ikinci oyuncu çizgide durabilir)
                        float own = q.x * t.attackDir;
                        if (own > -0.2f) q.x = -t.attackDir * 0.2f;
                        if (opp) q = OutsideCircle(q, Vector3.zero, IfabDist + 0.15f);
                    }
                    else if (opp)
                    {
                        switch (restartType)
                        {
                            case RestartType.Corner:
                            case RestartType.FreeKick: q = OutsideCircle(q, restartPos, IfabDist + 0.15f); break;
                            case RestartType.ThrowIn: q = OutsideCircle(q, restartPos, 2.1f); break;
                            case RestartType.GoalKick:
                            {
                                // savunan takımın ceza sahası = kale vuruşunu kullanan takımın kendi ceza sahası
                                float gx = -restartTeam.attackDir * Pitch.HalfL;
                                float inner = gx + restartTeam.attackDir * (Pitch.BoxDepth + 0.6f);
                                bool inside = (q.x - inner) * restartTeam.attackDir < 0 && Mathf.Abs(q.z) < Pitch.BoxHalfW + 0.6f;
                                if (inside) q.x = inner;
                                break;
                            }
                        }
                    }
                    if ((q - q0).sqrMagnitude > 1e-6f)
                    {
                        p.transform.position = new Vector3(q.x, q0.y, q.z);
                        Vector3 v = p.Velocity; Vector3 push = (q - q0).normalized;
                        float into = Vector3.Dot(v, -push);
                        if (into > 0) p.Velocity = v + push * into; // içeri doğru hızı sil
                    }
                }
        }

        static Vector3 OutsideCircle(Vector3 q, Vector3 c, float r)
        {
            Vector3 d = q - c; d.y = 0;
            float m = d.magnitude;
            if (m >= r) return q;
            if (m < 0.01f) d = Vector3.forward; else d /= m;
            Vector3 o = c + d * r; o.y = q.y;
            return o;
        }

        void Separate()
        {
            var all = AllPlayers;
            for (int i = 0; i < all.Count; i++)
                for (int j = i + 1; j < all.Count; j++)
                {
                    Vector3 d = all[j].Pos - all[i].Pos; d.y = 0;
                    float m = d.magnitude;
                    if (m < 0.75f && m > 0.0001f)
                    {
                        Vector3 push = d / m * (0.75f - m) * 0.5f;
                        if (all[i].state != PState.Holding) all[i].transform.position -= push;
                        if (all[j].state != PState.Holding) all[j].transform.position += push;
                    }
                }
        }

        List<Footballer> _all;
        public List<Footballer> AllPlayers
        {
            get
            {
                if (_all == null) { _all = new List<Footballer>(teams[0].players); _all.AddRange(teams[1].players); }
                return _all;
            }
        }

        public float Pressure(Footballer f)
        {
            float best = 99f;
            foreach (var o in f.team.opp.players) best = Mathf.Min(best, (o.Pos - f.Pos).magnitude);
            return Mathf.Clamp01(1f - (best - 0.9f) / 3f);
        }

        // ---------------------------------------------------- Top etkileşimi

        void BallInteractions()
        {
            Vector3 bp = ball.Pos;
            if (ball.owner == null)
            {
                // kaleci kurtarışı
                foreach (var t in teams)
                {
                    var k = t.keeper;
                    if (k.HasBall) continue;
                    Vector3 d = bp - k.Pos; d.y = 0;
                    float reach = k.state == PState.Diving ? 1.65f : 0.95f;
                    bool inOwnBox = t.attackDir * bp.x < -Pitch.HalfL + Pitch.BoxDepth && Mathf.Abs(bp.z) < Pitch.BoxHalfW;
                    if (!inOwnBox || d.magnitude > reach || bp.y > 2.6f) continue;
                    bool shotIncoming = t.attackDir * ball.Vel.x < -6f;
                    if (shotIncoming && !t.keeperWillSave) continue;
                    if (!ball.CanPickup(k) && !shotIncoming) continue;
                    float sp = ball.Vel.magnitude;
                    if (sp < 17f || Random.value < 0.25f)
                    {
                        ball.SetOwner(k);
                        k.SetState(PState.Holding, 99f);
                        if (shotIncoming) { Say("Kaleci topu kucakladı!", 1.6f); saves[t.side]++; }
                        snd?.Play(GameAudio.Clip.Catch, 0.8f);
                    }
                    else
                    {
                        Vector3 v = ball.Vel;
                        Vector3 nv = new Vector3(-v.x * 0.3f, Mathf.Abs(v.y) * 0.4f + 3f, v.z * 0.4f + Random.Range(-7f, 7f));
                        ball.Kick(k, nv);
                        Say("Kaleci çeldi!", 1.6f);
                        saves[t.side]++;
                    }
                    t.keeperWillSave = false;
                    return;
                }

                // kayarak müdahale boştaki topa
                foreach (var p in AllPlayers)
                {
                    if (!p.IsSlideActive) continue;
                    Vector3 d = bp - p.Pos; d.y = 0;
                    if (d.magnitude < 1.2f && bp.y < 0.6f)
                    {
                        ball.Kick(p, p.transform.forward * 7f + Vector3.up * 1.5f);
                        return;
                    }
                }

                // kontrol (ayakla)
                Footballer best = null; float bd = 0.85f;
                foreach (var p in AllPlayers)
                {
                    if (p.Busy || p.IsKeeper && p.HasBall) continue;
                    Vector3 d = bp - p.Pos; d.y = 0;
                    float m = d.magnitude;
                    if (m < bd && bp.y < 1.1f && ball.CanPickup(p)) { bd = m; best = p; }
                }
                if (best != null)
                {
                    bool keeperHands = best.IsKeeper && best.team.attackDir * bp.x < -Pitch.HalfL + Pitch.BoxDepth && Mathf.Abs(bp.z) < Pitch.BoxHalfW
                                       && !(ball.lastTouch != null && ball.lastTouch.team == best.team);
                    ball.SetOwner(best);
                    best.receivedAt = Time.time;
                    best.lastDecision = Time.time + Random.Range(0.15f, 0.45f); // ilk dokunuş: hemen karar verme
                    if (keeperHands) best.SetState(PState.Holding, 99f);
                }
                else
                {
                    // kafa vuruşu: top 1.3-2.5 m yükseklikte, oyuncunun üstünde
                    foreach (var p in AllPlayers)
                    {
                        if (p.Busy || p.state == PState.Kicking) continue;
                        Vector3 d = bp - p.Pos; d.y = 0;
                        if (d.magnitude < 0.7f && bp.y > 1.3f && bp.y < 2.5f && ball.CanPickup(p))
                        {
                            Header(p);
                            return;
                        }
                    }
                }
            }
            else
            {
                var owner = ball.owner;
                if (InHands(owner)) return;
                foreach (var p in owner.team.opp.players)
                {
                    if (!p.IsSlideActive) continue;
                    Vector3 d = bp - p.Pos; d.y = 0;
                    if (d.magnitude < 1.25f)
                    {
                        owner.Stun(0.9f);
                        owner.SetState(PState.Down, 0.8f);
                        // arkadan ya da topa değil adama giden kayma: faul
                        bool behind = Vector3.Dot(owner.transform.forward, p.transform.forward) > 0.35f;
                        if (Random.value < (behind ? 0.6f : 0.12f)) { snd?.Play(GameAudio.Clip.Tackle, 0.8f); Foul(p, owner); return; }
                        ball.Kick(p, p.transform.forward * 6f + Vector3.up * 1f);
                        snd?.Play(GameAudio.Clip.Tackle, 0.8f);
                        return;
                    }
                }
            }
        }

        void Header(Footballer p)
        {
            var t = p.team;
            Vector3 dir;
            bool nearGoal = (t.OppGoal - p.Pos).magnitude < 20f;
            if (nearGoal)
            {
                Vector3 aim = t.OppGoal + new Vector3(0, 0, Random.Range(-3f, 3f));
                dir = (aim - p.Pos).normalized * 14f + Vector3.up * Random.Range(-1f, 2.5f);
                OnShot(p);
            }
            else
            {
                Vector3 v = -ball.Vel; v.y = 0;
                dir = (v.normalized + t.AttackVec * 0.8f).normalized * 10f + Vector3.up * 3f;
            }
            p.body?.Header();
            ball.Kick(p, dir);
        }

        /// Kaleci topu elinde tutuyor: kimse müdahale edemez, top gol olamaz (IFAB 12).
        public bool InHands(Footballer f) => f != null && f.IsKeeper && f.state == PState.Holding && f.HasBall;

        /// Kaleci topu elindeyken rakipler 4 m'den fazla yaklaşamaz; kaleci de çizginin önünde kalır.
        public const float KeeperSpace = 4f;
        void KeeperHandsRule()
        {
            var k = ball.owner;
            if (!InHands(k)) return;
            Vector3 kp = k.transform.position;
            float lim = Pitch.HalfL - 0.8f;
            if (Mathf.Abs(kp.x) > lim) { kp.x = Mathf.Sign(kp.x) * lim; k.transform.position = kp; }
            foreach (var o in k.team.opp.players)
            {
                Vector3 d = o.Pos - kp; d.y = 0;
                float m = d.magnitude;
                if (m >= KeeperSpace) continue;
                Vector3 dir = m > 0.01f ? d / m : -k.team.OwnGoal.normalized;
                Vector3 np = kp + dir * KeeperSpace; np.y = o.transform.position.y;
                o.transform.position = np;
                if (Vector3.Dot(o.Velocity, -dir) > 0) o.Velocity -= dir * Vector3.Dot(o.Velocity, dir);
            }
        }

        public void StandingTackle(Footballer def, Footballer carrier, bool success)
        {
            if (InHands(carrier)) return;
            if (success)
            {
                carrier.Stun(0.7f);
                tackles[def.team.side]++;
                if (Random.value < 0.55f) ball.SetOwner(def);
                else ball.Kick(def, (def.transform.forward + Random.insideUnitSphere * 0.5f).normalized * 5f);
                snd?.Play(GameAudio.Clip.Tackle, 0.6f);
            }
            else
            {
                def.Stun(0.55f);
                if (Random.value < 0.07f) Foul(def, carrier);
            }
        }

        /// Omuz müdahalesi (savunmada BASKI'ya çift dokunma): yakındaki top sahibine omuz ver.
        public void ShoulderCharge(Footballer def, Footballer carrier)
        {
            if (carrier == null || Time.time < def.tackleReadyAt || InHands(carrier)) return;
            if ((carrier.Pos - def.Pos).magnitude > 1.8f) return;
            GameData.T("omuz müdahalesi");
            def.tackleReadyAt = Time.time + 1f;
            def.body?.Feint(Mathf.Sign(Vector3.Dot(carrier.Pos - def.Pos, def.transform.right)));
            float p = 0.45f * def.skill / Mathf.Max(0.3f, carrier.skill) + (def.Speed > carrier.Speed ? 0.1f : 0f);
            if (carrier.Evading) p *= 0.4f;
            if (Random.value < p)
            {
                carrier.Stun(0.8f);
                Vector3 v = (def.transform.forward + (carrier.Pos - def.Pos).normalized) * 3.5f;
                ball.Kick(def, new Vector3(v.x, 0.3f, v.z));
                tackles[def.team.side]++;
                snd?.Play(GameAudio.Clip.Tackle, 0.6f);
            }
            else
            {
                def.Stun(0.5f);
                if (Random.value < 0.15f) Foul(def, carrier);
            }
        }

        // ---------------------------------------------------- Faul / serbest vuruş / penaltı
        public int[] fouls = new int[2];
        public int penaltyDive = 99;        // kalecinin seçimi: -1/0/+1 (dünya z yönü), 99 = seçilmedi
        public bool penaltyDiveHigh;
        public int penaltyShotId = -1;
        public float penaltyCamUntil;

        public void Foul(Footballer offender, Footballer victim)
        {
            if (state != MatchState.Playing) return;
            fouls[offender.team.side]++;
            GameData.T("faul " + offender.team.side);
            snd?.Play(GameAudio.Clip.Whistle, 0.7f);
            Team t = victim.team;
            Vector3 spot = victim.Pos; spot.y = 0;
            float gx = t.attackDir * Pitch.HalfL;
            bool inBox = (gx - spot.x) * t.attackDir < Pitch.BoxDepth && Mathf.Abs(spot.z) < Pitch.BoxHalfW;
            if (inBox)
            {
                Say("PENALTI!", 2.2f);
                BeginRestart(RestartType.Penalty, t, new Vector3(gx - t.attackDir * 11f, 0, 0));
            }
            else
            {
                Say("Faul — serbest vuruş", 1.8f);
                spot.x = Mathf.Clamp(spot.x, -Pitch.HalfL + 1f, Pitch.HalfL - 1f);
                spot.z = Mathf.Clamp(spot.z, -Pitch.HalfW + 1f, Pitch.HalfW - 1f);
                BeginRestart(RestartType.FreeKick, t, spot);
            }
        }

        /// Penaltı vuruşu (insan ya da yapay zekâ). side: -1..1 (dünya z), high: üst köşe
        public void TakePenalty(Footballer f, float side, bool high, float power)
        {
            if (penaltyDive == 99) penaltyDive = Random.Range(-1, 2);    // kaleci yapay zekâsı tahmin eder
            float ty = high ? 1.9f : 0.45f;
            f.Shoot(Mathf.Clamp(power, 0.55f, 0.9f), side, ty, ShotKind.Placed);
            penaltyShotId = shotId;
            penaltyCamUntil = Time.time + 2.6f;
            var k = restartTeam.opp;
            int shotSide = Mathf.Abs(side) < 0.3f ? 0 : (int)Mathf.Sign(side);
            float pSave = shotSide == penaltyDive ? (shotSide == 0 ? 0.85f : high == penaltyDiveHigh ? 0.75f : 0.4f) : 0.03f;
            if (high && shotSide != 0) pSave *= 0.8f;
            k.keeperWillSave = Random.value < pSave;
            GameData.T($"penaltı yön={side:0.00} yüksek={high} kaleci={penaltyDive}/{penaltyDiveHigh} kurtarır={k.keeperWillSave}");
        }

        // ------------------------------------------------------- Kurallar

        void CheckBallOut()
        {
            Vector3 p = ball.Pos;
            if (InHands(ball.owner)) return;   // kalecinin elindeki top gol / aut olmaz
            if (shootout)
            {
                if (!soLive || Mathf.Abs(p.x) <= Pitch.HalfL + Ball.Radius && Mathf.Abs(p.z) <= Pitch.HalfW + Ball.Radius) return;
                ShootoutResult(Mathf.Abs(p.x) > Pitch.HalfL && Mathf.Abs(p.z) < Pitch.GoalHalfW && p.y < Pitch.GoalH);
                return;
            }
            if (Mathf.Abs(p.x) > Pitch.HalfL + Ball.Radius)
            {
                int end = p.x > 0 ? 1 : -1;
                Team attacking = teams[0].attackDir == end ? teams[0] : teams[1];
                Team defending = attacking.opp;
                if (Mathf.Abs(p.z) < Pitch.GoalHalfW && p.y < Pitch.GoalH) { GoalScored(attacking); return; }
                bool defTouched = ball.lastTouch != null && ball.lastTouch.team == defending;
                if (defTouched)
                {
                    Vector3 c = new Vector3(end * (Pitch.HalfL - 0.3f), 0, Mathf.Sign(p.z) * (Pitch.HalfW - 0.3f));
                    BeginRestart(RestartType.Corner, attacking, c);
                    Say("Korner", 1.5f);
                }
                else
                {
                    Vector3 g = new Vector3(end * (Pitch.HalfL - 5.5f), 0, Mathf.Sign(p.z) * 4f);
                    BeginRestart(RestartType.GoalKick, defending, g);
                    Say("Kale vuruşu", 1.5f);
                }
                return;
            }
            if (Mathf.Abs(p.z) > Pitch.HalfW + Ball.Radius)
            {
                Team to = ball.lastTouch != null ? ball.lastTouch.team.opp : teams[0];
                Vector3 tp = new Vector3(Mathf.Clamp(p.x, -Pitch.HalfL + 1f, Pitch.HalfL - 1f), 0, Mathf.Sign(p.z) * (Pitch.HalfW - 0.2f));
                BeginRestart(RestartType.ThrowIn, to, tp);
                Say("Taç", 1.2f);
            }
        }

        /// Gol listesi (maç sonu ekranı): dakika, takım, atan
        public readonly List<(int min, int side, string who)> goals = new List<(int, int, string)>();

        void GoalScored(Team t)
        {
            score[t.side]++;
            {
                var sc = ball.lastTouch;
                goals.Add((Mathf.Min(Mathf.FloorToInt(clock / 60f) + 1, half == 1 ? 45 : half == 2 ? 90 : 120), t.side,
                    sc != null && sc.team == t ? sc.displayName : (sc != null ? sc.displayName + " (k.k.)" : "?")));
            }
            goalAt = Time.time;
            if (!goldenGoal && !shootout && GameData.Replay && !replica) replayPending = true;
            state = MatchState.Goal; stateTimer = 0;
            kickoffSide = t.opp.side;
            var scorer = ball.lastTouch;
            string who = scorer != null && scorer.team == t ? scorer.displayName : "Kendi kalesine";
            Say($"GOL!\n{t.info.name}\n<size=40>{who}</size>", 4f);
            snd?.Play(GameAudio.Clip.Goal, 1f);
            snd?.Crowd(1f);
            foreach (var p in t.players) if (!p.IsKeeper) p.Celebrate(true);
            if (scorer != null && scorer.team == t) scorer.body?.CelebrateBig();
            ball.BlockPickup(5f);
        }

        // ------------------------------------------------- Uzatma dakikaları
        public int addedMin;            // gösterilen uzatma (dk)
        float expiredAt = -1f;          // uzatma süresi dolduğu an (gerçek zaman)
        Team stoppageAttacker;

        /// Süre (+uzatma) dolunca hakem atak bitene kadar bekler: top dışarı çıkınca, gol olunca,
        /// top rakibe geçince ya da atak geri dönünce düdük. En çok 15 sn bekler.
        bool StoppageOver(bool deadBall)
        {
            float limit = half == 1 ? 2700f : half == 2 ? 5400f : 7200f;
            if (addedMin == 0 && clock >= limit - 50f)
            {
                addedMin = half == 1 ? Random.Range(1, 4) : half == 2 ? Random.Range(2, 6) : 1;
                Say($"UZATMA +{addedMin}", 2.5f);
            }
            if (addedMin == 0 || clock < limit + addedMin * 60f) return false;
            if (deadBall) return true;
            if (expiredAt < 0f)
            {
                expiredAt = Time.time;
                stoppageAttacker = AttackingTeam();
                if (stoppageAttacker != null) Say("Atak sürüyor…", 1.5f);
            }
            var t = stoppageAttacker;
            if (t == null || Time.time - expiredAt > 15f) return true;
            Team holder = ball.owner != null ? ball.owner.team : ball.lastTouch != null ? ball.lastTouch.team : null;
            return holder != t || t.Progress(ball.Pos) < 0.45f;
        }

        Team AttackingTeam()
        {
            Team holder = ball.owner != null ? ball.owner.team : ball.lastTouch != null ? ball.lastTouch.team : null;
            if (holder == null) return null;
            return holder.Progress(ball.Pos) > 0.55f ? holder : null;
        }

        void ResetStoppage() { addedMin = 0; expiredAt = -1f; stoppageAttacker = null; }

        void EndHalf()
        {
            ResetStoppage();
            state = MatchState.HalfTime; stateTimer = 0; clock = 2700f;
            snd?.Play(GameAudio.Clip.Whistle, 1f);
            Say("DEVRE ARASI", 3.5f);
            ball.SetOwner(null);
        }

        void StartSecondHalf()
        {
            half = 2;
            foreach (var t in teams) t.attackDir = -t.attackDir;
            StartKickOff(1);
        }

        // ------------------------------------------------ Beraberlik: altın gol / seri penaltı
        public bool goldenGoal, shootout;
        public int[] soGoals = new int[2], soKicks = new int[2];
        int soTurn; bool soLive; float soShotAt, soPause = 2f; Footballer soShooter;
        public string ShootoutText => $"Penaltılar  {teams[0].info.shortName} {soGoals[0]} - {soGoals[1]} {teams[1].info.shortName}";

        /// Süre bitti, berabere: kurala göre altın gol ya da penaltı başlat. true: maç sürüyor.
        bool DrawContinues()
        {
            if (score[0] != score[1] || shootout || replica) return false;
            var rule = GameData.Draw;
            if (rule == DrawRule.Berabere) return false;
            if (rule == DrawRule.AltinGol && !goldenGoal) { StartGoldenGoal(); return true; }
            StartShootout();
            return true;
        }

        /// Altın gol: 30 dakikalık uzatma, ilk golü atan kazanır; yine berabereyse seri penaltı.
        public void StartGoldenGoal()
        {
            ResetStoppage();
            goldenGoal = true; half = 2;
            state = MatchState.HalfTime; stateTimer = 0; clock = 5400f;
            ball.SetOwner(null);
            snd?.Play(GameAudio.Clip.Whistle, 1f);
            Say("ALTIN GOL!\n<size=40>Uzatmada ilk golü atan kazanır</size>", 3.5f);
            GameData.T("altın gol başladı");
        }

        public void StartShootout()
        {
            ResetStoppage();
            shootout = true; goldenGoal = false;
            soGoals[0] = soGoals[1] = soKicks[0] = soKicks[1] = 0;
            soTurn = Random.Range(0, 2); soLive = false;
            state = MatchState.HalfTime; stateTimer = 0; soPause = 3f;
            ball.SetOwner(null);
            snd?.Play(GameAudio.Clip.Whistle, 1f);
            Say($"SERİ PENALTILAR\n<size=40>İlk vuruş: {teams[soTurn].info.name}</size>", 3f);
            GameData.T("seri penaltı başladı");
        }

        void NextShootoutKick()
        {
            var t = teams[soTurn];
            BeginRestart(RestartType.Penalty, t, t.OppGoal - t.AttackVec * 11f);
            soLive = true; soShotAt = -1f; soShooter = null;
            Say($"{soKicks[0] + soKicks[1] + 1}. penaltı: {t.info.name}\n<size=36>{soGoals[0]} - {soGoals[1]}</size>", 1.6f);
        }

        /// Vuruştan sonra: kaleci tutar, başkası dokunur ya da 3 sn geçerse kaçtı.
        void ShootoutWatch()
        {
            if (!soLive) return;
            if (penaltyShotId < 0) return;
            if (soShotAt < 0) { soShotAt = Time.time; soShooter = ball.lastTouch; }
            bool held = InHands(teams[0].keeper) || InHands(teams[1].keeper);
            bool touched = ball.lastTouch != null && ball.lastTouch != soShooter;
            if (held || touched || Time.time - soShotAt > 3f || ball.Vel.sqrMagnitude < 0.3f && Time.time - soShotAt > 0.8f)
                ShootoutResult(false);
        }

        void ShootoutResult(bool goal)
        {
            if (!soLive) return;
            soLive = false;
            int s = soTurn;
            soKicks[s]++; if (goal) soGoals[s]++;
            GameData.T($"seri penaltı {s}: {(goal ? "gol" : "kaçtı")} {soGoals[0]}-{soGoals[1]} ({soKicks[0]}/{soKicks[1]})");
            if (goal) { snd?.Play(GameAudio.Clip.Goal, 0.8f); snd?.Crowd(0.8f); }
            ball.BlockPickup(3f);
            soTurn = 1 - soTurn;
            // kazanan belli mi? (ilk 5'er vuruşta kalan hakla yetişemiyorsa ya da sudden death'te eşit vuruşta fark varsa)
            int r0 = Mathf.Max(0, 5 - soKicks[0]), r1 = Mathf.Max(0, 5 - soKicks[1]);
            int win = -1;
            if (soKicks[0] < 5 || soKicks[1] < 5)
            {
                if (soGoals[0] > soGoals[1] + r1) win = 0;
                else if (soGoals[1] > soGoals[0] + r0) win = 1;
            }
            else if (soKicks[0] == soKicks[1] && soGoals[0] != soGoals[1]) win = soGoals[0] > soGoals[1] ? 0 : 1;
            state = MatchState.HalfTime; stateTimer = 0; soPause = 2.2f;
            if (win >= 0) { EndMatch(); return; }
            Say((goal ? "GOL!" : "KAÇTI!") + $"\n<size=40>{ShootoutText}</size>", 2.2f);
        }

        void EndMatch()
        {
            if (DrawContinues()) return;
            ResetStoppage();
            state = MatchState.FullTime; stateTimer = 0; clock = 5400f;
            snd?.Play(GameAudio.Clip.Whistle, 1f);
            ball.SetOwner(null);
            string extra = shootout ? $"\n<size=40>{ShootoutText}</size>" : goldenGoal ? "\n<size=40>Altın gol</size>" : "";
            Say($"MAÇ SONU\n{teams[0].info.shortName} {score[0]} - {score[1]} {teams[1].info.shortName}{extra}", 999f);
            GameData.T("maç sonu " + score[0] + "-" + score[1] + (shootout ? " pen " + soGoals[0] + "-" + soGoals[1] : ""));
            OnFullTime?.Invoke();
        }

        public void StartKickOff(int side)
        {
            state = MatchState.KickOff; stateTimer = 0; restartTimer = 0;
            restartType = RestartType.KickOff;
            restartTeam = teams[side];
            restartPos = Vector3.zero;
            ball.PlaceAt(Vector3.zero);
            foreach (var t in teams)
                foreach (var p in t.players)
                {
                    Vector3 pos = KickOffPosition(p);
                    p.Teleport(pos, t.AttackVec);
                }
            var taker = restartTeam.players[10];
            taker.Teleport(new Vector3(-restartTeam.attackDir * 0.6f, 0, 0), restartTeam.AttackVec);
            var mate = restartTeam.players[9];
            mate.Teleport(new Vector3(-restartTeam.attackDir * 1.5f, 0, -6f), restartTeam.AttackVec);
            ball.SetOwner(taker);
            taker.SetState(PState.Holding, 99f);
            GiveTo(taker);
            snd?.Play(GameAudio.Clip.Whistle, 0.8f);
        }

        /// Duran topu kullanan futbolcuyu o takımın bir insan oyuncusuna ver (öncelik yerel oyuncu, sonra en yakını).
        void GiveTo(Footballer taker)
        {
            if (taker.controller != null) return;
            if (restartType == RestartType.Penalty && taker.IsKeeper)
            {
                foreach (var h in humans) if (h.team == taker.team) { h.SetControlled(taker); return; }
                return;
            }
            HumanControl best = null; float bd = float.MaxValue;
            foreach (var h in humans)
            {
                if (h.team != taker.team) continue;
                float d = h.controlled != null ? (h.controlled.Pos - taker.Pos).sqrMagnitude : 0f;
                if (d < bd) { bd = d; best = h; }
            }
            best?.SetControlled(taker);
        }

        /// Online: bir oyuncu ayrılırsa yuvası yapay zekâya geçer.
        public void RemoveHuman(int slot)
        {
            var h = humans.Find(x => x.slot == slot);
            if (h == null) return;
            h.SetControlled(null);
            humans.Remove(h);
            h.team.human = humans.Exists(x => x.team == h.team);
        }

        Vector3 KickOffPosition(Footballer p)
        {
            var t = p.team;
            float nx = Mathf.Min(p.basePos.x * 0.8f, 0.46f);
            if (p.IsKeeper) nx = 0.015f;
            Vector3 w = t.World(nx, p.basePos.y * 0.9f);
            if (t != restartTeam && w.magnitude < 9.5f) w = w.normalized * 9.5f;
            return w;
        }

        public Vector3 RestartPosition(Footballer p)
        {
            if (state == MatchState.KickOff) return KickOffPosition(p);
            Vector3 t = p.team.FormationTarget(p, p.team == restartTeam);
            if (restartType == RestartType.Penalty && !p.IsKeeper)
            {
                // ceza sahası çizgisinin dışında, yay çevresinde
                float gx = restartTeam.attackDir * Pitch.HalfL;
                float edge = gx - restartTeam.attackDir * (Pitch.BoxDepth + 1.5f + (p.index % 3) * 1.2f);
                return new Vector3(edge, 0, Mathf.Clamp((p.index - 5) * 3.1f + (p.team == restartTeam ? 1.5f : -1.5f), -18f, 18f));
            }
            if (restartType == RestartType.Penalty && p.IsKeeper && p.team == restartTeam) return t;
            if (p.team != restartTeam)
            {
                Vector3 d = t - restartPos; d.y = 0;
                float need = restartType == RestartType.ThrowIn ? 3f : IfabDist + 0.5f;
                if (d.magnitude < need) t = restartPos + (d.sqrMagnitude > 0.01f ? d.normalized : -p.team.AttackVec) * need;
            }
            else if (restartType == RestartType.Corner && p.role != Role.DEF)
            {
                // kornerde ceza sahasına gir
                Vector3 g = p.team.OppGoal;
                t = new Vector3(g.x - p.team.attackDir * (5f + (p.index % 4) * 2.2f), 0, Mathf.Sin(p.index * 2.3f) * 7f);
            }
            return t;
        }

        public void BeginRestart(RestartType type, Team team, Vector3 pos)
        {
            state = MatchState.Restart; stateTimer = 0; restartTimer = 0;
            restartType = type; restartTeam = team; restartPos = pos;
            ball.PlaceAt(pos);
            Footballer taker = type == RestartType.GoalKick ? team.keeper : team.NearestTo(pos, false);
            if (type == RestartType.Penalty)
            {
                // en becerikli forvet vurur
                taker = team.players[10];
                foreach (var p in team.players) if (p.role == Role.FWD && p.skill > taker.skill) taker = p;
                if (shootout) taker = team.players[10 - soKicks[team.side] % 10];   // seri penaltıda sırayla
                penaltyDive = 99; penaltyDiveHigh = false; penaltyShotId = -1;
            }
            Vector3 into = (new Vector3(0, 0, 0) - pos); into.y = 0;
            if (type == RestartType.ThrowIn) into = new Vector3(0, 0, -Mathf.Sign(pos.z));
            if (type == RestartType.GoalKick) into = team.AttackVec;
            if (type == RestartType.FreeKick || type == RestartType.Penalty) into = team.OppGoal - pos;
            taker.Teleport(pos - into.normalized * 0.6f, into);
            ball.SetOwner(taker);
            taker.SetState(PState.Holding, 99f);
            GiveTo(taker);
            if (type == RestartType.Penalty)
            {
                var k = team.opp.keeper;
                k.Teleport(new Vector3(team.attackDir * (Pitch.HalfL - 0.3f), 0, 0), -team.AttackVec);
                GiveTo(k);   // savunan insan kaleciyi yönetir
                foreach (var t in teams)
                    foreach (var p in t.players)
                    {
                        if (p == taker || p == k) continue;
                        Vector3 rp = RestartPosition(p);
                        p.Teleport(rp, t.AttackVec);
                    }
                snd?.Play(GameAudio.Clip.Whistle, 0.5f);
                return;
            }
            // diğer oyuncular hızlıca yerlerine
            foreach (var t in teams)
                foreach (var p in t.players)
                {
                    if (p == taker) continue;
                    Vector3 rp = RestartPosition(p);
                    if ((rp - p.Pos).magnitude > 15f) p.Teleport(Vector3.Lerp(p.Pos, rp, 0.6f), t.AttackVec);
                }
            snd?.Play(GameAudio.Clip.Whistle, 0.4f);
        }

        /// Duran topu yapay zekâ kullanır.
        public void AiTakeRestart(Footballer f)
        {
            var t = f.team;
            switch (restartType)
            {
                case RestartType.Corner:
                {
                    Vector3 g = t.OppGoal;
                    Vector3 aim = new Vector3(g.x - t.attackDir * Random.Range(6f, 11f), 0, Random.Range(-5f, 5f));
                    f.PassToPoint(aim, true);
                    break;
                }
                case RestartType.Penalty:
                {
                    float side = Random.value < 0.15f ? 0f : (Random.value < 0.5f ? -1f : 1f) * Random.Range(0.6f, 0.95f);
                    TakePenalty(f, side, Random.value < 0.3f, Random.Range(0.6f, 0.85f));
                    break;
                }
                case RestartType.FreeKick:
                {
                    Vector3 g = t.OppGoal;
                    float dg = (g - f.Pos).magnitude;
                    if (dg < 30f && Mathf.Abs(f.Pos.z) < 22f)
                    {
                        f.Shoot(Random.Range(0.6f, 0.85f), Random.Range(-0.9f, 0.9f), Random.Range(1.2f, 2.1f), ShotKind.Stunning);
                        break;
                    }
                    var best = t.BestPass(f, out _, out _, out bool lob);
                    if (best == null) best = t.NearestTo(f.Pos, false, f);
                    f.PassTo(best, false, lob);
                    break;
                }
                case RestartType.GoalKick:
                {
                    var best = t.BestPass(f, out _, out _, out bool lob);
                    if (best != null && (best.Pos - f.Pos).magnitude < 25f) f.PassTo(best, false, lob);
                    else f.PassToPoint(t.World(0.5f, Random.Range(-0.6f, 0.6f)), true);
                    break;
                }
                default:
                {
                    var best = t.BestPass(f, out _, out _, out bool lob);
                    if (best == null) best = t.NearestTo(f.Pos, false, f);
                    f.PassTo(best, false, lob && restartType != RestartType.KickOff);
                    break;
                }
            }
        }

        // ---------------------------------------------------------- Olaylar

        public void OnPass(Footballer from, Footballer to) { passes[from.team.side]++; }

        public void OnShot(Footballer by)
        {
            shotId++;
            shots[by.team.side]++;
            snd?.Crowd(0.75f);
        }

        public void Say(string text, float seconds)
        {
            GameData.T("yazı: " + text);
            lastEvent = text; lastEventTime = Time.time;
            OnSayNet?.Invoke(text, seconds);
            OnMessage?.Invoke(text, seconds);
        }

        public string StatsText()
        {
            float tp = Mathf.Max(0.01f, possession[0] + possession[1]);
            return $"skor {score[0]}-{score[1]} | şut {shots[0]}-{shots[1]} | pas {passes[0]}-{passes[1]} | top kapma {tackles[0]}-{tackles[1]} | kurtarış {saves[0]}-{saves[1]} | topa sahip %{possession[0] / tp * 100:F0}-%{possession[1] / tp * 100:F0} | bölge {zone[0]:F0}/{zone[1]:F0}/{zone[2]:F0}/{zone[3]:F0}/{zone[4]:F0} | dk {ClockText}";
        }

        public string ClockText
        {
            get
            {
                int m = Mathf.FloorToInt(clock / 60f);
                int s = Mathf.FloorToInt(clock % 60f);
                string t = $"{m:00}:{s:00}";
                if (addedMin > 0 && state != MatchState.HalfTime && state != MatchState.FullTime) t += $" +{addedMin}";
                return t;
            }
        }
    }
}
