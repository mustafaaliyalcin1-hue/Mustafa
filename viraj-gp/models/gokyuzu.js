// Viraj GP · MODEL: gökyüzü (kubbe, güneş, bulutlar) + araç yansımaları için ortam sahnesi
// SÖZLEŞME (değiştirme):
//  buildSky(theme, opt) → { object: THREE.Object3D, update(camera, time) }
//   Oyun her karede update(camera, time) çağırır (time: saniye). object kameranın konumuna taşınmalı (sonsuz uzaklık).
//   Yarıçap ≤ 4800 m (kamera far = 7000). Malzemeler fog:false, depthWrite:false; renderOrder ≤ -6 (önce çizilir).
//   Ufka yakın renk theme.fog'a çok yakın olmalı: uzak arazi sisle bu renge karışır, ek yeri görünmesin.
//   Ufkun altı (y<0) da theme.fog rengi (kamera 1–30 m yüksekte; arazinin arkasında boşluk kalmasın).
//   theme (js/world.js THEMES): { sky:[tepe, ufuk], fog, sun:[x,y,z] güneş yönü (normalleştir), sunColor, hemiSky, hemiGround, grass }
//   opt = { quality: 'dusuk'|'orta'|'yuksek', id: 'sehir'|'kapadokya'|'sahil'|'orman'|'kanyon' }
//   Bütçe: ≲ 6 çizim çağrısı, ≲ 8 bin üçgen, kanvas dokuları ≤ 1024 px kenar. Telefonda akıcı kalmalı.
//  envScene(theme) → THREE.Scene: araç boyası/jant yansımaları için (PMREMGenerator.fromScene). ~10 birimlik küre;
//   gökyüzünün kaba kopyası, alt yarı zemin tonu (theme.grass koyulaştırılmış), güneş renk değeri >1 küçük disk.
//  preview({ THREE, env, q }) → Object3D (models/onizleme.html?m=gokyuzu&tema=<id>)
import * as THREE from 'three';

function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildSky(theme, opt = {}) {
  const object = new THREE.Group();
  const R = 4600;
  const skyGeo = new THREE.SphereGeometry(R, 32, 16);
  const top = new THREE.Color(theme.sky[0]), hor = new THREE.Color(theme.sky[1]);
  const n = skyGeo.attributes.position.count, col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const y = skyGeo.attributes.position.getY(i) / R;
    c.copy(hor).lerp(top, Math.pow(Math.max(0, y), 0.55));
    if (y < 0) c.copy(hor);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10;
  object.add(sky);
  const sd = new THREE.Vector3(...theme.sun).normalize();
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,245,1)'); g.addColorStop(0.18, 'rgba(255,250,230,0.95)'); g.addColorStop(0.35, 'rgba(255,240,200,0.25)'); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }),
    fog: false, depthWrite: false, transparent: true,
  }));
  sun.scale.setScalar(900); sun.renderOrder = -9;
  sun.position.copy(sd).multiplyScalar(4200);
  object.add(sun);
  return {
    object,
    update(camera) { object.position.copy(camera.position); },
  };
}

export function envScene(theme) {
  const s = new THREE.Scene();
  const g = new THREE.SphereGeometry(10, 32, 16);
  const top = new THREE.Color(theme.sky[0]), hor = new THREE.Color(theme.sky[1]), gr = new THREE.Color(theme.grass).multiplyScalar(0.6);
  const n = g.attributes.position.count, col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const y = g.attributes.position.getY(i) / 10;
    if (y >= 0) c.copy(hor).lerp(top, Math.pow(y, 0.6)); else c.copy(hor).lerp(gr, Math.min(1, -y * 4));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.8, 3.4) }));
  sun.position.set(...theme.sun).normalize().multiplyScalar(8);
  s.add(sun);
  return s;
}

export async function preview({ q }) {
  const { THEMES } = await import('../js/world.js');
  const th = THEMES[q.get('tema') || 'sehir'] || THEMES.sehir;
  const sky = buildSky(th, { quality: 'yuksek', id: q.get('tema') || 'sehir' });
  const g = new THREE.Group(); g.add(sky.object);
  sky.object.scale.setScalar(0.01);
  return g;
}
