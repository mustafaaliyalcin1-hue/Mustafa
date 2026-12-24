// AYÇEKEN · Tuzcuk: içi çivit karanlığı, dışı tuz kabuğu, üç kristal bacak üstünde duran canlı topaç. Dönerek atılır, ıskalarsa sersemler, suda erir.
export function kur(G, K) {
  const { kis, yum } = K, { sin, cos, max, min, hypot, PI } = Math; let gv, gb, gg, M, efT = 0;
  function geo() { K.tohumla(11); const l = [], KOYU = 0x241c4a, ORTA = 0x7a5f96, TUZ = 0xf7e4ec, KAR = 0xfff8fa;
    // topaç gövde
    l.push(K.boya(K.torna([[0, -.66], [.07, -.54], [.2, -.3], [.4, -.02], [.52, .14], [.5, .26], [.36, .4], [.16, .5], [0, .52]], 11, (v, a) => { const k = 1 + .07 * sin(a * 5 + v.y * 6) + (K.ras() - .5) * .05; v.x *= k; v.z *= k; }), KOYU, 0xa884b8, { duz: 1, sapma: .2 }));
    l.push(K.boya(K.yer(K.kristal(.075, 5, .3), [0, -.5, 0], [PI, 0, 0], [1, .42, 1]), TUZ, ORTA, { duz: 1, parla: .15 }));
    // omuzdaki basamaklı tuz küpleri
    for (let i = 0; i < 17; i++) { const a = i / 17 * 2 * PI + K.ras() * .2, b = .07 + K.ras() * .1, y = .1 + K.ras() * .16, r = .47 + K.ras() * .04; if (cos(a) > .72 && y < .24) continue; l.push(K.boya(K.yer(K.kutu(b * 1.3, b, b * 1.2, .012), [sin(a) * r, y, cos(a) * r], [(K.ras() - .5) * .5, a + (K.ras() - .5), (K.ras() - .5) * .5]), 0xb48fb8, KAR, { duz: 1, sapma: .06 })); }
    // tepe tacı: kristaller
    const kr = (x, y, z, r, h, rx, rz, n = 6) => l.push(K.boya(K.yer(K.kristal(r, n), [x, y, z], [rx, 0, rz], [1, h, 1]), 0x4a3480, KAR, { duz: 1, sapma: .1, parla: .06 }));
    kr(0, .36, -.05, .15, .72, -.12, .06); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + .35, r = .24 + (i % 2) * .09, h = i % 2 ? .3 : .46; kr(sin(a) * r, .28, cos(a) * r, .07 + (i % 3) * .015, h, cos(a) * .75, -sin(a) * .75, 5 + i % 2); }
    // yüz oyuğu, kaş ve dişler
    l.push(K.boya(K.yer(new K.THREE.SphereGeometry(.3, 14, 9), [0, .05, .33], [-.12, 0, 0], [1.05, .62, .62]), 0x07051a, 0x120c30, { sapma: 0 }));
    for (const s of [-1, 1]) { l.push(K.boya(K.arasi(K.kristal(.075, 5, .5), [s * .03, .17, .54], [s * .4, .34, .38]), TUZ, KAR, { duz: 1 })); l.push(K.boya(K.arasi(K.kristal(.06, 5, .5), [s * .33, .16, .4], [s * .24, -.14, .42]), 0xc6a6cf, TUZ, { duz: 1 })); }
    for (let i = 0; i < 7; i++) { const x = (i - 3) * .062, u = i % 2; l.push(K.boya(K.yer(K.kristal(.03, 4, .2), [x, u ? -.17 : -.03, .5 - x * x * .9], [u ? 0 : PI, 0, 0], [1, u ? .11 : .075, 1]), TUZ, KAR, { duz: 1 })); }
    gv = K.birlestir(l);
    // bacak: kalçadan dize, dizden sivri ayağa
    gb = K.birlestir([K.boya(K.arasi(K.kristal(.1, 6, .45, .5), [0, -.02, 0], [0, .27, .36]), 0x3a2a68, 0xd9bcd6, { duz: 1 }), K.boya(K.arasi(K.kristal(.09, 6, .3, .6), [0, .3, .28], [0, -.74, .52]), 0x35265f, KAR, { duz: 1, y0: -.74, y1: .3 }), K.boya(K.yer(K.kutu(.15, .13, .15, .02), [0, .24, .33], [.5, .4, .2]), 0xa889b4, KAR, { duz: 1 }), K.boya(K.yer(K.kristal(.045, 5), [0, .28, .36], [.9, 0, .2], [1, .22, 1]), ORTA, KAR, { duz: 1 })]);
    gg = K.gozler([-1, 1].flatMap(s => { const e = (r, x, y, z, o) => K.yer(new K.THREE.SphereGeometry(r, 10, 7), [s * x, y, z], [0, 0, s * .5], o); return [[e(.075, .128, .075, .495, [1.3, .68, .5])], [e(.05, .118, .073, .522, [.34, .9, .4]), 1], [e(.017, .235, .02, .465, [1, 1, 1])]]; }));
    M = K.malzeme({ puruz: .38, kenar: 0x9b86ff, kenarGuc: .55 }); }
  const T = { can: 3, r: .5, h: 1.25, orta: .75, gorus: 14, yuru: 1.5, kos: 4.1, inci: [1, 2], patla: 'tuz', suKac: true, itilir: 4.5, olumSure: .32, alan: 5, tacY: 1.5,
    yap() { if (!gv) geo(); const grup = new K.THREE.Group(), don = new K.THREE.Group(), govde = K.mesh(gv, M, don, 1), bacaklar = [0, 1, 2].map(i => { const b = K.mesh(gb, M, grup, 1); b.rotation.order = 'YXZ'; b.position.set(sin((i * 2 + 1) * PI / 3) * .3, .74, cos((i * 2 + 1) * PI / 3) * .3); b.rotation.y = (i * 2 + 1) * PI / 3; return b; }); don.position.y = .74; grup.add(don); const gozler = K.mesh(gg, K.goz.sakin, don); return { grup, don, govde, bacaklar, gozler }; },
    basla(d) { d.don = d.donHiz = 0; d.sik = 1; },
    vur(d, n, yon, kaynak) { if (d.hal === 'hazir' && kaynak !== 'gelgit' || d.hal === 'kovala' || d.hal === 'fark') { K.hal(d, 'irkil'); d.bekle = max(d.bekle, .5); } return n; },
    zeka(d, dt) { const P = K.P(), su = G.gelgit.seviye;
      if (su > d.pos.y + .22) { d.erime += dt; d.eriT = (d.eriT || 0) - dt; if (d.eriT <= 0) { d.eriT = .25; K.patlat(d, 'su', .3); K.ses('cizirti', d); G.su?.sicrat?.(d.pos.x, d.pos.z, .4); } if (d.erime > 1.5) { d.hedef.hasarAl(99, null, 'gelgit'); return; } if (d.hal !== 'saldir') { const e = d.ev; K.don(d, d.yon + 1, 6, dt); d.vel.x *= .9; d.vel.z *= .9; if (d.yerde) d.vel.y = 3; K.fizik(d, dt, true); return; } } else d.erime = max(0, d.erime - dt * .5);
      if (K.temel(d, dt)) return K.fizik(d, dt);
      if (d.hal === 'irkil') { K.dur(d, dt, 5); if (d.ht > .32) K.hal(d, 'kovala'); }
      else if (d.hal === 'kovala') { if (K.birak(d)) return; K.bak(d, 8, dt);
        if (d.u < 5.2 && d.yerde && d.bekle <= 0 && Math.abs(P.y - d.pos.y) < 1.8 && K.uygun(d, P.x, P.z) && K.acik(d) && K.izin(d)) { K.hal(d, 'hazir'); K.ses('tuzcuk_saldir', d); }
        else if (d.u > 4.6) K.git(d, P.x, P.z, T.kos, dt, 0); else { const a = Math.atan2(d.pos.x - P.x, d.pos.z - P.z) + d.taraf * .5; K.git(d, P.x + sin(a) * 4, P.z + cos(a) * 4, 2.3, dt, 0); if (d.ht > 3) { d.ht = 0; if (Math.random() < .5) d.taraf *= -1; } } }
      else if (d.hal === 'hazir') { K.dur(d, dt); if (d.ht < .55) K.bak(d, 7, dt); if (d.ht > .75) { K.hal(d, 'saldir'); const x = P.x + G.oyuncu.vel.x * .14 - d.pos.x, z = P.z + G.oyuncu.vel.z * .14 - d.pos.z, u = kis(hypot(x, z) + .5, 2, 6.2), a = Math.atan2(x, z), s = .56; d.yon = a; d.vel.set(sin(a) * u / s, 10 * s + kis(P.y - d.pos.y, -1, 1.6) / s, cos(a) * u / s); d.yerde = false;  } }
      else if (d.hal === 'saldir') { if (K.temas(d, 1.0)) { K.hal(d, 'sek'); d.vel.set(-sin(d.yon) * 3, 3.4, -cos(d.yon) * 3); d.yerde = false; d.bekle = 1.7; } else if (d.yerde && d.ht > .1 || d.ht > 1.6) { K.hal(d, 'sersem'); d.vel.set(0, 0, 0); d.bekle = 2.6; K.patlat(d, 'tuz', .1); K.ses('sapla', d); } K.fizik(d, dt, true); return; }
      else if (d.hal === 'sek') { if (d.yerde && d.ht > .2) { K.dur(d, dt); if (d.ht > .8) K.hal(d, 'kovala'); } }
      else if (d.hal === 'sersem') { K.dur(d, dt); if (d.ht > 1.7) K.hal(d, 'kovala'); }
      else K.hal(d, 'kovala');
      K.fizik(d, dt); },
    // çevrim içi: başkası yönetirken buradaki sesler, izler ve temas
    ek: d => d.erime > 0 ? [Math.round(d.erime * 100) / 100] : [], ekAl(d, e) { d.erime = kis(e[0], 0, 1.5); },
    kukla(d, dt, once) { if (once !== null) { if (d.hal === 'hazir') K.ses('tuzcuk_saldir', d); else if (d.hal === 'sersem' && once === 'saldir') { K.patlat(d, 'tuz', .1); K.ses('sapla', d); } }
      if (d.hal === 'saldir') K.temas(d, 1.0); if (G.gelgit.seviye > d.pos.y + .22) { d.eriT = (d.eriT || 0) - dt; if (d.eriT <= 0) { d.eriT = .25; K.patlat(d, 'su', .3); K.ses('cizirti', d); G.su?.sicrat?.(d.pos.x, d.pos.z, .4); } } else d.erime = max(0, d.erime - dt * .5); },
    poz(d, dt) { const m = d.m, t = G.t + d.faz, h = d.hal, k = 1 - Math.exp(-dt * 13); let y = .74 + sin(t * 2.1) * .025, rx = 0, rz = sin(t * 1.4) * .04, sy = 1, hiz = 0, ac = 0, kal = 0, don = 0, e = .06;
      const v = hypot(d.vel.x, d.vel.z), ad = d.at * 5.2;
      if (h === 'devriye' || h === 'don' || h === 'kovala') { const w = min(1, v / 1.5); e = .06 + w * .42; y += w * Math.abs(sin(ad)) * .07; rx = w * .1; rz += w * sin(ad) * .1; don = h === 'devriye' && v < .3 ? sin(t * .9) * .6 : 0; }
      else if (h === 'fark') { y += sin(min(1, max(0, d.ht) / .4) * PI) * .4; sy = 1.12; ac = .25; }
      else if (h === 'hazir') { const q = yum(d.ht / .5); y = .74 - .24 * q; sy = 1 - .16 * q; rx = -.3 * q; ac = .35 * q; hiz = d.ht > .42 ? (d.ht - .42) * 60 : 0; rz = sin(t * 60) * .05 * q; }
      else if (h === 'saldir') { hiz = 26; y = .78; rx = .35; kal = 1; sy = 1.08; }
      else if (h === 'sersem') { const q = min(1, d.ht * 6), b = yum((d.ht - 1.35) / .35); y = .5 + .24 * b; rx = (sin(t * 5) * .16 + .3) * (1 - b) * q; rz = cos(t * 5) * .22 * (1 - b); ac = .6 * (1 - b); hiz = max(0, 9 - d.ht * 14); }
      else if (h === 'irkil') { rx = -.55 * (1 - d.ht / .32); sy = .85; ac = .3; } else if (h === 'sek') { hiz = d.yerde ? 0 : -14; }
      else if (h === 'olu') { const q = d.ht / T.olumSure; sy = 1 + q * .3; hiz = 30; y += q * .3; d.m.grup.scale.setScalar(1 - q * .55); }
      if (d.erime > 0 && h !== 'olu') { const q = d.erime / 1.5; d.m.grup.scale.set(1 - q * .35, max(.2, 1 - q * .75), 1 - q * .35); rz += sin(t * 40) * .1; ac += q * .5; }
      else if (h !== 'olu') d.m.grup.scale.setScalar(1);
      m.don.position.y += (y - m.don.position.y) * k; m.don.rotation.x += (rx - m.don.rotation.x) * k; m.don.rotation.z += (rz - m.don.rotation.z) * k; d.sik += (sy - d.sik) * k; const s = 1 / Math.sqrt(d.sik); m.don.scale.set(s, d.sik, s);
      if (hiz) d.don += hiz * dt; else { d.don = K.aciFark(d.don); d.don += (don - d.don) * k * .7; } m.don.rotation.y = d.don; m.gozler.scale.y += ((h === 'sersem' ? .35 : h === 'hazir' ? 1.25 : 1) - m.gozler.scale.y) * k; m.gozler.position.y = .075 * (1 - m.gozler.scale.y);
      m.bacaklar.forEach((b, i) => { const f = ad + i * 2 * PI / 3, kalk = max(0, sin(f)); b.position.y = m.don.position.y - (h === 'fark' ? 0 : 0); const X = -kalk * e - ac - kal * 1.15 + (.74 - min(.74, m.don.position.y)) * -.9; b.rotation.x += (X - b.rotation.x) * k; b.rotation.y = (i * 2 + 1) * PI / 3 + cos(f) * e * .55 + (h === 'saldir' ? d.don : 0); b.position.x = sin(b.rotation.y) * .3; b.position.z = cos(b.rotation.y) * .3; }); },
  };
  return T;
}
