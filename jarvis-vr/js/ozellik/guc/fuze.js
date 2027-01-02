// OMUZ FÜZELERİ: işaret parmağını hedeflerin üstünde gezdir, her biri kilitlenir (en çok 6); yumruğunu sıkınca omuzlardaki yuvalardan füzeler çıkar, kendi hedefini izler.
import * as THREE from 'three';
import { plakaMalzeme, levha, YOL, TON, birlestir, boya } from '../../zirh/plaka.js';
import { hedeflerKur } from '../isin/hedef.js';
import { POZ } from './eller.js';
const V = () => new THREE.Vector3(), IKI = ['sol', 'sag'], COK = 6, IZ = 11, KEMIK = COK + 4, NIS = 0.13, TAM = 0.14, PARLA_ARA = 0.4, TAU = Math.PI * 2;

function kalip() { // 0–5 füze, 6–7 yuva (sol, sağ), 8–9 kapak. Füze +z'ye bakar
  const L = [], boru = (k, r0, r1, z0, z1, ton, N = 8) => { const P = [], D = [], T = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, q = [[r0, a, z0], [r0, b, z0], [r1, b, z1], [r0, a, z0], [r1, b, z1], [r1, a, z1]], e = (r0 - r1) / (z1 - z0); for (const [r, t, z] of q) { P.push(Math.cos(t) * r, Math.sin(t) * r, z); const u = Math.hypot(1, e); D.push(Math.cos(t) / u, Math.sin(t) / u, e / u); T.push(ton); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(D, 3)); g.setAttribute('aTon', new THREE.Float32BufferAttribute(T, 1)); g.setAttribute('aKemik', new THREE.Float32BufferAttribute(new Float32Array(T.length).fill(k), 1)); return g; };
  for (let k = 0; k < COK; k++) { L.push(boru(k, 0.0125, 0.0125, -0.06, 0.035, TON.acik), boru(k, 0.0125, 0.001, 0.035, 0.072, TON.govde), boru(k, 0.0131, 0.0131, 0.018, 0.026, TON.amber), boru(k, 0.0135, 0.010, -0.072, -0.058, TON.koyu), boru(k, 0.0001, 0.0105, -0.0719, -0.0715, TON.amber)); for (let i = 0; i < 4; i++) L.push(levha({ yol: [[0.010, -0.062], [0.032, -0.07], [0.032, -0.052], [0.012, -0.026]], kal: 0.0016, pah: 0.0006, ton: TON.govde, kenarTon: TON.isik, kemik: k, mat: new THREE.Matrix4().makeRotationZ(i * Math.PI / 2 + Math.PI / 4) })); }
  for (let y = 0; y < 2; y++) { const k = COK + y, d = (x, yy, z, rx = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)).setPosition(x, yy, z);
    L.push(levha({ yol: YOL.dik(0.1, 0.17, 0.014), kal: 0.014, pah: 0.004, kemik: k, mat: d(0, 0.026, 0), damar: [[[-0.03, -0.06], [-0.03, 0.05], 0.004], [[0.03, -0.06], [0.03, 0.05], 0.004]] }), levha({ yol: YOL.dik(0.066, 0.17, 0.008), kal: 0.008, pah: 0.003, kemik: k, mat: d(0.045, 0, 0, 0, -Math.PI / 2) }), levha({ yol: YOL.dik(0.066, 0.17, 0.008), kal: 0.008, pah: 0.003, kemik: k, mat: d(-0.045, 0, 0, 0, Math.PI / 2) }), levha({ yol: YOL.dik(0.1, 0.17, 0.014), kal: 0.01, pah: 0.003, ton: TON.koyu, kemik: k, mat: d(0, -0.03, 0, 0, Math.PI) }));
    for (const x of [-0.029, 0, 0.029]) for (const yy of [-0.013, 0.014]) L.push(boru(k, 0.0135, 0.0125, 0.06, 0.0835, TON.koyu, 7), boru(k, 0.0137, 0.0115, 0.0835, 0.084, TON.isik, 7)), L.slice(-2).forEach(g => g.translate(x, yy, 0));
    L.push(levha({ yol: YOL.dik(0.094, 0.066, 0.012), kal: 0.007, pah: 0.003, ton: TON.govde, kenarTon: TON.acik, kemik: COK + 2 + y, mat: new THREE.Matrix4().makeRotationX(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(0, -0.033, 0)), damar: [[[-0.03, -0.015], [0.03, -0.015], 0.003]] })); }
  return birlestir(L);
}

export default function kur(J, O, C) {
  const { bas } = J, { kis, yari } = O, { E, S, G, R, K, yer } = C, geo = kalip(), M = plakaMalzeme(J, { kemik: KEMIK, side: THREE.DoubleSide, transparent: true, blending: THREE.NoBlending }), W = M.uniforms.uKemik.value, mesh = new THREE.Mesh(geo, M); mesh.name = 'omuz-fuzeleri'; mesh.frustumCulled = false; mesh.renderOrder = 64; mesh.visible = false; J.kok.dunya.add(mesh); const tema = J.bus.on('tema:degisti', () => boya(M, J.tema));
  const H = hedeflerKur(J, O, yer, R), YOKM = new THREE.Matrix4().makeScale(0.0001, 0.0001, 0.0001); for (const m of W) m.copy(YOKM);
  const kilit = Array.from({ length: COK }, () => ({ var: false, tur: '', n: null, k: 0, t: 0, yandi: false })), F = Array.from({ length: COK }, (_, i) => ({ i, hal: 0, t: 0, gec: 0, sure: 1, yan: 1, tur: '', n: null, p0: V(), p1: V(), p2: V(), p3: V(), p: V(), y: V(), iz: new Float32Array(IZ * 3), izN: 0, izT: 0, don: 0 })), patla = Array.from({ length: COK }, () => ({ t: 9, p: V(), par: false, don: 0 }));
  const a = V(), b = V(), c = V(), d = V(), w1 = V(), w2 = V(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), UST = O.YUK; let hedefSay = 0, sonra = 0, yuva = 0, yuvaH = 0, kapak = 0, sonIsaret = -9, sonParla = -9, vurulan = 0, atilan = 0, ps = 0, aday = null, adayT = 0, sira = 0, nisanEl = null, sonAtis = -9; const uc = V(), ucYon = V();
  const hp = (tur, n) => n.p, yasar = (tur, n) => n.var, kilitli = n => { for (const k of kilit) if (k.var && k.n === n) return k; for (const f of F) if (f.hal && f.n === n) return f; return null; }, say = () => { let n = 0; for (const k of kilit) if (k.var) n++; return n; };

  function hedefKoy() { const h = H.dogur(0.2, 99); if (!h) return null; h.uz = 2.1 + Math.random() * 1; h.r = h.tur ? 0.09 : 0.125; h.az = kis(h.az * 1.15, -0.62, 0.62); return h; }
  function kilitle(tur, n) { const k = kilit.find(x => !x.var); if (!k) return; k.var = true; k.tur = tur; k.n = n; k.k = 0; k.t = 0; k.yandi = false; const s = say(), p = hp(tur, n); J.bus.emit('efekt', { ad: 'hedef-kilit', nokta: p.clone(), guc: 0.7 }); S.ton(523 * Math.pow(1.0595, s * 2), 0.12, 0.07, { nokta: p }); }
  // omuz: gövde yönüne göre, başın altında ve azıcık arkada
  function omuz(yan, h) { const s = Math.sin(C.govde), k = Math.cos(C.govde); return h.set(bas.konum.x + yan * 0.28 * k + 0.05 * s, bas.konum.y - 0.25, bas.konum.z - yan * 0.28 * s + 0.05 * k); }
  function ates() {
    let i = 0; for (const k of kilit) { if (!k.var) continue; const f = F.find(x => !x.hal); k.var = false; if (!f) continue; const yan = (i + sira) % 2 ? 1 : -1; Object.assign(f, { hal: 1, t: 0, gec: i * 0.12, yan, tur: k.tur, n: k.n, don: Math.random() * TAU, izN: 0, izT: 0 }); i++; } if (!i) return 0; sira++; atilan += i; sonAtis = J.zaman; kapak = Math.max(kapak, 0.5); return i;
  }
  function kalk(f) { f.hal = 2; f.t = 0; omuz(f.yan, a); const s = Math.sin(C.govde), k = Math.cos(C.govde); f.p0.copy(a); f.p0.y += 0.05; f.p0.x -= 0.09 * s; f.p0.z -= 0.09 * k; f.p1.copy(f.p0); f.p1.x += -0.55 * s + f.yan * 0.22 * k; f.p1.z += -0.55 * k - f.yan * 0.22 * s; f.p1.y += 0.3 + Math.random() * 0.15; f.p3.copy(hp(f.tur, f.n)); f.p2.copy(f.p0).lerp(f.p3, 0.66); f.p2.x += f.yan * (0.12 + Math.random() * 0.3) * k; f.p2.z -= f.yan * (0.12 + Math.random() * 0.3) * s; f.p2.y += 0.25 + Math.random() * 0.3; f.sure = 0.42 + 0.17 * f.p0.distanceTo(f.p3); f.p.copy(f.p0); G.cal('kalk', 0.5, f.p0, 0.95 + Math.random() * 0.12); for (const ad of IKI) J.zirh?.parla?.(ad, 0.5); }
  function carp(f) { f.hal = 0; const p = f.p3, x = patla[ps++ % COK]; x.t = 0; x.p.copy(p); x.don = Math.random() * 6; x.par = J.zaman - sonParla > PARLA_ARA; if (x.par) sonParla = J.zaman; G.cal('patla', 0.6, p); // parlak öbek en çok 0,4 sn'de bir; ardışık çarpmalar yalnız halka ve parçayla görünür
    E.halka(p.x, p.y, p.z, null, 0.05, 0.55, 0.55, R.amber, 0.9, 0.004); E.sac(p.x, p.y, p.z, 24, 2.4, 0.95, { omur: 0.55, yar: 0.0016 }); if (yasar(f.tur, f.n)) { vurulan++; if (f.tur === 'kup') { b.copy(f.y); K.dagit(f.n, b); } else f.n.var = false; sonra = Math.max(sonra, 1); } f.n = null; }

  // nişan: işaret ucundan çıkan ince çizgi; yaklaştığı hedefe yapışır
  function nisan(h, dt) {
    let en = NIS, t = '', n = null; const tara = (tur, o, r) => { a.copy(o.p).sub(h.uc); const u = a.length(); if (u < 0.5) return; const f = a.angleTo(h.nisan) - Math.atan(r / u) * 0.8; if (f < en && !kilitli(o)) { en = f; t = tur; n = o; } };
    for (const o of H.L) if (o.var && o.k > 0.5) tara('hedef', o, o.r); for (const o of K.L) if (o.var && o.gor > 0.6 && !o.tut) tara('kup', o, 0.1);
    if (n && say() < COK) { if (n !== aday) { aday = n; adayT = 0; J.bus.emit('efekt', { ad: 'hedef-ara', nokta: n.p.clone(), guc: 0.35 }); } adayT += dt; if (adayT > TAM) { kilitle(t, n); aday = null; } } else { aday = null; adayT = 0; }
    const son = n ? n.p.distanceTo(h.uc) : 2.4; uc.copy(h.uc); ucYon.copy(h.nisan); b.copy(n ? c.copy(n.p) : c.copy(h.uc).addScaledVector(h.nisan, son)); E.P.cizgi(h.uc, b, 0.0012, 0.0008, n ? R.amber : R.buz, 0.75, 0.2, n ? 0.9 : 0.05, 1 - (J.zaman * 1.6) % 1); E.P.nokta(h.uc.x, h.uc.y, h.uc.z, 0.012, R.buz, 0.6, 0);
  }
  function isaretler(dt) { // kilit işareti: dışarıdan dönerek kapanan dört köşe yay + ortada nokta
    const P = E.P; if (aday && aday.var) { eksen(aday.p); P.halka(aday.p, w1, w2, 0.17, 0.0014, R.buz, 0.7, -1.57, TAU * kis(adayT / TAM, 0, 1)); }
    for (const k of kilit) { if (!k.var) continue; if (!yasar(k.tur, k.n)) { k.var = false; continue; } k.k = Math.min(1, k.k + dt * 5); k.t += dt; if (k.t > 9 && J.zaman - sonIsaret > 4) { k.var = false; continue; } const p = k.n.p, e = 1 - Math.pow(1 - k.k, 3), r = 0.155 + 0.14 * (1 - e); eksen(p); if (k.tur === 'kup') k.n.secH = 1; for (let i = 0; i < 4; i++) P.halka(p, w1, w2, r, 0.0042, R.amber, e, i * 1.5708 + 0.42 + (1 - e) * 2.2, 0.73); P.cizgi(a.copy(p).addScaledVector(w2, r + 0.045), b.copy(p).addScaledVector(w2, r + 0.006), 0.0032, 0.0008, R.amber, e); }
  }
  function eksen(p) { w2.copy(bas.konum).sub(p).normalize(); w1.set(w2.z, 0, -w2.x).normalize(); w2.cross(w1); }

  function fuzeler(dt) {
    const P = E.P, kal = J.durum.kalite; for (const f of F) { const m = W[f.i]; if (!f.hal) { if (f.izN > 0) { f.izN = Math.max(0, f.izN - dt * 26); duman(f, 1); } m.copy(YOKM); continue; }
      if (f.hal === 1) { m.copy(YOKM); f.gec -= dt; if (f.gec <= 0 && kapak > 0.7) { if (f.n && yasar(f.tur, f.n)) kalk(f); else f.hal = 0; } continue; }
      f.t += dt; if (f.n && yasar(f.tur, f.n)) f.p3.copy(hp(f.tur, f.n)); const x = Math.min(1, f.t / f.sure), u = Math.pow(x, 1.45), v = 1 - u; c.copy(f.p); f.p.copy(f.p0).multiplyScalar(v * v * v).addScaledVector(f.p1, 3 * v * v * u).addScaledVector(f.p2, 3 * v * u * u).addScaledVector(f.p3, u * u * u); // yay çizen yol; ucu hedefi izler
      const sar = 0.03 * Math.sin(u * Math.PI); eksen(f.p); f.p.addScaledVector(w1, Math.cos(f.don + x * 13) * sar).addScaledVector(w2, Math.sin(f.don + x * 13) * sar); b.copy(f.p).sub(c); if (b.lengthSq() > 1e-8) f.y.copy(b).normalize(); d.copy(f.p).add(f.y); m4.lookAt(d, f.p, UST); m.copy(m4); q.setFromRotationMatrix(m); m.makeRotationFromQuaternion(q.multiply(q2.setFromAxisAngle(Z, f.t * 7))).setPosition(f.p); const gl = Math.min(1, f.t / 0.08); m.scale(d.setScalar(0.6 + 0.4 * gl));
      a.copy(f.p).addScaledVector(f.y, -0.075); f.izT += dt; if (f.izT > 0.02 || !f.izN) { f.izT = 0; f.iz.copyWithin(3, 0, (IZ - 1) * 3); f.iz[0] = a.x; f.iz[1] = a.y; f.iz[2] = a.z; f.izN = Math.min(IZ, f.izN + 1); }
      b.copy(a).addScaledVector(f.y, -0.07 - 0.05 * Math.random()); P.cizgi(b, a, 0.001, 0.0075, R.amber, 1, 0, 1); if (kal) P.nokta(a.x, a.y, a.z, 0.045, R.amber, 0.8, 0); duman(f, 1); if (x >= 1) { f.p.copy(f.p3); carp(f); } }
    for (const x of patla) { if (x.t > 0.75) continue; x.t += dt; const k = x.t / 0.75, ata = Math.min(1, x.t / 0.07), N = x.par ? 9 : 4; for (let i = 0; i < N; i++) { const f = x.don + i * 2.4, r = i ? (0.06 + 0.2 * (1 - Math.pow(1 - k, 3))) * (0.6 + 0.4 * Math.sin(i * 2.1)) : 0; eksen(x.p); a.copy(x.p).addScaledVector(w1, Math.cos(f) * r).addScaledVector(w2, Math.sin(f) * r + k * 0.06); P.nokta(a.x, a.y, a.z, (i ? 0.11 : 0.2) + 0.17 * k, i % 4 === 3 && k > 0.25 ? R.uyari : R.amber, ata * (1 - k) * (1 - k * 0.6) * (x.par ? 1 : 0.5), 0); } }
  }
  const q2 = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), DUMAN = [0.62, 0.78, 0.86], SICAK = [1, 0.72, 0.42];
  function duman(f, g) { const n = Math.floor(f.izN), P = E.P, ad = J.durum.kalite ? 1 : 2; for (let i = 0; i + ad < n; i += ad) { const j = i * 3, l = (i + ad) * 3, k = i / IZ; P.cizgi6(f.iz[l], f.iz[l + 1], f.iz[l + 2], f.iz[j], f.iz[j + 1], f.iz[j + 2], 0.004 + 0.012 * k, 0.004 + 0.011 * k, i < 2 ? SICAK : DUMAN, g * 0.5 * (1 - k), 1 - 1 / IZ / (1 - k + 0.01), 1); } }
  function yuvalar(dt) { yuva = kis(yuva + (yuvaH ? dt / 0.4 : -dt / 0.5), 0, 1); const ucan = F.some(varF), kh = yuvaH && (say() > 0 || ucan || J.zaman - sonIsaret < 1.2) ? 1 : 0, k0 = kapak; kapak = kis(kapak + (kh ? dt / 0.16 : -dt / 0.3), 0, 1); if (k0 < 0.05 && kapak >= 0.05 && kh) J.bus.emit('efekt', { ad: 'zirh-kilit', nokta: omuz(1, a).clone(), guc: 0.7 });
    for (let y = 0; y < 2; y++) { const yan = y ? 1 : -1, e = 1 - Math.pow(1 - yuva, 3), t = F.reduce(tepki, 0) * 0.02; omuz(yan, a); a.y += -0.14 * (1 - e); const s = Math.sin(C.govde), k = Math.cos(C.govde); a.x += s * t; a.z += k * t; q.setFromAxisAngle(UST, C.govde + Math.PI - yan * 0.05).multiply(q2.setFromAxisAngle(X, -0.16 - 0.3 * (1 - e))); m4.makeRotationFromQuaternion(q).setPosition(a); const g = yuva > 0.01 ? 0.6 + 0.4 * e : 0.0001; W[COK + y].copy(m4).scale(b.set(g, g, g)); // kapak üst kenardan yukarı açılır
      W[COK + 2 + y].copy(W[COK + y]).multiply(m4.makeTranslation(0, 0.034, 0.086)).multiply(m4.makeRotationX(-1.9 * (1 - Math.pow(1 - kapak, 2)))); } }
  const X = new THREE.Vector3(1, 0, 0), varF = f => f.hal > 0, tepki = (t, f) => f.hal === 2 && f.t < 0.12 ? Math.max(t, 1 - f.t / 0.12) : t;

  return {
    ad: 'fuze', H, F, kilit, say, get vurulan() { return vurulan; }, get atilan() { return atilan; }, get nisanda() { return J.zaman - sonIsaret < 0.1; }, hedefler(n) { hedefSay = n; while (H.say() < n) if (!hedefKoy()) break; }, _: { get yuva() { return yuva; }, get kapak() { return kapak; }, patla },
    hepsiniVur() { let n = 0; const ek = (tur, o) => { if (say() >= COK || !o.var || kilitli(o)) return; a.copy(o.p).sub(bas.konum); if (a.angleTo(bas.ileri) < 0.85) { kilitle(tur, o); n++; } }; for (const o of H.L) ek('hedef', o); for (const o of K.L) if (!o.tut) ek('kup', o); if (n || say()) setTimeout(() => C.acikMi() && ates(), 450); return n || say(); },
    tick(dt, eller, karma) {
      yuvaH = 1; let n = null; for (const ad of IKI) { const e = eller[ad], isaret = e.elMi ? e.poz === POZ.isaret && e.uz > 0.27 && e.aci < 1.0 && e.ucYon.dot(bas.ileri) > 0.45 : !karma && e.poz === POZ.yumruk && e.var; if (isaret && e.sure > 0.06 && !n) n = e; }
      if (n) { sonIsaret = J.zaman; nisanEl = n; nisan(n, dt); } else { aday = null; adayT = 0; }
      // ateş: nişan alan el yumruk olunca (kumanda/fare: bırakınca)
      if (!n && nisanEl && say()) { const e = nisanEl; if (e.elMi ? e.poz === POZ.yumruk && (!e.sahip || e.sahip === 'fuze') && J.zaman - sonIsaret < 1.1 : J.zaman - sonIsaret > 0.05 && e.var) { if (e.elMi) e.sahip = 'fuze'; J.zirh?.parla?.(e.ad, 1); ates(); nisanEl = null; } }
      if (H.say() < hedefSay) { sonra -= dt; if (sonra <= 0) { hedefKoy(); sonra = 0.4; } } H.tick(dt, true); isaretler(dt); yuvalar(dt); fuzeler(dt); mesh.visible = true; M.uniforms.uIsi.value = 0.6 + 0.4 * kapak;
    },
    birak() { tema(); H.birak(); mesh.removeFromParent(); geo.dispose(); M.dispose(); for (const e of Object.values(C.H.eller)) if (e.sahip === 'fuze') e.sahip = null; }
  };
}
