# doku + malzeme (js/doku.js, js/doku-boya.js, js/malzeme.js, arac/doku-onizleme.html)

**Ne var.** 19 dokunun hepsi (`beton sivali tugla metal pasliMetal ahsap asfalt toprak cim kum kaya kiremit cam kumas kamuflaj boyaliMetal oluklu karo kontrplak`): renk (sRGB) + yükseklikten normal + ORM (R oyuk gölgesi, G pürüz, B metal).
Hepsi döşenebilir, tembel üretilir ve önbelleklenir; `kur` yalnız ortak gürültü alanlarını kurar. DataTexture, mipmap, anizotropi 8/4 (telefonda 4/2). Boy: bilgisayar 512 (kalite 0 → 256), telefon 256 (kalite ≥2 → 512); `?dokuBoy=` ile zorlanır.
Süre (512, bu makine): ısınmış 15–32 ms, ilk çağrıda (JIT soğuk) 25–60 ms. Kalite sonradan değişirse dokular yeniden üretilmez.

**doku API.** `al(ad, {tekrar: n | [x,y]})` → `{map, normalMap, roughnessMap, aoMap, [metalnessMap]}` (malzemeye doğrudan yayılabilir; metalli dokuda `metalness: 1` ver). Sayılamayan ekler: `.metre`, `.metalli`, `.saydam`.
Ekler: `adlar`, `varMi(ad)`, `metre(ad)` (bir döşemenin dünyadaki kenarı, m: beton/sivali/toprak/cim/kum 2 · tugla 1.6 · asfalt/kaya 3 · ahsap/kiremit/kontrplak 1.2 · pasliMetal/boyaliMetal 1.5 · metal/oluklu/karo/cam 1 · kamuflaj 0.6 · kumas 0.25),
`isit(liste)` (yükleme ekranında önceden üret), `tuval(ad, kanal)` (2B tuval), `olc(ad)`, `sureler`, `boy`. Bilinmeyen ad → `beton` + G.hatalar.
Yön: v yukarı (akıntılar aşağı akar); tuğla/tahta/kiremit sıraları yatay (u boyunca), oluklu sacın olukları dikey. UV'yi metreyle kur: `tekrar = uzunluk / doku.metre(ad)`.

**malzeme API.** `al(ad, {renk, puruz, metal})` → önbellekli MeshStandardMaterial (aynı seçenek = aynı örnek; yerinde DEĞİŞTİRME, gerekirse `.clone()`). `ad = 'duz'` dokusuz (puruz .8, metal 0).
Dokuluda `puruz` doku pürüzünün çarpanıdır (varsayılan 1); `metal` metalli dokuda çarpan (1), metalsizde doğrudan değer (0).
Ek seçenekler: `tekrar`, `dunya: true` (UV yerine DÜNYA konumundan kutu izdüşümü; 1 döşeme = metre(ad); UV'siz / birleştirilmiş geometri ve InstancedMesh için), `olcek`, `normal`, `cift`, `saydam`/`opak`, `yayan`+`yayanGuc`, `ortam`.
`isikli(renk, guc=2)` (emissive), `cam({renk, opak, temiz})` (kirli yarı saydam pencere; alfa dokuda; `temiz` dokusuz).
Açık renkli dokular (sivali, boyaliMetal, kumas, karo, beton) `renk` ile boyanmak üzere nötr tutuldu; kamuflaj hazır desenli.

**Deneme.** `node arac/foto.cjs "dur&ad=tugla,beton&sutun=3" x.png --sayfa arac/doku-onizleme.html --t 0` (küre + 2×2 düzlem), `duz` / `duz=normalMap` (döşeme kenarı denetimi), `dunya`, `renk=`, `dokuBoy=256`. 19 dokunun hepsine, normal haritalarına ve oyun içinde (`yalniz=doku,malzeme`) API'ye bakıldı; hata yok.

**Eksik / bilinen.** Büyük yüzeyde döşeme tekrarı görünür (rastgele döndürme/karıştırma yok); arazi kendi gölgelendiricisinde iki ölçek karıştırırsa iyi olur. `dunya` modu eğik yüzeyde (45°) eksen değiştirdiği yerde dikiş verir. Kir/çıkartma katmanı yok.
**İstek.** gok: `sahne.environment` kurulsun (metal, cam, karo yansıması ona bağlı). bina/esya: geniş duvarlarda `dunya: true` ya da metreyle UV kullanın; dokuyu tek karede germeyin.
