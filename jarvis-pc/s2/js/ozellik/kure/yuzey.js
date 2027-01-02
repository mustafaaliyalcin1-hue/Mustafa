// Küre yüzeyi: tek ağ, tek çizim. Işın–küre kesişimi pikselde hesaplanır; kenar her boyda pürüzsüz, arka yüzün kıyıları denizin içinden hafifçe görünür.
import * as THREE from 'three';
import { W, H, ENUZ } from './doku.js';
export const KARISIM = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const bos = (bic, n) => { const t = new THREE.DataTexture(new Uint8Array(n).fill(n > 1 ? 255 : 0), 1, 1, bic); t.needsUpdate = true; return t; };
export function dokular(K, C, aniso) {
  const k = new THREE.DataTexture(K, W, H, THREE.RedFormat); k.minFilter = k.magFilter = THREE.NearestFilter; k.wrapS = THREE.RepeatWrapping; k.needsUpdate = true; if (!C) return { k };
  const c = new THREE.DataTexture(C, W, H, THREE.RGFormat); c.wrapS = THREE.RepeatWrapping; c.magFilter = THREE.LinearFilter; c.minFilter = THREE.LinearMipmapLinearFilter; c.generateMipmaps = true; c.anisotropy = aniso; c.needsUpdate = true; return { k, c };
}
const HALE = 1.09;
export function kureYap() {
  const u = { uKim: { value: bos(THREE.RedFormat, 1) }, uCiz: { value: bos(THREE.RGFormat, 2) }, uVeri: { value: 0 }, uAc: { value: 0 }, uAlfa: { value: 1 }, uMerkez: { value: new THREE.Vector3(0, 0, 1) }, uIsik: { value: new THREE.Vector3(-0.5, 0.7, 0.5) },
    uSec: { value: -1 }, uSecK: { value: 0 }, uEsk: { value: -1 }, uEskK: { value: 0 }, uRenk: { value: new THREE.Vector3(1, 0.70, 0.33) }, uHal: { value: new THREE.Vector4(0, 0, 1, 0) }, uHalK: { value: 0 }, uTut: { value: 0 } };
  const mal = new THREE.ShaderMaterial({ ...KARISIM, side: THREE.BackSide, uniforms: u,
    vertexShader: `varying vec3 vY; flat varying vec3 vG; flat varying mat3 vM;
      void main(){ vec3 s = position * ${HALE.toFixed(3)}; mat3 R = mat3(modelMatrix); float k = dot(R[0], R[0]); vG = (cameraPosition - modelMatrix[3].xyz) * R / k; vY = s; vM = R / sqrt(k); gl_Position = projectionMatrix * modelViewMatrix * vec4(s, 1.0); }`,
    fragmentShader: `precision highp float; precision highp int; uniform sampler2D uKim, uCiz; uniform float uVeri, uAc, uAlfa, uSec, uSecK, uEsk, uEskK, uHalK, uTut; uniform vec3 uMerkez, uIsik, uRenk; uniform vec4 uHal; varying vec3 vY; flat varying vec3 vG; flat varying mat3 vM;
      const float PI = 3.14159265, D = 57.29578;
      vec2 yer(vec3 p){ return vec2(atan(p.x, p.z) / (2.0 * PI) + 0.5, asin(clamp(p.y, -1.0, 1.0)) / PI + 0.5); }
      float no(ivec2 i){ i.x = (i.x + ${W}) % ${W}; i.y = clamp(i.y, 0, ${H - 1}); return floor(texelFetch(uKim, i, 0).r * 255.0 + 0.5); }
      float ciz(float d, float yari, float px){ return 1.0 - smoothstep(max(0.0, yari - px * 0.7), yari + px * 0.7, d); }
      void main(){
        vec3 d = normalize(vY - vG); float b = dot(vG, d), en = sqrt(max(0.0, dot(vG, vG) - b * b)), aa = max(fwidth(en), 1e-4), ic = 1.0 - smoothstep(1.0 - aa, 1.0 + aa * 0.4, en);
        float hale = en > 1.0 ? pow(clamp(1.0 - (en - 1.0) / ${(HALE - 1).toFixed(3)}, 0.0, 1.0), 3.0) : 1.0; vec3 isik = vec3(0.35, 0.85, 1.0) * hale * 0.28 * (1.0 - ic); float ha = hale * 0.22 * (1.0 - ic);
        float h = sqrt(max(0.0, 1.0 - en * en)); vec3 p = normalize(vG + d * (-b - h)), q = normalize(vG + d * (-b + h)); vec2 uv = yer(p), u2 = vec2(fract(uv.x + 0.5), uv.y);
        vec2 dx = dFdx(uv), dy = dFdy(uv), ex = dFdx(u2), ey = dFdy(u2); if (abs(ex.x) + abs(ey.x) < abs(dx.x) + abs(dy.x)) { dx = ex; dy = ey; }
        float px = clamp(length(vec2(length(dFdx(p)), length(dFdy(p)))) * D * 0.72, 0.02, 1.2), kar = h; // kar: yüzeyin göze dönüklüğü
        // açılış: çizim, ortadaki ülkeden dışarı yayılır
        float uz = acos(clamp(dot(p, uMerkez), -1.0, 1.0)) / PI, ac = smoothstep(0.0, 0.10, uAc * 1.15 - uz), on = ac * (1.0 - smoothstep(0.0, 0.16, uAc * 1.15 - uz - 0.04)); ac *= uVeri;
        vec3 n = normalize(vM * p); float gol = 0.55 + 0.45 * max(0.0, dot(n, uIsik)), kenar = pow(1.0 - kar, 3.0);
        vec3 r = mix(vec3(0.012, 0.072, 0.125), vec3(0.03, 0.17, 0.27), gol * gol); float al = 0.80;
        float g1 = abs(fract(uv.x * 12.0) - 0.5), g2 = abs(fract(uv.y * 6.0) - 0.5), cl = sqrt(max(0.0, 1.0 - p.y * p.y)); float iz = max(ciz((0.5 - g1) * 30.0 * cl, 0.06, px) * step(abs(p.y), 0.985), ciz((0.5 - g2) * 30.0, 0.06, px));
        r += vec3(0.16, 0.42, 0.55) * iz * 0.42;
        // arka yüz: kıyılar denizin içinden hafifçe
        vec2 uq = yer(q); vec2 ar = textureLod(uCiz, uq, 1.0).rg * ${ENUZ.toFixed(2)}; r += vec3(0.20, 0.50, 0.62) * ac * 0.30 * (1.0 - smoothstep(0.15, 0.5, ar.x)) * h;
        // kara: dört komşudan yumuşatılmış kimlik
        vec2 t = uv * vec2(${W}.0, ${H}.0) - 0.5, f = fract(t); ivec2 i = ivec2(floor(t)); vec4 k = vec4(no(i), no(i + ivec2(1, 0)), no(i + ivec2(0, 1)), no(i + ivec2(1, 1))), w = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y);
        float kara = dot(w, step(0.5, k)) * ac, sec = dot(w, vec4(equal(k, vec4(uSec)))) * uSecK, esk = dot(w, vec4(equal(k, vec4(uEsk)))) * uEskK; vec4 tonlar = fract(k * 0.61803) * 0.5 + 0.72; float ton = dot(w, tonlar);
        vec3 kr = mix(vec3(0.05, 0.25, 0.33), vec3(0.16, 0.50, 0.60), gol) * ton; r = mix(r, kr, kara); al = mix(al, 0.93, kara);
        float s = max(sec, esk); r = mix(r, uRenk * (0.42 + 0.42 * gol), s * 0.92); al = mix(al, 0.98, s);
        vec2 l = textureGrad(uCiz, uv, dx, dy).rg * ${ENUZ.toFixed(2)}; float kiyi = ciz(l.x, 0.16, px) * ac, sinir = ciz(l.y, 0.085, px) * ac * clamp(1.3 - px, 0.35, 1.0);
        r = mix(r, mix(vec3(0.02, 0.10, 0.15), vec3(1.0, 0.93, 0.80), s), sinir * mix(0.75, 0.9, s)); r = mix(r, mix(vec3(0.60, 0.94, 1.0), vec3(1.0, 0.95, 0.85), s), kiyi * 0.85); al = max(al, max(kiyi, sinir) * 0.95);
        // bulunan ülkenin çevresinde daralan halka (küçük ülkeler gözden kaçmasın)
        float hd = acos(clamp(dot(p, uHal.xyz), -1.0, 1.0)) * D; float hl = ciz(abs(hd - uHal.w), 0.22, px) * uHalK; r = mix(r, uRenk * 1.05, hl); al = max(al, hl);
        r += vec3(0.25, 0.80, 1.0) * (kenar * (0.55 + 0.25 * uTut) + on * 0.55 * uVeri) + vec3(0.5, 0.8, 0.9) * pow(max(0.0, dot(vM * reflect(d, p), uIsik)), 40.0) * 0.10 * (1.0 - kara); al = min(1.0, al + kenar * 0.25);
        gl_FragColor = vec4(r * al * ic + isik, al * ic + ha) * uAlfa; if (gl_FragColor.a < 0.003) discard; }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1.01, 32, 20), mal); mesh.frustumCulled = false; mesh.renderOrder = 41;
  return { mesh, u, birak() { mesh.removeFromParent(); mesh.geometry.dispose(); mal.dispose(); u.uKim.value.dispose(); u.uCiz.value.dispose(); } };
}
