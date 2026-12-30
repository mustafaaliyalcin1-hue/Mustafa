# SON ÇEMBER · araçlar

## foto.cjs — oyundan ekran görüntüsü ve hızlı deneme
Sunucu gerekmez: Playwright istekleri yakalayıp dosyaları doğrudan `son-cember/` klasöründen verir. Oyunu `?test&dur&sessiz&<sorgu>` ile açar,
`G.hazir` olana kadar bekler, benzetimi `G.adim(1/60, n)` ile çizimsiz ilerletir, isterse kod çalıştırır, `G.ciz()` ile çizer ve resmi kaydeder.
Aynı anda en çok 3 tarayıcı açılır (`/tmp/son-cember-kilit`); fazlası sırasını bekler, o yüzden komutlar bazen geç başlar.

```
node son-cember/arac/foto.cjs "<sorgu>" [çıktı.png] [--t sn] [--js "kod"] [--kam "x,y,z,bakX,bakY,bakZ"] [--fov derece]
                              [--arayuzsuz] [--telefon | --dikey | --boy 1280x720] [--sayfa ad] [--ham] [--sure sn] [--hazir sn]
```

| Seçenek | Anlamı |
|---|---|
| `<sorgu>` | Sözleşme §4'teki URL parametreleri: `oyna=br\|catisma\|poligon`, `ucaksiz`, `basla=x,z,yon`, `bot=N`, `zorluk=`, `tohum=`, `kalite=`, `yalniz=a,b,c` |
| `çıktı.png` | Verilmezse yalnızca rapor yazılır (hata denetimi için hızlı) |
| `--t sn` | Benzetim kaç saniye ilerlesin (varsayılan 1; `--t 0` hiç ilerletmez) |
| `--js "kod"` | `--t`'den sonra sayfada çalışır. `G`, `adim(sn)`, `ciz()`, `THREE` hazır; `await` kullanılabilir; `return` edilen değer `dönüş:` satırında yazılır |
| `--kam "x,y,z,bx,by,bz"` | Serbest kamera: (x,y,z) konumundan (bx,by,bz) noktasına bakarak çeker. Birinci şahıs silahı ve arayüz gizlenir, yerel oyuncunun gövdesi görünür. Modeli/dünyayı dışarıdan görmek için |
| `--fov derece` | `--kam` ile görüş açısı (uzaktan çekimde 35–50 iyi durur) |
| `--ham` | `--kam` ile son işlemeyi atla (sahne doğrudan çizilir) |
| `--arayuzsuz` | `#arayuz` ve `#dokunmatik` gizlenir (birinci şahıs silahı kalır) |
| `--telefon` / `--dikey` | 844×390 / 390×844, dokunmatik, telefon tarayıcı kimliği |
| `--boy GxY` | Pencere boyu (varsayılan 1280×720) |
| `--sayfa ad` | `index.html` yerine başka sayfa (örn. bir önizleme sayfası) |

### Çıktı
```
eksik modül (2): arac ikmal                          ← henüz yazılmamış modül dosyaları (zararsız; "yüklenemedi" kaydı hata sayılmaz)
eksik stil: 40 (zararsız)
[sözdizimi] js/hud.js:120  SyntaxError: ...          ← içe aktarılamayan modülde hatanın yeri (Node ile bulunur)
[hata] ...  @js/silah.js:120                         ← tarayıcı konsolundaki hata/uyarılar
[sayfa hatası] TypeError: ...                        ← yakalanmamış hatalar
[G.hatalar] bina.kur: x is not defined  ×3  @...     ← oyunun hata defteri: modül.yer: ileti ×tekrar @yığının ilk iki satırı
{"hazir":true,"cizim":212,"ucgen":640311,"geo":310,"doku":58,"durum":"oyun","kare":3,"zaman":2,"kalite":2,"mobil":false,
 "oyuncu":[0,12.4,40],"ben":{"can":100,"zirh":0,"canli":true,"durus":"ayakta","yon":0,"egim":0,"yerde":true},
 "mac":{"mod":"br","sag":30,"tohum":7},"savasci":30,"moduller":49,"bozukModul":["kan:hata"],"hataSayisi":1}
dönüş: ...                                           ← --js'in döndürdüğü
BÜTÇE AŞIMI (§2): çizim 420/350, üçgen ...           ← yalnızca aşılırsa
foto /tmp/sc-kan/a.png
```
`bozukModul`: yüklenirken/kurulurken hata veren ya da 45 sn'de kurulamayan modüller (`G.modulDurum`). `hataSayisi` 0 değilse işin bitmemiştir.
`cizim`/`ucgen` son karedeki BÜTÜN geçişlerin toplamıdır (gölge + ana sahne + silah görünümü + son işleme). `oyuncu` = `G.ben.pos` (ayak).
Çıkış kodu: 0 tamam · 1 araç hatası · 2 oyun hazır olmadı / zaman aşımı (o durumda da ekran görüntüsü alınır; nerede takıldığı görünür).

### Örnekler
```bash
# Kasabada yerde başla, 2 sn ilerlet, birinci şahıs görüntü
node son-cember/arac/foto.cjs "oyna=br&ucaksiz&basla=0,40,0&bot=6" /tmp/sc-x/a.png --t 2

# Yalnızca kendi modülünü dene (çekirdek + sayılan modüller); başkasının hatası karışmaz
node son-cember/arac/foto.cjs "oyna=poligon&yalniz=ayar,doku,malzeme,arazi,fizik,gok,bina" /tmp/sc-bina/b.png

# Dünyayı dışarıdan gör: kasabaya 60 m yukarıdan bak
node son-cember/arac/foto.cjs "oyna=br&ucaksiz&bot=0" /tmp/sc-x/kus.png --kam "60,70,130,0,5,40" --fov 50

# Bir modele yakından bak (oyuncunun 3 m önünden, göz hizasında): önce konumu öğren, sonra kamerayı koy
node son-cember/arac/foto.cjs "oyna=poligon" --t 0 --js "return G.ben.pos.toArray()"
node son-cember/arac/foto.cjs "oyna=poligon" /tmp/sc-x/model.png --kam "2,1.6,-3,0,1,0" --fov 40

# Kod çalıştır: silah ver, 0.5 sn ateş et, sonucu yazdır
node son-cember/arac/foto.cjs "oyna=poligon" /tmp/sc-x/ates.png --js "
  const s = G.ben; s.silahlar[0] = G.m.silahVeri.yeni('pt_kaya', 2); s.aktif = 0;
  G.m.silah.tetik(s, true); adim(0.5); G.m.silah.tetik(s, false);
  return { sarjor: s.silahlar[0].sarjor, hatalar: G.hatalar.length };"

# Bir olayı tetikleyip efektine bak (kan): ilk botu oyuncunun önüne koy ve vur
node son-cember/arac/foto.cjs "oyna=br&ucaksiz&bot=1" /tmp/sc-kan/k.png --arayuzsuz --js "
  const b = G.savascilar.find(x => x !== G.ben); b.pos.copy(G.ben.pos); b.pos.z -= 4; adim(0.2);
  G.m.hasar.ver({ hedef: b, kaynak: G.ben, miktar: 40, bolge: 'govde', nokta: b.pos.clone().setY(b.pos.y + 1.2), yon: new THREE.Vector3(0, 0, -1) });
  adim(0.15);"

# Telefon görünümü (dokunmatik düzen) ve arayüzsüz temiz kare
node son-cember/arac/foto.cjs "oyna=br&ucaksiz" /tmp/sc-x/tel.png --telefon
node son-cember/arac/foto.cjs "oyna=br&ucaksiz" /tmp/sc-x/temiz.png --arayuzsuz

# Uzun benzetim, resimsiz: 60 sn maç, kalan savaşçı ve hata sayısı
node son-cember/arac/foto.cjs "oyna=br&bot=20&tohum=3" --t 60 --js "return { sag: G.mac.sag, hata: G.hatalar.length }"
```

### İpuçları
- Resme mutlaka BAK (Read aracıyla): hata yok diye görüntü doğru demek değildir.
- `--js` içinde girdi vermek için `G.m.girdi.sanal('ates', true)` gibi sanal eylemler kullan; sonra `adim(sn)`.
- Zamanla değişen bir efekti yakalamak için `adim()` ile küçük adımlar at (`adim(0.1)`), sonra çektir; `ciz()` araya kare çizer.
- `--kam` çekiminde kamera modülü susturulur ve birinci şahıs silahı çizilmez; kameraya bağlı gölge/sis oyuncunun çevresinde kalır,
  oyuncudan çok uzağa (yüzlerce metre) bakarken gölge görünmeyebilir. Uzak bir yere bakacaksan `basla=x,z,yon` ile oyuncuyu oraya koy.
- Geçici dosyalar `/tmp/sc-<modül>/` altına. Yazılım çizici (swiftshader) yavaştır: ilk açılış 20–60 sn sürebilir; FPS ölçümü bu araçla yapılmaz.
- Deneme için başka bir kök klasör: `--kok <klasör>` (içinde `index.html` + `vendor/`).
