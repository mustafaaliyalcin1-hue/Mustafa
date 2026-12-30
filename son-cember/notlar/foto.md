# foto (arac/foto.cjs, arac/BENIOKU.md)

**Ne yapar.** Sunucusuz (Playwright istek yakalama, `https://yerel.test/`) oyunu `?test&dur&sessiz&<sorgu>` ile açar, `SC.hazir` bekler,
`G.adim(1/60, n)` ile ilerletir, `--js` çalıştırır, `G.ciz()` ile çizip resmi kaydeder. En çok 3 tarayıcı (`/tmp/son-cember-kilit`, ölen sürecin kilidi geri alınır).
Kullanım ve örnekler: `arac/BENIOKU.md`.

**Çıktı.** eksik modül/stil dosyaları · konsol hataları · `[G.hatalar]` (modül.yer: ileti ×tekrar @yığın) · içe aktarılamayan modülde `[sözdizimi] dosya:satır`
(Node `--check` ile) · tek satır JSON: `hazir cizim ucgen geo doku durum kare zaman kalite mobil oyuncu ben mac savasci moduller bozukModul hataSayisi` ·
`dönüş:` (--js) · §2 bütçesi aşılırsa `BÜTÇE AŞIMI`. Çıkış kodu 0/1/2 (2 = hazır olmadı; yine de ekran görüntüsü alır, takılan modülü `G.kurulan`dan yazar).

**Sözleşmeye ekler.** `--kam "x,y,z,bx,by,bz"` (+ `--fov`, `--ham`): serbest kamera; `G.m.kamera.gec/guncelle` ve `G.m.silahGorunum.ciz/gec` o süreçte susturulur,
`#arayuz` gizlenir, `G.ben.model(.kok)` görünür yapılır, resim tuvalden okunur. `--dikey`, `--sayfa`, `--kok`, `--sure`, `--hazir`. `--js` içinde `THREE` de var.
Dosyası olmayan modülün "yüklenemedi" kaydı ve çekirdeğin `[SC] ...` konsol yinelemesi hata sayılmaz.

**Nasıl denendi.** Gerçek çekirdekle (index.html + cekirdek/main/moduller; o an hiçbir modül yoktu): birinci şahıs, `--kam`, `--telefon` çekimleri alındı, resimlere bakıldı.
Kopya kökte sahte kamera/karakter/silah-gorunum/bozuk modüllerle: hata dökümü, sözdizimi satırı, `--kam`'da silahın gizlenip gövdenin görünmesi doğrulandı.

**Bilinen eksikler.**
- Gerçek `efekt`, `kamera`, `karakter`, `silahGorunum` modülleriyle `--kam` denenemedi (henüz yazılmamışlardı). Efekt kamerayı ezerse araç sahneyi doğrudan çizer
  ve `[kamNot]` yazar; karakter modülü yereli `layers` ile gizliyorsa gövde `--kam`'da görünmeyebilir.
- Gölge/sis oyuncuyu izlediği için `--kam` ile oyuncudan çok uzağa bakınca gölge olmayabilir (`basla=` ile oyuncuyu oraya koy).
- Yazılım çizici: FPS ölçülmez; ağır sahnede açılış uzun sürebilir (`--hazir`, `--sure`).

**İstekler.**
- `karakter`: yerel oyuncuyu `model.kok.visible=false` yerine her karede `gec` içinde gizliyorsan `G.fotoKam` (araç `--kam`'da true yazar) iken gizleme.
- `efekt` / `silah-gorunum`: `ciz()` içinde `G.kamera`'nın konumunu değiştirme (kamera yalnız `kamera.gec`'te yazılsın).
