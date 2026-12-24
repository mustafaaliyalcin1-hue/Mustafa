// AYÇEKEN · arazi: parçalı yükseklik meshi (fizikle aynı köşegen, dikişsiz seyrek kademeler) + bölgeye göre karışan malzeme. Doğa öğeleri arazi-doga.js'te.
// API: G.arazi.kiyiMalzeme(mat) → verilen MeshStandardMaterial'a gelgit izi, ıslaklık ve kostik ekler; .dolu(x,z) → yapı var mı; .patika(x,z) → en yakın kum seti eksenine uzaklık
import * as THREE from '../vendor/three/three.module.min.js';
import { DUNYA, BOLGE } from './veri.js';
import { IZGARA, N, V, SETLER, gurultu, yukseklik } from './zemin.js';
import { dokular, KIYI } from './arazi-doku.js';
import { doga } from './arazi-doga.js';
const P = 40, PS = N / P, W = P + 1, Y = DUNYA.yari, H = DUNYA.hucre;
const yum = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function patika(x, z) { const k = Math.sin(x * .05 + z * .07) * 3; x += k; z -= k; let en = 1e9; for (const [a, b] of SETLER) { const A = BOLGE[a], B = BOLGE[b], dx = B.x - A.x, dz = B.z - A.z, t = Math.min(1, Math.max(0, ((x - A.x) * dx + (z - A.z) * dz) / (dx * dx + dz * dz))); en = Math.min(en, Math.hypot(x - A.x - dx * t, z - A.z - dz * t)); } return en; }
// Kademe dizini: adım s. Kenar hücreleri merkezden yelpaze, dış kenarda bütün noktaları kullanır → komşu parçayla boşluk olmaz.
function dizin(s) { const o = [], id = (i, j) => j * W + i, n = P / s;
  for (let J = 0; J < n; J++) for (let I = 0; I < n; I++) { const i = I * s, j = J * s; if (s === 1 || (I > 0 && J > 0 && I < n - 1 && J < n - 1)) { const a = id(i, j), b = id(i + s, j), c = id(i, j + s), d = id(i + s, j + s); o.push(a, c, b, b, c, d); continue; }
    const hal = [], adim = (x, z, ex, ez, dis) => { for (let k = 0; k < s; k += dis ? 1 : s) hal.push(id(x + ex * k, z + ez * k)); };
    adim(i, j, 0, 1, I === 0); adim(i, j + s, 1, 0, J === n - 1); adim(i + s, j + s, 0, -1, I === n - 1); adim(i + s, j, -1, 0, J === 0);
    const m = id(i + s / 2, j + s / 2); for (let k = 0; k < hal.length; k++) o.push(m, hal[k], hal[(k + 1) % hal.length]); }
  return new THREE.BufferAttribute(new Uint16Array(o), 1); }
export function kur(G) {
  const T = dokular(G), D = { uSu: G.uniform.su, uT: G.uniform.t, uIslak: { value: .3 }, ...T };
  const temasV = new Uint8Array(V * V), temas = new THREE.DataTexture(temasV, V, V, THREE.RedFormat); temas.unpackAlignment = 1; temas.magFilter = temas.minFilter = THREE.LinearFilter; temas.needsUpdate = true;
  // --- malzeme
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }); mat.defines = { ...mat.defines, KALITE: G.grafik?.kalite ?? 2 };
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, D, { tTemas: { value: temas } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aB, aC; varying vec4 vB, vC; varying vec3 vWP, vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = aB; vC = aC; vWP = position; vWN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vB, vC; varying vec3 vWP, vWN; uniform sampler2D tTemas;' + KIYI)
      .replace('#include <color_fragment>', /* glsl */`
        vec3 aN = normalize(vWN), aP = vWP, aIsima; float aPuruz = .95, uzk = distance(cameraPosition, aP), yk = (1. - smoothstep(14., 55., uzk));
        vec4 m1 = texture2D(tVeri, aP.xz * .0113), m2 = texture2D(tVeri, aP.xz * .047 + .37), d1 = texture2D(tVeri, aP.xz * .21); float g1 = m1.r - .5, g2 = m2.r - .5, g3 = d1.r - .5, y = aP.y + g2 * 1.6 + g1 * 1.4;
        float egim = 1. - aN.y, tuz = vB.x, koru = vB.y, carsi = vB.z, gemi = vB.w, burun = vC.x, hub = vC.y, set = vC.z;
        // kum: kuru sıcak → derinde deniz yeşili
        vec3 kum = mix(vec3(.60, .435, .275), vec3(.70, .545, .37), smoothstep(-.25, .25, g2 + g3 * .5)); kum = mix(kum, vec3(.44, .355, .27), (1. - smoothstep(-2.5, 1.2, y)) * .6); kum = mix(kum, vec3(.155, .225, .225), (1. - smoothstep(-8.5, -3.4, y)) * .85);
        kum = mix(kum, vec3(.36, .175, .10), gemi * smoothstep(-.3, .25, g2 + g1) * .7); kum = mix(kum, vec3(.15, .30, .275), carsi * .55); kum = mix(kum, vec3(.165, .155, .195), burun * .8); kum = mix(kum, vec3(.21, .245, .13), koru * .6);
        kum *= .90 + g3 * .55 + (texture2D(tVeri, aP.xz * .83).r - .5) * .35 * yk;
        // dalga izleri: kum ve deniz dibinde yön değiştiren oluklar
        float yon = g1 * 3.2 + .5; vec2 dy = vec2(cos(yon), sin(yon)); float faz = dot(aP.xz, dy) * 7.4 + g2 * 9. + g3 * 2.2, oluk = sin(faz), dvar = (1. - smoothstep(-.6, 2.2, y)) * smoothstep(-.08, .16, g2 + g1 * .5) * (1.-smoothstep(.08,.25, egim)) * (1. - smoothstep(16., 48., uzk)) * (1. - tuz * .8);
        kum *= 1. + oluk * .08 * dvar;
        vec2 nA = texture2D(tNorA, aP.xz * .42).rg * 2. - 1.; vec3 dn = vec3(nA.x, 0., nA.y) * .30 * yk; dn.xz -= dy * cos(faz) * .20 * dvar;
        // çakıl
        float cv = smoothstep(.02, .2, g2 * 1.1 + g3 * .35 + egim * .5 + burun * .12 + carsi * .1 - set * .10 - .02) * (1.-smoothstep(2.5,5.2, y)) * (1. - tuz); vec2 cu = aP.xz * .29; float ch = texture2D(tVeri, cu).b; vec4 nB = texture2D(tNorB, cu) * 2. - 1.;
        float ck = cv * smoothstep(.10, .32, ch); vec3 cak = mix(vec3(.20, .205, .26), vec3(.47, .42, .38), fract(ch * .4 + m2.b * 3.1 + g3)) * (.45 + ch * .75); vec3 c = mix(kum * (1. - cv * .35 * (1.-smoothstep(.05,.3, ch))), cak, ck); dn = mix(dn, vec3(nB.x, 0., nB.y) * .85, ck * (1. - smoothstep(25., 70., uzk))); aPuruz = mix(aPuruz, .72, ck);
        // yosun / çayır
        float cy = smoothstep(3.6, 5.2, y) * max(hub, .55 * (1. - burun) * (1. - tuz)) + koru * smoothstep(-5.5, -2.5, y) * (.55 + g2 * 1.6) + hub * smoothstep(1.2, 3.8, y) * smoothstep(-.02, .16, g2 + g3 * .4) * .8; cy = clamp(cy, 0., 1.) * (1.-smoothstep(.20,.42, egim + g3 * .15)); cy = smoothstep(.28, .62, cy + g3 * .55);
        vec3 cim = mix(vec3(.052, .110, .058), vec3(.170, .225, .070), smoothstep(-.3, .35, g2 + g3 * .9)); cim = mix(cim, vec3(.235, .235, .085), smoothstep(.05, .3, g1 + g2 * .4) * .6); cim *= .75 + texture2D(tVeri, aP.xz * .71).r * .75 * mix(.6, 1., yk); c = mix(c, cim, cy); dn = mix(dn, dn * 1.5 + vec3(nA.y, 0., nA.x) * .3 * yk, cy); aPuruz = mix(aPuruz, 1., cy);
        // kaya (dik yerler, burun)
        float kv = smoothstep(.17, .36, egim + g3 * .22 + g2 * .16 + burun * .10); 
        { vec2 ag = abs(aN.xz); ag = ag / (ag.x + ag.y + 1e-3) * smoothstep(.12, .4, egim); vec2 k1 = texture2D(tNorA, aP.xz * .17).ba * 2. - 1.; vec3 kn = vec3(k1.x, 0., k1.y) * (1. - ag.x - ag.y); float kh = d1.r * (1. - ag.x - ag.y);
          #if KALITE > 0
          if (kv > .01 && egim > .1) { vec2 a1 = texture2D(tNorA, aP.zy * .17).ba * 2. - 1., a2 = texture2D(tNorA, aP.xy * .17).ba * 2. - 1.; kn += vec3(0., a1.y, a1.x) * ag.x + vec3(a2.x, a2.y, 0.) * ag.y; kh += texture2D(tVeri, aP.zy * .21).r * ag.x + texture2D(tVeri, aP.xy * .21).r * ag.y; }
          #endif
          float tab = sin(aP.y * 3.1 + g2 * 9. + g1 * 12.); vec3 ky = mix(vec3(.135, .145, .215), vec3(.36, .325, .335), clamp(kh * 1.25 - .15 + aN.y * .25 + tab * .10, 0., 1.)); ky = mix(ky, ky * vec3(.62, .58, .72), burun); ky = mix(ky, ky * vec3(1.35, .95, .75), gemi * .6); ky = mix(ky, ky * vec3(1.6, 1.42, 1.5) + .05, tuz);
          c = mix(c, ky, kv); dn = mix(dn, kn * .95, kv); aPuruz = mix(aPuruz, .82, kv); }
        // tuz kabuğu: çokgen çatlaklar, pembe su izleri
        float tv = tuz * smoothstep(-2.9, -1.0, y + g3 * 2.) * (1.-smoothstep(.22,.5, egim)); if (tv > .003) { vec2 tu = aP.xz * .085 + g3 * .02; float ct = texture2D(tVeri, tu).g, ct2 = texture2D(tVeri, tu * 3.1).g; vec4 nt = texture2D(tNorB, tu) * 2. - 1.;
          vec3 tz = mix(vec3(.80, .56, .62), vec3(.86, .80, .83), smoothstep(-.2, .22, g2 + g3 * .6)); tz = mix(tz, vec3(.70, .34, .42), smoothstep(.06, .3, -g1 - g2 * .5) * .6); tz *= .86 + g3 * .4; tz = mix(vec3(.93, .87, .88), tz, smoothstep(.2, .95, ct)); tz *= mix(.86, 1., ct2);
          c = mix(c, tz, tv); dn = mix(dn, vec3(-nt.z, 0., -nt.w) * .7 + dn * .3, tv * (1. - smoothstep(30., 90., uzk))); aPuruz = mix(aPuruz, .48 + g3 * .3, tv); }
        vec3 pN = normalize(aN + dn); c = kiyi(c, aP, pN, aPuruz, max(kv, ck * .5), (1. - tv) * (1. - set * .35), aIsima);
        float tem = texture2D(tTemas, (aP.xz + ${Y.toFixed(1)}) / ${(H * V).toFixed(2)} + ${(.5 / V).toFixed(6)}).r, ort = vC.w * 1.25 * (1. - tem * .55); c *= ort; aIsima *= ort;
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(aPuruz, .08, 1.);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(pN, 0.)).xyz);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += aIsima;'); };
  // Başka malzemelere kıyı etkisi (bkz. başlık). kaya: 0..1 taş sayılma oranı; doku: kaya kabartması
  function kiyiMalzeme(m, { kaya = 1, doku = 1, vertex, bas = '' } = {}) { const eski = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { eski?.call(m, s, r); Object.assign(s.uniforms, D, m.userData.uniform || {});
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aIsik; varying float vIsik; varying vec3 vWP, vWN;' + bas).replace('#include <begin_vertex>', `#include <begin_vertex>
        ${vertex || ''}
        #ifdef USE_INSTANCING
        vWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz; vWN = mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal;
        #else
        vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = mat3(modelMatrix) * objectNormal;
        #endif
        vIsik = aIsik;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vIsik; varying vec3 vWP, vWN;' + KIYI)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 pN = normalize(vWN) * (gl_FrontFacing ? 1. : -1.), aIsima; float aPuruz = roughness; vec3 kn = vec3(0.);
          ${doku ? `{ vec3 ag = pN * pN; vec2 k1 = texture2D(tNorA, vWP.xz * .23).ba * 2. - 1., a1 = texture2D(tNorA, vWP.zy * .23).ba * 2. - 1., a2 = texture2D(tNorA, vWP.xy * .23).ba * 2. - 1.; kn = vec3(k1.x, 0., k1.y) * ag.y + vec3(0., a1.y, a1.x) * ag.x + vec3(a2.x, a2.y, 0.) * ag.z; float kh = texture2D(tVeri, vWP.xz * .31).r * ag.y + texture2D(tVeri, vWP.zy * .31).r * ag.x + texture2D(tVeri, vWP.xy * .31).r * ag.z; diffuseColor.rgb *= mix(1., .45 + kh * 1.1, ${(+doku).toFixed(2)}); float kt = texture2D(tVeri, vec2(vWP.y * .13 + kh * .05, (vWP.x + vWP.z) * .011)).r; diffuseColor.rgb *= mix(1., smoothstep(.25, .68, kt) * .75 + .50, ${(+doku).toFixed(2)}); pN = normalize(pN + kn * ${(doku * .9).toFixed(2)}); }` : ''}
          diffuseColor.rgb = mix(kiyi(diffuseColor.rgb, vWP, pN, aPuruz, ${(+kaya).toFixed(2)}, ${(+kaya).toFixed(2)}, aIsima), diffuseColor.rgb, clamp(vIsik, 0., 1.));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(aPuruz, .08, 1.);')
        .replace('#include <normal_fragment_maps>', doku ? 'normal = normalize((viewMatrix * vec4(pN, 0.)).xyz);' : '')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += aIsima * (1. - clamp(vIsik, 0., 1.)) + vColorIsik(vIsik);').replace('void main() {', 'vec3 vColorIsik(float a) {\n#ifdef USE_COLOR\n return vColor.rgb * a;\n#else\n return vec3(0.);\n#endif\n}\nvoid main() {'); };
    m.customProgramCacheKey = () => 'kiyi' + kaya + '_' + doku + (vertex || '').length; return m; }
  // --- köşe verileri
  const hv = (i, j) => IZGARA[Math.min(N, Math.max(0, j)) * V + Math.min(N, Math.max(0, i))], nor = new Float32Array(V * V * 3), aB = new Uint8Array(V * V * 4), aC = new Uint8Array(V * V * 4), sira = ['tuzla', 'koru', 'carsi', 'gemi'];
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const k = j * V + i, x = i * H - Y, z = j * H - Y, h = hv(i, j), nx = hv(i - 1, j) - hv(i + 1, j), nz = hv(i, j - 1) - hv(i, j + 1), l = Math.hypot(nx, 2 * H, nz); nor[k * 3] = nx / l; nor[k * 3 + 1] = 2 * H / l; nor[k * 3 + 2] = nz / l;
    const kay = (gurultu(x * .07 + 40, z * .07) - .5) * 14, w = id => { const B = BOLGE[id]; return 1 - yum(B.r * .88, B.r * 1.22, Math.hypot(x - B.x, z - B.z) + kay); }; for (let n = 0; n < 4; n++) aB[k * 4 + n] = w(sira[n]) * 255;
    aC[k * 4] = w('burun') * 255; aC[k * 4 + 1] = w('hub') * 255; aC[k * 4 + 2] = (1 - yum(3, 8, patika(x, z))) * 255;
    const o1 = (hv(i - 2, j) + hv(i + 2, j) + hv(i, j - 2) + hv(i, j + 2)) / 4 - h, o2 = (hv(i - 6, j) + hv(i + 6, j) + hv(i, j - 6) + hv(i, j + 6)) / 4 - h; aC[k * 4 + 3] = Math.max(.42, Math.min(1, .8 - Math.max(-.4, o1) * .22 - Math.max(-1.2, Math.min(3, o2)) * .07)) * 255; }
  // --- parçalar
  const DZ = [dizin(1), dizin(2), dizin(4)], parca = [], grup = new THREE.Group(); grup.name = 'arazi';
  for (let J = 0; J < PS; J++) for (let I = 0; I < PS; I++) { const p = new Float32Array(W * W * 3), n = new Float32Array(W * W * 3), b = new Uint8Array(W * W * 4), c = new Uint8Array(W * W * 4); let alt = 1e9, ust = -1e9;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const k = j * W + i, q = (J * P + j) * V + I * P + i, h = IZGARA[q]; p[k * 3] = (I * P + i) * H - Y; p[k * 3 + 1] = h; p[k * 3 + 2] = (J * P + j) * H - Y; alt = Math.min(alt, h); ust = Math.max(ust, h); for (let e = 0; e < 3; e++) n[k * 3 + e] = nor[q * 3 + e]; for (let e = 0; e < 4; e++) { b[k * 4 + e] = aB[q * 4 + e]; c[k * 4 + e] = aC[q * 4 + e]; } }
    const at = { position: new THREE.BufferAttribute(p, 3), normal: new THREE.BufferAttribute(n, 3), aB: new THREE.BufferAttribute(b, 4, true), aC: new THREE.BufferAttribute(c, 4, true) }, m0 = new THREE.Vector3((I + .5) * P * H - Y, (alt + ust) / 2, (J + .5) * P * H - Y), yc = P * H / 2, kure = new THREE.Sphere(m0, Math.hypot(yc, yc, (ust - alt) / 2));
    const geo = DZ.map(d => { const g = new THREE.BufferGeometry(); for (const a in at) g.setAttribute(a, at[a]); g.setIndex(d); g.boundingSphere = kure; return g; }), m = new THREE.Mesh(geo[1], mat); m.receiveShadow = true; m.matrixAutoUpdate = false; grup.add(m); parca.push({ m, geo, x: m0.x, z: m0.z, yc, ust, kad: 1 }); }
  // dünya kenarından ufka uzanan düz deniz dibi
  { const R = 760, g = new THREE.BufferGeometry(), a = Y - .5, k = [[-R, -R], [R, -R], [R, R], [-R, R], [-a, -a], [a, -a], [a, a], [-a, a]]; g.setAttribute('position', new THREE.Float32BufferAttribute(k.flatMap(([x, z]) => [x, -16.05, z]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(k.flatMap(() => [0, 1, 0]), 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(new Float32Array(32), 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(k.flatMap(() => [0, 0, 0, .8]), 4)); g.setIndex([0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 3, 6, 7, 3, 7, 0, 0, 7, 4]); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; grup.add(m); }
  G.sahne.add(grup);
  // --- yapıların kapladığı yerler: ot dikilmez, çevresi gölgelenir
  const dol = new Uint8Array(V * V), isaret = (x, z, y) => { const i = Math.round((x + Y) / H), j = Math.round((z + Y) / H); if (i < 0 || j < 0 || i > N || j > N) return; const f = y - IZGARA[j * V + i]; if (f > -.35 && f < 1.3) dol[j * V + i] = 1; };
  function doluTara() { const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), im = new THREE.Matrix4(), kt = new THREE.Box3();
    for (const id in G.bolgeler) { const gr = G.bolgeler[id].grup; gr.updateMatrixWorld(true); gr.traverse(o => { if (!o.isMesh || !o.geometry?.attributes.position || o.material?.transparent) return; const g = o.geometry, p = g.attributes.position, ix = g.index;
      if (o.isInstancedMesh) { if (!g.boundingBox) g.computeBoundingBox(); for (let n = 0; n < o.count; n++) { o.getMatrixAt(n, im); im.premultiply(o.matrixWorld); kt.copy(g.boundingBox).applyMatrix4(im); const Ax = Math.min(12, kt.max.x - kt.min.x), Az = Math.min(12, kt.max.z - kt.min.z); for (let u = 0; u <= Ax; u += .9) for (let v = 0; v <= Az; v += .9) isaret(kt.min.x + u, kt.min.z + v, kt.min.y); } return; }
      const n = ix ? ix.count : p.count; for (let t = 0; t + 2 < n; t += 3) { a.fromBufferAttribute(p, ix ? ix.getX(t) : t).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(p, ix ? ix.getX(t + 1) : t + 1).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(p, ix ? ix.getX(t + 2) : t + 2).applyMatrix4(o.matrixWorld);
        const s = Math.min(24, Math.ceil(Math.sqrt(Math.max(a.distanceToSquared(b), b.distanceToSquared(c), c.distanceToSquared(a))) / 1)); for (let u = 0; u <= s; u++) for (let v = 0; v <= s - u; v++) { const e = u / s, f = v / s, w = 1 - e - f; isaret(a.x * w + b.x * e + c.x * f, a.z * w + b.z * e + c.z * f, a.y * w + b.y * e + c.y * f); } } }); }
    const t = Float32Array.from(dol), u = new Float32Array(V * V); for (let g = 0; g < 2; g++) { for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) { const k = j * V + i; u[k] = (t[k] * 2 + t[k - 1] + t[k + 1] + t[k - V] + t[k + V]) / 6; } t.set(u); } for (let k = 0; k < t.length; k++) temasV[k] = Math.min(1, t[k] * 1.15) * 255; temas.needsUpdate = true; }
  const api = { mat, D, patika, kiyiMalzeme, grup, dolu(x, z) { const i = Math.round((x + Y) / H), j = Math.round((z + Y) / H); return !!dol[Math.max(0, Math.min(N, j)) * V + Math.max(0, Math.min(N, i))]; } };
  let dg = null, kal = G.grafik?.kalite ?? 2; G.on('kalite', n => { kal = n; mat.defines.KALITE = n; mat.needsUpdate = true; dg?.kalite(n); });
  G.on('basla', () => { D.uIslak.value = G.gelgit.seviye + .2; });
  api.hazir = () => { try { doluTara(); } catch (e) { console.error('[arazi] doluluk', e); } dg = doga(G, api, yukseklik); dg.kalite(G.grafik?.kalite ?? kal); api.doga = dg; };
  api.guncelle = (dt, t) => { const s = G.gelgit.seviye, u = D.uIslak; u.value = Math.max(s, Math.min(s + 9, u.value - dt * (u.value - s > .5 ? .22 : .04)));
    const k = G.kam.position, y0 = [34, 48, 72][kal] ?? 48, gor = (G.grafik.gorus || 170) + 20;
    for (const p of parca) { const dx = Math.max(0, Math.abs(k.x - p.x) - p.yc), dz = Math.max(0, Math.abs(k.z - p.z) - p.yc), d = Math.hypot(dx, dz) + Math.max(0, k.y - p.ust) * .6; p.m.visible = d < gor; let n = d < y0 ? 0 : d < y0 * 2.1 ? 1 : 2; if (p.ust < -7) n = Math.min(2, n + 1); if (n !== p.kad) { p.kad = n; p.m.geometry = p.geo[n]; } }
    dg?.guncelle(dt, t); };
  return api;
}
