// Yapılacaklar listesi sözleri. "Listeye süt, yumurta ve peynir ekle" → üç öğe (bölmeyi ana.js ham sözden yapar).
import { duz } from '../metin.js';
export const bilgi = { ad: 'yapilacak', baslik: 'Yapılacaklar', sahne: false, simge: 'liste', aciklama: 'Kalıcı yapılacaklar listesi. Satıra dokununca tik atılır; bitenler alta iner.',
  ornekler: ['Yapılacaklara ekmek almayı ekle', 'Listeye süt, yumurta ve peynir ekle', 'Ekmek almayı bitirdim', 'Listemde ne var?', 'Yapılacakları göster'] };
// soru: {tur:'ekle'|'hepsi', son}. liste(): kayıtlı öğeler; "ödevi bitirdim" yalnız listede öyle bir iş varsa buraya aittir.
export const baglam = { soru: null, liste() { try { const L = JSON.parse(globalThis.localStorage?.getItem((globalThis.JARVIS_ONEK || 'jarvisvr:') + 'yapilacak') || '[]'); return Array.isArray(L) ? L : []; } catch { return []; } } };

const ayniKok = (a, b) => { if (a === b) return true; const en = Math.min(a.length, b.length); let n = 0; while (n < en && a[n] === b[n]) n++; return n >= 2 && n >= en - (en > 3 ? 1 : 0) && Math.max(a.length, b.length) - n <= 6; };
const BOS = new Set('bir bu su o ve de da icin isi isini isimi gorevi gorevini maddesi maddesini listeden listedeki bugun ben artik'.split(' ')), EYLEM = /^(?:al|yap|et|git|ol|ver|bak|ara|at|coz|oku|yaz|gonder|bitir|tamamla|temizle|hazirla)(?:mak|mek|ma|me|mayi|meyi|di|ti|dim|tim)?$/;
const kok = s => duz(s).split(' ').filter(k => k && !BOS.has(k));
// sözün bir öğeye uyumu 0..1: iki yönün küçüğü; "almak" gibi genel fiil tek başına yetmez
export function puan(soz, metin) { const a = kok(soz), b = kok(metin), ana = a.filter(x => !EYLEM.test(x)), var_ = (x, L) => L.some(y => ayniKok(x, y)); if (!a.length || !b.length) return 0; if (ana.length && !ana.some(x => var_(x, b))) return 0; if (!ana.length && a.length < b.length) return 0; const bAna = b.filter(x => !EYLEM.test(x)); return Math.min(a.filter(x => var_(x, b)).length / a.length, (bAna.length ? bAna : b).filter(x => var_(x, a)).length / (bAna.length || b.length)); }
export const enIyi = (soz, L, esik = 0.34) => { const E = L.map(o => [puan(soz, o.metin), o]).filter(([p]) => p >= esik).sort((x, y) => y[0] - x[0]); return E.length ? E.filter(([p]) => p === E[0][0]).map(([, o]) => o) : []; };

const r = m => new RegExp(m), YP = '(?:yapilacaklar|yapilacaklari|yapilacaklarimi|yapilacaklarim|yapilacak|gorevler|gorevleri|gorevlerim|gorevlerimi|isler|islerim|islerimi|isleri|is|gorev|alisveris)', LN = '(?:liste|listesi|listem|listemi|listeyi|listesini)';
const L_E = '(?:(?:yapilacaklar|yapilacak|gorev|gorevler|is|isler|alisveris) (?:listesine|listeme|listemize|listeye)|yapilacaklara|yapilacaklarima|yapilacaklarimiza|gorevlere|gorevlerime|islere|islerime|listeye|listeme|listemize|listesine)', L_DEN = '(?:(?:(?:yapilacaklar|yapilacak|gorev|is|alisveris) )?(?:listesinden|listeden|listemden)|yapilacaklardan|yapilacaklarimdan|gorevlerden|gorevlerimden)', L_DE = '(?:(?:(?:yapilacaklar|yapilacak|gorev|is|alisveris) )?(?:listemde|listede|listesinde)|yapilacaklarimda|yapilacaklarda|gorevlerimde)';
const NE = `(?:(?:${YP} )?${LN}|yapilacaklari|yapilacaklarimi|yapilacaklar|yapilacaklarim|gorevleri|gorevlerimi|gorevlerim|gorevler|islerimi)`, EKLE = '(?:ekle|ekl|eklensin|yaz|koy|kaydet|ilave et|at)', GOSTER = '(?:goster|ac|getir|gorelim|gorebilir miyim|cikar)';
const TAMAM = '(?:bitirdim|yaptim|tamamladim|hallettim|hallettik|bitti|tamam|tamamdir|tamamlandi|yapildi|halloldu|oldu|aldim|attim|ettim|gonderdim|okudum|yazdim|cozdum|verdim|aradim|gittim|temizledim|odedim)';
const AIT_DEGIL = /^(?:whatsapp|not al|nasil|neden|spotify)|\b(?:calma|oynatma|muzik|sarki|film|dizi|izleme|istek|fiyat|takim|oyuncu|arkadas|puan) list|\b(?:sarki|playlist|spotify|whatsapp)/;

export function coz(s, d = {}) { const k = ic(s); return k && k.kim !== undefined ? { ...k, ham: d.ham } : k; }
function ic(s) {
  const q = baglam.soru; if (q && Date.now() < q.son) {
    if (q.tur === 'hepsi') { if (/^(?:evet|sil|evet sil|hepsini sil|evet hepsini sil|onayliyorum|onayla|eminim|temizle|evet temizle)$/.test(s)) return { is: 'hepsiEvet' }; if (/^(?:hayir|silme|hayir silme|vazgec|vazgectim|iptal|iptal et|dur|kalsin|bosver|olmaz|istemiyorum)$/.test(s)) return { is: 'hepsiHayir' }; }
    if (q.tur === 'ekle') { if (/^(?:vazgec|vazgectim|iptal|iptal et|hayir|bosver|hicbir sey|yok bir sey)$/.test(s)) return { is: 'vazgec' }; if (s.length > 1 && !/^(?:kapat|dur|sus|yardim)$/.test(s)) return { is: 'ekle', kim: s.replace(/ (?:ekle|ekl|yaz)$/, ''), tam: true }; }
  }
  if (AIT_DEGIL.test(s)) return null; let m;
  if (r(`^${L_E} (?:bir sey |sunu |bir madde |bir is )?${EKLE}$|^(?:yeni |bir )?(?:gorev|is|madde|yapilacak) (?:ekle|ekl|yaz)$`).test(s)) return { is: 'sorEkle' };
  m = s.match(r(`^${L_E} (?:ekle|ekl|yaz) (.{2,})$`)) || s.match(/^(?:yeni |bir )?(?:gorev|yapilacak|madde) (?:ekle|ekl) (.{2,})$/) || s.match(r(`^${L_E} (?:sunu |bunu |sunlari |bir de |bir |de |da )?(.{2,}?)(?: de| da)? ${EKLE}$`)) || s.match(r(`^(.{2,}?)(?: de| da)? ${L_E} ${EKLE}$`)) || s.match(/^(.{2,}) (?:yapilacak|gorev|yapilacak is) olarak (?:ekle|ekl|yaz)$/); if (m) return { is: 'ekle', kim: m[1] };
  if (/^(?:bitenleri|biten isleri|biten gorevleri|bitmisleri|tamamlananlari|tamamlanmislari|yapilanlari|tikli olanlari|tiklileri|tiklenenleri|bitirdiklerimi|yaptiklarimi)(?: listeden)? (?:temizle|sil|kaldir|cikar|at)$/.test(s)) return { is: 'bitenler' };
  if (r(`^(?:(?:butun|tum) )?${NE}(?: (?:hepsini|tamamini|tumunu))? (?:temizle|sil|bosalt|sifirla)$`).test(s)) return { is: 'hepsi' };
  if (r(`^(?:(?:butun|tum) )?${NE} ${GOSTER}$|^(?:yapilacaklar|yapilacaklarim|yapilacaklar listesi|yapilacaklar listem|gorev listesi|gorev listem)$`).test(s)) return { is: 'goster' };
  if (r(`^${NE} (?:kapat|gizle|kaldir)$`).test(s)) return { is: 'kapat' };
  if (r(`^(?:(?:butun|tum) )?${NE}(?: bana)? (?:oku|okur|say|soyle|neler|ne|ne durumda)$|^(?:${L_DE}) (?:ne|neler|kac sey|kac is|kac madde)(?: (?:var|kaldi|vardi|yaziyor))?$|^(?:bugun )?(?:ne|neler) yap(?:mam|acaktim|maliydim|maliyim|mam gerekiyor|mam lazim)(?: (?:lazim|lazimdi|gerek|gerekiyor|gerekiyordu|gerekli))?$|^(?:kac|ne kadar|ne) (?:isim|is|gorevim|gorev) (?:kaldi|var)$|^(?:bugun )?(?:yapacaklarim|yapacagim isler)(?: bugun)?(?: (?:ne|neler|neydi|nelerdi))?$|^yapacak (?:ne|neler|neyim|isim)(?:im)? (?:var|kaldi)$`).test(s)) return { is: 'oku' };
  m = s.match(r(`^${L_DEN} (.{2,}?) (?:sil|cikar|kaldir|at)$`)) || s.match(r(`^(.{2,}?) ${L_DEN} (?:sil|cikar|kaldir|at)$`)); if (m) return { is: 'sil', kim: m[1] };
  m = s.match(/^(.{2,}?) (?:tikini|isaretini) (?:kaldir|geri al|sil)$/) || s.match(/^(.{2,}?) (?:bitmedi|yapilmadi|daha bitmedi|henuz bitmedi)$/); if (m && (/tikini/.test(s) || enIyi(m[1], baglam.liste().filter(o => o.bitti), 0.5).length)) return { is: 'geri', kim: m[1] };
  // açıkça tikleme: listede yoksa bunu söyler
  m = s.match(/^(.{2,}?)(?:na|ne|ya|ye|a|e|nin yanina|in yanina)? (?:tik at|tik koy|tik isareti koy)$/) || s.match(/^(.{2,}?) (?:tikle|isaretle|(?:bitti|yapildi|tamamlandi|tamam) (?:olarak isaretle|say|yap))$/); if (m) { if (/^(?:hepsin|hepsi|hepsini|tumun|tumunu|butunun)$/.test(m[1])) return { is: 'hepsiBitti' }; if (/^(?:buna|bun|sun|on|bu|bunu|onu)$/.test(m[1])) return null; return { is: 'bitti', kim: m[1] }; }
  if (/^(?:hepsini|tumunu|butun isleri|butun gorevleri|listedekilerin hepsini) (?:bitirdim|yaptim|tamamladim|hallettim)$/.test(s)) return baglam.liste().some(o => !o.bitti) ? { is: 'hepsiBitti' } : null;
  m = s.match(r(`^(.{2,}?) ${TAMAM}$`)); if (m) { const E = baglam.liste(); if (E.length && enIyi(s.replace(/ (?:bitirdim|yaptim|tamamladim|hallettim|hallettik|bitti|tamam|tamamdir|tamamlandi|yapildi|halloldu|oldu)$/, ''), E.filter(o => !o.bitti), 0.5).length) return { is: 'bitti', kim: s.replace(/ (?:bitirdim|yaptim|tamamladim|hallettim|hallettik|bitti|tamam|tamamdir|tamamlandi|yapildi|halloldu|oldu)$/, '') }; }
  return null;
}
