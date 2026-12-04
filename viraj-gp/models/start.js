// Viraj GP · MODEL: start ışıkları köprüsü (gantry)
// SÖZLEŞME (değiştirme): orijin start çizgisinde, pist ortasında, zeminde (y=0).
//  Yerel +Z = yarış yönü (araçlar +Z'ye gider), X pist boyunca enine. Pist yarı genişliği halfW (7.5 m).
//  Ayaklar pist dışında (|x| > halfW + 1.5). Işıklar -Z'ye (ızgaradaki araçlara) bakar, yükseklik ~5.5–7 m.
//  buildGantry(halfW) → { group, setLights(n) }  n = 0…5 yanan kırmızı sütun sayısı (0 = hepsi sönük).
//  setLights yalnızca olay olunca çağrılır (her karede değil): köşe renkleri bir kez güncellenir.
//
// Yapı: iki kafes kule (beton kaide üstünde) + üstte dikdörtgen kafes kiriş (Warren örgü),
//  kirişin altında asılı ışık ünitesi (arka plaka + 5 kutu × 3 kırmızı lamba, siperlikli),
//  kirişin üstünde iki yüzlü "VİRAJ GP" levhası, sol kulenin dibinde elektrik dolabı ve kablo kanalı.
// Çizim: 5 (yapı · siperlik · lamba camı · ışıma · levha). Hepsi sisli (fog: true).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---- renkler ----
const C_TRUSS = '#4b525c';   // boyalı çelik kafes
const C_PLATE = '#3a3f47';   // bağlantı plakaları
const C_HOUSE = '#121418';   // lamba kutuları
const C_BACK = '#262a31';    // ışık ünitesi arka plakası
const C_RIM = '#3c4048';     // lamba çerçevesi
const C_COVER = '#343941';   // ünitenin arka servis kapakları
const C_CONC = '#a7a59d';    // beton kaide
const C_CAB = '#b9bec5';     // elektrik dolabı
const C_CABLE = '#1a1b1f';   // kablo kanalı

// lamba renkleri (doğrusal uzay; ton eşleme kapalı → canlı kırmızı)
const LIT = [1.0, 0.025, 0.012];
const OFF = [0.05, 0.008, 0.008];

// ---- yardımcılar ----
function paint(g, hex) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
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
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

// ---- dokular ----
// lamba camı: LED nokta dizisi (köşe rengiyle çarpılır: sönükken koyu bordo cam, yanınca kırmızı)
function lensTex() {
  const [c, x] = canvas(128, 128);
  x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#7a7a7a'); g.addColorStop(1, '#4a4a4a');
  x.fillStyle = g; x.beginPath(); x.arc(64, 64, 64, 0, Math.PI * 2); x.fill();
  const st = 11;
  for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
    const px = 64 + (i + (j & 1) * 0.5) * st, py = 64 + j * st * 0.87;
    const rr = Math.hypot(px - 64, py - 64);
    if (rr > 58) continue;
    const k = 1 - (rr / 64) * 0.3;
    x.fillStyle = `rgb(${255 * k | 0},${255 * k | 0},${255 * k | 0})`;
    x.beginPath(); x.arc(px, py, 4.2, 0, Math.PI * 2); x.fill();
  }
  // camın üst kenarında küçük parlama (sönükken cam gibi görünsün)
  x.fillStyle = 'rgba(255,255,255,0.55)';
  x.beginPath(); x.ellipse(46, 30, 20, 7, -0.5, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// ışıma: sıcak çekirdek → kırmızı hale → saydam
function glowTex() {
  const [c, x] = canvas(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,170,150,1)');
  g.addColorStop(0.07, 'rgba(255,70,50,0.95)');
  g.addColorStop(0.17, 'rgba(255,30,20,0.5)');
  g.addColorStop(0.36, 'rgba(255,20,10,0.16)');
  g.addColorStop(0.65, 'rgba(255,10,5,0.05)');
  g.addColorStop(1, 'rgba(255,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// levha: koyu zemin, eğik "VİRAJ GP", uçlarda damalı şerit, altta kırmızı çizgi
const FONT = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif';
function drawSign(x, w, h) {
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = '#15181e'; x.fillRect(0, 0, w, h);
  const cs = h / 4.4;
  for (const side of [0, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
    x.fillStyle = (i + j) % 2 ? '#15181e' : '#e9ecef';
    const px = side ? w - 22 - (i + 1) * cs : 22 + i * cs;
    x.fillRect(px, (h - 9 - 4 * cs) / 2 + j * cs, cs, cs);
  }
  x.fillStyle = '#e1251b'; x.fillRect(0, h - 9, w, 9);
  x.font = `700 ${Math.round(h * 0.86)}px ${FONT}`;
  x.textBaseline = 'middle';
  if ('letterSpacing' in x) x.letterSpacing = `${Math.round(h * 0.03)}px`;
  const a = 'VİRAJ', b = 'GP', gap = h * 0.22;
  const wa = x.measureText(a).width, wb = x.measureText(b).width, tw = wa + gap + wb;
  const sk = -0.18, cy = h * 0.5;
  x.setTransform(1, 0, sk, 1, -sk * cy, 0); // eğik yazı
  const x0 = (w - tw) / 2;
  x.fillStyle = '#f4f5f7'; x.fillText(a, x0, cy);
  x.fillStyle = '#ff3d2e'; x.fillText(b, x0 + wa + gap, cy);
  x.setTransform(1, 0, 0, 1, 0, 0);
}
function signTex() {
  const [c, x] = canvas(1024, 160);
  drawSign(x, 1024, 160);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  // oyunun yazı tipi yüklenince yeniden çiz (önizlemede @font-face yok → dosyadan yükle)
  if (typeof document !== 'undefined' && document.fonts && typeof FontFace !== 'undefined') {
    const redraw = () => { drawSign(x, 1024, 160); t.needsUpdate = true; };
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
  return t;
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
    const xa = x0 + i * dx, xb = xa + dx, up = i % 2 === 0;
    for (const z of zs) out.push(up ? rod(V(xa, y0, z), V(xb, y0 + h, z), rb) : rod(V(xa, y0 + h, z), V(xb, y0, z), rb));
    for (const y of ys) out.push(up ? rod(V(xa, y, -zd), V(xb, y, zd), rb) : rod(V(xa, y, zd), V(xb, y, -zd), rb));
  }
}
// dikey kare kafes kule (merkez cx, kenar yarısı a)
function trussTower(out, cx, a, y0, y1, n, rc, rb) {
  const cs = [[-a, -a], [a, -a], [a, a], [-a, a]], dy = (y1 - y0) / n;
  for (const [px, pz] of cs) out.push(rod(V(cx + px, y0, pz), V(cx + px, y1, pz), rc, 8, true));
  for (let i = 0; i <= n; i++) {
    const y = y0 + i * dy;
    for (let k = 0; k < 4; k++) { const p = cs[k], q = cs[(k + 1) % 4]; out.push(rod(V(cx + p[0], y, p[1]), V(cx + q[0], y, q[1]), rb)); }
  }
  for (let i = 0; i < n; i++) {
    const ya = y0 + i * dy, yb = ya + dy;
    for (let k = 0; k < 4; k++) {
      const p = cs[k], q = cs[(k + 1) % 4], s = (i + k) % 2 === 0;
      out.push(s ? rod(V(cx + p[0], ya, p[1]), V(cx + q[0], yb, q[1]), rb) : rod(V(cx + q[0], ya, q[1]), V(cx + p[0], yb, p[1]), rb));
    }
  }
}

export function buildGantry(halfW = 7.5) {
  const grp = new THREE.Group();
  grp.name = 'startKoprusu';

  // ---- ölçüler ----
  const X0 = halfW + 2.4;          // kule ekseni (|x| = 9.9 m; kule iç yüzü 9.55 > halfW + 1.5)
  const TA = 0.35;                 // kule kesit yarısı (0.7 × 0.7 m)
  const BY = 7.45, BH = 1.0, BZ = 0.45; // kiriş alt başlığı, yüksekliği, derinlik yarısı
  const BX = X0 + 0.42;            // kiriş uçları
  const RC = 0.072, RB = 0.034;    // başlık / örgü boru yarıçapı

  const S = [];                    // yapı parçaları (köşe renkli tek Lambert)
  const tr = [];
  // kafes: kiriş + iki kule
  trussBeam(tr, -BX, BX, BY, BH, BZ, 20, RC, RB);
  for (const sg of [-1, 1]) trussTower(tr, sg * X0, TA, 0.5, 7.29, 8, RC, RB);
  // kiriş uç plakaları (boru ağızlarını kapatır)
  for (const sg of [-1, 1]) {
    tr.push(box(0.04, BH + 0.15, BZ * 2 + 0.15, sg * (BX + 0.02), BY + BH / 2, 0));
  }
  S.push(...tr.map((g) => paint(g, C_TRUSS)));
  for (const sg of [-1, 1]) {
    S.push(paint(box(1.0, 0.08, 1.12, sg * X0, 7.33, 0), C_PLATE));   // başlık plakası
    S.push(paint(box(0.98, 0.05, 0.98, sg * X0, 0.475, 0), C_PLATE)); // taban plakası
    S.push(paint(box(1.5, 0.45, 1.5, sg * X0, 0.225, 0), C_CONC));    // beton kaide
  }

  // ---- ışık ünitesi ----
  const NC = 5, BW = 0.8, PITCH = 1.04;   // kutu eni, sütun aralığı
  const HY0 = 5.5, HY1 = 7.12, HD = 0.36; // kutu alt/üst, derinlik (ön yüz z = -HD)
  const PW = (NC - 1) * PITCH + BW + 0.36; // arka plaka eni (≈5.3 m)
  const PY0 = 5.4, PY1 = 7.22;
  S.push(paint(box(PW, PY1 - PY0, 0.1, 0, (PY0 + PY1) / 2, 0.05), C_BACK)); // arka plaka
  S.push(paint(box(PW + 0.1, 0.07, 0.24, 0, PY1 + 0.035, 0.05), C_PLATE));   // üst kuşak
  S.push(paint(box(PW + 0.1, 0.07, 0.24, 0, PY0 - 0.035, 0.05), C_PLATE));   // alt kuşak
  // askılar: alt başlıkların altında enine kelepçe + düşey lama
  for (const hx of [-1.6, -0.55, 0.55, 1.6].map((v) => v * (PW / 4.84))) {
    S.push(paint(box(0.12, 0.08, BZ * 2 + 0.16, hx, BY - RC - 0.04, 0), C_PLATE));
    S.push(paint(box(0.08, BY - RC - 0.08 - PY1 - 0.07, 0.06, hx, (BY - RC - 0.08 + PY1 + 0.07) / 2, 0.05), C_PLATE));
  }
  const colX = (i) => (2 - i) * PITCH; // 1. sütun sürücülerin solunda (+X), sırayla sağa
  const lampY = [6.83, 6.31, 5.79];
  const LR = 0.2;
  const vis = [], lens = [], glow = [], lensCol = [], glowCol = [];
  for (let i = 0; i < NC; i++) {
    const cx = colX(i);
    S.push(paint(box(BW, HY1 - HY0, HD, cx, (HY0 + HY1) / 2, -HD / 2), C_HOUSE));
    S.push(paint(box(BW - 0.12, HY1 - HY0 - 0.16, 0.03, cx, (HY0 + HY1) / 2, 0.115), C_COVER)); // arka servis kapağı (arkadan sade çizgi)
    for (const ly of lampY) {
      // çerçeve halkası
      const rim = new THREE.RingGeometry(LR, LR + 0.04, 16); rim.rotateY(Math.PI); rim.translate(cx, ly, -HD - 0.004);
      S.push(paint(rim, C_RIM));
      // siperlik (üst yarım boru, öne uzanır)
      const v = new THREE.CylinderGeometry(LR + 0.045, LR + 0.045, 0.22, 12, 1, true, Math.PI / 2 - 0.3, Math.PI + 0.6);
      v.rotateX(Math.PI / 2); v.translate(cx, ly, -HD - 0.11);
      vis.push(v);
      // lamba camı
      const l = new THREE.CircleGeometry(LR, 18); l.rotateY(Math.PI); l.translate(cx, ly, -HD - 0.008);
      lens.push(l); lensCol.push(i, l.attributes.position.count);
      // ışıma karesi
      const gq = new THREE.PlaneGeometry(1.7, 1.7); gq.rotateY(Math.PI); gq.translate(cx, ly, -HD - 0.03);
      glow.push(gq); glowCol.push(i, gq.attributes.position.count);
    }
  }

  // ---- levha (kirişin üstünde, iki yüzlü) ----
  const SW = 7.6, SH = 1.19, SY = BY + BH + RC + 0.12 + SH / 2 + 0.06;
  S.push(paint(box(SW + 0.16, SH + 0.16, 0.14, 0, SY, 0), C_HOUSE));
  for (const sx of [-2.6, 0, 2.6]) {
    S.push(paint(box(0.1, 0.14, BZ * 2 + 0.1, sx, BY + BH + RC + 0.07, 0), C_PLATE)); // başlıklar üstüne kızak
    S.push(paint(box(0.08, 0.16, 0.08, sx, BY + BH + RC + 0.2, 0), C_PLATE));
  }
  const sf = new THREE.PlaneGeometry(SW, SH); sf.rotateY(Math.PI); sf.translate(0, SY, -0.072);
  const sb = new THREE.PlaneGeometry(SW, SH); sb.translate(0, SY, 0.072);

  // ---- elektrik dolabı ve kablo kanalı (+X kulesinin dış yanı) ----
  {
    const kx = X0 + TA + 0.42, kz = 0.08, rx = X0 + TA + 0.06, cz = 0.24, cy = 7.18;
    const ex = PW / 2 - 0.11; // kablonun üniteye girdiği yer (arka plaka kenarı)
    S.push(paint(box(0.55, 1.25, 0.42, kx, 0.45 + 0.625, kz), C_CAB));  // dolap
    S.push(paint(box(0.65, 0.06, 0.52, kx, 1.73, kz), C_PLATE));        // dolap şapkası
    S.push(paint(box(0.7, 0.45, 0.6, kx, 0.225, kz), C_CONC));          // dolap kaidesi
    S.push(paint(box(0.18, 0.1, 0.1, rx + 0.08, 1.5, cz), C_CABLE));     // dolap → kanal
    S.push(paint(rod(V(rx, 1.45, cz), V(rx, cy, cz), 0.045, 6), C_CABLE)); // kule boyunca yukarı
    S.push(paint(rod(V(rx, cy, cz), V(ex, cy, cz), 0.045, 6), C_CABLE));   // kiriş altından üniteye
    S.push(paint(rod(V(ex, cy, cz), V(ex, 6.92, cz), 0.04, 6), C_CABLE));
    S.push(paint(box(0.16, 0.24, 0.12, ex, 6.86, 0.16), C_CABLE));      // bağlantı kutusu
  }

  // ---- çizimler ----
  const struct = new THREE.Mesh(mergeGeometries(S), new THREE.MeshLambertMaterial({ vertexColors: true }));
  struct.name = 'yapi';
  grp.add(struct);
  const visors = new THREE.Mesh(mergeGeometries(vis), new THREE.MeshLambertMaterial({ color: C_HOUSE, side: THREE.DoubleSide }));
  visors.name = 'siperlik';
  grp.add(visors);

  const lensGeo = mergeGeometries(lens);
  const lc = new Float32Array(lensGeo.attributes.position.count * 3);
  lensGeo.setAttribute('color', new THREE.BufferAttribute(lc, 3));
  const lensMesh = new THREE.Mesh(lensGeo, new THREE.MeshBasicMaterial({ map: lensTex(), vertexColors: true, toneMapped: false }));
  lensMesh.name = 'lambalar';
  grp.add(lensMesh);

  const glowGeo = mergeGeometries(glow);
  const gc = new Float32Array(glowGeo.attributes.position.count * 4);
  glowGeo.setAttribute('color', new THREE.BufferAttribute(gc, 4));
  const glowMesh = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({
    map: glowTex(), vertexColors: true, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  glowMesh.name = 'isima'; glowMesh.renderOrder = 2;
  grp.add(glowMesh);

  const sign = new THREE.Mesh(mergeGeometries([sf, sb]), new THREE.MeshBasicMaterial({ map: signTex(), color: '#e2e4e8' }));
  sign.name = 'levha';
  grp.add(sign);

  // sütun → köşe aralıkları
  const ranges = (arr) => { const r = []; let o = 0; for (let k = 0; k < arr.length; k += 2) { r.push([arr[k], o, arr[k + 1]]); o += arr[k + 1]; } return r; };
  const lr = ranges(lensCol), gr = ranges(glowCol);
  let cur = -1;
  const setLights = (n) => {
    n = Math.max(0, Math.min(NC, Math.round(+n || 0)));
    if (n === cur) return;
    cur = n;
    for (const [c, o, cnt] of lr) {
      const v = c < n ? LIT : OFF;
      for (let k = o; k < o + cnt; k++) lc.set(v, k * 3);
    }
    for (const [c, o, cnt] of gr) {
      const a = c < n ? 1 : 0;
      for (let k = o; k < o + cnt; k++) gc.set([1, 1, 1, a], k * 4);
    }
    lensGeo.attributes.color.needsUpdate = true;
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
