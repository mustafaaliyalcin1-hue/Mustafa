# SON ÇEMBER · tasarım ve modül sözleşmesi

Tarayıcıda oynanan, derlemesiz 3B birinci şahıs battle royale nişancı oyunu (three.js r170, ES modül). Dil Türkçe.
Bilgisayarda klavye+fare / oyun kumandası, telefonda dokunmatik. Çevrim dışı (botlarla) ve çevrim içi (arkadaşlarla, kalan yerler bot).
Bu dosya BAĞLAYICIDIR: ad, imza ve birimler değiştirilmez. Eksik gördüğün şeyi kendi modülüne EKLE (var olanı bozmadan) ve `notlar/<modül>.md` dosyana yaz.

## 1. Oyun
**Ortam.** Karasu Adası: terk edilmiş, sisli bir Karadeniz adası (kasaba, liman, sanayi, askerî üs, çiftlikler, deniz feneri, orman, tepeler). Ton ciddi ve gerçekçi askerî; mizah yok.
**Mod `br` (ana mod, tek kişilik).** 30 savaşçı (telefonda 20). Nakliye uçağı adanın üstünden geçer → atla → serbest düşüş → paraşüt → in. Yerden/sandıktan silah, mermi, zırh plakası, sargı topla.
Zehirli gaz çemberi aşamalarla daralır; dışında kalan hasar alır. Son kalan kazanır. Ölünce izleme kamerası → sonuç ekranı.
**Mod `catisma`.** İki takım (6'ya 6), küçük alan (kasaba), 75 öldürmeye ya da 8 dk'ya kadar; ölen 4 sn sonra hazır silahla yeniden doğar.
**Mod `poligon`.** Atış alanı: bütün silahlar, hareketli hedefler, hasar sayıları. Bot yok, ölüm yok.
**Türün ortak öğeleri (özgün adlarla):** zırh plakası (3 yuva × 50), para + **İkmal Noktası** (plaka, mermi, silah, İHA taraması satın al), **Sözleşmeler** (av: işaretli düşmanı indir; keşif: bölge tut; toplama: 3 sandık aç → para/ganimet),
işaret (ping) sistemi, havadan **İkmal Sandığı** düşüşü, araçlar (ATV, kamyonet).
**Hareket.** Akıcı olmalı: yürüme 4.5, koşu 6.8, taktik koşu 8.2 (kısa süre), çömelme 2.2 m/sn; koşarken çömel = kayma (hız korunur, 0.9 sn); zıplama 1.1 m; bel hizasındaki engele (≤1.6 m) tırmanma (mantle); eğilme (Q/E);
yüzme (silah kullanılmaz); düşme hasarı >7 m. Hızlanma/yavaşlama yumuşak ama gecikmesiz (hedef: 60 FPS'te girişten ekrana ≤1 kare).
**Silah hissi.** Geri tepme deseni (dikey + yatay, ilk mermiler isabetli), nişan alma (ADS) geçiş süresi, hareket/zıplama saçılması, mermi hızı ve düşüşü (uzak mesafede önleme gerekir), malzemeye göre delme, sarjör değiştirme aşamaları,
kafa ×(silaha göre), gövde ×1, kol/bacak ×0.85. Vuruş işareti (hitmarker), zırh kırılma sesi, hasar yönü göstergesi.
**Kan (kullanıcı istedi).** Vurulan savaşçıdan kan püskürmesi, arkadaki duvara/zemine sıçrama izleri, ölünce yerde kan gölü, ekranda hasar alınca kan lekesi. Ayarlardan kapatılabilir (`ayar.kan`). Parçalanma/işkence yok.
**Özgünlük şartı.** Hiçbir oyunun adı, haritası, karakteri, logosu, arayüz düzeni, sesi kopyalanmaz. Gerçek silah markası/model adı yok (uydurma adlar, §6). Dışarıdan model/doku/ses alınmaz; her şey kodla üretilir.

## 2. Görsel dil ve bütçe
Gerçekçi, soluk askerî palet: haki, kum, beton grisi, paslı metal, ıslak asfalt; kapalı hava, hafif sis, yumuşak güneş. PBR (`MeshStandardMaterial`), kodla üretilmiş doku + normal haritası (`doku` modülü), ortam ışığı, tek yönlü gölge.
Düz gri kutu, çıplak küp, tekdüze renk YOK: yıpranma, kir, pah, ayrıntı (pencere çerçevesi, boru, tabela, klima, kablo) olsun.
Ölçü: 1 birim = 1 m. Savaşçı 1.8 m (göz 1.62; çömelince göz 1.05), omuz 0.5. Kapı 1.1×2.2, kat 3.0, pencere altı 1.0, basamak ≤0.4 otomatik çıkılır, duvar kalınlığı 0.25.
Bütçe (orta dizüstü 60 FPS, telefon 30+): toplam ≤350 çizim çağrısı, ≤900 bin üçgen görünür; statik geometri malzemeye göre birleştirilir (`mergeGeometries`) ya da `InstancedMesh`; uzak nesneler seyrek.
Kare başına bellek ayırma yok (vektörleri modül düzeyinde tut). CanvasTexture ≤1024 (telefon ≤512). Gerçek `PointLight` ekleme (en çok: namlu alevi 1, patlama 1; `gok.isik()` havuzu). `G.kalite` 0–3'e uy.

## 3. Koordinat ve harita
x doğu, z güney, y yukarı. Deniz y=0. Harita [-512,512]²; ada kabaca merkezde, kara yarıçapı ~400. Uçak yüksekliği 220.
Bölgeler (`harita.bolgeler`, merkezler yaklaşık): `kasaba` Karasu (0,40 r90) · `liman` (-250,210 r80) · `sanayi` (240,150 r85) · `us` askerî üs (200,-220 r90) · `ciftlik` (-220,-120 r70) · `fener` (-40,-340 r40) ·
`koy` balıkçı köyü (60,300 r50) · `maden` (-330,20 r45) · `tepe` radar tepesi (30,-140 r50, yüksek) · arası orman, tarla, yollar.

## 4. Modül biçimi
Her modül `js/<dosya>.js`, varsayılan dışa aktarım bir nesne:
```js
import { G, olay, THREE } from './cekirdek.js';
export default {
  ad: 'kan',                 // G.m.kan olur (dosya adı kebab ise ad camelCase: 'silah-veri.js' → 'silahVeri')
  async kur() {},            // bir kez; sahne/kamera hazır. Sıra §5'teki liste. Ağır işi burada yap (async olabilir; G.yukleme(metin) ile ilerleme yaz)
  macBasla(mac) {},          // her maç başında: sıfırla / üret
  guncelle(dt) {},           // her kare, G.durum 'ucak'|'oyun'|'izle' iken (benzetim). dt ≤ 0.05, G.zaman ilerler
  gec(dt) {},                // her kare, bütün guncelle'lerden sonra, her durumda (kamera, görünüm, arayüz, ses)
  macBitir() {},             // temizlik
  /* + herkese açık API */
};
```
- Başka modüle erişim: **yalnızca** `G.m.<ad>?.<fn>?.()` ya da olaylarla. Modül yüklenemezse `G.m.<ad>` tanımsızdır; oyun yine de çalışmalı. `kur` içinde kendinden SONRA kurulan modüle dokunma.
- three: `import * as THREE from '../vendor/three/three.module.min.js'` (çekirdek de dışa aktarır), eklentiler `'../vendor/three/addons/...'`. Yalın `'three'` yazma (import haritası yok).
- Başkasının dosyasını DÜZENLEME. Ortak bir şey gerekiyorsa kendi modülünde çöz, notuna yaz.
- Yardımcı alt dosya gerekiyorsa `js/<modül>-<ek>.js` adıyla kendin aç (yalnızca sen içe aktar).
- DOM: her arayüz modülü kendi kök öğesini `#arayuz` içine ekler; stil `css/<modül>.css` (index.html'de hepsi bağlı; yoksa 404 zararsız) ya da JS ile `<style>`.
  Yazı tipi sistem sans (`system-ui`); ikon için satır içi SVG. Süs emojisi yok. HUD rengi: beyaz/kırık beyaz, vurgu `#e8b23a` (amber), düşman/tehlike `#e0483a`, takım `#4aa3e0`, zırh `#5b8dd9`.

### Çekirdek (`js/cekirdek.js`, `js/main.js`, `index.html`)
- `G.sahne, G.kamera (PerspectiveCamera), G.renderer, G.tuval`; `G.zaman` (maç benzetim sn), `G.gercek` (sn), `G.dt`, `G.kare`.
- `G.durum`: `'yukleme'|'menu'|'ucak'|'oyun'|'izle'|'bitti'`; `G.durumAyarla(d)` → `olay 'durum' {yeni, eski}`. `G.duraklat` (bool; yalnız çevrim dışı).
- `G.mac`: `{ mod:'br'|'catisma'|'poligon', tohum, online, evSahibi, botSayisi, zorluk 0..2, basZaman, sag, takimSkor:[0,0] }`. `G.macBasla(secenek)`, `G.macBitir(sonuc)`.
- `G.ben`: yerel oyuncunun Savaşçısı. `G.savascilar`: bütün Savaşçılar (ben dahil). `G.savasciEkle(s)`, `G.savasciBul(id)`.
- `G.ayar` (ayar modülünün değerleri), `G.kalite` 0..3, `G.mobil`, `G.test` (`?test`), `G.m` modüller, `G.hatalar[]`.
- `olay.on(ad, fn)`, `olay.kapat(ad, fn)`, `olay.yay(ad, veri)`. `G.yukleme(metin, oran)`.
- `rastgele(tohum)` → `() => [0,1)` (mulberry32). Oynanışı etkileyen her rastgelelik bundan (çevrim içi eşleşsin). `Math.random` yalnız görsel/ses için.
- Test kancaları: `window.SC = G`; `G.adim(dt, n)` (n benzetim adımı, çizimsiz), `G.ciz()`; `G.hazir === true` her şey kurulunca.
- URL: `?test` (menüyü atla, işaretçi kilidi isteme), `oyna=br|catisma|poligon`, `ucaksiz` (yerde başla), `basla=x,z,yon`, `bot=N`, `zorluk=0..2`, `tohum=N`, `sessiz`, `kalite=0..3`, `dur` (kendi döngüsünü çalıştırma; test aracı sürer),
  `yalniz=a,b,c` (çekirdek + yalnız bu modüller), `oda=KOD`, `mqtt=ws://...`.

### Savaşçı (oyuncu, bot ve uzak oyuncu aynı yapıdadır)
```
s = { id, ad, tur:'ben'|'bot'|'uzak', yerel (bool: bu istemci mi yönetiyor), takim (br'de = id),
  pos:Vector3 (ayak), hiz:Vector3, yon (yaw rad; 0 = −z'ye bakar, + sola), egim (pitch rad, + yukarı), yatis (eğilme −1..1),
  durus:'ayakta'|'comel'|'kayma'|'tirman'|'parasut'|'dusus'|'ucakta'|'yuzme'|'arac', yerde, zeminMalzeme, boy (çarpışma boyu 1.8|1.2), yaricap .35,
  can 0..100, zirh 0..150, canli, bayginlik 0,
  silahlar:[w|null, w|null], aktif:0|1, nisan 0..1 (ADS oranı), tetik (bool), doluyor (bool), kosuyor (bool),
  env:{ mermi:{hafif,orta,agir,sacma,roket}, plaka (taşınan, ≤5), sargi (≤6), ilkyardim (≤2), bomba:{parca,sis,flas} (her biri ≤2), para },
  secBomba:'parca', arac:null, oldurme, hasarToplam, sonHasar:{kaynak, zaman}, model:null (karakter modülü koyar), g:{} (modüllerin özel alanları: s.g.<modül>) }
w = { id (§6), sarjor, nadir 0..3, eklenti:{ namlu?, nisangah?, sarjor?, kabza? }, isi:0, _ (silah modülünün özel durumu) }
```
Göz konumu: `G.m.hasar.goz(s, hedefVec)`. Bakış yönü: `G.m.hasar.bakis(s, hedefVec)` (yon+egim → birim vektör).

### Olaylar (ad → veri)
`durum {yeni,eski}` · `mac:basla mac` · `mac:bitir {kazanan, sira, neden}` · `ates {s, w, veri, cikis:Vector3, yon:Vector3, susturuculu}` · `vurus {nokta, normal, malzeme, w, delindi}` (dünyaya isabet) ·
`isabet {hedef, kaynak, miktar, bolge:'kafa'|'govde'|'uzuv', nokta, yon, zirh (bool: plakaya geldi), zirhKirildi, oldu, silah}` (hasar uygulandıktan sonra, her istemcide) · `olum {kurban, katil, silah, kafa, nokta}` ·
`patlama {nokta, yaricap, tur:'parca'|'roket'|'arac'|'flas'|'sis', kaynak}` · `adim {s, malzeme, hiz}` · `sarjor {s, asama:'cikar'|'tak'|'kur'|'bitti'}` · `silah:degis {s}` · `bos {s}` (boş tetik) ·
`al {s, esya}` · `birak {s, esya}` · `sandik {s, sandik}` · `cember {asama, merkez:{x,z}, yaricap, yeniMerkez, yeniYaricap, bekle, daral}` · `ping {s, nokta, tur:'yer'|'dusman'|'esya'}` ·
`bildirim {metin, tur:'bilgi'|'uyari'|'odul'}` · `oldurme:akisi {katil, kurban, silah, kafa}` · `ayar {ad, deger}` · `para {s, miktar}` · `sozlesme {tur, asama, ...}` · `inis {s}` · `atla {s}` · `iyiles {s, tur}` · `plaka {s}`.

## 5. Modüller (kurulum ve güncelleme sırası bu listedir; `js/moduller.js`)
Her satır: dosya — sorumluluk — API. API adları SABİT.

**Temel**
1. `ayar.js` — ayar deposu (localStorage `soncember:ayar`). `deger {hassasiyet, nisanHassasiyet, tersY, fov (bilgisayar 90), ses, muzik, kalite:'oto'|0..3, kan:true, titresim, otoAtes (mobil), tuslar{}, ad}`, `yaz(ad,v)` → olay `ayar`. Dinamik kalite (FPS düşerse `G.kalite` indir).
2. `girdi.js` — klavye/fare (işaretçi kilidi) + oyun kumandası → eylemler. `eylem(ad)`→bool (basılı), `basildi(ad)`→bool (bu kare), `eksen` `{x,z}` (hareket −1..1), `bakis` `{dx,dy}` (bu karenin dönüşü, rad; hassasiyet uygulanmış), `sanal(ad, deger)` (dokunmatik/test yazar), `kilitle()`, `serbest()`.
   Eylemler: `ates nisan doldur zipla comel kos egilSol egilSag etkilesim silah1 silah2 silahSonraki yumruk bomba bombaDegis plaka iyiles ping harita envanter skor duraklat aracKorna`.
   Varsayılan: WASD, fare, sol=ates, sağ=nisan, R, Boşluk, C/Ctrl, Shift, Q/E, F, 1/2, tekerlek, V, G, 5, 4, H(=iyileş), orta tık=ping, M, Tab, Esc.
3. `doku.js` — kodla doku üretimi. `al(ad, {tekrar})` → `{map, normalMap, roughnessMap}` (önbellekli). Adlar: `beton sivali tugla metal pasliMetal ahsap asfalt toprak cim kum kaya kiremit cam kumas kamuflaj boyaliMetal oluklu karo kontrplak`.
4. `malzeme.js` — paylaşılan malzemeler. `al(ad, {renk, puruz, metal})` → MeshStandardMaterial (önbellekli; ad = doku adı ya da `duz`), `isikli(renk, guc)`, `cam()`.
5. `harita.js` — harita PLANI (saf veri, THREE'siz; Node'da da çalışır; tohum sabit). `boyut 1024`, `bolgeler [{id, ad, x, z, r, tur}]`, `binalar [{id, tip, x, z, donY, gx, gz, kat, bolge}]` (tip: `ev evBuyuk dukkan apartman depo hangar kule kulube ahir fabrika ofis kisla fener garaj`),
   `yollar [{noktalar:[[x,z],...], gen, tur:'asfalt'|'toprak'}]`, `duzlukler [{x,z,r,y}]`, `ikmalNoktalari [{x,z}]`, `aracNoktalari [{x,z,donY,tip}]`, `bolgeBul(x,z)`→bolge|null, `yolUzakligi(x,z)`, `adaMaskesi(x,z)` 0..1.
6. `arazi.js` — yükseklik alanı + arazi ağı (kaplama karışımlı gölgelendirici: çim/toprak/kaya/kum/asfalt yol). `yukseklik(x,z)`, `normal(x,z,hedef)`, `malzeme(x,z)`→`'cim'|'toprak'|'kum'|'kaya'|'asfalt'|'su'`, `egim(x,z)`. Binaların altı düzdür (`harita.duzlukler`).
7. `fizik.js` — statik çarpışma dünyası (uzamsal ızgara) + ışın + kapsül hareketi.
   `kutuEkle({x,y,z, gx,gy,gz, donY=0, malzeme='beton', mermiGecer=false, kameraGecer=false, etiket})`→id (x,y,z MERKEZ, g* TAM boy) · `silindirEkle({x,y,z,r,h,malzeme})`→id (y TABAN) · `sil(id)` ·
   `isin(o, d, max=1000)`→`{mesafe, nokta, normal, malzeme, id, etiket}`|null (arazi + kutular + silindirler; savaşçılar HARİÇ; dönen nesne paylaşılır, sakla­yacaksan kopyala) · `gorus(a, b)`→bool ·
   `hareket(s, dt)` (s.pos/s.hiz/s.boy/s.yaricap ile kapsül kaydır; basamak ≤0.4; `s.yerde`, `s.zeminMalzeme` yazar; yerçekimini ÇAĞIRAN uygular) · `zemin(x, z, yUst=1e3)`→`{y, malzeme}` (yUst altındaki en üst yürünür yüzey) ·
   `bosMu(x,y,z,r,boy)` · `yakin(x,z,r,hedefDizi)`→ çarpıştırıcılar `{id,x,y,z,gx,gy,gz,donY,malzeme}` · `engel(x1,z1,x2,z2,y)`→bool (yürüme hattı kapalı mı; bot için) · `delme(malzeme)`→ kalınlık başına hasar çarpanı.
   Malzemeler: `beton tugla metal ahsap cam toprak cim kum kaya asfalt su kumas et`.
8. `parcacik.js` — parçacık + çıkartma (decal) havuzu (tek çizim çağrılı, GPU dostu).
   `yay({tur, nokta, yon, adet=8, hiz=3, sacilma=.5, omur=.6, boyut=.1, renk=0xffffff, yercekimi=0, suruklenme=0, buyume=0, katki=false})`; tur: `duman toz kivilcim kan alev kiymik su yaprak kovan`.
   `cikartma({tur, nokta, normal, boyut=.15, donus, omur=40, renk})`; tur: `delik kan kanGol yanik catlak`. `isikCak(nokta, renk, guc, sure)`. Sınırlı havuz; dolunca en eski silinir.
9. `gok.js` — gökyüzü, güneş, sis, ortam ışığı, gölge (oyuncuyu izleyen gölge kamerası), ortam haritası. `gunes` (DirectionalLight), `isik(nokta, renk, guc, sure)` (kısa ömürlü nokta ışık havuzu, en çok 2), `sisRengi`, `hava(ad)`.
10. `su.js` — deniz yüzeyi (gölgelendirici, köpük kıyı). `seviye 0`.
11. `efekt.js` — son işleme ve ekran efektleri: hafif bloom/vinyet/renk düzeni, hasar alınca kızarma, gaz içinde yeşil-sarı ton, flaş körlüğü, düşük canda soluklaşma. `ciz()` (çekirdek varsa bunu çağırır, yoksa `renderer.render`), `sarsinti(guc)`, `flas(sure)`, `ton(ad, guc)`.

**Dünya** (hepsi `kur`'da kurar; çarpıştırıcılarını `fizik`e ekler)
12. `yol.js` — yollar, köprü, kaldırım, çizgiler, iskele.
13. `bina.js` — bina kiti: `harita.binalar`daki `ev evBuyuk dukkan apartman kulube garaj` tiplerini kurar; İÇİNE GİRİLİR (kapı boşluğu, pencere, merdiven, kat, çatı, basit iç duvar/mobilya). Duvarlar kutu çarpıştırıcı.
    `ganimetNoktalari [{x,y,z, ic:true, bina}]`, `kapilar [{x,y,z,donY}]`, `kit` (duvar/pencere/kapı/merdiven üreten yardımcılar: `kit.duvar(...)`, `kit.kat(...)`, `kit.merdiven(...)`; `bina-ozel.js` kullanır), `siperler [{x,y,z}]`.
14. `bina-sanayi.js` — `depo hangar fabrika ofis` tipleri + sanayi/liman yapıları (vinç, silo, boru hattı). `ganimetNoktalari`, `siperler` (aynı biçim).
15. `bina-askeri.js` — `kisla kule ahir fener` tipleri + üs (nöbetçi kulesi, sığınak, radar, tel örgü), deniz feneri, çiftlik yapıları. `ganimetNoktalari`, `siperler`.
16. `esya.js` — siper olacak sokak eşyaları: konteyner, hurda araç, beton bariyer, kum torbası, palet, varil, çöp konteyneri, direk, çit, tabela. `siperler`, `variller` (patlayan varil: `hasar` üzerinden vurulunca patlar).
17. `doga.js` — ağaç (çam, kayın), çalı, kaya, ot (InstancedMesh; rüzgârda sallanır). Gövdeler silindir çarpıştırıcı; çalı `mermiGecer`.

**Savaşçı ve hareket**
18. `hasar.js` — hasar, zırh, ölüm, isabet kutuları. `ver({hedef, kaynak, miktar, bolge='govde', nokta, yon, silah, zirhDeler=false})` (hedef yerelse uygular; değilse `agOyun.hasarGonder`) · `uygula(h)` (ağdan gelen) ·
    `isinSavasci(o, d, max, haric)`→`{s, mesafe, bolge, nokta}`|null (kafa küresi, gövde, uzuv kapsülleri; duruşa göre) · `alan(nokta, yaricap, miktar, kaynak, silah)` (patlama; görüş hattı ve mesafe azalması) ·
    `goz(s, hedef)`, `bakis(s, hedef)` · `iyilestir(s, tur:'sargi'|'ilkyardim')` (süreli) · `plakaTak(s)` (süreli, 1 plaka = 50) · `oldur(s, katil, silah)` · `dogur(s, pos)` · `yeniSavasci({id, ad, tur, takim})`→s (varsayılan alanlarla).
    Zırh önce hasarı emer; kafa çarpanı silah verisinden. Olaylar: `isabet`, `olum`, `oldurme:akisi`.
19. `oyuncu.js` — YEREL oyuncu denetimi (`G.ben`): girdi → hareket (§1 Hareket), duruş, koşu/taktik koşu, kayma, zıplama, tırmanma, eğilme, yüzme, düşme hasarı; silah eylemlerini `silah` modülüne iletir; etkileşim (F) `ganimet`/`arac`/`ikmal`'a. `adim` olayı. `kilit` (bool: girdi kilitli).
20. `kamera.js` — birinci şahıs kamera (göz, eğilme, baş sallantısı, iniş esnemesi), FOV (koşuda +, ADS'de silah `zum`una göre −), geri tepme uygulaması `tepme(dikey, yatay)` (kamera yukarı kayar, ateş bitince kısmen döner), `sarsinti(guc)`,
    paraşüt/araçta üçüncü şahıs, ölünce `izle(s)` (katili/başkasını izleme), menüde harita üstü gezinme `menuKamerasi()`. `G.ben.yon/egim`'i `girdi.bakis`'tan O günceller.
21. `karakter.js` — savaşçı 3B modeli (parçalı, iskeletsiz hiyerarşi: gövde, kafa+kask, üst/alt kol, el, üst/alt bacak, bot, yelek, sırt çantası) + yönetici: her Savaşçıya model kurar (`s.model`), yereli gizler (gölgesi kalır), uzaktakileri seyrekleştirir.
    `olustur({takim, gorunus})`→`{kok, kemik:{kalca, govde, kafa, solOmuz, solDirsek, solEl, sagOmuz, sagDirsek, sagEl, solKalca, solDiz, solAyak, sagKalca, sagDiz, sagAyak}, silahYuvasi}`. En az 4 görünüş (kamuflaj/teçhizat farkı).
22. `karakter-anim.js` — kodla animasyon: bekle, yürü, koş, çömel, kay, zıpla/düş, nişan al, ateş tepmesi, sarjör değiştir, bomba at, paraşüt, serbest düşüş, yüz, araç sür, vurulma irkilmesi, ÖLÜM (yöne göre yığılma; yerde kalır). `uygula(s, model, dt)` (karakter.js çağırır). Silahı ele (`silahYuvasi`) oturtur.

**Silahlar**
23. `silah-veri.js` — silah, eklenti, mermi, bomba verisi (§6). `silahlar{id→veri}`, `eklentiler{id→veri}`, `nadirlik [{ad, renk}]`, `yeni(id, nadir)`→w, `mermiTuru(id)`.
24. `silah.js` — silah MANTIĞI (her yerel Savaşçı için: oyuncu ve bot): `tetik(s, basili)`, `doldur(s)`, `degistir(s, yuva)`, `nisan(s, acik)`, `yumruk(s)`, `hazirMi(s)`, `sacilma(s)`→rad (nişangâh için), `aktif(s)`→w.
    Atış: saçılma+geri tepme → ışın/mermi (hız, düşüş, uçuş süresi; yakın mesafede anlık) → `fizik.isin` ile `hasar.isinSavasci` karşılaştır → `hasar.ver` / olay `vurus`; delme. Olaylar `ates`, `sarjor`, `bos`, `silah:degis`. Uzak oyuncunun atışı için `gorselAtes(s, cikis, yon)`.
25. `silah-model.js` — silah 3B modelleri KAYIT DEFTERİ + ortak parça kiti + `tabanca` ve `hafifMakineli` sınıfı modeller. `kaydet(id, fn(eklenti)→Group)`, `olustur(id, eklenti)`→Group (yoksa gri yer tutucu), `kit` (namlu, ray, dipçik, kabza, sarjör, nişangâh üreten yardımcılar).
    Model sözleşmesi: namlu −Z'ye bakar, kabza (sağ el) orijinde, ölçü gerçek (m); adlandırılmış boş düğümler: `namluUcu`, `kovanCikis`, `nisanGoz` (ADS'de gözün geleceği nokta), `solEl`, `sarjor` (hareketli parça), `surgu`.
26. `silah-model-tufek.js` — `piyade` (hücum tüfekleri) ve `makineli` (hafif makineli tüfek) modelleri; `kaydet` ile ekler.
27. `silah-model-agir.js` — `pompali`, `keskin`, `nisanci`, `roket` modelleri + el bombaları + eklenti modelleri (susturucu, dürbünler, uzatılmış sarjör).
28. `silah-gorunum.js` — birinci şahıs silah görünümü (ayrı sahne/katman, ayrı FOV 60; kollar ve eldiven dahil): salınım, yürüme sallantısı, ADS hizalama (`nisanGoz` ekran ortasına), koşu duruşu, geri tepme, sürgü, kovan fırlatma,
    sarjör değiştirme / silah değiştirme / plaka takma / sargı / bomba atma animasyonları, namlu alevi. `ciz()` (efekt/çekirdek ana sahneden sonra çağırır), `namluUcu(hedefVec)` (dünya konumu; iz mermileri için).
29. `mermi-fx.js` — iz mermisi, namlu alevi (3. şahıs), malzemeye göre isabet efekti (toz, kıvılcım, kıymık, su sıçraması) + kurşun deliği çıkartması, kovan, yakından geçen mermi. Olay `ates`, `vurus` dinler.
30. `kan.js` — kan efektleri (§1): `isabet` olayında püskürme (yön = mermi yönü), arkadaki yüzeye sıçrama çıkartması (`fizik.isin`), ölümde `kanGol` (yavaş büyür), kafa vuruşunda daha güçlü; ekranda hasar lekesi `ekranLeke(guc, yon)`. `ayar.kan` kapalıysa toz/kıvılcımla değiştir.
31. `patlayici.js` — el bombaları (parça, sis, flaş) ve roket: atış yayı önizlemesi, sekme, fitil, patlama (`hasar.alan`, olay `patlama`, efekt, ışık, sarsıntı), sis bulutu (görüşü ve bot görüşünü keser: `sisVar(a,b)`), flaş körlüğü. `at(s, tur, guc)`, `roket(s, cikis, yon)`, `sisVar(a, b)`.

**Oyun kuralları**
32. `mod.js` — maç akışı ve kurallar: `br`, `catisma`, `poligon` (§1). Savaşçıları oluşturur (ben + botlar; çevrim içinde `agOyun` ile), takım atar, doğuş noktaları, kazanma koşulu, yeniden doğuş (catisma), sonuç (`G.macBitir`). `sira(s)`, `dusman(a, b)`→bool, `sagSayisi()`.
33. `ucak.js` — açılış: uçak modeli + rota (tohumdan), kapı ışığı, atlama (F), serbest düşüş (yönlendirme, hız 55 m/sn'ye kadar), paraşüt aç (otomatik ≤70 m / elle), süzülme, iniş (yuvarlanma yok, yumuşak). Botlar da atlar. `rota {a:{x,z}, b:{x,z}}`, `konum`, `atlat(s)`. Sonra İkmal Sandığı düşüşünde de kullanılır: `sandikAt(x,z)`.
34. `cember.js` — gaz çemberi: aşama tablosu (bekle/daral süreleri, yarıçap, saniyelik hasar), tohumdan merkezler, hasar (`hasar.ver`, zırhı deler), görsel (silindirik gaz duvarı gölgelendiricisi, içeride sis/ton), olay `cember`.
    `merkez {x,z}`, `yaricap`, `hedefMerkez`, `hedefYaricap`, `asama`, `kalan` (sn), `disinda(x,z)`→bool, `guvenliNokta(hedefVec)`.
35. `ganimet.js` — ganimet mantığı: yer ganimeti (bina `ganimetNoktalari` + açık alan), sandıklar (aç: F), nadirlik dağılımı, alma (F / üstünden geçince mermi-para otomatik), silah takası, yere bırakma, ölenin eşyaları (kutu). 
    `yakin(pos, r)`→esya[], `al(s, esya)`, `birak(s, ne)`, `sandikAc(s, sandik)`, `esyalar[]`, `sandiklar[]`. esya: `{id, tur:'silah'|'mermi'|'plaka'|'sargi'|'ilkyardim'|'bomba'|'para'|'eklenti', alt (silah id / mermi türü…), adet, w?, pos, nadir}`.
36. `ganimet-model.js` — yerdeki eşya ve sandık modelleri (nadirliğe göre ışıltı/renk), ölü kutusu, ikmal sandığı; `InstancedMesh` + yakındakilere ayrıntı. `guncelleListe(esyalar, sandiklar)` ya da olayları dinler.
37. `arac.js` — sürülebilir araçlar: ATV (2 kişi) ve kamyonet (4). Basit ama oturaklı fizik (süspansiyon ışınları, direksiyon, el freni, arazide zıplama), bin/in (F), hasar, yanma ve patlama, çarpınca savaşçıya hasar. `araclar[]`, `bin(s, a)`, `in(s)`.
38. `arac-model.js` — ATV ve kamyonet modelleri (dönen tekerlek, direksiyon, far), hasar görünümü. `olustur(tip)`→`{kok, tekerler[], direksiyon}`.
39. `ikmal.js` — İkmal Noktası (satın alma): model + arayüz; ürünler (plaka paketi, mermi, sargı, silah sandığı, İHA taraması 12 sn düşmanları haritada gösterir, ikmal sandığı çağır). `noktalar[]`, `ac(s)`, `satinAl(s, urun)`.
40. `sozlesme.js` — Sözleşmeler (§1): haritada tablet modeli, F ile al; `av`, `kesif`, `toplama`; ödül para + ganimet. Olay `sozlesme`. `aktif`, `noktalar[]`.

**Botlar**
41. `bot-nav.js` — bot yol bulma: seyrek yürüme ızgarası/yol ağı (`fizik.engel`, arazi eğimi, su), A*, yol yumuşatma, kapıdan binaya giriş. `yol(a, b)`→`[{x,z}]`, `rastgeleNokta(merkez, r)`, `siper(pos, tehditPos)`→nokta|null, `yurunur(x,z)`.
42. `bot.js` — bot beyni (durum makinesi): atla/in → ganimet topla → çembere dön → devriye/pusu → çatış (siper al, yan dolan, geri çekil, plaka tak, iyileş) → kovala. Zorluk 0..2. Uzak botlar seyrek güncellenir. Botlar hareket için `fizik.hareket`, silah için `silah` kullanır; hile yok (aynı silah kuralları).
    `ekle(s)`, `cikar(s)`.
43. `bot-savas.js` — bot algısı ve nişanı: görüş konisi + `fizik.gorus` + sis, işitme (`ates`, `adim` olayları), tepki süresi, nişan hatası (mesafe/hareket/zorluk), patlamalı atış, önleme, bomba kullanma kararı. `algi(s)`→`{hedef, sonGorulen, tehditler[]}`, `nisanAl(s, hedef, dt)`, `atesKarari(s, hedef)`.

**Arayüz**
44. `hud.js` — oyun içi gösterge: can + zırh plakaları, mermi/sarjör, silah adı ve nadirlik, dinamik nişangâh (`silah.sacilma`), vuruş işareti (kafa/zırh/öldürme farklı), hasar yönü, hasar sayıları, öldürme akışı, sağ kalan/öldürme, pusula şeridi, etkileşim ipucu `ipucu(metin)`, bildirimler, gaz sayacı, plaka/sargı ilerleme halkası, düşük can.
45. `harita-ui.js` — küçük harita (dönen, köşede) + büyük harita (M): arazi resmi (arazi+yol+binalardan bir kez çizilir), çember (şimdiki ve sonraki), uçak rotası, takım, işaretler, İHA noktaları; büyük haritada tıkla = işaret. İşaret (ping) sistemi 3B dünya imleci dahil.
46. `envanter-ui.js` — envanter (Tab): iki silah + eklentiler, mermi, plaka, sargı, bombalar, para; bırakma; yerdeki yakın eşya listesi ve alma ipucu, silah karşılaştırma. Dokunmatiğe uygun.
47. `menu.js` — ana menü (arka planda ada üstünde gezen kamera), mod seçimi, zorluk, bot sayısı, ayarlar ekranı (`ayar`), tuş atama, nasıl oynanır, duraklatma menüsü, yükleme ekranı, sonuç ekranı (sıra, öldürme, hasar, süre, XP). Çevrim içi düğmesi `agUi.ac()`.
48. `dokunmatik.js` — telefon denetimi: sol sanal çubuk (koşu için ileri it), sağda bakış alanı, ateş (sürükleyerek nişan), ADS, zıpla, çömel/kay, doldur, silah değiştir, bomba, plaka, iyileş, etkileşim, harita, envanter; isteğe bağlı otomatik ateş; `girdi.sanal` yazar. Yatay ekran zorunlu uyarısı.
49. `ilerleme.js` — profil (localStorage `soncember:profil`): XP, seviye, toplam istatistik, maç geçmişi, açılan görünüşler; maç sonu XP hesabı. `profil`, `macSonu(sonuc)`.

**Ses**
50. `ses.js` — ses motoru (WebAudio): ana/efekt/müzik kanalları, 3B konumlu kaynak havuzu (mesafe azalması, duvar arkası boğukluk `fizik.gorus`), yankı (iç mekân/dış), sınırlayıcı. `cal(ad, {nokta, ses=1, perde=1, s})`, `tanimla(ad, uretici(ctx)→AudioBuffer | fn)`, `dongu(ad, sec)`→`{durdur, ayar}`, `ctx`, `dinleyici`. İlk dokunuşta açılır; `?sessiz`.
51. `ses-silah.js` — sentezlenmiş silah sesleri (her silah sınıfı ayrı karakter: patlama + mekanik + kuyruk; uzakta gecikmeli ve boğuk; susturuculu), sarjör/sürgü sesleri, boş tetik, mermi vızıltısı, isabet (et, zırh kırılması, kafa), patlamalar. `ses.tanimla` ile ekler; olayları dinler.
52. `ses-ortam.js` — adım (malzemeye göre), iniş, kayma, kumaş, rüzgâr/deniz/kuş ortamı, uçak motoru, paraşüt, gaz uğultusu, araç motoru, arayüz sesleri, kısa müzik (menü, son çember gerilimi, zafer).

**Çevrim içi**
53. `ag.js` — taşıma: herkese açık MQTT sunucuları üzerinden oda (WSS; `ayceken/js/oda.js` ve `vizor/js/oda.js` uyarlanır; paketler AES-GCM, oda kodu 6 hane). `baglan(kod, ad)`→Promise, `ayril()`, `gonder(tur, veri, {guvenilir})`, `on(tur, fn)`, `uyeler[]`, `benId`, `evSahibi` (en küçük id; ayrılırsa devir), `bagli`.
54. `ag-oyun.js` — oyun eşitlemesi: yerel oyuncu durumu 12 Hz yayın + uzak oyuncularda ara değerleme (`tur:'uzak'` Savaşçı), ateş/isabet/ölüm/bomba olayları, `hasarGonder(h)`, ev sahibi botları ve ganimeti/çemberi/uçağı yönetir ve yayar (tohum ortak), geç katılana durum, ev sahibi devri.
    En çok 8 insan; kalan yerler bot. `hasarGonder(h)`, `olayGonder(ad, veri)`.
55. `ag-ui.js` — çevrim içi ekranları: oda kur/katıl, davet bağlantısı (`?oda=KOD`), oyuncu listesi, hazır, mod seçimi (ev sahibi), bağlantı durumu, oyun içi kopma bildirimi. `ac()`.

**Araçlar** (`arac/`, modül değil)
- `arac/foto.cjs` — `node son-cember/arac/foto.cjs "<sorgu>" <çıktı.png> [--t sn] [--js "kod"] [--telefon] [--boy 1280x720] [--arayuzsuz]`: sunucusuz (Playwright istek yakalama), `?test&dur&sessiz&<sorgu>` ile açar, `G.adim` ile ilerletir, `--js` çalıştırır (G ve `adim(sn)` kullanılabilir; dönüş yazdırılır), hataları ve çizim/üçgen sayısını yazar, ekran görüntüsü alır. Aynı anda en çok 3 tarayıcı (kilit).
- `arac/tam-test.cjs` — baştan sona maç (botlar oynar, yerel oyuncu da bot beyniyle), hata/NaN/sıkışma denetimi. `arac/oda-test.cjs` — yerel MQTT (aedes) ile iki istemci.

## 6. Silahlar (uydurma adlar; gerçek marka/model adı YOK)
Sınıf · id · ad · mermi · sarjör · atış/dk · gövde hasarı · kafa× · mermi hızı m/sn · not
- tabanca · `tb_kirlangic` Kırlangıç-9 · hafif · 15 · 400 (yarı oto) · 24 · 1.6 · 380
- tabanca · `tb_bozkurt` Bozdoğan .50 · agir · 7 · 180 · 52 · 1.8 · 420
- hafifMakineli · `hm_ari` Arı-45 · hafif · 30 · 900 · 19 · 1.4 · 400 · yakın mesafe
- hafifMakineli · `hm_poyraz` Poyraz MK2 · hafif · 32 · 750 · 22 · 1.4 · 430
- piyade · `pt_kaya` Kaya-556 · orta · 30 · 720 · 26 · 1.5 · 780 · dengeli
- piyade · `pt_bora` Bora-762 · orta · 30 · 600 · 33 · 1.5 · 720 · sert tepme
- piyade · `pt_simsek` Şimşek-B · orta · 30 · 3'lü atım 950 · 28 · 1.6 · 800
- makineli · `mk_cekic` Çekiç-100 · orta · 100 · 650 · 27 · 1.4 · 760 · ağır, yavaş ADS
- pompali · `pm_gurz` Gürz-12 · sacma · 6 · 70 · 8×14 · 1.2 · 350 · pompalı
- pompali · `pm_firtina` Fırtına-S · sacma · 8 · 220 (yarı oto) · 8×10 · 1.2 · 350
- nisanci · `ns_sahin` Şahin-M · agir · 12 · 260 (yarı oto) · 58 · 1.9 · 850 · 4× dürbün
- keskin · `ks_kartal` Kartal-338 · agir · 5 · 45 (sürgülü) · 115 · 2.6 · 920 · 8× dürbün, cam parlaması
- roket · `rk_ejder` Ejder-1 · roket · 1 · — · 140 alan (r 6) · — · 70
Eklentiler: `namlu`: susturucu, alev gizleyen · `nisangah`: kırmızı nokta, 2.5×, 4×, 8× · `sarjor`: uzatılmış · `kabza`: ön kabza (tepme −). Nadirlik 0 sıradan (gri) · 1 nadir (mavi) · 2 destansı (mor) · 3 efsane (amber): yüksek nadirlik = hazır eklenti.
Zırh plakası 50 can; 3 yuva. Sargı +25 can (3 sn), ilk yardım tam can (6 sn), plaka takma 1.8 sn. Tam zırhlı savaşçı = 250 etkili can → öldürme süresi piyade tüfeğiyle ~0.8–1.1 sn.

## 7. Çalışma kuralları (bütün ajanlar)
- Yalnızca KENDİ dosyalarını yaz. Git komutu ÇALIŞTIRMA (commit/checkout/stash yok); birleştirici yapar.
- Bitirmeden önce oyunun içinde dene: `node son-cember/arac/foto.cjs "..." /tmp/.../x.png` ile ekran görüntüsü al, GÖRÜNTÜYE BAK, hataları oku. Başka modülün hatası seni durdurmasın (`yalniz=` ile daralt ya da yok say), kendi hatan kalmasın.
- Aynı anda başka ajanlar da çalışıyor: bir dosya yoksa ya da yarımsa bekleme, `G.m.x?.` ile koru ve devam et.
- İş bitince `son-cember/notlar/<modül>.md` yaz (≤25 satır): ne yaptın, API'ye eklediklerin, bildiğin eksikler, başka modülden İSTEKLERİN (hangi modül, ne).
- Kod: yalın ES2020 modül, derleme yok, bağımlılık yok (three dışında). Türkçe adlar ASCII (ş→s, ı→i). Kısa açıklama yorumları Türkçe. Dosya başına ≤~900 satır; aşarsa alt dosyaya böl.
- Telefon Safari'sinde çalışmalı: `?.`/`??` serbest; üst düzey `await`, `structuredClone`, regex lookbehind yok. WebGL2 var say.

## 8. Açıklamalar (temel birleştirme sonrası; ad ve imza DEĞİŞMEDİ, yalnız belirsiz yerlerin tek yorumu)
Temel katman (çekirdek, ayar, girdi, doku, malzeme, harita, arazi, fizik, parçacık, hasar, silah-veri) birlikte denendi. Ayrıntı ve örnek koordinatlar: `notlar/temel-birlestirme.md`; her modülün ek API'si kendi notunda.
- **Açılar hep RADYAN** (silah verisindeki saçılma/tepme, `arazi.egim`, `basla=x,z,yon`). `yon` 0 = −z'ye bakar, + sola: ileri vektörü `(−sin yon, 0, −cos yon)`, sağ `(cos yon, 0, −sin yon)`.
- **girdi:** `eksen.x` + sağ, `eksen.z` **−1 = ileri** (dünya z'si gibi); karışmasın diye `eksen.ileri` (+1 ileri) ve `eksen.sag` kullanın. `bakis.dx/dy` doğrudan EKLENİR: `s.yon += dx; s.egim += dy` (hassasiyet, tersY, FOV oranı uygulanmış; başka çarpan yok).
  Değerler kare boyunca sabittir, kimse sıfırlamaz. Testte: `girdi.sanal('ileri'|'ates'|…, true/false)`, `sanal('eksenX'|'eksenZ'|'bakisX'|'bakisY', v)`.
- **hasar.ver:** `miktar` = GÖVDE hasarı (mesafe azalması uygulanmış). Kafa/uzuv çarpanını `hasar` uygular (kafa× silah verisinden); çağıran çarpmaz (çarptıysa `carpansiz:true`). `silah` = id ya da `w`. `isabet` olay nesnesi havuzdandır: saklayacaksan kopyala.
  Süreli işlerde (`iyiles`, `plaka` olayları) `asama:'basla'|'bitti'|'iptal'` alanı vardır; sonucu yalnız `'bitti'`de say.
- **silahVeri.mermiTuru(id)** nesne döner (`{id, ad, yigin, azami, renk}`); `s.env.mermi[mermiTuru(w.id)]` çalışır, karşılaştırmada `.id` kullan. Eklentili gerçek değerler `silahVeri.etkin(w)`; mesafeye göre hasar `hasarAl(w, mesafe)`.
- **fizik:** `kutuEkle` x,y,z MERKEZ, g* TAM boy; `silindirEkle` y TABAN. `isin` varsayılan olarak `mermiGecer` nesneleri ATLAR ve deniz yüzeyini (`su`) görür; 4. parametre `{hepsi, kamera, su:false, haric:id}`. Dönen nesne paylaşılır.
  `hareket(s, dt)`: önce `s.hiz`'i yaz (yerçekimi dahil; yerdeyken `hiz.y ≤ 0`), sonra çağır; `s.g.fizik = {duvar, tavan, dik, inisHizi, basamak, zeminId, kayma}` yazar. Suyu fizik bilmez (`pos.y < 0` → yüzme `oyuncu`/`bot` işi).
- **harita.binalar:** `(x,z)` taban merkezi, `y` zemin kotu, `gx` cephe genişliği (yerel x), `gz` derinlik (yerel z), `donY` = three.js `rotation.y`. **Ön cephe (kapı) yerel +z**: dünyada `(sin donY, cos donY)` yönüne bakar. Ölçüler `harita.tipler[tip]`.
- **arazi:** `yukseklik` görünen ağla birebir, kaliteden bağımsız, `kur`'dan önce de çalışır. `egim` radyan. Deniz dibi negatiftir (`malzeme` → `'su'`: zemin < −0.12); su yüzeyi y = 0.
- **parcacik.yay / cikartma:** verilmeyen alan TÜRÜN kendi varsayılanını alır (`yay({tur:'kan', nokta, yon})` yeter). `ayar.kan === false` iken kan türleri toza döner, kan çıkartmaları atlanır (−1).
- **malzeme.al** önbelleklidir: dönen malzemeyi yerinde DEĞİŞTİRME (`.clone()`); birleştirilmiş/UV'siz geometri için `{dunya:true}`. Metreyle UV: `tekrar = uzunluk / doku.metre(ad)`.
- **Çekirdek:** `G.macBasla` sırası: `mod.macBasla` → (yoksa yedek `G.ben`) → öteki modüllerin `macBasla`'sı (o sırada `G.durum` hâlâ eski) → durum → olay `mac:basla`. `rastgele.alt(G.mac.tohum, 'modülAdı')` ile modüle özel üretici al (herkes aynı diziyi çekmesin).
  Çizim sayaçlarını sıfırlama (`renderer.info.reset()` yalnız `G.ciz`'de). `oyuncu` modülü yokken çekirdek yedeği `G.ben`'i `fizik.hareket` ile yürütür (WASD, koşu, zıplama); `kamera` yokken göz hizası kamera ve `girdi.bakis` ile dönüş. Modül gelince yedek kendiliğinden susar.
