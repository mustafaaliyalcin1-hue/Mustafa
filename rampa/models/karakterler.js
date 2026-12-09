// ============================================================
//  KAÇAK PLAKA · ANA KARAKTERLER — hazır gerçekçi modeller + iskelet sürücüsü + animasyon
//
//  Modeller: Microsoft Rocketbox Avatar Library (MIT lisansı), glTF'e çevrildi, dokular 1024 px.
//  Lisans ve kaynak: rampa/models/karakterler/LISANS.md
//
//  SÖZLEŞME (index.html buna güvenir):
//   - await yukle() modelleri bir kez indirir; sonra olustur(THREE, id, opt, g) eşzamanlı çalışır.
//   - Karakter g grubunun içine kurulur: +X'e bakar, Y yukarı, +Z sağ el; ayaklar y=0. Birim metre.
//   - g.userData.arms = [sağ omuz, sol omuz] — rotation.z>0 kolu öne kaldırır (x ile yana).
//     El ortası omuz pivotunun ~0.6 m altında (silah sağ kolun yerel (0,-0.6,0) noktasına takılır).
//   - g.userData.legs = [sağ kalça, sol kalça] — rotation.z>0 bacağı öne atar.
//   - g.userData.tick(dt, {sp, run, armed}) her karede: diz, dirsek, gövde, nefes, baş, göz kırpma;
//     ardından bu "vekil" eklemlerin dönüşleri gerçek kemiklere aktarılır.
//   - g.userData.dispose() modelin kopyasını kaldırır (geometri/doku paylaşılır, silinmez).
// ============================================================

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import * as KEREM from './karakter-kerem.js';
import * as ZEYNEP from './karakter-zeynep.js';

export const KARAKTERLER = [KEREM.INFO, ZEYNEP.INFO];
const MODS = { kerem: KEREM, zeynep: ZEYNEP };
const ASSET = {};
let loading = null;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function hazir() { return KARAKTERLER.every(c => ASSET[c.id]); }
export function yukle() {
  if (loading) return loading;
  const base = new URL('./karakterler/', import.meta.url).href, L = new GLTFLoader();
  loading = Promise.all(KARAKTERLER.map(c => L.loadAsync(base + c.id + '.glb').then(gl => { ASSET[c.id] = gl; })));
  return loading;
}

// iskelet eşlemesi: vekil eklem → Rocketbox (3ds Max Biped) kemiği; 3. sütun: T duruşu düzeltmesi (1 sağ kol, 2 sol kol)
const MAP = [
  ['pelvis', 'Bip01_Pelvis'], ['spine', 'Bip01_Spine'], ['chest', 'Bip01_Spine2'], ['neck', 'Bip01_Neck'], ['head', 'Bip01_Head'],
  ['arm0', 'Bip01_R_UpperArm', 1], ['elbow0', 'Bip01_R_Forearm', 1], ['wrist0', 'Bip01_R_Hand', 1],
  ['arm1', 'Bip01_L_UpperArm', 2], ['elbow1', 'Bip01_L_Forearm', 2], ['wrist1', 'Bip01_L_Hand', 2],
  ['leg0', 'Bip01_R_Thigh'], ['knee0', 'Bip01_R_Calf'], ['ankle0', 'Bip01_R_Foot'],
  ['leg1', 'Bip01_L_Thigh'], ['knee1', 'Bip01_L_Calf'], ['ankle1', 'Bip01_L_Foot'],
];

export function olustur(THREE, id, opt = {}, g) {
  const C = MODS[id] || KEREM, gl = ASSET[C.INFO.id];
  g = g || new THREE.Group();
  if (!gl) throw new Error('karakter yüklenmedi: ' + id);
  const model = SkeletonUtils.clone(gl.scene);
  const wrap = new THREE.Group(); wrap.name = 'karakter-' + C.INFO.id; wrap.add(model);
  // model +Z'ye bakıyor: +X'e çevir, boyu ayarla, ayakları y=0'a indir
  wrap.rotation.y = Math.PI / 2;
  model.updateMatrixWorld(true);
  const box0 = new THREE.Box3().setFromObject(model, true), h0 = box0.max.y - box0.min.y;
  const s = (C.INFO.boy || 1.8) / h0; wrap.scale.setScalar(s); wrap.position.y = -box0.min.y * s;
  g.add(wrap);

  const bones = {}, order = [];
  model.traverse(o => {
    if (o.isBone) { bones[o.name] = o; order.push(o); }
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; }
  });
  // karakter (g) uzayında dinlenme dönüşleri ve konumları
  g.updateMatrixWorld(true);
  const gInv = new THREE.Matrix4().copy(g.matrixWorld).invert(), gQinv = new THREE.Quaternion();
  { const p = new THREE.Vector3(), sc = new THREE.Vector3(); gInv.decompose(p, gQinv, sc); }
  const rest = new Map(), restPos = new Map();
  for (const b of order) {
    const q = new THREE.Quaternion(); b.getWorldQuaternion(q); rest.set(b, gQinv.clone().multiply(q));
    restPos.set(b, new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(gInv));
  }
  const root = order[0], rootParentQ = gQinv.clone().multiply(root.parent.getWorldQuaternion(new THREE.Quaternion()));
  const P = n => restPos.get(bones[n]);

  // T duruşundaki kolları aşağı indiren düzeltme (kol + önkol + el birlikte döner)
  const fix = [null, new THREE.Quaternion(), new THREE.Quaternion()];
  for (const [k, side] of [[1, 'R'], [2, 'L']]) {
    const d = P('Bip01_' + side + '_Forearm').clone().sub(P('Bip01_' + side + '_UpperArm')).normalize();
    const out = side === 'R' ? 1 : -1, tgt = new THREE.Vector3(0, -1, out * .12).normalize();
    fix[k].setFromUnitVectors(d, tgt);
  }

  // vekil eklemler (index.html ve tick bunları döndürür)
  const R = {};
  const grp = (parent, pos) => { const o = new THREE.Group(); o.position.copy(pos); parent.add(o); return o; };
  const at = (n, from) => P(n).clone().sub(P(from));
  R.pelvis = grp(g, P('Bip01_Pelvis'));
  R.spine = grp(R.pelvis, at('Bip01_Spine', 'Bip01_Pelvis'));
  R.chest = grp(R.spine, at('Bip01_Spine2', 'Bip01_Spine'));
  R.neck = grp(R.chest, at('Bip01_Neck', 'Bip01_Spine2'));
  R.head = grp(R.neck, at('Bip01_Head', 'Bip01_Neck'));
  R.arms = []; R.elbows = []; R.wrists = []; R.legs = []; R.knees = []; R.ankles = [];
  for (const side of ['R', 'L']) {
    const ua = P('Bip01_' + side + '_UpperArm'), fa = P('Bip01_' + side + '_Forearm'), hd = P('Bip01_' + side + '_Hand');
    const a = grp(R.chest, at('Bip01_' + side + '_UpperArm', 'Bip01_Spine2'));
    const e = grp(a, new THREE.Vector3(0, -fa.distanceTo(ua), 0));
    const w = grp(e, new THREE.Vector3(0, -hd.distanceTo(fa), 0));
    R.arms.push(a); R.elbows.push(e); R.wrists.push(w);
    const th = P('Bip01_' + side + '_Thigh'), ca = P('Bip01_' + side + '_Calf'), ft = P('Bip01_' + side + '_Foot');
    const l = grp(g, th), kn = grp(l, ca.clone().sub(th)), an = grp(kn, ft.clone().sub(ca));
    R.legs.push(l); R.knees.push(kn); R.ankles.push(an);
  }
  const proxy = { pelvis: R.pelvis, spine: R.spine, chest: R.chest, neck: R.neck, head: R.head, arm0: R.arms[0], arm1: R.arms[1], elbow0: R.elbows[0], elbow1: R.elbows[1], wrist0: R.wrists[0], wrist1: R.wrists[1], leg0: R.legs[0], leg1: R.legs[1], knee0: R.knees[0], knee1: R.knees[1], ankle0: R.ankles[0], ankle1: R.ankles[1] };
  const drive = new Map();
  for (const [p, b, f] of MAP) if (bones[b]) drive.set(bones[b], { p: proxy[p], f: f ? fix[f] : null, r: rest.get(bones[b]) });

  // vekil zincirinin g uzayındaki dönüşü → kemik yerel dönüşü
  const cq = new Map(), D = new THREE.Quaternion(), inv = new THREE.Quaternion();
  const proxyQ = (o, out) => { out.identity(); for (let n = o; n && n !== g; n = n.parent) out.premultiply(n.quaternion); return out; };
  function sync() {
    for (const b of order) {
      const pq = b === root ? rootParentQ : cq.get(b.parent) || rootParentQ;
      const d = drive.get(b);
      let q = cq.get(b); if (!q) { q = new THREE.Quaternion(); cq.set(b, q); }
      if (d) {
        proxyQ(d.p, D); if (d.f) D.multiply(d.f); D.multiply(d.r);
        inv.copy(pq).invert(); b.quaternion.copy(inv.multiply(D)); q.copy(D);
      } else q.copy(pq).multiply(b.quaternion);
    }
  }

  // eklentiler (karakter dosyası: saat, alet çantası...): g uzayında dinlenme pozuna göre verilir, kemikle birlikte hareket eder
  const extras = [];
  const attach = (boneName, obj) => { const b = bones[boneName]; if (!b) return; g.add(obj); extras.push({ b, obj, off: obj.position.clone(), q0: obj.quaternion.clone(), r: rest.get(b), p0: restPos.get(b) }); };
  const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpI = new THREE.Quaternion(), gi = new THREE.Matrix4();
  function syncExtras() {
    if (!extras.length) return;
    g.updateMatrixWorld(true); gi.copy(g.matrixWorld).invert();
    for (const e of extras) {
      tmpQ.copy(cq.get(e.b)).multiply(tmpI.copy(e.r).invert());   // kemiğin dinlenmeden bu yana dönüşü
      tmpV.setFromMatrixPosition(e.b.matrixWorld).applyMatrix4(gi);
      e.obj.position.copy(e.off).sub(e.p0).applyQuaternion(tmpQ).add(tmpV);
      e.obj.quaternion.copy(tmpQ).multiply(e.q0);
    }
  }

  // göz kırpma: göz kapağı kemikleri
  const lids = ['Bip01_LEyeBlinkTop', 'Bip01_REyeBlinkTop'].map(n => bones[n]).filter(Boolean);
  const lidRest = lids.map(b => b.position.clone());

  const A = { t: Math.random() * 10, prev: [0, 0], swing: [0, 0], blink: 2 + Math.random() * 3, blinkT: 0 };
  // yaya modülünün (yayalar.js) kayıt bilgisi kalmışsa sil: onun userData.rig/yaya alanları bu iskeletle uyuşmaz
  delete g.userData.rig; delete g.userData.yaya;
  g.userData.arms = R.arms; g.userData.legs = R.legs; g.userData.anaRig = R; g.userData.karakter = C.INFO.id;
  g.userData.tick = (dt, st = {}) => {
    dt = Math.min(dt || 1 / 60, .1); A.t += dt;
    const sp = Math.abs(st.sp || 0), run = !!st.run && sp > 3, moving = sp > .1;
    for (let k = 0; k < 2; k++) {
      const a = R.legs[k].rotation.z, da = (a - A.prev[k]) / dt; A.prev[k] = a;
      let bend;
      if (a > 1.1) bend = 1.5;                                     // oturma
      else if (!moving) bend = .03;
      else { const amp = run ? .55 : .42, x = clamp(a / amp, -1, 1); bend = da > 0 ? (run ? 1.3 : .7) * (1 - x * x) + .1 : .08 + (run ? .18 : .06) * Math.max(0, -x); }
      A.swing[k] = lerp(A.swing[k], bend, 1 - Math.exp(-dt * 20));
      R.knees[k].rotation.z = -A.swing[k];
      R.ankles[k].rotation.z = a > 1.1 ? 0 : clamp(-(a - A.swing[k]) * .65, -.6, .5);
    }
    for (let k = 0; k < 2; k++) {
      const armUp = R.arms[k].rotation.z;
      const want = st.armed ? (k === 0 ? 0 : .25) : moving ? (run ? 1.35 : .25 + Math.max(0, armUp) * .45) : .12;
      R.elbows[k].rotation.z = lerp(R.elbows[k].rotation.z, want, 1 - Math.exp(-dt * 14));
    }
    const lean = run ? .14 : moving ? .035 : 0, hipTw = moving ? (R.legs[0].rotation.z - R.legs[1].rotation.z) * .1 : 0;
    R.spine.rotation.z = lerp(R.spine.rotation.z, -lean, 1 - Math.exp(-dt * 6));
    R.pelvis.rotation.y = hipTw; R.chest.rotation.y = -hipTw * 1.6;
    R.chest.rotation.z = Math.sin(A.t * (run ? 5 : moving ? 2.6 : 1.5)) * .012;   // nefes
    R.pelvis.rotation.x = moving ? Math.sin(A.t * (run ? 9 : 6)) * .025 : Math.sin(A.t * .7) * .01;
    R.head.rotation.y = moving ? hipTw * .8 : Math.sin(A.t * .45) * .22 * Math.max(0, Math.sin(A.t * .13));
    R.neck.rotation.z = lean * .5;
    sync();
    if (lids.length) {
      A.blink -= dt; if (A.blink < 0) { A.blinkT = .13; A.blink = 2.2 + Math.random() * 4; }
      A.blinkT = Math.max(0, A.blinkT - dt);
      const c = A.blinkT > 0 ? Math.sin((1 - A.blinkT / .13) * Math.PI) : 0;
      lids.forEach((b, i) => { b.position.copy(lidRest[i]); b.position.y -= c * (C.INFO.kapak || 0); });
    }
    syncExtras();
  };
  g.userData.dispose = () => { g.remove(wrap); for (const e of extras) g.remove(e.obj); for (const o of Object.values(proxy)) if (o.parent === g) g.remove(o); };
  if (C.ekle) C.ekle(THREE, { g, bones, attach, P });
  g.userData.tick(1 / 60, {});
  return g;
}
