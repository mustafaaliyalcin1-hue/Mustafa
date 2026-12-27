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
