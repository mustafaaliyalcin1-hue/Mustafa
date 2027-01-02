// Nefes egzersizi: söz tanıma (saf). "Nefesim daralıyor" gibi sağlık sözleri buraya AİT DEĞİL, Claude'a gider.
import { sayi } from '../metin.js';
export const bilgi = { ad: 'nefes', baslik: 'Nefes egzersizi', sahne: true, simge: 'nefes', aciklama: 'Önünde büyüyüp küçülen ışıklı küreyle nefes alıp verirsin.', ornekler: ['Nefes egzersizi yapalım', 'Beni sakinleştir', '5 dakika kutu nefesi', '4-7-8 nefesi yapalım'] };
const YABANCI = /(daral|darligi|kesil|tikan|alamiyorum|agri|nefes nefese|nedir|ne demek|fayda|neden|nicin|niye|nasil (yapilir|olur|calisir)|hakkinda|anlat|muzik|sarki|radyo|film|video|youtube|spotify|oyun|dizi|whatsapp|mesaj|kitap)/;
export function kip(s) {
  if (/\bkutu\b|\b4 ?4 ?4 ?4\b|\bdort dort dort dort\b/.test(s)) return 'kutu';
  if (/\b4 ?7 ?8\b|\bdort yedi sekiz\b/.test(s)) return 'uyku';
  if (/\b4 ?4 ?6\b|\bdort dort alti\b|\bnormal nefes\b/.test(s)) return 'sakin';
  return null;
}
export function dakika(s) { const m = s.match(/\b(\d{1,2}|bir|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on|yarim) ?(?:dakika|dk)/); if (!m) return null; const n = m[1] === 'yarim' ? 1 : sayi(m[1]); return n ? Math.min(10, Math.max(1, n)) : null; }
const YAP = '(?:yap(?:alim|tir|mak istiyorum)?|baslat|basla(?:yalim)?|ac|calistir|al(?:alim|dir|mak istiyorum)?|ver|istiyorum|olsun|calisalim|zamani)';
const BAS = [
  new RegExp(`^(?:hadi |gel |biraz |bir |beraber |birlikte |benimle )*(?:(?:\\d+|[a-z]+) (?:dakika|dk)(?:lik)? )?(?:\\d ?\\d ?\\d(?: ?\\d)? |kutu |derin |sakin |dort yedi sekiz |dort dort dort dort )*(?:nefes|nefesi)(?: (?:egzersiz\\w*|calismas\\w*|antrenman\\w*|mod\\w*|seans\\w*|al[iı]stirma\\w*))*(?: (?:\\d+|[a-z]+) (?:dakika|dk)(?:lik)?)?(?: ${YAP})?$`),
  /^(?:hadi |gel |biraz |bir |lutfen |cok )*(?:beni |bizi )?(?:biraz )?(?:sakinlestir|rahatlat|gevset|yatistir)(?:sene|sana|ici bir sey yap)?(?: beni)?$/,
  /^(?:hadi |gel |biraz |bir |simdi )*(?:sakinles|rahatla|gevse)(?:m[ae]k istiyorum|yeyim|yelim|yalim|yayim|meliyim|maliyim|mem lazim|mam lazim|t beni)$/,
  /^(?:hadi |gel |biraz |bir )*(?:\S+ (?:dakika|dk)(?:lik)? )?meditasyon (?:yapalim|yap|yaptir|baslat|ac|yapmak istiyorum|modu|modunu ac|zamani)$/,
];
export function coz(s, d) {
  s = s.replace(/^(?:(?:cok|biraz|bugun|ben) )*(?:stresliyim|gerginim|gergin hissediyorum|stresli hissediyorum|heyecanliyim|sinirliyim|stres oldum|sinirlendim) (?=\S)/, '');
  const k = kip(s), dk = dakika(s), benim = d.aktif === 'nefes';
  if (/^(?:nefes|nefesi|nefes egzersizi\w*|egzersizi|meditasyonu)( mod\w*)? (?:durdur|dur|kapat|bitir|birak|sonlandir|iptal et|kes|kapansin)$/.test(s)) return { is: 'kapat' };
  if (benim) {
    if (/^(dur|durdur|yeter|tamam yeter|bu kadar|bu kadar yeter|bitir|bitirelim|birakalim|vazgectim|istemiyorum|basim dondu|basim donuyor)$/.test(s)) return { is: 'kapat', erken: /basim/.test(s) };
    if (/^(duraklat|bekle|bir dakika|bir saniye|ara ver)$/.test(s)) return { is: 'duraklat' };
    if (/^(devam|devam et|devam edelim|surdur)$/.test(s)) return { is: 'devam' };
    if ((k || dk) && s.split(' ').length <= 7 && !YABANCI.test(s) && !/zamanlayici|sayac|alarm|hatirlat|sonra/.test(s)) return { is: 'basla', kip: k, dk };
  }
  if (YABANCI.test(s)) return null;
  if (BAS.some(r => r.test(s))) return { is: 'basla', kip: k, dk };
  return null;
}
