# Gol Gecesi

Akşam ışıkları altında 11'e 11 futbol (Unity 6, URP). Takımlar gerçek Süper Lig kulüpleri (yalnızca isim ve forma renkleri; arma yok, Amedspor yok). Oyuncu adları hayalî.
Kulüp armaları ve başka oyunların varlıkları kullanılmaz. Mağazada yayımlamak için kulüplerden lisans gerekir.

## Açmak

1. Unity Hub → **Add project from disk** → bu klasör (`GolGecesi`).
2. Editor sürümü: **6000.3.28f1** (Unity 6.3 LTS). Android için Hub'dan *Android Build Support* modülünü ekle.
3. Menü: **Gol Gecesi → Projeyi Kur** (sahneyi ve taban malzemeleri oluşturur), sonra
   `Assets/GolGecesi/Sahneler/Mac.unity` sahnesini açıp ▶.

Her şey koddan kuruluyor: stadyum, oyuncular, arayüz ve sesler `GameRoot` başlayınca oluşur.

## Kontroller (eFootball mobil mekaniğine yakın; logo/marka yok)

Dokunmatikte sağ altta 2x2 kare düzende dört yarı saydam, iki halkalı yeşil yuvarlak tuş (eFootball mobil ölçüleri, ekran yüksekliğine göre): sağ altta en büyük **DEPAR** (çap %24), solunda **PAS**, Depar'ın üstünde **ŞUT**, Pas'ın üstünde **ARA PASI** (çap %19). Pas/Şut/Ara Pası kenarlarında küçük yön okları, basılan tuşun çevresinde mavi halka. Sol yarıda sabit tuş yok: parmağın değdiği yerde yeşil halkalı joystick açılır. Savunmada tuşlar **TOPA KAY · BASKI · DEĞİŞTİR · DEPAR** olur. Mavi pas/şut oku yalnızca PAS, ARA PASI ya da ŞUT basılıyken, yarı saydam görünür.

Top sürerken sol tarafı kaydırmak **incelikli top sürme** (`Skill.FineTouch`); topu almadan DEPAR'ı kaydırmak alınca **tuzak çalım** (yukarı: **sombrero**). Kaleciler 0.7'de zayıflatıldı (kurtarış olasılığı, uzanma mesafesi, topu tutma oranı düşük; `Team.KeeperTick`, `Match` kurtarış).
Tuşu **kaydırarak bırakmak** vuruş biçimini seçer, **basılı tutmak** elle nişandır (`UI/TouchControls.cs` → `Gest` kodları → `Core/HumanControl.cs`).
Oyundaki menüde "Kontroller" ekranı hepsini anlatır.

| Hareket | Dokunmatik |
|---|---|
| Pas | dokun: yerden · yukarı/aşağı kaydır: yüksek / sert yüksek · sola/sağa: dudak uçuklatan (alçak/yüksek) |
| Orta (kanatta PAS) | dokun: normal · yukarı: arka direk · aşağı: yerden · yana: dudak uçuklatan |
| Ara pas | dokun: koşu yoluna · yukarı/aşağı: yüksek · yana: dudak uçuklatan |
| Şut | basılı: güç · yukarı: aşırtma · aşağı: kontrollü · yana: dudak uçuklatan (falso) · havadaki topa: vole |
| Elle nişan | PAS / ARA PAS'ı 0,35 sn'den uzun basılı tut (ok uzar) |
| Duvar pası / pas ver koş | pastan hemen sonra sol tarafı kaydır / basılı tutup kaydır |
| İptal | vuruştan hemen sonra sol tarafa çift dokun |
| Ani duruş / kaleyi karşına al | sol tarafa çift dokun (topsuzken: top gelince kaleye dön) |
| Çalımlar | DEPAR + sol kaydırma açısı: ileri keskin dokunuş · çapraz SL çalım · yana çift vuruş · çapraz geri Marsilya · geri topu çek kapan; DEPAR + basılı tutup kaydır: dış&iç (yana) / topa basarak dönüş (geri); DEPAR + çift dokun: sombrero; DEPAR'a 3 dokun: gökkuşağı; yay: makas, DEPAR + yay: tuzak çalım |
| Savunma | BASKI basılı: bas · yukarı kaydır: pres iste · yana: yakından takip · aşağı: kaleci çıksın · çift dokun: omuz; DEĞİŞTİR dokun: en yakın, kaydır: o yöndeki oyuncu; TOPA KAY |
| Duran top | sol tarafla sarı ok, PAS ile gönder; serbest vuruşta ŞUT; penaltıda vuran ve kaleci sağ tarafı kaydırır |

Klavye: WASD/oklar · J pas · K ara pası · I yüksek pas/orta · L/Boşluk şut · Shift depar · savunmada J baskı, K/Q değiştir, L topa kay · C kamera.
Kumanda (PES düzeni): Çarpı pas · Üçgen ara pası · Kare orta · Daire şut · R1 depar · L1 değiştir.

**1.0 eklemeleri:** *Gol tekrarı* (son ~4 sn kaydedilir, golden sonra kale arkası kameradan ağır çekim; PAS ile geçilir; Ayarlar → Gol tekrarı; `Core/Match.Replay.cs`, oynatma `Footballer.ReplicaApply` ile), *maç sonu özeti* (skor, golcüler ve dakikaları, topa sahip olma/şut/pas/top kapma/kurtarış/faul; `GameUI.FillSummary`), grafik: daha canlı renk düzenlemesi (ShadowsMidtonesHighlights), sert vuruşta top izi (`Ball` TrailRenderer), kıpırdayan ve golde zıplayan tribün (`StadiumBuilder.TickCrowd/Cheer`). Test: `-durantop macsonu` (ilk golden sonra maçı bitirir).

**Online 1'e 1 (0.9):** Online ekranında *1'E 1 ODA KUR* (2 kişilik oda, katılan rakip takıma geçer, "Takımları değiştir" iki oyuncunun takımını değiştirir; takım arkadaşlarını yapay zekâ oynar) ya da *2'YE 2 ODA KUR* (en çok 4 kişi). `NetGame.teamSize` lobi mesajıyla istemciye gider. Yerel test: `-yerelhost -bire1 -otobasla 2` + `-yerelkatil`.

**Beraberlikte (Ayarlar → Beraberlikte):** *Berabere bitir*, *Altın gol* (30 dakikalık uzatma, ilk golü atan kazanır; yine berabereyse seri penaltı) ya da *Penaltılar* (5'er vuruş, sonra tek tek; vurucular sırayla, insan oyuncu vurur ve kalecide atlar). Kod `Match.DrawContinues / StartGoldenGoal / StartShootout`, tabelada `PEN x-y`. Test: `-durantop seripenalti|altingol`, `-beraberlik berabere|altin|penalti`.

**Kaleci topu elindeyken:** müdahale edilemez (BASKI, kayma, omuz işlemez), rakipler 4 m'den fazla yaklaşamaz, kaleci çizginin önünde tutulur ve elindeki top gol/aut sayılmaz (`Match.KeeperHandsRule`, `InHands`). Test: `-durantop kaleci`.

**Faul / serbest vuruş / penaltı:** arkadan kayma, başarısız müdahale ya da omuz faul olabilir; ceza sahasında penaltı (kamera vuranın arkasına geçer), dışında serbest vuruş (rakip 9,15 m). Kart, baraj ve hakem henüz yok.

Pas/şut hedefini zeminde **mavi ok** gösterir (pas: alacak oyuncu, ara pası: koşu yolu, şut: kalede nişan noktası).

**Duran toplar (IFAB, otomatik):** santrada herkes kendi yarısında ve rakip orta yuvarlak dışında; kornerde rakip toptan 9,15 m; taçta 2 m; kale vuruşunda rakip ceza sahası dışında. Top oyuna girene kadar insanın oyuncusu da bu alana giremez (`Match.EnforceRestartRules`).

**Uzatma dakikaları:** devre sonunda +1–3, maç sonunda +2–5 dk gösterilir (saatin yanında `+N`). Süre dolduğunda bir takım rakip yarıda atak yapıyorsa hakem bekler; top dışarı çıkınca, gol olunca, top rakibe geçince ya da atak geri dönünce (en çok 15 sn) düdük çalar (`Match.StoppageOver`).

Dokunmatik düğmeler 1920x1080 referansta 180–250 px (telefonda parmakla rahat basılır), etiketler hücum/savunmaya göre değişir.

## Grafik

- Oyuncular: gerçekçi insan modeli — Quaternius **Universal Base Characters** (Superhero Male) gövdesi + **Universal Animation Library**
  klipleri, ikisi de **CC0** (kamu malı, `Resources/GG/Insan/LISANS.txt`). 65 kemik, ~8.5 bin köşe, 18 klip, 9 saç/sakal.
  - Dönüştürme: `node Araclar/insan_cevir.mjs <çıktı>` (npm `@gltf-transform/core`, `sharp`; glb'ler cdn.tosijs.net'teki Quaternius
    kopyalarından) → `Oyuncu.bytes` (iskelet, deri ağırlıkları, 30 fps klipler, saçlar Unity koordinatında), `Ten`/`TenNormal`/`Goz`/`Sac` dokuları,
    `Konum` (her doku pikselinin gövdedeki yeri). Paket gerekmez; model çalışma anında kurulur (`HumanAsset`, `FootballerBody.Real.cs`).
  - Animasyon: dur/yürü/koş/depar ve geri/sola/sağa koşu hız + yöne göre harmanlanır; düşme, sevinç (dans, "evet") klipleri;
    şut, kafa, kayarak müdahale, plonjon, top tutma klibin üstüne kemik dönüşleriyle eklenir.
  - Forma: `Konum` haritasından bölge (forma, şort, çorap, krampon, kaleci eldiveni) bulunup takım renk/deseniyle boyanır;
    ten rengi (3 ton), saç modeli ve rengi, sakal oyuncuya göre değişir. Sırt numarası gövdenin sırt üçgenlerinden yapılan çıkartma (`LitCutout`).
  - `-ilkel`: eski kodla üretilmiş (loft mesh) gövdeye döner; `-sim` her zaman onu kullanır.
- Formalar (ilkel gövde): takım deseni (`KitPattern`: düz, çubuklu, yarım, yatay çizgi) + kumaş dokusu; sırt numarası dokuya çizilir.
- Çim: 1024 px döşenebilir yaprak dokusu + normal haritası (`TexGen.GrassHQ`, taban malzeme `Resources/GG/LitNormal`), biçilmiş şeritler.
- SSAO (PC her zaman, mobilde Yüksek), MSAA (Orta 2x, Yüksek 4x), mobilde 2048 gölge haritası + 2 kademe, LED panolarda parlama.
- `-vitrin`: oyuncunun çevresinde dönen yakın tanıtım kamerası; `-yakin`: yakın kamerayı seçer (kalıcı ayar).

## Klasörler

- `Assets/GolGecesi/Scripts/Core` – maç kuralları (`Match`), takım + yapay zekâ (`Team`), oyuncu (`Footballer`), top (`Ball`),
  insan kontrolü (`HumanControl`), girdi (`InputHub`), takım/ayar verisi (`GameData`)
- `Scripts/Visual` – stadyum (`StadiumBuilder`), oyuncu modeli + animasyon (`FootballerBody`, `FootballerBody.Real`, `HumanAsset`), kamera ve post-processing (`CameraRig`), kodla doku (`TexGen`)
- `Scripts/UI` – menü/HUD (`GameUI`), dokunmatik kontroller (`TouchControls`), uGUI yardımcıları (`UIKit`)
- `Scripts/Audio` – kodla sentezlenen telifsiz sesler (`GameAudio`)
- `Scripts/Net` – online 2'ye 2 (`NetGame`); her insan oyuncunun kumanda durumu `Core/PadState`
- `Editor/ProjeKurulum.cs` – sahne kurulumu ve yapılar (Linux/Android)

`MODEL SLOT` yorumları, model değişebilecek yerleri gösterir. `Araclar/` – model dönüştürme betiği.

## Online 2'ye 2

- Menü → **ONLINE** → **ODA KUR**: oda kodu çıkar (tarayıcıda `?oda=KOD` bağlantısı da verir). Arkadaşlar kodu yazıp **KATIL**.
  En çok 4 kişi, takım başına en çok 2; boş yerleri yapay zekâ oynar. **Takımımı değiştir** ile taraf seçilir, ev sahibi **MAÇI BAŞLAT**.
- Yetki ev sahibinde: maçı yalnızca odayı kuran simüle eder. Diğerleri 30 Hz girdi (hareket + tuşlar, kısa dokunuşlar ayrıca) yollar,
  ev sahibi 20 Hz kare yollar (22 oyuncu, top, skor, süre, kim hangi oyuncuyu yönetiyor, şut gücü). İstemci 100 ms geriden ara değerle gösterir.
  Yazılar ve sesler ayrı güvenilir mesajla gider. Biri ayrılırsa yeri yapay zekâya geçer; ev sahibi çıkarsa maç biter.
- Bağlantı: Unity Multiplayer Services oturumu (Lobby + Relay, bulut projesi `GolGecesi`, COPPA: hayır). Tarayıcı ile telefon birlikte
  oynayabilsin diye herkes Relay'e **WSS** ile bağlanır (`NetworkOptions.RelayProtocol = WSS`, `UnityTransport.UseWebSockets`).
- Paketler: `com.unity.services.multiplayer` 2.5.1, `com.unity.netcode.gameobjects` 2.11.0 (yalnızca taşıyıcı + adlı mesajlar; NetworkObject yok).

## Komut satırı (test)

- `-otomatik`: iki takımı da yapay zekâ oynatır
- `-sim 300`: görüntüsüz hızlı maç, sonunda istatistik yazar
- `-girdisinama`: insan kontrollerini sahte dokunmatik girdiyle dener (kaydırma, çalım, savunma; günlükte `[HAREKET]`)
- `-durantop penalti|penaltikaleci|serbest|korner|kaleci|seripenalti|altingol|macsonu`: girdi testinde maç başında o duran topu kurar
- `-cekim <klasör> -sure 30`: kare kare görüntü kaydeder (tanıtım videosu için); `-menu` ile ana menü
- `-yerelhost -otobasla 2` / `-yerelkatil`: Unity hizmetleri olmadan aynı makinede online testi (127.0.0.1:7788); `-gercekzaman` çekimde zamanı sabitlemez
- `-odakur` / `-odakatil KOD`: gerçek oda (tarayıcıda `?odakur&otobasla=2&girdisinama`)

## Yol haritası

1. ✅ Oynanabilir ilk sürüm: iki takım, tek stadyum, 11'e 11, temel yapay zekâ, kaleci, taç/korner/kale vuruşu, devre arası, skor tabelası, menü, dokunmatik + klavye + kumanda, bloom/motion blur/renk düzeltme, düşük/orta/yüksek grafik
2. Faul, serbest vuruş, penaltı ✅ · sırada sarı/kırmızı kart, baraj, ofsayt düdüğü, hakem
3. Gol tekrarı (replay) + sevinç animasyonları, spiker ve tribün sesleri
4. ✅ Gerçekçi insan modelleri + animasyonlar (Quaternius CC0; koşu/depar/yan-geri koşu, şut, kafa, kayarak müdahale, sevinç). Sırada: rövaşata, çalım animasyonları
5. ✅ Online 2'ye 2 (oda kodu, takım arkadaşı, telefon + tarayıcı birlikte)
6. ✅ eFootball mobil mekaniği: kaydırmalı pas/şut, çalımlar, duvar pası, savunma hareketleri, duran top sarı oku. Sırada: krampon izleri, rövaşata
