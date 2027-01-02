// Protokol sözlerinin ayrıntısı: komut.js "bize ait" dedikten sonra ana.js bunu sorar. Ayrıca Jarvis'in sorusuna verilen cevaplar. Saf.
import { bul, ek, r, KOS, KUR, BIR, SIL, SORU, GOST } from './komut.js';
// hazır protokollerin adımları (adları komut.js'de)
export const ADIM = {
  'hazir-savas': ['Temayı kırmızı yap', 'Bütün göstergeleri aç', 'Hedef vurma oyunu'],
  'hazir-ders': ['Mavi temaya dön', '40 dakika ders zamanlayıcısı kur', 'Yapılacakları göster'],
  'hazir-parti': ['Mor temaya geç', 'Yıldızları getir', 'Radyoyu aç'],
  'hazir-uyku': ['Panelleri kapat', 'Gece modunu aç', 'Nefes egzersizi yapalım'] };
export function ayrinti(s, h) {
  let m;
  if (/^(?:calisan |su )?protokol(?:u|unu)? (?:durdur|dursun|iptal et|kes|birak|bitir|sonlandir|yarida kes)$/.test(s)) return { is: 'durdur' };
  if ((m = s.match(r(`^(?:(?:butun|tum|kayitli|hazir|kurulu|benim|bana|hangi) )*protokoller\\w*(?: (?:hepsini|tamamini))?(?: (.+))?$`)))) return !m[1] ? { is: 'liste' } : /^(?:sil|temizle|sifirla|yok et)$/.test(m[1]) ? { is: 'hepsiSil' } : /^(?:kapat|gizle|kaldir)$/.test(m[1]) ? { is: 'kapat' } : r(`^(?:${GOST} ?)+$`).test(m[1]) ? { is: 'liste' } : /^nasil (?:calis|kur|yap|ekle)\w*$/.test(m[1]) ? { is: 'yardim' } : null;
  if (r(`^(?:hangi|kac) protokol\\w*(?: var| kurulu)?$|^protokol (?:liste|panel|menu)\\w*(?: ${GOST})?$`).test(s)) return { is: 'liste' };
  if (/^protokolu? nasil (?:kur|yap|ekle|olustur|calis)\w*$/.test(s)) return { is: 'yardim' };
  if (/^(?:son )?(?:sildigim |silinen )?protokol\w* geri (?:al|getir)$/.test(s)) return { is: 'geriAl' };
  if (/^(?:son|az onceki|deminki|ayni) protokolu (?:tekrar |yeniden |bir daha )?\w+$|^protokolu (?:tekrarla|(?:tekrar|yeniden) \w+)$/.test(s)) return /(?:sil|kaldir)$/.test(s) ? null : { is: 'son' };
  // kurma: ad ve adımlar ham söze yakın h'den
  if (r(`^${BIR}protokol(?:u|umu)? ${KUR}$|^yeni (?:bir )?protokol$`).test(h)) return { is: 'kur' };
  m = h.match(r(`^${BIR}protokol(?:u|umu)? ${KUR} (?:ad|ism)i(?:ni)? (.{2,32}?) (?:olsun|koy|yap)(?: (.{3,}))?$`)) || h.match(r(`^${BIR}protokol(?:u|umu)? ${KUR} (?:ad|ism)i(?:ni)? (.{2,32})$`)) || h.match(r(`^${BIR}(?:(?:adi|ismi) )?(.{2,32}?) (?:adinda|adli|isimli|isminde|diye|adiyla|ismiyle|olan) ${BIR}protokol(?:u)? ${KUR}(?: (.{3,}))?$`)) || h.match(r(`^${BIR}(.{2,32}?) protokol(?:u|unu) ${KUR}(?: (.{3,}))?$`));
  if (m && !SORU.test(m[1]) && !/^(?:son|ayni)\b/.test(m[1]) && !(!m[2] && /protokolu?n?u (?:yap|hazirla)\w*$/.test(h) && bul(m[1]))) return { is: 'kur', ad: ek(m[1]), metin: m[2] };
  m = h.match(r(`^${BIR}protokol ${KUR} (.{3,})$|^yeni (?:bir )?protokol (.{3,})$`)); if (m && !SORU.test(m[1] || m[2])) return { is: 'kur', karma: m[1] || m[2] };
  // düzenleme
  m = h.match(/^(.{2,32}?) protokol(?:une|e) (?:(?:yeni |bir )*adim|ekleme) (?:ekle|koy|yap)\w*(?: istiyorum)?$/); if (m) return { is: 'devam', ad: m[1] };
  m = h.match(/^(.{2,32}?) protokol(?:une|e) (?:sunu |bunu |bir de )?(.{3,}?)(?: komutunu| adimini)?(?: da| de)? (?:ekle|koy|ilave et)(?:r m\w+)?$/) || h.match(/^(.{2,32}?) protokol(?:une|e) (?:sunu |bunu |bir de )?ekle (.{3,})$/); if (m) return { is: 'adimEkle', ad: m[1], metin: m[2] };
  m = h.match(r(`^(.{2,32}?) protokolun(?:den|un)? (?:(?:son adim|sonuncu)\\w*|(.{3,}?)(?: adimini| komutunu)?) ${SIL}$`)); if (m) return { is: 'adimSil', ad: m[1], metin: m[2] };
  m = h.match(/^(.{2,32}?) protokolunun (?:adini|ismini) (.{2,32}?) (?:yap|koy|olsun|(?:olarak|diye|ile) degistir)$/); if (m) return { is: 'adDegis', ad: m[1], yeni: m[2] };
  m = s.match(r(`^(.{2,32}?) protokol(?:u|unu|umu) ${SIL}$`)); if (m) return { is: 'sil', ad: m[1] };
  m = s.match(/^(.{2,32}?) protokol(?:unde|u|unu|unun)(?: icinde| adimlari\w*)? (?:ne|neler|nelerden|goster|oku|anlat|degistir|duzenle)(?: \w+)*$/); if (m && bul(m[1])) return { is: 'icerik', id: bul(m[1]).id };
  // çalıştırma
  m = s.match(r(`^(.{2,32}?) protokol(?:u|unu|une|e)?( ${KOS})?$`)) || s.match(r(`^protokolu?( ${KOS})? (.{2,32}?)(?: ${KOS})?$`));
  if (m) { const ad = /^ /.test(m[1] || ' ') ? m[2] : m[1], kos = ad === m[2] ? m[1] : m[2], p = !SORU.test(ad) && bul(ad); if (p) return { is: 'calistir', id: p.id }; if (kos && !SORU.test(ad) && !/^(?:yeni|bir|hangi|bu|su)$/.test(ad)) return { is: 'bulunmadi', ad }; }
  return r(`^protokolu? ${KOS}$`).test(s) ? { is: 'liste', soz: 'Hangisini başlatayım?' } : null;
}
export const YANIT = {
  evet: /^(?:evet|evet evet|sil|evet sil|olur|olur sil|hepsini sil|evet hepsini sil|onayliyorum|onayla|eminim|evet eminim|tamam sil|sil gitsin|ustune yaz|evet ustune yaz|evet degistir)$/,
  hayir: /^(?:hayir|silme|hayir silme|vazgec|vazgectim|iptal|iptal et|dur|kalsin|hayir kalsin|bosver|olmaz|sakin|istemiyorum|yazma|dursun|degistirme)$/,
  tamam: /^(?:tamam|tamamdir|bitti|bu kadar|bu kadar yeter|bitir|kaydet|tamam kaydet|tamam bitti|yeter|yeterli|hepsi bu|hepsi bu kadar|baska yok|o kadar|oldu|hazir|kaydedelim|bitti kaydet|protokolu kaydet)$/,
  geri: /^(?:son adimi sil|sonuncuyu sil|geri al|onu sil|onu cikar|son adimi cikar|son adimi geri al|yanlis oldu|yanlis anladin|onu alma|sonuncuyu cikar)$/,
  vazgec: /^(?:vazgec|vazgectim|iptal|iptal et|bosver|istemiyorum|protokolu iptal et|kurma|hayir)$/,
  dur: /^(?:protokolu )?(?:dur|durdur|iptal|iptal et|vazgec|yeter|kes|birak|bitir|kapat|sus|tamam dur|tamam yeter|sonlandir|dursun)(?: protokolu)?$/,
};
