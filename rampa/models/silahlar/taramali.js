// ============================================================
//  Tepetaklak · TARAMALI TÜFEK (özgün tasarım, 5.56 mm karabina türü; marka/model/yazı yok)
//  SÖZLEŞME (değiştirme): export const meta; export default build(THREE, K, opt) → { object, muzzle, eject, parts }
//  Metre, +X namlu, +Y yukarı, +Z sağ yan (kovan penceresi). Orijin: tabanca kabzasının ortası.
//  parts.mag  : şarjör grubu (orijini şarjör yuvasının ağzında; aşağı/ileri çekilerek çıkarılır)
//  parts.bolt : kurma kolu + kovan penceresinde görünen sürgü yüzü (X boyunca geri çekilebilir)
// ============================================================
export const meta = { ad: 'Taramalı tüfek', uzunluk: 0.90 };

export default function build(THREE, K, opt = {}) {
  const M = K.mat;
  const root = new THREE.Group(); root.name = 'TaramaliTufek';
  // İç çizim uzayı: namlu ekseni y=BY. Kabza ortası (-0.019,-0.016) → orijine taşınır.
  const OFF = new THREE.Vector3(0.019, 0.016, 0);
  const G = new THREE.Group(); G.position.copy(OFF); root.add(G);
  const BY = 0.084;                 // namlu ekseni yüksekliği
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = G) => K.mesh(geo, mat, x, y, z, parent);
  // Hafif ekstrüzyon (K.shapeGeo ile aynı düzen, ama eğri/pah bölütü ayarlanabilir → üçgen bütçesi)
  const xgeo = (shape, depth, bevel = .001, bseg = 1, cseg = 4) => {
    const b = Math.min(bevel, depth * .45);
    const g = new THREE.ExtrudeGeometry(shape, { depth: depth - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: bseg, curveSegments: cseg });
    g.translate(0, 0, -(depth - b * 2) / 2); g.computeVertexNormals(); return K.uv10(g);
  };
  const rb = (w, h, d, r = .001, cseg = 2) => {
    r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4); const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return xgeo(s, d, Math.min(r, d * .4), 1, cseg);
  };
  const pin = (r, len, mat, x, y, z, parent = G) => { const m = K.pin(r, len, mat); m.position.set(x, y, z); parent.add(m); return m; };

  // X ekseni boyunca uzanan kesit ekstrüzyonu: shape (sx,sy) → dünya (z=-sx, y=sy), uzunluk len, ortası x=0
  const sectionX = (shape, len, bevel = .0006, seg = 1) => { const g = xgeo(shape, len, bevel, seg); g.rotateY(Math.PI / 2); return g; };
  // Köşeleri yuvarlatılmış yarık (M-LOK benzeri) yolu, merkez (cx,cy), uzunluk l, genişlik w
  const slotPath = (cx, cy, l, w, n = 4) => {
    const p = new THREE.Path(), r = w / 2, a = cx - l / 2 + r, b = cx + l / 2 - r;
    for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + Math.PI * i / n; const x = b + Math.cos(t) * r, y = cy + Math.sin(t) * r; i ? p.lineTo(x, y) : p.moveTo(x, y); }
    for (let i = 0; i <= n; i++) { const t = Math.PI / 2 + Math.PI * i / n; p.lineTo(a + Math.cos(t) * r, cy + Math.sin(t) * r); }
    p.closePath(); return p;
  };
  const octPts = (a) => { const R = a / Math.cos(Math.PI / 8), P = []; for (let i = 0; i < 8; i++) { const t = Math.PI / 8 + i * Math.PI / 4; P.push([Math.cos(t) * R, Math.sin(t) * R]); } return P; };
  const circPath = (r, n = 16, cw = true) => { const p = new THREE.Path(); for (let i = 0; i <= n; i++) { const t = (cw ? -1 : 1) * i / n * Math.PI * 2; i ? p.lineTo(Math.cos(t) * r, Math.sin(t) * r) : p.moveTo(r, 0); } return p; };

  // ---------------- ALT GÖVDE (lower) ----------------
  add(K.profile([
    [-0.099, 0.0955], [-0.091, 0.0955], [-0.087, 0.062], [0.134, 0.060], [0.140, 0.056], [0.140, 0.046], [0.131, 0.040],
    [0.131, 0.022], [0.056, 0.022], [0.050, 0.023], [0.012, 0.023], [-0.002, 0.026], [-0.030, 0.030], [-0.058, 0.034],
    [-0.082, 0.042], [-0.097, 0.056], [-0.104, 0.072],
  ], 0.0225, .0015), M.anodized);
  // Şarjör yuvası (daha kalın, altta genişleyen ağız, önde kademeli)
  add(K.profile([[0.058, 0.040], [0.127, 0.040], [0.129, 0.004], [0.1345, -0.012], [0.133, -0.0185], [0.054, -0.0185], [0.0515, -0.014], [0.057, -0.004]], 0.0270, .0016), M.anodized);
  // ön tutamak kabartısı (yuva önünde kaymaz dişler)
  for (let i = 0; i < 4; i++) add(rb(0.003, 0.0016, 0.026, .0005), M.anodized, 0.1335 - i * 0.0006, 0.010 - i * 0.0045, 0);
  // Tetik korkuluğu
  add(K.profile([[0.006, 0.024], [0.003, 0.010], [0.007, 0.002], [0.016, -0.0005], [0.057, -0.0005], [0.057, 0.0045],
    [0.019, 0.0045], [0.011, 0.007], [0.009, 0.012], [0.010, 0.024]], 0.010, .0012), M.anodized);
  // Tetik (kavisli, çelik)
  { const s = new THREE.Shape(); s.moveTo(0.030, 0.024); s.lineTo(0.034, 0.024); s.quadraticCurveTo(0.033, 0.012, 0.0385, 0.007);
    s.lineTo(0.0365, 0.0055); s.quadraticCurveTo(0.029, 0.011, 0.030, 0.024);
    add(xgeo(s, 0.0055, .0008, 2, 6), M.steel); }
  // Kabza (açılı, parmak çıkıntılı, kumlamalı polimer)
  add(K.profile([
    [0.011, 0.031], [0.007, 0.012], [0.001, -0.006], [-0.001, -0.015], [0.002, -0.021], [-0.002, -0.029], [-0.008, -0.044],
    [-0.013, -0.058], [-0.017, -0.066], [-0.023, -0.0705], [-0.044, -0.0665], [-0.049, -0.061], [-0.046, -0.046],
    [-0.039, -0.024], [-0.032, -0.004], [-0.027, 0.012], [-0.026, 0.020], [-0.031, 0.026], [-0.026, 0.031],
  ], 0.0235, .0042, 3), M.polymer);
  // Dipçik yuvası kulesi arkası: tampon borusu (receiver extension)
  add(K.lathe([[-0.255, 0.0], [-0.255, 0.0138], [-0.252, 0.0146], [-0.106, 0.0146], [-0.106, 0.0]], 24), M.anodized, 0, 0.080, 0);
  // Tampon borusu alt kılavuz kanalı (dipçik ayar kanalı)
  add(rb(0.13, 0.004, 0.006, .0012), M.anodized, -0.180, 0.0655, 0);
  // Kale somunu (çentikli halka) + uç plakası
  add(K.lathe([[-0.116, 0.0], [-0.116, 0.0178], [-0.108, 0.0178], [-0.108, 0.0]], 24), M.parkerized, 0, 0.080, 0);
  for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3 + .4; add(rb(0.0084, 0.003, 0.0034, .0006), M.bore, -0.112, 0.080 + Math.sin(a) * 0.0177, Math.cos(a) * 0.0177).rotation.x = -a + Math.PI / 2; }
  add(K.profile([[-0.106, 0.098], [-0.1035, 0.098], [-0.1035, 0.050], [-0.106, 0.052]], 0.026, .0008), M.parkerized);
  // Uç plakası askı halkası (sol)
  { const t = new THREE.TorusGeometry(0.0075, 0.0018, 6, 14); const m = add(t, M.steel, -0.1048, 0.058, -0.017); m.rotation.y = Math.PI / 2; }

  // Pimler, düğmeler, emniyet
  for (const s of [1, -1]) {
    pin(0.0028, 0.024, M.steel, -0.090, 0.068, 0);
    pin(0.0028, 0.024, M.steel, 0.136, 0.052, 0);
    pin(0.0021, 0.0236, M.steel, 0.017, 0.042, 0);
    pin(0.0021, 0.0236, M.steel, -0.001, 0.044, 0);
  }
  // Emniyet mandalı (sol yanda kol, sağda gösterge)
  { const m = pin(0.0062, 0.0035, M.anodized, -0.022, 0.046, -0.0125);
    const lev = add(K.profile([[-0.001, -0.0025], [0.02, -0.0035], [0.022, 0], [0.02, 0.0035], [-0.001, 0.0025]], 0.0025, .0007), M.anodized, -0.022, 0.046, -0.0145);
    lev.rotation.z = -0.15;
    const ind = pin(0.0035, 0.002, M.steel, -0.022, 0.046, 0.0122); }
  // Şarjör düğmesi (sağ), sürgü durdurucu (sol)
  { const m = add(K.lathe([[0, 0.0055], [0.003, 0.0055], [0.0036, 0.0045], [0.0036, 0.0]], 16), M.steel, 0.050, 0.035, 0.0112); m.rotation.y = -Math.PI / 2;
    add(K.profile([[0.043, 0.040], [0.051, 0.042], [0.056, 0.052], [0.052, 0.058], [0.044, 0.054]], 0.0028, .0008), M.anodized, 0, 0, -0.0125);
    add(K.profile([[0.040, 0.044], [0.045, 0.060], [0.046, 0.060], [0.043, 0.044]], 0.004, .0006), M.anodized, 0, 0, -0.0125); }

  // ---------------- ÜST GÖVDE (upper) ----------------
  add(K.profile([[-0.104, 0.0615], [0.127, 0.0615], [0.127, 0.0975], [0.124, 0.1010], [-0.101, 0.1010], [-0.104, 0.0975]], 0.029, .0018), M.anodized);
  // Alt-üst ayrım çizgisi (ince koyu derz)
  for (const s of [1, -1]) add(rb(0.226, 0.0012, 0.0006, .0003), M.bore, 0.0115, 0.0615, s * 0.0148);
  // Üst gövde yan sırtı (pencere üstünde boylamasına kabartı) ve ön alt pah
  for (const sd of [1, -1]) add(rb(0.196, 0.0034, 0.0016, .0008), M.anodized, 0.020, 0.0935, sd * 0.0148);
  // Kovan penceresi: karanlık boşluk + içinde sürgü yüzü (parts.bolt'ta)
  add(rb(0.050, 0.0165, 0.0008, .002), M.bore, 0.040, 0.0815, 0.0150);
  // Pencere kapağı: alt menteşeden açılmış, aşağı sarkıyor
  add(K.tube(0.0013, 0.058, 8), M.parkerized, 0.040, 0.0705, 0.0158);
  { const c = add(K.profile([[-0.027, 0], [0.027, 0], [0.027, 0.016], [-0.027, 0.016]], 0.0012, .0004), M.anodized, 0.040, 0.0705, 0.0164);
    c.rotation.x = Math.PI - 0.25;
    add(rb(0.030, 0.002, 0.0016, .0005), M.anodized, 0.040, 0.0605, 0.0200).rotation.x = -0.25; }
  // Kovan saptırıcı (pencerenin arkasında üçgen çıkıntı)
  add(K.profile([[-0.016, 0.068], [-0.005, 0.068], [-0.005, 0.094], [-0.012, 0.094], [-0.016, 0.086]], 0.006, .0012), M.anodized, 0, 0, 0.0185);
  // İleri itme düğmesi (sağ arka, eğik yuva + düz başlı düğme)
  { const fa = new THREE.Group(); fa.position.set(-0.052, 0.079, 0.0135); fa.rotation.y = -0.38; G.add(fa);
    add(K.lathe([[-0.020, 0.0], [-0.020, 0.0088], [0.020, 0.0088], [0.024, 0.0060], [0.024, 0.0]], 18), M.anodized, 0, 0, 0, fa);
    add(K.lathe([[-0.032, 0.0], [-0.032, 0.0074], [-0.031, 0.0080], [-0.020, 0.0080], [-0.020, 0.0]], 18), M.parkerized, 0, 0, 0, fa);
    for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; add(rb(0.010, 0.0014, 0.0014, .0003), M.bore, -0.026, Math.sin(t) * 0.0079, Math.cos(t) * 0.0079, fa); } }
  // Üst ray (gövde)
  { const r = K.rail(0.226, M.anodized); r.position.set(-0.102, 0.1045, 0); G.add(r); }

  // ---------------- SÜRGÜ / KURMA KOLU (parts.bolt) ----------------
  const bolt = new THREE.Group(); bolt.name = 'surgu'; G.add(bolt);
  add(rb(0.046, 0.011, 0.0012, .0015), M.parkerized, 0.040, 0.0815, 0.0153, bolt);
  add(rb(0.012, 0.004, 0.0016, .0008), M.steel, 0.056, 0.0835, 0.0158, bolt);   // çekici tırnağı
  pin(0.0022, 0.0016, M.steel, 0.030, 0.0815, 0.0158, bolt); // kam pimi başı
  add(rb(0.030, 0.0065, 0.013, .0015), M.anodized, -0.113, 0.0968, 0, bolt);           // kurma kolu gövdesi
  add(K.profile([[-0.004, -0.024], [0.003, -0.022], [0.003, 0.022], [-0.004, 0.024], [-0.007, 0.018], [-0.007, -0.018]], 0.0075, .0012), M.anodized, -0.126, 0.0968, 0, bolt).rotation.x = Math.PI / 2;
  add(K.profile([[-0.003, 0.006], [0.012, 0.006], [0.012, 0.016], [0.002, 0.022], [-0.003, 0.020]], 0.004, .0008), M.anodized, -0.124, 0.0968, 0, bolt).rotation.x = Math.PI / 2; // sol mandal

  // ---------------- NAMLU, GAZ BLOĞU, ALEV GİZLEYİCİ ----------------
  add(K.lathe([[0.126, 0.0], [0.126, 0.0175], [0.136, 0.0175], [0.136, 0.0105], [0.40, 0.0098], [0.548, 0.0090], [0.548, 0.0]], 22), M.parkerized, 0, BY, 0);
  // Gaz bloğu (alçak profil, kelepçe vidaları)
  add(K.profile([[0.474, -0.0135], [0.499, -0.0135], [0.501, -0.010], [0.501, 0.0125], [0.474, 0.0125]], 0.0205, .0018), M.parkerized, 0, BY, 0);
  for (const s of [1, -1]) pin(0.0018, 0.0012, M.steel, 0.4865, BY - 0.008, s * 0.0106);
  add(K.tube(0.0026, 0.008, 10), M.steel, 0.478, BY - 0.0145, 0);
  // Gaz bloğu önünde namlu kademesi + somun
  add(K.lathe([[0.540, 0.0], [0.540, 0.0110], [0.548, 0.0110], [0.548, 0.0]], 6), M.parkerized, 0, BY, 0);
  // Alev gizleyici: taban + yarıklı dişler (kuş kafesi türü, altı kapalı)
  add(K.lathe([[0.548, 0.0], [0.548, 0.0104], [0.551, 0.0110], [0.566, 0.0110], [0.566, 0.0]], 24), M.parkerized, 0, BY, 0);
  add(K.lathe([[0.551, 0.0112], [0.554, 0.0112], [0.554, 0.0]], 24), M.bore, 0, BY, 0); // yiv halkası
  { const len = 0.029, cx = 0.566 + len / 2;
    const sector = (a0, a1) => { const s = new THREE.Shape(), ro = 0.0108, ri = 0.0068, n = Math.max(3, Math.round((a1 - a0) / 0.18));
      for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; const x = Math.cos(t) * ro, y = Math.sin(t) * ro; i ? s.lineTo(x, y) : s.moveTo(x, y); }
      for (let i = n; i >= 0; i--) { const t = a0 + (a1 - a0) * i / n; s.lineTo(Math.cos(t) * ri, Math.sin(t) * ri); } s.closePath(); return s; };
    // 5 yarık üst yarıda, alt kısım dolu
    const gap = 0.16, cuts = [0.35, 0.95, 1.57, 2.19, 2.79];
    let a = -Math.PI + Math.PI * 0.0; const edges = [];
    const segs = [[cuts[4] + gap / 2, Math.PI * 2 + cuts[0] - gap / 2]];
    for (let i = 0; i < 4; i++) segs.push([cuts[i] + gap / 2, cuts[i + 1] - gap / 2]);
    for (const [a0, a1] of segs) add(sectionX(sector(a0, a1), len, .0004, 1), M.parkerized, cx, BY, 0);
    // dişlerin uçta birleştiği halka değil; uç açık. İç karanlık
    const bc = K.boreCap(0.0069); bc.position.set(0.5665, BY, 0); G.add(bc);
    add(K.lathe([[0.5665, 0.0068], [0.595, 0.0068]], 20), M.bore, 0, BY, 0);
  }

  // ---------------- EL KUNDAĞI (serbest yüzer, sekizgen, M-LOK yuvalı) ----------------
  { const x0 = 0.129, len = 0.338, a = 0.0205, t = 0.0026, w = 2 * a * Math.tan(Math.PI / 8) + 0.0012;
    for (let k = 0; k < 8; k++) {
      const th = k * Math.PI / 4;                 // +Z'den +Y'ye açı
      const deg = Math.round(th * 180 / Math.PI);
      const holes = [0, 180, 225, 270, 315].includes(deg);
      const s = new THREE.Shape(); s.moveTo(0, -w / 2); s.lineTo(len, -w / 2); s.lineTo(len, w / 2); s.lineTo(0, w / 2); s.closePath();
      if (holes) { const n = deg === 270 ? 6 : 7, step = 0.044, st = (len - (n - 1) * step) / 2; for (let i = 0; i < n; i++) s.holes.push(slotPath(st + i * step, 0, 0.032, 0.0068)); }
      const m = add(xgeo(s, t, .0005, 1), M.anodized, x0, BY + Math.sin(th) * (a - t / 2), Math.cos(th) * (a - t / 2));
      m.rotation.x = -th;
    }
    // ön ve arka kapak halkaları
    const ring = (ao, ri) => { const s = new THREE.Shape(); octPts(ao).forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); s.holes.push(circPath(ri, 18)); return s; };
    add(sectionX(ring(a + 0.0006, 0.0125), 0.007, .0008, 1), M.anodized, x0 + len - 0.0025, BY, 0);
    add(sectionX(ring(a + 0.0012, 0.0110), 0.010, .0008, 1), M.anodized, x0 + 0.003, BY, 0);
    // el kundağı vidaları (sol-sağ arka)
    for (const s of [1, -1]) for (const dx of [0.010, 0.022]) pin(0.0021, 0.0012, M.parkerized, x0 + dx, BY - 0.006, s * (a + 0.0004));
    // üst ray (kundak boyunca, üst gövde rayına hizalı)
    const r = K.rail(len - 0.006, M.anodized); r.position.set(x0 + 0.002, 0.1045, 0); G.add(r);
    // QD soket (sol ön)
    pin(0.0055, 0.004, M.parkerized, x0 + len - 0.024, BY - 0.012, -(a + 0.0015));
    // Alt ön kabza tutamağı yerine kısa el durdurucu (ön alt)
    add(K.profile([[0, 0], [0.034, 0], [0.032, -0.010], [0.026, -0.016], [0.010, -0.016], [0.004, -0.010]], 0.016, .0025, 2), M.polymer, x0 + 0.215, BY - a - 0.0005, 0);
  }

  // ---------------- NİŞANGAHLAR ----------------
  // Katlanmış arka gez (ray üzerinde yatık)
  add(K.profile([[-0.002, 0], [0.030, 0], [0.030, 0.006], [0.020, 0.0095], [0.004, 0.0095], [-0.002, 0.006]], 0.024, .0012), M.anodized, -0.098, 0.1085, 0);
  add(K.profile([[0, 0], [0.022, 0], [0.024, 0.004], [0, 0.0055]], 0.019, .001), M.anodized, -0.094, 0.1170, 0);
  pin(0.0034, 0.030, M.parkerized, -0.088, 0.112, 0);
  // Katlanmış ön arpacık (kundak önünde)
  add(K.profile([[0, 0], [0.034, 0], [0.034, 0.006], [0.026, 0.010], [0.004, 0.010], [0, 0.006]], 0.022, .0012), M.anodized, 0.420, 0.1085, 0);
  add(K.profile([[0, 0], [0.024, 0.0], [0.026, 0.0045], [0.002, 0.0055]], 0.014, .001), M.anodized, 0.428, 0.1180, 0);
  pin(0.0028, 0.028, M.parkerized, 0.451, 0.114, 0);
  // Kırmızı noktalı nişangah (tüp tipi), ray kelepçeli taban
  { const ox = -0.005, oy = 0.1395;
    add(K.profile([[0, 0], [0.052, 0], [0.050, 0.010], [0.044, 0.014], [0.008, 0.014], [0.002, 0.010]], 0.026, .0016), M.anodized, ox - 0.026, 0.1080, 0);
    add(rb(0.030, 0.008, 0.006, .0015), M.anodized, ox, 0.1105, 0.015);
    pin(0.0038, 0.004, M.parkerized, ox, 0.1105, 0.019);
    add(K.lathe([[-0.036, 0.0], [-0.036, 0.0148], [-0.034, 0.0160], [-0.026, 0.0160], [-0.024, 0.0148], [0.022, 0.0148],
      [0.024, 0.0164], [0.036, 0.0164], [0.036, 0.0140], [0.0345, 0.0140], [0.0345, 0.0]], 28), M.anodized, ox, oy, 0);
    add(K.lathe([[-0.0335, 0.0], [-0.0335, 0.0130]], 28), M.lens, ox, oy, 0);
    add(K.lathe([[0.0335, 0.0145], [0.0335, 0.0]], 28), M.redGlass, ox, oy, 0);
    // ayar taretleri: üst ve sağ
    const tu = add(K.lathe([[0, 0.0085], [0.0095, 0.0085], [0.0105, 0.0072], [0.0105, 0.0]], 18), M.anodized, ox, oy + 0.0138, 0); tu.rotation.z = Math.PI / 2;
    const tr = add(K.lathe([[0, 0.0085], [0.0085, 0.0085], [0.0095, 0.0072], [0.0095, 0.0]], 18), M.anodized, ox + 0.004, oy, 0.0138); tr.rotation.y = -Math.PI / 2;
    add(rb(0.014, 0.010, 0.007, .002), M.anodized, ox - 0.016, oy, -0.0155); // pil kapağı (sol)
    pin(0.0042, 0.003, M.rubber, ox - 0.016, oy, -0.0195);
  }

  // ---------------- DİPÇİK (teleskopik) ----------------
  { // dipçik gövdesi: üstte boruyu saran yuvarlak kovan, altta inceltilmiş plaka
    add(K.lathe([[-0.268, 0.0], [-0.268, 0.0185], [-0.262, 0.0215], [-0.186, 0.0215], [-0.178, 0.0200], [-0.171, 0.0172], [-0.171, 0.0150], [-0.169, 0.0]], 24), M.polymer, 0, 0.080, 0);
    const s = new THREE.Shape();
    s.moveTo(-0.176, 0.080); s.lineTo(-0.262, 0.094); s.quadraticCurveTo(-0.284, 0.098, -0.286, 0.088);
    s.lineTo(-0.288, -0.020); s.quadraticCurveTo(-0.288, -0.029, -0.280, -0.029);
    s.lineTo(-0.270, -0.027); s.quadraticCurveTo(-0.236, 0.016, -0.204, 0.052); s.quadraticCurveTo(-0.190, 0.063, -0.178, 0.064); s.closePath();
    const h = new THREE.Path(); h.moveTo(-0.274, 0.050); h.lineTo(-0.274, -0.006); h.quadraticCurveTo(-0.256, 0.022, -0.232, 0.052); h.quadraticCurveTo(-0.252, 0.058, -0.274, 0.050); s.holes.push(h);
    add(xgeo(s, 0.030, .0035, 2, 6), M.polymer);
    // yanak dayama sırtı (kovan üstünde yumuşak kabartı)
    add(K.profile([[-0.196, 0.095], [-0.262, 0.095], [-0.262, 0.1035], [-0.205, 0.1025]], 0.026, .004, 2), M.polymer);
    // lastik dipçik pedi (çizgili)
    add(K.profile([[0, 0.104], [0.010, 0.104], [0.010, -0.030], [0, -0.030], [-0.002, -0.026], [-0.002, 0.100]], 0.042, .003, 2), M.rubber, -0.300, 0, 0);
    for (let i = 0; i < 8; i++) add(rb(0.0018, 0.004, 0.040, .0006), M.bore, -0.3005, -0.018 + i * 0.016, 0);
    // ayar kolu (altta)
    add(K.profile([[-0.196, 0.058], [-0.170, 0.063], [-0.170, 0.067], [-0.196, 0.064]], 0.012, .0015), M.polymerSmooth);
    // askı yuvası (arka alt, enine delik)
    add(K.tube(0.0035, 0.031, 10), M.bore, -0.278, -0.014, 0).rotation.y = Math.PI / 2;
  }

  // ---------------- ŞARJÖR (parts.mag) ----------------
  const mag = new THREE.Group(); mag.name = 'sarjor'; mag.position.set(0.093, 0.030, 0); G.add(mag);
  { const ox = -0.093, oy = -0.030;
    // ön/arka kenar Bezier eğrileri (üstten alta, ileri doğru kıvrılan)
    const R0 = [0.0645, 0.044], R1 = [0.0655, -0.080], R2 = [0.105, -0.157];
    const F0 = [0.1215, 0.044], F1 = [0.1235, -0.068], F2 = [0.163, -0.136];
    const q = (A, B, C, t) => [(1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * B[0] + t * t * C[0], (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * B[1] + t * t * C[1]];
    const P = (s, u) => { const r = q(R0, R1, R2, s), f = q(F0, F1, F2, s); return [r[0] + (f[0] - r[0]) * u + ox, r[1] + (f[1] - r[1]) * u + oy]; };
    const body = new THREE.Shape(); const N = 14;
    for (let i = 0; i <= N; i++) { const [x, y] = P(i / N, 0); i ? body.lineTo(x, y) : body.moveTo(x, y); }
    for (let i = N; i >= 0; i--) { const [x, y] = P(i / N, 1); body.lineTo(x, y); }
    body.closePath();
    add(xgeo(body, 0.0215, .0015, 2), M.polymerTan, 0, 0, 0, mag);
    // yanlarda boylamasına kaburgalar ve alt kısımda kavrama dişleri
    const band = (s0, s1, u0, u1) => { const sh = new THREE.Shape(), n = 10;
      for (let i = 0; i <= n; i++) { const [x, y] = P(s0 + (s1 - s0) * i / n, u0); i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
      for (let i = n; i >= 0; i--) { const [x, y] = P(s0 + (s1 - s0) * i / n, u1); sh.lineTo(x, y); } sh.closePath(); return sh; };
    for (const z of [1, -1]) {
      for (const [u0, u1] of [[0.10, 0.17], [0.83, 0.90]]) add(xgeo(band(0.36, 0.93, u0, u1), 0.0018, .0005, 1), M.polymerTan, 0, 0, z * 0.0112, mag);
      for (let k = 0; k < 5; k++) { const s0 = 0.70 + k * 0.045; add(xgeo(band(s0, s0 + 0.016, 0.25, 0.75), 0.0014, .0004, 1), M.polymerTan, 0, 0, z * 0.0110, mag); }
    }
    // taban plakası (biraz taşkın, öne çıkık burun)
    const b0 = P(1, 0), b1 = P(1, 1), ang = Math.atan2(b1[1] - b0[1], b1[0] - b0[0]), bl = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]);
    const bp = add(K.profile([[-0.004, -0.002], [bl + 0.003, -0.002], [bl + 0.006, 0.004], [bl + 0.002, 0.009], [-0.002, 0.009], [-0.004, 0.006]], 0.0265, .002, 2), M.polymerTan, b0[0], b0[1] - 0.0055, 0, mag);
    bp.rotation.z = ang;
  }

  // ---------------- son: aynı malzemeli sabit parçaları birleştir (mesh sayısı ↓) ----------------
  const merge = (box, skip) => {
    box.updateMatrixWorld(true); const inv = box.matrixWorld.clone().invert(), by = new Map(), dead = [];
    box.traverse(o => { if (!o.isMesh) return; for (let p = o.parent; p && p !== box; p = p.parent) if (skip.includes(p)) return;
      const g = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); const n = g.index ? g.toNonIndexed() : g;
      if (!n.attributes.uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
      if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(n); dead.push(o); });
    dead.forEach(o => o.parent.remove(o));
    for (const [mat, list] of by) {
      const cnt = list.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
      for (const [k, sz] of [['position', 3], ['normal', 3], ['uv', 2]]) { const arr = new Float32Array(cnt * sz); let o = 0; for (const g of list) { arr.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(arr, sz)); }
      out.computeBoundingSphere(); K.mesh(out, mat, 0, 0, 0, box).name = mat.name;
    }
    // boş kalan alt grupları temizle
    [...box.children].forEach(c => { if (c.isGroup && !skip.includes(c) && !c.children.length) box.remove(c); });
  };
  merge(G, [bolt, mag]); merge(bolt, []); merge(mag, []);
  K.finish(root, 'TaramaliTufek');
  const muzzle = new THREE.Vector3(0.5955, BY, 0).add(OFF);
  const eject = new THREE.Vector3(0.040, 0.0815, 0.0175).add(OFF);
  return { object: root, muzzle, eject, parts: { mag, bolt } };
}
