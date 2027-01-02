// Havada piyano ve davul. Basma kararı basma.js, ses motor.js + tini.js, görünüm piyano.js / davul.js, düğmeler cizim/tabla.js.
import * as THREE from 'three';
import { Darbe, TUSLAR, OLCU, tusBul, gucu } from './basma.js';
import { piyanoGorunum, GEN, TUTX } from './piyano.js';
import { davulGorunum, PEDLER } from './davul.js';
import { motorKur } from './motor.js';
import { tablaKur, simge } from '../cizim/tabla.js';
const V3 = THREE.Vector3, IKI = ['sol', 'sag'], INIS = 0.010;
// Klavye: A S D F G H J K L Ş İ beyaz, üst sıradaki harfler siyah tuşlar (e.code: harfin klavyedeki yeri, dil düzeninden bağımsız)
const HARF = ['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY', 'KeyH', 'KeyU', 'KeyJ', 'KeyK', 'KeyO', 'KeyL', 'KeyP', 'Semicolon', 'Quote'], HARFYAZI = ['A', 'W', 'S', 'E', 'D', 'F', 'T', 'G', 'Y', 'H', 'U', 'J', 'K', 'O', 'L', 'P', 'Ş', 'İ'], DAVULTUS = { KeyD: 0, Space: 0, KeyS: 1, KeyA: 2, KeyF: 3, KeyJ: 4, KeyK: 4, KeyL: 5 };
const ADI = { piyano: 'Piyano', elektro: 'Elektro piyano', org: 'Org' };
const sn = () => performance.now() / 1000;

export default function kur(J, O) {
  const { bas, ayar, durum } = J, yari = O.yari; let M = null, tur = null, kok = null, egim = null, P = null, D = null, tab = null, silL = [], tini = ayar.get('calgi:tini', 'piyano'), calTini = 'piyano', taban = 48, yaziAc = ayar.get('calgi:yazi', true), tSon = 0, alfa = 0, hedefAlfa = 0, acilis = 0;
  if (!ADI[tini]) tini = 'piyano';
  const parmak = {}, elD = {}; for (const e of IKI) { parmak[e] = { d: new Darbe(0.45, 0.022), tus: -1, t0: 0 }; elD[e] = { d: new Darbe(0.6, 0.035) }; }
  const tut = TUSLAR.map(() => null), iner = new Float32Array(26), hedefI = new Float32Array(26), hedefP = new Float32Array(26); // tut[k]: {say, ses, serit, n, t0, g}
  const ters = new THREE.Matrix4(), v = new V3(), v2 = new V3(), a = new V3(), q = new THREE.Quaternion(), eu = new THREE.Euler(), yer = { p: new V3(), yaw: 0 }, iki = { var: false, a0: 0, yaw0: 0, o: new V3() };
  let son = { enst: '', L: [], tSon: -99, t0: 0 }, kayit = null, oynat = null, anim = []; const fareTus = { sol: -1, sag: -1 }, klavye = new Map();

  // ---- notalar
  const enst = () => tur === 'davul' ? 'davul' : calTini;
  function yaz(n, g) { const t = sn(); if (son.enst !== enst() || t - son.tSon > 6 || son.L.length > 1200) son = { enst: enst(), taban, L: [], t0: t, tSon: t }; son.tSon = t; const o = [t - son.t0, n, +g.toFixed(2), 0.12]; son.L.push(o); let r = null; if (kayit) { if (!kayit.L.length) { kayit.t0 = t; kayit.enst = enst(); kayit.taban = taban; } if (kayit.L.length < 1200 && kayit.enst === enst()) kayit.L.push(r = [t - kayit.t0, n, +g.toFixed(2), 0.12]); } return [o, r]; }
  function notaBas(k, g) { if (tut[k]) { tut[k].say++; return; } const n = taban + k, t = sn(); tut[k] = { say: 1, ses: M.cal(calTini, n, g, { pan: TUSLAR[k].x * 1.7 }), serit: P.seritBasla(k, g, t), t0: t, g, L: yaz(n, g) }; }
  function notaBirak(k) { const o = tut[k]; if (!o || --o.say > 0) return; tut[k] = null; const t = sn(); M.birak(o.ses); P?.seritBitir(o.serit, t); for (const e of o.L) if (e) e[3] = +(t - o.t0).toFixed(3); }
  function pedVur(i, x, z, g, sessiz) { const p = PEDLER[i], t = sn(); if (!sessiz) { M.cal('davul', p.ad, g, { pan: p.k[0] * 1.3 }); yaz(i, g); } D?.vur(i, x, z, g, t); }
  const birakHepsi = () => { for (const e of IKI) { const f = parmak[e]; if (f.tus >= 0) notaBirak(f.tus); f.tus = -1; f.d.sifirla(); elD[e].d.sifirla(); if (fareTus[e] >= 0) notaBirak(fareTus[e]); fareTus[e] = -1; } for (const k of klavye.values()) notaBirak(k); klavye.clear(); for (let k = 0; k < 25; k++) if (tut[k]) { tut[k].say = 1; notaBirak(k); } };

  // ---- sahne
  const yazi = (ad, metin, x, g, s, renk) => ({ ad, x, y: 0, g, h: 0.036, ciz(c, G, H, d) { c.font = J.yaziTipi('dar', 38); const w = c.measureText(metin).width, b = (G - w - (s ? 42 : 0)) / 2; if (s) simge(c, d.ic || s, b + 15, H / 2, 32, d.renk || renk); c.textAlign = 'left'; c.fillStyle = J.tema.yazi; c.fillText(d.metin || metin, b + (s ? 42 : 0), H / 2 + 2); } });
  const DUGP = [yazi('piyano', 'Piyano', -0.182, 0.054), yazi('elektro', 'Elektro', -0.125, 0.054), yazi('org', 'Org', -0.075, 0.040), yazi('inc', 'Oktav −', -0.017, 0.060), yazi('cik', 'Oktav +', 0.046, 0.060), yazi('kaydet', 'Kaydet', 0.1125, 0.066, 'kayit', '#ff6a6a'), yazi('dinlet', 'Dinlet', 0.1815, 0.066, 'cal', '#5dffb0')], DUGD = [yazi('kaydet', 'Kaydet', -0.035, 0.064, 'kayit', '#ff6a6a'), yazi('dinlet', 'Dinlet', 0.035, 0.064, 'cal', '#5dffb0')];
  const dugDurum = ad => ad === 'kaydet' ? { secili: !!kayit, ic: kayit ? 'dur' : 0, metin: kayit ? 'Bitir' : 0 } : ad === 'dinlet' ? { secili: !!oynat, ic: oynat ? 'dur' : 0, metin: oynat ? 'Dur' : 0, kapali: !oynat && !kayitBul() } : { secili: ad === tini, kapali: ad === 'inc' ? taban <= 24 : ad === 'cik' ? taban >= 72 : false };
  const dugBas = ad => { const r = ad === 'kaydet' ? (kayit ? kaydiBitir() : kaydaBasla()) : ad === 'dinlet' ? (oynat ? dur() : dinlet()) : ad === 'inc' || ad === 'cik' ? oktav(ad === 'cik' ? 1 : -1) : tiniYap(ad); if (r?.soz && ad !== 'kaydet' && ad !== 'dinlet') return; if (r?.soz) O.bildir(r.soz); };
  const duzlem = (g, y, ust) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(g, y), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.layers.set(31); ust.add(m); return m; };
  const isinli = (m, ol) => { Object.defineProperty(ol, 'etkin', { get: () => hedefAlfa > 0.5 }); ol.dokunulabilir = false; silL.push(J.etkilesim.kaydet(m, ol), () => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }); };
  function sahneKur(t) {
    sahneSil(); tur = t; kok = new THREE.Group(); J.kok.dunya.add(kok); egim = new THREE.Group(); kok.add(egim); alfa = 0; hedefAlfa = 1; const r0 = new V3(), tasi = { tutulabilir: true, tutBasla() { r0.copy(kok.position); tasi.o = null; }, tutTasi({ nokta }) { if (!tasi.o) tasi.o = r0.clone().sub(nokta); yer.p.copy(nokta).add(tasi.o); bakTir(); kok.position.copy(yer.p); } };
    if (t === 'piyano') {
      egim.rotation.x = 0.62; P = piyanoGorunum(J); P.tus.position.z = P.tus.position.y = 0; const ic = new THREE.Group(); ic.position.z = -OLCU.boy / 2; egim.add(ic); ic.add(P.tus); egim.ic = ic; P.serit.position.set(0, 0.075, -0.128); P.serit.rotation.x = -0.12; kok.add(P.serit); P.yazi(taban, yaziAc, HARFYAZI);
      const kl = duzlem(GEN, OLCU.boy, ic); kl.rotation.x = -Math.PI / 2; kl.position.set(0, OLCU.karaYuk * 0.5, OLCU.boy / 2); isinli(kl, { bas(w) { ters.copy(ic.matrixWorld).invert(); v.copy(w.nokta).applyMatrix4(ters); const k = tusBul(v.x, v.z); const e = w.el === 'sol' ? 'sol' : 'sag'; if (k >= 0) { if (fareTus[e] >= 0) notaBirak(fareTus[e]); fareTus[e] = k; notaBas(k, 0.62); } } });
      for (const s of [-1, 1]) { const m = duzlem(0.03, OLCU.boy, ic); m.rotation.x = -Math.PI / 2; m.position.set(s * TUTX, 0.01, OLCU.boy / 2); isinli(m, { ...tasi, ustunde() { P.u.uT.value[s < 0 ? 'x' : 'y'] = 0.7; } }); }
      tab = tablaKur(J, O, { gen: 0.438, yuk: 0.050, dugmeler: DUGP, durum: dugDurum, bas: dugBas }); tab.grup.position.set(0, 0.092, -0.085); tab.grup.rotation.x = -0.2;
    } else {
      D = davulGorunum(J); egim.add(D.mesh); PEDLER.forEach((p, i) => { const m = duzlem(p.r * 1.9, p.r * 1.9, egim), g = new THREE.Group(); g.position.fromArray(p.k); g.rotation.set(p.egim, p.don, 0, 'YXZ'); egim.add(g); g.add(m); m.rotation.x = -Math.PI / 2; isinli(m, { bas(w) { v.copy(w.nokta); g.worldToLocal(v); pedVur(i, v.x, v.z, 0.75); } }); });
      tab = tablaKur(J, O, { gen: 0.150, yuk: 0.050, dugmeler: DUGD, durum: dugDurum, bas: dugBas }); tab.grup.position.set(0, 0.30, -0.2); tab.grup.rotation.x = -0.1; tab.grup.scale.setScalar(1.7);
    }
    kok.add(tab.grup); tab.hedef = 1; yerlestir(); kok.updateMatrixWorld(true);
  }
  function sahneSil() { birakHepsi(); silL.forEach(f => f()); silL = []; P?.birak(); D?.birak(); tab?.birak(); kok?.removeFromParent(); P = D = tab = kok = egim = null; iner.fill(0); anim = []; }
  const yawBas = () => Math.atan2(-bas.ileri.x, -bas.ileri.z);
  function yerlestir() { const y = yawBas(), uz = tur === 'davul' ? 1.05 : 0.78; kok.scale.setScalar(tur === 'davul' ? 1.25 : 1.9); yer.yaw = y; yer.p.set(0, 0, -uz).applyAxisAngle(O.YUK, y).add(bas.konum); yer.p.y = Math.max(0.35, bas.konum.y - (tur === 'davul' ? 0.24 : 0.17)); kok.position.copy(yer.p); kok.rotation.set(0, yer.yaw, 0); }
  const bakTir = () => { v2.copy(yer.p).sub(bas.konum); if (Math.hypot(v2.x, v2.z) > 0.15) yer.yaw = Math.atan2(-v2.x, -v2.z); }; // hep oyuncuya dönük
  function kapat() { if (!M) return; if (kayit?.L.length > 3) kaydiBitir(); kayit = null; oynat = null; anim = []; sahneSil(); M.kapat(); M = null; tur = null; hedefAlfa = 0; }

  const hedefT = new THREE.Vector2(), tersK = new THREE.Matrix4(), m4 = new THREE.Matrix4();

  // ---- çalma
  // Kamerada parmağın derinliği güvenilmez: gözden parmağa uzanan doğru çalgının neresine düşüyorsa orası vurulur. Vuruş = hızlı iniş ve duruş.
  const isn = new THREE.Ray(), y0 = new THREE.Plane(new V3(0, 1, 0), 0), yukari = new V3();
  function parmakYeri(ad, M4) { const p = J.el.eklem(ad, 'index-finger-tip'); if (!p) return null; isn.origin.copy(bas.konum); isn.direction.copy(p).sub(bas.konum).normalize(); isn.applyMatrix4(M4); return isn.intersectPlane(y0, v); } // sonuç M4'ün yerel uzayında
  function vurusVar(ad, D, dt, t, dur) { const E = J.el; if (dur || E?.kaynak?.(ad) !== 'el' || !E.var(ad) || E.cimdik(ad) > 0.75 || (E.avuc(ad)?.kivrim[1] ?? 1) > 0.6) { D.sifirla(); return 0; } const p = E.eklem(ad, 'index-finger-tip'); yukari.crossVectors(bas.sag, bas.ileri); return D.adim(a.copy(p).sub(bas.konum).dot(yukari), dt, t); }
  function piyanoCal(dt, t, dur) {
    for (let e = 0; e < 2; e++) { const ad = IKI[e], f = parmak[ad], U = P.u.uU.value[e * 5 + 1], g = vurusVar(ad, f.d, dt, t, dur), var_ = !dur && J.el?.kaynak?.(ad) === 'el' && J.el.var(ad) && !!parmakYeri(ad, ters), k = var_ ? tusBul(v.x, v.z) : -1;
      if (k >= 0) U.set(v.x, v.z, 0.02, Math.min(1, U.w + dt * 8)); else U.w = 0;
      if (g && k >= 0) { if (f.tus >= 0) notaBirak(f.tus); f.tus = k; f.t0 = t; notaBas(k, gucu(g, 0.3, 2.2, 0.62)); } else if (f.tus >= 0 && (t - f.t0 > 0.45 || !var_)) { notaBirak(f.tus); f.tus = -1; } if (f.tus >= 0) hedefI[f.tus] = INIS; }
    for (const ad of IKI) { const k = fareTus[ad]; if (k < 0) continue; hedefI[k] = INIS; if (!J.el?.mesgul?.(ad) && t - (tut[k]?.t0 || 0) > 0.12) { notaBirak(k); fareTus[ad] = -1; } } for (const k of klavye.values()) hedefI[k] = INIS;
  }
  function davulCal(dt, t, dur) {
    const Y = D.u.uY.value; for (let i = 0; i < 6; i++) Y[i] *= 0.85;
    for (const ad of IKI) { const g = vurusVar(ad, elD[ad].d, dt, t, dur); if (dur || J.el?.kaynak?.(ad) !== 'el' || !J.el.var(ad)) continue; let en = 9, s = -1, x = 0, z = 0; for (let i = 0; i < 6; i++) { m4.copy(D.ters[i]).multiply(tersK); if (!parmakYeri(ad, m4)) continue; const u = Math.hypot(v.x, v.z) / (PEDLER[i].r + 0.02); if (u < 1 && u < en) { en = u; s = i; x = v.x; z = v.z; } } if (s < 0) continue; Y[s] = Math.max(Y[s], 0.7); if (g) pedVur(s, x, z, gucu(g, 0.4, 3, 0.75)); }
  }

  // ---- kayıt ve dinletme
  const kayitBul = () => son.L.length >= 3 ? son : ayar.get('calgi:kayit', null);
  function sakla(k) { const L = k.L.slice(0, 1200).map(([t, n, g, s]) => [+t.toFixed(3), n, g, s]), o = { enst: k.enst, taban: k.taban, L, z: Date.now() }; ayar.set('calgi:kayit', o); return ayar.get('calgi:kayit', null)?.z === o.z; }
  function kaydaBasla() { dur(); kayit = { L: [], t0: sn() }; tab?.yenile(); O.efekt('bildirim'); return { soz: 'Kaydediyorum, çal. Bitince “kaydı bitir” de.' }; }
  function kaydiBitir() { const k = kayit; kayit = null; tab?.yenile(); if (!k?.L.length) return { soz: 'Kayıtta nota yok.' }; son = { ...k, tSon: -99 }; const ok = sakla(k); O.efekt(ok ? 'onay' : 'hata'); return { soz: ok ? 'Kaydettim. “Çaldığımı dinlet” dersen çalarım.' : 'Kaydedemedim.' }; }
  function dur() { if (oynat) { for (const x of oynat.S) M?.birak(x); for (const x of anim) { if (x.acik) P?.seritBitir(x.serit, sn()); } oynat = null; anim = []; tab?.yenile(); return { soz: '' }; } return null; }
  async function dinlet() { if (kayit?.L.length) kaydiBitir(); kayit = null; dur(); const k = kayitBul(); if (!k?.L?.length) return { soz: 'Daha bir şey çalmadın.' }; const t = k.enst === 'davul' ? 'davul' : 'piyano'; if (tur !== t) sahneKur(t); if (t === 'piyano') { tini = ADI[k.enst] ? k.enst : 'piyano'; taban = k.taban ?? 48; P.yazi(taban, yaziAc, HARFYAZI); } const sahne = kok; await M.hazirla(t === 'davul' ? 'davul' : tini, taban); if (!M || kok !== sahne) return { soz: '' }; if (t === 'piyano') { calTini = tini; M.titresim(tini); } oynat = { L: k.L.slice().sort((x, y) => x[0] - y[0]), t0: sn() + 0.15 - k.L[0][0], i: 0, S: [], t }; tab.yenile(); return { soz: '' }; }
  function oynatAdim(t) {
    if (oynat) { const o = oynat; while (o.i < o.L.length && o.L[o.i][0] + o.t0 < t + 0.10) { const [z, n, g, s] = o.L[o.i++], b = z + o.t0, cz = M.c.currentTime + Math.max(0, b - t); if (o.t === 'davul') { o.S.push(M.cal('davul', PEDLER[n]?.ad, g, { pan: (PEDLER[n]?.k[0] || 0) * 1.3, zaman: cz })); anim.push({ k: n, t0: b, t1: b, g }); } else { const x = M.cal(calTini, n, g, { pan: ((n - taban - 12) * 0.014) * 1.7, zaman: cz }); M.birak(x, cz + s); anim.push({ k: n - taban, t0: b, t1: b + s, g, acik: false, serit: -1 }); } if (o.S.length > 40) o.S.splice(0, 20); } if (o.i >= o.L.length && !anim.length && t > o.L.at(-1)[0] + o.t0 + 0.6) { oynat = null; tab.yenile(); } }
    for (let i = anim.length - 1; i >= 0; i--) { const x = anim[i]; if (t < x.t0) continue; if (tur === 'davul') { pedVur(x.k, 0, PEDLER[x.k].r * 0.2, x.g, true); anim.splice(i, 1); continue; } const ic = x.k >= 0 && x.k < 25; if (!x.acik) { x.acik = true; if (ic) x.serit = P.seritBasla(x.k, x.g, t); } if (t >= x.t1) { if (ic) P.seritBitir(x.serit, t); anim.splice(i, 1); } else if (ic) { hedefI[x.k] = INIS; hedefP[x.k] = Math.max(hedefP[x.k], 0.5 + 0.5 * x.g); } }
  }

  // ---- ayarlar
  function oktav(n) { const e = taban; taban = n ? Math.min(72, Math.max(24, taban + 12 * n)) : 48; if (e === taban) return { soz: n > 0 ? 'En üstteyiz.' : n < 0 ? 'En alttayız.' : '' }; birakHepsi(); if (P) P.yazi(taban, yaziAc, HARFYAZI); if (M && tur === 'piyano') { M.hazirla(tini, taban); M.buda(tini, taban); } tab?.yenile(); return { soz: '' }; }
  async function tiniYap(t) { tini = t; ayar.set('calgi:tini', t); if (tur !== 'piyano') sahneKur('piyano'); tab.yenile(); await M.hazirla(t, taban); if (M && tini === t) { birakHepsi(); calTini = t; M.titresim(t); M.buda(t, taban); } return { soz: '' }; }

  async function yap(is) {
    if (is.is === 'kapat') { if (M) O.efekt('kapa'); kapat(); return { soz: '' }; }
    if (is.is === 'dur') { if (oynat) return dur(); if (kayit) return kaydiBitir(); birakHepsi(); if (is.kapa) { O.efekt('kapa'); kapat(); } return { soz: '' }; }
    const yeni = !M; M ||= motorKur(J);
    if (is.is === 'dinlet') { const r = await dinlet(); if (yeni && !tur) kapat(); return r; }
    if (is.is === 'kaydet') { if (kayit) return is.basla ? { soz: 'Zaten kaydediyorum.' } : kaydiBitir(); if (!is.basla && son.L.length >= 5 && sn() - son.tSon < 25) { const ok = sakla(son); O.efekt(ok ? 'onay' : 'hata'); return { soz: ok ? 'Son çaldığını kaydettim.' : 'Kaydedemedim.' }; } if (!tur) sahneKur('piyano'); return kaydaBasla(); }
    if (!tur && is.is !== 'ac') { kapat(); return { soz: 'Önce piyanoyu ya da davulu aç.' }; }
    if (is.is === 'ac') {
      if (is.t === 'davul') { const ayni = tur === 'davul'; if (!ayni) { dur(); if (kayit?.L.length) kaydiBitir(); kayit = null; sahneKur('davul'); O.efekt('ac', kok.position); } else yerlestir(); const s = kok; const h = await M.hazirla('davul'); if (kok !== s) return { soz: '' }; M.titresim('davul'); if (!h) return { soz: 'Davulun sesi hazırlanamadı.' }; const ilk = !ayar.get('calgi:tanitimD'); ayar.set('calgi:tanitimD', 1); return { soz: ayni ? '' : ilk ? O.tarif('Davul önünde. Elinle vur ya da klavyede A, S, D, J, K, L tuşlarına bas.', 'Davul önünde. Klavyede A, S, D, F, J, L tuşlarına bas ya da farenle tıkla.') : 'Davul hazır.' }; }
      const ayni = tur === 'piyano'; if (!ayni) { dur(); if (kayit?.L.length) kaydiBitir(); kayit = null; if (is.t !== 'piyano') tini = is.t; else tini = 'piyano'; sahneKur('piyano'); O.efekt('ac', kok.position); } else if (is.t !== 'piyano') return tiniYap(is.t); else { yerlestir(); return { soz: '' }; }
      const s = kok, h = await M.hazirla(tini, taban); if (kok !== s) return { soz: '' }; calTini = tini; M.titresim(tini); if (!h) return { soz: 'Piyanonun sesi hazırlanamadı.' }; const ilk = !ayar.get('calgi:tanitimP'); ayar.set('calgi:tanitimP', 1); return { soz: ilk ? O.tarif('Piyano önünde. Klavyenin harfleriyle çal ya da parmağınla tuşa vur.', 'Piyano önünde. Klavyenin harfleriyle ya da farenle çalabilirsin.') : `${ADI[tini]} hazır.` };
    }
    if (is.is === 'oktav') return oktav(is.n); if (is.is === 'tini') return tiniYap(is.t);
    if (is.is === 'yer') { if (is.onume) yerlestir(); else { if (is.y) yer.p.y = Math.max(0.3, yer.p.y + is.y); if (is.u) { v.copy(yer.p).sub(bas.konum).setY(0).normalize(); yer.p.addScaledVector(v, is.u); } } birakHepsi(); return { soz: '' }; }
    if (is.is === 'yazi') { yaziAc = is.ac; ayar.set('calgi:yazi', yaziAc); P?.yazi(taban, yaziAc, HARFYAZI); return { soz: '' }; }
    if (is.is === 'guc') { M.duzey(is.k); return { soz: '' }; }
    return { soz: '' };
  }

  function tick(dtK) {
    if (!kok || !M) return; const t = sn(), dt = Math.min(0.2, Math.max(0.004, t - tSon)); tSon = t; const dur_ = O.duraklat(); alfa += (hedefAlfa - alfa) * yari(dtK, 0.09); if (hedefAlfa - alfa < 0.004) alfa = hedefAlfa; tab.hedef = dur_ ? 0.3 : 1;
    (tur === 'piyano' ? egim.ic : egim).updateWorldMatrix(true, false); ters.copy((tur === 'piyano' ? egim.ic : egim).matrixWorld).invert(); tersK.copy(ters); hedefT.set(0, 0); hedefI.fill(0); hedefP.fill(0); kok.position.lerp(yer.p, yari(dtK, 0.06)); kok.quaternion.slerp(q.setFromEuler(eu.set(0, yer.yaw, 0)), yari(dtK, 0.06));
    kok.updateMatrixWorld(true); ters.copy((tur === 'piyano' ? egim.ic : egim).matrixWorld).invert(); tersK.copy(ters); tab.tick(dtK, J.zaman);
    if (tur === 'piyano') { piyanoCal(dt, t, dur_ || alfa < 0.6); oynatAdim(t); P.u.uA.value = alfa; P.zaman(t); const uT = P.u.uT.value; uT.x += (hedefT.x - uT.x) * yari(dtK, 0.04); uT.y += (hedefT.y - uT.y) * yari(dtK, 0.04);
      for (let k = 0; k < 25; k++) { const h = hedefI[k]; iner[k] = h > iner[k] ? h : iner[k] + (h - iner[k]) * yari(dtK, 0.022); P.u.uD.value[k] = iner[k]; const pr = tut[k] ? 0.55 + 0.45 * tut[k].g : hedefP[k], o = P.u.uP.value[k]; P.u.uP.value[k] = pr > o ? pr : o + (pr - o) * yari(dtK, 0.07); } }
    else { davulCal(dt, t, dur_ || alfa < 0.6); oynatAdim(t); D.u.uA.value = alfa; D.tick(Math.min(0.033, dtK), t); }
  }
  // klavyeyle çalma. Dönen true: tuş burada kullanıldı (H, F gibi kısayollar çalışmaz; boşluk piyanoda yine Jarvis’i dinletir)
  function tus(e, basti) {
    if (!tur || !M || e.ctrlKey || e.altKey || e.metaKey) return false;
    if (tur === 'davul') { const i = DAVULTUS[e.code]; if (i === undefined || e.code === 'Space') return false; if (basti && !O.duraklat() && alfa > 0.5) pedVur(i, 0, PEDLER[i].r * 0.2, e.shiftKey ? 1 : 0.75); return true; }
    if (basti && (e.code === 'KeyZ' || e.code === 'KeyX')) { oktav(e.code === 'KeyX' ? 1 : -1); return true; } const k = HARF.indexOf(e.code); if (k < 0) return false;
    if (!basti) { if (klavye.has(e.code)) { notaBirak(klavye.get(e.code)); klavye.delete(e.code); } return true; } if (!klavye.has(e.code) && !O.duraklat() && alfa > 0.5) { klavye.set(e.code, k); notaBas(k, e.shiftKey ? 0.95 : 0.66); } return true;
  }
  addEventListener('blur', () => { for (const k of klavye.values()) notaBirak(k); klavye.clear(); });
  return { yap, acik: () => !!tur, kapat, tick, tus, _: { get M() { return M; }, get P() { return P; }, get D() { return D; }, get tab() { return tab; }, get kok() { return kok; }, get egim() { return egim; }, tut, parmak, elD, get taban() { return taban; }, get tini() { return calTini; }, get son() { return son; }, get oynat() { return oynat; }, get kayit() { return kayit; }, get tur() { return tur; }, yer } };
}
