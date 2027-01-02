// Dizinsiz geometrileri tek tampona birleştirir (BufferGeometryUtils'in küçük karşılığı).
import * as THREE from 'three';
export function mergeGeometries(L) {
  const g = new THREE.BufferGeometry(); for (const ad of Object.keys(L[0].attributes)) { const b = L[0].attributes[ad].itemSize, d = new Float32Array(L.reduce((t, x) => t + x.attributes[ad].array.length, 0)); let y = 0; for (const x of L) { d.set(x.attributes[ad].array, y); y += x.attributes[ad].array.length; } g.setAttribute(ad, new THREE.BufferAttribute(d, b)); }
  for (const x of L) x.dispose(); return g;
}
