// Söylenen uzun cümleyi adımlara böler, protokole girmeyecek işleri ayıklar. Saf; tanir(söz) → bool: bu söz gözlükte bir komut mu.
import { duz, yalin, sayi } from '../metin.js';
import { buyukBas } from '../notlar/soz.js';
export const EN_COK_ADIM = 10;

// ---------------------------------------------------------------- protokole alınmayanlar: birine ulaşan, silen, para harcayan, onay yerine geçen sözler
const KISI_EKI = /^[\p{Lu}][\p{L}]+(?:\s[\p{Lu}][\p{L}]+)?[’'](?:y?[ea]|n[ea])(?=\s)/u;
export function yasak(ham) { // → null ya da neden
  const t = yalin(ham), h = duz(ham), v = r => r.test(t) || r.test(h);
  if (!t) return 'bos';
  if (v(/^(?:evet|hayir|tamam|tamamdir|olur|olsun|gonder\w*|yolla\w*|onay\w*|sil|yap|yap hadi|vazgec|iptal|iptal et|eminim|kabul|kabul et|kabul ediyorum|izin ver|onayi ver|gonder gitsin|sus|dur)$|^evet |\b(?:onayla|onay ver|izin ver|kabul et)\b/)) return 'onay';
  if (/\bprotokol/.test(h)) return 'protokol';
  if (v(/\b(?:whatsapp\w*|vatsap\w*|mesaj\w*|mail\w*|gmail\w*|e ?posta\w*|sms\w*|telegram\w*|instagram\w*|insta|discord\w*|twitter\w*|tweet\w*|tiktok\w*|paylas\w*|gonder\w*|yolla\w*|ilet|iletsin|iletir|yanitla\w*|cevapla\w*|cevap yaz|yorum (?:yap|yaz|at)\w*|dm at)\b/) || v(/\b(?:telefon et|goruntulu ara|cagri (?:yap|baslat))\b/) || v(/^(?!.*(?:\bnot|liste|google|internet|youtube|spotify|haritada|notlarim|wikipedi)).*\b(?:ara|arasin|arayalim)$/) || /\byaz(?:sin|alim)?$/.test(t) && /[aeiy]a |[ey]e |na |ne /.test(t) && !/^(?:sunu |bunu )?(?:not|liste|yapilacak|bana|buraya|ekrana|havaya|notlar)/.test(t)) return 'mesaj';
  if (KISI_EKI.test(String(ham).trim()) && /\b(?:de|soyle|haber ver|bildir|sor|yaz|at)$/.test(t)) return 'mesaj';
  if (v(/\b(?:satin al\w*|siparis\w*|sepet\w*|ode|odesin|odeme\w*|abone\w*|bagis\w*|havale\w*|eft|iban\w*|kredi kart\w*|para (?:gonder|yatir|cek|yukle|transfer)\w*|kirala\w*|rezervasyon\w*|bilet al\w*|ismarla\w*)\b/) || v(/\b(?:pizza|yemek|doner|burger|hamburger|lahmacun|kahve|cay|corba|tatli|market)\w* (?:soyle|iste|getirt|al)$/)) return 'satin';
  if (v(/\b(?:sil|silsin|silinsin|silelim|siliver|sildir|silebilir|siler|temizle\w*|bosalt\w*|yok et\w*|formatla\w*|unut|unutsun|imha et)\b/) || v(/\bsifirla\w*$/) && !/kronometre|boyut/.test(t) || v(/^(?:.* )?(?:alarm|sayac|zamanlayici|hatirlatici|hatirlatma|geri sayim|randevu|etkinlik|abonelik|uyelik|kayit|duzen)\w* (?:\w+ )?(?:kaldir|iptal et|iptal|kapat|durdur|bitir|sonlandir|cikar)$/) || v(/(?:dan|den|tan|ten) (?:cikar|at|kaldir)$/) && /liste|yapilacak|not|gorev/.test(t)) return 'sil';
  if (v(/\b(?:sifre\w*|parola\w*|eslestir\w*|hesab\w+ (?:kapat|bagla|degistir)|fotograf\w* paylas)\b/)) return 'izin';
  return null;
}
export const YASAK_SOZ = { mesaj: 'Birine mesaj gönderen adımı protokole koymuyorum; onu her seferinde sen söyle.', satin: 'Para harcayan adımı protokole koymuyorum.', sil: 'Bir şey silen adımı protokole koymuyorum; onu kendin söyle.', onay: 'Onay yerine geçen sözü protokole koymuyorum.', protokol: 'Protokolün içine başka protokol koyamıyorum.', izin: 'Hesap ve şifre işini protokole koymuyorum.', bos: 'O adımı duyamadım.' };

// ---------------------------------------------------------------- "15 saniye bekle"
export function bekleme(ham) { const m = yalin(ham).match(/^(?:sonra )?(yarim|[a-z]+(?: [a-z]+)?|\d{1,3}) (saniye|sn|dakika|dk) (?:bekle\w*|dur|ara ver|ara)$/); if (!m) return 0; const n = m[1] === 'yarim' ? 0.5 : sayi(m[1]); return n ? Math.min(600, Math.round(n * (/^s/.test(m[2]) ? 1 : 60))) : 0; }

// ---------------------------------------------------------------- "açsın / açılsın / açarsın / açıp" → "aç"
const FIIL = { ac: 'aç', acil: 'aç', kapat: 'kapat', kapan: 'kapat', kapa: 'kapat', baslat: 'başlat', basla: 'başlat', baslatil: 'başlat', kur: 'kur', kurul: 'kur', goster: 'göster', gosteril: 'göster', gorun: 'göster', cal: 'çal', calin: 'çal', durdur: 'durdur', dur: 'durdur', durdurul: 'durdur', kis: 'kıs', kisil: 'kıs', yap: 'yap', yapil: 'yap', getir: 'getir', gel: 'getir', getiril: 'getir', soyle: 'söyle', oku: 'oku', okun: 'oku', gizle: 'gizle', gizlen: 'gizle', gec: 'geç', don: 'dön', yagdir: 'yağdır', yag: 'yağdır', ekle: 'ekle', eklen: 'ekle', calistir: 'çalıştır', kaldir: 'kaldır', degistir: 'değiştir', degis: 'değiştir', yukselt: 'yükselt', hatirlat: 'hatırlat', topla: 'topla', azalt: 'azalt', koy: 'koy' };
const KOKLER = Object.keys(FIIL).sort((a, b) => b.length - a.length).join('|');
const EMIR = new RegExp(`^(${KOKLER})(?:s[iu]n(?:lar)?|[ae]rs[iu]n|[iu]rs[iu]n|rs[iu]n|y?[ae]ca[kg]s[iu]n|y?eceks[iu]n|[ae]l[iu]m|y[ae]l[iu]m|s[ae]n[ae]|[iu]ver|[iu]yorsun|[iu]n)$`), IP = new RegExp(`^(${KOKLER})y?[iu]p$`);
const sonKelime = (ham, yeni) => ham.replace(/\S+$/u, yeni);
export function emirYap(ham, tanir) { // tanınmıyorsa fiili emre çevirip bir daha dener; olmazsa sözü olduğu gibi bırakır
  ham = ham.trim(); if (tanir(ham)) return ham; const k = ham.split(/\s+/), s = duz(k.at(-1)); let m = s.match(EMIR); if (/^(?:istiyorum|lazim|gerek)$/.test(s) && k.length > 1) { const f = duz(k.at(-2)).match(new RegExp(`^(${KOKLER})m[ae](?:n[iu]|y[iu]|m[iu]z[iu])?$`)); if (f) { const y = [...k.slice(0, -2), FIIL[f[1]]].join(' '); if (tanir(y)) return y; } return ham; }
  if (m) { const y = sonKelime(ham, FIIL[m[1]]); if (tanir(y)) return y; } return ham;
}

// ---------------------------------------------------------------- bölme
const BIRIM = /^(?:saniye|sn|dakika|dk|saat|gun|hafta)$/, AYRILMA = /[dt][ae]n$/, BAG = new Set(['ve', 'sonra', 'ardindan', 'sonrasinda', 'ayrica', 'akabinde']), BAS_AT = /^(?:(?:once|ilk|ilk once|ilk olarak|oncelikle|sonra|sonra da|daha sonra|ondan sonra|bundan sonra|ardindan|bir de|en son|son olarak|ve|hem|hem de|de|da|ayrica|lutfen|bana da|sen|hemen) )+/, BITIS = /(?:^| )(?:ac|kapat|kapa|baslat|basla|kur|goster|cal|durdur|kis|yap|getir|soyle|oku|gizle|gec|yagdir|calistir|hatirlat|ekle|don|koy|degistir|kaldir|topla|oyna|oynat|artt?ir|azalt|yukselt|bekle|anlat|ver|ayarla|uygula|cevir|nasil|nedir|ne|kac|var mi|mi|mu)$/;
export function adimlaraBol(ham, tanir) { // → {adim: [sözler], kalan: anlaşılmayan parça ya da ''}
  const K = String(ham).replace(/[“”"]/g, '').split(/\s+/).filter(Boolean), P = []; let s = [], son = '';
  const kes = ayr => { if (s.length) { P.push({ m: s.join(' ').replace(/[,;:.!]+$/, ''), ayr: son }); s = []; } son = ayr; };
  for (let i = 0; i < K.length; i++) {
    const d = duz(K[i]).replace(/[.,:]$/, ''), once = duz(K[i - 1] || ''), ikili = d + ' ' + duz(K[i + 1] || '');
    if (/^(?:daha sonra|ondan sonra|bundan sonra|sonra da|bir de|en son|son olarak|ardindan da)$/.test(ikili) && !(BIRIM.test(once) && d === 'sonra')) { kes(', '); i++; if (/^(?:daha|ondan|bundan) sonra$/.test(ikili) && /^(?:da|de)$/.test(duz(K[i + 1] || ''))) i++; continue; }
    if (BAG.has(d) && !(d === 'sonra' && (BIRIM.test(once) || (AYRILMA.test(once) && once.length > 4)))) { kes(d === 've' ? ' ve ' : ', '); continue; }
    const ip = d.match(IP); if (ip && K[i + 1]) { s.push(FIIL[ip[1]]); kes(', '); continue; } // "kapatıp"
    s.push(K[i]); if (/[;.!,]$/.test(K[i]) && !/^\d+[.,]$/.test(K[i])) kes(', ');
  } kes('');
  const cik = []; let b = '', kirli = ''; const tamam = m => tanir(m) || BITIS.test(yalin(m)) || BITIS.test(duz(m)) || emirYap(m, tanir) !== m || bekleme(m) > 0;
  for (const { m, ayr } of P) { b = b ? b + (ayr || ' ') + m : m; const t = basAt(b); if (!t) { b = ''; continue; } if (tamam(t)) { cik.push(t); b = ''; } }
  kirli = basAt(b); return { adim: cik.map(m => buyukBas(emirYap(m, tanir)).slice(0, 160)), kalan: kirli };
}
function basAt(m) { let k = m.trim().replace(/^[,;:.\s]+|[,;:.\s]+$/g, ''), e; do { e = k; const d = duz(k), x = d.match(BAS_AT); if (!x) break; const n = x[0].trim().split(' ').length; if (d.split(' ').length <= n) return ''; if (/^(?:bir de|ilk|once)/.test(d) && tanirMi(d)) break; k = k.split(/\s+/).slice(n).join(' '); } while (k !== e); return k; }
const tanirMi = d => /^(?:ilk|once) (?:not|calis)/.test(d); // "ilk notu oku" bir komuttur
// "sinema: panelleri kapat, …" → {ad, metin}; iki nokta yoksa ilk tanınan komuta kadar olan sözcükler addır
export function karmaAyir(ham, tanir) { const i = ham.indexOf(':'); if (i > 1) return { ad: ham.slice(0, i), metin: ham.slice(i + 1) }; const K = ham.split(/\s+/); for (let n = 1; n <= Math.min(4, K.length - 1); n++) { const g = K.slice(n).join(' '), b = adimlaraBol(g, tanir); if (b.adim.length && !b.kalan && tanir(b.adim[0])) return { ad: K.slice(0, n).join(' '), metin: g }; } return { ad: ham, metin: '' }; }
export function adTemiz(ham) { // "adı oyun gecesi olsun" → "Oyun gecesi"
  let a = String(ham || '').replace(/[“”"'‘’:;,.!?]+/g, m => /[’']/.test(m) ? '’' : ' ').replace(/\s+/g, ' ').trim(), d; do { d = a; const s = duz(a); if (/^(?:adi|ismi|adini|ismini|protokolun adi|hadi|bence|sey|tamam) \S/.test(s)) a = a.split(' ').slice(/^protokolun/.test(s) ? 2 : 1).join(' '); if (/\S (?:olsun|koy|koyalim|yap|diyelim|olabilir|protokolu|protokol|olarak)$/.test(duz(a))) a = a.split(' ').slice(0, -1).join(' '); } while (a !== d);
  return buyukBas(a.replace(/’$/, '')).slice(0, 32).trim();
}
