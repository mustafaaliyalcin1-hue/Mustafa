// VİZÖR · telefonun yönü (jiroskop + pusula) ve yeri (GPS).
// Dünya ekseni: x doğu, y kuzey, z yukarı. "ham" yön, cihazın kendi sıfırına göredir; gerçek kuzey için `sapma` eklenir.
const D = Math.PI / 180;
export const aciFark = (a, b) => ((a - b + 540) % 360 + 360) % 360 - 180;
export const S = { R: [1, 0, 0, 0, 0, 1, 0, -1, 0], sapma: 0, pusula: 'yok', oto: 0, yon: false, yer: null, yerHata: '', tik: 0, fare: { a: 0, e: 0 } };

function matris(al, be, ga) {
  const a = al * D, b = be * D, g = ga * D, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  return [ca * cg - sa * sb * sg, -cb * sa, cg * sa * sb + ca * sg, sa * cg + ca * sb * sg, ca * cb, sa * sg - ca * cg * sb, -cb * sg, sb, cb * cg];   // satır satır; sütunlar: cihazın x, y, z ekseni
}
const ekranAci = () => (screen.orientation?.angle ?? window.orientation ?? 0) * D;
// Ekrandaki (sağ, yukarı) sapmayı dünya yönüne çevirir; (0,0) kameranın tam ortası
export function dunyaya(ux, uy, R = S.R) {
  const a = ekranAci(), x = ux * Math.cos(a) + uy * Math.sin(a), y = -ux * Math.sin(a) + uy * Math.cos(a), n = Math.hypot(x, y, 1);
  return [(R[0] * x + R[1] * y - R[2]) / n, (R[3] * x + R[4] * y - R[5]) / n, (R[6] * x + R[7] * y - R[8]) / n];
}
// Dünya yönü → ekran sapması; arkadaysa null
export function ekrana(v, R = S.R) {
  const x = R[0] * v[0] + R[3] * v[1] + R[6] * v[2], y = R[1] * v[0] + R[4] * v[1] + R[7] * v[2], z = -(R[2] * v[0] + R[5] * v[1] + R[8] * v[2]);
  if (z < .05) return null; const a = ekranAci(), X = x / z, Y = y / z; return [X * Math.cos(a) - Y * Math.sin(a), X * Math.sin(a) + Y * Math.cos(a)];
}
export const vektor = (az, el) => [Math.sin(az * D) * Math.cos(el * D), Math.cos(az * D) * Math.cos(el * D), Math.sin(el * D)];
export const hamAz = v => (Math.atan2(v[0], v[1]) / D + 360) % 360;
export const az = v => (hamAz(v) + S.sapma + S.oto + 720) % 360;                 // gerçek kuzeye göre
export const hamdan = b => (b - S.sapma - S.oto + 720) % 360;                    // gerçek kerteriz → ham
export const egim = v => Math.asin(Math.max(-1, Math.min(1, v[2]))) / D;

let mutlak = false, olcum = 0;
function yonGeldi(e) {
  if (e.alpha == null || e.beta == null) return;
  if (e.type === 'deviceorientationabsolute' || (e.absolute && !('webkitCompassHeading' in e))) mutlak = true; else if (mutlak) return;
  S.R = matris(e.alpha, e.beta, e.gamma); S.yon = true; S.tik = performance.now();
  if (mutlak) { S.pusula = 'iyi'; S.sapma = 0; return; }
  const h = e.webkitCompassHeading; if (typeof h !== 'number' || h < 0) return;
  // iPhone: pusula telefonun üst kenarını ölçer. Telefon yatıkken güvenilir; dik dururken yalnızca kaba bir ilk değer verir.
  const yatay = Math.hypot(S.R[1], S.R[4]), saglam = yatay > .55, ref = saglam ? hamAz([S.R[1], S.R[4], 0]) : hamAz(dunyaya(0, 0)), yeni = aciFark(h, ref);
  if (saglam) { const k = olcum++ < 15 ? .3 : .06; S.sapma = S.pusula === 'iyi' ? S.sapma + aciFark(yeni, S.sapma) * k : yeni; S.pusula = 'iyi'; }
  else if (S.pusula === 'yok') { S.sapma = yeni; S.pusula = 'kaba'; }
}
export async function yonAc() {
  addEventListener('deviceorientationabsolute', yonGeldi); addEventListener('deviceorientation', yonGeldi);   // izin sorusu ne dönerse dönsün dinle
  try { return !(typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted'); } catch { return false; }
}
// Bilgisayarda (jiroskop yok) sürükleyerek bakılır
export function fareyle(dx, dy, derece) { if (S.yon) return; const f = S.fare; f.a = (f.a + dx * derece + 360) % 360; f.e = Math.max(-80, Math.min(80, f.e - dy * derece)); S.R = matris(-f.a, 90 + f.e, 0); }
S.R = matris(0, 90, 0);

let izle = null, yokla = 0;
export function yerAc() {
  if (izle != null || !navigator.geolocation) { if (!navigator.geolocation) S.yerHata = 'yok'; return Promise.resolve(!!S.yer); }
  return new Promise(tamam => {
    const sure = setTimeout(() => tamam(!!S.yer), 9000);
    const al = p => {
      const c = p.coords, dogruluk = Math.max(3, c.accuracy || 50), t = Date.now(), e = S.yer; S.yerHata = '';
      if (e && t - e.t < 8000) { // doğruluğa göre yumuşat; yürüyünce geride kalmasın
        const k = Math.max(.35, Math.min(1, e.d / (e.d + dogruluk) + (c.speed || 0) * .15)); S.yer = { la: e.la + (c.latitude - e.la) * k, lo: e.lo + (c.longitude - e.lo) * k, d: e.d + (dogruluk - e.d) * .5, t };
      } else S.yer = { la: c.latitude, lo: c.longitude, d: dogruluk, t };
      clearTimeout(sure); tamam(true);
    };
    // Telefon kıpırdamayınca watchPosition susabilir; konum bayatlamasın diye ayrıca sorulur
    yokla = setInterval(() => { if (!S.yer || Date.now() - S.yer.t > 5000) navigator.geolocation.getCurrentPosition(al, () => { }, { enableHighAccuracy: true, maximumAge: 4000, timeout: 8000 }); }, 4000);
    izle = navigator.geolocation.watchPosition(al, h => { S.yerHata = h.code === 1 ? 'izin' : 'bulunamadi'; if (h.code === 1) { yerKapat(); clearTimeout(sure); tamam(false); } }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
  });
}
// Şu anki en iyi konum. Ölçüm gelmedikçe eskisi geçerli sayılır ama belirsizliği büyür (10 sn'den sonra saniyede 0,3 m, en çok 20 m); iki dakika sonra düşer.
export function yerim() { const y = S.yer; if (!y) return null; const g = (Date.now() - y.t) / 1000; return g > 120 ? null : { ...y, d: y.d + Math.min(20, Math.max(0, g - 10) * .3), t: Date.now() }; }
export function yerKapat() { if (izle != null) navigator.geolocation.clearWatch(izle); izle = null; clearInterval(yokla); }
// İki yer arası: uzaklık (m) ve kerteriz (derece, kuzeyden saat yönünde)
export function ara(a, b) { const y = (b.la - a.la) * 111320, x = (b.lo - a.lo) * 111320 * Math.cos(a.la * D); return { m: Math.hypot(x, y), b: (Math.atan2(x, y) / D + 360) % 360 }; }
