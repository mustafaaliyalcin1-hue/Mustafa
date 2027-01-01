// Kronometre sözleri. Süre geçen sözler ("5 dakika kronometre kur") sayaçtır, buraya ait değil.
export const bilgi = { ad: 'kronometre', baslik: 'Kronometre', sahne: false, simge: 'saat', aciklama: 'Büyük, akıcı kronometre; turları yazar, en hızlısını işaretler. Düğmelerine elinle de basabilirsin.',
  ornekler: ['Kronometreyi başlat', 'Tur', 'Kaç saniye oldu?', 'Kronometreyi durdur', 'Kronometreyi sıfırla'] };
// ana.js doldurur: kronometre o an sayıyor mu
export const baglam = { calisiyor: false };
const K = '(?:kronometreyi|kronometrenin|kronometrede|kronometreye|kronometre|kronometri|kronometreden|kronometro|koronometre|koronometreyi|kronometreni|krometre|krometreyi|sure olceri|sure olcer)';
const r = m => new RegExp(m), BASLAT = '(?:baslat|basla|baslasin|ac|calistir|calissin|kur|tut|goster|getir|cikar|baslatalim|basliyoruz|ise basla)', DURDUR = '(?:durdur|dur|dursun|duraklat|beklet|kes|stop)', SIFIR = '(?:sifirla|sifirlansin|sifirdan basla|sifirdan baslat|bastan|bastan basla|bastan baslat|yeniden baslat|resetle|temizle)', DEVAM = '(?:devam|devam et|devam ettir|devam etsin|surdur|kaldigi yerden devam|kaldigi yerden devam et)', TUR = '(?:tur|tur at|tur al|tur ekle|tur kaydet|tur tut|tur yaz|tur zamani|yeni tur|turu kaydet|turu al|bir tur|bir tur daha|tur bitti|ara sure|ara zaman|ara derece)', KAPAT = '(?:kapat|kaldir|gizle|kapansin|gitsin|cik)';
const KAC = /^(?:simdi )?(?:kac (?:saniye|dakika|sn|dk)(?: oldu| gecti| tuttu| olmus)?|ne kadar (?:oldu|gecti|sure gecti|zaman gecti|olmus|surdu|tuttu|zaman oldu)|kac oldu|sure kac(?: oldu)?|sure ne kadar(?: oldu)?|gecen sure(?: ne| ne kadar)?|surem kac|derecem kac)$/;
const TURLAR = /^(?:turlar(?:i|im|imi)?(?: (?:oku|goster|neler|soyle))?|en hizli tur(?:um)?(?: hangisi| kac| ne)?|en iyi tur(?:um)?(?: hangisi| kac)?|son tur(?:um)?(?: kac| ne kadar)?|kac tur(?: oldu| attim| var)?)$/;
export function coz(s, d) {
  if (/\b(?:\d+|bir|iki|uc|dort|bes|on|yirmi|otuz|kirk|elli|yarim|bucuk) ?(?:saniye|dakika|saat|sn|dk)/.test(s) || /\b(?:nedir|ne demek|nasil|kim|neden)\b/.test(s)) return null;
  const t = s.replace(r(`^${K} ?`), ''), adli = t !== s;
  if (adli) {
    if (!t || r(`^${BASLAT}$`).test(t)) return { is: /^(goster|getir|ac|cikar)$/.test(t) ? 'ac' : 'baslat' };
    if (r(`^${DURDUR}$`).test(t)) return { is: 'durdur' }; if (r(`^${SIFIR}$`).test(t)) return { is: 'sifirla', baslat: /bas(tan|la)|basla|baslat/.test(t) }; if (r(`^${DEVAM}$`).test(t)) return { is: 'devam' };
    if (r(`^${TUR}$`).test(t)) return { is: 'tur' }; if (r(`^${KAPAT}$`).test(t)) return { is: 'kapat' }; if (TURLAR.test(t)) return { is: 'turlar' };
    if (KAC.test(t) || /^(?:kac|kacta|ne durumda|kaci gosteriyor|oku|kac saniyede)$/.test(t)) return { is: 'kac' }; return null;
  }
  if (r(`^(?:yeni |bir )?${BASLAT} ${K}$`).test(s) || r(`^(?:yeni|bir|bana) ${K}(?: ${BASLAT})?$`).test(s)) return { is: 'baslat' };
  if (/^(?:sureyi|zamani) (?:baslat|baslatsana)$|^(?:sure|sureyi|zaman|zamani) (?:tut|tutmaya basla|olc|olcmeye basla|tutsana)$/.test(s)) return { is: 'baslat' };
  if (!d?.acik?.('kronometre')) return null;
  if (r(`^${TUR}$`).test(s)) return { is: 'tur' }; if (KAC.test(s)) return { is: 'kac' }; if (TURLAR.test(s)) return { is: 'turlar' };
  if (baglam.calisiyor ? r(`^(?:sureyi )?${DURDUR}$`).test(s) : r(`^(?:sureyi )?(?:${DEVAM}|baslat|basla|baslasin)$`).test(s)) return { is: baglam.calisiyor ? 'durdur' : 'devam' };
  if (r(`^(?:sureyi )?${SIFIR}$`).test(s) && !/^temizle$/.test(s)) return { is: 'sifirla', baslat: /bas(tan|la)|basla|baslat/.test(s) }; if (/^(?:kapat|bunu kapat)$/.test(s)) return { is: 'kapat' };
  return null;
}
