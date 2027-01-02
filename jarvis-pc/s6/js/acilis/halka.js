// Kurulum halkası: yerde ince ışıklı halka + bedenin çevresinde yükselen ince ışık çemberi. Tek çizim; ışık ekler, altını hafif koyultur (açık zeminde okunur).
import * as THREE from 'three';
const srgb = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);

const TEPE = `attribute float aTur; uniform float uYuk; varying vec3 vP; varying float vTur; void main(){ vec3 p = position; if (aTur > 1.5) p.y += uYuk; vP = position; vTur = aTur; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
const PARCA = `uniform float uAc, uGuc, uT, uCember; uniform vec3 uBuz, uAna, uAmber; varying vec3 vP; varying float vTur;
float cz(float d, float w){ float e = fwidth(d) + 1e-5; return 1.0 - smoothstep(w, w + e, abs(d)); }
void main(){ float r = length(vP.xz), th = atan(vP.x, -vP.z), d = abs(th) / 3.14159265; vec3 c = vec3(0.0); float a = 0.0;
  float acik = smoothstep(0.0, 0.06, uAc * 1.08 - d), ucta = exp(-pow((uAc * 1.08 - d) * 16.0, 2.0)) * step(uAc, 0.999);
  if (vTur < 0.5) { // yer
    float w = 0.0022, ana = cz(r - 0.66, w * 1.7), ic = cz(r - 0.5, w * 0.7) * 0.55, s1 = (th + uT * 0.12) * 0.95493, dis = cz(r - 0.765, w * 2.2) * smoothstep(0.03, 0.05, abs(fract(s1) - 0.5) * 2.0 - 0.28);
    float cen = fract(th * 11.4592 + 0.5) - 0.5, tik = (1.0 - smoothstep(0.05, 0.05 + fwidth(th) * 11.4592 * 1.2, abs(cen))) * step(0.675, r) * step(r, 0.7) * 0.5;
    float yuva = step(0.79, r) * step(r, 0.818) * (1.0 - smoothstep(0.34, 0.36, abs(fract(th * 1.27324 + 0.5) - 0.5) * 2.0)); // plakaların kalktığı sekiz yuva
    c = uBuz * (ana * 1.0 + ic + dis * 0.8 + tik) + uAna * (0.26 * exp(-abs(r - 0.66) * 22.0) + 0.10 * smoothstep(0.66, 0.2, r) * step(r, 0.66) * 0.5) + uAmber * yuva * 0.55 + uBuz * ucta * 0.9 * exp(-abs(r - 0.66) * 30.0);
    a = 0.42 * smoothstep(0.40, 0.5, r) * smoothstep(0.92, 0.8, r); c *= acik; a *= acik; }
  else if (vTur < 1.5) { float h = vP.y / 0.34; c = uAna * 0.20 * pow(1.0 - h, 2.5) * acik; } // halkadan yükselen ince perde
  else { float y = vP.y, ince = cz(y, 0.0022), g = 0.30 * exp(-abs(y) * 60.0) + 0.10 * smoothstep(-0.16, 0.0, y) * step(y, 0.0); float kes = 0.5 + 0.5 * smoothstep(0.1, 0.13, abs(fract((th - uT * 0.5) * 0.95493) - 0.5) * 2.0); c = mix(uAna, uBuz, 0.6) * (g + ince * kes) * uCember; a = 0.35 * exp(-abs(y) * 120.0) * uCember; }
  gl_FragColor = vec4(min(c, vec3(1.0)) * uGuc, a * uGuc); if (gl_FragColor.a + c.g * uGuc < 0.004) discard; }`;

function geometri() {
  const P = [], T = [], D = 72, kose = (r, y, i) => [Math.sin(i / D * Math.PI * 2) * r, y, -Math.cos(i / D * Math.PI * 2) * r];
  const serit = (r0, y0, r1, y1, tur) => { for (let i = 0; i < D; i++) { const A = kose(r0, y0, i), B = kose(r0, y0, i + 1), C = kose(r1, y1, i + 1), E = kose(r1, y1, i); P.push(...A, ...B, ...C, ...A, ...C, ...E); for (let k = 0; k < 6; k++) T.push(tur); } };
  serit(0.001, 0.004, 0.48, 0.004, 0); serit(0.48, 0.004, 0.95, 0.004, 0); serit(0.66, 0.004, 0.66, 0.34, 1); serit(0.62, -0.16, 0.62, 0.09, 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aTur', new THREE.Float32BufferAttribute(T, 1)); return g;
}
export function halkaYap(J) {
  const u = { uAc: { value: 0 }, uGuc: { value: 0 }, uT: { value: 0 }, uYuk: { value: 0 }, uCember: { value: 0 }, uBuz: { value: srgb(J.tema.buz) }, uAna: { value: srgb(J.tema.ana) }, uAmber: { value: srgb(J.tema.amber) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: TEPE, fragmentShader: PARCA, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(geometri(), m); mesh.frustumCulled = false; mesh.renderOrder = 151; mesh.name = 'acilis-halka'; // odayı karartan perdeden sonra
  return { mesh, ayarla(ac, guc, t, yuk, cember) { u.uAc.value = ac; u.uGuc.value = guc; u.uT.value = t; u.uYuk.value = yuk; u.uCember.value = cember; mesh.visible = guc > 0.004; },
    boya(T) { u.uBuz.value.copy(srgb(T.buz)); u.uAna.value.copy(srgb(T.ana)); u.uAmber.value.copy(srgb(T.amber)); }, birak() { mesh.removeFromParent(); mesh.geometry.dispose(); m.dispose(); } };
}
