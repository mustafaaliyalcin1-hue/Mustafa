# GTA 7 modelleri

Tüm GLB'ler metre cinsinden; meshopt + webp ile sıkıştırıldı (three.js'te MeshoptDecoder gerekli).
Her modelin yanında aynı adlı .json: ölçüler, menteşe ve nokta konumları (glTF koordinatı [x, y, z]).

## Arabalar (taksi, polis, sedan, spor, spor2, ambulans, van, suv, hatch)
- Eksen: ön +X, sürücü (sol) tarafı -Z, yukarı +Y. Köken: aks ortası, yerde.
- Düğümler: Govde (boya malzemesi "Boya"), Cam, Far, Stop, Direksiyon, Nokta_Koltuk_Sol,
  Kapi_On_Sol / Kapi_On_Sag / Kapi_Arka_Sol / Kapi_Arka_Sag (köken menteşede), Kaput, Bagaj,
  Aks_On_Sol / Aks_On_Sag (direksiyon dönüşü, Y ekseni), Teker_* (dönüş).
- Klipler: Kapi_*_Ac / Kapi_*_Kapat, Kaput_Ac, Bagaj_Ac, Teker_Don, Direksiyon_Sol / Direksiyon_Sag.
- Sol kapı -65°, sağ kapı +65° (Y ekseni). Kaput ve bagaj yukarı açılır.
- sedan, spor, spor2, ambulans, van: yalnız ön kapılar ayrı. suv ve hatch: 4 kapı + bagaj kapağı.
- suv ve hatch sıfırdan Blender'da yapıldı (mkcar.py), lisans sorunu yok.

## Sürücü (surucu.glb)
- Mixamo adlı iskelet, kök ayakta, kök hareketi yok, 30 fps, 26 klip.
- Surus_Otur: kökü arabanın Nokta_Koltuk_Sol düğümüne koy, yüz +X.
- Motor_Sur (döngü) ve Motor_Bin (30 kare): kökü motosikletin Nokta_Koltuk düğümüne koy, yüz +X.
- Silahlar RightHand kemiğine bağlanır.
- Kapi_It: bina kapısını itme; kapının Kapi_Ac klibini karakterin 8. karesinde başlat.

## Motosiklet (moto.glb)
- Blender'da sıfırdan yapıldı (moto.py), 1.416 üçgen, 96 KB. Kök Araba_moto, köken iki aks ortası, yerde, ön +X.
- Düğümler: Govde (boya malzemesi Boya), Stop, Teker_Arka, Nokta_Koltuk [-0.22, 0.45, 0].
- Ön takım: Catal_Egim (sabit 24,3° eğim, direksiyon kafasında [0.43, 0.93, 0]) > Aks_On (gidon dönüşü, yerel Y ekseni) > Gidon, Far, Teker_On.
- Teker yarıçapı 0,31 m, akslar x = ±0,71. Klipler: Teker_Don, Direksiyon_Sol, Direksiyon_Sag (±30°).

## Bina kapıları (bina_kapi_ahsap.glb, bina_kapi_cam.glb)
- Duvar boşluğu: 1.00 m genişlik × 2.10 m yükseklik. Kasa derinliği 0.15 m, profil 0.05 m.
- Kanat 0.894 × 2.037 × 0.045 m, alt boşluk 0.01 m; kanadın arka yüzü kasanın arka yüzüyle aynı hizada.
- Köken: boşluğun alt ortası, duvarın dış yüzü (z=0). Dışarı +Z, kapı içeri (-Z) açılır.
- Menteşe [-0.447, 0, -0.15], Y ekseni 0 → +90°. Klipler Kapi_Ac (30 kare), Kapi_Kapan (36 kare).
- Nokta_Itme: karakterin itmeye başladığı yer.

## Sokak eşyaları (sokak_esyalari.glb)
- Kök düğümler: Sokak_Lambasi, Bank, Cop_Kutusu, Trafik_Isigi, Yangin_Muslugu (hepsi orijinde, adıyla klonla).
- Trafik_Isigi_Isik_Kirmizi / _Sari / _Yesil ayrı düğüm: yanmayanları gizle.

## Dokular (doku/, webp)
Şehir: asfalt, yol_serit, yaya_gecidi, kaldirim, bordur, cephe_tugla, cephe_siva, cephe_beton, cephe_cam,
dukkan_on, cati, cim, kapi_ahsap. Araba: lastik, jant, far, stop, sinyal, koltuk, ic_panel, cam_arac, boya_kir.

## Lisans (CC-BY 4.0, oyunda isim verilmeli)
- sedan (Murphy '92), taksi (Canyon '75 Taxi), polis (Fairheaven '80), spor (JDM Sport '99),
  spor2 (Cheetah '84): Daniel Zhabotinsky, Sketchfab.
- ambulans ve van ("russian ambulance"): REM_Yankee, Sketchfab.
- suv, hatch, motosiklet, sürücü, kapılar, sokak eşyaları, dokular: bu çalışmada sıfırdan yapıldı.
