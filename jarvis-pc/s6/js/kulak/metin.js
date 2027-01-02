// Saf metin işleri (Node'da sınanır): onay çözme, uyandırma sözcüğünü ayıklama, yazıya çevirme uydurmalarını eleme.
const HARF = { ı: 'i', ğ: 'g', ü: 'u', ş: 's', ö: 'o', ç: 'c', â: 'a', î: 'i', û: 'u' };
export const sade = s => String(s ?? '').toLocaleLowerCase('tr').normalize('NFC').replace(/[ığüşöçâîû]/g, h => HARF[h]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Göndermek için açık bir fiil şart: odadaki birinin ya da televizyonun "evet", "tamam" demesi yetmez.
const GONDER = /^(gonder|gonderebilirsin|gondersene|yolla|yollayabilirsin|onayliyorum|onayla|onayladim)$/, YAP = /^(yap|yapabilirsin|ac|acabilirsin|onayliyorum|onayla|onayladim)$/;
const EVET = new Set('evet evett gonder gonderebilirsin gondersene yolla yollayabilirsin tamam tamamdir olur onayliyorum onayla onayladim yes ok okey'.split(' '));
const HAYIR = new Set('hayir vazgec vazgectim iptal dur gonderme yollama olmaz istemiyorum no'.split(' '));
const DOLGU = new Set('jarvis efendim lutfen hadi haydi kanki kanka knk simdi hemen bunu onu mesaji ya be abi tabi tabii et'.split(' ')); // anlamı değiştirmeyen sözler
// Yalnız baştan sona tanınan sözler evet sayılır; tanınmayan TEK sözcük bile "belirsiz" yapar. Yanlış "evet" bir mesaj gönderir, yanlış "belirsiz" yalnızca yeniden sordurur.
export function onayCoz(metin, tur = 'whatsapp') { // → 'evet' | 'hayir' | null
  const fiil = tur === 'whatsapp' ? GONDER : YAP;
  if (/\?\s*$/.test(String(metin ?? ''))) return null; // "tamam?" bir soru
  const s = sade(metin).split(' ').filter(Boolean); if (!s.length || s.length > 8) return null;
  let e = 0, h = 0, yabanci = 0, kesinEvet = 0;
  for (const k of s) { if (EVET.has(k) || fiil.test(k)) { e++; if (!/^(tamam|tamamdir|ok|okey|olur)$/.test(k)) kesinEvet++; } else if (HAYIR.has(k)) h++; else if (!DOLGU.has(k)) yabanci++; }
  if (s.includes('et') && !s.includes('iptal')) yabanci++; // "et" yalnız "iptal et" içinde anlamlı
  if (e && !h && !yabanci) return s.some(k => fiil.test(k)) ? 'evet' : null;
  if (h && !yabanci && !kesinEvet) return 'hayir'; // "tamam iptal" da hayırdır
  return null;
}

const AD = '(?:jarvis|carvis|jervis|jarviz|carviz|jarvıs|çarvis|jarvi[sz]?|cervis|servis(?=[,.!]))';
const UYAN = new RegExp(`^[\\s"“.…-]*(?:(?:hey|hay|ey|hei|he|hi|ehey|hej)[\\s,.!-]*)?${AD}(?![a-zçğıöşü])['’]?[\\s,.!?:;…-]*`, 'i');
export function uyandirmaAyikla(m) { let s = String(m ?? '').trim(); for (let i = 0; i < 2; i++) s = s.replace(UYAN, ''); return s && s[0].toLocaleUpperCase('tr') + s.slice(1); }

// Sessizlik/gürültüde yazıya çeviricilerin uydurduğu bilinen kalıplar
const UYDURMA = [/^alt ?yazi( m k)?$/, /^(altyazi|ceviri|seslendiren|abone ol)( .{0,24})?$/, /^izlediginiz icin tesekkur( ederim| ederiz|ler)?$/, /^(bir sonraki videoda gorusmek uzere|abone olmayi unutmayin)$/, /^(muzik|alkis|sessizlik|gulme|music|applause)$/, /^thank you( for watching)?$/];
export const uydurmaMi = m => { const s = sade(m); return !s || UYDURMA.some(r => r.test(s)); };
