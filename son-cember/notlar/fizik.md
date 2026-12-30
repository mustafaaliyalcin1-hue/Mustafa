# fizik

Dosyalar: `js/fizik.js` (modül kabuğu + ayrıntılı API yorumu), `js/fizik-cekirdek.js` (saf JS hesap; THREE/DOM yok), `arac/fizik-test.mjs` (Node sınamaları).
Sınama: `node --expose-gc son-cember/arac/fizik-test.mjs` → 149/149 geçiyor (ışın/OBB/silindir/arazi/su, ızgara = kaba kuvvet 4000 ışın, duvar, köşe, merdiven, kapı 1.1, tavan, 200 m/sn düşüş, yamaç, 30 savaşçı × 3000 kare rastgele dünya).
Başarım (2500 kutu + 600 silindir): 30 savaşçı hareketi ≈0.28 ms/kare, ışın ≈3 µs, sorgular bellek ayırmıyor.

## Nasıl çalışır
- Izgara 8 m hücre, [-576,576]². Kutular Y'de döndürülmüş (donY = three.js `rotation.y`), silindirler dik. id = slot + nesil (eski id yeni nesneyi silemez).
- `isin`: ızgara DDA + arazi yürüyüşü (2 m önbellek ızgarası, geçişte kesin `arazi.yukseklik` ile ikiye bölme) + deniz yüzeyi (y=0, malzeme `su`).
- `hareket`: dik kapsül; alt adım (yatay ≤0.16 m, düşey ≤1 m), düşeyde süpürme (döşeme/tavan atlanmaz), yatayda itme + kaydırma.

## Sözleşmeye EKLEDİKLERİM (var olan imzalar aynı)
- `isin(o,d,max, sec)`: 4. parametre `{hepsi, kamera, su:false, haric:id}`. Varsayılan ışın `mermiGecer` nesneleri ATLAR. Sonuçta ek alan `kalinlik`.
  Çıkış noktası cismin içindeyse o cisim sayılmaz → delme: `nokta + d*0.02`'den yeniden at, `delme(malzeme, kalinlik)` ile çarp.
- `delme(malzeme)` anma çarpanı (0 = geçmez); `delme(malzeme, kalinlik)` kalınlığa göre.
- `kutuEkle/silindirEkle` ek seçenek: `hayalet` (yalnız ışın görür), `gorusGecer` (cam için otomatik). `tasi(id,x,y,z,donY)`, `bilgi()`, `araziY(x,z)`, `araziYenile()`, `BASAMAK`.
- `hareket` ayrıca `s.g.fizik = {duvar, tavan, dik, inisHizi, basamak, zeminId, kayma}` yazar. `yakin` nesnelerinde ek `tur, r, etiket, mermiGecer`.

## Öteki modüllere notlar / istekler
- **oyuncu, bot**: önce `s.hiz`'i yaz (yerçekimi dahil), sonra `hareket(s, dt)`. Yerdeyken `hiz.y ≤ 0` tut (yapışma buna bakar); zıplarken `hiz.y > 0`.
  Düşme hasarı için `s.g.fizik.inisHizi` (iniş karesinde negatif); `dik` iken (yamaçta kayma) düşüş sayma. Suyu fizik bilmez (pos.y < 0 → yüzme senin işin).
- **kamera**: basamakta `pos.y` bir karede ≤0.4 sıçrar; `s.g.fizik.basamak` ile göz yüksekliğini yumuşat. 3. şahıs ışını için `isin(o,d,max,{kamera:true})`.
- **bina\***: basamak ≤0.4 (0.2–0.3 iyi), kapı ≥0.9, merdiven üstü boşluk ≥ boy+0.5 (kapsül basamağa kenarı değince çıkar; merkezden ~1 basamak yüksektedir). Pencere camı `malzeme:'cam'` (görüş geçer, mermi `delme` ile).
- **bot-nav**: `engel()` tek basamağı engel saymaz ama merdivenin bütününü engel görür; merdivenleri ayrıca bağla. İki engel arası <0.7 m ise kapsül geçmez.
- **arazi**: `yukseklik(x,z)` hızlı ve maçlar arasında sabit olsun (önbellek `macBasla`'da örneklerle doğrulanır; değişirse `fizik.araziYenile()`).

## Eksik / bilinen
- Gerçek `arazi` modülü yazılmadan denendi (tarayıcıda düz zeminle, Node'da sentetik tepelerle); arazi gelince `foto.cjs` ile bir tur daha bakılmalı.
- Hareketli nesne/araç/savaşçı çarpışması yok (yalnız statik dünya; `tasi` ile kapı oynatılabilir ama üstündekini taşımaz).
- Kapsül düşeyde silindir gibi davranır: çatı kenarında 0.33 m'ye kadar dışarı taşarak durabilir. Alçak tavanlı yokuşta başa yer yoksa adım geri alınır (kaymaz).
