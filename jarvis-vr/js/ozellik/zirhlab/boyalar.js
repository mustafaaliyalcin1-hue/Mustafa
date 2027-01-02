// Zırh boyasının renkleri ve takımları. Saf veri. Renkler ham sRGB; takımlar bizim (bilinen bir karakterin renkleri değil).
export const RENK = {
  grafit: ['Grafit', '#39434d'], siyah: ['Siyah', '#14171b'], beyaz: ['Beyaz', '#e9eef2'], gri: ['Gri', '#8b959e'],
  lacivert: ['Lacivert', '#172d6b'], mavi: ['Mavi', '#2166c9'], turkuaz: ['Turkuaz', '#12979c'], yesil: ['Yeşil', '#23884b'],
  haki: ['Haki', '#5c6b38'], sari: ['Sarı', '#f0b414'], turuncu: ['Turuncu', '#dd6318'], kirmizi: ['Kırmızı', '#b3242a'],
  bordo: ['Bordo', '#66172b'], mor: ['Mor', '#6137b3'], pembe: ['Pembe', '#d9588f'], kahve: ['Kahve', '#69452c'],
};
// ışık: null → temanın kendi rengi. [parlak çizgi, dolgu]
export const ISIK = {
  tema: ['Tema', null], buz: ['Buz', ['#8fe9ff', '#37c8ff']], mavi: ['Mavi', ['#8ab0ff', '#3f78ff']], turkuaz: ['Turkuaz', ['#8dfff0', '#1fe0c8']], yesil: ['Yeşil', ['#a2ffb4', '#35e667']],
  sari: ['Sarı', ['#fff0a0', '#ffd02e']], turuncu: ['Turuncu', ['#ffc48c', '#ff8a2a']], kirmizi: ['Kırmızı', ['#ff9a90', '#ff4338']], pembe: ['Pembe', ['#ffb3dc', '#ff57ae']], mor: ['Mor', ['#cdb4ff', '#9466ff']], beyaz: ['Beyaz', ['#ffffff', '#dfeaf2']],
};
export const PARLAK = { kis: ['Kısık', 0.45], orta: ['Orta', 0.8], tam: ['Tam', 1.15] };
export const DESEN = { duz: 'Düz', serit: 'Şeritli', kamuflaj: 'Kamuflaj', karbon: 'Karbon' }, BITIS = { mat: ['Mat', 0.3], saten: ['Saten', 1], parlak: ['Parlak', 2] };
export const ILK = { ana: 'grafit', iki: 'gri', isik: 'tema', parlak: 'orta', desen: 'duz', bitis: 'saten', nefes: false };
// [ad, ana, ikinci, ışık, desen, bitiş]
export const TAKIM = {
  ilk: ['İlk hâli', 'grafit', 'gri', 'tema', 'duz', 'saten'], sarilacivert: ['Sarı lacivert', 'lacivert', 'sari', 'sari', 'serit', 'saten'], kutup: ['Kutup', 'beyaz', 'mavi', 'buz', 'duz', 'parlak'], orman: ['Orman', 'haki', 'kahve', 'yesil', 'kamuflaj', 'mat'],
  gece: ['Gece', 'siyah', 'mor', 'mor', 'karbon', 'parlak'], volkan: ['Volkan', 'siyah', 'turuncu', 'turuncu', 'kamuflaj', 'saten'], derin: ['Derin deniz', 'turkuaz', 'lacivert', 'turkuaz', 'serit', 'parlak'], neon: ['Neon', 'mor', 'pembe', 'pembe', 'duz', 'parlak'],
};
// saklanan ya da sözden gelen değeri doğrular: bilinmeyen alan ilk hâline döner
export function dogrula(b) {
  const o = { ...ILK, ...(b && typeof b === 'object' ? b : {}) }, v = (k, L) => Object.hasOwn(L, o[k]) ? o[k] : ILK[k];
  return { ana: v('ana', RENK), iki: v('iki', RENK), isik: v('isik', ISIK), parlak: v('parlak', PARLAK), desen: v('desen', DESEN), bitis: v('bitis', BITIS), nefes: o.nefes === true };
}
export const ayni = (a, b) => Object.keys(ILK).every(k => a[k] === b[k]);
