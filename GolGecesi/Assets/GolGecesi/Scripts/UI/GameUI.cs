using UnityEngine;
using UnityEngine.UI;

namespace GolGecesi
{
    /// Ana menü, maç içi gösterge (skor tabelası, süre, mesajlar, şut gücü), duraklatma menüsü.
    public class GameUI : MonoBehaviour
    {
        public GameRoot root;
        Canvas canvas;
        RectTransform menu, hud, pause, settings, fullTime;
        Text scoreText, clockText, homeName, awayName, msgText, playerText, hintText;
        Image homeChip, awayChip, powerFill;
        RectTransform powerBar;
        TouchControls touch;
        float msgUntil;
        Button bHome, bAway, bDiff, bGfx, bCam, bLen, bSnd, bCamPause;

        public static GameUI Create(GameRoot r)
        {
            var ui = new GameObject("Arayuz").AddComponent<GameUI>();
            ui.root = r;
            ui.canvas = UIKit.Canvas("Tuval", 10);
            ui.canvas.transform.SetParent(ui.transform, false);
            ui.BuildMenu();
            ui.BuildSettings();
            ui.BuildHud();
            ui.BuildPause();
            ui.BuildFullTime();
            ui.ShowMenu();
            return ui;
        }

        // ------------------------------------------------------------ Menü

        void BuildMenu()
        {
            menu = UIKit.Rect(canvas.transform, "AnaMenu", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var side = UIKit.Rect(menu, "Panel", new Vector2(0, 0), new Vector2(0, 1), new Vector2(0, 0), new Vector2(720, 0));
            UIKit.Panel(side, new Color(0.03f, 0.04f, 0.07f, 0.82f), false);

            var title = UIKit.Box(side, "Baslik", new Vector2(0, 1), new Vector2(90, -110), new Vector2(560, 120));
            var t = UIKit.Label(title, "GOL GECESİ", 92, UIKit.Ink, TextAnchor.MiddleLeft, FontStyle.Bold);
            var sub = UIKit.Box(side, "Alt", new Vector2(0, 1), new Vector2(94, -215), new Vector2(560, 40));
            UIKit.Label(sub, "Işıklar altında 11'e 11", 30, UIKit.Dim, TextAnchor.MiddleLeft);

            float y = -320;
            UIKit.Button(side, "HizliMac", new Vector2(0, 1), new Vector2(90, y), new Vector2(540, 96), "HIZLI MAÇ", 40, () => root.StartMatch(), UIKit.Accent * new Color(1, 1, 1, 1));
            var hm = menu.Find("Panel/HizliMac").GetComponentInChildren<Text>();
            hm.color = new Color(0.1f, 0.08f, 0.02f);

            y -= 130;
            bHome = Row(side, ref y, "Takımın", () => { GameData.HomeTeam = NextTeam(GameData.HomeTeam, GameData.AwayTeam, 1); RefreshMenu(); root.RebuildStadium(); },
                () => { GameData.HomeTeam = NextTeam(GameData.HomeTeam, GameData.AwayTeam, -1); RefreshMenu(); root.RebuildStadium(); });
            bAway = Row(side, ref y, "Rakip", () => { GameData.AwayTeam = NextTeam(GameData.AwayTeam, GameData.HomeTeam, 1); RefreshMenu(); root.RebuildStadium(); },
                () => { GameData.AwayTeam = NextTeam(GameData.AwayTeam, GameData.HomeTeam, -1); RefreshMenu(); root.RebuildStadium(); });
            bDiff = Row(side, ref y, "Zorluk", () => { GameData.Diff = (Difficulty)(((int)GameData.Diff + 1) % 3); RefreshMenu(); },
                () => { GameData.Diff = (Difficulty)(((int)GameData.Diff + 2) % 3); RefreshMenu(); });

            y -= 20;
            UIKit.Button(side, "Ayarlar", new Vector2(0, 1), new Vector2(90, y), new Vector2(260, 80), "Ayarlar", 32, () => { settings.gameObject.SetActive(true); });
#if !UNITY_WEBGL
            UIKit.Button(side, "Cikis", new Vector2(0, 1), new Vector2(370, y), new Vector2(260, 80), "Çıkış", 32, () => Application.Quit());
#endif

            if (!Application.isMobilePlatform)
            {
                var help = UIKit.Box(side, "Yardim", new Vector2(0, 0), new Vector2(90, 40), new Vector2(560, 150));
                UIKit.Label(help, "Klavye: WASD/oklar hareket · J/E pas (uzun bas: orta) · K/R ara pası\nL/Boşluk şut (basılı tut: güç) · Shift depar · Q oyuncu değiştir · C kamera\nSavunmada: şut tuşu kayarak müdahale, ara pası tuşu müdahale",
                    21, UIKit.Dim, TextAnchor.LowerLeft);
            }
            RefreshMenu();
        }

        static int NextTeam(int cur, int other, int d)
        {
            int n = GameData.Teams.Length;
            int v = cur;
            do { v = (v + d + n) % n; } while (v == other);
            return v;
        }

        Button Row(RectTransform parent, ref float y, string label, System.Action next, System.Action prev)
        {
            var l = UIKit.Box(parent, label, new Vector2(0, 1), new Vector2(90, y), new Vector2(540, 34));
            UIKit.Label(l, label.ToUpperInvariant(), 22, UIKit.Dim, TextAnchor.MiddleLeft, FontStyle.Bold);
            y -= 40;
            UIKit.Button(parent, label + "Geri", new Vector2(0, 1), new Vector2(90, y), new Vector2(80, 72), "<", 40, prev);
            var mid = UIKit.Button(parent, label + "Deger", new Vector2(0, 1), new Vector2(180, y), new Vector2(360, 72), "", 30, next);
            UIKit.Button(parent, label + "Ileri", new Vector2(0, 1), new Vector2(550, y), new Vector2(80, 72), ">", 40, next);
            y -= 100;
            return mid;
        }

        void BuildSettings()
        {
            settings = UIKit.Rect(canvas.transform, "Ayarlar", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            UIKit.Panel(settings, new Color(0, 0, 0, 0.6f), false);
            var box = UIKit.Box(settings, "Kutu", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(760, 760));
            box.pivot = new Vector2(0.5f, 0.5f);
            UIKit.Panel(box, UIKit.PanelC);
            var h = UIKit.Box(box, "Baslik", new Vector2(0, 1), new Vector2(60, -40), new Vector2(600, 60));
            UIKit.Label(h, "Ayarlar", 46, UIKit.Ink, TextAnchor.MiddleLeft, FontStyle.Bold);
            float y = -130;
            bGfx = Row(box, ref y, "Grafik", () => { GameData.Gfx = (GfxLevel)(((int)GameData.Gfx + 1) % 3); root.ApplyQuality(); RefreshMenu(); },
                () => { GameData.Gfx = (GfxLevel)(((int)GameData.Gfx + 2) % 3); root.ApplyQuality(); RefreshMenu(); });
            bCam = Row(box, ref y, "Kamera", () => { GameData.Cam = GameData.Cam == CamMode.TV ? CamMode.Yakin : CamMode.TV; root.rig.mode = GameData.Cam; RefreshMenu(); },
                () => { GameData.Cam = GameData.Cam == CamMode.TV ? CamMode.Yakin : CamMode.TV; root.rig.mode = GameData.Cam; RefreshMenu(); });
            bLen = Row(box, ref y, "Maç süresi", () => { GameData.MatchMinutes = GameData.MatchMinutes >= 10 ? 2 : GameData.MatchMinutes + 2; RefreshMenu(); },
                () => { GameData.MatchMinutes = GameData.MatchMinutes <= 2 ? 10 : GameData.MatchMinutes - 2; RefreshMenu(); });
            bSnd = Row(box, ref y, "Ses", () => { GameData.Sound = !GameData.Sound; AudioListener.volume = GameData.Sound ? 1 : 0; RefreshMenu(); },
                () => { GameData.Sound = !GameData.Sound; AudioListener.volume = GameData.Sound ? 1 : 0; RefreshMenu(); });
            UIKit.Button(box, "Kapat", new Vector2(0.5f, 0), new Vector2(0, 40), new Vector2(340, 80), "Tamam", 32, () => settings.gameObject.SetActive(false));
            settings.gameObject.SetActive(false);
        }

        void RefreshMenu()
        {
            UIKit.SetLabel(bHome, GameData.Teams[GameData.HomeTeam].name);
            UIKit.SetLabel(bAway, GameData.Teams[GameData.AwayTeam].name);
            UIKit.SetLabel(bDiff, GameData.Diff == Difficulty.Kolay ? "Kolay" : GameData.Diff == Difficulty.Orta ? "Orta" : "Zor");
            if (bGfx != null)
            {
                UIKit.SetLabel(bGfx, GameData.Gfx == GfxLevel.Dusuk ? "Düşük" : GameData.Gfx == GfxLevel.Orta ? "Orta" : "Yüksek");
                UIKit.SetLabel(bCam, GameData.Cam == CamMode.TV ? "Geniş (TV)" : "Yakın");
                UIKit.SetLabel(bLen, GameData.MatchMinutes + " dakika");
                UIKit.SetLabel(bSnd, GameData.Sound ? "Açık" : "Kapalı");
            }
            if (bCamPause != null) UIKit.SetLabel(bCamPause, "Kamera: " + (GameData.Cam == CamMode.TV ? "Geniş" : "Yakın"));
        }

        // ------------------------------------------------------------- HUD

        void BuildHud()
        {
            hud = UIKit.Rect(canvas.transform, "Gosterge", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);

            var bar = UIKit.Box(hud, "Tabela", new Vector2(0, 1), new Vector2(36, -30), new Vector2(560, 64));
            UIKit.Panel(bar, new Color(0.04f, 0.05f, 0.08f, 0.9f));
            homeChip = UIKit.Panel(UIKit.Box(bar, "EvRenk", new Vector2(0, 0.5f), new Vector2(14, 0), new Vector2(10, 36)), Color.white, false);
            homeName = UIKit.Label(UIKit.Box(bar, "Ev", new Vector2(0, 0.5f), new Vector2(34, 0), new Vector2(110, 64)), "", 30, UIKit.Ink, TextAnchor.MiddleLeft, FontStyle.Bold);
            scoreText = UIKit.Label(UIKit.Box(bar, "Skor", new Vector2(0, 0.5f), new Vector2(140, 0), new Vector2(130, 64)), "0 - 0", 34, UIKit.Ink, TextAnchor.MiddleCenter, FontStyle.Bold);
            awayName = UIKit.Label(UIKit.Box(bar, "Dep", new Vector2(0, 0.5f), new Vector2(296, 0), new Vector2(110, 64)), "", 30, UIKit.Ink, TextAnchor.MiddleLeft, FontStyle.Bold);
            awayChip = UIKit.Panel(UIKit.Box(bar, "DepRenk", new Vector2(0, 0.5f), new Vector2(276, 0), new Vector2(10, 36)), Color.white, false);
            var clockBg = UIKit.Box(bar, "SureKutu", new Vector2(1, 0.5f), new Vector2(-8, 0), new Vector2(130, 48));
            UIKit.Panel(clockBg, new Color(1, 1, 1, 0.08f));
            clockText = UIKit.Label(clockBg, "00:00", 30, UIKit.Accent, TextAnchor.MiddleCenter, FontStyle.Bold);

            var msg = UIKit.Box(hud, "Mesaj", new Vector2(0.5f, 0.5f), new Vector2(0, 140), new Vector2(1400, 300));
            msg.pivot = new Vector2(0.5f, 0.5f);
            msgText = UIKit.Label(msg, "", 96, Color.white, TextAnchor.MiddleCenter, FontStyle.Bold);
            var sh = msgText.gameObject.AddComponent<Shadow>();
            sh.effectColor = new Color(0, 0, 0, 0.7f); sh.effectDistance = new Vector2(4, -4);

            powerBar = UIKit.Box(hud, "Guc", new Vector2(0.5f, 0), new Vector2(0, 60), new Vector2(440, 26));
            UIKit.Panel(powerBar, new Color(0, 0, 0, 0.6f));
            var fill = UIKit.Rect(powerBar, "Dolgu", new Vector2(0, 0), new Vector2(0, 1), new Vector2(4, 4), new Vector2(-4, -4));
            powerFill = UIKit.Panel(fill, UIKit.Accent);
            powerBar.gameObject.SetActive(false);

            var pl = UIKit.Box(hud, "Oyuncu", new Vector2(0, 1), new Vector2(40, -104), new Vector2(560, 40));
            playerText = UIKit.Label(pl, "", 26, UIKit.Ink, TextAnchor.MiddleLeft);
            var hint = UIKit.Box(hud, "Ipucu", new Vector2(0.5f, 0), new Vector2(0, 100), new Vector2(1000, 40));
            hintText = UIKit.Label(hint, "", 26, UIKit.Dim, TextAnchor.MiddleCenter);

            UIKit.Button(hud, "Durdur", new Vector2(1, 1), new Vector2(-30, -30), new Vector2(84, 84), "II", 34, () => SetPaused(true));

            touch = TouchControls.Build(hud);
            bool showTouch = Application.isMobilePlatform;
#if ENABLE_INPUT_SYSTEM
            showTouch |= UnityEngine.InputSystem.Touchscreen.current != null && UnityEngine.InputSystem.Keyboard.current == null;
#endif
            touch.gameObject.SetActive(showTouch);
            hud.gameObject.SetActive(false);
        }

        void BuildPause()
        {
            pause = UIKit.Rect(canvas.transform, "Duraklat", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            UIKit.Panel(pause, new Color(0, 0, 0, 0.6f), false);
            var box = UIKit.Box(pause, "Kutu", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(560, 470));
            box.pivot = new Vector2(0.5f, 0.5f);
            UIKit.Panel(box, UIKit.PanelC);
            UIKit.Label(UIKit.Box(box, "B", new Vector2(0.5f, 1), new Vector2(0, -30), new Vector2(500, 70)), "Duraklatıldı", 44, UIKit.Ink, TextAnchor.MiddleCenter, FontStyle.Bold);
            UIKit.Button(box, "Devam", new Vector2(0.5f, 1), new Vector2(0, -130), new Vector2(440, 84), "Devam et", 34, () => SetPaused(false));
            bCamPause = UIKit.Button(box, "Kam", new Vector2(0.5f, 1), new Vector2(0, -230), new Vector2(440, 84), "", 34, () => ToggleCam());
            UIKit.Button(box, "Menu", new Vector2(0.5f, 1), new Vector2(0, -330), new Vector2(440, 84), "Ana menü", 34, () => { SetPaused(false); root.EndMatch(); });
            pause.gameObject.SetActive(false);
            RefreshMenu();
        }

        void BuildFullTime()
        {
            fullTime = UIKit.Rect(canvas.transform, "MacSonu", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            UIKit.Button(fullTime, "Menu", new Vector2(0.5f, 0), new Vector2(0, 140), new Vector2(440, 90), "Ana menü", 36, () => root.EndMatch(), UIKit.Accent);
            fullTime.Find("Menu").GetComponentInChildren<Text>().color = new Color(0.1f, 0.08f, 0.02f);
            fullTime.gameObject.SetActive(false);
        }

        void ToggleCam()
        {
            GameData.Cam = GameData.Cam == CamMode.TV ? CamMode.Yakin : CamMode.TV;
            root.rig.mode = GameData.Cam;
            RefreshMenu();
        }

        void SetPaused(bool p)
        {
            var m = Match.Current;
            if (m == null) return;
            m.paused = p;
            Time.timeScale = p ? 0f : 1f;
            pause.gameObject.SetActive(p);
            RefreshMenu();
        }

        public void ShowMenu()
        {
            menu.gameObject.SetActive(true);
            hud.gameObject.SetActive(false);
            pause.gameObject.SetActive(false);
            fullTime.gameObject.SetActive(false);
            RefreshMenu();
        }

        public void ShowHud(Match m)
        {
            menu.gameObject.SetActive(false);
            settings.gameObject.SetActive(false);
            hud.gameObject.SetActive(true);
            fullTime.gameObject.SetActive(false);
            homeName.text = m.teams[0].info.shortName;
            awayName.text = m.teams[1].info.shortName;
            homeChip.color = m.teams[0].info.shirt;
            awayChip.color = m.teams[1].info.shirt;
            m.OnMessage = (t, s) => { msgText.text = t; msgUntil = Time.time + s; };
            m.OnFullTime = () => fullTime.gameObject.SetActive(true);
            if (GameData.AutoPlay) touch.gameObject.SetActive(false);
        }

        void Update()
        {
            InputHub.Poll();
            var m = Match.Current;
            if (m == null) return;
            if (InputHub.Down(InputHub.B.Pause)) SetPaused(!m.paused);
            if (InputHub.Down(InputHub.B.Camera)) ToggleCam();
            if (InputHub.AnyTouchUsed && !touch.gameObject.activeSelf && !GameData.AutoPlay) touch.gameObject.SetActive(true);

            scoreText.text = $"{m.score[0]} - {m.score[1]}";
            clockText.text = m.ClockText;
            if (Time.time > msgUntil) msgText.text = "";

            var hc = m.humanControl;
            bool show = hc != null && (hc.charging);
            powerBar.gameObject.SetActive(show);
            if (show)
            {
                var r = powerFill.rectTransform;
                r.anchorMax = new Vector2(hc.charge, 1);
                powerFill.color = hc.charge > 0.9f ? new Color(0.95f, 0.3f, 0.2f) : UIKit.Accent;
            }
            var c = m.teams[0].controlled;
            playerText.text = c != null && m.teams[0].human ? $"<b>{c.number}</b>  {c.displayName}" : "";
            if (m.state == MatchState.KickOff && m.restartTeam.human) hintText.text = "Başlama vuruşu için pas tuşuna bas";
            else if (m.state == MatchState.Restart && m.restartTeam.human)
                hintText.text = m.restartType == RestartType.ThrowIn ? "Taç: yön seç ve pas at" : m.restartType == RestartType.Corner ? "Korner: pas (uzun bas: orta)" : "Kale vuruşu: pas at";
            else hintText.text = "";
        }
    }
}
