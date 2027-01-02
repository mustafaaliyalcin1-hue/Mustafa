// SAVUNMA GÖREVİ: beş dalga dron önden gelir; avuçtan seri enerji atışı, yumrukta biriken güçlü atış, gelen mermiyi avuçla karşılama. Kalkan biterse görev düşer.
// Dronlar önde ±34° içinde kalır, kalkan çizgisini (1,1 m) geçemez; yüze hiçbir şey gelmez. Parlama sınırı: iki elde toplam saniyede en çok ~2,8 atış.
import * as THREE from 'three';
import { KARISIM } from '../oyun/ortak.js';
import { loft, kutu, koy, birlesik, Suru, TON } from './kalip.js';
const V = () => new THREE.Vector3(), kis = (x, a, b) => x < a ? a : x > b ? b : x, yari = (dt, s) => 1 - Math.pow(0.5, dt / s), D90 = Math.PI / 2;
export const ayar = { ad: 'savunma', baslik: 'Savunma görevi', birim: 'puan', soz: 'Avucunu ileri aç, enerji atar; yumruğunu sıkıp açarsan güçlü atış çıkar.', ipucu: ['Avucunu ileri aç: seri atış. Yumruk sık, sonra aç: güçlü atış.', 'Gelen mermiyi avucunla karşıla, geri döner.'] };
const Z = { kolay: { hiz: 0.72, say: 0.75, hasar: 7, ara: 1.25, mermi: 4.6, yardim: 0.2, kat: 1 }, orta: { hiz: 1, say: 1, hasar: 10, ara: 1, mermi: 3.4, yardim: 0.15, kat: 1.5 }, zor: { hiz: 1.3, say: 1.35, hasar: 13, ara: 0.78, mermi: 2.5, yardim: 0.115, kat: 2 } };
// tür: [ölçek m, can, hız m/sn, puan]
const TUR = { dron: [0.2, 1, 0.62, 10], hizli: [0.14, 1, 1.05, 20], agir: [0.29, 4, 0.5, 40], ana: [0.52, 18, 0.4, 250] };
const DALGA = [['dron', 6], ['dron', 5, 'hizli', 3], ['dron', 6, 'agir', 2], ['hizli', 5, 'dron', 4, 'agir', 2], ['dron', 4, 'hizli', 2, 'ana', 1]];
const N = 14, ATIS = 18, MERMI = 8, KAL = 1.1, KALM = 0.56, ARA = 0.35, ELARA = 0.46, DOL = 0.65;

function dronKalip() { const G = TON.govde, A = TON.acik, K = TON.koyu, I = TON.isik, M = TON.amber, z = [D90, 0, 0];
  return birlesik([ koy(loft([[-0.7, 0.1, 0.08, 0.04, K], [-0.4, 0.3, 0.19, 0.09, G], [0.05, 0.4, 0.27, 0.12, A], [0.34, 0.36, 0.23, 0.1, G], [0.5, 0.26, 0.15, 0.07, K], [0.56, 0.22, 0.12, 0.05]], { ust: K }), { r: z }), koy(kutu(0.19, 0.032, 0.02, M, 0.008), { p: [0, 0.03, 0.57] }), koy(kutu(0.1, 0.05, 0.16, G), { p: [0, 0.29, 0.06], r: [0.25, 0, 0] }), koy(kutu(0.02, 0.012, 0.15, I, 0.004), { p: [0, 0.345, 0.05], r: [0.25, 0, 0] }), koy(loft([[-0.2, 0.05, 0.05, 0.02, K], [0.3, 0.05, 0.05, 0.02]], { ust: M }), { p: [0, -0.27, 0.16], r: z }),
    // öne süpürülmüş kalkan kanatlar, uçlarında pervane yuvası
    ...[-1, 1].flatMap(s => [koy(loft([[0, 0.05, 0.16, 0.03, K], [0.06, 0.06, 0.24, 0.05, G], [0.62, 0.045, 0.17, 0.04, A], [0.72, 0.02, 0.08, 0.015]], { ust: K }), { p: [0.3 * s, 0.06, 0], r: [0, 0.35 * s, -1.16 * s] }), koy(kutu(0.24, 0.016, 0.014, I, 0.004), { p: [0.68 * s, 0.17, 0.3], r: [0, 0.35 * s, 0.41 * s] }), koy(loft([[-0.34, 0.012, 0.05, 0.01, M], [-0.27, 0.03, 0.09, 0.02, K], [0.02, 0.045, 0.15, 0.03, G], [0.1, 0.03, 0.1, 0.02]]), { p: [0.34 * s, -0.24, 0.02], r: [-0.25, 0, 0.42 * s] }),
      koy(loft([[-0.05, 0.1, 0.1, 0.04, K], [0.0, 0.13, 0.13, 0.05, A], [0.07, 0.12, 0.12, 0.05]], { ust: K }), { p: [1.02 * s, 0.36, -0.08] }), koy(kutu(0.3, 0.008, 0.035, A, 0.003), { k: s > 0 ? 1 : 2, p: [1.02 * s, 0.47, -0.08] }), koy(kutu(0.035, 0.008, 0.3, A, 0.003), { k: s > 0 ? 1 : 2, p: [1.02 * s, 0.47, -0.08] }), koy(kutu(0.05, 0.02, 0.01, M, 0.004), { p: [1.02 * s, 0.37, 0.05] })]) ]); }

// yalnız vurulunca görünen altıgen örgülü kalkan parçası
function kalkanKur(J) {
  const g = new THREE.SphereGeometry(KAL, 36, 20, Math.PI * 1.5 - 0.95, 1.9, Math.PI / 2 - 0.62, 1.15), u = { uV: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, -1, 9)) }, uR: { value: new THREE.Color() }, uK: { value: new THREE.Color() }, uCan: { value: 1 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...KARISIM, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec3 vY; void main(){ vY = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`uniform vec4 uV[4]; uniform vec3 uR, uK; uniform float uCan; varying vec3 vY; float alti(vec2 p, out vec2 id){ vec2 s = vec2(1.0, 1.7320508), a = mod(p, s) - s * 0.5, b = mod(p - s * 0.5, s) - s * 0.5, g = dot(a, a) < dot(b, b) ? a : b; id = p - g; g = abs(g); return max(dot(g, normalize(s)), g.x); }
      void main(){ vec3 n = normalize(vY); vec2 p = vec2(atan(n.x, -n.z), asin(n.y)) * 13.0, id; float h = alti(p, id), w = fwidth(h) * 1.2, k = smoothstep(0.455 - w, 0.49, h), top = 0.0; vec2 c = id / 13.0; vec3 m = vec3(sin(c.x) * cos(c.y), sin(c.y), -cos(c.x) * cos(c.y));
        for (int i = 0; i < 4; i++) { float t = uV[i].w; if (t > 1.0) continue; float d = acos(clamp(dot(m, uV[i].xyz), -1.0, 1.0)), f = d * 1.5 - t * 1.15, e = (1.0 - t) * (1.0 - t); top += e * (exp(-f * f * 60.0) + 0.75 * exp(-d * d * 26.0) * e); }
        top = min(top, 1.0); vec3 r = mix(uK, uR, smoothstep(0.15, 0.5, uCan)); float a = top * (0.12 + 0.88 * k); gl_FragColor = vec4(r * a * 1.1 + vec3(0.25) * a * k * top, a * 0.5); }` })); m.name = 'kalkan'; m.renderOrder = 64; m.userData.isinYok = true; m.visible = false; J.kok.dunya.add(m); let sira = 0;
  const tema = () => { u.uR.value.setStyle(J.tema.buz, THREE.LinearSRGBColorSpace); u.uK.value.setStyle(J.tema.uyari, THREE.LinearSRGBColorSpace); }; tema(); const t = V();
  return { tema, vur(p, can) { m.worldToLocal(t.copy(p)).normalize(); const v = u.uV.value[sira++ % 4]; v.set(t.x, t.y, t.z, 0); u.uCan.value = can; }, tick(dt, yer) { yer.nokta(m.position, 0, 0, 0); m.rotation.y = yer.aci; let v = false; for (const x of u.uV.value) { if (x.w < 1) { x.w += dt * 1.15; v = true; } } m.visible = v; m.updateMatrixWorld(); }, birak() { m.removeFromParent(); g.dispose(); m.material.dispose(); } };
}

export default function kur({ J, O, S, E, R, yer, eller, kabuk }) {
  const { bas } = J, suru = new Suru(J, dronKalip(), N, { ad: 'dronlar' }), kalkan = kalkanKur(J), a = V(), b = V(), c = V(), d = V(), w1 = V(), w2 = V(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), KIRMIZI = () => R.uyari;
  const L = Array.from({ length: N }, () => ({ var: false, tur: 'dron', az: 0, yuk: 0, uz: 5, r: 0.17, can: 1, canT: 1, hiz: 0.6, faz: 0, p: V(), sol: 0, yan: 0, flas: 0, olu: -1, dur: 0, ates: 0, gel: 0, vurY: V(), puan: 10 }));
  const A = Array.from({ length: ATIS }, () => ({ var: false, p: V(), v: V(), hedef: null, guc: 1, omur: 0, buyuk: false })), M = Array.from({ length: MERMI }, () => ({ var: false, p: V(), o: V(), v: V(), hd: V(), don: false, kim: null, yas: 0 }));
  const el = {}; for (const ad of ['sol', 'sag']) el[ad] = { ad, durus: false, gos: 0, dinlen: 0, dol: 0, dolu: 0, yon: V(), nokta: V(), hedef: null, ses: S.surekli('triangle'), uc: V() };
  let z = Z.orta, dalga = 0, kuyruk = [], sonra = 0, mola = 0, can = 100, seri = 0, sonVur = -9, sonAtis = -9, vurulan = 0, atis = 0, isabet = 0, karsilanan = 0, enKombo = 1, bitti = false, sonAz = 0;
  const kat = () => Math.min(4, 1 + Math.floor(seri / 4)), canli = () => L.reduce((n, x) => n + (x.var && x.olu < 0 ? 1 : 0), 0);

  function sifirla(zz) { z = Z[zz]; for (const x of L) x.var = false; for (const x of A) x.var = false; for (const x of M) x.var = false; for (const k in el) { const e = el[k]; e.gos = e.dol = e.dolu = e.dinlen = 0; e.durus = false; e.hedef = null; } dalga = seri = vurulan = atis = isabet = karsilanan = 0; enKombo = 1; can = 100; kuyruk.length = 0; mola = 0; bitti = false; sonVur = sonAtis = -9; }
  function dalgaBasla() { dalga++; const T = DALGA[dalga - 1]; kuyruk = []; for (let i = 0; i < T.length; i += 2) { const n = T[i] === 'ana' ? 1 : Math.max(1, Math.round(T[i + 1] * z.say)); for (let k = 0; k < n; k++) kuyruk.push(T[i]); } const ana = kuyruk.includes('ana'); kuyruk = kuyruk.filter(x => x !== 'ana').sort(() => Math.random() - 0.5); if (ana) kuyruk.splice(2, 0, 'ana'); sonra = 1.5; kabuk.duyur(`DALGA ${dalga}`, ana ? 'Ana dron geliyor' : dalga === 1 ? 'Dronlar önden geliyor' : dalga === 2 ? 'Küçükler hızlı' : dalga === 3 ? 'Büyükler ateş eder, avucunla karşıla' : 'Hepsi birden', 2.2, ana ? 'amber' : 'yazi'); S.ton(220, 0.5, 0.1, { f2: 330, tur: 'triangle' }); S.ton(330, 0.6, 0.08, { f2: 440, gec: 0.22, tur: 'triangle' }); }
  function dogur(tur) {
    const x = L.find(x => !x.var); if (!x) return false; const [r, cn, hz, pn] = TUR[tur]; let az = 0, en = -1; for (let i = 0; i < 7; i++) { const y = (Math.random() * 2 - 1) * 0.55; let k = Math.abs(y - sonAz); for (const o of L) if (o.var && o.olu < 0) k = Math.min(k, Math.abs(o.az - y)); if (k > en) { en = k; az = y; } } if (tur === 'ana') az = 0; sonAz = az;
    Object.assign(x, { var: true, tur, az, yuk: tur === 'ana' ? 0.22 : -0.22 + Math.random() * 0.5, uz: tur === 'ana' ? 6.5 : 5.4, r, can: cn, canT: cn, hiz: hz * z.hiz * (1 + dalga * 0.05), faz: Math.random() * 6.28, yan: 0, flas: 0, olu: -1, ates: z.mermi * (0.35 + Math.random() * 0.4), gel: 0, puan: pn, dur: tur === 'agir' ? 2.3 + Math.random() * 0.5 : tur === 'ana' ? 3.1 : 0 }); yer.kutup(x.p, x.az, x.yuk, x.uz); S.hava(300, 900, 0.35, 0.05, { nokta: x.p }); return true;
  }
  function patlat(x, guc = 1) {
    x.olu = 0; x.flas = 1; vurulan++; seri++; sonVur = J.zaman; enKombo = Math.max(enKombo, kat()); kabuk.ekle(Math.round(x.puan * kat() * z.kat)); const p = x.p, B = x.tur === 'ana';
    E.halka(p.x, p.y, p.z, null, x.r * 0.8, x.r * 4, 0.5, R.amber, 1, 0.004); E.halka(p.x, p.y, p.z, null, x.r * 0.3, x.r * 2.4, 0.35, R.buz, 0.8, 0.002); E.sac(p.x, p.y, p.z, B ? 46 : 22, B ? 2.6 : 1.9, 0.85, { omur: 0.6, yar: 0.0024 }); S.vurus(B ? 62 : 95, B ? 0.34 : 0.22, p, 0.7); S.hava(1900, 180, B ? 0.7 : 0.35, B ? 0.3 : 0.2, { nokta: p, q: 0.6 }); S.ton(523 * Math.pow(1.0595, Math.min(seri, 12)), 0.2, 0.06, { nokta: p });
    if (B) for (const o of L) if (o.var && o.olu < 0 && o !== x) { o.can = 0; o.olu = 0; o.flas = 1; vurulan++; kabuk.ekle(Math.round(o.puan * z.kat)); E.sac(o.p.x, o.p.y, o.p.z, 12, 1.8, 0.85); }
  }
  function vur(x, guc) { if (x.olu >= 0) return; isabet++; x.can -= guc; x.flas = 1; if (x.can <= 0) patlat(x, guc); else { E.sac(x.p.x, x.p.y, x.p.z, 9, 1.4, 0.3, { yar: 0.0018 }); S.ton(740, 0.1, 0.08, { f2: 420, nokta: x.p, tur: 'triangle' }); S.hava(3000, 900, 0.07, 0.12, { nokta: x.p }); } }
  function darbe(p, hasar) { can = Math.max(0, can - hasar); seri = 0; kalkan.vur(p, can / 100); S.vurus(70, 0.3, p, 0.2); S.ton(180, 0.5, 0.09, { f2: 90, nokta: p, tur: 'triangle' }); for (const k in el) J.zirh?.parla?.(k, 0.5); if (can <= 0) { bitti = true; kabuk.bitir(); } }

  // ---- nişan ve atış
  function nisan(e, K) { let en = K, s = null; for (const x of L) { if (!x.var || x.olu >= 0 || x.gel < 0.5) continue; a.copy(x.p).sub(e.nokta); const u = a.length(), f = a.angleTo(e.yon) - Math.atan(x.r / u) * 0.7 - (x === e.hedef ? 0.035 : 0); if (f < en) { en = f; s = x; } } e.hedef = s; }
  function ates(e, buyuk) {
    const x = A.find(x => !x.var); if (!x) return; sonAtis = J.zaman; e.dinlen = buyuk ? 0.6 : ELARA; atis++; x.var = true; x.buyuk = buyuk; x.guc = buyuk ? 4 : 1; x.hedef = e.hedef; x.omur = 0; x.p.copy(e.nokta).addScaledVector(e.yon, 0.03); x.v.copy(e.yon).multiplyScalar(buyuk ? 8 : 10); if (e.hedef) x.v.copy(e.hedef.p).sub(x.p).normalize().multiplyScalar(buyuk ? 8 : 10);
    const p = e.nokta; E.halka(p.x, p.y, p.z, e.yon, 0.02, buyuk ? 0.2 : 0.085, 0.28, buyuk ? R.amber : R.buz, 0.9, 0.002); E.sac(p.x, p.y, p.z, buyuk ? 14 : 5, 1.2, buyuk ? 0.8 : 0.1, { yon: e.yon, yay: 0.6, omur: 0.22 }); J.zirh?.parla?.(e.ad, buyuk ? 1 : 0.7);
    if (buyuk) { S.ton(700, 0.45, 0.17, { f2: 90, nokta: p, tur: 'triangle' }); S.hava(2600, 200, 0.45, 0.24, { nokta: p, q: 0.6 }); S.ton(70, 0.4, 0.22, { f2: 42, nokta: p }); } else { S.ton(1450, 0.13, 0.085, { f2: 380, nokta: p, tur: 'triangle' }); S.hava(4200, 900, 0.1, 0.09, { nokta: p, q: 0.8 }); }
  }
  function elAdim(h, dt, oynuyor) {
    const e = el[h.ad], fare = h.tur === 'fare' || h.tur === 'kol'; e.dinlen = Math.max(0, e.dinlen - dt); let durus = false;
    if (h.var && oynuyor) {
      if (fare) { durus = h.tetik; e.nokta.copy(h.isin.baslangic).addScaledVector(h.isin.yon, h.tur === 'fare' ? 0.35 : 0.08); if (h.tur === 'fare') e.nokta.y -= 0.08; c.copy(h.isin.baslangic).addScaledVector(h.isin.yon, 4); e.yon.copy(c).sub(e.nokta).normalize(); }
      else {
        a.copy(h.p).sub(bas.konum); const uz = a.length() || 1; a.divideScalar(uz); const on = uz > 0.24 && a.angleTo(bas.ileri) < 1.05, E1 = e.durus ? 0.34 : 0.52;
        durus = on && h.kiv < (e.durus ? 0.46 : 0.36) && h.normal.dot(bas.ileri) > E1 && h.normal.dot(a) > E1 * 0.7 && !h.tetik; const y = J.zirh?.yayici?.(h.ad); e.nokta.copy(y ? y.nokta : h.p).addScaledVector(h.normal, 0.02);
        b.copy(bas.konum).addScaledVector(bas.sag, 0.17 * h.yan); b.y -= 0.2; c.copy(e.nokta).sub(b).normalize().multiplyScalar(0.58).addScaledVector(h.normal, 0.42).normalize(); if (e.gos > 0.05) e.yon.lerp(c, yari(dt, 0.035)).normalize(); else e.yon.copy(c);
        // yumrukta birikir; açınca 0,7 sn içinde avuç ileri bakarsa güçlü atış
        if (on && h.kiv > 0.66) { const o = e.dol; e.dol = Math.min(1, e.dol + dt / DOL); if (o < 1 && e.dol >= 1) { S.ton(880, 0.22, 0.09, { nokta: h.p }); S.ton(1320, 0.25, 0.06, { gec: 0.06, nokta: h.p }); } if (e.dol >= 1) e.dolu = 0.7; } else { e.dol = Math.max(0, e.dol - dt * 4); e.dolu = Math.max(0, e.dolu - dt); }
      }
    } else { e.dol = e.dolu = 0; }
    e.durus = durus; e.gos += ((durus ? 1 : 0) - e.gos) * yari(dt, 0.05); e.ses.ayarla(140 + 380 * e.dol * e.dol, oynuyor && e.dol > 0.05 ? 0.012 + 0.035 * e.dol : 0);
    if (durus) { nisan(e, z.yardim * (e.dolu > 0 ? 1.5 : 1)); if (e.dolu > 0 && J.zaman - sonAtis > 0.2) { ates(e, true); e.dolu = e.dol = 0; } else if (!e.dinlen && J.zaman - sonAtis > ARA) ates(e, false); } else if (e.gos < 0.1) e.hedef = null;
    // avuç halkası, yumruk birikimi, nişan
    const P = E.P, n = e.yon; if (e.dol > 0.02 || e.dolu > 0) { w1.set(n.z, 0, -n.x); if (w1.lengthSq() < 1e-4) w1.set(1, 0, 0); w1.normalize(); w2.crossVectors(n, w1); const k = e.dolu > 0 ? 1 : e.dol, c3 = k >= 1 ? R.amber : R.buz; P.halka(h.p, w2, w1, 0.075, 0.0024, c3, 0.95, J.zaman * 2, 6.283 * k); P.nokta(h.p.x, h.p.y, h.p.z, 0.05 + 0.05 * k, c3, 0.3 + 0.4 * k, 0); for (let i = 0; i < 5; i++) { const t = (J.zaman * 1.6 + i * 0.618) % 1, f = i * 2.4 + J.zaman; a.copy(h.p).addScaledVector(w1, Math.cos(f) * 0.16 * (1 - t)).addScaledVector(w2, Math.sin(f) * 0.16 * (1 - t)); P.nokta(a.x, a.y, a.z, 0.003, c3, k * t, 1); } }
    if (e.gos > 0.03) { const x = e.hedef, g = e.gos; a.copy(n).multiplyScalar(-1); w1.set(a.z, 0, -a.x).normalize(); w2.crossVectors(a, w1); if (x) c.copy(x.p); else c.copy(e.nokta).addScaledVector(n, 2.6); e.uc.lerp(c, e.gos < 0.2 ? 1 : yari(dt, 0.04)); const r = x ? x.r * 1.75 : 0.045; for (let i = 0; i < 3; i++) P.halka(e.uc, w1, w2, r, x ? 0.0035 : 0.002, x ? R.amber : R.buz, g * (x ? 0.95 : 0.55), i * 2.094 + J.zaman * (x ? 1.4 : 0.4), 1.15); }
  }
  // ---- dronların mermisi
  function mermiAt(x) { const m = M.find(m => !m.var); if (!m) return; m.var = true; m.don = false; m.kim = x; m.yas = 0; m.p.copy(x.p); m.o.copy(x.p); yer.kutup(m.hd, (Math.random() * 2 - 1) * 0.55, -0.34 + Math.random() * 0.26, KALM); m.v.copy(m.hd).sub(m.p).normalize().multiplyScalar(1.45 * Math.sqrt(z.hiz)); S.ton(330, 0.28, 0.07, { f2: 620, nokta: x.p, tur: 'triangle' }); x.flas = 0.6; }
  function mermiler(dt) {
    for (const m of M) { if (!m.var) continue; m.o.copy(m.p); m.p.addScaledVector(m.v, dt); m.yas += dt; const P = E.P, rk = m.don ? R.buz : R.uyari; a.copy(m.v).normalize(); P.nokta(m.p.x, m.p.y, m.p.z, 0.055, rk, 0.75, 0); P.nokta(m.p.x, m.p.y, m.p.z, 0.012, rk, 1, 1); b.copy(m.p).addScaledVector(a, -0.16); P.cizgi(b, m.p, 0.001, 0.006, rk, 0.8, 0, 1);
      if (!m.don) { const k = m.p.distanceTo(m.hd); w1.copy(bas.konum).sub(m.hd).normalize(); w2.set(w1.z, 0, -w1.x).normalize(); c.crossVectors(w1, w2); if (k < 1.5) P.halka(m.hd, w2, c, 0.045 + 0.07 * k, 0.0016, R.uyari, 0.9 * (1 - k / 1.5) + 0.1, J.zaman, 6.283, 6, 0.5);
        let kim = null; for (const h of eller.L) { if (!h.var) continue; if (h.tur === 'fare' ? h.tik && eller.isinda(h, m.p, 0.16) : eller.degdi(h, m.o, m.p, 0.15)) { kim = h; break; } }
        if (kim) { m.don = true; karsilanan++; kabuk.ekle(Math.round(15 * z.kat)); m.yas = 0; const h = m.kim?.var && m.kim.olu < 0 ? m.kim : null; m.kim = h; if (h) m.v.copy(h.p).sub(m.p).normalize().multiplyScalar(7); else m.v.multiplyScalar(-4); E.halka(m.p.x, m.p.y, m.p.z, null, 0.03, 0.17, 0.35, R.buz, 1, 0.003); E.sac(m.p.x, m.p.y, m.p.z, 12, 1.1, 0.1); S.ton(988, 0.25, 0.1, { f2: 1480, nokta: m.p }); S.vurus(160, 0.14, m.p, 0.8); J.zirh?.parla?.(kim.ad, 1); continue; }
        if (k < 0.05 || m.v.dot(a.copy(m.hd).sub(m.p)) < 0) { m.var = false; darbe(m.p, z.hasar * 0.7); E.sac(m.p.x, m.p.y, m.p.z, 8, 0.8, 0.9); if (bitti) return; } }
      else { const h = m.kim; if (h?.var && h.olu < 0) { a.copy(h.p).sub(m.p); if (a.length() < h.r + 0.14) { vur(h, 3); m.var = false; } else m.v.lerp(a.normalize().multiplyScalar(7), yari(dt, 0.05)); } if (m.yas > 1.6) m.var = false; } }
  }
  function atislar(dt) {
    for (const x of A) { if (!x.var) continue; x.omur += dt; const H = x.hedef; if (H?.var && H.olu < 0) { a.copy(H.p).sub(x.p); const u = a.length(), h = x.v.length(); if (u < H.r + h * dt * 1.1 + 0.03) { x.var = false; vur(H, x.guc); if (x.buyuk) { E.halka(H.p.x, H.p.y, H.p.z, null, 0.1, 0.75, 0.5, R.amber, 1, 0.005); for (const o of L) if (o !== H && o.var && o.olu < 0 && o.p.distanceTo(H.p) < 0.85) vur(o, 2); } if (bitti) return; continue; } x.v.copy(a.multiplyScalar(h / u)); }
      else if (H) x.hedef = null; else for (const o of L) if (o.var && o.olu < 0 && o.p.distanceTo(x.p) < o.r + 0.1) { vur(o, x.guc); x.var = false; break; } if (!x.var) continue;
      x.p.addScaledVector(x.v, dt); if (x.omur > 0.9) { x.var = false; seri = H ? seri : Math.max(0, seri - 1); continue; } a.copy(x.v).normalize(); b.copy(x.p).addScaledVector(a, x.buyuk ? -0.6 : -0.42); const P = E.P, rk = x.buyuk ? R.amber : R.buz; P.cizgi(b, x.p, 0.0015, x.buyuk ? 0.016 : 0.0075, rk, 1, 0, 1); P.nokta(x.p.x, x.p.y, x.p.z, x.buyuk ? 0.11 : 0.05, rk, 0.8, 0); }
  }
  function dronlar(dt, oynuyor) {
    suru.basla(); const t = J.zaman; for (const x of L) { if (!x.var) continue; x.flas = Math.max(0, x.flas - dt * 4.5); x.gel = Math.min(1, x.gel + dt * 1.8);
      if (x.olu >= 0) { x.olu += dt * (x.tur === 'ana' ? 0.7 : 1.35); if (x.olu >= 1) { x.var = false; continue; } }
      else if (oynuyor) { const onceki = x.az, sal = x.tur === 'hizli' ? 0.95 : x.tur === 'dron' ? 0.4 : 0.22; x.faz += dt; x.az = kis(x.az + Math.cos(x.faz * (x.tur === 'hizli' ? 2.3 : 1.1)) * sal * dt * z.hiz * 0.55, -0.6, 0.6); x.sol = (x.az - onceki) / Math.max(dt, 1e-3);
        if (x.uz > Math.max(x.dur, KAL)) { const giris = x.uz > 4.4 ? 2.1 : 1; x.uz -= x.hiz * giris * dt; } if (x.dur && x.uz <= x.dur + 0.3) { x.ates -= dt; if (x.ates <= 0) { mermiAt(x); x.ates = x.tur === 'ana' ? z.mermi * 0.55 : z.mermi; } if (x.tur === 'agir') x.dur = Math.max(1.8, x.dur - dt * 0.02); }
        if (!x.dur && x.uz <= KAL + x.r) { yer.kutup(x.p, x.az, x.yuk, KAL); x.olu = 0.05; darbe(x.p, x.tur === 'hizli' ? z.hasar * 0.7 : z.hasar); E.sac(x.p.x, x.p.y, x.p.z, 16, 1.2, 0.9); if (bitti) return; } }
      yer.kutup(x.p, x.az, x.yuk + Math.sin(x.faz * 1.7) * 0.05, x.uz); a.copy(bas.konum).sub(x.p); a.y *= 0.6; a.normalize(); b.set(0, 1, 0); w1.crossVectors(b, a).normalize(); b.crossVectors(a, w1); x.yan += (kis(x.sol * 0.9, -0.7, 0.7) - x.yan) * yari(dt, 0.1); m4.makeBasis(w1, b, a); q.setFromRotationMatrix(m4); w2.set(0, 0, 1); m4.makeRotationZ(-x.yan + (x.olu < 0 ? 0 : x.olu)); q.multiply(QZ.setFromRotationMatrix(m4)); const olu = x.olu >= 0 ? x.olu : 0;
      suru.ekle(x.p, x.r * (x.flas > 0 && x.olu < 0 ? 1 + x.flas * 0.1 : 1), q, 0.95, olu ? 1 : x.gel, olu, x.flas, x.tur === 'hizli' ? R.amber : R.uyari, t * 21 + x.faz);
      if (x.olu < 0) { E.P.nokta(x.p.x + a.x * x.r * 0.62, x.p.y + a.y * x.r * 0.62, x.p.z + a.z * x.r * 0.62, x.r * 0.42, x.tur === 'hizli' ? R.amber : R.uyari, 0.5 * x.gel, 0); if (x.canT > 1) E.P.halka(x.p, w1, b, x.r * 1.45, 0.003, R.uyari, 0.9 * x.gel, 1.571, 6.283 * x.can / x.canT); } }
    suru.bitir();
  }
  const QZ = new THREE.Quaternion();
  return { sifirla, basla() { dalgaBasla(); }, tablo: () => [['DALGA', `${Math.max(1, dalga)}/${DALGA.length}`], ['PUAN', kabuk.puan], kat() > 1 && J.zaman - sonVur < 3 ? ['KOMBO', '×' + kat(), true] : ['KALKAN', `%${Math.round(can)}`, can <= 35]],
    ozet: () => ({ puan: kabuk.puan, baslik: can > 0 ? 'Görev tamam' : 'Kalkan düştü', soz: can > 0 ? `Görev tamam, ${kabuk.puan} puan.` : `Kalkan ${dalga}. dalgada düştü, ${kabuk.puan} puan.`, satir: [['Dalga', `${can > 0 ? DALGA.length : dalga}/${DALGA.length}`], ['Düşürülen dron', vurulan], ['Karşılanan mermi', karsilanan], ['Kalan kalkan', `%${Math.round(can)}`]] }),
    bitti() { for (const m of M) m.var = false; for (const x of L) if (x.var && x.olu < 0) { x.olu = 0; x.flas = 0.5; } for (const k in el) el[k].ses.ayarla(140, 0); }, tema(t) { suru.tema(t); kalkan.tema(); },
    tick(dt, oynuyor) {
      if (oynuyor && !bitti) {
        if (mola > 0) { mola -= dt; if (mola <= 0) dalgaBasla(); } else if (kuyruk.length) { sonra -= dt; const cok = Math.round((4 + dalga * 0.6) * Math.sqrt(z.say)); if (sonra <= 0 && canli() < cok) { dogur(kuyruk.shift()); sonra = (1.35 - dalga * 0.1) * z.ara; } else if (!canli()) sonra = Math.min(sonra, 0.5); }
        else if (!canli() && dalga) { if (dalga >= DALGA.length) { kabuk.ekle(Math.round(can * 2 * z.kat)); bitti = true; kabuk.bitir(); } else { mola = 2.4; can = Math.min(100, can + 15); kabuk.duyur('DALGA TEMİZ', `Kalkan %${Math.round(can)}`, 2, 'onay'); [523, 659, 784].forEach((f, i) => S.ton(f, 0.35, 0.08, { gec: i * 0.09 })); } }
        if (seri && J.zaman - sonVur > 4) seri = 0;
      }
      dronlar(dt, oynuyor && !bitti); for (const h of eller.L) elAdim(h, dt, oynuyor && !bitti); if (oynuyor && !bitti) { mermiler(dt); atislar(dt); } else for (const x of A) x.var = false; kalkan.tick(dt, yer);
    },
    birak() { for (const k in el) el[k].ses.birak(); suru.birak(); kalkan.birak(); },
    _: { L, A, M, el, suru, get dalga() { return dalga; }, get can() { return can; }, set can(v) { can = v; }, get kuyruk() { return kuyruk; }, get vurulan() { return vurulan; }, get atis() { return atis; }, get karsilanan() { return karsilanan; }, dogur, mermiAt, atla(n) { dalga = n - 1; kuyruk = []; for (const x of L) x.var = false; mola = 0.01; } } };
}
