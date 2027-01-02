// Topların, zemin gölgelerinin ve potanın çizimi. Toplar tek çağrı, gölgeler tek çağrı; pota üç (levha, halka, file).
import * as THREE from 'three';
import { KARISIM, cam, yaz } from '../oyun/ortak.js';
const ornek = (g, n, adim, adlar) => { const b = new THREE.InstancedInterleavedBuffer(new Float32Array(n * adim), adim, 1); b.setUsage(THREE.DynamicDrawUsage); adlar.forEach((a, i) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); return b; };
const ham = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);

export function toplarKur(J, n) {
  const k = new THREE.SphereGeometry(1, 36, 22), g = new THREE.InstancedBufferGeometry(); g.index = k.index; g.setAttribute('position', k.attributes.position); const b = ornek(g, n, 12, ['iP', 'iQ', 'iE']); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...KARISIM, depthTest: true, depthWrite: true, uniforms: { uBuz: { value: ham(J.tema.buz) }, uAmber: { value: ham(J.tema.amber) } },
    vertexShader: /* glsl */`attribute vec4 iP, iQ, iE; varying vec3 vO, vN, vW; varying vec4 vE; vec3 don(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
      void main(){ vO = position; vN = don(iQ, position); vW = iP.xyz + vN * iP.w; vE = iE; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
    fragmentShader: /* glsl */`uniform vec3 uBuz, uAmber; varying vec3 vO, vN, vW; varying vec4 vE;
      float cz(float d, float w){ float a = fwidth(d); return 1. - smoothstep(w, w + a * 1.5, abs(d)); }
      void main(){ vec3 p = normalize(vO), n = normalize(vN), v = normalize(cameraPosition - vW); float q = max(dot(n, v), 0.), f = pow(1. - q, 3.);
        float dik = max(max(cz(p.x, .021), cz(p.z, .021)), cz(abs(p.x) - .70 + .10 * p.z * p.z, .021)); // dikişler: iki büyük çember, iki yan kavis
        vec2 t = vec2(atan(p.z, p.x) * 34., p.y * 40.); float b = vE.x, pu = (.5 + .5 * sin(t.x) * sin(t.y)) * smoothstep(.9, .2, fwidth(t.y)) * (1. - dik);
        vec3 L = normalize(vec3(.35, .85, .38)), h = normalize(L + v); float df = max(dot(n, L), 0.), gk = .5 + .5 * n.y;
        vec3 govde = mix(vec3(.045, .22, .33), vec3(.86, .37, .085), b) * (1. + pu * .10), dr = mix(uBuz * 1.05, vec3(.10, .055, .04), b);
        vec3 c = govde * (.34 + .34 * gk + .72 * df) + pow(max(dot(n, h), 0.), 38.) * .32; c = mix(c, dr * mix(1., .6 + .5 * gk, b), dik);
        c += uBuz * f * mix(.75, .42, b); c += mix(uBuz, uAmber, b) * vE.y * (.10 + f * .8);
        gl_FragColor = vec4(c, 1.) * vE.z; }` })); m.name = 'toplar'; m.frustumCulled = false; m.renderOrder = 62; m.userData.isinYok = true; J.kok.dunya.add(m);
  // gölge + temas halkası: top yaklaştıkça küçülür, koyulaşır; derinliği bu söyler
  const d = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), gg = new THREE.InstancedBufferGeometry(); gg.index = d.index; gg.setAttribute('position', d.attributes.position); const gb = ornek(gg, n, 8, ['iP', 'iE']); gg.instanceCount = 0;
  const z = new THREE.Mesh(gg, new THREE.ShaderMaterial({ ...KARISIM, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { uBuz: { value: ham(J.tema.buz) } },
    vertexShader: 'attribute vec4 iP, iE; varying vec2 vU; varying vec4 vE; void main(){ vU = position.xz; vE = iE; gl_Position = projectionMatrix * viewMatrix * vec4(iP.xyz + vec3(position.x, 0., position.z) * iP.w, 1.); }',
    fragmentShader: 'uniform vec3 uBuz; varying vec2 vU; varying vec4 vE; void main(){ float r = length(vU), a = fwidth(r); float g = smoothstep(1., .1, r); float h = 1. - smoothstep(a * .5, a * 1.5, abs(r - vE.y) - .007); float al = g * g * vE.x * .62; gl_FragColor = vec4(uBuz * h * vE.z, max(al, h * vE.z * .55)); if (gl_FragColor.a < .004) discard; }' })); z.name = 'top-golge'; z.frustumCulled = false; z.renderOrder = 60; z.userData.isinYok = true; J.kok.dunya.add(z);
  let i = 0;
  return { mesh: m, golge: z,
    basla() { i = 0; },
    ekle(x, y, zz, r, q, basket, parla, alfa, taban) { const j = i * 12, A = b.array; A[j] = x; A[j + 1] = y; A[j + 2] = zz; A[j + 3] = r; A[j + 4] = q[0]; A[j + 5] = q[1]; A[j + 6] = q[2]; A[j + 7] = q[3]; A[j + 8] = basket; A[j + 9] = parla; A[j + 10] = alfa; const h = Math.max(0, y - r - taban), R = r * (1.25 + Math.min(h, 2.2) * 0.75), G = gb.array, k = i * 8; G[k] = x; G[k + 1] = taban + 0.004; G[k + 2] = zz; G[k + 3] = R; G[k + 4] = alfa / (1 + h * 1.5); G[k + 5] = Math.min(0.86, r * 1.02 / R); G[k + 6] = alfa * Math.max(0.16, 0.75 - h * 0.35); i++; },
    bitir() { g.instanceCount = gg.instanceCount = i; m.visible = z.visible = i > 0; if (i) { b.needsUpdate = gb.needsUpdate = true; } },
    birak() { for (const o of [m, z]) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } k.dispose(); d.dispose(); } };
}

export const HALKA_R = 0.225, BORU = 0.009, LEV_G = 0.78, LEV_Y = 0.52;
// Pota: saydam levha (üstünde sayı), amber halka, ışık çizgisinden file. Kök +Z kullanıcıya bakar; (0,0,0) halkanın ortası.
export function potaKur(J) {
  const kok = new THREE.Group(); kok.name = 'pota'; kok.visible = false; J.kok.dunya.add(kok); const T = J.tema, zl = -(HALKA_R + 0.055);
  const lev = J.tuval({ gen: LEV_G, yuk: LEV_Y, ppm: 900 }); lev.mesh.position.set(0, 0.19, zl); lev.mesh.renderOrder = 58; lev.mesh.userData.isinYok = true; lev.mesh.material.depthTest = false; kok.add(lev.mesh);
  const u = { uT: { value: 0 }, uK: { value: 0 }, uParla: { value: 0 }, uA: { value: 0 }, uBuz: { value: ham(T.buz) }, uAmber: { value: ham(T.amber) } };
  const P = [], N = [], I = [], ekle = g => { const n = P.length / 3, p = g.attributes.position, q = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(q.getX(i), q.getY(i), q.getZ(i)); } for (const i of g.index.array) I.push(i + n); g.dispose(); };
  ekle(new THREE.TorusGeometry(HALKA_R, BORU, 10, 56).rotateX(Math.PI / 2)); for (const s of [-1, 1]) ekle(new THREE.BoxGeometry(0.012, 0.012, 0.075).translate(s * 0.045, -0.004, -HALKA_R - 0.022)); ekle(new THREE.BoxGeometry(0.14, 0.07, 0.01).translate(0, -0.012, zl + 0.008));
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); hg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); hg.setIndex(I);
  const halka = new THREE.Mesh(hg, new THREE.ShaderMaterial({ ...KARISIM, depthTest: true, depthWrite: true, uniforms: u, vertexShader: 'varying vec3 vN, vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform vec3 uBuz, uAmber; uniform float uParla, uA; varying vec3 vN, vW; void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW); float f = pow(1. - max(dot(n, v), 0.), 2.); vec3 c = uAmber * (.42 + .5 * max(dot(n, normalize(vec3(.3, .9, .3))), 0.)) + uBuz * f * .35 + uAmber * uParla * .6; gl_FragColor = vec4(c, 1.) * uA; }' })); halka.renderOrder = 61;
  // file: 12 çapraz iplik, 5 kat; basket olunca aşağı dalga geçer
  const S = 12, K = 5, fp = [], yar = k => HALKA_R * (1 - 0.42 * Math.pow(k / K, 0.8)), nokta = (i, k) => { const a = (i + (k % 2) / 2) / S * 6.283185; return [Math.cos(a) * yar(k), -k / K * 0.34, Math.sin(a) * yar(k)]; };
  for (let k = 0; k < K; k++) for (let i = 0; i < S; i++) { const p = nokta(i, k); fp.push(...p, ...nokta(i, k + 1), ...p, ...nokta(k % 2 ? i + 1 : i - 1 + S, k + 1)); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
  const file = new THREE.LineSegments(fg, new THREE.ShaderMaterial({ ...KARISIM, depthTest: true, depthWrite: false, uniforms: u, vertexShader: 'uniform float uK; varying float vD; void main(){ vec3 p = position; float d = -p.y / .34; vD = d; float y = exp(-pow((d - uK * 1.5) * 3.2, 2.)) * step(.001, uK) * (1. - uK); p.xz *= 1. + y * .5; p.y -= y * .05 + d * d * .05 * sin(uK * 12.) * (1. - uK) * step(.001, uK); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: 'uniform vec3 uBuz; uniform float uA, uParla; varying float vD; void main(){ float a = (.85 - vD * .35) * uA; gl_FragColor = vec4(uBuz * (1. + uParla * .5), .8) * a; }' })); file.renderOrder = 63; file.frustumCulled = false; halka.frustumCulled = false;
  halka.userData.isinYok = file.userData.isinYok = true; kok.add(halka, file); let imza = '';
  return { kok, u, zl,
    ciz(sayi, rekor, parla) { const s = sayi + '|' + rekor + '|' + parla; if (s === imza) return; imza = s; lev.ciz((x, g, y) => { cam(J, x, g, y, { k: 0.07, koyu: 0.5, kenar: T.buz }); x.strokeStyle = parla ? T.amber : T.buz; x.lineWidth = y * 0.014; const w = g * 0.34, h = y * 0.42; x.strokeRect(g / 2 - w / 2, y * 0.43, w, h); yaz(J, x, 'BASKET', y * 0.1, g / 2, y * 0.15, { renk: T.buz }); yaz(J, x, String(sayi), y * 0.32, g / 2, y * 0.405, { f: 'baslik', renk: parla ? T.amber : T.yazi }); yaz(J, x, 'EN İYİ SERİ', y * 0.08, g * 0.83, y * 0.15, { renk: T.buz }); yaz(J, x, String(rekor || '–'), y * 0.22, g * 0.83, y * 0.37, { f: 'baslik' }); }); },
    alfa(a) { u.uA.value = a; lev.mesh.material.opacity = a; kok.visible = a > 0.01; },
    birak() { kok.removeFromParent(); lev.birak(); for (const m of [halka, file]) { m.geometry.dispose(); m.material.dispose(); } } };
}
