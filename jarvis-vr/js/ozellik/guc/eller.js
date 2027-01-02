// Zırh güçlerinin el okuyucusu: iki elin duruşu (yumruk / açık avuç / işaret), ön kol yönü ve başa göre hızı. Her güç yalnız buradan okur.
// Başka hareketlerle çakışmaz: uyandırma halkası dolarken ya da çimdik sürerken el "boş" sayılır; iki parmak, yumruğa ya da işarete benzemez.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), IKI = ['sol', 'sag'];
export const POZ = { bos: 0, yumruk: 1, avuc: 2, isaret: 3 };

export function ellerKur(J, O) {
  const { bas } = J, eller = {}, a = V(), b = V(), ham = V(), UST = new THREE.Vector3(0, 1, 0);
  for (const ad of IKI) eller[ad] = { ad, yan: ad === 'sol' ? -1 : 1, var: false, elMi: false, poz: 0, sure: 0, once: 0, yeni: false, halka: 0, // halka: uyandırma ilerlemesi
    nokta: V(), normal: V(), ileri: V(), sirt: V(), bilek: V(), kol: V(), yan_: V(), uc: V(), ucYon: V(), nisan: V(), hiz: V(), surat: 0, itme: 0, uz: 0.4, aci: 0, goreli: V(), sonVar: false, kayip: 9, kapat: 0, sahip: null }; // sahip: bu yumruğu kullanan güç (el açılana dek onundur)
  const cikar = J.bus.on('el:hazirlik', h => { if (h.ad === 'tamam' && eller[h.el]) eller[h.el].halka = h.k; }), cikar2 = J.bus.on('el:hareket', h => { if (h.ad === 'tamam' && eller[h.el]) eller[h.el].halka = 1; });

  function durus(e, A) {
    const k = A.kivrim, o = (k[1] + k[2] + k[3] + k[4]) / 4, az = Math.min(k[1], k[2], k[3], k[4]), cok = Math.max(k[1], k[2], k[3], k[4]), d = (k[2] + k[3] + k[4]) / 3;
    if (e.poz === POZ.yumruk ? o > 0.56 && az > 0.42 : o > 0.69 && az > 0.58) return POZ.yumruk; // gevşek yumruk ~0,72, kulp tutan el ~0,65
    const B = J.el.eklem(e.ad, 'thumb-tip'); let uc = 1; if (B) { a.copy(B); const i = J.el.eklem(e.ad, 'index-finger-tip'); if (i) uc = a.distanceTo(i) / (J.el.olcek?.(e.ad) || 1); } if (uc > 0.05) e.halka = 0; // uyandıktan sonra halka açılınca el yine serbest
    if (uc < 0.045 || e.halka > 0 || O.cimdikte(e.ad)) return POZ.bos; // halka yapan ya da çimdikleyen el ne avuç ne işaret sayılır
    if (e.poz === POZ.isaret ? k[1] < 0.42 && d > 0.48 && k[2] > 0.4 : k[1] < 0.25 && d > 0.62 && Math.min(k[2], k[3], k[4]) > 0.52) return POZ.isaret;
    return (e.poz === POZ.avuc ? o < 0.42 && cok < 0.6 : o < 0.3 && cok < 0.45) ? POZ.avuc : POZ.bos;
  }
  function oku(dt, dur, gdt = dt) {
    for (const ad of IKI) {
      const e = eller[ad], X = J.el, elMi = X?.kaynak?.(ad) === 'el', A = elMi ? O.avuc(ad) : null, I = !elMi ? X?.isinHam?.(ad) : null; e.once = e.poz; e.elMi = elMi; let p = POZ.bos;
      if (dur || !(A || (I && O.el(ad)))) { e.var = false; e.kayip += dt; e.sonVar = false; e.itme = 0; if (e.kayip > 0.3 || dur) { e.poz = POZ.bos; e.sure = 0; e.sahip = null; e.hiz.set(0, 0, 0); e.surat = 0; } e.yeni = e.poz !== e.once; continue; } // kısa takip kaybında (0,3 sn) güç elde kalır
      e.var = true; e.kayip = 0;
      if (A) {
        e.nokta.copy(A.nokta); e.normal.copy(A.normal); e.ileri.copy(A.ileri); p = durus(e, A); const W = X.eklem(ad, 'wrist'); if (W) e.bilek.copy(W);
        const Z = J.zirh?.bilek?.(ad); if (Z) { e.kol.copy(Z.ileri).lerp(e.ileri, 0.35).normalize(); e.sirt.copy(Z.normal); } else { e.kol.copy(e.ileri); e.sirt.copy(e.normal).negate(); }
        const u = X.eklem(ad, 'index-finger-tip'); if (u) { e.uc.copy(u); const q = X.eklem(ad, 'index-finger-phalanx-proximal'); e.ucYon.copy(e.uc).sub(q).normalize(); }
      } else { // kumanda/fare: basılı tutmak = yumruk ya da işaret; gücü kullanan modül hangisi olduğunu bilir
        e.ileri.copy(I.yon); e.nokta.copy(I.baslangic).addScaledVector(I.yon, 0.42).addScaledVector(bas.sag, 0.05); e.nokta.y -= 0.1; e.bilek.copy(e.nokta).addScaledVector(I.yon, -0.09); e.kol.copy(I.yon); a.crossVectors(I.yon, UST).normalize(); e.sirt.crossVectors(a, I.yon).normalize(); e.normal.copy(I.yon); e.uc.copy(I.baslangic).addScaledVector(I.yon, 0.5); e.ucYon.copy(I.yon); p = O.cimdikte(ad) ? POZ.yumruk : POZ.avuc;
      }
      e.sirt.addScaledVector(e.kol, -e.sirt.dot(e.kol)).normalize(); e.yan_.crossVectors(e.kol, e.sirt).normalize();
      // başa göre yer ve hız; kamera görmediği için sıçrayan kare hız üretmez
      ham.copy(e.nokta).sub(bas.konum); if (e.sonVar && ham.distanceTo(e.goreli) < Math.max(0.3, gdt * 9)) { a.copy(ham).sub(e.goreli).divideScalar(Math.max(gdt, 1e-3)); e.hiz.lerp(a, O.yari(gdt, 0.02)); } else e.hiz.set(0, 0, 0); e.goreli.copy(ham); e.sonVar = true; e.surat = e.hiz.length(); e.itme = e.hiz.dot(e.normal); e.uz = ham.length(); e.aci = ham.angleTo(bas.ileri);
      // nişan: omuzdan avuca + elin kendi yönü, hafif yumuşatılmış
      b.copy(bas.konum).addScaledVector(bas.sag, 0.17 * e.yan); b.y -= 0.2; if (A) { if (p === POZ.isaret) { a.copy(e.uc).sub(b).normalize().multiplyScalar(0.5).addScaledVector(e.ucYon, 0.5).normalize(); } else a.copy(e.nokta).sub(b).normalize().multiplyScalar(0.55).addScaledVector(e.normal, 0.45).normalize(); } else a.copy(I.yon); if (e.sure > 0 && p === e.once) e.nisan.lerp(a, O.yari(dt, 0.035)).normalize(); else e.nisan.copy(a);
      if (p === e.poz) { e.sure += dt; } else { e.poz = p; e.sure = 0; } e.yeni = e.poz !== e.once; if (e.poz !== POZ.yumruk) { e.kapat += dt; if (e.kapat > 0.12) e.sahip = null; } else e.kapat = 0;
    }
  }
  return { eller, oku, birak() { cikar(); cikar2(); },
    // avuç ileri, el önde: isin'dekiyle aynı ölçü
    avucIleri: (e, kal) => e.poz === POZ.avuc && e.elMi && e.normal.dot(bas.ileri) > (kal ? 0.42 : 0.6) && e.normal.dot(a.copy(e.goreli).multiplyScalar(1 / (e.uz || 1))) > (kal ? 0.33 : 0.48) && e.uz > 0.24 && e.aci < 0.95,
    // yumruğun/ön kolun öne bakma payı (1 tam ileri, 0 yana ya da yukarı)
    one: e => { a.set(bas.ileri.x, 0, bas.ileri.z); return a.lengthSq() > 1e-4 ? e.kol.dot(a.normalize()) : 0; } };
}
