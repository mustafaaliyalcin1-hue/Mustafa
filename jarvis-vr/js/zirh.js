// Zırh: gerçek ellerin üstüne oturan eldivenler. Ne zaman kurulacağına olaylar karar verir; çizim js/zirh/eldiven.js'te.
import * as THREE from 'three';
import { eldivenKur } from './zirh/eldiven.js';

export default function kur(J) {
  const { bus, ayar } = J, L = eldivenKur(J), V = () => new THREE.Vector3(), ac = () => ayar.get('zirh', true) !== false;
  const yay = { sol: { nokta: V(), yon: V() }, sag: { nokta: V(), yon: V() } }, bil = { sol: 0, sag: 0 }; for (const k of ['sol', 'sag']) bil[k] = { nokta: V(), normal: V(), ileri: V(), sag: V() };
  let giriste = false; // açılış kendi anında zirh:kur der; demezse bitince biz takarız
  bus.on('zirh:kur', ({ sure } = {}) => { if (ac()) L.kur(sure); });
  bus.on('zirh:tak', () => { if (ac()) L.tak(); });
  bus.on('zirh:cikar', () => L.cikar());
  bus.on('acilis:basla', () => { giriste = true; }); bus.on('acilis:bitti', () => { giriste = false; if (ac() && !L.istendi()) L.kur(1.6); });
  bus.on('xr:basladi', () => setTimeout(() => { if (J.durum.xr && !giriste && ac() && !L.istendi()) L.kur(1.6); }, 1500)); // açılış modülü yoksa
  bus.on('xr:bitti', () => { L.sil(); giriste = false; }); bus.on('onizleme:bitti', () => L.sil());
  bus.on('ayar:degisti', ({ ad }) => { if (ad !== 'zirh') return; if (!ac()) L.cikar(); else if (J.durum.xr && !L.istendi()) L.kur(1.6); });
  if (ayar.get('zirhlab:boya')) import('./ozellik/zirhlab/kalici.js').then(m => m.default(J)).catch(h => J.hataYaz('zırh boyası', h));
  const gor = el => { const E = L.eller[el]; return E && E.mesh.visible && E.gorunur ? E : null; };
  return {
    tick: dt => L.tick(dt), hazir: L.hazir, acik: L.acik, goster: L.goster, parla: L.parla, sira: L.sira,
    yayici(el) { const E = gor(el), o = yay[el]; if (!E) return null; o.nokta.copy(E.poz.yay); o.yon.copy(E.poz.yayYon); return o; },
    // kolluğun üstünde, bileğe bakan yazı/gösterge için yer: normal dışarı, ileri parmaklara, sag okuyana göre sağ
    bilek(el) { const E = gor(el), o = bil[el]; if (!E) return null; const P = E.poz; o.ileri.copy(P.kol); o.normal.copy(P.ky); o.sag.crossVectors(o.ileri, o.normal); o.nokta.copy(P.j[0]).addScaledVector(P.kol, -0.07 * P.olcek).addScaledVector(P.ky, 0.042 * P.olcek); return o; },
  };
}
