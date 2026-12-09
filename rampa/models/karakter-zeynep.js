// ============================================================
//  ZEYNEP ARSLAN — ana karakter 2 (GEÇİCİ ŞABLON: ajan bu dosyayı gerçekçi modelle değiştirecek)
//  Sözleşme: karakterler.js başındaki SÖZLEŞME.
// ============================================================
export const INFO = { id: 'zeynep', ad: 'Zeynep Arslan', yas: 26, meslek: 'Oto tamircisi, elektronik dehası', renk: '#d9772b' };

export function build(THREE, K, g, opt = {}) {
  const M = {
    skin: K.skinMat(THREE, 0xc99474),
    tee: K.clothMat(THREE, 'pamuk', 0xe8e4dc, [3, 3]),
    jacket: K.clothMat(THREE, 'kanvas', 0x3b4a35, [4, 4]),
    jeans: K.clothMat(THREE, 'kot', 0x2c3e5c, [3, 6]),
    sole: new THREE.MeshStandardMaterial({ color: 0xece9e2, roughness: .7 }),
    shoe: K.clothMat(THREE, 'deri', 0x3a2a1e, [2, 2]),
  };
  const m = { hipY: .95, hipW: .095, thigh: .45, shin: .44, shoulderY: 1.5, shoulderW: .2, upper: .3, fore: .27, neckY: 1.58, headY: 1.7 };
  const R = K.rig(THREE, g, m);
  // gövde (pelvis yerelinde, y=0 kalça)
  K.add(THREE, R.pelvis, K.loft(THREE, [
    { y: -.12, w: .15, d: .09, dB: .11 }, { y: 0, w: .17, d: .1, dB: .12 }, { y: .12, w: .155, d: .095, dB: .1 },
  ], { cap0: true }), M.jeans);
  K.add(THREE, R.spine, K.loft(THREE, [
    { y: 0, w: .15, d: .095, dB: .1 }, { y: .15, w: .155, d: .1, dB: .1 }, { y: .3, w: .18, d: .12, dB: .11 }, { y: .42, w: .2, d: .12, dB: .11 }, { y: .5, w: .17, d: .08, dB: .09 }, { y: .54, w: .07, d: .06 },
  ], { cap1: true }), M.jacket);
  K.add(THREE, R.neck, new THREE.CylinderGeometry(.055, .06, .14, 20), M.skin, 0, .02, 0);
  const H = K.sculptHead(THREE, { r: .1 });
  K.add(THREE, R.head, H.geo, M.skin);
  const em = K.eyeMat(THREE, 0x4a3420);
  for (const e of H.eyes) K.add(THREE, R.head, new THREE.SphereGeometry(.012, 20, 14), em, e.pos.x, e.pos.y, e.pos.z);
  for (let k = 0; k < 2; k++) {
    const s = k ? -1 : 1;
    K.add(THREE, R.arms[k], K.loft(THREE, [{ y: .02, w: .06, d: .06 }, { y: -.15, w: .055, d: .055 }, { y: -.3, w: .045, d: .045 }], { cap0: true }), M.jacket);
    K.add(THREE, R.elbows[k], K.loft(THREE, [{ y: .01, w: .045, d: .045 }, { y: -.27, w: .033, d: .03 }]), M.jacket);
    R.wrists[k].add(K.hand(THREE, M.skin, s));
    K.add(THREE, R.legs[k], K.loft(THREE, [{ y: 0, w: .08, d: .085 }, { y: -.45, w: .055, d: .055 }]), M.jeans);
    K.add(THREE, R.knees[k], K.loft(THREE, [{ y: 0, w: .055, d: .055 }, { y: -.44, w: .045, d: .045 }]), M.jeans);
    const sh = K.shoe(THREE, M.shoe, M.sole); sh.position.set(.04, -.07, 0); R.ankles[k].add(sh);
  }
}
