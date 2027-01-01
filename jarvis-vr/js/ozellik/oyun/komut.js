// Odada mini oyunlar: balon patlatma, blok kulesi, hafıza. Söz → iş. Saf.
export const bilgi = { ad: 'oyun', baslik: 'Mini oyunlar', sahne: true, simge: 'oyun', aciklama: 'Odanda elinle oynanan üç kısa oyun: balon patlatma, blok kulesi, hafıza.', ornekler: ['Oyun oynayalım', 'Balon patlatma oyna', 'Blok kulesi oyna', 'Hafıza oyunu'] };
const ON = '(?:(?:hadi|haydi|gel|bir|su|biraz|bana|benimle|seninle|yine|simdi) )*';
const FIIL = '(?:oyna|oyn|oynayalim|oynayayim|oynamak istiyorum|oynayabilir miyiz|oynayabilir miyim|oynasana|oynatsana|oynat|oynuyoruz|oynasak(?: mi)?|oynayak|oyniyalim|ac|acsana|acalim|baslat|baslayalim|baslasin|basla|getir|goster|istiyorum|kur|kuralim|yapalim|yap|patlat|patlatalim|diz|dizelim|acabilir misin|olsun|gec|gecelim|gelsin|lutfen)';
const SON = `(?: ${FIIL})?$`, OY = '(?:oyunu|oyununu|oyununa|oyun)';
const BALON = new RegExp(`^${ON}(?:(?:balon|balonlari|balonu|balonlar|baloncuk|baloncuklari|baloncuklar|kopuk|kopukleri) (?:patlatma|patlatmaca|patlatmayi|patlatalim|patlat|patlatayim|patlatmak istiyorum|vurma)(?: ${OY})?|(?:balon|baloncuk|balonlu) ${OY})${SON}`);
const KULE = new RegExp(`^${ON}(?:(?:blok|bloklu|kutu|kule|blokla|bloklarla|kup|tugla) (?:kulesi|kulesini|dizme|dizmece|kurma|yapma|kulesi yapma|kule|ust uste dizme|koyma)(?: ${OY})?|(?:blok|kule|kutu|tugla) ${OY}|kule (?:kuralim|yapalim|dizelim|kurayim)|blok (?:dizelim|ust uste koyalim)|bloklarla (?:kule|oyun)|(?:bloklari|kutulari|kup|kupleri|kutu|tugla) (?:ust uste )?(?:dizelim|diz|koyalim))${SON}`);
const HAFIZA = new RegExp(`^${ON}(?:(?:hafiza|hafizali|bellek|zihin|renk|renkli isik|isik|sira|sirayi|renk siralama|renkleri) (?:${OY}|hatirlama|takip|tekrar(?:lama)?|ezberleme|testi|siralama)(?: ${OY})?|hafizami (?:test et|sina|dene|olc))${SON}`);
const RITIM = new RegExp(`^${ON}(?:ritim|ritm|ritimli|ritmik|dans|muzik ritim) (?:${OY}|tutma(?: oyunu)?)${SON}`);
const GENEL = new RegExp(`^${ON}(?:(?:mini|kucuk|kisa|eglenceli|guzel|odada|elle|el|bir) )*(?:oyun|oyunu|oyunlar|oyunlari|oyunlarini|oyunlarimi|oyunlara|mini oyun) ?(?:${FIIL}|bak|bakalim|secelim|sec|listele|menusu|menusunu ac|var mi|neler var|hangileri var|neler|oynayabilecegim ne var)$|^${ON}(?:mini|kucuk) (?:oyun|oyunlar|oyunlari)$|^(?:canim sikildi|cok sikildim|sikildim) (?:bir )?oyun (?:oynayalim|ac|oyna)$|^(?:hangi|ne) (?:oyunlar|oyunlarin|oyun) (?:var|oynayabiliriz|oynayalim)$|^oyun modu(?:nu ac)?$`);
export function coz(s, d) {
  const a = d.aktif === 'oyun' || d.acik('oyun');
  if (BALON.test(s)) return { is: 'oyna', oyun: 'balon' }; if (KULE.test(s)) return { is: 'oyna', oyun: 'kule' }; if (HAFIZA.test(s)) return { is: 'oyna', oyun: 'hafiza' };
  if (RITIM.test(s)) return { is: 'sec', ritim: true }; if (GENEL.test(s)) return { is: 'sec' };
  if (!a) return null;
  if (/^(?:balon|balonlar|baloncuk|balonu|birinci|birincisi|birinciyi|ilki|ilkini|ilk|bir)(?: oyun| oyunu)?(?: (?:ac|sec|olsun|oynayalim|oyna|basla|baslat))?$/.test(s)) return { is: 'oyna', oyun: 'balon' };
  if (/^(?:kule|blok|bloklar|kuleyi|ikinci|ikincisi|ikinciyi|ortadaki|ortadakini|iki)(?: oyun| oyunu)?(?: (?:ac|sec|olsun|oynayalim|oyna|basla|baslat))?$/.test(s)) return { is: 'oyna', oyun: 'kule' };
  if (/^(?:hafiza|hafizayi|ucuncu|ucuncusu|ucuncuyu|sonuncu|sondaki|uc)(?: oyun| oyunu)?(?: (?:ac|sec|olsun|oynayalim|oyna|basla|baslat))?$/.test(s)) return { is: 'oyna', oyun: 'hafiza' };
  if (/^(?:(?:puanim|puan|skorum|skor|rekorum|rekor)(?: (?:kac|ne|ne kadar|kac oldu|nedir|kacti))?|kac puan(?:im)?(?: (?:var|oldu|aldim|yaptim))?)$/.test(s)) return { is: 'puan' };
  if (/^(?:yeniden|tekrar|bir daha|(?:yeniden|tekrar|bir daha) (?:basla|baslat|oyna|oynayalim|dene|deneyelim)|bastan(?: basla| baslat| al)?|basla|baslat|hadi basla|oyunu (?:yeniden |tekrar )?baslat)$/.test(s)) return { is: 'yeniden' };
  if (/^(?:(?:baska|diger|farkli) (?:bir )?oyun(?:a|u|lar|lara|lari)?(?: (?:gec|gecelim|ac|oyna|oynayalim|sec|sececegim|goster))?|oyunu degistir|oyun degistir|geri don|geri|menu|menuye don|oyunlara don|oyun sec)$/.test(s)) return { is: 'sec' };
  return null;
}
