// Türkçe model komutları. Saf işlev: metin + ekrandaki durum → istek ya da null (null: söz eski anlamıyla beyin.js'e gider).
// "kapat", "dur", "topla" gibi sözler yalnız ekranda model varken (dur: dönüyorken, topla: ayrıkken) buraya aittir.
import { KATALOG } from './katalog.js';
const duz = s => String(s).toLocaleLowerCase('tr-TR').replace(/[’'`]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9%/ ]+/g, ' ').replace(/\s+/g, ' ').trim();
const KOKLER = Object.entries(KATALOG).flatMap(([ad, t]) => t.kok.map(k => [k, ad])).sort((a, b) => b[0].length - a[0].length);
const EK = '(ni|nu|yi|yu|i|u|leri|lari|lerini|larini|sini|sinin|nin|nun|in|un)?', MODEL = '( (?:modellerini|modelleri|modeller|modelinin|modelini|modelin|modeli|model|hologramlarini|hologramini|hologrami|hologram|maketini|maketi))?';
const ADLI = KOKLER.map(([k, ad]) => [new RegExp(`^${k}${EK}${MODEL}(?= |$)`), ad, k]);
const ZAMIR = /^(modeli|modelin|hologrami|hologramin|onu|onun|bunu|bunun|sunu|arabayi|arabanin|araci|aracin|hepsini|ikisini|modelleri|hologramlari|butun modelleri|tum modelleri)(?= |$)/, COGUL = /hepsini|ikisini|modelleri|hologramlari/;
const UC = '(?:3 ?de?|uc ?(?:de?|boyutlu))';
// "ekrana", "önüme", "buraya": gösterme isteğinin yeri; anlamı değiştirmez
const YER = /^(?:(?:ekrana|ekranda|onume|karsima|yanima|buraya|odaya|odama|masaya|bana|bize|bir tane|de|da|hemen|simdi) )+(?=(?:goster|getir|gelsin|cikar|koy|olustur|ac|yukle|cagir)(?:sene|sana|ir misin|ar misin)?$)/;
const GOSTER = /^(?:(?:goster|getir|cagir|yukle|koy|cikar|ac)(?:sene|sana|iver|abilir misin|ebilir misin)?|gelsin|acilsin|olustur|gorelim|goreyim|gormek istiyorum|gorebilir miyim|istiyorum|lazim)$/;
const ON = /^(?:(?:bana|bir|su|o|bir tane|ekrana|onume|karsima|buraya|odaya|uc boyutlu|3 boyutlu|3 ?d|hologram|kirmizi|siyah|beyaz|mavi|sari|guzel|havali) )+/;
const LISTE = new RegExp(`^(?:(?:bana|hangi|butun|tum) )*(?:${UC} )?(?:araba |arac |otomobil )?(?:(?:modeller|modelleri|modellerini|modellerimi|hologramlari|hologramlar|model listesini|model listesi)(?: (?:goster|ac|getir|listele|neler|var|neler var|gelsin|cikar|gormek istiyorum))?|(?:bir )?(?:model|hologram) (?:goster|ac|getir|cikar))$`);
const YER_SON = / (?:ekrana|ekranda|onume|karsima|buraya|odaya|bana) (?=(?:goster|getir|ac|cikar|gelsin)$)/;
// "parçalarına / parçalara / parça parça / tek tek … ayır, ayırsana, ayrılsın, sök, dağıt, böl" ve devriği
const PARCA = '(?:(?:butun|tum|hepsini|tek|parca|parcalar|parcalari|parcalarini|parcalarina|parcalara|parcalarindan|parcasini|parcaya|icini|ikiye|birbirinden) )', EYLEM_EKI = '(?:abil|ebil|sana|sene|in|iver|manizi istiyorum|mani istiyorum|meni istiyorum|mak istiyorum|mek istiyorum)?';
const AYIR = new RegExp(`^${PARCA}*(?:(?:ayir|ayristir|parcala|dagit|patlat|sok|bol)${EYLEM_EKI}|ayrilsin|ayrilsinlar|parcalansin|dagilsin|sokulsun)(?: (?:parcalarini|parcalarina|parcalara|parcalari))?$|^(?:icini|parcalarini|parcalari|ic yapisini) (?:goster|ac|gorelim|gormek istiyorum)(?:sana|sene)?$`);
const PARCALI = /parca|icini|ic yapi|ayristir|sok/;
const ISLEM = [
  [AYIR, { is: 'ayir' }],
  [/^(?:(?:parcalari|parcalarini|parcalar|geri|yeniden|tekrar) )*(?:(?:birlestir|toparla)(?:sana|sene|abil|ebil)?|birlessin|tak)$|^(?:(?:parcalari|parcalarini|geri|yeniden|tekrar) )+topla$|^(?:(?:tekrar|geri|yeniden) )?(?:bir araya|eski haline|ilk haline) getir$/, { is: 'birlestir' }],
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
  if (LISTE.test(s.replace(YER_SON, ' ').trim())) return { is: 'liste' };
  const yalin = s.replace(ON, ''); let kalan = ADLI.some(([r]) => r.test(yalin)) ? yalin : s.replace(/^(?:bana |bir |su |o |bir tane )+/, ''), ad = null, ekli = false, modelli = false, kok = '', zamir = null;
  for (const [r, a, k] of ADLI) { const m = r.exec(kalan); if (m) { ad = a; kok = k; ekli = !!m[1]; modelli = !!m[2]; kalan = kalan.slice(m[0].length).trim(); break; } }
  if (ad === 'sedan' && !kok.startsWith('sedan') && var_ && !/^(goster|getir)$/.test(kalan)) { ad = null; zamir = 'onu'; } // "arabayı büyüt": ekrandaki araba
  if (!ad && !zamir) { const m = ZAMIR.exec(kalan); if (m) { zamir = m[1]; kalan = kalan.slice(m[0].length).trim(); } }
  kalan = kalan.replace(/^(de|da) /, ''); if (ad) kalan = kalan.replace(YER, '');
  const acik = ad && d.acik.includes(ad), t = KATALOG[ad];
  if (ad && (GOSTER.test(kalan) || (!kalan && modelli && !acik))) {
    // "arabayı aç" gerçek dünyadan da olabilir; "spor arabayı aç" ise model ister
    if (/^ac/.test(kalan) && !modelli && !(ekli && /araba|sedan|suv|moto|sistemi|disli/.test(kok) && kok !== 'araba')) return null;
    if (/^(istiyorum|lazim)$/.test(kalan) && !modelli) return null;
    if (!acik && !modelli) { // gerçek dünyadaki bir istekle karışabilecek sözler sunucuya kalsın
      if ((ad === 'ambulans' || ad === 'polis') && kalan !== 'goster' && !/arabasi|araci/.test(kok)) return null;
      if (t.tekBasina === false && !ekli && kalan !== 'goster' && kok === ad) return null;
      if (kok === 'spor' && !ekli) return null;
    }
    return { is: 'goster', ad };
  }
  // Ekranda model yokken "arabayı parçalarına ayır": getir, sonra ayır. Hangi araba olduğu söylenmediyse son modele model.js karar verir.
  if (AYIR.test(kalan) && (ad ? !acik : !var_) && (ad || (zamir && PARCALI.test(kalan)) || /parca/.test(kalan))) return { is: 'goster', ad: /^(araba|otomobil)$/.test(kok) ? null : ad, sonra: 'ayir', ...(/^(araba|otomobil)$/.test(kok) || /^ara/.test(zamir || '') ? { araba: true } : {}) };
  if (!var_ || (ad && !acik)) return null;
  const hepsi = !!zamir && COGUL.test(zamir), ek = { ...(ad ? { ad } : {}), ...(hepsi ? { hepsi: true } : {}) };
  if (/^((her seyi|hepsini) (kapat|kaldir|topla|temizle))$/.test(s)) return { is: 'kaldir', hepsi: true, paneller: true };
  if (KALDIR.test(kalan)) return !ad && !zamir && /^(sil|gonder|gizle)$/.test(kalan) ? null : { is: 'kaldir', ...ek };
  if (/^(dur|durdur|dursun)$/.test(kalan)) return d.donen || ad || zamir ? { is: 'dur', ...ek } : null;
  if (kalan === 'topla' && d.ayrik) return { is: 'birlestir', ...ek };
  for (const [r, v] of ISLEM) { const m = r.exec(kalan); if (m) return { ...(typeof v === 'function' ? v(m) : v), ...ek }; }
  return null;
}
