// AYÇEKEN · sabit veriler. SÖZLEŞME: buradaki adlar değiştirilmez.
export const SU = { '-1': -4, '0': 0, '1': 4 };           // gelgit kademesi → deniz yüksekliği (m)
export const DUNYA = { yari: 200, hucre: 1.25 };          // dünya x,z ∈ [-200,200]
export const BOLGE = {
  hub:   { id: 'hub',   ad: 'Fener Köyü',      x: 0,    z: 0,    r: 38, renk: 0xffc27a, sis: 0x24365a },
  tuzla: { id: 'tuzla', ad: 'Tuzla',           x: -120, z: 10,   r: 52, renk: 0xf6d8e4, sis: 0x5a4668 },
  carsi: { id: 'carsi', ad: 'Batık Çarşı',     x: 10,   z: 125,  r: 50, renk: 0x5fe0c8, sis: 0x174a55 },
  koru:  { id: 'koru',  ad: 'Yosun Korusu',    x: 125,  z: 0,    r: 52, renk: 0xb6f06a, sis: 0x1f4a3e },
  gemi:  { id: 'gemi',  ad: 'Gemi Mezarlığı',  x: -70,  z: -120, r: 50, renk: 0xff8a5c, sis: 0x3c2f4a },
  burun: { id: 'burun', ad: 'Kör Burun',       x: 75,   z: -130, r: 34, renk: 0xff5a6e, sis: 0x2c1f3c },
};
export const CANLI = ['tuzla', 'carsi', 'koru', 'gemi'];  // çanı olan bölgeler
export const ODUL = { tuzla: 'kabar', carsi: 'ciftZipla', koru: 'suzul', gemi: 'dolunay' };
export const HAREKET = { r: .4, h: 1.5, yuru: 2.6, kos: 6.2, yuz: 3.8, zipla: 8.4, yercekimi: 22, adim: .5, kacin: 11 };
export const BASLANGIC = { x: 0, z: 22, yon: Math.PI };   // yon: 0 = +z'ye bakar
// Bölgenin yerel → dünya: x = B.x + lx, z = B.z + lz
