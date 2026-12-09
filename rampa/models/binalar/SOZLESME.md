# Tepetaklak binaları: model sözleşmesi

Her model ayrı bir ES modül dosyasıdır ve yalnızca `THREE` (0.170) kullanır. Dosya başka dosyaya, ağa ya da
`index.html` içindeki bir şeye bağlı olmaz. Doku gerekiyorsa `document.createElement('canvas')` ile kodla çizilir
(fotoğraf yok, harici dosya yok). Birim metre, +Y yukarı.

## İç mekân dosyaları: `ic-<ad>.js`

```js
export const info = { ad: 'market', isim: 'Market', renk: 0x2e7d32 };   // renk: kapı tabelası rengi
export function build(THREE, opt) { ... return R; }
```

`opt`:
- `opt.person(shirt, pants, skin, extra)` → oyundaki insan modeli (THREE.Group, ayakları y=0'da, +X yönüne bakar,
  `userData.arms` = [solKol, sağKol], kolu kaldırmak için `arms[i].rotation.z`). Çalışan/müşteri NPC'leri bununla konur.
  `extra` örn. `{hair:0x3b2a1a}`.
- `opt.lite` → true ise telefon: daha az obje, daha az segment.

Dönen `R`:
- `g` : THREE.Group. Oda merkezi (0,0,0), zemin y=0. Oda en fazla 24 m (x) × 18 m (z).
  **Kapı +z duvarında**, x ∈ [-1.6, 1.6] boşluk bırakılır. Oyuncu oraya girer, oradan çıkar.
  Tavan YOK (oyun kamerası yukarıdan bakabilir); duvar yüksekliği 3.2 m. Odanın dışına (200×200) koyu bir zemin koy.
  `g.visible=false` bırak; oyun açar.
- `W` : çarpışma dikdörtgenleri `[{x0,x1,z0,z1}]` (yerel). Dış duvarlar + oyuncunun içinden geçmemesi gereken mobilyalar.
  Kapı boşluğunu ve yürüme yollarını açık bırak (en az 1.6 m geniş koridor).
- `entry` : `{x, z}` oyuncunun girişte durduğu yer (kapının hemen içi, örn. `{x:0, z:D/2-1.6}`).
- `exitZ` : oyuncu `z > exitZ` ve `|x| < 3.2` olunca dışarı çıkar (örn. `D/2 - 0.3`).
- `acts` : eylem noktaları `[{x, z, r, label, etki}]`. `label` BÜYÜK harfle başlar, ör. `'KASAYA ÖDE · atıştırmalık al'`.
  `etki` = `{ para: -35, aclik: 20, can: 0, sure: 4, poz: 'ayakta'|'otur'|'yat'|'calis', yuz: <radyan bakış yönü>,
  px, pz: oyuncunun eylem sırasında duracağı yer, mesaj: 'Afiyet olsun' }`. Hepsi isteğe bağlı.
- `cams` : 2–4 sabit kamera açısı `[{ad:'Güvenlik kamerası', pos:[x,y,z], look:[x,y,z]}]`, tavan köşesi gibi
  (y ≤ 3.0, duvarların içinde). Oyunda “Kamera” düğmesi bunlar arasında geçer.
- `update(dt, t)` (isteğe bağlı): her karede küçük canlılık (NPC kol sallama, dönen vantilatör, TV ekranı). Ucuz olsun.

Kurallar:
- Gerçek ışık (PointLight/SpotLight) KOYMA; lambalar `MeshBasicMaterial` ile parlayan diskler/paneller olsun
  (oyunda sahne ışığı + ortam yansıması var). Gölge: `castShadow/receiveShadow` büyük parçalarda açık.
- Malzemeler `MeshStandardMaterial` (gerekirse `MeshPhysicalMaterial` cam/parlak zemin). Aynı renkteki malzemeleri paylaş.
- Toplam üçgen ~60 bin altı, mesh sayısı ~250 altı (lite'ta ~120). Tekrarlayan şeyler (raf ürünleri, sandalye) için
  `InstancedMesh` ya da `BufferGeometryUtils` olmadan elle birleştirme tercih edilir.
- Gerçekçi görünmeli: süpürgelik, kapı/pencere çerçeveleri, zemin derzleri, duvar dokusu, tabela, ürün etiketleri,
  hafif renk farkları, eşyalarda pah/yuvarlatma. Oyuncak/“kutu yığını” gibi durmasın. Marka/logo yok, isimler hayalî ve Türkçe.
- Dosyanın en başına bu sözleşmenin kısa özetini yorum olarak yaz (SÖZLEŞME — değiştirmeyin).

## Dış cephe dosyası: `dis.js`

```js
export function create(THREE, opt) { return { group, update(lots) }; }   // opt.lite: telefon
```
- `lots` = `[[x, z, w, d, h, k], ...]` şehirdeki binalar (merkez x,z; genişlik w (x), derinlik d (z), yükseklik h, cephe türü k:
  0 tuğla, 1 beton, 2 sıva). Bina gövdesini oyun zaten çiziyor (kutu + pencereli cephe dokusu); `dis.js` yalnızca
  üstüne gerçekçilik detayı ekler: çatı korkuluğu/parapet, kat kornişi, zemin kat dükkân camları ve tente, giriş saçağı,
  çatı klima/su deposu/asansör kulesi, cephede klima dış üniteleri, balkonlar, yangın merdiveni (tuğlada) vb.
- `update` her şehir yenilenişinde çağrılır (saniyede birkaç kez olabilir): yeni geometri/malzeme OLUŞTURMA,
  önceden kurulan `InstancedMesh`'lerin matrislerini doldur, `count` ayarla. Detaylar `hash(x,z)` gibi
  konumdan türeyen sabit rastgelelikle seçilsin (aynı bina hep aynı görünsün).
- En fazla ~600 bina gelir. Toplam çizim çağrısı ≤ 20, telefonda ≤ 12.

## Hazır gerçekçi modeller (Poly Haven, CC0) — iç mekânda kullan

Kullanıcı kodla çizilen eşyaları "oyuncak gibi" buldu: mümkün olan her yerde **gerçek taranmış Poly Haven modelleri** kullanılır.
Hazır dosyalar `rampa/models/binalar/ph/<ad>.glb`, ölçüler `ph/KATALOG.md` (gerçek metre; model tabanı y≈0, merkezi x/z≈0;
"taban y" negatifse model aşağı sarkar: avize/lamba, tavana asılacak şekilde y verilir). Yeni model gerekirse:
`video/scripts/polyhaven_al.sh <repo> <ad>` (repo listesi: furniture, lighting, decor-and-art, electronics-and-appliances,
food-and-kitchen, containers-and-storage, office-and-stationery; adlar github.com/zuujis-cc0/polyhaven-models-<repo> README'sinde).

`R.modeller = [{ ad:'sofa_02', x, y, z, ry, s }]` — `ad` = ph/ içindeki dosya adı (uzantısız), `ry` radyan, `s` ölçek (vars. 1).
Oyun ve önizleme bu listeyi **içeri girildiğinde** yükleyip `R.g`'ye ekler (build eşzamanlı kalır). Aynı eşya için kodla
çizilmiş kopyayı kaldır; çarpışmayı yine `W` ile ver. Bir iç mekânda en fazla ~12 farklı model (her biri 150–900 kB).
