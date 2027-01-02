// Çevirmen: söz tanıma (saf). Açıkken HER söz çevrilir; yalnız "çevirmeni kapat" ve "Jarvis, …" ile başlayan söz komuttur.
// canli: ana.js'in paylaştığı durum. gec: kulak süzgecinin "bu söz Jarvis'e" dediği metin (bir kez geçer).
import { yalin } from '../metin.js';
export const bilgi = { ad: 'ceviri', baslik: 'Çevirmen', sahne: false, simge: 'dil', aciklama: 'Karşındakiyle konuşurken iki yönlü çevirir, yazar ve okur.', ornekler: ['Çevirmen modunu aç', 'İspanyolca çevirmenlik yap', 'İngilizceye çevir: yarın geliyorum', 'Bunu Almanca söyle', 'Çevirmeni kapat'] };
export const DILLER = { en: 'İngilizce', de: 'Almanca', fr: 'Fransızca', es: 'İspanyolca', it: 'İtalyanca', ar: 'Arapça', ru: 'Rusça', az: 'Azerbaycanca' };
export const ADLAR = { tr: 'Türkçe', ...DILLER };
export const canli = { acik: false, gec: null, bekle: null };
const KOK = [['en', 'ingiliz'], ['de', 'alman'], ['fr', 'fransiz'], ['es', 'ispanyol'], ['it', 'italyan'], ['ar', 'arap'], ['ru', 'rus'], ['az', 'azer']];
const DIL = '(?:ingilizce|almanca|fransizca|ispanyolca|italyanca|arapca|rusca|azerbaycanca|azerbaycan turkcesi|azerice|azeri)';
export const dilBul = s => { const m = s.match(/(?:^| )(ingiliz|alman|fransiz|ispanyol|italyan|arap|rus|azer)[a-z]*(?= |$)/); return m ? KOK.find(k => k[1] === m[1])[0] : null; };
const HAM = '(?:[İIiı]ngilizce|[Aa]lmanca|[Ff]rans[ıi]zca|[İIiı]spanyolca|[İIiı]talyanca|[Aa]rap[çc]a|[Rr]us[çc]a|[Aa]zerbaycan(?:ca| [Tt]ürkçesi)|[Aa]zer(?:ice|i))', EK = '[’\'`]?(?:y[ea]|d[ea]|s[ıi]n[ıia]|si|sı|n[ıi]n)?';
const FIIL = '(?:çevir|cevir|tercüme et|söyle|soyle|nasıl (?:söylenir|söylerim|söyleniyor|denir|derim|deriz|deniyor|diyorlar|söyleriz)|ne demek|nedir|ne|de|yaz)(?:er|ir)?(?:sene|sana| m[ıi]s[ıi]n(?:[ıi]z)?|iver)?';
const SIL = /^(?:(?:hey\s+)?jarvis[\s,.!]*|lütfen\s+|hadi\s+|(?:bana|ona|onlara|şuna|adama|kadına|garsona)\s+|(?:şunu|bunu|şu cümleyi|bu cümleyi|şu sözü|onu)(?=\s|:|$)[\s:,]*)+/iu, TIRNAK = /^["“”'‘’«»\s:,]+|["“”'‘’«»\s:,]+$/g;
const R_DIL_ONCE = new RegExp(`^${HAM}${EK}\\s+(?:çevir|cevir|tercüme et|söyle|soyle|de ki)(?:ir misin|er misin|sene)?\\s*[:,.]?\\s+(.+)$`, 'u'); // "İngilizceye çevir: …"
const R_DIL_SON = new RegExp(`^(.+?)\\s+(?:cümlesini\\s+|sözünü\\s+|demeyi\\s+|diye\\s+)?${HAM}${EK}\\s+${FIIL}[.!?]*$`, 'u'); // "yarın geliyorum İngilizceye çevir"
const R_DIL_ORTA = new RegExp(`^${HAM}${EK}\\s+(.+?)\\s+(?:nasıl (?:söylenir|söylerim|söyleniyor|denir|derim|deriz|deniyor|diyorlar|söyleriz)|ne demek|demek istiyorum)[.!?]*$`, 'u'); // "Almancada hesap lütfen nasıl denir"
// Çevrilecek söz olduğu gibi (büyük harfiyle) alınır
export function metinAl(ham) {
  const h = String(ham).trim().replace(SIL, '').trim(); let m = h.match(R_DIL_ONCE) || h.match(R_DIL_ORTA) || h.match(R_DIL_SON); if (!m) return null;
  return m[1].replace(SIL, '').replace(/\s+(?:diye|cümlesini|sözünü)$/u, '').replace(/([.!?,])\s+(?:bunu|şunu|onu)$/iu, '$1').replace(TIRNAK, '').trim();
}
const ZAMIR = /^(?:bunu|sunu|onu|bunun|sunun|onun|bu|su|son soyledigimi|soyledigimi|dedigimi|az once soyledigimi|bu cumleyi|son cumleyi)?$/;
const AC = [
  new RegExp(`^(?:${DIL}(?:ye|ya)? )?(?:iki yonlu |canli |anlik )?(?:cevirmen|cevirmenlik|tercuman|tercumanlik|ceviri|cevirme|tercume)(?:i|ligi|yi)?(?: mod\\w*| paneli\\w*)?(?: ${DIL}(?:ye|ya)?)?(?: (?:ac|ac bakalim|baslat|yap|ol|goster|gec|acilsin|istiyorum|lazim))?$`),
  new RegExp(`^(?:karsimdaki|karsidaki|adam|kadin|arkadas|turist|misafir|bu|o)(?: (?:adam|kadin|kisi|cocuk|turist))? ${DIL} (?:konusuyor|biliyor)(?: (?:bana |bize )?(?:cevirmenlik|tercumanlik|cevirmen|tercuman|ceviri) (?:yap|ol))?$`), new RegExp(`^(?:cevirmen|tercuman|cevirmenlik|tercumanlik) (?:yap|ol) (?:bana |bize )?${DIL}(?:ye|ya)?$`),
  new RegExp(`^(?:aramizda |bize |benim icin |burada )*(?:${DIL} )?(?:cevirmen|tercuman|cevirmenlik|tercumanlik|ceviri)(?:im)? (?:yap|ol|yapar|olur|yapalim)$`),
  new RegExp(`^${DIL} (?:konusan |bilen )?(?:biri|biriyle|birisiyle|bir adamla|bir kadinla|arkadasimla|turistle) (?:ile )?(?:konusacagim|konusuyorum|konusmam lazim|konusmak istiyorum)(?: (?:cevirmen|cevirmenlik|tercuman|tercumanlik|ceviri)(?: (?:yap|ol|ac|lazim|istiyorum))?)?$`),
  new RegExp(`^(?:(?:bir )?(?:turistle|biriyle|birisiyle|arkadasimla|bir adamla|bir kadinla|misafirle) )(?:konusacagim|konusuyorum|konusmam lazim) (?:${DIL} )?(?:cevirmen|cevirmenlik|tercuman|tercumanlik|ceviri)(?: (?:yap|ol|ac|lazim|istiyorum))?$`),
];
const KAPAT = /^(?:(?:cevirmen|cevirmenlik|tercuman|tercumanlik|ceviri|cevirme)(?:i|yi|ligi)?(?: mod\w*| panel\w*)? (?:kapat|bitir|durdur|kapansin|kapa|sonlandir|birak|iptal et)|(?:cevirmenden|cevirmen modundan|ceviriden|ceviri modundan|tercumanliktan) cik|(?:cevirmenligi|cevirmeyi|tercumeyi) (?:birak|bitir|kes|durdur)|(?:kapat|kapa|bitir) (?:cevirmeni|ceviriyi|tercumani))$/;
export function coz(s, d) {
  const jarvis = /^\s*(?:hey\s+)?(?:jarvis|carvis|çarvis|jarviz)(?![\p{L}])/iu.test(d.ham), gec = canli.gec !== null && canli.gec === d.ham; canli.gec = null;
  if (KAPAT.test(s)) return canli.acik || d.acik('ceviri') ? { is: 'kapat' } : null;
  if (canli.acik && (jarvis || gec) && !d.aktif && /^(?:kapat|kapa|bitir|yeter|cik|durdur|cevirme)$/.test(s)) return { is: 'kapat' }; // "Hey Jarvis, kapat"
  if (canli.acik && !jarvis && !gec) return { is: 'soz', metin: d.ham };
  const bek = canli.bekle; canli.bekle = null;
  if (bek && Date.now() < bek.son && !jarvis && s.split(' ').length <= 40) return /^(vazgec|vazgectim|iptal|bos ver|bosver|yok)$/.test(s) ? { is: 'vazgec' } : { is: 'tek', dil: bek.dil, metin: d.ham };
  const dil = dilBul(s);
  if (AC.some(r => r.test(s))) return { is: 'ac', dil };
  if (canli.acik) {
    const m = s.match(new RegExp(`^(?:dili |hedef dili |simdi )?${DIL}(?:ye|ya)? (?:gec|yap|olsun|cevir|degistir)$`)); if (m) return { is: 'ac', dil };
    if (/^(?:tekrar|bir daha|yeniden) (?:oku|soyle)$|^tekrarla$/.test(s)) return { is: 'tekrar' };
  }
  if (!dil) return null;
  const c = s.match(new RegExp(`^(.*?) ?${DIL}(?:ye|ya|de|da|si|sini)? (?:cevir|tercume et|soyle|de|nasil soylenir|nasil soylerim|nasil denir|nasil derim|nasil deniyor|nasil soyleniyor|ne|nedir|ne demek)(?:sene|sana)?$`));
  if (c && ZAMIR.test(c[1])) return { is: 'bunu', dil };
  const metin = metinAl(d.ham); if (!metin || ZAMIR.test(yalin(metin))) return metin === null ? null : { is: 'bunu', dil };
  if (/^(?:sarki|turku|fikra|siir|haber|hikaye)/.test(yalin(metin)) || /(?:^| )(?:mesaj\w*|whatsapp\w*) ?/.test(s)) return null; // "İngilizce söyle bir şarkı", mesaj yazdırma
  return { is: 'tek', dil, metin };
}
