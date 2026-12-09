// SÖZLEŞME — değiştirmeyin (rampa/models/binalar/SOZLESME.md → "İl simgeleri"):
//   export const TIPLER = [...];  export function build(THREE, tip, o, opt) → { g, boxes, label }
//   o: LMDEF seçenekleri (hepsi isteğe bağlı). opt.lite: telefon (yarı bütçe). opt.doku(ad,rx,ry): hazır PBR malzeme
//   (doku/<ad>_c|_n|_m.jpg). g: THREE.Group, zemin y=0, ayak izi ≤ 52×52 m, yükseklik serbest. boxes: [{x0,x1,z0,z1,h}] yerel.
//   label: tabela yüksekliği. Yalnızca THREE kullanılır; gerçek ışık yok; tek simge ≤ ~40 bin üçgen, ≤ ~40 mesh.
// Doğa ve özel yerler: dağ, göl, mağara, şelale, tarla/teras, Pamukkale, Kapadokya, kanyon, maden, baraj, kaplıca,
// teleferik, höyük, Göbeklitepe, Ahlat. Arazi gürültüyle şekillenen yükseklik alanı; dokular ambientCG (CC0) ve
// üç düzlemli (triplanar) örnekleme, ikinci katman (kar/çim/çakıl) eğim + köşe niteliği `aSn` ile karışır.

export const TIPLER = ['mountain', 'lake', 'cave', 'waterfall', 'field', 'pamukkale', 'cappadocia', 'canyon', 'mine',
  'dam', 'thermal', 'cable', 'mound', 'gobekli', 'ahlat'];

/* ---------------- gürültü ---------------- */
function h3(i, j, k) { let h = (i * 374761393 + j * 668265263 + k * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vn(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), L(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v),
    L(L(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), L(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w);
}
function fbm(x, y, z, o = 4) { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vn(x * f, y * f, z * f); n += a; a *= .5; f *= 2.03; } return s / n; }
function ridge(x, y, z, o = 5) { let s = 0, a = .5, f = 1, n = 0, w = 1; for (let i = 0; i < o; i++) { let v = 1 - Math.abs(vn(x * f, y * f, z * f) * 2 - 1); v *= v; v *= w; w = Math.min(1, v * 2); s += v * a; n += a; a *= .5; f *= 2.1; } return s / n; }
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------------- araç takımı ---------------- */
function kit(THREE, opt) {
  const lite = !!opt.lite, base = {}, cache = {};
  const D = ad => { if (!(ad in base)) { try { base[ad] = opt.doku ? opt.doku(ad, 1, 1) : null; } catch (e) { base[ad] = null; } } return base[ad]; };

  // Üç düzlemli PBR malzeme. p: {tint, vc, b:{ad,sc,tint}, bs (1: düzde, -1: dikte, 0: eğimsiz), ns, metal, side}
  function tri(ad, sc, p = {}) {
    const key = JSON.stringify([ad, sc, p]); if (cache[key]) return cache[key];
    const m0 = D(ad); let m;
    if (m0) m = m0.clone(); else m = new THREE.MeshStandardMaterial({ roughness: .9 });
    if (p.tint != null) m.color.set(p.tint);
    m.vertexColors = !!p.vc; m.metalnessMap = null; m.metalness = p.metal || 0; if (p.side) m.side = p.side;
    if (p.rough != null) m.roughness = p.rough;
    if (m0 && m0.map && m0.normalMap) patch(m, sc, p);
    return (cache[key] = m);
  }
  function patch(m, sc, p) {
    const Bm = p.b ? D(p.b.ad) : null, hasB = !!(Bm && Bm.map);
    const U = { uTS: { value: 1 / sc }, uNS: { value: p.ns == null ? 1 : p.ns } };
    if (hasB) Object.assign(U, { uBC: { value: Bm.map }, uBN: { value: Bm.normalMap }, uBM: { value: Bm.aoMap }, uBS: { value: 1 / (p.b.sc || sc) },
      uBT: { value: new THREE.Color(p.b.tint == null ? 0xffffff : p.b.tint) }, uBSl: { value: p.bs == null ? 1 : p.bs } });
    m.customProgramCacheKey = () => 'sdtri' + (hasB ? 1 : 0);
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vTP; varying vec3 vTN; varying vec3 vVX; varying vec3 vVY; varying vec3 vVZ;${hasB ? ' attribute float aSn; varying float vSn;' : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
{ mat4 im=mat4(1.);
#ifdef USE_INSTANCING
 im=instanceMatrix;
#endif
 vTP=(im*vec4(transformed,1.)).xyz; mat3 m3=mat3(im); vTN=m3*objectNormal;
 vVX=normalMatrix*(m3*vec3(1.,0.,0.)); vVY=normalMatrix*(m3*vec3(0.,1.,0.)); vVZ=normalMatrix*(m3*vec3(0.,0.,1.));${hasB ? ' vSn=aSn;' : ''} }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uTS; uniform float uNS; varying vec3 vTP; varying vec3 vTN; varying vec3 vVX; varying vec3 vVY; varying vec3 vVZ;
${hasB ? 'uniform sampler2D uBC; uniform sampler2D uBN; uniform sampler2D uBM; uniform float uBS; uniform vec3 uBT; uniform float uBSl; varying float vSn;' : ''}
vec3 triW(){ vec3 w=pow(abs(normalize(vTN)),vec3(4.)); return w/(w.x+w.y+w.z+1e-5); }
vec4 triS(sampler2D t,float sc){ vec3 w=triW(); return texture2D(t,vTP.zy*sc)*w.x+texture2D(t,vTP.xz*sc)*w.y+texture2D(t,vTP.xy*sc)*w.z; }
vec3 triN(sampler2D t,float sc,float st){ vec3 wn=normalize(vTN); vec3 w=triW();
 vec3 tx=texture2D(t,vTP.zy*sc).xyz*2.-1.; vec3 ty=texture2D(t,vTP.xz*sc).xyz*2.-1.; vec3 tz=texture2D(t,vTP.xy*sc).xyz*2.-1.;
 tx.xy*=st; ty.xy*=st; tz.xy*=st;
 tx=vec3(tx.xy+wn.zy,abs(tx.z)*wn.x); ty=vec3(ty.xy+wn.xz,abs(ty.z)*wn.y); tz=vec3(tz.xy+wn.xy,abs(tz.z)*wn.z);
 return normalize(tx.zyx*w.x+ty.xzy*w.y+tz.xyz*w.z); }`)
        .replace('#include <map_fragment>', `float sn=0.;
#ifdef USE_MAP
 diffuseColor*=triS(map,uTS);
#endif
${hasB ? `{ float lum=dot(diffuseColor.rgb,vec3(.333)); float sl=normalize(vTN).y;
 float sw = uBSl>0.5 ? smoothstep(.35,.78,sl+(vSn-.5)*.5) : (uBSl< -0.5 ? smoothstep(.8,.45,sl) : 1.);
 sn=smoothstep(.42,.58,vSn+(lum-.18)*.5)*sw; diffuseColor.rgb=mix(diffuseColor.rgb, triS(uBC,uBS).rgb*uBT, sn); }` : ''}`)
        .replace('#include <roughnessmap_fragment>', THREE.ShaderChunk.roughnessmap_fragment.replace(/texture2D\(\s*roughnessMap,\s*vRoughnessMapUv\s*\)/, 'triS(roughnessMap,uTS)')
          + (hasB ? '\nroughnessFactor=mix(roughnessFactor, triS(uBM,uBS).g, sn);' : ''))
        .replace('#include <normal_fragment_maps>', `{ vec3 nl=triN(normalMap,uTS,uNS);${hasB ? ' nl=normalize(mix(nl, triN(uBN,uBS,1.), sn));' : ''} normal=normalize(vVX*nl.x+vVY*nl.y+vVZ*nl.z); }`)
        .replace('#include <aomap_fragment>', THREE.ShaderChunk.aomap_fragment.replace(/texture2D\(\s*aoMap,\s*vAoMapUv\s*\)/, 'triS(aoMap,uTS)'));
    };
  }
  const plain = (c, r = .8, mt = 0, extra = {}) => { const k = 'p' + c + '_' + r + '_' + mt + JSON.stringify(extra); return cache[k] || (cache[k] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: mt }, extra))); };
  const basic = (c, extra = {}) => { const k = 'b' + c + JSON.stringify(extra); return cache[k] || (cache[k] = new THREE.MeshBasicMaterial(Object.assign({ color: c }, extra))); };

  // ---- geometri ----
  function geo(pos, idx, nor, col, sn, uv) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos instanceof Float32Array ? pos : new Float32Array(pos), 3));
    if (nor) g.setAttribute('normal', new THREE.BufferAttribute(nor instanceof Float32Array ? nor : new Float32Array(nor), 3));
    if (col) g.setAttribute('color', new THREE.BufferAttribute(col instanceof Float32Array ? col : new Float32Array(col), 3));
    if (sn) g.setAttribute('aSn', new THREE.BufferAttribute(sn instanceof Float32Array ? sn : new Float32Array(sn), 1));
    if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv instanceof Float32Array ? uv : new Float32Array(uv), 2));
    if (idx) g.setIndex(idx); if (!nor) g.computeVertexNormals(); return g;
  }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SV = new THREE.Vector3();
  // xf(g, x,y,z, ry, s, rx, rz)  s: sayı ya da [sx,sy,sz]
  function xf(g, x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) {
    E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); if (Array.isArray(s)) SV.set(s[0], s[1], s[2]); else SV.set(s, s, s);
    M4.compose(V.set(x, y, z), Q, SV); g.applyMatrix4(M4); return g;
  }
  function merge(list) {
    list = list.filter(Boolean); const hasC = list.some(g => g.attributes.color), hasS = list.some(g => g.attributes.aSn), hasU = list.every(g => g.attributes.uv);
    let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = hasC ? new Float32Array(nv * 3) : null, S = hasS ? new Float32Array(nv) : null, U = hasU ? new Float32Array(nv * 2) : null;
    const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let vo = 0, io = 0;
    for (const g of list) {
      const n = g.attributes.position.count; if (!g.attributes.normal) g.computeVertexNormals();
      P.set(g.attributes.position.array.subarray ? g.attributes.position.array.subarray(0, n * 3) : g.attributes.position.array, vo * 3);
      N.set(g.attributes.normal.array.subarray(0, n * 3), vo * 3);
      if (C) { if (g.attributes.color) C.set(g.attributes.color.array.subarray(0, n * 3), vo * 3); else C.fill(1, vo * 3, (vo + n) * 3); }
      if (S && g.attributes.aSn) S.set(g.attributes.aSn.array.subarray(0, n), vo);
      if (U) U.set(g.attributes.uv.array.subarray(0, n * 2), vo * 2);
      if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) I[io++] = a[i] + vo; } else for (let i = 0; i < n; i++) I[io++] = i + vo;
      vo += n;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    if (C) g.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (S) g.setAttribute('aSn', new THREE.BufferAttribute(S, 1)); if (U) g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
  }
  function paint(g, c) { // tek renk ya da fn(x,y,z,nx,ny,nz)->[r,g,b]
    const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3), col = typeof c === 'function' ? null : new THREE.Color(c);
    for (let i = 0; i < p.count; i++) { let r; if (col) r = [col.r, col.g, col.b]; else r = c(p.getX(i), p.getY(i), p.getZ(i), n ? n.getX(i) : 0, n ? n.getY(i) : 1, n ? n.getZ(i) : 0); a[i * 3] = r[0]; a[i * 3 + 1] = r[1]; a[i * 3 + 2] = r[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  }
  function setSn(g, f) { const p = g.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++)a[i] = typeof f === 'function' ? f(p.getX(i), p.getY(i), p.getZ(i)) : f; g.setAttribute('aSn', new THREE.BufferAttribute(a, 1)); return g; }
  function warp(g, f) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = f(p.getX(i), p.getY(i), p.getZ(i), i); p.setXYZ(i, r[0], r[1], r[2]); } g.computeVertexNormals(); return g; }
  function strip(g) { g.deleteAttribute('uv'); return g; }
  // dizinli ikosfer (birim)
  function ico(det) {
    const t = (1 + Math.sqrt(5)) / 2; let P = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = Math.hypot(...v); return v.map(c => c / l); });
    let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let d = 0; d < det; d++) {
      const mid = {}, NF = []; const m = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (mid[k] != null) return mid[k]; const v = [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2, (P[a][2] + P[b][2]) / 2], l = Math.hypot(...v); P.push(v.map(c => c / l)); return (mid[k] = P.length - 1); };
      for (const [a, b, c] of F) { const ab = m(a, b), bc = m(b, c), ca = m(c, a); NF.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); } F = NF;
    }
    return geo(P.flat(), F.flat());
  }
  // yükseklik alanı: hf(x,z) → y ; p: {cut, ao, col(x,y,z,ny), sn(x,y,z,ny), post(Y,W,H,X,Z)}
  function hfield(SX, SZ, NX, NZ, hf, p = {}) {
    const W = NX + 1, Hn = NZ + 1, n = W * Hn, Y = new Float32Array(n), X = i => -SX / 2 + SX * i / NX, Z = j => -SZ / 2 + SZ * j / NZ;
    for (let j = 0; j < Hn; j++) for (let i = 0; i < W; i++) Y[j * W + i] = hf(X(i), Z(j));
    if (p.post) p.post(Y, W, Hn, X, Z);
    const at = (i, j) => Y[clamp(j, 0, Hn - 1) * W + clamp(i, 0, W - 1)], dx = SX / NX, dz = SZ / NZ, ar = p.aoR || 3, ak = p.ao == null ? .07 : p.ao;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), sn = p.sn ? new Float32Array(n) : null;
    for (let j = 0; j < Hn; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, x = X(i), z = Z(j), y = Y[k];
      let nx = (at(i - 1, j) - at(i + 1, j)) / (2 * dx), nz = (at(i, j - 1) - at(i, j + 1)) / (2 * dz), l = Math.hypot(nx, 1, nz); nx /= l; nz /= l; const ny = 1 / l;
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; nor[k * 3] = nx; nor[k * 3 + 1] = ny; nor[k * 3 + 2] = nz;
      const av = (at(i - ar, j) + at(i + ar, j) + at(i, j - ar) + at(i, j + ar) + at(i - ar, j - ar) + at(i + ar, j + ar) + at(i - ar, j + ar) + at(i + ar, j - ar)) / 8;
      const c = clamp(1 + (y - av) * ak, .5, 1.12), cc = p.col ? p.col(x, y, z, ny) : [1, 1, 1];
      col[k * 3] = c * cc[0]; col[k * 3 + 1] = c * cc[1]; col[k * 3 + 2] = c * cc[2]; if (sn) sn[k] = p.sn(x, y, z, ny);
    }
    const cut = p.cut == null ? -.15 : p.cut, idx = [];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
      if (Math.max(Y[a], Y[c], Y[b]) > cut) idx.push(a, c, b); if (Math.max(Y[b], Y[c], Y[d]) > cut) idx.push(b, c, d);
    }
    const g = geo(pos, n > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : idx, nor, col, sn);
    g.userData.sample = (x, z) => { const fi = clamp((x + SX / 2) / dx, 0, NX), fj = clamp((z + SZ / 2) / dz, 0, NZ), i = Math.min(NX - 1, Math.floor(fi)), j = Math.min(NZ - 1, Math.floor(fj)), u = fi - i, v = fj - j; return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v); };
    return g;
  }
  function mesh(g, m, sh = true) { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; return o; }
  function inst(g, m, list, colFn) { // list: [[x,y,z,ry,s(,sy)]]
    const o = new THREE.InstancedMesh(g, m, Math.max(1, list.length)); const q = new THREE.Object3D(), c = new THREE.Color();
    list.forEach((t, i) => { q.position.set(t[0], t[1], t[2]); q.rotation.set(t[6] || 0, t[3] || 0, t[7] || 0); const s = t[4] || 1; q.scale.set(s, t[5] || s, s); q.updateMatrix(); o.setMatrixAt(i, q.matrix); if (colFn) { colFn(c, i); o.setColorAt(i, c); } });
    o.count = list.length; o.castShadow = true; o.receiveShadow = true; o.computeBoundingSphere(); return o;
  }
  // ---- kodla dokular ----
  let _wn = null;
  function waterNormal() {
    if (_wn) return _wn; const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), im = x.createImageData(S, S);
    const W = [[3, 1, .5, .3], [1, 4, 2.1, .25], [5, -2, 1.3, .18], [-2, 7, 4.2, .12], [9, 3, .7, .08], [4, -9, 2.9, .07], [13, 6, 5.1, .05], [-7, 15, 3.3, .04]];
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      let gx = 0, gy = 0; const u = i / S * Math.PI * 2, v = j / S * Math.PI * 2;
      for (const [a, b, ph, am] of W) { const c = Math.cos(a * u + b * v + ph) * am; gx += c * a; gy += c * b; }
      const l = Math.hypot(gx * .18, gy * .18, 1), k = (j * S + i) * 4; im.data[k] = (-gx * .18 / l * .5 + .5) * 255; im.data[k + 1] = (gy * .18 / l * .5 + .5) * 255; im.data[k + 2] = (1 / l * .5 + .5) * 255; im.data[k + 3] = 255;
    }
    x.putImageData(im, 0, 0); _wn = new THREE.CanvasTexture(cv); _wn.wrapS = _wn.wrapT = THREE.RepeatWrapping; return _wn;
  }
  function water(color = 0x1f4f58, op = .86, spd = [.012, .007], p = {}) {
    const t = waterNormal().clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .06, metalness: .05, transparent: op < 1, opacity: op, normalMap: t, normalScale: new THREE.Vector2(.22, .22), envMapIntensity: 1.3 }, p));
    m.userData.spd = spd; return m;
  }
  function anim(o, m) { const t = m.normalMap || m.map, s = m.userData.spd || [.01, .01]; o.onBeforeRender = () => { const k = performance.now() / 1000; t.offset.set(k * s[0], k * s[1]); if (m.alphaMap && m.alphaMap !== t) m.alphaMap.offset.copy(t.offset); }; return o; }
  function uvPlanar(g, s, ax = 'xz') { const p = g.attributes.position, a = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { a[i * 2] = (ax[0] === 'x' ? p.getX(i) : p.getZ(i)) / s; a[i * 2 + 1] = (ax[1] === 'z' ? p.getZ(i) : p.getY(i)) / s; } g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); return g; }
  function canvasTex(w, h, draw, srgb = true) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
  let _puff = null;
  function puff() { return _puff || (_puff = canvasTex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); })); }
  function steam(g, pts, s0 = 2.5, op = .32, rise = 3) { // yükselen buhar sprite'ları
    const ms = []; pts.forEach((p, i) => { const m = new THREE.SpriteMaterial({ map: puff(), transparent: true, opacity: op, depthWrite: false, color: 0xffffff }); const sp = new THREE.Sprite(m); sp.position.set(p[0], p[1], p[2]); sp.scale.setScalar(s0); sp.userData = { p, ph: i * 1.7 }; g.add(sp); ms.push(sp); });
    if (ms[0]) ms[0].onBeforeRender = () => { const t = performance.now() / 1000; for (const sp of ms) { const f = ((t * .25 + sp.userData.ph) % 1); sp.position.y = sp.userData.p[1] + f * rise; sp.scale.setScalar(s0 * (0.6 + f)); sp.material.opacity = op * Math.sin(f * Math.PI); } };
  }
  // ---- bitki ----
  function conifer(snowy) {
    const R = rng(77), parts = [], NT = lite ? 4 : 6;
    parts.push(paint(strip(new THREE.CylinderGeometry(.1, .2, 2.4, 6, 1, true)).translate(0, 1.2, 0), 0x3e2e22));
    for (let i = 0; i < NT; i++) {
      const f = i / (NT - 1), r = 2.0 - f * 1.55, h = 2.2 - f * .9, y0 = 1.2 + f * 5.2, c = strip(new THREE.ConeGeometry(r, h, 12, 2, true));
      warp(c, (x, y, z) => { const a = Math.atan2(z, x), seg = Math.round(a / (Math.PI / 6)), star = ((seg % 2) + 2) % 2 === 0 ? 1 : .6, bot = y < -h / 2 + .01, k = (bot ? star : 1) * (1 + (vn(a * 2 + i * 3, y, i) - .5) * .35); return [x * k, y + (bot ? -.35 * star - .1 * vn(a * 3, i, 1) : 0), z * k]; });
      c.translate(0, y0 + h / 2, 0);
      paint(c, (x, y, z, nx, ny) => { const v = .7 + R() * .35, t = .8 + .4 * clamp((y - 1) / 7, 0, 1); if (snowy && ny > .3 && R() > .3) return [.92, .95, 1]; return [.09 * v * t, .19 * v * t, .09 * v * t]; }); parts.push(c);
    }
    return merge(parts);
  }
  function broadleaf(seed = 5, col = [.22, .34, .12]) {
    const R = rng(seed), parts = [paint(strip(new THREE.CylinderGeometry(.13, .24, 2.6, 6)).translate(0, 1.3, 0), 0x4b3a2a)];
    for (let i = 0; i < 4; i++) {
      const b = ico(1), s = 1.3 + R() * .7; warp(b, (x, y, z) => { const k = 1 + (vn(x * 2.3 + i * 5, y * 2.3, z * 2.3) - .5) * .6; return [x * k, y * k * .85, z * k]; });
      const a = i * 2.1, rr = i ? 1.1 : 0; xf(b, Math.cos(a) * rr, 3.4 + (i ? R() * .8 : 1), Math.sin(a) * rr, 0, s);
      paint(b, (x, y, z, nx, ny) => { const v = .7 + .35 * clamp(ny * .5 + .5, 0, 1) + (R() - .5) * .15; return [col[0] * v, col[1] * v, col[2] * v]; }); parts.push(b);
    }
    return merge(parts);
  }
  return { THREE, lite, D, tri, plain, basic, geo, xf, merge, paint, setSn, warp, strip, ico, hfield, mesh, inst, water, anim, uvPlanar, canvasTex, puff, steam, conifer, broadleaf };
}

/* ---------------- simgeler ---------------- */
const B = {};

// Dağ: Nemrut (heads: dev taş başlar + tümülüs), Cilo (peaks), Erciyes/Cudi/Ağrı (o.h yükseklik, o.snow kar oranı)
B.mountain = (K, o) => {
  const { THREE } = K, g = new THREE.Group(), h = o.h || 40, snow = o.snow === false ? 0 : (o.snow == null ? .35 : +o.snow);
  const R = 25.6, N = K.lite ? 72 : 128, seed = (h * 13 + (o.peaks ? 5 : 0) + (o.heads ? 9 : 0)) | 0;
  const peaks = [[-4, -4, 1, .5], [7, 1, .84, .42], [-1, 9, .7, .4], [9, -9, .6, .36], [-11, 5, .55, .34], [-9, -12, .45, .3]];
  const aT = .75, tx = -2.5 + Math.cos(aT) * R * .5, tz = -2 + Math.sin(aT) * R * .5; // Nemrut doğu terası
  const cx = o.peaks ? 0 : -2.5, cz = o.peaks ? 0 : -2;
  const sh = o.heads ? null : [Math.cos(seed) * 11, Math.sin(seed) * 9, o.peaks ? 0 : .38];
  let raw = (x, z) => {
    const box = sst(25.8, 23.5, Math.max(Math.abs(x), Math.abs(z))); if (box <= 0) return -1;
    const wx = x + (fbm(x * .05, z * .05, seed) - .5) * 12, wz = z + (fbm(x * .05 + 7, z * .05, seed + 3) - .5) * 12;
    const r = Math.hypot(wx - cx, wz - cz), a = Math.atan2(wz - cz, wx - cx), ca = Math.cos(a), sa = Math.sin(a);
    const edge = R * (0.82 + 0.2 * fbm(ca * 1.3 + 3, sa * 1.3, seed)), rr = r / edge; if (rr >= 1) return -1;
    let prof;
    if (o.peaks) { prof = Math.pow(1 - rr, 1.3) * .38; for (const p of peaks) { const d = Math.hypot(wx - p[0], wz - p[1]) / (R * p[3]); const v = p[2] * Math.pow(Math.max(0, 1 - d), 1.6); prof = Math.max(prof, v * sst(1, .8, rr)); } }
    else if (o.heads) prof = Math.pow(1 - rr, 1.15) * .6;
    else prof = Math.pow(1 - rr, 1.55);
    if (sh && sh[2]) { const d = Math.hypot(wx - sh[0], wz - sh[1]) / 11; const v = sh[2] * Math.pow(Math.max(0, 1 - d), 1.5); prof = prof + v - prof * v * .8; }
    const gul = ridge(ca * 2.6, sa * 2.6, rr * 2.4 + seed * .1), gen = ridge(wx * .065, wz * .065, seed + 5.5), dn = fbm(x * .3, z * .3, seed + 9);
    const mid = Math.min(1, prof * (1.3 - prof) * 3.2);
    let y = prof - (1 - gul) * .17 * mid - (1 - gen) * .1 * mid + (dn - .5) * .05 * mid;
    if (o.heads) { const rt = Math.hypot(x - cx, z - cz) / (R * .36), tm = Math.max(0, 1 - rt); y = Math.max(y, .4 + Math.pow(tm, .85) * .42 - (1 - tm) * .35 + (dn - .5) * .012); }
    return Math.max(-1, y) * sst(1, .9, rr) * box;
  };
  let mx = 0;
  const geo = K.hfield(52, 52, N, N, raw, {
    ao: .09, aoR: 3,
    post: (Y, W, H, X, Z) => {
      for (const v of Y) mx = Math.max(mx, v); const k = h / mx;
      for (let i = 0; i < Y.length; i++) Y[i] = Y[i] > 0 ? Y[i] * k : -.3;
      if (o.heads) { // terası düzle
        const i0 = Math.round((tx + 26) / 52 * (W - 1)), j0 = Math.round((tz + 26) / 52 * (H - 1)), yT = Y[j0 * W + i0];
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const dx = X(i) - tx, dz = Z(j) - tz, u = dx * Math.cos(aT) + dz * Math.sin(aT), v = -dx * Math.sin(aT) + dz * Math.cos(aT), d = Math.hypot(u / 6.5, v / 10); const w = sst(1.15, .75, d), y0 = Y[j * W + i]; Y[j * W + i] = y0 > yT ? lerp(y0, yT, w) : lerp(y0, yT, w * sst(1.15, .95, d)); }
        o._yT = yT;
      }
    },
    col: (x, y, z, ny) => { const t = sst(0, .3, y / h), w = 1 - t; return [1 - .1 * w, 1 - .04 * w, 1 - .18 * w]; },
    sn: o.heads ? (x, y, z, ny) => { const r = Math.hypot(x - cx, z - cz) + (fbm(x * .3, z * .3, 2) - .5) * 3; const d = Math.hypot(x - tx, z - tz); return Math.max(sst(R * .33, R * .27, r), sst(9, 6, d)) * 1.2; }
      : snow > 0 ? (x, y, z, ny) => .5 + (y / h - (1 - snow)) * 3.2 + (fbm(x * .14, y * .14, z * .14 + seed) - .5) * 1.1 : null
  });
  const rockAd = 'd_kaya';
  const tint = o.heads ? 0xe6d6bf : o.c != null ? new THREE.Color(o.c).lerp(new THREE.Color(0xffffff), .55).getHex() : o.peaks ? 0xc4c2be : h >= 45 ? 0xb0aaa4 : 0xd8d0c6;
  const mp = { tint, vc: true };
  if (o.heads) Object.assign(mp, { b: { ad: 'd_moloz', sc: 2.2, tint: 0xd9cfbf }, bs: 0 });
  else if (snow > 0) Object.assign(mp, { b: { ad: 'd_kar', sc: 5, tint: 0xf4f7fb }, bs: 1 });
  g.add(K.mesh(geo, K.tri(rockAd, 7, mp)));
  if (o.heads) {
    const yT = o._yT, R2 = rng(4), parts = [], ux = Math.cos(aT), uz = Math.sin(aT), vx = -uz, vz = ux;
    for (let i = 0; i < 5; i++) { // oturan heykel gövdeleri (başsız) + önde başlar
      const off = (i - 2) * 3.1, bx = tx - ux * 2.6 + vx * off, bz = tz - uz * 2.6 + vz * off;
      parts.push(statueBody(K, R2, bx, yT, bz, aT));
      parts.push(nemrutHead(K, R2, i, tx + ux * 1.6 + vx * (off + (R2() - .5)), yT - .25, tz + uz * 1.6 + vz * (off + (R2() - .5)), aT + (R2() - .5) * .5, i === 3));
    }
    g.add(K.mesh(K.merge(parts), K.tri('d_kalker', 2.2, { tint: 0xeee2cf, vc: true })));
  }
  return { g, boxes: [{ x0: -15, x1: 15, z0: -15, z1: 15, h }], label: h + 4 };
};
function nemrutHead(K, R, i, x, y, z, ry, fallen) {
  const { THREE } = K, hg = K.ico(K.lite ? 2 : 3), beard = i % 2 === 0;
  K.warp(hg, (px, py, pz) => {
    const f = (cx, cy, cz, s) => Math.exp(-((px - cx) ** 2 + (py - cy) ** 2 + (pz - cz) ** 2) / s);
    let X = px * .84, Y = py * 1.02, Z = pz * .76;
    X += .26 * f(1, -.08, 0, .018) + .1 * f(.92, .26, .3, .02) + .1 * f(.92, .26, -.3, .02) - .09 * f(.86, .12, .3, .01) - .09 * f(.86, .12, -.3, .01) + .07 * f(.85, -.5, 0, .03) - .04 * f(.95, -.32, 0, .006);
    if (beard && py < -.2) { const b = sst(-.2, -.75, py) * Math.max(0, px + .3); X += .2 * b; Y -= .3 * b; }
    const n = 1 + (fbm(px * 3 + i, py * 3, pz * 3) - .5) * .1; return [X * n, Y * n, Z * n];
  });
  const tiara = new THREE.LatheGeometry([[.78, .45], [.84, .7], [.76, 1.15], [.58, 1.65], [.36, 2.05], [.14, 2.32], [0.001, 2.4]].map(p => new THREE.Vector2(p[0], p[1])), K.lite ? 12 : 18);
  K.strip(tiara); K.warp(tiara, (px, py, pz) => { const n = 1 + (fbm(px * 2.5, py * 2.5, pz * 2.5 + i) - .5) * .12; return [px * n + Math.pow(Math.max(0, py - .6), 2) * .1, py, pz * n]; });
  const head = K.merge([hg, tiara]); K.xf(head, 0, 0, 0, 0, 1.2); // ~3.6 m
  if (fallen) K.xf(head, 0, 0, 0, 0, 1, 0, .35);
  K.xf(head, x, y + 1.0, z, -ry);
  return K.paint(head, (px, py, pz, nx, ny) => { const v = .82 + .2 * vn(px * 1.3, py * 1.3, pz * 1.3) + .08 * ny; return [v, v * .97, v * .92]; });
}
function statueBody(K, R, x, y, z, ry) {
  const { THREE } = K, rough = g => K.warp(K.strip(g), (px, py, pz) => { const n = (fbm(px * 1.8 + x, py * 1.8, pz * 1.8 + z) - .5) * .18; return [px + n, py + n * .5, pz + n]; });
  const throne = rough(new THREE.BoxGeometry(2.4, 2.2, 2.6, 3, 3, 3)).translate(-.2, 1.1, 0);
  const torso = rough(new THREE.BoxGeometry(1.5, 2.6, 2.0, 3, 4, 3)).translate(.1, 3.4, 0);
  const lap = rough(new THREE.BoxGeometry(1.6, .9, 1.9, 3, 2, 3)).translate(1.2, 2.55, 0);
  const plinth = rough(new THREE.BoxGeometry(3.2, .6, 3.2, 2, 1, 2)).translate(0, -.1, 0);
  const b = K.merge([throne, torso, lap, plinth]); K.xf(b, x, y, z, -ry);
  return K.paint(b, (px, py, pz, nx, ny) => { const v = .78 + .25 * vn(px * .9, py * .9, pz * .9); return [v, v * .96, v * .9]; });
}

// Göl: Abant (çam ormanı, iskele), Yüzen Adalar (islands), Çıldır (ice + sleigh)
B.lake = (K, o) => {
  const { THREE } = K, g = new THREE.Group(), ice = !!o.ice, isl = !!o.islands, seed = ice ? 3 : isl ? 7 : 11;
  const LX = isl ? 19.5 : 18.5, LZ = isl ? 17 : 15, WL = 1.5, N = K.lite ? 64 : 112, R = rng(seed);
  const dsh = (x, z) => { const a = Math.atan2(z, x); return Math.hypot(x / LX, z / LZ) / (1 + .14 * (fbm(Math.cos(a) * 1.4 + seed, Math.sin(a) * 1.4, seed) - .5) * 2); };
  const hill = ice ? 2.6 : isl ? 1.8 : 4.2;
  const hf = (x, z) => {
    const d = dsh(x, z); let y;
    if (d < 1) y = WL - .15 - 1.0 * sst(1, .62, d) - (1 - sst(1, .9, d)) * 0 ;
    else { const e = d - 1; y = WL - .15 + .45 * sst(0, .1, e) + hill * sst(.12, .75, e) * (.45 + fbm(x * .07, z * .07, seed)) + (fbm(x * .35, z * .35, seed + 2) - .5) * .5 * sst(0, .2, e); }
    const q = Math.pow(Math.pow(Math.abs(x) / 25.6, 4) + Math.pow(Math.abs(z) / 25.6, 4), .25) + (fbm(x * .1, z * .1, seed + 4) - .5) * .12;
    const m = sst(1, .8, q); return y * m - .3 * (1 - m);
  };
  const geo = K.hfield(52, 52, N, N, hf, {
    ao: .12, col: (x, y, z) => { const u = sst(WL - .1, WL - 1.1, y); return [1 - .55 * u, 1 - .45 * u, 1 - .4 * u]; },
    sn: (x, y, z) => { const d = dsh(x, z); return ice ? .62 : .1 + sst(1.0, 1.12, d) * 1.1 + (fbm(x * .4, z * .4, 5) - .5) * .4; }
  });
  const gm = ice ? K.tri('d_kar', 5, { vc: true, b: { ad: 'd_kaya', sc: 5 }, bs: -1 }) : K.tri('d_toprak', 4, { vc: true, tint: 0xc9c2b2, b: { ad: 'd_cim', sc: 4, tint: isl ? 0xd8d6a8 : 0xc8d8b0 }, bs: 1 });
  // ikinci katman: çim yukarıda; kıyıda toprak. (ice: kar her yerde, dik yerlerde kaya)
  g.add(K.mesh(geo, gm));
  // su / buz
  const wg = K.uvPlanar(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2).scale(LX * 1.18, 1, LZ * 1.18), 13);
  if (ice) {
    const tex = K.canvasTex(512, 512, (x, w) => {
      x.fillStyle = '#c9dbe4'; x.fillRect(0, 0, w, w); const Rr = rng(9);
      for (let i = 0; i < 260; i++) { const px = Rr() * w, py = Rr() * w, r = 8 + Rr() * 60; const gr = x.createRadialGradient(px, py, 1, px, py, r); gr.addColorStop(0, 'rgba(250,252,255,' + (.35 + Rr() * .4) + ')'); gr.addColorStop(1, 'rgba(250,252,255,0)'); x.fillStyle = gr; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
      x.strokeStyle = 'rgba(90,120,140,.55)'; x.lineWidth = 1.2;
      for (let i = 0; i < 26; i++) { let px = Rr() * w, py = Rr() * w; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 9; k++) { px += (Rr() - .5) * 70; py += (Rr() - .5) * 70; x.lineTo(px, py); } x.stroke(); }
    });
    const im = new THREE.MeshStandardMaterial({ map: tex, roughness: .22, metalness: 0, normalMap: K.water().normalMap, normalScale: new THREE.Vector2(.08, .08) });
    K.uvPlanar(wg, 22); const w = K.mesh(wg, im, false); w.position.y = WL - .02; g.add(w);
    // buz delikleri, çadır, atlı kızak
    const holes = []; for (let i = 0; i < 4; i++) holes.push(new THREE.CircleGeometry(.35, 12).rotateX(-Math.PI / 2).translate(-6 + i * 1.7 + R(), WL + .005, 4 + R() * 2));
    g.add(K.mesh(K.merge(holes.map(K.strip)), K.basic(0x0b1a22), false));
    const tent = K.paint(K.strip(new THREE.ConeGeometry(1.4, 1.8, 6)).translate(-9, WL + .9, 6), 0x7a3b2a);
    g.add(K.mesh(sleighHorse(K, 3, WL, -2, .5), K.plain(0xffffff, .7, 0, { vertexColors: true })));
    g.add(K.mesh(tent, K.plain(0xffffff, .9, 0, { vertexColors: true })));
  } else {
    const wm = K.water(isl ? 0x24463a : 0x1b4650, .9); const w = K.anim(K.mesh(wg, wm, false), wm); w.position.y = WL - .12; g.add(w);
  }
  // ağaçlar
  const trees = [];
  for (let t = 0; t < 600 && trees.length < (K.lite ? 22 : (isl ? 28 : 52)); t++) {
    const x = (R() - .5) * 48, z = (R() - .5) * 48, d = dsh(x, z); if (d < (isl ? 1.35 : 1.22) || Math.max(Math.abs(x), Math.abs(z)) > 23) continue;
    if (trees.some(q => Math.hypot(q[0] - x, q[2] - z) < 2.6)) continue; trees.push([x, geo.userData.sample(x, z) - .2, z, R() * 6.28, .75 + R() * .5]);
  }
  if (isl) g.add(K.inst(K.broadleaf(3, [.24, .33, .13]), K.tri('d_cim', 1.4, { vc: true }), trees, (c, i) => c.setHSL(.22 + R() * .05, .25, .45 + R() * .2)));
  else g.add(K.inst(K.conifer(ice), K.tri('d_cim', 1.2, { vc: true }), trees, (c) => c.setScalar(.8 + R() * .35)));
  if (isl) { // yüzen adalar + sazlık
    const parts = [], reeds = [];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1 + R(), rr = 4 + R() * 8, x = Math.cos(a) * rr * 1.1, z = Math.sin(a) * rr * .85, s = 1.6 + R() * 1.8, b = K.ico(2);
      K.warp(b, (px, py, pz) => { const k = 1 + (vn(px * 2 + i, py * 2, pz * 2) - .5) * .7; return [px * k * s * 1.3, py * .35 + (py > 0 ? (vn(px * 4, pz * 4, i) - .5) * .15 : 0), pz * k * s]; });
      K.xf(b, x, WL - .05, z, R() * 6); parts.push(b);
      for (let k = 0; k < 5; k++) { const aa = R() * 6.28, r2 = R() * s * 1.1; reeds.push([x + Math.cos(aa) * r2, WL + .1, z + Math.sin(aa) * r2, R() * 6.28, .8 + R() * .5]); }
    }
    for (let k = 0; k < 40; k++) { const a = R() * 6.28, x = Math.cos(a) * LX * 1.02, z = Math.sin(a) * LZ * 1.02; reeds.push([x, WL - .1, z, R() * 6.28, .9 + R() * .6]); }
    g.add(K.mesh(K.paint(K.merge(parts), (x, y, z, nx, ny) => ny > .3 ? [.75, .82, .55] : [.45, .38, .28]), K.tri('d_cim', 3, { vc: true })));
    g.add(K.inst(reedClump(K), K.plain(0xffffff, .85, 0, { vertexColors: true, side: THREE.DoubleSide }), reeds));
  } else if (!ice) { // iskele + kayık
    const a = .9, sx = Math.cos(a), sz = Math.sin(a), px = sx * LX * .82, pz = sz * LZ * .82, deck = [], posts = [];
    for (let i = 0; i < 18; i++) { const t = i * .32; deck.push(K.strip(new THREE.BoxGeometry(1.9, .07, .28)).translate(0, WL + .45, -t)); }
    for (let i = 0; i < 4; i++) for (const s of [-.85, .85]) posts.push(K.strip(new THREE.CylinderGeometry(.08, .08, 1.6, 6)).translate(s, WL - .2, -i * 1.8));
    const pier = K.merge([...deck, ...posts]); K.xf(pier, px, 0, pz, Math.PI / 2 - a); g.add(K.mesh(pier, K.tri('d_ahsap', 2, { tint: 0xb9a58c })));
    const boat = K.strip(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)); K.xf(boat, px - sx * 4.2 + 1.5, WL + .12, pz - sz * 4.2, a, [2.0, .45, .65]);
    g.add(K.mesh(boat, K.plain(0x6b3a22, .7)));
  }
  return { g, boxes: [{ x0: -LX * .95, x1: LX * .95, z0: -LZ * .9, z1: LZ * .9, h: 2 }], label: hill + 8 };
};
function reedClump(K) {
  const { THREE } = K, R = rng(2), P = [], C = [];
  for (let i = 0; i < 14; i++) { const a = R() * 6.28, r = R() * .35, h = 1.2 + R() * 1.1, x = Math.cos(a) * r, z = Math.sin(a) * r, lx = Math.cos(a + 1.57) * .04, lz = Math.sin(a + 1.57) * .04, tx = x + Math.cos(a) * .3 * R(), tz = z + Math.sin(a) * .3 * R();
    P.push(x - lx, 0, z - lz, x + lx, 0, z + lz, tx, h, tz); const v = .7 + R() * .3; C.push(.35 * v, .4 * v, .2 * v, .35 * v, .4 * v, .2 * v, .62 * v, .6 * v, .38 * v); }
  return K.geo(P, null, null, C);
}
function sleighHorse(K, x, y, z, ry) {
  const { THREE } = K, P = [], el = (sx, sy, sz, px, py, pz, rz = 0, c = 0x3b2618) => { const s = K.ico(2); K.xf(s, px, py, pz, 0, [sx, sy, sz], 0, rz); return K.paint(s, c); };
  const cyl = (r1, r2, h, px, py, pz, rz = 0, rx = 0, c = 0x3b2618) => { const s = K.strip(new THREE.CylinderGeometry(r1, r2, h, 8)); K.xf(s, px, py, pz, 0, 1, rx, rz); return K.paint(s, c); };
  // at (+x yönüne bakar)
  P.push(el(.95, .45, .38, 0, 1.45, 0), el(.3, .55, .22, .85, 1.9, 0, -.6), el(.36, .17, .16, 1.15, 2.25, 0, -.35), el(.15, .3, .12, -.95, 1.45, 0, .8, 0x1c120b));
  for (const [lx, lz] of [[.6, .2], [.6, -.2], [-.6, .2], [-.6, -.2]]) P.push(cyl(.08, .06, 1.15, lx, .58, lz));
  P.push(cyl(.04, .04, .9, 1.25, 2.4, .07, 0, 0, 0x1c120b));
  // kızak
  const sl = (w, h, d, px, py, pz, c) => K.paint(K.strip(new THREE.BoxGeometry(w, h, d)).translate(px, py, pz), c);
  P.push(sl(1.9, .5, 1.1, -2.6, .75, 0, 0x8a2a1c), sl(.5, .7, 1.1, -3.4, 1.1, 0, 0x8a2a1c), sl(2.4, .06, .06, -2.6, .12, .5, 0x2b2b2b), sl(2.4, .06, .06, -2.6, .12, -.5, 0x2b2b2b));
  for (const s of [-.5, .5]) { P.push(sl(.05, .55, .05, -2, .4, s, 0x2b2b2b), sl(.05, .55, .05, -3.2, .4, s, 0x2b2b2b), cyl(.025, .025, 1.6, -.9, 1.1, s * .8, 1.3, 0, 0x5a4030)); }
  const g = K.merge(P); K.xf(g, x, y, z, ry); return g;
}


/* ---------------- ortak yardımcılar (eklenen tipler) ---------------- */
const NN = K => K.lite ? 64 : 108;
const EF = (x, z) => { const q = Math.pow(Math.pow(Math.abs(x) / 25.8, 6) + Math.pow(Math.abs(z) / 25.8, 6), 1 / 6); return sst(1, .74, q + (fbm(x * .08, z * .08, 9) - .5) * .06); };
// f(x,z) ≥ 0 yükseklik → kenarda yere inen arazi
function land(K, f, p = {}) {
  const N = p.N || NN(K);
  return K.hfield(52, 52, N, N, (x, z) => { const e = EF(x, z); return e <= 0 ? -.4 : Math.max(0, f(x, z)) * e + .05 * e; }, p);
}
// su yüzeyi: f(x,z) → seviye ya da null (yok)
function waterField(K, f, N) {
  N = N || NN(K);
  return K.hfield(52, 52, N, N, (x, z) => { const v = EF(x, z) > .5 ? f(x, z) : null; return v == null ? -1 : v; }, { cut: -.5, ao: 0 });
}
function bx(K, w, h, d, x, y, z, ry = 0, c = null) { const g = K.strip(new K.THREE.BoxGeometry(w, h, d)); K.xf(g, x, y, z, ry); if (c != null) K.paint(g, c); return g; }
function cy(K, r1, r2, h, seg, x, y, z, c = null, rx = 0, rz = 0, ry = 0) { const g = K.strip(new K.THREE.CylinderGeometry(r1, r2, h, seg)); K.xf(g, x, y, z, ry, 1, rx, rz); if (c != null) K.paint(g, c); return g; }
// iki nokta arası çubuk
function rod(K, a, b, r, seg = 5, c = null) {
  const { THREE } = K, d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const g = K.strip(new THREE.CylinderGeometry(r, r, L, seg, 1, true)); g.translate(0, L / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  g.applyQuaternion(q); g.translate(a[0], a[1], a[2]); if (c != null) K.paint(g, c); return g;
}
function rock(K, R, s, x, y, z, c = 0x9a948c) {
  const g = K.ico(1), k = R() * 9; K.warp(g, (px, py, pz) => { const n = .75 + .5 * fbm(px * 1.6 + k, py * 1.6, pz * 1.6); return [px * n, py * n * .7, pz * n]; });
  K.xf(g, x, y, z, R() * 6, s); return K.paint(g, (px, py, pz, nx, ny) => { const v = .8 + .25 * ny * .5 + (R() - .5) * .08; const C = new K.THREE.Color(c); return [C.r * v, C.g * v, C.b * v]; });
}
function treeInst(K, list, seed = 5, col) { return K.inst(K.broadleaf(seed, col), K.plain(0xffffff, .85, 0, { vertexColors: true }), list); }
function pineInst(K, list) { return K.inst(K.conifer(false), K.plain(0xffffff, .85, 0, { vertexColors: true }), list); }
const vcm = (K, r = .8, mt = 0, ex = {}) => K.plain(0xffffff, r, mt, Object.assign({ vertexColors: true }, ex));
// arazi üzerinde rastgele, koşula uyan noktalar
function scatter(R, n, ok, tries = 400) { const P = []; for (let i = 0; i < tries && P.length < n; i++) { const x = (R() - .5) * 46, z = (R() - .5) * 46; if (ok(x, z) && P.every(p => Math.hypot(p[0] - x, p[1] - z) > 2.6)) P.push([x, z]); } return P; }

// Pamukkale: beyaz traverten basamakları, turkuaz havuzlar, üstte Hierapolis sütunları
B.pamukkale = (K, o) => {
  const { THREE } = K, g = new THREE.Group(), ST = 1.3, R = rng(21);
  const base = z => Math.pow(clamp((15 - z) / 39, 0, 1), 1.1) * 15;
  const wid = z => 13 + (15 - z) * .32;
  const inT = (x, z) => sst(wid(z) + 3, wid(z) - 2, Math.abs(x + Math.sin(z * .16) * 3));
  const tt = (x, z) => (base(z) + (fbm(x * .1, z * .1, 3) - .5) * 3.4) / ST;
  const terr = (x, z) => { const t = tt(x, z); if (t <= 0) return 0; const k = Math.floor(t), f = t - k; let y = k + sst(.86, 1, f); if (f < .16) y += .2 * Math.sin(f / .16 * Math.PI); return y * ST; };
  const hill = (x, z) => base(z) + (fbm(x * .07, z * .07, 8) - .5) * 5 * sst(0, 5, base(z));
  const H = (x, z) => lerp(hill(x, z), terr(x, z), inT(x, z));
  const geo = land(K, H, {
    ao: .1, col: (x, y, z) => { const w = inT(x, z), c = .94 + .06 * fbm(x * .5, z * .5, 1); return [c, c * (.98 + .02 * w), c * (.95 + .05 * w)]; },
    sn: (x, y, z) => 1.15 - inT(x, z) * 1.3 + (fbm(x * .3, z * .3, 4) - .5) * .4
  });
  const tm = K.tri('d_travertin', 3.2, { vc: true, tint: 0xfbf8f2, b: { ad: 'd_cim', sc: 4, tint: 0xc9cf9a }, bs: 0 }); tm.color.setRGB(1.55, 1.53, 1.5); g.add(K.mesh(geo, tm));
  // havuzlar
  const wg = waterField(K, (x, z) => { if (inT(x, z) < .7) return null; const t = tt(x, z); if (t < .4) return null; const k = Math.floor(t), f = t - k; return f > .2 && f < .84 ? (k * ST + .16) * EF(x, z) + .05 : null; });
  const wm = K.water(0x63c9d8, .8, [.004, .003], { color: 0x6fd2de, roughness: .05 }); const wmesh = K.mesh(wg, wm, false); K.anim(wmesh, wm); g.add(wmesh);
  // Hierapolis: sütun sırası ve arşitrav
  const parts = [], cols = [];
  for (let i = 0; i < 9; i++) { const x = 9 + i * 1.9, z = -20.5 + Math.sin(i) * .3, y = H(x, z) * EF(x, z); cols.push([x, y, z]); }
  cols.forEach(([x, y, z], i) => {
    const hh = i % 4 === 3 ? 2.2 + R() * 1.2 : 5.2; parts.push(cy(K, .42, .46, hh, 12, x, y + hh / 2, z), bx(K, 1.1, .5, 1.1, x, y + .25, z));
    if (hh > 5) parts.push(bx(K, 1.05, .4, 1.05, x, y + hh + .2, z));
  });
  for (let i = 0; i < 2; i++) { const a = cols[i * 4 + (i ? 0 : 0)], b = cols[i * 4 + 2]; if (a && b) parts.push(bx(K, b[0] - a[0] + 1.1, .7, 1, (a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 5.75, a[2])); }
  for (let i = 0; i < 6; i++) { const x = 6 + R() * 18, z = -23 + R() * 4; parts.push(bx(K, .9 + R(), .5, .6 + R() * .5, x, H(x, z) * EF(x, z) + .2, z, R() * 3)); }
  g.add(K.mesh(K.merge(parts), K.tri('d_kalker', 2, { tint: 0xe9e1d2 })));
  const trees = scatter(R, K.lite ? 8 : 14, (x, z) => inT(x, z) < .05 && z > -18).map(([x, z]) => [x, H(x, z) * EF(x, z), z, R() * 6, .8 + R() * .4]);
  g.add(treeInst(K, trees, 9, [.25, .33, .14]));
  return { g, boxes: [{ x0: -24, x1: 24, z0: -24, z1: 14, h: 15 }], label: 19 };
};

// Kapadokya: peri bacaları (şapkalı), oyma pencereler, sıcak hava balonları
B.cappadocia = (K, o) => {
  const { THREE } = K, g = new THREE.Group(), R = rng(13);
  const H = (x, z) => 1.6 * fbm(x * .07, z * .07, 2) + sst(-12, -22, z) * (9 + 5 * ridge(x * .08, z * .05, 3)) ;
  g.add(K.mesh(land(K, H, { ao: .12, col: (x, y) => { const b = .92 + .08 * Math.sin(y * 2.2); return [b, b * .97, b * .93]; }, sn: (x, y, z, ny) => .25 + (fbm(x * .2, z * .2, 6) - .5) * 1.2 }),
    K.tri('d_tuf', 4, { vc: true, tint: 0xf3e3cc, b: { ad: 'd_kuru', sc: 4, tint: 0xd9c9a6 }, bs: 1 })));
  const body = [], caps = [], holes = [];
  const spots = [[-12, 2, 12], [-8, -3, 14], [-15, -8, 11], [-3, 6, 9], [3, -4, 13.5], [7, 3, 10], [12, -2, 12.5], [15, 6, 8], [-6, 12, 7.5], [9, 12, 8], [0, -10, 12], [18, -9, 11], [-19, 8, 9], [5, 17, 6.5], [-13, 16, 7]];
  const N = K.lite ? 11 : 16;
  spots.forEach(([x, z, h], i) => {
    const sub = i % 4 === 1 ? 3 : i % 3 === 0 ? 2 : 1;
    for (let s = 0; s < sub; s++) {
      const a = s * 2.3 + i, d = sub > 1 ? 1.4 : 0, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, hh = h * (s ? .7 + R() * .2 : 1), rb = 1.6 + hh * .12;
      const prof = [[rb * 1.25, 0], [rb, hh * .12], [rb * .72, hh * .4], [rb * .5, hh * .68], [rb * .36, hh * .86], [rb * .3, hh * .93], [rb * .32, hh * .96], [0.01, hh * .97]];
      const L = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), N); K.strip(L);
      const k = R() * 9; K.warp(L, (qx, qy, qz) => { const n = 1 + (fbm(qx * .5 + k, qy * .35, qz * .5) - .5) * .5; return [qx * n + Math.sin(qy * .3 + k) * .25, qy, qz * n]; });
      L.translate(px, H(px, pz) - .3, pz); K.paint(L, (qx, qy) => { const b = .9 + .1 * Math.sin(qy * 1.7 + k) + (qy > hh * .8 ? -.05 : 0); return [b, b * .96, b * .9]; }); body.push(L);
      const c = K.ico(1); K.warp(c, (qx, qy, qz) => { const n = .85 + .3 * vn(qx * 2 + k, qy * 2, qz * 2); return [qx * n, qy * n * .55, qz * n]; });
      K.xf(c, px + Math.sin(hh * .3 + k) * .25, H(px, pz) - .3 + hh * .97, pz, k, rb * .55 + .35); caps.push(c);
      if (!s && hh > 9) for (let w = 0; w < 3; w++) { const yy = hh * (.25 + w * .18), r = rb * (1 - yy / hh * .8) * .95, an = Math.PI / 2 + (w - 1) * .5 + (R() - .5) * .3; holes.push(bx(K, .5, w ? .7 : 1.6, .3, px + Math.cos(an) * r, H(px, pz) + yy, pz + Math.sin(an) * r, -an + Math.PI / 2, 0x1a1410)); }
    }
  });
  g.add(K.mesh(K.merge(body), K.tri('d_tuf', 3, { vc: true, tint: 0xf6e6cf })));
  g.add(K.mesh(K.merge(caps), K.tri('d_kaya2', 2, { tint: 0x9a8270 })));
  g.add(K.mesh(K.merge(holes), vcm(K, 1)));
  // balonlar
  const bal = new THREE.Group(), cols = [[0xd8402c, 0xf2c230], [0x2a6fc0, 0xf4f4f4], [0x3a9a4a, 0xf2a13a], [0x9b3bb0, 0xf2d24a], [0xe0602c, 0x2a5fa0]];
  const BP = [[-14, 30, -6], [6, 36, -14], [16, 26, 8], [-4, 42, 10], [-20, 38, 14]].slice(0, K.lite ? 3 : 5);
  BP.forEach((p, i) => {
    const e = K.strip(new THREE.SphereGeometry(3.3, 16, 12)); K.warp(e, (x, y, z) => { const t = y < 0 ? 1 - .45 * Math.pow(-y / 3.3, 1.6) : 1; return [x * t, y * 1.15, z * t]; });
    const c1 = new THREE.Color(cols[i][0]), c2 = new THREE.Color(cols[i][1]); K.paint(e, (x, y, z) => { const s = Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI / 4)) % 2; const c = s ? c1 : c2; return [c.r, c.g, c.b]; });
    const parts = [e, bx(K, 1.1, .8, 1.1, 0, -5.6, 0, 0, 0x6b4a2a)]; for (const [sx, sz] of [[.5, .5], [-.5, .5], [.5, -.5], [-.5, -.5]]) parts.push(rod(K, [sx, -5.2, sz], [sx * 3, -3, sz * 3], .025, 3, 0x333333));
    const m = K.mesh(K.merge(parts), vcm(K, .6), false); m.position.set(p[0], p[1], p[2]); m.userData.b = p; bal.add(m);
  });
  bal.children[0].onBeforeRender = () => { const t = performance.now() / 1000; bal.children.forEach((m, i) => { m.position.y = m.userData.b[1] + Math.sin(t * .3 + i * 1.7) * 1.2; m.position.x = m.userData.b[0] + Math.sin(t * .05 + i) * 2; }); };
  g.add(bal);
  return { g, boxes: spots.map(([x, z, h]) => ({ x0: x - 3, x1: x + 3, z0: z - 3, z1: z + 3, h })), label: 16 };
};

// Şelale: amfi biçimli kayalık, akan su perdeleri, köpüklü havuz, ağaçlar
B.waterfall = (K, o) => {
  const { THREE } = K, g = new THREE.Group(), R = rng(31), P = 15;
  const zc = x => -10 + x * x * .028;
  const path = z => Math.sin(z * .12) * 4;
  const pool = (x, z) => Math.hypot((x) / 8, (z + 6.5) / 5.5);
  const H = (x, z) => {
    const c = zc(x), n = fbm(x * .12, z * .12, 5);
    if (z < c) { const ch = sst(3.4, 1.8, Math.abs(x - Math.sin(z * .2) * 1.2)) * sst(c - 1, c - 4, z) * 0 + sst(3.2, 1.6, Math.abs(x)) ; return P + (n - .5) * 2.5 - 1.3 * ch + sst(c - 2, c - 22, z) * 3; }
    const t = sst(c + 2.2, c - .2, z); const low = 1.6 * sst(1, 1.6, pool(x, z)) * sst(2.2, 5, Math.abs(x - path(z)) + (z < -4 ? 6 : 0)) + (n - .5) * 1.2 + 2.5 * sst(10, 22, Math.abs(x));
    return lerp(Math.max(0, low), P + (n - .5) * 2.5, t) + (ridge(x * .3, z * .3, 2) - .5) * 1.5 * t * (1 - t) * 4;
  };
  g.add(K.mesh(land(K, H, { ao: .14, aoR: 2, col: (x, y) => { const v = .88 + .12 * fbm(x * .4, y * .4, 3); return [v, v, v * .97]; }, sn: (x, y, z) => .8 + (fbm(x * .3, z * .3, 2) - .5) * .7 }),
    K.tri('d_kaya', 5, { vc: true, tint: 0xb9b2a8, b: { ad: 'd_cim', sc: 4, tint: 0xb9cf93 }, bs: 1 })));
  // su
  const lip = zc(0);
  const wg = waterField(K, (x, z) => { if (z < lip - .3 && Math.abs(x) < 2.6) return P - .65; if (z >= lip - .3 && (pool(x, z) < 1.12 || (z > -4 && Math.abs(x - path(z)) < 2.4))) return .42; return null; });
  const wm = K.water(0x2f6a62, .85, [.0, .03]); const wmesh = K.mesh(wg, wm, false); K.anim(wmesh, wm); g.add(wmesh);
  // düşen su perdeleri
  const tex = K.canvasTex(128, 256, (x, w, h) => { x.fillStyle = 'rgba(255,255,255,0)'; x.clearRect(0, 0, w, h); const Rr = rng(4); for (let i = 0; i < 90; i++) { const px = Rr() * w, wd = 1 + Rr() * 5; const gr = x.createLinearGradient(0, 0, 0, h); const a = .25 + Rr() * .55; gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(.5, `rgba(235,245,250,${a * .4})`); gr.addColorStop(1, `rgba(255,255,255,${a})`); x.fillStyle = gr; x.fillRect(px, 0, wd, h); } });
  [[6.5, .9, 1.1], [4.5, .6, 1.6], [7.5, 1.2, .8]].forEach(([w, sp, k], i) => {
    const pg = new THREE.PlaneGeometry(w, P, 4, 12); const pos = pg.attributes.position;
    for (let j = 0; j < pos.count; j++) { const y = pos.getY(j), d = (P / 2 - y) / P; pos.setXYZ(j, pos.getX(j) * (1 + d * .25), y + P / 2 - .45, lip + .3 + Math.sqrt(d) * k * 1.4 + i * .08); }
    pg.computeVertexNormals(); const t = tex.clone(); t.needsUpdate = true; t.repeat.set(1.5 + i * .3, 1);
    const m = new THREE.MeshStandardMaterial({ map: t, alphaMap: t, color: 0xf2f8fa, emissive: 0x334044, transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide, roughness: .3 });
    m.userData.spd = [0, sp]; const ms = new THREE.Mesh(pg, m); K.anim(ms, m); g.add(ms);
  });
  K.steam(g, [[-2, 1, lip + 2.5], [2, 1.2, lip + 2.2], [0, .8, lip + 3.4], [-3.5, .6, lip + 3.6], [3.5, .7, lip + 3.2]], 3.4, .4, 3);
  const rocks = []; for (let i = 0; i < 14; i++) { const a = R() * 6.28, rr = .95 + R() * .25; rocks.push(rock(K, R, .6 + R() * 1, Math.cos(a) * 8 * rr, .3, -6.5 + Math.sin(a) * 5.5 * rr, 0x8f897f)); }
  g.add(K.mesh(K.merge(rocks), K.tri('d_kaya2', 1.5, { vc: true })));
  const tr = scatter(R, K.lite ? 12 : 22, (x, z) => (z < zc(x) - 3 && Math.abs(x) > 4) || (z > zc(x) + 3 && pool(x, z) > 1.4 && Math.abs(x - path(z)) > 4)).map(([x, z]) => [x, H(x, z) * EF(x, z), z, R() * 6, .8 + R() * .5]);
  g.add(treeInst(K, tr, 6, [.2, .34, .12]));
  return { g, boxes: [{ x0: -24, x1: 24, z0: -24, z1: -8, h: P }], label: P + 5 };
};

// Mağara: kayalık yamaç, oyuk ağız, ahşap iskele ve gişe
B.cave = (K, o) => {
  const { THREE } = K, g = new THREE.Group(), R = rng(41), Hh = 14, zf = 2, tint = o.c != null ? new THREE.Color(o.c).lerp(new THREE.Color(0xffffff), .5).getHex() : 0xc8beb0;
  const H = (x, z) => { const n = fbm(x * .1, z * .1, 4), dome = Math.max(0, 1 - Math.pow(Math.hypot(x / 25, (z + 6) / 24), 2.2)); const face = sst(zf + .8, zf - .2, z + (n - .5) * 1.5 + Math.abs(x) * Math.abs(x) * .006); return (Hh * dome * (.7 + .5 * n) + ridge(x * .15, z * .15, 3) * 2) * lerp(.08, 1, face); };
  g.add(K.mesh(land(K, H, { ao: .14, col: (x, y) => { const v = .86 + .14 * fbm(x * .5, y * .5, 1); return [v, v, v]; }, sn: (x, y, z) => .75 + (fbm(x * .25, z * .25, 3) - .5) * .9 }),
    K.tri('d_kaya', 4.5, { vc: true, tint, b: { ad: 'd_cim', sc: 4, tint: 0xb6c88f }, bs: 1 })));
  // ağız: delikli kaya kabuk
  const sh = new THREE.Shape(); sh.moveTo(-9, -1); sh.lineTo(9, -1); sh.lineTo(9, 9); sh.lineTo(-9, 9); sh.lineTo(-9, -1);
  const hole = new THREE.Path(); hole.moveTo(-3.6, 0); hole.lineTo(3.6, 0); hole.absarc(0, 0, 3.6, 0, Math.PI, false); sh.holes.push(hole);
  const eg = new THREE.ExtrudeGeometry(sh, { depth: 4, bevelEnabled: false, curveSegments: 16 }); K.strip(eg);
  const tess = eg.toNonIndexed(); K.warp(tess, (x, y, z) => { const n = fbm(x * .25, y * .25, z * .25 + 3) - .5, edge = sst(3.4, 6, Math.hypot(x, y)); return [x + n * .8 * edge, y + n * .6 * edge, z + n * 2.2 * (z > 3 ? 1 : .3)]; });
  K.xf(tess, 0, 0, zf - 3.2); g.add(K.mesh(tess, K.tri('d_kaya', 4.5, { tint })));
  // içerisi karanlık
  const dark = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 9, 16, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, 0, zf - 6), new THREE.MeshBasicMaterial({ color: 0x050403, side: THREE.BackSide }));
  g.add(dark, new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4).translate(0, 1.9, zf - 9.5), new THREE.MeshBasicMaterial({ color: 0x050403 })));
  const sta = []; for (let i = 0; i < 9; i++) { const a = .3 + R() * 2.5, l = .6 + R() * 1.2; sta.push(cy(K, .14 + R() * .1, .01, l, 5, Math.cos(a) * 3.1, Math.sin(a) * 3.1 + .05 - l / 2, zf - .8 - R() * 2, 0xd8cbb4)); }
  g.add(K.mesh(K.merge(sta), vcm(K, .7)));
  // ahşap yol, korkuluk, gişe
  const wd = [];
  for (let i = 0; i < 10; i++) wd.push(bx(K, 2.6, .12, .9, 0, .25 + i * .0, zf + 1 + i * 1.0));
  for (let i = 0; i <= 10; i++) for (const s of [-1.35, 1.35]) wd.push(bx(K, .1, 1.1, .1, s, .8, zf + .6 + i));
  for (const s of [-1.35, 1.35]) wd.push(bx(K, .08, .08, 10.2, s, 1.3, zf + 5.6));
  wd.push(bx(K, 3.2, 2.6, 2.4, 5.5, 1.3, zf + 8.5), bx(K, 3.8, .2, 3, 5.5, 2.7, zf + 8.5, 0));
  g.add(K.mesh(K.merge(wd), K.tri('d_ahsap', 1.5, { tint: 0xb08a66 })));
  g.add(K.mesh(bx(K, 1.4, .9, .05, 5.5, 1.5, zf + 9.72, 0, 0x1a2a30), vcm(K, .2)));
  const tr = scatter(R, K.lite ? 7 : 12, (x, z) => z > zf + 3 && Math.abs(x) > 4).map(([x, z]) => [x, H(x, z) * EF(x, z), z, R() * 6, .7 + R() * .4]);
  g.add(treeInst(K, tr, 4, [.22, .32, .12]));
  return { g, boxes: [{ x0: -22, x1: 22, z0: -24, z1: zf - 1, h: Hh }], label: Hh + 3 };
};

// Tarla: gül bahçesi (sıra gül çalıları + taş ev) ya da çay teraslı tepe (o.terr)
B.field = (K, o) => {
  const { THREE } = K, g = new THREE.Group(), R = rng(51), fc = new THREE.Color(o.c != null ? o.c : 0xe76f9a), gc = new THREE.Color(o.gc != null ? o.gc : 0x3f6f2c);
  const bush = K.ico(1); K.warp(bush, (x, y, z) => { const n = .8 + .4 * vn(x * 3, y * 3, z * 3); return [x * n, Math.max(-.2, y) * n * .8, z * n]; });
  if (o.terr) {
    const ST = 1.6, top = 15;
    const prof = (x, z) => Math.max(0, top * (1 - Math.pow(Math.hypot(x / 23, (z + 3) / 22), 1.6)) + (fbm(x * .07, z * .07, 3) - .5) * 3);
    const H = (x, z) => { const t = prof(x, z) / ST, k = Math.floor(t), f = t - k; return (k + sst(.78, 1, f)) * ST; };
    g.add(K.mesh(land(K, H, { ao: .16, aoR: 2, col: (x, y) => [1, 1, 1], sn: (x, y, z, ny) => ny > .9 ? 1.1 : .2 }), K.tri('d_toprak', 3.5, { vc: true, tint: 0xa88a6a, b: { ad: 'd_cim', sc: 3, tint: 0x94b070 }, bs: 0 })));
    const list = [];
    for (let k = 1; k * ST < top; k++) for (let a = 0, r0 = 20; a < 6.283; a += 2.5 / Math.max(3, r0)) {
      // her basamakta, kontur boyunca sık çay sırası
      let lo = 0, hi = 26; for (let it = 0; it < 14; it++) { const m = (lo + hi) / 2, x = Math.cos(a) * m, z = -3 + Math.sin(a) * m; if (prof(x, z) > (k - .35) * ST) lo = m; else hi = m; }
      const r = lo - .9; r0 = r; if (r < 1) continue; const x = Math.cos(a) * r, z = -3 + Math.sin(a) * r; if (EF(x, z) < .9) continue;
      if (a % 1 < .045 * r * 0) continue; list.push([x, H(x, z) + .2, z, -a + Math.PI / 2, 1, 1]);
    }
    const M = K.lite ? 2 : 1; const L2 = list.filter((_, i) => i % M === 0);
    const hedge = K.strip(new THREE.BoxGeometry(2.5, .9, 1, 3, 2, 1)); K.warp(hedge, (x, y, z) => { const e = 1 - .25 * Math.pow(Math.abs(x) / 1.25, 4), n = .9 + .2 * vn(x * 3, y * 3, z * 3); return [x, (y + .45) * n * (1 - .3 * Math.abs(z)) * e, z * n * e * (y > 0 ? .8 : 1)]; });
    g.add(K.inst(K.paint(hedge, (x, y, z, nx, ny) => { const v = .7 + .4 * clamp(ny, 0, 1) + (R() - .5) * .15; return [gc.r * v, gc.g * v, gc.b * v]; }), vcm(K, .8), L2));
    // toplayıcı kulübesi
    g.add(K.mesh(K.merge([bx(K, 3, 2.4, 2.4, 14, H(14, 14) + 1.2, 14, .6), (() => { const r = K.strip(new THREE.CylinderGeometry(0, 2.6, 1.2, 4)); K.xf(r, 14, H(14, 14) + 3, 14, .6 + Math.PI / 4, [1.25, 1, 1]); return r; })()]), K.tri('d_ahsap', 1.5, { tint: 0x9a7a5a })));
    return { g, boxes: [{ x0: -18, x1: 18, z0: -20, z1: 15, h: top }], label: top + 4 };
  }
  const H = (x, z) => 1.2 * fbm(x * .05, z * .05, 2) + sst(-14, -24, z) * 5 * fbm(x * .1, 1, 3);
  g.add(K.mesh(land(K, H, { ao: .1, sn: (x, y, z) => .3 + (fbm(x * .2, z * .2, 1) - .5) * .8 + sst(-14, -20, z) }), K.tri('d_toprak', 3, { vc: true, tint: 0xbba287, b: { ad: 'd_cim', sc: 3.5, tint: 0xb0c48c }, bs: 1 })));
  const list = [];
  for (let r = 0; r < 13; r++) for (let i = 0; i < 18; i++) { const x = -19 + i * 2.1 + (R() - .5) * .3, z = -14 + r * 2.4; if (Math.hypot(x - 13, z - 10) < 7) continue; list.push([x, H(x, z) + .05, z, R() * 6, .65 + R() * .2, .6]); }
  const bg = K.paint(bush.clone(), (x, y, z, nx, ny) => { const v = .65 + .3 * clamp(ny, 0, 1); if (ny > .1 && R() > .55) { const b = .85 + R() * .25; return [fc.r * b, fc.g * b, fc.b * b]; } return [.16 * v, .3 * v, .12 * v]; });
  g.add(K.inst(bg, vcm(K, .75), K.lite ? list.filter((_, i) => i % 2 === 0) : list));
  if (o.house !== 0) {
    const hx = 13, hz = 10, y0 = H(hx, hz);
    g.add(K.mesh(K.merge([bx(K, 7, 3.2, 5, hx, y0 + 1.6, hz, -.3), bx(K, 2.4, 2.4, 2.2, hx - 4.4, y0 + 1.2, hz + 1, -.3)]), K.tri('k_kesme', 1.8, { tint: 0xe2d6c2 })));
    const roof = K.strip(new THREE.CylinderGeometry(0, 1, 1, 4)); K.xf(roof, hx, y0 + 4.3, hz, -.3 + Math.PI / 4, [5.6, 2.2, 4.1]);
    g.add(K.mesh(roof, K.tri('k_kiremit', 1.2, { tint: 0xd07858 })));
    const dw = []; for (const [dx, dy, w, h] of [[-1.8, 1.2, 1, 2.2], [1, 1.9, .9, 1], [2.6, 1.9, .9, 1]]) dw.push(bx(K, w, h, .1, hx + dx * Math.cos(.3), y0 + dy, hz + 2.53 + dx * Math.sin(.3) * 0, -.3, 0x3a2a1c));
    g.add(K.mesh(K.merge(dw), vcm(K, .6)));
    // gül yağı imbikleri
    const im = []; for (let i = 0; i < 3; i++) { const s = K.strip(new THREE.SphereGeometry(.7, 12, 8)); K.xf(s, hx - 3 + i * 1.8, y0 + .9, hz + 4.5, 0, [1, 1.2, 1]); im.push(s, cy(K, .08, .08, 1.6, 6, hx - 3 + i * 1.8 + .5, y0 + 1.9, hz + 4.5, null, 0, -.8)); }
    g.add(K.mesh(K.merge(im), K.plain(0xb87333, .35, .9)));
  }
  const tr = [[-22, -20], [-14, -21], [-6, -22], [4, -21], [14, -22], [21, -18]].map(([x, z]) => [x, H(x, z), z, R() * 6, .9 + R() * .3]);
  g.add(treeInst(K, tr, 7, [.24, .34, .13]));
  return { g, boxes: [{ x0: 9, x1: 17, z0: 7, z1: 13, h: 5 }], label: 8 };
};

// Kanyon: tabakalı kaya duvarlar, dipte dere, kenarda cam seyir terası
B.canyon = (K, o) => {
  const { THREE } = K, g = new THREE.Group(), R = rng(61), P = 12;
  const cz = x => Math.sin(x * .09) * 5 + 2, W = x => 4 + 1.5 * fbm(x * .1, 2, 1);
  const H = (x, z) => { const d = Math.abs(z - cz(x)) - W(x); if (d < 0) return .3; const s = d / 6; const step = Math.floor(s * 4) / 4, f = s * 4 - Math.floor(s * 4); const st = Math.min(1, step + sst(.65, 1, f) / 4); return P * st * (1 + (fbm(x * .1, z * .1, 4) - .5) * .25) + (fbm(x * .3, z * .3, 7) - .5) * .6; };
  g.add(K.mesh(land(K, H, { ao: .16, aoR: 2, col: (x, y) => { const b = Math.sin(y * 1.6) * .5 + .5, c = .82 + .18 * b; return [c * 1.02, c * .9, c * .8]; }, sn: (x, y, z, ny) => y > P * .9 ? 1 : .1 }), K.tri('d_kumtasi', 5, { vc: true, tint: 0xf0c8a2, b: { ad: 'd_kuru', sc: 4, tint: 0xd8c495 }, bs: 1 })));
  const wg = waterField(K, (x, z) => Math.abs(z - cz(x)) < W(x) + .4 ? .55 : null);
  const wm = K.water(0x3c6e5a, .9, [.03, .0]); const wmesh = K.mesh(wg, wm, false); K.anim(wmesh, wm); g.add(wmesh);
  // cam teras (konsol)
  const tx = 3, rim = cz(tx) - W(tx) - 6.5, y = P + .2, L = 8;
  const st = [bx(K, 4.4, .45, L + 1, tx, y - .25, rim + 1 - L / 2), bx(K, 5.4, .6, 5, tx, y - .2, rim - 3.5)];
  for (const s of [-2.15, 2.15]) for (let i = 0; i <= 8; i++) st.push(bx(K, .07, 1.1, .07, tx + s, y + .55, rim + 1 - i));
  for (const s of [-2.15, 2.15]) st.push(bx(K, .1, .08, L + 1, tx + s, y + 1.1, rim + 1 - L / 2));
  st.push(bx(K, 4.4, .08, .1, tx, y + 1.1, rim + 1 + .5)); st.push(rod(K, [tx - 2, y - .5, rim - 3], [tx - 2, y - .5, rim + 4.6], .14), rod(K, [tx + 2, y - .5, rim - 3], [tx + 2, y - .5, rim + 4.6], .14));
  g.add(K.mesh(K.merge(st), K.plain(0x8a8f96, .4, .8)));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(3.9, .06, L).translate(tx, y + .02, rim + 1 - L / 2 + .5), new THREE.MeshStandardMaterial({ color: 0x9fd0e0, transparent: true, opacity: .35, roughness: .05, metalness: .2 }));
  const gw = new THREE.Mesh(K.merge([bx(K, .03, 1, L, tx - 2.15, y + .55, rim + 1 - L / 2 + .5), bx(K, .03, 1, L, tx + 2.15, y + .55, rim + 1 - L / 2 + .5)]), glass.material);
  g.add(glass, gw);
  const tr = scatter(R, K.lite ? 8 : 16, (x, z) => Math.abs(z - cz(x)) > W(x) + 9).map(([x, z]) => [x, H(x, z) * EF(x, z), z, R() * 6, .6 + R() * .3]);
  g.add(treeInst(K, tr, 3, [.3, .34, .15]));
  return { g, boxes: [{ x0: -24, x1: 24, z0: -24, z1: -6, h: P }], label: P + 4 };
};

// Maden ocağı: kafes kuyu kulesi ve makaralar, tuğla makine dairesi, kömür yığınları, ray ve vagonlar
B.mine = (K, o) => {
  const { THREE } = K, g = new THREE.Group(), R = rng(71);
  const H = (x, z) => .4 * fbm(x * .1, z * .1, 2) + sst(-12, -22, z) * 8 * (.6 + .4 * fbm(x * .1, 0, 1));
  g.add(K.mesh(land(K, H, { ao: .1, sn: (x, y, z) => .2 + (fbm(x * .3, z * .3, 2) - .5) * .8 + sst(-12, -18, z) }), K.tri('d_toprak', 3, { vc: true, tint: 0x6a6058, b: { ad: 'd_cim', sc: 4, tint: 0x8c9a70 }, bs: 1 })));
  // kule
  const T = 22, steel = [], cx = -4, cz = 0;
  const leg = (a, b) => steel.push(rod(K, a, b, .16, 6));
  const corners = [[-2.4, -2.4], [2.4, -2.4], [2.4, 2.4], [-2.4, 2.4]], tc = c => [cx + c[0] * .45, T, cz + c[1] * .45];
  corners.forEach(c => leg([cx + c[0], 0, cz + c[1]], tc(c)));
  for (let k = 0; k < 6; k++) { const y0 = k * T / 6, y1 = (k + 1) * T / 6, s0 = 1 - .55 * y0 / T, s1 = 1 - .55 * y1 / T;
    for (let i = 0; i < 4; i++) { const a = corners[i], b = corners[(i + 1) % 4]; steel.push(rod(K, [cx + a[0] * s1, y1, cz + a[1] * s1], [cx + b[0] * s1, y1, cz + b[1] * s1], .07, 4), rod(K, [cx + a[0] * s0, y0, cz + a[1] * s0], [cx + b[0] * s1, y1, cz + b[1] * s1], .05, 4)); } }
  // eğik destek ayakları (makine dairesine doğru)
  for (const s of [-2, 2]) steel.push(rod(K, [cx + 13, 0, cz + s], [cx + 1, T * .9, cz + s * .5], .22, 6));
  steel.push(bx(K, 3.4, .5, 3.4, cx, T, cz), bx(K, .25, 3, .25, cx - 1.3, T + 1.5, cz), bx(K, .25, 3, .25, cx + 1.3, T + 1.5, cz));
  g.add(K.mesh(K.merge(steel), K.tri('d_pas', 1.5, { tint: 0xb5523a, metal: .4, rough: .7 })));
  const wheels = []; for (const s of [-.8, .8]) { const w = new THREE.TorusGeometry(2, .14, 6, 28); K.strip(w); const sp = []; for (let i = 0; i < 8; i++) sp.push(K.strip(new THREE.BoxGeometry(.08, 4, .08)).rotateZ(i * Math.PI / 8)); const m = K.merge([w, ...sp, K.strip(new THREE.CylinderGeometry(.3, .3, .3, 10)).rotateX(Math.PI / 2)]); K.xf(m, cx, T + 2.6, cz + s, Math.PI / 2); wheels.push(m); }
  const wm = K.mesh(K.merge(wheels), K.plain(0x2a2a2c, .5, .7)); g.add(wm);
  // halatlar
  g.add(K.mesh(K.merge([rod(K, [cx, T + 4.5, cz - .8], [cx + 12, 6, cz - .8], .04, 3), rod(K, [cx, T + 4.5, cz + .8], [cx + 12, 6, cz + .8], .04, 3), rod(K, [cx - 2, T + 2.6, cz], [cx - 2, 1, cz], .04, 3), rod(K, [cx + 2, T + 2.6, cz], [cx + 2, 1, cz], .04, 3)]), K.plain(0x222222, .6, .5)));
  // makine dairesi (tuğla) + baca
  const bx0 = 12, bz0 = 0;
  g.add(K.mesh(K.merge([bx(K, 9, 7, 7, bx0, 3.5, bz0), bx(K, 5, 4, 6, bx0 + 6.5, 2, bz0 + 4), cy(K, 1, 1.4, 18, 14, bx0 + 3, 9, bz0 - 5.5)]), K.tri('y_tugla', 1.6, { tint: 0xd8a088 })));
  const rf = K.strip(new THREE.CylinderGeometry(0, 1, 1, 4, 1)); K.xf(rf, bx0, 8.2, bz0, Math.PI / 4, [7, 2.4, 5.6]);
  g.add(K.mesh(K.merge([rf, bx(K, 5.4, .3, 6.4, bx0 + 6.5, 4.15, bz0 + 4)]), K.tri('d_oluklu', 1.4, { tint: 0x8a8f94, metal: .5 })));
  const win = []; for (let i = 0; i < 3; i++) win.push(bx(K, 1.3, 2.6, .1, bx0 - 2.6 + i * 2.6, 4, bz0 + 3.52, 0, 0x2c3a42)); win.push(bx(K, 2.6, 3.2, .1, bx0 + 6.5, 1.6, bz0 + 7.02, 0, 0x3a2c22));
  g.add(K.mesh(K.merge(win), vcm(K, .3, .2)));
  // kömür yığınları
  const coal = []; for (const [x, z, s] of [[-14, 12, 7], [-19, 2, 5], [4, 15, 5.5]]) { const c = K.ico(2); K.warp(c, (px, py, pz) => { const n = .8 + .45 * fbm(px * 3, py * 3, pz * 3); return [px * n, Math.max(0, py) * n * .5, pz * n]; }); K.xf(c, x, 0, z, R() * 6, s); coal.push(c); }
  g.add(K.mesh(K.merge(coal), K.tri('d_cakil', 1.2, { tint: 0x55504a, rough: .95 })));
  // ray + vagonlar
  const rails = []; for (let i = 0; i < 22; i++) rails.push(bx(K, 2, .15, .3, -4, .1, 22 - i * 1.0 - 0)); for (const s of [-.6, .6]) rails.push(bx(K, .1, .14, 22, -4 + s, .25, 11.5));
  g.add(K.mesh(K.merge(rails), K.tri('d_ahsap', 1, { tint: 0x6a5240 })));
  const carts = []; for (let i = 0; i < 3; i++) { const z = 8 + i * 2.6; carts.push(bx(K, 1.6, 1.1, 2.1, -4, .95, z, 0, 0x5a5048), bx(K, 1.3, .3, 1.8, -4, 1.45, z, 0, 0x151414)); for (const s of [-.6, .6]) for (const t of [-.7, .7]) carts.push(cy(K, .25, .25, .12, 10, -4 + s * 1.2, .35, z + t, 0x222222, 0, Math.PI / 2)); }
  g.add(K.mesh(K.merge(carts), vcm(K, .7, .4)));
  const tr = scatter(R, K.lite ? 8 : 14, (x, z) => z < -14).map(([x, z]) => [x, H(x, z) * EF(x, z), z, R() * 6, .8 + R() * .4]);
  g.add(pineInst(K, tr));
  return { g, boxes: [{ x0: cx - 3, x1: cx + 3, z0: cz - 3, z1: cz + 3, h: T + 5 }, { x0: bx0 - 4.5, x1: bx0 + 9, z0: bz0 - 6.5, z1: bz0 + 7, h: 8 }], label: T + 7 };
};

// Baraj: iki yamaç arasında kavisli beton gövde, arkada göl, önde dere ve dolu savak
B.dam = (K, o) => {
  const { THREE } = K, g = new THREE.Group(), R = rng(81), DH = 14, DZ = 0;
  const vx = z => Math.sin(z * .07) * 3;
  const H = (x, z) => { const d = Math.abs(x - vx(z)); return sst(-10, -19, z) * 15 + Math.max(0, (d - 6) * 1.15) * (1 + (fbm(x * .1, z * .1, 4) - .5) * .5) + (ridge(x * .1, z * .1, 2) - .3) * 3 * sst(6, 16, d) + .3; };
  g.add(K.mesh(land(K, (x, z) => Math.min(24, H(x, z)), { ao: .14, sn: (x, y, z, ny) => .7 + (fbm(x * .2, z * .2, 5) - .5) * .9 }), K.tri('d_kaya', 5, { vc: true, tint: 0xbdb6aa, b: { ad: 'd_cim', sc: 4, tint: 0xb0c088 }, bs: 1 })));
  // gövde (lathe yay)
  const Rr = 34, prof = [[Rr - 1.6, DH + .6], [Rr + 1.6, DH + .6], [Rr + 1.6, DH - 1], [Rr + 5.5, 0], [Rr - 2.2, 0], [Rr - 1.6, DH - 1], [Rr - 1.6, DH + .6]].map(p => new THREE.Vector2(p[0], p[1]));
  const span = 1.4, dam = new THREE.LatheGeometry(prof, K.lite ? 24 : 40, Math.PI - span / 2, span); K.strip(dam); dam.translate(0, 0, Rr + DZ); // dışbükey yüz gölde (-z)
  g.add(K.mesh(dam, K.tri('d_beyazkaya', 3, { tint: 0xd6d3cc })));
  // korkuluk ve savak kapakları
  const rl = []; for (let i = -14; i <= 14; i++) { const a = i / 14 * span / 2, x = Math.sin(a) * Rr, z = DZ + Rr - Math.cos(a) * Rr; rl.push(bx(K, .2, .9, .2, x, DH + 1.05, z - 1.4, a), bx(K, .2, .9, .2, x, DH + 1.05, z + 1.4, a)); if (Math.abs(i) <= 2) rl.push(bx(K, 2.4, 2.2, .5, x, DH + 1.7, z, a, 0x5a6a72)); }
  g.add(K.mesh(K.merge(rl), K.plain(0xc8c8c8, .5, .3, { vertexColors: false })));
  // göl ve dere
  const lake = waterField(K, (x, z) => { const zArc = DZ + Rr - Math.cos(Math.asin(clamp(x / Rr, -1, 1))) * Rr; if (z < zArc - 1.7 && z > -21 && Math.abs(x - vx(z)) < 19 && EF(x, z) > .9) return DH - 1.2; if (z > zArc + 6 && Math.abs(x - vx(z)) < 4.2) return .5; return null; });
  const wm = K.water(0x2c5a60, .88, [.006, .004]); const wmesh = K.mesh(lake, wm, false); K.anim(wmesh, wm); g.add(wmesh);
  // savaktan akan su
  const tex = K.canvasTex(64, 128, (x, w, h) => { x.clearRect(0, 0, w, h); const r = rng(8); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${.3 + r() * .5})`; x.fillRect(r() * w, 0, 1 + r() * 3, h); } });
  const fm = new THREE.MeshStandardMaterial({ map: tex, alphaMap: tex, transparent: true, depthWrite: false, color: 0xeef6f8, side: THREE.DoubleSide, roughness: .3 }); fm.userData.spd = [0, 1];
  const fg = new THREE.PlaneGeometry(5.6, 1, 1, 8); const fp = fg.attributes.position; for (let j = 0; j < fp.count; j++) { const t = .5 - fp.getY(j); fp.setXYZ(j, fp.getX(j), DH - 1 - t * (DH - 1.2), DZ + 1.6 + t * 4.2); } fg.computeVertexNormals();
  const fall = new THREE.Mesh(fg, fm); K.anim(fall, fm); g.add(fall); K.steam(g, [[0, .8, DZ + 6.5], [-1.8, .6, DZ + 6], [1.8, .7, DZ + 6.2]], 3, .35, 2.5);
  // santral binası
  g.add(K.mesh(K.merge([bx(K, 8, 4, 4, vx(10) + 7, 2, 10), bx(K, 8.4, .3, 4.4, vx(10) + 7, 4.1, 10)]), K.tri('d_beyazkaya', 2, { tint: 0xc9c4ba })));
  const tr = scatter(R, K.lite ? 10 : 18, (x, z) => Math.abs(x - vx(z)) > 10).map(([x, z]) => [x, Math.min(24, H(x, z)) * EF(x, z), z, R() * 6, .7 + R() * .4]);
  g.add(pineInst(K, tr));
  return { g, boxes: [{ x0: -16, x1: 16, z0: DZ - 4, z1: DZ + 4, h: DH + 1 }], label: DH + 6 };
};

// Kaplıca: buharlı havuzlar, kubbeli hamam, taş döşeme, şezlonglar
B.thermal = (K, o) => {
  const { THREE } = K, g = new THREE.Group(), R = rng(91);
  const H = (x, z) => sst(-14, -24, z) * 6 * fbm(x * .1, 2, 1);
  g.add(K.mesh(land(K, H, { ao: .1, sn: (x, y, z) => (Math.abs(x) > 20 || z < -14 || z > 18) ? 1 : 0 }), K.tri('d_parke', 2.2, { vc: true, tint: 0xe8ddd0, b: { ad: 'd_cim', sc: 4, tint: 0xb4c48f }, bs: 0 })));
  const pools = [[-8, 4, 11, 7], [7, 7, 8, 6], [6, -3, 6, 4]], rims = [], ins = [];
  pools.forEach(([x, z, w, d]) => { rims.push(bx(K, w + 1.2, .5, .6, x, .3, z - d / 2 - .3), bx(K, w + 1.2, .5, .6, x, .3, z + d / 2 + .3), bx(K, .6, .5, d, x - w / 2 - .3, .3, z), bx(K, .6, .5, d, x + w / 2 + .3, .3, z)); ins.push(bx(K, w, .3, d, x, .06, z)); });
  g.add(K.mesh(K.merge(rims), K.tri('k_mermer', 1.4, { tint: 0xf0ece4 })));
  g.add(K.mesh(K.merge(ins), K.tri('d_havuz', 1.2, { tint: 0xd8f0f2 })));
  const wm = K.water(0x6fb8b0, .78, [.006, .01], { color: 0x88c9c0 }); pools.forEach(([x, z, w, d]) => { const m = K.mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, .42, z), wm, false); K.anim(m, wm); g.add(m); });
  const sp = []; pools.forEach(([x, z, w, d]) => { for (let i = 0; i < (K.lite ? 3 : 5); i++) sp.push([x + (R() - .5) * w * .8, .9, z + (R() - .5) * d * .8]); }); K.steam(g, sp, 3.2, .35, 3.5);
  // hamam: kare gövde + kubbe + küçük kubbeler
  const hx = -6, hz = -14, hb = [bx(K, 12, 6, 9, hx, 3, hz), bx(K, 1.4, 1.2, 9.2, hx, 6.6, hz)];
  const dome = K.strip(new THREE.SphereGeometry(4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)); K.xf(dome, hx, 6, hz); hb.push(cy(K, 4.2, 4.2, 1, 20, hx, 6.5, hz));
  const sd = []; for (const dx of [-4.3, 4.3]) { const d = K.strip(new THREE.SphereGeometry(1.6, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2)); K.xf(d, hx + dx, 6, hz + 2.6); sd.push(d); }
  g.add(K.mesh(K.merge(hb), K.tri('k_kesme', 1.8, { tint: 0xeadfcd })));
  g.add(K.mesh(K.merge([dome, ...sd]), K.tri('y_kursun', 1.6, { tint: 0x9aa0a6, metal: .4 })));
  const ar = []; for (let i = 0; i < 3; i++) ar.push(bx(K, 1.6, 3, .1, hx - 3 + i * 3, 1.6, hz + 4.52, 0, 0x2c2420)); g.add(K.mesh(K.merge(ar), vcm(K, .6)));
  // şezlong + şemsiye
  const lo = [], um = []; for (let i = 0; i < 6; i++) { const x = -14 + i * 2.6, z = 13; lo.push(bx(K, .8, .15, 2, x, .45, z), bx(K, .8, .1, .9, x, .75, z - .9, 0), cy(K, .03, .03, .4, 4, x - .3, .2, z + .8), cy(K, .03, .03, .4, 4, x + .3, .2, z + .8)); if (i % 2 === 0) { um.push(cy(K, .05, .05, 2.6, 5, x + 1.3, 1.3, z - .3), cy(K, 0, 1.6, .5, 8, x + 1.3, 2.6, z - .3)); } }
  g.add(K.mesh(K.merge(lo), K.plain(0xf2efe8, .7))); g.add(K.mesh(K.merge(um), K.plain(0xd8d0c0, .8)));
  const tr = scatter(R, K.lite ? 8 : 14, (x, z) => Math.abs(x) > 19 || z < -20 || z > 17).map(([x, z]) => [x, H(x, z) * EF(x, z), z, R() * 6, .8 + R() * .4]);
  g.add(treeInst(K, tr, 5, [.22, .33, .13]));
  return { g, boxes: [{ x0: hx - 6, x1: hx + 6, z0: hz - 4.5, z1: hz + 4.5, h: 10 }], label: 12 };
};

// Teleferik: yamaçta alt ve üst istasyon, kuleler, halatlar, hareket eden kabinler, orman
B.cable = (K, o) => {
  const { THREE } = K, g = new THREE.Group(), R = rng(101);
  const H = (x, z) => Math.max(0, (14 - z) * .55) * sst(-26, 6, z) * (1 + (fbm(x * .07, z * .07, 3) - .5) * .4) + (ridge(x * .1, z * .1, 1) - .4) * 2 * sst(10, -10, z);
  g.add(K.mesh(land(K, H, { ao: .12, sn: (x, y, z, ny) => .85 + (fbm(x * .3, z * .3, 4) - .5) * .6 }), K.tri('d_toprak', 4, { vc: true, tint: 0xb4a68e, b: { ad: 'd_cim', sc: 4, tint: 0xa8c080 }, bs: 1 })));
  const A = [0, H(0, 17) * EF(0, 17), 17], Bp = [0, H(0, -19) * EF(0, -19), -19];
  const st = (p, s) => [bx(K, 7, 4, 6 * s, p[0], p[1] + 2, p[2]), bx(K, 8, .4, 7, p[0], p[1] + 4.2, p[2])];
  g.add(K.mesh(K.merge([...st(A, 1), ...st(Bp, 1)]), K.tri('d_beyazkaya', 2, { tint: 0xe0dcd4 })));
  const gl = [bx(K, 6.8, 2.2, .1, A[0], A[1] + 2.2, A[2] + 3.02), bx(K, 6.8, 2.2, .1, Bp[0], Bp[1] + 2.2, Bp[2] + 3.02)]; g.add(K.mesh(K.merge(gl), vcm(K, .1, .5)));
  const yA = A[1] + 3.6, yB = Bp[1] + 3.6, towers = [], T = [[0, -1], [0, 7]].map(([x, z]) => { const y = H(x, z) * EF(x, z), top = lerp(yB, yA, (z - Bp[2]) / (A[2] - Bp[2])) + 3; return [x, y, z, top]; });
  T.forEach(([x, y, z, top]) => { towers.push(rod(K, [x - 1.2, y, z], [x - .4, top, z], .25, 6), rod(K, [x + 1.2, y, z], [x + .4, top, z], .25, 6), bx(K, 4.4, .35, .5, x, top, z)); for (let k = 1; k < 4; k++) towers.push(bx(K, 2.4 - k * .4, .12, .12, x, y + (top - y) * k / 4, z)); });
  g.add(K.mesh(K.merge(towers), K.plain(0x8a9098, .4, .7)));
  const pts = [[A[0], yA, A[2]], ...T.map(t => [t[0], t[3], t[2]]).reverse(), [Bp[0], yB, Bp[2]]];
  const cab = []; for (const s of [-1.8, 1.8]) for (let i = 0; i < pts.length - 1; i++) cab.push(rod(K, [pts[i][0] + s, pts[i][1], pts[i][2]], [pts[i + 1][0] + s, pts[i + 1][1], pts[i + 1][2]], .04, 3));
  g.add(K.mesh(K.merge(cab), K.plain(0x222222, .5, .6)));
  // kabinler
  const cg = K.merge([K.paint(K.strip(new THREE.BoxGeometry(1.6, 1.7, 1.6)).translate(0, -2.6, 0), 0xd8402c), K.paint(K.strip(new THREE.BoxGeometry(1.64, .7, 1.64)).translate(0, -2.3, 0), 0x1a2a32), K.paint(K.strip(new THREE.CylinderGeometry(.05, .05, 1.8, 4)).translate(0, -.9, 0), 0x333333)]);
  const nC = K.lite ? 4 : 6, cars = new THREE.InstancedMesh(cg, vcm(K, .5, .2), nC); const q = new THREE.Object3D(), segL = [];
  let tot = 0; for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]); segL.push(l); tot += l; }
  const at = s => { s = ((s % tot) + tot) % tot; for (let i = 0; i < segL.length; i++) { if (s <= segL[i]) { const t = s / segL[i], a = pts[i], b = pts[i + 1]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; } s -= segL[i]; } return pts[pts.length - 1]; };
  const place = tm => { for (let i = 0; i < nC; i++) { const dir = i % 2 ? 1 : -1, s = (tm * 2.2 + i * tot / nC * 2) % (tot * 2), u = s < tot ? s : 2 * tot - s, p = at(u); q.position.set(p[0] + dir * 1.8, p[1], p[2]); q.updateMatrix(); cars.setMatrixAt(i, q.matrix); } cars.instanceMatrix.needsUpdate = true; };
  place(0); cars.frustumCulled = false; cars.onBeforeRender = () => place(performance.now() / 1000); g.add(cars);
  const tr = scatter(R, K.lite ? 16 : 30, (x, z) => Math.abs(x) > 5 && EF(x, z) > .5).map(([x, z]) => [x, H(x, z) * EF(x, z), z, R() * 6, .7 + R() * .4]);
  g.add(treeInst(K, tr, 8, [.18, .32, .12]));
  return { g, boxes: [{ x0: -4, x1: 4, z0: 14, z1: 20, h: A[1] + 4.5 }, { x0: -4, x1: 4, z0: -22, z1: -16, h: Bp[1] + 4.5 }], label: Bp[1] + 8 };
};

// Höyük: düz tepeli höyük, kazı açmaları, kerpiç duvarlar, koruma çatısı, kapı aslanları
B.mound = (K, o) => {
  const { THREE } = K, g = new THREE.Group(), R = rng(111), MH = 8;
  const pit = (x, z) => { const gx = x + 4, gz = z + 2; if (Math.abs(gx) > 9 || Math.abs(gz) > 7) return 0; const cx = Math.abs(((gx + 100) % 6) - 3), cz = Math.abs(((gz + 100) % 6) - 3); return sst(2.6, 2.3, Math.max(cx, cz)); };
  const H = (x, z) => { const r = Math.hypot(x / 21, z / 18); const m = MH * sst(1, .55, r) + (fbm(x * .15, z * .15, 2) - .5) * .8; return m - 1.6 * pit(x, z) * sst(.7, .5, r); };
  g.add(K.mesh(land(K, H, { ao: .2, aoR: 2, sn: (x, y, z, ny) => pit(x, z) > .3 ? 0 : (ny > .8 ? .9 : .5) + (fbm(x * .3, z * .3, 6) - .5) * .7 }), K.tri('d_toprak', 3, { vc: true, tint: 0xc9a98a, b: { ad: 'd_kuru', sc: 4, tint: 0xd8c898 }, bs: 1 })));
  // kerpiç duvar kalıntıları açmalarda
  const wl = []; for (let i = 0; i < 9; i++) { const gx = -9 + (i % 3) * 6 + 3 - 4, gz = -7 + Math.floor(i / 3) * 6 + 3 - 2, y = MH - 1.6; wl.push(bx(K, 3.8, .9 + R() * .5, .5, gx, y + .4, gz + (R() - .5) * 2), bx(K, .5, .8 + R() * .5, 2.6, gx + (R() - .5) * 2, y + .4, gz)); }
  g.add(K.mesh(K.merge(wl), K.tri('k_toprak', 1.2, { tint: 0xc08a64 })));
  // koruma çatısı
  const rf = [], cx = -4, cz = -2; for (const x of [-9, -3, 3, 9]) for (const z of [-7, 7]) rf.push(cy(K, .12, .12, 5, 6, cx + x, MH + 1, cz + z));
  rf.push(bx(K, 19, .15, .3, cx, MH + 3.5, cz - 7), bx(K, 19, .15, .3, cx, MH + 3.5, cz + 7));
  g.add(K.mesh(K.merge(rf), K.plain(0x8a8f96, .4, .7)));
  const mem = new THREE.PlaneGeometry(19, 15, 8, 6).rotateX(-Math.PI / 2); const mp = mem.attributes.position; for (let i = 0; i < mp.count; i++) mp.setY(i, MH + 3.5 + Math.cos(mp.getZ(i) / 7.5 * Math.PI / 2) * 1.2); mem.translate(cx, 0, cz); mem.computeVertexNormals();
  g.add(K.mesh(mem, K.plain(0xf2efe8, .7, 0, { side: THREE.DoubleSide })));
  // aslanlı kapı
  const lions = []; for (const s of [-1, 1]) { const x = 3 + s * 2.4, z = 15, y = H(x, z) * EF(x, z); lions.push(bx(K, 1.4, 1.2, 3, x, y + .6, z), bx(K, 1.2, 1.6, 1.1, x, y + 1.9, z + 1.1), bx(K, .9, .7, .8, x, y + 2.1, z + 1.8)); }
  g.add(K.mesh(K.merge(lions), K.tri('k_kesme', 1, { tint: 0xc8bba8 })));
  // ziyaretçi yolu
  const wd = []; for (let i = 0; i < 12; i++) { const z = 16 - i * 1.4, x = 3, y = H(x, z) * EF(x, z); wd.push(bx(K, 1.8, .12, 1.2, x, y + .1, z)); } g.add(K.mesh(K.merge(wd), K.tri('d_ahsap', 1, { tint: 0xb59474 })));
  return { g, boxes: [{ x0: -16, x1: 16, z0: -14, z1: 14, h: MH }], label: MH + 7 };
};

// Göbeklitepe: dairesel çukurlar, T biçimli dikilitaşlar, taş duvarlar, büyük koruma çatısı
B.gobekli = (K, o) => {
  const { THREE } = K, g = new THREE.Group(), R = rng(121), MH = 3.5;
  const enc = [[-6, -2, 6], [6, -5, 5.5], [3, 7, 5], [-9, 9, 4]];
  const pitF = (x, z) => { let p = 0; for (const [ex, ez, r] of enc) p = Math.max(p, sst(r + .6, r - .2, Math.hypot(x - ex, z - ez))); return p; };
  const H = (x, z) => MH * sst(26, 14, Math.hypot(x, z * 1.1)) + (fbm(x * .12, z * .12, 1) - .5) * 1.2 - (MH - .4) * pitF(x, z) * 1.0;
  g.add(K.mesh(land(K, H, { ao: .2, aoR: 2, sn: (x, y, z, ny) => pitF(x, z) > .3 ? 0 : .7 + (fbm(x * .3, z * .3, 2) - .5) * .8 }), K.tri('d_toprak', 3, { vc: true, tint: 0xd2b59a, b: { ad: 'd_kuru', sc: 4, tint: 0xdcca9a }, bs: 1 })));
  const stone = [], wall = [];
  enc.forEach(([ex, ez, r], ei) => {
    const n = Math.round(r * 1.6), y0 = .2;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + ei, x = ex + Math.cos(a) * (r - .5), z = ez + Math.sin(a) * (r - .5), hh = 2.6 + R() * .6;
      stone.push(bx(K, .5, hh, 1.1, x, y0 + hh / 2, z, -a), bx(K, .7, .7, 2.2, x - Math.cos(a) * .4, y0 + hh + .35, z - Math.sin(a) * .4, -a)); }
    for (const s of [-1, 1]) { const x = ex + s * 1.1, z = ez, hh = 4.6 + R() * .5; stone.push(bx(K, .6, hh, 1.4, x, y0 + hh / 2, z, .3), bx(K, .8, .9, 2.6, x, y0 + hh + .45, z, .3)); }
    // kuru duvar halkası
    for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, x = ex + Math.cos(a) * (r + .1), z = ez + Math.sin(a) * (r + .1); wall.push(bx(K, 1.6, MH - .4, .7, x, y0 + (MH - .4) / 2, z, -a + Math.PI / 2)); }
  });
  g.add(K.mesh(K.merge(stone), K.tri('d_kalker', 1.6, { tint: 0xf0e4cc })));
  g.add(K.mesh(K.merge(wall), K.tri('k_moloz', 1.4, { tint: 0xd9c6a8 })));
  const wd = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; wd.push(bx(K, 3.2, .15, 1.4, -1 + Math.cos(a) * 12.5, MH + .3, 2 + Math.sin(a) * 11, -a + Math.PI / 2)); }
  g.add(K.mesh(K.merge(wd), K.tri('d_ahsap', 1, { tint: 0xa88866 })));
  return { g, boxes: [{ x0: -16, x1: 14, z0: -12, z1: 16, h: 9 }], label: 12 };
};

// Ahlat: Selçuklu mezar taşları (şahideler), kümbet, arkada göl
B.ahlat = (K, o) => {
  const { THREE } = K, g = new THREE.Group(), R = rng(131);
  const H = (x, z) => .8 * fbm(x * .08, z * .08, 2) + (z > 0 ? 0 : 0) + sst(-15, -22, z) * -1;
  g.add(K.mesh(land(K, (x, z) => z < -17 ? .2 - sst(-17, -19, z) * .4 + .4 : H(x, z) + .5, { ao: .1, sn: (x, y, z) => .8 + (fbm(x * .4, z * .4, 3) - .5) * .9 }), K.tri('d_toprak', 3, { vc: true, tint: 0xb59a7a, b: { ad: 'd_kuru', sc: 3.5, tint: 0xc8c08a }, bs: 1 })));
  const lk = waterField(K, (x, z) => z < -16.5 ? .55 : null); const wm = K.water(0x2a5c7a, .9, [.006, .004], { color: 0x3a6c8c }); const lm = K.mesh(lk, wm, false); K.anim(lm, wm); g.add(lm);
  // şahide (tabanlı, sivri kemer başlıklı)
  const sh = new THREE.Shape(); sh.moveTo(-.55, 0); sh.lineTo(.55, 0); sh.lineTo(.55, 2.6); sh.quadraticCurveTo(.5, 3.1, 0, 3.4); sh.quadraticCurveTo(-.5, 3.1, -.55, 2.6); sh.lineTo(-.55, 0);
  const sg = new THREE.ExtrudeGeometry(sh, { depth: .28, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1, curveSegments: 4 }); K.strip(sg); sg.translate(0, 0, -.14);
  const relief = []; for (let k = 0; k < 4; k++) relief.push(K.strip(new THREE.BoxGeometry(.8, .12, .06)).translate(0, 1 + k * .38, .17)); relief.push(K.strip(new THREE.CircleGeometry(.28, 8)).translate(0, 2.75, .18));
  const stele = K.merge([sg, ...relief]);
  const list = []; for (let i = 0; i < (K.lite ? 40 : 70); i++) { const x = (R() - .5) * 42, z = -14 + R() * 34; if (Math.hypot(x - 10, z - 4) < 6) continue; const s = .8 + R() * .7; list.push([x, H(x, z) + .3, z, (R() - .5) * .5, s, s * (1 + R() * .6), (R() - .5) * .14, (R() - .5) * .14]); }
  g.add(K.inst(stele, K.tri('d_kumtasi', 1.2, { tint: 0xffffff }), list, (c, i) => c.setHSL(.05 + R() * .03, .45 + R() * .2, .78 + R() * .15)));
  // yatay sanduka taşları
  const sd = []; for (let i = 0; i < 18; i++) { const x = (R() - .5) * 40, z = -12 + R() * 30; sd.push(bx(K, .7, .5, 2, x, H(x, z) + .7, z, R() * .4)); } g.add(K.mesh(K.merge(sd), K.tri('d_kumtasi', 1.2, { tint: 0xc98a68 })));
  // kümbet: on iki köşe gövde + konik külah
  const kx = 10, kz = 4, ky = H(kx, kz) + .3, kb = [cy(K, 3.4, 3.4, 1, 12, kx, ky + .5, kz), cy(K, 3, 3, 6, 12, kx, ky + 4, kz), cy(K, 3.2, 3.2, .5, 12, kx, ky + 7.2, kz)];
  const kc = cy(K, .01, 3.2, 4, 12, kx, ky + 9.45, kz);
  g.add(K.mesh(K.merge(kb), K.tri('d_kumtasi', 1.4, { tint: 0xd49470 }))); g.add(K.mesh(kc, K.tri('k_kesme', 1.2, { tint: 0xb87a5a })));
  const dr = [bx(K, 1.2, 2.2, .3, kx, ky + 2.4, kz + 2.95, 0, 0x2a1c14)]; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; dr.push(bx(K, .25, 3.6, .1, kx + Math.sin(a) * 3.02, ky + 4.2, kz + Math.cos(a) * 3.02, a, 0xa86848)); }
  g.add(K.mesh(K.merge(dr), vcm(K, .8)));
  return { g, boxes: [{ x0: kx - 3.4, x1: kx + 3.4, z0: kz - 3.4, z1: kz + 3.4, h: 11.5 }], label: 14 };
};


export function build(THREE, tip, o, opt) {
  const K = kit(THREE, opt || {}), f = B[tip] || B.mountain; const r = f(K, o || {});
  r.g.traverse(q => { if (q.isMesh) { q.castShadow = q.castShadow !== false; q.receiveShadow = true; } });
  return r;
}
