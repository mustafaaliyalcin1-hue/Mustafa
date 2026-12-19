// SÖZLEŞME — değiştirmeyin (özet, ayrıntı: SOZLESME.md)
// export const info = {ad, isim, renk};  export function build(THREE, opt) → R
// opt.person(shirt,pants,skin,extra) insan modeli (+X'e bakar, userData.arms), opt.lite telefon.
// R = { g (visible=false, merkez 0,0,0, zemin y=0, en fazla 24×18 m, kapı +z duvarında x∈[-1.6,1.6], tavan yok, duvar 3.2 m,
//       dışarıda 200×200 koyu zemin), W [{x0,x1,z0,z1}], entry {x,z}, exitZ, acts [{x,z,r,label,etki}],
//       cams [{ad,pos,look}] (2–4, y≤3), update(dt,t) }
// Gerçek ışık yok (lambalar MeshBasicMaterial), yalnızca THREE, dokular canvas ile çizilir, ~60k üçgen / ~250 mesh (lite yarısı).
// Banka (Kaçak Plaka): müşteri salonu, üç vezne camlı bankosu, arkada çelik kasa dairesi. Soygun eylemleri: etki.soygun = 'banka' | 'kasa'.
// R.kasiyer = vezne görevlisi (soygunda ellerini kaldırır), R.kasaKapi = kasa kapısı (açılır).

export const info = { ad: 'banka', isim: 'Plaka Bankası', renk: 0x0f3d63 };

export function build(THREE, opt = {}) {
  const lite = !!opt.lite;
  const W = 22, D = 16, HW = W / 2, HD = D / 2, WH = 3.2;
  const g = new THREE.Group(); g.name = 'ic-banka'; g.visible = false;
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  let seed = 4471; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // ---------- dokular ----------
  const mermer = cv(1024, 1024, (x, w, h) => {
    const s = w / 8;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const k = (i + j) % 2; x.fillStyle = k ? '#e9e4da' : '#2d3035'; x.fillRect(i * s, j * s, s, s);
      x.strokeStyle = k ? 'rgba(140,130,115,.35)' : 'rgba(200,200,205,.18)'; x.lineWidth = 1.2;
      for (let n = 0; n < 5; n++) { x.beginPath(); let px = i * s + rnd() * s, py = j * s + rnd() * s; x.moveTo(px, py); for (let q = 0; q < 6; q++) { px += (rnd() - .5) * s * .5; py += (rnd() - .3) * s * .4; x.lineTo(px, py); } x.stroke(); }
    }
    x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, h); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(w, i * s); x.stroke(); }
  });
  mermer.wrapS = mermer.wrapT = THREE.RepeatWrapping; mermer.repeat.set(W / 8, D / 8);
  const duvarT = cv(512, 512, (x, w, h) => { x.fillStyle = '#d9d3c7'; x.fillRect(0, 0, w, h); for (let k = 0; k < 9000; k++) { const v = 200 + rnd() * 30 | 0; x.fillStyle = `rgba(${v},${v - 4},${v - 12},.35)`; x.fillRect(rnd() * w, rnd() * h, 2, 2); }
    x.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 0; k < 4; k++) x.fillRect(0, k * h / 4, w, 2); });
  duvarT.wrapS = duvarT.wrapT = THREE.RepeatWrapping; duvarT.repeat.set(4, 1);
  const ahsapT = cv(512, 128, (x, w, h) => { x.fillStyle = '#4a2c1a'; x.fillRect(0, 0, w, h); for (let k = 0; k < 90; k++) { x.strokeStyle = `rgba(${30 + rnd() * 40 | 0},${15 + rnd() * 20 | 0},8,.45)`; x.lineWidth = 1 + rnd() * 2; x.beginPath(); const y = rnd() * h; x.moveTo(0, y); x.bezierCurveTo(w * .3, y + (rnd() - .5) * 10, w * .7, y + (rnd() - .5) * 10, w, y + (rnd() - .5) * 6); x.stroke(); } });
  ahsapT.wrapS = ahsapT.wrapT = THREE.RepeatWrapping;
  const logo = cv(1024, 256, (x, w, h) => { x.fillStyle = '#0f3d63'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c9a54a'; x.lineWidth = 8; x.strokeRect(14, 14, w - 28, h - 28);
    x.fillStyle = '#c9a54a'; x.beginPath(); x.arc(150, h / 2, 62, 0, 7); x.fill(); x.fillStyle = '#0f3d63'; x.font = '900 86px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('P', 150, h / 2 + 4);
    x.fillStyle = '#f5f1e6'; x.font = '700 92px Georgia,serif'; x.textAlign = 'left'; x.fillText('PLAKA BANKASI', 240, h / 2 + 4); });
  const yazi = (t, bg = '#0f3d63', fg = '#f5f1e6', w = 512, h = 128) => cv(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = '700 ' + Math.round(h * .5) + 'px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2 + 2); });

  // ---------- malzemeler ----------
  const M = {
    zemin: new THREE.MeshPhysicalMaterial({ map: mermer, roughness: .18, metalness: 0, clearcoat: .6, clearcoatRoughness: .15 }),
    duvar: new THREE.MeshStandardMaterial({ map: duvarT, roughness: .85 }), supur: new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: .5 }),
    ahsap: new THREE.MeshStandardMaterial({ map: ahsapT, roughness: .42, metalness: .05 }), pirinc: new THREE.MeshStandardMaterial({ color: 0xc9a54a, metalness: .9, roughness: .28 }),
    cam: new THREE.MeshPhysicalMaterial({ color: 0xcfe0ea, roughness: .03, metalness: 0, transparent: true, opacity: .2, depthWrite: false }),
    celik: new THREE.MeshStandardMaterial({ color: 0x9ea4aa, metalness: .92, roughness: .22 }), koyuCelik: new THREE.MeshStandardMaterial({ color: 0x41464c, metalness: .85, roughness: .35 }),
    deri: new THREE.MeshStandardMaterial({ color: 0x1c2733, roughness: .55 }), lamba: new THREE.MeshBasicMaterial({ color: 0xfff3dc }),
    para: new THREE.MeshStandardMaterial({ color: 0x5f8f5a, roughness: .7 }), altin: new THREE.MeshStandardMaterial({ color: 0xe0b44a, metalness: 1, roughness: .2 }),
    ekran: new THREE.MeshBasicMaterial({ color: 0x9fd3ff }), dis: new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 1 }), saksi: new THREE.MeshStandardMaterial({ color: 0x8a6f55, roughness: .9 }),
    yaprak: new THREE.MeshStandardMaterial({ color: 0x2f5d2a, roughness: .85 }), kadife: new THREE.MeshStandardMaterial({ color: 0x7a1220, roughness: .9 }),
  };
  const add = (geo, m, x, y, z, ry = 0, sh = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = sh; o.receiveShadow = true; g.add(o); return o; };
  const kutu = (w, h, d, m, x, y0, z, ry = 0, sh = true) => add(new THREE.BoxGeometry(w, h, d), m, x, y0 + h / 2, z, ry, sh);

  // ---------- zemin, duvarlar ----------
  const dz = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), M.dis); dz.rotation.x = -Math.PI / 2; dz.position.y = -.02; g.add(dz);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), M.zemin); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  kutu(W, WH, .25, M.duvar, 0, 0, -HD - .12); kutu(.25, WH, D, M.duvar, -HW - .12, 0, 0); kutu(.25, WH, D, M.duvar, HW + .12, 0, 0);
  for (const s of [-1, 1]) kutu(HW - 1.6, WH, .25, M.duvar, s * (HW + 1.6) / 2, 0, HD + .12);
  kutu(3.2, WH - 2.5, .25, M.duvar, 0, 2.5, HD + .12);
  for (const [w, x, z, ry] of [[W, 0, -HD + .03, 0], [D, -HW + .03, 0, Math.PI / 2], [D, HW - .03, 0, Math.PI / 2]]) kutu(w, .14, .04, M.supur, x, 0, z, ry, false);
  // tavan lambaları (oyun kamerası yukarıdan baktığı için yalnız ince paneller)
  for (const x of [-7, 0, 7]) for (const z of [-4.5, 3]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .5), M.lamba); l.rotation.x = Math.PI / 2; l.position.set(x, WH - .02, z); g.add(l); }
  // logo duvarı (arka)
  const lg = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), new THREE.MeshBasicMaterial({ map: logo })); lg.position.set(-4.5, 2.35, -HD + .04); g.add(lg);

  // ---------- vezne bankosu: z = -1, x ∈ [-9, 4.5], üç vezne camlı bölme ----------
  const BZ = -1.2, BX0 = -9, BX1 = 4.6, BL = BX1 - BX0, BC = (BX0 + BX1) / 2;
  kutu(BL, 1.08, .75, M.ahsap, BC, 0, BZ); kutu(BL + .1, .06, .85, M.pirinc, BC, 1.08, BZ, 0, false); kutu(BL, .1, .78, M.supur, BC, 0, BZ, 0, false);
  kutu(BL, 1.35, .02, M.cam, BC, 1.14, BZ + .05, 0, false);
  const VX = [-6.6, -2.2, 2.2];
  for (const x of [BX0, ...VX.map(v => v + 2.2), BX1].slice(0, 5)) kutu(.06, 1.4, .1, M.pirinc, Math.min(BX1, x), 1.12, BZ + .05, 0, false);
  VX.forEach((x, i) => {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .26), new THREE.MeshBasicMaterial({ map: yazi('VEZNE ' + (i + 1)) })); t.position.set(x, 2.65, BZ + .06); g.add(t);
    kutu(.5, .32, .05, M.koyuCelik, x + .45, 1.14, BZ - .25, 0, false); const e = new THREE.Mesh(new THREE.PlaneGeometry(.44, .26), M.ekran); e.position.set(x + .45, 1.3, BZ - .22); e.rotation.y = Math.PI; g.add(e);
    kutu(.6, .5, .6, M.deri, x, 0, BZ - 1.1); kutu(.6, .6, .1, M.deri, x, .5, BZ - 1.4);
  });
  // kapılı geçit (sağ uçta): x 4.6..6.2 açık, sonra arka bölme duvarı
  kutu(4.6, WH, .2, M.duvar, HW - 2.3 + .0, 0, BZ - .1);
  // ---------- kasa dairesi: arka sağ köşe ----------
  const KX = 7.5, KZ = -6.2;
  kutu(.3, WH, 3.4, M.koyuCelik, 4.3, 0, -HD + 1.7);
  const kapiHalka = new THREE.Mesh(new THREE.TorusGeometry(1.25, .14, 10, 36), M.celik); kapiHalka.position.set(KX - 1.5, 1.35, -HD + 3.42); g.add(kapiHalka);
  const mente = new THREE.Group(); mente.position.set(KX - 2.75, 0, -HD + 3.42); g.add(mente);
  const kapi = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, .45, 36).rotateX(Math.PI / 2), M.celik); kapi.position.set(1.25, 1.35, .22); kapi.castShadow = true; mente.add(kapi);
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, kol = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .7, 8), M.pirinc); kol.position.set(1.25 + Math.cos(a) * .35, 1.35 + Math.sin(a) * .35, .5); kol.rotation.z = a + Math.PI / 2; mente.add(kol); }
  const gob = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .2, 12).rotateX(Math.PI / 2), M.pirinc); gob.position.set(1.25, 1.35, .5); mente.add(gob);
  kutu(4.5, WH, .3, M.koyuCelik, KX + 1.3, 0, -HD + 3.42); kutu(1.3, WH, .3, M.koyuCelik, KX - 3.4, 0, -HD + 3.42);
  // kasanın içi: raflarda para desteleri ve külçeler
  for (const z of [-HD + .5]) for (let r = 0; r < 3; r++) { kutu(6.2, .05, .7, M.koyuCelik, KX, .5 + r * .75, z + .3, 0, false);
    for (let k = 0; k < (lite ? 6 : 14); k++) kutu(.32, .14, .2, rnd() < .25 ? M.altin : M.para, KX - 2.8 + k * .42 + rnd() * .05, .55 + r * .75, z + .3 + (rnd() - .5) * .2, rnd() * .2, false); }
  for (let k = 0; k < 4; k++) kutu(.55, .8, .45, M.koyuCelik, KX - 2.2 + k * 1.4, 0, -HD + 2.1);

  // ---------- müşteri salonu: bekleme koltukları, sıra direkleri, masa, ATM, saksılar ----------
  for (let k = 0; k < 4; k++) { kutu(.62, .45, .6, M.deri, -9.2, 0, 2 + k * .75); kutu(.12, .5, .6, M.deri, -9.55, .45, 2 + k * .75); }
  kutu(1.4, .05, .7, M.pirinc, -7.6, .45, 3.1); for (const s of [-1, 1]) kutu(.05, .45, .05, M.pirinc, -7.6 + s * .6, 0, 3.1, 0, false);
  for (let k = 0; k < 5; k++) { add(new THREE.CylinderGeometry(.05, .05, .95, 10), M.pirinc, -4 + k * 1.6, .48, 1.2); add(new THREE.CylinderGeometry(.18, .2, .05, 16), M.pirinc, -4 + k * 1.6, .025, 1.2); if (k < 4) { const ip = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.6, 8), M.kadife); ip.rotation.z = Math.PI / 2; ip.position.set(-3.2 + k * 1.6, .82, 1.2); g.add(ip); } }
  // ATM (giriş solunda)
  kutu(.9, 1.7, .55, M.koyuCelik, -7.5, 0, HD - .35); const atm = new THREE.Mesh(new THREE.PlaneGeometry(.5, .38), M.ekran); atm.position.set(-7.5, 1.35, HD - .63); atm.rotation.y = Math.PI; g.add(atm);
  // danışma masası
  kutu(2.2, .78, .8, M.ahsap, 7.5, 0, 3.2); kutu(2.3, .05, .9, M.pirinc, 7.5, .78, 3.2, 0, false);
  for (const [x, z] of [[-2.6, HD - .7], [2.6, HD - .7], [HW - .7, -.2], [-HW + .7, -2.6]]) { add(new THREE.CylinderGeometry(.32, .26, .6, 14), M.saksi, x, .3, z); for (let k = 0; k < 6; k++) { const y = new THREE.Mesh(new THREE.SphereGeometry(.28, 8, 6), M.yaprak); y.position.set(x + (rnd() - .5) * .35, .85 + rnd() * .5, z + (rnd() - .5) * .35); y.scale.y = 1.4; g.add(y); } }

  // ---------- insanlar ----------
  const NPC = {};
  if (opt.person) {
    VX.forEach((x, i) => { const p = opt.person(0x1f2f45, 0x22262e, [0xe0ac69, 0xc68642, 0xf1c27d][i], { hair: [0x2b1b12, 0x6b4423, 0x111111][i] }); p.position.set(x, 0, BZ - .95); p.rotation.y = Math.PI / 2; g.add(p); NPC['v' + i] = p; });
    const bek = opt.person(0x111827, 0x111827, 0xc68642, { cap: 0x111827 }); bek.position.set(2.8, 0, HD - 1.4); bek.rotation.y = Math.PI / 2; g.add(bek); NPC.bek = bek;
    const m1 = opt.person(0x7b4f2c, 0x34495e, 0xf0c8a0, { hair: 0x6b4423 }); m1.position.set(-2.2, 0, .4); m1.rotation.y = -Math.PI / 2; g.add(m1); NPC.m1 = m1;
  }

  // ---------- çarpışma ----------
  const Wc = [
    { x0: -HW - .3, x1: HW + .3, z0: -HD - .3, z1: -HD }, { x0: -HW - .3, x1: -HW, z0: -HD, z1: HD + .3 }, { x0: HW, x1: HW + .3, z0: -HD, z1: HD + .3 },
    { x0: -HW, x1: -1.6, z0: HD, z1: HD + .3 }, { x0: 1.6, x1: HW, z0: HD, z1: HD + .3 },
    { x0: BX0, x1: BX1, z0: BZ - .4, z1: BZ + .4 }, { x0: 6.2, x1: HW, z0: BZ - .25, z1: BZ + .05 },
    { x0: -HW, x1: BX0, z0: BZ - .25, z1: BZ + .05 },
    { x0: 4.15, x1: 4.45, z0: -HD, z1: -HD + 3.4 }, { x0: KX - 4.05, x1: KX - 2.75, z0: -HD + 3.27, z1: -HD + 3.57 }, { x0: KX - .95, x1: HW, z0: -HD + 3.27, z1: -HD + 3.57 },
    { x0: -9.6, x1: -8.8, z0: 1.6, z1: 4.6 }, { x0: -8.3, x1: -6.9, z0: 2.7, z1: 3.5 }, { x0: -8, x1: -7, z0: HD - .65, z1: HD }, { x0: 6.3, x1: 8.7, z0: 2.7, z1: 3.7 },
    { x0: -4.1, x1: 2.5, z0: 1.12, z1: 1.28 },
  ];

  const acts = [
    { x: -2.2, z: BZ + 1.0, r: 1.3, label: 'SOY · silahı veznedara doğrult', etki: { soygun: 'banka' } },
    { x: KX - 1.5, z: -HD + 4.4, r: 1.5, label: 'KASAYI BOŞALT', etki: { soygun: 'kasa' } },
    { x: -7.5, z: HD - 1.1, r: 1.1, label: 'ATM · bakiyeye bak', etki: { sure: 1.5, poz: 'ayakta', yuz: Math.PI / 2, mesaj: 'Hesabın güvende' } },
    { x: 2.2, z: BZ + 1.0, r: 1.1, label: 'VEZNE · hesap aç', etki: { sure: 2.5, poz: 'ayakta', yuz: Math.PI / 2, mesaj: 'Hesabın açıldı, kartın yolda' } },
  ];
  const cams = [
    { ad: 'Güvenlik kamerası · salon', pos: [HW - .6, 2.9, HD - .6], look: [-3, .8, -1] },
    { ad: 'Güvenlik kamerası · vezne', pos: [-HW + .6, 2.9, -HD + 3.5], look: [2, .9, 1] },
    { ad: 'Güvenlik kamerası · kasa', pos: [4.8, 2.9, -2], look: [KX - 1.5, 1, -HD + 2] },
  ];
  let ac = 0, acHedef = 0;
  function update(dt, t) {
    ac += (acHedef - ac) * Math.min(1, dt * 1.2); mente.rotation.y = -ac * 1.7;
    if (NPC.m1 && NPC.m1.userData.arms) NPC.m1.userData.arms[1].rotation.z = .3 + Math.sin(t * 1.3) * .2;
  }
  const modeller = [{ ad: 'wall_clock', x: 3.5, y: 2.6, z: -HD + .06, s: 1.6 }, { ad: 'metal_trash_can', x: HW - .6, z: HD - .5 }];
  return { g, W: Wc, entry: { x: 0, z: HD - 1.6 }, exitZ: HD - .3, acts, cams, update, modeller, kasiyer: NPC.v1, bekci: NPC.bek, kasaAc: v => { acHedef = v ? 1 : 0; } };
}
