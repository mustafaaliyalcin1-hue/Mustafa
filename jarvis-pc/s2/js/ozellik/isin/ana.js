// AVUÇ IŞINI: açık avuç ileri bakınca enerji toplanır; dolunca ya da avuç hafifçe itilince ışın çıkar. Serbest hedef ve 60 sn'lik oyun.
// Fare/kumanda: basılı tutunca dolar, dolunca çıkar. Parlama sınırı: iki elde toplam saniyede en çok ~2,7 atış.
import * as THREE from 'three';
import { sesKur, isiklarKur, renkler, Kabuk, Yer } from '../oyun/ortak.js';
import { odaKur } from '../oda.js';
import { hedeflerKur } from './hedef.js';
const V = () => new THREE.Vector3(), IKI = ['sol', 'sag'], DOLUM = 0.45, ARA = 0.37, DINLEN = 0.3, UZAK = 5, YARDIM = 0.13;
// duruş eşikleri (gir / kal): avuç ileri, parmaklar açık, el önde
const GIR = { ileri: 0.62, kiv: 0.3, en: 0.45 }, KAL = { ileri: 0.42, kiv: 0.42, en: 0.6 };

export default function kur(J, O) {
  const { bas } = J, { kis, yari } = O, a = V(), b = V(), c = V(), u = V(), v = V(), oda = odaKur();
  let acikMi = false, S = null, E = null, R = null, yer = null, H = null, kabuk = null, serbest = 0, sonAtis = -9, seri = 0, enSeri = 0, vuran = 0, atis = 0, sonra = 0, dogum = 0, soylendi = false;
  const eller = {}; for (const ad of IKI) eller[ad] = { ad, durus: false, t: 0, k: 0, dinlen: 0, yon: V(), nokta: V(), son: V(), sonVar: false, itme: 0, var: false, hedef: null, uc: V(), ses: null, goster: 0, normal: V() };

  function ac() { if (acikMi) return; acikMi = true; S = sesKur(J); E = isiklarKur(J); R = renkler(J); yer = new Yer(J); oda.sifirla(); oda.ortala(bas.konum.x, bas.konum.z, yer.aci); H = hedeflerKur(J, O, yer, R); for (const ad of IKI) { const e = eller[ad]; e.ses = S.surekli('triangle'); e.k = e.goster = 0; e.durus = e.sonVar = false; } }
  function kapat() { if (!acikMi) return; acikMi = false; kabuk?.birak(); kabuk = null; for (const ad of IKI) { eller[ad].ses?.birak(); eller[ad].ses = eller[ad].hedef = null; } H.birak(); E.birak(); S.birak(); H = E = S = yer = null; serbest = 0; oda.sifirla(); }

  // ---- oyun
  function oyunKur() {
    kabuk?.birak(); H.sil(); serbest = 0; kabuk = new Kabuk(J, O, S, yer, { ad: 'hedef', baslik: 'Hedef vurma', sure: 60, birim: 'puan', ek: () => seri > 1 ? ['KOMBO', '×' + carpan(), true] : ['REKOR', String(kabuk?.rekor || '–')], basla() { H.dogur(0, 6); sonra = 0.7; }, bitti() { H.sil(); }, tekrar: () => setTimeout(() => acikMi && kabuk && basla(), 0), kapat: () => setTimeout(() => { if (!acikMi) return; kapat(); O.efekt('kapa'); O.bitti('isin'); }, 0) }); basla();
  }
  const carpan = () => Math.min(5, 1 + Math.floor(seri / 3));
  function basla() { H.sil(); E.sil(); seri = enSeri = vuran = atis = 0; dogum = 0; kabuk.basla(); }
  function vurdu(h) {
    h.var = false; vuran++; seri++; enSeri = Math.max(enSeri, seri); const p = h.p, t = h.tur, kat = carpan(); if (kabuk?.durum === 'oyna') kabuk.ekle((t ? 25 : 10) * kat); else if (serbest) setTimeout(() => acikMi && serbest && H.say() < serbest && H.dogur(0.15, 99), 700);
    E.halka(p.x, p.y, p.z, null, h.r, h.r * 2.8, 0.45, t ? R.buz : R.amber, 1, 0.003); E.halka(p.x, p.y, p.z, null, h.r * 0.4, h.r * 1.7, 0.35, R.buz, 0.7); E.sac(p.x, p.y, p.z, 20, 1.5, t ? 0.15 : 0.85, { omur: 0.5 }); const f = (t ? 880 : 587) * Math.pow(1.0595, Math.min(seri, 14)); S.ton(f, 0.28, 0.11, { nokta: p }); S.ton(f * 1.5, 0.3, 0.06, { gec: 0.04, nokta: p }); S.hava(2400, 500, 0.16, 0.12, { nokta: p });
  }

  // ---- nişan: en yakın hedefe küçük yardım; yoksa oda yüzeyi
  function nisan(e) {
    let en = YARDIM, s = null; for (const h of H.L) { if (!h.var || h.k < 0.5) continue; a.copy(h.p).sub(e.nokta); const d = a.length(), f = a.angleTo(e.yon) - Math.atan(h.r / d) * 0.6 - (h === e.hedef ? 0.03 : 0); if (f < en) { en = f; s = h; } } e.hedef = s;
    if (s) { e.uc.copy(s.p); e.normal.copy(e.nokta).sub(s.p).normalize(); return; } const y = oda.isin(e.nokta.x, e.nokta.y, e.nokta.z, e.yon.x, e.yon.y, e.yon.z, UZAK); if (y) { e.uc.set(y.x, y.y, y.z); e.normal.set(y.nx, y.ny, y.nz); } else { e.uc.copy(e.nokta).addScaledVector(e.yon, UZAK); e.normal.copy(e.yon).negate(); }
  }
  function ates(e) {
    nisan(e); sonAtis = J.zaman; e.dinlen = DINLEN; e.k = 0; atis++; const p = e.nokta, q = e.uc; E.isin(p.x, p.y, p.z, q, 0.34, R.ana, 0.012); E.halka(p.x, p.y, p.z, e.yon, 0.03, 0.12, 0.35, R.buz, 1, 0.0022); E.sac(p.x, p.y, p.z, 8, 1.1, 0.1, { yon: e.yon, yay: 0.7, omur: 0.25 });
    S.ton(1250, 0.24, 0.13, { f2: 190, nokta: p, tur: 'triangle' }); S.hava(3400, 300, 0.26, 0.17, { nokta: p, q: 0.7 }); S.ton(92, 0.25, 0.16, { f2: 55, nokta: p });
    if (e.hedef) { vurdu(e.hedef); e.hedef = null; } else { E.halka(q.x + e.normal.x * 0.005, q.y + e.normal.y * 0.005, q.z + e.normal.z * 0.005, e.normal, 0.04, 0.26, 0.5, R.ana, 0.9, 0.003); E.halka(q.x + e.normal.x * 0.005, q.y + e.normal.y * 0.005, q.z + e.normal.z * 0.005, e.normal, 0.02, 0.12, 0.35, R.amber, 0.8); E.sac(q.x, q.y, q.z, 14, 1.3, 0.55, { yon: e.normal, yay: 1, omur: 0.45 }); S.hava(900, 250, 0.14, 0.09, { nokta: q }); if (kabuk?.durum === 'oyna') seri = 0; }
  }
  function elAdim(e, dt, dur) {
    const A = O.avuc(e.ad), I = J.el?.isinHam?.(e.ad), elMi = J.el?.kaynak?.(e.ad) === 'el'; e.dinlen = Math.max(0, e.dinlen - dt); let durus = false;
    if (A && !dur) { let kiv = 0, enK = 0; for (let i = 1; i < 5; i++) { kiv += A.kivrim[i] / 4; enK = Math.max(enK, A.kivrim[i]); } a.copy(A.nokta).sub(bas.konum); const uz = a.length(), T = e.durus ? KAL : GIR; u.copy(a).multiplyScalar(1 / uz); // avuç başın baktığı ve elin durduğu yöne mi bakıyor
      durus = A.normal.dot(u) > T.ileri * 0.8 && A.normal.dot(bas.ileri) > T.ileri && kiv < T.kiv && enK < T.en && uz > 0.26 && a.angleTo(bas.ileri) < 0.95 && !O.cimdikte(e.ad);
      b.copy(A.nokta).addScaledVector(A.normal, 0.025); if (e.sonVar) { const w = b.distanceTo(e.nokta) < 0.3 ? v.copy(b).sub(e.nokta).dot(A.normal) / Math.max(dt, 1e-3) : 0; e.itme += (w - e.itme) * yari(dt, 0.025); } else e.itme = 0; e.nokta.copy(b); e.sonVar = true;
      c.copy(bas.konum).addScaledVector(bas.sag, e.ad === 'sag' ? 0.17 : -0.17); c.y -= 0.2; v.copy(e.nokta).sub(c).normalize().multiplyScalar(0.55).addScaledVector(A.normal, 0.45).normalize(); if (e.k > 0) e.yon.lerp(v, yari(dt, 0.035)).normalize(); else e.yon.copy(v); } // yön: omuzdan avuca + avuç normali, hafif yumuşatılmış
    else if (!elMi && I && O.el(e.ad) && !dur) { durus = O.cimdikte(e.ad); e.nokta.copy(I.baslangic).addScaledVector(I.yon, 0.35); e.nokta.y -= 0.06; e.yon.copy(I.baslangic).addScaledVector(I.yon, 3).sub(e.nokta).normalize(); e.itme = 0; } else { e.sonVar = false; e.itme = 0; }
    e.durus = durus; const once = e.k; if (durus && !e.dinlen) e.k = Math.min(1, e.k + dt / DOLUM); else e.k = Math.max(0, e.k - dt * (durus ? 1 : 5)); if (once === 0 && e.k > 0 && durus) S.ton(220, 0.12, 0.05, { nokta: e.nokta });
    e.goster += ((durus ? 1 : 0) - e.goster) * yari(dt, 0.05); e.ses.ayarla(170 + 420 * e.k * e.k, durus && e.k > 0 ? 0.012 + 0.05 * e.k : 0);
    if (e.goster > 0.02 && (A || I)) { nisan(e); ciz(e); } else e.hedef = null;
    if (durus && (e.k >= 1 || (e.k > 0.4 && e.itme > 0.55)) && J.zaman - sonAtis > ARA) ates(e);
  }
  const w1 = V(), w2 = V(), w3 = V();
  function ciz(e) { // avuçtaki halka dolar, içeri akan ışık çizgileri, nişan işareti
    const P = E.P, g = e.goster, k = e.k, n = e.yon; w1.set(n.z, 0, -n.x); if (w1.lengthSq() < 1e-4) w1.set(1, 0, 0); w1.normalize(); w2.crossVectors(n, w1); const r = 0.05;
    P.halka(e.nokta, w1, w2, r, 0.0009, R.ana, 0.45 * g, 0, 6.283, 24, 0.55); if (k > 0.01) P.halka(e.nokta, w2, w1, r, 0.0024, k > 0.85 ? R.amber : R.buz, g, 0, 6.283 * k); P.nokta(e.nokta.x, e.nokta.y, e.nokta.z, 0.016 + 0.03 * k, k > 0.85 ? R.amber : R.buz, g * (0.35 + 0.6 * k), 0);
    const N = J.durum.kalite ? 7 : 3; for (let i = 0; i < N; i++) { const q = (J.zaman * 1.7 + i * 0.618) % 1, f = i * 2.4 + J.zaman * 1.3, R0 = r * (1.9 - 1.6 * q), R1 = R0 + 0.014; w3.copy(w1).multiplyScalar(Math.cos(f)).addScaledVector(w2, Math.sin(f)); a.copy(e.nokta).addScaledVector(w3, R0); b.copy(e.nokta).addScaledVector(w3, R1); P.cizgi(a, b, 0.0008, 0.0005, R.buz, g * k * Math.sin(q * 3.14)); }
    const h = e.hedef, rr = h ? h.r * (1.55 - 0.25 * k) : 0.05 * (1.5 - 0.5 * k), m = e.normal; if (!h) { w1.set(Math.abs(m.y) > 0.9 ? 1 : 0, Math.abs(m.y) > 0.9 ? 0 : 1, 0).cross(m).normalize(); w2.crossVectors(m, w1); a.copy(e.uc).addScaledVector(m, 0.004); } else a.copy(e.uc);
    for (let i = 0; i < 3; i++) P.halka(a, w1, w2, rr, h ? 0.0022 : 0.0017, h ? R.amber : R.buz, g * (h ? 0.95 : 0.6), i * 2.094 + J.zaman * (h ? 1.5 : 0.5), 1.2);
  }
  function tick(dt, t, kare) {
    if (!acikMi) return; const ref = kare && J.ayar.get('odaTani') ? J.isleyici.xr.getReferenceSpace?.() : null; oda.tick(t, bas.konum.x, bas.konum.z, ref ? kare : null, ref); yer.tick(dt); const dur = O.duraklat(), oyna = kabuk?.durum === 'oyna' && !dur; E.basla();
    if (oyna) { dogum += dt; sonra -= dt; const z = Math.min(1, dogum / 45), cok = z < 0.25 ? 2 : z < 0.7 ? 3 : 4; if (sonra <= 0 && H.say() < cok) { H.dogur(z, 5.2 - 1.8 * z); sonra = 0.95 - 0.45 * z; } else if (!H.say()) sonra = Math.min(sonra, 0.25); }
    H.tick(dt, oyna || serbest, h => { if (oyna) { seri = 0; S.ton(260, 0.2, 0.05, { f2: 150, nokta: h.p }); } }); const susan = kabuk && (kabuk.durum === 'son' || kabuk.durum === 'say'); // sonuç ekranında düğmeye uzanan el ateş etmesin
    for (const ad of IKI) elAdim(eller[ad], dt, dur || susan); kabuk?.tick(dt); E.bitir();
  }
  const IPUCU = 'Avucunu ileri aç; dolunca ışın çıkar, istersen hafifçe it.';
  function yap(is) {
    if (is.is === 'kapat') { if (acikMi) O.efekt('kapa'); kapat(); return { soz: '' }; } if (is.is === 'puan') { const r = +J.ayar.get('rekor:hedef', 0) || 0; return { soz: kabuk && kabuk.durum !== 'say' ? `${kabuk.puan} puan${r > kabuk.puan ? `, rekorun ${r}` : ''}.` : r ? `Rekorun ${r} puan.` : 'Henüz oynamadık. Hedef vurma oyunu de, başlayalım.' }; } const ilk = !acikMi; ac(); if (ilk) yer.kur(); const ip = soylendi ? '' : O.tarif(IPUCU, 'Sol tuşu basılı tut; dolunca ışın çıkar.'); soylendi = true;
    if (is.is === 'oyun') { oyunKur(); return { soz: ip }; } if (kabuk && is.is !== 'hedefYok') { kabuk.birak(); kabuk = null; H.sil(); }
    if (is.is === 'hedef') { yer.kur(); serbest = Math.min(HEP, Math.max(3, H.say() + 1)); while (H.say() < serbest) if (!H.dogur(0.15, 99)) break; for (const h of H.L) if (h.var && h.k === 0) { yer.kutup(a, h.az, h.yuk, h.uz); E.halka(a.x, a.y, a.z, null, h.r * 2.4, h.r, 0.4, R.amber); } S.ton(440, 0.25, 0.08, { f2: 880 }); return { soz: ip }; }
    if (is.is === 'hedefYok') { serbest = 0; if (!kabuk) H.sil(); return { soz: '' }; } seri = 0; return { soz: ip };
  }
  const HEP = 5;
  return { yap, kapat, tick, acik: () => acikMi, _: { eller, oda, get H() { return H; }, get kabuk() { return kabuk; }, get atis() { return atis; }, get vuran() { return vuran; } } };
}
