using UnityEngine;

namespace GolGecesi
{
    /// İnsan oyuncunun seçili futbolcusunu yönetir. Mekanik eFootball mobil düzenine yakın:
    ///  Hücum: PAS (dokun alçak · yukarı/aşağı kaydır yüksek · sola/sağa dudak uçuklatan; kanatta orta türleri),
    ///         ARA PAS (aynı yönler), ŞUT (yukarı aşırtma · aşağı kontrollü · yana dudak uçuklatan; havadaki topa vole), DEPAR.
    ///         Basılı tut = elle nişan. Pas sonrası sol tarafı kaydır = duvar pası; basılı tutup kaydır = pas ver koş.
    ///         Vuruştan hemen sonra sol tarafa çift dokun = iptal. Sol tarafa çift dokun = ani duruş (topsuz: kaleyi karşına al).
    ///         Depar çalımları: 3 dokun gökkuşağı, depar + sol kaydırma açıları, yay = makas/vücut çalımı.
    ///  Savunma: BASKI (basılı; yukarı kaydır pres iste, yana yakından takip, aşağı kaleci çık; çift dokun omuz),
    ///           DEĞİŞTİR (dokun en yakın; kaydır o yöndeki oyuncu), TOPA KAY, DEPAR.
    ///  Duran top: sol tarafla sarı ok/imleç; penaltıda sağ tarafı kaydır (vuran ve kaleci).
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

        // kaydırma yönü hafızası (tuş bırakılınca kullanılır)
        readonly int[] flickDir = { -1, -1, -1, -1 };
        readonly Vector3[] flickV = new Vector3[4];
        readonly float[] flickAt = new float[4];
        // bekleyen vuruş (iptal penceresi)
        System.Action pendingKick; float pendingAt; Footballer pendingBy;
        const float KickDelay = 0.14f, AimHold = 0.35f;
        // pas sonrası
        Footballer lastPassFrom; float lastPassAt;
        Footballer oneTwoRunner; float oneTwoUntil;
        float faceGoalUntil, jockeyUntil, receiveSkillUntil;
        Skill receiveSkill;
        // duran top imleci (sarı ok)
        public Vector3 spCursor;
        Vector3 spFor = new Vector3(999, 0, 999);
        public bool manualAim;
        float passHeldT, thrHeldT;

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
            if (f != null && isLocal) GameData.T("seçili: " + f.number);
            return true;
        }

        Footballer FirstFree()
        {
            for (int i = 10; i >= 0; i--) { var f = team.players[i]; if (f.controller == null || f.controller == this) return f; }
            return null;
        }

        void ReadFlicks()
        {
            foreach (var g in pad.gests)
            {
                if (g.code < Gest.FlickBase || g.code >= Gest.FlickBase + 16) continue;
                int b = (g.code - Gest.FlickBase) / 4, d = (g.code - Gest.FlickBase) % 4;
                flickDir[b] = d; flickV[b] = g.v; flickAt[b] = Time.time;
            }
        }

        /// Tuş bırakılınca: kaydırıldıysa yönü (0 yukarı, 1 aşağı, 2 sol, 3 sağ), değilse -1
        int TakeFlick(int b, out Vector3 v)
        {
            v = flickV[b];
            int d = Time.time - flickAt[b] < 0.5f ? flickDir[b] : -1;
            flickDir[b] = -1;
            return d;
        }

        bool Penalty => match.state == MatchState.Restart && match.restartType == RestartType.Penalty;
        bool SetPiece => match.state == MatchState.Restart && match.restartType != RestartType.Penalty && match.restartType != RestartType.KickOff;

        public void Tick(float dt)
        {
            var ball = match.ball;
            ReadFlicks();
            // otomatik oyuncu değişimi (topu alan takım arkadaşı başka bir insanın değilse ona geç)
            if (ball.owner != lastOwner)
            {
                if (ball.owner != null && ball.owner.team == team && ball.owner.controller == null) SetControlled(ball.owner);
                lastOwner = ball.owner;
                OnReceive(ball.owner);
            }
            if (controlled == null) SetControlled(FirstFree());
            var c = controlled;
            if (c == null) return;

            bool defending = ball.owner == null || ball.owner.team != team;
            if (defending && !Penalty && Time.time - lastSwitch > 0.9f && !c.Busy && !pad.Held(PadState.Pass) && Time.time > jockeyUntil)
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
                charging = false; pendingKick = null; manualAim = false; return;
            }

            // bekleyen vuruş: sol tarafa çift dokunma iptal eder
            if (pendingKick != null)
            {
                if (pad.Has(Gest.LeftDouble)) { pendingKick = null; charging = false; match.Say("İptal", 0.6f); return; }
                if (Time.time >= pendingAt)
                {
                    var k = pendingKick; pendingKick = null;
                    if (pendingBy != null && pendingBy.HasBall) k();
                }
            }

            if (Penalty) { TickPenalty(c); return; }
            if (GameData.InputTest && isLocal && pad.gests.Count > 0)
            {
                var sb = new System.Text.StringBuilder("hareket geldi:");
                foreach (var g in pad.gests) sb.Append(' ').Append(g.code);
                GameData.T(sb.Append(" top=").Append(c.HasBall).Append(" durum=").Append(c.state).Append(" meşgul=").Append(c.Busy).Append(" bekleyen=").Append(pendingKick != null).ToString());
            }

            Vector3 mv = pad.move;
            bool sprint = pad.Held(PadState.Sprint);

            AfterPassGestures(sprint);

            if (c.HasBall)
            {
                if (c.state == PState.Holding)
                {
                    if (match.restartTimer > 9f && match.state != MatchState.Playing) { match.AiTakeRestart(c); return; }
                    if (SetPiece) { TickSetPiece(c, mv, dt); return; }
                    if (mv.sqrMagnitude > 0.05f) c.Face(mv);
                    c.SetMove(Vector3.zero, false);
                }
                else c.SetMove(mv, sprint);
                if (pendingKick != null) return;

                if (c.state != PState.Holding && Dribbles(c, mv, sprint)) return;

                // PAS: dokun = yerden; kaydır = biçim; basılı tut = elle nişan
                if (pad.Down(PadState.Pass)) passHeldT = 0;
                if (pad.Held(PadState.Pass)) { passHeldT += dt; manualAim = passHeldT > AimHold; }
                if (pad.Up(PadState.Pass))
                {
                    int f = TakeFlick(Gest.TPass, out _);
                    bool manual = passHeldT > AimHold; manualAim = false;
                    if (manual) { ManualPass(c, mv, passHeldT, StyleOf(f, false), false); return; }
                    if (InCrossZone(c) && match.state == MatchState.Playing) { Cross(c, f); return; }
                    var style = StyleOf(f, false);
                    QueueKick(c, () => DoPass(c, mv, false, style));
                    return;
                }
                // klavye/kumanda ORTA tuşu: havadan pas
                if (pad.Down(PadState.Lofted)) { if (InCrossZone(c)) Cross(c, -1); else QueueKick(c, () => DoPass(c, mv, false, PassStyle.High)); return; }

                // ARA PAS
                if (pad.Down(PadState.Through)) thrHeldT = 0;
                if (pad.Held(PadState.Through)) { thrHeldT += dt; if (thrHeldT > AimHold) manualAim = true; }
                if (pad.Up(PadState.Through))
                {
                    int f = TakeFlick(Gest.TThrough, out _);
                    bool manual = thrHeldT > AimHold; manualAim = false;
                    if (manual) { ManualPass(c, mv, thrHeldT, StyleOf(f, true), true); return; }
                    var style = StyleOf(f, true);
                    QueueKick(c, () => DoPass(c, mv, true, style));
                    return;
                }

                // ŞUT: basılı tut = güç, kaydırarak bırak = biçim
                if (pad.Down(PadState.Shoot)) { charging = true; charge = 0f; }
                if (charging)
                {
                    charge = Mathf.Clamp01(charge + dt / 0.9f);
                    if (pad.Up(PadState.Shoot) || !pad.Held(PadState.Shoot))
                    {
                        charging = false;
                        int f = TakeFlick(Gest.TShoot, out _);
                        float side = ShotSide(c, mv);
                        if (match.state != MatchState.Playing) { QueueKick(c, () => DoPass(c, mv, false, PassStyle.High)); return; }
                        if (c.IsKeeper && c.state == PState.Holding)
                        {
                            // kaleci elindeyken ŞUT = uzun degaje
                            Vector3 aimK = c.Pos + team.AttackVec * Mathf.Lerp(35f, 55f, charge) + new Vector3(0, 0, mv.z * 15f);
                            QueueKick(c, () => { c.PassToPoint(aimK, true, PassStyle.High); NotePass(c); });
                            return;
                        }
                        var kind = f == Gest.Up ? ShotKind.Chip : f == Gest.Down ? ShotKind.Placed : f >= Gest.Left ? ShotKind.Stunning : ShotKind.Normal;
                        float pw = Mathf.Max(0.25f, charge);
                        QueueKick(c, () => c.Shoot(pw, side, -1f, kind), 0.12f);
                    }
                }
            }
            else
            {
                charging = false; passCharging = false; manualAim = false;
                bool restart = match.state != MatchState.Playing;

                // vole: havadaki top yakınken ŞUT
                if (pad.Down(PadState.Shoot) && ball.owner == null && !restart)
                {
                    Vector3 d = ball.Pos - c.Pos; d.y = 0;
                    if (d.magnitude < 1.7f && ball.Pos.y > 0.35f && ball.Pos.y < 2.0f && !c.Busy && (team.OppGoal - c.Pos).magnitude < 35f)
                    {
                        c.Shoot(0.85f, ShotSide(c, mv), -1f, ShotKind.Normal);
                        TakeFlick(Gest.TShoot, out _);
                        return;
                    }
                }
                // topu almadan sol tarafa çift dokun: alınca kaleyi karşına al
                if (pad.Has(Gest.LeftDouble) && ball.owner == null && ball.lastTouch != null && ball.lastTouch.team == team)
                    faceGoalUntil = Time.time + 2.5f;
                // topu almadan DEPAR'ı kaydır: alınca yukarı = sombrero, diğer yönler = tuzak çalım
                if (ball.owner == null && ball.lastTouch != null && ball.lastTouch.team == team)
                {
                    int sf = TakeFlick(Gest.TSprint, out _);
                    if (sf >= 0) { receiveSkill = sf == Gest.Up ? Skill.Sombrero : Skill.FakeShot; receiveSkillUntil = Time.time + 2.5f; match.Say(sf == Gest.Up ? "Sombrero hazır" : "Tuzak çalım hazır", 0.7f); }
                }

                var carrier = ball.owner != null && ball.owner.team != team ? ball.owner : null;

                // BASKI kaydırma: yukarı pres iste, yana yakından takip, aşağı kaleci çıkar
                int pf = pad.Up(PadState.Pass) ? TakeFlick(Gest.TPass, out _) : -1;
                if (pf == Gest.Up) { team.teamPressUntil = Time.time + 5f; match.Say("Pres!", 0.8f); }
                else if (pf == Gest.Down) { team.keeperRushUntil = Time.time + 2.5f; match.Say("Kaleci çık!", 0.8f); }
                else if (pf >= Gest.Left) jockeyUntil = Time.time + 3f;
                // BASKI çift dokun: omuz müdahalesi
                if (pad.Has(Gest.DoubleBase + Gest.TPass) && carrier != null) match.ShoulderCharge(c, carrier);

                if (pad.Held(PadState.Pass) && !restart && !c.IsKeeper)
                {
                    // BASKI (basılı): seçili oyuncu top sahibine / topa kendiliğinden koşar, yakınsa müdahale eder
                    Vector3 target;
                    if (carrier != null)
                    {
                        Vector3 toGoal = (team.OwnGoal - carrier.Pos); toGoal.y = 0;
                        float d = (carrier.Pos - c.Pos).magnitude;
                        // uzaktayken kale tarafından kes, yakında topa gir
                        target = carrier.Pos + carrier.Velocity * Mathf.Min(0.5f, d / 14f) + toGoal.normalized * (d > 3f ? 1.2f : 0.3f);
                    }
                    else target = ball.Pos + new Vector3(ball.Vel.x, 0, ball.Vel.z) * 0.35f;
                    Vector3 to = target - c.Pos; to.y = 0;
                    Vector3 dir = to.magnitude > 0.3f ? to.normalized : Vector3.zero;
                    if (mv.sqrMagnitude > 0.05f) dir = (dir * 0.75f + mv.normalized * 0.25f).normalized; // ufak yön düzeltmesi
                    c.SetMove(dir, sprint);
                    if (carrier != null) c.Face(carrier.Pos - c.Pos);
                    if (carrier != null && Time.time >= c.tackleReadyAt && (carrier.Pos - c.Pos).magnitude < 1.45f)
                    {
                        c.tackleReadyAt = Time.time + 0.85f;
                        Vector3 toDef = (c.Pos - carrier.Pos).normalized;
                        float front = Vector3.Dot(carrier.transform.forward, toDef);
                        float p = 0.36f * c.skill / Mathf.Max(0.3f, carrier.skill) + front * 0.1f;
                        match.StandingTackle(c, carrier, Random.value < p);
                    }
                }
                else if (Time.time < jockeyUntil && carrier != null && mv.sqrMagnitude < 0.3f && !restart)
                {
                    // yakından takip: kale tarafında 1.8 m mesafede, dalmadan
                    Vector3 toGoal = team.OwnGoal - carrier.Pos; toGoal.y = 0;
                    c.MoveTo(carrier.Pos + carrier.Velocity * 0.25f + toGoal.normalized * 1.8f, 1f, sprint);
                    c.Face(carrier.Pos - c.Pos);
                }
                else c.SetMove(mv, sprint);

                // DEĞİŞTİR: ARA PAS konumundaki tuş (dokun en yakın, kaydır o yöndeki oyuncu) ya da L1/Q, ORTA tuşu
                if (pad.Up(PadState.Through))
                {
                    int f = TakeFlick(Gest.TThrough, out Vector3 fv);
                    var n = f >= 0 && fv.sqrMagnitude > 0.01f ? InDirection(c, fv) : NearestToBallFor(c);
                    if (n != null) SetControlled(n);
                }
                if (pad.Down(PadState.Lofted) || pad.Down(PadState.Switch))
                {
                    var n = NearestToBallFor(c);
                    if (n != null) SetControlled(n);
                }
                // TOPA KAY
                bool theirBall = carrier != null || (ball.owner == null && ball.lastTouch != null && ball.lastTouch.team != team);
                if (pad.Down(PadState.Shoot) && theirBall && !c.IsKeeper && Time.time >= c.tackleReadyAt) c.StartSlide();
            }
        }

        // ------------------------------------------------------------ yardımcılar

        static PassStyle StyleOf(int flick, bool through)
        {
            switch (flick)
            {
                case Gest.Up: return PassStyle.High;
                case Gest.Down: return PassStyle.Driven;
                case Gest.Left: return PassStyle.Stunning;
                case Gest.Right: return through ? PassStyle.Stunning : PassStyle.StunningHigh;
                default: return PassStyle.Normal;
            }
        }

        float ShotSide(Footballer c, Vector3 mv)
        {
            float zAim = mv.z;
            return Mathf.Abs(zAim) > 0.2f ? Mathf.Clamp(zAim * 1.2f, -1f, 1f) : -Mathf.Sign(c.Pos.z + 0.001f) * 0.55f;
        }

        void QueueKick(Footballer c, System.Action a, float delay = KickDelay)
        {
            pendingKick = a; pendingAt = Time.time + delay; pendingBy = c;
        }

        void NotePass(Footballer c) { lastPassFrom = c; lastPassAt = Time.time; }

        bool InCrossZone(Footballer c) => team.Progress(c.Pos) > 0.72f && Mathf.Abs(c.Pos.z) > 13f;

        /// Kanatta PAS = orta. dokun: normal orta · yukarı: arka direğe yüksek · aşağı: yerden · yana: dudak uçuklatan (kesme)
        void Cross(Footballer c, int flick)
        {
            Vector3 g = team.OppGoal;
            float side = Mathf.Sign(c.Pos.z);
            Footballer best = null; float bd = 9999f;
            Vector3 spot = new Vector3(g.x - team.attackDir * 9f, 0, 0);
            foreach (var p in team.players)
            {
                if (p == c || p.IsKeeper) continue;
                float d = (p.Pos - spot).sqrMagnitude;
                if (d < bd) { bd = d; best = p; }
            }
            Vector3 aim;
            PassStyle st;
            switch (flick)
            {
                case Gest.Up: aim = new Vector3(g.x - team.attackDir * 6f, 0, -side * 3.5f); st = PassStyle.High; break;
                case Gest.Down: aim = new Vector3(g.x - team.attackDir * 7f, 0, side * 2f); st = PassStyle.Normal; break;
                case Gest.Left: case Gest.Right: aim = best != null ? best.Pos + best.Velocity * 0.6f : spot; st = PassStyle.StunningHigh; break;
                default: aim = best != null ? best.Pos + best.Velocity * 0.5f : spot; st = PassStyle.High; break;
            }
            if (best != null && flick != Gest.Left && flick != Gest.Right && flick != -1)
            {
                best.aiTarget = aim; best.runToPassUntil = best.runFreeUntil = Time.time + 2f;
            }
            QueueKick(c, () => { c.PassToPoint(aim, st != PassStyle.Normal, st); match.passes[team.side]++; NotePass(c); });
        }

        void ManualPass(Footballer c, Vector3 mv, float held, PassStyle style, bool through)
        {
            Vector3 dir = mv.sqrMagnitude > 0.05f ? mv.normalized : c.transform.forward;
            float dist = ManualDist(held, through);
            Vector3 aim = c.Pos + dir * dist;
            aim.x = Mathf.Clamp(aim.x, -Pitch.HalfL, Pitch.HalfL); aim.z = Mathf.Clamp(aim.z, -Pitch.HalfW, Pitch.HalfW);
            QueueKick(c, () => { c.PassToPoint(aim, style != PassStyle.Normal && style != PassStyle.Stunning, style); match.passes[team.side]++; NotePass(c); });
        }

        static float ManualDist(float held, bool through) => Mathf.Clamp(8f + (held - AimHold) * 28f + (through ? 4f : 0f), 8f, 48f);

        /// Pas sonrası sol taraf: kaydır = duvar pası (top gelince otomatik geri döner), basılı tutup kaydır = pas ver koş
        void AfterPassGestures(bool sprint)
        {
            // yalnızca pas yoldayken: seçili oyuncu topu aldıysa sol taraf kaydırması çalımdır
            if (lastPassFrom == null || Time.time - lastPassAt > 1.6f || lastPassFrom.HasBall || (controlled != null && controlled.HasBall)) { if (controlled != null && controlled.HasBall && controlled != lastPassFrom) lastPassFrom = null; return; }
            bool wall = pad.Get(Gest.LeftSwipe, out Vector3 v);
            bool go = !wall && pad.Get(Gest.LeftHoldSwipe, out v);
            if (!wall && !go) return;
            var p = lastPassFrom;
            if (v.sqrMagnitude < 0.01f) v = team.AttackVec;
            Vector3 tgt = p.Pos + v.normalized * 13f + team.AttackVec * 3f;
            tgt.x = Mathf.Clamp(tgt.x, -Pitch.HalfL + 2f, Pitch.HalfL - 2f); tgt.z = Mathf.Clamp(tgt.z, -Pitch.HalfW + 2f, Pitch.HalfW - 2f);
            p.aiTarget = tgt; p.runToPassUntil = p.runFreeUntil = Time.time + 3f;
            if (wall) { oneTwoRunner = p; oneTwoUntil = Time.time + 3f; match.Say("Duvar pası", 0.7f); }
            else match.Say("Pas ver koş", 0.7f);
            lastPassFrom = null;
        }

        void OnReceive(Footballer owner)
        {
            if (owner == null || owner.team != team) return;
            if (owner == controlled && Time.time < faceGoalUntil)
            {
                Vector3 d = team.OppGoal - owner.Pos; d.y = 0;
                owner.Face(d); owner.transform.rotation = Quaternion.LookRotation(d.normalized);
                faceGoalUntil = 0;
            }
            if (owner == controlled && Time.time < receiveSkillUntil)
            {
                receiveSkillUntil = 0;
                var sk = receiveSkill; var o = owner;
                Vector3 d = pad.move.sqrMagnitude > 0.05f ? pad.move : o.transform.forward;
                QueueKick(o, () => o.DoSkill(sk, d), 0.05f);
            }
            // duvar pası: koşan arkadaşa ilk dokunuşta geri ver
            if (oneTwoRunner != null && Time.time < oneTwoUntil && owner != oneTwoRunner && owner.controller == this)
            {
                var r = oneTwoRunner; oneTwoRunner = null;
                QueueKick(owner, () => { owner.PassTo(r, true, false, PassStyle.Normal); NotePass(owner); }, 0.2f);
            }
            else if (owner == oneTwoRunner) oneTwoRunner = null;
        }

        /// Depar çalımları ve sol taraf hareketleri. true: bu karede bir hareket yapıldı.
        bool Dribbles(Footballer c, Vector3 mv, bool sprint)
        {
            if (c.Busy || c.state == PState.Kicking) return false;
            if (pad.Has(Gest.TripleBase + Gest.TSprint)) { c.DoSkill(Skill.Rainbow, c.transform.forward); return true; }
            if (pad.Has(Gest.LeftDouble))
            {
                if (sprint) c.DoSkill(Skill.Sombrero, c.transform.forward);
                else c.SuddenStop();
                return true;
            }
            if (pad.Get(Gest.LeftArc, out Vector3 av))
            {
                Vector3 d = mv.sqrMagnitude > 0.05f ? mv : c.transform.right * (av.x > 0 ? 1 : -1);
                c.DoSkill(sprint ? Skill.FakeShot : Skill.Scissors, d);
                return true;
            }
            if (!sprint)
            {
                // top sürerken sol tarafı kaydır: incelikli top sürme (küçük, kontrollü dokunuş)
                if (pad.Get(Gest.LeftSwipe, out Vector3 fv)) { c.DoSkill(Skill.FineTouch, fv); return true; }
                return false;
            }
            if (pad.Get(Gest.LeftSwipe, out Vector3 v))
            {
                float a = Vector3.Angle(c.transform.forward, v);
                Skill sk = a < 22.5f ? Skill.SharpTouch : a < 67.5f ? Skill.SoleRoll : a < 112.5f ? Skill.DoubleTouch : a < 157.5f ? Skill.Roulette : Skill.DragBack;
                c.DoSkill(sk, v);
                return true;
            }
            if (pad.Get(Gest.LeftHoldSwipe, out v))
            {
                float a = Vector3.Angle(c.transform.forward, v);
                c.DoSkill(a > 135f ? Skill.SoleTurn : Skill.Elastico, v);
                return true;
            }
            return false;
        }

        // ------------------------------------------------------------ duran top (sarı ok)

        void TickSetPiece(Footballer c, Vector3 mv, float dt)
        {
            if ((spFor - match.restartPos).sqrMagnitude > 0.01f) { spFor = match.restartPos; spCursor = DefaultTarget(c); }
            spCursor += mv * 26f * dt;
            spCursor.x = Mathf.Clamp(spCursor.x, -Pitch.HalfL, Pitch.HalfL);
            spCursor.z = Mathf.Clamp(spCursor.z, -Pitch.HalfW, Pitch.HalfW);
            spCursor.y = 0;
            Vector3 to = spCursor - c.Pos; to.y = 0;
            if (to.sqrMagnitude > 0.5f) c.Face(to);
            c.SetMove(Vector3.zero, false);
            if (pendingKick != null) return;

            float dist = to.magnitude;
            var rt = match.restartType;
            if (pad.Up(PadState.Pass) || pad.Down(PadState.Lofted) || pad.Up(PadState.Through))
            {
                bool thr = pad.Up(PadState.Through);
                int f = TakeFlick(thr ? Gest.TThrough : Gest.TPass, out _);
                PassStyle st;
                if (f >= 0) st = StyleOf(f, thr);
                else if (pad.Down(PadState.Lofted) || rt == RestartType.Corner) st = PassStyle.High;
                else st = dist > (rt == RestartType.ThrowIn ? 14f : 26f) ? PassStyle.High : PassStyle.Normal;
                if (thr && f < 0) st = PassStyle.Driven;
                Vector3 aim = spCursor;
                QueueKick(c, () => { c.PassToPoint(aim, st != PassStyle.Normal && st != PassStyle.Stunning, st); match.passes[team.side]++; NotePass(c); }, 0.05f);
                return;
            }
            if (pad.Down(PadState.Shoot)) { charging = true; charge = 0; }
            if (charging) charge = Mathf.Clamp01(charge + dt / 0.9f);
            if (charging && (pad.Up(PadState.Shoot) || !pad.Held(PadState.Shoot)))
            {
                charging = false;
                int f = TakeFlick(Gest.TShoot, out _);
                Vector3 aim = spCursor;
                if (rt == RestartType.FreeKick && (team.OppGoal - c.Pos).magnitude < 38f)
                {
                    float side = Mathf.Clamp((aim.z - team.OppGoal.z) / Pitch.GoalHalfW, -1f, 1f);
                    var kind = f == Gest.Up ? ShotKind.Chip : f == Gest.Down ? ShotKind.Placed : f >= Gest.Left ? ShotKind.Stunning : ShotKind.Normal;
                    float pw = Mathf.Max(0.35f, charge);
                    QueueKick(c, () => c.Shoot(pw, side, Mathf.Lerp(1.2f, 2.1f, pw), kind), 0.05f);
                }
                else QueueKick(c, () => { c.PassToPoint(aim, true, PassStyle.StunningHigh); NotePass(c); }, 0.05f);
            }
        }

        Vector3 DefaultTarget(Footballer c)
        {
            Vector3 g = team.OppGoal;
            switch (match.restartType)
            {
                case RestartType.Corner: return new Vector3(g.x - team.attackDir * 8f, 0, 0);
                case RestartType.FreeKick:
                    if ((g - c.Pos).magnitude < 32f) return new Vector3(g.x, 0, -Mathf.Sign(c.Pos.z + 0.01f) * 2.4f);
                    break;
            }
            var best = team.BestPass(c, out _, out _, out _, team.AttackVec);
            return best != null ? best.Pos : c.Pos + team.AttackVec * 20f;
        }

        /// Online istemcide sarı ok önizlemesi için imleci yerelde de yürüt.
        public void PreviewTick(float dt)
        {
            var c = controlled;
            if (c == null || !c.HasBall || !SetPiece || c.state != PState.Holding) return;
            if ((spFor - match.restartPos).sqrMagnitude > 0.01f) { spFor = match.restartPos; spCursor = DefaultTarget(c); }
            spCursor += pad.move * 26f * dt;
            spCursor.x = Mathf.Clamp(spCursor.x, -Pitch.HalfL, Pitch.HalfL);
            spCursor.z = Mathf.Clamp(spCursor.z, -Pitch.HalfW, Pitch.HalfW);
        }

        // ------------------------------------------------------------ penaltı

        void TickPenalty(Footballer c)
        {
            c.SetMove(Vector3.zero, false);
            Vector3 mv = pad.move;
            if (team == match.restartTeam)
            {
                if (!c.HasBall || pendingKick != null) return;
                bool sw = pad.Get(Gest.RightSwipe, out Vector3 v);
                int f = -1;
                if (!sw && pad.Up(PadState.Shoot)) { f = TakeFlick(Gest.TShoot, out v); sw = f >= 0; }
                if (sw)
                {
                    float side = Mathf.Clamp(v.z * 1.3f, -1f, 1f);
                    bool high = v.y > 0.45f;
                    QueueKick(c, () => match.TakePenalty(c, side, high, 0.75f), 0.05f);
                }
                else if (pad.Up(PadState.Shoot) || pad.Up(PadState.Pass))
                {
                    // klavye/kumanda: yön tuşları
                    float side = Mathf.Clamp(mv.z * 1.2f, -1f, 1f);
                    bool high = Vector3.Dot(mv, team.AttackVec) > 0.5f;
                    QueueKick(c, () => match.TakePenalty(c, side, high, 0.75f), 0.05f);
                }
            }
            else if (c.IsKeeper && match.penaltyDive == 99)
            {
                bool sw = pad.Get(Gest.RightSwipe, out Vector3 v);
                if (!sw)
                    for (int b = 0; b < 3 && !sw; b++)
                        if (flickDir[b] >= 0 && Time.time - flickAt[b] < 0.5f) { v = flickV[b]; flickDir[b] = -1; sw = true; }
                if (sw)
                {
                    match.penaltyDive = Mathf.Abs(v.z) < 0.35f ? 0 : (int)Mathf.Sign(v.z);
                    match.penaltyDiveHigh = v.y > 0.45f;
                    GameData.T("kaleci seçti " + match.penaltyDive);
                }
                else if ((pad.Down(PadState.Pass) || pad.Down(PadState.Shoot)) && mv.sqrMagnitude > 0.05f)
                {
                    match.penaltyDive = Mathf.Abs(mv.z) < 0.35f ? 0 : (int)Mathf.Sign(mv.z);
                    match.penaltyDiveHigh = Vector3.Dot(mv, match.restartTeam.AttackVec) < -0.5f;
                }
            }
        }

        // ------------------------------------------------------------ ok önizlemesi

        /// eFootball'daki ok: pasın gideceği oyuncu/nokta (mavi), şutun hedefi (mavi, kalın) ya da duran top imleci (sarı).
        public bool AimPreview(out Vector3 to, out bool shot, out bool yellow)
        {
            to = default; shot = false; yellow = false;
            var c = controlled;
            if (c == null || !c.HasBall || c.state == PState.Kicking) return false;
            if (match.state != MatchState.Playing && match.state != MatchState.Restart && match.state != MatchState.KickOff) return false;
            if (Penalty) return false;
            Vector3 mv = pad.move;
            if (SetPiece && c.state == PState.Holding)
            {
                to = spCursor; yellow = true;
                if ((to - c.Pos).sqrMagnitude < 0.01f) to = DefaultTarget(c);
                return true;
            }
            if ((charging || pad.Held(PadState.Shoot)) && match.state == MatchState.Playing)
            {
                float side = ShotSide(c, mv);
                Vector3 g = team.OppGoal;
                to = new Vector3(g.x, 0, g.z + side * (Pitch.GoalHalfW - 0.45f));
                shot = true;
                return true;
            }
            Vector3 pref = mv.sqrMagnitude > 0.05f ? mv : c.transform.forward;
            if (manualAim || (pad.Held(PadState.Pass) && pad.HeldTime(PadState.Pass) > AimHold) || (pad.Held(PadState.Through) && pad.HeldTime(PadState.Through) > AimHold))
            {
                bool thr = pad.Held(PadState.Through);
                float held = thr ? pad.HeldTime(PadState.Through) : pad.HeldTime(PadState.Pass);
                to = c.Pos + pref.normalized * ManualDist(held, thr); to.y = 0;
                return true;
            }
            // ok yalnızca PAS / ARA PASI basılıyken görünür
            if (!pad.Held(PadState.Pass) && !pad.Held(PadState.Through)) return false;
            var target = team.BestPass(c, out _, out _, out _, pref);
            if (target == null) { to = c.Pos + pref.normalized * 18f; to.y = 0; return true; }
            to = target.Pos;
            if (pad.Held(PadState.Through)) to += target.transform.forward * 6f; // ara pası: koşu yoluna
            to.y = 0;
            return true;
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

        /// DEĞİŞTİR'i kaydırınca: o yöndeki en uygun takım arkadaşı
        Footballer InDirection(Footballer c, Vector3 dir)
        {
            dir.y = 0; dir.Normalize();
            Footballer best = null; float bs = -1f;
            foreach (var f in team.players)
            {
                if (f == c || f.IsKeeper || (f.controller != null && f.controller != this)) continue;
                Vector3 d = f.Pos - c.Pos; d.y = 0;
                float m = d.magnitude;
                if (m < 1f) continue;
                float cos = Vector3.Dot(d / m, dir);
                if (cos < 0.5f) continue;
                float sc = cos * 2f - m / 40f;
                if (sc > bs) { bs = sc; best = f; }
            }
            return best;
        }

        void DoPass(Footballer c, Vector3 mv, bool through, PassStyle style)
        {
            Vector3 pref = mv.sqrMagnitude > 0.05f ? mv : c.transform.forward;
            var target = team.BestPass(c, out _, out bool thr, out bool lob, pref);
            NotePass(c);
            bool lofted = style == PassStyle.High || style == PassStyle.Driven || style == PassStyle.StunningHigh;
            if (target == null)
            {
                // yön verilen yere pas
                c.PassToPoint(c.Pos + pref.normalized * 18f, lofted, style);
                return;
            }
            if (style == PassStyle.Normal && lob && !through) style = PassStyle.High;
            c.PassTo(target, through, lofted, style);
        }
    }
}
