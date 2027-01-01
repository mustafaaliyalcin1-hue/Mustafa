// Türkçe model komutları. Saf işlev: metin + ekrandaki durum → istek ya da null (null: söz eski anlamıyla beyin.js'e gider).
// "kapat", "dur", "topla" gibi sözler yalnız ekranda model varken (dur: dönüyorken, topla: ayrıkken) buraya aittir.
import { KATALOG } from './katalog.js';
const duz = s => String(s).toLocaleLowerCase('tr-TR').replace(/[’'`]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9%/ ]+/g, ' ').replace(/\s+/g, ' ').trim();
const KOKLER = Object.entries(KATALOG).flatMap(([ad, t]) => t.kok.map(k => [k, ad])).sort((a, b) => b[0].length - a[0].length);
const EK = '(ni|nu|yi|yu|i|u|leri|lari|lerini|larini|sini|sinin|nin|nun|in|un)?', MODEL = '( (?:modelini|modeli|hologramini|hologrami|maketini))?';
const ADLI = KOKLER.map(([k, ad]) => [new RegExp(`^${k}${EK}${MODEL}(?= |$)`), ad, k]);
const ZAMIR = /^(modeli|modelin|hologrami|hologramin|onu|bunu|sunu|arabayi|araci|hepsini|ikisini|modelleri|hologramlari|butun modelleri|tum modelleri)(?= |$)/, COGUL = /hepsini|ikisini|modelleri|hologramlari/;
const UC = '(?:3 ?de?|uc ?(?:de?|boyutlu))';
const LISTE = new RegExp(`^(?:(?:bana|hangi|butun|tum) )*(?:${UC} )?(?:modeller|modelleri|modellerini|modellerimi|hologramlari|hologramlar|model listesini|model listesi)(?: (?:goster|ac|getir|listele|neler|var|neler var|gelsin))?$`);
const ISLEM = [
  [/^(parcalarina |parcalarini |parcalari )?(ayir|parcala|dagit|patlat)$|^(icini|parcalarini|ic yapisini) (goster|ac)$/, { is: 'ayir' }],
  [/^(parcalari |parcalarini |geri |yeniden )?(birlestir|toparla)$|^(parcalari|parcalarini|geri|yeniden) topla$|^(bir araya|eski haline) getir$/, { is: 'birlestir' }],
  [/^(biraz |biraz daha |daha |iyice |cok |iki kat |iki katina )?(buyut|buyult|buyusun|buyuk yap|buyuk olsun)$/, m => ({ is: 'boy', k: kat(m[1]) })],
  [/^(biraz |biraz daha |daha |iyice |cok |yari yariya |yarisina )?(kucult|kucuk yap|kuculsun|kucuk olsun)$/, m => ({ is: 'boy', k: 1 / kat(m[1]) })],
  [/^(gercek|birebir|bire bir) (boy|boyut|olcu|olcek|buyukluk)[a-z]*( (getir|yap|goster|cevir|buyut))?$|^(birebir|bire bir) (yap|goster)$/, { is: 'gercek' }],
  [/^(normal|ilk|eski) (boy|boyut)[a-z]* (getir|dondur|don|yap)$|^(boyutunu |boyunu )?sifirla$/, { is: 'sifirla' }],
  [/^(dondur|donsun|cevir|dondurmeye basla|donmeye basla|kendi etrafinda dondur)$/, { is: 'dondur' }],
  [/^(donmesin|dondurme|dondurmeyi (birak|kes|durdur)|donmeyi (birak|kes|durdur)|donmesini durdur)$/, { is: 'dur' }],
  [/^((gercek )?(rengini|renklerini|renkli halini)|gercek halini) (goster|ac|getir)$|^(renkli|gercekci) (yap|goster|olsun)$|^renklendir$/, { is: 'renk', renkli: true }],
  [/^(rengini|renklerini) (kapat|kaldir)$|^hologram(a| haline| moduna| gorunumune)? ?(yap|olsun|cevir|getir|al|gec|don|dondur)$|^hologramlastir$/, { is: 'renk', renkli: false }],
  [/^(onume|yanima|buraya|karsima|yakina|yaklastir)( getir| gel| gelsin| koy)?$/, { is: 'getir' }],
];
const kat = s => /iki kat|yari/.test(s || '') ? 2 : /iyice|cok/.test(s || '') ? 1.7 : /biraz/.test(s || '') ? 1.18 : 1.35;
const KALDIR = /^(kaldir|kapat|gonder|gitsin|yok et|kapansin|gizle|sil|al gotur)$/;
// d: {acik:[ad…], donen:bool, ayrik:bool}
export function modelCoz(ham, d = { acik: [], donen: false, ayrik: false }) {
  const s = duz(String(ham).trim()).replace(/^(hey |ok |tamam )?(jarvis|carvis|jarviz|carviz)\b ?/, '').replace(/^(lutfen|hadi|simdi) /, '').replace(/ (lutfen|jarvis|bakalim|artik|hemen|simdi)$/, '').replace(/(ar|er|ir|ur) m[iu]s[iu]n$/, '').trim();
  if (!s) return null; const var_ = d.acik.length > 0;
  if (LISTE.test(s)) return { is: 'liste' };
  let kalan = s.replace(/^(?:bana |bir |su |o |bir tane )+/, ''), ad = null, ekli = false, modelli = false, kok = '', zamir = null;
  for (const [r, a, k] of ADLI) { const m = r.exec(kalan); if (m) { ad = a; kok = k; ekli = !!m[1]; modelli = !!m[2]; kalan = kalan.slice(m[0].length).trim(); break; } }
  if (ad === 'sedan' && !kok.startsWith('sedan') && var_ && !/^(goster|getir)$/.test(kalan)) { ad = null; zamir = 'onu'; } // "arabayı büyüt": ekrandaki araba
  if (!ad && !zamir) { const m = ZAMIR.exec(kalan); if (m) { zamir = m[1]; kalan = kalan.slice(m[0].length).trim(); } }
  kalan = kalan.replace(/^(de|da) /, '');
  const acik = ad && d.acik.includes(ad), t = KATALOG[ad];
  if (ad && /^(goster|getir|gelsin|cikar|koy|olustur|gorelim|ac)$/.test(kalan)) {
    if (kalan === 'ac' && !modelli) return null;
    if (!acik && !modelli) { // gerçek dünyadaki bir istekle karışabilecek sözler sunucuya kalsın
      if ((ad === 'ambulans' || ad === 'polis') && kalan !== 'goster' && !/arabasi|araci/.test(kok)) return null;
      if (t.tekBasina === false && !ekli && kalan !== 'goster' && kok === ad) return null;
      if (kok === 'spor' && !ekli) return null;
    }
    return { is: 'goster', ad };
  }
  if (!var_ || (ad && !acik)) return null;
  const hepsi = !!zamir && COGUL.test(zamir), ek = { ...(ad ? { ad } : {}), ...(hepsi ? { hepsi: true } : {}) };
  if (/^((her seyi|hepsini) (kapat|kaldir|topla|temizle))$/.test(s)) return { is: 'kaldir', hepsi: true, paneller: true };
  if (KALDIR.test(kalan)) return !ad && !zamir && /^(sil|gonder|gizle)$/.test(kalan) ? null : { is: 'kaldir', ...ek };
  if (/^(dur|durdur|dursun)$/.test(kalan)) return d.donen || ad || zamir ? { is: 'dur', ...ek } : null;
  if (kalan === 'topla' && d.ayrik) return { is: 'birlestir', ...ek };
  for (const [r, v] of ISLEM) { const m = r.exec(kalan); if (m) return { ...(typeof v === 'function' ? v(m) : v), ...ek }; }
  return null;
}
