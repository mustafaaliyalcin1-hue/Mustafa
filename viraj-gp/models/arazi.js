// Viraj GP · MODEL: pistten uzaktaki arazi (tepeler, dağlar, kayalıklar, kanyon duvarları; sahilde deniz)
// SÖZLEŞME (değiştirme):
//  buildTerrain(ctx) → THREE.Group
//  ctx = {
//    theme, id ('sehir'|'kapadokya'|'sahil'|'orman'|'kanyon'), quality ('dusuk'|'orta'|'yuksek'), rng() → 0..1 (tohumlu),
//    cx, cz: pist ortası; span: pistin en büyük boyu (m); bounds: { minx, maxx, minz, maxz } (pist merkez çizgisi),
//    distAt(x, z) → pist merkez çizgisine yaklaşık uzaklık (m; ızgara dışında 1e9; ızgara pistin 700 m dışına kadar),
//    seaZ: sahil temasında bu z'nin ötesi deniz (diğerlerinde Infinity), fogNear: 380, fogFar: 3900,
//    groundSize: oyunun düz zemin düzleminin kenarı (m, ortası cx,cz) }
//  Kurallar:
//   - Pistten 250 m içinde (distAt < 250) zemin y=0'da düz kalır, arazi hiçbir şey koymaz (ağaç/tribün/bina oyun tarafında).
//   - Oyun y=0'da düz çim düzlemi çizer (depthWrite kapalı, önce çizilir); arazi bunun üstüne gelir, y ≥ 0 olmalı.
//   - Kamera yere yakın (1–3 m) ve pistte gezer: yakın yamaçlar sivri/çokgen piramit gibi görünmesin.
//   - Uzak siluetler sisle ufuk rengine (theme.fog) karışır. Renkler theme.grass/grass2/hills ile uyumlu.
//   - sahil: seaZ ötesinde deniz (y≈0.04), kıyıda kum; birkaç tekne. Deniz düzlemi depthWrite:false olabilir.
//   - Bütçe: ≲ 8 çizim çağrısı, ≲ 90 bin üçgen ('yuksek'); 'dusuk'ta yarısı. MeshLambert/MeshStandard, sis açık.
//   - Gölge vermez (castShadow false); receiveShadow isteğe bağlı.
//   - group.userData.heightAt(x, z) → y (isteğe bağlı, önerilir): araziniz o noktada ne kadar yüksek. Oyun ağaçları (pistten
//     30–520 m), peri bacalarını (≤ 700 m) ve şehir binalarını (merkezden span*0.45+300…+1200 m) bu yüksekliğe oturtur.
//     distAt < 250 m'de 0 döndürmeli; ucuz olmalı (binlerce kez çağrılır; aynı gürültü fonksiyonunu kullan ya da ızgaradan oku).
//  preview({ THREE, env, q }) → Object3D (models/onizleme.html?m=arazi&pist=<pist id>)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function colored(geo, col) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(col);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

export function buildTerrain(ctx) {
  const { theme: th, rng: R, cx: cx0, cz: cz0, span, bounds: df, seaZ, groundSize: gsize } = ctx;
  const root = new THREE.Group();
  // uzak tepeler / kayalıklar
  {
    const parts = [];
    const rad = span * 0.5 + 1500;
    const cnt = 46;
    for (let k = 0; k < cnt; k++) {
      const a = (k / cnt) * Math.PI * 2 + R() * 0.1;
      const r = rad + R() * 900;
      const h = th.cliffs ? 220 + R() * 360 : 120 + R() * 320;
      const w = 380 + R() * 520;
      const g = new THREE.ConeGeometry(w, h, 6 + ((R() * 3) | 0), 1);
      g.rotateY(R() * 3);
      g.translate(cx0 + Math.cos(a) * r, h / 2 - 10, cz0 + Math.sin(a) * r);
      if (cz0 + Math.sin(a) * r > seaZ) continue;
      const c = new THREE.Color(th.hills).offsetHSL(0, 0, (R() - 0.5) * 0.08);
      parts.push(colored(g, c));
    }
    if (th.cliffs) {
      for (let k = 0; k < 30; k++) {
        const a = (k / 30) * Math.PI * 2;
        const r = span * 0.5 + 650 + R() * 300;
        const h = 90 + R() * 160, w = 160 + R() * 200;
        const g = new THREE.CylinderGeometry(w * 0.55, w, h, 7, 1);
        g.translate(cx0 + Math.cos(a) * r, h / 2, cz0 + Math.sin(a) * r);
        parts.push(colored(g, new THREE.Color('#b25d38').offsetHSL(0, 0, (R() - 0.5) * 0.1)));
      }
    }
    root.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  }
  // deniz
  if (Number.isFinite(seaZ)) {
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(gsize, gsize / 2), new THREE.MeshLambertMaterial({ color: '#2f86b5', depthWrite: false }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(cx0, 0.04, seaZ + gsize / 4);
    sea.renderOrder = -4;
    root.add(sea);
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(gsize, 60), new THREE.MeshLambertMaterial({ color: '#e3d3a8', depthWrite: false }));
    sand.rotation.x = -Math.PI / 2; sand.position.set(cx0, 0.03, seaZ - 25);
    sand.renderOrder = -4.5;
    root.add(sand);
    const boat = new THREE.Group();
    for (let k = 0; k < 9; k++) {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 10), new THREE.MeshLambertMaterial({ color: '#f4f4f4' }));
      const sail = new THREE.Mesh(new THREE.ConeGeometry(3, 12, 3), new THREE.MeshLambertMaterial({ color: '#fdfdfd' }));
      sail.position.y = 7; sail.scale.z = 0.15;
      const b = new THREE.Group(); b.add(hull, sail);
      b.position.set(df.minx + R() * (df.maxx - df.minx), 0.6, seaZ + 150 + R() * 900);
      b.rotation.y = R() * 3;
      boat.add(b);
    }
    root.add(boat);
  }
  return root;
}

export async function preview({ q }) {
  const { TRACKS, buildTrack } = await import('../js/track.js');
  const { worldCtx } = await import('../js/world.js');
  const def = TRACKS.find((x) => x.id === q.get('pist')) || TRACKS[0];
  return buildTerrain(worldCtx(buildTrack(def), 'yuksek'));
}
