/** Gözlükteki özelliklerin Claude'a anlatılan kısa listesi. Yalnız gözlüğün bağlamda bildirdikleri yazılır; eski gözlükte hiç yazılmaz. */
const LISTE: [adlar: string[], ne: string, ornek: string][] = [
  [['sayac', 'alarm', 'zaman'], 'sayaç/alarm', '7:30’a alarm kur'],
  [['kronometre'], 'kronometre', 'kronometreyi başlat'],
  [['not', 'notlar'], 'notlar', 'notlarımı oku'],
  [['yapilacak', 'yapilacaklar', 'liste', 'gorevler'], 'yapılacaklar', 'yapılacaklara ekmek ekle'],
  [['yetenek', 'yetenekler', 'yardim', 'neler', 'rehber'], 'yetenek paneli', 'ne yapabilirsin'],
  [['cizim', 'ciz'], 'havada çizim', 'çizim modunu aç'],
  [['mezura', 'olcum', 'metre'], 'mezura', 'mezurayı aç'],
  [['top', 'toplar'], 'top', 'bana bir top ver'],
  [['isin', 'avuc', 'avucisin'], 'avuç ışını', 'avuç ışınını aç'],
  [['piyano', 'calgi', 'enstruman'], 'piyano', 'piyanoyu aç'],
  [['davul', 'calgi', 'piyano', 'enstruman'], 'davul', 'davulu getir'],
  [['kure', 'dunya', 'dunyakuresi'], 'dünya küresi', 'dünya küresinde Japonya’yı göster'],
  [['gezegen', 'gezegenler', 'gunes', 'uzay', 'sistem'], 'oda boyu güneş sistemi', 'odayı güneş sistemi yap'],
  [['hava', 'havaefekt', 'yagmur', 'efekt'], 'odada hava efekti', 'odaya kar yağdır'],
  [['tema', 'renk'], 'renk teması', 'temayı mor yap'],
  [['mod', 'modlar', 'gece', 'odak'], 'gece/odak modu', 'gece modunu aç'],
  [['odev'], 'ödev modu', 'bana kesirleri adım adım öğret'],
  [['ceviri'], 'çevirmen', 'çevirmen modunu aç İngilizce'],
  [['futbol'], 'futbol paneli', 'Fener’in maçı ne zaman'],
  [['nefes'], 'nefes egzersizi', 'nefes egzersizi yapalım'],
  [['oyun', 'oyunlar', 'hedef', 'refleks', 'hafiza', 'balon', 'yakala'], 'mini oyunlar', 'oyun oynayalım'],
]
export function ozellikTalimati(baglam: unknown): string {
  const o = (baglam as { ozellikler?: unknown } | null | undefined)?.ozellikler
  if (!Array.isArray(o)) return ''
  const var_ = new Set(o.filter((a): a is string => typeof a === 'string').slice(0, 60))
  const l = LISTE.filter(([adlar]) => adlar.some((a) => var_.has(a))).map(([, ne, ornek]) => `${ne} (“${ornek}”)`)
  if (!l.length) return ''
  return `- gozluk_komutu {"metin":"…"}: Mali'nin sözü gözlükteki şu özelliklerden birine aitse onu örnekteki gibi kısa ve düzgün bir komut cümlesine çevirip yolla; yanına yalnız kısa bir “Tamam.” yaz, sonucu gözlük söyler. Özellikler: ${l.join(', ')}. Genel bilgi sorusu komut değildir; listede olmayanı yollama.`
}
