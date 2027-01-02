// Hitap: Jarvis'in cümlelerindeki seslenmeyi ("Mali", "efendim") senin seçtiğin söze çevirir. Olay yolunda, söz ve altyazı dinleyicilere gitmeden önce olur.
import { duz } from '../metin.js';
import { adTemiz } from './adim.js';
import { hamAl } from '../notlar/soz.js';
const ID = 'protokol-hitap', AY = 'protokol:hitap', YOK = '-', UNVAN = new Set('efendim patron kaptan komutan komutanim sef sefim usta ustam kral kralim reis baskan baskanim pilot kanka dostum hocam hocam abi kardesim sampiyon efsane albayim generalim lider doktor muhendis profesor patronum kaptanim'.split(' ')), DUZGUN = { sef: 'şef', sefim: 'şefim', baskan: 'başkan', baskanim: 'başkanım', komutanim: 'komutanım', kaptanim: 'kaptanım', kralim: 'kralım', kardesim: 'kardeşim', sampiyon: 'şampiyon', albayim: 'albayım', muhendis: 'mühendis', profesor: 'profesör' };
const SECIM = ['Mali', 'efendim', 'patron', 'kaptan', 'komutan', 'şef', 'usta', 'kral', 'reis'];
const buyuk = s => s[0].toLocaleUpperCase('tr-TR') + s.slice(1);
// seslenme: cümle başında "Mali, …" ya da sonunda/virgülden önce "… Mali." Özel ad olarak geçen ("Mali’nin", "Mali başkenti") ve başkasına ait metin değişmez.
const DEGISMEZ = /(?:Göndereyim|Yapayım|[Aa]çayım) m[ıi]\?\s*$|Afrika|Bamako|başkent|\bülke|[Nn]ot(?:un|umu)? (?:var|:)|^Son notun|^Buldum:/u;
export function cevir(metin, ad) { // ad: söz | '-' (seslenme) | undefined (dokunma)
  if (!ad || typeof metin !== 'string' || !/(?:Mali|[Ee]fendim)/.test(metin) || /^\s*Efendim\s*\?/.test(metin) || DEGISMEZ.test(metin)) return metin;
  if (ad === YOK) return metin.replace(/(^|[.!?…]\s+)(?:Mali|Efendim)[,!]\s+(\p{L})/gu, (_, o, h) => o + h.toLocaleUpperCase('tr-TR')).replace(/,?\s+(?:Mali|efendim)(?=\s*(?:[.,!?;:…]|$))/gu, '').replace(/^\s*(?:Mali|Efendim)\s*[.!]?\s*$/u, '');
  return metin.replace(/(^|[.!?…]\s+|[“"]\s*)(?:Mali|Efendim)(?=\s*[,!])/gu, (_, o) => o + buyuk(ad)).replace(/(,?\s)(?:Mali|efendim)(?=\s*(?:[.,!?;:…]|$))/gu, (_, o) => o + ad);
}
export function adDuzelt(ham) { const d = duz(ham); if (d === 'mali') return 'Mali'; if (UNVAN.has(d)) return DUZGUN[d] || d; const a = adTemiz(ham); const k = a.split(' '); return k.every(x => UNVAN.has(duz(x)) || /^(?:buyuk|sevgili|sayin|bas)$/.test(duz(x))) ? a.toLocaleLowerCase('tr-TR') : k.map(buyuk).join(' '); }

export default function kur(J, O, ort) {
  const bus = J.bus, deger = () => J.ayar.get(AY); let simdi = deger(), ornek = ''; J.bus.on('ayar:degisti', e => { if (e?.ad === AY) { simdi = e.deger; ort.tazele(ID); } });
  const asil = bus.emit; bus.emit = function (ad, v) { // yalnız Jarvis'in kendi sözü: konus ve altyazi(jarvis)
    if (simdi && v && (ad === 'konus' || (ad === 'altyazi' && v.kim === 'jarvis')) && typeof v.metin === 'string') { const m = cevir(v.metin, simdi); if (m !== v.metin) { if (!m.trim()) return; v = { ...v, metin: m }; } } return asil.call(this, ad, v); };
  const ad = () => simdi === YOK ? '' : simdi || 'Mali', KUFUR = /\b(?:aptal|salak|gerizekali|mal|pic|orospu\w*|amk|aq|sik\w*|got|ibne|yavsak|serefsiz)\b/;
  function sec(yeni) { J.ayar.set(AY, yeni); O.efekt('onay', null, 0.7); ort.tazele(ID); return deger() === yeni; }
  const ornekSoz = () => simdi === YOK ? 'Notunu aldım.' : cevir('Notunu aldım Mali.', simdi);
  J.panel.turEkle(ID, { gen: 700, enCok: 560, baslik: () => 'Sana nasıl sesleneyim',
    ciz(k) { const T = J.tema, w = (k.g - 20) / 2; let y = 10; [...SECIM, ...(simdi && simdi !== YOK && !SECIM.includes(simdi) ? [simdi] : []), YOK].forEach((a, i) => { const x = k.sol + (i % 2) * (w + 20), yy = y + (i >> 1) * 78, s = a === YOK ? simdi === YOK : simdi ? simdi === a : a === 'Mali'; k.kutu(x, yy, w, 66, { dolu: s ? 'rgba(255,180,84,0.20)' : 'rgba(55,200,255,0.10)', kenar: s ? T.amber : T.buz, k: 11, kal: s ? 2.6 : 1.6 }); k.yaz(a === YOK ? 'Hiçbiri' : buyuk(a), x + w / 2, yy + 46, { f: 'baslik', px: 38, renk: s ? T.amber : T.yazi, hiza: 'center', en: w - 24 }); k.alan(x, yy, w, 66, () => { if (!s) O.de(isler.sec({ hazir: a }).soz); }); ornek = i; }); y += ((ornek >> 1) + 1) * 78 + 6;
      k.yaz('“' + ornekSoz() + '”', k.gen / 2, y + 34, { px: 34, renk: T.buz, hiza: 'center', en: k.g }); return k.paragraf('Başka bir söz için “Bana … de” diyebilirsin.', k.sol, y + 50, k.g, { f: 'dar', px: 27, renk: T.soluk, hiza: 'center' }) + 8; } });
  const isler = {
    sec({ ad: a, ham, hazir }) { if (hazir === YOK) return isler.yok(); const y = hazir || adDuzelt(a === 'mali' ? 'Mali' : hamAl(ham, a)); if (KUFUR.test(duz(y))) return { soz: 'Onu demek istemem. Başka bir söz seç.' }; if (!sec(y)) return { soz: 'Bunu kaydedemedim.' }; return { soz: y === 'Mali' ? 'Peki Mali.' : `Peki ${y}.` }; }, // "Peki kaptan."
    deme({ ad: a }) { const s = duz(a), b = duz(simdi || ''); if (s === 'mali' && (!simdi || b === 'mali')) { sec('efendim'); return { soz: 'Peki efendim.' }; } if (s === 'efendim' && (!simdi || b === 'efendim')) { sec('Mali'); return { soz: 'Peki Mali.' }; } if (s === b) { sec(undefined); return { soz: 'Tamam Mali, demem.' }; } return { soz: 'Zaten öyle demiyorum.' }; },
    yok() { sec(YOK); return { soz: 'Tamam, adını söylemeden konuşurum.' }; }, sifirla() { sec(undefined); return { soz: 'Eskisi gibi, Mali.' }; },
    sor: () => ({ soz: simdi === YOK ? 'Şu an sana bir şey demiyorum. “Bana kaptan de” dersen öyle derim.' : simdi ? `Sana “${simdi}” diyorum.` : 'Bazen adınla, bazen “efendim” diye sesleniyorum. Değiştirmek için “Bana kaptan de” gibi söyle.' }), ac() { ort.panel(ID); return { soz: 'Sana ne diyeyim? Seç ya da söyle.' }; },
  };
  return { yap: k => isler[k.is]?.(k) || { soz: '' }, ad, hitapli: () => simdi !== YOK };
}
