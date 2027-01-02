// BİLEK BIÇAĞI: yumruğunu sıkınca kolluğun üstünden üç kademede çıkar, elini açınca yuvasına girer. Hızlı savrulunca küpleri tam geçtiği düzlemden ikiye böler.
import * as THREE from 'three';
import { plakaMalzeme, levha, YOL, TON, birlestir, boya } from '../../zirh/plaka.js';
import { KARISIM, Kabuk } from '../oyun/ortak.js';
import { POZ } from './eller.js';
import { R_KUP } from './kup.js';
const V = () => new THREE.Vector3(), IKI = ['sol', 'sag'], PAR = 4, IZ = 14, KES_HIZ = 1.0, UC = 0.455; // UC: bilekten bıçak ucuna (m)
const ACIK = [0, 0.015, 0.155, 0.29], GIRIK = [0, -0.16, -0.15, -0.14]; // yuva + üç kademenin başlangıç yeri (kol boyunca)

function kalip() { // her el için: 0 yuva, 1–3 kademeler. +z uca, +y elin sırtından dışa
  const L = []; for (let e = 0; e < 2; e++) { const k = e * PAR, agiz = (yol, x) => [-1, 1].map(s => levha({ yol: yol.map(([a, z]) => [s * a, z]), kal: 0.0019, pah: 0.0004, ton: TON.isik, kenarTon: TON.isik, kemik: k + x, mat: new THREE.Matrix4().makeTranslation(0, 0.0012, 0) }));
    L.push(levha({ yol: YOL.dik(0.05, 0.09, 0.012), kal: 0.011, pah: 0.004, kemik: k, mat: new THREE.Matrix4().makeTranslation(0, -0.011, -0.045), damar: [[[-0.018, -0.03], [-0.018, 0.02], 0.003], [[0.018, -0.03], [0.018, 0.02], 0.003]] }), levha({ yol: YOL.dik(0.03, 0.05, 0.006), kal: 0.006, pah: 0.002, ton: TON.acik, kemik: k, mat: new THREE.Matrix4().makeTranslation(0, 0.002, -0.05) }));
    L.push(levha({ yol: [[-0.019, 0], [0.019, 0], [0.0175, 0.155], [-0.0175, 0.155]], kal: 0.0044, pah: 0.0042, ton: TON.govde, kenarTon: TON.acik, kemik: k + 1, damar: [[[0, 0.02], [0, 0.14], 0.0022]] }), ...agiz([[0.0188, 0.004], [0.0212, 0.01], [0.0196, 0.154], [0.0172, 0.154]], 1));
    L.push(levha({ yol: [[-0.0165, 0], [0.0165, 0], [0.0148, 0.15], [-0.0148, 0.15]], kal: 0.0038, pah: 0.0036, ton: TON.govde, kenarTon: TON.acik, kemik: k + 2, damar: [[[0, 0.02], [0, 0.135], 0.002]] }), ...agiz([[0.0162, 0], [0.0184, 0.004], [0.0168, 0.149], [0.0145, 0.149]], 2));
    L.push(levha({ yol: [[-0.0138, 0], [0.0138, 0], [0.0118, 0.085], [0, 0.163], [-0.0118, 0.085]], kal: 0.0032, pah: 0.003, ton: TON.govde, kenarTon: TON.acik, kemik: k + 3, damar: [[[0, 0.01], [0, 0.1], 0.0018]] }), ...agiz([[0.0135, 0], [0.0156, 0.003], [0.0136, 0.086], [0.0005, 0.168], [0, 0.161], [0.0115, 0.084]], 3)); }
  return birlestir(L);
}

export default function kur(J, O, C) {
  const { bas } = J, { kis, yari } = O, { E, S, G, R, K, yer } = C, M = plakaMalzeme(J, { kemik: PAR * 2, transparent: true, blending: THREE.NoBlending }), geo = kalip(), mesh = new THREE.Mesh(geo, M); mesh.name = 'bilek-bicagi'; mesh.frustumCulled = false; mesh.renderOrder = 96; mesh.visible = false; J.kok.dunya.add(mesh);
  // iz: bıçağın son 14 konumu arasında tek şerit (iki el birlikte)
  const ig = new THREE.BufferGeometry(), iP = new Float32Array(2 * IZ * 2 * 3), iA = new Float32Array(2 * IZ * 2 * 2), ii = []; for (let e = 0; e < 2; e++) for (let i = 0; i < IZ - 1; i++) { const n = (e * IZ + i) * 2; ii.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); } const aP = new THREE.BufferAttribute(iP, 3), aA = new THREE.BufferAttribute(iA, 2); aP.setUsage(THREE.DynamicDrawUsage); aA.setUsage(THREE.DynamicDrawUsage); ig.setAttribute('position', aP); ig.setAttribute('aA', aA); ig.setIndex(ii);
  const srgb = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace), iz = new THREE.Mesh(ig, new THREE.ShaderMaterial({ ...KARISIM, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { uBuz: { value: srgb(J.tema.buz) }, uAna: { value: srgb(J.tema.ana) } }, vertexShader: 'attribute vec2 aA; varying vec2 v; void main(){ v = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uBuz, uAna; varying vec2 v; void main(){ float a = v.x * v.x, u = v.y, s = pow(u, 3.); vec3 c = mix(uAna, uBuz, s) * (.16 * u + .75 * s * s); gl_FragColor = vec4(c, .10 * u + .32 * s) * a; }' })); iz.name = 'bicak-izi'; iz.frustumCulled = false; iz.renderOrder = 97; iz.visible = false; J.kok.dunya.add(iz);
  const tema = J.bus.on('tema:degisti', () => { boya(M, J.tema); iz.material.uniforms.uBuz.value.copy(srgb(J.tema.buz)); iz.material.uniforms.uAna.value.copy(srgb(J.tema.ana)); });
  const L = {}; IKI.forEach((ad, i) => { L[ad] = { i, ad, k: 0, acik: false, kok: V(), uc: V(), kok0: V(), uc0: V(), var: false, hiz: 0, yon: V(), ust: V(), yan: V(), savur: -9, bek: 0, tas: Array.from({ length: IZ }, () => ({ a: V(), b: V(), g: 0 })) }; });
  const a = V(), b = V(), c = V(), d = V(), n = V(), sinir = V(); let kesilen = 0, seri = 0, sonKes = -9, kabuk = null, dogum = 0, sonra = 0, kacan = 0; const carpan = () => Math.min(5, 1 + Math.floor(seri / 4));

  function kes(o, B, q) { // B.yon ve hız düzlemi belirler
    d.copy(B.uc).sub(B.uc0); n.crossVectors(B.yon, d); if (n.lengthSq() < 1e-8) n.copy(B.ust); n.normalize(); a.copy(B.kok0).lerp(B.kok, q).sub(o.p); const uz = a.dot(n); sinir.copy(d).divideScalar(C.dt); if (sinir.length() > 5) sinir.setLength(5);
    const p = c.copy(o.p); K.kes(o, n, uz, sinir, 0.75); kesilen++; seri = J.zaman - sonKes < 2.2 || kabuk ? seri + 1 : 1; sonKes = J.zaman; if (kabuk?.durum === 'oyna') kabuk.ekle(10 * carpan());
    G.cal('kes', 0.62, p, 0.96 + Math.min(seri, 12) * 0.015); S.ton(660 * Math.pow(1.0595, Math.min(seri, 14)), 0.25, 0.05, { nokta: p }); E.sac(p.x, p.y, p.z, 20, 1.9, 0.9, { yon: d.normalize(), yay: 0.8, omur: 0.45 }); a.copy(p).addScaledVector(d, -0.15); b.copy(p).addScaledVector(d, 0.17); E.isin(a.x, a.y, a.z, b, 0.28, R.amber, 0.005); J.zirh?.parla?.(B.ad, 1);
  }
  function dene(B) { // bu karede süpürülen alanda küp var mı: ara konumlarda parça–nokta uzaklığı
    const s = B.hiz; for (const o of K.L) { if (!o.var || o.tut || o.gor < 0.5) continue; if (a.copy(o.p).sub(B.uc).length() > 0.9) continue; for (let i = 1; i <= 5; i++) { const q = i / 5; a.copy(B.kok0).lerp(B.kok, q); b.copy(B.uc0).lerp(B.uc, q).sub(a); const t = kis(d.copy(o.p).sub(a).dot(b) / (b.lengthSq() || 1), 0, 1); if (a.addScaledVector(b, t).distanceTo(o.p) < R_KUP * 0.95) { if (s > KES_HIZ) { kes(o, B, q); } else { o.secH = 1; o.v.addScaledVector(d.copy(o.p).sub(a).normalize(), 0.06); } break; } } }
  }
  const m4 = new THREE.Matrix4(), x = V(), y = V(), z = V();
  function elAdim(ad, h, dt, karma) {
    const B = L[ad], tut = h.poz === POZ.yumruk && (!h.sahip || h.sahip === 'bicak') && (!karma || (h.elMi && C.H.one(h) > (B.acik ? 0.5 : 0.64))), ac = tut && (B.acik || h.sure > (karma ? 0.16 : 0.07)); B.bek = ac ? 0 : B.bek + dt; const acH = ac || (B.acik && B.bek < 0.1);
    if (acH !== B.acik) { B.acik = acH; G.cal(acH ? 'cik' : 'gir', acH ? 0.5 : 0.4, h.nokta); if (acH) { h.sahip = 'bicak'; J.zirh?.parla?.(ad, 0.9); } else if (h.sahip === 'bicak') h.sahip = null; }
    B.k = kis(B.k + (B.acik ? dt / 0.2 : -dt / 0.16), 0, 1); const gor = B.k > 0.01, W = M.uniforms.uKemik.value;
    if (gor && h.var) { // yerleştir
      const s = J.el?.olcek?.(ad) || 1; z.copy(h.kol); y.copy(h.sirt); x.crossVectors(y, z); B.yon.copy(z); B.ust.copy(y); B.yan.copy(x); B.kok0.copy(B.kok); B.uc0.copy(B.uc); B.kok.copy(h.bilek).addScaledVector(y, 0.043 * s).addScaledVector(z, 0.02); B.uc.copy(h.bilek).addScaledVector(y, 0.043 * s).addScaledVector(z, 0.02 + (UC - 0.02) * B.k);
      if (!B.var) { B.kok0.copy(B.kok); B.uc0.copy(B.uc); B.hiz = 0; } B.var = true; const g = B.uc.distanceTo(B.uc0) / C.dt; B.hiz += ((g > 14 ? 0 : g) - B.hiz) * yari(C.dt, 0.02);
      for (let p = 0; p < PAR; p++) { const k = p ? kis((B.k * 1.5 - (p - 1) * 0.24) / 0.9, 0, 1) : 1, e = 1 - Math.pow(1 - k, 3), yz = GIRIK[p] + (ACIK[p] - GIRIK[p]) * e; a.copy(h.bilek).addScaledVector(y, (0.043 - (p > 1 ? (p - 1) * 0.0006 : 0)) * s).addScaledVector(z, yz - 0.02); m4.makeBasis(x, y, z).setPosition(a); const t = p && k <= 0 ? 0.0001 : s; W[B.i * PAR + p].copy(m4).scale(b.set(t, t, t)); }
      { const u = (UC - 0.16) * B.k, g = 0.45 + 0.55 * kis(B.hiz / 3.5, 0, 1); for (const t of [-1, 1]) { a.copy(B.kok).addScaledVector(x, t * 0.0195 * s); b.copy(B.kok).addScaledVector(z, u).addScaledVector(x, t * 0.0145 * s); E.P.cizgi(a, b, 0.0013, 0.0011, R.buz, g, 0.35, 1, 1.3 - (J.zaman * 1.1 + (t > 0 ? 0.5 : 0)) % 1.6); E.P.cizgi(b, B.uc, 0.0011, 0.0006, R.buz, g); } } // ağız boyunca enerji
      if (B.k > 0.9 && B.acik) dene(B); if (B.hiz > 1.7 && J.zaman - B.savur > 0.3) { B.savur = J.zaman; const v = kis((B.hiz - 1.4) / 4, 0.15, 1); S.hava(900, 2600, 0.11, 0.09 * v + 0.03, { nokta: B.uc, q: 1 }); S.hava(2400, 700, 0.2, 0.10 * v + 0.03, { gec: 0.07, nokta: B.uc, q: 0.9 }); }
    } else if (!gor) { B.var = false; B.hiz = 0; for (let p = 0; p < PAR; p++) W[B.i * PAR + p].makeScale(0.0001, 0.0001, 0.0001); }
    // iz
    const T = B.tas; for (let i = IZ - 1; i > 0; i--) { T[i].a.copy(T[i - 1].a); T[i].b.copy(T[i - 1].b); T[i].g = Math.max(0, T[i - 1].g - dt * 4.2); } T[0].g = gor && B.var ? kis((B.hiz - 0.9) / 2.2, 0, 1) * B.k : 0; if (B.var) { T[0].a.copy(B.kok).addScaledVector(B.yon, 0.12); T[0].b.copy(B.uc); } let izVar = false; if (T[0].g === 0 && T[1].g === 0) { T[0].a.copy(T[1].a); T[0].b.copy(T[1].b); }
    for (let i = 0; i < IZ; i++) { const q = (B.i * IZ + i) * 2, o = T[i]; iP[q * 3] = o.a.x; iP[q * 3 + 1] = o.a.y; iP[q * 3 + 2] = o.a.z; iP[q * 3 + 3] = o.b.x; iP[q * 3 + 4] = o.b.y; iP[q * 3 + 5] = o.b.z; iA[q * 2] = iA[q * 2 + 2] = o.g; iA[q * 2 + 1] = 0; iA[q * 2 + 3] = 1; if (o.g > 0.01) izVar = true; }
    return izVar;
  }

  // ---- küp kesme oyunu: küpler üstüne süzülür, kol boyuna gelince kes
  function oyunKur() { oyunBitir(); K.hepsiYok(); kabuk = new Kabuk(J, O, S, yer, { ad: 'guckup', baslik: 'Küp kesme', sure: 45, birim: 'puan', ek: () => seri > 3 ? ['KOMBO', '×' + carpan(), true] : ['REKOR', String(kabuk?.rekor || '–')], basla() { sonra = 0.3; }, bitti() { K.sil(); }, tekrar: () => setTimeout(() => kabuk && basla(), 0), kapat: () => setTimeout(() => C.kapatIste(), 0) }); basla(); }
  function basla() { K.hepsiYok(); seri = kacan = dogum = 0; kabuk.basla(); K.diz('orta', 0); }
  function oyunBitir() { kabuk?.birak(); kabuk = null; }
  function oyunTick(dt) {
    if (kabuk.durum === 'oyna') { dogum += dt; sonra -= dt; const g = Math.min(1, dogum / 38); if (sonra <= 0 && K.say() < 6) { sonra = 1.15 - 0.6 * g; const o = K.dogur(); if (o) { o.serbest = true; o.evVar = true; o.sol = Math.random() < 0.5 ? -1 : 1; o.gel = (o.gelN ||= V()); yer.nokta(o.gel, o.sol * (0.1 + Math.random() * 0.24), -0.12 - Math.random() * 0.3, 0.62); o.hizi = 0.75 + 0.75 * g; o.w.multiplyScalar(3); S.ton(294, 0.3, 0.04, { f2: 440, nokta: o.p }); } } }
    for (const o of K.L) { if (!o.var || !o.gel) continue; a.copy(o.gel).sub(o.p); const u = a.length(); if (u > 0.06) { o.v.copy(a).multiplyScalar(o.hizi / u); o.yasG = 0; } else { o.v.set(0, 0, 0); o.yasG = (o.yasG || 0) + dt; if (o.yasG > 1.1 && kabuk.durum === 'oyna') { o.var = false; o.gel = null; seri = 0; kacan++; E.halka(o.p.x, o.p.y, o.p.z, null, 0.1, 0.03, 0.35, R.uyari, 0.5); S.ton(220, 0.25, 0.07, { f2: 130, nokta: o.p }); } } }
    kabuk.tick(dt);
  }
  return {
    ad: 'bicak', L, oyunKur, oyunBitir, get kabuk() { return kabuk; }, get kesilen() { return kesilen; }, get seri() { return seri; }, acikEl: ad => L[ad].k > 0.05,
    tick(dt, eller, karma) { let v = false; for (const ad of IKI) v = elAdim(ad, eller[ad], dt, karma) || v; mesh.visible = L.sol.k > 0.01 || L.sag.k > 0.01; iz.visible = v; if (v) { aP.needsUpdate = aA.needsUpdate = true; } M.uniforms.uIsi.value = 0.62 + 0.38 * kis(Math.max(L.sol.hiz, L.sag.hiz) / 4, 0, 1); if (kabuk) oyunTick(dt); },
    birak() { tema(); oyunBitir(); for (const o of K.L) o.gel = null; for (const e of Object.values(C.H.eller)) if (e.sahip === 'bicak') e.sahip = null; mesh.removeFromParent(); geo.dispose(); M.dispose(); iz.removeFromParent(); ig.dispose(); iz.material.dispose(); }
  };
}
