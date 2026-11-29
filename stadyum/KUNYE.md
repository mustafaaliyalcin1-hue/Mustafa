# Arena 2030 · Künye ve lisanslar

2030 final maçı için hayalî bir stadyumda 3B bilet seçimi denemesi. **Konsept demodur:** resmi bir organizasyonla ilgisi yoktur ve gerçek bilet satılmaz. Stadyum, takımlar, fiyatlar ve doluluk oranları uydurmadır.

## Nasıl çalışır

- Tek sayfa, derleme adımı yok: `index.html` + `js/*.js` (ES modülleri) + `vendor/three` (yerel kopya, CDN gerekmez).
- Stadyumun tamamı kodla üretilir (`js/stadium.js`): süperelips planlı kase, 2 tribün katı, 80 loca, yaklaşık 52 bin numaralı koltuk (blok / sıra / koltuk), merdivenler, tüneller, çatı makasları, projektör halkası, ışıklı cephe, saha, kaleler, LED panolar, skorbordlar ve çevredeki şehir.
- Saha çizgileri gerçek ölçülerle çizilir (105 × 68 m, ceza sahası 16,5 m, merkez çember 9,15 m).
- Koltuklar uzaklığa göre iki ayrıntı düzeyinde (LOD) çizilir; seçilen bloktakiler her zaman ayrıntılıdır.
- Görüntü: MSAA, GTAO (ortam kapatma), bloom ve ACES ton eşleme. Telefonlarda hafif kalite otomatik seçilir (`?q=low` / `?q=high` ile zorlanabilir).
- `?tur` adresi demo turunu kendiliğinden oynatır. `?capture` kare kare video çekimi içindir (bkz. `video/scripts/stadyum_cekim.cjs`).

## Hazır içerikler ve lisansları

| İçerik | Kaynak | Lisans |
|---|---|---|
| three.js r170 (RoomEnvironment ışık ortamı dahil) | [mrdoob/three.js](https://github.com/mrdoob/three.js) | MIT |
| Sheen Wood Leather Sofa | Khronos glTF Sample Assets | CC-BY 4.0 / CC0 |
| Glam Velvet Sofa | Khronos glTF Sample Assets | CC-BY 4.0 |
| Chair Damask Purplegold | Khronos glTF Sample Assets | CC-BY 4.0 |
| Sheen Chair | Khronos glTF Sample Assets | CC0 |
| Anisotropy Barn Lamp | Khronos glTF Sample Assets | CC-BY 4.0 |
| Iridescent Dish with Olives | Khronos glTF Sample Assets | CC-BY 4.0 |
| Glass Vase with Flowers | Khronos glTF Sample Assets | CC0 |
| Barlow Condensed, Inter | Google Fonts (via Fontsource) | SIL OFL 1.1 |

Modellerin dokuları web için WebP'ye çevrilip 1024 piksele küçültüldü (`gltf-transform`). Her modelin lisans metni `assets/models/lisanslar/` klasöründe; özgün dosyalar ve yazar bilgileri [KhronosGroup/glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models) deposundadır.

Diğer her şey (saha, beton, ahşap, LED, gökyüzü, şehir dokuları, koltuk geometrileri) kodla üretilmiştir.
