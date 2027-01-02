// Zırh güçleri: kalkan, çekim, bilek bıçağı, omuz füzeleri, yer şok dalgası. Söz → iş. Saf.
export const bilgi = { ad: 'guc', baslik: 'Zırh güçleri', sahne: true, simge: 'guc', aciklama: 'Eldiveninden çıkan beş güç; ister tek tek, ister hepsi birden.', ornekler: ['Bütün güçleri aç'],
  alt: [
    { ad: 'kalkan', baslik: 'Enerji kalkanı', grup: 'Zırh', aciklama: 'Yumruğunu önünde tutunca bileğinden açılır; gelen atışları onunla sektirirsin.', ornekler: ['Kalkanı aç', 'Kalkan antrenmanı yapalım'] },
    { ad: 'cekim', baslik: 'Çekim gücü', grup: 'Zırh', aciklama: 'Avucunu uzaktaki modele, panele ya da küpe uzat: yumruğunu sık gelsin, avucunla it gitsin.', ornekler: ['Çekim gücünü aç', 'Uzaktaki şeyleri elimle çekeyim'] },
    { ad: 'bicak', baslik: 'Bilek bıçağı', grup: 'Zırh', aciklama: 'Yumruğunu sıkınca kolluğundan çıkar, küpleri ortadan ikiye böler; 45 saniyelik oyunu da var.', ornekler: ['Bilek bıçağını çıkar', 'Küp kesme oyunu'] },
    { ad: 'fuze', baslik: 'Omuz füzeleri', grup: 'Zırh', aciklama: 'Hedefleri işaret parmağınla kilitle, yumruğunu sık; füzeler hedeflerini izler.', ornekler: ['Omuz füzelerini hazırla', 'Füze fırlatalım'] },
    { ad: 'sok', baslik: 'Yer şok dalgası', grup: 'Zırh', aciklama: 'Yumruğunu hızla aşağı indir, yere ışıklı bir dalga yayılsın.', ornekler: ['Şok dalgası yapalım', 'Yere yumruk atmak istiyorum'] },
  ] };
const ON = '(?:(?:hadi|haydi|bir|su|o|benim|biraz|simdi|gel|bir de|zirhin|zirhimin|eldivenin|jarvis|hemen|artik) )*';
const AC = '(?:ac|acin|acil|acilsin|acalim|acayim|acar|acarsin|acsana|acabilir misin|baslat|baslatalim|goster|ver|versene|calistir|etkinlestir|hazirla|hazir olsun|hazirlayalim|istiyorum|isterim|gelsin|getir|cikar|cikart|ciksin|cikaralim|cikarayim|kullan|kullanalim|kullanayim|kullanmak istiyorum|aktif et|aktiflestir|devreye al|devreye girsin|dene|deneyelim|deneyeyim|denemek istiyorum|yap|yapalim|yapayim|yapmak istiyorum|olsun|kusan|kusanayim|tak|modu|modunu ac|modu ac|moduna gec|modunu baslat|e gec|a gec|ye gec|lazim)';
const KP = '(?:kapat|kapa|kapatalim|kapansin|kaldir|bitir|birak|sok|iceri al|iceri girsin|gizle|sondur|gitsin|durdur|kapali olsun|devreden cikar|topla)';
const MODU = '(?: (?:modu|modunu|gucu|gucunu|ozelligi|ozelligini))?';
// ad: belirsizlik taşımayan adlar (fiilsiz de geçer); kisa: fiil ister
const AD = {
  kalkan: { tam: '(?:(?:enerji|guc|isik|kuvvet|hologram|bilek|kol|koruma|savunma|zirh|plazma) )+(?:kalkan|kalkani|kalkanini|kalkanimi|kalkanim|kalkana)', kisa: '(?:kalkan|kalkani|kalkanini|kalkanimi|kalkanlari|kalkanlarimi|kalkana|koruma alani|koruma alanini|guc alani|guc alanini)' },
  cekim: { tam: '(?:(?:cekim|cekme|itme|cekip itme|cekme itme|itme cekme|cekim itme|telekinezi|miknatis|manyetik|kuvvet) (?:gucu|gucunu|gucum|gucumu|gucune|kuvveti|kuvvetini|modu|modunu|eldiveni|eldivenini|ozelligi|ozelligini)|telekinezi|telekineziyi)', kisa: '(?:cekimi|cekim|miknatisi|miknatis)' },
  bicak: { tam: '(?:(?:bilek|kol|zirh|enerji|isin|gizli|lazer|plazma|isik|elimdeki|bilegimdeki) )+(?:bicak|bicagi|bicagini|bicagim|bicagimi|bicaklari|bicaklarini|bicaklarimi|kilic|kilici|kilicini|kilicim|kilicimi|kiliclari|kiliclarini)', kisa: '(?:bicak|bicagi|bicagini|bicagimi|bicaklari|bicaklarimi|kilic|kilici|kilicini|kilicimi|kiliclari|kiliclarimi)' },
  fuze: { tam: '(?:(?:omuz|omzumdaki|omuzumdaki|omuzlarimdaki|mini|zirh|takip|gudumlu) )+(?:fuze|fuzesi|fuzesini|fuzeler|fuzeleri|fuzelerini|fuzelerimi|roket|roketi|roketler|roketleri|roketlerini|roketlerimi)', kisa: '(?:fuze|fuzeyi|fuzeler|fuzeleri|fuzelerini|fuzelerimi|roketleri|roketlerimi)' },
  sok: { tam: '(?:(?:yer|yere|zemin|guclu|buyuk) )*(?:sok|sarsinti) (?:dalgasi|dalgasini|dalgam|dalgami|dalgalari|dalgasina)', kisa: '(?:yer sokunu|yer soku|dalgayi)' },
};
const OZ = Object.keys(AD), R = {}; for (const a of OZ) { const t = AD[a].tam, k = AD[a].kisa, da = '(?: (da|de))?'; R[a] = { tam: new RegExp(`^${ON}${t}${MODU}${da}(?: ${ON}${AC})?$`), kisa: new RegExp(`^${ON}${k}${da} ${ON}${AC}$`), devrik: new RegExp(`^${AC} ${ON}(?:${t}|${k})$`), kapat: new RegExp(`^${ON}(?:${t}|${k})${MODU} ${KP}$|^(?:kapat|kapa|kaldir|bitir) (?:${t}|${k})$`) }; }
const CUMLE = {
  cekim: /^(?:(?:uzaktaki|karsidaki|odadaki|su) )*(?:seyleri|nesneleri|esyalari|modelleri|panelleri|her seyi|kupleri|cisimleri) (?:(?:elimle|avucumla|uzaktan|elime|kendime|dusunerek|gucumle) )+(?:cek|cekeyim|cekelim|cekmek istiyorum|itmek istiyorum|iteyim|cekebilir miyim|cekip iteyim|hareket ettireyim|hareket ettirmek istiyorum)$|^(?:(?:elimle|avucumla|uzaktan) )+(?:bir sey|bir seyler|esya|nesne|nesneleri|esyalari|seyleri) (?:cekeyim|cekmek istiyorum|cekelim|hareket ettireyim|hareket ettirmek istiyorum)$/,
  bicak: /^(?:(?:bilegimden|kolumdan|elimden|eldivenimden|bileklerimden) )(?:(?:bir|uzun) )*(?:bicak|kilic|bicaklar|kiliclar) (?:ciksin|cikar|cikarayim|cikarmak istiyorum|cikart)$/,
  fuze: /^(?:(?:omzumdan|omuzumdan|omuzlarimdan|sirtimdan) )(?:(?:bir|mini) )*(?:fuze|roket|fuzeler|roketler) (?:at|atayim|atalim|ciksin|cikar|firlat|firlatayim|atmak istiyorum|firlatmak istiyorum)$|^(?:(?:bir|birkac|hadi) )*(?:fuze|fuzeleri|fuzeler|fuzeyi|roketleri) (?:at|atalim|atayim|atmak istiyorum|firlat|firlatalim|firlatayim|firlatmak istiyorum|atesle|atesleyelim|gonder|yolla)$/,
  sok: /^(?:(?:yumrugumla|yumrukla|guclu bir sekilde|hizla) )?yere (?:(?:bir|sert bir|guclu bir) )?(?:vur|vuralim|vurayim|vurmak istiyorum|yumruk at|yumruk atayim|yumruk atalim|yumruk atmak istiyorum|yumruk vurayim|yumruk indireyim)$|^(?:yeri|zemini|odayi|ortaligi) (?:sars|sarsalim|sarsayim|sarsmak istiyorum|salla|sallayalim|sallayayim|titret|titretelim|titreteyim|titretmek istiyorum|inlet|inletelim)$/,
};
const GUC = '(?:gucler|gucleri|guclerimi|guclerini|guclerim|guc|silahlar|silahlari|silahlarimi|silahlarini|silahlarim)';
const HEPSI = new RegExp(`^${ON}(?:(?:butun|tum) (?:zirh )?${GUC}(?: (?:${AC}|birden ac|ayni anda ac|neler))?|(?:zirh|zirhimin|zirhin|super|eldiven) ${GUC}(?: (?:${AC}|neler|nelerdi))?|(?:gucleri|guclerimi|silahlari|silahlarimi) (?:birden )?${AC}|savas (?:modu|moduna gec|modunu ac|modu ac|moduna gir|modunu baslat)|(?:super kahraman|kahraman) (?:gucleri|guclerimi|guclerini|modu|modunu) ?(?:${AC})?)$`);
const KALKAN_OYUN = new RegExp(`^${ON}(?:kalkan|kalkani|kalkanla|enerji kalkani) (?:antrenmani|oyunu|talimi|egitimi|savunmasi|testi)(?: (?:${AC}|oynayalim|oyna|acalim))?$|^(?:ustume|uzerime) (?:ates et|ates edin|atis yap|ates ac|fuze at|bir sey at)$`);
const KUP_OYUN = new RegExp(`^${ON}(?:(?:kup|kupleri|blok|bloklari|kutu) (?:kesme|kesmece|dilimleme|dograma|bolme|parcalama)(?: (?:oyunu|oyununu|oyna|oynayalim|antrenmani|${AC}))*|(?:kupleri|bloklari) (?:keselim|dograyalim|dilimleyelim|kesmek istiyorum|keseyim)|(?:bicak|kilic|bicakla kesme) (?:oyunu|oyununu|antrenmani|talimi)(?: (?:${AC}|oynayalim|oyna))?)$`);
const PUAN = /^(?:(?:puanim|puan|skorum|skor|rekorum|rekor)(?: (?:kac|ne|ne kadar|kac oldu|nedir|kacti))?|kac puan(?:im)?(?: (?:var|oldu|aldim|yaptim))?|kac (?:tane )?(?:vurdum|kestim|durdurdum|blokladim))$/;
const SUS = /\b(?:nedir|ne demek|nasil calisir|nasil yapilir|kim|kac|neden|niye|fiyati|nerede|nereden|film|filmi|dizi|oyunu indir|muzik|muzigi|sarki|sarkisi|haber|haberleri|balik|baligi|video|videosu|youtube|resmi|resmini|ciz|plaj|plaji|tatil|otel)\b/;

export function coz(s, d) {
  const a = d.aktif === 'guc' || d.acik('guc');
  if (a && PUAN.test(s)) return { is: 'puan' }; if (SUS.test(s)) return null;
  if (a) {
    for (const oz of OZ) if (R[oz].kapat.test(s)) return { is: 'kapat', oz };
    if (/^(?:guclerimi|gucleri|butun gucleri|tum gucleri|silahlari|zirh guclerini|savas modunu) (?:kapat|kapa|bitir|kaldir|kapansin)$|^savas modundan cik$/.test(s)) return { is: 'kapat' };
    if (/^(?:ates et|ates|ates ac|atis yap|saldir|bir daha|tekrar|yeniden|basla|baslat|bir daha (?:oyna|oynayalim|ates et|dene)|tekrar (?:basla|oyna|oynayalim|ates et)|yeniden (?:basla|oyna|oynayalim)|hadi basla|ates etmeye basla|kalkani (?:dene|deneyelim|test et))$/.test(s)) return { is: 'ates', oz: 'kalkan' };
    if (/^(?:atesi kes|ates etme|atesi durdur|atma|artik atma|dur|tamam dur|atis yapma|saldirma|oyunu (?:bitir|durdur|birak|kapat))$/.test(s)) return { is: 'ateskes', oz: 'kalkan' };
    if (/^(?:(?:bunu|sunu|onu|modeli|paneli|arabayi|kupu) )?(?:(?:bana|yanima|buraya|onume|kendine|elime|bu tarafa) )?(?:cek|cekiver)$|^(?:yanima|buraya|bana) gel(?:sin)?$|^(?:bunu|sunu|onu) (?:getir|yaklastir)$/.test(s)) return { is: 'cek', oz: 'cekim' };
    if (/^(?:(?:bunu|sunu|onu|modeli|paneli|arabayi|kupu) )?(?:(?:geri|ileri|uzaga|oteye) )?(?:it|ittir|itele|uzaklastir)$/.test(s)) return { is: 'it', oz: 'cekim' };
    if (/^(?:hepsini|hepsine|hedefleri|butun hedefleri|tum hedefleri) (?:vur|patlat|atesle|yok et|ates et|kilitle|fuze at|fuze gonder|indir)$|^(?:atesle|firlat|fuzeleri gonder|hepsini vuralim|toplu atis|salvo)$|^(?:fuzeleri|fuzeyi|roketleri) (?:atesle|firlat|gonder|at|yolla|birak)$/.test(s)) return { is: 'salvo', oz: 'fuze' };
    if (/^(?:(?:daha|biraz daha|daha cok|daha fazla|bir|birkac|yeni|yeniden|iki|uc|bes|tane) )*(?:kup|kupler|kupleri|hedef|hedefler|hedefleri|blok|bloklari)(?: (?:koy|ekle|getir|gelsin|olustur|ver|diz|cikar|goster|daha|istiyorum))*$/.test(s)) return { is: 'ekle' };
    if (/^(?:kupleri|hedefleri|kupler|hedefler|bloklari) (?:kaldir|sil|temizle|yok et|gitsin|gizle|topla)$/.test(s)) return { is: 'temizle' };
    if (/^(?:(?:bunu|bunlari|gucleri|kalkani|fuzeleri|bicagi) )?nasil (?:kullanacagim|kullanirim|kullanacam|kullaniliyor|kullanilir|yapacagim|yapiyorum|acacagim|aciyorum|atacagim)$|^(?:gucleri|hareketleri|el hareketlerini) (?:goster|hatirlat|anlat)$|^(?:ne yapacagim|ne yapiyorum|hangi gucler var|gucler neler)$/.test(s)) return { is: 'ipucu' };
  }
  if (/^ates et$/.test(s) && /\bbana\b/i.test(d.ham || '')) return { is: 'ates', oz: 'kalkan' };
  if (KALKAN_OYUN.test(s)) return { is: 'ates', oz: 'kalkan' }; if (KUP_OYUN.test(s)) return { is: 'oyun', oz: 'bicak' }; if (HEPSI.test(s)) return { is: 'ac', oz: 'hepsi' };
  for (const oz of OZ) { const r = R[oz], m = s.match(r.tam) || s.match(r.kisa); if (m) return { is: 'ac', oz, ...(m[1] || (a && /\bbir de\b/.test(s)) ? { ekle: true } : {}) }; if (r.devrik.test(s) || CUMLE[oz]?.test(s)) return { is: 'ac', oz }; if (a && new RegExp(`^${AD[oz].kisa}$`).test(s)) return { is: 'ac', oz }; }
  return null;
}
