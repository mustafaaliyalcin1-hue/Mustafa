// AYÇEKEN · düşman yöneticisi: doğurma, uyutma, ortak yapay zekâ (devriye/fark/dönüş), yol bulma, mermi ve şok halkası havuzları, model kiti (K).
// Türler ayrı dosyada (dusman-<tur>.js): kur(G,K) → { can,r,h,orta,gorus,yuru,kos,inci,patla,yap(),basla?(d),zeka(d,dt),poz(d,dt),vur?(d,m,yon,kaynak)→kabul edilen hasar|false }
// Çevrim içi (cevrim-dusman.js): ag kancası doluyken d.kukla olan düşmanı başkası yönetir; tür ayrıca kukla?(d,dt,öncekiHal|null), ek?(d)→sayılar, ekAl?(d,sayılar) verir.
import * as THREE from '../vendor/three/three.module.min.js';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { BOLGE } from './veri.js';
import * as tuzcuk from './dusman-tuzcuk.js';
import * as murek from './dusman-murek.js';
import * as pasli from './dusman-pasli.js';
import * as cirpi from './dusman-cirpi.js';
const V3 = THREE.Vector3, { sin, cos, abs, min, max, hypot, atan2, PI } = Math, UYKU = 60;
const kis = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, yum = v => (v = kis(v), v * v * (3 - 2 * v)), aciFark = a => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; };

// ---------- Model kiti ----------
function kit(G) {
  let tohum = 7; const ras = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647, c1 = new THREE.Color(), c2 = new THREE.Color(), c3 = new THREE.Color(), va = new V3(), vb = new V3(), YUK = new V3(0, 1, 0), Q = new THREE.Quaternion();
  const K = {
    THREE, kis, yum, aciFark, ras, tohumla: n => { tohum = n; },
    yer(g, p, r, s) { if (s) typeof s === 'number' ? g.scale(s, s, s) : g.scale(...s); if (r) { r[2] && g.rotateZ(r[2]); r[0] && g.rotateX(r[0]); r[1] && g.rotateY(r[1]); } if (p) g.translate(...p); return g; },
    // Boya: alttan üste renk geçişi + üst yüz aydınlığı + yüzey sapması. duz: köşeli (kristal) yüzey. parla/esne: sayı ya da f(x,y,z)
    boya(g, alt, ust, o = {}) {
      g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); if (o.duz) g.computeVertexNormals(); g.computeBoundingBox();
      const P = g.attributes.position, N = g.attributes.normal, n = P.count, C = new Float32Array(n * 3), L = new Float32Array(n), E = new Float32Array(n), y0 = o.y0 ?? g.boundingBox.min.y, y1 = o.y1 ?? g.boundingBox.max.y, s = o.sapma ?? .12; c1.set(alt); c2.set(ust); let y = 1;
      for (let i = 0; i < n; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i); if (o.duz) { if (i % 3 === 0) y = 1 + (ras() - .5) * 2 * s; } else y = 1 + sin(X * 17 + Y * 9) * sin(Z * 15 - Y * 13) * s;
        c3.copy(c1).lerp(c2, yum((Y - y0) / (y1 - y0 || 1))).multiplyScalar(y * (.9 + .22 * N.getY(i))); o.f?.(c3, X, Y, Z, N.getX(i), N.getY(i), N.getZ(i)); C[i * 3] = c3.r; C[i * 3 + 1] = c3.g; C[i * 3 + 2] = c3.b;
        L[i] = typeof o.parla === 'function' ? o.parla(X, Y, Z) : o.parla || 0; E[i] = typeof o.esne === 'function' ? o.esne(X, Y, Z) : o.esne || 0; }
      g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('parla', new THREE.BufferAttribute(L, 1)); g.setAttribute('esne', new THREE.BufferAttribute(E, 1)); return g; },
    birlestir: l => { const g = mergeGeometries(l); l.forEach(x => x.dispose()); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.25; return g; },
    torna: (p, n = 12, f) => { const g = new THREE.LatheGeometry(p.map(a => new THREE.Vector2(max(0, a[0]), a[1])), n); if (f) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { va.fromBufferAttribute(P, i); f(va, atan2(va.x, va.z)); P.setXYZ(i, va.x, va.y, va.z); } g.computeVertexNormals(); } return g; },
    // a→b arasına +y eksenli geometri oturt (boyu 1 varsayılır)
    arasi(g, a, b, rs = 1) { va.set(...a); vb.set(...b).sub(va); const L = vb.length(); g.scale(rs, L, rs); g.applyQuaternion(Q.setFromUnitVectors(YUK, vb.normalize())); g.translate(...a); return g; },
    // Kristal: altıgen gövde, sivri uç; boyu 1, taban y=0
    kristal: (r = .15, n = 6, omuz = .68, dip = .75) => { const g = K.torna([[0, 0], [r * dip, 0], [r, omuz * .5], [r * .92, omuz], [0, 1]], n); const k = r * .3 * (ras() - .5), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > .99) P.setX(i, k); return g; },
    cubuk: (a, b, r0, r1 = r0, n = 8) => K.arasi(new THREE.CylinderGeometry(r1, r0, 1, n, 1).translate(0, .5, 0), a, b),
    // Pahlı kutu
    kutu(w, h, d, p = .04) { const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) { va.fromBufferAttribute(P, i); const s = (v, H) => abs(v) < H * .5 ? v / (H / 3) * (H - p) : v; va.set(s(va.x, w / 2), s(va.y, h / 2), s(va.z, d / 2)); const kx = kis(va.x, -w / 2 + p, w / 2 - p), ky = kis(va.y, -h / 2 + p, h / 2 - p), kz = kis(va.z, -d / 2 + p, d / 2 - p); vb.set(va.x - kx, va.y - ky, va.z - kz); const say = (abs(vb.x) > 1e-5) + (abs(vb.y) > 1e-5) + (abs(vb.z) > 1e-5); if (say > 1) vb.setLength(p); P.setXYZ(i, kx + vb.x, ky + vb.y, kz + vb.z); } g.computeVertexNormals(); return g; },
    // İncelen boru: noktalardan eğri, r(t) yarıçap
    boru(nok, r, bolum = 12, n = 7) { const e = new THREE.CatmullRomCurve3(nok.map(p => new V3(...p))), f = e.computeFrenetFrames(bolum), P = [], I = []; for (let i = 0; i <= bolum; i++) { const t = i / bolum, m = e.getPoint(t), R = typeof r === 'function' ? r(t) : r; for (let j = 0; j <= n; j++) { const a = j / n * 2 * PI, k = -cos(a), s = sin(a), N = f.normals[i], B = f.binormals[i]; P.push(m.x + R * (k * N.x + s * B.x), m.y + R * (k * N.y + s * B.y), m.z + R * (k * N.z + s * B.z)); if (i && j) { const w = n + 1, a1 = w * (i - 1) + j - 1, b1 = w * i + j - 1, c = w * i + j, d = w * (i - 1) + j; I.push(a1, b1, d, b1, c, d); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; },
    // Ortak malzeme: tepe rengi + 'parla' özniteliğiyle ışıma + 'esne' ile salınım + kenar ışığı. [normal, vuruş anı] ikilisi döner
    malzeme(o = {}) { const yap = vur => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.puruz ?? .7, metalness: o.metal ?? 0, side: o.cift ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.seffaf, opacity: o.seffaf || 1, depthWrite: !o.seffaf }), kenar = new THREE.Color(o.kenar ?? 0x4a5fa8).multiplyScalar(o.kenarGuc ?? .5);
      m.onBeforeCompile = s => { s.uniforms.uT = G.uniform.t; s.uniforms.uKenar = { value: kenar }; s.uniforms.uVur = { value: vur };
        s.vertexShader = 'attribute float parla;attribute float esne;varying float vParla;uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvParla=parla;float fz=modelMatrix[3].x*1.7+modelMatrix[3].z*2.3;transformed+=esne*vec3(sin(uT*2.7+position.y*3.1+position.x*2.+fz),.4*sin(uT*3.7+position.x*4.+fz),cos(uT*2.2+position.y*2.7+position.z*2.+fz))*.17;');
        s.fragmentShader = 'varying float vParla;uniform vec3 uKenar;uniform float uVur;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vParla;').replace('#include <opaque_fragment>', `float kn=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.6);outgoingLight+=uKenar*kn;${o.seffaf ? 'diffuseColor.a=min(1.,diffuseColor.a+kn*.6);' : ''}outgoingLight=mix(outgoingLight,vec3(1.5,1.25,1.1),uVur);\n#include <opaque_fragment>`); };
      return m; }; return [yap(0), yap(.8)]; },
    // Göz: ışıyan yuvarlak + koyu dikey gözbebeği. l: [geometri, koyu mu]
    gozler: l => K.birlestir(l.map(([g, koyu]) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(koyu ? .02 : 1), 3)); return g; })),
    goz: { sakin: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(0xffb14a).multiplyScalar(1.5) }), kizgin: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(0xff4a3a).multiplyScalar(2.4) }), sersem: new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x7f8fd0 }) },
    mesh(g, m, ust, golge) { const x = new THREE.Mesh(g, m[0] || m); x.userData.ikili = m[0] ? m : null; x.castShadow = !!golge; x.receiveShadow = !!m[0] && !m[0].transparent; ust?.add(x); return x; },
  };
  return K;
}

export function kur(G) {
  const K = kit(G), F = G.fizik, liste = [], uyanik = [], kok = new THREE.Group(), o = new V3(), y = new V3(), kon = new THREE.Frustum(), mat4 = new THREE.Matrix4(), kure = new THREE.Sphere(); kok.name = 'dusmanlar'; G.sahne.add(kok);
  let P = G.oyuncu?.pos || new V3(), sonSaldiri = 0, zaman = 0, kontrolT = 0, ag = null;
  const bos = () => G.durum.can <= 0 || !!ag && G.mod !== 'oyun', YERNO = Object.keys(BOLGE);   // bos: saldırılacak oyuncu yok
  const SES = { sektir: ['ay_vur', 1.3], murekPat: ['murek_hasar', .75], sapla: ['tuzcuk_hasar', .7], metalTik: ['pasli_hasar', 1.35], pasliAcil: ['pasli_hasar', .7], pasliVur: ['kap', .6], pasliAdim: ['pasli_hasar', .5], cizirti: ['sicrama', 1.5], murekKara: ['murek_hasar', .6], murekCirpin: ['sicrama', 1.2] },
    ses = (ad, d, x) => { const e = SES[ad]; G.ses?.cal?.(e ? e[0] : ad, { pos: d.pos || d, perde: e ? e[1] : 1, ara: .12, ...x }); };

  // ---------- Havuzlar: şok halkası/hedef işareti, sersem tacı, mürekkep mermisi ----------
  const halkaG = K.torna([[.8, .02], [.93, .1], [1, .3], [1.05, .02]], 40); { const p = halkaG.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const v = [.12, .5, 1, .1][i % 4]; c.push(v, v, v); } halkaG.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  const halkalar = [...Array(6)].map(() => { const m = new THREE.Mesh(halkaG, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.visible = false; kok.add(m); return { m, sure: 0, t: 0 }; });
  const halka = (x, h, z, R, sure, renk, isaret, hasar = 0, kim = null) => { const a = halkalar.find(a => a.t >= a.sure) || halkalar[0]; a.t = 0; a.sure = sure; a.R = R; a.isaret = isaret; a.hasar = hasar; a.kim = kim; a.m.position.set(x, h + .04, z); a.m.material.color.set(renk); a.m.visible = true; a.m.scale.setScalar(.01); return a; };
  const tacG = K.birlestir([0, 1, 2, 3, 4].map(i => { const a = i / 5 * 2 * PI, r = i % 2 ? .055 : .08; return new THREE.OctahedronGeometry(r).translate(sin(a) * .42, (i % 2) * .06, cos(a) * .42); }));
  const taclar = [...Array(5)].map(() => { const m = new THREE.Mesh(tacG, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc860).multiplyScalar(1.8) })); m.visible = false; kok.add(m); return m; });
  const topM = K.malzeme({ puruz: .12, kenar: 0x8f6bff, kenarGuc: 1.6 }), topG = K.birlestir([K.boya(new THREE.IcosahedronGeometry(.24, 2), 0x0d0a2a, 0x2b1d66, { esne: .5 }), ...[0, 1, 2].map(i => K.boya(K.yer(new THREE.IcosahedronGeometry(.11 - i * .025, 1), [sin(i * 2) * .06, .05, -.27 - i * .15]), 0x1a1246, 0x5b3fb0, { esne: .6 }))]);
  const toplar = [...Array(12)].map(() => { const m = K.mesh(topG, topM, kok); m.visible = false; const t = { m, pos: m.position, vel: new V3(), t: 0, aktif: false, kim: null, bizim: false };
    t.hedef = { pos: t.pos, r: .55, h: .5, tur: 'mermi', aktif: false, kilit: false, hasarAl(n, yon, kaynak) { if (!t.aktif || t.bizim) return false; ag?.sekti(t); t.bizim = true; t.t = 0; const k = t.kim; if (k && !k.olu) t.vel.set(k.pos.x - t.pos.x, k.pos.y + k.T.orta - t.pos.y, k.pos.z - t.pos.z).setLength(17); else t.vel.multiplyScalar(-1.6); t.takip = k; G.efekt?.patlat?.(t.pos, 'ay'); ses('sektir', t.pos); return true; } }; G.hedefler.push(t.hedef); return t; });
  const topBitir = (t, ef = true) => { t.aktif = t.m.visible = t.hedef.aktif = false; if (ef) { G.efekt?.patlat?.(t.pos, 'murekkep'); ses('murekPat', t.pos); } };
  function mermiler(dt) { for (const t of toplar) { if (!t.aktif) continue; t.t += dt;
    if (t.bizim && t.takip && !t.takip.olu) { const k = t.takip; o.set(k.pos.x - t.pos.x, k.pos.y + k.T.orta - t.pos.y, k.pos.z - t.pos.z).setLength(17); t.vel.lerp(o, min(1, dt * 8)); } else if (!t.bizim) t.vel.y -= t.g * dt;
    const v = t.vel.length(), yol = v * dt; o.copy(t.vel).divideScalar(v || 1); const vurdu = F.isin(t.pos, o, yol + .2, .05) < yol + .15; t.pos.addScaledVector(t.vel, dt); t.m.lookAt(o.add(t.pos)); t.m.scale.setScalar(1 + sin(t.t * 19) * .08);
    if (t.bizim) { for (const d of uyanik) if (!d.olu && hypot(d.pos.x - t.pos.x, d.pos.y + d.T.orta - t.pos.y, d.pos.z - t.pos.z) < d.T.r + .45) { d.hedef.hasarAl(2, y.copy(t.vel).normalize(), 'ay'); topBitir(t); break; } if (!t.aktif) continue; }
    else if (hypot(P.x - t.pos.x, P.z - t.pos.z) < .62 && t.pos.y > P.y - .2 && t.pos.y < P.y + 1.65) { G.oyuncu.hasarAl?.(1, t.pos); topBitir(t); continue; }
    if (t.pos.y < G.gelgit.seviye && t.vel.y < 0) { G.su?.sicrat?.(t.pos.x, t.pos.z, .6); topBitir(t); } else if (vurdu || t.pos.y < F.yukseklik(t.pos.x, t.pos.z) || t.t > 5) topBitir(t); } }

  // ---------- Ortak yapay zekâ araçları ----------
  Object.assign(K, { F, liste, uyanik, ses, halka, P: () => P,
    hal(d, h) { if (d.kuru) return; d.eski = d.hal; d.hal = h; d.ht = 0; d.vurdu = false; },
    don(d, a, hiz, dt) { const f = aciFark(a - d.yon), m = hiz * dt; d.yon = aciFark(d.yon + kis(f, -m, m)); return abs(f); },
    bak(d, hiz, dt) { return K.don(d, atan2(P.x - d.pos.x, P.z - d.pos.z), hiz, dt); },
    gordu(d) { const T = d.T; if (d.u > T.gorus || abs(P.y - d.pos.y) > (T.dikey || 4.5) || bos()) return false; if (d.u > 4.5 && abs(aciFark(atan2(P.x - d.pos.x, P.z - d.pos.z) - d.yon)) > 1.5) return false; return K.acik(d); },
    acik(d) { o.set(d.pos.x, d.pos.y + d.T.orta, d.pos.z); y.set(P.x - o.x, P.y + 1 - o.y, P.z - o.z); const L = y.length(); return L < .5 || F.isin(o, y.divideScalar(L), L, 0) > L - .6; },
    // Aynı anda en çok 2 saldıran; saldırı başlangıçları arasında nefes payı
    izin(d) { if (d.bekle > 0 || zaman - sonSaldiri < .55 || bos()) return false; let n = 0; for (const e of uyanik) if (e !== d && !e.olu && (e.hal === 'hazir' || e.hal === 'saldir')) n++; if (n >= 2) return false; sonSaldiri = zaman; return true; },
    sersemMi: d => d.hal === 'sersem' || d.hal === 'sapli' || d.hal === 'cirpin',
    mesafeEv: d => hypot(d.pos.x - d.ev.x, d.pos.z - d.ev.z),
    birak(d) { if (d.u > d.T.gorus * 1.7 || K.mesafeEv(d) > d.alan + 17 || abs(P.y - d.pos.y) > (d.T.dikey || 4.5) + 4 || bos()) { K.hal(d, 'don'); return true; } return false; },
    uygun(d, x, z) { const g = F.zemin(x, z, d.pos.y + .3, .2).y; return g > d.pos.y - 1.1 && !(d.T.suKac && g < max(G.gelgit.seviye, G.gelgit.hedef) - .12); },
    // Hedefe yürü: engel/uçurum/su varsa yelpaze gibi yan yönleri dener. true = vardı
    git(d, hx, hz, hiz, dt, dondur = 6) { const dx = hx - d.pos.x, dz = hz - d.pos.z, l = hypot(dx, dz); if (l < .35) { K.dur(d, dt); return true; }
      if ((d.yolT -= dt) <= 0) { d.yolT = .12 + Math.random() * .06; const a = atan2(dx, dz), u = min(1.5 + d.T.r, l + .3); d.yol = null; for (const s of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.2]) { const b = a + s * d.taraf; if (K.uygun(d, d.pos.x + sin(b) * u, d.pos.z + cos(b) * u) && K.uygun(d, d.pos.x + sin(b) * u * .5, d.pos.z + cos(b) * u * .5)) { o.set(d.pos.x, d.pos.y + .75, d.pos.z); y.set(sin(b), 0, cos(b)); if (F.isin(o, y, u + .3, .2) > u) { d.yol = b; if (s < 0) d.taraf *= -1; break; } } } if (d.yol === null) d.tikali += .15; else d.tikali = max(0, d.tikali - .05); }
      if (d.yol === null) { K.dur(d, dt); return false; } const k = min(1, dt * 7); d.vel.x += (sin(d.yol) * hiz - d.vel.x) * k; d.vel.z += (cos(d.yol) * hiz - d.vel.z) * k; if (dondur) K.don(d, d.yol, dondur, dt); return false; },
    dur(d, dt, k = 9) { const s = max(0, 1 - k * dt); d.vel.x *= s; d.vel.z *= s; },
    // Yerçekimi + ayrışma + çarpışma. serbest: atılmada uçurum koruması yok
    fizik(d, dt, serbest) { const x = d.pos.x, h = d.pos.y, z = d.pos.z, yer = d.yerde; d.vel.y -= 20 * dt; d.vel.x += d.ix; d.vel.z += d.iz; F.hareket(d, dt); d.vel.x -= d.ix; d.vel.z -= d.iz; if (yer && !d.yerde && !serbest && h - F.zemin(d.pos.x, d.pos.z, h, .2).y > 1.1) { d.pos.set(x, h, z); d.vel.set(0, 0, 0); d.yerde = true; } },
    devriyeNokta(d) { if (d.nokta) { d.ni = (d.ni + 1) % d.nokta.length; return d.dn = d.nokta[d.ni]; } const a = Math.random() * 2 * PI, r = d.alan * (.35 + Math.random() * .65); return d.dn = [d.ev.x + sin(a) * r, d.ev.z + cos(a) * r]; },
    // devriye / fark / don halleri; ilgilendiyse true
    temel(d, dt) { const T = d.T, git = T.git || K.git;
      if (d.hal === 'devriye') { if (d.bekl > 0) { d.bekl -= dt; K.dur(d, dt); } else if (git(d, d.dn[0], d.dn[1], T.yuru, dt) || d.tikali > 1 || d.ht > 9) { d.bekl = .8 + Math.random() * 2; d.ht = d.tikali = 0; K.devriyeNokta(d); }
        if ((d.gozT -= dt) <= 0) { d.gozT = .22; if (K.gordu(d)) K.alarm(d); } return true; }
      if (d.hal === 'fark') { K.dur(d, dt); K.bak(d, 9, dt); if (d.ht > .55) K.hal(d, 'kovala'); return true; }
      if (d.hal === 'don') { if (git(d, d.ev.x, d.ev.z, T.kos * .7, dt) || K.mesafeEv(d) < max(2, d.alan * .5)) { K.hal(d, 'devriye'); K.devriyeNokta(d); } else if (d.ht > 1.5 && d.u < 6 && K.mesafeEv(d) < d.alan + 10 && K.gordu(d)) K.hal(d, 'kovala'); else if (d.ht > 9 && !goruste(d.pos) && !goruste(d.ev)) dogur(d); return true; }
      return false; },
    alarm(d) { if (d.kuru || d.hal !== 'devriye' && d.hal !== 'don') return; K.hal(d, 'fark'); d.bekle = max(d.bekle, .7); ses(d.tur + '_fark', d); for (const e of uyanik) if (e !== d && e.hal === 'devriye' && !e.olu && !e.kukla && hypot(e.pos.x - d.pos.x, e.pos.z - d.pos.z) < 7) { K.hal(e, 'fark'); e.ht = -Math.random() * .5; e.bekle = 1.5; } },
    // Oyuncuya temas: gövde merkezinden r içinde mi
    temas(d, r, n = 1, oy = 0, ileri = 0) { if (d.vurdu) return false; const x = d.pos.x + sin(d.yon) * ileri, z = d.pos.z + cos(d.yon) * ileri, h = d.pos.y + oy; if (hypot(P.x - x, P.z - z) > r || h > P.y + 1.6 || h + d.T.h < P.y) return false; d.vurdu = true; G.oyuncu.hasarAl?.(n, d.pos); return true; },
    at(d, x, h, z, hiz) { const t = toplar.find(t => !t.aktif); if (!t) return; t.aktif = t.m.visible = t.hedef.aktif = true; t.bizim = false; t.takip = null; t.kim = d; t.t = 0; t.g = 5; t.pos.set(x, h, z); const u = max(1, hypot(P.x - x, P.z - z)), T = u / hiz; t.vel.set((P.x - x) / T, (P.y + .9 - h) / T + t.g * T / 2, (P.z - z) / T); ag?.mermi(d, t); },
    kivilcim(d, il = .8) { o.set(d.pos.x + sin(d.yon) * il, d.pos.y + d.T.orta, d.pos.z + cos(d.yon) * il); G.efekt?.patlat?.(o, 'kivilcim'); },
    patlat(d, tur, oy = d.T.orta) { o.set(d.pos.x, d.pos.y + oy, d.pos.z); G.efekt?.patlat?.(o, tur); },
  });
  const TUR = { tuzcuk: tuzcuk.kur(G, K), murek: murek.kur(G, K), pasli: pasli.kur(G, K), cirpi: cirpi.kur(G, K) };

  function goruste(p) { const u = hypot(p.x - P.x, p.z - P.z); if (u < 14 || ag?.yakin(p, 40)) return true; if (u > UYKU) return false; kure.center.set(p.x, p.y + 1, p.z); kure.radius = 2; return kon.intersectsSphere(kure); }
  function dogur(d) { const T = d.T; d.pos.set(d.ev.x, d.ev.y, d.ev.z); d.vel.set(0, 0, 0); d.yon = d.ev.yon; d.can = T.can; d.olu = d.dogBekle = false; d.yerde = false; d.zeminC = null; d.suda = false; d.hal = 'devriye'; d.ht = 0; d.bekle = 0; d.bekl = 1; d.flas = d.tikali = d.yolT = d.erime = d.ix = d.iz = d.at = 0; d.gozT = Math.random() * .3; d.yol = null; d.taraf = Math.random() < .5 ? 1 : -1; d.faz = Math.random() * 6; d.ni = 0; K.devriyeNokta(d); d.m.grup.scale.setScalar(1); d.m.grup.rotation.set(0, d.yon, 0); T.basla?.(d);
    d.pusu = !!T.suKac && G.gelgit.seviye > d.ev.y + .15; }   // yuvası su altındaysa deniz çekilene dek bekler
  function ol(d, kaynak, uzak) { if (ag) { d.olumT = performance.now(); if (!uzak) ag.oldu(d, kaynak); } d.olu = true; d.can = 0; K.hal(d, 'olu'); d.hedef.aktif = false; d.dogBekle = false; G.yay('dusmanOldu', { tur: d.tur, pos: d.pos.clone(), kaynak }); if (!uzak) G.giris?.titret?.(60, .5); }
  function olum(d, dt) { const T = d.T, s = T.olumSure || .5; T.poz(d, dt); if (d.ht >= s && !d.bitti) { d.bitti = true; K.patlat(d, T.patla); const [a, b] = T.inci; if (!ag || d.u < 36) G.esya?.dusur?.(d.pos.x, max(d.pos.y, G.gelgit.seviye - .3) + .7, d.pos.z, a + Math.floor(Math.random() * (b - a + 1))); d.m.grup.visible = false; if (d.gecici) sil(d); } }
  function sil(d) { kok.remove(d.m.grup); let i = liste.indexOf(d); if (i >= 0) liste.splice(i, 1); i = G.hedefler.indexOf(d.hedef); if (i >= 0) G.hedefler.splice(i, 1); d.olu = true; d.hedef.aktif = false; }
  function koy(q) { const T = TUR[q.tur]; if (!T) { console.warn('[düşman] bilinmeyen tür', q.tur); return null; }
    const m = T.yap(), B = BOLGE[q.bolge] || { x: 0, z: 0 }, ev = { x: q.x, z: q.z, y: q.y ?? F.zemin(q.x, q.z).y, yon: q.yon ?? Math.random() * 6 }, dizi = Array.isArray(q.devriye) && q.devriye.length ? q.devriye.map(n => Array.isArray(n) ? [B.x + n[0], B.z + n[1]] : [B.x + n.x, B.z + n.z]) : null;
    const d = { id: q.id ?? Math.max(0, YERNO.indexOf(q.bolge)) * 64 + (q.no ?? 63), tur: q.tur, T, m, ev, nokta: dizi, alan: typeof q.devriye === 'number' ? q.devriye : dizi ? max(4, ...dizi.map(n => hypot(n[0] - ev.x, n[1] - ev.z))) : T.alan || 5, gecici: !!q.gecici, pos: new V3(), vel: new V3(), r: T.r, h: T.h, canMax: T.can, u: 99 };
    d.hedef = { pos: new V3(ev.x, ev.y + T.orta, ev.z), r: T.r + .15, h: T.h, tur: 'dusman', ad: q.tur, aktif: false, kilit: true, d, get can() { return d.can; }, canMax: T.can,
      hasarAl(n, yon, kaynak) { if (d.olu || d.pusu || !hedefteMi(d)) return false; if (d.kukla) return ag.vur(d, n, yon, kaynak); const k = T.vur ? T.vur(d, n, yon, kaynak) : n; if (k === false) return false; if (k > 0) { d.can -= k; d.flas = .11; ses(d.tur + '_hasar', d); if (d.can <= 0) { ol(d, kaynak); d.bitti = false; return true; } } if (yon && T.itilir) { d.vel.x += yon.x * T.itilir; d.vel.z += yon.z * T.itilir; } if (d.hal === 'devriye' || d.hal === 'don') K.alarm(d); return true; } };
    m.grup.visible = false; kok.add(m.grup); m.meshler = []; m.grup.traverse(x => { if (x.userData.ikili) m.meshler.push(x); }); liste.push(d); G.hedefler.push(d.hedef); ag?.yeni(d); dogur(d); return d; }
  const hedefteMi = d => d.m.grup.visible;
  const sifirla = () => { for (const t of toplar) topBitir(t, false); for (const h of halkalar) { h.t = h.sure; h.m.visible = false; } for (const d of [...liste]) d.gecici ? sil(d) : dogur(d); };
  G.on('basla', sifirla); G.on('kontrol', () => { if (!ag) for (const d of liste) if (d.olu) d.dogBekle = true; }); G.on('olum', () => { if (ag) return; for (const t of toplar) topBitir(t, false); for (const d of liste) d.olu ? d.dogBekle = true : d.sifirBekle = true; });
  const gozTik = { fark: 1, hazir: 1, saldir: 1 };

  return { liste, koy, dogur, tur: TUR, K, get ag() { return ag; }, set ag(v) { ag = v; },
    // Çevrim içi: başkasının vuruşu (P bir anlığına vuranın yeri), başkasının bildirdiği ölüm, başkasının oynattığı düşmanın mermisi
    uzakVur(d, n, yon, kaynak, yer) { const e = P; P = yer; d.zorla = true; try { return d.hedef.hasarAl(n, yon, kaynak); } finally { P = e; d.zorla = false; } },
    oldur(d, kaynak, sessiz) { if (sessiz || d.u > UYKU) { d.olu = d.bitti = true; d.can = 0; d.olumT = performance.now(); d.hedef.aktif = d.m.grup.visible = false; if (d.gecici) sil(d); return; } ol(d, kaynak, true); d.bitti = false; },
    mermi(d, a) { const t = toplar.find(t => !t.aktif); if (!t) return; t.aktif = t.m.visible = t.hedef.aktif = true; t.bizim = false; t.takip = null; t.kim = d; t.no = a[7]; t.t = 0; t.g = 5; t.pos.set(a[1], a[2], a[3]); t.vel.set(a[4], a[5], a[6]); }, mermiSil(d, no) { for (const t of toplar) if (t.aktif && t.kim === d && t.no === no && !t.bizim) topBitir(t); },
    temizle(f) { for (const d of [...liste]) if (!f || f(d)) sil(d); for (const t of toplar) topBitir(t, false); },
    guncelle(dt, t) { P = G.oyuncu.pos; zaman = t; if (sonSaldiri > t) sonSaldiri = 0; const g = G.gelgit.seviye; uyanik.length = 0; let tac = 0;
      if ((kontrolT -= dt) <= 0) { kontrolT = .4; G.kam.updateMatrixWorld(); mat4.multiplyMatrices(G.kam.projectionMatrix, G.kam.matrixWorldInverse); kon.setFromProjectionMatrix(mat4); for (const d of liste) if ((d.dogBekle && d.olu || d.sifirBekle && !d.olu) && !goruste(d.ev) && (d.olu || !goruste(d.pos))) { d.sifirBekle = false; dogur(d); } }
      for (const d of liste) { const gr = d.m.grup; d.u = hypot(P.x - d.pos.x, P.z - d.pos.z); if (d.u > UYKU || d.olu && d.bitti) { gr.visible = d.hedef.aktif = false; continue; }
        if (d.pusu) { if (g < d.ev.y - .05) { d.pusu = false; d.dogus = 0; } else { gr.visible = d.hedef.aktif = false; continue; } } uyanik.push(d); } ag?.karar(dt);
      for (let i = 0; i < uyanik.length; i++) { const a = uyanik[i]; a.ix = a.iz = 0; if (a.olu) continue; for (let j = 0; j < uyanik.length; j++) { const b = uyanik[j]; if (i === j || b.olu) continue; let dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z; const l = hypot(dx, dz), R = a.T.r + b.T.r + .25; if (l >= R || abs(a.pos.y - b.pos.y) > 1.8) continue; if (l < .01) { dx = i - j; dz = .3; } const q = (R - l) * 5 * (b.T.agir || 1) / (a.T.agir || 1) / max(.1, l); a.ix += kis(dx * q, -4, 4); a.iz += kis(dz * q, -4, 4); }
        const R = a.T.r + .45; if (a.u < R && a.hal !== 'saldir' && abs(P.y - a.pos.y) < 1.2) { const q = (R - a.u) * 6 / max(.1, a.u) / (a.T.agir || 1); a.ix += (a.pos.x - P.x) * q; a.iz += (a.pos.z - P.z) * q; } }
      for (const d of uyanik) { const T = d.T, M = d.m, gr = M.grup; gr.visible = true; d.ht += dt; d.bekle -= dt; if (d.flas > 0) d.flas -= dt; const fl = d.flas > 0 ? 1 : 0; if (M.fl !== fl) { M.fl = fl; for (const x of M.meshler) x.material = x.userData.ikili[fl]; }
        if (d.olu) { olum(d, dt); gr.position.copy(d.pos); continue; }
        if (d.kukla) ag.kukla(d, dt); else T.zeka(d, dt); if (d.olu) continue; if (d.pos.y < -30) { dogur(d); continue; }
        d.at += hypot(d.vel.x, d.vel.z) * dt; gr.position.copy(d.pos); gr.rotation.y = d.yon; T.poz(d, dt);
        if (d.dogus < 1) { d.dogus = min(1, d.dogus + dt * 1.2); gr.position.y -= (1 - yum(d.dogus)) * T.h; }
        M.gozler && (M.gozler.material = K.sersemMi(d) ? K.goz.sersem : gozTik[d.hal] || d.kizgin ? K.goz.kizgin : K.goz.sakin);
        d.hedef.aktif = true; d.hedef.pos.set(d.pos.x, d.pos.y + T.orta, d.pos.z); if (K.sersemMi(d) && tac < taclar.length) { const c = taclar[tac++]; c.visible = true; c.position.set(d.pos.x, d.pos.y + (T.tacY || T.h) + .15 + sin(t * 4) * .04, d.pos.z); c.rotation.y = t * 3.2; c.scale.setScalar((T.tac || 1) * min(1, d.ht * 6)); } }
      while (tac < taclar.length) taclar[tac++].visible = false;
      for (const h of halkalar) { if (h.t >= h.sure) continue; h.t += dt; const k = min(1, h.t / h.sure), m = h.m; if (h.t >= h.sure) { m.visible = false; continue; }
        if (h.isaret) { const r = h.R * (1.9 - .9 * yum(k)); m.scale.set(r, .5, r); m.material.opacity = .25 + .7 * k; } else { const r = h.R * (1 - (1 - k) ** 1.6), u = hypot(P.x - m.position.x, P.z - m.position.z); m.scale.set(r, 1.6 * (1 - k * .5), r); m.material.opacity = (1 - k) * 1.1; if (h.hasar && abs(u - r) < .5 && P.y - m.position.y < .45 && P.y - m.position.y > -1) { G.oyuncu.hasarAl?.(h.hasar, m.position); h.hasar = 0; } } }
      mermiler(dt); },
  };
}
