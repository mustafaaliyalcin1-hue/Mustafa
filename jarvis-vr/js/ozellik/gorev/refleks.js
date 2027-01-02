// REFLEKS TESTİ: el orta halkada bekler, rastgele anda bir ped yanar, dokunursun. Ölçülen iki gerçek süre: elin halkadan çıkışı (tepki) ve peda değiş (dokunuş).
// 10 tur. Kolay: tek ped. Orta: 5 ped. Zor: 5 ped + kırmızı tuzak (kıpırdama). Her hata ortalamaya 50 ms ekler; puan düşükse iyidir.
import * as THREE from 'three';
import { Uclar } from '../oyun/ortak.js';
import { loft, koy, birlesik, Suru, TON } from './kalip.js';
const V = () => new THREE.Vector3(), yari = (dt, s) => 1 - Math.pow(0.5, dt / s);
export const ayar = { ad: 'refleks', baslik: 'Refleks testi', birim: 'ms ortalama', kisa: 'ms', az: true, tabY: 0.38, soz: 'Parmağını ortadaki halkada tut, ped yanınca hemen dokun.', ipucu: ['Parmağını halkada tut, yanan peda hemen dokun. 10 tur.', 'Zorda kırmızı yanarsa kıpırdama. Her hata 50 ms ekler.'] };
const TUR = 10, CEZA = 50, EV = [0, -0.26, 0.38], EVR = 0.055, CIK = 0.085, PR = 0.056, SURE = 2.5, YERLER = [[0, -0.02, 0.48], [-0.165, -0.07, 0.46], [0.165, -0.07, 0.46], [-0.235, -0.225, 0.42], [0.235, -0.225, 0.42]];
const { govde: G, acik: AC, koyu: K } = TON;
// altıgene yakın pahlı ped: dış çerçeve, koyu oluk, parlayan göbek. Yüzü +z
const pedKalip = () => { const r = [Math.PI / 2, 0, 0]; return birlesik([koy(loft([[-0.3, 0.72, 0.72, 0.3, K], [-0.12, 1, 1, 0.42, G], [0.06, 1, 1, 0.42, AC], [0.16, 0.86, 0.86, 0.36]], { ust: K }), { r }), koy(loft([[0.15, 0.7, 0.7, 0.29, TON.amber], [0.24, 0.62, 0.62, 0.26]], { ust: TON.amber }), { r }), koy(loft([[0.235, 0.34, 0.34, 0.14, K], [0.26, 0.3, 0.3, 0.125]], { ust: K }), { r }), ...[0, 1, 2, 3].map(i => koy(loft([[0, 0.05, 0.16, 0.02, TON.amber], [0.02, 0.04, 0.14, 0.02]], { ust: TON.amber }), { p: [Math.cos(i * 1.571 + 0.785) * 0.93, Math.sin(i * 1.571 + 0.785) * 0.93, 0.07], r: [Math.PI / 2, i * 1.571 + 0.785, 0] }))]); };

export default function kur({ J, O, S, E, R, yer, eller, kabuk }) {
  const suru = new Suru(J, pedKalip(), 5, { ad: 'pedler' }), uclar = new Uclar(J, O), ev = V(), a = V(), b = V(), w1 = V(), w2 = V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), EGIM = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0);
  const P = YERLER.map((y, i) => ({ i, y, p: V(), isik: 0, hedef: 0, flas: 0, kirmizi: false, gor: 0, q: new THREE.Quaternion() }));
  let zor = 'orta', hal = 'ev', bekle = 0, t0 = 0, tCik = 0, kim = null, hedef = null, sonuc = [], hata = 0, hataT = 0, sonMs = 0, sonPed = -1, mesaj = '', dolu = 0, tuzak = false, evde = null, cikan = null;
  const simdi = () => performance.now();
  const say = () => zor === 'kolay' ? 1 : 5, ort = () => sonuc.length ? Math.round(sonuc.reduce((t, x) => t + x.ms, 0) / sonuc.length + hata * CEZA) : 0;
  let tuzakT = []; const r3 = k => k + Math.floor(Math.random() * 3); // zorda üç tuzak: baş, orta, son
  function sifirla(z) { zor = z; tuzakT = z === 'zor' ? [r3(1), r3(4), r3(7)] : []; hal = 'ev'; sonuc = []; hata = sonMs = 0; hedef = null; kim = null; sonPed = -1; dolu = 0; tuzak = false; for (const p of P) { p.hedef = p.flas = 0; p.kirmizi = false; } }
  function yeniTur() { hal = 'ev'; dolu = 0; hedef = null; tuzak = false; for (const p of P) { p.hedef = 0; } if (sonuc.length >= TUR) kabuk.bitir(); }
  function yak() { const n = say(); let i = 0; if (n > 1) do i = Math.floor(Math.random() * n); while (i === sonPed); sonPed = i; hedef = P[i]; tuzak = zor === 'zor' && tuzakT.length > 0 && sonuc.length >= tuzakT[0]; if (tuzak) tuzakT.shift(); hedef.kirmizi = tuzak; hedef.hedef = hedef.isik = 1; hedef.flas = 0.8; t0 = simdi(); tCik = 0; hal = 'yandi'; if (!tuzak) S.ton(1175, 0.09, 0.1, { nokta: hedef.p }); }
  function yanlis(soz) { hata++; kabuk.duyur(soz, `+${CEZA} ms`, 1, 'uyari'); S.ton(196, 0.3, 0.12, { f2: 130, tur: 'triangle' }); hal = 'dinlen'; bekle = 1.1; if (hedef) hedef.hedef = 0; }
  function dokun(p, u) {
    const t = simdi() - t0; p.flas = 1; E.halka(p.p.x, p.p.y, p.p.z, a.copy(J.bas.konum).sub(p.p), PR, PR * 2.6, 0.4, R.onay, 1, 0.003); E.sac(p.p.x, p.p.y, p.p.z, 14, 0.9, 0.1, { omur: 0.4 }); if (u) J.zirh?.parla?.(u, 0.8);
    sonMs = Math.round(t); sonuc.push({ ms: t, tepki: tCik ? tCik - t0 : 0 }); kabuk.puan = ort(); kabuk.parla = 1; const k = Math.max(0, 1 - t / 900); S.ton(520 + 700 * k, 0.22, 0.13, { f2: 780 + 900 * k, nokta: p.p }); S.vurus(170, 0.15, p.p, 0.9); kabuk.duyur(`${sonMs} ms`, '', 0.95, t < 450 ? 'onay' : 'yazi'); p.hedef = 0; hal = 'dinlen'; bekle = 1;
  }
  function tick(dt, oynuyor) {
    uclar.tick(); yer.nokta(ev, ...EV); const n = say(), goster = kabuk.durum === 'say' || kabuk.durum === 'oyna'; let fare = null; for (const h of eller.L) if (h.var && h.tur !== 'el') fare = h;
    evde = null; for (const u of uclar.L) if (u.var && u.e === 'index-finger-tip' && u.p.distanceTo(ev) < EVR) { evde = u.el; break; }
    if (oynuyor) {
      if (hal === 'ev') { if (evde || fare) { dolu += dt; kim = evde || fare.ad; if (dolu > 0.35) { hal = 'bekle'; bekle = 0.9 + Math.random() * 2.1; } } else dolu = Math.max(0, dolu - dt * 3); }
      else if (hal === 'bekle') { bekle -= dt; const u = fare ? null : uclar.L.find(u => u.el === kim && u.e === 'index-finger-tip'); if (!fare && !u.var) { hal = 'ev'; dolu = 0; } else if (u && u.p.distanceTo(ev) > CIK) yanlis('ERKEN'); else if (bekle <= 0) yak(); }
      else if (hal === 'yandi') { const t = simdi() - t0, u = fare ? null : uclar.L.find(u => u.el === kim && u.e === 'index-finger-tip'); if (!tCik && u?.var && u.p.distanceTo(ev) > CIK) { tCik = simdi(); if (tuzak) { yanlis('TUZAK'); hedef.kirmizi = true; } }
        if (hal === 'yandi') { if (tuzak && t > 1100) { kabuk.duyur('DOĞRU', 'Kıpırdamadın', 0.9, 'onay'); S.ton(784, 0.25, 0.09); hedef.hedef = 0; hal = 'dinlen'; bekle = 0.8; } else for (let i = 0; i < n; i++) { const p = P[i]; let d = null; if (fare) d = fare.tik && eller.isinda(fare, p.p, PR * 1.2) ? { el: fare.ad } : null; else d = uclar.degen(p.p.x, p.p.y, p.p.z, PR + 0.008); if (!d) continue; if (p === hedef && !tuzak) dokun(p, d.el); else if (tuzak || fare || t > 120) { if (p !== hedef || tuzak) yanlis(tuzak ? 'TUZAK' : 'YANLIŞ PED'); } break; }
          if (hal === 'yandi' && !tuzak && t > SURE * 1000) yanlis('GEÇ KALDIN'); } }
      else if (hal === 'dinlen') { bekle -= dt; if (bekle <= 0) yeniTur(); }
    }
    // pedler
    suru.basla(); for (const p of P) { const var_ = goster && p.i < n; p.gor += ((var_ ? 1 : 0) - p.gor) * yari(dt, 0.09); if (p.gor < 0.01) continue; yer.nokta(p.p, ...p.y); a.copy(J.bas.konum).sub(p.p); a.y += 0.12; a.normalize(); w1.set(a.z, 0, -a.x).normalize(); w2.crossVectors(a, w1); m4.makeBasis(w1, w2, a); q.setFromRotationMatrix(m4); p.q.copy(q);
      p.isik += (p.hedef - p.isik) * yari(dt, 0.05); p.flas = Math.max(0, p.flas - dt * 4); suru.ekle(p.p, PR * (1 + p.flas * 0.06), q, 0.12 + p.isik * 0.88, p.gor, 0, p.isik * 0.12 + p.flas * 0.5, p.kirmizi && p.isik > 0.02 ? R.uyari : p.isik > 0.02 ? R.onay : R.buz, 0);
      if (p.isik > 0.03) { const c = p.kirmizi ? R.uyari : R.onay; b.copy(p.p).addScaledVector(a, 0.016); E.P.nokta(b.x, b.y, b.z, PR * 1.9, c, 0.75 * p.isik, 0); E.P.halka(b, w1, w2, PR * 1.28, 0.003, c, p.isik); if (p.kirmizi) { const s = PR * 0.5; for (const k of [-1, 1]) { ev2.copy(b).addScaledVector(w1, -s).addScaledVector(w2, -s * k); ev3.copy(b).addScaledVector(w1, s).addScaledVector(w2, s * k); E.P.cizgi(ev2, ev3, 0.004, 0.004, c, p.isik); } } } }
    suru.bitir();
    if (goster) { a.copy(J.bas.konum).sub(ev).normalize(); w1.set(a.z, 0, -a.x).normalize(); w2.crossVectors(a, w1); const ic = evde || (fare && hal !== 'ev'), c = hal === 'ev' && !ic ? R.amber : R.buz, nab = hal === 'ev' && !ic ? 0.6 + 0.4 * Math.sin(J.zaman * 4) : 0.9; E.P.halka(ev, w1, w2, EVR, 0.0022, c, nab); E.P.halka(ev, w1, w2, EVR * 0.62, 0.0011, c, 0.5, J.zaman * 0.8, 6.283, 8, 0.5); if (hal === 'ev' && dolu > 0) E.P.halka(ev, w2, w1, EVR * 0.82, 0.003, R.buz, 1, 0, 6.283 * Math.min(1, dolu / 0.35)); if (hal === 'bekle') E.P.nokta(ev.x, ev.y, ev.z, 0.012, R.buz, 0.9, 1);
      if (hal === 'ev' && !ic && oynuyor) for (let i = 0; i < 3; i++) { const k = (J.zaman * 0.9 + i / 3) % 1; E.P.halka(ev, w1, w2, EVR * (2 - k), 0.0012, R.amber, 0.5 * k * (1 - k) * 4); } }
  }
  const ev2 = V(), ev3 = V();
  return { sifirla, basla() { yeniTur(); }, tick, tablo: () => [['TUR', `${Math.min(TUR, sonuc.length + 1)}/${TUR}`], ['ORTALAMA ms', sonuc.length ? ort() : '–'], hata ? ['HATA', hata, true] : ['EN İYİ ms', sonuc.length ? Math.round(Math.min(...sonuc.map(x => x.ms))) : '–']],
    ozet() { const o = ort(), T = sonuc.filter(x => x.tepki > 0), tp = T.length ? Math.round(T.reduce((t, x) => t + x.tepki, 0) / T.length) : 0, iyi = Math.round(Math.min(...sonuc.map(x => x.ms))), enC = Math.max(...sonuc.map(x => x.ms)), D = sonuc.map(x => x.ms);
      return { puan: o, soz: `Ortalaman ${o} milisaniye${hata ? `, ${hata} hata dahil` : ''}.`, satir: [['En hızlı', `${iyi} ms`], ...(tp ? [['El kalkışı', `${tp} ms`]] : [['Tur', String(sonuc.length)]]), ['Hata', String(hata), hata > 0]],
        cubuk(x, X, Y, g, h) { const w = g / TUR; D.forEach((m, i) => { const b = h * 0.82 * m / enC; x.fillStyle = Math.round(m) === iyi ? J.tema.amber : J.tema.ana; x.fillRect(X + i * w + w * 0.14, Y + h * 0.9 - b, w * 0.72, b); }); x.fillStyle = 'rgba(143,233,255,.45)'; x.fillRect(X, Y + h * 0.9, g, 2); } }; },
    bitti() { for (const p of P) p.hedef = 0; }, tema(t) { suru.tema(t); }, birak() { suru.birak(); }, _: { P, ev, suru, get hal() { return hal; }, get hedef() { return hedef; }, get tuzak() { return tuzak; }, get sonuc() { return sonuc; }, get hata() { return hata; } } };
}
