# Mahalle Efsanesi: Sıfırdan Abi — Çalışma sözleşmesi

Türkçe, tarayıcıda çalışan 3B açık dünya komedisi. Unity 6000.3.28f1, URP, WebGL. Hayalî Kavaklıdere mahallesi. Oyuncu ("Abi")
tefeci Kumbara Kadir'den 6.400 TL borçla motor almış, 4 taksiti ödeyip mahalle efsanesi olmaya çalışıyor.
Telefonda (dokunmatik) ve bilgisayarda oynanır.

**Değişmez kurallar.** Kan, küfür, cinsellik, kumar, alkol yok; vurulan da dayak yiyen de komik yuvarlanır, kalkar, laf sokar. Silah var (kullanıcı istedi: "oyuncak değil, normal silah", bkz. §16); gerçek marka adı yok. Ton: sıcak, zeki, kuru mizah; mahalle ağzı ama temiz.
Hırt Simulator'dan (ya da başka oyundan) isim, logo, karakter, görsel, cümle, görev metni alınmaz; gerçek marka ve gerçek kişi adı geçmez. Her şey kodla üretilir (model, ses, doku).

## 1. Nasıl çalışırsın
- Projede YALNIZCA sana verilen dosyaları değiştirirsin (§8). Başkasının dosyasında bir şey gerekiyorsa `istek.sh` ile iste, beklemeden kendi tarafını yaz (yedek davranışla).
- Çalışma klasörün `S/ajan/<ad>/` (S = `/tmp/claude-0/s/328620736857/scratchpad`). Dosyalarını `S/ajan/<ad>/Kod/` içinde yaz (ilk hâli ortak ağaçtan kopyala). Oradaki dosya, derlemede ortak ağaçtakinin yerine geçer.
- Araçlar `S/arac/` içinde:
  | komut | ne yapar | süre |
  |---|---|---|
  | `dene.sh <ad>` / `dene.sh <ad> webgl` | senin dosyaların + ortak ağaç derlenir, hatalar yazılır | 2 sn |
  | `mantik.sh <ad> <test> "<betik>"` | ekransız, hızlı mantık testi (konuşmalar kendiliğinden ilerler) | 5 sn |
  | `oyna.sh <ad> <test> "<betik>" [en boy] [-dokunmatik 1 -dpr 2 …]` | ekranlı, foto alır (`foto @x.png` → `S/ajan/<ad>/foto/x.png`, Read ile bak) | 15–25 sn + sıra |
  | `gonder.sh <ad>` | dosyaların derleniyorsa ortak ağaca koyar | 5 sn |
  | `istek.sh <kimden> <kime> "…"` | başka ajandan istek; sana gelenler `grep "→ <ad>:" S/ajan/istekler.md` | |
  | `montaj.sh <ad> hep.png a.png b.png …` | fotoğrafları tek resimde birleştirir (tek Read ile bak) | 1 sn |
  | `hepsi.sh <ad> [süzgeç]` | bütün `Deneme/*.txt` betiklerini koşar | |
- Makine 4 çekirdek ve 20 ajan ortak kullanıyor: mantığı `mantik.sh` ile sına, `oyna.sh`'yi az ve dolu kullan (tek çalıştırmada 4–8 foto). Sıra bekleyebilir; Bash çağrılarında `timeout: 600000` ver ya da arka planda çalıştır. Başka süreçleri öldürme.
- Unity'yi ELLE ÇALIŞTIRMA. (Yalnızca `dunya` ve `acilis`: gölgelendirici/malzeme/şablon değişince `temel.sh`; WebGL derlemesi yalnızca `acilis`: `web.sh`.) git'e DOKUNMA (commit/push yok). Paket kurma, internete bir şey gönderme.
- Erken ve sık gönder: önce çalışan iskelet, sonra cila. Ortak ağaçta sözleşmedeki açık (public) ad ve imzaları DEĞİŞTİRME/SİLME; yenisini ekleyebilirsin.
- Kalıcı deneme betiğini `S/ajan/<ad>/Deneme/<ad>.txt` olarak yaz (kontrol/bekleol satırlarıyla, ≤40 sn koşsun); `gonder.sh` onu da gönderir. Değer gerekiyorsa Kur() içinde `Test.Deger("ad", () => …)`, komut gerekiyorsa `Test.Ekle("ad", a => …)`.
- Taslak: `S/taslak3js/` (js/, css/stil.css) oyunun önceki three.js denemesi; metinler, sayılar, akışlar orada. Kendi bölümünü oku, aynı mantığı buraya taşı ve DAHA İYİSİNİ yap (daha akıcı, daha komik, daha okunaklı). Dikkat: three.js'te sağ el sistemi vardı (§2).

## 2. Koordinatlar
- 1 birim = 1 m. x doğu, z kuzey (deniz +z tarafında, tepe −z'de), y yukarı. Dünya SX0..SX1 (−146..258) × SZ0..SZ1 (−168..136). Deniz −1,7.
- Yön (yon/yaw, radyan): ileri = (sin a, cos a), **sağ = (cos a, −sin a)** (x,z). D/sağa dönmek yon'u ARTIRIR. a=0 kuzeye bakar, π/2 doğuya. Sağa yatma: z ekseninde NEGATİF açı. Burun yukarı: x ekseninde negatif açı.
- Taslaktaki JS'te sağ (−cos…) idi: `yaw -=` olan yerler burada `+=`, sağ vektörü (−fz, fx) olan yerler (fz, −fx).
- `Harita.Zemin(x,z)`: yürünen yükseklik (kaldırım, iskele dâhil); `Yuk`: çıplak arazi. `Harita.Carp(ref x, ref z, r, y)`: engelden iter, çarpma normalini döner (0 = temas yok). `Harita.Isin(a,b)`: 0..1, ilk engele kadar oran. PhysX/Collider/Rigidbody YOK. Engel: `KutuEkle/DaireEkle`.
- Yollar ızgara: `VX[7]`, `HZ[6]`, düğüm = i*10+j, `DugumVar`, `Rota(x,z,hx,hz)` (yol noktaları), `YolUzak` (<4 = yolun içi), `YakinKenar`, `SokakAdi`, `YerAdi`. Şerit sağdan akar.
- Karakterin sağı +x (KOLL/ONL kemikleri sağ kol). Oyuncu `Poz` ile canlandırılır (`Iskelet.Uygula(poz, dt, ayar)`), poz listesi `Insan.cs` sonunda.

## 3. Çekirdek (değiştirilmez; sahibi bütünleştirici)
- **Durum.cs** `G`: `G.k` kayıt (alt sınıflar `KBorc`, `KDefne`… sahibinin dosyasında), `G.ayar`, `G.t/G.dt` (oyun zamanı; duraklatınca durur). `G.Para(±n, neden)`, `G.Itibar(±n, neden)`, `G.Bildir(başlık, metin, Ikon.x)` (telefona düşer, ses çalar), `G.Soguk(id)`/`G.Sogut(id, saat)` (oyun saati), `G.Isaret/IsaretKoy` (bir defalık), `G.Tl/Sayi/SaatYaz/Ondalik/Sec/Ras`, `G.Uzak(x,z)` (oyuncuya uzaklık).
  Kilitler: `G.mesgul++/--` (pencere/konuşma: dünya akar, girdi kesik), `G.duraklat++/--` (telefon/duraklatma: dünya durur), `G.kilit` (sahnede oyuncu kıpırdamaz), `G.icerde` (evin içi), `G.isAdi`. ++ yapan mutlaka -- yapar. `G.test` doğruysa uzun beklemeleri kısalt.
- **Oyun.cs** ana döngü: her sistemin `Kur()`u bir kez, `Adim(dt)`i her kare çağrılır (dt ≤ 0,05). Sahneler `Oyun.Baslat(IEnumerator)`. `WaitForSeconds` kullan (Realtime değil).
  **"oyunBasladi"** olayı: yeni oyun, kayıttan devam ve sıfırlamada gelir; o ana kadarki bütün coroutine'ler DURDURULMUŞTUR. Sistemin iç durumunu burada sıfırla (çıkardığın botları, yolcuları, geçici nesneleri sil), `G.k`'dan yeniden kur.
- **Isler.cs**: `Isler.Baslat(ad)` (başka iş varsa false), `Bitir(ad, kazanç)`, `Iptal(neden)`. Tek seferde tek iş. İş adları: raf cay taksi yaris kavga bulusma.
- **Test.cs**: betik komutları dosyanın içinde açıklamalı. Sık kullanılanlar: `yer kadir`, `git x z [yön]`, `motor [yön]`, `in`, `yuru x z` ve `sur x z [hız]` (yolu izleyip gerçekten gider, varınca döner), `tut gaz 3 [değer]`, `bas gaz 1`/`birak gaz`, `sec 1 2` (sıradaki konuşma/liste seçimleri), `konus nuri`, `beklebos 30`, `tus Etk`, `gec 5` (saat), `gun 3`, `saat 21`, `para 900`, `ihtiyac 50 50 50`, `kontrol para>=300`, `bekleol mesgul==0 30`, `kayit`, `yukle`, `durum`, `foto @a.png`, `kam x h z yön° eğim°`, `hizli 1`.
  Mini oyununu betikle oynatabilmek için kendi komutunu ekle (ör. `raf oto`: doğru hamleleri kendisi yapar).

## 4. Olaylar (`Olay.Dinle(ad, f)`, `Olay.Yay(ad, veri)`)
| ad | veri | kim yayar |
|---|---|---|
| oyunBasladi | bool yeni | Oyun |
| kaydet | – (kayıttan hemen önce; iç durumunu G.k'ya yaz) | G |
| para, itibar | Hareket{n,neden} | G |
| rutbe | int | G |
| bildirim | KBildirim | G |
| saatBasi | int saat | Yasam |
| yeniGun | – | Yasam |
| bayildi | – | Yasam |
| uyudu | bool evde | Yasam |
| bindi, indi, korna, kamera | – | Oyuncu/Kamera |
| dustu | string neden | Oyuncu |
| kalkti | – | Oyuncu |
| carpti | float hız (motor duvara/engele) | Motor |
| numara | Numara{ad, tur: drift/teker/ucus, puan, deger} | Motor |
| arabaCarp | Araba | Trafik (oyuncu arabaya çarptı) |
| yayaCarp | Yaya | Yayalar (oyuncu motorla çarptı) |
| tokat | Vector3 yer (oyuncu yumruk ya da tokat salladı) | Kavga |
| isBasladi, isBitti, isIptalOldu | string iş | Isler |
| ziyaret | string id ("nuri" gibi; kişiyle konuşma açıldı) | Kisiler |
| taksit | int ödenen sayısı | Borc |
| cekildi, geriAlindi | – (motor kilitlendi / kilidi açıldı) | Borc |
| modifiye | string parça | Modifiye |
| defneAsama | int | Defne |
| kavgaBitti | bool kazandı | Kavga |
| yarisBitti | int sıra | Yaris |
| odaAcildi, odaBitti | – | Oda |
| ceza | int tutar | Zabita |

Yeni olay eklersen raporunda yaz.

## 5. Kişiler ve noktalar (`Kisiler.cs`)
- `Kisiler.Al("kadir").konus = () => Sahnem();` ve `.etiket = () => "Kadir'le konuş"` (null → düğme çıkmaz). `konus` sahnesi `Kisiler.Sahne` içinde çalışır: kamera ve kilit hazırdır, bitince kendiliğinden döner. Sahnede hareketli iş (mini oyun) başlatacaksan `konus` bitmeli; işi `Oyun.Baslat` ile ayrı başlat.
- Hikâye aracı: `Trafik.Ozel(tip, renk, x, z, yön)` → `RotaSur`, `Sil`. Motorlu yapay zekâ: `Bot.Yap/RotaSur/Sil`. Arka koltuk: `Motor.Arkaya(yolcuNesnesi)` + `Poz.Arka`.
- Yeni kişi: `Kisiler.Ekle(id, ad, görünüş, x, z, yön)`. `k.poz/k.ayar` ile duruşu, `k.gizli`, `k.sahipli` (hareketini sen yönetirsin).
- Kişisiz nokta: `Kisiler.NoktaEkle(new Nokta { x, z, r, yazi = () => "Su iç", sahne/fn, motorda, ic })` (ic: yalnızca ev içinde).
- Konuşma: `yield return Konusma.Konus(kisi, "metin" | new[]{…}, "Seçenek 1", new Secenek("Pahalı", "80 TL", G.k.para < 80));` sonra `Konusma.secim` (0'dan). Tek kutuda en çok 2 kısa cümle (telefonda da sığsın), en çok 4 seçenek, son seçenek hep vazgeçme/çıkış.
- Balon: `Konusma.Balon(() => yer, "metin", sn)`.
- Dükkân sahipleri: kadir=borc, nuri=raf (alışveriş için `Yasam.Alisveris("bakkal")`), cemal=cay (`Alisveris("cay")`), hayri=taksi, sevim/ramazan/naim/midye=yasam, defne=defne, saban=zabita, tarik/riza=cete, selami/dursun=ev, ekrem/fikret=modifiye.

## 6. Görünen her şey
- **Arayüz**: yalnızca `Arayuz` kurucuları (Panel, Metin, Simge, Dugme, Liste, PencereAc, ListePenceresi, Kaydirak, Surgu) ve renkleri. uGUI + eski `Text` (TMP değil). 1 birim = 1 CSS pikseli. Üç boyutta doğru olmalı: 1280×720, telefon yatay 844×390, telefon dik 390×844 (`-dokunmatik 1 -dpr 2` ile, pencere 1688×780 / 780×1688). `Arayuz.dikey`, `kisa`, `boyut`, `boyutDegisti`.
- **Ekran bölgeleri** (üst üste binmesin): sol üst = para, saat, taksit, ihtiyaçlar (gosterge) · sağ üst = yuvarlak mini harita Ø140 (kısa/dik ekranda Ø108), solunda alt alta 46'lık iki düğme: telefon (`Telefon.Ac`) ve duraklat (`Acilis.Duraklat`) (telefon) · mini haritanın altı = kısa mesajlar (gosterge) · üst orta = görev kutusu (gosterge; dik ekranda sol üst bölgenin altında) · alt orta = etkileşim düğmesi ve tek çubuk (gosterge) · sol alt = joystick, sağ alt = eylem düğmeleri (girdi) · masaüstünde sağ alt = hız göstergesi, telefonda alt orta (gosterge) · alt = konuşma kutusu (konusma; açıkken göstergeler ve düğmeler gizlenir).
- **Tarz**: emaye sokak tabelası ve bakkal defteri: koyu petrol + krem kâğıt, demli çay turuncusu yalnızca ana eylemde, para sarı. Başlık Bungee (`Arayuz.baslik`), gövde Barlow. Simgeler yalnızca `Ikon.*` (Lucide); metinde emoji YOK. Yapay zekâ şablonu gibi durma: parıltı, degrade, cam efekti, gereksiz çerçeve, süs simgesi, büyük harfle bağıran etiket yok. Az ve net yazı.
- Dokunma hedefi ≥44 birim. Yazı ≥14. Panel yazısı koyu zeminde krem, kâğıtta MUR.
- **Tepki**: oyuncunun her eylemi 100 ms içinde görülür VE duyulur (`Ses.Cal`, `Oyun.parca.Ekle`, sayı zıplaması, `Kamera.sars`, `Kopru.Titret(ms)`). Kişiler donuk durmaz.
- **3B**: `Yapi` ile düşük çokgenli, tek renk paleti (`Rk` = 0xRRGGBB), doku yok. Hareketli şey = `Nesne(ad, ağ, kemik)`; konumla ve her karede `Yaz(dt)`. Durağan şey dünya ağına girmez, kendi `Nesne`'si olur (az sayıda!). Işıma: `Isik(güç, eşik)`: 0 hep, .012 gece, .034 dükkân.
- Yeni Material/Shader/kamera/ışık/Canvas oluşturma.

## 7. Kod
- `namespace Mahalle`, C# 9, Türkçe ad (ASCII harflerle), kısa `///` açıklamalar. Dosya başına bir sistem; ≤300 satır hedefle. `using System; using UnityEngine;` birlikteyken `Random`/`Object` belirsizliği: `UnityEngine.Random`.
- WebGL: iş parçacığı, Task, dosya, yansıma, `OnAudioFilterRead`, WWW yok. Her karede bellek ayırma (new, LINQ, metin birleştirme, lambda yakalama) yok; `Text.text` yalnızca değişince yazılır. Uzaktakini güncelleme (uzaklığa göre seyrelt). 60 fps hedefi orta telefon.
- Hata yutma; null kontrolünü gerçekten gereken yere koy. Konuşma/pencere/iş yarıda kalırsa oyuncu asla kilitli kalmaz.
- Kaydedilecek veri kendi `K…` sınıfında (public alan, JsonUtility; sözlük olmaz). Varsayılan değerler yeni oyunda doğru olmalı.

## 8. Görev dağılımı (dosya sahipliği)
| # | ad | dosyalar | konu |
|---|---|---|---|
| 1 | oyuncu | Oyuncu.cs, Kamera.cs | yürüme, koşma, zıplama, motor fiziği, tek teker, frensiz drift, kameralar |
| 2 | girdi | Girdi.cs, Dokunmatik.cs | klavye/fare/kumanda, sanal joystick ve düğmeler |
| 3 | trafik | Trafik.cs, Bot.cs | arabalar, kavşaklar, yapay zekâ motorcu |
| 4 | yayalar | Yayalar.cs, Hayvanlar.cs | mahalleli, kediler, güvercinler, martılar |
| 5 | ses | Ses.cs | bütün efektler, motor sesi, ortam, müzik |
| 6 | gosterge | Arayuz.cs, Gosterge.cs | arayüz takımı, oyun içi göstergeler |
| 7 | telefon | Telefon.cs, MiniHarita.cs | telefon uygulamaları, harita, hedef işareti |
| 8 | konusma | Konusma.cs, Kisiler.cs | konuşma kutusu, balonlar, sahne kamerası, kişilerin canlılığı |
| 9 | yasam | Yasam.cs, Rehber.cs | zaman, ihtiyaçlar, yeme içme, uyku, başlangıç rehberi |
| 10 | borc | Borc.cs | Kumbara Kadir, taksit, gecikme, kumbara kilidi (motor olduğu yerde kilitlenir), final |
| 11 | raf | IsRaf.cs | Veresiye Hilmi (id `nuri`): raf dizme |
| 12 | cay | IsCay.cs | Demli Emin (id `cemal`): tepsiyle çay taşıma |
| 13 | taksi | IsTaksi.cs | Hayri Usta: motor taksi |
| 14 | defne | Defne.cs | tanışma, yakınlaşma, gün batımı |
| 15 | zabita | Zabita.cs, Kavga.cs | aranma derecesi (düdük; kodda `yildiz`), kovalamaca, tokat kavgası |
| 16 | cete | Cete.cs, Yaris.cs | Baykuşlar, Kırmızı Kasklılar, yarışlar |
| 17 | ev | Ev.cs, Kus.cs | gecekondu, eşya, güvercin |
| 18 | modifiye | Modifiye.cs, Berber.cs | Egzozcu Ekrem, Usturacı Fikret |
| 19 | dunya | Dunya*.cs, Gok.cs, Yapi.cs, Insan.cs, Arac.cs, Cizim.cs, Yazi.cs, Golgelendirici/* | mahallenin güzelliği, ışık, modeller |
| 20 | acilis | Acilis.cs, Kalite.cs, Kopru.cs, Plugins/, WebGLTemplates/, Editor/Kur.cs | giriş ekranı, web sayfası, kalite, WebGL |
Çekirdek (Durum, Oyun, Isler, Test, Harita, Ikon) ve bütünleştirme: ana oturum.

## 9. Denge (ortak sayılar)
- 1 oyun saati = 36 sn, gün ≈ 14,4 dk. Başlangıç: 1. gün 08.12, 180 TL. Taksit 1.600 TL × 4, ilk vade 3. gün 20.00, sonra 3 günde bir. Üç günde ≈ 43 dk oyun; dikkatli oynayan rahat, savurgan oynayan zor yetişir.
- Kazanç: raf 20–330 TL (45 sn, 3 saat bekleme) · çay ≈ 160–260 TL (130 sn, 2,5 saat bekleme) · taksi yolcu başı 85 + 0,75/m + bahşiş, vardiya 5 yolcu ≈ 700–1.100 TL · yarış ödülü 300–350 (giriş 100, günde 2) · kavga kaybı ≤100 TL · zabıta cezası 120 × yıldız.
- Gider: yemek 5–90 TL, gecikme günü +150, kilit açtırma +250, modifiye 150–900, mobilya 60–600.
- İtibar: 0 Yeni Yetme, 60 Bizim Oğlan, 170 Delikanlı, 340 Birader, 620 Abi, 1.100 Mahalle Efsanesi. İş 6–14, taksit 25 (son 150), numara 1–25, yarış/kavga 20–30, Defne aşaması 20–40.

## 10. Bitti sayılması için
1. `dene.sh` ve `dene.sh webgl` temiz; dosyalar `gonder.sh` ile gönderilmiş. 2. `Deneme/<ad>.txt` hepsi GEÇTİ (yeni oyun, iptal, kayıt+yükle dâhil). 3. Görünen her şey fotoğrafla ve üç ekran boyunda bakılmış, taşma/üst üste binme yok. 4. Sana gelen istekler cevaplanmış. 5. Rapor (≤15 satır): ne yapıldı, neyi gerçekten sınadın, bilinen eksikler, eklediğin olay/komut/API.

## 11. Çevrim içi oda (en çok 6 kişi, kendi sunucumuz yok)
- **Yol:** `Oda.cs` → `Kopru.Oda*` → `Kopru.jslib` → sayfadaki `oda.js` → herkese açık MQTT sunucuları (hepsine aynı anda bağlanır, ilk gelen paket işlenir). Gelenler `window.__odaKuyruk` sırasından her karede okunur; satır biçimi `oda.js` sonunda ve `Oda.Isle` içinde. Nick, arkadaş ekleme, kod ve davet pencereleri HTML'dir (`oda-pencere.js`): telefon klavyesi Unity'de güvenilir değil.
- **Paylaşılan:** yer, hareket, görünüş, motor, sözler, korna, harçlık, yarış. **Paylaşılmayan:** para, borç, saat, trafik, yayalar, görevler; bunlar herkesin kendi mahallesinde kalır.
- **Paket:** `OdaHizli.p` anlık durum (alanlar `Arkadas` sabitleri), `y` kimin arkasındayım, `w` yarış, `e` olaylar (2,5 sn yinelenir, alan bir kez işler); `OdaYavas` ad, renk, görünüş, motor. Yeni alan eklenince dizinin SONUNA ekle, yoksa eski sürümle açık kalan sayfa yanlış okur. Ağdan gelen her sayı sınırlanır, her yazı `Oda.Temiz`'den geçer.
- **Dosyalar:** `Oda.cs` bağlantı, `Arkadas` yumuşatma · `Dost.cs` arkadaşın bedeni ve motoru (`Bot.Uzaktan`) · `Birlikte.cs` söz, para gönderme (hazır harçlık ya da `TutarSor` ile elle yazılan tutar; üst sınır yok, kullanıcı istedi; alınmayan geri döner), arkaya binme (`Oyuncu.sirt`) · `OdaYaris.cs` çağrı ve ortak sonuç (`Yaris.DostBaslat`) · `OdaEkran.cs` pencere, adlar, söz listesi (C) · `OdaTest.cs` sahte arkadaş.
- **Deneme:** `Deneme/online.txt` (`odagir; dost ekle ayse Ayse 0; dost yer ayse 1 6 3 0 5; …`). Tarayıcıda `?mqtt=ws://127.0.0.1:<port>` ile yerel sunucu (`node Deneme/mqtt-yerel.cjs <port>`; kalıcı kayıt tutar), davet bağlantısı `?oda=KOD`.
- **Nick ve arkadaşlar** (kullanıcı istedi: "arkadaşları nick'inden ekleyebilelim, herkes bir nick'ten bir tane olsun, davet et tuşu, onda Evet/Hayır çıksın"): ağ ve saklama sayfadaki `arkadas.js`, ekran ve karar `Dostlar.cs`, liste `OdaEkran.Arkadaslar`.
  - Çevrim içi ad nick'tir (`Dostlar.nick`, `G.ayar.ad` onu izler); nick'i olmayan odaya giremez, seçme penceresi açılır (`AdSor`). 3–12 harf, rakam, `_`; büyük/küçük ve ı/i, ş/s… farkı sayılmaz.
  - Hesap ve sunucu yok: her cihazın imza anahtarı `localStorage` `mahalle-efsanesi:arkadas`'tadır. Nick'in imzalı kaydı MQTT'de **kalıcı** durur; çakışırsa önce alan kazanır, 30 gün oyunu açmayanın nick'i boşa çıkar, sunucu unutursa sahibi ya da arkadaşları yeniden yazar. Arkadaşlık nick'e değil anahtara bağlıdır. Nick bu yüzden cihaza/tarayıcıya bağlıdır; tarayıcı verisi silinirse nick ve liste gider.
  - İstek ve kabul kalıcıdır (karşısı kapalıyken bekler); davet, cevap ve "oyunda" bilgisi anlıktır. Hepsi alana özel şifrelidir. Davet yalnız karşılıklı arkadaştan kabul edilir. Sekmesi kapanan kişiyi sunucu duyurur (MQTT vasiyeti, `cikis/<kimlik>`), arkadaşı bir kez yoklayıp listede kapatır.
  - Gelen davet `Dostlar.Sorulur` olunca sorulur: menüde, molada, oda penceresinde ve eli boşken; kavga, yarış, konuşma ve havada bekler (150 sn). 40 sn cevapsız kalırsa Hayır sayılır. Arkadaşlık isteği de aynı pencereyle sorulur; cevaplanmazsa listede bekler. Odası olmayan "Davet et"e basınca önce oda kurulur.
  - Sıradaki satırlar: `d|{durum}`, `v|davet|kimlik|ad|no|kod`, `v|istek|kimlik|ad`, `e|tür|ad`. Nick'i olmayan oyuncu açılışta hiçbir sunucuya bağlanmaz.
  - Denemeler: `node Deneme/arkadas-test.mjs` (ağ tarafı, üç yerel sunucu), `Deneme/arkadas.txt` (ekran ve karar; sahte liste `ark …` komutları).

## 12. Sokakta sataşma (Kavga.cs)
- Kavga dışında `Tus.Tokat` (J, sol fare, kumandada X, telefonda Yumruk düğmesi) önündeki kişiye vurur; kime vurulursa kavga çıkar ve karşılık verir. Üçüncü vuruş ve sıyrılma sonrası vuruş tokattır (`Poz.Tokat`), ötekiler yumruk (`Poz.Yumruk`).
- Yaya: `Yayalar.Satas` yayayı gizler, aynı görünüşte (`Rakip.ag`) rakip olur; sohbet arkadaşı da karışabilir. Esnaf: `Rakip.sokak` → kavga bitince dükkânının önüne yürür (`Don`). Çeteci: `Cete.CetesiyleGel` yakındaki arkadaşlarını da getirir. Zabıta: `Zabita.Vur` yalnızca tutanak. Defne ile kavga olmaz.
- İş üstündeyken (`G.isAdi`) kavga çıkmaz; yaya yalnızca düşer. Çayda ve arkadaşın arkasındayken yumruk yok.
- Odadaki arkadaş: `yumruk` olayı (x: 1 yumruk, 2 tokat) karşıya gider, `Kavga.DostVurdu` orada sayılır; Haysiyet bitince düşer ve `nakavt` döner. Para ve itibar değişmez.
- Deneme: `Deneme/satas.txt`; `onune <kişi>` tam karşısına geçirir, değer `onumde`, `sersem`.

## 13. Araç çeşitleri (AracCesit.cs, Garaj.cs, MotorAraba.cs)
- Çeşitler `Arac.EMEKTAR…TOFAS` (0–6): borçlu motor, mobilet, skuter, kros, çopır, yarış motoru ve **tek araba Tofaş** (kendi çizimimiz, üstünde logo yok; trafikteki arabalar sürülmez). Yeni çeşit: `AracCesit.cs`'e model + `DUZEN` satırı (teker yerleri, koltuk, yolcu, egzoz, lamba, göz), `Garaj.TIP`'e künye (fiyat ve Emektar'a göre çarpanlar).
- **Kullanılan araç her zaman `G.k.motor`'dur** (`tip` alanıyla); öbür araçlar `G.k.garaj.l`'de bekler. Değiştirme yalnız `Garaj` içinden (`Getirt`, `Al`, deneme turu); `Motor.Yenile()` künyeyi (`Motor.T`), ölçüleri (`Motor.D`) ve `Motor.Araba`'yı tazeler.
- Kadir yalnız Emektar'ı kilitletir: "motor kilitli mi" sorusu `Motor.Cekik`, borç ekranı için `G.k.borc.cekildi`. Başka aracı olan yaya kalmaz.
- Deneme turu (90 sn, bedava): kendi aracın `garaj.asil`'de bekler; süre bitince, bayılınca, motor kilitlenince ya da oyun yeniden açılınca geri gelir. Denemedeyken taksi, yarış ve Ekrem'in tezgâhı kapalıdır.
- Tofaş `MotorAraba.cs` ile sürülür: iki dingil, yol tutuş sınırı, Drift düğmesi el freni; şahlanmaz, kimseyi fırlatmaz (`Motor.Tosla`). Çarpışması üç daire (`DAIRE`, `ARABA_R`); trafik, yaya ve botlar da üç daire sayar. Motor taksiye ve motor yarışlarına giremez, Defne'yi ve arkadaşı yan koltuğa alır (`Motor.YolcuPoz`).
- **Tofaş kolay sürülür** (kullanıcı istedi: "kontrolü zor"): hızlıyken tam kırınca kendiliğinden yavaşlar (`kir`), direksiyon bırakılınca sokağa paralel olur (`Hizala`, 25 dereceye kadar), gaz kesilince motor freni tutar, iki engelin arasında yarım saniye kalırsa kendiliğinden geri çıkar (`sikT`, `kurT`). Telefonda joystick'in yalnız yatayı sayılır. Ayarı değiştiren `Deneme/tofas.txt`'yi çalıştırır: `surucu <sn> [acemi]` mahallede sekiz çizer, yoldan çıkmayı ve çarpmayı sayar (`trafikyok` ile).
- Galeri sanayide, Ekrem'in yanında (`DunyaYer.Galeri`, satıcı `necmi`); vitrindeki Tofaş tektir, satılınca yeri boş kalır. Telefonda **Garaj** uygulaması.
- Oda: hâlin `m` dizisinin 9. sayısı araç çeşidi (eksikse 0). Deneme: `Deneme/arac.txt`; `garaj ac|sec|al|dene|getir|ver|bitir`, `dost arac <id> <tip>`.

## 14. ATM

- `Atm.cs`: Yastıkbank'ın iki makinesi (`Atm.YER`: çarşıda bakkalla berberin arası, sanayide galeriyle Ekrem'in arası; model `DunyaYer.AtmKoy`). Rehberde ve haritada "ATM".
- Kod `beleşpara23` her yazıldığında 1.000 TL verir (kullanıcı istedi; büyük küçük harf ve ş/s fark etmez). Kod oyunda yazmaz, yanlış koda makine laf yetiştirir.
- "Hesaba para gönder": odadaki arkadaşın hesabına `Birlikte.TutarSor` → `ParaVer`. **Üst sınır, günlük sınır yok** (kullanıcı istedi: "sınırsız olsun"); yalnız cepteki kadar gider.
- Kod ve tutar sayfadaki pencereye yazılır (`oda-pencere.js` `TUR.atm`, `TUR.tutar`), cevap `Oda.yazildi` ile gelir. Deneme `Deneme/atm.txt`; komutlar `atm ac|kod|havale|gonder|bakiye|kapat`.

## 15. Büyük harita (doğu)

- Izgara `Harita.VX` 494'e kadar uzar: Yeni Mahalle, Şakir'in dükkânı ve poligonu, liman, lunapark, rampa parkı, çiftlik. Yapılar `DunyaDogu.cs` (`partial class Dunya`), dükkânlar `Harita.Dukkanlar`, adresler `Harita.Adresler`. Yaklaşık 564 bin üçgen.
- Denizden çıkarma, tekerlekten düşme gibi kıyı sınırları x −118…450 arasıdır; yeni kıyı eklenirse `Oyuncu.KiyiBul` ve `Motor.Kiyiya` da genişler.
- Rampalar `Rampa.cs`: `Rampa.Ek/Yer` yükseklik, uçuş ölçümü ve ödüller. Araç çarpışması burun ucundaki rampa yüksekliğini sayar, yoksa Tofaş rampaya çarpar. Deneme `rampa.txt`.

## 16. Silahlar (Silah.cs, Poligon.cs, Baskin.cs)

- Beş silah `Silah.TIP[1..5]`: tabanca, pompalı, taramalı, dürbünlü tüfek, roketatar. Silahçı Şakir satar (`Silah.Tezgah`). Kayıt `G.k.silah`.
- G/1–5 çeker, sağ tık nişan, sol tık ateş; kumandada sağ yön, LT, RT; telefonda Silah, Nişan, Ateş (düzen `s`). `Silah.Adim` her karede `Oyuncu.Adim`'dan önce çalışır, silah çekiliyken `Tokat` ona aittir.
- Vurulabilen şey `IVurulan` ile `Silah.hedefler`'e girer. Kan yok: tüy ve toz uçar, yaya düşer, söylenir, kaçar (`Yayalar.Vuruldu`, `Panik`). Sokakta ateş zabıtayı getirir; poligon ve baskın serbesttir (`Silah.Serbest`).
- Oda olayları `ates` (x silah no, s yön) ve `mermi` (vurulana). İşteyken vurulmazsın.
- Poligon: 40 sn talim, tabanca ödünç. Liman baskını: iki dalga, ilk sefer 600 TL. Denemeler `silah.txt`, `poligon.txt`, `baskin.txt`.

## 17. Halı saha maçı (Mac.cs)

- 5'e 5, 120 sn, kafesten seker, taç yok. Oyuncu `Oyuncu` olarak kalır, forması `Mac.Forma`; takım arkadaşları, rakipler ve kaleciler `Mac.AdamAdim`. Kamera `Kamera.mac` (yön tuşları ekrana göre). Şut `Tokat` + `Girdi.ates` (basılı tut), pas `Kacin`, top rakipteyken şut tuşu kapar. Telefonda düzen `f`.
- Zorluk ölçüsü: `mac oto 1` (kusursuz robot) 2–4 farkla kazanır, kıpırdamayan berabere kalır ya da 0-1 yenilir. Kaleci `Vur` içindeki `kurtar`, kapma `Kap`. Günde üç maç tam ödül. Deneme `mac.txt`.

## 18. Lunapark, halay, düğün konvoyu

- `Lunapark.cs`: dönme dolap, atlıkarınca, gemi; bilet 20 TL, içeriden bakılır (`Lunapark.Kam`), E ile inilir. Oyuncu kapıda durur, çizilmez.
- `Halay.cs` `Halay`: parkta Davulcu Duran. 24 ölçü, her ölçünün 4. vuruşunda HEY (Tokat ya da Zıpla; telefonda düzen `h`). Ezgi `Ses` `halay0..3`, 128 vuruş. Kamera `Kamera.sabit` (göstergeler açık kalır).
- `Halay.cs` `Dugun`: 5–9 dakikada bir dört arabalık konvoy (`Trafik.Ozel` + `RotaSur`). Önü kesilince zarf, üç kornada bahşiş. Denemede kendiliğinden gelmez: `dugun`, `dugun kes`, `dugun sil`.

## 19. Köpek ve tavuklar (Kopek.cs, Tavuk.cs)

- `Kopek`: parktaki sokak köpeği (21,2; 35,6). Üç dilim salam → dost olur, ad verilir; `KopekN.Izle` ile peşinden gelir, motora ve Tofaş'ın yan koltuğuna biner, sopa getirir, kavgada paça ısırır (`Kavga.PacaEr`), kedi kovalar. Kayıt `G.k.kopek`. Etkileşimi `Nokta.zayif`: yakında başka iş varsa öne geçmez.
- Odada köpek de görünür: hâlin `g` dizisinin 5. sayısı `Kopek.Tur`. Değişince `Oda.Duyur()` çağrılır.
- `Tavuk`: Hasan Emmi'nin çayırı. 60 sn, 9 tavuk; Kabadayı Horoz gagalarsa biri kaçar. Tanesi 10 TL, hepsi +40; günde üç kez tam ödül. Tokat atlayıştır (telefonda düzen `v`). Denemeler `kopek.txt`, `tavuk.txt`.

## 20. İskelede olta (Balik.cs)

- Hâller: Hazir, Ucar, Suda, Vurdu, Cek, Goster. Tokat atar ve vurur, `Girdi.ates` basılıyken sarar; gerginlik `Gosterge.cubuk`'ta. Türler ve fiyatlar `TUR`, içinde komik çöpler de var.
- Kova kayıtta kalır (`G.k.balik`): midyeciye hemen, Balıkçı Pullu'ya bir buçuk katına; kedilere verilirse itibar. Günde 14 balıktan sonra fiyat düşer. Deneme `balik.txt`.

## 21. Bilek güreşi ve terzi (Bilek.cs, Terzi.cs)

- `Bilek`: parktaki masa, sırayla beş rakip (`RAKIP`), ilk galibiyetler 30–250 TL. Rakip bastırırken basmak kolu uyuşturur. Bahis yok. Poz `Poz.Bilek` + `Insan.KolUzat` (iki eklemli kol uzatma, başka yerde de kullanılabilir); odadaki arkadaş bunu oturuyor görür.
- `Terzi`: beş sekme (şapka, gözlük, üst, pantolon, takı), ekran `Sergi`. Seçim `KGor`'da sayı olarak durur; görünüşü yalnız `Oyuncu.Giyim` → `Terzi.Giydir` kurar. Alınan parça `G.k.terzi.dolap`'ta kalır. Yeni parça **listenin sonuna** eklenir (kayıt ve ağ sıra numarası taşır). Odada `g` dizisinin 6–10. sayıları. Denemeler `bilek.txt`, `terzi.txt`.
- Kendi düğmesi olan küçük oyunlar `Isler.Kucuk` listesindedir: bu sırada kavga, silah ve köpek numarası çıkmaz.

## 22. Araç radyosu (Radyo.cs)

- Üç istasyon: Oynak FM (`SesMuzik` `OYN`), Dert FM (`DRT`), Mahalle Haber. B, telefonda Radyo düğmesi, kumandada sol yön; telefondaki İşler listesinden de değişir. Kayıt `G.k.radyo`, 0 kapalı.
- Yalnız araçta çalar; `SesMuzik.Sec` önce `Radyo.Hava`'ya bakar. Yeni istasyon: `IST` satırı, müziği varsa `SesMuzik.H`'ye ek ve `Ses.cs`'teki döngü sınırı. Deneme `radyo.txt`.

## 23. Odada ebelemece (OdaEbe.cs)

- Oda ekranında "Ebelemece". Olaylar: `ebecagri`, `ebevar`/`eberet`, `ebebas` (s: oyuncular, ilki ebe), `ebe` (s: `sıra.id`), `ebeson` (x: ebelik süresi ×100, s: oyun no). 120 sn, kurandan 48 m öteye çıkan da ebe sayılır.
- Dokunmaya yalnız o anki ebenin oyunu karar verir; sıra numarası küçük gelen `ebe` atılır. Ebe odadan düşerse listedeki ilk kişi devralır. Herkes kendi süresini bildirir. Deneme `ebe.txt` (sahte arkadaş `dost yaris <id> 5` ile çağrıyı kabul eder).

## 24. Yirmi yenilik: ortak parça (Oyuncak.cs, Panayir.cs)

- `Oyuncak`: küçük oyunların tabanı. Yeni oyun: kurucuda alanlar (`id, ad, alt, ikon, basla, ucret, x, z, yon, dugme, duzen`), `Basladi/Oyna/Kapandi/Dunya`, sonunda `Bitir(para, itibar, başlık, metin, iyi)`; `Eglence.L`'ye eklenir. `gezer` serbest yürür, `motorlu` araçta da sürer; `duzen` telefondaki düğmeler (h, v, y).
- Her oyunun deneme komutu `<id> [oto|birak]`, değerleri `<id>`, `<id>top` (bitirilen), `<id>rekor`, `<id>sayi`. Kayıt `G.k.eglence` (`KEglence`).
- Yerinde duran tezgâh ve tabelalar `Panayir.Dunya` / `Duvar.Dunya` içinde kurulur (mahalle kurulurken); `Kur()` içinde `Yazi.Ekle` çağrılmaz, yazılar o sırada basılmıştır. Sonradan değişen yazı `Yazi.TekAg`.
- Sokak: `Misket`, `Ucurtma`, `Sektirme.cs` (top, taş), `Zil`. Seyyar: `Simit`, `SeyyarIs.cs` (boyacı, oto yıkama), `Hurda` (Settar, motorla da toplanır). Lunapark ve çarşı: `PanayirOyun.cs` (teneke, güç kulesi), `CarsiOyun.cs` (karpuz, dondurmacı), `Fal` (günde bir, o günün kısmeti).
- Telefonda **Eğlence** uygulaması: günün işleri, bütün oyunların yeri, hava, albüm, kapaklar, rozetler (`Telefon.Eglencem`, `Eglence.Mahalle`). Telefon kapanınca açılacak pencere `Eglence.S(..., kapat: true)` ile verilir.
- Denemeler `sokak.txt`, `seyyar.txt`, `panayir.txt`, `mahalle20.txt`; `ulasim` komutu her oyun, duvar ve kapağa yürünebildiğini tarar.

## 25. Duvar, hareketler, fotoğraf, hava, kapaklar, rozetler

- `Duvar`: beş serbest duvar, dokuz hazır söz, beş renk (serbest metin yok). `Hareketler.cs` (`Hareket_`): N tuşu, kumandada sol yön; oda hâlinin poz sayısıyla arkadaşlar da görür (yeni poz `enum Poz` **sonuna** eklenir, `Oda.cs`'teki üst sınır da değişir).
- `Foto`: serbest kamera (`Kamera.sabit`), göstergeler kapalı. JPEG `Kopru.Foto` → `MK_Foto` → sayfada `foto.js` (İndir, Paylaş, Kapat). Sekiz yerlik albüm.
- `Hava`: açık, bulutlu, yağmur, kar, sis; 5–8 oyun saatinde bir değişir. `_Hava` (x kar örtüsü, y ıslaklık, z yağış, w kar payı): ışık `Gok.Guncelle`, yüzey `Yuzey.shader`, taneler `Yagis.shader` (tek ağ, köşe gölgelendirici). Yol tutuşu §28. Denemede kendiliğinden değişmez; `hava n 1` anında geçirir.
- `Kapak`: yirmi gazoz kapağı. `Rozet`: 36 rozet, her gün üç iş (40 TL, üçü bitince +100). Yeni oyun `Olay.Yay("eglence", id)` ile sayılır.

## 26. Martı Adası ve köprü (Harita.cs, DunyaAda.cs)

- Denizin karşısında, x 83–339, z 228–432. Yol ızgarası `HZ`'nin son üç satırı (250, 302, 354), sütunlar `ADA_I0..ADA_I1`; köprü `i = ADA_I0, j = KIYI_J` kenarıdır (`KOPRU_X`). Trafik, rota, yaya, mini harita ve zabıta aynı ızgarayı kullanır.
- Yükseklik: `Taban` arazi, `Kopru` tabliye, `Yuk` ikisinin büyüğü. `AdaUzak(x, z)` kıyıya işaretli uzaklık (eksi: içeride, su çizgisi ≈ −4); aynı formül `Deniz.shader` `Kiyida` içinde de vardır, biri değişirse öteki de değişir. `Kiyi(x, z, r)` en yakın kuru yer.
- `DunyaAda.cs` sırayla kurar: köprü, iskele, meydan (üç dükkân, martı heykeli), köy, spor alanı, zeytinlik, bağ, bostan, Martı Tepesi (yamaç paraşütü sahanlığı), fener, kıyı. Oyunların kullandığı yerler sınıfın başındaki `public const` satırlarındadır (`TRAM, POTA, YOL_B, MASA, GOLF_*, BALON, IP, MANGAL, BOS_*`); model kayarsa sabit de kayar.
- Deneme `ada.txt` (köprüden yürüyerek, motorla, Tofaş'la geçiş; tepe, fener, iskele, denize düşme), `ulasim` her noktaya yürünebildiğini tarar.

## 27. Ada ve yirmi yeni oyun (AdaDeniz.cs, AdaKir.cs, AdaSpor.cs, MahalleYeni.cs)

- Hepsi `Oyuncak`. Deniz: `Vapur` (mahalle iskelesi ↔ ada, 15 TL, oyun yokken de tarifeyle gider), `MartiSimit`, `Tekne`, `Fener`, `Fisek`. Kır: `Hazine`, `Zeytin`, `Esek`, `Balon`, `Parasut`, `Bostan`. Spor: `Trambolin`, `Basket`, `Bowling`, `MasaTenisi`, `MiniGolf`, `IpAtla`. Köy ve mahalle: `Saklambac`, `Anten`, `Gazete` (motorla).
- Taşıtlı oyun: her karede `tasi = (yer, dönüş)` yazar; oyuncu oraya oturtulur, çarpışma ve yürüyüş atlanır. Bitince `birak` (x, z, yön) verilmişse oraya, verilmemişse en yakın kuru ve boş yere konur. Uzaktayken "Bırak" oyuncuyla gezer (`Eglence.ayril`). Arkadan kamera `Izle`, dalga yüksekliği `DalgaY` (gölgelendiriciyle aynı formül).
- Çok kemikli çizimde (`Nesne.m[i]` dünyaya dağılmış) `t.position` çizimin ortasında olmalı, yoksa uzaktan bakınca kaybolur.
- Kendi kendine oynayan `oto` yürüyüşü `Girdi.sYon` / `sKos` ile yapar (`Girdi.yon` o karede geç kalır). Denemeler `ada20.txt`, `ada20b.txt`.

## 28. Kaygan yol ve kar izi (Hava.cs, KarIzi.cs)

- `Hava.Tutus`, `Fren`, `Yavas`, `Kaygan` yağış ve kar örtüsünden hesaplanır; motor, Tofaş, trafik, rakipler ve yürüyen oyuncu bunları kullanır. Yağmurda fren uzar ve arka kayar, karda daha çok. Tofaş kolay kalmalı: ayar değişirse `kaygan.txt` ve `tofas.txt` birlikte çalıştırılır.
- `KarIzi`: kar örtüsü varken oyuncu, yayalar ve araçlar yerde ayak ve teker izi bırakır; kar yağdıkça ağır ağır dolar, eriyince silinir.
