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
            if (GameData.LocalHost) { ui.ShowOnline(true); NetGame.I.HostLocal(7788); }
            if (GameData.LocalJoin) { ui.ShowOnline(true); NetGame.I.JoinLocal("127.0.0.1", 7788); }
            if (GameData.CloudHost) { ui.ShowOnline(true); NetGame.I.Host(); }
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
        MeshFilter arrowMf; Mesh arrowMesh;
        void CreateArrow()
        {
            var go = new GameObject("YonOku");
            arrowMf = go.AddComponent<MeshFilter>();
            arrowMesh = new Mesh { name = "Ok" };
            arrowMesh.MarkDynamic();
            arrowMf.sharedMesh = arrowMesh;
            var r = go.AddComponent<MeshRenderer>();
            r.sharedMaterial = MaterialLib.Transparent(new Color(0.25f, 0.62f, 1f, 0.78f));
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            go.SetActive(false);
        }

        void UpdateArrow(Vector3 a, Vector3 b, bool shot)
        {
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

        /// -girdisinama: insan kontrollerini sahte girdiyle dener (sür, pas ver, şut çek).
        void Update()
        {
            if (!GameData.InputTest || Match.Current == null) return;
            var m = Match.Current;
            var c = m.LocalControlled;
            System.Array.Clear(InputHub.TouchHeld, 0, InputHub.TouchHeld.Length);
            InputHub.TouchMove = Vector2.zero;
            if (c == null) return;
            Vector3 target = m.ball.owner == c ? c.team.OppGoal : m.ball.Pos;
            Vector3 d = target - c.Pos; d.y = 0;
            var cam = Camera.main.transform;
            Vector3 f = cam.forward; f.y = 0; f.Normalize();
            Vector3 r = new Vector3(f.z, 0, -f.x);
            InputHub.TouchMove = new Vector2(Vector3.Dot(d.normalized, r), Vector3.Dot(d.normalized, f));
            float t = Time.time % 4f;
            if (m.ball.owner == c)
            {
                float dg = d.magnitude;
                if (dg < 24f) InputHub.TouchHeld[(int)InputHub.B.Shoot] = t % 1f < 0.6f;
                else if (m.Pressure(c) > 0.6f || m.state != MatchState.Playing)
                    InputHub.TouchHeld[(int)(t < 2f ? InputHub.B.Pass : InputHub.B.Lofted)] = t % 1f < 0.15f;
                InputHub.TouchHeld[(int)InputHub.B.Sprint] = true;
            }
            else if (m.ball.owner != null && m.ball.owner.team != c.team)
            {
                // eFootball savunması: BASKI basılı, arada İKİLİ BASKI
                InputHub.TouchMove = Vector2.zero;
                InputHub.TouchHeld[(int)InputHub.B.Pass] = true;
                InputHub.TouchHeld[(int)InputHub.B.Through] = t > 2f;
                InputHub.TouchHeld[(int)InputHub.B.Sprint] = (m.ball.owner.Pos - c.Pos).magnitude > 5f;
            }
        }

        void LateUpdate()
        {
            var m = Match.Current;
            if (m != null && m.LocalControlled != null)
            {
                marker.gameObject.SetActive(true);
                marker.position = m.LocalControlled.Pos + Vector3.up * 0.03f;
            }
            else marker.gameObject.SetActive(false);
            // mavi ok: pas / ara pası / şut nereye gidecek
            var hc = m != null ? m.humanControl : null;
            if (hc != null && m.replica) { PadState.ReadLocal(out var rmv, out int rmask); m.localPad.Set(rmv, rmask); } // online istemci
            if (hc != null && !GameData.AutoPlay && !m.paused && hc.AimPreview(out var aimTo, out bool aimShot))
                UpdateArrow(hc.controlled.Pos, aimTo, aimShot);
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
