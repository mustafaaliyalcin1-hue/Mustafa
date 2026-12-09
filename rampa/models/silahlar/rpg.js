// ============================================================
//  Tepetaklak · RPG (omuzdan atılan, tekrar doldurulabilir roketatar) — özgün prosedürel model
//  SÖZLEŞME: ortak.js başındaki gibi. RPG'ye özel: orijin = tüpün omza dayandığı nokta (ısı kalkanının arka ucu),
//  tüp ekseni üzerinde. +X roket yönü, +Y yukarı, +Z sağ. muzzle = tüpün ön ağzı, eject = null.
//  parts: { rocket (harp başlığı grubu; ateşte gizlenir), grip (tetik kabzası kavrama noktası, Vector3) }
//  Marka/model adı, logo, yazı yok.
// ============================================================
export const meta = { ad: 'RPG', uzunluk: 1.31 };

export default function build(THREE, K, opt = {}) {
  const root = new THREE.Group(); root.name = 'RPG';
  const M = K.mat, mesh = K.mesh;

  // ---------- yerel malzemeler (paylaşılanları bozmamak için klon) ----------
  const tubeMat = M.parkerized.clone(); tubeMat.color = new THREE.Color(0x2e3033); tubeMat.metalness = .75; tubeMat.roughness = 1.15;
  const darkIn = M.parkerized.clone(); darkIn.color = new THREE.Color(0x0b0b0c); darkIn.side = THREE.DoubleSide; darkIn.envMapIntensity = .35;
  // kızılımsı, yağ emmiş kayın: damarı tüp boyunca uzanan kendi dokusu (u = boy, v = çevre)
  const woodTex = (() => {
    const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }), img = g.createImageData(W, H), d = img.data;
    const h = c.cloneNode(); const gh = h.getContext('2d', { willReadFrequently: true }), ih = gh.createImageData(W, H), dh = ih.data;
    const A = [K.rnd() * 6, K.rnd() * 6, K.rnd() * 6], c1 = [112, 58, 34], c2 = [66, 32, 17];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H;
      const warp = Math.sin(u * 6.283 * 1.5 + A[0] + v * 3) * .012 + Math.sin(u * 6.283 * 4 + A[1] + v * 9) * .004 + Math.sin(v * 6.283 + A[2]) * .02;
      let ring = (v + warp) * 19; ring -= Math.floor(ring); ring = Math.pow(Math.abs(ring - .5) * 2, 3);
      const fib = (Math.sin(v * 1400 + Math.sin(u * 30) * 4) * .5 + .5) * .1;
      const t = Math.min(1, ring * .5 + fib + (K.rnd() - .5) * .08), i = (y * W + x) * 4;
      for (let k = 0; k < 3; k++) d[i + k] = c1[k] + (c2[k] - c1[k]) * t;
      d[i + 3] = 255; dh[i] = dh[i + 1] = dh[i + 2] = 200 - t * 120; dh[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    // el yıpranması: açık lekeler, kirli koyu lekeler
    for (let k = 0; k < 60; k++) { const l = K.rnd() > .5; g.fillStyle = l ? 'rgba(190,130,90,.06)' : 'rgba(20,10,5,.08)'; g.beginPath(); g.ellipse(K.rnd() * W, K.rnd() * H, 10 + K.rnd() * 40, 4 + K.rnd() * 12, 0, 0, 6.3); g.fill(); }
    gh.putImageData(ih, 0, 0);
    const t1 = new THREE.CanvasTexture(c); t1.colorSpace = THREE.SRGBColorSpace; t1.wrapS = t1.wrapT = THREE.RepeatWrapping; t1.anisotropy = 8;
    const t2 = new THREE.CanvasTexture(h); t2.wrapS = t2.wrapT = THREE.RepeatWrapping;
    return [t1, t2];
  })();
  const wood = new THREE.MeshStandardMaterial({ name: 'KalkanAhsap', map: woodTex[0], roughnessMap: woodTex[1], roughness: .85, metalness: 0, bumpMap: woodTex[1], bumpScale: .6, side: THREE.DoubleSide });
  // ahşap yarım kabukların UV'si: u = x boyunca, v = çevre (metre ölçekli)
  const woodUV = (g) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.atan2(-p.getY(i), p.getZ(i)); uv.setXY(i, p.getX(i) / .24, a * .035 / .11); } uv.needsUpdate = true; return g; };
  const bakelite = M.polymerSmooth.clone(); bakelite.color = new THREE.Color(0x3b2216); bakelite.roughness = .45;
  const bakeliteRough = M.polymer.clone(); bakeliteRough.color = new THREE.Color(0x40261a);
  const blued = M.blued.clone(); blued.color = new THREE.Color(0x3a3e44); blued.metalness = .7; blued.clearcoat = .15;
  const steel = M.steel, od = M.oliveDrab, anod = M.anodized, rub = M.rubber;
  const blackPaint = new THREE.MeshStandardMaterial({ name: 'SiyahBant', color: 0x121212, roughness: .7, metalness: .1 });

  // X ekseni etrafında kısmi torna (phi: 0 → +Z, π/2 → −Y)
  const latheP = (pts, seg, phiStart, phiLen) => {
    const v = pts.map(([x, r]) => new THREE.Vector2(Math.max(r, 1e-5), x));
    const g = new THREE.LatheGeometry(v, seg, phiStart, phiLen); g.rotateZ(-Math.PI / 2); g.computeVertexNormals(); return g;
  };
  // Kesik koni/halka (X boyunca), içi dolu
  const ring = (x0, x1, r, ch = .0012, seg = 32) => K.lathe([[x0, 0], [x0, r - ch], [x0 + ch, r], [x1 - ch, r], [x1, r - ch], [x1, 0]], seg);
  // Z'ye bakan profil
  const prof = (pts, d, b = .0015) => K.profile(pts, d, b);
  // köşeleri yumuşatılmış profil (kapalı Catmull-Rom eğrisi) — kabzalar için
  const smooth = (pts, n = 72) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal').getSpacedPoints(n).slice(0, -1).map(v => [v.x, v.y]);

  // ---------- ÖLÇÜLER ----------
  const R = .0212;          // tüp dış yarıçapı (~42 mm)
  const RB = .0195;         // iç çap (40 mm)
  const XM = .62;           // namlu ağzı
  const XR = -.335;         // arka huni ucu

  // ---------- FIRLATMA TÜPÜ (tek torna: ağız bileziği → tüp → hazne şişkinliği → arka tüp → huni) ----------
  const tubeOuter = [
    [XM, RB + .0006], [XM, R + .0018], [XM - .003, R + .0026], [XM - .018, R + .0026], [XM - .021, R + .0008], [XM - .024, R],
    [.36, R], [.345, R + .0012], [.335, R + .0012], [.33, R],
    [.20, R], [.17, R + .0055], [.03, R + .0065], [-.01, R + .004], [-.03, R + .0008],
    [-.14, R + .0008], [-.145, R + .0035], [-.165, R + .0035], [-.17, R + .0012],
    [-.205, R + .0015], [-.25, R + .006], [-.295, R + .014], [-.322, R + .021], [XR + .004, R + .0245], [XR, R + .0245], [XR, R + .0225],
  ];
  // iç yüz (koyu): huniden ağza dönüş
  const tubeInner = [
    [XR + .0005, R + .022], [-.30, R + .0125], [-.255, R + .0035], [-.21, RB - .0005], [XM, RB],
  ];
  mesh(K.lathe(tubeOuter.slice().reverse(), 40), tubeMat, 0, 0, 0, root).name = 'tup';
  mesh(K.lathe(tubeInner, 40), darkIn, 0, 0, 0, root).name = 'tupIc';
  // ağız içinde koyu derinlik
  const mzCap = K.boreCap(RB); mzCap.position.set(XM - .08, 0, 0); root.add(mzCap);
  // huni dudağına kaynak dikişi
  mesh(new THREE.TorusGeometry(R + .0235, .0011, 6, 40).rotateY(Math.PI / 2), steel, XR + .002, 0, 0, root);

  // ---------- ISI KALKANI (iki yarım kavisli ahşap plaka) ----------
  const W0 = .002, W1 = .232, RW = .0345, RWi = R + .0068;
  const woodProf = [
    [W0, RWi], [W0, RW - .007], [W0 + .006, RW - .0015], [W0 + .018, RW], [.06, RW + .0012], [.12, RW + .0016], [.18, RW + .0008],
    [W1 - .016, RW - .0005], [W1 - .005, RW - .004], [W1, RW - .009], [W1, RWi], [W0 + .0002, RWi],
  ];
  const gap = .028; // üst/alt birleşim aralığı (radyan)
  for (const [nm, ps] of [['kalkanSag', -Math.PI / 2 + gap], ['kalkanSol', Math.PI / 2 + gap]])
    mesh(woodUV(latheP(woodProf, 22, ps, Math.PI - gap * 2)), wood, 0, 0, 0, root).name = nm;
  // kelepçe bantları + sıkma kulakları
  for (const bx of [.024, .115, .205]) {
    const rb = RW + .0012 + (bx === .115 ? .0004 : 0);
    mesh(K.lathe([[bx - .006, rb - .0012], [bx - .006, rb + .0005], [bx - .005, rb + .0013], [bx + .005, rb + .0013], [bx + .006, rb + .0005], [bx + .006, rb - .0012]], 40), blued, 0, 0, 0, root);
    // altta kulak + cıvata
    const lug = mesh(K.rbox(.012, .008, .011, .0015), blued, bx, -rb - .003, 0, root);
    const bolt = mesh(new THREE.CylinderGeometry(.0022, .0022, .016, 10).rotateX(Math.PI / 2), steel, bx, -rb - .004, 0, root);
    void lug; void bolt;
  }

  // ---------- TETİK GRUBU ----------
  // gövdeyi saran kovan
  mesh(K.lathe([[.228, R + .0048], [.232, R + .0062], [.358, R + .0062], [.364, R + .0045]], 32), blued, 0, 0, 0, root).name = 'tetikKovani';
  // alt mekanizma gövdesi (yan profil)
  const hb = prof([[.236, -.018], [.362, -.018], [.364, -.03], [.356, -.044], [.31, -.047], [.25, -.047], [.238, -.04], [.234, -.028]], .026, .0025);
  mesh(hb, blued, 0, 0, 0, root).name = 'mekanizma';
  // tabanca kabzası (bakalit, kavrama noktası öne-arkaya eğik)
  const gp = prof(smooth([
    [.248, -.045], [.298, -.045], [.297, -.06], [.292, -.072], [.295, -.083], [.289, -.094], [.291, -.105], [.284, -.116], [.286, -.127],
    [.279, -.142], [.272, -.154], [.262, -.161], [.242, -.163], [.229, -.158], [.223, -.146], [.225, -.125], [.231, -.098], [.238, -.075],
    [.243, -.058],
  ]), .03, .006);
  mesh(gp, bakeliteRough, 0, 0, 0, root).name = 'kabza';
  // kabza tabanı metal kapak + cıvata
  mesh(prof([[.228, -.160], [.266, -.161], [.262, -.166], [.232, -.165]], .026, .0012), blued, 0, 0, 0, root);
  const gs = K.pin(.0035, .032, steel); gs.position.set(.262, -.07, 0); root.add(gs);
  // tetik korkuluğu (delikli şekil)
  const tg = new THREE.Shape();
  tg.moveTo(.297, -.045); tg.lineTo(.366, -.045); tg.lineTo(.366, -.05); tg.quadraticCurveTo(.364, -.086, .336, -.089);
  tg.lineTo(.302, -.089); tg.lineTo(.296, -.085); tg.lineTo(.297, -.079); tg.lineTo(.335, -.083); tg.quadraticCurveTo(.357, -.081, .358, -.05); tg.lineTo(.297, -.05);
  mesh(K.shapeGeo(tg, .012, .0012), blued, 0, 0, 0, root).name = 'korkuluk';
  // tetik
  mesh(prof([[.318, -.046], [.326, -.046], [.326, -.054], [.323, -.066], [.318, -.076], [.314, -.075], [.317, -.064], [.317, -.054]], .0065, .0012), steel, 0, 0, 0, root).name = 'tetik';
  // emniyet mandalı (enlemesine buton) + mekanizma pimleri
  const sf = mesh(new THREE.CylinderGeometry(.0042, .0042, .036, 14).rotateX(Math.PI / 2), steel, .275, -.03, 0, root); void sf;
  for (const px of [.248, .345]) { const p = K.pin(.0024, .029, steel); p.position.set(px, -.026, 0); root.add(p); }
  // horoz (dışa taşan çekiç, mekanizmanın arka üstü)
  mesh(prof([[.226, -.016], [.238, -.014], [.24, -.026], [.226, -.03], [.218, -.026]], .009, .0012), steel, 0, 0, 0, root);

  // ---------- ÖN TUTAMAK ----------
  mesh(K.lathe([[.41, R + .0035], [.414, R + .0055], [.446, R + .0055], [.45, R + .0035]], 32), blued, 0, 0, 0, root);
  mesh(prof([[.414, -.018], [.446, -.018], [.446, -.032], [.414, -.032]], .022, .002), blued, 0, 0, 0, root);
  mesh(prof(smooth([
    [.414, -.031], [.448, -.031], [.449, -.045], [.446, -.07], [.447, -.09], [.443, -.112], [.436, -.124], [.422, -.126],
    [.413, -.12], [.410, -.1], [.412, -.075], [.410, -.05],
  ]), .029, .0055), bakeliteRough, 0, 0, 0, root).name = 'onTutamak';
  { const p = K.pin(.0022, .025, steel); p.position.set(.43, -.025, 0); root.add(p); }

  // ---------- MEKANİK NİŞANGAHLAR (üstte, kalkık) ----------
  // arka gez: taban kelepçesi + yaprak
  mesh(prof([[.296, R + .003], [.33, R + .003], [.328, R + .011], [.3, R + .011]], .014, .0015), blued, 0, 0, 0, root);
  const leaf = new THREE.Shape();
  leaf.moveTo(-.007, 0); leaf.lineTo(.007, 0); leaf.lineTo(.007, .024); leaf.lineTo(.0018, .024); leaf.lineTo(.0012, .019); leaf.lineTo(-.0012, .019); leaf.lineTo(-.0018, .024); leaf.lineTo(-.007, .024);
  const lf = mesh(K.shapeGeo(leaf, .0022, .0006), blued, .312, R + .009, 0, root); lf.rotation.y = Math.PI / 2; lf.rotation.x = 0;
  // yaprağın menteşe pimi
  { const p = new THREE.Mesh(new THREE.CylinderGeometry(.0018, .0018, .018, 10).rotateX(Math.PI / 2), steel); p.position.set(.312, R + .0095, 0); root.add(p); }
  // arpacık: kelepçe + kulaklı korumalı direk
  mesh(K.lathe([[.535, R + .002], [.538, R + .0042], [.565, R + .0042], [.568, R + .002]], 32), blued, 0, 0, 0, root);
  mesh(prof([[.54, R + .003], [.564, R + .003], [.561, R + .013], [.545, R + .015]], .012, .0015), blued, 0, 0, 0, root);
  for (const sz of [-.0058, .0058]) mesh(prof([[.545, R + .012], [.558, R + .012], [.556, R + .034], [.548, R + .034]], .0024, .0006), blued, 0, 0, sz, root);
  mesh(prof([[.55, R + .012], [.554, R + .012], [.5535, R + .03], [.5505, R + .03]], .0018, .0004), steel, 0, 0, 0, root);

  // ---------- YAN OPTİK NİŞANGAH (sol, −Z) ----------
  const sc = new THREE.Group(); sc.name = 'optik'; sc.position.set(0, .036, -.058); root.add(sc);
  // gövde borusu + objektif + göz merceği (tek torna)
  mesh(K.lathe([
    [.142, .0005], [.142, .019], [.146, .0215], [.172, .0215], [.176, .019], [.18, .0175], [.19, .0158], [.205, .0158], [.208, .0168], [.214, .0168],
    [.217, .0158], [.33, .0158], [.338, .0175], [.352, .0205], [.392, .0205], [.395, .019], [.395, .0005],
  ], 32), anod, 0, 0, 0, sc).name = 'durbunGovde';
  // lastik göz siperi
  mesh(K.lathe([[.112, .016], [.112, .0235], [.118, .0245], [.132, .0215], [.144, .0195], [.144, .017], [.115, .017]], 28), rub, 0, 0, 0, sc);
  // mercekler
  const lensF = new THREE.Mesh(new THREE.CircleGeometry(.0175, 24).rotateY(Math.PI / 2), M.lens); lensF.position.set(.3955, 0, 0); sc.add(lensF);
  const lensR = new THREE.Mesh(new THREE.CircleGeometry(.0125, 20).rotateY(-Math.PI / 2), M.lens); lensR.position.set(.1395, 0, 0); sc.add(lensR);
  // ayar kuleleri: üst (yükseliş) ve sol (sapma), kapaklı
  const turret = (y, rot) => {
    const t = new THREE.Group();
    mesh(new THREE.CylinderGeometry(.0105, .0105, .006, 20), anod, 0, .0158 + .003, 0, t);
    mesh(new THREE.CylinderGeometry(.0085, .009, .011, 20), anod, 0, .0158 + .011, 0, t);
    mesh(new THREE.CylinderGeometry(.0072, .0085, .0015, 20), steel, 0, .0158 + .0172, 0, t);
    t.position.set(.262, 0, 0); t.rotation.x = rot; void y; sc.add(t); return t;
  };
  turret(0, 0); turret(0, Math.PI / 2); // +π/2 → −Z (sola)
  // aydınlatma pil yuvası (sağ-alt arka)
  mesh(new THREE.CylinderGeometry(.0065, .0065, .012, 16).rotateX(-Math.PI / 4), anod, .2, -.012, .012, sc);
  // halkalar + braket kolu tüpe
  for (const rx of [.225, .315]) mesh(K.lathe([[rx - .007, .0158], [rx - .007, .0182], [rx - .005, .019], [rx + .005, .019], [rx + .007, .0182], [rx + .007, .0158]], 28), blued, 0, 0, 0, sc);
  // braket: tüpün sol yanındaki kırlangıç kuyruk ray + çıkıntılı kol
  mesh(K.rbox(.12, .012, .008, .0015), blued, .27, .006, -R - .003, root).name = 'kirlangic';
  // kol: tüp sol yanından (z≈−.026) dürbün altına (z≈−.058) uzanan dikey plaka
  const plate = mesh(prof([[.215, .0], [.325, .0], [.325, .012], [.31, .03], [.23, .03], [.215, .012]], .006, .0012), blued, 0, 0, -.044, root);
  plate.name = 'braketPlaka';
  mesh(prof([[.22, -.005], [.32, -.005], [.32, .004], [.22, .004]], .024, .0015), blued, 0, .006, -.038, root); // alt köprü
  mesh(prof([[.218, .018], [.322, .018], [.322, .024], [.218, .024]], .018, .0012), blued, 0, 0, -.054, root); // dürbün altı yatak
  // sıkma kolu (kilit kolu) braket ön tarafında
  mesh(new THREE.CylinderGeometry(.003, .003, .028, 10).rotateX(Math.PI / 2), steel, .305, .004, -.05, root);
  mesh(K.rbox(.026, .006, .006, .002), steel, .318, .004, -.065, root);

  // ---------- TAŞIMA KAYIŞI HALKALARI ----------
  const swivel = (x) => {
    mesh(K.lathe([[x - .007, R + .001], [x - .006, R + .0035], [x + .006, R + .0035], [x + .007, R + .001]], 28), blued, 0, 0, 0, root);
    mesh(prof([[x - .005, -R - .002], [x + .005, -R - .002], [x + .004, -R - .009], [x - .004, -R - .009]], .007, .001), blued, 0, 0, 0, root);
    mesh(new THREE.TorusGeometry(.0085, .0016, 8, 18), steel, x, -R - .016, 0, root);
  };
  swivel(.5); swivel(-.12);

  // ---------- ROKET (harp başlığı namluda) ----------
  const rocket = new THREE.Group(); rocket.name = 'roket'; rocket.position.set(XM, 0, 0); root.add(rocket);
  // motor boynu (tüpün içinden çıkan kısım) + bilezik
  mesh(K.lathe([[-.05, .0005], [-.05, RB - .001], [.0, RB - .001], [.012, RB - .001], [.014, RB + .0005], [.024, RB + .0005], [.026, RB - .0008], [.034, RB - .0008], [.034, .0005]], 28), M.parkerized, 0, 0, 0, rocket).name = 'motorBoyun';
  // harp başlığı: arka koni → silindirik gövde (bilezik) → ön koni (ogiv) → burun tapası
  const RH = .0425;
  const wh = [
    [.032, .0005], [.032, .0185], [.04, .0205], [.07, .029], [.098, .0385], [.108, .0415], [.114, RH],
    [.158, RH], [.161, RH - .0012], [.165, RH - .0008], [.172, RH - .0018],
    [.2, .0385], [.235, .031], [.27, .0235], [.303, .0165], [.312, .0148], [.312, .0005],
  ];
  mesh(K.lathe(wh, 40), od, 0, 0, 0, rocket).name = 'harpBasligi';
  // gövde birleşim bileziği (koyu metal) ve siyah işaret bandı
  mesh(K.lathe([[.112, RH - .002], [.112, RH + .0008], [.114, RH + .0012], [.122, RH + .0012], [.124, RH + .0008], [.124, RH - .002]], 40), steel, 0, 0, 0, rocket);
  mesh(K.lathe([[.138, RH - .001], [.138, RH + .00035], [.146, RH + .00035], [.146, RH - .001]], 40), blackPaint, 0, 0, 0, rocket);
  // burun tapası + tapa ucu
  mesh(K.lathe([[.31, .0005], [.31, .0152], [.316, .0152], [.318, .0138], [.33, .011], [.334, .0105], [.336, .0085], [.336, .0005]], 28), steel, 0, 0, 0, rocket).name = 'tapa';
  mesh(K.lathe([[.335, .0005], [.335, .0055], [.352, .0042], [.356, .0034], [.358, .0022], [.359, .0005]], 20), steel, 0, 0, 0, rocket);

  // ---------- BİTİŞ ----------
  K.finish(root, 'RPG');
  const muzzle = new THREE.Vector3(XM, 0, 0);
  const grip = new THREE.Vector3(.262, -.095, 0);

  return { object: root, muzzle, eject: null, parts: { rocket, grip } };
}
