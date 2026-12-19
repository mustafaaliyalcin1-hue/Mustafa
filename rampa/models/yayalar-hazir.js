// ============================================================
//  KAÇAK PLAKA · YAYALAR (hazır gerçekçi modeller)
//
//  Modeller: Microsoft Rocketbox Avatar Library (MIT lisansı), glTF'e çevrildi, dokular 512 px WebP,
//  geometri meshopt ile sıkıştırıldı. Kaynak ve lisans: rampa/models/yayalar/LISANS.md
//
//  Nasıl çalışır: rampa/models/yayalar.js kişiyi kodla kurar ve oyun hemen başlar. Bu modül modelleri
//  arka planda indirir, sonra her kişiyi AYNI grubun içinde gerçek modele çevirir (setProvider).
//  Sözleşme yayalar.js ile aynıdır: +X'e bakar, ayaklar y=0, userData.arms/legs (rotation.z>0 öne),
//  userData.rig {hips, spine, head, ua, fa, th, sh, phone}, userData.pose(durum, dt, hız).
//  İskelet sürücüsü ana karakterlerinkiyle aynı yöntemdir (rampa/models/karakterler.js): vekil eklemler
//  döndürülür, dönüşler Rocketbox (3ds Max Biped) kemiklerine aktarılır.
// ============================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
// yürüme/koşma/bekleme/telefon/konuşma hareketleri mali'nin Blender paketindeki surucu.glb kliplerinden (Mixamo) aktarılır;
// klip kaynağı yüklenmezse yayalar.js'nin kodla yapılan pozları kalır
let KAY = null;
import('./blender/surucu.js?v=20261219a').then(m => m.hazir.then(ok => { if (ok) KAY = m.kaynak(); })).catch(e => console.warn('yaya klipleri', e));
const KLIP = { walk: 'Yuru', run: 'Kos', phone: 'Telefona_Bak', talk: 'Konus', hands: 'Eller_Yukari', idle: 'Bekle', sit: 'Surus_Otur', seatHands: 'Otur_Eller_Yukari', thrown: 'Disari_Atil', getup: 'Yerde_Kalk', punch: 'Yumruk' };
const TEK = new Set(['Disari_Atil', 'Yerde_Kalk', 'Yumruk']); // bir kez oynar, sonda durur
const MIXAMO = { Hips: 'Bip01_Pelvis', Spine: 'Bip01_Spine', Spine1: 'Bip01_Spine1', Spine2: 'Bip01_Spine2', Neck: 'Bip01_Neck', Head: 'Bip01_Head' };
for (const [m, r] of [['Left', 'L'], ['Right', 'R']]) Object.assign(MIXAMO, { [m + 'Shoulder']: `Bip01_${r}_Clavicle`, [m + 'Arm']: `Bip01_${r}_UpperArm`, [m + 'ForeArm']: `Bip01_${r}_Forearm`,
  [m + 'Hand']: `Bip01_${r}_Hand`, [m + 'UpLeg']: `Bip01_${r}_Thigh`, [m + 'Leg']: `Bip01_${r}_Calf`, [m + 'Foot']: `Bip01_${r}_Foot`, [m + 'ToeBase']: `Bip01_${r}_Toe0` });

// id: dosya adı · rol: yayalar.js rolü · k: kadın · c: çocuk
export const KATALOG = [
  { id: 'Male_Adult_01' }, { id: 'Male_Adult_02' }, { id: 'Male_Adult_04' }, { id: 'Male_Adult_06' }, { id: 'Male_Adult_08' }, { id: 'Male_Adult_11' }, { id: 'Male_Adult_13' },
  { id: 'Female_Adult_01', k: 1 }, { id: 'Female_Adult_02', k: 1 }, { id: 'Female_Adult_05', k: 1 }, { id: 'Female_Adult_07', k: 1 }, { id: 'Female_Adult_09', k: 1 }, { id: 'Female_Adult_11', k: 1 }, { id: 'Female_Adult_14', k: 1 },
  { id: 'Male_Child_01', c: 1 }, { id: 'Female_Child_01', k: 1, c: 1 },
  { id: 'Police_Male_05', rol: ['polis', 'trafik'] }, { id: 'Police_Male_06', rol: ['polis', 'trafik'] }, { id: 'Security_Female_01', k: 1, rol: ['polis', 'trafik', 'gorevli'] },
  { id: 'Medical_Male_03', rol: ['doktor'] }, { id: 'Medical_Female_02', k: 1, rol: ['doktor'] },
  { id: 'Medical_Male_01', rol: ['hemsire', 'saglik'] }, { id: 'Medical_Female_01', k: 1, rol: ['hemsire', 'saglik'] },
  { id: 'Construction_Male_02', rol: ['isci'] }, { id: 'Construction_Female_01', k: 1, rol: ['isci'] }, { id: 'Chef_Female_01', k: 1, rol: ['asci', 'garson', 'satici'] },
  { id: 'Business_Male_01', rol: ['is', 'muhabir'] }, { id: 'Business_Female_01', k: 1, rol: ['is', 'muhabir'] },
  { id: 'Security_Male_01', rol: ['gorevli', 'kacakci'] },
];
const ASSET = {};
let loading = null;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function yukle() {
  if (loading) return loading;
  const base = new URL('./yayalar/', import.meta.url).href, L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
  // önce siviller (sokakta hemen görünenler), sonra meslekler; biri inmezse o model atlanır
  loading = Promise.all(KATALOG.map(c => L.loadAsync(base + c.id + '.glb').then(gl => { ASSET[c.id] = gl; prep(gl); }).catch(e => console.warn('yaya modeli yok', c.id, e))));
  return loading;
}
function prep(gl) {
  gl.scene.traverse(o => {
    if (!o.isMesh) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) { if (m.map) m.map.anisotropy = 4; m.envMapIntensity = 0.8; if (m.normalScale) m.normalScale.set(1, 1); }
  });
}

// yayalar.js seçenekleri (rol, kadın/erkek, çocuk, tohum) → katalogdan model
function sec(o) {
  const have = KATALOG.filter(c => ASSET[c.id]);
  if (!have.length) return null;
  const seed = Math.abs((o.seed || 1) * 2654435761 | 0), fem = !!o.fem, kid = o.age === 'cocuk';
  let pool = [];
  if (o.role) pool = have.filter(c => c.rol && c.rol.includes(o.role));
  if (pool.length) { const f = pool.filter(c => !!c.k === fem); if (f.length) pool = f; else if (!/polis|trafik|doktor|hemsire|saglik|isci/.test(o.role)) pool = []; }
  if (!pool.length && kid) pool = have.filter(c => c.c);
  if (!pool.length) { pool = have.filter(c => !c.rol && !c.c && !!c.k === fem); if (!pool.length) pool = have.filter(c => !c.rol && !c.c); }
  return pool[seed % pool.length];
}

const MAP = [
  ['pelvis', 'Bip01_Pelvis'], ['spine', 'Bip01_Spine'], ['chest', 'Bip01_Spine2'], ['neck', 'Bip01_Neck'], ['head', 'Bip01_Head'],
  ['arm0', 'Bip01_R_UpperArm', 1], ['elbow0', 'Bip01_R_Forearm', 1], ['wrist0', 'Bip01_R_Hand', 1],
  ['arm1', 'Bip01_L_UpperArm', 2], ['elbow1', 'Bip01_L_Forearm', 2], ['wrist1', 'Bip01_L_Hand', 2],
  ['leg0', 'Bip01_R_Thigh'], ['knee0', 'Bip01_R_Calf'], ['ankle0', 'Bip01_R_Foot'],
  ['leg1', 'Bip01_L_Thigh'], ['knee1', 'Bip01_L_Calf'], ['ankle1', 'Bip01_L_Foot'],
];
const PHONE = (() => { const g = new THREE.BoxGeometry(0.012, 0.15, 0.075); const m = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3, metalness: 0.4 }); return { g, m }; })();

// Kodla kurulmuş kişiyi (g) aynı grupta gerçek modele çevir
export function yukselt(g) {
  const Y = g.userData.yaya; if (!Y || Y.hazir) return false;
  const C = sec(Y.o || {}); if (!C) return false;
  const gl = ASSET[C.id];
  // eski kodla çizilmiş gövdeyi kaldır (gruba sonradan eklenen eşyalar, ör. muhabir kamerası, kalır)
  const old = g.userData.rig && g.userData.rig.hips; if (old && old.parent === g) g.remove(old);
  const sc0 = g.scale.clone(); g.scale.set(1, 1, 1); const rot0 = g.rotation.clone(), pos0 = g.position.clone(); g.rotation.set(0, 0, 0); g.position.set(0, 0, 0);
  const par = g.parent; if (par) par.remove(g);
  g.updateMatrixWorld(true);

  const model = SkeletonUtils.clone(gl.scene);
  const wrap = new THREE.Group(); wrap.name = 'yaya-' + C.id; wrap.add(model);
  wrap.rotation.y = Math.PI / 2; // model +Z'ye bakıyor → +X
  model.updateMatrixWorld(true);
  const box0 = new THREE.Box3().setFromObject(model, true), h0 = box0.max.y - box0.min.y;
  const target = C.c ? 1.45 : 1.8; // g.scale (yayalar.js boy çeşitliliği) bunun üstüne uygulanır
  const s = target / h0 / (C.c ? Math.max(0.55, Y.o?.h || 1) : 1);
  wrap.scale.setScalar(s); wrap.position.y = -box0.min.y * s;
  g.add(wrap);
  const bones = {}, order = [], skinned = [];
  model.traverse(o => {
    if (o.isBone) { bones[o.name.replace(/^Bip0\d_/, 'Bip01_')] = o; order.push(o); } // çocuklarda iskelet adı Bip02_
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; skinned.push(o); }
  });
  g.updateMatrixWorld(true);
  const gInv = new THREE.Matrix4().copy(g.matrixWorld).invert(), gQinv = new THREE.Quaternion();
  { const p = new THREE.Vector3(), sc = new THREE.Vector3(); gInv.decompose(p, gQinv, sc); }
  const rest = new Map(), restPos = new Map();
  for (const b of order) {
    const q = new THREE.Quaternion(); b.getWorldQuaternion(q); rest.set(b, gQinv.clone().multiply(q));
    restPos.set(b, new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(gInv));
  }
  const root = order[0], rootParentQ = gQinv.clone().multiply(root.parent.getWorldQuaternion(new THREE.Quaternion()));
  const P = n => restPos.get(bones[n]) || new THREE.Vector3();
  const fix = [null, new THREE.Quaternion(), new THREE.Quaternion()];
  for (const [k, side] of [[1, 'R'], [2, 'L']]) {
    const d = P('Bip01_' + side + '_Forearm').clone().sub(P('Bip01_' + side + '_UpperArm')).normalize();
    const out = side === 'R' ? 1 : -1, tgt = new THREE.Vector3(0, -1, out * .1).normalize();
    fix[k].setFromUnitVectors(d, tgt);
  }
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
    const l = grp(R.pelvis, th.clone().sub(P('Bip01_Pelvis'))), kn = grp(l, ca.clone().sub(th)), an = grp(kn, ft.clone().sub(ca));
    R.legs.push(l); R.knees.push(kn); R.ankles.push(an);
  }
  const proxy = { pelvis: R.pelvis, spine: R.spine, chest: R.chest, neck: R.neck, head: R.head, arm0: R.arms[0], arm1: R.arms[1], elbow0: R.elbows[0], elbow1: R.elbows[1], wrist0: R.wrists[0], wrist1: R.wrists[1], leg0: R.legs[0], leg1: R.legs[1], knee0: R.knees[0], knee1: R.knees[1], ankle0: R.ankles[0], ankle1: R.ankles[1] };
  const drive = new Map();
  for (const [p, b, f] of MAP) if (bones[b]) drive.set(bones[b], { p: proxy[p], f: f ? fix[f] : null, r: rest.get(bones[b]) });
  const klipAd = new Map(); for (const k in MIXAMO) if (bones[MIXAMO[k]]) klipAd.set(bones[MIXAMO[k]], k);
  const KQ = new THREE.Quaternion(); let KL = null;
  /* kol hizalama (karakterler.js ile aynı): Rocketbox dinlenme pozu tam T değil, kollar çarpık duruyordu */
  const HIZA = { RightArm: ['R_UpperArm', 'R_Forearm'], RightForeArm: ['R_Forearm', 'R_Hand'], LeftArm: ['L_UpperArm', 'L_Forearm'], LeftForeArm: ['L_Forearm', 'L_Hand'], RightShoulder: ['R_Clavicle', 'R_UpperArm'], LeftShoulder: ['L_Clavicle', 'L_UpperArm'] };
  const corr = new Map(); let corrDir = null;
  const corrFor = (b, ad) => { if (!KL.dir || !b) return null; if (corrDir !== KL.dir) { corr.clear(); corrDir = KL.dir; }
    if (corr.has(b)) return corr.get(b); let q = null; const h = HIZA[ad], s = KL.dir.get(ad);
    if (h && s && bones['Bip01_' + h[0]] && bones['Bip01_' + h[1]]) { const t = P('Bip01_' + h[1]).clone().sub(P('Bip01_' + h[0])).normalize(); q = new THREE.Quaternion().setFromUnitVectors(t, s); }
    corr.set(b, q); return q; };
  const cq = new Map(), D = new THREE.Quaternion(), inv = new THREE.Quaternion();
  const proxyQ = (o, out) => { out.identity(); for (let n = o; n && n !== g; n = n.parent) out.premultiply(n.quaternion); return out; };
  // yalnızca sürülen kemikler ve onların alt kemikleri hesaplanır (parmaklar, yüz kemikleri dinlenmede kalır)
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
  const phone = new THREE.Mesh(PHONE.g, PHONE.m); phone.position.set(0.03, -0.08, -0.02); phone.rotation.z = 0.25; phone.visible = false; R.wrists[0].add(phone);

  // yayalar.js pozlarının kullandığı adlar
  const hipY = R.pelvis.position.y, wrapY = wrap.position.y;
  const rig = { hips: R.pelvis, spine: R.spine, chest: R.chest, head: R.head, ua: R.arms, fa: R.elbows, th: R.legs, sh: R.knees, phone, ankles: R.ankles, wrists: R.wrists };
  Object.assign(Y, {
    hazir: C.id, hipY, meshes: [], lod: -1,
    kw: 0, kt: Math.random() * 3,
    after: (dt, st) => {
      // ayak bileği: ayağı yere paralel tut; kalça inip kalkınca model de iner
      for (let k = 0; k < 2; k++) { const a = R.legs[k].rotation.z, kn = R.knees[k].rotation.z; R.ankles[k].rotation.z = a > 1.1 ? 0 : clamp(-(a + kn) * 0.8, -0.7, 0.6); }
      wrap.position.y = wrapY + (R.pelvis.position.y - hipY);
      // hazır klip: duruma göre (yürü, koş, bekle, telefon, konuş); başka pozlarda (otur, yere düş, el salla...) kodla yapılan poz
      const ad = KAY ? KLIP[st || 'idle'] : null; dt = Math.min(dt || 1 / 60, .25);
      Y.kw = clamp(Y.kw + (ad ? 1 : -1) * dt / .25, 0, 1); KL = null;
      if (ad && ad !== Y.kAd) { Y.kAd = ad; Y.kt = TEK.has(ad) ? 0 : Y.kt; }
      if (KAY && Y.kw > 0 && Y.kAd) { const D0 = KAY.sure(Y.kAd); Y.kt += dt;
        const tm = Y.kAd === 'Yuru' || Y.kAd === 'Kos' ? ((Y.cyc / (2 * Math.PI)) % 1 + 1) % 1 * D0 : TEK.has(Y.kAd) ? Math.min(Y.kt, D0 - .01) : Y.kt % D0;
        KL = KAY.poz([[Y.kAd, tm, 1]]); KL.w = Y.kw; wrap.position.y += KL.off.y * KL.w * hipY / .98; }
      sync(); KL = null;
    },
    lodTick: (d2, s2) => { const sh = d2 < s2; if (Y.sh !== sh) { Y.sh = sh; for (const m of skinned) m.castShadow = sh; } },
  });
  g.userData.arms = R.arms; g.userData.legs = R.legs; g.userData.rig = rig; g.userData.hazir = C.id;
  // dinlenme duruşu
  for (let k = 0; k < 2; k++) { const side = k ? -1 : 1; R.arms[k].rotation.set(-side * 0.06, 0, 0.05); R.elbows[k].rotation.z = 0.12; }
  if (Y.old) { R.spine.rotation.z = -0.14; }
  Y.after();
  g.scale.copy(sc0); g.rotation.copy(rot0); g.position.copy(pos0); if (par) par.add(g);
  return true;
}

// yayalar.js'ye bağlan: modeller inince var olan herkes yükseltilir, sonradan kurulanlar da doğrudan gerçek modelle gelir
export function baglan(YAYA) {
  return yukle().then(() => { YAYA.setProvider(yukselt); return true; });
}
