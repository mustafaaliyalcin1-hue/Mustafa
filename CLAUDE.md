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
- Arabaya/motosiklete biniş-iniş animasyonu (kullanıcı istedi): `rampa/js/binis.js` (`window.BINIS`; bin/in/atla/frame). Klipler surucu.glb'den
  (Arabaya_Bin, Kapi_Ac, Motor_Bin, Surus_Otur, Motor_Sur) oyuncu karakterine her karede aktarılır: `models/blender/surucu.js` kaynak() + `models/karakterler.js` tick({klip}).
  Sürerken karakter koltukta görünür. index.html: footToggle → BINIS.bin/in, footBoard/footUi. Çekim `video/scripts/binis_cekim.cjs`.
  Oyuncu yürürken Bekle/Yuru/Kos klipleri (binis.js yuru), yayalar `models/yayalar-hazir.js` KLIP (yürü/koş/bekle/telefon/konuş/otur/fırlatıl); görünüş Rocketbox kalır.
  Araba çalmada oyuncu Kapi_Ac/Disari_Cek, sonra BINIS.bin({acik:true}); çalınan sürücü gerçekçi yaya modeli. Sokak lambası/trafik ışığı `js/sokak-blender.js`
  (CITY.prim gizlenir, CITY.onLamps/onLights), bank `js/sokak-esya.js` (Blender). meshopt geometrisine applyMatrix4 öncesi Float32 (flo).
- Kapılar GTA tarzı (kullanıcı istedi): `doorTick` kanadı gövdeyle iter (oyuncu kapıya doğru yürürken), bırakınca yay+sönümle salınıp kapanır;
  binadan çıkınca `doorExit(r)` oyuncuyu kapının önüne koyar, kanat dışarı açılır, uzaklaşınca kapanır (p.a: + içeri, − dışarı).
  Silah dükkânı: STORES'ta kind `silah` (Nişangâh Silah, Avcı Pazarı), iç mekân `BLD.silah` (raflara SIL.W modelleri asılır), tezgâhta `shopOpen(true,'dukkan')`;
  içeride alınan silah çıkınca ele geçer (CB.pend). Çekim `video/scripts/silah_dukkan_cekim.cjs`. Animasyonlar yeniden yapılmayacak (kullanıcı yanlışlıkla istemişti).
- Hikaye modu "Kırık Pusula" (Kaçak Plaka): `rampa/oyun/hikaye.js` (ayrı modül; index.html yalnızca `window.__tt` köprüsü + `<script src="oyun/hikaye.js">`
  + `cbTargets/cbHit` içinde `window.__dusman` kancası). İki ana karakter id `kerem` (Kerem Aksoy) ve `zeynep` (Zeynep Arslan); modeller `window.KARAKTER.sec(id)`.
  Görevler `GOREVLER` dizisinde adım listesi (git, bekle, kovala, takip, kac, catisma, havada, hiz, konus, karakter). Panel: "Hikaye" düğmesi / J. Kayıt `tepetaklak2.hikaye`.
  Test: `window.HIKAYE.baslat('g3')`, `HIKAYE.atla()`. Ton ciddi suç/aksiyon (kullanıcı istedi: "Tepetaklak ruhunu unut"), çatışma ve GTA tarzı kovalamaca olsun.
- GTA güncellemesi (2026-12-19, mali istedi): polis kapatılamaz, 6 yıldız (`js/aranma.js` SWAT/ordu), benzinlik (`js/benzin.js` tamir + sınırlı benzin), market/banka soygunu (index SOY, `models/binalar/ic-banka.js`),
  legal iş (`js/is.js`), sol düğme sütunu + Tab karakter geçişi (`js/karakter-gecis.js`), her binanın kapısı (homeIn ← CITY.blds), 81 il yerine ada şehri (CITY.adaF/land/waterAt; `js/ada.js` tekne, şehir dışında göktaşı),
  3B cepheler (`models/binalar/cephe3b.js`), 24 saat gün döngüsü (`js/gokyuzu.js`), gece lambaları (`js/sokak-blender.js`). CITY.isLand(x,z) dünya koordinatı, blok için CITY.land(i,j). Video `rampa/gta-guncellemesi.mp4` (`video/scripts/gta_guncelleme_cekim.cjs`, `GtaGuncelleme.tsx`).
- DUYGU-OKU proje ödevi (tek dosyalık HTML belge + çalışan prototip): `duygu-oku/index.html` ELLE DÜZENLENMEZ, `node duygu-oku/derle.mjs` ile `duygu-oku/src/`'den üretilir
  (`src/temel` ortak stil/API `window.DO`/duygu ve öykü verisi, `src/parca/<ad>.html|css|js` bölümler, sıra `src/sira.json`, Lucide ikonlar `src/ikon`).
  Kaynakça künyeleri yalnızca aramayla denetlendi; uydurma kaynak/sonuç eklenmez. Güvenlik taraması `p3-yansit.js` `tara()`.
  3B kapak "Duygu Evreni" (kullanıcı istedi: fantastik ama uçuk değil, kaliteli): modeller `src/temel/dunya.js` (altı ada `DO.adalar`, kitap, öykü ağacı; deftere eklenen her sözcük ağaçta fener),
  kamera/panel/dalış `src/parca/evren.*`, three.js alt kümesi `src/temel/three-ozel.js` (`three-giris.js`'ten esbuild ile). WebGL yoksa ve hareket azaltmada da çalışır. `?cekim` kare kare çekim (`DO.evren`).
  Dünya bütün sayfanın arkasında (kullanıcı istedi: her yer fantastik): sabit tuval `#ev-dunya`, kaydırmaya bağlı kamera durakları `evren.js` `YOL`, gök paletleri `dunya.js` `HAVA`, gök balinası/ay/şelale;
  bölüm metinleri kitap yaprağında (`derle.mjs` `.yaprak` ile sarar), görünüm `src/parca/yolculuk.css`. Sesler ElevenLabs'ten (kullanıcı istedi): `src/ses/*.mp3` HTML'ye gömülür, çalar `src/parca/ses.js` (`DO.ses`, varsayılan kapalı);
  ücretsiz plan atıf ister, altbilgideki "elevenlabs.io" künyesi silinmez. Video sesleri `video/public/duygu-ses/` (anlatıcı s1–s10, müzik, ortam), kurgudaki `SOZ`/`Sesler`.
  Tanıtım: `video/scripts/duygu_oku_cekim.cjs <sahne> <klasör>` → `video/public/duyguoku/<sahne>.mp4`, kurgu `video/src/fragman/DuyguOku.tsx`, çıktı `duygu-oku/tanitim.mp4`.
  "Duygu Atölyesi" bölümü: etkinlikler `src/atolye/<id>.js|css` (`DO.atolye.ekle`), 3B ekleri `src/temel/dunya-ek/`, ek öyküler `src/temel/oyku/`; liste `src/parca/atolye.*` içinde. Mali'nin belge metinleri değiştirilmez.
  Sınıf Panosu (kullanıcı istedi: girenler ve işaretledikleri görünsün): `src/parca/pano.*`, API `DO.pano` (cekirdek.js; kayıt yalnızca bu cihazda, rumuzla ve isteyerek, son adımdaki "Panoya ekle"; günlük yazıları alınmaz).
  Deneme verisi `src/temel/deneme.js` (40 ajan öğrenci rolüyle doldurdu; sayfada "gerçek veri değil" uyarısı kalmalı). Araçlar: `node arac/doldur.cjs bilgi|doldur` (gerçek tıklamayla doldurur), `arac/pano-birlestir.cjs <klasör>`.
  Yayın: https://mustafaaliyalcin1-hue.github.io/Mustafa/duygu-oku/ (kullanıcı onayladı)
- Ayçeken (kullanıcı istedi: arkadaşları için tamamen özgün 3B oyun, 20 ajanla yapıldı): `ayceken/` (tek sayfa, derlemesiz; three.js r170 `ayceken/vendor`). Ana mekanik: asadaki küçük ay (Dolun) ile
  bütün dünyanın deniz seviyesi üç kademe (−4/0/+4) değişir. Oyuncu Yosa, son düşman Kör Fener. Tasarım + modül API'leri `ayceken/SOZLESME.md`; çekirdek `js/main.js`, `fizik.js`, `zemin.js`, `veri.js`;
  bölgeler `bolgeler/<id>.js` + `<id>.zemin.js`. Bütün model/doku/ses kodla üretilir; bilinen oyunlar taklit edilmez. Kayıt localStorage `ayceken:`.
  Online (kullanıcı istedi): arkadaşlar aynı körfezde, en çok 6 kişi, davet `?oda=KOD`; kendi sunucumuz yok, herkese açık MQTT (`js/oda.js`), oda mantığı `js/cevrim.js`, düşmanlar `js/cevrim-dusman.js`,
  arkadaş modeli `js/dost.js`, ekranlar `js/arayuz-oda.js` + `css/oda.css`; ayrıntı SOZLESME §5. Online test `node ayceken/arac/oda-test.cjs [bölüm] [--gecikme 90,80]` (yerel sunucu; gerçek sunuculara buradan bağlanılamıyor).
  Test: `node ayceken/arac/foto.cjs "<sorgu>" <png> [--telefon|--dikey] [--t sn] [--js kod]` (sorgu: `oyna`, `basla=x,z,yon`, `gelgit=`, `yetenek=`, `kam=`), baştan sona `ayceken/arac/tam-test.cjs`.
  GLSL'de `smoothstep(büyük,küçük)` yazma. Kamera önündeki eşya yalnızca MeshStandardMaterial ise saydamlaşır. Yayın: https://mustafaaliyalcin1-hue.github.io/Mustafa/ayceken/
- Vizör (Mali istedi: telefon kamerasıyla gerçek hayatta FPS; silah ekranda ASLA görünmez, telefonun kendisi silahtır): `vizor/` (tek sayfa, derlemesiz). Silah/ürün/fiyat `js/veri.js`,
  maç mantığı `js/mac.js` (ekransız; skor = herkesin yayınladığı kendi ölümlerinin toplamı), oda `js/oda.js` (Ayçeken'den; paketler AES-GCM şifreli çünkü konum taşır, 8 haneli kod), GPS+pusula `js/sensor.js`,
  kamera/WebGL görüşler/kişi izleme `js/kamera.js` + `js/isci.js` (MediaPipe, worker), nişan/HUD `js/oyun.js` (`eslestir`: kutu ↔ oyuncu), ekranlar `js/main.js`. Yalnız galibiyet 100 puan verir; UV 25.000 = 250 galibiyet.
  Yönetici modu (menüde en altta 10 sn, sonra en üstte 10 sn) oyunda hiçbir yerde anlatılmaz. iPhone: izinler tek tek istenir, `play()`/izin beklemesi süreli, kamera yoksa `kameraYok()` açıklar; modül değişince `?2` sürüm eklerini (index.html + js içe aktarmaları) artır. Test: `node vizor/arac/test.cjs <mac|tek|kalabalik> <kamera.mjpeg> <foto klasörü>`. Yayın: https://mustafaaliyalcin1-hue.github.io/Mustafa/vizor/
- Mahalle Efsanesi: Sıfırdan Abi (kullanıcı istedi: Unity ile 3B açık dünya mahalle komedisi; başka oyundan model/logo/isim kullanılmaz, kan yok): `mahalle-efsanesi/`.
  Yayın dosyaları klasörün kökünde (`index.html`, `Build/`, `kapak.jpg`), Unity projesi `mahalle-efsanesi/unity/` (6000.3.28f1, URP, WebGL). Her şey kodla kurulur (model, doku, ses, arayüz); tek sahne, tek kök `Oyun`,
  modüller `unity/Assets/Oyun/Kod/*.cs`, sözleşme ve API'ler `unity/SOZLESME.md`. `index.html` elle düzenlenmez, kaynağı `unity/Assets/WebGLTemplates/Mahalle/index.html`.
  Derleme: Unity `-batchmode -nographics -buildTarget WebGL -executeMethod Mahalle.EditorTools.Kur.WebDerle -cikti <klasör>`; çıktıyı `unity/yayinla.sh <klasör>` köke koyar. Unity lisansı makineye bağlıdır, giriş bilgisi depoya yazılmaz.
  Kayıt localStorage `mahalle-efsanesi:kayit` / `:ayar`. Denemeler `unity/Deneme/*.txt` (Test.cs komutları; `bastan.txt` + `borcyol.txt` baştan sona oynar), tarayıcıda `__oyun.SendMessage('Oyun','Komut','<komutlar>')`.
  Online (kullanıcı istedi): arkadaşlar aynı mahallede, en çok 6 kişi, davet `?oda=KOD`; herkese açık MQTT (`unity/Assets/WebGLTemplates/Mahalle/oda.js`, `oda-pencere.js`), oyun tarafı `Oda.cs`, `Dost.cs`, `Birlikte.cs`, `OdaYaris.cs`, `OdaEkran.cs`;
  ayrıntı `unity/SOZLESME.md` §11, deneme `unity/Deneme/online.txt` (sahte arkadaşlar), tarayıcıda `?mqtt=ws://127.0.0.1:<port>`. Para, saat, trafik ve görevler herkesin kendinde kalır.
  Dövüş (kullanıcı istedi: "istediğin herkese sataşabil"): önündeki kişiye yumruk (J / sol fare / telefonda Yumruk düğmesi) gerçek kavga başlatır; yaya, esnaf, çete, odadaki arkadaş karşılık verir (`Kavga.cs`, SOZLESME §12, deneme `satas.txt`).
  Araçlar (kullanıcı istedi: "motor çeşitleri, araba bir tek Tofaş"): 6 motor + sürülebilir tek araba Tofaş; galeri sanayide (Necmi), deneme turu, telefonda Garaj. Modeller `AracCesit.cs`, mantık `Garaj.cs`, araba fiziği `MotorAraba.cs`, SOZLESME §13, deneme `arac.txt`.
  Başka araba eklenmez; Tofaş'ta logo olmaz. Tofaş kolay sürülmeli (kullanıcı istedi): sürüş ayarı değişince `Deneme/tofas.txt` (deneme sürücüsü `surucu`) çalıştırılır.
  ATM (kullanıcı istedi): çarşıda ve sanayide; `beleşpara23` kodu 1.000 TL verir, odadaki arkadaşın hesabına para gönderme sınırsızdır (`Atm.cs`, SOZLESME §14, deneme `atm.txt`).
  Silahlar (kullanıcı istedi: "oyuncak değil, normal silah"): Silahçı Şakir'de tabanca, pompalı, taramalı, dürbünlü tüfek, roketatar; poligon ve liman baskını (`Silah.cs`, `Poligon.cs`, `Baskin.cs`, SOZLESME §16). Kan ve gerçek marka adı yine yok.
  Harita doğuya büyütüldü (kullanıcı istedi; `DunyaDogu.cs`, `Rampa.cs`, §15). Halı sahada 5'e 5 maç (kullanıcı istedi; `Mac.cs`, §17). Lunapark, halay, düğün konvoyu (`Lunapark.cs`, `Halay.cs`, §18).
  Sokak köpeği, tavuk toplama, iskelede balık, bilek güreşi, terziden kıyafet, araç radyosu, odada ebelemece (kullanıcı istedi: "birşeyler daha"; `Kopek.cs`, `Tavuk.cs`, `Balik.cs`, `Bilek.cs`, `Terzi.cs`, `Radyo.cs`, `OdaEbe.cs`, §19–23).
  Yirmi yenilik (kullanıcı istedi: "20 şey daha ekle"): misket, uçurtma, top ve taş sektirme, zile basıp kaçma, simit tablası, boyacı, oto yıkama, hurda, teneke, güç kulesi, karpuz, dondurmacı, kahve falı,
  duvar yazısı, hareketler (N), fotoğraf modu (`foto.js` penceresi), hava (yağmur/kar/sis), gazoz kapakları, rozetler + günün işleri. Hepsi telefonda "Eğlence" uygulamasında; ortak taban `Oyuncak.cs`, tezgâhlar `Panayir.cs`,
  SOZLESME §24–25, denemeler `sokak.txt`, `seyyar.txt`, `panayir.txt`, `mahalle20.txt`.
  Martı Adası (kullanıcı istedi: "haritayı genişlet ve 20 şey daha ekle"): köprü ve vapurla gidilen ada (`DunyaAda.cs`, SOZLESME §26) + yirmi yeni oyun: vapur, martıya simit, sürat teknesi, fener, havai fişek, hazine, zeytin, eşek, balon,
  yamaç paraşütü, bostan, trambolin, basket, bowling, masa tenisi, mini golf, ip atlama, saklambaç, anten, gazete (`AdaDeniz.cs`, `AdaKir.cs`, `AdaSpor.cs`, `MahalleYeni.cs`, §27, denemeler `ada.txt`, `ada20.txt`, `ada20b.txt`).
  Karda ve yağmurda yol kaygandır, karda ayak ve teker izi kalır (kullanıcı istedi; `Hava.cs`, `KarIzi.cs`, §28, deneme `kaygan.txt`).
  Hırt Simulator'a benzemeyecek (kullanıcı istedi: "hırt olduğu belli olmasın", benzeyen ayrıntılar değişti): borç 6.400 TL, dört taksit × 1.600, üç günde bir; Emektar bebek mavisi; ödenmezse motor çekilmez,
  Kilitçi Muharrem kaldırımda pembe kumbara kilidi takar (`Borc.cs` KilitYeri/CekSahne); zabıta derecesi yıldız değil düdük; bakkal Hilmi, çaycı Emin (kod id'leri `nuri`, `cemal`). Eski kayıt `G.Uyarla` ile uyar. Bunları geri getirme.
  Videolar (kullanıcı istedi: "ai olduğu belli olmayan" tanıtım + oyunun içinde geçen hikâyeler + kanal profil resmi): çekim oyunun içinde, gerçek modeller ve oyunun kendi sesiyle. Film motoru `video/mahalle/Film.cs`
  (oyunculu sahne, kamera, konuşma; `hazirla.sh` oyunun kodunu değiştirmeden çekim kopyasına ekler), bölümler `Bolum1–3.cs`, tanıtım `Tanitim.cs`; plan `kurgu.py` + `planlar.py` (→ `video/src/mahalle/veri/*.json`), ses `ses.py`,
  kurgu `video/src/mahalle/` (Remotion, `Mahalle-hikaye-1..3`, `Mahalle-tanitim`, `-dik` ekli olanlar 9:16). Yapay ses, hazır şablon yok; konuşmalar altyazılı mırıltı. Çıktılar `mahalle-efsanesi/hikaye-1..3.mp4`, dikey hâlleri `hikaye-1..3-dik.mp4` (kullanıcı istedi; dikeye özel açılar `Film.dik` ile), `tanitim.mp4`, `tanitim-dik.mp4` (kısa, 9:16), `kanal/` (pp.png, kapak.jpg, aciklamalar.txt).
  Yayın: https://mustafaaliyalcin1-hue.github.io/Mustafa/mahalle-efsanesi/
- NOVA LEJYON: Çoklu Evren (mali istedi, 2026-12-27; kahraman toplama aksiyon RPG, her şey ÖZGÜN, Marvel adı/karakteri yok): `nova-lejyon/`.
  Yayın `nova-lejyon/index.html` (tek dosya, ELLE DÜZENLENMEZ) + `nova-lejyon.zip`; kaynak `nova-lejyon/kaynak/` (src/ ES modülleri, sözleşme `CONTRACT.md`),
  derleme `node tools/build.mjs` → dist/. Kahraman listesi `src/data/roster.js` (33 kahraman), veriler `heroes_a/b/c.js`, savaş `src/combat/`, arayüz `src/ui/`, modlar `src/modes/`.
  Testler `node --test test/*.test.mjs`, gölgelendirici kontrolü `node tools/glsl-check.mjs` (glslangValidator). Tarayıcıda `?debug&nogl&autotest&bot`.
  Yayın: https://mustafaaliyalcin1-hue.github.io/Mustafa/nova-lejyon/
- Yılbaşı animasyonu (kullanıcı istedi: 2026'dan 2027'ye geçiş, 1 dk): "6" fenerini "7"ye devreder. Tamamı kodla çizilir: `video/src/yilbasi/Yilbasi.tsx` (Remotion `Yilbasi`), müzik/efekt `video/scripts/yilbasi_ses.py`
  → `video/public/yilbasi/muzik.mp3`, çıktı `yilbasi/2027ye-gecis.mp4`. Fredoka'da ş/ğ/İ yok, Baloo 2'de ş bozuk; Türkçe yazıda Nunito kullan.
  3B yumuşak sürüm (kullanıcı istedi: "3D olsun, soft olsun, konuşma olmasın"; altyazı da yok): `video/src/yilbasi3d/` (three.js r170; `sahne.js` `KARE(t)`, `karakter.js`, harf hatları `harfler.js`), müzik `python3 video/scripts/yilbasi_ses.py yumusak`,
  çekim `node video/scripts/yilbasi3d_cekim.cjs <klasör> kare 3 12.5` (deneme) / `film 3 10` (bütün kareler, ~35 dk, kaldığı yerden sürer), çıktı `yilbasi/2027ye-gecis-3d.mp4`. Eski 2B video silinmez.
