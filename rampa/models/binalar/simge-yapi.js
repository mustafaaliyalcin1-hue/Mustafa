// SÖZLEŞME — değiştirmeyin (özet, tamamı SOZLESME.md "İl simgeleri"):
//   export const TIPLER=[...]; export function build(THREE,tip,o,opt) → {g, boxes, label}
//   Yalnızca THREE (0.170). o = LMDEF seçenekleri (hepsi isteğe bağlı). opt.lite telefon (yarı bütçe),
//   opt.doku(ad,rx,ry) → PBR MeshStandardMaterial (doku/<ad>_c|_n|_m.jpg). g: zemin y=0, bloğun ortası,
//   ayak izi ≤ 52×52 m. boxes: [{x0,x1,z0,z1,h}] yerel çarpışma. label: tabela yüksekliği.
//   Bütçe ~40 bin üçgen, ~40 mesh (aynı malzeme tek mesh'te birleşir). Gerçek ışık yok.
//
// simge-yapi.js — mimari il simgeleri: cami, medrese/kervansaray, türbe, saat kulesi, Galata, İshak Paşa,
// Anıtkabir, Malazgirt anıtı, Hadrian Kapısı. Tanınır oranlar, özgün model. Bütün parçalar malzemeye göre
// kovalara toplanır, sonunda her malzeme tek BufferGeometry olur (≈10–14 mesh). UV: düz yüzlerde metre
// tabanlı üç düzlemli izdüşüm, silindir/kubbede çevre uzunluğuna göre ölçek.
// Dokular (ambientCG, CC0): y_kesme=Bricks008, y_traverten=Bricks024, y_tugla=Bricks018, y_mermer=Marble014,
// y_kursun=Metal015.

export const TIPLER = ['mosque', 'medrese', 'turbe', 'clock', 'tower', 'palace', 'anitkabir', 'obelisk', 'gate'];

const TAU = Math.PI * 2, PI = Math.PI;

// malzeme tanımları: d = doku adı, sc = doku tekrarı (metre), c = renk tonu, b = parlaklık çarpanı
const MD = {
  tas:    { d: 'y_kesme', sc: 2.3, c: 0xf4ead8, b: 1.32 },
  koyu:   { d: 'y_kesme', sc: 2.3, c: 0xb3a38c, b: 1.0 },
  trim:   { d: 'y_traverten', sc: 2.2, c: 0xfbf1e0, b: 1.08 },
  mtas:   { d: 'y_traverten', sc: 1.8, c: 0xf7eedf, b: 1.12 },
  trav:   { d: 'y_traverten', sc: 2.8, c: 0xf6e7cc, b: 1.2 },
  mermer: { d: 'y_mermer', sc: 3, c: 0xffffff, b: 1.0 },
  zemin:  { d: 'y_traverten', sc: 1.7, c: 0xd8cfc0, b: 0.72 },
  kaya:   { d: 'y_kesme', sc: 5, c: 0x9a8b76, b: 0.95 },
  kursun: { d: 'y_kursun', sc: 3.2, c: 0xc2cad2, b: 1.15, metal: 0.42 },
  tugla:  { d: 'y_tugla', sc: 1.5, c: 0xffffff, b: 0.85 },
  altin:  { c: 0xc8a046, m: 1, r: 0.3 },
  cam:    { c: 0x101418, m: 0.3, r: 0.22 },
  cini:   { c: 0x1d8a8c, m: 0.05, r: 0.25 },
  yesil:  { c: 0x2c9a78, m: 0.05, r: 0.22 },
  kapi:   { c: 0x3a2617, r: 0.7 },
  kadran: { c: 0xf1ece0, r: 0.45 },
  siyah:  { c: 0x18150f, m: 0.5, r: 0.45 },
  servi:  { c: 0x2a3a22, r: 0.95 },
  tunc:   { c: 0x7c5f36, m: 0.85, r: 0.42 },
  su:     { c: 0x2d4b52, m: 0.1, r: 0.08 },
  bayrak: { c: 0xffffff, r: 0.7, side: 1, sc: 1, flag: 1 },
};

// Türk bayrağı dokusu (ay yıldız) ve 0..1 UV'li bayrak bezi
function flagTex(THREE) {
  const c = document.createElement('canvas'); c.width = 192; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#d8151f'; x.fillRect(0, 0, 192, 128); x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 32, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#d8151f'; x.beginPath(); x.arc(72, 64, 25.6, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fff'; x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6.4 : 16; x.lineTo(108 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
  x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function flagGeo(g) { g = g.clone(); g.userData.uvm = [1, 1]; return g; }

function kit(THREE, opt) {
  const lite = !!opt.lite, Q = lite ? 0.5 : 1, SG = n => Math.max(4, Math.round(n * Q));
  const B = {}, tints = {}, boxes = [], cache = new Map();
  const P = [new THREE.Matrix4()], M = new THREE.Matrix4(), V = new THREE.Vector3(), S = new THREE.Vector3(),
    Qt = new THREE.Quaternion(), E = new THREE.Euler();
  const gc = (k, f) => { let g = cache.get(k); if (!g) { g = f(); cache.set(k, g); } return g; };
  const f3 = v => (+v).toFixed(3);

  // ---- çekirdek: geometriyi dönüştürüp malzeme kovasına koy (UV burada metreye göre yazılır)
  function put(key, geo, x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
    const g = geo.clone();
    M.compose(V.set(x, y, z), Qt.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz));
    M.premultiply(P[P.length - 1]); g.applyMatrix4(M);
    const sc = (MD[key] && MD[key].sc) || 2, p = g.attributes.position.array, n = g.attributes.normal.array,
      cnt = p.length / 3, uv = new Float32Array(cnt * 2), um = geo.userData.uvm;
    if (um && geo.attributes.uv) {
      const s0 = geo.attributes.uv.array;
      for (let i = 0; i < cnt; i++) { uv[2 * i] = s0[2 * i] * um[0] / sc; uv[2 * i + 1] = s0[2 * i + 1] * um[1] / sc; }
    } else {
      for (let i = 0; i < cnt; i++) {
        const ax = Math.abs(n[3 * i]), ay = Math.abs(n[3 * i + 1]), az = Math.abs(n[3 * i + 2]),
          X = p[3 * i], Y = p[3 * i + 1], Z = p[3 * i + 2];
        if (ay >= ax && ay >= az) { uv[2 * i] = X / sc; uv[2 * i + 1] = Z / sc; }
        else if (ax >= az) { uv[2 * i] = Z / sc; uv[2 * i + 1] = Y / sc; }
        else { uv[2 * i] = X / sc; uv[2 * i + 1] = Y / sc; }
      }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    (B[key] || (B[key] = [])).push(g);
  }
  function push(x = 0, y = 0, z = 0, ry = 0, s = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));
    P.push(P[P.length - 1].clone().multiply(m));
  }
  const pop = () => P.pop();

  function merge(list) {
    let nv = 0, ni = 0;
    for (const g of list) { const c = g.attributes.position.count; nv += c; ni += g.index ? g.index.count : c; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2),
      idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let vo = 0, io = 0;
    for (const g of list) {
      const c = g.attributes.position.count;
      pos.set(g.attributes.position.array, vo * 3); nor.set(g.attributes.normal.array, vo * 3); uv.set(g.attributes.uv.array, vo * 2);
      if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[io++] = a[i] + vo; }
      else for (let i = 0; i < c; i++) idx[io++] = vo + i;
      vo += c; g.dispose();
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setIndex(new THREE.BufferAttribute(idx, 1));
    G.computeBoundingSphere(); return G;
  }
  function norm(hex) { const c = new THREE.Color(hex), m = Math.max(c.r, c.g, c.b, 1e-3); return c.multiplyScalar(1 / m); }
  function mat(k) {
    const d = MD[k] || { c: 0x888888 }; let m;
    if (d.d && opt.doku) {
      m = opt.doku(d.d, 1, 1);
      m.color.copy(norm(tints[k] ?? d.c)).multiplyScalar(d.b || 1);
      if (d.metal != null) m.metalness = d.metal;
    } else {
      m = new THREE.MeshStandardMaterial({ color: tints[k] ?? d.c, roughness: d.r ?? 0.85, metalness: d.m ?? 0 });
      if (d.d) m.color.copy(norm(tints[k] ?? d.c)).multiplyScalar(0.62 * (d.b || 1));
    }
    if (d.side) m.side = THREE.DoubleSide;
    if (d.flag && typeof document !== 'undefined') m.map = flagTex(THREE);
    m.name = 'simge-' + k; return m;
  }
  function done() {
    const g = new THREE.Group();
    for (const k in B) {
      if (!B[k].length) continue;
      const mesh = new THREE.Mesh(merge(B[k]), mat(k)); mesh.name = k;
      mesh.castShadow = k !== 'cam' && k !== 'kadran' && k !== 'su'; mesh.receiveShadow = true; g.add(mesh);
    }
    for (const g0 of cache.values()) { if (g0 && g0.dispose) g0.dispose(); else if (g0 && g0.gl) { g0.gl.dispose(); g0.fr.dispose(); } }
    return g;
  }

  // ---- temel geometriler (önbellekli)
  const box = (w, h, d) => gc(`b${f3(w)},${f3(h)},${f3(d)}`, () => new THREE.BoxGeometry(w, h, d));
  const cylG = (rt, rb, h, n, flat, open) => gc(`c${f3(rt)},${f3(rb)},${f3(h)},${n},${!!flat},${!!open}`, () => {
    let g = new THREE.CylinderGeometry(rt, rb, h, n, 1, !!open);
    if (flat) { g = g.toNonIndexed(); g.computeVertexNormals(); } else g.userData.uvm = [TAU * Math.max(rt, rb), h];
    return g;
  });
  // yivli (dilimli) silindir: tuğla minare, yeşil kubbe, sütun
  const flutG = (rt, rb, h, n, k = 0.86) => gc(`f${f3(rt)},${f3(rb)},${f3(h)},${n},${k}`, () => {
    let g = new THREE.CylinderGeometry(rt, rb, h, n * 2, 1, false); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); if (Math.abs(x) + Math.abs(z) < 1e-6) continue;
      const kk = Math.round(Math.atan2(x, z) / (PI / n)); if (kk % 2 !== 0) { p.setX(i, x * k); p.setZ(i, z * k); }
    }
    g = g.toNonIndexed(); g.computeVertexNormals(); return g;
  });
  const sphG = (r, w = 8, h = 6) => gc(`s${f3(r)},${w},${h}`, () => new THREE.SphereGeometry(r, w, h));
  const torG = (R, t, arc, rs = 5, ts = 14) => gc(`t${f3(R)},${f3(t)},${f3(arc)},${rs},${ts}`, () => new THREE.TorusGeometry(R, t, rs, lite ? Math.max(6, ts >> 1) : ts, arc));
  // basık kubbe profili (Osmanlı kubbesi yarım küreden biraz basık), half: yarım kubbe (+z tarafı)
  const domeG = (r, f, n, half) => gc(`d${f3(r)},${f3(f)},${n},${!!half}`, () => {
    const m = Math.max(4, Math.round(n / 3)), pts = [new THREE.Vector2(r * 1.035, -0.14), new THREE.Vector2(r * 1.035, 0.02)];
    for (let i = 0; i <= m; i++) { const a = i / m * PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, r * Math.cos(a)), r * f * Math.sin(a))); }
    const g = half ? new THREE.LatheGeometry(pts, Math.max(4, n >> 1), -PI / 2, PI) : new THREE.LatheGeometry(pts, n);
    g.userData.uvm = [TAU * r * (half ? 0.5 : 1), r * 1.6]; return g;
  });
  const coneG = (r, h, n, k) => gc(`k${f3(r)},${f3(h)},${n},${k}`, () => {
    const pts = [new THREE.Vector2(r * 1.04, 0), new THREE.Vector2(r, 0.12)];
    for (let i = 1; i <= 4; i++) { const t = i / 4; pts.push(new THREE.Vector2(Math.max(1e-4, r * (1 - t) * (1 + k * Math.sin(t * PI))), 0.12 + (h - 0.12) * t)); }
    const g = new THREE.LatheGeometry(pts, n); g.userData.uvm = [TAU * r, h]; return g;
  });

  // ---- kemer çizimi: sivri (pt) ya da yuvarlak; cx merkez, y0 taban
  function arch(s, w, h, pt, cx = 0, y0 = 0) {
    const r = w / 2, hs = Math.max(0.01, h - (pt ? w * 0.62 : r));
    s.moveTo(cx - r, y0); s.lineTo(cx + r, y0); s.lineTo(cx + r, y0 + hs);
    if (pt) { s.quadraticCurveTo(cx + r, y0 + hs + w * 0.42, cx, y0 + h); s.quadraticCurveTo(cx - r, y0 + hs + w * 0.42, cx - r, y0 + hs); }
    else s.absarc(cx, y0 + hs, r, 0, PI, false);
    s.lineTo(cx - r, y0); return s;
  }
  // kemerli duvar (revak cephesi): len×h levha, alttan açılan n kemer, kalınlık d (yerel z 0..d)
  const arcadeG = (len, h, n, aw, ah, d, pt) => gc(`a${f3(len)},${f3(h)},${n},${f3(aw)},${f3(ah)},${f3(d)},${pt}`, () => {
    const s = new THREE.Shape(), st = len / n, r = aw / 2, hs = Math.max(0.01, ah - (pt ? aw * 0.62 : r));
    s.moveTo(-len / 2, 0);
    for (let i = 0; i < n; i++) {
      const cx = -len / 2 + st * (i + 0.5);
      s.lineTo(cx - r, 0); s.lineTo(cx - r, hs);
      if (pt) { s.quadraticCurveTo(cx - r, hs + aw * 0.42, cx, ah); s.quadraticCurveTo(cx + r, hs + aw * 0.42, cx + r, hs); }
      else s.absarc(cx, hs, r, PI, 0, true);
      s.lineTo(cx + r, 0);
    }
    s.lineTo(len / 2, 0); s.lineTo(len / 2, h); s.lineTo(-len / 2, h); s.lineTo(-len / 2, 0);
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: lite ? 3 : 6 });
  });

  // ---- kemerli pencere: koyu cam + dışa taşan taş söve (derinlik hissi) + denizlik, istenirse demir parmaklık
  function win(x, y, z, ry, w, h, o = {}) {
    const pt = o.pt !== false, f = o.f ?? Math.max(0.12, w * 0.13), d = o.d ?? 0.22;
    const G = gc(`w${f3(w)},${f3(h)},${pt},${f3(f)},${f3(d)}`, () => {
      const cs = lite ? 2 : (pt ? 3 : 5), gl = new THREE.ShapeGeometry(arch(new THREE.Shape(), w, h, pt), cs);
      const sh = arch(new THREE.Shape(), w + 2 * f, h + f * 1.3, pt, 0, -f * 0.3); sh.holes.push(arch(new THREE.Path(), w, h, pt));
      return { gl, fr: new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: cs }) };
    });
    push(x, y, z, ry);
    put('cam', G.gl, 0, 0, 0.03); put(o.fk || 'trim', G.fr);
    if (o.sill !== false) put(o.fk || 'trim', box(w + 2 * f + 0.2, 0.14, d + 0.14), 0, -f * 0.3 - 0.07, (d + 0.14) / 2);
    if (o.grille && !lite) {
      const n = Math.max(2, Math.round(w / 0.32)), hb = h - (pt ? w * 0.62 : w / 2);
      for (let i = 1; i < n; i++) put('siyah', box(0.035, hb, 0.035), -w / 2 + w * i / n, hb / 2, 0.1);
      put('siyah', box(w, 0.035, 0.035), 0, hb * 0.5, 0.1);
    }
    pop();
  }
  // duvar yüzü boyunca pencere dizisi. ry: 0 ön(+z), PI arka, PI/2 sağ(+x), -PI/2 sol; off = merkezden yüze uzaklık
  function winRow(cx, cz, ry, off, len, y, n, w, h, o = {}) {
    if (n < 1) return; if (lite && n > 3 && !o.keep) n = Math.ceil(n * 0.6);
    push(cx, 0, cz, ry); const st = len / n;
    for (let i = 0; i < n; i++) { const t = -len / 2 + st * (i + 0.5); if (o.skip && Math.abs(t) < o.skip) continue; win(t, y, off, 0, w, h, o); }
    pop();
  }
  const faces = (fn) => { fn(0); fn(PI); fn(PI / 2); fn(-PI / 2); };

  // kütle: taş gövde + kademeli korniş + koyu taş subasman
  function mass(key, w, h, d, x, y, z, o = {}) {
    const ry = o.ry || 0;
    put(key, box(w, h, d), x, y + h / 2, z, ry);
    if (o.cor !== false) {
      const c = o.cor || 0.5;
      put('trim', box(w + 0.3, c * 0.55, d + 0.3), x, y + h - c * 0.55 / 2 - c * 0.45, z, ry);
      put('trim', box(w + 0.6, c * 0.45, d + 0.6), x, y + h - c * 0.45 / 2 + 0.04, z, ry);
    }
    if (o.plinth) put(o.pk || 'koyu', box(w + 0.35, o.plinth, d + 0.35), x, y + o.plinth / 2, z, ry);
    if (o.col) boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h: y + h });
  }
  function cyl(key, rt, rb, h, n, x, y, z, o = {}) { put(key, cylG(rt, rb, h, n, o.flat, o.open), x, y + h / 2, z, o.ry || 0); }
  // mazgallar (dişli parapet) — kutu duvarın üstüne
  function crenel(key, len, x, y, z, ry, o = {}) {
    const mw = o.w || 0.8, gap = o.g || 0.7, n = Math.max(1, Math.floor(len / (mw + gap))), t = o.t || 0.7, h = o.h || 0.9;
    if (lite && n > 8) return put(key, box(len, h * 0.5, t), x, y + h * 0.25, z, ry);
    push(x, y, z, ry); const st = len / n;
    for (let i = 0; i < n; i++) put(key, box(mw, h, t), -len / 2 + st * (i + 0.5), h / 2, 0);
    pop();
  }

  // alem: gövde + iki küre + hilal
  function alem(x, y, z, s = 1) {
    put('altin', cylG(0.05 * s, 0.09 * s, 0.5 * s, 6), x, y + 0.25 * s, z);
    put('altin', sphG(0.17 * s, 7, 5), x, y + 0.6 * s, z); put('altin', sphG(0.12 * s, 6, 4), x, y + 0.93 * s, z);
    put('altin', torG(0.26 * s, 0.055 * s, PI * 1.4, 4, 9), x, y + 1.38 * s, z, (x * 3 + z) % PI, 1, 1, 1, 0, PI * 0.8);
  }
  // kubbe: isteğe bağlı kasnak (pencereli, payandalı), kurşun kubbe, alem. Dönen: kubbe tepesi
  function dome(x, y, z, r, o = {}) {
    const n = SG(o.seg || 32), key = o.key || 'kursun', f = o.f || 0.92; let yy = y;
    if (o.drum) {
      const dh = o.drum, dk = o.dk || 'tas', dn = o.dn || n;
      cyl(dk, r * 1.03, r * 1.03, dh, dn, x, yy, z, { flat: true, ry: o.dry || 0 });
      let nw = o.wins || 0; if (lite) nw = nw > 8 ? Math.round(nw / 2) : nw;
      if (nw) {
        const ww = TAU * r / nw * 0.4, wh = Math.min(dh * 0.66, ww * 2.4);
        for (let i = 0; i < nw; i++) {
          const a = (i + 0.5) / nw * TAU; win(x + Math.sin(a) * r * 1.03, yy + dh * 0.16, z + Math.cos(a) * r * 1.03, a, ww, wh, { f: ww * 0.16, d: 0.2, sill: false });
          if (o.butt !== false) { const b = Math.max(0.3, TAU * r / nw * 0.2), a2 = a + PI / nw; put(dk, box(b, dh * 0.94, r * 0.16), x + Math.sin(a2) * r * 1.1, yy + dh * 0.47, z + Math.cos(a2) * r * 1.1, a2); }
        }
      }
      put('trim', cylG(r * 1.12, r * 1.07, 0.38, dn, true), x, yy + dh - 0.19, z, o.dry || 0); yy += dh;
    }
    put(key, domeG(r, f, n, false), x, yy, z);
    if (o.lantern) { cyl(key, r * 0.16, r * 0.18, r * 0.2, SG(12), x, yy + r * f - 0.1, z); yy += r * 0.2; }
    if (o.alem !== false) alem(x, yy + r * f - 0.05, z, o.as || Math.max(0.5, r * 0.11));
    return yy + r * f;
  }
  function halfDome(x, y, z, r, ry, o = {}) { put(o.key || 'kursun', domeG(r, o.f || 0.92, SG(o.seg || 28), true), x, y, z, ry); return y + r * (o.f || 0.92); }
  // ağırlık kulesi: sekizgen gövde + küçük kubbe + alem
  function turret(x, y, z, r, h, o = {}) {
    cyl(o.k || 'tas', r, r, h, 8, x, y, z, { flat: true, ry: PI / 8 });
    put('trim', cylG(r * 1.18, r * 1.12, 0.3, 8, true), x, y + h - 0.15, z, PI / 8);
    put('kursun', domeG(r * 0.95, 0.95, SG(12), false), x, y + h, z);
    alem(x, y + h + r * 0.9, z, Math.max(0.35, r * 0.4));
  }

  // Osmanlı minaresi: kare kürsü, pabuç, çokgen gövde, şerefeler (mukarnaslı kaide + korkuluk), petek, kurşun külah, alem
  function minaret(x, z, mh, o = {}) {
    const r = o.r || Math.max(0.8, mh * 0.03), y0 = o.y0 || 0, n = o.n ?? (mh >= 30 ? 3 : mh >= 21 ? 2 : 1), sg = SG(16), stk = o.key || 'mtas';
    let y = y0; const hb = o.base ?? Math.max(2.4, mh * 0.12);
    if (hb > 0) {
      put('tas', box(r * 2.7, hb, r * 2.7), x, y + hb / 2, z); put('trim', box(r * 2.95, 0.3, r * 2.95), x, y + hb - 0.15, z);
      put('koyu', box(r * 2.85, 0.6, r * 2.85), x, y + 0.3, z); y += hb;
      cyl(stk, r * 1.06, r * 1.36, 1.4, 8, x, y, z, { flat: true, ry: PI / 8 }); y += 1.4;
    }
    const top = y0 + mh, kh = Math.max(3, mh * 0.17), pet = Math.max(1.6, mh * 0.06), last = top - kh - pet - 1.4;
    const first = n > 1 ? y + (last - y) * 0.55 : last; let rr = r;
    for (let i = 0; i < n; i++) {
      const s = n > 1 ? first + (last - first) * i / (n - 1) : last;
      cyl(stk, rr, rr, s - y, sg, x, y, z, { flat: true }); y = s;
      cyl('trim', r * 1.45, rr * 0.98, 0.9, sg, x, y, z, { flat: true });
      if (!lite) put('trim', cylG(r * 1.28, r * 1.2, 0.2, sg, true), x, y + 0.4, z);
      y += 0.9;
      cyl('trim', r * 1.45, r * 1.45, 0.7, sg, x, y, z, { flat: true }); put('trim', cylG(r * 1.52, r * 1.52, 0.1, sg, true), x, y + 0.75, z);
      rr *= 0.93;
    }
    cyl(stk, rr * 0.96, rr * 0.96, top - kh - y, sg, x, y, z, { flat: true }); y = top - kh;
    put('kursun', cylG(rr * 1.14, rr * 1.12, 0.25, sg, true), x, y + 0.12, z);
    put('kursun', coneG(rr * 1.05, kh, sg, 0.04), x, y + 0.2, z);
    alem(x, top + 0.15, z, Math.max(0.6, r * 0.55));
    if (o.col !== false) boxes.push({ x0: x - r * 1.45, x1: x + r * 1.45, z0: z - r * 1.45, z1: z + r * 1.45, h: top });
    return top + 1.5;
  }
  // Selçuklu tuğla minare: silindir (ya da yivli) tuğla gövde, çini bilezikler, tek şerefe, kısa külah
  function minaretTugla(x, z, mh, o = {}) {
    const r = o.r || Math.max(1, mh * 0.045), y0 = o.y0 || 0, sg = SG(o.sides || 16), stk = o.key || 'tugla';
    let y = y0; const hb = o.base ?? mh * 0.14;
    if (hb > 0) { cyl('tas', r * 1.25, r * 1.32, hb, 8, x, y, z, { flat: true, ry: PI / 8 }); put('trim', cylG(r * 1.36, r * 1.36, 0.3, 8, true), x, y + hb - 0.15, z, PI / 8); y += hb; }
    const sh = o.serefe === false ? y0 + mh * 0.93 : y0 + mh * 0.78, hShaft = sh - y;
    if (o.fluted) put(stk, flutG(r * 0.88, r, hShaft, SG(12), 0.84), x, y + hShaft / 2, z);
    else cyl(stk, r * 0.88, r, hShaft, sg, x, y, z, { flat: !!o.flat });
    if (o.stripes) for (let i = 1; i < 7; i++) { const yy = y + hShaft * i / 7, rr = r - (r * 0.12) * i / 7 + 0.03; put(o.stripes, cylG(rr, rr, 0.55, sg, true), x, yy, z); }
    else for (const t of [0.3, 0.62, 0.95]) { const rr = r - r * 0.12 * t + 0.04; put('cini', cylG(rr, rr, t > 0.9 ? 0.9 : 0.5, sg, true), x, y + hShaft * t - 0.3, z); }
    y = sh;
    if (o.serefe !== false) {
      cyl('trim', r * 1.35, r * 0.88, 0.9, sg, x, y, z, { flat: true }); y += 0.9;
      cyl('trim', r * 1.35, r * 1.35, 0.75, sg, x, y, z, { flat: true });
      const ph = mh * 0.1; cyl(stk, r * 0.68, r * 0.7, ph, sg, x, y, z, { flat: true }); y += ph;
    } else { put('trim', cylG(r * 1.0, r * 0.9, 0.5, sg, true), x, y + 0.25, z); y += 0.5; }
    const kh = Math.max(1.6, y0 + mh - y);
    put(o.cap || 'kursun', coneG(r * (o.serefe === false ? 0.9 : 0.78), kh, sg, 0.06), x, y, z);
    if (o.alem !== false) alem(x, y + kh, z, Math.max(0.5, r * 0.45));
    if (o.col !== false) boxes.push({ x0: x - r * 1.4, x1: x + r * 1.4, z0: z - r * 1.4, z1: z + r * 1.4, h: y0 + mh });
    return y0 + mh + 1.2;
  }

  // revak: önde kemerli duvar + sütunlar, üstte döşeme ve küçük kubbeler. Yerel: arka y z=0, ön z=dep
  function portico(cx, cz, ry, len, dep, h, n, o = {}) {
    if (lite && n > 5) n = Math.ceil(n * 0.6);
    push(cx, o.y || 0, cz, ry);
    const st = len / n, aw = st - 0.7, ah = Math.min(h - 0.8, aw * 0.62 + Math.max(aw * 0.45, h * 0.42)), wd = 0.5, k = o.k || 'tas';
    put(k, arcadeG(len, h, n, aw, ah, wd, true), 0, 0, dep - wd);
    if (!o.noCol) {
      const ch = ah - aw * 0.62 - 0.35;
      for (let i = 0; i <= n; i++) {
        const x = -len / 2 + st * i + (i === 0 ? 0.35 : i === n ? -0.35 : 0);
        put(o.ck || 'mermer', cylG(0.27, 0.3, ch, SG(10)), x, ch / 2 + 0.25, dep - wd / 2);
        put('trim', box(0.78, 0.25, 0.78), x, 0.125, dep - wd / 2); put('trim', box(0.82, 0.35, 0.82), x, ch + 0.25 + 0.17, dep - wd / 2);
      }
    }
    put(k, box(len, 0.6, dep), 0, h + 0.3, dep / 2);
    put('trim', box(len + 0.4, 0.3, dep + 0.4), 0, h + 0.6 + 0.15, dep / 2);
    if (o.floor !== false) put('zemin', box(len, 0.35, dep), 0, 0.175, dep / 2);
    if (o.sides !== false) for (const sx of [-1, 1]) put(k, arcadeG(dep, h, 1, dep - 1.4, Math.min(h - 0.9, (dep - 1.4) * 1.3), wd, true), sx * (len / 2 - wd / 2), 0, dep / 2, PI / 2);
    if (o.domes !== false) {
      const dr = Math.min(st, dep) * 0.4;
      for (let i = 0; i < n; i++) dome(-len / 2 + st * (i + 0.5), h + 0.9, dep / 2, dr, { drum: dr * 0.28, seg: 16, dn: 8, alem: dr > 1.4, as: 0.4 });
    } else if (o.parapet) put('tas', box(len, 0.7, 0.35), 0, h + 1.25, dep - 0.2);
    pop();
  }

  // taç kapı: dışa taşan kütle, sivri kemerli derin niş, mukarnas kovuk, bordür kuşakları, ahşap kapı
  function portal(cx, cz, ry, w, h, d, o = {}) {
    push(cx, o.y || 0, cz, ry);
    const k = o.k || 'tas', aw = w * (o.aw || 0.5), ah = h * (o.ah || 0.74);
    put(k, arcadeG(w, h, 1, aw, ah, d, true), 0, 0, 0);
    put('koyu', box(aw, ah, 0.3), 0, ah / 2, 0.15);                          // niş arka duvarı
    // yan iç yüzler (nişin derinliği)
    // mukarnas: kademeli küçük hücreler
    const rows = lite ? 3 : 6, hs = ah - aw * 0.62, top = ah;
    for (let j = 0; j < rows; j++) {
      const y = hs - 0.6 + (top - hs + 0.4) * j / rows, rh = (top - hs + 0.4) / rows, t = j / rows, wRow = aw * (1 - t * 0.85), m = Math.max(1, Math.round(wRow / 0.55));
      for (let i = 0; i < m; i++) {
        const x = -wRow / 2 + wRow * (i + 0.5) / m, dd = ((i + j) % 2 ? 0.55 : 0.9) * Math.min(1, d / 1.4);
        put('trim', box(wRow / m * 0.86, rh * 0.86, dd), x, y + rh / 2, 0.3 + dd / 2);
      }
    }
    // kapı
    const dw = Math.min(aw * 0.55, 3.2), dh = Math.min(ah * 0.42, dw * 1.9);
    put('kapi', box(dw, dh, 0.12), 0, dh / 2, 0.36); put('trim', box(dw + 0.5, 0.45, 0.3), 0, dh + 0.22, 0.4);
    // bordürler
    const b = Math.max(0.35, w * 0.05);
    for (const sx of [-1, 1]) {
      put('trim', box(b, h * 0.92, 0.16), sx * (w / 2 - b * 0.9), h * 0.46, d + 0.08);
      put('trim', box(b * 0.6, ah * 0.98, 0.12), sx * (aw / 2 + b * 0.6), ah * 0.49, d + 0.06);
      if (!lite) put('koyu', box(aw * 0.18, ah * 0.4, 0.3), sx * (aw / 2 + (w / 2 - aw / 2) * 0.5), ah * 0.3, d - 0.05);
    }
    put('trim', box(w - b * 0.8, b, 0.16), 0, h * 0.92 - b / 2, d + 0.08);
    put('trim', box(w * 0.75, b * 1.3, 0.12), 0, ah + (h * 0.92 - b - ah) * 0.5, d + 0.06);
    put('trim', box(w + 0.4, 0.4, d + 0.4), 0, h + 0.2, d / 2);
    if (o.cren) crenel('trim', w, 0, h + 0.4, d - 0.35, 0, { h: 0.7, w: 0.5, g: 0.45, t: 0.5 });
    pop();
  }

  function servi(x, z, h = 11) {
    const g = gc(`sv${f3(h)}`, () => {
      const pts = [[0.02, 0], [h * 0.055, h * 0.07], [h * 0.085, h * 0.3], [h * 0.075, h * 0.55], [h * 0.045, h * 0.82], [0.01, h]].map(p => new THREE.Vector2(p[0], p[1]));
      return new THREE.LatheGeometry(pts, lite ? 5 : 8);
    });
    put('servi', g, x, 0, z, (x * 7 + z * 3) % 6);
  }
  function sadirvan(x, z, r = 2.4) {
    cyl('mermer', r, r * 1.04, 0.85, 8, x, 0, z, { flat: true, ry: PI / 8 });
    put('su', cylG(r * 0.92, r * 0.92, 0.05, 8, true), x, 0.8, z, PI / 8);
    cyl('mermer', r * 0.45, r * 0.5, 1.6, 8, x, 0, z, { flat: true, ry: PI / 8 });
    if (!lite) for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; put('mermer', cylG(0.14, 0.16, 3.4, 6), x + Math.sin(a) * r * 1.2, 1.7, z + Math.cos(a) * r * 1.2); }
    put('kursun', cylG(r * 1.55, r * 1.55, 0.35, 8, true), x, 3.55, z, PI / 8);
    put('kursun', domeG(r * 1.25, 0.6, SG(16), false), x, 3.7, z); alem(x, 3.7 + r * 0.75, z, 0.4);
  }
  const paving = (w, d, x = 0, z = 0) => put('zemin', box(w, 0.14, d), x, 0.07, z);
  const col = (x0, x1, z0, z1, h) => boxes.push({ x0, x1, z0, z1, h });
  const tint = (k, hex) => { if (hex != null) tints[k] = hex; };

  return { THREE, lite, SG, put, push, pop, box, cylG, flutG, sphG, torG, domeG, coneG, arch, arcadeG, win, winRow, faces, mass, cyl,
    crenel, alem, dome, halfDome, turret, minaret, minaretTugla, portico, portal, servi, sadirvan, paving, col, tint, boxes, done };
}

const darker = (hex, k = 0.72) => { const r = (hex >> 16 & 255) * k, g = (hex >> 8 & 255) * k, b = (hex & 255) * k; return (r << 16) | (g << 8) | b; };

// =============================== CAMİ ===============================
function mosque(K, o) {
  const s = o.s || 1, nm = o.minarets ?? 2;
  if (o.c != null) { K.tint('tas', o.c); K.tint('koyu', darker(o.c)); }
  if (o.lead != null) K.tint('kursun', o.lead);
  K.paving(51, 51);
  if (o.grid) return uluCami(K, o, s, nm);
  if (nm <= 1 && o.c != null) return selcukluCami(K, o, s);
  const casc = !!o.cascade, court = !!o.court, mh = o.mh || 28;
  let top = 0, L, zc, H, y0 = 0;
  const hallWins = (L, H, zc, y0, front) => K.faces(ry => {
    if (ry === 0 && front) return;
    const n = Math.max(3, Math.round(L / 4.2));
    K.winRow(0, zc, ry, L / 2, L * 0.9, y0 + 1.5, n, 1.25, 2.6, { grille: true, fk: 'trim' });
    K.winRow(0, zc, ry, L / 2, L * 0.9, y0 + H * 0.55, n, 1.1, 2.3);
    if (H > 11) K.winRow(0, zc, ry, L / 2, L * 0.6, y0 + H * 0.8, Math.max(2, n - 3), 0.9, 1.7);
  });
  if (casc) {
    // Sultanahmet / Sabancı: merkezi kubbe + dört yarım kubbe + köşe kubbeleri + dört ağırlık kulesi
    L = (court ? 30 : 33) * s; zc = court ? -9 : -4; const R = L / 4.3; H = R * 1.15;
    K.mass('tas', L, H, L, 0, 0, zc, { plinth: 1, cor: 0.6 }); K.col(-L / 2, L / 2, zc - L / 2, zc + L / 2, H);
    hallWins(L, H, zc, 0, false);
    for (const [dx, dz, ry] of [[0, 1, 0], [0, -1, PI], [1, 0, PI / 2], [-1, 0, -PI / 2]]) {
      K.put('tas', K.box(2 * R + 0.4, 0.8, 0.8), dx * R, H + 0.4, zc + dz * R, ry);           // yarım kubbe kemeri
      K.halfDome(dx * R, H + 0.8, zc + dz * R, R, ry);
      // yarım kubbe eteğinde küçük pencereler
      if (!K.lite) for (let i = 0; i < 5; i++) { const a = -PI / 2 + PI * (i + 0.5) / 5 + ry; K.win(dx * R + Math.sin(a) * R * 1.03, H + 0.85, zc + dz * R + Math.cos(a) * R * 1.03, a, 0.7, 1.2, { sill: false, d: 0.15 }); }
    }
    const crown = H + 0.8 + R * 0.92;
    K.mass('tas', 2 * R, crown - H, 2 * R, 0, H, zc, { cor: 0.5 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      K.dome(sx * 1.55 * R, H, zc + sz * 1.55 * R, R * 0.5, { drum: R * 0.18, wins: 8, seg: 20, dn: 8 });
      K.turret(sx * R, H, zc + sz * R, R * 0.2, crown - H + R * 0.45);
    }
    top = K.dome(0, crown, zc, R * 0.98, { drum: R * 0.26, wins: 24, seg: 40 });
  } else {
    // tek kubbeli: Selimiye (4 minare, büyük) ya da Muradiye / Rüstem Paşa
    const big = nm >= 4; L = (big ? 28 : 21) * s; const R = L * 0.4; H = L * (big ? 0.35 : 0.42); zc = big ? -4 : -2.5;
    if (s < 0.88) {   // Rüstem Paşa: dükkânların üstünde yüksek sekiye oturur
      y0 = 3.4; const W = L + 7, D = L + 13;
      K.put('koyu', K.box(W, y0, D), 0, y0 / 2, zc + 1.5); K.put('trim', K.box(W + 0.3, 0.35, D + 0.3), 0, y0 - 0.17, zc + 1.5);
      K.paving(W - 0.5, D - 0.5, 0, zc + 1.5); K.put('zemin', K.box(W - 0.4, 0.1, D - 0.4), 0, y0 + 0.05, zc + 1.5);
      for (const [ry, off, len] of [[0, D / 2, W], [PI / 2, W / 2, D], [-PI / 2, W / 2, D]]) {
        K.push(0, 0, zc + 1.5, ry); const n = Math.round(len / 3.2);
        for (let i = 0; i < n; i++) { const x = -len / 2 + len * (i + 0.5) / n; if (ry === 0 && Math.abs(x) < 2.5) continue; K.put('kapi', K.box(2, 2.4, 0.1), x, 1.2, off + 0.02); K.put('trim', K.box(2.4, 0.3, 0.25), x, 2.55, off + 0.1); }
        K.pop();
      }
      for (let i = 0; i < 8; i++) K.put('trim', K.box(4, 0.42, 0.45), 0, i * 0.42 + 0.21, zc + 1.5 + D / 2 + 3.4 - i * 0.45);
      K.col(-W / 2, W / 2, zc + 1.5 - D / 2, zc + 1.5 + D / 2, y0);
    }
    K.mass('tas', L, H, L, 0, y0, zc, { plinth: 0.9, cor: 0.55 }); K.col(-L / 2, L / 2, zc - L / 2, zc + L / 2, y0 + H);
    hallWins(L, H, zc, y0, false);
    // sekizgen geçiş kasnağı
    const tb = H + y0, th = R * 0.32, ro = R * 1.2;
    K.cyl('tas', ro * 0.98, ro, th, 8, 0, tb, zc, { flat: true, ry: PI / 8 }); K.put('trim', K.cylG(ro * 1.04, ro * 1.0, 0.4, 8, true), 0, tb + th - 0.2, zc, PI / 8);
    if (big) {
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.turret(Math.sin(a) * ro * 1.0, tb, zc + Math.cos(a) * ro * 1.0, R * 0.1, th + R * 0.26); }
      // yan revaklar (iki katlı galeri izlenimi)
      for (const sx of [-1, 1]) K.portico(sx * (L / 2), zc, sx * PI / 2, L * 0.86, 3.6, H * 0.42, 7, { y: y0, domes: false, parapet: true });
    } else for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.turret(sx * (L / 2 - 1.2), tb, zc + sz * (L / 2 - 1.2), R * 0.1, R * 0.38);
    top = K.dome(0, tb + th, zc, R, { drum: R * (big ? 0.16 : 0.2), wins: big ? 32 : 16, seg: big ? 44 : 32 });
  }
  // son cemaat yeri (revak) ya da avlu
  const front = zc + L / 2;
  if (court) {
    const Wc = L, Dc = Math.min(21, 23.8 - front), z1 = front + Dc, dep = 4.2, h = 6.2;
    K.portico(0, front, 0, L, dep, h + 1, 7, { y: 0 });
    // avlu dış duvarları + içe bakan revaklar
    K.mass('tas', Wc, h + 0.6, 0.9, 0, 0, z1 - 0.45, { plinth: 0.7, col: true });
    for (const sx of [-1, 1]) K.mass('tas', 0.9, h + 0.6, Dc, sx * (Wc / 2 - 0.45), 0, front + Dc / 2, { plinth: 0.7, col: true });
    K.winRow(0, z1 - 0.45, 0, 0.45, Wc, 1.5, 8, 1.1, 2.3, { skip: 4.5, grille: true });
    for (const sx of [-1, 1]) K.winRow(sx * (Wc / 2 - 0.45), front + Dc / 2, sx * PI / 2, 0.45, Dc, 1.5, 5, 1.1, 2.3, { grille: true });
    K.portico(0, z1 - 0.9, PI, Wc - 1.8, dep - 0.9, h, 7, { sides: false });
    for (const sx of [-1, 1]) K.portico(sx * (Wc / 2 - 0.9), front + dep + (Dc - dep - dep) / 2, -sx * PI / 2, Dc - 2 * dep, dep - 0.9, h, 3, { sides: false });
    K.portal(0, z1, 0, 7.5, h + 4.5, 1.6, {});
    K.sadirvan(0, front + dep + (Dc - 2 * dep) / 2 + 0.5, 2.1);
    const m6 = [[-1, front - L], [1, front - L], [-1, front], [1, front]];
    for (const [sx, zz] of m6) K.minaret(sx * (L / 2 + 1.4), zz + (zz === front ? 1.5 : 1.2), mh);
    if (nm >= 6) for (const sx of [-1, 1]) K.minaret(sx * (Wc / 2 + 1.4), z1 - 1.2, mh * 0.82, { r: 1.0, n: 2 });
  } else {
    const dep = 6;
    K.portico(0, front, 0, L * 0.86, dep, Math.max(6, H * 0.6), 5, { y: y0 });
    K.col(-L * 0.43, L * 0.43, front, front + dep, y0 + H * 0.6);
    const ms = [];
    if (nm === 1) ms.push([L / 2 + 1.5, front + 1.2]);
    else if (nm === 2) ms.push([-L / 2 - 1.5, front + 1.2], [L / 2 + 1.5, front + 1.2]);
    else { for (const sx of [-1, 1]) for (const sz of [-1, 1]) ms.push([sx * (L / 2 + 1.5), zc + sz * (L / 2 + (sz > 0 ? 1.4 : 1.5))]); }
    for (const [x, z] of ms) K.minaret(x, z, mh, { y0 });
    if (nm >= 6) for (const sx of [-1, 1]) K.minaret(sx * (L / 2 + 1.5), Math.min(24.5, front + dep + 3.5), mh * 0.85, { n: 2 });
    // ön avlu: şadırvan ve servi
    const fz = Math.min(front + dep + 6, 20);
    if (fz + 3 < 25 && y0 === 0) K.sadirvan(0, fz, 2.1);
    if (!K.lite) for (const sx of [-1, 1]) for (const zz of [fz - 2, fz + 3]) if (zz < 24) K.servi(sx * 9, zz, 10);
  }
  return { top: Math.max(top, mh + y0 + 1.5) };
}

// Bursa Ulu Camii: 5×4 eşit kubbeli çok ayaklı plan, iki minare
function uluCami(K, o, s, nm) {
  const bay = 7.6 * Math.min(s, 1.05), nx = 5, nz = 4, W = bay * nx, D = bay * nz, H = 10.5, zc = -2.5, mh = o.mh || 27;
  K.mass('tas', W, H, D, 0, 0, zc, { plinth: 1.1, cor: 0.6, col: true });
  K.faces(ry => {
    const along = (ry === 0 || ry === PI) ? W : D, off = (ry === 0 || ry === PI) ? D / 2 : W / 2, n = Math.round(along / 3.8);
    K.winRow(0, zc, ry, off, along * 0.94, 1.6, n, 1.3, 2.7, { grille: true, skip: ry === 0 ? 4.5 : 0 });
    K.winRow(0, zc, ry, off, along * 0.94, 6.4, n, 1.1, 2.4, { skip: ry === 0 ? 4.5 : 0 });
  });
  // dış cephede kemerli sağır nişler (Bursa Ulu'nun karakteristik cephesi)
  if (!K.lite) K.faces(ry => {
    const along = (ry === 0 || ry === PI) ? W : D, off = (ry === 0 || ry === PI) ? D / 2 : W / 2, n = Math.round(along / bay);
    K.push(0, 0, zc, ry); for (let i = 1; i < n; i++) K.put('tas', K.box(0.7, H - 1.2, 0.35), -along / 2 + along * i / n, (H - 1.2) / 2 + 0.6, off + 0.17); K.pop();
  });
  K.portal(0, zc + D / 2, 0, 8, H + 2, 1.4, {});
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = -W / 2 + bay * (i + 0.5), z = zc - D / 2 + bay * (j + 0.5), lan = (i === 2 && j === 1);
    K.put('tas', K.box(bay * 0.94, 1.0, bay * 0.94), x, H + 0.5, z);
    K.dome(x, H + 1.0, z, bay * 0.43, { drum: 1.4, wins: K.lite ? 0 : 8, dn: 8, dry: PI / 8, seg: 24, butt: false, lantern: lan, as: 0.55 });
  }
  const top = H + 1 + 1.4 + bay * 0.43 * 0.92;
  if (nm >= 1) K.minaret(-W / 2 - 1.5, zc + D / 2 - 1.5, mh, { n: 2 });
  if (nm >= 2) K.minaret(W / 2 + 1.5, zc + D / 2 - 1.5, mh, { n: 1 });
  if (!K.lite) for (const sx of [-1, 1]) for (const z of [zc + D / 2 + 4, zc + D / 2 + 9]) K.servi(sx * 14, z, 10);
  K.sadirvan(0, zc + D / 2 + 7, 2.0);
  return { top: Math.max(top, mh + 1.5) };
}

// Siirt Ulu Camii: düz damlı Selçuklu harimi, mihrap önü kubbesi, çinili tuğla minare
function selcukluCami(K, o, s) {
  const W = 32 * s, D = 22 * s, H = 9, zc = -3, mh = o.mh || 24;
  K.mass('tas', W, H, D, 0, 0, zc, { plinth: 0.9, cor: 0.45, col: true });
  K.crenel('tas', W, 0, H, zc + D / 2 - 0.35, 0, { h: 0.6, w: 0.6, g: 0.4, t: 0.5 });
  K.crenel('tas', W, 0, H, zc - D / 2 + 0.35, 0, { h: 0.6, w: 0.6, g: 0.4, t: 0.5 });
  for (const sx of [-1, 1]) K.crenel('tas', D, sx * (W / 2 - 0.35), H, zc, PI / 2, { h: 0.6, w: 0.6, g: 0.4, t: 0.5 });
  K.faces(ry => { const al = (ry === 0 || ry === PI) ? W : D, off = (ry === 0 || ry === PI) ? D / 2 : W / 2; K.winRow(0, zc, ry, off, al * 0.9, 2.2, Math.round(al / 4.5), 1.0, 2.2, { grille: true, skip: ry === 0 ? 4 : 0 }); });
  K.portal(0, zc + D / 2, 0, 7.5, H + 2.5, 1.5, { cren: true });
  K.put('tas', K.box(10, 1.2, 10), 0, H + 0.6, zc - D * 0.18);
  const top = K.dome(0, H + 1.2, zc - D * 0.18, 4.4 * s, { drum: 2.2, wins: 8, dn: 8, dry: PI / 8, seg: 28, butt: false });
  K.minaretTugla(W / 2 + 2.2, zc + D / 2 - 2.5, mh, { r: 1.25 });
  if (!K.lite) for (const sx of [-1, 1]) K.servi(sx * 10, zc + D / 2 + 6, 9);
  return { top: Math.max(top, mh + 1.5) };
}

// =============================== MEDRESE / KERVANSARAY ===============================
// avlulu kütle: dört kanat + avluya bakan revaklar + arka eyvan
function avluluBlok(K, W, D, H, zc, t, o = {}) {
  K.mass('tas', W, H, t, 0, 0, zc + D / 2 - t / 2, { plinth: 0.8, col: true });
  K.mass('tas', W, H, t, 0, 0, zc - D / 2 + t / 2, { plinth: 0.8, col: true });
  for (const sx of [-1, 1]) K.mass('tas', t, H, D - 2 * t, sx * (W / 2 - t / 2), 0, zc, { plinth: 0.8, col: true });
  K.put('zemin', K.box(W - 2 * t, 0.2, D - 2 * t), 0, 0.1, zc);
  // revaklar (tonozlu: kubbesiz, düz damlı)
  const ph = Math.min(H * 0.6, 5.2), pd = 3;
  for (const sx of [-1, 1]) K.portico(sx * (W / 2 - t), zc, -sx * PI / 2, D - 2 * t - 0.2, pd, ph, Math.max(2, Math.round((D - 2 * t) / 3.6)), { domes: false, sides: false, ck: 'tas' });
  if (o.eyvan !== false) K.portal(0, zc - D / 2 + t, 0, Math.min(10, W * 0.32), H + 1.2, 1.0, { ah: 0.8, aw: 0.62 });
  // dış duvarda dar mazgal pencereler
  K.faces(ry => {
    if (ry === 0 && o.noFront) return;
    const al = (ry === 0 || ry === PI) ? W : D, off = (ry === 0 || ry === PI) ? D / 2 : W / 2;
    K.winRow(0, zc, ry, off, al * 0.86, H * 0.45, Math.round(al / 5), 0.7, 1.5, { skip: ry === 0 ? (o.skip || 7) : 0, f: 0.18 });
  });
}

function medrese(K, o) {
  if (o.c != null) { K.tint('tas', o.c); K.tint('koyu', darker(o.c)); }
  if (o.mc != null) K.tint('tugla', o.mc);
  K.paving(51, 51);
  const nm = o.minarets || 0;
  let top = 0;
  if (nm >= 2) {
    // Çifte Minareli Medrese: çift yivli tuğla minareli taç kapı, iki katlı avlu, arkada Hatuniye kümbeti
    const W = 32, D = 38, H = 9, zc = 1.5, t = 7;
    avluluBlok(K, W, D, H, zc, t, { skip: 7 });
    K.faces(ry => { if (ry === 0) return; const al = (ry === PI) ? W : D, off = (ry === PI) ? D / 2 : W / 2; K.winRow(0, zc, ry, off, al * 0.86, 1.6, Math.round(al / 5), 0.8, 1.6, { f: 0.18, grille: true }); });
    const fz = zc + D / 2, pw = 12, ph = 14;
    K.portal(0, fz, 0, pw - 6.4, ph, 2, {});
    for (const sx of [-1, 1]) {
      const x = sx * (pw / 2 - 1.6);
      K.mass('tas', 3.2, ph, 3.2, x, 0, fz + 0.4, { cor: 0.45, col: true });
      if (!K.lite) { K.put('trim', K.box(0.3, ph * 0.8, 0.2), x, ph * 0.45, fz + 2.05); }
      top = K.minaretTugla(x, fz + 0.4, (o.mh || 27) - ph, { y0: ph, r: 1.25, fluted: true, serefe: false, base: 1.2, alem: false, cap: 'tugla' });
    }
    const kz = zc - D / 2 - 4.2;
    K.cyl('tas', 4.2, 4.3, 8.5, 12, 0, 0, kz, { flat: true }); K.put('koyu', K.cylG(4.5, 4.5, 0.8, 12, true), 0, 0.4, kz);
    K.put('trim', K.cylG(4.5, 4.35, 0.45, 12, true), 0, 8.3, kz);
    K.put('tas', K.cylG(0.05, 4.35, 5, 12, true), 0, 8.5 + 2.5, kz);
    for (let i = 0; i < 12; i += K.lite ? 3 : 2) { const a = (i + 0.5) / 12 * TAU; K.win(Math.sin(a) * 4.15, 3.2, kz + Math.cos(a) * 4.15, a, 0.7, 1.6, { f: 0.2 }); }
    K.col(-4.3, 4.3, kz - 4.3, kz + 4.3, 13.5);
    top = Math.max(top, 14);
  } else if (nm === 1 && o.c == null) {
    // Cacabey: kapalı avlulu, ortası fenerli kubbe (gözlemevi), taç kapı köşesinde çinili tuğla minare
    const W = 26, D = 26, H = 9.5, zc = -2;
    K.mass('tas', W, H, D, 0, 0, zc, { plinth: 0.9, cor: 0.5, col: true });
    K.faces(ry => K.winRow(0, zc, ry, W / 2, W * 0.86, 3.2, 5, 0.75, 1.6, { skip: ry === 0 ? 6 : 0, f: 0.2 }));
    K.portal(0, zc + D / 2, 0, 10, H + 3, 1.8, {});
    K.put('tas', K.box(14, 1.4, 14), 0, H + 0.7, zc);
    top = K.dome(0, H + 1.4, zc, 6.2, { drum: 1.8, dn: 8, dry: PI / 8, wins: 8, butt: false, lantern: true, seg: 32 });
    K.minaretTugla(-6.6, zc + D / 2 + 1.0, o.mh || 24, { r: 1.2 });
    if (!K.lite) for (const sx of [-1, 1]) K.servi(sx * 9, zc + D / 2 + 6, 9);
  } else if (nm === 1) {
    // Divriği Ulu Camii ve Darüşşifası: düz damlı uzun kütle, iki anıtsal taç kapı, sekizgen piramit külahlı kubbe
    const W = 44, D = 26, H = 10, zc = -4;
    K.mass('tas', W * 0.62, H, D, -W * 0.19, 0, zc, { plinth: 1, cor: 0.5, col: true });
    K.mass('tas', W * 0.38, H + 1.5, D, W * 0.31, 0, zc, { plinth: 1, cor: 0.5, col: true });
    K.faces(ry => { const al = (ry === 0 || ry === PI) ? W : D, off = (ry === 0 || ry === PI) ? D / 2 : W / 2; K.winRow(0, zc, ry, off, al * 0.9, 3, Math.round(al / 5), 0.9, 1.9, { f: 0.22, grille: true, skip: ry === 0 ? 0 : 0 }); });
    // kuzey kapısı (en süslü) ve batı kapısı, darüşşifa kapısı
    K.portal(-9, zc + D / 2, 0, 10, H + 4, 2.6, {});
    K.portal(-W / 2, zc, -PI / 2, 8, H + 2.5, 2, {});
    K.portal(W * 0.31, zc + D / 2, 0, 8.5, H + 4, 2.2, {});
    // mihrap önü: sekizgen kasnak + sekiz yüzlü piramit külah (taş)
    K.cyl('tas', 4.6, 4.8, 3.2, 8, -6, H, zc - 5, { flat: true, ry: PI / 8 }); K.put('trim', K.cylG(5, 4.85, 0.4, 8, true), -6, H + 3.0, zc - 5, PI / 8);
    K.put('tas', K.cylG(0.05, 5, 6, 8, true), -6, H + 3.2 + 3, zc - 5, PI / 8);
    // darüşşifa fener kubbesi
    K.put('tas', K.box(7, 1, 7), W * 0.31, H + 1.5 + 0.5, zc - 2);
    K.dome(W * 0.31, H + 2.5, zc - 2, 3, { drum: 1.4, dn: 8, dry: PI / 8, wins: 4, butt: false, key: 'tas', alem: false, lantern: true });
    top = H + 3.2 + 6;
    K.minaretTugla(-W / 2 + 2.2, zc + D / 2 + 1.6, o.mh || 22, { r: 1.15, sides: 8, flat: true, key: 'tas', stripes: 'koyu', cap: 'tas', alem: false });
  } else {
    // Sultanhanı Kervansarayı: burçlu sur duvarları, dev taç kapı, avlu ortasında köşk mescit, arkada kapalı han
    const W = 44, D = 48, H = 10, zc = 0, t = 6, zs = 0;   // zs: avlu/kapalı kısım sınırı
    // kapalı kısım (arka yarı) — yüksek orta nef + fener
    K.mass('tas', W, H + 1, D / 2, 0, 0, zc - D / 4, { plinth: 0.9, cor: 0.45, col: true });
    K.mass('tas', 9, H + 4.5, D / 2 - 1, 0, 0, zc - D / 4, { cor: 0.45 });
    K.cyl('tas', 3.2, 3.3, 3, 8, 0, H + 4.5, zc - D / 4, { flat: true, ry: PI / 8 }); K.put('trim', K.cylG(3.5, 3.4, 0.35, 8, true), 0, H + 7.3, zc - D / 4, PI / 8);
    K.put('tas', K.cylG(0.05, 3.45, 4, 8, true), 0, H + 7.5 + 2, zc - D / 4, PI / 8);
    for (let i = 0; i < 8; i += 2) { const a = (i + 0.5) / 8 * TAU; K.win(Math.sin(a) * 3.15, H + 5.0, zc - D / 4 + Math.cos(a) * 3.15, a, 0.6, 1.4, { f: 0.15, sill: false }); }
    // ön yarı: avlu
    const Dz = D / 2;
    K.mass('tas', W, H, t, 0, 0, zc + D / 2 - t / 2, { plinth: 0.9, cor: 0.45, col: true });
    for (const sx of [-1, 1]) K.mass('tas', t, H, Dz - t, sx * (W / 2 - t / 2), 0, zs + (Dz - t) / 2, { plinth: 0.9, cor: 0.45, col: true });
    K.put('zemin', K.box(W - 2 * t, 0.2, Dz - t), 0, 0.1, zs + (Dz - t) / 2);
    for (const sx of [-1, 1]) K.portico(sx * (W / 2 - t), zs + (Dz - t) / 2, -sx * PI / 2, Dz - t - 0.4, 3, 5, 4, { domes: false, sides: false, ck: 'tas' });
    K.portico(0, zs, 0, W - 2 * t - 0.4, 2.6, 5.2, 7, { domes: false, sides: false, ck: 'tas' });
    // köşk mescit: dört kemer üstünde küçük mescit
    const kz = zs + (Dz - t) / 2;
    K.push(0, 0, kz, 0); for (let i = 0; i < 4; i++) { const a = i * PI / 2; K.put('tas', K.arcadeG(6, 4.2, 1, 3.6, 3.4, 0.6, true), Math.sin(a) * 2.4, 0, Math.cos(a) * 2.4 - 0.3 * Math.cos(a), a); } K.pop();
    K.mass('tas', 6, 3.2, 6, 0, 4.2, kz, { cor: 0.35 });
    K.put('tas', K.cylG(0.05, 2.6, 2.4, 8, true), 0, 7.4 + 1.2, kz, PI / 8);
    K.col(-3, 3, kz - 3, kz + 3, 7.4);
    // burçlar: ön köşelerde kare, yanlarda yarım yuvarlak, arka köşelerde sekizgen
    for (const sx of [-1, 1]) {
      K.mass('tas', 3.6, H + 1.2, 3.6, sx * (W / 2 + 0.6), 0, zc + D / 2 - 1.2, { cor: 0.4, col: true });
      K.cyl('tas', 2.2, 2.3, H + 1.6, 8, sx * (W / 2 + 0.4), 0, zc - D / 2 + 0.6, { flat: true, ry: PI / 8 });
      K.col(sx * (W / 2 + 0.4) - 2.3, sx * (W / 2 + 0.4) + 2.3, zc - D / 2 - 1.7, zc - D / 2 + 2.9, H);
      for (let k = 1; k < 6; k++) { const z = zc - D / 2 + D * k / 6; K.cyl('tas', 1.6, 1.7, H - 0.4, SG16(K), sx * (W / 2), 0, z, {}); }
    }
    for (let k = 1; k < 5; k++) { const x = -W / 2 + W * k / 5; if (Math.abs(x) > 6) K.cyl('tas', 1.6, 1.7, H - 0.4, SG16(K), x, 0, zc - D / 2, {}); }
    K.faces(ry => { if (ry === 0) return; const al = (ry === PI) ? W : D, off = (ry === PI) ? D / 2 : W / 2; K.winRow(0, zc, ry, off, al * 0.8, H * 0.55, Math.round(al / 9), 0.35, 1.3, { f: 0.22, sill: false, pt: false }); });
    K.portal(0, zc + D / 2, 0, 12.5, H + 4.5, 2.6, { cren: true });
    top = H + 9.5;
  }
  return { top };
}
const SG16 = K => K.SG(14);

// =============================== TÜRBE ===============================
function turbe(K, o) {
  K.paving(51, 51);
  if (o.green) {
    // Mevlana: kurşun kubbeli semahane + yeşil yivli kasnak ve külah (Kubbe-i Hadra), derviş hücreleri, şadırvan
    const zc = -8, W = 28, D = 14, H = 7.5;
    K.mass('tas', W, H, D, -2, 0, zc, { plinth: 0.8, cor: 0.45, col: true });
    K.faces(ry => { const al = (ry === 0 || ry === PI) ? W : D, off = (ry === 0 || ry === PI) ? D / 2 : W / 2; K.winRow(-2, zc, ry, off, al * 0.86, 1.5, Math.round(al / 3.6), 1.1, 2.3, { grille: true }); });
    for (const [x, r] of [[-12, 3.4], [-4.5, 4.4], [2.5, 2.8]]) { K.put('tas', K.box(r * 2.2, 0.9, r * 2.2), x, H + 0.45, zc); K.dome(x, H + 0.9, zc, r, { drum: r * 0.35, wins: 8, dn: 8, dry: PI / 8, seg: 28, butt: false }); }
    const gx = 8.5;
    K.mass('tas', 7.4, 10.5, 7.4, gx, 0, zc, { cor: 0.5, col: true });
    K.win(gx, 6.2, zc + 3.7, 0, 1.3, 2.4, {}); K.win(gx + 3.7, 6.2, zc, PI / 2, 1.3, 2.4, {});
    const gy = 10.5, dh = 7.6, ch = 9;
    K.put('trim', K.cylG(3.5, 3.6, 0.6, 16, true), gx, gy + 0.3, zc);
    K.put('yesil', K.flutG(2.9, 3.0, dh, K.SG(16), 0.86), gx, gy + 0.6 + dh / 2, zc);
    if (!K.lite) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.win(gx + Math.sin(a) * 2.95, gy + 2.4, zc + Math.cos(a) * 2.95, a, 0.55, 1.4, { f: 0.1, d: 0.12, sill: false, fk: 'yesil' }); }
    K.put('yesil', K.cylG(3.4, 3.15, 0.45, 32, true), gx, gy + 0.6 + dh + 0.22, zc);
    K.put('yesil', K.flutG(0.06, 3.3, ch, K.SG(16), 0.88), gx, gy + 1.05 + dh + ch / 2, zc);
    K.alem(gx, gy + 1.05 + dh + ch, zc, 0.9);
    // derviş hücreleri: önde küçük kubbeli revak dizisi, kuzeyde şadırvan
    for (const sx of [-1, 1]) K.portico(sx * 22, 6, sx > 0 ? -PI / 2 : PI / 2, 26, 4.2, 4.2, 7, {});
    for (const sx of [-1, 1]) K.col(sx * 22 - 4.6, sx * 22 + 4.6, -7, 19, 6);
    K.sadirvan(0, 8, 2.4);
    for (const sx of [-1, 1]) K.mass('tas', 13, 3.6, 1.0, sx * 10.5, 0, 23.6, { plinth: 0.5, cor: 0.3, col: true });
    K.portal(0, 23.1, 0, 8, 7.5, 1.2, {});
    if (!K.lite) for (const p of [[-10, 2], [10, 2], [-10, 16], [10, 16], [-5, 18], [5, 18]]) K.servi(p[0], p[1], 9 + (p[0] > 0 ? 2 : 0));
    return { top: gy + 1.05 + dh + ch + 2.5 };
  }
  // Şeyh Edebali: tepe üstünde sekizgen kasnaklı kubbeli türbe, mezar taşları, servi
  K.put('kaya', K.box(30, 1.2, 30), 0, 0.6, -2); K.put('kaya', K.box(22, 1.2, 22), 0, 1.8, -2);
  K.put('trim', K.box(30.4, 0.3, 30.4), 0, 1.2, -2); K.put('trim', K.box(22.4, 0.3, 22.4), 0, 2.4, -2);
  for (let i = 0; i < 6; i++) K.put('trim', K.box(5, 0.4, 0.5), 0, i * 0.4 + 0.2, 13 + 1.3 - i * 0.5);
  K.col(-15, 15, -17, 13, 2.4);
  const y0 = 2.4, zc = -4;
  K.mass('tas', 8, 5.5, 8, 0, y0, zc, { plinth: 0.6, cor: 0.4, col: true });
  K.faces(ry => K.winRow(0, zc, ry, 4, 6, y0 + 1.2, 2, 0.9, 1.9, { grille: true, skip: ry === 0 ? 1.5 : 0 }));
  K.portico(0, zc + 4, 0, 8, 3.2, 4, 3, { y: y0, domes: false });
  K.cyl('tas', 4.4, 4.6, 1.4, 8, 0, y0 + 5.5, zc, { flat: true, ry: PI / 8 });
  K.put('trim', K.cylG(4.75, 4.6, 0.35, 8, true), 0, y0 + 6.75, zc, PI / 8);
  const top = K.dome(0, y0 + 6.9, zc, 3.9, { seg: 32, as: 0.7 });
  if (!K.lite) {
    for (let i = 0; i < 14; i++) { const x = -8 + (i % 7) * 2.6, z = 4 + Math.floor(i / 7) * 2.2; K.put('mermer', K.box(0.5, 1.1 + (i * 37 % 5) * 0.1, 0.16), x, y0 + 0.55, z, (i % 3 - 1) * 0.05); K.put('koyu', K.box(0.8, 0.25, 1.6), x, y0 + 0.12, z + 0.7); }
    for (const p of [[-9, -9], [9, -9], [-9, 0], [9, 1], [-6, -12], [6, -12]]) K.servi(p[0], p[1], 10);
  }
  return { top: top + 2 };
}

// =============================== SAAT KULESİ ===============================
function clock(K, o) {
  const h = o.h || 18, oct = !!o.oct, roof = o.roof || 'pyramid', c = o.c;
  if (c != null) { K.tint('tas', c); K.tint('trim', c); }
  K.paving(30, 30);
  const w = oct ? Math.max(3.4, h * 0.22) : Math.max(3.6, h * 0.22);
  const prism = (k, wd, hh, y, o2 = {}) => { if (oct) K.cyl(k, wd / 2 / Math.cos(PI / 8) * (o2.t || 1), wd / 2 / Math.cos(PI / 8), hh, 8, 0, y, 0, { flat: true, ry: PI / 8 }); else K.put(k, K.box(wd * (o2.t || 1), hh, wd * (o2.t || 1)), 0, y + hh / 2, 0); };
  // basamaklı kaide
  prism('koyu', w + 3.2, 0.45, 0); prism('trim', w + 2.4, 0.45, 0.45);
  if (!oct && c == null) return saatYuvarlak(K, o, h);
  if (oct) for (let i = 0; i < 4; i++) { const a = (i + 0.5) * PI / 2; cesme(K, Math.sin(a) * (w + 3.2), Math.cos(a) * (w + 3.2), a + PI); }
  const h1 = h * 0.22, y1 = 0.9;
  prism('tas', w * 1.18, h1, y1); prism('trim', w * 1.3, 0.4, y1 + h1 - 0.1);
  K.push(0, 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2, off = w * 1.18 / 2;
    if (i === 0) { K.put('kapi', K.box(1.3, 2.4, 0.1), Math.sin(a) * off, y1 + 1.2, Math.cos(a) * (off + 0.03)); K.win(0, y1 + 0.02, off, 0, 1.4, 2.9, { pt: !oct, f: 0.22, sill: false }); }
    else K.win(Math.sin(a) * off, y1 + h1 * 0.4, Math.cos(a) * off, a, 0.8, 1.7, { pt: !oct, f: 0.18 });
  }
  K.pop();
  // gövde
  const hc = Math.max(2.4, w * 0.8), hb = Math.max(2.2, h * 0.12), rh0 = roof === 'dome' ? w * 0.46 + 0.6 : Math.max(1.8, h * 0.13);
  const y2 = y1 + h1 + 0.3, h2 = Math.max(2, h - rh0 - hb - 1 - hc - 0.45 - y2);
  prism('tas', w, h2, y2);
  if (!oct) for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.put('trim', K.box(0.35, h2, 0.35), sx * (w / 2), y2 + h2 / 2, sz * (w / 2));
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; K.win(Math.sin(a) * w / 2, y2 + h2 * 0.35, Math.cos(a) * w / 2, a, 0.6, 1.5, { pt: !oct, f: 0.16 }); }
  const y3 = y2 + h2; prism('trim', w * 1.12, 0.45, y3);
  // saat katı
  const y4 = y3 + 0.45; prism('tas', w * 1.04, hc, y4); prism('trim', w * 1.16, 0.5, y4 + hc);
  const rc = w * 0.36;
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2, off = (oct ? w * 1.04 / 2 : w * 1.04 / 2) + 0.02;
    K.push(Math.sin(a) * off, y4 + hc / 2, Math.cos(a) * off, a);
    K.put('kadran', K.cylG(rc, rc, 0.06, K.SG(28), false), 0, 0, 0.03, 0, 1, 1, 1, PI / 2);
    K.put('altin', K.torG(rc + 0.06, 0.07, TAU), 0, 0, 0.07);
    if (!K.lite) for (let j = 0; j < 12; j++) { const b = j / 12 * TAU; K.put('siyah', K.box(0.06, j % 3 ? 0.14 : 0.26, 0.03), Math.sin(b) * rc * 0.82, Math.cos(b) * rc * 0.82, 0.08, 0, 1, 1, 1, 0, -b); }
    K.put('siyah', K.box(0.09, rc * 0.55, 0.04), Math.sin(-1.1) * rc * 0.25, Math.cos(-1.1) * rc * 0.25, 0.1, 0, 1, 1, 1, 0, 1.1);
    K.put('siyah', K.box(0.06, rc * 0.82, 0.04), Math.sin(2.2) * rc * 0.38, Math.cos(2.2) * rc * 0.38, 0.12, 0, 1, 1, 1, 0, -2.2);
    K.pop();
  }
  // köşk (açık kemerli çan katı) + çatı
  const y5 = y4 + hc + 0.5;
  if (oct) {
    const rr = w / 2 / Math.cos(PI / 8) * 0.92;
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; K.put('trim', K.cylG(0.13, 0.15, hb, 8), Math.sin(a) * rr, y5 + hb / 2, Math.cos(a) * rr); }
    K.cyl('tas', rr * 0.55, rr * 0.55, hb, 8, 0, y5, 0, { flat: true });
    K.put('trim', K.cylG(rr * 1.18, rr * 1.12, 0.5, 8, true), 0, y5 + hb + 0.25, 0, PI / 8);
  } else {
    for (let i = 0; i < 4; i++) K.put('tas', K.arcadeG(w, hb, 1, w * 0.62, hb * 0.82, 0.32, true), 0, y5, 0, i * PI / 2, 1, 1, 1);
    K.push(0, y5, 0, 0); for (let i = 0; i < 4; i++) { const a = i * PI / 2; K.put('tas', K.arcadeG(w, hb, 1, w * 0.62, hb * 0.82, 0.32, true), Math.sin(a) * (w / 2 - 0.32), 0, Math.cos(a) * (w / 2 - 0.32), a); } K.pop();
    K.put('siyah', K.sphG(w * 0.18, 10, 8), 0, y5 + hb * 0.55, 0, 0, 1, 1.15, 1);
    K.put('trim', K.box(w * 1.2, 0.5, w * 1.2), 0, y5 + hb + 0.25, 0);
  }
  const y6 = y5 + hb + 0.5, rh = Math.max(1.5, h - y6);
  if (roof === 'dome') { const top = K.dome(0, y6, 0, w * 0.46, { drum: 0.6, dn: 8, dry: PI / 8, seg: 24, key: 'kursun' }); K.col(-w, w, -w, w, h); return { top: top + 2 }; }
  K.put('kursun', K.cylG(0.05, w * 0.78, rh, 4, true), 0, y6 + rh / 2, 0, PI / 4);
  K.alem(0, y6 + rh, 0, 0.6);
  K.col(-(w + 1.6) / 2 - 0.6, (w + 1.6) / 2 + 0.6, -(w + 1.6) / 2 - 0.6, (w + 1.6) / 2 + 0.6, h);
  if (oct) {}
  return { top: y6 + rh + 2 };
}

// Konak tipi süslü çeşme: mermer hazne, ince sütunlar, kurşun kubbecik
function cesme(K, x, z, ry) {
  K.push(x, 0, z, ry);
  K.put('mermer', K.box(2.2, 1.0, 1.2), 0, 0.5, 0); K.put('su', K.box(1.9, 0.05, 0.9), 0, 0.98, 0);
  K.put('mermer', K.box(2.0, 2.6, 0.4), 0, 1.3, -0.6);
  K.win(0, 1.2, -0.4, 0, 0.9, 1.4, { pt: false, f: 0.14, d: 0.12, sill: false });
  for (const sx of [-1, 1]) K.put('mermer', K.cylG(0.09, 0.1, 2.4, 8), sx * 0.95, 1.2 + 1.0, 0.45);
  K.put('trim', K.box(2.6, 0.3, 1.8), 0, 3.4, 0);
  K.put('kursun', K.domeG(0.75, 0.9, K.SG(12), false), 0, 3.55, 0);
  K.pop();
}
// yuvarlak taş saat kulesi (Balıkesir: Galata'yı andıran silindir gövde, konik çatı, dört kadran)
function saatYuvarlak(K, o, h) {
  const r = Math.max(2.6, h * 0.14), n = K.SG(28);
  K.put('koyu', K.cylG(r * 1.3, r * 1.35, 0.6, n, false), 0, 0.3, 0);
  const y1 = h * 0.62; K.put('tas', K.cylG(r * 0.96, r * 1.06, y1 - 0.6, n, false), 0, 0.6 + (y1 - 0.6) / 2, 0);
  K.put('kapi', K.box(1.2, 2.3, 0.2), 0, 1.75, r * 1.03); K.win(0, 0.62, r * 1.02, 0, 1.3, 2.7, { f: 0.22, sill: false });
  for (let i = 0; i < 6; i++) { const a = 1 + i * 2.1, yy = 3.6 + i * (y1 - 5.5) / 6, rr = r * (1.05 - 0.09 * yy / y1); K.win(Math.sin(a) * rr, yy, Math.cos(a) * rr, a, 0.45, 1.1, { f: 0.15, pt: false }); }
  K.put('trim', K.cylG(r * 1.12, r * 0.96, 0.9, n, false), 0, y1 + 0.45, 0);
  const hc = r * 1.2, y2 = y1 + 0.9; K.put('tas', K.cylG(r * 1.0, r * 1.0, hc, n, false), 0, y2 + hc / 2, 0);
  const rc = r * 0.42;
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2; K.push(Math.sin(a) * (r * 0.98), y2 + hc / 2, Math.cos(a) * (r * 0.98), a);
    K.put('kadran', K.cylG(rc, rc, 0.3, K.SG(28), false), 0, 0, 0.1, 0, 1, 1, 1, PI / 2);
    K.put('altin', K.torG(rc + 0.05, 0.07, TAU), 0, 0, 0.26);
    K.put('siyah', K.box(0.08, rc * 0.55, 0.04), Math.sin(-1.1) * rc * 0.25, Math.cos(-1.1) * rc * 0.25, 0.28, 0, 1, 1, 1, 0, 1.1);
    K.put('siyah', K.box(0.06, rc * 0.82, 0.04), Math.sin(2.2) * rc * 0.38, Math.cos(2.2) * rc * 0.38, 0.29, 0, 1, 1, 1, 0, -2.2);
    K.pop();
  }
  const y3 = y2 + hc; K.put('trim', K.cylG(r * 1.08, r * 1.0, 0.5, n, true), 0, y3 + 0.25, 0);
  K.put('kursun', K.coneG(r * 1.08, h - y3 - 0.5, n, 0.03), 0, y3 + 0.5, 0);
  K.alem(0, h, 0, 0.6);
  K.col(-r * 1.35, r * 1.35, -r * 1.35, r * 1.35, h);
  return { top: h + 3 };
}

// =============================== GALATA KULESİ ===============================
function tower(K, o) {
  const h = o.h || 30, r = Math.max(4.4, h * 0.15), n = K.SG(36);
  K.tint('tas', o.c ?? 0xd9cfbf); K.paving(34, 34);
  K.put('koyu', K.cylG(r * 1.16, r * 1.2, 1.2, n, false), 0, 0.6, 0);
  const y1 = h * 0.56;
  K.put('tas', K.cylG(r * 0.98, r * 1.08, y1 - 1.2, n, false), 0, 1.2 + (y1 - 1.2) / 2, 0);
  K.put('trim', K.cylG(r * 1.1, r * 1.1, 0.35, n, true), 0, y1 * 0.42, 0);
  // gövdede düzensiz dar pencereler (merdiven boşluğu)
  for (let i = 0; i < (K.lite ? 8 : 16); i++) { const a = i * 2.39996, yy = 3 + (i * 0.618 % 1) * (y1 - 6), rr = r * (1.08 - 0.1 * (yy / y1)) - 0.02; K.win(Math.sin(a) * rr, yy, Math.cos(a) * rr, a, 0.5, 1.3, { f: 0.18, d: 0.18, pt: false }); }
  // konsol (bindirme) + seyir balkonu
  K.put('trim', K.cylG(r * 1.16, r * 0.98, 1.4, n, false), 0, y1 + 0.7, 0);
  if (!K.lite) for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; K.put('trim', K.box(0.4, 1.0, 0.5), Math.sin(a) * r * 1.03, y1 + 0.5, Math.cos(a) * r * 1.03, a); }
  const y2 = y1 + 1.4; K.put('zemin', K.cylG(r * 1.3, r * 1.3, 0.3, n, true), 0, y2 + 0.15, 0);
  const pn = K.lite ? 18 : 40; for (let i = 0; i < pn; i++) { const a = i / pn * TAU; K.put('siyah', K.box(0.05, 1.05, 0.05), Math.sin(a) * r * 1.27, y2 + 0.82, Math.cos(a) * r * 1.27); }
  K.put('siyah', K.torG(r * 1.27, 0.05, TAU), 0, y2 + 1.35, 0, 0, 1, 1, 1, PI / 2);
  // seyir katı: kemerli açıklıklar
  const gh = h * 0.12; K.put('tas', K.cylG(r * 0.94, r * 0.94, gh, n, false), 0, y2 + 0.3 + gh / 2, 0);
  const nw = K.lite ? 8 : 12; for (let i = 0; i < nw; i++) { const a = (i + 0.5) / nw * TAU; K.win(Math.sin(a) * r * 0.95, y2 + 0.6, Math.cos(a) * r * 0.95, a, TAU * r / nw * 0.42, gh * 0.72, { pt: false, f: 0.22, sill: false }); }
  const y3 = y2 + 0.3 + gh; K.put('trim', K.cylG(r * 1.04, r * 0.94, 0.7, n, true), 0, y3 + 0.35, 0);
  const rh = h - y3 - 0.7;
  K.put('kursun', K.coneG(r * 1.04, rh, n, 0.03), 0, y3 + 0.7, 0);
  K.put('altin', K.cylG(0.04, 0.1, 2, 6), 0, h + 1, 0); K.put('altin', K.sphG(0.22), 0, h + 0.4, 0);
  K.col(-r * 1.2, r * 1.2, -r * 1.2, r * 1.2, h);
  return { top: h + 3 };
}

// =============================== İSHAK PAŞA SARAYI ===============================
function palace(K, o) {
  K.tint('tas', o.c ?? 0xe7c99a); K.tint('koyu', 0xa58a66);
  // kayalık teras
  const y0 = 1.8;
  K.put('kaya', K.box(52, y0, 36), 0, y0 / 2, 0); K.put('trim', K.box(52.3, 0.3, 36.3), 0, y0 - 0.15, 0);
  if (!K.lite) for (let i = 0; i < 9; i++) K.put('kaya', K.sphG(1.6 + (i % 3) * 0.7, 6, 5), -22 + i * 5.5, 0.6, 18 + (i % 2) * 0.6, i, 1, 0.6, 1);
  for (let i = 0; i < 6; i++) K.put('trim', K.box(6, 0.3, 0.5), -12, i * 0.3 + 0.15, 18 + 2.8 - i * 0.5);
  K.col(-26, 26, -18, 18, 7);
  // harem (arka, en yüksek) — iki sıra pencere
  K.mass('tas', 30, 11, 11, 3, y0, -11.5, { plinth: 0.8, cor: 0.5 });
  K.winRow(3, -11.5, 0, 5.5, 28, y0 + 1.8, 9, 1.0, 2.0, { grille: true });
  K.winRow(3, -11.5, 0, 5.5, 28, y0 + 6.3, 9, 1.0, 2.2, {});
  K.winRow(3, -11.5, PI, 5.5, 28, y0 + 6.3, 7, 0.8, 1.8, {});
  K.crenel('tas', 30, 3, y0 + 11, -6.3, 0, {});
  // selamlık
  K.mass('tas', 14, 9, 16, -18, y0, -6, { plinth: 0.8, cor: 0.5 });
  K.winRow(-18, -6, -PI / 2, 7, 14, y0 + 4.5, 5, 0.9, 1.9, {});
  K.winRow(-18, -6, 0, 8, 12, y0 + 4.5, 4, 0.9, 1.9, {});
  // ön avlu duvarı, köşe burçları, ana taç kapı
  K.mass('tas', 50, 7.5, 1.8, 0, y0, 16, { plinth: 0.6, cor: 0.4 });
  K.crenel('tas', 46, 0, y0 + 7.5, 16, 0, {});
  for (const sx of [-1, 1]) {
    K.mass('tas', 1.8, 7.5, 22, sx * 24.1, y0, 5.2, { plinth: 0.6, cor: 0.4 });
    K.cyl('tas', 2.6, 2.8, 10, K.SG(20), sx * 24, y0, 16, {}); K.put('trim', K.cylG(2.9, 2.75, 0.5, K.SG(20), true), sx * 24, y0 + 9.75, 16);
    K.crenel('tas', 5, sx * 24, y0 + 10, 16, 0, { w: 0.6, g: 0.6 });
  }
  K.portal(-12, 16.9, 0, 9.5, 14, 2.2, { y: y0, cren: true });
  K.winRow(8, 16, 0, 0.9, 20, y0 + 3.5, 5, 0.6, 1.3, { f: 0.2, sill: false });
  // iç avluda kümbet (konik çatılı türbe)
  K.cyl('tas', 2.2, 2.3, 4.5, 8, -2, y0 + 1, 4, { flat: true, ry: PI / 8 });
  K.put('koyu', K.box(5.4, 1, 5.4), -2, y0 + 0.5, 4); K.put('trim', K.cylG(2.45, 2.3, 0.3, 8, true), -2, y0 + 5.35, 4, PI / 8);
  K.put('tas', K.cylG(0.05, 2.4, 3.2, 8, true), -2, y0 + 5.5 + 1.6, 4, PI / 8);
  // cami: taş kubbe + çizgili (iki renk) minare
  K.mass('tas', 10, 9, 10, 16, y0, 4, { plinth: 0.8, cor: 0.5 });
  K.winRow(16, 4, 0, 5, 9, y0 + 3.5, 3, 0.9, 1.9, { grille: true }); K.winRow(16, 4, PI / 2, 5, 9, y0 + 3.5, 3, 0.9, 1.9, {});
  K.put('tas', K.box(8, 1, 8), 16, y0 + 9.5, 4);
  const dt = K.dome(16, y0 + 10, 4, 3.6, { drum: 2, dn: 8, dry: PI / 8, wins: 8, butt: false, key: 'tas' });
  const mt = K.minaretTugla(21.6, -1.4, 21, { y0, r: 1.1, key: 'tas', stripes: 'koyu', cap: 'tas', base: 2.5 });
  // arka yükseltiler
  K.mass('tas', 9, 8, 9, 20.5, y0, -12, { cor: 0.45 }); K.winRow(20.5, -12, PI / 2, 4.5, 8, y0 + 4, 3, 0.8, 1.8, {});
  return { top: Math.max(dt, mt, y0 + 12) + 1 };
}

// =============================== ANITKABİR ===============================
function anitkabir(K, o) {
  K.tint('zemin', 0xe2d6c2);
  K.paving(52, 52);
  // tören meydanı: büyük taş döşeme derzleri (koyu şeritler)
  if (!K.lite) for (let i = -4; i <= 4; i++) { K.put('koyu', K.box(0.18, 0.02, 26), i * 5.4, 0.15, 13); }
  // Şeref Holü: yüksek basamaklı kaide, önde 8, yanlarda 14 köşeli sütun
  const nx = 8, nz = 14, sx = 2.55, sz = 1.85, cw = 0.85, ch = 9.5, W = (nx - 1) * sx + cw, D = (nz - 1) * sz + cw, zc = -25 + D / 2 + 2.2;
  const pb = 4.2; // kaide yüksekliği
  K.put('trav', K.box(W + 7, pb * 0.5, D + 5), 0, pb * 0.25, zc); K.put('trav', K.box(W + 4, pb * 0.5, D + 3), 0, pb * 0.75, zc);
  K.put('trim', K.box(W + 7.3, 0.25, D + 5.3), 0, pb * 0.5 - 0.12, zc); K.put('trim', K.box(W + 4.3, 0.3, D + 3.3), 0, pb - 0.15, zc);
  const ns = K.lite ? 7 : 14; for (let i = 0; i < ns; i++) { const hh = pb * (i + 1) / ns; K.put('trav', K.box(W * 0.78, pb / ns, 0.55), 0, hh - pb / ns / 2, zc + D / 2 + 1.5 + 0.55 * (ns - i) - 0.25); }
  K.col(-(W + 7) / 2, (W + 7) / 2, zc - (D + 5) / 2, zc + (D + 5) / 2, pb + ch);
  const y0 = pb;
  K.mass('trav', W - 3.4, ch, D - 3.4, 0, y0, zc, { cor: false });
  K.put('cam', K.box(W * 0.36, ch * 0.62, 0.1), 0, y0 + ch * 0.31, zc + (D - 3.4) / 2 + 0.06);
  K.put('trim', K.box(W * 0.36 + 0.8, 0.5, 0.4), 0, y0 + ch * 0.62 + 0.25, zc + (D - 3.4) / 2 + 0.2);
  const pillar = (x, z) => { K.put('trav', K.box(cw, ch - 0.7, cw), x, y0 + 0.35 + (ch - 0.7) / 2, z); K.put('trim', K.box(cw + 0.25, 0.35, cw + 0.25), x, y0 + 0.17, z); K.put('trim', K.box(cw + 0.3, 0.35, cw + 0.3), x, y0 + ch - 0.17, z); };
  for (let i = 0; i < nx; i++) { const x = -W / 2 + cw / 2 + i * sx; pillar(x, zc + D / 2 - cw / 2); pillar(x, zc - D / 2 + cw / 2); }
  for (let j = 1; j < nz - 1; j++) { const z = zc - D / 2 + cw / 2 + j * sz; pillar(-W / 2 + cw / 2, z); pillar(W / 2 - cw / 2, z); }
  // saçak (arşitrav + friz + korniş) ve kademeli çatı
  const ye = y0 + ch;
  K.put('trav', K.box(W + 0.4, 1.3, D + 0.4), 0, ye + 0.65, zc);
  K.put('trim', K.box(W + 1.0, 0.45, D + 1.0), 0, ye + 1.3 + 0.22, zc);
  if (!K.lite) for (let i = 0; i < 26; i++) { const x = -W / 2 + 0.5 + i * (W - 1) / 25; K.put('koyu', K.box(0.35, 0.5, 0.12), x, ye + 0.65, zc + D / 2 + 0.25); K.put('koyu', K.box(0.35, 0.5, 0.12), x, ye + 0.65, zc - D / 2 - 0.25); }
  K.put('trav', K.box(W - 1.6, 1.4, D - 1.6), 0, ye + 1.75 + 0.7, zc);
  K.put('trim', K.box(W - 1.2, 0.3, D - 1.2), 0, ye + 1.75 + 1.4 + 0.15, zc);
  K.put('trav', K.box(W - 6, 0.9, D - 6), 0, ye + 3.45 + 0.45, zc);
  const top = ye + 4.35;
  // meydanı çevreleyen revaklar (yanlarda) ve kuleler
  const gz0 = zc + D / 2 + 6, gz1 = 25, gl = gz1 - gz0;
  for (const s of [-1, 1]) {
    const x = s * 23;
    K.mass('trav', 3.4, 6, gl, x + s * 1.2, 0, (gz0 + gz1) / 2, { cor: 0.5, col: true });
    K.push(x - s * 0.5, 0, (gz0 + gz1) / 2, 0); const n = Math.round(gl / 2.2);
    for (let i = 0; i <= n; i++) { const z = -gl / 2 + gl * i / n; K.put('trav', K.box(0.6, 5, 0.6), -s * 0.8, 2.5, z); }
    K.put('trav', K.box(2.5, 1, gl), 0, 5.5, 0); K.pop();
    for (const z of [gz0 - 2.4, 23]) { K.mass('trav', 5.4, 10, 5.4, s * 22.6, 0, z, { cor: 0.6, col: true }); K.win(s * 22.6, 6, z + 2.7, 0, 0.9, 2.2, { pt: false, f: 0.2 }); K.win(s * 22.6 - s * 2.7, 6, z, -s * PI / 2, 0.9, 2.2, { pt: false, f: 0.2 }); K.put('trav', K.box(4, 1, 4), s * 22.6, 10.5, z); }
  }
  // bayrak direği
  K.put('siyah', K.cylG(0.08, 0.16, 22, 8), 14, 11, 16); K.put('trav', K.box(1.8, 1, 1.8), 14, 0.5, 16);
  K.put('bayrak', flagGeo(K.box(4.6, 3, 0.03)), 14 + 2.4, 20, 16);
  return { top: top + 3 };
}

// =============================== MALAZGİRT ZAFER ANITI ===============================
function obelisk(K, o) {
  K.tint('tas', o.c ?? 0xe6dccb); K.paving(46, 46);
  for (let i = 0; i < 4; i++) K.put(i % 2 ? 'trim' : 'tas', K.box(28 - i * 5, 0.6, 28 - i * 5), 0, 0.3 + i * 0.6, 0);
  const y0 = 2.4, h = o.h || 26;
  // kaide: dört yüzünde tunç kabartma panoları
  K.put('tas', K.box(6.4, 4.2, 6.4), 0, y0 + 2.1, 0); K.put('trim', K.box(7, 0.5, 7), 0, y0 + 0.25, 0); K.put('trim', K.box(7, 0.6, 7), 0, y0 + 4.2, 0);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; K.put('tunc', K.box(4.4, 2.4, 0.12), Math.sin(a) * 3.22, y0 + 2.2, Math.cos(a) * 3.22, a); }
  // gövde: incelen dört yüzlü dikilitaş, yivli kenarlar, tunç başlık
  const y1 = y0 + 4.5;
  K.put('tas', K.cylG(1.55, 2.6, h, 4, true), 0, y1 + h / 2, 0, PI / 4);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; K.put('trim', K.box(1.6, 0.35, 0.3), Math.sin(a) * (2.35 - 0.05), y1 + h * 0.18, Math.cos(a) * 2.3, a); K.put('tunc', K.box(0.5, h * 0.55, 0.1), Math.sin(a) * 2.1, y1 + h * 0.5, Math.cos(a) * 2.05, a, 1, 1, 1, Math.atan(1.05 / h)); }
  K.put('tunc', K.cylG(0.05, 1.6, 3.2, 4, true), 0, y1 + h + 1.6, 0, PI / 4);
  // dört köşede alçak yazıt taşları ve iki yanda sancak direkleri
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { K.put('tas', K.box(2.2, 3, 1), sx * 8.5, y0 + 1.5, sz * 8.5, sx * sz * PI / 4); K.put('tunc', K.box(1.6, 1.6, 0.06), sx * 8.5 + sx * 0.36, y0 + 1.7, sz * 8.5 + sz * 0.36, sx * sz * PI / 4); }
  for (const sx of [-1, 1]) { K.put('siyah', K.cylG(0.07, 0.12, 14, 8), sx * 12, y0 + 7, 0); K.put('bayrak', flagGeo(K.box(3, 2, 0.03)), sx * 12 + 1.55, y0 + 12.6, 0); }
  K.col(-14, 14, -14, 14, y0);
  K.col(-3.5, 3.5, -3.5, 3.5, y1 + h);
  return { top: y1 + h + 5 };
}

// =============================== HADRİAN KAPISI ===============================
function gate(K, o) {
  K.tint('mermer', o.c ?? 0xe8ddca); K.tint('tas', 0xc9b79c);
  K.paving(52, 30);
  const span = 3.7, pier = 1.7, W = 3 * span + 4 * pier, hA = 8.2, D = 2.6;
  K.put('mermer', K.arcadeG(W, hA, 3, span, 6.4, D, false), 0, 0, -D / 2);
  // tonoz altı (kemer içi) koyu gölge — kaset hissi
  for (let i = 0; i < 3; i++) { const x = -W / 2 + pier + span / 2 + i * (span + pier); K.put('koyu', K.box(span, 0.1, D - 0.05), x, 6.4 - 0.05, 0); }
  // sütunlar: her ayağın önünde ve arkasında kaideli, yivli sütun + başlık
  for (let i = 0; i < 4; i++) {
    const x = -W / 2 + pier / 2 + i * (span + pier);
    for (const sz of [-1, 1]) {
      const z = sz * (D / 2 + 0.55);
      K.put('mermer', K.box(1.15, 1.6, 1.15), x, 0.8, z); K.put('trim', K.box(1.3, 0.25, 1.3), x, 1.6, z);
      K.put('mermer', K.flutG(0.36, 0.4, 4.6, K.SG(12), 0.9), x, 1.72 + 2.3, z);
      K.put('trim', K.cylG(0.55, 0.38, 0.65, K.SG(12), false), x, 6.32 + 0.32 - 0.25, z);
      K.put('trim', K.box(1.2, 0.25, 1.2), x, 6.8, z);
      // arşitrav çıkıntısı (sütun üstünde öne taşan saçak parçası)
      K.put('mermer', K.box(1.4, 1.1, 1.3), x, 7.45, z - sz * 0.0);
    }
  }
  K.put('trim', K.box(W + 0.6, 0.45, D + 0.5), 0, hA + 0.22, 0);
  K.put('mermer', K.box(W, 1.6, D), 0, hA + 0.45 + 0.8, 0);
  if (!K.lite) for (let i = 0; i < 18; i++) K.put('trim', K.box(0.4, 0.3, 0.3), -W / 2 + 0.5 + i * (W - 1) / 17, hA + 0.05, D / 2 + 0.25);
  K.put('trim', K.box(W + 0.4, 0.35, D + 0.3), 0, hA + 2.05 + 0.17, 0);
  for (let i = 0; i < 4; i++) K.col(-W / 2 + i * (span + pier) - 0.2, -W / 2 + i * (span + pier) + pier + 0.2, -D / 2 - 1.2, D / 2 + 1.2, hA + 2.4);
  // yan kuleler (biri kare, biri yuvarlak) ve sur parçaları
  const tx = W / 2 + 3.6;
  K.mass('tas', 6.4, 13.5, 6.4, -tx, 0, 0, { plinth: 1.2, cor: 0.45, col: true }); K.crenel('tas', 6.4, -tx, 13.5, 2.9, 0, { w: 0.9, g: 0.6 }); K.crenel('tas', 6.4, -tx, 13.5, -2.9, 0, { w: 0.9, g: 0.6 });
  K.win(-tx, 8, 3.2, 0, 0.6, 1.4, { f: 0.2, pt: false });
  K.cyl('tas', 3.0, 3.25, 12, K.SG(20), tx, 0, 0, {}); K.put('trim', K.cylG(3.35, 3.2, 0.45, K.SG(20), true), tx, 11.8, 0);
  K.crenel('tas', 4, tx, 12, 2.6, 0, { w: 0.8, g: 0.6 });
  K.col(tx - 3.2, tx + 3.2, -3.2, 3.2, 12);
  for (const s of [-1, 1]) {
    const x0 = s * (tx + 3.1), len = 26 - Math.abs(x0);
    K.mass('tas', len, 7.5, 2.6, x0 + s * len / 2, 0, 0, { plinth: 0.9, cor: false, col: true });
    K.crenel('tas', len, x0 + s * len / 2, 7.5, 1.0, 0, {});
  }
  K.put('koyu', K.box(W - 0.4, 0.06, 7), 0, 0.17, 0);
  return { top: 16 };
}

const BUILD = { mosque, medrese, turbe, clock, tower, palace, anitkabir, obelisk, gate };

export function build(THREE, tip, o, opt) {
  o = o || {}; opt = opt || {};
  const K = kit(THREE, opt), f = BUILD[tip] || BUILD.clock;
  const r = f(K, o) || { top: 20 };
  const g = K.done(); g.name = 'simge-' + tip;
  return { g, boxes: K.boxes, label: r.top + 2 };
}
