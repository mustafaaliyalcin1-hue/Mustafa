// ============================================================
//  Tepetaklak · TABANCA (özgün tasarım; polimer gövdeli 9 mm yarı otomatik türü, marka/model yok)
//  SÖZLEŞME: ortak.js başındaki açıklamaya uyar → build(THREE, K, opt) → { object, muzzle, eject, parts:{ slide } }
//  Çizim ölçüleri milimetre: namlu ekseni y=+7, sürgü arka yüzü x=0. En sonda orijin kabza ortasına (O) kaydırılır.
// ============================================================
export const meta = { ad: 'Tabanca', uzunluk: 0.199 };

export default function build(THREE, K, opt = {}) {
  const MM = v => v / 1000;
  const O = [22, -55]; // kabza tutma noktası (mm, çizim düzleminde)

  // ---------- yardımcılar ----------
  // Köşeleri yuvarlatılmış çokgen: [[x, y, r], ...] (mm) → THREE.Shape / THREE.Path (metre)
  function rpath(pts, Cls = THREE.Shape) {
    const s = new Cls(), n = pts.length;
    for (let i = 0; i < n; i++) {
      const [x, y, r = 0] = pts[i];
      if (!r) { i ? s.lineTo(MM(x), MM(y)) : s.moveTo(MM(x), MM(y)); continue; }
      const [px, py] = pts[(i - 1 + n) % n], [nx, ny] = pts[(i + 1) % n];
      const l1 = Math.hypot(px - x, py - y), l2 = Math.hypot(nx - x, ny - y);
      const d1 = Math.min(r, l1 * .48), d2 = Math.min(r, l2 * .48);
      const ax = x + (px - x) / l1 * d1, ay = y + (py - y) / l1 * d1, bx = x + (nx - x) / l2 * d2, by = y + (ny - y) / l2 * d2;
      i ? s.lineTo(MM(ax), MM(ay)) : s.moveTo(MM(ax), MM(ay));
      s.quadraticCurveTo(MM(x), MM(y), MM(bx), MM(by));
    }
    s.closePath(); return s;
  }
  // Ekstrüzyon: siluet tam çizilen çizgide kalır (bevelOffset = -bevel), kalınlık Z'de, zc merkezde
  function ext(shape, depth, bevel = 1, seg = 3, curveSeg = 5, zc = 0) {
    const b = Math.min(bevel, depth * .45);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: MM(depth - b * 2), bevelEnabled: b > 0, bevelThickness: MM(b), bevelSize: MM(b), bevelOffset: -MM(b),
      bevelSegments: seg, curveSegments: curveSeg,
    });
    g.translate(0, 0, -MM(depth - b * 2) / 2 + MM(zc)); g.computeVertexNormals(); K.uv10(g); return g;
  }
  const prof = (pts, depth, bevel, seg, curveSeg, zc) => ext(rpath(pts), depth, bevel, seg, curveSeg, zc);
  // Hafif yuvarlak kutu (mm), merkez (x, y, z)
  function box(w, h, d, r, x, y, z, seg = 1) {
    r = Math.min(r, w / 2 - .01, h / 2 - .01);
    const hw = w / 2, hh = h / 2;
    const g = ext(rpath([[-hw, -hh, r], [hw, -hh, r], [hw, hh, r], [-hw, hh, r]]), d, Math.min(r, d * .4), seg, 2);
    g.translate(MM(x), MM(y), MM(z)); return g;
  }
  // Geometri birleştirme (mesh sayısını düşük tutmak için)
  function merge(list) {
    const gs = list.map(g => (g.index ? g.toNonIndexed() : g));
    let n = 0; gs.forEach(g => { n += g.attributes.position.count; });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
    let o = 0;
    for (const g of gs) {
      P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2);
      o += g.attributes.position.count;
    }
    const m = new THREE.BufferGeometry();
    m.setAttribute('position', new THREE.BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.BufferAttribute(N, 3)); m.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    return m;
  }
  const add = (geo, mat, parent, x = 0, y = 0, z = 0) => K.mesh(geo, mat, MM(x), MM(y), MM(z), parent);

  // ---------- malzemeler ----------
  const mSlide = opt.blued ? K.mat.blued : K.mat.parkerized;
  const mFrame = K.mat.polymerSmooth, mGrip = K.mat.polymer, mSteel = K.mat.steel;
  const mBarrel = once('tbBarrel', () => { const m = K.mat.steel.clone(); m.color.set(0x36383c); m.name = 'NamluNitrur'; return m; });
  const mDark = once('tbDark', () => { const m = K.mat.parkerized.clone(); m.color.set(0x161718); m.name = 'KoyuCelik'; return m; });
  const mMag = once('tbMag', () => { const m = K.mat.polymerSmooth.clone(); m.color.set(0x19191b); m.name = 'SarjorTaban'; return m; });
  const mWhite = once('tbWhite', () => new THREE.MeshStandardMaterial({ name: 'NisanHalka', color: 0xd8d8d0, roughness: .6, metalness: 0 }));
  function once(k, f) { K.__tb = K.__tb || {}; return K.__tb[k] || (K.__tb[k] = f()); }

  const root = new THREE.Group(); root.name = 'Tabanca';
  const g = new THREE.Group(); g.position.set(-MM(O[0]), -MM(O[1]), 0); root.add(g);
  const slide = new THREE.Group(); slide.name = 'surgu'; g.add(slide);
  const frame = new THREE.Group(); frame.name = 'govde'; g.add(frame);

  const SW = 25.5, SZ = SW / 2; // sürgü genişliği

  // ================= SÜRGÜ =================
  // Sürgü iki boyuna parçadan: sol parça tam profil (z -12.75..+6), sağ parça kovan penceresi oyuklu (z +2..+12.75).
  // Pah bölgeleri birbirinin içinde kaldığından birleşim çizgisi görünmez; pencere sağdan ve üstten açık kalır.
  const SP = [[0.8, -11.5, .6], [181, -11.5, 1.2], [186, -6, 1], [186, 12.5, 1.5], [180.5, 17, 2.5]];
  add(prof([...SP, [1.6, 17, 1.6], [0, 14, 1.2]], 18.75, 2.0, 3, 5, -SZ + 18.75 / 2), mSlide, slide);
  add(prof([...SP, [98, 17, 0], [98, 2, .8], [52, 2, .8], [52, 17, 0], [1.6, 17, 1.6], [0, 14, 1.2]], 10.75, 2.0, 3, 5, SZ - 10.75 / 2), mSlide, slide);
  // Namlu başlığı (pencereden görünür) + yatak
  add(box(44.5, 14.2, 18.5, 1.2, 75.2, 9.4, 2.6, 2), mBarrel, slide);
  // Çıkarıcı tırnak (sağ yan, pencerenin arkası)
  add(box(13, 3.2, 1.2, .5, 45, 9.5, SZ + .15, 1), mDark, slide);
  // Arka kapak plakası
  add(box(1.4, 17, 15, .6, -.25, 1.5, 0, 1), mFrame, slide);
  // Tırtıklar (arka ve ön, iki yanda) – tek geometri
  {
    const L = [], rib = (x, y, h, side) => { const b = box(1.25, h, 1.2, .35, 0, 0, 0, 1); b.rotateZ(-.13); b.translate(MM(x), MM(y), MM(side * (SZ + .05))); L.push(b); };
    for (const s of [1, -1]) {
      for (let i = 0; i < 11; i++) rib(7 + i * 2.75, 1.5, 22, s);
      for (let i = 0; i < 7; i++) rib(145 + i * 2.75, 0.5, 18, s);
    }
    add(merge(L), mSlide, slide);
  }
  // Arka gez (U yarıklı) – kesit ZY düzleminde, X boyunca 7 mm
  {
    const sh = rpath([[-5.6, 0], [5.6, 0], [5.6, 4.2, .8], [4.6, 5.6, .6], [1.75, 5.6, .3], [1.75, 2.1, 1.6], [-1.75, 2.1, 1.6], [-1.75, 5.6, .3], [-4.6, 5.6, .6], [-5.6, 4.2, .8]]);
    const s = ext(sh, 7, .45, 2, 4); s.rotateY(-Math.PI / 2); s.translate(MM(9), MM(16.6), 0);
    // taban kızağı (kırlangıç kuyruğu yuvası) – gezin altında enine çıkıntı
    const base = box(8.5, 1.2, 20, .4, 9, 16.8, 0, 1);
    add(merge([s, base]), mDark, slide);
    // tritium noktaları (arka yüzde, iki yanda)
    const L = [], W = [];
    for (const z of [-3.6, 3.6]) {
      const d = new THREE.CylinderGeometry(MM(.75), MM(.75), MM(.5), 12); d.rotateZ(Math.PI / 2); d.translate(MM(5.35), MM(19.8), MM(z)); L.push(d);
      const r = new THREE.CylinderGeometry(MM(1.25), MM(1.25), MM(.3), 14); r.rotateZ(Math.PI / 2); r.translate(MM(5.45), MM(19.8), MM(z)); W.push(r);
    }
    // ön arpacık noktası
    const d = new THREE.CylinderGeometry(MM(.8), MM(.8), MM(.5), 12); d.rotateZ(Math.PI / 2); d.translate(MM(172.55), MM(20.6), 0); L.push(d);
    const r = new THREE.CylinderGeometry(MM(1.3), MM(1.3), MM(.3), 14); r.rotateZ(Math.PI / 2); r.translate(MM(172.65), MM(20.6), 0); W.push(r);
    add(merge(L), K.mat.tritium, slide); add(merge(W), mWhite, slide);
  }
  // Ön arpacık
  add(prof([[171.6, 16.4], [177.5, 16.4], [176.8, 22.4, .8], [173.6, 22.7, .8], [172.7, 22.2, .4]], 3.6, .5, 2, 3), mDark, slide);
  // Namlu ağzı: karanlık boşluk halkası, namlu ucu (taç), delik
  {
    const gap = new THREE.CircleGeometry(MM(7.5), 24); gap.rotateY(Math.PI / 2); gap.translate(MM(186.03), MM(7), 0);
    const rod = new THREE.CircleGeometry(MM(3.6), 16); rod.rotateY(Math.PI / 2); rod.translate(MM(186.03), MM(-5), 0);
    add(merge([gap, rod]), K.mat.bore, slide);
    const crown = K.lathe([[MM(183), MM(4.45)], [MM(183), MM(6.75)], [MM(186.5), MM(6.75)], [MM(186.9), MM(6.3)], [MM(186.9), MM(4.9)], [MM(186.4), MM(4.45)]], 28);
    crown.translate(0, MM(7), 0); add(crown, mBarrel, slide);
    const bc = K.boreCap(MM(4.5)); bc.position.set(MM(186.35), MM(7), 0); slide.add(bc);
    // yay kılavuz çubuğu ucu
    const gr = K.lathe([[MM(184), MM(2.4)], [MM(186.4), MM(2.4)], [MM(186.6), MM(1.9)], [MM(186.6), MM(.01)]], 16); gr.translate(0, MM(-5), 0); add(gr, mSteel, slide);
  }

  // ================= GÖVDE (polimer) =================
  // Üst gövde: arka kuyruk (beavertail), raylar, toz kapağı
  add(prof([[-12.5, -14, 2.5], [-3, -10.6, 0], [176, -10.6, 0], [178.5, -12.5, 1.5], [178, -24, 3], [173, -26.5, 1.5], [57, -26.5, 0], [52, -27, 0], [9, -29.5, 2],
    [1, -25, 6], [-9, -18.5, 4]], 23, 1.6, 3, 6), mFrame, frame);
  // Alt ray (aksesuar yuvaları enine)
  {
    const p = [[128, -26], [171, -26], [171.5, -27.6, .5], [170, -30], [164, -30], [164, -28.2], [160, -28.2], [160, -30], [153, -30], [153, -28.2], [149, -28.2], [149, -30],
      [142, -30], [142, -28.2], [138, -28.2], [138, -30], [130, -30, .8], [127, -27.5, 1]];
    add(prof(p, 19.5, .6, 1, 3), mFrame, frame);
  }
  // Tetik korkuluğu (delikli)
  {
    const sh = rpath([[100, -25, 0], [104, -26.5, 1.5], [103.2, -44.5, 5], [99, -51, 5], [60, -51, 7], [51, -47.5, 4], [49.5, -38, 0], [52, -25, 0]]);
    sh.holes.push(rpath([[58.5, -27.8, 3], [95.5, -27.8, 3], [98, -31, 2.5], [97.5, -43.5, 4.5], [93.5, -46.8, 3.5], [63, -46.8, 6], [57.5, -41, 3]], THREE.Path));
    add(ext(sh, 13.5, 2, 3, 6), mFrame, frame);
  }
  // Kabza (kumlamalı, yuvarlak)
  add(prof([[53, -24, 0], [50.8, -46, 4], [47.6, -57, 10], [42.4, -73, 12], [37, -89, 10], [32.2, -103, 3], [33.6, -108, 1.5], [32, -110.5, 1], [-15.5, -110.5, 2], [-17.5, -106.5, 3],
    [-14, -88, 18], [-6, -60, 18], [1.5, -40, 8], [4, -31, 3], [3, -24, 0]], 28, 6, 4, 6), mFrame, frame);
  // Kabza üstü geçiş (gövde → kabza genişliği yumuşak basamak)
  add(prof([[52.5, -24], [52, -33, 2], [44, -35, 0], [8, -35, 4], [1.5, -29, 4], [2, -24]], 25.6, 2.6, 3, 4), mFrame, frame);
  // Kumlamalı yan paneller (kenarı düz polimer bırakılır)
  add(prof([[45.5, -34, 3], [44.5, -44, 3], [41.5, -57, 6], [36.5, -73, 8], [31, -89, 6], [27.5, -100, 3], [-9.7, -100, 3], [-7.5, -88, 15], [0.5, -60, 15], [7.5, -40, 6], [9.5, -34, 3]],
    28.8, .5, 1, 5), mGrip, frame);
  // Şarjör tabanı
  add(prof([[30.5, -110], [-14, -110], [-16.6, -112, .8], [-16.2, -116.5, 1.8], [34, -116.5, 1.8], [35, -112.8, 1.2], [33.4, -110.5]], 27, 1.6, 2, 4), mMag, frame);
  // Tetik (kavisli bıçak) + ortasındaki emniyet dili
  add(prof([[66.8, -25], [71.2, -25], [72.8, -30, 5], [73.7, -36.5, 4], [74.4, -41.2, 1.2], [71.6, -42.2, 1.2], [70.6, -36.5, 4], [69, -31, 4]], 6.5, 1.1, 2, 5), mFrame, frame);
  add(prof([[71.6, -28.5], [73.6, -30.5, 3], [74.5, -37, 2], [73.2, -37.2], [72.4, -31, 2]], 2.4, .4, 1, 4), mDark, frame);
  // Sürgü kilidi kolu (sol)
  add(prof([[70, -11.2], [88, -11.2], [90.5, -13, 1.2], [88.5, -15.6, 1.2], [80, -15.6, 1], [76, -14.5], [70, -14.5, 1]], 1.6, .5, 1, 3, -11.5 - .7), mDark, frame);
  // Sökme kolu (iki yandan görünür)
  add(box(7.5, 3.2, 24.8, .9, 96, -15.2, 0, 1), mDark, frame);
  // Şarjör düğmesi (sol, korkuluk kökü)
  add(box(5.5, 8, 3.2, 1.2, 54, -34, -6.75 - .9, 1), mGrip, frame);
  // Pimler (iki yandan geçer)
  {
    const L = [];
    for (const [x, y] of [[62, -17.5], [86, -15.2], [5, -20.5]]) { const p = new THREE.CylinderGeometry(MM(1.35), MM(1.35), MM(23.5), 14); p.rotateX(Math.PI / 2); p.translate(MM(x), MM(y), 0); L.push(p); }
    add(merge(L), mDark, frame);
  }

  K.finish(root, 'Tabanca');
  const muzzle = new THREE.Vector3(MM(186.9 - O[0]), MM(7 - O[1]), 0);
  const eject = new THREE.Vector3(MM(75 - O[0]), MM(12 - O[1]), MM(SZ));
  return { object: root, muzzle, eject, parts: { slide } };
}
