// "Ne yapabilirsin": bütün yetenekler tek panelde.
export const bilgi = { ad: 'neler', baslik: 'Ne yapabilirsin', sahne: false, simge: 'soru', aciklama: 'Bütün yetenekler ve el hareketleri. Bir örneğe dokun, hemen deneyeyim.',
  ornekler: ['Neler yapabilirsin?', 'Bana bir özellik öner', 'El hareketlerini göster'] };
const HARF = '(?:sen |jarvis |bana |bize |peki |baska |burada |gozlukte |benim icin )*', R = [
  new RegExp(`^${HARF}(?:ne|neler|nasil seyler|hangi isleri|hangi seyleri) (?:yapabilirsin|yapabiliyorsun|yapabilir|yapab|yaparsin|yapabildigini|yapabildiklerini|yapabildigin|bilirsin|biliyorsun|becerirsin|yapabilirsiniz)(?: (?:goster|anlat|soyle|listele|ac|gorelim|bana goster|sen|jarvis|ki|burada|gozlukte))?$`),
  /^(?:yardim|yardim et|bana yardim et|yardim eder?|yardim ed|yardimci ol|yardim lazim|yardim (?:paneli|panelini|menusu|menusunu|ekrani|ekranini|sayfasi|sayfasini)(?: (?:ac|goster|getir))?)$/,
  /^(?:(?:butun|tum|sesli|hangi) )?(?:komutlar|komutlari|komutlarin|komutlarini|komut listesi|komut listesini|ozellikler|ozellikleri|ozelliklerin|ozelliklerini|yeteneklerin|yeteneklerini|yapabildiklerin|yapabildiklerini|marifetlerin|marifetlerini)(?: (?:neler|ne|nedir|goster|ac|listele|getir|soyle|anlat|var))?$/,
  /^(?:sana )?(?:ne|neler) (?:diyebilirim|sorabilirim|soyleyebilirim|isteyebilirim|diyeyim|soyleyeyim)$/, /^(?:ne ise yararsin|ne ise yariyorsun|nasil kullanilirsin|seni nasil kullanirim|bunu nasil kullanirim|nasil kullaniliyor|nasil kullanacagim|nasil kullanilir|ne yapabilirim|neler yapabilirim|burada ne yapabilirim|neler var)$/,
];
const EL = /^(?:(?:butun|tum) )?(?:el )?hareket(?:ler|leri|lerini)(?: (?:goster|neler|ne|ac|anlat|ogret|nelerdi|hatirlat))?$|^el(?:imle|lerimle) (?:ne|neler) yapabilirim$|^el (?:kontrolleri|kontrollerini|hareketi)(?: (?:goster|neler))?$|^ekran(?:i)? (?:elimle )?nasil (?:acilir|kapanir|acarim|kapatirim|acacagim)$/;
const KONU = { zirh: 'Zırh', oda: 'Odan', odam: 'Odan', oyun: 'Oyun', okul: 'Okul', ders: 'Okul', gunluk: 'Günlük', muzik: 'Müzik', kisisel: 'Kişisel' };
const KONUR = /^(?:bana |jarvis )?(?:(?:butun|tum|hangi|ne gibi) )?(zirh|odam|oda|oyun|okul|ders|gunluk|muzik|kisisel) (?:ozellikler|yetenekler|komutlar)(?:i|in|ini|imi)?(?: (?:neler|ne|goster|ac|listele|getir|soyle|anlat|var|neler var))?$|^(?:hangi|ne|neler|ne gibi) (oyun)(?:lar)? (?:var|oynayabilirim|oynayabiliriz)$|^(oyun)(?:lari|larini) (?:goster|listele|say)$|^(?:ne|hangi) (oyun)(?:lari|larin) (?:var|biliyorsun)$/;
const ONER = /^(?:bana )?(?:(?:yeni|rastgele|baska|guzel|havali|eglenceli) )?(?:bir )?(?:(?:yeni|rastgele|baska|guzel|havali|eglenceli) )?(?:ozellik|sey|seyler) (?:oner|onerir misin|onersene|denet|deneyelim|goster bakalim)$|^(?:bana )?(?:bir )?surpriz yap(?:sana)?$|^(?:baska )?(?:ne|neler) (?:deneyebilirim|deneyeyim|deneyelim|denesem)$/;
export function coz(s, d = {}) {
  const k = KONUR.exec(s); if (k) return { is: 'goster', konu: KONU[k[1] || k[2] || k[3] || k[4]] }; if (ONER.test(s)) return { is: 'oner' };
  if (EL.test(s)) return { is: 'goster', sekme: 'el' }; if (R.some(r => r.test(s))) return { is: 'goster' };
  if (d.acik?.('neler') && /^(?:kapat|bunu kapat|kapansin|gizle|yardimi kapat)$/.test(s)) return { is: 'kapat' }; if (/^(?:yardimi|komutlari|yardim panelini) (?:kapat|gizle)$/.test(s)) return { is: 'kapat' };
  return null;
}
