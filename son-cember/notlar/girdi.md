# girdi + ayar (js/girdi.js, js/ayar.js, ortak veri js/girdi-tuslar.js)

**girdi.** Olaylar yalnız biriktirilir; karenin ilk `guncelle`/`gec` çağrısında bir kez tüketilir (`G.kare` ile). Kare boyunca değerler sabit, kimsenin sıfırlaması gerekmez.
- YÖN KURALI: `eksen.x` +sağ; `eksen.z` **−1 ileri** (+geri). Karışmasın diye `eksen.ileri` (+1 ileri) ve `eksen.sag` da var. Boy ≤ 1.
- `bakis.dx` = `s.yon`'a EKLENECEK açı (fare sağa → negatif), `bakis.dy` = `s.egim`'e EKLENECEK açı (yukarı +, tersY uygulanmış).
  Hassasiyet + nişan hassasiyeti + görüş açısı oranı (`G.kamera.fov / ayar.fov`, dürbünde kendiliğinden yavaşlar) uygulanmış: kamera yalnız `yon += dx; egim += dy` yapar.
- Ekler: `birakildi(ad)`, `analog(ad)` 0..1 (kumanda tetiği; araç gazı için), `vur(ad)` (tek karelik kenar), `sanalBakis(px, py)` (dokunmatik: piksel; hassasiyet uygulanır),
  `sanal('eksenX'|'eksenZ'|'bakisX'|'bakisY'|'tekerlek', v)`, `tekerlek`, `kilitli`, `cihaz` ('klavye'|'kumanda'|'dokunmatik'), `ipucu(eylem)` (HUD için tuş adı, cihaza göre),
  `tusAdi(kod)`, `atama(eylem)`, `sonrakiTus()`→Promise<kod|null> (tuş atama ekranı), `titre(guc, sure)`, `birak()`, `EYLEM_ADLARI`. Ek eylemler: `ileri geri sol sag`.
- Olaylar: `girdi:kilit {kilitli}`, `girdi:cihaz {cihaz}`.
- İşaretçi kilidi: `kilitle()` (G.test/mobilde hiçbir şey yapmaz; ham fare denenir, yoksa düz kilit). Oyunda tuvale tıklayınca kendisi kilitler (o tık ateş sayılmaz).
  Kilit kullanıcı tarafından bırakılırsa (Esc tarayıcıda bize gelmez / pencere değişti) `duraklat` eylemi bir kez basılmış sayılır. `serbest()` ile bırakmak duraklatma üretmez.
  Durum `menu`/`bitti` olunca imleç kendiliğinden bırakılır. Fare tuşları yalnız kilitliyken (ya da G.test) sayılır.
- Kumanda (standart): sol çubuk hareket, sağ çubuk bakış (üstel eğri + sona dayanınca ivme), R2 ateş, L2 nişan, A zıpla, B çömel, X kısa=doldur / uzun=etkileşim,
  Y kısa=silah / uzun=plaka, L1 ping, R1 bomba, L3 koş (çubuk bırakılana kadar), R3 yumruk, yön tuşları iyileş/bomba türü/eğil, Select harita (uzun: envanter), Start duraklat.
  Hafif nişan yavaşlatması yalnız kumandada (`ayar.nisanYardimi`; nişanı çekmez, görüş hattı ve sis denetlenir). Atamada `Kod:kisa` / `Kod:uzun` ekleri her kodda çalışır.
- Varsayılan `skor` = N, `aracKorna` = B, `duraklat` = Esc/P (sözleşmede tuşu yoktu).

**ayar.** `G.ayar === ayar.deger`. Ek alanlar: `kumandaHassasiyet`, `kumandaOlu`, `nisanYardimi`, `nisanTut`, `comelTut`, `fpsGoster`; `tuslar` = eylem → kod dizisi (tam tablo).
- `yaz(ad, v)` doğrular/sıkıştırır, 250 ms gecikmeli kaydeder, olay `ayar {ad, deger}`. Ekler: `oku`, `sifirla(ad?)`, `tusYaz(eylem, kodlar, cihaz?)` (çakışanı öteki eylemden siler), `tusSifirla()`, `fps`, `varsayilan`.
- Kalite: `?kalite=` oturum boyunca kazanır. `'oto'`: bilgisayar 2, mobil 1'den başlar (önceki oturumun sonucu hatırlanır); 1.5 sn'lik pencerelerle gerçek kare süresi ölçülür;
  46 FPS (mobil 27) altı iki pencere → düşür; ekran hızına yakın 12 sn → yükselt (mobil tavan 2); yükseltip hemen düşerse o kalite katlanarak yasaklanır. G.test / `?dur` / yüklemede ölçüm yok.

**Eksik / bilinen.** Ctrl+W tarayıcıda engellenemez (Ctrl basılıyken çıkış uyarısı konur); çömelme için C önerilir. Gerçek kumanda donanımıyla değil sahte Gamepad nesnesiyle denendi. FPS'e göre kalite gerçek GPU'da ölçülmedi (sahte saatle denendi).

**İstekler.** `kamera`: `yon += girdi.bakis.dx; egim += girdi.bakis.dy` (başka çarpan yok). `oyuncu`: `eksen.ileri/sag` kullan; `nisanTut`/`comelTut` ayarlarına uy. `menu`: tuş atamada `girdi.sonrakiTus()` + `ayar.tusYaz()`; oyuna dönüşte `girdi.kilitle()` (tıklama/tuş içinde).
`dokunmatik`: `sanal('eksenX/Z')`, `sanalBakis(px,py)`, düğmeler `sanal(ad,true/false)`. `hud`: ipucu için `girdi.ipucu('etkilesim')`. `main`: `G.fps`'i güncelleyen yoksa `ayar.fps` kullanılabilir.
