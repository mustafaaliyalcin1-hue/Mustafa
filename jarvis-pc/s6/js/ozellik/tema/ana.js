import { PALET, TEMA_ADI } from '../../palet.js';
const SOZ = { mavi: 'Buz mavisine döndüm.', kirmizi: 'Kırmızı temaya geçtim.', altin: 'Altın temaya geçtim.', yesil: 'Yeşil temaya geçtim.', mor: 'Mor temaya geçtim.' };
export default function kur(J) {
  return { acik: () => false, yap(is) {
    if (is.is === 'liste') return { soz: 'Buz mavisi, kırmızı, altın, yeşil ve mor var.' };
    const adlar = Object.keys(TEMA_ADI), simdi = J.ayar.get('tema') || 'mavi', ad = is.is === 'sonraki' ? adlar[(adlar.indexOf(simdi) + 1) % adlar.length] : is.ad; if (!PALET[ad]) return { soz: '' };
    J.ayar.set('tema', ad); if (J.ayar.get('geceModu')) return { soz: `Seçtim, ama gece modu açık. Kapatınca ${TEMA_ADI[ad].toLocaleLowerCase('tr-TR')} gelir.` };
    if (J.temaAdi() === ad) return { soz: 'Zaten bu renkteyiz.' }; J.temaSec(ad); J.bus.emit('efekt', { ad: 'sec' }); return { soz: SOZ[ad] };
  } };
}
