# arazi (js/arazi.js + js/arazi-izgara.js + js/arazi-doku.js)
- Yükseklik ızgarası **257² köşe, hücre 3.75 m, [-480,480]²**, kaliteden BAĞIMSIZ (her cihazda aynı; çevrim içi tutarlı). Çizilen ağ aynı ızgaranın aynı üçgenleridir:
  `yukseklik(x,z)` görünen yüzeyle birebir (ayak boşlukta kalmaz/gömülmez). 2 milyon çağrı ≈ 70 ms. `kur()`dan önce de çalışır (ilk çağrıda hesaplanır, ~0.3 sn).
- Tek ağ, **1 çizim çağrısı, 133 bin üçgen**, gölge alır (atmaz). MeshStandardMaterial + onBeforeCompile: çim (iki ton + kuru ot), ekin/sürülmüş tarla, çıplak toprak (avlu, saha), kumsal + ıslak kum + deniz dibi,
  eğime göre kaya (dik yüzde düşey izdüşüm), toprak yol (teker izi + ortada ot), asfalt + çakıllı banket. Yakın ayrıntı + uzak tekrar kırıcı + geniş renk lekesi. Kendi 3 dokusu (maske 1024², desen ve normal 512²; telefonda 256²). `G.kalite` 0'da yakın ayrıntı ve düşey izdüşüm kapanır.
- Zemin: çok oktavlı tepeler, yerleşim çevresinde yatışır; kıyıda kumsal ya da falez (kuzey ve fener burnu sarp); radar tepesi düz zirveli (56 m, yamaç ~45°, sarmal yolla çıkılır); maden ocağı 3 basamaklı;
  yollar boyuna profili yumuşatılıp eğimi sınırlanarak (asfalt %15, toprak %20) yarma/dolgu ile oturtulur; bina/ikmal altı tam düz.
- **API:** `yukseklik(x,z)`, `normal(x,z,hedef?)` (yumuşatılmış; hedef yoksa paylaşılan nesne), `egim(x,z)` → **radyan** (0 düz, 0.87 ≈ 50°), `malzeme(x,z)` → `cim|toprak|kum|kaya|asfalt|su` (su: zemin < −0.12).
- **Ekler:** `isin(o, d, max=1000, hedef?)` → mesafe | −1 (yalnız arazi; d birim), `suMu(x,z)`, `ag` (Mesh), `izgara {h, n:256, hucre, yari}`, `yari`, `hucre`,
  `maske {veri: Uint8Array RGBA 1024² (1 px = 1 m, piksel (i,j) merkezi x=i−511.5, z=j−511.5), boy, doku}`: R asfalt, G toprak yol (uzaklık alanı: 0.5 = yol kenarı), B çıplak toprak, A kuru ot/ekin.
## Denedim
- Node: `/tmp/sc-harita/sina.mjs` (ızgara + maske kurar: bina altı sapma 0.000 m, yola en yakın bina 3.4 m, kıyıya 11.6 m, yollar karada, iç kısımda deniz altı çukur yok, ışın sapması yok).
- Oyun: `foto.cjs "oyna=br&ucaksiz&bot=0&yalniz=ayar,harita,arazi,fizik" --kam ...` ile kasaba, liman, tepe, ocak, fener burnu, tarla, telefon+kalite 0 çekimleri; hata 0. fizik ile oyuncu zemine doğru oturuyor.
## Eksik / istek
- gok ve su henüz yokken denendi (yedek ışıkla); renkler gerçek gökyüzü ışığında bir tur ayar isteyebilir (palet `arazi.js` başında `PALET`).
- **su:** ızgara kenarı (±480) −13 m derinde, dışı ufka kadar −22 m etek; su yüzeyi opak/derinlik soluklaştırmalı olursa dikiş görünmez. Kıyı köpüğü için `arazi.yukseklik` ya da `harita.kiyiUzakligi` kullanılabilir.
- **harita-ui:** yol/tarla resmi için `arazi.maske.veri` hazır. **doku:** arazi kendi dokusunu üretiyor, `doku` modülüne bağımlı değil.
- Rıhtım kenarı ve çok dik yarlar 3.75 m'lik hücre yüzünden hafif tırtıklı; üstüne beton rıhtım/kaya modeli gelirse kapanır.
