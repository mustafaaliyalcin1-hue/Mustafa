// Viraj GP · MODEL: yüzey malzemeleri (asfalt, çim/toprak zemin, çakıl, kenar bandı, pit yolu)
// SÖZLEŞME (değiştirme):
//  Oyun tarafı (js/world.js) geometriyi kurar, malzemeyi buradan alır; aynı malzeme birden çok mesh'te kullanılabilir.
//  Malzemeler MeshLambertMaterial ya da MeshStandardMaterial (sis açık, receiveShadow ile gölge alır). Dokular kanvasla
//  üretilir (fotoğraf/dış dosya yok), kenar ≤ 1024 px; anisotropy 8, RepeatWrapping. Telefonda akıcı kalmalı (malzeme başına ≤ 3 doku).
//  roadMaterial() → yol şeridi. UV: u 0→1 pistin solundan sağına (genişlik 15 m), v pist boyunca 1 birim ≈ 9 m.
//    Kenar beyaz çizgileri dokuda: u≈0.012–0.031 ve u≈0.969–0.988 (yaklaşık 28 cm). Kamera 1–3 m yükseklikten sığ açıyla bakar:
//    uzakta titreşim/hareli desen olmasın (mipmap); yakında asfalt dokusu (taneler, yama, yarış çizgisinde koyu lastik izi) seçilsin.
//  groundMaterial(theme, size) → düz zemin (çim/toprak). PlaneGeometry(size, size), UV 0..1 bütün düzleme; size ≈ 10–16 km.
//    Yakın ayrıntı ~50 m'de bir tekrar eder; ayrıca geniş ölçekli renk lekeleri olsun ki tekrar belli olmasın.
//    theme.grass, theme.grass2 (kapadokya/kanyon: kuru toprak-bozkır; sehir/sahil/orman: çim).
//  gravelMaterial() → çakıl havuzu. UV: u 0..1 genişlik (~10 m), v 1 birim ≈ 6 m.
//  runoffMaterial() → pist kenarındaki 2.6 m'lik koyu asfalt bant. UV: u 0..1 genişlik, v 1 ≈ 9 m.
//  pitLaneMaterial() → pit yolu (8.4 m genişlik). UV: u 0..1 genişlik, v 1 ≈ 9 m.
//  preview({ THREE, env, q }) → Object3D (models/onizleme.html?m=zemin)
import * as THREE from 'three';

function tex(w, h, draw, rep = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 8;
  return t;
}
function noise(x, w, h, base, amp, seed = 1) {
  const d = x.getImageData(0, 0, w, h), a = d.data;
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const [r, g, b] = base;
  for (let i = 0; i < a.length; i += 4) {
    const n = (rnd() - 0.5) * amp;
    a[i] = r + n; a[i + 1] = g + n; a[i + 2] = b + n; a[i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
}
const hex = (c) => { const v = new THREE.Color(c); return [v.r * 255, v.g * 255, v.b * 255]; };

export function roadMaterial() {
  const map = tex(256, 256, (x, w, h) => {
    noise(x, w, h, [62, 65, 70], 22, 3);
    for (let i = 0; i < 60; i++) {
      x.fillStyle = `rgba(${Math.random() < 0.5 ? '20,20,24' : '110,110,115'},0.05)`;
      x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 8 + Math.random() * 30, 4 + Math.random() * 12, Math.random() * 3, 0, 7); x.fill();
    }
    x.fillStyle = '#e9ecef'; x.fillRect(3, 0, 5, h); x.fillRect(w - 8, 0, 5, h);
  });
  return new THREE.MeshLambertMaterial({ map });
}

export function groundMaterial(theme, size) {
  const map = tex(256, 256, (x, w, h) => {
    noise(x, w, h, hex(theme.grass), 18, 7);
    x.globalAlpha = 0.18;
    for (let i = 0; i < 140; i++) {
      x.fillStyle = Math.random() < 0.5 ? theme.grass2 : '#000';
      x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 26, 0, 7); x.fill();
    }
    x.globalAlpha = 1;
  });
  map.repeat.set(size / 55, size / 55);
  return new THREE.MeshLambertMaterial({ map });
}

export function gravelMaterial() {
  return new THREE.MeshLambertMaterial({ map: tex(128, 128, (x, w, h) => noise(x, w, h, [196, 176, 138], 46, 11)) });
}

export function runoffMaterial() { return new THREE.MeshLambertMaterial({ color: '#56595e' }); }
export function pitLaneMaterial() { return new THREE.MeshLambertMaterial({ color: '#4d5056' }); }

export async function preview({ q }) {
  const { THEMES } = await import('../js/world.js');
  const th = THEMES[q.get('tema') || 'sehir'] || THEMES.sehir;
  const g = new THREE.Group();
  const add = (mat, w, l, x) => {
    const geo = new THREE.PlaneGeometry(w, l); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, mat); m.position.set(x, 0.02, 0); g.add(m);
  };
  add(groundMaterial(th, 60), 60, 60, -45);
  const road = roadMaterial(); road.map = road.map.clone(); road.map.repeat.set(1, 60 / 9); road.map.needsUpdate = true;
  add(road, 15, 60, 0);
  add(runoffMaterial(), 2.6, 60, 8.8);
  add(gravelMaterial(), 10, 60, 15.1);
  add(pitLaneMaterial(), 8.4, 60, -12);
  return g;
}
