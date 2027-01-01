// NOVA LEJYON v2 — class ↔ faction mapping (owner: registry). Pure data, no imports, Node-safe.
//
// Exports:
//   CLASS_IDS        the 12 hero classes, in display order
//   CLASS_NAMES      { cls: 'Türkçe ad' }
//   CLASS_INFO       { cls: { id, name, desc, color } }  fallback info when a class template is missing
//   CLASS_FACTIONS   { cls: [factionId, ...] }  factions a generated hero of that class can belong to
//                    (first one is the class's "home" faction; ids exist in data/factions.js)
//   HANDMADE_CLASS   { v1HeroId: cls }  fixed class of each of the 33 hand-made heroes
//   factionForGenerated(cls, index) → factionId  deterministic pick used by the registry (and usable by the generator)

export const CLASS_IDS = ['kozmik', 'tanrisal', 'efsanevi', 'superguclu', 'teknolojik', 'buyucu', 'mutant', 'uzayli', 'boyutlar', 'savasci', 'destek', 'hiz'];

export const CLASS_NAMES = {
  kozmik: 'Kozmik',
  tanrisal: 'Tanrısal',
  efsanevi: 'Efsanevi',
  superguclu: 'Süper Güçlü',
  teknolojik: 'Teknolojik',
  buyucu: 'Büyücü',
  mutant: 'Mutant',
  uzayli: 'Uzaylı',
  boyutlar: 'Boyutlar Arası',
  savasci: 'Savaşçı',
  destek: 'Destek',
  hiz: 'Hız Uzmanı',
};

export const CLASS_INFO = {
  kozmik:     { id: 'kozmik',     name: CLASS_NAMES.kozmik,     color: '#a855f7', desc: 'Yıldızların gücünü taşıyan varlıklar: geniş alan saldırıları, meteorlar ve girdaplar.' },
  tanrisal:   { id: 'tanrisal',   name: CLASS_NAMES.tanrisal,   color: '#facc15', desc: 'Kadim göksel güçler: ilahi darbeler, ışık sütunları ve diriltme.' },
  efsanevi:   { id: 'efsanevi',   name: CLASS_NAMES.efsanevi,   color: '#f59e0b', desc: 'Efsanevi silahların ustaları ve kadim emanetlerin taşıyıcıları.' },
  superguclu: { id: 'superguclu', name: CLASS_NAMES.superguclu, color: '#ef4444', desc: 'Kaba kuvvetin efendileri: sıçrayışlar, yer sarsan şok dalgaları.' },
  teknolojik: { id: 'teknolojik', name: CLASS_NAMES.teknolojik, color: '#38bdf8', desc: 'Taretler, dronelar, ışınlar ve mayınlarla savaşan dahiler.' },
  buyucu:     { id: 'buyucu',     name: CLASS_NAMES.buyucu,     color: '#818cf8', desc: 'Rünler, büyü alanları ve yörüngede dönen kürelerle savaşan büyücüler.' },
  mutant:     { id: 'mutant',     name: CLASS_NAMES.mutant,     color: '#22c55e', desc: 'Doğuştan biyolojik güçler: dönüşüm, yenilenme ve element yetenekleri.' },
  uzayli:     { id: 'uzayli',     name: CLASS_NAMES.uzayli,     color: '#14b8a6', desc: 'Uzak galaksilerden gelen yabancı teknoloji, parazitler ve klonlar.' },
  boyutlar:   { id: 'boyutlar',   name: CLASS_NAMES.boyutlar,   color: '#ec4899', desc: 'Portallar, ışınlanma, yarıklar ve zaman oyunlarıyla savaşanlar.' },
  savasci:    { id: 'savasci',    name: CLASS_NAMES.savasci,    color: '#f97316', desc: 'Dövüş sanatları, bıçaklar ve kusursuz savuşturmalarla öne çıkan savaşçılar.' },
  destek:     { id: 'destek',     name: CLASS_NAMES.destek,     color: '#4ade80', desc: 'İyileştiren, kalkan veren, takımı güçlendiren ve yardımcı çağıran kahramanlar.' },
  hiz:        { id: 'hiz',        name: CLASS_NAMES.hiz,        color: '#fde047', desc: 'Atılmalar, göz açıp kapayana dek ışınlanmalar ve çoklu vuruşların ustaları.' },
};

// Generated heroes take one of these factions (v1 factions + the new v2 ones in factions.js).
export const CLASS_FACTIONS = {
  kozmik:     ['nebula', 'kozmik'],
  tanrisal:   ['panteon', 'kozmik'],
  efsanevi:   ['panteon', 'coklu'],
  superguclu: ['kalkan', 'sokak', 'akademi'],
  teknolojik: ['demirocak', 'kuantum'],
  buyucu:     ['runcember', 'coklu'],
  mutant:     ['evrim', 'akademi'],
  uzayli:     ['nebula', 'kacak'],
  boyutlar:   ['yarik', 'coklu', 'konsey'],
  savasci:    ['celikyemin', 'sokak'],
  destek:     ['safak', 'kalkan'],
  hiz:        ['simsek', 'kuantum'],
};

// Fixed class for each of the 33 hand-made (v1) heroes. Every class gets 2-4 of them.
export const HANDMADE_CLASS = {
  titanx: 'teknolojik', volkar: 'tanrisal', granit: 'superguclu', sancak: 'destek', okcu: 'savasci', gece: 'savasci',
  bozkurt: 'efsanevi', sirius: 'buyucu', magma: 'mutant', buzkiran: 'mutant', yanki: 'mutant',
  vektor: 'hiz', kaosbaz: 'buyucu', golge: 'boyutlar', demirgul: 'superguclu', nisanci: 'savasci',
  rokko: 'teknolojik', nova: 'uzayli', tilki: 'uzayli', kokbek: 'uzayli', akis: 'destek', isik: 'destek',
  kivilcim: 'hiz', kale: 'superguclu',
  nebra: 'buyucu', vektor99: 'teknolojik', samuray: 'efsanevi', zerath: 'kozmik', valtor: 'boyutlar',
  kraliceh: 'kozmik', omnar: 'kozmik', aeon: 'tanrisal', yildizk: 'superguclu',
};

/** Deterministic faction for generated hero #index (0-based) of class `cls`. Home faction ~60 %, the rest spread. */
export function factionForGenerated(cls, index = 0) {
  const list = CLASS_FACTIONS[cls] || ['coklu'];
  if (list.length === 1) return list[0];
  // cheap integer hash so neighbours don't all share a faction
  let x = (index + 1) * 2654435761 >>> 0; x ^= x >>> 13; x = Math.imul(x, 1274126177) >>> 0; x ^= x >>> 16;
  const r = (x % 1000) / 1000;
  if (r < 0.6) return list[0];
  const rest = list.slice(1);
  return rest[Math.floor((r - 0.6) / 0.4 * rest.length) % rest.length];
}
