# Ayçeken · künye

Tarayıcıda oynanan özgün 3B keşif oyunu. Derleme adımı yok: `index.html` doğrudan (bir web sunucusundan) açılır.

- Fikir, dünya, karakterler (Yosa, Dolun, Kabuk Nine, Kör Fener), adlar ve metinler bu oyun için yazıldı.
- Bütün 3B modeller, dokular, müzik ve sesler kodla üretilir; dışarıdan model, resim ya da ses dosyası yoktur.
- Kayıtlar yalnızca oyuncunun tarayıcısında durur (`ayceken:` öneki). Tek kişilik oyunda hiçbir bağlantı kurulmaz, hiçbir şey gönderilmez.

## Çevrim içi odalar

Oyunun kendi sunucusu yoktur. "Arkadaşlarla oyna" seçilince oyuncunun konumu, hareketi ve odadaki ilerleme, herkese açık MQTT sunucuları (EMQX, HiveMQ, Eclipse Mosquitto, Eclipse IoT) üzerinden odadakilere iletilir.

- Oda kodunu bilen herkes girebilir; bu sunucuların kendileri de paketleri ve bağlanan internet adresini görebilir.
- Gerçek ad, e-posta, serbest yazı, ses ya da görüntü gönderilmez. Adlar ve işaretler hazır listeden seçilir, kimlik her girişte yeniden üretilen rastgele sekiz karakterdir.
- Bu sunucular ücretsiz deneme hizmetleridir; ara sıra yavaşlayabilir ya da kapalı olabilirler. Oyun hepsine birden bağlanır, birinin açık olması yeter. Okul ve iş yeri ağları bu bağlantıları engelleyebilir.

## Üçüncü taraf parçalar

| Üçüncü taraf | Konum | Lisans |
|---|---|---|
| three.js r170 ve eklentileri (eklentilerde yalnızca import yolları göreli yapıldı) | `vendor/three/` | MIT (`vendor/three/LICENSE`) |
| Piazzolla yazı tipi | `fonts/piazzolla-*` | SIL OFL 1.1 (`fonts/OFL-piazzolla.txt`) |
| Alegreya Sans yazı tipi | `fonts/alegreya-sans-*` | SIL OFL 1.1 (`fonts/OFL-alegreya-sans.txt`) |
