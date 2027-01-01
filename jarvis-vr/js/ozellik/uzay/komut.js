// Oda boyu güneş sisteminin sözleri. "güneş sistemini göster" ve "dünyayı göster" elde tutulan modellerindir (js/model/komut.js); burası yalnız oda boyu olanı alır.
const GEZ = { merkur: 1, venus: 2, mars: 4, jupiter: 5, jupiteri: 5, saturn: 6, uranus: 7, neptun: 8 }, HEP = { ...GEZ, gunes: 0, dunya: 3, dunyamiz: 3, ay: 9 };
const ad = o => `(${Object.keys(o).sort((a, b) => b.length - a.length).join('|')})(?: gezegeni(?:ni|ne|nin)?)?(?:y[aeiu]|[aeiu]|n?[iu]n|[dt][ae]n?|n[iu]|u)?`;
const ALT = ad(GEZ), TUM = ad(HEP);
export const bilgi = { ad: 'uzay', baslik: 'Güneş sistemi (oda boyu)', sahne: true, simge: 'gezegen', aciklama: 'Gezegenler odanda döner; aralarında gezer, istediğine yaklaşırsın', ornekler: ['Güneş sistemini odama kur', 'Gezegenlerin arasında gezeyim', 'Mars’a git', 'Hızlandır', 'Geri dön'] };
const SISTEM = '(?:gunes sistemi(?:ni|nin|ne|nde)?|gezegenler(?:i|in)?)', YER = '(?:odama|odaya|odamda|odada|odamin icine|odanin icine|evime|eve|salona|salonuma|etrafima|etrafimda|cevreme|cevremde|her yere|ortaliga|ortaya|buraya)';
const BOY = '(?:(?:oda|odam) (?:boyu|boyunda|boyutunda|buyuklugunde|kadar)|odam kadar|kocaman|devasa|dev|cok buyuk|buyuk|oda olceginde|gercek boyutlu|canli)';
const AC = [
  new RegExp(`^${SISTEM}(?: ${YER})? (?:kur|kuralim|kursana|yerlestir|yay|doldur|dagit|tasi|sig|sigdir|dok|ser|kurulsun|dolsun)(?:sene|sana)?$`), new RegExp(`^${YER} ${SISTEM} (?:kur|kuralim|yerlestir|yay|doldur|tasi)$`), new RegExp(`^${YER} (?:bir )?gunes sistemi (?:kur|yap|olustur)$`),
  new RegExp(`^${SISTEM} (?:odama|odaya|odamda|salona) (?:getir|gelsin|ac|goster|koy|olsun)(?:sene|sana)?$`), new RegExp(`^(?:odama|odaya|odamda|salona) ${SISTEM} (?:getir|ac|goster|koy)$`),
  new RegExp(`^(?:bir )?${BOY} (?:bir )?gunes sistemi(?:ni)?(?: (?:${YER} )?(?:goster|getir|ac|kur|yap|olsun|olustur|istiyorum|gormek istiyorum))?$`), new RegExp(`^gunes sistemini (?:${BOY}) (?:goster|getir|ac|kur|yap)$`),
  new RegExp(`^(?:${SISTEM}|gezegenlerin|uzayda|uzayin)(?: (?:arasinda|arasina|icinde|icine|ortasinda|ortasina|yaninda))? (?:gez|gezeyim|gezelim|gezmek istiyorum|gezdir|gezinti|dolasayim|dolasalim|dolasmak istiyorum|dolastir|yuruyeyim|yurumek istiyorum|yuruyelim|olayim|olmak istiyorum|gir|gireyim|girelim|girmek istiyorum|gotur|ucalim|durayim)(?: beni)?$`),
  new RegExp(`^${SISTEM} ${YER} (?:donsun|ucussun|gezsin|dolassin|ucsun|dondur)$`), /^(?:beni )?uzaya (?:cik|cikalim|cikar|cikayim|gidelim|git|gitmek istiyorum|gotur|ucalim|cikmak istiyorum|ucur)(?: beni)?$/,
  /^uzay(?:i)? (?:goster|odama getir|odaya getir|ac|acilsin|gezisi|yolculugu|turu|moduna gec|modunu ac|modu|gezisi (?:yap|yapalim|baslat)|yolculugu(?:na)? (?:baslat|cikalim|yapalim)|turu (?:yap|yapalim|baslat))$/, /^(?:odami|odayi) (?:uzaya cevir|uzay yap|uzaya donustur|gezegenlerle doldur)$/,
];
const GIT = '(?:git|gidelim|gitmek istiyorum|gidebilir miyiz|ucalim|uc|gotur|yaklas|yaklasalim|yaklastir|yakinlastir|yakindan goster|yakindan bakalim|yakindan bak|yakindan gorelim|goster|getir|onume getir|yanima getir|one getir|incele|inceleyelim|bakalim|gorelim|goreyim|ziyaret et)(?:sene|sana)?(?: beni)?';
const GITR = new RegExp(`^(?:bana |beni |simdi |hadi |bir de |peki )*${ALT} ${GIT}$`), GITB = new RegExp(`^(?:bana |beni |simdi |hadi |bir de |peki |ya )*${TUM}(?: (?:${GIT}|don|donelim|sec|buyut|nerede|nerde|hangisi))?$`);
const KAPA = new RegExp(`^(?:${SISTEM}|uzayi|uzay modunu) (?:kapat|kaldir|topla|gitsin|kapansin|yok et)$|^uzaydan (?:cik|cikalim|cikar|don)$`);
export function coz(s, d) {
  const ben = d.aktif === 'uzay'; s = s.replace(/[:,./]/g, ' ').replace(/\s+/g, ' ').trim();
  if ((ben || d.acik('uzay')) && KAPA.test(s)) return { is: 'kapat' };
  const y = s.replace(/^(?:bana |bir |simdi |hadi )+/, ''); if (AC.some(r => r.test(s) || r.test(y))) return { is: 'ac' };
  let m = GITR.exec(s); if (m) return { is: 'git', no: GEZ[m[1]] };
  if (!ben) return null;
  if (/^(?:geri|geri don|geri donelim|geri git|geri gel|geri cekil|gunes sistemine don|sisteme don|sisteme geri don|hepsini goster|butun gezegenleri goster|tum gezegenleri goster|gezegenleri goster|uzaklas|uzaklastir|birak|yerine koy|yerine birak|geri koy|gunes sistemini goster)$/.test(s)) return { is: 'geri' };
  if (/^(?:(?:gezegenleri|zamani|sistemi|biraz|daha|daha da|cok|onlari|gezegenler) )*(?:hizlandir|hizlansin|hizli|hizli donsun|hizli donsunl[ae]r|hizlan|hizini artir|cabuk donsun)$/.test(s)) return { is: 'hiz', k: 2.2 };
  if (/^(?:(?:gezegenleri|zamani|sistemi|biraz|daha|daha da|cok|onlari|gezegenler) )*(?:yavaslat|yavaslasin|yavas|yavas donsun|yavas donsunl[ae]r|yavasla|hizini azalt)$/.test(s)) return { is: 'hiz', k: 1 / 2.2 };
  if (/^(?:normal hiz(?:a don|da)?|hizi normale dondur|normal hizda donsun)$/.test(s)) return { is: 'hiz', k: 0 };
  if (/^(?:(?:gezegenleri|zamani|sistemi|onlari|gezegenler) )?(?:dur|durdur|dursun|dursunlar|durun|dondurma|bekle|sabit dursun)$/.test(s)) return { is: 'dur' };
  if (/^(?:(?:gezegenleri|zamani|sistemi|onlari|gezegenler) )?(?:devam|devam et|devam ettir|devam etsin|baslat|dondur|donsun|donsunl[ae]r|hareket etsin|hareket ettir|don|yurut)$/.test(s)) return { is: 'devam' };
  if (/^(?:bu|su|bu gezegen|su gezegen|baktigim|gosterdigim)(?: (?:ne|hangisi|hangi gezegen|neydi|gezegen ne|gezegen|hangi))$|^bunun adi ne$|^bu gezegenin adi ne$|^hangi gezegen(?: bu)?$/.test(s)) return { is: 'hangi' };
  if (/^(?:(?:gunes sistemini|sistemi|hepsini) )?(?:onume getir|onume al|yeniden kur|ortala|buraya getir|buraya kur|karsima getir|karsima al)$/.test(s)) return { is: 'kur' };
  if ((m = s.match(/^(?:onu |bunu |gezegeni )?(?:biraz |daha |biraz daha |iyice )?(buyut|buyusun|buyuk yap|yakinlas|yakinlastir|yaklas|kucult|kuculsun|kucuk yap)$/))) return { is: 'boy', k: /^kuc/.test(m[1]) ? 1 / 1.35 : 1.35 };
  m = GITB.exec(s); return m ? { is: 'git', no: HEP[m[1]] } : null;
}
