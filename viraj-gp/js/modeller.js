// Viraj GP · model dosyalarını (models/*.js) yükler. Bozuk ya da eksik bir model oyunu durdurmaz:
// yerine basit bir yedek konur, hata konsola yazılır ("model ... hata verdi").
import * as THREE from 'three';

const NAMES = ['arac', 'teker', 'start', 'tribun', 'pit', 'doga', 'sehir', 'gokyuzu', 'arazi', 'zemin', 'kenar'];
export const M = {};

export async function loadModels() {
  await Promise.all(NAMES.map(async (n) => {
    if (n in M) return;
    try { M[n] = await import(`../models/${n}.js`); } catch (e) { console.error(`model "${n}" yüklenemedi:`, e); M[n] = null; }
  }));
}

// modelin fonksiyonunu çağır; yoksa ya da hata verirse yedeği kullan
const warned = new Set();
export function use(name, fn, args = []) {
  const mod = M[name];
  if (mod && typeof mod[fn] === 'function') {
    try { return mod[fn](...args); } catch (e) { console.error(`model "${name}.${fn}" hata verdi:`, e); }
  } else if (mod && !warned.has(name + fn)) { warned.add(name + fn); console.error(`model "${name}": ${fn} dışa aktarılmamış`); }
  return FB[name][fn](...args);
}
// modelin sabiti (yoksa yedek)
export const val = (name, key, def) => (M[name] && M[name][key] !== undefined ? M[name][key] : def);

// ---------------------------------------------------------------------------
// yedekler: sade kutular/renkler
function paint(geo, c) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c);
  for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const box = (w, h, d, c) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return paint(g, c); };
const lam = (color) => new THREE.MeshLambertMaterial({ color });
const FB = {
  arac: {
    buildBody: (team) => box(1.8, 0.8, 5.4, team.c1),
    buildFlap: (team) => box(1.6, 0.05, 0.4, team.c2 || '#222'),
  },
  teker: {
    buildTyre: (w) => { const g = new THREE.CylinderGeometry(0.36, 0.36, w, 20); g.rotateZ(Math.PI / 2); return paint(g, '#ffffff'); },
    buildRim: (w) => { const g = new THREE.CylinderGeometry(0.2, 0.2, w + 0.01, 12); g.rotateZ(Math.PI / 2); return paint(g, '#8a9099'); },
  },
  start: { buildGantry: () => ({ group: new THREE.Group(), setLights() {} }) },
  tribun: { buildGrandstand: (len) => { const g = new THREE.Group(); g.add(new THREE.Mesh(box(len, 10, 18, '#9aa0a8'), new THREE.MeshLambertMaterial({ vertexColors: true }))); g.children[0].position.z = 9; return g; } },
  pit: { buildGarage: (team, width) => { const g = new THREE.Group(); const m = new THREE.Mesh(box(width, 9.5, 14, '#c4c9cf'), new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.z = 7; g.add(m); return g; } },
  doga: { propGeo: () => { const g = new THREE.ConeGeometry(3, 9, 6); g.translate(0, 4.5, 0); return paint(g, '#3f6a34'); } },
  sehir: {},
  gokyuzu: {
    buildSky: (theme) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(4600, 16, 8), new THREE.MeshBasicMaterial({ color: theme.sky[1], side: THREE.BackSide, fog: false, depthWrite: false }));
      m.renderOrder = -10;
      return { object: m, update(cam) { m.position.copy(cam.position); } };
    },
    envScene: (theme) => { const s = new THREE.Scene(); s.background = new THREE.Color(theme.sky[1]); return s; },
  },
  arazi: { buildTerrain: () => new THREE.Group() },
  zemin: {
    roadMaterial: () => lam('#3e4146'),
    groundMaterial: (theme) => lam(theme.grass),
    gravelMaterial: () => lam('#c4b08a'),
    runoffMaterial: () => lam('#56595e'),
    pitLaneMaterial: () => lam('#4d5056'),
  },
  kenar: { buildTrackside: () => new THREE.Group() },
};
