// Havada çizim: sözler. Renk, kalınlık, "geri al", "sil" gibi genel sözler yalnız çizim açıkken buraya aittir.
export const bilgi = { ad: 'cizim', baslik: 'Havada çizim', sahne: true, simge: 'kalem', aciklama: 'Farenle ya da parmaklarını birleştirip ışıkla çizersin.',
  ornekler: ['Çizim modunu aç', 'Kırmızı yap', 'Geri al', 'Çizimi kaydet', 'Son çizimi getir'] };
const IST = '(?:mak istiyorum|mek istiyorum|mak istedim|mek istedim|sana|sene|alim|elim|ayim|eyim|acagim|ecegim|abilir miyim|ebilir miyim|ayim mi|eyim mi)';
const YER = '(?:(?:havaya|havada|odaya|odama|odamda|boslukta|bosluga|parmagimla|elimle|3 ?d|uc boyutlu|3 boyutlu|biraz|bir|burada|isikla|hadi|ben|gel) )*';
const AC = [
  new RegExp(`^${YER}(?:cizim|cizim modu|cizim modunu|cizim modun?a|cizim aracini|cizim ekranini|cizimi|cizime|cizmeye)(?: (?:ac|acil|acilsin|baslat|basla|baslasin|gec|gecelim|getir|yap|yapalim|yapayim|yapmak istiyorum|yapmak istedim|yapabilir miyim|yapacagim|devam|devam et|devam edelim|devam edeyim|istiyorum|baslayalim|baslayayim))$`),
  new RegExp(`^${YER}(?:bir ?(?:sey|seyler) |sekil |sekiller |resim )?(?:ciz${IST})$`),
  new RegExp(`^(?:(?:3 ?d|uc boyutlu|hava) )?(?:cizim|cizim modu|hava kalemi|isik kalemi)$`),
  /^(?:hava |isik |boya )?(?:kalemi|kalemini|kalem|fircayi|firca|boya kalemini) (?:ac|ver|getir|al|cikar|istiyorum|alayim)$/,
  /^(?:havaya|havada|odaya|boslukta) (?:resim|yazi|bir ?sey|bir ?seyler)(?: (?:ciz|yaz|yap)(?:mak istiyorum|mek istiyorum|ayim|alim|sana|acagim)?)$/, /^resim (?:yapmak istiyorum|yapalim|yapayim|yapacagim|yapabilir miyim)$/, /^(?:havaya|havada) yaz(?:mak istiyorum|ayim|alim|i yazmak istiyorum|i yazalim)$/,
];
const RENK = { buz: 'buz|buz mavisi|buz rengi|mavi|acik mavi|turkuaz|camgobegi', amber: 'amber|sari|turuncu|altin|altin rengi|kehribar', kirmizi: 'kirmizi|al', yesil: 'yesil', mor: 'mor|menekse|eflatun', beyaz: 'beyaz|ak' };
const RENKLER = Object.entries(RENK).flatMap(([ad, k]) => k.split('|').map(s => [s, ad])).sort((a, b) => b[0].length - a[0].length);
const YOK = 'pembe|siyah|kahverengi|gri|lacivert|bordo|gumus|krem';
const R1 = new RegExp(`^(?:(?:rengi|rengini|renk|cizgiyi|cizgiler|kalemi|kalemin rengini|cizimin rengini|biraz da|simdi de|bir de) )?(${RENKLER.map(r => r[0]).join('|')}|${YOK})(?:yi|ya|ye|ye|i|u|a|e|si|sini|dan|den)?(?: (?:renk|renge|rengi|rengini|kalem|kalemi))?(?: (?:yap|yapalim|olsun|sec|gec|gecelim|ver|cevir|kullan|istiyorum|ile ciz|ile cizeyim|cizeyim|cizelim|ciz|al|getir))?$`);
const KALIN = [
  [/^(?:(?:cizgiyi|cizgi|kalemi|kalem|ucu) )?(?:en |cok |iyice )(?:kalin)(?: (?:yap|olsun|ciz|cizeyim))?$/, 2], [/^(?:(?:cizgiyi|cizgi|kalemi|kalem|ucu) )?(?:en |cok |iyice )?(?:ince)(?: (?:yap|olsun|ciz|cizeyim|uc|uca gec))?$/, 0],
  [/^(?:(?:cizgiyi|cizgi|kalemi|kalem|ucu) )?(?:orta|normal)(?: (?:kalinlik|kalinlikta|boy))?(?: (?:yap|olsun))?$/, 1], [/^(?:(?:cizgiyi|cizgi|kalemi|kalem|ucu) )?(?:kalin)(?: (?:yap|olsun|ciz|cizeyim|uc|uca gec))?$/, 2],
  [/^(?:(?:cizgiyi|cizgileri|kalemi|ucu|biraz) )*(?:daha kalin(?: yap| olsun)?|kalinlastir|kalinlassin|kalinligi (?:artir|arttir))$/, '+'], [/^(?:(?:cizgiyi|cizgileri|kalemi|ucu|biraz) )*(?:daha ince(?: yap| olsun)?|incelt|incelsin|kalinligi azalt)$/, '-'],
];
const CIZ = '(?:cizimi|cizimimi|cizimini|cizimleri|cizimlerimi|cizdigimi|cizdiklerimi|cizgileri|cizilenleri)';
const ONCE = '(?:son |en son |onceki |bir onceki |dunku |eski |kayitli |kaydettigim |kaydedilen )';

export function coz(s, d) {
  const ak = d.aktif === 'cizim';
  if (AC.some(r => r.test(s))) return { is: 'ac' };
  if (new RegExp(`^(?:${ONCE})+${CIZ}(?: (?:geri|tekrar|bana|onume|ekrana))*(?: (?:getir|ac|goster|yukle|cagir|cikar|gorelim|goreyim))$`).test(s) || (ak && /^(?:bir )?(?:oncekini|sondakini|eskisini|kayitliyi) (?:getir|ac|goster|yukle)$/.test(s))) return { is: 'getir', onceki: /onceki|eski/.test(s) };
  if (new RegExp(`^${CIZ} (?:kaydet|sakla|kayda al|kaydedelim|hafizaya al)$`).test(s) || (ak && /^(?:bunu |sunu )?(?:kaydet|sakla|kaydedelim)$/.test(s))) return ak ? { is: 'kaydet' } : { is: 'kapat', alt: 'kaydet' };
  if (new RegExp(`^(?:${CIZ}|cizim|cizmeyi|cizim modunu|cizim modundan|cizimden|kalemi|fircayi) (?:bitir|bitti|birak|birakiyorum|bitirdim|tamamla|durdur|sonlandir|cik|bitirelim)$|^cizim modunu kapat$`).test(s)) return { is: 'bitir' };
  if (new RegExp(`^(?:(?:odadaki|havadaki|butun|tum) )*${CIZ} (?:kaldir|kapat|sil|temizle|yok et|gizle|gitsin|silelim)$`).test(s)) return ak && /(?:sil|temizle|silelim)$/.test(s) ? { is: 'temizle' } : { is: 'kapat', alt: 'kaldir' };
  if (!ak) return null;
  if (/^(?:bitir|bitti|bitirdim|tamam bitti|cik|yeter|bu kadar|tamamdir|oldu bu|sonlandir|durdur|birak)$/.test(s)) return { is: 'bitir' };
  if (/^(?:kapat|kaldir|kapansin|gitsin|yok et|hepsini kaldir|hepsini kapat|her seyi kaldir)$/.test(s)) return { is: 'kapat', alt: 'kaldir' };
  if (/^(?:(?:son|sonuncu|en son) (?:cizgiyi|cizdigimi|seridi|hareketi|yaptigimi) )(?:sil|geri al|kaldir)$|^(?:(?:bir|bunu|onu|sunu|son|bir tane|bir adim|biraz) )?geri (?:al|alsana|git|don|alalim)$|^(?:son|sonuncuyu|sonuncusunu) (?:sil|geri al)$|^geri$/.test(s)) return { is: 'geri' };
  if (/^(?:hepsini|hepsi|her seyi|tumunu|butun cizgileri|ekrani|odayi|sayfayi|tahtayi) (?:sil|temizle|silinsin|silelim)$|^(?:sil|temizle|sifirla|bastan basla|bastan basliyorum|bastan|yeni cizim|yeni sayfa|yeni cizime basla)$/.test(s)) return { is: 'temizle' };
  if (/^silgi(?:yi|ye|si)?(?: (?:ac|ver|al|getir|gec|modu|modunu ac|istiyorum|yap|sec|olsun))?$|^silgi modun?a? ?(?:ac|gec)?$|^silmek istiyorum$/.test(s)) return { is: 'silgi' };
  if (/^(?:kalem|kaleme|kalemi|fircaya|cizmeye|cizime)(?: (?:don|gec|ac|al|ver|sec|devam|devam et))?$|^silgiyi (?:kapat|birak|kaldir)$|^cizmeye devam(?: edeyim| et)?$/.test(s)) return { is: 'kalem' };
  const r = R1.exec(s); if (r) return { is: 'renk', renk: RENKLER.find(x => x[0] === r[1])?.[1] || null };
  for (const [k, v] of KALIN) if (k.test(s)) return { is: 'kalin', k: v };
  if (/^(?:(?:rengi|rengini|kalemin rengini|renkleri) degistir|baska renk|renk degistir|renk sec|paleti?|renkler|renkleri|renk paletini|boyalari|menuyu)(?: (?:getir|goster|ac|nerede|gelsin|onume getir|yaklastir|buraya getir))?$/.test(s)) return { is: 'palet', ac: true };
  if (/^(?:paleti|renkleri|menuyu) (?:gizle|kapat|kaldir|gitsin)$/.test(s)) return { is: 'palet', ac: false };
  return null;
}
