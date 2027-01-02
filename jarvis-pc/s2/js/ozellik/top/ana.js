// TOP: elde beliren, tutulup fırlatılan, avuçla itilen toplar; isteğe bağlı pota. Fizik: ../fizik.js, oda yüzeyleri: ../oda.js.
// Girdi yalnız O ve J.el üstünden; gözlüğe özgü tek çağrı oda düzlemleri (kare varsa). Fareyle de tutulur ve atılır.
import * as THREE from 'three';
import { Dunya, HizOlcer, levha, cember } from '../fizik.js';
import { odaKur } from '../oda.js';
import { sesKur, isiklarKur, renkler, rekorOku, Yer } from '../oyun/ortak.js';
import { toplarKur, potaKur, HALKA_R, BORU, LEV_G, LEV_Y } from './gorunum.js';
const V = () => new THREE.Vector3(), EN_COK = 6, IKI = ['sol', 'sag'], R_TOP = 0.095, R_BASKET = 0.108;
const EL_KURE = [['avuc', 0.044], ['middle-finger-phalanx-intermediate', 0.022], ['index-finger-tip', 0.013], ['pinky-finger-phalanx-intermediate', 0.02]]; // elin topa çarpan küreleri

export default function kur(J, O) {
  const { bas } = J, { yari, kis } = O, a = V(), b = V(), c = V(), n = V(), D = new Dunya(EN_COK), oda = odaKur(); D.sabit = oda.yuzeyler;
  let acikMi = false, S = null, E = null, G = null, P = null, yer = null, R = null, sayac = 0, ipucu = false, silindi = false, sesT = 0;
  const T = D.toplar.map((t, i) => ({ t, i, hal: 'yok', basket: 0, alfa: 0, olcek: 0, parla: 0, dogum: 0, el: null, ofs: V(), yuva: 0, p0: V(), cekT: 0, atis: -9, ust: false, sonSes: -9, don: 0 })); // hal: yok · elde · cek · asili · serbest · git
  const eller = {}; for (const ad of IKI) eller[ad] = { ad, no: ad === 'sol' ? 0 : 1, top: null, tur: '', olc: new HizOlcer(), kiv: 1, kivAz: 1, kivCok: 0, kivT: 0, cim: false, cimT: -9, var: false, uz: 0.6, tepe: 0, asagi: 0, kayip: 0, kure: EL_KURE.map(() => false), hedef: V() };

  // ================================================== aç / kapat
  function ac() { if (acikMi) return; acikMi = true; S = sesKur(J); E = isiklarKur(J); G = toplarKur(J, EN_COK); R = renkler(J); yer = new Yer(J); oda.sifirla(); oda.ortala(bas.konum.x, bas.konum.z, yer.aci); oda.tavanKoy(2.5); D.yer = -9.81; }
  function kapat() {
    if (!acikMi) return; acikMi = false; for (const o of T) { o.hal = 'yok'; o.el = null; o.t.acik = false; o.alfa = 0; } for (const ad of IKI) { eller[ad].top = null; eller[ad].cim = false; for (let k = 0; k < 4; k++) D.elSil(eller[ad].no * 4 + k); }
    potaSil(); G.birak(); E.birak(); S.birak(); G = E = S = null; oda.sifirla();
  }
  const canli = () => T.filter(o => o.hal !== 'yok' && o.hal !== 'git');

  // ================================================== top çıkarma
  function yeniTop() { let o = T.find(x => x.hal === 'yok'); if (!o) { o = T.filter(x => x.hal !== 'elde').sort((x, y) => x.dogum - y.dogum)[0]; if (!o) return null; } o.dogum = ++sayac; o.alfa = 0; o.olcek = 0; o.parla = 1; o.el = null; o.ust = false; o.atis = -9; o.t.q.set([0.2, 0.35, 0.1, 0.9]); o.t.wx = o.t.wy = o.t.wz = 0; return o; }
  const goruste = ad => { const A = O.avuc(ad); if (!A) return null; a.copy(A.nokta).sub(bas.konum); return a.length() < 0.95 && a.angleTo(bas.ileri) < 0.9 ? A : null; };
  const bosEl = () => { for (const ad of ['sag', 'sol']) if (!eller[ad].top && goruste(ad)) return eller[ad]; return null; };
  const YUVA = [0, 1, -1, 2, -2, 3];
  function yuvaBul() { for (let i = 0; i < EN_COK; i++) if (!T.some(o => o.hal === 'asili' && o.yuva === i)) return i; return 0; }
  const yuvaNokta = (h, i) => { const k = YUVA[i]; return yer.nokta(h, k * 0.26, -0.17, 0.72 - Math.abs(k) * 0.05); };
  function as(o) { o.hal = ''; o.yuva = yuvaBul(); o.hal = 'asili'; o.t.acik = true; o.t.tut = true; o.asT = J.zaman; }
  function ver(say, basket, at) {
    silindi = false; let n = 0; yer.kur(); for (let i = 0; i < say; i++) {
      const o = yeniTop(); if (!o) break; n++; o.basket = basket ? 1 : 0; o.t.r = basket ? R_BASKET : R_TOP; o.t.sek = basket ? 0.8 : 0.84; const H = i ? null : bosEl();
      if (at && !i) { yer.nokta(a, 0.25, -0.1, 2); yer.nokta(b, 0, -0.35, 0.5); const s = 0.85; D.birak(o.t, a.x, a.y, a.z, (b.x - a.x) / s, (b.y - a.y) / s - 0.5 * D.yer * s, (b.z - a.z) / s); o.hal = 'serbest'; o.atis = J.zaman; }
      else if (H) { elHedef(H, o); D.birak(o.t, H.hedef.x, H.hedef.y, H.hedef.z); tut(H, o, 'avuc'); o.ofs.set(0, 0, 0); } else { as(o); yuvaNokta(a, o.yuva); D.birak(o.t, a.x, a.y, a.z); o.t.tut = true; }
      const t = o.t; E.halka(t.x, t.y, t.z, null, t.r * 2.6, t.r * 1.05, 0.38, basket ? R.amber : R.buz); S.ton(330 + i * 60, 0.22, 0.09, { f2: 660 + i * 60, nokta: t, gec: i * 0.07 }); S.hava(500, 2200, 0.2, 0.06, { nokta: t, gec: i * 0.07 });
    } return n;
  }

  // ================================================== tutma ve fırlatma
  function elHedef(H, o) { // tutulan topun merkezi nerede durmalı
    const r = o ? o.t.r : R_TOP, A = O.avuc(H.ad); if (A) { H.hedef.copy(A.nokta).addScaledVector(A.normal, r * 0.94 + 0.012).addScaledVector(A.ileri, 0.02); if (H.tur === 'avuc') H.hedef.y += 0.004 * Math.sin(J.zaman * 2.4); return true; }
    const I = J.el?.isinHam?.(H.ad); if (!I || J.el.kaynak(H.ad) === 'el') return false; H.hedef.copy(I.baslangic).addScaledVector(I.yon, H.uz); return true;
  }
  function tut(H, o, tur) { if (o.el && o.el !== H) o.el.top = null; H.top = o; H.tur = tur; o.el = H; o.t.tut = true; o.t.acik = true; H.olc.sifirla(); H.tepe = 0; H.asagi = 0; H.kivCok = H.kiv; H.kayip = 0; o.hal = 'elde'; if (elHedef(H, o)) o.ofs.set(o.t.x, o.t.y, o.t.z).sub(H.hedef); o.parla = 1; if (tur !== 'avuc') O.efekt('tut', a.set(o.t.x, o.t.y, o.t.z), 0.6); }
  function birak(H, firlat = true) {
    const o = H.top; if (!o) return; H.top = null; o.el = null; const t = o.t, h = H.olc.hiz(0.08, 0.07), fare = true; let x = h[0], y = h[1], z = h[2]; if (!firlat) x = y = z = 0;
    const s = Math.hypot(x, y, z); if (fare && s > 0.25) { x = x * 0.5 + bas.ileri.x * s * 1.1; y = y * 0.75 + (P ? 1.7 : 0.6); z = z * 0.5 + bas.ileri.z * s * 1.1; } const k = s > 0.6 ? 1.12 : 1; n.set(x * k, y * k, z * k); if (P && s > 1.2) yardim(t, n);
    D.birak(t, t.x, t.y, t.z, n.x, n.y, n.z); t.yok = H.no; t.yokT = D.zaman + 0.32; o.hal = 'serbest'; o.ust = false; if (s > 0.9) { o.atis = J.zaman; a.set(n.x, 0, n.z); const w = Math.min(14, s * 2.2); if (a.lengthSq() > 1e-4) { a.normalize(); t.wx = -a.z * w; t.wz = a.x * w; } S.hava(700, 260 + s * 120, 0.16, Math.min(0.13, s * 0.02), { nokta: t }); } else o.atis = J.zaman; // geriye doğru hafif dönüş
    O.efekt('birak', a.set(t.x, t.y, t.z), 0.35);
  }
  // pota açıkken iyi bir atışa küçük yardım: aynı uçuş süresinde halkadan geçecek hıza, yakınsa yarı yarıya yaklaş
  function yardim(t, v) { const p = P.kok.position, dx = p.x - t.x, dz = p.z - t.z, u = Math.hypot(dx, dz), g = -D.yer; if (g < 1 || u < 0.4) return; const yy = v.y, h = p.y + 0.02 - t.y, d = yy * yy - 2 * g * h; if (d < 0) { if (yy < 1) return; } const sure = d > 0 ? (yy + Math.sqrt(d)) / g : yy / g, hx = dx / sure, hz = dz / sure, f = Math.hypot(hx - v.x, hz - v.z) / Math.max(1, Math.hypot(hx, hz)); if (f < 0.6) { const k = 0.85; v.x += (hx - v.x) * k; v.z += (hz - v.z) * k; if (d < 0) v.y += (Math.sqrt(2 * g * h) * 1.04 - yy) * k; } }
  // elin dibindeki top; yoksa nişan hizasındaki (yerdeki top eğilmeden gelsin)
  function yakinTop(H, tutus) {
    const A = O.avuc(H.ad), k = O.kavra(H.ad); let en = 1, s = null; if (!A && !k) return null; for (const o of T) { if (o.hal === 'yok' || o.hal === 'git' || o.hal === 'elde') continue; a.set(o.t.x, o.t.y, o.t.z); const pay = 0.045 + Math.min(0.06, Math.hypot(o.t.vx, o.t.vy, o.t.vz) * 0.014); let d = A ? a.distanceTo(A.nokta) - o.t.r - 0.03 : 9; if (k && A) d = Math.min(d, a.distanceTo(k) - o.t.r); if (d < pay && d < en) { en = d; s = o; } } return s;
  }
  function nisanTop(H) {
    const I = J.el?.isinHam?.(H.ad), k = O.kavra(H.ad), el = false; if (!k || !I) return null; let en = J.el?.kaynak?.(H.ad) === 'el' ? 0.2 : 0.14, s = null;
    for (const o of T) { if (o.hal !== 'serbest' && o.hal !== 'asili') continue; a.set(o.t.x, o.t.y, o.t.z); for (let y = 0; y < (el ? 2 : 1); y++) { if (!el) b.copy(I.baslangic); else if (y) b.copy(bas.konum); else b.copy(bas.konum).addScaledVector(bas.sag, H.no ? 0.17 : -0.17).setY(bas.konum.y - 0.2); if (el) n.copy(k).sub(b); else n.copy(I.yon); c.copy(a).sub(b); const u = c.length(), f = n.angleTo(c) - Math.atan(o.t.r / u) * 0.8; if (f < en) { en = f; s = o; } } } return s;
  }
  function cek(H, o) { o.hal = 'cek'; o.el = H; H.top = o; H.tur = 'cimdik'; o.cekT = 0; o.p0.set(o.t.x, o.t.y, o.t.z); o.t.tut = true; o.parla = 1; S.hava(400, 1800, 0.28, 0.07, { nokta: o.t }); E.halka(o.t.x, o.t.y, o.t.z, null, o.t.r, o.t.r * 2, 0.3, R.buz); }

  function elAdim(H, dt) {
    const E_ = J.el, A = O.avuc(H.ad), var_ = O.el(H.ad); let kiv = 0; if (A) for (let i = 1; i < 5; i++) kiv += A.kivrim[i] / 4;
    const cim = O.cimdikte(H.ad), cimBas = cim && !H.cim; H.cim = cim; if (cimBas) H.cimT = J.zaman; const cimTaze = cim && J.zaman - H.cimT < 0.14; // çimdik başladıktan hemen sonra da nişan aranır (parmaklar kapanırken el oynar)
    if (!var_) { H.var = false; for (let k = 0; k < 4; k++) D.elSil(H.no * 4 + k);
      if (H.top) { H.kayip += dt; const h = H.olc.hiz(); if (Math.hypot(h[0], h[1], h[2]) > 1.3) birak(H); else if (H.kayip > 0.35) { const o = H.top; H.top = null; o.el = null; if (o.hal === 'cek' || H.tur === 'avuc') as(o); else { o.hal = 'serbest'; D.birak(o.t, o.t.x, o.t.y, o.t.z); o.atis = J.zaman; } } } // hızlı savuruşta el çoğu kez tam bırakırken görüşten çıkar: atış say; durgunken kaybolursa düşür
      return; }
    // kavrama: parmaklar kapanıyorsa (bir topu kavrar gibi), ya da çimdik
    if (A) { H.kivT += dt; if (kiv < H.kivAz || H.kivT > 0.6) { H.kivAz = kiv; H.kivT = 0; } H.kiv = kiv; } const kapaniyor = A && (kiv > 0.62 || (kiv > 0.36 && kiv - H.kivAz > 0.12));
    if (!H.top) { const y = A && (kapaniyor || cimTaze) ? yakinTop(H) : null; if (y) tut(H, y, cim ? 'cimdik' : 'yumruk'); else if (cimTaze) { const u = nisanTop(H); if (u) { if (!A) { c.set(u.t.x, u.t.y, u.t.z); H.uz = kis(c.distanceTo(J.el.isinHam(H.ad).baslangic), 0.5, 0.9); } cek(H, u); } } }
    else if (H.top.hal === 'elde') {
      const o = H.top; H.kivCok = Math.max(H.kivCok - dt * 0.15, kiv);
      if (H.tur === 'avuc') { if (cimBas || kapaniyor) { H.tur = cimBas ? 'cimdik' : 'yumruk'; H.kivCok = kiv; O.efekt('tut', null, 0.4); } else { const h = H.olc.hiz(0.06, 0.02), s = Math.hypot(h[0], h[1], h[2]); H.tepe = Math.max(H.tepe * (1 - dt * 3), s); if (H.tepe > 1.7 && s < H.tepe * 0.72) { birak(H); return; } H.asagi = A && A.normal.y < -0.55 ? H.asagi + dt : 0; if (H.asagi > 0.16) { birak(H, false); return; } } }
      else if (H.tur === 'cimdik') { if (!cim) { if (A && kiv > 0.5) { H.tur = 'yumruk'; H.kivCok = kiv; } else { birak(H); return; } } } else if (kiv < 0.28 || (kiv < 0.55 && H.kivCok - kiv > 0.2)) { birak(H); return; }
    } else if (H.top.hal === 'cek' && !cim && H.top.cekT > 0.12 && kiv < 0.5) { const o = H.top, t = o.t; H.top = null; o.el = null; o.hal = 'serbest'; D.birak(t, t.x, t.y, t.z, (H.hedef.x - t.x) * 2, 0.8, (H.hedef.z - t.z) * 2); o.atis = J.zaman; }
    // elin itme küreleri: elde top yokken
    for (let k = 0; k < 4; k++) { const p = A && !H.top ? (k ? E_.eklem(H.ad, EL_KURE[k][0]) : A.nokta) : null; if (!p) { D.elSil(H.no * 4 + k); continue; } D.elKoy(H.no * 4 + k, p.x, p.y, p.z, EL_KURE[k][1], !H.var); } H.var = true;
  }

  // ================================================== pota
  function potaKoy() {
    yer.kur(); if (!P) { P = potaKur(J); P.a = 0; P.sayi = 0; P.seri = 0; P.rekor = rekorOku(J, 'pota'); P.parla = 0; P.k = 0; } yer.nokta(P.kok.position, 0, 0, 1.95); P.kok.position.y = kis(yer.y + 0.32, 1.3, 2.1); P.kok.rotation.y = yer.aci; P.kok.updateMatrixWorld(true);
    if (P.yuz) potaYuzSil(); const s = Math.sin(yer.aci), k = Math.cos(yer.aci), p = P.kok.position; P.yuz = [levha([p.x + s * P.zl, p.y + 0.19, p.z + k * P.zl], [s, 0, k], [k, 0, -s], [0, 1, 0], LEV_G / 2, LEV_Y / 2, { iz: 'pota', sek: 0.85, sur: 0.3 }), cember([p.x, p.y, p.z], [0, 1, 0], HALKA_R, BORU, { iz: 'halka', sek: 0.62, sur: 0.25 })]; oda.tavanKoy(3.6); surum = -1;
    P.ciz(P.sayi, P.rekor, false); E.halka(p.x, p.y, p.z, O.YUK, HALKA_R * 2, HALKA_R, 0.5, R.amber); S.ton(262, 0.4, 0.09, { f2: 523, nokta: p }); S.ton(784, 0.5, 0.05, { gec: 0.15, nokta: p });
  }
  function potaYuzSil() { const L = oda.yuzeyler; for (const y of P.yuz) { const i = L.indexOf(y); if (i >= 0) L.splice(i, 1); } P.yuz = null; }
  function potaSil() { if (!P) return; if (P.yuz) potaYuzSil(); P.birak(); P = null; oda.tavanKoy(2.5); }
  let surum = -1; // oda yüzeyleri yenilenince pota yüzeyleri yeniden eklenir
  function basket(o) { const p = P.kok.position; P.sayi++; P.seri++; if (P.seri > P.rekor) { P.rekor = P.seri; J.ayar.set('rekor:pota', P.seri); } P.parla = 1; P.k = 0.001; o.sayildi = J.zaman; P.ciz(P.sayi, P.rekor, true); S.hava(2600, 700, 0.3, 0.16, { nokta: p, q: 0.7 }); [523, 659, 784].forEach((f, i) => S.ton(f * Math.pow(2, Math.min(P.seri - 1, 7) / 12), 0.35, 0.09, { gec: 0.05 + i * 0.07, nokta: p })); E.halka(p.x, p.y, p.z, O.YUK, HALKA_R, HALKA_R * 2.1, 0.6, R.amber, 1, 0.0025); E.sac(p.x, p.y - 0.1, p.z, 22, 1.4, 0.8, { yon: a.set(0, -1, 0), yay: 0.8 }); }

  // ================================================== kare
  function carpmalar() {
    for (let i = 0; i < D.vurusSay; i++) { const v = D.vurus[i], o = T[v.top], t = J.zaman; const g = kis((v.hiz - 0.3) / 5, 0, 1);
      if (t - o.sonSes > 0.045 && t - sesT > 0.012) { o.sonSes = sesT = t; const gu = 0.03 + 0.24 * Math.pow(g, 0.8); if (v.iz === 'halka') { S.ton(880, 0.35, gu * 0.5, { nokta: v }); S.ton(1310, 0.22, gu * 0.3, { nokta: v }); } else if (v.tur === 'el') S.vurus(150, gu * 0.55, v, 0.8); else S.vurus((o.basket ? 82 : 128) * (v.iz === 'zemin' ? 1 : v.iz === 'masa' ? 1.35 : 1.15), gu, v, 0.25 + g * 0.6); }
      if (v.tur === 'yuzey' && v.iz !== 'halka' && g > 0.03) { n.set(v.nx, v.ny, v.nz); E.halka(v.x + v.nx * 0.004, v.y + v.ny * 0.004, v.z + v.nz * 0.004, n, 0.03, 0.09 + g * 0.22, 0.32 + g * 0.2, v.iz === 'sinir' || v.iz === 'tavan' || v.iz === 'duvar' ? R.ana : R.buz, 0.35 + g * 0.6); if (g > 0.45) E.sac(v.x, v.y, v.z, Math.round(4 + g * 9), 0.9 * g + 0.3, o.basket ? 0.7 : 0.1, { yon: n, yay: 0.9, omur: 0.3 }); }
      if (v.tur === 'el' && J.zaman - o.atis > 0.5) o.atis = J.zaman; }
  }
  function topAdim(o, dt) {
    const t = o.t; if (o.hal === 'yok') return; o.parla = Math.max(0, o.parla - dt * 2.5); const H = o.el;
    if (o.hal === 'git') { o.alfa = Math.max(0, o.alfa - dt * 4); o.olcek = Math.max(0.01, o.olcek - dt * 3.5); if (!o.alfa) { o.hal = 'yok'; t.acik = false; } return; }
    o.alfa = Math.min(1, o.alfa + dt * 6); o.olcek += (1 - o.olcek) * yari(dt, 0.06);
    if (o.hal === 'elde' && H) { if (elHedef(H, o)) { o.ofs.multiplyScalar(Math.pow(0.5, dt / 0.035)); t.x = t.ox = H.hedef.x + o.ofs.x; t.y = t.oy = Math.max(t.r, H.hedef.y + o.ofs.y); t.z = t.oz = H.hedef.z + o.ofs.z; H.olc.ekle(J.zaman, H.hedef.x, H.hedef.y, H.hedef.z); const h = H.olc.hiz(); t.vx = h[0]; t.vy = h[1]; t.vz = h[2]; } o.parla = Math.max(o.parla, 0.25); }
    else if (o.hal === 'cek' && H) { o.cekT = Math.min(1, o.cekT + dt / (J.el?.kaynak?.(H.ad) === 'fare' ? 0.07 : 0.2)); if (elHedef(H, o)) { const k = o.cekT * o.cekT * (3 - 2 * o.cekT); a.copy(o.p0).lerp(H.hedef, k); a.y += Math.sin(k * 3.1416) * 0.12; t.x = t.ox = a.x; t.y = t.oy = a.y; t.z = t.oz = a.z; t.wx = t.wz = 0; } if (o.cekT >= 1) { if (H.cim || H.kiv > 0.5) tut(H, o, H.cim ? 'cimdik' : 'yumruk'); else birak(H, false); } }
    else if (o.hal === 'asili') { yuvaNokta(a, o.yuva); a.y += Math.sin(J.zaman * 1.7 + o.i) * 0.008; const k = yari(dt, 0.09); t.x += (a.x - t.x) * k; t.y += (a.y - t.y) * k; t.z += (a.z - t.z) * k; t.ox = t.x; t.oy = t.y; t.oz = t.z; t.vx = t.vy = t.vz = 0; don(t, 0.5 * dt);
      for (const ad of IKI) { const A = O.avuc(ad), h = A && J.el.hiz(ad); if (!A || eller[ad].top || !h || h.length() < 0.55) continue; b.set(t.x, t.y, t.z); if (b.distanceTo(A.nokta) < t.r + 0.05) { o.hal = 'serbest'; D.birak(t, t.x, t.y, t.z, h.x * 1.2, h.y * 1.2, h.z * 1.2); o.atis = J.zaman; S.vurus(150, 0.1, t, 0.7); break; } } }
    else if (o.hal === 'serbest') {
      if (P) { const p = P.kok.position, y = t.y - p.y, d = Math.hypot(t.x - p.x, t.z - p.z); if (o.ust && y <= 0 && y > -0.35) { o.ust = false; if (t.vy < 0 && d < HALKA_R * 0.8) basket(o); } else if (y > 0 && d < HALKA_R * 2.5) o.ust = true; else if (y < 0 || d > HALKA_R * 3) o.ust = false; }
      const gec = J.zaman - o.atis, uz = Math.hypot(t.x - bas.konum.x, t.z - bas.konum.z); if (!Number.isFinite(t.x + t.y + t.z)) { D.birak(t, bas.konum.x, 1, bas.konum.z - 0.6); don0(t); }
      if (oda.disinda(t.x, t.y, t.z)) geri(o); else if (P && ((gec > 1.2 && t.yerde > 0.9) || gec > 6)) { if (!(o.sayildi > o.atis) && P.seri && o.atis > 0) P.seri = 0; geri(o); } else if (!P && D.yer !== 0 && t.yerde > 9 && uz > 2.6) geri(o);
    }
  }
  const don0 = t => { t.q[0] = t.q[1] = t.q[2] = 0; t.q[3] = 1; }, don = (t, w) => { const s = Math.sin(w / 2), k = Math.cos(w / 2), q = t.q, x = q[0], y = q[1], z = q[2], W = q[3]; q[0] = k * x + s * z; q[1] = k * y + s * W; q[2] = k * z - s * x; q[3] = k * W - s * y; };
  function geri(o) { as(o); o.parla = 1; S.hava(500, 1500, 0.22, 0.05, { nokta: o.t }); } // kaybolan ya da uzakta duran top önüne süzülür
  function tick(dt, t, kare) {
    if (!acikMi) return; const ref = kare && J.ayar.get('odaTani') ? J.isleyici.xr.getReferenceSpace?.() : null; oda.tick(t, bas.konum.x, bas.konum.z, ref ? kare : null, ref); if (P?.yuz && surum !== oda.surum) { surum = oda.surum; for (const y of P.yuz) if (!oda.yuzeyler.includes(y)) oda.yuzeyler.push(y); }
    yer.tick(dt); const dur = O.duraklat(); E.basla(); if (!dur) { for (const ad of IKI) elAdim(eller[ad], dt); for (const o of T) topAdim(o, dt); D.adim(dt); carpmalar(); if (silindi && !P && !T.some(o => o.hal !== 'yok')) { kapat(); O.bitti('top'); return; } }
    G.basla(); for (const o of T) { if (o.hal === 'yok') continue; D.ara(o.t, a); G.ekle(a.x, a.y, a.z, o.t.r * Math.max(0.01, o.olcek), o.t.q, o.basket, o.parla, o.alfa * (dur ? 0.3 : 1), oda.taban(a.x, a.y, a.z)); } G.bitir();
    if (P) { P.a += (1 - P.a) * yari(dt, 0.12); P.alfa(P.a * (dur ? 0.25 : 1)); const on = P.parla > 0; P.parla = Math.max(0, P.parla - dt * 1.4); P.u.uParla.value = P.parla; if (P.k > 0) { P.k += dt * 1.3; if (P.k >= 1) P.k = 0; } P.u.uK.value = P.k; if (on && !P.parla) P.ciz(P.sayi, P.rekor, false); }
    E.bitir();
  }

  // ================================================== sözler
  function odaTani(ac) {
    return { soz: 'Odanı yalnız gözlük tanıyabiliyor Mali. Burada toplar çevredeki görünmez duvarlardan seker.' }; const on = false; if (!ac) { oda.sifirla(); oda.ortala(bas.konum.x, bas.konum.z); return { soz: 'Oda tanımayı kapattım. Toplar senin çevrendeki görünmez sınırdan seker.' }; }
    if (on && oda.gercek.length) return { soz: `Odanı zaten görüyorum: ${oda.gercek.filter(y => y.iz === 'duvar').length} duvar, ${oda.masa} masa ya da eşya.` };
    return { soz: 'Oda tanımayı açtım. Gözlükten çıkıp yeniden girince Quest izin sorabilir; izin verirsen ve odan taranmışsa toplar duvarlarından da seker.' };
  }
  const YS = { 0: 'Yerçekimi kapalı.', 1.62: 'Ay yerçekimi.', 9.81: 'Normal yerçekimi.' };
  function yap(is) {
    if (is.is === 'kapat') return 'oda' in is ? odaTani(is.oda) : (kapat(), { soz: '' });
    const ilk = !acikMi; ac(); const k = canli().length;
    if (is.is === 'yer') { if (!k) ver(1, false); D.yer = -is.g; if (!is.g) for (const o of T) if (o.hal === 'serbest') o.t.vy += 0.25; S.ton(is.g ? 300 : 600, 0.5, 0.08, { f2: is.g ? 150 : 1200 }); return { soz: YS[is.g] }; }
    if (is.is === 'pota') { potaKoy(); if (!k) ver(1, true); return { soz: k || !ilk ? 'Pota karşında.' : O.tarif('Pota karşında. Topu çimdikle tut, yukarı savurup bırak.', 'Pota karşında. Topu tut, yukarı savurup bırak.') }; }
    if (is.is === 'potaYok') { potaSil(); return { soz: '' }; } if (is.is === 'sifirla') { if (P) { P.sayi = P.seri = 0; P.ciz(0, P.rekor, false); } return { soz: '' }; }
    if (is.is === 'sil') { for (const o of T) if (o.hal !== 'yok') { if (o.el) o.el.top = null; o.el = null; o.hal = 'git'; o.t.tut = true; } silindi = true; O.efekt('kapa'); return { soz: '' }; }
    if (is.is === 'topla') { yer.kur(); if (!k) { ver(1, false); return { soz: '' }; } for (const o of T) if (o.hal === 'serbest') geri(o); return { soz: '' }; }
    const dolu = k + is.say > EN_COK, n = ver(is.say, is.tur === 'basket', is.at); if (!ipucu) { ipucu = true; return { soz: is.at ? 'Yakala Mali!' : O.tarif('Al Mali. Çimdikle tut, savurup bırak.', 'Al Mali. Farenle tut, savurup bırak.') }; } return { soz: dolu && n ? 'En çok altı top olabiliyor, eskilerini yeniden verdim.' : '' };
  }
  return { yap, kapat, tick, acik: () => acikMi, _: { T, D, oda, eller, get P() { return P; }, get yer() { return yer; } } };
}
