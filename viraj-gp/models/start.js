// Viraj GP · MODEL: start ışıkları köprüsü (gantry)
// SÖZLEŞME (değiştirme): orijin start çizgisinde, pist ortasında, zeminde (y=0).
//  Yerel +Z = yarış yönü (araçlar +Z'ye gider), X pist boyunca enine. Pist yarı genişliği halfW (7.5 m).
//  Ayaklar pist dışında (|x| > halfW + 1.5). Işıklar -Z'ye (ızgaradaki araçlara) bakar, yükseklik ~5.5–7 m.
//  buildGantry(halfW) → { group, setLights(n) }  n = 0…5 yanan kırmızı sütun sayısı (0 = hepsi sönük).
//  setLights yalnızca olay olunca çağrılır (her karede değil): köşe renkleri bir kez güncellenir.
//
// Yapı: iki kare kafes kule (çizgili beton kaide + taban plakası ve ankraj cıvataları) + üstte dikdörtgen kafes kiriş
//  (Warren örgü, ek levhaları, kule bağlantısında köşebent levhaları). Kule ekseni |x| = halfW + 4: pit tarafında pit
//  duvarının (halfW + 3.2) hemen arkasına, öbür yanda çimin üstüne basar; kirişin açıklığı ~24 m.
//  Kirişin altında asılı ışık ünitesi: çerçeveli arka pano + 5 sütun kutusu × 4 kırmızı lamba (çerçeve, siperlik, LED cam).
//  Kirişin üstünde ızgara yürüme yolu (arkada sarı korkuluk), ortada iki yüzlü "VİRAJ GP" levhası, +X ucunda öne taşan
//  kamera platformu (korkuluk, çizgili etek levhası, tripodda TV kamerası). Kirişin önünde -X yanında büyük saat/hava ekranı
//  (gerçek saati gösterir, dakikada bir yeniden çizilir). +X kulesinin dış yüzünde kafesli bakım merdiveni,
//  arkasında elektrik dolabı; kablo kanalı dolaptan kule boyunca çıkar, kirişin arkasından ışık ünitesine ve ekrana gider.
//  Sahte ortam gölgesi köşe renklerinde (alta bakan yüzler ve zemine yakın kısımlar koyu).
// Çizim: 4 (yapı · aydınlatılan doku atlası · ışıklı doku atlası (levha, ekran, lamba camları) · ışıma). Hepsi sisli.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---- renkler ----
const C_STEEL = '#5a626c';   // boyalı çelik kafes
const C_PLATE = '#434951';   // bağlantı levhaları
const C_BOLT = '#2b2f35';    // cıvatalar
const C_POD = '#141619';     // lamba kutuları
const C_BOARD = '#1c1f24';   // ışık ünitesi arka panosu
const C_FRAME = '#868c94';   // pano çerçevesi
const C_RIM = '#3b3f46';     // lamba çerçevesi
const C_COVER = '#30343b';   // servis kapakları
const C_CONC = '#b2afa6';    // beton kaide
const C_DECK = '#5f666e';    // ızgara yürüme yolu
const C_RAIL = '#c8a42c';    // korkuluk (iş güvenliği sarısı)
const C_TRAY = '#8e959c';    // galvaniz kablo kanalı
const C_CABLE = '#1b1c20';   // kablo
const C_CAB = '#bfc4ca';     // elektrik dolabı
const C_CAM = '#2a2d32';     // TV kamerası

// lamba renkleri (doğrusal uzay; ton eşleme kapalı → canlı kırmızı)
const LIT = [1.0, 0.03, 0.014];
const OFF = [0.07, 0.011, 0.011];

// ---- yardımcılar ----
const _c = new THREE.Color();
// köşe rengi + sahte ortam gölgesi: alta bakan yüz koyu, üste bakan açık; gr > 0 ise zemine yaklaştıkça koyulaşır
function paint(g, hex, gr = 0, k = 1) {
  _c.set(hex);
  const p = g.attributes.position, n = g.attributes.normal, cnt = p.count, a = new Float32Array(cnt * 3);
  for (let i = 0; i < cnt; i++) {
    const ny = n.getY(i);
    let f = ny < -0.55 ? 0.7 : ny > 0.55 ? 1.05 : 0.9 + 0.08 * ny;
    if (gr) f *= 1 - gr * Math.exp(-p.getY(i) / 0.9);
    f *= k;
    a[i * 3] = _c.r * f; a[i * 3 + 1] = _c.g * f; a[i * 3 + 2] = _c.b * f;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
// a→b arasında boru (seg = 4 → kare profil)
function rod(a, b, r, seg = 4, closed = false) {
  const d = V(b.x - a.x, b.y - a.y, b.z - a.z), L = d.length();
  const g = new THREE.CylinderGeometry(r, r, L, seg, 1, !closed, seg === 4 ? Math.PI / 4 : 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}
function box(w, h, d, x, y, z) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }
// iki köşe arasında kutu (eksenlere paralel)
function span(x0, y0, z0, x1, y1, z1) { return box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); }
// yüzleri ters çevir (siperliğin iç yüzü)
function flip(g) {
  const ix = g.index.array;
  for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  const n = g.attributes.normal.array;
  for (let i = 0; i < n.length; i++) n[i] = -n[i];
  return g;
}
// düzlem: yön 'f' (-Z'ye bakar), 'b' (+Z), 'r' (+X), 'l' (-X)
function face(w, h, dir, x, y, z) {
  const g = new THREE.PlaneGeometry(w, h);
  if (dir === 'f') g.rotateY(Math.PI); else if (dir === 'r') g.rotateY(Math.PI / 2); else if (dir === 'l') g.rotateY(-Math.PI / 2);
  g.translate(x, y, z);
  return g;
}

// ---- doku atlası (1024 × 512): levha, ekran, uyarı şeridi, levhacıklar, lamba camı ----
const AW = 1024, AH = 512;
const R = {
  sign: [0, 0, 1024, 160],
  screen: [0, 168, 640, 360],
  stripe: [648, 168, 1024, 232],
  volt: [648, 240, 768, 360],
  id1: [776, 240, 832, 360],
  id2: [840, 240, 896, 360],
  note: [904, 240, 1024, 360],
  lens: [0, 376, 128, 504],
};
// düzlemin 0..1 uv'sini atlas bölgesine taşı (fu: bölgenin ne kadarı, şerit tekrarı için)
function uvMap(g, r, fu = 1, fv = 1) {
  const uv = g.attributes.uv, w = r[2] - r[0], h = r[3] - r[1];
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i) * fu, v = uv.getY(i) * fv;
    uv.setXY(i, (r[0] + u * w) / AW, 1 - (r[3] - v * h) / AH);
  }
  return g;
}
const FONT = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif';
function clip(x, r) { x.save(); x.beginPath(); x.rect(r[0], r[1], r[2] - r[0], r[3] - r[1]); x.clip(); }

// levha: koyu zemin, eğik "VİRAJ GP", uçlarda damalı şerit, altta kırmızı çizgi
function drawSign(x) {
  const r = R.sign, ox = r[0], oy = r[1], w = r[2] - r[0], h = r[3] - r[1];
  clip(x, r);
  x.fillStyle = '#15181e'; x.fillRect(ox, oy, w, h);
  const cs = h / 4.4;
  for (const side of [0, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
    x.fillStyle = (i + j) % 2 ? '#15181e' : '#e9ecef';
    const px = side ? w - 22 - (i + 1) * cs : 22 + i * cs;
    x.fillRect(ox + px, oy + (h - 9 - 4 * cs) / 2 + j * cs, cs, cs);
  }
  x.fillStyle = '#e1251b'; x.fillRect(ox, oy + h - 9, w, 9);
  x.font = `700 ${Math.round(h * 0.86)}px ${FONT}`;
  x.textBaseline = 'middle';
  if ('letterSpacing' in x) x.letterSpacing = `${Math.round(h * 0.03)}px`;
  const a = 'VİRAJ', b = 'GP', gap = h * 0.22;
  const wa = x.measureText(a).width, wb = x.measureText(b).width, tw = wa + gap + wb;
  const sk = -0.18, cy = oy + h * 0.5;
  x.setTransform(1, 0, sk, 1, -sk * cy, 0); // eğik yazı
  const x0 = ox + (w - tw) / 2;
  x.fillStyle = '#f4f5f7'; x.fillText(a, x0, cy);
  x.fillStyle = '#ff3d2e'; x.fillText(b, x0 + wa + gap, cy);
  x.setTransform(1, 0, 0, 1, 0, 0);
  if ('letterSpacing' in x) x.letterSpacing = '0px';
  x.restore();
}
// saat/hava ekranı: LED görünüşü (ince nokta ızgarası)
const pad2 = (v) => String(v).padStart(2, '0');
function drawScreen(x, d) {
  const r = R.screen, ox = r[0], oy = r[1], w = r[2] - r[0], h = r[3] - r[1];
  clip(x, r);
  x.fillStyle = '#060709'; x.fillRect(ox, oy, w, h);
  x.textBaseline = 'alphabetic';
  x.fillStyle = '#ffb21e'; x.font = `600 30px ${FONT}`;
  x.fillText('SAAT', ox + 30, oy + 44);
  x.fillStyle = '#f1f3f5'; x.font = `700 132px ${FONT}`;
  x.fillText(`${pad2(d.getHours())}:${pad2(d.getMinutes())}`, ox + 26, oy + 170);
  x.fillStyle = '#23262c'; x.fillRect(ox + 356, oy + 24, 4, h - 48);
  const row = (lbl, val, y) => {
    x.fillStyle = '#ffb21e'; x.font = `600 30px ${FONT}`; x.textAlign = 'left'; x.fillText(lbl, ox + 384, y);
    x.fillStyle = '#f1f3f5'; x.font = `700 70px ${FONT}`; x.textAlign = 'right'; x.fillText(val, ox + w - 28, y + 4);
    x.textAlign = 'left';
  };
  row('PİST', '31°C', oy + 88);
  row('HAVA', '24°C', oy + 166);
  x.fillStyle = 'rgba(0,0,0,0.42)';
  for (let yy = 0; yy < h; yy += 4) x.fillRect(ox, oy + yy, w, 1);
  for (let xx = 0; xx < w; xx += 4) x.fillRect(ox + xx, oy, 1, h);
  x.restore();
}
function drawStatic(x) {
  // uyarı şeridi (sarı-siyah, 45°)
  let r = R.stripe;
  clip(x, r);
  x.fillStyle = '#e8b81c'; x.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
  x.fillStyle = '#17181b';
  const h = r[3] - r[1];
  for (let k = r[0] - h; k < r[2]; k += 32) {
    x.beginPath(); x.moveTo(k, r[3]); x.lineTo(k + 16, r[3]); x.lineTo(k + 16 + h, r[1]); x.lineTo(k + h, r[1]); x.closePath(); x.fill();
  }
  x.restore();
  // yüksek gerilim levhası
  r = R.volt; clip(x, r);
  x.fillStyle = '#e4e2da'; x.fillRect(r[0], r[1], 120, 120);
  x.fillStyle = '#17181b';
  x.beginPath(); x.moveTo(r[0] + 60, r[1] + 10); x.lineTo(r[0] + 112, r[1] + 102); x.lineTo(r[0] + 8, r[1] + 102); x.closePath(); x.fill();
  x.fillStyle = '#f0c11a';
  x.beginPath(); x.moveTo(r[0] + 60, r[1] + 22); x.lineTo(r[0] + 101, r[1] + 95); x.lineTo(r[0] + 19, r[1] + 95); x.closePath(); x.fill();
  x.fillStyle = '#17181b';
  x.beginPath(); x.moveTo(r[0] + 64, r[1] + 40); x.lineTo(r[0] + 50, r[1] + 68); x.lineTo(r[0] + 60, r[1] + 68); x.lineTo(r[0] + 54, r[1] + 90);
  x.lineTo(r[0] + 72, r[1] + 60); x.lineTo(r[0] + 62, r[1] + 60); x.lineTo(r[0] + 70, r[1] + 40); x.closePath(); x.fill();
  x.restore();
  // kule kimlik levhaları
  for (const [key, t] of [['id1', 'K1'], ['id2', 'K2']]) {
    r = R[key]; clip(x, r);
    x.fillStyle = '#1d3d6e'; x.fillRect(r[0], r[1], 56, 120);
    x.strokeStyle = '#e8eaee'; x.lineWidth = 3; x.strokeRect(r[0] + 5, r[1] + 5, 46, 110);
    x.fillStyle = '#f2f4f6'; x.font = `700 38px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(t, r[0] + 28, r[1] + 60); x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.restore();
  }
  // "DİKKAT" levhası (merdiven kapısı)
  r = R.note; clip(x, r);
  x.fillStyle = '#eceae4'; x.fillRect(r[0], r[1], 120, 120);
  x.fillStyle = '#c9261d'; x.fillRect(r[0], r[1], 120, 34);
  x.fillStyle = '#ffffff'; x.font = `700 26px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('DİKKAT', r[0] + 60, r[1] + 18);
  x.fillStyle = '#2a2c30'; x.font = `600 17px ${FONT}`;
  x.fillText('YETKİSİZ', r[0] + 60, r[1] + 56); x.fillText('KİŞİLER', r[0] + 60, r[1] + 78); x.fillText('GİREMEZ', r[0] + 60, r[1] + 100);
  x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  x.restore();
  // lamba camı: LED nokta dizisi (köşe rengiyle çarpılır: sönükken koyu bordo, yanınca kırmızı)
  r = R.lens; clip(x, r);
  const cx = r[0] + 64, cy = r[1] + 64;
  x.fillStyle = '#000'; x.fillRect(r[0], r[1], 128, 128);
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, 64);
  g.addColorStop(0, '#7a7a7a'); g.addColorStop(1, '#474747');
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 64, 0, Math.PI * 2); x.fill();
  const st = 11;
  for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
    const px = cx + (i + (j & 1) * 0.5) * st, py = cy + j * st * 0.87, rr = Math.hypot(px - cx, py - cy);
    if (rr > 58) continue;
    const k = 1 - (rr / 64) * 0.3;
    x.fillStyle = `rgb(${255 * k | 0},${255 * k | 0},${255 * k | 0})`;
    x.beginPath(); x.arc(px, py, 4.2, 0, Math.PI * 2); x.fill();
  }
  x.fillStyle = 'rgba(255,255,255,0.5)';
  x.beginPath(); x.ellipse(cx - 18, cy - 34, 20, 7, -0.5, 0, Math.PI * 2); x.fill();
  x.restore();
}
function makeAtlas() {
  const c = document.createElement('canvas'); c.width = AW; c.height = AH;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, AW, AH);
  let min = -1;
  const draw = () => { drawSign(x); drawStatic(x); const d = new Date(); min = d.getMinutes(); drawScreen(x, d); };
  draw();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  // oyunun yazı tipi yüklenince yeniden çiz (önizlemede @font-face yok → dosyadan yükle)
  if (typeof document !== 'undefined' && document.fonts && typeof FontFace !== 'undefined') {
    const redraw = () => { draw(); t.needsUpdate = true; };
    document.fonts.load(`700 100px ${FONT}`, 'VİRAJ GP').then((f) => {
      if (f.length) return redraw();
      const base = new URL('../fonts/', import.meta.url).href;
      const faces = [
        new FontFace('Barlow Condensed', `url(${base}barlow-condensed-latin-700-normal.woff2)`, { weight: '700', unicodeRange: 'U+0000-00FF,U+2000-206F,U+20AC' }),
        new FontFace('Barlow Condensed', `url(${base}barlow-condensed-latin-ext-700-normal.woff2)`, { weight: '700', unicodeRange: 'U+0100-02AF,U+1E00-1EFF' }),
      ];
      return Promise.all(faces.map((ff) => ff.load())).then((l) => { l.forEach((ff) => document.fonts.add(ff)); redraw(); });
    }).catch(() => {});
  }
  // ekran saati: yalnızca dakika değişince yeniden çizilir (ekran görünürken)
  const tick = () => { const d = new Date(); if (d.getMinutes() !== min) { min = d.getMinutes(); drawScreen(x, d); t.needsUpdate = true; } };
  return { tex: t, tick };
}
// ışıma: sıcak çekirdek → kırmızı hale → saydam
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,170,150,1)');
  g.addColorStop(0.1, 'rgba(255,70,50,0.9)');
  g.addColorStop(0.25, 'rgba(255,30,20,0.4)');
  g.addColorStop(0.5, 'rgba(255,15,8,0.1)');
  g.addColorStop(1, 'rgba(255,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---- kafes parçaları ----
// X boyunca dikdörtgen kafes kiriş: 4 başlık borusu, düğümlerde dikme + enine çubuk, panellerde çapraz (Warren, simetrik)
function trussBeam(out, x0, x1, y0, h, zd, n, rc, rb) {
  const ys = [y0, y0 + h], zs = [-zd, zd], dx = (x1 - x0) / n;
  for (const y of ys) for (const z of zs) out.push(rod(V(x0, y, z), V(x1, y, z), rc, 8, true));
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * dx;
    for (const z of zs) out.push(rod(V(x, y0, z), V(x, y0 + h, z), rb));
    for (const y of ys) out.push(rod(V(x, y, -zd), V(x, y, zd), rb));
  }
  for (let i = 0; i < n; i++) {
    const xa = x0 + i * dx, xb = xa + dx, up = (i < n / 2) === (i % 2 === 0);
    for (const z of zs) out.push(up ? rod(V(xa, y0, z), V(xb, y0 + h, z), rb) : rod(V(xa, y0 + h, z), V(xb, y0, z), rb));
    for (const y of ys) out.push(up ? rod(V(xa, y, -zd), V(xb, y, zd), rb) : rod(V(xa, y, zd), V(xb, y, -zd), rb));
  }
}
// dikey kare kafes kule (merkez cx, kenar yarısı a); düğüm yükseklikleri döner
function trussTower(out, cx, a, y0, y1, n, rc, rb) {
  const cs = [[-a, -a], [a, -a], [a, a], [-a, a]], dy = (y1 - y0) / n, lv = [];
  for (const [px, pz] of cs) out.push(rod(V(cx + px, y0, pz), V(cx + px, y1, pz), rc, 8, true));
  for (let i = 0; i <= n; i++) {
    const y = y0 + i * dy; lv.push(y);
    for (let k = 0; k < 4; k++) { const p = cs[k], q = cs[(k + 1) % 4]; out.push(rod(V(cx + p[0], y, p[1]), V(cx + q[0], y, q[1]), rb)); }
  }
  for (let i = 0; i < n; i++) {
    const ya = y0 + i * dy, yb = ya + dy;
    for (let k = 0; k < 4; k++) {
      const p = cs[k], q = cs[(k + 1) % 4], s = (i + k) % 2 === 0;
      out.push(s ? rod(V(cx + p[0], ya, p[1]), V(cx + q[0], yb, q[1]), rb) : rod(V(cx + q[0], ya, q[1]), V(cx + p[0], yb, p[1]), rb));
    }
  }
  return lv;
}

export function buildGantry(halfW = 7.5) {
  const grp = new THREE.Group();
  grp.name = 'startKoprusu';

  // ---- ölçüler ----
  const X0 = halfW + 4.1;              // kule ekseni (|x| = 11.6 m; pit duvarı halfW + 3.2'nin arkası)
  const TA = 0.42;                     // kule kesit yarısı (0.84 × 0.84 m)
  const PH = 1.0;                      // beton kaide yüksekliği
  const BY = 7.5, BH = 1.2, BZ = 0.45; // kiriş alt başlığı, yüksekliği, derinlik yarısı
  const RC = 0.075, RB = 0.034;        // başlık / örgü boru yarıçapı
  const BX = X0 + TA + 0.13;           // kiriş uçları
  const DY = BY + BH + RC + 0.05;      // yürüme yolu üst yüzü
  const TY0 = PH + 0.04, TY1 = BY - RC - 0.06; // kule boyu (taban plakasından başlık plakasına)

  const S = [];                         // yapı (köşe renkli tek Lambert)
  const L = [];                         // aydınlatılan atlas parçaları (uyarı şeritleri, levhacıklar)
  const add = (g, hex, gr, k) => S.push(paint(g, hex, gr, k));

  // ---- kafes: kiriş + iki kule ----
  const tr = [];
  trussBeam(tr, -BX, BX, BY, BH, BZ, 18, RC, RB);
  tr.forEach((g) => add(g, C_STEEL));
  let lv = [];
  for (const sg of [-1, 1]) {
    const tw = [];
    lv = trussTower(tw, sg * X0, TA, TY0, TY1, 8, RC, RB);
    tw.forEach((g) => add(g, C_STEEL, 0.25));
  }
  for (const sg of [-1, 1]) {
    const cx = sg * X0;
    add(box(0.04, BH + 0.17, BZ * 2 + 0.17, sg * (BX + 0.02), BY + BH / 2, 0), C_PLATE);       // kiriş uç levhası
    add(box(TA * 2 + 0.24, 0.06, TA * 2 + 0.24, cx, TY1 + 0.03, 0), C_PLATE);                  // kule başlık plakası
    for (const z of [-1, 1]) add(box(TA * 2 + 0.5, 0.78, 0.024, cx, BY + 0.02, z * (BZ + RC + 0.016)), C_PLATE); // köşebent levhaları
    add(box(TA * 2 + 0.28, 0.05, TA * 2 + 0.28, cx, PH + 0.025, 0), C_PLATE, 0.2);             // taban plakası
    for (const [bx, bz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      add(box(0.07, 0.06, 0.07, cx + bx * (TA + 0.1), PH + 0.08, bz * (TA + 0.1)), C_BOLT);    // ankraj somunları
    }
    // beton kaide (üst bandı uyarı şeritli) + kimlik levhası
    const KW = 1.2, KD = 1.5;
    add(box(KW, PH, KD, cx, PH / 2, 0), C_CONC, 0.35);
    const sv = 0.28, sy = PH - 0.04 - sv / 2, e = 0.006;
    L.push(uvMap(face(KW, sv, 'f', cx, sy, -KD / 2 - e), R.stripe, KW / 1.6));
    L.push(uvMap(face(KW, sv, 'b', cx, sy, KD / 2 + e), R.stripe, KW / 1.6));
    L.push(uvMap(face(KD, sv, 'r', cx + KW / 2 + e, sy, 0), R.stripe, KD / 1.6));
    L.push(uvMap(face(KD, sv, 'l', cx - KW / 2 - e, sy, 0), R.stripe, KD / 1.6));
    L.push(uvMap(face(0.2, 0.43, 'f', cx, 0.42, -KD / 2 - e), sg > 0 ? R.id1 : R.id2));
  }
  // kiriş ek levhaları (montaj birleşimleri)
  for (const ex of [-4.05, 4.05]) for (const y of [BY, BY + BH]) for (const z of [-BZ, BZ]) add(box(0.2, 0.2, 0.2, ex, y, z), C_PLATE);

  // ---- ışık ünitesi (kirişin altında, ortada) ----
  const NC = 5, PITCH = 1.1, PODW = 0.66, PD = 0.3;
  const P0 = 5.3, P1 = 7.06;                    // sütun kutusu alt/üst
  const PW = (NC - 1) * PITCH + PODW + 0.52;    // arka pano eni (≈5.6 m)
  const B0 = 5.18, B1 = 7.18;
  add(box(PW, B1 - B0, 0.08, 0, (B0 + B1) / 2, 0.04), C_BOARD);
  // çerçeve
  add(box(PW + 0.08, 0.08, 0.1, 0, B1 + 0.01, 0.03), C_FRAME);
  add(box(PW + 0.08, 0.08, 0.1, 0, B0 - 0.01, 0.03), C_FRAME);
  for (const s of [-1, 1]) add(box(0.08, B1 - B0 - 0.1, 0.1, s * (PW / 2 + 0.0), (B0 + B1) / 2, 0.03), C_FRAME);
  // askılar: alt başlıklara kelepçe + pano üstüne inen lama
  for (const hx of [-2.15, -0.75, 0.75, 2.15]) {
    add(box(0.12, 0.07, BZ * 2 + 0.18, hx, BY - RC - 0.035, 0), C_PLATE);
    add(box(0.08, BY - RC - 0.07 - (B1 + 0.05), 0.06, hx, (BY - RC - 0.07 + B1 + 0.05) / 2, 0.04), C_PLATE);
  }
  const colX = (i) => (2 - i) * PITCH; // 1. sütun sürücülerin solunda (+X), sırayla sağa
  const lampY = [6.81, 6.39, 5.97, 5.55];
  const LR = 0.16;
  const U = [], uCol = [];  // ışıklı atlas parçaları; uCol: [ilk köşe, köşe sayısı, sütun] (lambalar)
  const glow = [], glowCol = [];
  const pushU = (g, c) => { U.push(g); uCol.push(g, c); };
  for (let i = 0; i < NC; i++) {
    const cx = colX(i);
    add(box(PODW, P1 - P0, PD, cx, (P0 + P1) / 2, -PD / 2), C_POD);
    add(box(PODW + 0.08, 0.03, PD + 0.12, cx, P1 + 0.015, -PD / 2 - 0.05), C_POD, 0, 1.3);   // yağmur siperi
    add(box(PODW - 0.1, 1.5, 0.03, cx, (B0 + B1) / 2, 0.095), C_COVER);                     // arkada servis kapağı
    for (const ly of lampY) {
      const rim = new THREE.RingGeometry(LR, LR + 0.035, 10); rim.rotateY(Math.PI); rim.translate(cx, ly, -PD - 0.002);
      add(rim, C_RIM);
      // siperlik: üst yarım boru (dış + iç yüz)
      for (const inner of [0, 1]) {
        const rr = LR + 0.04 - inner * 0.008;
        const v = new THREE.CylinderGeometry(rr, rr, 0.2, 6, 1, true, Math.PI / 2 - 0.3, Math.PI + 0.6);
        if (inner) flip(v);
        v.rotateX(Math.PI / 2); v.translate(cx, ly, -PD - 0.1);
        add(v, C_POD, 0, inner ? 0.8 : 1.25);
      }
      const l = new THREE.CircleGeometry(LR, 12); l.rotateY(Math.PI); l.translate(cx, ly, -PD - 0.004);
      pushU(uvMap(l, R.lens), i);
      const gq = new THREE.PlaneGeometry(1.0, 1.0); gq.rotateY(Math.PI); gq.translate(cx, ly, -PD - 0.03);
      glow.push(gq); glowCol.push(i, gq.attributes.position.count);
    }
  }

  // ---- yürüme yolu (kirişin üstünde) + arka korkuluk ----
  add(box(BX * 2, 0.05, BZ * 2 + 0.14, 0, DY - 0.025, 0), C_DECK);
  {
    const rz = BZ + 0.07, n = 12;
    for (let k = 0; k <= n; k++) add(box(0.05, 1.05, 0.05, -BX + 0.05 + (k * (BX * 2 - 0.1)) / n, DY + 0.525, rz), C_RAIL);
    add(box(BX * 2, 0.05, 0.05, 0, DY + 1.05, rz), C_RAIL);
    add(box(BX * 2, 0.04, 0.04, 0, DY + 0.53, rz), C_RAIL);
    add(box(BX * 2, 0.12, 0.02, 0, DY + 0.06, rz), C_RAIL, 0, 0.9);
    add(box(BX * 2, 0.1, 0.02, 0, DY + 0.05, -BZ - 0.07), C_PLATE); // ön etek levhası
  }

  // ---- "VİRAJ GP" levhası (yürüme yolunun üstünde, iki yüzlü) ----
  const SW = 8.0, SH = 1.25, SB = DY + 0.24, SY = SB + SH / 2;
  add(box(SW + 0.16, SH + 0.16, 0.14, 0, SY, 0), C_POD);
  for (const sx of [-2.9, 0, 2.9]) add(box(0.1, SB - 0.08 - DY, 0.1, sx, (DY + SB - 0.08) / 2, 0), C_PLATE);
  pushU(uvMap(face(SW, SH, 'f', 0, SY, -0.072), R.sign), -1);
  pushU(uvMap(face(SW, SH, 'b', 0, SY, 0.072), R.sign), -2);

  // ---- saat/hava ekranı (kirişin önünde, -X yanında) ----
  {
    const ex = -(X0 - TA - 2.9), ew = 5.2, eh = 1.46, ey = BY + BH / 2 - 0.02, ez = -BZ - RC - 0.11;
    add(box(ew + 0.14, eh + 0.14, 0.18, ex, ey, ez), C_POD);
    add(box(ew + 0.3, 0.035, 0.32, ex, ey + eh / 2 + 0.09, ez - 0.07), C_PLATE, 0, 1.2); // üst siperlik
    for (const k of [-1, 1]) for (const y of [BY, BY + BH]) add(box(0.12, 0.12, 0.08, ex + k * 1.8, y, -BZ - RC + 0.01), C_PLATE);
    pushU(uvMap(face(ew, eh, 'f', ex, ey, ez - 0.092), R.screen), -3);
  }

  // ---- kamera platformu (+X ucunda, öne taşar) ----
  {
    const cx = BX - 2.6, w = 2.0, z0 = -BZ - 0.05, z1 = -BZ - 1.2, zc = (z0 + z1) / 2;
    add(box(w, 0.05, z0 - z1, cx, DY - 0.025, zc), C_DECK);
    for (const k of [-1, 1]) add(rod(V(cx + k * 0.8, BY, -BZ), V(cx + k * 0.8, DY - 0.05, z1 + 0.08), 0.03, 4), C_STEEL);
    const fx = [cx - w / 2 + 0.03, cx, cx + w / 2 - 0.03];
    for (const x of fx) add(box(0.05, 1.05, 0.05, x, DY + 0.525, z1 + 0.03), C_RAIL);
    for (const x of [fx[0], fx[2]]) {
      add(box(0.05, 1.05, 0.05, x, DY + 0.525, z0 - 0.03), C_RAIL);
      add(box(0.05, 0.05, z0 - z1, x, DY + 1.05, zc), C_RAIL);
      add(box(0.04, 0.04, z0 - z1, x, DY + 0.53, zc), C_RAIL);
    }
    add(box(w, 0.05, 0.05, cx, DY + 1.05, z1 + 0.03), C_RAIL);
    add(box(w, 0.04, 0.04, cx, DY + 0.53, z1 + 0.03), C_RAIL);
    add(box(w, 0.14, 0.02, cx, DY + 0.07, z1 + 0.01), C_PLATE);
    L.push(uvMap(face(w, 0.14, 'f', cx, DY + 0.07, z1 - 0.002), R.stripe, 1, 0.41));
    // tripodda TV kamerası (ızgaraya, hafif aşağı bakar)
    const hx = cx + 0.15, hz = zc + 0.05, hy = DY + 1.22;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.5;
      add(rod(V(hx, hy, hz), V(hx + Math.cos(a) * 0.42, DY, hz + Math.sin(a) * 0.42), 0.018, 4), C_CAM);
    }
    const cam = [];
    cam.push(paint(box(0.26, 0.3, 0.56, 0, 0.2, 0), C_CAM));
    const lens = new THREE.CylinderGeometry(0.085, 0.075, 0.34, 8); lens.rotateX(Math.PI / 2); lens.translate(0, 0.2, -0.45);
    cam.push(paint(lens, '#1a1b1e'));
    cam.push(paint(box(0.12, 0.1, 0.18, -0.1, 0.4, -0.1), C_CAM, 0, 0.9));        // vizör
    cam.push(paint(box(0.3, 0.05, 0.6, 0, 0.375, 0.02), '#d5d8dc', 0, 0.9));      // güneşlik/kapak
    cam.push(paint(box(0.18, 0.06, 0.2, 0, 0.02, 0), C_PLATE));                   // tripod başlığı
    cam.push(paint(rod(V(0.08, 0.05, 0.2), V(0.12, -0.15, 0.75), 0.016, 4), C_CAM)); // kaydırma kolu
    const m = new THREE.Matrix4().makeRotationX(-0.12).premultiply(new THREE.Matrix4().makeTranslation(hx, hy, hz));
    for (const g of cam) { g.applyMatrix4(m); S.push(g); }
  }

  // ---- bakım merdiveni (+X kulesinin dış yüzü, kafesli) ----
  {
    const xl = X0 + TA + 0.4, rz = 0.22, top = DY + 1.0;
    for (const z of [-rz, rz]) add(box(0.06, top, 0.05, xl, top / 2, z), C_RAIL, 0.2);
    for (let y = 0.35; y < DY; y += 0.3) add(rod(V(xl, y, -rz), V(xl, y, rz), 0.016, 4), C_RAIL);
    for (const k of [1, 3, 5, 7]) for (const z of [-rz, rz]) add(span(X0 + TA, lv[k] - 0.03, z - 0.025, xl - 0.03, lv[k] + 0.03, z + 0.025), C_PLATE);
    const co = 0.7, cz = 0.36;
    for (let y = 2.4; y <= DY - 0.2; y += 1.0) {
      for (const z of [-cz, cz]) add(rod(V(xl, y, z), V(xl + co, y, z), 0.02, 4), C_RAIL);
      add(rod(V(xl + co, y, -cz), V(xl + co, y, cz), 0.02, 4), C_RAIL);
    }
    for (const z of [-0.3, 0, 0.3]) add(rod(V(xl + co + 0.01, 2.4, z), V(xl + co + 0.01, DY - 0.2, z), 0.015, 4), C_RAIL);
    // merdiven kapısı + levha
    add(box(0.03, 0.8, 0.5, xl + 0.05, 1.5, 0), C_PLATE);
    L.push(uvMap(face(0.3, 0.3, 'r', xl + 0.068, 1.55, 0), R.note));
  }

  // ---- elektrik dolabı + kablo kanalı (+X kulesinin arkası) ----
  {
    const kx = X0, kz = 1.45;
    add(box(0.85, 0.15, 0.55, kx, 0.075, kz), C_CONC, 0.35);
    add(box(0.74, 1.3, 0.42, kx, 0.15 + 0.65, kz), C_CAB, 0.3);
    add(box(0.82, 0.05, 0.5, kx, 1.475, kz), C_PLATE);
    add(box(0.01, 1.2, 0.012, kx - 0.375, 0.8, kz), C_PLATE);                       // kapı aralığı
    L.push(uvMap(face(0.22, 0.22, 'l', kx - 0.372, 1.1, kz + 0.08), R.volt));
    // dolaptan kuleye
    const tx = X0 + 0.22, tz = TA + 0.09;
    add(rod(V(tx, 1.35, kz - 0.21), V(tx, 1.35, tz), 0.04, 6), C_CABLE);
    // kule boyunca dikey kanal
    add(box(0.26, TY1 - PH, 0.06, tx, (PH + TY1) / 2 + 0.05, tz), C_TRAY);
    add(rod(V(tx, PH + 0.1, tz + 0.05), V(tx, BY - 0.12, tz + 0.05), 0.035, 5), C_CABLE);
    // kirişin arkasından ışık ünitesine ve ekrana (alt başlığın altında asılı)
    const yy = BY - RC - 0.08, zz = BZ, xa = -(X0 - TA - 2.9), xb = tx;
    add(box(xb - xa, 0.05, 0.28, (xa + xb) / 2, yy, zz), C_TRAY);
    for (const s of [-1, 1]) add(box(xb - xa, 0.09, 0.015, (xa + xb) / 2, yy + 0.045, zz + s * 0.14), C_TRAY, 0, 0.9);
    add(rod(V(xa, yy + 0.06, zz), V(xb, yy + 0.06, zz), 0.035, 5), C_CABLE);
    for (let x = xa + 0.6; x < xb; x += 2.4) add(box(0.05, 0.12, 0.34, x, yy + 0.02, zz), C_PLATE);
    // üniteye iniş
    add(rod(V(PW / 2 - 0.25, yy, zz), V(PW / 2 - 0.25, B1 - 0.2, 0.12), 0.03, 5), C_CABLE);
    add(box(0.22, 0.28, 0.12, PW / 2 - 0.25, B1 - 0.32, 0.14), C_TRAY, 0, 0.85);
  }

  // ---- çizimler ----
  const struct = new THREE.Mesh(mergeGeometries(S), new THREE.MeshLambertMaterial({ vertexColors: true }));
  struct.name = 'yapi';
  grp.add(struct);

  const atlas = makeAtlas();
  const decal = new THREE.Mesh(mergeGeometries(L), new THREE.MeshLambertMaterial({ map: atlas.tex }));
  decal.name = 'seritler';
  grp.add(decal);

  // ışıklı atlas: levha, ekran, lamba camları (köşe rengi: levha biraz kısık, lambalar setLights ile)
  const lr = [];
  let off = 0;
  for (let k = 0; k < uCol.length; k += 2) {
    const g = uCol[k], c = uCol[k + 1], n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    const v = c >= 0 ? OFF : c === -3 ? [1, 1, 1] : [0.88, 0.88, 0.88];
    for (let j = 0; j < n; j++) a.set(v, j * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    if (c >= 0) lr.push([c, off, n]);
    off += n;
  }
  const uGeo = mergeGeometries(U);
  const uc = uGeo.attributes.color.array;
  const lit = new THREE.Mesh(uGeo, new THREE.MeshBasicMaterial({ map: atlas.tex, vertexColors: true, toneMapped: false }));
  lit.name = 'levhaEkranLambalar';
  lit.onBeforeRender = atlas.tick;
  grp.add(lit);

  const glowGeo = mergeGeometries(glow);
  const gc = new Float32Array(glowGeo.attributes.position.count * 4);
  glowGeo.setAttribute('color', new THREE.BufferAttribute(gc, 4));
  const glowMesh = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({
    map: glowTex(), vertexColors: true, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  glowMesh.name = 'isima'; glowMesh.renderOrder = 2; glowMesh.userData.noShadow = true;
  grp.add(glowMesh);

  const gr = []; { let o = 0; for (let k = 0; k < glowCol.length; k += 2) { gr.push([glowCol[k], o, glowCol[k + 1]]); o += glowCol[k + 1]; } }
  let cur = -1;
  const setLights = (n) => {
    n = Math.max(0, Math.min(NC, Math.round(+n || 0)));
    if (n === cur) return;
    cur = n;
    for (const [c, o, cnt] of lr) {
      const v = c < n ? LIT : OFF;
      for (let k = o; k < o + cnt; k++) uc.set(v, k * 3);
    }
    for (const [c, o, cnt] of gr) {
      const a = c < n ? 1 : 0;
      for (let k = o; k < o + cnt; k++) gc.set([1, 1, 1, a], k * 4);
    }
    uGeo.attributes.color.needsUpdate = true;
    glowGeo.attributes.color.needsUpdate = true;
    glowMesh.visible = n > 0;
  };
  setLights(0);
  return { group: grp, setLights };
}

export async function preview({ q }) {
  const g = buildGantry(7.5);
  g.setLights(+(q.get('isik') ?? 3));
  return g.group;
}
