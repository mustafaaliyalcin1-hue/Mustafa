// ============================================================
//  Tepetaklak · Voltra R tavan TARETİ (uzaktan kumandalı silah istasyonu, özgün tasarım)
//
//  SÖZLEŞME (oyun kodu buna göre çalışır, değiştirme):
//    export const meta = { ad: 'Taret', uzunluk: <m> };
//    export default function build(THREE, K, opt = {}) → { object, yaw, pitch, spin, mz: { minigun, laser, rpg }, muzzle }
//  - object: kök Group, orijin = tavana oturan taban merkezi (y=0 taban altı). Taban halkası yarıçapı ≤ 0.42 m.
//  - yaw: object içinde Group (y≈0.3), oyun yaw.rotation.y ile döndürür; sıfırda silahlar +X'e bakar.
//  - pitch: yaw içinde Group (0.1, 0.04, 0), oyun pitch.rotation.z ile −0.35..0.9 rad kaldırır (pozitif = namlu yukarı).
//  - spin: pitch içinde Group (x=0.3), döner namlu demeti; ekseni pitch yerel X ekseni (y=0, z=0). Oyun spin.rotation.x.
//  - mz: pitch YEREL uzayında namlu ağzı (minigun), lazer merceği (laser), roket kapsülü ön yüzü (rpg). muzzle = mz.minigun.
//  - Yalnız THREE ve K; import yok, yazı/logo yok.
// ============================================================
export const meta = { ad: 'Taret', uzunluk: 1.0 };

export default function build(THREE, K, opt = {}) {
  const PI = Math.PI, TAU = PI * 2, V3 = THREE.Vector3;

  // ---------- düğüm ağacı ----------
  const object = new THREE.Group(); object.name = 'Taret';
  const yaw = new THREE.Group(); yaw.name = 'TaretYaw'; yaw.position.set(0, 0.3, 0); object.add(yaw);
  const pitch = new THREE.Group(); pitch.name = 'TaretPitch'; pitch.position.set(0.1, 0.04, 0); yaw.add(pitch);
  const spin = new THREE.Group(); spin.name = 'TaretSpin'; spin.position.set(0.3, 0, 0); pitch.add(spin);

  // ---------- malzemeler ----------
  // Askerî koyu gri boya: haki boyanın aşınma/metal haritaları korunur, renk gri yapılır.
  // Askerî koyu gri boyalı çelik: parkerize dokusunun çizik/pürüz haritaları korunur, metal azaltılır (mat boya).
  const armor = K.mat.parkerized.clone(); armor.name = 'ZirhGri'; armor.color = new THREE.Color(0x50555b); armor.metalness = .32; armor.normalScale = new THREE.Vector2(.35, .35);
  const armorDark = armor.clone(); armorDark.name = 'ZirhKoyu'; armorDark.color = new THREE.Color(0x33363a); armorDark.metalness = .45;
  const pod = K.mat.oliveDrab;
  const park = K.mat.parkerized, anod = K.mat.anodized, steel = K.mat.steel, blued = K.mat.blued, rub = K.mat.rubber;
  const lens = K.mat.lens, red = K.mat.redGlass, bore = K.mat.bore;
  const tubeIn = new THREE.MeshStandardMaterial({ name: 'TupIci', color: 0x0b0c0d, roughness: .9, metalness: 0, side: THREE.DoubleSide });
  const thermal = new THREE.MeshPhysicalMaterial({ name: 'TermalCam', color: 0x1a1612, metalness: .6, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, iridescence: .6, iridescenceThicknessRange: [400, 800] });

  // ---------- yardımcılar ----------
  const _o = new THREE.Object3D();
  const T = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, ord = 'XYZ') => { _o.position.set(x, y, z); _o.rotation.set(rx, ry, rz, ord); _o.scale.set(1, 1, 1); _o.updateMatrix(); g.applyMatrix4(_o.matrix); return g; };
  const bins = new Map(); // parent → Map(mat → [geo])
  const put = (parent, mat, ...geos) => { if (!bins.has(parent)) bins.set(parent, new Map()); const m = bins.get(parent); if (!m.has(mat)) m.set(mat, []); m.get(mat).push(...geos); };
  const merge = (gs) => {
    const list = gs.map(g => g.index ? g.toNonIndexed() : g);
    let n = 0; for (const g of list) n += g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
    for (const g of list) {
      const c = g.attributes.position.count;
      P.set(g.attributes.position.array, o * 3);
      if (g.attributes.normal) N.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2);
      o += c;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    return out;
  };
  // Keskin köşeli torna profili (her ara noktayı çiftler → sert kenar)
  const hard = pts => { const o = []; pts.forEach((p, i) => { o.push(p); if (i > 0 && i < pts.length - 1) o.push([p[0] + 1e-6, p[1]]); }); return o; };
  const latheX = (pts, seg = 24, sharp = true) => K.lathe(sharp ? hard(pts) : pts, seg);
  const latheY = (pts, seg = 24, sharp = true) => latheX(pts, seg, sharp).rotateZ(PI / 2);   // eksen +Y
  const latheZ = (pts, seg = 24, sharp = true) => latheX(pts, seg, sharp).rotateY(-PI / 2);  // eksen +Z
  const _q = new THREE.Quaternion(), _up = new V3(0, 1, 0), _m = new THREE.Matrix4();
  // Altıgen cıvata + pul; n = yüzey normali
  const bolt = (x, y, z, n, r = .0055) => {
    n = new V3(...n).normalize(); _q.setFromUnitVectors(_up, n);
    const h = new THREE.CylinderGeometry(r * .92, r, r * .9, 6, 1).translate(0, r * .45 + .0012, 0);
    const w = new THREE.CylinderGeometry(r * 1.45, r * 1.45, .0012, 8, 1, true).translate(0, .0006, 0);
    const wt = new THREE.CircleGeometry(r * 1.45, 8).rotateX(-PI / 2).translate(0, .0012, 0);
    _m.compose(new V3(x, y, z), _q, new V3(1, 1, 1));
    return [h.applyMatrix4(_m), w.applyMatrix4(_m), wt.applyMatrix4(_m)];
  };
  // Hafif ekstrüzyon (az eğri/pah bölümü): üçgen bütçesi için K.shapeGeo/K.rbox'un yerine
  const sgeo = (shape, depth, bevel = .002, bseg = 1, cseg = 4) => {
    const b = Math.min(bevel, depth * .45);
    const g = new THREE.ExtrudeGeometry(shape, { depth: depth - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: bseg, curveSegments: cseg });
    g.translate(0, 0, -(depth - b * 2) / 2); g.computeVertexNormals(); K.uv10(g); return g;
  };
  const rbox = (w, h, d, r = .003, bseg = 1) => {
    r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return sgeo(s, d, Math.min(r, d * .4), bseg, 2);
  };
  const prof = (pts, depth, bevel = .002, bseg = 2) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return sgeo(s, depth, bevel, bseg, 1); };
  const disc = (r, seg = 20) => new THREE.CircleGeometry(r, seg).rotateY(PI / 2); // +X'e bakan disk

  // ============================================================
  //  TABAN (object): flanş, cıvata çemberi, döner yatak (slewing ring)
  // ============================================================
  put(object, armorDark, latheY([[0, .0], [0, .405], [.006, .414], [.026, .414], [.034, .404], [.04, .37], [.046, .352], [.046, .0]], 48));
  put(object, park, latheY([[.046, .0], [.046, .345], [.052, .342], [.074, .342], [.076, .336], [.08, .336], [.082, .342], [.1, .342], [.106, .336], [.106, .0]], 48));
  // dişli çember (yatak dış dişlisi) – ince oluklu halka
  {
    const g = []; const nT = 110;
    for (let i = 0; i < nT; i++) { const a = i / nT * TAU; g.push(prof([[-.004, 0], [.004, 0], [.0025, .006], [-.0025, .006]], .018, 0).rotateX(PI / 2).rotateY(PI / 2).translate(.341, .063, 0).rotateY(-a)); }
    put(object, park, ...g);
  }
  put(object, rub, latheY([[.1, .325], [.1, .338], [.11, .338], [.11, .325]], 48));
  {
    const g = []; for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * TAU; g.push(...bolt(Math.cos(a) * .385, .036, Math.sin(a) * .385, [0, 1, 0], .0065)); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.push(...bolt(Math.cos(a) * .328, .106, Math.sin(a) * .328, [0, 1, 0], .0045)); }
    put(object, steel, ...g);
  }
  // arka kablo bağlantı kutusu + kablo
  put(object, armorDark, T(rbox(.07, .05, .1, .008), -.355, .06, 0));
  put(object, steel, T(K.tube(.012, .03, 14), -.395, .065, .02), T(K.tube(.012, .03, 14), -.395, .065, -.025));
  put(object, rub, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(-.405, .065, .02), new V3(-.418, .05, .03), new V3(-.405, .03, .07), new V3(-.37, .02, .12)]), 10, .007, 8));

  // ============================================================
  //  YAW: döner tabla, zırhlı gövde, yanak (çatal), arka elektronik, sis atıcılar
  // ============================================================
  put(yaw, armorDark, latheY([[-.194, .0], [-.194, .318], [-.19, .325], [-.18, .325], [-.176, .318], [-.176, .0]], 48));
  // gövde: üstten bakışta pahlı sekizgen, dikey ekstrüzyon
  {
    const s = new THREE.Shape(), P = [[.25, .11], [.16, .245], [-.27, .245], [-.34, .17], [-.34, -.17], [-.27, -.245], [.16, -.245], [.25, -.11]];
    P.forEach(([x, z], i) => i ? s.lineTo(x, z) : s.moveTo(x, z)); s.closePath();
    put(yaw, armor, sgeo(s, .1, .014, 2).rotateX(-PI / 2).translate(0, -.126, 0));
    // üst güverte (içe çekik ikinci kat)
    const s2 = new THREE.Shape(), P2 = [[.2, .09], [.13, .2], [-.25, .2], [-.3, .15], [-.3, -.15], [-.25, -.2], [.13, -.2], [.2, -.09]];
    P2.forEach(([x, z], i) => i ? s2.lineTo(x, z) : s2.moveTo(x, z)); s2.closePath();
    put(yaw, armorDark, sgeo(s2, .014, .004, 1).rotateX(-PI / 2).translate(0, -.07, 0));
    // eğimli ön zırh (glacis) ve yan etekler
    put(yaw, armor, T(prof([[0, 0], [.2, 0], [.19, .012], [.01, .012]], .17, .004), .245, -.16, 0, PI / 2 - .2, PI / 2, 0));
    for (const sg of [1, -1]) {
      put(yaw, armor, T(rbox(.4, .078, .012, .006), -.06, -.13, sg * .262, -sg * .3, 0, 0));
      const g = []; for (const x of [-.22, -.12, -.02, .08]) for (const y of [.022, -.022]) g.push(...bolt(x + .06, y, sg * .006, [0, 0, sg]));
      put(yaw, steel, ...g.map(b => T(b, -.06, -.13, sg * .262, -sg * .3, 0, 0)));
    }
    // güverte cıvataları
    const g = []; for (const [x, z] of [[.15, .17], [.15, -.17], [-.22, .17], [-.22, -.17], [-.27, .1], [-.27, -.1], [.17, .05], [.17, -.05]]) g.push(...bolt(x, -.063, z, [0, 1, 0]));
    put(yaw, steel, ...g);
  }
  // yanaklar (çatal kolları): mil yatağının etrafında yuvarlak, arkaya eğimli
  for (const sg of [1, -1]) {
    const s = new THREE.Shape(); s.moveTo(-.16, -.075); s.lineTo(.235, -.075); s.lineTo(.196, -.005);
    s.absarc(.1, .04, .1, -.44, PI * .9, false); s.lineTo(-.16, -.025); s.closePath();
    const hole = new THREE.Path(); hole.absarc(-.08, -.04, .018, 0, TAU, true); s.holes.push(hole);
    put(yaw, armor, sgeo(s, .045, .008, 2, 6).translate(0, 0, sg * .2225));
    // mil yatak kapağı
    if (sg > 0) put(yaw, park, latheZ([[0, .0], [0, .068], [.008, .068], [.012, .06], [.016, .06], [.02, .045], [.024, .03], [.024, .0]], 32).translate(.1, .04, .245));
    const g = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.push(...bolt(.1 + Math.cos(a) * .052, .04 + Math.sin(a) * .052, sg * .254, [0, 0, sg], .0045)); }
    for (const [x, y] of [[-.13, -.06], [.2, -.06], [.04, -.06]]) g.push(...bolt(x, y, sg * .2475, [0, 0, sg], .005));
    put(yaw, steel, ...g);
  }
  // sol yatak kapağı (aynalı)
  put(yaw, park, latheZ([[0, .0], [0, .068], [.008, .068], [.012, .06], [.016, .06], [.02, .045], [.024, .03], [.024, .0]], 32).rotateY(PI).translate(.1, .04, -.245));
  // arka elektronik kutusu: soğutma kanatçıkları, konnektörler, tutamak
  {
    const s = [[-.33, -.07], [-.16, -.07], [-.15, .0], [-.175, .05], [-.31, .05], [-.335, .02]];
    put(yaw, armor, prof(s, .25, .008));
    const fin = []; for (let i = 0; i < 9; i++) fin.push(T(rbox(.11, .016, .004, .0015), -.245, .057, -.1 + i * .025));
    put(yaw, armorDark, ...fin);
    put(yaw, steel, T(K.tube(.011, .02, 14), -.34, -.03, .06, 0, 0, 0), T(K.tube(.011, .02, 14), -.34, -.03, -.06), T(K.tube(.008, .02, 12), -.34, -.03, 0));
    put(yaw, rub, T(K.tube(.013, .012, 14), -.352, -.03, .06), T(K.tube(.013, .012, 14), -.352, -.03, -.06));
    const h = new THREE.TorusGeometry(.03, .005, 8, 16, PI); put(yaw, steel, T(h, -.335, .0, 0, 0, PI / 2, PI / 2));
    const g = []; for (const [x, z] of [[-.31, .11], [-.31, -.11], [-.19, .11], [-.19, -.11]]) g.push(...bolt(x, .045, z, [0, 1, 0], .0045));
    put(yaw, steel, ...g);
    // anten ve GPS puck
    put(yaw, park, T(K.tube(.01, .025, 12), -.29, .065, -.09, 0, 0, PI / 2));
    put(yaw, rub, T(new THREE.CylinderGeometry(.0035, .005, .26, 8), -.29, .2, -.09), T(new THREE.CylinderGeometry(.0065, .0065, .03, 10), -.29, .09, -.09));
    put(yaw, armorDark, latheY([[0, 0], [0, .03], [.008, .028], [.014, .016], [.016, 0]], 20, false).translate(-.29, .05, .09));
  }
  // sis bombası atıcıları (her yanda 3 tüp, dışa-yukarı)
  for (const sg of [1, -1]) {
    put(yaw, armorDark, T(rbox(.12, .03, .05, .006), -.2, -.05, sg * .195));
    const g = [], c = [];
    for (let i = 0; i < 3; i++) {
      const tg = K.tube(.019, .09, 14, .016); const cap = disc(.016, 12).translate(.03, 0, 0);
      const ry = sg * (-1.2 + i * .25), rz = .55;
      _o.position.set(-.235 + i * .035, -.02, sg * .205); _o.rotation.set(0, ry, rz, 'YZX'); _o.updateMatrix();
      g.push(tg.applyMatrix4(_o.matrix)); c.push(cap.applyMatrix4(_o.matrix));
    }
    _o.rotation.order = 'XYZ';
    put(yaw, park, ...g); put(yaw, bore, ...c);
  }

  // ============================================================
  //  PITCH: muylu mili, beşik (silah kızağı), mühimmat kutusu + besleme kanalı,
  //         ateş kontrol kutusu, nişan/sensör kafası, lazer ve roket kapsülü
  // ============================================================
  put(pitch, steel, T(K.tube(.026, .56, 24), 0, 0, .01, 0, PI / 2, 0));
  // beşik yan plakaları
  const crad = [[-.1, .07], [.12, .08], [.2, .062], [.225, .035], [.225, -.04], [.15, -.078], [-.04, -.088], [-.098, -.05]];
  for (const sg of [1, -1]) {
    put(pitch, armor, prof(crad, .016, .004).translate(0, 0, sg * .088));
    const g = []; for (const [x, y] of [[-.07, .045], [.08, .055], [.18, .03], [.18, -.035], [.05, -.065], [-.06, -.055]]) g.push(...bolt(x, y, sg * .096, [0, 0, sg], .0042));
    put(pitch, steel, ...g);
    put(pitch, park, latheZ([[0, 0], [0, .04], [.006, .04], [.01, .032], [.01, 0]], 24).translate(0, 0, sg > 0 ? .096 : -.106));
  }
  // beşik üst kapağı (eğimli) ve alt plaka
  put(pitch, armorDark, prof([[-.1, .068], [.12, .078], [.2, .06], [.2, .07], [.12, .088], [-.1, .078]], .19, .003));
  put(pitch, armorDark, prof([[-.03, -.09], [.14, -.08], [.14, -.07], [-.03, -.08]], .19, .003));
  // minigun gövdesi (dönmeyen kısım): yuvarlak alıcı, ön yaka
  put(pitch, anod, latheX([[-.085, 0], [-.085, .028], [-.08, .04], [-.07, .05], [.1, .052], [.105, .058], [.17, .058], [.175, .062], [.205, .062], [.21, .056], [.21, .0]], 28));
  // tahrik motoru (alıcının altında, sol)
  put(pitch, park, latheX([[-.04, 0], [-.04, .02], [-.035, .026], [.06, .026], [.065, .02], [.065, 0]], 18).translate(0, -.04, -.045));
  // --- mühimmat kutusu (+Z): kapak sırtı, kaburgalar, mandal, tutamak
  {
    const bx = .01, by = -.012, bz = .148;
    put(pitch, armor, T(rbox(.2, .134, .086, .014), bx, by, bz));
    put(pitch, armorDark, T(rbox(.206, .014, .092, .006), bx, .058, bz));
    const rib = []; for (const x of [-.06, .01, .08]) rib.push(T(rbox(.012, .12, .006, .003), bx + x, by, bz + .044));
    put(pitch, armorDark, ...rib);
    put(pitch, steel, T(rbox(.022, .018, .006, .002), bx + .095, .04, bz + .046), T(new THREE.TorusGeometry(.022, .0035, 8, 14, PI), bx + .03, .066, bz + .01, 0, 0, 0));
  }
  // --- besleme kanalı: mafsallı bağlantı halkaları (kutudan alıcıya kavisli)
  {
    const cv = new THREE.CatmullRomCurve3([new V3(-.055, .062, .15), new V3(-.055, .092, .14), new V3(-.055, .108, .105), new V3(-.055, .1, .06), new V3(-.05, .088, .03)]);
    const n = 11, L = cv.getLength() / n, g = [], gb = [];
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, p = cv.getPointAt(t), d = cv.getTangentAt(t);
      _o.position.copy(p); _o.up.set(1, 0, 0); _o.lookAt(p.clone().add(d)); _o.updateMatrix();
      g.push(rbox(.022, .07, L * .82, .004, 1).applyMatrix4(_o.matrix));
      gb.push(new THREE.BoxGeometry(.014, .062, L).applyMatrix4(_o.matrix));
    }
    _o.up.set(0, 1, 0);
    put(pitch, park, ...g); put(pitch, rub, ...gb);
    put(pitch, armorDark, T(rbox(.06, .02, .05, .006), -.05, .086, .03));
  }
  // --- ateş kontrol kutusu (−Z): kanatçıklar, konnektörler
  {
    put(pitch, armor, T(rbox(.18, .12, .07, .012), .015, -.015, -.14));
    const fin = []; for (let i = 0; i < 7; i++) fin.push(T(rbox(.004, .09, .012, .0015), -.045 + i * .02, -.015, -.18));
    put(pitch, armorDark, ...fin);
    put(pitch, steel, T(K.tube(.009, .016, 12), -.08, .02, -.15), T(K.tube(.009, .016, 12), -.08, -.02, -.15));
  }
  // --- nişan / sensör kafası (gündüz kamerası, termal, lazer mesafe ölçer)
  {
    put(pitch, armorDark, T(rbox(.05, .03, .06, .006), .07, .095, 0));
    const s = [[-.02, .105], [.17, .105], [.205, .13], [.205, .19], [.175, .212], [.0, .212], [-.03, .185]];
    put(pitch, anod, prof(s, .15, .008));
    put(pitch, armorDark, prof([[.0, .212], [.2, .212], [.235, .205], [.235, .199], [.2, .204], [.0, .204]], .17, .003));
    // mercekler
    const hood = (r, x, y, z, glass) => {
      put(pitch, park, latheX([[0, r * .9], [0, r * 1.25], [.012, r * 1.25], [.016, r * 1.1], [.016, r * .95], [.004, r * .95]], 24).translate(x, y, z));
      put(pitch, glass, disc(r * .95, 24).translate(x + .006, y, z));
    };
    hood(.022, .205, .163, -.035, lens); hood(.021, .205, .163, .035, thermal); hood(.009, .205, .132, .0, lens);
    // yan kapak cıvataları
    const g = []; for (const sg of [1, -1]) for (const [x, y] of [[.02, .125], [.15, .125], [.02, .195], [.15, .195]]) g.push(...bolt(x, y, sg * .075, [0, 0, sg], .0038));
    put(pitch, steel, ...g);
    // silecek kolu
    put(pitch, rub, T(rbox(.004, .006, .06, .002), .218, .186, -.035));
  }
  // --- LAZER ünitesi (−Z, ekseni y=.12 z=−.32)
  {
    const ly = .12, lz = -.32, p = [[-.1, 0], [-.1, .03], [-.092, .046], [-.08, .052], [.02, .052]];
    for (let i = 0; i < 12; i++) { const x = .03 + i * .022; p.push([x, .052], [x, .066], [x + .007, .066], [x + .007, .052]); }
    p.push([.31, .052], [.31, .056], [.42, .056], [.445, .046], [.46, .046], [.46, .036], [.49, .036], [.49, .027], [.478, .024], [.478, 0]);
    put(pitch, anod, latheX(p, 24, false).translate(0, ly, lz));
    put(pitch, red, disc(.024, 24).translate(.4795, ly, lz));
    put(pitch, steel, latheX([[.488, .029], [.488, .034], [.492, .034], [.492, .029]], 28).translate(0, ly, lz));
    // kelepçe bantları ve üstte güç hücresi
    for (const x of [-.03, .37]) put(pitch, park, latheX([[x, .054], [x, .061], [x + .02, .061], [x + .02, .054]], 28).translate(0, ly, lz));
    put(pitch, armorDark, T(rbox(.12, .03, .05, .007), .38, ly + .07, lz));
    put(pitch, armorDark, T(rbox(.022, .03, .03, .004), .37, ly + .05, lz), T(rbox(.022, .03, .03, .004), .41, ly + .05, lz));
    // taşıma kolu: muylu ucundan lazerin altına
    const br = new THREE.Shape(); br.absarc(0, 0, .04, PI * .65, PI * 2.32, false); br.lineTo(.07, .07); br.lineTo(-.06, .07); br.closePath();
    put(pitch, armor, sgeo(br, .024, .005, 1, 5).translate(0, 0, -.27));
    put(pitch, park, latheZ([[0, 0], [0, .03], [.012, .03], [.016, .022], [.016, 0]], 20).rotateY(PI).translate(0, 0, -.282));
    const g = []; for (const [x, y] of [[-.04, .055], [.05, .055]]) g.push(...bolt(x, y, -.282, [0, 0, -1], .004));
    put(pitch, steel, ...g);
    // soğutma hortumları (ateş kontrol kutusundan)
    const h1 = new THREE.CatmullRomCurve3([new V3(-.06, .03, -.17), new V3(-.09, .09, -.21), new V3(-.13, .12, -.28), new V3(-.1, ly, lz + .015)]);
    const h2 = new THREE.CatmullRomCurve3([new V3(-.05, .0, -.17), new V3(-.1, .07, -.22), new V3(-.14, .1, -.3), new V3(-.1, ly - .015, lz - .01)]);
    put(pitch, rub, new THREE.TubeGeometry(h1, 16, .0065, 8), new THREE.TubeGeometry(h2, 16, .0055, 8));
  }
  // --- ROKET KAPSÜLÜ (+Z): 2×2 tüp, ön yüz merkezi (.4, .1, .36)
  {
    const cy = .1, cz = .36, W = .15, Hh = .15, r = .02, tr = .031, sp = .038, x0 = -.11, x1 = .4;
    const sh = new THREE.Shape(), w = W / 2, h = Hh / 2;
    sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.quadraticCurveTo(w, -h, w, -h + r); sh.lineTo(w, h - r); sh.quadraticCurveTo(w, h, w - r, h);
    sh.lineTo(-w + r, h); sh.quadraticCurveTo(-w, h, -w, h - r); sh.lineTo(-w, -h + r); sh.quadraticCurveTo(-w, -h, -w + r, -h);
    const TP = [[-sp, -sp], [sp, -sp], [sp, sp], [-sp, sp]];
    for (const [u, v] of TP) { const ho = new THREE.Path(); ho.absarc(u, v, tr + .006, 0, TAU, true); sh.holes.push(ho); }
    const L = x1 - x0;
    put(pitch, pod, sgeo(sh, L, .006, 1, 5).rotateY(PI / 2).translate((x0 + x1) / 2, cy, cz));
    // tüp içleri: koyu astar, geride roket burunları
    const inner = [], dark = [], nose = [], ring = [];
    for (const [u, v] of TP) {
      const z = cz - u, y = cy + v;
      inner.push(K.tube(tr + .001, L - .004, 20, tr - .0015).translate((x0 + x1) / 2 - .002, y, z));
      dark.push(disc(tr - .003, 16).translate(.24, y, z));
      nose.push(K.lathe([[.25, .026], [.28, .024], [.305, .017], [.32, .008], [.326, .0]], 16).translate(0, y, z));
      ring.push(latheX([[x1 - .004, tr - .0005], [x1 - .004, tr + .004], [x1 + .004, tr + .004], [x1 + .004, tr - .0005]], 20).translate(0, y, z));
    }
    put(pitch, tubeIn, ...inner); put(pitch, bore, ...dark); put(pitch, blued, ...nose); put(pitch, park, ...ring);
    // sarı tanıma bandı (roket gövdesinde, içeride görünür)
    const yel = new THREE.MeshStandardMaterial({ name: 'SariBant', color: 0x9a8a2a, roughness: .7, metalness: .1 });
    put(pitch, yel, ...TP.map(([u, v]) => K.tube(.0262, .012, 16).translate(.244, cy + v, cz - u)));
    // kuşak bantları
    const band = new THREE.Shape(), bw = w + .006, bh = h + .006;
    band.moveTo(-bw, -bh); band.lineTo(bw, -bh); band.lineTo(bw, bh); band.lineTo(-bw, bh); band.closePath();
    const bh2 = new THREE.Path(); bh2.moveTo(-w + .002, -h + .002); bh2.lineTo(-w + .002, h - .002); bh2.lineTo(w - .002, h - .002); bh2.lineTo(w - .002, -h + .002); bh2.closePath(); band.holes.push(bh2);
    for (const x of [.0, .29]) put(pitch, park, sgeo(band, .022, .002, 1, 1).rotateY(PI / 2).translate(x, cy, cz));
    const g = []; for (const x of [.0, .29]) for (const sg of [1, -1]) g.push(...bolt(x, cy + sg * (h + .006), cz + .045, [0, sg, 0], .004));
    put(pitch, steel, ...g);
    // arka kapak ve ateşleme kablosu
    put(pitch, armorDark, T(rbox(.012, Hh - .01, W - .01, .01), x0 - .004, cy, cz));
    put(pitch, steel, T(K.tube(.009, .016, 12), x0 - .016, cy + .03, cz));
    put(pitch, rub, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(x0 - .022, cy + .03, cz), new V3(-.15, .13, .3), new V3(-.12, .1, .22), new V3(-.07, .06, .19)]), 14, .0055, 8));
    // taşıma kolu
    const br = new THREE.Shape(); br.absarc(0, 0, .04, PI * .65, PI * 2.32, false); br.lineTo(.08, cy - h); br.lineTo(-.07, cy - h); br.closePath();
    put(pitch, armor, sgeo(br, .024, .005, 1, 5).translate(0, 0, .272));
    put(pitch, park, latheZ([[0, 0], [0, .03], [.012, .03], [.016, .022], [.016, 0]], 20).translate(0, 0, .284));
  }

  // ============================================================
  //  SPIN: 6 namlulu döner demet (eksen pitch X, spin.x = .3 → namlu ağzı pitch x = .9)
  // ============================================================
  {
    const RR = .031, nB = 6, a0 = PI / 6;
    const bar = [], caps = [], tips = [];
    for (let i = 0; i < nB; i++) {
      const a = a0 + i / nB * TAU, y = Math.cos(a) * RR, z = Math.sin(a) * RR;
      bar.push(latheX([[-.1, .0045], [-.1, .011], [.42, .011], [.425, .0098], [.555, .0098], [.56, .0118], [.6, .0118], [.6, .0045], [-.1, .0045]], 14).translate(0, y, z));
      caps.push(disc(.0046, 10).translate(.585, y, z));
      tips.push(latheX([[.556, .0119], [.566, .0124], [.594, .0124], [.6, .0121]], 14).translate(0, y, z));
    }
    put(spin, blued, ...bar); put(spin, bore, ...caps); put(spin, steel, ...tips);
    // kelepçe diskleri: namluları saran loblu plaka (delikli)
    const clamp = (rIn, rOut) => {
      const s = new THREE.Shape(), N = 48;
      for (let k = 0; k < N; k++) { const t = k / N * TAU, rr = rIn + (rOut - rIn) * Math.pow(Math.abs(Math.cos(3 * (t - a0))), .6); const px = Math.cos(t) * rr, py = Math.sin(t) * rr; k ? s.lineTo(px, py) : s.moveTo(px, py); }
      for (let i = 0; i < nB; i++) { const a = a0 + i / nB * TAU, h = new THREE.Path(); h.absarc(Math.cos(a) * RR, Math.sin(a) * RR, .0112, 0, TAU, true); s.holes.push(h); }
      const hc = new THREE.Path(); hc.absarc(0, 0, .009, 0, TAU, true); s.holes.push(hc);
      return s;
    };
    // şekil (u,v) → (y,z) eşlemesi: rotateY(π/2) sonrası u → −z; namlu açıları (y=cos, z=sin) ile uyum için aynala
    const clampGeo = (d, b) => { const g = sgeo(clamp(.03, .049), d, b, 1, 3); g.rotateZ(PI / 2); g.rotateY(PI / 2); return g; };
    put(spin, park, clampGeo(.024, .003).translate(.52, 0, 0), clampGeo(.018, .003).translate(.24, 0, 0));
    put(spin, steel, ...[.52, .24].flatMap(x => Array.from({ length: 6 }, (_, i) => { const a = a0 + (i + .5) / nB * TAU; return bolt(x + (x > .3 ? .013 : .01), Math.cos(a) * .024, Math.sin(a) * .024, [1, 0, 0], .0035); }).flat()));
    // döner gövde (rotor) ve merkez mili
    put(spin, anod, latheX([[-.1, .0], [-.1, .044], [-.094, .052], [-.02, .052], [-.012, .046], [-.004, .04], [.005, .03], [.005, 0]], 30));
    const fl = []; for (let i = 0; i < 6; i++) { const a = a0 + (i + .5) / nB * TAU; fl.push(T(rbox(.06, .006, .006, .002), -.055, Math.cos(a) * .052, Math.sin(a) * .052, a, 0, 0)); }
    put(spin, park, ...fl);
    put(spin, steel, K.tube(.0085, .56, 14).translate(.22, 0, 0), latheX([[.53, .0], [.53, .014], [.545, .011], [.55, .0]], 16));
  }

  // ---------- birleştir ve ekle ----------
  for (const [parent, mm] of bins) for (const [mat, gs] of mm) {
    const mesh = new THREE.Mesh(merge(gs), mat); mesh.name = (mat.name || 'parca') + '@' + parent.name; mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh);
  }
  K.finish(object, 'Taret');

  const mz = { minigun: new V3(.9, 0, 0), laser: new V3(.495, .12, -.32), rpg: new V3(.4, .1, .36) };
  return { object, yaw, pitch, spin, mz, muzzle: mz.minigun };
}
