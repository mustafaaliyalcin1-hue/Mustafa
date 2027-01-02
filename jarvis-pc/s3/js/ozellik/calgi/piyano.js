// Piyano görünümü: bütün tuşlar, kasa ve tutamaklar TEK geometri (1 çağrı); yükselen nota şeritleri 1 çağrı.
// Cam tuşlar yarı saydamdır: arkadaki gerçek eller görünür. Parmak uçlarının izdüşümü tuşta halka olarak durur, yaklaştıkça daralır.
import * as THREE from 'three';
import { TUSLAR, OLCU } from './basma.js';
import { ham, ONCARP } from '../cizim/tabla.js';
export const GEN = 15 * OLCU.beyaz, TUTX = GEN / 2 + 0.019, SERIT = 40, UCLAR = 10;
const AD = ['do', '', 're', '', 'mi', 'fa', '', 'sol', '', 'la', '', 'si'];

export function piyanoGorunum(J) {
  const P = [], N = [], K = [], I = [];
  const yuz = (a, b, c, d, n, k, t) => { const i = P.length / 3; for (const q of [a, b, c, d]) { P.push(...q); N.push(...n); K.push(k, t); } I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  function kutu(x0, x1, y0, y1, z0, z1, c, k, t) { const s = Math.SQRT1_2, X0 = x0 + c, X1 = x1 - c, Z0 = z0 + c, Z1 = z1 - c, Y = y1 - c;
    yuz([X0, y1, Z1], [X1, y1, Z1], [X1, y1, Z0], [X0, y1, Z0], [0, 1, 0], k, t); yuz([x0, Y, z1], [x1, Y, z1], [X1, y1, Z1], [X0, y1, Z1], [0, s, s], k, t); yuz([x0, Y, z0], [x0, Y, z1], [X0, y1, Z1], [X0, y1, Z0], [-s, s, 0], k, t); yuz([x1, Y, z1], [x1, Y, z0], [X1, y1, Z0], [X1, y1, Z1], [s, s, 0], k, t); yuz([x1, Y, z0], [x0, Y, z0], [X0, y1, Z0], [X1, y1, Z0], [0, s, -s], k, t);
    yuz([x0, y0, z1], [x1, y0, z1], [x1, Y, z1], [x0, Y, z1], [0, 0, 1], k, t); yuz([x0, y0, z0], [x0, y0, z1], [x0, Y, z1], [x0, Y, z0], [-1, 0, 0], k, t); yuz([x1, y0, z1], [x1, y0, z0], [x1, Y, z0], [x1, Y, z1], [1, 0, 0], k, t); }
  // tür: 0 beyaz, 1 siyah, 2 kasa, 3 sol tutamak, 4 sağ tutamak. Arkadan öne sıralı ki saydamlık doğru binsin
  kutu(-GEN / 2 - 0.006, GEN / 2 + 0.006, -0.016, 0.014, -0.014, -0.002, 0.002, 25, 2);
  TUSLAR.forEach((t, i) => { if (!t.kara) kutu(t.x - OLCU.beyaz / 2 + 0.0006, t.x + OLCU.beyaz / 2 - 0.0006, -0.016, 0, 0, OLCU.boy, 0.0012, i, 0); }); TUSLAR.forEach((t, i) => { if (t.kara) kutu(t.x - OLCU.kara / 2, t.x + OLCU.kara / 2, 0.0005, OLCU.karaYuk, 0, OLCU.karaBoy, 0.0016, i, 1); });
  for (const s of [-1, 1]) kutu(s * TUTX - 0.011, s * TUTX + 0.011, -0.016, 0.009, 0.006, OLCU.boy - 0.006, 0.004, 25, s < 0 ? 3 : 4);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I);
  const c = document.createElement('canvas'); c.width = 1410; c.height = 128; const x = c.getContext('2d'), doku = new THREE.CanvasTexture(c); doku.premultiplyAlpha = true; doku.generateMipmaps = true; doku.minFilter = THREE.LinearMipmapLinearFilter; doku.anisotropy = 4;
  const u = { uD: { value: new Float32Array(26) }, uP: { value: new Float32Array(26) }, uU: { value: Array.from({ length: UCLAR }, () => new THREE.Vector4(0, 0, 1, 0)) }, uT: { value: new THREE.Vector2() }, uY: { value: doku }, uYA: { value: 1 }, uA: { value: 0 }, uBuz: { value: ham(J.tema.buz) }, uAmber: { value: ham(J.tema.amber) } };
  const tus = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ONCARP, depthWrite: true, uniforms: u,
    vertexShader: `uniform float uD[26], uP[26], uA; attribute vec2 aK; varying vec3 vL, vN, vD; varying vec2 vK; varying float vG; void main(){ int i = int(aK.x + .5); vec3 p = position; float d = uD[i]; p.y -= d * mix(.25, 1., clamp(p.z / .15, 0., 1.)) + (1. - uA) * .03; vL = position; vN = normal; vK = aK; vG = uP[i]; vec4 w = modelMatrix * vec4(p, 1.); vD = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D uY; uniform float uYA, uA; uniform vec4 uU[${UCLAR}]; uniform vec2 uT; uniform vec3 uBuz, uAmber; varying vec3 vL, vN, vD; varying vec2 vK; varying float vG;
      void main(){ vec3 n = normalize(vN); float t = vK.y, ust = step(.9, n.y), kenar = step(.5, n.y) * (1. - ust); vec3 v = normalize(cameraPosition - vD); vec3 c; float a;
        if (t < .5) { c = mix(vec3(.30, .50, .60), vec3(.86, .955, .985), ust) ; c = mix(c, vec3(1.), kenar * .9); c *= mix(.86, 1., smoothstep(0., .13, vL.z)); a = mix(.72, .66, ust) + kenar * .25; }
        else if (t < 1.5) { c = mix(vec3(.02, .07, .11), vec3(.045, .15, .21), ust); c += uBuz * kenar * .42; c += uBuz * ust * .20 * smoothstep(.070, .093, vL.z); a = .86; }
        else if (t < 2.5) { c = vec3(.03, .10, .15) + uBuz * kenar * .30; a = .86; }
        else { float k = t < 3.5 ? uT.x : uT.y; float oluk = ust * step(.45, fract(vL.z * 90.)) * step(.045, vL.z) * step(vL.z, .105); c = mix(vec3(.05, .13, .18), uAmber * .95, oluk * .75 + kenar * .5); c = mix(c, uAmber * 1.05, k * (.35 + .4 * ust)); a = .88; }
        if (t < 1.5) { float on = smoothstep(.01, .14, vL.z), e = vG * (.45 + .55 * on); c = mix(c, uAmber * (t < .5 ? 1. : 1.05), e * (ust > .5 ? .88 : .6)); a = max(a, e * .92); }
        if (t < .5 && ust > .5) { vec2 q = vec2(vL.x / ${GEN.toFixed(4)} + .5, (.149 - vL.z) / .032); if (q.y > 0. && q.y < 1.) { vec4 y = texture2D(uY, q) * uYA; c = c * (1. - y.a) + y.rgb; a = max(a, y.a); } }
        if (ust > .5 && t < 1.5) { float h = 0., yz = t < .5 ? 0. : ${OLCU.karaYuk.toFixed(3)}; for (int i = 0; i < ${UCLAR}; i++) { vec4 p = uU[i]; float y = max(0., p.z - yz), r = distance(vL.xz, p.xy), R = .0042 + y * .20, k = p.w * (1. - smoothstep(.0, .06, y)); h = max(h, k * max(1. - smoothstep(.0005, .0015, abs(r - R)), (1. - smoothstep(.0, .0022, r)) * .9)); } vec3 hc = t < .5 ? vec3(.01, .22, .36) : uBuz; c = mix(c, hc, h * .9); a = max(a, h * .9); }
        gl_FragColor = vec4(c * a, a) * uA; if (gl_FragColor.a < .004) discard; }` }));
  tus.renderOrder = 22; tus.frustumCulled = false; tus.userData.isinYok = true;
  // ---- yükselen nota şeritleri: çalınan her nota arka raydan yukarı akar; uzunluğu basılı kalma süresi
  const gs = new THREE.InstancedBufferGeometry(); gs.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); gs.setIndex([0, 1, 2, 0, 2, 3]); const iS = new THREE.InstancedBufferAttribute(new Float32Array(SERIT * 4), 4), iG = new THREE.InstancedBufferAttribute(new Float32Array(SERIT * 2), 2); for (const a of [iS, iG]) a.setUsage(THREE.DynamicDrawUsage); gs.setAttribute('iS', iS); gs.setAttribute('iG', iG); gs.instanceCount = SERIT; // iS: x, genişlik, başlangıç, bitiş · iG: güç, siyah mı
  const us = { uZ: { value: 0 }, uA: u.uA, uBuz: u.uBuz, uAmber: u.uAmber }; const serit = new THREE.Mesh(gs, new THREE.ShaderMaterial({ ...ONCARP, side: THREE.DoubleSide, uniforms: us,
    vertexShader: 'uniform float uZ; attribute vec4 iS; attribute vec2 iG; varying vec2 vU, vG; varying float vB, vY; void main(){ float V = .16, a = max(0., (uZ - iS.z) * V), b = iS.w < 0. ? 0. : max(0., (uZ - iS.w) * V); a = min(a, .34); b = min(b, .34); float y = mix(b, a, position.y); vU = vec2(position.x * 2., y); vB = a - b; vY = position.y; vG = iG; gl_Position = projectionMatrix * modelViewMatrix * vec4(iS.x + position.x * iS.y, y, 0., 1.); }',
    fragmentShader: 'uniform vec3 uBuz, uAmber; uniform float uA; varying vec2 vU, vG; varying float vB, vY; void main(){ if (vB < .0005) discard; float e = 1. - smoothstep(.55, 1., abs(vU.x)), uc = smoothstep(0., .008, min(vY, 1. - vY) * vB + .004), s = (1. - smoothstep(.14, .33, vU.y)); float a = e * uc * s * (.35 + .55 * vG.x) * uA; vec3 c = mix(uBuz, uAmber, vG.y); c = mix(c, vec3(1.), .25 * (1. - abs(vU.x))); gl_FragColor = vec4(c * a, a * .85); if (a < .004) discard; }' })); serit.frustumCulled = false; serit.renderOrder = 23; serit.userData.isinYok = true;
  let sn = 0; const arr = iS.array; for (let i = 0; i < SERIT; i++) arr[i * 4 + 2] = -99, arr[i * 4 + 3] = -98;
  function yazi(taban, goster = true, harf = []) { x.clearRect(0, 0, 1410, 128); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; TUSLAR.forEach((t, i) => { if (t.kara) return; const X = (t.x + GEN / 2) / GEN * 1410, n = (taban + i) % 12; x.fillStyle = n === 0 ? '#8a4a00' : '#0a3348'; x.font = J.yaziTipi('dar', 50); x.fillText(AD[n], X, 76); if (harf[i]) { x.font = J.yaziTipi('baslik', 34); x.globalAlpha = 0.72; x.fillText(harf[i], X, 30); x.globalAlpha = 1; } if (n === 0) { x.font = J.yaziTipi('dar', 32); x.fillText(String(Math.floor((taban + i) / 12) - 1), X, 112); } }); u.uYA.value = goster ? 1 : 0; doku.needsUpdate = true; }
  return { tus, serit, u, yazi, zaman(t) { us.uZ.value = t; },
    seritBasla(k, guc, t) { const i = sn++ % SERIT, T = TUSLAR[k]; arr.set([T.x, T.kara ? 0.009 : 0.016, t, -1], i * 4); iG.array[i * 2] = guc; iG.array[i * 2 + 1] = T.kara ? 1 : 0; iS.needsUpdate = iG.needsUpdate = true; return i; }, seritBitir(i, t) { if (i >= 0 && arr[i * 4 + 3] < 0) { arr[i * 4 + 3] = t; iS.needsUpdate = true; } },
    birak() { for (const m of [tus, serit]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } doku.dispose(); } };
}
