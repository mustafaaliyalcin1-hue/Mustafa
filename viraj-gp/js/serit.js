// Viraj GP · pist boyunca şerit ve dikey duvar geometrisi (world.js ve models/kenar.js ortak kullanır)
import * as THREE from 'three';
import { posAt } from './track.js';

// Pist boyunca yatay şerit: i0 örneğinden count örnek; d0/d1 sabit ya da (i, s) => d; y0/y1 yükseklik;
// UV: u 0 (d0 kenarı) → 1 (d1 kenarı), v her vPer metrede 1 artar. opts.flat: normaller yukarı.
export function ribbon(t, i0, count, d0, d1, y0, y1, vPer, opts = {}) {
  const pos = [], uv = [], idx = [];
  const p = {};
  let v = 0;
  for (let c = 0; c <= count; c++) {
    const i = (i0 + c) % t.N;
    const s = i * t.step;
    const a = typeof d0 === 'function' ? d0(i, s) : d0, b = typeof d1 === 'function' ? d1(i, s) : d1;
    posAt(t, s, a, p); pos.push(p.x, y0, p.z);
    posAt(t, s, b, p); pos.push(p.x, y1, p.z);
    uv.push(0, v, 1, v);
    v += t.step / vPer;
    if (c < count) { const k = c * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  // yukarı bakan yüzler için sırayı kontrol et
  g.computeVertexNormals();
  const ny = g.attributes.normal.array[1];
  if (opts.flat && ny < 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const tmp = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = tmp; } g.computeVertexNormals(); }
  if (opts.flat) { const n = g.attributes.normal.array; for (let k = 0; k < n.length; k += 3) { n[k] = 0; n[k + 1] = 1; n[k + 2] = 0; } }
  return g;
}

// Dikey duvar (bariyer): her örnekte d = dFn(i), yükseklik h; kindFn(i) malzeme grubu (0,1,...).
// UV: u pist boyunca her vPer metrede 1 artar, v 0 (alt) → 1 (üst). İki yüzlü malzeme gerekir.
export function wallGeo(t, dFn, h, kindFn, vPer) {
  const pos = [], uv = [], idx = [];
  const p = {};
  let u = 0, prevKind = -1, groupStart = 0;
  const groups = [];
  for (let c = 0; c <= t.N; c++) {
    const i = c % t.N, s = i * t.step;
    posAt(t, s, dFn(i), p);
    pos.push(p.x, 0, p.z, p.x, h, p.z);
    uv.push(u, 0, u, 1);
    u += t.step / vPer;
    if (c < t.N) {
      const k = kindFn(i);
      if (k !== prevKind) { if (prevKind >= 0) groups.push([groupStart, idx.length - groupStart, prevKind]); groupStart = idx.length; prevKind = k; }
      const q = c * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
    }
  }
  groups.push([groupStart, idx.length - groupStart, prevKind]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  for (const [st, cnt, m] of groups) g.addGroup(st, cnt, m);
  g.computeVertexNormals();
  return g;
}
