// Eym Dr. Arena 3D · Hafif Makineli (silah türü t=4) modeli.
// Ölçüler metre; namlu -Z yönünde, +Y yukarı, X silahın ince eni. Namlu ekseni y≈0.01.
// Parçalar profil (yan kesit) çıkarma + pah ile kurulur, sonra malzemeye göre tek geometride birleştirilir
// (her varyant en fazla 5 mesh). Geometriler modül düzeyinde önbelleğe alınır; malzemeler her çağrıda EYM.gunMats'tan gelir.
// Varyantlar: 0 Dengeli (kısa kılıf, teleskopik dipçik) · 1 Hafif (entegre susturucu, tel dipçik)
//             2 İsabetli (kırmızı nokta, dikey ön tutamak) · 3 Ağır (çift şarjör, namlu freni, sabit ağır dipçik)
(function () {
  'use strict';
  if (!window.THREE || !window.EYM || !window.EYM.guns) return;
  const T = window.THREE;
  const BY = 0.01; // namlu ekseninin yüksekliği

  // ---------- yardımcılar ----------

  // [a, b, r] noktalarındaki köşeleri r yarıçapıyla yuvarlar (ikinci derece eğri, n ara nokta)
  function yuvarla(pts) {
    const out = [], L = pts.length;
    for (let i = 0; i < L; i++) {
      const p = pts[i], r = p[2] || 0;
      if (!r) { out.push([p[0], p[1]]); continue; }
      const a = pts[(i - 1 + L) % L], b = pts[(i + 1) % L];
      const da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]);
      if (da < 1e-6 || db < 1e-6) { out.push([p[0], p[1]]); continue; }
      const k = Math.min(r, da * 0.45, db * 0.45), n = r >= 0.006 ? 2 : 1; // küçük köşe = pah, büyük köşe = yay
      const p1 = [p[0] + (a[0] - p[0]) / da * k, p[1] + (a[1] - p[1]) / da * k];
      const p2 = [p[0] + (b[0] - p[0]) / db * k, p[1] + (b[1] - p[1]) / db * k];
      for (let j = 0; j <= n; j++) {
        const t = j / n, u = 1 - t;
        out.push([u * u * p1[0] + 2 * u * t * p[0] + t * t * p2[0], u * u * p1[1] + 2 * u * t * p[1] + t * t * p2[1]]);
      }
    }
    return out;
  }

  // nokta listesinden (ve deliklerden) THREE.Shape; delik {c:[x,y,r]} ise daire
  function sekil(pts, holes) {
    const s = new T.Shape();
    yuvarla(pts).forEach((q, i) => (i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1])));
    (holes || []).forEach((h) => {
      const pa = new T.Path();
      if (h.c) pa.absarc(h.c[0], h.c[1], h.c[2], 0, Math.PI * 2, false);
      else yuvarla(h).forEach((q, i) => (i ? pa.lineTo(q[0], q[1]) : pa.moveTo(q[0], q[1])));
      s.holes.push(pa);
    });
    return s;
  }

  function cikar(shape, depth, b, cs) {
    return new T.ExtrudeGeometry(shape, {
      depth: depth, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * 0.9, bevelSegments: 1, curveSegments: cs || 8, steps: 1,
    });
  }

  // yan profil: noktalar [z, y, r?]; X ekseninde toplam w genişliğinde, x=0'a ortalı
  function yan(pts, w, b, holes, x) {
    b = b === undefined ? 0.002 : b;
    const depth = Math.max(0.0005, w - 2 * b);
    const g = cikar(sekil(pts, holes), depth, b);
    g.rotateY(-Math.PI / 2); // (z_şekil, y, derinlik) → (-derinlik, y, z)
    g.translate(depth / 2 + (x || 0), 0, 0);
    return g;
  }

  // ön profil: noktalar [x, y, r?]; Z ekseninde z1…z2 arasına çıkarılır
  function on(pts, z1, z2, b, holes) {
    b = b === undefined ? 0.0015 : b;
    const depth = Math.max(0.0005, z2 - z1 - 2 * b);
    const g = cikar(sekil(pts, holes), depth, b, 10);
    g.translate(0, 0, z1 + b);
    return g;
  }

  function kutu(w, h, d, x, y, z) { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }

  // Z eksenli silindir (z1…z2)
  function silZ(r, z1, z2, seg, x, y) {
    const g = new T.CylinderGeometry(r, r, Math.abs(z2 - z1), seg || 12);
    g.rotateX(Math.PI / 2); g.translate(x || 0, y === undefined ? BY : y, (z1 + z2) / 2);
    return g;
  }

  // X eksenli silindir (pim, düğme)
  function silX(r, len, x, y, z, seg) {
    const g = new T.CylinderGeometry(r, r, len, seg || 10);
    g.rotateZ(Math.PI / 2); g.translate(x, y, z);
    return g;
  }

  // Z eksenli torna: noktalar [yarıçap, ileri mesafe]; z0'dan -Z yönüne doğru
  function tornaZ(pts, z0, seg, y) {
    const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), seg || 14);
    g.rotateX(-Math.PI / 2); // lathe yüksekliği h → z = -h
    g.translate(0, y === undefined ? BY : y, z0);
    return g;
  }

  // Y eksenli torna (dikey tutamak): noktalar [yarıçap, y]
  function tornaY(pts, x, z, seg) {
    const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), seg || 12);
    g.translate(x, 0, z);
    return g;
  }

  // köşeleri yuvarlatılmış çizgi boyunca tel (tel dipçik)
  function tel(noktalar, r, kose, seg) {
    const V = (p) => new T.Vector3(p[0], p[1], p[2]);
    const yol = [];
    for (let i = 0; i < noktalar.length; i++) {
      const p = V(noktalar[i]);
      if (i === 0 || i === noktalar.length - 1) { yol.push(p); continue; }
      const a = V(noktalar[i - 1]), b = V(noktalar[i + 1]);
      const da = a.clone().sub(p), db = b.clone().sub(p);
      const k = Math.min(kose, da.length() * 0.45, db.length() * 0.45);
      const p1 = p.clone().add(da.normalize().multiplyScalar(k)), p2 = p.clone().add(db.normalize().multiplyScalar(k));
      for (let j = 0; j <= 3; j++) {
        const t = j / 3, u = 1 - t;
        yol.push(new T.Vector3().addScaledVector(p1, u * u).addScaledVector(p, 2 * u * t).addScaledVector(p2, t * t));
      }
    }
    const egri = new T.CatmullRomCurve3(yol, false, 'centripetal');
    return new T.TubeGeometry(egri, seg || 40, r, 5, false);
  }

  // aynı malzemeli geometrileri tek BufferGeometry'de toplar (BufferGeometryUtils r128 çekirdeğinde yok)
  function birlestir(list) {
    if (!list.length) return null;
    let n = 0;
    const gs = list.map((g0) => {
      const g = g0.index ? g0.toNonIndexed() : g0;
      if (!g.attributes.normal) g.computeVertexNormals();
      n += g.attributes.position.count;
      return g;
    });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
    let o = 0;
    gs.forEach((g) => {
      const c = g.attributes.position.count;
      P.set(g.attributes.position.array.subarray(0, c * 3), o * 3);
      N.set(g.attributes.normal.array.subarray(0, c * 3), o * 3);
      if (g.attributes.uv) U.set(g.attributes.uv.array.subarray(0, c * 2), o * 2);
      o += c;
    });
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(P, 3));
    out.setAttribute('normal', new T.BufferAttribute(N, 3));
    out.setAttribute('uv', new T.BufferAttribute(U, 2));
    out.computeBoundingBox(); out.computeBoundingSphere();
    list.forEach((g) => g.dispose());
    gs.forEach((g) => g.dispose());
    return out;
  }

  // Picatinny benzeri ray: z1<z2, y0 tabanı, yon +1 yukarı / -1 aşağı
  function ray(z1, z2, y0, w, yon) {
    const h = 0.007 * yon, t = 0.0065 * yon, pts = [[z2, y0], [z2, y0 + h]];
    for (let z = z2 - 0.005; z - 0.012 > z1 + 0.003; z -= 0.02) {
      pts.push([z, y0 + h], [z - 0.0015, y0 + h + t], [z - 0.0105, y0 + h + t], [z - 0.012, y0 + h]);
    }
    pts.push([z1, y0 + h], [z1, y0]);
    return yan(pts, w, 0);
  }

  // ---------- ortak parçalar ----------

  function govde(L, v) {
    // üst gövde (koyu metal), arkası yuvarlatılmış, önü pahlı
    L.d.push(yan([[0.158, -0.016], [0.158, 0.033, 0.012], [0.146, 0.046, 0.004], [-0.176, 0.046, 0.004], [-0.192, 0.032, 0.005], [-0.192, -0.016]], 0.054, 0.0035));
    // yan enderlik plakası: gövdeden 2 mm taşan açılı panel (iki yanda)
    L.a.push(yan([[0.134, -0.009], [0.134, 0.024, 0.006], [0.116, 0.036, 0.004], [0.036, 0.036], [0.02, 0.02, 0.004], [0.02, -0.009]], 0.058, 0.001));
    L.s.push(silX(0.0026, 0.0598, 0, 0.0, 0.122, 8), silX(0.0026, 0.0598, 0, 0.026, 0.044, 8));
    // ön tarafta ince enderlik şeridi (kılıfa bağlanan çizgi)
    L.a.push(yan([[-0.05, 0.03], [-0.17, 0.03], [-0.176, 0.024], [-0.056, 0.024]], 0.0575, 0.0008));
    // panel çizgisi (gövde ortası, polimer)
    L.p.push(yan([[0.15, -0.0045], [-0.186, -0.0045], [-0.186, -0.0075], [0.15, -0.0075]], 0.0556, 0));
    // alt gövde (polimer): şarjör yuvası + tetik korkuluğu, tetik boşluğu delik
    L.p.push(yan([[0.138, -0.012], [-0.128, -0.012], [-0.128, -0.03, 0.006], [-0.116, -0.044, 0.003], [-0.114, -0.094, 0.003], [-0.024, -0.094, 0.003],
      [-0.02, -0.07], [-0.012, -0.084, 0.008], [0.082, -0.084], [0.088, -0.05], [0.138, -0.05, 0.004]], 0.046, 0.0028,
      [[[-0.008, -0.05, 0.004], [0.066, -0.05, 0.003], [0.066, -0.075, 0.003], [-0.002, -0.075, 0.007]]]));
    // tabanca kabzası (polimer), parmak oyuklu, geriye eğik
    L.p.push(yan([[0.064, -0.02], [0.07, -0.05], [0.076, -0.074, 0.006], [0.073, -0.088, 0.004], [0.081, -0.1, 0.006], [0.079, -0.114, 0.004], [0.087, -0.126, 0.006],
      [0.088, -0.146], [0.094, -0.168, 0.006], [0.141, -0.175, 0.008], [0.136, -0.15], [0.124, -0.082, 0.014], [0.126, -0.05, 0.01], [0.144, -0.03, 0.006], [0.144, -0.014]], 0.038, 0.003));
    // kabza yan dokusu (enderlik rengi ek parça, iki yanda hafif taşar)
    L.a.push(yan([[0.09, -0.08, 0.004], [0.118, -0.084, 0.004], [0.127, -0.152, 0.004], [0.102, -0.156, 0.004]], 0.0405, 0.0008));
    // tetik (çelik)
    L.s.push(yan([[0.022, -0.045], [0.03, -0.045], [0.03, -0.056], [0.039, -0.069, 0.004], [0.033, -0.071], [0.022, -0.058, 0.004]], 0.007, 0.001));
    // pimler, seçici, şarjör düğmesi (çelik)
    L.s.push(silX(0.0032, 0.0485, 0, -0.03, 0.118, 8), silX(0.0032, 0.0485, 0, -0.024, -0.1, 8));
    L.s.push(silX(0.0068, 0.005, -0.0245, -0.03, 0.1, 12));
    { const g = new T.BoxGeometry(0.003, 0.0045, 0.02); g.rotateX(-0.5); g.translate(-0.0275, -0.026, 0.092); L.s.push(g); }
    L.s.push(kutu(0.004, 0.009, 0.011, -0.0235, -0.04, -0.016));
    // sol yanda kurma kolu yarığı + kolu
    L.p.push(kutu(0.002, 0.006, 0.12, -0.0272, 0.031, -0.105));
    L.s.push(yan([[-0.148, 0.025], [-0.148, 0.037, 0.002], [-0.162, 0.038, 0.003], [-0.17, 0.031, 0.003], [-0.162, 0.024, 0.002]], 0.014, 0.0015, null, -0.033));
    // sağ yanda kovan atım penceresi + içinde sürgü
    L.p.push(kutu(0.003, 0.018, 0.05, 0.0262, 0.02, -0.072));
    L.s.push(kutu(0.002, 0.009, 0.038, 0.0272, 0.019, -0.072));
    // üst ray + gez + arpacık
    L.d.push(ray(-0.172, 0.128, 0.045, 0.026, 1));
    L.d.push(on([[-0.013, 0.056], [0.013, 0.056], [0.013, 0.07], [0.007, 0.081], [-0.007, 0.081], [-0.013, 0.07]], 0.098, 0.112, 0,
      [[[-0.0035, 0.069], [0, 0.0675], [0.0035, 0.069], [0.0035, 0.074], [0, 0.0755], [-0.0035, 0.074]]]));
    L.d.push(on([[-0.012, 0.056], [0.012, 0.056], [0.012, 0.075], [0.007, 0.085], [-0.007, 0.085], [-0.012, 0.075]], -0.17, -0.158, 0,
      [[[-0.0085, 0.063], [0.0085, 0.063], [0.0085, 0.075], [0.005, 0.0805], [-0.005, 0.0805], [-0.0085, 0.075]]]));
    L.a.push(kutu(0.0026, 0.012, 0.004, 0, 0.069, -0.164)); // arpacık iğnesi (parlak)
    // dipçik bağlantı bloğu (gövde arkası)
    L.d.push(yan([[0.152, 0.034], [0.176, 0.03, 0.004], [0.176, -0.028, 0.004], [0.152, -0.032]], 0.044, 0.002));
  }

  // standart şarjör: dy aşağı kaydırma, ext uzatma, x yanal kaydırma
  function sarjor(L, ext, dy, x) {
    const yb = -0.236 - ext;
    const g = yan([[-0.106, -0.06], [-0.031, -0.06], [-0.038, yb, 0.003], [-0.114, yb, 0.003]], 0.03, 0.0015, null, x);
    g.translate(0, dy, 0); L.d.push(g);
    // yan sırt (şarjörü güçlendiren dikey kabartma)
    const r = yan([[-0.09, -0.1], [-0.05, -0.1], [-0.054, yb + 0.03], [-0.094, yb + 0.03]], 0.0325, 0.001, null, x);
    r.translate(0, dy, 0); L.d.push(r);
    // taban plakası (enderlik rengi)
    const t = yan([[-0.119, yb + 0.004], [-0.034, yb + 0.004], [-0.035, yb - 0.014, 0.004], [-0.121, yb - 0.014, 0.004]], 0.036, 0.002, null, x);
    t.translate(0, dy, 0); L.a.push(t);
  }

  // namlu kılıfı (enderlik rengi) + ön kapak; z2 ön uç, yt/yb üst/alt, w en, n delik sayısı
  function kilif(L, z2, yt, yb, w, n, dl) {
    const holes = [];
    for (let i = 0; i < n; i++) {
      const z0 = -0.212 - i * (dl + 0.01);
      holes.push([[z0, 0.001], [z0 - dl, 0.001], [z0 - dl - 0.006, 0.021], [z0 - 0.006, 0.021]]);
    }
    L.a.push(yan([[-0.186, yt], [z2 + 0.015, yt - 0.004, 0.006], [z2, yt - 0.016, 0.004], [z2, yb + 0.014, 0.004], [z2 + 0.015, yb, 0.006], [-0.186, yb]], w, 0.002, holes));
    // ön kapak (koyu metal halka gibi)
    L.d.push(yan([[z2 + 0.022, yt + 0.002], [z2 + 0.01, yt - 0.002, 0.006], [z2 - 0.005, yt - 0.016, 0.004], [z2 - 0.005, yb + 0.012, 0.004], [z2 + 0.01, yb - 0.003, 0.006], [z2 + 0.022, yb - 0.003]], w + 0.003, 0.002));
  }

  // ---------- varyantlar ----------

  const NAMLU = [
    new T.Vector3(0, BY, -0.478),
    new T.Vector3(0, BY, -0.7),
    new T.Vector3(0, BY, -0.5),
    new T.Vector3(0, BY, -0.512),
  ];

  function kur(v) {
    const L = { d: [], a: [], p: [], s: [], l: [] };
    govde(L, v);

    if (v === 0) {
      // Dengeli: kısa kılıf, alev gizleyici, teleskopik dipçik
      kilif(L, -0.345, 0.036, -0.022, 0.05, 4, 0.016);
      L.s.push(silZ(0.0105, -0.2, -0.43, 12));
      L.d.push(tornaZ([[0, 0], [0.0105, 0], [0.0145, 0.004], [0.0145, 0.018], [0.012, 0.021], [0.012, 0.025], [0.0145, 0.028], [0.0145, 0.048], [0.0115, 0.052], [0.0065, 0.052], [0.0065, 0.044], [0, 0.044]], -0.425, 12));
      sarjor(L, 0, 0, 0);
      // teleskopik dipçik: iki çelik çubuk + iskelet pabuç + enderlik lastiği
      L.s.push(silZ(0.0055, 0.17, 0.325, 10, 0.016, 0.012), silZ(0.0055, 0.17, 0.325, 10, -0.016, 0.012));
      L.p.push(yan([[0.31, 0.026, 0.006], [0.322, 0.042, 0.004], [0.348, 0.042, 0.004], [0.348, -0.078, 0.006], [0.334, -0.08, 0.004], [0.322, -0.05], [0.308, 0.0, 0.004]], 0.046, 0.002,
        [[[0.326, 0.018, 0.003], [0.338, 0.018, 0.003], [0.338, -0.058, 0.004], [0.331, -0.05, 0.003]]]));
      L.a.push(yan([[0.346, 0.04, 0.004], [0.358, 0.04, 0.006], [0.358, -0.078, 0.006], [0.346, -0.078, 0.004]], 0.05, 0.002));
    } else if (v === 1) {
      // Hafif: entegre susturucu (gövdeden başlar), tel dipçik
      L.d.push(tornaZ([[0, 0], [0.017, 0], [0.017, 0.006], [0.0225, 0.014], [0.0225, 0.07], [0.0205, 0.074], [0.0205, 0.08], [0.0225, 0.084],
        [0.0225, 0.488], [0.019, 0.502], [0.0085, 0.512], [0.0055, 0.512], [0.0055, 0.5], [0, 0.5]], -0.188, 16));
      // susturucu enderlik bilezikleri
      L.a.push(silZ(0.0237, -0.3, -0.326, 16), silZ(0.0237, -0.44, -0.466, 16), silZ(0.0237, -0.58, -0.606, 16));
      L.a.push(silZ(0.0233, -0.662, -0.676, 16)); // ön uç bileziği
      // ince boyuna şerit (üstte, enderlik)
      L.a.push(kutu(0.006, 0.0025, 0.38, 0, BY + 0.0228, -0.46));
      sarjor(L, 0, 0, 0);
      // tel dipçik: tek bükülmüş tel + alt destek + lastik
      L.s.push(tel([[-0.016, 0.02, 0.165], [-0.016, 0.02, 0.334], [-0.016, -0.07, 0.346], [0.016, -0.07, 0.346], [0.016, 0.02, 0.334], [0.016, 0.02, 0.165]], 0.0042, 0.014, 44));
      L.s.push(tel([[0, -0.068, 0.344], [0, -0.05, 0.262], [0, -0.026, 0.17]], 0.0038, 0.01, 6));
      L.a.push(silX(0.0085, 0.03, 0, -0.07, 0.346, 12));
      L.a.push(yan([[0.338, 0.026, 0.003], [0.35, 0.024, 0.003], [0.35, -0.02, 0.003], [0.338, -0.018, 0.003]], 0.04, 0.0015));
    } else if (v === 2) {
      // İsabetli: uzun kılıf, alt ray + dikey tutamak, kırmızı nokta nişangah, kompansatör
      kilif(L, -0.378, 0.036, -0.022, 0.05, 5, 0.016);
      L.s.push(silZ(0.0095, -0.2, -0.445, 12));
      L.d.push(tornaZ([[0, 0], [0.0095, 0], [0.0135, 0.003], [0.0135, 0.026], [0.0115, 0.029], [0.0115, 0.033], [0.0135, 0.036], [0.0135, 0.055], [0.011, 0.06], [0.006, 0.06], [0.006, 0.052], [0, 0.052]], -0.44, 12));
      L.d.push(ray(-0.35, -0.232, -0.021, 0.024, -1));
      // dikey tutamak (polimer) + kelepçe + enderlik başlığı
      L.d.push(yan([[-0.302, -0.033], [-0.27, -0.033], [-0.273, -0.046, 0.003], [-0.299, -0.046, 0.003]], 0.03, 0.0015));
      L.p.push(tornaY([[0, -0.136], [0.0138, -0.136], [0.0145, -0.124], [0.0122, -0.119], [0.0136, -0.103], [0.0122, -0.098], [0.0134, -0.082],
        [0.0122, -0.077], [0.013, -0.06], [0.0108, -0.042], [0, -0.042]], 0, -0.286, 10));
      { const g = new T.CylinderGeometry(0.0152, 0.0152, 0.007, 10); g.translate(0, -0.139, -0.286); L.a.push(g); }
      // kırmızı nokta: kızak + gövde (pencereli) + cam + ayar düğmeleri
      L.d.push(yan([[-0.058, 0.058], [0.004, 0.058], [0.004, 0.066, 0.002], [-0.058, 0.066, 0.002]], 0.03, 0.0012));
      L.s.push(silX(0.005, 0.04, 0, 0.0615, -0.016, 10));
      const dis = [[-0.017, 0.064], [0.017, 0.064], [0.017, 0.09, 0.004], [0.011, 0.108, 0.006], [-0.011, 0.108, 0.006], [-0.017, 0.09, 0.004]];
      const pen = [[-0.0115, 0.072, 0.003], [0.0115, 0.072, 0.003], [0.0115, 0.09, 0.003], [0.0068, 0.1, 0.004], [-0.0068, 0.1, 0.004], [-0.0115, 0.09, 0.003]];
      L.a.push(on(dis, -0.054, -0.006, 0.0015, [pen]));
      L.d.push(on([[-0.0185, 0.0625], [0.0185, 0.0625], [0.0185, 0.091, 0.005], [0.012, 0.11, 0.007], [-0.012, 0.11, 0.007], [-0.0185, 0.091, 0.005]], -0.06, -0.05, 0, [pen]));
      { const g = new T.BoxGeometry(0.024, 0.03, 0.0015); g.rotateX(0.18); g.translate(0, 0.086, -0.046); L.l.push(g); }
      L.s.push(silX(0.0065, 0.008, 0.021, 0.088, -0.03, 12));
      { const g = new T.CylinderGeometry(0.006, 0.006, 0.006, 12); g.translate(0, 0.111, -0.03); L.s.push(g); }
      sarjor(L, 0, 0, 0);
      L.s.push(silZ(0.0055, 0.17, 0.325, 10, 0.016, 0.012), silZ(0.0055, 0.17, 0.325, 10, -0.016, 0.012));
      L.p.push(yan([[0.31, 0.026, 0.006], [0.322, 0.042, 0.004], [0.348, 0.042, 0.004], [0.348, -0.078, 0.006], [0.334, -0.08, 0.004], [0.322, -0.05], [0.308, 0.0, 0.004]], 0.046, 0.002,
        [[[0.326, 0.018, 0.003], [0.338, 0.018, 0.003], [0.338, -0.058, 0.004], [0.331, -0.05, 0.003]]]));
      L.a.push(yan([[0.346, 0.04, 0.004], [0.358, 0.04, 0.006], [0.358, -0.078, 0.006], [0.346, -0.078, 0.004]], 0.05, 0.002));
    } else {
      // Ağır: kalın kılıf, kalın namlu + fren, çift (kenetli) uzun şarjör, sabit ağır dipçik
      kilif(L, -0.35, 0.04, -0.03, 0.058, 3, 0.026);
      L.s.push(silZ(0.0125, -0.2, -0.43, 12));
      L.a.push(silZ(0.0168, -0.412, -0.426, 14));
      L.d.push(yan([[-0.424, 0.031, 0.003], [-0.498, 0.031, 0.004], [-0.51, 0.02, 0.003], [-0.51, 0.0, 0.003], [-0.498, -0.011, 0.004], [-0.424, -0.011, 0.003]], 0.042, 0.002,
        [[[-0.434, 0.024], [-0.446, 0.024], [-0.446, -0.004], [-0.434, -0.004]], [[-0.454, 0.024], [-0.466, 0.024], [-0.466, -0.004], [-0.454, -0.004]], [[-0.474, 0.024], [-0.486, 0.024], [-0.486, -0.004], [-0.474, -0.004]]]));
      L.p.push(silZ(0.0065, -0.509, -0.5125, 12));
      sarjor(L, 0.035, 0, 0);
      sarjor(L, 0.035, -0.04, -0.035);
      // şarjör kenetleri (çelik)
      L.s.push(yan([[-0.118, -0.135], [-0.027, -0.135], [-0.028, -0.149], [-0.119, -0.149]], 0.074, 0.0015, null, -0.0175));
      L.s.push(yan([[-0.122, -0.225], [-0.031, -0.225], [-0.032, -0.239], [-0.123, -0.239]], 0.074, 0.0015, null, -0.0175));
      // sabit dipçik (polimer) başparmak boşluklu + enderlik lastik ve yanak plakası
      L.p.push(yan([[0.15, 0.036], [0.33, 0.044, 0.006], [0.356, 0.044, 0.004], [0.356, -0.09, 0.006], [0.33, -0.092, 0.006], [0.2, -0.042, 0.012], [0.15, -0.032]], 0.046, 0.003,
        [[[0.212, 0.02, 0.008], [0.312, 0.024, 0.008], [0.314, -0.05, 0.01], [0.28, -0.052, 0.01]]]));
      L.a.push(yan([[0.354, 0.042, 0.004], [0.367, 0.042, 0.006], [0.367, -0.092, 0.006], [0.354, -0.092, 0.004]], 0.05, 0.002));
      L.a.push(yan([[0.2, 0.03, 0.004], [0.322, 0.034, 0.004], [0.322, 0.028], [0.2, 0.024]], 0.0485, 0.0008));
    }

    const G = {};
    Object.keys(L).forEach((k) => { G[k] = birlestir(L[k]); });
    return G;
  }

  const KASA = {}; // varyant → { malzeme anahtarı → birleşik geometri }

  // hata olursa basit yedek model (oyun yine ateş edebilsin)
  function yedek(M, v) {
    const g = new T.Group();
    const k = (w, h, d, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); };
    k(0.054, 0.06, 0.34, 0, 0.015, -0.02, M.d); k(0.03, 0.18, 0.06, 0, -0.15, -0.07, M.d); k(0.038, 0.13, 0.05, 0, -0.1, 0.1, M.p); k(0.05, 0.05, 0.16, 0, 0, -0.27, M.a);
    g.userData.muzzle = (NAMLU[v] || NAMLU[0]).clone();
    return g;
  }

  window.EYM.guns[4] = function (v, M) {
    const vv = v === 1 || v === 2 || v === 3 ? v : 0;
    try {
      const G = KASA[vv] || (KASA[vv] = kur(vv));
      const g = new T.Group();
      ['d', 'p', 's', 'a', 'l'].forEach((k) => { if (G[k]) g.add(new T.Mesh(G[k], M[k] || M.d)); });
      g.userData.muzzle = NAMLU[vv].clone();
      return g;
    } catch (e) {
      try { console.error('Hafif makineli modeli', e); } catch (_) { /* yok say */ }
      try { return yedek(M, vv); } catch (_) { const g = new T.Group(); g.userData.muzzle = NAMLU[0].clone(); return g; }
    }
  };
})();
