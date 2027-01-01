// "Ne yapabilirsin": bütün yetenekler tek panelde.
export const bilgi = { ad: 'neler', baslik: 'Ne yapabilirsin', sahne: false, simge: 'soru', aciklama: 'Bütün yetenekler ve el hareketleri. Bir örneğe dokun, hemen deneyeyim.',
  ornekler: ['Neler yapabilirsin?', 'El hareketlerini göster'] };
const HARF = '(?:sen |jarvis |bana |bize |peki |baska |burada |gozlukte |benim icin )*', R = [
  new RegExp(`^${HARF}(?:ne|neler|nasil seyler|hangi isleri|hangi seyleri) (?:yapabilirsin|yapabiliyorsun|yapabilir|yapab|yaparsin|yapabildigini|yapabildiklerini|yapabildigin|bilirsin|biliyorsun|becerirsin|yapabilirsiniz)(?: (?:goster|anlat|soyle|listele|ac|gorelim|bana goster|sen|jarvis|ki|burada|gozlukte))?$`),
  /^(?:yardim|yardim et|bana yardim et|yardim eder?|yardim ed|yardimci ol|yardim lazim|yardim (?:paneli|panelini|menusu|menusunu|ekrani|ekranini|sayfasi|sayfasini)(?: (?:ac|goster|getir))?)$/,
  /^(?:(?:butun|tum|sesli|hangi) )?(?:komutlar|komutlari|komutlarin|komutlarini|komut listesi|komut listesini|ozellikler|ozellikleri|ozelliklerin|ozelliklerini|yeteneklerin|yeteneklerini|yapabildiklerin|yapabildiklerini|marifetlerin|marifetlerini)(?: (?:neler|ne|nedir|goster|ac|listele|getir|soyle|anlat|var))?$/,
  /^(?:sana )?(?:ne|neler) (?:diyebilirim|sorabilirim|soyleyebilirim|isteyebilirim|diyeyim|soyleyeyim)$/, /^(?:ne ise yararsin|ne ise yariyorsun|nasil kullanilirsin|seni nasil kullanirim|bunu nasil kullanirim|nasil kullaniliyor|nasil kullanacagim|nasil kullanilir|ne yapabilirim|neler yapabilirim|burada ne yapabilirim|neler var)$/,
];
const EL = /^(?:(?:butun|tum) )?(?:el )?hareket(?:ler|leri|lerini)(?: (?:goster|neler|ne|ac|anlat|ogret|nelerdi|hatirlat))?$|^el(?:imle|lerimle) (?:ne|neler) yapabilirim$|^el (?:kontrolleri|kontrollerini|hareketi)(?: (?:goster|neler))?$|^ekran(?:i)? (?:elimle )?nasil (?:acilir|kapanir|acarim|kapatirim|acacagim)$/;
export function coz(s, d = {}) {
  if (EL.test(s)) return { is: 'goster', sekme: 'el' }; if (R.some(r => r.test(s))) return { is: 'goster' };
  if (d.acik?.('neler') && /^(?:kapat|bunu kapat|kapansin|gizle|yardimi kapat)$/.test(s)) return { is: 'kapat' }; if (/^(?:yardimi|komutlari|yardim panelini) (?:kapat|gizle)$/.test(s)) return { is: 'kapat' };
  return null;
}
