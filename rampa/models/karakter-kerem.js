// KEREM AKSOY — ana karakter 1. Taban model: Microsoft Rocketbox "Male_Adult_07" (MIT), ceket rengi koyu haki yapıldı.
// Sözleşme: karakterler.js başı. ekle(): modele eklenen parçalar (attach ile kemiğe bağlanır, g uzayında dinlenme pozuna göre).
export const INFO = { id: 'kerem', ad: 'Kerem Aksoy', yas: 34, meslek: 'Eski ralli pilotu, gece kuryesi', renk: '#55663f', boy: 1.84 };
export function ekle(THREE, { attach, P }) {
  // sol bilekte saat: çelik kasa, koyu kadran, deri kayış
  const w = P('Bip01_L_Hand').clone().lerp(P('Bip01_L_Forearm'), .1);
  const g = new THREE.Group(); g.position.copy(w);
  const steel = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: .95, roughness: .25 });
  const strap = new THREE.MeshStandardMaterial({ color: 0x3b2516, roughness: .6 });
  const face = new THREE.MeshPhysicalMaterial({ color: 0x0d1418, roughness: .1, clearcoat: 1 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(.033, .006, 8, 24), strap); band.rotation.y = Math.PI / 2; band.scale.set(1, 1, 1.6); g.add(band);
  const cs = new THREE.Mesh(new THREE.CylinderGeometry(.017, .017, .008, 24), steel); cs.position.set(.033, 0, 0); cs.rotation.z = Math.PI / 2; g.add(cs);
  const dl = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .0025, 24), face); dl.position.set(.0375, 0, 0); dl.rotation.z = Math.PI / 2; g.add(dl);
  attach('Bip01_L_Forearm', g);
}
