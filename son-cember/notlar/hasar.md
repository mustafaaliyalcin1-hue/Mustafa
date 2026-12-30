# hasar + silah-veri (temel katman)

**hasar.js** — `yeniSavasci`, `ver/uygula`, `isinSavasci`, `alan`, `goz/bakis`, `iyilestir/plakaTak`, `oldur/dogur` sözleşmedeki imzalarla çalışıyor.
- `ver.miktar` = GÖVDE hasarı (mesafe azalması uygulanmış). Kafa/uzuv çarpanını `hasar` uygular; siz çarptıysanız `carpansiz:true`. `silah`: id, `w` ya da `'gaz'|'dusme'|'parca'|'roket'|'arac'|'yumruk'`. Dönüş: verilen hasar.
- Zırh önce emer, taşan cana geçer; `zirhDeler` zırhı atlar. `kaynak` yokken ölüm (gaz/düşme) son 10 sn'de vurana yazılır. `br`'de `G.mac.sag` ölümde yeniden sayılır.
- Dost ateşi: `G.m.mod.dusman(a,b)` (yoksa takım karşılaştırması). Kendine hasar serbest (patlamada ×0.7).
- `isabet` olayına EK alanlar: `canHasar, zirhHasar, plakaKirildi, kafa, canSon, zirhSon, tahmini`. Olay nesnesi halka havuzundan (32): saklayacaksan kopyala.
- Süreli işler: `iyiles {s,tur,asama:'basla'|'bitti'|'iptal',sure}`, `plaka {s,asama,sure}` (EK: `asama`). Ödülü yalnız `asama==='bitti'` iken say. İlerleme `islem(s)`→`{tur,oran,kalan,sure}`; `iptal(s)`; `{seri:true}` ile art arda. Ateş, ölüm, yüzme/atlayış iptal eder.
- İsabet kutuları: kafa küresi + 2 gövde + 2 kol + 2 bacak kapsülü; ayakta/çömelme/kayma arası yumuşak geçiş (`goz` da aynı yumuşatmayı kullanır → kamera çömelirken zıplamaz), `yatis` dahil. `arac` = çömelme kutuları.
- EK API: `isinTek(s,o,d,max)`, `nokta(s,'kafa'|'govde'|'bacak',hedef)`, `gozYuksekligi(s)`, `plakaSayisi(s)`, `olumsuz(s,acik)`, `dusman(a,b)`, `nesneEkle/nesneSil/isinNesne` (varil, araç, hedef: `{pos,r,vur({miktar,kaynak,silah,patlama,nokta})}`; `alan` bunlara da vurur), `alan(...,sec{ic,zirhDeler,kendine})`, `dogur(s,pos,{can,zirh,yon,koruma})` + olay `dogus {s}`, `paket(e)`.
- `catisma`/`poligon`: 5 sn hasarsız kalınca can yenilenir; `catisma` doğuşunda 1.5 sn koruma (ateş edince biter). `poligon`'da `G.ben` ölmez.

**silah-veri.js** — saf veri (içe aktarma yok). 13 silah, 8 eklenti, `mermiler`, `bombalar`, `sabit` (plaka/sargı/taşıma sınırları), `nadirlik[{ad,renk,eklenti:[en az,en çok]}]`. BÜTÜN AÇILAR RADYAN. Alan listesi dosyanın başında.
- EK API: `etkin(w|id)` (eklentili geçerli değerler, önbellekli: `sarjor, zum, adsSure, kalca, adsSacilma, tepmeD/tepmeY, susturuculu, alevsiz, doldurmaTaktik/Bos…`), `hasarAl(w,mesafe)`, `tepmeAdim(w,i,rnd,hedef)`, `takilirMi`, `silahAd(x)`, `oldurmeSuresi`, `tohumla(t)`.
- `yeni(id, nadir, rnd)`: `rnd` = `rastgele(tohum)` işlevi ya da sayı tohum; verilmezse iç üretici (çevrim içinde ev sahibi `w`'yi yaymalı). `mermiTuru(id)` nesne döner (`{id,ad,yigin,azami,renk}`), yazıya çevrilince tür id'si: `s.env.mermi[mermiTuru(w.id)]` çalışır, `=== 'hafif'` ÇALIŞMAZ (`.id` kullan).

**Denge** (hep isabet, 250 etkili can; parantez = atış sayısı)
| silah | 10 m | 40 m | 80 m | zırhsız 10 m | kafa 10 m |
|---|---|---|---|---|---|
| Kaya-556 / Bora-762 / Şimşek-B | 0.75 (10) / 0.70 (8) / 0.78 (9) | 0.83 / 0.70 / 0.98 | 0.92 / 0.80 / 1.04 | 0.25 / 0.30 / 0.33 | 0.50 / 0.50 / 0.45 |
| Çekiç-100 · Arı-45 · Poyraz | 0.83 (10) · 0.87 (14) · 0.88 (12) | 0.83 · 1.47 · 1.28 | 0.92 · 1.47 · 1.44 | 0.28 · 0.33 · 0.32 | 0.55 · 0.60 · 0.64 |
| Kırlangıç-9 · Bozdoğan · Şahin-M | 1.50 (11) · 1.33 (5) · 0.92 (5) | 3.95 · 1.67 · 0.92 | 4.40 · 4.33 · 0.92 | 0.60 · 0.33 · 0.23 | 0.90 · 0.67 · 0.46 |
| Gürz-12 · Fırtına-S · Kartal-338 | 1.71 (3) · 1.09 (5) · 2.67 (3) | etkisiz · etkisiz · 2.67 | — · — · 2.67 | 0.86 (2) · 0.27 (2) · tek atış | 1.71 · 0.82 · tek atış |
Piyade tüfeğinde hedef (0.8–1.1 sn) 40–80 m'de tutuyor; 10 m'de §6'nın sabit hasar/atış hızıyla 0.70–0.78 çıkıyor (ıskasız varsayım). Ejder-1: 140 alan, zırhsızı tek atışta indirir.

**Eksik / İSTEK**
- `ag-oyun`: `isabet` olaylarından `hedef.yerel && !tahmini` olanları `hasar.paket(e)` ile yay, alan tarafta `hasar.uygula(p)`; `hasarGonder(p)` ile gelen isteği sahibinde `hasar.uygula(p)`. Uzak hedefe atışta `isabet` hemen `tahmini:true` yayılır, ölüm sahibinden gelir. Uçtan uca denenmedi (ag-oyun yoktu).
- `silah`: açıları radyan al, eklentili değer için `etkin(w)`; `hud`/`kan`: `tahmini` isabette de efekt göster. `esya`/`arac`: patlamadan etkilenmek için `nesneEkle`; `vur` içinde yeni patlamayı bir kare ertele.
- Deneme: Node birim denemesi (16 denetim) + oyunda `foto.cjs` ile gerçek `fizik.gorus` üstünde ışın, 250 can öldürme, patlama, sargı. Görsel çıktım yok; ışın 0.09 µs (yalnız kaba eleme; kutu kesişimi ölçülmedi).
