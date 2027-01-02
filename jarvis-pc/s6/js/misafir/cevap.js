// MİSAFİRE YEREL CEVAPLAR: saat, tarih, hava ve birkaç selam. Yapay zekâ yok. Hava: Open-Meteo (anahtarsız, herkese açık), yalnız şehir adı gider.
import { yalin } from '../ozellik/metin.js';
const DILIM = 'Europe/Istanbul', bicim = o => new Intl.DateTimeFormat('tr-TR', { timeZone: DILIM, ...o });
export const YOK = 'Bu, misafir modunda yok. “Neler yapabilirsin” de, yapabildiklerimi göstereyim.';
const DOLGU = new Set('bugun yarin simdi su an anda bu hafta sonu haftasonu hava havasi havalar havada nasil nasildi nasilmis olacak durumu kac derece sicaklik sicakligi yagmur kar yagacak yagiyor mi mu var disarida disari soguk sicak icin bana soyle goster ne jarvis peki ya hey aksam sabah bir daha lutfen'.split(' '));
const HAVA = /\bhava(?:si|lar|da)?\b.*\b(?:nasil|durumu|kac|olacak|soguk|sicak)|\bhava(?:si)? (?:durumu)?$|\b(?:yagmur|kar) (?:yagacak|yagiyor|var) ?m[iu]\b|\bkac derece\b|\bsicaklik\b/;
// söz → { is: 'saat' | 'tarih' | 'gun' | 'hava' | 'selam' | …, yer } ya da null. Saf işlev.
export function coz(ham) {
  const s = yalin(ham); if (!s) return null;
  if (/^(?:su an |simdi )?(?:saat (?:kac|kac oldu|ne|kaci gosteriyor)|saati? soyle|saat kac simdi)$/.test(s)) return { is: 'saat' };
  if (/^(?:bugun )?(?:gunlerden ne|hangi gun(?:deyiz)?|ne gunu|gunlerden hangisi)(?: bugun)?$/.test(s)) return { is: 'gun' };
  if (/^(?:bugun(?:un)? )?(?:ayin kaci|tarih(?:i)? ?(?:ne|kac|nedir|soyle)?|hangi (?:aydayiz|yildayiz|tarihteyiz))(?: bugun)?$/.test(s)) return { is: 'tarih' };
  if (HAVA.test(s)) { const k = String(ham).replace(/[?.!,]/g, ' ').split(/\s+/).filter(Boolean).filter(w => !DOLGU.has(yalin(w))); return { is: 'hava', yer: yerAdi(k.join(' ')), yarin: /\byarin\b/.test(s) }; }
  if (/^(?:hey )?(?:merhaba|selam|selamlar|slm|gunaydin|iyi (?:gunler|aksamlar|geceler)|naber|nasilsin|ne haber)(?: jarvis)?$/.test(s)) return { is: /nasilsin|naber|ne haber/.test(s) ? 'nasil' : 'selam' };
  if (/^(?:sen )?kimsin(?: sen)?$|^adin ne$|^jarvis kim$/.test(s)) return { is: 'kim' };
  if (/^(?:cok )?(?:tesekkurler|tesekkur ederim|sagol|sag ol|eyvallah)(?: jarvis)?$/.test(s)) return { is: 'rica' };
  return null;
}
export const yerAdi = m => String(m || '').trim().replace(/[’'`].*$/, '').replace(/\s+/g, ' ').slice(0, 60);
const adaylar = y => { const k = y.replace(/(?:[dt][ae])(?:ki)?$/iu, ''), L = [y]; if (k !== y && k.length > 2) L.unshift(k); const i = y.replace(/(?:n[ıiuü]n|[ıiuü]n)$/iu, ''); if (i !== y && i.length > 2) L.push(i); return [...new Set(L)]; };
const KOD = [[c => c === 0, 'sunny', 'açık'], [c => c === 1, 'sunny', 'az bulutlu'], [c => c === 2, 'cloudy', 'parçalı bulutlu'], [c => c === 3, 'cloudy', 'kapalı'], [c => c === 45 || c === 48, 'cloudy', 'sisli'], [c => c >= 51 && c <= 57, 'rain', 'çiseliyor'], [c => c >= 61 && c <= 67, 'rain', 'yağmurlu'], [c => (c >= 71 && c <= 77) || c === 85 || c === 86, 'snow', 'karlı'], [c => c >= 80 && c <= 82, 'rain', 'sağanak yağışlı'], [c => c >= 95, 'storm', 'fırtınalı']];
const kod = c => KOD.find(([f]) => f(c)) || [0, 'cloudy', ''];

export default function kur(J) {
  const { bus } = J; let soruyor = 0;
  const de = metin => { bus.emit('altyazi', { kim: 'jarvis', metin, bitti: true }); bus.emit('konus', { metin, sira: true }); };
  const al = async u => { const r = await fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout?.(9000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
  async function yerBul(ad) { for (const a of adaylar(ad)) { const v = await al('https://geocoding-api.open-meteo.com/v1/search?count=1&language=tr&name=' + encodeURIComponent(a)), b = v.results?.[0]; if (b) return { ad: b.name, en: +b.latitude.toFixed(2), boy: +b.longitude.toFixed(2) }; } return null; }
  async function hava(yer, yarin) {
    let y = J.ayar.get('sehir', null); if (!yer && !y) { soruyor = Date.now() + 60000; return 'Hangi şehrin havasını söyleyeyim?'; }
    J.durumAyarla('dusunuyor');
    try {
      if (yer) { y = await yerBul(yer); if (!y) return `“${yer}” diye bir yer bulamadım. “Ankara’da hava nasıl” gibi sorabilirsin.`; J.ayar.set('sehir', y); bus.emit('sehir', y); }
      const v = await al(`https://api.open-meteo.com/v1/forecast?latitude=${y.en}&longitude=${y.boy}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=6`), c = v.current, g = v.daily;
      if (typeof c?.temperature_2m !== 'number' || !g?.time?.length) throw new Error('boş'); const t = Math.round, [, simge, ad] = kod(c.weather_code), gun = bicim({ weekday: 'short', timeZone: 'UTC' });
      const days = g.time.map((z, i) => ({ date: z, day: i ? gun.format(new Date(z + 'T12:00Z')) : 'bugün', max: t(g.temperature_2m_max[i]), min: t(g.temperature_2m_min[i]), condition: kod(g.weather_code[i])[1] }));
      J.panel?.ac?.({ id: 'hava', tur: 'hava', veri: { city: y.ad, temp: t(c.temperature_2m), desc: ad.charAt(0).toLocaleUpperCase('tr-TR') + ad.slice(1), condition: simge, feels: t(c.apparent_temperature), humidity: t(c.relative_humidity_2m), wind: t(c.wind_speed_10m), days } });
      const i = yarin ? 1 : 0, der = n => String(n).replace('-', 'eksi '); return yarin ? `${y.ad}, yarın en çok ${der(days[i].max)}, en az ${der(days[i].min)} derece, ${kod(g.weather_code[i])[2]}.` : `${y.ad} şu an ${der(t(c.temperature_2m))} derece, ${ad}. Bugün en çok ${der(days[0].max)}, en az ${der(days[0].min)}.`;
    } catch (e) { console.warn('[misafir] hava', e); return 'Hava durumuna şu an ulaşamadım. İnternetini kontrol edip bir daha sor.'; } finally { if (J.durum.jarvis === 'dusunuyor') J.durumAyarla('bos'); }
  }
  // Buraya yalnız başka hiçbir komuta uymayan söz gelir. "Hangi şehir?" diye sorulduysa kısa bir söz şehir adı sayılır, bir kez.
  function cevap(metin) {
    const k = coz(metin), n = new Date(), sordu = Date.now() < soruyor; soruyor = 0;
    if (!k) { const ad = yerAdi(metin); return sordu && ad && ad.split(' ').length <= 2 ? void hava(ad).then(de) : de(YOK); }
    if (k.is === 'hava') return void hava(k.yer, k.yarin).then(de); if (k.is === 'saat') return de(`Saat ${bicim({ hour: '2-digit', minute: '2-digit', hour12: false }).format(n)}.`);
    if (k.is === 'gun') return de(`Bugün ${bicim({ weekday: 'long' }).format(n)}.`); if (k.is === 'tarih') return de(`Bugün ${bicim({ day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' }).format(n)}.`);
    de({ selam: 'Merhaba. Bir model getireyim mi, yoksa oyun mu oynayalım?', nasil: 'İyiyim, sorduğun için sağ ol. Ne yapalım?', kim: 'Ben Jarvis. Misafir modundayım: modelleri, çizimi, müziği ve oyunları açabilirim.', rica: 'Rica ederim.' }[k.is]);
  }
  return { cevap };
}
