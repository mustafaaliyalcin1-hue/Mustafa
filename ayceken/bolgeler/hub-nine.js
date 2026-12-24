// AYÇEKEN · Fener Köyü sakinleri: Kabuk Nine (çaydanlığı kabuk edinmiş keşiş yengeci), lomboz halkı (iki balıkçı), pıtırlar (kaçışan minikler).
import * as THREE from '../vendor/three/three.module.min.js';
import { Yigin, yer, kar, renk, boru, lathe, kure, silindirG, halka, kutuG, boyaMat, rasgele } from './hub-kit.js';
const parca = (mat, f, golge = true) => { const Y = new Yigin(); f(Y); const m = new THREE.Mesh(Y.geo('b'), mat); m.castShadow = golge; return m; };
const yum = (a, h, dt) => a + (h - a) * Math.min(1, dt);

export function nineKur(G, mat, matParlak, x, y, z, yon) {
  const kok = new THREE.Group(); kok.position.set(x, y, z); kok.rotation.y = yon; kok.scale.setScalar(1.18);
  const TEN = 0xd9705c, KOYU = 0x8f3f4c, KREM = 0xf3d9b8, EMAYE = 0x2f8f8a, SARI = 0xe2a63e, MOR = 0x7a4a86;
  const benek = (a, b) => (px, py, pz, nx, ny) => { const n = Math.sin(px * 31) * Math.sin(py * 37 + 1) * Math.sin(pz * 33 + 2); return n > .28 ? renk(b) : kar(KREM, a, Math.min(1, Math.max(0, .35 + ny * .9 + .4))); };
  const G3 = (p = kok, px = 0, py = 0, pz = 0) => { const g = new THREE.Group(); g.position.set(px, py, pz); p.add(g); return g; };
  const govde = G3(kok, 0, .6, 0);
  govde.add(parca(mat, Y => { // gövde kabuğu, şal, ağız, bıyıklar
    Y.ekle('b', kure(1, 20, 14), yer(0, .02, .04, 0, -.12, 0, .47, .33, .4), benek(TEN, KOYU));
    for (let i = 0; i < 5; i++) Y.ekle('b', kure(.045, 7, 5), yer((i - 2) * .15, .27 - Math.abs(i - 2) * .035, .27 - Math.abs(i - 2) * .05), KREM);
    // örgü şal: kat kat fistolu
    for (let k = 0; k < 4; k++) { const R = .44 + k * .045, yy = .24 - k * .085, n = 18; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (Math.cos(a) > .8 && k > 0) continue; Y.ekle('b', kure(1, 6, 4), yer(Math.sin(a + k * .17) * R, yy, Math.cos(a + k * .17) * R * .86 - .03, a, .5, 0, .088, .06, .045), [MOR, SARI, 0xb14a63, KREM][k], { sap: .08 }); } }
    Y.ekle('b', kure(.07, 9, 7), yer(0, .17, .43), SARI); Y.ekle('b', halka(.07, .018, 12, 5), yer(0, .17, .45), KREM);
    // çene ve ak bıyıklar
    for (const s of [1, -1]) { Y.ekle('b', boru([[s * .03, .02, .4], [s * .1, -.05, .47], [s * .05, -.13, .47]], u => .035 * (1 - u * .6), 6, 6), null, KREM); for (let i = 0; i < 3; i++) Y.ekle('b', boru([[s * .04, .06 - i * .01, .43], [s * (.16 + i * .03), .06 - i * .05, .5], [s * (.27 + i * .02), -.08 - i * .07, .45]], u => .024 * (1 - u * .85), 7, 5), null, 0xf7f0ea, { sap: .04 }); }
  }));
  const gozler = []; // saplı gözler + gözlük + kaş
  for (const s of [1, -1]) { const sap = G3(govde, s * .15, .24, .22); sap.add(parca(mat, Y => { Y.ekle('b', boru([[0, 0, 0], [s * .025, .13, .03], [s * .02, .27, .06]], u => .055 - u * .015, 6, 8), null, benek(TEN, KOYU)); Y.ekle('b', halka(.055, .017, 10, 5), yer(s * .02, .2, .045, 0, 1.4), SARI); }));
    const goz = G3(sap, s * .02, .37, .07); goz.add(parca(mat, Y => { Y.ekle('b', kure(.135, 16, 12), null, 0xfff6ea, { sap: 0 }); Y.ekle('b', kure(.074, 12, 8), yer(0, 0, .083, 0, 0, 0, 1, 1, .8), (a, b, c, nx, ny, nz) => kar(0x7a3d12, 0xf0a63a, Math.min(1, .3 - ny * .7 + .3)), { sap: 0 }); Y.ekle('b', kure(.043, 10, 7), yer(0, 0, .124, 0, 0, 0, 1, 1.15, .6), 0x140d18, { sap: 0 }); }, false));
    goz.add(new THREE.Mesh(new THREE.SphereGeometry(.017, 8, 6), matParlak).translateX(.03).translateY(.035).translateZ(.138));
    const kapak = G3(goz); kapak.add(parca(mat, Y => { Y.ekle('b', new THREE.SphereGeometry(.146, 14, 7, 0, Math.PI * 2, 0, Math.PI * .5), null, TEN); Y.ekle('b', halka(.146, .012, 16, 5), yer(0, 0, 0, 0, Math.PI / 2), KOYU); }, false)); kapak.rotation.x = -.45;
    sap.add(parca(mat, Y => { Y.ekle('b', halka(.158, .016, 20, 6), yer(s * .02, .36, .17), SARI, { sap: .03 }); if (s > 0) Y.ekle('b', boru([[-.13, .37, .17], [-.17, .39, .175], [-.21, .37, .17]], .014, 5, 5), null, SARI); for (let i = 0; i < 5; i++) Y.ekle('b', kure(.03, 6, 5), yer(s * .02 + (i - 2) * .047, .545 - Math.abs(i - 2) * .013, .11, 0, 0, -(i - 2) * .3, 1.2, .85, 1), 0xf7f0ea); }, false));
    gozler.push({ sap, goz, kapak, s }); }
  // Çaydanlık kabuk (sırtında)
  const caydan = G3(govde, 0, .08, -.3); caydan.rotation.x = -.3; caydan.add(parca(mat, Y => {
    const em = (a, b, c) => { const t = b + .05 * Math.sin(Math.atan2(c, a) * 6); return t > .36 && t < .5 ? renk(KREM) : t > .3 && t < .34 ? renk(SARI) : Math.sin(a * 13 + 2) * Math.sin(b * 11) * Math.sin(c * 12) > .74 ? renk(0x3a2c34) : renk(EMAYE); };
    Y.ekle('b', lathe([[.28, -.14], [.44, -.06], [.56, .12], [.59, .32], [.53, .54], [.4, .68], [.3, .73], [.31, .77]], 26), null, em); Y.ekle('b', lathe([[.33, .76], [.31, .82], [.2, .89], [.07, .92], [.05, .98], [0, .99]], 20), null, EMAYE); Y.ekle('b', halka(.32, .025, 22, 6), yer(0, .765, 0, 0, Math.PI / 2), 0xc98a4a);
    Y.ekle('b', boru([[.5, .2, 0], [.74, .28, 0], [.82, .5, 0], [.98, .66, 0]], u => .13 - u * .075, 10, 9), null, EMAYE); Y.ekle('b', halka(.062, .018, 12, 5), yer(.98, .66, 0, Math.PI / 2, 0, 0).multiply(yer(0, 0, 0, 0, -.75)), 0xc98a4a);
    Y.ekle('b', boru([[-.5, .6, 0], [-.8, .62, 0], [-.88, .36, 0], [-.7, .12, 0], [-.55, .12, 0]], .045, 12, 7), null, 0xc98a4a); for (let i = 0; i < 5; i++) Y.ekle('b', halka(.052, .014, 9, 5), yer(-.86 + Math.abs(i - 2) * .012, .48 - i * .055, 0, 0, Math.PI / 2), KREM);
    // örgü çaydanlık beresi
    for (let k = 0; k < 4; k++) Y.ekle('b', halka(.27 - k * .06, .052, 18, 7), yer(0, .87 + k * .062, 0, .1, Math.PI / 2), [0xb14a63, KREM, 0xb14a63, SARI][k]); Y.ekle('b', kure(.085, 9, 7), yer(0, 1.12, 0), KREM);
    // altın yamalı çatlak
    Y.ekle('b', boru([[.2, .6, .47], [.27, .46, .5], [.2, .34, .56], [.32, .2, .485], [.29, .06, .43]], .013, 12, 4), null, 0xffc65a);
  }));
  // Bacaklar (iki yan), tek tek kıpırdar
  const bacak = []; for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const g = G3(kok, s * .3, .52, .1 - i * .2); g.add(parca(mat, Y => { const a = (i - 1) * .55; Y.ekle('b', boru([[0, 0, 0], [s * .26, .14, -a * .2], [s * .43, -.1, -a * .42], [s * .5, -.52, -a * .55]], u => .075 * (1 - u * .78), 10, 7), null, benek(TEN, KOYU)); Y.ekle('b', kure(.07, 8, 6), yer(s * .27, .13, -a * .2), TEN); }, false)); bacak.push(g); }
  // Kıskaçlar: kol → el → parmak
  const kiskac = (s, b) => { const kol = G3(govde, s * .4, .02, .22), el = G3(kol, s * .3 * b, -.03, .2); kol.add(parca(mat, Y => { Y.ekle('b', boru([[0, 0, 0], [s * .2 * b, -.08, .06], [s * .3 * b, -.03, .2]], u => .075 * b + .02 * Math.sin(u * 3), 7, 8), null, benek(TEN, KOYU)); }));
    el.add(parca(mat, Y => { Y.ekle('b', kure(1, 14, 10), yer(0, .06 * b, .16 * b, 0, -.2, 0, .17 * b, .15 * b, .24 * b), benek(TEN, KOYU)); Y.ekle('b', boru([[s * .06 * b, .04 * b, .32 * b], [s * .12 * b, .06 * b, .48 * b], [s * .04 * b, .1 * b, .62 * b]], u => .075 * b * (1 - u * .8), 8, 8), null, u => renk(KREM)); for (let i = 0; i < 3; i++) Y.ekle('b', kure(.03 * b, 6, 5), yer((i - 1) * .08 * b, .2 * b, .1 * b + .03), KREM); Y.ekle('b', halka(.1 * b, .025, 12, 5), yer(0, 0, -.02, 0, .2), MOR); }));
    const par = G3(el, -s * .05 * b, .09 * b, .3 * b); par.add(parca(mat, Y => Y.ekle('b', boru([[0, 0, 0], [-s * .12 * b, .03 * b, .14 * b], [-s * .04 * b, .02 * b, .3 * b]], u => .07 * b * (1 - u * .8), 8, 8), null, u => renk(TEN)))); return { kol, el, par }; };
  const buyuk = kiskac(1, 1.25), kucuk = kiskac(-1, .82);
  // baston: denizin attığı dal + asılı fincan
  const baston = G3(kok, -.72, 0, .62); baston.add(parca(mat, Y => { Y.ekle('b', boru([[0, 0, 0], [.03, .4, 0], [-.02, .8, .01], [0, 1.15, 0], [.1, 1.3, .02], [.2, 1.22, .03]], u => .034 + .008 * Math.sin(u * 19), 14, 7), null, 0x9a7a5c); Y.ekle('b', lathe([[.03, 0], [.08, .02], [.1, .12], [.09, .12], [.02, .03]], 12), yer(.2, 1.0, .03), KREM); Y.ekle('b', halka(.04, .01, 8, 4), yer(.2, 1.13, .03), SARI); Y.ekle('b', boru([[.2, 1.22, .03], [.2, 1.16, .03]], .008, 2, 4), null, SARI); }));
  G.fizik.silindir({ x, z, r: .68, y0: y - .5, y1: y + 1.5, kameraGecer: true });
  let konus = 0, selam = 0, selamBek = 0, kir = 2, bas = 0, egil = 0, sevinc = 0;
  return { grup: kok, x, y, z, selamla() { selam = 2.6; }, sevin(s = 5) { sevinc = s; },
    guncelle(dt, t) {
      const o = G.oyuncu.pos; let d = 99, a = 0; if (o) { d = Math.hypot(o.x - x, o.z - z); a = Math.atan2(o.x - x, o.z - z) - kok.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); }
      const yakin = d < 13, dost = G.mod === 'diyalog' && d < 6; konus = yum(konus, dost ? 1 : 0, dt * 6); selamBek -= dt; if (d < 9 && selamBek < 0 && !dost) { selam = 2.6; selamBek = 40; } if (d > 22 && selamBek > 6) selamBek = 6; selam = Math.max(0, selam - dt); sevinc = Math.max(0, sevinc - dt);
      bas = yum(bas, yakin ? Math.max(-1, Math.min(1, a)) : Math.sin(t * .3) * .3, dt * 4); if (yakin && d > 1.2 && Math.abs(a) > .9) kok.rotation.y += Math.sign(a) * dt * .9; // uzakta kalırsa bütün gövdesiyle döner
      const nef = Math.sin(t * 1.7), kn = Math.sin(t * 9.5) * konus, zip = sevinc > 0 ? Math.abs(Math.sin(t * 7)) * .12 : 0;
      egil = yum(egil, yakin && o ? Math.max(-.25, Math.min(.35, (y + 1.1 - o.y - 1) * .3)) : 0, dt * 3);
      govde.position.y = .6 + nef * .014 + Math.abs(kn) * .02 + zip; govde.scale.set(1 + nef * .012, 1 - nef * .008, 1 + nef * .012); govde.rotation.set(kn * .035 + egil * .3, bas * .28, Math.sin(t * .8) * .02 + kn * .02);
      caydan.rotation.z = Math.sin(t * 1.7 - .8) * .025 + kn * .03 + (zip ? Math.sin(t * 14) * .05 : 0);
      kir -= dt; if (kir < -.16) kir = 1.8 + Math.abs(Math.sin(t * 7.7)) * 3.2; const kap = kir < 0 ? Math.sin(-kir / .16 * Math.PI) : 0;
      for (const g of gozler) { g.sap.rotation.set(Math.sin(t * 1.1 + g.s) * .05 + egil * .3 + Math.abs(kn) * .07, bas * .35, g.s * (-.03 + Math.sin(t * .9 + g.s * 2) * .04 - konus * .05)); g.goz.rotation.set(egil * .5, bas * .5, 0); g.kapak.rotation.x = -.5 + kap * 1.75 + (sevinc > 0 ? .35 : 0) - konus * .15; }
      const s = Math.min(1, selam * 2, (2.6 - selam) * 3); buyuk.kol.rotation.set(-s * 1.15 - konus * (.25 + Math.sin(t * 4.1) * .2) - zip * 5, 0, s * (.35 + Math.sin(t * 9) * .3) + konus * .15); buyuk.el.rotation.x = -s * .5 + Math.sin(t * 1.2) * .04; buyuk.par.rotation.y = -(.12 + .1 * Math.sin(t * 1.3)) - s * (.25 + .25 * Math.sin(t * 13)) - Math.abs(kn) * .35;
      kucuk.kol.rotation.x = Math.sin(t * 1.7) * .02 - kn * .05; kucuk.par.rotation.y = .1; baston.rotation.x = kn * .02;
      for (let i = 0; i < 6; i++) bacak[i].rotation.z = Math.max(0, Math.sin(t * .7 + i * 2.4) - .93) * 2.2 * (i < 3 ? 1 : -1) + (zip ? Math.sin(t * 14 + i) * .08 : 0);
    } };
}

// Lomboz halkı: fıçı gövdeli, çizgili kazaklı, limpet şapkalı kıyı insanları. Tek geometri, iki kişi.
export function lombozKur(G, mat, matParlak, grup, yerler) {
  const TEN = 0x6f86a8, ACIK = 0xc9d6dc;
  const gG = new Yigin(); gG.ekle('b', lathe([[.0, 0], [.42, .02], [.56, .22], [.58, .48], [.48, .78], [.38, .98], [.36, 1.16], [.28, 1.32], [.12, 1.41], [0, 1.42]], 20), null, (a, b, c, nx, ny, nz) => b < .82 ? (Math.floor(b / .115) % 2 ? renk(0xe9dcc6) : renk(0xc25a4c)) : c > .12 && b < 1.24 ? kar(TEN, ACIK, Math.min(1, (c - .12) * 5)) : renk(TEN), { sap: 0 });
  gG.ekle('b', halka(.4, .055, 20, 7), yer(0, .84, 0, 0, Math.PI / 2), 0xe2a63e); gG.ekle('b', kure(1, 12, 9), yer(0, 1.07, .32, 0, 0, 0, .19, .13, .14), ACIK); gG.ekle('b', kure(.055, 9, 7), yer(0, 1.14, .45, 0, 0, 0, 1.3, .8, .8), 0x2b2233);
  for (const s of [1, -1]) { gG.ekle('b', kure(.052, 10, 8), yer(s * .15, 1.23, .29), 0x17111d, { sap: 0 }); gG.ekle('b', kure(.016, 6, 5), yer(s * .15 + .018, 1.25, .338), 0xffffff, { sap: 0 }); for (let i = 0; i < 3; i++) gG.ekle('b', boru([[s * .1, 1.07 - i * .02, .43], [s * .26, 1.07 - i * .045, .46], [s * .38, 1.02 - i * .07, .4]], u => .011 * (1 - u * .7), 5, 4), null, 0xf5efe6); gG.ekle('b', kure(1, 10, 7), yer(s * .24, .05, .3, s * .3, 0, 0, .17, .07, .3), TEN); }
  gG.ekle('b', new THREE.ConeGeometry(.42, .34, 14, 1), yer(0, 1.5, -.04, 0, -.12), (a, b, c) => Math.round(Math.atan2(a, c) * 14 / Math.PI) % 2 ? renk(0xe8cfa8) : renk(0xa8876a)); gG.ekle('b', halka(.4, .03, 16, 5), yer(0, 1.34, -.02, 0, Math.PI / 2 - .12), 0x8a6a55);
  const kG = new Yigin(); for (const s of [1, -1]) kG.ekle('b', boru([[s * .44, .74, .05], [s * .56, .55, .24], [s * .3, .5, .5], [s * .12, .54, .58]], u => .1 - .035 * u + (u > .85 ? .02 : 0), 9, 8), null, (a, b, c) => c > .42 ? renk(TEN) : renk(0xc25a4c));
  const govG = gG.geo('b'), kolG = kG.geo('b'), l = yerler.map(o => { const g = new THREE.Group(); g.position.set(o.x, o.y, o.z); g.rotation.y = o.yon; g.scale.setScalar(o.s || 1); const a = new THREE.Mesh(govG, mat), b = new THREE.Mesh(kolG, mat); a.castShadow = true; g.add(a, b); if (o.esya) g.add(o.esya); grup.add(g); G.fizik.silindir({ x: o.x, z: o.z, r: .55, y0: o.y - .3, y1: o.y + 1.4, kameraGecer: true }); return { o, g, a, b, bas: 0, faz: rasgele(0, 9), sev: 0 }; });
  return { sevin() { l.forEach(k => k.sev = 6); }, guncelle(dt, t) { for (const k of l) { const p = G.oyuncu.pos, d = Math.hypot(p.x - k.o.x, p.z - k.o.z); k.sev = Math.max(0, k.sev - dt); let a = Math.atan2(p.x - k.o.x, p.z - k.o.z) - k.o.yon; a = Math.atan2(Math.sin(a), Math.cos(a)); k.bas = yum(k.bas, d < 6 && !k.o.uyur ? Math.max(-.9, Math.min(.9, a)) : 0, dt * 3); const n = Math.sin(t * (k.o.uyur ? 1 : 1.8) + k.faz); k.a.rotation.set(k.o.uyur && !k.sev ? .16 + n * .05 : n * .02, k.bas, n * .015); k.a.scale.set(1 + n * .015, 1 - n * .015, 1 + n * .015); k.b.rotation.set(k.sev ? -1.1 + Math.sin(t * 11) * .3 : k.o.uyur ? 0 : Math.sin(t * 3 + k.faz) * .1, k.bas * .5, 0); k.g.position.y = k.o.y + (k.sev ? Math.abs(Math.sin(t * 7 + k.faz)) * .22 : 0); } } };
}

// Pıtırlar: avuç içi kadar, kubbe kabuklu, iri gözlü; Yosa yaklaşınca seke seke kaçışır.
export function pitirKur(G, mat, grup, evler) {
  const Y = new Yigin(); Y.ekle('b', lathe([[.0, .3], [.09, .29], [.17, .22], [.21, .12], [.2, .09]].reverse(), 9), null, (a, b, c) => Math.round(Math.atan2(a, c) * 6 / Math.PI) % 2 ? [1, 1, 1] : [.55, .5, .6], { sap: 0 }); Y.ekle('b', kure(1, 7, 5), yer(0, .1, .03, 0, 0, 0, .17, .085, .18), 0xf3d9b8, { sap: 0 }); Y.ekle('b', kure(.035, 5, 3), yer(0, .31, 0), 0xffd98a, { sap: 0 });
  for (const s of [1, -1]) { Y.ekle('b', kure(.042, 6, 4), yer(s * .075, .15, .19), 0xfff6ea, { sap: 0 }); Y.ekle('b', kure(.026, 5, 4), yer(s * .078, .15, .218), 0x140d18, { sap: 0 }); for (let i = 0; i < 2; i++) Y.ekle('b', kure(.035, 4, 3), yer(s * .11, .03, .08 - i * .16), 0xd98a6a, { sap: 0 }); }
  const l = []; for (const [x, z, r, n] of evler) for (let i = 0; i < n; i++) l.push({ ex: x, ez: z, r, x: x + rasgele(-r, r) * .6, z: z + rasgele(-r, r) * .6, y: 0, yon: rasgele(0, 6), hx: x, hz: z, bek: rasgele(0, 3), faz: rasgele(0, 6), hiz: 0, s: rasgele(.8, 1.25), kac: 0 });
  const m = new THREE.InstancedMesh(Y.geo('b'), mat, l.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), R = [0x7fd8c0, 0xf0a06a, 0xc79be0, 0xf2cf6b, 0xef7f86]; l.forEach((k, i) => { k.y = G.fizik.zemin(k.x, k.z, 7.5).y; m.setColorAt(i, c.setHex(R[i % 5])); }); m.frustumCulled = false; grup.add(m); let sev = 0;
  return { sevin() { sev = 7; }, guncelle(dt, t) { const o = G.oyuncu.pos; sev = Math.max(0, sev - dt); for (let i = 0; i < l.length; i++) { const k = l[i], dx = k.x - o.x, dz = k.z - o.z, d = Math.hypot(dx, dz) || 1; if (d < 3.4 && Math.abs(k.y - o.y) < 3) { if (k.kac <= 0 && d < 3) G.ses.cal?.('pitir', { pos: p.set(k.x, k.y, k.z), guc: .4 }); k.kac = .9; const s2 = Math.sin(k.faz + t) * .8; let ax = dx / d - dz / d * s2, az = dz / d + dx / d * s2; ax += (k.ex - k.x) * .12; az += (k.ez - k.z) * .12; k.hx = k.x + ax * 3; k.hz = k.z + az * 3; k.bek = 1; } k.kac -= dt; k.bek -= dt;
      if (k.bek < 0) { k.bek = 2 + (Math.sin(t * 3 + k.faz * 9) + 1) * 2.5; const a = k.faz * 7 + t * 5.3; k.hx = k.ex + Math.sin(a) * k.r * .8; k.hz = k.ez + Math.cos(a * 1.3) * k.r * .8; } const hx = k.hx - k.x, hz = k.hz - k.z, u = Math.hypot(hx, hz), v = u > .15 ? (k.kac > 0 ? 5 : 1.1) : 0; k.hiz = yum(k.hiz, v, dt * 8);
      if (u > .05 && k.hiz > .05) { const nx = k.x + hx / u * k.hiz * dt, nz = k.z + hz / u * k.hiz * dt, y = G.fizik.zemin(nx, nz, k.y + .1, .1, .35).y; if (y - k.y < .3 && y > k.y - .6 && y > G.gelgit.seviye - .1) { k.x = nx; k.z = nz; k.y = yum(k.y, y, dt * 14); } else k.bek = 0; let a = Math.atan2(hx, hz) - k.yon; a = Math.atan2(Math.sin(a), Math.cos(a)); k.yon += a * Math.min(1, dt * 9); }
      const zf = t * (k.kac > 0 ? 17 : 11) + k.faz, z = Math.abs(Math.sin(zf)) * (sev ? .3 : Math.min(1, k.hiz) * (k.kac > 0 ? .3 : .09)), es = 1 + Math.sin(t * 2.2 + k.faz) * .03 + z * .4; q.setFromEuler(e.set(0, k.yon, Math.sin(zf) * .12 * Math.min(1, k.hiz))); m.setMatrixAt(i, M.compose(p.set(k.x, k.y + z, k.z), q, s.set(k.s / Math.sqrt(es), k.s * es, k.s / Math.sqrt(es)))); } m.instanceMatrix.needsUpdate = true; } };
}
