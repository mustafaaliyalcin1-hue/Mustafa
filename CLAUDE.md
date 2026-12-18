# Proje notları

- Kullanıcıyla Türkçe konuş.
- Tepetaklak Rampa oyunu: `rampa/index.html` (tek dosya). Her önemli güncellemeden sonra kısa bir tanıtım videosu yap
  (kullanıcı istedi): oyundan sahne sahne çekim `video/scripts/*_cekim.cjs`, kurgu `video/src/fragman/*.tsx` (Remotion),
  müzik `video/public/fragman/muzik.mp3`, çıktı `rampa/<ad>.mp4`; videoyu kullanıcıya dosya olarak gönder.
- Oyunun adı artık **Kaçak Plaka** (kullanıcı istedi, 2026-12-09; GTA tarzı ciddi açık dünya, eski rampa/takla havası geri planda). Logo: CSS plaka (`.plate`), giriş ekranı `#loading` (sahne kartları `.ki-bg` içinde `intro/N.jpg`; eski modellerle birlikte silindi, yeni modellerle geri eklenecek; dokununca menü; `__noAO`/`?oda` ile atlanır). "Hey Tepetaklak" sesli asistan adı şimdilik aynı kaldı. Şehir HDRI `rampa/models/env/` (CC0).
- Eski modellerin hepsi silindi (kullanıcı istedi, 2026-12-09; yayından da): yerlerinde gri yer tutucular var, `MODEL SLOT` yorumlarıyla işaretli. Araçlar `phVeh` (buildCar/Moto/Skuter/Kartal/Bulut/Kapsul/Voltra, trafik `carTrafficGeo`), insanlar `phBody`/`buildPerson` (+`heroApply`), silahlar `cbGunMesh`/`cbTurretMesh`, binalar şehirdeki `mats` (5 grup), il simgeleri `phLandmark` (LMK/LMK2). Yeni model aynı arayüzü döndürmeli (yorumlarda yazıyor). Eski kodlar git geçmişinde.
  Masaüstünde ikincil düğmeler `.sec` sınıfıyla gizli, "Diğer" (`#bMore`) → `#tmenu`. Otomatik kalite `DYN` (önce AO, sonra çözünürlük; `__noAO` çekimde kapatır).
  Çekim yerel sunucusuz da olur: `video/scripts/guncelleme20_cekim.cjs` (Playwright istek yakalama, three.js 0.170 `npm pack` ile).
- Dikey Instagram tanıtımı (1080x1920): `video/src/reels/TanitimReels.tsx`. Claude Stüdyo eklentileri kullanılmıyor (kullanıcı kapattırdı);
  videolar her zamanki gibi oyundan çekim + Remotion kurgusuyla yapılır.
- Tepetaklak silahları: her silah ayrı dosyada `rampa/models/silahlar/<ad>.js` (tabanca, taramali, pompali, sniper, rpg, taret), ortak malzeme/doku kiti ve SÖZLEŞME `ortak.js`, yükleyici `index.js`;
  index.html `silGun`/`SIL` ile yükler (yüklenmezse gri yer tutucu). Önizleme `node video/scripts/silah_onizleme.cjs <ad> <klasör>`, oyunda elde çekim `video/scripts/silah_oyun_test.cjs`.
- İl simgeleri: `LANDM.defs` (plaka → yerler), modeller `LMK`. Diyarbakır'a (21) hiçbir şey konmayacak (kullanıcı istedi).
- Fütüristik tasarım ana uygulamaya taşındı (kullanıcı ayrı panel istemedi): ana ekran "komuta merkezi" `js/activities/home.js`,
  tema `styles.css` sonundaki "FÜTÜRİSTİK TEMA" bölümü (bulanıklık yok, iPhone siyah ekran yapıyordu). Öğrenme paneli de
  ayrıca duruyor (kullanıcı istedi, menüde "🚀 Öğrenme paneli"): kaynak `arayuz/` (React + Tailwind v4), `cd arayuz && npm run build` → `panel/` (commit edilir).
- Hata Kumandası: `kumanda/index.html` (tek dosya) → localStorage `konusan-arkadasim:hatalar` ile ana uygulamada bilerek hata açar/kapatır;
  uygulama tarafı `js/chaos.js` + `styles.css` (bug-*). Uzaktan: Yönetim paneli (#/parent) en altındaki "Sürüm 2.4.0 · Yapı <kod>" satırındaki 6 haneli kod — sürüm kodu gibi görünür, kumanda
  geçmez (kullanıcı istedi; uygulamadan kumandaya bağlantı yok) → ntfy.sh konusu `ka-surum-<kod>` (kumanda POST eder, uygulama SSE ile dinler). Hatalar ilerlemeye dokunmaz. `main` dalı da proje dalıyla güncel tutulur.
- Tasarım standardı (kullanıcı istedi, "yapay zeka şablonu" gibi görünmesin): sade, tutarlı, 6-8 yaş için okunaklı. Ana uygulamada
  `styles.css` sonundaki "SADE TASARIM" katmanı, panelde `arayuz/src/index.css`. Kart köşesi 20px, kontrol 14px, iç boşluk 20/16px, Lexend 17px.
  İkonlar tek set: Lucide (`js/icons.js`, panelde `lucide-react`). Süs emojisi/parlama/tarama ışığı ekleme; vurgu yalnızca ana aksiyonda.
- Sorulardaki resimler emoji değil çizim: `resim/*.svg` (Microsoft Fluent Emoji Flat, MIT), `js/pictures.js` → `pic(emoji)`.
  Yeni içerik resmi eklenince: `npm pack @lobehub/fluent-emoji-flat` → `node scripts/resim-hazirla.mjs <assets klasörü>`.
- Oyun modu (Macera): `js/activities/adventure.js`, rotalar `#/oyun` (harita, 12 durak) ve `#/oyun-durak/<n>` (5 karışık soru:
  dinle-resmi bul, resme bak-kelime seç, hece diz, eksik harf; İngilizcede anlam). İlerleme `store.adventure(lang)` / `finishStation`.
- Köprü Oyunu: `js/activities/bridge.js` (`#/kopru`): söylenen kelime sol mu sağ taşta mı, ←/→ tuşları ya da dokunma; 10 basamak,
  süre (1. sınıf 75 sn, 2. sınıf 60 sn), yanlış −3 sn, kimse düşmez. Kelimeler benzer ses çiftleri + resimli kelimeler ("öl" hariç).
- Mola/bakım: `kapali.json` {"until": ms} → o saate kadar bütün cihazlarda "Kısa bir mola" ekranı (`js/maintenance.js`, 30 sn'de bir kontrol).
  Kumandada "Uygulamayı 10 dk kapat" yalnızca kodlu cihazı kapatır (chaos `bakim`). Süresiz bakım: kapali.json {"bakim": true} ("Bakımdayız" ekranı). Açmak için {"bakim": false, "until": 0}.
- Arena 2030 (3B stadyum bilet demosu, kullanıcı istedi): `stadyum/` (tek sayfa, derlemesiz; three.js `stadyum/vendor/three`).
  Geometri `js/stadium.js`, loca iç mekânı `js/vip.js` (Khronos modelleri, lisanslar `assets/models/lisanslar/`), uygulama/kamera/tur `js/app.js`.
  Yayın: GitHub Pages `claude/turkish-pronunciation-app-ddy6r6` dalından yapılır (main'den değil) → https://mustafaaliyalcin1-hue.github.io/Mustafa/stadyum/ ; o dal da güncel tutulmalı.
  `?tur` demo turunu oynatır, `?capture` kare kare çekim içindir: `node video/scripts/stadyum_cekim.cjs <kare-klasörü>` (yerel sunucu 8765). Künye `stadyum/KUNYE.md`.
  Tanıtım: kurgu `video/src/fragman/Stadyum.tsx` + `video/src/reels/StadyumReels.tsx`, çıktı `stadyum/video/arena2030.mp4` ve `arena2030-reels.mp4`.
  Telefonda dokunma: canvas boyu JS ile innerHeight'a sabit (100vh adres çubuğu yüzünden kayıyordu), parmak toleransı + en yakın koltuk seçimi (`clickAt`), stadyum panel ile fiyat şeridi arasındaki boş alana sığar (`poseOverviewPhone`).
- Eym Dr. Arena 3D (kullanıcının kendi oyunu, arayüzü yenilendi): `eym-arena/index.html` (tek sayfa, derlemesiz; three.js r128 `eym-arena/vendor`,
  yazı tipleri `eym-arena/fonts`, ikonlar Lucide). 3B modeller ayrı dosyalarda `eym-arena/models/` (`ortak.js` kayıt defteri `window.EYM`:
  silah-0..4, bot, sargi, harita-0-col, harita-1-neon, harita-2-tas, golem (Taş Golem boss), kalkan (kalkanlı bot), silah-3-golem-topu (v=18),
  kaplamalar (`EYM.skin(v)` v 11–17, fotoğraf değil kodla çizilmiş doku)); dosya yoksa/hata verirse oyun eski basit modele döner. Önizleme: `models/onizleme.html?f=<dosya>&gun=<t>` (ya da `&bot`, `&bandage`).
  Arkadaşın sürümleri (Görevler, Taş Golem, kalkanlı bot, kaplamalar) bizim arayüz ve modellerle birleştirilir; arkadaşın modelleri/emoji yazıları alınmaz,
  Kasa ekranı ayrı kalır. Ana menüde "Boss savaşı" düğmeleri (Taş Golem: gOnly, Imposter: bossOnly; kullanıcı istedi).
  Kullanıcıya özel nişan yardımı kodu (aç/kapa, `S.aim`, `aimAssist`): kod sayfada düz yazı değil, FNV-1a özetiyle (`aimKod`) denetlenir;
  kodu depoya/commit'e yazma. Online 1v1'de çalışmaz. Dürbün: sağ tık/L2, yakınlaştırma 2×·4×·8×·12× (tekerlek, +/−, yön ↑↓, telefonda +/− düğmeleri). Oyun kumandası (Gamepad API,
  PlayStation/Xbox standart düzen): oyunda ve menülerde çalışır (`gpGame`, `gpMenu` index.html sonunda).
  Among Us karakterleri (boss/Imposter) başka oyunun karakteri olduğu için yeniden modellenmedi. Yayın: https://mustafaaliyalcin1-hue.github.io/Mustafa/eym-arena/
  Tanıtım: çekim `video/scripts/eym_cekim.cjs <col|neon|golem|durbun|kasa|foto>` (sanal zaman + otomatik nişancı), kurgu `video/src/fragman/EymArena.tsx`, çıktı `eym-arena/tanitim.mp4`.
  Online 1v1 GitHub sayfasında da çalışır (kullanıcı istedi): `eym-arena/oda.js` → `window.EYMNET.join()` (Claude 'room' ile aynı arayüz: presence/peers/leave),
  herkese açık MQTT sunucularına (EMQX, HiveMQ, Mosquitto; WSS) aynı anda bağlanır, durum sıra numarasıyla ayıklanır. Davet bağlantısı `?oda=KOD`;
  yerel test için `?mqtt=ws://127.0.0.1:9001` (aedes + ws ile yerel sunucu, iki tarayıcı bağlamı).
- Viraj GP (kullanıcı istedi: Monoposto türünde mobil yarış oyunu, özgün; takım/pilot/pist adları hayalî): `viraj-gp/` (tek sayfa, derlemesiz; three.js `viraj-gp/vendor/three`).
  Pist geometrisi + hız profili `js/track.js` (Node'da da çalışır), yarış/fizik/yapay zekâ/pit/DRS/lastik `js/sim.js`, takım/pilot/hamur verisi `js/data.js`,
  sahne `js/world.js`, araç görselleri `js/car.js`, menü/HUD/kamera/şampiyona `js/main.js`, giriş (dokunma, eğim, klavye, kumanda) `js/input.js`, ses `js/audio.js`.
  3B modeller ayrı dosyalarda `models/` (kullanıcı istedi: her modeli ayrı ajan yapar): arac, teker, start, tribun, pit, doga, sehir; her dosyanın başında
  değiştirilmemesi gereken SÖZLEŞME yorumu var. Önizleme `models/onizleme.html?m=<ad>`. Kayıtlar localStorage `virajgp:` önekiyle.
  Oyuncu aracı gerçekçi fizikle sürer (kullanıcı istedi): `sim.js` `VEH` tek iz modeli, lastik eğrisi, yük aktarımı, sürtünme çemberi, patinaj/kilitlenme,
  ABS ve çekiş kontrolü (Ayarlar). Hız profili (`track.js` speedProfile) de sürtünme çemberiyle hesaplanır; yapay zekâ ve fren yardımı onu kullanır.
  Dokunmatik düzen (kullanıcı istedi): solda ◀ ▶ ve üstünde FREN, sağda GAZ; otomatik gaz varsayılan kapalı.
  Test parametreleri: `?yaris|siralama|zk&pist=<id>&tur=N&oto&hiz=N` (oto: otomatik pilot, hiz: zaman hızlandırma). Künye `viraj-gp/KUNYE.md`.
  Yayın: https://mustafaaliyalcin1-hue.github.io/Mustafa/viraj-gp/
- Hikaye modu "Kırık Pusula" (Kaçak Plaka): `rampa/oyun/hikaye.js` (ayrı modül; index.html yalnızca `window.__tt` köprüsü + `<script src="oyun/hikaye.js">`
  + `cbTargets/cbHit` içinde `window.__dusman` kancası). İki ana karakter id `kerem` (Kerem Aksoy) ve `zeynep` (Zeynep Arslan); modeller `window.KARAKTER.sec(id)`.
  Görevler `GOREVLER` dizisinde adım listesi (git, bekle, kovala, takip, kac, catisma, havada, hiz, konus, karakter). Panel: "Hikaye" düğmesi / J. Kayıt `tepetaklak2.hikaye`.
  Test: `window.HIKAYE.baslat('g3')`, `HIKAYE.atla()`. Ton ciddi suç/aksiyon (kullanıcı istedi: "Tepetaklak ruhunu unut"), çatışma ve GTA tarzı kovalamaca olsun.
- Gol Gecesi (kullanıcı istedi: Unity URP, mobil + PC, gerçekçi 3D futbol; takımlar gerçek Süper Lig kulüpleri — Amedspor yok, arma yok; oyuncu adları hayalî): `GolGecesi/` (Unity 6000.3.28f1 projesi, `BENIOKU.md`).
  Her şey koddan kuruluyor (`Assets/GolGecesi/Scripts`, giriş `GameRoot`); sahne/malzeme/yapı `Editor/ProjeKurulum.cs` (menü "Gol Gecesi > Projeyi Kur").
  Bulutta Unity CLI (`~/.local/bin/unity`, ortam "Mustafa-unity") + Editor `~/Unity/Hub/Editor/6000.3.28f1`; derleme `-batchmode -executeMethod GolGecesi.EditorTools.ProjeKurulum.BuildLinux`,
  çalıştırma `xvfb-run ... -force-glcore` (Vulkan lavapipe'ı reddediyor). Test: `-sim N` (istatistik), `-girdisinama`, `-otomatik`, `-cekim <klasör> -sure N`, `-menu`.
  Her adım Türkçe kısaca anlatılır, sonra tanıtım videosu (`GolGecesi/Tanitim/*.mp4`). Yol haritası BENIOKU.md'de.
  Yayın (Pages dalı `claude/turkish-pronunciation-app-ddy6r6`, `gol-gecesi/`): WebGL `-executeMethod ...ProjeKurulum.BuildWebGL` (şablon `Assets/WebGLTemplates/GolGecesi`, gzip+fallback), APK `...BuildAndroid` (IL2CPP ARM64, debug imzalı; NDK r27c elle kuruldu), video `gol-gecesi/tanitim.mp4`. 1.0 (kullanıcı "kendi önerilerini ekle, grafikleri güzelleştir"): gol tekrarı `Core/Match.Replay.cs`, maç sonu özeti `GameUI.FillSummary`, top izi, tribün coşkusu, renk düzenlemesi; video `Tanitim/adim10_tekrar_grafik.mp4` (Pages `gol-gecesi/tanitim-guncelleme10.mp4`). Online 1'e 1 (kullanıcı istedi, 0.9: Online ekranında "1'E 1 ODA KUR", `NetGame.teamSize`=1, test `-bire1`; video `Tanitim/adim9_bire1.mp4`, Pages `gol-gecesi/tanitim-guncelleme9.mp4`) ve Online 2'ye 2 (kullanıcı istedi): `Scripts/Net/NetGame.cs` (ev sahibi yetkili; Multiplayer Services oturumu + Relay WSS, oda kodu, en çok 4 kişi), kumanda durumu `Core/PadState`; yerel test `scratchpad agtest` mantığı: `-yerelhost -otobasla 2` + `-yerelkatil`. Bulut makinesinden Relay sunucusuna (port 37011) bağlanılamıyor; gerçek oda yalnızca auth/lobi/kod adımına kadar burada test edilebilir. Video `Tanitim/adim2_online.mp4` (Pages: `gol-gecesi/tanitim-online.mp4`).
  Kontroller eFootball mobil mekaniği (kullanıcı istedi, logo yok): 4 tuş ŞUT/PAS/ARA PAS/DEPAR (savunmada TOPA KAY/BASKI/DEĞİŞTİR/DEPAR), tuşu kaydırarak bırakma = vuruş biçimi, basılı = elle nişan, sol tarafta çift dokunma/kaydırma/yay hareketleri, DEPAR çalımları, duran topta sarı ok, penaltıda sağ tarafı kaydırma (`UI/TouchControls.cs` → `Gest` kodları `Core/InputHub.cs` → `PadState.gests` → `Core/HumanControl.cs`; online'da `NetGame` taşır). Menüde "Kontroller" ekranı (`GameUI.BuildControls`). Tuş görünümü/yeri eFootball mobildeki gibi (kullanıcı ölçüleri verdi): sağ altta 2x2 — Depar sağ alt en büyük (%24 yükseklik), solunda Pas, Depar üstünde Şut, Pas üstünde Ara Pası (%19); iki halkalı yarı saydam yeşil tuşlar, yön okları, basılıyken mavi halka; sol yarıda dokunulan yerde açılan joystick (`TouchHoldButton`, `TouchJoystick`). Mavi ok yalnızca tuş basılıyken, yarı saydam. Kaleciler 0.7'de zayıflatıldı. Beraberlik kuralı (kullanıcı istedi, 0.8): Ayarlar → Beraberlikte: berabere / altın gol (30 dk, sonra penaltı) / seri penaltı (`GameData.Draw`, `Match.StartShootout`); video `Tanitim/adim8_beraberlik.mp4` (Pages: `gol-gecesi/tanitim-guncelleme8.mp4`). Video `Tanitim/adim7_duzen.mp4` (Pages: `gol-gecesi/tanitim-guncelleme7.mp4`). Kaleci topu elindeyken rakip 4 m yaklaşamaz, top gol olmaz (`Match.KeeperHandsRule`); video `Tanitim/adim6_tuslar_kaleci.mp4` (Pages: `gol-gecesi/tanitim-guncelleme6.mp4`). Test: `-girdisinama` (+ `-durantop penalti|penaltikaleci|serbest|korner`, günlükte `[HAREKET]`), `-kontroller`. Faul/serbest vuruş/penaltı var; kart/baraj yok. Video `Tanitim/adim5_kontroller.mp4` (Pages: `gol-gecesi/tanitim-guncelleme5.mp4`); kumanda PES düzeni.
  Grafik (kullanıcı: "grafikler kötü"): loft mesh oyuncular `Visual/FootballerBody.cs`, forma deseni `TeamInfo.Kit(...)` + dokuya çizilen numara, normal haritalı çim, SSAO. Video `Tanitim/adim3_kontrol_grafik.mp4` (Pages: `gol-gecesi/tanitim-guncelleme3.mp4`).
  Gerçekçi oyuncular (kullanıcı: "Mixamo değil sen bul at"): Quaternius Universal Base Characters + Universal Animation Library, CC0 (`Resources/GG/Insan/LISANS.txt`);
  `Araclar/insan_cevir.mjs` glb'leri `.bytes`'a çevirir (paket yok), kurulum/animasyon `Visual/HumanAsset.cs` + `FootballerBody.Real.cs` (forma dokuya `Konum` haritasıyla boyanır, sırt numarası çıkartma), `-ilkel` eski gövde.
  Linux yapısında `-buildTarget Linux64` ver (Android/WebGL yapısından sonra hedef değişik kalınca post-process boş ekran veriyordu). Video `Tanitim/adim4_gercekci_oyuncular.mp4` (Pages: `gol-gecesi/tanitim-guncelleme4.mp4`).
