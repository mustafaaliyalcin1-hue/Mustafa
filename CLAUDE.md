# Proje notları

- Kullanıcıyla Türkçe konuş.
- Tepetaklak Rampa oyunu: `rampa/index.html` (tek dosya). Her önemli güncellemeden sonra kısa bir tanıtım videosu yap
  (kullanıcı istedi): oyundan sahne sahne çekim `video/scripts/*_cekim.cjs`, kurgu `video/src/fragman/*.tsx` (Remotion),
  müzik `video/public/fragman/muzik.mp3`, çıktı `rampa/<ad>.mp4`; videoyu kullanıcıya dosya olarak gönder.
- Dikey Instagram tanıtımı (1080x1920): `video/src/reels/TanitimReels.tsx`. Claude Stüdyo eklentileri kullanılmıyor (kullanıcı kapattırdı);
  videolar her zamanki gibi oyundan çekim + Remotion kurgusuyla yapılır.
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
- Ev Paneli (kullanıcının Samsung SM-T560 tableti, Android 4.4.4 → Home Assistant duvar paneli): `ev-paneli/panel.html` (tek dosya, derlemesiz).
  Eski WebView için bilerek ES5 + `-webkit-` önekli flex; değişiklikten sonra acorn `ecmaVersion:5` ile denetle. Kurulum kılavuzu `ev-paneli/README.md`.
  HA'nın `config/www/` klasörüne konur → `http://<HA-IP>:8123/local/panel.html`; giriş HA login_flow (kullanıcı/şifre) ya da uzun ömürlü jeton.
  Odalar/cihazlar HA alan kayıtlarından otomatik gelir. Demo: `panel.html?demo`. TV kumandası (Universal Remote Card yerine, özgün): `KUMANDA` tablosu, entegrasyon `S.reg[..].platform`'dan, aynı cihazdaki remote/media_player eşlenir. Kiosk köprüsü `window.EvPaneliKiosk` (parlaklik(-1|0-100), ekran, ayarlar, yenile).
  Kiosk APK kaynağı `ev-paneli/kiosk/` (Java, minSdk/targetSdk 19, kütüphanesiz; Gradle `assembleRelease` ya da SDK'sız `derle.sh`).
  İmza anahtarı depoya KONMAZ (.gitignore). dl.google.com bu ortamda kapalı; indirilen derleme araçlarını çalıştırmak izin ister.
