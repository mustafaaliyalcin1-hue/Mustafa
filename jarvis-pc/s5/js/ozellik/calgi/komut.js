// Havada piyano ve davul: sözler. "Piyano müziği çal" müzik isteğidir, buraya ait değildir.
export const bilgi = { ad: 'calgi', baslik: 'Piyano ve davul', sahne: true, simge: 'nota', aciklama: 'Piyanoyu ve davulu klavyeyle, fareyle ya da elinle çalarsın.',
  ornekler: ['Piyano çalmak istiyorum', 'Davul getir', 'Sesi org yap', 'Bir oktav yukarı', 'Çaldığımı dinlet'] };
import { sayi } from '../metin.js';
const FIIL = '(?:modu|modunu|modunu ac|moduna gec|ac|acil|acilsin|getir|gelsin|cikar|goster|ver|kur|cal|calalim(?: mi)?|calayim|calmak istiyorum|calmak istedim|calabilir miyim|calacagim|calsana|istiyorum|koy|yap|a gec|ya gec|gec|gecelim|a gecelim|olustur|calismak istiyorum|cagir)';
const ON = '(?:(?:bir|bi|su|o|havada|havaya|onume|karsima|buraya|odaya|masaya|biraz|sanal|hologram|hadi|ben|gel|bir tane|simdi|3 ?d) )*', SON = '(?:(?:onume|karsima|buraya|odaya|masaya|masanin ustune) )?';
const TUR = [
  ['elektro', '(?:elektro piyano|elektro piyanoyu|elektrikli piyano|elektrikli piyanoyu|elektronik piyano|elektro piyanoya|synthesizer|sintisayzir)'], ['org', '(?:org|orgu|orgum|orga)'],
  ['davul', '(?:davul|davulu|davula|davullari|davullar|davul seti|davul setini|bateri seti|bateri setini|bateri|bateriyi|bateriye|baterileri|trampet|trampeti|perkusyon)'], ['piyano', '(?:piyano|piyanoyu|piyanoya|piyanomu|kuyruklu piyano|kuyruklu piyanoyu|calgi|enstruman|enstrumani|bir enstruman|muzik aleti|muzik aletini)'],
].map(([t, k]) => [t, new RegExp(`^${ON}${k}(?: ${SON}${FIIL})?$`), k]);
const AD = '(?:piyanoyu|piyano|davulu|davul|davullari|bateriyi|orgu|org|elektro piyanoyu|calgiyi|enstrumani|tuslari|klavyeyi)';
const SES = [['elektro', 'elektro|elektro piyano|elektrikli piyano|elektrikli|elektronik piyano|elektronik'], ['org', 'org|kilise orgu|orga|orgu'], ['piyano', 'piyano|normal piyano|normal|gercek piyano|piyanoya|kuyruklu piyano']];

export function coz(s, d) {
  const ak = d.aktif === 'calgi';
  if (/\b(?:muzik|muzigi|muzigini|sarki|sarkisi|sarkisini|parca|parcasi|parcasini|klip|video|videosu|radyo|konser|konseri|dersi|dersleri|nasil|nedir|kim|kimdir|kac|neden|fiyati|fiyat|ne zaman|youtube|spotify|dinlemek|dinleyelim)\b/.test(s) && !/muzik alet/.test(s)) return null;
  if (new RegExp(`^${AD} (?:kapat|kaldir|birak|gitsin|kapansin|yok et|topla|gizle|bitir)$|^calmayi (?:birak|bitir|bitirdim)$`).test(s)) return { is: 'kapat' };
  // kayıt sözleri, çalgı seçiminden önce: "çaldığımı çal"
  if (ak || /caldig/.test(s)) {
    if (/^(?:(?:son |en son |az once |demin )?(?:caldigimi|caldiklarimi|kaydi|kaydimi|kaydettigimi|melodiyi|bunu|onu) )(?:(?:bana|bir daha|tekrar|geri|bir|bastan) )*(?:dinlet|cal|calsana|oynat|dinleyelim|dinleyeyim|dinlemek istiyorum|dinle|goster)$|^(?:dinlet|geri cal|tekrar cal|bir daha cal|bastan cal|kaydi dinlet)$|^ne caldigimi dinlet$/.test(s)) return { is: 'dinlet' };
    if (/^(?:caldigimi|caldiklarimi|calacagimi|melodiyi|bunu|sunu) (?:kaydet|kayda al|kaydetsene|sakla|hafizaya al)$|^(?:kaydet|kayda al|sakla)$/.test(s)) return { is: 'kaydet' };
  }
  if (ak) {
    if (/^(?:kaydi|kayit|kaydetmeyi|kayda)(?: (?:baslat|basla|ac|yap|al))$|^(?:kayda basla|kaydetmeye basla|kayit)$/.test(s)) return { is: 'kaydet', basla: true };
    if (/^(?:kaydi|kayit|kaydetmeyi) (?:bitir|durdur|dursun|kes|bitti|tamam|birak|kapat)$|^(?:calmasin|sus|dur|dursun|durdur|dinletmeyi durdur|calmayi durdur|kes)$/.test(s)) return { is: 'dur', kapa: s === 'durdur' };
    const o = /^(?:(?:(bir|iki|1|2) )?(?:oktav|oktavi|oktavini|oktavlari)|sesi|sesleri|tuslari)(?: (?:daha|biraz))?(?: (bir|iki|1|2))? (yukari|asagi|yukselt|dusur|artir|arttir|azalt|ince|kalin|incelt|kalinlastir|tiz|pes|tizlestir|peslestir|cik|in)(?: (?:al|cik|in|git|yap|tasi|kaydir|cek|olsun|getir))?$/.exec(s);
    if (o && (/oktav/.test(s) || /ince|kalin|tiz|pes/.test(o[3]))) return { is: 'oktav', n: (sayi(o[1] || o[2] || 'bir') || 1) * (/yukari|yukselt|artir|arttir|ince|tiz|cik/.test(o[3]) ? 1 : -1) };
    if (/^(?:oktavi |oktav )(?:sifirla|normale? ?(?:don|getir|yap)?|ortala)$/.test(s)) return { is: 'oktav', n: 0 };
    for (const [t, k] of SES) if (new RegExp(`^(?:(?:sesi|sesini|piyanoyu|bunu|tuslari|calgiyi|piyanonun sesini) )?(?:${k})(?: (?:sesi|sesine|sesini|tonu|tonuna))?(?: (?:yap|yapalim|olsun|gec|cevir|ver|don|getir|al|ac|sec))$|^(?:${k}) (?:sesi|tonu)$`).test(s)) return { is: 'tini', t };
    if (/^(?:daha |biraz |biraz daha )*(?:yaklastir|yakina getir|yakina gel|yaklassin|yakin olsun)$/.test(s)) return { is: 'yer', u: -0.06 };
    if (/^(?:daha |biraz |biraz daha )*(?:uzaklastir|uzaga al|uzaga koy|uzaklassin|geri cek|ileri it)$/.test(s)) return { is: 'yer', u: 0.06 };
    if (/^(?:daha |biraz |biraz daha |piyanoyu |davulu )*(?:yukari kaldir|yukari al|yukselt|yukari cek|yukari)$/.test(s)) return { is: 'yer', y: 0.06 };
    if (/^(?:daha |biraz |biraz daha |piyanoyu |davulu )*(?:asagi indir|asagi al|alcalt|indir|asagi cek|asagi)$/.test(s)) return { is: 'yer', y: -0.06 };
    if (/^(?:(?:piyanoyu|davulu|calgiyi|tuslari|bunu) )?(?:onume|karsima|buraya|yanima)(?: (?:getir|al|koy|gel|gelsin))?$|^(?:piyano|davul) nerede$/.test(s)) return { is: 'yer', onume: true };
    if (/^(?:notalari|nota adlarini|notalarin adini|notalarin adlarini|yazilari|harfleri) (?:gizle|kapat|kaldir)$/.test(s)) return { is: 'yazi', ac: false };
    if (/^(?:notalari|nota adlarini|notalarin adini|notalarin adlarini|yazilari|harfleri) (?:goster|ac|yaz|getir)$/.test(s)) return { is: 'yazi', ac: true };
    const v = /^(?:piyanonun|davulun|baterinin|orgun|calginin) sesini (?:biraz |iyice |cok )?(kis|azalt|dusur|ac|yukselt|artir|arttir)$/.exec(s); if (v) return { is: 'guc', k: /kis|azalt|dusur/.test(v[1]) ? 0.7 : 1.4 };
  }
  for (const [t, r, k] of TUR) if (r.test(s)) { if (/^(?:calgi|trampet|trampeti|org)$/.test(s)) return null; return { is: 'ac', t }; }
  return null;
}
