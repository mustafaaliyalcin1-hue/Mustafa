// Hareket efektleri: hazırlıkta avuçta toplanan enerji, sonra 'ac' dalgası, 'kapa' girdabı, 'dinle' halkaları, 'imha' küresi.
import { malzeme, hex, kis, ara, cik, gir, TAU } from './efekt-havuz.js';
import { UC } from './efekt-eldiven.js';

const YUVA = 6, ALTIN = 2.39996;
const SURE = { ac: 0.95, kapa: 0.72, savur: 0.3, dinle: 1.15, imha: 1.1, tamam: 1.05 };
const rgb = h => `vec3(${hex(h).map(x => x.toFixed(4)).join(',')})`;

export function hareketKur(J, H, renk, eller, iz) {
  const T = J.THREE, V = T.Vector3, a = new V(), b = new V(), c = new V(), d = new V(), m = new V(), YUK = new V(0, 1, 0);
  const aktif = []; for (let i = 0; i < YUVA; i++) aktif.push({ ad: '', el: null, t0: -9, c: new V(), n: new V(), u: new V(), v: new V(), ucB: [new V(), new V(), new V(), new V(), new V()], ucY: [new V(), new V(), new V(), new V(), new V()], ucVar: false, taraf: 1, guc: 1, patladi: false }); let sira = 0;
  const hazir = { ac: yeni(), kapa: yeni(), dinle: yeni(), imha: yeni(), tamam: yeni() };
  function yeni() { return { sol: { k: 0, g: 0, t: -9, c: new V() }, sag: { k: 0, g: 0, t: -9, c: new V() }, iki: { k: 0, g: 0, t: -9, c: new V() } }; }
  const buyut = { t: -9 };

  // enerji küresi (imha): tek ağ, kenarı parlak, içinde sıkışan enlem çizgileri
  const kure = new T.Mesh(new T.IcosahedronGeometry(1, 5), malzeme(J, { side: T.FrontSide, uniforms: { uS: { value: new T.Vector4(0, 0, 0, 0) }, uSik: { value: 0 }, uGuc: { value: 0 }, uT: { value: 0 } },
    vertexShader: /* glsl */`uniform vec4 uS; varying vec3 vN, vG, vP; void main() { vP = position; vec4 p = viewMatrix * vec4(uS.xyz + position * uS.w, 1.0); vN = (viewMatrix * vec4(position, 0.0)).xyz; vG = -p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: /* glsl */`uniform float uSik, uT, uGuc; uniform vec4 uS; varying vec3 vN, vG, vP;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vG))), kenar = pow(f, 3.2), ic = pow(1.0 - f, 5.0) * uSik;
        float q = asin(clamp(vP.y, -1.0, 1.0)) * (5.0 + 5.0 * uSik) + uT * 2.2, e = abs(fract(q) - 0.5), tel = (1.0 - smoothstep(0.0, 0.05 + fwidth(q), e)) * (0.25 + 0.75 * f) * 0.42;
        float s = smoothstep(0.45, 1.0, uSik) * 0.85; vec3 r = mix(${rgb(J.tema.ana)}, ${rgb(J.tema.amber)}, s) + vec3(0.14, 0.0, 0.1) * 4.0 * s * (1.0 - s);
        gl_FragColor = vec4(r * (kenar * 0.95 + tel + ic * 0.6) + vec3(1.0) * (ic * 0.35 * s + kenar * 0.05), min(0.95, kenar * 0.9 + tel * 0.9 + ic * 0.6 + 0.05)) * uGuc;
      }` }));
  kure.frustumCulled = false; kure.matrixAutoUpdate = false; kure.renderOrder = 202; kure.visible = false; kure.name = 'efekt-kure'; J.sahne.add(kure);
  function kureAyar(p, R, sik, guc) { const u = kure.material.uniforms; if (guc < 0.01 || R < 0.001) return; kure.visible = true; u.uS.value.set(p.x, p.y, p.z, R); u.uSik.value = sik; u.uGuc.value = guc; u.uT.value = J.zaman; }

  const eksen = (n, u, v) => { u.copy(Math.abs(n.y) > 0.9 ? J.bas.sag : YUK).cross(n).normalize(); v.crossVectors(n, u); };
  const az = n => J.durum.kalite === 0 ? Math.ceil(n / 2) : n;

  function hazirlik({ ad, el, k, nokta }) { const h = hazir[ad]?.[el || 'iki']; if (!h) return; if (k > 0) { h.t = J.zaman; if (nokta) h.c.copy(nokta); } else if (h.k > 0.35 && !patladiMi(ad, el)) dagil(h, ad); h.k = kis(k); }
  const patladiMi = (ad, el) => aktif.some(s => s.ad === ad && s.el === el && J.zaman - s.t0 < 0.3);
  function dagil(h, ad) { // iptal: toplanan enerji yavaşça dağılır
    const n = az(4 + Math.round(h.k * 10)), k = ad === 'dinle' || ad === 'tamam' ? 0.3 : 1;
    for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), f = i * ALTIN, s = (0.16 + Math.random() * 0.14) * k; H.kivilcim(h.c.x + Math.cos(f) * r * 0.025, h.c.y + y * 0.025, h.c.z + Math.sin(f) * r * 0.025, Math.cos(f) * r * s, y * s + 0.03, Math.sin(f) * r * s, 0.45 + Math.random() * 0.25, 0.0009, 0.1, 3.5); }
    h.g *= 0.3;
  }

  function hareket({ ad, el, nokta, yon, guc = 1 }) {
    for (const h of Object.values(hazir)) for (const s of [h.sol, h.sag, h.iki]) if (h === hazir[ad]) { s.k = 0; s.g *= 0.35; }
    if (ad === 'buyut') { buyut.t = J.zaman; return; }
    if (!SURE[ad]) return;
    const E = eller[el]; if (ad === 'savur') { iz.savur(el === 'sol' ? 0 : 1, nokta || J.bas.konum, yon || J.bas.sag, guc); if (E) E.parla = 0.8; return; }
    const s = aktif[sira++ % YUVA]; s.ad = ad; s.el = el; s.t0 = J.zaman; s.guc = 0.75 + 0.25 * kis(guc); s.patladi = false; s.taraf = el === 'sol' ? -1 : 1;
    if (ad === 'imha') { eller.sol.parla = eller.sag.parla = 1; ortala(s.c, nokta); s.n.copy(J.bas.ileri).negate(); }
    else {
      if (E) E.parla = 1; const elVar = E && E.var > 0.3;
      if (ad !== 'dinle' && ad !== 'tamam' && elVar) { s.n.copy(E.n); s.c.copy(E.avuc).addScaledVector(E.n, 0.02); } else { s.c.copy(nokta || J.bas.konum); s.n.copy(yon && yon.lengthSq() > 1e-4 ? yon : J.bas.ileri).normalize(); }
      s.ucVar = !!elVar; if (elVar) for (let i = 0; i < 5; i++) { s.ucB[i].copy(E.j[UC[i]]); s.ucY[i].subVectors(s.ucB[i], E.avuc).normalize().multiplyScalar(0.62).addScaledVector(E.n, 0.72).normalize(); }
    }
    eksen(s.n, s.u, s.v);
    if (ad === 'ac') for (let i = 0, n = az(22); i < n; i++) { const f = i * ALTIN, r = 0.5 + Math.random() * 0.9, z = 0.25 + Math.random() * 0.7; H.kivilcim(s.c.x, s.c.y, s.c.z, (s.u.x * Math.cos(f) + s.v.x * Math.sin(f)) * r + s.n.x * z, (s.u.y * Math.cos(f) + s.v.y * Math.sin(f)) * r + s.n.y * z, (s.u.z * Math.cos(f) + s.v.z * Math.sin(f)) * r + s.n.z * z, 0.5 + Math.random() * 0.45, 0.0013, Math.random() < 0.25 ? 1 : 0, 4.2); }
  }
  function ortala(c, nokta) { if (eller.sol.var > 0.3 && eller.sag.var > 0.3) c.addVectors(eller.sol.avuc, eller.sag.avuc).multiplyScalar(0.5); else if (nokta) c.copy(nokta); else c.copy(J.bas.konum).addScaledVector(J.bas.ileri, 0.45); }

  // ---- hazırlık çizimleri
  function topla(E, h, ad) { // avuca akan kavisli enerji çizgileri + k'yı gerçekten gösteren doluluk yayı
    const t = J.zaman, g = h.g, k = h.k, kapa = ad === 'kapa', R = kapa ? renk.amber : renk.buz;
    if (E && E.var > 0.3) { m.copy(E.avuc).addScaledVector(E.n, 0.03); d.copy(E.n); } else { m.copy(h.c); d.copy(J.bas.ileri).negate(); } h.c.copy(m); eksen(d, a, b);
    const n = az(12), dis = kapa ? 0.13 : 0.095;
    for (let i = 0; i < n; i++) {
      const f = (t * (1.1 + 0.9 * k) + i * 0.618) % 1, e = f * f * (3 - 2 * f), r0 = dis * (1 - e) + 0.012, al = Math.sin(Math.PI * f) * g * (0.35 + 0.6 * k);
      c.copy(m).addScaledVector(d, (i % 3 - 0.6) * 0.022 * (1 - e));
      H.halka(c, a, b, r0 + 0.022, 0.0008, H.karis(R, kapa ? renk.buz : renk.amber, e * 0.8), al, i * ALTIN + e * 1.9, 0.95, 0, 0.6, -0.022, 0, 1);
    }
    H.halka(m, a, b, 0.05, 0.0004, renk.ana, 0.28 * g, 0, TAU, 48, 0.3); H.halka(m, a, b, 0.05, 0.0011, k > 0.85 ? renk.amber : R, 0.9 * g, -Math.PI / 2, TAU * k);
    H.nokta(m.x, m.y, m.z, 0.012 + 0.02 * k, R, g * k * 0.7, 0); H.nokta(m.x, m.y, m.z, 0.0016 + 0.0016 * k, R, g * k);
  }
  function sakakYeri(o, taraf, f) { // şakaktan görüşün kenarına süzülen yol: merkezi kapatmaz
    const y = taraf * (0.13 + 0.2 * f), z = 0.2 + 0.28 * f; return o.copy(J.bas.konum).addScaledVector(J.bas.sag, y).addScaledVector(J.bas.ileri, z);
  }
  // yuvarlak işaret: parmak halkasının gerçek düzlemi (eklem 2–4 başparmak, 6–9 işaret); o merkez, a ve b düzlem, dönüş yarıçap
  const HAL = [2, 3, 4, 6, 7, 8, 9];
  function halkaYeri(E, o) {
    if (!E || E.var < 0.3) { a.copy(J.bas.sag); b.crossVectors(J.bas.sag, J.bas.ileri); return 0.034; }
    o.set(0, 0, 0); for (const i of HAL) o.addScaledVector(E.j[i], 1 / 7); let r = 0; for (const i of HAL) r += E.j[i].distanceTo(o) / 7;
    a.subVectors(E.j[9], o).normalize(); d.subVectors(E.j[2], o).cross(c.subVectors(E.j[6], o)); if (d.lengthSq() < 1e-9) d.copy(J.bas.ileri); d.normalize(); b.crossVectors(d, a).normalize(); a.crossVectors(b, d); return r;
  }
  function tamamHazir(h, E) { // halkanın çevresinde dolan ışık: dolunca Jarvis dinler
    m.copy(h.c); const R = halkaYeri(E, m) + 0.016, t = J.zaman, son = h.k > 0.85; h.c.copy(m);
    H.halka(m, a, b, R, 0.0006, renk.ana, 0.35 * h.g, 0, TAU, 40, 0.35); H.halka(m, a, b, R, 0.0019, son ? renk.amber : renk.buz, 0.95 * h.g, 0, TAU * h.k); H.halka(m, a, b, R + 0.008, 0.0008, renk.ana, 0.5 * h.g * h.k, -t * 2.4, TAU * 0.3);
    H.nokta(m.x, m.y, m.z, 0.012 + 0.02 * h.k, renk.buz, 0.5 * h.g * h.k, 0);
  }
  function hazirCiz(dt) { // 'ac' yumrukta k=0.25'ten başlar: dinlenen yumruk ışık saçmasın diye oradan sonra belirir
    for (const ad in hazir) for (const el in hazir[ad]) {
      const h = hazir[ad][el]; if (h.k > 0 && J.zaman - h.t > 2) { if (h.k > 0.35) dagil(h, ad); h.k = 0; } // olay kesildi (el ajanı yalnız k değişince yayar, kısa sessizlik iptal değildir)
      h.g += ((ad === 'ac' ? ara(h.k, 0.26, 0.5) : ara(h.k, 0.02, 0.15)) - h.g) * (1 - Math.exp(-dt * (h.k > 0 ? 18 : 9))); if (h.g < 0.02) continue;
      if (ad === 'imha') { ortala(h.c, null); imhaHazir(h); continue; }
      const E = eller[el]; if (E) E.istek = Math.max(E.istek, h.k * h.g * 0.8);
      if (ad === 'dinle') { const s = el === 'sol' ? -1 : 1; sakakYeri(c, s, 0.75); a.copy(J.bas.sag); b.crossVectors(J.bas.sag, J.bas.ileri); H.halka(c, a, b, 0.034, 0.0011, renk.buz, h.g * 0.85, -Math.PI / 2, TAU * h.k); H.halka(c, a, b, 0.034, 0.0005, renk.ana, h.g * 0.25, 0, TAU, 36, 0.35); continue; }
      if (ad === 'tamam') { tamamHazir(h, E); continue; }
      topla(E, h, ad);
    }
  }
  function imhaHazir(h) {
    const A = eller.sol, B = eller.sag, t = J.zaman; A.istek = Math.max(A.istek, h.k); B.istek = Math.max(B.istek, h.k); const ara2 = A.var > 0.3 && B.var > 0.3 ? A.avuc.distanceTo(B.avuc) : 0.3, R = kis(ara2 * 0.28, 0.022, 0.075) * (0.5 + 0.5 * h.k);
    kureAyar(h.c, R, h.k * 0.5, h.g * (0.4 + 0.6 * h.k)); cemberler(h.c, R * 1.35, h.g * 0.7 * h.k, t, 0.3 * h.k);
    for (const E of [A, B]) if (E.var > 0.3) for (let i = 0; i < 5; i++) baglanti(E.j[UC[i]], h.c, R, h.g * h.k * 0.6, (t * 1.7 + i * 0.37) % 1);
  }
  function baglanti(p, c0, R, al, f) { d.subVectors(c0, p); const l = d.length(); if (l < 0.02) return; d.divideScalar(l); a.copy(p).addScaledVector(d, 0.01); b.copy(c0).addScaledVector(d, -R * 1.05); H.cizgi(a, b, 0.0004, 0.0009, renk.ana, al, 0.25, 0.9, f); }
  const CE = [[1, 0.25, 0.1], [0.15, 1, 0.35], [-0.5, 0.45, 1]];
  function cemberler(p, R, al, t, sicak) { for (let i = 0; i < 3; i++) { d.set(CE[i][0], CE[i][1], CE[i][2]).normalize(); eksen(d, a, b); H.halka(p, a, b, R * (1 + i * 0.09), 0.0009, H.karis(renk.buz, renk.amber, i === 1 ? 0.9 : sicak), al, t * (2.1 - i * 1.3) + i, TAU * 0.72, 0, 0.6, 0, 0, 0.6); } }

  // ---- asıl efektler
  const ciz = {
    ac(s, x, t) { // genişleyen dalga + parmaklardan yelpaze gibi açılan çizgiler
      const g = s.guc, q = kis(x / 0.88), e = cik(q), R = 0.025 + e * 0.32, al = (1 - q) * (1 - q * 0.35) * g;
      if (q < 1) { // ön dalga: üç parçalı kalın yay, içinde kesikli iz, dışında kısa ışık dişleri
        m.copy(s.c).addScaledVector(s.n, e * 0.1);
        for (let i = 0; i < 3; i++) { const b0 = i * TAU / 3 + 0.5 + e * 0.5; H.halka(m, s.u, s.v, R, 0.0026 * (1 - q * 0.65), renk.buz, al, b0, TAU / 3 - 0.28); H.halka(m, s.u, s.v, R * 1.045, 0.0009, renk.amber, al * ara(q, 0.1, 0.3) * 0.9, b0 + TAU / 3 - 0.27, 0.26); }
        H.halka(m, s.u, s.v, R * 0.93, 0.001, renk.ana, al * 0.8, t * 0.7, TAU, 72, 0.4); H.halka(m, s.u, s.v, R * 0.985, 0.006 * (1 - q), renk.ana, al * 0.28, 0, TAU);
        for (let i = 0, n = az(30); i < n; i++) { const f = i * TAU / n + e * 0.5, uz = (i % 5 === 0 ? 0.034 : 0.014) * (0.4 + e), k = Math.cos(f), l = Math.sin(f), r0 = R * 1.05 + 0.004; d.copy(s.u).multiplyScalar(k).addScaledVector(s.v, l); a.copy(m).addScaledVector(d, r0); b.copy(m).addScaledVector(d, r0 + uz); H.cizgi(a, b, 0.0012, 0.0004, i % 5 === 0 ? renk.amber : renk.buz, al * 0.85 * ara(q, 0.02, 0.16), 1, 0); }
      }
      for (let i = 1; i < 3; i++) { const p = kis((x - i * 0.1) / 0.8); if (p <= 0 || p >= 1) continue; const h = cik(p); m.copy(s.c).addScaledVector(s.n, h * (0.1 + i * 0.07)); H.halka(m, s.u, s.v, 0.02 + h * (0.3 - i * 0.075), 0.0014 * (1 - p * 0.5), i === 1 ? renk.amber : renk.ana, (1 - p) * 0.8 * g, -h * 1.3 * i, TAU, i === 1 ? 0 : 9, 0.8); }
      if (s.ucVar) for (let f = 0; f < 5; f++) for (let j = 0; j < az(2); j++) {
        const q = kis((x - j * 0.1) / 0.72); if (q <= 0 || q >= 1) continue; const bas = cik(q) * (0.3 - j * 0.08), ku = cik(kis(q * 1.25 - 0.3)) * (0.3 - j * 0.08);
        c.copy(s.ucY[f]); if (j) c.addScaledVector(s.u, 0.16 * (f - 2)).normalize(); a.copy(s.ucB[f]).addScaledVector(c, ku + 0.008); b.copy(s.ucB[f]).addScaledVector(c, bas + 0.012); H.cizgi(a, b, 0.0005, j ? 0.0011 : 0.0018, j ? renk.amber : renk.buz, (1 - q * q) * (j ? 0.7 : 1) * g, 0, 1);
      }
      H.nokta(s.c.x, s.c.y, s.c.z, 0.03 + 0.07 * cik(x * 2), renk.buz, gir(1 - kis(x * 2.2)) * 0.75 * g, 0);
    },
    kapa(s, x, t) { // içe çöken girdap (huni) + yumrukta kısa parıltı
      const E = eller[s.el]; if (E && E.var > 0.3) { s.c.copy(E.avuc).addScaledVector(E.n, 0.015); } const g = s.guc, q = kis(x / 0.68), e = gir(q) * 0.65 + q * 0.35, n = az(7);
      if (q < 1) { // iki katman kol (biri hızlı ve önde), dışta daralan kesikli çember
        for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const R = (k ? 0.2 : 0.29) * (1 - e) + 0.008, kol = Math.min(R - 0.004, (k ? 0.09 : 0.11) + 0.05 * (1 - q)); m.copy(s.c).addScaledVector(s.n, (k ? 0.07 : 0.02) * (1 - e)); H.halka(m, s.u, s.v, R, (k ? 0.0011 : 0.0019) * (1 - 0.45 * q), (i + k * 2) % 4 === 0 ? renk.amber : k ? renk.ana : renk.buz, ara(q, 0, 0.16) * (k ? 0.75 : 1) * g, (i + k * 0.5) * TAU / n + e * (4.6 + k * 1.6), 1.55 + 0.6 * q, 0, 0.6, -kol, -0.05 * (1 - e), 1); }
        H.halka(s.c, s.u, s.v, 0.31 * (1 - e) + 0.01, 0.001, renk.ana, ara(q, 0, 0.2) * (1 - q * 0.5) * 0.8 * g, -t * 1.2, TAU, 60, 0.4);
        for (let i = 0, k = az(14); i < k; i++) { const f = i * ALTIN + e * 3.2, r1 = (0.24 + 0.1 * (i * 0.37 % 1)) * (1 - e) + 0.012, r0 = r1 + 0.05 * (1 - q) + 0.01; d.copy(s.u).multiplyScalar(Math.cos(f)).addScaledVector(s.v, Math.sin(f)).addScaledVector(s.n, 0.25); a.copy(s.c).addScaledVector(d, r0); b.copy(s.c).addScaledVector(d, r1); H.cizgi(a, b, 0.0003, 0.0011, i % 3 ? renk.buz : renk.amber, ara(q, 0.05, 0.25) * 0.8 * g, 0, 1); }
      }
      if (x > 0.6) { const p = kis((x - 0.6) / 0.4), al = ara(p, 0, 0.18) * (1 - p); if (!s.patladi) { s.patladi = true; for (let i = 0, k = az(12); i < k; i++) { const f = i * TAU / k + 0.3, r = 0.22 + Math.random() * 0.2; H.kivilcim(s.c.x, s.c.y, s.c.z, (s.u.x * Math.cos(f) + s.v.x * Math.sin(f)) * r, (s.u.y * Math.cos(f) + s.v.y * Math.sin(f)) * r, (s.u.z * Math.cos(f) + s.v.z * Math.sin(f)) * r, 0.35 + Math.random() * 0.2, 0.0011, 0.7, 5); } if (E) E.parla = 0.9; }
        H.nokta(s.c.x, s.c.y, s.c.z, 0.05 + 0.03 * p, renk.amber, al * 0.85 * g, 0); H.nokta(s.c.x, s.c.y, s.c.z, 0.003, renk.buz, al * g); H.halka(s.c, s.u, s.v, 0.03 + 0.045 * cik(p), 0.0011, renk.amber, al * g); }
    },
    dinle(s, x) { // şakaktan öne süzülen ses dalgası: derinlikte ilerleyen, genliği değişen halkalar
      d.copy(J.bas.sag).multiplyScalar(s.taraf * 0.5).addScaledVector(J.bas.ileri, 0.86).normalize(); eksen(d, a, b);
      for (let i = 0, n = az(7); i < n; i++) {
        const q = kis((x - i * 0.07) / 0.56); if (q <= 0 || q >= 1) continue; const e = q * (2 - q), gen = 0.5 + 0.5 * Math.abs(Math.sin(i * 1.9 + 0.6)); sakakYeri(m, s.taraf, 0.1 + e * 0.9);
        const al = Math.sin(Math.PI * Math.pow(q, 0.65)) * s.guc, R = 0.03 + 0.062 * gen * (0.4 + 0.6 * e);
        H.halka(m, a, b, R, 0.0015 * (1 - 0.45 * q), i % 3 === 1 ? renk.amber : renk.buz, al * 0.95, i * 1.1 + e * 1.2, TAU * 0.8, 0, 0.6, 0, 0, 0.75); if (i % 2 === 0) H.halka(m, a, b, R * 1.14, 0.0007, renk.ana, al * 0.7, -e, TAU, 28, 0.3);
      }
      const E = eller[s.el]; if (E && E.var > 0.3) { const p = E.j[9]; H.nokta(p.x, p.y, p.z, 0.012, renk.buz, (1 - x) * 0.5, 0); }
    },
    tamam(s, x, t) { // halkadan dışa atan ışık: "duydum, dinliyorum"
      m.copy(s.c); const r0 = halkaYeri(eller[s.el], m), g = s.guc; s.c.copy(m);
      if (!s.patladi) { s.patladi = true; for (let i = 0, n = az(26); i < n; i++) { const f = i * TAU / n, h = 0.35 + Math.random() * 0.45, k = Math.cos(f), l = Math.sin(f); H.kivilcim(m.x + (a.x * k + b.x * l) * r0, m.y + (a.y * k + b.y * l) * r0, m.z + (a.z * k + b.z * l) * r0, (a.x * k + b.x * l) * h, (a.y * k + b.y * l) * h, (a.z * k + b.z * l) * h, 0.4 + Math.random() * 0.3, 0.0013, i % 4 ? 0.1 : 0.9, 4.5); } }
      for (let i = 0; i < 3; i++) { const q = kis((x - i * 0.13) / 0.62); if (q <= 0 || q >= 1) continue; const e = cik(q), al = (1 - q) * g; H.halka(m, a, b, r0 + 0.014 + e * (0.15 - i * 0.03), 0.0024 * (1 - 0.6 * q), i === 1 ? renk.amber : renk.buz, al, i * 1.4 + e, i === 1 ? TAU * 0.8 : TAU); H.halka(m, a, b, r0 + 0.02 + e * (0.17 - i * 0.03), 0.0008, renk.ana, al * 0.7, -e * 1.5, TAU, 48, 0.35); }
      H.nokta(m.x, m.y, m.z, 0.03 + 0.05 * cik(x * 2), renk.buz, gir(1 - kis(x * 1.8)) * 0.9 * g, 0);
    },
    imha(s, x, t) { // sıkış → kısa bekleyiş → yumuşak patlama
      const g = s.guc, SK = 0.34; if (x < SK) { const q = x / SK, e = q * q; ortala(s.c, s.c); const R = 0.062 * (1 - e) + 0.014; kureAyar(s.c, R, 0.4 + 0.6 * e, g); cemberler(s.c, R * (1.9 - 0.6 * q), g, t * (1 + q), e); for (const E of [eller.sol, eller.sag]) if (E.var > 0.3) for (let i = 0; i < 5; i++) baglanti(E.j[UC[i]], s.c, R, (1 - e * 0.5) * 0.8 * g, (t * 2.6 + i * 0.37) % 1);
        for (let i = 0, n = az(8); i < n; i++) { const f = i * ALTIN, r1 = 0.16 * (1 - q) + 0.03; d.set(Math.cos(f), Math.sin(f * 1.7) * 0.8, Math.sin(f)).normalize(); a.copy(s.c).addScaledVector(d, r1); b.copy(s.c).addScaledVector(d, r1 * 0.55); H.cizgi(a, b, 0.0004, 0.0012, renk.buz, ara(q, 0, 0.3) * 0.8 * g, 0, 1); } return; }
      const q = kis((x - SK) / (1 - SK)), e = cik(q);
      if (!s.patladi) { s.patladi = true; for (let i = 0, n = az(40); i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), f = i * ALTIN, h = 0.9 + Math.random() * 1.5; H.kivilcim(s.c.x, s.c.y, s.c.z, Math.cos(f) * r * h, y * h, Math.sin(f) * r * h, 0.45 + Math.random() * 0.4, 0.0015, i % 3 ? 0.1 : 0.9, 4.5); } }
      H.nokta(s.c.x, s.c.y, s.c.z, 0.06 + 0.09 * e, renk.amber, gir(1 - q) * 0.8 * g, 0); H.nokta(s.c.x, s.c.y, s.c.z, 0.03, renk.buz, gir(1 - kis(q * 2)) * g, 0);
      kureAyar(s.c, 0.014 + 0.16 * e, 0.6 * (1 - q), (1 - q) * (1 - q) * 0.75 * g);
      for (let i = 0; i < 3; i++) { d.set(CE[i][0], CE[i][1], CE[i][2]).normalize(); eksen(d, a, b); H.halka(s.c, a, b, 0.02 + e * (0.23 - i * 0.03), 0.0018 * (1 - q * 0.6), i === 1 ? renk.amber : renk.buz, (1 - q) * 0.95 * g, t * (1 - i) * 0.8, TAU * (i === 0 ? 1 : 0.86)); }
      for (let i = 0, n = az(16); i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), f = i * ALTIN + 0.5; d.set(Math.cos(f) * r, y, Math.sin(f) * r); a.copy(s.c).addScaledVector(d, 0.02 + 0.3 * cik(kis(q * 1.3 - 0.25))); b.copy(s.c).addScaledVector(d, 0.03 + 0.33 * e); H.cizgi(a, b, 0.0004, 0.0013, i % 4 ? renk.buz : renk.amber, (1 - q) * 0.85 * g, 0, 1); }
    },
  };
  function buyutCiz() { // iki el arasında gergin ölçü çizgisi
    const q = 1 - kis((J.zaman - buyut.t - 0.12) / 0.2); if (q <= 0) return; const A = eller.sol, B = eller.sag; if (A.var < 0.3 || B.var < 0.3) return; a.addVectors(A.j[4], A.j[9]).multiplyScalar(0.5); b.addVectors(B.j[4], B.j[9]).multiplyScalar(0.5); d.subVectors(b, a); m.copy(a).addScaledVector(d, 0.3); c.copy(a).addScaledVector(d, 0.7); a.addScaledVector(d, 0.05); b.addScaledVector(d, -0.05);
    H.cizgi(a, m, 0.0011, 0.0006, renk.amber, q * 0.8, 1, 0); H.cizgi(c, b, 0.0006, 0.0011, renk.amber, q * 0.8, 0, 1);
  }
  function tick(dt) {
    kure.visible = false; hazirCiz(dt); buyutCiz();
    for (const s of aktif) { const x = (J.zaman - s.t0) / (SURE[s.ad] || 1); if (x >= 0 && x < 1 && ciz[s.ad]) ciz[s.ad](s, x, J.zaman); }
  }
  function sil() { for (const s of aktif) s.t0 = -9; for (const h of Object.values(hazir)) for (const s of Object.values(h)) s.k = s.g = 0; kure.visible = false; }
  return { hazirlik, hareket, tick, sil };
}
