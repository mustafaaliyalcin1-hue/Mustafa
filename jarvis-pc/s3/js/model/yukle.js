// glb → tek geometri. Bütün parçalar birleşir; parça numarası köşe başına yazılır, hareketi gölgelendirici yapar (az çizim çağrısı).
import * as THREE from 'three';
import { GLTFLoader } from '../../../vendor/three/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../../vendor/three/libs/meshopt_decoder.module.js';
const PARCA = /^(Kapi_(?:On|Arka)_(?:Sol|Sag)|Kaput|Bagaj|Cam|Far|Stop|Direksiyon|Gidon|Govde|(?:Teker|Fren)_(?:On|Arka)(?:_(?:Sol|Sag))?)/;
const ISIK = /^(headlight|taillight|signal|Far|Stop)$/;
let yukleyici = null;

// Ortak biriktirici: hem glb hem koddan üretilen modeller bunu doldurur.
export class Yigin {
  constructor() { this.parca = []; this.no = new Map(); this.grup = new Map(); }
  parcaNo(ad) { let n = this.no.get(ad); if (n === undefined) { n = this.parca.length; this.no.set(ad, n); this.parca.push({ ad, kutu: new THREE.Box3(), merkez: new THREE.Vector3(), ac: new THREE.Vector3() }); } return n; }
  // g: geometri, m: modele göre dönüşüm, renk: sRGB Color, o: {doku, uv (Matrix3), saydam, isik, parlak}
  ekle(ad, g, m, renk, o = {}) {
    const n = this.parcaNo(ad), k = (o.saydam ? '~' : '') + (o.doku ? o.doku.uuid : ''), P = g.attributes.position, N = g.attributes.normal, U = o.doku && g.attributes[o.uvAd || 'uv'];
    let s = this.grup.get(k); if (!s) this.grup.set(k, s = { doku: o.doku || null, saydam: !!o.saydam, p: [], n: [], c: [], b: [], u: [], i: [], adet: 0 });
    const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), uv = new THREE.Vector2(), ters = m.determinant() < 0;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.parca[n].kutu.expandByPoint(v); s.p.push(v.x, v.y, v.z);
      if (N) v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); else v.set(0, 1, 0); s.n.push(v.x * 127, v.y * 127, v.z * 127, 0);
      s.c.push(renk.r * 255, renk.g * 255, renk.b * 255, (o.parlak ?? 0.3) * 255); s.b.push(n, o.isik ? 1 : 0, o.saydam ? 1 : 0, 0);
      if (U) { uv.fromBufferAttribute(U, i); if (o.uv) uv.applyMatrix3(o.uv); s.u.push(uv.x, uv.y); } else s.u.push(0, 0);
    }
    const I = g.index, say = I ? I.count : P.count; for (let i = 0; i < say; i += 3) { const a = s.adet + (I ? I.getX(i) : i), b = s.adet + (I ? I.getX(i + 1) : i + 1), c = s.adet + (I ? I.getX(i + 2) : i + 2); ters ? s.i.push(a, c, b) : s.i.push(a, b, c); }
    s.adet += P.count;
  }
  bitir(merkez) { // merkez: dönme ekseni belliyse onu koru
    const L = [...this.grup.values()].sort((a, b) => a.saydam - b.saydam), top = L.reduce((t, s) => t + s.adet, 0), ind = L.reduce((t, s) => t + s.i.length, 0);
    const p = new Float32Array(top * 3), n = new Int8Array(top * 4), c = new Uint8Array(top * 4), b = new Uint8Array(top * 4), u = new Float32Array(top * 2), x = new (top > 65535 ? Uint32Array : Uint16Array)(ind), grup = [];
    let o = 0, k = 0; for (const s of L) { p.set(s.p, o * 3); n.set(s.n, o * 4); c.set(s.c, o * 4); b.set(s.b, o * 4); u.set(s.u, o * 2); for (let i = 0; i < s.i.length; i++) x[k + i] = s.i[i] + o; grup.push({ bas: k, say: s.i.length, doku: s.doku, saydam: s.saydam }); o += s.adet; k += s.i.length; }
    // köken, kutunun ortasına
    const kutu = new THREE.Box3(); for (const q of this.parca) kutu.union(q.kutu); const orta = merkez || kutu.getCenter(new THREE.Vector3()), yari = kutu.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    for (let i = 0; i < top; i++) { p[i * 3] -= orta.x; p[i * 3 + 1] -= orta.y; p[i * 3 + 2] -= orta.z; } for (const q of this.parca) { q.kutu.getCenter(q.merkez).sub(orta); q.kutu.translate(orta.clone().negate()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('aRenk', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aBil', new THREE.BufferAttribute(b, 4)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(new THREE.BufferAttribute(x, 1));
    this.grup.clear(); return { geo: g, gruplar: grup, parcalar: this.parca, yari, orta, ucgen: ind / 3, tepe: top };
  }
}

export async function glbYukle(tanim, adres) {
  yukleyici ||= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const sonuc = await yukleyici.loadAsync(adres), kok = sonuc.scene, y = new Yigin(), renk = new THREE.Color(), dokular = new Map(), atilan = new Set(); kok.updateMatrixWorld(true);
  const parcaAd = o => { for (let k = o; k; k = k.parent) { const m = PARCA.exec(k.name); if (m) return m[1].replace(/^Fren/, 'Teker'); } return 'Govde'; };
  kok.traverse(o => {
    if (!o.isMesh) return; const M = o.material, t = M.map; let ad = parcaAd(o); if (ad === 'Govde' && tanim.malz?.[M.name]) ad = tanim.malz[M.name];
    if (tanim.renk?.[M.name]) renk.set(tanim.renk[M.name]); else if (M.name === 'Boya' && tanim.boya) renk.set(tanim.boya); else renk.copy(M.color); renk.convertLinearToSRGB();
    let doku = null; if (t) { t.updateMatrix(); const k = t.source.uuid; doku = dokular.get(k); if (!doku) { dokular.set(k, doku = t); doku.anisotropy = 4; } else atilan.add(t); } // aynı resim tek doku
    y.ekle(ad, o.geometry, o.matrixWorld, renk, { doku, uv: t ? t.matrix.clone() : null, uvAd: t?.channel ? 'uv' + t.channel : 'uv', saydam: M.transparent, isik: (tanim.isik || ISIK).test(M.name) || ad === 'Far' || ad === 'Stop', parlak: M.name === 'Boya' ? 0.9 : M.transparent ? 1 : M.metalness > 0.6 ? 0.7 : 0.25 });
    o.geometry.dispose(); M.dispose();
  });
  for (const t of atilan) t.dispose();
  const v = y.bitir(); for (const p of v.parcalar) { const a = tanim.ac.find(([r]) => r.test(p.ad)); if (a) p.ac.fromArray(a[1]); }
  for (const g of v.gruplar) if (g.doku) { g.doku.matrixAutoUpdate = false; g.doku.matrix.identity(); }
  return v;
}
