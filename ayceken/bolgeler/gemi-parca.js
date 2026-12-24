// Gemi Mezarlığı · yapı kiti: köşe rengi pişirilmiş geometri yığını, tekne gövdesi (sıra tahta/sac), kaburga, güverte, yelken, halat; çarpışma kutuları aynı yüzeyden türetilir.
import * as THREE from '../vendor/three/three.module.min.js';
import { gurultu } from '../js/zemin.js';
const V3 = THREE.Vector3, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), yum = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
let tohum = 7; export const rs = (a = 0, b = 1) => { tohum = Math.imul(tohum ^ tohum >>> 15, 2246822519) + 0x6d2b79f5 | 0; let t = Math.imul(tohum ^ tohum >>> 13, 3266489917); return a + (b - a) * (((t ^ t >>> 16) >>> 0) / 4294967296); };
const C = new Map(), renk = h => { let c = C.get(h); if (!c) C.set(h, c = new THREE.Color(h)); return c; };

// ---- dokular (gri tonlu; renk köşeden gelir) ----
function tuval(n, ciz) { const c = document.createElement('canvas'); c.width = c.height = n; ciz(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const ahsapDoku = () => tuval(256, (x, n) => { x.fillStyle = '#d8d2cc'; x.fillRect(0, 0, n, n); for (let i = 0; i < 260; i++) { const y = rs(0, n), k = rs(.03, .16); x.strokeStyle = rs() < .6 ? `rgba(60,40,40,${k})` : `rgba(255,245,230,${k})`; x.lineWidth = rs(.5, 2.4); const f = Math.round(rs(1, 3)), g = rs(1, 5), o = rs(0, 6.3); x.beginPath(); for (let s = 0; s <= n; s += 8) x.lineTo(s, y + Math.sin(s / n * 6.283 * f + o) * g); x.stroke(); }
  for (let i = 0; i < 9; i++) { const a = rs(0, n), b = rs(0, n); for (let r = 7; r > 1; r -= 1.6) { x.strokeStyle = `rgba(50,30,30,${.42 - r * .04})`; x.lineWidth = 1; x.beginPath(); x.ellipse(a, b, r * 1.8, r, 0, 0, 6.3); x.stroke(); } } });
const pasDoku = () => tuval(512, (x, n) => { x.fillStyle = '#cfcac6'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 240; i++) { const a = rs(0, n), b = rs(0, n), r = rs(8, 60), g = x.createRadialGradient(a, b, 0, a, b, r), k = rs(.05, .3); g.addColorStop(0, rs() < .72 ? `rgba(176,84,36,${k})` : `rgba(38,30,44,${k})`); g.addColorStop(1, 'rgba(150,70,40,0)'); x.fillStyle = g; for (const [u, v] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) { x.save(); x.translate(u, v); x.fillRect(a - r, b - r, r * 2, r * 2); x.restore(); } }
  const p = n / 2; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const a = i * p + (j ? p / 2 : 0), b = j * p; x.strokeStyle = 'rgba(30,18,24,.6)'; x.lineWidth = 3; x.beginPath(); x.moveTo(a, b); x.lineTo(a, b + p); x.moveTo(0, b); x.lineTo(n, b); x.stroke(); x.strokeStyle = 'rgba(255,235,215,.3)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(a + 3, b); x.lineTo(a + 3, b + p); x.moveTo(0, b + 3); x.lineTo(n, b + 3); x.stroke();
    const per = (u, v) => { u = (u + n) % n; v = (v + n) % n; x.fillStyle = 'rgba(30,16,20,.55)'; x.beginPath(); x.arc(u + 1.5, v + 2, 5, 0, 6.3); x.fill(); x.fillStyle = '#e2d3c6'; x.beginPath(); x.arc(u, v, 3.8, 0, 6.3); x.fill(); if (rs() < .4) { const L = rs(14, 80), g = x.createLinearGradient(0, v, 0, v + L); g.addColorStop(0, 'rgba(150,66,28,.55)'); g.addColorStop(1, 'rgba(150,66,28,0)'); x.fillStyle = g; x.fillRect(u - 3, v, 6, L); } }; for (let s = 16; s < p; s += 32) { per(a + 13, b + s); per(a - 13, b + s); per(a + s, b + 13); per(a + s, b - 13); } } });

export function malzemeler(G) {
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o });
  const yel = { dolu: { value: 0 } }, yelken = std({ roughness: .95, flatShading: true });
  yelken.onBeforeCompile = s => { s.uniforms.uT = G.uniform.t; s.uniforms.uDolu = yel.dolu;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uDolu;attribute vec3 yel;attribute vec3 yon;varying vec3 vYel;')
      .replace('#include <begin_vertex>', 'vYel=yel;float ka=sin(3.1416*yel.x),kb=yel.y;vec3 transformed=position+yon*(ka*sin(2.4*kb)*(.25+uDolu*1.7+.18*uDolu*sin(uT*1.1+yel.z))+kb*(.32-.2*uDolu)*sin(uT*1.9+yel.x*5.+kb*4.+yel.z)+kb*.08*sin(uT*4.7+yel.x*11.-kb*6.));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vYel;float yh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float yn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(yh(i),yh(i+vec2(1,0)),f.x),mix(yh(i+vec2(0,1)),yh(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
{vec2 q=vYel.xy;float n=yn(q*vec2(6.,4.)+vYel.z*7.)*.65+yn(q*vec2(17.,13.)+vYel.z*3.)*.35;float kenar=min(q.x,1.-q.x);if(n>.8-.27*q.y*q.y||q.y>1.02-.5*yn(vec2(q.x*9.+vYel.z*5.,2.))*yn(vec2(q.x*2.5+vYel.z,7.))-.06*yn(vec2(q.x*40.,1.))||kenar<.03*yn(vec2(q.y*22.,vYel.z)))discard;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{float dk=(1.-smoothstep(.0,.018,abs(fract(vYel.x*5.)-.5)));diffuseColor.rgb*=1.-.28*dk;diffuseColor.rgb*=.82+.3*yn(vYel.xy*vec2(9.,30.));diffuseColor.rgb*=1.-.3*vYel.y;}`); };
  const fener = new THREE.MeshStandardMaterial({ color: 0x3a1608, emissive: 0xff7a35, emissiveIntensity: .35, roughness: .4 });
  const pencere = new THREE.MeshStandardMaterial({ color: 0x241820, emissive: 0xffa750, emissiveIntensity: .08, roughness: .3, side: THREE.DoubleSide });
  return { ahsap: std({ map: ahsapDoku(), roughness: .9 }), pas: std({ map: pasDoku(), roughness: .78, metalness: .15 }), boya: std({ roughness: .8 }), yelken, fener, pencere, dolu: yel.dolu };
}

// ---- geometri yığını: her anahtar tek mesh olur ----
export function yiginlar() {
  const Y = new Map(), al = k => { let y = Y.get(k); if (!y) Y.set(k, y = { p: [], n: [], c: [], u: [] }); return y; }, _n = new V3(), _a = new V3(), _b = new V3(), _m3 = new THREE.Matrix3(), _p = new V3();
  // Elle boyanmış his: yukarı bakan yüz sıcak ve açık, su altında kalan yer yosunlu/koyu, gelgit çizgilerinde tuz
  const boya = (y, c, px, py, pz, ny, k) => { const g = gurultu(px * .55 + py * .7, pz * .55 - py * .4), islak = 1 - yum(-2.6, 1.6, py + g * 1.4); let s = k * (.8 + .3 * g) * (ny > 0 ? 1 + .16 * ny : 1 + .34 * ny); const tuz = Math.max(0, 1 - Math.abs(py - .15 - g * .5) / .32) * .2 + Math.max(0, 1 - Math.abs(py - 4.05 - g * .35) / .2) * .12;
    y.c.push(c.r * s * (1 - .52 * islak) + tuz + .004, c.g * s * (1 - .3 * islak) + tuz * .98 + islak * .012, c.b * s * (1 - .42 * islak) + tuz * .95 + islak * .008); };
  const kose = (y, p, n, c, u, v, k) => { y.p.push(p.x, p.y, p.z); y.n.push(n.x, n.y, n.z); y.u.push(u, v); boya(y, c, p.x, p.y, p.z, n.y, k); };
  const S = {
    al, Y,
    // a,b,c,d saat yönü tersine; uv metre/ölçek
    dort(k, a, b, c, d, r, { uo = 0, vo = 0, us = 1, vs = 1, n = null, ton = 1, tonAlt = ton } = {}) { const y = al(k); r = renk(r); _n.crossVectors(_a.subVectors(b, a), _b.subVectors(d, a)); if (_n.lengthSq() < 1e-9) _n.crossVectors(_a.subVectors(c, b), _b.subVectors(d, b)); _n.normalize(); const na = n ? n[0] : _n, nb = n ? n[1] : _n, nc = n ? n[2] : _n, nd = n ? n[3] : _n, L = a.distanceTo(b) * us, W = a.distanceTo(d) * vs;
      kose(y, a, na, r, uo, vo, tonAlt); kose(y, b, nb, r, uo + L, vo, tonAlt); kose(y, c, nc, r, uo + L, vo + W, ton); kose(y, a, na, r, uo, vo, tonAlt); kose(y, c, nc, r, uo + L, vo + W, ton); kose(y, d, nd, r, uo, vo + W, ton); },
    uc(k, a, b, c, r, ton = 1) { S.dort(k, a, b, c, c, r, { ton }); },
    geo(k, g, m, r, { ton = 1, uv = 1 } = {}) { const y = al(k), t = g.index ? g.toNonIndexed() : g, P = t.attributes.position, N = t.attributes.normal, U = t.attributes.uv; r = renk(r); _m3.getNormalMatrix(m); for (let i = 0; i < P.count; i++) { _p.fromBufferAttribute(P, i).applyMatrix4(m); _n.fromBufferAttribute(N, i).applyMatrix3(_m3).normalize(); kose(y, _p, _n, r, U ? U.getX(i) * uv : 0, U ? U.getY(i) * uv : 0, ton); } },
    // pahlı kutu
    kutu(k, m, hx, hy, hz, r, { pah = .06, ton = 1, uv = .45 } = {}) { const ince = Math.min(hx, hy, hz) < .07, q = ince ? 0 : Math.min(pah, hx * .6, hy * .6, hz * .6), /* ince parçada pah görünmez */ P = (x, y, z) => new V3(x, y, z).applyMatrix4(m), o = { ton, us: uv, vs: uv, uo: rs(0, 3), vo: rs(0, 3) };
      for (const s of [1, -1]) { const f = (a, b, c, d) => s > 0 ? S.dort(k, a, b, c, d, r, o) : S.dort(k, b, a, d, c, r, o);
        f(P(-hx + q, s * hy, hz - q), P(hx - q, s * hy, hz - q), P(hx - q, s * hy, -hz + q), P(-hx + q, s * hy, -hz + q)); f(P(-hx + q, -hy + q, s * hz), P(hx - q, -hy + q, s * hz), P(hx - q, hy - q, s * hz), P(-hx + q, hy - q, s * hz)); f(P(s * hx, -hy + q, hz - q), P(s * hx, -hy + q, -hz + q), P(s * hx, hy - q, -hz + q), P(s * hx, hy - q, hz - q));
        if (!ince) for (const t of [1, -1]) { const g = (a, b, c, d) => s * t > 0 ? S.dort(k, a, b, c, d, r, { ...o, ton: ton * 1.12 }) : S.dort(k, b, a, d, c, r, { ...o, ton: ton * 1.12 });
          g(P(-hx + q, s * (hy - q), t * hz), P(hx - q, s * (hy - q), t * hz), P(hx - q, s * hy, t * (hz - q)), P(-hx + q, s * hy, t * (hz - q))); g(P(t * hx, s * (hy - q), hz - q), P(t * hx, s * (hy - q), -hz + q), P(t * (hx - q), s * hy, -hz + q), P(t * (hx - q), s * hy, hz - q)); g(P(s * (hx - q), -hy + q, t * hz), P(s * hx, -hy + q, t * (hz - q)), P(s * hx, hy - q, t * (hz - q)), P(s * (hx - q), hy - q, t * hz)); } } },
    // a→b silindir (direk, boru, halat). bukum: orta noktanın kayması
    boru(k, a, b, r0, r1, rk, { n = 8, seg = 1, sark = 0, kapak = true, ton = 1, uv = .4 } = {}) { const y = al(k), c = renk(rk), yn = new V3().subVectors(b, a).normalize(), e1 = Math.abs(yn.y) < .9 ? new V3(0, 1, 0).cross(yn).normalize() : new V3(1, 0, 0).cross(yn).normalize(), e2 = new V3().crossVectors(yn, e1), L = a.distanceTo(b), uo = rs(0, 5);
      const N = (i, h) => { const t = i / n * 6.2832; return new V3().addScaledVector(e1, Math.cos(t)).addScaledVector(e2, Math.sin(t)); }, O = h => new V3().lerpVectors(a, b, h).add(new V3(0, -sark * 4 * h * (1 - h), 0));
      for (let s = 0; s < seg; s++) { const h0 = s / seg, h1 = (s + 1) / seg, o0 = O(h0), o1 = O(h1), q0 = r0 + (r1 - r0) * h0, q1 = r0 + (r1 - r0) * h1; for (let i = 0; i < n; i++) { const n0 = N(i), n1 = N(i + 1), p = [o0.clone().addScaledVector(n0, q0), o0.clone().addScaledVector(n1, q0), o1.clone().addScaledVector(n1, q1), o1.clone().addScaledVector(n0, q1)], nn = [n0, n1, n1, n0], uu = [h0, h0, h1, h1], vv = [i, i + 1, i + 1, i]; for (const j of [0, 1, 2, 0, 2, 3]) kose(y, p[j], nn[j], c, uo + uu[j] * L * uv, vv[j] / n * 2, ton); } }
      if (kapak) for (let i = 0; i < n; i++) { const n0 = N(i), n1 = N(i + 1), oy = yn.clone().negate(); kose(y, b, yn, c, .5, .5, ton); kose(y, b.clone().addScaledVector(n0, r1), yn, c, .1, .1, ton); kose(y, b.clone().addScaledVector(n1, r1), yn, c, .1, .9, ton); kose(y, a, oy, c, .5, .5, ton); kose(y, a.clone().addScaledVector(n1, r0), oy, c, .1, .1, ton); kose(y, a.clone().addScaledVector(n0, r0), oy, c, .1, .9, ton); } },
    // yırtık yelken: sol üst, sağ üst, sol alt, sağ alt köşe; yon = rüzgâr yönü
    yelken(k, a, b, c, d, yon, r, faz) { const y = al(k); y.y ??= []; y.w ??= []; r = renk(r); const X = 14, Z = 12, P = (i, j) => { const u = i / X, v = j / Z; return new V3().lerpVectors(a, b, u).multiplyScalar(1 - v).addScaledVector(new V3().lerpVectors(c, d, u), v).add(new V3(0, -.35 * Math.sin(u * 9.42) ** 2 * (1 - v), 0)); };
      for (let j = 0; j < Z; j++) for (let i = 0; i < X; i++) for (const [p, q] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const v = P(i + p, j + q); y.p.push(v.x, v.y, v.z); y.n.push(yon.x, yon.y, yon.z); y.c.push(r.r, r.g, r.b); y.u.push(0, 0); y.y.push((i + p) / X, (j + q) / Z, faz); y.w.push(yon.x, yon.y, yon.z); } },
    bitir(grup, M, golgeli = () => false) { let uc = 0; for (const [k, y] of Y) { const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', f(y.p, 3)); g.setAttribute('normal', f(y.n, 3)); g.setAttribute('color', f(y.c, 3)); g.setAttribute('uv', f(y.u, 2)); if (y.y) { g.setAttribute('yel', f(y.y, 3)); g.setAttribute('yon', f(y.w, 3)); } const m = new THREE.Mesh(g, M[k.split('|').pop()]); m.name = 'gemi-' + k; m.castShadow = golgeli(k); m.receiveShadow = !/yelken|fener|pencere/.test(k); if (y.y) g.computeBoundingSphere(), g.boundingSphere.radius += 3; (y.hedef || grup).add(m); uc += y.p.length / 9; } return uc; },
  };
  return S;
}

// ---- tekne: yerel eksen x = enine (v), z = boyuna (u), y = güverteden yükseklik. egim: +u yönünde yükselir; yatik: +v yönünde yükselir (ikisinden biri 0 olmalı) ----
export function tekne(G, B, S, o) {
  const M = new THREE.Matrix4().makeTranslation(o.x, o.y, o.z).multiply(new THREE.Matrix4().makeRotationY(o.ry)).multiply(new THREE.Matrix4().makeRotationX(-Math.atan(o.egim || 0))).multiply(new THREE.Matrix4().makeRotationZ(Math.atan(o.yatik || 0)));
  const D = (v, y, u) => new V3(v, y, u).applyMatrix4(M), b = u => Math.max(.02, o.b(u)), kut = c => G.fizik.kutu({ ...c, x: B.dx(c.x), z: B.dz(c.z) }), yt = (u, k) => { const a = o.keel(u); return a + (o.rail(u) - a) * k; };
  const P = (yan, u, k, dis = 0) => D(yan * (b(u) * o.f(k, u) + dis), yt(u, k), u);
  const egim = o.egim || o.yatik || 0, kos = 1 / Math.hypot(1, egim);
  const T = { M, D, P, o, b,
    kY(yan, u, y) { let a = 0, c = 1; for (let i = 0; i < 30; i++) { const m = (a + c) / 2; P(yan, u, m).y < y ? a = m : c = m; } return (a + c) / 2; },
    // eğik güverteye birebir oturan çarpışma levhası
    levha(v0, v1, u0, u1, y, ek = {}) { const c = D((v0 + v1) / 2, y, (u0 + u1) / 2), hy = ek.hy ?? .22; delete ek.hy; const hv = Math.abs(v1 - v0) / 2, hu = Math.abs(u1 - u0) / 2; return kut(o.yatik ? { x: c.x, y: c.y - hy, z: c.z, hx: hu, hy, hz: hv * kos, ry: o.ry + Math.PI / 2, egim: o.yatik, tur: 'ahsap', ...ek } : { x: c.x, y: c.y - hy, z: c.z, hx: hv, hy, hz: hu * kos, ry: o.ry, egim: o.egim || 0, tur: 'ahsap', ...ek }); },
    // dört köşeden dik duvar kutusu
    duvarKose(q, kal = .16, ek = {}) { const [a, c, d, e] = q, dx = c.x + e.x - a.x - d.x, dz = c.z + e.z - a.z - d.z, l = Math.hypot(dx, dz) || 1, tx = dx / l, tz = dz / l; let mn = 1e9, mx = -1e9, un = 1e9, ux = -1e9, y0 = 1e9, y1 = -1e9; for (const p of q) { const n = p.x * tz - p.z * tx, u = p.x * tx + p.z * tz; mn = Math.min(mn, n); mx = Math.max(mx, n); un = Math.min(un, u); ux = Math.max(ux, u); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
      const n = (mn + mx) / 2, u = (un + ux) / 2; if (y1 < -3.6) return; return kut({ x: n * tz + u * tx, z: -n * tx + u * tz, y: (y0 + y1) / 2, hx: (mx - mn) / 2 + kal, hy: (y1 - y0) / 2, hz: (ux - un) / 2 + .04, ry: Math.atan2(tx, tz), tur: o.tur || 'ahsap', ...ek }); },
    // gövde: sıra tahta (bindirme) ya da sac. aciklik: [{yan,u0,u1,k0,k1}]
    govde({ us, ks, renk, ahsap = true, aciklik = [], bant = 4, kirikBas = 0, eksik = 0, carp = true, k0 = 0, kalin = .07, kb = null }) {
      const mat = o.ad + (ahsap ? '|ahsap' : '|pas'), ek = (L, a) => [...new Set([...L, ...a])].sort((x, y) => x - y), e = .05;
      for (const yan of [-1, 1]) { const A = aciklik.filter(q => q.yan === yan), U = ek(us, A.flatMap(q => [q.u0, q.u1])), K = ek(ks, A.flatMap(q => [q.k0, q.k1])).filter(k => k >= k0 && k <= 1), icte = (u, k) => A.some(q => u > q.u0 && u < q.u1 && k > q.k0 && k < q.k1);
        const N = (u, k) => { const a = P(yan, u, k), n = new V3().crossVectors(P(yan, u + e, k).sub(a), P(yan, u, Math.min(1.05, k + .02)).sub(a)).normalize(); return yan > 0 ? n : n.negate(); };
        for (let j = 0; j + 1 < K.length; j++) { const ka = K[j], kc = K[j + 1], uo = rs(0, 9), kay = kirikBas ? rs(-1.3, .7) * kirikBas : 0; let ton = rs(.8, 1.12);
          for (let i = 0; i + 1 < U.length; i++) { let ua = U[i], uc = U[i + 1]; const um = (ua + uc) / 2, km = (ka + kc) / 2; if (!i) ua += kay; if (icte(um, km)) { // kırık tahta uçları
              if (ahsap) for (const [bu, yn] of [[ua, 1], [uc, -1]]) if (!icte(bu - yn * .1, km)) { const L = rs(.1, .75) * yn; S.uc(mat, P(yan, bu, ka, .05), P(yan, bu, kc, .02), P(yan, bu + L, ka + (kc - ka) * rs(.2, .8), .05), renk(um, km), .75); } continue; }
            if (eksik && km > .35 && rs() < eksik) continue; if (i && ahsap && rs() < .3) ton = rs(.8, 1.12);
            const r = renk(um, km), h = ahsap ? kalin : 0, a = P(yan, ua, ka, h), c = P(yan, uc, ka, h), d = P(yan, uc, kc), f = P(yan, ua, kc), nn = [N(ua, ka), N(uc, ka), N(uc, kc), N(ua, kc)], op = { uo: uo + ua * .3, vo: ahsap ? uo : ka * 5.2, us: ahsap ? .3 : .25, vs: ahsap ? .9 : .25, ton, tonAlt: ton * (ahsap ? .78 : 1) };
            if (!ahsap) { op.uo = ua * .25; op.vo = yt(um, ka) * .25; } yan < 0 ? S.dort(mat, a, c, d, f, r, { ...op, n: nn }) : S.dort(mat, c, a, f, d, r, { ...op, uo: -op.uo, n: [nn[1], nn[0], nn[3], nn[2]] });
            if (ahsap && j) S.dort(mat, P(yan, ua, ka), P(yan, uc, ka), c, a, r, { ton: ton * .5, us: .3, vs: .9 }); } }
        if (carp) { const adim = 2.6, u0 = us[0], u1 = us[us.length - 1], n = Math.ceil((u1 - u0) / adim), cu = ek(Array.from({ length: n + 1 }, (_, i) => u0 + (u1 - u0) * i / n), A.flatMap(q => [q.u0, q.u1])), kt = Math.max(k0, T.kY(yan, 0, -3.5)), /* karina çamurun altında: oradan başla ki kutular ambarın içini doldurmasın */ ck = ek(kb || Array.from({ length: bant + 1 }, (_, i) => kt + (1 - kt) * i / bant), A.flatMap(q => [q.k0, q.k1])).filter(k => k <= 1 && k >= kt);
          for (let i = 0; i + 1 < cu.length; i++) for (let j = 0; j + 1 < ck.length; j++) if (!icte((cu[i] + cu[i + 1]) / 2, (ck[j] + ck[j + 1]) / 2)) T.duvarKose([P(yan, cu[i], ck[j]), P(yan, cu[i + 1], ck[j]), P(yan, cu[i], ck[j + 1]), P(yan, cu[i + 1], ck[j + 1])]); } } },
    // enine perde / kıç aynası. kapi: {v0,v1,y1} (yerel y0'dan y1'e boşluk)
    perde(u, k0, k1, sira, renk, { ahsap = true, carp = true, bant = 3, dis = 1 } = {}) { const mat = o.ad + (ahsap ? '|ahsap' : '|pas'); for (let j = 0; j < sira; j++) { const a = k0 + (k1 - k0) * j / sira, c = k0 + (k1 - k0) * (j + 1) / sira, p = [P(-1, u, a), P(1, u, a), P(1, u, c), P(-1, u, c)], op = { us: .3, vs: ahsap ? .9 : .3, uo: rs(0, 9), vo: ahsap ? rs(0, 9) : a * 3, ton: ahsap ? rs(.7, 1.05) : 1 }; dis > 0 ? S.dort(mat, p[0], p[1], p[2], p[3], renk, op) : S.dort(mat, p[1], p[0], p[3], p[2], renk, op); }
      if (carp) for (let j = 0; j < bant; j++) { const a = k0 + (k1 - k0) * j / bant, c = k0 + (k1 - k0) * (j + 1) / bant; T.duvarKose([P(-1, u, a), P(1, u, a), P(-1, u, c), P(1, u, c)]); } },
    // güverte tahtaları + çarpışma. gen(u): yarı genişlik. kesik: uçta kırık tahta
    guverte({ u0, u1, y = 0, renk, gen, tahta = .5, adim = 2.5, ek = {}, kesik = 0, pas = false, alt = .16, yarik = .035 }) { const mat = o.ad + (pas ? '|pas' : '|ahsap'), n = Math.max(1, Math.ceil((u1 - u0) / adim)), W = Math.max(...Array.from({ length: n + 1 }, (_, i) => gen(u0 + (u1 - u0) * i / n)));
      if (pas) { for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, c = u0 + (u1 - u0) * (i + 1) / n, ga = gen(a), gc = gen(c), us = .25; const kn = [[-1, 0], [0, 1]]; for (const [s, t] of kn) { const p = [D(s * ga, y, a), D(t * ga, y, a), D(t * gc, y, c), D(s * gc, y, c)]; S.dort(mat, p[1], p[0], p[3], p[2], renk, { us, vs: us, vo: a * .25 }); } S.dort(mat, D(-ga, y - alt, a), D(ga, y - alt, a), D(gc, y - alt, c), D(-gc, y - alt, c), renk, { us, vs: us, ton: .5 }); } }
      else for (let v = -W; v < W - .05; v += tahta) { const v1 = Math.min(W, v + tahta - yarik), kay = kesik ? rs(-1.1, .5) * kesik : 0; let ton = rs(.82, 1.12); for (let i = 0; i < n; i++) { let a = u0 + (u1 - u0) * i / n, c = u0 + (u1 - u0) * (i + 1) / n; if (!i) a += kay; const ga = gen(Math.max(u0, a)), gc = gen(c), q = (x, g) => clamp(x, -g, g), p = [q(v, ga), q(v1, ga), q(v1, gc), q(v, gc)]; if (p[1] - p[0] < .02 && p[2] - p[3] < .02) continue; if (rs() < .35) ton = rs(.82, 1.12); const h = rs(-.012, .012);
          S.dort(mat, D(p[0], y + h, a), D(p[3], y + h, c), D(p[2], y + h, c), D(p[1], y + h, a), renk, { us: .3, vs: .9, uo: v + a * .3, vo: v * 3, ton }); S.dort(mat, D(p[1], y - alt, a), D(p[2], y - alt, c), D(p[3], y - alt, c), D(p[0], y - alt, a), renk, { us: .3, vs: .9, ton: ton * .5 }); if (!i) S.dort(mat, D(p[0], y - alt, a), D(p[0], y + h, a), D(p[1], y + h, a), D(p[1], y - alt, a), renk, { ton: .8 }); } }
      for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, c = u0 + (u1 - u0) * (i + 1) / n, g = (gen(a) + gen(c)) / 2; if (g > .3) T.levha(-g, g, a, c, y, { ...ek }); } },
    kaburga(yan, u, k0, k1, w = .16, renk = 0x6b5346, { seg = 7, ic = .3, mat = '|ahsap', carp = 0 } = {}) { const nok = []; for (let i = 0; i <= seg; i++) { const k = k0 + (k1 - k0) * i / seg, x = Math.max(.02, b(u) * o.f(k, u) - ic), y = yt(u, k), h = w * (1.15 - .45 * i / seg); nok.push([D(yan * (x - h), y, u - h * .8), D(yan * (x - h), y, u + h * .8), D(yan * (x + h), y, u + h * .8), D(yan * (x + h), y, u - h * .8)]); }
      for (let i = 0; i < seg; i++) for (let j = 0; j < 4; j++) { const a = nok[i][j], c = nok[i][(j + 1) % 4], d = nok[i + 1][(j + 1) % 4], e = nok[i + 1][j]; yan > 0 ? S.dort(o.ad + mat, a, c, d, e, renk, { us: .5, vs: .5, ton: rs(.85, 1.1) }) : S.dort(o.ad + mat, c, a, e, d, renk, { us: .5, vs: .5, ton: rs(.85, 1.1) }); } const s = nok[seg]; S.dort(o.ad + mat, s[0], s[1], s[2], s[3], renk, { ton: 1.15 });
      if (carp) for (let i = 0; i < carp; i++) { const q = k => { const x = b(u) * o.f(k, u) - ic, y = yt(u, k); return [D(yan * x, y, u - w), D(yan * x, y, u + w)]; }, a = q(k0 + (k1 - k0) * i / carp), c = q(k0 + (k1 - k0) * (i + 1) / carp); T.duvarKose([...a, ...c], w * .8); } },
    // gemi yerelinde yön matrisi
    yer(v, y, u, rx = 0, ry = 0, rz = 0) { return M.clone().multiply(new THREE.Matrix4().makeTranslation(v, y, u)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'))); },
    // eksene dik kutu çarpışması (yerel merkez, yarı boy)
    kutuCarp(v, y0, y1, u, hv, hu, ek = {}) { const a = D(v, y0, u), c = D(v, y1, u); return kut({ x: (a.x + c.x) / 2, z: (a.z + c.z) / 2, y: (a.y + c.y) / 2, hx: hv, hz: hu, hy: (c.y - a.y) / 2, ry: o.ry, tur: 'ahsap', ...ek }); },
  }; return T;
}
// iki nokta arasında yürünür rampa kutusu (üst yüz a→b doğrusu)
export function rampa(G, B, a, b, yari, ek = {}) { const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), hy = .15; return G.fizik.kutu({ x: B.dx((a.x + b.x) / 2), y: (a.y + b.y) / 2 - hy, z: B.dz((a.z + b.z) / 2), hx: yari, hy, hz: l / 2, ry: Math.atan2(dx, dz), egim: (b.y - a.y) / l, tur: 'ahsap', ...ek }); }
