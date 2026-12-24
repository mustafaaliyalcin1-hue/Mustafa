// VİZÖR · oyun verisi ve kayıt. Puan yalnızca maç kazanınca gelir: galibiyet başına 100. UV görüş 25.000 = 250 galibiyet.
export const GALIBIYET_PUANI = 100;
// hasar: gövde; menzil: tam hasar (m), sonrası azalır; sac: dağılım (derece); durbun: dürbünle dağılım; zoom: kutudan çıkan en büyük yakınlaştırma; tavan: takılabilen en büyük dürbün
export const SILAHLAR = [
  { id: 'tabanca', ad: 'Tabanca', fiyat: 0, hasar: 22, atis: 320, oto: false, sarjor: 17, yedek: 170, dolum: 1.2, sac: .35, durbun: .25, menzil: 35, zoom: 2, tavan: 4, not: 'Mermisi bol, isabetli, ortalama hasar.' },
  { id: 'smg', ad: 'Hafif makineli', fiyat: 300, hasar: 14, atis: 800, oto: true, sarjor: 32, yedek: 160, dolum: 1.6, sac: 1.6, durbun: 1.1, menzil: 25, zoom: 2, tavan: 4, not: 'Çok hızlı. Yakında ezer, uzakta dağılır.' },
  { id: 'pompali', ad: 'Pompalı', fiyat: 400, hasar: 11, sacma: 8, atis: 70, oto: false, sarjor: 6, yedek: 36, dolum: 2.4, sac: 3.2, durbun: 2.6, menzil: 12, zoom: 2, tavan: 4, not: 'Sekiz saçma birden. Burun buruna tek atış.' },
  { id: 'tufek', ad: 'Piyade tüfeği', fiyat: 700, hasar: 24, atis: 600, oto: true, sarjor: 30, yedek: 150, dolum: 1.9, sac: .9, durbun: .45, menzil: 60, zoom: 4, tavan: 8, not: 'Her mesafede dengeli.' },
  { id: 'nisanci', ad: 'Nişancı tüfeği', fiyat: 1000, hasar: 42, atis: 180, oto: false, sarjor: 12, yedek: 60, dolum: 2.1, sac: 1.2, durbun: .12, menzil: 110, zoom: 8, tavan: 12, not: 'Tek tek, sert ve isabetli.' },
  { id: 'sniper', ad: 'Keskin nişancı', fiyat: 1500, hasar: 85, atis: 40, oto: false, sarjor: 5, yedek: 25, dolum: 2.9, sac: 3, durbun: .03, menzil: 250, zoom: 8, tavan: 20, not: 'Kafadan tek atış. 20x dürbün takılabilen tek silah.' },
  { id: 'agir', ad: 'Ağır makineli', fiyat: 2000, hasar: 20, atis: 700, oto: true, sarjor: 100, yedek: 200, dolum: 4.2, sac: 2, durbun: 1.2, menzil: 60, zoom: 2, tavan: 8, not: 'Yüz mermi. Doldurması uzun sürer.' },
];
export const URUNLER = [
  { id: 'z4', grup: 'Dürbün', ad: '4x dürbün', fiyat: 200, zoom: 4, not: 'Bütün silahlara takılır.' },
  { id: 'z8', grup: 'Dürbün', ad: '8x dürbün', fiyat: 500, zoom: 8, not: 'Tüfekler ve ağır makineli.' },
  { id: 'z12', grup: 'Dürbün', ad: '12x dürbün', fiyat: 900, zoom: 12, not: 'Nişancı tüfeği ve keskin nişancı.' },
  { id: 'z20', grup: 'Dürbün', ad: '20x dürbün', fiyat: 1600, zoom: 20, not: 'Yalnızca keskin nişancı.' },
  { id: 'lazer', grup: 'Donanım', ad: 'Lazer', fiyat: 300, not: 'Dürbünsüz atışı toplar, hedefi bulunca renk değiştirir. Rakip lazeri hisseder.' },
  { id: 'mesafe', grup: 'Donanım', ad: 'Mesafe ölçer', fiyat: 250, not: 'Nişandaki kişinin uzaklığını yazar.' },
  { id: 'sabit', grup: 'Donanım', ad: 'Sabitleyici', fiyat: 800, not: 'Yüksek yakınlaştırmada el titremesini alır.' },
  { id: 'susturucu', grup: 'Donanım', ad: 'Susturucu', fiyat: 500, not: 'Vurduğun kişi ateşin yönünü göremez.' },
  { id: 'genis', grup: 'Donanım', ad: 'Geniş şarjör', fiyat: 600, not: 'Şarjöre yarısı kadar fazla mermi.' },
  { id: 'hizli', grup: 'Donanım', ad: 'Hızlı şarjör', fiyat: 400, not: 'Doldurma süresi %40 kısalır.' },
  { id: 'yelek', grup: 'Donanım', ad: 'Çelik yelek', fiyat: 900, not: '100 yerine 125 can.' },
  { id: 'gece', grup: 'Görüş', ad: 'Gece görüşü', fiyat: 700, not: 'Karanlığı aydınlatır.' },
  { id: 'termal', grup: 'Görüş', ad: 'Termal görünüm', fiyat: 1800, not: 'Kameranın bulduğu kişileri sıcak renkle parlatır.' },
  { id: 'uv', grup: 'Görüş', ad: 'UV görüş', fiyat: 25000, not: 'Rakipleri duvarın arkasından gösterir. 250 galibiyet değerinde.' },
];
export const TAKIMLAR = [{ ad: 'Turuncu', renk: '#ff6a1a' }, { ad: 'Mavi', renk: '#2f86ff' }, { ad: 'Yeşil', renk: '#1fb457' }, { ad: 'Mor', renk: '#a45cff' }];
export const silah = id => SILAHLAR.find(s => s.id === id);

const AD = 'vizor:kayit', bos = { ad: '', puan: 0, galibiyet: 0, mac: 0, sahip: {}, odul: [], admin: false, ses: true, gorulen: false };
export const kayit = (() => { try { return { ...bos, ...JSON.parse(localStorage.getItem(AD) || '{}') }; } catch { return { ...bos }; } })();
export const kaydet = () => { try { localStorage.setItem(AD, JSON.stringify(kayit)); } catch { /* gizli pencere: kayıt tutulmaz */ } };
export const sahip = id => kayit.admin || !!kayit.sahip[id] || [...SILAHLAR, ...URUNLER].find(u => u.id === id)?.fiyat === 0;
export function satinAl(id) {
  const u = [...SILAHLAR, ...URUNLER].find(x => x.id === id); if (!u || sahip(id) || kayit.puan < u.fiyat) return false;
  kayit.puan -= u.fiyat; kayit.sahip[id] = 1; kaydet(); return true;
}
// Aynı maçın ödülü iki kez yazılmaz
export function macYaz(id, kazandi) {
  if (kayit.odul.includes(id)) return false; kayit.odul = [...kayit.odul.slice(-40), id]; kayit.mac++;
  if (kazandi) { kayit.galibiyet++; kayit.puan += GALIBIYET_PUANI; } kaydet(); return true;
}
export const hasarHesapla = (s, m, kafa) => Math.round(s.hasar * (kafa ? 2 : 1) * (m <= s.menzil ? 1 : Math.max(.3, 1 - (m - s.menzil) / (s.menzil * 1.6))));
