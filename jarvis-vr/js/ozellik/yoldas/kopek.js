// ROBOT KÖPEK: yere basar (ayakları kaymaz), çağırınca gelir, okşanır, top getirir, numara yapar, masaya çıkar. Tek çizim; gölge ve ışıklar ortak havuzda.
// Başka bir sahne (oyun, çizim…) açılınca kenara çekilip uzanır. Bütün hareket yordamsal: adım döngüsü + iki kemikli bacak çözümü.
import * as THREE from 'three';
import { yoldasMalzeme, boya, vekil } from './govde.js';
import { kopekKalibi, KEMIK as B, KEMIK_SAYI, OLCU as Ö } from './kopek-kalip.js';
import { Dunya, HizOlcer } from '../fizik.js';
import { ADLAR } from './komut.js';
const V = () => new THREE.Vector3(), M4 = () => new THREE.Matrix4(), TAU = 6.283185, sar = a => a - Math.round(a / TAU) * TAU, IKI = ['sol', 'sag'], YUK = new THREE.Vector3(0, 1, 0), YR = Ö.boy / 2;
// duruşlar: ön/arka kalça yüksekliği, ayakların kalçaya göre ileri payı, gövde merkezinin kayması, boyun eğimi
const DURUS = { ayakta: [0.262, 0.256, 0, -0.01, 0, 0], otur: [0.276, 0.104, -0.005, 0.075, 0.03, -0.1], yat: [0.092, 0.084, 0.266, 0.060, 0, 0.05], uyku: [0.086, 0.082, 0.266, 0.060, 0, 0.72], egil: [0.115, 0.268, 0.215, -0.02, -0.01, -0.35], uzan: [0.455, 0.236, 0, 0, -0.062, 0.1], comel: [0.17, 0.165, 0, 0, 0, 0] };
const SIRA = [0, 0.5, 0.5, 0]; // tırıs: çapraz ayaklar birlikte (ön sol, ön sağ, arka sol, arka sağ)

export default function kopekKur(J, O, ort) {
  const { bas } = J, { yari, kis } = O, { S, yer, isik } = ort, a = V(), b = V(), c = V(), d = V(), e = V(), ileri = V(), sol = V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m = M4(), donF = M4(), eul = new THREE.Euler(0, 0, 0, 'YXZ');
  const mal = yoldasMalzeme(J, { kemik: KEMIK_SAYI, goz: Ö.goz }), geo = kopekKalibi(), ag = new THREE.Mesh(geo, mal), U = mal.uniforms, K = U.uKemik.value; ag.name = 'robot-kopek'; ag.frustumCulled = false; ag.userData.isinYok = true; J.kok.dunya.add(ag); U.uGor.value = 0;
  const buz = [0.56, 0.91, 1], amber = [1, 0.71, 0.33]; const renk = () => { boya(mal, J.tema); new THREE.Color().setStyle(J.tema.buz, THREE.LinearSRGBColorSpace).toArray(buz); new THREE.Color().setStyle(J.tema.amber, THREE.LinearSRGBColorSpace).toArray(amber); }; renk();

  const k = { x: 0, z: 0, y0: 0, yon: 0, hiz: 0, donH: 0, ol: 1, zipla: 0, flip: 0, hal: 'gel', durus: 'ayakta', P: [...DURUS.ayakta], t0: 0, hedef: V(), hedefVar: false, kos: false, bak: V(), bakTur: 'kullanici', by: 0, bp: 0, br: 0, yatis: 0, sevgi: 0, salla: 0, uzanK: 1, nese: 0.6, saskin: 0, kulak: 0, faz: 0, kuyrukF: 0, goz: 1, gozT: 2, kirp: 1, gor: 0, gorH: 1, cene: 0, havT: -9, bosT: 0, sonra: null, yapT: 0, numara: '', nT: 0, masa: null, atla: null, pati: 0, patiH: V(), kenar: false, oksaT: -9, uz: 9, getirme: +J.ayar.get('yoldas:getirme', 0) || 0 };
  const ayak = [0, 1, 2, 3].map(i => ({ i, on: i < 2, s: i % 2 ? -1 : 1, P: V(), S: V(), T: V(), H: V(), F: V(), E: V(), k: -1, ciz: V() }));
  const eller = { sol: { p: V(), var: false, ok: false }, sag: { p: V(), var: false, ok: false } }; let kapaniyor = false, bitti = false, okSes = null;

  // ================================================== top
  const D = new Dunya(1), top = D.toplar[0], olc = new HizOlcer(); D.sabit = yer.oda.yuzeyler; top.r = Ö.top; top.sek = 0.72; top.sur = 0.6;
  const t = { hal: 'yok', el: null, yakin: false, k: 0, t0: 0, olcek: 0, p: V(), kaynak: '', oyun: false }, tv = vekil(0.15, 0.15, 0.05); tv.visible = false; J.kok.dunya.add(tv);
  const tol = { ad: 'yoldas-top', etiket: 'Top', ses: false, etkin: false, tutulabilir: true, savrulur: false, dokunulabilir: false, ustunde() { t.ust = J.zaman; },
    tutBasla(v) { if (O.duraklat()) return; t.hal = 'elde'; t.el = v.el; t.yakin = v.yakin; t.k = 0; t.t0 = J.zaman; t.p.set(top.x, top.y, top.z); t.nokta = v.nokta; top.tut = true; top.acik = true; olc.sifirla(); O.efekt('tut', t.p, 0.6); k.nese = 1; },
    tutTasi(v) { t.kaynak = v.kaynak; if (t.hal === 'elde') { c.copy(v.nokta); t.hedefVar = true; (t.hedef ||= V()).copy(v.nokta); } },
    tutBitti(v) { if (t.hal !== 'elde') return; const h = olc.hiz(0.08, 0.07); let x = h[0], y = h[1], z = h[2]; const s = Math.hypot(x, y, z); if (v.iptal && s < 1.2) { sun(); return; } if (t.kaynak === 'fare') { x = x * 0.4 + bas.ileri.x * (1.2 + s * 0.8); y = y * 0.5 + 1.2; z = z * 0.4 + bas.ileri.z * (1.2 + s * 0.8); } const g = Math.hypot(x, y, z), u = g > 6.5 ? 6.5 / g : 1; D.birak(top, top.x, top.y, top.z, x * u, y * u, z * u); t.hal = 'serbest'; t.t0 = J.zaman; t.el = null; if (g > 0.8) { S.hava(600, 300 + g * 90, 0.15, Math.min(0.1, g * 0.02), { nokta: top }); k.t0 = J.zaman; } O.efekt('birak', c.set(top.x, top.y, top.z), 0.3); } };
  const tSil = J.etkilesim.kaydet(tv, tol);
  function sun() { t.hal = 'sunum'; t.t0 = J.zaman; top.acik = true; top.tut = true; } // topu kullanıcının eline yakın bir yere süzdür
  function topVer() { if (t.hal === 'yok') { t.olcek = 0; sunNokta(a); D.birak(top, a.x, a.y, a.z); } t.oyun = true; sun(); S.ton(440, 0.2, 0.07, { f2: 880, nokta: top }); }
  function topSil() { t.hal = 'yok'; t.oyun = false; top.acik = false; tol.etkin = false; tv.visible = false; }
  const sunNokta = h => { h.set(bas.ileri.x, 0, bas.ileri.z); if (h.lengthSq() < 1e-3) h.set(0, 0, -1); h.normalize(); return h.set(bas.konum.x + h.x * 0.44 - h.z * 0.17, Math.max(0.35, bas.konum.y - 0.36), bas.konum.z + h.z * 0.44 + h.x * 0.17); };

  // ================================================== sesler (kısa, sentez)
  const hav = (n = 1, ince = 1) => { for (let i = 0; i < n; i++) { const g = i * 0.24, f = 300 * ince / Math.sqrt(k.ol); S.ton(f * 1.25, 0.13, 0.13, { tur: 'sawtooth', f2: f * 0.72, gec: g, nokta: kafaN }); S.ton(f * 2.5, 0.09, 0.05, { tur: 'square', f2: f * 1.5, gec: g, nokta: kafaN }); S.hava(1400, 520, 0.11, 0.10, { gec: g, nokta: kafaN, q: 0.9 }); } k.havT = J.zaman; k.havN = n; };
  const cik = (f = 900, f2 = 1300, s = 0.12, guc = 0.05) => S.ton(f, s, guc, { f2, nokta: kafaN });
  const pat = (x, z, g) => { S.hava(900, 380, 0.03, g, { nokta: a.set(x, k.y0, z), q: 1.4 }); };
  const kafaN = V();

  // ================================================== hedef ve yürüme
  const git = (x, z, kos = false, pay = 0) => { k.hedef.set(x, 0, z); if (!k.masa) yer.icerde(k.hedef, 0.3); else yer.masaKis(k.masa, k.hedef, 0.13 * k.ol + 0.02); k.hedefVar = true; k.kos = kos; k.pay = pay; if (k.durus !== 'ayakta') k.durus = 'ayakta'; };
  function yanim(h, uz = 0.95, yan = 0.18) { a.set(bas.ileri.x, 0, bas.ileri.z); if (a.lengthSq() < 0.02) a.set(Math.sin(k.yon + Math.PI), 0, Math.cos(k.yon + Math.PI)); a.normalize(); return h.set(bas.konum.x + a.x * uz + a.z * -yan, 0, bas.konum.z + a.z * uz + a.x * yan); }
  const kulUz = () => Math.hypot(bas.konum.x - k.x, bas.konum.z - k.z), kulYon = () => Math.atan2(bas.konum.x - k.x, bas.konum.z - k.z);
  function don(hedefYon, dt, hizi) { const f = sar(hedefYon - k.yon), w = kis(f * 7, -hizi, hizi); k.donH += (w - k.donH) * yari(dt, 0.05); if (Math.abs(k.donH * dt) > Math.abs(f)) k.donH = f / dt; k.yon = sar(k.yon + k.donH * dt); return Math.abs(f); }
  function yuru(dt) {
    let vH = 0; if (k.hedefVar) { let dx = k.hedef.x - k.x, dz = k.hedef.z - k.z; const uz = Math.hypot(dx, dz); if (uz < 0.03 + k.pay) { k.hedefVar = false; } else {
      if (!k.masa) { const ux = bas.konum.x - k.x, uz2 = bas.konum.z - k.z, il = (ux * dx + uz2 * dz) / uz, yan = (ux * dz - uz2 * dx) / uz, R = 0.46; if (il > 0 && il < uz && Math.abs(yan) < R) { const g = (yan > 0 ? -1 : 1) * (R - Math.abs(yan)) * 2.2 * Math.min(1, 0.5 / Math.max(0.15, il)), x = dx; dx += dz / uz * g; dz -= x / uz * g; } } // kullanıcının içinden geçme, çevresinden dolan
      const f = don(Math.atan2(dx, dz), dt, k.kos ? 7 : 4.5), enH = (k.kos ? 2.1 : 0.85) * Math.sqrt(k.ol); vH = Math.min(enH, 0.12 + uz * 3.2) * Math.pow(Math.max(0, Math.cos(f)), 2); if (f > 1.2) vH = 0; } }
    k.hiz += kis(vH - k.hiz, -7 * dt, (k.kos ? 5 : 2.6) * dt); if (k.hiz < 0.004) k.hiz = 0; k.x += Math.sin(k.yon) * k.hiz * dt; k.z += Math.cos(k.yon) * k.hiz * dt;
    if (!k.hedefVar && k.yuz !== null && k.numara !== 'don') { const h = k.yuz === 'kullanici' ? kulYon() : k.yuz; if (Math.abs(sar(h - k.yon)) > (k.durus === 'ayakta' ? 0.12 : 0.5) || Math.abs(k.donH) > 0.2) don(h, dt, k.durus === 'ayakta' ? 3.6 : 2); else k.donH = 0; } else if (!k.hedefVar && k.numara !== 'don') k.donH *= 1 - yari(dt, 0.04);
  }

  // ================================================== davranış
  const hale = h => { k.hal = h; k.t0 = J.zaman; k.bosT = 0; }, gecen = () => J.zaman - k.t0;
  function gel(kos = true) { k.masa && masadanIn(); yanim(a); git(a.x, a.z, kos || kulUz() > 2); k.yuz = 'kullanici'; k.bakTur = 'kullanici'; k.sonra = k.varis || 'otur'; k.varis = null; hale('gel'); }
  function numaraYap(ad) { k.numara = ad; k.nT = 0; k.hedefVar = false; k.bosT = 0; if (ad !== 'don') k.yuz = 'kullanici'; }
  function masayaCik(M) { yer.masaNokta(M, a, 0.14); k.atla = { t: 0, x0: k.x, z0: k.z, y0: k.y0, x1: a.x, y1: M.y, z1: a.z, o0: k.ol, o1: 0.5, masa: M, yon0: k.yon }; k.hedefVar = false; k.durus = 'comel'; k.numara = ''; cik(500, 900, 0.16); }
  function masadanIn(x, z) { const M = k.masa || k.atla?.masa; if (!M) return; if (x === undefined) { yanim(a, 1.0, 0.3); x = a.x; z = a.z; } a.set(x, 0, z); yer.icerde(a, 0.3); k.atla = { t: 0, x0: k.x, z0: k.z, y0: k.y0, x1: a.x, y1: 0, z1: a.z, o0: k.ol, o1: 1, masa: null, yon0: k.yon }; k.hedefVar = false; k.durus = 'comel'; k.numara = ''; }
  function atlama(dt) { const A = k.atla; if (A.t === 0) { const h = Math.atan2(A.x1 - A.x0, A.z1 - A.z0); if (don(h, dt, 8) > 0.15 && (A.bek = (A.bek || 0) + dt) < 0.7) return; } const o = A.t; A.t = Math.min(1, A.t + dt / 0.62); const q1 = A.t, s = q1 * q1 * (3 - 2 * q1); k.x = A.x0 + (A.x1 - A.x0) * s; k.z = A.z0 + (A.z1 - A.z0) * s; k.y0 = A.y0 + (A.y1 - A.y0) * s; k.zipla = Math.sin(q1 * Math.PI) * (0.14 + 0.16 * Math.abs(A.y1 - A.y0)); k.ol = A.o0 + (A.o1 - A.o0) * s; k.durus = q1 > 0.8 ? 'comel' : 'ayakta'; if (!o) S.hava(500, 1300, 0.2, 0.06, { nokta: kafaN }); if (A.t >= 1) { k.masa = A.masa; k.atla = null; k.zipla = 0; k.durus = 'ayakta'; pat(k.x, k.z, 0.1); for (const A2 of ayak) A2.k = -1; for (const f of ayak) ayakEv(f, f.P); k.yuz = 'kullanici'; k.sonra = null; hale('yaninda'); if (k.masa) k.nese = 1; } }

  function davran(dt) {
    const uz = k.uz = kulUz(); k.bosT += dt; const sahne = J.ozellik?.aktif && J.el?.sahne; // başka bir sahne elleri kullanıyor: kenara çekil
    if (sahne && !k.kenar) { k.kenar = true; if (t.hal !== 'yok') topSil(); if (!k.masa && !k.atla) { yanim(a, 1.5, 1.15); git(a.x, a.z); k.sonra = 'yat'; k.yuz = 'kullanici'; hale('kenar'); } } else if (!sahne && k.kenar) { k.kenar = false; if (k.hal === 'kenar') gel(false); }
    if (k.atla) { atlama(dt); return; }
    if (k.numara) { numara(dt); return; }
    if (t.oyun && !k.kenar) { oyun(dt); return; }
    if (k.hal === 'cikis') { if (!k.hedefVar || gecen() > 2.6) { k.gorH = 0; if (k.gor <= 0) bitti = true; } return; }
    if (k.hal === 'gel' || k.hal === 'git' || k.hal === 'kenar') { if (!k.hedefVar && k.hiz < 0.05) { const s = k.sonra; k.sonra = null; if (k.hal !== 'kenar') hale('yaninda'); if (s) { k.durus = s; if (s === 'otur') { cik(700, 1100, 0.14); } } } else if (k.hal === 'gel') { yanim(a); if (Math.hypot(a.x - k.hedef.x, a.z - k.hedef.z) > 0.7) git(a.x, a.z, k.kos); } return; }
    if (k.hal === 'bekle') return; // "bekle" dendi: yerinden kıpırdama
    // yanında: uzaklaşırsan peşinden gelir, uzun süre ilgilenmezsen uzanır, sonra uyur
    if (k.durus === 'uyku' && uz < 0.75 && elYakin(0.35)) { k.durus = 'otur'; k.bosT = 0; cik(600, 1000, 0.2); }
    if (!k.masa && !k.kenar && uz > 2.1) { gel(uz > 3); return; } if (!k.masa && uz < 0.42) { a.set(k.x - bas.konum.x, 0, k.z - bas.konum.z).normalize(); git(bas.konum.x + a.x * 0.8, bas.konum.z + a.z * 0.8); return; } // üstüne basma: geri çekil
    if (k.bosT > 130) { if (k.durus !== 'uyku' && J.durum.jarvis !== 'dinliyor') k.durus = 'uyku'; } else if (k.bosT > 45 && k.durus === 'otur') k.durus = 'yat';
    else if (k.durus === 'ayakta' && k.bosT > 3) k.durus = 'otur';
    // elini başının üstüne uzatırsan kalkıp eline değer (oturan kullanıcı eğilmesin)
    const h = ustEl(); k.ustT = h && h.hiz < 0.5 && h.p.distanceTo(kafaN) > 0.13 * k.ol ? (k.ustT || 0) + dt : 0; if (h && !k.kenar && (k.durus === 'uzan' || (k.ustT > 0.45 && h.p.y - k.y0 > 0.57 * k.ol))) { k.uzanT = J.zaman; k.uzanK = kis(((h.p.y - k.y0) / k.ol - 0.48) / 0.23, 0.25, 1); if (k.durus !== 'uzan') { k.durus = 'uzan'; k.bosT = 0; cik(500, 800, 0.12); } } else if (k.durus === 'uzan' && J.zaman - (k.uzanT || 0) > 0.7) { k.durus = 'otur'; }
  }
  const elYakin = r => IKI.some(x => eller[x].var && eller[x].p.distanceTo(kafaN) < r);
  function ustEl() { if (k.hiz > 0.1) return null; for (const x of IKI) { const E = eller[x]; if (!E.var || E.mesgul) continue; const y = E.p.y - k.y0, dx = E.p.x - k.x, dz = E.p.z - k.z, il = dx * Math.sin(k.yon) + dz * Math.cos(k.yon), ya = Math.abs(dx * Math.cos(k.yon) - dz * Math.sin(k.yon)); if (E.asagi && y > 0.40 * k.ol && y < 0.92 * k.ol && il > -0.12 * k.ol && il < 0.42 * k.ol && ya < 0.24 * k.ol) return E; } return null; }

  function numara(dt) {
    const n = k.numara; k.nT += dt; const T = k.nT, bit = s => { k.numara = ''; k.durus = s; k.pati = 0; k.zipla = 0; k.flip = 0; k.bosT = 0; if (k.hal !== 'bekle') hale('yaninda'); };
    if (n === 'takla') { // çömel, sıçra, geriye tam tur, kon
      if (T < 0.38) { k.durus = 'comel'; } else { const q1 = (T - 0.38) / 0.72; if (k.nS !== 1) { k.nS = 1; S.hava(400, 1700, 0.3, 0.09, { nokta: kafaN }); } if (q1 < 1) { k.durus = 'ayakta'; k.zipla = 4 * q1 * (1 - q1) * 0.48 * k.ol; const s = kis((q1 - 0.08) / 0.84, 0, 1); k.flip = -TAU * s * s * (3 - 2 * s); } else { if (k.nS === 1) { k.nS = 2; k.zipla = 0; k.flip = 0; k.durus = 'comel'; S.vurus(95, 0.16, kafaN, 0.6); k.nese = 1; for (const f of ayak) ayakEv(f, f.P); } if (T > 1.35) { k.nS = 0; hav(1, 1.1); bit('otur'); } } }
    } else if (n === 'don') { k.durus = 'ayakta'; if (T < 1.25) { k.donH = 6.6 * Math.min(1, T * 5) * (T > 0.95 ? (1.25 - T) / 0.3 : 1); k.yon = sar(k.yon + k.donH * dt); } else { k.yuz = 'kullanici'; hav(1, 1.15); bit('otur'); } }
    else if (n === 'pati') { k.durus = 'otur'; const E = patiEl(); k.pati = kis(k.pati + dt * (T < 9 ? 3.5 : -4), 0, 1); if (T > 0.5 && E && !k.nS) { c.copy(ayak[k.patiI ?? 1].ciz); if (E.p.distanceTo(c) < 0.13) { k.nS = 1; k.nese = 1; k.sevgi = Math.max(k.sevgi, 0.7); O.efekt('onay', c, 0.5); cik(800, 1500, 0.2, 0.07); k.nT = 7; } } if (T > 9.4) { k.nS = 0; bit('otur'); } }
    else if (n === 'hav') { if (!k.nS) { k.nS = 1; if (k.durus === 'yat' || k.durus === 'uyku') k.durus = 'otur'; hav(k.nKac || 2); } if (T > 0.9) { k.nS = 0; const s = k.durus; bit(s === 'uzan' ? 'otur' : s); } }
    else if (n === 'egil') { k.durus = 'egil'; if (T > 1.6) bit('ayakta'); }
    else if (n === 'uzan') { k.durus = 'uzan'; k.uzanK = 1; if (T > 3.2) bit('otur'); }
    else if (n === 'dans') { const q1 = T * 2.1; k.durus = Math.floor(q1) % 2 ? 'comel' : 'ayakta'; k.zipla = Math.abs(Math.sin(q1 * Math.PI)) * 0.035 * k.ol; k.dansR = Math.sin(q1 * Math.PI) * 0.16; k.nese = 1; if (T > 6.2) { k.dansR = 0; hav(1, 1.2); bit('otur'); } }
    else bit('otur');
  }
  function patiEl() { let en = 0.5, s = null; for (const x of IKI) { const E = eller[x]; if (!E.var) continue; const u = E.p.distanceTo(kafaN); if (u < en) { en = u; s = E; } } return s; }

  // ---- top getirme
  function oyun(dt) {
    const T = J.zaman - t.t0; k.nese = Math.max(k.nese, 0.8);
    if (t.hal === 'sunum' || t.hal === 'elde') { // atmanı bekliyor: önünde, top neredeyse oraya bakar
      k.bakTur = 'top'; yanim(a, 1.15, 0.3); if (!k.masa && Math.hypot(a.x - k.x, a.z - k.z) > 0.75 && !k.hedefVar) git(a.x, a.z, false, 0.1); if (!k.hedefVar) { k.yuz = 'kullanici'; k.durus = t.hal === 'elde' && T > 0.4 ? 'egil' : t.hal === 'sunum' && T > 9 && T % 14 < 1.6 ? 'egil' : 'ayakta'; if (t.hal === 'sunum' && T > 9 && !(t.hT > t.t0)) { t.hT = J.zaman; hav(1, 1.15); } } if (t.hal === 'sunum' && T > 75) { topSil(); k.durus = 'otur'; hale('yaninda'); k.bakTur = 'kullanici'; } return; }
    if (t.hal === 'serbest') {
      k.bakTur = 'top'; const hz = Math.hypot(top.vx, top.vz), yuk = top.y - k.y0; if (T < 0.16) return; const on = kis(Math.hypot(top.x - k.x, top.z - k.z) * 0.35, 0, 0.5), hx = top.x + top.vx * on, hz2 = top.z + top.vz * on; a.set(hx - k.x, 0, hz2 - k.z); const u = a.length(); // burun topa değecek kadar geride dur
      if (k.masa) { if (yuk < -0.05 || T > 6) { if (!(t.hT > t.t0)) { t.hT = J.zaman; hav(1, 1.3); } if (T > 2.2) { sun(); } return; } }
      const agiz = 0.285 * k.ol; if (u > 1e-3) { a.multiplyScalar(1 / u); git(hx - a.x * agiz * 0.92, hz2 - a.z * agiz * 0.92, true); }
      kafaAgiz(b); const ag_ = b.distanceTo(c.set(top.x, top.y, top.z)), yerde = yuk < 0.17 * k.ol; k.egil = yerde && u < 0.55 * k.ol ? 1 : 0; k.yuz = Math.atan2(top.x - k.x, top.z - k.z); const nis = k.egil && u > 0.16 * k.ol && u < 0.40 * k.ol && Math.abs(sar(k.yuz - k.yon)) < 0.35; k.kapT = nis ? (k.kapT || 0) + dt : 0; if (yerde && hz < 1.8 && (ag_ < 0.085 * Math.max(0.6, k.ol) || k.kapT > 0.16)) { k.kapT = 0; t.hal = 'agizda'; t.t0 = J.zaman; t.k = 0; t.p.set(top.x, top.y, top.z); top.tut = true; S.ton(300, 0.07, 0.09, { f2: 190, nokta: top }); k.egil = 0; k.cene = 0; k.donusB = false; return; }
      if (!yerde && top.yerde > 0.6) { k.hedefVar = u > 0.6; if (!(t.hT > t.t0)) { t.hT = J.zaman; hav(2, 1.1); } if (T > 5) sun(); } else if (T > 11) sun(); return; }
    if (t.hal === 'agizda') { // geri getir, önünde bırak
      k.bakTur = 'kullanici'; yanim(a, 0.85, 0.12); if (!k.donusB || Math.hypot(a.x - k.hedef.x, a.z - k.hedef.z) > 0.5) { k.donusB = true; git(a.x, a.z, kulUz() > 1.6, 0.05); } if (!k.hedefVar && k.hiz < 0.08 && T > 0.5) { k.yuz = 'kullanici'; if (Math.abs(sar(kulYon() - k.yon)) < 0.5) { sun(); k.getirme++; J.ayar.set('yoldas:getirme', k.getirme); k.cene = 1; k.sevgi = Math.max(k.sevgi, 0.35); cik(700, 1400, 0.16, 0.06); S.hava(500, 1500, 0.2, 0.05, { nokta: top }); } } }
  }
  const kafaAgiz = h => h.set(0, -0.045, 0.085).applyMatrix4(K[B.bas]);
  function topAdim(dt) {
    if (t.hal === 'yok') { m.makeScale(0, 0, 0); K[B.top].copy(m); return; } t.olcek += (1 - t.olcek) * yari(dt, 0.08);
    if (t.hal === 'sunum') { sunNokta(a); a.y += Math.sin(J.zaman * 1.9) * 0.008; const y = yari(dt, 0.11); top.x += (a.x - top.x) * y; top.y += (a.y - top.y) * y; top.z += (a.z - top.z) * y; top.wy = 1; }
    else if (t.hal === 'elde') { t.k = Math.min(1, t.k + dt / (t.yakin ? 0.08 : 0.26)); const kv = t.kaynak === 'fare' ? t.hedef : O.kavra(t.el) || t.hedef; if (kv) { a.copy(t.p).lerp(kv, t.k * (2 - t.k)); top.x = a.x; top.y = Math.max(0.02, a.y); top.z = a.z; olc.ekle(J.zaman, top.x, top.y, top.z); } }
    else if (t.hal === 'agizda') { kafaAgiz(a); t.k = Math.min(1, t.k + dt / 0.09); a.lerpVectors(b.copy(t.p), a, t.k); top.x = a.x; top.y = a.y; top.z = a.z; }
    if (t.hal !== 'serbest') { top.ox = top.x; top.oy = top.y; top.oz = top.z; top.vx = top.vy = top.vz = 0; }
    else { D.sabit = yer.oda.yuzeyler; D.adim(dt); for (let i = 0; i < D.vurusSay; i++) { const v = D.vurus[i], g = kis(v.hiz / 5, 0, 1); S.vurus(v.iz === 'zemin' ? 190 : 260, 0.02 + 0.13 * g, v, 0.5); } if (!Number.isFinite(top.x + top.y + top.z) || yer.oda.disinda(top.x, top.y, top.z)) sun(); }
    D.ara(top, a); const ol = (k.masa ? 0.75 : 1) * Math.max(0.01, t.olcek); q.set(top.q[0], top.q[1], top.q[2], top.q[3]); K[B.top].compose(a, q, e.set(ol, ol, ol)); tv.position.copy(a); tv.lookAt(bas.konum); tv.visible = true; tv.updateMatrixWorld(); tol.etkin = t.hal !== 'agizda' && !k.kenar && !O.duraklat();
    const tb = yer.oda.taban(a.x, a.y, a.z), h = Math.max(0, a.y - Ö.top - tb); isik.golge(a.x, tb, a.z, 0.055 + h * 0.07, 0.9 / (1 + h * 2), buz, t.hal === 'sunum' || (t.ust > J.zaman - 0.1) ? 0.7 : 0.25, 0.8);
  }

  // ================================================== okşama ve el okuma
  function elOku(dt) {
    let okx = false; for (const x of IKI) { const E = eller[x], A = O.avuc(x); E.ok = false; if (!A) { E.var = false; continue; } const p = a.copy(A.nokta).addScaledVector(A.ileri, 0.035).addScaledVector(A.normal, 0.012); E.hiz = E.var ? Math.min(3, p.distanceTo(E.p) / dt) : 0; E.p.copy(p); E.var = true; E.asagi = A.normal.y < 0.25; E.mesgul = J.el.mesgul?.(x);
      if (k.gor < 0.9 || k.kenar) continue; const r = 0.052 * Math.sqrt(k.ol), dk = p.distanceTo(b.set(0, 0.03, 0.005).applyMatrix4(K[B.bas])) - 0.062 * k.ol; c.setFromMatrixPosition(K[B.govde]); d.setFromMatrixPosition(K[B.kalca]); e.copy(d).sub(c); const s = kis(b.copy(p).sub(c).dot(e) / e.lengthSq(), 0, 1), dg = p.distanceTo(c.addScaledVector(e, s)) - 0.066 * k.ol;
      if (Math.min(dk, dg) < r) { E.ok = true; okx = true; E.bas = dk < dg; if (E.hiz > 0.04 || k.sevgi > 0.5) { k.sevgi = Math.min(1, k.sevgi + dt * (E.hiz > 0.04 ? 0.9 : 0.1)); k.nese = 1; k.bosT = 0; k.oksaT = J.zaman; if (k.durus === 'uyku') { k.durus = 'yat'; cik(500, 900, 0.25); } J.zirh?.parla?.(x, 0.35); } } }
    if (!okx) k.sevgi = Math.max(0, k.sevgi - dt * 0.16);
    const ses = J.zaman - k.oksaT < 0.25; if (ses && !okSes) okSes = S.surekli('triangle'); if (okSes) { okSes.ayarla(78 + 10 * Math.sin(J.zaman * 9), ses ? 0.05 + 0.02 * Math.sin(J.zaman * 24) : 0); if (J.zaman - k.oksaT > 0.8) { okSes.birak(); okSes = null; } }
  }

  // ================================================== iskelet
  const yonV = () => { ileri.set(Math.sin(k.yon), 0, Math.cos(k.yon)); sol.set(Math.cos(k.yon), 0, -Math.sin(k.yon)); };
  function ayakEv(f, h) { const P = k.P, dy = P[0] - P[1], yat = Math.sqrt(Math.max(0.001, Ö.boy * Ö.boy - dy * dy)) / 2, il = ((f.on ? yat + P[2] : -yat + P[3]) + P[4]) * k.ol, yn = f.s * (Ö.yan + 0.004 + (P[0] < 0.14 ? 0.022 : 0)) * k.ol; return h.set(k.x + ileri.x * il + sol.x * yn, k.y0, k.z + ileri.z * il + sol.z * yn); }
  function adimla(dt) {
    const gidiyor = (k.hiz > 0.07 || Math.abs(k.donH) > 0.8) && !k.atla, hv = k.hiz / Math.sqrt(k.ol), frek = (1.9 + hv * 1.15) / Math.sqrt(k.ol), yerde = kis(0.58 - hv * 0.11, 0.36, 0.58), ayri = k.zipla > 0.01 || k.atla?.t > 0; if (gidiyor) k.faz = (k.faz + dt * frek) % 1; let havada = 0; for (const f of ayak) if (f.k >= 0) havada++;
    for (const f of ayak) {
      ayakEv(f, f.H); if (ayri) { f.k = -1; f.P.copy(f.H); continue; } f.T.copy(f.H).addScaledVector(ileri, k.hiz * yerde / frek * 0.5); if (Math.abs(k.donH) > 0.3) { const g = k.donH * yerde / frek * 0.5; a.copy(f.H).sub(b.set(k.x, k.y0, k.z)); f.T.x += a.z * g; f.T.z -= a.x * g; }
      if (gidiyor) { const q1 = (k.faz + SIRA[f.i]) % 1, s = (q1 - yerde) / (1 - yerde); if (s > 0) { if (f.k < 0) f.S.copy(f.P); f.k = Math.max(0.001, s); } else if (f.k >= 0) { f.k = -1; f.P.copy(f.T); if (k.hiz > 0.2) pat(f.P.x, f.P.z, Math.min(0.05, 0.012 + k.hiz * 0.016)); } }
      else if (f.k >= 0) { f.k += dt / 0.17; if (f.k >= 1) { f.k = -1; f.P.copy(f.T); } }
      else { const u = f.P.distanceTo(f.H); if (u > 0.5) f.P.copy(f.H); else if (u > 0.026 * k.ol && havada < (u > 0.08 ? 2 : 1)) { f.S.copy(f.P); f.k = 0.001; havada++; } }
      if (f.k >= 0) { const s = f.k * f.k * (3 - 2 * f.k); f.P.lerpVectors(f.S, f.T, s); f.y = Math.sin(f.k * Math.PI) * (0.030 + 0.022 * Math.min(1.6, k.hiz)) * k.ol; } else f.y = 0;
    }
  }
  // kemik matrisi: yer p, aşağı yön (−y) u, ön ipucu il
  function dik(M, p, u, il, ol) { const yx = -u.x, yy = -u.y, yz = -u.z; let zx = il.x, zy = il.y, zz = il.z; const g = zx * yx + zy * yy + zz * yz; zx -= yx * g; zy -= yy * g; zz -= yz * g; const l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l; const xx = yy * zz - yz * zy, xy = yz * zx - yx * zz, xz = yx * zy - yy * zx; M.set(xx * ol, yx * ol, zx * ol, p.x, xy * ol, yy * ol, zy * ol, p.y, xz * ol, yz * ol, zz * ol, p.z, 0, 0, 0, 1); }
  const kut = V(), dY = V(), yn = V(), D1 = V();
  function bacak(f, ol) { // iki kemik; diz önde geriye, arkada öne; yere girecekse dışa yatar
    const H = f.ciz2 ||= V(), F = f.ciz, l1 = Ö.ust * ol, l2 = Ö.alt * ol; H.set(f.s * Ö.yan * ol, -0.008 * ol, 0).applyMatrix4(f.on ? gvM : klM); D1.copy(F).sub(H); let u = D1.length(); if (u > (l1 + l2) * 0.998) { F.copy(H).addScaledVector(D1, (l1 + l2) * 0.998 / u); u = (l1 + l2) * 0.998; D1.copy(F).sub(H); } u = Math.max(u, 0.02 * ol); D1.multiplyScalar(1 / u);
    const x = kis((u * u + l1 * l1 - l2 * l2) / (2 * u), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); kut.copy(ileri).multiplyScalar(f.on ? -1 : 1); if (k.flip || k.P[0] > 0.34) kut.set(0, 0, f.on ? -1 : 1).transformDirection(gvM); kut.addScaledVector(D1, -kut.dot(D1)); if (kut.lengthSq() < 1e-5) kut.set(0, 1, 0).addScaledVector(D1, -D1.y); kut.normalize(); yn.crossVectors(D1, kut); if (yn.dot(sol) * f.s < 0) yn.negate();
    const enY = k.y0 + k.zipla + 0.021 * ol, y = w => H.y + D1.y * x + h * (kut.y * Math.cos(w) + yn.y * Math.sin(w)); let w = 0; if (!k.flip && y(0) < enY) { let lo = 0, hi = 0; while (hi < 2.9 && y(hi) < enY) { lo = hi; hi += 0.25; } for (let i = 0; i < 6; i++) { const o = (lo + hi) / 2; y(o) < enY ? lo = o : hi = o; } w = hi; }
    f.E.copy(H).addScaledVector(D1, x).addScaledVector(kut, h * Math.cos(w)).addScaledVector(yn, h * Math.sin(w)); const n0 = B.bacak + f.i * 3; dY.copy(f.E).sub(H).normalize(); dik(K[n0], H, dY, ileriG, ol); dY.copy(F).sub(f.E).normalize(); dik(K[n0 + 1], f.E, dY, ileriG, ol); const eg = f.k >= 0 ? Math.sin(f.k * Math.PI) * 0.7 : f.hava || 0; q.setFromEuler(eul.set(eg, k.yon, 0)); K[n0 + 2].compose(F, q, e.set(ol, ol, ol));
  }
  const gvM = M4(), klM = M4(), C = V(), ileriG = V(), bq = new THREE.Quaternion();
  function iskelet(dt) {
    const H = DURUS[k.durus], P = k.P, y = yari(dt, k.durus === 'comel' ? 0.05 : k.numara === 'dans' ? 0.07 : 0.085); for (let i = 0; i < 6; i++) P[i] += ((k.durus === 'uzan' && k.uzanK < 1 ? DURUS.otur[i] + (H[i] - DURUS.otur[i]) * k.uzanK : H[i]) - P[i]) * y; yonV(); adimla(dt);
    const ol = k.ol, hv = Math.min(2, k.hiz), dal = Math.sin(k.faz * TAU * 2), nefes = Math.sin(J.zaman * (k.durus === 'uyku' ? 1.4 : 2.6)) * 0.0022, bob = (Math.abs(dal) * 0.009 * hv + nefes + (k.kosBob || 0)) * ol, dy = P[0] - P[1], eg = -Math.asin(kis(dy / Ö.boy, -0.95, 0.95)) + dal * 0.035 * hv;
    C.set(k.x, k.y0 + (P[0] + P[1]) / 2 * ol + bob + k.zipla, k.z).addScaledVector(ileri, P[4] * ol); k.yatis += (kis(-k.donH * k.hiz * 0.06, -0.18, 0.18) + (k.dansR || 0) - k.yatis) * yari(dt, 0.07); const sal = Math.sin(k.kuyrukF) * 0.10 * k.salla;
    q.setFromEuler(eul.set(eg, k.yon, k.yatis)); ileriG.set(0, 0, 1).applyQuaternion(q); gvM.compose(a.copy(C).addScaledVector(ileriG, YR * ol), q, e.set(ol, ol, ol)); q2.setFromEuler(eul.set(eg, k.yon + sal, k.yatis + sal * 0.5)); klM.compose(a.copy(C).addScaledVector(ileriG, -YR * ol), q2, e.set(ol, ol, ol)); K[B.govde].copy(gvM); K[B.kalca].copy(klM);
    // baş: hedefe bakar; okşanınca ele yaslanır
    a.set(0, 0.046, 0.082).applyMatrix4(gvM); const gb = k.bakTur === 'top' && t.hal !== 'yok' ? b.set(top.x, top.y, top.z) : k.bakTur === 'nokta' ? b.copy(k.bak) : b.copy(bas.konum); let hy = 0, hp = 0, hr = 0; const uyk = k.durus === 'uyku';
    c.copy(b).sub(a); const yat = Math.hypot(c.x, c.z); hy = kis(sar(Math.atan2(c.x, c.z) - k.yon), -1.15, 1.15); hp = kis(-Math.atan2(c.y - 0.08 * ol, Math.max(0.12, yat)), -0.85, 0.75); if (k.bakTur === 'kullanici' && Math.abs(sar(Math.atan2(c.x, c.z) - k.yon)) > 1.9) hy *= 0.3; // tam arkandaysa boynunu kırma
    if (k.hedefVar && k.bakTur === 'kullanici' && k.hiz > 0.3) { hy = kis(k.donH * 0.1, -0.5, 0.5); hp = -0.1; } if (k.egil) { hp = 0.75; } if (uyk) { hy = 0.18; hp = -0.16; hr = 0.16; }
    if (J.durum.jarvis === 'dinliyor' && !uyk && !k.hedefVar) hr = 0.28 * Math.sin(J.zaman * 0.9 > 0 ? 1.2 : 0); let yasla = null; for (const x of IKI) if (eller[x].ok && eller[x].bas) yasla = eller[x]; if (yasla && !uyk) { d.copy(yasla.p).sub(a); hy = kis(hy * 0.5 + (d.x * sol.x + d.z * sol.z) * 2.2 / ol, -0.9, 0.9); hr = kis(-(d.x * sol.x + d.z * sol.z) * 4 / ol, -0.4, 0.4) + Math.sin(J.zaman * 5) * 0.05; hp = -0.28 + Math.sin(J.zaman * 3.1) * 0.06; }
    const yb = yari(dt, yasla ? 0.07 : 0.09); k.by += (hy - k.by) * yb; k.bp += (hp - k.bp) * yb; k.br += (hr - k.br) * yari(dt, 0.12);
    const nb = 0.42 + P[5] + k.bp * 0.35 + (k.egil || 0) * 0.95 + eg * (P[0] > 0.34 ? 0.35 : 0.5); k.nb = (k.nb ?? nb) + (nb - (k.nb ?? nb)) * yari(dt, 0.06); q.setFromEuler(eul.set(k.nb, k.yon + k.by * 0.4, 0)); K[B.boyun].compose(a, q, e.set(ol, ol, ol)); b.set(0, Ö.boyunBoy * ol, 0).applyQuaternion(q).add(a);
    bq.setFromEuler(eul.set(k.bp + (uyk ? 0.1 : 0), k.yon + k.by, k.br)); b.addScaledVector(c.set(0, 0, 1).applyQuaternion(bq), 0.020 * ol); K[B.bas].compose(b, bq, e.set(ol, ol, ol)); kafaN.set(0, 0.03, 0.02).applyMatrix4(K[B.bas]);
    const hv_ = J.zaman - k.havT, acz = Math.max(hv_ < (k.havN || 1) * 0.24 ? Math.max(0, Math.sin(hv_ / 0.24 * TAU)) * 0.55 : 0, t.hal === 'agizda' ? 0.42 : 0, k.sevgi > 0.5 ? 0.22 + 0.06 * Math.sin(J.zaman * 11) : 0, k.egil ? 0.5 : 0, k.hiz > 1.2 ? 0.25 : 0); k.cene += (acz - k.cene) * yari(dt, 0.025); m.compose(a.set(0, -0.041, 0.040), q.setFromEuler(eul.set(k.cene, 0, 0)), e.set(1, 1, 1)); K[B.cene].multiplyMatrices(K[B.bas], m);
    const kl = (k.sevgi > 0.25 ? 0.75 : 0) + (k.hiz > 1 ? 0.55 : 0) + (uyk ? 0.9 : 0) - k.saskin * 0.15; k.kulak += (Math.min(1.1, kl) - k.kulak) * yari(dt, 0.08); const tik = Math.max(0, Math.sin(J.zaman * 0.73) - 0.985) * 40 * Math.sin(J.zaman * 40) * 0.4;
    for (const [s, n] of [[1, B.kulakSol], [-1, B.kulakSag]]) { m.compose(a.set(s * 0.043, 0.072, -0.022), q.setFromEuler(eul.set(-0.12 - k.kulak * 0.9 + (s > 0 ? tik : 0), s * 0.35, -s * (0.16 + k.kulak * 0.55))), e.set(1, 1, 1)); K[n].multiplyMatrices(K[B.bas], m); }
    // kuyruk
    k.salla += ((uyk ? 0 : kis(k.nese * 0.55 + k.sevgi * 0.7, 0, 1.15)) - k.salla) * yari(dt, 0.2); k.kuyrukF += dt * (7 + 13 * k.salla); const sw = Math.sin(k.kuyrukF) * 0.75 * k.salla, kalk = k.durus === 'otur' || P[1] < 0.15 ? 0.35 : 0.85; k.kalk = (k.kalk ?? kalk) + (kalk - (k.kalk ?? kalk)) * yari(dt, 0.1);
    m.compose(a.set(0, 0.030, -0.058), q.setFromEuler(eul.set(-k.kalk, Math.PI + sw, 0)), e.set(1, 1, 1)); K[B.kuyruk].multiplyMatrices(klM, m); m.compose(a.set(0, 0, 0.083), q.setFromEuler(eul.set(-0.35 - 0.2 * k.salla, sw * 0.7, 0)), e.set(1, 1, 1)); K[B.kuyruk2].multiplyMatrices(K[B.kuyruk], m);
    // ayaklar
    const hav_ = kis(k.zipla / (0.05 * ol), 0, 1), dikey = kis((P[0] - 0.33) / 0.1, 0, 1);
    for (const f of ayak) {
      f.ciz.copy(f.P); f.ciz.y = k.y0 + Ö.pati * ol + f.y; f.hava = 0; const M = f.on ? gvM : klM;
      if (hav_ > 0) { a.set(f.s * (Ö.yan + 0.006), f.on ? -0.17 : -0.19, f.on ? 0.045 : -0.045).applyMatrix4(M); f.ciz.lerp(a, hav_); f.hava = 0.5 * hav_; }
      if (dikey > 0 && f.on) { a.set(f.s * 0.062, -0.10 + Math.sin(J.zaman * 7 + f.s) * 0.012, 0.075).applyMatrix4(M); f.ciz.lerp(a, dikey); f.hava = 0.9 * dikey; }
      if (k.pati > 0 && f.i === (k.patiI ?? 1)) { const E = patiEl(), s = k.pati * k.pati * (3 - 2 * k.pati); a.copy(f.P).addScaledVector(ileri, 0.15 * ol); a.y = k.y0 + (0.235 + Math.sin(J.zaman * 6) * 0.006) * ol; if (E && E.p.distanceTo(a) < 0.16) a.lerp(E.p, 0.7); f.ciz.lerp(a, s); f.hava = -0.5 * s; }
      bacak(f, ol);
    }
    if (k.flip) { donF.makeTranslation(C.x, C.y, C.z); m.makeRotationAxis(sol, k.flip); donF.multiply(m).multiply(m.makeTranslation(-C.x, -C.y, -C.z)); for (let i = 0; i < B.top; i++) K[i].premultiply(donF); }
  }

  // ================================================== yüz, ışık, gölge
  function gorunus(dt) {
    U.uT.value = J.zaman % 100; k.gor += kis(k.gorH - k.gor, -dt / 0.9, dt / 0.9); U.uGor.value = k.gor; ag.visible = k.gor > 0; k.nese = Math.max(0.35, k.nese - dt * 0.05); k.saskin = Math.max(0, k.saskin - dt * 1.5);
    k.gozT -= dt; if (k.gozT < 0) k.gozT = 2 + Math.random() * 3.5; const kp = k.gozT < 0.14 ? Math.abs(k.gozT - 0.07) / 0.07 : 1, uyk = k.durus === 'uyku'; k.goz += ((uyk ? 0.06 : k.bosT > 100 ? 0.45 : 1) - k.goz) * yari(dt, 0.15); U.uGoz.value.set(k.goz * kp, k.sevgi > 0.3 || (k.numara === 'dans') ? 1 : 0, k.saskin, k.kirp); U.uBak.value.set(kis(k.by * 0.25, -0.25, 0.25), kis(-k.bp * 0.3 - 0.02, -0.22, 0.22)); // gözler başın gittiği yöne biraz önden gider
    const din = J.durum.jarvis === 'dinliyor'; U.uSicak.value += ((din ? 1 : 0) - U.uSicak.value) * yari(dt, 0.1); U.uIsi.value = uyk ? 0.22 + 0.12 * Math.sin(J.zaman * 1.4) : 0.68 + 0.2 * k.sevgi + 0.12 * Math.sin(J.zaman * 2);
    const ol = k.ol, h = k.zipla, al = k.gor / (1 + h * 3); yonV(); for (const s of [0.5, -0.5]) isik.golge(C.x + ileri.x * s * 0.2 * ol, k.atla ? k.y0 : k.y0, C.z + ileri.z * s * 0.2 * ol, (0.17 + h * 0.15) * ol, 0.85 * al, buz); for (const f of ayak) if (f.k < 0 && h < 0.02 && !(f.on && k.P[0] > 0.34)) isik.golge(f.P.x, k.y0, f.P.z, 0.036 * ol, 0.8 * al, buz);
    if (vust > J.zaman - 0.1) isik.halka(C.x, k.y0, C.z, 0.27 * ol, buz, 0.5); if (k.sevgi > 0.6) { const q1 = J.zaman * 0.8 % 1; isik.hale(kafaN.x + Math.sin(J.zaman * 2) * 0.04, kafaN.y + (0.08 + q1 * 0.14) * ol, kafaN.z, 0.016 * ol * (1 - q1 * 0.4), amber, (1 - q1) * 0.9, 1); }
  }

  // ışınla: kısa çimdik uzaktan sever
  const kv = vekil(0.20, 0.42, 0.44); kv.visible = false; J.kok.dunya.add(kv); let vust = -9;
  const vol = { ad: 'yoldas-kopek', get etiket() { return ADLAR.ekran || 'Köpek'; }, ses: false, etkin: false, dokunulabilir: false, ustunde() { vust = J.zaman; }, bas() { if (k.kenar || k.numara || k.atla) return; k.sevgi = Math.min(1, k.sevgi + 0.5); k.nese = 1; k.bosT = 0; k.oksaT = J.zaman; if (k.durus === 'uyku' || k.durus === 'yat') k.durus = 'otur'; cik(700, 1500, 0.18, 0.07); O.efekt('sec', kafaN, 0.5); } };
  const kSil = J.etkilesim.kaydet(kv, vol);

  // ================================================== kare
  function tick(dt) {
    if (bitti) return; yonV(); const dur = O.duraklat(); elOku(dt); if (!dur) davran(dt); if (!k.atla) yuru(dt); iskelet(dt); topAdim(dt); gorunus(dt);
    kv.position.set(C.x, k.y0 + 0.22 * k.ol, C.z); kv.rotation.y = k.yon; kv.scale.setScalar(k.ol); kv.visible = k.gor > 0.8; kv.updateMatrixWorld(); vol.etkin = kv.visible && !dur && !k.kenar; if (bitti) { ort.bitti('kopek'); }
  }
  // doğuş: önünde, 1,7 m ötede belirir, koşup gelir
  function dog() { yanim(a, 1.9, 0.7); yer.icerde(a, 0.4); k.x = a.x; k.z = a.z; k.yon = kulYon(); yonV(); for (const f of ayak) { ayakEv(f, f.P); } k.gorH = 1; k.gor = 0; S.hava(300, 1400, 0.6, 0.07, { nokta: a.setY(0.2) }); S.ton(330, 0.5, 0.06, { f2: 660, nokta: a }); hale('dogus'); setTimeout(() => { if (!bitti && k.hal === 'dogus') { hav(1); gel(true); } }, 900); }
  dog();

    const isler = {
    ac: () => '', gel: () => { t.oyun && topSil(); gel(true); return ''; }, otur: () => { dur(); k.durus = 'otur'; return ''; }, yat: () => { if (k.hal === 'dogus') { k.varis = 'yat'; return ''; } dur(); k.durus = 'yat'; k.bosT = 46; return ''; }, kalk: () => { dur(); k.durus = 'ayakta'; k.bosT = -20; return ''; }, uyu: () => { if (k.hal === 'dogus') { k.varis = 'uyku'; return ''; } dur(); k.durus = 'uyku'; k.bosT = 131; return ''; },
    bekle: () => { dur(); if (k.durus === 'ayakta') k.durus = 'otur'; hale('bekle'); return ''; }, takip: () => { gel(false); return ''; },
    numara: is => { if (t.oyun) topSil(); if (k.hal === 'dogus' || k.hal === 'gel' || k.atla) { bekleyen = is.ne; k.nKac = is.kac; return ''; } k.nS = 0; k.nKac = is.kac; k.patiI = 1; if (is.ne === 'pati' && !k.masa && kulUz() > 1.15) { yanim(a, 0.72, 0.05); git(a.x, a.z, true); k.sonra = 'otur'; hale('gel'); bekleyen = 'pati'; } else numaraYap(is.ne); return ''; },
    top: () => { topVer(); if (k.hal !== 'yaninda') hale('yaninda'); k.numara = ''; return topIp ? '' : (topIp = true, 'Topu çimdikle tut, fırlat; getirsin.'); }, topYok: () => { topSil(); k.bakTur = 'kullanici'; k.durus = 'otur'; hale('yaninda'); return ''; },
    say: () => k.getirme ? `Bugüne kadar topu ${k.getirme} kez getirdi.` : 'Daha hiç top getirmedi. “Topu getir” de, başlayalım.',
    oraya: () => { const p = yer.gosterilen(); if (!p) return 'Gideceği yeri parmağınla göster, sonra söyle.'; dur(); if (yer.isaret.iz === 'masa' && !k.masa) { const M = yer.masa(); if (M) { masayaCik(M); return ''; } } if (k.masa && yer.isaret.iz === 'zemin') { masadanIn(p.x, p.z); return ''; } git(p.x, p.z, true); k.sonra = 'otur'; hale('git'); k.yuz = 'kullanici'; return ''; },
    masa: () => { dur(); if (k.masa) return ''; const M = yer.masa(); if (M) { masayaCik(M); return ''; } yer.masaBekle(M2 => { if (bitti) return; if (M2) { masayaCik(M2); } else O.de('Masayı bulamadım, yerde kalıyorum.'); }); return 'Masanı göremiyorum Mali. Elini masaya koyup bir saniye bekle, oraya çıksın.'; },
    in: () => { if (!k.masa && !(k.atla?.masa)) return ''; if (k.atla) { k.atla = null; k.masa = null; k.y0 = 0; k.ol = 1; } else masadanIn(); return ''; },
    kapat: () => { if (t.hal !== 'yok') topSil(); k.numara = ''; k.atla = null; if (k.hal === 'cikis') return ''; a.set(k.x - bas.konum.x, 0, k.z - bas.konum.z).normalize(); if (!k.masa) git(k.x + a.x * 1.4, k.z + a.z * 1.4, true); hale('cikis'); k.yuz = null; hav(1, 1.1); return ''; },
  }; let topIp = false, bekleyen = '';
  function dur() { if (t.oyun) topSil(); k.numara = ''; k.pati = 0; k.flip = 0; k.zipla = k.atla ? k.zipla : 0; k.hedefVar = false; k.sonra = null; k.bakTur = 'kullanici'; k.yuz = 'kullanici'; k.bosT = 0; bekleyen = ''; yer.vazgec(); hale('yaninda'); }
  const tick2 = dt => { tick(dt); if (bekleyen && !k.hedefVar && k.hal === 'yaninda') { const n = bekleyen; bekleyen = ''; numaraYap(n); } if (!bitti && J.durum.jarvis === 'dinliyor' && k.durus === 'uyku') k.durus = 'yat'; };
  return { tick: tick2, renk, yap: is => { k.bosT = 0; return isler[is.is]?.(is) ?? ''; }, cikiyor: () => k.hal === 'cikis',
    birak() { bitti = true; kapaniyor = true; okSes?.birak(); okSes = null; yer.vazgec(); tSil(); kSil(); for (const o of [ag, tv, kv]) o.removeFromParent(); geo.dispose(); mal.dispose(); tv.geometry.dispose(); kv.geometry.dispose(); }, _: { k, t, top, ayak, eller, K, ag, kafaN } };
}
