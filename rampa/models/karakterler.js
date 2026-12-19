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
//   - st.klip = {d: Map(Mixamo kemik adı → g uzayında dinlenmeden bu yana dönüş), off: Vector3 (kalça kayması, m), w: 0..1}
//     verilirse hazır klip (models/blender/surucu.js kaynak()) bu karaktere aktarılır (biniş/iniş, oturma); w ile karışır.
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
let CURL_SIGN = 1; if (typeof window !== 'undefined') window.__karCurl = v => { CURL_SIGN = v; };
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

// Mixamo (surucu.glb) → Rocketbox kemik adları; ikisinin de dinlenme duruşu T, ikisi de +X'e bakar (g uzayında)
const MIXAMO = { Hips: 'Bip01_Pelvis', Spine: 'Bip01_Spine', Spine1: 'Bip01_Spine1', Spine2: 'Bip01_Spine2', Neck: 'Bip01_Neck', Head: 'Bip01_Head' };
for (const [m, r] of [['Left', 'L'], ['Right', 'R']]) Object.assign(MIXAMO, { [m + 'Shoulder']: `Bip01_${r}_Clavicle`, [m + 'Arm']: `Bip01_${r}_UpperArm`, [m + 'ForeArm']: `Bip01_${r}_Forearm`,
  [m + 'Hand']: `Bip01_${r}_Hand`, [m + 'UpLeg']: `Bip01_${r}_Thigh`, [m + 'Leg']: `Bip01_${r}_Calf`, [m + 'Foot']: `Bip01_${r}_Foot`, [m + 'ToeBase']: `Bip01_${r}_Toe0` });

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

  // hazır klip aktarımı: kemik → Mixamo adı; kalça yüksekliği oranı (surucu.glb kalçası 0.98 m)
  const klipAd = new Map(); for (const k in MIXAMO) if (bones[MIXAMO[k]]) klipAd.set(bones[MIXAMO[k]], k);
  const pelvisY = P('Bip01_Pelvis').y, wrap0 = wrap.position.clone(), KQ = new THREE.Quaternion();
  let KL = null;
  /* kol hizalama: Rocketbox dinlenme pozu tam T değil; klip farkı uygulanmadan önce kemik yönü kaynağın dinlenme yönüne çevrilir (kollar çarpık duruyordu) */
  const HIZA = { RightArm: ['R_UpperArm', 'R_Forearm'], RightForeArm: ['R_Forearm', 'R_Hand'], LeftArm: ['L_UpperArm', 'L_Forearm'], LeftForeArm: ['L_Forearm', 'L_Hand'], RightShoulder: ['R_Clavicle', 'R_UpperArm'], LeftShoulder: ['L_Clavicle', 'L_UpperArm'] };
  const corr = new Map(); let corrDir = null;
  const corrFor = (b, ad) => { if (!KL.dir) return null; if (corrDir !== KL.dir) { corr.clear(); corrDir = KL.dir; }
    if (corr.has(b)) return corr.get(b); let q = null; const h = HIZA[ad], s = KL.dir.get(ad);
    if (h && s && bones['Bip01_' + h[0]] && bones['Bip01_' + h[1]]) { const t = P('Bip01_' + h[1]).clone().sub(P('Bip01_' + h[0])).normalize(); q = new THREE.Quaternion().setFromUnitVectors(t, s); }
    corr.set(b, q); return q; };
  // vekil zincirinin g uzayındaki dönüşü → kemik yerel dönüşü
  const cq = new Map(), D = new THREE.Quaternion(), inv = new THREE.Quaternion();
  const proxyQ = (o, out) => { out.identity(); for (let n = o; n && n !== g; n = n.parent) out.premultiply(n.quaternion); return out; };
  function sync() {
    for (const b of order) {
      const pq = b === root ? rootParentQ : cq.get(b.parent) || rootParentQ;
      const d = drive.get(b);
      let q = cq.get(b); if (!q) { q = new THREE.Quaternion(); cq.set(b, q); }
      const kq = KL && klipAd.has(b) ? KL.d.get(klipAd.get(b)) : null;
      if (d || kq) {
        if (d) { proxyQ(d.p, D); if (d.f) D.multiply(d.f); D.multiply(d.r); } else D.copy(pq).multiply(b.quaternion);
        if (kq) { const ka = klipAd.get(b), cr = ka === 'RightHand' || ka === 'LeftHand' ? corrFor(bones['Bip01_' + ka[0] + '_Forearm'], ka[0] === 'R' ? 'RightForeArm' : 'LeftForeArm') : corrFor(b, ka); KQ.copy(kq); if (cr) KQ.multiply(cr); KQ.multiply(rest.get(b)); if (KL.w >= 1) D.copy(KQ); else D.slerp(KQ, KL.w); }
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

  const A = { t: Math.random() * 10, prev: [0, 0], swing: [0, 0], blink: 2 + Math.random() * 3, blinkT: 0, aimed: false };

  // ---- silah tutuşu: iki kemikli IK (omuz→dirsek→bilek) + parmak kıvırma ----
  // st.aim = { rp, rq, lp, lq }: g uzayında sağ/sol avuç ortası hedefi ve elin vekil dönüşü (dinlenmede kol aşağı, avuç içe bakar)
  const fingers = { R: [], L: [] };
  for (const b of order) { const m = /^Bip01_([RL])_Finger(\d)(\d?)$/.exec(b.name); if (m) fingers[m[1]].push({ b, q0: b.quaternion.clone(), thumb: m[2] === '0', seg: m[3] ? +m[3] : 0 }); }
  const L1 = R.elbows.map(e => e.position.length()), L2 = R.wrists.map(w => w.position.length());
  const _S = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _E = new THREE.Vector3(), _W = new THREE.Vector3(), _d1 = new THREE.Vector3(), _d2 = new THREE.Vector3(),
    _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4(), _qa = new THREE.Quaternion(), _qe = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _gi = new THREE.Matrix4(), _po = new THREE.Vector3();
  const POLE = [new THREE.Vector3(-.35, -1, .75), new THREE.Vector3(-.35, -1, -.75)];
  function ik(k, palm, handQ) {
    const arm = R.arms[k], el = R.elbows[k], wr = R.wrists[k], side = k === 0 ? 1 : -1;
    _S.setFromMatrixPosition(arm.matrixWorld).applyMatrix4(_gi);
    // avuç ortası bileğin (0,-0.085, ∓0.02) yerel noktası: bileği geri çek
    _W.set(0, -.085, -side * .02).applyQuaternion(handQ); _W.subVectors(palm, _W);
    _d.subVectors(_W, _S); const dist = clamp(_d.length(), .08, L1[k] + L2[k] - 1e-3); _d.normalize();
    const cosA = clamp((L1[k] * L1[k] + dist * dist - L2[k] * L2[k]) / (2 * L1[k] * dist), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
    _p.copy(POLE[k]).addScaledVector(_d, -POLE[k].dot(_d)).normalize();
    _E.copy(_S).addScaledVector(_d, cosA * L1[k]).addScaledVector(_p, sinA * L1[k]);
    _W.copy(_S).addScaledVector(_d, dist);
    _d1.subVectors(_E, _S).normalize(); _d2.subVectors(_W, _E).normalize();
    _z.crossVectors(_d1, _d2); if (_z.lengthSq() < 1e-6) _z.crossVectors(_d1, _p); _z.normalize();
    _y.copy(_d1).negate(); _x.crossVectors(_y, _z); _qa.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
    _y.copy(_d2).negate(); _x.crossVectors(_y, _z); _qe.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
    proxyQ(arm.parent, _qp); arm.quaternion.copy(_qp.invert().multiply(_qa));
    el.quaternion.copy(_qa.clone().invert().multiply(_qe));
    wr.quaternion.copy(_qe.clone().invert().multiply(handQ));
  }
  function curl(side, amt, thumb) {
    for (const f of fingers[side]) { f.b.quaternion.copy(f.q0); if (amt <= 0) continue;
      const a = f.thumb ? thumb * (f.seg ? .5 : .25) : amt * (f.seg === 0 ? 1.1 : f.seg === 1 ? 1.25 : .9);
      f.b.quaternion.multiply(_qp.setFromAxisAngle(_z.set(0, 0, 1), CURL_SIGN * a)); }
  }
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
    KL = st.klip && st.klip.w > 0 && st.klip.d ? st.klip : null;
    wrap.position.copy(wrap0); if (KL && KL.off) wrap.position.addScaledVector(KL.off, KL.w * pelvisY / .98);
    if (st.aim && !KL) {
      A.aimed = true; g.updateMatrixWorld(true); _gi.copy(g.matrixWorld).invert();
      ik(0, st.aim.rp, st.aim.rq); g.updateMatrixWorld(true); ik(1, st.aim.lp, st.aim.lq);
    } else if (A.aimed) { A.aimed = false; for (const o of [...R.arms, ...R.elbows, ...R.wrists]) o.rotation.set(0, 0, o === R.elbows[0] || o === R.elbows[1] ? o.rotation.z : 0); }
    sync();
    curl('R', st.aim && !KL ? 1 : 0, .6); curl('L', st.aim && !KL ? (st.aim.fore ? .9 : 1) : 0, .5);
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
