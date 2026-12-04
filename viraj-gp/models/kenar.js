// Viraj GP · MODEL: pist kenarı (kerbler, bariyerler, tel çit, pist kenarı minik detayları)
// SÖZLEŞME (değiştirme):
//  buildTrackside(ctx) → THREE.Group
//  ctx = {
//    t: pist (js/track.js buildTrack): N örnek, step (2 m) aralıkla, L uzunluk (m). Örnek i ↔ s = i*step.
//       kerb[i] (0/1: bu örnekte kerb var), gravelL/gravelR[i] (çakıl havuzu solda/sağda), wallL/wallR[i] (bariyerin merkezden
//       uzaklığı, m — ÇARPIŞMA BU DEĞERLERLE: görsel bariyerin iç yüzü tam d = -wallL[i] / +wallR[i] çizgisinde olmalı),
//       KS[i] eğrilik (1/m, >0 sağa dönüş), V[i] hız profili (m/s; frenleme bölgeleri V düşerken), straight {before, after},
//       pit { side (+1 sağ / -1 sol), sIn, span, laneD, wallD, boxS[] }.
//    posAt(s, d, out) → out {x, z, tx, tz}: s pist boyunca m (sarar), d merkezden sağa m. İleri = (tx, tz), sağ = (-tz, tx). Zemin y=0.
//    HALF_W: 7.5 (yol yarı genişliği), theme, id ('sehir'|'kapadokya'|'sahil'|'orman'|'kanyon'), quality, rng() → 0..1 (tohumlu),
//    busy(s, sg) → true ise s konumunda sg (+1 sağ, -1 sol) tarafında başka yapı var (pit, garaj, tribün, start köprüsü):
//       oraya bariyer dışında nesne koyma.
//    ribbon, wallGeo: js/serit.js'deki şerit/duvar geometri yardımcıları (UV açıklaması orada). }
//  İçerik: kerbler (HALF_W'den HALF_W+1.5'e, kerb[i] olan yerlerde iki yanda; y ≤ 0.1 m, araç üstünden geçer),
//   bariyerler (yükseklik ~1.0–1.4 m; çakıl olan yerde lastik duvar, diğer yerlerde reklam panolu beton/çelik),
//   bariyerin hemen arkasında tel çit (~3–4 m), pist kenarı minik detayları (ör. görevli kulübeleri, fren mesafesi tabelaları
//   300/200/100, ışık/kamera direkleri, tur/sektör işaretleri...). Nesneler bariyerin DIŞINDA (|d| > wall + 0.5) ya da üstünde.
//  Yazılar hayalî (VİRAJ GP, APEX gibi); gerçek marka/logo yok. Süs ışıltısı yok.
//  Bütçe: ≲ 14 çizim çağrısı, ≲ 70 bin üçgen ('yuksek'); 'dusuk'ta seyrek detay. Tekrarlanan nesne → InstancedMesh ya da birleştir.
//  Malzemeler MeshLambert/MeshStandard (sis açık). Oyun tarafı bütün mesh'lere castShadow/receiveShadow verir;
//  ince/yarı saydam çit için castShadow=false bırakılabilir (o mesh'te userData.noShadow = true).
//  preview({ THREE, env, q }) → Object3D (models/onizleme.html?m=kenar&pist=<id>&s=<metre>&uz=<metre>): pistin bir kesiti.
import * as THREE from 'three';

function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function boardTex() {
  return tex(1024, 64, (x, w, h) => {
    const cols = [['#13235b', '#ffffff', 'VİRAJ GP'], ['#f4f4f4', '#c4161c', 'PİST 26'], ['#c4161c', '#ffffff', 'HIZ'], ['#1d1f24', '#ffd23f', 'TURBO'], ['#0aa59a', '#ffffff', 'VİRAJ GP'], ['#f2c516', '#1a1a1a', 'APEX']];
    const bw = w / cols.length;
    cols.forEach((c, i) => {
      x.fillStyle = c[0]; x.fillRect(i * bw, 0, bw, h);
      x.fillStyle = c[1]; x.font = 'bold 40px Arial Narrow, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(c[2], i * bw + bw / 2, h / 2 + 2);
    });
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, h - 6, w, 6);
  });
}
function tyreWallTex() {
  return tex(256, 64, (x, w, h) => {
    x.fillStyle = '#16171a'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) {
      const cx = i * 21.3 + 10 + (r % 2) * 10, cy = 11 + r * 21;
      x.fillStyle = '#2b2d31'; x.beginPath(); x.arc(cx, cy, 10, 0, 7); x.fill();
      x.fillStyle = '#0c0c0e'; x.beginPath(); x.arc(cx, cy, 4.5, 0, 7); x.fill();
    }
    x.fillStyle = 'rgba(214,32,47,0.9)'; x.fillRect(0, 26, w, 9);
    x.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 8; i++) x.fillRect(i * 32 + 16, 26, 16, 9);
  });
}

export function buildTrackside(ctx) {
  const { t, posAt, HALF_W, wallGeo } = ctx;
  const root = new THREE.Group();
  // kerbler (kırmızı/beyaz bloklar, hafif yükseltili)
  {
    const pos = [], col = [];
    const red = new THREE.Color('#d42a2a'), white = new THREE.Color('#f1f1f1'), p = {}, q = {};
    const block = 2;
    for (let i = 0; i < t.N; i++) {
      if (!t.kerb[i]) continue;
      const s = i * t.step, s2 = s + t.step;
      const c = Math.floor(s / (block * 2)) % 2 ? red : white;
      for (const sg of [-1, 1]) {
        const a0 = sg * HALF_W, a1 = sg * (HALF_W + 1.5);
        posAt(t, s, a0, p); const x0 = p.x, z0 = p.z; posAt(t, s, a1, p); const x1 = p.x, z1 = p.z;
        posAt(t, s2, a0, q); const x2 = q.x, z2 = q.z; posAt(t, s2, a1, q); const x3 = q.x, z3 = q.z;
        const yi = 0.035, yo = 0.09;
        const tri = sg > 0 ? [[x0, yi, z0], [x2, yi, z2], [x1, yo, z1], [x1, yo, z1], [x2, yi, z2], [x3, yo, z3]] : [[x0, yi, z0], [x1, yo, z1], [x2, yi, z2], [x1, yo, z1], [x3, yo, z3], [x2, yi, z2]];
        for (const v of tri) { pos.push(...v); col.push(c.r, c.g, c.b); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    root.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
  }
  // bariyerler (reklam panosu / lastik duvar)
  {
    const mats = [new THREE.MeshLambertMaterial({ map: boardTex(), side: THREE.DoubleSide }), new THREE.MeshLambertMaterial({ map: tyreWallTex(), side: THREE.DoubleSide })];
    root.add(new THREE.Mesh(wallGeo(t, (i) => -t.wallL[i], 1.15, (i) => (t.gravelL[i] ? 1 : 0), 48), mats));
    root.add(new THREE.Mesh(wallGeo(t, (i) => t.wallR[i], 1.15, (i) => (t.gravelR[i] ? 1 : 0), 48), mats));
    const fm = new THREE.MeshBasicMaterial({ color: '#9aa2ab', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    const fL = new THREE.Mesh(wallGeo(t, (i) => -t.wallL[i] - 0.3, 3.4, () => 0, 4), fm);
    const fR = new THREE.Mesh(wallGeo(t, (i) => t.wallR[i] + 0.3, 3.4, () => 0, 4), fm);
    fL.renderOrder = fR.renderOrder = 2;
    fL.userData.noShadow = fR.userData.noShadow = true;
    root.add(fL, fR);
  }
  return root;
}

export async function preview({ q }) {
  const { TRACKS, buildTrack } = await import('../js/track.js');
  const { worldCtx } = await import('../js/world.js');
  const def = TRACKS.find((x) => x.id === q.get('pist')) || TRACKS[0];
  const t = buildTrack(def);
  const ctx = worldCtx(t, 'yuksek');
  const g = buildTrackside(ctx);
  // yalnızca s..s+uz kesitini göster: uzaktaki üçgenleri kırpmak yerine kamerayı ortala
  const s0 = +(q.get('s') || 300), uz = +(q.get('uz') || 160), p = {};
  ctx.posAt(t, s0 + uz / 2, 0, p);
  const wrap = new THREE.Group(); wrap.add(g);
  g.position.set(-p.x, 0, -p.z);
  wrap.userData.focus = uz;
  return wrap;
}
