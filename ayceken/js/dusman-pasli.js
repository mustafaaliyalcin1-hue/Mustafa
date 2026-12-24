// AYÇEKEN · Paslı: başı gemi çapası, gövdesi perçinli buhar kazanı, ağır yürüyücü. Çapa önden kalkan; ay sersemletince ensesindeki çanağın kapağı açılır.
export function kur(G, K) {
  const { kis, yum } = K, { sin, cos, max, min, abs, hypot, PI } = Math; let gv, gk, gb, gp, gg, M, Y;
  function geo() { K.tohumla(41); const THREE = K.THREE, v = [], k = [], b = [], p = [], KOYU = 0x2a1d2c, PAS = 0x86402a, TUR = 0xd9824a, DEM = 0x54607a, ACIK = 0x93a3b8, YES = 0x3f8f7c;
    // pas akıntısı: yüzeye lekeli pas/bakır yeşili karışımı
    const L1 = new THREE.Color(TUR), L2 = new THREE.Color(YES), leke = (c, x, y, z) => { const n = sin(x * 7.3 + y * 3.1) * sin(z * 6.1 - y * 4.7) + .5 * sin(x * 15 + z * 13 + y * 2); if (n > .35) c.lerp(L1, min(.75, (n - .35) * 1.4)); else if (n < -.75) c.lerp(L2, .45); };
    const pb = (g, a = KOYU, u = PAS, o = {}) => K.boya(g, a, u, { f: leke, ...o }), percin = (l, x, y, z, r = .035) => l.push(K.boya(new THREE.OctahedronGeometry(r * 1.05).translate(x, y, z), 0x5a3426, 0xc88a5c));
    const eg = .2, G1 = g => K.yer(g, [0, 0, -.05], [eg, 0, 0]);     // gövde öne eğik
    const gl = []; gl.push(pb(K.torna([[0, .72], [.3, .72], [.5, .8], [.63, .98], [.7, 1.25], [.7, 1.5], [.6, 1.74], [.4, 1.9], [0, 1.95]], 16)));
    for (const [y, r] of [[.99, .65], [1.36, .725], [1.7, .635]]) { gl.push(pb(K.yer(new THREE.TorusGeometry(r, .045, 4, 18), [0, y, 0], [PI / 2, 0, 0], [1, 1, 1]), 0x3a3448, DEM)); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; percin(gl, sin(a) * (r + .045), y, cos(a) * (r + .045), .034); } }
    // omuzluklar, arka çanak, baca, midyeler
    for (const s of [-1, 1]) { gl.push(pb(K.yer(new THREE.SphereGeometry(.4, 11, 5, 0, 2 * PI, 0, PI * .52), [s * .6, 1.42, .06], [0, 0, -s * .75], [1, .8, 1.1]), 0x3a2a34, 0xb35c36)); gl.push(pb(K.yer(new THREE.TorusGeometry(.4, .035, 4, 14), [s * .6, 1.42, .06], [PI / 2, 0, -s * .75], [1, .8, 1.1]), DEM, ACIK)); percin(gl, s * .84, 1.68, .06, .05); for (const z of [-.24, .34]) percin(gl, s * .78, 1.64, z, .04); }
    gl.push(pb(K.torna([[0, 0], [.3, .02], [.36, .16], [.4, .3], [.35, .31], [.29, .18], [.2, .1], [0, .08]], 14).rotateX(-PI / 2 + .55).translate(0, 1.56, -.5), 0x3a3448, ACIK)); gl.push(pb(K.cubuk([-.3, 1.75, -.35], [-.36, 2.2, -.5], .085, .07, 9), KOYU, DEM)); gl.push(pb(K.yer(new THREE.TorusGeometry(.085, .025, 4, 9), [-.362, 2.2, -.5], [PI / 2 - .3, 0, 0]), DEM, ACIK));
    for (let i = 0; i < 7; i++) { const a = 1.6 + K.ras() * 3.1, y = .85 + K.ras() * .45; gl.push(K.boya(K.yer(K.torna([[.075, 0], [.05, .06], [.025, .075], [.02, .04]], 5), [sin(a) * (.56 + (y - .85) * .25), y, cos(a) * (.56 + (y - .85) * .25)], [PI / 2, a, 0], .7 + K.ras() * .6), 0x8f7f86, 0xe9dccb, { duz: 1 })); }
    v.push(...gl.map(G1));
    v.push(K.boya(K.yer(new THREE.SphereGeometry(.235, 11, 7), [0, 1.5, -.98], [.3, 0, 0], [1, 1, .62]), 0xf0406e, 0xff9a80, { parla: .75, sapma: .2 }));     // çanaktaki yumuşak çekirdek
    v.push(pb(K.cubuk([0, 1.5, .45], [0, 1.62, .85], .24, .2, 9), KOYU, DEM));                                       // boyun
    for (let i = 0; i < 5; i++) { const a = PI * .62 + i * .37, x = sin(a) * .62, z = cos(a) * .6 - .02; v.push(K.boya(K.boru([[x, .98, z], [x * 1.08, .75, z * 1.08], [x * 1.02, .5 - (i % 2) * .12, z * 1.05]], u => .035 * (1 - u * .8), 4, 3), 0x1d5a4c, 0x5fae74, { esne: (X, y) => kis((.95 - y) * .8) })); }
    gv = K.birlestir(v);
    // --- çapa baş (kök: boyun ucu) ---
    k.push(pb(K.kutu(.2, 1.65, .2, .05).translate(0, -.12, .26), KOYU, 0x7f8ba3)); k.push(pb(K.yer(new THREE.TorusGeometry(.2, .05, 6, 16), [0, .88, .26]), 0x43506b, ACIK)); k.push(pb(K.yer(new THREE.TorusGeometry(.105, .05, 5, 9), [0, .68, .26], [0, PI / 2, 0]), DEM, ACIK));
    k.push(pb(K.arasi(new THREE.CylinderGeometry(.055, .085, 1, 8, 1).translate(0, .5, 0), [0, .47, .27], [.86, .5, .2]), PAS, TUR)); k.push(pb(K.arasi(new THREE.CylinderGeometry(.055, .085, 1, 8, 1).translate(0, .5, 0), [0, .47, .27], [-.86, .5, .2]), PAS, TUR)); for (const s of [-1, 1]) k.push(pb(new THREE.SphereGeometry(.115, 8, 5).translate(s * .9, .5, .2), PAS, TUR));
    k.push(pb(K.boru([[-.88, -.2, .3], [-.74, -.62, .3], [-.4, -.93, .28], [0, -1.05, .27], [.4, -.93, .28], [.74, -.62, .3], [.88, -.2, .3]], t => .075 + .07 * sin(t * PI), 14, 6), 0x3b4359, 0x8392aa)); k.push(pb(K.yer(K.kristal(.15, 6, .4), [0, -1.0, .27], [PI, 0, 0], [1, .32, 1]), DEM, ACIK, { duz: 1 }));
    for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.001, .27, .56, 4, 1); k.push(pb(K.yer(g, [s * .82, -.13, .3], [0, PI / 4, 0], [1, 1, 1]).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, .3).multiply(new THREE.Matrix4().makeScale(1, 1, .42)).multiply(new THREE.Matrix4().makeTranslation(0, 0, -.3))), 0x5b667f, 0xc6d2de, { duz: 1, y0: -.4, y1: .15 })); }
    // kalkan yüz: dışbükey perçinli levha, kaş siperi, göz çukurları
    { const g = new THREE.SphereGeometry(1, 12, 9, PI * .22, PI * .56, PI * .25, PI * .5), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), dar = 1 - .32 * yum(-y * .9); q.setXYZ(i, -q.getX(i) * -.66 * dar, y * .84 - .1, q.getZ(i) * .42 - .28); } g.computeVertexNormals(); k.push(pb(g, 0x35232c, 0xa85532)); const a = g.clone().scale(1, 1, .9).translate(0, 0, -.05), I = a.index.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; a.computeVertexNormals(); k.push(pb(a, 0x140d18, 0x2a1d2c)); }
    for (const s of [-1, 1]) { k.push(K.boya(K.yer(new THREE.SphereGeometry(.17, 9, 5), [s * .27, .13, .09], [0, s * .35, 0], [1, .74, .36]), 0x0a0710, 0x140d18, { sapma: 0 })); k.push(pb(K.yer(K.kutu(.42, .11, .2, .035), [s * .28, .28, .16], [.25, s * .3, s * .3]), 0x5b3324, 0xd98a56)); for (const [x, y, z] of [[.5, -.1, .0], [.38, -.46, .04], [.5, .34, -.02]]) percin(k, s * x, y, z + .02, .04); for (let i = 0; i < 2; i++) k.push(pb(K.yer(new THREE.BoxGeometry(.2, .05, .06), [s * .24, -.2 - i * .12, .14], [0, s * .35, -s * .12]), 0x140d18, 0x3b2a30)); }
    // stoktan sarkan zincir
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.push(pb(K.yer(new THREE.TorusGeometry(.07, .024, 3, 6), [s * .74, .35 - i * .125, .22], [0, i % 2 ? PI / 2 : 0, 0], [1, 1.35, 1]), DEM, ACIK, { esne: .1 + i * .1 }));
    gk = K.birlestir(k);
    // --- bacak (kök: kalça, y=0 → taban −.86) ---
    b.push(pb(K.cubuk([0, .05, 0], [0, -.42, .03], .2, .16, 9))); b.push(pb(K.yer(new THREE.SphereGeometry(.21, 9, 5), [0, -.36, .07], 0, [1, .9, 1]), 0x43384c, DEM)); percin(b, 0, -.34, .28, .055); b.push(pb(K.torna([[.17, -.42], [.23, -.6], [.33, -.74], [.36, -.8], [.36, -.86], [0, -.86]].reverse(), 11, x => { if (x.y < -.6) x.z = x.z * 1.25 + .06; }), 0x2c2432, 0x8a4830)); for (let i = -1; i < 2; i++) b.push(pb(K.yer(new THREE.SphereGeometry(.1, 6, 4).scale(.9, .75, 1.05), [i * .19, -.79, .44 - abs(i) * .07], [0, i * .35, 0]), 0x4a5268, ACIK)); b.push(pb(K.yer(new THREE.TorusGeometry(.225, .035, 4, 11), [0, -.6, .015], [PI / 2, 0, 0]), DEM, ACIK));
    gb = K.birlestir(b);
    // --- ense kapağı (kök: üst menteşe) ---
    p.push(pb(K.yer(new THREE.SphereGeometry(.4, 12, 4, 0, 2 * PI, 0, PI * .5), [0, 0, 0], [-PI / 2, 0, 0], [1, 1, .6]).translate(0, -.36, 0), 0x4a2a28, 0xc56c3e)); { const g = K.yer(new THREE.SphereGeometry(.38, 10, 3, 0, 2 * PI, 0, PI * .5), 0, [-PI / 2, 0, 0], [1, 1, .55]).translate(0, -.36, 0), I = g.index.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.computeVertexNormals(); p.push(K.boya(g, 0x1c1018, 0x5a2c34)); } p.push(pb(K.yer(new THREE.TorusGeometry(.4, .04, 4, 16), [0, -.36, 0]), DEM, ACIK)); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; percin(p, sin(a) * .33, -.36 + cos(a) * .33, -.15, .035); } p.push(pb(K.yer(new THREE.TorusGeometry(.1, .025, 4, 7, PI), [0, -.36, -.23], [0, PI / 2, PI / 2]), DEM, ACIK)); p.push(pb(K.cubuk([-.2, 0, 0], [.2, 0, 0], .06, .06, 9), DEM, ACIK));
    gp = K.birlestir(p);
    gg = K.gozler([-1, 1].flatMap(s => { const e = (r, x, y, z, o) => K.yer(new THREE.SphereGeometry(r, 9, 5), [s * x, y, z], [0, s * .35, s * .3], o); return [[e(.09, .26, .12, .145, [1.3, .6, .4])], [e(.05, .25, .118, .17, [.4, .95, .4]), 1]]; }));
    M = K.malzeme({ puruz: .62, metal: .3, kenar: 0x7f9ad8, kenarGuc: .45 }); Y = M; }
  const onde = d => { if (d.zorla) return false; const P = K.P(); return cos(Math.atan2(P.x - d.pos.x, P.z - d.pos.z) - d.yon) > -.15; };
  // Çapa yere iner: temas, şok halkası, toz
  function carp(d) { const x = d.pos.x + sin(d.yon) * 1.75, z = d.pos.z + cos(d.yon) * 1.75, y = max(d.pos.y - .3, G.fizik.zemin(x, z, d.pos.y + .3).y); const degdi = K.temas(d, 1.25, 2, 0, 1.7); K.halka(x, y, z, 5.4, .75, 0xffa050, false, degdi ? 0 : 1, d); d.m.toz = d.m.toz || new K.THREE.Vector3(); G.efekt?.patlat?.(d.m.toz.set(x, y + .1, z), 'toz'); K.ses('pasliVur', d); if (d.u < 16) G.kamera?.sarsi?.(.35, .35); }
  const adimla = d => { const o = Math.floor(d.at / .78); if (o !== d.adimF) { d.adimF = o; K.ses('pasliAdim', d, { guc: .6 }); if (d.u < 6) G.kamera?.sarsi?.(.06, .12); } };
  const T = { can: 6, r: .85, h: 2.3, orta: 1.35, gorus: 13, dikey: 3.5, yuru: .95, kos: 2.5, inci: [3, 3], patla: 'pas', agir: 5, olumSure: 1.15, alan: 5, tacY: 2.75, tac: 1.6,
    yap() { if (!gv) geo(); const grup = new K.THREE.Group(), ust = new K.THREE.Group(), bas = new K.THREE.Group(), govde = K.mesh(gv, M, ust, 1), capa = K.mesh(gk, M, bas, 1), gozler = K.mesh(gg, K.goz.sakin, bas), kapak = K.mesh(gp, Y, ust), bac = [-1, 1].map(s => { const b = K.mesh(gb, M, grup, 1); b.position.set(s * .36, .86, 0); return b; }); bas.position.set(0, 1.62, .82); kapak.position.set(0, 1.87, -.72); kapak.rotation.x = .33; ust.add(bas); grup.add(ust); return { grup, ust, bas, govde, capa, gozler, kapak, bac }; },
    basla(d) { d.kap = 0; d.adimF = 0; d.tik = 0; },
    vur(d, n, yon, kaynak) { const ay = kaynak === 'ay' || kaynak === 'dolunay', acik = d.hal === 'sersem'; d.tik = .22;
      if (kaynak === 'gelgit') return false; if (acik) return ay && kaynak === 'ay' ? max(1, n) : n;
      if (ay) { K.hal(d, 'sersem'); d.vel.set(0, 0, 0); K.kivilcim(d, .6); K.ses('pasliAcil', d); return kaynak === 'dolunay' ? n : 0; }
      if (onde(d)) { K.kivilcim(d, 1.1); K.ses('metalTik', d); if (d.hal === 'devriye' || d.hal === 'don') K.alarm(d); return false; } K.kivilcim(d, -.8); return min(1, n); },
    zeka(d, dt) { const P = K.P(); if (d.tik > 0) d.tik -= dt; if (K.temel(d, dt)) return K.fizik(d, dt);
      if (d.hal === 'kovala') { if (K.birak(d)) return; const f = K.bak(d, 1.7, dt); if (d.u < 3.3 && f < .45 && d.yerde && d.bekle <= 0 && abs(P.y - d.pos.y) < 1.6 && K.izin(d)) { K.hal(d, 'hazir'); K.ses('pasli_saldir', d); } else if (d.u > 2.5) K.git(d, P.x, P.z, T.kos * (f > 1 ? .35 : 1), dt, 0); else K.dur(d, dt); }
      else if (d.hal === 'hazir') { K.dur(d, dt); if (d.ht < .75) K.bak(d, 1.3, dt); if (d.ht > 1.05) { K.hal(d, 'saldir'); } }
      else if (d.hal === 'saldir') { K.dur(d, dt); if (d.ht > .13 && !d.indi) { d.indi = 1;  carp(d); } if (d.ht > 1.35) { d.indi = 0; K.hal(d, 'kovala'); d.bekle = 1.3; } }
      else if (d.hal === 'sersem') { d.indi = 0; K.dur(d, dt); if (d.ht > 3.5) { K.hal(d, 'kovala'); d.bekle = .7; K.ses('metalTik', d); } }
      else K.hal(d, 'kovala');
      adimla(d);
      K.fizik(d, dt); },
    // çevrim içi: başkası yönetirken buradaki sesler ve çapanın inişi
    kukla(d, dt, once) { if (d.tik > 0) d.tik -= dt; if (once !== null) { d.indi = 0; if (d.hal === 'hazir') K.ses('pasli_saldir', d); else if (d.hal === 'sersem' && performance.now() - d.ag.vurT > 700) { K.kivilcim(d, .6); K.ses('pasliAcil', d); } }
      if (d.hal === 'saldir' && d.ht > .13 && !d.indi) { d.indi = 1; carp(d); } adimla(d); },
    poz(d, dt) { const m = d.m, t = G.t + d.faz, h = d.hal, k = 1 - Math.exp(-dt * 9), v = min(1, hypot(d.vel.x, d.vel.z) / .9), f = d.at / .78 * PI; let ux = sin(t * 1.5) * .015 + v * .05, uz = v * sin(f) * .085, uy = v * abs(cos(f)) * .06 - v * .03, bx = sin(t * 1.5 + 1) * .03, by = h === 'devriye' && v < .2 ? sin(t * .7) * .4 : 0, hz = k, kap = 0;
      if (h === 'fark') { bx = -.35; ux = -.1; } else if (h === 'hazir') { const q = yum(d.ht / .7); ux = -.3 * q; bx = -.75 * q; uy = -.08 * q; uz = d.ht > .6 ? sin(t * 48) * .018 : 0; } else if (h === 'saldir') { const c = yum((d.ht - .75) / .55); ux = .5 * (1 - c); bx = .62 * (1 - c); uy = -.16 * (1 - c); hz = min(1, dt * 26); }
      else if (h === 'sersem') { const c = yum((d.ht - 3) / .5); ux = (.2 + sin(t * 2.2) * .06) * (1 - c); uz = cos(t * 2.2) * .12 * (1 - c); bx = (.45 + sin(t * 2.7) * .1) * (1 - c); by = sin(t * 1.9) * .25; uy = -.17 * (1 - c); kap = 1 - yum((d.ht - 3.1) / .3); }
      else if (h === 'olu') { const q = yum(d.ht / .7); ux = 1.0 * q; bx = .5 * q; uy = -.55 * q; uz = .25 * q; kap = 1; const s = 1 - yum((d.ht - .9) / .25) * .5; m.grup.scale.setScalar(s); }
      if (d.tik > 0) { bx -= d.tik * .9; uz += sin(t * 60) * d.tik * .1; }
      m.ust.rotation.x += (ux - m.ust.rotation.x) * hz; m.ust.rotation.z += (uz - m.ust.rotation.z) * hz; m.ust.position.y += (uy - m.ust.position.y) * hz; m.bas.rotation.x += (bx - m.bas.rotation.x) * hz; m.bas.rotation.y += (by - m.bas.rotation.y) * k; d.kap += (kap - d.kap) * min(1, dt * 12); m.kapak.rotation.x = .33 + d.kap * 2.1 + (kap ? sin(t * 9) * .03 : 0);
      m.gozler.scale.y += ((h === 'sersem' || h === 'olu' ? .3 : h === 'hazir' ? 1.4 : 1) - m.gozler.scale.y) * k; m.gozler.position.y = .12 * (1 - m.gozler.scale.y); m.bac.forEach((b, i) => { const a = f + i * PI; b.rotation.x = sin(a) * .42 * v; b.position.y = .86 + max(0, cos(a)) * .15 * v; }); },
  };
  return T;
}
