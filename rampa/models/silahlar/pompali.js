// ============================================================
//  Tepetaklak · POMPALI TÜFEK (12 kalibre, genel av/polis tipi; marka/model yok, özgün tasarım)
//  Sözleşme: ortak.js başındaki SÖZLEŞME. +X namlu, +Y yukarı, +Z sağ (kovan penceresi sağda).
//  Orijin: dipçik boynu (tetiğin arkasında, tetik elinin kavradığı yer).
//  parts.pump: pompa kolu grubu (ileri konumda x=0; oyun geri çekmek için negatif x verir).
// ============================================================
export const meta = { ad: 'Pompalı', uzunluk: 0.96 };

export default function build(THREE, K, opt = {}) {
  const M = K.mat, TAU = Math.PI * 2;
  const root = new THREE.Group();
  const BY = 0.040;    // namlu ekseni yüksekliği
  const MY = 0.0150;   // tüp şarjör ekseni
  const MUZ = 0.660;   // namlu ağzı x

  // ---------- yardımcılar ----------
  // Catmull-Rom ile yumuşatılmış y(x) fonksiyonu
  const smooth = pts => {
    const c = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const s = c.getPoints(400).sort((a, b) => a.x - b.x);
    return x => {
      if (x <= s[0].x) return s[0].y;
      for (let i = 1; i < s.length; i++) if (s[i].x >= x) { const a = s[i - 1], b = s[i], t = (x - a.x) / ((b.x - a.x) || 1); return a.y + (b.y - a.y) * t; }
      return s[s.length - 1].y;
    };
  };
  // Kesitlerden örülen gövde: istasyonlar X artan sırada {x, yc, hh, hw, n}; süper-elips kesit
  function loft(st, S, { warp, capStart = true, capEnd = true, uvs = 1.15, uvv = 2.2 } = {}) {
    const pos = [], uv = [], idx = [];
    const ring = s => { const r = []; for (let j = 0; j < S; j++) {
      const t = j / S * TAU, c = Math.cos(t), si = Math.sin(t), eT = 2 / (s.n || 2.5), eB = 2 / (s.nb || s.n || 2.5), e = si >= 0 ? eT : eB;
      const z = s.hw * Math.sign(c) * Math.pow(Math.abs(c), e), y = s.yc + s.hh * Math.sign(si) * Math.pow(Math.abs(si), e);
      r.push([warp ? warp(s.x, y) : s.x, y, z]); } return r; };
    const rings = st.map(ring);
    // ahşap damarı gövde boyunca aksın: u = boy, v = kesit merkezine göre yükseklik
    const push = (p, s) => { pos.push(p[0], p[1], p[2]); uv.push(p[0] * uvs, (p[1] - s.yc) * uvv + p[2] * 0.4 + 0.37); return pos.length / 3 - 1; };
    rings.forEach((r, i) => r.forEach(p => push(p, st[i])));
    for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < S; j++) {
      const a = i * S + j, b = i * S + (j + 1) % S, c = (i + 1) * S + j, d = (i + 1) * S + (j + 1) % S;
      idx.push(a, c, b, b, c, d);
    }
    const cap = (k, start) => {
      const s = st[k], r = rings[k], C = push([warp ? warp(s.x, s.yc) : s.x, s.yc, 0], s);
      const base = pos.length / 3; r.forEach(p => push(p, s));
      for (let j = 0; j < S; j++) { const a = base + j, b = base + (j + 1) % S; start ? idx.push(C, a, b) : idx.push(C, b, a); }
    };
    if (capStart) cap(0, true);
    if (capEnd) cap(st.length - 1, false);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // düşük çokgenli yuvarlatılmış kutu (K.rbox'un hafif sürümü)
  const rb = (w, h, d, r = 0.001) => {
    r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4); const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const b = Math.min(r, d * .4), g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 3 });
    g.translate(0, 0, -(d - b * 2) / 2); g.computeVertexNormals(); return K.uv10(g);
  };
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = root) => K.mesh(geo, mat, x, y, z, parent);
  // ceviz: ortak dokuyu paylaşır, rengi daha koyu ve kırmızımsı (yağlı ceviz)
  const wood = M.walnut.clone(); wood.color = new THREE.Color(0xa88470); wood.roughness = 0.45;
  // gövde: maviletilmiş çeliğin biraz açık, ince işlenmiş hali
  const recv = M.blued.clone(); recv.color = new THREE.Color(0x2b3139); recv.clearcoat = .5; recv.clearcoatRoughness = .3;
  const boltMat = M.steel.clone(); boltMat.color = new THREE.Color(0x6a6d72);
  const portMat = new THREE.MeshStandardMaterial({ name: 'KaranlikIc', color: 0x070707, metalness: .3, roughness: .7 });

  // ---------- GÖVDE (receiver) ----------
  // Çizilen profil, eğim payı (BV) kadar içeride: ExtrudeGeometry yan duvarları profili BV kadar büyütür.
  const RW = 0.034, BV = 0.0036, ZP = RW / 2 - 0.0024; // ZP: kovan penceresinin dibi (iç gövde yüzü)
  const ext = (shape, z0, z1, bs, bt, seg = 3) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0 - 2 * bt, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: seg, curveSegments: 8 });
    g.translate(0, 0, z0 + bt); g.computeVertexNormals(); return K.uv10(g);
  };
  {
    const mk = () => {
      const s = new THREE.Shape();
      s.moveTo(0.0256, -0.0010);
      s.lineTo(0.0256, 0.040);
      s.bezierCurveTo(0.0262, 0.0515, 0.034, 0.0578, 0.052, 0.0580);
      s.lineTo(0.221, 0.0580);
      s.quadraticCurveTo(0.2282, 0.0577, 0.2285, 0.052);
      s.lineTo(0.2285, 0.005);
      s.quadraticCurveTo(0.2283, -0.0008, 0.222, -0.0010);
      s.closePath(); return s;
    };
    // sol kabuk, iç gövde (yan yüzleri eğimsiz), sağ kabuk (kovan penceresi gerçek oyuk)
    add(ext(mk(), -RW / 2, -RW / 2 + 0.0064, BV, BV), recv).name = 'govde';
    add(ext(mk(), -RW / 2 + 0.0026, ZP, BV, 0.0001, 1), recv);
    const r = mk(), h = new THREE.Path(), x0 = 0.1165, x1 = 0.2075, y0 = 0.0255, y1 = 0.0577, c = 0.0045;
    h.moveTo(x0 + c, y0); h.lineTo(x1 - c, y0); h.quadraticCurveTo(x1, y0, x1, y0 + c); h.lineTo(x1, y1 - c); h.quadraticCurveTo(x1, y1, x1 - c, y1);
    h.lineTo(x0 + c, y1); h.quadraticCurveTo(x0, y1, x0, y1 - c); h.lineTo(x0, y0 + c); h.quadraticCurveTo(x0, y0, x0 + c, y0);
    r.holes.push(h);
    add(ext(r, RW / 2 - 0.0064, RW / 2, BV, BV), recv);
  }
  // kovan penceresinin içi: karanlık boşluk + sürgü + tırnak
  {
    add(rb(0.084, 0.025, 0.0006, 0.002), portMat, 0.162, 0.0415, ZP + 0.0002).name = 'kovanPenceresi';
    add(rb(0.068, 0.0150, 0.0016, 0.0025), boltMat, 0.167, 0.0405, ZP + 0.0006);          // sürgü yanı
    add(rb(0.044, 0.0030, 0.0008, 0.0008), portMat, 0.160, 0.0400, ZP + 0.0014);          // sürgü oluğu
    add(rb(0.009, 0.0055, 0.0012, 0.0010), M.blued, 0.1955, 0.0465, ZP + 0.0008);         // tırnak (extractor)
  }
  // alt besleme ağzı ve kaşık
  add(rb(0.086, 0.002, 0.025, 0.0009), portMat, 0.180, -0.0046, 0);
  add(rb(0.060, 0.0012, 0.017, 0.0005), M.steel, 0.172, -0.0054, 0);
  // gövde pimleri
  for (const px of [0.046, 0.128]) { const p = K.pin(0.0027, RW + 0.0012, M.steel); p.position.set(px, 0.0045, 0); root.add(p); }

  // ---------- TETİK GRUBU ----------
  {
    const s = new THREE.Shape();
    s.moveTo(0.141, -0.0035); s.lineTo(0.141, -0.012); s.quadraticCurveTo(0.140, -0.0175, 0.132, -0.0178);
    s.lineTo(0.034, -0.0178); s.quadraticCurveTo(0.020, -0.0185, 0.016, -0.0125); s.lineTo(0.016, -0.0035); s.closePath();
    add(K.shapeGeo(s, 0.0262, 0.0018, 3), M.anodized);
    // tetik korkuluğu
    const g = new THREE.Shape();
    g.moveTo(0.028, -0.016);
    g.bezierCurveTo(0.029, -0.036, 0.040, -0.0475, 0.062, -0.0475);
    g.lineTo(0.106, -0.0455);
    g.bezierCurveTo(0.124, -0.0445, 0.133, -0.034, 0.134, -0.016);
    g.closePath();
    const h = new THREE.Path();
    h.moveTo(0.038, -0.0175);
    h.bezierCurveTo(0.039, -0.032, 0.046, -0.0405, 0.063, -0.0405);
    h.lineTo(0.104, -0.0388);
    h.bezierCurveTo(0.118, -0.038, 0.124, -0.030, 0.125, -0.0175);
    h.closePath();
    g.holes.push(h);
    add(K.shapeGeo(g, 0.0095, 0.0016, 3), M.anodized);
    // tetik (kavisli, önü oluklu hissi için iki parça)
    const t = new THREE.Shape();
    t.moveTo(0.0815, -0.017);
    t.bezierCurveTo(0.0835, -0.027, 0.0800, -0.0345, 0.0725, -0.0385);
    t.lineTo(0.0712, -0.0372);
    t.bezierCurveTo(0.0765, -0.0330, 0.0775, -0.026, 0.0745, -0.017);
    t.closePath();
    add(K.shapeGeo(t, 0.0068, 0.0012, 2), M.steel);
    // emniyet (çapraz sürgü), tetik korkuluğunun arka üstünde
    const sf = new THREE.CylinderGeometry(0.0042, 0.0042, 0.0312, 16); sf.rotateX(Math.PI / 2);
    add(sf, M.blued, 0.036, -0.0105, 0.0012);
    // sürgü bırakma mandalı (sol, korkuluğun önünde)
    const rl = new THREE.Shape(); rl.moveTo(0.124, -0.012); rl.lineTo(0.137, -0.016); rl.lineTo(0.137, -0.0205); rl.lineTo(0.126, -0.0185); rl.closePath();
    add(K.shapeGeo(rl, 0.003, 0.0008, 2), M.blued, 0, 0, -0.0145);
  }

  // ---------- DİPÇİK (ceviz, kesitlerden) ----------
  const XB = -0.268; // dipçik ahşabının arka ucu (ped bunun arkasında ~22 mm)
  const warp = (x, y) => x < -0.18 ? x - (0.015 - y) * 0.075 * Math.min(1, (-0.18 - x) / 0.088) : x;
  const sTop = smooth([[-0.268, 0.0120], [-0.1803, 0.0240], [-0.1102, 0.0330], [-0.0856, 0.0345], [-0.0663, 0.0310], [-0.04, 0.0255], [-0.01, 0.0280], [0.012, 0.0375], [0.03, 0.0465]]);
  const sBot = smooth([[-0.268, -0.1165], [-0.1803, -0.0880], [-0.1102, -0.0615], [-0.0663, -0.0430], [-0.035, -0.0280], [-0.005, -0.0215], [0.018, -0.0190], [0.03, -0.0185]]);
  const sW = smooth([[-0.268, 0.0205], [-0.1803, 0.0205], [-0.1014, 0.0198], [-0.0575, 0.0182], [-0.02, 0.0170], [0.012, 0.0164], [0.03, 0.0162]]);
  {
    const st = [];
    const xs = [];
    for (let x = XB; x <= 0.0301; x += 0.006) xs.push(+x.toFixed(4));
    xs.splice(1, 0, XB + 0.0015, XB + 0.0035);
    xs.sort((a, b) => a - b);
    for (const x of xs) {
      let t = sTop(x), b = sBot(x), w = sW(x);
      // kıç ucunda hafif yuvarlatma
      const e = x < XB + 0.004 ? 1 - Math.pow((XB + 0.004 - x) / 0.004, 2) * 0.03 : 1;
      const hh = (t - b) / 2 * e, yc = (t + b) / 2;
      st.push({ x, yc, hh, hw: w * e, n: x < -0.1 ? 2.3 : 2.6, nb: 2.2 });
    }
    const stock = add(loft(st, 36, { warp, capStart: true, capEnd: false }), wood);
    stock.name = 'dipcik';
    // lastik dipçik pedi (arkası hafif yuvarlak, önünde ince ara levha basamağı)
    const yc0 = (sTop(XB) + sBot(XB)) / 2, hh0 = (sTop(XB) - sBot(XB)) / 2, hw0 = sW(XB);
    const ps = [];
    const pad = [[XB - 0.0245, .90, .88], [XB - 0.0238, .955, .94], [XB - 0.0225, .985, .975], [XB - 0.0200, 1.0, 1.0], [XB - 0.0065, 1.006, 1.006], [XB - 0.0035, 1.006, 1.006], [XB - 0.0020, .975, .975], [XB - 0.0008, .975, .975], [XB, .975, .975]];
    for (const [x, sh, sw] of pad) ps.push({ x, yc: yc0, hh: hh0 * 0.97 * sh, hw: hw0 * 0.97 * sw, n: 2.3, nb: 2.2 });
    add(loft(ps, 40, { warp, capStart: true, capEnd: false }), M.rubber).name = 'dipcikPedi';
    // askı halkası saplaması (dipçik altı)
    const sx = -0.21, sy = sBot(sx);
    const stud = new THREE.CylinderGeometry(0.0035, 0.0045, 0.008, 12); add(stud, M.steel, warp(sx, sy), sy - 0.002, 0);
  }

  // ---------- NAMLU ----------
  {
    const g = K.lathe([
      [0.226, 0.0001], [0.226, 0.0148], [0.262, 0.0148], [0.2635, 0.0140], [0.268, 0.0124], [0.30, 0.0116], [0.45, 0.0110],
      [0.62, 0.0106], [0.6585, 0.0106], [0.660, 0.0100], [0.660, 0.0093], [0.645, 0.0093],
    ], 28);
    add(g, M.blued, 0, BY, 0).name = 'namlu';
    const bc = K.boreCap(0.0093); bc.position.set(0.6452, BY, 0); root.add(bc);
    // havalandırmalı nişangah rayı (direkler tek profil)
    const yt = BY + 0.0172, yb = yt - 0.0019, yp = BY + 0.0098, x0 = 0.268, x1 = 0.6565, w = 0.0048;
    const pts = [[x0, yb], [x0 + 0.003, yt], [x1, yt], [x1, yb]];
    const posts = []; for (let px = x1 - 0.008; px > x0 + 0.01; px -= 0.032) posts.push(px);
    for (const px of posts) pts.push([px + w / 2, yb], [px + w / 2, yp], [px - w / 2, yp], [px - w / 2, yb]);
    add(K.profile(pts, 0.0068, 0.0005, 2), M.blued);
    // arpacık boncukları
    add(new THREE.SphereGeometry(0.0021, 14, 10), M.brass, 0.6535, yt + 0.0012, 0);
    add(new THREE.SphereGeometry(0.0011, 10, 8), M.steel, 0.47, yt + 0.0006, 0);
    // namlu kulağı (şarjör kapağına oturur)
    const lg = new THREE.Shape();
    lg.moveTo(0.570, MY); lg.lineTo(0.574, BY - 0.004); lg.quadraticCurveTo(0.586, BY + 0.002, 0.598, BY - 0.004); lg.lineTo(0.600, MY); lg.closePath();
    add(K.shapeGeo(lg, 0.0150, 0.0015, 3), M.blued);
  }

  // ---------- TÜP ŞARJÖR ----------
  {
    add(K.tube(0.0112, 0.36, 28), M.blued, 0.226 + 0.18, MY, 0).name = 'sarjor';
    const P = [[0.585, 0.0001], [0.585, 0.0112], [0.587, 0.0121], [0.592, 0.0122]];
    for (let x = 0.594; x < 0.618; x += 0.0024) P.push([x, 0.0122], [x + 0.0004, 0.0128], [x + 0.0016, 0.0128], [x + 0.0020, 0.0122]);
    P.push([0.620, 0.0122], [0.6235, 0.0114], [0.6255, 0.0092], [0.626, 0.0001]);
    add(K.lathe(P, 20), M.blued, 0, MY, 0).name = 'sarjorKapagi';
    // ön askı halkası
    const ring = new THREE.TorusGeometry(0.0085, 0.0014, 8, 20); ring.rotateY(Math.PI / 2);
    add(ring, M.steel, 0.622, MY - 0.0195, 0);
    add(new THREE.CylinderGeometry(0.0025, 0.0025, 0.009, 10), M.steel, 0.622, MY - 0.0115, 0);
  }

  // ---------- POMPA KOLU (ayrı grup) ----------
  const pump = new THREE.Group(); pump.name = 'pompa'; root.add(pump);
  {
    const x0 = 0.279, x1 = 0.479, yc = MY - 0.0015, HH = 0.0218, HW = 0.0228;
    const grooves = []; for (let i = 0; i < 11; i++) grooves.push(0.312 + i * 0.0128);
    const xs = new Set();
    for (let x = x0; x <= x1 + 1e-6; x += 0.006) xs.add(+x.toFixed(4));
    for (const g of grooves) for (const d of [-0.0032, -0.0016, 0, 0.0016, 0.0032]) xs.add(+(g + d).toFixed(4));
    for (const d of [0.0008, 0.0022, 0.0045, 0.008]) { xs.add(+(x0 + d).toFixed(4)); xs.add(+(x1 - d).toFixed(4)); }
    const st = [...xs].filter(x => x >= x0 && x <= x1).sort((a, b) => a - b).map(x => {
      let k = 1;
      for (const g of grooves) { const d = (x - g) / 0.0013; k -= 0.075 * Math.exp(-d * d); }
      // uçlarda yuvarlatılmış kenar
      const er = 0.009, de = Math.min(x - x0, x1 - x);
      if (de < er) k *= 0.84 + 0.16 * Math.sqrt(1 - Math.pow(1 - de / er, 2));
      // hafif bel (ortası 1 mm ince)
      const m = (x - (x0 + x1) / 2) / ((x1 - x0) / 2); k *= 1 - 0.03 * (1 - m * m);
      return { x, yc, hh: HH * k, hw: HW * k, n: 2.4, nb: 2.1 };
    });
    add(loft(st, 26, { uvv: 2.6 }), wood, 0, 0, 0, pump).name = 'pompaKolu';
    // ön somun ve arka bilezik (çelik)
    add(K.lathe([[0.4785, 0.0001], [0.4785, 0.0128], [0.4845, 0.0126], [0.4855, 0.0118], [0.4855, 0.0001]], 24), M.steel, 0, MY, 0, pump);
    // hareket kolları (gövdeye girer)
    for (const z of [-1, 1]) add(rb(0.095, 0.0042, 0.0016, 0.0007), M.steel, 0.2345, MY + 0.0035, z * 0.0121, pump);
    add(K.lathe([[0.2742, 0.0001], [0.2742, 0.0127], [0.2795, 0.0127], [0.2795, 0.0001]], 24), M.blued, 0, MY, 0, pump);
  }

  K.finish(root, 'Pompali');
  const muzzle = new THREE.Vector3(MUZ, BY, 0);
  const eject = new THREE.Vector3(0.162, 0.0415, RW / 2 + 0.001);
  return { object: root, muzzle, eject, parts: { pump } };
}
