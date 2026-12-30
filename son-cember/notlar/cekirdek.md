# cekirdek (index.html, css/temel.css, js/cekirdek.js, js/main.js, js/moduller.js)

**Yapılan.** §4 Çekirdek'in tamamı: `G`, `olay`, `rastgele` (mulberry32), durum makinesi, 55 modüllük yükleyici, maç yaşam döngüsü, döngü (dt ≤ 0.05), `G.adim`/`G.ciz`, URL parametreleri, yükleme ekranı, renderer (antialias, sRGB, ACES, PCFSoft gölge), boyut, sekme gizlenince duraklama.
- Yükleme: bütün dosyalar koşut `import()`, sonra §5 sırasıyla `await kur()` (45 sn sınır). Hata → `G.hatalar` `{modul, yer, mesaj, yigin, sayi}`; aynı hata bir kez yazılır, sonra `sayi` artar. `G.modulDurum[ad]`: `tamam|yok|hata|sure`.
- `G.macBasla(secenek)` sırası: `G.mac` kur → `mod.macBasla` (savaşçıları kursun diye ÖNCE) → `G.ben` yoksa yedek savaşçı → öteki modüllerin `macBasla`'sı (§5 sırası) → durum `ucak` (br + `ucak` modülü var + ucaksiz değil) ya da `oyun` → olay `mac:basla`.
  Modüllerin `macBasla`'sı çalışırken `G.durum` henüz ESKİ durumdur. Bir modül `macBasla` içinde durumu kendisi benzetim durumuna çekerse çekirdek dokunmaz.
- `G.macBitir(sonuc)`: modüllerin `macBitir`'i → durum `bitti` → olay `mac:bitir`. Maç sürerken `G.durumAyarla('menu')` maçı `neden:'cikis'` ile kapatır.
- Çizim: `efekt.ciz()` (hata verirse o kare `renderer.render`), sonra `silahGorunum.ciz()`; `renderer.info.autoReset = false`, sayaç `G.ciz` başında sıfırlanır (`G.cizimBilgi {cagri, ucgen}` bütün geçişlerin toplamı).

**API'ye eklenenler (sözleşmede yok).**
- `G.url` (çözülmüş parametreler: `test, oyna, ucaksiz, basla{x,z,yon}, bot, zorluk, tohum, sessiz, kalite, dur, yalniz[], oda, mqtt, ham`), `G.hata(modul, yer, e)`, `G.gen/G.yuk/G.pikselOrani`, `G.fps`, `G.THREE`, `G.olay`.
- Olaylar: `boyut {gen, yuk, oran}` (son işleme hedefleri bununla boyutlansın), `kalite {yeni, eski}` (`G.kalite = n` yazınca), `yukleme {metin, oran}`, `savasci:ekle {s}`, `savasci:cikar {s}`, `duraklat {acik, neden}`, `gizlendi {gizli}`, `hazir`.
- `G.savasciCikar(s|id)`, `G.asgariSavasci({id, ad, tur, takim})` (§4 alanlarının tamamı), `G.benzetimde()`, `olay.bir(ad, fn)`; `olay.on` kapatma işlevi döndürür.
- `rastgele.alt(tohum, 'etiket')`: aynı maç tohumundan modüle özel bağımsız üretici (herkes `rastgele(G.mac.tohum)` kullanırsa aynı diziyi çeker). `rastgele` yazı tohumu da alır.
- `G.mac` ek alanları: `ucaksiz`, `basla` (URL'den ya da seçenekten), `bitti`, `sonuc`. Varsayılan `botSayisi`: br 29 (telefon 19), catisma 11, poligon 0.
- URL ekleri: `?test&menu` (testte menüde kal; yalın `?test` doğrudan `br` başlatır), `?mobil` / `?mobil=0`. `basla=` verilirse `ucaksiz` sayılır.

**Yedekler (ilgili modül yokken).** `gok` yoksa sis rengi + iki ışık; `arazi` yoksa 10 m karolu düz zemin; `kamera` yoksa göz hizası kamera; `menu` yoksa üç düğmeli başlat paneli (`#yedek-menu`); `mod` yoksa yalnız `G.ben` (`hasar.yeniSavasci` ya da `G.asgariSavasci`).

**Bilinen eksikler.** Yedekte oyuncu hareketi yok (`oyuncu` modülü yoksa savaşçı durur). FPS'e göre dinamik kalite `ayar` modülünün işi (`G.fps` hazır).

**İstekler.**
- Herkes: çekirdeği yalnız `'./cekirdek.js'` diye, sorgu eki olmadan içe aktar.
- `efekt` / `silah-gorunum`: `renderer.info.reset()` çağırma, `autoReset`'i açma; `silahGorunum.ciz` rengi silmeden (yalnız derinlik) çizmeli. `efekt` olay `boyut`'u dinlesin.
- `ayar`: `kur`'da `deger`'i doldur (çekirdek `G.ayar = ayar.deger` bağlar); `?kalite` yoksa `G.kalite`'yi sen yaz.
- `menu`: sekme gizlenince çekirdek çevrim dışı maçta `G.duraklat = true` yapar ve `duraklat` olayı yayar; duraklatma menüsünü göster, devamda `G.duraklat = false` yaz (menü yoksa çekirdek kendisi sürdürür).
- `mod`: `macBasla`'da `G.ben`'i ata + `G.savasciEkle`; `mac.basla` ve `mac.ucaksiz`'e uy.
