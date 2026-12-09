# Bina modelleri ve dokuları: kaynaklar ve lisanslar

## Cephe dokuları (`doku/`)
ambientCG (https://ambientcg.com), **CC0 1.0** (kamu malı, atıf gerekmez). Kopya: github.com/zuujis-cc0/ambientcg-materials-facade.
Renk 1K JPG, normal (GL) ve pürüz+metal (G=pürüz, B=metal) 512 px'e küçültüldü.

| Dosya | Kaynak |
|---|---|
| tugla_* | Facade018A |
| beton_* | Facade019A |
| siva_*  | Facade006 |
| cam_*   | Facade001 |
| tas_*   | Facade020A |

## Kodla yapılanlar
`dis.js`, `ic-*.js`: bu projede yazıldı (dokular canvas ile çizilir).

## İç mekân eşyaları (`ph/`)
Poly Haven (https://polyhaven.com) modelleri, **CC0 1.0**. Kopya: github.com/zuujis-cc0/polyhaven-models-*.
`video/scripts/polyhaven_al.sh` ile 1k sürümden alındı: dokular ≤512 px JPEG, geometri quantize, ağır olanlar %30'a sadeleştirildi
(gltf-transform simplify). Liste ve ölçüler `ph/KATALOG.md`.

## İl simgesi dokuları (`doku/y_*`, `doku/k_*`, `doku/d_*`)
ambientCG (https://ambientcg.com), **CC0 1.0**. Kopya: github.com/zuujis-cc0 ambientcg-materials-* depoları,
`video/scripts/acg_doku.sh` ile alındı (renk 1K, normal ve pürüz/metal 512 px).
- `y_*` (yapı): y_kesme Bricks008, y_traverten Bricks024, y_tugla Bricks018, y_mermer Marble014, y_kursun Metal015.
- `k_*` (kale): k_moloz PavingStones016, k_kesme Bricks008, k_blok PavingStones024, k_koyu Bricks003, k_kaya Rock010,
  k_kirec Rock021, k_mermer Rock018, k_ahsap Wood006, k_kiremit RoofingTiles014C (k_cim, k_toprak da aynı kaynaktan).
- `d_*` (doğa): kaya, toprak, çim, kar, çakıl, traverten, tüf, kumtaşı, kalker, havuz karosu, oluklu sac, pas, ahşap, parke
  setleri (ambientCG Rock/Ground/Grass/Snow/Gravel/Travertine/Tiles/CorrugatedSteel/Rust/Wood/PavingStones).

## İl simgeleri (`simge-yapi.js`, `simge-kale.js`, `simge-doga.js`)
Bu projede yazıldı: gerçek yerlerden esinlenen, tanınır ama özgün biçimler; yüzeyler yukarıdaki hazır PBR dokularla kaplanır.
