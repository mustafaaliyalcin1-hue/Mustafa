// ============================================================
//  Tepetaklak · SNIPER (sürgü mekanizmalı hassas atış tüfeği) – prosedürel, özgün tasarım
//  SÖZLEŞME (değiştirme): export const meta, export default build(THREE, K, opt) → { object, muzzle, eject, parts }
//  Metre, +X namlu yönü, +Y yukarı, +Z sağ yan (sürgü kolu ve kovan penceresi sağda).
//  Orijin: tabanca kabzasının ortası. muzzle: namlu freninin ucu. eject: kovan penceresi.
//  parts: bolt (sürgü; X ekseninde döner, -X'e çekilir), bipodL/bipodR (Z ekseninde döner;
//         katlı: bacaklar +X yönünde; açmak için rotation.z = -PI/2), scope (dürbün grubu).
//  Marka, logo, yazı yok.
// ============================================================
export const meta = { ad: 'Sniper', uzunluk: 1.244 };

export default function build(THREE, K, opt = {}) {
  const M = K.mat, PI = Math.PI, TAU = PI * 2;
  const root = new THREE.Group(); root.name = 'Sniper';
  const BY = 0.075;          // namlu ekseni yüksekliği
  const YS = 0.150;          // dürbün ekseni
  const RT = 0.1065;         // ray dişlerinin üstü

  // ---------- malzemeler ----------
  const tan = M.polymerTan.clone(); tan.name = 'SasiToprak'; tan.color.set(0x7a6950); tan.roughness = .6; tan.metalness = .12;
  if (tan.normalScale) tan.normalScale.set(.22, .22);
  const tanStock = M.polymerTan.clone(); tanStock.name = 'DipcikToprak'; tanStock.color.set(0x76654c);
  const recMat = M.anodized.clone(); recMat.side = THREE.DoubleSide;
  const white = new THREE.MeshStandardMaterial({ name: 'Isaret', color: 0xd8d8d0, roughness: .5 });
  const red = new THREE.MeshStandardMaterial({ name: 'Kirmizi', color: 0x9a1a14, roughness: .45 });

  // ---------- yardımcılar ----------
  const add = (geo, mat, parent = root, x = 0, y = 0, z = 0) => K.mesh(geo, mat, x, y, z, parent);
  // Birden çok geometriyi tek geometriye birleştir (mesh sayısını düşük tutmak için)
  function merge(list) {
    let n = 0; const gs = list.map(g => { g = g.index ? g.toNonIndexed() : g; if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return g; });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
    for (const g of gs) { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); o += c; }
    const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.BufferAttribute(N, 3)); m.setAttribute('uv', new THREE.BufferAttribute(U, 2)); return m;
  }
  const at = (g, x = 0, y = 0, z = 0) => { g.translate(x, y, z); return g; };
  // Ucuz yuvarlatılmış kutu (küçük parçalar için; az üçgen)
  const rb = (w, h, d, r = .002, b = .0007) => {
    b = Math.min(b, d * .4, w * .2, h * .2); const W = w - 2 * b, H = h - 2 * b; r = Math.max(0, Math.min(r - b, W / 2 - 1e-5, H / 2 - 1e-5));
    const s = new THREE.Shape(), x = -W / 2, y = -H / 2;
    s.moveTo(x + r, y); s.lineTo(x + W - r, y); s.quadraticCurveTo(x + W, y, x + W, y + r); s.lineTo(x + W, y + H - r); s.quadraticCurveTo(x + W, y + H, x + W - r, y + H);
    s.lineTo(x + r, y + H); s.quadraticCurveTo(x, y + H, x, y + H - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-4, d - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 2 });
    g.translate(0, 0, -(d - 2 * b) / 2); g.computeVertexNormals(); return K.uv10(g);
  };
  const shp = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
  // Z yönünde silindir (pim, vida başı)
  const zcyl = (r, len, seg = 12) => { const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateX(PI / 2); return g; };
  // Y yönünde silindir
  const ycyl = (r, len, seg = 16, r2 = r) => new THREE.CylinderGeometry(r2, r, len, seg);
  // İki nokta arasında çubuk
  function rod(a, b, r1, r2, seg = 12) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const g = new THREE.CylinderGeometry(r2, r1, L, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    const m = A.add(B).multiplyScalar(.5); g.translate(m.x, m.y, m.z); return g;
  }
  // Tırtıklı (dişli kesitli) düğme: Z ekseninde, ortalı
  function knurl(r, h, teeth = 36, depth = .0007, bevel = .0006) {
    const s = new THREE.Shape();
    for (let i = 0; i < teeth * 2; i++) { const a = i / (teeth * 2) * TAU, rr = i % 2 ? r - depth : r; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? s.lineTo(x, y) : s.moveTo(x, y); }
    s.closePath(); return K.shapeGeo(s, h, bevel, 1);
  }
  // Açılı lathe (X ekseni; phi=0 → +Z yönü, phi -PI/2 → +Y)
  function latheArc(pts, seg, phiStart, phiLen) {
    const g = new THREE.LatheGeometry(pts.map(([x, r]) => new THREE.Vector2(r, x)), seg, phiStart, phiLen);
    g.rotateZ(-PI / 2); g.computeVertexNormals(); return g;
  }
  // Oluklu (fluted) namlu: profil [[x,r]], olukların x aralığı, oluk sayısı, derinlik
  function fluted(prof, f0, f1, n, depth, seg) {
    const R = x => { for (let i = 1; i < prof.length; i++) if (x <= prof[i][0]) { const [x0, r0] = prof[i - 1], [x1, r1] = prof[i]; return r0 + (r1 - r0) * (x - x0) / (x1 - x0); } return prof[prof.length - 1][1]; };
    const xs = new Set(prof.map(p => +p[0].toFixed(5)));
    for (let x = f0 + .02; x <= f1 - .02; x += .02) xs.add(+x.toFixed(5));
    for (const e of [f0, f1]) for (const d of [-.003, 0, .003, .007, -.007, .012, -.012]) xs.add(+(e + d).toFixed(5));
    const X = [...xs].sort((a, b) => a - b);
    const ramp = x => { const a = Math.min(1, Math.max(0, (x - f0) / .012)), b = Math.min(1, Math.max(0, (f1 - x) / .012)); const t = Math.min(a, b); return Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t))); };
    const per = TAU / n, w = .36;
    const pos = [], idx = [];
    for (const x of X) for (let j = 0; j <= seg; j++) {
      const th = j / seg * TAU; let t = ((th + per / 2) % per) / per - .5; let f = Math.abs(t) < w / 2 ? Math.sqrt(1 - (2 * t / w) ** 2) : 0;
      const r = R(x) - depth * ramp(x) * f; pos.push(x, r * Math.cos(th), r * Math.sin(th));
    }
    const C = seg + 1;
    for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * C + j, b = a + 1, c = a + C, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // dikiş normallerini eşitle
    const N = g.attributes.normal; for (let i = 0; i < X.length; i++) { const a = i * C, b = a + seg; const nx = N.getX(a) + N.getX(b), ny = N.getY(a) + N.getY(b), nz = N.getZ(a) + N.getZ(b), l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(a, nx / l, ny / l, nz / l); N.setXYZ(b, nx / l, ny / l, nz / l); }
    return g;
  }
  // Picatinny benzeri ray (birleşik tek geometri): x0..x1, gövde tabanı yb, gövde üstü yt
  function railGeo(x0, x1, yb, yt) {
    const L = x1 - x0, gs = [];
    const body = K.shapeGeo(shp([[-.0079, yb], [.0079, yb], [.0079, yt - .0012], [.0105, yt - .0006], [.0105, yt], [-.0105, yt], [-.0105, yt - .0006], [-.0079, yt - .0012]]), L, .0005, 1);
    body.rotateY(PI / 2); body.translate(x0 + L / 2, 0, 0); gs.push(body);
    const tooth = shp([[-.0079, 0], [.0079, 0], [.0105, .0012], [.0105, .0022], [.0082, .0035], [-.0082, .0035], [-.0105, .0022], [-.0105, .0012]]);
    for (let x = x0 + .0035; x + .0052 < x1; x += .01) { const g = K.shapeGeo(tooth, .0052, .0004, 1); g.rotateY(PI / 2); g.translate(x + .0026, yt, 0); gs.push(g); }
    return merge(gs);
  }

  // =========================================================
  //  ŞASİ (alüminyum, toprak rengi seramik kaplama)
  // =========================================================
  const chassis = shp([
    [-0.075, 0.034], [-0.075, 0.060], [-0.031, 0.060], [-0.025, 0.066], [-0.022, 0.0745], [0.022, 0.0745], [0.028, 0.068], [0.112, 0.068], [0.118, 0.0745], [0.190, 0.0745], [0.192, 0.052], [0.186, 0.044],
    [0.170, 0.040], [0.168, -0.006], [0.162, -0.012], [0.081, -0.012], [0.075, -0.006], [0.075, 0.028], [-0.030, 0.028], [-0.060, 0.030]
  ]);
  add(K.shapeGeo(chassis, 0.046, 0.0025, 2), tan);
  // şasi yan yüzündeki hafifletme cepleri (koyu, sığ) + vidalar
  {
    const gs = [];
    for (const s of [1, -1]) {
      for (const [x0, x1, y0, y1] of [[0.090, 0.150, 0.006, 0.030], [0.090, 0.150, 0.036, 0.050]]) {
        const g = rb(x1 - x0, y1 - y0, 0.002, 0.003, 1); g.translate((x0 + x1) / 2, (y0 + y1) / 2, s * 0.0233); gs.push(g);
      }
    }
    add(merge(gs), M.polymerSmooth);
    const ps = [];
    for (const s of [1, -1]) for (const [x, y] of [[-0.062, 0.046], [0.012, 0.050], [0.178, 0.058], [0.120, 0.000]]) ps.push(at(zcyl(0.0032, 0.002, 10), x, y, s * 0.0243));
    add(merge(ps), M.steel);
  }

  // ---------- gövde (receiver): kovan penceresi sağ üstte açık ----------
  {
    const r = 0.0172;
    const rear = latheArc([[-0.068, 0], [-0.068, 0.013], [-0.066, r], [0.030, r], [0.030, 0.012]], 32, 0, TAU);
    const front = latheArc([[0.110, 0.012], [0.110, r], [0.172, r], [0.176, 0.015], [0.176, 0]], 32, 0, TAU);
    const port = latheArc([[0.030, r], [0.110, r]], 26, 0.12, TAU - 1.2);   // açıklık ≈ φ -1.08..0.12 (sağ üst)
    const g = merge([rear, front]); g.translate(0, BY, 0);
    add(g, M.anodized); port.translate(0, BY, 0); add(port, recMat);
    // pencere iç kenar dudakları
    add(merge([at(new THREE.BoxGeometry(0.080, 0.0016, 0.003), 0.070, BY + 0.0085, 0.0145), at(new THREE.BoxGeometry(0.003, 0.016, 0.004), 0.0305, BY + 0.007, 0.0135), at(new THREE.BoxGeometry(0.003, 0.016, 0.004), 0.1095, BY + 0.007, 0.0135)]), M.anodized);
    // emniyet mandalı (sağ arka)
    add(rb(0.014, 0.006, 0.004, 0.0015), M.steel, root, -0.066, 0.064, 0.0245);
  }

  // ---------- ray (gövde + el kundağı boyunca tek parça) ----------
  add(railGeo(-0.064, 0.488, 0.089, 0.103), M.anodized);

  // =========================================================
  //  NAMLU (ağır profil, oluklu) + NAMLU FRENİ
  // =========================================================
  const bprof = [[0.172, 0.0158], [0.250, 0.0156], [0.520, 0.0135], [0.790, 0.0112], [0.794, 0.0104], [0.802, 0.0104]];
  add(fluted(bprof, 0.525, 0.770, 6, 0.0026, 54), M.parkerized, root).position.y = BY;
  {
    // kontra somun + fren gövdesi
    const nut = K.lathe([[0.792, 0], [0.792, 0.0118], [0.7935, 0.0132], [0.8005, 0.0132], [0.802, 0.0118], [0.802, 0.0115], [0.816, 0.0115], [0.816, 0]], 28);
    nut.translate(0, BY, 0); add(nut, M.parkerized);
    const s = new THREE.Shape(); const x0 = 0.812, x1 = 0.887, h = 0.0128, rr = 0.004;
    s.moveTo(x0, -h); s.lineTo(x1 - rr, -h); s.quadraticCurveTo(x1, -h, x1, -h + rr); s.lineTo(x1, h - rr); s.quadraticCurveTo(x1, h, x1 - rr, h); s.lineTo(x0, h); s.closePath();
    for (const [a, b] of [[0.8215, 0.8355], [0.8425, 0.8565], [0.8635, 0.8755]]) {
      const p = new THREE.Path(), hy = 0.0082, cr = 0.002; p.moveTo(a + cr, -hy); p.lineTo(b - cr, -hy); p.quadraticCurveTo(b, -hy, b, -hy + cr); p.lineTo(b, hy - cr); p.quadraticCurveTo(b, hy, b - cr, hy); p.lineTo(a + cr, hy); p.quadraticCurveTo(a, hy, a, hy - cr); p.lineTo(a, -hy + cr); p.quadraticCurveTo(a, -hy, a + cr, -hy); s.holes.push(p);
    }
    const brake = K.shapeGeo(s, 0.0265, 0.0018, 2); brake.translate(0, BY, 0);
    add(brake, M.parkerized);
    // üstte gaz tahliye delikleri (koyu)
    const tops = []; for (const x of [0.8285, 0.8495, 0.8695]) tops.push(at(zcyl(0.0024, 0.001, 10).rotateX(PI / 2), x, BY + 0.0148, 0));
    add(merge(tops), M.bore);
    // iç perdeler (portlardan görünür) ve ağız deliği
    const baffles = []; for (const x of [0.8385, 0.8595, 0.8790]) baffles.push(at(K.lathe([[x - 0.002, 0.0045], [x - 0.002, 0.0128], [x + 0.002, 0.0128], [x + 0.002, 0.0045], [x - 0.0019, 0.0045]], 20), 0, BY, 0));
    add(merge(baffles), M.parkerized);
    const bc = K.boreCap(0.0046); bc.position.set(0.8885, BY, 0); root.add(bc);
    const bc2 = K.boreCap(0.0045); bc2.position.set(0.8205, BY, 0); root.add(bc2);
  }

  // =========================================================
  //  EL KUNDAĞI (sekizgen kesitli tüp, M-LOK benzeri yuvalar)
  // =========================================================
  {
    const hw = 0.027, hh = 0.026, c = 0.009;
    const s = shp([[-hw + c, -hh], [hw - c, -hh], [hw, -hh + c], [hw, hh - c], [hw - c, hh], [-hw + c, hh], [-hw, hh - c], [-hw, -hh + c]]);
    const hp = new THREE.Path(); hp.absarc(0, 0, 0.0195, 0, TAU, true); s.holes.push(hp);
    const L = 0.312, g = K.shapeGeo(s, L, 0.0022, 2); g.rotateY(PI / 2); g.translate(0.180 + L / 2, BY, 0);
    add(g, tan);
    // yuvalar: yanlarda ve alt pahlarda
    const sl = [];
    for (let i = 0; i < 6; i++) {
      const x = 0.215 + i * 0.044;
      for (const z of [1, -1]) { const b = rb(0.032, 0.0075, 0.002, 0.0037, 1); b.translate(x, BY + 0.004, z * (hw + 0.0013)); sl.push(b); }
      if (i > 0 && i < 5) for (const z of [1, -1]) { const b = rb(0.032, 0.0062, 0.002, 0.003, 1); b.rotateX(z * PI / 4); b.translate(x, BY - hh + c / 2 + 0.0006, z * (hw - c / 2 + 0.0006)); sl.push(b); }
    }
    add(merge(sl), M.bore);
    // ön uç kapağı (koyu halka)
    add(K.lathe([[0.4915, 0.0196], [0.4915, 0.022], [0.494, 0.022], [0.494, 0.0196]], 24), M.anodized, root, 0, BY, 0);
    // askı halkası yuvası (QD) sol yan
    add(zcyl(0.0068, 0.004, 16), M.anodized, root, 0.455, BY - 0.012, -0.0295);
    add(zcyl(0.0042, 0.0012, 14), M.bore, root, 0.455, BY - 0.012, -0.0318);
  }

  // =========================================================
  //  KABZA, TETİK KORKULUĞU, TETİK, ŞARJÖR
  // =========================================================
  {
    const s = new THREE.Shape();
    s.moveTo(0.027, 0.031);
    s.quadraticCurveTo(0.024, 0.010, 0.017, -0.006);      // ön üst
    s.quadraticCurveTo(0.015, -0.016, 0.019, -0.026);     // parmak çıkıntısı
    s.quadraticCurveTo(0.012, -0.040, 0.004, -0.058);
    s.quadraticCurveTo(-0.002, -0.072, -0.004, -0.080);   // alt ön
    s.quadraticCurveTo(-0.020, -0.084, -0.050, -0.077);   // taban
    s.quadraticCurveTo(-0.056, -0.074, -0.054, -0.064);
    s.quadraticCurveTo(-0.034, -0.026, -0.024, 0.004);    // arka sırt
    s.quadraticCurveTo(-0.020, 0.018, -0.034, 0.026);     // avuç dayanağı
    s.quadraticCurveTo(-0.046, 0.031, -0.050, 0.031);
    s.lineTo(-0.020, 0.031); s.closePath();
    add(K.shapeGeo(s, 0.031, 0.006, 3), M.polymer);
    // kabza alt kapağı
    const cap = new THREE.Shape(); cap.moveTo(-0.004, -0.0795); cap.quadraticCurveTo(-0.020, -0.0835, -0.050, -0.0765); cap.lineTo(-0.051, -0.0805); cap.quadraticCurveTo(-0.020, -0.0875, -0.003, -0.0835); cap.closePath();
    add(K.shapeGeo(cap, 0.028, 0.0015, 1), M.polymerSmooth);
  }
  {
    const s = new THREE.Shape();
    s.moveTo(0.004, 0.030); s.lineTo(0.068, 0.030); s.lineTo(0.068, 0.002); s.quadraticCurveTo(0.068, -0.013, 0.052, -0.013); s.lineTo(0.004, -0.013); s.closePath();
    const h = new THREE.Path(); h.moveTo(0.020, 0.0285); h.lineTo(0.0595, 0.0285); h.lineTo(0.0595, 0.002); h.quadraticCurveTo(0.0595, -0.0055, 0.051, -0.0055); h.lineTo(0.020, -0.0055); h.closePath(); s.holes.push(h);
    add(K.shapeGeo(s, 0.013, 0.0018, 2), M.anodized);
    const t = new THREE.Shape();
    t.moveTo(0.041, 0.0295); t.lineTo(0.047, 0.0295); t.quadraticCurveTo(0.048, 0.012, 0.040, 0.0025); t.lineTo(0.0355, 0.004); t.quadraticCurveTo(0.042, 0.013, 0.0395, 0.0295); t.closePath();
    add(K.shapeGeo(t, 0.0065, 0.0012, 2), M.steel);
    // şarjör bırakma mandalı
    add(rb(0.004, 0.020, 0.014, 0.0015), M.steel, root, 0.0715, 0.012, 0);
  }
  {
    const g = new THREE.Group(); g.position.set(0.122, -0.012, 0); g.rotation.z = 0.03; root.add(g);
    add(rb(0.078, 0.040, 0.028, 0.003), M.polymer, g, 0, -0.018, 0);
    add(rb(0.086, 0.008, 0.032, 0.003), M.polymerSmooth, g, -0.001, -0.040, 0);
    const rib = []; for (const z of [1, -1]) for (let i = 0; i < 3; i++) { const b = rb(0.062, 0.002, 0.002, 0.0008, 1); b.translate(0, -0.010 - i * 0.009, z * 0.0143); rib.push(b); }
    add(merge(rib), M.polymerSmooth, g);
  }

  // =========================================================
  //  DİPÇİK (katlanır menteşe, iskelet gövde, yanak yastığı, lastik ped)
  // =========================================================
  {
    add(rb(0.014, 0.034, 0.040, 0.002), M.anodized, root, -0.081, 0.043, 0);
    add(ycyl(0.0062, 0.040, 16), M.anodized, root, -0.081, 0.043, -0.0215);
    add(merge([at(ycyl(0.0066, 0.004, 16), -0.081, 0.065, -0.0215), at(ycyl(0.0066, 0.004, 16), -0.081, 0.021, -0.0215)]), M.steel);

    const st = new THREE.Shape();
    st.moveTo(-0.087, 0.024); st.lineTo(-0.087, 0.056); st.lineTo(-0.118, 0.056); st.quadraticCurveTo(-0.128, 0.056, -0.134, 0.066);
    st.lineTo(-0.138, 0.072); st.lineTo(-0.316, 0.072); st.lineTo(-0.321, 0.068); st.lineTo(-0.321, -0.066); st.lineTo(-0.315, -0.072);
    st.lineTo(-0.262, -0.069); st.lineTo(-0.250, -0.061); st.quadraticCurveTo(-0.170, -0.030, -0.115, 0.012); st.quadraticCurveTo(-0.100, 0.024, -0.087, 0.024);
    const ho = new THREE.Path();
    ho.moveTo(-0.148, 0.0585); ho.lineTo(-0.298, 0.0585); ho.quadraticCurveTo(-0.306, 0.0585, -0.306, 0.051); ho.lineTo(-0.306, -0.050);
    ho.quadraticCurveTo(-0.306, -0.057, -0.298, -0.0565); ho.lineTo(-0.270, -0.050); ho.quadraticCurveTo(-0.192, -0.020, -0.150, 0.010);
    ho.quadraticCurveTo(-0.140, 0.020, -0.141, 0.042); ho.quadraticCurveTo(-0.141, 0.0585, -0.148, 0.0585);
    st.holes.push(ho);
    add(K.shapeGeo(st, 0.038, 0.004, 3), tanStock);

    // yanak yastığı + ayar dikmeleri + kilit düğmesi
    const ch = new THREE.Shape();
    ch.moveTo(-0.146, 0.0805); ch.lineTo(-0.289, 0.0805); ch.quadraticCurveTo(-0.293, 0.0805, -0.293, 0.088); ch.lineTo(-0.292, 0.100);
    ch.quadraticCurveTo(-0.290, 0.1085, -0.280, 0.1085); ch.lineTo(-0.172, 0.1085); ch.quadraticCurveTo(-0.152, 0.1085, -0.144, 0.094); ch.closePath();
    add(K.shapeGeo(ch, 0.036, 0.0055, 3), tanStock);
    add(merge([at(ycyl(0.0036, 0.016, 12), -0.168, 0.077, 0), at(ycyl(0.0036, 0.016, 12), -0.268, 0.077, 0)]), M.steel);
    add(merge([at(knurl(0.0072, 0.008, 14, 0.0009, 0.0008), -0.218, 0.064, -0.0225), at(zcyl(0.003, 0.004, 10), -0.218, 0.064, -0.0185)]), M.polymer);
    // arka askı yuvası (QD) sağ/sol
    add(merge([at(zcyl(0.0068, 0.044, 16), -0.292, -0.040, 0)]), M.anodized);
    add(merge([at(zcyl(0.0042, 0.0012, 14), -0.292, -0.040, 0.0222), at(zcyl(0.0042, 0.0012, 14), -0.292, -0.040, -0.0222)]), M.bore);

    // boy ayar ara plakası + lastik dipçik pedi
    add(K.shapeGeo(shp([[-0.321, -0.068], [-0.328, -0.068], [-0.328, 0.071], [-0.321, 0.071]]), 0.038, 0.0012, 1), M.anodized);
    const bp = new THREE.Shape();
    bp.moveTo(-0.3285, -0.071); bp.quadraticCurveTo(-0.343, -0.073, -0.347, -0.060); bp.quadraticCurveTo(-0.351, 0.004, -0.348, 0.064);
    bp.quadraticCurveTo(-0.345, 0.076, -0.3285, 0.074); bp.closePath();
    add(K.shapeGeo(bp, 0.043, 0.006, 3), M.rubber);
    const gr = []; for (let i = 0; i < 9; i++) { const b = new THREE.BoxGeometry(0.0012, 0.0016, 0.032); b.translate(-0.3488, -0.040 + i * 0.010, 0); gr.push(b); }
    add(merge(gr), M.polymerSmooth);
  }

  // =========================================================
  //  SÜRGÜ (bolt) – ayrı grup, eksen namlu ekseni
  // =========================================================
  const bolt = new THREE.Group(); bolt.name = 'bolt'; bolt.position.set(-0.050, BY, 0); root.add(bolt);
  {
    // gövde (pencereden görünür), üzerinde helezon yerine boyuna oluklar
    add(fluted([[-0.004, 0.0098], [0.214, 0.0098]], 0.060, 0.150, 4, 0.0016, 24), M.steel, bolt);
    add(K.lathe([[0.214, 0], [0.214, 0.0098]], 20), M.steel, bolt);
    // arka kapak (shroud)
    add(K.lathe([[-0.050, 0], [-0.050, 0.0055], [-0.047, 0.0092], [-0.032, 0.0116], [-0.020, 0.0128], [-0.006, 0.0128], [-0.004, 0.0122], [-0.004, 0]], 28), M.anodized, bolt);
    add(K.lathe([[-0.0515, 0], [-0.0515, 0.0022], [-0.0495, 0.0024], [-0.0495, 0]], 12), red, bolt);   // kurma göstergesi
    // kol kökü, sap ve topuz
    add(K.lathe([[-0.010, 0.0099], [-0.010, 0.0122], [0.008, 0.0122], [0.008, 0.0099]], 24), M.steel, bolt);
    const a = [-0.001, -0.002, 0.010], b = [-0.020, -0.025, 0.052];
    add(merge([rod(a, b, 0.0050, 0.0042, 12), at(new THREE.SphereGeometry(0.0062, 14, 10), ...a)]), M.steel, bolt);
    const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    const kc = new THREE.Vector3(...b).addScaledVector(dir, 0.010);
    const kn = merge([knurl(0.0105, 0.020, 22, 0.0011, 0.0012), K.lathe([[-0.0105, 0], [-0.0105, 0.009], [-0.0095, 0.0102], [0.0095, 0.0102], [0.0105, 0.009], [0.0105, 0]], 22).rotateY(-PI / 2)]);
    kn.applyQuaternion(q); kn.translate(kc.x, kc.y, kc.z); add(kn, M.polymer, bolt);
    const kcap = K.lathe([[0, 0], [0, 0.0095], [0.0012, 0.0085], [0.002, 0]], 20).rotateY(-PI / 2); kcap.translate(0, 0, 0.0105); kcap.applyQuaternion(q); kcap.translate(kc.x, kc.y, kc.z);
    add(kcap, M.steel, bolt);
  }

  // =========================================================
  //  DÜRBÜN (scope) – grup
  // =========================================================
  const scope = new THREE.Group(); scope.name = 'scope'; scope.position.set(0.030, YS, 0); root.add(scope);
  {
    const body = K.lathe([
      [-0.172, 0], [-0.172, 0.0165], [-0.181, 0.0172], [-0.182, 0.0205], [-0.180, 0.0216], [-0.162, 0.0216], [-0.160, 0.0204], [-0.124, 0.0200],
      [-0.122, 0.0206], [-0.101, 0.0206], [-0.096, 0.0190], [-0.086, 0.0160], [-0.080, 0.0151], [0.098, 0.0151], [0.108, 0.0158],
      [0.140, 0.0262], [0.150, 0.0282], [0.153, 0.0286], [0.196, 0.0286], [0.199, 0.0279], [0.200, 0.0250], [0.193, 0.0246], [0.193, 0]
    ], 40);
    add(body, M.anodized, scope);
    // göz merceği ve diyoptri halkası tırtığı, büyütme halkası tırtığı + kol
    add(knurl(0.0222, 0.016, 48, 0.0008, 0.0006).rotateY(PI / 2).translate(-0.171, 0, 0), M.polymer, scope);
    add(knurl(0.0216, 0.017, 44, 0.0009, 0.0006).rotateY(PI / 2).translate(-0.1115, 0, 0), M.polymer, scope);
    add(rb(0.007, 0.010, 0.004, 0.0015).rotateX(-0.6).translate(-0.1115, 0.020, 0.013), M.polymer, scope);
    // mercekler (hafif içeride)
    const lf = new THREE.Mesh(new THREE.CircleGeometry(0.0246, 32).rotateY(PI / 2), M.lens); lf.position.x = 0.1935; scope.add(lf);
    const lr = new THREE.Mesh(new THREE.CircleGeometry(0.0166, 28).rotateY(-PI / 2), M.lens); lr.position.x = -0.1715; scope.add(lr);
    // ayar gövdesi (saddle)
    add(rb(0.046, 0.036, 0.040, 0.008, 0.0015), M.anodized, scope, 0.004, 0, 0);
    // yükseklik kulesi (üst)
    const el = merge([
      at(ycyl(0.0108, 0.008, 24), 0, 0.022, 0),
      at(knurl(0.0138, 0.017, 40, 0.0008, 0.0008).rotateX(-PI / 2), 0, 0.0345, 0),
      at(K.lathe([[0, 0], [0, 0.0128], [0.0015, 0.0120], [0.0025, 0.009], [0.0025, 0]], 28).rotateZ(PI / 2), 0, 0.0430, 0)
    ]);
    add(el, M.anodized, scope, 0.004, 0, 0);
    // yan rüzgâr kulesi (sağ, +Z)
    const wd = merge([
      at(zcyl(0.0102, 0.008, 24), 0, 0, 0.023),
      at(knurl(0.0124, 0.014, 36, 0.0008, 0.0008), 0, 0, 0.0335),
      at(zcyl(0.0112, 0.002, 24), 0, 0, 0.0412)
    ]);
    add(wd, M.anodized, scope, 0.004, 0, 0);
    // paralaks / odak düğmesi (sol, -Z) büyük çark
    const px = merge([at(zcyl(0.0100, 0.008, 24), 0, 0, -0.023), at(knurl(0.0185, 0.0075, 48, 0.0007, 0.0007), 0, 0, -0.0300), at(zcyl(0.0080, 0.004, 20), 0, 0, -0.0355)]);
    add(px, M.anodized, scope, 0.004, 0, 0);
    // ayar çizgileri (beyaz, yazısız)
    const tk = [];
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * TAU, l = i % 5 ? 0.0028 : 0.0045;
      tk.push(new THREE.BoxGeometry(0.0006, l, 0.0006).translate(0, 0.0251 + l / 2, 0.01385).applyMatrix4(new THREE.Matrix4().makeRotationY(a)).translate(0.004, 0, 0));
      tk.push(new THREE.BoxGeometry(0.0006, 0.0006, l).translate(0, 0.0125, 0.0280 + l / 2).applyMatrix4(new THREE.Matrix4().makeRotationZ(a)).translate(0.004, 0, 0));
    }
    tk.push(new THREE.BoxGeometry(0.0007, 0.0007, 0.005).translate(0.004 + 0.0135, 0.0185, 0));
    add(merge(tk), white, scope);
    // halkalar (rayı kavrayan pabuçlu) + sıkma cıvataları
    const rs = new THREE.Shape(), vb = RT - YS;
    rs.moveTo(-0.0145, vb - 0.0045); rs.lineTo(-0.0105, vb - 0.0045); rs.lineTo(-0.0105, vb); rs.lineTo(0.0105, vb); rs.lineTo(0.0105, vb - 0.0045); rs.lineTo(0.0145, vb - 0.0045);
    rs.lineTo(0.0145, -0.016); rs.absarc(0, 0, 0.0198, -0.82, PI + 0.82, false); rs.lineTo(-0.0145, vb - 0.0045);
    const rh = new THREE.Path(); rh.absarc(0, 0, 0.0152, 0, TAU, true); rs.holes.push(rh);
    const rings = [], bolts = [];
    for (const x of [-0.058, 0.074]) {
      const g = K.shapeGeo(rs, 0.020, 0.0014, 2); g.rotateY(PI / 2); g.translate(x, 0, 0); rings.push(g);
      bolts.push(at(new THREE.BoxGeometry(0.023, 0.0008, 0.0425), x, 0.0005, 0));   // halka ayrım çizgisi
      for (const dx of [-0.006, 0.006]) bolts.push(at(zcyl(0.0024, 0.0015, 8), x + dx, 0.0135, 0.0137), at(zcyl(0.0024, 0.0015, 8), x + dx, 0.0135, -0.0137));
      bolts.push(at(zcyl(0.0036, 0.036, 6), x, vb - 0.0025, 0), at(zcyl(0.0055, 0.004, 6), x, vb - 0.0025, 0.0165));
    }
    add(merge(rings), M.anodized, scope);
    add(merge(bolts), M.parkerized, scope);
  }

  // =========================================================
  //  İKİ AYAK (bipod) – bağlantı + katlanır bacaklar
  // =========================================================
  const PX = 0.452, PY = BY - 0.0405;
  add(rb(0.034, 0.012, 0.030, 0.003), M.anodized, root, PX - 0.006, BY - 0.0325, 0);
  add(merge([at(zcyl(0.0045, 0.050, 16), PX, PY, 0), at(knurl(0.0065, 0.006, 12, 0.0008, 0.0006), PX, PY, 0.028)]), M.parkerized);
  add(rb(0.018, 0.010, 0.010, 0.002), M.anodized, root, PX, PY - 0.002, 0);
  const legs = {};
  for (const [nm, z] of [['bipodL', -0.0165], ['bipodR', 0.0165]]) {
    const g = new THREE.Group(); g.name = nm; g.position.set(PX, PY, z); root.add(g); legs[nm] = g;
    add(rb(0.020, 0.013, 0.011, 0.003), M.anodized, g, 0.006, 0, 0);
    add(K.lathe([[0.014, 0], [0.014, 0.0058], [0.017, 0.0066], [0.128, 0.0066], [0.130, 0.0074], [0.137, 0.0074], [0.139, 0.0060], [0.139, 0]], 18), M.anodized, g);
    add(K.lathe([[0.139, 0.0047], [0.176, 0.0047], [0.176, 0]], 14), M.parkerized, g);
    const n = []; for (let i = 0; i < 4; i++) n.push(K.lathe([[0.143 + i * 0.008, 0.0049], [0.145 + i * 0.008, 0.0049]], 14));
    add(merge(n), M.anodized, g);
    add(K.lathe([[0.172, 0], [0.172, 0.0068], [0.180, 0.0075], [0.186, 0.0068], [0.190, 0.004], [0.191, 0]], 16), M.rubber, g);
    add(rb(0.012, 0.004, 0.006, 0.0012).translate(0.133, 0.0078, 0), M.steel, g);   // uzatma kilidi
  }

  // ---------- bitiş ----------
  K.finish(root, 'Sniper');
  const muzzle = new THREE.Vector3(0.8885, BY, 0);
  const eject = new THREE.Vector3(0.070, BY + 0.010, 0.0155);
  return { object: root, muzzle, eject, parts: { bolt, bipodL: legs.bipodL, bipodR: legs.bipodR, scope } };
}
