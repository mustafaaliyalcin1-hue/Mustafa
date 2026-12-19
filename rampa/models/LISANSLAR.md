# Hazır modeller ve lisansları

| Dosya | Kaynak | Yazar | Lisans | Değişiklik |
|---|---|---|---|---|
| `araba/kahraman.glb` | Khronos glTF-Sample-Assets, "Car Concept" | Eric Chadwick; © 2024 Darmstadt Graphics Group GmbH | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) | Khronos/3D Commerce logoları, plaka ve direksiyon amblemi çıkarıldı; renk seçenekleri (variants) kaldırıldı; meshopt + WebP ile sıkıştırıldı. Oyunda boya ve cam malzemesi değiştiriliyor. |
| `silahlar/tabanca.glb` | Poly Haven "Service Pistol" (https://polyhaven.com/a/service_pistol), zuujis-cc0/polyhaven-models-weapons aynasından; dosya adları ve kaynak bağlantıları Poly Haven ile eşleşiyor | Poly Haven | CC0 | İkinci renk varyantı, şarjörler ve mermi çıkarıldı; meshopt + WebP 512 |
| `silahlar/sniper.glb` | Poly Haven "Bolt Action Rifle 7.62" (https://polyhaven.com/a/bolt_action_rifle_7_62), aynı ayna | Poly Haven | CC0 | Yedek sürgü ve mermi çıkarıldı; meshopt + WebP 512 |
| `env/*.exr` | @pmndrs/assets | Poly Haven | CC0 | — |

Logolar ve markalar lisansa dahil değildir ve kullanılmaz.

## Blender modelleri (`blender/`, 2026-12-17)

mali'nin Blender çalışmasıyla hazırlandı (kapılar, tekerlek/akslar, menteşeler ayrı düğüm; ayrıntı `blender/OKUBENI.md`). Oyunun ana menüsünde de yazar adları geçer.

| Dosya | Kaynak model | Yazar | Lisans |
|---|---|---|---|
| sedan.glb | Murphy '92 (Sketchfab) | Daniel Zhabotinsky | CC-BY 4.0 |
| taksi.glb | Canyon '75 Taxi (Sketchfab) | Daniel Zhabotinsky | CC-BY 4.0 |
| polis.glb | Fairheaven LT '80 Cop Cruiser (Sketchfab) | Daniel Zhabotinsky | CC-BY 4.0 |
| spor.glb | JDM Sport '99 (Sketchfab) | Daniel Zhabotinsky | CC-BY 4.0 |
| spor2.glb | Cheetah '84 (Sketchfab) | Daniel Zhabotinsky | CC-BY 4.0 |
| ambulans.glb, van.glb | russian ambulance (Sketchfab) | REM_Yankee | CC-BY 4.0 |
| suv.glb, hatch.glb, moto.glb, surucu.glb, bina_kapi_*.glb, sokak_esyalari.glb, doku/ | Blender'da sıfırdan yapıldı | proje | proje (lisans sorunu yok) |

## Ağaçlar (models/agac/)
- sokak-agaci.glb ← Poly Haven "tree_small_02", genis-agac.glb ← Poly Haven "island_tree_02", cam-*.jpg ← Poly Haven "fir_tree_01" gövde dokuları. Lisans: CC0 (polyhaven.com). Geometri meshopt ile sadeleştirildi, dokular 512 px JPEG.
