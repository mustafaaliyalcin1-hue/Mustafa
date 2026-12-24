// AYÇEKEN · parçacık, halka, iz ve ortam zerrecikleri. Toplam üç çizim çağrısı; hareketin hepsi GPU'da (doğuş anı + hız + yerçekimi), CPU yalnızca doğurur.
// API: patlat(pos,tur,{guc,renk,yon}) tur: tuz murekkep su toz kivilcim ay kumas pas sifa · halka(pos,renk,r) · iz(object3D,renk,{en,boy})→{guc,sil()}
import * as THREE from '../vendor/three/three.module.min.js';
const ADIM = 18, SUTUN = { pos: [4, 0], vel: [4, 4], par: [4, 8], renk: [4, 12], ek: [2, 16] };
// Biçimler (gölgelendiricideki tur): 0 kıymık 1 mürekkep 2 su 3 toz 4 kıvılcım 5 ay tozu 6 kumaş 7 pul 8 şifa 9 yer halkası 10 parıltı
// Katman: b biçim, n adet, r doğuş yarıçapı, v [yatay, dikey], g yerçekimi, k sürtünme, o ömür, s boy, c renkler, p ışıma (0 örter, 1 ekler)
const TUR = {
  tuz: [{ b: 10, n: 1, r: 0, v: [0, 0], g: 0, k: 1, o: [.18, .22], s: [1.1, 1.3], c: [0xffe9f2], p: 1 }, { b: 0, n: 22, r: .25, v: [4.2, 5], g: 15, k: .8, o: [.5, 1.1], s: [.06, .17], c: [0xffffff, 0xf6dbe6, 0xd7c6e8, 0xbfd3ee], p: .15 }, { b: 3, n: 6, r: .3, v: [1.3, .8], g: -.3, k: 2.5, o: [.7, 1.3], s: [.4, .8], c: [0xf3e4ec, 0xd9cfe4], p: 0 }],
  murekkep: [{ b: 1, n: 20, r: .2, v: [3.4, 4.2], g: 11, k: 1.1, o: [.5, 1], s: [.05, .15], c: [0x1a1440, 0x2a1b5e, 0x120f2c], p: 0 }, { b: 3, n: 7, r: .25, v: [1.2, .7], g: .4, k: 2.2, o: [.8, 1.5], s: [.45, .95], c: [0x2b1f5c, 0x1c1740], p: 0 }, { b: 5, n: 6, r: .3, v: [1.6, 1.8], g: 1, k: 1.6, o: [.5, 1], s: [.06, .11], c: [0x7be8ff, 0xa68bff], p: 1 }],
  su: [{ b: 2, n: 20, r: .35, v: [2.3, 5.4], g: 13, k: .5, o: [.45, .95], s: [.05, .13], c: [0xdffbff, 0x9fe6ef, 0xffffff], p: .25 }, { b: 3, n: 6, r: .45, v: [1.5, 1.1], g: 2, k: 2, o: [.4, .8], s: [.35, .7], c: [0xcdf4f6], p: .1 }, { b: 9, n: 1, r: 0, v: [0, 0], g: 0, k: 1, o: [.7, .7], s: [1.7, 1.9], c: [0xd9fbff], p: .4 }],
  toz: [{ b: 3, n: 11, r: .3, v: [2.1, .8], g: -.25, k: 3, o: [.5, 1.05], s: [.3, .62], c: [0xcbb696, 0xe0cdb0, 0xa99a8c], p: 0, yat: 1 }, { b: 7, n: 5, r: .2, v: [1.8, 2.4], g: 12, k: .6, o: [.35, .6], s: [.03, .07], c: [0x8f7f68, 0xb8a688], p: 0 }],
  kivilcim: [{ b: 10, n: 1, r: 0, v: [0, 0], g: 0, k: 1, o: [.12, .16], s: [.8, 1], c: [0xffd08a], p: 1 }, { b: 4, n: 18, r: .08, v: [6, 5], g: 13, k: 1.5, o: [.2, .55], s: [.035, .06], c: [0xffe3a0, 0xffb04d, 0xff7a3c], p: 1 }],
  ay: [{ b: 10, n: 1, r: 0, v: [0, 0], g: 0, k: 1, o: [.3, .35], s: [1.5, 1.8], c: [0xbfdcff], p: 1 }, { b: 5, n: 20, r: .25, v: [2.6, 2.4], g: -.5, k: 2.2, o: [.6, 1.4], s: [.09, .22], c: [0xffffff, 0xcfe4ff, 0xffe9b8, 0xa8f0ea], p: 1 }],
  kumas: [{ b: 6, n: 13, r: .3, v: [2.8, 3], g: 3.2, k: 1.9, o: [1.1, 2.1], s: [.09, .2], c: [0xd9c7a3, 0xb99f7a, 0xb5475b, 0x8d8398], p: 0 }, { b: 3, n: 4, r: .3, v: [1, .6], g: 0, k: 2.5, o: [.5, .9], s: [.35, .6], c: [0xbfb09a], p: 0 }],
  pas: [{ b: 7, n: 20, r: .25, v: [3.4, 4], g: 14, k: .9, o: [.5, 1.2], s: [.04, .13], c: [0xb35a34, 0x7c3b28, 0xd98448, 0x4a3b3c], p: 0 }, { b: 3, n: 6, r: .3, v: [1.2, .6], g: -.1, k: 2.6, o: [.6, 1.2], s: [.35, .75], c: [0xa8603f, 0x7a4a3c], p: 0 }, { b: 4, n: 7, r: .1, v: [4.5, 4], g: 13, k: 1.5, o: [.2, .4], s: [.03, .05], c: [0xffc06a], p: 1 }],
  sifa: [{ b: 8, n: 9, r: .55, v: [.25, 1.5], g: -.3, k: .7, o: [.8, 1.5], s: [.12, .2], c: [0xffa89a, 0xffd9a0, 0x9ff0cf], p: .85 }, { b: 5, n: 12, r: .6, v: [.4, 1.8], g: -.4, k: .8, o: [.7, 1.4], s: [.06, .12], c: [0xfff0c8, 0xaef5dc], p: 1 }, { b: 9, n: 1, r: 0, v: [0, 0], g: 0, k: 1, o: [.8, .8], s: [1.5, 1.5], c: [0xffc9a0], p: .9 }],
};
const SIS = `uniform vec3 sisR; uniform float sisY; float sis(float d) { return exp(-sisY * sisY * d * d); }`;
const PV = `attribute vec4 iPos, iVel, iPar, iRenk; attribute vec2 iEk; uniform float t; ${SIS}
varying vec2 q; varying vec4 vR; flat varying float vB; varying float vY, vU, vS; flat varying float vH;
void main() { float T = t - iPos.w, y = T / iVel.w; if (y < 0. || y >= 1.) { gl_Position = vec4(3., 3., 3., 1.); return; }
  float b = iRenk.w, k = iPar.w, e = exp(-k * T), h = fract(iPar.y * 7.13), s = iPar.x; q = position.xy * 2.; vY = y; vU = iEk.y; vB = b; vR = vec4(iRenk.rgb, 1.); vH = iPar.y;
  vec3 p = iPos.xyz + iVel.xyz * (1. - e) / k, v = iVel.xyz * e; p.y -= iPar.z * (T - (1. - e) / k) / k; v.y -= iPar.z * (1. - e) / k;
  float aci = iPar.y * 6.283; vec2 o = q;
  if (b < .5 || b == 6. || b == 7.) { if (p.y < iEk.x + s * .3) { p.y = iEk.x + s * .3; v = vec3(0.); } s *= (1. - smoothstep(.75, 1., y)); }
  if (b == 6.) { p.xz += vec2(sin(T * 4. + aci), cos(T * 3.3 + aci)) * .16 * min(T * 2., 1.); }
  if (b == 3.) s *= .35 + 1.15 * sqrt(y); if (b == 5.) { s *= sin(min(y * 4., 1.) * 1.57) * (1. - y) * (.65 + .35 * sin(T * 17. + aci * 3.)) * 1.35; p += vec3(sin(T * 2.7 + aci), 0., cos(T * 2.3 + aci)) * .1 * T; }
  if (b == 8.) { s *= sin(min(y * 5., 1.) * 1.57) * (1. - smoothstep(.6, 1., y)); p.xz += vec2(sin(T * 2.5 + aci), cos(T * 2.5 + aci)) * .15; }
  if (b == 10.) s *= .5 + .8 * sqrt(y);
  if (b == 9.) { float r = s * (1. - pow(1. - y, 3.)); vS = r; vec4 m = viewMatrix * vec4(p + vec3(q.x, 0., q.y) * r, 1.); vR.a = sis(length(m.xyz)); gl_Position = projectionMatrix * m; gl_Position.z -= .012 * gl_Position.w / (1. + .1 * length(m.xyz)); return; }
  vec4 m = viewMatrix * vec4(p, 1.); vec2 d; float uz = length(m.xyz);
  if (b == 1. || b == 2. || b == 4.) { vec3 w = (viewMatrix * vec4(v, 0.)).xyz; float hz = length(w.xy); vec2 a = hz > .01 ? w.xy / hz : vec2(0., 1.); float uzun = b == 4. ? 1.6 + hz * .55 : 1. + min(hz * .16, 1.6); if (b == 4.) s *= 1. - y * .7; else s *= (1. - smoothstep(.7, 1., y)); d = a * q.y * uzun + vec2(-a.y, a.x) * q.x; }
  else { float dn = aci + (b == 3. ? T * (h - .5) * .8 : b == 5. ? 0. : b == 8. ? sin(T * 3. + aci) * .4 - aci : b == 10. ? 0. : T * (h - .5) * 14.); float c = cos(dn), n = sin(dn); if (b == 6.) q.y *= 1., o.y *= cos(T * 7. + aci) * .75 + .15; if (b == 7. || b < .5) o.x *= .35 + .65 * abs(cos(T * 9. * h + aci)); d = mat2(c, n, -n, c) * o; vS = cos(T * 9. * h + aci); }
  m.xy += d * s; m.z += min(s, .3 * uz) * .5; vR.a = sis(uz) * smoothstep(.25, 1.1, uz); gl_Position = projectionMatrix * m; }`;
const PF = `${SIS} varying vec2 q; varying vec4 vR; flat varying float vB; varying float vY, vU, vS; flat varying float vH;
float gr(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec4 h = fract(sin(vec4(dot(i, vec2(12.9,78.2)), dot(i+vec2(1,0), vec2(12.9,78.2)), dot(i+vec2(0,1), vec2(12.9,78.2)), dot(i+vec2(1,1), vec2(12.9,78.2)))) * 43758.5); return mix(mix(h.x,h.y,f.x), mix(h.z,h.w,f.x), f.y); }
void main() { float r = length(q), a = 0., u = vU; vec3 c = vR.rgb;
  if (vB < .5) { float e = abs(q.x) * 1.5 + abs(q.y + .25 * q.x); a = step(e, .95); c *= q.x > q.y * .3 ? 1.25 : .72 + .2 * vS; c += smoothstep(.82, .98, abs(vS)) * .7; }           // kıymık: iki yüzlü elmas, dönerken çakar
  else if (vB < 1.5) { float w = r - .12 * sin(atan(q.y, q.x) * 3. + vH * 9.); a = (1.-smoothstep(.8,.95, w)); c += vec3(.12,.1,.3) * smoothstep(.45, .9, w) + vec3(.9,.95,1.) * (1.-smoothstep(.12,.28, length(q - vec2(-.3, .35)))); }
  else if (vB < 2.5) { a = (1. - smoothstep(.7, 1., r)); c *= .85 + .3 * smoothstep(.2, .9, r); c += .6 * (1.-smoothstep(.1,.35, length(q - vec2(-.25, .3)))); a *= .72 + .28 * smoothstep(.3, .9, r); }
  else if (vB < 3.5) { float n = gr(q * 1.7 + vH * 31.) * .65 + gr(q * 3.9 + vH * 17. + vY) * .35; a = (1. - smoothstep(.25, 1., r + (n - .5) * .9)) * pow(1. - vY, 1.4) * smoothstep(0., .06, vY) * .62; c *= .7 + .5 * n + .2 * q.y; }
  else if (vB < 4.5) { a = (1. - smoothstep(.0, 1., abs(q.x))) * (1. - smoothstep(.2, 1., abs(q.y))); c = mix(c, vec3(1.), .5 * (1. - smoothstep(0., .5, abs(q.x)))) * 2.6; a *= 1. - vY * vY; }
  else if (vB < 5.5) { vec2 p = abs(q); float s = max(0., 1. - r); a = s * s * s * .5 + (1. - smoothstep(0., .06, p.x * p.y * (1. + 3. * r))) * s * s * .9 + (1.-smoothstep(.1,.22, r)); c *= 1.7; }
  else if (vB < 6.5) { float y = max(abs(q.x + .12 * sin(q.y * 9. + vH * 9.)), abs(q.y + .1 * sin(q.x * 11.))); a = step(y, .82); c *= .75 + .2 * step(.5, fract(q.x * 3.)) + .25 * q.y; }
  else if (vB < 7.5) { float w = r + .12 * sin(atan(q.y, q.x) * 3. + vH * 20.) + .07 * sin(atan(q.y, q.x) * 7. + vH * 50.); a = step(w, .8); c *= .7 + .5 * gr(q * 3. + vH * 9.) + .15 * vS; }
  else if (vB < 8.5) { float k = (1.-smoothstep(.75,.85, r)) * smoothstep(.62, .74, length(q - vec2(.38, .12))); a = k + .22 * pow(max(0., 1. - r), 2.); c *= 1.5; }                             // şifa: küçük hilâl
  else if (vB < 9.5) { float n = gr(vec2(atan(q.y, q.x) * 4., vH * 9.)), g = 1. - vY; a = ((1.-smoothstep(.93,.985, r)) * smoothstep(.72 - .1 * n, .95, r) + .22 * (1. - smoothstep(.2, 1., 1. - r)) * step(r, .96)) * g * g * 1.1; c *= 1.5; }
  else { a = pow(max(0., 1. - r), 2.4) * pow(1. - vY, 1.6) * .85; c *= 1.6; }
  a *= vR.a; if (a < .004) discard; if (u < .5) c = mix(sisR, c, vR.a); gl_FragColor = vec4(c * a, a * (1. - u));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Ortam: [renk1, renk2, düşey hız, rüzgâr, boy, yanıp sönme (Hz), güç, dağınık salınım]
const ORTAM = { hub: [0xffc27a, 0xffe2a8, .08, .1, .055, .35, 1, 1], tuzla: [0xffeef4, 0xd8c8ee, -.28, .55, .035, .9, .6, .5], carsi: [0x6ff0d6, 0xaee9ff, .16, .06, .045, .3, .85, .8], koru: [0xc8f57a, 0x7fe6b0, .1, .05, .065, .28, 1.1, 1.3], gemi: [0xff9d68, 0xe6cfc0, .12, .4, .04, .5, .7, .7], burun: [0xff6a72, 0xffb08a, .5, .7, .045, .8, .9, .6], deniz: [0xbfe6ff, 0xffffff, .03, .3, .035, .4, .45, .6] };
const OV = `attribute vec4 toh; uniform vec3 mer, kay, kutu; uniform vec4 oA; uniform float t, su, yuk; uniform vec3 r1, r2; ${SIS} varying vec4 vR;
void main() { vec3 p = mod(toh.xyz * kutu + kay * (.6 + .8 * toh.w) - mer, kutu) - kutu * .5, k = abs(p) / (kutu * .5); float f = toh.w * 6.283; p += mer; p += vec3(sin(t * .7 + f * 5.), sin(t * .9 + f * 3.) * .5, cos(t * .6 + f * 7.)) * .6 * oA.w;
  vec4 m = viewMatrix * vec4(p, 1.); float d = -m.z, y = .5 + .5 * sin(t * oA.y * 6.283 * (.6 + toh.w) + f * 11.); vR.rgb = mix(r1, r2, fract(toh.w * 5.7)); vR.a = oA.z * mix(.12, 1., y * y) * (1. - smoothstep(.7, 1., max(k.x, max(k.y, k.z)))) * smoothstep(.4, 2., d) * sis(d) * smoothstep(su - .05, su + .3, p.y);
  gl_Position = projectionMatrix * m; gl_PointSize = clamp(oA.x * (.6 + .9 * fract(toh.w * 13.)) * yuk * projectionMatrix[1][1] / max(d, .3) * 2.2, 1.5, 48.); if (vR.a < .01) gl_Position = vec4(3., 3., 3., 1.); }`;
const OF = `varying vec4 vR; void main() { float r = length(gl_PointCoord - .5) * 2., a = pow(max(0., 1. - r), 2.) * .55 + (1.-smoothstep(.2,.36, r)); a *= vR.a; if (a < .004) discard; gl_FragColor = vec4(vR.rgb * a * 1.5, 0.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const IV = `attribute vec3 teg; attribute vec4 rk; attribute vec2 yan; ${SIS} varying vec4 vR; varying float vX; void main() { vec4 m = viewMatrix * vec4(position, 1.); vec3 w = cross((viewMatrix * vec4(teg, 0.)).xyz, normalize(m.xyz)); float l = length(w); m.xyz += (l > 1e-4 ? w / l : vec3(0.)) * yan.x * yan.y; vX = yan.x; vR = rk; vR.a *= sis(length(m.xyz)); gl_Position = projectionMatrix * m; }`;
const IF = `varying vec4 vR; varying float vX; void main() { float k = 1. - abs(vX), a = vR.a * (k * k * .6 + smoothstep(.65, .95, k) * .7); gl_FragColor = vec4(mix(vR.rgb, vec3(1.), smoothstep(.6, 1., k) * .5 * vR.a) * a * 1.5, 0.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const KAR = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true };

export function kur(G) {
  const COK = G.telefon ? 900 : 2000, sis = { sisR: { value: new THREE.Color(0x24365a) }, sisY: { value: .011 } }, rnd = (a, b) => a + (b - a) * Math.random(), renkler = new Map(), tmp = new THREE.Vector3();
  const rk = r => { let c = renkler.get(r); if (!c) renkler.set(r, c = new THREE.Color(r)); return c; };
  // --- patlama havuzu
  const veri = new Float32Array(COK * ADIM), tampon = new THREE.InstancedInterleavedBuffer(veri, ADIM, 1); tampon.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < COK; i++) { veri[i * ADIM + 3] = -99; veri[i * ADIM + 7] = 1; veri[i * ADIM + 11] = 1; }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const ad in SUTUN) g.setAttribute({ pos: 'iPos', vel: 'iVel', par: 'iPar', renk: 'iRenk', ek: 'iEk' }[ad], new THREE.InterleavedBufferAttribute(tampon, SUTUN[ad][0], SUTUN[ad][1])); g.instanceCount = COK;
  const P = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: G.uniform.t, ...sis }, vertexShader: PV, fragmentShader: PF, side: THREE.DoubleSide, ...KAR })); P.frustumCulled = false; P.renderOrder = 6; P.visible = false; P.name = 'efekt-parca'; G.sahne.add(P);
  let bas = 0, kirliA = -1, kirliN = 0, sonOlum = -1;
  function dogur(b, x, y, z, vx, vy, vz, omur, boy, tohum, yer, surt, r, isima, zemin, gec = 0) { const o = bas * ADIM; if (kirliN === 0) kirliA = bas; kirliN = Math.min(COK, kirliN + 1); bas = (bas + 1) % COK; const t0 = G.t + gec;
    veri[o] = x; veri[o + 1] = y; veri[o + 2] = z; veri[o + 3] = t0; veri[o + 4] = vx; veri[o + 5] = vy; veri[o + 6] = vz; veri[o + 7] = omur; veri[o + 8] = boy; veri[o + 9] = tohum; veri[o + 10] = yer; veri[o + 11] = Math.max(.05, surt); veri[o + 12] = r.r; veri[o + 13] = r.g; veri[o + 14] = r.b; veri[o + 15] = b; veri[o + 16] = zemin; veri[o + 17] = isima; sonOlum = Math.max(sonOlum, t0 + omur); }
  function yukle() { if (!kirliN) return; tampon.clearUpdateRanges(); const son = kirliA + kirliN; if (son <= COK) tampon.addUpdateRange(kirliA * ADIM, kirliN * ADIM); else { tampon.addUpdateRange(kirliA * ADIM, (COK - kirliA) * ADIM); tampon.addUpdateRange(0, (son - COK) * ADIM); } tampon.needsUpdate = true; kirliN = 0; }
  const sonPat = {};
  function patlat(pos, tur, o = {}) { const L = TUR[tur] || TUR.toz; if (!pos) return; const s = sonPat[tur] ||= { t: -9, x: 0, y: 0, z: 0 }; if (G.t - s.t < .04 && Math.abs(s.x - pos.x) + Math.abs(s.y - pos.y) + Math.abs(s.z - pos.z) < .5) return; s.t = G.t; s.x = pos.x; s.y = pos.y; s.z = pos.z;   // aynı kareye düşen çift çağrı yutulur
    const guc = o.guc ?? 1, az = (G.telefon ? .7 : 1) * [.55, .8, 1][G.grafik?.kalite ?? 2], zm = zeminAl(pos), hizK = Math.sqrt(guc), yn = o.yon;
    for (const l of L) { const n = l.n === 1 ? 1 : Math.max(2, Math.round(l.n * guc * az)); for (let i = 0; i < n; i++) { const a = l.n === 1 ? 0 : (i + Math.random()) / n * 6.283, h = Math.sqrt(Math.random()) * .8 + .2, y = l.yat ? .1 + Math.random() * .4 : (Math.random() ** .7) * 1.15 - .15, c = rk(o.renk && l.p > .5 ? o.renk : l.c[Math.random() * l.c.length | 0]), rr = l.r * Math.random();
      dogur(l.b, pos.x + Math.cos(a) * rr, pos.y + (l.r ? rnd(-.5, .5) * l.r : l.b === 9 ? .06 : 0), pos.z + Math.sin(a) * rr, (Math.cos(a) * l.v[0] * h + (yn ? yn.x * 3 : 0)) * hizK, (l.v[1] * y + (yn ? (yn.y || 0) * 2 : 0)) * hizK, (Math.sin(a) * l.v[0] * h + (yn ? yn.z * 3 : 0)) * hizK, rnd(...l.o), rnd(...l.s) * (l.n === 1 ? hizK : 1), Math.random(), l.g, l.k, c, l.p, zm); } } }
  function zeminAl(p) { let y = -50; try { y = G.fizik.zemin(p.x, p.z, p.y + .3).y; } catch { } return Number.isFinite(y) ? Math.min(y, p.y) : p.y - 3; }
  function halka(pos, renk = 0xffffff, r = 2) { const c = rk(renk); dogur(9, pos.x, pos.y + .07, pos.z, 0, 0, 0, .35 + r * .07, r, Math.random(), 0, 1, c, .85, 0); if (r > 1.5) dogur(9, pos.x, pos.y + .1, pos.z, 0, 0, 0, .4 + r * .08, r * .62, Math.random(), 0, 1, c, .85, 0, .09); }

  // --- ortam zerrecikleri (oyuncunun çevresinde sarmalanan kutu)
  const on = G.telefon ? 110 : 220, og = new THREE.BufferGeometry(), ot = new Float32Array(on * 4).map(() => Math.random()); og.setAttribute('position', new THREE.BufferAttribute(new Float32Array(on * 3), 3)); og.setAttribute('toh', new THREE.BufferAttribute(ot, 4));
  const OU = { t: G.uniform.t, su: G.uniform.su, mer: { value: new THREE.Vector3() }, kay: { value: new THREE.Vector3() }, kutu: { value: new THREE.Vector3(30, 11, 30) }, oA: { value: new THREE.Vector4(.05, .3, 0, 1) }, yuk: { value: 540 }, r1: { value: new THREE.Color(0xffc27a) }, r2: { value: new THREE.Color(0xffe2a8) }, ...sis };
  const O = new THREE.Points(og, new THREE.ShaderMaterial({ uniforms: OU, vertexShader: OV, fragmentShader: OF, ...KAR })); O.frustumCulled = false; O.renderOrder = 5; O.name = 'efekt-ortam'; G.sahne.add(O); let dus = .1, ruz = .1;

  // --- şerit izler (tek geometri, sekiz yuva)
  const YUVA = 8, B = 20, vn = YUVA * B * 2, ig = new THREE.BufferGeometry(), ip = new Float32Array(vn * 3), it = new Float32Array(vn * 3), ir = new Float32Array(vn * 4), iy = new Float32Array(vn * 2), ix = []; for (let y = 0; y < YUVA; y++) for (let i = 0; i < B - 1; i++) { const a = (y * B + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  for (const [ad, d, n] of [['position', ip, 3], ['teg', it, 3], ['rk', ir, 4], ['yan', iy, 2]]) ig.setAttribute(ad, new THREE.BufferAttribute(d, n).setUsage(THREE.DynamicDrawUsage)); ig.setIndex(ix);
  const I = new THREE.Mesh(ig, new THREE.ShaderMaterial({ uniforms: sis, vertexShader: IV, fragmentShader: IF, side: THREE.DoubleSide, ...KAR })); I.frustumCulled = false; I.renderOrder = 6; I.visible = false; I.name = 'efekt-iz'; G.sahne.add(I);
  const yuva = Array.from({ length: YUVA }, () => ({ o: null, n: 0, sil: true, sol: 0, guc: 1, en: .1, boy: .35, renk: new THREE.Color(), nok: new Float32Array(B * 4), no: 0 }));
  function iz(o, renk = 0xffffff, { en = .13, boy = .38 } = {}) { let y = yuva.find(y => !y.o) || yuva.reduce((a, b) => a.no < b.no ? a : b); y.o = o; y.n = 0; y.sil = false; y.sol = 1; y.en = en; y.boy = boy; y.renk.set(renk); const no = y.no = ++izNo; return { get guc() { return y.no === no ? y.guc : 0; }, set guc(v) { if (y.no === no) y.guc = v; }, sil() { if (y.no === no) y.sil = true; } }; }
  let izNo = 0;
  function izGuncelle(dt) { let var_ = false; for (let k = 0; k < YUVA; k++) { const y = yuva[k], T = y.nok; if (!y.o) continue; var_ = true; if (y.sil && (y.sol -= dt * 3.5) <= 0) { y.o = null; y.guc = 1; }
      if (!y.sil) { y.o.getWorldPosition(tmp); const uz = y.n ? Math.hypot(tmp.x - T[0], tmp.y - T[1], tmp.z - T[2]) : 9; if (y.n && uz > 7) y.n = 0; if (y.n < 2 || Math.hypot(tmp.x - T[4], tmp.y - T[5], tmp.z - T[6]) > .16 || G.t - T[7] > .05) { T.copyWithin(4, 0, (B - 1) * 4); y.n = Math.min(B, y.n + 1); } T[0] = tmp.x; T[1] = tmp.y; T[2] = tmp.z; T[3] = G.t; }
      for (let i = 0; i < B; i++) { const j = Math.min(i, Math.max(0, y.n - 1)) * 4, a = Math.max(0, i - 1), b = Math.min(y.n - 1, i + 1), ja = Math.min(a, Math.max(0, y.n - 1)) * 4, jb = Math.max(0, b) * 4, s = y.o && i < y.n ? Math.max(0, 1 - (G.t - T[j + 3]) / y.boy) * y.sol * y.guc * (1 - i / B) : 0;
        for (let e = 0; e < 2; e++) { const v = (k * B + i) * 2 + e; ip[v * 3] = T[j]; ip[v * 3 + 1] = T[j + 1]; ip[v * 3 + 2] = T[j + 2]; it[v * 3] = T[ja] - T[jb]; it[v * 3 + 1] = T[ja + 1] - T[jb + 1]; it[v * 3 + 2] = T[ja + 2] - T[jb + 2]; ir[v * 4] = y.renk.r; ir[v * 4 + 1] = y.renk.g; ir[v * 4 + 2] = y.renk.b; ir[v * 4 + 3] = s; iy[v * 2] = e * 2 - 1; iy[v * 2 + 1] = y.en * (.25 + .75 * s); } } }
    if (var_) for (const ad of ['position', 'teg', 'rk', 'yan']) ig.attributes[ad].needsUpdate = true; I.visible = var_; }

  // --- olaylar: yalnızca başka modülün patlatmadıkları
  const V = new THREE.Vector3(); let sonCan = null;
  const ayak = () => V.copy(G.oyuncu.pos).setY(G.oyuncu.pos.y + .08), kuru = () => !G.oyuncu.suda && G.oyuncu.pos.y > G.gelgit.seviye - .15;
  const zeminRengi = { kum: 0xdcc8a4, tuz: 0xf3e6ee, tas: 0xa9adb8, ahsap: 0xb99a78, metal: 0xa58a7c, ot: 0x9dbb86, islak: 0x8aa3a8 };
  function toz(n, hiz, boy, tur) { const p = ayak(), c = rk(zeminRengi[tur] || 0xcbb696); if (!kuru()) { patlat(p, 'su', { guc: .5 }); return; } for (let i = 0; i < n; i++) { const a = (i + Math.random() * .6) / n * 6.283; dogur(3, p.x + Math.cos(a) * .2, p.y + .1, p.z + Math.sin(a) * .2, Math.cos(a) * hiz * rnd(.7, 1.2), rnd(.1, .6), Math.sin(a) * hiz * rnd(.7, 1.2), rnd(.35, .75), boy * rnd(.7, 1.2), Math.random(), -.2, 3.4, c, 0, p.y); } }
  G.on('inis', e => { const h = e?.hiz || 0; if (h > 9) { halka(ayak(), 0xe8dcc6, 1.5); toz(5, 2.6, .5, e?.tur); } else if (h > 3) toz(Math.round(4 + h * .7), .9 + h * .16, .24 + h * .02, e?.tur); });
  G.on('zipla', e => { if (e?.cift) { const p = ayak(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; dogur(5, p.x + Math.cos(a) * .3, p.y, p.z + Math.sin(a) * .3, Math.cos(a) * 1.6, -1, Math.sin(a) * 1.6, rnd(.4, .7), rnd(.07, .13), Math.random(), 0, 3, rk(0xbfe8ff), 1, -50); } } else toz(5, 1, .22, G.oyuncu.zeminTur); });
  G.on('saglik', e => { const c = e?.can ?? G.durum.can; if (sonCan !== null && c > sonCan && G.oynuyor) patlat(V.copy(G.oyuncu.pos).setY(G.oyuncu.pos.y + .5), 'sifa', { guc: .8 }); sonCan = c; }); G.on('basla', () => { sonCan = G.durum.can; });
  G.on('can', e => { if (e?.uzak?.uzakta) return; const p = G.oyuncu.pos, B = G.bolgeBul(p.x, p.z), r = G.VERI.BOLGE[B]?.renk ?? 0xffe2a8, c = rk(r); halka(p, r, 9); for (let i = 0; i < 70; i++) { const a = Math.random() * 6.283, d = 1.5 + Math.random() * 12; dogur(5, p.x + Math.cos(a) * d, p.y + rnd(-.5, 1), p.z + Math.sin(a) * d, 0, rnd(.8, 2.4), 0, rnd(1.6, 3.4), rnd(.1, .24), Math.random(), -.2, .4, i & 1 ? c : rk(0xfff2d0), 1, -50, d * .06); } });   // çan: dalga oyuncudan dışa doğru ışık kaldırır

  const api = {
    patlat, halka, iz, turler: Object.keys(TUR),
    guncelle(dt) {
      yukle(); P.visible = G.t <= sonOlum; izGuncelle(dt);
      const f = G.sahne.fog; if (f) { sis.sisR.value.copy(f.color); sis.sisY.value = f.density ?? .011; }
      const p = G.kam.position, A = ORTAM[G.bolgeBul(p.x, p.z)] || ORTAM.deniz, k = Math.min(1, dt * .8); OU.r1.value.lerp(rk(A[0]), k); OU.r2.value.lerp(rk(A[1]), k); dus += (A[2] - dus) * k; ruz += (A[3] - ruz) * k; const a = OU.oA.value; a.x += (A[4] - a.x) * k; a.y = A[5]; a.z += (A[6] - a.z) * k; a.w += (A[7] - a.w) * k;
      const K = OU.kay.value; K.y += dus * dt; K.x += ruz * dt; K.z += ruz * .4 * dt; for (const e of ['x', 'y', 'z']) if (K[e] > 3e3) K[e] = 0; G.kam.getWorldDirection(V); OU.mer.value.set(p.x + V.x * 11, p.y + V.y * 5, p.z + V.z * 11); OU.yuk.value = G.grafik.uniform?.boy.value.y || innerHeight;
    },
  };
  return api;
}
