# parcacik (js/parcacik.js + js/parcacik-atlas.js)
- 3 çizim çağrısı: örnekli parçacık ağı iki geçiş (ışıklı, sonra katkılı → ateş dumanın içinden parlar) + örnekli çıkartma ağı. Benzetim tümüyle tepe gölgelendiricisinde (hız, yerçekimi, sürüklenme, rüzgâr kapalı biçimli); CPU yalnız doğuş kaydı yazar (`yay` ≈ 0.006 ms / 8 parçacık), kare başına bellek ayırmaz.
- Havuz (kalite 0..3): parçacık 1200/2200/4000/6000 (telefon ≤2600), çıkartma 200/350/600/800 (telefon ≤400); dolunca en eski silinir. `adet` kaliteye göre ×0.5/0.75/1/1.2. `macBasla`'da hepsi temizlenir.
- `yay` türleri: `duman toz kivilcim kan alev kiymik su yaprak kovan` + EK `kanSis atesTopu isilti`. VERİLMEYEN her alan türün kendi varsayılanını alır (`G.m.parcacik.turler`), sözleşmedeki genel sayılar değil; yani `yay({tur:'kan', nokta, yon})` yeter.
  Birimler: `hiz` m/sn, `omur` sn, `boyut` m (dörtgen kenarı), `yercekimi` m/sn² aşağı (duman için eksi = yükselir), `suruklenme` 1/sn, `buyume` 1/sn (boy ×(1+buyume·t)), `sacilma` 0..1.
  EK alanlar: `yaricap` (doğuş küresi), `alfa`, `gerilme` (hız yönünde uzama, sn), `donme`, `salinim`, `hizEk` (Vector3, eklenen hız), `kare` (atlas karesi), `parlak` (katkılı), `yer` (0 yok / 1 yere değince biter / 2 yerde kalır), kan için `sis:false`, `iz:false`.
  `kan`: uzayan koyu damlalar + her 4 parçacıktan biri ince kan sisi; yere düşen damlalar kendiliğinden küçük leke çıkartması bırakır (çağrı başına ≤2). Yer yüksekliği `fizik.zemin` → `arazi.yukseklik`.
  `ayar.kan === false` iken `kan/kanSis` toz olarak yayılır, `kan/kanGol` çıkartması atlanır (−1 döner).
- `cikartma` → havuz sırası döner (EK `cikartmaSil(sira)`). Çarpım harmanı: alttaki yüzeyin ışığını/gölgesini alır (iç mekânda parlamaz), polygonOffset + normal boyunca 4–16 mm. Son %25'te (≤4 sn) solar.
  EK alanlar: `malzeme` (delik: beton/tugla/metal/ahsap/cam/toprak… karesi), `yon` (Vector3; çıkartmanın +v ekseni yüzeyde bu yöne bakar: kan püskürmesi için mermi yönü ver), `kare`, `alfa`, `buyume` (sn; kanGol 7 sn'de büyür), `kirp:false`.
  `donus` 0 = duvarda +v dünya yukarısı, yerde −z; verilmezse rastgele. `boyut` = dörtgen kenarı (m); varsayılan: delik .15, kan .5, kanGol 1.4, yanik 1.6, catlak .7. Kan zamanla koyulaşır, ıslakken eğik bakışta parlar.
  Kareler: 0-1 delik beton, 2 metal, 3 ahşap, 4 cam, 5 toprak, 6 kan çarpma, 7 yönlü püskürme, 8 benek, 9 akıntı (duvarda kendiliğinden %35), 10-11 göl, 12-13 yanık, 14-15 çatlak.
  ≥0.4 m çıkartmalar kenardan taşmasın diye `fizik.isin` ile 4 uç yoklanır, taşarsa küçültülür.
- `isikCak(nokta, renk, guc, sure)`: `gok.isik` (varsa) + katkılı ışıltı parçacığı. EK: `temizle()`, `sayim`, `isikAyari({gunes, ortam, yon})`.
- Aydınlatma: güneş `gok.gunes` (yoksa sahnedeki ilk DirectionalLight), ortam = Ambient/Hemisphere toplamı + ortam haritası kestirimi; sis `G.sahne.fog`; rüzgâr `gok.ruzgar {x,z}` varsa.
## Eksikler
- Parçaciklar derinliğe göre sıralanmaz; yumuşak parçacık (derinlik solması) yok: büyük duman zeminle kesiştiği yerde hafif çizgi yapabilir.
- Parçacık çarpışması yalnız doğuş noktasının altındaki zemin yüksekliğiyle (duvara çarpmaz). Çıkartmalar hareketli nesneye (kapı, araç) yapışmaz.
## İstekler
- `gok`: `ruzgar {x,z}` (m/sn) açarsa duman onunla sürüklenir; ortam ışığı çok farklı çıkarsa `G.m.parcacik.isikAyari(...)` çağırabilir.
- `patlayici`: ateş topu için `atesTopu` + `duman` (koyu renk) + `kivilcim` + `yanik` çıkartması; `kan.js`: sıçrama için `cikartma({tur:'kan', yon: mermiYonu})`.
- Deneme: `node son-cember/arac/foto.cjs "oyna=poligon&yalniz=parcacik" x.png --t 0 --js "G.m.parcacik.yay({...}); adim(0.1)" --kam ...`
