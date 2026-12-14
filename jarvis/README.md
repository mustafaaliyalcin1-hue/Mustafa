# Jarvis

Mali'nin kişisel asistanı Jarvis.

- `site/index.html`: Jarvis web sayfası (Claude artifact). Sabit cümleler ElevenLabs "Enes" sesiyle sayfaya gömülü, serbest cevaplar Claude'un sesiyle.
- `site/clips/`: gömülü ses klipleri (mp3).
- `android/`: Android uygulamasının kaynağı. Uygulama, Jarvis sayfasını tam ekran bir WebView içinde açar (paket `com.mali.jarvis`, minSdk 23).
- `tools/make.py`: sayfaya klipleri gömen yardımcı betik.

İmza anahtarı (keystore) bu depoda yok.
