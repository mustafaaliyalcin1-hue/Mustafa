// AYÇEKEN · toplanabilirler: inciler (kabuk yatağında), ay kırıkları, kırılan deniz kapları, yere saçılan geçici inciler.
// Hepsi InstancedMesh: inci 2 çizim + ortak ışıltı 1, kırık 2 (kristal, huzme), kap çeşit başına 1, kırık parçası 1.
// Kapların incisi yalnızca ilk kırılışta düşer (durum.kaplar[id]); kap 'kontrol'de geri gelir ama içi boş ve soluktur.
import * as THREE from '../vendor/three/three.module.min.js';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
const GECICI = 48, PARCA = 72, ISIK = 420, KIVIL = 96, GORUS = 78, OMUR = 20, PI = Math.PI;
const rast = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const ozet = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 99991; return h; };
const C = h => new THREE.Color(h), yumusak = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// ---------- geometri yardımcıları
const sade = g => { if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; };
// f(c,x,y,z,ny,q): q = dörtgen yüzün ortası (keskin boyalı bezeme için)
function boya(g, f) { g = sade(g); const p = g.attributes.position, n = g.attributes.normal, r = new Float32Array(p.count * 3), c = new THREE.Color(), q = [0, 0, 0]; for (let i = 0; i < p.count; i++) { if (i % 6 === 0) { q[0] = q[1] = q[2] = 0; for (let k = i * 3; k < Math.min(p.count * 3, i * 3 + 18); k++) q[k % 3] += p.array[k] / 6; } f(c, p.getX(i), p.getY(i), p.getZ(i), n.getY(i), q); r[i * 3] = c.r; r[i * 3 + 1] = c.g; r[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(r, 3)); return g; }
const duz = (g, renk) => boya(g, c => c.set(renk));
const boru = (nokta, r, boyR = 5, uz = 10, kapali = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nokta.map(v => new THREE.Vector3(...v)), kapali), uz, r, boyR, kapali);
const torna = (profil, dilim) => new THREE.LatheGeometry(new THREE.SplineCurve(profil.map(v => new THREE.Vector2(...v))).getPoints(profil.length * 3 + 2), dilim);
const bicimle = (g, f) => { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };

// Tarak kabuğu: kaburgalı yelpaze (menteşe başlangıçta, +z'ye açılır). kaldir>0 çanak yönü
function kabukYarim(R, cukur) { // düzlem yelpaze + bombe; kenarı zikzak, sırtı kaburgalı
  const A = 18, B = 6, p = [], d = []; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const u = i / A * 2 - 1, a = u * 1.5, v = j / B, t = i % 2 ? 1 : -1, r = R * v * (1.62 - .5 * u * u) * (1 + (j === B ? t * .035 : 0)), y = -cukur * Math.sin(Math.min(1, v * 1.02) * PI * .86 + .18) * (1 - u * u * .55) + t * .011 * v; p.push(Math.sin(a) * r * .86, y, Math.cos(a) * r - R * .72); }
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const k = j * (A + 1) + i; d.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(d); g.computeVertexNormals(); return g; }
function kabukGeo() {
  const R = .34, ic = C(0xffe6ea), sari = C(0xf6c9a0), kenar = C(0xc05f86), dis = C(0x5d3f72);
  const b = (g, k) => boya(g, (c, x, y, z) => { const v = Math.min(1, Math.hypot(x / .86, z + R * .72) / (R * 1.5)); c.copy(ic).lerp(sari, yumusak(.05, .5, v) * .55).lerp(kenar, yumusak(.5, .85, v) * .85).lerp(dis, yumusak(.82, 1, v) * k); });
  const alt = b(kabukYarim(R, .15), .7), ust = kabukYarim(R * .97, .13); ust.scale(1, -1, 1); { const d = ust.index.array; for (let i = 0; i < d.length; i += 3) { const t = d[i]; d[i] = d[i + 1]; d[i + 1] = t; } ust.computeVertexNormals(); }
  const ustB = b(ust, 1); ustB.translate(0, 0, R * .72); ustB.rotateX(-1.2); ustB.translate(0, .02, -R * .72); alt.translate(0, .22, 0); ustB.translate(0, .22, 0);
  const kum = boya(new THREE.SphereGeometry(.47, 12, 3, 0, 6.2832, 0, PI / 2).scale(1, .2, .92).translate(0, -.03, -.02), (c, x, y, z) => { const v = Math.hypot(x, z) / .47; c.set(0xcdb7a6).lerp(C(0x7f6a86), yumusak(.55, 1, v)).multiplyScalar(.92 + rast(x * 9 + z * 5) * .16); });
  const ot = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, u = .13 + rast(i) * .11, g = new THREE.ConeGeometry(.024, u, 4, 1); g.translate(0, u / 2, 0); g.rotateZ((rast(i + 3) - .5) * .8); g.translate(Math.sin(a) * .39, 0, Math.cos(a) * .35); ot.push(boya(g, (c, x, y) => c.set(0x2a6b5e).lerp(C(i % 3 ? 0x8fd6a0 : 0xff9c86), yumusak(0, .18, y)))); }
  const tas = [[-.3, .2, .09], [.33, -.12, .07], [.24, .3, .05]].map(([x, z, r]) => { const g = new THREE.SphereGeometry(r, 7, 5); g.scale(1, .6, .85); g.translate(x, .01, z); return boya(g, (c, X, y) => c.set(0x54586f).lerp(C(0xa9a6b5), yumusak(0, r * .6, y))); });
  return mergeGeometries([kum, alt, ustB, ...ot, ...tas]);
}
// Ay kırığı: kopmuş hilal parçası; bir ucu sivri, öbür ucu çentikli kırık. Çevresinde küçük kıymıklar
function kristalGeo() {
  const N = 9, K = 6, p = [], hal = [], acilar = []; for (let i = 0; i <= N; i++) { const t = i / N, a = -1.95 + t * 3.0, kal = Math.pow(Math.sin(PI * Math.min(1, .06 + t * .78)), .8), h = []; for (let k = 0; k < K; k++) { const b = k / K * 2 * PI + .3, j = 1 + (rast(i * 13 + k * 7) - .5) * .3, rr = .40 + Math.cos(b) * .2 * kal * j - (1 - kal) * .05, y = Math.sin(b) * .13 * kal * j, ek = i === N ? (rast(k * 5.3) - .3) * .3 : 0; h.push([Math.cos(a + ek) * rr, Math.sin(a + ek) * rr, y]); } hal.push(h); acilar.push(a); }
  const uc = (a, b, c) => p.push(...a, ...b, ...c); for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = hal[i][k], b = hal[i][(k + 1) % K], c = hal[i + 1][k], d = hal[i + 1][(k + 1) % K]; uc(a, c, b); uc(b, c, d); }
  for (const [i, ters, dis] of [[0, 0, -.03], [N, 1, -.11]]) { const h = hal[i], a = acilar[i] + (i ? dis : dis), o = [Math.cos(a) * .4, Math.sin(a) * .4, 0]; for (let k = 0; k < K; k++) ters ? uc(h[k], o, h[(k + 1) % K]) : uc(h[(k + 1) % K], o, h[k]); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); g.translate(-.12, .04, 0);
  const fil = C(0xfff0cf), mavi = C(0x8fc4ff), mor = C(0x9a86ff), sicak = C(0xffb36b); let yuz = 0; g = boya(g, (c, x, y) => { const f = Math.floor(yuz++ / 3), t = rast(f * 3.1); c.copy(fil).lerp(mavi, yumusak(.15, -.45, y) * .75 + t * .2).lerp(mor, t > .8 ? .45 : 0).lerp(sicak, yumusak(.15, .5, y) * .55).multiplyScalar(.6 + t * .5); });
  const kiy = [[.42, .46, .02, .09], [.3, .6, -.05, .06], [.52, .3, .08, .05], [-.02, -.02, .03, .1], [.16, .1, -.06, .055]].map(([x, y, z, r], i) => { const o = new THREE.OctahedronGeometry(r, 0); o.scale(.6, 1.5, .6); o.rotateZ(i * 1.3); o.translate(x, y, z); return boya(o, c => c.set(i % 2 ? 0xffd9a0 : 0xb9dcff)); });
  return mergeGeometries([g, ...kiy]);
}
// ---------- kaplar
const KAPLAR = [
  { r: .3, h: 1.08, renk: [0x2f8f8a, 0xf0dcb4, 0x1d5663], geo() { // ince boyunlu amfora: yeşil sır, dalga bezemesi, mumlu tıpa
    const g = torna([[.11, 0], [.16, .02], [.14, .1], [.27, .38], [.31, .58], [.24, .76], [.11, .88], [.1, .98], [.16, 1.04], [.13, 1.05]], 16), s = C(0x2c8c88), k = C(0x15424f), kr = C(0xf3dfb8), t = C(0xb8694a);
    const govde = boya(g, (c, x, y, z, ny, q) => { const a = Math.atan2(z, x), b = yumusak(.2 + Math.sin(a * 5) * .06, .3 + Math.sin(a * 5) * .06, y); c.copy(t).lerp(k, yumusak(.2, 0, y) * .45).lerp(s, b).multiplyScalar(.72 + .4 * yumusak(.1, .8, y)); if (q[1] > .43 && q[1] < .47 || q[1] > .69 && q[1] < .73 || q[1] > 1.0) c.copy(kr); });
    const dalga = [0, 1].map(i => duz(bicimle(new THREE.TorusGeometry(.305, .017, 4, 54).rotateX(PI / 2), v => { const a = Math.atan2(v.z, v.x); v.y += .55 + i * .06 + Math.sin(a * 9 + i) * .024; const k = 1.0 - Math.max(0, v.y - .58) * .45; v.x *= k; v.z *= k; }), i ? 0xffb27a : 0xf3dfb8));
    const kulp = [1, -1].map(i => duz(boru([[i * .1, .95, 0], [i * .27, .97, 0], [i * .33, .82, 0], [i * .26, .68, 0]], .028, 5, 8), 0x1d5f66)), tipa = duz(new THREE.CylinderGeometry(.09, .1, .1, 9).translate(0, 1.07, 0), 0xb0473f), mum = duz(new THREE.SphereGeometry(.05, 6, 4).translate(.09, 1.0, .04), 0xc95a4c);
    return mergeGeometries([govde, ...dalga, ...kulp, tipa, mum]); } },
  { r: .42, h: .86, renk: [0xc9694d, 0xe8c9a2, 0x7a3b3a], geo() { // karınlı küp: pişmiş toprak, halat, midyeler, deniz kulağı kapak
    const g = torna([[.2, 0], [.27, .02], [.41, .22], [.45, .4], [.37, .6], [.23, .7], [.24, .76], [.3, .8]], 18), a1 = C(0x6e3438), a2 = C(0xd0714f), kr = C(0xf0d2a8);
    const govde = boya(g, (c, x, y, z, ny, q) => { c.copy(a1).lerp(a2, yumusak(0, .45, y)).multiplyScalar(.8 + y * .35); const u = Math.round((Math.atan2(q[2], q[0]) / (2 * PI) + .5) * 18), s = Math.floor(q[1] / .045); if (q[1] > .77 || s === 11 || s === 5 && u % 2 || s === 6 && !(u % 2)) c.copy(kr); if (s === 12) c.set(0x3f7f86); });
    const benek = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, o = new THREE.OctahedronGeometry(.036, 0); o.scale(1, 1.3, .5); o.translate(0, .4, .452); o.rotateY(a); benek.push(duz(o, 0xffdcae)); }
    const halat = boya(bicimle(new THREE.TorusGeometry(.245, .035, 6, 32).rotateX(PI / 2).translate(0, .69, 0), v => { const a = Math.atan2(v.z, v.x); v.y += Math.sin(a * 16) * .01; }), (c, x, y, z) => c.set(0xc8a878).multiplyScalar(.75 + .3 * (Math.sin(Math.atan2(z, x) * 16 + y * 60) > 0)));
    const midye = [.4, .75, 1.05, .6].map((a, i) => { const m = new THREE.CylinderGeometry(.022, .05, .055, 6, 1, true); m.rotateX(PI / 2); m.translate(0, 0, .43 - i * .012); m.rotateX(-.1 + i * .14); m.rotateY(a * 1.6); m.translate(0, .24 + (i % 2) * .09, 0); return boya(m, (c, x, y, z) => c.set(i % 2 ? 0xe9e2dc : 0xbfc4cf)); });
    const kapak = boya(new THREE.ConeGeometry(.31, .17, 14, 2).translate(0, .87, 0), (c, x, y, z) => c.set(Math.sin(Math.atan2(z, x) * 7) > 0 ? 0xf1d9d2 : 0x9d7f92).multiplyScalar(.7 + yumusak(.78, .95, y) * .4));
    return mergeGeometries([govde, halat, ...benek, ...midye, kapak]); } },
  { r: .42, h: .66, renk: [0xb98a4e, 0x7e5a35, 0x5fb8a8], geo() { // hasır küfe: örgü, yosun ve ağ mantarları taşar
    const g = bicimle(new THREE.CylinderGeometry(.44, .3, .56, 32, 8, true).translate(0, .28, 0), v => { const a = Math.atan2(v.z, v.x), s = Math.round(v.y / .07), k = 1 + (Math.round(a / (PI / 16)) + s) % 2 * .055 + Math.sin(v.y / .56 * PI) * .07; v.x *= k; v.z *= k; });
    const orgu = boya(g, (c, x, y, z) => { const r = Math.hypot(x, z) / (.3 + .25 * y + Math.sin(y / .56 * PI) * .02); c.set(0x5d4128).lerp(C(0xd9ab66), yumusak(1.0, 1.07, r)).multiplyScalar(.7 + y * .6); if (Math.abs(y - .35) < .036) c.lerp(C(0x3f9c94), .7); });
    const agiz = boya(bicimle(new THREE.TorusGeometry(.46, .042, 6, 36).rotateX(PI / 2).translate(0, .57, 0), v => { v.y += Math.sin(Math.atan2(v.z, v.x) * 12) * .014; }), (c, x, y, z) => c.set(Math.sin(Math.atan2(z, x) * 12) > 0 ? 0xd8a963 : 0x94683a)), kulp = [1, -1].map(i => duz(boru([[i * .44, .52, -.12], [i * .56, .66, -.05], [i * .56, .66, .05], [i * .44, .52, .12]], .024, 5, 8), 0x8a6037));
    const ic = duz(new THREE.CircleGeometry(.43, 16).rotateX(-PI / 2).translate(0, .5, 0), 0x1b3f3c), dolgu = [[0, .54, 0, .17, 0x3f8a68], [.2, .53, .1, .14, 0x2f7462], [-.19, .53, .13, .15, 0x55a878], [.05, .54, -.22, .15, 0x357e6d], [-.2, .56, -.12, .1, 0xe9774f], [.23, .57, -.1, .095, 0xf0e0c4], [.02, .64, .12, .09, 0xe9774f]].map(([x, y, z, r, k]) => { const s = new THREE.SphereGeometry(r, 8, 5); s.scale(1, .75, 1); s.translate(x, y, z); return boya(s, (c, a, b, d, ny) => c.set(k).multiplyScalar(.65 + .45 * Math.max(0, ny))); });
    return mergeGeometries([orgu, agiz, ...kulp, ic, ...dolgu]); } },
  { r: .36, h: .82, renk: [0x7a5a9c, 0xe7b9d6, 0x3d2f63], geo() { // burma kavanoz: deniz kestanesi dilimleri, burgu kabuk kapak
    const g = bicimle(torna([[.16, 0], [.25, .02], [.37, .2], [.39, .36], [.3, .52], [.17, .6], [.17, .64], [.21, .67]], 36), v => { const a = Math.atan2(v.z, v.x), k = 1 + Math.sin(a * 9 + v.y * 7) * .05 * Math.sin(Math.min(1, v.y / .6) * PI); v.x *= k; v.z *= k; }), d = C(0x3a2c5e), m = C(0x8d68b4), p = C(0xf0c2dc);
    const govde = boya(g, (c, x, y, z) => { const s = Math.sin(Math.atan2(z, x) * 9 + y * 7); c.copy(d).lerp(m, yumusak(-.7, .5, s)).lerp(p, yumusak(.8, 1, s) * yumusak(.08, .3, y)); c.multiplyScalar(.7 + y * .6); if (y > .6) c.copy(p); });
    const burgu = []; for (let i = 0; i < 4; i++) { const r = .16 - i * .036; burgu.push(boya(new THREE.TorusGeometry(r * .62, r * .52, 6, 14).rotateX(PI / 2 + .12).translate(i * .012, .7 + i * .066, 0), (c, x, y, z, ny) => c.set(i % 2 ? 0xffd9c0 : 0xf2a98f).multiplyScalar(.7 + .35 * Math.max(0, ny)))); } burgu.push(duz(new THREE.ConeGeometry(.03, .1, 6).translate(.05, .96, 0), 0xffe9d6));
    return mergeGeometries([govde, ...burgu]); } },
];

export function kur(G) {
  const S = G.sahne, inciler = [], kiriklar = [], kaplar = [], gecici = [], parcalar = [], kivil = [];
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), O = new THREE.Vector3(), V = new THREE.Vector3(), R = new THREE.Color(), SIFIR = new THREE.Matrix4().makeScale(0, 0, 0);
  let kurulu = false, kabukM, inciM, kristalM, huzmeM, parcaM, isikM, kapM = [], tara = 0, kabukKirli = true, seri = 0, seriT = -9, yakinI = [], yakinK = [], isikN = 0, an = null, poz, renk;

  const ornek = (g, m, n, ek = {}) => { const x = new THREE.InstancedMesh(g, m, Math.max(1, n)); x.frustumCulled = false; x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); x.count = 0; Object.assign(x, ek); S.add(x); return x; };
  const yaz = (m, i, x, y, z, rx, ry, rz, s, sy = s) => m.setMatrixAt(i, M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), O.set(s, sy, s)));

  // --- malzemeler
  const sedef = new THREE.MeshStandardMaterial({ color: 0xd9c8cc, roughness: .3, metalness: 0 });
  sedef.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `float sF=1.-abs(dot(normalize(vViewPosition),normal));vec3 sR=.5+.5*cos(6.283*(sF*1.15+normal.y*.22+vec3(.02,.3,.58)));
    totalEmissiveRadiance+=mix(vec3(.42,.36,.40),sR*vec3(.9,.62,.95),.3+.55*sF)*(.22+.55*sF*sF);float sP=max(0.,dot(normal,normalize(vec3(-.35,.75,.55))));totalEmissiveRadiance+=vec3(1.1,1.05,1.)*pow(sP,40.);`); };
  const kristalMal = new THREE.MeshStandardMaterial({ color: 0x8d93b8, vertexColors: true, flatShading: true, roughness: .34, metalness: .05, emissive: 0xffffff, emissiveIntensity: 1 });
  kristalMal.onBeforeCompile = s => { s.uniforms.zaman = G.uniform.t; s.fragmentShader = 'uniform float zaman;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `float kF=1.-abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance=vColor.rgb*vColor.rgb*(.2+.07*sin(zaman*2.2))+vec3(.2,.42,.85)*pow(kF,2.5)*.75+vec3(1.,.9,.7)*pow(1.-kF,18.)*.35;`); };
  // Işıltılar: kameraya dönük toplamalı noktalar (hâle, zerrecik, kıvılcım) tek çizimde
  const SIS = 'float sis(float d){return exp(-d*d*.00022);}\n';
  const isikMal = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'attribute vec4 poz;attribute vec4 renk;varying vec2 u;varying vec4 c;' + SIS + 'void main(){u=position.xy;c=renk;vec4 m=viewMatrix*vec4(poz.xyz,1.);c.a*=sis(m.z);m.xy+=position.xy*poz.w;m.z+=min(poz.w,.25);gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying vec2 u;varying vec4 c;void main(){float r=length(u);if(r>1.)discard;float a=pow(1.-r,2.4)*.75+(1.-smoothstep(.0,.26,r))*.9;vec2 q=abs(u);a+=max(0.,1.-r)*(.018/(q.x+.03)*.35+.018/(q.y+.03)*.35)*step(1.,c.a*1.0001);gl_FragColor=vec4(c.rgb*a*min(c.a,1.),1.);\n#include <colorspace_fragment>\n}' });
  const huzmeMal = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { t: G.uniform.t },
    vertexShader: 'varying vec3 p;varying float s,k;' + SIS + 'void main(){p=position;vec4 w=instanceMatrix*vec4(position,1.);k=length(instanceMatrix[1].xyz);vec4 m=viewMatrix*w;s=sis(m.z);vec3 n=normalize(mat3(viewMatrix)*mat3(instanceMatrix)*normal);s*=pow(abs(n.z),1.6);gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform float t;varying vec3 p;varying float s,k;void main(){float a=atan(p.z,p.x),y=p.y;float c=.55+.45*sin(a*5.+t*.7)*sin(a*3.-t*.45+y*2.);float g=pow(1.-y,1.8)*smoothstep(0.,.05,y);gl_FragColor=vec4(mix(vec3(1.,.86,.6),vec3(.45,.68,1.),y)*g*c*s*.2,1.);\n#include <colorspace_fragment>\n}' });

  const isik = (x, y, z, b, r, g, m, a) => { if (isikN >= ISIK || a <= .003) return; let i = isikN++ * 4; poz[i] = x; poz[i + 1] = y; poz[i + 2] = z; poz[i + 3] = b; renk[i] = r; renk[i + 1] = g; renk[i + 2] = m; renk[i + 3] = a; };
  const kivilcim = (x, y, z, adet, guc, r, g, b) => { for (let i = 0; i < adet; i++) { let k = kivil.find(k => k.t >= k.o); if (!k) { if (kivil.length >= KIVIL) return; kivil.push(k = {}); } const a = Math.random() * 6.283, e = Math.random() * 1.6 - .5; k.x = x; k.y = y; k.z = z; k.vx = Math.cos(a) * guc * (.4 + Math.random() * .6); k.vz = Math.sin(a) * guc * (.4 + Math.random() * .6); k.vy = e * guc + .8; k.t = 0; k.o = .35 + Math.random() * .45; k.r = r; k.g = g; k.b = b; } };

  // --- yerleşim. Yüzey, çarpışma kutuları hazır olunca bulunur; yüzen/gezen platforma konan eşya onunla taşınır
  const oturt = o => { const z = G.fizik.zemin(o.x, o.z, o.y + .3); o.taban = z.y; if (z.c?.guncelle) { o.c = z.c; o.ox = o.x - z.c.x; o.oy = o.y - z.c.y; o.oz = o.z - z.c.z; o.ot = z.y - z.c.y; } };
  const tasin = o => { const c = o.c; if (c) { o.x = c.x + o.ox; o.y = c.y + o.oy; o.z = c.z + o.oz; o.taban = c.y + o.ot; } };
  const kirikIsik = k => { k.isik?.sil?.(); k.isik = k.alindi ? null : G.gok?.isik?.({ x: k.x, y: k.y + .4, z: k.z, renk: 0xbfd8ff, guc: .75, menzil: 7, titre: .15, hale: 0 }) || null; };
  function inciOturt(o) { oturt(o); if (o.y < o.taban + .25) o.y = o.taban + .3; o.yatak = o.y - o.taban < 1.1; if (o.yatak) { o.y = o.taban + .36; if (o.c) o.oy = o.y - o.c.y; } }
  function kapYerles(o) { oturt(o); o.y = o.taban; if (!o.c) o.kutu = carpisma(o); o.hedef = { pos: new THREE.Vector3(o.x, o.y + o.T.h * .5, o.z), r: o.T.r + .15, h: o.T.h, tur: 'kap', aktif: true, kilit: false, hasarAl: (m, yon) => kapKir(o, yon) }; G.hedefler.push(o.hedef); }
  const carpisma = o => G.fizik.silindir({ x: o.x, z: o.z, r: o.T.r * .92, y0: o.y - .1, y1: o.y + o.T.h * .95, tur: 'ahsap', kameraGecer: true });
  const kapMatris = o => { if (o.i < 0) return; const m = kapM[o.tip]; if (o.kirik) m.setMatrixAt(o.i, SIFIR); else yaz(m, o.i, o.x, o.y - .02, o.z, (rast(o.h) - .5) * .09, rast(o.h + 1) * 6.283, (rast(o.h + 2) - .5) * .09, o.olcek * (o.gel ?? 1)); m.instanceMatrix.needsUpdate = true; };
  const kapRenk = o => { if (o.i < 0) return; const m = kapM[o.tip], bos = G.durum.kaplar?.[o.id], t = rast(o.h + 5); m.setColorAt(o.i, bos ? R.setRGB(.55, .58, .66) : R.setRGB(.92 + t * .14, .9 + rast(o.h + 6) * .14, .9 + rast(o.h + 7) * .14)); m.instanceColor.needsUpdate = true; };
  // Yalnızca yakındaki kaplar çizilir: örnek sırası her taramada yeniden dizilir
  function kapDiz(uzak, sinir) { let ayni = true; for (const o of kaplar) { const y = !o.kirik && uzak(o) < sinir; if (y !== o.i >= 0) { ayni = false; break; } } if (ayni) return; for (const m of kapM) m.count = 0; for (const o of kaplar) { o.i = -1; if (!o.kirik && uzak(o) < sinir) { o.i = kapM[o.tip].count++; kapRenk(o); kapMatris(o); } } for (const m of kapM) m.visible = m.count > 0; }
  function kapKir(o, yon) {
    if (o.kirik || !kurulu) return false; o.kirik = true; o.hedef.aktif = false; if (o.kutu) { G.fizik.sil(o.kutu); o.kutu = null; } kapMatris(o);
    const y = o.y + o.T.h * .5; for (let i = 0; i < 11; i++) { const p = parcalar[parcaS = (parcaS + 1) % PARCA], a = i / 11 * 6.283 + Math.random(), g = 1.2 + Math.random() * 2.2; p.x = o.x + Math.cos(a) * o.T.r * .7; p.z = o.z + Math.sin(a) * o.T.r * .7; p.y = o.y + Math.random() * o.T.h * .9; p.vx = Math.cos(a) * g + (yon?.x || 0) * 2; p.vz = Math.sin(a) * g + (yon?.z || 0) * 2; p.vy = 2 + Math.random() * 3; p.rx = Math.random() * 6; p.rz = Math.random() * 6; p.w = (Math.random() - .5) * 16; p.t = 0; p.o = 1.3 + Math.random() * .9; p.s = .7 + Math.random() * .9; p.yer = null; parcaM.setColorAt(parcaS, R.set(o.T.renk[i % 3])); } parcaM.instanceColor.needsUpdate = true;
    G.efekt?.patlat?.(V.set(o.x, y, o.z), 'toz'); G.ses?.cal?.('kap', { pos: V, guc: .9, perde: .92 + rast(o.h) * .2 }); G.giris?.titret?.(35, .35);
    const D = G.durum; D.kaplar ??= {}; if (!D.kaplar[o.id]) { D.kaplar[o.id] = 1; dusur(o.x, y, o.z, 1 + Math.floor(rast(o.h + 9) * 3)); kapRenk(o); } G.yay('kap', { id: o.id }); return true;
  }
  let parcaS = 0;
  function kapGeriGel(hepsi) { const p = G.oyuncu?.pos; for (const o of kaplar) { if (!o.kirik || !hepsi && p && Math.hypot(p.x - o.x, p.z - o.z) < 2.5) continue; o.kirik = false; o.hedef.aktif = true; if (!o.c) o.kutu = carpisma(o); o.gel = hepsi ? 1 : 0; tara = 0; } }

  function hazir() {
    G.durum.kaplar ??= {}; inciler.forEach(inciOturt); kiriklar.forEach(oturt); kaplar.forEach(oturt); // önce hepsinin zemini, sonra kapların çarpışması
    const sedefVC = G.malzeme.al('boya', { vc: true, cift: true, puruz: .42 }), kapMal = G.malzeme.al('boya', { vc: true, cift: true, puruz: .6 });
    kabukM = ornek(kabukGeo(), sedefVC, inciler.length + 16, { receiveShadow: true }); inciM = ornek(new THREE.SphereGeometry(.135, 14, 10), sedef, inciler.length + 16 + GECICI);
    kristalM = ornek(kristalGeo(), kristalMal, kiriklar.length + 4); const hg = new THREE.CylinderGeometry(.62, .2, 1, 20, 6, true).translate(0, .5, 0); huzmeM = ornek(hg, huzmeMal, kiriklar.length + 4, { renderOrder: 3 });
    KAPLAR.forEach((T, k) => { const l = kaplar.filter(o => o.tip === k); const m = kapM[k] = ornek(l.length ? T.geo() : new THREE.BufferGeometry(), kapMal, l.length, { castShadow: true, receiveShadow: true }); m.visible = false; });
    const pg = new THREE.TetrahedronGeometry(.11, 0); pg.scale(1.2, .35, .9); parcaM = ornek(pg, G.malzeme.al('boya', { puruz: .7, duz: true }), PARCA); for (let i = 0; i < PARCA; i++) { parcalar.push({ t: 1, o: 0 }); parcaM.setColorAt(i, R.set(0xffffff)); }
    const ig = new THREE.InstancedBufferGeometry(); ig.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); ig.setIndex([0, 1, 2, 0, 2, 3]); poz = new Float32Array(ISIK * 4); renk = new Float32Array(ISIK * 4); ig.setAttribute('poz', new THREE.InstancedBufferAttribute(poz, 4).setUsage(THREE.DynamicDrawUsage)); ig.setAttribute('renk', new THREE.InstancedBufferAttribute(renk, 4).setUsage(THREE.DynamicDrawUsage)); ig.instanceCount = 0; isikM = new THREE.Mesh(ig, isikMal); isikM.frustumCulled = false; isikM.renderOrder = 4; S.add(isikM);
    kaplar.forEach(kapYerles); kurulu = true; yenile();
  }
  function yenile() { const D = G.durum; D.kaplar ??= {}; gecici.length = 0; an = null; for (const p of parcalar) p.t = p.o; for (const k of kivil) k.t = k.o; for (const o of inciler) { o.alindi = !!D.inciler[o.id]; o.cek = 0; } for (const k of kiriklar) { k.alindi = !!D.kiriklar[k.id]; kirikIsik(k); } if (!kurulu) return; kapGeriGel(true); for (const o of kaplar) kapRenk(o); tara = 0; kabukKirli = true; }

  // --- toplama
  function incial(x, y, z, deger) { G.durum.inci += deger; seri = G.t - seriT < 1.2 ? Math.min(seri + 1, 12) : 0; seriT = G.t; kivilcim(x, y, z, 7, 1.7, 1, .86, .95); G.yay('inci', { adet: deger, seri, pos: V.set(x, y, z) }); }
  function kirikAl(k) {
    const D = G.durum; k.alindi = true; D.kiriklar[k.id] = 1; k.isik?.sil?.(); k.isik = null; const n = Object.keys(D.kiriklar).length, p = G.oyuncu.pos, tam = n % 3 === 0;
    an = { k, t: 0, x: k.x, y: k.y, z: k.z }; if (tam) { D.canMax += 1; D.can = D.canMax; }
    kivilcim(k.x, k.y, k.z, 30, 3.4, .7, .86, 1.2); G.efekt?.patlat?.(V.set(k.x, k.y, k.z), 'ay'); G.efekt?.halka?.(V.set(p.x, p.y + .15, p.z), 0xbfdcff, 3.2); G.grafik?.flas?.(0xcfe4ff, .28, .5); G.giris?.titret?.(140, .5);
    G.oyuncu.vel?.set(0, 0, 0); const A = G.oyuncu.anim; if (A && !G.oyuncu.suda) { G.oyuncu.kilitle?.(1.5, 'sevinc'); A.hal = 'sevinc'; A.t = 0; } if (!G.oyuncu.suda) G.kamera?.odakla?.(V.set(p.x, p.y + 1.7, p.z), 1.5, { mesafe: 4.6 });
    G.arayuz?.bildir?.(`Ay kırığı ${n}/${kiriklar.length}`, { alt: tam ? 'Bir can kazandın, canın doldu' : `Yeni can için ${3 - n % 3} kırık daha`, sure: 3.6, tur: 'kirik' });
    G.yay('kirik', { id: k.id, sayi: n, canArtti: tam }); if (tam) G.yay('saglik', { can: D.can, canMax: D.canMax });
  }
  // Çevrim içi: kırığı bir arkadaş aldı; herkesin sayılır, sahnesi yalnız alanda oynar
  function uzakKirik(k, uzak) {
    const D = G.durum; k.alindi = true; D.kiriklar[k.id] = 1; k.isik?.sil?.(); k.isik = null; const n = Object.keys(D.kiriklar).length, tam = n % 3 === 0; if (tam) { D.canMax = Math.max(D.canMax, 5 + n / 3 + (D.yukseltme.can || 0)); if (G.mod !== 'olum') D.can = D.canMax; }
    if (!uzak.uzakta) { kivilcim(k.x, k.y, k.z, 30, 3.4, .7, .86, 1.2); G.efekt?.patlat?.(V.set(k.x, k.y, k.z), 'ay'); }
    G.arayuz?.bildir?.(`${uzak.kim || 'Arkadaşın'} ay kırığı buldu: ${n}/${kiriklar.length}`, { alt: tam ? 'Hepiniz bir can kazandınız' : `Yeni can için ${3 - n % 3} kırık daha`, sure: 3.6, tur: 'kirik' });
    G.yay('kirik', { id: k.id, sayi: n, canArtti: tam, uzak }); if (tam) G.yay('saglik', { can: D.can, canMax: D.canMax });
  }
  // Oyuncuya yatay r içinde mi? Yüzerken altta kalana ek pay (alt)
  const erisir = (o, r, alt) => { const p = G.oyuncu.pos, dx = o.x - p.x, dz = o.z - p.z, dy = o.y - p.y; return dx * dx + dz * dz < r * r && dy < 2.3 && dy > (G.oyuncu.suda ? -alt : -1.1); };
  // Mıknatıslanan inci göğse uçar; vardı mı?
  const cek = (o, dt) => { const p = G.oyuncu.pos, dx = p.x - o.x, dy = p.y + .85 - o.y, dz = p.z - o.z, d = Math.hypot(dx, dy, dz); o.cek += dt; const yol = (4 + o.cek * 26) * dt; if (d < .45 + yol || o.cek > 1.2) return true; const k = yol / d; o.x += dx * k; o.y += dy * k; o.z += dz * k; return false; };

  // --- saçılan inciler
  function dusur(x, y, z, adet = 1) { for (let i = 0; i < adet; i++) { if (gecici.length >= GECICI) { const e = gecici.shift(); G.durum.inci += 1; G.yay('inci', { adet: 1, seri: 0, pos: V.set(e.x, e.y, e.z) }); } const a = (i + Math.random() * .7) / adet * 6.283, g = 1.3 + Math.random() * 1.5; gecici.push({ x, y, z, vx: Math.cos(a) * g, vz: Math.sin(a) * g, vy: 4 + Math.random() * 2, t: 0, cek: 0, yat: false }); } }
  let dx1, dz1, dg; const duvar = c => { if (c.gecirgen) return; const u = G.fizik.ustY(c, dx1, dz1), alt = c.tip === 'sil' ? c.y0 : c.y - c.hy; if (u > dg.y + .1 && alt < dg.y + .1 && G.fizik.icinde(c, dx1, dz1, .1)) dg.carp = true; };
  function geciciAdim(g, dt) {
    g.t += dt; if (g.cek) return cek(g, dt); const su = G.gelgit.seviye, F = G.fizik;
    if (!g.yat || g.c?.guncelle || Math.abs(G.gelgit.hiz) > .01 || g.y < su) {
      dx1 = g.x + g.vx * dt; dz1 = g.z + g.vz * dt; dg = g; g.carp = false; if (g.vx || g.vz) F.yakin(dx1, dz1, .15, duvar); if (g.carp) { g.vx *= -.45; g.vz *= -.45; } else { g.x = dx1; g.z = dz1; }
      const z = F.zemin(g.x, g.z, g.y + .05, .05, .25), yer = z.y + .14, sy = su + (G.su?.dalga?.(g.x, g.z) ?? 0) + .03; g.c = z.c;
      if (g.y < sy && sy > yer) { if (!g.islak) { g.islak = true; G.su?.sicrat?.(g.x, g.z, .25); } const f = Math.exp(-3 * dt); g.vx *= f; g.vz *= f; g.vy += ((sy - g.y) * 22 - g.vy * 5) * dt; g.y += g.vy * dt; if (g.y < yer) { g.y = yer; g.vy = Math.max(0, g.vy); } g.yat = false; }
      else { g.islak = false; g.vy -= 17 * dt; g.y += g.vy * dt; if (g.y <= yer) { g.y = yer; const hiz = -g.vy; g.vy = hiz > 1.3 ? hiz * .5 : 0; g.vx *= .72; g.vz *= .72; if (hiz <= 1.3 && Math.hypot(g.vx, g.vz) < .25) { g.vx = g.vz = 0; g.yat = true; } } else g.yat = false; }
    }
    if (g.t > .5 && erisir(g, 4.2, 4)) g.cek = .001; return false;
  }

  function guncelle(dt, t) {
    if (!kurulu) return; const oyun = G.oynuyor && G.oyuncu?.pos, kp = G.kam.position; isikN = 0;
    if ((tara -= dt) <= 0) { tara = .3; const g2 = Math.min(GORUS, G.grafik?.gorus || GORUS) ** 2, op = G.oyuncu?.pos || kp, u = o => Math.min((o.x - kp.x) ** 2 + (o.z - kp.z) ** 2, (o.x - op.x) ** 2 + (o.z - op.z) ** 2); yakinI.length = yakinK.length = 0; for (const o of inciler) if (!o.alindi && u(o) < g2) yakinI.push(o); for (const o of kiriklar) if (!o.alindi && u(o) < g2 * 1.6) yakinK.push(o); kapDiz(u, Math.min(g2, 3600)); kabukKirli = true; }
    // yerleşik inciler
    const ay = G.ay, ayAv = oyun && ay?.pos && (ay.durumAdi === 'atildi' || ay.durumAdi === 'donuyor'); let n = 0, ks = 0;
    for (const o of yakinI) { if (o.alindi) continue;
      if (oyun) { if (o.cek) { if (cek(o, dt)) { o.alindi = true; G.durum.inciler[o.id] = 1; incial(o.x, o.y, o.z, 1); continue; } } else { tasin(o); if (erisir(o, 1.6, 3.4) || ayAv && ay.pos.distanceToSquared(V.set(o.x, o.y, o.z)) < .8) { o.cek = .001; kabukKirli = true; } } }
      const f = o.h % 63 / 10, y = o.y + (o.cek ? 0 : Math.sin(t * 1.7 + f) * (o.yatak ? .025 : .09)); yaz(inciM, n++, o.x, y, o.z, 0, t + f, .3, 1); const pr = .5 + .5 * Math.sin(t * 2.1 + f * 2); isik(o.x, y, o.z, .42 + pr * .08, 1, .8, .92, .2 + pr * .12); if (pr > .93) isik(o.x + .05, y + .08, o.z, .2 + (pr - .93) * 3, 1, .97, 1, 1);
      if (o.c && o.yatak) kabukKirli = true; }
    if (kabukKirli) { kabukKirli = false; for (const o of yakinI) if (o.yatak && !o.alindi && !o.cek && ks < kabukM.instanceMatrix.count) yaz(kabukM, ks++, o.x, o.taban + .02, o.z, (rast(o.h) - .5) * .2, rast(o.h + 3) * 6.283, (rast(o.h + 4) - .5) * .2, .9 + rast(o.h + 8) * .22); kabukM.count = ks; kabukM.visible = ks > 0; kabukM.instanceMatrix.needsUpdate = true; }
    // saçılanlar
    if (oyun) for (let i = gecici.length; i--;) { const g = gecici[i]; if (geciciAdim(g, dt)) { gecici.splice(i, 1); incial(g.x, g.y, g.z, 1); } else if (g.t > OMUR && !g.cek) { gecici.splice(i, 1); kivilcim(g.x, g.y, g.z, 3, .6, .7, .7, .9); } }
    for (const g of gecici) { const son = OMUR - g.t; if (n >= inciM.instanceMatrix.count) break; const s = son < 4 && !g.cek ? .55 + .45 * Math.abs(Math.sin(son * 5)) : 1; yaz(inciM, n++, g.x, g.y, g.z, g.x * 5, 0, g.z * 5, s); isik(g.x, g.y, g.z, .4 * s, 1, .82, .9, .32 * s); }
    inciM.count = n; inciM.visible = n > 0; inciM.instanceMatrix.needsUpdate = true;
    // ay kırıkları
    let k = 0; for (const o of yakinK) { if (o.alindi) continue; if (oyun) { tasin(o); if (erisir(o, 1.35, 1.7)) { kirikAl(o); continue; } } const y = o.y + .12 + Math.sin(t * 1.3 + o.h) * .1; yaz(kristalM, k, o.x, y, o.z, .18, t * .9 + o.h, Math.sin(t * .7) * .12, 1); yaz(huzmeM, k++, o.x, o.taban, o.z, 0, 0, 0, 1.25, 5.5);
      isik(o.x, y, o.z, 1.5, .4, .62, 1.1, .16); for (let i = 0; i < 9; i++) { const f = rast(i * 3.7 + o.h), u = (t * (.1 + f * .1) + f) % 1, a = i * 2.4 + t * (.5 + f * .7), r = .75 - u * .4; isik(o.x + Math.cos(a) * r, o.taban + .1 + u * 2.6, o.z + Math.sin(a) * r, .07 + f * .05, i % 3 ? .65 : 1.1, .85, i % 3 ? 1.2 : .6, Math.sin(u * PI) * .95); } const g = Math.max(0, Math.sin(t * 1.9 + o.h)) ** 12; if (g > .02) isik(o.x + .15, y + .3, o.z, .7 * g, 1, 1, 1, 1); }
    if (an) { if (oyun) an.t += dt; const p = G.oyuncu.pos, u = an.t, h = p.y + 2.25, d = G.ay?.pos; if (u > 1.85) { kivilcim(an.x, an.y, an.z, 12, 1.6, .8, .9, 1.2); an = null; } else { let s = 1; if (u < .45) { const w = yumusak(0, .45, u); an.x = an.k.x + (p.x - an.k.x) * w; an.y = an.k.y + (h - an.k.y) * w; an.z = an.k.z + (p.z - an.k.z) * w; } else if (u < 1.4 || !d) { an.x = p.x; an.y = h + Math.sin(u * 4) * .05; an.z = p.z; } else { const w = yumusak(1.4, 1.85, u); an.x = p.x + (d.x - p.x) * w; an.y = h + (d.y - h) * w; an.z = p.z + (d.z - p.z) * w; s = 1 - w * .85; }
      yaz(kristalM, k, an.x, an.y, an.z, .15, u * 7, 0, s * .85); yaz(huzmeM, k++, p.x, p.y, p.z, 0, u, 0, 1.6 * s, 5 * yumusak(0, .5, u)); isik(an.x, an.y, an.z, 1.9 * s, .7, .85, 1.2, .6); isik(an.x, an.y, an.z, (.9 + .3 * Math.sin(u * 9)) * s, 1, 1, 1, 1); } }
    kristalM.count = huzmeM.count = k; kristalM.visible = huzmeM.visible = k > 0; if (k) kristalM.instanceMatrix.needsUpdate = huzmeM.instanceMatrix.needsUpdate = true;
    // kaplar: gezen platformdakiler ve geri belirenler
    for (const o of kaplar) { if (o.kirik) continue; if (o.c) { tasin(o); o.y = o.taban; o.hedef.pos.set(o.x, o.y + o.T.h * .5, o.z); } if (o.gel < 1) o.gel = Math.min(1, o.gel + dt * 2.5); else if (!o.c) continue; kapMatris(o); }
    // kap parçaları
    let q = 0; for (const p of parcalar) { if (p.t >= p.o) continue; if (oyun) { p.t += dt; p.vy -= 15 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; p.rx += p.w * dt; p.rz += p.w * .7 * dt; p.yer ??= G.fizik.zemin(p.x, p.z, p.y, .05).y; if (p.y < p.yer + .04) { p.y = p.yer + .04; p.vy *= -.35; p.vx *= .5; p.vz *= .5; p.w *= .4; } if (p.y < G.gelgit.seviye) { p.vy *= .9; p.vx *= .95; p.vz *= .95; } } q++; }
    parcaM.visible = q > 0; if (q) { parcaM.count = PARCA; for (let i = 0; i < PARCA; i++) { const p = parcalar[i]; if (p.t >= p.o) parcaM.setMatrixAt(i, SIFIR); else yaz(parcaM, i, p.x, p.y, p.z, p.rx, i, p.rz, p.s * Math.min(1, (p.o - p.t) * 3)); } parcaM.instanceMatrix.needsUpdate = true; }
    for (const s of kivil) { if (s.t >= s.o) continue; s.t += dt; s.vy -= 2.5 * dt; const f = 1 - 2.2 * dt; s.vx *= f; s.vy *= f; s.vz *= f; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; isik(s.x, s.y, s.z, .12 * (1 - s.t / s.o) + .03, s.r, s.g, s.b, .99); }
    const ig = isikM.geometry; ig.instanceCount = isikN; isikM.visible = isikN > 0; ig.attributes.poz.needsUpdate = ig.attributes.renk.needsUpdate = true;
  }

  G.on('basla', yenile); G.on('kontrol', () => kurulu && kapGeriGel(false));
  return {
    inci(o) { const id = `${o.bolge}-${o.no}`; inciler.push({ id, bolge: o.bolge, x: o.x, y: o.y, z: o.z, h: ozet(id), alindi: false, cek: 0 }); if (kurulu) { inciOturt(inciler.at(-1)); tara = 0; } },
    kirik(o) { const id = o.id != null ? String(o.id) : `${o.bolge}-k${o.no}`; if (kiriklar.some(k => k.id === id)) console.warn('[esya] yinelenen kırık id', id); kiriklar.push({ id, bolge: o.bolge, x: o.x, y: o.y, z: o.z, h: ozet(id) % 97, alindi: false }); },
    kap(o) { const id = `${o.bolge}-${o.no}`, h = ozet('kap' + id), tip = o.tip ?? h % KAPLAR.length; kaplar.push({ id, bolge: o.bolge, x: o.x, y: o.y, z: o.z, h, tip, T: KAPLAR[tip], i: -1, olcek: .92 + rast(h + 4) * .2, kirik: false }); },
    dusur, hazir, guncelle,
    uzakKirik, toplam: () => ({ inci: inciler.length, kirik: kiriklar.length }),
    // harita ve özet için: bölgedeki {alinan,toplam}
    bolge: b => { const s = l => ({ alinan: l.filter(o => o.bolge === b && o.alindi).length, toplam: l.filter(o => o.bolge === b).length }); return { inci: s(inciler), kirik: s(kiriklar) }; },
    _: { inciler, kiriklar, kaplar, gecici },
  };
}
