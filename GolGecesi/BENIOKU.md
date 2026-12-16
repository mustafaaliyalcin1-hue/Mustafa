# Gol Gecesi

Akşam ışıkları altında 11'e 11 futbol (Unity 6, URP). Takımlar gerçek Süper Lig kulüpleri (yalnızca isim ve forma renkleri; arma yok, Amedspor yok). Oyuncu adları hayalî.
Kulüp armaları ve başka oyunların varlıkları kullanılmaz. Mağazada yayımlamak için kulüplerden lisans gerekir.

## Açmak

1. Unity Hub → **Add project from disk** → bu klasör (`GolGecesi`).
2. Editor sürümü: **6000.3.28f1** (Unity 6.3 LTS). Android için Hub'dan *Android Build Support* modülünü ekle.
3. Menü: **Gol Gecesi → Projeyi Kur** (sahneyi ve taban malzemeleri oluşturur), sonra
   `Assets/GolGecesi/Sahneler/Mac.unity` sahnesini açıp ▶.

Her şey koddan kuruluyor: stadyum, oyuncular, arayüz ve sesler `GameRoot` başlayınca oluşur.

## Kontroller (eFootball "Klasik" düzenine yakın)

| Hücumda | Klavye | Kumanda | Dokunmatik |
|---|---|---|---|
| Hareket | WASD / oklar | sol çubuk | sol yarıda büyük joystick |
| Yerden pas | J / E | Çarpı / A | PAS |
| Ara pası | K / R | Üçgen / Y | ARA PAS |
| Havadan pas / orta | I / F | Kare / X | ORTA |
| Şut (basılı tut: güç) | L / Boşluk | Daire / B | ŞUT (en büyük düğme) |
| Depar | Shift | R1 / RT | DEPAR |

| Savunmada | Klavye | Kumanda | Dokunmatik |
|---|---|---|---|
| Baskı (basılı tut: oyuncu topa kendi koşar, yakınsa müdahale eder) | J | Çarpı | BASKI |
| İkili baskı (en yakın takım arkadaşı da basar) | K | Üçgen | İKİLİ BASKI |
| Kayarak müdahale | L | Daire | KAYARAK |
| Oyuncu değiştir | Q / I | L1 / Kare | DEĞİŞTİR |
| Kamera (geniş/yakın) | C | Select | duraklatma menüsü |

Pas/şut hedefini zeminde **mavi ok** gösterir (pas: alacak oyuncu, ara pası: koşu yolu, şut: kalede nişan noktası).

**Duran toplar (IFAB, otomatik):** santrada herkes kendi yarısında ve rakip orta yuvarlak dışında; kornerde rakip toptan 9,15 m; taçta 2 m; kale vuruşunda rakip ceza sahası dışında. Top oyuna girene kadar insanın oyuncusu da bu alana giremez (`Match.EnforceRestartRules`).

**Uzatma dakikaları:** devre sonunda +1–3, maç sonunda +2–5 dk gösterilir (saatin yanında `+N`). Süre dolduğunda bir takım rakip yarıda atak yapıyorsa hakem bekler; top dışarı çıkınca, gol olunca, top rakibe geçince ya da atak geri dönünce (en çok 15 sn) düdük çalar (`Match.StoppageOver`).

Dokunmatik düğmeler 1920x1080 referansta 180–250 px (telefonda parmakla rahat basılır), etiketler hücum/savunmaya göre değişir.

## Grafik

- Oyuncular: kodla üretilen pürüzsüz gövde parçaları (loft mesh), dirsek ve diz eklemleri, yüz/saç/kulak, krampon + taban.
  MODEL SLOT: gerçek insan modeli + Mixamo animasyonu gelince `FootballerBody` aynı arayüzle değiştirilecek.
- Formalar: takım deseni (`KitPattern`: düz, çubuklu, yarım, yatay çizgi) + kumaş dokusu; sırt numarası dokuya çizilir (spor yazı tipi, kenar çizgili).
- Çim: 1024 px döşenebilir yaprak dokusu + normal haritası (`TexGen.GrassHQ`, taban malzeme `Resources/GG/LitNormal`), biçilmiş şeritler.
- SSAO (PC her zaman, mobilde Yüksek), MSAA (Orta 2x, Yüksek 4x), mobilde 2048 gölge haritası + 2 kademe, LED panolarda parlama.
- `-vitrin`: oyuncunun çevresinde dönen yakın tanıtım kamerası; `-yakin`: yakın kamerayı seçer (kalıcı ayar).

## Klasörler

- `Assets/GolGecesi/Scripts/Core` – maç kuralları (`Match`), takım + yapay zekâ (`Team`), oyuncu (`Footballer`), top (`Ball`),
  insan kontrolü (`HumanControl`), girdi (`InputHub`), takım/ayar verisi (`GameData`)
- `Scripts/Visual` – stadyum (`StadiumBuilder`), geçici oyuncu modeli + animasyon (`FootballerBody`), kamera ve post-processing (`CameraRig`), kodla doku (`TexGen`)
- `Scripts/UI` – menü/HUD (`GameUI`), dokunmatik kontroller (`TouchControls`), uGUI yardımcıları (`UIKit`)
- `Scripts/Audio` – kodla sentezlenen telifsiz sesler (`GameAudio`)
- `Scripts/Net` – online 2'ye 2 (`NetGame`); her insan oyuncunun kumanda durumu `Core/PadState`
- `Editor/ProjeKurulum.cs` – sahne kurulumu ve yapılar (Linux/Android)

`MODEL SLOT` yorumları, ileride gerçek modellerin (Mixamo animasyonlu insan modeli, stadyum) gireceği yerleri gösterir.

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
- `-girdisinama`: insan kontrollerini sahte girdiyle dener
- `-cekim <klasör> -sure 30`: kare kare görüntü kaydeder (tanıtım videosu için); `-menu` ile ana menü
- `-yerelhost -otobasla 2` / `-yerelkatil`: Unity hizmetleri olmadan aynı makinede online testi (127.0.0.1:7788); `-gercekzaman` çekimde zamanı sabitlemez
- `-odakur` / `-odakatil KOD`: gerçek oda (tarayıcıda `?odakur&otobasla=2&girdisinama`)

## Yol haritası

1. ✅ Oynanabilir ilk sürüm: iki takım, tek stadyum, 11'e 11, temel yapay zekâ, kaleci, taç/korner/kale vuruşu, devre arası, skor tabelası, menü, dokunmatik + klavye + kumanda, bloom/motion blur/renk düzeltme, düşük/orta/yüksek grafik
2. Faul, sarı/kırmızı kart, ofsayt düdüğü, penaltı, hakem
3. Gol tekrarı (replay) + sevinç animasyonları, spiker ve tribün sesleri
4. İnsan modelleri + Mixamo animasyonları (koşu, şut, kafa, rövaşata, kayarak müdahale) — ara adım ✅: pürüzsüz kod modelleri, forma deseni ve numara dokusu, eFootball tarzı kontroller
5. ✅ Online 2'ye 2 (oda kodu, takım arkadaşı, telefon + tarayıcı birlikte)
6. Çim üzerinde krampon izleri, gelişmiş hareketler (çalım, topu kaldırma, rövaşata)
