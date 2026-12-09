// Tepetaklak silah modelleri yükleyici. Her silah ayrı dosyada; biri hata verirse yalnız o silah eski modele döner.
// Kullanım: const W = await loadWeapons(THREE);  W.tabanca && W.tabanca()  → { object, muzzle, eject, parts }
import { makeKit } from './ortak.js';
export const LIST = ['tabanca', 'taramali', 'pompali', 'sniper', 'rpg', 'taret'];
export async function loadWeapons(THREE, ver = '1') {
  const K = makeKit(THREE), out = {}, meta = {};
  await Promise.allSettled(LIST.map(async n => {
    try {
      const m = await import(`./${n}.js?v=${ver}`);
      out[n] = (opt) => m.default(THREE, K, opt);
      meta[n] = m.meta || {};
    } catch (e) { console.warn('silah modeli yüklenemedi:', n, e); }
  }));
  out.K = K; out.meta = meta; return out;
}
