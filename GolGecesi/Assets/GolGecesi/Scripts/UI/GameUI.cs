using UnityEngine;
using UnityEngine.UI;

namespace GolGecesi
{
    /// Ana menü, maç içi gösterge (skor tabelası, süre, mesajlar, şut gücü), duraklatma menüsü.
    public class GameUI : MonoBehaviour
    {
        public GameRoot root;
        Canvas canvas;
        RectTransform menu, hud, pause, settings, fullTime, online, controls;
        Text ctrlBody; Button[] ctrlTabs;
        RectTransform onIdle, onLobby;
        Text onStatus, onCode, onLink, onTitle;
        Text ftTitle, ftLeft, ftMid, ftRight;
        Text[] onRows = new Text[4];
        InputField onInput;
        Button onStart, onSwitch;
        Text scoreText, clockText, homeName, awayName, msgText, playerText, hintText;
        Image homeChip, awayChip, powerFill;
        RectTransform powerBar;
        TouchControls touch;
        float msgUntil;
        Button bHome, bAway, bDiff, bGfx, bCam, bLen, bDraw, bReplay, bSnd, bCamPause;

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
            ui.BuildOnline();
            ui.BuildControls();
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
            UIKit.Button(side, "HizliMac", new Vector2(0, 1), new Vector2(90, y), new Vector2(330, 96), "HIZLI MAÇ", 38, () => root.StartMatch(), UIKit.Accent * new Color(1, 1, 1, 1));
            UIKit.Button(side, "Online", new Vector2(0, 1), new Vector2(430, y), new Vector2(200, 96), "ONLINE\n<size=22>1v1 · 2v2</size>", 32, () => ShowOnline(true), new Color(0.16f, 0.42f, 0.85f, 0.97f));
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
            UIKit.Button(side, "Ayarlar", new Vector2(0, 1), new Vector2(90, y), new Vector2(190, 80), "Ayarlar", 30, () => { settings.gameObject.SetActive(true); });
            UIKit.Button(side, "Kontroller", new Vector2(0, 1), new Vector2(295, y), new Vector2(210, 80), "Kontroller", 30, () => ShowControls(0));
#if !UNITY_WEBGL
            UIKit.Button(side, "Cikis", new Vector2(0, 1), new Vector2(520, y), new Vector2(110, 80), "Çıkış", 30, () => Application.Quit());
#endif

            if (!Application.isMobilePlatform)
            {
                var help = UIKit.Box(side, "Yardim", new Vector2(0, 0), new Vector2(90, 40), new Vector2(560, 150));
                UIKit.Label(help, "Klavye: WASD/oklar · J pas · K ara pası · I yüksek pas/orta · L/Boşluk şut · Shift depar\nSavunma: J basılı = baskı · K / Q değiştir · L topa kay · C kamera\nKumanda: Çarpı pas · Üçgen ara pası · Kare orta · Daire şut · R1 depar · L1 değiştir",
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
            var box = UIKit.Box(settings, "Kutu", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(760, 940));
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
            bDraw = Row(box, ref y, "Beraberlikte", () => { GameData.Draw = (DrawRule)(((int)GameData.Draw + 1) % 3); RefreshMenu(); },
                () => { GameData.Draw = (DrawRule)(((int)GameData.Draw + 2) % 3); RefreshMenu(); });
            bReplay = Row(box, ref y, "Gol tekrarı", () => { GameData.Replay = !GameData.Replay; RefreshMenu(); }, () => { GameData.Replay = !GameData.Replay; RefreshMenu(); });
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
                UIKit.SetLabel(bReplay, GameData.Replay ? "Açık" : "Kapalı");
                UIKit.SetLabel(bDraw, GameData.Draw == DrawRule.Berabere ? "Berabere bitir" : GameData.Draw == DrawRule.AltinGol ? "Altın gol" : "Penaltılar");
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
            clockText.resizeTextForBestFit = true; clockText.resizeTextMinSize = 16; clockText.resizeTextMaxSize = 30; // "45:30 +3" sığsın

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
            // ipucu üstte: alttaki dokunmatik tuşların altında kalmasın
            var hint = UIKit.Box(hud, "Ipucu", new Vector2(0.5f, 1), new Vector2(0, -150), new Vector2(1100, 44));
            hint.pivot = new Vector2(0.5f, 0.5f);
            hintText = UIKit.Label(hint, "", 30, UIKit.Ink, TextAnchor.MiddleCenter, FontStyle.Bold);
            var hsh = hintText.gameObject.AddComponent<Shadow>(); hsh.effectColor = new Color(0, 0, 0, 0.7f); hsh.effectDistance = new Vector2(2, -2);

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
            var box = UIKit.Box(pause, "Kutu", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(560, 570));
            box.pivot = new Vector2(0.5f, 0.5f);
            UIKit.Panel(box, UIKit.PanelC);
            UIKit.Label(UIKit.Box(box, "B", new Vector2(0.5f, 1), new Vector2(0, -30), new Vector2(500, 70)), "Duraklatıldı", 44, UIKit.Ink, TextAnchor.MiddleCenter, FontStyle.Bold);
            UIKit.Button(box, "Devam", new Vector2(0.5f, 1), new Vector2(0, -130), new Vector2(440, 84), "Devam et", 34, () => SetPaused(false));
            bCamPause = UIKit.Button(box, "Kam", new Vector2(0.5f, 1), new Vector2(0, -230), new Vector2(440, 84), "", 34, () => ToggleCam());
            UIKit.Button(box, "Kontroller", new Vector2(0.5f, 1), new Vector2(0, -330), new Vector2(440, 84), "Kontroller", 34, () => ShowControls(0));
            UIKit.Button(box, "Menu", new Vector2(0.5f, 1), new Vector2(0, -430), new Vector2(440, 84), "Ana menü", 34, () => { SetPaused(false); root.EndMatch(); });
            pause.gameObject.SetActive(false);
            RefreshMenu();
        }

        // ------------------------------------------------------------ Kontroller ekranı

        static readonly string[] CtrlTitles = { "Hücum", "Çalımlar", "Savunma", "Duran top", "Klavye / Kumanda" };
        static readonly string[] CtrlTexts =
        {
            "<b>Sol yarı</b>: dokunduğun yerde joystick açılır.   <b>Sağ alt</b>: ŞUT · ARA PAS / PAS · DEPAR\n" +
            "Tuşu <b>kaydırarak bırak</b> = vuruş biçimini seç. Mavi ok tuşa basınca çıkar; <b>basılı tut</b> = elle nişan.\n\n" +
            "<b>PAS</b>  dokun: yerden · yukarı/aşağı kaydır: yüksek / sert-yüksek · sola/sağa: dudak uçuklatan (alçak/yüksek)\n" +
            "<b>Kanatta PAS</b> = orta  dokun: normal · yukarı: arka direk · aşağı: yerden · yana: dudak uçuklatan\n" +
            "<b>ARA PAS</b>  dokun: koşu yoluna · yukarı/aşağı: yüksek ara pas · yana: dudak uçuklatan\n" +
            "<b>ŞUT</b>  basılı tut: güç · yukarı kaydır: aşırtma · aşağı: kontrollü (plase) · yana: dudak uçuklatan\n" +
            "<b>Havadaki top</b> yakındayken ŞUT = vole\n\n" +
            "<b>Pas sonrası</b> sol tarafı kaydır = duvar pası · basılı tutup kaydır = pas ver koş\n" +
            "<b>Vuruştan hemen sonra</b> sol tarafa çift dokun = iptal\n" +
            "Top sürerken sol tarafı <b>kaydır</b> = incelikli top sürme · <b>çift dokun</b> = ani duruş\n" +
            "Topu almadan: sol tarafa çift dokun = kaleyi karşına al · DEPAR'ı kaydır = tuzak çalım (yukarı: sombrero)",

            "<b>DEPAR</b> basılıyken sol tarafı <b>kaydır</b> (koşu yönüne göre açı):\n" +
            "   ileri = keskin dokunuş · çapraz ileri = topu yana çek (SL çalım)\n" +
            "   yana = çift vuruş · çapraz geri = Marsilya dönüşü · geri = topu çek kapan\n" +
            "DEPAR + sol tarafı <b>basılı tutup kaydır</b>: yana = dış & iç (elastiko) · geri = topa basarak dönüş\n" +
            "DEPAR + sol tarafa <b>çift dokun</b> = sombrero (topu havalandır)\n" +
            "DEPAR'a <b>3 kez dokun</b> = gökkuşağı\n" +
            "Sol tarafta <b>yay çiz</b> = makas · DEPAR basılıyken yay = tuzak çalım (vücut çalımı)\n\n" +
            "Çalım tutarsa yakındaki rakip bir an şaşırır.",

            "Savunmada tuşların adı değişir: <b>TOPA KAY · BASKI · DEĞİŞTİR · DEPAR</b>\n\n" +
            "<b>BASKI</b> basılı tut: oyuncun top sahibine kendiliğinden basar\n" +
            "   yukarı kaydır: pres iste (bir arkadaşın da basar) · yana: yakından takip · aşağı: kaleci çıksın\n" +
            "   çift dokun: omuz müdahalesi (önden şans yüksek, arkadan faul riski)\n" +
            "<b>DEĞİŞTİR</b> dokun: topa en yakın oyuncu · kaydır: o yöndeki oyuncuyu seç\n" +
            "<b>TOPA KAY</b>: kayarak müdahale (arkadan gelirsen faul olabilir)\n\n" +
            "Ceza sahasında faul = penaltı, dışında = serbest vuruş.",

            "<b>Korner · serbest vuruş · kale vuruşu · taç</b>\n" +
            "Sol tarafla <b>sarı oku</b> gezdir, PAS ile oraya gönder (kaydırarak bırakma da çalışır).\n" +
            "Serbest vuruşta kaleye yakınsan <b>ŞUT</b>: sarı okun gösterdiği tarafa vurur (yukarı aşırtma, yana falso).\n" +
            "Rakipler kurallara göre uzakta durur (9,15 m).\n\n" +
            "<b>Penaltı</b>: kamera vuranın arkasına geçer.\n" +
            "   Vuran: sağ tarafı gideceği yöne kaydırır (yukarı doğru = yüksek köşe).\n" +
            "   Kaleci: sağ tarafı atlayacağı yöne kaydırır. Kaydırmazsa ortada kalır.",

            "<b>Klavye</b>: WASD/oklar hareket · J pas · K ara pası · I yüksek pas/orta · L veya Boşluk şut · Shift depar\n" +
            "   savunmada J basılı baskı · K veya Q değiştir · L topa kay · Esc/P durdur · C kamera\n" +
            "   penaltı: yön tuşuyla yön seç, L ile vur (ileri basılı = yüksek); kaleci yön + J\n\n" +
            "<b>Kumanda</b> (PES/eFootball düzeni): Çarpı/A pas · Üçgen/Y ara pası · Kare/X orta · Daire/B şut\n" +
            "   R1/RT depar · L1 değiştir · Start durdur\n\n" +
            "Kaydırma hareketleri dokunmatik içindir; klavyede yön tuşları + tuş aynı işi görür."
        };

        void BuildControls()
        {
            controls = UIKit.Rect(canvas.transform, "Kontroller", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            UIKit.Panel(controls, new Color(0, 0, 0, 0.85f), false);
            var box = UIKit.Box(controls, "Kutu", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(1640, 960));
            box.pivot = new Vector2(0.5f, 0.5f);
            UIKit.Panel(box, new Color(0.07f, 0.09f, 0.13f, 0.98f));
            UIKit.Label(UIKit.Box(box, "B", new Vector2(0, 1), new Vector2(60, -30), new Vector2(900, 70)), "Kontroller", 46, UIKit.Ink, TextAnchor.MiddleLeft, FontStyle.Bold);
            ctrlTabs = new Button[CtrlTitles.Length];
            float x = 60;
            for (int i = 0; i < CtrlTitles.Length; i++)
            {
                int k = i;
                float w = CtrlTitles[i].Length * 17f + 70f;
                ctrlTabs[i] = UIKit.Button(box, "Sekme" + i, new Vector2(0, 1), new Vector2(x, -120), new Vector2(w, 70), CtrlTitles[i], 28, () => ShowControls(k));
                x += w + 16;
            }
            var body = UIKit.Box(box, "Govde", new Vector2(0, 1), new Vector2(60, -220), new Vector2(1520, 620));
            ctrlBody = UIKit.Label(body, "", 30, UIKit.Ink, TextAnchor.UpperLeft);
            ctrlBody.supportRichText = true;
            ctrlBody.lineSpacing = 1.15f;
            UIKit.Button(box, "Kapat", new Vector2(0.5f, 0), new Vector2(0, 36), new Vector2(340, 80), "Tamam", 32, () => controls.gameObject.SetActive(false), UIKit.Accent);
            controls.gameObject.SetActive(false);
        }

        public void ShowControls(int tab)
        {
            controls.gameObject.SetActive(true);
            controls.SetAsLastSibling();
            ctrlBody.text = CtrlTexts[tab];
            for (int i = 0; i < ctrlTabs.Length; i++)
                ctrlTabs[i].GetComponent<Image>().color = i == tab ? new Color(0.16f, 0.42f, 0.85f, 0.97f) : UIKit.Btn;
        }

        void BuildFullTime()
        {
            fullTime = UIKit.Rect(canvas.transform, "MacSonu", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            // maç sonu özeti: skor, golcüler, istatistik
            var sb = UIKit.Box(fullTime, "Ozet", new Vector2(0.5f, 0.5f), new Vector2(0, 60), new Vector2(1100, 760));
            sb.pivot = new Vector2(0.5f, 0.5f);
            UIKit.Panel(sb, new Color(0.04f, 0.05f, 0.08f, 0.96f));
            ftTitle = UIKit.Label(UIKit.Box(sb, "Baslik", new Vector2(0.5f, 1), new Vector2(0, -30), new Vector2(1060, 160)), "", 64, UIKit.Ink, TextAnchor.UpperCenter, FontStyle.Bold);
            ftLeft = UIKit.Label(UIKit.Box(sb, "Sol", new Vector2(0, 1), new Vector2(50, -210), new Vector2(330, 520)), "", 34, UIKit.Ink, TextAnchor.UpperLeft);
            ftMid = UIKit.Label(UIKit.Box(sb, "Orta", new Vector2(0.5f, 1), new Vector2(0, -210), new Vector2(400, 520)), "", 32, UIKit.Dim, TextAnchor.UpperCenter);
            ftRight = UIKit.Label(UIKit.Box(sb, "Sag", new Vector2(1, 1), new Vector2(-50, -210), new Vector2(330, 520)), "", 34, UIKit.Ink, TextAnchor.UpperRight);
            foreach (var l in new[] { ftLeft, ftMid, ftRight }) l.lineSpacing = 1.15f;
            UIKit.Button(fullTime, "Menu", new Vector2(0.5f, 0), new Vector2(0, 140), new Vector2(440, 90), "Ana menü", 36, () => root.EndMatch(), UIKit.Accent);
            fullTime.Find("Menu").GetComponentInChildren<Text>().color = new Color(0.1f, 0.08f, 0.02f);
            fullTime.gameObject.SetActive(false);
        }

        void FillSummary(Match m)
        {
            string h = m.teams[0].info.shortName, a = m.teams[1].info.shortName;
            string pen = m.shootout ? $"\n<size=30>Penaltılar {m.soGoals[0]} - {m.soGoals[1]}</size>" : m.goldenGoal ? "\n<size=30>Altın gol</size>" : "";
            ftTitle.text = $"<size=30><color=#9aa3b2>MAÇ SONU</color></size>\n{h}  {m.score[0]} - {m.score[1]}  {a}{pen}";
            var gl = new System.Text.StringBuilder(); var gr = new System.Text.StringBuilder();
            foreach (var g in m.goals) (g.side == 0 ? gl : gr).Append($"{g.min}'  {g.who}\n");
            if (m.replica)
            {
                ftLeft.text = gl.ToString(); ftRight.text = gr.ToString(); ftMid.text = "";
                return;
            }
            float tp = Mathf.Max(1f, m.possession[0] + m.possession[1]);
            int p0 = Mathf.RoundToInt(m.possession[0] / tp * 100f);
            string[] names = { "Topa sahip olma", "Şut", "Pas", "Top kapma", "Kurtarış", "Faul" };
            string[] l = { "%" + p0, m.shots[0].ToString(), m.passes[0].ToString(), m.tackles[0].ToString(), m.saves[0].ToString(), m.fouls[0].ToString() };
            string[] r = { "%" + (100 - p0), m.shots[1].ToString(), m.passes[1].ToString(), m.tackles[1].ToString(), m.saves[1].ToString(), m.fouls[1].ToString() };
            string goalsL = gl.Length > 0 ? gl.ToString() : "", goalsR = gr.Length > 0 ? gr.ToString() : "";
            int gLines = Mathf.Max(goalsL.Split('\n').Length, goalsR.Split('\n').Length) - 1;
            string pad = new string('\n', Mathf.Max(0, gLines - goalsL.Split('\n').Length + 1));
            string padR = new string('\n', Mathf.Max(0, gLines - goalsR.Split('\n').Length + 1));
            ftLeft.text = "<color=#f5c542>" + goalsL + pad + "</color>" + (gLines > 0 ? "\n" : "") + "<b>" + string.Join("\n", l) + "</b>";
            ftRight.text = "<color=#f5c542>" + goalsR + padR + "</color>" + (gLines > 0 ? "\n" : "") + "<b>" + string.Join("\n", r) + "</b>";
            ftMid.text = (gLines > 0 ? new string('\n', gLines) + "\n" : "") + string.Join("\n", names);
        }

        // ---------------------------------------------------------- Online

        void BuildOnline()
        {
            online = UIKit.Rect(canvas.transform, "Online", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            UIKit.Panel(online, new Color(0, 0, 0, 0.65f), false);
            var box = UIKit.Box(online, "Kutu", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(820, 900));
            box.pivot = new Vector2(0.5f, 0.5f);
            UIKit.Panel(box, UIKit.PanelC);
            onTitle = UIKit.Label(UIKit.Box(box, "Baslik", new Vector2(0, 1), new Vector2(60, -36), new Vector2(700, 64)), "Online", 46, UIKit.Ink, TextAnchor.MiddleLeft, FontStyle.Bold);
            onStatus = UIKit.Label(UIKit.Box(box, "Durum", new Vector2(0, 1), new Vector2(60, -110), new Vector2(700, 80)), "", 26, UIKit.Dim, TextAnchor.UpperLeft);

            // bağlı değilken: oda kur / koda katıl
            onIdle = UIKit.Rect(box, "Bos", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            UIKit.Button(onIdle, "Kur1", new Vector2(0, 1), new Vector2(60, -210), new Vector2(345, 96), "1'E 1 ODA KUR", 32, () => NetGame.I.Host(1), UIKit.Accent);
            onIdle.Find("Kur1").GetComponentInChildren<Text>().color = new Color(0.1f, 0.08f, 0.02f);
            UIKit.Button(onIdle, "Kur2", new Vector2(0, 1), new Vector2(415, -210), new Vector2(345, 96), "2'YE 2 ODA KUR", 32, () => NetGame.I.Host(2), new Color(0.16f, 0.42f, 0.85f, 0.97f));
            UIKit.Label(UIKit.Box(onIdle, "KodBaslik", new Vector2(0, 1), new Vector2(60, -345), new Vector2(700, 40)), "ARKADAŞININ ODA KODU", 22, UIKit.Dim, TextAnchor.MiddleLeft, FontStyle.Bold);
            var field = UIKit.Box(onIdle, "Kod", new Vector2(0, 1), new Vector2(60, -395), new Vector2(430, 96));
            UIKit.Panel(field, UIKit.Btn);
            var txt = UIKit.Label(field, "", 44, UIKit.Ink, TextAnchor.MiddleCenter, FontStyle.Bold);
            txt.supportRichText = false;
            var ph = UIKit.Label(field, "KOD", 40, new Color(1, 1, 1, 0.25f), TextAnchor.MiddleCenter);
            onInput = field.gameObject.AddComponent<InputField>();
            onInput.textComponent = txt; onInput.placeholder = ph;
            onInput.characterLimit = 12;
            onInput.characterValidation = InputField.CharacterValidation.Alphanumeric;
            onInput.onValidateInput += (t, i, c) => char.IsLetterOrDigit(c) ? char.ToUpperInvariant(c) : '\0';
            UIKit.Button(onIdle, "Katil", new Vector2(0, 1), new Vector2(510, -395), new Vector2(250, 96), "KATIL", 36, () => NetGame.I.Join(onInput.text));
            UIKit.Label(UIKit.Box(onIdle, "Bilgi", new Vector2(0, 1), new Vector2(60, -520), new Vector2(700, 200)),
                "<b>1'e 1</b>: 2 kişi, herkes ayrı takımda; gerisini yapay zekâ oynar.\n<b>2'ye 2</b>: en çok 4 kişi, bir takımda en çok 2 kişi.\nBiri oda kurar, diğeri kodla katılır.\nTelefon, tablet ve tarayıcı birlikte oynar.", 24, UIKit.Dim, TextAnchor.UpperLeft);

            // odadayken
            onLobby = UIKit.Rect(box, "Oda", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            UIKit.Label(UIKit.Box(onLobby, "KodB", new Vector2(0, 1), new Vector2(60, -200), new Vector2(700, 34)), "ODA KODU", 22, UIKit.Dim, TextAnchor.MiddleLeft, FontStyle.Bold);
            onCode = UIKit.Label(UIKit.Box(onLobby, "Kod", new Vector2(0, 1), new Vector2(60, -236), new Vector2(700, 90)), "", 72, UIKit.Accent, TextAnchor.MiddleLeft, FontStyle.Bold);
            onLink = UIKit.Label(UIKit.Box(onLobby, "Link", new Vector2(0, 1), new Vector2(60, -326), new Vector2(700, 36)), "", 20, UIKit.Dim, TextAnchor.MiddleLeft);
            for (int i = 0; i < 4; i++)
            {
                var row = UIKit.Box(onLobby, "Satir" + i, new Vector2(0, 1), new Vector2(60, -380 - i * 66), new Vector2(700, 58));
                UIKit.Panel(row, new Color(1, 1, 1, 0.05f));
                onRows[i] = UIKit.Label(row, "", 28, UIKit.Ink, TextAnchor.MiddleLeft);
                onRows[i].rectTransform.offsetMin = new Vector2(20, 0);
            }
            onSwitch = UIKit.Button(onLobby, "Degistir", new Vector2(0, 0), new Vector2(60, 160), new Vector2(340, 84), "Takımımı değiştir", 28, () => NetGame.I.SwitchSide());
            onStart = UIKit.Button(onLobby, "Basla", new Vector2(0, 0), new Vector2(420, 160), new Vector2(340, 84), "MAÇI BAŞLAT", 32, () => NetGame.I.StartGame(), UIKit.Accent);
            onStart.GetComponentInChildren<Text>().color = new Color(0.1f, 0.08f, 0.02f);

            UIKit.Button(box, "Kapat", new Vector2(0.5f, 0), new Vector2(0, 50), new Vector2(340, 80), "Geri", 32, () =>
            {
                if (NetGame.I.phase != NetGame.Phase.Off) NetGame.I.Leave();
                ShowOnline(false);
            });
            NetGame.I.Changed += RefreshOnline;
            online.gameObject.SetActive(false);
        }

        public void ShowOnline(bool on)
        {
            online.gameObject.SetActive(on);
            if (on) RefreshOnline();
        }

        void RefreshOnline()
        {
            var n = NetGame.I;
            if (n.phase == NetGame.Phase.Playing) { online.gameObject.SetActive(false); return; }
            bool inRoom = n.phase == NetGame.Phase.Lobby;
            onIdle.gameObject.SetActive(n.phase == NetGame.Phase.Off);
            onLobby.gameObject.SetActive(inRoom);
            onStatus.text = n.phase == NetGame.Phase.Connecting ? n.status : n.status;
            onCode.text = n.code;
            string url = Application.absoluteURL;
            if (!string.IsNullOrEmpty(url) && url.StartsWith("http") && n.code != "YEREL")
            {
                int q = url.IndexOf('?'); if (q >= 0) url = url.Substring(0, q);
                onLink.text = "Link: " + url + "?oda=" + n.code;
            }
            else onLink.text = "Arkadaşın Online → kodu yazıp KATIL";
            onTitle.text = inRoom ? (n.teamSize == 1 ? "Online · 1'e 1" : "Online · 2'ye 2") : "Online";
            for (int i = 0; i < 4; i++)
            {
                onRows[i].transform.parent.gameObject.SetActive(i < n.MaxMembers);
                onRows[i].text = i < n.members.Count ? n.MemberLabel(n.members[i]) : n.teamSize == 1 ? "<color=#6b7280>rakip bekleniyor…</color>" : "<color=#6b7280>boş · yapay zekâ</color>";
            }
            onStart.gameObject.SetActive(inRoom && n.IsHost);
            onSwitch.gameObject.SetActive(inRoom);
            UIKit.SetLabel(onSwitch, n.teamSize == 1 ? "Takımları değiştir" : "Takımımı değiştir");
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
            if (!m.online)
            {
                m.paused = p;
                Time.timeScale = p ? 0f : 1f;
            }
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
            // online bağlantı koptuysa nedenini göster
            if (online != null && NetGame.I != null && NetGame.I.phase == NetGame.Phase.Off && !string.IsNullOrEmpty(NetGame.I.status)) ShowOnline(true);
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
            m.OnFullTime = () => { FillSummary(m); msgUntil = 0f; fullTime.gameObject.SetActive(true); };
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
            clockText.text = m.shootout ? $"PEN {m.soGoals[0]}-{m.soGoals[1]}" : m.ClockText;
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
            var c = m.LocalControlled;
            playerText.text = c != null ? $"<b>{c.number}</b>  {c.displayName}" : "";
            bool mine = c != null && m.restartTeam == c.team && (m.ball.owner == c || m.ball.owner == null);
            if (m.state == MatchState.KickOff && mine) hintText.text = "Başlama vuruşu için pas tuşuna bas";
            else if (m.state == MatchState.Restart && m.restartType == RestartType.Penalty && c != null)
                hintText.text = touch.gameObject.activeSelf ? "" : m.restartTeam == c.team ? "Penaltı: yön tuşu + ŞUT (ileri basılı = yüksek)" : "Kaleci: yön tuşu + PAS ile atla";
            else if (m.state == MatchState.Restart && mine)
                hintText.text = m.restartType == RestartType.ThrowIn ? "Taç: sarı oku gezdir, pas at"
                    : m.restartType == RestartType.Corner ? "Korner: sarı oku gezdir, pas (kaydırarak: orta türü)"
                    : m.restartType == RestartType.FreeKick ? "Serbest vuruş: sarı ok + pas ya da ŞUT"
                    : "Kale vuruşu: sarı oku gezdir, pas at";
            else hintText.text = "";
        }
    }
}
