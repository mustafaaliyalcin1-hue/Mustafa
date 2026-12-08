# Ev Paneli: eski tablet için Home Assistant duvar paneli

Samsung Galaxy Tab E (SM-T560, Android 4.4.4) gibi eski tabletlerde Home Assistant'ın kendi arayüzü açılmaz.
`panel.html` bu tabletlerin eski tarayıcısında da çalışan, tek dosyalık bir kontrol paneli.

- Odaları ve cihazları Home Assistant'tan **kendisi bulur**. Yeni cihaz aldığında bir şey yapman gerekmez; Home Assistant'ta bir odaya atadığın anda panelde görünür.
- Işık (parlaklık, renk), priz, klima ve kombi, perde ve panjur, TV ve müzik, kilit, alarm (şifre tuşlu), kamera, robot süpürge, vantilatör, sulama, sensörler (24 saatlik grafik), hava durumu, kişiler ve sahneler.
- Dokun: aç/kapa. **Basılı tut:** ayrıntılar. Ayrıntı penceresindeki yıldız, cihazı "Evim" sayfasına ekler.
- Cihaz gizleme: bir cihazın penceresindeki göz simgesi (üstü çizili) o cihazı panelden gizler; *Ayarlar → Gizlenen cihazlar*'dan geri getirilir. Yeni eklenen cihazlar yine kendiliğinden görünür.
- TV kumandası: televizyonun kartına dokununca yön tuşları, OK, ses, kanal, geri, ana ekran ve güç tuşları açılır. Home Assistant'ta TV'nin `remote.` varlığı olmalı (Android TV Remote, Sony Bravia, Samsung, Roku, Apple TV, Philips) ya da LG webOS. Tanınmayan TV'lerde Android TV tuş adları denenir.
- Aydınlık ve karanlık görünüm: "Otomatik" seçiliyken gün batınca karanlık, gün doğunca aydınlık olur (Home Assistant'ın `sun.sun` bilgisi; yoksa 07:00–20:00 aydınlık). *Ayarlar → Görünüm*.
- Ekran koruyucu (büyük saat), gece karartma, 2 dakika sonra ana sayfaya dönüş.
- Bağlantı koparsa kendisi yeniden bağlanır.

Bağlanmadan denemek için: `panel.html?demo`

## Kurulum (bir kez)

1. **Dosyayı Home Assistant'a koy.** Home Assistant'ta *Ayarlar → Eklentiler* bölümünden "File editor" ya da "Samba share" eklentisini kur.
   `config` klasöründe `www` adında bir klasör oluştur (yoksa) ve `panel.html` dosyasını içine koy.
   `www` klasörünü ilk kez oluşturduysan Home Assistant'ı bir kez yeniden başlat.
2. **Tablet için ayrı kullanıcı aç (önerilir).** *Ayarlar → Kişiler → Kullanıcı ekle* → ad: `tablet`.
   "Yalnızca yerel ağdan giriş yapabilir" seçeneğini aç, yönetici yapma.
3. **Tablette aç.** Tablet evin Wi-Fi ağına bağlıyken tarayıcıya şu adresi yaz (IP'yi kendi Home Assistant adresinle değiştir):
   `http://192.168.1.50:8123/local/panel.html`
   Home Assistant 80 portunda çalışıyorsa adresi port olmadan, `http://` ile tam yaz (örnek `http://192.168.1.106/local/panel.html`);
   çıplak IP yazılırsa panel ve kiosk uygulaması varsayılan 8123 portunu ekler.
   Kullanıcı adı ve şifreyle giriş yap. Oturum tablette açık kalır.
   - `https` yerine `http` ve yerel IP kullan: eski tablet yeni HTTPS sertifikalarını tanımaz.
   - İstersen giriş ekranındaki "Jetonla bağlan" ile uzun ömürlü erişim jetonu da kullanabilirsin
     (*Profil → Güvenlik → Uzun ömürlü erişim jetonları*).
4. **Ana ekrana ekle.** Tarayıcı menüsünden "Ana ekrana ekle"yi seç. Panel bundan sonra tek dokunuşla açılır.
5. **Tablet ayarları.** *Ayarlar → Ekran → Ekran zaman aşımı* en uzun değere ayarlansın.
   Paneldeki ekran koruyucu (*Ayarlar* sayfası) saati gösterir ve geceleri ekranı karartır.

## Kiosk uygulaması (isteğe bağlı, önerilir)

Kiosk uygulaması paneli gerçek bir duvar paneline çevirir:
tam ekran açar (üst ve alt çubuklar gizli), ekranı hiç kapatmaz, tablet açılınca kendiliğinden başlar, geri tuşu çıkarmaz,
Wi-Fi'ı uyutmaz, bağlantı yoksa 15 saniyede bir yeniden dener. Gece ve ekran koruyucuda **ekran ışığını gerçekten kısar**.

Kurulum: tablette *Ayarlar → Güvenlik → Bilinmeyen kaynaklar* seçeneğini aç, APK dosyasını tablete indirip dokun, "Yükle"ye bas
(root gerekmez). İlk açılışta Home Assistant'ın IP adresini yaz (örnek `192.168.1.50`); uygulama
`http://192.168.1.50:8123/local/panel.html` adresini açar. Ayarlara dönmek için: sol üst köşeye 3 saniye içinde 5 kez dokun
ya da panelde *Ayarlar → Kiosk ayarları*.

Kaynak `kiosk/` (Java, kütüphanesiz, minSdk 19). Derleme: Android Studio/Gradle ile `assembleRelease` ya da SDK'sız
`EVPANELI_SIFRE=... kiosk/derle.sh`. İmza anahtarı depoda tutulmaz.

## İpuçları

- Menüdeki odalar, Home Assistant'taki **Alanlar**dan gelir (*Ayarlar → Alanlar ve bölgeler*). Cihazı bir alana atarsan o odada görünür.
  Hiçbir alana atanmamış cihazlar "Diğer" sayfasındadır.
- Home Assistant'ta gizlediğin varlıklar ve tanılama/yapılandırma varlıkları panelde gösterilmez.
- Bir odayı menüden gizlemek için: Panel → *Ayarlar → Odalar*.
- **Pil:** Tablet sürekli şarjda kalırsa pili zamanla şişebilir. Şarj aletini akıllı prize takıp Home Assistant'ta
  "pil %80 olunca prizi kapat, %30 olunca aç" otomasyonu kurmak iyi olur (tabletin pil seviyesi için Home Assistant
  uygulaması gerekir; o çalışmıyorsa prizi günde birkaç saat açan bir zamanlama da yeter).

## Geliştirici notu

Tek dosya, derlemesiz. Eski WebView (Chromium 30–33) için bilerek **ES5** yazıldı: `let/const`, ok fonksiyonu, `Promise`,
`fetch`, CSS değişkenleri, `grid`, `gap` yok; flex için `-webkit-` önekleri var. Değiştirdikten sonra ES5 denetimi:
`acorn` ile `ecmaVersion: 5` ayrıştırması.

Bağlantı: Home Assistant'ın kendi giriş akışı (`/auth/login_flow` → `/auth/token`, yenileme jetonu) ve WebSocket API
(`get_states`, `subscribe_events state_changed`, alan/cihaz/varlık kayıtları, `call_service`, `history/history_during_period`,
`weather/subscribe_forecast`). Ayarlar ve oturum localStorage'da `evpaneli:` önekiyle durur.

Kiosk köprüsü: sayfada `window.EvPaneliKiosk` varsa (ileride yazılacak Android kiosk uygulaması) gece ve ekran koruyucuda
ekran parlaklığını `EvPaneliKiosk.parlaklik(0-100)` ile gerçekten kısar.
