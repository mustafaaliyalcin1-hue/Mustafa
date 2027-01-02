// Avuç ışını ve hedef oyunu. Söz → iş. Saf.
export const bilgi = { ad: 'isin', baslik: 'Avuç ışını', sahne: true, simge: 'isin', aciklama: 'Sol tuşu basılı tut ya da avucunu kameraya aç; enerji dolunca ışın çıkar. 60 saniyelik hedef oyunu da var.', ornekler: ['Işını aç', 'Hedef koy', 'Hedef vurma oyunu'] };
const AC = '(?:ac|acsana|baslat|goster|ver|calistir|etkinlestir|hazirla|istiyorum|olsun|acilsin|gelsin|kullanmak istiyorum|ates|yap|acabilir misin|atalim|atayim|atmak istiyorum|atabilir miyim|atayim mi|at|aktif et|ciksin)';
// "ışını" yazıya bazen "işini" diye geçer; "işini aç" başka bir anlama gelmez
const ISIN = new RegExp(`^(?:(?:su|bir|benim|bana) )*(?:(?:avuc|avucumdan|avcumdan|avucumun|avuctan|el|elimden|elimdeki|ellerimden|enerji|lazer|isik|guc) )*(?:isin|isini|isinini|isinlari|isinlarini|isinlar|isinlarimi|isinimi|lazer|lazeri|lazerleri|enerjisi|enerjisini)(?: (?:modu|modunu|silahi|silahini|topu|topunu|oyunu))?(?: ${AC})?$`);
const YALIN = /^(?:isin|isini|isinlar|isinlari|lazer|lazeri|isik isini|guc isini|el isini|isin modu)$/; // fiilsiz tek sözcük belirsizdir
const ATES = /^(?:(?:avucumdan|elimden|ellerimden|avcumdan|avuclarimdan) )(?:(?:bir|enerji|isik) )*(?:isin|isik|enerji|lazer|ates) (?:ciksin|cikar|cikarayim|cikarmak istiyorum|atayim|atmak istiyorum|at|gonder|firlat)$/;
const HEDEF = /^(?:(?:bana|onume|odaya|karsiya|daha|cok|daha cok|bir|birkac|iki|uc|dort|bes|\d|tane|biraz|yeni) )*(?:hedef|hedefi|hedefler|hedefleri)(?: (?:karsiya|onume|odaya|tahtasi))*(?: (?:koy|ekle|getir|cikar|olustur|goster|gelsin|diz|ver|daha koy|daha|yerlestir|istiyorum|ac))$/;
const OYUN = /^(?:(?:hadi|haydi|bir|su|biraz|benimle) )*(?:(?:hedef|hedefi|hedefleri|nisan|atis|isin|lazer|avuc isini|hedef tahtasi) (?:vurma|vurmaca|atis|alma|avi|talimi|antrenmani|oyunu|patlatma|avlama|vuralim|vurayim|vurmak istiyorum)(?: (?:oyunu|oyununu|oyna|oynayalim|ac|baslat|talimi|yapalim|oyn|yap|istiyorum|acalim|getir|antrenmani))*|hedefleri vuralim|nisan alma|atis talimi)$/;
export function coz(s, d) {
  const a = d.aktif === 'isin' || d.acik('isin');
  if (a) {
    if (/^(?:yeniden|tekrar|bir daha|yeniden (?:basla|baslat|oyna|oynayalim)|tekrar (?:basla|baslat|oyna|oynayalim)|bastan(?: basla| baslat)?|bir daha (?:oyna|oynayalim)|basla|baslat|oyunu baslat|oyuna basla|hadi basla|sureyi baslat)$/.test(s)) return { is: 'oyun' };
    if (/^(?:oyunu (?:bitir|durdur|birak)|serbest (?:mod|atis|oyna)|sadece isin|oyunu kapat isin kalsin)$/.test(s)) return { is: 'ac' };
    if (/^(?:hedefleri|hedefi|hedefler) (?:kaldir|sil|kapat|gizle|gitsin|yok et)$/.test(s)) return { is: 'hedefYok' };
    if (/^(?:isin|isini|isinlari|lazer|lazeri|enerjiyi|avuc isinini|isin modunu) (?:kapat|kapa|bitir|kaldir|sondur|durdur|kapansin|sonsun|gitsin)$|^(?:kapat|bitir) (?:isini|isinlari|lazeri)$/.test(s)) return { is: 'kapat' };
    if (/^(?:(?:puanim|puan|skorum|skor|rekorum|rekor)(?: (?:kac|ne|ne kadar|kac oldu|nedir|kacti))?|kac puan(?:im)?(?: (?:var|oldu|aldim|yaptim))?)$/.test(s)) return { is: 'puan' };
    if (YALIN.test(s)) return { is: 'ac' };
  }
  if (OYUN.test(s)) return { is: 'oyun' }; if (HEDEF.test(s)) return { is: 'hedef' };
  if (ATES.test(s) || (ISIN.test(s) && !YALIN.test(s))) return { is: 'ac' };
  return null;
}
