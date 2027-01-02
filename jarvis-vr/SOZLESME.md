# Jarvis VR sözleşmesi (bütün ajanlar okur)

Meta Quest 3 Browser'da açılan, kurulumsuz WebXR sayfası. Derleme yok: düz ES modülleri, `three` vendor'dan.
Kullanıcı Mali; arayüz ve ses TÜRKÇE (doğru Türkçe harflerle: ğ ü ş ı ö ç İ). Jarvis ona "Mali" ya da "efendim" der.

## İstek
Uygulamaya girince görüş yavaş yavaş gelir (bir savaş robotunun kokpitine binip sistemler açılıyormuş gibi). Sonra kendi odasının
üstüne, kask vizörünün içindeymiş gibi bir HUD oturur. Sesle konuşulan asistan, kendi Claude hesabıyla (bilgisayarındaki Claude Code) çalışır.
Müzik, YouTube, WhatsApp vb. yapar. El takibi ÇOK iyi olacak: elle havalı hareketle ekran açılıp kapanır, hareketlerin havalı efektleri olur.

## Değişmez kurallar
- Tasarım ÖZGÜN: film/oyun logosu, isim, ses, arayüz kopyası yok (Iron Man, Marvel, Stark, Titanfall sözcükleri kodda/ekranda geçmez; ark reaktörü çizme).
  Görsel dil: buz mavisi ışık çizgileri + amber vurgu, ince teknik geometri, Saira Condensed başlık. "Yapay zekâ şablonu" gibi durmasın: rastgele
  süs yazıları, sahte sayılar, anlamsız grafikler yok. Ekrandaki her bilgi GERÇEK olsun (saat, köprü durumu, ses seviyesi, baş yönü…).
- Anahtar, jeton, şifre koda/depoya/günlüğe yazılmaz. Sayfa herkese açık: eşleşmemiş biri hiçbir şey yapamamalı.
- Birine mesaj göndermeden önce MUTLAKA sesli + ekranda onay. Aynı anda tek onay açık olur; sesle yalnız açık "gönder" geçer ("evet", "tamam" yetmez); VR'dan çıkınca onay düşer. Testte gerçek kişiye/servise hiçbir şey gönderme.
- Performans (Quest 3, 72–90 Hz, iki göz): toplam ≤ 80 çizim çağrısı, kare başına nesne üretme yok (vektörleri modül başında ayır), tuval dokusu
  yalnızca içerik değişince, saniyede en çok ~10 tuval çizimi, post-process yok, gerçek zamanlı gölge yok. `J.durum.kalite===0` ise süsü azalt.
- Konfor: HUD 1.0–1.6 m uzakta, önemli bilgi yatayda ±28°, dikeyde +16°/−20° içinde, ortası (±9°) BOŞ kalır. En küçük yazı x-yüksekliği ≥0.55°
  (1 m'de ~10 mm), ana metin ≥0.9°. Hızlı yanıp sönme yok (saniyede 3'ten fazla parlama yasak). Baş döndüren dünya hareketi yok.
- Oda görünür kalır: arkayı karartan büyük yüzey yok. `J.mat.isik` arka planı karartmaz; yazının altına ince koyu cam (`J.tema.zemin`) koy, aydınlık odada okunmalı.
- HUD malzemelerinde depthTest:false ve renderOrder ver (kafa: 100+, paneller: 50–90, el efektleri: 200+).
- Yalnızca KENDİ dosyalarına yaz. Ortak dosya (cekirdek.js, ana.js, index.html, SOZLESME.md, arac/dene.mjs) değişikliği gerekiyorsa raporunda yaz, sen değiştirme.
- Git komutu çalıştırma (commit/push yok); bunu birleştirici yapar. Paket kurma. `mcp__hearthbot__` araçlarını çağırma. Kısa Türkçe yorum yeter.
- Windows/Mac bilgisayara, WhatsApp'a, Render'a erişimin yok; denemediğin şeyi denenmiş gibi yazma.

## Modül biçimi
`export default function kur(J) { ...; return { tick(dt, t, kare) {}, ...api } }` (async olabilir). `J.<ad>` ile api'ye ulaşılır ama önce olayları kullan.
Çekirdeği oku: `js/cekirdek.js` (J: THREE, bus, ayar, durum, tema, yaziTipi, sahne, kok.{kafa,gevsek,dunya}, bas.{konum,yon,ileri,sag}, mat, tuval, etkilesim, basla, bitir, durumAyarla, sunucuAdresi, PARAM).

Dosyalar: ses.js (çıkış sesi, efekt, konuşma) · kulak.js (mikrofon, uyandırma, yazıya çevirme) · el.js (girdi + hareket tanıma) · el-efekt.js ·
acilis.js · hud.js · panel.js (+panel/*.js) · medya.js · beyin.js (sunucu bağlantısı, eşleşme, eylem) · kabuk.js + css/stil.css (2B giriş sayfası).

## Olaylar (J.bus.emit / on)
| olay | veri | kim yayar → kim dinler |
|---|---|---|
| xr:basladi {oturum, ar} · xr:bitti · xr:gorunurluk {durum} | | çekirdek → herkes |
| acilis:basla {kisa?} · acilis:ilerleme {k:0..1, asama} · acilis:bitti | | acilis → hud, ses |
| hud:ac {kaynak, nokta?:Vector3, el?} · hud:kapa {…} | istek | el, beyin → hud |
| hud:acildi · hud:kapandi | | hud |
| el:hareket {ad, el:'sol'/'sag'/'iki', nokta:Vector3, yon:Vector3, guc:0..1, veri?} | ad: 'ac','kapa','savur','dinle','imha','buyut' | el → el-efekt, hud, panel, kulak |
| el:hazirlik {ad, el, k:0..1, nokta} | hareket tamamlanırken ilerleme (0'a düşerse iptal) | el → el-efekt |
| el:cimdik {el, basladi:true/false, nokta} | | el → el-efekt, ses |
| el:durum {girdi:'el'/'kol'/'fare'/'yok', sol, sag} | | el |
| dinle:basla {kaynak} · dinle:bitir · dinle:iptal | istek | el, hud, beyin → kulak |
| kulak:basladi · kulak:bitti · kulak:seviye (durum.seviye) · kulak:metin {metin, kaynak} · kulak:hata {neden} · kulak:uyandi | | kulak → beyin, hud, ses |
| sor {metin} | kullanıcı sözü | kulak/kabuk/panel → beyin |
| altyazi {kim:'mali'/'jarvis', metin, bitti} | | beyin → hud |
| konus {metin, sira?:true} · konus:klip {ad} · konus:sus | istek | beyin/acilis → ses |
| konus:basladi · konus:bitti | | ses → beyin, hud, kulak |
| efekt {ad, nokta?, guc?} | 'ac','kapa','savur','sec','ustunde','onay','ret','bildirim','hata','dinle','tut','birak','acilis-*' | herkes → ses |
| jarvis:durum {durum} | J.durumAyarla ile | beyin, kulak, ses |
| panel:ac {id, tur, baslik, veri, yer?} · panel:guncelle {id, veri} · panel:kapa {id} · panel:hepsini-kapa | | beyin, medya → panel |
| panel:kapandi {id} | | panel |
| onay:sor {id, tur, baslik, kime?, metin, evet?, hayir?} → onay:cevap {id, evet:bool, kaynak} | | beyin → panel+ses; panel/kulak → beyin |
| bildirim {metin, tur:'bilgi'/'iyi'/'uyari'/'hata', sure?} | | herkes → hud |
| eylem {ad, veri} | gözlükte yapılacak iş (aşağıda) | beyin → medya, hud, panel |
| medya:durum {tur:'radyo'/'youtube'/'ekran'/null, caliyor, baslik, ses} | | medya → hud, panel |
| baglanti {sunucu, kopru, kopruSurum, eslesti, yetenek:{}} | | beyin → hud, kabuk |
| ayar:degisti {ad, deger} · kalite {kalite} | | |

## Hareketler (el.js)
- **ac**: kapalı/gevşek el, avuç İLERİ ya da YUKARI bakacak biçimde parmaklar hızla açılıp yayılır → HUD açılır, ışık avuçtan yayılır.
- **kapa**: açık el önde, parmaklar yavaş-kararlı yumruğa kapanır → HUD avuca çekilip söner.
- **savur**: açık el ya da işaret parmağı yana hızlı süpürür; üstünden geçtiği panel o yöne uçup kapanır.
- **dinle**: işaret parmağı ucu kulağın/şakağın yanına götürülüp 0.35 sn tutulur → Jarvis dinler (el inince dinleme sürer, sessizlikte biter).
- **imha** (iki avuç birbirine yaklaşıp kapanır): bütün paneller toplanır. **buyut**: paneli iki elle çimdikleyip açmak/kapatmak.
- Çimdik = seç/tut (ışın + yakın dokunma). ÖNEMLİ: avuç YÜZE dönükken çimdik Meta'nın sistem hareketi; o duruşta hiçbir şey tetikleme.
- Yanlış tetiklemeye karşı: takip kaybı, hız/süre eşiği, histerezis, 0.6 sn soğuma, el görüş konisinde olmalı (dinle hariç), elle bir şey tutarken hareket tanınmaz.

## Sunucu (jarvis/server, Render) — VR uçları
Yetki: `authorization: Bearer <cihaz jetonu>`. Jeton eşleşmeyle alınır, localStorage `jarvisvr:jeton`. Yetkisiz her istek 401.
- `POST /vr/esles/baslat {ad}` → `{kod:"482913", gizli, sure:300}` (yetkisiz, IP başına hız sınırı) · `GET /vr/esles/durum` başlık `x-esles: <gizli>` → `{durum:'bekliyor'|'onaylandi'|'reddedildi'|'bitti', jeton?}`
- Onay yolları: (a) `/esles` sayfası: telefonda açılır, uygulama anahtarı (JARVIS_APP_SECRET) orada girilir/saklanır, kod yazılır; (b) bilgisayar köprüsü v2: Windows'ta soru penceresi; (c) eski Jarvis uygulamasının ayarlarındaki düğme. `POST /api/vr/esles/onayla {kod, izin:true|false}` (yalnız uygulama anahtarıyla; cihaz jetonu kabul edilmez).
- `GET /api/vr/durum` → `{sunucu:true, kopru:{bagli, surum, yetenek:{akis, chrome, ekran, ses, yazi}}, yazi:'groq'|'gemini'|'kopru'|null, ses:'elevenlabs'|'gemini'|'kopru'|null}`
- `POST /api/vr/sor {metin, baglam?}` → SSE `data: {…}` satırları: `{tip:'yol', yol}` · `{tip:'parca', metin}` (konuşulacak metin, cümle cümle/akış) · `{tip:'sahne', sahne, veri}` (eski Jarvis sahneleri: weather, match, finance, news, research, recipe, media, factcheck…) · `{tip:'eylem', ad, veri}` (gözlükte yapılacak) · `{tip:'onay', id, tur:'whatsapp'|'bilgisayar', baslik, kime, metin}` · `{tip:'hata', metin}` · `{tip:'son'}`
- `POST /api/vr/onay {id, evet, metin?}` → `{tamam, sonuc?, metin}` (metin: Jarvis'in söyleyeceği). Onay kimliği tek kullanımlık, 2 dk, cihaza bağlı; içerik sunucuda saklanır, istemci değiştiremez.
- `POST /api/vr/yazi` gövde: ses (audio/webm;codecs=opus ya da audio/wav, ≤1.5 MB) → `{metin, motor}` · `POST /api/vr/konus {metin}` → ses (audio/mpeg ya da audio/wav) ya da 204
- `POST /api/vr/bilgisayar {ad, veri}` → düğmelerden doğrudan PC komutu (yalnız güvenli liste: oynat/duraklat, ses, ekran) · `WS /vr/sinyal` (ilk mesaj `{tip:'yetki', jeton}`) → WebRTC sinyali, köprüye aktarılır: `{tip:'ekran', olay:'iste'|'teklif'|'cevap'|'aday'|'bitir', veri}`

Gözlük eylemleri (`eylem` ad → veri): `hud_ac`, `hud_kapa`, `panelleri_kapat`, `panel_ac {tur}` (saat, hava, notlar, ekran, medya, yardim), `radyo_ac {sorgu}`, `radyo_dur`, `muzik_ses {seviye:0..1}`, `youtube_ac {videoId, baslik}`, `ekran_ac`, `ekran_kapat`, `zamanlayici {saniye, ad}`, `not_ekle {metin}`, `cikis`.
Bilgisayar eylemleri (köprü): `youtube {sorgu|videoId}`, `muzik {sorgu}`, `medya {komut:'oynat'|'duraklat'|'sonraki'|'onceki'}`, `ses {seviye|degisim}`, `site_ac {adres https}`, `uygulama_ac {ad: izinli liste}`, `ekran {…sinyal}`; onaylı: `whatsapp {kime, metin}`, `gorev {istek}`.

Claude'un cevap biçimi (köprüye giden istem): önce konuşulacak düz Türkçe metin; sonra gerekiyorsa her biri ayrı satırda `@@{"eylem":"…","veri":{…}}` ya da `@@{"sahne":"…","veri":{…}}`. Sunucu `@@` satırlarını konuşmadan ayırır, şemayla doğrular, izinli olmayanı atar.

## Köprü (jarvis/kopru, Mali'nin Windows bilgisayarı)
Eski v1.1.0 şu an çalışıyor: `{tip:'istem', id, istem}` → `{tip:'cevap'|'hata', id,…}`; yalnız WebSearch/WebFetch. Yeni sunucu v1 ile de ÇALIŞMALI (akışsız; PC eylemleri "köprüyü güncelle" der).
v2: `merhaba {makine, surum:'2.x', yetenek:{…}}`; `{tip:'istem', id, istem, akis:true}` → `{tip:'parca', id, metin}`… `{tip:'cevap', id, cevap}`; `{tip:'eylem', id, ad, veri}` → `{tip:'eylem-sonuc', id, tamam, veri?, hata?}`; `{tip:'esles', kod, ad}` → pencere → `{tip:'esles-cevap', kod, izin}`; `{tip:'ekran', olay, veri, istemci}` iki yönlü.

## Deneme
`cd /home/claude/mustafa/jarvis-vr && node arac/dene.mjs /tmp/<sen>/senaryo.mjs [--param oto]` — başsız Chromium + Quest 3 taklidi (IWER). Senaryo: `export default async ({sayfa, xr, cek, oda, olay, olaylar, hatalar, bekle}) => {…}`;
`xr.basla()`, `xr.bas(x,y,z,yaw,pitch)`, `xr.el('sag',{konum,yon,poz:'default'|'pinch',cimdik:0..1})`, `oda('aydinlik')` odayı taklit eden arka plan, `cek('/tmp/<sen>/a.png')` sonra Read ile BAK. Yazılımsal GPU yavaştır, kare hızı ölçüsü değildir.
Sayfa `?test` ile açılır. Taklit görüş açısı gerçek gözlükten farklı olabilir; açı hesabını sen yap. Başkasının modülü henüz yoksa hata satırı normaldir.

## Modeller (js/model.js, modeller/)
- `J.model.komut(metin)`: söz ekrandaki modellere aitse işi yapar ve `{soz?}` döner, değilse null (eski anlam geçerli). beyin.js yerel komutlardan önce sorar.
- Olaylar: `model:acildi {ad, ucgen}`, `model:kapandi {ad}`. En çok 2 model; onay paneli açıkken modeller çekilir ve tutulamaz.

## Sonradan eklenen olaylar
- `esles:gerekli`: eşleşmeden soru soruldu; js/esles.js kodu odada gösterir.
- `zamanlar` {liste:[{bitis,ad}]}: sayaçların tek kaynağı panel.js; HUD yalnız gösterir.

## Özellikler (js/ozellik.js, js/ozellik/<ad>/)
Her yeni özellik kendi klasöründedir; adı yalnız a-z, en çok 20 harf. Sayfa açılışını yavaşlatmaz: yalnız `komut.js` baştan yüklenir.
- `komut.js` (küçük, SAF; three/tarayıcı/diğer modül içe aktarmaz, yalnız `../metin.js`):
  `export const bilgi = { ad, baslik:'Kronometre', sahne:false|true, simge:'saat', aciklama:'tek cümle', ornekler:['Kronometreyi başlat', …2–5 gerçek komut] }`
  `export function coz(s, d)` → `null` ya da `{is:'…', …}`. `s`: `yalin()` çıkışı (küçük harf, Türkçe harfsiz, "Jarvis", "lütfen", "…ır mısın" atılmış). `d = { aktif, ham, acik(ad) }`.
  Söz ailesi GENİŞ olsun (Mali konuşma diliyle, ekli-eksik söyler; konuşma tanıma harf düşürebilir), ama başka anlamı çalma: "ayır", "kapat", "dur", "başlat" gibi genel sözler yalnız `d.aktif`/`d.acik` iken; bilgi soruları ("Türkiye'nin başkenti neresi") Claude'a gitmeli → null.
- `ana.js`: `export default kur(J, O)` → `{ yap(is) → {soz?}|Promise, acik() → bool, kapat?(), tick?(dt,t,kare) }`. İlk kullanımda yüklenir (ilk yapış hızlı olsun, büyük veriyi ayrı dosyadan iste).
  Söz kuralı: yapıldı demeden önce gerçekten görünür/olmuş olmalı; cevap kısa, doğal Türkçe, "Mali" ile seyrek hitap. Gereksizse hiç konuşma (`{soz:''}`).
- `sahne:true` = odayı/elleri kullanan özellik (çizim, oyun, piyano…). Aynı anda TEK sahne açık; yenisi eskisini kapatır, `aktif` iken HUD/panel el hareketleri (aç, kapa, savur, imha) susar, 'dinle' hareketi ve ses çalışır. "kapat/bitir/çık" sözünü çekirdek kendisi karşılar. Özellik kendini kapatırsa `O.bitti(ad)` çağırır. `xr:bitti` olunca çekirdek kapatır.
- `O` araçları: `de(metin)` konuş+altyazı · `bildir` · `efekt(ad, nokta)` · `uc(el)` işaret ucu · `kavra(el)` çimdik noktası · `cimdikte(el)` · `avuc(el)` {nokta, normal, ileri, kivrim[5], aciklik} · `el(el)` görünür mü · `duraklat()` onay paneli açık → hiçbir şey yapma · `onde(h, uz, asagi)` önümüzde bir nokta · `gorunur()` · `bitti(ad)` · `V()`, `yari(dt, s)`, `kis`. Vektörler ORTAKTIR, saklayacaksan kopyala. Ayrıca `J.ayar.get/set` (localStorage), `J.panel.ac/guncelle/turEkle`, `J.etkilesim.kaydet` (ışın+dokunma+tutma; örnek js/model.js), `J.mat`, `J.tuval`.
- Çimdik/uc fareyle de çalışır (önizleme ve bilgisayar sürümü): gözlüğe özgü çağrı (XRSession, hit-test, plane) ana.js'te tek yerde, yoksa çalışmaya devam eden bir yedekle.
- Bütçe: bir sahne ≤ 12 çizim çağrısı, ≤ 60 bin üçgen, `tick` içinde nesne üretme yok, kapanınca her geometri/malzeme/doku/dinleyici bırakılır (ikinci açılışta sızıntı yok). Ses: `J.ses` bağlamını kullan, yeni AudioContext açma.
- Deneme: sayfa `?ozellik=<ad>,<ad2>` ile açılınca yayında olmayan özellik de yüklenir (`arac/dene.mjs --param ozellik=<ad>`; `js/ozellik/liste.js`'e SEN yazma). Söz denemesi: `olay('sor', {metin:'…'})`.

## Kaynaklar
- Ülke sınırları: Natural Earth (kamu malı), world-atlas 2.0.2 üzerinden; veri/ulkeler.json.
- Renk temaları: js/palet.js; açıkken değişim `J.temaSec(ad)`, tuval çizen modüller `tema:degisti` olayını dinler.
- `J.perde`: el isteyen bir sahne açık, paneller/modeller soluk. `J.odak`: odak modu, saat dışında her şey gizli.

## Zırh ve yeni giriş (2 Ocak 2027)
Amaç: Mali gözlüğü takınca zırhın üstüne kapandığını, kaskın indiğini, sistemlerin tek tek açıldığını hissetsin; sonra içeride canlı, derin, başına tepki veren bir kask ekranı ve ellerinde zırh eldiveni olsun. Tasarım BİZİM: koyu grafit + buz mavisi damar + az amber, köşeli/pahlı plakalar. Kırmızı-altın zırh, göğüste/avuçta yuvarlak reaktör, filmdeki kask yüzü, film sesi YOK.
- Ortak kalıp: `js/zirh/plaka.js` (plakaMalzeme, levha, YOL, TON, birlestir, boya). Bütün zırh parçaları bunu kullanır. Değişiklik gerekiyorsa raporuna yaz (ek parametreyle çözebiliyorsan kendi dosyanda çöz).
- `J.zirh` (js/zirh.js): `{ tick, acik(), goster(bool), yayici(el) → {nokta:Vector3, yon:Vector3}|null avuç yayıcısının yeri/yönü, parla(el, guc) yayıcı ve damarlar parlar, bilek(el) → {nokta, normal, ileri, sag}|null }`. Ayar `zirh` (varsayılan true) eldiveni aç/kapat.
- Olaylar: `zirh:kur {sure}` eldiven parçaları uçup elin üstüne kilitlenir · `zirh:tak {}` animasyonsuz · `zirh:cikar {}`. El o an görünmüyorsa görününce kurulur.
- Giriş aşamaları (`acilis:ilerleme` asama): eldiven → govde → kask → kapanis → guc → uyanis → sistem → plaka → tarama → odak → cekilme. Tam giriş 15–18 sn; ilk seferden sonra çimdikle geçilir; ayar `kisaAcilis` ile ~2 sn.
- Yeni efekt sesleri (`efekt {ad, nokta, guc}`): `zirh-ucus` (parça uçuşu, 0.5 sn), `zirh-kilit` (kenet + küçük servo), `zirh-servo` (parmak/eklem motoru, çok kısık), `govde-kapan` (göğüs plakaları, tok), `kask-in` (kask iner, 1.2 sn), `kask-kilit` (yüz kapanır: ağır kenet + basınç), `sistem-ac` (tek sistemin açılışı, kısa; guc ile perde), `tam-guc` (hepsi açıldı: derin yükseliş + akor, 2 sn), `hedef-ara`, `hedef-kilit`, `ucus-ac`, `ucus-kapa`, `enerji-dol` (1 sn yükselen), `enerji-at`.
- Konfor: dünya/kafa kendiliğinden hareket etmez; karartma ve açılış yumuşak; saniyede 3'ten fazla parlama yok; baş kilitli parçalar 0.5 m'den yakın DEĞİL (göz yorulur), yalnız çevrede.
- Ek: `zirh:kuruldu {el}` · `J.zirh.acik(el?)`, `hazir()`, `sira(n)` (çizim sırası) · `J.hud.ucus(bool)`, `ucusVeri({hiz m/sn, yukseklik m, egim rad}|null)`, `hedef(nesne|Vector3|null, {ad, renk, boy})`, `parca(ad, bool)`, `parcalar()`, `olcum()`; ayar `hud:gizli` [pusula, saat, hava, ucus, hedef, medya, baglanti, kask]; etkileşim kaydında `etiket:'Görünen ad'` → bakınca HUD hedef adı.

## Aileler (100 yeni özellik)
Yakın özellikler tek klasörde "aile"dir: `js/ozellik/<aile>/{komut.js, ana.js, <özellik>.js…}`. Sayfa açılışında yalnız komut.js iner (≤ 14 KB); ana.js küçük kalır, her özelliğin gövdesini ilk kullanımda `import('./<özellik>.js')` ile alır.
- `bilgi = { ad, baslik, sahne:true|false, simge, aciklama, ornekler:[…], alt:[{ ad, baslik, aciklama, ornekler:[2–4 gerçek söz], grup }] }`. `grup`: 'Zırh' | 'Odan' | 'Oyun' | 'Okul' | 'Günlük' | 'Müzik' | 'Kişisel'. "Ne yapabilirsin" yalnız `alt`ları listeler.
- `coz(s, d)` → `{is, oz:'<özellik>', …}`. Ailede sahne olan ve olmayan özellik karışıksa sahne olmayan iş `sahnesiz:true` döndürür (açık sahneyi kapatmaz). Yalnız görüntü olan sahne `elSerbest:true` (HUD el hareketleri açık kalır), panelleri soluklaştırması gereken `perde:true`.
- `acik()` ailede herhangi bir özellik açıkken doğru; `kapat()` açık olanı temizler. Sahne olmayan ama ekranda kalan özellik kendi "kapat" sözünü tanır ve `xr:bitti`/`onizleme:bitti`de kendini temizler.
- Söz: `node arac/soz-test.mjs <aile>` sorunsuz olmalı; ayrıca her özellik için ≥ 12 doğal söyleyiş (ekli, devrik, "… yapalım", "… istiyorum", yanlış duyulmuş) ve ≥ 15 çalmaması gereken söz (öbür özelliklerinki ve genel sorular) kendi denemende olsun: `arac/ozellik/<aile>.mjs` (arac/ozellik/cizim.mjs'deki `yardim`, `sozDene` kullan).
- Kalıcı veri `J.ayar` ile, anahtar `<aile>:…`; büyük veri `veri/` altında ve ilk kullanımda iner (≤ 300 KB). Dış kaynaklı veri/model varsa lisansı `KAYNAK.md`ye (kamu malı, CC0, CC-BY, MIT/BSD dışında alınmaz).
- Aynı anda açık kalan işler (arka plan sesi, duvar notu, dron) toplam ≤ 4 çizim çağrısı.
- Claude'a, sunucuya, bilgisayara istek YOK (her şey gözlükte). Birine ulaşan, satın alan, silen iş yok. Kullanıcı verisini silmeden önce sözlü onay iste.
- Zırhla bağ: `J.zirh.yayici(el)`, `J.zirh.parla(el, guc)`, `J.zirh.bilek(el)`; yoksa (fare/kumanda/eldiven kapalı) `O.avuc`/`O.uc` ile çalış. Sesler: SOZLESME'deki efekt adları; kendi sesin gerekiyorsa `J.ses.baglam()` ve `J.ses.cikis` ile kısa üret.
