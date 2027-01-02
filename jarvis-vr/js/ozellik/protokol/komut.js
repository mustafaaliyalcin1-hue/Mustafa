// Kişisel aile: protokoller, ekran düzeni, göstergeler, hitap, özet. Saf: söz → iş.
import { duz } from '../metin.js';
const alt = (ad, baslik, aciklama, ornekler) => ({ ad, baslik, grup: 'Kişisel', aciklama, ornekler });
export const bilgi = { ad: 'protokol', baslik: 'Kişisel ayarlar', sahne: false, simge: 'liste', aciklama: 'Protokoller, düzen, göstergeler, hitap', ornekler: ['Protokollerimi göster', 'Ekran düzenini kaydet', 'Günaydın'],
  onyukle: 'protokol:hitap', // bu ayar varsa açılışta {is:'izle'}
  alt: [alt('protokol', 'Protokoller', 'Birkaç komut tek sözle, sırayla.', ['Kütüphane modu', 'Yeni protokol kur', 'Ben oyun gecesi deyince temayı mor yap, sonra radyoyu aç', 'Protokollerimi göster']),
    alt('duzen', 'Ekran düzeni', 'Panellerin yerini ve boyunu saklar, aynısını kurar.', ['Ekran düzenini kaydet', 'Düzenimi geri getir', 'Bu düzeni ders olarak kaydet']),
    alt('gosterge', 'Kask göstergeleri', 'Kaskta ne görüneceğini sen seç.', ['Göstergeleri ayarla', 'Pusulayı gizle', 'Pil göstergesini aç', 'Sade görünüm']),
    alt('hitap', 'Hitap', 'Sana istediğin gibi seslenirim.', ['Bana kaptan de', 'Bana nasıl hitap ediyorsun?', 'Hitap şeklini değiştir']),
    alt('ozet', 'Günaydın ve iyi geceler', 'Saat, hava, işler, notlar ve alarmlar; kısaca.', ['Günaydın', 'İyi geceler', 'Günümü özetle'])] };

export const baglam = { silinen: 0 }; // silme anı: “geri al”
export const HAZIR = [
  { id: 'hazir-savas', ad: 'Kod kırmızı', es: 'savas' },
  { id: 'hazir-ders', ad: 'Kütüphane modu', es: 'ders' },
  { id: 'hazir-parti', ad: 'Parti zamanı', soz: ['parti modu', 'parti yapalim'] },
  { id: 'hazir-uyku', ad: 'Uyku zamanı', soz: ['uykuya hazirlan'] }];
let sa = null, sb = null, sonL = []; const oku = k => { try { return globalThis.localStorage?.getItem('jarvisvr:protokol:' + k) ?? ''; } catch { return ''; } }, dz = m => { try { const v = JSON.parse(m || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
export function liste() { const a = oku('liste'), b = oku('gizli'); if (a !== sa || b !== sb) { sa = a; sb = b; const K = dz(a).filter(p => p?.ad && p.adim?.length), g = new Set([...dz(b), ...K.map(p => p.id)]); sonL = [...K, ...HAZIR.filter(p => !g.has(p.id))]; } return sonL; }

export const r = m => new RegExp(m);
const DOLGU = /^(?:modu|mod|zamani|vakti|gecesi|protokol\w*|benim|su|bu|o)$/, soy = s => duz(s).split(' ').filter(k => k && !DOLGU.test(k)), ADLAR = p => [p.ad, ...(p.soz || [])].map(duz);
const ayni = (a, b) => { if (a === b) return true; const en = Math.min(a.length, b.length); let n = 0; while (n < en && a[n] === b[n]) n++; return n >= 3 && n >= en - (en > 4 ? 1 : 0) && Math.max(a.length, b.length) - n <= 4; };
export function bul(ad) {
  const L = liste(), d = duz(ad), t = L.find(p => p.es === d || ADLAR(p).includes(d)); if (t) return t; const A = soy(ad); if (!A.length) return null;
  const E = L.filter(p => { const B = soy(p.ad); return B.length && A.length >= B.length - 1 && A.every(x => B.some(y => ayni(x, y))); }); return E.length === 1 ? E[0] : null;
}

const MI = '(?: m[iu]\\w*)?'; export const KOS = `(?:(?:basla|calistir|calissin|uygula|yurut|etkin|aktif)\\w*(?: et| olsun)?|(?:ac|yap|gec|gir)(?:[ae]lim|[ae]r|s[ae]n[ae]|[iu]?s[iu]n)?|devreye \\w+)`, KUR = `(?:(?:kur|olustur|yap|ekle|hazirla|tanimla|yarat)\\w*(?: istiyorum)?${MI})`, BIR = '(?:(?:yeni|bir|bi|kendi|bana|su|benim icin) )*', SIL = '(?:sil|kaldir|cikar|unut|yok et|at)\\w*';
export const SORU = /\b(?:ne|neden|niye|nasil|nedir|nerede|kim|kimin|kac|hangi|m[iu]|demek|anlar\w*|neyi|niyet\w*)\b/, KOMUT = /(?:^| )(?:ac|kapat?|baslat?|kur|goster|cal|kis|yap|soyle|oku|gizle|gec|ekle|don|koy|topla|oynat?|azalt|yukselt|bekle|\w+(?:dur|tir|dir|lat)|getir|\w{2,}s[iu]n(?:lar)?|\w{2,}[ae]l[iu]m|\w{2,}[aeiu]rs[iu]n|\w{2,}r m[iu]s[iu]n|\w{2,}m[ae]ni istiyorum)$/, GOST = '(?:goster|ac|neler|ne|listele|getir|oku|say|soyle|var|gor)\\w*';
export const ek = s => s.replace(/^(?:bir|bu|su|yeni|bana) /, '').trim();
function protokol(s, h) {
  let m;
  if (h.includes('protokol')) { // yalnız “bize mi ait”; ayrıntı soz.js'de
    const soru = SORU.test(s), q = s.replace(/^(?:(?:son|ayni|calisan|sildigim|silinen|az onceki|deminki|yeni|bir|hazir|kayitli|butun|tum|benim|bana) )+/, ''), ad = q.match(/^(?!hangi|kac)(.{2,32}?) protokol/)?.[1];
    const ait = r(`protokolu?(?:n?u|mu)? ${KUR}(?= |$)`).test(h) && !/\bnasil\b/.test(h) || /^(?:hangi|kac) protokol|^protokol\w* nasil (?:kur|yap|ekle|olustur|calis)\w*$|^protokol(?:ler\w*)?$|^protokoller\w* (?!ne (?:demek|ise|icin)|ned)/.test(q)
      || (ad ? bul(ad) || !soru && r(` protokol(?:u|unu|une|e) (?:${KOS}|.*(?:ekle|koy)|${SIL})$| protokolun(?:un (?:adini|ismini|son)|den) `).test(q) : !soru && (r(`^protokol\\w* (?:${KOS}|${GOST}|dur|iptal|kes|birak|bitir|sonlan|yarida|geri|tekrar|yeniden|liste|panel|menu)`).test(q) || bul(q.slice(9)) || /^yeni (?:bir )?protokol .{3,}/.test(h)));
    return ait ? { is: 'soz', s, h } : null;
  }
  if (Date.now() - baglam.silinen < 20000 && /^(?:geri al|geri getir|yanlis sildin|yanlis oldu)$/.test(s)) return { is: 'geriAl' };
  m = h.match(/^(?:ben |eger |ne zaman )*(?:sana )?(.{2,32}?) (?:de[dy]igimde|d[ei]yince|dersem|dedigim (?:zaman|an|anda)|soyleyince) (.{3,})$/); if (m && KOMUT.test(m[2].replace(/ (?:tamam|olur) m[iu]$/, '')) && !SORU.test(m[2].replace(/ m[iu]s[iu]n$/, '')) && !/^(?:biri(?:si)?|o|annem|babam|hoca)\b/.test(m[1])) return { is: 'kur', ad: ek(m[1]), metin: m[2] };
  // yalnız adıyla: “oyun gecesine geç”
  const y = s.replace(r(` ${KOS}$`), ''); for (const p of liste()) for (const d of ADLAR(p)) if (s === d || y === d || (y !== s && y.startsWith(d) && /^(?:n?[iuae]|y[iuae])$/.test(y.slice(d.length)))) return { is: 'calistir', id: p.id, kisa: true };
  return null;
}

const DON = '(?:(?:ekran|panel|pencere|kask|hud|gorunum)(?:in|un|lerin|lerimin)? )?', DZ = '(?:duzen|yerlesim)(?:i|im|ini|imi)?', DZE = '(?:duzen|yerlesim)(?:i|im|ini|imi|e|ine|ime)?', SAK = '(?:kaydet|kaydede\\w+|sakla\\w*|hatirla|aklinda tut|unutma|ezberle)', KRAL = '(?:ac|getir|geri getir|geri yukle|yukle|kur|uygula|gec|don|geri don|geri gelsin|gelsin|kurulsun)', PNL = '(?:panel|pencere|ekran)(?:i|leri|imi|lerimi)';
function duzen(s) {
  let m; const BU = '(?:(?:bu|su|simdiki|su anki|mevcut|benim|bunu) )?', OL = ' (?:olarak|diye|adiyla|ismiyle|adinda|icin)', ad = k => ({ ad: k.replace(/^(?:bir|bu|su) /, '').replace(r(` ${DZ}$`), '') }); if (!/duzen|yer[il]|kaydettigim|halde|haliyle|boyle/.test(s)) return null;
  if (r(`^${BU}${DON}${DZ} (?:boyle )?${SAK}$|^(?:${PNL}) (?:bu halde|boyle|bu sekilde|bu haliyle|oldugu gibi) ${SAK}$|^(?:panel|pencere)ler(?:im)?in yer(?:ini|lerini) ${SAK}$`).test(s)) return { is: 'kaydet' };
  m = s.match(r(`^${BU}${DON}${DZ} (.{2,30}?)${OL} ${SAK}$`)) || s.match(r(`^(?:bunu|boyle|bu hali|bu halini|bu ekrani) (.{2,30}? ${DZ})${OL} ${SAK}$`)) || s.match(r(`^(?!bu |su )(.{2,24}?) ${DZ} (?:olarak )?${SAK}$`)); if (m) return { is: 'kaydet', ...ad(m[1]) };
  if (r(`^(?:bir )?(?:onceki|evvelki) ${DON}${DZE} ${KRAL}$`).test(s)) return { is: 'onceki' };
  if (r(`^(?:(?:kayitli|kaydettigim|sakladigim|eski|son|benim|ayni|kendi) )*${DON}${DZE} ${KRAL}$|^(?:${PNL}|her seyi) (?:(?:eski )?yer|kaydettigim)\\w*(?: \\w+)? (?:koy|diz|getir|yerlestir)$|^(?:benim|kayitli) ${DON}${DZ}$`).test(s)) return { is: 'kur' };
  if ((m = s.match(r(`^(?:(?:butun|tum|kayitli|hangi|benim) )*${DON}(?:duzenler|yerlesimler)(im|i|imi)?(?: hepsini)?(?: (.+))?$`)))) return m[2] === 'sil' ? { is: 'hepsiSil' } : /^(?:kapat|gizle)$/.test(m[2] || '') ? { is: 'kapat' } : m[2] ? r(`^(?:${GOST} ?)+$`).test(m[2]) ? { is: 'liste' } : null : m[1] ? { is: 'liste' } : null;
  if (r(`^(?:kayitli )?${DON}${DZ} (?:sil|unut)$`).test(s)) return { is: 'sil' };
  m = s.match(r(`^(?!gunes |toplum|dunya )(.{2,24}?) ${DON}${DZE} (?:${KRAL}|(sil))$`)); return m && !SORU.test(m[1]) ? { is: m[2] ? 'sil' : 'kur', ad: m[1] } : null;
}

const GG = '(?:gosterge\\w*|bilgi(?:si|leri)\\w*|ibaresini)', GIZ = '(?:kapat?|gizle|kaldir|gosterme|gorunmesin|olmasin|cikar|sil|gitsin|kapansin|istemiyorum)', ACK = '(?:ac|goster|getir|geri getir|geri ac|gorunsun|olsun|dursun|koy|ekle|acilsin|gelsin|istiyorum)', KSK = '(?:kask|ekran|hud|vizor|gorunum)', DEN = `(?:${KSK}(?:im)?[dt][ae]n|hududan|onumden)`, DE_ = `(?:${KSK}(?:im)?[dt][ae])`;
const GAD = { pusula: 'pusula(?:yi|si|sini|nin|lari)?', saat: '(?:saat(?:i|in|ini)?|tarihi?|saat ve tarihi?)', hava: '(?:hava(?:yi|nin|sini)?|hava durumu(?:nu|nun)?|sicaklig?[iu]?)', ucus: '(?:ucus(?:un|u)?|yukseklik|yuksekligi|hiz|hizi|hizimi)', hedef: '(?:hedef(?:i|in|leme|ler|leri)?|nesne ad\\w+|hedef cercevesi(?:ni)?)', medya: '(?:medya(?:yi)?|calan(?:i| sarki| sarkiyi)?|muzik|sarki(?: adi| adini)?)', baglanti: '(?:baglanti(?:yi|lari|lar)?(?: durumu(?:nu)?)?|pil(?:i|in)?(?: durumu(?:nu)?)?|sarj(?:i|in)?|batarya(?:yi|nin)?)', kask: '(?:(?:kask(?:in|imin)? |vizor(?:un)? )?(?:cerceve(?:yi|si|sini)?|kenar\\w*|govdesi(?:ni)?))' };
function gosterge(s) {
  const t = k => s.match(r(k)); if (t(`^(?:${KSK}(?:in|imin)? )?gosterge\\w*(?: (?:panel|ayar|liste|menu|ekran)\\w*)? (?:sec|ayarla|duzenle|degistir|ozellestir|neler)\\w*(?: istiyorum)?$|^(?:${KSK} )?gosterge(?:ler)? (?:ayar|panel|menu|liste)\\w*(?: ${GOST})?$|^${KSK} gostergeleri$|^${KSK}(?:i|u|imi|umu) (?:ozellestir|ayarla|duzenle)\\w*(?: istiyorum)?$|^${DE_} (?:ne|neler|hangi (?:bilgiler|gostergeler)) (?:gorun|ol)\\w*(?: sec\\w*)?$`)) return { is: 'ac' };
  if (t(`^(?:butun|tum) (?:kask )?(?:gostergeler|gostergeleri|bilgileri) ${ACK}$|^(?:kask )?(?:gostergeleri|gostergelerini|gostergelerin) (?:hepsini |tamamini )?(?:ac|getir)$|^(?:tam|dolu|normal) (?:kask|gorunum)(?:e|a)?(?: (?:gec|don|olsun|ac|yap))?$`)) return { is: 'hepsi', ac: true };
  if (t(`^(?:(?:butun|tum) )?(?:kask )?(?:gostergeler|gostergeleri|gostergelerin hepsini) (?:kapat|kaldir|kapansin|olmasin|istemiyorum)$`)) return { is: 'hepsi', ac: false };
  if (t(`^(?:sade|yalin|temiz) ${KSK}(?:e|a|i)?(?: (?:gec|olsun|ac|yap|istiyorum))?$|^(?:gostergeleri|kaski|gorunumu|ekrani) (?:sadelestir|azalt|sade yap|sade olsun|yalinlastir)$|^${DE_} cok (?:fazla )?sey var$`)) return { is: 'sade' };
  for (const ad in GAD) for (const [h, ac] of [[GIZ, false], [ACK, true]]) { const N = GAD[ad], Y = ac ? DE_ : `(?:${DEN}|${DE_})`;
    if (t(`^(?:${Y} )?${N} ${GG} (?:${Y} )?${h}$|^${N} ${Y} ${h}$|^${Y} ${N} ${h}$`) || (ad === 'pusula' || ad === 'kask' && /^(?:kask|vizor)/.test(s)) && t(`^${N} ${h}$`) || !ac && /^(?:saati?|pili?|baglantilari|sarji|cerceveyi) (?:gizle|gosterme|gorunmesin)$/.test(s) && t(`^${N} `) || ac && ad === 'baglanti' && /^(?:pili|sarji|bataryayi|pil durumunu) goster$/.test(s)) return { is: 'parca', ad, ac }; }
  return null;
}

const SIMDI = '(?:(?:artik|bundan (?:sonra|boyle)|hep|sen|simdi) )*', SES = '(?:hitap et|seslen|cagir|konus)\\w*', DEGIL = /^(?:bir sey\w*|evet|hayir|tamam|merhaba|selam|gunaydin|iyi \w+|dogruyu|oyle|boyle|soyle|sunu|bunu|onu|seni seviyorum|bir|hos ?geldin)$|\b(?:cevir|ingilizce|almanca|neydi|unuttun|sayar?|yok|sey)\b/;
function hitap(h) {
  let m; const t = k => h.match(r(k)); if (!/\b(?:bana|beni|hita|benim|isimsiz|(?:adim|ismim)(?:i|la|le)\b)/.test(h)) return null;
  if (t(`^${SIMDI}bana ${SIMDI}(?:(?:hic ?bir sey|isim|ad) (?:deme|soyleme)|hitap etme|(?:adimi|ismimi) soyleme|seslenme)$|^${SIMDI}(?:bana )?(?:isimsiz|hitapsiz|(?:adimi|ismimi) soylemeden) konus$|^(?:adimi|ismimi) soyleme$`)) return { is: 'yok' };
  if (t(`^${SIMDI}(?:bana )?(?:kendi )?(?:adimla|ismimle) ${SES}(?: istiyorum| m\\w+)?$`)) return { is: 'sec', ad: 'mali' };
  if (t(`^${SIMDI}(?:bana )?(?:normal|eskisi gibi|eski gibi|onceki gibi) ${SES}$|^hita(?:bi|p seklini|bini|bimi) (?:sifirla|normale dondur)$`)) return { is: 'sifirla' };
  if (t(`^(?:sen )?(?:bana )?(?:nasil|ne diye) (?:hitap ed|seslen|cagir)\\w*(?:sun|sin)$|^(?:sen )?bana ne (?:diyorsun|diyeceksin)$`)) return { is: 'sor' };
  if (t(`^(?:bana )?(?:(?:nasil|ne diye) (?:hitap edec|seslenec)\\w+|hitap seklini?|hitabi|hitabini?|hitabimi) (?:degis|sec|ayarla)\\w*(?: istiyorum)?$`)) return { is: 'ac' };
  m = t(`^${SIMDI}bana ${SIMDI}(.{2,24}?) (?:deme|demeyi birak|demesene|diye seslenme|diye hitap etme|demeni istemiyorum)$`); if (m && !DEGIL.test(m[1]) && !SORU.test(m[1])) return { is: 'deme', ad: m[1] };
  m = t(`^${SIMDI}(?:bana|beni) ${SIMDI}(.{2,28}?) (?:de|desene|dersin|diyebilirsin|diyeceksin|der misin|demelisin|(?:diye|olarak) ${SES}(?: m\\w+)?|(?:demeni|diye hitap etmeni|diye seslenmeni|diye cagirmani) (?:istiyorum|isterim))(?: (?:artik|bundan sonra|olur mu|tamam mi))*$`) || t('^(.{2,28}?) (?:de|diye seslen|diye hitap et) bana(?: artik| bundan sonra)?$') || t('^benim (?:adim|ismim) ([a-z]{2,16}(?: [a-z]{2,16})?)$');
  return m && m[1].split(' ').length <= 3 && !DEGIL.test(m[1]) && !SORU.test(m[1]) ? { is: 'sec', ad: m[1].replace(/^(?:sadece|yalnizca|hep) /, '') } : null;
}

const VER = '(?:ver|cikar|goster|oku|soyle|gec|yap|anlat|hazirla|getir|alayim|istiyorum)', KIM = '(?: (?:efendim|dostum|canim|kral|mali|kaptan|patron|sana(?: da)?|ben \\w+im|ben \\w+um))?';
const SABAH = r(`^(?:gun ?aydin(?:lar)?${KIM}|hayirli sabahlar|ben (?:uyandim|kalktim)|(?:yeni )?gune basla(?:yalim|yayim|dik)?|sabah (?:ozet|rapor|brifing)\\w*(?: ${VER})?)$`), GECE = r(`^(?:iyi geceler${KIM}|iyi uykular|hayirli geceler|(?:ben )?(?:yatiyorum|yatacagim|uyuyacagim|(?:uyumaya|yatmaya) gidiyorum)(?: artik| ben)?|gunu (?:kapat|bitir)\\w*|(?:gece|aksam) (?:ozet|rapor)\\w*(?: ${VER})?)$`), GUN = r(`^(?:gun|gunun|bugunun|gunumun|gunluk) (?:ozet|rapor)\\w*(?: ${VER})?$|^(?:bu)?gun(?:umu|u) ozetle$|^(?:ozetimi|(?:kisa )?(?:bir )?ozet) (?:ver|gec)$`);
const YAZIM = s => s.replace(/\b(?:portokol|protokul|potokol|protocol|protokal)/g, 'protokol');
export function coz(s, d = {}) {
  s = YAZIM(s); const h = YAZIM(duz(d.ham ?? s)).replace(/^(?:hey |ok |tamam |peki )?(?:jarvis|carvis|jarviz|carviz)\b ?/, '').replace(/^(?:(?:lutfen|hadi|haydi|simdi|kanka|abi) )+|(?: (?:lutfen|jarvis|kanka|abi|hadi))+$/g, ''), ver = (oz, k) => k && { ...k, oz, sahnesiz: true, ham: d.ham ?? s };
  if (/^(?:sunu |bunu )?not (?:al|et|ekle)\b/.test(s) && !/d[ei]yince|dersem/.test(h) || /whatsapp|mesaj at/.test(s) && !/protokol|d[ei]yince|dersem/.test(h)) return null;
  const k = ver('protokol', protokol(s, h)) || ver('hitap', hitap(h)) || ver('duzen', duzen(s)) || ver('gosterge', gosterge(s)); if (k) return k;
  for (const [is, R] of [['sabah', SABAH], ['gece', GECE], ['gun', GUN]]) if (R.test(s)) return ver('ozet', { is });
  return d.acik?.('protokol') && /^(?:(?:bunu|paneli) )?(?:kapat|gizle)$|^kapansin$/.test(s) ? { is: 'kapat', oz: 'panel', sahnesiz: true } : null;
}
