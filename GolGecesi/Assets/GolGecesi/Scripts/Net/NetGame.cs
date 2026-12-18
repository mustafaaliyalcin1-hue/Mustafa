using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Unity.Collections;
using Unity.Netcode;
using Unity.Netcode.Transports.UTP;
using Unity.Services.Authentication;
using Unity.Services.Core;
using Unity.Services.Multiplayer;
using UnityEngine;

namespace GolGecesi
{
    /// Online 1'e 1 (2 kişi) ya da 2'ye 2 (en çok 4 kişi).
    /// Yetki: maçı yalnızca odayı kuran (ev sahibi) simüle eder. Diğerleri girdilerini (hareket + tuşlar) yollar,
    /// ev sahibi saniyede 20 kez maç karesini (22 oyuncu, top, skor, süre, kim kimi yönetiyor) herkese yollar.
    /// Yuvaları (hangi oyuncu hangi takımda) ev sahibi dağıtır. Boş yerleri yapay zekâ oynar.
    /// Bağlantı: Unity Multiplayer Services oturumu (oda kodu) + Relay; tarayıcı ve telefon birlikte oynayabilsin diye herkes WSS kullanır.
    public class NetGame : MonoBehaviour
    {
        public static NetGame I;
        public enum Phase { Off, Connecting, Lobby, Playing }
        public Phase phase;
        public string code = "", status = "";
        public bool IsHost => nm != null && nm.IsServer;
        public ulong LocalId => nm != null ? nm.LocalClientId : 0;
        public Action Changed;

        public class Member { public ulong id; public int side; public int slot; }
        public readonly List<Member> members = new List<Member>();
        /// Takım başına insan sayısı: 1 = 1'e 1 (2 kişi), 2 = 2'ye 2 (4 kişi). Ev sahibi seçer, lobiyle istemcilere gider.
        public int teamSize = 2;
        public int MaxMembers => teamSize * 2;
        public int homeTeam, awayTeam, minutes = 4, diff = 1;

        GameRoot root;
        NetworkManager nm;
        UnityTransport utp;
        ISession session;
        bool handlers;

        const string MLobby = "gg.lobi", MPick = "gg.takim", MStart = "gg.basla", MInput = "gg.girdi", MSnap = "gg.kare", MEvent = "gg.olay";
        const float SnapRate = 20f, InputRate = 30f;
        const int Players = 22;

        class Remote
        {
            public PadState pad = new PadState();
            public Queue<(Vector3 mv, int held, int taps, List<(int, Vector3)> g)> q = new Queue<(Vector3, int, int, List<(int, Vector3)>)>();
            public Vector3 lastMv; public int lastHeld, pendingRelease, carryTaps;
            public readonly List<(int, Vector3)> carryG = new List<(int, Vector3)>();
        }
        readonly Dictionary<ulong, Remote> remotes = new Dictionary<ulong, Remote>();
        float snapTimer, inputTimer, logTimer;
        int tapsAcc, lastMask;
        readonly List<(int code, Vector3 v)> gestAcc = new List<(int, Vector3)>();

        class Snap
        {
            public float t;
            public byte state, half, s0, s1, rside, rtype, owner;
            public float clock;
            public byte added;
            public Vector3 ball;
            public Vector3[] pos = new Vector3[Players];
            public float[] yaw = new float[Players];
            public byte[] st = new byte[Players];
            public sbyte[] dive = new sbyte[Players];
            public byte[] ctrl = new byte[4], charge = new byte[4];
        }
        readonly List<Snap> snaps = new List<Snap>();
        float lastSnapT, lastSnapRecv;
        MatchState lastState = MatchState.KickOff;
        int lastHalf = 1;

        public static NetGame Create(GameRoot r)
        {
            var go = new GameObject("Ag");
            DontDestroyOnLoad(go);
            I = go.AddComponent<NetGame>();
            I.root = r;
            return I;
        }

        void Set(Phase p, string s) { phase = p; status = s; Changed?.Invoke(); }

        // ------------------------------------------------------------ Kurulum

        void EnsureManager(bool webSockets)
        {
            if (nm == null)
            {
                var go = new GameObject("NetworkManager");
                DontDestroyOnLoad(go);
                utp = go.AddComponent<UnityTransport>();
                nm = go.AddComponent<NetworkManager>();
                if (nm.NetworkConfig == null) nm.NetworkConfig = new NetworkConfig();
                nm.NetworkConfig.NetworkTransport = utp;
                nm.NetworkConfig.EnableSceneManagement = false;
                nm.NetworkConfig.ConnectionApproval = false;
                nm.NetworkConfig.TickRate = 30;
                nm.SetSingleton();
                nm.OnClientConnectedCallback += OnClientConnected;
                nm.OnClientDisconnectCallback += OnClientDisconnected;
                nm.OnClientStarted += RegisterHandlers;
                nm.OnServerStarted += RegisterHandlers;
                nm.OnClientStopped += _ => handlers = false;
                nm.OnTransportFailure += () => Lost("Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.");
            }
            utp.UseWebSockets = webSockets;
        }

        void RegisterHandlers()
        {
            if (handlers) return;
            handlers = true;
            var cm = nm.CustomMessagingManager;
            cm.RegisterNamedMessageHandler(MLobby, OnLobby);
            cm.RegisterNamedMessageHandler(MPick, OnPick);
            cm.RegisterNamedMessageHandler(MStart, OnStart);
            cm.RegisterNamedMessageHandler(MInput, OnInput);
            cm.RegisterNamedMessageHandler(MSnap, OnSnap);
            cm.RegisterNamedMessageHandler(MEvent, OnEvent);
        }

        static async Task InitServices()
        {
            if (UnityServices.State != ServicesInitializationState.Initialized)
            {
                // Her açılışta ayrı profil: aynı tarayıcıda iki sekme ya da aynı bilgisayarda iki kopya ayrı oyuncu olsun.
                var opt = new InitializationOptions().SetProfile("p" + UnityEngine.Random.Range(0, 1000000));
                await UnityServices.InitializeAsync(opt);
            }
            if (!AuthenticationService.Instance.IsSignedIn) await AuthenticationService.Instance.SignInAnonymouslyAsync();
        }

        static NetworkOptions Wss => new NetworkOptions { RelayProtocol = RelayProtocol.WSS };

        public async void Host(int size = 2)
        {
            if (phase != Phase.Off) return;
            teamSize = Mathf.Clamp(size, 1, 2);
            Set(Phase.Connecting, "Oda kuruluyor…");
            try
            {
                await InitServices();
                EnsureManager(true);
                var opts = new SessionOptions { MaxPlayers = MaxMembers, IsPrivate = true }.WithRelayNetwork().WithNetworkOptions(Wss);
                session = await MultiplayerService.Instance.CreateSessionAsync(opts);
                code = session.Code;
                Debug.Log("[AG] oda kodu: " + code);
                BecomeLobbyHost();
            }
            catch (Exception e) { Fail("Oda kurulamadı", e); }
        }

        public async void Join(string c)
        {
            if (phase != Phase.Off) return;
            c = (c ?? "").Trim().ToUpperInvariant();
            if (c.Length < 4) { Set(Phase.Off, "Kodu kontrol et"); return; }
            Set(Phase.Connecting, "Odaya bağlanılıyor…");
            try
            {
                await InitServices();
                EnsureManager(true);
                session = await MultiplayerService.Instance.JoinSessionByCodeAsync(c, new JoinSessionOptions().WithNetworkOptions(Wss));
                code = session.Code;
                Set(Phase.Lobby, "Bağlanıldı. Ev sahibi maçı başlatacak.");
            }
            catch (Exception e) { Fail("Odaya girilemedi", e); }
        }

        /// Test: Unity hizmetleri olmadan aynı makinede doğrudan bağlantı (-yerelhost / -yerelkatil).
        public void HostLocal(ushort port, int size = 2)
        {
            teamSize = Mathf.Clamp(size, 1, 2);
            EnsureManager(false);
            utp.SetConnectionData("127.0.0.1", port, "0.0.0.0");
            if (!nm.StartHost()) { Set(Phase.Off, "Yerel sunucu açılamadı"); return; }
            code = "YEREL";
            BecomeLobbyHost();
        }

        public void JoinLocal(string ip, ushort port)
        {
            EnsureManager(false);
            utp.SetConnectionData(ip, port);
            Set(Phase.Connecting, "Yerel sunucuya bağlanılıyor…");
            if (!nm.StartClient()) Set(Phase.Off, "Bağlanılamadı");
        }

        void Fail(string msg, Exception e)
        {
            Debug.LogWarning("[AG] " + msg + ": " + e);
            string why = e.Message;
            if (why.Length > 90) why = why.Substring(0, 90) + "…";
            Shutdown();
            Set(Phase.Off, msg + "\n<size=22>" + why + "</size>");
        }

        public void Leave()
        {
            Shutdown();
            Set(Phase.Off, "");
        }

        async void Shutdown()
        {
            var s = session;
            session = null;
            members.Clear(); remotes.Clear(); snaps.Clear();
            code = "";
            try
            {
                if (s != null) await s.LeaveAsync();
            }
            catch (Exception e) { Debug.LogWarning("[AG] ayrılma: " + e.Message); }
            if (nm != null && nm.IsListening) nm.Shutdown();
            handlers = false;
        }

        void Lost(string msg)
        {
            bool wasPlaying = phase == Phase.Playing;
            Shutdown();
            phase = Phase.Off; status = msg;
            if (wasPlaying || Match.Current != null) root.EndMatch(false);
            Changed?.Invoke();
        }

        // ------------------------------------------------------------ Lobi

        void BecomeLobbyHost()
        {
            members.Clear();
            members.Add(new Member { id = nm.LocalClientId, side = 0 });
            homeTeam = GameData.HomeTeam; awayTeam = GameData.AwayTeam;
            minutes = GameData.MatchMinutes; diff = (int)GameData.Diff;
            Set(Phase.Lobby, "Arkadaşlarını bekle, sonra maçı başlat.");
            BroadcastLobby();
        }

        int CountSide(int s) { int n = 0; foreach (var m in members) if (m.side == s) n++; return n; }

        void OnClientConnected(ulong id)
        {
            if (!IsHost)
            {
                if (phase == Phase.Connecting) Set(Phase.Lobby, "Bağlanıldı. Ev sahibi maçı başlatacak.");
                return;
            }
            if (id == nm.LocalClientId) return;
            if (phase != Phase.Lobby || members.Count >= MaxMembers) { nm.DisconnectClient(id); return; }
            // önce ev sahibinin takımı dolsun (takım arkadaşı), sonra rakip takım
            // 1'e 1: gelen rakip takıma geçer
            members.Add(new Member { id = id, side = CountSide(0) < teamSize && teamSize > 1 ? 0 : CountSide(1) < teamSize ? 1 : 0 });
            BroadcastLobby();
        }

        void OnClientDisconnected(ulong id)
        {
            if (IsHost)
            {
                var m = members.Find(x => x.id == id);
                if (m == null) return;
                members.Remove(m);
                remotes.Remove(id);
                if (phase == Phase.Playing) { Match.Current?.RemoveHuman(m.slot); Match.Current?.Say("Bir oyuncu ayrıldı", 2f); }
                else BroadcastLobby();
                return;
            }
            if (phase != Phase.Off) Lost("Ev sahibiyle bağlantı koptu");
        }

        void BroadcastLobby()
        {
            Changed?.Invoke();
            if (!IsHost) return;
            using var w = new FastBufferWriter(128, Allocator.Temp);
            w.WriteValueSafe((byte)homeTeam); w.WriteValueSafe((byte)awayTeam); w.WriteValueSafe((byte)minutes); w.WriteValueSafe((byte)diff);
            w.WriteValueSafe((byte)teamSize);
            w.WriteValueSafe((byte)members.Count);
            foreach (var m in members) { w.WriteValueSafe(m.id); w.WriteValueSafe((byte)m.side); }
            SendToClients(MLobby, w, NetworkDelivery.ReliableSequenced);
        }

        void OnLobby(ulong sender, FastBufferReader r)
        {
            r.ReadValueSafe(out byte h); r.ReadValueSafe(out byte a); r.ReadValueSafe(out byte mi); r.ReadValueSafe(out byte d);
            r.ReadValueSafe(out byte ts); teamSize = Mathf.Clamp(ts, 1, 2);
            r.ReadValueSafe(out byte n);
            homeTeam = h; awayTeam = a; minutes = mi; diff = d;
            members.Clear();
            for (int i = 0; i < n; i++) { r.ReadValueSafe(out ulong id); r.ReadValueSafe(out byte s); members.Add(new Member { id = id, side = s }); }
            Changed?.Invoke();
        }

        /// Takımını değiştir (her takımda en çok 2 kişi).
        public void SwitchSide()
        {
            var me = members.Find(x => x.id == LocalId);
            if (me == null) return;
            int want = 1 - me.side;
            if (IsHost) { TrySwitch(me, want); return; }
            using var w = new FastBufferWriter(8, Allocator.Temp);
            w.WriteValueSafe((byte)want);
            nm.CustomMessagingManager.SendNamedMessage(MPick, NetworkManager.ServerClientId, w, NetworkDelivery.ReliableSequenced);
        }

        void OnPick(ulong sender, FastBufferReader r)
        {
            if (!IsHost || phase != Phase.Lobby) return;
            r.ReadValueSafe(out byte want);
            var m = members.Find(x => x.id == sender);
            if (m != null && want < 2) TrySwitch(m, want);
        }

        /// Takım değiştir: yer varsa geç; 1'e 1'de iki oyuncunun takımları yer değiştirir.
        void TrySwitch(Member m, int want)
        {
            if (m.side == want) return;
            if (CountSide(want) < teamSize) m.side = want;
            else if (teamSize == 1) foreach (var x in members) x.side = 1 - x.side;
            else return;
            BroadcastLobby();
        }

        /// Ev sahibi: maçı başlat.
        public void StartGame()
        {
            if (!IsHost || phase != Phase.Lobby) return;
            homeTeam = GameData.HomeTeam; awayTeam = GameData.AwayTeam; minutes = GameData.MatchMinutes; diff = (int)GameData.Diff;
            for (int i = 0; i < members.Count; i++) members[i].slot = i;
            using var w = new FastBufferWriter(128, Allocator.Temp);
            w.WriteValueSafe((byte)homeTeam); w.WriteValueSafe((byte)awayTeam); w.WriteValueSafe((byte)minutes); w.WriteValueSafe((byte)diff);
            w.WriteValueSafe((byte)members.Count);
            foreach (var m in members) { w.WriteValueSafe(m.id); w.WriteValueSafe((byte)m.side); w.WriteValueSafe((byte)m.slot); }
            SendToClients(MStart, w, NetworkDelivery.ReliableSequenced);
            BeginMatch();
        }

        void OnStart(ulong sender, FastBufferReader r)
        {
            if (IsHost) return;
            r.ReadValueSafe(out byte h); r.ReadValueSafe(out byte a); r.ReadValueSafe(out byte mi); r.ReadValueSafe(out byte d);
            r.ReadValueSafe(out byte n);
            homeTeam = h; awayTeam = a; minutes = mi; diff = d;
            members.Clear();
            for (int i = 0; i < n; i++)
            {
                r.ReadValueSafe(out ulong id); r.ReadValueSafe(out byte s); r.ReadValueSafe(out byte sl);
                members.Add(new Member { id = id, side = s, slot = sl });
            }
            BeginMatch();
        }

        void BeginMatch()
        {
            var slots = new List<HumanSlot>();
            foreach (var m in members)
            {
                bool local = m.id == LocalId;
                PadState pad = null;
                if (IsHost && !local) { var rm = new Remote(); remotes[m.id] = rm; pad = rm.pad; }
                slots.Add(new HumanSlot { side = m.side, slot = m.slot, local = local, pad = pad });
            }
            snaps.Clear(); lastState = MatchState.KickOff; lastHalf = 1;
            phase = Phase.Playing; status = "";
            var match = root.StartOnlineMatch(homeTeam, awayTeam, minutes, (Difficulty)diff, slots, !IsHost);
            if (IsHost)
            {
                match.PreTick = FeedPads;
                match.OnSayNet = (t, s) => SendEvent(0, t, s, 0);
                root.audioHub.Played = (c, v) => SendEvent(1, null, v, (byte)c);
                root.audioHub.Crowded = v => SendEvent(2, null, v, 0);
            }
            Changed?.Invoke();
        }

        /// Maç bitince ya da menüye dönünce.
        public void MatchEnded()
        {
            if (root.audioHub != null) { root.audioHub.Played = null; root.audioHub.Crowded = null; }
            if (phase == Phase.Playing) Leave();
        }

        // ------------------------------------------------------------ Maç: girdi

        static float Now => Capturing ? Time.time : Time.unscaledTime;
        static float Delta => Capturing ? Time.deltaTime : Time.unscaledDeltaTime;
        static bool Capturing => !string.IsNullOrEmpty(GameData.CaptureDir) && !GameData.RealTime;

        void Update()
        {
            if (phase == Phase.Lobby && IsHost && GameData.AutoStartPlayers > 0 && members.Count >= GameData.AutoStartPlayers) StartGame();
            if (phase != Phase.Playing || nm == null || !nm.IsListening) return;
            var m = Match.Current;
            if (m == null) return;
            if (IsHost)
            {
                snapTimer += Delta;
                if (snapTimer >= 1f / SnapRate) { snapTimer = 0; SendSnapshot(m); }
                logTimer += Delta;
                if (logTimer > 10f)
                {
                    logTimer = 0;
                    var sb = new System.Text.StringBuilder("[NET] " + m.StatsText());
                    foreach (var h in m.humans) sb.Append($" | yuva{h.slot}:{(h.isLocal ? "yerel" : "uzak")} oyuncu={h.controlled?.number} tuş={h.pad.held}");
                    Debug.Log(sb.ToString());
                }
            }
            else
            {
                PadState.ReadLocal(out var mv, out int mask);
                tapsAcc |= mask & ~lastMask;
                lastMask = mask;
                foreach (var g in PadState.LocalGests) if (gestAcc.Count < 16) gestAcc.Add(g);
                inputTimer += Delta;
                if (inputTimer >= 1f / InputRate)
                {
                    inputTimer = 0;
                    using var w = new FastBufferWriter(8 + 4 * gestAcc.Count, Allocator.Temp);
                    w.WriteValueSafe((sbyte)Mathf.RoundToInt(Mathf.Clamp(mv.x, -1, 1) * 127));
                    w.WriteValueSafe((sbyte)Mathf.RoundToInt(Mathf.Clamp(mv.z, -1, 1) * 127));
                    w.WriteValueSafe((byte)mask); w.WriteValueSafe((byte)tapsAcc);
                    // dokunma hareketleri: adet, sonra (kod, x, y, z)
                    w.WriteValueSafe((byte)gestAcc.Count);
                    foreach (var g in gestAcc)
                    {
                        w.WriteValueSafe((byte)g.code);
                        w.WriteValueSafe((sbyte)Mathf.RoundToInt(Mathf.Clamp(g.v.x, -1, 1) * 127));
                        w.WriteValueSafe((sbyte)Mathf.RoundToInt(Mathf.Clamp(g.v.y, -1, 1) * 127));
                        w.WriteValueSafe((sbyte)Mathf.RoundToInt(Mathf.Clamp(g.v.z, -1, 1) * 127));
                    }
                    tapsAcc = 0; gestAcc.Clear();
                    nm.CustomMessagingManager.SendNamedMessage(MInput, NetworkManager.ServerClientId, w, NetworkDelivery.ReliableSequenced);
                }
                ApplySnapshots(m);
            }
        }

        void OnInput(ulong sender, FastBufferReader r)
        {
            if (!IsHost || !remotes.TryGetValue(sender, out var rm)) return;
            r.ReadValueSafe(out sbyte x); r.ReadValueSafe(out sbyte z); r.ReadValueSafe(out byte held); r.ReadValueSafe(out byte taps);
            List<(int, Vector3)> gs = null;
            if (r.TryBeginRead(1))
            {
                r.ReadValueSafe(out byte n);
                gs = new List<(int, Vector3)>(n);
                for (int i = 0; i < n && r.TryBeginRead(4); i++)
                {
                    r.ReadValueSafe(out byte gc); r.ReadValueSafe(out sbyte gx); r.ReadValueSafe(out sbyte gy); r.ReadValueSafe(out sbyte gz);
                    gs.Add((gc, new Vector3(gx / 127f, gy / 127f, gz / 127f)));
                }
            }
            rm.q.Enqueue((new Vector3(x / 127f, 0, z / 127f), held, taps, gs));
        }

        /// Ev sahibi, her maç adımından önce uzak oyuncuların kumanda durumunu günceller.
        /// Kısa dokunuşlar (iki ağ mesajı arasında basılıp bırakılan tuşlar) bir kare basılı sayılır.
        void FeedPads()
        {
            foreach (var rm in remotes.Values)
            {
                if (rm.q.Count > 0)
                {
                    while (rm.q.Count > 3) { var d = rm.q.Dequeue(); rm.carryTaps |= d.taps; if (d.g != null) rm.carryG.AddRange(d.g); }
                    var x = rm.q.Dequeue();
                    int taps = x.taps | rm.carryTaps; rm.carryTaps = 0;
                    rm.pad.Set(x.mv, x.held | taps);
                    rm.pad.gests.AddRange(rm.carryG); rm.carryG.Clear();
                    if (x.g != null) rm.pad.gests.AddRange(x.g);
                    rm.lastMv = x.mv; rm.lastHeld = x.held;
                    rm.pendingRelease = taps & ~x.held;
                }
                else
                {
                    rm.pad.Set(rm.lastMv, rm.lastHeld);
                    rm.pendingRelease = 0;
                }
            }
        }

        // ------------------------------------------------------------ Maç: kare

        static short Q(float v) => (short)Mathf.Clamp(Mathf.RoundToInt(v * 100f), short.MinValue, short.MaxValue);

        void SendSnapshot(Match m)
        {
            using var w = new FastBufferWriter(320, Allocator.Temp);
            w.WriteValueSafe(Time.time);
            w.WriteValueSafe((byte)m.state); w.WriteValueSafe((byte)m.half);
            w.WriteValueSafe((byte)m.score[0]); w.WriteValueSafe((byte)m.score[1]);
            w.WriteValueSafe((byte)(m.restartTeam != null ? m.restartTeam.side : 0)); w.WriteValueSafe((byte)m.restartType);
            w.WriteValueSafe((ushort)Mathf.Clamp(m.clock, 0, 65535)); w.WriteValueSafe((byte)m.addedMin);
            Vector3 b = m.ball.Pos;
            w.WriteValueSafe(Q(b.x)); w.WriteValueSafe(Q(b.y)); w.WriteValueSafe(Q(b.z));
            w.WriteValueSafe((byte)(m.ball.owner != null ? m.ball.owner.team.side * 11 + m.ball.owner.index : 255));
            for (int s = 0; s < 2; s++)
                foreach (var p in m.teams[s].players)
                {
                    w.WriteValueSafe(Q(p.Pos.x)); w.WriteValueSafe(Q(p.Pos.z));
                    w.WriteValueSafe((byte)Mathf.RoundToInt(p.transform.eulerAngles.y / 360f * 256f));
                    w.WriteValueSafe((byte)p.state); w.WriteValueSafe((sbyte)p.diveSide);
                }
            for (int i = 0; i < 4; i++)
            {
                var h = m.humans.Find(x => x.slot == i);
                var c = h?.controlled;
                w.WriteValueSafe((byte)(c != null ? c.team.side * 11 + c.index : 255));
                w.WriteValueSafe((byte)(h != null && h.charging ? 1 + Mathf.RoundToInt(h.charge * 254f) : 0));
            }
            SendToClients(MSnap, w, NetworkDelivery.UnreliableSequenced);
        }

        void OnSnap(ulong sender, FastBufferReader r)
        {
            if (IsHost) return;
            var s = new Snap();
            r.ReadValueSafe(out s.t);
            r.ReadValueSafe(out s.state); r.ReadValueSafe(out s.half); r.ReadValueSafe(out s.s0); r.ReadValueSafe(out s.s1);
            r.ReadValueSafe(out s.rside); r.ReadValueSafe(out s.rtype);
            r.ReadValueSafe(out ushort clk); s.clock = clk; r.ReadValueSafe(out s.added);
            r.ReadValueSafe(out short bx); r.ReadValueSafe(out short by); r.ReadValueSafe(out short bz);
            s.ball = new Vector3(bx, by, bz) / 100f;
            r.ReadValueSafe(out s.owner);
            for (int i = 0; i < Players; i++)
            {
                r.ReadValueSafe(out short x); r.ReadValueSafe(out short z); r.ReadValueSafe(out byte yaw); r.ReadValueSafe(out byte st); r.ReadValueSafe(out sbyte dv);
                s.pos[i] = new Vector3(x / 100f, 0, z / 100f); s.yaw[i] = yaw / 256f * 360f; s.st[i] = st; s.dive[i] = dv;
            }
            for (int i = 0; i < 4; i++) { r.ReadValueSafe(out s.ctrl[i]); r.ReadValueSafe(out s.charge[i]); }
            if (snaps.Count > 0 && s.t <= snaps[snaps.Count - 1].t) return;
            snaps.Add(s);
            if (snaps.Count > 40) snaps.RemoveAt(0);
            lastSnapT = s.t; lastSnapRecv = Now;
        }

        /// İstemci: 100 ms geriden, iki kare arasında yumuşatarak göster.
        void ApplySnapshots(Match m)
        {
            if (snaps.Count == 0) return;
            float renderT = lastSnapT + (Now - lastSnapRecv) - 0.1f;
            Snap a = snaps[0], b = snaps[0];
            for (int i = 0; i < snaps.Count; i++)
            {
                if (snaps[i].t <= renderT) a = snaps[i];
                if (snaps[i].t >= renderT) { b = snaps[i]; break; }
                b = snaps[i];
            }
            float k = b.t > a.t ? Mathf.Clamp01((renderT - a.t) / (b.t - a.t)) : 1f;
            while (snaps.Count > 2 && snaps[1].t < renderT - 0.5f) snaps.RemoveAt(0);

            float dt = Time.deltaTime;
            for (int s = 0; s < 2; s++)
                for (int i = 0; i < 11; i++)
                {
                    int j = s * 11 + i;
                    var p = m.teams[s].players[i];
                    Vector3 pos = Vector3.Lerp(a.pos[j], b.pos[j], k);
                    if ((b.pos[j] - a.pos[j]).sqrMagnitude > 64f) pos = b.pos[j];
                    p.ReplicaApply(pos, Mathf.LerpAngle(a.yaw[j], b.yaw[j], k), (PState)b.st[j], b.dive[j], dt);
                }
            Vector3 bp = Vector3.Lerp(a.ball, b.ball, k);
            if ((b.ball - a.ball).sqrMagnitude > 100f) bp = b.ball;
            m.ball.transform.position = bp;
            m.ball.owner = b.owner < Players ? m.teams[b.owner / 11].players[b.owner % 11] : null;

            m.score[0] = b.s0; m.score[1] = b.s1;
            m.clock = Mathf.Lerp(a.clock, b.clock, k); m.addedMin = b.added;
            m.restartTeam = m.teams[Mathf.Clamp(b.rside, 0, 1)];
            m.restartType = (RestartType)b.rtype;
            if (b.half != lastHalf)
            {
                lastHalf = b.half; m.half = b.half;
                foreach (var t in m.teams) t.attackDir = -t.attackDir;
            }
            var st = (MatchState)b.state;
            if (st != lastState)
            {
                lastState = st; m.state = st;
                if (st == MatchState.FullTime) m.OnFullTime?.Invoke();
            }

            foreach (var h in m.humans) h.SetControlled(null);
            foreach (var h in m.humans)
            {
                int c = b.ctrl[Mathf.Clamp(h.slot, 0, 3)];
                h.SetControlled(c < Players ? m.teams[c / 11].players[c % 11] : null);
                byte ch = b.charge[Mathf.Clamp(h.slot, 0, 3)];
                h.charging = ch > 0; h.charge = ch > 0 ? (ch - 1) / 254f : 0f;
            }
        }

        // ------------------------------------------------------------ Olaylar (yazı, ses)

        void SendEvent(byte kind, string text, float f, byte b)
        {
            if (!IsHost || phase != Phase.Playing) return;
            using var w = new FastBufferWriter(256, Allocator.Temp);
            w.WriteValueSafe(kind); w.WriteValueSafe(f); w.WriteValueSafe(b);
            if (kind == 0) w.WriteValueSafe(text ?? "");
            SendToClients(MEvent, w, NetworkDelivery.ReliableSequenced);
        }

        void OnEvent(ulong sender, FastBufferReader r)
        {
            if (IsHost) return;
            r.ReadValueSafe(out byte kind); r.ReadValueSafe(out float f); r.ReadValueSafe(out byte b);
            var m = Match.Current;
            switch (kind)
            {
                case 0: r.ReadValueSafe(out string text); m?.Say(text, f); break;
                case 1: root.audioHub?.Play((GameAudio.Clip)b, f); break;
                case 2: root.audioHub?.Crowd(f); break;
            }
        }

        readonly List<ulong> targets = new List<ulong>();

        void SendToClients(string name, FastBufferWriter w, NetworkDelivery d)
        {
            if (nm == null || !nm.IsServer) return;
            targets.Clear();
            foreach (var id in nm.ConnectedClientsIds) if (id != nm.LocalClientId) targets.Add(id);
            if (targets.Count > 0) nm.CustomMessagingManager.SendNamedMessage(name, targets, w, d);
        }

        public string MemberLabel(Member m)
        {
            string who = m.id == LocalId ? "Sen" : (m.id == NetworkManager.ServerClientId ? "Ev sahibi" : "Oyuncu " + (members.IndexOf(m) + 1));
            string team = GameData.Teams[Mathf.Clamp(m.side == 0 ? homeTeam : awayTeam, 0, GameData.Teams.Length - 1)].name;
            return $"{who}  ·  {team}";
        }
    }
}
