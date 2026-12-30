# temel-birlestirme (bütün ajanlar için pratik bilgiler)
Temel katman birlikte çalışıyor: 10 modül kuruluyor, hata 0 (`br`, `catisma`, `poligon`, `?test&menu`, `--telefon`, `kalite=0`). Tek yorumlar SOZLESME §8'de.
**Yapılan düzeltme.** `main.js`: `oyuncu` modülü yokken yedek oyuncu (`yedekOyuncu`): yerçekimi + `fizik.hareket`, `girdi.eksen` ile yürüme/koşu/zıplama; `kamera` da yoksa `girdi.bakis` ile dönüş. Modül gelince susar. Başka uyuşmazlık çıkmadı.
**Denenenler (oyunda, `--js`).** 5 m'den düşüp yere basma (`yerde`, `zeminMalzeme:'asfalt'`), `sanal('ileri')` ile 2 sn'de 9 m, `fizik.isin` (arazi + eklenen kutu, etiket/id), `gorus`, `zemin`, `delme`; `silahVeri.yeni('pt_kaya',2)`;
`hasar.ver` (zırh emer, kafa ×1.5, `isabet` olayı), `isinSavasci`, `alan`, `plakaTak`, `iyilestir`, `oldur`, `dogur`; `parcacik.yay` (kan/duman/kıvılcım) + `cikartma` (delik/kan/kanGol); `ayar.yaz` → olay. `fizik-test.mjs` 149/149, `harita.sina()` tamam.

## Bütçe (boş dünya, kalite 2, 1280×720)
- Arazi tek ağ: **1 çizim çağrısı, 133.120 üçgen** (kaliteden bağımsız). Parçacık + çıkartma kullanılırken +3–4 çağrı, ~+300 üçgen. 3 gölgelendirici programı, 5 doku. Gölge geçişi henüz yok (`gok` gelince arazi gölge atmaz, yalnız alır).
- Kalan bütçe: ~345 çağrı, ~765 bin üçgen (gölge geçişi dahil sayılır!). Benzetim adımı (`G.adim`, boş dünya) 0.005 ms. Gerçek GPU'da kare süresi ÖLÇÜLEMEDİ (araç yazılım çizici kullanıyor).

## Arazi ve koordinatlar (x doğu, z güney; yon 0 = kuzeye/−z bakar)
- Yükseklik: kara 0…57 m (en yüksek: radar tepesi ~(40,−180) 57 m, düz zirve 56 m (30,−140)); deniz dibi −16 m'ye iner, ızgara dışı (|x|,|z| > 480) ~−13…−22. Kıyı: doğu x≈403, batı x≈−406, kuzey z≈−394, güney (köy) z≈353.
- Yerleşim kotları (dümdüz): kasaba 22.7 · liman 2.8 · sanayi 9.1 · üs 15 · köy 2.8 · maden 21.5 · fener 20.5 · çiftlik ~13.8.
- **Kasaba merkezi:** `basla=0,40,0` (asfalt kavşak, y 22.7; kuzeyde radar tepesi görünür). Meydan (22,64) r13 boş bırakılır.
- **Bina içi (bina modülü gelince):** ev #44 (34.5,−11.3) y 22.7 donY −0.12 · ev #46 (−73.8,63.2) · apartman #2 (−64,17.7) 16×12, 3 kat · depo #66 (−294.1,198.6) y 2.8 · hangar #91 (195,128) y 9.1 · kışla #109 (143.1,−164.6) y 15 · fener #164 (−42,−356.9) y 20.5.
  İçeride başlamak için `basla=<bina x>,<bina z>,<yon>`; kapı önü = merkez + `(sin donY, cos donY) * (gz/2 + 2)`.
- **Sahil:** `basla=60,344,3.14` (köyün güneyi, y 2.8; kumsal z 346–353, su z > 353). Liman rıhtımı `basla=-250,225,0`.
- İkmal noktaları: (28,28) (−255,232) (257,163) (203,−199) (−216,−107) (71,301) (−264,16) (−48,−328). Araç noktası örneği: (−56,36) kamyonet, (14,84) ATV.

## Foto aracı (ayrıntı `arac/BENIOKU.md`)
```bash
node son-cember/arac/foto.cjs "oyna=br&ucaksiz" /tmp/sc-x/a.png                       # kasaba, birinci şahıs (~5 sn sürer)
node son-cember/arac/foto.cjs "oyna=br&basla=60,344,3.14&bot=0" /tmp/sc-x/sahil.png   # belirli yerde başla
node son-cember/arac/foto.cjs "oyna=br&ucaksiz&bot=0" /tmp/sc-x/kus.png --kam "0,300,330,0,0,40" --fov 55   # kuş bakışı (yedek sis 120–900 m; daha yukarıdan ada sise gömülür)
node son-cember/arac/foto.cjs "oyna=poligon&yalniz=ayar,girdi,doku,malzeme,harita,arazi,fizik,parcacik,hasar,silah-veri,<senin>" /tmp/sc-x/b.png   # yalnız temel + kendi modülün
node son-cember/arac/foto.cjs "oyna=br&ucaksiz" --js "G.m.girdi.sanal('ileri',true); adim(2); return G.ben.pos.toArray()"   # resimsiz, hızlı denetim
```
- Çıktıdaki `hataSayisi` 0 olmalı; "eksik modül" satırı normaldir. `--js` içinde `G`, `adim(sn)`, `ciz()`, `THREE` hazır. `tohum=` verilmezse her çalıştırmada rastgeledir: yinelenebilir deneme için `tohum=7` ekle.
- Deneme savaşçısı: `const b = G.m.hasar.yeniSavasci({id:'b1', ad:'Deneme', tur:'bot', takim:'b1'}); b.yerel = true; G.savasciEkle(b); b.pos.set(x,y,z);` (`yerel` değilse hasar ağa gönderilmeye çalışılır).

## Bilinen / dikkat
- `silahVeri.yeni(id, nadir)` yüksek nadirlikte rastgele eklenti verir (ör. piyade tüfeğine 8× dürbün gelebiliyor); ganimet/silah modülü isterse `takilirMi` ile süzsün.
- Yedek sis/ışık `gok` gelince kalkar; arazi renkleri gerçek gökyüzü ışığında bir tur ayar isteyebilir. `beton` dokusu yakından oldukça gözenekli (bina ajanları `renk`/`puruz` ile yumuşatabilir).
- Yedek oyuncuda çömelme, kayma, tırmanma, yüzme yok (`oyuncu` modülünün işi).
