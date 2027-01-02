// Mutfak: tarif adım adım, seninle gelen panelde. Açık panel yokken yalnız başlatma sözleri; hazır listede olmayan yemek Claude'a gider.
import { sayi } from '../metin.js'; import { TARIF } from './tarifler.js';
export const bilgi = { ad: 'mutfak', baslik: 'Mutfak', sahne: false, simge: 'liste', aciklama: 'Tarif adım adım, seninle gelen ekranda.', ornekler: [],
  alt: [{ ad: 'tarif', baslik: 'Mutfakta tarif', aciklama: 'Ekran seninle mutfağa gelir, yanda durur. Adımları sesle ya da elinle geçersin. “Buraya sabitle” dersen yerinde kalır.', ornekler: ['Menemen yapalım', 'Tarifleri göster', 'Pişirmeye başla', 'Sonraki adım'], grup: 'Günlük' }] };
const YAP = '(?:yapalim|yapmak istiyorum|yapacagim|yapicam|yapacam|yapayim|yapcam|pisirelim|pisirecegim|pisirmek istiyorum|pisireyim|hazirlayalim|nasil yapilir|nasil yapiliyor|nasil pisirilir)';
const AD = TARIF.flatMap((t, i) => t.es.split('|').map(e => [e, i])).sort((a, b) => b[0].length - a[0].length);
function yerel(s) { s = s.replace(/^(?:bir |biraz |bugun |simdi |aksama |kahvaltiya )+/, ''); for (const [e, i] of AD) if (new RegExp(`^${e}(?:nin|in|i)? (?:tarifi|tarifini)(?: (?:ver|goster|ac|getir|lazim|istiyorum|soyle))?$|^${e}(?:yi|u|i|ni)? ${YAP}$`).test(s)) return i; return -1; }
const AC = /^(?:(?:hazir |yemek )?tarif(?:ler|leri|lerini|lerin)(?: (?:goster|ac|neler|listele|getir))?|(?:mutfak|yemek|pisirme|asci)(?: modu(?:nu)?| modunu?)(?: ac)?|yemek (?:yapalim|yapacagim|yapmak istiyorum|pisirelim|yapicam|pisirecegim)|ne pisirsem|ne pisirelim|hangi (?:tarifler|yemekler) var)$/;
const BASLA = /^(?:(?:bu |su |bunu |ekrandaki )?(?:tarif(?:i|e|le)? ?)?(?:pisirmeye (?:basla|baslayalim|basliyorum)|pisirelim|adim adim (?:goster|anlat|yapalim))|(?:bu|su|ekrandaki) tarifi (?:yapalim|yapacagim|pisirelim|adim adim goster|mutfaga gotur|yanima al)|tarifi? (?:mutfaga gotur|yanima al|yanimda getir|adim adim goster|adim adim anlat|baslat)|mutfaga (?:gidiyorum|gidelim|geciyorum|gecelim))$/;
const DEVAM = /^(?:(?:tarife|yemege|pisirmeye) devam(?: et| edelim)?|(?:son|yarim kalan) tarif(?:i|e)?(?: (?:ac|goster|devam|devam et))?)$/;
export function coz(s, d = {}) {
  const i = yerel(s); if (i >= 0) return { is: 'ac', no: i }; if (DEVAM.test(s)) return { is: 'devam' }; if (BASLA.test(s)) return { is: 'basla' }; if (AC.test(s)) return { is: 'liste' };
  if (!d.acik?.('mutfak')) return null; let m;
  if (/^(?:(?:bir )?(?:sonraki|siradaki|oteki|diger) (?:adim|adima|adimi|asama)(?: (?:gec|goster|ne|nedir|gecelim))?|sonraki|siradaki|ileri|adimi gec|bu adim (?:tamam|bitti)|bu tamam|(?:bunu )?yaptim|(?:bu )?adim bitti|sonra ne (?:yapacagim|yapicam|yapayim)|(?:simdi )?ne (?:yapacagim|yapicam|yapayim)|bundan sonra)$/.test(s)) return { is: 'ileri' };
  if (/^(?:(?:bir )?onceki (?:adim|adima|adimi)(?: (?:don|gec|goster))?|onceki|bir onceki|geri(?: don| git)?|bir geri|bir adim geri(?: don)?)$/.test(s)) return { is: 'geri' };
  if (/^(?:(?:adimi |bunu |bu adimi )?(?:tekrar|bir daha|yeniden) (?:oku|soyle|et|okusana)|tekrarla|(?:bu )?adimi (?:oku|soyle|tekrarla)|ne dedin|ne yapiyordum|nerede kalmistik|kacinci adim(?:dayim|dayiz)?)$/.test(s)) return { is: 'oku' };
  if (/^(?:(?:tarifin )?malzeme(?:ler|leri|lere|lerini)(?: (?:goster|ac|neler|ne|oku|don|nelerdi))?|ne lazim|neler lazim|neler gerekiyor)$/.test(s)) return { is: 'malzeme' };
  if (/^(?:adim(?:lar|lara|lari)(?: (?:goster|don|ac))?|tarife don)$/.test(s)) return { is: 'adimlar' };
  if ((m = /^(?:(.+?)(?:inci|nci|uncu|ncu|ucuncu)? adim(?:a|i)?|adim (\S+))(?: (?:gec|goster|git|don|oku))?$/.exec(s))) { const t = m[1] || m[2], n = { birinci: 1, ilk: 1, ikinci: 2, ucuncu: 3, dorduncu: 4, besinci: 5, altinci: 6, yedinci: 7, sekizinci: 8, son: -1 }[t] ?? sayi(t); if (n) return { is: 'git', n }; }
  if (/^(?:(?:bu adimin |adimin )?(?:sure|suresi|suresini|sureyi|sayaci?|sayac|zamanlayici|zamanlayiciyi) (?:baslat|kur|ac|tut)|sure tut|saat tut)$/.test(s)) return { is: 'sure' };
  if (/^(?:(?:ekrani |tarifi |bunu |paneli )?(?:buraya|burada|oraya|bu duvara|dolaba|tezgaha) (?:sabitle|kalsin|koy|birak|as|sabitlensin|dursun)|(?:ekrani |tarifi |bunu |paneli )?sabitle|(?:burada |orada )?(?:dur|kal)|beni takip etme|pesimden gelme)$/.test(s)) return { is: 'sabit' };
  if (/^(?:(?:ekran |tarif )?(?:yanimda|benimle|yanima|pesimden) (?:gel|gelsin|getir|dur|dursun)|beni takip et|(?:tarifi |ekrani )?yanima al)$/.test(s)) return { is: 'takip' };
  if (/^(?:(?:ekrani |tarifi |biraz |bunu )*(?:kenara|yana|saga|sola|yukari) (?:cek|cekil|al|kay|kaydir|it|git)|onumden cekil|cekil(?: onumden)?|goremiyorum|onumu kapatma|onumu kapatiyorsun)$/.test(s)) return { is: 'kenar', yon: /sola/.test(s) ? 'sol' : /saga/.test(s) ? 'sag' : null };
  if (/^(?:(?:tarifi|mutfagi|mutfak modunu|yemek modunu|pisirmeyi) (?:kapat|bitir|kaldir)|yemek (?:bitti|hazir|oldu)|pisirme bitti|tarif bitti)$/.test(s)) return { is: 'kapat' };
  return null;
}
