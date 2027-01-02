// Zırh ailesinin ortak parçaları: önümüzdeki yer, kaydırmalı görünürlük, çizgi havuzu, Türkçe sayı.
import * as THREE from 'three';
import { hex } from '../../el/efekt-havuz.js';
export { hex };
export const V = () => new THREE.Vector3(), kis = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, yari = (dt, s) => 1 - Math.pow(0.5, dt / s), ara = (x, a, b) => { const k = kis((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const ham = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);
export const ond = (v, n = 1) => v.toFixed(n).replace('.', ',').replace('-', '−');
// önçarpımlı karışım: ışık eklenir, alfa arkayı koyultur
export const KARISIM = { transparent: true, toneMapped: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };

// Çizgiler: her karede yeniden doldurulan, göze dönük, tek çizim. Derinlik açık/kapalı seçilir.
export function cizgiKur(J, EN = 96, { derin = false, sira = 72 } = {}) {
  const g = new THREE.InstancedBufferGeometry(), d = new Float32Array(EN * 12), t = new THREE.InstancedInterleavedBuffer(d, 12, 1); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); ['iA', 'iB', 'iR'].forEach((a, i) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(t, 4, i * 4))); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...KARISIM, depthTest: derin, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 iA, iB, iR; varying vec4 vR; varying float vY; void main(){ vec3 a = (viewMatrix * vec4(iA.xyz, 1.)).xyz, b = (viewMatrix * vec4(iB.xyz, 1.)).xyz, p = mix(a, b, position.x), y = cross(b - a, p); float l = length(y); y = l > 1e-7 ? y / l : vec3(1., 0., 0.);
      float w0 = mix(iA.w, iB.w, position.x), w = max(w0, .0008 * max(-p.z, .05)); p += y * position.y * w * 3.; vY = position.y * 3.; vR = vec4(iR.rgb, iR.a * clamp(w0 / w, .35, 1.)); gl_Position = projectionMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec4 vR; varying float vY; void main(){ float y = abs(vY), c = 1. - smoothstep(.6, 1.3, y), h = exp(-y * y * .5) * .35; gl_FragColor = vec4(vR.rgb * (c * .9 + h) + c * .1, c * .75 + h) * vR.a; if (gl_FragColor.a < .004) discard; }` }));
  m.frustumCulled = false; m.renderOrder = sira; m.userData.isinYok = true; m.visible = false; m.name = 'zirhlab-cizgi'; J.kok.dunya.add(m); let n = 0;
  return { mesh: m, basla() { n = 0; }, ekle(a, b, w, r, al) { if (n >= EN || al < 0.006) return; const i = n++ * 12; d[i] = a.x; d[i + 1] = a.y; d[i + 2] = a.z; d[i + 3] = w; d[i + 4] = b.x; d[i + 5] = b.y; d[i + 6] = b.z; d[i + 7] = w; d[i + 8] = r[0]; d[i + 9] = r[1]; d[i + 10] = r[2]; d[i + 11] = al; },
    bitir() { g.instanceCount = n; m.visible = n > 0; if (n) t.needsUpdate = true; }, birak() { m.removeFromParent(); g.dispose(); m.material.dispose(); } };
}
// yazının altına ince koyu cam
export function cam(J, x, X, Y, g, h, { kenar = J.tema.ana, koyu = 0.72, r = 14, kal = 2 } = {}) { x.fillStyle = `rgba(4,14,22,${koyu})`; x.beginPath(); x.roundRect(X, Y, g, h, r); x.fill(); if (kenar) { x.strokeStyle = kenar; x.globalAlpha = 0.7; x.lineWidth = kal; x.stroke(); x.globalAlpha = 1; } }
export function yaz(J, x, s, px, X, Y, { f = 'dar', renk = J.tema.yazi, hiza = 'left', en } = {}) { x.font = J.yaziTipi(f, Math.round(px)); x.fillStyle = renk; x.textAlign = hiza; x.textBaseline = 'alphabetic'; x.fillText(s, X, Y, en); }
// Elin gösterdiği çizgi: omuzdan parmak uçlarına (çimdik duruşu yönü oynatmaz). Kumanda ve farede kendi ışını. o/d'ye yazar; el yoksa false.
// (J.el.isinHam el için yalnız seçilecek bir şey varken tazelenir, uzaktaki zemini göstermeye yetmez.)
const _om = new THREE.Vector3();
export function gosterme(J, O, ad, o, d) {
  const E = J.el; if (!O.el(ad)) return false; if (E.kaynak(ad) !== 'el') { const I = E.isinHam(ad); if (!I) return false; o.copy(I.baslangic); d.copy(I.yon); return true; }
  const k = O.kavra(ad), b = J.bas; if (!k || E.yuzeDonuk?.(ad)) return false; const l = Math.hypot(b.ileri.x, b.ileri.z) || 1, sx = -b.ileri.z / l, sz = b.ileri.x / l, y = ad === 'sag' ? 0.16 : -0.16; _om.set(b.konum.x + sx * y, b.konum.y - 0.19, b.konum.z + sz * y); d.copy(k).sub(_om); if (d.lengthSq() < 0.03) return false; d.normalize(); o.copy(k); return true;
}
