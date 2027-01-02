// Gözlüğün oda sınırı: sayfa sınırsız oturum ister; buradan sıkılaştırılır ya da geri alınır.
export const bilgi = { ad: 'sinir', baslik: 'Oda sınırı', sahne: false, simge: 'oda', aciklama: 'Gözlük oda sınırı istemesin ya da yine istesin.', ornekler: [],
  alt: [{ ad: 'sinir', baslik: 'Oda sınırı', aciklama: 'Odanı görürken gözlük sınır istemez. Hâlâ çıkıyorsa söyle, başka yolu denerim.', ornekler: ['Sınır hâlâ çıkıyor', 'Sınırı geri getir'], grup: 'Kişisel' }] };
const S = '(?:(?:oda|guvenlik|gozluk|gozlugun|oyun alani) )?(?:sinir|siniri|sinirini|sinirlari|guardian|guardiani)';
const KAPA = new RegExp(`^(?:jarvis |bu |su )?${S} (?:istemesin|isteme|istemesini (?:kaldir|kapat)|kaldir|kaldirsana|kapat|cikmasin|cizmeyeyim|olmasin|(?:hala |yine |niye |neden )*(?:cikiyor|istiyor|geliyor|var))$|^${S}siz (?:kullan|calis|ac|mod)$|^sinirsiz (?:kullan|calis|mod|modu ac)$`);
const AC = new RegExp(`^${S} (?:geri getir|geri gelsin|ac|olsun|istesin|geri ac)$`);
export function coz(s) { return KAPA.test(s) ? { is: 'kapa', hala: /hala|yine|cikiyor|istiyor|geliyor| var$/.test(s) } : AC.test(s) ? { is: 'ac' } : null; }
