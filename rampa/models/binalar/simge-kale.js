// SÖZLEŞME — değiştirmeyin (özet: rampa/models/binalar/SOZLESME.md "İl simgeleri")
//   export const TIPLER = [...];  export function build(THREE, tip, o, opt) → { g, boxes, label }
//   g: THREE.Group, blok ortasında, zemin y=0, ayak izi ≤ 52×52 m.  boxes: [{x0,x1,z0,z1,h}] yerel çarpışma.
//   label: tabela yüksekliği (m).  o: LMDEF seçenekleri (hepsi isteğe bağlı).  opt.lite: telefon (yarı bütçe).
//   opt.doku(ad, rx, ry) → PBR MeshStandardMaterial (doku/<ad>_c|_n|_m.jpg). Gerçek ışık yok.
//   Bütçe: simge başına ≤ ~40 bin üçgen, ≤ ~40 mesh (aynı malzeme birleştirilir), lite'ta yarısı.
//
// Kale ve tarihî yapılar: castle, seacastle, ruins, church, hattusa, cliffmon, rocktomb, hasankeyf,
// houses, fairy, horse, ship, bridge.  Dokular (ambientCG, CC0): k_moloz (PavingStones016), k_kesme (Bricks008),
// k_blok (PavingStones024), k_koyu (Bricks003), k_kaya (Rock010), k_kirec (Rock021), k_mermer (Rock018),
// k_ahsap (Wood006), k_kiremit (RoofingTiles014C).
// UV'ler dünya metresine göre kutu/silindir izdüşümüyle verilir; köşe renkleri zemin kiri + leke gürültüsü taşır.

export const TIPLER = ['castle', 'seacastle', 'ruins', 'church', 'hattusa', 'cliffmon', 'rocktomb', 'hasankeyf',
  'houses', 'fairy', 'horse', 'ship', 'bridge'];

// ---------- küçük yardımcılar ----------
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function h3(x, y, z) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const s = t => t * t * (3 - 2 * t), u = s(xf), v = s(yf), w = s(zf), L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => h3(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}
function fbm(x, y, z, oct = 4) { let a = 0, f = 1, amp = .5; for (let i = 0; i < oct; i++) { a += amp * vnoise(x * f, y * f, z * f); f *= 2.03; amp *= .5; } return a; }
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Doku ortalamaları (doğrusal RGB): renk tonu = istenen renk / doku ortalaması
const AVG = { k_ahsap: [.077, .049, .033], k_blok: [.187, .183, .177], k_kaya: [.078, .077, .07], k_kesme: [.27, .268, .241],
  k_kirec: [.41, .401, .311], k_kiremit: [.177, .098, .062], k_koyu: [.106, .084, .067], k_mermer: [.493, .5, .479], k_moloz: [.221, .227, .27] };

// ---------- kit: parça topla, malzeme başına birleştir ----------
function Kit(THREE, opt) {
  const lite = !!opt.lite, doku = opt.doku;
  const defs = {}, parts = {}, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const K = { lite, THREE, base: 0, grime: 1 };
  // def: {tex, tile, color, rough, metal, plain, side, map, emissive, grime}
  K.def = (key, d) => { defs[key] = d; return K; };
  K.has = key => !!defs[key];
  K.matFor = (key) => {
    const d = defs[key]; let m;
    const col = new THREE.Color(d.color != null ? d.color : 0xffffff);
    if (d.tex && doku && d.color == null) { m = doku(d.tex, 1, 1); m.color.setScalar(d.mul || 1); if (d.rough != null) m.roughness = d.rough; }
    else if (d.tex && doku) {
      m = doku(d.tex, 1, 1);
      const a = AVG[d.tex] || [.25, .25, .25], lin = col.clone(); // Color doğrusal tutar
      const kk = .86 / (d.bright || .85), tr = lin.r / a[0] / kk, tg = lin.g / a[1] / kk, tb = lin.b / a[2] / kk, tm = (tr + tg + tb) / 3, ds = d.sat != null ? d.sat : .6;
      m.color.setRGB(Math.min(2.2, tm + (tr - tm) * ds), Math.min(2.2, tm + (tg - tm) * ds), Math.min(2.2, tm + (tb - tm) * ds));
      if (d.rough != null) m.roughness = d.rough;
    } else {
      m = new THREE.MeshStandardMaterial({ color: col, roughness: d.rough != null ? d.rough : .9, metalness: d.metal || 0 });
      if (d.map) m.map = d.map;
      if (d.tex) m.color.multiplyScalar(1.0);
    }
    if (d.metal != null && d.tex && doku) { m.metalness = d.metal; m.metalnessMap = null; }
    if (d.side) m.side = THREE.DoubleSide;
    if (d.transparent) { m.transparent = true; m.opacity = d.opacity; m.depthWrite = false; }
    if (d.emissive) { m.emissive = new THREE.Color(d.emissive); }
    m.vertexColors = d.vc !== false;
    m.name = 'simge-kale:' + key;
    return m;
  };
  // add(key, geo, {x,y,z, rx,ry,rz, sx,sy,sz, uv:'box'|'cyl'|'keep', base, tone})
  K.add = (key, geo, p = {}) => {
    if (!defs[key]) throw new Error('malzeme yok: ' + key);
    const g = geo.index ? geo.toNonIndexed() : geo; if (g !== geo) geo.dispose();
    E.set(p.rx || 0, p.ry || 0, p.rz || 0, p.order || 'YXZ'); Q.setFromEuler(E);
    V.set(p.x || 0, p.y || 0, p.z || 0); S.set(p.sx || 1, p.sy || 1, p.sz || 1);
    M4.compose(V, Q, S); g.applyMatrix4(M4);
    if (p.m) g.applyMatrix4(p.m);
    g.userData = { uv: p.uv || 'box', cx: p.cx != null ? p.cx : V.x, cz: p.cz != null ? p.cz : V.z, base: p.base != null ? p.base : K.base, tone: p.tone != null ? p.tone : 1 + (K.rnd() - .5) * .12, uo: K.rnd() * 7, vo: K.rnd() * 7, grime: p.grime != null ? p.grime : K.grime };
    (parts[key] = parts[key] || []).push(g); return g;
  };
  // kutu: y = alt yüz
  K.box = (key, w, h, d, x, y, z, ry = 0, p = {}) => K.add(key, new THREE.BoxGeometry(w, h, d), Object.assign({ x, y: y + h / 2, z, ry }, p));
  K.cyl = (key, rt, rb, h, seg, x, y, z, p = {}) => K.add(key, new THREE.CylinderGeometry(rt, rb, h, seg, p.hs || 1, !!p.open, p.ts || 0, p.tl || Math.PI * 2), Object.assign({ x, y: y + h / 2, z, uv: 'cyl' }, p));
  K.finish = () => {
    const G = new THREE.Group(); let tri = 0;
    for (const key in parts) {
      const list = parts[key], d = defs[key]; let n = 0; for (const g of list) n += g.attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3);
      const tile = d.tile || 3; let o = 0;
      for (const g of list) {
        const pa = g.attributes.position.array, na = g.attributes.normal ? g.attributes.normal.array : null, ua = g.attributes.uv ? g.attributes.uv.array : null, ud = g.userData;
        const cnt = g.attributes.position.count;
        P.set(pa, o * 3); if (na) N.set(na, o * 3);
        for (let t = 0; t < cnt; t += 3) {
          // yüz normali
          const i0 = t * 3, ax = pa[i0 + 3] - pa[i0], ay = pa[i0 + 4] - pa[i0 + 1], az = pa[i0 + 5] - pa[i0 + 2], bx = pa[i0 + 6] - pa[i0], by = pa[i0 + 7] - pa[i0 + 1], bz = pa[i0 + 8] - pa[i0 + 2];
          let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const ln = Math.hypot(nx, ny, nz) || 1; nx /= ln; ny /= ln; nz /= ln;
          if (!na) for (let k = 0; k < 3; k++) { N[(o + t + k) * 3] = nx; N[(o + t + k) * 3 + 1] = ny; N[(o + t + k) * 3 + 2] = nz; }
          const anx = Math.abs(nx), any = Math.abs(ny), anz = Math.abs(nz);
          if (ud.uv === 'keep' && ua) { for (let k = 0; k < 3; k++) { U[(o + t + k) * 2] = ua[(t + k) * 2] * (ud.su || 1) / tile; U[(o + t + k) * 2 + 1] = ua[(t + k) * 2 + 1] * (ud.sv || 1) / tile; } }
          else if (ud.uv === 'cyl' && any < .75) {
            const ang = [], rr = [];
            for (let k = 0; k < 3; k++) { const j = (t + k) * 3; ang.push(Math.atan2(pa[j + 2] - ud.cz, pa[j] - ud.cx)); rr.push(Math.hypot(pa[j + 2] - ud.cz, pa[j] - ud.cx)); }
            const mx = Math.max(...ang), mn = Math.min(...ang); if (mx - mn > Math.PI) for (let k = 0; k < 3; k++) if (ang[k] < 0) ang[k] += Math.PI * 2;
            const R = (rr[0] + rr[1] + rr[2]) / 3;
            for (let k = 0; k < 3; k++) { const j = (t + k) * 3; U[(o + t + k) * 2] = ang[k] * R / tile + ud.uo; U[(o + t + k) * 2 + 1] = pa[j + 1] / tile + ud.vo; }
          } else {
            for (let k = 0; k < 3; k++) {
              const j = (t + k) * 3, X = pa[j], Y = pa[j + 1], Z = pa[j + 2]; let u, v;
              if (any >= anx && any >= anz) { u = X; v = Z; } else if (anx >= anz) { u = Z * Math.sign(nx || 1); v = Y; } else { u = -X * Math.sign(nz || 1); v = Y; }
              U[(o + t + k) * 2] = u / tile + ud.uo; U[(o + t + k) * 2 + 1] = v / tile + ud.vo;
            }
          }
          for (let k = 0; k < 3; k++) {
            const j = (t + k) * 3, X = pa[j], Y = pa[j + 1], Z = pa[j + 2];
            const gr = ud.grime ? .62 + .38 * sstep(0, 3.2, Y - ud.base) : 1;
            const nz2 = 1 + .16 * vnoise(X * .23, Y * .31, Z * .23) + .07 * vnoise(X * .9, Y * 1.3, Z * .9);
            const c = Math.max(.35, Math.min(1.25, ud.tone * gr * nz2));
            C[(o + t + k) * 3] = c; C[(o + t + k) * 3 + 1] = c * (gr < .9 ? .97 : 1); C[(o + t + k) * 3 + 2] = c * (gr < .9 ? .93 : 1);
          }
        }
        o += cnt; g.dispose();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
      geo.computeBoundingSphere(); geo.computeBoundingBox();
      const mesh = new THREE.Mesh(geo, K.matFor(key)); mesh.castShadow = d.shadow !== false; mesh.receiveShadow = true; mesh.name = key;
      G.add(mesh); tri += n / 3;
    }
    G.userData.tri = Math.round(tri);
    return G;
  };
  return K;
}

// ---------- ortak parçalar ----------
// Düzensiz kaya kütlesi. Rb taban, Rt tepe yarıçapı, H yükseklik; tepe düzlüğü y=H. sx/sz: elips.
function rockMass(K, key, p) {
  const THREE = K.THREE, seg = K.lite ? 34 : 60, hs = K.lite ? 9 : 16, cap = K.lite ? 3 : 5;
  const { Rb, Rt, H, x = 0, z = 0, sx = 1, sz = 1, seed = 1, rough = .2, steep = .55, top = .5, hv = 0 } = p;
  const hm = a => 1 + hv * fbm(Math.cos(a) * 1.4 + seed * 3, seed, Math.sin(a) * 1.4, 3);
  const pos = [], idx = [], ring = seg + 1;
  const prof = t => (Rb + (Rt - Rb) * Math.pow(t, steep)) * (1 + .12 * sstep(.88, 1, t) * 0) ;
  // 3B gürültü: büyük yumrular + dikey yarıklar + küçük kırıklar (katman/teras etkisi yok)
  const noiseR = (a, t) => { const cx = Math.cos(a), sz2 = Math.sin(a), y = t * H;
    return 1 + rough * fbm(cx * 1.7 + seed, y * .09, sz2 * 1.7 - seed, 3) + rough * .55 * fbm(cx * 6 + seed, y * .16, sz2 * 6, 3)
      - rough * .5 * Math.pow(Math.abs(vnoise(cx * 9 + seed, y * .05, sz2 * 9)), 3); };
  for (let j = 0; j <= hs; j++) {
    const t = j / hs;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, r = prof(t) * noiseR(a % (Math.PI * 2), t);
      const y = t * H * hm(a) + (j > 0 && j < hs ? fbm(i * .21, j * .9, seed, 2) * H / hs * .8 : 0);
      pos.push(x + Math.cos(a) * r * sx, Math.max(0, y) - (j === 0 ? .4 : 0), z + Math.sin(a) * r * sz);
    }
  }
  // tepe: içe doğru halkalar
  for (let c = 1; c <= cap; c++) {
    const f = 1 - c / (cap + 1);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, r = Rt * noiseR(a % (Math.PI * 2), 1) * f;
      pos.push(x + Math.cos(a) * r * sx, H * (hm(a) * f + (1 - f)) + top * (1 - f) + .25 * fbm(Math.cos(a) * 3, c, Math.sin(a) * 3, 2) + hv * H * .5 * fbm(Math.cos(a) * f * 3, Math.sin(a) * f * 3, seed, 2), z + Math.sin(a) * r * sz);
    }
  }
  const rows = hs + cap + 1;
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < seg; i++) { const a = j * ring + i, b = a + ring; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const ci = pos.length / 3; pos.push(x, H + top, z); const last = (rows - 1) * ring;
  for (let i = 0; i < seg; i++) idx.push(last + i, ci, last + i + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals(); g.dispose();
  // yumuşak normaller için indeksli normal hesabı sonra düz yüzlerle karışık: kaya için düz yüz (facet) iyi durur
  ng.deleteAttribute('normal');
  K.add(key, ng, { uv: 'box', base: 0, tone: 1 });
  // yüzey noktası ve dış normal (oyma/niş yerleştirmek için)
  const at = (a, t) => { const r = prof(t) * noiseR(((a % 6.2832) + 6.2832) % 6.2832, t); return [x + Math.cos(a) * r * sx, t * H * hm(a), z + Math.sin(a) * r * sz]; };
  const nrm = a => { const nx = Math.cos(a) * sz, nz = Math.sin(a) * sx, l = Math.hypot(nx, nz); return [nx / l, nz / l]; };
  return { at, nrm };
}

function boulder(K, key, x, z, r) {
  const g = new K.THREE.IcosahedronGeometry(r, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), f = 1 + .3 * vnoise(X * 1.7 + x, Y * 1.7, Z * 1.7 + z); p.setXYZ(i, X * f, Y * f * .7, Z * f); }
  K.add(key, g, { x, y: r * .35, z, ry: K.rnd() * 6, base: 0 });
}
// Dış yüzü verilen duvar üzerine ok deliği / pencere (karanlık oyuk)
function slit(K, x, y, z, ry, w = .28, h = 1.5) { K.box('oyuk', w, h, .14, x, y, z, ry, { grime: 0 }); }
// Kemerli açıklık (karanlık), dış yüze yapışık: (x,z) yüz merkezi, ry yüz yönü (normal +z yerelde)
function archOpen(K, key, x, y, z, ry, w, h, depth = .16) {
  const r = w / 2, hs = Math.max(.01, h - r), c = Math.cos(ry), s = Math.sin(ry);
  K.box(key, w, hs, depth, x, y, z, ry, { grime: 0 });
  K.add(key, new K.THREE.CylinderGeometry(r, r, depth, K.lite ? 8 : 14, 1, false, -Math.PI / 2, Math.PI), { x, y: y + hs, z, rx: -Math.PI / 2, ry, order: 'YXZ', grime: 0 });
}
// kemer çevresi taş halka
function archRing(K, key, x, y, z, ry, w, h, t = .32, d = .3) {
  const r = w / 2 + t / 2, hs = h - w / 2;
  K.add(key, new K.THREE.TorusGeometry(r, t / 2, 4, K.lite ? 8 : 14, Math.PI), { x, y: y + hs, z, ry, sz: d / t });
  K.box(key, t, hs, d, x - Math.cos(ry) * r, y, z + Math.sin(ry) * r, ry);
  K.box(key, t, hs, d, x + Math.cos(ry) * r, y, z - Math.sin(ry) * r, ry);
}
// Mazgallı korkuluk: (x0,z0)-(x1,z1) boyunca, y = korkuluk tabanı, dış normale doğru kaydırılmış
function merlonRow(K, key, x0, z0, x1, z1, y, opt = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), mw = opt.mw || 1.05, gap = opt.gap || .75, mh = opt.mh || 1.15, t = opt.t || .6, ph = opt.ph || .95;
  K.box(key, L, ph, t, (x0 + x1) / 2, y, (z0 + z1) / 2, ry);
  const n = Math.max(1, Math.floor((L + gap) / (mw + gap))), used = n * mw + (n - 1) * gap, st = -used / 2 + mw / 2;
  for (let i = 0; i < n; i++) {
    const f = (st + i * (mw + gap)) / L + .5, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f;
    K.box(key, mw, mh * (1 - (opt.ruin ? K.rnd() * .5 : 0)), t, x, y + ph, z, ry);
  }
}
// Türk bayrağı (kanvas doku)
function flagTex(THREE) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 192; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#c8102e'; x.fillRect(0, 0, 192, 128);
  x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 32, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#c8102e'; x.beginPath(); x.arc(72, 64, 25.6, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff'; x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6.4 : 16; x.lineTo(108 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
  x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function flag(K, x, y, z, h = 6) {
  K.cyl('demir', .06, .08, h, 6, x, y, z);
  // dalgalı bayrak
  const THREE = K.THREE, g = new THREE.PlaneGeometry(3, 2, 8, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 1.5; p.setZ(i, Math.sin(u * 2.1) * .18 * u / 3); }
  g.computeVertexNormals();
  K.add('bayrak', g, { x: x + 1.5, y: y + h - 1.1, z, uv: 'keep', grime: 0, tone: 1 });
}
function treeCone(K, x, z, h, r) { // servi / çam: gürültüyle bozulmuş, katmanlı koni
  const THREE = K.THREE;
  K.cyl('govde', .1, .16, h * .25, 5, x, 0, z, { uv: 'box' });
  const g = new THREE.ConeGeometry(r, h * .85, K.lite ? 7 : 10, K.lite ? 3 : 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), f = 1 + .28 * vnoise(X * 2.1 + x, Y * 1.4, Z * 2.1 + z) + .12 * Math.sin(Y * 5); p.setXYZ(i, X * f, Y, Z * f); }
  K.add('yaprak', g, { x, y: h * .2 + h * .425, z, ry: K.rnd() * 3, tone: .8 + K.rnd() * .3, uv: 'box', grime: 0 });
}
function treeRound(K, x, z, h, r) { // yapraklı ağaç: 3 yumak
  const THREE = K.THREE;
  K.cyl('govde', .1, .17, h * .5, 5, x, 0, z, { uv: 'box' });
  const n = K.lite ? 2 : 3;
  for (let k = 0; k < n; k++) {
    const rr = r * (.65 + K.rnd() * .3), a = K.rnd() * 6.28, ox = k ? Math.cos(a) * r * .5 : 0, oz = k ? Math.sin(a) * r * .5 : 0;
    const g = new THREE.IcosahedronGeometry(rr, K.lite ? 1 : 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), f = 1 + .25 * vnoise(X * 2 + x + k, Y * 2, Z * 2 + z) + .1 * vnoise(X * 6, Y * 6, Z * 6); p.setXYZ(i, X * f, Y * f * .82, Z * f); }
    K.add('yaprak', g, { x: x + ox, y: h * .5 + r * .5 + (k ? -r * .15 : r * .2), z: z + oz, tone: .75 + K.rnd() * .3, grime: 0 });
  }
}
function water(K, w, d, x = 0, z = 0, y = .04, kerb = true) {
  K.add('su', new K.THREE.PlaneGeometry(w, d), { x, y, z, rx: -Math.PI / 2, grime: 0, tone: 1 });
  if (!kerb) return;
  if (!K.has('kenar')) K.def('kenar', { tex: 'k_blok', tile: 3, color: 0x9c968a });
  const t = .9, h = .55;
  K.box('kenar', w, h, t, x, 0, z - d / 2 + t / 2, 0); K.box('kenar', w, h, t, x, 0, z + d / 2 - t / 2, 0);
  K.box('kenar', t, h, d - 2 * t, x - w / 2 + t / 2, 0, z, 0); K.box('kenar', t, h, d - 2 * t, x + w / 2 - t / 2, 0, z, 0);
}

// Kale çekirdeği: çokgen sur + burçlar + kapı + iç kale
function fortress(K, c) {
  const { r, n, base, wh, round = true, rnd, keep = true, ruin = 0, cx = 0, cz = 0, sx = 1, sz = 1, sink = 1.6, tr0 = 2.7 } = c;
  const W = 'sur', W2 = 'sur2'; K.base = base - sink;
  const P = [], a0 = rnd() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const a = a0 + i / n * Math.PI * 2 + (rnd() - .5) * (Math.PI / n) * .5, rr = r * (.86 + rnd() * .2);
    P.push([cx + Math.cos(a) * rr * sx, cz + Math.sin(a) * rr * sz]);
  }
  // kapı: güneye (+z) en çok bakan duvar
  let gi = 0, best = -1e9;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, mz = (P[i][1] + P[j][1]) / 2; if (mz > best) { best = mz; gi = i; } }
  const tw = round ? tr0 : tr0 * 1.05, wt = 2.4, th = wh + 3.6;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [x0, z0] = P[i], [x1, z1] = P[j], L = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0);
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; let nx = -(z1 - z0) / L, nz = (x1 - x0) / L; if (nx * (mx - cx) + nz * (mz - cz) < 0) { nx = -nx; nz = -nz; }
    const broken = i !== gi && rnd() < ruin;
    if (!broken) {
      K.box(W, L, wh + sink, wt, mx, base - sink, mz, ry);
      // eğimli etek (batter): dışa taşan alçak kama
      K.box(W, L, 2.2 + sink, .9, mx + nx * (wt / 2 + .2), base - sink, mz + nz * (wt / 2 + .2), ry, { sy: 1 });
      merlonRow(K, W, x0 + nx * (wt / 2 - .3), z0 + nz * (wt / 2 - .3), x1 + nx * (wt / 2 - .3), z1 + nz * (wt / 2 - .3), base + wh, { ruin: ruin > 0 });
      // seyirdim yolu iç korkuluğu
      K.box(W2, L - 2 * tw, .5, .45, mx - nx * (wt / 2 - .2), base + wh, mz - nz * (wt / 2 - .2), ry);
      // ok delikleri
      const k = Math.max(1, Math.floor(L / 5));
      for (let s = 1; s <= k; s++) { const f = s / (k + 1) - .5; if (i === gi && Math.abs(f) < .25) continue; slit(K, mx + (x1 - x0) * f + nx * (wt / 2 + .02), base + wh * .45, mz + (z1 - z0) * f + nz * (wt / 2 + .02), ry); }
    } else {
      // yıkık sur: farklı yükseklikte parçalar, mazgal yok
      const k = 5;
      for (let s = 0; s < k; s++) {
        const f0 = s / k, f1 = (s + 1) / k, hh = (wh + sink) * (.35 + rnd() * .55), xs = x0 + (x1 - x0) * (f0 + f1) / 2, zs = z0 + (z1 - z0) * (f0 + f1) / 2;
        K.box(W, L / k + .05, hh, wt * (.8 + rnd() * .2), xs, base - sink, zs, ry + (rnd() - .5) * .04);
      }
      // yıkıntı taşları
      for (let s = 0; s < 6; s++) { const f = rnd() - .5; K.box(W, .6 + rnd(), .5 + rnd() * .5, .6 + rnd(), mx + (x1 - x0) * f + nx * (2 + rnd() * 2), base - .2, mz + (z1 - z0) * f + nz * (2 + rnd() * 2), rnd() * 3); }
    }
    if (i === gi) {
      // kapı: kemerli açıklık + ahşap kanat + taş kemer halkası + üstte çıkma
      const ox = mx + nx * (wt / 2 + .03), oz = mz + nz * (wt / 2 + .03), gry = Math.atan2(nx, nz);
      archOpen(K, 'oyuk', ox + nx * .05, base, oz + nz * .05, gry, 3.2, 4.4, .12);
      archOpen(K, 'ahsap', ox + nx * .02, base, oz + nz * .02, gry, 2.9, 4.1, .16);
      archRing(K, W2, ox + nx * .14, base, oz + nz * .14, gry, 3.2, 4.4, .45, .35);
      K.box(W2, 4.6, 1.4, 1.2, ox + nx * .5, base + 5.6, oz + nz * .5, ry);
      for (let s = -1; s <= 1; s++) K.box(W2, .35, .5, .9, ox + nx * .45 + (x1 - x0) / L * s * 1.6, base + 5.1, oz + nz * .45 + (z1 - z0) / L * s * 1.6, ry);
      // kapı önünde basamaklar/rampa
      if (c.ramp) { const rl = Math.hypot(c.ramp, base); K.box(W2, 4, .6, rl, ox + nx * (c.ramp / 2 + .4), base / 2 - .6, oz + nz * (c.ramp / 2 + .4), gry, { rx: Math.atan2(base, c.ramp) }); }
    }
  }
  // burçlar
  for (let i = 0; i < n; i++) {
    const [x, z] = P[i], h = th * (.92 + rnd() * .16), bh = h + sink, tb = rnd() < ruin * .5;
    const hh = tb ? bh * (.55 + rnd() * .2) : bh, oa = Math.atan2(z - cz, x - cx);
    if (round) {
      const seg = K.lite ? 14 : 22;
      K.cyl(W, tw, tw * 1.13, hh, seg, x, base - sink, z);
      if (!tb) {
        K.cyl(W2, tw + .35, tw + .2, .55, seg, x, base - sink + hh - 1.35, z);         // korniş
        K.cyl(W, tw + .35, tw + .35, .8, seg, x, base - sink + hh - .8, z);             // korkuluk
        const m = Math.floor(Math.PI * 2 * (tw + .35) / 1.75);
        for (let k = 0; k < m; k++) { const a = k / m * Math.PI * 2; K.box(W, .95, 1.05, .5, x + Math.cos(a) * (tw + .12), base - sink + hh, z + Math.sin(a) * (tw + .12), -a + Math.PI / 2); }
      }
      for (let k = 0; k < 3; k++) { const a = oa + (k - 1) * .9; slit(K, x + Math.cos(a) * (tw * 1.05 + .02), base + wh * (.35 + .25 * (k % 2)), z + Math.sin(a) * (tw * 1.05 + .02), -a + Math.PI / 2); }
    } else {
      const s = tw * 2, ry = -oa;
      K.box(W, s, hh, s, x, base - sink, z, ry);
      K.box(W, s + .7, 1.6 + sink, s + .7, x, base - sink, z, ry);
      if (!tb) {
        K.box(W2, s + .6, .5, s + .6, x, base - sink + hh - 1.3, z, ry);
        const cs = Math.cos(ry), sn = Math.sin(ry), e = (s + .6) / 2 - .25;
        const C = [[-e, -e], [e, -e], [e, e], [-e, e]].map(([u, v]) => [x + u * cs + v * sn, z - u * sn + v * cs]);
        for (let k = 0; k < 4; k++) merlonRow(K, W, C[k][0], C[k][1], C[(k + 1) % 4][0], C[(k + 1) % 4][1], base - sink + hh - .8, { ph: .8 });
      }
      for (let k = 0; k < 2; k++) slit(K, x + Math.cos(oa) * (s / 2 + .02) + Math.sin(oa) * (k - .5) * 1.8, base + wh * .5, z + Math.sin(oa) * (s / 2 + .02) - Math.cos(oa) * (k - .5) * 1.8, -oa + Math.PI / 2);
    }
  }
  let top = base + th + 1;
  if (keep) {
    // iç kale (kule): kareye yakın, geride
    const kx = cx - Math.sin(a0) * r * .12, kz = cz - r * .22 * sz, ks = Math.min(8.5, r * .55), kh = wh + 9 + (c.keepH || 0), ry = (rnd() - .5) * .3;
    K.box(W, ks, kh + sink, ks * .9, kx, base - sink, kz, ry);
    K.box(W2, ks + .7, .55, ks * .9 + .7, kx, base + kh - 1.2, kz, ry);
    const cs = Math.cos(ry), sn = Math.sin(ry), ex = (ks + .7) / 2 - .3, ez = (ks * .9 + .7) / 2 - .3;
    const C = [[-ex, -ez], [ex, -ez], [ex, ez], [-ex, ez]].map(([u, v]) => [kx + u * cs + v * sn, kz - u * sn + v * cs]);
    for (let k = 0; k < 4; k++) merlonRow(K, W, C[k][0], C[k][1], C[(k + 1) % 4][0], C[(k + 1) % 4][1], base + kh - .65, { ph: .65 });
    // pencereler (kemerli, ön ve yan)
    for (let f = 0; f < 2; f++) for (let k = -1; k <= 1; k += 2) {
      const yy = base + wh + 1.5 + f * 3.2, u = k * ks * .22, v = ks * .45 + .03;
      archOpen(K, 'oyuk', kx + u * cs + v * sn, yy, kz - u * sn + v * cs, ry, .7, 1.5, .1);
    }
    flag(K, kx, base + kh - .65, kz, 6.5);
    top = Math.max(top, base + kh + 6);
  }
  return { P, top };
}

// ---------- tipler ----------
const B = {};

B.castle = (K, o, rnd) => {
  const c = o.c != null ? o.c : 0x7d7468, c2 = o.c2 != null ? o.c2 : c, rc = o.rc != null ? o.rc : 0x5a5249, r = Math.min(o.r || 13, 17), n = Math.max(3, Math.min(12, o.n || 6));
  K.def('sur', { tex: 'k_kesme', tile: 4.6, color: c, sat: .45 }).def('sur2', { tex: 'k_blok', tile: 4, color: new K.THREE.Color(c2).multiplyScalar(1.12).getHex() })
    .def('kaya', { tex: 'k_kaya', tile: 9, color: rc }).def('oyuk', { color: 0x14110e, rough: 1 }).def('ahsap', { tex: 'k_ahsap', tile: 2, color: 0x4a3626 })
    .def('demir', { color: 0x333333, metal: .6, rough: .5 }).def('bayrak', { color: 0xffffff, map: flagTex(K.THREE), side: 1, rough: .8, vc: false, shadow: false })
    .def('etek', { tex: 'k_blok', tile: 4, color: new K.THREE.Color(c).multiplyScalar(.95).getHex() });
  const boxes = []; let base, R;
  if (o.rock) {
    const H = 13 + r * .55, Rt = r + 1.2, Rb = Math.min(21, Rt + 7);
    rockMass(K, 'kaya', { Rb, Rt, H, seed: rnd() * 9, rough: .24, steep: .6, sx: .92 + rnd() * .16, sz: .92 + rnd() * .16, hv: .04 });
    base = H; R = Rb * 1.1;
    // etekte kopmuş kaya blokları
    for (let i = 0; i < (K.lite ? 4 : 9); i++) { const a = rnd() * 6.28, rr = Rb * (1 + rnd() * .15); boulder(K, 'kaya', Math.cos(a) * rr, Math.sin(a) * rr, .8 + rnd() * 1.6); }
    boxes.push({ x0: -R * .9, x1: R * .9, z0: -R * .9, z1: R * .9, h: H + 14 });
  } else {
    // taş kaplı şev (Gaziantep, Niğde gibi höyük kaleleri)
    base = 4.5; const seg = K.lite ? 24 : 40;
    K.cyl('etek', r + 1.8, r + 6, base + .3, seg, 0, -.3, 0, { uv: 'box' });
    // kuru hendek kenarı
    K.cyl('sur2', r + 7, r + 7.3, .5, seg, 0, 0, 0, { open: true, uv: 'box' });
    R = r + 7; boxes.push({ x0: -R, x1: R, z0: -R, z1: R, h: base + 14 });
  }
  const f = fortress(K, { r, n, base, wh: o.rock ? 7 : 9.5, round: o.round !== false, rnd, ruin: o.rock ? .45 : .08, sink: o.rock ? 5.5 : .6, ramp: o.rock ? 0 : 9, tr0: o.round === false ? 3.2 : 2.7 });
  return { boxes, label: f.top + 2 };
};

B.seacastle = (K, o, rnd) => {
  const sq = !!o.square, c = o.c != null ? o.c : 0xb7a888;
  K.def('sur', { tex: 'k_kesme', tile: 4.6, color: c, sat: .45 }).def('sur2', { tex: 'k_kesme', tile: 4, color: new K.THREE.Color(c).multiplyScalar(1.1).getHex() })
    .def('kaya', { tex: 'k_kaya', tile: 8, color: o.rc != null ? o.rc : 0x6b6156 }).def('oyuk', { color: 0x14110e, rough: 1 }).def('ahsap', { tex: 'k_ahsap', tile: 2, color: 0x4a3626 })
    .def('demir', { color: 0x333333, metal: .6, rough: .5 }).def('bayrak', { color: 0xffffff, map: flagTex(K.THREE), side: 1, rough: .8, vc: false, shadow: false })
    .def('su', { color: 0x1f4f63, rough: .06, metal: .1, vc: false, shadow: false }).def('kum', { tex: 'k_kirec', tile: 8, color: 0xb9a888 });
  water(K, 52, 52);
  let base, r, n, R;
  if (sq) {
    // Bodrum: yarımada üstünde kare burçlu, iki yüksek kuleli kale; bir yanda kara bağlantısı
    rockMass(K, 'kaya', { Rb: 21, Rt: 17, H: 3.5, sx: 1.1, sz: .85, seed: 3, rough: .12, steep: .3 });
    K.box('kum', 12, 1.2, 16, 0, -.6, -19, 0);
    base = 3.5; r = 14; n = 6;
    const f = fortress(K, { r, n, base, wh: 7.5, round: false, rnd, keep: true, sx: 1.12, sz: .82, sink: 1, tr0: 2.6, keepH: 5 });
    // ikinci yüksek kare kule (İngiliz kulesi benzeri)
    const x = 6.5, z = 2, s = 6, h = 7.5 + 13;
    K.box('sur', s, h + 1, s, x, base - 1, z, .1);
    K.box('sur2', s + .7, .5, s + .7, x, base + h - 1.2, z, .1);
    const cs = Math.cos(.1), sn = Math.sin(.1), e = (s + .7) / 2 - .3, C = [[-e, -e], [e, -e], [e, e], [-e, e]].map(([u, v]) => [x + u * cs + v * sn, z - u * sn + v * cs]);
    for (let k = 0; k < 4; k++) merlonRow(K, 'sur', C[k][0], C[k][1], C[(k + 1) % 4][0], C[(k + 1) % 4][1], base + h - .7, { ph: .7 });
    for (let k = 0; k < 3; k++) archOpen(K, 'oyuk', x + (k - 1) * 1.6, base + 11 + (k % 2) * 3, z + s / 2 + .03, .1, .6, 1.4, .1);
    R = 24; return { boxes: [{ x0: -R, x1: R, z0: -R, z1: R, h: 25 }], label: Math.max(f.top, base + h) + 2 };
  }
  const isle = o.c == null ? 'kiz' : (o.c === 0x9a8a74 ? 'pertek' : 'amasra');
  if (isle === 'kiz') { // denizde, alçak kaya taban üstünde
    rockMass(K, 'kaya', { Rb: 18.5, Rt: 16, H: 1.6, seed: 7, rough: .1, steep: .3 }); base = 1.6; r = 13.5; n = 8;
  } else if (isle === 'pertek') { // baraj gölünde kayalık adacık
    rockMass(K, 'kaya', { Rb: 19, Rt: 10.5, H: 9, seed: 5, rough: .2, steep: .5 }); base = 9; r = 8.5; n = 6;
  } else { // Amasra: denize uzanan kayalık yarımada
    rockMass(K, 'kaya', { Rb: 21, Rt: 14, H: 6, sx: 1.1, sz: .9, seed: 11, rough: .18, steep: .5 }); base = 6; r = 12; n = 7;
    K.box('kum', 8, .8, 12, -14, -.4, -20, .3);
  }
  const f = fortress(K, { r, n, base, wh: 7.5, round: true, rnd, keep: true, sink: 1.2, ruin: isle === 'kiz' ? 0 : .25, tr0: isle === 'pertek' ? 2.3 : 2.7 });
  R = 24; return { boxes: [{ x0: -R, x1: R, z0: -R, z1: R, h: 20 }], label: f.top + 2 };
};

// Yivli sütun (ion başlıklı); kırık ise kısa
function column(K, x, z, y0, h, r, broken, rnd) {
  const THREE = K.THREE, seg = K.lite ? 12 : 20, hs = 1;
  K.cyl('mermer', r * 1.25, r * 1.32, .35, seg, x, y0, z);            // kaide
  K.add('mermer', new THREE.TorusGeometry(r * 1.08, r * .14, 4, seg), { x, y: y0 + .42, z, rx: Math.PI / 2 });
  const hh = broken ? h * (.25 + rnd() * .45) : h;
  const g = new THREE.CylinderGeometry(r * .9, r, hh, seg * 2, hs, false), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i), a = Math.atan2(Z, X), f = 1 - .045 * Math.abs(Math.sin(a * seg / 2)); if (Math.abs(p.getY(i)) < hh / 2 + .01 && Math.hypot(X, Z) > r * .5) { p.setX(i, X * f); p.setZ(i, Z * f); } }
  K.add('mermer', g, { x, y: y0 + .5 + hh / 2, z, uv: 'cyl', ry: rnd() });
  if (!broken) {
    const top = y0 + .5 + h;
    K.cyl('mermer', r * 1.15, r * .92, .35, seg, x, top, z);
    K.box('mermer', r * 2.7, .3, r * 2.7, x, top + .35, z);
    // volütler
    for (const s of [-1, 1]) K.add('mermer', new THREE.CylinderGeometry(r * .32, r * .32, r * 2.2, 10), { x: x + s * r * 1.1, y: top + .15, z, rx: Math.PI / 2 });
  }
  return hh;
}

B.ruins = (K, o, rnd) => {
  const n = Math.max(4, Math.min(10, o.n || 6)), roof = !!o.roof;
  K.def('mermer', { tex: 'k_mermer', tile: 2.6, color: 0xd9d0bf }).def('blok', { tex: 'k_blok', tile: 4, color: 0xb8ae9c })
    .def('toprak', { tex: 'k_toprak', tile: 7 }).def('yaprak', { color: 0x34472a, rough: .95 }).def('govde', { color: 0x4b3a2a });
  // zemin: hafif toprak tabaka
  K.box('toprak', 50, .3, 44, 0, -.25, 0, 0);
  const cs = 3.3, cr = .48, ch = 9.5, W = (n - 1) * cs, rows = roof ? 2 : 1, D = roof ? Math.max(7, (n - 3) * cs) : 0;
  // krepidoma (3 basamak)
  for (let s = 0; s < 3; s++) K.box('blok', W + 4.4 - s * .9, .45, (roof ? D + 4.4 : 4.4) - s * .9, 0, s * .45, 0);
  const y0 = 1.35;
  const front = [], back = [];
  // Ayakta kalan bölüm: ön sıranın çoğu (alınlıklı), arkada kırık sütunlar
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + i * cs;
    const zf = roof ? D / 2 : 0;
    const broken = !roof ? (i === n - 1 && n > 6) : false;
    column(K, x, zf, y0, ch, cr, broken, rnd); if (!broken) front.push(x);
    if (roof) {
      const bk = rnd() < .7; column(K, x, -D / 2, y0, ch, cr, bk, rnd);
    }
  }
  if (roof) for (let j = 1; j < Math.round(D / cs); j++) for (const x of [-W / 2, W / 2]) column(K, x, D / 2 - j * cs, y0, ch, cr, rnd() < .6, rnd);
  // saçaklık: ayakta sıranın üstüne (mimari kiriş + friz + korniş)
  const ey = y0 + .5 + ch + .65, xL = front.length ? Math.min(...front) : 0, xR = front.length ? Math.max(...front) : 0;
  const zf = roof ? D / 2 : 0, eL = xR - xL + 2.4;
  K.box('mermer', eL, .9, 1.4, (xL + xR) / 2, ey, zf);
  K.box('mermer', eL, .8, 1.25, (xL + xR) / 2, ey + .9, zf);
  K.box('mermer', eL + .5, .35, 1.8, (xL + xR) / 2, ey + 1.7, zf);
  for (let k = 0; k < Math.floor(eL / .55); k++) K.box('mermer', .22, .16, .2, xL - 1.2 + .27 + k * .55, ey + 1.54, zf + .66); // diş sırası
  let top = ey + 2.1;
  if (roof) {
    // alınlık (üçgen) ve yan saçaklık parçası
    const sh = new K.THREE.Shape(), hw = eL / 2 + .25, ph = Math.min(3.4, eL * .14);
    sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(0, ph); sh.closePath();
    const pg = new K.THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false });
    K.add('mermer', pg, { x: (xL + xR) / 2, y: ey + 2.05, z: zf - .6 });
    const ins = new K.THREE.Shape(), iw = hw - .7, ih = ph - .45; ins.moveTo(-iw, 0); ins.lineTo(iw, 0); ins.lineTo(0, ih); ins.closePath();
    K.add('blok', new K.THREE.ExtrudeGeometry(ins, { depth: .1, bevelEnabled: false }), { x: (xL + xR) / 2, y: ey + 2.25, z: zf + .62 });
    top = ey + 2.05 + ph;
    // yan saçaklık (köşeden geriye kısa bölüm)
    K.box('mermer', 1.4, 1.7, cs * 2 + 1, W / 2, ey, zf - cs, 0);
    // naos duvar kalıntısı
    const nw = W - 2 * cs, nd = D - 2 * cs;
    for (const [w, d, x, z] of [[nw, 1, 0, -nd / 2], [1, nd, -nw / 2, 0], [1, nd * .6, nw / 2, -nd * .2]]) {
      const k = Math.max(1, Math.round(Math.max(w, d) / 1.6));
      for (let i = 0; i < k; i++) { const f = (i + .5) / k - .5, hh = 1 + rnd() * (i % 3 === 0 ? 5 : 2.5); K.box('blok', w > d ? w / k - .05 : 1, hh, w > d ? 1 : d / k - .05, x + (w > d ? f * w : 0), y0, z + (w > d ? 0 : f * d)); }
    }
  }
  // yere devrilmiş tambur ve bloklar
  for (let i = 0; i < (K.lite ? 7 : 14); i++) {
    const x = (rnd() - .5) * 44, z = (roof ? D / 2 + 4 : 4) + rnd() * 10 * (rnd() < .5 ? 1 : -1.6);
    if (Math.abs(x) < W / 2 + 2 && Math.abs(z) < (roof ? D / 2 + 2.5 : 2.5)) continue;
    if (rnd() < .6) K.add('mermer', new K.THREE.CylinderGeometry(cr, cr, .8 + rnd() * .8, 14), { x, y: cr - .05, z, rz: Math.PI / 2, ry: rnd() * 3, uv: 'box' });
    else K.box('mermer', 1 + rnd() * 1.5, .5 + rnd() * .5, .7 + rnd() * .6, x, -.05, z, rnd() * 3, { rz: (rnd() - .5) * .2 });
  }
  for (let i = 0; i < (K.lite ? 3 : 6); i++) { const a = rnd() * Math.PI * 2, rr = 19 + rnd() * 4; K.lite || treeCone(K, Math.cos(a) * rr, Math.sin(a) * rr * .8, 7 + rnd() * 4, 1.1); }
  const hx = W / 2 + 2.2, hz = (roof ? D / 2 : 0) + 2.2;
  return { boxes: [{ x0: -hx, x1: hx, z0: -hz, z1: hz, h: top }], label: top + 3 };
};

// Haç planlı kilise: kollar beşik çatılı, ortada çok kenarlı kasnak + konik külah
function cruciform(K, x0, y0, z0, s, c) {
  const THREE = K.THREE, W = 'tas', L = 'tas2', aw = 7 * s, al = 6 * s, wh = 8 * s, ruin = c.ruin;
  const arms = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  K.box(W, aw + 2 * al * .55, wh, aw + 2 * al * .7, x0, y0, z0 - al * .15, 0); // gövde
  for (const [ax, az] of arms) {
    const len = az > 0 ? al * .9 : al * .55, x = x0 + ax * (aw / 2 + len / 2), z = z0 + az * (aw / 2 + len / 2) - al * .15;
    const w = ax ? len : aw, d = ax ? aw : len;
    if (ruin && ax === 1) { // yıkık kol
      K.box(W, w, wh * .55, d * .3, x, y0, z - d * .35, 0); K.box(W, w * .4, wh * .9, d, x - w * .3, y0, z, 0); continue;
    }
    K.box(W, w, wh, d, x, y0, z, 0);
    // beşik çatı (üçgen prizma)
    const sh = new THREE.Shape(), hw = (ax ? d : w) / 2 + .25; sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(0, hw * .55); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: (ax ? w : d) + .3, bevelEnabled: false });
    if (ax) K.add(c.roof, g, { x: x + (w + .3) / 2 * 1, y: y0 + wh, z, ry: -Math.PI / 2 }); else K.add(c.roof, g, { x, y: y0 + wh, z: z - (d + .3) / 2 });
    // kör kemerler (cephe süsü) ve pencere
    const fx = x + ax * (w / 2 + .02), fz = z + az * (d / 2 + .02), fr = Math.atan2(ax, az), fw = ax ? d : w;
    for (let k = -2; k <= 2; k++) {
      const u = k * fw / 5.2, px = fx + Math.cos(fr) * u, pz = fz - Math.sin(fr) * u;
      K.box(L, .3, wh * .72, .25, px - Math.cos(fr) * fw / 10.4, y0 + .4, pz + Math.sin(fr) * fw / 10.4, fr);
    }
    archOpen(K, 'oyuk', fx + ax * .06, y0 + wh * .38, fz + az * .06, fr, .9 * s, 2.4 * s, .1);
    if (az > 0) { archOpen(K, 'oyuk', fx + az * .0, y0, fz + .08, fr, 1.8 * s, 3.2 * s, .1); archRing(K, L, fx, y0, fz + .14, fr, 1.8 * s, 3.2 * s, .35, .3); }
  }
  // kasnak + külah
  const dr = aw * .42, seg = c.seg || 12;
  if (!ruin) {
    K.box(W, aw * .95, 1.2, aw * .95, x0, y0 + wh, z0 - al * .15, 0);
    K.cyl(W, dr, dr, wh * .7, seg, x0, y0 + wh + 1.2, z0 - al * .15, { uv: 'box' });
    for (let k = 0; k < seg; k += 2) { const a = (k + .5) / seg * Math.PI * 2; archOpen(K, 'oyuk', x0 + Math.cos(a) * (dr * .97), y0 + wh + 2.2, z0 - al * .15 + Math.sin(a) * (dr * .97), Math.PI / 2 - a, .45 * s, 1.8 * s, .12); }
    K.cyl(L, dr + .3, dr + .3, .4, seg, x0, y0 + wh + 1.2 + wh * .7, z0 - al * .15, { uv: 'box' });
    K.add(c.roof, new THREE.ConeGeometry(dr + .35, dr * 1.35, seg, 1), { x: x0, y: y0 + wh + 1.6 + wh * .7 + dr * .675, z: z0 - al * .15, uv: 'box' });
    return y0 + wh + 1.6 + wh * .7 + dr * 1.35;
  }
  // yıkık kasnak: yarım halka duvar
  K.box(W, aw * .95, 1.2, aw * .95, x0, y0 + wh, z0 - al * .15, 0);
  for (let k = 0; k < seg; k++) { // yıkık kasnak: farklı yükseklikte kalan duvar dilimleri
    const a = (k + .5) / seg * Math.PI * 2, hh = (k > seg * .55 ? .15 : 1) * wh * (.25 + K.rnd() * .45);
    if (hh < .6) continue;
    K.box(W, 2 * Math.PI * dr / seg + .05, hh, .9, x0 + Math.cos(a) * dr, y0 + wh + 1.2, z0 - al * .15 + Math.sin(a) * dr, Math.PI / 2 - a);
  }
  return y0 + wh * 1.7;
}

B.church = (K, o, rnd) => {
  const c = o.c != null ? o.c : 0xc9a27a, THREE = K.THREE;
  K.def('tas', { tex: 'k_kesme', tile: 2.6, color: c, side: !!o.ruin }).def('tas2', { tex: 'k_kesme', tile: 2.6, color: new THREE.Color(c).multiplyScalar(1.12).getHex() })
    .def('oyuk', { color: 0x16120f, rough: 1 }).def('cati', { tex: o.ruin ? 'k_kesme' : 'k_koyu', tile: 2, color: o.ruin ? c : 0x8a6f5c })
    .def('kaya', { tex: 'k_kaya', tile: 8, color: 0x6e655b }).def('su', { color: 0x2a5a77, rough: .06, metal: .1, vc: false, shadow: false })
    .def('toprak', { tex: 'k_toprak', tile: 7 }).def('yaprak', { color: 0x34472a, rough: .95 }).def('govde', { color: 0x4b3a2a })
    .def('ahsap', { tex: 'k_ahsap', tile: 2, color: 0x5a412c }).def('demir', { color: 0x333333, metal: .6, rough: .5 });
  let top, boxes;
  if (o.island) { // Akdamar: göl içinde kayalık ada
    water(K, 52, 52);
    rockMass(K, 'kaya', { Rb: 22, Rt: 15, H: 4.5, sx: 1, sz: .85, seed: 4, rough: .16, steep: .4 });
    K.base = 4.6; top = cruciform(K, 0, 4.6, 1, .95, { roof: 'cati', seg: 16 });
    // rölyef kuşağı
    K.box('tas2', 12.3, .6, 12.6, 0, 4.6 + 4.5, -.1, 0);
    for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, r = 12 + rnd() * 5; treeRound(K, Math.cos(a) * r, Math.sin(a) * r * .8, 5 + rnd() * 2, 1.6 + rnd()); }
    // ağaçlar adanın üstünde olsun
    boxes = [{ x0: -24, x1: 24, z0: -24, z1: 24, h: 10 }];
  } else if (o.bell) { // Deyrulzafaran: sarı kesme taş manastır, kubbe, çan kulesi
    K.box('toprak', 50, .3, 44, 0, -.25, 0, 0);
    const blocks = [[-9, -6, 16, 10, 9], [8, -5, 14, 12, 7], [0, 6, 30, 8, 6], [-14, 6, 8, 12, 10]];
    for (const [x, z, w, d, h] of blocks) {
      K.box('tas', w, h, d, x, 0, z, 0);
      K.box('tas2', w + .3, .45, d + .3, x, h - .45, z, 0);                     // korniş
      K.box('tas', w + .2, .7, d + .2, x, h, z, 0, { sy: 1 });                 // parapet
      const nw = Math.floor(w / 2.6);
      for (let i = 0; i < nw; i++) { const u = x - w / 2 + (i + .5) * w / nw; for (let f = 0; f < (h > 7 ? 2 : 1); f++) archOpen(K, 'oyuk', u, 1.4 + f * 3.6, z + d / 2 + .02, 0, .9, 2, .1); }
    }
    // avlu kemer sırası
    for (let i = 0; i < 7; i++) { const x = -10 + i * 3.4; archOpen(K, 'oyuk', x, 0, 10.05, 0, 2.2, 3.6, .1); archRing(K, 'tas2', x, 0, 10.12, 0, 2.2, 3.6, .3, .25); }
    // kubbe
    K.cyl('tas', 3.6, 3.6, 1.6, 20, -9, 9, -6, { uv: 'box' });
    K.add('tas2', new THREE.SphereGeometry(3.7, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), { x: -9, y: 10.6, z: -6, uv: 'box' });
    // çan kulesi
    const bx = 9, bz = 3, bw = 3.6;
    K.box('tas', bw, 13, bw, bx, 0, bz, 0); K.box('tas2', bw + .4, .4, bw + .4, bx, 13, bz, 0);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; archOpen(K, 'oyuk', bx + Math.sin(a) * (bw / 2 + .02), 13.4, bz + Math.cos(a) * (bw / 2 + .02), a, 1.4, 2.6, .1); }
    K.box('tas', bw, 3.4, bw, bx, 13.4, bz, 0, { sx: .999 });
    K.box('tas2', bw + .5, .5, bw + .5, bx, 16.8, bz, 0);
    K.add('tas2', new THREE.ConeGeometry(bw * .6, 2.6, 4), { x: bx, y: 17.3 + 1.3, z: bz, ry: Math.PI / 4, uv: 'box' });
    K.cyl('demir', .05, .05, 1.4, 4, bx, 19.9, bz); K.box('demir', .7, .06, .06, bx, 20.7, bz, 0);
    top = 21; boxes = [{ x0: -19, x1: 16, z0: -12, z1: 11, h: 12 }];
  } else { // Ani: kızıl tüf, yıkık katedral + sur parçası, düzlükte
    K.box('toprak', 50, .3, 44, 0, -.25, 0, 0);
    top = cruciform(K, 0, 0, 0, 1.15, { roof: 'cati', ruin: !!o.ruin, seg: 16 });
    // uzakta ikinci küçük yapı (yuvarlak kilise kalıntısı)
    K.cyl('tas', 3, 3.1, 5, 12, -16, 0, 11, { uv: 'box' }); K.add('cati', new THREE.ConeGeometry(3.3, 2.6, 12), { x: -16, y: 6.3, z: 11, uv: 'box' });
    for (let k = 0; k < 6; k++) archOpen(K, 'oyuk', -16 + Math.cos(k) * 3.05, 1.8, 11 + Math.sin(k) * 3.05, Math.PI / 2 - k, .5, 1.4, .1);
    for (let i = 0; i < 10; i++) K.box('tas', .6 + rnd(), .4 + rnd() * .5, .6 + rnd(), (rnd() - .5) * 30, -.1, 9 + rnd() * 8, rnd() * 3);
    boxes = [{ x0: -12, x1: 12, z0: -11, z1: 11, h: 12 }, { x0: -19.5, x1: -12.5, z0: 7.5, z1: 14.5, h: 6 }];
  }
  return { boxes, label: top + 2.5 };
};

B.hattusa = (K, o, rnd) => {
  const THREE = K.THREE;
  K.def('tas', { tex: 'k_moloz', tile: 4.5, color: 0x8f8574 }).def('blok', { tex: 'k_kaya', tile: 5, color: 0x8a8070 }).def('toprak', { tex: 'k_toprak', tile: 7 })
    .def('oyuk', { color: 0x17130f, rough: 1 }).def('yaprak', { color: 0x34472a, rough: .95 }).def('govde', { color: 0x4b3a2a });
  // toprak sur seddesi (yerkapı gibi), üstünde poligonal taş duvar
  const g = new THREE.BufferGeometry(), L = 50, h = 4.5, w0 = 16, w1 = 7;
  const s = new THREE.Shape(); s.moveTo(-w0 / 2, 0); s.lineTo(w0 / 2, 0); s.lineTo(w1 / 2, h); s.lineTo(-w1 / 2, h); s.closePath();
  K.add('toprak', new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false }), { x: L / 2, y: 0, z: -4, ry: -Math.PI / 2, uv: 'box' });
  g.dispose();
  // kesme olmayan, iri poligonal bloklarla örülü duvar (kapı ortada açık)
  const wy = h, wt = 4.2, wh = 4.2, gw = 3.8;
  for (const sd of [-1, 1]) {
    const len = L / 2 - gw / 2 - 4;
    K.box('tas', len, wh + 1, wt, sd * (gw / 2 + 4 + len / 2), wy - 1, -4, 0);
    // dişli üst kenar (aşınmış)
    for (let i = 0; i < 8; i++) K.box('tas', len / 8, .5 + rnd() * .8, wt, sd * (gw / 2 + 4 + len * (i + .5) / 8), wy + wh, -4, 0);
  }
  // kapı kuleleri (çıkıntılı, kare)
  for (const sd of [-1, 1]) K.box('tas', 7, wh + 4.5 + 1, 7, sd * (gw / 2 + 2.6), wy - 1, -3, 0);
  // parabol kemerli dev monolit söveler
  const ah = 5.6, sh = new THREE.Shape();
  const outerW = gw + 3.6, N = 16; sh.moveTo(-outerW / 2, 0);
  sh.lineTo(-gw / 2, 0);
  for (let i = 0; i <= N; i++) { const t = i / N, x = -gw / 2 + gw * t, y = ah * (1 - Math.pow(2 * t - 1, 2)); sh.lineTo(x, y * .45 + (Math.abs(2 * t - 1) < 1 ? ah * .55 * Math.sqrt(1 - Math.pow(2 * t - 1, 2)) : 0)); }
  sh.lineTo(outerW / 2, 0); sh.lineTo(outerW / 2, ah + 1.6); sh.lineTo(-outerW / 2, ah + 1.6); sh.closePath();
  K.add('blok', new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false, curveSegments: 8 }), { x: 0, y: wy, z: 3.6 - 1.6 / 2 + .8, uv: 'box' });
  // kapı geçidi içi (karanlık)
  K.box('oyuk', gw - .1, ah * .9, 6, 0, wy, 0, 0);
  // basamaklı rampa
  for (let i = 0; i < 9; i++) K.box('toprak', 6 - i * .1, wy - i * .5, 1.5, 0, 0, 4.4 + i * 1.5 - .4, 0);
  // aslanlar: sövelerden öne çıkan aşınmış ön yarı gövde (iki yanda)
  for (const sd of [-1, 1]) {
    const lx = sd * (gw / 2 + .95), lz = 4.7, ly = wy + .3;
    const body = new THREE.SphereGeometry(1, 14, 10), p = body.attributes.position;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), f = 1 + .12 * vnoise(X * 3 + sd, Y * 3, Z * 3); p.setXYZ(i, X * .75 * f, Y * 1.25 * f, Z * 1.1 * f); }
    K.add('blok', body, { x: lx, y: ly + 1.3, z: lz - .4, uv: 'box' });
    const head = new THREE.SphereGeometry(.7, 12, 9), q = head.attributes.position;
    for (let i = 0; i < q.count; i++) { const X = q.getX(i), Y = q.getY(i), Z = q.getZ(i), f = 1 + .15 * vnoise(X * 4 - sd, Y * 4, Z * 4); q.setXYZ(i, X * f, Y * .95 * f, Z * 1.15 * f); }
    K.add('blok', head, { x: lx, y: ly + 2.85, z: lz + .45, uv: 'box' });
    K.box('blok', .55, .5, .8, lx, ly + 2.5, lz + 1.1, 0);                 // ağız/burun
    for (const k of [-1, 1]) K.box('blok', .32, 1.5, .4, lx + k * .3, ly, lz + .55, 0); // ön ayaklar
    K.box('oyuk', .14, .12, .08, lx - .25, ly + 3.0, lz + 1.0, 0); K.box('oyuk', .14, .12, .08, lx + .25, ly + 3.0, lz + 1.0, 0);
    // yele (pürüzlü halka)
    K.add('blok', new THREE.TorusGeometry(.75, .28, 6, 12), { x: lx, y: ly + 2.65, z: lz + .2, rx: .2 });
  }
  for (let i = 0; i < 9; i++) { const x = (rnd() - .5) * 46, z = 9 + rnd() * 13; if (Math.abs(x) < 5) continue; K.box('blok', .7 + rnd() * 1.3, .5 + rnd() * .7, .7 + rnd() * 1.2, x, -.1, z, rnd() * 3); }
  for (let i = 0; i < (K.lite ? 2 : 5); i++) treeRound(K, (rnd() - .5) * 46, -14 - rnd() * 8, 4 + rnd() * 2, 1.4 + rnd());
  return { boxes: [{ x0: -25, x1: -gw / 2, z0: -12, z1: 4, h: 9 }, { x0: gw / 2, x1: 25, z0: -12, z1: 4, h: 9 }], label: wy + wh + 6.5 };
};

// Halka dilimi kemer parçası (z yönünde derinlik): merkez (cx,cy), iç/dış yarıçap, açı aralığı
function archSeg(K, key, cx, cy, z, ri, ro, a0, a1, depth, ry = 0) {
  const THREE = K.THREE, sh = new THREE.Shape(), n = K.lite ? 6 : 12;
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; i ? sh.lineTo(Math.cos(a) * ro, Math.sin(a) * ro) : sh.moveTo(Math.cos(a) * ro, Math.sin(a) * ro); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; sh.lineTo(Math.cos(a) * ri, Math.sin(a) * ri); }
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2);
  K.add(key, g, { x: cx, y: cy, z, ry, uv: 'box' });
}
// Kaya yüzüne oyulmuş karanlık kemerli niş: p yüzey noktası, n dış normal
function niche(K, p, n, w, h, y, depth = 3) {
  const ry = Math.atan2(n[0], n[1]);
  archOpen(K, 'oyuk', p[0] + n[0] * (.25 - depth / 2), y, p[2] + n[1] * (.25 - depth / 2), ry, w, h, depth);
  return ry;
}

B.cliffmon = (K, o, rnd) => {
  const THREE = K.THREE;
  K.def('kaya', { tex: 'k_kaya', tile: 11, color: 0x7d776c }).def('siva', { tex: 'k_kirec', tile: 6, color: 0xe6ddca }).def('tas', { tex: 'k_kesme', tile: 3, color: 0xbfae8e })
    .def('cati', { tex: 'k_kiremit', tile: 2.2, color: 0x8c4a32 }).def('oyuk', { color: 0x16120f, rough: 1 }).def('yaprak', { color: 0x2c4224, rough: .95 }).def('govde', { color: 0x3e2f22 })
    .def('ahsap', { tex: 'k_ahsap', tile: 2, color: 0x5a412c });
  // arkada dev, dik kaya kütlesi (46 m), önde manastırın oturduğu çıkıntı, üstte saçak gibi sarkan kaya
  const H = 46;
  rockMass(K, 'kaya', { Rb: 20, Rt: 15, H, z: -12, sx: 1.18, sz: .55, seed: 2, rough: .12, steep: .7, top: 3, hv: .35 });
  const ly = 18;
  rockMass(K, 'kaya', { Rb: 12.5, Rt: 9.5, H: ly, x: 0, z: 1.5, sx: 1.45, sz: .58, seed: 8, rough: .12, steep: .8, top: .2 });
  const ov = new THREE.IcosahedronGeometry(1, 2), op = ov.attributes.position;
  for (let i = 0; i < op.count; i++) { const X = op.getX(i), Y = op.getY(i), Z = op.getZ(i), f = 1 + .22 * fbm(X * 2, Y * 2, Z * 2, 3); op.setXYZ(i, X * f * 15, Y * f * 4.5, Z * f * 6.5); }
  K.add('kaya', ov, { x: 0, y: ly + 18, z: -3.5, base: 0, tone: .95 });
  // manastır: kayaya gömülü, çok katlı, sıra pencereli yapılar
  const bl = [[-9.5, 8, 9, 5.2, 1], [-.5, 10.5, 12.5, 6.5, 0], [9, 8, 8, 5, 1]];
  let top = 0;
  for (const [x, w, h, fz, wood] of bl) {
    const z0 = -5, d = fz - z0, z = (z0 + fz) / 2, y = ly - .5;
    K.box('siva', w, h, d, x, y - 1, z, 0, { base: y });
    K.box('tas', w + .3, .45, d + .3, x, y + 2.6, z, 0, { base: -9 });
    K.box('tas', w + .2, .35, d + .2, x, y + h - 1.4, z, 0, { base: -9 });
    const nf = Math.floor((h - 2) / 2.9), nw = Math.floor(w / 1.7);
    for (let f = 0; f < nf; f++) for (let i = 0; i < nw; i++) archOpen(K, 'oyuk', x - w / 2 + (i + .5) * w / nw, y + .7 + f * 2.9, fz + .02, 0, .62, 1.6, .08);
    if (wood) { K.box('ahsap', w * .92, .22, 1.1, x, y + h - 4.2, fz + .55, 0); for (let i = 0; i <= 8; i++) K.box('ahsap', .1, .95, .1, x - w * .45 + i * w * .9 / 8, y + h - 4, fz + 1.05, 0); K.box('ahsap', w * .92, .1, .1, x, y + h - 3.1, fz + 1.05, 0); }
    K.add('cati', new THREE.ConeGeometry(1, 1, 4, 1), { x, y: y + h - 1 + 1.3, z: z + .5, ry: Math.PI / 4, sx: (w + 1.4) * .72, sy: 2.6, sz: (d + 1.6) * .72, uv: 'box' });
    top = Math.max(top, y + h + 2);
  }
  // kiliseye su getiren kemerli su yolu (sağda, kayaya bağlanır)
  const ax0 = 13, ay = ly + 1.5;
  for (let i = 0; i < 4; i++) { const x = ax0 + i * 2.8; K.box('tas', 1, ay, 1.4, x, 0, 4.5 - i * .9, -.3); }
  K.box('tas', 12, 1.6, 1.4, ax0 + 4.6, ay, 3.2, -.3); K.box('tas', 12, .6, 1.6, ax0 + 4.6, ay + 1.6, 3.2, -.3);
  for (let i = 0; i < 3; i++) archSeg(K, 'tas', ax0 + 1.4 + i * 2.8, ay - .9, 3.2 + .45 - i * .9 * 0, .9, 1.25, 0, Math.PI, 1.3, -.3);
  // aşağıdan zikzak patika ve basamaklar
  for (let i = 0; i < 16; i++) K.box('tas', 2, .35, 1.2, -18 + i * .75, i * (ly - .5) / 16 - .3, 9 - i * .4, -.45);
  // orman (Altındere vadisi): önde ve yamaçlarda çam
  for (let i = 0; i < (K.lite ? 9 : 20); i++) { const x = (rnd() - .5) * 48, z = 9 + rnd() * 15; if (Math.abs(x) < 8 && z < 13) continue; treeCone(K, x, z, 7 + rnd() * 6, 1.5 + rnd() * .7); }
  for (const sd of [-1, 1]) for (let i = 0; i < (K.lite ? 3 : 6); i++) treeCone(K, sd * (17 + rnd() * 6), 1 + rnd() * 7, 6 + rnd() * 5, 1.4);
  return { boxes: [{ x0: -24, x1: 24, z0: -23, z1: 7, h: H }], label: Math.max(top, H) + 3 };
};

B.rocktomb = (K, o, rnd) => {
  const THREE = K.THREE, pierre = !!o.facade;
  K.def('kaya', { tex: pierre ? 'k_kirec' : 'k_kaya', tile: pierre ? 12 : 10, color: pierre ? 0xb0a184 : 0x8c806c }).def('oyma', { tex: pierre ? 'k_kirec' : 'k_kaya', tile: 4, color: pierre ? 0xbcae92 : 0xcbbb9e, sat: .4 })
    .def('duz', { tex: 'k_kaya', tile: 7, color: pierre ? 0xb5a68a : 0x9c8f7a }).def('oyuk', { color: 0x120f0c, rough: 1 }).def('tas', { tex: 'k_kesme', tile: 3, color: 0xc4b498 }).def('yaprak', { color: 0x34472a, rough: .95 }).def('govde', { color: 0x4b3a2a })
    .def('toprak', { tex: 'k_toprak', tile: 7 });
  const H = pierre ? 24 : 34;
  const R = rockMass(K, 'kaya', { Rb: 21, Rt: 16.5, H, z: -12, sx: 1.17, sz: .5, seed: pierre ? 6 : 3, rough: .08, steep: .8, top: 3, hv: .3 });
  K.box('toprak', 52, .3, 30, 0, -.25, 10, 0);
  let top = H;
  if (!pierre) {
    // Kral Kaya Mezarları: kemerli nişler, içinde kayadan ayrılmış mezar cephesi (üçgen alınlıklı), önünde merdiven
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + (i - 1) * .5, t = .3 + (i === 1 ? .06 : 0), p = R.at(a, t), n = R.nrm(a), y = p[1];
      const w = i === 1 ? 8 : 6.5, h = i === 1 ? 12.5 : 10.5;
      const ry0 = Math.atan2(n[0], n[1]);
      K.box('duz', w + 5, h + 6.5, 6, p[0] - n[0] * 2.2, y - 2.5, p[2] - n[1] * 2.2, ry0);   // düzeltilmiş kaya yüzü
      const pp = [p[0] + n[0] * .85, 0, p[2] + n[1] * .85];
      const ry = niche(K, pp, n, w + 3.2, h + 4.4, y - .6, 1.2);
      // cephe bloğu (nişin içinde, kayadan ayrık)
      const fx = pp[0] - n[0] * .3, fz = pp[2] - n[1] * .3;
      K.box('oyma', w, h - w * .3, 2.6, fx, y, fz, ry);
      K.box('oyma', w + .5, .55, 2.9, fx + n[0] * .1, y + h - w * .3, fz + n[1] * .1, ry);
      const sh = new THREE.Shape(); sh.moveTo(-(w + .5) / 2, 0); sh.lineTo((w + .5) / 2, 0); sh.lineTo(0, w * .22); sh.closePath();
      const pg = new THREE.ExtrudeGeometry(sh, { depth: 2.6, bevelEnabled: false }); pg.translate(0, 0, -1.3);
      K.add('oyma', pg, { x: fx, y: y + h - w * .3 + .55, z: fz, ry });
      K.box('oyuk', 1.5, 2.1, .12, fx + n[0] * 1.32, y + 2.8, fz + n[1] * 1.32, ry);   // mezar odası kapısı
      // nişe çıkan basamaklar (yan tarafta, kayaya oyulmuş)
      const sx = Math.cos(ry), sz2 = -Math.sin(ry);
      for (let s = 0; s < 10; s++) { const q = R.at(a + .13, Math.max(0, t - s * t / 10)); K.box('oyma', 1.3, .45, 1.4, q[0] + n[0] * .3, q[1] - .45, q[2] + n[1] * .3, ry); }
    }
    // aşağıda kayaya açılan tünel ağzı
    const q = R.at(Math.PI / 2 + .62, 0), n = R.nrm(Math.PI / 2 + .62); niche(K, q, n, 2.8, 3.8, 0, 3);
  } else {
    // Saint Pierre: kayaya oyulmuş mağara önünde kesme taş cephe (3 kemerli kapı, üstte 3 pencere, gül pencere)
    const p = R.at(Math.PI / 2, .05), z = p[2] + .2, w = 15, h = 11;
    niche(K, [0, 0, z + .3], [0, 1], w + 3, h + 4, 0, 3);
    K.box('tas', w, h, 2.2, 0, 0, z + 1.1, 0, { base: 0 });
    K.box('tas', w + .8, .7, 2.6, 0, h, z + 1.1, 0);
    for (let i = -1; i <= 1; i++) { const ww = i ? 1.8 : 2.4, hh = i ? 3.6 : 4.4; archOpen(K, 'oyuk', i * 4.4, 0, z + 2.22, 0, ww, hh, .12); archRing(K, 'tas', i * 4.4, 0, z + 2.32, 0, ww, hh, .35, .25); }
    for (let i = -1; i <= 1; i++) archOpen(K, 'oyuk', i * 4.4, 6.2, z + 2.22, 0, 1, 2.2, .1);
    K.add('tas', new THREE.TorusGeometry(.95, .18, 6, 16), { x: 0, y: 9.4, z: z + 2.3 });
    K.add('oyuk', new THREE.CircleGeometry(.85, 16), { x: 0, y: 9.4, z: z + 2.25 });
    for (const sd of [-1, 1]) K.box('tas', 1, h + .1, 2.7, sd * (w / 2 - .5), 0, z + 1.2, 0);
    K.box('tas', w + 6, .35, 7, 0, -.1, z + 5.8, 0);
    for (let s = 0; s < 4; s++) K.box('tas', 6, .2, .6, 0, -.1 - s * .2, z + 9.5 + s * .6, 0);
    // kayada küçük mağara ağızları
    for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (rnd() < .5 ? -1 : 1) * (.35 + rnd() * .35), t = .15 + rnd() * .5; niche(K, R.at(a, t), R.nrm(a), 1.2 + rnd(), 1.8 + rnd(), t * H, 2); }
  }
  for (let i = 0; i < (K.lite ? 4 : 9); i++) { const x = (rnd() - .5) * 46, z = 8 + rnd() * 16; if (Math.abs(x) < 10) continue; treeRound(K, x, z, 4 + rnd() * 3, 1.2 + rnd() * .6); }
  return { boxes: [{ x0: -25, x1: 25, z0: -22, z1: 0, h: H }], label: top + 3 };
};

B.hasankeyf = (K, o, rnd) => {
  const THREE = K.THREE;
  K.def('kaya', { tex: 'k_kirec', tile: 12, color: 0xbba985 }).def('tas', { tex: 'k_kesme', tile: 3, color: 0xc2ae8a }).def('blok', { tex: 'k_blok', tile: 3.5, color: 0xb39d7a })
    .def('tugla', { tex: 'k_kesme', tile: 1.6, color: 0xb98d5e }).def('oyuk', { color: 0x15110d, rough: 1 }).def('su', { color: 0x355f62, rough: .08, metal: .1, vc: false, shadow: false })
    .def('toprak', { tex: 'k_toprak', tile: 7 }).def('yaprak', { color: 0x3e5228, rough: .95 }).def('govde', { color: 0x4b3a2a });
  // kuzeyde kireçtaşı yar (mağaralı), ortada Dicle, güneyde kıyı
  const R = rockMass(K, 'kaya', { Rb: 22, Rt: 18.5, H: 24, z: -16, sx: 1.18, sz: .45, seed: 5, rough: .08, steep: .8, top: 2, hv: .3 });
  water(K, 52, 22, 0, 5, .04, false);
  K.box('toprak', 52, .5, 10, 0, -.2, 21, 0);
  for (let i = 0; i < (K.lite ? 10 : 20); i++) { const a = Math.PI / 2 + (rnd() - .5) * 1.5, t = .12 + rnd() * .7, w = 1.2 + rnd() * 1.3; niche(K, R.at(a, t), R.nrm(a), w, w * (1.2 + rnd() * .5), t * 24, 2); }
  // Eski köprü: nehrin içinde iki iri ayak (akıntı kıranlı), aradaki dev kemerden kalan kollar
  const pz = [-1.5, 13.5], pw = 5.5, pl = 9, ph = 14;
  for (const z of pz) {
    K.box('blok', pl, ph, pw, 0, -.5, z, 0);
    for (const sd of [-1, 1]) { // akıntı kıran (üçgen prizma) ve külahı
      K.add('blok', new THREE.CylinderGeometry(pw * .58, pw * .58, ph * .62, 3, 1), { x: sd * pl / 2, y: -.5 + ph * .31, z, ry: sd > 0 ? 0 : Math.PI, uv: 'box' });
      K.add('blok', new THREE.ConeGeometry(pw * .58, 2.4, 3), { x: sd * pl / 2, y: -.5 + ph * .62 + 1.2, z, ry: sd > 0 ? 0 : Math.PI, uv: 'box' });
    }
    K.box('tas', pl + .4, .45, pw + .4, 0, ph - .5, z, 0);
  }
  // ortadaki büyük kemerin iki yandan kalan kolları (ortası yıkık)
  const gz = (pz[0] + pz[1]) / 2, ri = (pz[1] - pz[0] - pw) / 2;
  archSeg(K, 'blok', 0, 8.5, gz, ri, ri + 1.9, 0, Math.PI * .34, pl * .92, Math.PI / 2);
  archSeg(K, 'blok', 0, 8.5, gz, ri, ri + 1.9, Math.PI * .7, Math.PI, pl * .92, Math.PI / 2);
  // ayaklar üstünde kalan duvar kalıntısı
  for (const z of pz) K.box('blok', pl * .92, 2 + rnd() * 2, pw * .8, 0, ph - .1, z, 0);
  // El Rızk minaresi (güney kıyıda, kalın tuğla gövde, kuşaklar, şerefe)
  const mx = -15, mz = 21.5, mh = 21;
  K.box('tas', 4.4, 2.4, 4.4, mx, 0, mz, 0);
  K.cyl('tugla', 1.45, 1.75, mh, K.lite ? 12 : 18, mx, 2.4, mz);
  for (let k = 0; k < 3; k++) K.cyl('tas', 1.72 - k * .06, 1.72 - k * .06, .45, 16, mx, 6 + k * 5.2, mz);
  K.cyl('tas', 2.05, 1.5, .9, 16, mx, 2.4 + mh - 3, mz);
  K.cyl('tugla', 1.1, 1.1, 3, 14, mx, 2.4 + mh - 2.1, mz);
  K.add('tas', new THREE.ConeGeometry(1.2, 2.2, 14), { x: mx, y: 2.4 + mh + .9 + 1.1, z: mz, uv: 'box' });
  for (let i = 0; i < (K.lite ? 3 : 7); i++) treeRound(K, 2 + rnd() * 22, 19 + rnd() * 6, 4 + rnd() * 2, 1.2 + rnd() * .6);
  return { boxes: [{ x0: -25, x1: 25, z0: -24, z1: -5, h: 24 }, { x0: -pl / 2 - 3, x1: pl / 2 + 3, z0: -4.5, z1: 16.5, h: 14 }, { x0: mx - 2.2, x1: mx + 2.2, z0: mz - 2.2, z1: mz + 2.2, h: 28 }], label: 2.4 + mh + 4.5 };
};

// Safranbolu evi: taş zemin kat, çıkmalı (cumbalı) üst katlar, ahşap kafes, geniş saçaklı kırma çatı
function sHouse(K, x, z, ry, w, d, floors, rnd) {
  const THREE = K.THREE, cs = Math.cos(ry), sn = Math.sin(ry), P = (u, v) => [x + u * cs + v * sn, z - u * sn + v * cs];
  const g0 = 3.2, fh = 2.9;
  K.box('taszemin', w, g0, d, x, 0, z, ry);
  let [px, pz] = P(0, d / 2 + .01); archOpen(K, 'ahsap', px, 0, pz, ry, 1.6, 2.4, .1);
  let y = g0, W = w, D = d;
  for (let f = 0; f < floors; f++) {
    const ex = .6 * (f + 1); W = w + ex; D = d + ex * .8;
    K.box('siva', W, fh, D, x, y, z, ry);
    // çıkma kirişleri / hatıllar
    K.box('kiris', W + .12, .18, D + .12, x, y, z, ry); K.box('kiris', W + .12, .14, D + .12, x, y + fh - .14, z, ry);
    // dikme kafes (ön ve yan)
    for (const [fw, fd, side] of [[W, D, 0], [D, W, 1]]) {
      const k = Math.floor(fw / 1.2);
      for (let i = 0; i <= k; i++) { const u = -fw / 2 + i * fw / k; for (const s of [-1, 1]) { const [qx, qz] = side ? P(s * (W / 2 + .03), u) : P(u, s * (D / 2 + .03)); K.box('kiris', .12, fh - .2, .08, qx, y + .1, qz, side ? ry + Math.PI / 2 : ry); } }
      // pencereler (sıralı, kepenkli)
      const nw = Math.max(2, Math.floor(fw / 1.5));
      for (let i = 0; i < nw; i++) { const u = -fw / 2 + (i + .5) * fw / nw; for (const s of [-1, 1]) {
        const [qx, qz] = side ? P(s * (W / 2 + .05), u) : P(u, s * (D / 2 + .05)), rr = side ? ry + Math.PI / 2 : ry;
        K.box('cam', .7, 1.25, .05, qx, y + .9, qz, rr); K.box('kiris', .85, .1, .1, qx, y + .82, qz, rr); K.box('kiris', .85, .1, .1, qx, y + 2.17, qz, rr);
      } }
    }
    y += fh;
  }
  // geniş saçaklı kırma çatı
  const ow = W + 2, od = D + 2, rh = Math.min(W, D) * .32;
  K.box('kiris', ow, .2, od, x, y, z, ry);
  K.add('kiremit', new THREE.ConeGeometry(1, 1, 4, 1), { x, y: y + .2 + rh / 2, z, ry: ry + Math.PI / 4, sx: ow * .7071, sy: rh, sz: od * .7071, uv: 'box', m: null });
  // baca
  const [bx, bz] = P(W * .25, -D * .2); K.box('taszemin', .6, rh + 1, .6, bx, y, bz, ry);
  return y + rh + 1;
}

B.houses = (K, o, rnd) => {
  K.def('siva', { color: 0xeee8dc, rough: .92 }).def('kiris', { tex: 'k_ahsap', tile: 1.5, color: 0x4a3122 }).def('ahsap', { tex: 'k_ahsap', tile: 1.5, color: 0x5b3c26 })
    .def('taszemin', { tex: 'k_moloz', tile: 2.6, color: 0xd8d0c0 }).def('kiremit', { tex: 'k_kiremit', tile: 2.2, color: 0x9a5a3e }).def('cam', { color: 0x1d2328, rough: .15, metal: .3 })
    .def('oyuk', { color: 0x16120f, rough: 1 }).def('yol', { tex: 'k_blok', tile: 3, color: 0x9d968a }).def('yaprak', { color: 0x34472a, rough: .95 }).def('govde', { color: 0x4b3a2a });
  K.box('yol', 52, .2, 52, 0, -.15, 0, 0);
  // yamaçta kademeli dizilmiş evler (sokak ortada)
  const H = [[-14, -12, .05, 9, 7, 2], [-3, -14, -.1, 8, 7, 2], [9, -12, .12, 10, 8, 2], [-15, 9, Math.PI + .05, 8, 7, 2], [0, 11, Math.PI - .08, 9, 7, 1], [13, 9, Math.PI + .1, 8, 8, 2]];
  let top = 0;
  for (const [x, z, ry, w, d, f] of H) top = Math.max(top, sHouse(K, x, z, ry, w, d, f, rnd));
  // bahçe duvarı ve ağaçlar
  for (let i = 0; i < 5; i++) treeRound(K, -22 + i * 11 + rnd() * 3, -1 + (rnd() - .5) * 2, 5 + rnd() * 2, 1.6);
  return { boxes: H.map(([x, z, ry, w, d]) => ({ x0: x - w / 2 - 1, x1: x + w / 2 + 1, z0: z - d / 2 - 1, z1: z + d / 2 + 1, h: 10 })), label: top + 2.5 };
};

B.fairy = (K, o, rnd) => {
  const THREE = K.THREE;
  K.def('siva', { tex: 'k_kirec', tile: 7, color: 0xf2eee6 }).def('tas', { tex: 'k_kesme', tile: 2.4, color: 0xd9d2c4 }).def('mavi', { color: 0x2f5aa8, rough: .35, metal: .15 })
    .def('altin', { color: 0xd6ae4c, rough: .3, metal: .9 }).def('oyuk', { color: 0x1b2230, rough: .3, metal: .2 }).def('su', { color: 0x2a6080, rough: .05, metal: .1, vc: false, shadow: false })
    .def('cim', { tex: 'k_cim', tile: 5 }).def('yaprak', { color: 0x34472a, rough: .95 }).def('govde', { color: 0x4b3a2a });
  K.box('cim', 52, .2, 52, 0, -.15, 0, 0);
  water(K, 40, 9, 0, 17, .08);
  const seg = K.lite ? 14 : 22;
  const tower = (x, z, r, h, rh) => {
    K.cyl('siva', r, r * 1.04, h, seg, x, 0, z);
    K.cyl('tas', r + .25, r + .25, .4, seg, x, h - .9, z);
    const m = Math.floor(Math.PI * 2 * r / 1.1); for (let k = 0; k < m; k++) { const a = k / m * Math.PI * 2; K.box('tas', .55, .6, .35, x + Math.cos(a) * (r + .1), h - .5, z + Math.sin(a) * (r + .1), -a + Math.PI / 2); }
    K.add('mavi', new THREE.ConeGeometry(r * 1.12, rh, seg, 1), { x, y: h + rh / 2 - .3, z, uv: 'box' });
    K.cyl('altin', .05, .09, 1.6, 6, x, h + rh - .4, z, { uv: 'box' }); K.add('altin', new THREE.SphereGeometry(.18, 8, 6), { x, y: h + rh + .9, z });
    for (let f = 1; f < h / 4; f++) { const a = Math.PI / 2; archOpen(K, 'oyuk', x + Math.cos(a) * (r + .02), f * 3.6, z + Math.sin(a) * (r + .02), 0, .55, 1.3, .08); }
    return h + rh + 1;
  };
  // ana blok
  K.box('siva', 16, 11, 10, 0, 0, -2, 0); K.box('tas', 16.4, .4, 10.4, 0, 10.6, -2, 0);
  for (let i = 0; i < 14; i++) K.box('tas', .6, .6, .35, -7.6 + i * 1.17, 11, 3.1, 0);
  K.add('mavi', new THREE.ConeGeometry(1, 1, 4, 1), { x: 0, y: 11 + 2.2, z: -2, ry: Math.PI / 4, sx: 10.5, sy: 4.4, sz: 6.5, uv: 'box' });
  for (let f = 0; f < 2; f++) for (let i = 0; i < 6; i++) archOpen(K, 'oyuk', -6.25 + i * 2.5, 2.2 + f * 4.2, 3.03, 0, .9, 2.2, .08);
  archOpen(K, 'oyuk', 0, 0, 3.05, 0, 2.6, 4.2, .1); archRing(K, 'tas', 0, 0, 3.12, 0, 2.6, 4.2, .35, .25);
  let top = 0;
  top = Math.max(top, tower(0, -4, 2.6, 20, 9));                      // ana ince kule
  for (const s of [-1, 1]) { top = Math.max(top, tower(s * 9, 3, 2.3, 14, 7)); top = Math.max(top, tower(s * 8.5, -7, 2, 16, 7.5)); top = Math.max(top, tower(s * 4.5, -6.5, 1.3, 18, 5.5)); }
  // köprü ve gölet
  K.box('tas', 3.4, .5, 9, 0, .1, 9, 0); for (const s of [-1, 1]) K.box('tas', .25, .8, 9, s * 1.6, .6, 9, 0);
  for (let i = 0; i < (K.lite ? 4 : 9); i++) { const a = rnd() * 6.28, r = 18 + rnd() * 5; treeCone(K, Math.cos(a) * r, Math.sin(a) * r, 6 + rnd() * 3, 1.3); }
  return { boxes: [{ x0: -12, x1: 12, z0: -10, z1: 6, h: 14 }], label: top + 1 };
};

B.horse = (K, o, rnd) => {
  const THREE = K.THREE;
  K.def('ahsap', { tex: 'k_ahsap', tile: 1.8, color: 0x7a5a3c }).def('koyu', { tex: 'k_ahsap', tile: 1.8, color: 0x4a3524 }).def('demir', { color: 0x2c2b29, metal: .6, rough: .5 })
    .def('oyuk', { color: 0x15110d, rough: 1 }).def('zemin', { tex: 'k_blok', tile: 3, color: 0xa79c86 }).def('yaprak', { color: 0x34472a, rough: .95 }).def('govde', { color: 0x4b3a2a });
  K.box('zemin', 30, .25, 24, 0, -.1, 0, 0);
  // tekerlekli platform
  K.box('koyu', 13, 1.2, 5.4, 0, 1, 0, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    K.add('koyu', new THREE.CylinderGeometry(1.1, 1.1, .5, K.lite ? 10 : 16), { x: sx * 4.6, y: 1.1, z: sz * 2.95, rx: Math.PI / 2, uv: 'box' });
    K.add('demir', new THREE.TorusGeometry(1.08, .07, 4, 16), { x: sx * 4.6, y: 1.1, z: sz * 3.2 });
  }
  // bacaklar (konik kare), gövde (pahlı kutu), boyun, baş
  const by = 2.2, legH = 6.2, bodyY = by + legH;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.add('ahsap', new THREE.CylinderGeometry(.42, .62, legH, 4, 1), { x: sx * 4.2, y: by + legH / 2, z: sz * 1.4, ry: Math.PI / 4, uv: 'box' });
  // gövde: 8 kenarlı uzun prizma (tahta kaplama)
  K.add('ahsap', new THREE.CylinderGeometry(2.3, 2.3, 11.5, 8, 1), { x: 0, y: bodyY + 2.1, z: 0, rz: Math.PI / 2, ry: 0, order: 'XYZ', sy: 1, uv: 'box', m: new THREE.Matrix4().makeScale(1, 1, .82) });
  // kaplama tahta çıtaları
  for (let i = 0; i < 9; i++) K.box('koyu', .12, 4.5, 3.9, -5.2 + i * 1.3, bodyY + .05, 0, 0);
  // pencere/lumboz (gövde yanında)
  for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) K.box('oyuk', .9, .9, .1, -2 + i * 2, bodyY + 2.4, sz * 1.95, 0);
  // boyun (öne eğik) ve baş
  K.add('ahsap', new THREE.CylinderGeometry(1.15, 1.7, 6.5, 6, 1), { x: 5.6, y: bodyY + 5, z: 0, rz: -.55, uv: 'box' });
  K.box('ahsap', 4.2, 2, 2, 8.2, bodyY + 7.2, 0, 0, { rz: -.35 });
  K.box('ahsap', 1.6, 1.6, 1.9, 6.6, bodyY + 7.9, 0, 0);
  for (const sz of [-1, 1]) { K.add('ahsap', new THREE.ConeGeometry(.3, 1.2, 4), { x: 6.4, y: bodyY + 10, z: sz * .55, uv: 'box' }); K.box('oyuk', .35, .35, .05, 8.2, bodyY + 8, sz * 1.0, 0); }
  // yele (çıtalar)
  for (let i = 0; i < 7; i++) K.box('koyu', .5, 1.2, .5, 4 + i * .55, bodyY + 4.8 + i * .55, 0, 0, { rz: -.55 });
  // kuyruk
  K.add('koyu', new THREE.CylinderGeometry(.25, .5, 4, 6), { x: -6.6, y: bodyY + 0.5, z: 0, rz: -.35, uv: 'box' });
  // merdiven (arka bacakta)
  K.box('koyu', .15, legH + 2, .15, -4.2, by, 2.4, 0); K.box('koyu', .15, legH + 2, .15, -4.2, by, 3.1, 0);
  for (let i = 0; i < 12; i++) K.box('koyu', .12, .1, .8, -4.2, by + .4 + i * .65, 2.75, 0);
  for (let i = 0; i < (K.lite ? 3 : 7); i++) { const a = rnd() * 6.28, r = 16 + rnd() * 6; treeRound(K, Math.cos(a) * r, Math.sin(a) * r * .9, 5 + rnd() * 3, 1.8 + rnd()); }
  return { boxes: [{ x0: -7, x1: 10, z0: -3.5, z1: 3.5, h: 20 }], label: bodyY + 11 };
};

// Tekne gövdesi: istasyonlarla kurulan, baş sivri / kıç yuvarlak gövde
function hull(K, key, L, B0, D, y0) {
  const THREE = K.THREE, NS = K.lite ? 18 : 30, NV = 6, pos = [], idx = [];
  const hw = t => { // t: -1 kıç .. +1 baş
    if (t > .35) return B0 / 2 * Math.cos((t - .35) / .65 * Math.PI / 2) ** .8;
    if (t < -.8) return B0 / 2 * Math.sqrt(Math.max(0, 1 - ((-.8 - t) / .2) ** 2)) * .95 + .02;
    return B0 / 2;
  };
  const sheer = t => .6 * t * t + (t > .6 ? (t - .6) * 1.2 : 0);
  for (let i = 0; i <= NS; i++) {
    const t = -1 + 2 * i / NS, x = t * L / 2, w = hw(t), top = D + sheer(t);
    for (let j = 0; j <= NV; j++) { const v = j / NV, y = y0 + v * (top - y0 + 0), ww = w * (.55 + .45 * Math.sqrt(v)); pos.push(x, y, ww); }
  }
  const row = NV + 1, side = (sgn) => {
    const off = pos.length / 3;
    for (let k = 0; k < (NS + 1) * row; k++) pos.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2] * sgn);
    for (let i = 0; i < NS; i++) for (let j = 0; j < NV; j++) { const a = off + i * row + j, b = a + row; if (sgn > 0) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b); }
  };
  const base = pos.length; side(1); side(-1);
  // güverte
  const off1 = (NS + 1) * row, off2 = off1 * 2;
  for (let i = 0; i < NS; i++) { const a = off1 + i * row + NV, b = off2 + i * row + NV, c = a + row, d = b + row; idx.push(a, c, b, b, c, d); }
  pos.splice(0, base * 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  K.add(key, g, { uv: 'box', grime: 0 });
}

B.ship = (K, o, rnd) => {
  const THREE = K.THREE;
  K.def('gövde', { color: 0x17191c, rough: .5, metal: .3 }).def('beyaz', { color: 0xe8e6df, rough: .55 }).def('kirmizi', { color: 0x7d1d18, rough: .6 })
    .def('baca', { color: 0x1a1a1a, rough: .5, metal: .2 }).def('sari', { color: 0xc9a64a, rough: .5 }).def('guverte', { tex: 'k_ahsap', tile: 1.6, color: 0x9a7a58 })
    .def('demir', { color: 0x2a2a2a, metal: .6, rough: .45 }).def('cam', { color: 0x10161c, rough: .1, metal: .4 }).def('su', { color: 0x1f4f63, rough: .06, metal: .1, vc: false, shadow: false })
    .def('rihtim', { tex: 'k_blok', tile: 3.5, color: 0x9a9488 }).def('bayrak', { color: 0xffffff, map: flagTex(THREE), side: 1, rough: .8, vc: false, shadow: false });
  // müzede: havuz içinde, rıhtım kenarı
  K.box('rihtim', 52, .5, 52, 0, -.5, 0, 0);
  K.box('su', 50, .1, 18, 0, -.05, 0, 0, { grime: 0 });
  const L = 46, B0 = 7.6, D = 4.2;
  hull(K, 'gövde', L, B0, D, -.6);
  hull(K, 'kirmizi', L * .995, B0 * 1.004, .25, -.6);
  // güverte tahtası
  K.box('guverte', L * .74, .1, B0 - .3, -1, D + .2, 0, 0);
  // küpeşte (beyaz şerit) ve vardavela
  for (const s of [-1, 1]) { K.box('beyaz', L * .72, .5, .12, -1, D + .25, s * (B0 / 2 - .05), 0); }
  // üst yapı: uzun güverte evi + kaptan köşkü
  K.box('beyaz', 20, 2.4, 5.4, -2, D + .3, 0, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) K.add('cam', new THREE.CircleGeometry(.28, 10), { x: -11 + i * 1.65, y: D + 1.6, z: s * 2.72, ry: s > 0 ? 0 : Math.PI, grime: 0 });
  K.box('beyaz', 21, .15, 6.4, -2, D + 2.7, 0, 0);
  K.box('beyaz', 5, 2.2, 4.6, 4.5, D + 2.85, 0, 0);
  for (let i = 0; i < 5; i++) K.box('cam', .7, .8, .05, 2.6 + i * .95, D + 3.9, 2.32, 0);
  K.box('cam', .05, .8, 3.6, 7.02, D + 3.9, 0, 0);
  K.box('beyaz', 6, .15, 5.4, 4.5, D + 5.05, 0, 0);
  // baca (siyah, sarı bant), hafif eğik
  K.cyl('baca', 1.05, 1.15, 8, 16, -2, D + 2.8, 0, { rz: .1, uv: 'box' });
  K.cyl('sari', 1.12, 1.12, 1.2, 16, -2.3, D + 7.6, 0, { rz: .1, uv: 'box' });
  // direkler ve armalar
  for (const [x, h] of [[13, 14], [-14, 12]]) { K.cyl('demir', .12, .18, h, 8, x, D, 0, { rz: .05, uv: 'box' }); K.box('demir', .1, .1, 4, x - .2, D + h * .7, 0, 0); }
  // halatlar (ince kutular)
  for (const [x, h] of [[13, 14], [-14, 12]]) for (const s of [-1, 1]) { const len = Math.hypot(h, B0 / 2); K.box('demir', .03, len, .03, x, D, s * B0 / 4, 0, { rx: s * Math.atan2(B0 / 2, h) }); }
  // filikalar
  for (const s of [-1, 1]) for (const x of [-8, 2]) { K.add('beyaz', new THREE.CapsuleGeometry(.6, 3, 2, 8), { x, y: D + 3.4, z: s * 2.6, rz: Math.PI / 2, uv: 'box' }); }
  // kıç bayrağı
  flag(K, -L / 2 + 1.5, D + 1.4, 0, 5);
  // çapa zinciri / ırgat
  K.cyl('demir', .4, .4, 1, 10, L / 2 - 6, D + .2, 0, { uv: 'box' });
  return { boxes: [{ x0: -L / 2 - 1, x1: L / 2 + 1, z0: -B0 / 2 - .5, z1: B0 / 2 + .5, h: D + 6 }], label: D + 15 };
};

B.bridge = (K, o, rnd) => {
  const THREE = K.THREE, n = Math.max(3, Math.min(8, o.n || 6));
  K.def('tas', { tex: 'k_blok', tile: 3.6, color: 0xa9a08e }).def('tas2', { tex: 'k_kesme', tile: 2.8, color: 0xb7ad99 }).def('su', { color: 0x3b5e57, rough: .08, metal: .1, vc: false, shadow: false })
    .def('toprak', { tex: 'k_toprak', tile: 7 }).def('yaprak', { color: 0x34472a, rough: .95 }).def('govde', { color: 0x4b3a2a }).def('oyuk', { color: 0x15110d, rough: 1 });
  K.box('toprak', 52, .3, 52, 0, -.3, 0, 0);
  water(K, 52, 8, 0, 6, .02);
  // köprü 52 m boyunca x ekseninde: n kemer
  const Lb = 51, pw = 2.2, span = (Lb - (n + 1) * pw) / n, r = span / 2, sp = 3.6, deckY = sp + r + 2.2, Wd = 9.5;
  const shp = new THREE.Shape(); shp.moveTo(-Lb / 2, -.4); shp.lineTo(Lb / 2, -.4); shp.lineTo(Lb / 2, deckY); shp.lineTo(-Lb / 2, deckY); shp.closePath();
  for (let i = 0; i < n; i++) {
    const cx = -Lb / 2 + pw + r + i * (span + pw), h = new THREE.Path();
    h.moveTo(cx - r, -.4); h.lineTo(cx - r, sp); h.absarc(cx, sp, r, Math.PI, 0, true); h.lineTo(cx + r, -.4); h.closePath();
    shp.holes.push(h);
  }
  K.add('tas', new THREE.ExtrudeGeometry(shp, { depth: Wd, bevelEnabled: false, curveSegments: K.lite ? 6 : 12 }), { z: -Wd / 2, uv: 'box', base: 0 });
  // kemer tonozu içi (alt yüz) ve kemer taşı halkaları
  for (let i = 0; i < n; i++) {
    const cx = -Lb / 2 + pw + r + i * (span + pw);
    for (const s of [-1, 1]) K.add('tas2', new THREE.TorusGeometry(r + .35, .38, 4, K.lite ? 10 : 18, Math.PI), { x: cx, y: sp, z: s * (Wd / 2 + .12), sz: .6 });
  }
  // ayak mahmuzları (akıntıya karşı sivri, karşı yüzde yarım daire)
  for (let i = 0; i <= n; i++) {
    const x = -Lb / 2 + pw / 2 + i * (span + pw); if (i === 0 || i === n) continue;
    K.add('tas', new THREE.CylinderGeometry(0, pw * .78, sp + r * .6, 4, 1), { x, y: (sp + r * .6) / 2 - .3, z: Wd / 2 + .6, ry: Math.PI / 4, sz: 1.2, uv: 'box' });
    K.cyl('tas', pw / 2 + .1, pw / 2 + .1, sp + r * .4, 10, x, -.3, -Wd / 2, { ts: Math.PI / 2, tl: Math.PI, uv: 'box' });
    // mahmuz üstü taş başlık
    K.add('tas2', new THREE.ConeGeometry(pw * .78, 1.8, 4), { x, y: sp + r * .6 - .3 + .9, z: Wd / 2 + .6, ry: Math.PI / 4, sz: 1.2, uv: 'box' });
    // yükü hafifleten küçük pencere (spandrel)
    for (const s of [-1, 1]) archOpen(K, 'oyuk', x, sp + r + .2, s * (Wd / 2 + .02), s > 0 ? 0 : Math.PI, .9, 1.6, .08);
  }
  // korniş + korkuluk (parapet)
  K.box('tas2', Lb + .4, .45, Wd + .6, 0, deckY - .2, 0, 0);
  for (const s of [-1, 1]) K.box('tas', Lb, 1.1, .55, 0, deckY + .25, s * (Wd / 2 - .27), 0);
  // köprü başı: anıtsal kemer (zafer takı) kalıntısı ve apsis
  K.box('tas', 4, 9, Wd + 1, -Lb / 2 + 1.5, deckY, 0, 0, { base: deckY });
  archOpen(K, 'oyuk', -Lb / 2 + 3.52, deckY, 0, Math.PI / 2, 3.6, 6, .1);
  for (let i = 0; i < (K.lite ? 4 : 8); i++) treeRound(K, (rnd() - .5) * 48, -12 - rnd() * 10, 5 + rnd() * 3, 1.6 + rnd());
  const boxes = [];
  for (let i = 0; i <= n; i++) { const x = -Lb / 2 + pw / 2 + i * (span + pw); boxes.push({ x0: x - pw / 2 - .6, x1: x + pw / 2 + .6, z0: -Wd / 2 - 1, z1: Wd / 2 + 2, h: deckY }); }
  return { boxes, label: deckY + 9 + 2 };
};

export function build(THREE, tip, o = {}, opt = {}) {
  o = o || {}; opt = opt || {};
  const f = B[tip] || B.castle;
  const rnd = mulberry(hashStr(tip + JSON.stringify(o)));
  const K = Kit(THREE, opt); K.rnd = rnd;
  // ortak yeşillik malzemeleri her tipte tanımlı olabilir; tanımsızsa ağaç çağrılmaz
  const r = f(K, o, rnd);
  const g = K.finish(); g.name = 'simge-' + tip;
  return { g, boxes: r.boxes, label: r.label };
}
