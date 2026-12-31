// 2026 → 2027, yumuşak 3B sürüm (konuşma ve altyazı yok). window.KARE(t) bir kareyi çizer.
// Yumuşaklık: her kare N alt örnekle çizilir; örnek başına ay ışığı, gök ışığı yönü, mercek ve zaman biraz kayar
// (gerçek yumuşak gölge + ortam gölgesi + alan derinliği + hareket bulanıklığı), sonra hafif ışıma eklenir.
import * as T from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import HARF from './harfler.js';
import { mat, top, kup, karakter, KAYIT } from './karakter.js';

const V = (x, y, z = 0) => new T.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI;
const q = new URLSearchParams(location.search), W = +(q.get('w') || 1280), H = W * 9 / 16, CW = +(q.get('cw') || 1920), CH = CW * 9 / 16, N = +(q.get('n') || 10);
const kis = (x) => Math.max(0, Math.min(1, x)), lerp = (a, b, k) => a + (b - a) * k, yum = (k) => k * k * (3 - 2 * k);
const ara = (t, a, b, x = 0, y = 1, e = yum) => x + (y - x) * e(kis((t - a) / (b - a)));
const lin = (k) => k, pop = (k) => k <= 0 ? 0 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
let toh = 1; const rast = () => { toh = (toh * 16807) % 2147483647; return toh / 2147483647; };
const renkLerp = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k);

const ren = new T.WebGLRenderer({ canvas: document.getElementById('c'), preserveDrawingBuffer: true });
ren.setSize(CW, CH, false); ren.shadowMap.enabled = true; ren.shadowMap.type = T.BasicShadowMap; ren.autoClear = false;
const sc = new T.Scene(), kam = new T.PerspectiveCamera(33, 16 / 9, .1, 300);
const gece = new T.Group(), gez = new T.Group(); sc.add(gece, gez);

// ── ışıklar ──
const golge = (l, m, g) => { l.castShadow = true; l.shadow.mapSize.set(m, m); const c = l.shadow.camera; c.left = c.bottom = -g; c.right = c.top = g; c.near = 1; c.far = 90; l.shadow.bias = -.0012; l.shadow.normalBias = .1; sc.add(l, l.target); return l; };
const ay = golge(new T.DirectionalLight('#ffffff', 1), 1280, 13), gok = golge(new T.DirectionalLight('#ffffff', 1), 1024, 13);
const yari = new T.HemisphereLight('#ffffff', '#ffffff', .5); sc.add(yari);
const fenerI = new T.PointLight('#ffb765', 0, 9, 1.6); sc.add(fenerI);
const arka = new T.DirectionalLight('#b9c4ff', .5); arka.position.set(-6, 7, -9); sc.add(arka);
sc.fog = new T.Fog('#b7b6dd', 24, 95);
const gokMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() } },
  vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 p;uniform vec3 a,b;void main(){float k=smoothstep(-.05,.55,normalize(p).y);gl_FragColor=vec4(mix(b,a,k),1.);}' });
const gokK = new T.Mesh(new T.SphereGeometry(200, 32, 24), gokMat); gokK.renderOrder = -10; sc.add(gokK);

// ── yardımcı modeller ──
const parT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.42)'); g.addColorStop(.6, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
const par = (renk, s, o = 1) => { const k = new T.Sprite(new T.SpriteMaterial({ map: parT, color: renk, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, fog: false })); k.scale.setScalar(s); return k; };
const ag = (p, g, m, x = 0, y = 0, z = 0) => { const k = new T.Mesh(g, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; p.add(k); return k; };
const kutu = (p, m, w, h, d, x, y, z, r = .1) => ag(p, new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z);
const kapsul = (p, m, a, b, r) => { const d = b.clone().sub(a), k = ag(p, new T.CapsuleGeometry(r, d.length(), 6, 12), m); k.position.copy(a).addScaledVector(d, .5); k.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return k; };
function yazi(met, boy, kalin, m, pah = .05) { // ortalanmış grup; her harf ayrı ağ
  const g = new T.Group(); let x = 0; const ks = [];
  for (const h of met) {
    if (h === ' ') { x += .28; continue; }
    const L = HARF[h], yol = new T.ShapePath();
    for (const k of L.k) { if (k[0] === 'M') yol.moveTo(k[1], k[2]); else if (k[0] === 'L') yol.lineTo(k[1], k[2]); else if (k[0] === 'Q') yol.quadraticCurveTo(k[1], k[2], k[3], k[4]); else yol.bezierCurveTo(...k.slice(1)); }
    const geo = new T.ExtrudeGeometry(yol.toShapes(), { depth: kalin, bevelEnabled: true, bevelSize: pah * .5, bevelThickness: pah, bevelSegments: 5, curveSegments: 8 });
    geo.translate(-L.w / 2, -.35, -kalin / 2); const k = ag(g, geo, m); k.position.x = x + L.w / 2; ks.push(k); x += L.w + pah * .4;
  }
  ks.forEach((k) => { k.position.x -= x / 2; k.userData.x = k.position.x; }); g.scale.setScalar(boy); g.userData.h = ks; return g;
}

const M = { kar: mat('#f3f2ff'), kar2: mat('#ffffff'), ahsap: mat('#c49a78'), ahsapK: mat('#8f6b58'), altin: mat('#ffd38a', { emissive: '#5a3a10' }), tas: mat('#8d8fa8'),
  cam: mat('#b5e3d6'), krem: mat('#fff0dc'), mercan: mat('#f2907b'), gul: mat('#f7b7c6'), nane: mat('#8fd6c4'), kagit: mat('#ffe9b8', { emissive: '#ffb14a', emissiveIntensity: 1.1 }) };

// hareketsiz parçaları malzemeye (ve dilime) göre birleştirir: gölge geçişleri çok hızlanır
function birlestir(kok, dilim = () => 0) {
  kok.updateMatrixWorld(true); const ters = kok.matrixWorld.clone().invert(), k = new Map(), sil = [];
  kok.traverse((o) => { if (!o.isMesh || o.userData.ayri) return; const m = o.material, mt = ters.clone().multiply(o.matrixWorld), c = V(0, 0, 0).setFromMatrixPosition(mt);
    const ad = [m.type, m.color?.getHex(), m.emissive?.getHex(), m.emissiveIntensity, m.side, m.vertexColors, o.castShadow, o.receiveShadow, dilim(c)].join(); if (!k.has(ad)) k.set(ad, { o, l: [] }); k.get(ad).l.push([o.geometry, mt]); sil.push(o); });
  sil.forEach((o) => o.removeFromParent());
  for (const { o, l } of k.values()) { let nv = 0, ni = 0; l.forEach(([g]) => { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
    const P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), Cc = o.material.vertexColors && new Float32Array(nv * 3), I = new Uint32Array(ni), v = V(0, 0, 0), nm = new T.Matrix3(); let a = 0, b = 0;
    l.forEach(([g, m]) => { const q = g.attributes, n = q.position.count; nm.getNormalMatrix(m); for (let i = 0; i < n; i++) { v.fromBufferAttribute(q.position, i).applyMatrix4(m).toArray(P, (a + i) * 3); v.fromBufferAttribute(q.normal, i).applyMatrix3(nm).normalize().toArray(Nn, (a + i) * 3); if (Cc) v.fromBufferAttribute(q.color, i).toArray(Cc, (a + i) * 3); }
      const ic = g.index ? g.index.count : n; for (let i = 0; i < ic; i++) I[b + i] = a + (g.index ? g.index.getX(i) : i); a += n; b += ic; });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Nn, 3)); if (Cc) g.setAttribute('color', new T.BufferAttribute(Cc, 3)); g.setIndex(new T.BufferAttribute(I, 1));
    const k2 = new T.Mesh(g, o.material); k2.castShadow = o.castShadow; k2.receiveShadow = o.receiveShadow; kok.add(k2); }
}

// fener (tek nesne, elden ele geçer)
const fener = new T.Group(); sc.add(fener);
{ const k = mat('#5a5070'); ag(fener, new T.TorusGeometry(.13, .022, 8, 24, PI), k, 0, -.12, 0); ag(fener, new T.CylinderGeometry(.09, .19, .09, 20), k, 0, -.17, 0); ag(fener, new T.CylinderGeometry(.16, .16, .32, 20), mat('#fff0c4', { emissive: '#ffc566', emissiveIntensity: 1.2 }), 0, -.37, 0).castShadow = false; ag(fener, new T.CylinderGeometry(.19, .19, .07, 20), k, 0, -.56, 0); }
const fenerPar = par('#ffb45c', 3.4, .5); fenerPar.position.y = -.37; fener.add(fenerPar);

const alti = karakter(6, '#f2907b', '#d9705f', '#ffe1cd'), yedi = karakter(7, '#86d3c1', '#5fb3a3'), ucu = [karakter(2, '#fff0dc', '#e8cfae'), karakter(0, '#fff0dc', '#e8cfae', '#fff9ef'), karakter(2, '#fff0dc', '#e8cfae')];
sc.add(alti.kok); gece.add(yedi.kok, ...ucu.map((u) => u.kok));
const YUVA = [-3.25, -1.15, .95, 3.0];
const yer = (x, z) => -(x * x + z * z) / 170 - (z < -5 ? (z + 5) ** 2 * .012 : 0);

// ── gece: tepe + kasaba ──
{
  const g = new T.PlaneGeometry(240, 200, 160, 130); g.rotateX(-PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const r = Math.hypot(x, z); let y = Math.max(yer(x, z), -5 + S(x * .13) * .6 + C(z * .11) * .6); if (z < -45) y += (-z - 45) * .17 * (1 + .5 * S(x * .06)); p.setY(i, y + (r > 5 ? .05 * S(x * 1.7) * S(z * 1.3) : 0)); }
  g.computeVertexNormals(); const k = ag(gece, g, M.kar); k.castShadow = false;
}
const camlar = [], sabit = new T.Group(); gece.add(sabit);
function ev(x, z, w, h, d, renk, cati, ry) {
  const g = new T.Group(), y = Math.max(yer(x, z), -5); g.position.set(x, y - .3, z); g.rotation.y = ry; sabit.add(g);
  kutu(g, mat(renk), w, h, d, 0, h / 2, 0, .18);
  for (const k of [-1, 1]) { const u = Math.hypot(w / 2 + .3, .95), c = kutu(g, mat(cati), u, .22, d + .5, k * (w / 4 + .06), h + .42, 0, .1); c.rotation.z = -k * Math.atan2(.95, w / 2 + .3); const b = kutu(g, M.kar2, u * .96, .3, d + .56, k * (w / 4 + .04), h + .62, 0, .15); b.rotation.z = c.rotation.z; }
  const uc = new T.Shape(); uc.moveTo(-w / 2, 0); uc.lineTo(w / 2, 0); uc.lineTo(0, .9); ag(g, new T.ExtrudeGeometry(uc, { depth: d - .2, bevelEnabled: false }), mat(renk), 0, h - .1, -d / 2 + .1);
  kutu(g, mat('#c98f86'), .4, 1.1, .4, w * .25, h + 1.0, -.3, .08); top(g, M.kar2, w * .25, h + 1.56, -.3, .27, .13, .27);
  for (let r = 0; r < Math.floor(h / 1.25); r++) for (const k of [-1, 1]) {
    const m = mat('#7d7fa6', { emissive: '#ffbf6b', emissiveIntensity: 0 }); kutu(g, m, w * .24, .62, .1, k * w * .23, .95 + r * 1.2, d / 2 + .02, .05); const cm = g.children[g.children.length - 1]; cm.castShadow = false; cm.userData.ayri = true;
    camlar.push({ m, e: rast() }); top(g, M.kar2, k * w * .23, .6 + r * 1.2, d / 2 + .06, w * .16, .07, .1);
  }
}
const cam = (p, x, y, z, s, m = M.cam, kar = true) => { const g = new T.Group(); g.position.set(x, y, z); g.scale.setScalar(s); p.add(g); ag(g, new T.CylinderGeometry(.14, .18, .7, 10), M.ahsapK, 0, .3, 0);
  [[1, 1.3, .75], [.78, 1.15, 1.45], [.52, .95, 2.1]].forEach(([r, h, yy]) => { const pr = [V(0, -h * .48), V(r * .9, -h / 2), V(r, -h * .42), V(r * .7, -h * .15), V(r * .22, h * .4), V(0, h / 2)].map((a) => new T.Vector2(a.x, a.y)); ag(g, new T.LatheGeometry(new T.SplineCurve(pr).getPoints(18).map((a) => new T.Vector2(Math.max(0, a.x), a.y)), 40), m, 0, yy, 0); if (kar) top(g, M.kar2, 0, yy + h * .3, 0, r * .42, h * .19, r * .42); }); return g; };
{
  const rk = ['#a9b4dd', '#c9b3da', '#e4b9c0', '#9fc3d8', '#d8c3b4'], ck = ['#d98f8a', '#8f93c4', '#7fb3ad'];
  [[-15.5, -9], [-12.4, -12.8], [-4.6, -11.5], [-1.4, -13], [2, -11.5], [5.4, -12.5], [9, -10.5], [12.6, -11.5], [16.3, -9.5], [-17.5, -15], [-13, -17], [-6, -18], [-2, -19.5], [3.6, -18.5], [8, -18], [13, -18.5], [18.5, -16], [22, -13], [-21, -11], [-3.6, -25], [6, -25.5], [15, -25], [-14, -25], [24, -20], [-24, -19]].forEach(([x, z], i) =>
    ev(x, z, 2.5 + rast() * .7, 2.6 + rast() * 1.9, 2.5, rk[i % 5], ck[i % 3], -x * .018 + (rast() - .5) * .2));
  [[-8.6, -6.5, 1.1], [-10.4, -5, .8], [7.6, -7.5, .95], [10.8, -6.5, 1.25], [14, -5.5, 1], [-13.4, -4.8, 1.2], [-16.5, -4, 1], [17, -4, 1.3], [-3, -9, .7], [4, -9, .7], [-19, -6, 1.4], [20.5, -6.5, 1.2], [0, -16, 1.4], [10.8, -15, 1.2], [-9.5, -15, 1.3]].forEach(([x, z, s]) => cam(sabit, x, Math.max(yer(x, z), -5) - .1, z, s * 1.15));
}
sabit.updateMatrixWorld(true); sabit.traverse((o) => { if (o.isMesh && V(0, 0, 0).setFromMatrixPosition(o.matrixWorld).z < -13) o.castShadow = false; });
birlestir(sabit, (c) => c.z < -13 ? 1 : 0);
const kule = new T.Group(), ibre = []; { kule.position.set(-9.2, yer(-9.2, -10.5) - .3, -10.5); kule.rotation.y = .3; gece.add(kule); const m = mat('#b9b2e0');
  kutu(kule, m, 2.2, 7.6, 2.2, 0, 3.8, 0, .2); kutu(kule, M.krem, 2.6, .3, 2.6, 0, 7.6, 0, .12); const c = ag(kule, new T.ConeGeometry(1.75, 2.3, 4, 1), M.mercan, 0, 8.85, 0); c.rotation.y = PI / 4; top(kule, M.kar2, 0, 9.85, 0, .42, .4, .42); top(kule, M.altin, 0, 10.35, 0, .16);
  const y = ag(kule, new T.CylinderGeometry(.88, .88, .16, 40), mat('#fff6e2', { emissive: '#ffdf9e', emissiveIntensity: .45 }), 0, 6.1, 1.12); y.rotation.x = PI / 2; const t = ag(kule, new T.TorusGeometry(.9, .09, 12, 40), M.krem, 0, 6.1, 1.16);
  for (let i = 0; i < 12; i++) top(kule, mat('#6d6590'), S(i * PI / 6) * .7, 6.1 + C(i * PI / 6) * .7, 1.21, i % 3 ? .035 : .06);
  for (const [u, w] of [[.42, .1], [.66, .07]]) { const g = new T.Group(); g.position.set(0, 6.1, 1.26); kutu(g, mat('#5a5070'), w, u, .05, 0, u / 2 - .05, 0, .024); kule.add(g); ibre.push(g); }
  for (const a of [3.6, 2.2]) kutu(kule, M.kagit, .5, .8, .1, 0, a, 1.1, .05);
}
const ayK = top(gece, mat('#fff3d6', { emissive: '#fff0cf', emissiveIntensity: .75, fog: false }), 11, 33, -48, 4.2); ayK.castShadow = false;
{ const p = par('#ffe9c4', 24, .38); p.position.copy(ayK.position); gece.add(p); for (const [x, y, s] of [[-.35, .3, .2], [.3, -.1, .27], [-.15, -.45, .14]]) top(ayK, mat('#f3dfb4', { emissive: '#e8d3a4', emissiveIntensity: .7, fog: false }), x, y, .82, s, s, .08).castShadow = false; }
const bulut = (p, x, y, z, s, m) => { const g = new T.Group(); g.position.set(x, y, z); g.scale.setScalar(s); [[0, 0, 0, 1.2], [1.2, -.15, .1, .9], [-1.2, -.2, 0, .85], [.5, .55, -.1, .85], [-.5, .4, .1, .75], [2, -.35, 0, .55], [-1.95, -.4, 0, .5]].forEach(([a, b, c, r]) => { top(g, m, a, b, c, r, r * .85, r * .8).castShadow = false; }); p.add(g); return g; };
const mB = mat('#dcd6f5', { emissive: '#6a6399', emissiveIntensity: .5, fog: false }), bulutlar = [[-13, 24, -36, 2.3], [19, 22, -40, 2.6], [1, 31, -44, 1.6], [-22, 13, -46, 2.8], [36, 13, -50, 2.4]].map((b) => bulut(gece, ...b, mB));
const yildizG = new T.BufferGeometry(); { const p = []; for (let i = 0; i < 420; i++) { const a = rast() * PI, y = 6 + rast() * 75; p.push(C(a) * 120, y, -S(a) * 105 - 20); } yildizG.setAttribute('position', new T.Float32BufferAttribute(p, 3)); }
gece.add(new T.Points(yildizG, new T.PointsMaterial({ map: parT, size: 1.7, color: '#fff3da', transparent: true, opacity: .9, depthWrite: false, blending: T.AdditiveBlending, fog: false })));

// ── kar ──
const KN = 520, karM = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85 }), KN); karM.frustumCulled = false; sc.add(karM);
const karV = Array.from({ length: KN }, () => [rast(), rast(), rast(), rast()]), mx = new T.Matrix4();
function karYag(t, op) { karM.visible = op > .01; karM.material.opacity = .85 * op; const cx = kam.position.x, cy = kam.position.y, cz = kam.position.z; const mod = (a, n) => ((a % n) + n) % n;
  karV.forEach(([a, b, c, d], i) => { const x = mod(a * 34 + S(t * .5 + i) * .6 - cx, 34) + cx - 17, y = mod(b * 20 - t * (.7 + d * .5) - cy, 20) + cy - 10, z = cz - 4 - c * 26, s = .025 + d * .035; mx.makeScale(s, s, s).setPosition(x, y, z); karM.setMatrixAt(i, mx); }); karM.instanceMatrix.needsUpdate = true; }

// ── bavul, hatıralar, taşlar ──
const bavul = new T.Group(), kapak = new T.Group(), sap = new T.Group(); gece.add(bavul); {
  const m = mat('#c98d6b'), k = mat('#9c6650'); kutu(bavul, m, 1.5, .62, .8, 0, .34, 0, .13); kutu(bavul, mat('#6b4a48'), 1.3, .06, .62, 0, .64, 0, .02);
  kapak.position.set(0, .64, -.38); bavul.add(kapak); kutu(kapak, m, 1.5, .24, .8, 0, .1, .38, .1);
  for (const x of [-.45, .45]) { kutu(bavul, k, .16, .64, .84, x, .34, 0, .04); kutu(kapak, k, .16, .26, .84, x, .1, .38, .04); kutu(bavul, M.altin, .2, .17, .08, x, .56, .42, .03); }
  ag(sap, new T.TorusGeometry(.2, .05, 10, 24, PI), k, 0, .2, .38); kapak.add(sap);
}
const cicek = () => { const g = new T.Group(); for (let i = 0; i < 5; i++) top(g, M.gul, S(i * 1.2566) * .2, C(i * 1.2566) * .2, 0, .16, .16, .08); top(g, M.altin, 0, 0, .06, .12, .12, .09); return g; };
const kabuk = () => { const g = new T.Group(), m = mat('#ffd9bd'); for (let i = -3; i <= 3; i++) { const k = top(g, i % 2 ? m : mat('#f7b99a'), S(i * .32) * .2, C(i * .32) * .2 - .1, 0, .07, .26, .08); k.rotation.z = -i * .32; } return g; };
const yaprak = (c = '#f0a060') => { const g = new T.Group(); const s = new T.Shape(); s.moveTo(0, -.3); s.quadraticCurveTo(.34, .02, 0, .38); s.quadraticCurveTo(-.34, .02, 0, -.3); ag(g, new T.ExtrudeGeometry(s, { depth: .02, bevelSize: .03, bevelThickness: .03, bevelSegments: 3 }), mat(c)); kapsul(g, M.ahsapK, V(0, -.48, .02), V(0, .1, .06), .02); return g; };
const karT = () => { const g = new T.Group(), m = mat('#e6f2ff', { emissive: '#8fb6ea', emissiveIntensity: .5 }); for (let i = 0; i < 6; i++) { const r = new T.Group(); r.rotation.z = i * PI / 3; kapsul(r, m, V(0, 0), V(0, .36), .035); for (const k of [-1, 1]) kapsul(r, m, V(0, .2), V(k * .11, .31), .028); g.add(r); } return g; };
const ani = [cicek(), kabuk(), yaprak(), karT()].map((g) => { const p = par('#ffd9a0', 1.7, .4); g.add(p); gece.add(g); return g; });
const taslar = [0, 1].map((i) => { const g = new T.SphereGeometry(1, 40, 28), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const v = V(p.getX(j), p.getY(j), p.getZ(j)), k = 1 + .1 * S(v.x * 3 + i) + .08 * S(v.y * 4 + i * 2); p.setXYZ(j, v.x * k, v.y * k * .72, v.z * k); } g.computeVertexNormals(); const k = ag(gece, g, M.tas); k.scale.setScalar(.38 - i * .07); return k; });

// ── balon ──
const balon = new T.Group(); gece.add(balon); {
  const pr = []; for (let i = 0; i <= 40; i++) { const u = i / 40, a = u * PI * .86; pr.push(new T.Vector2(Math.max(.0001, S(a) * 1.75 * (1 - .12 * u)), 6.9 - (1 - C(a)) * 1.95)); }
  const g = new T.LatheGeometry(pr, 64), n = g.attributes.position, c = new Float32Array(n.count * 3), a = new T.Color('#f7a793'), b = new T.Color('#fff3e2');
  for (let i = 0; i < n.count; i++) { const an = (Math.atan2(n.getZ(i), n.getX(i)) / (2 * PI) + 1) * 12, k = yum(kis((Math.abs((an % 2) - 1) - .44) / .12)); a.clone().lerp(b, k).toArray(c, i * 3); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); ag(balon, g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: '#5a382c' })).receiveShadow = false;
  ag(balon, new T.TorusGeometry(.66, .08, 10, 40), M.mercan, 0, 3.2, 0).rotation.x = PI / 2;
  for (const x of [-1, 1]) for (const z of [-1, 1]) kapsul(balon, M.ahsapK, V(x * .62, .9, z * .5), V(x * .48, 3.2, z * .42), .022);
  const s = mat('#d9ad80'); // sepet
  for (const z of [-1, 1]) kutu(balon, s, 1.5, .85, .12, 0, .47, z * .55, .06); for (const x of [-1, 1]) kutu(balon, s, .12, .85, 1.1, x * .7, .47, 0, .06); kutu(balon, s, 1.4, .1, 1.1, 0, .08, 0, .04);
  for (const z of [-1, 1]) { kutu(balon, M.ahsapK, 1.66, .15, .2, 0, .92, z * .55, .07); kutu(balon, M.ahsapK, 1.54, .07, .16, 0, .45, z * .55, .03); } for (const x of [-1, 1]) kutu(balon, M.ahsapK, .2, .15, 1.2, x * .72, .92, 0, .07);
}
const sonY = new T.Group(); gece.add(sonY); sonY.add(par('#ffe2ae', 5, .9)); { const m = new T.MeshBasicMaterial({ color: '#fff6e0', fog: false }); for (const r of [0, PI / 2]) { const k = new T.Mesh(kup, m); k.scale.set(.09, .85, .09); k.rotation.z = r; sonY.add(k); } top(sonY, m, 0, 0, 0, .2).castShadow = false; }

// ── geri sayım ve kutlama yazısı ──
const mSay = mat('#fff0dc', { emissive: '#ffc98a', emissiveIntensity: .35 }), mSon = mat('#ffd9a0', { emissive: '#ffb05a', emissiveIntensity: .5 });
const sayilar = Array.from({ length: 10 }, (_, i) => { const n = 10 - i, g = yazi(String(n), 3.5, .16, n <= 3 ? mSon : mSay, .09); gece.add(g); return g; });
const kutla = yazi('Mutlu yıllar!', 1.95, .14, mat('#fff6e8', { emissive: '#ffcf9a', emissiveIntensity: .3 }), .07); gece.add(kutla);

// ── havai fişekler: ses dosyasıyla aynı anlar ──
const FISEK = [[50, 0, 9.5, 5.2, '#ffd08a'], [50.7, -9, 8.2, 3.8, '#ffab96'], [51.3, 10, 9, 4.2, '#a3eadb'], [52, -13, 11, 3.8, '#fff0d0'], [52.7, 14, 6.8, 3.8, '#ffb9d0'], [53.3, -6.5, 12, 3.6, '#a3eadb'], [54, 6.5, 12.3, 4, '#ffd08a'], [54.7, -14, 7.4, 3.8, '#ffb9d0'], [55.3, 14, 11.5, 3.8, '#ffab96'], [56, -9, 12, 4, '#ffd08a'], [56.8, 10.5, 9.5, 3.8, '#a3eadb'], [57.6, 0, 12.6, 4.4, '#ffb9d0']];
const FN = 90, fis = FISEK.map(([a, x, y, r, c]) => { const m = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(2.1), fog: false }), FN * 3); m.frustumCulled = false; const p = par(c, r * 3.6, 0); p.position.set(x, y, -16); gece.add(m, p); return { a, x, y, r, m, p }; });
function fisek(t) { fis.forEach((f, j) => { const d = t - f.a, var1 = d >= 0 && d < 2.6; f.m.visible = var1; f.p.visible = var1; if (!var1) return; f.p.material.opacity = .8 * Math.exp(-d * 1.8);
  for (let i = 0; i < FN; i++) { const yy = 1 - 2 * (i + .5) / FN, rr = Math.sqrt(1 - yy * yy), an = i * 2.39996 + j; for (let k = 0; k < 3; k++) { const e = Math.max(0, d - k * .07), u = f.r * (1 - Math.exp(-2.6 * e)) * (i % 3 ? 1 : .66), s = (.105 - k * .028) * Math.max(0, 1 - (d / 2.6) ** 1.6); mx.makeScale(s, s, s).setPosition(f.x + C(an) * rr * u, f.y + yy * u - .42 * e * e, -16 + S(an) * rr * u); f.m.setMatrixAt(i * 3 + k, mx); } } f.m.instanceMatrix.needsUpdate = true; }); }

// ── mevsim gezegeni (8–22 sn) ──
const GR = 6.2, geza = new T.Group(); geza.position.y = -GR; gez.add(geza);
const DUR = [0, 1.8, 2.7, 4.8, 5.6, 7.8, 8.6, 10.6, 11.4, 12], MR = ['#f6f5ff', '#b5dea0', '#f3dea0', '#eeb983'], MI = [0, 0, 1, 1, 2, 2, 3, 3, 0, 0];
const mevs = (m, r) => { for (let i = 1; i < 10; i++) if (m <= DUR[i]) return renkLerp(r[MI[i - 1]], r[MI[i]], kis((m - DUR[i - 1]) / (DUR[i] - DUR[i - 1]))); return new T.Color(r[0]); };
{ const g = new T.SphereGeometry(GR, 160, 110), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const m = ((Math.atan2(p.getX(i), p.getY(i)) / (2 * PI) * 12) + 12) % 12; mevs(m, MR).toArray(c, i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); ag(geza, g, new T.MeshLambertMaterial({ vertexColors: true })); }
const koy = (m, z, o, y = 0) => { const g = new T.Group(), a = m / 12 * PI * 2, ex = Math.asin(z / GR); g.rotation.z = -a; const i = new T.Group(); i.rotation.x = ex; g.add(i); o.position.y += GR + y; i.add(o); geza.add(g); return o; };
const AY = ['OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN', 'TEMMUZ', 'AĞUSTOS', 'EYLÜL', 'EKİM', 'KASIM', 'ARALIK'], mY = mat('#7a5548');
AY.forEach((ad, i) => { const g = new T.Group(); kapsul(g, M.ahsapK, V(0, -.1), V(0, 1.15), .075); kutu(g, mat('#e3bd94'), 1.95, .62, .16, 0, 1.35, .06, .08); const y = yazi(ad, Math.min(.42, 1.62 / (ad.length * .72)), .05, mY, .02); y.position.set(0, 1.35, .16); g.add(y); if (i < 2 || i === 11) for (const x of [-.6, 0, .55]) top(g, M.kar2, x, 1.68, .06, .42, .1, .15); koy(i + .5, -1.35, g).rotation.y = 0; });
const agac = (tip, s) => { const g = new T.Group(); kapsul(g, M.ahsapK, V(0, -.1), V(0, 1.2), .13); const m = mat(tip); [[0, 1.95, 0, .72], [-.52, 1.6, .1, .52], [.54, 1.65, 0, .55], [0, 1.6, .4, .5], [.1, 2.45, 0, .48]].forEach((a) => top(g, m, ...a)); g.scale.setScalar(s); return g; };
const kuru = (s) => { const g = new T.Group(); kapsul(g, M.ahsapK, V(0, -.1), V(0, 1.7), .12); [[0, .9, -.7, 1.7], [0, 1.1, .75, 1.95], [0, 1.6, -.25, 2.5], [.4, 1.55, .85, 1.5]].forEach(([a, b, c, d]) => { kapsul(g, M.ahsapK, V(a, b), V(c, d), .07); top(g, M.kar2, (a + c) / 2, (b + d) / 2 + .1, 0, .24, .08, .1).rotation.z = Math.atan2(d - b, c - a); }); g.scale.setScalar(s); return g; };
for (let i = 0; i < 60; i++) { const m = (i * .2 + rast() * .12) % 12, z = i % 4 === 0 ? 2.6 + rast() * 1.3 : -2.5 - rast() * 2.4, s = .62 + rast() * .35; if (i % 4 === 0 && i % 8) continue;
  if (z > 0) { // önde küçük şeyler
    koy(m, z, m > 2.3 && m < 5.2 ? agac('#f9cbd6', .3) : m < 8 && m > 5.2 ? agac('#8fcf9d', .3) : m > 8 && m < 11 ? agac('#efa56b', .3) : cam(new T.Group(), 0, 0, 0, .35)); continue; }
  koy(m, z, m < 2.1 || m > 11 ? (i % 3 ? cam(new T.Group(), 0, 0, 0, s) : kuru(s)) : m < 5.2 ? agac(i % 2 ? '#f9c3d2' : '#fbd9e0', s) : m < 8.2 ? agac(i % 2 ? '#8fcf9d' : '#a9dba0', s) : agac(['#f2a267', '#f4c06c', '#e98a72'][i % 3], s)); }
for (let i = 0; i < 120; i++) { const m = rast() * 12, z = (rast() < .45 ? 1 : -1) * (.75 + rast() * 2); if (m > 2.4 && m < 5.3) { const c = cicek(); c.rotation.x = -PI / 2 + .5; c.scale.setScalar(.55); koy(m, z, c, .1); } else if (m > 8.4 && m < 11.1) { const y = yaprak(['#f0a060', '#f4c46c', '#e88a70'][i % 3]); y.rotation.set(-PI / 2, 0, i); y.scale.setScalar(.6); koy(m, z, y, .04); } else if (m > 5.8 && m < 8 && i % 2) { const c = cicek(); c.children.forEach((k, j) => { if (j < 5) k.material = M.kar2; }); c.rotation.x = -PI / 2 + .5; c.scale.setScalar(.4); koy(m, z, c, .1); } }
{ const g = new T.Group(); top(g, M.kar2, 0, .4, 0, .5); top(g, M.kar2, 0, 1.08, 0, .36); top(g, mY, -.12, 1.16, .32, .045); top(g, mY, .12, 1.16, .32, .045); const h = ag(g, new T.ConeGeometry(.06, .3, 10), M.mercan, 0, 1.06, .46); h.rotation.x = PI / 2; ag(g, new T.TorusGeometry(.3, .08, 10, 24), M.nane, 0, .8, 0).rotation.x = PI / 2; koy(1.02, -1.5, g);
  const d = new T.Group(); kapsul(d, M.kar2, V(0, 0), V(0, 1.9), .05); const s = ag(d, new T.SphereGeometry(1.15, 32, 12, 0, PI * 2, 0, PI * .36), new T.MeshLambertMaterial({ color: '#f8a7a0', side: T.DoubleSide }), 0, 1.0, 0); s.position.y = .95; s.receiveShadow = false; const tp = top(d, M.nane, 1.1, .28, .5, .28); d.rotation.z = .12; koy(6.98, -1.55, d); }
birlestir(geza, (c) => Math.floor((Math.atan2(c.x, c.y) / PI + 1) * 6));
const gunes = top(gez, new T.MeshBasicMaterial({ color: '#fff0c0', fog: false }), 6.5, 4.6, -16, 1.25); gunes.castShadow = false; const gunesP = par('#ffe2a0', 11, .5); gunesP.position.copy(gunes.position); gez.add(gunesP);
const mG = mat('#ffffff', { emissive: '#8a90a8', emissiveIntensity: .5, fog: false }), gb = [[-8, 3.6, -14, .8], [-2, 5.2, -18, 1], [9, 2.6, -17, .85], [3.4, 6.3, -20, .7], [-13, 6, -20, 1.1]].map((b) => bulut(gez, ...b, mG));
const ucus = [0, 1].map((k) => Array.from({ length: 34 }, (_, i) => { const g = k ? yaprak(['#f0a060', '#f4c46c', '#e88a70'][i % 3]) : new T.Group(); if (!k) top(g, mat('#fbd0da', { emissive: '#b07a86', emissiveIntensity: .6 }), 0, 0, 0, .3, .42, .07); g.traverse((o) => { o.castShadow = false; }); g.userData.r = [rast(), rast(), rast(), rast()]; gez.add(g); return g; }));

// ── kamera ──
const KAM = [ // t, konum, hedef
  [0, 0, 13, 24, 6, 26, -40], [.8, 0, 13, 24, 6, 25.5, -40], [5, 0, 3.3, 17.5, -.1, 2.35, 0], [6.3, .2, 3.1, 17, 0, 2.3, 0], [8, 2.6, 2.3, 8.6, 2.9, 1.7, 0],
  [21.4, 1.0, 3.0, 9.8, 2.2, 1.75, .3], [25.5, 1.5, 2.8, 9.4, 2.3, 1.75, .3], [29.6, 2.9, 2.6, 10, 3.0, 1.65, .3], [32.6, 4.2, 2.4, 11, 4.7, 1.75, 0], [36.5, 4.9, 2.2, 9.4, 5.1, 1.75, 0], [39.3, 5.3, 2.0, 8.4, 5.3, 1.75, 0],
  [41.6, .4, 2.9, 19, .7, 3.7, 0], [49.5, .2, 2.7, 18.4, .5, 3.75, 0], [52, 0, 2.6, 18.6, 0, 3.7, 0], [60, 0, 2.5, 17.4, 0, 3.6, 0]];
const bakis = V(0, 0, 0), kon = V(0, 0, 0);
function kamera(t) { let i = 0; while (i < KAM.length - 2 && t > KAM[i + 1][0]) i++; const a = KAM[i], b = KAM[i + 1], k = yum(kis((t - a[0]) / (b[0] - a[0]))); const f = (j) => lerp(a[j], b[j], k);
  kon.set(f(1) + S(t * .4) * .08, f(2) + S(t * .53) * .05, f(3)); bakis.set(f(4), f(5), f(6)); }

const kirp = (t, i) => { const p = (t + i * 1.37) % 3.6; return p < .16 ? S(p / .16 * PI) : 0; };
const isik = { ay: 1, gok: 1, ayY: V(0, 0, 0) };
let mercek = .05, solma = 0, poz = 1.42, solR = '#fdf3ea', isima = .3;

function guncelle(t) {
  const G = t >= 8 && t < 21.7; gece.visible = !G; gez.visible = G; mercek = .026;
  solma = Math.max(ara(t, 0, .9, 1, 0), Math.min(ara(t, 7.35, 8), ara(t, 8, 8.7, 1, 0)), Math.min(ara(t, 21.0, 21.7), ara(t, 21.7, 22.4, 1, 0)), ara(t, 58.9, 59.95)); solR = t < 1 || t > 58 ? '#8f8cbf' : '#fff6ec';
  if (G) return gezi(t);
  kamera(t);
  const gc = ara(t, 37.5, 43); mB.color.copy(renkLerp('#dcd6f5', '#8f8cc4', gc)); mB.emissiveIntensity = lerp(.5, .28, gc); // gece yarısına doğru gök koyulaşır
  gokMat.uniforms.a.value.copy(renkLerp('#565da3', '#23285e', gc)); gokMat.uniforms.b.value.copy(renkLerp('#deb6d2', '#7a68ab', gc)); sc.fog.color.copy(renkLerp('#bdaad2', '#6a5f9f', gc)); poz = 1.42; sc.fog.near = 22; sc.fog.far = 80;
  ay.color.set('#ffeee4'); isik.ay = lerp(1.5, 1.35, gc); isik.ayY.set(5, 8, 11); gok.color.set('#c5c3f2'); isik.gok = lerp(1.2, .75, gc); yari.color.set('#a9adea'); yari.groundColor.set('#c9b0d8'); yari.intensity = lerp(.75, .5, gc); arka.intensity = .55; isima = .3;
  ay.target.position.set(kis((t - 28) / 8) * 3 * (t < 41 ? 1 : 0) + 1, 0, 0); gok.target.position.copy(ay.target.position);
  const y6 = 0, bitti = t >= 50;
  // saat
  const kalan = t < 40 ? lerp(620, 10, t / 40) : t < 50 ? 50 - Math.floor(t + 1e-4) : 50 - t; ibre[1].rotation.z = kalan / 10 * PI / 180; ibre[0].rotation.z = kalan / 120 * PI / 180;
  const yan = t < 40 ? .4 : ara(t, 40, 50, .4, 1, lin); camlar.forEach((c) => { c.m.emissiveIntensity = 1.15 * kis((yan - c.e) * 12 + .5); });
  bulutlar.forEach((b, i) => { b.position.x += 0; b.position.y = [24, 22, 31, 13, 13][i] + S(t * .3 + i) * .3; });

  // 6
  const yur1 = t > 35.2 && t < 36.4, yur2 = t > 40.4 && t < 42.3, bin = ara(t, 42.3, 43.0, 0, 1, lin);
  const by = t < 44 ? ara(t, 38.4, 41.2, 12, -.3, (k) => 1 - (1 - k) ** 3) : lerp(-.3, 0, 0) + ara(t, 44, 57, 0, 1, (k) => k * k * (2 - k)) * 9.8, bz = -1.6 - ara(t, 44.5, 57, 0, 1, (k) => k * k) * 22, bx = lerp(7.6, .5266 * (17.9 - bz) * .735, ara(t, 44, 47)); // kadrajın sağında kalır
  const bs = ara(t, 50, 57, .86, .05, lin), sall = S(t * 1.1) * .035;
  let x6 = lerp(3.0, 4.75, ara(t, 35.2, 36.4)), z6 = 0, ry6 = 0;
  if (t > 40.4) { const k = ara(t, 40.4, 42.3); x6 = lerp(4.75, 6.6, k); z6 = lerp(0, -1.6, yum(kis(k * 1.6))); }
  if (yur1) ry6 = .55; if (yur2) ry6 = 1.0; ry6 = t > 32 && !yur1 && !yur2 && t < 40.4 ? ara(t, 32, 33, 0, .45) : ry6;
  const uzat = ara(t, 36.9, 37.9) * ara(t, 38.7, 39.2, 1, 0), oksa = ara(t, 33.7, 34.3) * ara(t, 34.9, 35.3, 1, 0), at = ara(t, 26.1, 26.5) * ara(t, 27.4, 27.8, 1, 0), koyar = ara(t, 22, 22.6) * ara(t, 25.6, 26, 1, 0), tut = ara(t, 28.4, 28.8);
  const P6 = { x: x6, y: yer(x6, z6) + y6, z: z6, ry: ry6, adim: yur1 || yur2 ? t * 1.75 : undefined, biyik: 1, kirp: Math.max(kirp(t, 0), t < 7 ? .35 : 0), agiz: 'gul',
    bak: t < 8 ? [S(t * .7) * .5, 0] : t < 28 ? [-.8, -.5] : [.8, -.1], one: koyar * .1 + uzat * .12 + ara(t, 32.2, 33) * ara(t, 36, 36.4, 1, 0) * .1, egim: at * -.12 + S(t * 1.3) * .012,
    sol: tut > 0 && t > 28 ? [-1.36, lerp(.95, .98, tut), .42] : t > 22 && t < 28 ? [-1.25, 1.35 + S(t * 4.4) * .18 * koyar + at * .5, .6] : undefined,
    sag: t < 38.4 || uzat > 0 ? [lerp(1.34, 1.62, uzat), lerp(1.02, 1.62, uzat), lerp(.35, .55, uzat)] : t < 40.4 ? [1.35, 2.7 + S(t * 9) * .12, .3] : undefined, hop: 0, s: 1 };
  if (oksa) P6.bak = [.8, .3];
  if (bin > 0) { const k = yum(bin); P6.x = lerp(6.6, bx, k); P6.z = lerp(-1.6, bz, k); P6.y = lerp(yer(6.6, -1.6), by + .12, k) + S(bin * PI) * 1.05; P6.s = lerp(1, .74, k); P6.ry = lerp(1, -.25, k); P6.biyik = 1; P6.sag = P6.sol = undefined; P6.adim = undefined;
    if (bin >= 1) { P6.s = .74 * bs / .86; P6.y = by + .14 * bs; P6.x = bx; P6.z = bz; P6.bak = [-.8, -.4]; P6.sol = [-1.45, 2.5 + S(t * 7) * .16, .5]; P6.sag = [1.05, 1.35, .7]; P6.ry = -.3; } }
  alti.kok.visible = t < 57; alti.poz(P6);
  // bavul
  const ac = ara(t, 22.0, 22.6) * ara(t, 27.6, 28.05, 1, 0, (k) => k * k); kapak.rotation.x = -ac * 1.75;
  bavul.visible = t > 21 && bin < .97; if (t < 28.4) { bavul.position.set(1.45, yer(1.45, 1.35), 1.35); bavul.rotation.set(0, .22, 0); bavul.scale.setScalar(1); }
  else { const h = alti.el(0), k = tut; bavul.position.set(lerp(1.45, h.x, k), lerp(yer(1.45, 1.35), h.y - .92, k), lerp(1.35, h.z, k)); bavul.rotation.set(0, lerp(.22, ry6 * .8, k), S(t * 7) * (yur1 || yur2 ? .06 : 0)); bavul.scale.setScalar(lerp(1, .82, k) * (1 - bin * .6)); }
  ani.forEach((g, i) => { const a = 22.7 + i * .7, u = ara(t, a, a + .35, 0, 1, pop), d = ara(t, a + .35, a + .95, 0, 1, (k) => k * k); g.visible = t > a && d < 1 && t < 26; g.position.set(lerp(1.75, 1.42, d), lerp(3.55, .75, d) + S(d * PI) * .35, lerp(1.5, 1.3, d)); g.rotation.set(0, S(t * 3) * .5, d * 3); g.scale.setScalar(Math.max(.001, u * 1.15 * (1 - d * .5))); });
  taslar.forEach((k, i) => { const a = 26.1 + i * .65, p = ara(t, a, a + .65, 0, 1, lin), X = 4.5 + i * .72, Z = 1.75 - i * .2; k.visible = t > a; k.position.set(lerp(1.45, X, p), lerp(.7, yer(X, Z) + .12, p) + S(p * PI) * 1.9, lerp(1.35, Z, p)); k.rotation.set(p * 4 + i, i * 2, p * 3); });
  // 7
  const g7 = ara(t, 29.9, 32.9, 0, 1, (k) => 1 - (1 - k) ** 1.7), yr1 = t > 29.9 && t < 32.6, yr2 = t > 40.4 && t < 42.9, dn = ara(t, 40.4, 42.9);
  const x7 = t < 40.4 ? lerp(13, 6.75, g7) : lerp(6.75, YUVA[3], dn), z7 = t < 40.4 ? .25 : .25 + S(dn * PI) * 1.2, al = ara(t, 37.3, 38.1) * ara(t, 38.6, 39.4, 1, 0), buyu = ara(t, 50, 50.6, .76, 1, pop), kal = ara(t, 49.5, 50.2);
  const zip = (g) => bitti ? Math.abs(S((t - 50) * PI * 1.25 - g * .8)) * .75 * kis((t - 50 - g * .12) / .3) * ara(t, 55.5, 59, 1, .4) : 0, ez = (g) => bitti ? Math.max(0, .09 - zip(g) * .2) * kis((t - 50.2) * 3) : 0;
  const P7 = { x: x7, y: yer(x7, z7), z: z7, s: buyu, ry: yr1 ? -.75 : t < 40.4 ? lerp(-.6, -.45, 1) : yr2 ? -.8 : 0, adim: yr1 || yr2 ? t * 1.9 : undefined, hiz: .85, kirp: Math.max(kirp(t, 4), oksa * .75), hop: zip(3), ezik: ez(3) + oksa * .05,
    bak: t < 33.6 ? [-.5, -1.2] : t < 40.4 ? [-.8, .2] : bitti ? [0, .3] : t > 43 ? [.8, .5] : [-.5, 0], one: t < 33.6 ? .1 : 0, agiz: bitti ? 'sevinc' : t < 34 ? 'endise' : t < 37.9 && t > 36.8 ? 'o' : 'gul',
    sol: bitti ? [-1.15, 2.7, .25] : t < 34 && !yr1 ? [-.25, 1.35, .5] : al > 0 ? [lerp(-.35, -1.2, al), lerp(1.2, 1.62, al), lerp(.35, .45, al)] : undefined, sag: t < 34 && !yr1 ? [.12, 1.35, .52] : t > 38.4 ? [lerp(.98, 1.2, kal), lerp(1.35, 3.5, kal), .35] : undefined };
  yedi.kok.visible = t > 29.8; if (t > 29.8) yedi.poz(P7);
  // okşama: 6'nın eli 7'nin başında (dünya konumundan yerel konuma)
  if (oksa > 0) { const h = alti.kok.worldToLocal(V(6.45, yer(6.75, .25) + 2.75 + S(t * 9) * .03, .4)); const r = [1.34, 1.02, .35]; P6.x += oksa * .75; alti.poz({ ...P6 }); const h2 = alti.kok.worldToLocal(V(6.6 + S(t * 9) * .1, yer(6.75, .25) + 2.66, .35)); P6.sag2 = 1; P6.sol = P6.sol; const el = [lerp(r[0], h2.x, oksa), lerp(r[1], h2.y, oksa), lerp(r[2], h2.z, oksa)]; fenerSol = oksa; alti.poz({ ...P6, sag: el }); } else fenerSol = 0;
  // 2 0 2
  ucu.forEach((u, i) => { const x = YUVA[i]; u.poz({ x, y: yer(x, 0), z: 0, kirp: kirp(t, i + 1), hop: zip(i), ezik: ez(i), egim: S(t * 1.2 + i) * .018, ry: t > 22 && t < 40 ? .25 : 0, bak: t < 8 ? [S(t * .8 + i) * .6, 0] : t < 40 ? [.7, 0] : bitti ? [0, .3] : [.8, .5], agiz: bitti ? 'sevinc' : t > 40 ? 'o' : 'gul',
    sol: bitti ? [-1.15, 2.75, .25] : undefined, sag: bitti ? [1.15, 2.75, .25] : t > 44 && i === 2 ? [1.1, 2.75 + S(t * 7) * .12, .3] : undefined }); });
  // fener
  { const a = alti.el(1), b = yedi.el(t < 39.3 ? 0 : 1), kk = ara(t, 38.0, 38.5), k2 = ara(t, 39.0, 39.6); let p;
    if (t < 38) p = a; else if (t < 38.5) p = a.lerp(yedi.el(0), kk); else if (t < 39.6) p = yedi.el(0).lerp(yedi.el(1), k2); else p = b;
    if (fenerSol > 0) p = alti.el(0).lerp(alti.el(1), 0).add(V(.05, .1, .55)).lerp(alti.el(1), Math.max(0, 1 - fenerSol * 2)); // okşarken fener öbür elde
    fener.position.copy(p); fener.position.y -= .02; fener.rotation.z = S(t * 2.1) * .07; fener.scale.setScalar(1.25); fener.visible = true; }
  const patla = fis.reduce((m, f) => Math.max(m, t >= f.a ? Math.exp(-(t - f.a) * 2.6) : 0), 0);
  const ti = 1 + .05 * S(t * 7) + .03 * S(t * 17); fenerI.position.copy(fener.position).add(V(0, -.35, .35)); fenerI.intensity = 3.6 * ti * (1 + kal * .5); fenerPar.material.opacity = .42 * ti + kal * .12; fenerPar.scale.setScalar(3.4 + kal);
  isik.ay += patla * .35; if (bitti) { ay.color.lerp(new T.Color('#ffe2c4'), .35 + patla * .25); isima = .42 + patla * .15; }
  // balon, yıldız
  balon.visible = t > 38.3 && t < 57; balon.position.set(bx, by, bz); balon.scale.setScalar(bs); balon.rotation.z = sall * kis((t - 43.5) * .6); balon.rotation.y = .15;
  const yk = ara(t, 56.3, 57.3, 0, 1, pop); sonY.visible = yk > 0; sonY.position.set(16, 9.5, -23.6); sonY.scale.setScalar(Math.max(.001, yk * (1 + .12 * S(t * 4)))); sonY.rotation.z = t * .15;
  // geri sayım
  sayilar.forEach((g, i) => { const a = 40 + i, d = t - a; g.visible = d >= 0 && d < 1; if (!g.visible) return; const k = ara(d, 0, .32, 0, 1, pop) * ara(d, .8, 1, 1, 0); g.scale.setScalar(Math.max(.001, 3.5 * k)); g.position.set(-.1 + ara(t, 40, 41.6, 2.6, 0), ara(t, 40, 41.6, 5.3, 6.2) + S(t * 2) * .05, -2); g.rotation.set(0, ara(d, 0, .45, -.9, 0) + S(t * 1.5) * .06, 0); });
  kutla.visible = t > 51.4; kutla.position.set(.45, 6.2, -1.2); kutla.userData.h.forEach((k, i) => { const u = kis((t - 51.5 - i * .09) / .6); k.scale.setScalar(Math.max(.001, pop(u))); k.position.y = S(t * 2 + i * .6) * .025; k.rotation.z = (1 - u) * .5 + S(t * 1.6 + i) * .02; });
  fisek(t); return t;
}
let fenerSol = 0;

function gezi(t) {
  const m = (t - 8) / 13.7 * 12, a = Math.min(m, 11.98); mercek = .028;
  kon.set(S(t * .35) * .7, 2.1 + S(t * .5) * .15, 10.6 - S((t - 8) / 13.7 * PI) * -.6); bakis.set(0, .72, 0);
  geza.rotation.z = m / 12 * PI * 2;
  poz = 1.18; const us = mevs(a, ['#7f9ed6', '#7cc3e6', '#5ab6ea', '#eda37c']), al = mevs(a, ['#d3d0f0', '#fad3dd', '#fde6ae', '#fbd0a4']); gokMat.uniforms.a.value.copy(us); gokMat.uniforms.b.value.copy(al); sc.fog.color.copy(al); sc.fog.near = 12; sc.fog.far = 42;
  ay.color.copy(mevs(a, ['#fff4ee', '#fff3e2', '#ffefcc', '#ffe2bd'])); isik.ay = 1.55; isik.ayY.set(5, 9, 9); ay.target.position.set(0, 0, 0); gok.target.position.set(0, 0, 0); gok.color.set('#e6ecff'); isik.gok = 1.35; yari.color.set('#eef2ff'); yari.groundColor.set('#ffe9d8'); yari.intensity = .7; arka.intensity = .35; isima = .22;
  const yaz = kis(1 - Math.abs(m - 6.8) / 1.9); gunes.scale.setScalar(1 + yaz * .5); gunesP.scale.setScalar(9 + yaz * 5); gunesP.material.opacity = .35 + yaz * .25;
  gb.forEach((b, i) => { b.position.x = ((([-8, -2, 9, 3.4, -13][i] - t * .35 + 16) % 32) + 32) % 32 - 16; });
  alti.kok.visible = true; const yor = ara(t, 19.2, 21);
  alti.poz({ x: 0, y: 0, z: .1, ry: .62, s: .86, adim: (t - 8) * lerp(1.65, 1.5, yor), hiz: 1, biyik: ara(t, 16.8, 19.8), kirp: Math.max(kirp(t, 0), yor * .4), agiz: m > 3 && m < 8.2 ? 'sevinc' : 'gul', bak: [.3, 0], one: .04 + yor * .1, sag: [1.36, 1.15 + S(t * 9) * .05, .5] });
  fener.visible = true; alti.el(1, fener.position); fener.rotation.z = S(t * 9) * .12; fener.scale.setScalar(1.05); fenerI.position.copy(fener.position).add(V(0, -.3, .4)); fenerI.intensity = 1.6; fenerPar.material.opacity = .22; fenerPar.scale.setScalar(2.4);
  const w = [kis(1 - (Math.abs(m - 3.8) - 1.1) / .7), kis(1 - (Math.abs(m - 9.7) - .9) / .7)], mod = (x, n) => ((x % n) + n) % n;
  ucus.forEach((l, k) => l.forEach((g, i) => { const [r1, r2, r3, r4] = g.userData.r, hz = k ? 2.6 : 1.1; g.visible = w[k] > .3; g.position.set(mod(r1 * 18 - t * hz * (.7 + r4 * .6), 18) - 9, mod(r2 * 9 - t * (.5 + r4 * .5), 9) - 2.5 + S(t * 1.6 + i) * .25, -5 + r3 * 9.5); g.rotation.set(t * (1 + r4) + i, t * .8 + i * 2, t * 1.3 * r3 + i); g.scale.setScalar(w[k] * (k ? .32 + r4 * .2 : .22 + r4 * .15)); }));
}

// ── birikimli çizim ──
const hf = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, rtS = new T.WebGLRenderTarget(W, H, { ...hf, samples: 0 }), rtA = new T.WebGLRenderTarget(CW, CH, { ...hf, type: T.FloatType, depthBuffer: false }), rtB = [0, 1].map(() => new T.WebGLRenderTarget(CW / 4, CH / 4, { ...hf, depthBuffer: false }));
const ek = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), ekS = new T.Scene(), ekM = new T.Mesh(new T.PlaneGeometry(2, 2)); ekS.add(ekM);
const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', sm = (fs, un, o = {}) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u;' + fs, uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, ...o });
const mTop = sm('uniform sampler2D d;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(d,u).rgb,vec3(6.))*k,1.);}', { d: null, k: 1 }, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor });
const mBul = sm('uniform sampler2D d;uniform vec2 y;uniform float e;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-12;i<=12;i++){float w=exp(-float(i*i)/50.);vec3 q=texture2D(d,u+y*float(i)).rgb;c+=max(q-e,0.)*w;s+=w;}gl_FragColor=vec4(c/s,1.);}', { d: null, y: new T.Vector2(), e: 0 });
const mSonuc = sm(`uniform sampler2D d,b;uniform float g,s,z;uniform vec3 r;
 vec3 ton(vec3 x){return x*(1.+x/2.4)/(1.+x*.78);} // yumuşak omuz
 vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
 void main(){vec3 c=texture2D(d,u).rgb;c+=texture2D(b,u).rgb*g*2.;c=ton(c*z);float v=distance(u,vec2(.5));c*=1.-.28*smoothstep(.35,.85,v);c=srgb(clamp(c,0.,1.));c=mix(c,r,s);c+=(h(u*vec2(1920.,1080.))-.5)/255.;gl_FragColor=vec4(c,1.);}`, { d: null, b: null, g: .3, s: 0, z: 1.4, r: V(0, 0, 0) });
const ciz = (m, hedef, sil = true) => { ekM.material = m; ren.setRenderTarget(hedef); if (sil) ren.clear(); ren.render(ekS, ek); };
const hal = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
window.KARE = (t, n = N) => {
  ren.setRenderTarget(rtA); ren.setClearColor(0, 1); ren.clear();
  const G = (x) => x >= 8 && x < 21.7;
  const kk = [alti, yedi, ...ucu]; kk.forEach((k) => k.kayit.basla()); KAYIT.ac = true;
  for (const d of [-.2, -.133, -.067, 0, .067, .133, .2]) { const u = Math.max(0, t + d); if (G(u) !== G(t)) continue; guncelle(u); kk.forEach((k) => k.kayit.gec()); }
  KAYIT.ac = false; kk.forEach((k) => k.kayit.bitir());
  for (let i = 0; i < n; i++) {
    let tt = t + (hal(i + 1, 2) - .5) * .016; if (G(tt) !== G(t)) tt = t; guncelle(Math.max(0, tt));
    const a = 2 * PI * hal(i + 1, 3), r = Math.sqrt((i + .5) / n), b = 2 * PI * (i * .618034), rr = Math.sqrt(hal(i + 1, 2)) * .93;
    kam.position.copy(kon); kam.up.set(0, 1, 0); kam.lookAt(bakis); kam.updateMatrix(); const sag = V(0, 0, 0).setFromMatrixColumn(kam.matrix, 0), ust = V(0, 0, 0).setFromMatrixColumn(kam.matrix, 1);
    kam.position.addScaledVector(sag, C(a) * r * mercek).addScaledVector(ust, S(a) * r * mercek); kam.lookAt(bakis);
    kam.setViewOffset(W, H, hal(i + 1, 5) - .5, hal(i + 1, 7) - .5, W, H); gokK.position.copy(kam.position);
    const u = isik.ayY.clone().normalize(), p = V(0, 1, 0).cross(u).normalize(), q2 = u.clone().cross(p); // geniş ay: yumuşak kenar
    ay.position.copy(ay.target.position).addScaledVector(u, 40).addScaledVector(p, C(a * 1.0 + 1) * r * 7).addScaledVector(q2, S(a + 1) * r * 7); ay.intensity = isik.ay;
    gok.position.copy(gok.target.position).add(V(C(b) * rr, Math.sqrt(1 - rr * rr), S(b) * rr * .9 + .25).normalize().multiplyScalar(40)); gok.intensity = isik.gok;
    karYag(tt, G(t) ? Math.max(kis((2.4 - (t - 8) / 13.7 * 12) / .8), kis(((t - 8) / 13.7 * 12 - 11) / .7)) : 1);
    ren.setRenderTarget(rtS); ren.clear(); ren.render(sc, kam);
    mTop.uniforms.d.value = rtS.texture; mTop.uniforms.k.value = 1 / n; ciz(mTop, rtA, false);
  }
  const bu = mBul.uniforms; [[rtA, .55, 1], [rtB[1], 0, 1.7], [rtB[1], 0, 2.6]].forEach(([k, e, a]) => { bu.d.value = k.texture; bu.e.value = e; bu.y.value.set(a / (CW / 4), 0); ciz(mBul, rtB[0]); bu.d.value = rtB[0].texture; bu.e.value = 0; bu.y.value.set(0, a / (CH / 4)); ciz(mBul, rtB[1]); });
  const s = mSonuc.uniforms; s.d.value = rtA.texture; s.b.value = rtB[1].texture; s.g.value = isima; s.s.value = solma; s.z.value = poz; const c = new T.Color(solR); c.convertLinearToSRGB(); s.r.value.set(c.r, c.g, c.b); ciz(mSonuc, null);
};
window.__s = { ren, sc, T, ay, gok, karM }; window.HAZIR = true;
if (!q.has('cekim')) { let b = performance.now(); (function d() { window.KARE((performance.now() - b) / 1000 % 60, 2); requestAnimationFrame(d); })(); }
