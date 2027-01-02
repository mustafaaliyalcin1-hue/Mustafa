// ÇEKİM GÜCÜ: avucunu bir modele, panele ya da küpe uzat, yumruğunu sık: uçup avucunun önüne gelir, elinle gezer. Elini açınca orada kalır, savurursan gider. Açık avucu hızla itersen önündekiler uzaklaşır.
import * as THREE from 'three';
import { POZ } from './eller.js';
const V = () => new THREE.Vector3(), IKI = ['sol', 'sag'], KONI = 0.24, IT_KONI = 0.42, BEKLET = 0.45, IT_HIZ = 0.85;

export default function kur(J, O, C) {
  const { bas } = J, { kis, yari } = O, { E, S, G, R, K, H, oda } = C, a = V(), b = V(), c = V(), w1 = V(), w2 = V(), w3 = V();
  const el = {}; for (const ad of IKI) el[ad] = { hal: 0, tur: '', n: null, t: 0, ara: 0, son: 0, hedef: V(), ses: S.surekli('sine'), goster: 0, sonIt: -9, p: V(), yakin: 0.3 }; // hal: 0 boş, 1 nişan, 2 geliyor, 3 elde
  const gezen = Array.from({ length: 5 }, () => ({ tur: '', n: null, v: V(), var: false })), dalga = Array.from({ length: 3 }, () => ({ t: 9, o: V(), y: V() })), gelen = { tur: '', n: null, var: false, t: 0, h: V() }; let sd = 0, cekilen = 0, itilen = 0;

  // ---- çekilebilen şeyler: 3B modeller, paneller, talim küpleri
  const yer = (tur, n) => tur === 'kup' ? n.p : n.konum, yar = (tur, n) => tur === 'kup' ? 0.1 : tur === 'model' ? Math.min(0.5, n.enUzun * n.olcek * 0.5) : Math.min(0.5, n.gen * n.taban * n.olcek / 2000);
  const gecerli = (tur, n) => tur === 'kup' ? n.var : tur === 'model' ? !!n.gor && !n.gercek && !!J.model?._liste?.includes(n) && J.model._eller?.sol?.m !== n && J.model._eller?.sag?.m !== n : tur === 'panel' ? J.panel?._acik?.get(n.id) === n && !n.onay && n.alfa > 0.4 && !n.tut.size : false;
  const baska = (e, n) => el.sol.n === n && e !== el.sol && el.sol.hal > 1 || el.sag.n === n && e !== el.sag && el.sag.hal > 1;
  let en = 0, enT = '', enN = null; function bak(tur, n, o, y, ek) { if (!gecerli(tur, n)) return; a.copy(yer(tur, n)).sub(o); const d = a.length(); if (d < 0.12 || d > 6) return; const f = a.angleTo(y) - Math.atan(yar(tur, n) / d) * 0.7 - (ek === n ? 0.06 : 0); if (f < en) { en = f; enT = tur; enN = n; } }
  function ara(o, y, koni, ek) { en = koni; enN = null; enT = ''; for (const n of J.model?._liste || []) bak('model', n, o, y, ek); if (J.panel?._acik) for (const n of J.panel._acik.values()) bak('panel', n, o, y, ek); for (const n of K.L) bak('kup', n, o, y, ek); return enN; }
  const efekt = (ad, n, g) => J.bus.emit('efekt', { ad, nokta: n.clone(), guc: g });

  function koy(tur, n, p) { if (tur === 'kup') { n.p.copy(p); n.v.set(0, 0, 0); n.ev.copy(p); n.evVar = true; } else { n.konum.copy(p); n.hiz?.set?.(0, 0, 0); } }
  function gezdir(tur, n, v) { if (tur === 'kup') { n.tut = false; n.v.copy(v); n.serbest = v.length() > 0.5; if (!n.serbest) K.yerles(n); return; } let g = gezen.find(x => x.var && x.n === n) || gezen.find(x => !x.var); if (!g) return; g.var = true; g.tur = tur; g.n = n; g.v.copy(v); }
  function birak(e, h, sert) { if (e.hal < 2 || !e.n) { e.hal = 0; e.n = null; return; } const { tur, n } = e; e.hal = 0; e.n = null; if (tur === 'kup') n.tut = false; if (!gecerli(tur, n)) return; a.set(0, 0, 0); if (!sert && h.surat > 0.9) { a.copy(h.hiz).multiplyScalar(1.5); if (a.length() > 4.5) a.setLength(4.5); S.hava(500, 1500, 0.25, 0.1, { nokta: h.nokta }); } gezdir(tur, n, a); S.ton(392, 0.18, 0.07, { f2: 294, nokta: yer(tur, n) }); J.zirh?.parla?.(h.ad, 0.5); }
  function cek(e, h) { e.hal = 2; e.t = 0; h.sahip = 'cekim'; cekilen++; if (e.tur === 'kup') { e.n.tut = true; e.n.serbest = false; e.n.w.multiplyScalar(0.4); } else for (const g of gezen) if (g.n === e.n) g.var = false; if (gelen.n === e.n) gelen.var = false; e.ara = yer(e.tur, e.n).distanceTo(h.nokta); G.cal('it', 0.28, h.nokta, 1.35); S.ton(180, 0.5, 0.1, { f2: 520, tur: 'triangle', nokta: yer(e.tur, e.n) }); J.zirh?.parla?.(h.ad, 1); E.halka(h.nokta.x, h.nokta.y, h.nokta.z, h.nisan, 0.14, 0.03, 0.35, R.amber, 1, 0.002); }
  function it(e, h) {
    e.sonIt = J.zaman; h.sahip = null; const o = h.nokta, y = h.nisan, d = dalga[sd++ % 3]; d.t = 0; d.o.copy(o); d.y.copy(y); G.cal('it', 0.6, o); J.zirh?.parla?.(h.ad, 1); E.sac(o.x, o.y, o.z, 14, 2.2, 0.1, { yon: y, yay: 0.55, omur: 0.35 }); let k = 0;
    const vur = (tur, n) => { if (!gecerli(tur, n) || baska(e, n)) return; a.copy(yer(tur, n)).sub(o); const u = a.length(); if (u > 4.5 || a.angleTo(y) - Math.atan(yar(tur, n) / Math.max(0.1, u)) > IT_KONI) return; b.copy(a).divideScalar(u || 1).lerp(y, 0.5); b.y += 0.05; b.normalize().multiplyScalar(kis(h.itme * 1.9, 2, 4.2) * (tur === 'panel' ? 0.75 : 1)); gezdir(tur, n, b); if (tur === 'kup') n.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(9); k++; };
    for (const n of J.model?._liste || []) vur('model', n); if (J.panel?._acik) for (const n of J.panel._acik.values()) vur('panel', n); for (const n of K.L) vur('kup', n); itilen += k; e.hal = 0; e.n = null;
  }

  function elAdim(ad, h, dt) {
    const e = el[ad]; e.t += dt; const ileri = H.avucIleri(h, e.hal === 1), basili = !h.elMi && h.poz === POZ.yumruk; let f0 = 0, g0 = 0;
    if (e.hal >= 2) {
      const tutar = h.poz === POZ.yumruk && h.sahip === 'cekim'; e.ara2 = tutar ? 0 : (e.ara2 || 0) + dt; if (!gecerli(e.tur, e.n)) { if (e.tur === 'kup') e.n.tut = false; e.hal = 0; e.n = null; } else if (e.ara2 > 0.08) { if (h.sahip === 'cekim') h.sahip = null; birak(e, h, !h.var); }
      else if (h.var) { // avucun önünde, göze biraz dışa doğru asılı durur; önce yavaş kopar, sonra hızla gelip yumuşakça oturur
        const r = yar(e.tur, e.n); a.copy(h.goreli).normalize(); if (h.elMi) a.multiplyScalar(0.55).addScaledVector(h.ileri, 0.25); e.hedef.copy(h.nokta).addScaledVector(a.normalize(), (e.tur === 'panel' ? 0.24 : r + 0.1) + (h.elMi ? 0 : 0.35)); e.hedef.y += 0.02; c.copy(e.hedef).sub(bas.konum); const enAz = e.tur === 'panel' ? 0.55 : r * 0.9 + 0.32; if (c.length() < enAz) e.hedef.copy(bas.konum).addScaledVector(c.normalize(), enAz);
        const p = yer(e.tur, e.n), u = p.distanceTo(e.hedef); if (e.hal === 2) { const s = 0.42 * Math.exp(-e.t * 5) + 0.045; b.copy(p).lerp(e.hedef, yari(dt, s)); koy(e.tur, e.n, b); if (u < 0.07) { e.hal = 3; G.cal('kap', 0.5, p); E.halka(p.x, p.y, p.z, null, r + 0.02, r + 0.1, 0.35, R.buz, 0.8); J.zirh?.parla?.(ad, 0.9); } } else { b.copy(p).lerp(e.hedef, yari(dt, 0.028)); koy(e.tur, e.n, b); }
        if (e.tur === 'kup') e.n.secH = 1; f0 = e.hal === 2 ? 150 + 260 * Math.min(1, e.t * 1.6) : 128; g0 = e.hal === 2 ? 0.07 : 0.022; J.zirh?.parla?.(ad, e.hal === 2 ? 0.9 : 0.55); }
    } else {
      if (ileri || (!h.elMi && h.var && h.poz === POZ.avuc)) { const n = ara(h.nokta, h.nisan, KONI, e.n); if (n && baska(e, n)) enN = null; if (enN) { if (enN !== e.n) S.ton(660, 0.07, 0.035, { nokta: h.nokta }); e.hal = 1; e.tur = enT; e.n = enN; e.son = J.zaman; } else { e.hal = 0; e.n = null; }
        if (h.elMi && h.itme > IT_HIZ && h.sure > 0.12 && J.zaman - e.sonIt > 0.55) it(e, h); else if (e.hal === 1) { f0 = 104; g0 = 0.016; } }
      else if (e.hal === 1 && (J.zaman - e.son > BEKLET || !gecerli(e.tur, e.n))) { e.hal = 0; e.n = null; }
      if (e.hal === 1 && h.poz === POZ.yumruk && (!h.sahip || h.sahip === 'cekim') && J.zaman - e.sonIt > 0.4) cek(e, h); else if (e.hal === 1 && basili) cek(e, h);
    }
    e.ses.ayarla(f0 || 100, g0); e.goster += ((e.hal ? 1 : 0) - e.goster) * yari(dt, 0.05); if (e.hal) ciz(e, h);
  }
  function ciz(e, h) { // avuçtan hedefe burularak akan kuvvet çizgileri, hedefin çevresinde tutucu yaylar
    const P = E.P, p = e.tur === 'model' ? e.n.kok.position : e.tur === 'panel' ? e.n.grup.position : e.n.p, r = yar(e.tur, e.n), g = e.goster, guc = e.hal === 1 ? 0.45 : e.hal === 2 ? 1 : 0.6; w3.copy(p).sub(h.nokta); const L = w3.length(); if (L < 0.02) return; w3.divideScalar(L); w1.set(w3.z, 0, -w3.x); if (w1.lengthSq() < 1e-4) w1.set(1, 0, 0); w1.normalize(); w2.crossVectors(w3, w1);
    const N = J.durum.kalite ? 4 : 2, D = e.hal === 3 ? 4 : 9, son = Math.max(0.02, L - r * 0.8); for (let i = 0; i < N; i++) { let ilk = true; for (let d = 0; d <= D; d++) { const q = d / D, s = Math.sin(q * Math.PI), f = i * 6.283 / N + q * 3.2 - J.zaman * (e.hal === 2 ? 7 : 2.4), m = (0.016 + Math.min(0.055, L * 0.045) * s) * (e.hal === 2 ? 0.7 : 1); b.copy(h.nokta).addScaledVector(w3, 0.02 + (son - 0.02) * q).addScaledVector(w1, Math.cos(f) * m).addScaledVector(w2, Math.sin(f) * m); if (!ilk) { const nz = 1 - ((J.zaman * (e.hal === 2 ? 2.4 : 0.9) + i * 0.3) % 1); P.cizgi(c, b, 0.0011, 0.0011, e.hal === 2 ? R.amber : R.buz, g * guc * 0.75, 1, 1, (nz - (d - 1) / D) * D); } c.copy(b); ilk = false; } }
    w3.copy(bas.konum).sub(p).normalize(); w1.set(w3.z, 0, -w3.x).normalize(); w2.crossVectors(w3, w1); const rr = Math.max(0.09, r * 1.12) * (e.hal === 1 ? 1.06 + 0.03 * Math.sin(J.zaman * 4) : 1); for (let i = 0; i < 4; i++) P.halka(p, w1, w2, rr, e.hal === 1 ? 0.0022 : 0.0028, e.hal === 1 ? R.buz : R.amber, g * (e.hal === 1 ? 0.8 : 0.6), i * 1.5708 + 0.5 + (e.hal === 1 ? 0 : J.zaman * 0.8), 0.62);
    P.nokta(h.nokta.x, h.nokta.y, h.nokta.z, 0.03 + 0.03 * guc, e.hal === 2 ? R.amber : R.buz, g * 0.5 * guc, 0);
  }

  return {
    ad: 'cekim', el, get cekilen() { return cekilen; }, get itilen() { return itilen; }, mesgul: ad => el[ad].hal >= 1, tutuyor: ad => el[ad].hal >= 2, _: { gezen, gelen },
    // sözle: baktığın şey gelir ya da gider
    soz(cekMi) { const n = ara(bas.konum, bas.ileri, 0.5, null); if (!n) return false; if (cekMi) { gelen.var = true; gelen.tur = enT; gelen.n = n; gelen.t = 0; O.onde(gelen.h, enT === 'panel' ? 0.75 : 0.5 + yar(enT, n), 0.14); G.cal('it', 0.3, yer(enT, n), 1.35); for (const g of gezen) if (g.n === n) g.var = false; if (enT === 'kup') n.serbest = false; } else { a.copy(yer(enT, n)).sub(bas.konum).normalize().multiplyScalar(3); a.y += 0.1; gezdir(enT, n, a); G.cal('it', 0.55, yer(enT, n)); const d = dalga[sd++ % 3]; d.t = 0; d.o.copy(bas.konum).addScaledVector(bas.ileri, 0.5); d.o.y -= 0.2; d.y.copy(a).normalize(); } return true; },
    tick(dt, eller) {
      for (const ad of IKI) elAdim(ad, eller[ad], dt);
      for (const g of gezen) { if (!g.var) continue; if (!gecerli(g.tur, g.n)) { g.var = false; continue; } const p = g.n.konum; a.copy(p).addScaledVector(g.v, dt); g.v.multiplyScalar(Math.pow(0.5, dt / 0.32)); b.copy(a).sub(bas.konum); const u = b.length(), enC = g.tur === 'panel' ? 2.6 : 3.4, r = yar(g.tur, g.n); if (u > enC && b.dot(g.v) > 0) { a.copy(bas.konum).addScaledVector(b, enC / u); g.v.multiplyScalar(0.5); } if (u < 0.45) { a.copy(bas.konum).addScaledVector(b, 0.45 / (u || 1)); g.v.multiplyScalar(0.3); } a.y = kis(a.y, Math.min(0.9, r + 0.05), 2.3); const q = g.v.length(); if (q > 0.05) { b.copy(g.v).divideScalar(q); const y = oda.isin(p.x, p.y, p.z, b.x, b.y, b.z, r * 0.6 + q * dt + 0.05); if (y) { g.v.set(0, 0, 0); a.copy(p); } } else g.var = false; koy(g.tur, g.n, a); }
      if (gelen.var) { if (!gecerli(gelen.tur, gelen.n)) gelen.var = false; else { gelen.t += dt; const p = yer(gelen.tur, gelen.n); b.copy(p).lerp(gelen.h, yari(dt, 0.4 * Math.exp(-gelen.t * 4) + 0.06)); koy(gelen.tur, gelen.n, b); if (p.distanceTo(gelen.h) < 0.03 || gelen.t > 3) { gelen.var = false; G.cal('kap', 0.45, gelen.h); } } }
      for (const d of dalga) { if (d.t > 0.7) continue; d.t += dt; for (let i = 0; i < 4; i++) { const q = d.t * 1.5 - i * 0.07; if (q <= 0 || q > 1) continue; w3.copy(d.y); w1.set(w3.z, 0, -w3.x).normalize(); w2.crossVectors(w3, w1); b.copy(d.o).addScaledVector(d.y, 0.1 + q * 2.6); E.P.halka(b, w1, w2, 0.06 + q * 0.62, 0.0026 * (1 - q * 0.5), i ? R.ana : R.buz, (1 - q) * (1 - q) * (i ? 0.6 : 1), i, 6.283, i === 3 ? 18 : 0, 0.5); } }
    },
    birak() { for (const ad of IKI) { const e = el[ad]; if (e.hal > 1 && e.tur === 'kup') e.n.tut = false; e.hal = 0; e.n = null; e.ses.birak(); } for (const g of gezen) { g.var = false; g.n = null; } gelen.var = false; gelen.n = null; }
  };
}
