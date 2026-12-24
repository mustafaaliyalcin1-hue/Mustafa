// AYÇEKEN · Tuzla yapı kiti: tek yığında birleşen geometri üreticileri + çanla yayılan "canlanma dalgası" malzemeleri.
import * as THREE from '../vendor/three/three.module.min.js';
import { gurultu } from '../js/zemin.js';
const V = new THREE.Vector3(), Nn = new THREE.Vector3(), NM = new THREE.Matrix3(), PI = Math.PI;
export const R = h => new THREE.Color(h);
export const rasgele = s => () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0; return ((s ^ s >>> 13) >>> 0) / 4294967296; };
const c1 = new THREE.Color(), c2 = new THREE.Color();
export const TUZ = { ak: R(0xfff1ea), pembe: R(0xf3b0b8), gul: R(0xd9838f), mor: R(0x7d5a86), koyu: R(0x4c3b63), kum: R(0xe9c3a4), deniz: R(0x57c7bb) };
export const TAHTA = { ust: R(0xb98a62), alt: R(0x5c4448), tuzlu: R(0xe6cfc9), taze: R(0xc98d55) };
// Yığın: indeksli, 8 bit renkli tek geometri. boya(p, n, c, d, ly): c = tuzlu hâl, d = çözülmüş hâl; ly = 0..1 yerel yükseklik
export class Yigin {
  constructor() { this.p = []; this.n = []; this.c = []; this.d = []; this.i = []; }
  ekle(g, m, boya) { const P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = g.boundingBox.max.y - y0 || 1; NM.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i); const ly = (V.y - y0) / yh; V.applyMatrix4(m); Nn.fromBufferAttribute(N, i).applyMatrix3(NM).normalize(); c1.setRGB(1, 1, 1); c2.setRGB(-1, 0, 0); boya(V, Nn, c1, c2, ly); if (c2.r < 0) c2.copy(c1);
      this.p.push(V.x, V.y, V.z); this.n.push(Nn.x, Nn.y, Nn.z); for (const [q, a] of [[c1, this.c], [c2, this.d]]) a.push(Math.min(255, q.r * 255), Math.min(255, q.g * 255), Math.min(255, q.b * 255)); }
    if (g.index) for (const k of g.index.array) this.i.push(k + b); else for (let i = 0; i < P.count; i++) this.i.push(i + b); return this; }
  bitir() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.c), 3, true)); g.setAttribute('renk2', new THREE.BufferAttribute(new Uint8Array(this.d), 3, true));
    const uv = new Float32Array(this.p.length / 3 * 2); for (let i = 0; i < uv.length / 2; i++) { const a = Math.abs(this.n[i * 3 + 1]) > .6; uv[i * 2] = a ? this.p[i * 3] : this.p[i * 3] + this.p[i * 3 + 2]; uv[i * 2 + 1] = a ? this.p[i * 3 + 2] : this.p[i * 3 + 1]; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(this.p.length / 3 > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); this.p = this.n = this.c = this.d = this.i = null; return g; }
}
export const yer = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
// A'dan B'ye uzanan kiriş için: boyu z ekseninde olan geometriyi yerleştirir
export const arasi = (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Matrix4().lookAt(B, A, Math.abs(B.x - A.x) + Math.abs(B.z - A.z) < .01 ? new THREE.Vector3(0, 0, 1) : new THREE.Object3D().up); m.setPosition(A.add(B).multiplyScalar(.5)); return m; };
// Pahlı kutu (24 köşe, 44 üçgen); ust: üst yüzün x/z daralması
export function pahli(w, h, d, p = .05, ust = 1, ustz = ust) {
  const P = [], N = [], I = [], H = [w / 2, h / 2, d / 2], id = {}; p = Math.min(p, H[0] * .8, H[1] * .8, H[2] * .8);
  for (let e = 0; e < 3; e++) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const s = [sx, sy, sz], v = s.map((q, k) => q * (H[k] - (k === e ? 0 : p))); if (sy > 0) { v[0] *= ust; v[2] *= ustz; } id[e + '' + s] = P.length / 3; P.push(...v); const n = [0, 0, 0]; n[e] = s[e]; N.push(...n); }
  const ucg = (a, b, c) => { const g = k => new THREE.Vector3(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]), A = g(a), n = g(b).sub(A).cross(g(c).sub(A)), o = g(a).add(g(b)).add(g(c)); n.dot(o) > 0 ? I.push(a, b, c) : I.push(a, c, b); }, dort = (a, b, c, d) => { ucg(a, b, c); ucg(a, c, d); };
  for (let e = 0; e < 3; e++) { const u = (e + 1) % 3, v = (e + 2) % 3; for (const s of [-1, 1]) { const k = (a, b) => { const q = []; q[e] = s; q[u] = a; q[v] = b; return id[e + '' + q]; }; dort(k(-1, -1), k(1, -1), k(1, 1), k(-1, 1)); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const k = (yuz, t) => { const q = []; q[e] = t; q[u] = a; q[v] = b; return id[yuz + '' + q]; }; dort(k(u, -1), k(u, 1), k(v, 1), k(v, -1)); } }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) ucg(id['0' + [a, b, c]], id['1' + [a, b, c]], id['2' + [a, b, c]]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
// Halkalardan dönel gövde: halkalar = [[y, yarıçap fonksiyonu(θ)]...], n dilim, kapak: üst merkez yüksekliği
export function donel(halkalar, n, kapak) { const P = [], I = [], m = n + 1; for (const [y, f] of halkalar) for (let i = 0; i < m; i++) { const t = i % n / n * PI * 2, r = typeof f === 'number' ? f : f(t); P.push(Math.cos(t) * r, y, Math.sin(t) * r); }
  for (let k = 0; k < halkalar.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * m + i, b = a + m; I.push(a, b, a + 1, a + 1, b, b + 1); }
  if (kapak !== undefined) { const t = P.length / 3, b = (halkalar.length - 1) * m; P.push(0, kapak, 0); for (let i = 0; i < n; i++) I.push(b + i, t, b + i + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let k = 0; k < halkalar.length; k++) { const a = k * m, b = a + n; V.fromBufferAttribute(N, a); Nn.fromBufferAttribute(N, b).add(V).normalize(); N.setXYZ(a, Nn.x, Nn.y, Nn.z); N.setXYZ(b, Nn.x, Nn.y, Nn.z); } return g; }
// Altıgen tuz kristali (sivri, eğik uçlu)
export const kristalG = (r, h, u = .3) => { const e = [.86, 1.08, .93, 1.1, .9, 1.04], f = k => t => r * k * e[Math.round(t / PI * 3) % 6]; const g = donel([[0, f(1.05)], [h * .4, f(1)], [h * .8, f(.84)], [h * .9, f(.5)]], 6, h), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > h * .7) p.setX(i, p.getX(i) + r * u * (p.getY(i) / h - .7)); return g; };
export const yumru = (r, d = 1, ez = 1, guc = .25, s = 0) => { const g = new THREE.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const k = 1 + (gurultu(V.x / r * 1.7 + s + V.y, V.z / r * 1.7 + 9 + V.y) - .5) * guc * 2; p.setXYZ(i, V.x * k, V.y * k * ez, V.z * k); } g.computeVertexNormals(); return g; };
// Renk fonksiyonları -----------------------------------------------------------
const puru = (p, s = .7) => gurultu(p.x * s + p.y * 1.3 + 40, p.z * s - p.y * .9 + 80);
export const tuzBoya = (y0, y1) => (p, n, c, d) => { const t = Math.min(1, Math.max(0, (p.y - y0) / (y1 - y0 || 1))), g = puru(p), kat = .5 + .5 * Math.sin(p.y * 5.2 + g * 3); c.copy(TUZ.mor).lerp(TUZ.gul, Math.min(1, t * 2)).lerp(TUZ.pembe, Math.max(0, t * 1.6 - .5)).lerp(TUZ.ak, Math.min(1, Math.max(0, n.y) * .75 + t * t * .35 + kat * .22)); c.multiplyScalar(.72 + .28 * g + .12 * t - (n.y < -.2 ? .25 : 0)); d.copy(c).lerp(TUZ.kum, .35).lerp(TUZ.deniz, (1 - t) * .4 + kat * .12); };
export const kristalBoya = (p, n, c, d, t) => { const g = puru(p, 1.1); c.copy(TUZ.mor).lerp(TUZ.gul, Math.min(1, t * 1.7)).lerp(TUZ.pembe, Math.max(0, t * 1.5 - .4)).lerp(TUZ.ak, t * t * .8 + g * .12); d.copy(c).lerp(TUZ.deniz, .25 + .35 * (1 - t)); };
export const tahtaBoya = (tuz = .5, r = 1) => (p, n, c, d, t) => { const g = puru(p, 1.9), h = puru(p, .35); d.copy(TAHTA.alt).lerp(TAHTA.taze, .35 + .5 * t + (n.y > .5 ? .15 : 0)).multiplyScalar((.72 + g * .5) * r); c.copy(TAHTA.alt).lerp(TAHTA.ust, .3 + .55 * t).multiplyScalar((.75 + g * .45) * r).lerp(TAHTA.tuzlu, Math.min(1, tuz * (n.y > .4 ? 1.1 : .5) * (.35 + h))); };
export const duzBoya = (r1, r2 = r1, golge = .45) => { const a = R(r1), b = R(r2); return (p, n, c, d, t) => { const k = 1 - golge + golge * t + (puru(p, 1.5) - .5) * .25; c.copy(a).multiplyScalar(k); d.copy(b).multiplyScalar(k); }; };
// Canlanma dalgası: U.r yarıçapına kadar 'renk2'ye döner, ön cephesi ışır ----------------
export const U = { r: { value: -10 }, m: { value: new THREE.Vector3() }, parilti: { value: .1 } };
export function canlandir(mat, { oz = 0, buyu = false } = {}) { const m = mat.clone(), yamali = Object.hasOwn(m, 'onBeforeCompile') ? m : mat, eski = yamali.onBeforeCompile, anahtar = yamali.customProgramCacheKey?.() || ''; m.onBeforeCompile = (s, r) => { eski?.call(yamali, s, r); s.uniforms.uR = U.r; s.uniforms.uM = U.m;
    s.vertexShader = 'attribute vec3 renk2; varying float vCan; varying float vOn; uniform float uR; uniform vec3 uM;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 wq = vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wq = instanceMatrix*wq;\n#endif\n float uz = distance((modelMatrix*wq).xz, uM.xz); vCan = (1.-smoothstep(uR-7.,uR, uz)); vOn = vCan*(1.-(1.-smoothstep(uR-16.,uR-7., uz))); vColor.rgb = mix(vColor.rgb, renk2, vCan); ${buyu ? 'transformed *= vCan*(1.+.5*vOn);' : ''} }`);
    s.fragmentShader = 'varying float vCan; varying float vOn;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += vOn*vec3(.10,.42,.38) + diffuseColor.rgb*(${oz.toFixed(3)}*(1.+vCan));`); };
  m.customProgramCacheKey = () => 'tuzla' + oz + buyu + anahtar; return m; }
// Sığ havuz suyu: aynamsı alacakaranlık yansıması, tuz kenarı; canlanınca turkuaz ışır
export const suMalzeme = G => new THREE.ShaderMaterial({ fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: G.uniform.t, ay: G.uniform.ay, uR: U.r, uM: U.m },
  vertexShader: `attribute vec2 bilgi; varying vec2 vB; varying vec3 vW;
#include <fog_pars_vertex>
void main(){ vB=bilgi; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`, fragmentShader: `uniform float t,uR; uniform vec3 ay,uM; varying vec2 vB; varying vec3 vW;
#include <fog_pars_fragment>
float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
float g(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec3 V=normalize(cameraPosition-vW); vec2 p=vW.xz; float uz=distance(p,uM.xz), can=(1.-smoothstep(uR-7.,uR,uz)), on=can*(1.-(1.-smoothstep(uR-16.,uR-7.,uz)));
 float a=g(p*1.3+vec2(t*.22,-t*.17)), b=g(p*2.7-vec2(t*.3,t*.12)); vec2 e=(vec2(a,b)-.5)*(.05+.05*can); vec3 N=normalize(vec3(e.x,1.,e.y)), R=reflect(-V,N);
 float f=.22+.78*pow(1.-max(dot(V,N),0.),2.2); vec3 gok=mix(vec3(.92,.43,.47),vec3(.25,.21,.52),smoothstep(0.,.30,R.y)); gok=mix(gok,vec3(.09,.12,.33),smoothstep(.4,1.,R.y));
 float bul=smoothstep(.5,.85,g(R.xz/(R.y+.35)*3.+4.)); gok+=bul*vec3(.20,.10,.13); vec2 yq=R.xz/(R.y+.3)*26.; float y=h(floor(yq)); gok+=step(.985,y)*(1.-smoothstep(.0,.35,length(fract(yq)-.5)))*(.5+.5*sin(t*2.+y*90.))*.9;
 vec3 dip=mix(vec3(.86,.50,.55),vec3(.52,.62,.68),vB.y); dip=mix(dip,vec3(.97,.86,.84),smoothstep(.7,1.,vB.x)*.7+.25*g(p*3.));
 float kos=pow(1.-abs(g(p*1.9+t*.35)-g(p*2.2-t*.3)),9.); dip=mix(dip,vec3(.05,.62,.60)+kos*vec3(.18,.42,.34)+vec3(.0,.10,.12)*smoothstep(.2,1.,vB.x),can);
 vec3 c=mix(dip,gok,f*mix(1.,.62,can)); vec3 L=ay-vW; float l=length(L); c+=vec3(.75,.88,1.)*(pow(max(dot(L/l,R),0.),160.)*1.4+.10/(1.+l*l*.12)); c+=on*vec3(.1,.6,.5);
 float kb=smoothstep(.88,.97,vB.x+(g(p*5.)-.5)*.12); c=mix(c,vec3(.95,.86,.84),kb*(1.-can*.75)); gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
