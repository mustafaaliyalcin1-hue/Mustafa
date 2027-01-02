# Bilgisayar köprüsü (Windows)

Jarvis'in soruları kendi bilgisayarındaki Claude Code'a (kendi Claude hesabına) gider; müzik, YouTube, ses, uygulama açma,
onaylı WhatsApp mesajı ve YouTube'u gözlüğe yansıtma da buradan yapılır. Köprü arka planda, penceresiz çalışır.

## Kur / güncelle (tek satır)

Başlat menüsünden **PowerShell**'i aç, yapıştır, Enter:

```powershell
iwr -useb https://raw.githubusercontent.com/mustafaaliyalcin1-hue/Mustafa/claude/jarvis-personal-ai-assistant-nypf34/jarvis/kopru/guncelle.ps1 -OutFile "$env:TEMP\jarvis-guncelle.ps1"; powershell -ExecutionPolicy Bypass -File "$env:TEMP\jarvis-guncelle.ps1"
```

- Önceden kuruluysa hiçbir şey sormaz: sunucu adresin ve şifren aynen kalır, eski köprü durur, yenisi başlar.
- İlk kurulumda sunucu adresini ve `KOPRU_SIFRESI`'ni sorar. Şifre ekranda görünmez.
- Dosyalar `%LOCALAPPDATA%\Jarvis\kopru` klasörüne iner. Yeni sürüm başlamazsa eskisine döner.
- Gerekenler: [Node.js LTS](https://nodejs.org) ve Claude Code (bir kez `claude` yazıp giriş yapılmış). Eksik varsa söyler.

## WhatsApp ve görevler için bir kez

1. Chrome'da **Claude eklentisi** kurulu olsun ve aynı Claude hesabıyla girilmiş olsun.
2. Bir terminalde bir kez `claude --chrome` yaz, çıkan soruyu onayla, sonra Chrome'u kapatıp aç. `/chrome` yazınca bağlı görünmeli.
3. Eklenti `web.whatsapp.com` için izin isterse izin ver; WhatsApp Web'de giriş açık kalsın.

Mesaj gönderilirken Chrome açık olmalı. Jarvis kişiyi adıyla arar; aynı adda tek kişi bulamazsa göndermez. Gittiğinden emin
değilse "emin değilim" der ve tekrar denemez. Her mesaj gözlükte ayrıca onay ister; bir onay bir kez çalışır.

Onaylı görevler yalnız Chrome'u, web aramasını ve `Belgeler\Jarvis` klasörünü kullanabilir; komut çalıştıramaz.

## Ayarlar — `%APPDATA%\JarvisKopru\ayar.json`

`sunucu` ve `sifre` dışındakiler isteğe bağlı. Değiştirince köprüyü yeniden başlat.

| Alan | Ne |
|---|---|
| `model` | Claude modeli. Varsayılan `claude-opus-5-6`; hesabında yoksa hesabın kendi modeli kullanılır. `""` = hesabın varsayılanı |
| `efor` | `low` (varsayılan, en hızlı cevap), `medium`, `high` |
| `muzik` | Yazılmazsa: Spotify uygulaması kuruluysa Spotify, değilse YouTube. Sabitlemek için `spotify`, `youtube` ya da `ytmusic`. Spotify, Claude hesabındaki Spotify bağlantısıyla çalar (anahtar gerekmez; ücretsiz hesapta Spotify benzer bir karışık çalabilir). Spotify VR gözlüğünde açıksa (mağazadaki uygulama ya da tarayıcı) orada, değilse bu bilgisayarda çalar |
| `uygulamalar` | `{"oyunum": "D:\\Oyunlar\\oyun.exe"}` — Jarvis'in açabileceği ek uygulamalar. Hazır gelenler: spotify, chrome, edge, hesap makinesi, not defteri, paint, dosya gezgini, ayarlar, steam, discord |
| `rehber` | `{"takma ad": "WhatsApp'ta kayıtlı ad"}` — "abime yaz" gibi sözler için |
| `chrome` | Chrome başka yerdeyse `chrome.exe`'nin tam yolu |
| `tazeleme` | Bir Claude sürecinin kaç soruda kullanılacağı (varsayılan 1) |

## Günlük işler

- Günlük: `%APPDATA%\JarvisKopru\kopru.log` (mesaj metni, kişi adı ve şifre yazılmaz)
- `durdur.cmd` durdurur, `baslat.cmd` pencerede çalıştırır (sorun ararken), `kaldir.ps1` tamamen kaldırır
- "Ekranı getir" deyince ayrı bir Chrome penceresi açılır (kendi profili; her zamanki Chrome'una karışmaz). YouTube'a orada bir
  kez giriş yapabilirsin. Gözlüğe yalnız o YouTube sekmesi gider.

## Sınırlar

- "Şunu çal" denince arama sayfası açılır; belirli bir video kimliği gelirse doğrudan video açılır.
- Windows'ta oynat ve duraklat aynı tuştur.
- Bilgisayarın Türkçe sesi için Windows Ayarlar → Zaman ve dil → Konuşma'dan Türkçe ses yüklü olmalı.

## Geliştirme

`npm test` gerçek Claude'a, WhatsApp'a ya da Chrome'a bağlanmaz; `test/sahte-claude.mjs` kullanır. Windows parçaları `win/*.ps1`.
Mesaj biçimleri `kopru.mjs`'in başında.
