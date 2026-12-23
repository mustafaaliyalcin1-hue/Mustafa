// AYÇEKEN · ortak malzeme kiti. SÖZLEŞME: M.al(ad, {renk,...}) önbellekten MeshStandardMaterial döndürür (geometriyi aynı malzemede birleştir!).
// Adlar: tas, koyutas, ahsap, eskiahsap, tuz, yosun, metal, pas, kumas, altin, cam, mercan, kum, yaprak, boya. M.parlak(renk,guc) ışıyan malzeme. Hepsi vertexColors destekler ({vc:true}).
import * as THREE from 'three';
const T = { tas: [0x8b90a3, .92, 0], koyutas: [0x4a5068, .9, 0], ahsap: [0x9a6a45, .8, 0], eskiahsap: [0x5f4b45, .92, 0], tuz: [0xf3e6ee, .45, 0], yosun: [0x4f8f5a, .95, 0], metal: [0x7d8aa0, .4, .8], pas: [0x9c5236, .85, .35], kumas: [0xb5475b, .95, 0], altin: [0xe9b659, .32, .9], cam: [0x9fe6ef, .12, .1], mercan: [0xff7f79, .7, 0], kum: [0xd8c3a0, 1, 0], yaprak: [0x6fbf6b, .7, 0], boya: [0xffffff, .65, 0] };
export function kur(G) {
  const c = new Map();
  return {
    al(ad, o = {}) { const k = ad + JSON.stringify(o); if (c.has(k)) return c.get(k); const [renk, r, m] = T[ad] || T.boya; const x = new THREE.MeshStandardMaterial({ color: o.renk ?? renk, roughness: o.puruz ?? r, metalness: o.metal ?? m, vertexColors: !!o.vc, side: o.cift ? THREE.DoubleSide : THREE.FrontSide, flatShading: !!o.duz }); if (ad === 'cam') { x.transparent = true; x.opacity = .55; } c.set(k, x); return x; },
    parlak(renk, guc = 2) { const k = 'p' + renk + '_' + guc; if (c.has(k)) return c.get(k); const x = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: renk, emissiveIntensity: guc, roughness: .5 }); c.set(k, x); return x; },
  };
}
