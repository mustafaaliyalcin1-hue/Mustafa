// Top: fiziği olan, tutulup fırlatılan toplar. Söz → iş. Saf; yalnız metin.js.
import { sayi } from '../metin.js';
export const bilgi = { ad: 'top', baslik: 'Top', sahne: true, simge: 'top', aciklama: 'Farenle ya da elinle tutup fırlattığın, yerden ve duvardan seken toplar; potası da var.', ornekler: ['Bir top ver', 'Pota koy', 'İki top daha', 'Ay yerçekimi', 'Topları topla'] };
const SAYI = '(?:bir|iki|uc|dort|bes|alti|[1-9]|birkac)', VER = '(?:ver|at|getir|cikar|olustur|yap|koy|gelsin|atsana|versene|firlat|yolla|uzat|ac|goster|istiyorum|lazim|alayim|alabilir miyim|verebilir misin|atabilir misin|getirebilir misin)';
const SIFAT = '(?:basket|basketbol|lastik|ziplayan|seken|hologram|mavi|turuncu|oyun|kucuk|plastik|yeni|sanal)';
const TOP = '(?:top|topu|topunu|toplar|toplari|topla|topumu|topcuk|topa)', YER = '(?:(?:elime|onume|buraya|odaya|bana|hadi|haydi|simdi) )*';
const ISTE = new RegExp(`^${YER}(?:(?:bir tane|tane) )?${YER}(?:(${SAYI}) (?:tane |adet )?)?${YER}((?:${SIFAT} )*)(?:top|topu|topunu|toplar)(?: daha)?(?: (?:elime|onume|buraya|odaya|bana))?(?: ${VER})$`);
const DAHA = new RegExp(`^(?:bana )?(?:(${SAYI}) (?:tane |adet )?)?(?:${SIFAT} )*(?:top )?daha(?: top)?(?: ${VER})?$`);
const OYNA = /^(?:(?:hadi|biraz|benimle|seninle|topla|bir|gel) )*(?:top|topla|basket|basketbol|potayla) (?:oyna|oynayalim|oynayabilir miyiz|oynamak istiyorum|oynayacagim|atalim|oyn|oynuyoruz|oyunu(?: (?:ac|baslat|oyna|oynayalim))?|oynasak)$/;
const POTA = /^(?:(?:karsiya|onume|buraya|odaya|duvara|bana|bir|basket|basketbol|tane) )*(?:pota|potayi|potasi|potasini|basket potasi)(?: (?:karsiya|onume|buraya|odaya|duvara))?(?: (?:koy|ac|getir|kur|as|ekle|goster|olsun|istiyorum|yerlestir|cikar|ver|yap)(?: (?:karsiya|karsima|onume|buraya|odaya|duvara))?)?$/;
const POTA_YOK = /^(?:basket )?(?:pota|potayi|potasini) (?:kaldir|kapat|sil|gizle|gitsin|al|gotur|yok et)$/;
const YERC = '(?:yer ?cekimi|yer ?cekimini|yer ?cekimine|yer ?cekimsiz|cekimi|gravite|graviteyi)';
const SIFIR = new RegExp(`^(?:(?:toplarin|topun) )?(?:${YERC} (?:kapat|kaldir|yok et|sifirla|sifir|sifir olsun|kapansin|olmasin|kapali)|(?:sifir|uzay) ${YERC}(?: (?:yap|olsun|ac|gec))?|yer ?cekimsiz(?: (?:ortam|yap|olsun|mod))*|(?:uzaydaymis|uzayda) gibi(?: (?:yap|olsun))?|toplar(?:i)? (?:havada (?:dursun|kalsin|sussun|suzulsun)|ucsun|ucur))$`);
const AY = new RegExp(`^(?:(?:ay|ayin|aydaki) ${YERC}(?: (?:yap|olsun|ac|gec|ayarla))?|${YERC} (?:aydaki gibi|ay gibi|az|azalt|azaltsana|dusuk)(?: (?:yap|olsun))?|(?:dusuk|az) ${YERC}(?: (?:yap|olsun))?|ayda(?:ymis|ki)? gibi(?: (?:yap|olsun))?)$`);
const NORMAL = new RegExp(`^(?:(?:normal|dunya|eski|gercek) ${YERC}(?: (?:yap|olsun|ac|don|gec|ayarla))?|${YERC} (?:ac|geri ac|geri getir|normale (?:don|dondur|al|getir)|normal (?:yap|olsun)|normal|acilsin|gelsin|eski haline getir))$`);
const TOPLA = /^(?:(?:butun|tum|su|yerdeki|bu) )*(?:toplari|topu|toplar) (?:topla|topl|toparla|getir|geri getir|onume getir|onume topla|bana getir|buraya getir|yanima getir|onume|geri ver|toplansin|geri cagir|cagir)$/;
const SIL = /^(?:(?:butun|tum|su) )*(?:toplari|topu|toplar) (?:kaldir|sil|kapat|yok et|gizle|gitsin|gotur|at cope|temizle|bitir)$/;
const ODA_AC = /^(?:(?:odami|odayi|duvarlarimi|duvarlari|duvarimi|masami|masayi|esyalarimi|esyalari|odamin duvarlarini|evimi|mobilyalari|odami ve duvarlarimi|odadaki esyalari) (?:tani|tan|tara|ogren|algila|gor|tanit|haritala|tanisin|taniyabilir misin|tanir misin)|oda (?:tanimayi|taramayi|algilamayi|tanimasini|taramasini) (?:ac|baslat|etkinlestir|calistir)|(?:toplar|top|toplari?) (?:duvarlardan|duvardan|duvarlarimdan|masadan|esyalardan) (?:da )?(?:seksin|ziplasin|sektir|geri gelsin))$/;
const ODA_KAPA = /^(?:oda|duvar|duvarlari|odami|odayi) (?:tanimayi|taramayi|algilamayi|tanimasini|taramasini|tanima) (?:kapat|durdur|birak|iptal et|kaldir)$|^(?:odami|odayi|duvarlarimi|duvarlari) (?:tanima|tarama|algilama)$/;
const kac = (s, y = 1) => s === 'birkac' ? 3 : s ? Math.min(6, sayi(s) || y) : y;

export function coz(s, d) {
  const a = d.aktif === 'top' || d.acik('top'); let m;
  // ayar: sahneyi açmaz, açık olan başka özelliği kapatmaz ('kapat' işi çekirdekte sahne açmaz)
  if (ODA_KAPA.test(s)) return { is: 'kapat', oda: false, sahnesiz: true }; if (ODA_AC.test(s)) return { is: 'kapat', oda: true, sahnesiz: true };
  if (SIFIR.test(s)) return { is: 'yer', g: 0 }; if (AY.test(s)) return { is: 'yer', g: 1.62 }; if (NORMAL.test(s)) return { is: 'yer', g: 9.81 };
  if (a && TOPLA.test(s)) return { is: 'topla' }; if (a && SIL.test(s)) return { is: 'sil' }; if (a && POTA_YOK.test(s)) return { is: 'potaYok' };
  if (POTA.test(s)) return { is: 'pota' }; if (/^basket/.test(s) && OYNA.test(s)) return { is: 'pota' }; if (OYNA.test(s)) return { is: 'ver', say: 1, tur: /basket/.test(s) ? 'basket' : 'top' };
  if ((m = ISTE.exec(s))) return { is: 'ver', say: kac(m[1], / toplar /.test(` ${s} `) ? 3 : 1), tur: /basket/.test(s) ? 'basket' : 'top', ...(/ (?:at|atsana|firlat|yolla|atabilir misin)$/.test(s) ? { at: true } : {}) };
  if (!a) return null;
  if ((m = DAHA.exec(s))) return { is: 'ver', say: kac(m[1]), tur: /basket/.test(s) ? 'basket' : 'top' };
  if (/^(?:top|topum|toplar) (?:dustu|kacti|gitti|nerede|nereye gitti|yuvarlandi)(?: (?:getir|geri getir|geri ver|topla))?$/.test(s)) return { is: 'topla' };
  if (/^(?:topla|toparla|geri getir|onume getir|toplari)$/.test(s)) return { is: 'topla' };
  if (/^(?:(?:sayiyi|skoru|puani|basketleri) (?:sifirla|sil)|sifirla|bastan(?: basla)?|yeniden basla)$/.test(s)) return { is: 'sifirla' };
  return null;
}
