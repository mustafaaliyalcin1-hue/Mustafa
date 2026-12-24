// AYÇEKEN · boss ve Kör Burun için ortak taş/ahşap/zincir geometri kiti (vertex renkli, tek malzeme).
import * as THREE from '../vendor/three/three.module.min.js';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
export const rast = t => { let s = t | 0; return () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; };
const C = new THREE.Color(), D = new THREE.Color();
// Vertex rengi: üst yüz açık-sıcak, alt koyu-soğuk, köşede leke
export function boya(g, renk, o = {}) { if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), s = o.sap ?? .06, t = o.t ?? 0; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, h = Math.max(.01, g.boundingBox.max.y - y0); D.setHex(o.ust ?? 0xffe2c0);
  const tk = 1 + (Math.sin(t * 91.7) * .5) * s * 3;
  for (let i = 0; i < p.count; i++) { const v = (p.getY(i) - y0) / h, u = Math.max(0, n.getY(i)), l = Math.sin(p.getX(i) * 7.3 + t) * Math.sin(p.getY(i) * 6.1 + t * 2) * Math.sin(p.getZ(i) * 8.7 - t); C.setHex(renk).multiplyScalar(tk * (.62 + .3 * v + l * s * 1.6)).lerp(D, u * (o.isik ?? .16)); if (n.getY(i) < -.3) { C.multiplyScalar(.6); C.b *= 1.12; } c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
// Pahlı, hafif çarpık taş blok (108 üçgen)
export function blok(w, h, d, R, o = {}) { const g = new THREE.BoxGeometry(2, 2, 2, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, b = Math.min(w, h, d) * (o.pah ?? .16), H = [w / 2, h / 2, d / 2], q = [0, 0, 0], ic = [0, 0, 0], e = o.egri ?? .07, K = Array.from({ length: 8 }, () => [(R() - .5) * e * w, (R() - .5) * e * h, (R() - .5) * e * d]);
  for (let i = 0; i < p.count; i++) { let m = 0; for (let k = 0; k < 3; k++) { const v = p.getComponent(i, k), s = Math.sign(v); ic[k] = s * (H[k] - b); q[k] = Math.abs(v) > .9 ? s : 0; m += q[k] * q[k]; } m = Math.sqrt(m) || 1; const j = K[(ic[0] > 0 ? 1 : 0) + (ic[1] > 0 ? 2 : 0) + (ic[2] > 0 ? 4 : 0)]; for (let k = 0; k < 3; k++) { n.setComponent(i, k, q[k] / m); p.setComponent(i, k, ic[k] + q[k] / m * b + j[k]); } }
  if (o.arkasiz) { const x = [], a = g.index.array, z = i => p.getZ(i) < -H[2] + b * 1.3; for (let i = 0; i < a.length; i += 3) if (!(z(a[i]) && z(a[i + 1]) && z(a[i + 2]))) x.push(a[i], a[i + 1], a[i + 2]); g.setIndex(x); } // gömülü arka yüz
  g.deleteAttribute('uv'); return g; }
const E = new THREE.Euler(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
export const koy = (g, x, y, z, rx = 0, ry = 0, rz = 0, sc = 1) => { M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.setScalar(sc)); g.applyMatrix4(M); return g; };
export const sade = g => { g.deleteAttribute('uv'); return g; };
export const silindir = (r1, r2, h, n = 8, k = 1) => sade(new THREE.CylinderGeometry(r1, r2, h, n, k));
export function boru(noktalar, r, bol = 12, n = 6) { return sade(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(noktalar), bol, r, n)); }
export const halka = (R, r, n = 12, m = 5) => sade(new THREE.TorusGeometry(R, r, m, n));
// Zincir: noktalar boyunca bir yatay bir dikey bakla
export function zincir(noktalar, b, kal, renk, n = 9) { const e = new THREE.CatmullRomCurve3(noktalar), L = e.getLength(), adet = Math.max(2, Math.round(L / (b * 1.45))), l = [], X = new THREE.Vector3(1, 0, 0), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(); for (let i = 0; i < adet; i++) { const u = (i + .5) / adet, g = halka(b * .62, kal, n, 4); g.scale(1.45, 1, 1); q.setFromUnitVectors(X, e.getTangentAt(u)); q2.setFromAxisAngle(X, i % 2 ? Math.PI / 2 : .2); g.applyQuaternion(q.multiply(q2)); const p = e.getPointAt(u); g.translate(p.x, p.y, p.z); l.push(boya(g, renk, { t: i, sap: .1 })); } return l; }
export function kristal(r, h, R, renk = 0xf3e6ee) { const g = silindir(r * .72, r, h * .7, 6), u = silindir(0, r * .72, h * .3, 6); u.translate(0, h * .5, 0); const b = birlestir([g, u]).toNonIndexed(); b.translate(0, h * .35, 0); b.computeVertexNormals(); return boya(b, renk, { t: R() * 9, isik: .3 }); }
export function midye(r, R) { const g = silindir(r * .45, r, r * 1.1, 6); g.translate(0, r * .4, 0); return boya(g, [0xd9cfc4, 0xb9b2b8, 0xe6d8cf][R() * 3 | 0], { t: R() * 9 }); }
// Yelpaze deniz kabuğu (+z'ye bakar)
export function kabuk(r, renk, R) { const g = new THREE.SphereGeometry(r, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = Math.atan2(y, x), m = Math.hypot(x, y) / r, k = 1 + Math.sin(a * 14) * .09 * m; p.setXYZ(i, x * k, y * k * 1.05, p.getZ(i) * .5); } sade(g); g.computeVertexNormals(); return boya(g, renk, { t: R() * 9, sap: .1 }); }
export const birlestir = l => { const ix = l.some(g => !g.index); if (ix) l = l.map(g => g.index ? g.toNonIndexed() : g); return mergeGeometries(l, false); };
// Ortak malzeme: vertex rengi + nesne uzayında ince doku + su çizgisinin altında ıslak koyuluk
let ortak = null;
export function tasMalzeme(G) { if (ortak) return ortak; const m = ortak = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: .04, side: THREE.FrontSide }); m.onBeforeCompile = s => { s.uniforms.uSuY = G.uniform.su;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNs; varying float vDy;').replace('#include <begin_vertex>', `#include <begin_vertex>
  vNs = position; { vec4 w4 = vec4(position,1.);
  #ifdef USE_INSTANCING
  w4 = instanceMatrix * w4;
  #endif
  vDy = (modelMatrix * w4).y; }`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
  varying vec3 vNs; varying float vDy; uniform float uSuY;
  float kh(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float kn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
  .replace('#include <color_fragment>', `#include <color_fragment>
  float kd = kn(vNs*2.3)*.6+kn(vNs*7.1)*.4; diffuseColor.rgb *= .74+kd*.5; float kis = 1.-smoothstep(uSuY-.1,uSuY+.7,vDy); diffuseColor.rgb *= 1.-kis*.38;`)
  .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor,.35,kis*.7);'); }; return m; }
