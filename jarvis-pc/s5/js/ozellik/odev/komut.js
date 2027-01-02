// Ödev modu: söz tanıma (saf). Genel bilgi soruları ("Türkiye'nin başkenti") buraya ait değil: ya mod açık olmalı ya da
// "adım adım / öğret / sına / ödev" denmeli ya da konu okul konusu olmalı ("kesirleri anlat").
import { yalin, sayi } from '../metin.js';
export const bilgi = { ad: 'odev', baslik: 'Ödev modu', sahne: false, simge: 'kitap', aciklama: 'Konuyu adım adım öğretir, soruyu çözer, sonra seni sınar.', ornekler: ['Ödev modunu aç', 'Bana kesirleri anlat', 'Şu soruyu adım adım çöz: 2x + 5 = 15', 'Beni sına', 'Anlamadım, daha basit anlat'] };
// ana.js yazar: acik, kip ('menu'|'yukle'|'ders'|'sina'|'sonuc'), bekler (konu beklenen iş), siklar (sadeleştirilmiş şık yazıları)
export const canli = { acik: false, kip: 'menu', bekler: null, siklar: [], kokler: null };
// Ders açıkken araya giren genel soru ("Jüpiter'in kaç uydusu var") derse değil Claude'a gitsin: söz dersten bir sözcük ya da "bu, burada, x…" içermeli
export const kokle = m => new Set(yalin(m).split(' ').filter(k => k.length > 3).map(k => k.slice(0, 5)));
const ISARET = /(?:^| )(?:bu|bunu|bunun|burada|buradaki|buraya|sunu|boyle|oyle|x|y|[xy]i|[xy]in|adim\w*|formul\w*|sonuc\w*|sonucu|islem\w*|cevap\w*|cevab\w*|soru\w*|ornek\w*|kural\w*|konu\w*)(?= |$)/;
const dersle = s => !canli.kokler || ISARET.test(s) || s.split(' ').length < 2 || s.split(' ').some(k => k.length > 3 && canli.kokler.has(k.slice(0, 5)));
const KONU = /(kesir|ondalik|yuzdeler|yuzde problem|oran oranti|orantiyi|uslu|koklu|carpanlara|ozdeslik|denklem|esitsizli|fonksiyon|polinom|parabol|turev|integral|limit(i|leri)? |logaritma|trigonometri|ucgen|cember|dortgen|dikdortgen|geometri|pisagor|oklid|asal say|ebob|ekok|bolunebilme|permutasyon|kombinasyon|olasilig|olasilik|kume|moduler arit|mutlak deger|veri analiz|aritmetik|dizileri|matris|vektor|fotosentez|solunum|hucre|mitoz|mayoz|kalitim|dna |ekosistem|besin zincir|sindirim|dolasim sistem|bosaltim|sinir sistem|iskelet|madde(nin|yi)? hal|atom|molekul|periyodik|element|bilesik|karisim|asit|kimyasal tepkime|mol kavram|kuvvet|newton|hareket yasa|surtunme|basinc|elektrik|ohm|mercek|yansima|kirilma|isi ve sicaklik|isi sicaklik|optik|dalgalar|enerji donusum|is guc enerji|kaldirma kuvvet|cumlenin oge|cumle oge|fiilimsi|sozcuk tur|isim tamlama|sifat|zarf|zamir|noktalama|yazim kural|anlatim bozuk|paragraf|soz sanat|edebi sanat|inkilap|kurtulus savas|osmanli(nin|yi)? |kavimler gocu|ronesans|reform|sanayi devrim|fransiz ihtilal|iklim(ler|i|leri)? |harita bilgi|koordinat|paralel ve meridyen|nufus piramid|levha|simple present|present perfect|past tense|tenses|if clause|relative clause|passive voice|algoritma)/;
const YASAK = /(tarif|yemek|pisir|makarna|kek |whatsapp|mesaj|spotify|youtube|video|muzik|sarki|radyo|internet hiz|hiz testi|ses testi|mikrofon testi|test surusu|alarm|sayac|hatirlat|not al|takvim|maci\b|mac |hava durumu|dolar|euro|altin|fikra|masal|hikaye|oyunu? |oyna|sorunu(nu)? coz|sorunumu coz|sorunlari coz)/;
const FIIL_OGRET = /(?:^| )(?:ogret|ogretsene|ogretmeni istiyorum|ogretebil|ogretmen ol)$/, FIIL_ANLAT = /(?:^| )(?:anlat|anlatsana|acikla|aciklasana|konusunu calisalim|calisalim|calismak istiyorum|calisacagim|ogrenmek istiyorum|ogrenelim|konu anlatimi|konu anlatimi yap|tekrar edelim|ozetle)$/, FIIL_COZ = /(?:^| )(?:coz|cozsene|cozelim|cozebil|cozmeme yardim et|cozumu(?:nu)? (?:goster|anlat))$/;
const SINA = /(?:^| )(?:(?:beni|bizi) (?:sina|sinasana|yokla|test et|sinav yap|sinava cek)|sina beni|(?:beni|bizi) (?:\S+ ){1,6}(?:sina|test et|yokla)|(?:beni|bizi) sin|quiz|quiz yap(?:alim)?|kuiz(?: yap)?|(?:mini |kucuk |kisa )?(?:sinav|test) (?:yap|yapalim|hazirla|coz|cozelim)|sinava hazirla|soru sor|sorular sor|soru sorsana|soru coz(?:elim|dur))$/;
// Konu: Mali'nin yazdığı harflerle, istek sözleri atılmış
const B = '(?<![\\p{L}\\d])', S = '(?![\\p{L}\\d])';
const AT = [/^\s*(?:hey\s+)?jarvis[\s,.!]*/iu, new RegExp(`${B}(?:lütfen|hadi|bana|bize|beni|bizi|adım adım|adim adim|şimdi|biraz|bir daha|detaylı|güzelce|kısaca)${S}[,]?`, 'giu'),
  new RegExp(`${B}(?:öğretir misin|öğretebilir misin|öğretsene|öğretmen ol|öğret|anlatır mısın|anlatabilir misin|anlatsana|anlat|açıklar mısın|açıklasana|açıkla|çözer misin|çözebilir misin|çözsene|çözelim|çözmeme yardım et|çöz|çözümünü göster|sınar mısın|sınasana|sına|yokla|test et|sınava hazırla|(?:mini |küçük |kısa )?(?:sınav|test) (?:yapalım|yap|hazırla|çözelim)|sınava çek|sınav yapalım|test çöz|quiz yap(?:alım)?|quiz|kuiz|soru sorsana|sorular sor|soru sor|soru çözelim|öğrenmek istiyorum|öğrenelim|çalışmak istiyorum|çalışacağım|çalışalım|konu anlatımı yap|konu anlatımı|tekrar edelim|özetle)${S}[.!?]*`, 'giu'),
  new RegExp(`${B}(?:şu|bu)\\s+(?:soruyu|problemi|ödevi|denklemi|konuyu)${S}\\s*:?`, 'giu'), new RegExp(`${B}(?:konusunu|konusunda|konusundan|konusuyla ilgili|konusu|hakkında|ile ilgili|dersinden|üzerine|ödev için|ödevim için|ödevimde)${S}`, 'giu')];
export function konuAl(ham) { let k = String(ham); for (const r of AT) k = k.replace(r, ' '); return k.replace(/\s+/g, ' ').replace(/^[\s:,.;–-]+|[\s:,;–-]+$/g, '').replace(/(?<=\p{L})[.!]$/u, '').trim(); }
const HARF = { a: 0, aa: 0, ah: 0, b: 1, be: 1, bi: 1, c: 2, ce: 2, ci: 2, d: 3, de: 3, di: 3 }, SIRA = { birinci: 0, ilk: 0, ikinci: 1, ucuncu: 2, dorduncu: 3, son: -1, sonuncu: -1 };
export function sikCoz(s) { // "b", "b şıkkı", "ikinci", "cevap c", "üç", ya da şıkkın kendisi → sıra
  const t = s.replace(/^(?:bence |cevap |cevabi |dogru cevap |yanit |sanirim |galiba )+/, '').replace(/ (?:sikki|sikkini|sik|secenegi|secenek|diyorum|derim|olsun|sec|seciyorum|isaretle|bence|dogru|olmali|olabilir)(?= |$)/g, '').trim(), n = canli.siklar.length; if (!t || !n) return -1;
  let i = canli.siklar.indexOf(t); if (i >= 0) return i;
  const h = t.replace(/(?:s[iu](?:n[iu]|na)?|y[iu])$/, ''); if (Object.hasOwn(HARF, t)) i = HARF[t]; else if (Object.hasOwn(SIRA, h)) i = SIRA[h] < 0 ? n - 1 : SIRA[h]; else { const k = /^(?:\d|bir|iki|uc|dort)$/.test(t) ? sayi(t) : null; i = k ? k - 1 : canli.siklar.findIndex(x => x.length > 6 && t.length > 6 && (x.startsWith(t) || t.startsWith(x))); }
  return i >= 0 && i < n ? i : -1;
}
const BASKA = /(hava|yagmur|yagacak|ne haber|nerede kaldi|tatil|saat kac|dolar|euro|altin|muzig?|sarki|radyo|youtube|spotify|whatsapp|mesaj|sayac|alarm|hatirlat|zamanlayici|ekran|panel|model|araba|ses(i|ini) |sesi|mac |maci|fener|galatasaray|not al|takvim|haber|oyun|nefes|cevirmen|pil|sarj|bilgisayar|kapat|jarvis|gunaydin|iyi geceler|nasilsin|tesekkur)/;
export function coz(s, d) {
  const acik = canli.acik || d.acik('odev');
  if (/^(?:odev|ders|odevi|dersi|sinavi|quizi|testi|calisma)(?: (?:mod|panel)\w*)? (?:kapat|bitir|bitirelim|birak|durdur|kapansin|bitti|sonlandir)$|^(?:odevden|dersten|odev modundan|ders modundan) cik$/.test(s)) return acik ? { is: 'kapat' } : null;
  if (/^(?:odev|ders|calisma|ogretmen)(?: mod\w*| panel\w*)?(?: (?:ac|baslat|gec|yapalim|calisalim|istiyorum|acilsin|goster|vakti|zamani))?$|^(?:odevim var|odevim var yardim et|(?:matematik|fizik|kimya|biyoloji|fen|turkce|tarih|cografya|ingilizce) (?:odevim var|odevi yapalim|odevine yardim et|odevime yardim et)|odev yapacagim|odevime yardim et|odevimi yapmama yardim et|odevimi yapalim|sinava calisalim|sinava calisacagim|sinava calismam lazim|odevimde yardim et|odev yardimi|odeve yardim et|ders calisacagim|ders calismam lazim|derse baslayalim|odeve baslayalim|odevlerime yardim et)$/.test(s)) return s === 'ders' || s === 'odev' ? (acik ? null : { is: 'ac' }) : { is: 'ac' };
  const ders = /^(matematik|geometri|fizik|kimya|biyoloji|fen|fen bilgisi|tarih|cografya|edebiyat|turkce) (?:calisalim|calisacagim|calismak istiyorum|calismam lazim|dersi calisalim|dersi yapalim)$/.exec(s); if (ders) return { is: 'ac' };
  const yasak = YASAK.test(s), islem = /\d ?[a-z]? ?(?:\+|-|\/|arti|eksi|carpi|bolu|x) ?\d|\d ?x|x ?\d|kare|=|[a-z]+ (?:arti|eksi|carpi|bolu) [a-z0-9]+.* (?:esittir|esit|kac)/.test(s) || /\d\s*[+\-×x*/÷=^]\s*[\dx]|[xy]\s*[=²^+-]/i.test(d.ham);
  if (acik) {
    const kip = canli.kip;
    if (kip === 'sina') { const i = sikCoz(s); if (i >= 0) return { is: 'sec', i }; if (/^(?:bilmiyorum|pas|gec|bos birak|fikrim yok|atla)$/.test(s)) return { is: 'goster' }; }
    if (/^(?:sonraki|siradaki|diger|oteki)(?: (?:adim|soru)\w*)?(?: (?:gec|goster|gelsin|anlat|sor))?$|^(?:devam|devam et|devam edelim|ilerle|gec|gecelim|anladim|tamam anladim|anladim devam|tamam devam|ileri)$/.test(s)) return { is: 'sonraki' };
    if (/^(?:onceki|bir onceki|geri)(?: (?:adim|soru)\w*)?(?: (?:gec|goster|don|git|al))?$|^(?:geri don|geri git|basa don|bastan basla|bastan anlat)$/.test(s)) return /bas(a|tan)/.test(s) ? { is: 'git', i: 0 } : { is: 'onceki' };
    if (/anlamadim|anlayamadim|anlasilmadi|(?:daha|cok daha) (?:basit|kolay|acik)|basitce|basit anlat|baska (?:turlu|sekilde) anlat|kafam karisti|ornekle anlat|ornek ver/.test(s) && s.split(' ').length <= 9) return { is: 'basit', metin: d.ham };
    if (/^(?:bir |kucuk |biraz )*ipucu(?: (?:ver|versene|lazim|istiyorum|alabilir miyim|goster))?$|^yardim et$|^nasil baslayayim$/.test(s)) return { is: 'ipucu' };
    if (/^(?:dogru )?(?:cevab\w*|sonuc\w*|cozum\w*|yanit\w*) (?:goster|ne|nedir|soyle|ver|kac|neydi)$|^(?:cevap ne|sonuc ne|dogrusu ne|hangisi dogru)$/.test(s)) return { is: 'goster' };
    if (/^(?:tekrar|bir daha|yeniden) (?:oku|soyle|anlat|et)$|^(?:tekrarla|tekrar|ne dedin|duyamadim)$/.test(s)) return { is: 'tekrar' };
    if (/^(?:yeni|baska) (?:konu|soru|ders)(?: (?:sec|ac|sor|gec))?$|^konuyu degistir$/.test(s)) return { is: 'ac' };
    if (/^(?:kapat|bitir|yeter|bitti|cik|bu kadar yeter)$/.test(s) && !d.aktif) return { is: 'kapat' };
  }
  if (SINA.test(s) && !yasak) { const k = konuAl(d.ham); return { is: 'sina', konu: yalin(k).length > 2 ? k : '' }; }
  const adim = /adim adim/.test(s), konuda = KONU.test(s + ' ');
  if (!yasak && (FIIL_COZ.test(s) || /^(?:su |bu )?(?:soruyu|problemi|denklemi|odevi) (?:adim adim )?coz/.test(s) || (/^(?:adim adim )?coz\b/.test(s) && islem))) {
    if (adim || islem || konuda || acik || /soru|problem|denklem|odev|esitlig/.test(s)) { const k = konuAl(d.ham); return { is: 'coz', konu: yalin(k).length > 2 ? k : '' }; }
  }
  if (!yasak && (FIIL_OGRET.test(s) || (adim && !/^adim adim (?:ilerle|git|gidelim)$/.test(s)) || (FIIL_ANLAT.test(s) && konuda))) { const k = konuAl(d.ham); return islem && adim && !konuda ? { is: 'coz', konu: k } : { is: 'anlat', konu: yalin(k).length > 2 ? k : '' }; }
  if (canli.bekler && Date.now() < canli.bekler.son && !BASKA.test(s + ' ') && !yasak && s.split(' ').length <= 40) return /^(?:vazgec|vazgectim|iptal|bos ver|bosver|hicbiri)$/.test(s) ? { is: 'kapat' } : { is: canli.bekler.is, konu: konuAl(d.ham) || d.ham };
  if (acik && !yasak && !BASKA.test(s + ' ')) {
    if (FIIL_ANLAT.test(s)) { const k = konuAl(d.ham); if (yalin(k).length > 2) return { is: 'anlat', konu: k }; }
    if (['ders', 'sina', 'sonuc'].includes(canli.kip) && dersle(s) && (/\?\s*$/.test(d.ham) || /(?:^| )(?:neden|niye|nicin|nasil|nedir|ne demek|nereden|hangi|ne|kac|ne icin|ne zaman kullan\w*)(?= |$)|(?: |^)m[iu]$/.test(s))) return { is: 'soru', metin: d.ham };
  }
  return null;
}
