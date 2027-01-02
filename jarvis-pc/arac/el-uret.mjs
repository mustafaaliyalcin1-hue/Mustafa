// Sanal elle hareket klipleri: 3B el (WebXR generic-hand) çizilir, GERÇEK MediaPipe modeli onu kameradan görür gibi okur; noktalar JSON'a yazılır.
// Sonra arac/el-oynat.mjs bu noktaları sayfadaki gerçek hareket tanıyıcıya 30 kare/sn oynatır. Kullanım: node el-uret.mjs <klip> <çıktı.json> [resim.png]
import fs from 'node:fs'; import path from 'node:path'; import { ac } from './dene.mjs';
const LAB = process.env.LAB || '/home/user/lab', [klip, cikti, resim] = process.argv.slice(2);
const V = LAB + '/node_modules/@webxr-input-profiles/assets/dist/profiles/generic-hand/', P = LAB + '/node_modules/iwer/lib/device/configs/hand/';
const pz = {}; for (const a of ['pinch', 'point', 'relaxed']) pz[a] = Object.values(await import(P + a + '.js'))[0].jointTransforms;
const d = await ac({ gen: 640, yuk: 480 }); const veri = { sag: fs.readFileSync(V + 'right.glb').toString('base64'), sol: fs.readFileSync(V + 'left.glb').toString('base64'), pz: Object.fromEntries(Object.entries(pz).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([j, m]) => [j, m.offsetMatrix]))])) };
const s = await d.sayfa.evaluate(async (veri, klip) => {
  const THREE = await import('three'), { GLTFLoader } = await import(location.origin + '/vendor/three/loaders/GLTFLoader.js'), { HandLandmarker } = await import(location.origin + '/el-modeli/vision_bundle.mjs');
  const T = location.origin + '/el-modeli/'; self.ModuleFactory = (await import(T + 'vision_wasm_module_internal.js')).default; const bul = await HandLandmarker.createFromOptions({ wasmLoaderPath: T + 'vision_wasm_module_internal.js', wasmBinaryPath: T + 'vision_wasm_module_internal.wasm' }, { baseOptions: { modelAssetPath: T + 'hand_landmarker.task', delegate: 'CPU' }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.55, minHandPresenceConfidence: 0.55, minTrackingConfidence: 0.5 });
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(640, 480); r.setPixelRatio(1); const sc = new THREE.Scene(); sc.background = new THREE.Color('#5b5f63'); const k = new THREE.PerspectiveCamera(2 * Math.atan(Math.tan(31 * Math.PI / 180) * 0.75) * 180 / Math.PI, 4 / 3, 0.01, 10); // yatay 62°
  sc.add(new THREE.HemisphereLight('#ffffff', '#8a7466', 1.6)); const g = new THREE.DirectionalLight('#fff3e4', 2.2); g.position.set(0.5, 1, 1); sc.add(g);
  const PAR = ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'], zin = f => f === 'thumb' ? ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'] : ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map(b => f + '-' + b);
  const X = new THREE.Vector3(1, 0, 0);
  async function elYap(ad) {
    const b = Uint8Array.from(atob(veri[ad]), c => c.charCodeAt(0)).buffer, gl = await new Promise((c, h) => new GLTFLoader().parse(b, '', c, h)), dug = {}; gl.scene.updateMatrixWorld(true); let ag; gl.scene.traverse(o => { if (o.isSkinnedMesh) ag = o; dug[o.name] = o; }); ag.frustumCulled = false; ag.material = new THREE.MeshStandardMaterial({ color: '#d9a184', roughness: 0.65 });
    const kok = new THREE.Group(); kok.matrixAutoUpdate = true; sc.add(kok); kok.add(ag); const kemik = {}; for (const n in dug) if (/wrist|thumb|finger/.test(n)) { kemik[n] = dug[n]; dug[n].matrixAutoUpdate = false; kok.add(dug[n]); }
    const yerel = D => { const o = { wrist: D('wrist') }; for (const f of PAR) { let u = o.wrist.clone().invert(); for (const n of zin(f)) { const m = D(n); o[n] = u.clone().multiply(m); u = m.clone().invert(); } } return o; };
    const pozlar = {}; for (const p in veri.pz) pozlar[p] = yerel(n => { const m = new THREE.Matrix4().fromArray(veri.pz[p][n]); if (ad === 'sag') { const S = new THREE.Matrix4().makeScale(-1, 1, 1); m.premultiply(S).multiply(S); } return m; });
    const kol = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.04, 0.3, 24), new THREE.MeshStandardMaterial({ color: '#39506b', roughness: 0.9 })); kol.rotation.x = Math.PI / 2; kol.position.z = 0.19; kok.add(kol);
    const a = new THREE.Vector3(), b_ = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), s1 = new THREE.Vector3();
    const karis = (A, B, t) => { const p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), x = new THREE.Quaternion(), y = new THREE.Quaternion(), z = new THREE.Vector3(); A.decompose(p1, x, z); B.decompose(p2, y, z); return new THREE.Matrix4().compose(p1.lerp(p2, t), x.slerp(y, t), new THREE.Vector3(1, 1, 1)); };
    // durum: {x,y,z, don:[x,y,z] ek dönüş, kiv:[baş,işaret,orta,yüzük,serçe] 0..1, cimdik 0..1}
    return st => {
      kok.visible = !!st; if (!st) return; const out = { wrist: new THREE.Matrix4() };
      for (const f of PAR) { const i = PAR.indexOf(f), kv = st.kiv?.[i] ?? 0; let u = out.wrist.clone(); zin(f).forEach((n, j) => { let m = duz(n); if (st.cimdik && !(st.halka && i > 1)) m = karis(m, pozlar.pinch[n], st.cimdik); m = m.clone(); const ac_ = f === 'thumb' ? [0, 0.5, 1.0, 0][j] : [0, 1.35, 1.7, 1.0, 0][j]; m.multiply(new THREE.Matrix4().makeRotationX(-ac_ * kv)); if (f === 'thumb' && j === 0) m.multiply(new THREE.Matrix4().makeRotationY((ad === 'sag' ? 1 : -1) * 0.55 * kv)); if (f !== 'thumb' && j === 1 && !st.cimdik) m.multiply(new THREE.Matrix4().makeRotationY((ad === 'sag' ? 1 : -1) * (st.bitisik ? [0, -0.03, 0.03, 0, 0] : [0, 0.12, 0.02, -0.08, -0.2])[i] * (1 - kv))); u = u.clone().multiply(m); out[n] = u; }); }
      for (const n in out) { kemik[n].matrix.copy(out[n]); } kok.position.set(st.x, st.y, st.z); kok.rotation.set(0, 0, 0); kok.quaternion.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)).premultiply(q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)); if (st.don) kok.quaternion.premultiply(q2.setFromEuler(new THREE.Euler(...st.don))); kok.updateMatrixWorld(true); ag.skeleton.update();
    };
    function duz(n) { const m = pozlar.relaxed[n].clone(); const p = new THREE.Vector3(), w = new THREE.Quaternion(), z = new THREE.Vector3(); m.decompose(p, w, z); if (!/wrist|metacarpal|thumb/.test(n)) w.slerp(new THREE.Quaternion(), 0.85); return new THREE.Matrix4().compose(p, w, new THREE.Vector3(1, 1, 1)); }
  }
  const sag = await elYap('sag'), sol = await elYap('sol'), yum = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
  const H = k => [k * 0.9, k, k, k, k];
  // kamera kişinin karşısında: kişinin sağı görüntünün solunda (x eksi)
  const KL = {
    ac: { sn: 1.9, f: t => ({ sag: { x: -0.08, y: -0.08, z: -0.55, kiv: H(1 - yum(t, 0.8, 1.02)) } }) },
    kapa: { sn: 2.2, f: t => ({ sag: { x: -0.08, y: -0.08, z: -0.55, kiv: H(yum(t, 0.9, 1.35)) } }) },
    savur: { sn: 1.8, f: t => ({ sag: { x: -0.2 + 0.38 * yum(t, 0.7, 1.02), y: -0.06, z: -0.55, kiv: H(0) } }) },
    cimdik: { sn: 2.6, f: t => ({ sag: { x: -0.05 + 0.10 * yum(t, 1.2, 1.7), y: -0.06, z: -0.5, cimdik: yum(t, 0.6, 0.85) - yum(t, 2.0, 2.2) } }) },
    dinle: { sn: 2.0, f: t => ({ sag: { x: -0.08, y: -0.08, z: -0.55, kiv: [0.9, 0, 1, 1, 1].map((v, i) => i === 1 ? 1 - yum(t, 0.3, 0.55) : v) } }) },
    imha: { sn: 2.4, f: t => { const y = yum(t, 0.7, 1.3), d = 0.2 - 0.13 * y, kv = H(0.9 * yum(t, 1.15, 1.45)); return { sag: { x: -d, y: -0.06, z: -0.6, don: [0, 0.95, 0], kiv: kv }, sol: { x: d, y: -0.06, z: -0.6, don: [0, -0.95, 0], kiv: kv } }; } },
    film: { sn: 4.6, f: t => { const d = 0.2 - 0.1 * yum(t, 1.2, 1.8) + 0.16 * yum(t, 2.3, 3.2) - 0.1 * yum(t, 3.6, 4.2), kv = [0.8, 0, 0, 1, 1]; return { sag: { x: -d, y: -0.06, z: -0.55, kiv: kv, bitisik: 1 }, sol: { x: d, y: -0.06, z: -0.55, kiv: kv, bitisik: 1 } }; } },
    tamam: { sn: 3.4, f: t => ({ sag: { x: -0.06 + 0.002 * Math.sin(t * 9), y: -0.07 + 0.002 * Math.sin(t * 7), z: -0.5, cimdik: yum(t, 0.6, 0.85) - yum(t, 2.9, 3.1), halka: 1 } }) },
    tamamsol: { sn: 3.4, f: t => ({ sol: { x: 0.1, y: -0.05, z: -0.6, don: [0, 0.25, -0.2], cimdik: yum(t, 0.6, 0.85) - yum(t, 2.9, 3.1), halka: 1 } }) },
    tikla: { sn: 2.4, f: t => ({ sag: { x: -0.05, y: -0.06, z: -0.5, cimdik: yum(t, 0.6, 0.8) - yum(t, 1.2, 1.35) } }) },
    tasi: { sn: 3.0, f: t => ({ sag: { x: -0.05 + 0.14 * yum(t, 1.15, 2.1), y: -0.06, z: -0.5, cimdik: yum(t, 0.6, 0.85) - yum(t, 2.5, 2.7), halka: 1 } }) },
    cevir: { sn: 3.0, f: t => ({ sag: { x: -0.05, y: -0.06, z: -0.5, don: [0, 0, 0.6 * yum(t, 1.15, 2.0)], cimdik: yum(t, 0.6, 0.85) - yum(t, 2.5, 2.7), halka: 1 } }) },
    ciz: { sn: 4.0, f: t => ({ sag: { x: -0.05 + 0.09 * Math.sin(Math.max(0, t - 0.9) * 2.4), y: -0.06 + 0.05 * Math.sin(Math.max(0, t - 0.9) * 4.1), z: -0.5, cimdik: yum(t, 0.6, 0.85) - yum(t, 3.5, 3.7), halka: 1 } }) },
    vur: { sn: 2.6, f: t => { const v = a => yum(t, a, a + 0.12) - yum(t, a + 0.25, a + 0.5); return { sag: { x: -0.08, y: -0.05 - 0.07 * (v(0.8) + v(1.7)), z: -0.5, kiv: [0.8, 0, 1, 1, 1] } }; } },
    konus: { sn: 3, f: t => ({ sag: { x: -0.08 + 0.05 * Math.sin(t * 5), y: -0.1 + 0.03 * Math.sin(t * 7), z: -0.55, don: [0, 0.3 * Math.sin(t * 3), 0.2 * Math.sin(t * 4)], kiv: [0.3, 0.3, 0.35, 0.4, 0.45].map(v => v + 0.2 * Math.sin(t * 6)) } }) },
  }[klip]; const kare = [], N = Math.round(KL.sn * 30); let png = '';
  for (let i = 0; i < N; i++) { const t = i / 30, st = KL.f(t); sag(st.sag); sol(st.sol); r.render(sc, k); if (i === Math.round(N * 0.62)) png = r.domElement.toDataURL('image/jpeg', 0.8); const c = bul.detectForVideo(r.domElement, 1000 + i * 33.333);
    kare.push(c.landmarks.map((L, j) => ({ g: L.flatMap(p => [p.x, p.y, p.z]), d: c.worldLandmarks[j].flatMap(p => [p.x, p.y, p.z]), ad: c.handedness[j][0].categoryName === 'Left' ? 'sol' : 'sag' }))); }
  return { kare, png };
}, veri, klip);
fs.writeFileSync(cikti, JSON.stringify({ klip, kare: s.kare })); if (resim) fs.writeFileSync(resim, Buffer.from(s.png.split(',')[1], 'base64')); const adlar = s.kare.map(k => k.map(h => h.ad).join('+') || '-'); console.log(klip, s.kare.length, 'kare; görülen:', JSON.stringify(adlar.reduce((a, x) => (a[x] = (a[x] || 0) + 1, a), {}))); await d.kapat();
