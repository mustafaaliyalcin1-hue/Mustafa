// Futbol paneli: söz tanıma (saf). Takım söylenmezse Fenerbahçe. Kadro, transfer, yorum, başka ligler ve "araştır" sözleri Claude'a/eski yola gider.
export const bilgi = { ad: 'futbol', baslik: 'Futbol paneli', sahne: false, simge: 'top', aciklama: 'Fenerbahçe’nin son maçı, sıradaki maçı ve puan durumu tek panelde.', ornekler: ['Futbol panelini aç', 'Fener’in maçı ne zaman', 'Fenerbahçe son maç kaç kaç', 'Puan durumu', 'Galatasaray’ın sıradaki maçı'] };
const YABANCI = /(kadro|ilk 11|ilk on bir|transfer|sakat|kim atti|kimler atti|golleri|golcu|hakem|hangi kanal|kanalda|yayin|izle|bilet|arastir|internet|neden|niye|yorum|tahmin|sence|sizce|milli|turkiye|dunya kupasi|basketbol|voleybol|hentbol|espor|hali saha|macim|macimiz|okul mac|takvim|hatirlat|ekle|not al|oyunu|oyun |mesaj|whatsapp|yaz$|tarih(i|ce)|kimdir|kimin |teknik direktor|stad|sarki|mars|youtube|video|ozet|haber|hangi maclar|maclar\b|macera|alarm|sayac|avrupa ligi|sampiyonlar|konferans|ispanya|ingiltere|almanya|italya|fransa|premier|la liga|serie a|bundesliga|1 lig|birinci lig|2 lig|ikinci lig|3 lig|real |barcelona|barselona|madrid|chelsea|arsenal|liverpool|manchester|bayern|juventus|milan|inter\b|psg|sampiyon)/;
const EK = "(?:bahce)?(?:n?in|nin|nun|un|e|ye|i|yi|in|a|ya|da|de|dan|den|le|la|ile)?";
const TAKIM = new RegExp(`(?:^| )(?:fener${EK}|galatasaray${EK}|cimbom${EK}|gs|fb|bjk|besiktas${EK}|trabzon(?:spor)?${EK}|basaksehir${EK}|goztepe${EK}|kasimpasa${EK}|gaziantep${EK}|genclerbirligi${EK}|[a-z]{3,}spor${EK})(?= |$)`);
const MAC = /(?:^| )(?:mac|maci|macin|macta|macini|macinda|macin?a)(?= |$)/;
export function coz(s, d) {
  const acik = d.acik('futbol'), takim = TAKIM.test(s), mac = MAC.test(s), sade = s.replace(/^(?:bu |su |bizim |peki |ya |acaba )+/, '');
  if (/^(?:futbol|mac|fener\w*|spor|puan)(?: (?:panel|ekran|tablo|kart)\w*)? (?:kapat|kaldir|gizle|kapansin)$/.test(s)) return acik ? { is: 'kapat' } : null;
  if (/^(?:bana )?(?:futbol|mac|fener\w*|futbol ve mac|spor)(?: (?:panel|ekran)\w*)(?: (?:ac|goster|getir|gelsin|istiyorum|cikar))?$|^futbol(?:u)? (?:ac|goster)$/.test(s)) return { is: 'goster', ne: 'hepsi' };
  if (YABANCI.test(s) || s.split(' ').length > 11) return null;
  let ne = null;
  if (/puan (?:durumu|tablosu|cetveli)|puan durum|lig tablosu|siralama(?:sini|si)? (?:goster|ne|nasil)|(?:^| )kacinci(?:yiz|sirada|siradayiz)?$|kacinci sirada|kac puan|lider kim|lider mi|lideri kim|puan farki/.test(s) && (takim || mac || /puan|lig|siralama|lider|kacinciyiz|siradayiz/.test(s))) ne = 'puan';
  else if (/su an(?:da)? (?:skor|mac|kac)|canli skor|mac(?:i|ta)? (?:su an|canli|devam ediyor)|skor (?:kac|ne)|kacinci dakika|dakika kac$/.test(s) && (takim || mac || /skor/.test(s))) ne = 'canli';
  else if ((takim || mac) && /ne zaman|siradaki|sonraki|gelecek|saat kac|kacta|hangi gun|kiminle|kimle|kime karsi|bu hafta|bu aksam|yarin|bugun mac|maci? var mi|onumuzdeki|fikstur/.test(s) && (mac || /oynuyor|oynayacak|oynuyoruz|fikstur|kiminle|kimle/.test(s))) ne = 'sirada';
  else if (takim && /^\S+ (?:bugun|yarin|bu aksam|bu hafta|haftaya) (?:mi )?(?:oynuyor|oynayacak)(?: mu| mi)?$|^(?:bugun|yarin|bu aksam|bu hafta) \S+ (?:oynuyor|oynayacak)(?: mu| mi)?$/.test(sade)) ne = 'sirada';
  else if ((takim || mac) && /kac kac|kac bitti|ne oldu|ne yapti|yendi mi|yenildi mi|kazandi mi|kaybetti mi|yendik mi|kazandik mi|berabere mi|son mac|skor|sonuc|nasil bitti/.test(s)) ne = 'son';
  else if (takim && mac && /^(?:\S+ ){1,2}mac[a-z]*(?: (?:goster|ac|bilgisi|bilgileri))?$/.test(sade)) ne = 'hepsi';
  return ne ? { is: 'goster', ne, soz: d.ham } : null;
}
