# AYÇEKEN · tasarım ve modül sözleşmesi

Tarayıcıda oynanan, derlemesiz 3B üçüncü şahıs keşif-macera oyunu (three.js r170, ES modül). Dil Türkçe. Hedef: ~30–45 dk'lık, baştan sona bitirilebilen, bilgisayarda klavye/fare/kumanda, telefonda dokunmatik.

## 1. Oyun
**Dünya.** Ay bir gece çatlayıp denize döküldü; o günden beri gelgit durdu, deniz uyudu, kıyılar tuza kesti. **Yosa**, Suskun Körfez'in son gelgit bekçisi: ufak tefek, istiridye kabuğundan geniş siperli bir şapka, yamalı su geçirmez pelerin, porselen gibi pürüzsüz yüzünde iki iri göz, elinde kanca uçlu uzun bir asa. Asanın ucunda ipe bağlı balon gibi yüzen, yumruk büyüklüğünde bir ay: **Dolun** (ayın çekirdeği; konuşmaz, tınılar ve ışıkla anlaşır). Yosa ayı çekince deniz kabarır, bırakınca çekilir. (Yosa'dan söz ederken cinsiyet belirtme.)
**Amaç.** Dört bölgenin susmuş **Med Çanı**nı çaldır; her çan bir yetenek verir. Dördü çalınca Kör Burun'un kapısı açılır: **Kör Fener**, ışığını yitirince yürümeye başlamış dev bir deniz feneri. Işığını geri ver, ay yeniden doğsun.
**Ana mekanik: gelgit.** Üç kademe: çekik (deniz y=−4), orta (y=0), kabarık (y=+4). Bütün dünya aynı anda değişir (~4 sn). Çekik: batık yollar, mağaralar. Kabarık: yüzerek çatılara/yükseklere, sallar yükselir. Kabarık yetenek ister (`kabar`, Tuzla çanı verir); başta yalnızca çekik ↔ orta.
**Yetenek sırası.** Önce Tuzla (kabar). Sonra Çarşı (çift zıplama), Koru (süzülme), Gemi (dolunay atışı) istenen sırada: bu üçü BİRBİRİNİN yeteneğini ZORUNLU tutamaz (gizli kırıklar tutabilir). Tuzla kabarık olmadan bitmeli. Burun'da hepsi vardır.
**Bölge bulmacası.** Her bölgede 3 **ay aynası** (Dolun'u fırlatıp vurunca yanar; farklı kademelerde/farklı becerilerle ulaşılır) → üçü yanınca çanın kafesi açılır → çana asayla ya da ayla vur → bölge canlanır (`can` olayı), ödül.
**Dövüş.** Asa 3'lü kombo, kaçınma, ay atışı (geri döner), ve deniz: tuz yaratıkları suda erir, su yaratıkları çekik denizde karada çırpınır.
**Düşmanlar.** `tuzcuk` tuz kristalinden topaç gövdeli üç bacaklı yaratık, atılır; suya girerse erir. `murek` mürekkep-cam denizanası, suda yüzer mürekkep tükürür; sular çekilince karada savunmasız. `pasli` paslı çapa başlı ağır zırhlı yürüyücü; asa işlemez, ayla sersetilince ense çanağı açılır. `cirpi` yırtık yelken bezinden uçan yaratık, pike yapar.
**Toplanacaklar.** İnci (para, toplam ~150), 12 ay kırığı (bölge başına 2–3, gizli; her 3'ü +1 can). Kabuk Nine (Fener Köyü'nde çaydanlıkta yaşayan yaşlı keşiş yengeci) incilerle yükseltme satar: can, asa, ay, nefes.
**Yüzme.** Yüzeyde yüzülür; soğuk su nefesi tüketir (~16 sn, sığda dolar); biterse 1 hasar ve son sağlam zemine dönüş.
**Özgünlük şartı.** Hiçbir oyunun/filmin karakteri, adı, logosu, müziği, görünüşü taklit edilmez. Dışarıdan model/doku/ses alınmaz, hepsi kodla üretilir.

## 2. Görsel dil
Ebedî alacakaranlık: çivit gece, kehribar fener ışığı, deniz yeşili yakamoz, mercan. Resim kitabı gibi: iri okunaklı silüetler, yumuşatılmış/pahlı kenarlar, elle boyanmış hissi veren vertex rengi (üstte açık-sıcak, altta koyu-soğuk, köşelerde koyu), ölçülü parlama. Düz gri kutu, çıplak küp, tekdüze renk YOK: her yapıda pah, eğiklik, renk sapması, aşınma, ayrıntı (kapı, pencere, halat, perçin, midye) olsun. Metinler sade Türkçe; süs emojisi yok.
Ölçü: 1 birim = 1 m, Yosa 1.5 m. Kapı 2.2 m. Basamak ≤.45 otomatik çıkılır. Tek zıplama ≤1.3 m yükseklik, ≤4.5 m boşluk; çift zıplama ≤2.6 m / ≤7.5 m. Sudan en fazla .9 m yukarıdaki kenara çıkılır (deniz +4 → kenar ≤4.9). Zeminde derinlik >1.0 m ise yüzülür.
Bütçe (telefon!): bölge başına ≤70 çizim çağrısı, ≤120 bin üçgen; geometrileri malzemeye göre birleştir (`mergeGeometries`) ya da `InstancedMesh`. Gerçek ışık ekleme; `G.gok.isik(...)` kullan. castShadow yalnızca iri parçalarda. Kare başına bellek ayırma yok. CanvasTexture ≤512 px.

## 3. Dünya koordinatları
x doğu, z güney, y yukarı. Dünya [-200,200]². `js/veri.js` BOLGE: hub(0,0 r38) tuzla(-120,10 r52) carsi(10,125 r50) koru(125,0 r52) gemi(-70,-120 r50) burun(75,-130 r34). `js/zemin.js` yükseklik alanı; bölgeler arası kum setleri y≈−2.3 (çekikte kuru). Setler: hub–tuzla, hub–carsi, hub–koru, hub–gemi, gemi–burun, koru–burun.
Bölge zemini: `bolgeler/<id>.zemin.js` → `export function zemin(lx, lz, a, {gurultu,fbm,yumusak,karis}) { return yükseklik }` (yerel koordinat, a = varsayılan; r'nin dış %10'unda varsayılana karışır; saf fonksiyon, 1.25 m ızgaraya örneklenir: ince duvarları mesh+kutu yap).

## 4. Modül biçimi
`js/<ad>.js` ve `bolgeler/<id>.js`: `export function kur(G[, B])` (async olabilir) → `{ guncelle?(dt,t), hazir?(), ...api }`; `G.<ad>` olur. `hazir()` her şey kurulunca bir kez. Kurulum sırası: malzeme, ayarlar, grafik, giris, ses, gok, su, arazi, nesne, esya, efekt, karakter, oyuncu, ay, kamera, dusman, boss, gorev, kayit, cevrim, arayuz, bölgeler. Kurulumda henüz olmayan modüle dokunma; çalışırken `G.x?.y?.()` kullan. Dosya yoksa `js/taslak.js` devreye girer. three: `import * as THREE from '../vendor/three/three.module.min.js'`; eklentiler `'../vendor/three/addons/utils/BufferGeometryUtils.js'`, `postprocessing/*`, `math/SimplexNoise.js` (vendor'dakiler; başkası yok). Yalın `'three'` adı kullanma: import haritası yok, iOS 15 onu tanımıyor.

### Çekirdek (`main.js`, `fizik.js`, `veri.js`, `zemin.js` — birleştiricinin, DEĞİŞTİRME)
- `G.mod`: 'yukleniyor' | 'menu' | 'oyun' | 'duraklat' | 'diyalog' | 'olum' | 'final'. `G.modAyarla(m)`; `G.oynuyor` = mod==='oyun'. Duraklamada oyuncu/ay/dusman/boss/gorev/fizik güncellenmez; diğerleri güncellenir.
- `G.on(ad,f)` / `G.yay(ad,v)`; `G.t`; `G.telefon`; `G.sahne`, `G.kam`, `G.render`; `G.uniform = {t, su, oyuncu(vec3), ay(vec3)}` (paylaşılan uniform nesneleri; oyuncu.js ve ay.js kendi konumunu yazar).
- `G.gelgit = {seviye (şu anki deniz y), hedef, kademe −1|0|1, hiz, ayarla(k)→bool, ani(k)}`.
- `G.durum` (kayda giren her şey, bkz. main.js yeniDurum): can, canMax, inci, inciler{id}, kiriklar{id}, aynalar{'tuzla-0'}, canlar{tuzla}, yetenek{kabar,ciftZipla,suzul,dolunay}, yukseltme{can,asa,ay,nefes}, gorev{}, kontrol, bossBitti, sure, olum. Kayıttan devam edilince 'basla' olayıyla modüller görünümlerini durumdan yeniler.
- `G.basla(durum?)` yeni oyun / devam.
- `G.fizik` (fizik.js başındaki yorumlar): `kutu({x,y,z,hx,hy,hz,ry,egim,tur,gecirgen,kameraGecer})` (DÜNYA koordinatı, y merkez, h* YARI boy, ry = mesh.rotation.y), `silindir({x,z,r,y0,y1})`, `yuzen({...,bord,altMin,ustMax,nesne})`, `hareketli(o, guncelle(dt,t,c))`+`tasi`, `sil`, `zemin(x,z,yUst)`→{y,c,tur}, `hareket(e,dt)`, `isin(o,d,max,yari)`→uzaklık, `yukseklik(x,z)`. tur: 'tas','ahsap','kum','islak','metal','tuz','ot' (adım sesi).
- `G.hedefler[]`: vurulabilir her şey {pos(Vector3, merkez), r, tur, aktif, kilit(bool: nişan kilitlenebilir), hasarAl(miktar, yon Vector3, kaynak 'asa'|'ay'|'dolunay'|'gelgit')→bool etkili mi}. Düşman, boss zayıf noktası, ayna, çan, kap kendini ekler/çıkarır (aktif=false).

### Modül API'leri (adlar SABİT)
- `malzeme`: `al(ad,{renk,vc,cift,puruz,metal,duz})`, `parlak(renk,guc)`; ad listesi malzeme.js başında.
- `ayarlar`: `deger {muzik,efekt,hassasiyet,tersY,kalite:'oto'|'dusuk'|'orta'|'yuksek',titresim,sarsinti,solak}`, `yaz(ad,v)` → localStorage + `yay('ayar',{ad,v})`.
- `grafik`: `ciz(dt)` (post zinciri), `kalite` 0|1|2, `gorus` (m), `flas(renk,guc,sure)`, `vinyet(guc)`; `yay('kalite',n)`.
- `giris`: `hareket{x,y}` (−1..1, y ileri), `bakis{x,y}` (bu karedeki radyan; x + = sağa bakış), `basti(ad)` (bu karede), `basili(ad)`, `sanal(ad,bool)`, `cihaz` 'klavye'|'kumanda'|'dokunma' (değişince `yay('cihaz',c)`), `titret(ms,guc)`, `etiket(ad)` → o cihazdaki tuş yazısı. Eylemler: zipla, vur, at (basılı tut = dolunay), kacin, etkiles, gelgitArti, gelgitEksi, kilit, duraklat, harita, isaret, isaret1…6.
  Klavye: WASD, Boşluk zıpla, sol tık/J vur, sağ tık/K at, Shift kaçın, E etkileş, R kabart / F çek (ayrıca fare tekerleği), Q/Tab kilit, Esc duraklat, M harita, çevrim içinde T ya da 1–6 işaret. Fare bakışı pointer lock ile.
- `gok`: `isik({x,y,z,renk,guc,menzil,titre,takip:Object3D})`→tutamaç{guc,sil()} (sınırlı sayıda gerçek PointLight en yakınlara dağıtılır + hâle sprite'ı herkese), `gunes` (gölgeli yönlü ışık), `ruh(ad)`; bölgeye göre sis/ışık rengi geçişi; `ayDoldu()` finalde ayı yeniden doğurur.
- `su`: `dalga(x,z)`→ yüzey farkı m (|·|≤.3), `sicrat(x,z,guc)` halka/sıçrama.
- `nesne`: `ayna(o)`, `can(o)`, `kontrol(o)` (yerleşimden çağrılır), `kontrolYeri(id)`→{x,z,yon}, `aynalar(bolge)`→{yanan,toplam}, `yerler()`→ harita işaretleri. Olaylar: 'ayna'{bolge,no}, 'kafes'{bolge}, 'can'{bolge}, 'kontrol'{id}.
- `esya`: `inci(o)`, `kirik(o)`, `kap(o)` (kırılır çömlek, inci düşürür), `dusur(x,y,z,adet)`. Olaylar 'inci'{adet}, 'kirik'{id}.
- `efekt`: `patlat(pos, tur)` tur: tuz, murekkep, su, toz, kivilcim, ay, kumas, pas, sifa; `halka(pos,renk,r)`; `iz(object3D,renk)`→{sil()}; ortam zerrecikleri.
- `karakter`: `grup`, `asaUcu` (Object3D), `basUcu`, `guncelle(dt)` → `G.oyuncu.anim`'i okur.
- `oyuncu`: `pos` (ayak), `vel`, `yon` (rad; 0 = +z), `yerde`, `suda`, `nefes` 0..1, `anim {hal,t(hal başladığından beri sn),hiz,yon,vurus}` hal: dur,yuru,kos,zipla,cift,dus,in,yuz,suzul,kacin,vur1,vur2,vur3,at,sarj,gelgit,hasar,ol,etkiles,sevinc; `isinla(x,z,yon,y?)`, `hasarAl(n,kaynakPos)`, `iyilestir(n)`, `itme(vec)`, `kilitle(sn)`. Olaylar: 'zipla','inis'{hiz},'adim'{tur},'vurus'{no},'hasar'{n},'olum','can'… DİKKAT 'can' olayı ÇAN içindir; sağlık değişimi olayı 'saglik'.
- `ay`: `pos`, `durumAdi` 'takip'|'atildi'|'donuyor'|'sarj'|'cekiyor', `hedef` (kilitli/önerilen hedef ya da null), `kilitli`. Gelgit tuşlarını o okur. Olaylar 'ayAt','ayVur'{hedef},'gelgit'{kademe,eski},'gelgitKilitli'.
- `kamera`: `aci` (yatay; kameranın baktığı yön, yon ile aynı ölçü), `egim`, `sarsi(guc,sure)`, `odakla(pos,sure,{mesafe})` kısa sinematik bakış, `arkaya()`.
- `dusman`: `koy({tur,x,y,z,yon,devriye})`, `liste`, `temizle()`. Dinlenince ('kontrol' olayı) ve ölünce yeniden doğar. Olay 'dusmanOldu'{tur,pos}.
- `boss`: arenaya girince başlar; `aktif`, `can`, `canMax`, `ad`, `asama`. Olay 'bossBasla','bossAsama','bossBitti'.
- `gorev`: `metin` (kısa hedef), `hedefYer` {x,y,z}|null, NPC diyalogları, öğretici, `etkilesimler[]` {x,y,z,r,yazi,kosul?,is()}; `etkilesimYakin` şu an basılabilecek olan ya da null. Olay 'gorev'{metin}.
- `kayit`: `var()`, `yukle()`→durum, `yaz()`, `sil()`, `ozet()`; 'kontrol','can','kirik','satinal' olaylarında kendiliğinden yazar. localStorage `ayceken:` öneki.
- `arayuz`: `bildir(yazi,{alt,sure,tur})`, `diyalog([{kim,yazi}], bitince)`, `dukkan(urunler, al(id))`, `ekran(ad)`; HUD'u G'den okur; mod'a göre ekran gösterir.
- `ses`: `cal(ad,{pos,guc,perde})`, `muzik(ruh)` ruh: menu,hub,tuzla,carsi,koru,gemi,burun,boss,final; olayları kendisi dinler, ilk dokunuşta `ac()`.

### Bölge modülü
`export function kur(G,B)`: B = {id,ad,x,z,r,grup (konumu bölge merkezinde, YEREL koordinatla ekle), dx(lx),dz(lz) yerel→dünya, y(lx,lz) arazi yüksekliği}. Çarpışma kutuları DÜNYA koordinatı ister. Etkileşim dışında oyun mantığı yok; hareketli platform/kapı olabilir. 'can'{bolge} olayında bölge canlanır (ışıklar yanar, renk gelir); 'basla' olayında duruma bakıp aynısını sessizce uygular.
`export const yerlesim = { aynalar:[{x,y?,z,yon,giris?}], can:{x,z,y?,yon}, kontroller:[{id,x,z,yon}], dusmanlar:[{tur,x,z,y?,devriye}], inciler:[{x,z,y?}], kiriklar:[{id,x,z,y?}], kaplar:[{x,z,y?}] }` yerel koordinat; y yoksa arazi üstü (platform üstündeyse y ver).
Kapalı yerdeki ayna (mağara, hamam, ambar) `giris:{x,z,ust,ic(x,z)}` alır: x,z kapının önü, `ust` tavan yüksekliği (dünya y), `ic` yerel noktanın içeride olup olmadığı. Oyuncu dışarıdayken görev işareti kapıyı gösterir, hedef yazısı `diyalog.js` `GIRIS['<bölge>-<no>']` olur (deniz çekilmemişken / çekikken); içerideyken işaret aynaya döner. Yeni kapalı ayna eklenince ikisi de yazılmalı (sınama: `tam-test.cjs kapali`).

## 5. Çevrim içi (arkadaşlar aynı odada, aynı körfezde; en çok 6 kişi)
Sunucu yok: `js/oda.js` herkese açık dört MQTT sunucusuna aynı anda bağlanır (oyunu bilmez, paket taşır; sıra numarası, yankı, nabız, donan sayfaya süre tanıma). `js/cevrim.js` (`G.cevrim`) oda mantığı ve paket denetimi, `js/dost.js` arkadaş görüntüsü (gerçek Yosa modeli, pelerin rengi `karakter-pelerin.js`), `js/cevrim-dusman.js` düşmanlar, `js/boss.js` içindeki `ag*` işlevleri Kör Fener, `js/arayuz-oda.js` ekranlar + isim etiketleri + işaret paleti (`css/oda.css`).
- **Ortak:** gelgit (sayacı büyük olan geçerli), aynalar, çanlar ve yetenekler, ay kırıkları, düşmanlar, Kör Fener (canı kişi başına +%50, en çok ×3). İlerleme yalnızca eklenir, birleşimi alınır. **Kişisel:** can, inci, küp, yükseltme, fener taşı, konuşmalar.
- **Yönetim:** düşmanı en yakın etkin oyuncu, Kör Fener'i tek oyuncu oynatır; öbür ekranlarda "kukla"dır (ağdan gelen durumu canlandırır, kendi oyuncusuna kendi ekranında vurur). Kuklaya vurulan darbe yönetene olay olarak gider. Yönetim sayacı (`n`) büyük olan geçerli, eşitlikte kimliği küçük olan. Yöneten susarsa ~1,3 sn'de başkası devralır.
- **Dünya kimse için durmaz:** `G.cevrim.acik` iken duraklatma, diyalog ve ölümde fizik/dusman/boss sürer; oynamayan oyuncuya kimse saldırmaz. Yeni düşman türü `ek/ekAl/kukla` yazmalı; rastgele olan her şey pakette taşınmalı.
- **Kayıt:** oda ayrı yuvaya yazar (`ayceken:oda:<KOD>`, son 6 oda); tek kişilik kayda hiç dokunulmaz.
- **Güvenlik:** ağdan gelen her alan aralık denetiminden geçer; serbest yazı taşınmaz (ad, renk, işaret hazır listeden sıra numarası). `innerHTML`'e ağdan gelen metin girmez.
- **Adres:** `?oda=KOD` davet ekranını açar. Yerel deneme: `node arac/mqtt-yerel.cjs 9001`, sayfa `?mqtt=ws://127.0.0.1:9001`.
- **Test:** `node arac/oda-test.cjs [ekran|ortak|dusman|kopma|saldiri|olum|boss] [--foto klasör] [--gecikme 90,80]` (yerel sunucu + 2–3 gerçek tarayıcı; gecikme uzak sunucuyu taklit eder). Olaylar: `odaAcildi {kod,kisi}`, `odaKapandi`, `odaDegisti`, `dostIsaret {id,n,ben?}`; uzaktan gelen 'ayna'/'can'/'kirik'/'gelgit' olaylarında `uzak` alanı doludur.

## 6. Sahiplik ve kurallar
Herkes yalnızca KENDİ dosyalarını yazar. Başka dosyada hata görürsen raporunda söyle. git komutu çalıştırma (commit'i birleştirici yapar). Kod sıkı ama okunur; dosya başına kısa Türkçe açıklama. Dosyayı hep çalışır durumda kaydet (başkaları aynı anda test ediyor).
**Test:** `node arac/foto.cjs "<sorgu>" /tmp/ayceken/<ajan>/x.png [--t sn] [--js "kod"] [--telefon|--dikey] [--boy 960x540] [--arayuzsuz]` (kullanım dosyanın başında). Sorgular: `oyna` (menüyü atla), `basla=x,z,yon`, `gelgit=-1|0|1`, `yetenek=` (hepsi) , `kam=x,y,z,hx,hy,hz` (serbest kamera), `kapat=modul,modul`. Yazılım çizimi yavaştır ve 4 çekirdek 20 ajan arasında paylaşılıyor: küçük boy kullan, gereksiz çekim yapma, ama işini MUTLAKA gözünle gör (Read ile png'yi aç) ve en az iki tur iyileştir. Playwright'ı elle kurma, kendi tarayıcını açma: hep foto.cjs.
