// ============================================================
//  Tepetaklak silahları · ORTAK KİT (malzemeler, dokular, şekil yardımcıları)
//
//  SÖZLEŞME (her silah dosyası buna uyar, değiştirme):
//    export const meta = { ad: 'Tabanca', uzunluk: 0.2 };          // metre
//    export default function build(THREE, K, opt = {}) {
//      ...
//      return { object, muzzle, eject, parts };
//    }
//  - Birim metre, gerçek boyut. +X namlu yönü (ileri), +Y yukarı, +Z silahın SAĞ yanı (kovan atma tarafı).
//  - Orijin (0,0,0): tetik elinin kabzayı kavradığı nokta (kabzanın ortası, tetik parmağının hemen altı).
//    RPG'de orijin: tüpün omuza dayandığı noktada tüp ekseni.
//  - muzzle: namlu ağzı (THREE.Vector3, object yerel uzayında). eject: kovan atma penceresi (yoksa null).
//  - parts: hareketli parçalar (ör. slide, pump, bolt) – isteğe bağlı.
//  - Yalnız THREE ve K kullanılır; import yok, dış dosya yok. Marka, logo, seri no yazısı yok; özgün tasarım.
//  - Turet (taret.js) farklıdır: { object, yaw, pitch, spin, mz:{minigun,laser,rpg} } döndürür (bkz. taret.js başı).
// ============================================================

export function makeKit(THREE) {
  const K = { THREE };
  const TAU = Math.PI * 2;

  // ---------- küçük deterministik gürültü ----------
  let seed = 1337;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  K.rnd = rnd;

  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c, { repeat = 1, srgb = false } = {}) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  // Yükseklik haritasından normal haritası (Sobel)
  function heightToNormal(hc, strength = 2) {
    const w = hc.width, h = hc.height, src = hc.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const out = canvas(w, h), ctx = out.getContext('2d', { willReadFrequently: true }), img = ctx.createImageData(w, h), d = img.data;
    const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
      d[i] = (-dx / l * .5 + .5) * 255; d[i + 1] = (dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0); return out;
  }

  // Gürültülü gri doku (pürüzlülük için): base ± amp, ince çizikler
  function roughCanvas(size, base, amp, scratches = 0, specks = 0) {
    const c = canvas(size, size), g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, size, size);
    const img = g.getImageData(0, 0, size, size), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const v = base + (rnd() - .5) * amp * 2; d[i] = d[i + 1] = d[i + 2] = v; }
    g.putImageData(img, 0, 0);
    for (let k = 0; k < specks; k++) { const v = base + (rnd() - .5) * amp * 5; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); g.arc(rnd() * size, rnd() * size, rnd() * 2.5 + .5, 0, TAU); g.fill(); }
    g.lineCap = 'round';
    for (let k = 0; k < scratches; k++) {
      const v = Math.max(0, base - 60 - rnd() * 50); g.strokeStyle = `rgba(${v},${v},${v},${.25 + rnd() * .4})`; g.lineWidth = rnd() * 1.2 + .3;
      const x = rnd() * size, y = rnd() * size, a = rnd() * TAU, l = rnd() * size * .25;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    return c;
  }

  // Polimer kumlama (stipple) yükseklik haritası
  function stippleCanvas(size) {
    const c = canvas(size, size), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#808080'; g.fillRect(0, 0, size, size);
    for (let k = 0; k < size * size / 6; k++) { const v = rnd() > .5 ? 200 : 40; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.beginPath(); g.arc(rnd() * size, rnd() * size, rnd() * 1.6 + .4, 0, TAU); g.fill(); }
    return c;
  }

  // Ceviz ahşap renk + yükseklik
  function woodCanvas(size, c1, c2) {
    const c = canvas(size, size), g = c.getContext('2d', { willReadFrequently: true }), img = g.createImageData(size, size), d = img.data;
    const A = [rnd() * 6, rnd() * 6, rnd() * 6];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      const warp = Math.sin(u * 7 + A[0]) * .06 + Math.sin(u * 19 + A[1]) * .02 + Math.sin(u * 3.1 + v * 2 + A[2]) * .05;
      let ring = (v + warp) * 34; ring = ring - Math.floor(ring); ring = Math.pow(Math.abs(ring - .5) * 2, 3);
      const fib = (Math.sin(v * 900 + Math.sin(u * 40) * 3) * .5 + .5) * .12;
      const t = Math.min(1, ring * .75 + fib + (rnd() - .5) * .05), i = (y * size + x) * 4;
      d[i] = c1[0] + (c2[0] - c1[0]) * t; d[i + 1] = c1[1] + (c2[1] - c1[1]) * t; d[i + 2] = c1[2] + (c2[2] - c1[2]) * t; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); return c;
  }

  // Boyalı yüzey: renk + kenar aşınması lekeleri (altından metal görünür) → renk, metallik, pürüzlülük haritaları
  function chippedPaint(size, rgb, chips) {
    const col = canvas(size, size), met = canvas(size, size), gc = col.getContext('2d', { willReadFrequently: true }), gm = met.getContext('2d', { willReadFrequently: true });
    gc.fillStyle = `rgb(${rgb.join(',')})`; gc.fillRect(0, 0, size, size);
    const img = gc.getImageData(0, 0, size, size), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = (rnd() - .5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    gc.putImageData(img, 0, 0);
    gm.fillStyle = '#000'; gm.fillRect(0, 0, size, size); // R kanalı: kullanılmaz; G=roughness, B=metalness (three.js düzeni)
    gm.fillStyle = 'rgb(0,190,0)'; gm.fillRect(0, 0, size, size);
    for (let k = 0; k < chips; k++) {
      const x = rnd() * size, y = rnd() * size, r = rnd() * 5 + 1;
      gc.fillStyle = 'rgb(92,92,96)'; gm.fillStyle = 'rgb(0,110,255)';
      const P = []; for (let a = 0; a < TAU; a += .5) { const rr = r * (.5 + rnd()); P.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
      for (const G of [gc, gm]) { G.beginPath(); P.forEach(([px, py]) => G.lineTo(px, py)); G.fill(); }
    }
    return { col, met };
  }

  const cache = {};
  const once = (k, f) => cache[k] || (cache[k] = f());

  // ---------- MALZEMELER (paylaşılır; değiştirmek için .clone()) ----------
  K.mat = {
    // Fosfatlı (parkerize) çelik: koyu, mat-metal, ince çizikler
    get parkerized() { return once('park', () => { const r = roughCanvas(256, 150, 18, 30, 60); return new THREE.MeshStandardMaterial({ name: 'Parkerize', color: 0x2a2b2d, metalness: .85, roughness: 1, roughnessMap: tex(r, { repeat: 2 }), normalMap: tex(heightToNormal(roughCanvas(256, 128, 20, 40, 0), 1.2), { repeat: 2 }), normalScale: new THREE.Vector2(.25, .25), envMapIntensity: 1 }); }); },
    // Maviletilmiş (blued) çelik: daha parlak, hafif mavi-siyah
    get blued() { return once('blued', () => new THREE.MeshPhysicalMaterial({ name: 'Mavilenmis', color: 0x1c2026, metalness: 1, roughness: 1, roughnessMap: tex(roughCanvas(256, 70, 12, 25, 0), { repeat: 2 }), clearcoat: .35, clearcoatRoughness: .25 })); },
    // Çıplak/işlenmiş çelik (namlu ağzı, cıvata, pim, aşınmış kenar)
    get steel() { return once('steel', () => new THREE.MeshStandardMaterial({ name: 'Celik', color: 0x8a8d92, metalness: 1, roughness: 1, roughnessMap: tex(roughCanvas(256, 85, 15, 50, 0), { repeat: 3 }) })); },
    // Siyah anodize alüminyum (gövde, ray, dürbün)
    get anodized() { return once('anod', () => new THREE.MeshPhysicalMaterial({ name: 'Anodize', color: 0x17181a, metalness: .75, roughness: 1, roughnessMap: tex(roughCanvas(256, 115, 10, 15, 0), { repeat: 2 }), clearcoat: .2, clearcoatRoughness: .5 })); },
    // Siyah polimer (kabza, gövde) – kumlamalı
    get polymer() { return once('poly', () => new THREE.MeshStandardMaterial({ name: 'Polimer', color: 0x1e1f21, metalness: 0, roughness: .78, normalMap: tex(heightToNormal(stippleCanvas(256), 3), { repeat: 6 }), normalScale: new THREE.Vector2(.6, .6) })); },
    // Düz polimer (kabzanın kumlamasız yerleri)
    get polymerSmooth() { return once('polys', () => new THREE.MeshStandardMaterial({ name: 'PolimerDuz', color: 0x222326, metalness: 0, roughness: .55, roughnessMap: tex(roughCanvas(128, 140, 12, 6, 0), { repeat: 2 }) })); },
    // Kahverengi-yeşil (FDE / toprak) polimer
    get polymerTan() { return once('polyt', () => new THREE.MeshStandardMaterial({ name: 'PolimerToprak', color: 0x8a7457, metalness: 0, roughness: .8, normalMap: tex(heightToNormal(stippleCanvas(256), 2.5), { repeat: 6 }), normalScale: new THREE.Vector2(.5, .5) })); },
    // Lastik (dipçik pedi, tutamak kaplaması)
    get rubber() { return once('rub', () => new THREE.MeshStandardMaterial({ name: 'Lastik', color: 0x141414, metalness: 0, roughness: .92 })); },
    // Ceviz ahşap (cilalı)
    get walnut() { return once('wal', () => { const c = woodCanvas(512, [92, 52, 28], [40, 20, 10]); return new THREE.MeshPhysicalMaterial({ name: 'Ceviz', map: tex(c, { srgb: true }), color: 0xffffff, metalness: 0, roughness: .5, normalMap: tex(heightToNormal(c, 1.5)), normalScale: new THREE.Vector2(.3, .3), clearcoat: .5, clearcoatRoughness: .35 }); }); },
    // Açık meşe/kayın (eski tip el kundağı)
    get beech() { return once('bee', () => { const c = woodCanvas(512, [150, 98, 55], [96, 58, 30]); return new THREE.MeshStandardMaterial({ name: 'Kayin', map: tex(c, { srgb: true }), metalness: 0, roughness: .62, normalMap: tex(heightToNormal(c, 1.2)), normalScale: new THREE.Vector2(.25, .25) }); }); },
    // Askerî yeşil boya, kenarlarda aşınma
    get oliveDrab() { return once('od', () => { const p = chippedPaint(512, [72, 78, 46], 70); return new THREE.MeshStandardMaterial({ name: 'HakiBoya', map: tex(p.col, { srgb: true }), metalnessMap: tex(p.met), roughnessMap: tex(p.met), metalness: 1, roughness: 1 }); }); },
    // Pirinç (kovan, mermi)
    get brass() { return once('brass', () => new THREE.MeshStandardMaterial({ name: 'Pirinc', color: 0xc9a24a, metalness: 1, roughness: .3 })); },
    // Bakır (mermi çekirdeği)
    get copper() { return once('cu', () => new THREE.MeshStandardMaterial({ name: 'Bakir', color: 0xb5643a, metalness: 1, roughness: .35 })); },
    // Dürbün merceği: kaplamalı cam, yeşil-mor yansıma
    get lens() { return once('lens', () => new THREE.MeshPhysicalMaterial({ name: 'Mercek', color: 0x0a1418, metalness: 0, roughness: .02, clearcoat: 1, clearcoatRoughness: 0, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [250, 600], envMapIntensity: 2 })); },
    // Namlu içi / delik karanlığı
    get bore() { return once('bore', () => new THREE.MeshBasicMaterial({ name: 'Delik', color: 0x020202 })); },
    // Nişangah noktası (tritium yeşili; hafif ışıklı)
    get tritium() { return once('trit', () => new THREE.MeshStandardMaterial({ name: 'Tritium', color: 0x2aff6a, emissive: 0x18ff50, emissiveIntensity: 1.2 })); },
    // Kırmızı nokta / lazer camı
    get redGlass() { return once('rg', () => new THREE.MeshPhysicalMaterial({ name: 'KirmiziCam', color: 0x400808, emissive: 0xff2020, emissiveIntensity: .6, roughness: .05, clearcoat: 1 })); },
  };

  // ---------- GEOMETRİ YARDIMCILARI ----------
  // Ekstrüzyon UV'leri metre cinsindendir; dokular 10 cm'de bir tekrar etsin diye ×10.
  const uv10 = g => { const a = g.attributes.uv; if (a) { for (let i = 0; i < a.array.length; i++) a.array[i] *= 10; a.needsUpdate = true; } return g; };
  K.uv10 = uv10;
  // Yan profil (XY düzleminde nokta listesi [[x,y],...]) → Z ekseninde kalınlık, pahlı kenar. Z=0'a ortalanır.
  // Silah gövdelerinin gerçekçi siluetini çizmek için ana araç budur.
  K.profile = (pts, depth, bevel = .002, curveSeg = 3) => {
    const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
    const b = Math.min(bevel, depth * .45);
    const g = new THREE.ExtrudeGeometry(s, { depth: depth - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: curveSeg, curveSegments: 8 });
    g.translate(0, 0, -(depth - b * 2) / 2); g.computeVertexNormals(); uv10(g); return g;
  };
  // THREE.Shape ile (eğri kullanmak isteyenler: shape.quadraticCurveTo, bezierCurveTo, delikler shape.holes)
  K.shapeGeo = (shape, depth, bevel = .002, curveSeg = 3) => {
    const b = Math.min(bevel, depth * .45);
    const g = new THREE.ExtrudeGeometry(shape, { depth: depth - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: curveSeg, curveSegments: 12 });
    g.translate(0, 0, -(depth - b * 2) / 2); g.computeVertexNormals(); uv10(g); return g;
  };
  // Yuvarlatılmış kutu (merkezde)
  K.rbox = (w, h, d, r = .003, seg = 2) => {
    r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return K.shapeGeo(s, d, Math.min(r, d * .4), seg);
  };
  // Torna profili X ekseni boyunca: [[x, yarıçap], ...] (namlu, susturucu, dürbün borusu, roket başlığı)
  K.lathe = (pts, seg = 24) => {
    const v = pts.map(([x, r]) => new THREE.Vector2(Math.max(r, 1e-5), x));
    const g = new THREE.LatheGeometry(v, seg); g.rotateZ(-Math.PI / 2); // lathe Y ekseni → X ekseni
    g.computeVertexNormals(); return g;
  };
  // X ekseni boyunca boru (iç delikli istenirse inner>0)
  K.tube = (r, len, seg = 20, inner = 0) => {
    if (!inner) { const g = new THREE.CylinderGeometry(r, r, len, seg, 1); g.rotateZ(-Math.PI / 2); return g; }
    return K.lathe([[-len / 2, inner], [-len / 2, r], [len / 2, r], [len / 2, inner], [-len / 2 + 1e-4, inner]], seg);
  };
  // Mesh ekle (gölge açık)
  K.mesh = (geo, mat, x = 0, y = 0, z = 0, parent) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m;
  };
  // Picatinny benzeri ray (X boyunca, üst yüzü y=0): length metre
  K.rail = (length, mat) => {
    const g = new THREE.Group(); const w = .021, n = Math.floor(length / .01);
    K.mesh(K.profile([[0, -.004], [length, -.004], [length, .0], [0, 0]], w * .75, .0008), mat, 0, 0, 0, g);
    for (let i = 0; i < n; i += 1) if (i % 2 === 0) K.mesh(K.profile([[0, 0], [.0052, 0], [.0052, .0035], [0, .0035]], w, .0006), mat, i * .01 + .002, 0, 0, g);
    return g;
  };
  // Vida/pim başı (Z yönüne bakan disk), sağ (+Z) ya da sol yüzeye
  K.pin = (r, len, mat) => { const g = new THREE.CylinderGeometry(r, r, len, 12); g.rotateX(Math.PI / 2); return new THREE.Mesh(g, mat || K.mat.steel); };
  // Namlu ağzında karanlık delik (X'e bakan disk)
  K.boreCap = (r) => { const g = new THREE.CircleGeometry(r, 16); g.rotateY(Math.PI / 2); return new THREE.Mesh(g, K.mat.bore); };

  // Bitiş: gölge ayarları, isim
  K.finish = (object, name) => { object.name = name || object.name; object.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return object; };
  return K;
}
