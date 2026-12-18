using UnityEngine;

namespace GolGecesi
{
    /// Oyunun giriş noktası: stadyum, kamera, ses, arayüz; menü ↔ maç geçişi.
    public class GameRoot : MonoBehaviour
    {
        public CameraRig rig;
        public GameAudio audioHub;
        public GameUI ui;
        Match match;
        Ball ball;
        Transform marker;
        Transform[] others = new Transform[3];
        Material mateMat, rivalMat;
        int captureFrame;
        float captureStart;

        void Awake()
        {
            GameData.ReadArgs();
            Application.targetFrameRate = 60;
            // sahnedeki eski kamera/ışık varsa kaldır (kendi kurulumumuzu kullanıyoruz)
            foreach (var c in FindObjectsByType<Camera>(FindObjectsSortMode.None)) if (c.GetComponent<CameraRig>() == null) Destroy(c.gameObject);
            foreach (var l in FindObjectsByType<Light>(FindObjectsSortMode.None)) Destroy(l.gameObject);

            rig = CameraRig.Create();
            audioHub = GameAudio.Create();
            RebuildStadium();
            ball = CreateBall();
            ball.gameObject.SetActive(false);
            marker = CreateMarker(new Color(0.35f, 0.85f, 1f, 0.9f));
            CreateArrow();
            mateMat = MaterialLib.Transparent(new Color(0.4f, 1f, 0.45f, 0.85f), TexGen.Ring(128, false));
            rivalMat = MaterialLib.Transparent(new Color(1f, 0.55f, 0.2f, 0.85f), TexGen.Ring(128, false));
            for (int i = 0; i < others.Length; i++) { others[i] = CreateMarker(Color.white); others[i].localScale = Vector3.one * 1.3f; }
            NetGame.Create(this);
            ui = GameUI.Create(this);
            ApplyQuality();
            if (GameData.ControlsDemo) ui.ShowControls(0);

            bool netTest = GameData.LocalHost || GameData.LocalJoin || GameData.CloudHost || !string.IsNullOrEmpty(GameData.CloudJoin);
            if (!netTest && !GameData.MenuOnly && (GameData.AutoPlay || GameData.SimSeconds > 0 || !string.IsNullOrEmpty(GameData.CaptureDir))) StartMatch();
            if (GameData.SimSeconds > 0) { Time.captureFramerate = 20; QualitySettings.vSyncCount = 0; Application.targetFrameRate = -1; }
            if (!string.IsNullOrEmpty(GameData.CaptureDir))
            {
                System.IO.Directory.CreateDirectory(GameData.CaptureDir);
                if (!GameData.RealTime) Time.captureFramerate = 30;
                captureStart = Time.time;
            }
        }

        /// Ağ işleri sahne yüklendikten sonra başlar (NGO mesaj türlerini o an kaydediyor).
        System.Collections.IEnumerator Start()
        {
            yield return null;
            // online: ?oda=KOD bağlantısı (tarayıcı) ya da yerel test
            string url = Application.absoluteURL ?? "";
            int oi = url.IndexOf("oda=");
            if (oi >= 0)
            {
                string code = url.Substring(oi + 4); int amp = code.IndexOf('&'); if (amp >= 0) code = code.Substring(0, amp);
                ui.ShowOnline(true);
                NetGame.I.Join(code);
            }
            if (GameData.LocalHost) { ui.ShowOnline(true); NetGame.I.HostLocal(7788, GameData.OneVsOne ? 1 : 2); }
            if (GameData.LocalJoin) { ui.ShowOnline(true); NetGame.I.JoinLocal("127.0.0.1", 7788); }
            if (GameData.CloudHost) { ui.ShowOnline(true); NetGame.I.Host(GameData.OneVsOne ? 1 : 2); }
            if (!string.IsNullOrEmpty(GameData.CloudJoin)) { ui.ShowOnline(true); NetGame.I.Join(GameData.CloudJoin); }
        }

        public void ApplyQuality() => rig.ApplyQuality(GameData.Gfx);

        public void RebuildStadium()
        {
            StadiumBuilder.Build(GameData.Teams[GameData.HomeTeam], GameData.Teams[GameData.AwayTeam]);
            if (rig != null) ApplyQuality();
        }

        Ball CreateBall()
        {
            var g = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            g.name = "Top";
            g.transform.localScale = Vector3.one * Ball.Radius * 2f;
            var tex = BallTexture();
            var m = MaterialLib.LitTex(tex, Vector2.one, 0.55f);
            g.GetComponent<MeshRenderer>().sharedMaterial = m;
            var rb = g.AddComponent<Rigidbody>();
            rb.mass = 0.43f;
            rb.linearDamping = 0.12f;
            rb.angularDamping = 0.6f;
            rb.interpolation = RigidbodyInterpolation.Interpolate;
            rb.collisionDetectionMode = CollisionDetectionMode.ContinuousDynamic;
            var col = g.GetComponent<SphereCollider>();
            col.sharedMaterial = new PhysicsMaterial("Top") { bounciness = 0.65f, dynamicFriction = 0.4f, staticFriction = 0.4f,
                bounceCombine = PhysicsMaterialCombine.Average, frictionCombine = PhysicsMaterialCombine.Average };
            return g.AddComponent<Ball>();
        }

        static Texture2D BallTexture()
        {
            int w = 256, h = 128;
            var t = new Texture2D(w, h, TextureFormat.RGBA32, true);
            var px = new Color32[w * h];
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                {
                    float u = x / (float)w * Mathf.PI * 2f, v = y / (float)h * Mathf.PI;
                    Vector3 p = new Vector3(Mathf.Sin(v) * Mathf.Cos(u), Mathf.Cos(v), Mathf.Sin(v) * Mathf.Sin(u));
                    // 12 beşgen yönü (ikosahedron köşeleri)
                    float phi = 1.618f;
                    Vector3[] dirs = { new Vector3(0, 1, phi), new Vector3(0, -1, phi), new Vector3(0, 1, -phi), new Vector3(0, -1, -phi),
                        new Vector3(1, phi, 0), new Vector3(-1, phi, 0), new Vector3(1, -phi, 0), new Vector3(-1, -phi, 0),
                        new Vector3(phi, 0, 1), new Vector3(-phi, 0, 1), new Vector3(phi, 0, -1), new Vector3(-phi, 0, -1) };
                    float best = -1;
                    foreach (var d in dirs) best = Mathf.Max(best, Vector3.Dot(p, d.normalized));
                    Color c = best > 0.93f ? new Color(0.1f, 0.12f, 0.16f) : new Color(0.97f, 0.97f, 0.97f);
                    if (best > 0.91f && best <= 0.93f) c = new Color(0.85f, 0.2f, 0.15f);
                    px[y * w + x] = c;
                }
            t.SetPixels32(px);
            t.Apply(true);
            return t;
        }

        // mavi yön oku (pas / şut hedefi)
        MeshFilter arrowMf; Mesh arrowMesh; MeshRenderer arrowR; Material arrowBlue, arrowYellow;
        void CreateArrow()
        {
            var go = new GameObject("YonOku");
            arrowMf = go.AddComponent<MeshFilter>();
            arrowMesh = new Mesh { name = "Ok" };
            arrowMesh.MarkDynamic();
            arrowMf.sharedMesh = arrowMesh;
            var r = go.AddComponent<MeshRenderer>();
            arrowBlue = MaterialLib.Transparent(new Color(0.25f, 0.62f, 1f, 0.42f));
            arrowYellow = MaterialLib.Transparent(new Color(1f, 0.86f, 0.15f, 0.85f));
            r.sharedMaterial = arrowBlue;
            arrowR = r;
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            go.SetActive(false);
        }

        void UpdateArrow(Vector3 a, Vector3 b, bool shot, bool yellow = false)
        {
            arrowR.sharedMaterial = yellow ? arrowYellow : arrowBlue;
            Vector3 d = b - a; d.y = 0;
            float len = d.magnitude;
            var go = arrowMf.gameObject;
            if (len < 2.2f) { go.SetActive(false); return; }
            go.SetActive(true);
            Vector3 f = d / len, r = new Vector3(f.z, 0, -f.x);
            float y = 0.05f, start = 0.9f, head = Mathf.Min(1.4f, len * 0.3f);
            float w = shot ? 0.34f : 0.28f, hw = shot ? 1.0f : 0.85f;
            Vector3 p0 = a + f * start, p1 = a + f * (len - head), p2 = a + f * len;
            p0.y = p1.y = p2.y = y;
            var v = new[] { p0 - r * w, p0 + r * w, p1 + r * w, p1 - r * w, p1 - r * hw, p1 + r * hw, p2 };
            arrowMesh.Clear();
            arrowMesh.vertices = v;
            arrowMesh.triangles = new[] { 0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 5, 0, 2, 1, 0, 3, 2 };
            arrowMesh.RecalculateBounds();
        }

        Transform CreateMarker(Color col)
        {
            var q = GameObject.CreatePrimitive(PrimitiveType.Quad);
            q.name = "SeciliOyuncu";
            Destroy(q.GetComponent<Collider>());
            q.transform.rotation = Quaternion.Euler(90, 0, 0);
            q.transform.localScale = Vector3.one * 1.6f;
            var m = MaterialLib.Transparent(col, TexGen.Ring(128, false));
            var r = q.GetComponent<MeshRenderer>();
            r.sharedMaterial = m;
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            q.SetActive(false);
            return q.transform;
        }

        public void StartMatch()
        {
            if (match != null) Destroy(match.gameObject);
            Time.timeScale = 1f;
            InputHub.ClearAll();
            RebuildStadium();
            ball.gameObject.SetActive(true);
            var go = new GameObject("Mac");
            match = go.AddComponent<Match>();
            var home = GameData.Teams[GameData.HomeTeam];
            match.Setup(home, GameData.AwayKit(home, GameData.Teams[GameData.AwayTeam]), ball, audioHub);
            rig.menuOrbit = false;
            rig.mode = GameData.Cam;
            rig.Snap();
            ui.ShowHud(match);
            match.Say($"{match.teams[0].info.name}\n<size=48>-</size>\n{match.teams[1].info.name}", 2.5f);
        }

        /// Online maç: takımlar/süre ev sahibinden gelir. replica = bu cihaz simüle etmez (istemci).
        public Match StartOnlineMatch(int home, int away, int minutes, Difficulty diff, System.Collections.Generic.List<HumanSlot> slots, bool replica)
        {
            if (match != null) Destroy(match.gameObject);
            Time.timeScale = 1f;
            InputHub.ClearAll();
            GameData.HomeTeam = home; GameData.AwayTeam = away; GameData.MatchMinutes = minutes; GameData.Diff = diff;
            RebuildStadium();
            ball.gameObject.SetActive(true);
            var go = new GameObject("Mac");
            match = go.AddComponent<Match>();
            var h = GameData.Teams[home];
            match.Setup(h, GameData.AwayKit(h, GameData.Teams[away]), ball, audioHub, slots, replica);
            rig.menuOrbit = false;
            rig.mode = GameData.Cam;
            rig.Snap();
            ui.ShowHud(match);
            match.Say($"{match.teams[0].info.name}\n<size=48>-</size>\n{match.teams[1].info.name}", 2.5f);
            return match;
        }

        public void EndMatch() => EndMatch(true);

        public void EndMatch(bool leaveNet)
        {
            if (leaveNet) NetGame.I?.MatchEnded();
            Time.timeScale = 1f;
            if (match != null) Destroy(match.gameObject);
            match = null;
            Match.Current = null;
            ball.gameObject.SetActive(false);
            marker.gameObject.SetActive(false);
            rig.menuOrbit = true;
            ui.ShowMenu();
        }

        /// -girdisinama: insan kontrollerini sahte dokunmatik girdiyle dener (kaydırmalar, çalımlar, savunma, duran toplar).
        int ctrlTab; bool gtFwd = true, gtFired;
        float gtStart = -1f; int gtIdx; Footballer gtOwner; bool gtRestartDone; float gtSp = -1f; Vector3 gtSpFor;
        readonly bool[] gtPrev = new bool[(int)InputHub.B.Count];
        int gtFlickB = -1, gtFlickD; Vector2 gtFlickV;
        float gtLaterAt = -1f; int gtLaterCode; Vector2 gtLaterV;
        static readonly string[] GtNames = { "pasSol", "incelik", "deparKaydir", "pasYukari", "pasSol", "araPasAsagi", "sutYukari", "calim0", "calim45", "calim90", "calim135", "calim180",
            "ucluDepar", "yay", "aniDurus", "duvar", "iptal", "elle", "sombrero", "elastiko", "sutYana", "pasVerKos", "yayDepar" };
        static readonly string[] GtSkills = { "calim0", "calim90", "calim135", "ucluDepar", "elastiko", "calim180", "sombrero", "yay", "calim45", "yayDepar", "soleTurn", "aniDurus" };

        void Hold(InputHub.B b, bool on) { if (on) InputHub.TouchHeld[(int)b] = true; }
        void Flick(InputHub.B b, int dir, Vector2 v) { gtFlickB = (int)b; gtFlickD = dir; gtFlickV = v; }

        void Update()
        {
            if (GameData.ControlsDemo) { int tab = Mathf.Min(4, (int)(Time.time / 2.6f)); if (tab != ctrlTab) { ctrlTab = tab; ui.ShowControls(tab); } }
            if (!GameData.InputTest || Match.Current == null) return;
            InputHub.AnyTouchUsed = true;
            var m = Match.Current;
            var c = m.LocalControlled;
            System.Array.Clear(InputHub.TouchHeld, 0, InputHub.TouchHeld.Length);
            InputHub.TouchMove = Vector2.zero;
            if (c == null) return;
            if (gtLaterAt > 0 && Time.time >= gtLaterAt) { InputHub.Push(gtLaterCode, gtLaterV); gtLaterAt = -1f; }
            var cam = Camera.main.transform;
            Vector3 f = cam.forward; f.y = 0; f.Normalize();
            Vector3 r = new Vector3(f.z, 0, -f.x);
            System.Func<Vector3, Vector2> scr = w => { w.y = 0; w.Normalize(); return new Vector2(Vector3.Dot(w, r), Vector3.Dot(w, f)); };
            var me = m.LocalTeam;

            if (GameData.TestRestart != null && !gtRestartDone && m.state == MatchState.Playing && m.stateTimer > 1.5f)
            {
                gtRestartDone = true;
                var tr = GameData.TestRestart;
                Team t = tr == "penaltikaleci" ? me.opp : me;
                Vector3 g = t.OppGoal;
                if (tr.StartsWith("penalti") || tr == "macsonu") m.BeginRestart(RestartType.Penalty, t, g - t.AttackVec * 11f);
                else if (tr == "serbest") m.BeginRestart(RestartType.FreeKick, t, g - t.AttackVec * 24f + new Vector3(0, 0, 6f));
                else if (tr == "kaleci")
                {
                    // rakip kaleci topu elinde tutuyor; bizim oyuncu çizgiye yakın, BASKI ile üstüne gidecek
                    var k = me.opp.keeper;
                    m.ball.SetOwner(k); k.SetState(PState.Holding, 99f);
                    c.transform.position = k.Pos + new Vector3(-me.opp.attackDir * 0.5f, 0, 1.2f);
                }
                else if (tr == "seripenalti") m.StartShootout();
                else if (tr == "altingol") m.StartGoldenGoal();
                else if (tr == "korner") m.BeginRestart(RestartType.Corner, t, new Vector3(g.x - t.attackDir * 0.3f, 0, Pitch.HalfW - 0.3f));
                GameData.T("duran top kuruldu: " + tr);
            }

            if (GameData.TestRestart == "macsonu" && m.goals.Count > 0 && !m.replaying && m.state == MatchState.Playing && m.stateTimer > 3f) m.TestEnd();
            if (GameData.TestRestart == "kaleci" && m.ball.owner != null && m.ball.owner.IsKeeper && Time.frameCount % 15 == 0)
                GameData.T($"kaleciye uzaklık {(m.ball.owner.Pos - c.Pos).magnitude:0.00} elinde={m.InHands(m.ball.owner)} topx={m.ball.Pos.x:0.00}");
            bool pen = m.state == MatchState.Restart && m.restartType == RestartType.Penalty;
            if (pen)
            {
                if (gtSp < 0 || (gtSpFor - m.restartPos).sqrMagnitude > 0.01f) { gtSp = Time.time; gtSpFor = m.restartPos; }
                float pt = Time.time - gtSp;
                bool keeperSide = m.restartTeam != me;
                if (keeperSide ? (pt > 1.2f && pt - Time.deltaTime <= 1.2f) : (pt > 2.6f && pt - Time.deltaTime <= 2.6f))
                {
                    var v = new Vector2(Random.value < 0.5f ? -0.7f : 0.7f, Random.value < 0.5f ? 0.7f : 0.1f);
                    GameData.T("deneme: penaltı kaydır " + v);
                    InputHub.Push(Gest.RightSwipe, v.normalized);
                }
                return;
            }

            if (m.state == MatchState.KickOff && m.ball.owner == c) { Hold(InputHub.B.Pass, Time.frameCount % 20 < 3); FinishFlicks(); return; }
            bool setPiece = m.state == MatchState.Restart && m.ball.owner == c && c.state == PState.Holding;
            if (setPiece)
            {
                if (gtSp < 0 || (gtSpFor - m.restartPos).sqrMagnitude > 0.01f) { gtSp = Time.time; gtSpFor = m.restartPos; }
                float st = Time.time - gtSp;
                if (st < 0.8f) InputHub.TouchMove = new Vector2(0.4f, 0.6f);
                if (m.restartType == RestartType.FreeKick && (c.team.OppGoal - c.Pos).magnitude < 38f)
                {
                    Hold(InputHub.B.Shoot, st > 1.2f && st < 1.8f);
                    if (st > 1.2f && st < 1.8f) Flick(InputHub.B.Shoot, Gest.Right, new Vector2(1, 0.2f));
                }
                else
                {
                    Hold(InputHub.B.Pass, st > 1.2f && st < 1.3f);
                    if (st > 1.2f && st < 1.3f) Flick(InputHub.B.Pass, Gest.Up, new Vector2(0, 1));
                }
                FinishFlicks();
                return;
            }

            Vector3 goalDir = c.team.OppGoal - c.Pos; goalDir.y = 0;
            if (GameData.SkillDemo)
            {
                // vitrin: orta sahada ileri geri gidip gel (sahadan çıkmasın)
                Vector3 tgt = new Vector3(c.team.attackDir * (gtFwd ? 28f : -8f), 0, gtFwd ? 8f : -8f);
                if ((tgt - c.Pos).magnitude < 7f) gtFwd = !gtFwd;
                goalDir = tgt - c.Pos; goalDir.y = 0;
            }
            if (m.ball.owner == c)
            {
                var names = GameData.SkillDemo ? GtSkills : GtNames;
                if (gtOwner != c || gtStart < 0) { gtOwner = c; gtStart = Time.time; gtIdx = (gtIdx + 1) % names.Length; gtFired = false; }
                float t = Time.time - gtStart;
                if (t > 1.8f) { gtStart = Time.time; gtIdx = (gtIdx + 1) % names.Length; t = 0; gtFired = false; }
                string a = names[gtIdx];
                if (t < Time.deltaTime * 1.5f) GameData.T("deneme: " + a);
                InputHub.TouchMove = scr(goalDir) * 0.8f;
                bool at(float x) { if (t < x || gtFired) return false; gtFired = true; return true; }
                switch (a)
                {
                    case "pasYukari": Hold(InputHub.B.Pass, t > 0.2f && t < 0.3f); if (t > 0.2f && t < 0.3f) Flick(InputHub.B.Pass, Gest.Up, Vector2.up); break;
                    case "pasSol": Hold(InputHub.B.Pass, t > 0.2f && t < 0.3f); if (t > 0.2f && t < 0.3f) Flick(InputHub.B.Pass, Gest.Left, Vector2.left); break;
                    case "araPasAsagi": Hold(InputHub.B.Through, t > 0.2f && t < 0.3f); if (t > 0.2f && t < 0.3f) Flick(InputHub.B.Through, Gest.Down, Vector2.down); break;
                    case "sutYukari": Hold(InputHub.B.Shoot, t > 0.2f && t < 0.6f); if (t > 0.2f && t < 0.6f) Flick(InputHub.B.Shoot, Gest.Up, Vector2.up); break;
                    case "sutYana": Hold(InputHub.B.Shoot, t > 0.2f && t < 0.6f); if (t > 0.2f && t < 0.6f) Flick(InputHub.B.Shoot, Gest.Right, Vector2.right); break;
                    case "calim0": case "calim45": case "calim90": case "calim135": case "calim180":
                    {
                        Hold(InputHub.B.Sprint, true);
                        float ang = float.Parse(a.Substring(5));
                        if (at(0.4f)) InputHub.Push(Gest.LeftSwipe, scr(Quaternion.Euler(0, ang, 0) * c.transform.forward));
                        break;
                    }
                    case "ucluDepar": if (at(0.3f)) InputHub.Push(Gest.TripleBase + Gest.TSprint); break;
                    case "yay": if (at(0.3f)) InputHub.Push(Gest.LeftArc, new Vector2(1, 0)); break;
                    case "yayDepar": Hold(InputHub.B.Sprint, true); if (at(0.3f)) InputHub.Push(Gest.LeftArc, new Vector2(-1, 0)); break;
                    case "aniDurus": if (at(0.3f)) InputHub.Push(Gest.LeftDouble); break;
                    case "duvar": case "pasVerKos":
                        Hold(InputHub.B.Pass, t > 0.2f && t < 0.3f);
                        if (at(0.3f)) { gtLaterAt = Time.time + 0.3f; gtLaterCode = a == "duvar" ? Gest.LeftSwipe : Gest.LeftHoldSwipe; gtLaterV = scr(goalDir); }
                        break;
                    case "incelik": if (at(0.4f)) InputHub.Push(Gest.LeftSwipe, scr(Quaternion.Euler(0, 40, 0) * c.transform.forward)); break;
                    case "deparKaydir":
                        Hold(InputHub.B.Pass, t > 0.2f && t < 0.3f);
                        if (at(0.3f)) { gtLaterAt = Time.time + 0.25f; gtLaterCode = Gest.Flick(Gest.TSprint, Gest.Up); gtLaterV = Vector2.up; }
                        break;
                    case "iptal": Hold(InputHub.B.Shoot, t > 0.2f && t < 0.5f); if (at(0.56f)) InputHub.Push(Gest.LeftDouble); break;
                    case "elle": Hold(InputHub.B.Pass, t > 0.2f && t < 1.0f); break;
                    case "sombrero": Hold(InputHub.B.Sprint, true); if (at(0.3f)) InputHub.Push(Gest.LeftDouble); break;
                    case "soleTurn": Hold(InputHub.B.Sprint, true); if (at(0.3f)) InputHub.Push(Gest.LeftHoldSwipe, scr(-c.transform.forward)); break;
                    case "elastiko": Hold(InputHub.B.Sprint, true); if (at(0.3f)) InputHub.Push(Gest.LeftHoldSwipe, scr(c.transform.right)); break;
                }
            }
            else if (m.ball.owner != null && m.ball.owner.team != c.team)
            {
                gtStart = -1f;
                float t = Time.time % 6f;
                float dd = (m.ball.owner.Pos - c.Pos).magnitude;
                Hold(InputHub.B.Pass, t < 4f);
                if (t > 3.9f && t < 4f) Flick(InputHub.B.Pass, Gest.Up, Vector2.up);
                Hold(InputHub.B.Sprint, dd > 5f);
                if (dd < 1.7f && Time.frameCount % 20 == 0) InputHub.Push(Gest.DoubleBase + Gest.TPass);
                if (t > 4.5f && t < 4.6f) { Hold(InputHub.B.Through, true); Flick(InputHub.B.Through, Gest.Right, Vector2.right); }
                if (t > 5.2f && dd < 2.5f) Hold(InputHub.B.Shoot, true);
            }
            else
            {
                gtStart = -1f;
                InputHub.TouchMove = scr(m.ball.Pos - c.Pos);
                Hold(InputHub.B.Sprint, true);
            }
            FinishFlicks();
        }

        /// Kaydırarak bırakma: tuş bırakıldığı karede yön kodu gönderilir (gerçek dokunmatikteki gibi).
        void FinishFlicks()
        {
            for (int i = 0; i < gtPrev.Length; i++)
            {
                bool now = InputHub.TouchHeld[i];
                if (gtPrev[i] && !now && gtFlickB == i)
                {
                    int gb = Gest.ButtonOf((InputHub.B)i);
                    if (gb >= 0) InputHub.Push(Gest.Flick(gb, gtFlickD), gtFlickV);
                }
                gtPrev[i] = now;
            }
            // tuş basılıyken planlanan kaydırma bırakılana kadar saklanır
            if (gtFlickB >= 0 && !InputHub.TouchHeld[gtFlickB] && !gtPrev[gtFlickB]) gtFlickB = -1;
        }

        int lastGoalSum;
        void LateUpdate()
        {
            StadiumBuilder.TickCrowd();
            {
                var mm = Match.Current;
                int sum = mm != null ? mm.score[0] + mm.score[1] : 0;
                if (mm != null && sum > lastGoalSum) StadiumBuilder.Cheer(5f);   // gol: tribün zıplar (istemcide de)
                lastGoalSum = sum;
            }
            var m = Match.Current;
            if (m != null && m.LocalControlled != null)
            {
                marker.gameObject.SetActive(true);
                marker.position = m.LocalControlled.Pos + Vector3.up * 0.03f;
            }
            else marker.gameObject.SetActive(false);
            // mavi ok: pas / ara pası / şut nereye gidecek
            var hc = m != null ? m.humanControl : null;
            if (hc != null && m.replica) { PadState.ReadLocal(out var rmv, out int rmask); m.localPad.Set(rmv, rmask); m.localPad.gests.AddRange(PadState.LocalGests); hc.PreviewTick(Time.deltaTime); } // online istemci
            if (hc != null && !GameData.AutoPlay && !m.paused && hc.AimPreview(out var aimTo, out bool aimShot, out bool aimYellow))
                UpdateArrow(hc.controlled.Pos, aimTo, aimShot, aimYellow);
            else arrowMf.gameObject.SetActive(false);
            // online: diğer insanların oyuncuları (takım arkadaşı yeşil, rakip turuncu)
            for (int i = 0; i < others.Length; i++)
            {
                HumanControl h = null;
                if (m != null) { int k = 0; foreach (var x in m.humans) if (x != m.humanControl && k++ == i) { h = x; break; } }
                bool on = h != null && h.controlled != null;
                others[i].gameObject.SetActive(on);
                if (on)
                {
                    others[i].position = h.controlled.Pos + Vector3.up * 0.025f;
                    others[i].GetComponent<MeshRenderer>().sharedMaterial = h.team == m.LocalTeam ? mateMat : rivalMat;
                }
            }

            if (GameData.SimSeconds > 0 && m != null)
            {
                if (Time.frameCount % 400 == 0) Debug.Log("[SIM] " + m.StatsText() + $" top={m.ball.Pos}");
                if (Time.time > GameData.SimSeconds) { Debug.Log("[SIM-SON] " + m.StatsText()); Application.Quit(); }
            }
            if (!string.IsNullOrEmpty(GameData.CaptureDir))
            {
                captureFrame++;
                if (GameData.RealTime && captureFrame % 15 != 0) { if (Time.time - captureStart > GameData.CaptureSeconds) Application.Quit(); return; }
                ScreenCapture.CaptureScreenshot(System.IO.Path.Combine(GameData.CaptureDir, $"kare_{captureFrame:00000}.png"));
                if (Time.time - captureStart > GameData.CaptureSeconds) Application.Quit();
            }
        }
    }
}
