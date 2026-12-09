// ZEYNEP ARSLAN — ana karakter 2. Taban model: Microsoft Rocketbox "Female_Adult_04" (MIT), saçı bakır kahve yapıldı.
// Sözleşme: karakterler.js başı. ekle(): modele eklenen parçalar (attach ile kemiğe bağlanır, g uzayında dinlenme pozuna göre).
export const INFO = { id: 'zeynep', ad: 'Zeynep Arslan', yas: 26, meslek: 'Oto tamircisi, elektronik dehası', renk: '#c8692a', boy: 1.70 };
export function ekle(THREE, { attach, P }) {
  // sağ kalçada deri alet çantası, içinden tornavida ve pense sapları
  const hip = P('Bip01_R_Thigh').clone(); const g = new THREE.Group(); g.position.set(hip.x - .01, hip.y + .02, hip.z + .1);
  const leather = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: .55 });
  const orange = new THREE.MeshStandardMaterial({ color: 0xe0661c, roughness: .45 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: .9, roughness: .3 });
  const red = new THREE.MeshStandardMaterial({ color: 0xb3211b, roughness: .5 });
  const bag = new THREE.Mesh(new THREE.BoxGeometry(.11, .14, .045), leather); bag.position.y = -.06; g.add(bag);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(.112, .03, .05), leather); flap.position.y = .005; g.add(flap);
  const sd = new THREE.Mesh(new THREE.CylinderGeometry(.009, .011, .07, 10), orange); sd.position.set(.025, .04, 0); g.add(sd);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(.0025, .0025, .03, 6), steel); sh.position.set(.025, .09, 0); g.add(sh);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.BoxGeometry(.008, .06, .008), red); h.position.set(-.025 + s * .006, .035, 0); h.rotation.z = s * .12; g.add(h); }
  attach('Bip01_R_Thigh', g);
}
