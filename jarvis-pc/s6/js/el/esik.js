// Bütün el takibi eşikleri TEK yerde. Uzunluk metre, süre saniye, açı derece, hız m/sn.
// Kıvrım ölçüsü: 0 = dümdüz parmak, 0.65 = 4 cm kulpu kavrayan el, 1 = sıkı yumruk.
// Uzunluklar yetişkin eline göredir; gereken yerde el boyuna (olcek) oranlanır.
export const ESIK = {
  suzgec: { enAz: 2.2, beta: 14, turev: 3.0 },   // One Euro: dururken 3 Hz (titremez), 1 m/sn'de ~23 Hz (gecikmez)
  takip: {
    kopru: 0.20,          // bu kadar kısa kayıpta son poz korunur
    tutarkenKopru: 0.40,  // elde bir şey tutuluyorsa daha sabırlı (panel elden düşmesin)
    donusBekle: 0.15,     // el yeniden görününce bu süre hareket tanınmaz
    donusCimdik: 0.08,    // ... ve çimdik başlatılmaz
    ziplama: 0.25,        // tek karede bu kadar sıçrayan poz "yeni el" sayılır
  },
  boy: { ref: 0.0905, enAz: 0.6, enCok: 1.35 },  // bilek–parmak kökü ortalaması; olcek = boy/ref
  kivrim: { duz: 18, yumruk: 172 },              // kök + orta + 0.5×uç boğum açısı toplamı (derece)
  cimdik: {
    gir: 0.031, cik: 0.050,   // başparmak–işaret ucu (× olcek). Kamera uçları etin ortasından ölçer: gözlükten geniş
    xrEk: 0.030,              // tarayıcı "selectstart" derse bu mesafeye kadar kabul
    xrBirak: 0.020,           // tarayıcı "selectend" derse bu mesafenin üstünde bırak
    birakSure: 0.050,         // çıkış eşiği bu kadar aşılı kalmalı (tek kare gürültüsü bırakmasın)
    yumruk: 0.62,             // işaret ucu–işaret kökü / boy bunun altındaysa yumruktur, çimdik sayılmaz
    digerHiz: 2.4,            // orta-yüzük-serçe bu hızla (kıvrım/sn) kapanıp açılırken bekle: yumruk yapılıyor olabilir
    kavrama: [0.60, 0.50],    // işaret ve diğerleri birlikte bu kadar kıvrıksa bardak/kulp tutuluyordur
  },
  yuz: { gir: 0.62, cik: 0.50 },                 // avuç normali · başa yön: üstünde "avuç yüze dönük" (Meta sistem hareketi)
  gorus: { aci: 42, aciKal: 52, yakin: 0.16, uzak: 0.85 },   // hareketler yalnız bu koni ve uzaklıkta
  avuc: { ileri: 0.42, yukari: 0.70, egim: 0.40 }, // ileri: -normal·başaYön; yukarı: normal.y ve yüze doğru en çok eğim
  soguma: 0.6,                                   // her hareketten sonra
  tutSonrasi: 0.35,                              // çimdik/tutma bitince bu süre hareket yok
  ac: {
    kapali: 0.55,         // ortalama kıvrım: kapalı/gevşek yumruk
    kapaliSure: 0.14,     // önce bu kadar kapalı ve sakin dursun
    acik: 0.20, parmak: 0.36, // ortalama ve en kıvrık parmak
    yayilim: 0.75,        // işaret–serçe ucu açıklığı / boy (parmaklar yayılmış)
    sure: 0.45,           // kapalıdan açığa en çok
    tut: 0.06,            // açık hâlde bekleme
    surat: 0.55, acilirkenSurat: 1.5, yol: 0.18, // el yerinde patlamalı, uzanırken değil
  },
  kapa: {
    acik: 0.24, parmak: 0.42, acikSure: 0.25, surat: 0.35,
    yumruk: 0.84, yumrukParmak: 0.68,  // 4 cm kulp kavrayan el 0.65, yumruk 1.0
    enAz: 0.05, enCok: 1.6, tut: 0.10, yol: 0.10, yumrukSurat: 0.55,
    acSonrasi: 1.0,       // HUD açıldıktan hemen sonra kapanmasın
  },
  savur: {
    sakinHiz: 0.5, sakinPencere: 0.30, basla: 0.8,
    tepe: 1.35, yol: 0.20, oran: 0.80, sure: 0.50,
    dikey: 0.36,          // el, baştan en çok bu kadar aşağıda (masadaki uzanma değil)
    avuc: 0.50,           // |normal·yön|: avuç ya da el sırtı süpürme yönüne bakıyor
    duzlemTepe: 1.7, duzlemYol: 0.30, // avuç ileri bakarken (el sallamaya benzer) daha katı
    durus: 0.55,          // hız tepenin bu oranına inince bitti say
    onay: 0.03, duzlemOnay: 0.12,     // geri dönerse (sallama) iptal için bekleme
    geri: 0.30, kivrim: 0.38, isaret: 0.35, isaretDiger: 0.50,
    erken: 1.5,           // avuç süpürme yönüne bakarken yol bu kat aşılınca beklemeden tetikle
    gorusKal: 64,         // süpürürken el bu açıya kadar çıkabilir
    hedefAci: 14,         // süpürme yayına bu kadar yakın panel hedeftir
  },
  dinle: {
    yan: 0.085, sakak: [0.01, 0.0], kulak: [-0.035, -0.10], // başa göre [yukarı, ileri]
    gir: 0.070, kal: 0.095, cik: 0.16, sure: 0.35,
    isaret: 0.40, diger: 0.55, yon: 0.15,
    korYakin: 0.20, korHiz: 0.15, korSure: 0.60, // kulağın yanı kamera dışında kalabilir: oraya giderken kaybolan el sayılır
  },
  tamam: { // Jarvis'i çağıran yuvarlak işaret: baş + işaret parmağı halka, öbür üçü dik
    gir: 0.044, tam: 0.037, kal: 0.054,        // başparmak–işaret ucu (× olcek): aday, sayılır, bırakıldı
    parmak: 0.40, ort: 0.25, pay: 0.07,        // orta, yüzük, serçe: her biri ve ortalaması en çok bu kadar kıvrık (rahat çimdik ~0.35); sürerken pay kadar gevşek
    dik: 0.50, dikKal: 0.35,                   // parmaklar yukarı baksın (ileri.y): sıradan çimdik öne bakar
    gorus: 54, gorusKal: 62,                   // baktığın yönden en çok bu kadar uzakta (kameralar görür, kucaktaki el sayılmaz)
    surat: 0.35, sakin: 0.06, dur: 0.14,       // el bu hızın altına inince durmuş; süre yalnız neredeyse hareketsizken sayılır
    yol: 0.040,                                // durduktan sonra bu kadar giderse bir şey sürüklüyordur: sıradan çimdik
    sure: 0.50, yakinSure: 0.80, sahneSure: 1.20, don: 0.975, // bilgisayar: hedef üstünde ve çizimde daha uzun; el ~13° dönerse modeli çeviriyordur
                                                            // çizim/oyun sırasında ya da bir modelin dibinde daha uzun
    tik: 0.60,                                 // bundan kısa sürdüyse dokunuştu: geç de olsa basılır
    gevsek: 0.10,                              // şekil bu kadar kısa bozulursa gürültüdür
  },
  imha: {
    karsi: 0.45, karsiGevsek: 0.15, enAz: 0.28, enCok: 1.15, acik: 0.50, sure: 0.12,
    hizEnCok: 4.5, gorus: 56,
    son: 0.30, yaklas: 0.14, kivrim: 0.62, tut: 0.06, zaman: 1.8, dikey: 0.55,
  },
  isin: {
    omuz: [0.17, -0.20, -0.04],  // baştan omuza: yana, yukarı, ileri
    govdeYari: 0.5, govdeAci: 35, // gövde yönü başı bu yarılanmayla izler, en çok bu kadar geride kalır
    elPayi: 0.22,         // ışın yönünde elin kendi doğrultusunun payı (ince ayar için)
    suz: { enAz: 1.5, beta: 12, turev: 2.5 }, // yön için ek One Euro (birim vektör, 1/sn)
    bos: 1.4, enCok: 6,
    geri: 0.07,           // çimdik anında bu kadar önceki ışın kullanılır
    donmaAci: 2.0,        // el bu kadar dönene dek nişan donuk kalır
    yapis: 1.3, yapisKal: 2.2, kucuk: 7, // küçük hedefe (açısal yarıçap < kucuk) derece cinsinden yapışma
    gorus: 62,
  },
  dokun: { ustunde: 0.08, kenar: 0.007, uc: 0.006, kur: 0.010, kalk: 0.008, kaydirEsik: 0.012, arka: 0.06, derinlik: 0.02, kivrim: 0.60, tut: 0.05 },
  tut: { bekle: 0.28, yol: 0.018, derinlikUs: 1.6, derinlikEnAz: 0.35, derinlikEnCok: 2.5, hizPencere: 0.11 },
};
