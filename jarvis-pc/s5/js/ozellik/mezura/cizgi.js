// Ölçü çizgileri ve sayıları: ne kadar ölçü olursa olsun 2 çizim çağrısı (çizgiler örneklenmiş tek geometri, sayılar tek doku).
// Bölme çizgileri gerçek: her çentik 1 cm (uzakta 5, 10, 50 cm), 10 cm'de bir amber.
import * as THREE from 'three';
export const ENCOK = 9; // 8 sabit + 1 canlı
const KAR = { transparent: true, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const ham = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace), G = 320, Y = 112, SUT = 2, SAT = 5;

export function cizgiKur(J) {
  const kare = new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3), dizin = [0, 1, 2, 0, 2, 3], ins = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(ENCOK * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const g = new THREE.InstancedBufferGeometry(), iA = ins(3), iB = ins(3), iS = ins(4), iK = ins(3); g.setAttribute('position', kare); g.setIndex(dizin); g.setAttribute('iA', iA); g.setAttribute('iB', iB); g.setAttribute('iS', iS); g.setAttribute('iK', iK); g.instanceCount = 0; // iS: yan yön + ölçek, iK: alfa, canlı, uç halkası
  const renk = { uBuz: { value: ham(J.tema.buz) }, uAmber: { value: ham(J.tema.amber) }, uYazi: { value: ham(J.tema.yazi) } };
  const cizgi = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...KAR, uniforms: renk,
    vertexShader: `attribute vec3 iA, iB, iK; attribute vec4 iS; varying vec2 vP; varying float vL, vC, vD; varying vec3 vK;
      void main(){ vec3 d = iB - iA; float L = length(d), c = iS.w; vec3 t = L > 1e-4 ? d / L : normalize(cross(iS.xyz, cameraPosition - iA)); float pay = .016 * c, s = mix(-pay, L + pay, position.x), y = position.y * .017 * c;
        vP = vec2(s, y); vL = L; vC = c; vK = iK; float u = distance(cameraPosition, (iA + iB) * .5) * .011 * iK.y; vD = u < .01 ? .01 : u < .05 ? .05 : u < .1 ? .1 : .5;
        gl_Position = projectionMatrix * viewMatrix * vec4(iA + t * s + iS.xyz * y, 1.); }`,
    fragmentShader: `uniform vec3 uBuz, uAmber, uYazi; varying vec2 vP; varying float vL, vC, vD; varying vec3 vK;
      float bant(float x, float w, float a){ return 1. - smoothstep(w, w + a, x); }
      void main(){ float s = vP.x, y = vP.y, ax = fwidth(s) + 1e-5, ay = fwidth(y) + 1e-5, w = .0007 * vC, ic = step(0., s) * step(s, vL) * step(.006, vL);
        float cz = ic * bant(abs(y), w * 1.25, ay), n = floor(s * vK.y / vD + .5), e = abs(s - n * vD / vK.y), cm = n * vD * 100., on = 1. - step(.5, mod(cm + .01, 10.)), bes = 1. - step(.5, mod(cm + .01, 5.));
        float boy = (on > .5 ? .0125 : bes > .5 ? .0088 : .0052) * vC, ct = ic * bant(e, w * (on > .5 ? 1. : .7), ax) * step(-.0005, y) * bant(y, boy, ay);
        float u0 = min(length(vP), length(vP - vec2(vL, 0.))), uc = bant(abs(u0 - .0062 * vC), w * 1.5, max(ax, ay)), nk = bant(u0, .0017 * vC, max(ax, ay)); // uçta halka + tam noktası
        cz *= step(.0062 * vC, u0); ct *= step(.0068 * vC, u0);
        float golge = max(ic * bant(abs(y), w * 3., .0035 * vC) * .5, max(ic * bant(e, w * 2.2, .0012 * vC) * step(-.001, y) * bant(y, boy, .002 * vC) * .42, bant(u0, .0078 * vC, .003 * vC) * .46));
        vec3 ana = mix(uBuz, uYazi, .35); vec3 c = ana * cz; float a = cz; c = mix(c, mix(ana, uAmber, on), ct); a = max(a, ct); float k = max(uc, nk); c = mix(c, mix(uAmber, uYazi, nk), k); a = max(a, k);
        gl_FragColor = vec4(c * a, max(a, golge)) * vK.x; if (gl_FragColor.a < .004) discard; }` }));
  // ---- sayılar
  const t = document.createElement('canvas'); t.width = G * SUT; t.height = Y * SAT; const x = t.getContext('2d'), doku = new THREE.CanvasTexture(t); doku.premultiplyAlpha = true; doku.generateMipmaps = true; doku.minFilter = THREE.LinearMipmapLinearFilter; doku.anisotropy = 4;
  const gy = new THREE.InstancedBufferGeometry(), iM = ins(4), iH = ins(2); gy.setAttribute('position', kare); gy.setIndex(dizin); gy.setAttribute('iM', iM); gy.setAttribute('iH', iH); gy.instanceCount = 0; // iM: konum + yükseklik, iH: hücre, alfa
  const yazi = new THREE.Mesh(gy, new THREE.ShaderMaterial({ ...KAR, uniforms: { uD: { value: doku }, uSag: { value: new THREE.Vector3(1, 0, 0) }, uYuk: { value: new THREE.Vector3(0, 1, 0) } },
    vertexShader: `uniform vec3 uSag, uYuk; attribute vec4 iM; attribute vec2 iH; varying vec2 vU; varying float vA; void main(){ vec2 q = vec2(position.x - .5, position.y * .5); float s = mod(iH.x, ${SUT}.), r = floor(iH.x / ${SUT}. + .001); vU = vec2((s + position.x) / ${SUT}., 1. - (r + .5 - position.y * .5) / ${SAT}.); vA = iH.y; gl_Position = projectionMatrix * viewMatrix * vec4(iM.xyz + (uSag * q.x * ${(G / Y).toFixed(4)} + uYuk * q.y) * iM.w, 1.); }`,
    fragmentShader: 'uniform sampler2D uD; varying vec2 vU; varying float vA; void main(){ gl_FragColor = texture2D(uD, vU) * vA; if (gl_FragColor.a < .004) discard; }' }));
  for (const [m, n] of [[cizgi, 62], [yazi, 63]]) { m.frustumCulled = false; m.renderOrder = n; m.userData.isinYok = true; m.visible = false; }
  function hucre(i, sayi, birim, canli) { // yalnız sayı değişince
    const X = (i % SUT) * G, Z = Math.floor(i / SUT) * Y; x.clearRect(X, Z, G, Y); x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.font = J.yaziTipi('baslik', 78); const a = x.measureText(sayi).width; x.font = J.yaziTipi('dar', 46); const b = x.measureText(birim).width, top = a + 12 + b, g = Math.min(G - 6, top + 52), sol = X + (G - g) / 2;
    x.fillStyle = 'rgba(4,14,22,.80)'; x.beginPath(); x.roundRect(sol, Z + 6, g, Y - 12, 26); x.fill(); x.lineWidth = 4; x.strokeStyle = canli ? J.tema.amber : 'rgba(143,233,255,.7)'; x.stroke();
    x.font = J.yaziTipi('baslik', 78); x.fillStyle = J.tema.yazi; x.fillText(sayi, X + (G - top) / 2, Z + 83); x.font = J.yaziTipi('dar', 46); x.fillStyle = canli ? J.tema.amber : J.tema.buz; x.fillText(birim, X + (G - top) / 2 + a + 12, Z + 83); doku.needsUpdate = true;
  }
  return { cizgi, yazi, hucre, iA, iB, iS, iK, iM, iH,
    goster(n, m) { g.instanceCount = n; gy.instanceCount = m; cizgi.visible = n > 0; yazi.visible = m > 0; if (n) for (const a of [iA, iB, iS, iK]) a.needsUpdate = true; if (m) { iM.needsUpdate = iH.needsUpdate = true; } },
    birak() { for (const m of [cizgi, yazi]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } doku.dispose(); } };
}
