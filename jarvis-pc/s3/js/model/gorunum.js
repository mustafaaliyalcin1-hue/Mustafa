// Hologram ve renkli görünüm. Bir model: derinlik ön geçişi + hologram (2 çağrı) ya da doku başına bir renk geçişi; altında tek halka.
// Karışım önceden çarpılmış: renk ışık gibi biner, alfa arkadaki odayı hafif koyultur ki aydınlık odada da okunsun. Parlama (bloom) yok.
import * as THREE from 'three';
const ham = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);
export const ENCOK = 20; // bir modelde en çok parça; sabit olunca bütün modeller aynı programı paylaşır
const KOSE = /* glsl */`
#define N ${ENCOK}
uniform mat4 uP[N]; uniform vec2 uSec; attribute vec4 aRenk, aBil; varying vec3 vN, vD, vL; varying vec4 vRenk; varying vec3 vBil; varying vec2 vUv;
void main(){
  mat4 P = uP[int(aBil.x + .5)]; vec4 p = P * vec4(position, 1.), d = modelMatrix * p;
  vN = mat3(modelMatrix) * (mat3(P) * normal); vD = d.xyz; vL = position; float sc = min(1., step(abs(aBil.x - uSec.x), .5) + step(abs(aBil.x - uSec.y), .5)); vBil = vec3(max(aBil.y, sc * .55), aBil.z, position.y); vRenk = aRenk; vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * d;
}`;
// Belirme (alttan üste tarama), dağılma (hücre hücre) ve hologram↔renk geçişi bütün geçişlerde AYNI hesapla yapılır.
const KES = /* glsl */`
uniform float uTar, uDag, uGecis, uYon, uHucre, uYari; varying vec3 vN, vD, vL; varying vec4 vRenk; varying vec3 vBil; varying vec2 vUv;
float hh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float kes(){ // dönen: kenar parıltısı
  float h = vBil.z / uYari * .5 + .5, k = 0.;
  if (h > uTar) discard; k = (1. - smoothstep(0., .07, uTar - h)) * step(uTar, 1.19);
  if ((h - uGecis) * uYon < 0.) discard; k = max(k, (1. - smoothstep(0., .03, abs(h - uGecis))) * step(.001, uGecis) * step(uGecis, 1.1));
  if (uDag > 0.) { float r = hh(floor(vL * uHucre + 91.)); if (r < uDag) discard; k = max(k, 1. - smoothstep(0., .16, r - uDag)); }
  return k; }`;
const ON = KES + 'void main(){ kes(); gl_FragColor = vec4(0.); }';
const HOLO = KES + /* glsl */`
uniform vec3 uBuz, uAna, uDerin, uAmber; uniform float uT, uAlfa, uSade, uParla;
void main(){
  float kn = kes(); vec3 v = normalize(cameraPosition - vD), n = normalize(vN); float q = dot(n, v); if (q < 0.) { n = -n; q = -q; }
  float f = pow(1. - q, 2.6), isik = .5 + .5 * n.y;
  vec3 dn = fwidth(n); float kr = smoothstep(.18, .75, dn.x + dn.y + dn.z) * (1. - f * .5); // yüzey kırıkları ince çizgi olur
  float y = vD.y * 900., fy = fwidth(y), cz = pow(.5 + .5 * sin(y - uT * 6.), 3.) * (1. - smoothstep(.8, 2.4, fy)) * uSade; // 7 mm'de bir ince çizgi, uzakta söner
  vec3 ana = mix(uAna, uAmber, vBil.x), buz = mix(uBuz, uAmber * 1.1, vBil.x);
  float ton = dot(vRenk.rgb, vec3(.3, .59, .11)); // gerçek rengin koyuluğu hologramda da sezilsin
  float dol = (.10 + .30 * isik * isik + .16 * ton) * mix(1., .45, vBil.y) + vBil.x * .35;
  vec3 c = mix(uDerin, ana, .35 + .4 * isik) * dol * (.82 + .42 * cz) + ana * f * .95 + buz * (f * f * .5 + kr * .42) + ana * cz * .03 + buz * kn * 1.3 + buz * uParla * (.05 + f * .35);
  float a = clamp(.50 + f * .3 + kr * .2 + kn * .5 + .06 * cz - .14 * vBil.y, 0., .94);
  gl_FragColor = vec4(c, a) * uAlfa;
}`;
const RENKLI = KES + /* glsl */`
uniform vec3 uBuz; uniform float uAlfa, uParla;
#ifdef DOKU
uniform sampler2D uDoku;
#endif
void main(){
  float kn = kes(); vec3 v = normalize(cameraPosition - vD), n = normalize(vN); float q = dot(n, v); if (q < 0.) { n = -n; q = -q; }
  vec3 b = pow(vRenk.rgb, vec3(2.2)); float al = 1.;
  #ifdef DOKU
  vec4 d = texture2D(uDoku, vUv); b *= d.rgb; al = d.a;
  #endif
  vec3 L = vec3(.38, .84, .39), h = normalize(L + v), r = reflect(-v, n); float g = vRenk.a, df = max(dot(n, L), 0.), fr = .04 + .96 * pow(1. - q, 5.);
  vec3 c = b * (mix(vec3(.20, .19, .18), vec3(.52, .57, .63), .5 + .5 * n.y) + df * vec3(.80, .77, .72));
  float gok = smoothstep(-.05, .55, r.y); c += (gok * .75 + .08) * fr * g * vec3(.85, .93, 1.) + pow(max(dot(n, h), 0.), mix(12., 90., g)) * g * .5;
  c += b * vBil.x * .9; c += uBuz * (kn * 1.2 + uParla * pow(1. - q, 3.) * .5);
  #ifdef CAM
  al = clamp(max(al * .55, .46) + fr * .6 + kn, 0., 1.);
  #else
  al = 1.;
  #endif
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * al, al) * uAlfa;
}`;
const HALKA = /* glsl */`
uniform float uK, uAlfa, uParla, uT, uDon; uniform vec3 uBuz, uAmber; varying vec2 vUv;
void main(){
  vec2 p = vUv * 2. - 1.; float r = length(p), aa = fwidth(r), a = atan(p.y, p.x) / 6.2831853 + .5, ac = step(abs(fract(a + .25) - .5) * 2., uK);
  float ince = 1. - smoothstep(aa * .6, aa * 1.7, abs(r - .90) - .0035), dis = (1. - smoothstep(aa * .6, aa * 1.7, abs(r - .965) - .002)) * step(.5, fract(a * 36. + uT * .05 * (1. + uDon * 6.)));
  float dort = smoothstep(.030, .024, abs(fract(a * 4. + .5) - .5)) * step(.84, r) * step(r, .935) ; // dört yön işareti
  float ic = exp(-abs(r - .90) * 26.) * .16 * step(r, .90);
  float i = (ince * .75 + dis * .35 + ic) * ac * (1. + uParla * .5); vec3 c = mix(uBuz, uAmber, clamp(uParla * .9, 0., 1.)) * i + uAmber * dort * ac * .9;
  float al = clamp(max(ince, dort) * .55 + dis * .25 + ic * .6, 0., 1.) * ac; gl_FragColor = vec4(c, al) * uAlfa * step(r, 1.); if (gl_FragColor.a < .004) discard;
}`;
const KARISIM = { transparent: true, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const halkaGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);

// Gölgelendiriciler ilk modelde değil, önceden derlensin diye dışarıdan da çağrılır.
export function halkaYap(J) {
  const u = { uK: { value: 0 }, uAlfa: { value: 1 }, uParla: { value: 0 }, uT: { value: 0 }, uDon: { value: 0 }, uBuz: { value: ham(J.tema.buz) }, uAmber: { value: ham(J.tema.amber) } };
  const m = new THREE.Mesh(halkaGeo, new THREE.ShaderMaterial({ ...KARISIM, depthWrite: false, depthTest: true, uniforms: u, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: HALKA })); m.frustumCulled = false; return { mesh: m, u };
}

export class Gorunum {
  constructor(J, v) {
    const T = J.tema, O = { uP: { value: Array.from({ length: ENCOK }, () => new THREE.Matrix4()) }, uSec: { value: new THREE.Vector2(-9, -9) }, uTar: { value: 0 }, uDag: { value: 0 }, uHucre: { value: 30 / Math.max(v.yari.x, v.yari.y, v.yari.z) }, uYari: { value: v.yari.y }, uT: { value: 0 }, uAlfa: { value: 1 }, uSade: { value: J.durum.kalite ? 1 : 0 }, uParla: { value: 0 }, uBuz: { value: ham(T.buz) }, uAna: { value: ham(T.ana) }, uDerin: { value: ham(T.derin) }, uAmber: { value: ham(T.amber) } };
    this.u = O; this.v = v; this.gecis = { value: 0 }; this.renkli = 0; this.grup = new THREE.Group(); this.mat = O.uP.value;
    const hu = { ...O, uGecis: this.gecis, uYon: { value: 1 } }, ru = { ...O, uGecis: this.gecis, uYon: { value: -1 } }, V = KOSE;
    const on = new THREE.ShaderMaterial({ uniforms: hu, vertexShader: V, fragmentShader: ON, side: THREE.DoubleSide, colorWrite: false, depthWrite: true, transparent: true });
    const holo = new THREE.ShaderMaterial({ ...KARISIM, uniforms: hu, vertexShader: V, fragmentShader: HOLO, depthWrite: false, depthFunc: THREE.LessEqualDepth });
    this.on = new THREE.Mesh(v.geo, on); this.holo = new THREE.Mesh(v.geo, holo);
    this.renkMat = v.gruplar.map(g => new THREE.ShaderMaterial({ ...KARISIM, uniforms: g.doku ? { ...ru, uDoku: { value: g.doku } } : ru, vertexShader: V, fragmentShader: RENKLI, depthWrite: !g.saydam, defines: { ...(g.doku ? { DOKU: '' } : {}), ...(g.saydam ? { CAM: '' } : {}) } }));
    v.gruplar.forEach((g, i) => v.geo.addGroup(g.bas, g.say, i)); this.renk = new THREE.Mesh(v.geo, this.renkMat); this.renk.visible = false;
    for (const m of [this.on, this.holo, this.renk]) { m.frustumCulled = false; m.userData.isinYok = true; this.grup.add(m); }
  }
  sira(n) { this.on.renderOrder = n; this.holo.renderOrder = n + 1; this.renk.renderOrder = n + 1; }
  // hedef 1: renkli. Geçiş alttan üste süpürür; yalnız geçiş sürerken iki görünüm birlikte çizilir.
  adim(dt, hedef) {
    if (this.renkli !== hedef) this.renkli = hedef > this.renkli ? Math.min(1, this.renkli + dt / 0.8) : Math.max(0, this.renkli - dt / 0.8);
    this.gecis.value = this.renkli <= 0 ? -99 : this.renkli >= 1 ? 99 : this.renkli * 1.1; this.on.visible = this.holo.visible = this.renkli < 1; this.renk.visible = this.renkli > 0;
  }
  birak() { this.v.geo.dispose(); this.on.material.dispose(); this.holo.material.dispose(); for (const m of this.renkMat) m.dispose(); const d = new Set(this.v.gruplar.map(g => g.doku).filter(Boolean)); for (const t of d) { const r = t.source?.data; t.dispose(); r?.close?.(); } this.grup.removeFromParent(); }
}
