# Gol Gecesi

Akşam ışıkları altında 11'e 11 futbol (Unity 6, URP). Takımlar gerçek Süper Lig kulüpleri (yalnızca isim ve forma renkleri; arma yok, Amedspor yok). Oyuncu adları hayalî.
Kulüp armaları ve başka oyunların varlıkları kullanılmaz. Mağazada yayımlamak için kulüplerden lisans gerekir.

## Açmak

1. Unity Hub → **Add project from disk** → bu klasör (`GolGecesi`).
2. Editor sürümü: **6000.3.28f1** (Unity 6.3 LTS). Android için Hub'dan *Android Build Support* modülünü ekle.
3. Menü: **Gol Gecesi → Projeyi Kur** (sahneyi ve taban malzemeleri oluşturur), sonra
   `Assets/GolGecesi/Sahneler/Mac.unity` sahnesini açıp ▶.

Her şey koddan kuruluyor: stadyum, oyuncular, arayüz ve sesler `GameRoot` başlayınca oluşur.

## Kontroller

| | Klavye | Kumanda | Dokunmatik |
|---|---|---|---|
| Hareket | WASD / oklar | sol çubuk | sol taraf joystick |
| Pas (uzun bas: havadan orta) | J / E | A (✕) | PAS |
| Ara pası | K / R | Y (△) | ARA PAS |
| Şut (basılı tut: güç) | L / Boşluk | B (○) | ŞUT |
| Depar | Shift | RT / RB | DEPAR |
| Oyuncu değiştir | Q | LB / X (□) | savunmada PAS |
| Kayarak müdahale | savunmada şut tuşu | savunmada B | KAYARAK |
| Kamera (geniş/yakın) | C | Select | duraklatma menüsü |

## Klasörler

- `Assets/GolGecesi/Scripts/Core` – maç kuralları (`Match`), takım + yapay zekâ (`Team`), oyuncu (`Footballer`), top (`Ball`),
  insan kontrolü (`HumanControl`), girdi (`InputHub`), takım/ayar verisi (`GameData`)
- `Scripts/Visual` – stadyum (`StadiumBuilder`), geçici oyuncu modeli + animasyon (`FootballerBody`), kamera ve post-processing (`CameraRig`), kodla doku (`TexGen`)
- `Scripts/UI` – menü/HUD (`GameUI`), dokunmatik kontroller (`TouchControls`), uGUI yardımcıları (`UIKit`)
- `Scripts/Audio` – kodla sentezlenen telifsiz sesler (`GameAudio`)
- `Editor/ProjeKurulum.cs` – sahne kurulumu ve yapılar (Linux/Android)

`MODEL SLOT` yorumları, ileride gerçek modellerin (Mixamo animasyonlu insan modeli, stadyum) gireceği yerleri gösterir.

## Komut satırı (test)

- `-otomatik`: iki takımı da yapay zekâ oynatır
- `-sim 300`: görüntüsüz hızlı maç, sonunda istatistik yazar
- `-girdisinama`: insan kontrollerini sahte girdiyle dener
- `-cekim <klasör> -sure 30`: kare kare görüntü kaydeder (tanıtım videosu için); `-menu` ile ana menü

## Yol haritası

1. ✅ Oynanabilir ilk sürüm: iki takım, tek stadyum, 11'e 11, temel yapay zekâ, kaleci, taç/korner/kale vuruşu, devre arası, skor tabelası, menü, dokunmatik + klavye + kumanda, bloom/motion blur/renk düzeltme, düşük/orta/yüksek grafik
2. Faul, sarı/kırmızı kart, ofsayt düdüğü, penaltı, hakem
3. Gol tekrarı (replay) + sevinç animasyonları, spiker ve tribün sesleri
4. İnsan modelleri + Mixamo animasyonları (koşu, şut, kafa, rövaşata, kayarak müdahale), forma numarası dokusu
5. Çim üzerinde krampon izleri, gelişmiş hareketler (çalım, topu kaldırma, rövaşata)
