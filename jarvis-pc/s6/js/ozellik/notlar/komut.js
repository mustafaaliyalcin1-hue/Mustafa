// Not sözleri. Yazma işini panel.js yapar (not_ekle); burada okuma, arama, silme ve sabitleme eklenir.
export const bilgi = { ad: 'notlar', baslik: 'Notlar', sahne: false, simge: 'not', aciklama: 'Söylediğini yazar, sonra okur ya da bulur. Panelde dokunup sabitleyebilir ve silebilirsin.',
  ornekler: ['Şunu not al: yarın projeyi getir', 'Notlarımı oku', 'Son notu oku', 'Notlarımı göster'] };
// ana.js doldurur. soru: {tur:'hepsi'|'yaz', son: ms} Jarvis'in sorduğu soru; silinen: son silinen notun anı
export const baglam = { soru: null, silinen: 0 };
const NOTLAR = '(?:notlar|notlari|notlarim|notlarimi|notlarin|notlarini|notlarimin|not defterini|not defterimi|not defteri)', NOT = '(?:not|notu|notum|notumu|notunu|notlarimdan|notun)';
const r = m => new RegExp(m), OKU = '(?:oku|okusana|okuyuver|soyle|anlat|ne|neydi|ne diyor|ne yaziyor|ne yaziyordu)', SIL = '(?:sil|silsene|cikar|kaldir|yok et|iptal et|at)', GOSTER = '(?:goster|ac|getir|gorelim|gorebilir miyim|listele|cikar)';
const SIRA = { ilk: 1, birinci: 1, ikinci: 2, ucuncu: 3, dorduncu: 4, besinci: 5, altinci: 6, yedinci: 7, sekizinci: 8 };
const secim = k => { k = (k || '').trim(); if (!k) return {}; if (/^(?:en )?(?:son|sonuncu|en yeni|bu|o|su|az onceki|demin aldigim|az once aldigim|son aldigim|son yazdigim)$/.test(k)) return { sira: 1 }; if (k in SIRA) return { sira: SIRA[k] }; const m = k.match(/^(\d{1,2})(?:inci|nci|uncu|ncu)?$/); return m ? { sira: +m[1] } : { ara: k.replace(/^(?:su|o|bu) /, '').replace(/ (?:yazan|diye|diyen|olan|ile ilgili|hakkindaki|ile ilgili olan|adli|gecen|baslikli)$/, '') }; };

export function coz(s, d = {}) { const k = ic(s); return k && (k.ara || k.metin) ? { ...k, ham: d.ham } : k; }
function ic(s) {
  const q = baglam.soru; if (q && Date.now() < q.son) {
    if (q.tur === 'hepsi') { if (/^(?:evet|evet evet|sil|evet sil|hepsini sil|evet hepsini sil|evet hepsini|onayliyorum|onayla|eminim|evet eminim|tamam sil|olur sil|sil gitsin|hepsi gitsin)$/.test(s)) return { is: 'hepsiEvet' }; if (/^(?:hayir|silme|hayir silme|vazgec|vazgectim|iptal|iptal et|dur|kalsin|bosver|olmaz|sakin|istemiyorum|hayir kalsin)$/.test(s)) return { is: 'hepsiHayir' }; }
    if (q.tur === 'yaz') { if (/^(?:vazgec|vazgectim|iptal|iptal et|hayir|bosver|hicbir sey|yok bir sey)$/.test(s)) return { is: 'vazgec' }; if (s.length > 1 && !/^(?:kapat|dur|sus|yardim)$/.test(s)) return { is: 'yaz', metin: s, tam: true }; }
  }
  if (/\b(?:sinav|ders|matematik|fizik|okul|karne) not(?:u|um|lari|larim|unu|umu)?\b/.test(s) && !/\b(?:al|sil)$/.test(s) || /^(?:nasil|neden|nota|nota\w*)\b/.test(s)) return null; // sınav notu, müzik notası başka şey
  let m;
  // yaz
  if (/^(?:bir |yeni )?not (?:al|ekle|ekl|yaz|tut|alalim|almak istiyorum|ekleyelim)$|^(?:bir sey|bunu) not (?:al|et)$|^yeni not$/.test(s)) return { is: 'sorYaz' };
  m = s.match(/^(?:sunu |bunu |sunlari )?(?:bir |yeni )?not (?:al|et|ekle|yaz|ekl|alir misin|eder misin)(?: bana)? (.{2,})$/) || s.match(/^(?:sunu |bunu )?(?:notlarima|notlara|not defterime|not defterine|not olarak) (?:sunu |bunu )?(?:ekle|ekl|yaz|kaydet|al)(?: bana)? (.{2,})$/) || s.match(/^(?:notlarima|notlara|not defterime|not olarak) (?:sunu |bunu )?(.{2,}?) (?:diye )?(?:ekle|ekl|yaz|kaydet)$/); if (m && !/^(?:aldim|aldin|misin|mi)\b/.test(m[1])) return { is: 'yaz', metin: m[1] };
  m = s.match(/^(.{2,}?) (?:diye )?(?:bir )?(?:not (?:al|et|ekle|ekl|yaz)|notlarima (?:ekle|ekl|yaz|kaydet)|notlara (?:ekle|ekl|yaz)|notunu al|not olarak (?:al|yaz|kaydet))$/); if (m && !/^(?:nasil|neden|ne zaman|kac|hangi|bir|yeni|sunu|bunu)$/.test(m[1]) && !/^(?:nasil|neden|ne zaman)\b/.test(m[1])) return { is: 'yaz', metin: m[1].replace(/^(?:sunu|bunu) /, '') };
  // hepsini sil
  if (r(`^(?:(?:butun|tum) )?${NOTLAR}(?: (?:hepsini|tamamini|tumunu|butununu))? (?:sil|temizle|bosalt|sifirla|yok et|silsene)$|^(?:butun|tum) not(?:lar\\w*|larin\\w*) (?:sil|temizle|hepsini sil)$`).test(s)) return { is: 'hepsi' };
  // oku
  if (r(`^(?:(?:butun|tum) )?${NOTLAR}(?: bana)? (?:oku|okusana|okur|neler|ne|neydi|ne var|neler var|soyle)$`).test(s) || /^(?:notlarimda|notlarda|not defterimde) (?:ne|neler) (?:var|yaziyor|vardi)$|^(?:ben )?(?:ne|neler) not (?:almistim|aldim|almisim|ettim|etmistim)$|^hangi notlar(?:im)? var$|^kac not(?:um)? var$|^not(?:um)? var$/.test(s)) return { is: 'oku' };
  m = s.match(r(`^(?:en )?(?:son|ilk|sonuncu|ikinci|ucuncu|dorduncu|besinci)(?: aldigim| yazdigim)? ${NOT}(?: ${OKU})?$`)); if (m) return { is: 'okuBir', ...secim(s.replace(/^en /, '').split(' ')[0]) };
  if (/^(?:en )?son ne not (?:almistim|aldim|ettim)$/.test(s)) return { is: 'okuBir', sira: 1 };
  // göster, kapat
  if (r(`^(?:(?:butun|tum) )?${NOTLAR} ${GOSTER}$|^not(?:lar)? (?:panelini|ekranini) (?:ac|goster)$`).test(s)) return { is: 'goster' };
  if (r(`^${NOTLAR} (?:kapat|gizle|kaldir)$|^notlar panelini kapat$`).test(s)) return { is: 'kapat' };
  // geri al
  if (/^(?:son )?(?:sildigim |silinen )?not(?:u|umu)? (?:geri al|geri getir|geri yukle)$/.test(s) || (baglam.silinen && Date.now() - baglam.silinen < 20000 && /^(?:geri al|geri getir|yanlis sildin|yanlis oldu|onu geri getir)$/.test(s))) return { is: 'geri' };
  // tek notu sil / sabitle / bul
  m = s.match(r(`^(?:su |o )?(.+?) (?:yazan |diyen |olan |diye |adli |ile ilgili |hakkindaki )?${NOT} ${SIL}$`)); if (m) return /^(?:butun|tum)$/.test(m[1]) ? { is: 'hepsi' } : { is: 'sil', ...secim(m[1]) };
  m = s.match(r(`^(?:su |o )?(.+?) ${NOT} (?:sabitle|uste al|basa al|one al|yukari al|igne(?:le)?)$`)); if (m) return { is: 'sabit', ...secim(m[1]) };
  m = s.match(r(`^(?:su |o )?(.+?) ${NOT} (?:sabitleme|sabitini kaldir|sabitten cikar)$`)); if (m) return { is: 'sabit', kaldir: true, ...secim(m[1]) };
  m = s.match(/^(?:su |hani )?(.+?) (?:diye|yazan|ile ilgili|hakkinda|gecen|diyen)(?: bir)? (?:not|notum|notu|notumu)(?: (?:vardi|var|almistim|olacakti|olmali|yazmistim))?(?: (?:onu |sunu |bir |bana )*(?:bul|goster|oku|ara|getir|ac|neydi|nerede|nerde))?$/) || s.match(r(`^(?:su |o )?(.+?) notu(?:nu|mu|m)? (?:bul|ara|oku|goster|getir|ac|neydi|nerede|nerde|ne diyordu|ne yaziyordu)$`)) || s.match(/^(?:notlarimda|notlarda|notlarimdan|notlarin icinde|notlarimin icinde) (.+?) (?:ara|bul|gecen var|gecen|var mi|var|diye ara|oku|goster)$/) || s.match(/^(.+?) (?:notlarimda|notlarda) (?:ara|bul|var mi|var)$/); if (m) { const k = m[1].replace(/ (?:yazan|diye|diyen|olan|ile ilgili|hakkindaki|gecen)$/, ''); return /^(?:son|en son|ilk|ikinci|ucuncu|bu|o)$/.test(k) ? { is: 'okuBir', ...secim(k) } : { is: 'bul', ara: k }; }
  return null;
}
