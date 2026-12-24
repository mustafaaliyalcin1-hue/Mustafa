// AYÇEKEN · Mürek: ağzı mumla mühürlü bir mürekkep hokkasına benzeyen cam denizanası. Suda süzülüp mürekkep topu atar; sular çekilince karada çırpınır, 2 kat hasar alır.
export function kur(G, K) {
  const { kis, yum } = K, { sin, cos, max, min, abs, hypot, PI } = Math; let gc, gi, gt, gh, gg, CAM, IC, YUM;
  function geo() { K.tohumla(23); const THREE = K.THREE, l = [], i = [], t = [], N = 40, MUR = 0x0b0828, MOR = 0x3a2684, MUM = 0xc23b4e;
    const dil = (v, a) => { const alt = 1 - yum((v.y - .28) / .4), k = 1 + .05 * cos(a * 8) * alt; v.x *= k; v.z *= k; v.y -= alt * .07 * (.5 + .5 * cos(a * 8)); };
    // cam çan, içe kıvrık etek, omuz ve hokka boynu
    l.push(K.boya(K.torna([[.46, .3], [.6, .22], [.66, .27], [.68, .38], [.65, .58], [.55, .8], [.38, .95], [.22, 1.01], [.17, 1.05], [.165, 1.17], [.21, 1.2], [.21, 1.26], [.16, 1.28]], N, dil), 0x3fd9cf, 0x7b9cf2, { sapma: .05, parla: (x, y) => y < .32 ? .4 : .03 }));
    gc = K.birlestir(l);
    // içindeki mürekkep, ışıldayan çekirdek, mum mühür ve akıntıları, etek boncukları
    i.push(K.boya(K.torna([[0, .27], [.36, .3], [.5, .4], [.53, .52], [.47, .66], [.5, .67], [.3, .72], [0, .7]], 28, (v, a) => { if (v.y > .6) v.y += sin(a * 3) * .05; }), MUR, 0x1d1258, { sapma: .15, f: (c, x, y, z, a, b) => { if (b > .6) c.set(0x4331a0); } }));
    i.push(K.boya(K.boru([[.05, .7, 0], [.2, .8, .1], [.1, .9, -.12], [-.12, .93, 0], [-.02, .98, .06]], s => .045 * (1 - s * .7), 14, 6), MOR, 0x8d6cff, { parla: .5 }));
    i.push(K.boya(new THREE.CylinderGeometry(.155, .16, .16, 14).translate(0, 1.2, 0), 0x6e1d33, MUM)); i.push(K.boya(K.torna([[0, 1.36], [.12, 1.36], [.2, 1.33], [.235, 1.27], [.2, 1.24]].reverse(), 16, (v, a) => { const k = 1 + .08 * sin(a * 3 + 1); v.x *= k; v.z *= k; }), 0x8f2740, 0xe8606b)); i.push(K.boya(K.yer(new THREE.TorusGeometry(.085, .018, 6, 16), [0, 1.36, 0], [PI / 2, 0, 0]), MUM, 0xff9a90, { parla: .15 })); i.push(K.boya(K.yer(new THREE.SphereGeometry(.035, 8, 5), [0, 1.36, 0], 0, [1, .5, 1]), MUM, 0xff9a90));
    for (const [a, h] of [[.5, .2], [2.2, .32], [3.6, .15], [5.1, .26]]) { const s = sin(a), c = cos(a); i.push(K.boya(K.boru([[s * .2, 1.29, c * .2], [s * .235, 1.2, c * .235], [s * .225, 1.27 - h, c * .225]], u => .028 + u * .014, 6, 6), 0x9a2c45, 0xe8606b)); i.push(K.boya(new THREE.SphereGeometry(.045, 8, 6).translate(s * .225, 1.265 - h, c * .225), MUM, 0xe8606b)); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI + PI / 8; i.push(K.boya(new THREE.SphereGeometry(.036, 8, 6).translate(sin(a) * .655, .29, cos(a) * .655), 0x4af0d6, 0xb8fff0, { parla: 1.2 })); }
    gi = K.birlestir(i);
    // sekiz ince kamçı + dört fırfırlı kol; uçları damla
    for (let k = 0; k < 12; k++) { const kol = k % 3 === 0, a = k / 12 * 2 * PI + .26, r = kol ? .2 : .5, L = kol ? .95 : .7 + K.ras() * .35, s = sin(a), c = cos(a), n = [[0, .33], [.05, 0], [-.03, -L * .5], [.07, -L]].map(([o, y]) => [s * (r + o) + c * o * .6, y, c * (r + o) - s * o * .6]);
      if (kol) { const g = new THREE.PlaneGeometry(.2, L, 2, 10), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const x = p.getX(q), y = p.getY(q), u = .5 - y / L; const w = x * (1.25 - u * .9), dal = sin(y * 26 + (x > 0 ? 1 : -1)) * abs(x) * .75; p.setXYZ(q, s * (r + dal) + c * w, y - L / 2 + .36, c * (r + dal) - s * w); } g.computeVertexNormals(); t.push(K.boya(g, 0x7f63ff, 0x18124a, { parla: .25, esne: (x, y) => kis((.33 - y) * .8) })); }
      else t.push(K.boya(K.boru(n, u => .034 * (1 - u * .65), 10, 5), 0x6be8dc, MUR, { parla: (x, y) => y < -.35 ? .5 : .05, esne: (x, y) => kis((.33 - y) * .9) }));
      if (!kol) t.push(K.boya(K.yer(new THREE.SphereGeometry(.05, 7, 5), n[3], 0, [1, 1.5, 1]), 0x5b3fd0, 0xa98bff, { parla: .7, esne: .33 + L > 1 ? 1 : (.33 + L) * .9 })); }
    gt = K.birlestir(t);
    // püskürtme hortumu: kıvrımlı ağız
    gh = K.birlestir([K.boya(K.boru([[0, -.02, -.12], [0, -.03, .08], [0, .03, .26], [0, .1, .36]], u => .15 - u * .055 + (u > .9 ? .05 : 0), 10, 12), MUR, 0x4a35a8, { parla: .1 }), K.boya(K.yer(new THREE.TorusGeometry(.125, .036, 7, 16), [0, .1, .37], [-.3, 0, 0]), MOR, 0xa98bff, { parla: .3 }), K.boya(K.yer(new THREE.SphereGeometry(.1, 10, 7), [0, .095, .33], 0, [1, 1, .6]), 0x05031a, 0x0b0828, { sapma: 0 })]);
    gg = K.gozler([-1, 1].flatMap(s => { const e = (r, x, y, z, o) => K.yer(new THREE.SphereGeometry(r, 11, 8), [s * x, y, z], [0, s * .4, s * .5], o); return [[e(.11, .24, .57, .56, [1.1, .6, .38])], [e(.07, .235, .567, .59, [.3, .82, .3]), 1], [e(.028, .39, .47, .55, 1)]]; }));
    CAM = K.malzeme({ puruz: .08, seffaf: .2, cift: true, kenar: 0x7fe6f5, kenarGuc: .6 }); IC = K.malzeme({ puruz: .4, kenar: 0x7f63ff, kenarGuc: .7 }); YUM = K.malzeme({ puruz: .35, cift: true, kenar: 0x7f63ff, kenarGuc: .6 }); }
  // Suda yol: sığlığa girmez
  function yuz(d, hx, hz, hiz, dt) { const dx = hx - d.pos.x, dz = hz - d.pos.z, l = hypot(dx, dz); if (l < .5) { K.dur(d, dt, 2); return true; } if ((d.yolT -= dt) <= 0) { d.yolT = .2; d.yol = null; const a = Math.atan2(dx, dz); for (const s of [0, .5, -.5, 1, -1, 1.7, -1.7, 2.5]) { const b = a + s * d.taraf, x = d.pos.x + sin(b) * 1.7, z = d.pos.z + cos(b) * 1.7; if (G.fizik.zemin(x, z, d.pos.y + .6, .4).y < G.gelgit.hedef - .7 && G.fizik.zemin(x, z, d.pos.y + .6, .4).y < G.gelgit.seviye - .5) { d.yol = b; if (s < 0) d.taraf *= -1; break; } } if (d.yol === null) d.tikali += .2; else d.tikali = max(0, d.tikali - .1); }
    if (d.yol === null) { K.dur(d, dt, 3); return false; } const k = min(1, dt * 2.4), h = hiz * (.65 + .5 * max(0, sin(G.t * 2.4 + d.faz))); d.vel.x += (sin(d.yol) * h - d.vel.x) * k; d.vel.z += (cos(d.yol) * h - d.vel.z) * k; if (d.hal !== 'kovala') K.don(d, d.yol, 2.5, dt); return false; }
  const T = { can: 3, r: .62, h: 1.35, orta: .7, gorus: 17, dikey: 6, yuru: 1.1, kos: 2.9, inci: [1, 2], patla: 'murekkep', itilir: 3, olumSure: .35, alan: 7, git: yuz, tacY: 1.45,
    yap() { if (!gc) geo(); const grup = new K.THREE.Group(), can = new K.THREE.Group(); grup.add(can); const ic = K.mesh(gi, IC, can, 1), hortum = K.mesh(gh, IC, can), gozler = K.mesh(gg, K.goz.sakin, can), cam = K.mesh(gc, CAM, can), kol = K.mesh(gt, YUM, grup); hortum.position.set(0, .34, .52); cam.renderOrder = 3; return { grup, can, ic, hortum, gozler, cam, kol }; },
    basla(d) { d.suda = G.gelgit.seviye > d.ev.y + .5; d.pos.y = d.suda ? G.gelgit.seviye - .42 : d.ev.y; d.nabiz = 0; d.sik = 1; d.yat = 0; if (!d.suda) d.hal = 'cirpin'; },
    vur(d, n) { if (d.hal === 'cirpin') { d.irk = .25; return n * 2; } if (d.hal === 'hazir') { K.hal(d, 'kovala'); d.bekle = 1; } d.irk = .25; return n; },
    zeka(d, dt) { const P = K.P(), su = G.gelgit.seviye, z0 = G.fizik.zemin(d.pos.x, d.pos.z, d.pos.y + .3, .3).y; if (d.irk > 0) d.irk -= dt;
      // karaya oturma / suya dönme
      if (d.hal !== 'cirpin' && z0 > su - .3) { K.hal(d, 'cirpin'); d.suda = false; K.ses('murekKara', d); } else if (d.hal === 'cirpin' && z0 < su - .55) { K.hal(d, 'toparla'); d.suda = true; d.bekle = 1.5; G.su?.sicrat?.(d.pos.x, d.pos.z, .8); }
      if (d.hal === 'cirpin') { d.suda = false; K.dur(d, dt, d.yerde ? 6 : .5); if (d.yerde && (d.bekl -= dt) <= 0) { d.bekl = .7 + Math.random() * .9; const a = Math.random() * 6.3; if (K.uygun(d, d.pos.x + sin(a), d.pos.z + cos(a))) { d.vel.x = sin(a) * 1.3; d.vel.z = cos(a) * 1.3; } d.vel.y = 3.2; d.yerde = false; d.nabiz = 1; K.ses('murekCirpin', d); } K.fizik(d, dt); return; }
      d.suda = true; d.bekl = d.hal === 'devriye' ? d.bekl : .4;
      if (d.hal === 'toparla') { K.dur(d, dt, 2); if (d.ht > .9) K.hal(d, 'kovala'); }
      else if (!K.temel(d, dt)) { if (d.hal === 'kovala') { if (!K.birak(d)) { K.bak(d, 3.2, dt); if (d.u > 10) yuz(d, P.x, P.z, T.kos, dt); else if (d.u < 4.5) yuz(d, 2 * d.pos.x - P.x, 2 * d.pos.z - P.z, T.kos * .8, dt); else { const a = Math.atan2(d.pos.x - P.x, d.pos.z - P.z) + d.taraf * .35; yuz(d, P.x + sin(a) * 7.5, P.z + cos(a) * 7.5, 1.3, dt); }
            if (d.u < 13 && d.bekle <= 0 && abs(K.aciFark(Math.atan2(P.x - d.pos.x, P.z - d.pos.z) - d.yon)) < .4 && K.acik(d) && K.izin(d)) { K.hal(d, 'hazir'); K.ses('murek_saldir', d); } } }
        else if (d.hal === 'hazir') { K.dur(d, dt, 3); K.bak(d, d.ht < .7 ? 3.5 : .6, dt); if (d.ht > .95) { K.hal(d, 'saldir'); d.vel.x -= sin(d.yon) * 2.4; d.vel.z -= cos(d.yon) * 2.4; K.at(d, d.pos.x + sin(d.yon) * .95, d.pos.y + .55, d.pos.z + cos(d.yon) * .95, 8.2);  } }
        else if (d.hal === 'saldir') { K.dur(d, dt, 1.5); if (d.ht > .5) { K.hal(d, 'kovala'); d.bekle = 2.1 + Math.random(); } }
        else K.hal(d, 'kovala'); }
      const hy = su - .42 + (G.su?.dalga?.(d.pos.x, d.pos.z) || 0) * .7 + sin(G.t * 1.9 + d.faz) * .05; d.vel.y = kis((hy - d.pos.y) * 6, -4, 4); d.vel.x += d.ix; d.vel.z += d.iz; G.fizik.hareket(d, dt); d.vel.x -= d.ix; d.vel.z -= d.iz; },
    // çevrim içi: başkası yönetirken buradaki sesler (mermi ayrı olay olarak gelir)
    kukla(d, dt, once) { if (d.irk > 0) d.irk -= dt; d.suda = d.hal !== 'cirpin'; if (once === null) return; if (d.hal === 'hazir') K.ses('murek_saldir', d); else if (d.hal === 'cirpin') K.ses('murekKara', d); else if (d.hal === 'toparla') G.su?.sicrat?.(d.pos.x, d.pos.z, .8); },
    poz(d, dt) { const m = d.m, t = G.t + d.faz, h = d.hal, k = 1 - Math.exp(-dt * 10); let s = 1 + sin(t * 2.4) * .06, yat = 0, rx = kis(hypot(d.vel.x, d.vel.z) * .07, 0, .25) * (h === 'saldir' ? -1.4 : 1), rz = sin(t * 1.3) * .05, hor = 1 + sin(t * 3) * .04, ky = 1, kx = 1, y = 0;
      if (h === 'fark') { s = 1.25; } else if (h === 'hazir') { const q = yum(d.ht / .8); s = 1 - .2 * q; hor = 1 + 1.05 * q; rx = -.32 * q; rz = sin(t * 45) * .035 * q; } else if (h === 'saldir') { s = 1.3 - min(.3, d.ht * .8); hor = .7; }
      else if (h === 'cirpin') { yat = 1; const c = sin(t * 9) * .05; s = d.yerde ? .74 + c : 1.05; ky = .24; kx = 1.45; y = -.2; rx = sin(t * 3.1) * .2 + .2; rz = cos(t * 2.3) * .3; hor = .8 + sin(t * 12) * .1; } else if (h === 'olu') { const q = d.ht / T.olumSure; s = 1 + q * .5; hor = 1.6; d.m.grup.scale.setScalar(1 + q * .15); rz = sin(t * 70) * .08; }
      if (d.irk > 0) { s *= .8; rx -= .35; }
      d.sik += (s - d.sik) * k; const g = 1 / Math.sqrt(max(.3, d.sik)); m.can.scale.set(g, d.sik, g); m.can.position.y += (y - m.can.position.y) * k; m.can.rotation.x += (rx - m.can.rotation.x) * k; m.can.rotation.z += (rz - m.can.rotation.z) * k; m.hortum.scale.setScalar(m.hortum.scale.x + (hor - m.hortum.scale.x) * k);
      const K2 = m.kol.scale; K2.y += (ky - K2.y) * k; K2.x += (kx * g - K2.x) * k; K2.z = K2.x; m.kol.position.y += ((yat ? .12 : 0) - m.kol.position.y) * k; m.kol.rotation.x = m.can.rotation.x * -.6; m.gozler.scale.y += ((h === 'cirpin' ? .5 : h === 'hazir' ? 1.15 : 1) - m.gozler.scale.y) * k; m.gozler.position.y = .57 * (1 - m.gozler.scale.y); },
  };
  return T;
}
