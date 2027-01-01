// Havada piyano ve davul. Basma kararı basma.js, ses motor.js + tini.js, görünüm piyano.js / davul.js, düğmeler cizim/tabla.js.
import * as THREE from 'three';
import { Vurus, Hiz, TUSLAR, OLCU, tusBul, gucu } from './basma.js';
import { piyanoGorunum, GEN, TUTX } from './piyano.js';
import { davulGorunum, PEDLER } from './davul.js';
import { motorKur } from './motor.js';
import { tablaKur, simge } from '../cizim/tabla.js';
const V3 = THREE.Vector3, IKI = ['sol', 'sag'], PARMAK = ['thumb-tip', 'index-finger-tip', 'middle-finger-tip', 'ring-finger-tip', 'pinky-finger-tip'], ETI = 0.006, INIS = 0.010; // ETI: eklem noktasından parmak etine pay
const ADI = { piyano: 'Piyano', elektro: 'Elektro piyano', org: 'Org' }, VUR = { esik: 0.0025 }, VURD = { esik: 0.002, enAzHiz: 0.28, kalk: 0.030, kur: 0.020, onden: 0.030, ondenY: 0.030, ondenHiz: 0.4, ara: 0.085 };
const sn = () => performance.now() / 1000;

export default function kur(J, O) {
  const { bas, ayar, durum } = J, yari = O.yari; let M = null, tur = null, kok = null, egim = null, P = null, D = null, tab = null, silL = [], tini = ayar.get('calgi:tini', 'piyano'), calTini = 'piyano', taban = 48, yaziAc = ayar.get('calgi:yazi', true), tSon = 0, alfa = 0, hedefAlfa = 0, acilis = 0;
  if (!ADI[tini]) tini = 'piyano';
  const parmak = {}, elD = {}; for (const e of IKI) { parmak[e] = PARMAK.map(() => ({ v: new Vurus(VUR), h: new Hiz(), hx: new Hiz(), k: -1, tus: -1, iz: new V3(), var: false })); elD[e] = { h: PEDLER.map(() => new Vurus(VURD)), hz: PEDLER.map(() => new Hiz()), tut: null, basti: false }; }
  const tut = TUSLAR.map(() => null), iner = new Float32Array(26), hedefI = new Float32Array(26), hedefP = new Float32Array(26); // tut[k]: {say, ses, serit, n, t0, g}
  const ters = new THREE.Matrix4(), v = new V3(), v2 = new V3(), a = new V3(), q = new THREE.Quaternion(), eu = new THREE.Euler(), yer = { p: new V3(), yaw: 0 }, iki = { var: false, a0: 0, yaw0: 0, o: new V3() };
  let son = { enst: '', L: [], tSon: -99, t0: 0 }, kayit = null, oynat = null, anim = [], fareTus = -1;

  // ---- notalar
  const enst = () => tur === 'davul' ? 'davul' : calTini;
  function yaz(n, g) { const t = sn(); if (son.enst !== enst() || t - son.tSon > 6 || son.L.length > 1200) son = { enst: enst(), taban, L: [], t0: t, tSon: t }; son.tSon = t; const o = [t - son.t0, n, +g.toFixed(2), 0.12]; son.L.push(o); let r = null; if (kayit) { if (!kayit.L.length) { kayit.t0 = t; kayit.enst = enst(); kayit.taban = taban; } if (kayit.L.length < 1200 && kayit.enst === enst()) kayit.L.push(r = [t - kayit.t0, n, +g.toFixed(2), 0.12]); } return [o, r]; }
  function notaBas(k, g) { if (tut[k]) { tut[k].say++; return; } const n = taban + k, t = sn(); tut[k] = { say: 1, ses: M.cal(calTini, n, g, { pan: TUSLAR[k].x * 1.7 }), serit: P.seritBasla(k, g, t), t0: t, g, L: yaz(n, g) }; }
  function notaBirak(k) { const o = tut[k]; if (!o || --o.say > 0) return; tut[k] = null; const t = sn(); M.birak(o.ses); P?.seritBitir(o.serit, t); for (const e of o.L) if (e) e[3] = +(t - o.t0).toFixed(3); }
  function pedVur(i, x, z, g, sessiz) { const p = PEDLER[i], t = sn(); if (!sessiz) { M.cal('davul', p.ad, g, { pan: p.k[0] * 1.3 }); yaz(i, g); } D?.vur(i, x, z, g, t); }
  const birakHepsi = () => { for (const e of IKI) for (const f of parmak[e]) { if (f.tus >= 0) notaBirak(f.tus); f.tus = -1; f.k = -1; f.v.sifirla(); f.h.sifirla(); f.hx.sifirla(); } for (const e of IKI) { elD[e].h.forEach(h => h.sifirla()); elD[e].hz.forEach(h => h.sifirla()); } if (fareTus >= 0) { notaBirak(fareTus); fareTus = -1; } for (let k = 0; k < 25; k++) if (tut[k]) { tut[k].say = 1; notaBirak(k); } };

  // ---- sahne
  const yazi = (ad, metin, x, g, s, renk) => ({ ad, x, y: 0, g, h: 0.036, ciz(c, G, H, d) { c.font = J.yaziTipi('dar', 38); const w = c.measureText(metin).width, b = (G - w - (s ? 42 : 0)) / 2; if (s) simge(c, d.ic || s, b + 15, H / 2, 32, d.renk || renk); c.textAlign = 'left'; c.fillStyle = J.tema.yazi; c.fillText(d.metin || metin, b + (s ? 42 : 0), H / 2 + 2); } });
  const DUGP = [yazi('piyano', 'Piyano', -0.182, 0.054), yazi('elektro', 'Elektro', -0.125, 0.054), yazi('org', 'Org', -0.075, 0.040), yazi('inc', 'Oktav −', -0.017, 0.060), yazi('cik', 'Oktav +', 0.046, 0.060), yazi('kaydet', 'Kaydet', 0.1125, 0.066, 'kayit', '#ff6a6a'), yazi('dinlet', 'Dinlet', 0.1815, 0.066, 'cal', '#5dffb0')], DUGD = [yazi('kaydet', 'Kaydet', -0.035, 0.064, 'kayit', '#ff6a6a'), yazi('dinlet', 'Dinlet', 0.035, 0.064, 'cal', '#5dffb0')];
  const dugDurum = ad => ad === 'kaydet' ? { secili: !!kayit, ic: kayit ? 'dur' : 0, metin: kayit ? 'Bitir' : 0 } : ad === 'dinlet' ? { secili: !!oynat, ic: oynat ? 'dur' : 0, metin: oynat ? 'Dur' : 0, kapali: !oynat && !kayitBul() } : { secili: ad === tini, kapali: ad === 'inc' ? taban <= 24 : ad === 'cik' ? taban >= 72 : false };
  const dugBas = ad => { const r = ad === 'kaydet' ? (kayit ? kaydiBitir() : kaydaBasla()) : ad === 'dinlet' ? (oynat ? dur() : dinlet()) : ad === 'inc' || ad === 'cik' ? oktav(ad === 'cik' ? 1 : -1) : tiniYap(ad); if (r?.soz && ad !== 'kaydet' && ad !== 'dinlet') return; if (r?.soz) O.bildir(r.soz); };
  const duzlem = (g, y, ust) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(g, y), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.layers.set(31); ust.add(m); return m; }, eldeMi = () => J.el?.kaynak?.('sag') === 'el' || J.el?.kaynak?.('sol') === 'el';
  const isinli = (m, ol) => { Object.defineProperty(ol, 'etkin', { get: () => hedefAlfa > 0.5 && !eldeMi() }); ol.dokunulabilir = false; silL.push(J.etkilesim.kaydet(m, ol), () => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }); };
  function sahneKur(t) {
    sahneSil(); tur = t; kok = new THREE.Group(); J.kok.dunya.add(kok); egim = new THREE.Group(); kok.add(egim); alfa = 0; hedefAlfa = 1; const r0 = new V3(), tasi = { tutulabilir: true, tutBasla() { r0.copy(kok.position); tasi.o = null; }, tutTasi({ nokta }) { if (!tasi.o) tasi.o = r0.clone().sub(nokta); yer.p.copy(nokta).add(tasi.o); bakTir(); kok.position.copy(yer.p); } };
    if (t === 'piyano') {
      egim.rotation.x = durum.xr ? 0.17 : 0.5; P = piyanoGorunum(J); P.tus.position.z = P.tus.position.y = 0; const ic = new THREE.Group(); ic.position.z = -OLCU.boy / 2; egim.add(ic); ic.add(P.tus); egim.ic = ic; P.serit.position.set(0, 0.075, -0.128); P.serit.rotation.x = -0.12; kok.add(P.serit); P.yazi(taban, yaziAc);
      const kl = duzlem(GEN, OLCU.boy, ic); kl.rotation.x = -Math.PI / 2; kl.position.set(0, OLCU.karaYuk * 0.5, OLCU.boy / 2); isinli(kl, { bas(w) { ters.copy(ic.matrixWorld).invert(); v.copy(w.nokta).applyMatrix4(ters); const k = tusBul(v.x, v.z); if (k >= 0) { if (fareTus >= 0) notaBirak(fareTus); fareTus = k; notaBas(k, 0.62); } } });
      for (const s of [-1, 1]) { const m = duzlem(0.03, OLCU.boy, ic); m.rotation.x = -Math.PI / 2; m.position.set(s * TUTX, 0.01, OLCU.boy / 2); isinli(m, { ...tasi, ustunde() { P.u.uT.value[s < 0 ? 'x' : 'y'] = 0.7; } }); }
      tab = tablaKur(J, O, { gen: 0.438, yuk: 0.050, dugmeler: DUGP, durum: dugDurum, bas: dugBas }); tab.grup.position.set(0, 0.046, -0.122); tab.grup.rotation.x = -0.72; tab.grup.scale.setScalar(1.12);
    } else {
      D = davulGorunum(J); egim.add(D.mesh); PEDLER.forEach((p, i) => { const m = duzlem(p.r * 1.9, p.r * 1.9, egim), g = new THREE.Group(); g.position.fromArray(p.k); g.rotation.set(p.egim, p.don, 0, 'YXZ'); egim.add(g); g.add(m); m.rotation.x = -Math.PI / 2; isinli(m, { bas(w) { v.copy(w.nokta); g.worldToLocal(v); pedVur(i, v.x, v.z, 0.75); } }); });
      tab = tablaKur(J, O, { gen: 0.150, yuk: 0.050, dugmeler: DUGD, durum: dugDurum, bas: dugBas }); tab.grup.position.set(0.085, 0.235, -0.235); tab.grup.rotation.x = -0.45; tab.grup.scale.setScalar(1.2);
    }
    kok.add(tab.grup); tab.hedef = 1; yerlestir(); kok.updateMatrixWorld(true);
  }
  function sahneSil() { birakHepsi(); silL.forEach(f => f()); silL = []; P?.birak(); D?.birak(); tab?.birak(); kok?.removeFromParent(); P = D = tab = kok = egim = null; for (const e of IKI) elD[e].tut = null; iki.var = false; iner.fill(0); anim = []; }
  const yawBas = () => Math.atan2(-bas.ileri.x, -bas.ileri.z);
  function yerlestir() { const elle = durum.xr, y = yawBas(), uz = tur === 'davul' ? (elle ? 0.44 : 0.80) : elle ? 0.40 : 0.62; yer.yaw = y; yer.p.set(0, 0, -uz).applyAxisAngle(O.YUK, y).add(bas.konum); yer.p.y = Math.max(0.35, bas.konum.y - (elle ? (tur === 'davul' ? 0.60 : 0.54) : 0.24)); kok.position.copy(yer.p); kok.rotation.set(0, yer.yaw, 0); }
  const bakTir = () => { v2.copy(yer.p).sub(bas.konum); if (Math.hypot(v2.x, v2.z) > 0.15) yer.yaw = Math.atan2(-v2.x, -v2.z); }; // hep oyuncuya dönük
  function kapat() { if (!M) return; if (kayit?.L.length > 3) kaydiBitir(); kayit = null; oynat = null; anim = []; sahneSil(); M.kapat(); M = null; tur = null; hedefAlfa = 0; }

  // ---- tutup taşıma: iki uçtaki tutamaklar (davulda ped kenarı). Tek el taşır, iki el çevirir
  function tutamak(t) {
    for (const e of IKI) {
      const E = elD[e], p = J.el?.kaynak?.(e) === 'el' ? O.kavra(e) : null, bs = !!p && O.cimdikte(e) && !O.duraklat(); let yakin = 0;
      if (p) { a.copy(p); if (tur === 'piyano') { v.copy(a).applyMatrix4(ters); for (const s of [-1, 1]) { const d = Math.hypot(Math.max(0, Math.abs(v.x - s * TUTX) - 0.011), Math.max(0, Math.abs(v.y) - 0.012), Math.max(0, Math.abs(v.z - OLCU.boy / 2) - 0.07)); const k = Math.max(0, 1 - d / 0.06); if (k > yakin) yakin = k; const c = s < 0 ? 'x' : 'y'; hedefT[c] = Math.max(hedefT[c], E.tut ? 1 : k * 0.6); } }
        else for (let i = 0; i < 6; i++) { v.copy(a).applyMatrix4(tersK).applyMatrix4(D.ters[i]); const d = Math.hypot(Math.hypot(v.x, v.z) - PEDLER[i].r, v.y); yakin = Math.max(yakin, 1 - d / 0.06); } }
      if (bs && !E.basti && yakin > 0.45) { E.tut = { o: new V3().copy(kok.position).sub(a), yaw0: yer.yaw, az0: Math.atan2(a.x - bas.konum.x, a.z - bas.konum.z) }; O.efekt('tut', a); for (const f of parmak[e]) { if (f.tus >= 0) notaBirak(f.tus); f.tus = f.k = -1; f.v.sifirla(); } iki.var = false; }
      if (!bs && E.tut) { E.tut = null; iki.var = false; O.efekt('birak', p ? a : undefined); } E.basti = bs; if (E.tut) (E.p ||= new V3()).copy(a);
    }
    const s = elD.sol, g = elD.sag; if (s.tut && g.tut) { v.copy(s.p).add(g.p).multiplyScalar(0.5); const ac = Math.atan2(-(g.p.z - s.p.z), g.p.x - s.p.x); if (!iki.var) { iki.var = true; iki.a0 = ac; iki.yaw0 = yer.yaw; iki.o.copy(kok.position).sub(v); } const d = ac - iki.a0; yer.yaw = iki.yaw0 + d; yer.p.copy(iki.o).applyAxisAngle(O.YUK, d).add(v); }
    else if (s.tut || g.tut) { const E = s.tut ? s : g, d = Math.atan2(E.p.x - bas.konum.x, E.p.z - bas.konum.z) - E.tut.az0; yer.yaw = E.tut.yaw0 + d; yer.p.copy(E.tut.o).applyAxisAngle(O.YUK, d).add(E.p); }
  }
  const hedefT = new THREE.Vector2(), tersK = new THREE.Matrix4();

  // ---- çalma
  function piyanoCal(dt, t, dur) {
    for (let e = 0; e < 2; e++) { const ad = IKI[e], E = J.el, var_ = !dur && E?.kaynak?.(ad) === 'el' && E.var(ad) && !elD[ad].tut;
      for (let i = 0; i < 5; i++) { const f = parmak[ad][i], U = P.u.uU.value[e * 5 + i], p = var_ ? E.eklem(ad, PARMAK[i]) : null;
        if (!p) { if (f.tus >= 0) notaBirak(f.tus); f.tus = f.k = -1; f.v.sifirla(); f.h.sifirla(); f.hx.sifirla(); U.w = 0; continue; }
        v.copy(p).applyMatrix4(ters); const y = v.y - ETI, hy = f.h.adim(y, dt), hx = f.hx.adim(v.x, dt), k = y > 0.10 || y < -0.06 ? -1 : tusBul(v.x, v.z, f.k); U.set(v.x, v.z, y, k >= 0 ? Math.min(1, U.w + dt * 8) : 0);
        if (k < 0) { if (f.tus >= 0) notaBirak(f.tus); f.tus = f.k = -1; f.v.sifirla(); continue; } const ust = TUSLAR[k].kara ? OLCU.karaYuk : 0;
        if (k !== f.k) { if (f.tus >= 0) { notaBirak(f.tus); f.tus = -1; if (Math.abs(hx) > 0.10 && y < ust - 0.003 && !TUSLAR[k].kara && f.k >= 0 && !TUSLAR[f.k].kara) { f.tus = k; notaBas(k, gucu(Math.abs(hx), 0.05, 1.6, 0.7)); } else { f.v.basili = false; f.v.hazir = false; f.v.dip = y - ust; f.v.ust = y - ust; } } else if (f.k >= 0) { const d = (TUSLAR[f.k].kara ? OLCU.karaYuk : 0) - ust; f.v.ust += d; f.v.dip += d; } f.k = k; } // kayan parmak: komşu beyaza geçince sıradaki nota
        const r = f.v.adim(y - ust, hy, t); if (r > 0 && f.tus < 0) { f.tus = k; notaBas(k, gucu(f.v.hiz, 0.05, 1.05, 0.62)); } else if (r < 0 && f.tus >= 0) { notaBirak(f.tus); f.tus = -1; }
        hedefI[k] = Math.max(hedefI[k], f.v.inis(INIS)); } }
    if (fareTus >= 0) { hedefI[fareTus] = INIS; if (!J.el?.mesgul?.('sag') && !J.el?.mesgul?.('sol') && t - (tut[fareTus]?.t0 || 0) > 0.12) { notaBirak(fareTus); fareTus = -1; } }
  }
  function davulCal(dt, t, dur) {
    const Y = D.u.uY.value; for (let i = 0; i < 6; i++) Y[i] *= 0.85;
    for (const ad of IKI) { const E = J.el, H = elD[ad], var_ = !dur && E?.kaynak?.(ad) === 'el' && E.var(ad) && !H.tut; for (let i = 0; i < 6; i++) { const h = H.h[i], hz = H.hz[i]; if (!var_) { h.sifirla(); hz.sifirla(); continue; }
      let en = 9, ex = 0, ez = 0; for (let k = 0; k < 3; k++) { const p = k === 0 ? E.eklem(ad, 'index-finger-tip') : k === 1 ? E.eklem(ad, 'middle-finger-tip') : E.avuc(ad)?.nokta; if (!p) continue; v.copy(p).applyMatrix4(tersK).applyMatrix4(D.ters[i]); const y = v.y - (k === 2 ? 0.014 : ETI); if (Math.hypot(v.x, v.z) < PEDLER[i].r + 0.012 && y > -0.12 && y < 0.35 && y < en) { en = y; ex = v.x; ez = v.z; } }
      if (en > 8) { h.sifirla(); hz.sifirla(); continue; } Y[i] = Math.max(Y[i], 1 - Math.min(1, Math.max(0, en) / 0.12)); const hy = hz.adim(en, dt); if (h.adim(en, hy, t) > 0) pedVur(i, ex, ez, gucu(h.hiz, 0.15, 2.3, 0.75)); } }
  }

  // ---- kayıt ve dinletme
  const kayitBul = () => son.L.length >= 3 ? son : ayar.get('calgi:kayit', null);
  function sakla(k) { const L = k.L.slice(0, 1200).map(([t, n, g, s]) => [+t.toFixed(3), n, g, s]), o = { enst: k.enst, taban: k.taban, L, z: Date.now() }; ayar.set('calgi:kayit', o); return ayar.get('calgi:kayit', null)?.z === o.z; }
  function kaydaBasla() { dur(); kayit = { L: [], t0: sn() }; tab?.yenile(); O.efekt('bildirim'); return { soz: 'Kaydediyorum, çal. Bitince “kaydı bitir” de.' }; }
  function kaydiBitir() { const k = kayit; kayit = null; tab?.yenile(); if (!k?.L.length) return { soz: 'Kayıtta nota yok.' }; son = { ...k, tSon: -99 }; const ok = sakla(k); O.efekt(ok ? 'onay' : 'hata'); return { soz: ok ? 'Kaydettim. “Çaldığımı dinlet” dersen çalarım.' : 'Kaydedemedim.' }; }
  function dur() { if (oynat) { for (const x of oynat.S) M?.birak(x); for (const x of anim) { if (x.acik) P?.seritBitir(x.serit, sn()); } oynat = null; anim = []; tab?.yenile(); return { soz: '' }; } return null; }
  async function dinlet() { if (kayit?.L.length) kaydiBitir(); kayit = null; dur(); const k = kayitBul(); if (!k?.L?.length) return { soz: 'Daha bir şey çalmadın.' }; const t = k.enst === 'davul' ? 'davul' : 'piyano'; if (tur !== t) sahneKur(t); if (t === 'piyano') { tini = ADI[k.enst] ? k.enst : 'piyano'; taban = k.taban ?? 48; P.yazi(taban, yaziAc); } const sahne = kok; await M.hazirla(t === 'davul' ? 'davul' : tini, taban); if (!M || kok !== sahne) return { soz: '' }; if (t === 'piyano') { calTini = tini; M.titresim(tini); } oynat = { L: k.L.slice().sort((x, y) => x[0] - y[0]), t0: sn() + 0.15 - k.L[0][0], i: 0, S: [], t }; tab.yenile(); return { soz: '' }; }
  function oynatAdim(t) {
    if (oynat) { const o = oynat; while (o.i < o.L.length && o.L[o.i][0] + o.t0 < t + 0.10) { const [z, n, g, s] = o.L[o.i++], b = z + o.t0, cz = M.c.currentTime + Math.max(0, b - t); if (o.t === 'davul') { o.S.push(M.cal('davul', PEDLER[n]?.ad, g, { pan: (PEDLER[n]?.k[0] || 0) * 1.3, zaman: cz })); anim.push({ k: n, t0: b, t1: b, g }); } else { const x = M.cal(calTini, n, g, { pan: ((n - taban - 12) * 0.014) * 1.7, zaman: cz }); M.birak(x, cz + s); anim.push({ k: n - taban, t0: b, t1: b + s, g, acik: false, serit: -1 }); } if (o.S.length > 40) o.S.splice(0, 20); } if (o.i >= o.L.length && !anim.length && t > o.L.at(-1)[0] + o.t0 + 0.6) { oynat = null; tab.yenile(); } }
    for (let i = anim.length - 1; i >= 0; i--) { const x = anim[i]; if (t < x.t0) continue; if (tur === 'davul') { pedVur(x.k, 0, PEDLER[x.k].r * 0.2, x.g, true); anim.splice(i, 1); continue; } const ic = x.k >= 0 && x.k < 25; if (!x.acik) { x.acik = true; if (ic) x.serit = P.seritBasla(x.k, x.g, t); } if (t >= x.t1) { if (ic) P.seritBitir(x.serit, t); anim.splice(i, 1); } else if (ic) { hedefI[x.k] = INIS; hedefP[x.k] = Math.max(hedefP[x.k], 0.5 + 0.5 * x.g); } }
  }

  // ---- ayarlar
  function oktav(n) { const e = taban; taban = n ? Math.min(72, Math.max(24, taban + 12 * n)) : 48; if (e === taban) return { soz: n > 0 ? 'En üstteyiz.' : n < 0 ? 'En alttayız.' : '' }; birakHepsi(); if (P) P.yazi(taban, yaziAc); if (M && tur === 'piyano') { M.hazirla(tini, taban); M.buda(tini, taban); } tab?.yenile(); return { soz: '' }; }
  async function tiniYap(t) { tini = t; ayar.set('calgi:tini', t); if (tur !== 'piyano') sahneKur('piyano'); tab.yenile(); await M.hazirla(t, taban); if (M && tini === t) { birakHepsi(); calTini = t; M.titresim(t); M.buda(t, taban); } return { soz: '' }; }

  async function yap(is) {
    if (is.is === 'kapat') { if (M) O.efekt('kapa'); kapat(); return { soz: '' }; }
    if (is.is === 'dur') { if (oynat) return dur(); if (kayit) return kaydiBitir(); birakHepsi(); if (is.kapa) { O.efekt('kapa'); kapat(); } return { soz: '' }; }
    const yeni = !M; M ||= motorKur(J);
    if (is.is === 'dinlet') { const r = await dinlet(); if (yeni && !tur) kapat(); return r; }
    if (is.is === 'kaydet') { if (kayit) return is.basla ? { soz: 'Zaten kaydediyorum.' } : kaydiBitir(); if (!is.basla && son.L.length >= 5 && sn() - son.tSon < 25) { const ok = sakla(son); O.efekt(ok ? 'onay' : 'hata'); return { soz: ok ? 'Son çaldığını kaydettim.' : 'Kaydedemedim.' }; } if (!tur) sahneKur('piyano'); return kaydaBasla(); }
    if (!tur && is.is !== 'ac') { kapat(); return { soz: 'Önce piyanoyu ya da davulu aç.' }; }
    if (is.is === 'ac') {
      if (is.t === 'davul') { const ayni = tur === 'davul'; if (!ayni) { dur(); if (kayit?.L.length) kaydiBitir(); kayit = null; sahneKur('davul'); O.efekt('ac', kok.position); } else yerlestir(); const s = kok; const h = await M.hazirla('davul'); if (kok !== s) return { soz: '' }; M.titresim('davul'); if (!h) return { soz: 'Davulun sesi hazırlanamadı.' }; const ilk = !ayar.get('calgi:tanitimD'); ayar.set('calgi:tanitimD', 1); return { soz: ayni ? '' : ilk ? 'Davul önünde. Ellerinle vur; ne kadar hızlı vurursan o kadar güçlü çalar.' : 'Davul hazır.' }; }
      const ayni = tur === 'piyano'; if (!ayni) { dur(); if (kayit?.L.length) kaydiBitir(); kayit = null; if (is.t !== 'piyano') tini = is.t; else tini = 'piyano'; sahneKur('piyano'); O.efekt('ac', kok.position); } else if (is.t !== 'piyano') return tiniYap(is.t); else { yerlestir(); return { soz: '' }; }
      const s = kok, h = await M.hazirla(tini, taban); if (kok !== s) return { soz: '' }; calTini = tini; M.titresim(tini); if (!h) return { soz: 'Piyanonun sesi hazırlanamadı.' }; const ilk = !ayar.get('calgi:tanitimP'); ayar.set('calgi:tanitimP', 1); return { soz: ilk ? 'Piyano önünde, on parmağınla çalabilirsin. Kenarındaki tutamaktan çimdikleyip taşırsın.' : `${ADI[tini]} hazır.` };
    }
    if (is.is === 'oktav') return oktav(is.n); if (is.is === 'tini') return tiniYap(is.t);
    if (is.is === 'yer') { if (is.onume) yerlestir(); else { if (is.y) yer.p.y = Math.max(0.3, yer.p.y + is.y); if (is.u) { v.copy(yer.p).sub(bas.konum).setY(0).normalize(); yer.p.addScaledVector(v, is.u); } } birakHepsi(); return { soz: '' }; }
    if (is.is === 'yazi') { yaziAc = is.ac; ayar.set('calgi:yazi', yaziAc); P?.yazi(taban, yaziAc); return { soz: '' }; }
    if (is.is === 'guc') { M.duzey(is.k); return { soz: '' }; }
    return { soz: '' };
  }

  function tick(dtK) {
    if (!kok || !M) return; const t = sn(), dt = Math.min(0.2, Math.max(0.004, t - tSon)); tSon = t; const dur_ = O.duraklat(); alfa += (hedefAlfa - alfa) * yari(dtK, 0.09); if (hedefAlfa - alfa < 0.004) alfa = hedefAlfa; tab.hedef = dur_ ? 0.3 : 1;
    (tur === 'piyano' ? egim.ic : egim).updateWorldMatrix(true, false); ters.copy((tur === 'piyano' ? egim.ic : egim).matrixWorld).invert(); tersK.copy(ters); hedefT.set(0, 0); hedefI.fill(0); hedefP.fill(0); tutamak(t);
    const tasiniyor = elD.sol.tut || elD.sag.tut; if (tasiniyor) { kok.position.copy(yer.p); kok.rotation.y = yer.yaw; } else { kok.position.lerp(yer.p, yari(dtK, 0.06)); kok.quaternion.slerp(q.setFromEuler(eu.set(0, yer.yaw, 0)), yari(dtK, 0.06)); }
    kok.updateMatrixWorld(true); ters.copy((tur === 'piyano' ? egim.ic : egim).matrixWorld).invert(); tersK.copy(ters); tab.tick(dtK, J.zaman);
    if (tur === 'piyano') { piyanoCal(dt, t, dur_ || alfa < 0.6); oynatAdim(t); P.u.uA.value = alfa; P.zaman(t); const uT = P.u.uT.value; uT.x += (hedefT.x - uT.x) * yari(dtK, 0.04); uT.y += (hedefT.y - uT.y) * yari(dtK, 0.04);
      for (let k = 0; k < 25; k++) { const h = hedefI[k]; iner[k] = h > iner[k] ? h : iner[k] + (h - iner[k]) * yari(dtK, 0.022); P.u.uD.value[k] = iner[k]; const pr = tut[k] ? 0.55 + 0.45 * tut[k].g : hedefP[k], o = P.u.uP.value[k]; P.u.uP.value[k] = pr > o ? pr : o + (pr - o) * yari(dtK, 0.07); } }
    else { davulCal(dt, t, dur_ || alfa < 0.6); oynatAdim(t); D.u.uA.value = alfa; D.tick(Math.min(0.033, dtK), t); }
  }
  return { yap, acik: () => !!tur, kapat, tick, _: { get M() { return M; }, get P() { return P; }, get D() { return D; }, get tab() { return tab; }, get kok() { return kok; }, get egim() { return egim; }, tut, parmak, elD, get taban() { return taban; }, get tini() { return calTini; }, get son() { return son; }, get oynat() { return oynat; }, get kayit() { return kayit; }, get tur() { return tur; }, yer } };
}
