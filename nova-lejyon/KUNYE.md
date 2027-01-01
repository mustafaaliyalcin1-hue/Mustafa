# NOVA LEJYON: Çoklu Evren · künye

Tarayıcıda çalışan 3B kahraman toplama aksiyon RPG'si (telefon + bilgisayar). `index.html` tek dosyadır, internetsiz açılır.
`nova-lejyon.zip` oyunu ve kaynak kodu içerir.

- Bütün kahramanlar, kostümler, kötüler, isimler ve logo bu oyuna özgüdür; başka bir oyundan ya da çizgi romandan isim, karakter, görsel alınmadı.
- 3B modeller, dokular, efektler ve sesler kodla üretilir (three.js + WebAudio); dışarıdan model, resim ya da ses dosyası yoktur.
- Kayıt tarayıcıda `localStorage` anahtarı `nova-lejyon:kayit` ile tutulur.
- Kaynak: `kaynak/src/` (ES modülleri), sözleşme `kaynak/CONTRACT.md`, derleme `cd kaynak && npm i three esbuild && node tools/build.mjs`.
- Deneme parametreleri: `?debug` (hata kutusu), `?nogl` (grafiksiz), `?autotest&bot` (kendi kendine oynar).

| Parça | Lisans |
|---|---|
| three.js | MIT |

## Sürüm 2 (28 Aralık 2026): Devasa Evren
- 2033 oynanabilir kahraman (33 el yapımı + 2000 üretilmiş, 12 sınıf, 6 nadirlik); her birinin ayrı yetenek imzası, ses profili, yetenek ağacı ve ustalığı var.
- 20.330 kostüm, kahraman başına 10 kademe; kademeler model parçalarını ve efektleri değiştirir.
- 4 ana destan (Kırılma Çağı, Zaman Savaşları, Boyut Yarığı, Kozmik Savaş), 204 kahraman/sınıf görevi, 45 gizli görev, seçimler ve gizli sonlar.
- 7 keşif haritası, 48 yan görev; 10 yeni savaş arenası; Çağrı Kapısı (yalnız oyun içi para), etkinlikler, 309 başarım.
- Kaynak sözleşmesi `kaynak/CONTRACT_V2.md`, test raporu `kaynak/QA_REPORT.md`.
