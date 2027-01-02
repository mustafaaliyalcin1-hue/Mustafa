// Zırh ailesi: uçuş, radar, durum, tarama, boya. Gövdeler ilk kullanımda iner. Radar sahne değildir: öbür özelliklerle birlikte açık kalabilir.
import { hal } from './komut.js';
const SAHNE = ['ucus', 'durum', 'tarama', 'boya'], YOL = { ucus: () => import('./ucus.js'), radar: () => import('./radar.js'), durum: () => import('./durum.js'), tarama: () => import('./tarama.js'), boya: () => import('./boya.js') };
export default function kur(J, O) {
  const M = {}, bekle = {}; let acikOz = null;
  const al = oz => M[oz] ? Promise.resolve(M[oz]) : bekle[oz] ||= YOL[oz]().then(async m => M[oz] = await m.default(J, O, { bitti: () => bitti(oz) })).finally(() => { delete bekle[oz]; });
  const esle = () => { if (acikOz && !M[acikOz]?.acik()) acikOz = null; hal.oz = acikOz; hal.radar = !!M.radar?.acik(); };
  function sahneKapat() { const k = acikOz; acikOz = null; if (k) M[k]?.kapat(); esle(); return !!k; }
  function bitti(oz) { if (acikOz === oz) { acikOz = null; O.bitti('zirhlab'); } esle(); } // özellik kendi kendine bitti
  const sok = () => { for (const k in M) (M[k].sok || M[k].kapat)(); acikOz = null; esle(); }; J.bus.on('xr:bitti', sok); J.bus.on('onizleme:bitti', sok);
  let no = 0;
  return { _: M, acik: () => !!(acikOz || M.radar?.acik()),
    async yap(is) {
      if (is.oz === 'radar') { const s = await (await al('radar')).yap(is); esle(); return s; }
      if (is.is === 'kapat') { if (sahneKapat()) O.efekt('kapa'); return { soz: '' }; }
      const ben = ++no, m = await al(is.oz); if (is.sahnesiz) { const s = await m.yap(is); esle(); return s; } if (ben !== no) return { soz: '' }; // bu arada başka bir şey istendi
      if (acikOz && acikOz !== is.oz) sahneKapat(); acikOz = is.oz; try { const s = await m.yap(is); esle(); return s; } catch (h) { acikOz = null; try { (m.sok || m.kapat)(); } catch { /* yarım kaldı */ } esle(); throw h; } },
    // çekirdek çağırır: açık sahne kapanır; sahne yoksa radar da kapanır
    kapat() { no++; if (!sahneKapat()) { M.radar?.kapat(); esle(); } },
    tick(dt, t, kare) { for (const k in M) M[k].tick?.(dt, t, kare); } };
}
