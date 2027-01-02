// ODADA HAVA: yağmur, kar (avuçta birikir), sis, güneş, fırtına. Elleri kullanmaz; yalnız kar yağarken açık avucu okur.
// Gerçek hava: HUD'un zaten çektiği bilgi (J.hava: {simge, ad, derece, gece, zaman}). Burası hiçbir yere istek atmaz; bilgi yoksa dürüstçe sorar.
import * as THREE from 'three';
import { havaYap } from './gorunum.js';
import { havaSesi } from './ses.js';
const IKI = ['sol', 'sag'], uyu = ms => new Promise(c => setTimeout(c, ms)), V = () => new THREE.Vector3();
// tur: tane türü, mik: tane oranı, zem: [halka, örtü, leke], sis, bulut, kara (bulut koyuluğu), ruz: rüzgâr (m/sn), ses: [yağmur, rüzgâr]
const HAL = {
  yagmur: { tur: 0, mik: 0.66, zem: [1, 0, 0], sis: 0, bulut: 0.8, kara: 0.55, ruz: 0.35, ses: [0.8, 0.12], soz: 'Yağmur başladı.' }, kar: { tur: 1, mik: 0.9, zem: [0, 1, 0], sis: 0, bulut: 0.55, kara: 0.15, ruz: 0.14, ses: [0, 0.16], soz: 'Kar yağıyor. Avucunu aç, biriksin.' },
  sis: { tur: 2, mik: 0, zem: [0, 0, 0], sis: 1, bulut: 0, kara: 0, ruz: 0.05, ses: [0, 0.10], soz: 'Sis çöktü.' }, gunes: { tur: 2, mik: 0.20, zem: [0, 0, 1], sis: 0, bulut: 0, kara: 0, ruz: 0.03, ses: [0, 0], gunes: 1, soz: 'Güneş açtı.' },
  parcali: { tur: 2, mik: 0.14, zem: [0, 0, 0.8], sis: 0, bulut: 0.5, kara: 0, ruz: 0.08, ses: [0, 0.06], gunes: 1, soz: '' }, bulut: { tur: 2, mik: 0, zem: [0, 0, 0], sis: 0, bulut: 1, kara: 0.3, ruz: 0.1, ses: [0, 0.08], soz: 'Bulutlar toplandı.' },
  firtina: { tur: 0, mik: 1, zem: [1, 0, 0], sis: 0, bulut: 1, kara: 1, ruz: 1.7, ses: [1, 0.9], simsek: true, soz: 'Fırtına geldi.' }, yildiz: { tur: 3, mik: 0.16, zem: [0, 0, 0], sis: 0, bulut: 0, kara: 0, ruz: 0, ses: [0, 0], soz: 'Yıldızlar çıktı.' },
};
export default function kur(J, O) {
  const { bas, bus, kok } = J, a = V(), b = V(), c = V(), birik = [0, 0]; let g = null, ses = null, hal = null, H = null, gidis = 0, guc = 1, gucH = 1, mik = 0, tur = 0, cizim = 0, no = 0, soruyor = 0, sessiz = false, sesZ = 0, simT = 0, simS = 9, gur = -1, gunes = 0, onay = 1, avucSes = [0, 0];
  const acik = () => !!hal || soruyor > 0, zarf = t => t < 0.22 ? t / 0.22 : Math.exp(-(t - 0.22) * 2.1); // şimşek: 0,22 sn'de yükselir, yavaş söner; art arda parlamaz
  let konusma = false, dinleme = false; const dinle = [];
  function ac(ad, k = 1) {
    if (!g) { g = havaYap(); kok.dunya.add(g.grup); cizim = 0; g.tane.onAfterRender = () => { cizim++; }; mik = 0; gunes = 0; birik[0] = birik[1] = 0; g.u.uZem.value.set(0, 0, 0, 0); ses = null; try { ses = havaSesi(J); } catch (h) { J.hataYaz('hava sesi', h); } dinle.push(bus.on('konus:basladi', () => { konusma = true; }), bus.on('konus:bitti', () => { konusma = false; }), bus.on('kulak:basladi', () => { dinleme = true; }), bus.on('kulak:bitti', () => { dinleme = false; })); konusma = J.durum.jarvis === 'konusuyor'; dinleme = false; yonBul(); }
    gidis = 0; soruyor = 0; hal = ad; H = HAL[ad]; gucH = k; simS = 2.2; simT = 0; gur = -1; ses?.ana(sessiz ? 0 : 1, 0.8); sesZ = 0; bus.emit('efekt', { ad: 'ac', guc: 0.5 });
  }
  const yon = V(); function yonBul() { yon.set(bas.ileri.x, 0, bas.ileri.z); if (yon.lengthSq() < 1e-4) yon.set(0, 0, -1); yon.normalize(); }
  function kapat() { soruyor = 0; if (!hal) return; hal = null; no++; gidis = 0.001; ses?.ana(0, 0.35); }
  function temizle() { gidis = 0; g?.birak(); g = null; H = null; ses?.birak(); ses = null; for (const f of dinle.splice(0)) f(); }
  const dr = (x, h, k) => x + (h - x) * k;

  function adim(dt) {
    const u = g.u, i = g.iu; u.uT.value = (u.uT.value + dt) % 3600; if (gidis) { gidis += dt / 1.6; if (gidis >= 1) { temizle(); return; } }
    onay = dr(onay, O.duraklat() ? 0.12 : 1, O.yari(dt, 0.1)); u.uAlfa.value = (gidis ? 1 - gidis : 1) * onay; const k = O.yari(dt, 0.55), y = O.yari(dt, 0.25), n = J.durum.kalite ? 1 : 0.45; guc = dr(guc, gucH, k); u.uGuc.value = guc; u.uBas.value.copy(bas.konum);
    // tür değişirken taneler önce seyrelir, sonra yenisi yağar
    const hedef = tur === H.tur ? Math.min(1, H.mik * (H.tur === 3 || H.tur === 2 ? 1 : guc)) * n : 0; mik += O.kis(hedef - mik, -dt * 1.6, dt * (H.tur === 0 ? 0.55 : 0.4)); if (tur !== H.tur && mik <= 0.001) tur = H.tur; u.uTur.value = tur; u.uMik.value = mik; g.tane.visible = mik > 0 || birik[0] + birik[1] > 0.01;
    u.uRuz.value.set(yon.z, 0, -yon.x).multiplyScalar(H.ruz * (0.8 + 0.2 * Math.sin(u.uT.value * 0.37)) * (H.simsek ? guc : 1)); const Z = u.uZem.value; Z.x = dr(Z.x, H.zem[0], k); Z.y = H.zem[1] ? Math.min(0.85, Z.y + dt / 75 * guc) : Math.max(0, Z.y - dt / 5); Z.z = dr(Z.z, H.zem[2], k); g.zemin.visible = Z.x > 0.01 || Z.y > 0.01 || Z.z > 0.01;
    u.uSis.value = dr(u.uSis.value, H.sis * Math.min(1.5, guc), k); u.uBulut.value = dr(u.uBulut.value, H.bulut, k); u.uKara.value = dr(u.uKara.value, H.kara, k); g.bulut.visible = u.uSis.value > 0.01 || u.uBulut.value > 0.01;
    // ---- güneş ve şimşek aynı levhayı kullanır (ikisi birlikte olmaz)
    gunes = dr(gunes, H.gunes ? 1 : 0, y); let par = 0;
    if (gunes > 0.01) { i.uTip.value = 0; i.uM.value.copy(bas.konum).setY(0).addScaledVector(yon, 2.5).addScaledVector(c.set(-yon.z, 0, yon.x), 0.75); i.uM.value.y = 1.35 + 0.95 * gunes; i.uB.value.set(2.1, 2.1); i.uK.value = gunes; }
    else if (H.simsek || simT > 0) {
      if (simT > 0) { simT += dt; par = zarf(simT - dt); if (simT > 2.6) simT = 0; } else if (H.simsek && (simS -= dt) < 0) { simS = 6 + Math.random() * 7; simT = dt; const s = (Math.random() - 0.5) * 1.5; i.uToh.value = Math.random() * 90; a.copy(yon).applyAxisAngle(O.YUK, s).multiplyScalar(3.4).add(bas.konum); i.uM.value.set(a.x, 1.45, a.z); i.uB.value.set(2.0, 2.2); u.uParlaYer.value.set(a.x, 2.5, a.z); gur = 0.9 + Math.random() * 1.2; }
      i.uTip.value = 1; i.uK.value = par * 0.9; } else i.uK.value = 0;
    u.uParla.value = par * 0.85; g.isik.visible = i.uK.value > 0.01; if (gur > 0 && (gur -= dt) <= 0) { gur = -1; if (!sessiz) ses?.gurle(0.7 + Math.random() * 0.4); }
    // ---- avuçta kar: avuç yukarı ve açıkken birikir, yumrukta ya da ters dönünce dökülür, kar dinince erir
    for (let e = 0; e < 2; e++) { const A = H.tur === 1 || birik[e] > 0.01 ? O.avuc(IKI[e]) : null; if (!A) { birik[e] = Math.max(0, birik[e] - dt / 0.5); continue; }
      const kv = (A.kivrim[1] + A.kivrim[2] + A.kivrim[3] + A.kivrim[4]) / 4, tut = A.normal.y > 0.62 && kv < 0.55; if (tut && hal === 'kar') birik[e] = Math.min(1, birik[e] + dt / 8 * guc); else birik[e] = Math.max(0, birik[e] - dt / (tut ? 3.5 : 0.45));
      if (birik[e] > 0) { const m = u.uAvuc.value[e]; a.copy(A.normal).normalize(); b.copy(A.ileri).addScaledVector(a, -A.ileri.dot(a)).normalize(); c.crossVectors(a, b); m.makeBasis(c, a, b).setPosition(A.nokta.x + a.x * 0.016, A.nokta.y + a.y * 0.016, A.nokta.z + a.z * 0.016); }
      if (birik[e] >= 1 && !avucSes[e]) { avucSes[e] = 1; O.efekt('ustunde', A.nokta, 0.5); } else if (birik[e] < 0.5) avucSes[e] = 0; }
    u.uBirik.value.set(birik[0], birik[1]);
    if ((sesZ -= dt) < 0 && ses && !gidis) { sesZ = 0.25; const kis = konusma || dinleme || onay < 0.6 ? 0.25 : 1; ses.duzey(Math.min(1.2, H.ses[0] * guc) * kis, Math.min(1.2, H.ses[1] * guc) * kis); }
  }

  const soz = s => ({ soz: s }); async function gorunene(ben) { const z = performance.now(), ilk = cizim; while (performance.now() - z < 7000) { await uyu(80); if (ben !== no || !hal) return false; const var_ = H.mik ? tur === H.tur && mik > 0.05 && cizim > ilk + 2 : (g.u.uSis.value + g.u.uBulut.value) > 0.25; if (var_) return true; } return false; }
  async function yap(is) {
    if (is.is === 'kapat') { kapat(); return soz(''); } const ben = ++no;
    if (is.is === 'guc') { gucH = O.kis(gucH * is.k, 0.3, 1.7); return soz(hal ? '' : 'Önce yağmur mu, kar mı, söyle.'); }
    if (is.is === 'ses') { sessiz = !is.ac; ses?.ana(sessiz ? 0 : 1, 0.3); return soz(''); }
    if (is.is === 'gercek') {
      const h = J.hava; if (!h?.simge || (h.zaman && Date.now() - h.zaman > 3 * 3600e3)) { if (!hal) { soruyor = 25; } return soz('Dışarının havasını şu an bilmiyorum Mali. Yağmur mu, kar mı, sis mi, güneş mi olsun?'); }
      const ad = h.simge === 'acik' ? h.gece ? 'yildiz' : 'gunes' : h.simge === 'parcali' ? h.gece ? 'bulut' : 'parcali' : h.simge in HAL ? h.simge : 'bulut', k = /hafif|çise/i.test(h.ad || '') ? 0.5 : /sağanak/i.test(h.ad || '') ? 1.3 : 1; ac(ad, k); const d = String(h.derece ?? '').replace(/^[−-]/, 'eksi ');
      return soz(await gorunene(ben) ? `Elazığ’da hava ${String(h.ad || '').toLocaleLowerCase('tr-TR')}${d ? `, ${d} derece` : ''}. Odana getirdim.` : ''); }
    ac(is.tur, is.guc || 1); return soz(await gorunene(ben) ? J.kameraEl?.acik ? HAL[is.tur].soz : HAL[is.tur].soz.split('. ')[0].replace(/\.?$/, '.') : '');
  }
  return { yap, acik, kapat, tick(dt) { if (soruyor > 0 && !O.duraklat() && J.durum.jarvis === 'bos' && (soruyor -= dt) <= 0) { soruyor = 0; if (!hal) O.bitti('hava'); } if (g) adim(dt); }, _: { get g() { return g; }, get hal() { return hal; }, get mik() { return mik; }, get guc() { return guc; }, get ses() { return ses; }, birik, HAL } };
}
