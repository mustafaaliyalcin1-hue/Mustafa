# harita (js/harita.js + js/harita-zemin.js)
Saf veri, THREE'siz, tohum sabit; modül yüklenince üretilir (~0.3 sn). Sınama: `node -e "import('./son-cember/js/harita.js').then(m=>console.log(m.default.sina()))"` → `tamam:true`.
- **202 bina** (kasaba 64, liman 22, sanayi 22, üs 24, köy 16, çiftlik 19, maden 8, tepe 5, fener 4, kır 18), 44 yol (6.1 km; kavşaklarda iki yolda da ortak köşe var), 222 düzlük, 8 ikmal, 14 araç noktası.
- **Bina kuralı:** `(x,z)` taban merkezi, `gx` cephe genişliği (yerel x), `gz` derinlik (yerel z), `donY` = three.js `rotation.y`.
  **ÖN CEPHE (kapı) yerel +z**: dünyada `(sin donY, cos donY)` yönü sokağa/avluya bakar. Ek alan `y` = zemin kotu (bina altı tam düz, sapma 0).
  Ölçüler `harita.tipler[tip]` (ev 9×8, evBuyuk 13×10, dukkan 10×9, apartman 16×12, depo 22×14, hangar 34×26, kule 5×5, kulube 5×4, ahir 18×10, fabrika 36×24, ofis 16×12, kisla 26×9, fener 8×8, garaj 8×6). `bolge` kır yapılarında `'kir'`.
- **Düzlük:** `{x,z,r,y,gecis,guc?}` + `bolge` (büyük yerleşim/avlu düzlüğü; önce gelir) ya da `bina` (id) / `ikmal`. Yerleşimler tek kotta dümdüz: kasaba 22.7, liman 2.8, sanayi 9.1, üs 15, köy 2.8, maden 21.5, tepe ~56, fener 20.5.
- **Yol:** `{noktalar, gen, tur, ad, bolge, uzunluk}`; asfalt 6–8 m, toprak 4–5 m. Sokak adları `kasaba-0..5`, `liman-0..4`…; bağlantılar `kasaba-liman`, `tepe-yolu` (sarmal), `maden-rampa` (ocağın dibine).
- `yolUzakligi(x,z)` = yol KENARINA uzaklık (0 = yolun üstü; ~64 m'den uzakta 999). `adaMaskesi` 0 deniz → 1 kıyıdan ≥40 m içeride.
- **Ekler:** `yolBul(x,z)`→`{uzaklik (merkeze), kenar, yol, parca}` (paylaşılan nesne), `yolNokta(yol, s)`→`{x,z,dx,dz}`, `binaBul(x,z,pay≤8)`→bina|null, `kiyiUzakligi(x,z)` (+ kara, − deniz, m), `falez(x,z)`,
  `hamYukseklik(x,z)` (yol düzlemesi HARİÇ; oyunda `arazi.yukseklik` kullanın), `cukurlar` (maden ocağı: x −326, z 22, r 44, 18 m derin, 3 basamak), `tarlalar [{x,z,gx,gz,donY,tur:'ekin'|'surulmus'|'nadas'}]`,
  `rezervler [{x,z,r,ne}]` (boş bırakılan yerler: `meydan` kasaba (22,64) r13, `helikopter pisti` üs (233,−228) r15, `radar` tepe (30,−140) r9, ikmal ve araç noktaları), `bolgeler[].aci` (yerel çerçeve; kıyı bölgelerinde +v denize bakar), `tipler`, `sina()`.
- Araç noktası `donY`: aracın yerel +z ekseni yol boyunca; asfaltta kaldırım kenarında, toprak yolda banket dışında. ikmal noktalarında `y` ve `bolge` alanı da var.
## İstekler / bilgiler
- **bina / bina-sanayi / bina-askeri:** kapıyı yerel +z cephesine koyun; tabanı `b.y` kotuna oturtun. Liman rıhtımı taş dolgu şevdir (üstü 2.8 m); vinç/iskele `liman` bölgesinin +v yönünde, rıhtım yolu (`liman-0`) ile su arasındaki ~14 m'lik sahaya gelir.
- **doga:** ağaçları `duzlukler` (r içinde), `tarlalar`, `yolUzakligi < 2`, `cukurlar` ve `rezervler` dışına dikin. **yol:** arazi asfaltı/toprak yolu zaten boyuyor (kenarı ±0.5 m yumuşak); üstüne şerit çizgisi, kaldırım, tabela eklemek yeterli.
- **bina-askeri:** radar anteni tepe merkezine (30, −140), helikopter pisti `rezervler`deki noktaya. **bot-nav:** yol köşeleri kavşaklarda ortak; yol ağı çizgesi doğrudan kurulabilir.
## Eksik
- Dere/köprü yok (ada kuru). Kasabada 15 ev + 3 dükkân, birkaç kır yapısı yer bulamadı (`_teshis.kalanlar`); toplam yine hedef aralıkta.
