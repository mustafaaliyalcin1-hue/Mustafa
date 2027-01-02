// Zırh eldiveni: iki el = iki çizim (+ yalnız yayıcı parlarken bir hale). Kurulma: her parça odanın bir yanından döne döne gelir, canlı ele kenetlenir.
import * as THREE from 'three';
import { plakaMalzeme, boya } from './plaka.js';
import { elKalibi, YUVA as Y, YUVA_SAYI } from './eldiven-kalip.js';
import { ElPoz } from './eldiven-poz.js';
const V3 = THREE.Vector3, kis = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ara = (x, a, b) => { const k = kis((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const IKI = ['sol', 'sag'], DURUM = { yok: 0, kur: 1, takili: 2, cik: 3 };
const a = new V3(), b = new V3(), c = new V3(), UST = new V3(0, 1, 0), q = new THREE.Quaternion(), m = new THREE.Matrix4(), m2 = new THREE.Matrix4();

// ---- malzeme: ortak plaka malzemesi + parça başına (kemik matrisinin boş alt satırında) ışık, görünürlük, kenet parlaması
function malzeme(J) {
  const M = plakaMalzeme(J, { kemik: YUVA_SAYI, transparent: true, blending: THREE.NoBlending, ekUniform: { uYay: { value: 0 }, uDol: { value: -1 }, uNab: { value: -9 }, uGost: { value: 1 } } }); // saydam sıra: panellerden sonra, kask ekranından önce çizilir
  const deg = (s, A, B) => { if (!s.includes(A)) console.warn('[jarvis] eldiven: plaka gölgelendiricisi değişmiş:', A.slice(0, 40)); return s.replace(A, B); };
  let v = M.vertexShader, f = M.fragmentShader;
  v = deg(v, 'varying float vTon;', 'varying float vTon; attribute float aEk; varying float vEk; varying vec3 vB;');
  v = deg(v, `mat4 M = viewMatrix * uKemik[int(aKemik + 0.5)];`, 'mat4 K = uKemik[int(aKemik + 0.5)]; vB = vec3(K[0][3], K[1][3], K[2][3]); vEk = aEk; K[0][3] = 0.0; K[1][3] = 0.0; K[2][3] = 0.0; mat4 M = viewMatrix * K;');
  f = deg(f, 'uniform float uIsi, uGor, uZ;', 'uniform float uZ, uYay, uDol, uNab, uGost; varying float vEk; varying vec3 vB;\n#define uIsi isi\n#define uGor vB.y\n');
  f = deg(f, 'void main(){', 'void main(){ float isi = vB.x; if (vTon > 2.5 && vTon < 3.5) { float d = (vEk - uNab) * 7.0; isi = min(1.0, isi + 0.7 * exp(-d * d) + max(0.0, vB.z)); }');
  f = deg(f, 'if (er > uGor) discard;', `if (er > uGor || (!gl_FrontFacing && vB.z > -0.5)) discard; // iç yüz yalnız uçan parçada: kolluğun açık ağzından gerçek kol görünür
        float kumas = 0.0; if (vTon > 6.5) { vec2 o = vec2(vY.x + vY.z, vY.x - vY.z) * 210.0, d2 = abs(fract(o) - 0.5) * 2.0, w = fwidth(o) * 1.6 + 0.001; vec2 k = smoothstep(vec2(0.16) + w, vec2(0.0), 1.0 - d2); kumas = 1.0 - 0.75 * max(k.x, k.y) * (1.0 - smoothstep(0.25, 0.7, max(w.x, w.y))); }
        else if (vTon > 5.5) { float y = smoothstep(0.0, 0.05, uDol - vEk + 0.085); vec3 r = uDol < 0.2 && uGost > 0.5 ? uAmber : mix(uAna, uBuz, 0.5); gl_FragColor = vec4(r * (0.10 + 0.95 * y), 1.0); return; }
        else if (vTon > 4.5) { float y = 0.5 + 0.5 * dot(n, g); vec3 r = mix(uAna * 0.30, mix(uBuz, vec3(1.0), 0.35 * uYay), smoothstep(0.0, 0.8, uYay + 0.12)); gl_FragColor = vec4(r * (0.55 + 0.45 * y), 1.0); return; }`);
  f = deg(f, 'if (vTon > 2.5) {', 'if (vTon > 2.5 && vTon < 6.5) {');
  f = deg(f, 'vec3 taban = (', 'vec3 taban = (vTon > 6.5 ? vec3(0.034, 0.041, 0.049) + vec3(0.034, 0.039, 0.044) * kumas : ');
  f = deg(f, 'gl_FragColor = vec4(c + uBuz * kn, 1.0); }', 'c *= mix(0.3, 1.0, vEk) * (gl_FrontFacing ? 1.0 : 0.4); c += uBuz * max(0.0, vB.z) * (0.10 + 0.9 * f); gl_FragColor = vec4(c + uBuz * kn, 1.0); }');
  M.vertexShader = v; M.fragmentShader = f; return M;
}

// ---- kurulma çizelgesi: [yuva, sıra 0..1]. Kollukten öne, oradan parmak uçlarına
const SIRA = [[Y.kolAna, 0], [Y.kolAlt, 0.07], [Y.kolOn, 0.17], [Y.kapakA, 0.25], [Y.kapakB, 0.28], [Y.halka, 0.3], [Y.sirtArka, 0.38], [Y.avuc, 0.43], [Y.sirtOrta, 0.49], [Y.plaka, 0.53], [Y.sirtOn, 0.57], ...[0, 1, 2, 3].map(i => [Y.bogum + i, 0.62 + i * 0.03]), ...[0, 1, 2].flatMap(i => [0, 1, 2, 3, 4].filter(f => f || i).map(f => [Y.plaka + f * 3 + i, 0.66 + i * 0.11 + f * 0.025])), [Y.yaprak, 0.86], [Y.yaprak + 1, 0.9], [Y.yaprak + 2, 0.94], [Y.kilit, 1]];
// astar kollukten uca sarar
const ASTAR = [[Y.kol, 0], [Y.koruk, 0.12], [Y.el, 0.2], ...[0, 1, 2, 3, 4].flatMap(f => [0, 1, 2].map(i => [Y.astar + f * 3 + i, 0.3 + i * 0.13]))];
const SES = { sol: { ucus: [Y.kolAna, Y.bogum], kilit: [[Y.kolAlt, 0.7], [Y.sirtArka, 0.6], [Y.sirtOn, 0.55], [Y.kilit, 0.9]] }, sag: { ucus: [Y.kolAna, Y.sirtOrta], kilit: [[Y.kolAna, 0.8], [Y.halka, 0.6], [Y.sirtOrta, 0.65], [Y.kilit, 1]] } };

export function eldivenKur(J) {
  const { bus, durum } = J, mlz = { sol: malzeme(J), sag: malzeme(J) }, eller = {}; let hazir = false, istek = null, gizli = false, govde = 0, govdeVar = false, tS = 0, pil = -1, hale = null, tServo = 0;
  for (const ad of IKI) {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mlz[ad]); mesh.name = 'zirh-eldiven-' + ad; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 95; mesh.visible = false; J.sahne.add(mesh);
    eller[ad] = { ad, yan: ad === 'sol' ? -1 : 1, mesh, u: mlz[ad].uniforms, K: mlz[ad].uniforms.uKemik.value, poz: new ElPoz(ad), durum: DURUM.yok, t: 0, sure: 1, gor: 0, gorunur: false, parla: 0, parlaH: 0, nab: -9, flas: 0, yumruk: 0, yumKilit: false, acik: 0, hiz: 0, flapH: 0, bukOn: new Float32Array(5), isiP: new Float32Array(5), dol: -1, orta: null,
      par: Array.from({ length: YUVA_SAYI }, (_, i) => ({ i, t0: 0, sure: 0.5, yol: new V3(), yan: new V3(), eksen: new V3(1, 0, 0), don: 0, astar: i < Y.plaka, kondu: false, kalkti: false, flas: 0, k: 1 })) };
  }
  (async () => { // kalıbı dilim dilim ör, aynasını çıkar
    const it = elKalibi(); let r; while (!(r = it.next()).done) await new Promise(k => setTimeout(k, 0));
    for (const ad of IKI) { const g = r.value.geo(ad === 'sol'); eller[ad].mesh.geometry.dispose(); eller[ad].mesh.geometry = g; eller[ad].orta = g.userData.orta; await new Promise(k => setTimeout(k, 0)); }
    hazir = true;
  })().catch(e => J.hataYaz('zırh kalıbı', e));
  navigator.getBattery?.().then(p => { const y = () => { pil = p.level; }; y(); p.addEventListener('levelchange', y); }).catch(() => {}); // gözlüğün gerçek pili; yoksa çubuk yalnız sesi gösterir
  { // avuç halesi: iki el tek örgü, göze dönük iki kare
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1].flatMap(i => [-1, -1, i, 1, -1, i, 1, 1, i, -1, 1, i]), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    hale = new THREE.Mesh(g, J.mat.isikShader({ uniforms: { uP: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uR: { value: new THREE.Color().setStyle(J.tema.buz, THREE.LinearSRGBColorSpace) } }, vertexShader: 'uniform vec4 uP[2]; varying vec2 v; varying float g; void main(){ vec4 q = uP[int(position.z + 0.5)]; g = q.w; v = position.xy; vec4 p = viewMatrix * vec4(q.xyz, 1.0); p.xy += position.xy * (0.028 + 0.03 * g); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform vec3 uR; varying vec2 v; varying float g; void main(){ vec2 a = abs(v); float h = max(a.x * 0.866 + a.y * 0.5, a.y), k = max(0.0, 1.0 - h); gl_FragColor = vec4(uR, k * k * 0.42 * g); }' }));
    hale.frustumCulled = false; hale.renderOrder = 96; hale.visible = false; hale.name = 'zirh-hale'; J.sahne.add(hale);
  }
  bus.on('tema:degisti', () => { for (const ad of IKI) boya(mlz[ad], J.tema); hale.material.uniforms.uR.value.setStyle(J.tema.buz, THREE.LinearSRGBColorSpace); });

  const ses = (ad, E, yuva, guc) => { const nokta = new V3().copy(E.orta[yuva]).applyMatrix4(E.poz.M[yuva]); bus.emit('efekt', { ad, nokta, guc }); };
  function planla(E, sure) { // uçuş yönleri: önden, yanlardan, aşağıdan, yukarıdan; asla başın içinden
    const gec = E.ad === 'sol' ? sure * 0.08 : 0, T = sure - sure * 0.08, uc = kis(sure * 0.34, 0.3, 1.05), W = E.poz.j[0]; E.durum = DURUM.kur; E.t = 0; E.sure = sure; E.nab = -9; E.uc = uc;
    a.subVectors(W, J.bas.konum).setY(0).normalize(); if (a.lengthSq() < 0.5) a.copy(J.bas.ileri).setY(0).normalize(); b.set(-a.z, 0, a.x);
    for (const [i, s] of ASTAR) { const p = E.par[i]; p.t0 = gec + s * T; p.sure = Math.max(0.2, T * 0.22); p.kondu = p.kalkti = false; p.flas = 0; }
    let n = 0; for (const [i, s] of SIRA) { const p = E.par[i], r = n++ * 2.39996 + E.yan, el = [0.35, -0.5, 0.75, 0.1][n % 4]; p.t0 = gec + s * (T - uc); p.sure = uc * (0.85 + 0.15 * Math.abs(Math.sin(r * 3))); p.kondu = p.kalkti = false; p.flas = 0;
      const u = 0.45 + 0.35 * Math.cos(r), y = Math.sin(r) * 0.9 + E.yan * 0.35; p.yol.copy(a).multiplyScalar(u).addScaledVector(b, y); p.yol.y = el; p.yol.normalize().multiplyScalar(0.55 + 0.4 * Math.abs(Math.cos(r * 1.7))); p.yan.crossVectors(p.yol, UST).normalize().multiplyScalar(n % 2 ? 0.14 : -0.14); p.eksen.set(Math.sin(r * 2), Math.cos(r * 1.3), Math.sin(r * 0.7)).normalize(); p.don = (n % 2 ? 1 : -1) * (3.5 + 2.5 * Math.abs(Math.sin(r))); }
  }
  function tak(E) { E.durum = DURUM.takili; for (const p of E.par) { p.kondu = true; p.k = 1; p.flas = 0; } E.nab = 1.3; }
  function cikar(E) { if (E.durum === DURUM.yok || E.durum === DURUM.cik) return; if (!E.gorunur || !E.mesh.visible) { E.durum = DURUM.yok; return; } const yari = E.durum === DURUM.kur, t = E.t; E.durum = DURUM.cik; E.t = 0; E.sure = 0.75; for (const [i, s] of SIRA) { const p = E.par[i]; p.k0 = yari && t < p.t0 + p.sure ? 0 : 1; p.t0 = (1 - s) * 0.3; p.yol.subVectors(a.copy(E.orta[i]).applyMatrix4(E.poz.M[i]), E.poz.j[9]).normalize().addScaledVector(J.bas.ileri, 0.5).normalize().multiplyScalar(0.22); } for (const [i, s] of ASTAR) { E.par[i].t0 = 0.28 + (0.6 - s) * 0.35; E.par[i].k0 = E.par[i].k; } if (E.ad === 'sag' || eller.sag.durum !== DURUM.cik) ses('zirh-ucus', E, Y.kolAna, 0.6); }

  // ---- bir parçanın bu andaki matrisi: hedef × uçuş
  function ucur(E, i, p, dt) {
    const H = E.poz.M[i], K = E.K[i]; let gor = 1; p.flas = Math.max(0, p.flas - dt * 2.6);
    if (E.durum === DURUM.takili) { K.copy(H); p.k = 1; } else if (E.durum === DURUM.kur) {
      const x = kis((E.t - p.t0) / p.sure);
      if (p.astar) { gor = p.k = x; K.copy(H); if (x >= 1 && !p.kondu) p.kondu = true; } else if (x <= 0) { p.k = 0; gor = 0; K.copy(H); } else {
        if (!p.kalkti) { p.kalkti = true; if (SES[E.ad].ucus.includes(i)) ses('zirh-ucus', E, i, 0.8); }
        // yaklaş (0..0.84) → 14 mm üstte bir an süzül → kenet
        const y = kis(x / 0.84), e = 1 - Math.pow(1 - y, 2.6), g = kis((x - 0.84) / 0.16), kn = g * g * g, uz = (1 - e) , kal = 0.014 * (1 - kn) * ara(y, 0.5, 1); gor = ara(x, 0, 0.22);
        c.copy(E.orta[i]).applyMatrix4(H); a.copy(p.yol).multiplyScalar(uz).addScaledVector(p.yan, Math.sin(e * Math.PI) * (1 - e)); b.copy(E.poz.y).multiplyScalar(i === Y.avuc || i === Y.kolAlt || (i >= Y.yaprak && i < Y.halka) ? -1 : 1); a.addScaledVector(b, kal);
        q.setFromAxisAngle(p.eksen, p.don * uz * (1 - 0.35 * e)); const s = (0.82 + 0.18 * e) * (1 + 0.05 * Math.sin(g * Math.PI)); m.makeRotationFromQuaternion(q).scale(b.set(s, s, s)); m2.makeTranslation(-c.x, -c.y, -c.z); m.multiply(m2); m2.makeTranslation(c.x + a.x, c.y + a.y, c.z + a.z); m.premultiply(m2); K.multiplyMatrices(m, H); p.k = x;
        if (x >= 1 && !p.kondu) { p.kondu = true; p.flas = 1; for (const [y, g] of SES[E.ad].kilit) if (y === i) ses('zirh-kilit', E, i, g); }
      }
    } else { const x = kis((E.t - p.t0) / 0.38), e = x * x; gor = p.k = (p.k0 ?? 1) * (1 - ara(x, p.astar ? 0 : 0.25, 1)); K.copy(H); if (!p.astar && x > 0) { m.makeTranslation(p.yol.x * e, p.yol.y * e, p.yol.z * e); K.premultiply(m); } }
    if (p.kondu && p.flas > 0 && !p.astar) { const s = 1 - 0.045 * Math.sin(Math.min(1, (1 - p.flas) * 3.2) * Math.PI), o = E.orta[i]; m.makeScale(s, s, s); m.setPosition(o.x * (1 - s), o.y * (1 - s), o.z * (1 - s)); K.multiply(m); } // kenet sıkışması
    return gor;
  }

  function elTick(E, dt) {
    const P = E.poz, X = J.zirhEl?.(E.ad) || J.el, gor = !!(X?.kaynak && X.kaynak(E.ad) === 'el' && X.var(E.ad)) && P.oku(J, dt); if (gor && !E.gorunur && E.gor < 0.02) P.yeni = true; E.gorunur = gor;
    if (hazir && istek && gor && E.durum === DURUM.yok) { if (istek.hemen) tak(E); else { P.coz(J.bas, govde, dt); planla(E, istek.sure); } }
    const gorH = gor && !gizli ? 1 : 0; E.gor = gorH ? Math.min(1, E.gor + dt / 0.28) : Math.max(0, E.gor - dt / 0.22); const goster = hazir && E.durum !== DURUM.yok && E.gor > 0.004; E.mesh.visible = goster; if (!goster) { if (E.durum === DURUM.cik) E.durum = DURUM.yok; E.parla = E.parlaH = 0; return; }
    if (E.durum === DURUM.kur || E.durum === DURUM.cik) E.t += dt;

    // yaşayan ayrıntılar
    const av = gor ? X.avuc(E.ad) : null, tam = E.durum === DURUM.takili, yum = t => 1 - Math.exp(-dt / t), h = gor ? X.hiz(E.ad)?.length() || 0 : 0; E.hiz += (h - E.hiz) * yum(0.05);
    if (gor) { const fh = tam && durum.kalite ? ara(E.hiz, 0.35, 1.7) : 0; E.flapH += ((fh - P.flap) * 260 - E.flapH * 24) * Math.min(dt, 0.02); P.flap = kis(P.flap + E.flapH * Math.min(dt, 0.02), 0, 1.15);
      const k4 = (P.bukum[1] + P.bukum[2] + P.bukum[3] + P.bukum[4]) / 4, sik = E.yumKilit ? k4 > 0.66 : k4 > 0.8; if (sik !== E.yumKilit) { E.yumKilit = sik; if (sik && tam) { E.par[Y.halka].flas = E.par[Y.kilit].flas = 0.8; if (tServo < tS) { tServo = tS + 0.9; ses('zirh-servo', E, Y.halka, 0.35); } } } E.yumruk += ((sik ? 1 : 0) - E.yumruk) * yum(0.045); P.kilit = tam ? E.yumruk : 0;
      E.acik += ((tam && !sik ? Math.max(ara(1 - k4, 0.72, 0.93) * 0.6, ara(E.parla, 0.05, 0.5)) : 0) - E.acik) * yum(0.07); P.yaprak = E.acik; P.coz(J.bas, govde, dt); }
    E.parlaH = Math.max(0, E.parlaH - dt * 2.2); E.parla += (E.parlaH - E.parla) * yum(E.parlaH > E.parla ? 0.045 : 0.16); E.flas = Math.max(0, E.flas - dt * 1.9);
    E.nab = E.nab > 1.25 ? (durum.kalite && E.nab < 9 ? E.nab + dt * 0.35 : -9) : E.nab > -1 ? E.nab + dt * 1.5 : E.nab; if (E.nab > 3.2 || (tam && E.nab === -9 && durum.kalite)) E.nab = -0.2; // damarlarda ara sıra kollukten uca akan nabız

    E.mesh.material.side = tam && E.gor >= 1 && P.flap < 0.02 ? THREE.FrontSide : THREE.DoubleSide; // uçan parçanın ve açık kapağın içi de görünür (program değişmez, yalnız ayıklama)
    // matrisler + parça ışıkları
    const taban = 0.62 + 0.38 * E.parla; for (let f = 0; f < 5; f++) { const r = Math.abs(P.bukum[f] - E.bukOn[f]) / dt; E.bukOn[f] = P.bukum[f]; E.isiP[f] += (kis(0.15 + 0.55 * P.bukum[f] + 0.12 * r) - E.isiP[f]) * yum(0.05); }
    for (let i = 0; i < YUVA_SAYI; i++) { const p = E.par[i], g = ucur(E, i, p, dt), e = E.K[i].elements, f = i >= Y.plaka && i < Y.bogum ? (i - Y.plaka) / 3 | 0 : i >= Y.bogum && i < Y.sirtArka ? i - Y.bogum + 1 : -1; e[3] = Math.min(1, (f < 0 ? taban : Math.max(E.isiP[f], 0.3) + 0.5 * E.parla) * (p.kondu ? 1 : 0.35)); e[7] = E.gor < 1 ? Math.min(g, E.gor) : g; e[11] = !p.astar && ((E.durum === DURUM.kur && !p.kondu) || E.durum === DURUM.cik || ((i === Y.kapakA || i === Y.kapakB) && P.flap > 0.02)) ? -1 : Math.min(1, p.flas * 0.9 + E.flas * 0.5 + (i >= Y.yaprak && i < Y.halka ? E.parla * 1.0 : 0)); if (e[7] < 0.004) { e[0] = e[1] = e[2] = e[4] = e[5] = e[6] = e[8] = e[9] = e[10] = 0; } }
    E.u.uNab.value = tam ? E.nab : -9; E.u.uYay.value = kis(0.25 * E.acik + E.parla);
    const sesli = durum.jarvis === 'dinliyor' || durum.jarvis === 'konusuyor', dol = sesli ? Math.sqrt(kis(durum.seviye)) : pil; E.dol += (dol - E.dol) * yum(sesli ? 0.06 : 0.25); E.u.uDol.value = E.dol; E.u.uGost.value = sesli ? 0 : 1;
    if (E.durum === DURUM.kur && E.t > E.sure * (E.ad === 'sol' ? 1 : 0.92) + 0.05) { E.durum = DURUM.takili; E.nab = -0.2; E.flas = 1; for (const p of E.par) p.kondu = true; bus.emit('zirh:kuruldu', { el: E.ad }); } else if (E.durum === DURUM.cik && E.t > E.sure + 0.1) { E.durum = DURUM.yok; E.mesh.visible = false; }
  }

  return {
    eller, hazir: () => hazir,
    kur(sure = 3.2) { istek = { sure: kis(+sure || 3.2, 0.6, 12), hemen: false }; for (const ad of IKI) { const E = eller[ad]; if (E.durum !== DURUM.yok) { E.durum = DURUM.yok; E.mesh.visible = false; } } },
    tak() { istek = { sure: 1, hemen: true }; for (const ad of IKI) if (hazir && eller[ad].durum !== DURUM.takili && eller[ad].durum !== DURUM.yok) tak(eller[ad]); },
    cikar() { istek = null; for (const ad of IKI) cikar(eller[ad]); },
    sil() { istek = null; for (const ad of IKI) { const E = eller[ad]; E.durum = DURUM.yok; E.gor = E.parla = E.parlaH = 0; E.gorunur = false; E.mesh.visible = false; } hale.visible = false; govdeVar = false; },
    goster(b) { gizli = !b; }, istendi: () => !!istek,
    sira(n = 95) { for (const ad of IKI) eller[ad].mesh.renderOrder = n; hale.renderOrder = n + 1; },
    acik: ad => ad ? eller[ad].mesh.visible && eller[ad].durum === DURUM.takili && eller[ad].gor > 0.5 : IKI.some(x => eller[x].mesh.visible && eller[x].durum === DURUM.takili && eller[x].gor > 0.5),
    parla(ad, guc = 1) { const E = eller[ad]; if (E) E.parlaH = Math.max(E.parlaH, kis(guc)); },
    tick(dt) {
      tS += dt; const B = J.bas; if (Math.hypot(B.ileri.x, B.ileri.z) > 0.25) { const h = Math.atan2(-B.ileri.x, -B.ileri.z); if (!govdeVar) { govde = h; govdeVar = true; } let f = h - govde; f -= Math.round(f / 6.28319) * 6.28319; govde += f * (1 - Math.pow(0.5, dt / 0.5)); } // gövde başı ağırca izler
      let hl = false; for (let i = 0; i < 2; i++) { const E = eller[IKI[i]]; elTick(E, dt); const p = hale.material.uniforms.uP.value[i]; let g = 0; if (E.mesh.visible && E.parla > 0.02 && durum.kalite) { a.subVectors(B.konum, E.poz.yay).normalize(); g = E.parla * E.gor * ara(a.dot(E.poz.yayYon), -0.05, 0.35); } a.copy(E.poz.yay).addScaledVector(E.poz.yayYon, 0.006); p.set(a.x, a.y, a.z, g); if (g > 0.01) hl = true; } hale.visible = hl;
    },
  };
}
